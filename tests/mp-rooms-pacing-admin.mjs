import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import worker from '../worker/index.js';
import { adminConsole } from '../deploy/cloudflare/admin-console.mjs';
import { localDB } from '../scripts/local-db.mjs';

const DB = localDB(':memory:');
for (const mig of ['0001_admin_audit.sql', '0004_admin87.sql', '0010_v107_admin.sql']) {
  const fp = path.resolve('drizzle/d1-applied', mig);
  if (fs.existsSync(fp)) {
    const sqls = fs.readFileSync(fp, 'utf8').split(';').map(s => s.trim()).filter(Boolean);
    for (const s of sqls) {
      try { await DB.prepare(s).run(); } catch {}
    }
  }
}

const pubDir = path.resolve('deploy/cloudflare/public');
const ASSETS = {
  async fetch(req) {
    const u = new URL(req.url);
    const fp = path.join(pubDir, decodeURIComponent(u.pathname));
    if (fs.existsSync(fp) && fs.statSync(fp).isFile()) {
      const ext = path.extname(fp).toLowerCase();
      const ct = ext === '.webp' ? 'image/webp' : ext === '.png' ? 'image/png' : ext === '.css' ? 'text/css' : ext === '.js' ? 'application/javascript' : ext === '.json' ? 'application/json' : 'application/octet-stream';
      return new Response(fs.readFileSync(fp), { status: 200, headers: { 'content-type': ct } });
    }
    return new Response('Not Found', { status: 404 });
  }
};

const env = {
  DB,
  ASSETS,
  DATA_KEY: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
  PASSWORD_PEPPER: 'test-pepper-v194',
  ADMIN_TOKEN: 'admin-token-v194-secret',
  PUBLIC_ORIGIN: 'https://deepchuni.xyz',
  QQ_BOT_APP_ID: '1905976861',
  QQ_BOT_SECRET: 'test-secret-v194',
  BROWSER: {}
};

// Build a tall synthetic authentic-shaped 4-column chart sheet PNG using Chromium canvas later, or a valid SVG-backed image route in Playwright!
const postProd = (p, bodyObj) => worker.fetch(new Request('https://deepchuni.xyz' + p, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Origin: 'https://deepchuni.xyz' },
  body: JSON.stringify(bodyObj)
}), env);

// ============================================================================
// 1. Multiplayer Host Pacing & Rounds API + Advance Clue + 乐曲分类 Clue Text
// ============================================================================
console.log('1) Testing Multiplayer Host Pacing, Rounds, Advance Clue & 乐曲分类...');
const roomChartleRes = await (await postProd('/api/mp/rooms', {
  nickname: '节奏房主',
  roomName: '极速看谱房',
  mode: 'chartle_race',
  pool: 'hot14',
  rounds: 4,
  turnSec: 45,
  clueSec: 6,
  sprintSec: 8,
  revealSec: 5,
  isPublic: true
})).json();
const code1 = roomChartleRes.room.code;
const host1 = roomChartleRes.self;
assert.equal(roomChartleRes.room.rounds, 4);
assert.equal(roomChartleRes.room.clueSec, 6);
assert.equal(roomChartleRes.room.sprintSec, 8);
assert.equal(roomChartleRes.room.revealSec, 5);
assert.equal(roomChartleRes.room.turnSec, 45);

const p2 = (await (await postProd(`/api/mp/rooms/${code1}/join`, { nickname: '谱面达人B' })).json()).self;
const start1 = await (await postProd(`/api/mp/rooms/${code1}/start`, { pid: host1.id, ptok: host1.token })).json();
assert.equal(start1.room.status, 'playing');
const stageDur = start1.room.round.stageEndsAt - start1.room.round.startedAt;
assert.ok(stageDur >= 5500 && stageDur <= 6500, `Expected custom 6s clue interval, got ${stageDur}ms`);

// Host advances clue early -> stage 2 must contain 乐曲分类 and NOT 曲风
const advRes = await (await postProd(`/api/mp/rooms/${code1}/next`, { pid: host1.id, ptok: host1.token, action: 'advance_clue' })).json();
assert.equal(advRes.room.round.stage, 2, 'advance_clue immediately moves to stage 2');
const cluesText = (advRes.room.round.clues || []).join(' | ');
assert.ok(cluesText.includes('乐曲分类'), 'Stage 2 clue must use 乐曲分类: ' + cluesText);
assert.ok(!cluesText.includes('曲风'), 'Stage 2 clue must NOT use 曲风: ' + cluesText);

// Non-host cannot adjust pacing mid-match
const nonHostCfg = await postProd(`/api/mp/rooms/${code1}/config`, { pid: p2.id, ptok: p2.token, rounds: 8, clueSec: 10 });
assert.equal(nonHostCfg.status, 403);

