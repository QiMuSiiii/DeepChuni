// 隐私设置: one place for the leaderboards, the showcase, rivals and the site statistics.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { previewServer } from './preview-server.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const server = await previewServer(), browser = await chromium.launch({ channel: 'chrome', headless: true });
server.env.PUBLIC_ORIGIN = server.url;
try {
  const context = await browser.newContext({ viewport: { width: 375, height: 812 } });
  const post = (path, data) => context.request.post(server.url + path, { headers: { Origin: server.url }, data });
  const saved = async () => (await (await context.request.get(server.url + '/api/showcase/settings')).json()).settings;
  assert.equal((await post('/api/auth/register', { username: 'Privacy_Player', password: 'privacy fixture password' })).status(), 201);
  const page = await context.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(server.url);
  await page.waitForFunction(() => !!siteUser && !!current && !document.body.classList.contains('app-loading'));
  await page.evaluate(() => { renderAccountCenter(); show('siteAccountDialog'); });
  await page.setViewportSize({ width: 320, height: 568 });
  assert.equal(await page.locator('#siteAccountDialog').evaluate((d) => d.scrollWidth - d.clientWidth), 0, 'the header buttons fit a small phone');
  await page.setViewportSize({ width: 375, height: 812 });
  await page.locator('#accountPrivacyBtn').click();
  const dialog = page.locator('#privacyDialog'), showcase = dialog.locator('[data-privacy="showcaseEnabled"]'), rival = dialog.locator('[data-privacy="rivalEnabled"]');
  await showcase.waitFor();
  assert.deepEqual([await showcase.isChecked(), await rival.isChecked()], [false, false], 'both start closed');

  await rival.check();
  await page.waitForFunction(() => !document.querySelector('[data-privacy="rivalEnabled"]').disabled);
  assert.deepEqual([(await saved()).rivalEnabled, (await saved()).showcaseEnabled], [true, false]);
  await showcase.check();
  await dialog.getByText('公开中').waitFor();
  assert.deepEqual([(await saved()).showcaseEnabled, (await saved()).handle, (await saved()).rivalEnabled], [true, 'privacy_player', true], 'the username becomes the link name');
  await showcase.uncheck();
  await page.waitForFunction(() => !document.querySelector('[data-privacy="showcaseEnabled"]').disabled);
  assert.equal((await saved()).showcaseEnabled, false);

  await dialog.locator('#privacyBoards').click();
  await page.locator('#leaderboardSettings input[value="anonymous"]').check();
  await page.locator('#leaderboardSettings .lb-save').click();
  await dialog.getByText('匿名上榜').waitFor();
  assert.ok(await dialog.isVisible(), 'the privacy dialog stays open underneath');

  // Saving the showcase keeps the two switches.
  await dialog.locator('.close').click();
  await page.evaluate(() => openShowcaseSettings199());
  await page.locator('#scBioInput199').fill('你好');
  await page.locator('#scSaveBtn199').click();
  await page.waitForFunction(() => !document.querySelector('#scSaveBtn199').disabled);
  assert.deepEqual([(await saved()).bio, (await saved()).rivalEnabled, (await saved()).showcaseEnabled], ['你好', true, false]);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
  assert.deepEqual(errors, []);
  console.log('PASS privacy-settings-browser');
} finally { await browser.close(); await server.close(); }
