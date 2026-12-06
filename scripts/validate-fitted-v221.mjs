#!/usr/bin/env node
/**
 * v221 Phase 1 offline validation.
 * Re-runs the pure v188 engine on both the archived v188 input and the fresh
 * single-query D1 aggregate, then checks the frozen deleted/historical-WE table
 * and the merged 2,651-entry universe. Read-only with respect to src/.
 */
import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import {
  computeFittedV188,
  sourceMaskForResult,
  resultToFittedEntry,
} from '../src/fitted-model221.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const AUDIT = path.join(ROOT, 'audit/fitted-constants-v221');
const CACHE = path.join(AUDIT, '02-data/raw-stats-cache');
const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));

const current = readJson(path.join(AUDIT, '02-data/fitted-constants188-v208.json'));
const deletedSongs = readJson(path.join(ROOT, 'src/deleted-songs-jp.json'));
const officialByKey = new Map();
for (const song of deletedSongs.songs || []) {
  for (const difficulty of song.difficulties || []) {
    if (Number(difficulty.difficulty) < 5) {
      officialByKey.set(`${song.id}:${difficulty.difficulty}`, Number(difficulty.level_value));
    }
  }
}
const deletedRows = readJson(path.join(AUDIT, '02-data/d1-deleted-v221.json'));
const deletedN = new Map(deletedRows.map(row => [`${row.song_id}:${row.difficulty}`, Number(row.n)]));
const frozen = readJson(path.join(ROOT, 'src/fitted-deleted-frozen221.json'));
const frozenMeta = readJson(path.join(AUDIT, '03-validation/frozen-meta221.json'));
const original = readJson(path.join(AUDIT, '03-validation/fitted-3editions-recomputed.json'));
const activeSaved = readJson(path.join(AUDIT, '03-validation/v221-active-d1.json'));
const catalogs = readJson(path.join(CACHE, 'catalogs.json'));
const csBands = readJson(path.join(CACHE, 'chunisupport-all-bands.json'));
const csExtra = readJson(path.join(CACHE, 'cs-extra.json'));
const recLive = readJson(path.join(CACHE, 'chunirec-live.json'));

const oldSiteRows = [];
for (const file of ['d1-exp-ult.json', 'd1-mas-1.json', 'd1-mas-2.json', 'd1-we.json']) {
  oldSiteRows.push(...(readJson(path.join(CACHE, file))[0]?.results || []));
}
const freshSiteRows = readJson(path.join(AUDIT, '02-data/d1-v221-aggregate.json'));

const inputBase = {
  cnCat: catalogs.cnCat,
  jpCat: catalogs.jpCat,
  cnWeSongs: catalogs.cnWeSongs || [],
  csBands,
  csExtra,
  recLive,
};

function runEngine(siteRows) {
  const input = { ...inputBase, siteRows };
  const t0 = performance.now();
  const first = computeFittedV188(input);
  const t1 = performance.now();
  const second = computeFittedV188(input);
  const t2 = performance.now();
  let idemMax = 0;
  const secondByKey = new Map(second.map(r => [r.key, r]));
  for (const a of first) {
    const b = secondByKey.get(a.key);
    for (const edition of ['site', 'ext', 'hyb']) {
      idemMax = Math.max(idemMax, Math.abs(Number(a[edition].fit) - Number(b[edition].fit)));
    }
  }
  return { results: first, firstMs: t1 - t0, secondMs: t2 - t1, idemMax, heap: process.memoryUsage() };
}

const auditRun = runEngine(oldSiteRows);
const freshRun = runEngine(freshSiteRows);

const valuesOf = entry => Array.isArray(entry) ? entry.map(Number) : [Number(entry), Number(entry), Number(entry)];
const resultValues = result => [Number(result.site.fit), Number(result.ext.fit), Number(result.hyb.fit)];
const abs = value => Math.abs(value);
const percentile = (values, q) => {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.min(sorted.length - 1, Math.max(0, Math.floor((sorted.length - 1) * q)));
  return sorted[index];
};
const summarize = values => {
  const list = values.map(Number).filter(Number.isFinite);
  return {
    count: list.length,
    median: Number(percentile(list, 0.5).toFixed(4)),
    p95: Number(percentile(list, 0.95).toFixed(4)),
    max: Number((list.length ? Math.max(...list) : 0).toFixed(4)),
    mean: Number((list.reduce((s, v) => s + v, 0) / Math.max(1, list.length)).toFixed(4)),
  };
};

