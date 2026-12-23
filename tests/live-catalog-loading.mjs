// Loading the live catalog from R2: the home page does not wait for it, the data APIs do.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import worker from '../worker/index.js';

const catalog = JSON.parse(fs.readFileSync(new URL('../src/catalog-24000.json', import.meta.url), 'utf8'));
catalog.songs[0].title = 'live catalog marker';
const gates = { 'catalog-data/manifest.json': Promise.withResolvers(), 'catalog-data/catalog-24000.json': Promise.withResolvers() };
const files = {
  'catalog-data/manifest.json': { revision: 'live-1', files: { 'catalog-24000': { key: 'catalog-24000.json', sha256: 'live-1' } } },
  'catalog-data/catalog-24000.json': catalog
};
const reads = [];
const bucket = {
  async get(key) {
    if (!files[key]) return null;
    reads.push(key);
    await gates[key].promise;
    return { arrayBuffer: async () => new TextEncoder().encode(JSON.stringify(files[key])).buffer };
  }
};
const env = { SOCIAL_IMAGES: bucket }, background = [], ctx = { waitUntil: p => background.push(p) };
const get = path => worker.fetch(new Request('https://live-catalog.test' + path), env, ctx);
const settled = p => Promise.race([p.then(() => true), new Promise(r => setTimeout(r, 200, false))]);
const until = async check => { for (let i = 0; i < 200 && !check(); i++) await new Promise(r => setTimeout(r, 5)); assert.ok(check(), String(check)); };

// 1. The page arrives while R2 has not answered at all, and the load goes on in the background.
const page = get('/');
assert.equal(await settled(page), true, 'the home page must not wait for R2');
assert.equal((await page).status, 200);
assert.match(await (await page).text(), /\/app\.js\?v=/);
assert.deepEqual(reads, ['catalog-data/manifest.json'], 'the home page starts the load');
assert.equal(background.length, 2, 'both loads are registered with waitUntil');

// 2. The manifest is in but the data is not: a data request must wait instead of answering from the old catalog.
gates['catalog-data/manifest.json'].resolve();
await until(() => reads.includes('catalog-data/catalog-24000.json'));
const query = get('/api/catalog/query?region=cn');
assert.equal(await settled(query), false, 'a data request waits for a load that is still running');

// 3. Once the data arrives, the request answers with it, and everyone shared one load.
gates['catalog-data/catalog-24000.json'].resolve();
const data = await (await query).json();
assert.ok(data.songs.some(song => song.title === 'live catalog marker'), 'the answer uses the live catalog');
await Promise.all(background);
assert.deepEqual(reads, Object.keys(files), 'one read per file');

// 4. A load that never settles is replaced after a while instead of blocking every later request.
const realNow = Date.now;
try {
  const later = realNow() + 6 * 60_000;
  Date.now = () => later;
  gates['catalog-data/manifest.json'] = Promise.withResolvers();
  const stuck = get('/api/catalog/query?region=cn');
  assert.equal(await settled(stuck), false, 'the next check reads the manifest again');
  gates['catalog-data/manifest.json'] = Promise.withResolvers();
  gates['catalog-data/manifest.json'].resolve();
  assert.equal(await settled(get('/api/catalog/query?region=cn')), false, 'a recent load is still shared');
  Date.now = () => later + 21_000;
  const next = get('/api/catalog/query?region=cn');
  assert.equal(await Promise.race([next.then(() => true), new Promise(r => setTimeout(r, 5000, false))]), true, 'an abandoned load is replaced');
  assert.equal((await next).status, 200);
} finally { Date.now = realNow; }
console.log('PASS live-catalog-loading: the home page does not wait, data requests do, one shared load, a stuck load is replaced.');
