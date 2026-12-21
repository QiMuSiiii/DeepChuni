import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { previewServer } from './preview-server.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const server = await previewServer();
const browser = await chromium.launch({ channel: 'chrome', headless: true });

try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const pageErrors = [];
  page.on('pageerror', e => pageErrors.push(e.message));

  await page.goto(server.url);
  await page.waitForFunction(() => typeof current !== 'undefined' && !!current?.demoScope && !queryBusy);

  // 1. Open Toolbox via #openToolboxBtn: 29 tools on production (分表与导图 5 项：定数表与分数表合并为「导出定数表」；annual-report is dev-site only).
  await page.locator('#openToolboxBtn').click();
  await page.locator('#toolboxDialog[open] .toolbox-grid').waitFor();

  const initial = await page.evaluate(() => {
    const d = document.getElementById('toolboxDialog');
    const sections = [...d.querySelectorAll('.toolbox-section-head')].map(el => ({
      id: el.dataset.toolboxSection,
      title: el.textContent.trim()
    }));
    const items = [...d.querySelectorAll('.toolbox-item')].map(el => ({
      id: el.dataset.toolboxId,
      cat: el.dataset.toolboxCat,
      title: el.querySelector('strong')?.textContent.trim() || '',
      pin: el.querySelector('.toolbox-pin-badge')?.textContent.trim() || '',
      nav: Boolean(el.querySelector('.toolbox-nav-hint')),
      hasIcon: Boolean(el.querySelector('.toolbox-item-ico svg')),
      hasDescNode: Boolean(el.querySelector('.toolbox-item-desc')),
      hasTooltip: Boolean(el.getAttribute('title'))
    }));
    const optgroups = [...d.querySelectorAll('.toolbox-slot-select[data-slot-index="0"] optgroup')].map(g => g.label);
    return {
      sections,
      items,
      optgroups,
      activeInCustom: Boolean(document.activeElement?.closest('.toolbox-custom-panel')),
      activeOnClose: Boolean(document.activeElement?.closest('.dialoghead'))
    };
  });

  assert.equal(initial.items.length, 29, `Expected 29 tools, got ${initial.items.length}`);
  assert.equal(initial.items.some(i => i.id === 'annual-report'), false, 'Annual report must be hidden on production');
  assert.deepEqual(
    initial.sections.map(s => s.title),
    ['推分与规划', '抽曲与谱面', '分表与导图', '资料与装扮', '查分与社区']
  );
  for (const catId of ['push', 'practice', 'export', 'archive', 'social']) {
    const count = initial.items.filter(i => i.cat === catId).length;
    assert.equal(count, catId === 'export' ? 5 : 6, `Unexpected tool count for ${catId}: ${count}`);
  }
  assert.ok(initial.items.some(i => i.id === 'b50-export' && i.cat === 'export'), '导出分表 should be in 分表与导图');
  assert.deepEqual(
    initial.items.filter(i => i.cat === 'export' && i.id !== 'tierlist').map(i => [i.id, i.title]),
    [['mixed-b50', '自定义分表'], ['b50-export', '导出成绩分表'], ['scores', '导出定数表'], ['op-report', '导出 OP 图']],
    '分表与导图 lists one entry per image type with unified names'
  );
  assert.ok(!initial.items.some(i => i.id === 'const-table'), 'the separate const-table tool is merged into scores');
  assert.ok(initial.items.some(i => i.id === 'penguinDressup' && i.cat === 'archive'), '企鹅装扮 should be grouped in 资料与装扮');
  assert.ok(initial.items.every(i => i.hasIcon), 'Every tool card should render an SVG icon');
  assert.ok(initial.items.every(i => !i.hasDescNode), 'Tool cards must stay single-line title-only without cluttering subtitle text');
  assert.ok(initial.items.every(i => i.hasTooltip), 'Tool cards retain description as native hover title attribute');
  assert.equal(initial.items.find(i => i.id === 'rating')?.pin, '快捷 1');
  assert.equal(initial.items.find(i => i.id === 'op')?.pin, '快捷 2');
  assert.equal(initial.items.find(i => i.id === 'op')?.title, '补 OP');
  assert.equal(initial.items.find(i => i.id === 'growth')?.title, '成长记录');
  assert.equal(initial.items.find(i => i.id === 'tierlist')?.title, '夯？人上人？拉完了……');
  assert.equal(initial.items.find(i => i.id === 'random')?.pin, '快捷 3');
  assert.equal(initial.items.find(i => i.id === 'mixed-b50')?.nav, true);
  assert.deepEqual(initial.optgroups, ['推分与规划', '抽曲与谱面', '分表与导图', '资料与装扮', '查分与社区']);
  assert.equal(initial.activeInCustom, false);
  assert.equal(initial.activeOnClose, false, 'Opening Toolbox must not leave focus on the close button');

  // 2. Category filtering + Esc peels category filter back to 全部 before closing dialog
  await page.locator('#toolboxDialog .toolbox-cat-pill[data-toolbox-cat="export"]').click();
  assert.equal(await page.locator('#toolboxDialog .toolbox-item').count(), 5);
  assert.equal(await page.locator('#toolboxDialog .toolbox-section-head').count(), 0);
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => document.getElementById('toolboxDialog')?.open), true, 'First Esc must peel category filter');
  assert.equal(await page.locator('#toolboxDialog .toolbox-item').count(), 29);

  // 3. `/` focuses search input, keyword/alias search works, empty state resets, and Esc peels search query
  await page.keyboard.press('/');
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'toolboxSearchInput');
  await page.locator('#toolboxSearchInput').fill('大肥鹅');
  assert.deepEqual(
    await page.locator('#toolboxDialog .toolbox-item').evaluateAll(els => els.map(e => e.dataset.toolboxId)),
    ['qq-bot']
  );
  await page.locator('#toolboxSearchInput').fill('nonexistent_keyword_xyz');
  await page.locator('#toolboxDialog .toolbox-empty').waitFor();
  await page.locator('#toolboxResetFilter').click();
  assert.equal(await page.locator('#toolboxDialog .toolbox-item').count(), 29);

  await page.locator('#toolboxSearchInput').fill('tier');
  assert.equal(await page.locator('#toolboxDialog .toolbox-item').count(), 1);
  await page.locator('#toolboxSearchInput').fill('梯度表');
  assert.deepEqual(
    await page.locator('#toolboxDialog .toolbox-item').evaluateAll(els => els.map(e => e.dataset.toolboxId)),
    ['tierlist']
  );
  await page.locator('#toolboxSearchInput').fill('补OP');
  assert.deepEqual(
    await page.locator('#toolboxDialog .toolbox-item').evaluateAll(els => els.map(e => e.dataset.toolboxId)),
    ['op']
  );
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => document.getElementById('toolboxDialog')?.open), true, 'Esc with active search must clear search first');
  assert.equal(await page.locator('#toolboxDialog .toolbox-item').count(), 29);

  assert.equal(await page.locator('.toolbox-slot-select option[value="annual-report"]').count(), 0);
  await page.locator('#toolboxSearchInput').fill('年报');
  await page.locator('#toolboxDialog .toolbox-empty').waitFor();
  await page.evaluate(() => { document.documentElement.dataset.deepchuniDev = '1'; });
  await page.locator('#toolboxSearchInput').fill('年度报告');
  await page.locator('#toolboxSearchInput').fill('年报');
  assert.deepEqual(await page.locator('#toolboxDialog .toolbox-item').evaluateAll(els => els.map(e => e.dataset.toolboxId)), ['annual-report']);
  await page.locator('#toolboxDialog [data-toolbox-id="annual-report"]').click();
  await page.locator('#annualReportDialog[open]').waitFor();
  assert.equal(await page.evaluate(() => DialogStack.top().id), 'annualReportDialog');
  assert.equal(await page.locator('#toolboxDialog').evaluate(d => d.open), true);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.getElementById('annualReportDialog').open);
  assert.equal(await page.evaluate(() => DialogStack.top().id), 'toolboxDialog');
  assert.equal(await page.locator('#toolboxSearchInput').inputValue(), '年报');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.getElementById('toolboxSearchInput')?.value === '' && document.querySelectorAll('#toolboxDialog .toolbox-item').length === 30);
  assert.equal(await page.evaluate(() => DialogStack.top().id), 'toolboxDialog');

  await page.evaluate(() => { delete document.documentElement.dataset.deepchuniDev; });
  await page.locator('#toolboxSearchInput').fill('年报');
  await page.locator('#toolboxDialog .toolbox-empty').waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#toolboxDialog .toolbox-item').count(), 29);

  // 3b. Verify corresponding tool dialog titles: 补 OP -> 补 OP, 成长记录 -> 成长记录, 夯？人上人？拉完了…… -> keeps 梯度表 inside tool
  await page.locator('#toolboxDialog [data-toolbox-id="op"]').click();
  await page.locator('#recommendDialog[open]').waitFor();
  assert.equal((await page.locator('#recommendDialog .dialoghead h2').textContent())?.trim(), '补 OP');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.getElementById('recommendDialog')?.open);

  await page.locator('#toolboxDialog [data-toolbox-id="growth"]').click();
  await page.locator('#growth79Dialog[open]').waitFor();
  assert.equal((await page.locator('#growth79Dialog .dialoghead h2').textContent())?.trim(), '成长记录');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.getElementById('growth79Dialog')?.open);

  await page.locator('#toolboxDialog [data-toolbox-id="tierlist"]').click();
  await page.locator('#arcadeHubDialog151[open]').waitFor();
  assert.equal((await page.locator('#arcadeHubDialog151 [data-arcade-tab="tierlist"]').textContent())?.trim(), '梯度表');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.getElementById('arcadeHubDialog151')?.open);

  // 4. Live pending To-Do count updates automatically when returning from stacked #todoQueueDialog105
  assert.equal(await page.locator('#toolboxDialog [data-toolbox-todo-count]').count(), 0);
  await page.locator('#toolboxDialog [data-toolbox-id="todo"]').click();
  await page.locator('#todoQueueDialog105[open]').waitFor();
  await page.evaluate(() => {
    window.DeepChuni105.addTodo(rows[0]);
  });
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.getElementById('todoQueueDialog105')?.open);
  assert.equal(await page.evaluate(() => document.getElementById('toolboxDialog')?.open), true);
  assert.equal(await page.locator('#toolboxDialog [data-toolbox-todo-count]').textContent(), '1 待打');

  // 5. Responsive geometry across all 6 mandatory viewports (3 cols >= 860px, 2 cols < 860px, 0 overflow)
  for (const [w, h, expectedCols] of [
    [1440, 900, 3],
    [1024, 768, 3],
    [768, 1024, 2],
    [812, 375, 2],
    [375, 812, 2],
    [320, 568, 2]
  ]) {
    await page.setViewportSize({ width: w, height: h });
    const g = await page.evaluate(() => {
      const d = document.getElementById('toolboxDialog');
      const grid = d.querySelector('.toolbox-grid');
      const cols = getComputedStyle(grid).gridTemplateColumns.trim().split(/\s+/).filter(Boolean).length;
      return {
        pageOverflow: document.documentElement.scrollWidth - innerWidth,
        dlgOverflow: d.scrollWidth - d.clientWidth,
        cols
      };
    });
    assert.equal(g.pageOverflow, 0, `Page horizontal overflow at ${w}x${h}: ${g.pageOverflow}`);
    assert.equal(g.dlgOverflow, 0, `Toolbox dialog horizontal overflow at ${w}x${h}: ${g.dlgOverflow}`);
    assert.equal(g.cols, expectedCols, `Expected ${expectedCols} columns at ${w}x${h}, got ${g.cols}`);
  }

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.getElementById('toolboxDialog')?.open);

  // 6. Records page 工具箱 dropdown includes 全部工具… and opens #toolboxDialog cleanly
  await page.locator('.tab[data-tab="records"]').click();
  await page.locator('#evolutionRecordTools .insight-tool-menu > summary').click();
  await page.locator('#evolutionRecordTools .insight-all-tools-btn').waitFor({ state: 'visible' });
  await page.locator('#evolutionRecordTools .insight-all-tools-btn').click();
  await page.locator('#toolboxDialog[open]').waitFor();
  assert.equal(await page.locator('#evolutionRecordTools .insight-tool-menu').evaluate(e => e.open), false);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.getElementById('toolboxDialog')?.open);

  // 7. Newly registered user with unbound datasource (current.empty) can open Toolbox via #emptyToolbox
  await page.locator('.tab[data-tab="profile"]').click();
  await page.locator('#siteAccountBtn').click();
  await page.locator('#switchAuth').click();
  await page.locator('#siteUsername').fill('toolbox_empty_user');
  await page.locator('#sitePassword').fill('toolbox-empty-pass-99');
  await page.locator('#authSubmit').click();
  await page.locator('#emptyToolbox').waitFor({ state: 'visible' });
  await page.locator('#emptyToolbox').click();
  await page.locator('#toolboxDialog[open] .toolbox-grid').waitFor();
  assert.equal(await page.locator('#toolboxDialog .toolbox-item').count(), 29);

  assert.deepEqual(pageErrors, [], `Unexpected page errors: ${pageErrors.join('; ')}`);
  await ctx.close();
  console.log('PASS tests/toolbox-ux.mjs');
} finally {
  await browser.close();
  await server.close();
}
