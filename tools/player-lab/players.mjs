// Deterministic simulated players for the player lab.
//
// A player is a small definition (below). Everything else — which charts were played, scores, lamps,
// recent plays, the in-game Rating / OVER POWER / board — follows from the definition, the real
// catalogue and the product's own formulas (src/app.js, src/domain.js through dx-cli's loadDomainVm).
// The same definition always gives the same player. Nothing here is a page value: the lab serves
// these records as LXNS / Diving-Fish / RinNET / CHUNITHM-NET would, and the site computes the rest.

// Goals decide which charts a player picks and how clean the play is.
// c: preferred constant relative to skill, w: width, diff: weight per difficulty,
// fresh: weight of songs in the NEW 20 pool, polish: how willing they are to replay for a clean lamp.
export const GOALS = {
  casual: { label: '休闲', c: -1.0, w: 1.3, diff: [0.15, 0.4, 3, 3, 0.4], fresh: 1.6, polish: 0.6, spread: 0.75 },
  rating: { label: '推 Rating', c: 0.35, w: 0.75, diff: [0, 0.02, 0.5, 6, 4], fresh: 2.4, polish: 0.8, spread: 0.45 },
  op: { label: '推 OP', c: -0.6, w: 2.4, diff: [0.02, 0.05, 0.6, 9, 5], fresh: 1.2, polish: 1.3, spread: 0.4 },
  aj: { label: '追 AJ / AJC', c: -1.4, w: 1.2, diff: [0.05, 0.3, 2.5, 6, 2], fresh: 1.2, polish: 3.2, spread: 0.35 },
};

export const REGIONS = { cn: '国服', jp: '日服', intl: '国际服' };
export const MERGES = { single: '单源', best: '最优', primary_fill: '补全' };

// Data sources a simulated player can have. `regions` lists the regions whose charts it can hold.
export const SOURCE_KINDS = {
  lxns: { label: '落雪', regions: ['cn'] },
  fish: { label: '水鱼', regions: ['cn'] },
  rinnet: { label: 'RinNET', regions: ['jp'] },
  direct: { label: 'NET 直连', regions: ['cn', 'jp', 'intl'] },
  json: { label: 'JSON 文件', regions: ['cn', 'jp'] },
};

// RinNET runs the Japanese game, whatever region the player calls home.
export const sourceRegion = (player, index) => (player.sources[index]?.kind === 'rinnet' ? 'jp' : player.region);

// Upstream failures, answered by the simulated service at the next sync.
export const FAULTS = {
  none: '正常', unauthorized: '密钥失效 (401)', forbidden: '没有权限 (403)', limit: '请求过多 (429)', down: '服务不可用 (503)',
  malformed: '返回网页而不是数据', timeout: '连接超时', optional: '最近游玩与 B50 接口不可用',
};

export const GENERATOR = 3; // raise when generated scores change, so existing lab accounts are rebuilt
const HISTORY_STEPS = 10; // sessions that already happened at step 0, so that a source can lag behind

