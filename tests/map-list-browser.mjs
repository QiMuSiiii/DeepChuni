// 地图与课题曲: one line per map; its areas unfold in the page, without a scroll box of their own.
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
  await page.evaluate(() => runHomeTool('maps'));
  const items = page.locator('#mapExplorerDialog107 .map-item'), open = page.locator('#mapExplorerDialog107 .map-item[open]');
  await items.first().waitFor();
  const gallery = page.locator('#mapExplorerDialog107 .map-art-gallery');
  assert.equal(await gallery.locator('a[href^="/game-art/plate/"]').count(), 9);
  assert.equal(await gallery.locator('a[href^="/game-art/mate-plus/"]').count(), 15);
  await gallery.locator('summary').click();
  assert.equal(await items.count(), 20, 'the gallery is separate from the first page of maps');
  await gallery.locator('summary').click();
  assert.equal(await open.count(), 0);
  const pictures = await items.evaluateAll((els) => els.map((el) => [...el.querySelectorAll('.map-pictures > *')].filter((n) => n.offsetWidth > 24).length));
  assert.ok(pictures[0] > 1 && pictures.every((n) => n <= 20), 'a folded map shows its jackets and characters: ' + pictures);
  await items.first().locator('summary').click();
  const id = await items.first().getAttribute('data-map-id');
  assert.ok(await open.locator('.course-row').count() > 1);
  assert.deepEqual(await open.evaluate((el) => [...el.querySelectorAll('*')].filter((n) => n.scrollHeight > n.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(n).overflowY)).length), 0, 'one scroll only');
  await page.locator('#mapNextBtn107').click();
  assert.notEqual(await items.first().getAttribute('data-map-id'), id);
  await page.locator('#mapPrevBtn107').click();
  assert.equal(await open.getAttribute('data-map-id'), id, 'an unfolded map stays open');
  // The newest maps may only hold songs this region does not have yet; those have no detail to open.
  const openable = items.filter({ has: page.locator('[data-map-detail]') });
  while (!await openable.count()) await page.locator('#mapNextBtn107').click({ timeout: 3000 });
  if (!await openable.first().evaluate((el) => el.open)) await openable.first().locator('summary').click();
  await openable.first().locator('[data-map-detail]').first().click();
  await page.locator('#detailDialog[open]').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('#mapSearchInput107').fill('ふたりのスタートボタン');
  await page.waitForFunction(() => document.querySelectorAll('#mapExplorerDialog107 .map-item').length === 1);
  assert.equal(await open.count(), 1, 'a search that finds a few maps shows them unfolded');
  await page.locator('#mapSearchInput107').fill('no such map');
  await page.locator('#mapExplorerDialog107').getByText('没有符合条件的地图').waitFor();
  assert.equal(await page.locator('#mapExplorerDialog107').evaluate((d) => d.scrollWidth - d.clientWidth), 0);
  assert.deepEqual(errors, []);
  console.log('PASS map-list-browser');
} finally { await browser.close(); await server.close(); }
