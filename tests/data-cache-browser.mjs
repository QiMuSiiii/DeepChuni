// Persistent client cache for catalogs and other shared data: one entry per path, checked by content after a release.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';

const server = await previewServer();
const browser = await chromium.launch({ channel: process.env.CHROMIUM_CHANNEL || (process.platform === 'win32' ? 'chrome' : undefined) });
const DAY = 86400000, CN = '/api/catalog/query?region=cn&constantVersion=24527&withWe=1', JP = '/api/catalog/query?region=jp&constantVersion=25500';
const rev = (await (await fetch(server.url)).text()).match(/\/app\.js\?v=([a-f0-9]{16})/)[1];
let release = rev, calls = [], answer = null;

try {
  const context = await browser.newContext();
  // A release changes the app revision in the page; the data stays the same unless `answer` says otherwise.
  await context.route(server.url + '/', async route => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()).replaceAll(rev, release) });
  });
  await context.route('**/app.js?*', async route => route.fulfill({ response: await route.fetch({ url: server.url + '/app.js?v=' + rev }) }));
  await context.route(/\/api\/(catalog|profile-trophies)/, async route => {
    const url = new URL(route.request().url()), etag = route.request().headers()['if-none-match'] || '';
    url.searchParams.delete('rev');
    const custom = answer && await answer(route, url.pathname + url.search, etag);
    if (custom === true) { calls.push([url.pathname + url.search, 'custom', Boolean(etag)]); return; }
    const response = await route.fetch();
    calls.push([url.pathname + url.search, response.status(), Boolean(etag)]);
    await route.fulfill({ response });
  });
  const open = async () => {
    const page = await context.newPage();
    await page.goto(server.url);
    await page.waitForFunction(() => typeof current !== 'undefined' && current && !document.body.classList.contains('app-loading'));
    return page;
  };
  const store = (page, run, arg) => page.evaluate(async ([source, arg]) => {
    const db = await new Promise((resolve, reject) => { const q = indexedDB.open('deepchuni-idb-v1', 1); q.onsuccess = () => resolve(q.result); q.onerror = reject; });
    try {
      const tx = db.transaction('kv', 'readwrite'), out = {};
      (0, eval)('(' + source + ')')(tx.objectStore('kv'), out, arg);
      await new Promise((resolve, reject) => { tx.oncomplete = resolve; tx.onabort = reject; });
      return out;
    } finally { db.close(); }
  }, [run.toString(), arg]);
  const keys = async page => (await store(page, (kv, out) => { kv.getAllKeys().onsuccess = e => { out.keys = e.target.result; }; })).keys;
  const meta = async (page, path) => (await store(page, (kv, out, key) => { kv.get('api-meta:' + key).onsuccess = e => { out.value = e.target.result; }; }, path)).value;
  const catalogCalls = path => calls.filter(c => c[0] === path).map(c => c.slice(1));
  const settled = page => page.waitForFunction(async paths => (await Promise.all(paths.map(p => window.idbCache105.readStatic(p)))).every(Boolean), [CN, '/api/profile-trophies']);

  // First visit downloads and stores one entry per path.
  let page = await open();
  await settled(page);
  assert.deepEqual(catalogCalls(CN), [[200, false]]);
  const first = await meta(page, CN);
  assert.match(first.etag, /[a-f0-9]{32}/);
  await page.close();

  // Same release: no request at all.
  calls = [];
  page = await open();
  assert.deepEqual(calls, [], 'the same release must not ask the server');
  await page.close();

  // New release, same data: one conditional request each, no download, no extra entries.
  for (release of ['b'.repeat(16), 'c'.repeat(16)]) {
    calls = [];
    page = await open();
    assert.deepEqual(catalogCalls(CN), [[304, true]], 'an unchanged catalog is confirmed, not downloaded');
    assert.deepEqual(catalogCalls('/api/profile-trophies'), [[304, true]]);
    await page.waitForFunction(async ([path, release]) => (await window.idbCache105.readStatic(path)).meta.state.startsWith(release), [CN, release]);
    assert.equal((await keys(page)).filter(key => key.startsWith('api:')).length, 2, 'one entry per path');
    if (release[0] === 'b') await page.close();
  }

  // Another region has its own entry and leaves the first one alone.
  const jp = await page.evaluate(path => api(path).then(d => d.meta.libraryRegion), JP);
  assert.equal(jp, 'jp');
  assert.equal(await page.evaluate(path => api(path).then(d => d.meta.libraryRegion), CN), 'cn');
  await page.waitForFunction(async path => Boolean(await window.idbCache105.readStatic(path)), JP);

  // A tab of the previous release stays usable next to a new one, and both share the entry.
  release = 'd'.repeat(16);
  const newer = await open();
  await newer.waitForFunction(async ([path, release]) => (await window.idbCache105.readStatic(path)).meta.state.startsWith(release), [CN, release]);
  assert.ok(await page.evaluate(path => api(path).then(d => d.songs.length), CN) > 1000);
  await page.close();

  // The server fails after a release: the stored catalog keeps the site usable, and the next visit asks again.
  release = 'e'.repeat(16);
  answer = async (route, path) => { if (path !== CN) return false; await route.fulfill({ status: 503, json: { error: 'busy' } }); return true; };
  calls = [];
  page = await open();
  assert.ok(await page.evaluate(() => rows.length) > 1000, 'a failed check falls back to the stored catalog');
  assert.ok(!(await meta(page, CN)).state.startsWith(release), 'a failed check is not recorded as current');
  await page.close();
  // Without stored data the failure is reported as before.
  assert.equal(await newer.evaluate(path => window.idbCache105.writeStatic(path, { etag: '', state: '', epoch: 'other', checkedAt: 0, usedAt: Date.now() }, { songs: [] })
    .then(() => api(path)).then(() => 'answered', e => e.status), CN), 503, 'data of another catalog release is never a fallback');

  // Changed content replaces the entry.
  answer = async (route, path) => {
    if (path !== CN) return false;
    const response = await route.fetch({ headers: { ...route.request().headers(), 'if-none-match': '' } }), data = await response.json();
    data.songs[0].title = 'changed title';
    await route.fulfill({ status: 200, headers: { 'content-type': 'application/json', etag: '"changed"' }, body: JSON.stringify(data) });
    return true;
  };
  page = await open();
  assert.equal(await page.evaluate(() => queryCatalog.songs[0].title), 'changed title');
  await page.waitForFunction(async path => (await window.idbCache105.readStatic(path)).meta.etag === '"changed"', CN);
  answer = null;

  // Data can change without a release: after a day the stored copy is used and checked in the background.
  await store(page, (kv, out, [key, day]) => { kv.get(key).onsuccess = e => kv.put({ ...e.target.result, checkedAt: Date.now() - 2 * day }, key); }, ['api-meta:' + CN, DAY]);
  calls = [];
  await page.reload();
  await page.waitForFunction(() => typeof current !== 'undefined' && current && !document.body.classList.contains('app-loading'));
  assert.equal(await page.evaluate(() => queryCatalog.songs[0].title), 'changed title', 'the stored copy is shown at once');
  await page.waitForFunction(async path => (await window.idbCache105.readStatic(path)).meta.etag !== '"changed"', CN);
  assert.deepEqual(catalogCalls(CN), [[200, true]]);

  // Clean-up: entries of the old format and unused paths go, player snapshots and current data stay.
  await store(page, (kv, out, day) => {
    for (let i = 0; i < 5; i++) kv.put({ at: 1, data: { songs: [] } }, 'static:rev' + i + ':cn-2026-12-10:/api/catalog/query?region=cn');
    kv.put({ songs: [] }, 'api:/api/maps'); kv.put({ etag: '"x"', state: 'x', epoch: '', checkedAt: 0, usedAt: Date.now() - 31 * day }, 'api-meta:/api/maps');
    kv.put({ at: Date.now(), data: { scores: [1] } }, 'source:s1:100:cn_arcade:0:');
  }, DAY);
  await page.evaluate(() => window.idbCache105.pruneStatic());
  const left = await keys(page);
  assert.deepEqual(left.filter(key => key.startsWith('static:') || key.includes('/api/maps')), []);
  for (const key of ['api:' + CN, 'api-meta:' + CN, 'api:' + JP, 'source:s1:100:cn_arcade:0:']) assert.ok(left.includes(key), key + ' must stay');

  // A newer sync replaces older snapshots of the same source only.
  const sources = await page.evaluate(async () => {
    const cache = window.idbCache105, other = 'source:s10:50:cn_arcade:0:';
    await cache.set(other, { at: Date.now(), data: { scores: [2] } });
    await cache.cachedSource({ id: 's1', syncedAt: 200, prefSig: 'p' }, async () => ({ scores: [3] }));
    await cache.cachedSource({ id: 's1', syncedAt: 150, prefSig: 'p' }, async () => ({ scores: [4] }));
    return Promise.all(['source:s1:100:cn_arcade:0:', 'source:s1:200:cn_arcade:0:p', other].map(key => cache.get(key).then(v => v?.data.scores[0] ?? null)));
  });
  assert.deepEqual(sources, [null, 3, 2]);
  await context.close();
  console.log('PASS data-cache: one entry per path, 304 after a release, regions, tabs, failures, changes and clean-up.');
} finally {
  await browser.close();
  await server.close();
}
