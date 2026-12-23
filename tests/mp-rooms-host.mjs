import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import worker from '../worker/index.js';
import { localDB } from '../scripts/local-db.mjs';

const DB = localDB(':memory:');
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
  PASSWORD_PEPPER: 'test-pepper-v192',
  PUBLIC_ORIGIN: 'https://deepchuni.xyz',
  QQ_BOT_APP_ID: '1905976861',
  QQ_BOT_SECRET: 'test-secret-v192',
  BROWSER: {}
};

const postProd = (p, bodyObj) => worker.fetch(new Request('https://deepchuni.xyz' + p, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Origin: 'https://deepchuni.xyz' },
  body: JSON.stringify(bodyObj)
}), env);

// 1. Server API tests: anytime isPublic toggle, kick, transfer, leave-with-nextHostId, host-offline auto-transfer, custom uploaded data-URL avatar
{
  const tinyPngDataUrl = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  const cData = await (await postProd('/api/mp/rooms', {
    nickname: '房主A',
    avatar: tinyPngDataUrl,
    roomName: '权限测试房',
    isPublic: true,
    mode: 'draw',
    pool: 'hot14'
  })).json();
  const code = cData.room.code;
  const host = cData.self;
  assert.equal(cData.room.players[0].avatar, tinyPngDataUrl, 'Uploaded data URL avatar preserved');
  assert.equal(cData.room.isPublic, true);

  // Join players B and C (using leaderboard avatar URL & theme avatar URL)
  const pB = (await (await postProd(`/api/mp/rooms/${code}/join`, { nickname: '玩家B', avatar: '/api/leaderboard/avatar/src_demo_1234' })).json()).self;
  const pC = (await (await postProd(`/api/mp/rooms/${code}/join`, { nickname: '玩家C', avatar: '/theme/uni-character' })).json()).self;

  // Start match -> toggle isPublic=false MID-GAME!
  await postProd(`/api/mp/rooms/${code}/start`, { pid: host.id, ptok: host.token });
  const privRes = await (await postProd(`/api/mp/rooms/${code}/config`, { pid: host.id, ptok: host.token, isPublic: false })).json();
  assert.equal(privRes.room.isPublic, false, 'Host can switch public -> private MID-GAME!');
  const lobbyAfterPriv = await (await worker.fetch(new Request('https://deepchuni.xyz/api/mp/rooms'), env)).json();
  assert.ok(!lobbyAfterPriv.rooms.some(r => r.code === code), 'Switched private room immediately disappears from public lobby');

  // Switch back to public mid-game!
  const pubRes = await (await postProd(`/api/mp/rooms/${code}/config`, { pid: host.id, ptok: host.token, isPublic: true })).json();
  assert.equal(pubRes.room.isPublic, true, 'Host can switch private -> public MID-GAME!');
  const lobbyAfterPub = await (await worker.fetch(new Request('https://deepchuni.xyz/api/mp/rooms'), env)).json();
  assert.ok(lobbyAfterPub.rooms.some(r => r.code === code), 'Switched public room immediately reappears in public lobby');

  // Non-host cannot kick
  const badKick = await postProd(`/api/mp/rooms/${code}/kick`, { pid: pB.id, ptok: pB.token, targetPid: pC.id });
  assert.equal(badKick.status, 403);

  // Host kicks player C -> C removed, polling returns 403 kicked:true, rejoining returns 403!
  const kickRes = await (await postProd(`/api/mp/rooms/${code}/kick`, { pid: host.id, ptok: host.token, targetPid: pC.id })).json();
  assert.equal(kickRes.room.players.length, 2);
  assert.ok(!kickRes.room.players.some(p => p.id === pC.id));
  const cPoll = await worker.fetch(new Request(`https://deepchuni.xyz/api/mp/rooms/${code}?since=0&pid=${pC.id}&ptok=${pC.token}`), env);
  assert.equal(cPoll.status, 403);
  const cPollBody = await cPoll.json();
  assert.equal(cPollBody.kicked, true);
  const cRejoin = await postProd(`/api/mp/rooms/${code}/join`, { nickname: '玩家C', playerId: pC.id, token: pC.token });
  assert.equal(cRejoin.status, 403);

  // Host transfers host to B
  const transRes = await (await postProd(`/api/mp/rooms/${code}/transfer`, { pid: host.id, ptok: host.token, targetPid: pB.id })).json();
  assert.equal(transRes.room.hostId, pB.id, 'Host successfully transferred to B');

  // New player D joins; simulate host B offline for 65 seconds -> polling auto-transfers host randomly to an online player!
  const pD = (await (await postProd(`/api/mp/rooms/${code}/join`, { nickname: '玩家D', avatar: '/theme/penguin-regeneration' })).json()).self;
  const row = await DB.prepare('SELECT spec FROM qq_bot_contexts149 WHERE qq_id=?').bind('mproom189:' + code).first();
  const parsed = JSON.parse(row.spec);
  const bPlayer = parsed.players.find(p => p.id === pB.id);
  bPlayer.lastSeenAt = Date.now() - 65000;
  await DB.prepare('UPDATE qq_bot_contexts149 SET spec=? WHERE qq_id=?').bind(JSON.stringify(parsed), 'mproom189:' + code).run();

  const dPoll = await (await worker.fetch(new Request(`https://deepchuni.xyz/api/mp/rooms/${code}?since=0&pid=${pD.id}&ptok=${pD.token}`), env)).json();
  assert.notEqual(dPoll.room.hostId, pB.id, 'Offline host B (>60s) automatically loses host');
  assert.ok([host.id, pD.id].includes(dPoll.room.hostId), 'Host transferred to an online player');
  assert.ok(dPoll.room.chat.some(m => m.system && m.text.includes('离线时间过长')), 'System chat broadcasts offline auto-transfer');

  // Explicit leave handoff (nextHostId)
  const curHostSelf = dPoll.room.hostId === host.id ? host : pD;
  const targetSuccessorId = dPoll.room.hostId === host.id ? pD.id : host.id;
  const leaveRes = await (await postProd(`/api/mp/rooms/${code}/leave`, { pid: curHostSelf.id, ptok: curHostSelf.token, nextHostId: targetSuccessorId })).json();
  assert.equal(leaveRes.room.hostId, targetSuccessorId, 'Host leave with nextHostId atomically hands off host');
}
console.log('PASS mp-rooms-host: public toggle, kick, host transfer, offline hand-off and leaving with a successor.');
