// DeepChuni v221 · pure JS v188 stratified Samejima IRT core.
// Ported 1:1 from the recovered v188 engine (PAVA, GRID, MLE, calibration, shrink, convex hybrid).
// No file I/O, no D1/R2 access: callers pass catalogs/statistics in and receive the raw results.

export const SRC_HAS_SITE = 1;
export const SRC_HAS_EXT = 2;
export const SRC_HAS_OFFICIAL_FALLBACK = 4;

// Map one v188 result's source tags to the v221 bitmask.
// 1 = site statistics, 2 = external statistics, 4 = external edition falls back to official prior.
export function sourceMaskForResult(result) {
  const siteTag = String(result?.site?.src || '');
  const extTag = String(result?.ext?.src || '');
  const hasSite = Number(result?.site?.n) > 0 && !siteTag.startsWith('站外');
  const hasExt = Number(result?.ext?.n) > 0 && !extTag.startsWith('官方基准');
  let mask = 0;
  if (hasSite) mask |= SRC_HAS_SITE;
  if (hasExt) mask |= SRC_HAS_EXT;
  if (!hasExt) mask |= SRC_HAS_OFFICIAL_FALLBACK;
  return mask;
}

// Convert decimal fits to the integer x100 triple used by the published table.
export function resultToFittedEntry(result) {
  const h = value => Math.round(Number(value) * 100);
  return [h(result.site.fit), h(result.ext.fit), h(result.hyb.fit)];
}

export const FITTED_SITE_BANDS = [145, 152, 157, 160, 161, 162, 163, 164, 165, 166, 167, 168, 169, 170, 171, 172, 173, 174, 175];
export const FITTED_CS_BANDS = Array.from({ length: 28 }, (_, i) => 150 + i);

export function chunisupportSnapshotToBands(snapshot) {
  // Convert R2 latest.json.gz {charts:{id:diff:{bands:{label:{...}}}}} to v188 csBands.
  const out = {};
  for (const chart of Object.values(snapshot?.charts || {})) {
    const id = Number(chart?.id);
    const difficulty = Number(chart?.difficulty);
    if (!Number.isInteger(id) || id < 0 || !Number.isInteger(difficulty) || difficulty < 0 || difficulty > 4) continue;
    for (const [label, band] of Object.entries(chart.bands || {})) {
      if (!/^\d{2}\.\d\+?$/.test(label)) continue;
      const b = Math.round(Number(label) * 10);
      if (!Number.isInteger(b) || b < 150 || b > 177) continue;
      if (!out[label]) out[label] = { charts: [] };
      out[label].charts.push({
        id, difficulty,
        players: Number(band?.players) || 0,
        avg: Number.isFinite(Number(band?.avg)) ? Number(band.avg) : null,
        median: Number.isFinite(Number(band?.median)) ? Number(band.median) : null,
        max: Number(band?.rank?.max) || 0,
        sssp: Number(band?.rank?.sssp) || 0,
        sss: Number(band?.rank?.sss) || 0,
        ssp: Number(band?.rank?.ssp) || 0,
        ss: Number(band?.rank?.ss) || 0,
        sp: Number(band?.rank?.sp) || 0,
        s: Number(band?.rank?.s) || 0,
        ajc: Number(band?.combo?.ajc) || 0,
        aj: Number(band?.combo?.aj) || 0,
        fc: Number(band?.combo?.fc) || 0,
      });
    }
  }
  return out;
}

// The original IRT grid starts at 9, and its curves are trained on high charts.
// Fit lower charts separately, without perturbing any legacy calibration anchors.
// Compare the mean of the six observed success rates (S through SSS+, plus AJ)
// against other charts of the same colour, official constant and mixed-B50 band.
function fitLowerCharts221(charts, rows, shrinkEstimate) {
  if (!charts.size) return [];
  const groups = new Map();
  for (const row of rows) {
    if (row.d > 2) continue;
    const c = charts.get(`${row.sid}:${row.d}`);
    if (!c) continue;
    const n = Number(row.n), b = Number(row.b);
    const hits = [row.s_cnt, row.ss, row.ssp, row.sss, row.sssp, row.aj].map(Number);
    if (!Number.isInteger(n) || n <= 0 || !FITTED_SITE_BANDS.includes(b) ||
        hits.some((k, i) => !Number.isInteger(k) || k < 0 || k > n || (i > 0 && i < 5 && k > hits[i - 1]))) continue;
    // The EXP read also feeds the original model: pool its fine bands here only.
    const group = c.difficulty * 1000 + (b < 160 ? b : 5 * Math.floor(b / 5));
    if (!groups.has(group)) groups.set(group, new Map());
    const peers = groups.get(group);
    if (!peers.has(c.key)) peers.set(c.key, { c, n: 0, hits: 0 });
    const r = peers.get(c.key);
    r.n += n;
    r.hits += hits.reduce((sum, k) => sum + k, 0);
  }

  const estimates = new Map();
  for (const peers of groups.values()) {
    // Index first and second moments by constant (tenths), not all chart pairs.
    const bins = new Map();
    for (const r of peers.values()) {
      r.x = Math.round(r.c.official * 10);
      r.rate = r.hits / (6 * r.n);
      r.weight = Math.min(r.n, 60);
      if (!bins.has(r.x)) bins.set(r.x, { count: 0, weight: 0, sum: 0, sum2: 0 });
      const bin = bins.get(r.x);
      bin.count++;
      bin.weight += r.weight;
      bin.sum += r.weight * r.rate;
      bin.sum2 += r.weight * r.rate * r.rate;
    }
    for (const r of peers.values()) {
      // Leave the target out. Widen only sparse cells, tapering distant peers.
      let count = -1, weight = -r.weight, sum = -r.weight * r.rate, sum2 = sum * r.rate;
      for (let distance = 0; distance <= 30; distance++) {
        const kernel = 1 / (1 + (distance / 5) ** 2);
        for (const x of distance ? [r.x - distance, r.x + distance] : [r.x]) {
          const bin = bins.get(x);
          if (!bin) continue;
          count += bin.count;
          weight += bin.weight * kernel;
          sum += bin.sum * kernel;
          sum2 += bin.sum2 * kernel;
        }
        if (count >= 8 && weight >= 30) break;
      }
      if (count < 2 || weight < 6) continue;
      const mean = sum / weight;
      // Bound near-saturated cells. One peer SD corresponds to a quarter level
      // before the existing prior shrinkage and the low-chart delta cap.
      const sd = Math.sqrt(Math.max(0.05 ** 2, sum2 / weight - mean * mean));
      const eff = r.weight * weight / (r.weight + weight);
      if (!estimates.has(r.c.key)) estimates.set(r.c.key, { n: 0, eff: 0, delta: 0 });
      const e = estimates.get(r.c.key);
      e.n += r.n;
      e.eff += eff;
      e.delta += eff * Math.max(-2, Math.min(2, (mean - r.rate) / sd)) * 0.25;
    }
  }
  const out = [];
  for (const [key, c] of charts) {
    const e = estimates.get(key);
    if (!e || e.n < 3) continue;
    const post = shrinkEstimate(c, c.official + e.delta / e.eff, e.eff / (e.eff + 28));
    const fit = Number(Math.max(1, Math.min(16.5, post.fit)).toFixed(2));
    const site = { fit, tier: Number(fit.toFixed(1)), delta: Number((fit - c.official).toFixed(2)), n: e.n, src: '站内' };
    out.push({
      ...c, lowSite: true, site,
      ext: { fit: c.official, tier: Number(c.official.toFixed(1)), delta: 0, n: 0, src: '官方基准' },
      hyb: { ...site, src: '仅站内' },
    });
  }
  return out;
}

