// v221 offline recomputation CLI.
// Uses the pure v188 core in src/fitted-model221.js; no D1/R2 writes.
//
// Usage:
//   node scripts/recompute-fitted-v221.mjs --mode audit
//   node scripts/recompute-fitted-v221.mjs --mode d1 --out <path>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { performance } from 'node:perf_hooks';
import { computeFittedV188 } from '../src/fitted-model221.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const AUDIT = path.join(ROOT, 'audit/fitted-constants-v221');
const CACHE = path.join(AUDIT, '02-data/raw-stats-cache');
const readJson = p => JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
const arg = (name, fallback = null) => {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : fallback;
};
const mode = arg('--mode', 'audit');
const out = arg('--out', path.join(AUDIT, '03-validation', `v221-active-${mode}.json`));

const catalogs = readJson(path.join(CACHE, 'catalogs.json'));
const csBands = readJson(path.join(CACHE, 'chunisupport-all-bands.json'));
const csExtra = readJson(path.join(CACHE, 'cs-extra.json'));
const recLive = readJson(path.join(CACHE, 'chunirec-live.json'));

let siteRows;
if (mode === 'audit') {
  siteRows = [];
  for (const f of ['d1-exp-ult.json', 'd1-mas-1.json', 'd1-mas-2.json', 'd1-we.json']) {
    siteRows.push(...(readJson(path.join(CACHE, f))[0]?.results || []));
  }
} else if (mode === 'd1') {
  siteRows = readJson(path.join(AUDIT, '02-data/d1-v221-aggregate.json'));
} else if (mode === 'compact') {
  siteRows = readJson(path.join(AUDIT, '02-data/d1-v221-compact.json'));
} else {
  throw new Error('mode must be audit, d1 or compact');
}

const input = {
  cnCat: catalogs.cnCat,
  jpCat: catalogs.jpCat,
  cnWeSongs: catalogs.cnWeSongs || [],
  siteRows,
  csBands,
  csExtra,
  recLive,
};

const single = process.argv.includes('--single');
const t0 = performance.now();
const first = computeFittedV188(input);
const t1 = performance.now();
let second = null;
let t2 = t1;
if (!single) {
  second = computeFittedV188(input);
  t2 = performance.now();
}
const heap = process.memoryUsage();
const byKey = new Map(first.map(r => [r.key, r]));
let idemMax = 0;
if (second) {
  const byKey2 = new Map(second.map(r => [r.key, r]));
  for (const [k, a] of byKey) {
    const b = byKey2.get(k);
    for (const ed of ['site', 'ext', 'hyb']) {
      idemMax = Math.max(idemMax, Math.abs(Number(a[ed].fit) - Number(b[ed].fit)));
    }
  }
}
fs.writeFileSync(out, JSON.stringify(first, null, 2));

console.log(JSON.stringify({
  mode,
  runs: single ? 1 : 2,
  charts: first.length,
  siteRows: siteRows.length,
  firstMs: Math.round((t1 - t0) * 100) / 100,
  secondMs: single ? null : Math.round((t2 - t1) * 100) / 100,
  heapUsedMB: Math.round(heap.heapUsed / 1048576 * 10) / 10,
  rssMB: Math.round(heap.rss / 1048576 * 10) / 10,
  idempotencyMaxDiff: single ? null : idemMax,
  output: out,
}, null, 2));

// Compare against the original v188 audit output when using audit inputs.
if (mode === 'audit') {
  const original = readJson(path.join(AUDIT, '03-validation/fitted-3editions-recomputed.json'));
  const origByKey = new Map(original.map(r => [r.key, r]));
  const diffs = [];
  let median = 0, p95 = 0, max = 0;
  for (const [k, a] of byKey) {
    const o = origByKey.get(k);
    if (!o) continue;
    for (const ed of ['site', 'ext', 'hyb']) {
      const d = Math.abs(Number(a[ed].fit) - Number(o[ed].fit));
      diffs.push({ k, ed, d });
      max = Math.max(max, d);
    }
  }
  diffs.sort((a, b) => a.d - b.d);
  const vals = diffs.map(x => x.d);
  median = vals[Math.floor(vals.length / 2)] || 0;
  p95 = vals[Math.floor(vals.length * 0.95)] || 0;
  const top = diffs.slice().sort((a, b) => b.d - a.d).slice(0, 10);
  console.log(JSON.stringify({ compareOriginal: { values: diffs.length, median, p95, max, top }, missingInNew: original.filter(r => !byKey.has(r.key)).length }, null, 2));
}
