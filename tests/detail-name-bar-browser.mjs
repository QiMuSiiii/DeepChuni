// 单曲详情: once the title has scrolled away, a bar says which chart it is, and the close button covers nothing.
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
  await page.locator('.scorecard').first().click();
  const bar = page.locator('.dt223-name-bar'), scroll = (y) => page.locator('.dt223-body').evaluate((e, top) => { e.scrollTop = top; }, y);
  await page.locator('.dt223-tab').first().waitFor();
  assert.equal(await bar.isVisible(), false, 'not while the title itself is in view');
  for (const width of [320, 375, 1440]) {
    await page.setViewportSize({ width, height: 700 });
    await scroll(150);
    await bar.waitFor();
    assert.equal(await bar.locator('b').innerText(), await page.locator('.dt223-stage-title').innerText());
    const [close, words, tabs] = await Promise.all(['#detailDialog > .dialoghead .close', '.dt223-name-bar > span', '.dt223-tabs-dock'].map((sel) => page.locator(sel).boundingBox()));
    assert.ok(words.x + words.width <= close.x, `${width}px: the close button is beside the words`);
    assert.ok(tabs.y >= close.y + close.height - 1, `${width}px: the tabs stay below the close button`);
    await scroll(0);
    await bar.waitFor({ state: 'hidden' });
  }
  // Another tab picked while the tabs are stuck shows its first words below them.
  await page.setViewportSize({ width: 375, height: 480 });
  for (const tab of await page.locator('.dt223-tab').all()) {
    await scroll(9999);
    await tab.click();
    const [tabs, first] = await Promise.all(['.dt223-tabs-dock', '.dt223-panel:not([hidden]) .dt223-panel-inner > *'].map((sel) => page.locator(sel).first().boundingBox()));
    assert.ok(first.y >= tabs.y + tabs.height, `${await tab.innerText()}: starts at ${first.y}, tabs end at ${tabs.y + tabs.height}`);
  }
  assert.deepEqual(errors, []);
  console.log('PASS detail-name-bar-browser');
} finally { await browser.close(); await server.close(); }
