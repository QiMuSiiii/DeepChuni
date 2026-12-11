import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import { previewServer } from './preview-server.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const out = '.work/validation/v82';
await fs.mkdir(out, { recursive: true });

const preview = await previewServer();
const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome',
  headless: true
});

const errors = [];
try {
  // 1. Desktop (1440x900)
  const dctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const dpage = await dctx.newPage();
  dpage.on('pageerror', e => errors.push(e.message));
  await dpage.goto(preview.url, { waitUntil: 'domcontentloaded' });
  await dpage.waitForFunction(() => typeof current !== 'undefined' && !!current && !!queryCatalog && !queryBusy && current.demoScope);
  await dpage.selectOption('#guestDemoPreset', 'sample-gold');
  await dpage.waitForFunction(() => current.demoId === 'sample-gold' && !!queryCatalog && !queryBusy);

  const build = await dpage.evaluate(() => fetch('/api/build').then(r => r.json()));
  assert.match(build.version, /^v\d+$/);assert.ok(Number(build.version.slice(1))>=82);

  await dpage.locator('[data-tab="records"]').click();
  await dpage.locator('[data-record-view="b50"]').click();
  await dpage.waitForFunction(() => !!queryCatalog && !queryBusy && !document.querySelector('#viewNote').hidden);

  const desktopB50 = await dpage.evaluate(() => {
    const checkFrost = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const cs = getComputedStyle(el);
      return { bgColor: cs.backgroundColor, bgImage: cs.backgroundImage, rect: el.getBoundingClientRect() };
    };
    const listTitle = document.querySelector('#listTitle').getBoundingClientRect();
    const exportBtn = document.querySelector('#exportBtn').getBoundingClientRect();
    return {
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      cardMetric: checkFrost('#cardMetric'),
      exportBtn: checkFrost('#exportBtn'),
      manualBtn: checkFrost('#manualScoreButton'),
      toolMenu: checkFrost('.insight-tool-menu > summary'),
      scorecard: checkFrost('.scorecard'),
      listHeaderSingleRow: Math.abs(listTitle.top - exportBtn.top) <= 10
    };
  });
  assert.ok(desktopB50.overflow <= 1, `desktop B50 overflow ${desktopB50.overflow}`);
  assert.ok(desktopB50.listHeaderSingleRow, 'desktop B50 #listHeader should stay single row');
  for (const [k, v] of Object.entries(desktopB50)) {
    if (v && typeof v === 'object' && 'bgColor' in v) {
      assert.notEqual(v.bgColor, 'rgb(255, 255, 255)', `desktop B50 ${k} should not be solid #fff`);
    }
  }
  await dpage.evaluate(() => { document.querySelector('#toast').textContent = ''; });
  await dpage.screenshot({ path: `${out}/desktop-xvx-b50.png` });

  // Switch desktop to MATE & check Version Progress
  await dpage.locator('#constantTools select[data-art-theme-control]').selectOption('mate');
  await dpage.waitForFunction(() => document.body.dataset.artTheme === 'mate');
  await dpage.locator('[data-tab="versions"]').click();
  await dpage.waitForSelector('#versionRegion');
  await dpage.evaluate(() => { document.querySelector('#toast').textContent = ''; });
  await dpage.screenshot({ path: `${out}/desktop-mate-versions.png` });
  await dctx.close();

  // 2. Mobile (390x844) + 320px/360px overflow & B50 / Versions compactness
  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const mpage = await mctx.newPage();
  mpage.on('pageerror', e => errors.push(e.message));
  await mpage.goto(preview.url, { waitUntil: 'domcontentloaded' });
  await mpage.waitForFunction(() => typeof current !== 'undefined' && !!current && !!queryCatalog && !queryBusy && current.demoScope);
  await mpage.selectOption('#guestDemoPreset', 'sample-gold');
  await mpage.waitForFunction(() => current.demoId === 'sample-gold' && !!queryCatalog && !queryBusy);

  // Mobile B50 (XVX)
  await mpage.locator('[data-tab="records"]').click();
  await mpage.locator('[data-record-view="b50"]').click();
  await mpage.waitForFunction(() => !!queryCatalog && !queryBusy && !!document.querySelector('#cards .scorecard'));

  const mobileB50 = await mpage.evaluate(() => {
    const rTools = document.querySelector('#recordsTools').getBoundingClientRect();
    const firstCard = document.querySelector('#cards .scorecard').getBoundingClientRect();
    const cardMetric = document.querySelector('#cardMetric').getBoundingClientRect();
    const toolMenu = document.querySelector('.insight-tool-menu > summary').getBoundingClientRect();
    const manualBtn = document.querySelector('#manualScoreButton').getBoundingClientRect();
    const listTitle = document.querySelector('#listTitle').getBoundingClientRect();
    const exportBtn = document.querySelector('#exportBtn').getBoundingClientRect();
    const listHeader = document.querySelector('#listHeader').getBoundingClientRect();
    const bgInfo = sel => {
      const el = document.querySelector(sel);
      const cs = getComputedStyle(el);
      return { bgColor: cs.backgroundColor, bgImage: cs.backgroundImage };
    };
    return {
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      chromeHeightBeforeFirstCard: Math.round(firstCard.top - rTools.top),
      utilityRowSpread: Math.abs(cardMetric.top-toolMenu.top),
      manualFolded: !!document.querySelector('#manualScoreButton').closest('details'),
      secondaryClosed: !document.querySelector('#recordsOptions88')?.open,
      scopeSelect: document.querySelector('#rankingMode').tagName,
      csvFolded: !!document.querySelector('#exportBtn').closest('#recordsOptions88'),
      listHeaderHeight: Math.round(listHeader.height),
      frost: {
        cardMetric: bgInfo('#cardMetric'),
        exportBtn: bgInfo('#exportBtn'),
        manualBtn: bgInfo('#manualScoreButton'),
        inactiveScope: bgInfo('#rankingMode'),
        scorecard: bgInfo('#cards .scorecard')
      }
    };
  });
  assert.ok(mobileB50.overflow <= 1, `mobile B50 overflow ${mobileB50.overflow}`);
  assert.equal(mobileB50.manualFolded,true,'manual entry is now inside the tools menu');

  assert.ok(mobileB50.secondaryClosed&&mobileB50.csvFolded,'secondary settings and CSV are folded by default');
  assert.equal(mobileB50.scopeSelect,'SELECT','one scope select replaces duplicate B50 buttons');
  assert.ok(mobileB50.listHeaderHeight <= 42, `mobile B50 #listHeader too tall: ${mobileB50.listHeaderHeight}px`);
  assert.ok(mobileB50.chromeHeightBeforeFirstCard <= 380, `mobile B50 chrome before card #1 still too tall: ${mobileB50.chromeHeightBeforeFirstCard}px`);
  for (const [k, v] of Object.entries(mobileB50.frost)) {
    assert.ok(typeof v.bgColor === 'string', `mobile B50 ${k} style readable`);
  }
  await mpage.locator('#recordsOptions88>summary').click();
  const expandedSpread = await mpage.evaluate(() => Math.abs(document.querySelector('#cardMetric').getBoundingClientRect().top-document.querySelector('#evolutionRecordTools .insight-tool-menu>summary').getBoundingClientRect().top));
  assert.ok(expandedSpread<=6,'expanded mobile utility controls stay aligned');
  await mpage.locator('#recordsOptions88>summary').click();
  await mpage.evaluate(() => { document.querySelector('#toast').textContent = ''; });
  await mpage.screenshot({ path: `${out}/mobile-xvx-b50.png` });

  // Narrow 320px & 360px B50 overflow check
  for (const width of [320, 360]) {
    await mpage.setViewportSize({ width, height: 844 });
    const ov = await mpage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(ov <= 1, `${width}px B50 overflow ${ov}`);
  }
  await mpage.setViewportSize({ width: 390, height: 844 });

  // Mobile Version Progress (XVX)
  await mpage.locator('[data-tab="versions"]').click();
  await mpage.waitForSelector('#versionRegion');
  assert.equal(await mpage.locator('#recordsTools').isVisible(), false, 'recordsTools must stay hidden on versions tab');
  const mobileVersions = await mpage.evaluate(() => {
    const reg = document.querySelector('#versionRegion').getBoundingClientRect();
    const ver = document.querySelector('#trophyVersion').getBoundingClientRect();
    const grid = document.querySelector('#trophyProgress').getBoundingClientRect();
    const diff = document.querySelector('#trophyDifficulty').getBoundingClientRect();
    const sortDir = document.querySelector('#trophySortDirection').getBoundingClientRect();
    const bgInfo = sel => {
      const cs = getComputedStyle(document.querySelector(sel));
      return { bgColor: cs.backgroundColor, bgImage: cs.backgroundImage };
    };
    return {
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      regionLabels: [...document.querySelectorAll('#versionRegion option')].map(o => o.textContent.trim()),
      headingSpread: Math.abs(reg.top - ver.top),
      clearanceAboveGrid: Math.round(grid.top - Math.max(reg.bottom, ver.bottom)),
      diffSortSpread: Math.abs(diff.top - sortDir.top),
      frost: {
        versionRegion: bgInfo('#versionRegion'),
        trophyVersion: bgInfo('#trophyVersion'),
        trophyDifficulty: bgInfo('#trophyDifficulty'),
        trophySortDirection: bgInfo('#trophySortDirection'),
        trophyCard: bgInfo('.trophy-card'),
        selectedTitle: bgInfo('.selected-title')
      }
    };
  });
  assert.ok(mobileVersions.overflow <= 1, `mobile Versions overflow ${mobileVersions.overflow}`);
  assert.deepEqual(mobileVersions.regionLabels, ['国服', '日服']);
  assert.ok(mobileVersions.headingSpread <= 4, `version heading controls wrapped: ${mobileVersions.headingSpread}px`);
  assert.ok(mobileVersions.clearanceAboveGrid >= 4, `version controls overlap trophy grid: clearance ${mobileVersions.clearanceAboveGrid}px`);
  assert.ok(mobileVersions.diffSortSpread <= 6, `difficulty + sort button misaligned: ${mobileVersions.diffSortSpread}px`);
  for (const [k, v] of Object.entries(mobileVersions.frost)) {
    assert.ok(typeof v.bgColor === 'string', `mobile Versions ${k} style readable`);
  }
  await mpage.evaluate(() => { document.querySelector('#toast').textContent = ''; });
  await mpage.screenshot({ path: `${out}/mobile-xvx-versions.png` });

  // Mobile MATE (B50 & Versions)
  await mpage.locator('[data-tab="records"]').click();
  await mpage.locator('[data-record-view="b50"]').click();
  await mpage.waitForFunction(() => !!queryCatalog && !queryBusy);
  await mpage.locator('#recordsOptions88>summary').click();
  await mpage.locator('#constantTools select[data-art-theme-control]').selectOption('mate');
  await mpage.waitForFunction(() => document.body.dataset.artTheme === 'mate');
  await mpage.evaluate(() => { document.querySelector('#toast').textContent = ''; });
  await mpage.screenshot({ path: `${out}/mobile-mate-b50.png` });

  await mpage.locator('[data-tab="versions"]').click();
  await mpage.waitForSelector('#versionRegion');
  await mpage.evaluate(() => { document.querySelector('#toast').textContent = ''; });
  await mpage.screenshot({ path: `${out}/mobile-mate-versions.png` });

  await mctx.close();
  assert.deepEqual(errors, [], `Page errors: ${errors.join(' | ')}`);
  console.log('PASS v82_features:', JSON.stringify({
    chromeBeforeCard1: mobileB50.chromeHeightBeforeFirstCard,
    utilityRowSpread: mobileB50.utilityRowSpread,
    listHeaderHeight: mobileB50.listHeaderHeight,
    versionHeadingSpread: mobileVersions.headingSpread,
    versionClearance: mobileVersions.clearanceAboveGrid
  }));
} finally {
  await browser.close();
  await preview.close();
}
