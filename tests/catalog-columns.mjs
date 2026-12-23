// The site reads the catalog in columns (`cols=1`). It must be the same catalog, for every region, and stay smaller.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { gzipSync } from 'node:zlib';
import worker from '../worker/index.js';

const context = vm.createContext({});
vm.runInContext(fs.readFileSync(new URL('../src/catalog-columns.js', import.meta.url), 'utf8'), context);
const { packCatalog, unpackCatalog } = context;
const plain = value => JSON.parse(JSON.stringify(value));
const get = (path, headers = {}) => worker.fetch(new Request('https://columns.test' + path, { headers }), { LXNS_CATALOG_VERSION: '24000' }, { waitUntil() {} });

for (const query of ['region=cn&constantVersion=24527&withWe=1', 'region=cn&constantVersion=24500&includeDeleted=1', 'region=cn&constantVersion=22000', 'region=intl&constantVersion=25000', 'region=intl_all&constantVersion=25000',
  'region=jp&constantVersion=25500', 'region=jp_all&constantVersion=25500', 'region=jp&constantVersion=15000', 'region=cn&constantVersion=20500']) {
  const path = '/api/catalog/query?' + query, whole = await get(path), packed = await get(path + '&cols=1');
  assert.equal(packed.status, 200, query);
  assert.notEqual(packed.headers.get('etag'), whole.headers.get('etag'));
  assert.equal((await get(path + '&cols=1', { 'If-None-Match': packed.headers.get('etag') })).status, 304);
  const wholeText = await whole.text(), packedText = await packed.text(), data = JSON.parse(wholeText);
  assert.ok(data.songs.length > 300, query);
  assert.deepEqual(plain(unpackCatalog(JSON.parse(packedText))), data, query);
  assert.ok(gzipSync(packedText).length < gzipSync(wholeText).length * 0.75, query + ' must be smaller');
}

// Fields that only some songs or charts have, empty lists, and values that look like "missing".
const odd = {
  meta: { version: 1 }, charts: [1], notes: 'top',
  songs: [
    { id: 1, title: 'A', rights: null, difficulties: [{ difficulty: 0, notes: null }, { difficulty: 3, level_value: 0, notes: { total: 3, tap: 3 } }] },
    { id: 2, title: '', difficulties: [] },
    { id: 3, locked: false },
    { id: 5, difficulties: null },
    { id: 6, difficulties: [{ difficulty: 1, notes: 1444 }, { difficulty: 2, notes: { total: 2 } }, { difficulty: 3, notes: 0 }] },
    { id: 4, title: 'D', difficulties: [{ difficulty: 5, kanji: '光', notes: { total: 1, flick: 0 } }, { difficulty: 2 }] }
  ]
};
const before = plain(odd);
assert.deepEqual(plain(unpackCatalog(plain(packCatalog(odd)))), before);
assert.deepEqual(plain(odd), before, 'packing must not change the shared catalog');
assert.deepEqual(plain(unpackCatalog(plain(packCatalog({ songs: [] })))), { songs: [] });
// The test site's mirror and older stored copies answer with the usual form.
assert.equal(unpackCatalog(odd), odd);
assert.equal(unpackCatalog(null), null);
console.log('PASS catalog-columns: same catalog for all regions, smaller, tolerant of the usual form.');
