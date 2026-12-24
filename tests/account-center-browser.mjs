// 账号中心: each data source is one short card with all its actions in a line, settings follow the cards.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { previewServer } from './preview-server.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const server = await previewServer(), browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await (await browser.newContext({ viewport: { width: 375, height: 812 } })).newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(server.url);
  await page.waitForFunction(() => !!current && 'user' in session79 && !document.body.classList.contains('app-loading'));
  await page.evaluate(() => {
    const source = (id, provider, name) => ({ id, provider, mode: 'personal', displayName: name, friend_code: '1', syncedAt: Date.now(), health: { status: 'ready', lastSuccess: Date.now() }, sampleEligible: true });
    siteUser = { id: 'u1', username: 'tester', display_name: 'tester' };
    cloudSources = [source('s1', 'lxns', 'A'), source('s2', 'fish', 'B')];
    renderAccountCenter(); show('siteAccountDialog');
  });
  const body = page.locator('#siteAccountBody'), cards = body.locator('.source79-card'), top = async (l) => (await l.boundingBox()).y;
  assert.equal(await cards.count(), 2);
  for (const card of await cards.all()) {
    const tops = await card.locator('.source79-card-acts226 > *').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
    assert.equal(tops.length, 5);
    assert.ok(Math.max(...tops) - Math.min(...tops) <= 4, 'all actions in one line: ' + tops);
  }
  assert.ok(await top(cards.last()) < await top(body.locator('#accountQuickSync95')), 'settings follow the cards');
  const hint = body.locator('.account-merge-hint351'), before = await hint.innerText();
  await body.locator('[data-merge-opt351="primary_fill"]').click();
  assert.notEqual(await hint.innerText(), before, 'the note explains the chosen way only');
  assert.equal(await body.locator('#openApiCard228').evaluate((d) => d.open), false);
  assert.equal(await body.locator('#passwordForm').count(), 1);
  assert.equal(await page.locator('#siteAccountDialog').evaluate((d) => d.scrollWidth - d.clientWidth), 0);
  assert.deepEqual(errors, []);
  console.log('PASS account-center-browser');
} finally { await browser.close(); await server.close(); }
