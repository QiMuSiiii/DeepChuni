import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { computeFittedV188, sourceMaskForResult, resultToFittedEntry } from '../src/fitted-model221.js';
import { loadCatalogs221, refreshDailyFittedConstants221 } from '../src/fitted-refresh221.js';

const song = (id, level_value = 15, difficulty = 3) => ({
  id, title: 'Chart ' + id, version: 25500,
  difficulties: [{ difficulty, level_value, ...(difficulty === 5 ? { star: 4, origin_id: 101 } : {}) }],
});
const sample = (sid, hits, d = 3) => ({
  sid, d, b: 169, n: 60, s_cnt: hits, ss: hits, ssp: hits, sss: hits, sssp: hits, aj: hits,
});
const external = (id, hits) => ({ id, difficulty: 3, players: 60, sssp: hits, aj: hits });
const anchors = Array.from({ length: 20 }, (_, i) => song(100 + i, 14 + i / 10));
const csBands = { '16.9': { charts: [
  ...anchors.map(({ id }, i) => external(id, 58 - 3 * i)),
  ...[1, 2, 3, 4].map(id => external(id, 2)),
] } };
const siteRows = [
  ...anchors.map(({ id }, i) => sample(id, 58 - 3 * i)),
  ...[1, 5, 6, 7, 8, 9].map(id => sample(id, 58)), sample(10, 58, 5),
];
const input = {
  jpCat: {
    songs: [...anchors, song(1), song(2), song(5), { ...song(6), deleted: true }],
    worldsEndSongs: [song(10, null, 5), song(11, null, 5)],
    deletedSongs: [song(7), song(8), song(12)],
  },
  cnCat: { songs: [song(3)], deletedSongs: [song(5, 13)] },
  intlCat: { songs: [song(4), song(5), song(9)] },
  frozen: { m: { '7:3': [1430, 1450, 1440], '5:3': [1200, 1200, 1200] }, src: { '7:3': 3, '5:3': 4 } },
  siteRows, csBands,
};
const catalogs = await loadCatalogs221(null, input);
const results = computeFittedV188({ ...catalogs, siteRows, csBands });
const byId = new Map(results.map(row => [row.id, row]));
const sharedAnchors = computeFittedV188({
  ...catalogs, siteRows, csBands, cnCat: { songs: [...input.cnCat.songs, ...anchors] },
});
assert.deepEqual(results.map(resultToFittedEntry), sharedAnchors.map(resultToFittedEntry),
  'adding CN availability to the JP calibration anchors cannot change any edition');
const jp = byId.get(1);
assert.equal(jp.regions, 2);
assert.equal(jp.version, 25500);
assert.equal(jp.site.src, '站内');
assert.equal(jp.site.n, 60);
assert.equal(jp.ext.n, 60);
assert.equal(jp.hyb.n, 120);
assert.equal(jp.hyb.src, '站内+ChuniSupport');
assert.equal(sourceMaskForResult(jp), 3);
assert.ok(jp.site.fit < jp.hyb.fit && jp.hyb.fit < jp.ext.fit);
// Both sources have unit band weight here. The public components are rounded.
const pS = 0.92 * 60 / (60 + 28), pE = 60 / (60 + 45);
assert.ok(Math.abs(jp.hyb.fit - (pS * jp.site.fit + pE * jp.ext.fit) / (pS + pE)) < 0.01);

for (const [id, regions] of [[2, 2], [3, 1], [4, 4]]) {
  const row = byId.get(id);
  assert.equal(row.regions, regions);
  assert.deepEqual(row.site, { fit: row.official, tier: 15, delta: 0, n: 0, src: '官方基准' });
  assert.notEqual(row.ext.fit, row.official);
  assert.deepEqual(row.hyb, row.ext);
  assert.equal(sourceMaskForResult(row), 2);
}
for (const [id, regions] of [[5, 6], [6, 0], [8, 0], [9, 4], [10, 2]]) {
  const row = byId.get(id);
  assert.equal(row.regions, regions);
  assert.equal(row.site.n, 60);
  assert.equal(row.site.src, '站内');
  assert.deepEqual(row.hyb, { ...row.site, src: '仅站内' });
  assert.equal(sourceMaskForResult(row), 5);
}
assert.equal(byId.get(5).official, 15, 'live JP and INTL take priority over CN deletion');
assert.ok(!byId.has(7) && !byId.has(12), 'frozen and unplayed deletions stay out of the fit');
const wePrior = Number((0.65 * 14.5 + 0.35 * 14.1).toFixed(2));
assert.deepEqual(byId.get(11).site, { fit: wePrior, tier: 14.4, delta: null, n: 0, src: '官方基准' });
assert.equal(sourceMaskForResult(byId.get(11)), 4);
const isolated = computeFittedV188({ ...catalogs, siteRows: [sample(1, 58)], csBands }).find(row => row.id === 1);
assert.equal(isolated.site.n, 0, 'a band without a fitted curve cannot supply a site estimate');
assert.equal(isolated.site.fit, isolated.official);
assert.equal(sourceMaskForResult(isolated), 2);

