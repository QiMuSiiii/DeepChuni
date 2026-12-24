// A new account has no scores yet: every tool that needs them leads to the binding dialog instead of showing zeros.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { previewServer } from './preview-server.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const server = await previewServer(), browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const context = await browser.newContext({ viewport: { width: 375, height: 812 } });
  assert.equal((await context.request.post(server.url + '/api/auth/register', { headers: { origin: server.url }, data: { username: 'bind_first', password: 'pass-word-1234' } })).status(), 201);
  const page = await context.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(server.url);
  await page.waitForFunction(() => !!siteUser && current?.empty && typeof HOME_TOOL_LIST !== 'undefined');
  const open = () => page.evaluate(() => [...document.querySelectorAll('dialog[open]')].map((d) => d.id));
  for (const id of ['rating', 'op', 'growth', 'sandbox', 'share', 'b50-export', 'op-report']) {
    await page.evaluate((tool) => { HOME_TOOL_LIST.find((t) => t.id === tool).run(); }, id);
    await page.locator('#bindDialog[open]').waitFor();
    assert.deepEqual(await open(), ['bindDialog'], id);
    assert.match(await page.locator('#toast').innerText(), /先绑定数据源/);
    await page.locator('#bindDialog .dialoghead button').first().click();
  }
  // The constant table needs no scores. Switching to a score sheet from there asks for a source on top of it.
  await page.evaluate(() => { HOME_TOOL_LIST.find((t) => t.id === 'scores').run(); });
  await page.locator('#shareExportDialog[open]').waitFor();
  assert.deepEqual(await open(), ['shareExportDialog']);
  assert.deepEqual(errors, []);
  console.log('PASS bind-first-browser');
} finally { await browser.close(); await server.close(); }
