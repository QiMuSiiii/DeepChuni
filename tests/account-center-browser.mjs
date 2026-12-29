// 账号中心: each data source is one short card with all its actions in a line, settings follow the cards.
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
  const body = page.locator('#siteAccountBody'), cards = body.locator('.source79-card'), top = async (l) => (await l.boundingBox()).y;
  assert.equal(await cards.count(), 2);
  for (const card of await cards.all()) {
    const tops = await card.locator('.source79-card-acts226 > *').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
    assert.equal(tops.length, 4, 'its server, growth, export, unbind; an imported file has nothing to sync');
    assert.ok(Math.max(...tops) - Math.min(...tops) <= 4, 'all actions in one line: ' + tops);
  }
  assert.ok(await top(cards.last()) < await top(body.locator('#accountMergeSection351')), 'settings follow the cards');
  await body.locator('#accountMergeSection351 button').click();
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
