// The first search of a visit: pinyin and alias data load when the search box is used. The first results must be
// complete, in the final order, and must not change afterwards.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';

const server = await previewServer();
const browser = await chromium.launch({ channel: process.env.CHROMIUM_CHANNEL || (process.platform === 'win32' ? 'chrome' : undefined) });
const results = page => page.evaluate(() => list.map(key).join(' '));

async function search(query, delay, during) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  // The pinyin library and the pinyin index of the titles and aliases.
  for (const files of ['**/chunks/pinyin.js*', '**/api/pinyin*']) await page.route(files, async route => { await new Promise(r => setTimeout(r, delay)); await route.continue(); });
  await page.goto(server.url);
  await page.waitForFunction(() => typeof current !== 'undefined' && current && !document.body.classList.contains('app-loading'));
  await page.evaluate(() => { goto('records'); });
  // Every state of the list that a query produced, in order.
  await page.evaluate(() => {
    window.shown = [];
    new MutationObserver(() => { if (document.querySelector('#searchInput').value) window.shown.push(document.querySelector('#cards .empty b')?.textContent || list.map(key).join(' ')); })
      .observe(document.querySelector('#cards'), { childList: true });
  });
  assert.equal(await page.evaluate(() => musicWarm104), null, 'the index is not prepared before a search box is used');
  await page.locator('#searchInput').pressSequentially(query, { delay: 40 });
  assert.ok(await page.evaluate(() => musicWarm104?.rows === rows), 'using the search box prepares the index');
  if (during) await during(page);
  await page.waitForFunction(() => !searchDataPending198 && musicWarmDone104() && window.shown.length);
  await page.waitForTimeout(600);
  const shown = await page.evaluate(() => window.shown), final = await results(page);
  // The same query once more, now that everything is loaded.
  await page.evaluate(() => { document.querySelector('#searchInput').value = ''; render(); });
  await page.locator('#searchInput').fill(query);
  await page.waitForFunction(expected => list.map(key).join(' ') === expected, final);
  assert.deepEqual(errors, []);
  await page.close();
  return { shown: shown.filter((state, i) => state !== shown[i - 1]), final };
}

try {
  // Pinyin and aliases, which the catalog alone cannot answer.
  for (const query of ['luyutiti', 'hanbaowang', '企鹅']) {
    const { shown, final } = await search(query, 250);
    assert.ok(final, query + ' must find charts');
    assert.deepEqual(shown, [final], query + ': the first results must be the final ones');
  }
  // On a slow connection the page says so instead of claiming that nothing was found, then updates once.
  const { shown, final } = await search('luyutiti', 2500, page => page.locator('#cards .empty b', { hasText: '正在准备拼音与别名搜索' }).waitFor());
  assert.ok(final);
  assert.deepEqual(shown, ['正在准备拼音与别名搜索', final]);
  // With some results already there, a note says that more may follow, and goes away with the only update.
  const partial = await search('kick', 2500, async page => {
    await page.locator('#listTitle small', { hasText: '拼音搜索加载中' }).waitFor();
    await page.locator('#listTitle small').filter({ hasNotText: '拼音搜索加载中' }).waitFor();
  });
  assert.ok(partial.shown.length <= 2 && partial.shown.at(-1) === partial.final, JSON.stringify(partial.shown.map(s => s.length)));

  // When the files cannot be loaded, typing neither rebuilds the index nor asks again at every key.
  const page = await browser.newPage({ serviceWorkers: 'block' });
  let requests = 0;
  await page.route('**/chunks/*.js*', route => /pinyin|creator-search/.test(route.request().url()) ? (requests++, route.abort()) : route.continue());
  await page.route('**/api/pinyin*', route => route.fulfill({ status: 503, json: { error: 'busy' } }));
  await page.goto(server.url);
  // The aliases that load at start raise the version once by themselves.
  await page.waitForFunction(() => typeof current !== 'undefined' && current && !document.body.classList.contains('app-loading') && aliasVersion173 > 0);
  await page.evaluate(() => goto('records'));
  await page.locator('#searchInput').focus();
  await page.waitForFunction(() => !searchDataPending198);
  const before = await page.evaluate(() => aliasVersion173), first = requests;
  await page.locator('#searchInput').pressSequentially('kick', { delay: 60 });
  await page.waitForFunction(() => list.length && list.length < 100);
  assert.equal(await page.evaluate(() => aliasVersion173), before, 'a failed load must not reset the index');
  assert.equal(requests, first, 'a failed load is not repeated at every key');
  await page.close();
  console.log('PASS search-first-query: complete first results, no changes afterwards, honest notes while loading, quiet failures.');
} finally {
  await browser.close();
  await server.close();
}
