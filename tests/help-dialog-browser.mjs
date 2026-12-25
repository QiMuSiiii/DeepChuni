// 使用说明: every question fits on the first screen of a phone, one answer is open at a time.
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
  await page.evaluate(() => show('helpDialog'));
  const dialog = page.locator('#helpDialog'), open = dialog.locator('details[open]');
  const last = await dialog.locator('summary').last().boundingBox();
  assert.ok(last.y + last.height <= 812, 'the last question is on the first screen: ' + JSON.stringify(last));
  assert.equal(await open.count(), 1);
  await dialog.getByText('Rating 和 B50 怎么算').click();
  await dialog.getByText('旧曲追加的 ULTIMA').waitFor();
  assert.equal(await open.count(), 1, 'opening one answer closes the other');
  assert.equal(await dialog.evaluate((d) => d.scrollWidth - d.clientWidth), 0);
  assert.deepEqual(errors, []);
  console.log('PASS help-dialog-browser');
} finally { await browser.close(); await server.close(); }
