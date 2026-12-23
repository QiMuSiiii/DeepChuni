// Simulated upstream services for the player lab: LXNS, Diving-Fish and the RinNET bridge, answered
// in each service's own response format from the generated player, plus the payloads a CHUNITHM-NET
// direct sync and a JSON import would send. The site's real sync code does the rest.
// Nothing here ever reaches the network: any other host gets a 503.
import { sourceView, sourceToken, friendCode, playerLevel, hash32, SOURCE_KINDS } from './players.mjs';

const RANKS = [['sssp', 1009000], ['sss', 1007500], ['ssp', 1005000], ['ss', 1000000], ['sp', 990000], ['s', 975000], ['aaa', 950000], ['aa', 925000], ['a', 900000], ['bbb', 800000], ['bb', 700000], ['b', 600000], ['c', 500000], ['d', 0]];
const rankOf = (score) => RANKS.find(([, min]) => score >= min)[0];
const iso = (ms) => new Date(ms).toISOString().replace(/\.\d+Z$/, 'Z');
const CHARACTERS = [0, 480, 500, 10, 60, 1020];
const TROPHY = { id: 1, name: 'NEW COMER', color: 'normal' };

function lxnsScore(ctx, b) {
  return {
    id: b.chart.id, song_name: b.chart.title, level: b.chart.level, level_index: b.chart.level_index, score: b.score,
    rating: ctx.rating(b.chart.constant, b.score, 24500), over_power: ctx.power(b.chart.constant, b.score, b.full_combo),
    clear: b.score >= 800000 ? 'clear' : 'failed', full_combo: b.full_combo, full_chain: null, rank: rankOf(b.score),
    upload_time: iso(b.time + 1800000), play_time: iso(b.time),
  };
}

function lxnsPlayer(view) {
  const { player, shown, lastPlay } = view, lv = playerLevel(player);
  return {
    name: player.name, level: lv.level, rating: shown.rating, rating_possession: shown.board === 'none' ? 'normal' : shown.board,
    friend_code: Number(friendCode(player, 'lxns')), class_emblem: { base: 0, medal: Math.min(5, Math.floor(player.rating / 3.3)) },
    reborn_count: lv.reborn, over_power: shown.op, over_power_progress: shown.opPct,
    currency: 12000, total_currency: 380000, total_play_count: lv.playCount,
    trophy: TROPHY, character: { id: CHARACTERS[hash32(player.id) % CHARACTERS.length], level: 20 + (player.charts % 80) },
    name_plate: { id: 1, name: 'デフォルト' }, map_icon: { id: 1, name: 'デフォルト' }, upload_time: iso(lastPlay + 1800000),
  };
}

// Rating history as LXNS keeps it: one point per session day.
function lxnsTrend(career, view) {
  const out = [], last = view.player.step - view.source.lag;
  for (let step = -10; step <= last; step++) {
    const state = career.at(step);
    out.push({ rating: career.summary(state.best).rating, date: iso(Date.parse(view.player.anchor + 'T00:00:00+08:00') + step * 86400000) });
  }
  return out;
}

const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers } });

function faultResponse(fault, signal) {
  if (fault === 'unauthorized') return json({ success: false, code: 401, message: 'unauthorized' }, 401);
  if (fault === 'forbidden') return json({ success: false, code: 403, message: 'forbidden' }, 403);
  if (fault === 'limit') return json({ success: false, code: 429, message: 'too many requests' }, 429, { 'Retry-After': '1' });
  if (fault === 'down') return json({ success: false, code: 503, message: 'service unavailable' }, 503);
  if (fault === 'malformed') return new Response('<!doctype html><title>502 Bad Gateway</title>', { status: 200, headers: { 'Content-Type': 'text/html' } });
  if (fault === 'timeout') return new Promise((_, reject) => {
    const stop = () => reject(signal?.reason || new DOMException('timed out', 'TimeoutError'));
    if (signal?.aborted) stop(); else if (signal) signal.addEventListener('abort', stop, { once: true }); else setTimeout(stop, 15000);
  });
  return null;
}

/**
 * players(): current definitions; careerOf(player): generated career; ctx: product formulas.
 * Returns the replacement for globalThis.fetch inside a lab site process.
 */
