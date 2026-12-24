// First-load network & payload budget oracle (U-5 / W-P1).
// Opens a cold guest session at `/` and waits through a 3.5s idle window so eager
// idle preloads (requestIdleCallback / setTimeout) are also captured.
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';

// Budgets (tightened as U-5 PR-A / PR-B / PR-C land)
const BUDGET = {
  maxRequests: 26,
  maxTotalRawKB: 5950,
  maxTotalBrKB: 1500,
  maxAppJsRawKB: 1410,
  maxAppJsBrKB: 360,
  maxAppCssRawKB: 1640,
  maxAppCssBrKB: 226,
  forbidOnBoot: [
    /^\/chunks\/annual-report\.js/,
    /^\/theme-css\/annual-report\.css/,
    /^\/api\/community\/chunirec/,
    /^\/api\/catalog\?fast=1/,
    /^\/chunks\/pinyin\.js/,
    /^\/chunks\/creator-search\.js/,
    /^\/chunks\/export\.js/,
    /^\/chunks\/community\.js/,
    /^\/chunks\/tools\.js/,
    /^\/chunks\/import\.js/,
    /^\/chunks\/rich-text-editor\.js/,
    /^\/api\/pinyin/,
    /^\/api\/fitted-constants/
  ]
};

const server = await previewServer();
const browser = await chromium.launch({
  channel: process.env.CHROMIUM_CHANNEL || (process.platform === 'win32' ? 'chrome' : undefined),
  headless: true
});