// 1. Engine vs archived v188 output.
const originalByKey = new Map(original.map(r => [r.key, r]));
const engineAbs = [];
let engineMissing = 0;
for (const a of auditRun.results) {
  const o = originalByKey.get(a.key);
  if (!o) { engineMissing++; continue; }
  const av = resultValues(a);
  const ov = resultValues(o);
  for (let i = 0; i < 3; i++) engineAbs.push(abs(av[i] - ov[i]));
}
const engineAudit = {
  charts: auditRun.results.length,
  originalCharts: original.length,
  values: engineAbs.length,
  missing: engineMissing,
  diff: summarize(engineAbs),
  firstMs: Number(auditRun.firstMs.toFixed(2)),
  secondMs: Number(auditRun.secondMs.toFixed(2)),
  idempotencyMaxDiff: auditRun.idemMax,
};

// 2. Fresh run vs the saved fresh output, current table, and idempotency.
let savedMismatch = 0;
const savedByKey = new Map(activeSaved.map(r => [r.key, r]));
for (const a of freshRun.results) {
  const s = savedByKey.get(a.key);
  if (!s) { savedMismatch++; continue; }
  const av = resultValues(a);
  const sv = resultValues(s);
  for (let i = 0; i < 3; i++) if (Math.abs(av[i] - sv[i]) > 1e-9) savedMismatch++;
}
const activeDelta = { site: [], ext: [], hyb: [] };
const activeTop = [];
let activeChanged = 0;
for (const a of freshRun.results) {
  const cur = valuesOf(current.m[a.key]);
  const next = resultValues(a);
  const delta = next.map((v, i) => v - cur[i] / 100);
  for (let i = 0; i < 3; i++) activeDelta[['site', 'ext', 'hyb'][i]].push(abs(delta[i]));
  if (delta.some(d => Math.abs(d) > 0.0001)) {
    activeChanged++;
    activeTop.push({
      key: a.key,
      title: a.title,
      current: cur,
      next: next.map(v => Number(v.toFixed(2))),
      delta: delta.map(v => Number(v.toFixed(2))),
    });
  }
}
activeTop.sort((a, b) => Math.max(...b.delta.map(abs)) - Math.max(...a.delta.map(abs)));
const freshOutput = {
  charts: freshRun.results.length,
  savedMismatch,
  idempotencyMaxDiff: freshRun.idemMax,
  firstMs: Number(freshRun.firstMs.toFixed(2)),
  secondMs: Number(freshRun.secondMs.toFixed(2)),
  heapUsedMB: Number((freshRun.heap.heapUsed / 1048576).toFixed(1)),
  rssMB: Number((freshRun.heap.rss / 1048576).toFixed(1)),
  vsCurrent: {
    changed: activeChanged,
    site: summarize(activeDelta.site),
    ext: summarize(activeDelta.ext),
    hyb: summarize(activeDelta.hyb),
    top: activeTop.slice(0, 10),
  },
};

// 3. Frozen table vs current and last-known official constants.
const frozenDelta = [];
const frozenTop = [];
let frozenChanged = 0;
for (const [key, entry] of Object.entries(frozen.m)) {
  const cur = valuesOf(current.m[key]);
  const next = valuesOf(entry);
  const siteDelta = next[0] / 100 - cur[0] / 100;
  frozenDelta.push(abs(siteDelta));
  if (Math.abs(siteDelta) > 0.0001) {
    frozenChanged++;
    frozenTop.push({
      key,
      current: cur,
      next,
      src: frozen.src[key],
      delta: Number(siteDelta.toFixed(2)),
    });
  }
}
frozenTop.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));