export function createUpstream({ players, careerOf, ctx, log = () => {} }) {
  const locate = (token) => {
    for (const player of players()) for (let i = 0; i < player.sources.length; i++) if (sourceToken(player, i) === token) return { player, index: i };
    return null;
  };
  const load = (hit) => { const career = careerOf(hit.player, hit.index); return { career, view: sourceView(career, hit.index) }; };

  async function lxns(url, init) {
    const headers = new Headers(init.headers), token = headers.get('X-User-Token') || String(headers.get('Authorization') || '').replace(/^Bearer /, '');
    const hit = locate(token), path = url.pathname.replace('/api/v0/', '');
    if (!hit) return faultResponse('unauthorized');
    const fault = hit.player.sources[hit.index].fault, optional = /\/(bests|recents)$/.test(path);
    if (fault === 'optional' ? optional : fault !== 'none') return faultResponse(fault === 'optional' ? 'down' : fault, init.signal);
    const { career, view } = load(hit), ok = (data) => json({ success: true, code: 200, data });
    if (path === 'user/chunithm/player') return ok(lxnsPlayer(view));
    if (path.endsWith('/scores')) return ok(view.best.map((b) => lxnsScore(ctx, b)));
    if (path.endsWith('/recents')) return ok(view.recents.map((b) => lxnsScore(ctx, b)));
    if (path.endsWith('/bests')) {
      const rows = view.best.map((b) => ({ ...lxnsScore(ctx, b), chart: b.chart })).sort((a, b) => b.rating - a.rating || b.score - a.score);
      const strip = ({ chart, ...r }) => r;
      const fresh = rows.filter((r) => r.chart.fresh).slice(0, 20).map(strip), old = rows.filter((r) => !r.chart.fresh);
      return ok({ bests: old.slice(0, 30).map(strip), selections: old.slice(30, 40).map(strip), new_bests: fresh });
    }
    if (path.endsWith('/score/history')) {
      const id = Number(url.searchParams.get('song_id')), level = Number(url.searchParams.get('level_index'));
      return ok(view.recents.filter((b) => b.chart.id === id && b.chart.level_index === level).map((b) => lxnsScore(ctx, b)));
    }
    if (path.endsWith('/trend')) return ok(lxnsTrend(career, view));
    if (path.endsWith('/heatmap')) {
      const days = {};
      for (const b of view.recents) { const d = iso(b.time + 28800000).slice(0, 10); days[d] = (days[d] || 0) + 1; }
      return ok(days);
    }
    if (path.endsWith('/characters')) return ok(CHARACTERS.map((id, i) => ({ id, name: '', level: 10 + i * 7 })));
    return json({ success: false, code: 404, message: 'not simulated: ' + path }, 404);
  }

  async function fish(url, init) {
    const headers = new Headers(init.headers), hit = locate(headers.get('Import-Token') || String(headers.get('Authorization') || '').replace(/^Bearer /, ''));
    if (!hit) return faultResponse('unauthorized');
    const fault = hit.player.sources[hit.index].fault;
    if (!['none', 'optional'].includes(fault)) return faultResponse(fault, init.signal);
    const { view } = load(hit);
    const best = view.best.map((b) => ({ mid: b.chart.id, title: b.chart.title, level_index: b.chart.level_index, level: b.chart.level, ds: b.chart.constant, score: b.score, fc: b.full_combo === 'alljusticecritical' ? 'alljustice' : b.full_combo || '', ra: ctx.rating(b.chart.constant, b.score, 24500) }));
    return json({ username: 'lab_' + hit.player.id, nickname: hit.player.name, rating: view.shown.rating, records: { best, r10: [] } });
  }

  async function rinnet(url, init) {
    const card = JSON.parse(String(init.body || '{}')).accessCode, hit = locate(card);
    if (!hit) return json({ ok: false, error: 'RinNET 未找到该 20 位卡号' }, 404);
    const fault = hit.player.sources[hit.index].fault;
    if (!['none', 'optional'].includes(fault)) return faultResponse(fault, init.signal);
    return json(rinnetPayload(load(hit).view));
  }

  return async function labFetch(input, init = {}) {
    const url = new URL(typeof input === 'string' ? input : input.url ?? input);
    const started = Date.now();
    let response;
    if (url.hostname === 'maimai.lxns.net' && url.pathname.startsWith('/api/v0/user/chunithm/')) response = await lxns(url, init);
    else if (url.hostname === 'www.diving-fish.com' && url.pathname === '/api/chunithmprober/player/records') response = await fish(url, init);
    else if (url.hostname === 'rinnet.lab.invalid') response = await rinnet(url, init);
    else response = json({ error: 'offline in the player lab' }, 503);
    log({ host: url.hostname, path: url.pathname, status: response.status, ms: Date.now() - started });
    return response;
  };
}

