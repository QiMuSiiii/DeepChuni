import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const ARTIFACT_DIR = process.env.V200_SHOT_DIR || path.join(rootDir, 'docs', 'validation', 'v200', 'shots');
await fs.mkdir(ARTIFACT_DIR, { recursive: true });

// 1. Static assertions: zero MutationObserver / zero legacy dual-DOM IDs in clean-ui174.js + qq150BrowserOpReport exported
const cleanJs = await fs.readFile(path.join(rootDir, 'src', 'clean-ui174.js'), 'utf8');
const cleanJsNoComments = cleanJs.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
assert.ok(!/MutationObserver/.test(cleanJsNoComments), 'src/clean-ui174.js must not use MutationObserver');
for (const legacyId of ['cleanSidebar174', 'cleanTopbar174', 'cleanNavDrawer174', 'cleanHomeHub174']) {
  assert.ok(!cleanJs.includes(legacyId), `src/clean-ui174.js must not contain ${legacyId}`);
}
const qqRenderJs = await fs.readFile(path.join(rootDir, 'src', 'qqbot-render150.js'), 'utf8');
assert.ok(qqRenderJs.includes('globalThis.qq150BrowserOpReport=qq150BrowserOpReport'), 'qq150BrowserOpReport must be exported on globalThis');
const chunkLoaderJs = await fs.readFile(path.join(rootDir, 'src', 'chunk-loader198.js'), 'utf8');
assert.ok(chunkLoaderJs.includes('window.qq150BrowserOpReport='), 'chunk-loader198.js must provide lazy stub for qq150BrowserOpReport');
console.log('[v200] Static architecture & OP export chunk checks passed');

// 2. Start local Worker bundle via Node HTTP harness (same pattern as v197/v198/v199)
const workerMod = await import('../worker/index.js');
const worker = workerMod.default;

const server = http.createServer(async (req, res) => {
  try {
    const chunks = [];
    for await (const ch of req) chunks.push(ch);
    const body = chunks.length ? Buffer.concat(chunks) : undefined;
    const url = `http://127.0.0.1:${server.address().port}${req.url || '/'}`;
    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) {
      if (v === undefined) continue;
      if (Array.isArray(v)) v.forEach(x => headers.append(k, x));
      else headers.set(k, v);
    }
    const init = { method: req.method, headers };
    if (body && !['GET', 'HEAD'].includes(req.method)) init.body = body;
    const resp = await worker.fetch(new Request(url, init), { ALLOW_LOCAL_HTTP: '1' }, { waitUntil() {} });
    const outHeaders = {};
    resp.headers.forEach((v, k) => {
      if (k.toLowerCase() === 'content-encoding') return;
      outHeaders[k] = v;
    });
    res.writeHead(resp.status, outHeaders);
    const buf = Buffer.from(await resp.arrayBuffer());
    res.end(buf);
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(String(err?.stack || err));
  }
});

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const baseUrl = `http://127.0.0.1:${server.address().port}`;
console.log('[v200] Local server running at', baseUrl);

