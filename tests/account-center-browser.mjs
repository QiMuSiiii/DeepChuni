// 账号中心: each data source is one row under its server, with what is used less in a menu.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { previewServer } from './preview-server.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const server = await previewServer(), browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const context = await browser.newContext({ viewport: { width: 375, height: 812 } }), headers = { origin: server.url };
  assert.equal((await context.request.post(server.url + '/api/auth/register', { headers, data: { username: 'account_center', password: 'pass-word-1234' } })).status(), 201);
  for (const name of ['A', 'B']) assert.equal((await context.request.post(server.url + '/api/import/csv', { headers, data: { name, scores: [{ id: 2135, level_index: 3, score: 1008500, full_combo: 'fullcombo', full_chain: null }] } })).status(), 200);
  const page = await context.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(server.url);
  await page.waitForFunction(() => !!siteUser && cloudSources.length === 2 && !document.body.classList.contains('app-loading'));
  await page.evaluate(() => { renderAccountCenter(); show('siteAccountDialog'); });
  const body = page.locator('#siteAccountBody'), rows = body.locator('.ac-source'), top = async (l) => (await l.boundingBox()).y;
  assert.equal(await rows.count(), 2);
  for (const row of await rows.all()) {
    assert.ok((await row.boundingBox()).height <= 76, 'one short row each');
    await row.locator('.ac-more summary').click();
    assert.deepEqual(await row.locator('.source-export-opt').allTextContents(), ['成长记录', '导出 JSON', '导出 CSV', '解绑']);
    assert.equal(await row.locator('.ac-acts > [data-assign-server]').innerText(), '归到服务器', 'what is still to do stays outside the menu');
    const menu = await row.locator('.source-export-popover').boundingBox();
    assert.ok(menu.x >= 0 && menu.x + menu.width <= 375, 'the menu stays on the screen');
    await page.keyboard.press('Escape');
    assert.equal(await row.locator('.ac-more').evaluate((d) => d.open), false, 'Escape closes the menu first');
  }
  assert.ok(await page.locator('#siteAccountDialog').isVisible());
  assert.equal(await body.locator('[data-source-tag105]').count(), 0, 'no label to choose for QQ');
  assert.ok(await top(rows.last()) < await top(body.locator('#serverHeadAll')), '综合 follows the sources');
  await body.locator('[data-server-plan="all"]').click();
  const hint = page.locator('[data-plan-hint]'), before = await hint.innerText();
  await page.locator('[data-plan-mode="primary_fill"]').click();
  assert.notEqual(await hint.innerText(), before, 'the note explains the chosen way only');
  await page.locator('#sourcePlanDialog .dialoghead button').click();
  assert.ok(await page.locator('#siteAccountDialog').isVisible());
  assert.equal(await body.locator('#openApiCard228').evaluate((d) => d.open), false);
  assert.equal(await body.locator('#passwordForm').count(), 1);
  assert.equal(await page.locator('#siteAccountDialog').evaluate((d) => d.scrollWidth - d.clientWidth), 0);
  assert.deepEqual(errors, []);
  console.log('PASS account-center-browser');
} finally { await browser.close(); await server.close(); }
