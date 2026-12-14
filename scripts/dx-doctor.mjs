import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { REPO_ROOT, composeInMemory, sha256Hex } from './dx-runtime.mjs';
import { checkFonts } from './check-fonts.mjs';

const args = new Set(process.argv.slice(2));
const wantJson = args.has('--json');
const wantDryCompose = args.has('--dry-compose') || !args.has('--fast');
const wantOnline = args.has('--online');

async function readJsonSafe(relPath) {
  try {
    return JSON.parse(await fs.readFile(path.join(REPO_ROOT, relPath), 'utf8'));
  } catch {
    return null;
  }
}

async function readFirstHeadingVersion(relPath) {
  try {
    const text = await fs.readFile(path.join(REPO_ROOT, relPath), 'utf8');
    const m = text.match(/^#\s+.*?(v\d+(?:\.\d+)?)/m);
    return m ? m[1] : null;
  } catch {
    return null;
  }
}

async function runDoctor() {
  const report = {
    checkedAt: new Date().toISOString(),
    status: 'OK',
    warnings: [],
    errors: [],
    versions: {},
    runtimes: {},
    unbuiltSourceEdits: [],
    unwiredSrcJs: [],
    invariants: {},
    migrations: {},
    jackets: {},
    envContract: {},
    dryCompose: null,
    online: null,
  };

  const warn = (msg) => report.warnings.push(msg);
  const fail = (msg) => {
    report.errors.push(msg);
    report.status = 'FAIL';
  };

  // 1. Version & documentation alignment
  const versionJson = await readJsonSafe('VERSION.json');
  const buildInfo = await readJsonSafe('build-info.json');
  const pkgJson = await readJsonSafe('package.json');
  const curReqVer = await readFirstHeadingVersion('docs/requirements/CURRENT_REQUEST.md');
  const changelogVer = await readFirstHeadingVersion('CHANGELOG.md');
  const agentsText = existsSync(path.join(REPO_ROOT, 'AGENTS.md'))
    ? await fs.readFile(path.join(REPO_ROOT, 'AGENTS.md'), 'utf8')
    : '';
  const agentsHandoverVer = agentsText.match(/(?:当前续作|当前已上线基线)[：:\s*]+(v\d+(?:\.\d+)?)/)?.[1] || null;

  report.versions = {
    'VERSION.json': versionJson?.version || null,
    'build-info.json': buildInfo?.version || null,
    'CURRENT_REQUEST.md': curReqVer,
    'CHANGELOG.md': changelogVer,
    'AGENTS.md(handover)': agentsHandoverVer,
    'package.json': pkgJson?.version || null,
  };

  const expectedPkg = versionJson?.version ? String(versionJson.version).replace(/^v/, '') + '.0.0' : null;
  if (expectedPkg && pkgJson?.version !== expectedPkg) {
    fail(`package.json version (${pkgJson?.version}) != ${expectedPkg} from VERSION.json — use scripts/bump-version.mjs`);
  }
  if (changelogVer && versionJson?.version && changelogVer !== versionJson.version) {
    warn(`CHANGELOG.md first entry (${changelogVer}) differs from VERSION.json (${versionJson.version}) — add the release notes`);
  }
  if (buildInfo?.version && versionJson?.version && buildInfo.version !== versionJson.version) {
    warn(`build-info.json (${buildInfo.version}) differs from VERSION.json (${versionJson.version}) — build needed`);
  }
  if (agentsHandoverVer && versionJson?.version && agentsHandoverVer !== versionJson.version) {
    warn(`AGENTS.md handover section says ${agentsHandoverVer} while VERSION.json is ${versionJson.version}`);
  }

  // 2. Prebuilt 3-runtime SHA-256 parity & source drift check
  const runtimePaths = ['worker/index.js', 'dist/server/index.js', 'deploy/standalone/app.mjs'];
  const hashes = [];
  let workerMtimeMs = 0;
  for (const rel of runtimePaths) {
    const abs = path.join(REPO_ROOT, rel);
    if (!existsSync(abs)) {
      report.runtimes[rel] = { exists: false };
      warn(`Missing prebuilt runtime: ${rel}`);
      continue;
    }
    const buf = await fs.readFile(abs);
    const stat = await fs.stat(abs);
    if (rel === 'worker/index.js') workerMtimeMs = stat.mtimeMs;
    const h = sha256Hex(buf);
    hashes.push(h);
    report.runtimes[rel] = { exists: true, bytes: buf.byteLength, sha256: h, mtime: stat.mtime.toISOString() };
  }
  const cfReport = await readJsonSafe('deploy/cloudflare/build-report.json');
  report.runtimes.threeRuntimeParity = hashes.length === 3 && new Set(hashes).size === 1;
  report.runtimes.cloudflareReportSha256 = cfReport?.sourceRuntimeSha256 || null;
  report.runtimes.cloudflareReportMatches = Boolean(cfReport?.sourceRuntimeSha256 && hashes[0] === cfReport.sourceRuntimeSha256);

  if (!report.runtimes.threeRuntimeParity) {
    fail('Three runtime files (worker/index.js, dist/server/index.js, deploy/standalone/app.mjs) are out of sync');
  }

  // Scan src/ and scripts/compose.mjs for unbuilt WIP changes newer than worker/index.js
  const composeText = await fs.readFile(path.join(REPO_ROOT, 'scripts/compose.mjs'), 'utf8');
  for (const dir of ['src', 'scripts']) {
    const entries = await fs.readdir(path.join(REPO_ROOT, dir), { withFileTypes: true });
    for (const ent of entries) {
      if (!ent.isFile()) continue;
      if (dir === 'scripts' && ent.name.startsWith('dx-')) continue;
      const rel = `${dir}/${ent.name}`;
      const st = await fs.stat(path.join(REPO_ROOT, rel));
      if (workerMtimeMs > 0 && st.mtimeMs > workerMtimeMs + 1000) {
        const wiredInCompose = dir === 'src' ? composeText.includes(ent.name) : ent.name === 'compose.mjs';
        report.unbuiltSourceEdits.push({
          file: rel,
          bytes: st.size,
          mtime: st.mtime.toISOString(),
          wiredInCompose,
        });
      }
      if (dir === 'src' && ent.name.endsWith('.js') && !ent.name.startsWith('admin') && !composeText.includes(ent.name)) {
        report.unwiredSrcJs.push(rel);
      }
    }
  }
  if (report.unbuiltSourceEdits.length > 0) {
    warn(`${report.unbuiltSourceEdits.length} file(s) in src/ or scripts/ modified after worker/index.js (WIP edits detected; prebuilt worker/index.js preserved)`);
  }

  // 3. Critical slice anchors & syntax checks
  const appJs = await fs.readFile(path.join(REPO_ROOT, 'src/app.js'), 'utf8');
  const sumOpIdx = appJs.indexOf('function sumOP(');
  const ratingTiersIdx = appJs.indexOf('const RATING_TIERS=');
  const bindBtnIdx = appJs.indexOf("$('#bindBtn').onclick=");
  const serverJs = await fs.readFile(path.join(REPO_ROOT, 'src/server.js'), 'utf8');
  const adminMjs = await fs.readFile(path.join(REPO_ROOT, 'src/admin.mjs'), 'utf8');

  report.invariants = {
    composeServerMathSlice: sumOpIdx >= 0 && ratingTiersIdx > sumOpIdx,
    vmTestBindBtnAnchor: bindBtnIdx > ratingTiersIdx,
    cloudflareAssetDecodersPresent:
      serverJs.includes('Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0))') &&
      serverJs.includes('Uint8Array.from(atob(def.b64),c=>c.charCodeAt(0))') &&
      serverJs.includes('new Response(APP,') &&
      serverJs.includes('new Response(CSS,') &&
      serverJs.includes("new URL('/index.html',request.url)") &&
      serverJs.includes('new Response(await readAppDocument(request,env),'),
    cloudflareAdminBackupMarkersPresent:
      adminMjs.includes('      const tmp = `./data/export-') &&
      adminMjs.includes('      const zip = zipStore(files);'),
    unwiredJsSyntaxValid: true,
  };

  for (const [k, ok] of Object.entries(report.invariants)) {
    if (!ok) fail(`Broken architectural invariant: ${k}`);
  }

  // Syntax check unwired/modified non-module JS files in src/
  for (const rel of report.unwiredSrcJs) {
    const code = await fs.readFile(path.join(REPO_ROOT, rel), 'utf8');
    if (/^\s*(?:import|export)\s/m.test(code)) continue;
    try {
      new vm.Script(code, { filename: rel });
    } catch (err) {
      report.invariants.unwiredJsSyntaxValid = false;
      fail(`Syntax error in ${rel}: ${err.message}`);
    }
  }

  // 4. SQL Migrations Gate (3 directories + _journal.json + LF-only)
  const migSummary = {};
  // drizzle/ is the only hand-written set; deploy/cloudflare/migrations is generated by build:cloudflare.
  for (const [dir, startNum] of [['drizzle/d1-applied', 1], ['deploy/cloudflare/migrations', 1], ['drizzle', 0], ['deploy/standalone/drizzle', 0]]) {
    if (!existsSync(path.join(REPO_ROOT, dir))) {
      warn(`${dir} missing — run npm run build:cloudflare / package:selfhost`);
      continue;
    }
    const files = (await fs.readdir(path.join(REPO_ROOT, dir))).filter((f) => f.endsWith('.sql')).sort();
    let crlfCount = 0;
    let seqOk = true;
    for (let i = 0; i < files.length; i++) {
      const m = files[i].match(/^(\d{4})_/);
      if (!m || Number(m[1]) !== startNum + i) seqOk = false;
      const content = await fs.readFile(path.join(REPO_ROOT, dir, files[i]), 'utf8');
      if (content.includes('\r')) crlfCount++;
    }
    migSummary[dir] = { count: files.length, latest: files.at(-1) || null, sequential: seqOk, crlfFiles: crlfCount };
    if (!seqOk) fail(`Non-sequential SQL migration numbering in ${dir}`);
    if (crlfCount > 0) fail(`${crlfCount} SQL migration file(s) in ${dir} contain CRLF (\\r)`);
  }
  const journal = await readJsonSafe('drizzle/meta/_journal.json');
  let journalOk = Boolean(journal?.entries?.length === migSummary.drizzle.count);
  let prevWhen = -1;
  for (let i = 0; i < (journal?.entries?.length || 0); i++) {
    const e = journal.entries[i];
    if (e.idx !== i || e.when <= prevWhen || !existsSync(path.join(REPO_ROOT, `drizzle/${e.tag}.sql`))) {
      journalOk = false;
    }
    prevWhen = e.when;
  }
  migSummary.drizzleJournalValid = journalOk;
  if (!journalOk) fail('drizzle/meta/_journal.json is out of sync or non-monotonic');
  report.migrations = migSummary;

  // 5. Jacket asset parity & .env.example contract
  const jacketManifest = await readJsonSafe('src/jacket-thumbs90.json');
  const jacketFiles = [
    ...new Set(
      Object.values(jacketManifest?.files || {})
        .map((v) => (typeof v === 'string' ? v : v?.asset ? v.asset + '.webp' : v?.file))
        .filter(Boolean)
    ),
  ];
  const jacketParity = { manifestCount: jacketFiles.length, missingByDir: {} };
  for (const dir of ['src/assets/jackets90', 'deploy/cloudflare/public/_jackets', 'deploy/standalone/public/_jackets']) {
    const abs = path.join(REPO_ROOT, dir);
    if (!existsSync(abs)) continue;
    const set = new Set(await fs.readdir(abs));
    const missing = jacketFiles.filter((f) => !set.has(f));
    jacketParity.missingByDir[dir] = missing.length;
    if (missing.length > 0) fail(`${missing.length} missing jacket WebP files in ${dir}`);
  }
  report.jackets = jacketParity;

  const requiredEnvKeys = [
    'DATA_KEY', 'PASSWORD_PEPPER', 'SESSION_SECRET', 'ADMIN_TOKEN', 'ADMIN_USER_ID', 'ADMIN_USERNAME',
    'LXNS_CATALOG_VERSION', 'LXNS_CLIENT_ID', 'LXNS_CLIENT_SECRET', 'LXNS_DEVELOPER_TOKEN',
    'FISH_CLIENT_ID', 'FISH_CLIENT_SECRET', 'QQ_CLIENT_ID', 'QQ_CLIENT_SECRET',
    'CHUNISUPPORT_TOKEN', 'SOCIAL_IMAGE_STORAGE_LIMIT_BYTES',
  ];
  const missingEnv = {};
  for (const envFile of ['.env.example', 'deploy/standalone/.env.example']) {
    const txt = await fs.readFile(path.join(REPO_ROOT, envFile), 'utf8');
    missingEnv[envFile] = requiredEnvKeys.filter((k) => !new RegExp(`^${k}=`, 'm').test(txt));
    if (missingEnv[envFile].length > 0) fail(`${envFile} missing keys: ${missingEnv[envFile].join(', ')}`);
  }
  report.envContract = missingEnv;

  // 5b. Bundled web font binary integrity
  const fontCheck = checkFonts(REPO_ROOT);
  report.fonts = fontCheck;
  if (!fontCheck.ok) {
    for (const err of fontCheck.errors) fail(err);
  }

  // 6. Optional in-memory dry compose (zero disk writes!)
  if (wantDryCompose) {
    try {
      const composed = await composeInMemory(REPO_ROOT);
      // Verify frontend APP parses as valid JS
      const appMatch = composed.workerCode.match(/\nconst APP=(.*);\nconst CSS=/);
      if (appMatch) {
        const parsedApp = JSON.parse(appMatch[1]);
        new vm.Script(parsedApp, { filename: 'dry-compose:/app.js' });
      }
      const matchesPrebuilt = composed.sha256 === report.runtimes['worker/index.js']?.sha256;
      report.dryCompose = {
        ok: true,
        elapsedMs: composed.elapsedMs,
        bytes: composed.bytes,
        gzipBytes: composed.gzipBytes,
        sha256: composed.sha256,
        matchesPrebuiltWorker: matchesPrebuilt,
        wouldProduceBuildInfo: composed.buildInfo,
      };
      if (!matchesPrebuilt) {
        warn(`In-memory compose SHA-256 (${composed.sha256.slice(0, 12)}…) differs from prebuilt worker/index.js (${report.runtimes['worker/index.js']?.sha256?.slice(0, 12)}…) because src/ has unbuilt edits`);
      }
    } catch (err) {
      report.dryCompose = { ok: false, error: err.message };
      fail(`Dry-run compose failed: ${err.message}`);
    }
  }

  // 7. Optional read-only live dual-domain check
  if (wantOnline) {
    const endpoints = [
      'https://deepchuni.xyz/api/build',
      'https://deepchuni.qimusi.workers.dev/api/build',
      'https://deepchuni.xyz/healthz',
    ];
    const results = [];
    for (const url of endpoints) {
      const t0 = performance.now();
      try {
        const res = await fetch(url, { signal: AbortSignal.timeout(10000), headers: { Accept: 'application/json' } });
        const data = await res.json().catch(() => null);
        results.push({
          url,
          status: res.status,
          latencyMs: Math.round(performance.now() - t0),
          data,
          matchesLocalBuildInfo: url.endsWith('/api/build')
            ? data?.appRevision === buildInfo?.appRevision && data?.version === buildInfo?.version
            : true,
        });
      } catch (err) {
        results.push({ url, status: 'ERROR', latencyMs: Math.round(performance.now() - t0), error: err.message });
      }
    }
    report.online = results;
  }

  if (wantJson) {
    console.log(JSON.stringify(report, null, 2));
    if (report.status === 'FAIL') process.exitCode = 1;
    return;
  }

  // Human-friendly concise report
  console.log(`=== DeepChuni Workspace Doctor [${report.status}] ===`);
  console.log(`Versions: VERSION.json=${report.versions['VERSION.json']} | build-info=${report.versions['build-info.json']} | CHANGELOG=${report.versions['CHANGELOG.md']} | AGENTS.md=${report.versions['AGENTS.md(handover)']}`);
  console.log(`3-Runtime SHA-256 Parity: ${report.runtimes.threeRuntimeParity ? 'PASS' : 'FAIL'} (${report.runtimes['worker/index.js']?.sha256?.slice(0, 16)}… · ${(report.runtimes['worker/index.js']?.bytes / 1048576).toFixed(2)} MiB)`);
  console.log(`Slice & Build Anchors:    ${Object.values(report.invariants).every(Boolean) ? 'PASS' : 'FAIL'}`);
  console.log(`SQL Migrations (LF-only): drizzle=${report.migrations.drizzle.count} (${report.migrations.drizzle.latest}) | d1=${report.migrations['deploy/cloudflare/migrations']?.count ?? 'not generated'} (${report.migrations['deploy/cloudflare/migrations']?.latest ?? '-'})`);
  console.log(`Jacket WebP Parity:       ${report.jackets.manifestCount} thumbnails verified across src/cloudflare/standalone`);

  if (report.dryCompose) {
    if (report.dryCompose.ok) {
      const b = report.dryCompose.wouldProduceBuildInfo;
      console.log(`Dry-Run Compose (RAM):    PASS in ${report.dryCompose.elapsedMs}ms · appRev=${b.appRevision} cssRev=${b.cssRevision} · ${report.dryCompose.matchesPrebuiltWorker ? 'IDENTICAL to worker/index.js' : 'HAS UNBUILT SRC CHANGES'}`);
    } else {
      console.log(`Dry-Run Compose (RAM):    FAIL — ${report.dryCompose.error}`);
    }
  }

  if (report.unbuiltSourceEdits.length) {
    console.log(`\nUnbuilt edits newer than worker/index.js (${report.unbuiltSourceEdits.length}):`);
    for (const item of report.unbuiltSourceEdits) {
      console.log(`  - ${item.file} (${item.bytes.toLocaleString()} B, ${item.wiredInCompose ? 'wired in compose.mjs' : 'NOT YET wired in compose.mjs'})`);
    }
  }
  if (report.unwiredSrcJs.length) {
    console.log(`\nUnwired src/*.js modules (${report.unwiredSrcJs.length}): ${report.unwiredSrcJs.join(', ')}`);
  }
  if (report.online) {
    console.log('\nLive Production Endpoints (read-only):');
    for (const ep of report.online) {
      console.log(`  - [${ep.status}] ${ep.url} (${ep.latencyMs}ms)${ep.data?.version ? ` -> ${ep.data.version} (appRev=${ep.data.appRevision})` : ''}${ep.error ? ` ERROR: ${ep.error}` : ''}`);
    }
  }
  if (report.warnings.length) {
    console.log('\nWarnings:');
    for (const w of report.warnings) console.log(`  ! ${w}`);
  }
  if (report.errors.length) {
    console.log('\nErrors:');
    for (const e of report.errors) console.log(`  X ${e}`);
    process.exitCode = 1;
  }
}

await runDoctor();
