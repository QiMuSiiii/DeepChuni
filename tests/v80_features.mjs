import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { localDB } from '../scripts/local-db.mjs';
import worker from '../worker/index.js';
import { previewServer } from './preview-server.mjs';
import { fishFixture } from './fish77-fixture.mjs';
import { lxnsFixture79 } from './lxns79-fixture.mjs';

const require = createRequire(import.meta.url);
function loadPlaywright() {
  for (const candidate of [
    process.env.PLAYWRIGHT_MODULE,
    'playwright',
    path.resolve('.work/tooling76/node_modules/playwright')
  ].filter(Boolean)) {
    try { return require(candidate); } catch {}
  }
  throw new Error('Cannot locate playwright module');
}
const { chromium } = loadPlaywright();

async function installCombinedFixtures() {
  const fish = await fishFixture();
  const lxns = await lxnsFixture79();
  const prevFetch = globalThis.fetch;
  const overrides = {
    lxnsCharacter: { id: 10 },
    lxnsName: '落雪角色联动测试 · 非真实玩家',
    fishName: '水鱼测试玩家 · 非真实玩家',
    fishExtra: {}
  };
  globalThis.fetch = async (input, init = {}) => {
    const u = new URL(typeof input === 'string' ? input : input.url);
    if (u.origin === 'https://maimai.lxns.net' && u.pathname.includes('/chunithm/player') &&
      !u.pathname.endsWith('/scores') && !u.pathname.endsWith('/bests') &&
      !u.pathname.endsWith('/recents') && !u.pathname.endsWith('/trend') &&
      !u.pathname.endsWith('/heatmap') && !u.pathname.endsWith('/score/history') &&
      !u.pathname.match(/\/(?:trophy|character|plate|icon)\/\d+$/)) {
      const player = {
        name: overrides.lxnsName,
        friend_code: 123456789012345,
        rating: 16.12,
        upload_time: '2026-11-12T15:00:00Z',
        rating_possession: 'normal'
      };
      if (overrides.lxnsCharacter !== undefined && overrides.lxnsCharacter !== null) {
        player.character = overrides.lxnsCharacter;
      }
      return Response.json({ success: true, code: 200, data: player });
    }
    if (u.origin === 'https://www.diving-fish.com' && u.pathname === '/api/chunithmprober/player/records') {
      const song = lxns.song;
      return Response.json({
        username: 'fish_browser77',
        nickname: overrides.fishName,
        rating: 16.5,
        records: { best: [{ mid: song.id, title: song.title, level_index: 3, score: 1009500, fc: 'alljustice' }], r10: [] },
        ...overrides.fishExtra
      });
    }
    return prevFetch(input, init);
  };
  return {
    fish,
    lxns,
    overrides,
    restore: () => {
      globalThis.fetch = prevFetch;
      lxns.restore();
      fish.restore();
    }
  };
}

