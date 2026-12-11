import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
import path from 'node:path';
import worker from '../worker/index.js';
import { previewServer } from './preview-server.mjs';

const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright'));
} catch {
  ({ chromium } = require(path.resolve('.work/tooling76/node_modules/playwright')));
}

// 1. HTTP Cache-Control and revision header checks
{
  const buildRes = await worker.fetch(new Request('https://v85.test/api/build'));
  assert.equal(buildRes.status, 200);
  const buildInfo = await buildRes.json();
  assert.equal(buildInfo.version, JSON.parse(await fs.readFile('VERSION.json','utf8')).version);

  const html = await (await worker.fetch(new Request('https://v85.test/'))).text();
  assert.ok(html.includes('/app.js?v=' + buildInfo.appRevision));

  const appVersioned = await worker.fetch(new Request('https://v85.test/app.js?v=' + buildInfo.appRevision));
  assert.equal(appVersioned.headers.get('cache-control'), 'public, max-age=31536000, immutable');

  const appUnversioned = await worker.fetch(new Request('https://v85.test/app.js'));
  assert.match(appUnversioned.headers.get('cache-control') || '', /no-store/);

  const appMismatch = await worker.fetch(new Request('https://v85.test/app.js?v=stale'));
  assert.match(appMismatch.headers.get('cache-control') || '', /no-store/);

  const qRes = await worker.fetch(new Request('https://v85.test/api/catalog/query?region=jp&version=XVX'));
  assert.match(qRes.headers.get('cache-control') || '', /public, max-age=300|no-cache/);

  const qRev = await worker.fetch(new Request('https://v85.test/api/catalog/query?region=jp&version=XVX&rev=1'));
  assert.match(qRev.headers.get('cache-control') || '', /public, max-age=300/);

  const cRes = await worker.fetch(new Request('https://v85.test/api/catalog?fast=1'));
  assert.match(cRes.headers.get('cache-control') || '', /public, max-age=60/);

  const aRes = await worker.fetch(new Request('https://v85.test/api/aliases'));
  // v222: aliases use a 120 s TTL with stale-while-revalidate (src/server.js aliases route).
  assert.match(aRes.headers.get('cache-control') || '', /public, max-age=120, stale-while-revalidate=1800/);
}

// 2. Browser runtime, O(1) OP parity, GPU compositor, viewport pausing & screenshot capture
const outDir = path.resolve('.work/validation/'+JSON.parse(await fs.readFile('VERSION.json','utf8')).version+'/compatibility/v85');
await fs.mkdir(outDir, { recursive: true });

const server = await previewServer();
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const errors = [];

