// A tab tapped while the site is still loading is lit at once and opens when the data is there.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { previewServer } from './preview-server.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const server = await previewServer(), browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  for (const view of ['leaderboard', 'records', null]) {
    const page = await (await browser.newContext({ viewport: { width: 1100, height: 800 } })).newPage();
    const prematureArt = [];
    page.on('request', request => {
      const path = new URL(request.url()).pathname;
      if (/^\/(asset\/penguin$|theme\/(penguin-regeneration|avatar-blue-whale-reference|art-mate-))/.test(path)) prematureArt.push(path);
    });
    await page.context().addCookies([{ name: 'chuni_art_theme', value: 'xvx', url: server.url }]);
    await page.addInitScript(() => {
      localStorage.setItem('chuni-art-theme', 'auto');
      localStorage.setItem('chuni-constant-version', '25000');
    });
    let open;
    const held = new Promise((r) => { open = r; });
    await page.route(/\/api\/session$/, async (route) => { await held; await route.continue(); });
    await page.goto(server.url, { waitUntil: 'domcontentloaded' });
    const active = () => page.evaluate(() => document.querySelector('nav.tabs .tab.active')?.dataset.tab);
    await page.waitForFunction(() => typeof goto === 'function');
    assert.equal(await page.locator('body').getAttribute('data-art-theme'), 'xvx', 'an old chart version must not override the last theme');
    assert.ok(await page.locator('#appLoading').isVisible());
    assert.equal(await page.locator('#sidebar[inert]').count(), 1);
    assert.equal(await page.locator('#avatar[src], #partnerArt[src]').count(), 0);
    assert.deepEqual(prematureArt, [], 'the pending session has no default portrait or MATE background');
    if (view) {
      await page.locator(`nav.tabs [data-tab="${view}"]`).click();
      assert.equal(await active(), view, 'the tapped tab is lit before the data arrives');
    }
    open();
    await page.waitForFunction(() => current && !document.body.classList.contains('app-loading'));
    assert.equal(await page.locator('#sidebar[inert]').count(), 0);
    assert.equal(await page.locator('#avatar[src], #partnerArt[src]').count(), 2);
    assert.equal(await active(), view || 'profile');
    assert.equal(await page.locator('#profilePage').isVisible(), !view);
    await page.close();
  }
  console.log('PASS early-tab-tap-browser');
} finally { await browser.close(); await server.close(); }
