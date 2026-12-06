import assert from 'node:assert/strict';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';
import worker from '../worker/index.js';
import { adminConsole } from '../deploy/cloudflare/admin-console.mjs';
import { localDB } from '../scripts/local-db.mjs';

const SHOT_DIR = process.env.V194_SHOT_DIR || '';
if (SHOT_DIR) await fsp.mkdir(SHOT_DIR, { recursive: true });

const DB = localDB(':memory:');
for (const mig of ['0001_admin_audit.sql', '0004_admin87.sql', '0010_v107_admin.sql']) {
  const fp = path.resolve('deploy/cloudflare/migrations', mig);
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
// 1. Multiplayer Host Pacing & Rounds API + Advance Clue + 乐曲种类 Clue Text
// ============================================================================
console.log('1) Testing Multiplayer Host Pacing, Rounds, Advance Clue & 乐曲种类...');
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

// Host advances clue early -> stage 2 must contain 乐曲种类 and NOT 曲风
const advRes = await (await postProd(`/api/mp/rooms/${code1}/next`, { pid: host1.id, ptok: host1.token, action: 'advance_clue' })).json();
assert.equal(advRes.room.round.stage, 2, 'advance_clue immediately moves to stage 2');
const cluesText = (advRes.room.round.clues || []).join(' | ');
assert.ok(cluesText.includes('乐曲种类'), 'Stage 2 clue must use 乐曲种类: ' + cluesText);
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
// Host triggers advance_clue on draw mode -> must use 乐曲种类!
const drawAdv = await (await postProd(`/api/mp/rooms/${code2}/next`, { pid: host2.id, ptok: host2.token, action: 'advance_clue' })).json();
assert.ok((drawAdv.room.round.hints || []).some(h => h.includes('乐曲种类') && !h.includes('曲风')), 'Draw hint must use 乐曲种类: ' + JSON.stringify(drawAdv.room.round.hints));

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

// ============================================================================
// 3. Spin up Local HTTP Bridge for Full Playwright Browser & Visual Verification
// ============================================================================
console.log('3) Booting local HTTP server + Playwright browser checks...');
const server = http.createServer(async (req, res) => {
  try {
    const chunks = [];
    for await (const ch of req) chunks.push(ch);
    const body = chunks.length ? Buffer.concat(chunks) : undefined;
    const urlStr = 'https://deepchuni.xyz' + req.url;
    const headers = { ...req.headers };
    delete headers.host;
    if (headers.origin) headers.origin = 'https://deepchuni.xyz';
    const webReq = new Request(urlStr, { method: req.method, headers, body });
    const u = new URL(urlStr);
    const isAdmin = u.pathname === '/admin' || u.pathname.startsWith('/admin/') || u.pathname.startsWith('/api/admin/');
    const webRes = isAdmin ? await adminConsole(webReq, env) : await worker.fetch(webReq, env);
    const outHeaders = {};
    webRes.headers.forEach((v, k) => {
      if (k.toLowerCase() === 'set-cookie') outHeaders[k] = v.replace(/;\s*Secure/gi, '');
      else outHeaders[k] = v;
    });
    res.writeHead(webRes.status, outHeaders);
    res.end(Buffer.from(await webRes.arrayBuffer()));
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end(String(err?.stack || err));
  }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const baseUrl = `http://127.0.0.1:${port}`;

const browser = await chromium.launch({ channel: 'chrome', headless: true }).catch(() => chromium.launch({ channel: 'msedge', headless: true })).catch(() => chromium.launch({ headless: true }));
const pageErrors = [];

// Generate a realistic tall 4-column sdvx.in-shaped chart sheet PNG buffer via Chromium canvas
async function makeSyntheticChartSheetPng() {
  const ctx = await browser.newContext();
  const p = await ctx.newPage();
  const dataUrl = await p.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 960; c.height = 1480;
    const g = c.getContext('2d');
    g.fillStyle = '#080c18';
    g.fillRect(0, 0, c.width, c.height);
    // Draw 4 realistic CHUNITHM-style vertical columns (matching sdvx.in colOff=50, colStride=200, colW=150)
    for (let col = 0; col < 4; col++) {
      const x0 = 50 + col * 200;
      g.fillStyle = '#0f172a';
      g.fillRect(x0, 10, 150, c.height - 20);
      // 16 lane dividers
      g.strokeStyle = 'rgba(148,163,184,0.22)';
      g.lineWidth = 1;
      for (let l = 0; l <= 16; l += 2) {
        g.beginPath(); g.moveTo(x0 + l * (150 / 16), 10); g.lineTo(x0 + l * (150 / 16), c.height - 10); g.stroke();
      }
      // Measure lines + fake colorful TAP/HOLD/SLIDE/AIR notes all the way from bottom to top
      for (let y = 60; y < c.height - 40; y += 90) {
        g.strokeStyle = 'rgba(226,232,240,0.45)';
        g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + 150, y); g.stroke();
      }
      for (let i = 0; i < 38; i++) {
        const ny = 40 + i * 36;
        const lane = (i * 3 + col * 2) % 12;
        const nw = 32 + (i % 3) * 14;
        const nx = x0 + 6 + lane * 8;
        // Slide / Hold tail
        if (i % 4 === 0) {
          g.fillStyle = 'rgba(56,189,248,0.45)';
          g.fillRect(nx + 4, Math.max(20, ny - 60), Math.min(nw - 8, x0 + 144 - nx), 60);
        }
        g.fillStyle = i % 5 === 0 ? '#facc15' : i % 3 === 0 ? '#ef4444' : '#38bdf8';
        g.fillRect(nx, ny, Math.min(nw, x0 + 146 - nx), 10);
        if (i % 6 === 0) {
          g.strokeStyle = '#4ade80'; g.lineWidth = 2;
          g.beginPath(); g.moveTo(nx, ny - 4); g.lineTo(nx + 16, ny - 14); g.lineTo(nx + 32, ny - 4); g.stroke();
        }
      }
    }
    return c.toDataURL('image/png');
  });
  await ctx.close();
  return Buffer.from(dataUrl.split(',')[1], 'base64');
}
const chartSheetPng = await makeSyntheticChartSheetPng();