try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push('console: ' + msg.text()); });

  await page.goto(server.url, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => typeof current !== 'undefined' && current?.demoScope && typeof queryCatalog !== 'undefined' && !queryBusy);
  await page.selectOption('#guestDemoPreset', 'sample-rainbow');
  await page.waitForTimeout(200);

  // Verify O(1) OP helpers parity against brute-force reference + speed
  const opBench = await page.evaluate(() => {
    const sample = [];
    for (let sid = 1; sid <= 1000; sid++) {
      sample.push({ id: sid, level_index: 2, op: 80 + (sid % 11), constVal: 13.5, maxOp: 100, opLocked: false, title: 'S' + sid });
      sample.push({ id: sid, level_index: 3, op: sid % 5 === 0 ? 79 : 84, constVal: 14.5, maxOp: 110, opLocked: false, title: 'S' + sid });
      sample.push({ id: sid, level_index: 4, op: sid % 7 === 0 ? 78 : 85, constVal: 15.0, maxOp: 120, opLocked: sid % 13 === 0, title: 'S' + sid });
    }
    const bruteCounted = (r, all) => {
      const same = all.filter(x => x && x.id === r.id && isPlayerOPChart(x) && !x.opLocked);
      const maxOP = Math.max(0, ...same.map(x => Number.isFinite(x.op) ? x.op : 0));
      const chosen=same.sort((a,b)=>b.op-a.op||b.maxOp-a.maxOp||b.level_index-a.level_index)[0];return chosen?.level_index===r.level_index;
    };
    const paritySamples = [];
    for (const idx of [12, 13, 18, 19, 20, 38]) {
      const r = sample[idx];
      paritySamples.push({
        sid: r.id,
        lvl: r.level_index,
        inv: detectScoreInversion(r, sample)?.type || null,
        counted: isChartCountedInPlayerOP(r, sample),
        expectedCounted: (!isPlayerOPChart(r) || r.opLocked) ? false : bruteCounted(r, sample)
      });
    }
    // Production always passes the global `rows`, which takes the cached O(1) path
    // (getRowsDerived104); time that path, then restore the page's rows.
    const savedRows = rows;
    rows = sample;
    const t0 = performance.now();
    let cnt = 0, invCount = 0;
    try {
      for (let i = 0; i < rows.length; i++) {
        if (isChartCountedInPlayerOP(rows[i], rows)) cnt++;
        if (detectScoreInversion(rows[i], rows)) invCount++;
      }
    } finally { rows = savedRows; }
    const elapsedMs = +(performance.now() - t0).toFixed(2);
    return { paritySamples, cnt, invCount, elapsedMs, perf85: window.__perf85 ? window.__perf85.version : null };
  });
  assert.equal(opBench.perf85, 'v85');
  assert.ok(opBench.elapsedMs < 50, `Expected 3000-chart OP sweep < 50ms, got ${opBench.elapsedMs}ms`);
  assert.ok(opBench.invCount > 100);
  for (const s of opBench.paritySamples) assert.equal(s.counted, s.expectedCounted);
  assert.equal(opBench.paritySamples.find(s => s.sid === 5 && s.lvl === 2)?.inv, 'exp_over_mas');
  assert.equal(opBench.paritySamples.find(s => s.sid === 5 && s.lvl === 3)?.inv, 'exp_over_mas');
  assert.equal(opBench.paritySamples.find(s => s.sid === 7 && s.lvl === 4)?.inv, 'mas_over_ult');

  const inspectDom = () => page.evaluate(() => {
    const vh = window.innerHeight;
    let backdropInViewport = 0;
    for (const el of document.querySelectorAll('*')) {
      if (el.offsetParent === null && getComputedStyle(el).position !== 'fixed') continue;
      const cs = getComputedStyle(el);
      const bf = cs.backdropFilter || cs.webkitBackdropFilter || '';
      if (bf && bf !== 'none') {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < vh) backdropInViewport++;
      }
    }
    const hdrBf = getComputedStyle(document.querySelector('header')).backdropFilter || getComputedStyle(document.querySelector('header')).webkitBackdropFilter;
    const qcBf = getComputedStyle(document.querySelector('#constantTools')).backdropFilter || getComputedStyle(document.querySelector('#constantTools')).webkitBackdropFilter;
    const sceneContain = getComputedStyle(document.querySelector('.xvx-scene')).contain;
    return {
      overflowX: Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth)),
      backdropInViewport,
      hdrBf,
      qcBf,
      sceneContain,
      perfStats: window.__perf85.stats()
    };
  });

  const dProfile = await inspectDom();
  assert.equal(dProfile.overflowX, 0);
  // v101 (src/performance101.css) removed backdrop blur from header / filter strip / dialogs for performance.
  assert.equal(dProfile.hdrBf, 'none');
  assert.equal(dProfile.qcBf, 'none');
  // v164 (src/polish164.css) relaxed strict to `layout paint style`, reported as 'content'.
  assert.equal(dProfile.sceneContain, 'content');
  assert.ok(dProfile.backdropInViewport <= 6, `Desktop profile backdropInViewport=${dProfile.backdropInViewport}`);
  const desktopFooter = await page.evaluate(() => {
    const id = document.querySelector('.footer-identity');
    const div = document.querySelector('.footer-identity > div');
    const acts = document.querySelector('.footer-actions');
    const ft = document.querySelector('.site-footer');
    return {
      footerW: ft ? Math.round(ft.getBoundingClientRect().width) : 0,
      idW: id ? Math.round(id.getBoundingClientRect().width) : 0,
      idDivH: div ? Math.round(div.getBoundingClientRect().height) : 0,
      actsW: acts ? Math.round(acts.getBoundingClientRect().width) : 0
    };
  });
  assert.ok(desktopFooter.idW > 300, `Desktop .footer-identity width too narrow: ${JSON.stringify(desktopFooter)}`);
  assert.ok(desktopFooter.idDivH > 0 && desktopFooter.idDivH < 140, `Desktop .footer-identity text wrapped vertically: ${JSON.stringify(desktopFooter)}`);

  const toolboxBench = await page.evaluate(async () => {
    const closeDlg = id => { const d = document.getElementById(id); if (d && d.open) d.close(); };
    const measureClick = async (btnSel, resSel, dialogId) => {
      const t0 = performance.now();
      document.querySelector(btnSel).click();
      const syncMs = +(performance.now() - t0).toFixed(2);
      const deadline = performance.now() + 2500;
      while (performance.now() < deadline) {
        if (document.querySelectorAll(resSel).length > 0) break;
        await new Promise(r => requestAnimationFrame(r));
      }
      const readyMs = +(performance.now() - t0).toFixed(2);
      const count = document.querySelectorAll(resSel).length;
      const dlg = document.getElementById(dialogId);
      const dlgBf = dlg ? getComputedStyle(dlg).backdropFilter || getComputedStyle(dlg).webkitBackdropFilter : 'none';
      closeDlg(dialogId);
      return { syncMs, readyMs, count, dlgBf };
    };
    if (typeof ensureInsightStats === 'function') await ensureInsightStats().catch(() => {});
    const rating = await measureClick('#homeRatingAdvice', '#adviceResults article', 'recommendDialog');
    const op = await measureClick('#homeOPAdvice', '#adviceResults article', 'recommendDialog');
    const random = await measureClick('#homeRandomTool', '#randomSetResults article', 'randomSetDialog');
    return { rating, op, random };
  });
  assert.ok(toolboxBench.rating.count > 0 && toolboxBench.rating.syncMs < 150, `Rating sync freeze: ${JSON.stringify(toolboxBench.rating)}`);
  assert.ok(toolboxBench.op.count > 0 && toolboxBench.op.syncMs < 150, `OP sync freeze: ${JSON.stringify(toolboxBench.op)}`);
  assert.ok(toolboxBench.random.count > 0 && toolboxBench.random.syncMs < 150, `Random sync freeze: ${JSON.stringify(toolboxBench.random)}`);
  assert.equal(toolboxBench.rating.dlgBf, 'none');
  assert.equal(toolboxBench.random.dlgBf, 'none');
  await page.screenshot({ path: path.join(outDir, 'desktop-xvx-profile.png') });

  await page.locator('[data-tab="records"]').click();
  await page.locator('[data-record-view="b50"]').click();
  await page.waitForTimeout(300);
  const dB50 = await inspectDom();
  assert.equal(dB50.overflowX, 0);
  assert.ok(dB50.backdropInViewport <= 6, `Desktop B50 backdropInViewport=${dB50.backdropInViewport}`);
  const b50Check = await page.evaluate(() => {
    const sssp = document.querySelector('.scorevalue.score-sssp');
    const bar = document.querySelector('#achievementConsole [data-gauge="rank"] .gem-bar > i.sssp');
    const btn = document.querySelector('.record-segments .btn');
    return {
      scoreAnim: sssp ? getComputedStyle(sssp).animationName : null,
      scoreHighlight: sssp ? getComputedStyle(sssp, '::before').animationName : null,
      consoleAnim: bar ? getComputedStyle(bar).animationName : null,
      btnBf: btn ? getComputedStyle(btn).backdropFilter : null,
      scorecardContain: document.querySelector('.scorecard') ? getComputedStyle(document.querySelector('.scorecard')).contain : null
    };
  });
  assert.equal(b50Check.scoreAnim, 'none','score background no longer repaints');
  assert.equal(b50Check.scoreHighlight, 'score-phase104','visible SSS+ highlight remains animated');
  assert.equal(b50Check.consoleAnim, 'none', 'v104 (src/performance104.css): gauge bars no longer repaint');
  assert.equal(b50Check.btnBf, 'none');
  assert.match(b50Check.scorecardContain || '', /layout/);
  await page.screenshot({ path: path.join(outDir, 'desktop-xvx-b50.png') });

  // Switch to MATE theme on OP tab
  await page.selectOption('#constantTools [data-art-theme-control]', 'mate');
  await page.locator('[data-tab="op"]').click();
  await page.waitForTimeout(250);
  const dOp = await inspectDom();
  assert.equal(dOp.overflowX, 0);
  assert.ok(dOp.backdropInViewport <= 6, `Desktop MATE OP backdropInViewport=${dOp.backdropInViewport}`);
  await page.locator('.composite-folder').first().scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>!document.querySelector('.composite-folder').classList.contains('offscreen85'));
  const opAnim = await page.evaluate(() => {
    const iBefore = document.querySelector('.composite-folder .gem-bar > i');
    const plaque = document.querySelector('.composite-folder .award-plaque');
    const folder = document.querySelector('.composite-folder');
    return {
      beforeAnim: iBefore ? getComputedStyle(iBefore, '::before').animationName : null,
      plaqueAnim: plaque ? getComputedStyle(plaque, '::after').animationName : null,
      folderBf: folder ? getComputedStyle(folder).backdropFilter : null,
      stats: window.__perf85.stats()
    };
  });
  assert.equal(opAnim.beforeAnim, 'prism-wash-gpu85');
  assert.equal(opAnim.plaqueAnim, 'award-shine85');
  assert.equal(opAnim.folderBf, 'none');
  assert.ok(opAnim.stats.paused > 0 && opAnim.stats.active > 0, `Expected active+paused viewport scoping: ${JSON.stringify(opAnim.stats)}`);
  await page.screenshot({ path: path.join(outDir, 'desktop-mate-op.png') });

  // Verify body.lowmotion & prefers-reduced-motion stop v85 GPU animations
  await page.evaluate(() => document.body.classList.add('lowmotion'));
  const lowMotion = await page.evaluate(() => ({
    beforeAnim: getComputedStyle(document.querySelector('.composite-folder .gem-bar > i'), '::before').animationName,
    plaqueAnim: document.querySelector('.award-plaque') ? getComputedStyle(document.querySelector('.award-plaque'), '::after').animationName : 'none'
  }));
  assert.equal(lowMotion.beforeAnim, 'none');
  assert.equal(lowMotion.plaqueAnim, 'none');
  await page.evaluate(() => document.body.classList.remove('lowmotion'));

  await page.emulateMedia({ reducedMotion: 'reduce' });
  const redMotion = await page.evaluate(() => ({
    beforeAnim: getComputedStyle(document.querySelector('.composite-folder .gem-bar > i'), '::before').animationName,
    plaqueAnim: document.querySelector('.award-plaque') ? getComputedStyle(document.querySelector('.award-plaque'), '::after').animationName : 'none'
  }));
  assert.equal(redMotion.beforeAnim, 'none');
  assert.equal(redMotion.plaqueAnim, 'none');
  await page.emulateMedia({ reducedMotion: 'no-preference' });

  // Mobile 390x844 checks & screenshots
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('[data-tab="profile"]').click();
  await page.waitForTimeout(80);
  if (await page.locator('#recordsOptions88').count() && !(await page.locator('#recordsOptions88').evaluate(e => e.open))) await page.locator('#recordsOptions88 > summary').click();
  await page.selectOption('#constantTools [data-art-theme-control]', 'auto');
  if (await page.locator('#recordsOptions88').count() && (await page.locator('#recordsOptions88').evaluate(e => e.open))) await page.locator('#recordsOptions88 > summary').click();
  await page.waitForTimeout(200);
  const mProfile = await inspectDom();
  assert.equal(mProfile.overflowX, 0);
  assert.ok(mProfile.backdropInViewport <= 6, `Mobile profile backdropInViewport=${mProfile.backdropInViewport}`);
  await page.screenshot({ path: path.join(outDir, 'mobile-xvx-profile.png') });

  await page.locator('[data-tab="records"]').click();
  await page.locator('[data-record-view="b50"]').click();
  await page.waitForTimeout(250);
  const mB50 = await inspectDom();
  assert.equal(mB50.overflowX, 0);
  assert.ok(mB50.backdropInViewport <= 6, `Mobile B50 backdropInViewport=${mB50.backdropInViewport}`);
  await page.screenshot({ path: path.join(outDir, 'mobile-xvx-b50.png') });

  // Verify difficulty filter chips contrast & requested colors on mobile filter sheet
  await page.locator('[data-record-view="all"]').click();
  await page.waitForTimeout(150);
  await page.locator('#mobileFilterBtn').click();
  await page.waitForSelector('.filterpanel .chip.diff input[value="0"]');
  const diffChips = await page.evaluate(() => {
    const out = {};
    for (const val of ['0', '1', '2', '3', '4']) {
      const inp = document.querySelector(`.filterpanel .chip.diff input[value="${val}"]`);
      const chip = inp.closest('.chip');
      const wasChecked = inp.checked;
      if (wasChecked) {
        inp.checked = false;
        inp.dispatchEvent(new Event('change', { bubbles: true }));
      }
      const uncheckedBg = getComputedStyle(chip).backgroundColor;
      inp.checked = true;
      inp.dispatchEvent(new Event('change', { bubbles: true }));
      const checkedCs = getComputedStyle(chip);
      out[val] = { wasChecked, uncheckedBg, checkedBg: checkedCs.backgroundColor, checkedColor: checkedCs.color };
      inp.checked = wasChecked;
      inp.dispatchEvent(new Event('change', { bubbles: true }));
    }
    return out;
  });
  await page.locator('#closeFilters').click();
  assert.equal(diffChips['0'].checkedBg, 'rgb(22, 163, 74)');
  assert.equal(diffChips['1'].checkedBg, 'rgb(250, 204, 21)');
  assert.equal(diffChips['1'].checkedColor, 'rgb(43, 29, 0)');
  assert.equal(diffChips['2'].checkedBg, 'rgb(220, 38, 38)');
  assert.equal(diffChips['3'].checkedBg, 'rgb(147, 51, 234)');
  assert.equal(diffChips['4'].checkedBg, 'rgb(20, 21, 28)');
  for (const val of ['0', '1', '2', '3', '4']) {
    assert.notEqual(diffChips[val].checkedBg, diffChips[val].uncheckedBg);
  }

  // Desktop tables retain opaque sticky headers; mobile cards are verified in community86-browser.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator('[data-tab="community"]').click();
  await page.waitForSelector('#externalTableWrap tbody tr');
  await page.waitForTimeout(150);
  const communitySticky = await page.evaluate(() => {
    const sc = document.querySelector('#externalTableWrap .table-scroll');
    if (sc) { sc.scrollLeft = 90; sc.scrollTop = 48; }
    const isOpaque = c => {
      const m = /^rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+(?:\s*,\s*([0-9.]+))?\s*\)$/.exec(c || '');
      return m ? (m[1] === undefined || parseFloat(m[1]) >= 0.99) : false;
    };
    const thead = document.querySelector('#externalTableWrap thead');
    const th0 = document.querySelector('#externalTableWrap thead th:first-child');
    const th1 = document.querySelector('#externalTableWrap thead th:nth-child(2)');
    const td0 = document.querySelector('#externalTableWrap tbody td:first-child');
    const td1 = document.querySelector('#externalTableWrap tbody td:nth-child(2)');
    return {
      theadPos: getComputedStyle(thead).position,
      th0Pos: getComputedStyle(th0).position,
      th0Z: Number(getComputedStyle(th0).zIndex) || 0,
      th0Opaque: isOpaque(getComputedStyle(th0).backgroundColor),
      th1Opaque: isOpaque(getComputedStyle(th1).backgroundColor),
      td0Pos: getComputedStyle(td0).position,
      td0Z: Number(getComputedStyle(td0).zIndex) || 0,
      td0Opaque: isOpaque(getComputedStyle(td0).backgroundColor),
      td1Opaque: isOpaque(getComputedStyle(td1).backgroundColor)
    };
  });
  assert.equal(communitySticky.theadPos, 'static');
  assert.equal(communitySticky.th0Pos, 'sticky');
  assert.ok(communitySticky.th0Z >= 8);
  assert.equal(communitySticky.th0Opaque, true);
  assert.equal(communitySticky.th1Opaque, true);
  assert.equal(communitySticky.td0Pos, 'sticky');
  assert.ok(communitySticky.td0Z >= 4);
  assert.equal(communitySticky.td0Opaque, true);
  assert.equal(communitySticky.td1Opaque, true);
  await page.setViewportSize({ width: 390, height: 844 });

  await page.locator('[data-tab="op"]').click();
  await page.waitForTimeout(250);
  const mOp = await inspectDom();
  assert.equal(mOp.overflowX, 0);
  assert.ok(mOp.backdropInViewport <= 6, `Mobile OP backdropInViewport=${mOp.backdropInViewport}`);
  assert.ok(mOp.perfStats.paused > 0 && mOp.perfStats.active > 0, `Mobile OP viewport scoping: ${JSON.stringify(mOp.perfStats)}`);
  await page.screenshot({ path: path.join(outDir, 'mobile-xvx-op.png') });

  if (await page.locator('#recordsOptions88').count() && !(await page.locator('#recordsOptions88').evaluate(e => e.open))) await page.locator('#recordsOptions88 > summary').click();
  await page.selectOption('#constantTools [data-art-theme-control]', 'mate');
  if (await page.locator('#recordsOptions88').count() && (await page.locator('#recordsOptions88').evaluate(e => e.open))) await page.locator('#recordsOptions88 > summary').click();
  await page.locator('[data-tab="versions"]').click();
  await page.waitForTimeout(250);
  const mVersions = await inspectDom();
  assert.equal(mVersions.overflowX, 0);
  await page.screenshot({ path: path.join(outDir, 'mobile-mate-versions.png') });

  assert.deepEqual(errors, []);
  const summary = { status: 'PASS', opBench, dProfile, desktopFooter, toolboxBench, dB50, b50Check, dOp, opAnim, mProfile, mB50, diffChips, communitySticky, mOp, mVersions };
  await fs.writeFile(path.join(outDir, 'browser-v85-check.json'), JSON.stringify(summary, null, 2) + '\n');
  console.log('PASS v85_performance:', JSON.stringify({ opBench, desktopFooter, toolboxBench, diffChips: Object.fromEntries(Object.entries(diffChips).map(([k, v]) => [k, v.checkedBg])), communitySticky, bfViewport: { dProfile: dProfile.backdropInViewport, dB50: dB50.backdropInViewport, mOp: mOp.backdropInViewport }, mOpStats: mOp.perfStats, opAnim: { before: opAnim.beforeAnim, plaque: opAnim.plaqueAnim } }));
  await ctx.close();
} finally {
  await browser.close();
  await server.close();
}
