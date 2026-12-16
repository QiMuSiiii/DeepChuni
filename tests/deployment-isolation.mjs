import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { devConfig } from '../.github/dev/config.mjs';

const read = name => readFile(new URL('../.github/' + name, import.meta.url), 'utf8');
const dev = await read('workflows/deploy-dev.yml');
const prod = await read('workflows/deploy-prod.yml');
assert.match(prod, /push:\s*branches: \[main\]/);
assert.match(prod, /build-test-deploy:[\s\S]*?if: github.ref == 'refs\/heads\/main'/);
for (const f of ['.github/dev/**', '.github/workflows/deploy-dev.yml', '.github/workflows/deploy-prod.yml']) {
  assert.ok(prod.split('workflow_dispatch:')[0].includes(" - '" + f + "'"));
}
assert.match(dev, /push:\s*branches: \[dev\]/);
assert.ok(dev.includes("github.ref == 'refs/heads/dev'"));
assert.doesNotMatch(dev, /WRANGLER_PROD|wrangler\.prod|secrets\.RENDER_|secrets\.QQ_|--keep-vars/);
assert.doesNotMatch(dev.split('\n  publish:')[0], /secrets\./);
assert.match(dev, /d1 migrations apply deepchuni-dev-db --remote/);
assert.match(dev, /deploy --no-bundle --name deepchuni-dev /);

const db = { name: 'deepchuni-dev-db', uuid: '00000000-0000-0000-0000-000000000000' };
const sha = 'a'.repeat(40);
assert.throws(() => devConfig({ ...db, name: 'deepchuni-db' }, sha));
assert.throws(() => devConfig({ ...db, uuid: '' }, sha));
const cfg = devConfig(db, sha);
assert.equal(cfg.name, 'deepchuni-dev');
assert.equal(cfg.workers_dev, false);
assert.equal(cfg.preview_urls, false);
assert.deepEqual(cfg.routes, [{ pattern: 'dev.deepchuni.xyz', custom_domain: true }]);
assert.deepEqual(cfg.vars, { PUBLIC_ORIGIN: 'https://dev.deepchuni.xyz', DEV_REVISION: sha });
assert.deepEqual(cfg.d1_databases, [{ binding: 'DB', database_name: db.name, database_id: db.uuid, migrations_dir: './migrations' }]);
assert.deepEqual(cfg.r2_buckets, [{ binding: 'SOCIAL_IMAGES', bucket_name: 'deepchuni-dev-images' }]);
for (const key of ['triggers', 'workflows', 'services', 'browser', 'queues']) assert.ok(!(key in cfg));

// Stub only the Cloudflare-specific entry point; exercise the real routing and response headers.
const code = (await read('dev/entry.mjs'))
  .replace(/^import worker .*$/m, 'const worker = { fetch() { return new Response("demo") } };')
  .replace(/^export \{ MpRoomDurableObject199 \} .*$/m, '');
const { default: app } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));
const request = (path, method = 'GET') => app.fetch(new Request(new URL(path, cfg.vars.PUBLIC_ORIGIN), { method }), cfg.vars, {});
assert.equal((await request('https://deepchuni.xyz/')).status, 421);
for (const path of ['/api/oauth/lxns/start', '/oauth/fish/callback', '/qq-bot', '/api/qq-bot/webhook',
  '/api/partner/v1/event', '/api/internal/render-assets/a', '/api/direct-sync/start', '/api/sync']) {
  assert.equal((await request(path)).status, 403, path);
}
for (const path of ['/api/sources', '/api/sources/id/sync', '/api/public/preview-b50']) {
  assert.equal((await request(path, 'POST')).status, 403, path);
}
assert.equal((await request('/api/sources')).status, 200);
assert.equal((await request('/api/import/file', 'POST')).status, 200);
const response = await request('/api/session');
assert.equal(response.headers.get('x-deepchuni-dev'), sha);
assert.equal(await response.text(), 'demo');
console.log('PASS development deployment isolation');
