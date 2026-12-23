#!/usr/bin/env node
// One side of the player lab: runs a built Worker with its own database and the simulated upstream.
// Started by lab.mjs, never by hand:  node site.mjs <app.mjs> <source root> <db file> <world dir> [formula root]
import http from 'node:http';
import { readFileSync, statSync, existsSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { loadDomainVm } from '../../scripts/dx-cli.mjs';
import { createDxR2Bucket } from '../../scripts/dx-runtime.mjs';
import { GENERATOR, buildCareer, normalizePlayer, sourceRegion, sourceView } from './players.mjs';
import { createUpstream, connectBody, directPayload, importPayload, scoreFile } from './upstream.mjs';

const [appFile, root, dbFile, worldDir, formulaRoot] = process.argv.slice(2);
const { localDB } = await import(pathToFileURL(path.join(root, 'scripts/local-db.mjs')).href);
const { jacketAssets90 } = await import(pathToFileURL(path.join(root, 'scripts/jacket-assets90.mjs')).href);
const db = localDB(dbFile);
const env = {
  DB: db,
  DATA_KEY: createHash('sha256').update('deepchuni-player-lab').digest('hex'),
  LXNS_CATALOG_VERSION: '24000',
  ASSETS: jacketAssets90(pathToFileURL(path.join(root, 'src/assets/jackets90') + path.sep)),
  SOCIAL_IMAGES: createDxR2Bucket(dbFile.replace(/\.sqlite$/, '-r2')),
  RINNET_BRIDGE_URL: 'https://rinnet.lab.invalid/read',
  RINNET_BRIDGE_SECRET: 'player-lab',
};

// ---------- simulated world ----------

// Both sides use the baseline's formulas to generate scores, so a change to them in the candidate
// shows as a difference on the page and not as a different player.
const ctx = await loadDomainVm(formulaRoot);
const readJSON = (file, fallback) => { try { return JSON.parse(readFileSync(file, 'utf8')); } catch { return fallback; } };
let playersMemo = { at: -1, list: [] };
function players() {
  const file = path.join(worldDir, 'players.json');
  const at = existsSync(file) ? statSync(file).mtimeMs : 0;
  if (at !== playersMemo.at) playersMemo = { at, list: readJSON(file, []).map(normalizePlayer) };
  return playersMemo.list;
}
const catalogs = {}, careers = new Map();
function careerOf(owner, index = 0) {
  const player = { ...owner, region: sourceRegion(owner, index) };
  // Everything except the step and the faults shapes the career.
  const key = JSON.stringify([player.seed, player.rating, player.charts, player.goal, player.region, player.anchor]);
  if (!careers.has(key)) {
    catalogs[player.region] ??= readJSON(path.join(worldDir, `catalog-${player.region}.json`), null);
    if (!catalogs[player.region]) throw new Error('曲库尚未准备：' + player.region);
    if (careers.size >= 4) careers.delete(careers.keys().next().value);
    careers.set(key, buildCareer(player, catalogs[player.region], ctx));
  }
  return { ...careers.get(key), player: owner };
}
const upstreamLog = [];
globalThis.fetch = createUpstream({ players, careerOf, ctx, log: (e) => { upstreamLog.unshift({ at: Date.now(), ...e }); upstreamLog.length = Math.min(upstreamLog.length, 60); } });

const worker = (await import(pathToFileURL(appFile).href)).default;
const runCtx = { waitUntil: (p) => { Promise.resolve(p).catch(() => {}); }, passThroughOnException() {} };

// ---------- account set-up through the site's own API ----------

const PASSWORD = 'player-lab-password';
const origin = 'https://lab.invalid';
let ip = 0;
async function call(method, pathname, body, cookie = '') {
  // Each request comes from its own address, so seeding several players never meets the login limiter.
  const headers = { 'CF-Connecting-IP': `198.18.${(ip >> 8) & 255}.${ip++ & 255}`, Origin: origin, ...(cookie ? { Cookie: cookie } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) };
  const res = await worker.fetch(new Request(origin + pathname, { method, headers, ...(body ? { body: JSON.stringify(body) } : {}) }), { ...env, PUBLIC_ORIGIN: origin }, runCtx);
  const text = await res.text();
  let data = null; try { data = JSON.parse(text); } catch {}
  return { status: res.status, data, cookie: (res.headers.getSetCookie?.() || []).map((c) => c.split(';')[0]).join('; ') };
}
const must = (r, what) => { if (r.status >= 400) throw new Error(`${what}失败（${r.status}）：${r.data?.error || r.data?.message || ''}`); return r; };

async function findPlayer(id) { const p = players().find((x) => x.id === id); if (!p) throw new Error('没有这个模拟玩家：' + id); return p; }
const username = (player) => ('lab_' + player.id).slice(0, 24);
async function login(player) { return call('POST', '/api/auth/login', { username: username(player), password: PASSWORD }); }

async function resetPlayer(id) {
  await db.prepare('DELETE FROM users WHERE username=?').bind(('lab_' + id).slice(0, 24)).run();
}

// Creates the account and connects every source the way the site's dialogs do.
async function setupPlayer(player, crowd = false) {
  await resetPlayer(player.id);
  const { cookie } = must(await call('POST', '/api/auth/register', { username: username(player), password: PASSWORD, displayName: player.name }), '注册');
  const notes = [], ids = [];
  for (let i = 0; i < player.sources.length; i++) {
    const src = player.sources[i], healthy = { ...player, sources: player.sources.map((s) => ({ ...s, fault: 'none' })) };
    // A faulty source was connected while it still worked; the fault shows at the next sync.
    const saved = playersMemo.list;
    playersMemo.list = saved.map((p) => (p.id === player.id ? healthy : p));
    try {
      let r;
      if (src.kind === 'direct') r = await call('POST', '/api/direct-sync/push', directPayload(sourceView(careerOf(healthy, i), i)), cookie);
      else if (src.kind === 'json') r = await call('POST', '/api/import/file', importPayload(sourceView(careerOf(healthy, i), i)), cookie);
      else r = await call('POST', '/api/sources', connectBody(player, i), cookie);
      if (r.status >= 400) notes.push(`${src.kind}：${r.data?.error || r.status}`);
      else ids.push(r.data?.sourceId || r.data?.source?.id || null);
    } finally { playersMemo.list = saved; }
  }
  if (ids[0]) await call('POST', '/api/account/active-source', { sourceId: ids[0] }, cookie);
  if (!crowd) await call('PUT', '/api/account/preferences', preferencesOf(player, ids[0]), cookie);
  return { notes, sources: ids };
}
function preferencesOf(player, viewSource) {
  return { ...(viewSource ? { viewSource } : {}), libraryRegion: player.region, constantVersion: ctx.defaultConstantVersion(player.region), mergeStrategy: player.merge, pureCnOnly: false, updatedAt: Date.now() };
}

// Same definition → the account is kept, so what the user did with it survives reloads and rebuilds.
const setupKey = (p) => createHash('sha256').update(JSON.stringify([GENERATOR, p.seed, p.name, p.rating, p.charts, p.goal, p.region, p.anchor, p.merge, p.sources.map((s) => ({ ...s, fault: '' }))])).digest('hex').slice(0, 16);
await db.prepare('CREATE TABLE IF NOT EXISTS lab_players(id TEXT PRIMARY KEY, setup TEXT)').run();
const busy = new Map();
async function ensurePlayer(id, { reset = false } = {}) {
  while (busy.has(id)) await busy.get(id).catch(() => {});
  const task = (async () => {
    const player = await findPlayer(id), key = setupKey(player);
    const row = await db.prepare('SELECT setup FROM lab_players WHERE id=?').bind(id).first();
    let notes = [], created = false;
    let session = !reset && row?.setup === key ? await login(player) : null;
    if (!session || session.status !== 200) {
      ({ notes } = await setupPlayer(player));
      await db.prepare('INSERT INTO lab_players(id,setup) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET setup=excluded.setup').bind(id, key).run();
      session = must(await login(player), '登录');
      created = true;
    }
    return { cookie: session.cookie, notes, created, player };
  })();
  busy.set(id, task);
  try { return await task; } finally { busy.delete(id); }
}

// A CHUNITHM-NET push or a re-import is started on the player's side, not by the site's sync button.
async function pushSource(id, index) {
  const { cookie, player } = await ensurePlayer(id), src = player.sources[index];
  if (!src) throw new Error('没有这个数据源');
  if (src.fault !== 'none') throw new Error('该数据源处于故障状态，书签脚本不会推送');
  const view = sourceView(careerOf(player, index), index);
  if (src.kind === 'direct') return must(await call('POST', '/api/direct-sync/push', directPayload(view), cookie), '直连推送').data;
  if (src.kind === 'json') return must(await call('POST', '/api/import/file', importPayload(view), cookie), '文件导入').data;
  throw new Error('该数据源请在页面里点「同步」');
}

// Other accounts, so leaderboards and group statistics have content.
async function addCrowd(count) {
  const goals = ['casual', 'rating', 'op', 'aj'], list = [];
  for (let i = 0; i < count; i++) list.push(normalizePlayer({ id: 'crowd' + i, name: 'ラボ' + String(i + 1).padStart(2, '0'), rating: 14 + ((i * 7) % 36) / 10, charts: 250 + ((i * 137) % 1400), goal: goals[i % 4], region: 'cn', sources: [{ kind: i % 3 ? 'lxns' : 'fish' }] }));
  const saved = playersMemo.list;
  players();
  playersMemo.list = [...playersMemo.list, ...list];
  let done = 0;
  try {
    for (const p of list) {
      const row = await db.prepare('SELECT 1 FROM users WHERE username=?').bind(username(p)).first();
      if (!row) { await setupPlayer(p, true); done++; }
    }
  } finally { playersMemo = { at: -1, list: saved }; }
  await db.prepare('DELETE FROM leaderboard_snapshots108').run().catch(() => {});
  await db.prepare('DELETE FROM read_cache99').run().catch(() => {});
  return { added: done, total: count };
}

const LAB = {
  'POST /ensure': async (q) => { const r = await ensurePlayer(q.id, { reset: Boolean(q.reset) }); return { cookie: r.cookie, notes: r.notes, created: r.created }; },
  'POST /push': (q) => pushSource(q.id, Number(q.index)),
  'POST /crowd': (q) => addCrowd(Math.min(60, Math.max(1, Number(q.count) || 30))),
  'GET /upstream': async () => upstreamLog,
  'GET /score-file': async (q) => { const p = await findPlayer(q.id); return scoreFile(sourceView(careerOf(p, Number(q.index) || 0), Number(q.index) || 0)); },
  'GET /facts': async (q) => {
    const p = await findPlayer(q.id);
    return { player: p, sources: p.sources.map((s, i) => { const v = sourceView(careerOf(p, i), i); return { kind: s.kind, records: v.best.length, recents: v.recents.length, shown: v.shown }; }) };
  },
};

// ---------- http ----------

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://lab'), chunks = [];
    for await (const c of req) chunks.push(c);
    const raw = Buffer.concat(chunks);
    if (url.pathname.startsWith('/__site/')) {
      const handler = LAB[`${req.method} ${url.pathname.slice(7)}`];
      const input = raw.length ? JSON.parse(raw) : Object.fromEntries(url.searchParams);
      const out = handler ? await handler(input) : null;
      res.writeHead(handler ? 200 : 404, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify(out ?? null));
    }
    // The worker sees an https request, as in production; lab.mjs maps the scheme back.
    const host = req.headers['x-lab-host'] || req.headers.host, publicOrigin = 'https://' + host;
    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) if (v !== undefined && !k.startsWith('x-lab-') && k !== 'connection') headers.set(k, Array.isArray(v) ? v.join(', ') : v);
    for (const k of ['origin', 'referer']) if (headers.has(k)) headers.set(k, headers.get(k).replace(/^http:/, 'https:'));
    headers.set('host', host);
    headers.set('CF-Connecting-IP', '192.0.2.1');
    const init = { method: req.method, headers };
    if (raw.length) init.body = raw;
    const response = await worker.fetch(new Request(publicOrigin + req.url, init), { ...env, PUBLIC_ORIGIN: publicOrigin }, runCtx);
    const out = {};
    response.headers.forEach((v, k) => { if (k !== 'set-cookie') out[k] = v; });
    const cookies = response.headers.getSetCookie?.() || [];
    if (cookies.length) out['set-cookie'] = cookies;
    res.writeHead(response.status, out);
    res.end(req.method === 'HEAD' ? undefined : Buffer.from(await response.arrayBuffer()));
  } catch (e) {
    res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: e?.message || String(e) }));
  }
});
server.listen(0, '127.0.0.1', () => process.stdout.write(JSON.stringify({ port: server.address().port }) + '\n'));
// stdin is a lifeline: the process ends when lab.mjs goes away.
process.stdin.on('end', () => process.exit(0)).resume();
