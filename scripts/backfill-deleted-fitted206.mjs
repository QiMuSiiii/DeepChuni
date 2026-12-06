#!/usr/bin/env node
/**
 * v206 · Deleted-song fitted-constant backfill
 * ============================================
 * Adds every eligible deleted regular chart to src/fitted-constants188.json
 * without changing any of the existing 2,365 entries (or the wo/wt maps).
 *
 * Scope
 * -----
 * Sources are unioned by song id (last-write-wins is deliberately avoided):
 *   a) src/deleted-songs-jp.json            (282 JP deleted songs)
 *   b) src/region-availability164.json      (CN / INTL deleted ids, resolved
 *      through history-snapshots 25000 -> 24500 ... -> catalog-24000)
 *   c) src/history-snapshots.json           (15500..24500 ids absent from 25000)
 * Songs are deduped by id; the JP deleted record wins because it carries the
 * exact per-chart level_value. Region-only ids are resolved against the MATE
 * snapshot first so their current official constants win. The authoritative
 * last-known version is the newest history snapshot containing the song:
 * deleted-songs-jp.lastVersion is the *release* version, and many old-cabinet
 * songs survived into NEW (20000) where their constants were already rescaled.
 *
 * Eligibility (matches the v188 regular-chart scope)
 * ---------------------------------------------------
 *   - MAS (difficulty 3) for every deleted song
 *   - ULT (difficulty 4) when present
 *   - EXP (difficulty 2) only when its modern-equivalent constant >= 12.0
 *
 * Modern-scale calibration
 * ------------------------
 * 1. A Samejima / ridge multi-threshold model is trained on every regular
 *    fitted chart (2,198 total) that can be joined to chunirec-snapshot.json
 *    (2,050 unique charts; 145 regular entries have no chunirec row and 3
 *    duplicate title variants were deduped). Features are cumulative-threshold
 *    logits sssp, sss, ssp, ss, s plus log(players) and EXP/ULT offsets.
 *    Target is the existing v188 ext edition (integer extOnly entries use
 *    their single value).
 * 2. Old-cabinet charts (newest snapshot containing the song <= 15500 /
 *    PARADISE LOST) are lifted onto the modern scale with an empirical
 *    PL(15500) -> MATE(25000) shift table. The table is built from official
 *    constants of songs present in both snapshots (difficulty 2/3/4), binned
 *    by 0.25 constant and smoothed with weighted PAVA so the shift is
 *    monotone. Shifts are clamped to [0, 1.50]: a handful of sub-10 charts
 *    were re-rated slightly down, but low-level deleted charts should keep
 *    their last known constant.
 * 3. New-cabinet charts (newest snapshot >= 20000) use that snapshot's last
 *    known official constant directly, with no extra shift. Most songs in
 *    deleted-songs-jp actually fall here: their file lastVersion is only the
 *    release version (e.g. Redo 11500, but it survived to NEW PLUS 20500).
 * 4. If a deleted chart ever has chunirec/chunisupport stats with n >= 20, the
 *    ridge estimate is blended 40/60 with the era-adjusted official constant
 *    and clamped to [10.50, 16.00]. No deleted chart in the current snapshots
 *    has such stats, so all entries below take the official fallback path.
 *
 * Output
 * ------
 * Values are stored as integer hundredths (the extOnly format already used by
 * JP-only charts). Existing keys are never rewritten. `count` is resynced to
 * Object.keys(m).length. Re-running the script is a no-op (added=0).
 *
 * Run: node scripts/backfill-deleted-fitted206.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcPath = name => path.join(ROOT, 'src', name);
const readSrc = name => JSON.parse(fs.readFileSync(srcPath(name), 'utf8'));
const fittedPath = srcPath('fitted-constants188.json');
const rawFittedText = fs.readFileSync(fittedPath, 'utf8');
const fitted = JSON.parse(rawFittedText);
if (!fitted || typeof fitted.m !== 'object') throw new Error('fitted-constants188.json: missing m map');

const BEFORE_M = fitted.m;
const BEFORE_COUNT = Object.keys(BEFORE_M).length;
const BEFORE_ENTRY_TEXT = new Map(Object.entries(BEFORE_M).map(([key, value]) => [key, JSON.stringify(value)]));
const BEFORE_WO_TEXT = JSON.stringify(fitted.wo || {});
const BEFORE_WT_TEXT = JSON.stringify(fitted.wt || {});

const CLAMP_LO = 1.0;
const CLAMP_HI = 16.0;
const STATS_CLAMP_LO = 10.5;
const STATS_CLAMP_HI = 16.0;
const MIN_SAMPLE = 20;
const RIDGE_LAMBDA = 1e-6;
const SHIFT_BIN = 0.25;
const SHIFT_MIN = 8.0;
const SHIFT_MAX = 15.0;

const clamp = (value, lo, hi) => Math.min(hi, Math.max(lo, value));
const logit = p => {
  const q = clamp(p, 0.0003, 0.9997);
  return Math.log(q / (1 - q));
};
const dot = (weights, features) => features.reduce((sum, value, index) => sum + value * weights[index], 0);
const roundHundredths = value => Math.round(clamp(value, CLAMP_LO, CLAMP_HI) * 100);

// Same normalization as fittedNormTitle205() in src/domain.js so deleted
// lookups agree with the runtime resolver.
const normTitle206 = value => String(value || '')
  .replace(/^[\[【][^\]】]{1,4}[\]】]\s*/, '')
  .replace(/^\[[^\]]{1,4}\]\s*/, '')
  .replace(/【.+?】$/, '')
  .replace(/`\[[^\]]+\]`/g, '')
  .replace(/[\s\u3000]+/g, '')
  .replace(/[’']/g, "'")
  .toLowerCase()
  .replace(/[^\p{L}\p{N}~!]+/gu, '');

function decodeGzipSnapshot(meta) {
  if (!meta || typeof meta.gzip !== 'string') return null;
  return JSON.parse(zlib.gunzipSync(Buffer.from(meta.gzip, 'base64')));
}

function solveLinearSystem(matrix, vector) {
  const n = vector.length;
  const m = matrix.map((row, i) => [...row, vector[i]]);
  for (let i = 0; i < n; i++) {
    let pivot = i;
    for (let j = i + 1; j < n; j++) if (Math.abs(m[j][i]) > Math.abs(m[pivot][i])) pivot = j;
    if (pivot !== i) [m[i], m[pivot]] = [m[pivot], m[i]];
    const pv = m[i][i] || 1e-12;
    for (let j = i; j <= n; j++) m[i][j] /= pv;
    for (let k = 0; k < n; k++) {
      if (k === i) continue;
      const factor = m[k][i];
      if (!factor) continue;
      for (let j = i; j <= n; j++) m[k][j] -= factor * m[i][j];
    }
  }
  return m.map(row => row[n]);
}

function ridgeNormalEquations(features, targets) {
  const width = features[0]?.length || 0;
  const ata = Array.from({ length: width }, () => Array(width).fill(0));
  const atb = Array(width).fill(0);
  for (let i = 0; i < features.length; i++) {
    const row = features[i];
    const y = targets[i];
    for (let a = 0; a < width; a++) {
      atb[a] += row[a] * y;
      for (let b = 0; b < width; b++) ata[a][b] += row[a] * row[b];
    }
  }
  for (let a = 1; a < width; a++) ata[a][a] += RIDGE_LAMBDA;
  return { ata, atb, width };
}

function ridgeFit(features, targets) {
  const { ata, atb } = ridgeNormalEquations(features, targets);
  return solveLinearSystem(ata, atb);
}

function metrics(targets, predictions) {
  let abs = 0, sq = 0, bias = 0;
  for (let i = 0; i < targets.length; i++) {
    const error = predictions[i] - targets[i];
    abs += Math.abs(error);
    sq += error * error;
    bias += error;
  }
  return {
    mae: abs / Math.max(1, targets.length),
    rmse: Math.sqrt(sq / Math.max(1, targets.length)),
    bias: bias / Math.max(1, targets.length)
  };
}

function exactLooPredictions(features, targets) {
  const { ata, atb } = ridgeNormalEquations(features, targets);
  const predictions = [];
  for (let i = 0; i < features.length; i++) {
    const row = features[i];
    const ataDrop = ata.map(r => [...r]);
    const atbDrop = [...atb];
    for (let a = 0; a < row.length; a++) {
      atbDrop[a] -= row[a] * targets[i];
      for (let b = 0; b < row.length; b++) ataDrop[a][b] -= row[a] * row[b];
    }
    const weights = solveLinearSystem(ataDrop, atbDrop);
    predictions.push(dot(weights, row));
  }
  return predictions;
}

function kFoldPredictions(features, targets, folds = 5) {
  const predictions = Array(features.length);
  for (let fold = 0; fold < folds; fold++) {
    const train = [];
    const test = [];
    for (let i = 0; i < features.length; i++) (i % folds === fold ? test : train).push(i);
    const weights = ridgeFit(train.map(i => features[i]), train.map(i => targets[i]));
    for (const i of test) predictions[i] = dot(weights, features[i]);
  }
  return predictions;
}

// ---------------------------------------------------------------------------
// 1. Load snapshots and collect deleted songs
// ---------------------------------------------------------------------------
const history = readSrc('history-snapshots.json');
const snapshots = new Map();
for (const [version, meta] of Object.entries(history)) {
  const decoded = decodeGzipSnapshot(meta);
  if (decoded) snapshots.set(Number(version), decoded);
}
const mate = snapshots.get(25000);
if (!mate) throw new Error('history-snapshots.json: missing 25000 MATE snapshot');
const mateById = new Map((mate.songs || []).map(song => [Number(song.id), song]));
const mateByTitleChart = new Map();
for (const song of mate.songs || []) {
  for (const chart of song.difficulties || []) {
    mateByTitleChart.set(`${normTitle206(song.title)}|${Number(chart.difficulty)}`, song);
  }
}
const snapshotById = new Map();
for (const [version, snapshot] of snapshots) {
  snapshotById.set(version, new Map((snapshot.songs || []).map(song => [Number(song.id), song])));
}
const snapshotVersions = [...snapshots.keys()].sort((a, b) => a - b);

const deletedJp = readSrc('deleted-songs-jp.json');
const region = readSrc('region-availability164.json');
const catalog = readSrc('catalog-24000.json');
const catalogById = new Map((catalog.songs || []).map(song => [Number(song.id), song]));

const deletedSongs = new Map();
function registerDeleted(song, source, lastVersion) {
  const id = Number(song?.id);
  if (!Number.isFinite(id) || deletedSongs.has(id)) return;
  const difficulties = (song.difficulties || []).filter(d => Number.isFinite(Number(d.difficulty)));
  if (!difficulties.some(d => Number(d.difficulty) < 5)) return;
  deletedSongs.set(id, {
    id,
    title: song.title || '',
    artist: song.artist || '',
    genre: song.genre || '',
    version: Number(song.version) || Number(lastVersion) || 10000,
    lastVersion: Number(lastVersion) || Number(song.version) || 10000,
    difficulties,
    source
  });
}

for (const song of deletedJp.songs || []) {
  registerDeleted(song, 'deleted-songs-jp', song.lastVersion ?? song.version);
}

const regionDeletedIds = [...new Set([
  ...(region.cnDeletedIds || []).map(Number),
  ...(region.intlDeletedIds || []).map(Number)
])].filter(Number.isFinite);
for (const id of regionDeletedIds) {
  if (deletedSongs.has(id)) continue;
  let song = mateById.get(id) || catalogById.get(id);
  let lastVersion = Number(song?.version) || 25000;
  if (!song) {
    for (let i = snapshotVersions.length - 1; i >= 0; i--) {
      const version = snapshotVersions[i];
      const candidate = snapshotById.get(version)?.get(id);
      if (candidate) {
        song = candidate;
        lastVersion = version;
        break;
      }
    }
  }
  if (song) registerDeleted(song, 'region-availability164', lastVersion);
}

// Requirement (c): ids that existed in 15500..24500 but are gone from 25000.
// 8xxx WORLD'S END ids are skipped by the <5 difficulty guard above; they are
// handled by the v205 wo/wt fallback maps instead of the regular chart map.
for (const version of snapshotVersions) {
  if (version < 15500 || version >= 25000) continue;
  const snapshot = snapshots.get(version);
  for (const song of snapshot.songs || []) {
    const id = Number(song.id);
    if (mateById.has(id) || deletedSongs.has(id)) continue;
    registerDeleted(song, `history-snapshots:${version}`, version);
  }
}

// ---------------------------------------------------------------------------
// 2. Build chunirec / chunisupport indexes
// ---------------------------------------------------------------------------
const chunirec = decodeGzipSnapshot(readSrc('chunirec-snapshot.json'));
const chunisupport = decodeGzipSnapshot(readSrc('chunisupport-snapshot.json'));
const chunirecByChart = new Map();
for (const chart of chunirec?.charts || []) {
  const difficulty = Number(chart.difficulty);
  if (difficulty > 4) continue;
  const key = `${normTitle206(chart.title)}|${difficulty}`;
  const previous = chunirecByChart.get(key);
  if (!previous || Number(chart.players) > Number(previous.players)) chunirecByChart.set(key, chart);
}

function cumulativeFromExact(exact) {
  const max = Number(exact.max) || 0;
  const sssp = Number(exact.sssp) || 0;
  const sss = Number(exact.sss) || 0;
  const ssp = Number(exact.ssp) || 0;
  const ss = Number(exact.ss) || 0;
  const s = Number(exact.s) || 0;
  return {
    max,
    sssp: max + sssp,
    sss: max + sssp + sss,
    ssp: max + sssp + sss + ssp,
    ss: max + sssp + sss + ssp + ss,
    s: max + sssp + sss + ssp + ss + s
  };
}
const chunisupportByChart = new Map();
for (const [key, entry] of Object.entries(chunisupport?.charts || {})) {
  const [id, difficulty] = key.split(':').map(Number);
  const all = entry?.bands?.ALL;
  if (!all || !(Number(all.players) > 0)) continue;
  chunisupportByChart.set(`${id}:${difficulty}`, {
    players: Number(all.players),
    counts: cumulativeFromExact(all.rank || {}),
    source: 'chunisupport',
    title: entry.title || ''
  });
}

function lookupDeletedStats(song, difficulty) {
  const rec = chunirecByChart.get(`${normTitle206(song.title)}|${difficulty}`);
  if (rec && Number(rec.players) >= MIN_SAMPLE) {
    return {
      players: Number(rec.players),
      counts: rec.counts || {},
      source: 'chunirec',
      title: rec.title || song.title
    };
  }
  const sup = chunisupportByChart.get(`${song.id}:${difficulty}`);
  if (sup && sup.players >= MIN_SAMPLE) return sup;
  return null;
}

// ---------------------------------------------------------------------------
// 3. Fit the Samejima / ridge multi-threshold model
// ---------------------------------------------------------------------------
const modelRows = [];
const modelByKey = new Map();
for (const chart of chunirec?.charts || []) {
  const difficulty = Number(chart.difficulty);
  if (difficulty > 4) continue;
  // chunirec rows carry a title, not our song id; join through title+difficulty.
  const mateSong = mateByTitleChart.get(`${normTitle206(chart.title)}|${difficulty}`);
  if (!mateSong) continue;
  const fittedRaw = BEFORE_M[`${mateSong.id}:${difficulty}`];
  if (fittedRaw == null) continue;
  const players = Number(chart.players);
  if (!(players >= MIN_SAMPLE)) continue;
  const target = Array.isArray(fittedRaw) ? Number(fittedRaw[1]) / 100 : Number(fittedRaw) / 100;
  if (!Number.isFinite(target)) continue;
  const key = `${mateSong.id}:${difficulty}`;
  const row = { key, difficulty, target, chart, players, exactTitle: normTitle206(chart.title) === normTitle206(mateSong.title) };
  const previous = modelByKey.get(key);
  if (!previous || (row.exactTitle && !previous.exactTitle) || (row.exactTitle === previous.exactTitle && row.players > previous.players)) {
    modelByKey.set(key, row);
  }
}
for (const row of modelByKey.values()) modelRows.push(row);
let totalRegular = 0;
for (const key of Object.keys(BEFORE_M)) {
  if (Number(key.split(':')[1]) >= 5) continue;
  if (!mateById.has(Number(key.split(':')[0]))) continue;
  totalRegular++;
}
const unmatchedRegular = totalRegular - modelRows.length;

function modelFeatures(row) {
  const n = Math.max(1, Number(row.players));
  const c = row.chart?.counts || {};
  return [
    1,
    logit((Number(c.sssp) || 0) / n),
    logit((Number(c.sss) || 0) / n),
    logit((Number(c.ssp) || 0) / n),
    logit((Number(c.ss) || 0) / n),
    logit((Number(c.s) || 0) / n),
    Math.log(n),
    row.difficulty === 2 ? 1 : 0,
    row.difficulty === 4 ? 1 : 0
  ];
}

function statsFeatures(stats, difficulty) {
  const n = Math.max(1, Number(stats.players));
  const c = stats.counts || {};
  return [
    1,
    logit((Number(c.sssp) || 0) / n),
    logit((Number(c.sss) || 0) / n),
    logit((Number(c.ssp) || 0) / n),
    logit((Number(c.ss) || 0) / n),
    logit((Number(c.s) || 0) / n),
    Math.log(n),
    difficulty === 2 ? 1 : 0,
    difficulty === 4 ? 1 : 0
  ];
}

const modelX = modelRows.map(modelFeatures);
const modelY = modelRows.map(row => row.target);
const modelWeights = ridgeFit(modelX, modelY);
const looMetrics = metrics(modelY, exactLooPredictions(modelX, modelY));
const holdoutMetrics = metrics(modelY, kFoldPredictions(modelX, modelY, 5));

// ---------------------------------------------------------------------------
// 4. Empirical PL(15500) -> MATE(25000) modern-scale shift
// ---------------------------------------------------------------------------
const plSnapshot = snapshots.get(15500);
if (!plSnapshot) throw new Error('history-snapshots.json: missing 15500 PARADISE LOST snapshot');
const shiftPairs = [];
for (const plSong of plSnapshot.songs || []) {
  const mateSong = mateById.get(Number(plSong.id));
  if (!mateSong) continue;
  for (const difficulty of [2, 3, 4]) {
    const plChart = (plSong.difficulties || []).find(d => Number(d.difficulty) === difficulty);
    const mateChart = (mateSong.difficulties || []).find(d => Number(d.difficulty) === difficulty);
    if (!plChart || !mateChart) continue;
    const pl = Number(plChart.level_value);
    const modern = Number(mateChart.level_value);
    if (!Number.isFinite(pl) || !Number.isFinite(modern)) continue;
    shiftPairs.push({ pl, modern, shift: modern - pl });
  }
}

function buildShiftMap(pairs) {
  const bins = [];
  for (let t = SHIFT_MIN; t <= SHIFT_MAX + 1e-9; t += SHIFT_BIN) {
    const center = Math.round(t * 100) / 100;
    const bucket = pairs.filter(pair => Math.abs(pair.pl - center) < SHIFT_BIN / 2 - 1e-9);
    if (!bucket.length) continue;
    const mean = bucket.reduce((sum, pair) => sum + pair.shift, 0) / bucket.length;
    bins.push({ center, count: bucket.length, sum: mean * bucket.length, weight: bucket.length });
  }
  // Weighted PAVA: enforce a monotone non-decreasing shift.
  const blocks = bins.map(bin => ({ ...bin }));
  for (let i = 0; i < blocks.length - 1;) {
    if (blocks[i].sum / blocks[i].weight > blocks[i + 1].sum / blocks[i + 1].weight + 1e-12) {
      const a = blocks[i];
      const b = blocks[i + 1];
      blocks.splice(i, 2, {
        center: (a.center * a.weight + b.center * b.weight) / (a.weight + b.weight),
        count: a.count + b.count,
        sum: a.sum + b.sum,
        weight: a.weight + b.weight
      });
      if (i > 0) i--;
    } else {
      i++;
    }
  }
  const y = blocks.map(block => block.sum / block.weight);
  const shiftOf = constant => {
    if (!Number.isFinite(constant) || constant < SHIFT_MIN || !blocks.length) return 0;
    if (blocks.length === 1) return clamp(y[0], 0, 1.5);
    if (constant <= blocks[0].center) return clamp(y[0], 0, 1.5);
    if (constant >= blocks[blocks.length - 1].center) return clamp(y[y.length - 1], 0, 1.5);
    for (let i = 0; i < blocks.length - 1; i++) {
      const a = blocks[i];
      const b = blocks[i + 1];
      if (constant >= a.center && constant <= b.center) {
        const ratio = (constant - a.center) / (b.center - a.center);
        return clamp(y[i] + (y[i + 1] - y[i]) * ratio, 0, 1.5);
      }
    }
    return 0;
  };
  return { blocks, shiftOf };
}

const shiftMap = buildShiftMap(shiftPairs);
const shiftOf = shiftMap.shiftOf;

// 5-fold check of the shift table itself (useful to report fallback accuracy).
const shiftPredictions = Array(shiftPairs.length);
for (let fold = 0; fold < 5; fold++) {
  const train = shiftPairs.filter((_, index) => index % 5 !== fold);
  const test = shiftPairs
    .map((pair, index) => ({ pair, index }))
    .filter(({ index }) => index % 5 === fold);
  const foldMap = buildShiftMap(train);
  for (const { pair, index } of test) shiftPredictions[index] = foldMap.shiftOf(pair.pl);
}
const shiftHoldout = metrics(shiftPairs.map(pair => pair.shift), shiftPredictions);

const tierAverages = new Map();
for (const pair of shiftPairs) {
  const tier = Math.floor(pair.pl);
  if (!tierAverages.has(tier)) tierAverages.set(tier, []);
  tierAverages.get(tier).push(pair.shift);
}
function tierAverage(tier) {
  const values = tierAverages.get(tier) || [];
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
}

// ---------------------------------------------------------------------------
// 5. Resolve each deleted chart's last known official constant
// ---------------------------------------------------------------------------
function chartFromSong(song, difficulty) {
  return (song.difficulties || []).find(d => Number(d.difficulty) === difficulty) || null;
}

function lastKnownConstant(song, difficulty) {
  // `deleted-songs-jp.lastVersion` is the release version, not the deletion
  // version. The authoritative last-known version is the newest history
  // snapshot that still contains the song. This distinction matters: many
  // songs released in the old cabinet survived into NEW (20000) and their
  // constants were already rescaled before deletion.
  for (let i = snapshotVersions.length - 1; i >= 0; i--) {
    const version = snapshotVersions[i];
    const snapshotSong = snapshotById.get(version)?.get(song.id);
    if (!snapshotSong) continue;
    const chart = chartFromSong(snapshotSong, difficulty);
    const value = Number(chart?.level_value);
    if (Number.isFinite(value)) return { raw: value, source: String(version), lastKnownVersion: version };
  }
  const chart = chartFromSong(song, difficulty);
  const value = Number(chart?.level_value);
  return Number.isFinite(value)
    ? { raw: value, source: 'deleted-songs-jp', lastKnownVersion: Number(song.lastVersion) || Number(song.version) || 10000 }
    : null;
}

const planned = [];
const evaluated = [];
let statsBacked = 0;
let chunirecHits = 0;
let chunisupportHits = 0;
let missingConstant = 0;
let eligibleTotal = 0;

for (const song of deletedSongs.values()) {
  for (const difficulty of [2, 3, 4]) {
    const chart = chartFromSong(song, difficulty);
    if (!chart) continue;
    const known = lastKnownConstant(song, difficulty);
    if (!known) { missingConstant++; continue; }
    const raw = known.raw;
    const lastKnownVersion = known.lastKnownVersion;
    const isOldCabinet = lastKnownVersion <= 15500;
    const eraAdjusted = isOldCabinet ? raw + shiftOf(raw) : raw;
    // EXP only enters the v188 regular scope when its modern equivalent is 12+.
    if (difficulty === 2 && eraAdjusted < 12 - 1e-9) continue;
    eligibleTotal++;

    const key = `${song.id}:${difficulty}`;

    const stats = lookupDeletedStats(song, difficulty);
    let value = eraAdjusted;
    let basis = isOldCabinet ? 'official-era-fit' : 'official-direct';
    if (stats) {
      statsBacked++;
      if (stats.source === 'chunirec') chunirecHits++;
      else chunisupportHits++;
      const estimate = dot(modelWeights, statsFeatures(stats, difficulty));
      value = clamp(eraAdjusted + clamp(0.6 * (estimate - eraAdjusted), -0.35, 0.35), STATS_CLAMP_LO, STATS_CLAMP_HI);
      basis = `${stats.source}-fit`;
    }

    const entry = {
      key,
      id: song.id,
      title: song.title,
      difficulty,
      lastVersion: lastKnownVersion,
      releaseVersion: song.lastVersion,
      raw,
      rawSource: known.source,
      eraAdjusted,
      shift: isOldCabinet ? shiftOf(raw) : 0,
      statsN: stats ? stats.players : 0,
      statsSource: stats ? stats.source : '',
      basis,
      final: roundHundredths(value) / 100,
      hundredths: roundHundredths(value)
    };
    evaluated.push(entry);
    if (BEFORE_M[key] != null) continue;
    planned.push(entry);
  }
}

planned.sort((a, b) => a.id - b.id || a.difficulty - b.difficulty);
evaluated.sort((a, b) => a.id - b.id || a.difficulty - b.difficulty);

// ---------------------------------------------------------------------------
// 6. Add only missing keys, preserving every existing entry
// ---------------------------------------------------------------------------
const added = [];
for (const entry of planned) {
  if (BEFORE_M[entry.key] != null) continue;
  BEFORE_M[entry.key] = entry.hundredths;
  added.push(entry);
}
const newCount = Object.keys(BEFORE_M).length;
const countChanged = fitted.count !== newCount;
const metadataChanged = fitted.date !== '2026-12-04';
fitted.count = newCount;
fitted.date = '2026-12-04';

// Preservation checks.
for (const [key, text] of BEFORE_ENTRY_TEXT) {
  if (JSON.stringify(BEFORE_M[key]) !== text) throw new Error(`existing fitted entry changed: ${key}`);
}
if (JSON.stringify(fitted.wo || {}) !== BEFORE_WO_TEXT) throw new Error('wo map changed');
if (JSON.stringify(fitted.wt || {}) !== BEFORE_WT_TEXT) throw new Error('wt map changed');
const beforeKeys = [...BEFORE_ENTRY_TEXT.keys()];
const afterKeys = Object.keys(BEFORE_M);
for (let i = 0; i < beforeKeys.length; i++) {
  if (afterKeys[i] !== beforeKeys[i]) throw new Error(`existing key order changed at ${i}: ${beforeKeys[i]} -> ${afterKeys[i]}`);
}

const output = JSON.stringify(fitted) + '\n';
const shouldWrite = added.length > 0 || countChanged || metadataChanged || output !== rawFittedText;
if (shouldWrite) fs.writeFileSync(fittedPath, output, 'utf8');

// ---------------------------------------------------------------------------
// 7. Report
// ---------------------------------------------------------------------------
const fmt = value => Number.isFinite(value) ? value.toFixed(4) : 'n/a';
const pct = (part, whole) => whole ? Math.round(part / whole * 1000) / 10 : 0;

console.log('v206 deleted fitted constants');
console.log(`deleted songs: ${deletedSongs.size} (JP ${deletedJp.count || (deletedJp.songs || []).length}, region-only ${regionDeletedIds.filter(id => !(deletedJp.songs || []).some(song => Number(song.id) === id)).length}, history-only ${[...deletedSongs.values()].filter(song => song.source.startsWith('history-')).length})`);
console.log(`candidate charts: ${eligibleTotal} (missing constant ${missingConstant}); skipped existing: ${eligibleTotal - planned.length}`);
console.log(`existing entries: ${BEFORE_COUNT}; added: ${added.length}; final count: ${newCount}`);
console.log(`eligible charts: EXP ${evaluated.filter(e => e.difficulty === 2).length}, MAS ${evaluated.filter(e => e.difficulty === 3).length}, ULT ${evaluated.filter(e => e.difficulty === 4).length}; new: EXP ${added.filter(e => e.difficulty === 2).length}, MAS ${added.filter(e => e.difficulty === 3).length}, ULT ${added.filter(e => e.difficulty === 4).length}`);
console.log(`calibration: old-cabinet shifted ${evaluated.filter(e => e.lastVersion <= 15500).length}, new-cabinet direct ${evaluated.filter(e => e.lastVersion > 15500).length}`);
console.log(`stats-backed deleted charts: ${statsBacked} evaluated (chunirec ${chunirecHits}, chunisupport ${chunisupportHits}); newly added stats-backed: ${added.filter(e => e.statsN > 0).length}; all others use last-known official + era shift`);
console.log(`ridge model: rows ${modelRows.length} / 2198 regular (${unmatchedRegular} regular entries lack a chunirec row); LOO MAE ${fmt(looMetrics.mae)}, RMSE ${fmt(looMetrics.rmse)}; 5-fold MAE ${fmt(holdoutMetrics.mae)}, RMSE ${fmt(holdoutMetrics.rmse)}; bias ${fmt(holdoutMetrics.bias)}`);
console.log(`model weights [1, sssp, sss, ssp, ss, s, logN, EXP, ULT]: ${modelWeights.map(value => value.toFixed(6)).join(', ')}`);
console.log(`PL->MATE shift pairs: ${shiftPairs.length}; 5-fold shift MAE ${fmt(shiftHoldout.mae)}; tier averages:`);
for (const tier of [10, 11, 12, 13, 14]) {
  const avg = tierAverage(tier);
  if (avg != null) console.log(`  ${tier}.x: ${avg >= 0 ? '+' : ''}${avg.toFixed(3)} (n=${(tierAverages.get(tier) || []).length})`);
}
console.log(`preserved: ${BEFORE_ENTRY_TEXT.size}/${BEFORE_ENTRY_TEXT.size} m entries, wo/wt byte-identical; v=${fitted.v} date=${fitted.date}`);

const samples = [
  [0, 3], [5, 3], [9, 3], [14, 3], [417, 3], [417, 4], [779, 3], [866, 3],
  [908, 3], [964, 3], [1093, 3], [2016, 3], [2039, 2], [2039, 3], [2391, 2], [2391, 3],
  [2292, 3], [2419, 3]
];
console.log('\nRepresentative deleted charts:');
console.log('  song                          id     d  lastVer  raw   shift  chunirecN  final  basis');
for (const [id, difficulty] of samples) {
  const hit = evaluated.find(entry => entry.id === id && entry.difficulty === difficulty);
  if (!hit) continue;
  const title = hit.title.length > 28 ? hit.title.slice(0, 27) + '…' : hit.title;
  console.log(`  ${title.padEnd(28)} ${String(id).padStart(5)}  ${difficulty}  ${String(hit.lastVersion).padStart(6)}  ${String(hit.raw).padStart(4)}  ${hit.shift.toFixed(3)}  ${String(hit.statsN || 0).padStart(8)}  ${String(hit.final).padStart(5)}  ${hit.basis}`);
}

// The user-cited examples include songs that are still active in the JP MATE
// catalog (CN deletion only, or merely famous old charts). Print their status
// so the output cannot be mistaken for a missing backfill.
const references = [
  [0, '天体観測'], [2823, 'テトリス'], [908, 'God knows...'], [14, 'コネクト'],
  [2016, '名前のない怪物'], [417, 'Redo'], [842, 'おねがいダーリン'],
  [18, '千本桜'], [47, '六兆年と一夜物語']
];
console.log('\nUser-cited references:');
for (const [id, label] of references) {
  const deletion = evaluated.find(entry => entry.id === id && entry.difficulty === 3);
  const existing = BEFORE_M[`${id}:3`];
  if (deletion) {
    const status = added.some(entry => entry.id === id && entry.difficulty === 3) ? 'newly backfilled' : 'deleted';
    console.log(`  ${label.padEnd(16)} id ${String(id).padStart(4)}  ${status}  final MAS ${deletion.final} (${deletion.basis})`);
  } else if (existing != null) {
    const value = Array.isArray(existing) ? Number(existing[2]) / 100 : Number(existing) / 100;
    console.log(`  ${label.padEnd(16)} id ${String(id).padStart(4)}  existing active-JP/map entry  final MAS ${value}`);
  } else {
    console.log(`  ${label.padEnd(16)} id ${String(id).padStart(4)}  not in deleted union / no MAS entry`);
  }
}

console.log(`\n${added.length ? `wrote ${added.length} new entries` : 'no new entries'} -> ${fittedPath}`);
if (!shouldWrite) console.log('idempotent: added=0, file unchanged');
