// 企鹅装扮 on a phone: parts are on the first screen, and the penguin stays in view while they scroll.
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
  await page.evaluate(() => runHomeTool('penguinDressup'));
  const dialog = page.locator('#penguinDressDialog244'), parts = dialog.locator('.pg244-item'), y = async (l) => (await l.boundingBox()).y;
  await parts.first().waitFor();
  assert.ok(await y(parts.nth(4)) < 700, 'two rows of parts without scrolling: ' + await y(parts.nth(4)));
  await parts.nth(3).click();
  assert.equal(await dialog.locator('.pg244-tab.is-active.is-custom').count(), 1, 'a part that is not the default is marked');
  await dialog.locator('#pg244ClearSlot').click();
  assert.equal(await dialog.locator('.pg244-tab.is-custom.is-active').count(), 0);
  await dialog.evaluate((d) => { d.scrollTop = 600; });
  const stage = await dialog.locator('.pg244-stage-box').boundingBox(), box = await dialog.boundingBox();
  assert.ok(stage.y >= box.y - 1 && stage.y < box.y + 80, 'the penguin stays at the top: ' + JSON.stringify([stage, box]));
  await dialog.locator('#pg244Next').click();
  assert.equal(await dialog.evaluate((d) => d.scrollTop), 0, 'the next page starts at its first row');
  assert.equal(await dialog.evaluate((d) => d.scrollWidth - d.clientWidth), 0);
  assert.deepEqual(errors, []);
  console.log('PASS penguin-dress-browser');
} finally { await browser.close(); await server.close(); }