let browser;
try {
  try {
    browser = await chromium.launch({ channel: 'chrome', headless: true });
  } catch {
    browser = await chromium.launch({ channel: 'msedge', headless: true });
  }

  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const pageErrors = [];
  const consoleErrors = [];
  page.on('pageerror', e => pageErrors.push(String(e)));
  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  await page.goto(baseUrl + '/', { waitUntil: 'networkidle' });
  await page.waitForSelector('nav.tabs .tab', { timeout: 15000 });
  await page.waitForFunction(() => document.querySelector('#playerName')?.textContent && !/正在读取/.test(document.querySelector('#playerName').textContent), { timeout: 15000 });
  // Close any initial onboarding modal if present
  await page.evaluate(() => {
    document.querySelectorAll('dialog[open]').forEach(d => d.close());
  });

  // Check build version
  const buildInfo = await page.evaluate(() => fetch('/api/build').then(r => r.json()));
  assert.equal(buildInfo.version, 'v200', 'Expected /api/build version v200');

  // A. Verify 5-Pillar Top-Level Nav Structure & Semantics
  const navCheck = await page.evaluate(() => {
    const nav = document.querySelector('nav.tabs');
    const tabs = [...document.querySelectorAll('nav.tabs .tab')];
    return {
      role: nav?.getAttribute('role'),
      count: tabs.length,
      labels: tabs.map(t => t.textContent.trim()),
      pillars: tabs.map(t => t.dataset.pillar),
      activeTab: tabs.find(t => t.getAttribute('aria-current') === 'page')?.dataset.tab || null,
      subnavHidden: document.querySelector('#pillarSubnav200')?.hidden
    };
  });
  assert.equal(navCheck.role, null, 'nav.tabs must NOT use role="tablist" for page navigation');
  assert.equal(navCheck.count, 5, 'Expected exactly 5 top-level pillars');
  assert.deepEqual(navCheck.labels, ['总览与名片', '曲库与成绩', '推分与导图', '社区与劲敌', '游乐场']);
  assert.equal(navCheck.activeTab, 'profile');
  assert.equal(navCheck.subnavHidden, true);
  console.log('[v200] 5-Pillar nav semantics verified:', navCheck.labels.join(' | '));
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '01_classic_5pillars_home_desktop.png'), fullPage: false });

  // B. Library Pillar (records / op / versions) + lang="ja" + OP Progress Export Fix!
  await page.click('nav.tabs .tab[data-pillar="library"]');
  await page.waitForSelector('#pillarSubnav200:not([hidden])');
  await page.waitForSelector('#cards .scorecard', { timeout: 10000 });
  const libCheck = await page.evaluate(() => {
    const subtabs = [...document.querySelectorAll('#pillarSubnav200 .subtab200')].map(b => ({
      tab: b.dataset.tab,
      text: b.textContent.trim(),
      current: b.getAttribute('aria-current')
    }));
    const jaTitles = document.querySelectorAll('#cards .songtitle[lang="ja"]').length;
    const scoreTabNums = getComputedStyle(document.querySelector('#cards .scorevalue')).fontVariantNumeric;
    return { subtabs, jaTitles, scoreTabNums };
  });
  assert.equal(libCheck.subtabs.length, 3);
  assert.equal(libCheck.subtabs[0].current, 'page');
  assert.ok(libCheck.jaTitles > 0, 'Japanese song titles must carry lang="ja"');
  assert.ok(libCheck.scoreTabNums.includes('tabular-nums'), 'Scores must use tabular-nums');
  console.log('[v200] Library subnav, lang="ja" (' + libCheck.jaTitles + ' titles), and tabular-nums verified');
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '02_classic_library_subnav_desktop.png'), fullPage: false });

  // Switch to 分类 OP & test user-reported OP Progress Export (`qq150BrowserOpReport`)!
  await page.click('#pillarSubnav200 .subtab200[data-tab="op"]');
  await page.waitForSelector('#exportCategoryOpBtn151:visible', { timeout: 10000 });
  await page.click('#exportCategoryOpBtn151');
  await page.waitForSelector('#shareExportDialog[open]', { timeout: 10000 });
  await page.waitForFunction(() => {
    const dlg = document.querySelector('#shareExportDialog');
    if (!dlg || !dlg.open) return false;
    const statusTxt = dlg.querySelector('#shareExportStatus')?.textContent || '';
    if (/not defined|失败|Error/i.test(statusTxt)) throw new Error('OP Export failed: ' + statusTxt);
    const img = dlg.querySelector('.export-preview-stage108 img');
    return Boolean(img && img.complete && img.naturalWidth >= 800 && img.naturalHeight >= 400);
  }, { timeout: 25000 });
  const opExportInfo = await page.evaluate(() => {
    const dlg = document.querySelector('#shareExportDialog');
    const img = dlg.querySelector('.export-preview-stage108 img');
    const status = dlg.querySelector('#shareExportStatus')?.textContent || '';
    return { width: img.naturalWidth, height: img.naturalHeight, status };
  });
  console.log('[v200] OP Progress Export FIXED & VERIFIED:', opExportInfo);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '00_op_export_fixed_desktop.png'), fullPage: false });
  await page.evaluate(() => document.querySelector('#shareExportDialog')?.close());

  // Switch to 收藏品进度
  await page.click('#pillarSubnav200 .subtab200[data-tab="versions"]');
  await page.waitForSelector('#versionPage:not([hidden])');

  // C. Studio Pillar (推分与导图工坊 + 计算器)
  await page.click('nav.tabs .tab[data-pillar="studio"]');
  await page.waitForSelector('#studioPage200:not([hidden])');
  const studioCheck = await page.evaluate(() => {
    const groups = document.querySelectorAll('#studioPage200 .studio-group200').length;
    const cards = document.querySelectorAll('#studioPage200 .studio-card200').length;
    const subtabs = [...document.querySelectorAll('#pillarSubnav200 .subtab200')].map(b => b.dataset.tab);
    return { groups, cards, subtabs };
  });
  assert.equal(studioCheck.groups, 4, 'Studio workbench must render 4 tool groups');
  assert.ok(studioCheck.cards >= 20, 'Studio workbench must surface >=20 tools, got ' + studioCheck.cards);
  assert.deepEqual(studioCheck.subtabs, ['studio', 'calculator']);
  console.log('[v200] Studio workbench verified:', studioCheck);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '03_classic_studio_workbench_desktop.png'), fullPage: false });

  // Sub-tab -> Calculator
  await page.click('#pillarSubnav200 .subtab200[data-tab="calculator"]');
  await page.waitForSelector('#calculatorPage:not([hidden])');

  // D. Social Pillar (排行榜 + 统计数据 + 劲敌/展柜 quick actions)
  await page.click('nav.tabs .tab[data-pillar="social"]');
  await page.waitForSelector('#leaderboardPage:not([hidden])');
  const socialCheck = await page.evaluate(() => {
    const subtabs = [...document.querySelectorAll('#pillarSubnav200 .subtab200')].map(b => b.dataset.tab);
    const actions = [...document.querySelectorAll('#pillarSubnav200 .subaction200')].map(b => b.dataset.subaction);
    return { subtabs, actions };
  });
  assert.deepEqual(socialCheck.subtabs, ['leaderboard', 'community']);
  assert.deepEqual(socialCheck.actions, ['rivals', 'showcase']);
  console.log('[v200] Social pillar verified:', socialCheck);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '04_classic_social_pillar_desktop.png'), fullPage: false });

  // E. Games Pillar (游乐场)
  await page.click('nav.tabs .tab[data-pillar="games"]');
  await page.waitForSelector('#gamesPage:not([hidden])');
  assert.equal(await page.evaluate(() => document.querySelector('#pillarSubnav200')?.hidden), true);

  // Return to Studio for contrast measurements on Classic Light & Classic Dark
  await page.click('nav.tabs .tab[data-pillar="studio"]');
  await page.waitForSelector('#studioPage200:not([hidden])');

  // WCAG Contrast Helper (runs in browser)
  const measureContrast = async (label) => {
    const res = await page.evaluate(() => {
      function parseRgba(str) {
        const m = String(str || '').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
        if (!m) return null;
        return { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] };
      }
      function blend(fg, bg) {
        const a = fg.a;
        return {
          r: Math.round(fg.r * a + bg.r * (1 - a)),
          g: Math.round(fg.g * a + bg.g * (1 - a)),
          b: Math.round(fg.b * a + bg.b * (1 - a)),
          a: 1
        };
      }
      function effectiveBg(el) {
        const layers = [];
        let cur = el;
        while (cur && cur.nodeType === 1) {
          const c = parseRgba(getComputedStyle(cur).backgroundColor);
          if (c && c.a > 0) layers.push(c);
          if (c && c.a >= 0.999) break;
          cur = cur.parentElement;
        }
        let acc = { r: 244, g: 244, b: 246, a: 1 };
        for (let i = layers.length - 1; i >= 0; i--) acc = blend(layers[i], acc);
        return acc;
      }
      function lum(c) {
        const f = v => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
        return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
      }
      function ratio(fg, bg) {
        const l1 = lum(fg), l2 = lum(bg);
        return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      }
      const selectors = [
        ['workspaceH1', '.workspace-heading h1', 3.0],
        ['sidebarName', '#sidebar #playerName', 4.5],
        ['activePillar', 'nav.tabs .tab.active', 4.5],
        ['activeSubtab', '#pillarSubnav200 .subtab200.active', 4.5],
        ['studioTitle', '#studioPage200 .studio-card200 strong', 4.5],
        ['studioDesc', '#studioPage200 .studio-card200 small', 4.5],
        ['primaryBtn', '.workspace-heading .btn.gold', 4.5]
      ];
      const out = [];
      for (const [name, sel, min] of selectors) {
        const el = document.querySelector(sel);
        if (!el) continue;
        const st = getComputedStyle(el);
        const fg = parseRgba(st.color);
        const bg = effectiveBg(el);
        const cr = fg ? Number(ratio(blend(fg, bg), bg).toFixed(2)) : 0;
        out.push({ name, cr, min, pass: cr >= min, fg: st.color, bg: `rgb(${bg.r},${bg.g},${bg.b})` });
      }
      return out;
    });
    console.log(`[v200] Contrast (${label}):`, res.map(x => `${x.name}=${x.cr}${x.pass ? '✓' : '✗'}`).join(', '));
    return res;
  };

  // Classic Light contrast
  const cLight = await measureContrast('Classic Light X-VERSE-X');

  // Switch to Classic Dark (PARADISE LOST) via Appearance Dialog
  await page.click('#appearanceBtn');
  await page.waitForSelector('#appearanceDialog[open]');
  await page.selectOption('#appearanceDialog [data-art-theme-control]', 'paradiselost');
  await page.evaluate(() => document.querySelector('#appearanceDialog')?.close());
  await page.waitForTimeout(250);
  const cDark = await measureContrast('Classic Dark PARADISE LOST');
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '08_classic_dark_pl_desktop.png'), fullPage: false });

  // F. Switch to Pure-CSS Single-Skeleton Clean Skin (Light & Dark & System) via Appearance Dialog
  await page.click('#appearanceBtn');
  await page.waitForSelector('#appearanceDialog[open]');
  await page.click('#skinStyleMount200 [data-skin-style="clean"]');
  await page.waitForFunction(() => document.documentElement.dataset.uiStyle === 'clean');
  // Wait for /theme-css/clean.css to load
  await page.waitForFunction(() => Boolean(document.getElementById('cleanUiCss198')?.sheet));
  await page.click('#skinStyleMount200 [data-skin-scheme="light"]');
  await page.evaluate(() => document.querySelector('#appearanceDialog')?.close());
  await page.waitForTimeout(200);

  // Verify ZERO cloned dual-DOM containers exist & real skeleton is visible
  const cleanDomCheck = await page.evaluate(() => ({
    legacyCount: document.querySelectorAll('#cleanSidebar174, #cleanTopbar174, #cleanNavDrawer174, #cleanHomeHub174').length,
    headerVisible: getComputedStyle(document.querySelector('body > header')).display !== 'none',
    sidebarVisible: getComputedStyle(document.querySelector('#sidebar')).display !== 'none',
    tabsVisible: getComputedStyle(document.querySelector('nav.tabs')).display !== 'none',
    quickBarVisible: !document.querySelector('#skinQuickBar200').hidden,
    metaColorScheme: document.querySelector('meta[name="color-scheme"]')?.content
  }));
  assert.equal(cleanDomCheck.legacyCount, 0, 'ZERO legacy cloned DOM containers allowed in Clean skin!');
  assert.equal(cleanDomCheck.headerVisible, true);
  assert.equal(cleanDomCheck.sidebarVisible, true);
  assert.equal(cleanDomCheck.tabsVisible, true);
  assert.equal(cleanDomCheck.quickBarVisible, true);
  assert.equal(cleanDomCheck.metaColorScheme, 'light');
  console.log('[v200] Single-skeleton Clean Light verified:', cleanDomCheck);

  const cleanLightContrast = await measureContrast('Clean Light');
  for (const row of cleanLightContrast) {
    assert.ok(row.pass, `Clean Light WCAG AA failed on ${row.name}: ${row.cr} < ${row.min} (fg=${row.fg}, bg=${row.bg})`);
  }
  await page.click('nav.tabs .tab[data-pillar="overview"]');
  await page.waitForSelector('#profilePage:not([hidden])');
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '05_clean_light_single_skeleton_desktop.png'), fullPage: false });

  // Switch to Clean Dark via quick bar in .workspace-heading
  await page.click('#skinQuickBar200 [data-skin-scheme="dark"]');
  await page.waitForTimeout(200);
  const metaDark = await page.evaluate(() => ({
    meta: document.querySelector('meta[name="color-scheme"]')?.content,
    scheme: document.documentElement.dataset.cleanScheme
  }));
  assert.equal(metaDark.meta, 'dark');
  assert.equal(metaDark.scheme, 'dark');
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '06_clean_dark_single_skeleton_desktop.png'), fullPage: false });

  await page.click('nav.tabs .tab[data-pillar="studio"]');
  await page.waitForSelector('#studioPage200:not([hidden])');
  const cleanDarkContrast = await measureContrast('Clean Dark');
  for (const row of cleanDarkContrast) {
    assert.ok(row.pass, `Clean Dark WCAG AA failed on ${row.name}: ${row.cr} < ${row.min} (fg=${row.fg}, bg=${row.bg})`);
  }
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '07_clean_dark_studio_desktop.png'), fullPage: false });

  // Test System scheme -> <meta name="color-scheme" content="light dark"> & reload persistence
  await page.click('#skinQuickBar200 [data-skin-scheme="system"]');
  assert.equal(await page.evaluate(() => document.querySelector('meta[name="color-scheme"]')?.content), 'light dark');
  await page.click('#skinQuickBar200 [data-skin-scheme="dark"]');
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('nav.tabs .tab');
  const reloadedState = await page.evaluate(() => ({
    uiStyle: document.documentElement.dataset.uiStyle,
    cleanScheme: document.documentElement.dataset.cleanScheme,
    meta: document.querySelector('meta[name="color-scheme"]')?.content,
    legacyCount: document.querySelectorAll('#cleanSidebar174, #cleanTopbar174, #cleanNavDrawer174, #cleanHomeHub174').length
  }));
  assert.equal(reloadedState.uiStyle, 'clean');
  assert.equal(reloadedState.cleanScheme, 'dark');
  assert.equal(reloadedState.meta, 'dark');
  assert.equal(reloadedState.legacyCount, 0);
  console.log('[v200] Reload persistence (SSR + theme-boot) verified:', reloadedState);

  // G. Multi-Viewport Zero Horizontal Overflow Audit: Desktop 1440, Mobile 390, Ultra-Narrow 320
  const checkViewportOverflow = async (vpName, width, height, mode, shotPrefix) => {
    const vpCtx = await browser.newContext({ viewport: { width, height } });
    const vp = await vpCtx.newPage();
    vp.on('pageerror', e => pageErrors.push(`[${vpName}] ` + String(e)));
    await vp.goto(baseUrl + (mode === 'clean-dark' ? '/?ui=clean' : '/'), { waitUntil: 'networkidle' });
    await vp.waitForSelector('nav.tabs .tab', { timeout: 15000 });
    await vp.waitForFunction(() => document.querySelector('#playerName')?.textContent && !/正在读取/.test(document.querySelector('#playerName').textContent), { timeout: 15000 });
    await vp.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
    if (mode === 'clean-dark') {
      await vp.evaluate(() => window.DeepChuniCleanUI174?.setScheme?.('dark'));
      await vp.waitForFunction(() => Boolean(document.getElementById('cleanUiCss198')?.sheet));
      await vp.waitForTimeout(150);
    }
    for (const pillar of ['overview', 'library', 'studio', 'social', 'games']) {
      await vp.click(`nav.tabs .tab[data-pillar="${pillar}"]`);
      await vp.waitForTimeout(160);
      const ov = await vp.evaluate(() => ({
        scrollW: document.documentElement.scrollWidth,
        innerW: window.innerWidth
      }));
      assert.ok(ov.scrollW <= ov.innerW + 1, `${vpName} (${mode}) pillar=${pillar} horizontal overflow: ${ov.scrollW} > ${ov.innerW}`);
    }
    await vp.click('nav.tabs .tab[data-pillar="overview"]');
    await vp.waitForTimeout(150);
    await vp.screenshot({ path: path.join(ARTIFACT_DIR, shotPrefix), fullPage: false });
    await vpCtx.close();
    console.log(`[v200] Zero horizontal overflow verified across all 5 pillars at ${vpName} (${mode})`);
  };

  await checkViewportOverflow('390x844', 390, 844, 'classic', '09_classic_5pillars_mobile_390.png');
  await checkViewportOverflow('390x844', 390, 844, 'clean-dark', '10_clean_dark_mobile_390.png');
  await checkViewportOverflow('320x568', 320, 568, 'classic', '11_ultra_narrow_320_classic.png');
  await checkViewportOverflow('320x568', 320, 568, 'clean-dark', '12_ultra_narrow_320_clean_dark.png');

  assert.equal(pageErrors.length, 0, 'Zero uncaught page errors expected, got: ' + pageErrors.join(' | '));
  console.log('PASS v200: 5-Pillar IA, OP Progress Export fix, Single-Skeleton Pure-CSS Skin, WCAG AA Contrast & 1440/390/320 Multi-Viewport Audit!');
} finally {
  if (browser) await browser.close();
  server.close();
}
