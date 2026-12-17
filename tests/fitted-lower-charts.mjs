import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { computeFittedV188, sourceMaskForResult, resultToFittedEntry } from '../src/fitted-model221.js';
import { FITTED_DAILY_SQL221, loadCatalogs221, buildFittedTable221, assertFittedTable221 } from '../src/fitted-refresh221.js';

// The expanded read must keep the mixed B50 column, the score floor and the
// original high-chart / WE buckets. B30 is deliberately in another band.
const db = new DatabaseSync(':memory:');
db.exec(`
  CREATE TABLE samples(sample_key TEXT, source_id INTEGER, rating REAL, rating_b30 REAL);
  CREATE TABLE sources(id INTEGER, payload TEXT);
  CREATE TABLE sample_charts(sample_key TEXT, song_id INTEGER, difficulty INTEGER, score INTEGER, lamp TEXT);
  INSERT INTO samples VALUES ('a',1,16.32,17.5), ('b',2,16.45,15.1), ('c',3,16.50,17.8);
  INSERT INTO sources VALUES (1,'{"scores":[{"id":8,"level_index":5,"score":1009000}]}');
  INSERT INTO sample_charts VALUES
    ('a',1,0,1010000,''), ('b',1,0,1007500,''), ('c',1,0,949999,''),
    ('a',1,1,950000,''), ('c',1,1,1009000,'alljustice'),
    ('a',1,2,1005000,''), ('b',1,2,1000000,''), ('c',1,3,975000,'');
`);
const rows = db.prepare(FITTED_DAILY_SQL221).all();
db.close();
assert.deepEqual({ ...rows.find(r => r.d === 0) },
  { sid: 1, d: 0, b: 160, n: 2, sssp: 1, sss: 2, ssp: 2, ss: 2, s_cnt: 2, aj: 1 });
assert.deepEqual(rows.filter(r => r.d === 1).map(r => [r.b, r.n, r.aj]), [[160, 1, 0], [165, 1, 1]]);
assert.deepEqual(rows.filter(r => r.d >= 2).map(r => [r.d, r.b]), [[2, 163], [2, 164], [3, 165], [5, 163]]);

const song = (id, d, level_value, flags = {}) => ({
  id, title: 'Song ' + id, difficulties: [{ difficulty: d, level_value, ...flags }],
});
const row = (sid, d, n, hits, b = 163) => ({
  sid, d, n, b, s_cnt: hits, ss: hits, ssp: hits, sss: hits, sssp: hits, aj: hits,
});
const songs = [], siteRows = [];
for (const [d, c] of [[0, 2], [1, 8], [2, 11.2]]) {
  for (let id = 1; id <= 16; id++) {
    songs.push(song(id, d, c));
    siteRows.push(row(id, d, 20, id === 1 ? 20 : id === 2 ? 0 : 10));
  }
  // Split the minimum three players over multiple buckets.
  songs.push(song(17, d, c), song(18, d, c), song(19, d, c));
  siteRows.push(row(17, d, 1, 1, 160), row(17, d, 2, 2, 164), row(18, d, 2, 2));
}
for (let i = 0; i < 16; i++) {
  songs.push(song(100 + i, 3, 14 + i / 10));
  siteRows.push(row(100 + i, 3, 20, 18 - i));
}
songs.push(song(20, 2, 12), song(21, 1, 8, { defaultLocked: true }), song(22, 1, 8, { deleted: true }));
siteRows.push(row(20, 2, 32, 20), row(21, 1, 36, 12), row(22, 1, 36, 12), row(23, 1, 36, 12));
const input = { cnCat: { songs }, jpCat: { songs: [song(1, 2, 11.6), song(23, 1, 8)] }, siteRows };
const baseline = computeFittedV188({ ...input, siteRows: siteRows.filter(r => r.d >= 2), includeLow: false });
const expanded = computeFittedV188(input);
assert.deepEqual(expanded.filter(c => !c.lowSite), baseline, 'older EXP / MAS curves remain identical');
assert.ok(baseline.some(c => c.key === '20:2'), 'EXP 12 remains on its original model');
const byKey = new Map(expanded.map(c => [c.key, c]));
for (const d of [0, 1, 2]) {
  const easy = byKey.get('1:' + d), hard = byKey.get('2:' + d), sparse = byKey.get('17:' + d);
  assert.ok(easy.site.delta < 0 && hard.site.delta > 0);
  assert.equal(sparse.site.n, 3);
  assert.ok(Math.abs(sparse.site.delta) < Math.abs(easy.site.delta), 'sparse estimates shrink more');
  assert.equal(sourceMaskForResult(easy), 5, 'only site measured, external remains official');
  assert.equal(easy.hyb.fit, easy.site.fit);
  assert.equal(easy.ext.n, 0);
  assert.equal(byKey.has('18:' + d), false, 'two players are not sufficient');
  assert.equal(byKey.has('19:' + d), false, 'no observed plays');
}
assert.equal(byKey.get('1:2').official, 11.2, 'use current CN value even when JP differs');
for (const id of [21, 22, 23]) assert.equal(byKey.has(id + ':1'), false, 'locked, deleted, JP-only');

// Identical within-band rates must not penalise a chart whose players are
// almost entirely in the weaker band. A chart cannot supply its own baseline.
const testBands = {
  cnCat: { songs: songs.filter(s => s.id <= 16 && s.difficulties[0].difficulty === 0) }, jpCat: { songs: [] },
  siteRows: Array.from({ length: 16 }, (_, i) =>
    [row(i + 1, 0, i ? 5 : 50, 0, 145), row(i + 1, 0, i ? 50 : 5, i ? 50 : 5, 175)]).flat(),
};
assert.equal(computeFittedV188(testBands)[0].site.fit, 2);
assert.deepEqual(computeFittedV188({ ...testBands, siteRows: testBands.siteRows.slice(0, 2) }), []);
const floor = computeFittedV188({ ...input, cnCat: { songs: testBands.cnCat.songs.map(s => song(s.id, 0, 1)) } });
assert.equal(floor.find(c => c.id === 1).site.fit, 1);

const helpers = { sourceMaskForResult, resultToFittedEntry };
const table = buildFittedTable221({ activeResults: expanded, helpers });
assert.deepEqual(table.m['1:2'], [Math.round(byKey.get('1:2').site.fit * 100), 1120, Math.round(byKey.get('1:2').site.fit * 100)]);
assert.equal(table.src['1:2'], 5);
assert.equal(table.regions['1:2'], 3);
assert.throws(() => assertFittedTable221({ m: Array(3000).fill(null) }, { baselineActiveCount: 2200, addedLowCount: 1500 }), /retention/);

const calls = [];
globalThis.queryCatalogFor = async (region, version) => { calls.push([region, version]); return { songs: [] }; };
globalThis.defaultConstantVersion = () => 24527;
try {
  await loadCatalogs221(null);
  assert.deepEqual(calls[0], ['cn', 24527]);
} finally {
  delete globalThis.queryCatalogFor;
  delete globalThis.defaultConstantVersion;
}
console.log('Lower chart fit: SQL buckets, CN coverage, peer controls, source masks, retention and high-chart stability PASS');
