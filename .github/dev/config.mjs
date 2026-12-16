import { readFile, writeFile, mkdir, copyFile, cp } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const worker = 'deepchuni-dev';
const hostname = 'dev.deepchuni.xyz';
const database = 'deepchuni-dev-db';
const bucket = 'deepchuni-dev-images';
const runtime = { compatibility_date: '2026-11-10', compatibility_flags: ['nodejs_compat'] };
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;

export function devConfig(db, sha) {
  assert.equal(db.name, database);
  assert.match(db.uuid, uuid);
  assert.match(sha, /^[a-f0-9]{40}$/);
  return {
    name: worker, main: './module/worker.mjs', base_dir: './module',
    ...runtime,
    workers_dev: false, preview_urls: false,
    routes: [{ pattern: hostname, custom_domain: true }],
    vars: { PUBLIC_ORIGIN: 'https://' + hostname, DEV_REVISION: sha },
    d1_databases: [{ binding: 'DB', database_name: database, database_id: db.uuid, migrations_dir: './migrations' }],
    r2_buckets: [{ binding: 'SOCIAL_IMAGES', bucket_name: bucket }],
    durable_objects: { bindings: [{ name: 'MP_ROOMS_DO', class_name: 'MpRoomDurableObject199' }] },
    migrations: [{ tag: 'v199_mp_room_do', new_sqlite_classes: ['MpRoomDurableObject199'] }],
    assets: { directory: './public', binding: 'ASSETS', run_worker_first: ['/*', '!/_jackets/*', '!/_bundled/*', '!/favicon.ico'] },
    limits: { cpu_ms: 10000 }
  };
}

// Bundle in the unprivileged job. Only ship static assets, SQL and the single ESM bundle.
export async function prepare(dir) {
  await mkdir(join(dir, 'migrations'), { recursive: true });
  await cp('deploy/cloudflare/public', join(dir, 'public'), { recursive: true });
  const html = join(dir, 'public/index.html');
  await writeFile(html, (await readFile(html, 'utf8')).replace('<title>', '<title>【测试站】'));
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
  assert.ok(env.CLOUDFLARE_API_TOKEN && /^[0-9a-f]{64}$/.test(env.DEV_DATA_KEY), 'Missing development credentials');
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
  await writeFile(join(dir, 'wrangler.json'), JSON.stringify(devConfig(dbs[0], env.GITHUB_SHA)), { flag: 'wx' });
  await writeFile(join(dir, '../dev-secrets.json'), JSON.stringify({ DATA_KEY: env.DEV_DATA_KEY }), { flag: 'wx', mode: 0o600 });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , command, output] = process.argv;
  if (command === 'prepare') await prepare(output);
  else if (command === 'configure') await configure(output, process.env);
  else throw new Error('Expected prepare or configure');
}
