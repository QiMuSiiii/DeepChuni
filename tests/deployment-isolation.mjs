import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { devConfig, buildDevSecrets } from '../.github/dev/config.mjs';
import { createDevWorker } from '../.github/dev/runtime.mjs';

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
assert.doesNotMatch(dev, /WRANGLER_PROD|wrangler\.prod|secrets\.RENDER_|secrets\.QQ_|secrets\.ADMIN_TOKEN|secrets\.DATA_KEY|secrets\.RINNET_|secrets\.SHIRONET_|secrets\.MUNET_|--keep-vars/);
assert.doesNotMatch(dev.split('\n  publish:')[0], /secrets\./);
assert.match(dev, /d1 migrations apply deepchuni-dev-db --remote/);
assert.match(dev, /d1 execute deepchuni-dev-db --remote --yes --file \.\/dev-seed\.sql/);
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
assert.deepEqual(cfg.vars, {
  PUBLIC_ORIGIN: 'https://dev.deepchuni.xyz',
  DEV_REVISION: sha,
  DEV_SITE: '1',
  DISABLE_LXNS_WRITEBACK: '1'
});
assert.deepEqual(cfg.d1_databases, [{ binding: 'DB', database_name: db.name, database_id: db.uuid, migrations_dir: './migrations' }]);
assert.deepEqual(cfg.r2_buckets, [{ binding: 'SOCIAL_IMAGES', bucket_name: 'deepchuni-dev-images' }]);
for (const key of ['triggers', 'workflows', 'services', 'browser', 'queues']) assert.ok(!(key in cfg));

// Verify dev secrets allowlist never admits production-only secrets
const sec = buildDevSecrets({
  DEV_DATA_KEY: 'b'.repeat(64),
  DEV_ADMIN_TOKEN: 'dev-admin-token-at-least-24-chars',
  RENDER_SHARED_SECRET: 'must-not-appear',
  QQ_BOT_SECRET: 'must-not-appear',
  RINNET_KEYCHIP: 'must-not-appear',
  MUNET_KEYCHIP: 'must-not-appear'
});
assert.deepEqual(Object.keys(sec).sort(), ['ADMIN_TOKEN', 'DATA_KEY']);

// Exercise real dev routing, mode guards, write-back kill-switch, and response headers.
let lastForwardedBody = null;
const stubWorker = {
  async fetch(req) {
    const u = new URL(req.url);
    if (req.method === 'POST') lastForwardedBody = await req.text();
    if (u.pathname === '/api/session') {
      return Response.json({ user: null, sources: [] }, {
        headers: { 'Content-Security-Policy': "default-src 'self'; connect-src 'self' wss://deepchuni.xyz; form-action 'self' https://maimai.lxns.net" }
      });
    }
    return new Response('demo', {
      headers: { 'Content-Security-Policy': "default-src 'self'; connect-src 'self' wss://deepchuni.xyz; form-action 'self' https://maimai.lxns.net" }
    });
  }
};
const app = createDevWorker(stubWorker);
const request = (path, method = 'GET', bodyObj = null) => app.fetch(
  new Request(new URL(path, cfg.vars.PUBLIC_ORIGIN), {
    method,
    ...(bodyObj !== null ? { headers: { Origin: cfg.vars.PUBLIC_ORIGIN, 'Content-Type': 'application/json' }, body: JSON.stringify(bodyObj) } : {})
  }),
  cfg.vars,
  {}
);

// Wrong origin rejected
assert.equal((await request('https://deepchuni.xyz/')).status, 421);

// Search engine block
const robots = await request('/robots.txt');
assert.equal(robots.status, 200);
assert.match(await robots.text(), /Disallow:\s*\//);
assert.equal(robots.headers.get('x-robots-tag'), 'noindex, nofollow');

// Strictly isolated production integrations remain 403
for (const path of [
  '/api/oauth/lxns/start',
  '/oauth/fish/callback',
  '/api/oauth/qq/start',
  '/qq-bot',
  '/api/qq-bot/webhook',
  '/api/partner/v1/event',
  '/api/internal/render-assets/a',
  '/api/direct-sync/cloud-ticket',
  '/api/direct-sync/cloud-redeem',
  '/api/direct-sync/clash.yaml',
  '/api/direct-sync/shadowrocket.conf',
  '/api/admin/console/resync-rinnet',
  '/api/admin/console/qqbot',
  '/api/admin/console/cloudflare'
]) {
  assert.equal((await request(path)).status, 403, path);
}

// Private server & developer-key modes remain 403
for (const mode of ['rinnet', 'shironet', 'private_card', 'developer', '']) {
  assert.equal((await request('/api/sources', 'POST', { mode })).status, 403, 'sources mode=' + mode);
  assert.equal((await request('/api/sync', 'POST', { mode })).status, 403, 'sync mode=' + mode);
}
assert.equal((await request('/api/public/preview-b50', 'POST', { provider: 'lxns', query: '123456' })).status, 403);

// Safe dev-unlocked routes pass through
assert.equal((await request('/api/sources')).status, 200);
assert.equal((await request('/api/import/file', 'POST', {})).status, 200);
assert.equal((await request('/api/sources', 'POST', { mode: 'fish', token: 'tok' })).status, 200);
assert.equal((await request('/api/sources', 'POST', { mode: 'personal', token: 'tok' })).status, 200);
assert.equal((await request('/api/public/preview-b50', 'POST', { provider: 'fish', query: 'tester' })).status, 200);
assert.equal((await request('/api/direct-sync/status')).status, 200);

for (const path of ['/api/direct-sync/token','/api/direct-sync/push']) {
  assert.equal((await app.fetch(new Request(cfg.vars.PUBLIC_ORIGIN+path,{method:'POST',headers:{Origin:'https://deepchuni.xyz'}}),cfg.vars)).status,403);
}
assert.equal((await request('/api/sync','POST',{mode:'personal',token:'x'.repeat(16000)})).status,413);
// Direct-sync push forces syncWriteLxns = false
lastForwardedBody = null;
assert.equal((await request('/api/direct-sync/push', 'POST', { mode: 'direct-html', syncWriteLxns: true, htmlFiles: [] })).status, 200);
assert.equal(JSON.parse(lastForwardedBody).syncWriteLxns, false);

// Session enriches dev metadata and rewrites CSP cleanly
const sessRes = await request('/api/session');
assert.equal(sessRes.headers.get('x-deepchuni-dev'), sha);
assert.equal(sessRes.headers.get('x-robots-tag'), 'noindex, nofollow');
const sessJson = await sessRes.json();
assert.equal(sessJson.devSite, true);
assert.equal(sessJson.devHandoffEnabled, true);
assert.equal(sessJson.devRevision, sha);

const homeRes = await request('/');
const csp = homeRes.headers.get('content-security-policy');
assert.match(csp, /connect-src 'self' wss:\/\/dev\.deepchuni\.xyz/);
assert.match(csp, /form-action [^;]*https:\/\/deepchuni\.xyz/);

console.log('PASS development deployment isolation');
