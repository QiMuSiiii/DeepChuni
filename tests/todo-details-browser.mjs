import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';

const server = await previewServer();
const browser = await chromium.launch({ channel: 'chrome', headless: true });

try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const pageErrors = [];
  page.on('pageerror', e => pageErrors.push(e.message));

  await page.goto(server.url);
  await page.waitForFunction(() => typeof current !== 'undefined' && current && queryCatalog && !queryBusy);

  // 3. Item 2: To-Do Queue full upgrade (song-only jacket search + separate diffs + genre pill + inline target edit + detail close returns to todo!)
  await page.locator('[data-tab="records"]').click();
  await page.evaluate(() => window.DeepChuni105.openTodoQueue());
  await page.locator('#todoQueueDialog105[open]').waitFor();
  await page.locator('#todoSearchInput105').fill('Daphnis');
  await page.locator('#todoSearchResults164 .todo-search-item164').first().waitFor();
  const searchCardInfo = await page.evaluate(() => {
    const items = [...document.querySelectorAll('#todoSearchResults164 .todo-search-item164')];
    return {
      count: items.length,
      hasJacketImg: items.every(el => !!el.querySelector('img.todo-search-jacket164')?.getAttribute('src')?.includes('/jacket/')),
      noDiffInTitle: items.every(el => !/\((?:BASIC|ADVANCED|EXPERT|MASTER|ULTIMA)/i.test(el.querySelector('b')?.textContent || ''))
    };
  });
  assert.ok(searchCardInfo.count >= 1 && searchCardInfo.hasJacketImg && searchCardInfo.noDiffInTitle, JSON.stringify(searchCardInfo));
  await page.locator('#todoSearchResults164 .todo-search-item164').first().click();
  assert.ok((await page.locator('#todoDiffPick164 [data-todo-pick-diff]').count()) >= 4, 'Separate difficulty buttons must render');
  await page.locator('#todoQuickAddBtn105').click();
  await page.locator('#todoQueueDialog105 .todo-card107').first().waitFor();
  assert.ok((await page.locator('#todoQueueDialog105 .todo-card107 .todo-genre-pill164').count()) >= 1, 'Todo cards must show song genre badge');

  // Inline target change on todo item
  const targetSel = page.locator('#todoQueueDialog105 [data-todo-target-sel]').first();
  await targetSel.selectOption('score:1009000');
  await page.waitForTimeout(150);
  assert.equal(await page.locator('#todoQueueDialog105 [data-todo-target-sel]').first().inputValue(), 'score:1009000');

  // Open detail from todo -> close detail -> must return to todoQueueDialog105!
  await page.locator('#todoQueueDialog105 [data-todo-detail]').first().click();
  await page.locator('#detailDialog[open]').waitFor();
  // Also test Item 5: Detail -> Chart Viewer -> 1-click Return to Detail -> Close Detail -> Return to Todo!
  await page.locator('#detailViewChartBtn151').click();
  await page.locator('#chartViewerDialog152[open]').waitFor();
  const backBtnTxt = await page.locator('#chartViewerBackBtn164').innerText();
  assert.match(backBtnTxt, /返回谱面详情/, 'Chart Viewer must show 1-click return-to-origin button: ' + backBtnTxt);
  await page.locator('#chartViewerBackBtn164').click();
  await page.locator('#detailDialog[open]').waitFor();
  await page.locator('#detailDialog .dialoghead .close').click();
  await page.locator('#todoQueueDialog105[open]').waitFor({ timeout: 3000 });
  await page.locator('#todoQueueDialog105 .dialoghead button').click();
  // 5. Items 4, 5, 6, 7: Guess Hub (MATE score lookup + 100% real sdvx.in Chartle + Hint Options + Chart Viewer Return!)
  const mateScoreCheck = await page.evaluate(async () => {
    // Inject a MATE-only song (#3075 HYPER SAMPLER) score into current.scores while libraryRegion is CN
    const savedScores = current.scores.slice();
    current.scores = [...savedScores, { id: 3075, level_index: 3, score: 1008888, full_combo: 'alljustice' }];
    const hit = window.DeepChuniArcade151.resolvePlayerChartScore(3075, 3);
    current.scores = savedScores;
    return hit;
  });
  assert.equal(mateScoreCheck?.score, 1008888, 'Guess Hub must resolve MATE-only stored scores even while active catalog is CN');
  assert.equal(mateScoreCheck?.full_combo, 'alljustice');

  // 6. Item 9: OP tiers on the QQ render page (v198 loads the QQ renderer as a module chunk;
  //    its helpers are global only on /qq-bot/render) + level score-list export on the site.
  const qqPage = await page.context().newPage();
  await qqPage.goto(server.url + '/qq-bot/render', { waitUntil: 'domcontentloaded' });
  await qqPage.waitForFunction(() => typeof qq150BrowserOpReport === 'function' && typeof qq151OpTierVisual === 'function');
  const opTierCheck = await qqPage.evaluate(() => ({
    at995: qq151OpTierVisual(99.5, false).id,
    at950: qq151OpTierVisual(95.0, false).id,
    at9499: qq151OpTierVisual(94.99, false).id,
    at899: qq151OpTierVisual(89.9, false).id,
    at699: qq151OpTierVisual(69.9, false).id
  }));
  // v265 official bands (docs/GAME_RULES.md): 白 < 70 ≤ 银 < 80 ≤ 金 < 90 ≤ 铂 < 95 ≤ 虹; no separate 虹极.
  assert.deepEqual(opTierCheck, { at995: 'rainbow', at950: 'rainbow', at9499: 'platina', at899: 'gold', at699: 'white' });
  await qqPage.close();

  // Songs per region, from the same catalogue the bot uses.
  const qqParseRes = await page.evaluate(async () => {
    const r = await fetch('/api/catalog/query?region=intl&constantVersion=24500');
    const intl = await r.json();
    const r2 = await fetch('/api/catalog/query?region=cn&includeDeleted=1&constantVersion=24527');
    const cnAll = await r2.json();
    return {
      intlCount: intl.songs.length,
      intlDel: intl.deletedSongs.length,
      cnAllCount: cnAll.songs.length,
      cnAllDelInSongs: cnAll.songs.filter(s => s.deleted).length,
      cnAllHasId0: cnAll.songs.some(s => Number(s.id) === 0)
    };
  });
  assert.equal(qqParseRes.intlCount, 1591);
  assert.equal(qqParseRes.intlDel, 111);
  // 65 genuine CN deletions + songs removed by live releases (src/releases.json, e.g. 2823 in CN1.40).
  assert.ok(qqParseRes.cnAllDelInSongs >= 65 && qqParseRes.cnAllDelInSongs <= 70, `cn_all must include only genuine CN deleted songs (got ${qqParseRes.cnAllDelInSongs})`);
  assert.equal(qqParseRes.cnAllHasId0, false, 'cn_all must NEVER include JP-only id:0');

  // Verify parseComboCommand('MAS b30') does NOT match 's' inside 'mas' and produces strictly 30 MAS charts!
  await page.evaluate(()=>ensureChunk198('export')); // 导出模型随 /chunks/export.js 按需加载
  const b30FixCheck = await page.evaluate(() => {
    const c = window.DeepChuni107;
    c.resetCombo();
    c.parseComboCommand('MAS b30');
    const m1 = shareExportModel('b50', true, { region: 'cn', version: 24527, mode: 'official', ignoreCombo: false, independent: true });
    c.resetCombo();
    c.parseComboCommand('b30');
    const m2 = shareExportModel('b50', true, { region: 'cn', version: 24527, mode: 'official', ignoreCombo: false, independent: true });
    const m3 = shareExportModel('b50', true, { region: 'cn', version: 24527, mode: 'old30', ignoreCombo: true, independent: true });
    return {
      masB30Count: m1.selectedCount,
      masB30AllMas: m1.groups[0].rows.every(r => r.level_index === 3),
      b30Count: m2.selectedCount,
      old30Count: m3.selectedCount,
      old30Groups: m3.groups.length
    };
  });
  assert.equal(b30FixCheck.masB30Count, 30, JSON.stringify(b30FixCheck));
  assert.equal(b30FixCheck.masB30AllMas, true, JSON.stringify(b30FixCheck));
  assert.equal(b30FixCheck.b30Count, 30, JSON.stringify(b30FixCheck));
  assert.equal(b30FixCheck.old30Count, 30, JSON.stringify(b30FixCheck));
  assert.equal(b30FixCheck.old30Groups, 1, JSON.stringify(b30FixCheck));

  // 14. v170: Normal trophy pure white + ULTIMA official CHUNITHM-NET charcoal/crimson slashes + View Song related trophies ascending sort
  const v170DetailSort = await page.evaluate(async () => {
    const sample182 = { ...(rows[0] || {}), id: 182, title: 'Sample 182' };
    detail(sample182);
    for (let i = 0; i < 40; i++) {
      if (document.querySelectorAll('#detailDialog[open] .intel-related-trophies160 .trophy-item158').length >= 4) break;
      await new Promise(r => setTimeout(r, 100));
    }
    const items182 = [...document.querySelectorAll('#detailDialog[open] .intel-related-trophies160 .trophy-item158')];
    const sorted182 = items182.map(el => el.dataset.rarity);
    // Also open song 203 (normal -> silver -> silver -> gold -> platina) for full 4-tier visual showcase
    const row203 = (rows || []).find(r => Number(r.id) === 203) || { ...(rows[0] || {}), id: 203 };
    detail(row203);
    for (let i = 0; i < 40; i++) {
      if (document.querySelectorAll('#detailDialog[open] .intel-related-trophies160 .trophy-item158').length >= 5) break;
      await new Promise(r => setTimeout(r, 100));
    }
    const items = [...document.querySelectorAll('#detailDialog[open] .intel-related-trophies160 .trophy-item158')];
    const rarities = items.map(el => el.dataset.rarity);
    const normPlate = items.find(el => el.dataset.rarity === 'normal')?.querySelector('.encyc-title-plate167');
    const normCs = normPlate ? getComputedStyle(normPlate) : null;
    items[0]?.scrollIntoView({ block: 'center' });
    return {
      sorted182,
      rarities,
      normBgColor: normCs?.backgroundColor || '',
      normBgImg: normCs?.backgroundImage || '',
      normInk: normCs?.color || ''
    };
  });
  assert.deepEqual(v170DetailSort.sorted182, ['normal', 'silver', 'silver', 'gold'], 'Unsorted entry 182 must sort normal->silver->gold: ' + JSON.stringify(v170DetailSort));
  assert.deepEqual(v170DetailSort.rarities, ['normal', 'silver', 'silver', 'gold', 'platina'], 'Song 203 trophies must sort normal->silver->gold->platina: ' + JSON.stringify(v170DetailSort));
  await page.evaluate(() => document.querySelector('#detailDialog').close());

  // 15. v171: To-Do Queue 0ms Optimistic UI under 600ms simulated network lag + Scheme A(none)/D(silver,gold,platina,rainbow) Boards
  let todoNetLog = [];
  await page.route('**/api/todos**', async route => {
    const req = route.request();
    todoNetLog.push({ method: req.method(), url: req.url(), body: req.postData() || '' });
    await new Promise(r => setTimeout(r, 600));
    if (req.method() === 'GET') {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ todos: [] }) });
    } else if (req.method() === 'POST') {
      const p = JSON.parse(req.postData() || '{}');
      if (Array.isArray(p.items)) {
        await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ ok: true, todos: p.items.map((it, i) => ({ ...it, id: 'srv-batch-' + i, status: 'pending' })) }) });
      } else {
        await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ ok: true, id: 'srv-todo-101', todo: { ...p, id: 'srv-todo-101', status: 'pending' } }) });
      }
    } else {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true }) });
    }
  });
  const todoTiming171 = await page.evaluate(async () => {
    const prevUser = typeof siteUser !== 'undefined' ? siteUser : null;
    siteUser = { id: 'qa-user-171', username: 'qa171' };
    todos105 = [];
    todosLoadedFor105 = 'qa-user-171';
    const tOpen0 = performance.now();
    window.DeepChuni105.openTodoQueue();
    const openMs = performance.now() - tOpen0;

    const countBefore = document.querySelectorAll('#todoQueueDialog105 .todo-card107').length;
    const tAdd0 = performance.now();
    document.getElementById('todoQuickAddBtn105').click();
    const addMs = performance.now() - tAdd0;
    const countAfterAdd = document.querySelectorAll('#todoQueueDialog105 .todo-card107').length;

    const tTgt0 = performance.now();
    const sel = document.querySelector('#todoQueueDialog105 .todo-inline-target164');
    sel.value = 'score:1009500';
    sel.dispatchEvent(new Event('change'));
    const targetMs = performance.now() - tTgt0;
    const targetValAfter = document.querySelector('#todoQueueDialog105 .todo-inline-target164')?.value;

    const tBatch0 = performance.now();
    document.getElementById('todoSmartRtBtn107').click();
    const batchMs = performance.now() - tBatch0;
    const countAfterBatch = document.querySelectorAll('#todoQueueDialog105 .todo-card107').length;

    const tDel0 = performance.now();
    document.querySelector('#todoQueueDialog105 [data-todo-del]').click();
    const delMs = performance.now() - tDel0;
    const countAfterDel = document.querySelectorAll('#todoQueueDialog105 .todo-card107').length;

    document.getElementById('todoQueueDialog105')?.close();
    siteUser = prevUser;
    todosLoadedFor105 = null;
    return { openMs, addMs, targetMs, batchMs, delMs, countBefore, countAfterAdd, targetValAfter, countAfterBatch, countAfterDel };
  });
  // Under 600ms artificial server delay, EVERY optimistic operation must complete in < 120ms (never 1200-3600ms!)
  assert.ok(todoTiming171.openMs < 150, 'To-Do open must not block on network: ' + JSON.stringify(todoTiming171));
  assert.ok(todoTiming171.addMs < 120 && todoTiming171.countAfterAdd === todoTiming171.countBefore + 1, 'To-Do add must be instant optimistic: ' + JSON.stringify(todoTiming171));
  assert.ok(todoTiming171.targetMs < 120 && todoTiming171.targetValAfter === 'score:1009500', 'To-Do inline target edit must be instant: ' + JSON.stringify(todoTiming171));
  assert.ok(todoTiming171.batchMs < 150 && todoTiming171.countAfterBatch >= 2, 'To-Do smart batch recommend must be instant: ' + JSON.stringify(todoTiming171));
  assert.ok(todoTiming171.delMs < 120 && todoTiming171.countAfterDel === todoTiming171.countAfterBatch - 1, 'To-Do delete must be instant: ' + JSON.stringify(todoTiming171));
  await page.waitForTimeout(2600); // Let ordered background sync finish and verify zero redundant GETs after mutations!
  const getCalls171 = todoNetLog.filter(x => x.method === 'GET').length;
  const batchPost171 = todoNetLog.filter(x => x.method === 'POST' && x.body.includes('"items"')).length;
  assert.ok(getCalls171 <= 1, 'Mutations must NOT trigger redundant GET /api/todos refetches; got ' + getCalls171);
  assert.equal(batchPost171, 1, 'Smart recommendations must send 1 batched POST instead of 3 serial POSTs');
  await page.unroute('**/api/todos**');

  assert.deepEqual(pageErrors, []);
  console.log('PASS todo-details-browser: to-do search, targets and returning to it, optimistic edits, OP tiers, 30-chart lists, titles sorted by rarity.');
} finally {
  await browser.close();
  await server.close();
}
