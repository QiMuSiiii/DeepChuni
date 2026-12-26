import fs from 'node:fs/promises';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { gunzipSync, gzipSync } from 'node:zlib';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { jacketAssets90 } from './jacket-assets90.mjs';
import { localDB } from './local-db.mjs';

export const REPO_ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));

export function sha256Hex(input) {
  return createHash('sha256').update(input).digest('hex');
}

/**
 * Safely executes the exact `scripts/compose.mjs` assembly in memory without
 * touching `worker/index.js` or `build-info.json`. Always stays in sync with
 * future edits to `scripts/compose.mjs`.
 */
export async function composeInMemory(repoRoot = REPO_ROOT) {
  const startedAt = performance.now();
  let composeCode = await fs.readFile(path.join(repoRoot, 'scripts/compose.mjs'), 'utf8');
  composeCode = composeCode
    .replace(/import\s+\{[^}]+\}\s+from\s+['"]node:fs\/promises['"];?/, '')
    .replace(/import\s+\{[^}]+\}\s+from\s+['"]node:crypto['"];?/, '')
    // Helpers from src/ load from the same tree as compose.mjs, which may be an extracted base commit.
    .replace(/^import\s+(\{[^}]+\})\s+from\s+(['"]\.\.?\/[^'"]+['"]);?/gm, 'const $1 = await __dxImport($2);')
    .replace(/const\s+root\s*=\s*new\s+URL\(['"]\.\.\/['"],\s*import\.meta\.url\);?/, 'const root = __dxRootUrl;');

  const captured = { worker: null, buildInfo: null, renderFiles: {} };
  const customWriteFile = async (targetUrl, content) => {
    const filePath = targetUrl instanceof URL ? fileURLToPath(targetUrl) : String(targetUrl);
    const norm = filePath.replaceAll('\\', '/');
    if (norm.endsWith('/worker/index.js')) {
      captured.worker = String(content);
      return;
    }
    if (norm.endsWith('/build-info.json')) {
      captured.buildInfo = JSON.parse(String(content));
      return;
    }
    const renderIdx = norm.indexOf('/dist/render/');
    if (renderIdx >= 0) {
      captured.renderFiles[norm.slice(renderIdx + 1)] = content;
      return;
    }
    throw new Error(`Refusing unexpected write during composeInMemory: ${filePath}`);
  };

  const customMkdir = async () => {};
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
  const fn = new AsyncFunction('readFile', 'writeFile', 'mkdir', 'readdir', 'createHash', '__dxRootUrl', '__dxImport', composeCode);
  await fn(fs.readFile, customWriteFile, customMkdir, fs.readdir, createHash, pathToFileURL(repoRoot + path.sep),
    from => import(pathToFileURL(path.join(repoRoot, 'scripts', from)).href));

  if (!captured.worker || !captured.buildInfo) {
    throw new Error('composeInMemory did not capture worker/index.js or build-info.json output');
  }
  const bytes = Buffer.byteLength(captured.worker, 'utf8');
  const gzipBytes = gzipSync(captured.worker, { level: 1 }).byteLength;
  return {
    workerCode: captured.worker,
    buildInfo: captured.buildInfo,
    renderFiles: captured.renderFiles,
    sha256: sha256Hex(captured.worker),
    bytes,
    gzipBytes,
    elapsedMs: Math.round(performance.now() - startedAt),
  };
}

/**
 * Builds an isolated full-featured runtime (including `/admin` console assets)
 * inside `.work/dx-runtime/` without mutating any tracked or release files.
 */
export async function buildIsolatedRuntime(options = {}) {
  const {
    repoRoot = REPO_ROOT,
    usePrebuilt = false,
    outDir = path.join(repoRoot, '.work/dx-runtime'),
  } = options;

  await fs.mkdir(outDir, { recursive: true });

  let workerCode;
  let buildInfo;
  let sha256;
  let elapsedMs = 0;

  if (usePrebuilt) {
    const t0 = performance.now();
    workerCode = await fs.readFile(path.join(repoRoot, 'worker/index.js'), 'utf8');
    buildInfo = JSON.parse(await fs.readFile(path.join(repoRoot, 'build-info.json'), 'utf8'));
    sha256 = sha256Hex(workerCode);
    elapsedMs = Math.round(performance.now() - t0);
  } else {
    const res = await composeInMemory(repoRoot);
    workerCode = res.workerCode;
    buildInfo = res.buildInfo;
    sha256 = res.sha256;
    elapsedMs = res.elapsedMs;
  }

  await fs.writeFile(path.join(outDir, 'app.mjs'), workerCode, 'utf8');
  await fs.writeFile(path.join(outDir, 'build-info.json'), JSON.stringify(buildInfo, null, 2) + '\n', 'utf8');

  // Prepare admin modules inside outDir (mirrors prepare-cloudflare-admin.mjs + prepare-admin73.mjs)
  let adminCode = await fs.readFile(path.join(repoRoot, 'src/admin.mjs'), 'utf8');
  adminCode = adminCode.replace(
    "import {readFileSync, unlinkSync, existsSync} from 'node:fs';",
    "import {cloudBackupFiles} from './backup.mjs';"
  );
  const start = adminCode.indexOf('      const tmp = `./data/export-');
  const end = adminCode.indexOf('      const zip = zipStore(files);', start);
  if (start >= 0 && end >= 0) {
    adminCode = adminCode.slice(0, start) + '      const files = await cloudBackupFiles(env);\n' + adminCode.slice(end);
  }
  await fs.writeFile(path.join(outDir, 'admin.mjs'), adminCode, 'utf8');
  await fs.copyFile(path.join(repoRoot, 'deploy/cloudflare/backup.mjs'), path.join(outDir, 'backup.mjs'));
  await fs.copyFile(path.join(repoRoot, 'deploy/cloudflare/admin-console.mjs'), path.join(outDir, 'admin-console.mjs'));
  await fs.copyFile(path.join(repoRoot, 'deploy/cloudflare/entry.mjs'), path.join(outDir, 'entry.mjs'));

  const parts = {};
  for (const [key, ext] of Object.entries({ ADMIN_HTML: 'html', ADMIN_CSS: 'css', ADMIN_JS: 'js' })) {
    parts[key] = await fs.readFile(path.join(repoRoot, `src/admin73.${ext}`), 'utf8');
  }
  const release = JSON.parse(await fs.readFile(path.join(repoRoot, 'VERSION.json'), 'utf8'));
  parts.ADMIN_CSS += '\n' + await fs.readFile(path.join(repoRoot, 'src/social100.css'), 'utf8');
  parts.ADMIN_CSS += '\n' + await fs.readFile(path.join(repoRoot, 'src/rich-text.css'), 'utf8');
  parts.ADMIN_CSS += '\n' + await fs.readFile(path.join(repoRoot, 'src/social101.css'), 'utf8');
  parts.ADMIN_CSS += '\n' + await fs.readFile(path.join(repoRoot, 'src/collectibles-fx.css'), 'utf8');
  parts.ADMIN_CSS += '\n' + await fs.readFile(path.join(repoRoot, 'src/admin-collectibles.css'), 'utf8');
  parts.ADMIN_CSS += '\n' + await fs.readFile(path.join(repoRoot, 'src/admin-challenges.css'), 'utf8');
  parts.ADMIN_JS =
    (await fs.readFile(path.join(repoRoot, 'src/rich-text.js'), 'utf8')) + '\n' +
    (await fs.readFile(path.join(repoRoot, 'src/rich-text-editor.js'), 'utf8')) + '\n' +
    (await fs.readFile(path.join(repoRoot, 'src/social-media100.js'), 'utf8')) + '\n' +
    (await fs.readFile(path.join(repoRoot, 'src/social-shared100.js'), 'utf8')) + '\n' +
    parts.ADMIN_JS + '\n' +
    (await fs.readFile(path.join(repoRoot, 'src/admin-ops222.js'), 'utf8')) + '\n' +
    (await fs.readFile(path.join(repoRoot, 'src/site-trophy-render.js'), 'utf8')) + '\n' +
    (await fs.readFile(path.join(repoRoot, 'src/admin-collectibles.js'), 'utf8')) + '\n' +
    (await fs.readFile(path.join(repoRoot, 'src/admin-challenges.js'), 'utf8')) + '\n' +
    (await fs.readFile(path.join(repoRoot, 'src/admin-social100.js'), 'utf8'));
  const cssRev = sha256Hex(parts.ADMIN_CSS).slice(0, 10);
  const jsRev = sha256Hex(parts.ADMIN_JS).slice(0, 10);
  parts.ADMIN_HTML = parts.ADMIN_HTML
    .replace(/管理控制台 · v\d+/, '管理控制台 · ' + release.version)
    .replace('/admin/assets/style.css', '/admin/assets/style.css?v=' + cssRev)
    .replace('/admin/assets/app.js', '/admin/assets/app.js?v=' + jsRev);
  if (!parts.ADMIN_HTML.includes('data-view="announcements"')) {
    parts.ADMIN_HTML = parts.ADMIN_HTML.replace('<button data-view="feedback"', '<button data-view="announcements">公告管理</button><button data-view="feedback"');
  }

  await fs.writeFile(
    path.join(outDir, 'admin-assets.mjs'),
    Object.entries(parts).map(([k, v]) => `export const ${k}=${JSON.stringify(v)};`).join('\n'),
    'utf8'
  );
  await fs.writeFile(
    path.join(outDir, 'admin-score-domain.mjs'),
    (await fs.readFile(path.join(repoRoot, 'src/score-domain.js'), 'utf8')) + '\nexport {applyScoreOverrides};\n',
    'utf8'
  );

  // Cache admin-song-names.mjs across hot reloads since history-snapshots.json rarely changes
  const histPath = path.join(repoRoot, 'src/history-snapshots.json');
  const songNamesPath = path.join(outDir, 'admin-song-names.mjs');
  const histStat = await fs.stat(histPath);
  let needSongNames = !existsSync(songNamesPath);
  if (!needSongNames) {
    const outStat = await fs.stat(songNamesPath);
    if (histStat.mtimeMs > outStat.mtimeMs) needSongNames = true;
  }
  if (needSongNames) {
    const names = {};
    const histories = JSON.parse(await fs.readFile(histPath, 'utf8'));
    for (const record of Object.values(histories)) {
      const data = JSON.parse(gunzipSync(Buffer.from(record.gzip, 'base64')));
      for (const s of data.songs) names[s.id] = s.title || s.name;
    }
    await fs.writeFile(songNamesPath, 'export const ADMIN_SONG_NAMES=' + JSON.stringify(names) + ';\n', 'utf8');
  }

  // Create cache-busted loader wrapper so Node ESM reloads on rebuild
  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const bundleDir = path.join(outDir, 'bundles', stamp);
  await fs.mkdir(bundleDir, { recursive: true });
  for (const file of ['app.mjs', 'admin.mjs', 'backup.mjs', 'admin-assets.mjs', 'admin-score-domain.mjs', 'admin-song-names.mjs', 'admin-console.mjs', 'entry.mjs']) {
    await fs.copyFile(path.join(outDir, file), path.join(bundleDir, file));
  }
  // Prune old hot-reload bundle snapshots (> 4)
  try {
    const bundlesRoot = path.join(outDir, 'bundles');
    const entries = (await fs.readdir(bundlesRoot)).sort();
    while (entries.length > 4) {
      const stale = entries.shift();
      await fs.rm(path.join(bundlesRoot, stale), { recursive: true, force: true });
    }
  } catch {}

  const entryMod = await import(pathToFileURL(path.join(bundleDir, 'entry.mjs')).href);
  const appMod = await import(pathToFileURL(path.join(bundleDir, 'app.mjs')).href);

  return {
    entry: entryMod.default,
    app: appMod.default,
    appExports: appMod,
    buildInfo,
    sha256,
    mode: usePrebuilt ? 'prebuilt-worker' : 'live-src',
    elapsedMs,
    outDir,
  };
}

/**
 * Full-featured Cloudflare R2ObjectBody-compatible local bucket for `SOCIAL_IMAGES`.
 * Supports `social100/*`, `public-assets/*`, and `statistics/chunisupport/*`.
 */
export function createDxR2Bucket(directory = path.join(REPO_ROOT, '.work/r2_cache')) {
  const root = path.resolve(directory);
  mkdirSync(root, { recursive: true });

  const safePath = (key) => {
    const clean = String(key || '').replace(/^\/+/, '');
    if (!clean || clean.includes('..') || clean.includes('\\')) throw new Error(`Invalid R2 key: ${key}`);
    const filePath = path.resolve(root, ...clean.split('/'));
    if (!filePath.startsWith(root + path.sep)) throw new Error(`R2 key escapes root: ${key}`);
    return filePath;
  };

  const makeObjectBody = (key, buf, meta) => ({
    key,
    size: buf.byteLength,
    httpMetadata: meta?.httpMetadata || {},
    customMetadata: meta?.customMetadata || {},
    uploaded: meta?.uploaded ? new Date(meta.uploaded) : new Date(),
    get body() {
      return new Blob([buf]).stream();
    },
    async arrayBuffer() {
      return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    },
    async text() {
      return Buffer.from(buf).toString('utf8');
    },
    async json() {
      return JSON.parse(Buffer.from(buf).toString('utf8'));
    },
  });

  return {
    root,
    async put(key, value, options = {}) {
      const target = safePath(key);
      await fs.mkdir(path.dirname(target), { recursive: true });
      let bytes;
      if (value instanceof Uint8Array) bytes = value;
      else if (value instanceof ArrayBuffer) bytes = new Uint8Array(value);
      else if (value instanceof Blob) bytes = new Uint8Array(await value.arrayBuffer());
      else if (typeof value === 'string') bytes = Buffer.from(value, 'utf8');
      else if (value && typeof value.getReader === 'function') {
        bytes = new Uint8Array(await new Response(value).arrayBuffer());
      } else {
        bytes = Buffer.from(value);
      }
      await fs.writeFile(target, bytes);
      const meta = {
        httpMetadata: options.httpMetadata || {},
        customMetadata: options.customMetadata || {},
        uploaded: new Date().toISOString(),
        size: bytes.byteLength,
      };
      await fs.writeFile(target + '.__meta.json', JSON.stringify(meta), 'utf8');
      return { key, size: bytes.byteLength };
    },
    async get(key) {
      let target;
      try {
        target = safePath(key);
      } catch {
        return null;
      }
      try {
        const bytes = await fs.readFile(target);
        let meta = {};
        try {
          meta = JSON.parse(await fs.readFile(target + '.__meta.json', 'utf8'));
        } catch {}
        return makeObjectBody(key, bytes, meta);
      } catch (err) {
        if (err.code === 'ENOENT') return null;
        throw err;
      }
    },
    async head(key) {
      const obj = await this.get(key);
      if (!obj) return null;
      return { key: obj.key, size: obj.size, httpMetadata: obj.httpMetadata, customMetadata: obj.customMetadata };
    },
    async delete(keys) {
      for (const k of Array.isArray(keys) ? keys : [keys]) {
        try {
          const target = safePath(k);
          await fs.unlink(target).catch(() => {});
          await fs.unlink(target + '.__meta.json').catch(() => {});
        } catch {}
      }
    },
  };
}

export function createDxEnv(options = {}) {
  const {
    repoRoot = REPO_ROOT,
    dbFile = path.join(repoRoot, '.openai/dx-preview.sqlite'),
    r2Dir = path.join(repoRoot, '.work/r2_cache'),
    publicOrigin = 'http://127.0.0.1:5173',
    adminToken = process.env.ADMIN_TOKEN || 'dx-local-admin-token',
    adminUserId = process.env.ADMIN_USER_ID || 'dx-admin-user-0001',
    adminUsername = process.env.ADMIN_USERNAME || 'admin',
    qqBotAppId = process.env.QQ_BOT_APP_ID || '1905976861',
    qqBotSecret = process.env.QQ_BOT_SECRET || 'dx-local-qqbot-secret-32bytes-key!',
  } = options;

  mkdirSync(path.join(repoRoot, '.openai'), { recursive: true });
  const keyFile = path.join(repoRoot, '.openai/preview.key');
  if (!process.env.DATA_KEY && !existsSync(keyFile)) {
    writeFileSync(keyFile, createHash('sha256').update('deepchuni-dx-local-key').digest('hex'), { mode: 0o600 });
  }
  const dataKey = process.env.DATA_KEY || readFileSync(keyFile, 'utf8').trim();

  return {
    ASSETS: jacketAssets90(pathToFileURL(path.join(repoRoot, 'src/assets/jackets90') + path.sep)),
    DB: localDB(dbFile),
    SOCIAL_IMAGES: createDxR2Bucket(r2Dir),
    DATA_KEY: dataKey,
    PASSWORD_PEPPER: process.env.PASSWORD_PEPPER || '',
    SESSION_SECRET: process.env.SESSION_SECRET || '',
    ADMIN_TOKEN: adminToken,
    ADMIN_USER_ID: adminUserId,
    ADMIN_USERNAME: adminUsername,
    PUBLIC_ORIGIN: publicOrigin,
    LXNS_CATALOG_VERSION: process.env.LXNS_CATALOG_VERSION || '24000',
    LXNS_CLIENT_ID: process.env.LXNS_CLIENT_ID || '',
    LXNS_CLIENT_SECRET: process.env.LXNS_CLIENT_SECRET || '',
    LXNS_DEVELOPER_TOKEN: process.env.LXNS_DEVELOPER_TOKEN || '',
    FISH_CLIENT_ID: process.env.FISH_CLIENT_ID || '',
    FISH_CLIENT_SECRET: process.env.FISH_CLIENT_SECRET || '',
    QQ_CLIENT_ID: process.env.QQ_CLIENT_ID || '',
    QQ_CLIENT_SECRET: process.env.QQ_CLIENT_SECRET || '',
    CHUNISUPPORT_TOKEN: process.env.CHUNISUPPORT_TOKEN || '',
    QQ_BOT_APP_ID: qqBotAppId,
    QQ_BOT_SECRET: qqBotSecret,
    QQ_BOT_LINKS: process.env.QQ_BOT_LINKS || '1',
    SOCIAL_IMAGE_STORAGE_LIMIT_BYTES: process.env.SOCIAL_IMAGE_STORAGE_LIMIT_BYTES || '',
  };
}
