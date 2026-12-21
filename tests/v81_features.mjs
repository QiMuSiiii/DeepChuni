import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { previewServer } from './preview-server.mjs';

const require = createRequire(import.meta.url);
function loadPlaywright() {
  for (const candidate of [
    process.env.PLAYWRIGHT_MODULE,
    'playwright',
    path.resolve('.work/tooling76/node_modules/playwright')
  ].filter(Boolean)) {
    try { return require(candidate); } catch {}
  }
  throw Error('Playwright module not found');
}

const { chromium } = loadPlaywright();
const out = '.work/validation/v81';
await fs.mkdir(out, { recursive: true });

const preview = await previewServer();
const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome',
  headless: true
});

const errors = [];
try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(preview.url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => typeof current !== 'undefined' && !!current && !!queryCatalog && !queryBusy && current.demoScope);
  await page.selectOption('#guestDemoPreset', 'sample-gold');
  await page.waitForFunction(() => current.demoId === 'sample-gold' && !!queryCatalog && !queryBusy);

  const build = await page.evaluate(() => fetch('/api/build').then(r => r.json()));
  assert.match(build.version, /^v\d+$/);assert.ok(Number(build.version.slice(1))>=81);

  const checkGlassAndTopBar = async (label) => {
    const m = await page.evaluate(() => {
      const header = document.querySelector('body > header');
      const head = document.querySelector('body > header > .head');
      const headBtns = [...document.querySelectorAll('.headright .btn')].filter(b => getComputedStyle(b).display !== 'none');
      const qLabels = [...document.querySelectorAll('#constantTools > label')].filter(el => !el.classList.contains('checkbox-row') && !el.querySelector('#rankingMode'));
      const qt = document.querySelector('#constantTools');
      const tabs = document.querySelector('.tabs');
      const panel = document.querySelector('.insight-home') || document.querySelector('.scorecard');
      const hs = getComputedStyle(header);
      const ts = getComputedStyle(tabs);
      const qs = getComputedStyle(qt);
      const ps = panel ? getComputedStyle(panel) : null;
      return {
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        headerHeight: header.getBoundingClientRect().height,
        headBgColor: getComputedStyle(head).backgroundColor,
        headerBackdrop: hs.backdropFilter || hs.webkitBackdropFilter || '',
        headerBgImage: hs.backgroundImage || '',
        btnTopSpread: Math.max(...headBtns.map(b => b.getBoundingClientRect().top)) - Math.min(...headBtns.map(b => b.getBoundingClientRect().top)),
        queryHeight: qt.getBoundingClientRect().height,
        queryCount: qLabels.length,
        queryTopSpread: Math.max(...qLabels.map(l => l.getBoundingClientRect().top)) - Math.min(...qLabels.map(l => l.getBoundingClientRect().top)),
        tabsBgImage: ts.backgroundImage || '',
        tabsBgColor: ts.backgroundColor || '',
        queryBgImage: qs.backgroundImage || '',
        queryBackdrop: qs.backdropFilter || qs.webkitBackdropFilter || '',
        panelBgImage: ps?.backgroundImage || '',
        panelBgColor: ps?.backgroundColor || ''
      };
    });
    assert.ok(m.overflow <= 1, `${label}: horizontal overflow ${m.overflow}`);
    assert.equal(m.headBgColor, 'rgba(0, 0, 0, 0)', `${label}: .head transparent`);
    assert.equal(m.headerBackdrop, 'none', `${label}: header blur`); // v101 (src/performance101.css) removed backdrop blur from header / filter strip / dialogs for performance.
    assert.match(m.headerBgImage, /linear-gradient/, `${label}: header gradient`);
    assert.ok(m.btnTopSpread <= 3, `${label}: header buttons wrapped (spread ${m.btnTopSpread}px)`);
    assert.equal(m.queryCount, 2, `${label}: expected 2 primary query controls (曲库/定数版本; 版本主题 lives in 外观设置 since v342)`);
    assert.ok(m.queryTopSpread <= 3, `${label}: 曲库/定数版本 wrapped onto multiple rows (spread ${m.queryTopSpread}px)`);
    assert.equal(m.queryBackdrop, 'none', `${label}: query strip frosted blur`); // v101 (src/performance101.css) removed backdrop blur from header / filter strip / dialogs for performance.
    assert.notEqual(m.tabsBgColor, 'rgb(255, 255, 255)', `${label}: tabs not flat white slab`);
    assert.notEqual(m.panelBgColor, 'rgb(255, 255, 255)', `${label}: panel not flat white slab`);
    return m;
  };

  // Desktop XVX Profile
  const dXvx = await checkGlassAndTopBar('desktop-xvx-profile');
  await page.evaluate(() => { document.querySelector('#toast').textContent = ''; });
  await page.screenshot({ path: `${out}/desktop-xvx-profile.png` });

  // Desktop XVX Records -> B50 Mean check across modes
  await page.locator('[data-tab="records"]').click();
  await page.locator('[data-record-view="b50"]').click();
  await page.waitForFunction(() => !!queryCatalog && !queryBusy && !document.querySelector('#viewNote').hidden);

  const officialText = (await page.locator('#viewNote .b50-stat-summary').innerText()).split('\n')[0].trim();
  assert.match(officialText, /^均分：\d+\.\d{4}（Old \d+\.\d{4} \+ New \d+\.\d{4}）$/, `Unexpected official B50 summary: ${officialText}`);
  await page.screenshot({ path: `${out}/desktop-xvx-b50.png` });

  // Mixed B30 & Mixed B50 -> direct "均分：xx"
  await page.selectOption('#rankingMode', 'mixed30');
  const mix30Text = (await page.locator('#viewNote .b50-stat-summary').innerText()).split('\n')[0].trim();
  assert.match(mix30Text, /^均分：\d+\.\d{4}$/, `Unexpected mixed30 summary: ${mix30Text}`);
  assert.ok(!mix30Text.includes('Old'), 'mixed30 must not show Old+New breakdown');

  await page.selectOption('#rankingMode', 'mixed50');
  const mix50Text = (await page.locator('#viewNote .b50-stat-summary').innerText()).split('\n')[0].trim();
  assert.match(mix50Text, /^均分：\d+\.\d{4}$/, `Unexpected mixed50 summary: ${mix50Text}`);
  assert.ok(!mix50Text.includes('New'), 'mixed50 must not show Old+New breakdown');

  // Legacy LMN (22000) & LMNP (22500) -> direct "均分：xx"
  await page.selectOption('#rankingMode', 'official');
  await page.selectOption('#constantVersion', '22500');
  await page.waitForFunction(() => constantVersion === 22500 && !queryBusy && !!queryCatalog);
  const lmnpText = (await page.locator('#viewNote .b50-stat-summary').innerText()).split('\n')[0].trim();
  assert.match(lmnpText, /^均分：\d+\.\d{4}$/, `Unexpected LMNP summary: ${lmnpText}`);

  await page.selectOption('#constantVersion', '22000');
  await page.waitForFunction(() => constantVersion === 22000 && !queryBusy && !!queryCatalog);
  const lmnText = (await page.locator('#viewNote .b50-stat-summary').innerText()).split('\n')[0].trim();
  assert.match(lmnText, /^均分：\d+\.\d{4}$/, `Unexpected LMN summary: ${lmnText}`);

  // Switch back to X-VERSE-X (24500) and MATE theme desktop check
  await page.selectOption('#constantVersion', '24500');
  await page.waitForFunction(() => constantVersion === 24500 && !queryBusy && !!queryCatalog);
  await page.locator('[data-tab="profile"]').click();
  await page.locator('#appearanceBtn').click();
  await page.locator('#appearanceDialog select[data-art-theme-control]').selectOption('mate');
  await page.locator('#appearanceDialog .close').click();
  await page.waitForFunction(() => document.body.dataset.artTheme === 'mate');
  await checkGlassAndTopBar('desktop-mate-profile');
  await page.screenshot({ path: `${out}/desktop-mate-profile.png` });
  await ctx.close();

  // Mobile 390x844 (XVX + MATE, Profile + B50)
  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const mpage = await mctx.newPage();
  mpage.on('pageerror', e => errors.push(e.message));
  await mpage.goto(preview.url, { waitUntil: 'domcontentloaded' });
  await mpage.waitForFunction(() => typeof current !== 'undefined' && !!current && !!queryCatalog && !queryBusy && current.demoScope);
  await mpage.selectOption('#guestDemoPreset', 'sample-gold');
  await mpage.waitForFunction(() => current.demoId === 'sample-gold' && !!queryCatalog && !queryBusy);

  // Override page into mobile geometry check on Profile XVX
  await mpage.evaluate(() => { document.querySelector('#toast').textContent = ''; });
  const mxProfile = await (async () => {
    if (await mpage.locator('#recordsOptions88').count() && !(await mpage.locator('#recordsOptions88').evaluate(e => e.open))) {
      await mpage.locator('#recordsOptions88 > summary').click();
    }
    const m = await mpage.evaluate(() => {
      const header = document.querySelector('body > header');
      const headBtns = [...document.querySelectorAll('.headright .btn')].filter(b => getComputedStyle(b).display !== 'none');
      const qLabels = [...document.querySelectorAll('#constantTools > label')];
      const qControls = [...document.querySelectorAll('#constantTools > label > select, #constantTools > #includeDeletedWrap164')];
      const qt = document.querySelector('#constantTools');
      return {
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        headerHeight: header.getBoundingClientRect().height,
        btnSpread: Math.max(...headBtns.map(b => b.getBoundingClientRect().top)) - Math.min(...headBtns.map(b => b.getBoundingClientRect().top)),
        // The scope bar joins #constantTools as its own full-width row on mobile;
        // measure the 曲库 / 定数版本 / 含删除曲 row itself (bottoms aligned on one grid row).
        queryHeight: Math.max(...qLabels.map(l => l.getBoundingClientRect().bottom)) - qt.getBoundingClientRect().top,
        queryCount: qLabels.length,
        querySpread: Math.max(...qControls.map(el => el.getBoundingClientRect().bottom)) - Math.min(...qControls.map(el => el.getBoundingClientRect().bottom))
      };
    });
    assert.ok(m.overflow <= 1, `mobile profile overflow ${m.overflow}`);
    assert.ok(m.headerHeight <= 54, `mobile header too tall / wrapped: ${m.headerHeight}px`);
    assert.ok(m.btnSpread <= 3, `mobile header buttons wrapped: ${m.btnSpread}px`);
    assert.equal(m.queryCount, 3);
    assert.ok(m.queryHeight <= 72, `mobile #constantTools too tall / wrapped: ${m.queryHeight}px`);
    assert.ok(m.querySpread <= 3, `mobile 曲库/定数版本 wrapped: ${m.querySpread}px`);
    return m;
  })();
  await mpage.screenshot({ path: `${out}/mobile-xvx-profile.png` });

  // Also check 320px narrow mobile never wraps or overflows!
  await mpage.setViewportSize({ width: 320, height: 844 });
  const m320 = await mpage.evaluate(() => {
    const qControls = [...document.querySelectorAll('#constantTools > label > select, #constantTools > #includeDeletedWrap164')];
    return {
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      headerHeight: document.querySelector('body > header').getBoundingClientRect().height,
      querySpread: Math.max(...qControls.map(el => el.getBoundingClientRect().bottom)) - Math.min(...qControls.map(el => el.getBoundingClientRect().bottom))
    };
  });
  assert.ok(m320.overflow <= 1, `320px mobile overflow ${m320.overflow}`);
  assert.ok(m320.headerHeight <= 54, `320px mobile header wrapped: ${m320.headerHeight}px`);
  assert.ok(m320.querySpread <= 3, `320px 曲库/定数版本 wrapped: ${m320.querySpread}px`);
  if (await mpage.locator('#recordsOptions88').count() && await mpage.locator('#recordsOptions88').evaluate(e => e.open)) {
    await mpage.locator('#recordsOptions88 > summary').click();
  }

  // Restore 390x844 and check Records B50 Mobile (XVX & MATE)
  await mpage.setViewportSize({ width: 390, height: 844 });
  await mpage.locator('[data-tab="records"]').click();
  await mpage.locator('[data-record-view="b50"]').click();
  await mpage.waitForFunction(() => !!queryCatalog && !queryBusy && !document.querySelector('#viewNote').hidden);
  const b50Settings = await mpage.evaluate(() => ({closed:!document.querySelector('#recordsOptions88').open,controls:document.querySelectorAll('#constantTools > label').length,scopeVisible:document.querySelector('#rankingMode').getBoundingClientRect().width>0}));
  assert.ok(b50Settings.closed&&b50Settings.scopeVisible,'mobile B50 keeps scope visible and secondary controls folded');
  assert.equal(b50Settings.controls,4,'region, constants, include-deleted and the optional filter remain available (art theme lives in 外观设置 since v342)');
  assert.match((await mpage.locator('#viewNote .b50-stat-summary').innerText()).split('\n')[0].trim(), /^均分：\d+\.\d{4}（Old \d+\.\d{4} \+ New \d+\.\d{4}）$/);
  await mpage.screenshot({ path: `${out}/mobile-xvx-b50.png` });

  // Switch Mobile to MATE through the heading's 外观设置 icon button.
  await mpage.locator('#appearanceBtn').click();
  await mpage.locator('#appearanceDialog select[data-art-theme-control]').selectOption('mate');
  await mpage.locator('#appearanceDialog .close').click();
  await mpage.waitForFunction(() => document.body.dataset.artTheme === 'mate');
  await mpage.screenshot({ path: `${out}/mobile-mate-b50.png` });
  await mpage.locator('[data-tab="profile"]').click();
  await mpage.screenshot({ path: `${out}/mobile-mate-profile.png` });

  await mctx.close();
  assert.deepEqual(errors, [], `Page errors: ${errors.join(' | ')}`);
  console.log('PASS v81_features:', JSON.stringify({ dXvxHeaderH: dXvx.headerHeight, mHeaderH: mxProfile.headerHeight, mQueryH: mxProfile.queryHeight, officialText, lmnpText, lmnText, mix30Text, mix50Text }));
} finally {
  await browser.close();
  await preview.close();
}