// Exercise the real daily fallback without private fixtures or an R2 write.
const frozen = structuredClone(input.frozen);
for (let i = 0; i < 2500; i++) {
  frozen.m[(1000 + i) + ':3'] = [1400, 1400, 1400];
  frozen.src[(1000 + i) + ':3'] = 4;
}
const previousTable = { m: {}, src: {} };
for (const key of ['1:3', '2:3', '3:3', '4:3', '9:3', '11:5']) {
  previousTable.m[key] = [1530, 1540, 1535];
  previousTable.src[key] = key === '9:3' ? 4 : 2;
}
const { table, summary } = await refreshDailyFittedConstants221({}, {
  ...input, frozen, dryRun: true, previousTable, staticChunisupport: { charts: {} },
  chunisupportSnapshotToBands: () => ({}), staticChunirec: [{ difficulty: 0 }],
  catalog: { songs: [{ ...song(13), deleted: true }] },
  d1Rows: [...siteRows, sample(13, 58), ...Array.from({ length: 1000 }, (_, i) => sample(5000 + i, 1))],
  computeFittedV188, helpers: { sourceMaskForResult, resultToFittedEntry },
});
assert.equal(summary.csSource, 'previous-ext');
assert.equal(summary.extFallback, 6);
for (const key of ['2:3', '3:3', '4:3', '11:5']) {
  assert.deepEqual(table.m[key], [key === '11:5' ? Math.round(wePrior * 100) : 1500, 1540, 1540]);
  assert.equal(table.src[key], 2);
}
const blended = Number(((0.92 * jp.site.fit + 0.45 * 15.4) / 1.37).toFixed(2));
assert.deepEqual(table.m['1:3'], [jp.site.fit, 15.4, blended].map(x => Math.round(x * 100)));
assert.equal(table.src['1:3'], 3);
assert.equal(table.src['9:3'], 5);
assert.equal(table.m['9:3'][2], table.m['9:3'][0], 'previous official prior cannot dilute a site fit');
assert.deepEqual(table.m['7:3'], input.frozen.m['7:3']);
assert.equal(table.src['7:3'], input.frozen.src['7:3']);
assert.equal(table.regions['5:3'], 6);
assert.equal(table.src['5:3'], 5);
assert.equal(table.src['13:3'], 5);
assert.ok(!Object.hasOwn(table.regions, '13:3'));

// Use the frontend's real combo selection with a JP MATE PLUS default.
const ui = vm.createContext({
  document: { addEventListener() {}, documentElement: { dataset: {} }, body: { dataset: {} } },
  addEventListener() {}, rating: c => c, FITTED_CONSTANTS188: table,
});
ui.window = ui;
for (const name of ['domain', 'features107']) vm.runInContext(readFileSync(new URL('../src/' + name + '.js', import.meta.url), 'utf8'), ui);
ui.defaultConstantVersion = region => region === 'jp' ? 25500 : 25000;
const combo = ui.DeepChuni107;
combo.parseComboCommand('拟合站内50');
const pool = [3, 1].map(level_index => ({ id: 1, version: 25500, level_index, played: true, score: 1009000, constant: level_index === 1 ? 8 : 15 }));
const select = region => Array.from(combo.computeComboB50Rows(pool, { region, version: 24527 }), r => r.constant);
for (const region of ['jp', 'intl', 'jp_all', 'intl_all']) assert.deepEqual(select(region), [jp.site.fit, 8]);
assert.deepEqual(select('cn'), []);
ui.defaultConstantVersion = () => 25000;
assert.deepEqual(select('jp'), [], 'the floor follows the configured JP version');
ui.defaultConstantVersion = undefined;
assert.deepEqual(select('jp'), [jp.site.fit, 8], 'without a version helper the JP floor is 25500');
combo.resetCombo();
assert.deepEqual(select('jp'), [], 'the fitted floor does not change official mode');

// Legacy un-refreshed snapshot entries (src=2, no site samples) must fall back to official constant in site mode,
// while frozen historical deletions keep their frozen site value.
ui.FITTED_CONSTANTS188 = {
  m: { '18:3': [1309, 1309, 1309], '7:3': [1430, 1450, 1440] },
  src: { '18:3': 2, '7:3': 3 },
};
ui.FITTED_DELETED_FROZEN221 = { m: { '7:3': [1430, 1450, 1440] }, src: { '7:3': 3 } };
assert.equal(ui.fittedConstantValue188(18, 3, 'site', { id: 18, level_index: 3, origConstant: 12.6 }), 12.6,
  'legacy src=2 entry falls back to official constant in site mode');
assert.equal(ui.fittedConstantValue188(18, 3, 'ext', { id: 18, level_index: 3, origConstant: 12.6 }), 13.09);
assert.equal(ui.fittedConstantValue188(18, 3, 'hyb', { id: 18, level_index: 3, origConstant: 12.6 }), 13.09);
assert.equal(ui.fittedConstantValue188(7, 3, 'site', { id: 7, level_index: 3, deleted: true, origConstant: 14.0 }), 14.3,
  'frozen deleted chart keeps its frozen site fit');
console.log('All-region fitted constants: site, external, hybrid, WE, deletions, fallback and B50 PASS');
