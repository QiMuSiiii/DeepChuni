// 角色库: three characters a line on a phone, the star sits on the card, everything else is in 获取方式.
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
  await page.evaluate(() => openAvatarLibrary());
  const dialog = page.locator('#mascotGallery'), cards = dialog.locator('.avatar-library-card');
  await dialog.locator('[data-show-obtain245]').first().waitFor();
  const tops = await cards.evaluateAll((els) => els.slice(0, 4).map((e) => Math.round(e.getBoundingClientRect().top)));
  assert.ok(tops[0] === tops[2] && tops[3] > tops[0], 'three cards a line: ' + tops);
  assert.equal(await dialog.locator('#avatarLibraryLabel').isVisible(), false, 'no chapter filter before a series is chosen');
  const star = dialog.locator('[data-favorite-avatar]').first(), id = await star.getAttribute('data-favorite-avatar');
  await star.click();
  assert.equal(await star.getAttribute('aria-pressed'), 'true');
  assert.equal(await star.innerText(), '★');
  assert.equal(await dialog.evaluate((d) => d.open), true, 'the star does not choose the character');
  await dialog.locator('#avatarLibraryFavorites').click();
  assert.deepEqual(await dialog.locator('[data-favorite-avatar]').evaluateAll((els) => els.map((e) => e.dataset.favoriteAvatar)), [id]);
  await dialog.locator('[data-show-obtain245]').first().click();
  const link = dialog.locator('.av245-download');
  assert.ok(await link.isVisible());
  assert.match(await link.getAttribute('href'), new RegExp(encodeURIComponent(id) + '.*download=1'));
  await dialog.locator('[data-close-obtain245]').click();
  for (const theme of ['xvx', 'mate', 'paradiselost', 'star', 'origin']) {
    await page.evaluate((t) => { document.body.dataset.artTheme = t; }, theme);
    const head = await dialog.locator('.dialoghead').evaluate((e) => { const c = getComputedStyle(e); return c.backgroundColor + ' ' + c.backgroundImage; });
    assert.equal(head, 'rgba(0, 0, 0, 0) none', 'no colour band behind the title: ' + theme);
  }
  for (const width of [320, 375, 812, 1280]) {
    await page.setViewportSize({ width, height: 812 });
    assert.ok(await dialog.evaluate((d) => d.scrollWidth - d.clientWidth) <= 1, 'no sideways scroll at ' + width);
  }
  assert.deepEqual(errors, []);
  console.log('PASS avatar-library-browser');
} finally { await browser.close(); await server.close(); }
