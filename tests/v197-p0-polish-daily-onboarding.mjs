import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import worker from '../worker/index.js';
import { localDB } from '../scripts/local-db.mjs';

const ARTIFACT_DIR = 'C:/Users/Cheems/.gemini/antigravity/brain/5a08d48e-911b-4f08-8e24-89ab9271cb80/v197_verify';
fs.mkdirSync(ARTIFACT_DIR, { recursive: true });

const DB = localDB(':memory:');
const env = {
  DB,
  DATA_KEY: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
  PASSWORD_PEPPER: 'test-pepper-v197',
  PUBLIC_ORIGIN: 'https://deepchuni.xyz',
  ADMIN_TOKEN: 'v197-admin-tok-test'
};
const ctx = { waitUntil(p) { Promise.resolve(p).catch(() => {}); } };

// 1. PWA Manifest & Static-Only Service Worker
{
  const mRes = await worker.fetch(new Request('https://deepchuni.xyz/manifest.webmanifest'), env, ctx);
  assert.equal(mRes.status, 200);
  assert.match(mRes.headers.get('Content-Type') || '', /manifest\+json/);
  const manifest = await mRes.json();
  assert.equal(manifest.short_name, 'DeepChuni');
  assert.equal(manifest.display, 'standalone');
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 2);

  const swRes = await worker.fetch(new Request('https://deepchuni.xyz/sw.js'), env, ctx);
  assert.equal(swRes.status, 200);
  assert.match(swRes.headers.get('Content-Type') || '', /javascript/);
  const swText = await swRes.text();
  assert.match(swText, /if\(!isStatic\)return;/, 'SW strictly caches allowlisted static assets only (never HTML navigations)');
  assert.match(swText, /\/api\//, 'SW must exclude /api/ endpoints');
  assert.match(swText, /\/_jackets\//, 'SW caches static jackets');
}

// 2. Dynamic OG Meta Tags for / and ?room=CODE (Public vs Private leak protection)
{
  const exp = Date.now() + 3600_000;
  await DB.prepare(
    'INSERT INTO qq_bot_contexts149(qq_id,spec,page,total_pages,expires_at) VALUES(?,?,1,1,?)'
  ).bind('mproom189:PUB197', JSON.stringify({
    name: '华南中二房',
    isPublic: true,
    mode: 'chartle_race',
    rounds: 8,
    maxPlayers: 12,
    players: [{ id: 'p1', name: 'A' }, { id: 'p2', name: 'B' }]
  }), exp).run();
  await DB.prepare(
    'INSERT INTO qq_bot_contexts149(qq_id,spec,page,total_pages,expires_at) VALUES(?,?,1,1,?)'
  ).bind('mproom189:PRV197', JSON.stringify({
    name: 'SECRET_PRIVATE_ROOM_NAME',
    isPublic: false,
    mode: 'chartle_race',
    rounds: 5,
    maxPlayers: 8,
    players: [{ id: 'p1', name: 'SecretPlayer' }]
  }), exp).run();

  const homeHtml = await (await worker.fetch(new Request('https://deepchuni.xyz/'), env, ctx)).text();
  assert.match(homeHtml, /rel="manifest" href="\/manifest\.webmanifest"/, 'HTML links manifest');
  assert.match(homeHtml, /og:title/, 'HTML includes default OG tags');
  assert.match(homeHtml, /非官方/, 'Footer includes SEGA copyright notice');

  const pubHtml = await (await worker.fetch(new Request('https://deepchuni.xyz/?room=PUB197'), env, ctx)).text();
  assert.match(pubHtml, /华南中二房/, 'Public room injects room name into OG meta');
  assert.match(pubHtml, /PUB197/, 'Public room includes code in OG meta');
  assert.match(pubHtml, /2\/12 人/, 'Public room shows player count');

  const prvHtml = await (await worker.fetch(new Request('https://deepchuni.xyz/?room=PRV197'), env, ctx)).text();
  assert.ok(!prvHtml.includes('SECRET_PRIVATE_ROOM_NAME'), 'Private room MUST NEVER leak name into OG');
  assert.ok(!prvHtml.includes('SecretPlayer'), 'Private room MUST NEVER leak players into OG');
  assert.match(prvHtml, /邀请你加入 DeepChuni 联机猜歌房间/, 'Private room outputs safe generic invite OG');
}

// 3. workers.dev 12.10 Preview Admin-Only Auth Wall on HTML SSR
{
  const anonPreviewHtml = await (await worker.fetch(new Request('https://deepchuni.qimusi.workers.dev/'), env, ctx)).text();
  assert.ok(!anonPreviewHtml.includes('data-cn-preview197="1"'), 'Anonymous workers.dev HTML must NOT unlock 12.10 preview flag');

  const adminPreviewHtml = await (await worker.fetch(new Request('https://deepchuni.qimusi.workers.dev/', {
    headers: { 'x-admin-token': env.ADMIN_TOKEN }
  }), env, ctx)).text();
  assert.ok(adminPreviewHtml.includes('data-cn-preview197="1"'), 'Admin workers.dev HTML unlocks 12.10 preview flag');
}

// 4. Public Read-Only B50 Preview API (Zero D1 writes to users/sources/samples)
const origFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  const s = String(url);
  if (s.includes('diving-fish.com/api/chunithmprober/query/player')) {
    const reqBody = JSON.parse(String(init?.body || '{}'));
    if (reqBody.username === 'private_fish_user') {
      return new Response(JSON.stringify({ message: '已设置隐私' }), { status: 403, headers: { 'Content-Type': 'application/json' } });
    }
    if (reqBody.username === 'missing_fish_user') {
      return new Response(JSON.stringify({ message: 'user not found' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    }
    if (reqBody.username === 'demo_fish_197') {
      return new Response(JSON.stringify({
        username: 'demo_fish_197',
        nickname: 'PreviewPenguin197',
        rating: 16.42,
        records: {
          b30: [
            { mid: 76, title: 'luna blu', level_index: 3, score: 1009120, fc: 'alljustice' },
            { mid: 2339, title: 'Daphnis', level_index: 3, score: 1007850, fc: 'fullcombo' }
          ],
          r10: []
        }
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
  }
  return origFetch(url, init);
};

try {
  const postHdr = { 'Content-Type': 'application/json', 'Origin': 'https://deepchuni.xyz' };
  const privRes = await worker.fetch(new Request('https://deepchuni.xyz/api/public/preview-b50', {
    method: 'POST',
    headers: postHdr,
    body: JSON.stringify({ provider: 'fish', query: 'private_fish_user' })
  }), env, ctx);
  assert.equal(privRes.status, 403);
  assert.match((await privRes.json()).error, /隐私保护/);

  const missRes = await worker.fetch(new Request('https://deepchuni.xyz/api/public/preview-b50', {
    method: 'POST',
    headers: postHdr,
    body: JSON.stringify({ provider: 'fish', query: 'missing_fish_user' })
  }), env, ctx);
  assert.equal(missRes.status, 404);

  const okRes1 = await worker.fetch(new Request('https://deepchuni.xyz/api/public/preview-b50', {
    method: 'POST',
    headers: postHdr,
    body: JSON.stringify({ provider: 'fish', query: 'demo_fish_197' })
  }), env, ctx);
  assert.equal(okRes1.status, 200);
  const previewData = await okRes1.json();
  assert.equal(previewData.previewOnly, true);
  assert.equal(previewData.partial, true);
  assert.equal(previewData.cached, false);
  assert.equal(previewData.player.name, 'PreviewPenguin197');
  assert.ok(previewData.scores.length >= 2, 'Normalized preview scores returned');

  // Second request hits 60s in-memory cache
  const okRes2 = await worker.fetch(new Request('https://deepchuni.xyz/api/public/preview-b50', {
    method: 'POST',
    headers: postHdr,
    body: JSON.stringify({ provider: 'fish', query: 'demo_fish_197' })
  }), env, ctx);
  assert.equal((await okRes2.json()).cached, true, 'Second preview call hits memory cache');

  // Verify ZERO rows written into users, sources, or samples
  const uCnt = (await DB.prepare('SELECT COUNT(*) AS n FROM users').first()).n;
  const sCnt = (await DB.prepare('SELECT COUNT(*) AS n FROM sources').first()).n;
  const smpCnt = (await DB.prepare('SELECT COUNT(*) AS n FROM samples').first()).n;
  assert.equal(uCnt, 0, 'Preview must NOT create users');
  assert.equal(sCnt, 0, 'Preview must NOT create sources');
  assert.equal(smpCnt, 0, 'Preview must NOT create samples');
} finally {
  // Keep mock fetch active during Playwright server phase so UI preview test works!
}

// 5. Playwright Desktop (1440x900) & Mobile (390x844) Interactive + Visual Audit
const server = http.createServer(async (req, res) => {
  try {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const bodyBuf = chunks.length ? Buffer.concat(chunks) : undefined;
    const url = 'https://deepchuni.xyz' + req.url;
    const hdrs = { ...req.headers };
    if (hdrs.origin) hdrs.origin = 'https://deepchuni.xyz';
    if (hdrs.referer) hdrs.referer = hdrs.referer.replace(/^http:\/\/127\.0\.0\.1:\d+/, 'https://deepchuni.xyz');
    hdrs.host = 'deepchuni.xyz';
    const wReq = new Request(url, {
      method: req.method,
      headers: hdrs,
      body: ['GET', 'HEAD'].includes(req.method) ? undefined : bodyBuf
    });
    const wRes = await worker.fetch(wReq, env, ctx);
    res.writeHead(wRes.status, Object.fromEntries(wRes.headers.entries()));
    const ab = await wRes.arrayBuffer();
    res.end(Buffer.from(ab));
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end(String(err?.stack || err));
  }
});

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const baseUrl = `http://127.0.0.1:${port}`;

let browser;
try {
  try {
    browser = await chromium.launch({ channel: 'chrome', headless: true });
  } catch {
    browser = await chromium.launch({ channel: 'msedge', headless: true });
  }
  const pageErrors = [];
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  page.on('pageerror', e => pageErrors.push(String(e)));

  await page.goto(baseUrl + '/', { waitUntil: 'networkidle' });
  await page.waitForSelector('#onboardingCard197', { timeout: 15000 });

  // Verify Canvas pixel ceiling & VRAM cleanup helper in browser runtime
  const canvasCheck = await page.evaluate(() => {
    const g1 = fitCanvasPixels197(1200, 14000, 1600);
    const totalPx = g1.width * g1.height;
    const c = document.createElement('canvas');
    c.width = 400; c.height = 400;
    releaseCanvasVram197(c);
    return { width: g1.width, height: g1.height, totalPx, releasedW: c.width, releasedH: c.height };
  });
  assert.ok(canvasCheck.totalPx <= 15000000, `Canvas pixels ${canvasCheck.totalPx} must stay <= 15M for iOS`);
  assert.equal(canvasCheck.releasedW, 0, 'releaseCanvasVram197 resets width to 0');
  assert.equal(canvasCheck.releasedH, 0, 'releaseCanvasVram197 resets height to 0');

  // Desktop 01: Guest Profile + 15s Onboarding Card + Legal Footer
  const overflowDesktop1 = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  assert.equal(overflowDesktop1, false, 'Desktop home has zero horizontal overflow');
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '01_onboarding_desktop.png'), fullPage: true });

  // Desktop 02: 3-Step CN Upload Guide Dialog (modern-web-guidance dialog compliance!)
  await page.click('#onboardGuideBtn197');
  await page.waitForSelector('#cnUploadGuideDialog197[open]');
  const dialogAudit = await page.evaluate(() => {
    const d = document.getElementById('cnUploadGuideDialog197');
    return {
      tag: d.tagName,
      open: d.open,
      closedby: d.getAttribute('closedby'),
      hasRole: d.hasAttribute('role'),
      hasAriaModal: d.hasAttribute('aria-modal'),
      htmlOverflow: getComputedStyle(document.documentElement).overflow,
      bodyOverflow: getComputedStyle(document.body).overflow
    };
  });
  assert.equal(dialogAudit.tag, 'DIALOG');
  assert.equal(dialogAudit.open, true);
  assert.equal(dialogAudit.closedby, 'any');
  assert.equal(dialogAudit.hasRole, false, 'Native <dialog> must not add redundant role="dialog"');
  assert.equal(dialogAudit.hasAriaModal, false, 'Native <dialog> showModal() must not add redundant aria-modal');
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '02_upload_guide_dialog_desktop.png') });
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.getElementById('cnUploadGuideDialog197')?.open);

  // Desktop 03: Instant No-Signup Read-Only B50 Preview
  await page.fill('#previewQuery197', 'demo_fish_197');
  await page.click('#previewSubmit197');
  await page.waitForSelector('#previewBanner197', { timeout: 10000 });
  const previewTitle = await page.textContent('#previewBanner197');
  assert.match(previewTitle || '', /PreviewPenguin197/, 'Preview banner renders real player name');
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '03_preview_b50_desktop.png') });

  // Desktop 04: Streamer Copyright-Safe Mode Toggle
  await page.click('#appearanceBtn');
  await page.waitForSelector('#appearanceDialog[open]');
  await page.check('#copyrightSafeToggle197');
  const safeAttr = await page.evaluate(() => document.documentElement.dataset.copyrightSafe);
  assert.equal(safeAttr, '1', 'Copyright-safe toggle sets html[data-copyright-safe="1"]');
  await page.keyboard.press('Escape');
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '04_copyright_safe_desktop.png') });
  // Turn it back off so Daily screenshots show normal arcade theme
  await page.click('#appearanceBtn');
  await page.uncheck('#copyrightSafeToggle197');
  await page.keyboard.press('Escape');

  // Desktop 05: Daily DeepChallenge Strip on Games Tab
  await page.click('nav.tabs [data-tab="games"]');
  await page.waitForSelector('#dailyChallengeStrip197', { timeout: 10000 });
  const dailyStripText = await page.textContent('#dailyChallengeStrip197');
  assert.match(dailyStripText || '', /每日挑战/, 'Daily Challenge strip visible');
  assert.match(dailyStripText || '', /刷新\s+\d{2}:\d{2}:\d{2}/, 'UTC+8 midnight countdown ticking');
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '05_daily_challenge_desktop.png') });

  // Desktop 06: Complete Daily Wordle -> Zero-Spoiler Emoji Grid + Modern Copy Button
  await page.click('#wdGiveUp151');
  await page.waitForSelector('#wdDailySharePre197', { timeout: 5000 });
  const copyAudit = await page.evaluate(() => {
    const pre = document.getElementById('wdDailySharePre197');
    const btn = document.querySelector('button[command="--copy"][commandfor="wdDailySharePre197"]');
    const wrap = btn?.closest('.copy-wrap197');
    const status = wrap?.querySelector('[role="status"]');
    return {
      preText: pre?.textContent || '',
      btnType: btn?.getAttribute('type'),
      statusInsideBtn: btn ? btn.contains(status) : true,
      hasStatus: Boolean(status)
    };
  });
  assert.match(copyAudit.preText, /DeepChuni 每日挑战 #\d+ · Wordle/, 'Zero-spoiler Wordle share text generated');
  assert.equal(copyAudit.btnType, 'button');
  assert.equal(copyAudit.hasStatus, true);
  assert.equal(copyAudit.statusInsideBtn, false, 'role="status" feedback MUST be outside <button>');

  await page.click('button[command="--copy"][commandfor="wdDailySharePre197"]');
  await page.waitForFunction(() => {
    const btn = document.querySelector('button[command="--copy"][commandfor="wdDailySharePre197"]');
    const st = btn?.closest('.copy-wrap197')?.querySelector('.copy-status197');
    return st && st.classList.contains('is-visible') && !btn.disabled;
  });
  await page.waitForTimeout(240);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '06_daily_completed_copy_desktop.png') });

  // Mobile (390x844) Visual & Zero-Overflow Check
  const mobContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mobPage = await mobContext.newPage();
  mobPage.on('pageerror', e => pageErrors.push('MOB: ' + String(e)));
  await mobPage.goto(baseUrl + '/', { waitUntil: 'networkidle' });
  await mobPage.waitForSelector('#onboardingCard197', { timeout: 15000 });
  const mobOverflow1 = await mobPage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  assert.equal(mobOverflow1, false, 'Mobile home + onboarding card has zero horizontal overflow');
  await mobPage.screenshot({ path: path.join(ARTIFACT_DIR, '07_onboarding_mobile.png'), fullPage: true });

  await mobPage.click('nav.tabs [data-tab="games"]');
  await mobPage.waitForSelector('#dailyChallengeStrip197', { timeout: 10000 });
  const mobOverflow2 = await mobPage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  assert.equal(mobOverflow2, false, 'Mobile Daily DeepChallenge strip has zero horizontal overflow');
  await mobPage.screenshot({ path: path.join(ARTIFACT_DIR, '08_daily_challenge_mobile.png') });

  assert.equal(pageErrors.length, 0, 'Zero uncaught page errors: ' + pageErrors.join('; '));
  await mobContext.close();
  await context.close();
  console.log('PASS v197: PWA, OG, Preview Auth Wall, Public B50 Preview, Canvas 15M/VRAM, Daily DeepChallenge, Copy Button & 3-Step Guide Dialog verified across desktop + mobile.');
} finally {
  if (browser) await browser.close();
  server.close();
  globalThis.fetch = origFetch;
  DB.close();
}
