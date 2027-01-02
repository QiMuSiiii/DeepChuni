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
  const seriesPath='/api/admin/console/collectibles/series';
  const createSeries = async name => apiReq(seriesPath,'POST',{name},adminCookie);
  const seriesRes = await createSeries('星辉纪念');
  assert.equal(seriesRes.status,201,seriesRes.text);
  const seriesId = seriesRes.json.series.id;
  assert.equal((await createSeries(' 星辉纪念 ')).status,409);
  assert.equal((await createSeries('未分系列')).status,400);
  assert.equal((await createSeries('暂未公开的系列')).status,201);

  const itemTrophy = await apiReq('/api/admin/console/collectibles', 'POST', {
    type: 'site_trophy',
    name: '星辉开拓者',
    seriesId,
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
    price: 2,
    stock: 99,
    active: true,
    sortOrder: 1
  }, adminCookie);
  assert.equal(listing.status, 201, 'create shop listing failed: ' + listing.text);
  const addListing = async (name,sortOrder,extra={})=>{
    const item=await apiReq('/api/admin/console/collectibles','POST',{type:'profile_badge',name,...extra},adminCookie);
    assert.equal(item.status,201,item.text);
    const res=await apiReq('/api/admin/console/shop','POST',{itemId:item.json.item.id,price:10,active:true,sortOrder},adminCookie);
    assert.equal(res.status,201,res.text);
  };
  await addListing('单独的徽章',2);
  await addListing('星辉徽章',3,{seriesId});
  await addListing('南极特快',4,{type:'site_trophy',plateTone:'shop-cg-01'});
  const shopData=await apiReq('/api/shop');
  assert.ok(!shopData.text.includes('暂未公开的系列'));
  assert.equal(shopData.json.listings[0].item.seriesName,'星辉纪念');
  assert.equal(shopData.json.listings.at(-1).item.seriesName,'大肥鹅的日常');

  const songsRes = await apiReq('/api/admin/console/challenges/songs?q=', 'GET', undefined, adminCookie);
  const pickSongs = (songsRes.json.songs || []).slice(0, 6);
  assert.ok(pickSongs.length >= 6, 'need at least 6 catalog songs');
  const multiLineDescInput = '第一行引言说明\r\n\r\n【游玩规则】\n· 连续打出两首指定谱面\n· 达成高档位可累计领取奖励';
  const multiLineDescExpected = '第一行引言说明\n\n【游玩规则】\n· 连续打出两首指定谱面\n· 达成高档位可累计领取奖励';
  const chCreate = await apiReq('/api/admin/console/challenges', 'POST', {
    title: '第一期 · 正式站连打挑战',
    description: multiLineDescInput,
    status: 'active',
    songs: pickSongs.slice(0, 2).map(s => ({ id: s.id, difficulty: s.difficulties.find(d => d.difficulty === 3)?.difficulty ?? s.difficulties[0].difficulty })),
    tiers: [
      { id: 't1', name: '达成赏', minTotalScore: 2000000, minPerSongScore: 990000, minLamp: '', reward: '+30 企鹅币', currencyAmount: 30, collectibleIds: [] }
    ]
  }, adminCookie);
  assert.equal(chCreate.status, 201, 'create challenge failed: ' + chCreate.text);
  assert.equal(chCreate.json.challenge?.description, multiLineDescExpected, 'Admin API must preserve \\n and normalize CRLF in challenge description');
  const publicChRes = await apiReq('/api/challenges');
  assert.equal(publicChRes.status, 200);
  const seededPublicCh = (publicChRes.json?.challenges || []).find(c => c.id === chCreate.json.id);
  assert.equal(seededPublicCh?.description, multiLineDescExpected, 'Public /api/challenges must preserve \\n in challenge description');

  // Seed a 4-song challenge covering all single-song requirement combinations (pool-level & tier-level object songRules)
  const reqPick = pickSongs.slice(2, 6).map(s => ({
    id: s.id,
    title: s.title,
    difficulty: s.difficulties.find(d => d.difficulty === 3)?.difficulty ?? s.difficulties[0].difficulty
  }));
  const reqKey0 = `${reqPick[0].id}:${reqPick[0].difficulty}`;
  const reqKey2 = `${reqPick[2].id}:${reqPick[2].difficulty}`;
  const reqKey3 = `${reqPick[3].id}:${reqPick[3].difficulty}`;
  const reqChCreate = await apiReq('/api/admin/console/challenges', 'POST', {
    title: '单曲要求完整展示测试课题',
    description: '验证曲目池单曲要求与档位级对象 songRules 在桌面与移动端清晰展示',
    status: 'active',
    songs: [
      { id: reqPick[0].id, difficulty: reqPick[0].difficulty, minScore: 1007500, minLamp: 'fullcombo' },
      { id: reqPick[1].id, difficulty: reqPick[1].difficulty, minScore: 1005000, minLamp: '' },
      { id: reqPick[2].id, difficulty: reqPick[2].difficulty, minScore: null, minLamp: 'alljustice' },
      { id: reqPick[3].id, difficulty: reqPick[3].difficulty, minScore: null, minLamp: '' }
    ],
    tiers: [
      {
        id: 't_base',
        name: 'SSS 达标',
        minTotalScore: 4020000,
        minPerSongScore: null,
        minLamp: '',
        songRules: {},
        reward: '+20 企鹅币',
        currencyAmount: 20,
        collectibleIds: []
      },
      {
        id: 't_top',
        name: 'SSS+【極】',
        minTotalScore: 4028500,
        minPerSongScore: null,
        minLamp: '',
        songRules: {
          [reqKey0]: { minScore: 1009000, minLamp: 'alljustice' },
          [reqKey2]: { minScore: null, minLamp: 'alljusticecritical' },
          [reqKey3]: { minScore: null, minLamp: '' }
        },
        reward: '+80 企鹅币',
        currencyAmount: 80,
        collectibleIds: []
      }
    ]
  }, adminCookie);
  assert.equal(reqChCreate.status, 201, 'create song-req challenge failed: ' + reqChCreate.text);
  const reqChallengeId = reqChCreate.json.id;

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
  assert.ok(adminVaultRes.json.series.some(s=>s.id===seriesId));
  const knownId=itemTrophy.json.item.id;
  const rejected=await apiReq(seriesPath+'/assign','PUT',{seriesId:null,itemIds:[knownId,'missing']},adminCookie);
  assert.equal(rejected.status,409,'a missing item must reject the entire update');
  assert.equal((await apiReq('/api/shop')).json.listings[0].item.seriesId,seriesId);
  assert.equal((await apiReq(seriesPath+'/assign','PUT',{seriesId:'missing',itemIds:[knownId]},adminCookie)).status,409);
  const adminXmasItems = adminVaultItems.filter(i => String(i.id || '').startsWith('xmas-'));
  assert.equal(adminXmasItems.length, 30, `Admin vault must contain all 30 xmas-* trophies, got ${adminXmasItems.length}`);
  for (const exp of XMAS_EXPECTED) {
    const found = adminXmasItems.find(i => i.id === exp.id);
    assert.ok(found, `Missing preset Xmas trophy in admin vault: ${exp.id}`);
    assert.equal(found.name, exp.name, `Preset Xmas trophy name mismatch for ${exp.id}`);
    assert.equal(found.plateTone, exp.id, `Preset Xmas trophy plateTone mismatch for ${exp.id}`);
    assert.equal(found.type, 'site_trophy');
    assert.equal(found.sourceTag, 'challenge_exclusive');
    assert.equal(found.status, 'active');
  }
  // Server rejects invalid xmas-* plateTone values
  for (const badTone of ['xmas-unknown-1', 'xmas-prism-snow-0', 'xmas-prism-snow-7']) {
    const badRes = await apiReq('/api/admin/console/collectibles', 'POST', {
      type: 'site_trophy',
      name: '非法圣诞底板',
      plateTone: badTone,
      fxPreset: 'none',
      rarity: 'common',
      sourceTag: 'general'
    }, adminCookie);
    assert.equal(badRes.status, 400, `Invalid plateTone ${badTone} must return 400`);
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
  await guestPage.locator('[data-ah-tab="shop"]').click();
  const seriesFilter=guestPage.locator('[data-ah-series="shopSeries"]');
  await seriesFilter.waitFor();
  assert.deepEqual(await guestPage.locator('.ah-item-name').allTextContents(),['星辉开拓者','星辉徽章','南极特快','单独的徽章']);
  await seriesFilter.selectOption(seriesId);
  assert.equal(await guestPage.locator('.ah-item-card').count(),2);
  await guestPage.locator('[data-ah-shop-cat="profile_badge"]').click();
  assert.equal(await guestPage.locator('.ah-item-name').innerText(),'星辉徽章');
  await guestCtx.close();
  console.log('✓ 1. Production guest mode verified (4 sub-tabs, login prompt on daily check-in, zero dev/Team leaks)');

  // 2. Logged-in user flow: Check-in (2-6 coins) -> buy trophy in shop (2 coins) -> equip in 我的站内收藏品 -> verify zero overflow
  const reg = await apiReq('/api/auth/register', 'POST', { username: 'prod_player1', password: 'ProdPassword123!', displayName: '正式站测试玩家' });
  assert.ok([200, 201].includes(reg.status), 'register failed: ' + reg.text);
  const [uName, uVal] = reg.cookie.split('=');

  // Non-admin cannot access admin APIs
  assert.equal((await apiReq('/api/admin/console/challenges', 'GET', undefined, reg.cookie)).status, 403);
  assert.equal((await apiReq('/api/admin/console/collectibles', 'GET', undefined, reg.cookie)).status, 403);
  assert.equal((await apiReq(seriesPath,'POST',{name:'禁止'},reg.cookie)).status,403);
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
  await userPage.locator('#activityPage:not([hidden]) .ah-course-nav .ah-course-tab').first().waitFor({ timeout: 15000 });
  const courseTabsMeta = await userPage.locator('#activityPage .ah-course-nav .ah-course-tab').evaluateAll(els =>
    els.map(e => ({ id: e.dataset.ahCourse, title: e.querySelector('.ah-course-tab-title')?.textContent?.trim() || '', selected: e.getAttribute('aria-selected') }))
  );
  assert.equal(courseTabsMeta.length, 2, 'Challenges submenu must list both seeded courses');
  assert.ok(courseTabsMeta.some(t => t.id === chCreate.json.id && t.title === '第一期 · 正式站连打挑战'), 'Submenu must show course 1 title');
  assert.ok(courseTabsMeta.some(t => t.id === reqChallengeId && t.title === '单曲要求完整展示测试课题'), 'Submenu must show course 2 title');
  assert.equal(await userPage.locator('#activityPage .ah-card').count(), 1, 'Focused course panel shows only the selected course');
  // Select course 1 via the submenu and verify sections (说明 / 组曲 / 各档位 / 通关墙) + multi-line description
  await userPage.locator(`#activityPage .ah-course-tab[data-ah-course="${chCreate.json.id}"]`).click();
  await userPage.locator(`#activityPage .ah-card[data-ah-ch-card="${chCreate.json.id}"]`).waitFor({ timeout: 10000 });
  const sectionTitles = await userPage.locator('#activityPage .ah-section-head h4').allTextContents();
  assert.deepEqual(sectionTitles.map(s => s.trim()), ['课题说明', '组曲', '各档位'], 'Course detail must list 说明, 组曲, 各档位');
  assert.equal(await userPage.locator('#activityPage .ah-wall').isVisible(), true, 'Clear wall must be visible for the selected course');
  const cardDescMetrics = await userPage.evaluate(chId => {
    const card = document.querySelector(`#activityPage .ah-card[data-ah-ch-card="${chId}"]`);
    const desc = card?.querySelector('.ah-challenge-desc');
    if (!card || !desc) return null;
    const cs = getComputedStyle(desc);
    const dr = desc.getBoundingClientRect();
    const cr = card.getBoundingClientRect();
    const lh = parseFloat(cs.lineHeight) || 18;
    return {
      whiteSpace: cs.whiteSpace,
      overflowWrap: cs.overflowWrap,
      height: dr.height,
      lineHeight: lh,
      overflowCardRight: dr.right > cr.right + 1,
      text: desc.textContent || ''
    };
  }, chCreate.json.id);
  assert.ok(cardDescMetrics, 'Challenge card description element must render');
  assert.equal(cardDescMetrics.whiteSpace, 'pre-wrap', 'Challenge card description must use white-space: pre-wrap');
  assert.equal(cardDescMetrics.overflowWrap, 'anywhere', 'Challenge card description must use overflow-wrap: anywhere');
  assert.ok(cardDescMetrics.text.includes('\n'), 'Challenge card description textContent must retain \\n');
  assert.ok(cardDescMetrics.height >= cardDescMetrics.lineHeight * 3.5, `Multi-line challenge description height (${cardDescMetrics.height}px) must be clearly taller than single line (lh=${cardDescMetrics.lineHeight}px)`);
  assert.equal(cardDescMetrics.overflowCardRight, false, 'Challenge card description must not overflow card right edge');
  if (SHOT_DIR) await userPage.screenshot({ path: path.join(SHOT_DIR, '01-prod-activity-challenges.png') });

  // Verify pool-level & tier-level (object songRules) single-song requirements on Desktop (1440px) & Mobile (390px)
  const verifySongReqsAt = async (label, vw, vh) => {
    await userPage.setViewportSize({ width: vw, height: vh });
    await userPage.waitForTimeout(100);
    const report = await userPage.evaluate(chId => {
      const card = document.querySelector(`#activityPage .ah-card[data-ah-ch-card="${chId}"]`);
      if (!card) return null;
      const songs = [...card.querySelectorAll('.ah-song')].map(el => {
        const cardRect = el.getBoundingClientRect();
        const badges = [...el.querySelectorAll('.ah-req-badge')].map(b => {
          const r = b.getBoundingClientRect();
          return {
            text: b.textContent.trim(),
            cls: b.className,
            visible: r.width > 0 && r.height > 0,
            withinSong: r.left >= cardRect.left - 1 && r.right <= cardRect.right + 1 && r.bottom <= cardRect.bottom + 1
          };
        });
        return {
          title: el.querySelector('.ah-song-title')?.textContent?.trim() || '',
          badges
        };
      });
      const tiers = [...card.querySelectorAll('.ah-tier')].map(el => {
        const condEl = el.querySelector('.ah-tier-cond');
        const condRect = condEl ? condEl.getBoundingClientRect() : null;
        const songRules = [...el.querySelectorAll('.ah-tier-cond .ah-tier-rule.is-song-rule')].map(r => {
          const rect = r.getBoundingClientRect();
          const cs = getComputedStyle(r);
          const lineHeight = parseFloat(cs.lineHeight) || (parseFloat(cs.fontSize) * 1.45);
          return {
            text: r.textContent.trim(),
            height: rect.height,
            lineHeight,
            withinCond: Boolean(condRect && rect.left >= condRect.left - 1 && rect.right <= condRect.right + 1)
          };
        });
        return {
          name: el.querySelector('.ah-tier-name')?.textContent?.trim() || '',
          cond: condEl?.textContent?.trim() || '',
          songRules
        };
      });
      return {
        songs,
        tiers,
        overflowX: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth)
      };
    }, reqChallengeId);
    assert.ok(report, `[${label}] Song-req challenge card must render`);
    assert.equal(report.overflowX, 0, `[${label}] Zero horizontal overflow expected`);
    assert.equal(report.songs.length, 4, `[${label}] Expected 4 songs in song-req challenge`);

    // Song 1: minScore + minLamp -> ≥ 1,007,500 and FC
    assert.deepEqual(report.songs[0].badges.map(b => b.text), ['≥ 1,007,500', 'FC'], `[${label}] Song 1 badges`);
    // Song 2: minScore only -> ≥ 1,005,000
    assert.deepEqual(report.songs[1].badges.map(b => b.text), ['≥ 1,005,000'], `[${label}] Song 2 badges`);
    // Song 3: minLamp only -> AJ
    assert.deepEqual(report.songs[2].badges.map(b => b.text), ['AJ'], `[${label}] Song 3 badges`);
    // Song 4: unrestricted -> zero badges
    assert.deepEqual(report.songs[3].badges, [], `[${label}] Song 4 (unrestricted) must have zero extra req badges`);

    for (const [idx, s] of report.songs.entries()) {
      for (const b of s.badges) {
        assert.equal(b.visible, true, `[${label}] Song ${idx + 1} badge "${b.text}" must be visible`);
        assert.equal(b.withinSong, true, `[${label}] Song ${idx + 1} badge "${b.text}" must not be clipped outside song card`);
      }
    }

    const baseTier = report.tiers.find(t => t.name === 'SSS 达标');
    assert.equal(baseTier?.cond, '总分 ≥ 4,020,000', `[${label}] Base tier condition text`);

    const topTier = report.tiers.find(t => t.name === 'SSS+【極】');
    assert.ok(topTier, `[${label}] Top tier must render`);
    assert.ok(topTier.cond.includes('总分 ≥ 4,028,500'), `[${label}] Top tier total score: ${topTier.cond}`);
    assert.ok(topTier.cond.includes(`${reqPick[0].title} ≥ 1,009,000 AJ`), `[${label}] Top tier songRule 1: ${topTier.cond}`);
    assert.ok(topTier.cond.includes(`${reqPick[2].title} AJC`), `[${label}] Top tier songRule 3: ${topTier.cond}`);
    assert.ok(!topTier.cond.includes(reqPick[3].title), `[${label}] Empty songRule for song 4 must NOT appear: ${topTier.cond}`);
    assert.equal(topTier.songRules.length, 2, `[${label}] Top tier must render 2 songRule spans`);
    assert.deepEqual(
      topTier.songRules.map(sr => sr.text),
      [`${reqPick[0].title} ≥ 1,009,000 AJ`, `${reqPick[2].title} AJC`],
      `[${label}] Top tier songRule texts`
    );
    for (const sr of topTier.songRules) {
      assert.ok(
        sr.height <= sr.lineHeight + 2,
        `[${label}] songRule "${sr.text}" must stay on a single line (height=${sr.height.toFixed(2)}, lineHeight=${sr.lineHeight.toFixed(2)})`
      );
      assert.equal(sr.withinCond, true, `[${label}] songRule "${sr.text}" must stay within tier condition bounds`);
    }
  };

  // Switch to the 4-song requirement course via the Course Submenu, then verify across Desktop & Mobile
  await userPage.locator(`#activityPage .ah-course-tab[data-ah-course="${reqChallengeId}"]`).click();
  await userPage.locator(`#activityPage .ah-card[data-ah-ch-card="${reqChallengeId}"]`).waitFor({ timeout: 10000 });
  await verifySongReqsAt('desktop-1440', 1440, 900);
  await verifySongReqsAt('mobile-390', 390, 844);

  // Check the card itself so viewport clipping cannot mask unreadable challenge text.
  const escapedText = await userPage.locator('#activityPage .ah-card').first().evaluate(card => {
    const copy = card.cloneNode(true);
    card.after(copy);
    const note = document.createElement('span');
    note.className = 'ah-pill';
    copy.querySelector('.ah-card-foot .ah-card-desc').append(note);
    const fields = [note, ...copy.querySelectorAll('.ah-card-title, .ah-tier-name, .ah-reward-chip')];
    for (const field of fields) field.textContent = 'W'.repeat(48);
    const overflow = fields.filter(field => field.scrollWidth > field.clientWidth ||
      field.getBoundingClientRect().right > field.parentElement.getBoundingClientRect().right + 1);
    copy.remove();
    return overflow.map(field => field.className);
  });
  assert.deepEqual(escapedText, [], '390px: unbroken titles, tier names, rewards and review notes must fit');

  // Verify Clean theme (light & dark) keeps single-song requirement badges visible with zero clipping/overflow
  await userPage.evaluate(async () => {
    window.DeepChuniCleanUI174?.setStyle('clean');
    if (typeof ensureCss198 === 'function') await ensureCss198('clean', 'cleanUiCss198');
  });
  for (const scheme of ['light', 'dark']) {
    await userPage.evaluate(sch => {
      window.DeepChuniCleanUI174?.setScheme(sch);
    }, scheme);
    await verifySongReqsAt(`clean-${scheme}-1440`, 1440, 900);
    await verifySongReqsAt(`clean-${scheme}-390`, 390, 844);
  }
  await userPage.evaluate(() => {
    window.DeepChuniCleanUI174?.setStyle('classic');
  });
  await userPage.setViewportSize({ width: 1440, height: 900 });

  // Verify proof upload dialog tier dropdown also includes tier-level songRules
  await userPage.locator(`#activityPage .ah-card[data-ah-ch-card="${reqChallengeId}"] [data-ah-proof]`).click();
  await userPage.locator('#activityProofDialog[open]').waitFor();
  const proofTierTexts = await userPage.locator('#ahProofTier option').allTextContents();
  const topProofOpt = proofTierTexts.find(t => t.includes('SSS+【極】')) || '';
  assert.ok(topProofOpt.includes(`${reqPick[0].title} ≥ 1,009,000 AJ`), 'Proof dialog must show tier songRule 1: ' + topProofOpt);
  assert.ok(topProofOpt.includes(`${reqPick[2].title} AJC`), 'Proof dialog must show tier songRule 3: ' + topProofOpt);
  assert.ok(!topProofOpt.includes(reqPick[3].title), 'Proof dialog must skip empty songRule: ' + topProofOpt);
  await userPage.keyboard.press('Escape');

  // Verify legacy challenges.js dialog chunk also renders pool-level req badges & object songRules cleanly (desktop & 390px mobile)
  await userPage.evaluate(async () => {
    await ensureChunk198('challenges');
    await window.openChallengesDialog();
  });
  await userPage.locator(`#challengesDialog[open] .ch-card[data-challenge-id="${reqChallengeId}"]`).waitFor({ timeout: 10000 });
  const verifyLegacyAt = async (label, vw, vh) => {
    await userPage.setViewportSize({ width: vw, height: vh });
    await userPage.waitForTimeout(100);
    const legacyReport = await userPage.evaluate(chId => {
      const card = document.querySelector(`#challengesDialog .ch-card[data-challenge-id="${chId}"]`);
      if (!card) return null;
      const songs = [...card.querySelectorAll('.ch-song-item')].map(el => [...el.querySelectorAll('.ch-song-req')].map(b => b.textContent.trim()));
      const tiers = [...card.querySelectorAll('.ch-tier-row')].map(el => {
        const condEl = el.querySelector('.ch-tier-cond');
        const condRect = condEl ? condEl.getBoundingClientRect() : null;
        const songRules = [...el.querySelectorAll('.ch-tier-cond .ch-tier-rule.is-song-rule')].map(r => {
          const rect = r.getBoundingClientRect();
          const cs = getComputedStyle(r);
          const lineHeight = parseFloat(cs.lineHeight) || (parseFloat(cs.fontSize) * 1.45);
          return {
            text: r.textContent.trim(),
            height: rect.height,
            lineHeight,
            withinCond: Boolean(condRect && rect.left >= condRect.left - 1 && rect.right <= condRect.right + 1)
          };
        });
        return {
          name: el.querySelector('.ch-tier-name')?.textContent?.trim() || '',
          cond: condEl?.textContent?.trim() || '',
          songRules
        };
      });
      return { songs, tiers };
    }, reqChallengeId);
    assert.ok(legacyReport, `[${label}] Legacy challenges dialog card must render`);
    assert.deepEqual(legacyReport.songs, [['≥ 1,007,500', 'FC'], ['≥ 1,005,000'], ['AJ'], []], `[${label}] Legacy dialog song pool req badges`);
    const legacyTop = legacyReport.tiers.find(t => t.name === 'SSS+【極】');
    assert.ok(legacyTop?.cond.includes('总分 ≥ 4,028,500'), `[${label}] Legacy dialog top tier total score`);
    assert.ok(legacyTop?.cond.includes(`${reqPick[0].title} ≥ 1,009,000 AJ`), `[${label}] Legacy dialog top tier songRule 1`);
    assert.ok(legacyTop?.cond.includes(`${reqPick[2].title} AJC`), `[${label}] Legacy dialog top tier songRule 3`);
    assert.ok(!legacyTop?.cond.includes(reqPick[3].title), `[${label}] Legacy dialog top tier skips empty songRule`);
    assert.equal(legacyTop.songRules.length, 2, `[${label}] Legacy dialog top tier must render 2 songRule spans`);
    for (const sr of legacyTop.songRules) {
      assert.ok(
        sr.height <= sr.lineHeight + 2,
        `[${label}] Legacy songRule "${sr.text}" must stay on a single line (height=${sr.height.toFixed(2)}, lineHeight=${sr.lineHeight.toFixed(2)})`
      );
      assert.equal(sr.withinCond, true, `[${label}] Legacy songRule "${sr.text}" must stay within tier condition bounds`);
    }
  };
  await verifyLegacyAt('legacy-desktop-1440', 1440, 900);
  await verifyLegacyAt('legacy-mobile-390', 390, 844);
  await userPage.setViewportSize({ width: 1440, height: 900 });
  await userPage.keyboard.press('Escape');
  console.log('✓ 2a. Challenge song pool & tier songRules verified at 1440px, 390px, Clean light/dark, proof dialog & legacy dialog');

  // Switch to Daily Tasks -> capture before check-in -> click check-in -> verify the balance & checked-in state -> capture after
  await userPage.locator('#activityPage [data-ah-tab="daily"]').click();
  await userPage.locator('[data-ah-daily-checkin]').waitFor();
  assert.equal(await userPage.locator('#activityPage .ah-daily-card').count(), 1, 'Only daily check-in card shown');
  assert.equal(await userPage.locator('.ah-coin-pill b').innerText(), '0');
  if (SHOT_DIR) await userPage.screenshot({ path: path.join(SHOT_DIR, '04-prod-activity-daily-before.png') });

  assert.match(await userPage.locator('.ah-daily-card').innerText(), /\+2～6 企鹅币[\s\S]*随机获得 2～6 企鹅币[\s\S]*每连续签到 7 天，额外获得 6 企鹅币[\s\S]*签到领企鹅币/);
  await userPage.locator('[data-ah-daily-checkin]').click();
  await userPage.locator('[data-ah-daily-checkin-done]').waitFor();
  const got = Number(await userPage.locator('.ah-coin-pill b').innerText());
  assert.ok(got >= 2 && got <= 6, 'Coin balance pill must update immediately, got ' + got);
  const doneText = await userPage.locator('.ah-daily-card').innerText();
  assert.match(doneText, /已连续签到 1 天，再签 6 天额外获得 6 企鹅币[\s\S]*今日已签到/);
  assert.ok(doneText.includes(`+${got} 企鹅币`) && doneText.includes(`获得 ${got} 企鹅币`), 'Card must show the received amount: ' + doneText);
  if (SHOT_DIR) await userPage.screenshot({ path: path.join(SHOT_DIR, '05-prod-activity-daily-after.png') });

  // Verify ledger modal shows 每日签到 with the received amount
  await userPage.locator('.ah-coin-pill').click();
  await userPage.locator('#activityLedgerDialog[open]').waitFor();
  assert.match(await userPage.locator('#activityLedgerDialog').innerText(), new RegExp('每日签到[\\s\\S]*\\+' + got));
  await userPage.keyboard.press('Escape');

  // Shop tab -> screenshot -> buy the 2-coin trophy -> Vault tab -> equip -> screenshot
  await userPage.locator('#activityPage [data-ah-tab="shop"]').click();
  await userPage.locator('#activityPage .ah-item-card').first().waitFor();
  await userPage.locator('[data-ah-series="shopSeries"]').selectOption(seriesId);
  if (SHOT_DIR) await userPage.screenshot({ path: path.join(SHOT_DIR, '02-prod-activity-shop.png') });

  await userPage.locator('[data-ah-buy]').first().click();
  await userPage.locator('[data-ah-buy-confirm]').first().click();
  await userPage.waitForFunction((left) => (document.querySelector('.ah-coin-pill b')?.textContent || '').trim() === String(left), got - 2);

  await userPage.locator('#activityPage [data-ah-tab="vault"]').click();
  await userPage.locator('[data-ah-equip]').first().waitFor();
  assert.match(await userPage.locator('.ah-series-title').first().innerText(),/星辉纪念/);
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
  console.log('✓ 2. Production logged-in flow verified (daily check-in, shop buy, vault equip, 320/390/1440 zero overflow)');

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
  const adminReqBadges = await adminPage.evaluate(chId => {
    const card = document.querySelector(`.ch-admin-card[data-ch-card="${chId}"]`);
    if (!card) return null;
    return [...card.querySelectorAll('.ch-songs-strip .ch-song-chip')].map(el => [...el.querySelectorAll('.ch-song-req')].map(b => b.textContent.trim()));
  }, reqChallengeId);
  assert.deepEqual(adminReqBadges, [['≥ 1,007,500', 'FC'], ['≥ 1,005,000'], ['AJ'], []], 'Admin challenge preview must show song pool req badges');
  if (SHOT_DIR) await adminPage.screenshot({ path: path.join(SHOT_DIR, '07-prod-admin-challenges.png') });

  // Verify "从收藏品库选择" dialog inside challenge editor renders all 30 xmas-* as crisp xmas-studio canvases (zero Prism fallback)
  await adminPage.locator('#chAdminCreateBtn').click();
  await adminPage.locator('#challengeEditorDialog[open]').waitFor({ timeout: 10000 });
  const descInputMetrics = await adminPage.evaluate(() => {
    const form = document.querySelector('#chEditorForm');
    const ta = document.querySelector('#chDescInput');
    if (!form || !ta) return null;
    const fr = form.getBoundingClientRect();
    const tr = ta.getBoundingClientRect();
    const cs = getComputedStyle(ta);
    return {
      tag: ta.tagName,
      formW: fr.width,
      taW: tr.width,
      taH: tr.height,
      resize: cs.resize,
      display: cs.display
    };
  });
  assert.ok(descInputMetrics, '#chDescInput must exist inside #chEditorForm');
  assert.ok(['TEXTAREA','DIV'].includes(descInputMetrics.tag), '#chDescInput must be an editor surface');
  assert.ok(descInputMetrics.taW >= descInputMetrics.formW * 0.95, `#chDescInput width (${descInputMetrics.taW}px) must be >= 95% of form width (${descInputMetrics.formW}px)`);
  assert.ok(descInputMetrics.taH >= 150, `#chDescInput height (${descInputMetrics.taH}px) must be >= 150px`);
  assert.ok(descInputMetrics.taH >= 150, '#chDescInput must remain tall');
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

  // Verify plateTone dropdown contains <optgroup label="圣夜课题 · 5 风格 × 6 档"> with all 30 xmas-* options & selects xmas-aurora-sleigh-6
  const toneSelectMeta = await adminPage.evaluate(() => {
    const sel = document.querySelector('.vault-edit select[name="plateTone"]');
    const group = sel?.querySelector('optgroup[label="圣夜课题 · 5 风格 × 6 档"]');
    const opts = group ? [...group.querySelectorAll('option')].map(o => ({ value: o.value, text: o.textContent.trim() })) : [];
    return { value: sel?.value || '', count: opts.length, first: opts[0] || null, last: opts[opts.length - 1] || null };
  });
  assert.equal(toneSelectMeta.value, 'xmas-aurora-sleigh-6', 'Editing xmas-aurora-sleigh-6 must select xmas-aurora-sleigh-6 in plateTone dropdown');
  assert.equal(toneSelectMeta.count, 30, 'plateTone optgroup must contain all 30 xmas-* options');
  assert.equal(toneSelectMeta.first?.value, 'xmas-prism-snow-1');
  assert.equal(toneSelectMeta.last?.value, 'xmas-aurora-sleigh-6');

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

  // Edit existing xmas-aurora-sleigh-6 name -> live preview keeps xmas-studio canvas & updates data-xmas-text (zero Prism/fallback regression)
  const renamedText = '极光圣翼·改名保样式';
  await adminPage.locator('.vault-edit input[name="name"]').fill(renamedText);
  await adminPage.waitForFunction(
    txt => {
      const cvs = [...document.querySelectorAll('.vault-scenes canvas.dc-st-xmas-canvas[data-xmas-painted="1"]')];
      return cvs.length === 3 && cvs.every(cv => cv.dataset.xmasText === txt && cv.dataset.xmasStyle === 'aurora-sleigh' && cv.dataset.xmasTier === '6');
    },
    renamedText,
    { timeout: 10000 }
  );
  const renameCheck = await adminPage.evaluate(() => ({
    prismCount: document.querySelectorAll('.vault-scenes .is-prism, .vault-scenes canvas.dc-st-prism-canvas').length,
    xmasRows: [...document.querySelectorAll('.vault-scenes .vault-slice')].map(s => {
      const host = s.querySelector('.dc-site-trophy');
      const cv = s.querySelector('canvas.dc-st-xmas-canvas');
      return {
        theme: host?.dataset?.trophyTheme || '',
        renderer: host?.dataset?.trophyRenderer || '',
        style: cv?.dataset?.xmasStyle || '',
        tier: cv?.dataset?.xmasTier || '',
        text: cv?.dataset?.xmasText || '',
        painted: cv?.dataset?.xmasPainted === '1'
      };
    })
  }));
  assert.equal(renameCheck.prismCount, 0, 'Renaming xmas-* trophy must NOT fall back to Prism');
  assert.equal(renameCheck.xmasRows.length, 3);
  for (const row of renameCheck.xmasRows) {
    assert.equal(row.theme, 'xmas');
    assert.equal(row.renderer, 'xmas-studio');
    assert.equal(row.style, 'aurora-sleigh');
    assert.equal(row.tier, '6');
    assert.equal(row.text, renamedText);
    assert.equal(row.painted, true);
  }

  // Switch plateTone of existing xmas-* item in editor -> preview immediately switches style/tier while keeping renamed text
  await adminPage.locator('.vault-edit select[name="plateTone"]').selectOption('xmas-rosegold-bell-4');
  await adminPage.waitForFunction(
    txt => {
      const cvs = [...document.querySelectorAll('.vault-scenes canvas.dc-st-xmas-canvas[data-xmas-painted="1"]')];
      return cvs.length === 3 && cvs.every(cv => cv.dataset.xmasText === txt && cv.dataset.xmasStyle === 'rosegold-bell' && cv.dataset.xmasTier === '4');
    },
    renamedText,
    { timeout: 10000 }
  );

  // Verify legacy non-xmas plate_tone on an existing xmas-* row defaults dropdown to its xmas-* id and preserves style on rename
  await DB.prepare("UPDATE dev_collectible_items SET plate_tone='rainbow' WHERE id='xmas-crimson-holly-6'").run();
  await Promise.all([
    adminPage.waitForResponse(r => new URL(r.url()).pathname === '/api/admin/console/collectibles' && r.request().method() === 'GET'),
    adminPage.locator('button[data-refresh]').click()
  ]);
  await adminPage.locator('.vault-grid article').first().waitFor({ timeout: 10000 });
  await adminPage.locator('.vault-filters input[name="query"]').fill('xmas-crimson-holly-6');
  await adminPage.locator('.vault-grid article[data-item="xmas-crimson-holly-6"] [data-edit]').click();
  assert.equal(
    await adminPage.locator('.vault-edit select[name="plateTone"]').inputValue(),
    'xmas-crimson-holly-6',
    'Legacy xmas-* item with non-xmas plateTone must default dropdown to its id'
  );
  await adminPage.locator('.vault-edit input[name="name"]').fill('绯曜改名测试');
  await adminPage.waitForFunction(
    () => {
      const cvs = [...document.querySelectorAll('.vault-scenes canvas.dc-st-xmas-canvas[data-xmas-painted="1"]')];
      return cvs.length === 3 && cvs.every(cv => cv.dataset.xmasText === '绯曜改名测试' && cv.dataset.xmasStyle === 'crimson-holly' && cv.dataset.xmasTier === '6');
    },
    { timeout: 10000 }
  );
  await DB.prepare("UPDATE dev_collectible_items SET plate_tone='xmas-crimson-holly-6' WHERE id='xmas-crimson-holly-6'").run();

  // Create a brand new site_trophy with plateTone = 'xmas-prism-snow-5' & custom name -> HTTP 201 -> renders as xmas-studio in vault list & preview
  await adminPage.locator('.vault-edit button[type="button"]').click();
  const customXmasName = '自定义圣夜雪晶称号';
  await adminPage.locator('.vault-edit select[name="type"]').selectOption('site_trophy');
  await adminPage.locator('.vault-edit input[name="name"]').fill(customXmasName);
  await adminPage.locator('.vault-edit textarea[name="description"]').fill('后台新建圣诞样式站内称号测试');
  await adminPage.locator('.vault-edit select[name="rarity"]').selectOption('epic');
  await adminPage.locator('.vault-edit select[name="sourceTag"]').selectOption('event');
  await adminPage.locator('.vault-edit select[name="plateTone"]').selectOption('xmas-prism-snow-5');
  await adminPage.waitForFunction(
    txt => {
      const cvs = [...document.querySelectorAll('.vault-scenes canvas.dc-st-xmas-canvas[data-xmas-painted="1"]')];
      return cvs.length === 3 && cvs.every(cv => cv.dataset.xmasText === txt && cv.dataset.xmasStyle === 'prism-snow' && cv.dataset.xmasTier === '5');
    },
    customXmasName,
    { timeout: 10000 }
  );
  const [createResp] = await Promise.all([
    adminPage.waitForResponse(r => new URL(r.url()).pathname === '/api/admin/console/collectibles' && r.request().method() === 'POST'),
    adminPage.locator('.vault-edit button[type="submit"]').click()
  ]);
  assert.equal(createResp.status(), 201, 'Creating new xmas-styled site_trophy must return HTTP 201');
  const createdItem = (await createResp.json()).item;
  assert.ok(createdItem?.id && !createdItem.id.startsWith('xmas-'), 'New custom trophy uses generated UUID id');
  assert.equal(createdItem.plateTone, 'xmas-prism-snow-5');
  assert.equal(createdItem.name, customXmasName);

  await adminPage.locator('.vault-grid article').first().waitFor({ timeout: 10000 });
  await adminPage.locator('.vault-filters input[name="query"]').fill(customXmasName);
  await adminPage.waitForFunction(
    ({ id, txt }) => {
      const cv = document.querySelector(`.vault-grid article[data-item="${id}"] canvas.dc-st-xmas-canvas[data-xmas-painted="1"]`);
      return Boolean(cv && cv.dataset.xmasStyle === 'prism-snow' && cv.dataset.xmasTier === '5' && cv.dataset.xmasText === txt);
    },
    { id: createdItem.id, txt: customXmasName },
    { timeout: 10000 }
  );
  await adminPage.locator(`.vault-grid article[data-item="${createdItem.id}"] [data-edit]`).click();
  await adminPage.waitForFunction(
    txt => {
      const cvs = [...document.querySelectorAll('.vault-scenes canvas.dc-st-xmas-canvas[data-xmas-painted="1"]')];
      return cvs.length === 3 && cvs.every(cv => cv.dataset.xmasStyle === 'prism-snow' && cv.dataset.xmasTier === '5' && cv.dataset.xmasText === txt);
    },
    customXmasName,
    { timeout: 10000 }
  );
  assert.equal(await adminPage.locator('.vault-edit select[name="plateTone"]').inputValue(), 'xmas-prism-snow-5');

  // Re-verify all 30 preset Xmas trophies remain 0-exposed on frontend APIs after admin edits/creation
  assertZeroXmasPayload('post-admin guest /api/shop', await apiReq('/api/shop'));
  assertZeroXmasPayload('post-admin guest /api/challenges', await apiReq('/api/challenges'));
  assertZeroXmasPayload('post-admin user /api/collectibles/me', await apiReq('/api/collectibles/me', 'GET', undefined, reg.cookie));

  await adminPage.locator('.vault-filters input[name="query"]').fill('xmas-');
  await adminPage.waitForFunction(
    () => document.querySelectorAll('.vault-grid canvas.dc-st-xmas-canvas[data-xmas-painted="1"]').length === 30,
    { timeout: 10000 }
  );
  await adminPage.evaluate(() => {
    const panel = document.querySelector('.vault-grid')?.closest('section.panel');
    if (panel) window.scrollTo(0, Math.max(0, panel.getBoundingClientRect().top + window.scrollY - 76));
  });
  await adminPage.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  if (SHOT_DIR) await adminPage.screenshot({ path: path.join(SHOT_DIR, '10-prod-admin-xmas-library.png') });

  // Quick-list two limited collectibles without discarding a draft or rebuilding the grid.
  const quickButton = id => adminPage.locator(`.vault-grid [data-item="${id}"] [data-list]`);
  const filter = adminPage.locator('.vault-filters');
  const draft = adminPage.locator('.vault-edit input[name="name"]');
  await draft.fill('尚未保存的修改');
  await filter.locator('[name="type"]').selectOption('site_trophy');
  await filter.locator('[name="source"]').selectOption('challenge_exclusive');
  const quickIds = ['xmas-aurora-sleigh-3', 'xmas-aurora-sleigh-4'];
  const vaultRequests = [];
  const countVault = req => {
    if (/^\/api\/admin\/console\/(collectibles|shop)$/.test(new URL(req.url()).pathname)) vaultRequests.push(req.method());
  };
  adminPage.on('request', countVault);
  for (const [idx,id] of quickIds.entries()) {
    const trigger = quickButton(id);
    await trigger.evaluate(el => el.scrollIntoView({block:'center'}));
    const y = await adminPage.evaluate(() => window.scrollY);
    const before = await trigger.elementHandle();
    await trigger.click();
    const drawer = adminPage.locator('dialog.vault-drawer[open]');
    assert.equal(await drawer.locator('[name="itemId"]').inputValue(), id);
    if (idx) assert.equal(await drawer.locator(`option[value="${quickIds[0]}"]`).count(), 0);
    const save = drawer.locator('button[type="submit"]');
    assert.ok(await save.isDisabled(), 'exclusive confirmation still required');
    await drawer.locator('[name="override"]').check();
    await drawer.locator('[name="price"]').fill('10');
    await save.click();
    await drawer.waitFor({state:'detached', timeout:5000});
    assert.ok(await before.evaluate(el => el.isConnected), 'quick listing must keep the same grid and trigger');
    assert.ok(await trigger.isDisabled());
    assert.match(await trigger.innerText(), /已上架/);
    assert.equal(await draft.inputValue(), '尚未保存的修改');
    assert.equal(await filter.locator('[name="query"]').inputValue(), 'xmas-');
    assert.equal(await filter.locator('[name="source"]').inputValue(), 'challenge_exclusive');
    assert.equal(await filter.locator('[name="type"]').inputValue(), 'site_trophy');
    assert.ok(Math.abs(await adminPage.evaluate(() => window.scrollY)-y) <= 1, 'lost scroll position');
  }
  adminPage.off('request', countVault);
  assert.deepEqual(vaultRequests, ['POST','POST']);
  await filter.locator('[name="query"]').fill('aurora-sleigh');
  assert.ok(await quickButton(quickIds[0]).isDisabled(), 'filter redraw lost listing');
  const now = Date.now();
  for (const [num,slot] of [
    [1,{startsAt:now+3600000}], [2,{endsAt:now-3600000}], [5,{active:false}],
    [3,{startsAt:now+3600000}], [6,{stock:0}]
  ]) {
    const saved = await apiReq('/api/admin/console/shop', 'POST', {
      itemId:'xmas-aurora-sleigh-'+num, price:1, confirmExclusiveOverride:true, ...slot
    }, adminCookie);
    assert.equal(saved.status, 201);
  }
  await adminPage.locator('[data-vault-tab="shop"]').click();
  await adminPage.locator('[data-listing]').first().waitFor();
  await adminPage.locator('[name="shelfSeries"]').selectOption(seriesId);
  assert.equal(await adminPage.locator('[data-listing]').count(),2);
  await adminPage.locator('[data-vault-tab="collectibles"]').click();
  await quickButton(itemTrophy.json.item.id).waitFor();
  for (const id of [itemTrophy.json.item.id, ...quickIds, 'xmas-aurora-sleigh-6']) {
    assert.match(await quickButton(id).innerText(), /已上架/);
    assert.ok(await quickButton(id).isDisabled());
  }
  assert.equal(await quickButton('xmas-aurora-sleigh-1').innerText(), '待上架');
  assert.ok(await quickButton('xmas-aurora-sleigh-1').isDisabled());
  assert.ok(await quickButton('xmas-aurora-sleigh-2').isEnabled());
  assert.ok(await quickButton('xmas-aurora-sleigh-5').isEnabled());
  await filter.locator('[name="query"]').fill('aurora-sleigh');
  for (const [width,height] of [[320,568],[375,812],[812,375],[768,1024],[1024,768],[1440,900]]) {
    await adminPage.setViewportSize({width,height});
    const grid = adminPage.locator('.vault-grid');
    assert.ok(await grid.evaluate(el => el.scrollWidth <= el.clientWidth+1), 'vault grid overflow at '+width);
    if (SHOT_DIR && [375,1440].includes(width)) await grid.screenshot({path:path.join(SHOT_DIR,'vault-shelf-'+width+'.png')});
  }

  // Assign a filtered group, rename it and remove only its membership.
  const seriesSelect=filter.locator('select[name="series"]');
  await seriesSelect.selectOption('xmas-aurora-sleigh');
  assert.equal(await adminPage.locator('.vault-grid article').count(),6);
  await adminPage.locator('[data-series-batch]').click();
  await adminPage.locator('[data-all]').click();
  await adminPage.locator('[data-series-manage]').click();
  const seriesDialog=adminPage.locator('.vault-series-manager');
  const createName='冬日 <星光>';
  await seriesDialog.locator('input').fill(createName);
  await seriesDialog.locator('button[type=submit]').click();
  await seriesDialog.waitFor({state:'detached'});
  const targetId=await adminPage.locator('.vault-series-bar select').inputValue();
  assert.ok(targetId);
  await adminPage.locator('[data-apply]').click();
  await adminPage.waitForFunction(()=>document.querySelectorAll('.vault-grid article').length===0);
  await seriesSelect.selectOption(targetId);
  assert.equal(await adminPage.locator('.vault-grid article').count(),6);
  assert.equal(await filter.locator('[name="query"]').inputValue(),'aurora-sleigh');
  assert.ok(await quickButton(quickIds[0]).isDisabled());
  await adminPage.locator('[data-series-batch]').click();
  await adminPage.locator('[data-series-manage]').click();
  await seriesDialog.locator('select').selectOption(targetId);
  assert.equal(await seriesDialog.locator('input').inputValue(),createName);
  await seriesDialog.locator('input').fill('冬日星光');
  await seriesDialog.locator('button[type=submit]').click();
  await seriesDialog.waitFor({state:'detached'});
  const groupedShop=await apiReq('/api/shop');
  assert.equal(groupedShop.json.listings.filter(l=>l.item.seriesId===targetId).length,3);
  assert.ok(groupedShop.json.listings.some(l=>l.item.seriesName==='冬日星光'));
  await adminPage.locator('[data-series-manage]').click();
  await seriesDialog.locator('select').selectOption(targetId);
  await seriesDialog.locator('[data-delete-series]').click();
  await adminPage.locator('#confirmInput').fill('冬日星光');
  await adminPage.locator('#confirmSubmit').click();
  await seriesDialog.waitFor({state:'detached'});
  const remainingShop=await apiReq('/api/shop');
  assert.deepEqual(remainingShop.json.listings.map(l=>[l.id,l.stock,l.price]),groupedShop.json.listings.map(l=>[l.id,l.stock,l.price]));
  assert.ok(remainingShop.json.listings.filter(l=>quickIds.includes(l.itemId)).every(l=>l.item.seriesId===null));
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