try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const pageErrors = [];
  const entries = [];
  const pendingReads = [];
  page.on('pageerror', e => pageErrors.push(e.message));
  page.on('response', res => {
    const task = (async () => {
      try {
        const url = new URL(res.url());
        if (url.origin !== server.url) return;
        const body = await res.body().catch(() => Buffer.alloc(0));
        const rawBytes = body.length;
        const brBytes = rawBytes > 0 ? zlib.brotliCompressSync(body, {
          params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 }
        }).length : 0;
        entries.push({
          path: url.pathname + url.search,
          pathname: url.pathname,
          status: res.status(),
          rawKB: Number((rawBytes / 1024).toFixed(1)),
          brKB: Number((brBytes / 1024).toFixed(1))
        });
      } catch {}
    })();
    pendingReads.push(task);
  });

  await page.goto(server.url, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => typeof current !== 'undefined' && current && queryCatalog && !queryBusy, { timeout: 15000 });
  // Wait through idle window so requestIdleCallback / setTimeout preloads are observed
  await page.waitForTimeout(3500);
  await Promise.all(pendingReads);

  assert.deepEqual(pageErrors, [], 'No page errors on first load: ' + pageErrors.join('; '));

  const totalRawKB = Number(entries.reduce((s, e) => s + e.rawKB, 0).toFixed(1));
  const totalBrKB = Number(entries.reduce((s, e) => s + e.brKB, 0).toFixed(1));
  const appJs = entries.find(e => e.pathname === '/app.js');
  const appCss = entries.find(e => e.pathname === '/app.css');

  const summary = {
    requests: entries.length,
    totalRawKB,
    totalBrKB,
    appJsRawKB: appJs?.rawKB ?? 0,
    appJsBrKB: appJs?.brKB ?? 0,
    appCssRawKB: appCss?.rawKB ?? 0,
    appCssBrKB: appCss?.brKB ?? 0,
    topRequests: [...entries].sort((a, b) => b.brKB - a.brKB).slice(0, 15)
  };
  console.log('first-load-budget summary:', JSON.stringify(summary, null, 2));

  assert.ok(entries.length <= BUDGET.maxRequests, `Request count ${entries.length} > budget ${BUDGET.maxRequests}`);
  assert.ok(totalRawKB <= BUDGET.maxTotalRawKB, `Total raw ${totalRawKB}KB > budget ${BUDGET.maxTotalRawKB}KB`);
  assert.ok(totalBrKB <= BUDGET.maxTotalBrKB, `Total br ${totalBrKB}KB > budget ${BUDGET.maxTotalBrKB}KB`);
  assert.ok(summary.appJsRawKB <= BUDGET.maxAppJsRawKB, `/app.js raw ${summary.appJsRawKB}KB > budget ${BUDGET.maxAppJsRawKB}KB`);
  assert.ok(summary.appJsBrKB <= BUDGET.maxAppJsBrKB, `/app.js br ${summary.appJsBrKB}KB > budget ${BUDGET.maxAppJsBrKB}KB`);
  assert.ok(summary.appCssRawKB > 0 && summary.appCssRawKB <= BUDGET.maxAppCssRawKB, `/app.css raw ${summary.appCssRawKB}KB > budget ${BUDGET.maxAppCssRawKB}KB`);
  assert.ok(summary.appCssBrKB > 0 && summary.appCssBrKB <= BUDGET.maxAppCssBrKB, `/app.css br ${summary.appCssBrKB}KB > budget ${BUDGET.maxAppCssBrKB}KB`);

  for (const rx of BUDGET.forbidOnBoot) {
    const hit = entries.find(e => rx.test(e.path));
    assert.equal(hit, undefined, `Forbidden first-load request matched ${rx}: ${hit?.path}`);
  }

  // The status answer carries the announcement revision, so the revision check must not ask again.
  assert.equal(entries.filter(e => e.pathname === '/api/notifications/status').length, 1, 'The notification status must be requested once');

  // Verify single-catalog CN boot preserved WORLD'S END catalog & demo WE scores
  const weInfo = await page.evaluate(() => ({
    hasWeList: Array.isArray(queryCatalog?.worldsEndSongs) && queryCatalog.worldsEndSongs.length >= 50,
    demoWeScores: (current?.scores || []).filter(s => s.level_index === 5).length
  }));
  assert.equal(weInfo.hasWeList, true, 'Default CN boot must retain worldsEndSongs: ' + JSON.stringify(weInfo));
  assert.ok(weInfo.demoWeScores > 0, 'Demo account must retain WE scores on single-catalog boot: ' + JSON.stringify(weInfo));

  // Verify on-demand pinyin loading when focusing search input
  await page.evaluate(() => document.querySelector('.tab[data-tab="records"]')?.click());
  await page.locator('#searchInput').waitFor({ state: 'visible', timeout: 8000 });
  await page.locator('#searchInput').focus();
  await page.waitForFunction(() => Boolean(globalThis.pinyinPro?.pinyin) && Object.keys(pinyinData || {}).length > 0, { timeout: 10000 });
  await Promise.all(pendingReads);
  assert.ok(entries.some(e => e.pathname === '/chunks/pinyin.js'), 'Focusing #searchInput must load /chunks/pinyin.js on demand');
  assert.ok(entries.some(e => e.pathname === '/api/pinyin'), 'Focusing #searchInput must load /api/pinyin on demand');

  // Verify on-demand chunirec loading & single unified request across community tab + insight advice
  const chunirecBefore = entries.filter(e => e.pathname === '/api/community/chunirec').length;
  assert.equal(chunirecBefore, 0, 'chunirec must not be loaded before opening stats/advice');
  await page.evaluate(() => document.querySelector('.tab[data-tab="community"]')?.click());
  await page.waitForFunction(() => Boolean(chunirecData), { timeout: 10000 });
  await page.evaluate(() => openRecommendations('op'));
  await page.waitForFunction(() => Boolean(insightStatsIndex), { timeout: 10000 });
  const chunirecHits = entries.filter(e => e.pathname === '/api/community/chunirec');
  assert.equal(chunirecHits.length, 1, 'chunirec must be fetched only once across community + insightStats: ' + JSON.stringify(chunirecHits));
  assert.match(chunirecHits[0].path, /\?v=/, 'chunirec request must use versioned ?v= URL');

  assert.deepEqual(pageErrors, [], 'No page errors during on-demand checks: ' + pageErrors.join('; '));
  console.log('PASS first-load-budget:', JSON.stringify(summary, null, 2));
} finally {
  await browser.close();
  await server.close();
}
