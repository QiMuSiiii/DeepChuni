#!/usr/bin/env node
// Regenerates the anonymized per-chart empirical reference table embedded in src/refactor-domain.js
// from live real-player community aggregates (/api/community), hybrid fitted constants, and Chunirec.
// Output contains ZERO player PII (only packed popularity, B30 intensity, hardness shift & AJ bias).
import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = async (rel) => JSON.parse(await fs.readFile(path.join(ROOT, rel), 'utf8'));

const cnCatalog = await readJson('src/catalog-24000.json');
const hist = await readJson('src/history-snapshots.json');
const jpCatalog = JSON.parse(zlib.gunzipSync(Buffer.from(hist['25500'].gzip, 'base64')));
const fittedRaw = await readJson('src/fitted-constants188.json');
const crSnap = await readJson('src/chunirec-snapshot.json');

const charts = new Map();
const addSongs = (songs, region) => {
  for (const s of songs || []) {
    if (!s || s.disabled) continue;
    for (const d of s.difficulties || []) {
      const diff = Number(d.difficulty ?? d.level_index);
      if (!Number.isInteger(diff) || diff < 0 || diff > 5) continue;
      const key = `${s.id}:${diff}`;
      const cVal = Number(d.level_value);
      const prev = charts.get(key);
      if (!prev) charts.set(key, { id: s.id, diff, c: Number.isFinite(cVal) ? cVal : null, cn: region === 'cn' });
      else {
        if (region === 'cn') prev.cn = true;
        if (!Number.isFinite(prev.c) && Number.isFinite(cVal)) prev.c = cVal;
      }
    }
  }
};
addSongs(cnCatalog.songs, 'cn');
addSongs(jpCatalog.songs, 'jp');
addSongs(jpCatalog.deletedSongs, 'jp');

const apiBase = (process.env.DEEPCHUNI_STATS_ORIGIN || 'https://deepchuni.xyz').replace(/\/+$/, '');
const cohortSpecs = [
  ['all', null, null],
  ['158', 15.70, 15.90],
  ['160', 15.90, 16.10],
  ['169', 16.70, 17.00],
  ['171', 17.05, 17.15],
  ['172', 17.15, 17.30],
  ['173', 17.30, 17.38],
  ['174', 17.38, 17.65],
];

const comm = {};
for (const [name, lo, hi] of cohortSpecs) {
  const qs = lo == null ? '' : `&ratingMin=${lo}&ratingMax=${hi}`;
  const url = `${apiBase}/api/community?version=24500${qs}&format=compact`;
  let r;
  for (let attempt = 0; attempt < 4; attempt++) {
    r = await fetch(url);
    if (r.ok) break;
    await new Promise((res) => setTimeout(res, 700 * (attempt + 1)));
  }
  if (!r.ok) throw new Error(`HTTP ${r.status} for ${url}`);
  const j = await r.json();
  const idx = Object.fromEntries(j.columns.map((c, i) => [c, i]));
  const map = new Map();
  for (const row of j.charts || []) {
    const id = row[idx.id], diff = row[idx.difficulty];
    const played = Number(row[idx.played]) || 0;
    if (played <= 0) continue;
    const avg = (Number(row[idx.score_total]) || 0) / played;
    const ajc = Number(row[idx.ajc] ?? row[idx.max_score]) || 0;
    const aj = ajc + (Number(row[idx.aj_only]) || 0);
    const fc = aj + (Number(row[idx.fc_only]) || 0);
    const b30 = Number(row[idx.b30_count]) || 0;
    const best = Number(row[idx.best_count]) || 0;
    map.set(`${id}:${diff}`, { played, avg, ajc, aj, fc, b30, best });
  }
  comm[name] = { sampleCount: j.sampleCount, map };
}

const crCharts = new Map();
for (const r of crSnap?.charts || []) {
  const diff = Number(r.difficulty);
  if (Number.isInteger(diff)) crCharts.set(`${r.id}:${diff}`, r);
}
const crB30Count = new Map();
for (const [, rows] of Object.entries(crSnap?.bestStats?.bands || {})) {
  for (const r of rows || []) {
    const k = `${r.id}:${r.difficulty}`;
    crB30Count.set(k, (crB30Count.get(k) || 0) + Math.max(1, 61 - (Number(r.rank) || 60)));
  }
}
const fittedCharts = fittedRaw?.m || {};
const fittedSrc = fittedRaw?.src || {};

const diffGroup = (d) => (d <= 1 ? d : d === 2 ? 2 : 3);
const cohortCurves = {};
for (const cname of ['158', '160', '169', '171', '172', '173', '174']) {
  const ptsByG = { 0: [], 1: [], 2: [], 3: [] };
  for (const [k, st] of comm[cname].map) {
    const ch = charts.get(k);
    if (!ch || !Number.isFinite(ch.c) || st.played < 3) continue;
    ptsByG[diffGroup(ch.diff)].push({ c: ch.c, w: Math.min(st.played, 80), avg: st.avg, aj: st.aj / st.played, fc: st.fc / st.played });
  }
  const grid = { 0: {}, 1: {}, 2: {}, 3: {} };
  for (const g of [0, 1, 2, 3]) {
    const pts = ptsByG[g];
    for (let c10 = 10; c10 <= 160; c10++) {
      const c = c10 / 10;
      const bw = g <= 1 ? 1.5 : g === 2 ? 0.6 : (c < 13.0 ? 0.55 : 0.25);
      let sw = 0, sa = 0, saj = 0, sfc = 0;
      for (const p of pts) {
        const dc = (p.c - c) / bw;
        if (Math.abs(dc) > 3.2) continue;
        const kw = p.w * Math.exp(-0.5 * dc * dc);
        sw += kw; sa += kw * p.avg; saj += kw * p.aj; sfc += kw * p.fc;
      }
      if (sw > 0) grid[g][c10] = { avg: sa / sw, aj: saj / sw, fc: sfc / sw };
    }
  }
  cohortCurves[cname] = grid;
}
const lookupBase = (cname, diff, c) => cohortCurves[cname][diffGroup(diff)][Math.max(10, Math.min(160, Math.round(c * 10)))] || null;

