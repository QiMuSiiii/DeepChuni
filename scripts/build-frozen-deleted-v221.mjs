#!/usr/bin/env node
/**
 * v221 · one-off frozen deleted-song table builder.
 * Output: src/fitted-deleted-frozen221.json
 *
 * This file is intentionally NOT part of the daily worker. It runs offline,
 * reads the fresh D1 aggregate, the v221 active recomputation, the v206
 * baseline and the chunirec snapshot, and freezes deleted songs / historical
 * WE. All values are integer hundredths.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGaussianDebias, FITTED_DEBIAS_BANDWIDTH } from '../src/fitted-debias221.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = p => JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
const AUDIT = path.join(ROOT, 'audit/fitted-constants-v221');
const DATA = path.join(AUDIT, '02-data');
const CACHE = path.join(DATA, 'raw-stats-cache');

const current = readJson(path.join(AUDIT, '02-data/fitted-constants188-v208.json'));
const v206 = readJson(path.join(DATA, 'fitted-constants188-v206.json'));
const d1Deleted = readJson(path.join(DATA, 'd1-deleted-v221.json'));
const d1Audit = readJson(path.join(DATA, 'd1-deleted-fit.json'));
const active = readJson(path.join(AUDIT, '03-validation/v221-active-d1.json'));
const catalogs = readJson(path.join(CACHE, 'catalogs.json'));
const history = readJson(path.join(ROOT, 'src/history-snapshots.json'));
const deleted = readJson(path.join(ROOT, 'src/deleted-songs-jp.json'));
const recLive = readJson(path.join(CACHE, 'chunirec-live.json'));
const zlib = await import('node:zlib');
const mate = JSON.parse(zlib.gunzipSync(Buffer.from(history['25000'].gzip, 'base64')));

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const median = arr => {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : 0.5 * (s[m - 1] + s[m]);
};
const quantile = (arr, q) => {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.max(0, Math.floor((s.length - 1) * q)))];
};
const logit = p => {
  const q = clamp(p, 0.001, 0.999);
  return Math.log(q / (1 - q));
};

const valueOf = v => Array.isArray(v) ? Number(v[1]) : Number(v);
const tripleOf = v => Array.isArray(v) && v.length >= 3
  ? [Number(v[0]), Number(v[1]), Number(v[2])]
  : [Number(v), Number(v), Number(v)];

// ---------------------------------------------------------------- deleted ids / active sets
const deletedIds = new Set((deleted.songs || []).map(s => Number(s.id)));
const deletedByKey = new Map();
for (const s of deleted.songs || []) {
  for (const d of s.difficulties || []) {
    if (Number(d.difficulty) < 5) deletedByKey.set(`${s.id}:${d.difficulty}`, { song: s, chart: d });
  }
}
const activeRegular = new Set();
for (const s of mate.songs || []) for (const d of s.difficulties || []) if (Number(d.difficulty) < 5) activeRegular.add(`${s.id}:${d.difficulty}`);
for (const s of catalogs.cnCat.songs || []) for (const d of s.difficulties || []) if (Number(d.difficulty) < 5) activeRegular.add(`${s.id}:${d.difficulty}`);
const activeWe = new Set([
  ...(mate.worldsEndSongs || []).map(s => Number(s.id)),
  ...(catalogs.cnWeSongs || []).map(s => Number(s.id)),
]);

// ---------------------------------------------------------------- chart-level D1 stats
const stat = new Map();
for (const r of d1Deleted) {
  if (Number(r.difficulty) > 4) continue;
  const key = `${r.song_id}:${r.difficulty}`;
  stat.set(key, {
    key,
    n: Number(r.n) || 0,
    n_rb: Number(r.n_rb) || 0,
    avgRb: Number.isFinite(Number(r.avg_rb)) ? Number(r.avg_rb) : 16.8,
    avgScore: Number.isFinite(Number(r.avg_sc95)) ? Number(r.avg_sc95) : null,
    sssp: Number(r.sssp_cnt) || 0,
    sss: Number(r.sss_cnt) || 0,
    ssp: Number(r.ssp_cnt) || 0,
    ss: Number(r.ss_cnt) || 0,
    s_cnt: Number(r.s_cnt) || 0,
    sp: 0,
    aj: Number(r.aj_cnt) || 0,
    fc: 0,
  });
}

// ---------------------------------------------------------------- chunirec presence (title+difficulty)
const normLoose = t => String(t || '').normalize('NFKC').toLowerCase().replace(/[\s~～\-‐‑‒–—―'"`’‘“”・.:：!！?？/／]+/g, '');
const recRows = Array.isArray(recLive) ? recLive : [];
const recByTitle = new Map();
const recWe = [];
for (const r of recRows) {
  if (Number(r.difficulty) === 5) recWe.push(r);
  else recByTitle.set(`${normLoose(r.title)}:${r.difficulty}`, r);
}
function hasExtActual(key, title, diff, kanji = '') {
  if (diff === 5) {
    const want = `${title}【${kanji}】`;
    return recWe.some(r => normLoose(r.title) === normLoose(want) && Number(r.players) > 0);
  }
  const r = recByTitle.get(`${normLoose(title)}:${diff}`);
  return Boolean(r && Number(r.players) > 0);
}

// ---------------------------------------------------------------- anchor set / features
// v208 anchor rule: in-library chart stored as [site, ext, hyb], n >= 25, n_rb >= 15.
// Target is the site edition from the v221 active recomputation (1:1 v188).
const activeByKey = new Map(active.map(r => [r.key, r]));
const rawAnchors = [];
for (const [key, s] of stat) {
  const [id, diff] = key.split(':').map(Number);
  if (diff > 4 || !activeRegular.has(key) || deletedIds.has(id)) continue;
  if (!Array.isArray(current.m[key])) continue;
  if (s.n < 25 || s.n_rb < 15) continue;
  const act = activeByKey.get(key);
  const target = Number(act?.site?.fit);
  if (!Number.isFinite(target) || target < 9 || target > 16.5) continue;
  rawAnchors.push({ key, s, target });
}
if (!rawAnchors.length) throw new Error('no anchors');

const featureOf = s => {
  const n = Math.max(1, s.n);
  const p = v => (Number(v) + 0.5) / (n + 1);
  const lDef = s.avgScore != null
    ? Math.log(Math.max(0.05, (1010000 - s.avgScore) / 10000))
    : null;
  return [
    logit(p(s.s_cnt)),
    logit(p(s.ss)),
    logit(p(s.ssp)),
    logit(p(s.sss)),
    logit(p(s.sssp)),
    logit(p(s.aj)),
    Number(s.avgRb) || 16.8,
    lDef,
  ];
};
const rawFeatures = rawAnchors.map(a => featureOf(a.s));

// z-score; NULL l_def is neutral (0) instead of a fabricated 1,000,000.
const width = rawFeatures[0].length;
const mean = Array(width).fill(0), std = Array(width).fill(0);
for (let i = 0; i < width; i++) {
  const vals = rawFeatures.map(r => r[i]).filter(v => v != null);
  mean[i] = vals.reduce((s, v) => s + v, 0) / Math.max(1, vals.length);
  std[i] = Math.sqrt(vals.reduce((s, v) => s + Math.pow(v - mean[i], 2), 0) / Math.max(1, vals.length));
}
const standardize = row => row.map((v, i) => v == null || std[i] < 1e-8 ? 0 : (v - mean[i]) / std[i]);
const X = rawFeatures.map(standardize);
const Y = rawAnchors.map(a => a.target);

function solve(A, b) {
  const n = b.length;
  const m = A.map((row, i) => [...row, b[i]]);
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let j = i + 1; j < n; j++) if (Math.abs(m[j][i]) > Math.abs(m[p][i])) p = j;
    [m[i], m[p]] = [m[p], m[i]];
    const d = m[i][i] || 1e-12;
    for (let j = i; j <= n; j++) m[i][j] /= d;
    for (let r = 0; r < n; r++) {
      if (r === i) continue;
      const f = m[r][i];
      if (!f) continue;
      for (let j = i; j <= n; j++) m[r][j] -= f * m[i][j];
    }
  }
  return m.map(row => row[n]);
}
function ridge(Xs, ys, lambda) {
  const p = Xs[0].length + 1;
  const A = Array.from({ length: p }, () => Array(p).fill(0));
  const b = Array(p).fill(0);
  for (let i = 0; i < Xs.length; i++) {
    const x = [1, ...Xs[i]], y = ys[i];
    for (let a = 0; a < p; a++) {
      b[a] += x[a] * y;
      for (let c = 0; c < p; c++) A[a][c] += x[a] * x[c];
    }
  }
  for (let a = 1; a < p; a++) A[a][a] += lambda;
  return solve(A, b);
}
const dot = (w, x) => w[0] + x.reduce((s, v, i) => s + v * w[i + 1], 0);
const mae = (ys, ps) => ys.reduce((s, y, i) => s + Math.abs(ps[i] - y), 0) / Math.max(1, ys.length);

const lambdas = [5, 10, 20, 50, 100];
const foldOf = key => {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  return (h >>> 0) % 5;
};
const cvScores = {};
let best = { lambda: 1, mae: Infinity, weights: null };
for (const lambda of lambdas) {
  const pred = Array(X.length).fill(0);
  for (let fold = 0; fold < 5; fold++) {
    const tr = [], te = [];
    for (let i = 0; i < X.length; i++) (foldOf(rawAnchors[i].key) === fold ? te : tr).push(i);
    const w = ridge(tr.map(i => X[i]), tr.map(i => Y[i]), lambda);
    for (const i of te) pred[i] = dot(w, X[i]);
  }
  const score = mae(Y, pred);
  cvScores[lambda] = Number(score.toFixed(6));
  if (score < best.mae) best = { lambda, mae: score, weights: ridge(X, Y, lambda) };
}
if (!best.weights) throw new Error('ridge fit failed');

// Out-of-fold residuals for the selected lambda (deterministic hash folds).
const cvPred = Array(X.length).fill(0);
for (let fold = 0; fold < 5; fold++) {
  const tr = [], te = [];
  for (let i = 0; i < X.length; i++) (foldOf(rawAnchors[i].key) === fold ? te : tr).push(i);
  const w = ridge(tr.map(i => X[i]), tr.map(i => Y[i]), best.lambda);
  for (const i of te) cvPred[i] = dot(w, X[i]);
}
const cvAbs = cvPred.map((p, i) => Math.abs(p - Y[i]));
const cvVals = [...cvAbs].sort((a, b) => a - b);
const cvStats = {
  median: Number(quantile(cvVals, 0.5).toFixed(4)),
  p95: Number(quantile(cvVals, 0.95).toFixed(4)),
  max: Number(cvVals[cvVals.length - 1].toFixed(4)),
  top: cvPred.map((p, i) => ({
    key: rawAnchors[i].key,
    n: rawAnchors[i].s.n,
    target: Number(Y[i].toFixed(2)),
    pred: Number(p.toFixed(2)),
    abs: Number(Math.abs(p - Y[i]).toFixed(2)),
  })).sort((a, b) => b.abs - a.abs).slice(0, 10),
};

// ---------------------------------------------------------------- v206 baseline / special 19
const deletedRegularKeys = new Set([
  ...Object.keys(current.m || {}),
  ...Object.keys(v206.m || {}),
].filter(key => {
  const [id, diff] = key.split(':').map(Number);
  return diff < 5 && deletedIds.has(id);
}));
const d1N3 = new Set(d1Audit.filter(r => Number(r.n) >= 3 && deletedIds.has(Number(r.song_id)) && Number(r.difficulty) < 5).map(r => `${r.song_id}:${r.difficulty}`));
const changed = [];
for (const [key, v] of Object.entries(current.m)) {
  const [id, diff] = key.split(':').map(Number);
  if (diff >= 5 || !deletedIds.has(id)) continue;
  if (!Object.hasOwn(v206.m, key)) continue;
  if (valueOf(v) !== valueOf(v206.m[key])) changed.push(key);
}
const EXPECTED_SPECIAL_19 = [
  '109:3', '10:3', '110:3', '111:3', '12:3', '130:3', '155:3', '17:3',
  '2078:3', '214:3', '215:3', '42:3', '43:3', '54:3', '5:3', '779:3',
  '84:3', '85:3', '87:3',
].sort();
const special19 = new Set(EXPECTED_SPECIAL_19);
const derivedSpecial = changed.filter(key => !d1N3.has(key)).sort();
if (JSON.stringify(derivedSpecial) !== JSON.stringify(EXPECTED_SPECIAL_19)) {
  throw new Error(`special19 drift: ${JSON.stringify(derivedSpecial)}`);
}
const specialValues = new Map([...special19].map(key => [key, tripleOf(current.m[key])]));

const priorOf = key => {
  const v = v206.m[key];
  if (v != null) return valueOf(v) / 100;
  const info = deletedByKey.get(key);
  return info?.chart?.level_value ?? 10.0;
};
const titleOf = key => deletedByKey.get(key)?.song?.title || '';
const diffOf = key => Number(key.split(':')[1]);

// Continuous linear stale-score debias on deleted charts (replaces 12.80/13.90 tiers).
// Fit on the population that receives the correction: n >= 10 deleted charts.
const biasRows = [];
for (const key of deletedRegularKeys) {
  const s = stat.get(key);
  if (!s || s.n < 10) continue;
  const prior = priorOf(key);
  const raw = dot(best.weights, standardize(featureOf(s)));
  biasRows.push({ key, prior, raw });
}
const debiasPoints = biasRows.map(row => ({ prior: row.prior, delta: row.raw - row.prior }));
const debiasAt = createGaussianDebias(debiasPoints, FITTED_DEBIAS_BANDWIDTH);
const debias = (raw, prior) => raw - debiasAt(prior);

// ---------------------------------------------------------------- build frozen regular entries
const outM = {};
const outSrc = {};
const meta = {
  ridge: {
    lambda: best.lambda,
    mae: Number(best.mae.toFixed(4)),
    cv: cvScores,
    cvStats,
    anchors: X.length,
    weights: best.weights.map(v => Number(v.toFixed(6))),
    mean: mean.map(v => Number(v.toFixed(6))),
    std: std.map(v => Number(v.toFixed(6))),
  },
  debias: {
    bandwidth: FITTED_DEBIAS_BANDWIDTH,
    rows: debiasPoints.length,
    minPrior: debiasPoints.length ? Math.min(...debiasPoints.map(p => p.prior)) : null,
    maxPrior: debiasPoints.length ? Math.max(...debiasPoints.map(p => p.prior)) : null,
    points: debiasPoints.map(p => ({ prior: Number(p.prior.toFixed(4)), delta: Number(p.delta.toFixed(6)) })),
  },
  special19: [...special19].sort(),
  d1Threshold: 10,
  n779: 10456,
};
let deletedCount = 0;
for (const key of deletedRegularKeys) {
  const s = stat.get(key) || { n: 0 };
  const [id, diff] = key.split(':').map(Number);
  if (diff >= 5 || !deletedIds.has(id)) continue;
  const title = titleOf(key), extActual = hasExtActual(key, title, diff);
  let site, ext, hyb, src;
  if (key === '779:3') {
    [site, ext, hyb] = [1245, 1245, 1245];
    src = 2;
  } else if (special19.has(key)) {
    [site, ext, hyb] = specialValues.get(key);
    src = extActual ? 2 : 4;
  } else {
    const prior = priorOf(key);
    ext = Math.round(prior * 100);
    if (s.n >= 10) {
      const raw = dot(best.weights, standardize(featureOf(s)));
      const w = s.n / (s.n + 25);
      const post = Math.round(clamp(
        w * clamp(debias(raw, prior), prior - 0.35, prior + 0.35) + (1 - w) * prior,
        9.0, 16.0,
      ) * 100);
      site = post;
      const rec = extActual ? recByTitle.get(`${normLoose(title)}:${diff}`) : null;
      const recN = Number(rec?.players) || 0;
      let pS, pE;
      if (recN > 0) {
        pS = 0.92 * w;
        pE = 0.85 * (recN / (recN + 300));
      } else {
        pS = w;
        pE = 0.45;
      }
      hyb = Math.round((pS * site + pE * ext) / (pS + pE));
      if (hyb === site && site !== ext) hyb += Math.sign(ext - site);
      src = extActual ? 3 : 5;
    } else {
      site = ext; hyb = ext;
      src = extActual ? 2 : 4;
    }
  }
  outM[key] = [site, ext, hyb];
  outSrc[key] = src;
  deletedCount++;
}
// Any deleted key absent from the D1 aggregate (n=0) still needs a frozen entry.
for (const key of deletedRegularKeys) {
  if (Object.hasOwn(outM, key)) continue;
  const extActual = hasExtActual(key, titleOf(key), diffOf(key));
  if (key === '779:3') {
    outM[key] = [1245, 1245, 1245]; outSrc[key] = 2;
  } else if (special19.has(key)) {
    outM[key] = specialValues.get(key); outSrc[key] = extActual ? 2 : 4;
  } else {
    const v = Math.round(priorOf(key) * 100);
    outM[key] = [v, v, v]; outSrc[key] = extActual ? 2 : 4;
  }
  deletedCount++;
}

// ---------------------------------------------------------------- historical WE
let weCount = 0;
for (const [key, v] of Object.entries(current.m)) {
  const [id, diff] = key.split(':').map(Number);
  if (diff !== 5 || activeWe.has(id)) continue;
  const tri = tripleOf(v);
  outM[key] = tri;
  outSrc[key] = Array.isArray(v) ? 3 : 2;
  weCount++;
}

// ---------------------------------------------------------------- cleaned wt
const normTitle = value => String(value || '')
  .replace(/^\[[^\]]{1,4}\]\s*/, '')
  .replace(/^(.+)【[^】]{1,20}】$/, '$1')
  .replace(/`\[[^\]]+\]`/g, '')
  .replace(/[\s\u3000]+/g, '')
  .replace(/[’']/g, "'")
  .toLowerCase();
const normTitleKey = value => normTitle(String(value || '').replace(/^[\[【][^\]】]{1,4}[\]】]\s*/, '')).replace(/[^\p{L}\p{N}~!]+/gu, '');
const wt = { ...(current.wt || {}) };
for (const k of Object.keys(wt)) if (k.startsWith(':')) delete wt[k];
for (const id of [8177, 8180]) {
  const key = `${id}:5`;
  if (!Object.hasOwn(current.m, key)) continue;
  const wm = current.wm?.[String(id)];
  if (!Array.isArray(wm)) continue;
  const [title, kanji] = wm;
  const value = Math.round(valueOf(current.m[key]));
  const nk = normTitleKey(title);
  if (nk) wt[nk] = value;
  if (nk && kanji) wt[`${nk}:${kanji}`] = value;
}

const result = {
  v: 'v221',
  date: new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10),
  count: Object.keys(outM).length,
  m: outM,
  src: outSrc,
  wo: current.wo || {},
  wt,
  wm: current.wm || {},
};
fs.writeFileSync(path.join(ROOT, 'src/fitted-deleted-frozen221.json'), JSON.stringify(result));
fs.writeFileSync(path.join(AUDIT, '03-validation/frozen-meta221.json'), JSON.stringify({
  ...meta,
  generatedAt: new Date().toISOString(),
  count: result.count,
  deleted: deletedCount,
  historicalWe: weCount,
  srcDistribution: Object.values(outSrc).reduce((acc, v) => (acc[v] = (acc[v] || 0) + 1, acc), {}),
  valueUnit: 'x100',
}, null, 2) + '\n');
console.log(JSON.stringify({ count: result.count, deleted: deletedCount, we: weCount, special19: special19.size, lambda: best.lambda, mae: best.mae, debiasRows: debiasPoints.length, debiasBw: FITTED_DEBIAS_BANDWIDTH, wtEmpty: Object.keys(wt).filter(k => k.startsWith(':')).length, wt8177: Object.keys(wt).filter(k => k.includes('東方ニコカラ')).length, wt8180: Object.keys(wt).filter(k => k.includes('小野ちゃん')).length }, null, 2));
