// Tier list on a phone: a picked chart goes into a row from the bar at the bottom, without scrolling;
// names, colours, order and deleting live under 编辑行.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { previewServer } from './preview-server.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const server = await previewServer(), browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await (await browser.newContext({ viewport: { width: 375, height: 812 } })).newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(server.url);
  await page.waitForFunction(() => typeof current !== 'undefined' && current?.demoScope && !queryBusy && window.DeepChuniArcade151);
  await page.evaluate(() => window.DeepChuniArcade151.openArcadeHub('tierlist'));
  const dialog = page.locator('#arcadeHubDialog151');
  await dialog.locator('#tlImportB50_151').click();
  const dock = dialog.locator('.tl151-dock-panel .tl151-tile'), row = (id) => dialog.locator(`[data-tl-drop="${id}"] .tl151-tile`);
  await dock.first().waitFor();
  const total = await dock.count(), body = dialog.locator('.arcade-body151');
  assert.equal(await dialog.locator('.tl-assign').count(), 0);
  for (let i = 1; i <= 2; i++) {
    const key = await dock.first().getAttribute('data-tl-item');
    await dock.first().click();
    const bar = await dialog.locator('.tl-assign').boundingBox(), frame = await dialog.boundingBox(), before = await body.evaluate((e) => e.scrollTop);
    assert.ok(bar.y >= frame.y && bar.y + bar.height <= frame.y + frame.height + 1, 'the bar is on screen');
    await dialog.locator('[data-tl-assign="t1"]').click();
    assert.equal(await row('t1').count(), i);
    assert.equal(await row('t1').last().getAttribute('data-tl-item'), key);
    assert.ok(Math.abs(await body.evaluate((e) => e.scrollTop) - before) < 40, 'the list stays where it was');
  }
  assert.equal(await dock.count(), total - 2);
  // Tapping the row itself still works, and a placed chart can go back.
  await row('t1').first().click();
  await dialog.locator('[data-tl-assign="dock"]').click();
  assert.equal(await dock.count(), total - 1);
  // Edit mode: rename, move, delete; charts of a deleted row return to the pool.
  await dialog.locator('#tlEditRows').click();
  await dialog.locator('[data-tl-rename="t1"]').fill('本命');
  await dialog.locator('[data-tl-dn="0"]').click();
  assert.equal(await dialog.locator('[data-tl-rename]').nth(1).inputValue(), '本命');
  await dialog.locator('[data-tl-delrow="t1"]').click();
  await dialog.locator('#tlEditRows').click();
  assert.equal(await dock.count(), total);
  assert.equal(await dialog.locator('.tl-row-name', { hasText: '本命' }).count(), 0);
  for (const [width, height] of [[320, 568], [375, 812], [812, 375], [768, 1024], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    for (let i = 0; i < 2; i++) {
      assert.deepEqual(await body.evaluate((b) => [...b.querySelectorAll('button, input, select')].filter((e) => e.getBoundingClientRect().right > b.getBoundingClientRect().right).map((e) => e.outerHTML.slice(0, 80))), [], `${width}px`);
      await dialog.locator('#tlEditRows').click();
    }
  }
  assert.deepEqual(errors, []);
  console.log('PASS tier-assign-browser');
} finally { await browser.close(); await server.close(); }
