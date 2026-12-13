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
// Aliases use a 120 s TTL with stale-while-revalidate (src/server.js aliases route).
assert.match(await cacheControl('/api/aliases'), /public, max-age=120, stale-while-revalidate=1800/);

console.log('PASS static-delivery: immutable revisioned app.js, no-store for unversioned or stale revisions, and catalog/alias cache lifetimes.');
