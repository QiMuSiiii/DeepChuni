import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';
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

// 2. Real Chrome Playwright Verification (Desktop 1440px + Mobile 360px + Avatar Upload + Avatar Library + Host Leave Modal + Public Checkbox Toggle)
const server = http.createServer(async (req, res) => {
  try {
    const url = 'http://127.0.0.1:' + server.address().port + req.url;
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = chunks.length ? Buffer.concat(chunks) : undefined;
    const wReq = new Request(url, { method: req.method, headers: req.headers, ...(body && !['GET', 'HEAD'].includes(req.method) ? { body } : {}) });
    const wRes = await worker.fetch(wReq, { ...env, PUBLIC_ORIGIN: 'http://127.0.0.1:' + server.address().port });
    res.writeHead(wRes.status, Object.fromEntries(wRes.headers.entries()));
    res.end(Buffer.from(await wRes.arrayBuffer()));
  } catch (err) {
    res.writeHead(500);
    res.end(String(err));
  }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const baseUrl = 'http://127.0.0.1:' + server.address().port;
const outDir = '.work/test-artifacts/v192-verify';
fs.mkdirSync(outDir, { recursive: true });

// Create a small valid PNG buffer for upload testing
const samplePngPath = path.join(outDir, 'sample-avatar.png');
fs.writeFileSync(samplePngPath, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAYAAADED76LAAAAFUlEQVQYV2P8z8DwHwYGBgYGRjIAAK0BAQHx107JAAAAAElFTkSuQmCC', 'base64'));

const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const hostPage = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  hostPage.on('pageerror', e => errors.push(String(e)));

  await hostPage.goto(baseUrl + '/', { waitUntil: 'networkidle' });
  await hostPage.click('nav.tabs .tab[data-tab="games"]');
  await hostPage.waitForSelector('.gms-btn189[data-games-submode="mp"]');
  await hostPage.click('.gms-btn189[data-games-submode="mp"]');
  await hostPage.waitForSelector('#mp189CreateBtn');

  // Verify Room Name placeholder removed, Public checkbox default checked
  assert.equal(await hostPage.locator('#mp189RoomNameInput').getAttribute('placeholder'), null, 'Room name input has NO placeholder');
  assert.equal(await hostPage.locator('#mp189PublicChk').isChecked(), true, 'Public room checkbox checked by default');

  // Verify REAL authenticated user with anonymous leaderboard avatarId='character-11300' resolves to exact full character name '七海 あおい／夢の合わさる場所で' (NO 【匿名】 and NO 角色 #11300)!
  {
    const tok = 'a'.repeat(64);
    const hashBuf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(tok));
    const tokHash = Array.from(new Uint8Array(hashBuf), b => b.toString(16).padStart(2, '0')).join('');
    const now = Date.now();
    await DB.prepare('INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at,preferences_json) VALUES(?,?,?,?,?,?,?)')
      .bind('u-anon193', 'anon193', 'RealNameShouldNotLeak', 'h', 's', now, JSON.stringify({ leaderboard: { mode: 'anonymous', avatarId: 'character-11300' } })).run();
    await DB.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)')
      .bind(tokHash, 'u-anon193', now + 3600000).run();
    const anonCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await anonCtx.addCookies([{ name: 'chuni_session', value: tok, url: baseUrl }]);
    const anonPage = await anonCtx.newPage();
    anonPage.on('pageerror', e => errors.push(String(e)));
    await anonPage.goto(baseUrl + '/', { waitUntil: 'networkidle' });
    await anonPage.click('nav.tabs .tab[data-tab="games"]');
    await anonPage.waitForSelector('.gms-btn189[data-games-submode="mp"]');
    await anonPage.click('.gms-btn189[data-games-submode="mp"]');
    await anonPage.waitForFunction(() => document.querySelector('#mp189NickInput')?.value === '七海 あおい／夢の合わさる場所で', null, { timeout: 10000 });
    const anonNick = await anonPage.locator('#mp189NickInput').inputValue();
    const anonAva = await anonPage.locator('#mp189MyAvaPreview').getAttribute('src');
    assert.equal(anonNick, '七海 あおい／夢の合わさる場所で', 'Exact full character name without 【匿名】');
    assert.ok(anonAva.includes('character-11300'), 'Avatar matches character-11300: ' + anonAva);
    await anonCtx.close();
  }

  // Test Avatar Library button opens #mascotGallery and lets user select an Avatar!
  await hostPage.click('#mp189PickAvatarLibBtn');
  await hostPage.waitForSelector('#mascotGallery[open] [data-choose-avatar]', { timeout: 10000 });
  await hostPage.click('#mascotGallery [data-choose-avatar] >> nth=0');
  await hostPage.waitForFunction(() => !document.querySelector('#mascotGallery')?.open);

  // Test Upload custom avatar file!
  await hostPage.setInputFiles('#mp189UploadAvaInput', samplePngPath);
  await hostPage.waitForFunction(() => document.querySelector('#mp189MyAvaPreview')?.src?.startsWith('data:image/'));
  await hostPage.screenshot({ path: path.join(outDir, 'v192-desktop-lobby.png') });

  // Create room
  await hostPage.fill('#mp189NickInput', '桌面大房主');
  await hostPage.fill('#mp189RoomNameInput', '测试房主权限');
  await hostPage.click('#mp189CreateBtn');
  await hostPage.waitForSelector('#mp189RoomCodePill');
  const code = (await hostPage.locator('#mp189RoomCodePill').textContent()).trim();

  // Toggle public/private checkbox inside room topbar!
  assert.equal(await hostPage.locator('#mp189RoomPubToggle').isChecked(), true);
  await hostPage.click('#mp189RoomPubToggle');
  await hostPage.waitForFunction(() => document.querySelector('#mp189RoomPubToggle')?.checked === false);
  await hostPage.click('#mp189RoomPubToggle');
  await hostPage.waitForFunction(() => document.querySelector('#mp189RoomPubToggle')?.checked === true);

  // Mobile guest joins room via share link -> Host sees 交房主 & 踢出 buttons!
  const guestMob = await browser.newPage({ viewport: { width: 360, height: 780 } });
  guestMob.on('pageerror', e => errors.push(String(e)));
  await guestMob.goto(baseUrl + '/?room=' + code, { waitUntil: 'networkidle' });
  await guestMob.waitForSelector('#mp189InviteJoinBtn', { timeout: 15000 }); // same delayed invite tab switch as v190
  assert.equal(await guestMob.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth), false, 'Mobile 360px lobby 0 overflow');
  await guestMob.screenshot({ path: path.join(outDir, 'v192-mobile-lobby.png') });
  await guestMob.fill('#mp189NickInput', '手机小萌新');
  await guestMob.click('#mp189InviteJoinBtn');
  await guestMob.waitForSelector('#mp189RoomCodePill');

  // Host polls and sees guest + 交房主 & 踢出 buttons!
  await hostPage.waitForSelector('[data-mp-transfer]', { timeout: 6000 });
  assert.equal(await hostPage.locator('[data-mp-kick]').count(), 1, 'Host sees Kick button next to guest');
  await hostPage.screenshot({ path: path.join(outDir, 'v192-desktop-room-host-controls.png') });

  // Host clicks 退出 -> Host Leave Handoff Modal pops up!
  await hostPage.click('#mp189LeaveBtn');
  await hostPage.waitForSelector('#mp189HostLeaveDialog[open]');
  await hostPage.screenshot({ path: path.join(outDir, 'v192-desktop-host-leave-modal.png') });

  // Confirm 交接并退出 -> Host exits to lobby, Mobile guest becomes the NEW host!
  await hostPage.click('#mp192LeaveTransferBtn');
  await hostPage.waitForSelector('#mp189CreateBtn');
  await guestMob.waitForSelector('#mp189RoomPubToggle', { timeout: 6000 });
  assert.equal(await guestMob.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth), false, 'Mobile 360px in-room as host 0 overflow');
  await guestMob.screenshot({ path: path.join(outDir, 'v192-mobile-new-host.png') });

  assert.equal(errors.length, 0, 'Zero page errors: ' + errors.join('; '));
  console.log('PASS v192-mp-host-controls-avatar-public: Blank room name placeholder, public/private checkbox + anytime toggle, kick/transfer, host leave handoff modal, host-offline auto-transfer, Avatar Library & custom image upload verified!');
} finally {
  await browser.close();
  server.close();
}
