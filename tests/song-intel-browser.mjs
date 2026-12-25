// 乐曲情报: the filters take one line on a phone and narrow the list; a tap unfolds one song.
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
  await page.evaluate(() => runHomeTool('songIntel158'));
  const dialog = page.locator('#songIntelDialog158'), rows = dialog.locator('.intel-list-item158');
  await rows.first().waitFor();
  const tops = await dialog.locator('select').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
  assert.equal(tops.length, 3);
  assert.equal(new Set(tops).size, 1, 'the three filters share a line: ' + tops);
  const count = async () => Number((await dialog.locator('#intelHitCount158').innerText()).replace(/\D/g, '')), all = await count();
  await dialog.locator('#intelFacet158').selectOption('tenkaichi');
  const some = await count();
  assert.ok(some > 0 && some < all, `the topic narrows the list: ${some} of ${all}`);
  await rows.nth(1).click();
  await dialog.locator('.is-expanded [data-inline-detail158]').waitFor();
  assert.equal(await dialog.locator('.is-expanded').count(), 1);
  assert.equal(await dialog.evaluate((d) => d.scrollWidth - d.clientWidth), 0);
  assert.deepEqual(errors, []);
  console.log('PASS song-intel-browser');
} finally { await browser.close(); await server.close(); }