// The RinNET bridge answer: raw SDHD tables, before any normalisation.
function rinnetPayload(view) {
  const { player, shown } = view, lv = playerLevel(player), detail = (b) => ({
    musicId: b.chart.id, level: b.chart.level_index, playCount: 1 + (hash32(player.seed + b.chart.key) % 9), scoreMax: b.score,
    isFullCombo: b.full_combo ? 'true' : 'false', isAllJustice: ['alljustice', 'alljusticecritical'].includes(b.full_combo) ? 'true' : 'false',
    isSuccess: b.score >= 800000 ? '1' : '0', fullChain: '0',
  });
  return {
    ok: true, userId: String(hash32(player.id + '|rin') % 90000000 + 10000000),
    userData: { userName: player.name, playerRating: String(Math.round(shown.rating * 100)), overPowerPoint: String(Math.round(shown.op * 100)), overPowerRate: String(Math.round(shown.opPct * 100)), level: String(lv.level), reincarnationNum: String(lv.reborn), characterId: '480', charaIllustId: '480', trophyId: '1', playCount: String(lv.playCount) },
    scores: view.best.map(detail),
    characters: CHARACTERS.map((id, i) => ({ id, level: 10 + i * 7, playCount: 5, assignIllust: id })),
    trophyIds: [1],
    recents: view.recents.map((b) => ({ musicId: b.chart.id, difficultId: b.chart.level_index, score: b.score, isFullCombo: b.full_combo ? 'true' : 'false', isAllJustice: ['alljustice', 'alljusticecritical'].includes(b.full_combo) ? 'true' : 'false' })),
  };
}

const LAMP_ICON = { fullcombo: 'fullcombo', alljustice: 'alljustice', alljusticecritical: 'alljusticecritical' };

// What the CHUNITHM-NET bookmarklet pushes to /api/direct-sync/push: the profile page as HTML
// (the site parses Rating, board and OVER POWER from it) and the score lists.
export function directPayload(view) {
  const { player, shown, lastPlay } = view, lv = playerLevel(player), region = player.region;
  const when = (ms) => new Date(ms + (region === 'cn' ? 8 : 9) * 3600000).toISOString().slice(0, 16).replace('T', ' ').replaceAll('-', '/');
  const home = `<div class="box_playerprofile" style="background-image:url(/mobile/images/profile_${shown.board === 'none' ? 'normal' : shown.board}.png)">
<div class="player_name_in">${player.name}</div><div class="player_lv">${lv.level}</div><div class="player_reborn">${lv.reborn}</div>
<div class="player_rating_num_block">${shown.rating.toFixed(2)}</div>
<div class="player_overpower_text">${shown.op.toFixed(2)} (${shown.opPct.toFixed(2)}%)</div>
<div class="player_lastplaydate_text">${when(lastPlay)}</div></div>`;
  const kinds = ['basic', 'advanced', 'expert', 'master', 'ultima', 'worldsEnd', 'characters', 'trophies', 'playlog'];
  return {
    region, mode: 'bookmarklet', html: { home },
    player: { friend_code: friendCode(player, 'direct'), character: { id: 480, level: 30 } },
    scores: view.best.map((b) => ({ id: b.chart.id, title: b.chart.title, level_index: b.chart.level_index, score: b.score, full_combo: LAMP_ICON[b.full_combo] || null, clear: b.score >= 800000 ? 'clear' : 'failed' })),
    recents: view.recents.map((b) => ({ id: b.chart.id, title: b.chart.title, level_index: b.chart.level_index, score: b.score, full_combo: LAMP_ICON[b.full_combo] || null, play_time: when(b.time), track: b.track })),
    characters: CHARACTERS.map((id, i) => ({ id, level: 10 + i * 7 })),
    trophies: [TROPHY],
    pages: kinds.map((kind) => ({ kind, status: 200, rows: 1, read: 1 })),
  };
}

// The body the file import dialog posts to /api/import/file after reading a score JSON.
export function importPayload(view) {
  const { player } = view;
  return {
    format: 'json', region: player.region === 'cn' ? 'cn' : 'jp', name: player.name,
    player: { name: player.name, rating: view.shown.rating },
    scores: view.best.map((b) => ({ id: b.chart.id, level_index: b.chart.level_index, score: b.score, full_combo: b.full_combo, full_chain: null })),
  };
}

// A score file for trying the import dialog by hand (standard userMusicDetailList layout).
export function scoreFile(view) {
  const p = rinnetPayload(view);
  return { userData: p.userData, userMusicDetailList: p.scores, userCharacterList: p.characters.map((c) => ({ characterId: c.id, level: c.level })) };
}

export const connectBody = (player, index) => {
  const kind = player.sources[index].kind, token = sourceToken(player, index);
  if (kind === 'lxns') return { mode: 'personal', token };
  if (kind === 'fish') return { mode: 'fish', token };
  if (kind === 'rinnet') return { mode: 'private_card', privateServer: 'rinnet', token };
  throw new Error('no connect request for ' + SOURCE_KINDS[kind]?.label);
};
