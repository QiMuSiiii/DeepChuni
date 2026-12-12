import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import app from '../worker/index.js';
import { previewServer } from './preview-server.mjs';
import { lxnsFixture79 } from './lxns79-fixture.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const artifactDir = process.env.V138_SCREENSHOT_DIR || '';

const lxns = await lxnsFixture79();
// Character images come from chunithm.sega.jp / assets2.lxns.net / static.wikitide.net, which the
// server only passes through. Serve a local PNG for them so the test does not depend on those sites.
const upstreamPng = await fs.readFile(new URL('../src/assets/class-emblem/classemblem_medal_01.png', import.meta.url));
const fixtureFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  let host = '';
  try { host = new URL(input instanceof Request ? input.url : String(input)).hostname; } catch {}
  if (['chunithm.sega.jp', 'assets2.lxns.net', 'static.wikitide.net'].includes(host)) {
    return new Response(upstreamPng, { headers: { 'Content-Type': 'image/png', 'Content-Length': String(upstreamPng.length) } });
  }
  return fixtureFetch(input, init);
};
const server = await previewServer({
  app,
  overrides: {
    LXNS_CLIENT_ID: lxns.clientId,
    LXNS_CLIENT_SECRET: lxns.secret
  }
});
server.env.PUBLIC_ORIGIN = server.url;
const browser = await chromium.launch({ channel: 'chrome', headless: true });