export const PRESETS = [
  { id: 'newbie', name: 'ラボ・はじめて', note: '刚开始玩，只有 70 张谱', rating: 8.6, charts: 70, goal: 'casual', region: 'cn', sources: [{ kind: 'lxns' }], merge: 'single' },
  { id: 'casual', name: 'ラボ・ゆるり', note: '休闲玩家，只用水鱼', rating: 14.1, charts: 260, goal: 'casual', region: 'cn', sources: [{ kind: 'fish' }], merge: 'single' },
  { id: 'climber', name: 'ラボ・のぼり', note: '推 Rating，落雪是最新的，水鱼忘了更新', rating: 16.05, charts: 620, goal: 'rating', region: 'cn', sources: [{ kind: 'lxns' }, { kind: 'fish', lag: 7, coverage: 0.9 }], merge: 'best' },
  { id: 'opgrind', name: 'ラボ・オーバー', note: '推 OP，几乎打遍全曲', rating: 16.9, charts: 1750, goal: 'op', region: 'cn', sources: [{ kind: 'lxns' }], merge: 'single' },
  { id: 'ajhunter', name: 'ラボ・ジャスティス', note: '追 AJ / AJC，国服落雪加私服练习', rating: 17.1, charts: 1500, goal: 'aj', region: 'cn', sources: [{ kind: 'lxns' }, { kind: 'rinnet', lag: 2, coverage: 0.6 }], merge: 'primary_fill' },
  { id: 'top', name: 'ラボ・トップ', note: '高分段，三源合并', rating: 17.3, charts: 2300, goal: 'rating', region: 'cn', sources: [{ kind: 'direct' }, { kind: 'lxns', lag: 3 }, { kind: 'fish', lag: 9, coverage: 0.8 }], merge: 'best' },
  { id: 'rainbow', name: 'ラボ・ニジ', note: '全曲打完，冲虹底', rating: 17.25, charts: 6000, goal: 'aj', region: 'cn', sources: [{ kind: 'lxns' }], merge: 'single' },
  { id: 'jpmain', name: 'ラボ・ニホン', note: '日服玩家，NET 直连', rating: 16.4, charts: 900, goal: 'rating', region: 'jp', sources: [{ kind: 'direct' }], merge: 'single' },
  { id: 'rinnet', name: 'ラボ・リン', note: '只有 RinNET 卡号', rating: 16.7, charts: 1100, goal: 'op', region: 'jp', sources: [{ kind: 'rinnet' }], merge: 'single' },
  { id: 'intl', name: 'LAB INTL', note: '国际服玩家，NET 直连', rating: 15.6, charts: 480, goal: 'casual', region: 'intl', sources: [{ kind: 'direct' }], merge: 'single' },
  { id: 'gaps', name: 'ラボ・ぬけ', note: '成绩缺漏：落雪缺四成，水鱼没有点灯', rating: 15.8, charts: 700, goal: 'op', region: 'cn', sources: [{ kind: 'lxns', coverage: 0.6 }, { kind: 'fish', noLamps: true }], merge: 'primary_fill' },
  { id: 'empty', name: 'ラボ・ゼロ', note: '绑定成功但没有任何成绩', rating: 0, charts: 0, goal: 'casual', region: 'cn', sources: [{ kind: 'lxns' }], merge: 'single' },
  { id: 'unlinked', name: 'ラボ・ミバインド', note: '已注册，还没有绑定数据源', rating: 0, charts: 0, goal: 'casual', region: 'cn', sources: [], merge: 'single' },
];

// ---------- deterministic randomness ----------

export function hash32(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return h >>> 0;
}
const unit = (...parts) => (hash32(parts.join('|')) + 0.5) / 4294967296;
const normal = (...parts) => Math.sqrt(-2 * Math.log(unit(...parts, 'a'))) * Math.cos(2 * Math.PI * unit(...parts, 'b'));

// ---------- definition ----------

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const num = (v, fallback) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Number(v) : fallback);

// Fills defaults and drops anything the lab does not know, so saved files and form input are safe.
export function normalizePlayer(input = {}) {
  const goal = Object.hasOwn(GOALS, input.goal) ? input.goal : 'rating';
  const region = Object.hasOwn(REGIONS, input.region) ? input.region : 'cn';
  const id = String(input.id || '').toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20) || 'p' + hash32(JSON.stringify(input)).toString(36);
  const seed = String(input.seed || id);
  const sources = (Array.isArray(input.sources) ? input.sources : []).filter((s) => Object.hasOwn(SOURCE_KINDS, s?.kind)).slice(0, 6).map((s) => ({
    kind: s.kind,
    lag: clamp(Math.round(num(s.lag, 0)), 0, HISTORY_STEPS),
    coverage: clamp(num(s.coverage, 1), 0, 1),
    noLamps: Boolean(s.noLamps),
    fault: Object.hasOwn(FAULTS, s.fault) ? s.fault : 'none',
  }));
  return {
    id, seed,
    name: String(input.name || id).replace(/[\p{Cc}]/gu, '').slice(0, 24),
    note: String(input.note || '').slice(0, 120),
    rating: clamp(num(input.rating, 15), 0, 17.9),
    charts: clamp(Math.round(num(input.charts, 300)), 0, 6000),
    goal, region, sources,
    merge: Object.hasOwn(MERGES, input.merge) ? input.merge : 'single',
    step: clamp(Math.round(num(input.step, 0)), 0, 200),
    anchor: /^\d{4}-\d{2}-\d{2}$/.test(input.anchor || '') ? input.anchor : '2026-12-20',
  };
}

