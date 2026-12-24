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

  // While one switch is saving the other waits, or the second save would bring the first one back.
  let release;
  const held = new Promise((done) => { release = done; });
  await page.route('**/api/showcase/settings', async (route) => { if (route.request().method() === 'PUT') await held; await route.continue(); });
  await rival.uncheck();
  assert.equal(await showcase.isDisabled(), true, 'the other switch waits for the save');
  release();
  await page.waitForFunction(() => !document.querySelector('[data-privacy="showcaseEnabled"]').disabled);
  await page.unroute('**/api/showcase/settings');
  assert.equal((await saved()).rivalEnabled, false);
  await rival.check();
  await page.waitForFunction(() => !document.querySelector('[data-privacy="rivalEnabled"]').disabled);

  await dialog.locator('#privacyBoards').click();
  await page.locator('#leaderboardSettings input[value="anonymous"]').check();
  await page.locator('#leaderboardSettings .lb-save').click();
  await dialog.getByText('匿名上榜').waitFor();
  assert.ok(await dialog.isVisible(), 'the privacy dialog stays open underneath');

  // Saving the showcase keeps the two switches.
  await dialog.locator('.close').click();
  await page.evaluate(() => openShowcaseSettings199());
  await page.locator('#scBio').fill('你好');
  await page.locator('#showcaseDialog .showcase-save .btn').click();
  await page.waitForFunction(() => !document.querySelector('#showcaseDialog .showcase-save .btn').disabled);
  assert.deepEqual([(await saved()).bio, (await saved()).rivalEnabled, (await saved()).showcaseEnabled], ['你好', true, false]);

  // Three picks at most, with a note each, and the public page shows them.
  await context.request.fetch(server.url + '/api/import/file', { method: 'POST', headers: { Origin: server.url }, data: { format: 'json', name: 'p', player: { name: 'p', rating: 15, level: 10 }, scores: [3, 6, 7, 19].map((id) => ({ id, level_index: 3, score: 1000000 + id, full_combo: null })) } });
  await page.reload();
  await page.waitForFunction(() => !!siteUser && !!current?.sourceId && !queryBusy && !document.body.classList.contains('app-loading'));
  await page.evaluate(() => openShowcaseSettings199());
  for (let i = 0; i < 3; i++) await page.locator('#scPicker [data-pin]').first().click();
  assert.equal(await page.locator('#scSearch').isVisible(), false);
  await page.locator('[data-note="1"]').fill('最喜欢的歌');
  await page.locator('[data-unpin="0"]').click();
  assert.equal(await page.locator('[data-note="0"]').inputValue(), '最喜欢的歌');
  await page.locator('#showcaseDialog [data-privacy-open]').click();
  await showcase.check();
  await dialog.getByText('公开中').waitFor();
  await dialog.locator('.close').click();
  await page.locator('#showcaseDialog [data-copy]').waitFor();
  await page.locator('#showcaseDialog .showcase-save .btn').click();
  await page.waitForFunction(() => !document.querySelector('#showcaseDialog .showcase-save .btn').disabled);
  assert.deepEqual([(await saved()).pinnedCharts.length, (await saved()).showcaseEnabled, (await saved()).handle], [2, true, 'privacy_player']);
  assert.match(await (await context.request.get(server.url + '/u/privacy_player')).text(), /最喜欢的歌/);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
  assert.deepEqual(errors, []);
  console.log('PASS privacy-settings-browser');
} finally { await browser.close(); await server.close(); }
