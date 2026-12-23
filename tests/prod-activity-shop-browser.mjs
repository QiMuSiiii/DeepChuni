import assert from 'node:assert/strict';
import http from 'node:http';
import path from 'node:path';
import os from 'node:os';
import { mkdtempSync, rmSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import cfApp from '../deploy/cloudflare/app.mjs';
import { adminConsole } from '../deploy/cloudflare/admin-console.mjs';
import { localDB } from '../scripts/local-db.mjs';
import { jacketAssets90 } from '../scripts/jacket-assets90.mjs';
import { localImageBucket100 } from '../scripts/social-bucket100.mjs';

const SHOT_DIR = process.env.PROD_SHOT_DIR || '';
const tmpDir = mkdtempSync(path.join(os.tmpdir(), 'dc-prod-activity-'));
const publicDir = fileURLToPath(new URL('../deploy/cloudflare/public', import.meta.url));
const baseJacketAssets = jacketAssets90(new URL('../src/assets/jackets90/', import.meta.url));

const ASSETS = {
  async fetch(req) {
    const u = new URL(req.url);
    if (u.pathname.startsWith('/_bundled/') || u.pathname === '/index.html' || u.pathname === '/app.js' || u.pathname === '/app.css') {
      try {
        return new Response(await readFile(path.join(publicDir, u.pathname.replace(/^\//, ''))), { status: 200 });
      } catch {}
    }
    return baseJacketAssets.fetch(req);
  }
};

const DB = localDB(path.join(tmpDir, 'prod.sqlite'));
const SOCIAL_IMAGES = localImageBucket100(path.join(tmpDir, 'r2'));
const env = {
  DB,
  SOCIAL_IMAGES,
  ASSETS,
  DATA_KEY: '67'.repeat(32),
  ADMIN_TOKEN: 'prod-activity-admin-token-2026',
  ENVIRONMENT: 'production'
  // Intentionally NO DEV_SITE!
};

async function routeFetch(request) {
  const u = new URL(request.url);
  const ctx = { waitUntil(p) { p?.catch?.(() => {}); }, passThroughOnException() {} };
  if (u.pathname === '/admin' || u.pathname.startsWith('/admin/') || u.pathname.startsWith('/api/admin/')) {
    const res = await adminConsole(request, env, ctx);
    if (res) return res;
  }
  return cfApp.fetch(request, env, ctx);
}

const server = http.createServer(async (nodeReq, nodeRes) => {
  try {
    const chunks = [];
    for await (const ch of nodeReq) chunks.push(ch);
    const bodyBuf = chunks.length ? Buffer.concat(chunks) : undefined;
    const h = new Headers();
    for (const [k, v] of Object.entries(nodeReq.headers)) {
      if (v !== undefined) h.set(k, Array.isArray(v) ? v.join(', ') : v);
    }
    const urlStr = 'http://127.0.0.1:' + server.address().port + nodeReq.url;
    const init = { method: nodeReq.method, headers: h };
    if (!['GET', 'HEAD'].includes(nodeReq.method) && bodyBuf) {
      init.body = bodyBuf;
      init.duplex = 'half';
    }
    const wRes = await routeFetch(new Request(urlStr, init));
    nodeRes.statusCode = wRes.status;
    wRes.headers.forEach((v, k) => {
      if (k.toLowerCase() === 'content-length') return;
      if (k.toLowerCase() === 'set-cookie') nodeRes.setHeader(k, v.replace(/;\s*Secure/gi, ''));
      else nodeRes.setHeader(k, v);
    });
    nodeRes.end(Buffer.from(await wRes.arrayBuffer()));
  } catch (err) {
    nodeRes.statusCode = 500;
    nodeRes.end(String(err?.stack || err));
  }
});

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const baseUrl = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({
  channel: process.env.CHROMIUM_CHANNEL || (process.platform === 'win32' ? 'chrome' : undefined),
  headless: true
});

async function apiReq(reqPath, method = 'GET', body = undefined, cookie = '') {
  const headers = { Origin: baseUrl };
  if (cookie) headers.Cookie = cookie;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(baseUrl + reqPath, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  const sc = res.headers.get('set-cookie') || '';
  return { status: res.status, json, text, cookie: sc.split(';')[0] || '' };
}

try {
  if (SHOT_DIR) await mkdir(SHOT_DIR, { recursive: true });

  // Seed 1 challenge + 1 site trophy + 1 shop item via production admin API
  const adminLogin = await apiReq('/api/admin/console/login', 'POST', { token: env.ADMIN_TOKEN });
  assert.equal(adminLogin.status, 200, 'prod admin login failed');
  const adminCookie = adminLogin.cookie;

  const itemTrophy = await apiReq('/api/admin/console/collectibles', 'POST', {
    type: 'site_trophy',
    name: '星辉开拓者',
    description: '正式站活动与商店首发限定站内称号',
    plateTone: 'rainbow',
    fxPreset: 'holo-prism',
    rarity: 'legendary',
    sourceTag: 'shop',
    duplicateRefund: 50
  }, adminCookie);
  assert.equal(itemTrophy.status, 201, 'create trophy item failed: ' + itemTrophy.text);

  const listing = await apiReq('/api/admin/console/shop', 'POST', {
    itemId: itemTrophy.json.item.id,
    price: 10,
    stock: 99,
    active: true,
    sortOrder: 1
  }, adminCookie);
  assert.equal(listing.status, 201, 'create shop listing failed: ' + listing.text);

  const songsRes = await apiReq('/api/admin/console/challenges/songs?q=', 'GET', undefined, adminCookie);
  const pickSongs = (songsRes.json.songs || []).slice(0, 2);
  assert.ok(pickSongs.length >= 2, 'need at least 2 catalog songs');
  const chCreate = await apiReq('/api/admin/console/challenges', 'POST', {
    title: '第一期 · 正式站连打挑战',
    description: '连续打出两首指定谱面即可自动解锁奖励',
    status: 'active',
    songs: pickSongs.map(s => ({ id: s.id, difficulty: s.difficulties.find(d => d.difficulty === 3)?.difficulty ?? s.difficulties[0].difficulty })),
    tiers: [
      { id: 't1', name: '达成赏', minTotalScore: 2000000, minPerSongScore: 990000, minLamp: '', reward: '+30 企鹅币', currencyAmount: 30, collectibleIds: [] }
    ]
  }, adminCookie);
  assert.equal(chCreate.status, 201, 'create challenge failed: ' + chCreate.text);

  // Verify /api/teams is 404 on prod
  assert.equal((await apiReq('/api/teams')).status, 404, '/api/teams must return 404 on prod');
  assert.equal((await apiReq('/api/teams/leaderboard')).status, 404, '/api/teams/leaderboard must return 404 on prod');

  // Verify all 30 Xmas studio trophies are pre-seeded in Admin Vault ONLY, and ZERO are exposed on frontend APIs
  const XMAS_EXPECTED = [
    ['prism-snow', ['初雪降落时', '橱窗里的雪花球', '冰晶折射的圣夜', '星穹降雪时刻', '琉璃雪殿的回响', '圣夜星穹·万晶同辉']],
    ['rosegold-bell', ['晚风里的铃铛', '金色丝带系礼盒', '烛火映照圣堂', '瑰金星盘报佳音', '子夜十二声圣钟', '伯利恒星·圣颂终章']],
    ['mithril-pine', ['踏雪入冬林', '松枝上的银霜', '寒夜极渊松影', '秘银雪脊行者', '冻星划破极夜', '冬至秘银·霜刃绝巅']],
    ['crimson-holly', ['炉火边的新乐谱', '绯红冬青绕门环', '炽夜红绒华尔兹', '绯曜碎晶狂想曲', '红莲圣夜终幕前', '绯曜圣夜·烬火称王']],
    ['aurora-sleigh', ['极夜初现微光', '驯鹿踏过星轨', '极光漫过雪原', '圣夜流光之翼', '全息极夜协奏曲', '极光圣翼·圣夜传说']],
  ].flatMap(([style, names]) => names.map((name, idx) => ({ id: `xmas-${style}-${idx + 1}`, name })));
  const xmasNames = XMAS_EXPECTED.map(x => x.name);

  const adminVaultRes = await apiReq('/api/admin/console/collectibles', 'GET', undefined, adminCookie);
  assert.equal(adminVaultRes.status, 200, 'admin collectibles list failed');
  const adminVaultItems = adminVaultRes.json?.items || [];
  const adminXmasItems = adminVaultItems.filter(i => String(i.id || '').startsWith('xmas-'));
  assert.equal(adminXmasItems.length, 30, `Admin vault must contain all 30 xmas-* trophies, got ${adminXmasItems.length}`);
  for (const exp of XMAS_EXPECTED) {
    const found = adminXmasItems.find(i => i.id === exp.id);
    assert.ok(found, `Missing preset Xmas trophy in admin vault: ${exp.id}`);
    assert.equal(found.name, exp.name, `Preset Xmas trophy name mismatch for ${exp.id}`);
    assert.equal(found.type, 'site_trophy');
    assert.equal(found.sourceTag, 'challenge_exclusive');
    assert.equal(found.status, 'active');
  }

  const assertZeroXmasPayload = (label, res) => {
    assert.equal(res.status, 200, `${label} must return 200`);
    assert.ok(!/xmas-/i.test(res.text), `${label} must contain 0 xmas-* IDs`);
    for (const nm of xmasNames) {
      assert.ok(!res.text.includes(nm), `${label} must not leak Xmas trophy name: ${nm}`);
    }
  };
  assertZeroXmasPayload('guest /api/shop', await apiReq('/api/shop'));
  assertZeroXmasPayload('guest /api/challenges', await apiReq('/api/challenges'));
  assertZeroXmasPayload('guest /api/collectibles/me', await apiReq('/api/collectibles/me'));

  const pageErrors = [];

  // 1. Guest mode on production: Activity & Shop visible, exact 4 sub-tabs, no Team/dev leaks, Daily Check-in prompts login
  const guestCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const guestPage = await guestCtx.newPage();
  guestPage.on('pageerror', e => pageErrors.push('guest: ' + e.message));
  await guestPage.goto(baseUrl + '/', { waitUntil: 'networkidle' });
  await guestPage.waitForFunction(() => !document.body.classList.contains('app-loading') && typeof current !== 'undefined');

  const guestFlags = await guestPage.evaluate(() => ({
    isDev: typeof isDevSite === 'function' ? isDevSite() : null,
    actOn: typeof activityEconomyOn === 'function' ? activityEconomyOn() : null,
    hasDevAttr: Boolean(document.documentElement.dataset.deepchuniDev),
    hasDevBadge: Boolean(document.querySelector('#devSiteBadge')),
    homeEntryText: document.querySelector('#homeChallengeEntry')?.textContent || ''
  }));
  assert.equal(guestFlags.isDev, false);
  assert.equal(guestFlags.actOn, true);
  assert.equal(guestFlags.hasDevAttr, false);
  assert.equal(guestFlags.hasDevBadge, false);
  assert.doesNotMatch(guestFlags.homeEntryText, /Team|小队|测试站/);

  // Verify Leaderboard has zero Team tab & zero devBoardScope on prod
  await guestPage.locator('.tab[data-tab="leaderboard"]').click();
  await guestPage.locator('#leaderboardPage:not([hidden])').waitFor();
  assert.equal(await guestPage.locator('[data-lb-type="team"]').count(), 0, 'Prod leaderboard must not show Team tab');
  assert.equal(await guestPage.locator('#devBoardScope').count(), 0, 'Prod leaderboard must not show devBoardScope');

  // Open Activity & Shop in guest mode
  await guestPage.locator('#activityTabBtn').click();
  await guestPage.locator('#activityPage:not([hidden]) .ah-subtab').first().waitFor({ timeout: 15000 });
  const guestTabs = await guestPage.locator('#activityPage .ah-subtab').evaluateAll(els => els.map(e => [e.dataset.ahTab, e.textContent.trim()]));
  assert.deepEqual(guestTabs, [
    ['challenges', '挑战课题'],
    ['shop', '商店'],
    ['vault', '我的站内收藏品'],
    ['daily', '每日任务']
  ]);

  // Guest daily task tab: only 每日签到, prompts login
  await guestPage.locator('#activityPage [data-ah-tab="daily"]').click();
  assert.equal(await guestPage.locator('#activityPage .ah-daily-card').count(), 1, 'Daily tasks must contain ONLY daily check-in');
  const guestDailyText = await guestPage.locator('#activityPage .ah-daily-wrap').innerText();
  assert.match(guestDailyText, /每日签到/);
  assert.match(guestDailyText, /需要登录|登录后签到/);
  if (SHOT_DIR) await guestPage.screenshot({ path: path.join(SHOT_DIR, '06-prod-activity-daily-guest.png') });
  await guestCtx.close();
  console.log('✓ 1. Production guest mode verified (4 sub-tabs, login prompt on daily check-in, zero dev/Team leaks)');

  // 2. Logged-in user flow: Check-in (+10 coins) -> buy trophy in shop (10 coins) -> equip in 我的站内收藏品 -> verify zero overflow
  const reg = await apiReq('/api/auth/register', 'POST', { username: 'prod_player1', password: 'ProdPassword123!', displayName: '正式站测试玩家' });
  assert.ok([200, 201].includes(reg.status), 'register failed: ' + reg.text);
  const [uName, uVal] = reg.cookie.split('=');

  // Non-admin cannot access admin APIs
  assert.equal((await apiReq('/api/admin/console/challenges', 'GET', undefined, reg.cookie)).status, 403);
  assert.equal((await apiReq('/api/admin/console/collectibles', 'GET', undefined, reg.cookie)).status, 403);
  assert.equal((await apiReq('/api/admin/console/currency', 'GET', undefined, reg.cookie)).status, 403);

  // Logged-in new user also sees 0 xmas-* items on all frontend APIs
  assertZeroXmasPayload('user /api/shop', await apiReq('/api/shop', 'GET', undefined, reg.cookie));
  assertZeroXmasPayload('user /api/challenges', await apiReq('/api/challenges', 'GET', undefined, reg.cookie));
  assertZeroXmasPayload('user /api/collectibles/me', await apiReq('/api/collectibles/me', 'GET', undefined, reg.cookie));

  const userCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await userCtx.addCookies([{ name: uName, value: uVal, url: baseUrl }]);
  const userPage = await userCtx.newPage();
  userPage.on('pageerror', e => pageErrors.push('user: ' + e.message));

  await userPage.goto(baseUrl + '/', { waitUntil: 'networkidle' });
  await userPage.waitForFunction(() => !document.body.classList.contains('app-loading') && typeof siteUser !== 'undefined' && Boolean(siteUser));

  await userPage.locator('#activityTabBtn').click();
  await userPage.locator('#activityPage:not([hidden]) .ah-card').first().waitFor({ timeout: 15000 });
  if (SHOT_DIR) await userPage.screenshot({ path: path.join(SHOT_DIR, '01-prod-activity-challenges.png') });

  // Switch to Daily Tasks -> capture before check-in -> click check-in -> verify +10 balance & checked-in state -> capture after
  await userPage.locator('#activityPage [data-ah-tab="daily"]').click();
  await userPage.locator('[data-ah-daily-checkin]').waitFor();
  assert.equal(await userPage.locator('#activityPage .ah-daily-card').count(), 1, 'Only daily check-in card shown');
  assert.equal(await userPage.locator('.ah-coin-pill b').innerText(), '0');
  if (SHOT_DIR) await userPage.screenshot({ path: path.join(SHOT_DIR, '04-prod-activity-daily-before.png') });

  await userPage.locator('[data-ah-daily-checkin]').click();
  await userPage.locator('[data-ah-daily-checkin-done]').waitFor();
  assert.equal(await userPage.locator('.ah-coin-pill b').innerText(), '10', 'Coin balance pill must update immediately to 10');
  assert.match(await userPage.locator('.ah-daily-card').innerText(), /今日已签到/);
  if (SHOT_DIR) await userPage.screenshot({ path: path.join(SHOT_DIR, '05-prod-activity-daily-after.png') });

  // Verify ledger modal shows 每日签到 +10
  await userPage.locator('.ah-coin-pill').click();
  await userPage.locator('#activityLedgerDialog[open]').waitFor();
  assert.match(await userPage.locator('#activityLedgerDialog').innerText(), /每日签到[\s\S]*\+10/);
  await userPage.keyboard.press('Escape');

  // Shop tab -> screenshot -> buy trophy with 10 coins -> Vault tab -> equip -> screenshot
  await userPage.locator('#activityPage [data-ah-tab="shop"]').click();
  await userPage.locator('#activityPage .ah-item-card').first().waitFor();
  if (SHOT_DIR) await userPage.screenshot({ path: path.join(SHOT_DIR, '02-prod-activity-shop.png') });

  await userPage.locator('[data-ah-buy]').first().click();
  await userPage.locator('[data-ah-buy-confirm]').first().click();
  await userPage.waitForFunction(() => (document.querySelector('.ah-coin-pill b')?.textContent || '').trim() === '0');

  await userPage.locator('#activityPage [data-ah-tab="vault"]').click();
  await userPage.locator('[data-ah-equip]').first().waitFor();
  await userPage.locator('[data-ah-equip]').first().click();
  await userPage.waitForFunction(() => (document.querySelector('[data-ah-equip]')?.textContent || '').trim() === '卸下');
  if (SHOT_DIR) await userPage.screenshot({ path: path.join(SHOT_DIR, '03-prod-activity-vault.png') });

  // Confirm ZERO Xmas trophy names appear anywhere on frontend Activity Hub pages
  for (const sub of ['challenges', 'shop', 'vault', 'daily']) {
    await userPage.locator(`#activityPage [data-ah-tab="${sub}"]`).click();
    await userPage.waitForTimeout(80);
    const bodyText = await userPage.locator('#activityPage').innerText();
    for (const nm of xmasNames) {
      assert.ok(!bodyText.includes(nm), `Frontend activity/${sub} must not display Xmas trophy "${nm}"`);
    }
  }

  // Mobile 320px & 390px check across all 4 sub-tabs
  for (const [w, h] of [[390, 844], [320, 568]]) {
    await userPage.setViewportSize({ width: w, height: h });
    for (const sub of ['challenges', 'shop', 'vault', 'daily']) {
      await userPage.locator(`#activityPage [data-ah-tab="${sub}"]`).click();
      await userPage.waitForTimeout(120);
      const ov = await userPage.evaluate(() => Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth));
      assert.equal(ov, 0, `Mobile ${w}x${h} ${sub} must have zero horizontal overflow`);
    }
  }
  await userCtx.close();
  console.log('✓ 2. Production logged-in flow verified (daily check-in +10, shop buy, vault equip, 320/390/1440 zero overflow)');

  // 3. Production Admin Console: challenges + collectibles + currency/check-in stats + 30 Xmas studio canvases, zero Team / dev banner
  const adminCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const [acName, acVal] = adminCookie.split('=');
  await adminCtx.addCookies([{ name: acName, value: acVal, url: baseUrl }]);
  const adminPage = await adminCtx.newPage();
  adminPage.on('pageerror', e => pageErrors.push('admin: ' + e.message));

  await adminPage.goto(baseUrl + '/admin', { waitUntil: 'networkidle' });
  await adminPage.locator('#console:not([hidden])').waitFor({ timeout: 15000 });
  const envText = await adminPage.locator('.environment').innerText();
  assert.doesNotMatch(envText, /测试站|dev\.deepchuni/, 'Prod admin header must stay deepchuni.xyz');
  const adminNavTexts = await adminPage.locator('nav[aria-label="后台栏目"] button:not([hidden])').allInnerTexts();
  assert.ok(adminNavTexts.some(t => t.includes('挑战课题')), 'Prod admin must show 挑战课题');
  assert.ok(adminNavTexts.some(t => t.includes('收藏品与商店')), 'Prod admin must show 收藏品与商店');
  assert.ok(!adminNavTexts.some(t => /team|小队/i.test(t)), 'Prod admin must NOT show Team');

  await adminPage.locator('#navChallengesBtn').click();
  await adminPage.locator('.ch-admin-card').first().waitFor({ timeout: 10000 });
  if (SHOT_DIR) await adminPage.screenshot({ path: path.join(SHOT_DIR, '07-prod-admin-challenges.png') });

  // Verify "从收藏品库选择" dialog inside challenge editor renders all 30 xmas-* as crisp xmas-studio canvases (zero Prism fallback)
  await adminPage.locator('#chAdminCreateBtn').click();
  await adminPage.locator('#challengeEditorDialog[open]').waitFor({ timeout: 10000 });
  await adminPage.locator('#chTierList [data-pick]').first().click();
  await adminPage.locator('dialog.vault-dialog[open] .vault-options label').first().waitFor({ timeout: 10000 });
  await adminPage.locator('dialog.vault-dialog[open] .vault-filters input[name="query"]').fill('xmas-');
  await adminPage.waitForFunction(
    () => document.querySelectorAll('dialog.vault-dialog[open] .vault-options canvas.dc-st-xmas-canvas[data-xmas-painted="1"]').length === 30,
    { timeout: 10000 }
  );
  await adminPage.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));

  const pickerReport = await adminPage.evaluate(() => {
    const labels = [...document.querySelectorAll('dialog.vault-dialog[open] .vault-options label.vault-check')];
    return labels.map(lbl => {
      const id = lbl.querySelector('input')?.value || '';
      const host = lbl.querySelector('.dc-site-trophy');
      const cv = lbl.querySelector('canvas.dc-st-xmas-canvas');
      const rect = cv ? cv.getBoundingClientRect() : { width: 0, height: 0 };
      let nonZero = 0;
      if (cv && cv.width > 0 && cv.height > 0) {
        const d = cv.getContext('2d').getImageData(
          Math.floor(cv.width * 0.2),
          Math.floor(cv.height * 0.2),
          Math.min(160, Math.floor(cv.width * 0.6)),
          Math.min(50, Math.floor(cv.height * 0.6))
        ).data;
        for (let i = 3; i < d.length; i += 4) if (d[i] > 0) nonZero++;
      }
      return {
        id,
        theme: host?.dataset?.trophyTheme || '',
        renderer: host?.dataset?.trophyRenderer || '',
        painted: cv?.dataset?.xmasPainted === '1',
        cw: cv?.width || 0,
        ch: cv?.height || 0,
        cssW: rect.width,
        cssH: rect.height,
        nonZero
      };
    });
  });
  assert.equal(pickerReport.length, 30, 'Vault picker filtered by xmas- must show all 30 items');
  for (const row of pickerReport) {
    assert.equal(row.theme, 'xmas', `Picker ${row.id} must have theme=xmas (NOT prism)`);
    assert.equal(row.renderer, 'xmas-studio', `Picker ${row.id} must have renderer=xmas-studio`);
    assert.equal(row.painted, true, `Picker ${row.id} canvas must be painted`);
    assert.ok(row.cw > 0 && row.ch > 0, `Picker ${row.id} canvas backing size > 0 (${row.cw}x${row.ch})`);
    assert.ok(row.cssW > 100 && row.cssH > 10, `Picker ${row.id} visible size > 0 (${row.cssW}x${row.cssH})`);
    assert.ok(row.nonZero > 200, `Picker ${row.id} canvas must not be blank (nonZero=${row.nonZero})`);
  }
  if (SHOT_DIR) await adminPage.screenshot({ path: path.join(SHOT_DIR, '11-prod-admin-xmas-picker.png') });
  await adminPage.locator('dialog.vault-dialog[open] .dialog-heading button').click();
  await adminPage.locator('#challengeEditorDialog [data-ch-close]').first().click();

  await adminPage.locator('#navCollectiblesBtn').click();
  await adminPage.locator('.vault-grid article').first().waitFor({ timeout: 10000 });
  if (SHOT_DIR) await adminPage.screenshot({ path: path.join(SHOT_DIR, '08-prod-admin-collectibles.png') });

  // Verify all 30 Xmas trophies in Admin Collectibles Vault & Live 3-Scale Preview
  await adminPage.locator('.vault-filters input[name="query"]').fill('xmas-');
  await adminPage.waitForFunction(
    () => document.querySelectorAll('.vault-grid canvas.dc-st-xmas-canvas[data-xmas-painted="1"]').length === 30,
    { timeout: 10000 }
  );
  // Click Edit on xmas-aurora-sleigh-6 to verify 3-scale live preview also renders xmas-studio canvases
  await adminPage.locator('.vault-grid article[data-item="xmas-aurora-sleigh-6"] [data-edit]').click();
  await adminPage.waitForFunction(
    () => document.querySelectorAll('.vault-scenes canvas.dc-st-xmas-canvas[data-xmas-painted="1"]').length === 3,
    { timeout: 10000 }
  );
  await adminPage.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));

  const libraryReport = await adminPage.evaluate(() => {
    const check = (el, id) => {
      const host = el.querySelector('.dc-site-trophy');
      const cv = el.querySelector('canvas.dc-st-xmas-canvas');
      const rect = cv ? cv.getBoundingClientRect() : { width: 0, height: 0 };
      let nonZero = 0;
      if (cv && cv.width > 0 && cv.height > 0) {
        const d = cv.getContext('2d').getImageData(
          Math.floor(cv.width * 0.2),
          Math.floor(cv.height * 0.2),
          Math.min(160, Math.floor(cv.width * 0.6)),
          Math.min(50, Math.floor(cv.height * 0.6))
        ).data;
        for (let i = 3; i < d.length; i += 4) if (d[i] > 0) nonZero++;
      }
      return { id, theme: host?.dataset?.trophyTheme || '', renderer: host?.dataset?.trophyRenderer || '', painted: cv?.dataset?.xmasPainted === '1', cw: cv?.width || 0, ch: cv?.height || 0, cssW: rect.width, cssH: rect.height, nonZero };
    };
    return {
      grid: [...document.querySelectorAll('.vault-grid article')].map(a => check(a, a.dataset.item)),
      preview: [...document.querySelectorAll('.vault-scenes .vault-slice')].map((s, idx) => check(s, 'preview-' + idx))
    };
  });
  assert.equal(libraryReport.grid.length, 30, 'Admin vault grid filtered by xmas- must render all 30 items');
  for (const row of [...libraryReport.grid, ...libraryReport.preview]) {
    assert.equal(row.theme, 'xmas', `Vault ${row.id} must have theme=xmas`);
    assert.equal(row.renderer, 'xmas-studio', `Vault ${row.id} must have renderer=xmas-studio`);
    assert.equal(row.painted, true, `Vault ${row.id} canvas must be painted`);
    assert.ok(row.cw > 0 && row.ch > 0 && row.cssW > 100 && row.cssH > 10, `Vault ${row.id} dimensions valid`);
    assert.ok(row.nonZero > 200, `Vault ${row.id} canvas non-blank (${row.nonZero})`);
  }
  await adminPage.evaluate(() => {
    const panel = document.querySelector('.vault-grid')?.closest('section.panel');
    if (panel) window.scrollTo(0, Math.max(0, panel.getBoundingClientRect().top + window.scrollY - 76));
  });
  await adminPage.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  if (SHOT_DIR) await adminPage.screenshot({ path: path.join(SHOT_DIR, '10-prod-admin-xmas-library.png') });

  await adminPage.locator('[data-vault-tab="currency"]').click();
  await adminPage.locator('#adminCheckinSummaryPanel').waitFor({ timeout: 10000 });
  const curText = await adminPage.locator('#content').innerText();
  assert.match(curText, /每日签到统计/);
  assert.match(curText, /daily_checkin/);
  assert.match(curText, /正式站测试玩家|prod_player1/);
  if (SHOT_DIR) await adminPage.screenshot({ path: path.join(SHOT_DIR, '09-prod-admin-currency-checkin.png') });

  await adminCtx.close();
  assert.deepEqual(pageErrors, [], 'Zero page errors expected: ' + pageErrors.join('; '));
  console.log('✓ 3. Production Admin Console verified (challenges, 30 Xmas studio canvases in vault + picker + 3-scale preview, currency + daily check-in stats, zero Team/dev leaks)');
  console.log('ALL PROD ACTIVITY + SHOP + DAILY CHECK-IN + ADMIN XMAS TESTS PASSED!');
} finally {
  await browser.close();
  server.close();
  DB.close();
  try { rmSync(tmpDir, { recursive: true, force: true }); } catch {}
}