// Host CAN adjust rounds & clueSec/sprintSec/revealSec mid-match!
const midCfg = await (await postProd(`/api/mp/rooms/${code1}/config`, {
  pid: host1.id, ptok: host1.token, rounds: 9, clueSec: 15, sprintSec: 11, revealSec: 4
})).json();
assert.equal(midCfg.room.rounds, 9, 'Mid-match rounds updated to 9');
assert.equal(midCfg.room.clueSec, 15, 'Mid-match clueSec updated to 15');
assert.equal(midCfg.room.sprintSec, 11);
assert.equal(midCfg.room.revealSec, 4);
assert.ok(midCfg.room.chat.some(m => String(m.text || '').includes('房主调整了房间节奏')), 'Mid-match pace change announced in chat');

// Cannot change mode/pool mid-match (still 409)
const badMidMode = await postProd(`/api/mp/rooms/${code1}/config`, { pid: host1.id, ptok: host1.token, mode: 'draw' });
assert.equal(badMidMode.status, 409);

// Cannot shrink rounds below current round
const badRounds = await postProd(`/api/mp/rooms/${code1}/config`, { pid: host1.id, ptok: host1.token, rounds: 0 });
assert.equal(badRounds.status, 400);

// Create a PRIVATE playing draw room & a PUBLIC lobby room for Admin Live Rooms test
const roomPrivRes = await (await postProd('/api/mp/rooms', {
  nickname: '私密画手',
  roomName: '好友私密画猜',
  mode: 'draw',
  pool: 'orig',
  rounds: 6,
  turnSec: 60,
  clueSec: 8,
  isPublic: false
})).json();
const code2 = roomPrivRes.room.code;
const host2 = roomPrivRes.self;
await postProd(`/api/mp/rooms/${code2}/join`, { nickname: '围观好友1' });
await postProd(`/api/mp/rooms/${code2}/join`, { nickname: '围观好友2' });
const start2 = await (await postProd(`/api/mp/rooms/${code2}/start`, { pid: host2.id, ptok: host2.token })).json();
const pickId = start2.room.round.candidates[0].id;
await postProd(`/api/mp/rooms/${code2}/pick`, { pid: host2.id, ptok: host2.token, songId: pickId });
// Host triggers advance_clue on draw mode -> must use 乐曲分类!
const drawAdv = await (await postProd(`/api/mp/rooms/${code2}/next`, { pid: host2.id, ptok: host2.token, action: 'advance_clue' })).json();
assert.ok((drawAdv.room.round.hints || []).some(h => h.includes('乐曲分类') && !h.includes('曲风')), 'Draw hint must use 乐曲分类: ' + JSON.stringify(drawAdv.room.round.hints));

const roomLobbyRes = await (await postProd('/api/mp/rooms', {
  nickname: '大厅房主',
  roomName: '休闲开字母房',
  mode: 'letters_race',
  pool: 'cn',
  rounds: 5,
  turnSec: 90,
  clueSec: 20,
  isPublic: true
})).json();
const code3 = roomLobbyRes.room.code;

// ============================================================================
// 2. Admin Real-Time Rooms API Verification (Public + Private + Players + Progress)
// ============================================================================
console.log('2) Testing Admin Console Live Rooms API...');
const adminHeaders = { Authorization: 'Bearer ' + env.ADMIN_TOKEN };
const ovRes = await (await adminConsole(new Request('https://deepchuni.xyz/api/admin/console/overview', { headers: adminHeaders }), env)).json();
assert.equal(ovRes.stats.mp_rooms_total, 3, 'Overview total active rooms = 3');
assert.equal(ovRes.stats.mp_rooms_public, 2, 'Overview public rooms = 2');
assert.equal(ovRes.stats.mp_rooms_private, 1, 'Overview private rooms = 1');
assert.equal(ovRes.stats.mp_rooms_playing, 2, 'Overview playing rooms = 2');
assert.equal(ovRes.stats.mp_rooms_lobby, 1, 'Overview lobby rooms = 1');
assert.equal(ovRes.stats.mp_players_total, 6, 'Overview total players across 3 rooms = 6');
assert.equal(ovRes.mpRooms.summary.totalRooms, 3);

const liveRes = await (await adminConsole(new Request('https://deepchuni.xyz/api/admin/console/mp-rooms', { headers: adminHeaders }), env)).json();
assert.equal(liveRes.rooms.length, 3);
const privRoom = liveRes.rooms.find(r => r.code === code2);
assert.ok(privRoom, 'Private room visible in /admin live monitor');
assert.equal(privRoom.isPublic, false);
assert.equal(privRoom.playerCount, 3);
assert.equal(privRoom.statusLabel, '作画抢答');
assert.ok(privRoom.progressText.includes('第 1/6 轮'), 'Private room progressText: ' + privRoom.progressText);
// Security: NEVER leak player tokens or hidden song answers!
const liveJson = JSON.stringify(liveRes);
assert.ok(!liveJson.includes(host1.token) && !liveJson.includes(host2.token), 'Player tokens must NOT leak in admin mp-rooms');
assert.ok(!liveJson.includes('"answer"'), 'Hidden song answers must NOT leak in admin mp-rooms');
console.log('PASS mp-rooms-pacing-admin: only the host changes pace and rounds; the admin room list leaks no token or answer.');
