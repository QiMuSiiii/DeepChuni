// The FC and FULL CHAIN filters of the score list, on known scores.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';

const server = await previewServer(), browser = await chromium.launch({ channel: 'chrome', headless: true }), errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(server.url);
  await page.waitForFunction(() => typeof current !== 'undefined' && current?.demoScope && queryCatalog && !queryBusy && rows.length > 100);

  // Inject rich local test scores into current.scores and rebuild via setRows() so FC/AJ/AJC and FCH 铂/金 + multi-page pagination all work through the genuine data pipeline!
  await page.evaluate(() => {
    const masCharts = charts.filter(c => c.level_index === 3).slice(0, 140);
    const mockScores = masCharts.map((c, idx) => ({
      id: c.id,
      level_index: 3,
      score: idx % 10 === 0 ? 1010000 : (idx % 4 === 0 ? 1009200 : (idx % 2 === 0 ? 1007900 : 1004500)),
      full_combo: idx % 10 === 0 ? 'alljusticecritical' : (idx % 4 === 0 ? 'alljustice' : (idx % 2 === 0 ? 'fullcombo' : null)),
      full_chain: idx % 5 === 0 ? 'fullchain' : (idx % 3 === 0 ? 'fullchain2' : null)
    }));
    current = { ...current, sourceId: 'filter-player-src', key: 'filter-player-src', empty: false, scores: mockScores, meta: { ...(current.meta || {}), provider: '落雪 LXNS' } };
    if (typeof setRows === 'function') setRows();
    tab = 'records';
    page = 1;
    render();
  });

  const desktopFilters = page.locator('#filterCollapseBtn');
  if (await desktopFilters.isVisible() && await desktopFilters.getAttribute('aria-expanded') === 'false') {
    await desktopFilters.click();
  }
  const comboFilter = page.locator('#fcFilterGroup222 input[value="alljustice"]');
  const comboFold = comboFilter.locator('xpath=ancestor::details[not(@open)]/summary');
  if (await comboFold.count()) await comboFold.click();
  await comboFilter.waitFor();
  await page.waitForSelector('#fchFilterGroup222 input[value="fullchain"]');
  await page.waitForSelector('.pager-bar222');

  // Test LXNS FC & FCH filters
  const filterCounts = await page.evaluate(() => {
    const check = (sel, val) => {
      const el = document.querySelector(`${sel} input[value="${val}"]`);
      el.checked = true;
      el.dispatchEvent(new Event('change', { bubbles: true }));
    };
    const clearAll = () => {
      document.querySelectorAll('#fcFilterGroup222 input, #fchFilterGroup222 input').forEach(i => { i.checked = false; });
      render();
    };
    clearAll();
    check('#fcFilterGroup222', 'alljusticecritical');
    const ajcN = structural().filter(listFilter).length;
    clearAll();
    check('#fchFilterGroup222', 'fullchain'); // 铂
    const platN = structural().filter(listFilter).length;
    const platChips = [...document.querySelectorAll('#selectedFilters span, #conditionChips .chip')].map(c => c.textContent.trim());
    clearAll();
    check('#fchFilterGroup222', 'fullchain2'); // 金
    const goldN = structural().filter(listFilter).length;
    clearAll();
    return { ajcN, platN, goldN, platChips };
  });
  assert.equal(filterCounts.ajcN, 14, 'AJC filter matches exactly 14 charts, got ' + filterCounts.ajcN);
  assert.equal(filterCounts.platN, 28, 'FCH 铂 (fullchain) matches exactly 28 charts, got ' + filterCounts.platN);
  assert.equal(filterCounts.goldN, 37, 'FCH 金 (fullchain2) matches exactly 37 charts, got ' + filterCounts.goldN);
  assert.ok(filterCounts.platChips.some(t => /FULL CHAIN:\s*铂/.test(t)), 'chip displays FULL CHAIN: 铂: ' + JSON.stringify(filterCounts.platChips));
  assert.deepEqual(errors, []);
  console.log('PASS full-chain-filter-browser: ALL JUSTICE CRITICAL, platinum and gold FULL CHAIN each list exactly their charts.');
} finally {
  await browser.close();
  await server.close();
}
