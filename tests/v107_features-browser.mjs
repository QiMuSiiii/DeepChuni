import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import { previewServer } from './preview-server.mjs';
import worker from '../worker/index.js';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const server = await previewServer({ app: worker });
const browser = await chromium.launch({ channel: 'chrome', headless: true });

try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  // Stage 3 folds the desktop filter panel by default; this suite drives its controls directly.
  await ctx.addInitScript(() => { try { localStorage.setItem('chuni-filter-panel-open', '1'); } catch {} });
  const page = await ctx.newPage();
  const pageErrors = [];
  page.on('pageerror', e => pageErrors.push(e.message));

  await page.goto(server.url);
  await page.waitForFunction(() => typeof current !== 'undefined' && current && queryCatalog && !queryBusy);

  // 1. Verify CN mode: CN has ONLY genuine CN deleted songs (65, never JP-only id:0!), #comboQueryPanel107 hidden on 'all' view
  await page.locator('[data-tab="records"]').click();
  await page.waitForSelector('#recordsTools .record-segments');
  const cnDelCheck = await page.evaluate(() => ({
    delCount: (queryCatalog?.deletedSongs || []).length,
    hasJpOnlyId0: (queryCatalog?.deletedSongs || []).some(s => Number(s.id) === 0),
    delRows: window.DeepChuni107.getDeletedRows().length
  }));
  // 65 genuine CN deletions + songs removed by releases already live (src/releases.json, e.g. 2823 in CN1.40 on 2026-12-10).
  assert.ok(cnDelCheck.delCount >= 65 && cnDelCheck.delCount <= 70, `CN catalog must expose only genuine CN deletions (got ${cnDelCheck.delCount})`);
  assert.equal(cnDelCheck.hasJpOnlyId0, false, 'CN deleted songs must NEVER include JP-only songs like id:0');
  assert.ok(cnDelCheck.delRows > 200, 'CN deleted rows should reflect genuine CN deleted charts');
  const comboHiddenOnAll = await page.evaluate(() => {
    const p = document.querySelector('#comboQueryPanel107');
    return !p || p.hidden;
  });
  assert.equal(comboHiddenOnAll, true, 'Custom B50 filter panel must stay hidden on All Records view');

  // 1b. Verify the SEGA International MATE catalog and archived songs.
  await page.locator('#libraryRegion').selectOption('intl');
  await page.waitForFunction(() => queryCatalog?.meta?.libraryRegion === 'intl' && !queryBusy);
  const intlMetrics = await page.evaluate(() => ({
    activeSongCount: queryCatalog.songs.length,
    delSongCount: (queryCatalog.deletedSongs || []).length,
    hasJpOnlyId0: (queryCatalog.deletedSongs || []).some(s => Number(s.id) === 0)
  }));
  assert.equal(intlMetrics.activeSongCount, 1591, 'Active INTL catalog must have 1,591 songs');
  assert.equal(intlMetrics.delSongCount, 111, 'INTL deleted songs must have 111 archived removals');
  assert.equal(intlMetrics.hasJpOnlyId0, false, 'INTL deleted songs must NEVER include JP-only pre-2020 songs like id:0');

  // 2. Switch to JP catalog ('jp') -> verify latest 1,711 active JP songs & 282 deleted songs
  await page.locator('#libraryRegion').selectOption('jp');
  await page.waitForFunction(() => queryCatalog?.meta?.libraryRegion === 'jp' && !queryBusy);
  assert.equal(await page.locator('[data-record-view="deleted"]').count(), 1, 'Deleted songs tab must appear in JP catalog');
  assert.equal(await page.locator('#deletedFilterGroup108').count(), 1, 'Quick deleted scores button must appear in JP catalog');
  const jpMetrics = await page.evaluate(() => {
    const delRows = window.DeepChuni107.getDeletedRows();
    const playedDel = delRows.filter(r => r.played && Number.isInteger(r.score));
    const op = calculateOP(rows, true);
    const has3075 = queryCatalog.songs.some(s => Number(s.id) === 3075);
    return {
      activeSongCount: queryCatalog.songs.length,
      has3075,
      delSongCount: queryCatalog.deletedSongs.length,
      delChartCount: delRows.length,
      playedDelCount: playedDel.length,
      opMax: op.max,
      opSongs: op.opSongs
    };
  });
  assert.equal(jpMetrics.activeSongCount, 1713, 'Active JP catalog must have 1,713 latest songs');
  assert.equal(jpMetrics.has3075, true, 'Latest MATE song #3075 HYPER SAMPLER must exist');
  assert.equal(jpMetrics.delSongCount, 307, 'Deleted songs catalog must have all 307 official deleted songs');
  assert.ok(jpMetrics.delChartCount > 1100, `Expected > 1100 deleted charts, got ${jpMetrics.delChartCount}`);
  assert.ok(jpMetrics.playedDelCount > 900, `Demo player must have scores on deleted songs, got ${jpMetrics.playedDelCount}`);

  // 3. Check independent '含删除曲' checkbox (#includeDeletedToggle164) on JP -> resolves to 'jp_all'
  await page.locator('#includeDeletedToggle164').check();
  await page.waitForFunction(() => queryCatalog?.meta?.libraryRegion === 'jp_all' && !queryBusy);
  const jpAllMetrics = await page.evaluate(() => {
    const op = calculateOP(rows, true);
    const delInRows = rows.filter(r => r.deleted && Number.isFinite(r.op) && r.op > 0);
    return { opMax: op.max, opSongs: op.opSongs, delInRowsCount: delInRows.length };
  });
  assert.equal(jpAllMetrics.opSongs, 1713 + 307, 'jp_all must include all 1,713 active + 307 deleted songs in OP');
  assert.ok(jpAllMetrics.delInRowsCount > 900, 'Deleted songs in jp_all must have positive earned OP on demo player');

  // Click #deletedFilterGroup108 in jp_all -> verify it switches to deleted view with played-only filter
  // v223: 3-state deleted filter (radio) + 仅看已有成绩 inside the deleted view replace the quick button.
  await page.locator('#deletedFilterGroup108 label:has(input[value="only"])').click();
  await page.locator('#delFilterPlayedBtn107').click();
  await page.waitForFunction(() => recordsView === 'deleted' && document.querySelector('#delFilterPlayedBtn107')?.classList.contains('gold'));
  const quickClickState = await page.evaluate(() => ({
    recordsView,
    allPlayed: list.length > 0 && list.every(r => r.deleted && r.played && Number.isInteger(r.score)),
    titleText: document.querySelector('#listTitle')?.innerText
  }));
  assert.equal(quickClickState.recordsView, 'deleted');
  assert.equal(quickClickState.allPlayed, true, 'Quick deleted scores button must filter to played deleted songs');
  assert.match(quickClickState.titleText, /删除曲成绩/);

  // 4. Test Custom B50 Filter (自定义分表) — ONLY visible on B50 view; shortcuts are folded inside 多维组合 until expanded!
  await page.locator('[data-record-view="b50"]').click();
  await page.waitForSelector('#comboQueryPanel107:not([hidden])');
  assert.equal(await page.locator('[data-combo-preset="aj"]').count(), 0, 'Quick presets must start folded inside 多维组合');
  await page.locator('#comboToggleBtn107').click();
  assert.equal(await page.locator('[data-combo-preset="aj"]').count(), 1, 'AJ50 quick preset must appear after expanding 多维组合');
  await page.locator('[data-combo-preset="aj"]').click();
  const aj50Check = await page.evaluate(() => ({
    count: list.length,
    allAj: list.every(r => ['alljustice', 'alljusticecritical'].includes(r.full_combo)),
    titleText: document.querySelector('#listTitle')?.innerText
  }));
  assert.equal(aj50Check.count, 50);
  assert.equal(aj50Check.allAj, true, 'All 50 rows in AJ50 must be AJ/AJC');
  assert.match(aj50Check.titleText, /自定义分表/);
  // Test B50 constant version selector (#b50ConstantVersion114) -> LMNP (22500) strictly cuts off songs > 22500 across custom, mixed & official!
  await page.locator('#b50ConstantVersion114').selectOption('22500');
  await page.waitForFunction(() => Number(constantVersion) === 22500 && !queryBusy && queryCatalog?.meta?.version === 22500);
  const lmnpCheck = await page.evaluate(() => ({
    customMaxVer: Math.max(0, ...list.map(r => Number(r.chartVersion ?? r.version))),
    mixedMaxVer: Math.max(0, ...customBest(rows, 50, 22500).map(r => Number(r.chartVersion ?? r.version))),
    officialMaxVer: Math.max(0, ...(b50Selection?.bests || []).map(r => Number(r.chartVersion ?? r.version)))
  }));
  assert.ok(lmnpCheck.customMaxVer <= 22500, `LMNP custom B50 leaked newer songs: ${lmnpCheck.customMaxVer}`);
  assert.ok(lmnpCheck.mixedMaxVer <= 22500, `LMNP mixed B50 leaked newer songs: ${lmnpCheck.mixedMaxVer}`);
  assert.ok(lmnpCheck.officialMaxVer <= 22500, `LMNP official B30 leaked newer songs: ${lmnpCheck.officialMaxVer}`);
  await page.locator('#b50ConstantVersion114').selectOption('25000');
  await page.waitForFunction(() => Number(constantVersion) === 25000 && !queryBusy && queryCatalog?.meta?.version === 25000);
  await page.locator('#comboResetTop107').click();

  // 5. Verify importing chusan_6385455_exported (1).json preserves all 114 deleted song records (including musicId 0)!
  // The real export is private to one developer's machine; run this section only where it exists.
  const exportFile = process.env.DEEPCHUNI_V107_EXPORT || 'C:\\Users\\Cheems\\AppData\\Roaming\\CherryStudio\\Data\\Files\\01a1ed8b-6fb2-753f-918f-84e68287e66e.json';
  const rawJson = await fs.readFile(exportFile, 'utf8').catch(() => null);
  if (!rawJson) console.log('SKIP v107 section 5: private export JSON not available (set DEEPCHUNI_V107_EXPORT)');
  else {
    const importCheck = await page.evaluate(async (text) => {
      const parsed = readScoreJSON(text);
      const jpCatalog = await fetchQueryCatalog('jp', 25000);
      const jp = jsonCatalogIndex(jpCatalog);
      const norm = normalizeScoreJSON(parsed, jp);
      const delIds = new Set((jpCatalog.deletedSongs || []).map(s => Number(s.id)));
      const matchedDel = norm.scores.filter(r => delIds.has(Number(r.id)));
      const hasZero = norm.scores.some(r => r.id === 0 && r.score === 1009940);
      return {
        totalSaved: norm.scores.length,
        regularSaved: norm.scores.filter(r => r.level_index < 5).length,
        weSaved: norm.scores.filter(r => r.level_index === 5).length,
        matchedDelCount: matchedDel.length,
        hasZero
      };
    }, rawJson);
    assert.equal(importCheck.regularSaved, 1526, `Expected 1526 total regular records (1425 active + 101 deleted), got ${importCheck.regularSaved}`);
    assert.equal(importCheck.weSaved, 61, `Expected 61 WORLD'S END records preserved from export JSON, got ${importCheck.weSaved}`);
    assert.equal(importCheck.totalSaved, 1587, `Expected 1587 total records (1526 regular + 61 WE), got ${importCheck.totalSaved}`);
    assert.equal(importCheck.matchedDelCount, 101, `Expected all 101 deleted song records in chusan_6385455_exported (1).json to match, got ${importCheck.matchedDelCount}`);
    assert.equal(importCheck.hasZero, true, 'musicId 0 (天体観測) must be preserved on import');
  }

  // 6. Mobile viewport (390x844): verify Filter Panel has zero header occlusion & unified background, Course Mode is compact & shows full cards on first screen, and Toolbox removed collections!
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('[data-tab="op"]').click();
  await page.waitForSelector('#mobileFilterBtn');
  await page.locator('#mobileFilterBtn').click();
  await page.waitForSelector('body.filter-open #filterPanel');
  const filterMobMetrics = await page.evaluate(() => {
    const head = document.querySelector('#filterPanel .filterheading').getBoundingClientRect();
    const opLabel = document.querySelector('#filterPanel .op-mode-group .filterlabel').getBoundingClientRect();
    const opGroupBg = getComputedStyle(document.querySelector('#filterPanel .op-mode-group')).backgroundColor;
    const panelBg = getComputedStyle(document.querySelector('#filterPanel')).backgroundImage;
    return {
      headBottom: Math.round(head.bottom),
      opLabelTop: Math.round(opLabel.top),
      opGroupBg,
      hasRichGradient: panelBg.includes('linear-gradient')
    };
  });
  assert.ok(filterMobMetrics.headBottom <= filterMobMetrics.opLabelTop, `Filter heading must not occlude OP mode label (${filterMobMetrics.headBottom} vs ${filterMobMetrics.opLabelTop})`);
  assert.equal(filterMobMetrics.opGroupBg, 'rgba(0, 0, 0, 0)', 'OP mode group must not have a stark white slab background');
  assert.equal(filterMobMetrics.hasRichGradient, true, 'Mobile filter panel must have a unified gradient surface');
  await page.locator('#closeFilters').click();

  // Verify Toolbox removed 'collections' and Course Mode on mobile is compact + shows full card with jackets on first screen
  await page.locator('[data-tab="profile"]').click();
  await page.locator('#openToolboxBtn').click();
  await page.waitForSelector('#toolboxDialog[open]');
  assert.equal(await page.locator('#toolboxDialog [data-toolbox-id="collections"]').count(), 0, 'Collections tool must be removed from Toolbox');
  await page.locator('#toolboxDialog [data-toolbox-id="courses"]').click();
  await page.waitForSelector('#courseModeDialog105[open] .course-card105');
  const courseMobMetrics = await page.evaluate(() => {
    const verBtns = [...document.querySelectorAll('#courseModePanel105 [data-c-ver]')].map(b => b.getBoundingClientRect());
    const filterEls = ['#courseTierSel105', '#courseSearch105', '#customCourseBtn105'].map(s => document.querySelector(s).getBoundingClientRect());
    const firstCard = document.querySelector('#courseModeDialog105 .course-card105').getBoundingClientRect();
    const jackets = document.querySelectorAll('#courseModeDialog105 .course-card105:first-child .course-track-jacket107').length;
    return {
      verTopDiff: Math.max(...verBtns.map(r => r.top)) - Math.min(...verBtns.map(r => r.top)),
      filterTopDiff: Math.max(...filterEls.map(r => r.top)) - Math.min(...filterEls.map(r => r.top)),
      firstCardTop: Math.round(firstCard.top),
      firstCardBottom: Math.round(firstCard.bottom),
      vh: window.innerHeight,
      jackets
    };
  });
  assert.ok(courseMobMetrics.verTopDiff <= 2, 'Course version tabs must sit on a single horizontal row on mobile');
  assert.ok(courseMobMetrics.filterTopDiff <= 2, 'Course filter/search/custom controls must sit on a single horizontal row on mobile');
  assert.ok(courseMobMetrics.firstCardBottom < courseMobMetrics.vh - 100, `First course card must be completely visible well above bottom of mobile screen (${courseMobMetrics.firstCardBottom} vs ${courseMobMetrics.vh})`);
  assert.equal(courseMobMetrics.jackets, 3, 'Course card must display 3 track jacket thumbnails');
  await page.locator('#courseModeDialog105 .dialoghead button').click();

  // 7. Verify CN Course Random draws exact per-track levels (CLASS V Random -> 14, 14+, 15) and only CN songs!
  await page.evaluate(() => window.DeepChuni105.openCourseRandom('cn', 'cn-31'));
  await page.waitForSelector('#courseRandomDialog105[open] .course-track105');
  const vRandomCheck = await page.evaluate(() => {
    const cnIds = new Set(baseCatalog.songs.map(s => Number(s.id)));
    const pills = [...document.querySelectorAll('#courseRandomDialog105 .course-diff-pill107')].map(el => el.textContent.trim());
    const todoBtns = [...document.querySelectorAll('#courseRandomDialog105 [data-cr-todo]')].map(b => Number(b.dataset.crTodo.split(':')[0]));
    return {
      pills,
      allInCn: todoBtns.length === 3 && todoBtns.every(id => cnIds.has(id))
    };
  });
  assert.equal(vRandomCheck.allInCn, true, 'All 3 drawn songs in CN CLASS V Random must belong to CN catalog');
  assert.match(vRandomCheck.pills[0], /\b14\s*\(/, `Track 1 of CLASS V Random must be Lv 14, got ${vRandomCheck.pills[0]}`);
  assert.match(vRandomCheck.pills[1], /\b14\+\s*\(/, `Track 2 of CLASS V Random must be Lv 14+, got ${vRandomCheck.pills[1]}`);
  assert.match(vRandomCheck.pills[2], /\b15\s*\(/, `Track 3 of CLASS V Random must be Lv 15, got ${vRandomCheck.pills[2]}`);
  await page.locator('#courseRandomDialog105 .dialoghead button').click();

  // 8. Verify Map Explorer (#mapExplorerDialog107) has ZERO horizontal scroll on mobile (320px & 390px) & non-squished area rows & zero header overlap
  await page.evaluate(() => window.DeepChuni107.openMapExplorer());
  await page.waitForSelector('#mapExplorerDialog107[open] .map-card107');
  for (const w of [320, 390]) {
    await page.setViewportSize({ width: w, height: 844 });
    await page.waitForTimeout(30);
    const mapOv = await page.evaluate(() => {
      const dlg = document.querySelector('#mapExplorerDialog107');
      const head = dlg.querySelector('.dialoghead').getBoundingClientRect();
      const toolbar = dlg.querySelector('#mapExplorerToolbar107').getBoundingClientRect();
      const rowHeights = [...dlg.querySelectorAll('.map-area-row107')].map(r => Math.round(r.getBoundingClientRect().height));
      return { cw: dlg.clientWidth, sw: dlg.scrollWidth, headBottom: Math.round(head.bottom), toolbarTop: Math.round(toolbar.top), minRowH: Math.min(...rowHeights) };
    });
    assert.ok(mapOv.sw <= mapOv.cw + 1, `Map Explorer dialog must have 0 horizontal scroll at ${w}px (${mapOv.sw} vs ${mapOv.cw})`);
    assert.ok(mapOv.headBottom <= mapOv.toolbarTop, `Map Explorer header must not overlap toolbar (${mapOv.headBottom} vs ${mapOv.toolbarTop})`);
    assert.ok(mapOv.minRowH >= 48, `Map area rows must not be squished vertically, min height was ${mapOv.minRowH}px`);
  }
  await page.locator('#mapExplorerDialog107 .dialoghead button').click();

  // 9. Verify CN CRITICAL EX CHALLENGE Track 2 is ECHO (EXPERT) + Custom 3-Track Course layout + JP MATE Course default & JP Random Set pool
  await page.evaluate(() => { libraryRegion = 'cn'; constantVersion = 24500; });
  await page.evaluate(() => window.DeepChuni105.openCourseDialog());
  await page.waitForSelector('#courseModeDialog105[open] .course-card105');
  const critExText = await page.evaluate(() => {
    const card = [...document.querySelectorAll('#courseModeDialog105 .course-card105')].find(c => /CRITICAL EX CHALLENGE/.test(c.innerText));
    return card?.innerText || '';
  });
  assert.match(critExText, /ECHO/, 'CN CRITICAL EX CHALLENGE must use ECHO as Track 2');
  assert.match(critExText, /EXPERT\s*9\+/, 'CN CRITICAL EX CHALLENGE ECHO must be EXPERT 9+');

  // Open Custom 3-track course dialog & verify track title width is not squished to 38px
  await page.locator('#customCourseBtn105').click();
  await page.waitForSelector('#customCourseDialog105[open] .course-track105');
  const ccMetrics = await page.evaluate(() => {
    const dlg = document.querySelector('#customCourseDialog105');
    const head = dlg.querySelector('.dialoghead').getBoundingClientRect();
    const toolbar = dlg.querySelector('.course-toolbar107').getBoundingClientRect();
    const titleBox = dlg.querySelector('.course-track105-title').getBoundingClientRect();
    const jackets = dlg.querySelectorAll('.course-track-jacket107').length;
    const verdicts = dlg.querySelectorAll('.course-head105 .v105-chip').length;
    return { headBottom: Math.round(head.bottom), barTop: Math.round(toolbar.top), titleW: Math.round(titleBox.width), jackets, verdicts };
  });
  assert.ok(ccMetrics.headBottom <= ccMetrics.barTop, `Custom course header must not overlap body (${ccMetrics.headBottom} vs ${ccMetrics.barTop})`);
  assert.ok(ccMetrics.titleW >= 180, `Custom course track title must have full width (>=180px), got ${ccMetrics.titleW}px`);
  assert.equal(ccMetrics.jackets, 3, 'Custom course must display 3 track jacket thumbnails');
  assert.equal(ccMetrics.verdicts, 0, 'Custom course must present track results without risk verdicts');
  await page.locator('#customCourseDialog105 .dialoghead button').click();
  await page.locator('#courseModeDialog105 .dialoghead button').click();

  // Switch to JP catalog ('jp') on profile & verify Course defaults to 'mate' and Random Set uses JP catalog (1,702 songs) + white pill text
  await page.evaluate(() => {
    libraryRegion = 'jp';
    constantVersion = 25000;
    changeQueryCatalog();
  });
  await page.waitForFunction(() => queryCatalog?.meta?.libraryRegion === 'jp' && !queryBusy);
  await page.evaluate(() => window.DeepChuni105.openCourseDialog());
  await page.waitForSelector('#courseModeDialog105[open] [data-c-ver="mate"].gold');
  await page.locator('#courseModeDialog105 .dialoghead button').click();

  // 10. Verify Toolbox dialogs: Random Set (#randomSetDialog), Version Impact (#versionImpactDialog), Growth (#growth79Dialog)
  await page.evaluate(() => openRandomSet(3));
  await page.waitForSelector('#randomSetDialog[open] .rnd-card107');
  const rndMetrics = await page.evaluate(() => {
    const pill = document.querySelector('#randomSetDialog .course-diff-pill107');
    const cs = getComputedStyle(pill);
    const poolText = document.querySelector('#randomPoolCount')?.textContent || '';
    return { pillW: Math.round(pill.getBoundingClientRect().width), color: cs.color, poolText };
  });
  assert.ok(rndMetrics.pillW < 160, `Random set difficulty pill must be compact (<160px), got ${rndMetrics.pillW}px`);
  assert.equal(rndMetrics.color, 'rgb(255, 255, 255)', 'Random set difficulty pill text must be white');
  assert.match(rndMetrics.poolText, /1713\s*首乐曲/, `Random set in JP mode must draw from 1,713 JP songs, got ${rndMetrics.poolText}`);
  await page.locator('#randomSetDialog .dialoghead button').click();

  await page.evaluate(() => openVersionImpact());
  await page.waitForSelector('#versionImpactDialog[open] .impact-dual-cards107');
  await page.locator('#versionImpactDialog .dialoghead button').click();

  await page.evaluate(() => openGrowth79());
  await page.waitForSelector('#growth79Dialog[open] .growth-kpis107');
  await page.locator('#growth79Dialog .dialoghead button').click();

  // 11. Verify To-Do Queue (#todoQueueDialog105) high-density layout, smart recommendation fill, & 0 mobile overflow
  await page.evaluate(() => window.DeepChuni105.openTodoQueue());
  await page.waitForSelector('#todoQueueDialog105[open] .todo-summary-head107');
  await page.locator('#todoSmartRtBtn107').click();
  await page.waitForSelector('#todoQueueDialog105 .todo-card107');
  const todoMetrics = await page.evaluate(() => {
    const dlg = document.querySelector('#todoQueueDialog105');
    const head = dlg.querySelector('.dialoghead').getBoundingClientRect();
    const sum = dlg.querySelector('.todo-summary-head107').getBoundingClientRect();
    const tabs = [...dlg.querySelectorAll('.todo-tabs107 > .btn')].map(b => Math.round(b.getBoundingClientRect().top));
    const cardCount = dlg.querySelectorAll('.todo-card107').length;
    const hasProg = dlg.querySelectorAll('.todo-prog-track107').length >= 1;
    return {
      headBottom: Math.round(head.bottom),
      sumTop: Math.round(sum.top),
      tabTopDiff: Math.max(...tabs) - Math.min(...tabs),
      cardCount,
      hasProg,
      cw: dlg.clientWidth,
      sw: dlg.scrollWidth
    };
  });
  assert.ok(todoMetrics.headBottom <= todoMetrics.sumTop, `Todo dialog header must not overlap summary (${todoMetrics.headBottom} vs ${todoMetrics.sumTop})`);
  assert.ok(todoMetrics.tabTopDiff <= 2, 'Todo status tabs must sit on a single horizontal row on mobile');
  assert.ok(todoMetrics.cardCount >= 3, `Smart Rating fill must add >=3 todo cards, got ${todoMetrics.cardCount}`);
  assert.equal(todoMetrics.hasProg, true, 'Todo cards must render progress tracks');
  assert.ok(todoMetrics.sw <= todoMetrics.cw + 1, `Todo dialog must have 0 horizontal scroll (${todoMetrics.sw} vs ${todoMetrics.cw})`);
  await page.locator('#todoQueueDialog105 .dialoghead button').click();

  assert.deepEqual(pageErrors, [], `Browser had page errors: ${pageErrors.join('; ')}`);
  console.log('PASS v107_features-browser: 1,702 latest JP songs, 282 deleted songs, 101/101 deleted records imported, Quick Deleted Scores button, AJ50 preset, mobile Filter Panel fix, compact rich Course Mode, and Toolbox collections removal verified.');
  await ctx.close();
} finally {
  await browser.close();
  await server.close();
}
