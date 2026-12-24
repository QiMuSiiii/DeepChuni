// Rows of buttons that swipe on a phone can be dragged with the mouse, and a plain click still presses the button.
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
  const nav = page.locator('nav.tabs'), left = () => nav.evaluate((n) => Math.round(n.scrollLeft));
  const active = () => page.locator('nav.tabs .tab.active').getAttribute('data-tab');
  assert.ok(await nav.evaluate((n) => n.scrollWidth > n.clientWidth), 'the tabs do not all fit');
  const box = await nav.boundingBox(), y = box.y + box.height / 2;
  await page.mouse.move(box.x + 260, y);
  await page.mouse.down();
  await page.mouse.move(box.x + 60, y, { steps: 8 });
  assert.equal(await left(), 200, 'the row follows the mouse');
  await page.mouse.up();
  assert.ok(await left() > 100, 'and stays there, on the nearest tab');
  assert.equal(await active(), 'profile', 'letting go does not press the tab underneath');
  await page.locator('nav.tabs [data-tab="op"]').click();
  assert.equal(await active(), 'op', 'a click still opens the tab');
  assert.deepEqual(errors, []);
  console.log('PASS drag-scroll-browser');
} finally { await browser.close(); await server.close(); }
