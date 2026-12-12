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
  PASSWORD_PEPPER: 'test-pepper-v190',
  PUBLIC_ORIGIN: 'https://deepchuni.qimusi.workers.dev',
  QQ_BOT_APP_ID: '1905976861',
  QQ_BOT_SECRET: 'test-secret-v190',
  BROWSER: {}
};

const postPrev = (p, bodyObj) => worker.fetch(new Request('https://deepchuni.qimusi.workers.dev' + p, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Origin: 'https://deepchuni.qimusi.workers.dev' },
  body: JSON.stringify(bodyObj)
}), env);

// 1. Server API verification: host isolation, public/private, custom name, avatars, split chat/guess, chartle_race, host switch mode
{
  // Production host deepchuni.xyz now serves /api/mp/rooms (200) in v191!
  const prodRes = await worker.fetch(new Request('https://deepchuni.xyz/api/mp/rooms'), env);
  assert.equal(prodRes.status, 200, 'deepchuni.xyz serves /api/mp/rooms in v191');

  // 1a. Default public + custom room name + avatar
  const pubCreated = await (await postPrev('/api/mp/rooms', {
    nickname: '房主小鲸',
    avatar: '/theme/avatar-blue-whale-reference',
    roomName: '周末音游画猜',
    mode: 'draw',
    pool: 'hot14',
    rounds: 4,
    turnSec: 60
  })).json();
  assert.equal(pubCreated.room.isPublic, true, 'Default visibility must be public');
  assert.equal(pubCreated.room.name, '周末音游画猜', 'Custom room name stored');
  assert.equal(pubCreated.room.players[0].avatar, '/theme/avatar-blue-whale-reference');

  // 1b. Private room: hidden from public lobby, joinable by room code
  const privCreated = await (await postPrev('/api/mp/rooms', {
    nickname: '私密房主',
    avatar: '/theme/penguin-regeneration',
    roomName: '好友私密房',
    isPublic: false,
    mode: 'draw',
    pool: 'hot14'
  })).json();
  assert.equal(privCreated.room.isPublic, false);
  assert.equal(privCreated.room.name, '好友私密房');

  const lobbyList = await (await worker.fetch(new Request('https://deepchuni.qimusi.workers.dev/api/mp/rooms'), env)).json();
  assert.ok(lobbyList.rooms.some(r => r.code === pubCreated.room.code && r.name === '周末音游画猜'), 'Public room appears in lobby');
  assert.ok(!lobbyList.rooms.some(r => r.code === privCreated.room.code), 'Private room MUST NOT appear in public lobby');

  // Guest joins private room directly via room code
  const privJoin = await (await postPrev(`/api/mp/rooms/${privCreated.room.code}/join`, {
    nickname: '受邀好友',
    avatar: '/theme/mascot-4600'
  })).json();
  assert.equal(privJoin.room.players.length, 2);
  assert.equal(privJoin.room.players[1].avatar, '/theme/mascot-4600');

  // 1c. Split Guess vs Chat during active Draw round + anti-spoiler check
  const code = pubCreated.room.code;
  const host = pubCreated.self;
  const guest = (await (await postPrev(`/api/mp/rooms/${code}/join`, {
    nickname: '猜手小企鹅',
    avatar: '/theme/penguin-regeneration'
  })).json()).self;

  const started = await (await postPrev(`/api/mp/rooms/${code}/start`, { pid: host.id, ptok: host.token })).json();
  assert.equal(started.room.status, 'picking');
  const drawer = started.room.round.drawerId === host.id ? host : guest;
  const guesser = started.room.round.drawerId === host.id ? guest : host;

  const drawerPoll = await (await worker.fetch(new Request(`https://deepchuni.qimusi.workers.dev/api/mp/rooms/${code}?since=0&pid=${drawer.id}&ptok=${drawer.token}`), env)).json();
  const picked = drawerPoll.room.round.candidates[0];
  await postPrev(`/api/mp/rooms/${code}/pick`, { pid: drawer.id, ptok: drawer.token, songId: picked.id });

  // Wrong guess -> returns wrongGuess=true and does NOT add anything to chat!
  const beforePoll = await (await worker.fetch(new Request(`https://deepchuni.qimusi.workers.dev/api/mp/rooms/${code}?since=0&pid=${guesser.id}&ptok=${guesser.token}`), env)).json();
  const chatBefore = beforePoll.room.chat.length;
  const wrongRes = await (await postPrev(`/api/mp/rooms/${code}/guess`, { pid: guesser.id, ptok: guesser.token, text: '肯定不对的曲名XYZ123' })).json();
  assert.equal(wrongRes.correct, false);
  assert.equal(wrongRes.wrongGuess, true);

  // Normal chat via /chat -> added to room.chat with player avatar!
  const chatRes = await (await postPrev(`/api/mp/rooms/${code}/chat`, { pid: guesser.id, ptok: guesser.token, text: '画得好抽象哈哈哈哈' })).json();
  assert.equal(chatRes.ok, true);
  assert.equal(chatRes.room.chat.length, chatBefore + 1, 'Wrong guess did NOT pollute chat; only real chat appeared');
  assert.equal(chatRes.room.chat.at(-1).text, '画得好抽象哈哈哈哈');
  assert.equal(chatRes.room.chat.at(-1).avatar, guesser === guest ? '/theme/penguin-regeneration' : '/theme/avatar-blue-whale-reference');

  // Spoiler in /chat -> blocked!
  const spoilerRes = await (await postPrev(`/api/mp/rooms/${code}/chat`, { pid: drawer.id, ptok: drawer.token, text: picked.title })).json();
  assert.equal(spoilerRes.blocked, true, 'Drawer typing answer in chat must be blocked');

  // 1d. Host ends current game mid-round & switches mode to chartle_race (看谱面猜歌)!
  const endToLobby = await (await postPrev(`/api/mp/rooms/${code}/next`, { pid: host.id, ptok: host.token, action: 'lobby' })).json();
  assert.equal(endToLobby.room.status, 'lobby', 'Host can end active game back to lobby anytime');
  assert.equal(endToLobby.room.players.length, 2, 'Players remain in room after ending game');
  assert.ok(endToLobby.room.chat.some(m => m.system && m.text.includes('切换玩法')), 'System broadcast sent');

  const cfgRes = await (await postPrev(`/api/mp/rooms/${code}/config`, { pid: host.id, ptok: host.token, mode: 'chartle_race', pool: 'hot14' })).json();
  assert.equal(cfgRes.room.mode, 'chartle_race');

  const chartleStart = await (await postPrev(`/api/mp/rooms/${code}/start`, { pid: host.id, ptok: host.token })).json();
  assert.equal(chartleStart.room.status, 'playing');
  assert.equal(chartleStart.room.mode, 'chartle_race');
  assert.ok(chartleStart.room.round.chartUrl.startsWith('/api/chart-sheet/'), 'chartle_race provides authentic sdvx.in chart sheet URL: ' + chartleStart.room.round.chartUrl);
  assert.equal(chartleStart.room.round.visibleCrops.length, 1, 'Stage 1 exposes 1 authentic crop window');
  assert.equal(chartleStart.room.round.answer, null, 'Secret answer hidden before solving');
  assert.ok(chartleStart.room.round.clues[0].includes('难度'), 'Stage 1 clue includes difficulty');
}

