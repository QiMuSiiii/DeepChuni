// v266: conditional unlock switch (CONDITIONAL_UNLOCK_ENABLED in src/domain.js).
// Off (current): every live CN song and chart counts toward OP and the board; only content
// before its go-live time stays out.
// On: CN ULTIMA charts need an in-game unlock. An unplayed ULTIMA (or one at or below 950,000)
// counts toward neither OP nor the board, while every MASTER of an available song counts.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { localDB } from '../scripts/local-db.mjs';

const src = fs.readFileSync('worker/index.js', 'utf8')
  .replace(/\bexport\s+default\b/, 'const __d =')
  .replace(/\bexport\s+async\s+function\b/g, 'async function')
  .replace(/\bexport\s+function\b/g, 'function')
  .replace(/\bexport\s+const\b/g, 'const');
const sb = vm.createContext({
  console, URL, URLSearchParams, Request, Response, Headers, TextEncoder, TextDecoder,
  Blob, FormData, AbortController, AbortSignal, crypto, fetch, setTimeout, clearTimeout,
  atob, btoa, structuredClone, CompressionStream, DecompressionStream
});
vm.runInContext(src + '\nglobalThis.__t={ensureCnStandardCatalog107,computeCnStandardMetrics107};', sb);
const t = sb.__t;
const env = { DB: localDB(':memory:'), DATA_KEY: '0'.repeat(64), PASSWORD_PEPPER: 'test-pepper-266' };

const { chartMap, maxOp } = await t.ensureCnStandardCatalog107(env);
const charts = [...chartMap.values()];
const UNLOCK_ON = /const CONDITIONAL_UNLOCK_ENABLED=true/.test(fs.readFileSync('src/domain.js', 'utf8'));
if (!UNLOCK_ON) {
  const locked = charts.filter(c => c.opLocked || c.defaultLocked);
  assert.deepEqual(locked.map(c => c.id + ':' + c.level_index), [], 'with unlock rules off no live CN chart is locked');
  assert.ok(charts.some(c => c.level_index === 4), 'ULTIMA charts count');
  assert.ok(charts.some(c => c.id === 2866 && c.level_index === 3), 'map-gated 12.10 song 2866 counts');
  const full = charts.map(c => ({ id: c.id, level_index: c.level_index, score: 1010000, full_combo: 'alljusticecritical' }));
  const all = await t.computeCnStandardMetrics107(full, {}, env);
  assert.equal(all.cnOpMax, maxOp);
  assert.equal(all.earnedBoard, 'rainbow');
  const ult = charts.find(c => c.level_index === 4);
  const noUlt = await t.computeCnStandardMetrics107(full.filter(r => !(r.id === ult.id && r.level_index === 4)), {}, env);
  assert.equal(noUlt.earnedBoard, 'none', 'an unplayed ULTIMA blocks the board while unlock rules are off');
} else {
const ults = charts.filter(c => c.level_index === 4);
assert.ok(ults.length > 0, 'CN catalog has ULTIMA charts');
assert.ok(ults.every(c => c.opLocked && c.defaultLocked && c.defaultLockScope === 'chart'), 'every CN ULTIMA is a chart-scoped conditional unlock');
const masters = charts.filter(c => c.level_index === 3 && !c.defaultLocked);
assert.ok(masters.length > 1000 && masters.every(c => !c.opLocked), 'MASTER of available songs needs no unlock');

// Every unlocked chart at 1,010,000 AJC: rainbow, and no ULTIMA in the maximum.
const full = charts.filter(c => !c.opLocked).map(c => ({ id: c.id, level_index: c.level_index, score: 1010000, full_combo: 'alljusticecritical' }));
const base = await t.computeCnStandardMetrics107(full, {}, env);
assert.equal(base.earnedBoard, 'rainbow', 'unplayed ULTIMA does not block the board');
assert.equal(base.cnOpMax, maxOp, 'unplayed ULTIMA adds nothing to the maximum');

// A ULTIMA played above 950,000 is unlocked: it joins OP and the board check.
const ult = ults.find(c => Number.isFinite(c.constant) && c.maxOp > (chartMap.get(c.id + ':3')?.maxOp || 0));
assert.ok(ult, 'a ULTIMA whose maximum exceeds its MASTER');
const withUlt = await t.computeCnStandardMetrics107(full.concat([{ id: ult.id, level_index: 4, score: 1010000, full_combo: 'alljusticecritical' }]), {}, env);
assert.ok(withUlt.cnOpMax > base.cnOpMax, 'played ULTIMA raises the maximum');
assert.equal(withUlt.earnedBoard, 'rainbow');
const weakUlt = await t.computeCnStandardMetrics107(full.concat([{ id: ult.id, level_index: 4, score: 1006000 }]), {}, env);
assert.notEqual(weakUlt.earnedBoard, 'rainbow', 'an unlocked ULTIMA below SSS blocks rainbow');
const lowUlt = await t.computeCnStandardMetrics107(full.concat([{ id: ult.id, level_index: 4, score: 900000 }]), {}, env);
assert.equal(lowUlt.cnOpMax, base.cnOpMax, 'ULTIMA at or below 950,000 stays out (not proven unlocked)');
assert.equal(lowUlt.earnedBoard, 'rainbow');
// Leaderboard metrics ignore per-player manual lock settings, so everyone is ranked by one rule.
const manual = await t.computeCnStandardMetrics107(full, { opUnlockedCharts: [ult.id + ':4'], opExcludedCharts: [masters[0].id + ':3'] }, env);
assert.equal(manual.cnOpMax, base.cnOpMax, 'manual lock settings do not change leaderboard metrics');
assert.equal(manual.earnedBoard, 'rainbow');

// An unplayed MASTER of an available song blocks the board.
const missing = full.filter(r => !(r.id === masters[0].id && r.level_index === 3));
const noMaster = await t.computeCnStandardMetrics107(missing, {}, env);
assert.equal(noMaster.earnedBoard, 'none', 'unplayed MASTER blocks the board');
}

console.log('v266 CN ULTIMA conditional unlock PASSED');