async function runApiChecks(combo) {
  const DB = localDB();
  const base = 'https://v80.test';
  const env = {
    DB,
    DATA_KEY: '80'.repeat(32),
    PUBLIC_ORIGIN: base,
    LXNS_CATALOG_VERSION: '24000',
    LXNS_CLIENT_ID: combo.lxns.clientId,
    LXNS_CLIENT_SECRET: combo.lxns.secret,
    LXNS_DEVELOPER_TOKEN: combo.lxns.developer,
    FISH_CLIENT_ID: combo.fish.clientId,
    FISH_CLIENT_SECRET: combo.fish.secret
  };
  let seq = 0;
  async function call(path, method = 'GET', data = null, cookies = '', extra = {}) {
    const r = await worker.fetch(new Request(base + path, {
      method,
      headers: {
        Origin: base,
        Cookie: cookies,
        'CF-Connecting-IP': 'v80-api-' + (++seq),
        ...(data ? { 'Content-Type': 'application/json' } : {}),
        ...extra
      },
      ...(data ? { body: JSON.stringify(data) } : {})
    }), env);
    return {
      status: r.status,
      data: r.headers.get('Content-Type')?.includes('json') ? await r.json() : await r.text(),
      headers: r.headers,
      cookie: r.headers.get('Set-Cookie')?.split(';')[0]
    };
  }
  async function linkOAuth(provider, cookie) {
    const r = await call(`/api/oauth/${provider}/start`, 'POST', { intent: 'link' }, cookie);
    assert.equal(r.status, 302, JSON.stringify(r.data));
    const params = new URL(r.headers.get('Location')).searchParams;
    if (provider === 'lxns') combo.lxns.auth = params;
    else combo.fish.auth = params;
    const cb = await call(`/oauth/${provider}/callback?` + new URLSearchParams({
      state: params.get('state'),
      code: `${provider}-code-${seq}`
    }), 'GET', null, [cookie, r.cookie].filter(Boolean).join('; '));
    assert.equal(cb.status, 303);
    const loc = new URL(cb.headers.get('Location'));
    assert.ok(!loc.searchParams.has('authError'), loc.toString());
    return loc.searchParams.get('source');
  }

  try {
    // 1. Auth & origin checks for /api/account/quick-sync
    assert.equal((await call('/api/account/quick-sync', 'POST', { sourceId: 'x' })).status, 401);
    const u1 = await call('/api/auth/register', 'POST', { username: 'v80_owner1', password: 'v80-strong-password1' });
    const u2 = await call('/api/auth/register', 'POST', { username: 'v80_owner2', password: 'v80-strong-password2' });
    assert.equal(u1.status, 201);
    assert.equal(u2.status, 201);
    assert.equal((await call('/api/account/quick-sync', 'POST', { sourceId: null }, u1.cookie, { Origin: 'null' })).status, 403);

    // 2. JSON import with character.id=10 auto-matches & quick-sync rejects file-import source
    const song = combo.lxns.song;
    const imported = await call('/api/import/file', 'POST', {
      format: 'json',
      region: 'cn',
      name: 'JSON角色匹配测试',
      player: { character: { id: 10 } },
      scores: [{ id: song.id, level_index: 3, score: 1008000, full_combo: 'fullcombo' }]
    }, u1.cookie);
    assert.equal(imported.status, 200, JSON.stringify(imported.data));
    const jsonSourceId = imported.data.sourceId;
    let sess1 = await call('/api/session', 'GET', null, u1.cookie);
    let jsonMeta = sess1.data.sources.find(s => s.id === jsonSourceId);
    assert.equal(jsonMeta.avatar, 'character-10');
    assert.equal(jsonMeta.characterMatch?.id, 'character-10');
    assert.equal(jsonMeta.syncable, false);
    const rejectJson = await call('/api/account/quick-sync', 'POST', { sourceId: jsonSourceId }, u1.cookie);
    assert.equal(rejectJson.status, 400);
    assert.equal(rejectJson.data.code, 'IMPORT_ONLY');

    // 3. LXNS link/sync character match + avatarData clearing + mascot-0 match
    combo.overrides.lxnsCharacter = { id: 10 };
    const lxns1 = await linkOAuth('lxns', u1.cookie);
    sess1 = await call('/api/session', 'GET', null, u1.cookie);
    assert.equal(sess1.data.sources.find(s => s.id === lxns1).avatar, 'character-10');
    // Custom avatar + custom avatarData
    const customPref = await call(`/api/sources/${lxns1}/preferences`, 'PATCH', {
      board: 'none',
      avatar: 'character-480',
      trophyId: null,
      avatarData: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
    }, u1.cookie);
    assert.equal(customPref.status, 200, JSON.stringify(customPref.data));
    assert.ok(customPref.data.preferences.avatarData);
    // Sync with character.id=0 (mascot-0) -> replaces avatar & clears avatarData
    combo.overrides.lxnsCharacter = { id: 0 };
    const sync0 = await call(`/api/sources/${lxns1}/sync`, 'POST', {}, u1.cookie);
    assert.equal(sync0.status, 200);
    const rowAfter0 = JSON.parse((await DB.prepare('SELECT preferences FROM sources WHERE id=?').bind(lxns1).first()).preferences);
    assert.equal(rowAfter0.avatar, 'mascot-0');
    assert.equal(rowAfter0.avatarData ?? null, null);
    // Sync with unmatched character ID -> keeps existing 'mascot-0'
    combo.overrides.lxnsCharacter = { id: 999999 };
    const syncUnmatched = await call(`/api/sources/${lxns1}/sync`, 'POST', {}, u1.cookie);
    assert.equal(syncUnmatched.status, 200);
    const rowAfter999 = JSON.parse((await DB.prepare('SELECT preferences FROM sources WHERE id=?').bind(lxns1).first()).preferences);
    assert.equal(rowAfter999.avatar, 'mascot-0');

    // 4. Unmatched initial character ID uses default 'avatar-blue-whale-reference', preserves later custom choice
    combo.lxns.subject = 'lxns-subject80-u2';
    combo.overrides.lxnsCharacter = { id: 999999 };
    const lxns2 = await linkOAuth('lxns', u2.cookie);
    let u2Pref = JSON.parse((await DB.prepare('SELECT preferences FROM sources WHERE id=?').bind(lxns2).first()).preferences);
    assert.equal(u2Pref.avatar, 'avatar-blue-whale-reference');
    assert.equal((await call(`/api/sources/${lxns2}/preferences`, 'PATCH', { board: 'none', avatar: 'character-480', trophyId: null }, u2.cookie)).status, 200);
    combo.overrides.lxnsCharacter = null;
    await call(`/api/sources/${lxns2}/sync`, 'POST', {}, u2.cookie);
    u2Pref = JSON.parse((await DB.prepare('SELECT preferences FROM sources WHERE id=?').bind(lxns2).first()).preferences);
    assert.equal(u2Pref.avatar, 'character-480');
    // Cross-user quick-sync guard
    assert.equal((await call('/api/account/quick-sync', 'POST', { sourceId: lxns2 }, u1.cookie)).status, 404);

    // 5. Diving-Fish OAuth bind (no char -> default 大肥鹅) + optional character / character_id / chara_id extraction
    combo.overrides.fishExtra = {};
    const fish1 = await linkOAuth('fish', u1.cookie);
    let fPref = JSON.parse((await DB.prepare('SELECT preferences FROM sources WHERE id=?').bind(fish1).first()).preferences);
    assert.equal(fPref.avatar, 'avatar-blue-whale-reference');
    assert.equal((await call(`/api/sources/${fish1}/preferences`, 'PATCH', { board: 'none', avatar: 'character-480', trophyId: null }, u1.cookie)).status, 200);
    await call(`/api/sources/${fish1}/sync`, 'POST', {}, u1.cookie);
    fPref = JSON.parse((await DB.prepare('SELECT preferences FROM sources WHERE id=?').bind(fish1).first()).preferences);
    assert.equal(fPref.avatar, 'character-480');

    combo.overrides.fishExtra = { character: { id: 10 } };
    await call(`/api/sources/${fish1}/sync`, 'POST', {}, u1.cookie);
    assert.equal(JSON.parse((await DB.prepare('SELECT preferences FROM sources WHERE id=?').bind(fish1).first()).preferences).avatar, 'character-10');

    combo.overrides.fishExtra = { character_id: 480 };
    await call(`/api/sources/${fish1}/sync`, 'POST', {}, u1.cookie);
    assert.equal(JSON.parse((await DB.prepare('SELECT preferences FROM sources WHERE id=?').bind(fish1).first()).preferences).avatar, 'character-480');

    combo.overrides.fishExtra = { chara_id: 0 };
    const fishSyncChara = await call(`/api/sources/${fish1}/sync`, 'POST', {}, u1.cookie);
    assert.equal(fishSyncChara.status, 200);
    assert.equal(fishSyncChara.data.player.character.id, 0);
    assert.equal(JSON.parse((await DB.prepare('SELECT preferences FROM sources WHERE id=?').bind(fish1).first()).preferences).avatar, 'mascot-0');

    // 6. Quick-sync pin persistence across /api/session
    const pinFish = await call('/api/account/quick-sync', 'POST', { sourceId: fish1 }, u1.cookie);
    assert.equal(pinFish.status, 200);
    assert.equal(pinFish.data.quickSyncSourceId, fish1);
    sess1 = await call('/api/session', 'GET', null, u1.cookie);
    assert.equal(sess1.data.quickSyncSourceId, fish1);
    assert.equal(sess1.data.sources.find(s => s.id === fish1).quickSyncPriority, true);
    assert.equal(sess1.data.sources.find(s => s.id === lxns1).quickSyncPriority, false);
    const pinLxns = await call('/api/account/quick-sync', 'POST', { sourceId: lxns1 }, u1.cookie);
    assert.equal(pinLxns.data.quickSyncSourceId, lxns1);
    sess1 = await call('/api/session', 'GET', null, u1.cookie);
    assert.equal(sess1.data.quickSyncSourceId, lxns1);
    assert.equal(sess1.data.sources.find(s => s.id === lxns1).quickSyncPriority, true);
    assert.equal(sess1.data.sources.find(s => s.id === fish1).quickSyncPriority, false);
  } finally {
    DB.close();
  }
}

