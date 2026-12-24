// v264: sub-dialogs stack on top of their parent (closing returns one level), Esc peels inner layers first,
// difficulty filter is multi-select, and the to-do dialog stays overflow-free from 320px phones to landscape.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';

const server = await previewServer();
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const openIds = page => page.evaluate(() => [...document.querySelectorAll('dialog[open]')].map(d => d.id));

try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  const page = await ctx.newPage();
  const pageErrors = [];
  page.on('pageerror', e => pageErrors.push(e.message));
  await page.goto(server.url);
  await page.waitForFunction(() => typeof current !== 'undefined' && current && queryCatalog && !queryBusy && window.DeepChuni105);

  // Seed guest to-dos across EXP / MAS (and ULT when the demo has one).
  const seeded = await page.evaluate(() => {
    const pick = di => rows.filter(r => Number(r.level_index) === di && Number.isFinite(r.constant)).slice(0, 2);
    const list = [...pick(2), ...pick(3), ...pick(4)];
    window.DeepChuni105.addTodoBatch(list.map(row => ({ row })));
    return [...new Set(list.map(r => Number(r.level_index)))];
  });
  assert.ok(seeded.includes(2) && seeded.includes(3), 'demo profile must provide EXP and MAS charts: ' + seeded);

  // --- Toolbox (level 1) -> to-do list (level 2): closing the list returns to the toolbox.
  await page.evaluate(() => openToolboxDialog());
  await page.locator('[data-toolbox-id="todo"]').click();
  await page.locator('#todoQueueDialog105[open]').waitFor();
  assert.deepEqual((await openIds(page)).sort(), ['todoQueueDialog105', 'toolboxDialog'], 'toolbox must stay open under the list');

  // --- Multi-select difficulty chips.
  const cardDiffs = () => page.evaluate(() => [...document.querySelectorAll('#todoQueueDialog105 .todo-row .course-diff-pill107')]
    .map(el => Number((el.className.match(/diff-(\d)/) || [])[1])));
  const all = await cardDiffs();
  assert.equal(await page.locator('.todo-diff-chip264').count(), 0, 'filters stay folded until asked for');
  await page.locator('#todoFiltersToggle').click();
  assert.equal(await page.locator('.todo-diff-chip264').count(), 5, 'BAS–ULT chips must all be present');
  await page.locator('.todo-diff-chip264[data-todo-diff="3"]').click();
  assert.ok((await cardDiffs()).every(d => d === 3), 'MAS chip alone must show MAS only');
  await page.locator('.todo-diff-chip264[data-todo-diff="2"]').click();
  const both = await cardDiffs();
  assert.ok(both.every(d => d === 2 || d === 3) && both.includes(2) && both.includes(3), 'EXP+MAS must combine: ' + both);
  assert.equal(await page.locator('.todo-diff-chip264.is-on').count(), 2);
  await page.locator('.todo-diff-chip264[data-todo-diff="2"]').click();
  await page.locator('.todo-diff-chip264[data-todo-diff="3"]').click();
  assert.equal((await cardDiffs()).length, all.length, 'clearing all chips must show every difficulty again');

  // --- List -> detail -> chart viewer: each close goes back exactly one level.
  await page.locator('#todoQueueDialog105 [data-todo-detail]').first().click();
  await page.locator('#detailDialog[open]').waitFor();
  assert.ok((await openIds(page)).includes('todoQueueDialog105'), 'detail must stack above the list');
  const viewBtn = page.locator('#detailViewChartBtn151');
  if (await viewBtn.isVisible()) {
    await viewBtn.click();
    await page.locator('#chartViewerDialog152[open]').waitFor();
    assert.match(await page.locator('#chartViewerBackBtn164').innerText(), /返回谱面详情/);
    await page.locator('#chartViewerCloseBtn152').click();
    assert.ok((await openIds(page)).includes('detailDialog'), 'closing the viewer must keep detail open');
  }
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.getElementById('detailDialog').open);
  assert.deepEqual((await openIds(page)).sort(), ['todoQueueDialog105', 'toolboxDialog'], 'Esc on detail must only close detail');

  await page.locator('#todoQueueDialog105 [data-todo-chart]').first().click();
  await page.locator('#chartViewerDialog152[open]').waitFor();
  assert.match(await page.locator('#chartViewerBackBtn164').innerText(), /返回待打清单/);
  await page.locator('#chartViewerBackBtn164').click();
  assert.deepEqual((await openIds(page)).sort(), ['todoQueueDialog105', 'toolboxDialog']);

  // --- Esc peels inner layers (drawer) before the list itself, then the list returns to the toolbox.
  await page.locator('#todoSmartPanelToggle264').click();
  await page.locator('#todoSmartClose264').waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#todoSmartClose264').count(), 0, 'first Esc closes the drawer');
  assert.ok((await openIds(page)).includes('todoQueueDialog105'), 'first Esc must keep the list open');
  await page.locator('#todoQueueDialog105 .dialoghead button').click();
  assert.deepEqual(await openIds(page), ['toolboxDialog'], 'closing the list must land back in the toolbox');

  // --- Tools strip -> B50 sandbox stacks above the list.
  await page.locator('[data-toolbox-id="todo"]').click();
  await page.locator('#todoToolsToggle264').click();
  await page.locator('#todoSendSandbox264').click();
  await page.locator('#b50SandboxDialog105[open]').waitFor();
  await page.locator('#b50SandboxDialog105 .dialoghead button').click();
  assert.ok((await openIds(page)).includes('todoQueueDialog105'), 'closing the sandbox must return to the list');

  // --- Multi-size layout: no horizontal overflow or clipped controls.
  for (const [width, height] of [[320, 568], [375, 812], [812, 375], [768, 1024], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(150);
    const r = await page.evaluate(() => {
      const d = document.getElementById('todoQueueDialog105');
      const box = d.getBoundingClientRect();
      return {
        docOver: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
        over: [...d.querySelectorAll('*')].filter(e => { const b = e.getBoundingClientRect(); return b.width > 0 && b.right > box.right + 1 && !e.closest('.todo-tag-filter-row264'); }).length,
        clip: [...d.querySelectorAll('button,select')].filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).textOverflow !== 'ellipsis').map(e => e.id || e.textContent.trim())
      };
    });
    assert.ok(!r.docOver && r.over === 0 && r.clip.length === 0, `${width}x${height} layout: ` + JSON.stringify(r));
  }

  // In 推 Rating / 补 OP, the quick 待打 button adds the chart and a second click removes it again (moved from v151).
  await page.evaluate(() => { for (const d of [...document.querySelectorAll('dialog[open]')].reverse()) d.close(); openRecommendations('op'); });
  await page.waitForSelector('#adviceResults [data-quick-todo105]', { timeout: 10000 });
  const todoState = () => page.evaluate(() => { const b = document.querySelector('#adviceResults [data-quick-todo105]'); return [b.classList.contains('is-added'), b.textContent.replace(/\s+/g, '')]; });
  const [wasAdded] = await todoState();
  for (const expected of [!wasAdded, wasAdded]) {
    await page.evaluate(() => document.querySelector('#adviceResults [data-quick-todo105]').click());
    await page.waitForFunction(want => document.querySelector('#adviceResults [data-quick-todo105]')?.classList.contains('is-added') === want, expected);
    const [added, text] = await todoState();
    assert.match(text, added ? /已待打/ : /\+待打/, 'quick to-do label follows its state');
  }
  await page.evaluate(() => { for (const d of [...document.querySelectorAll('dialog[open]')].reverse()) d.close(); });

  assert.deepEqual(pageErrors, [], 'no page errors: ' + pageErrors.join(' | '));
  console.log('PASS v264 dialog stack: toolbox→list→detail→viewer one-level returns, layered Esc, sandbox stacking, multi-select difficulty chips, 5 viewport sizes overflow-free.');
} finally {
  await browser.close();
  await server.close();
}
