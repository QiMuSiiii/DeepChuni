// HTTP caching contract for the app shell and the public APIs (moved from v85_performance).
// Revisioned assets are immutable; unversioned or stale-revision requests must not be cached.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import worker from '../worker/index.js';

const get = path => worker.fetch(new Request('https://static-delivery.test' + path));
const cacheControl = async path => (await get(path)).headers.get('cache-control') || '';

const buildRes = await get('/api/build');
assert.equal(buildRes.status, 200);
const buildInfo = await buildRes.json();
assert.equal(buildInfo.version, JSON.parse(await fs.readFile('VERSION.json', 'utf8')).version);

const html = await (await get('/')).text();
assert.ok(html.includes('/app.js?v=' + buildInfo.appRevision), 'the page links app.js by its current revision');

assert.equal(await cacheControl('/app.js?v=' + buildInfo.appRevision), 'public, max-age=31536000, immutable');
assert.match(await cacheControl('/app.js'), /no-store/, 'unversioned app.js is not cached');
assert.match(await cacheControl('/app.js?v=stale'), /no-store/, 'a stale revision is not cached');

assert.match(await cacheControl('/api/catalog/query?region=jp&version=XVX'), /public, max-age=300|no-cache/);
assert.match(await cacheControl('/api/catalog/query?region=jp&version=XVX&rev=1'), /public, max-age=300/);
assert.match(await cacheControl('/api/catalog?fast=1'), /public, max-age=60/);
// Aliases always revalidate against ETag so admin alias audit edits take effect immediately (src/server.js aliases route).
assert.match(await cacheControl('/api/aliases'), /public, max-age=0, must-revalidate/);

// Chart asset routes only serve allow-listed paths (moved from v151-arcade-charts-commands-browser).
for (const path of ['/api/chart-layer/..%2F..%2Fetc/obj/passwd', '/api/chart-layer/12/badsub/12345mst.png', '/api/chart-sheet/..%2Fetc/00001/mst.webp']) {
  assert.ok([400, 404].includes((await get(path)).status), path + ' must be rejected');
}
assert.equal((await get('/api/games/chartle/layer?t=not-valid-token&l=obj')).status, 400, 'invalid chartle token');
assert.equal((await get('/api/games/chartle/layer?t=abc&l=evil')).status, 400, 'invalid chartle layer name');
const assetJson = async path => { const res = await get(path); assert.equal(res.status, 200, path); return res.json(); };
assert.ok(Object.keys((await assetJson('/asset/sdvxin-charts151')).bySong || {}).length >= 1900, 'sdvxin index maps 1900+ songs');
const slices = await assetJson('/asset/chartle-slices151');
assert.ok(Array.isArray(slices.slices) && slices.slices.length >= 25, 'chartle vector slices');
assert.equal(typeof (await assetJson('/asset/chartle-crops151')).charts, 'object', 'chartle crops index');

console.log('PASS static-delivery: immutable revisioned app.js, no-store for unversioned or stale revisions, catalog/alias cache lifetimes, and allow-listed chart asset routes.');