export const friendCode = (player, kind) => '9' + String(hash32(player.seed + '|fc|' + (kind === 'direct' ? 'net' : 'cn'))).padStart(10, '0') + String(hash32(player.id) % 10000).padStart(4, '0');
export const sourceToken = (player, index) => {
  const kind = player.sources[index].kind;
  if (kind === 'rinnet') return String(hash32(player.id + '|card|' + index)).padStart(10, '0') + String(hash32(player.id + '|aime|' + index)).padStart(10, '0');
  return `lab-${player.id}-${index}`;
};

// ---------- scores ----------

// Points lost against how far the player's skill is above the chart constant.
const LOSS_CURVE = [[-7, 600000], [-5, 260000], [-4, 170000], [-3, 95000], [-2, 45000], [-1.5, 28000], [-1, 15500], [-0.5, 7800], [0, 3600], [0.5, 1900], [1, 1050], [2, 480], [3, 210], [4, 95], [6, 24], [9, 3]];
function lossAt(delta) {
  const pts = LOSS_CURVE;
  if (delta <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (delta <= pts[i][0]) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], t = (delta - x0) / (x1 - x0);
      return Math.exp(Math.log(y0) * (1 - t) + Math.log(y1) * t);
    }
  }
  return pts[pts.length - 1][1];
}

// Turns a target loss into judgements, then into the exact score those judgements give, so every
// generated score is one the chart's note count can produce (GAME_RULES 分数构成与容错).
function judge(loss, notes, polish, key) {
  const units = Math.max(0, Math.round((loss * notes) / 10000));
  const cleanChance = Math.exp(-units / (55 * polish));
  const comboChance = Math.exp(-units / (420 * polish));
  const roll = unit(key, 'lamp');
  let justice = units, attack = 0, miss = 0;
  if (units >= 51 && roll > cleanChance) {
    if (roll > comboChance && units >= 101) {
      miss = Math.max(1, Math.floor((units * (0.35 + 0.4 * unit(key, 'miss'))) / 101));
    }
    attack = Math.max(miss ? 0 : 1, Math.floor(((units - miss * 101) * (0.3 + 0.5 * unit(key, 'atk'))) / 51));
    justice = Math.max(0, units - miss * 101 - attack * 51);
  }
  const over = justice + attack + miss - notes;
  if (over > 0) { justice = Math.max(0, justice - over); }
  const lost = justice + attack * 51 + miss * 101;
  const score = Math.max(0, Math.floor((1010000 * notes - 10000 * lost) / notes));
  const full_combo = lost === 0 ? 'alljusticecritical' : miss ? null : attack ? 'fullcombo' : 'alljustice';
  return { score, full_combo };
}

// Regular charts of a region: [{id, title, level_index, constant, notes, version, songVersion, fresh}]
export function chartList(catalog, region, ctx) {
  const scope = ctx.ratingScope(region, ctx.defaultConstantVersion(region));
  const out = [];
  for (const song of catalog.songs || []) {
    if (song.disabled || song.deleted) continue;
    for (const d of song.difficulties || []) {
      if (d.difficulty > 4 || d.deleted || d.disabled || d.locked || !Number.isFinite(d.level_value) || d.level_value <= 0) continue;
      const chart = { id: Number(song.id), title: song.title, level_index: d.difficulty, level: d.level, constant: d.level_value, notes: Number(d.notes?.total ?? d.notes) || 1000 + d.difficulty * 400, version: song.version, songVersion: song.version, chartVersion: d.version ?? song.version };
      chart.key = chart.id + ':' + chart.level_index;
      chart.fresh = scope.newVersions.includes(ctx.ratingPoolVersion127(chart));
      out.push(chart);
    }
  }
  return { charts: out, scope };
}

function pickCharts(player, charts, skill) {
  const g = GOALS[player.goal];
  const ranked = charts.map((c) => {
    const x = (c.constant - (skill + g.c)) / g.w;
    // Nobody spends credits on charts far above their level; everything else keeps a small chance.
    const reach = c.constant > skill + 2.2 ? 1e-9 : 1e-4;
    const w = (Math.exp(-x * x) + reach) * (g.diff[c.level_index] || 1e-6) * (c.fresh ? g.fresh : 1) * (0.4 + 1.2 * unit(player.seed, c.id, 'liked'));
    return [-Math.log(unit(player.seed, c.key, 'pick')) / w, c];
  }).sort((a, b) => a[0] - b[0]);
  // Rating always counts 20 songs of the current version, and everyone plays some of them.
  const chosen = ranked.slice(0, player.charts), want = Math.min(24, Math.ceil(player.charts * 0.4));
  let missing = want - chosen.filter((x) => x[1].fresh).length;
  for (const extra of ranked.slice(player.charts)) {
    if (missing <= 0) break;
    if (!extra[1].fresh) continue;
    const drop = chosen.findLastIndex((x) => !x[1].fresh);
    chosen.splice(drop, 1); chosen.push(extra); missing--;
  }
  return chosen.map((x) => x[1]);
}

