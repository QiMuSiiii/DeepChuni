// 统计数据 filters: two lines on a phone with readable text, and the page size sits under the table.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { previewServer } from './preview-server.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const server = await previewServer(), browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await (await browser.newContext({ viewport: { width: 375, height: 812 } })).newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(server.url);
  await page.waitForFunction(() => !!current && !document.body.classList.contains('app-loading'));
  await page.evaluate(() => document.querySelector('.tab[data-tab="community"]').click());
  await page.waitForSelector('[data-external-chart]');
  const filters = page.locator('#chunirecPanel .stats-filters');
  const lines = () => filters.evaluate((el) => new Set([...el.children].filter((e) => e.offsetParent).map((e) => Math.round(e.getBoundingClientRect().top))).size);
  for (const width of [320, 375, 812]) {
    await page.setViewportSize({ width, height: 812 });
    assert.ok(await lines() <= 2, 'at most two lines at ' + width + ': ' + await lines());
    assert.ok(await filters.evaluate((el) => Math.min(...[...el.children].map((e) => parseFloat(getComputedStyle(e).fontSize)))) >= 12, 'readable text at ' + width);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 1, 'no sideways scroll at ' + width);
  }
  await page.locator('#externalNext108').click();
  assert.equal(await page.evaluate(() => externalPage108), 2);
  await page.selectOption('#externalPageSize108', '20');
  assert.equal(await page.locator('[data-external-chart]').count(), 20);
  assert.equal(await page.evaluate(() => externalPage108), 1, 'another page size starts at the first page');
  assert.equal(await page.locator('#externalPageSize108').inputValue(), '20', 'the chosen size stays shown');
  await page.setViewportSize({ width: 1440, height: 900 });
  assert.equal(await lines(), 1);
  assert.deepEqual(errors, []);
  console.log('PASS stats-filters-browser');
} finally { await browser.close(); await server.close(); }