async function interceptChartSheets(page) {
  await page.route('**/api/games/chartle/layer**', route => route.fulfill({ status: 200, contentType: 'image/png', body: chartSheetPng }));
  await page.route('**/api/chart-sheet/**', route => route.fulfill({ status: 200, contentType: 'image/png', body: chartSheetPng }));
}

try {
  // --- A. Admin Console Desktop & Mobile Screenshots & Functional Checks ---
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    page.on('pageerror', e => pageErrors.push('admin-desktop: ' + e.message));
    await page.goto(`${baseUrl}/admin?token=${encodeURIComponent(env.ADMIN_TOKEN)}`, { waitUntil: 'networkidle' });
    await page.locator('#console').waitFor({ state: 'visible' });
    await page.locator('.stats-grid').waitFor({ state: 'visible' });
    const ovText = await page.locator('#content').innerText();
    assert.ok(ovText.includes('实时联机房间'), 'Overview shows 实时联机房间 KPI card');
    assert.ok(ovText.includes('公开 2 · 私密 1'), 'Overview shows exact 公开 2 · 私密 1 breakdown');
    const badgeTxt = await page.locator('#navRoomsBadge194').innerText();
    assert.equal(badgeTxt.trim(), '3', 'Nav badge shows 3 active rooms');
    if (SHOT_DIR) await page.screenshot({ path: path.join(SHOT_DIR, '01_admin_overview_desktop.png'), fullPage: true });

    // Switch to 实时房间 tab
    await page.locator('nav button[data-view="rooms"]').click();
    await page.locator('.admin-rooms-kpis194').waitFor({ state: 'visible' });
    const roomsTxt = await page.locator('#content').innerText();
    assert.ok(roomsTxt.includes(code1) && roomsTxt.includes(code2) && roomsTxt.includes(code3), 'All 3 public+private room codes visible');
    assert.ok(roomsTxt.includes('好友私密画猜') && roomsTxt.includes('🔒 私密'), 'Private room visible with 私密 badge');
    assert.ok(roomsTxt.includes('极速看谱房') && roomsTxt.includes('🌐 公开'), 'Public room visible with 公开 badge');
    if (SHOT_DIR) await page.screenshot({ path: path.join(SHOT_DIR, '02_admin_rooms_desktop.png'), fullPage: true });

    // Filter private only
    await page.locator('[data-room-vis="private"]').click();
    const privRows = await page.locator('tbody tr').count();
    assert.equal(privRows, 1, 'Private filter narrows table to 1 row');
    await page.locator('[data-room-vis="all"]').click();
    assert.equal(await page.locator('tbody tr').count(), 3);
    await ctx.close();

    // Mobile 390x844 Admin Rooms
    const mctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mpage = await mctx.newPage();
    mpage.on('pageerror', e => pageErrors.push('admin-mobile: ' + e.message));
    await mpage.goto(`${baseUrl}/admin?token=${encodeURIComponent(env.ADMIN_TOKEN)}`, { waitUntil: 'networkidle' });
    await mpage.locator('nav button[data-view="rooms"]').click();
    await mpage.locator('.admin-rooms-kpis194').waitFor({ state: 'visible' });
    const mobOverflow = await mpage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(mobOverflow <= 2, 'Admin rooms mobile has no horizontal page overflow: ' + mobOverflow);
    if (SHOT_DIR) await mpage.screenshot({ path: path.join(SHOT_DIR, '03_admin_rooms_mobile.png'), fullPage: true });
    await mctx.close();
  }

  // --- B. Single-Player Chartle Scroll Guide + Wordle 乐曲种类 (Desktop + Mobile + Clean Dark) ---
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    page.on('pageerror', e => pageErrors.push('sp-desktop: ' + e.message));
    await interceptChartSheets(page);
    await page.goto(baseUrl + '/', { waitUntil: 'networkidle' });
    await page.locator('nav.tabs .tab[data-tab="games"]').click();
    await page.locator('[data-gs-sub="wordle"]').waitFor({ state: 'visible' });

    // Check Wordle header & filter use 乐曲种类 (zero 曲风)
    const wdText = await page.locator('#gamesPage').innerText();
    assert.ok(wdText.includes('乐曲种类'), 'Wordle uses 乐曲种类');
    assert.ok(!wdText.includes('曲风'), 'Wordle has zero 曲风');

    // Switch to 看谱猜歌
    await page.locator('[data-gs-sub="chartle"]').click();
    await page.locator('#clScrollFrame194.is-scrollable194').waitFor({ state: 'visible', timeout: 10000 });
    await page.waitForTimeout(250);

    const spGuideState = await page.evaluate(() => {
      const scroller = document.querySelector('#clScrollFrame194 .chartle-scroller194');
      const topCue = document.querySelector('#clScrollFrame194 .chartle-edge-cue194.is-top');
      const botCue = document.querySelector('#clScrollFrame194 .chartle-edge-cue194.is-bottom');
      const bar = document.querySelector('#clScrollGuideBar194');
      const txt = document.querySelector('#gamesPage')?.innerText || '';
      return {
        scrollHeight: scroller?.scrollHeight || 0,
        clientHeight: scroller?.clientHeight || 0,
        scrollTop: scroller?.scrollTop || 0,
        topCueVisible: Boolean(topCue && !topCue.hidden),
        topCueText: topCue?.textContent?.trim() || '',
        botCueHidden: Boolean(!botCue || botCue.hidden),
        barVisible: Boolean(bar && !bar.hidden),
        barText: bar?.textContent?.trim() || '',
        hasGenreTerm: txt.includes('乐曲种类'),
        hasOldTerm: txt.includes('曲风')
      };
    });
    assert.ok(spGuideState.scrollHeight > spGuideState.clientHeight + 20, 'Single-player chart overflows vertically: ' + JSON.stringify(spGuideState));
    assert.ok(spGuideState.scrollTop > 20, 'Single-player chart starts scrolled at bottom: ' + JSON.stringify(spGuideState));
    assert.equal(spGuideState.topCueVisible, true, 'Top scroll-up guide cue is visible initially');
    assert.ok(spGuideState.topCueText.includes('向上滑动'), 'Top cue instructs scrolling up: ' + spGuideState.topCueText);
    assert.equal(spGuideState.barVisible, true, 'Bottom scroll guide bar is visible');
    assert.equal(spGuideState.hasGenreTerm, true, 'Chartle clues show 乐曲种类');
    assert.equal(spGuideState.hasOldTerm, false, 'Chartle clues have ZERO 曲风');
    if (SHOT_DIR) await page.locator('#gamesPage').screenshot({ path: path.join(SHOT_DIR, '04_sp_chartle_desktop.png') });

    // Click "↑ 顶部" jump button -> scrolls to top, hides top cue, shows bottom cue, marks complete!
    await page.locator('#clScrollGuideBar194 [data-chartle-jump="top"]').click();
    await page.waitForTimeout(550);
    const afterTop = await page.evaluate(() => {
      const scroller = document.querySelector('#clScrollFrame194 .chartle-scroller194');
      const topCue = document.querySelector('#clScrollFrame194 .chartle-edge-cue194.is-top');
      const botCue = document.querySelector('#clScrollFrame194 .chartle-edge-cue194.is-bottom');
      const barTxt = document.querySelector('#clScrollGuideBar194 [data-chartle-guide-text]')?.textContent?.trim() || '';
      return {
        scrollTop: scroller?.scrollTop ?? 999,
        topCueHidden: Boolean(topCue?.hidden),
        botCueVisible: Boolean(botCue && !botCue.hidden),
        barTxt
      };
    });
    assert.ok(afterTop.scrollTop <= 8, 'Scrolled to top after clicking ↑ 顶部: ' + JSON.stringify(afterTop));
    assert.equal(afterTop.topCueHidden, true, 'Top cue hides at top');
    assert.equal(afterTop.botCueVisible, true, 'Bottom cue appears at top');
    assert.ok(afterTop.barTxt.includes('已滑至顶部结尾'), 'Guide text confirms reaching top: ' + afterTop.barTxt);
    if (SHOT_DIR) await page.locator('#gamesPage').screenshot({ path: path.join(SHOT_DIR, '05_sp_chartle_scrolled_top.png') });

    // --- C. Multiplayer Create Room Pacing Controls + Chartle Race Scroll Guide + Host Pace Modal ---
    await page.locator('.gms-btn189[data-games-submode="mp"]').click();
    await page.locator('#mp189ClueSecInp').waitFor({ state: 'visible' });
    // Test clicking ⚡ 极速 preset updates inputs
    await page.locator('[data-mp-draft-pace="fast"]').click();
    assert.equal(await page.locator('#mp189ClueSecInp').inputValue(), '6');
    assert.equal(await page.locator('#mp189SprintSecInp').inputValue(), '8');
    assert.equal(await page.locator('#mp189RevealSecInp').inputValue(), '5');
    if (SHOT_DIR) await page.locator('#gamesPage').screenshot({ path: path.join(SHOT_DIR, '06_mp_lobby_pace_desktop.png') });

    // Inject host1 identity in localStorage and open room code1 (active chartle_race at stage 2!)
    await page.evaluate(({ id, token, name }) => {
      localStorage.setItem('chuni-mp189-id', JSON.stringify({ id, token, name }));
    }, host1);
    await page.locator('#mp189JoinCodeInput').fill(code1);
    await page.locator('#mp189JoinForm button[type="submit"]').click();
    await page.locator('#mp189ChartleFrame194.is-scrollable194').waitFor({ state: 'visible', timeout: 10000 });
    await page.waitForTimeout(250);

    const mpGuideState = await page.evaluate(() => {
      const scroller = document.querySelector('#mp189ChartleFrame194 .chartle-scroller194');
      const topCue = document.querySelector('#mp189ChartleFrame194 .chartle-edge-cue194.is-top');
      const bar = document.querySelector('#mp189ChartleGuideBar194');
      const paceBtn = document.querySelector('#mp189PaceBtn194');
      const advBtn = document.querySelector('#mp189AdvClueBtn194');
      const stageTxt = document.querySelector('#mp189StageBox')?.innerText || '';
      return {
        scrollHeight: scroller?.scrollHeight || 0,
        clientHeight: scroller?.clientHeight || 0,
        scrollTop: scroller?.scrollTop || 0,
        topCueVisible: Boolean(topCue && !topCue.hidden),
        barVisible: Boolean(bar && !bar.hidden),
        paceBtnVisible: Boolean(paceBtn && !paceBtn.hidden),
        advBtnVisible: Boolean(advBtn && !advBtn.hidden),
        hasGenreTerm: stageTxt.includes('乐曲种类'),
        hasOldTerm: stageTxt.includes('曲风')
      };
    });
    assert.equal(mpGuideState.topCueVisible, true, 'MP Chartle top scroll cue visible: ' + JSON.stringify(mpGuideState));
    assert.equal(mpGuideState.barVisible, true, 'MP Chartle bottom guide bar visible');
    assert.equal(mpGuideState.paceBtnVisible, true, 'Host ⏱ 节奏/轮次 button visible mid-match');
    assert.equal(mpGuideState.advBtnVisible, true, 'Host ⚡ 下条线索 button visible mid-match');
    assert.equal(mpGuideState.hasGenreTerm, true, 'MP Chartle clues display 乐曲种类');
    assert.equal(mpGuideState.hasOldTerm, false, 'MP Chartle clues have ZERO 曲风');
    if (SHOT_DIR) await page.locator('#gamesPage').screenshot({ path: path.join(SHOT_DIR, '07_mp_chartle_guide_desktop.png') });

    // Open Host Pace & Rounds Dialog mid-match, verify & apply!
    await page.locator('#mp189PaceBtn194').click();
    await page.locator('#mp189PaceDialog194[open]').waitFor({ state: 'visible' });
    await page.locator('[data-mp-dlg-pace="fast"]').click();
    await page.locator('#mp194DlgRounds').fill('12');
    if (SHOT_DIR) await page.screenshot({ path: path.join(SHOT_DIR, '08_mp_pace_dialog_desktop.png') });
    await page.locator('#mp194DlgApply').click();
    await page.waitForTimeout(350);
    const hdrAfterPace = await page.locator('#mp189RoomModeTitle').innerText();
    assert.ok(hdrAfterPace.includes('1/12 轮'), 'Room header updates to 1/12 轮 after applying pace modal: ' + hdrAfterPace);
    await ctx.close();
  }

  // --- D. Mobile 390x844 Single-Player Chartle (Clean Dark) + Multiplayer Chartle ---
  {
    const mctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mpage = await mctx.newPage();
    mpage.on('pageerror', e => pageErrors.push('mobile-games: ' + e.message));
    await interceptChartSheets(mpage);
    await mpage.addInitScript(() => {
      localStorage.setItem('deepchuni_ui_style', 'clean');
      localStorage.setItem('deepchuni_clean_scheme', 'dark');
    });
    await mpage.goto(baseUrl + '/', { waitUntil: 'networkidle' });
    await mpage.evaluate(() => { document.querySelector('nav.tabs .tab[data-tab="games"]')?.click(); });
    await mpage.locator('[data-gs-sub="chartle"]').waitFor({ state: 'visible', timeout: 10000 });
    await mpage.locator('[data-gs-sub="chartle"]').click();
    await mpage.locator('#clScrollFrame194.is-scrollable194').waitFor({ state: 'visible', timeout: 10000 });
    await mpage.waitForTimeout(250);
    const mobOv1 = await mpage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(mobOv1 <= 2, 'Mobile Clean Dark Chartle zero horizontal overflow: ' + mobOv1);
    if (SHOT_DIR) await mpage.screenshot({ path: path.join(SHOT_DIR, '09_sp_chartle_clean_dark_mobile.png') });

    // Switch to Multiplayer Chartle on Mobile 390x844
    await mpage.evaluate(({ id, token, name }) => {
      localStorage.setItem('chuni-mp189-id', JSON.stringify({ id, token, name }));
    }, host1);
    await mpage.locator('.gms-btn189[data-games-submode="mp"]').click();
    await mpage.locator('#mp189JoinCodeInput').fill(code1);
    await mpage.locator('#mp189JoinForm button[type="submit"]').click();
    await mpage.locator('#mp189ChartleFrame194.is-scrollable194').waitFor({ state: 'visible', timeout: 10000 });
    await mpage.waitForTimeout(250);
    const mobOv2 = await mpage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(mobOv2 <= 2, 'Mobile MP Chartle zero horizontal overflow: ' + mobOv2);
    if (SHOT_DIR) await mpage.screenshot({ path: path.join(SHOT_DIR, '10_mp_chartle_mobile.png') });
    await mctx.close();
  }

  assert.deepEqual(pageErrors, [], 'Zero uncaught browser page errors: ' + JSON.stringify(pageErrors));
  console.log('PASS v194: Chartle vertical scroll guide (SP + MP), host custom pacing & rounds (lobby + mid-match + advance_clue), /admin live rooms (public/private/players/progress), and 曲风 -> 乐曲种类 verified!');
} finally {
  await browser.close();
  server.close();
}