// 2. Real Chrome Playwright Verification (Desktop 1440px + Mobile 360px + Invite link)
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
const outDir = '.work/test-artifacts/v190-verify';
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  // Desktop 1440x900: Create custom-named public room -> switch to chartle_race -> start -> verify UI
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));

  await page.goto(baseUrl + '/', { waitUntil: 'networkidle' });
  await page.click('nav.tabs .tab[data-tab="games"]');
  await page.waitForSelector('.games-mode-switch189');
  await page.click('.gms-btn189[data-games-submode="mp"]');
  await page.waitForSelector('#mp189CreateBtn');

  // Verify experimental notice banner + 5 game modes including 看谱面猜歌 + Avatar buttons + Room name (blank placeholder) + Public/Private checkbox default checked
  const expText = (await page.locator('.mp189-exp-notice191').textContent()).trim();
  assert.ok(expText.includes('实验功能') && expText.includes('不稳定'), 'Experimental instability warning notice rendered: ' + expText);
  const modeCount = await page.locator('[data-mp-mode]').count();
  assert.equal(modeCount, 5, '5 multiplayer modes rendered in lobby');
  assert.equal(await page.locator('#mp189PublicChk').isChecked(), true, 'Public room checkbox checked by default');
  assert.equal(await page.locator('#mp189RoomNameInput').getAttribute('placeholder'), null, 'Room name input has no placeholder text');
  await page.fill('#mp189NickInput', '桌面测试房主');
  await page.fill('#mp189RoomNameInput', '测试自定义房名');
  await page.click('#mp189CreateBtn');
  await page.waitForSelector('#mp189RoomCodePill');

  const roomCode = (await page.locator('#mp189RoomCodePill').textContent()).trim();
  const roomName = (await page.locator('#mp189RoomNameHdr').textContent()).trim();
  assert.match(roomCode, /^[A-Z0-9]{6}$/);
  assert.equal(roomName, '测试自定义房名', 'Created room header displays custom room name');
  assert.equal(await page.locator('.mp189-player-ava').count(), 1, 'Player avatar shown in scoreboard');

  // Start draw game -> pick card 0 -> verify separated Guess & Chat forms + Host End/Switch button!
  await page.click('#mp189StartBtn');
  await page.waitForSelector('[data-mp-pick]');
  await page.click('[data-mp-pick] >> nth=0');
  await page.waitForSelector('#mp189DrawCanvas');
  assert.equal(await page.locator('#mp189SwitchModeBtn').isVisible(), true, 'Host sees 结束/切玩法 button mid-game');
  assert.equal(await page.locator('#mp189ChatForm').isVisible(), true, 'Independent chat form visible');

  // Send a chat message as drawer
  await page.fill('#mp189ChatInput', '开画啦大家猜猜看');
  await page.click('#mp189ChatForm button[type="submit"]');
  await page.waitForFunction(() => document.querySelector('#mp189ChatFeed')?.textContent?.includes('开画啦大家猜猜看'));
  await page.screenshot({ path: path.join(outDir, 'mp-desktop-draw.png') });

  // Click 结束/切玩法 -> back to lobby -> switch to 看谱面猜歌 -> start!
  await page.click('#mp189SwitchModeBtn');
  await page.waitForSelector('[data-mp-room-mode="chartle_race"]');
  await page.click('[data-mp-room-mode="chartle_race"]');
  await page.waitForFunction(() => document.querySelector('[data-mp-room-mode="chartle_race"]')?.classList.contains('is-active'));
  await page.click('#mp189StartBtn');
  await page.waitForSelector('#mp189ChartleCanvas');
  assert.equal(await page.locator('#mp189GuessCard').isVisible(), true, 'Separated Guess card visible during chartle_race');
  assert.equal(await page.locator('#mp189ChatForm').isVisible(), true, 'Independent Chat form visible alongside Guess card');
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(outDir, 'mp-desktop-chartle.png') });

  // Mobile 360x780: Open share link ?room=CODE -> join -> verify compact mobile layout, zero horizontal overflow, hidden games-page-head167, mobile tabs!
  const mob = await browser.newPage({ viewport: { width: 360, height: 780 } });
  mob.on('pageerror', e => errors.push(String(e)));
  await mob.goto(baseUrl + '/?room=' + roomCode, { waitUntil: 'networkidle' });
  await mob.waitForSelector('#mp189InviteJoinBtn', { timeout: 15000 }); // the deep link switches tabs after a 350 ms delay; slow under load
  const mobLobbyOverflow = await mob.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  assert.equal(mobLobbyOverflow, false, 'Mobile 360px lobby has 0 horizontal overflow');
  await mob.screenshot({ path: path.join(outDir, 'mp-mobile-lobby.png') });

  await mob.fill('#mp189NickInput', '手机猜手');
  await mob.click('#mp189InviteJoinBtn');
  await mob.waitForSelector('#mp189ChartleCanvas', { timeout: 8000 });

  const mobChecks = await mob.evaluate(() => {
    const head = document.querySelector('#gamesPage .games-page-head167');
    const headHidden = !head || getComputedStyle(head).display === 'none';
    const overflow = document.documentElement.scrollWidth > document.documentElement.clientWidth;
    const guessVis = !document.querySelector('#mp189GuessCard')?.hidden;
    const chatVis = getComputedStyle(document.querySelector('.mp189-chat-card190')).display !== 'none';
    const playersHiddenOnChatTab = getComputedStyle(document.querySelector('.mp189-players-card190')).display === 'none';
    return { headHidden, overflow, guessVis, chatVis, playersHiddenOnChatTab };
  });
  assert.equal(mobChecks.headHidden, true, 'Mobile in-room hides redundant page head for max viewport area');
  assert.equal(mobChecks.overflow, false, 'Mobile 360px in-room has 0 horizontal overflow');
  assert.equal(mobChecks.guessVis, true, 'Mobile shows dedicated Guess card');
  assert.equal(mobChecks.chatVis, true, 'Mobile shows Chat tab by default');
  assert.equal(mobChecks.playersHiddenOnChatTab, true, 'Mobile folds Players into 2nd tab to save space');
  await mob.screenshot({ path: path.join(outDir, 'mp-mobile-chartle.png') });

  // Switch mobile side tab to Rank -> shows players with avatars!
  await mob.click('#mp189MobRankTab');
  const mobRankShown = await mob.evaluate(() => getComputedStyle(document.querySelector('.mp189-players-card190')).display !== 'none');
  assert.equal(mobRankShown, true, 'Mobile rank tab switches cleanly to players list');
  assert.equal(await mob.locator('.mp189-player-ava').count(), 2, 'Both player avatars visible on mobile');
  await mob.screenshot({ path: path.join(outDir, 'mp-mobile-rank.png') });

  // Submit wrong guess on mobile -> feedback inside Guess card, NOT polluting Chat!
  await mob.fill('#mp189GuessInput', '乱猜一首肯定不对');
  await mob.click('#mp189GuessSubmitBtn');
  await mob.waitForFunction(() => document.querySelector('#mp189GuessFeedback')?.textContent?.includes('没猜中'));

  assert.equal(errors.length, 0, 'Zero page errors: ' + errors.join('; '));
  console.log('PASS v190-mp-upgrades: Host end/switch + split guess/chat + chartle_race + avatars + public/private + custom room name + compact mobile 360px verified!');
} finally {
  await browser.close();
  server.close();
}
