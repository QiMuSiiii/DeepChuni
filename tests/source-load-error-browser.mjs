// A bound source that cannot be read is not an unbound account: the home page says so, and 「重试」 loads it.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { previewServer } from './preview-server.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const server = await previewServer(), browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const ctx = await browser.newContext({ viewport: { width: 1100, height: 800 } }), headers = { origin: server.url };
  await ctx.request.post(server.url + '/api/auth/register', { headers, data: { username: 'source_error', password: 'pass-word-1234' } });
  const imported = await ctx.request.post(server.url + '/api/import/csv', { headers, data: { name: 'Bound', scores: [{ id: 2652, level_index: 3, score: 1009900, full_combo: 'alljustice' }] } });
  assert.equal(imported.status(), 200);

  const page = await ctx.newPage(), source = /\/api\/sources\/[^/?]+$/;
  await page.route(source, (route) => route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"服务暂时不可用"}' }));
  await page.goto(server.url);
  const home = page.locator('#profilePage');
  await home.getByRole('alert').waitFor();
  assert.match(await home.innerText(), /本站暂时出错[^]*重试[^]*不用重新绑定/);
  const help = (e) => page.evaluate((x) => sourceLoadHelp(x), e);
  assert.match((await help({ code: 'NETWORK' })).title, /网络/);
  assert.match((await help({ status: 404 })).advice, /管理数据源/);
  assert.doesNotMatch(JSON.stringify(await help({ status: 404 })), /还在/, 'a deleted source is not promised to be there');
  assert.doesNotMatch(await page.locator('body').innerText(), /未绑定|绑定数据源后/);

  await page.unroute(source);
  await home.getByRole('button', { name: '重试' }).click();
  await page.waitForFunction(() => current && !current.empty);
  assert.equal(await home.getByRole('alert').count(), 0);

  // A failed sync keeps the scores and offers two buttons of one size.
  await page.evaluate(() => { upstreamFallbackState198 = { sourceId: current.sourceId, provider: '落雪查分器', message: '落雪网站暂时出错', needReauth: false }; render(); });
  const sizes = await page.locator('#upstreamDegradedBanner198 button').evaluateAll((all) => all.map((b) => [b.offsetWidth, b.offsetHeight, b.offsetTop].join()));
  assert.equal(sizes.length, 2);
  assert.equal(sizes[0], sizes[1]);
  await page.locator('#upstreamDismissBtn198').click();
  assert.equal(await page.locator('#upstreamDegradedBanner198').count(), 0);

  // A source that answers late does not replace the one chosen after it.
  const second = await ctx.request.post(server.url + '/api/import/csv', { headers, data: { name: 'Second', scores: [{ id: 317, level_index: 3, score: 1000000, full_combo: null }] } });
  assert.equal(second.status(), 200);
  await page.reload();
  await page.waitForFunction(() => current?.sourceId && cloudSources.length === 2);
  const ids = await page.evaluate(() => cloudSources.map((s) => s.id));
  await page.route(source, async (route) => { if (route.request().url().endsWith(ids[0])) await new Promise((r) => setTimeout(r, 1500)); await route.continue(); });
  await page.evaluate(async ([slow, chosen]) => { const late = loadCloud(slow); await loadCloud(chosen); await late; }, ids);
  assert.equal(await page.evaluate(() => current.sourceId), ids[1]);
  await page.unroute(source);
  await ctx.request.delete(server.url + '/api/sources/' + ids[1], { headers });

  // An expired login says so. It is not about another set of scores.
  await page.evaluate(() => { window.said = []; const show = toast; toast = (text) => { said.push(text); show(text); }; });
  await page.route(source, (route) => route.fulfill({ status: 401, contentType: 'application/json', body: '{"error":"登录已过期，请重新登录"}' }));
  await page.evaluate(async () => { await idbCache105.clearAllSources(); await selectSessionPlayer('cloud-' + cloudSources[0].id); });
  assert.deepEqual([await page.evaluate(() => said.at(-1)), await page.evaluate(() => siteUser)], ['登录已过期，请重新登录', null]);
  await page.unroute(source);

  // Deleting a source that cannot be read leaves an account without one, not the failure. A new browser has no cache.
  const other = await (await browser.newContext({ viewport: { width: 1100, height: 800 }, storageState: { cookies: await ctx.cookies(), origins: [] } })).newPage();
  await other.route(source, (route) => (route.request().method() === 'GET' ? route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"服务暂时不可用"}' }) : route.continue()));
  await other.goto(server.url);
  await other.locator('#profilePage').getByRole('button', { name: '管理数据源' }).click();
  await other.locator('.ac-more summary').click();
  await other.locator('[data-source-delete]').click();
  await other.locator('#sourceRemovalDialog [data-go]').click();
  await other.waitForFunction(() => cloudSources.length === 0 && !current.loadFailed);
  assert.match(await other.locator('#profilePage').innerText(), /尚未绑定玩家数据源/);
  console.log('PASS source-load-error-browser');
} finally { await browser.close(); await server.close(); }
