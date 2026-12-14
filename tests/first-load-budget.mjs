// First-load network & payload budget oracle (U-5 / W-P1).
// Opens a cold guest session at `/` and waits through a 3.5s idle window so eager
// idle preloads (requestIdleCallback / setTimeout) are also captured.
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';

// Budgets (tightened as U-5 PR-A / PR-B / PR-C land)
const BUDGET = {
  maxRequests: 32,
  maxTotalRawKB: 7200,
  maxTotalBrKB: 1900,
  maxAppJsRawKB: 2100,
  maxAppJsBrKB: 540,
  forbidOnBoot: [/^\/api\/community\/chunirec/, /^\/api\/catalog\?fast=1/]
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
  page.on('pageerror', e => pageErrors.push(e.message));
  page.on('response', async res => {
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
  });

  await page.goto(server.url, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => typeof current !== 'undefined' && current && queryCatalog && !queryBusy, { timeout: 15000 });
  // Wait through idle window so requestIdleCallback / setTimeout preloads are observed
  await page.waitForTimeout(3500);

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

  for (const rx of BUDGET.forbidOnBoot) {
    const hit = entries.find(e => rx.test(e.path));
    assert.equal(hit, undefined, `Forbidden first-load request matched ${rx}: ${hit?.path}`);
  }

  console.log('PASS first-load-budget:', JSON.stringify(summary, null, 2));
} finally {
  await browser.close();
  await server.close();
}