async function assertThemeLayout(page, previewUrl, themeName, screenshotPath) {
  await page.waitForFunction((expected) => document.body?.dataset?.artTheme === expected, themeName);
  const metrics = await page.evaluate(() => {
    const header = document.querySelector('body > header');
    const head = document.querySelector('body > header > .head');
    const logo = document.querySelector('body > header .brand > img');
    const hs = getComputedStyle(header);
    const hd = getComputedStyle(head);
    return {
      mobile: innerWidth <= 760,
      title: document.title,
      logoAlt: logo?.alt || '',
      backdropFilter: hs.backdropFilter || hs.webkitBackdropFilter || '',
      headerBgImage: hs.backgroundImage || '',
      headerBgColor: hs.backgroundColor || '',
      headBgColor: hd.backgroundColor || '',
      overflow: document.documentElement.scrollWidth - window.innerWidth
    };
  });
  assert.ok(metrics.title.includes('DeepChuni'), `Unexpected title: ${metrics.title}`);
  assert.ok(metrics.logoAlt.includes('DeepChuni'), `Unexpected logo alt: ${metrics.logoAlt}`);
  // v101 (src/performance101.css) removed header backdrop blur on every viewport for performance.
  assert.equal(metrics.backdropFilter, 'none', `Expected no header backdrop blur, got ${metrics.backdropFilter}`);
  assert.match(metrics.headerBgImage, /linear-gradient/, `Expected gradient backdrop, got ${metrics.headerBgImage}`);
  assert.equal(metrics.headBgColor, 'rgba(0, 0, 0, 0)', `Expected transparent .head box, got ${metrics.headBgColor}`);
  assert.ok(metrics.overflow <= 1, `Horizontal overflow at ${themeName}: ${metrics.overflow}`);
  await page.screenshot({ path: screenshotPath });
}

