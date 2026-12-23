// The site reads the catalog and the community statistics in columns (`cols=1`). They must be the same data, for every
// region, and stay smaller.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { gzipSync } from 'node:zlib';
import worker from '../worker/index.js';

const context = vm.createContext({});
vm.runInContext(fs.readFileSync(new URL('../src/catalog-columns.js', import.meta.url), 'utf8'), context);
const { packCatalog, unpackCatalog, packRows, unpackRows } = context;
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

const statistics = await (await get('/api/community/chunirec')).text(), columns = await (await get('/api/community/chunirec?cols=1')).text();
const unpacked = JSON.parse(columns);
assert.deepEqual(plain({ ...unpacked, charts: unpackRows(unpacked.charts) }), JSON.parse(statistics));
assert.ok(gzipSync(columns).length < gzipSync(statistics).length * 0.75);

// Records inside records, some without them, and lists, which stay lists.
const nested = [{ id: 1, counts: { a: 1 } }, { id: 2, counts: { a: 2, b: { c: null } } }, { id: 3 }, { id: 4, counts: {}, list: [{ x: 1 }] }, { id: 5, mixed: { y: 1 } }, { id: 6, mixed: 7 }];
assert.deepEqual(plain(unpackRows(plain(packRows(nested)))), nested);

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
console.log('PASS catalog-columns: same catalog for all regions and same statistics, smaller, tolerant of the usual form.');
