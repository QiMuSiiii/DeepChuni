// 劲敌对比: adding a friend, the score, the three views, and 待打 aimed just above the rival.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { previewServer } from './preview-server.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const server = await previewServer(), browser = await chromium.launch({ channel: 'chrome', headless: true });
server.env.PUBLIC_ORIGIN = server.url;
const IDS = [3, 6, 7, 19];
async function player(username, scores) {
  const context = await browser.newContext({ viewport: { width: 375, height: 812 } });
  const send = async (method, path, data) => {
    const r = await context.request.fetch(server.url + path, { method, headers: { Origin: server.url }, data });
    assert.ok(r.ok(), path + ' ' + r.status() + ' ' + await r.text());
    return r.json();
  };
  await send('POST', '/api/auth/register', { username, password: 'rival fixture password' });
  await send('POST', '/api/import/file', { format: 'json', name: username, player: { name: username, rating: 15, level: 10 }, scores: scores.map((score, i) => ({ id: IDS[i], level_index: 3, score, full_combo: null })) });
  return { context, send };
}
try {
  const me = await player('rival_me', [1005000, 1000000, 990000, 1008000]), friend = await player('rival_friend', [1005100, 1003000, 980000, 1008000]);
  const page = await me.context.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await page.goto(server.url);
  await page.waitForFunction(() => !!siteUser && !!current?.sourceId && !queryBusy && !document.body.classList.contains('app-loading'));
  await page.evaluate(() => openRivalCompare199());
  const dialog = page.locator('#rivalDialog');
  await dialog.locator('#rivalPrivacy').waitFor();
  assert.equal(await dialog.getByText('演示').count(), 0);

  const add = async () => { await dialog.locator('#rivalTarget').fill('rival_friend'); await dialog.locator('.rival-add .btn').click(); };
  await add();
  await page.getByText('隐私设置」里打开').last().waitFor();
  assert.equal(await dialog.locator('#rivalTarget').inputValue(), 'rival_friend', 'a refused name stays for another try');
  await friend.send('PUT', '/api/showcase/settings', { handle: '', showcaseEnabled: false, rivalEnabled: true, bio: '', pinnedCharts: [] });
  await add();
  await dialog.locator('.rival-board').waitFor();
  assert.match((await dialog.locator('.rival-board').innerText()).replace(/\s+/g, ' '), /4 张共同打过 rival_friend 1 胜 \/ 负 2/);

  const rows = dialog.locator('.course-row');
  assert.deepEqual(await rows.locator('em').allInnerTexts(), ['−100', '−3,000'], 'closest first');
  await rows.first().locator('[data-rival-todo]').click();
  await page.waitForFunction(async () => (await api('/api/todos')).todos?.some((t) => t.targetValue === 1005101)).catch(async () => assert.fail(JSON.stringify(await me.send('GET', '/api/todos'))));
  assert.equal(await rows.first().locator('[data-rival-todo]').innerText(), '已待打');
  await dialog.locator('[data-rival-view="ahead"]').click();
  assert.deepEqual(await rows.locator('em').allInnerTexts(), ['+10,000']);
  await dialog.locator('[data-rival-view="behind"]').click();
  assert.deepEqual(await rows.locator('[data-rival-todo]').allInnerTexts(), ['已待打', '+ 待打'], 'remembered after a repaint');
  await dialog.locator('[data-rival-view="all"]').click();
  assert.equal(await dialog.locator('[data-rival-dot]').count(), 4);
  await dialog.locator('[data-rival-dot]').first().dispatchEvent('click');
  await rows.first().waitFor();
  assert.equal(await dialog.evaluate((d) => d.scrollWidth - d.clientWidth), 0);

  await dialog.locator('#rivalRemove').click();
  await dialog.locator('#rivalPrivacy').waitFor();
  assert.equal((await me.send('GET', '/api/rivals')).rivals.length, 0);
  assert.deepEqual(errors, []);
  console.log('PASS rival-compare-browser');
} finally { await browser.close(); await server.close(); }