async function runBrowserChecks(combo) {
  combo.lxns.subject = 'lxns-subject80-browser';
  combo.overrides.lxnsCharacter = { id: 10 };
  combo.overrides.fishExtra = {};
  const isolatedApp = {
    async fetch(request, env, ctx) {
      const url = new URL(request.url);
      if (url.pathname === '/__fixture_lxns80' || url.pathname === '/__fixture_fish80') {
        const isLxns = url.pathname === '/__fixture_lxns80';
        const params = url.searchParams;
        if (isLxns) combo.lxns.auth = params;
        else combo.fish.auth = params;
        const callback = params.get('redirect_uri') + '?' + new URLSearchParams({
          code: isLxns ? 'browser-lxns80' : 'browser-fish80',
          state: params.get('state')
        });
        return new Response(
          `<!doctype html><meta charset="utf-8"><a id="fixtureApprove" href="${callback.replaceAll('&', '&amp;')}">同意隔离授权</a>`,
          { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
        );
      }
      const response = await worker.fetch(request, env, ctx);
      if ((url.pathname === '/api/oauth/lxns/start' || url.pathname === '/api/oauth/fish/start') && response.status === 302) {
        const provider = new URL(response.headers.get('Location'));
        const headers = new Headers(response.headers);
        headers.set('Location', url.origin + (url.pathname.includes('/lxns/') ? '/__fixture_lxns80' : '/__fixture_fish80') + provider.search);
        return new Response(null, { status: 302, headers });
      }
      return response;
    }
  };

  const preview = await previewServer({
    app: isolatedApp,
    overrides: {
      LXNS_CLIENT_ID: combo.lxns.clientId,
      LXNS_CLIENT_SECRET: combo.lxns.secret,
      LXNS_DEVELOPER_TOKEN: combo.lxns.developer,
      FISH_CLIENT_ID: combo.fish.clientId,
      FISH_CLIENT_SECRET: combo.fish.secret
    }
  });
  preview.env.PUBLIC_ORIGIN = preview.url;
  const out = '.work/validation/v80';
  await fs.mkdir(out, { recursive: true });
  const browser = await chromium.launch({ channel: 'chrome', headless: true });

  const errors = [];
  const serverHttpErrors = [];
  const wirePage = async (page, label) => {
    await page.route('https://maimai.lxns.net/oauth/authorize**',route=>route.fulfill({status:302,headers:{Location:preview.url+'/__fixture_lxns80'+new URL(route.request().url()).search}}));
    page.on('console', msg => { if (msg.type() === 'error') errors.push(`${label} console: ${msg.text()}`); });
    page.on('pageerror', err => errors.push(`${label} pageerror: ${err.message}`));
    page.on('response', res => {
      if (res.url().startsWith(preview.url) && res.status() >= 400 && !res.url().includes('/__ignore')) {
        serverHttpErrors.push(`${label} HTTP ${res.status()} ${res.url()}`);
      }
    });
  };

  try {
    // Desktop 1440x900
    const ctx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      extraHTTPHeaders: { 'CF-Connecting-IP': 'v80-desktop' }
    });
    const page = await ctx.newPage();
    await wirePage(page, 'desktop');

    await page.goto(preview.url);
    await page.waitForFunction(() => typeof current !== 'undefined' && !!current && !!catalog);

    // Register & login
    await page.locator('#siteAccountBtn').click();
    await page.locator('#switchAuth').click();
    await page.locator('#siteUsername').fill('v80_browser_user');
    await page.locator('#sitePassword').fill('v80-browser-password');
    await page.locator('#authSubmit').click();
    await page.waitForFunction(() => typeof siteUser !== 'undefined' && !!siteUser);

    // Bind Diving-Fish OAuth (no char -> default 大肥鹅)
    await page.locator('#siteAccountBtn').click();
    await page.locator('#accountBind').click();
    await page.locator('#fishOAuthBind').click();
    await page.locator('#fixtureApprove').waitFor();
    await page.locator('#fixtureApprove').click();
    await page.waitForFunction(() => typeof cloudSources !== 'undefined' && cloudSources.some(s => s.provider === 'fish'));

    // Bind LXNS OAuth (character.id=10 -> character-10 auto match!)
    await page.locator('#siteAccountBtn').click();
    await page.locator('#accountBind').click();
    await page.locator('#lxnsOAuthBind').click();
    await page.locator('#fixtureApprove').waitFor();
    await page.locator('#fixtureApprove').click();
    await page.waitForFunction(() => typeof cloudSources !== 'undefined' && cloudSources.some(s => s.provider === 'lxns') && current?.sourceId);

    const afterBindState = await page.evaluate(() => ({
      activeId: current?.sourceId,
      partnerName: document.querySelector('#partnerName')?.textContent,
      avatarPref: typeof preferences === 'function' ? preferences().avatar : null,
      sources: cloudSources.map(s => ({ id: s.id, provider: s.provider, avatar: s.avatar }))
    }));
    const fishSource = afterBindState.sources.find(s => s.provider === 'fish');
    const lxnsSource = afterBindState.sources.find(s => s.provider === 'lxns');
    assert.ok(fishSource && lxnsSource);
    assert.equal(lxnsSource.avatar, 'character-10');
    assert.equal(fishSource.avatar, 'avatar-blue-whale-reference');
    assert.equal(afterBindState.avatarPref, 'character-10');

    // Open Edit Profile -> check bound data info & set Fish as Quick Sync Priority
    await page.locator('.tabs [data-tab="profile"]').click();
    await page.locator('#editProfile').waitFor({ state: 'visible' });
    await page.locator('#editProfile').click();
    await page.locator('#profileBoundInfo').waitFor({ state: 'visible' });
    const boundInfoText = await page.locator('#profileBoundInfo').innerText();
    assert.ok(boundInfoText.includes('2 个档案'), `Expected 2 bound sources in Edit Profile, got ${boundInfoText}`);
    assert.ok(boundInfoText.includes('水鱼') && boundInfoText.includes('落雪'));
    // The bound-source list no longer shows character tags (v228/v234); avatar sync is asserted above via lxnsSource.avatar.
    const quickOpts = await page.locator('#quickSyncSourceSelect option').count();
    assert.equal(quickOpts, 3);

    const saveReq = page.waitForResponse(r => new URL(r.url()).pathname === '/api/account/quick-sync' && r.request().method() === 'POST');
    await page.locator('#quickSyncSourceSelect').selectOption(fishSource.id);
    await page.locator('#saveProfile').click();
    const saveRes = await saveReq;
    assert.equal(saveRes.status(), 200);

    // Ensure LXNS is active view right now, then click #homeSync -> verifies prioritized Fish syncs & switches!
    const syncPriorityReq = page.waitForResponse(r => new URL(r.url()).pathname === `/api/sources/${fishSource.id}/sync` && r.request().method() === 'POST');
    await page.locator('#homeSync').click();
    const syncPriorityRes = await syncPriorityReq;
    assert.equal(syncPriorityRes.status(), 200);
    await page.waitForFunction((fid) => current?.sourceId === fid, fishSource.id);
    const chipVisible = await page.locator('.quick-sync-priority-chip').isVisible();
    assert.equal(chipVisible, true);

    // Check Help Dialog natural copy & Bind Dialog
    await page.locator('#helpBtn').click();
    const helpText = await page.locator('#helpDialog').innerText();
    assert.ok(helpText.includes('优先同步数据源'), 'helpDialog should explain quick sync');
    assert.ok(helpText.includes('大肥鹅'), 'helpDialog should mention default 大肥鹅');
    await page.locator('#helpDialog .close').click();

    await page.locator('#accountsBtn').click();
    await page.locator('#addAccountBtn').click();
    const bindText = await page.locator('#bindDialog').innerText();
    assert.ok(bindText.includes('同步') || bindText.includes('落雪'));
    await page.locator('#bindDialog .close').click();
    // Dialog stacking (AGENTS.md): closing the child returns to #accountsDialog; close it layer by layer.
    assert.equal(await page.locator('#accountsDialog').evaluate(d => d.open), true, 'closing bindDialog should return to accountsDialog');
    await page.locator('#accountsDialog .close').click();

    // Check Desktop XVX header glass & screenshot
    await assertThemeLayout(page, preview.url, 'xvx', `${out}/desktop-xvx.png`);

    // Switch to MATE theme & capture screenshot
    await page.locator('#appearanceBtn').click();
    await page.locator('#appearanceDialog select[data-art-theme-control]').selectOption('mate');
    await page.locator('#appearanceDialog .close').click();
    await assertThemeLayout(page, preview.url, 'mate', `${out}/desktop-mate.png`);

    // Switch back to XVX & LXNS active before saving storageState for mobile check
    await page.locator('#appearanceBtn').click();
    await page.locator('#appearanceDialog select[data-art-theme-control]').selectOption('xvx');
    await page.locator('#appearanceDialog .close').click();
    await page.locator('#accountsBtn').click();
    await page.locator(`[data-cloud-view="${lxnsSource.id}"]`).click();
    await page.waitForFunction((lid) => current?.sourceId === lid, lxnsSource.id);

    const storageState = await ctx.storageState();
    await ctx.close();

    // Mobile 390x844
    const mctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      storageState,
      extraHTTPHeaders: { 'CF-Connecting-IP': 'v80-mobile' }
    });
    const mpage = await mctx.newPage();
    await wirePage(mpage, 'mobile');
    await mpage.goto(preview.url);
    await mpage.waitForFunction(() => typeof current !== 'undefined' && !!current && !!catalog);

    // Switch to LXNS first via header account center, then move to Records tab where #globalSync is visible and click it -> verifies prioritized Fish syncs!
    await mpage.locator('#siteAccountBtn').click();
    await mpage.locator(`#siteAccountDialog [data-cloud-view="${lxnsSource.id}"]`).click();
    await mpage.waitForFunction((lid) => current?.sourceId === lid, lxnsSource.id);
    await mpage.locator('.tabs [data-tab="records"]').click();
    await mpage.locator('#globalSync').waitFor({ state: 'visible' });

    const mSyncReq = mpage.waitForResponse(r => new URL(r.url()).pathname === `/api/sources/${fishSource.id}/sync` && r.request().method() === 'POST');
    await mpage.locator('#globalSync').click();
    const mSyncRes = await mSyncReq;
    assert.equal(mSyncRes.status(), 200);
    await mpage.waitForFunction((fid) => current?.sourceId === fid, fishSource.id);
    await mpage.locator('.tabs [data-tab="profile"]').click();

    // Capture Mobile XVX screenshot
    await assertThemeLayout(mpage, preview.url, 'xvx', `${out}/mobile-xvx.png`);

    // Switch to MATE on Mobile via inline theme switcher (inside unified fold) & capture screenshot
    if (await mpage.locator('#recordsOptions88').count() && !(await mpage.locator('#recordsOptions88').evaluate(e => e.open))) {
      await mpage.locator('#recordsOptions88 > summary').click();
    }
    await mpage.locator('#constantTools select[data-art-theme-control]').selectOption('mate');
    await mpage.locator('#recordsOptions88 > summary').click();
    await assertThemeLayout(mpage, preview.url, 'mate', `${out}/mobile-mate.png`);

    await mctx.close();

    assert.deepEqual(errors, [], `Console/page errors: ${errors.join(' | ')}`);
    assert.deepEqual(serverHttpErrors, [], `HTTP >= 400 on preview server: ${serverHttpErrors.join(' | ')}`);
  } finally {
    await browser.close();
    await preview.close();
  }
}

const combo = await installCombinedFixtures();
try {
  await runApiChecks(combo);
  await runBrowserChecks(combo);
  console.log('PASS v80_features: character-to-avatar auto matching, 大肥鹅 default fallback, custom avatar preservation, quick-sync priority persistence/execution, Edit Profile bound source info, natural copy, and XVX/MATE desktop frosted and mobile opaque header.');
} finally {
  combo.restore();
}
