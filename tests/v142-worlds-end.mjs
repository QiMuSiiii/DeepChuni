import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';

const readSrc = f => fs.readFile(new URL('../src/' + f, import.meta.url), 'utf8');
const [
  catalogRaw,
  fishRaw,
  coursesRaw,
  pageHtml,
  domainJs,
  scoreDomainJs,
  fishJs,
  lxnsJs,
  csvJs,
  jsonJs,
  appJs,
  featuresJs,
  refactorDomainJs,
  mergeDomainJs,
  refactorJs
] = await Promise.all([
  readSrc('catalog-24000.json'),
  readSrc('fish-chart-index.json'),
  readSrc('courses.json'),
  readSrc('page.html'),
  readSrc('domain.js'),
  readSrc('score-domain.js'),
  readSrc('fish-records77.js'),
  readSrc('lxns79-server.js'),
  readSrc('csv-import.js'),
  readSrc('json-import.js'),
  readSrc('app.js'),
  readSrc('features.js'),
  readSrc('refactor-domain.js'),
  readSrc('merge-domain.js'),
  readSrc('refactor.js')
]);

const catalog = JSON.parse(catalogRaw);
const fishIndex = JSON.parse(fishRaw);
const coursesData = JSON.parse(coursesRaw);

// ---------------------------------------------------------------------------
// 1. Diving-Fish & LXNS WE ingestion + CSV/JSON WE ingestion
// ---------------------------------------------------------------------------
{
  const fishCtx = vm.createContext({
    CATALOG: catalog,
    COURSES_DATA: coursesData,
    FISH_CHART_INDEX: fishIndex,
    catalogFor: async () => catalog,
    versionOf: () => 24000,
    AppError: class extends Error {},
    console,
    Date
  });
  vm.runInContext(domainJs + '\n' + scoreDomainJs + '\n' + fishJs, fishCtx);

  const regularSong = catalog.songs.find(s => s.id === 1016 && s.difficulties.some(d => d.difficulty === 3));
  assert.ok(regularSong, 'Parad\'ox regular song (1016) must exist in catalog');

  fishCtx.raw = {
    username: 'we_tester',
    records: {
      best: [
        { mid: 1016, title: regularSong.title, level_index: 3, score: 1009200, fc: 'aj' },
        { mid: 8281, title: "Parad'ox", level_index: 5, level: '狂★5', score: 1008500, fc: 'aj' },
        { mid: 8281, title: "Parad'ox", level_index: 5, level: '狂★5', score: 1007000, fc: 'fc' },
        { mid: 8999, title: '【改】Future WE Song', level_index: 5, level: '改★3', score: 1005200, fc: 'fc' },
        { mid: 8282, title: 'otorii INNOVATED -[i]3-', level_index: 5, level: '狂★5', score: '1,00*,***' }
      ]
    }
  };
  const fishOut = JSON.parse(JSON.stringify(await vm.runInContext('normalizeFishRecords(raw, {})', fishCtx)));
  assert.equal(fishOut.scores.length, 3, 'Fish should retain 1 regular + 2 distinct valid WE records');
  assert.equal(fishOut.meta.fishMatching.includedWE, 2);
  assert.equal(fishOut.meta.fishMatching.excludedWE, 0);
  assert.equal(fishOut.meta.fishMatching.maskedOrInvalidScore, 1);

  const paradoxWE = fishOut.scores.find(s => s.id === 8281 && s.level_index === 5);
  assert.ok(paradoxWE);
  assert.equal(paradoxWE.score, 1008500, 'Higher WE score must win deduplication');
  assert.equal(paradoxWE.full_combo, 'alljustice');
  assert.equal(paradoxWE.kanji, '狂');
  assert.equal(paradoxWE.star, 5);
  assert.equal(paradoxWE.level, '狂☆5');
  assert.equal(paradoxWE.origin_id, 1016);
  assert.equal(paradoxWE.song_name, "Parad'ox");

  const futureWE = fishOut.scores.find(s => s.id === 8999 && s.level_index === 5);
  assert.ok(futureWE, 'Uncataloged brand-new WE chart must still be retained');
  assert.equal(futureWE.song_name, 'Future WE Song');
  assert.equal(futureWE.kanji, '改');
  assert.equal(futureWE.star, 3);
  assert.equal(futureWE.level, '改☆3');
  assert.equal(futureWE.full_combo, 'fullcombo');

  // LXNS read test with mocked fetch
  const lxnsCtx = vm.createContext({
    CATALOG: catalog,
    COURSES_DATA: coursesData,
    versionOf: () => 24000,
    AppError: class extends Error {},
    AbortSignal,
    URL,
    URLSearchParams,
    Date,
    console,
    setTimeout,
    fetch: async url => {
      const p = new URL(url).pathname;
      if (p.endsWith('/scores')) {
        return {
          ok: true,
          status: 200,
          headers: new Headers(),
          json: async () => ({
            success: true,
            data: [
              { id: 1016, song_name: "Parad'ox", level: '14+', level_index: 3, score: 1009100, full_combo: 'alljustice' },
              { id: 8281, song_name: "Parad'ox", level: '0', level_index: 5, score: 1009500, full_combo: 'alljustice', play_time: '2026-11-24T10:00:00Z' },
              { id: 8998, song_name: 'Custom LXNS WE', level: '光★4', level_index: 5, score: 1010000, full_combo: null }
            ]
          })
        };
      }
      if (p.endsWith('/bests')) return { ok: true, status: 200, headers: new Headers(), json: async () => ({ success: true, data: { bests: [], new_bests: [], selections: [] } }) };
      if (p.endsWith('/recents')) return { ok: true, status: 200, headers: new Headers(), json: async () => ({ success: true, data: [] }) };
      return {
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => ({ success: true, data: { name: 'LXNS_WE', friend_code: 123456789012345, rating: 16.5 } })
      };
    }
  });
  vm.runInContext(scoreDomainJs + '\n' + lxnsJs, lxnsCtx);
  const lxnsOut = await vm.runInContext('lxns79Read({mode:"personal",token:"fixture-token"}, {})', lxnsCtx);
  assert.equal(lxnsOut.scores.length, 3);
  const lxns8281 = lxnsOut.scores.find(s => s.id === 8281 && s.level_index === 5);
  assert.equal(lxns8281.kanji, '狂');
  assert.equal(lxns8281.star, 5);
  assert.equal(lxns8281.level, '狂☆5');
  assert.equal(lxns8281.origin_id, 1016);
  assert.equal(lxns8281.play_time, '2026-11-24T10:00:00Z');
  const lxns8998 = lxnsOut.scores.find(s => s.id === 8998 && s.level_index === 5);
  assert.equal(lxns8998.kanji, '光');
  assert.equal(lxns8998.star, 4);
  assert.equal(lxns8998.level, '光☆4');
  assert.equal(lxns8998.full_combo, 'alljusticecritical', '1,010,000 WE score auto-upgrades to AJC');

  // CSV & JSON import tests
  const impCtx = vm.createContext({ console, eligible: () => true });
  // v265: imports rank FULL CHAIN tiers with FULL_CHAIN_ORDER from domain.js.
  const fullChainOrder = (await fs.readFile('src/domain.js', 'utf8')).match(/^const FULL_CHAIN_ORDER=.*$/m)[0];
  vm.runInContext(fullChainOrder + '\n' + scoreDomainJs + '\n' + csvJs + '\n' + jsonJs, impCtx);
  const csvOut = impCtx.parseScoreCSV('曲目ID,曲名,难度,等级,分数,FC/AJ\n8281,Parad\'ox,WORLD\'S END,狂☆5,1008900,AJ\n8997,Custom CSV WE,WE,招☆2,1002000,FC\n');
  assert.equal(csvOut.scores.length, 2);
  assert.equal(csvOut.scores[0].level_index, 5);
  assert.equal(csvOut.scores[0].kanji, '狂');
  assert.equal(csvOut.scores[0].star, 5);
  assert.equal(csvOut.scores[1].kanji, '招');

  const chartKeys = impCtx.jsonCatalogIndex(catalog);
  assert.equal(chartKeys.has('8281:5'), true, 'jsonCatalogIndex must include catalog WE charts');
  const jsonNative = impCtx.normalizeScoreJSON(
    impCtx.readScoreJSON(JSON.stringify({
      userMusicDetailList: [
        { musicId: 1016, level: 3, scoreMax: 1009100, isAllJustice: true },
        { musicId: 8281, level: 5, scoreMax: 1008800, isFullCombo: true },
        { musicId: 8950, level: 5, scoreMax: 1004000, isFullCombo: false },
        { musicId: 1091, level: 5, scoreMax: 1000000 }
      ]
    })),
    chartKeys
  );
  assert.equal(jsonNative.scores.length, 3, 'Native JSON retains regular + catalog WE + >=8000 WE while rejecting bogus 1091:5');
  assert.equal(jsonNative.scores.some(s => s.id === 1091 && s.level_index === 5), false);
  assert.equal(jsonNative.scores.find(s => s.id === 8281 && s.level_index === 5).score, 1008800);
  assert.equal(jsonNative.scores.find(s => s.id === 8950 && s.level_index === 5).score, 1004000);
}

