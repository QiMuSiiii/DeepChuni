import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import { previewServer } from './preview-server.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const out = '.work/validation/v83';
await fs.mkdir(out, { recursive: true });

const preview = await previewServer();
const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome',
  headless: true,
});

const errors = [];
try {
  // 1. Mobile (390x844) X-VERSE-X verification
  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mpage = await mctx.newPage();
  mpage.on('pageerror', e => errors.push(`mobile: ${e.message}`));
  await mpage.goto(preview.url, { waitUntil: 'domcontentloaded' });
  await mpage.waitForFunction(() => typeof current !== 'undefined' && !!current && !!queryCatalog && !queryBusy && current.demoScope);
  await mpage.selectOption('#guestDemoPreset', 'sample-gold');
  await mpage.waitForFunction(() => current.demoId === 'sample-gold' && !!queryCatalog && !queryBusy);
  await mpage.waitForSelector('#homeQuickBar');
  await mpage.waitForSelector('#homeNextGoals .insight-goal');

  const build = await mpage.evaluate(() => fetch('/api/build').then(r => r.json()));
  assert.match(build.version, /^v\d+$/);assert.ok(Number(build.version.slice(1))>=83);

  // v197 added a guest-only onboarding card above the quick bar; dismiss it the way a user would
  // (logged-in players never see it) before checking the fold.
  if (await mpage.locator('#onboardDismiss197').isVisible()) {
    await mpage.click('#onboardDismiss197');
    await mpage.waitForSelector('#homeNextGoals h3');
  }
  const mobileProfile = await mpage.evaluate(() => {
    const bar = document.querySelector('#homeQuickBar');
    const btns = [...bar.querySelectorAll('button')];
    const tops = btns.map(b => b.getBoundingClientRect().top);
    const barRect = bar.getBoundingClientRect();
    const goals = document.querySelector('#homeNextGoals');
    const firstGoal = goals?.querySelector('.insight-goal');
    return {
      overflowX: document.documentElement.scrollWidth - window.innerWidth,
      labels: btns.map(b => b.textContent.trim()),
      topSpread: Math.max(...tops) - Math.min(...tops),
      barBottom: Math.round(barRect.bottom),
      hasLegacyDashboard: !!document.querySelector('.home-tool-dashboard'),
      goalsHeading: goals?.querySelector('h3')?.textContent.trim(),
      goalsTop: goals ? Math.round(goals.getBoundingClientRect().top) : 9999,
      firstGoalTop: firstGoal ? Math.round(firstGoal.getBoundingClientRect().top) : 9999,
      firstGoalBottom: firstGoal ? Math.round(firstGoal.getBoundingClientRect().bottom) : 9999,
    };
  });
  assert.equal(mobileProfile.overflowX, 0, 'mobile profile must not overflow horizontally');
  assert.deepEqual(mobileProfile.labels, ['推 Rating', '补 OP', '随机抽曲', '工具箱', '＋']);
  assert.ok(mobileProfile.topSpread <= 4, `quick bar wrapped across rows: ${mobileProfile.topSpread}`);
  assert.equal(mobileProfile.hasLegacyDashboard, false, 'legacy multi-row dashboard must be removed');
  assert.equal(mobileProfile.goalsHeading, '下一步目标');
  assert.ok(mobileProfile.firstGoalTop < 844, `first Next Goal card should appear within 844px mobile fold, got ${mobileProfile.firstGoalTop}`);

  await mpage.evaluate(() => { document.querySelector('#toast').textContent = ''; });
  await mpage.screenshot({ path: `${out}/mobile-xvx-profile.png` });

  // 2. Toolbox dialog: all tools + customizable 3 slots persisted across reload + reset
  await mpage.locator('#openToolboxBtn').click();
  await mpage.waitForSelector('#toolboxDialog[open]');
  const toolboxCount = await mpage.locator('#toolboxDialog [data-toolbox-id]').count();
  assert.ok(toolboxCount >= 12, `toolbox should contain original 10 + v105 tools (>=12), got ${toolboxCount}`);
  await mpage.screenshot({ path: `${out}/mobile-xvx-toolbox.png` });

  // Customize shortcuts to friend lookup / growth / version impact
  await mpage.selectOption('#toolboxDialog [data-slot-index="0"]', 'lookup');
  await mpage.selectOption('#toolboxDialog [data-slot-index="1"]', 'growth');
  await mpage.selectOption('#toolboxDialog [data-slot-index="2"]', 'versions');
  const updatedLabels = await mpage.evaluate(() => [...document.querySelectorAll('#homeQuickBar [data-home-tool]')].map(b => b.textContent.trim()));
  assert.deepEqual(updatedLabels, ['好友查分', '成长战报', '定数变化']);

  // Check de-duplication swap when choosing already pinned option in another slot
  await mpage.selectOption('#toolboxDialog [data-slot-index="0"]', 'growth');
  const swappedLabels = await mpage.evaluate(() => [...document.querySelectorAll('#homeQuickBar [data-home-tool]')].map(b => b.textContent.trim()));
  assert.deepEqual(swappedLabels, ['成长战报', '好友查分', '定数变化']);

  // Reload to verify persistence in localStorage
  await mpage.reload({ waitUntil: 'domcontentloaded' });
  await mpage.waitForSelector('#homeQuickBar');
  const persistedLabels = await mpage.evaluate(() => [...document.querySelectorAll('#homeQuickBar [data-home-tool]')].map(b => b.textContent.trim()));
  assert.deepEqual(persistedLabels, ['成长战报', '好友查分', '定数变化']);

  // Restore default 3 slots
  await mpage.locator('#openToolboxBtn').click();
  await mpage.waitForSelector('#resetHomeShortcuts');
  await mpage.locator('#resetHomeShortcuts').click();
  await mpage.locator('#toolboxDialog .dialoghead button').click();
  const resetLabels = await mpage.evaluate(() => [...document.querySelectorAll('#homeQuickBar [data-home-tool]')].map(b => b.textContent.trim()));
  assert.deepEqual(resetLabels, ['推 Rating', '补 OP', '随机抽曲']);

  // 3. Calculator frosted glass + Footer unclipped bounds & copy fix (390px and 320px)
  await mpage.locator('[data-tab="calculator"]').click();
  await mpage.waitForSelector('#calculatorPage:not([hidden])');
  const calcStats = await mpage.evaluate(() => {
    const page = document.querySelector('#calculatorPage');
    const panel = page?.querySelector('.calcpanel');
    const footer = document.querySelector('.footer');
    const fRect = footer?.getBoundingClientRect();
    const btns = [...document.querySelectorAll('.footer-actions a, .footer-actions button')];
    const clipped = btns.filter(b => {
      const r = b.getBoundingClientRect();
      return r.left < -1 || r.right > window.innerWidth + 1 || r.left < fRect.left - 1 || r.right > fRect.right + 1;
    }).map(b => b.textContent.trim());
    return {
      overflowX: document.documentElement.scrollWidth - window.innerWidth,
      pageBg: getComputedStyle(page).backgroundColor,
      panelBg: getComputedStyle(panel).backgroundColor,
      footerBg: getComputedStyle(footer).backgroundColor,
      footerText: footer?.innerText || '',
      clippedButtons: clipped,
    };
  });
  assert.equal(calcStats.overflowX, 0);
  assert.notEqual(calcStats.pageBg, 'rgb(255, 255, 255)');
  assert.notEqual(calcStats.panelBg, 'rgb(255, 255, 255)');
  assert.notEqual(calcStats.footerBg, 'rgb(255, 255, 255)');
  assert.ok(calcStats.footerText.includes('DeepChuni')&&calcStats.footerText.includes('© SEGA')&&!/游戏素材 © SEGA|支持落雪与水鱼同步|不隶属于/.test(calcStats.footerText), 'footer keeps the site name, the v197 legal line (footer-legal197) and actions without the removed copy');
  assert.deepEqual(calcStats.clippedButtons, [], `footer buttons clipped: ${calcStats.clippedButtons.join(', ')}`);

  await mpage.evaluate(() => document.querySelector('.footer')?.scrollIntoView({ block: 'end' }));
  await mpage.waitForTimeout(100);
  await mpage.screenshot({ path: `${out}/mobile-xvx-calculator-footer.png` });

  // Narrow 320px mobile width check for footer + quick bar
  await mpage.setViewportSize({ width: 320, height: 844 });
  const narrow320 = await mpage.evaluate(() => {
    const footer = document.querySelector('.footer');
    const fRect = footer.getBoundingClientRect();
    const btns = [...document.querySelectorAll('.footer-actions a, .footer-actions button')];
    return {
      overflowX: document.documentElement.scrollWidth - window.innerWidth,
      clipped: btns.filter(b => {
        const r = b.getBoundingClientRect();
        return r.left < fRect.left - 1 || r.right > fRect.right + 1 || r.right > window.innerWidth + 1;
      }).map(b => b.textContent.trim()),
    };
  });
  assert.equal(narrow320.overflowX, 0, '320px viewport must not overflow horizontally');
  assert.deepEqual(narrow320.clipped, [], '320px footer buttons must not clip');
  await mpage.setViewportSize({ width: 390, height: 844 });

  // 4. Community page (chunirec stats + local sample compressed & glass)
  await mpage.locator('[data-tab="community"]').click();
  await mpage.waitForSelector('#externalTableWrap table');
  const chuniStats = await mpage.evaluate(() => {
    const page = document.querySelector('#communityPage');
    const fold = page?.querySelector('.community-help-fold');
    const th = document.querySelector('#externalTableWrap th');
    const tableScroll = document.querySelector('#externalTableWrap .table-scroll');
    const tableRect = document.querySelector('#externalTableWrap').getBoundingClientRect();
    return {
      overflowX: document.documentElement.scrollWidth - window.innerWidth,
      pageBg: getComputedStyle(page).backgroundColor,
      thBg: getComputedStyle(th).backgroundColor,
      tableScrollBg: getComputedStyle(tableScroll).backgroundColor,
      helpFoldOpen: !!fold?.open,
      tableTop: Math.round(tableRect.top),
    };
  });
  await mpage.screenshot({ path: `${out}/mobile-xvx-community-chunirec.png` });
  assert.equal(chuniStats.overflowX, 0);
  assert.notEqual(chuniStats.pageBg, 'rgb(255, 255, 255)');
  assert.notEqual(chuniStats.thBg, 'rgb(255, 255, 255)');
  assert.notEqual(chuniStats.tableScrollBg, 'rgb(255, 255, 255)');
  assert.equal(chuniStats.helpFoldOpen, false, 'chunirec methodology fold starts collapsed');
  assert.ok(chuniStats.tableTop < 760, `chunirec table should be visible immediately without scrolling, top=${chuniStats.tableTop}`);

  // Local community mode
  await mpage.locator('[data-community-mode="local"]').click();
  await mpage.waitForSelector('#communityResult .empty');
  const localStats = await mpage.evaluate(() => {
    const fold = document.querySelector('#communityParticipateFold');
    const resultRect = document.querySelector('#communityResult').getBoundingClientRect();
    return {
      overflowX: document.documentElement.scrollWidth - window.innerWidth,
      foldOpen: !!fold?.open,
      resultTop: Math.round(resultRect.top),
    };
  });
  await mpage.screenshot({ path: `${out}/mobile-xvx-community-local.png` });
  assert.equal(localStats.overflowX, 0);
  assert.equal(localStats.foldOpen, false, 'self-sample consent panel starts collapsed');
  assert.ok(localStats.resultTop < 680, `local sample results should appear immediately without scrolling, top=${localStats.resultTop}`);

  // Open consent panel and check .community-status-pill .pill-copy does not wrap vertically per character
  await mpage.locator('#communityParticipateFold > summary').click();
  const pillStats = await mpage.evaluate(() => {
    const copy = document.querySelector('#communityDataSourceNote .pill-copy');
    const r = copy?.getBoundingClientRect();
    return {
      width: r ? Math.round(r.width) : 0,
      height: r ? Math.round(r.height) : 0,
    };
  });
  assert.ok(pillStats.width > 160, `status pill text should flow horizontally, width=${pillStats.width}`);
  assert.ok(pillStats.height <= 90, `status pill text should not wrap vertically char-by-char, height=${pillStats.height}`);

  // 5. Switch to MATE theme on mobile (expanding unified settings fold) and capture Profile + Community
  await mpage.locator('[data-tab="profile"]').click();
  if (await mpage.locator('#recordsOptions88').count() && !(await mpage.locator('#recordsOptions88').evaluate(e => e.open))) {
    await mpage.locator('#recordsOptions88 > summary').click();
  }
  await mpage.locator('#constantTools select[data-art-theme-control]').waitFor();
  await mpage.locator('#constantTools select[data-art-theme-control]').selectOption('mate');
  await mpage.locator('#recordsOptions88 > summary').click();
  await mpage.waitForFunction(() => document.body.dataset.artTheme === 'mate');
  await mpage.evaluate(() => { document.querySelector('#toast').textContent = ''; });
  await mpage.screenshot({ path: `${out}/mobile-mate-profile.png` });

  await mpage.locator('[data-tab="community"]').click();
  await mpage.waitForSelector('#communityPage:not([hidden])');
  const matePageBg = await mpage.evaluate(() => getComputedStyle(document.querySelector('#communityPage')).backgroundColor);
  assert.notEqual(matePageBg, 'rgb(255, 255, 255)');
  await mpage.screenshot({ path: `${out}/mobile-mate-community.png` });
  await mctx.close();

  // 6. Desktop (1440x900) check
  const dctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const dpage = await dctx.newPage();
  dpage.on('pageerror', e => errors.push(`desktop: ${e.message}`));
  await dpage.goto(preview.url, { waitUntil: 'domcontentloaded' });
  await dpage.waitForFunction(() => typeof current !== 'undefined' && !!current && !!queryCatalog && !queryBusy && current.demoScope);
  await dpage.selectOption('#guestDemoPreset', 'sample-gold');
  await dpage.waitForFunction(() => current.demoId === 'sample-gold' && !!queryCatalog && !queryBusy);
  await dpage.waitForSelector('#homeQuickBar');
  const desktopProfile = await dpage.evaluate(() => {
    const btns = [...document.querySelectorAll('#homeQuickBar button')];
    const tops = btns.map(b => b.getBoundingClientRect().top);
    return {
      overflowX: document.documentElement.scrollWidth - window.innerWidth,
      topSpread: Math.max(...tops) - Math.min(...tops),
    };
  });
  assert.equal(desktopProfile.overflowX, 0);
  assert.ok(desktopProfile.topSpread <= 4);
  await dpage.screenshot({ path: `${out}/desktop-xvx-profile.png` });

  await dpage.locator('[data-tab="community"]').click();
  await dpage.waitForSelector('#externalTableWrap table');
  assert.equal(await dpage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), 0);
  await dpage.screenshot({ path: `${out}/desktop-xvx-community.png` });
  await dctx.close();

  assert.deepEqual(errors, [], `Page errors: ${errors.join(' | ')}`);
  console.log('PASS v83_features:', JSON.stringify({
    version: build.version,
    mobileProfile,
    toolboxCount,
    calcStats: { pageBg: calcStats.pageBg, panelBg: calcStats.panelBg, footerBg: calcStats.footerBg },
    chuniStats,
    localStats,
    pillStats,
  }));
} finally {
  await browser.close();
  await preview.close();
}
