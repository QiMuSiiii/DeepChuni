import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import { gzipSync } from 'node:zlib';
import { chromium } from 'playwright';
import worker from '../worker/index.js';
import { localDB } from '../scripts/local-db.mjs';

const ARTIFACT_DIR = 'C:/Users/Cheems/.gemini/antigravity/brain/5a08d48e-911b-4f08-8e24-89ab9271cb80/v198_verify';
fs.mkdirSync(ARTIFACT_DIR, { recursive: true });

const DB = localDB(':memory:');
const r2Store = new Map();
const mockR2 = {
  async get(key) {
    const item = r2Store.get(key);
    if (!item) return null;
    return {
      httpMetadata: item.httpMetadata,
      arrayBuffer: async () => item.bytes.buffer.slice(item.bytes.byteOffset, item.bytes.byteOffset + item.bytes.byteLength)
    };
  },
  async put(key, val, opts = {}) {
    const bytes = val instanceof Uint8Array ? val : new Uint8Array(val);
    r2Store.set(key, { bytes, httpMetadata: opts.httpMetadata || {} });
  }
};

const env = {
  DB,
  SOCIAL_IMAGES: mockR2,
  DATA_KEY: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
  PASSWORD_PEPPER: 'test-pepper-v198',
  PUBLIC_ORIGIN: 'https://deepchuni.xyz',
  ADMIN_TOKEN: 'v198-admin-tok-test'
};
const pendingWaitUntil = [];
const ctx = {
  waitUntil(p) {
    pendingWaitUntil.push(Promise.resolve(p).catch(() => {}));
  }
};

// ============================================================================
// 1. Build Metadata, Split Theme CSS, Lazy ESM Chunks & 103 Early Hints
// ============================================================================
const buildInfo = await (await worker.fetch(new Request('https://deepchuni.xyz/api/build'), env, ctx)).json();
assert.ok(/^v19[89]|^v2\d\d/.test(buildInfo.version), `Expected v198+ build, got ${buildInfo.version}`);
assert.ok(Object.keys(buildInfo.themeCssRevs || {}).length >= 14, 'Expected 14 split stylesheets');
assert.ok(Object.keys(buildInfo.chunkJsRevs || {}).length >= 8, 'Expected 8 lazy ESM JS chunks');

