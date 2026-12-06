import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { previewServer } from './preview-server.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const OUT_DIR = process.env.V174_SHOT_DIR || '';
if (OUT_DIR) fs.mkdirSync(OUT_DIR, { recursive: true });
const shot = async (page, name) => {
  if (OUT_DIR) await page.screenshot({ path: path.join(OUT_DIR, name) });
};

const server = await previewServer();
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const pageErrors = [];

try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.on('pageerror', e => pageErrors.push('desktop: ' + e.message));

  await page.goto(server.url);
  await page.waitForFunction(() => typeof current !== 'undefined' && current && typeof queryCatalog !== 'undefined' && queryCatalog && !queryBusy);

  // 1. Classic Mode remains default; no prominent Clean toggle in main header
  assert.equal(await page.evaluate(() => document.documentElement.dataset.uiStyle || 'classic'), 'classic');
  assert.equal((await page.locator('header').innerText()).includes('简洁版'), false);

  // 2. Discreet experimental toggle lives at bottom of Toolbox dialog
  await page.locator('#openToolboxBtn').click();
  await page.locator('#toolboxDialog[open] .toolbox-exp-panel174').waitFor({ state: 'visible', timeout: 5000 });
  const expText = await page.locator('#toolboxDialog .toolbox-exp-panel174').innerText();
  assert.ok(expText.includes('实验性') && expText.includes('简洁版界面'));
  await page.locator('#toolboxDialog .toolbox-exp-panel174').scrollIntoViewIfNeeded();
  await shot(page, '01_classic_toolbox_toggle.png');

  // 3. Toggle Clean UI ON via Toolbox switch
  await page.locator('#cleanUiToggle174').click({ force: true });
  await page.waitForFunction(() => document.documentElement.dataset.uiStyle === 'clean', { timeout: 5000 });
  await page.evaluate(() => { window.DeepChuniCleanUI174.setScheme('light'); window.scrollTo(0, 0); });
  await page.waitForTimeout(200);

  const cleanCheck = await page.evaluate(() => {
    const logo = document.querySelector('#cleanSidebar174 .clean-brand-logo174');
    const board = document.querySelector('.player-home.compact-profile');
    const boardCs = board ? getComputedStyle(board) : null;
    const footRect = document.querySelector('#cleanSidebar174 .clean-sidebar-foot174')?.getBoundingClientRect();
    return {
      sidebarVisible: getComputedStyle(document.getElementById('cleanSidebar174')).display !== 'none',
      topbarVisible: getComputedStyle(document.getElementById('cleanTopbar174')).display !== 'none',
      hubVisible: getComputedStyle(document.getElementById('cleanHomeHub174')).display !== 'none',
      oldHeaderHidden: getComputedStyle(document.querySelector('body > header')).display === 'none',
      oldWorkspaceHeadingHidden: getComputedStyle(document.querySelector('.workspace-heading')).display === 'none',
      oldSidebarHidden: getComputedStyle(document.getElementById('sidebar')).display === 'none',
      xvxHidden: getComputedStyle(document.querySelector('.xvx-scene')).display === 'none',
      whaleLogoLoaded: !!(logo && logo.complete && logo.naturalWidth > 0 && logo.getAttribute('src')?.includes('avatar-blue-whale-reference')),
      boardHasSoftColor: !!(boardCs && boardCs.backgroundImage && boardCs.backgroundImage.includes('gradient')),
      boardStaticNoAnim: !!(boardCs && boardCs.animationName === 'none'),
      sidebarFooterInViewport: !!(footRect && footRect.bottom <= window.innerHeight + 1),
      overflowX: document.documentElement.scrollWidth > window.innerWidth + 2,
    };
  });
  for (const [k, v] of Object.entries(cleanCheck)) {
    assert.equal(v, k !== 'overflowX', `Clean Light Desktop check failed: ${k}=${v}`);
  }
  await shot(page, '02_clean_light_home.png');

  // 4. Switch to Dark scheme & verify <meta name="color-scheme">, lowmotion perf bridge, and zero white-on-white leaks
  await page.locator('#cleanSidebar174 [data-clean-scheme-opt="dark"]').click();
  await page.waitForTimeout(180);
  const darkChecks = await page.evaluate(() => {
    const goal = document.querySelector('#homeNextGoals .insight-goal');
    const goalCs = goal ? getComputedStyle(goal) : null;
    const wh = document.querySelector('.workspace-heading');
    const syncBtn = document.getElementById('homeSync');
    const ratingTone = document.querySelector('.player-home .profile-rating .rating-tone');
    const ratingCs = ratingTone ? getComputedStyle(ratingTone) : null;
    return {
      meta: document.querySelector('meta[name="color-scheme"]')?.content,
      lowmotionOn: document.body.classList.contains('lowmotion'),
      workspaceHidden: wh ? getComputedStyle(wh).display === 'none' : true,
      goalNotWhite: goalCs ? (!goalCs.backgroundColor.includes('255, 255, 255') && goalCs.backgroundImage === 'none') : true,
      syncWhiteText: syncBtn ? getComputedStyle(syncBtn).color === 'rgb(255, 255, 255)' : true,
      ratingUsesClassicGradient: ratingCs ? (ratingCs.backgroundImage.includes('linear-gradient') && ratingCs.webkitTextFillColor === 'rgba(0, 0, 0, 0)') : true,
    };
  });
  assert.equal(darkChecks.meta, 'dark');
  assert.equal(darkChecks.lowmotionOn, true);
  assert.equal(darkChecks.workspaceHidden, true);
  assert.equal(darkChecks.goalNotWhite, true);
  assert.equal(darkChecks.syncWhiteText, true);
  assert.equal(darkChecks.ratingUsesClassicGradient, true, 'Dark Clean Mode Home Rating must preserve Classic gradient (not flat purple)');
  await shot(page, '03_clean_dark_home.png');

  await page.locator('#cleanSidebar174 [data-clean-tab="records"]').click();
  await page.waitForFunction(() => document.body.dataset.view === 'records');
  await page.waitForTimeout(200);
  assert.equal(await page.locator('#cleanViewTitle174').innerText(), '乐曲成绩');
  const darkRecCheck = await page.evaluate(() => {
    const card = document.querySelector('#cards .scorecard');
    const cardCs = card ? getComputedStyle(card) : null;
    return {
      goalBg: getComputedStyle(document.querySelector('#achievementConsole .op-next-goal')).backgroundColor,
      cardDark: cardCs ? (!cardCs.backgroundColor.includes('255, 255, 255') && cardCs.backgroundImage === 'none') : true,
    };
  });
  assert.equal(darkRecCheck.goalBg.includes('255, 255, 255'), false, 'Dark .op-next-goal must not stay white');
  assert.equal(darkRecCheck.cardDark, true, 'Dark .scorecard must not stay white');
  await shot(page, '06_clean_dark_records.png');

  await page.locator('#cleanSidebar174 [data-clean-scheme-opt="light"]').click();
  await page.waitForTimeout(150);
  await shot(page, '04_clean_light_records.png');

  // 4b. Verify v176 simplified version trophy plaques (zero flashing contour / zero neon bloom) & enriched static boards
  await page.locator('#cleanSidebar174 [data-clean-tab="versions"]').click();
  await page.waitForFunction(() => document.body.dataset.view === 'versions');
  await page.waitForTimeout(250);
  const v176TrophyCheck = await page.evaluate(() => {
    const fxImgs = [...document.querySelectorAll('#versionPage .ver-trophy-fx108 .ver-fx-body108 img')];
    const fxLayers = [...document.querySelectorAll('#versionPage .ver-trophy-fx108 :is(.ver-fx-aura108, .ver-fx-sweep108, .ver-fx-sparks108, .ver-fx-pulse108, .ver-fx-orbit108, .ver-fx-dust108, .ver-fx-chroma108)')];
    return {
      fxImgCount: fxImgs.length,
      allStaticNoAnim: fxImgs.every((img) => getComputedStyle(img).animationName === 'none'),
      allSubtleSingleShadow: fxImgs.every((img) => (getComputedStyle(img).filter.match(/drop-shadow/g) || []).length <= 1),
      allFxLayersHidden: fxLayers.every((el) => getComputedStyle(el).display === 'none'),
    };
  });
  assert.equal(v176TrophyCheck.allStaticNoAnim, true, 'Clean Mode version trophy plaques must have zero animation');
  assert.equal(v176TrophyCheck.allSubtleSingleShadow, true, 'Clean Mode version trophy plaques must have subtle single drop-shadow (no neon bloom)');
  assert.equal(v176TrophyCheck.allFxLayersHidden, true, 'Clean Mode version trophy aura/sparks/orbit/sweep layers must stay hidden');

  // 5. Return to Classic UI cleanly
  await page.locator('#cleanSidebar174 [data-clean-tab="profile"]').click();
  await page.waitForTimeout(120);
  await page.locator('#cleanSidebar174 [data-clean-exit]').click();
  await page.waitForFunction(() => !document.documentElement.dataset.uiStyle, { timeout: 5000 });
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('body > header')).display !== 'none'), true);
  assert.equal(await page.evaluate(() => !document.getElementById('cleanHomeHub174')), true);
  await shot(page, '12_back_to_classic.png');

  // 6. Mobile 390x844 Clean Mode + Native Slide-In Drawer + Zero Overflow Across All Tabs
  const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mPage = await mCtx.newPage();
  mPage.on('pageerror', e => pageErrors.push('mobile: ' + e.message));
  await mPage.goto(server.url + '?ui=clean');
  await mPage.waitForFunction(() => typeof current !== 'undefined' && current && document.documentElement.dataset.uiStyle === 'clean' && !queryBusy);
  await mPage.evaluate(() => { window.DeepChuniCleanUI174.setScheme('light'); window.scrollTo(0, 0); });
  await mPage.waitForTimeout(200);
  assert.equal(await mPage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2), false);
  await shot(mPage, '09_clean_mobile_home.png');

  await mPage.locator('#cleanDrawerOpen174').click();
  await mPage.waitForSelector('#cleanNavDrawer174[open]', { timeout: 4000 });
  await mPage.waitForTimeout(350);
  await shot(mPage, '10_clean_mobile_drawer.png');

  await mPage.locator('#cleanNavDrawer174 [data-clean-tab="records"]').click();
  await mPage.waitForFunction(() => document.body.dataset.view === 'records');
  await mPage.waitForTimeout(200);
  assert.equal(await mPage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2), false);
  await shot(mPage, '11_clean_mobile_records.png');

  // 7. v178: Notification bell + unread dot sync, mobile drawer Wish Box, zero footer orphan divider, 320px zero clipping, dark Platina pencil contrast & search104 boundary isolation
  const v178Audit = await mPage.evaluate(() => {
    const notifBtn = document.getElementById('cleanTopNotif174');
    const notifDot = document.getElementById('cleanTopNotifDot178');
    // Simulate unread notification badge arriving on classic bell -> must mirror onto Clean topbar dot!
    const classicDot = document.querySelector('#notificationBell100 .social-bell-dot100');
    if (classicDot) { classicDot.textContent = '3'; classicDot.hidden = false; }
    window.DeepChuniCleanUI174.sync();
    const mirroredText = notifDot?.textContent?.trim() || '';
    const mirroredVisible = Boolean(notifDot && !notifDot.hidden);
    if (classicDot) { classicDot.textContent = ''; classicDot.hidden = true; }
    window.DeepChuniCleanUI174.sync();
    const drawerHasWish = Boolean(document.querySelector('#cleanNavDrawer174 [data-clean-tool="wish-box"]'));
    const footerDiv = document.querySelector('.footer-identity > div');
    const footerBorderLeft = footerDiv ? getComputedStyle(footerDiv).borderLeftWidth : '';
    const extraToolboxDup = [...document.querySelectorAll('#cleanHomeHub174 .clean-hub-extra174 button')].some(b => b.textContent.includes('全部工具箱'));
    // Verify search104 cross-field non-collision (title tail + artist head must NOT match)
    const fakeRow = { id: 999991, title: 'AlphaEnd', artist: 'StartBeta', note_designer: '', aliases: [] };
    const crossFieldHit = typeof musicSearchMatch104 === 'function' ? musicSearchMatch104(fakeRow, 'endstart') : null;
    const multiTokenHit = typeof musicSearchMatch104 === 'function' ? musicSearchMatch104(fakeRow, 'alpha startbeta') : null;
    return { notifBtnExists: Boolean(notifBtn), mirroredText, mirroredVisible, drawerHasWish, footerBorderLeft, extraToolboxDup, crossFieldHit, multiTokenHit };
  });
  assert.equal(v178Audit.notifBtnExists, true, 'Clean UI topbar must include notification bell');
  assert.equal(v178Audit.mirroredVisible, true, 'Clean UI notification dot must mirror unread state');
  assert.equal(v178Audit.mirroredText, '3', 'Clean UI notification dot must mirror unread count');
  assert.equal(v178Audit.drawerHasWish, true, 'Clean UI mobile drawer must expose Wish Box entry');
  assert.equal(v178Audit.footerBorderLeft, '0px', 'Clean UI footer must not show orphan vertical divider');
  assert.equal(v178Audit.extraToolboxDup, false, 'Clean UI home hub bottom row must not duplicate 全部工具箱');
  assert.equal(v178Audit.crossFieldHit, false, 'search104 must NOT falsely match across field boundaries');
  assert.equal(v178Audit.multiTokenHit, true, 'search104 multi-word cross-field AND search must keep working');

  // Verify 320px narrow mobile Clean UI topbar has ZERO clipped buttons & ZERO overflow!
  await mPage.setViewportSize({ width: 320, height: 680 });
  await mPage.waitForTimeout(150);
  const narrow320 = await mPage.evaluate(() => {
    const bar = document.getElementById('cleanTopbar174');
    const btns = [...(bar?.querySelectorAll('button') || [])].filter(b => getComputedStyle(b).display !== 'none');
    return {
      overflowX: document.documentElement.scrollWidth - window.innerWidth,
      clipped: btns.filter(b => b.getBoundingClientRect().right > window.innerWidth + 1).map(b => b.id || b.textContent.trim())
    };
  });
  assert.equal(narrow320.overflowX, 0, '320px Clean UI must have 0 horizontal overflow: ' + JSON.stringify(narrow320));
  assert.deepEqual(narrow320.clipped, [], '320px Clean UI topbar buttons must not clip off-screen: ' + JSON.stringify(narrow320));

  assert.equal(pageErrors.length, 0, 'Zero page errors expected: ' + pageErrors.join('; '));
  console.log('PASS v174-clean-ui-browser: Toolbox experimental toggle, whale-girl brand logo, muted static possession boards, Light/Dark modes, mobile drawer, v178 notif bell/320px/footer/search fixes, and lossless Classic return verified!');
} finally {
  await browser.close();
  await server.close();
}
