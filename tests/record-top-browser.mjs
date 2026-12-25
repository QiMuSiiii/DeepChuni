// 乐曲成绩 on a phone: what the list can do fits in two rows, so the first chart starts in the upper part of the screen.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { previewServer } from './preview-server.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const server = await previewServer(), browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await (await browser.newContext({ viewport: { width: 375, height: 812 } })).newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(server.url);
  await page.waitForFunction(() => typeof current !== 'undefined' && current?.demoScope && !queryBusy && queryCatalog);
  await page.evaluate(() => goto('records'));
  await page.locator('.scorecard').first().waitFor();
  const shown = (sel) => page.locator(`${sel} > *`).evaluateAll((all) => all.filter((e) => e.offsetParent).map((e) => e.id));
  for (const width of [320, 375]) {
    await page.setViewportSize({ width, height: 812 });
    assert.deepEqual(await shown('#searchRow'), ['searchInput', 'sortSelect', 'sortDirection']);
    assert.deepEqual(await shown('.listtools'), ['quickOpInversionBtn146', 'exportLevelSheet99', 'exportOpReportBtn151']);
    for (const row of ['#searchRow', '#listHeader']) assert.ok(await page.locator(row).evaluate((e) => e.offsetHeight) < 56, `${row} is one row at ${width}px`);
    assert.equal(new Set(await page.locator('#searchRow > *:visible').evaluateAll((all) => all.map((e) => e.offsetHeight))).size, 1, `search and sort are equally high at ${width}px`);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
  }
  // Sorting still works from its new place.
  await page.locator('#sortSelect').selectOption('title');
  await page.waitForFunction(() => sortSelect.value === 'title' && document.querySelector('.scorecard'));
  // The B50 has no search row, and nothing of the full list stays behind.
  await page.locator('[data-record-view="b50"]').click();
  assert.deepEqual(await shown('.listtools'), []);
  // A wide window has the order it always had, and going back to a narrow one restores the phone's.
  await page.locator('[data-record-view="all"]').click();
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.waitForFunction(() => document.querySelector('#searchRow #quickOpInversionBtn146') && document.querySelector('.listtools > #sortSelect') && document.querySelector('.records-actions88 > #exportLevelSheet99'));
  assert.deepEqual(await shown('.listtools'), ['sortSelect', 'sortDirection', 'exportBtn']);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.waitForFunction(() => document.querySelector('#searchRow > #sortSelect') && document.querySelector('.listtools > #exportLevelSheet99'));
  assert.deepEqual(errors, []);
  console.log('PASS record-top-browser');
} finally { await browser.close(); await server.close(); }