// ---------------------------------------------------------------------------
// 2. OP / Rating / B50 strict isolation + UI filter / overview / folder checks
// ---------------------------------------------------------------------------
{
  // Static check on page.html diff filter chip
  assert.match(pageHtml, /class="chip diff diff-we142"[^>]*><input[^>]*data-group="diff"[^>]*value="5"><span>WORLD'S END<\/span>/, 'page.html must include WE difficulty chip');
  assert.match(pageHtml, /WORLD'S END/, 'page.html must include WORLD\'S END label');

  // Lightweight DOM stub for app.js + refactor.js
  function makeEl(id = '', init = {}) {
    const classes = new Set();
    return {
      id,
      value: init.value ?? '',
      checked: Boolean(init.checked),
      disabled: false,
      hidden: false,
      innerHTML: '',
      textContent: '',
      className: '',
      dataset: {},
      children: [],
      firstElementChild: null,
      lastElementChild: null,
      classList: {
        add: (...xs) => xs.forEach(x => classes.add(x)),
        remove: (...xs) => xs.forEach(x => classes.delete(x)),
        toggle: (x, force) => (force === undefined ? (classes.has(x) ? classes.delete(x) : classes.add(x)) : (force ? classes.add(x) : classes.delete(x))),
        contains: x => classes.has(x),
        list: () => [...classes]
      },
      insertAdjacentHTML(pos, html) { this.innerHTML += html; },
      querySelector: () => null,
      querySelectorAll: () => [],
      scrollIntoView: () => {},
      close: () => {}
    };
  }

  const els = {
    '#achievementConsole': makeEl('achievementConsole'),
    '#overview': makeEl('overview'),
    '#progress': makeEl('progress'),
    '#scopeNote': makeEl('scopeNote'),
    '#stats': makeEl('stats'),
    '#filterSummary': makeEl('filterSummary'),
    '#categoryCards': makeEl('categoryCards'),
    '#categoryBy': makeEl('categoryBy', { value: 'diff' }),
    '#categorySortDirection': makeEl('categorySortDirection'),
    '#groupPrev': makeEl('groupPrev'),
    '#groupNext': makeEl('groupNext'),
    '#rankFilter': makeEl('rankFilter', { value: '0' }),
    '#comboFilter': makeEl('comboFilter', { value: '' }),
    '#searchInput': makeEl('searchInput', { value: '' }),
    '#minScore': makeEl('minScore', { value: '' }),
    '#maxScore': makeEl('maxScore', { value: '' }),
    '#minOp': makeEl('minOp', { value: '' }),
    '#maxOp': makeEl('maxOp', { value: '' }),
    '#minConstant': makeEl('minConstant', { value: '' }),
    '#maxConstant': makeEl('maxConstant', { value: '' })
  };

  let checkedDiffs = ['3', '4'];
  const doc = {
    querySelector: sel => {
      if (sel === '[name="playStatus"]:checked') return { value: 'all' };
      return els[sel] || null;
    },
    querySelectorAll: sel => {
      if (sel === '[data-group="diff"]:checked') return checkedDiffs.map(v => ({ value: v }));
      return [];
    },
    addEventListener: () => {}
  };

  const uiCtx = vm.createContext({
    console,
    Date,
    Math,
    localStorage: { getItem: () => null, setItem: () => {} },
    setTimeout,
    clearTimeout,
    document: doc,
    window: { addEventListener: () => {} },
    nextOPGapMarkup: () => '<span class="op-next-goal">next</span>',
    effectiveScores: (s) => s ?? uiCtx.current?.scores ?? []
  });

  vm.runInContext(
    domainJs + '\n' +
    scoreDomainJs + '\n' +
    appJs.slice(0, appJs.indexOf("$('#bindBtn').onclick=")) + '\n' +
    featuresJs + '\n' +
    refactorDomainJs + '\n' +
    mergeDomainJs + '\n' +
    refactorJs.replace('\ninit();', ''),
    uiCtx
  );

  // Use a realistic slice of catalog-24000 (first 60 regular songs + all 52 WE songs)
  const regularSongs = catalog.songs.filter(s => s.id < 8000).slice(0, 60);
  const paradoxRegular = catalog.songs.find(s => s.id === 1016);
  const weSongs = catalog.songs.filter(s => s.id >= 8000);
  const subsetCatalog = {
    ...catalog,
    songs: [...regularSongs, ...(regularSongs.some(s => s.id === 1016) ? [] : [paradoxRegular]), ...weSongs]
  };
  const runUI = code => vm.runInContext(code, uiCtx);
  uiCtx.subsetCatalog = subsetCatalog;
  runUI('catalog = subsetCatalog; baseCatalog = subsetCatalog; makeCharts();');

  assert.equal(runUI('DIFF[5]'), "WORLD'S END");
  // v238 made default filters empty; WE only joins a list when the difficulty filter names '5' (structural()).
  assert.deepEqual(Array.from(runUI('defaultCategory().diff')), [], 'Default difficulty filter is empty and so excludes WE');

  const regularScores = regularSongs.slice(0, 40).map((s, i) => ({
    id: s.id,
    level_index: 3,
    score: 1007500 + (i % 20) * 100,
    full_combo: i % 3 === 0 ? 'alljustice' : 'fullcombo'
  }));
  const weScores = [
    { id: 8281, level_index: 5, song_name: "Parad'ox", level: '狂☆5', kanji: '狂', star: 5, score: 1010000, full_combo: 'alljusticecritical' },
    { id: 8227, level_index: 5, song_name: 'Trackless wilderness', level: '狂☆4', kanji: '狂', star: 4, score: 1008500, full_combo: 'alljustice' },
    { id: 8999, level_index: 5, song_name: 'Brand New WE', level: '改☆3', kanji: '改', star: 3, score: 1004000, full_combo: 'fullcombo' }
  ];

  // Compare OP / Rating / B50 WITHOUT WE vs WITH WE (must be bit-for-bit identical!)
  uiCtx._regScores = regularScores;
  uiCtx._allScores = [...regularScores, ...weScores];
  const rowsNoWE = runUI('rowsForCharts(charts, _regScores, {}, 24500)');
  const rowsWithWE = runUI('rowsForCharts(charts, _allScores, {}, 24500)');

  const opBefore = uiCtx.calculateOP(rowsNoWE, true);
  const opAfter = uiCtx.calculateOP(rowsWithWE, true);
  assert.equal(opAfter.op, opBefore.op, 'WE scores must NEVER alter player OP numerator');
  assert.equal(opAfter.max, opBefore.max, 'WE charts must NEVER alter player OP denominator');
  assert.equal(opAfter.opSongs, opBefore.opSongs);

  const totalOpBefore = uiCtx.calculateOP(rowsNoWE, false);
  const totalOpAfter = uiCtx.calculateOP(rowsWithWE, false);
  assert.equal(totalOpAfter.op, totalOpBefore.op, 'WE scores must NEVER alter total OP');
  assert.equal(totalOpAfter.max, totalOpBefore.max);

  const ratingBefore = uiCtx.profileRating(rowsNoWE, 24500, [24000, 24500]);
  const ratingAfter = uiCtx.profileRating(rowsWithWE, 24500, [24000, 24500]);
  assert.equal(ratingAfter.value, ratingBefore.value, 'WE scores must NEVER alter Rating');
  assert.equal(ratingAfter.totalUnits, ratingBefore.totalUnits);

  const b50After = uiCtx.bestSelection(rowsWithWE, null, 24500, [24000, 24500]);
  assert.equal([...b50After.bests, ...b50After.new_bests, ...b50After.selections].some(r => r.level_index === 5), false, 'WE must NEVER enter B30/N20/Selection');

  // Inspect built WE rows
  const paradoxWERow = rowsWithWE.find(r => r.id === 8281 && r.level_index === 5);
  assert.ok(paradoxWERow);
  assert.equal(paradoxWERow.isWE, true);
  assert.equal(paradoxWERow.constant, null);
  assert.equal(paradoxWERow.maxOp, null);
  assert.equal(paradoxWERow.op, null);
  assert.equal(paradoxWERow.rating, null);
  assert.equal(paradoxWERow.jacket, 1016, 'WE row should resolve origin_id jacket');
  assert.equal(paradoxWERow.level, '狂☆5');
  assert.equal(uiCtx.isPlayerOPChart(paradoxWERow), false);

  const brandNewWERow = rowsWithWE.find(r => r.id === 8999 && r.level_index === 5);
  assert.ok(brandNewWERow, 'Uncataloged played WE score must be materialized as a full WE row');
  assert.equal(brandNewWERow.title, 'Brand New WE');
  assert.equal(brandNewWERow.level, '改☆3');
  assert.equal(brandNewWERow.played, true);
  assert.equal(brandNewWERow.score, 1004000);

  // Check scorecardMarkup for WE
  const weCardHtml = uiCtx.scorecardMarkup(paradoxWERow, 0);
  assert.match(weCardHtml, /is-we-card142/);
  assert.match(weCardHtml, /WORLD'S END/);
  assert.match(weCardHtml, /狂☆5/);
  assert.match(weCardHtml, /不计 OP/);
  assert.ok(!weCardHtml.includes('chart-constant'), 'WE scorecard must not show empty constant placeholder');

  // Early historical constant version (e.g. 15500) must NOT inject unplayed baseCatalog WE charts
  const rowsEarlyHist = runUI('rowsForCharts(charts, _regScores, {}, 15500)');
  assert.equal(rowsEarlyHist.some(r => r.level_index === 5), false, 'Early historical catalog must not inject unplayed WE charts');

  // Wire UI state for structural / renderFilteredProgress / renderGroups
  uiCtx._rowsWithWE = rowsWithWE;
  runUI('current = { key: "we-test", player: { name: "WE Player", rating: 16.5 }, scores: _allScores, preferences: {} }; rows = _rowsWithWE;');

  // Default ['3','4'] -> structural() excludes WE
  checkedDiffs = ['3', '4'];
  assert.equal(uiCtx.structural().some(r => r.level_index === 5), false, 'Default diff filter must exclude WE');

  // Empty [] ("全部难度") -> structural() excludes WE
  checkedDiffs = [];
  assert.equal(uiCtx.structural().some(r => r.level_index === 5), false, 'All-regular-difficulty filter must exclude WE');

  // Only WE ['5'] -> structural() returns ONLY WE, overview hides OP bar & renders WE rails
  checkedDiffs = ['5'];
  const weStruct = uiCtx.structural();
  assert.ok(weStruct.length >= 53, 'WE-only structural() must include catalog WE + uncataloged played WE');
  assert.equal(weStruct.every(r => r.level_index === 5), true);

  uiCtx.renderFilteredProgress();
  assert.equal(els['#achievementConsole'].classList.contains('is-we-no-op142'), true, '#achievementConsole must have is-we-no-op142 in WE-only scope');
  assert.equal(els['#overview'].innerHTML.includes('op-main-track'), false, 'WE-only overview must NOT render .op-main-track');
  assert.equal(els['#overview'].innerHTML.includes('op-next-goal'), false, 'WE-only overview must NOT render .op-next-goal');
  assert.equal(els['#overview'].innerHTML.includes('op-scope-comparison'), false, 'WE-only overview must NOT render OP scope comparison');
  assert.match(els['#overview'].innerHTML, /WORLD'S END/);
  assert.match(els['#overview'].innerHTML, /不计入 OP \/ Rating/);
  assert.match(els['#progress'].innerHTML, /data-gauge="combo"/, 'WE-only view must keep FC/AJ/AJC rail');
  assert.match(els['#progress'].innerHTML, /data-gauge="rank"/, 'WE-only view must keep rank distribution rail');

  // Category folders with dimension='diff' and ['3', '5'] checked
  checkedDiffs = ['3', '5'];
  uiCtx.renderFilteredProgress();
  assert.equal(els['#achievementConsole'].classList.contains('is-we-no-op142'), false, 'Mixed regular+WE scope keeps normal OP console');
  assert.equal(els['#overview'].innerHTML.includes('op-main-track'), true);

  els['#categoryBy'].value = 'diff';
  uiCtx.renderGroups();
  const folderHtml = els['#categoryCards'].innerHTML;
  const articles = folderHtml.match(/<article class="composite-folder[\s\S]*?<\/article>/g) || [];
  assert.equal(articles.length, 2, 'Should render MASTER and WORLD\'S END folders');
  const weFolder = articles.find(a => a.includes('is-we-no-op142'));
  const masFolder = articles.find(a => !a.includes('is-we-no-op142'));
  assert.ok(weFolder, 'WORLD\'S END folder must have is-we-no-op142 class');
  assert.ok(masFolder, 'MASTER folder must remain a regular OP folder');
  assert.match(weFolder, /WORLD'S END[\s\S]*不计入 OP/);
  assert.equal(weFolder.includes('op-pct-tone128'), false, 'WORLD\'S END folder must NOT display OP%');
  assert.equal(/<div class="folder-op[\s\S]*?<\/div>\s*<div class="gem-bar/.test(weFolder), false, 'WORLD\'S END folder must NOT render OP main gem-bar');
  assert.match(weFolder, /data-gauge="combo"/, 'WORLD\'S END folder must still show FC/AJ/AJC progress');
  assert.match(weFolder, /data-gauge="rank"/, 'WORLD\'S END folder must still show rank progress');
  assert.match(masFolder, /op-pct-tone128/, 'MASTER folder must still display OP%');
}

// ---------------------------------------------------------------------------
// 3. Course Mode WE matching, multi-WE kanji disambiguation & evaluation
// ---------------------------------------------------------------------------
{
  const courseCtx = vm.createContext({ console, Math, Number, String, Boolean, Array, Object, Map, Set, Date });
  vm.runInContext(domainJs + '\n' + scoreDomainJs + '\n' + mergeDomainJs, courseCtx);

  const cnCourses = coursesData.versions.cn.courses;
  const innovation = cnCourses.find(c => c.id === 'cn-32'); // CLASS ∞ INNOVATION Set (3 WE tracks)
  assert.ok(innovation && innovation.tracks.every(t => t.difficulty === 5));

  const playerRows = [
    // Exact ID match
    { id: 8227, level_index: 5, title: 'Trackless wilderness', level: '狂☆4', kanji: '狂', star: 4, played: true, score: 1007800, full_combo: 'fullcombo' },
    // Unplayed catalog stub for 8281 + played Fish/alt-ID WE score with same title+kanji!
    { id: 8281, level_index: 5, title: "Parad'ox", level: '狂☆5', kanji: '狂', star: 5, played: false, score: null, full_combo: null },
    { id: 98281, level_index: 5, title: "【狂】Parad'ox", level: '狂☆5', kanji: '狂', star: 5, played: true, score: 1009100, full_combo: 'alljustice' },
    // Exact ID match for 8282
    { id: 8282, level_index: 5, title: 'otorii INNOVATED -[i]3-', level: '狂☆5', kanji: '狂', star: 5, played: true, score: 1008200, full_combo: 'alljustice' },
    // Multi-WE same-title disambiguation test
    { id: 8501, level_index: 5, title: 'Dual WE Song', level: '改☆3', kanji: '改', star: 3, played: true, score: 990000, full_combo: null },
    { id: 8502, level_index: 5, title: 'Dual WE Song', level: '狂☆4', kanji: '狂', star: 4, played: true, score: 1008500, full_combo: 'alljustice' },
    // JP HORIZON Set tracks without track.id
    { id: 8901, level_index: 5, title: 'Hainuwele', level: '狂☆4', kanji: '狂', star: 4, played: true, score: 1006500, full_combo: 'fullcombo' },
    { id: 8902, level_index: 5, title: '並行天涯', level: '狂☆5', kanji: '狂', star: 5, played: true, score: 1009500, full_combo: 'alljustice' }
  ];
  const rowMap = new Map(playerRows.map(r => [r.id + ':' + r.level_index, r]));

  const evInnov = courseCtx.courseResults(innovation, rowMap, null, playerRows);
  assert.equal(evInnov.missingData, false, 'All 3 INNOVATION Set WE tracks must resolve cleanly');
  assert.equal(evInnov.allPlayed, true);
  assert.equal(evInnov.allSSS, true);
  assert.equal(evInnov.allFC, true);
  assert.equal(evInnov.allAJ, false);
  assert.deepEqual(Array.from(evInnov.resolved, x => x.score), [1007800, 1009100, 1008200], 'Played alt-ID WE score must override unplayed stub');
  assert.equal(evInnov.minScore, 1007800);
  assert.equal(evInnov.avgScore, Math.round((1007800 + 1009100 + 1008200) / 3));

  const mateCourses = coursesData.versions.mate.courses;
  const horizon = mateCourses.find(c => c.id === 'mate-21');
  const evHorizon = courseCtx.courseResults(horizon, rowMap, null, playerRows);
  assert.equal(evHorizon.allPlayed, true, 'JP HORIZON Set must match id-less Hainuwele & 並行天涯 by title+kanji');
  assert.deepEqual(Array.from(evHorizon.resolved, x => x.score), [1006500, 1009100, 1009500]);
  assert.equal(evHorizon.weakestIndex, 0, 'Hainuwele (1,006,500 < SSS) must be identified as weakest track');

  // Kanji disambiguation on same-title WE tracks
  const dualCourse = {
    id: 'dual-we',
    name: 'Dual WE Disambiguation',
    hasWE: true,
    tracks: [
      { title: 'Dual WE Song', level: '狂☆4', difficulty: 5 },
      { title: 'Dual WE Song', level: '改☆3', difficulty: 5 },
      { title: 'Dual WE Song', level: '嘘☆3', difficulty: 5 }
    ]
  };
  const evDual = courseCtx.courseResults(dualCourse, rowMap, null, playerRows);
  assert.equal(evDual.resolved[0].row?.id, 8502, '狂☆4 must match 8502');
  assert.equal(evDual.resolved[0].score, 1008500);
  assert.equal(evDual.resolved[1].row?.id, 8501, '改☆3 must match 8501');
  assert.equal(evDual.resolved[1].score, 990000);
  assert.equal(evDual.resolved[2].row, null, 'Conflicting kanji 嘘☆3 must NOT falsely match 改 or 狂');
  assert.equal(evDual.resolved[2].score, null);
}

// ---------------------------------------------------------------------------
// 4. features105.js Course Mode WE rendering (real score, rank/lamp icons, jacket, unplayed fallback)
// ---------------------------------------------------------------------------
{
  const features105Js = await readSrc('features105.js');
  const gridEl = { innerHTML: '', querySelectorAll: () => [] };
  const masteryEl = { hidden: true, innerHTML: '', querySelectorAll: () => [] };
  const panelEl = {
    id: 'versionCourseHost120',
    isConnected: true,
    hidden: false,
    dataset: { showMastery: '0' },
    innerHTML: '',
    querySelector: sel => {
      if (sel === '[data-course-grid]') return gridEl;
      if (sel === '[data-course-mastery]') return masteryEl;
      if (sel === '[data-course-toolbar]') return {};
      return null;
    },
    querySelectorAll: () => []
  };
  const f105Ctx = vm.createContext({
    console, Date, Math, Set, Map, Array, Object, Number, String, Boolean, JSON,
    localStorage: { getItem: () => null, setItem: () => {} },
    setTimeout, clearTimeout,
    document: {
      querySelector: sel => (sel === '#versionCourseHost120' ? panelEl : null),
      querySelectorAll: () => [],
      addEventListener: () => {}
    },
    window: {},
    libraryRegion: 'cn',
    constantVersion: 24500,
    siteUser: null,
    cloudSources: [],
    queryCatalogCache: new Map(),
    queryCatalog: null,
    baseCatalog: catalog,
    current: {
      key: 'we-course-ui',
      player: { name: 'WE Course Player' },
      scores: [
        { id: 8227, level_index: 5, song_name: 'Trackless wilderness', level: '狂☆4', kanji: '狂', star: 4, score: 1007800, full_combo: 'fullcombo' },
        { id: 8281, level_index: 5, song_name: "Parad'ox", level: '狂☆5', kanji: '狂', star: 5, score: 1009200, full_combo: 'alljustice' }
        // Leave 8282 unplayed to verify friendly unplayed WE fallback!
      ]
    },
    effectiveScores: () => f105Ctx.current.scores,
    api: async path => {
      if (path.startsWith('/api/courses')) return coursesData;
      return {};
    },
    analysisRows: () => [
      { id: 1016, level_index: 3, title: "Parad'ox", level: '14+', constant: 14.9, played: true, score: 1008000 },
      { id: 8227, level_index: 5, title: 'Trackless wilderness', level: '狂☆4', kanji: '狂', star: 4, jacket: 835, origin_id: 835, played: true, score: 1007800, full_combo: 'fullcombo', constant: null, maxOp: null, op: null, rating: null, isWE: true },
      { id: 8281, level_index: 5, title: "Parad'ox", level: '狂☆5', kanji: '狂', star: 5, jacket: 1016, origin_id: 1016, played: true, score: 1009200, full_combo: 'alljustice', constant: null, maxOp: null, op: null, rating: null, isWE: true },
      { id: 8282, level_index: 5, title: 'otorii INNOVATED -[i]3-', level: '狂☆5', kanji: '狂', star: 5, jacket: 559, origin_id: 559, played: false, score: null, full_combo: null, constant: null, maxOp: null, op: null, rating: null, isWE: true }
    ]
  });
  vm.runInContext(
    domainJs + '\n' +
    scoreDomainJs + '\n' +
    appJs.slice(0, appJs.indexOf("$('#bindBtn').onclick=")) + '\n' +
    mergeDomainJs + '\n' +
    features105Js,
    f105Ctx
  );
  await f105Ctx.window.DeepChuni105.renderCourseSection(panelEl, { showMastery: false });
  assert.ok(f105Ctx.window.__coursesWeById142 instanceof f105Ctx.Map && f105Ctx.window.__coursesWeById142.get(8281)?.title === "Parad'ox", 'Course WE index populated');
  const html = gridEl.innerHTML;
  const innovCard = (html.match(/<article class="course-card105[\s\S]*?<\/article>/g) || []).find(c => c.includes('INNOVATION Set'));
  assert.ok(innovCard, 'CN INNOVATION Set card must render');
  assert.match(innovCard, /1,009,200/, 'Matched Parad\'ox WE score must render');
  assert.match(innovCard, /1,007,800/, 'Matched Trackless wilderness WE score must render');
  assert.match(innovCard, /music_rank_sssp/, 'Matched 1,009,200 WE score must render SSS+ official rank icon');
  assert.match(innovCard, /music_icon_alljustice/, 'Matched AJ WE score must render AJ official lamp icon');
  assert.match(innovCard, /\/jacket\/1016/, 'Matched Parad\'ox WE track must display origin jacket');
  assert.match(innovCard, /未游玩 \/ 暂无 WE 成绩/, 'Unplayed WE track 8282 must show friendly unplayed WE text');
  assert.match(innovCard, /均分 1,008,500/, 'Course average must include matched WE scores');
}

console.log('PASS v142-worlds-end: Fish/LXNS/CSV/JSON WE ingestion, strict OP/Rating/B50 exclusion, WE diff filter & no-OP-bar overview/category folder, and Course Mode WE matching + UI rendering.');