function scoreCharts(player, picked, skill) {
  const g = GOALS[player.goal], out = new Map();
  for (const c of picked) {
    const delta = skill - c.constant + normal(player.seed, c.key, 'form') * g.spread;
    out.set(c.key, { chart: c, loss: lossAt(delta) });
  }
  return out;
}

function withRating(entries, player, ctx, version) {
  const rows = [];
  for (const { chart, loss } of entries.values()) {
    const j = judge(loss, chart.notes, GOALS[player.goal].polish, player.seed + '|' + chart.key);
    rows.push({ ...chart, ...j, played: true, rating: ctx.rating(chart.constant, j.score, version), op: ctx.power(chart.constant, j.score, j.full_combo), maxOp: ctx.chartMaxOp(chart.constant) });
  }
  return rows;
}

const DAY = 86400000;
const dayStart = (anchor) => Date.parse(anchor + 'T00:00:00+08:00');

/**
 * The player's career: `at(step)` gives the best scores and recent plays after that many sessions.
 * Sessions 1..HISTORY_STEPS are in the past at step 0; every later step is one more session.
 */
export function buildCareer(player, catalog, ctx) {
  const { charts, scope } = chartList(catalog, player.region, ctx);
  const guess = Math.max(1, player.rating - 1.9);
  // The past sessions add about 28 new charts, so `charts` is what the player has at step 0.
  const before = Math.max(Math.round(player.charts * 0.55), player.charts - 28);
  const picked = before ? pickCharts({ ...player, charts: before }, charts, guess) : [];
  const ratingOf = (rows) => ctx.profileRating(rows, scope.version, scope.newVersions).value || 0;

  const start = dayStart(player.anchor);

  // Fit the skill so that the B50 at step 0, computed by the product's formula, lands on the target.
  const careerAt = (skill) => careerWith(player, { charts, scope, picked, skill, start, ctx, ratingOf });
  const fit = (rate, goal, rounds) => {
    let lo = 0, hi = 18;
    for (let i = 0; i < rounds; i++) { const mid = (lo + hi) / 2; if (rate(mid) < goal) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  };
  const shown = (career) => career.summary(career.at(0).best).rating;
  if (!picked.length) return careerAt(9);
  // Few charts: the past sessions change the rating a lot, so fit the whole career.
  if (player.charts < 400) return careerAt(fit((skill) => shown(careerAt(skill)), player.rating, 12));
  // Many charts: fit the first scores, then correct once or twice by what the sessions added.
  let target = player.rating, career = null;
  for (let round = 0; round < 3; round++) {
    career = careerAt(fit((skill) => ratingOf(withRating(scoreCharts(player, picked, skill), player, ctx, scope.version)), target, 16));
    const off = player.rating - shown(career);
    if (Math.abs(off) < 0.015) break;
    target += off;
  }
  return career;
}

function careerWith(player, { charts, scope, picked, skill, start, ctx, ratingOf }) {
  const g = GOALS[player.goal];
  const base = scoreCharts(player, picked, skill);
  const pickedKeys = new Set(base.keys());
  const wishlist = pickCharts({ ...player, charts: player.charts + 600, seed: player.seed + '|next' }, charts, skill).filter((c) => !pickedKeys.has(c.key));

  // One session: a dozen plays, some on new charts, most repeats of charts near the player's level.
  const byLevel = [...base.values()].sort((a, b) => Math.abs(a.chart.constant - skill - g.c) - Math.abs(b.chart.constant - skill - g.c));
  function session(n) {
    if (!picked.length) return [];
    const plays = [], size = 8 + Math.floor(unit(player.seed, n, 'size') * 9);
    const begin = start + (n - HISTORY_STEPS) * DAY + (18 + unit(player.seed, n, 'hour') * 3) * 3600000;
    for (let i = 0; i < size; i++) {
      const isNew = unit(player.seed, n, i, 'new') < 0.25 && wishlist.length;
      const chart = isNew ? wishlist[Math.floor(unit(player.seed, n, i, 'which') * wishlist.length)]
        : byLevel[Math.floor(unit(player.seed, n, i, 'which') ** 1.6 * Math.min(byLevel.length, 160))].chart;
      const known = base.get(chart.key);
      const loss = known ? known.loss * (0.55 + 0.95 * unit(player.seed, n, i, 'try')) : lossAt(skill - chart.constant - 0.1 + normal(player.seed, n, i, 'try') * g.spread);
      const j = judge(loss, chart.notes, g.polish, `${player.seed}|${chart.key}|${n}|${i}`);
      plays.push({ chart, ...j, time: Math.round(begin + i * 260000), track: (i % 3) + 1 });
    }
    return plays;
  }

  const lampRank = { fullcombo: 1, alljustice: 2, alljusticecritical: 3 };
  function at(step) {
    const sessions = HISTORY_STEPS + step, best = new Map();
    for (const { chart, loss } of base.values()) {
      const j = judge(loss, chart.notes, g.polish, player.seed + '|' + chart.key);
      best.set(chart.key, { chart, ...j, time: Math.round(start - (HISTORY_STEPS + 1 + unit(player.seed, chart.key, 'day') * 400) * DAY + unit(player.seed, chart.key, 'min') * 14400000) });
    }
    const recents = [];
    for (let n = 1; n <= sessions; n++) {
      for (const p of session(n)) {
        recents.push(p);
        const old = best.get(p.chart.key);
        if (!old) best.set(p.chart.key, { ...p });
        else {
          if (p.score > old.score) { old.score = p.score; old.time = p.time; }
          if ((lampRank[p.full_combo] || 0) > (lampRank[old.full_combo] || 0)) old.full_combo = p.full_combo;
          if (old.score === 1010000) old.full_combo = 'alljusticecritical';
        }
      }
    }
    return { best: [...best.values()], recents: recents.reverse().slice(0, 50) };
  }

  // What the game itself would show for these scores: Rating, OVER POWER, board.
  function summary(best) {
    const rows = [], done = new Map(best.map((b) => [b.chart.key, b]));
    for (const c of charts) {
      const b = done.get(c.key);
      rows.push({ ...c, played: Boolean(b), score: b?.score ?? null, full_combo: b?.full_combo ?? null, rating: b ? ctx.rating(c.constant, b.score, scope.version) : null, op: b ? ctx.power(c.constant, b.score, b.full_combo) : 0, maxOp: ctx.chartMaxOp(c.constant) });
    }
    const rating = Math.floor(ratingOf(rows.filter((r) => r.played)) * 100 + 1e-7) / 100;
    const chosen = ctx.selectPlayerOPCharts(rows), sum = (m, k) => ctx.sumOP([...m.values()].map((r) => r[k]));
    const op = sum(chosen.earned, 'op'), max = sum(chosen.maximum, 'maxOp'), pct = max ? (op / max) * 100 : 0;
    return { rating, op: Math.floor(op * 100) / 100, opPct: Math.floor(pct * 100) / 100, board: ctx.computeEarnedPossessionBoard108(rows, pct, rating, player.region) };
  }
  return { player, skill, charts, scope, at, summary, session };
}

/** What one data source holds: an older session, only part of the charts, or no lamps. */
export function sourceView(career, index) {
  const { player } = career, src = player.sources[index];
  const state = career.at(player.step - src.lag);
  const keep = (b) => src.coverage >= 1 || unit(player.seed, src.kind, b.chart.key, 'cover') < src.coverage;
  const strip = (b) => (src.noLamps ? { ...b, full_combo: null } : b);
  const best = state.best.filter(keep).map(strip), recents = state.recents.map(strip);
  // The game shows the player's own totals, whatever part of the records a prober received.
  const shown = career.summary(state.best);
  const lastPlay = recents[0]?.time ?? dayStart(player.anchor) - 30 * DAY;
  return { player, source: src, best, recents, shown, lastPlay };
}

export function playerLevel(player) {
  const total = player.charts * 6 + 5;
  return { level: 1 + (total % 100), reborn: Math.min(99, Math.floor(total / 100)), playCount: Math.round(player.charts * 2.6) + 12 + player.step * 11 };
}