// Archived v188 audit inputs lack BAS/ADV and must reproduce the old result set.
export function computeFittedV188({ cnCat, jpCat, intlCat, cnWeSongs = cnCat.worldsEndSongs || [], deletedSongs = [], frozen,
  siteRows = [], csBands = {}, csExtra = {}, recLive = [], logger = null,
  lowerOnly = false, includeLow = lowerOnly || siteRows.some(row => row.d === 0 || row.d === 1) }) {
  const d1Rows = siteRows;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const logit = p => { const q = clamp(p, 1e-5, 1 - 1e-5); return Math.log(q / (1 - q)); };
const invLogit = z => 1 / (1 + Math.exp(-clamp(z, -14, 14)));
const median = arr => {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : 0.5 * (s[m - 1] + s[m]);
};

// 1. Build Unified Target Chart List & Calibration Anchors
const regionalCharts = new Map();
const deletedCharts = new Map();
// Keep JP constants as the shared modelling reference. A CN- or INTL-only chart
// uses its own release's confirmed constant. The bitmask records live availability.
for (const [region, list, we] of [
  [2, jpCat.songs, jpCat.worldsEndSongs],
  [1, cnCat.songs, cnWeSongs],
  [4, intlCat?.songs, intlCat?.worldsEndSongs],
  [0, deletedSongs],
]) {
  for (const song of [...(list || []), ...(we || [])]) {
    if (song.disabled || song.defaultLocked) continue;
    for (const diff of song.difficulties || []) {
      if (diff.disabled || diff.defaultLocked) continue;
      const key = `${song.id}:${diff.difficulty}`;
      if (!region || song.deleted || diff.deleted) {
        if (frozen?.m?.[key] || deletedCharts.has(key)) continue;
        if (diff.difficulty !== 5 && !Number.isFinite(diff.level_value)) continue;
        deletedCharts.set(key, { song, diff, regions: 0, official: diff.level_value, cnOfficial: null });
        continue;
      }
      let entry = regionalCharts.get(key);
      if (!entry) {
        entry = { song, diff, regions: 0, official: null, cnOfficial: null };
        regionalCharts.set(key, entry);
      }
      entry.regions |= region;
      if (Number.isFinite(diff.level_value)) {
        entry.official ??= diff.level_value;
        if (region === 1) entry.cnOfficial = diff.level_value;
      }
    }
  }
}
// A live release in any region wins. Only model unarchived deletions with site
// plays, keeping their availability mask empty even when the fit is published.
if (deletedCharts.size) {
  for (const row of d1Rows) {
    const key = `${row.sid}:${row.d}`;
    if (row.n > 0 && deletedCharts.has(key) && !regionalCharts.has(key)) regionalCharts.set(key, deletedCharts.get(key));
  }
}

const charts = [];
const lowCharts = new Map();
const allRegularAnchors = [];
const masConstBySongId = new Map();
for (const [key, { song: s, diff: d, regions, official, cnOfficial }] of regionalCharts) {
    if (d.difficulty === 3 && official !== null) masConstBySongId.set(s.id, official);
    if (![0, 1, 2, 3, 4].includes(d.difficulty)) continue;
    if (!Number.isFinite(official) || official <= 0) continue;
    const inCn = Boolean(regions & 1);
    const ver = Number(d.version || s.version || 20000);
    if (d.difficulty >= 2 && official >= 9.5) {
      allRegularAnchors.push({ key, id: s.id, title: s.title, difficulty: d.difficulty, official, version: ver, inCn });
    }
    const low = d.difficulty < 2 || (d.difficulty === 2 && official < 12.0);
    const lowOfficial = Number.isFinite(cnOfficial) ? cnOfficial : official;
    if (low && !(includeLow && Number.isFinite(lowOfficial) && lowOfficial >= 1 && lowOfficial <= 16.5)) continue;
    const chart = {
      key,
      id: s.id,
      title: s.title,
      difficulty: d.difficulty,
      diffName: ['BAS', 'ADV', 'EXP', 'MAS', 'ULT', 'WE'][d.difficulty],
      level: d.level,
      official: low ? lowOfficial : official,
      cnOfficial,
      inCn,
      regions,
      genre: s.genre,
      version: ver,
      notes: d.notes?.total || null
    };
    if (low) lowCharts.set(key, chart);
    else charts.push(chart);
}

if (lowerOnly) return fitLowerCharts221(lowCharts, d1Rows, shrinkEstimate);

for (const [key, { song: s, diff: d, regions }] of regionalCharts) {
  if (d.difficulty !== 5) continue;
  const weLabel = d.kanji ? `${d.kanji}${d.star ? '☆' + d.star : ''}` : (d.level && d.level !== '0' ? d.level : 'WE');
  charts.push({
    key,
    id: s.id,
    title: s.title,
    difficulty: 5,
    diffName: 'WE',
    level: weLabel,
    kanji: d.kanji || '',
    star: Number(d.star) || 3,
    official: null,
    cnOfficial: null,
    inCn: Boolean(regions & 1),
    regions,
    jpDeletedWe: !(regions & 2),
    originId: d.origin_id || null,
    originMas: d.origin_id ? (masConstBySongId.get(d.origin_id) || null) : null,
    version: Number(d.version || s.version || 20000),
    notes: d.notes?.total || null
  });
}

// 2. Index Site Stratified Data
function mapSiteBand(bRaw) {
  const b = Number(bRaw);
  if (b < 150) return 145;
  if (b < 155) return 152;
  if (b < 160) return 157;
  if (b >= 175) return 175;
  return b;
}
const SITE_BANDS = [145, 152, 157, 160, 161, 162, 163, 164, 165, 166, 167, 168, 169, 170, 171, 172, 173, 174, 175];
const siteStrat = new Map();
for (const r of d1Rows) {
  if (r.d < 2) continue;
  const k = `${r.sid}:${r.d}`;
  if (!siteStrat.has(k)) siteStrat.set(k, new Map());
  const mb = mapSiteBand(r.b);
  const prev = siteStrat.get(k).get(mb);
  const n = Number(r.n) || 0;
  const scoreSum = (Number(r.avg_s) || 0) * n;
  if (!prev) {
    siteStrat.get(k).set(mb, {
      n, scoreSum,
      max_c: Number(r.max_c) || 0, sssp: Number(r.sssp) || 0, sss: Number(r.sss) || 0,
      ssp: Number(r.ssp) || 0, ss: Number(r.ss) || 0, sp: Number(r.sp) || 0,
      s_cnt: Number(r.s_cnt) || 0, aj: Number(r.aj) || 0, fc: Number(r.fc) || 0
    });
  } else {
    prev.n += n; prev.scoreSum += scoreSum;
    prev.max_c += Number(r.max_c) || 0; prev.sssp += Number(r.sssp) || 0; prev.sss += Number(r.sss) || 0; prev.ssp += Number(r.ssp) || 0;
    prev.ss += Number(r.ss) || 0; prev.sp += Number(r.sp) || 0; prev.s_cnt += Number(r.s_cnt) || 0; prev.aj += Number(r.aj) || 0; prev.fc += Number(r.fc) || 0;
  }
}
for (const m of siteStrat.values()) {
  for (const v of m.values()) v.avg_s = v.n > 0 ? v.scoreSum / v.n : null;
}

// 3. Index ChuniSupport Stratified Data (150..177)
const CS_BANDS = [];
for (let b = 150; b <= 177; b++) CS_BANDS.push(b);
const csStrat = new Map();
function normCsEntry(players, avg, medianS, rank, combo) {
  const max = Number(rank?.max ?? 0);
  const sssp = max + Number(rank?.sssp ?? 0);
  const sss = sssp + Number(rank?.sss ?? 0);
  const ssp = sss + Number(rank?.ssp ?? 0);
  const ss = ssp + Number(rank?.ss ?? 0);
  const sp = ss + Number(rank?.sp ?? 0);
  const s_cnt = sp + Number(rank?.s ?? 0);
  const ajc = Number(combo?.ajc ?? max);
  const aj = ajc + Number(combo?.aj ?? 0);
  const fc = aj + Number(combo?.fc ?? 0);
  const effScore = Number.isFinite(avg) && Number.isFinite(medianS) ? 0.5 * avg + 0.5 * medianS : (Number.isFinite(avg) ? avg : medianS);
  return { n: Number(players) || 0, avg_s: effScore, max_c: max, sssp, sss, ssp, ss, sp, s_cnt, aj, fc };
}
for (const [bKey, snap] of Object.entries(csBands)) {
  if (!/^\d{2}\.\d\+?$/.test(bKey)) continue;
  const bCode = Math.round(Number(bKey) * 10);
  if (bCode < 150 || bCode > 177) continue;
  for (const r of snap?.charts || []) {
    const k = `${r.id}:${r.difficulty}`;
    if (!csStrat.has(k)) csStrat.set(k, new Map());
    const max = Number(r.max || 0);
    const sssp = max + Number(r.sssp || 0);
    const sss = sssp + Number(r.sss || 0);
    const ssp = sss + Number(r.ssp || 0);
    const ss = ssp + Number(r.ss || 0);
    const sp = ss + Number(r.sp || 0);
    const s_cnt = sp + Number(r.s || 0);
    const ajc = Number.isFinite(r.ajc) ? r.ajc : max;
    const aj = ajc + Number(r.aj || 0);
    const fc = aj + Number(r.fc || 0);
    const effScore = Number.isFinite(r.avg) && Number.isFinite(r.median) ? 0.5 * r.avg + 0.5 * r.median : (Number.isFinite(r.avg) ? r.avg : r.median);
    csStrat.get(k).set(bCode, { n: Number(r.players) || 0, avg_s: effScore, max_c: max, sssp, sss, ssp, ss, sp, s_cnt, aj, fc });
  }
}
for (const [k, item] of Object.entries(csExtra)) {
  if (item.notFound || !item.bands || csStrat.has(k)) continue;
  const m = new Map();
  for (const [bLabel, bd] of Object.entries(item.bands)) {
    if (/^\d{2}\.\d\+?$/.test(bLabel)) {
      const bInt = Math.round(parseFloat(bLabel) * 10);
      if (bInt >= 150 && bInt <= 177) m.set(bInt, normCsEntry(bd.players, bd.avg, bd.median, bd.rank, bd.combo));
    }
  }
  if (m.size) csStrat.set(k, m);
}

// 4. Index chunirec
const normLoose = t => String(t || '').normalize('NFKC').toLowerCase().replace(/[\s~～\-‐‑‒–—―'"`’‘“”・.:：!！?？/／]+/g, '');
const recExactMap = new Map(), recLooseMap = new Map(), recWeList = [];
for (const r of recLive) {
  if (r.difficulty === 5) recWeList.push(r);
  else {
    recExactMap.set(`${r.title.normalize('NFKC').trim()}:${r.difficulty}`, r);
    const kl = `${normLoose(r.title)}:${r.difficulty}`;
    if (!recLooseMap.has(kl)) recLooseMap.set(kl, []);
    recLooseMap.get(kl).push(r);
  }
}
const recStrat = new Map();
for (const c of [...allRegularAnchors, ...charts.filter(x => x.difficulty === 5)]) {
  if (recStrat.has(c.key)) continue;
  let m = null;
  if (c.difficulty < 5) {
    m = recExactMap.get(`${c.title.normalize('NFKC').trim()}:${c.difficulty}`);
    if (!m) {
      const cands = recLooseMap.get(`${normLoose(c.title)}:${c.difficulty}`) || [];
      if (cands.length === 1) m = cands[0];
      else if (cands.length > 1) m = cands.find(x => Number.isFinite(x.constant) && Math.abs(x.constant - c.official) <= 0.3) || cands[0];
    }
  } else {
    const want1 = `${c.title}【${c.kanji}】`.normalize('NFKC').trim();
    m = recWeList.find(r => r.title.normalize('NFKC').trim() === want1)
      || recWeList.find(r => normLoose(r.title) === normLoose(want1))
      || recWeList.find(r => r.title.includes(`【${c.kanji}】`) && normLoose(r.title.replace(/【[^】]+】$/, '')) === normLoose(c.title));
  }
  if (m && m.players > 0) {
    const mp = new Map();
    mp.set('rec', {
      n: m.players, avg_s: null,
      max_c: m.counts.max, sssp: m.counts.sssp, sss: m.counts.sss, ssp: m.counts.ssp, ss: m.counts.ss, sp: null, s_cnt: m.counts.s, aj: m.counts.aj, fc: m.counts.fc
    });
    recStrat.set(c.key, mp);
  }
}

// ============================================================================
// V3 ENGINE: UNBIASED ANCHOR RANGE + SEPARATE EXP/MAS ALIGNMENT + CONVEX HYBRID
// ============================================================================
const GRID = [];
for (let v = 900; v <= 1650; v += 2) GRID.push(Number((v / 100).toFixed(2)));
const NG = GRID.length;

function pavaDecreasing(y, w) {
  const stack = [];
  for (let i = 0; i < y.length; i++) {
    stack.push({ sumY: y[i] * w[i], sumW: w[i], len: 1 });
    while (stack.length >= 2) {
      const b2 = stack[stack.length - 1], b1 = stack[stack.length - 2];
      if (b1.sumY / b1.sumW < b2.sumY / b2.sumW) {
        b1.sumY += b2.sumY; b1.sumW += b2.sumW; b1.len += b2.len;
        stack.pop();
      } else break;
    }
  }
  const out = [];
  for (const blk of stack) {
    const val = blk.sumY / blk.sumW;
    for (let k = 0; k < blk.len; k++) out.push(val);
  }
  return out;
}
function pavaIncreasing(y, w) {
  return pavaDecreasing(y.map(v => -v), w).map(v => -v);
}

// Note: minAnchorC = 13.8 for CS (because CS < 13.8 only sampled cherry-picked bestStats songs!), 9.5 for Site & chunirec!
function buildStratifiedCurves(stratMap, bands, anchorList, { bw = 0.18, maxSampleW = 60, minAnchorC = 9.5 } = {}) {
  const cleanAnchors = anchorList.filter(a => (a.difficulty >= 3 || a.official >= 13.0) && a.official >= minAnchorC);
  const curves = new Map();

  for (const b of bands) {
    const obs = [];
    for (const a of cleanAnchors) {
      if (a.official > 16.0) continue;
      const row = stratMap.get(a.key)?.get(b);
      if (!row || row.n < 2) continue;
      obs.push({ c: a.official, w: Math.min(row.n, maxSampleW), row });
    }
    if (obs.length < 15) continue;

    const cVals = obs.map(o => o.c).sort((x, y) => x - y);
    const cLo = Math.max(minAnchorC, cVals[Math.floor(cVals.length * 0.015)]);
    const cHi = Math.min(16.0, cVals[Math.floor(cVals.length * 0.995)]);
    const loIdx = GRID.findIndex(x => x >= cLo);
    const hiIdx = GRID.findIndex(x => x >= cHi);

    const smoothCurve = (rateFn, leftSlope, rightSlope) => {
      const rawY = new Array(NG), rawW = new Array(NG);
      for (let gi = 0; gi < NG; gi++) {
        const g = GRID[gi];
        let num = 0, den = 0;
        for (const o of obs) {
          const z = (g - o.c) / bw;
          if (Math.abs(z) > 3.2) continue;
          const kw = Math.exp(-0.5 * z * z) * o.w;
          const val = rateFn(o.row);
          if (val === null) continue;
          num += kw * val;
          den += kw;
        }
        rawY[gi] = den > 1e-3 ? num / den : (g < cLo ? 0.99 : 0.005);
        rawW[gi] = Math.max(den, 1e-3);
      }
      const mono = pavaDecreasing(rawY, rawW);
      const logitArr = mono.map(p => logit(clamp(p, 0.0006, 0.9994)));
      const sm = new Float64Array(NG);
      for (let gi = loIdx; gi <= hiIdx; gi++) {
        let sNum = 0, sDen = 0;
        for (let gj = Math.max(loIdx, gi - 4); gj <= Math.min(hiIdx, gi + 4); gj++) {
          const d = (gi - gj) / 2.0;
          const kw = Math.exp(-0.5 * d * d);
          sNum += kw * logitArr[gj]; sDen += kw;
        }
        sm[gi] = sNum / sDen;
      }
      for (let gi = loIdx - 1; gi >= 0; gi--) sm[gi] = sm[loIdx] + leftSlope * (GRID[gi] - GRID[loIdx]);
      for (let gi = hiIdx + 1; gi < NG; gi++) sm[gi] = sm[hiIdx] + rightSlope * (GRID[gi] - GRID[hiIdx]);
      return Float64Array.from(sm, z => clamp(invLogit(z), 0.0003, 0.9997));
    };

    const bandObj = {
      ss: smoothCurve(r => clamp(r.ss / r.n, 0, 1), -1.85, -2.2),
      ssp: smoothCurve(r => clamp(r.ssp / r.n, 0, 1), -1.95, -2.3),
      sss: smoothCurve(r => clamp(r.sss / r.n, 0, 1), -2.05, -2.4),
      sssp: smoothCurve(r => clamp(r.sssp / r.n, 0, 1), -2.15, -2.5),
      aj: smoothCurve(r => clamp(r.aj / r.n, 0, 1), -1.95, -2.3),
      ssp_given_s: smoothCurve(r => r.s_cnt >= 5 ? clamp(r.ssp / r.s_cnt, 0, 1) : null, -1.95, -2.3),
      sss_given_s: smoothCurve(r => r.s_cnt >= 5 ? clamp(r.sss / r.s_cnt, 0, 1) : null, -2.05, -2.4),
      sssp_given_s: smoothCurve(r => r.s_cnt >= 5 ? clamp(r.sssp / r.s_cnt, 0, 1) : null, -2.15, -2.5),
      sss_given_ss: smoothCurve(r => r.ss >= 3 ? clamp(r.sss / r.ss, 0, 1) : null, -1.95, -2.3),
      sssp_given_ss: smoothCurve(r => r.ss >= 3 ? clamp(r.sssp / r.ss, 0, 1) : null, -2.05, -2.4),
      aj_given_sss: smoothCurve(r => r.sss >= 3 ? clamp(r.aj / r.sss, 0, 1) : null, -1.75, -2.1)
    };
    for (let gi = 0; gi < NG; gi++) {
      bandObj.ssp[gi] = Math.min(bandObj.ssp[gi], bandObj.ss[gi] - 1e-4);
      bandObj.sss[gi] = Math.min(bandObj.sss[gi], bandObj.ssp[gi] - 1e-4);
      bandObj.sssp[gi] = Math.min(bandObj.sssp[gi], bandObj.sss[gi] - 1e-4);
      bandObj.sss_given_s[gi] = Math.min(bandObj.sss_given_s[gi], bandObj.ssp_given_s[gi] - 1e-4);
      bandObj.sssp_given_s[gi] = Math.min(bandObj.sssp_given_s[gi], bandObj.sss_given_s[gi] - 1e-4);
      bandObj.sssp_given_ss[gi] = Math.min(bandObj.sssp_given_ss[gi], bandObj.sss_given_ss[gi] - 1e-4);
    }
    curves.set(b, bandObj);
  }
  return curves;
}

function evalRawMLE(bandRowsMap, curves, { c0 = null, difficulty = 3, mode = 'site' } = {}) {
  if (!bandRowsMap || !bandRowsMap.size) return { mle: null, totalN: 0, effN: 0 };
  let totalN = 0, effN = 0;
  const logLik = new Float64Array(NG);
  const hasC0 = Number.isFinite(c0);

  for (const [b, r] of bandRowsMap.entries()) {
    const cv = curves.get(b);
    if (!cv || r.n <= 0) continue;
    totalN += r.n;

    if (b === 'rec') {
      const w = Math.min(r.n, 2500);
      effN += w;
      const c4 = clamp(r.sssp, 0, r.n), c3 = clamp(r.sss - r.sssp, 0, r.n), c2 = clamp(r.ssp - r.sss, 0, r.n), c1 = clamp(r.ss - r.ssp, 0, r.n), c0_cnt = Math.max(0, r.n - r.ss);
      const aj1 = clamp(r.aj, 0, r.n), aj0 = Math.max(0, r.n - aj1);
      const nS = Math.max(0, r.s_cnt);
      const s3 = clamp(r.sssp, 0, nS), s2 = clamp(r.sss - r.sssp, 0, nS), s1 = clamp(r.ssp - r.sss, 0, nS), s0 = Math.max(0, nS - r.ssp);
      const nSSS = Math.max(0, r.sss);
      const ajS1 = clamp(r.aj, 0, nSSS), ajS0 = Math.max(0, nSSS - ajS1);

      for (let gi = 0; gi < NG; gi++) {
        const llFull = (
          c0_cnt * Math.log(Math.max(1e-5, 1 - cv.ss[gi])) +
          c1 * Math.log(Math.max(1e-5, cv.ss[gi] - cv.ssp[gi])) +
          c2 * Math.log(Math.max(1e-5, cv.ssp[gi] - cv.sss[gi])) +
          c3 * Math.log(Math.max(1e-5, cv.sss[gi] - cv.sssp[gi])) +
          c4 * Math.log(Math.max(1e-5, cv.sssp[gi])) +
          0.16 * (aj1 * Math.log(cv.aj[gi]) + aj0 * Math.log(1 - cv.aj[gi]))
        ) / r.n;

        let llCond = llFull;
        if (nS >= 10) {
          llCond = (
            s0 * Math.log(Math.max(1e-5, 1 - cv.ssp_given_s[gi])) +
            s1 * Math.log(Math.max(1e-5, cv.ssp_given_s[gi] - cv.sss_given_s[gi])) +
            s2 * Math.log(Math.max(1e-5, cv.sss_given_s[gi] - cv.sssp_given_s[gi])) +
            s3 * Math.log(Math.max(1e-5, cv.sssp_given_s[gi]))
          ) / nS;
          if (nSSS >= 5) {
            llCond += 0.16 * (ajS1 * Math.log(cv.aj_given_sss[gi]) + ajS0 * Math.log(1 - cv.aj_given_sss[gi])) / nSSS;
          }
        }
        const condMix = (!hasC0 || c0 >= 15.2) ? 0.25 : c0 >= 14.5 ? 0.45 : 0.72;
        logLik[gi] += w * ((1 - condMix) * llFull + condMix * llCond);
      }
      continue;
    }

    const bandR = b / 10 + 0.05;
    const frontierR = hasC0 ? Math.min(mode === 'site' ? 17.35 : 17.55, Math.max(14.6, c0 + (mode === 'site' ? 1.95 : 2.05))) : null;
    let bandRel = 1.0, staleBlend = 0.0;
    if (hasC0) {
      const gap = bandR - frontierR;
      if (gap > 0.40) {
        bandRel = Math.max(0.20, Math.exp(-0.5 * Math.pow((gap - 0.40) / 0.80, 2)));
        staleBlend = clamp((gap - 0.30) / 0.70, 0, 0.92);
      } else if (gap < -0.85) {
        bandRel = Math.max(0.25, Math.exp(-0.5 * Math.pow((gap + 0.85) / 0.70, 2)));
      }
      if (difficulty === 2 && gap > 0.10) {
        staleBlend = Math.max(staleBlend, clamp(gap / 0.55, 0.40, 0.95));
      }
    }
    const w = r.n * bandRel;
    effN += w;

    const c4 = clamp(r.sssp, 0, r.n), c3 = clamp(r.sss - r.sssp, 0, r.n), c2 = clamp(r.ssp - r.sss, 0, r.n), c1 = clamp(r.ss - r.ssp, 0, r.n), c0_cnt = Math.max(0, r.n - r.ss);
    const aj1 = clamp(r.aj, 0, r.n), aj0 = Math.max(0, r.n - aj1);
    const nSS = Math.max(0, r.ss);
    const cond2 = clamp(r.sssp, 0, nSS), cond1 = clamp(r.sss - r.sssp, 0, nSS), cond0 = Math.max(0, nSS - r.sss);
    const nSSS = Math.max(0, r.sss);
    const ajS1 = clamp(r.aj, 0, nSSS), ajS0 = Math.max(0, nSSS - ajS1);

    for (let gi = 0; gi < NG; gi++) {
      const llFull = (
        c0_cnt * Math.log(Math.max(1e-5, 1 - cv.ss[gi])) +
        c1 * Math.log(Math.max(1e-5, cv.ss[gi] - cv.ssp[gi])) +
        c2 * Math.log(Math.max(1e-5, cv.ssp[gi] - cv.sss[gi])) +
        c3 * Math.log(Math.max(1e-5, cv.sss[gi] - cv.sssp[gi])) +
        c4 * Math.log(Math.max(1e-5, cv.sssp[gi])) +
        0.16 * (aj1 * Math.log(cv.aj[gi]) + aj0 * Math.log(1 - cv.aj[gi]))
      ) / r.n;

      let llCond = llFull;
      if (nSS >= 2) {
        llCond = (
          cond0 * Math.log(Math.max(1e-5, 1 - cv.sss_given_ss[gi])) +
          cond1 * Math.log(Math.max(1e-5, cv.sss_given_ss[gi] - cv.sssp_given_ss[gi])) +
          cond2 * Math.log(Math.max(1e-5, cv.sssp_given_ss[gi]))
        ) / nSS;
        if (nSSS >= 2) llCond += 0.16 * (ajS1 * Math.log(cv.aj_given_sss[gi]) + ajS0 * Math.log(1 - cv.aj_given_sss[gi])) / nSSS;
      }
      logLik[gi] += w * ((1 - staleBlend) * llFull + staleBlend * llCond);
    }
  }

  if (effN <= 0) return { mle: null, totalN, effN: 0 };
  const weakCenter = hasC0 ? c0 : 14.0;
  let bestIdx = 0, bestVal = -Infinity;
  for (let gi = 0; gi < NG; gi++) {
    const v = logLik[gi] - 0.5 * Math.pow((GRID[gi] - weakCenter) / 1.8, 2);
    if (v > bestVal) { bestVal = v; bestIdx = gi; }
  }
  let mle = GRID[bestIdx];
  if (bestIdx > 0 && bestIdx < NG - 1) {
    const fL = logLik[bestIdx - 1], fC = logLik[bestIdx], fR = logLik[bestIdx + 1];
    const den = fL - 2 * fC + fR;
    if (den < -1e-6) mle += clamp(0.5 * (fL - fR) / den, -0.5, 0.5) * 0.02;
  }
  return { mle, totalN, effN };
}

function buildCalibratorV3(rawMap, anchorList, { minEffN = 10, minAlignC = 10.0 } = {}) {
  const fitMonotoneOnSubset = (subset, valGetter, cLo = minAlignC, cHi = 16.0) => {
    const cGrid = [];
    for (let cv = Math.round(cLo * 10); cv <= Math.round(cHi * 10); cv++) cGrid.push(Number((cv / 10).toFixed(1)));
    const pairs = [];
    for (const a of subset) {
      if (a.official < cLo || a.official > cHi) continue;
      const v = valGetter(a);
      if (v !== null) pairs.push({ c0: a.official, v });
    }
    if (pairs.length < 15) return x => x;
    const medV = [], wV = [];
    for (const c of cGrid) {
      const near = [];
      for (const p of pairs) {
        if (Math.abs(p.c0 - c) <= 0.15) near.push(p.v - (p.c0 - c));
      }
      medV.push(near.length ? median(near) : c);
      wV.push(Math.max(1, near.length));
    }
    const mono = pavaIncreasing(medV, wV);
    for (let i = 1; i < mono.length; i++) {
      if (mono[i] <= mono[i - 1] + 0.03) mono[i] = mono[i - 1] + 0.03;
    }
    return (x) => {
      if (x <= mono[0]) return cGrid[0] + (x - mono[0]) * 0.90;
      const last = mono.length - 1;
      if (x >= mono[last]) return cGrid[last] + (x - mono[last]) * 0.85;
      for (let i = 0; i < last; i++) {
        if (x >= mono[i] && x <= mono[i + 1]) {
          return cGrid[i] + ((x - mono[i]) / (mono[i + 1] - mono[i])) * (cGrid[i + 1] - cGrid[i]);
        }
      }
      return x;
    };
  };

  const masUltAnchors = anchorList.filter(a => a.difficulty >= 3);
  const expAnchors = anchorList.filter(a => a.difficulty === 2 && a.official >= 11.5);

  // Stage 1: Initial scale map from MAS/ULT
  const mapStage1 = fitMonotoneOnSubset(masUltAnchors, a => {
    const r = rawMap.get(a.key);
    return (r && r.mle !== null && r.effN >= minEffN) ? r.mle : null;
  }, minAlignC, 16.0);

  // Stage 2: Linear Age + Popularity Tourist De-Biasing
  const bucketN = new Map();
  for (const a of anchorList) {
    const r = rawMap.get(a.key);
    if (!r || r.totalN < 5) continue;
    const bk = `${a.difficulty}:${Math.round(a.official)}`;
    if (!bucketN.has(bk)) bucketN.set(bk, []);
    bucketN.get(bk).push(r.totalN);
  }
  const medBucketN = new Map();
  for (const [bk, arr] of bucketN.entries()) medBucketN.set(bk, median(arr));

  const fitAgePop = (subset, fadeStart, fadeEnd) => {
    const resids = [];
    for (const a of subset) {
      if (a.official < minAlignC) continue;
      const r = rawMap.get(a.key);
      if (!r || r.mle === null || r.effN < minEffN) continue;
      const y1 = mapStage1(r.mle) - a.official;
      const age01 = clamp((25000 - a.version) / 15000, 0, 1);
      const medN = medBucketN.get(`${a.difficulty}:${Math.round(a.official)}`) || r.totalN;
      const posPop = Math.max(0, Math.log((r.totalN + 20) / (medN + 20)));
      const fade = a.official >= fadeEnd ? 0 : a.official >= fadeStart ? (fadeEnd - a.official) / (fadeEnd - fadeStart) : 1.0;
      resids.push({ y1, ageX: age01 * fade, popX: posPop * fade });
    }
    if (resids.length < 15) return { b0: 0, bAge: 0, bPop: 0 };
    let b0 = 0, bAge = 0, bPop = 0;
    for (let iter = 0; iter < 6; iter++) {
      b0 = median(resids.map(o => o.y1 - bAge * o.ageX - bPop * o.popX));
      let numA = 0, denA = 8;
      for (const o of resids) { numA += o.ageX * (o.y1 - b0 - bPop * o.popX); denA += o.ageX * o.ageX; }
      bAge = clamp(numA / denA, -0.20, 0.85);
      let numP = 0, denP = 8;
      for (const o of resids) { numP += o.popX * (o.y1 - b0 - bAge * o.ageX); denP += o.popX * o.popX; }
      bPop = clamp(numP / denP, 0, 0.55);
    }
    return { b0, bAge, bPop };
  };

  const masParams = fitAgePop(masUltAnchors, 14.3, 15.0);
  const expParams = fitAgePop(expAnchors, 14.7, 15.1);

  const debiasedVal = (c, r) => {
    const y1 = mapStage1(r.mle);
    if (c.difficulty === 5 || !Number.isFinite(c.official)) return y1;
    const isExp = c.difficulty === 2;
    const prm = isExp ? expParams : masParams;
    const fadeStart = isExp ? 14.7 : 14.3, fadeEnd = isExp ? 15.1 : 15.0;
    const age01 = clamp((25000 - c.version) / 15000, 0, 1);
    const medN = medBucketN.get(`${c.difficulty}:${Math.round(c.official)}`) || r.totalN;
    const posPop = Math.max(0, Math.log((r.totalN + 20) / (medN + 20)));
    const fade = c.official >= fadeEnd ? 0 : c.official >= fadeStart ? (fadeEnd - c.official) / (fadeEnd - fadeStart) : 1.0;
    return y1 - prm.b0 - prm.bAge * age01 * fade - prm.bPop * posPop * fade;
  };

  // Stage 3: Separate Exact Monotone Level-Median Alignment for MAS/ULT and for EXP!!
  const mapMasUltFinal = fitMonotoneOnSubset(masUltAnchors, a => {
    const r = rawMap.get(a.key);
    return (r && r.mle !== null && r.effN >= minEffN) ? debiasedVal(a, r) : null;
  }, minAlignC, 16.0);

  const mapExpFinal = fitMonotoneOnSubset(expAnchors, a => {
    const r = rawMap.get(a.key);
    return (r && r.mle !== null && r.effN >= minEffN) ? debiasedVal(a, r) : null;
  }, Math.max(11.8, minAlignC), 14.9);

  return {
    evalDebiased(c, r) {
      if (!r || r.mle === null || r.totalN === 0) return null;
      const dv = debiasedVal(c, r);
      return c.difficulty === 2 ? mapExpFinal(dv) : mapMasUltFinal(dv);
    }
  };
}

const siteCurves = buildStratifiedCurves(siteStrat, SITE_BANDS, allRegularAnchors, { minAnchorC: 9.5 });
const csCurves = buildStratifiedCurves(csStrat, CS_BANDS, allRegularAnchors, { minAnchorC: 13.8 });
const recCurves = buildStratifiedCurves(recStrat, ['rec'], allRegularAnchors, { bw: 0.18, maxSampleW: 500, minAnchorC: 9.5 });

const rawSite = new Map(), rawCs = new Map(), rawRec = new Map();
for (const c of [...allRegularAnchors, ...charts.filter(x => x.difficulty === 5)]) {
  if (!rawSite.has(c.key)) rawSite.set(c.key, evalRawMLE(siteStrat.get(c.key), siteCurves, { c0: c.official, difficulty: c.difficulty, mode: 'site' }));
  if (!rawCs.has(c.key)) rawCs.set(c.key, evalRawMLE(csStrat.get(c.key), csCurves, { c0: c.official, difficulty: c.difficulty, mode: 'cs' }));
  if (!rawRec.has(c.key)) rawRec.set(c.key, evalRawMLE(recStrat.get(c.key), recCurves, { c0: c.official, difficulty: c.difficulty, mode: 'rec' }));
}

const siteCal = buildCalibratorV3(rawSite, allRegularAnchors, { minEffN: 8, minAlignC: 10.0 });
const csCal = buildCalibratorV3(rawCs, allRegularAnchors, { minEffN: 15, minAlignC: 13.8 });
const recCal = buildCalibratorV3(rawRec, allRegularAnchors, { minEffN: 50, minAlignC: 10.0 });

function shrinkEstimate(c, dataEst, relWeight, customMaxDelta = null) {
  const c0 = c.official;
  if (c.difficulty === 5 || !Number.isFinite(c0)) {
    const starPrior = { 1: 12.2, 2: 13.0, 3: 13.8, 4: 14.5, 5: 15.1 }[c.star] || 13.8;
    const priorMean = Number.isFinite(c.originMas) ? 0.65 * starPrior + 0.35 * c.originMas : starPrior;
    if (dataEst === null || relWeight <= 0) return { fit: priorMean, delta: null };
    const fit = clamp(relWeight * dataEst + (1 - relWeight) * priorMean, 10.5, 16.15);
    return { fit, delta: null };
  }
  if (dataEst === null || relWeight <= 0) return { fit: c0, delta: 0 };

  const maxW = c0 >= 15.5 ? 0.80 : c0 >= 15.0 ? 0.85 : c0 < 12.0 ? 0.65 : 0.86;
  const w = Math.min(maxW, relWeight);
  let delta = w * (dataEst - c0);

  const defaultMax = c0 >= 15.5 ? 0.34 : c0 >= 15.0 ? 0.44 : c0 >= 13.5 ? 0.56 : c0 >= 12.0 ? 0.50 : 0.38;
  const maxDelta = customMaxDelta !== null ? Math.min(defaultMax, customMaxDelta) : defaultMax;
  delta = maxDelta * Math.tanh(delta / maxDelta);
  const fit = c0 + delta;
  return { fit, delta };
}

const results = charts.map(c => {
  const rSite = rawSite.get(c.key);
  const rCs = rawCs.get(c.key);
  const rRec = rawRec.get(c.key);

  const dSite = siteCal.evalDebiased(c, rSite);
  const dCs = csCal.evalDebiased(c, rCs);
  const dRec = recCal.evalDebiased(c, rRec);

  // External Data Estimate:
  // For >= 14.0, Stratified CS is primary (78%) + chunirec (22%).
  // For < 14.0, chunirec has 100% unbiased population coverage; CS-only <14.0 post-chunirec songs use conservative weight!
  const csN = rCs?.totalN || 0, recN = rRec?.totalN || 0;
  let dExt = null, extN = 0, extRel = 0, extSrcTag = '', csOnlyLow = false;
  const isLowC = c.official !== null && c.official < 14.0;
  const wCsInfo = dCs !== null ? ((isLowC ? 0.28 : 1.0) * (rCs.effN / (rCs.effN + (isLowC ? 120 : 45)))) : 0;
  const wRecInfo = dRec !== null ? (0.76 * (recN / (recN + 300))) : 0;
  if (wCsInfo > 0 && wRecInfo > 0) {
    const csPref = !isLowC ? 0.78 : 0.20;
    const alpha = (csPref * wCsInfo) / (csPref * wCsInfo + (1 - csPref) * wRecInfo);
    dExt = alpha * dCs + (1 - alpha) * dRec;
    extN = csN + recN;
    extRel = Math.max(wCsInfo, wRecInfo) + 0.12 * Math.min(wCsInfo, wRecInfo);
    extSrcTag = 'CS+chunirec';
  } else if (wCsInfo > 0) {
    dExt = dCs; extN = csN; extRel = wCsInfo; extSrcTag = 'ChuniSupport';
    if (isLowC) csOnlyLow = true;
  } else if (wRecInfo > 0) {
    dExt = dRec; extN = recN; extRel = wRecInfo / 0.76 * 0.85; extSrcTag = 'chunirec';
  } else {
    extSrcTag = '官方基准(新谱)';
  }

  const extPost = shrinkEstimate(c, dExt, extRel, csOnlyLow ? 0.30 : null);

  // Site estimates always shrink towards the chart prior, regardless of region.
  const sN = rSite?.totalN || 0;
  const siteRel = dSite !== null ? rSite.effN / (rSite.effN + 28) : 0;
  const sitePost = shrinkEstimate(c, dSite, siteRel);
  const sitePlayers = siteRel > 0 ? sN : 0;
  const siteSrcTag = sitePlayers > 0 ? '站内' : '官方基准';

  // Edition 3: Hybrid Statistics — STRICT CONVEX PRECISION-WEIGHTED COMBINATION of sitePost.fit & extPost.fit!
  let hybPost, hybPlayers = 0, hybSrcTag = '';
  if (siteRel > 0 && extRel > 0) {
    const pS = 0.92 * siteRel, pE = 1.00 * extRel;
    const hybFit = (pS * sitePost.fit + pE * extPost.fit) / (pS + pE);
    hybPost = { fit: hybFit, delta: c.official !== null ? hybFit - c.official : null };
    hybPlayers = sN + extN;
    hybSrcTag = '站内+' + extSrcTag;
  } else if (siteRel > 0) {
    hybPost = sitePost; hybPlayers = sN; hybSrcTag = '仅站内';
  } else {
    hybPost = extPost; hybPlayers = extN; hybSrcTag = extSrcTag;
  }

  return {
    ...c,
    site: { fit: Number(sitePost.fit.toFixed(2)), tier: Number(sitePost.fit.toFixed(1)), delta: sitePost.delta !== null ? Number((Number(sitePost.fit.toFixed(2)) - c.official).toFixed(2)) : null, n: sitePlayers, src: siteSrcTag },
    ext: { fit: Number(extPost.fit.toFixed(2)), tier: Number(extPost.fit.toFixed(1)), delta: extPost.delta !== null ? Number((Number(extPost.fit.toFixed(2)) - c.official).toFixed(2)) : null, n: extN, src: extSrcTag },
    hyb: { fit: Number(hybPost.fit.toFixed(2)), tier: Number(hybPost.fit.toFixed(1)), delta: hybPost.delta !== null ? Number((Number(hybPost.fit.toFixed(2)) - c.official).toFixed(2)) : null, n: hybPlayers, src: hybSrcTag }
  };
});
  return results.concat(fitLowerCharts221(lowCharts, d1Rows, shrinkEstimate));
}
