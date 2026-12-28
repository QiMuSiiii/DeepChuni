// 绑定数据源: the four ways fit on one phone screen, one is open at a time, and a guide opens the way it is about.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { previewServer } from './preview-server.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const server = await previewServer(), browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const context = await browser.newContext({ viewport: { width: 375, height: 812 } }), headers = { origin: server.url };
  assert.equal((await context.request.post(server.url + '/api/auth/register', { headers, data: { username: 'bind_ways', password: 'pass-word-1234' } })).status(), 201);
  const page = await context.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(server.url);
  await page.waitForFunction(() => !!siteUser && !!current && !document.body.classList.contains('app-loading'));
  const retired = await page.evaluate(() => ['bindBtn', 'quickBindTopBtn226'].map((id) => {
    const el = document.getElementById(id);
    return { id, present: Boolean(el), hidden: Boolean(el) && getComputedStyle(el).display === 'none' && el.getClientRects().length === 0 };
  }));
  assert.deepEqual(retired, [
    { id: 'bindBtn', present: true, hidden: true },
    { id: 'quickBindTopBtn226', present: true, hidden: true }
  ], 'retired bind shortcuts stay in the DOM but hidden');
  await page.evaluate(() => { renderAccountCenter(); show('siteAccountDialog'); });
  await page.locator('#siteAccountDialog[open]').waitFor();
  await page.locator('#accountBind').click();
  await page.waitForSelector('#bindDialog[open]');
  assert.equal(await page.locator('#siteAccountDialog').evaluate((d) => d.open), true, '管理数据源 stays open beneath bindDialog');
  await page.locator('#bindDialog .dialoghead button').first().click();
  await page.locator('#siteAccountDialog .close').click();
  await page.evaluate(() => show('bindDialog'));
  const dialog = page.locator('#bindDialog'), open = () => dialog.locator('[data-bind-method][open]').evaluateAll((els) => els.map((e) => e.dataset.bindMethod));
  assert.deepEqual(await open(), ['oauth']);
  const last = await dialog.locator('[data-bind-method] > summary').last().boundingBox();
  assert.ok(last.y + last.height <= 812, 'all four ways are on the first screen: ' + JSON.stringify(last));
  await dialog.getByText('文件导入').click();
  assert.deepEqual(await open(), ['file'], 'opening one way closes the other');
  await page.evaluate(() => openDirectSyncGuide237());
  assert.deepEqual(await open(), ['direct']);
  assert.ok(await dialog.locator('#directGenCloudBtn226').isVisible());
  // 直连: one way of turning the proxy on is shown at a time, and the choice is kept.
  const via = () => dialog.locator('[data-direct-via-panel]').evaluateAll((els) => els.filter((e) => e.offsetParent).map((e) => e.dataset.directViaPanel));
  assert.deepEqual(await via(), ['wifi']);
  assert.match(await dialog.locator('[data-direct-via-panel=wifi]').innerText(), /proxy\.deepchuni\.xyz[\s\S]*8080/);
  await dialog.locator('[data-direct-via=clash]').click();
  assert.deepEqual(await via(), ['clash']);
  assert.ok(await dialog.locator('#directClashImportBtn226').isVisible());
  assert.equal(await page.evaluate(() => read('chuni-direct-via', '')), 'clash');
  // After the browser is closed and opened again, the dialog starts where the player left it: 直连 with Clash.
  await page.reload();
  await page.waitForFunction(() => !!siteUser && !!current && !document.body.classList.contains('app-loading'));
  await page.evaluate(() => show('bindDialog'));
  assert.deepEqual(await open(), ['direct'], 'the way used last is open');
  assert.deepEqual(await via(), ['clash'], 'and so is Clash');
  await page.evaluate(() => updateAuthModeUI('fish'));
  assert.deepEqual(await open(), ['key']);
  assert.equal(await page.evaluate(() => read('chuni-bind-way', '')), 'direct', 'only the player changes what is kept');
  for (const width of [320, 375, 812]) {
    await page.setViewportSize({ width, height: 812 });
    assert.ok(await dialog.evaluate((d) => d.scrollWidth - d.clientWidth) <= 1, 'no sideways scroll at ' + width);
  }
  assert.deepEqual(errors, []);
  console.log('PASS bind-ways-browser');
} finally { await browser.close(); await server.close(); }
