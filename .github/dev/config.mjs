import { readFile, writeFile, mkdir, copyFile, cp } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { buildDevSeedSql } from './seed.mjs';

const worker = 'deepchuni-dev';
const hostname = 'dev.deepchuni.xyz';
const database = 'deepchuni-dev-db';
const bucket = 'deepchuni-dev-images';
const runtime = { compatibility_date: '2026-11-10', compatibility_flags: ['nodejs_compat'] };
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;

const ALLOWED_DEV_EXTRA_VARS = ['ADMIN_USER_ID', 'ADMIN_USERNAME', 'EXTRA_ADMIN_USERS'];

export function devConfig(db, sha, extraVars = {}) {
  assert.equal(db.name, database);
  assert.match(db.uuid, uuid);
  assert.match(sha, /^[a-f0-9]{40}$/);
  const vars = {
    PUBLIC_ORIGIN: 'https://' + hostname,
    DEV_REVISION: sha,
    DEV_SITE: '1',
    DISABLE_LXNS_WRITEBACK: '1'
  };
  for (const key of ALLOWED_DEV_EXTRA_VARS) {
    const val = String(extraVars?.[key] || '').trim();
    if (val) vars[key] = val;
  }
  return {
    name: worker, main: './module/worker.mjs', base_dir: './module',
    ...runtime,
    workers_dev: false, preview_urls: false,
    routes: [{ pattern: hostname, custom_domain: true }],
    vars,
    d1_databases: [{ binding: 'DB', database_name: database, database_id: db.uuid, migrations_dir: './migrations' }],
    r2_buckets: [{ binding: 'SOCIAL_IMAGES', bucket_name: bucket }],
    durable_objects: { bindings: [{ name: 'MP_ROOMS_DO', class_name: 'MpRoomDurableObject199' }] },
    migrations: [{ tag: 'v199_mp_room_do', new_sqlite_classes: ['MpRoomDurableObject199'] }],
    assets: { directory: './public', binding: 'ASSETS', run_worker_first: ['/*', '!/_jackets/*', '!/_bundled/*', '!/favicon.ico'] },
    limits: { cpu_ms: 10000 }
  };
}

export function buildDevSecrets(env) {
  assert.ok(/^[0-9a-f]{64}$/i.test(env.DEV_DATA_KEY || ''), 'Missing valid DEV_DATA_KEY');
  const secrets = { DATA_KEY: env.DEV_DATA_KEY };
  const adminToken = String(env.DEV_ADMIN_TOKEN || '').trim();
  if (adminToken.length >= 24) secrets.ADMIN_TOKEN = adminToken;
  const lxId = String(env.DEV_LXNS_CLIENT_ID || '').trim();
  const lxSecret = String(env.DEV_LXNS_CLIENT_SECRET || '').trim();
  if (lxId && lxSecret) {
    secrets.LXNS_CLIENT_ID = lxId;
    secrets.LXNS_CLIENT_SECRET = lxSecret;
  }
  const fishId = String(env.DEV_FISH_CLIENT_ID || '').trim();
  const fishSecret = String(env.DEV_FISH_CLIENT_SECRET || '').trim();
  if (fishId && fishSecret) {
    secrets.FISH_CLIENT_ID = fishId;
    secrets.FISH_CLIENT_SECRET = fishSecret;
  }
  return secrets;
}

// Bundle in the unprivileged job. Only ship static assets, SQL and the single ESM bundle.
export async function prepare(dir) {
  await mkdir(join(dir, 'migrations'), { recursive: true });
  await cp('deploy/cloudflare/public', join(dir, 'public'), { recursive: true });
  const htmlPath = join(dir, 'public/index.html');
  const updatedHtml = (await readFile(htmlPath, 'utf8'))
    .replace('<html lang="zh-CN">', '<html lang="zh-CN" data-deepchuni-dev="1">')
    .replace('<head>', '<head><meta name="robots" content="noindex, nofollow">')
    .replace('<title>', '<title>【测试站】');
  await writeFile(htmlPath, updatedHtml);
  // Fresh dev DB needs the original accounts schema. Production D1 has a different history.
  const journal = JSON.parse(await readFile('drizzle/meta/_journal.json', 'utf8'));
  assert.equal(journal.entries[0].tag, '0000_accounts');
  for (const { tag } of journal.entries) {
    assert.match(tag, /^\d{4}_[a-z0-9_]+$/i);
    await copyFile('drizzle/' + tag + '.sql', join(dir, 'migrations', tag + '.sql'));
  }
  await writeFile(join(dir, 'bundle.json'), JSON.stringify({
    name: worker, main: resolve('.github/dev/entry.mjs'), ...runtime
  }));
}

async function configure(dir, env) {
  assert.equal(env.GITHUB_REF, 'refs/heads/dev');
  assert.equal(env.GITHUB_REPOSITORY, 'QiMuSiiii/DeepChuni');
  assert.match(env.CLOUDFLARE_ACCOUNT_ID, /^[a-f0-9]{32}$/i);
  assert.ok(env.CLOUDFLARE_API_TOKEN && /^[0-9a-f]{64}$/i.test(env.DEV_DATA_KEY || ''), 'Missing development credentials');
  async function get(path) {
    const response = await fetch('https://api.cloudflare.com/client/v4/accounts/' + env.CLOUDFLARE_ACCOUNT_ID + path, {
      headers: { Authorization: 'Bearer ' + env.CLOUDFLARE_API_TOKEN }, redirect: 'error'
    });
    const data = await response.json();
    assert.ok(response.ok && data.success, 'Cannot verify dev resource: HTTP ' + response.status);
    return data.result;
  }
  const dbs = (await get('/d1/database?name=' + database)).filter(x => x.name === database);
  assert.equal(dbs.length, 1, 'Expected a single dedicated dev database');
  assert.equal((await get('/r2/buckets/' + bucket)).name, bucket);
  const domains = await get('/workers/domains?hostname=' + hostname);
  assert.ok(domains.every(x => x.hostname !== hostname || x.service === worker), 'Domain belongs to another service');
  const extraVars = {
    ADMIN_USER_ID: env.DEV_ADMIN_USER_ID || '',
    ADMIN_USERNAME: env.DEV_ADMIN_USERNAME || '',
    EXTRA_ADMIN_USERS: env.DEV_EXTRA_ADMIN_USERS || ''
  };
  await writeFile(join(dir, 'wrangler.json'), JSON.stringify(devConfig(dbs[0], env.GITHUB_SHA, extraVars)), { flag: 'wx' });
  await writeFile(join(dir, '../dev-secrets.json'), JSON.stringify(buildDevSecrets(env)), { flag: 'wx', mode: 0o600 });
  await writeFile(join(dir, 'dev-seed.sql'), buildDevSeedSql(), { flag: 'wx' });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , command, output] = process.argv;
  if (command === 'prepare') await prepare(output);
  else if (command === 'configure') await configure(output, process.env);
  else throw new Error('Expected prepare or configure');
}
