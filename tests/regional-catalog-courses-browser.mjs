import assert from 'node:assert/strict';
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

  // 2. Switch to JP and verify active songs and the independent deleted catalog.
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
  assert.equal(jpMetrics.activeSongCount, 1716, 'Active JP catalog must have 1,716 latest songs');
  assert.equal(jpMetrics.has3075, true, 'Latest MATE song #3075 HYPER SAMPLER must exist');
  assert.equal(jpMetrics.delSongCount, 307, 'Deleted songs catalog must have all 307 official deleted songs');
  assert.ok(jpMetrics.delChartCount > 1100, `Expected > 1100 deleted charts, got ${jpMetrics.delChartCount}`);
  assert.ok(jpMetrics.playedDelCount > 900, `Demo player must have scores on deleted songs, got ${jpMetrics.playedDelCount}`);

  // 2b. Tools opened from the home page use the JP charts and constants too, not the CN base catalog.
  const homeScope = await page.evaluate(() => {
    goto('profile');
    const scope = ratingScope(libraryRegion, constantVersion);
    window.DeepChuni105.openB50Sandbox();
    const dialog = document.querySelector('#b50SandboxDialog105');
    const shown = dialog.querySelector('[data-sb-before]').textContent;
    dialog.close();
    const own = profileRating(analysisRows(queryCatalog), scope.version, scope.newVersions).value;
    const hasJpSong = rows.some(r => Number(r.id) === 3075);
    goto('records');
    return { shown: Number(shown), own, hasJpSong };
  });
  assert.equal(homeScope.hasJpSong, true, 'JP songs must be available to tools on the home page');
  assert.ok(homeScope.own > 0 && Math.abs(homeScope.shown - homeScope.own) < 0.011, `sandbox ${homeScope.shown} must match the profile's Rating ${homeScope.own}`);

  // 3. Check independent '含删除曲' checkbox (#includeDeletedToggle164) on JP -> resolves to 'jp_all'
  await page.locator('#includeDeletedToggle164').check();
  await page.waitForFunction(() => queryCatalog?.meta?.libraryRegion === 'jp_all' && !queryBusy);
  const jpAllMetrics = await page.evaluate(() => {
    const op = calculateOP(rows, true);
    const delInRows = rows.filter(r => r.deleted && Number.isFinite(r.op) && r.op > 0);
    return { opMax: op.max, opSongs: op.opSongs, delInRowsCount: delInRows.length };
  });
  assert.equal(jpAllMetrics.opSongs, 1716 + 307, 'jp_all must include all 1,716 active + 307 deleted songs in OP');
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

  // 7. Verify CN Course Random draws exact per-track levels (CLASS V Random -> 14, 14+, 15) and only CN songs!
  await page.evaluate(() => window.DeepChuni105.openCourseRandom('cn', 'cn-31'));
  await page.waitForSelector('#courseRandomDialog105[open] .course-row');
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

  // 9. Verify CN CRITICAL EX CHALLENGE Track 2 is ECHO (EXPERT) + Custom 3-Track Course layout + JP MATE Course default & JP Random Set pool
  await page.evaluate(() => { libraryRegion = 'cn'; constantVersion = 24500; });
  await page.evaluate(() => window.DeepChuni105.openCourseDialog());
  await page.waitForSelector('#courseModeDialog105[open] .course-item');
  const folded = await page.locator('#courseModeDialog105 .course-item:not([open])').evaluateAll(els => els.map(e => [e.offsetHeight, e.querySelectorAll('.course-pictures > *').length]));
  assert.ok(folded.length > 30 && folded.every(([height, songs]) => height < 100 && songs === 3), 'a folded course is one short row with its three songs: ' + JSON.stringify(folded.slice(0, 5)));
  const critExText = await page.evaluate(() => {
    document.querySelectorAll('#courseModeDialog105 .course-item').forEach(c => { c.open = true; });
    const card = [...document.querySelectorAll('#courseModeDialog105 .course-item')].find(c => /CRITICAL EX CHALLENGE/.test(c.innerText));
    return card?.innerText || '';
  });
  assert.match(critExText, /ECHO/, 'CN CRITICAL EX CHALLENGE must use ECHO as Track 2');
  assert.match(critExText, /EXPERT\s*9\+/, 'CN CRITICAL EX CHALLENGE ECHO must be EXPERT 9+');
  await page.locator('#courseModeDialog105 .dialoghead button').click();

  // The Chinese course list has 40 courses; older editions mark their WORLD'S END charts.
  await page.evaluate(() => window.DeepChuni105.openCourseDialog());
  await page.locator('#courseModeDialog105[open] .course-item').first().waitFor();
  assert.equal(await page.locator('#courseModeDialog105 .course-item').count(), 40, 'Must default to 40 CN courses when libraryRegion is cn');

  // The list is grouped by class, and one tap on an emblem leaves that class only.
  const panel = page.locator('#courseModePanel105'), groups = () => panel.locator('.course-group > span:not([role])').allInnerTexts();
  assert.deepEqual(await groups(), ['CLASS ∞', 'CLASS Ⅴ', 'CLASS Ⅳ', 'CLASS Ⅲ', 'CLASS Ⅱ', 'CLASS Ⅰ', 'EXTRA']);
  assert.equal(await panel.locator('.course-tiers [data-course-tier]').count(), 6);
  await panel.locator('[data-course-tier="Ⅳ"]').click();
  assert.deepEqual(await groups(), ['CLASS Ⅳ']);
  assert.equal(await panel.locator('.course-item').count(), 7);
  assert.match(await panel.locator('[data-course-count]').innerText(), /^共 7 个/);
  assert.equal(await panel.locator('[data-course-tier="Ⅳ"]').getAttribute('aria-pressed'), 'true');
  await panel.locator('[data-course-tier="EXTRA"]').click();
  assert.deepEqual([await groups(), await panel.locator('.course-item').count()], [['EXTRA'], 4]);
  await panel.locator('[data-course-tier="EXTRA"]').click();
  assert.equal(await panel.locator('.course-item').count(), 40, 'a second tap shows every class again');
  await page.locator('#courseModePanel105 [data-c-ver="xverse"]').click();
  const courseState = await page.evaluate(() => {
    const panel = document.querySelector('#courseModePanel105');
    panel.querySelectorAll('.course-item').forEach(c => { c.open = true; });
    return {
      hasWikiUrl: /wikiwiki\.jp/i.test(panel.innerText || ''),
      horizonText: [...panel.querySelectorAll('.course-item')].find(c => /HORIZON Set/i.test(c.innerText))?.innerText || ''
    };
  });
  assert.equal(courseState.hasWikiUrl, false, 'Must remove wikiwiki URL text');
  assert.match(courseState.horizonText, /WORLD'S END/, 'HORIZON Set must visibly badge WORLD\'S END');
  assert.match(courseState.horizonText, /狂☆4/, 'HORIZON Set must show 狂☆4 level');

  // Test Course in-pool roll button on a Random course
  const random = page.locator('#courseModePanel105 .course-item:has([data-course-roll])').first();
  await random.evaluate(c => { c.open = true; });
  await page.locator('#courseModePanel105 [data-course-roll]').first().click();
  await page.waitForFunction(() => document.querySelector('#courseModePanel105 [data-course-roll]')?.textContent.includes('换一批'));
  assert.equal(await page.locator('#courseModePanel105 select').count(), 0, 'random tracks are drawn, not picked from a list');
  // A tap anywhere on a track opens the chart; 待打 stays its own button.
  const row = page.locator('#courseModePanel105 .course-row:has(.course-row-open)').first();
  const title = await row.locator('.course-row-open').innerText();
  await row.click({ position: { x: 20, y: 20 } });
  await page.waitForSelector('#detailDialog[open]');
  assert.ok((await page.locator('#detailDialog').innerText()).includes(title));
  await page.keyboard.press('Escape');
  await row.locator('[data-c-todo]').click();
  assert.equal(await row.locator('[data-c-todo]').getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('#detailDialog[open]').count(), 0);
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

  assert.deepEqual(pageErrors, []);
  console.log('PASS regional-catalog-courses-browser: songs and removed songs per region, custom lists, course lists and random draws.');
  await ctx.close();
} finally {
  await browser.close();
  await server.close();
}