{
  const cssRes = await worker.fetch(new Request(`https://deepchuni.xyz/app.css?v=${buildInfo.cssRevision}`), env, ctx);
  const cssBuf = Buffer.from(await cssRes.arrayBuffer());
  const cssGz = gzipSync(cssBuf).length;
  assert.ok(cssGz < 250 * 1024, `Core app.css gzip should be well below 250KB, got ${(cssGz / 1024).toFixed(1)}KB`);

  const jsRes = await worker.fetch(new Request(`https://deepchuni.xyz/app.js?v=${buildInfo.appRevision}`), env, ctx);
  const jsBuf = Buffer.from(await jsRes.arrayBuffer());
  assert.ok(jsBuf.length < 1650 * 1024, `Core app.js raw should be reduced (<1650KB), got ${(jsBuf.length / 1024).toFixed(1)}KB`);

  const homeDefault = await worker.fetch(new Request('https://deepchuni.xyz/'), env, ctx);
  const linkDefault = homeDefault.headers.get('Link') || '';
  assert.match(linkDefault, /<\/app\.css\?v=[^>]+>; rel=preload; as=style/);
  assert.match(linkDefault, /<\/app\.js\?v=[^>]+>; rel=preload; as=script/);
  const htmlDefault = await homeDefault.text();
  assert.ok(!htmlDefault.includes('id="artThemeCss198"'), 'Default X-VERSE-X does not inject extra theme CSS');

  const homeStar = await worker.fetch(
    new Request('https://deepchuni.xyz/', {
      headers: { Cookie: 'chuni_art_theme=star' }
    }),
    env,
    ctx
  );
  const linkStar = homeStar.headers.get('Link') || '';
  assert.match(linkStar, /<\/theme-css\/star\.css\?v=[^>]+>; rel=preload; as=style/);
  const htmlStar = await homeStar.text();
  assert.match(htmlStar, /id="artThemeCss198" href="\/theme-css\/star\.css\?v=/);

  const homeClean = await worker.fetch(
    new Request('https://deepchuni.xyz/', {
      headers: { Cookie: 'chuni_ui_style=clean; chuni_clean_scheme=dark' }
    }),
    env,
    ctx
  );
  const linkClean = homeClean.headers.get('Link') || '';
  assert.match(linkClean, /<\/theme-css\/clean\.css\?v=[^>]+>; rel=preload; as=style/);
  const htmlClean = await homeClean.text();
  assert.match(htmlClean, /id="cleanUiCss198" href="\/theme-css\/clean\.css\?v=/);

  const starCss = await worker.fetch(new Request(`https://deepchuni.xyz/theme-css/star.css?v=${buildInfo.themeCssRevs.star}`), env, ctx);
  assert.equal(starCss.status, 200);
  assert.match(starCss.headers.get('Cache-Control') || '', /immutable/);
  assert.ok((await starCss.text()).length > 10000);

  const insightsChunk = await worker.fetch(new Request(`https://deepchuni.xyz/chunks/insights198.js?v=${buildInfo.chunkJsRevs.insights198}`), env, ctx);
  assert.equal(insightsChunk.status, 200);
  assert.match(insightsChunk.headers.get('Content-Type') || '', /javascript/);

  const badCss = await worker.fetch(new Request('https://deepchuni.xyz/theme-css/doesnotexist.css'), env, ctx);
  assert.equal(badCss.status, 404);
  const badChunk = await worker.fetch(new Request('https://deepchuni.xyz/chunks/doesnotexist.js'), env, ctx);
  assert.equal(badChunk.status, 404);

  const swText = await (await worker.fetch(new Request('https://deepchuni.xyz/sw.js'), env, ctx)).text();
  assert.match(swText, /\/theme-css\//);
  assert.match(swText, /\/chunks\//);
}

// ============================================================================
// 2. sdvx.in R2 Lazy Write-Through + Circuit Breaker Unit Test
// ============================================================================
{
  const origFetch = globalThis.fetch;
  let fetchCount = 0;
  let mode = 'ok';
  // > 64 bytes fake WebP header so R2 write-through threshold (>64 bytes) passes
  const fakeWebp = new Uint8Array(128);
  fakeWebp.set([0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50]);
  globalThis.fetch = async (url, init) => {
    const s = String(url);
    if (s.includes('sdvx.in/chunithm/')) {
      fetchCount++;
      if (mode === 'ok') return new Response(fakeWebp, { status: 200, headers: { 'Content-Type': 'image/webp' } });
      return new Response('upstream error', { status: 502 });
    }
    return origFetch(url, init);
  };
  try {
    // 1st hit: origin fetch + R2 write-through
    const r1 = await worker.fetch(new Request('https://deepchuni.xyz/api/chart-layer/01/bg/01001bg.webp'), env, ctx);
    assert.equal(r1.status, 200);
    assert.equal(r1.headers.get('X-Chart-Source'), 'upstream');
    assert.equal(fetchCount, 1);
    await Promise.all(pendingWaitUntil.splice(0));
    assert.ok(r2Store.has('sdvxin-layers/01/bg/01001bg.webp'), 'Layer persisted in R2');

    // 2nd hit: served directly from R2 with ZERO upstream fetch!
    const r2 = await worker.fetch(new Request('https://deepchuni.xyz/api/chart-layer/01/bg/01001bg.webp'), env, ctx);
    assert.equal(r2.status, 200);
    assert.equal(r2.headers.get('X-Chart-Source'), 'r2');
    assert.equal(fetchCount, 1);

    // 4 consecutive upstream failures on uncached files -> trips circuit breaker
    mode = 'fail';
    for (let i = 1; i <= 4; i++) {
      const rf = await worker.fetch(new Request(`https://deepchuni.xyz/api/chart-layer/02/bg/0200${i}bg.webp`), env, ctx);
      assert.equal(rf.status, 502);
    }
    assert.equal(fetchCount, 5);
    // 5th call fast-fails immediately with 503 without touching upstream fetch!
    const rOpen = await worker.fetch(new Request('https://deepchuni.xyz/api/chart-layer/02/bg/02009bg.webp'), env, ctx);
    assert.equal(rOpen.status, 503);
    assert.equal(fetchCount, 5, 'Circuit breaker prevented upstream fetch');
  } finally {
    globalThis.fetch = origFetch;
    if (globalThis.__sdvxBreaker198) {
      globalThis.__sdvxBreaker198.fails = 0;
      globalThis.__sdvxBreaker198.openUntil = 0;
    }
  }
}

// ============================================================================
// 3. Real Browser E2E & Desktop/Mobile Visual Audit (Playwright Chromium)
// ============================================================================
const server = http.createServer(async (req, res) => {
  try {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = chunks.length ? Buffer.concat(chunks) : undefined;
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) {
      if (v != null) headers.set(k, Array.isArray(v) ? v.join(', ') : String(v));
    }
    const wReq = new Request(url.toString(), {
      method: req.method,
      headers,
      body: ['GET', 'HEAD'].includes(req.method || 'GET') ? undefined : body
    });
    const wRes = await worker.fetch(wReq, env, ctx);
    res.statusCode = wRes.status;
    wRes.headers.forEach((val, key) => {
      if (key.toLowerCase() === 'transfer-encoding') return;
      res.setHeader(key, val);
    });
    const outBuf = Buffer.from(await wRes.arrayBuffer());
    res.end(outBuf);
  } catch (err) {
    res.statusCode = 500;
    res.end(String(err?.stack || err));
  }
});

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const baseUrl = `http://127.0.0.1:${port}`;

let browser;
try {
  try {
    browser = await chromium.launch({ channel: 'chrome', headless: true });
  } catch {
    browser = await chromium.launch({ channel: 'msedge', headless: true });
  }

  // --- DESKTOP 1440x900 ---
  const dCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await dCtx.newPage();
  const consoleErrors = [];
  const pageErrors = [];
  const requestedPaths = [];
  page.on('console', m => {
    if (m.type() === 'error') {
      const txt = m.text();
      if (/status of 503 \(Service Unavailable\)/.test(txt)) return; // expected from mocked upstream fallback test
      consoleErrors.push(txt);
    }
  });
  page.on('pageerror', e => pageErrors.push(String(e)));
  page.on('request', req => {
    try { requestedPaths.push(new URL(req.url()).pathname); } catch {}
  });

  // Mock chart sheet SVG image so Chart Viewer loads deterministically offline
  const dummyChartSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1200"><rect width="800" height="1200" fill="#0b1224"/><g stroke="#38bdf8" stroke-width="2" opacity="0.45"><line x1="50" y1="0" x2="50" y2="1200"/><line x1="200" y1="0" x2="200" y2="1200"/><line x1="250" y1="0" x2="250" y2="1200"/><line x1="400" y1="0" x2="400" y2="1200"/><line x1="450" y1="0" x2="450" y2="1200"/><line x1="600" y1="0" x2="600" y2="1200"/><line x1="650" y1="0" x2="650" y2="1200"/><line x1="800" y1="0" x2="800" y2="1200"/></g><rect x="65" y="180" width="120" height="24" rx="6" fill="#ef4444"/><rect x="265" y="420" width="120" height="24" rx="6" fill="#f59e0b"/><rect x="465" y="760" width="120" height="24" rx="6" fill="#a855f7"/><text x="68" y="80" fill="#e2e8f0" font-family="sans-serif" font-size="24">CHUNITHM TEST CHART</text></svg>';
  await page.route('**/api/chart-sheet/**', route => route.fulfill({ status: 200, contentType: 'image/svg+xml', body: dummyChartSvg }));

  await page.goto(baseUrl + '/', { waitUntil: 'networkidle' });
  await page.waitForSelector('#profilePage .player-home');
  assert.equal(await page.locator('#profileInsightsBar198').count(), 0, 'Profile home stays clean after moving insights cards into Toolbox');

  // Assert lazy split on initial load!
  assert.ok(requestedPaths.includes('/app.css'), 'Core app.css loaded');
  assert.ok(requestedPaths.includes('/app.js'), 'Core app.js loaded');
  assert.ok(!requestedPaths.includes('/theme-css/star.css'), 'star.css NOT loaded on default theme');
  assert.ok(!requestedPaths.includes('/theme-css/arcade.css'), 'arcade.css NOT loaded on initial home');
  assert.ok(!requestedPaths.includes('/chunks/arcade.js'), 'arcade.js NOT loaded on initial home');
  assert.ok(!requestedPaths.includes('/chunks/mp.js'), 'mp.js NOT loaded on initial home');
  assert.ok(!requestedPaths.includes('/chunks/qqbot-render.js'), 'qqbot-render.js NOT loaded on home');
  assert.ok(!requestedPaths.includes('/chunks/insights198.js'), 'insights198.js NOT loaded on initial home');

  const noOverflowDesktop = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  assert.ok(noOverflowDesktop, 'Zero horizontal overflow on 1440px desktop');

  await page.screenshot({ path: `${ARTIFACT_DIR}/01_profile_home_desktop.png` });

  // 3A. Rating & OP Native Popover Transparency Cards
  await page.click('#ratingRuleBtn198');
  await page.waitForTimeout(160);
  const ratingPopVisible = await page.evaluate(() => {
    const el = document.getElementById('ratingRulePopover198');
    return el && el.matches(':popover-open, .\\:popover-open') && el.getBoundingClientRect().height > 100;
  });
  assert.ok(ratingPopVisible, 'Rating rule native popover opens cleanly');
  await page.click('#ratingRulePopover198 details summary');
  await page.waitForTimeout(100);
  await page.screenshot({ path: `${ARTIFACT_DIR}/02_rating_popover_desktop.png` });
  await page.click('#ratingRulePopover198 [data-close-pop198]');
  await page.waitForTimeout(120);

  await page.click('#opRuleBtn198');
  await page.waitForTimeout(140);
  const opPopVisible = await page.evaluate(() => {
    const el = document.getElementById('opRulePopover198');
    return el && el.matches(':popover-open, .\\:popover-open');
  });
  assert.ok(opPopVisible, 'OP rule native popover opens cleanly');
  await page.click('#opRulePopover198 [data-close-pop198]');

  // 3B. Dynamic Theme CSS Swap to STAR & Back to X-VERSE-X
  await page.evaluate(() => {
    localStorage.setItem('chuni-art-theme', 'star');
    applyVisualTheme();
  });
  await page.waitForFunction(() => !!document.getElementById('artThemeCss198')?.getAttribute('href')?.includes('/theme-css/star.css'));
  await page.waitForTimeout(260);
  assert.ok(requestedPaths.includes('/theme-css/star.css'), 'STAR theme CSS dynamically fetched on switch');
  await page.screenshot({ path: `${ARTIFACT_DIR}/03_star_theme_lazy_css_desktop.png` });
  await page.evaluate(() => {
    localStorage.setItem('chuni-art-theme', 'xvx');
    applyVisualTheme();
  });
  await page.waitForFunction(() => !document.getElementById('artThemeCss198'));

  // 3C. Upstream Degraded Fallback Banner (mocked failing sync)
  await page.route('**/api/sources/mock-down-198/sync', route => route.fulfill({
    status: 503,
    contentType: 'application/json',
    body: JSON.stringify({ error: '落雪上游维护中（503）', code: 'LXNS_NETWORK' })
  }));
  await page.evaluate(() => syncCloud('mock-down-198'));
  await page.waitForSelector('#upstreamDegradedBanner198', { timeout: 6000 });
  await page.screenshot({ path: `${ARTIFACT_DIR}/04_upstream_fallback_desktop.png` });
  await page.click('#upstreamDismissBtn198');

  // 3D. Attendance Sync Diff Report & 1080px Vertical Mobile Card (Lazy insights198 chunk via Toolbox)
  await page.evaluate(() => window.openAttendanceReport198());
  await page.waitForSelector('#attendanceDialog198[open]');
  assert.ok(requestedPaths.includes('/chunks/insights198.js'), 'insights198.js lazily loaded on click');
  await page.waitForSelector('#attPreviewHost198 img.insight198-preview-img', { timeout: 10000 });
  await page.click('#attToggleSim198');
  await page.waitForSelector('#attPreviewHost198 img.insight198-preview-img', { timeout: 10000 });
  const attImgInfo = await page.evaluate(() => {
    const img = document.querySelector('#attPreviewHost198 img');
    return img ? { w: img.naturalWidth, h: img.naturalHeight, dlEnabled: !document.getElementById('attDownloadBtn198')?.disabled } : null;
  });
  assert.ok(attImgInfo && attImgInfo.w === 1080 && attImgInfo.h >= 1000 && attImgInfo.dlEnabled, `Expected 1080px vertical attendance card, got ${JSON.stringify(attImgInfo)}`);
  await page.screenshot({ path: `${ARTIFACT_DIR}/05_attendance_report_desktop.png` });
  await page.click('#attendanceDialog198 button[value="close"]');

  // 3E. Unchoke Blood-Pressure Board & Exact Ideal B50 Simulator
  // Inject realistic unchoke demo scores (寸止鸟加 1,008,880, 寸止鸟 1,007,380, 准理论名刀 1,009,910) so all buckets are exercised!
  await page.evaluate(() => {
    const sampleCharts = (Array.isArray(rows) ? rows : []).filter(r => r.level_index === 3 && Number.isFinite(r.constant) && r.constant >= 14.0).slice(0, 6);
    if (current && Array.isArray(current.scores) && sampleCharts.length >= 4) {
      const inject = [
        { id: sampleCharts[0].id, level_index: 3, score: 1008880, full_combo: 'fullcombo' },
        { id: sampleCharts[1].id, level_index: 3, score: 1007380, full_combo: '' },
        { id: sampleCharts[2].id, level_index: 3, score: 1009910, full_combo: 'alljustice' },
        { id: sampleCharts[3].id, level_index: 3, score: 1008620, full_combo: '' }
      ];
      const nextScores = current.scores.map(x => ({ ...x }));
      for (const sc of inject) {
        const idx = nextScores.findIndex(x => Number(x.id) === Number(sc.id) && Number(x.level_index) === Number(sc.level_index));
        if (idx >= 0) nextScores[idx] = { ...nextScores[idx], ...sc };
        else nextScores.push(sc);
      }
      current.scores = nextScores;
      if (typeof setRows === 'function') setRows();
    }
  });
  await page.evaluate(() => window.openUnchokeBoard198());
  await page.waitForSelector('#unchokeDialog198[open]');
  const unchokeCheck = await page.evaluate(() => {
    const a = window.DeepChuniInsights198.computeUnchokeAnalysis();
    return {
      all: a.counts.all,
      sssp: a.counts.near_sssp,
      sss: a.counts.near_sss,
      lamp: a.counts.near_lamp,
      actualRt: a.sims.unchoke_all.actualRating,
      idealRt: a.sims.unchoke_all.idealRating,
      opGain: a.sims.unchoke_all.opGain
    };
  });
  assert.ok(unchokeCheck.sssp >= 2 && unchokeCheck.sss >= 1 && unchokeCheck.lamp >= 1, `Expected all unchoke buckets populated: ${JSON.stringify(unchokeCheck)}`);
  assert.ok(unchokeCheck.idealRt >= unchokeCheck.actualRt, 'Ideal B50 rating must be >= actual rating');

  // Test batch add to Todo & 1080px Unchoke comparison card generation
  await page.click('#ucBatchTodoBtn198');
  await page.waitForTimeout(160);
  await page.screenshot({ path: `${ARTIFACT_DIR}/06_unchoke_ideal_b50_desktop.png` });
  await page.click('#ucExportPosterBtn198');
  await page.waitForSelector('#ucPosterHost198 img.insight198-preview-img', { timeout: 10000 });
  const ucImgW = await page.evaluate(() => document.querySelector('#ucPosterHost198 img')?.naturalWidth || 0);
  assert.equal(ucImgW, 1080, 'Unchoke self-roast comparison poster must be 1080px wide');
  await page.screenshot({ path: `${ARTIFACT_DIR}/06b_unchoke_poster_desktop.png` });
  await page.click('#unchokeDialog198 button[value="close"]');

  // 3F. Chart Viewer Study Workshop + #study=... URL Hash Share Round-Trip (Lazy arcade chunk)
  await page.evaluate(() => window.DeepChuniArcade151?.openChartViewer?.());
  await page.waitForSelector('#chartViewerDialog152[open]');
  await page.waitForSelector('#cvStudyPanel198', { timeout: 10000 });
  assert.ok(requestedPaths.includes('/chunks/arcade.js'), 'arcade.js lazily loaded when opening Chart Viewer');
  assert.ok(requestedPaths.includes('/theme-css/arcade.css'), 'arcade.css lazily loaded when opening Chart Viewer');
  await page.waitForSelector('#cvViewport152 img.cv151-sheet-media', { timeout: 8000 });
  await page.click('#cvStudyJumpBtn198');
  await page.fill('#cvStudyLabel198', '48小节交差纵连');
  await page.selectOption('#cvStudyTag198', '交差');
  await page.fill('#cvStudyNote198', '右手跨左侧接蓝条，左手固定双押');
  await page.click('#cvStudyAddForm198 button[type="submit"]');
  await page.waitForSelector('#cvStudyList198 .cv198-bm-item');
  const shareUrl = await page.evaluate(() => document.getElementById('cvStudyShareUrl198')?.textContent?.trim() || '');
  assert.ok(shareUrl.includes('#study='), `Expected #study= share URL, got ${shareUrl}`);
  await page.screenshot({ path: `${ARTIFACT_DIR}/07_chart_study_workshop_desktop.png` });

  // Open fresh tab with the generated #study= hash and verify auto-open & bookmark import!
  const hashPart = shareUrl.slice(shareUrl.indexOf('#study='));
  const sharePage = await dCtx.newPage();
  await sharePage.route('**/api/chart-sheet/**', route => route.fulfill({ status: 200, contentType: 'image/svg+xml', body: dummyChartSvg }));
  await sharePage.goto(baseUrl + '/' + hashPart, { waitUntil: 'networkidle' });
  await sharePage.waitForSelector('#chartViewerDialog152[open]', { timeout: 10000 });
  await sharePage.waitForSelector('#cvSaveImported198', { timeout: 10000 });
  const importedText = await sharePage.textContent('#cvStudyList198');
  assert.match(importedText || '', /48小节交差纵连/);
  assert.match(importedText || '', /右手跨左侧接蓝条/);
  await sharePage.close();

  // 3G. Headless /qq-bot/render auto-loads qqbot-render lazy chunk
  const qqPage = await dCtx.newPage();
  const qqReqs = [];
  qqPage.on('request', r => { try { qqReqs.push(new URL(r.url()).pathname); } catch {} });
  await qqPage.goto(baseUrl + '/qq-bot/render', { waitUntil: 'networkidle' });
  await qqPage.waitForFunction(() => typeof window.qq150BrowserRender === 'function', { timeout: 8000 });
  assert.ok(qqReqs.includes('/chunks/qqbot-render.js'), '/qq-bot/render lazily loads /chunks/qqbot-render.js');
  await qqPage.close();

  assert.equal(pageErrors.length, 0, `Unexpected desktop pageerrors: ${pageErrors.join('; ')}`);
  assert.equal(consoleErrors.length, 0, `Unexpected desktop console errors: ${consoleErrors.join('; ')}`);
  await dCtx.close();

  // --- MOBILE 390x844 ---
  const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const mPage = await mCtx.newPage();
  const mErrors = [];
  mPage.on('pageerror', e => mErrors.push(String(e)));
  await mPage.route('**/api/chart-sheet/**', route => route.fulfill({ status: 200, contentType: 'image/svg+xml', body: dummyChartSvg }));
  await mPage.goto(baseUrl + '/', { waitUntil: 'networkidle' });
  await mPage.waitForSelector('#profilePage .player-home');
  const noOverflowMobile = await mPage.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  assert.ok(noOverflowMobile, 'Zero horizontal overflow on 390px mobile profile');
  await mPage.screenshot({ path: `${ARTIFACT_DIR}/08_profile_insights_mobile.png` });

  await mPage.evaluate(() => window.openUnchokeBoard198());
  await mPage.waitForSelector('#unchokeDialog198[open]');
  await mPage.screenshot({ path: `${ARTIFACT_DIR}/09_unchoke_mobile.png` });
  await mPage.click('#unchokeDialog198 button[value="close"]');

  await mPage.evaluate(() => window.DeepChuniArcade151?.openChartViewer?.());
  await mPage.waitForSelector('#cvStudyPanel198', { timeout: 10000 });
  await mPage.click('#cvStudyJumpBtn198');
  await mPage.waitForTimeout(200);
  await mPage.screenshot({ path: `${ARTIFACT_DIR}/10_chart_study_mobile.png` });

  assert.equal(mErrors.length, 0, `Unexpected mobile pageerrors: ${mErrors.join('; ')}`);
  await mCtx.close();

  console.log('PASS v198: split CSS/JS, Early Hints, sdvx.in R2+breaker, native popovers, Attendance 1080px card, Unchoke Ideal B50, Chart Study #study round-trip, /qq-bot/render chunk, and 10 desktop/mobile screenshots!');
} finally {
  if (browser) await browser.close();
  server.close();
}
