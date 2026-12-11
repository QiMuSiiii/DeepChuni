import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { createRequire } from 'node:module';
import { previewServer } from './preview-server.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const secret = 'v151-e2e-test-secret';
const server = await previewServer({ overrides: { QQ_BOT_SECRET: secret } });
const browser = await chromium.launch({ channel: 'chrome', headless: true });

const sign = (spec) => {
  const payload = Buffer.from(JSON.stringify({ ...spec, exp: Date.now() + 300000 })).toString('base64url');
  return payload + '.' + createHmac('sha256', secret).update(payload).digest('hex');
};

try {
    // 1. Security & Local Chart Sheet / Edge Proxy contract checks (allowlist & opaque token rejection, 0 D1 writes)
  {
    const bad1 = await fetch(server.url + '/api/chart-layer/..%2F..%2Fetc/obj/passwd');
    assert.ok([400, 404].includes(bad1.status), 'invalid chart-layer path must be rejected (400/404)');
    const bad2 = await fetch(server.url + '/api/chart-layer/12/badsub/12345mst.png');
    assert.ok([400, 404].includes(bad2.status), 'disallowed sub-folder must be rejected (400/404)');
    const badSheet = await fetch(server.url + '/api/chart-sheet/..%2Fetc/00001/mst.webp');
    assert.ok([400, 404].includes(badSheet.status), 'invalid chart-sheet path must be rejected');
    const bad3 = await fetch(server.url + '/api/games/chartle/layer?t=not-valid-token&l=obj');
    assert.equal(bad3.status, 400, 'invalid chartle opaque token must return 400');
    const bad4 = await fetch(server.url + '/api/games/chartle/layer?t=abc&l=evil');
    assert.equal(bad4.status, 400, 'invalid chartle layer name must return 400');

    // Static v151/v152 asset endpoints must serve valid JSON
    const [sdvxRes, vecRes, cropsRes] = await Promise.all([
      fetch(server.url + '/asset/sdvxin-charts151'),
      fetch(server.url + '/asset/chartle-slices151'),
      fetch(server.url + '/asset/chartle-crops151'),
    ]);
    assert.equal(sdvxRes.status, 200);
    assert.equal(vecRes.status, 200);
    assert.equal(cropsRes.status, 200);
    const sdvxData = await sdvxRes.json();
    const vecData = await vecRes.json();
    const cropsData = await cropsRes.json();
    assert.ok(Object.keys(sdvxData.bySong || {}).length >= 1900, 'sdvxin index should map 1900+ songs');
    assert.ok(Array.isArray(vecData.slices) && vecData.slices.length >= 25, 'vector chartle slices should exist');
    assert.ok(cropsData && typeof cropsData.charts === 'object', 'chartle crops index must be valid JSON');
  }

  // 2. Desktop 1440x900: Constant versions 2027/2026 + JP-style XV/XVX + Command Guide + OP Inv + 5 Arcade Modules
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));

    await page.goto(server.url + '/', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => Boolean(window.DeepChuniArcade151 && current && queryCatalog && !queryBusy));

    // A. Constant version ordering, default = 24527 (中二节奏2027), and exact ratingScope rules
    const verAudit = await page.evaluate(() => {
      const opts = [...document.querySelectorAll('#constantVersion option')].map((o) => [Number(o.value), o.textContent.trim()]);
      return {
        defaultVer: constantVersion,
        selectedVal: Number(document.querySelector('#constantVersion')?.value),
        firstSix: opts.slice(0, 6),
        totalCount: opts.length,
        s2027: ratingScope('cn', 24527),
        s2026: ratingScope('cn', 23026),
        sXVX: ratingScope('cn', 24500),
        sXV: ratingScope('cn', 24000),
        sMate: ratingScope('cn', 25000),
      };
    });
    assert.equal(verAudit.defaultVer, 24527, 'default constantVersion must be 24527 (中二节奏2027)');
    assert.equal(verAudit.selectedVal, 24527);
    assert.equal(verAudit.totalCount, 24); // v216: 2 current CN + 10 NEW–MATE + 12 ORIGIN–PL
    assert.deepEqual(verAudit.firstSix.map((x) => x[0]), [24527, 23026, 25000, 24500, 24000, 23000], 'order must be 2027, 2026, MATE, XVX, XV, VERSE');
    assert.equal(verAudit.firstSix[0][1], '中二节奏2027');
    assert.equal(verAudit.firstSix[1][1], '中二节奏2026');
    assert.deepEqual(verAudit.s2027.newVersions, [24000, 24500]);
    assert.equal(verAudit.s2027.version, 24500);
    assert.deepEqual(verAudit.s2026.newVersions, [22500, 23000]);
    assert.equal(verAudit.s2026.version, 23000);
    assert.deepEqual(verAudit.sXVX.newVersions, [24500], 'XVX must use JP-style single-version pool');
    assert.deepEqual(verAudit.sXV.newVersions, [24000], 'XV must use JP-style single-version pool');
    assert.deepEqual(verAudit.sMate.newVersions, [25000]);

    // A2. Verify official linear 900,000–975,000 CHUNITHM NEW+ rating formula (fixes +0.01 B50 inflation!)
    const ratingAudit = await page.evaluate(() => ({
      new925: rating(14, 925000, 24527),
      new950: rating(14, 950000, 24527),
      new960: rating(15.0, 960000, 24527),
      pl925: rating(14, 925000, 15500),
    }));
    assert.ok(Math.abs(ratingAudit.new925 - (14 - 5 + 25000 / 15000)) < 1e-9, `NEW+ 925k must be linear c-3.333..., got ${ratingAudit.new925}`);
    assert.ok(Math.abs(ratingAudit.new950 - (14 - 5 + 50000 / 15000)) < 1e-9, `NEW+ 950k must be linear c-1.666..., got ${ratingAudit.new950}`);
    assert.ok(Math.abs(ratingAudit.new960 - 14.0) < 1e-9, `NEW+ 960k on 15.0 must be 14.0, got ${ratingAudit.new960}`);
    assert.equal(ratingAudit.pl925, 11.0, 'Legacy PARADISE LOST 925k must remain c-3.00');

    // Verify Share Export dialogs (B50, Score List, Constant Table) all include 2027 (#1) & 2026 (#2)
    for (const kind of ['b50', 'level', 'const-table']) {
      await page.evaluate((k) => openShareExport(k), kind);
      await page.waitForSelector('#shareExportDialog[open] #shareExportVersion');
      const expOpts = await page.evaluate(() => [...document.querySelectorAll('#shareExportVersion option')].slice(0, 4).map((o) => Number(o.value)));
      assert.deepEqual(expOpts, [24527, 23026, 25000, 24500], `${kind} export must list 2027, 2026, MATE, XVX first`);
      await page.evaluate(() => document.querySelector('#shareExportDialog')?.close());
    }

    // B. Redesigned OP Inversion button (#quickOpInversionBtn146)
    await page.locator('.tabs [data-tab="records"]').click();
    await page.waitForSelector('#quickOpInversionBtn146', { state: 'visible' });
    await page.locator('#quickOpInversionBtn146').click();
    const opInvState = await page.evaluate(() => {
      const b = document.getElementById('quickOpInversionBtn146');
      return {
        pressed: b.getAttribute('aria-pressed'),
        hasActive: b.classList.contains('is-active146'),
        hasGold: b.classList.contains('gold'),
        hasSvg: Boolean(b.querySelector('svg.op-inv-ico151')),
        hasBadge: Boolean(b.querySelector('.op-inv-count151')),
        hasKbd: Boolean(b.querySelector('kbd.op-inv-kbd151')),
        overflow: document.documentElement.scrollWidth - window.innerWidth,
      };
    });
    assert.equal(opInvState.pressed, 'true');
    assert.equal(opInvState.hasActive, true);
    assert.equal(opInvState.hasGold, false, 'active OP inversion pill must not use legacy yellow .gold class');
    assert.equal(opInvState.hasSvg, true);
    assert.equal(opInvState.hasBadge, true);
    assert.equal(opInvState.hasKbd, true);
    assert.equal(opInvState.overflow, 0);
    await page.locator('#quickOpInversionBtn146').click(); // reset

    // B2. Verify desktop #recordsTools .record-segments buttons have symmetrical uncramped padding
    const segCheck = await page.evaluate(() => {
      return [...document.querySelectorAll('#recordsTools .record-segments > .btn')].map((b) => {
        const cs = getComputedStyle(b);
        const r = b.getBoundingClientRect();
        return {
          text: b.textContent.trim(),
          w: Math.round(r.width),
          pl: parseFloat(cs.paddingLeft),
          pr: parseFloat(cs.paddingRight),
          clipped: b.scrollWidth > b.clientWidth + 1,
        };
      });
    });
    assert.ok(segCheck.length >= 2, 'record-segments must render buttons');
    for (const item of segCheck) {
      assert.equal(item.clipped, false, `record-segment "${item.text}" must not clip text`);
      assert.ok(item.pl >= 14 && item.pr >= 14 && Math.abs(item.pl - item.pr) <= 1, `record-segment "${item.text}" padding must be symmetrical >= 14px, got ${item.pl}/${item.pr}`);
    }
    const allBtn = segCheck.find((x) => x.text === '全部成绩');
    assert.ok(allBtn && allBtn.w >= 82, `全部成绩 button must not be squished (<82px), got ${allBtn?.w}px`);

    // B3. Verify 推 Rating / 补 OP 标记待打 toggle-to-cancel on second click
    await page.evaluate(() => openRecommendations('op'));
    await page.waitForSelector('#adviceResults [data-quick-todo105]', { timeout: 10000 });
    const todoBtn = page.locator('#adviceResults [data-quick-todo105]').first();
    assert.match(await todoBtn.innerText(), /\+\s*待打/);
    await todoBtn.click();
    await page.waitForFunction(() => document.querySelector('#adviceResults [data-quick-todo105]')?.classList.contains('is-added'));
    assert.match(await todoBtn.innerText(), /已待打/);
    await todoBtn.click(); // second click must cancel!
    await page.waitForFunction(() => !document.querySelector('#adviceResults [data-quick-todo105]')?.classList.contains('is-added'));
    assert.match(await todoBtn.innerText(), /\+\s*待打/);
    await page.evaluate(() => document.querySelector('dialog[open]')?.close());

    // C. Verify Chartle entry hidden & all other new features moved cleanly into 2-col Toolbox (no home strip / no top-bar arcade/cmd buttons)
    await page.locator('.tabs [data-tab="profile"]').click();
    const cleanHome = await page.evaluate(() => ({
      hasStrip: Boolean(document.getElementById('homeArcadeStrip151')),
      hasTopArcade: Boolean(document.getElementById('openArcadeHubBtn151')),
      hasTopCmd: Boolean(document.getElementById('openCommandGuideBtn151')),
    }));
    assert.equal(cleanHome.hasStrip, false, '#homeArcadeStrip151 must be removed from homepage');
    assert.equal(cleanHome.hasTopArcade, false, '#openArcadeHubBtn151 must be removed from header');
    assert.equal(cleanHome.hasTopCmd, false, '#openCommandGuideBtn151 must be removed from header');

    await page.locator('#openToolboxBtn').click();
    await page.waitForSelector('#toolboxDialog[open] .toolbox-grid');
    const tbDesk = await page.evaluate(() => {
      const dlg = document.getElementById('toolboxDialog');
      const grid = dlg.querySelector('.toolbox-grid');
      const ids = [...grid.querySelectorAll('[data-toolbox-id]')].map(b => b.dataset.toolboxId);
      const cols = getComputedStyle(grid).gridTemplateColumns.trim().split(/\s+/).length;
      return { cols, ids, text: dlg.innerText };
    });
    assert.equal(tbDesk.cols, 2, `Desktop toolbox must stay 2 columns per row, got ${tbDesk.cols}`);
    assert.equal(tbDesk.ids.includes('chartle'), false, '看谱猜歌 must be removed from Toolbox (integrated inside 猜歌大厅)');
    for (const id of ['op-report', 'chart-viewer', 'guess-hub', 'tierlist', 'bingo', 'cmd-guide']) {
      assert.ok(tbDesk.ids.includes(id), `Toolbox must include ${id}`);
    }

    // Open Command Format Guide from Toolbox + 1-click Try Custom B50
    await page.locator('#toolboxDialog [data-toolbox-id="cmd-guide"]').click();
    await page.waitForSelector('#commandGuideDialog151[open]');
    const cmdText = await page.locator('#commandGuideDialog151').innerText();
    assert.match(cmdText, /ds 14\+/);
    assert.match(cmdText, /fs 13\+ 已游玩/);
    await page.locator('#commandGuideDialog151 [data-cmd-tab="combo"]').click();
    await page.locator('#commandGuideDialog151 [data-try-combo="倒挂"]').click();
    await page.waitForFunction(() => !document.getElementById('commandGuideDialog151')?.open && recordsView === 'b50');

    // D. Standalone Chart Viewer (#chartViewerDialog152, detached from Arcade Hub!) strictly EXP / MAS / ULT / WE ONLY + working Close button
    await page.evaluate(() => {
      const bas = rows.find((r) => r.level_index === 0);
      if (bas) detail(bas);
    });
    await page.waitForSelector('#detailDialog[open] #detailViewChartBtn151');
    assert.match(await page.locator('#detailViewChartBtn151').innerText(), /红\/紫谱面/);
    await page.locator('#detailViewChartBtn151').click();
    await page.waitForSelector('#chartViewerDialog152[open] .cv151-diff-tabs');
    const viewerDiffCheck = await page.evaluate(() => {
      const dlg = document.getElementById('chartViewerDialog152');
      const filterOpts = [...dlg.querySelectorAll('#cvFilterSelect152 option')].map((o) => o.textContent.trim());
      const chartDiffBtns = [...dlg.querySelectorAll('.cv151-diff-tabs button')].map((b) => b.textContent.trim());
      const hasHubTabs = dlg.querySelectorAll('[data-arcade-tab]').length;
      const hubOpen = Boolean(document.getElementById('arcadeHubDialog151')?.open);
      return { filterOpts, chartDiffBtns, hasHubTabs, hubOpen };
    });
    assert.equal(viewerDiffCheck.hasHubTabs, 0, 'Standalone Chart Viewer must NOT contain Arcade Hub tabs');
    assert.equal(viewerDiffCheck.hubOpen, false, 'Opening Chart Viewer must NOT open Arcade Hub');
    assert.ok(viewerDiffCheck.filterOpts.length === 5 && viewerDiffCheck.filterOpts.every((t) => !/BAS|ADV/i.test(t)), 'Chart viewer filters must exclude BAS/ADV: ' + JSON.stringify(viewerDiffCheck));
    assert.ok(viewerDiffCheck.chartDiffBtns.length > 0 && viewerDiffCheck.chartDiffBtns.every((t) => !/BASIC|ADVANCED/i.test(t)), 'Chart viewer tabs must strictly be EXP/MAS/ULT/WE: ' + JSON.stringify(viewerDiffCheck));

    // Verify isolated pinch-to-zoom viewport & zoom HUD controls + working Close button
    const vpCheck = await page.evaluate(() => {
      const vp = document.getElementById('cvViewport152');
      return {
        exists: Boolean(vp),
        touchAction: vp ? getComputedStyle(vp).touchAction : '',
        hasZoomHud: Boolean(document.querySelector('#cvZoomIn152') && document.querySelector('#cvZoomOut152') && document.querySelector('#cvZoomFit152')),
      };
    });
    assert.equal(vpCheck.exists, true, 'Isolated chart pinch-zoom viewport must exist');
    assert.equal(vpCheck.touchAction, 'none', 'Chart viewport must isolate touch-action: none so pinch only zooms the chart');
    assert.equal(vpCheck.hasZoomHud, true, 'Chart viewer must include zoom HUD controls');
    await page.locator('#chartViewerCloseBtn152').click();
    await page.waitForFunction(() => !document.getElementById('chartViewerDialog152')?.open);

    // E. Arcade Hub (#arcadeHubDialog151): strictly 3 tabs (guess, tierlist, bingo), 5-in-1 Guess Hub (with 看谱猜歌!), frameless filter, NO HL fail PNG, and working Close button!
    await page.evaluate(() => window.DeepChuniArcade151.openArcadeHub('guess'));
    await page.waitForSelector('#arcadeHubDialog151[open] .gs151-subtabs');
    const hubCheck = await page.evaluate(() => ({
      hubTabs: [...document.querySelectorAll('#arcadeHubDialog151 [data-arcade-tab]')].map((b) => b.dataset.arcadeTab),
      subTabs: [...document.querySelectorAll('#arcadeTabContent151 [data-gs-sub]')].map((b) => b.dataset.gsSub),
    }));
    assert.deepEqual(hubCheck.hubTabs, ['guess', 'tierlist', 'bingo'], 'Arcade Hub must have exactly 3 tabs (Chart Viewer detached, Chartle inside Guess Hub)');
    assert.deepEqual(hubCheck.subTabs, ['wordle', 'chartle', 'lens', 'letters', 'hl'], 'Guess Hub must integrate all 5 games including 看谱猜歌');

    // Test ChuniWordle arrow visibility (never clip LUMINOUS PLUS ↑ / ↓)
    await page.locator('#arcadeTabContent151 #wdInput151').fill('Daphnis');
    await page.waitForSelector('#arcadeTabContent151 #wdAcList151 .ac151-item');
    await page.locator('#arcadeTabContent151 #wdAcList151 .ac151-item').first().click();
    await page.waitForSelector('#arcadeTabContent151 .wd151-pill');
    const wdArrowCheck = await page.evaluate(() => {
      const pills = [...document.querySelectorAll('#arcadeTabContent151 .wd151-pill')];
      const arrows = [...document.querySelectorAll('#arcadeTabContent151 .wd151-ar')];
      return {
        pillCount: pills.length,
        anyClipped: pills.some((p) => p.scrollWidth > p.clientWidth + 1),
        arrowVisibleCount: arrows.filter((a) => a.getBoundingClientRect().width > 0).length,
      };
    });
    assert.ok(wdArrowCheck.pillCount >= 5, 'Wordle must render pill cells');
    assert.equal(wdArrowCheck.anyClipped, false, 'Wordle pills must NEVER clip text or hide ↑/↓ arrows');

    // Verify unified Version / Genre / Constant Range filter bar across Guess Hub (including 看谱猜歌)
    await page.waitForSelector('#gsFilterVer152');
    const beforeCnt = await page.locator('#gsFilterCount152').innerText();
    await page.locator('#gsFilterMin152').fill('14.5');
    await page.locator('#gsFilterMin152').dispatchEvent('change');
    await page.waitForTimeout(80);
    const afterMinCnt = await page.locator('#gsFilterCount152').innerText();
    assert.notEqual(afterMinCnt, beforeCnt, 'Guess Hub constant filter must update matched song pool count');
    assert.match(afterMinCnt, /限定/);

    // Switch to 看谱猜歌 inside Guess Hub -> strictly 2 measures
    await page.locator('#arcadeTabContent151 [data-gs-sub="chartle"]').click();
    await page.waitForSelector('#arcadeTabContent151 #clCanvas151[data-measures="2"]');
    const chartleCheck = await page.evaluate(() => ({
      measures: document.getElementById('clCanvas151')?.dataset?.measures,
      text: document.getElementById('arcadeTabContent151')?.innerText || '',
    }));
    assert.equal(chartleCheck.measures, '2', 'DeepChartle canvas must be strictly 2 measures');
    assert.match(chartleCheck.text, /2 个小节|2 小节/);

    await page.locator('#gsFilterReset152').click();
    await page.waitForTimeout(80);
    assert.match(await page.locator('#gsFilterCount152').innerText(), /全库/);

    for (const sub of ['lens', 'letters', 'hl']) {
      await page.locator(`#arcadeTabContent151 [data-gs-sub="${sub}"]`).click();
      await page.waitForTimeout(100);
    }
    // Verify Higher/Lower has NO ugly fail-card PNG button
    assert.equal(await page.locator('#hlCardPng151').count(), 0, '导出翻车纪念图 PNG button must be removed');

    await page.locator('#arcadeHubDialog151 [data-arcade-tab="tierlist"]').click();
    await page.waitForSelector('#arcadeTabContent151 .tl151-board');
    await page.locator('#arcadeHubDialog151 [data-arcade-tab="bingo"]').click();
    await page.waitForSelector('#arcadeTabContent151 .bg151-grid');
    assert.equal(await page.locator('#arcadeTabContent151 .bg151-cell').count(), 25, 'Default Bingo must render 25 cells (5x5)');
    // Switch Bingo grid size to 3x3 (9 cells) & 4x4 (16 cells) + smart reroll (换一批)
    await page.locator('#arcadeTabContent151 #bgSizeSel151').selectOption('3');
    await page.waitForTimeout(60);
    assert.equal(await page.locator('#arcadeTabContent151 .bg151-cell').count(), 9, '3x3 Bingo must render 9 cells');
    const beforeReroll = await page.evaluate(() => [...document.querySelectorAll('#arcadeTabContent151 .bg151-cell-body b')].map((b) => b.textContent).join('|'));
    await page.locator('#arcadeTabContent151 #bgRerollBtn151').click();
    await page.waitForTimeout(60);
    const afterReroll = await page.evaluate(() => [...document.querySelectorAll('#arcadeTabContent151 .bg151-cell-body b')].map((b) => b.textContent).join('|'));
    assert.notEqual(afterReroll, beforeReroll, 'Bingo 换一批 must generate a fresh batch of charts');
    await page.locator('#arcadeTabContent151 #bgSizeSel151').selectOption('4');
    await page.waitForTimeout(60);
    assert.equal(await page.locator('#arcadeTabContent151 .bg151-cell').count(), 16, '4x4 Bingo must render 16 cells');

    // Low-motion contract inside Arcade dialog + REAL Close Button Click Check!
    await page.evaluate(() => document.body.classList.add('lowmotion'));
    const lowRunning = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length);
    assert.equal(lowRunning, 0, 'lowmotion must have 0 running animations');
    await page.evaluate(() => document.body.classList.remove('lowmotion'));
    await page.locator('#arcadeCloseBtn152').click();
    await page.waitForFunction(() => !document.getElementById('arcadeHubDialog151')?.open);

    assert.deepEqual(errors, [], 'Desktop zero pageerrors');
    await ctx.close();
  }

  // 3. Mobile 320px & 390px: zero horizontal overflow + clean homepage + 2-col Toolbox + 7 nav tabs intact
  for (const width of [320, 390]) {
    const ctx = await browser.newContext({ viewport: { width, height: 844 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(server.url + '/', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => Boolean(document.getElementById('openToolboxBtn') && current && !queryBusy));
    const check = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      navTabs: document.querySelectorAll('nav.tabs .tab').length,
      footerBtns: document.querySelectorAll('.footer-actions > *').length,
      hasStrip: Boolean(document.getElementById('homeArcadeStrip151')),
    }));
    assert.equal(check.overflow, 0, `${width}px must have 0px horizontal overflow`);
    assert.equal(check.navTabs, 8);
    assert.equal(check.footerBtns, 5); // v228 开放 API 文档
    assert.equal(check.hasStrip, false);
    // Also verify Category OP tab & Records tab have 0px overflow + single-row uniform 3 export buttons + slim combo + folded selection + non-clipping command guide tabs
    for (const t of ['op', 'records']) {
      await page.locator(`nav.tabs [data-tab="${t}"]`).click();
      await page.waitForTimeout(80);
      const ov = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      assert.equal(ov, 0, `${width}px ${t} tab must have 0px horizontal overflow`);
    }
    const recGeo = await page.evaluate(() => {
      const btns = ['#exportLevelSheet99', '#exportConstantTable126', '#exportOpReportBtn151'].map(s => document.querySelector(s)?.getBoundingClientRect());
      const segSel = document.querySelector('#recordsTools .record-segments [data-record-view="selection"]');
      return {
        count: btns.filter(Boolean).length,
        tops: btns.map(r => Math.round(r.top)),
        widths: btns.map(r => Math.round(r.width)),
        heights: btns.map(r => Math.round(r.height)),
        hasTopSelectionBtn: Boolean(segSel),
      };
    });
    assert.equal(recGeo.count, 3, `${width}px records all must have 3 export buttons`);
    assert.ok(Math.max(...recGeo.tops) - Math.min(...recGeo.tops) <= 1, `${width}px 3 buttons must be on ONE row: ${recGeo.tops}`);
    assert.ok(Math.max(...recGeo.widths) - Math.min(...recGeo.widths) <= 2, `${width}px 3 buttons must share uniform width: ${recGeo.widths}`);
    assert.ok(Math.max(...recGeo.heights) - Math.min(...recGeo.heights) <= 1, `${width}px 3 buttons must share uniform height: ${recGeo.heights}`);
    assert.equal(recGeo.hasTopSelectionBtn, false, '候补曲 must be removed from top record-segments');

    // Switch to B50: verify slim #comboQueryPanel107 & folded 候补曲 in #rankingMode
    await page.locator('#recordsTools [data-record-view="b50"]').click();
    await page.waitForSelector('#comboQueryPanel107', { state: 'visible' });
    const b50Geo = await page.evaluate(() => {
      const panel = document.querySelector('#comboQueryPanel107');
      const sel = document.querySelector('#rankingMode');
      const hasSelOpt = [...(sel?.options || [])].some(o => o.value === 'selection');
      return { comboH: Math.round(panel.getBoundingClientRect().height), hasSelOpt };
    });
    assert.ok(b50Geo.comboH <= 54, `${width}px collapsed #comboQueryPanel107 must be slim (<= 54px), got ${b50Geo.comboH}px`);
    assert.equal(b50Geo.hasSelOpt, true, '候补曲 must be folded inside B50 #rankingMode');

    // Select 候补曲 inside B50 dropdown
    await page.locator('#rankingMode').selectOption('selection');
    await page.waitForTimeout(80);
    const selState = await page.evaluate(() => ({
      title: document.querySelector('#listTitle')?.textContent || '',
      comboHidden: Boolean(document.querySelector('#comboQueryPanel107')?.hidden),
      overflow: document.documentElement.scrollWidth - window.innerWidth,
    }));
    assert.match(selState.title, /候补曲/);
    assert.equal(selState.comboHidden, true);
    assert.equal(selState.overflow, 0);
    await page.locator('#rankingMode').selectOption('official');

    // Verify Command Guide 3-segment tabs never clip or scroll horizontally
    await page.locator('#comboCmdGuideBtn151').click();
    await page.waitForSelector('#commandGuideDialog151[open]');
    const cmdGeo = await page.evaluate(() => {
      const bar = document.querySelector('#commandGuideDialog151 .cmd-seg-tabs151');
      const barR = bar.getBoundingClientRect();
      const tabs = [...bar.querySelectorAll('.arcade-tab151')].map(t => t.getBoundingClientRect());
      return {
        barScrollOverflow: bar.scrollWidth - bar.clientWidth,
        tabCount: tabs.length,
        allInside: tabs.every(r => r.left >= barR.left - 1 && r.right <= barR.right + 1),
      };
    });
    assert.ok(cmdGeo.barScrollOverflow <= 1, `${width}px command tabs must not overflow/scroll: ${cmdGeo.barScrollOverflow}`);
    assert.equal(cmdGeo.tabCount, 3);
    assert.equal(cmdGeo.allInside, true, `${width}px all 3 command tabs must stay strictly inside bar`);
    await page.locator('#cmdGuideCloseBtn152').click();
    await page.waitForFunction(() => !document.getElementById('commandGuideDialog151')?.open);

    // Verify Mobile Dialog Geometry (NEVER out-of-bounds, frameless 2-row filter, real Close button works!)
    await page.evaluate(() => window.DeepChuniArcade151.openArcadeHub('guess'));
    await page.waitForSelector('#arcadeHubDialog151[open] #gsFilterVer152');
    const mobHubGeo = await page.evaluate(() => {
      const dlg = document.getElementById('arcadeHubDialog151');
      const r = dlg.getBoundingClientRect();
      const verR = document.getElementById('gsFilterVer152').getBoundingClientRect();
      const genR = document.getElementById('gsFilterGenre152').getBoundingClientRect();
      const minR = document.getElementById('gsFilterMin152').getBoundingClientRect();
      const filterBar = dlg.querySelector('.gs152-filter-bar');
      const body = document.getElementById('arcadeTabContent151');
      return {
        top: Math.round(r.top),
        bottom: Math.round(r.bottom),
        left: Math.round(r.left),
        right: Math.round(r.right),
        winW: window.innerWidth,
        winH: window.innerHeight,
        verGenSameRow: Math.abs(verR.top - genR.top) <= 2,
        constBelow: minR.top > verR.bottom - 2,
        filterH: Math.round(filterBar.getBoundingClientRect().height),
        bodyOverflowX: body.scrollWidth - body.clientWidth,
        backdrop: getComputedStyle(dlg).backdropFilter,
      };
    });
    assert.ok(mobHubGeo.top >= 4 && mobHubGeo.bottom <= mobHubGeo.winH - 4, `${width}px Arcade dialog must never clip top/bottom: ${JSON.stringify(mobHubGeo)}`);
    assert.ok(mobHubGeo.left >= 4 && mobHubGeo.right <= mobHubGeo.winW - 4, `${width}px Arcade dialog must stay inside viewport horizontally: ${JSON.stringify(mobHubGeo)}`);
    assert.equal(mobHubGeo.verGenSameRow, true, `${width}px Version & Category selects must be on the SAME row`);
    assert.equal(mobHubGeo.constBelow, true, `${width}px Constant row must sit cleanly on row 2`);
    assert.ok(mobHubGeo.filterH <= 88, `${width}px Frameless filter bar must be ultra-compact (<=88px), got ${mobHubGeo.filterH}px`);
    assert.equal(mobHubGeo.backdrop, 'none', `${width}px Dialog must have backdrop-filter: none for zero scroll lag`);

    // Verify Wordle reveal: NO share button, remaining 2 buttons strictly on ONE row
    await page.locator('#arcadeTabContent151 #wdGiveUp151').click();
    await page.waitForSelector('#arcadeTabContent151 #wdOpenChart151');
    const wdRevealGeo = await page.evaluate(() => {
      const b1 = document.getElementById('wdOpenChart151')?.getBoundingClientRect();
      const b2 = document.getElementById('wdNext151')?.getBoundingClientRect();
      return {
        hasShare: Boolean(document.getElementById('wdCopyShare151')),
        sameRow: Boolean(b1 && b2 && Math.abs(b1.top - b2.top) <= 2 && b1.right <= b2.left + 2),
        overflowX: document.getElementById('arcadeTabContent151').scrollWidth - document.getElementById('arcadeTabContent151').clientWidth,
      };
    });
    assert.equal(wdRevealGeo.hasShare, false, `${width}px Wordle must remove 复制无剧透战报 button`);
    assert.equal(wdRevealGeo.sameRow, true, `${width}px Wordle remaining 2 buttons must sit on ONE row: ${JSON.stringify(wdRevealGeo)}`);

    // Verify Chartle reveal: NO share/PNG buttons, remaining 2 buttons strictly on ONE row
    await page.locator('#arcadeTabContent151 [data-gs-sub="chartle"]').click();
    await page.waitForSelector('#arcadeTabContent151 #clGiveUpBtn151');
    await page.locator('#arcadeTabContent151 #clGiveUpBtn151').click();
    await page.waitForSelector('#arcadeTabContent151 #clViewFullChart151');
    const clRevealGeo = await page.evaluate(() => {
      const b1 = document.getElementById('clViewFullChart151')?.getBoundingClientRect();
      const b2 = document.getElementById('clNextRound151')?.getBoundingClientRect();
      return {
        hasShare: Boolean(document.getElementById('clCopyResult151')),
        hasPng: Boolean(document.getElementById('clExportPng151')),
        sameRow: Boolean(b1 && b2 && Math.abs(b1.top - b2.top) <= 2 && b1.right <= b2.left + 2),
      };
    });
    assert.equal(clRevealGeo.hasShare, false, `${width}px Chartle must remove 复制无剧透战报 button`);
    assert.equal(clRevealGeo.hasPng, false, `${width}px Chartle must remove PNG share button`);
    assert.equal(clRevealGeo.sameRow, true, `${width}px Chartle remaining 2 buttons must sit on ONE row`);

    // Verify Lens reveal: NO share button, remaining 2 buttons strictly on ONE row
    await page.locator('#arcadeTabContent151 [data-gs-sub="lens"]').click();
    await page.waitForSelector('#arcadeTabContent151 #lensGiveUp151');
    await page.locator('#arcadeTabContent151 #lensGiveUp151').click();
    await page.waitForSelector('#arcadeTabContent151 #lensChart151');
    const lensRevealGeo = await page.evaluate(() => {
      const b1 = document.getElementById('lensChart151')?.getBoundingClientRect();
      const b2 = document.getElementById('lensNext151')?.getBoundingClientRect();
      return {
        hasShare: Boolean(document.getElementById('lensCopy151')),
        sameRow: Boolean(b1 && b2 && Math.abs(b1.top - b2.top) <= 2 && b1.right <= b2.left + 2),
      };
    });
    assert.equal(lensRevealGeo.hasShare, false, `${width}px Lens must remove 复制战报 button`);
    assert.equal(lensRevealGeo.sameRow, true, `${width}px Lens remaining 2 buttons must sit on ONE row`);

    // Verify Higher or Lower on Mobile: side-by-side 2 cards on ONE row, buttons on LEFT card, Left vs Right logic!
    await page.locator('#arcadeTabContent151 [data-gs-sub="hl"]').click();
    await page.waitForSelector('#arcadeTabContent151 [data-hl-side="left"] #hlHigher151');
    const hlMobCheck = await page.evaluate(() => {
      const leftCard = document.querySelector('#arcadeTabContent151 [data-hl-side="left"]');
      const rightCard = document.querySelector('#arcadeTabContent151 [data-hl-side="right"]');
      const lr = leftCard.getBoundingClientRect();
      const rr = rightCard.getBoundingClientRect();
      const body = document.getElementById('arcadeTabContent151');
      const leftTitle = leftCard.querySelector('h4')?.textContent?.trim() || '';
      const rightTitle = rightCard.querySelector('h4')?.textContent?.trim() || '';
      const rightValTxt = rightCard.querySelector('.hl151-val')?.textContent?.trim() || '';
      const dir = window.DeepChuniArcade151.getSongDirectory();
      const leftArtist = leftCard.querySelector('small')?.textContent?.trim() || '';
      const rightArtist = rightCard.querySelector('small')?.textContent?.trim() || '';
      const leftSong = dir.find((x) => x.title === leftTitle && x.artist === leftArtist) || dir.find((x) => x.title === leftTitle);
      const rightSong = dir.find((x) => x.title === rightTitle && x.artist === rightArtist) || dir.find((x) => x.title === rightTitle);
      return {
        sameRow: Math.abs(lr.top - rr.top) <= 4 && lr.right < rr.left,
        leftHasBtns: Boolean(leftCard.querySelector('#hlHigher151') && leftCard.querySelector('#hlLower151')),
        rightHiddenVal: Boolean(rightCard.querySelector('.hl151-val.hl172-hidden-val')) && !/\d/.test(rightValTxt) && !rightCard.querySelector('#hlHigher151'),
        rightValTxt,
        bodyOverflowX: body.scrollWidth - body.clientWidth,
        leftTitle,
        rightTitle,
        lv: (leftCard.querySelector('.hl169-diff-tag')?.textContent?.trim() === 'ULT' ? leftSong?.diffs?.[4]?.constant : leftSong?.masConst) ?? null,
        rv: (rightCard.querySelector('.hl169-diff-tag')?.textContent?.trim() === 'ULT' ? rightSong?.diffs?.[4]?.constant : rightSong?.masConst) ?? null,
      };
    });
    assert.equal(hlMobCheck.sameRow, true, `${width}px Higher/Lower cards must sit side-by-side on ONE row`);
    assert.equal(hlMobCheck.leftHasBtns, true, `${width}px Higher/Lower judgment buttons must be inside LEFT card`);
    assert.equal(hlMobCheck.rightHiddenVal, true, `${width}px Right benchmark must hide constant during active round, got: ${hlMobCheck.rightValTxt}`);
    assert.ok(hlMobCheck.bodyOverflowX <= 1, `${width}px Higher/Lower side-by-side must have 0 horizontal overflow, got ${hlMobCheck.bodyOverflowX}`);
    assert.ok(Number.isFinite(hlMobCheck.lv) && Number.isFinite(hlMobCheck.rv), 'Must resolve Left & Right constants');

    // Click the CORRECT Left-vs-Right judgment -> streak must increment to 1 AND old Left song becomes new Right benchmark (still hidden)!
    await page.locator(Math.abs(hlMobCheck.lv - hlMobCheck.rv) < 1e-6 ? '#hlEqual151' : (hlMobCheck.lv > hlMobCheck.rv ? '#hlHigher151' : '#hlLower151')).click();
    await page.waitForTimeout(80);
    const hlAfterWin = await page.evaluate(() => ({
      streak: document.querySelector('#arcadeTabContent151 .gs151-counter b')?.textContent?.trim(),
      newRightTitle: document.querySelector('#arcadeTabContent151 [data-hl-side="right"] h4')?.textContent?.trim(),
      newLeftTitle: document.querySelector('#arcadeTabContent151 [data-hl-side="left"] h4')?.textContent?.trim(),
      newLeftArtist: document.querySelector('#arcadeTabContent151 [data-hl-side="left"] small')?.textContent?.trim(),
      newRightValTxt: document.querySelector('#arcadeTabContent151 [data-hl-side="right"] .hl151-val')?.textContent?.trim() || '',
    }));
    assert.equal(hlAfterWin.streak, '1', `${width}px Correct Left-vs-Right judgment must advance streak to 1`);
    assert.equal(hlAfterWin.newRightTitle, hlMobCheck.leftTitle, `${width}px Proven Left song must move to Right benchmark slot`);
    assert.ok(!/\d/.test(hlAfterWin.newRightValTxt), `${width}px New right benchmark must keep constant hidden, got: ${hlAfterWin.newRightValTxt}`);

    // Now deliberately make a WRONG Left-vs-Right choice -> verify BOTH Left & Right cards reveal numeric values
    for (let step = 0; step < 5; step++) {
      const pair = await page.evaluate(() => {
        const leftEl = document.querySelector('#arcadeTabContent151 [data-hl-side="left"]');
        const rightEl = document.querySelector('#arcadeTabContent151 [data-hl-side="right"]');
        const lt = leftEl?.querySelector('h4')?.textContent?.trim() || '';
        const la = leftEl?.querySelector('small')?.textContent?.trim() || '';
        const rt = rightEl?.querySelector('h4')?.textContent?.trim() || '';
        const ra = rightEl?.querySelector('small')?.textContent?.trim() || '';
        const lUlt = leftEl?.querySelector('.hl169-diff-tag')?.textContent?.trim() === 'ULT';
        const rUlt = rightEl?.querySelector('.hl169-diff-tag')?.textContent?.trim() === 'ULT';
        const dir = window.DeepChuniArcade151.getSongDirectory();
        const ls = dir.find((x) => x.title === lt && x.artist === la) || dir.find((x) => x.title === lt);
        const rs = dir.find((x) => x.title === rt && x.artist === ra) || dir.find((x) => x.title === rt);
        return {
          lv: (lUlt ? ls?.diffs?.[4]?.constant : ls?.masConst) ?? null,
          rv: (rUlt ? rs?.diffs?.[4]?.constant : rs?.masConst) ?? null,
        };
      });
      if (Math.abs(pair.lv - pair.rv) >= 1e-6) {
        await page.locator(pair.lv > pair.rv ? '#hlLower151' : '#hlHigher151').click();
        break;
      }
      await page.locator('#hlHigher151').click();
      break;
    }
    await page.waitForSelector('#arcadeTabContent151 [data-hl-side="left"].is-fail .hl151-val.is-reveal');
    await page.waitForSelector('#arcadeTabContent151 [data-hl-side="right"] .hl151-val.is-reveal');

    await page.locator('#arcadeCloseBtn152').click();
    await page.waitForFunction(() => !document.getElementById('arcadeHubDialog151')?.open);

    // Standalone Mobile Chart Viewer geometry & close button
    await page.evaluate(() => window.DeepChuniArcade151.openChartViewer({ songId: 2339, diff: 3 }));
    await page.waitForSelector('#chartViewerDialog152[open] #cvViewport152');
    const mobCvGeo = await page.evaluate(() => {
      const dlg = document.getElementById('chartViewerDialog152');
      const r = dlg.getBoundingClientRect();
      const vpR = document.getElementById('cvViewport152').getBoundingClientRect();
      return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right), winW: window.innerWidth, winH: window.innerHeight, vpTop: Math.round(vpR.top) };
    });
    assert.ok(mobCvGeo.top >= 4 && mobCvGeo.bottom <= mobCvGeo.winH - 4, `${width}px Chart Viewer dialog must stay inside viewport: ${JSON.stringify(mobCvGeo)}`);
    assert.ok(mobCvGeo.vpTop < 440, `${width}px Chart viewport must appear above the fold (<440px), got ${mobCvGeo.vpTop}px`);
    await page.locator('#chartViewerCloseBtn152').click();
    await page.waitForFunction(() => !document.getElementById('chartViewerDialog152')?.open);

    // v153: Wishbox tabs must be vertically centered (zero 14px dialog .btn margin-top offset) and 排期与高赞焦点 removed
    await page.locator('#siteFeedbackBtn').click();
    await page.waitForSelector('#feedbackDialog[open] .social-tabs100 #fbTabBoard');
    await page.waitForFunction(() => Boolean(document.querySelector('#feedbackDialog #fbBoardList')));
    const wishCheck = await page.evaluate(() => {
      const dlg = document.getElementById('feedbackDialog');
      const nav = dlg.querySelector('.social-tabs100');
      const nr = nav.getBoundingClientRect();
      const btns = [...nav.querySelectorAll('.btn')].map((b) => {
        const r = b.getBoundingClientRect();
        return {
          id: b.id,
          mt: parseFloat(getComputedStyle(b).marginTop),
          topGap: Math.round(r.top - nr.top),
          botGap: Math.round(nr.bottom - r.bottom),
        };
      });
      return {
        hasHighlights: Boolean(dlg.querySelector('.social-highlights105')),
        hasHighlightText: (dlg.innerText || '').includes('排期与高赞焦点'),
        btns,
      };
    });
    assert.equal(wishCheck.hasHighlights, false, `${width}px Wishbox must remove .social-highlights105`);
    assert.equal(wishCheck.hasHighlightText, false, `${width}px Wishbox must remove 排期与高赞焦点`);
    for (const b of wishCheck.btns) {
      assert.equal(b.mt, 0, `${width}px Wishbox tab ${b.id} must have margin-top: 0, got ${b.mt}`);
      assert.ok(Math.abs(b.topGap - b.botGap) <= 2, `${width}px Wishbox tab ${b.id} must be vertically centered inside .social-tabs100: ${JSON.stringify(b)}`);
    }
    await page.evaluate(() => document.getElementById('feedbackDialog')?.close());

    assert.deepEqual(errors, [], `${width}px zero pageerrors`);
    await ctx.close();
  }

  // 3b. Web 「我的 OP / 分类 OP / 单等级细定数 OP」 Image Export Dialog E2E
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(server.url + '/', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => Boolean(document.getElementById('openToolboxBtn') && current && !queryBusy));

    // Entry 1: Toolbox "导出 OP 图" button opens 我的 OP 总览
    await page.locator('#openToolboxBtn').click();
    await page.locator('#toolboxDialog[open] [data-toolbox-id="op-report"]').click();
    await page.waitForSelector('#shareExportDialog[open] #shareExportOpMode151',{state:'attached'}); // v214: hidden input behind mode buttons
    await page.waitForFunction(() => document.querySelector('#shareExportDownload')?.disabled === false, {}, { timeout: 25000 });
    const myOpImg = await page.evaluate(() => {
      const img = document.querySelector('#shareExportPreview img');
      return {
        w: img?.naturalWidth || 0,
        h: img?.naturalHeight || 0,
        mode: document.querySelector('#shareExportOpMode151')?.value,
        scope: document.querySelector('#shareExportOpScope151')?.value,
        levelHidden: document.querySelector('#shareExportOpLevelWrap151')?.hidden,
        status: document.querySelector('#shareExportStatus')?.textContent || '',
      };
    });
    assert.equal(myOpImg.w, 1440, 'Web 我的 OP poster must be 1440px wide');
    assert.ok(myOpImg.h >= 760, 'Web 我的 OP poster height >= 760');
    assert.equal(myOpImg.mode, 'overview');
    assert.equal(myOpImg.scope, 'player', 'Default OP scope must be 玩家 OP 构成');
    assert.equal(myOpImg.levelHidden, true, 'Level selector hidden unless level-const');

    // Switch to 特定等级细定数 OP + MATE theme + explicit 全谱面 opt-in
    await page.locator('#shareExportDialog [data-op-mode214="level-const"]').click(); // v214 mode buttons
    await page.waitForFunction(() => document.querySelector('#shareExportOpLevelWrap151')?.hidden === false);
    await page.locator('#shareExportOpLevel151').selectOption('14+');
    await page.locator('#shareExportOpScope151').selectOption('full');
    await page.locator('#shareExportThemeGroup108 [data-export-theme="mate"]').click();
    await page.waitForFunction(() => {
      const st = document.querySelector('#shareExportStatus')?.textContent || '';
      return document.querySelector('#shareExportDownload')?.disabled === false && st.includes('MATE') && st.includes('LV 14+');
    }, {}, { timeout: 25000 });
    const lvConstImg = await page.evaluate(() => {
      const img = document.querySelector('#shareExportPreview img');
      return { w: img?.naturalWidth || 0, h: img?.naturalHeight || 0 };
    });
    assert.equal(lvConstImg.w, 1440);
    assert.ok(lvConstImg.h >= 760);

    // Download filename check
    const dlPromise = page.waitForEvent('download');
    await page.locator('#shareExportDownload').click();
    const dl = await dlPromise;
    assert.match(dl.suggestedFilename(), /^CHUNI_OP_LV_14P_FULL_.*_mate\.png$/);
    await page.locator('#shareExportDialog .dialoghead button[aria-label="关闭图片导出"]').click();
    // v264 dialog stack: back on the toolbox; close it before switching tabs.
    if (await page.locator('#toolboxDialog[open]').count()) await page.locator('#toolboxDialog .dialoghead button').click();

    // Entry 2: Category OP tab "导出 OP 图" maps active grouping cleanly
    await page.locator('nav.tabs [data-tab="op"]').click();
    await page.waitForSelector('#exportCategoryOpBtn151', { state: 'visible' });
    await page.locator('#categoryBy').selectOption('genre');
    await page.locator('#exportCategoryOpBtn151').click();
    await page.waitForSelector('#shareExportDialog[open] #shareExportOpMode151',{state:'attached'}); // v214: hidden input behind mode buttons
    await page.waitForFunction(() => document.querySelector('#shareExportDownload')?.disabled === false, {}, { timeout: 25000 });
    const catMode = await page.evaluate(() => ({
      mode: document.querySelector('#shareExportOpMode151')?.value,
      w: document.querySelector('#shareExportPreview img')?.naturalWidth || 0,
      status: document.querySelector('#shareExportStatus')?.textContent || '',
    }));
    assert.equal(catMode.mode, 'cat-genre', 'Category OP export must inherit active genre grouping');
    assert.equal(catMode.w, 1440);
    assert.match(catMode.status, /乐曲种类/);
    await page.locator('#shareExportDialog .dialoghead button[aria-label="关闭图片导出"]').click();

    // Entry 3: Records tab "导出 OP 图" button exists & opens export
    await page.locator('nav.tabs [data-tab="records"]').click();
    await page.waitForSelector('#exportOpReportBtn151', { state: 'visible' });
    assert.deepEqual(errors, [], 'Web OP export zero pageerrors');
    await ctx.close();
  }

  // 4. QQ Bot Rendering Verification: 6-tier OP styling, CN LV 10-15+ vs JP LV 10-16, Score List playedOnly vs all
  {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(server.url + '/qq-bot/render', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof qq150BrowserRender === 'function' && typeof qq151OpTierVisual === 'function');

    // v265: official OP% bands 白 < 70 ≤ 银 < 80 ≤ 金 < 90 ≤ 铂 < 95 ≤ 虹 (docs/GAME_RULES.md, opPctTier)
    const tiers = await page.evaluate(() => [69.99, 70, 79.99, 80, 90, 94.99, 95, 99.8].map((p) => qq151OpTierVisual(p, false).id));
    assert.deepEqual(tiers, ['white', 'silver', 'silver', 'gold', 'platina', 'platina', 'rainbow', 'rainbow']);

    const fixture = await page.evaluate(async () => {
      const jpCat = await fetchQueryCatalog('jp', 25000);
      const all = chartsForCatalog(jpCat).filter((r) => r.level_index >= 2 && r.level_index <= 4 && !r.opLocked);
      const scores = [];
      for (let i = 0; i < all.length; i++) {
        const r = all[i];
        if (String(r.level) === '14+' && i % 3 === 0) continue; // leave unplayed in 14+
        scores.push({ id: r.id, level_index: r.level_index, score: i % 2 === 0 ? 1009800 : 1008100, full_combo: i % 2 === 0 ? 'alljustice' : 'fullcombo' });
      }
      return { player: { name: 'V151测试', rating: 17.1 }, scores };
    });
    await server.DB.prepare("INSERT INTO users(id,username,display_name,password_hash,password_salt,preferences_json,created_at) VALUES('v151-e2e','v151-e2e','V151','','',?,1)")
      .bind(JSON.stringify({ artTheme: 'luminous' })).run();
    await server.DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at) VALUES('v151-e2e-src','v151-e2e','json','json','test','',?,1)")
      .bind(JSON.stringify(fixture)).run();

    const cnCatLv = await page.evaluate((t) => qq150BrowserRender({ token: t }), sign({ kind: 'category', grouping: '等级', region: 'cn', version: 24527, sourceId: 'v151-e2e-src' }));
    assert.equal(cnCatLv.total, 12, 'CN category level OP must count strictly LV 10 to 15+ (12 levels)');
    assert.equal(cnCatLv.width, 1440);

    const jpCatConst = await page.evaluate((t) => qq150BrowserRender({ token: t }), sign({ kind: 'category', grouping: '定数', region: 'jp', version: 25000, theme: 'paradiselost', sourceId: 'v151-e2e-src' }));
    assert.ok(jpCatConst.total >= 50, 'JP category constant OP must cover 10.0-16.x');

    const lvAll = await page.evaluate((t) => qq150BrowserRender({ token: t }), sign({ kind: 'level', level: '14+', playedOnly: false, region: 'cn', version: 24527, sourceId: 'v151-e2e-src' }));
    const lvPlayed = await page.evaluate((t) => qq150BrowserRender({ token: t }), sign({ kind: 'level', level: '14+', playedOnly: true, region: 'cn', version: 24527, sourceId: 'v151-e2e-src' }));
    assert.ok(lvPlayed.total > 0 && lvPlayed.total < lvAll.total, `playedOnly (${lvPlayed.total}) must be strictly less than all (${lvAll.total})`);
    assert.match(lvPlayed.label, /仅已游玩/);

    // QQ Bot 查歌 Overview Card (no difficulty -> arcade overview card) & Help One-Image Infographic
    const songOverview = await page.evaluate((t) => qq150BrowserRender({ token: t }), sign({ kind: 'song', songId: 2339, songTitle: 'Daphnis', region: 'cn', version: 24527, sourceId: '' }));
    assert.equal(songOverview.width, 1280, 'QQ song overview card must be 1280px wide');
    assert.ok(songOverview.height >= 700, 'QQ song overview card height >= 700');
    assert.match(songOverview.label, /Daphnis/);

    const helpCard = await page.evaluate((t) => qq150BrowserRender({ token: t }), sign({ kind: 'help', group: true, region: 'cn', version: 24527, theme: 'xvx', sourceId: '' }));
    assert.equal(helpCard.width, 1440, 'QQ help infographic must be 1440px wide');
    assert.equal(helpCard.height, 1696, 'QQ help infographic must be 1696px tall (8+8 balanced v164 rows)');
    assert.match(helpCard.label, /一图流/);

    // v153: Multi-difficulty level export (fs12+ 已游玩 mas+ult) must strictly exclude EXPERT (diff 2)
    const lvMasUlt = await page.evaluate((t) => qq150BrowserRender({ token: t }), sign({ kind: 'level', level: '14+', playedOnly: true, difficulties: [3, 4], difficulty: 3, region: 'cn', version: 24527, sourceId: 'v151-e2e-src' }));
    assert.ok(lvMasUlt.total > 0 && lvMasUlt.total < lvPlayed.total, `MAS+ULT played (${lvMasUlt.total}) must exclude EXPERT charts compared to all played (${lvPlayed.total})`);
    assert.match(lvMasUlt.label, /MAS\+ULT/);

    // v153: Version song list image (查歌 origin / 查歌 crystal plus) grouped by XVX level
    const verOrigin = await page.evaluate((t) => qq150BrowserRender({ token: t }), sign({ kind: 'version-songs', songVersion: 10000, songVersionName: 'ORIGIN', region: 'jp', version: 24500, difficulties: null, sourceId: '' }));
    assert.ok(verOrigin.total >= 90, `ORIGIN XVX song list should contain 90+ songs, got ${verOrigin.total}`);
    assert.match(verOrigin.label, /ORIGIN.*X-VERSE-X/);
    const verCryP = await page.evaluate((t) => qq150BrowserRender({ token: t }), sign({ kind: 'version-songs', songVersion: 14500, songVersionName: 'CRYSTAL PLUS', region: 'jp', version: 24500, difficulties: null, sourceId: '' }));
    assert.ok(verCryP.total >= 60, `CRYSTAL PLUS XVX song list should contain 60+ songs, got ${verCryP.total}`);
    assert.match(verCryP.label, /CRYSTAL PLUS.*X-VERSE-X/);

    assert.deepEqual(errors, [], 'QQ render zero pageerrors');
    await page.close();
  }

  console.log('PASS v151-arcade-charts-commands-browser: 2027/2026 constants & JP-style XV/XVX, streamlined commands, redesigned OP inversion pill, EXP-WE chart viewer, 5 arcade studio modules, 6-tier QQ OP posters, and QQ score list playedOnly filter.');
} finally {
  await browser.close();
  await server.close();
}