const officialRows = [];
for (const [key, entry] of Object.entries(frozen.m)) {
  if (Number(key.split(':')[1]) >= 5) continue;
  const official = officialByKey.get(key);
  if (!Number.isFinite(official)) continue;
  officialRows.push({
    key,
    n: deletedN.get(key) || 0,
    official,
    ours: valuesOf(entry)[0] / 100,
    hyb: valuesOf(entry)[2] / 100,
    current: valuesOf(current.m[key])[0] / 100,
  });
}
function officialStats(minN) {
  const rows = officialRows.filter(row => row.n >= minN);
  const maeOurs = rows.reduce((sum, row) => sum + abs(row.ours - row.official), 0) / Math.max(1, rows.length);
  const maeHyb = rows.reduce((sum, row) => sum + abs(row.hyb - row.official), 0) / Math.max(1, rows.length);
  const maeCurrent = rows.reduce((sum, row) => sum + abs(row.current - row.official), 0) / Math.max(1, rows.length);
  let better = 0, worse = 0, tie = 0, hybBetter = 0, hybWorse = 0, hybTie = 0;
  const top = [];
  for (const row of rows) {
    const a = abs(row.ours - row.official);
    const h = abs(row.hyb - row.official);
    const b = abs(row.current - row.official);
    if (a < b) better++;
    else if (a > b) worse++;
    else tie++;
    if (h < b) hybBetter++;
    else if (h > b) hybWorse++;
    else hybTie++;
    top.push({ ...row, oursError: Number(a.toFixed(2)), hybError: Number(h.toFixed(2)), currentError: Number(b.toFixed(2)), delta: Number((a - b).toFixed(2)), hybDelta: Number((h - b).toFixed(2)) });
  }
  top.sort((a, b) => b.hybDelta - a.hybDelta);
  return {
    n: rows.length,
    maeOurs: Number(maeOurs.toFixed(3)),
    maeHyb: Number(maeHyb.toFixed(3)),
    maeCurrent: Number(maeCurrent.toFixed(3)),
    better,
    worse,
    tie,
    hybBetter,
    hybWorse,
    hybTie,
    top: top.slice(0, 10),
  };
}
const frozenOutput = {
  count: frozen.count,
  deleted: Object.keys(frozen.m).filter(key => Number(key.split(':')[1]) < 5).length,
  historicalWe: Object.keys(frozen.m).filter(key => Number(key.split(':')[1]) === 5).length,
  changedVsCurrent: frozenChanged,
  diffVsCurrent: summarize(frozenDelta),
  topVsCurrent: frozenTop.slice(0, 10),
  official: {
    all: officialStats(0),
    n10: officialStats(10),
  },
  cv: frozenMeta.ridge.cvStats,
  weights: frozenMeta.ridge.weights,
};

// 4. Merge and structural checks.
const merged = new Map();
let overlap = 0;
for (const a of freshRun.results) {
  merged.set(a.key, { m: resultToFittedEntry(a), src: sourceMaskForResult(a) });
}
for (const [key, entry] of Object.entries(frozen.m)) {
  if (merged.has(key)) overlap++;
  merged.set(key, { m: valuesOf(entry), src: Number(frozen.src[key]) });
}
const mergedKeys = new Set(merged.keys());
const currentKeys = new Set(Object.keys(current.m));
const missingFromMerged = [...currentKeys].filter(key => !mergedKeys.has(key));
const extraInMerged = [...mergedKeys].filter(key => !currentKeys.has(key));
let invalidTriples = 0;
let invalidSrc = 0;
for (const [key, entry] of merged) {
  if (!Array.isArray(entry.m) || entry.m.length !== 3 || entry.m.some(v => !Number.isInteger(v) || v < 100 || v > 1650)) invalidTriples++;
  if (!Number.isInteger(entry.src) || entry.src < 1 || entry.src > 7) invalidSrc++;
}
const srcDistribution = {};
for (const entry of merged.values()) srcDistribution[entry.src] = (srcDistribution[entry.src] || 0) + 1;

// 5. Specific charts and special-19.
const specifiedKeys = ['964:3', '640:3', '296:3', '647:3', '2173:3', '988:3', '2259:3', '2016:3', '215:3', '42:3', '779:3'];
const specified = specifiedKeys.map(key => ({
  key,
  current: valuesOf(current.m[key]),
  frozen: valuesOf(frozen.m[key]),
  src: frozen.src[key],
}));
const special19 = frozenMeta.special19.map(key => ({
  key,
  current: valuesOf(current.m[key]),
  frozen: valuesOf(frozen.m[key]),
  src: frozen.src[key],
}));

const report = {
  generatedAt: new Date().toISOString(),
  engineAudit,
  freshOutput,
  frozenOutput,
  merge: {
    total: merged.size,
    overlap,
    missingFromMerged,
    extraInMerged,
    invalidTriples,
    invalidSrc,
    srcDistribution,
  },
  specified,
  special19,
};
const out = path.join(AUDIT, '03-validation/phase1-report.json');
fs.writeFileSync(out, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({
  engineAudit: { charts: engineAudit.charts, values: engineAudit.values, missing: engineAudit.missing, diff: engineAudit.diff, idem: engineAudit.idempotencyMaxDiff, ms: engineAudit.firstMs },
  freshOutput: { charts: freshOutput.charts, savedMismatch: freshOutput.savedMismatch, idem: freshOutput.idempotencyMaxDiff, ms: freshOutput.firstMs, heapMB: freshOutput.heapUsedMB, changed: freshOutput.vsCurrent.changed, site: freshOutput.vsCurrent.site, hyb: freshOutput.vsCurrent.hyb },
  frozenOutput: { count: frozenOutput.count, changed: frozenOutput.changedVsCurrent, diff: frozenOutput.diffVsCurrent, officialAll: frozenOutput.official.all, officialN10: frozenOutput.official.n10, cv: frozenOutput.cv },
  merge: report.merge,
  report: out,
}, null, 2));