const maxPlayByGroup = new Map();
const maxCrByGroup = new Map();
const popGroup = (diff, c) => (diff <= 1 ? `${diff}` : diff === 2 ? `2:${Math.min(14, Math.floor(c || 10))}` : `m:${Math.min(15, Math.max(11, Math.floor(c || 13)))}`);
for (const [k, ch] of charts) {
  const g = popGroup(ch.diff, ch.c);
  const st = comm.all.map.get(k);
  if (st) maxPlayByGroup.set(g, Math.max(maxPlayByGroup.get(g) || 1, st.played));
  const cr = crCharts.get(k);
  if (cr?.players) maxCrByGroup.set(g, Math.max(maxCrByGroup.get(g) || 1, cr.players));
}

const rows = [];
for (const [k, ch] of charts) {
  if (ch.diff !== 3 && ch.diff !== 4) continue;
  const stAll = comm.all.map.get(k);
  const cr = crCharts.get(k);

  const g = popGroup(ch.diff, ch.c);
  const pSite = stAll ? Math.pow(stAll.played / (maxPlayByGroup.get(g) || 1), 0.55) : null;
  const pCr = cr?.players ? Math.pow(cr.players / (maxCrByGroup.get(g) || 1), 0.55) : null;
  const pop = pSite != null && pCr != null ? 0.72 * pSite + 0.28 * pCr : (pSite ?? pCr ?? 0.26);

  let b30 = 0;
  if (stAll && stAll.played >= 3) {
    const bRate = (stAll.b30 * 1.4 + stAll.best * 0.6) / Math.max(20, stAll.played);
    b30 = Math.min(1, Math.pow(bRate * 2.2, 0.7));
  }
  const crB = crB30Count.get(k) || 0;
  if (crB > 0) {
    const crNorm = Math.min(1, Math.pow(crB / 220, 0.65));
    b30 = Math.max(b30, b30 > 0 ? 0.65 * b30 + 0.35 * crNorm : crNorm);
  }

  let ajNum = 0, ajDen = 0;
  if (Number.isFinite(ch.c)) {
    for (const cname of ['169', '171', '172', '173', '174']) {
      const st = comm[cname].map.get(k);
      const base = lookupBase(cname, ch.diff, ch.c);
      if (!st || !base || st.played < 5) continue;
      const actRate = 0.65 * (st.aj / st.played) + 0.35 * (st.fc / st.played);
      const baseRate = 0.65 * base.aj + 0.35 * base.fc;
      const w = st.played / (st.played + 15);
      ajNum += (actRate - baseRate) * w;
      ajDen += w;
    }
  }
  const ajBias = Math.max(-1, Math.min(1, (ajDen > 0 ? ajNum / ajDen : 0) * 2.125));
  rows.push({ nk: ch.id * 2 + (ch.diff === 4 ? 1 : 0), pop, b30, ajBias });
}
rows.sort((a, b) => a.nk - b.nk);

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_$';
const enc = (arr) => {
  let prev = 0, out = '';
  for (const x of arr) {
    const d = x - prev; prev = x;
    if (d < 62) out += B64[d];
    else if (d < 4096) out += '~' + B64[d >> 6] + B64[d & 63];
    else out += '!' + B64[d >> 12] + B64[(d >> 6) & 63] + B64[d & 63];
  }
  return out;
};
const tiers = [
  rows.filter((p) => p.pop >= 0.72).map((p) => p.nk),
  rows.filter((p) => p.pop <= 0.22).map((p) => p.nk),
  rows.filter((p) => p.b30 >= 0.52).map((p) => p.nk),
  rows.filter((p) => p.b30 >= 0.28 && p.b30 < 0.52).map((p) => p.nk),
  rows.filter((p) => p.ajBias <= -0.22).map((p) => p.nk),
  rows.filter((p) => p.ajBias >= 0.28).map((p) => p.nk),
];
const compactStr = tiers.map(enc).join('|');
const targetPath = path.join(ROOT, 'src/refactor-domain.js');
const src = await fs.readFile(targetPath, 'utf8');
const re = /const DEMO_REAL_CHART_PACKED='[^']*';/;
if (!re.test(src)) throw new Error('Marker const DEMO_REAL_CHART_PACKED not found in src/refactor-domain.js');
const updated = src.replace(re, `const DEMO_REAL_CHART_PACKED='${compactStr}';`);
await fs.writeFile(targetPath, updated, 'utf8');
console.log(`Updated src/refactor-domain.js with ${rows.length} MAS/ULT charts (${compactStr.length} B raw, ${zlib.brotliCompressSync(Buffer.from(compactStr)).length} B br, tiers=${JSON.stringify(tiers.map((t) => t.length))})`);