try {
  // 1. Verify server /theme/:id?head=1 endpoint & framing for both headshot-capable & bundled full-body avatars
  const headResp = await fetch(`${server.url}/theme/character-480?head=1`);
  assert.equal(headResp.status, 200);
  const headType = headResp.headers.get('content-type') || '';
  assert.match(headType, /^image\/(webp|png|jpeg)/);

  const segaNoIdHead = await fetch(`${server.url}/theme/sega-irodori-midori-i14?head=1`);
  assert.equal(segaNoIdHead.status, 200);
  assert.match(segaNoIdHead.headers.get('content-type') || '', /^image\/(webp|png|jpeg)/);

  const uniResp = await fetch(`${server.url}/theme/uni-character?head=1`);
  assert.equal(uniResp.status, 200);
  assert.match(uniResp.headers.get('content-type') || '', /^image\/(webp|png|jpeg)/);

  // 2. Verify Browser Rendering: Big-Head Portraits, Full-Body Head/Face Auto-Framing, LXNS Equipped-Only, & Calibrated Same-Band Comparison
  for (const vp of [
    { name: 'mobile', width: 390, height: 844, isMobile: true },
    { name: 'desktop', width: 1440, height: 900, isMobile: false }
  ]) {
    const ctx = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      isMobile: vp.isMobile,
      hasTouch: vp.isMobile,
      timezoneId: 'Asia/Shanghai'
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));

    await page.goto(server.url, { waitUntil: 'load' });
    await page.waitForFunction(() => typeof current !== 'undefined' && Boolean(current && catalog && !queryBusy));

    // A. Verify official big-head portrait (character-480) on Profile Home card
    await page.evaluate(async () => {
      const p = { ...preferences(), avatar: 'character-480' };
      delete p.avatarData;
      localPreferences(p);
      renderHome();
    });
    await page.waitForFunction(() => {
      const img = document.querySelector('#editAvatar img');
      return img && img.complete && img.naturalWidth > 0 && img.src.includes('head=1');
    });
    await page.waitForTimeout(120);
    if (artifactDir) {
      await page.screenshot({ path: path.join(artifactDir, `v138_profile_headshot_char480_${vp.name}.png`), fullPage: false });
    }

    // B. Verify full-body avatar WITHOUT headshot (`uni-character`) automatically zooms & centers head/face inside .avatar-clip138 with ZERO overflow
    await page.evaluate(async () => {
      const p = { ...preferences(), avatar: 'uni-character' };
      delete p.avatarData;
      localPreferences(p);
      renderHome();
    });
    await page.waitForFunction(() => {
      const img = document.querySelector('#editAvatar img');
      return img && img.complete && img.naturalWidth > 0 && img.classList.contains('is-head-framed138');
    });
    const uniFraming = await page.evaluate(() => {
      const btn = document.querySelector('#editAvatar');
      const clip = btn.querySelector('.avatar-clip138');
      const img = clip.querySelector('img');
      const cs = getComputedStyle(img);
      const clipCs = getComputedStyle(clip);
      return {
        transform: img.style.transform,
        computedTransform: cs.transform,
        overflow: clipCs.overflow,
        btnRect: btn.getBoundingClientRect().toJSON(),
        clipRect: clip.getBoundingClientRect().toJSON()
      };
    });
    assert.match(uniFraming.transform, /scale\(/);
    assert.match(uniFraming.transform, /translate\(/);
    assert.equal(uniFraming.overflow, 'hidden');
    assert.ok(uniFraming.clipRect.width <= uniFraming.btnRect.width + 1);
    if (artifactDir) {
      await page.screenshot({ path: path.join(artifactDir, `v138_profile_fullbody_uni_${vp.name}.png`), fullPage: false });
    }

    // C. Verify Calibrated External Same-Band Comparison ("同分段数据对比" · v139 fitted+0.1 auto target without band selector or exposed formula)
    await page.locator('[data-tab="community"]').click();
    await page.locator('#communityPage [data-community-mode="radar"]').click();
    await page.locator('#gapRadarPanel105 .radar-card108').first().waitFor({ state: 'visible' });

    assert.equal(await page.locator('#gapRadarPanel105 #radarExtBandSel138').count(), 0);
    const cardsCount = await page.locator('#gapRadarPanel105 .radar-card108').count();
    assert.ok(cardsCount >= 1, `Expected weak/relative-weak cards in calibrated external mode, got ${cardsCount}`);
    const panelText = await page.locator('#gapRadarPanel105').innerText();
    assert.match(panelText, /同段中位数/);
    assert.match(panelText, /与中位数差/);
    assert.match(panelText, /同段排位/);
    assert.doesNotMatch(panelText, /真实 B50|拟合|校准|\d+\.\d\s*档/);

    const overflowRadar = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(overflowRadar <= 1, `Horizontal overflow on Radar (${vp.name}): ${overflowRadar}`);
    if (artifactDir) {
      await page.screenshot({ path: path.join(artifactDir, `v138_radar_weak_${vp.name}.png`), fullPage: false });
    }

    // Switch to Strong tab
    await page.locator('#gapRadarPanel105 [data-radar-mode="strong"]').click();
    await page.waitForTimeout(150);
    const strongCount = await page.locator('#gapRadarPanel105 .radar-card108').count();
    assert.ok(strongCount >= 1, `Expected strong cards in calibrated external mode, got ${strongCount}`);
    if (artifactDir) {
      await page.screenshot({ path: path.join(artifactDir, `v138_radar_strong_${vp.name}.png`), fullPage: false });
    }

    assert.deepEqual(errors, []);
    await ctx.close();
  }

  // 3. Verify LXNS source strictly retains ONLY the currently equipped character (even if stale v137 DB cache had 688 fake level:1 entries!)
  const authCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, timezoneId: 'Asia/Shanghai' });
  const headersAuth = { Origin: server.url };
  const reg = await authCtx.request.post(server.url + '/api/auth/register', {
    headers: headersAuth,
    data: { username: 'lxns138_tester', password: 'isolated-password138' }
  });
  assert.equal(reg.status(), 201);
  const bound = await authCtx.request.post(server.url + '/api/sources', {
    headers: headersAuth,
    data: { mode: 'personal', token: 'fixture-personal138' }
  });
  assert.equal(bound.status(), 200);
  const srcId = (await bound.json()).sourceId;

  // Inject stale v137 fake level:1 unequipped characters into D1 payload to prove v138 prunes them cleanly
  const rowBefore = await server.DB.prepare('SELECT payload FROM sources WHERE id=?').bind(srcId).first();
  const stalePay = JSON.parse(rowBefore.payload);
  stalePay.player.character = { id: 480, name: '明坂 芹菜', level: 107 };
  stalePay.characters = [{ id: 480, level: 107 }, { id: 10, level: 1 }, { id: 20, level: 1 }, { id: 30, level: 1 }];
  await server.DB.prepare('UPDATE sources SET payload=? WHERE id=?').bind(JSON.stringify(stalePay), srcId).run();

  const charRes = await authCtx.request.get(`${server.url}/api/sources/${srcId}/characters`);
  assert.equal(charRes.status(), 200);
  const charData = await charRes.json();
  assert.equal(charData.status, 'equipped_only');
  assert.equal(charData.lxnsEquippedOnly, true);
  assert.equal(charData.characters.length, 1);
  assert.equal(charData.characters[0].id, 480);
  assert.equal(charData.characters[0].level, 107);
  // My Characters & Avatar List MUST show full-body illustrations (no head=1), whereas Nameplate & Leaderboard use head=1!
  assert.equal(charData.characters[0].avatar, '/theme/character-480');

  // Verify POST refresh persists updated equipped character & level to D1
  lxns.character = { id: 500, name: '天王洲 なずな', level: 88 };
  const refreshRes = await authCtx.request.post(`${server.url}/api/sources/${srcId}/characters`, { headers: headersAuth, data: {} });
  assert.equal(refreshRes.status(), 200);
  const refreshData = await refreshRes.json();
  assert.equal(refreshData.characters.length, 1);
  assert.equal(refreshData.characters[0].id, 500);
  assert.equal(refreshData.characters[0].level, 88);
  const rowAfterRefresh = JSON.parse((await server.DB.prepare('SELECT payload FROM sources WHERE id=?').bind(srcId).first()).payload);
  assert.equal(rowAfterRefresh.player.character.id, 500);
  assert.equal(rowAfterRefresh.player.character.level, 88);

  // Verify clean focused single-card FULL-BODY UI in My Characters + FULL-BODY Avatar Library for LXNS user
  const authPage = await authCtx.newPage();
  await authPage.goto(server.url, { waitUntil: 'load' });
  await authPage.waitForFunction(() => typeof current !== 'undefined' && Boolean(current?.sourceId && !queryBusy));
  await authPage.locator('[data-tab="versions"]').click();
  await authPage.locator('#versionPage [data-ver-subtab="characters"]').click();
  await authPage.locator('#versionCharacterHost137 .net-chara-grid137.is-single138').waitFor({ state: 'visible' });
  assert.equal(await authPage.locator('#versionCharacterHost137 .net-chara-card137').count(), 1);
  assert.equal(await authPage.locator('#versionCharacterHost137 .net-chara-tier-pills137').count(), 0);
  const myCharaImgStyle = await authPage.locator('#versionCharacterHost137 .net-chara-img137').evaluate(img => ({
    src: img.getAttribute('src'),
    hasHeadClass: img.classList.contains('avatar-head138'),
    objectFit: getComputedStyle(img).objectFit
  }));
  assert.doesNotMatch(myCharaImgStyle.src || '', /head=1/);
  assert.equal(myCharaImgStyle.hasHeadClass, false);
  assert.equal(myCharaImgStyle.objectFit, 'contain');
  if (artifactDir) {
    await authPage.screenshot({ path: path.join(artifactDir, 'v138_my_characters_lxns_equipped_only_mobile.png'), fullPage: false });
  }

  // Verify Avatar Library shows full-body illustrations (no head=1, object-fit: contain)
  await authPage.evaluate(() => openAvatarLibrary());
  await authPage.locator('#mascotGallery[open] .avatar-library-art').first().waitFor({ state: 'visible' });
  const libImgStyle = await authPage.locator('#mascotGallery .avatar-library-art').first().evaluate(img => ({
    src: img.getAttribute('src'),
    objectFit: getComputedStyle(img).objectFit
  }));
  assert.doesNotMatch(libImgStyle.src || '', /head=1/);
  assert.equal(libImgStyle.objectFit, 'contain');
  await authPage.locator('#closeAvatarLibrary').click();

  // Verify penguin-regeneration (full-body dark background) also centers head/face on Nameplate
  await authPage.evaluate(async () => {
    goto('profile');
    const p = { ...preferences(), avatar: 'penguin-regeneration' };
    delete p.avatarData;
    localPreferences(p);
    renderHome();
  });
  await authPage.waitForFunction(() => {
    const img = document.querySelector('#editAvatar img');
    return img && img.complete && img.naturalWidth > 0 && img.classList.contains('is-head-framed138');
  });
  if (artifactDir) {
    await authPage.screenshot({ path: path.join(artifactDir, 'v138_profile_fullbody_penguin_regen_mobile.png'), fullPage: false });
  }

  await authCtx.close();
  console.log('PASS v138: official big-head portraits, full-body head/face centering, LXNS equipped-only character rule, and calibrated median+percentile same-band comparison verified.');
} finally {
  lxns.restore();
  await browser.close();
  await server.close();
}
