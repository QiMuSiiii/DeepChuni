// Layout unification regression & measurement suite (dev branch):
// Verifies:
// 1. Compact #appearanceDialog (height, top-to-first-item, uniform label font-size, reduced dividers) at 1440 & 390
// 2. Group A (profile / records / op) uniform post-toolbar gap & mobile fold-bar height across desktop/mobile × classic/clean
// 3. Group B (versions / community / calculator / leaderboard / games / activity) uniform ref-bar-to-card gap (<=1px),
//    card border-radius, page title font-size & color, calculator title inside outer card, no community card-in-card,
//    across desktop/mobile × classic/clean × guest/logged-in
// 4. Unified normal dialogs (padding, border-radius, .dialoghead height, close button size)
// 5. Unified subtab / segmented switch tracks (outer height & button height)
// 6. Zero horizontal overflow across all tested viewports & states
import assert from 'node:assert/strict';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import worker from '../worker/index.js';
import { localDB } from '../scripts/local-db.mjs';
import { jacketAssets90 } from '../scripts/jacket-assets90.mjs';
import { localImageBucket100 } from '../scripts/social-bucket100.mjs';

async function startDevPreviewServer() {
  const DB = localDB();
  const localChartsDir = fileURLToPath(new URL('../data/sdvxin-charts', import.meta.url));
  const localSocialDir = fileURLToPath(new URL('../.work/preview-social', import.meta.url));
  const env = {
    ASSETS: jacketAssets90(new URL('../src/assets/jackets90/', import.meta.url)),
    SOCIAL_IMAGES: localImageBucket100(localSocialDir, localChartsDir),
    DB,
    DATA_KEY: '67'.repeat(32),
    LXNS_CATALOG_VERSION: '24000',
    DEV_SITE: '1',
  };
  const server = http.createServer(async (req, res) => {
    try {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const urlStr = 'http://127.0.0.1:' + server.address().port + req.url;
      const u = new URL(urlStr);
      const init = { method: req.method, headers: req.headers };
      if (!['GET', 'HEAD'].includes(req.method)) {
        init.body = Buffer.concat(chunks);
        init.duplex = 'half';
      }
      let response = await worker.fetch(new Request(urlStr, init), env, { waitUntil: p => p.catch(() => {}) });
      if ((u.pathname === '/' || u.pathname === '/index.html') && response.ok) {
        const html = (await response.text()).replace('<html lang="zh-CN">', '<html lang="zh-CN" data-deepchuni-dev="1">');
        const h = new Headers(response.headers);
        h.delete('content-length');
        response = new Response(html, { status: response.status, headers: h });
      }
      if (u.pathname === '/api/session' && response.ok) {
        const data = await response.json();
        data.devSite = true;
        const h = new Headers(response.headers);
        h.delete('content-length');
        response = new Response(JSON.stringify(data), { status: response.status, headers: h });
      }
      const headers = new Headers(response.headers);
      if (headers.has('Set-Cookie')) headers.set('Set-Cookie', headers.get('Set-Cookie').replace('; Secure', ''));
      res.writeHead(response.status, Object.fromEntries(headers));
      res.end(Buffer.from(await response.arrayBuffer()));
    } catch (e) {
      res.writeHead(500);
      res.end('Preview error: ' + (e?.message || e));
    }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return {
    url: 'http://127.0.0.1:' + server.address().port,
    DB,
    close: async () => {
      server.closeAllConnections();
      await new Promise(resolve => server.close(resolve));
      DB.close();
    },
  };
}

const server = await startDevPreviewServer();
const browser = await chromium.launch({
  channel: process.env.CHROMIUM_CHANNEL || (process.platform === 'win32' ? 'chrome' : undefined),
  headless: true,
});

const r1 = n => Number(Number(n).toFixed(1));

async function waitAppReady(page) {
  await page.waitForFunction(() => typeof current !== 'undefined' && current && typeof queryCatalog !== 'undefined' && queryCatalog && !queryBusy, { timeout: 20000 });
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
}

async function setUiMode(page, style, scheme = 'light') {
  await page.evaluate(async ({ s, sc }) => {
    window.DeepChuniCleanUI174.setStyle(s);
    if (s === 'clean') {
      window.DeepChuniCleanUI174.setScheme(sc);
    } else {
      localStorage.setItem('chuni-art-theme', 'xvx');
      if (typeof applyVisualTheme === 'function') await applyVisualTheme();
    }
  }, { s: style, sc: scheme });
  if (style === 'clean') {
    await page.waitForFunction(() => Boolean(document.getElementById('cleanUiCss198')?.sheet) && document.documentElement.dataset.uiStyle === 'clean', { timeout: 10000 });
  } else {
    await page.waitForFunction(() => document.documentElement.dataset.uiStyle !== 'clean', { timeout: 10000 });
  }
  await page.waitForTimeout(120);
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
}

async function switchTab(page, tabKey) {
  await page.evaluate(k => {
    const btn = document.querySelector(`nav.tabs .tab[data-tab="${k}"]`);
    if (btn) btn.click();
    else if (typeof goto === 'function') goto(k);
  }, tabKey);
  if (tabKey === 'activity') {
    await page.waitForSelector('#activityPage .ah-topbar', { timeout: 10000 });
  } else if (tabKey === 'community') {
    await page.waitForSelector('#communityPage > .section-title', { timeout: 10000 });
  } else if (tabKey === 'leaderboard') {
    await page.waitForSelector('#leaderboardPage .lb-container107', { timeout: 10000 });
  } else if (tabKey === 'games') {
    await page.waitForSelector('#gamesPage .games-page-head167', { timeout: 10000 });
  } else if (tabKey === 'versions') {
    await page.waitForSelector('#versionPage .version-heading', { timeout: 10000 });
  } else if (tabKey === 'calculator') {
    await page.waitForSelector('#calculatorPage:not([hidden])', { timeout: 10000 });
  } else if (tabKey === 'records') {
    await page.waitForSelector('#recordsTools:not([hidden])', { timeout: 10000 });
  } else if (tabKey === 'op') {
    await page.waitForSelector('#achievementConsole:not([hidden])', { timeout: 10000 });
  } else if (tabKey === 'profile') {
    await page.waitForSelector('#profilePage:not([hidden])', { timeout: 10000 });
  }
  await page.waitForTimeout(100);
  await page.evaluate(() => {
    window.scrollTo(0, 0);
    return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
}

let testUserSeq = 0;
async function createLoggedInContext(viewport) {
  const ctx = await browser.newContext({ viewport });
  const reg = await ctx.request.post(server.url + '/api/auth/register', {
    headers: { Origin: server.url },
    data: { username: `layout_u_${++testUserSeq}`, password: 'layout-unify-pass-123' },
  });
  assert.equal(reg.status(), 201, 'register test user');
  const { user } = await reg.json();
  const now = Date.now();
  const player = {
    name: 'LAYOUT_TEST',
    friend_code: '1009988776655',
    rating: 16.88,
    rating_possession: 'gold',
    character: { id: 101, name: 'Test Chara', level: 20 },
    net: { board: 'gold', boardSource: 'profile', op: 112000, opPct: 94.5, lastPlay: '2026/12/20 12:00' },
  };
  const srcId = 'src-layout-' + user.id;
  await server.DB.prepare(
    "INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,summary_meta,synced_at) VALUES(?,?,'direct','direct-cloud226',?,'{}',?,?,?,?)"
  ).bind(
    srcId,
    user.id,
    player.friend_code,
    JSON.stringify({ player, scores: [{ id: 3, level_index: 3, score: 1008500, full_combo: 'alljustice' }], partial: false, meta: { provider: 'DeepChuni 直连' } }),
    JSON.stringify({ board: 'gold', avatar: 'avatar-blue-whale-reference' }),
    JSON.stringify({ player, cnOp: 90, cnOpMax: 118726, cnOpMaxBase: 118726, cnOpPct: 0.08, cnRating: 16.88, synced: { board: 'gold', op: 112000, opPct: 94.5 } }),
    now
  ).run();
  await server.DB.prepare('UPDATE users SET active_source_id=? WHERE id=?').bind(srcId, user.id).run();
  return ctx;
}

const pageErrors = [];

try {
  // ==========================================================================
  // 1. APPEARANCE DIALOG (#appearanceDialog) @ 1440x900 & 390x844
  // ==========================================================================
  console.log('\n=== 1. APPEARANCE DIALOG (#appearanceDialog) ===');
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    const page = await ctx.newPage();
    page.on('pageerror', e => pageErrors.push(e.message));
    await page.goto(server.url, { waitUntil: 'domcontentloaded' });
    await waitAppReady(page);

    for (const style of ['classic', 'clean']) {
      await setUiMode(page, style, 'light');
      await page.evaluate(() => show('appearanceDialog'));
      await page.locator('#appearanceDialog[open]').waitFor();
      await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));

      const m = await page.evaluate(() => {
        const dlg = document.getElementById('appearanceDialog');
        const dr = dlg.getBoundingClientRect();
        const head = dlg.querySelector('.dialoghead');
        const hr = head.getBoundingClientRect();
        const rows = [...dlg.querySelectorAll('.appearance-row')].filter(el => el.getClientRects().length > 0);
        const firstRow = rows[0];
        const firstTop = firstRow ? firstRow.getBoundingClientRect().top - dr.top : 0;
        const labels = rows.map(r => r.querySelector('.appearance-label')).filter(Boolean);
        const labelSizes = labels.map(el => ({
          text: el.textContent.trim(),
          tag: el.tagName,
          fontSize: parseFloat(getComputedStyle(el).fontSize),
        }));
        // Count horizontal divider borders inside the dialog (dialoghead border-bottom + visible row border-top/bottom + foot)
        let dividers = 0;
        if (parseFloat(getComputedStyle(head).borderBottomWidth) > 0) dividers++;
        for (const r of rows) {
          const cs = getComputedStyle(r);
          if (parseFloat(cs.borderTopWidth) > 0) dividers++;
          if (parseFloat(cs.borderBottomWidth) > 0) dividers++;
        }
        const foot = dlg.querySelector('.appearance-foot');
        if (foot && foot.getClientRects().length > 0 && parseFloat(getComputedStyle(foot).borderTopWidth) > 0) dividers++;
        const resetBtn = document.getElementById('appearanceReset');
        const closeBtn = dlg.querySelector('.dialoghead .close');
        return {
          width: dr.width,
          height: dr.height,
          headH: hr.height,
          topToFirst: firstTop,
          labelSizes,
          dividers,
          hasReset: Boolean(resetBtn && resetBtn.getClientRects().length > 0),
          hasClose: Boolean(closeBtn && closeBtn.getClientRects().length > 0),
          overflowX: dlg.scrollWidth > dlg.clientWidth + 1 || document.documentElement.scrollWidth > innerWidth + 1,
        };
      });

      console.log(`  [${w}x${h} ${style}] size=${r1(m.width)}x${r1(m.height)} headH=${r1(m.headH)} topToFirst=${r1(m.topToFirst)} dividers=${m.dividers} labels=${JSON.stringify(m.labelSizes.map(l => `${l.text}:${l.fontSize}px`))}`);

      assert.equal(m.overflowX, false, `appearanceDialog ${w} ${style} must not overflow horizontally`);
      assert.equal(m.hasReset, true, `appearanceDialog ${w} ${style} must show reset button`);
      assert.equal(m.hasClose, true, `appearanceDialog ${w} ${style} must show close button`);
      if (w === 1440 && style === 'classic') {
        assert.ok(m.height <= 330, `appearanceDialog 1440 classic height (${r1(m.height)}) must be much tighter than before (418.5px)`);
        assert.ok(m.topToFirst <= 80, `appearanceDialog 1440 classic topToFirst (${r1(m.topToFirst)}) must be tighter than before (97px)`);
      }
      assert.ok(m.dividers <= 1, `appearanceDialog ${w} ${style} dividers (${m.dividers}) must be <= 1 (was 5)`);
      const uniqueSizes = [...new Set(m.labelSizes.map(l => l.fontSize))];
      assert.equal(uniqueSizes.length, 1, `appearanceDialog ${w} ${style} all left labels must share one font-size, got ${JSON.stringify(m.labelSizes)}`);

      // Verify reset button still works
      await page.evaluate(() => {
        const panel = document.getElementById('panelStrength');
        panel.value = '0.5';
        panel.dispatchEvent(new Event('input', { bubbles: true }));
      });
      await page.click('#appearanceReset');
      const panelVal = await page.locator('#panelStrength').inputValue();
      assert.equal(panelVal, '1', 'appearanceReset must restore panelStrength to 1');

      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.getElementById('appearanceDialog')?.open);
    }
    await ctx.close();
  }

  // ==========================================================================
  // 2. GROUP A (profile / records / op) & GROUP B (versions / community / calculator / leaderboard / games / activity)
  // ==========================================================================
  const combos = [
    { label: 'desktop-classic-guest', w: 1440, h: 900, style: 'classic', loggedIn: false },
    { label: 'desktop-classic-login', w: 1440, h: 900, style: 'classic', loggedIn: true },
    { label: 'desktop-clean-guest', w: 1440, h: 900, style: 'clean', loggedIn: false },
    { label: 'desktop-clean-login', w: 1440, h: 900, style: 'clean', loggedIn: true },
    { label: 'mobile-classic-guest', w: 390, h: 844, style: 'classic', loggedIn: false },
    { label: 'mobile-classic-login', w: 390, h: 844, style: 'classic', loggedIn: true },
    { label: 'mobile-clean-guest', w: 390, h: 844, style: 'clean', loggedIn: false },
    { label: 'mobile-clean-login', w: 390, h: 844, style: 'clean', loggedIn: true },
  ];

  console.log('\n=== 2. GROUP A & GROUP B MEASUREMENTS ===');
  for (const c of combos) {
    const ctx = c.loggedIn
      ? await createLoggedInContext({ width: c.w, height: c.h })
      : await browser.newContext({ viewport: { width: c.w, height: c.h } });
    const page = await ctx.newPage();
    page.on('pageerror', e => pageErrors.push(`[${c.label}] ${e.message}`));
    await page.goto(server.url, { waitUntil: 'domcontentloaded' });
    await waitAppReady(page);
    await setUiMode(page, c.style, 'light');

    // --- GROUP A ---
    const groupARows = [];
    for (const view of ['profile', 'records', 'op']) {
      await switchTab(page, view);
      const m = await page.evaluate(({ viewName, isMobile }) => {
        const overflowX = document.documentElement.scrollWidth > innerWidth + 1;
        const bar = isMobile ? document.getElementById('recordsOptions88') : document.getElementById('constantTools');
        const nextSel = viewName === 'profile' ? '#profilePage' : viewName === 'records' ? '#recordsTools' : '#achievementConsole';
        const nextEl = document.querySelector(nextSel);
        const br = bar?.getBoundingClientRect();
        const nr = nextEl?.getBoundingClientRect();
        return {
          view: viewName,
          barH: br ? br.height : -1,
          barBottom: br ? br.bottom : -1,
          nextTop: nr ? nr.top : -1,
          gap: br && nr ? nr.top - br.bottom : -999,
          overflowX,
        };
      }, { viewName: view, isMobile: c.w <= 760 });
      groupARows.push(m);
      assert.equal(m.overflowX, false, `[${c.label}] Group A ${view} horizontal overflow`);
    }
    const aGaps = groupARows.map(x => x.gap);
    const aGapSpread = Math.max(...aGaps) - Math.min(...aGaps);
    const aBarHs = groupARows.map(x => x.barH);
    const aBarHSpread = Math.max(...aBarHs) - Math.min(...aBarHs);
    console.log(`  [${c.label}] Group A: ` + groupARows.map(x => `${x.view}(barH=${r1(x.barH)}, gap=${r1(x.gap)})`).join(' | ') + ` -> gapSpread=${r1(aGapSpread)}px, barHSpread=${r1(aBarHSpread)}px`);
    assert.ok(aGapSpread <= 1, `[${c.label}] Group A post-toolbar gap spread must be <= 1px, got ${r1(aGapSpread)}px: ${JSON.stringify(groupARows)}`);
    if (c.w <= 760) {
      assert.ok(aBarHSpread <= 1, `[${c.label}] Mobile Group A #recordsOptions88 height spread must be <= 1px, got ${r1(aBarHSpread)}px: ${JSON.stringify(groupARows)}`);
    }

    // --- GROUP B ---
    const bViews = [
      { key: 'versions', cardSel: '#versionPage', titleSel: '#versionPage .version-heading > h2' },
      { key: 'community', cardSel: '#communityPage', titleSel: '#communityPage > .section-title h2' },
      { key: 'calculator', cardSel: '#calculatorPage', titleSel: '#calculatorPage .calc-workbench-head h2' },
      { key: 'leaderboard', cardSel: '#leaderboardPage .lb-container107', titleSel: '#leaderboardPage .lb-header107 h2' },
      { key: 'games', cardSel: '#gamesPage', titleSel: '#gamesPage .games-page-head167 h2' },
      { key: 'activity', cardSel: '#activityPage', titleSel: '#activityPage .ah-topbar > h2' },
    ];
    const groupBRows = [];
    for (const v of bViews) {
      await switchTab(page, v.key);
      const m = await page.evaluate(({ viewInfo, isClean }) => {
        const overflowX = document.documentElement.scrollWidth > innerWidth + 1;
        const refEl = isClean ? document.querySelector('body > header') : document.querySelector('nav.tabs');
        const cardEl = document.querySelector(viewInfo.cardSel);
        const titleEl = document.querySelector(viewInfo.titleSel);
        const rr = refEl?.getBoundingClientRect();
        const cr = cardEl?.getBoundingClientRect();
        const tr = titleEl?.getBoundingClientRect();
        const ccs = cardEl ? getComputedStyle(cardEl) : null;
        const tcs = titleEl ? getComputedStyle(titleEl) : null;
        const guestBar = document.getElementById('guestDemoTools');
        const guestVis = Boolean(guestBar && guestBar.getClientRects().length > 0);
        // Check calculator title inside outer card
        const calcInside = viewInfo.key === 'calculator' && cr && tr && tr.width > 0
          ? (tr.top >= cr.top - 1 && tr.bottom <= cr.bottom + 1 && tr.left >= cr.left - 1 && tr.right <= cr.right + 1)
          : true;
        // Check community has NO card-inside-card on .section-title
        let communityHeadBorder = 0;
        let communityHeadBgAlpha = 0;
        if (viewInfo.key === 'community') {
          const st = document.querySelector('#communityPage > .section-title');
          if (st) {
            const scs = getComputedStyle(st);
            communityHeadBorder = parseFloat(scs.borderTopWidth) + parseFloat(scs.borderLeftWidth);
            const bm = scs.backgroundColor.match(/rgba?\([^,]+,[^,]+,[^,]+(?:,\s*([\d.]+))?\)/);
            communityHeadBgAlpha = bm ? (bm[1] === undefined ? 1 : parseFloat(bm[1])) : 0;
          }
        }
        return {
          key: viewInfo.key,
          guestVis,
          refBottom: rr ? rr.bottom : -1,
          cardTop: cr ? cr.top : -1,
          gap: rr && cr ? cr.top - rr.bottom : -999,
          radius: ccs ? ccs.borderRadius : '',
          padding: ccs ? ccs.padding : '',
          titleVis: Boolean(tr && tr.width > 0 && tr.height > 0),
          titleFs: tcs ? tcs.fontSize : '',
          titleColor: tcs ? tcs.color : '',
          calcInside,
          communityHeadBorder,
          communityHeadBgAlpha,
          overflowX,
        };
      }, { viewInfo: v, isClean: c.style === 'clean' });
      groupBRows.push(m);
      assert.equal(m.overflowX, false, `[${c.label}] Group B ${v.key} horizontal overflow`);
      if (v.key === 'calculator') {
        if (c.style === 'clean' && c.w <= 760) {
          assert.equal(m.titleVis, false, `[${c.label}] Clean mobile must hide duplicate calculator h2`);
        } else {
          assert.equal(m.calcInside, true, `[${c.label}] Calculator h2 must sit inside outer #calculatorPage card`);
        }
      }
      if (v.key === 'community') {
        assert.equal(m.communityHeadBorder, 0, `[${c.label}] Community .section-title must not have a card border`);
        assert.equal(m.communityHeadBgAlpha, 0, `[${c.label}] Community .section-title must have transparent background (no card-in-card)`);
      }
    }

    const bGaps = groupBRows.map(x => x.gap);
    const bGapSpread = Math.max(...bGaps) - Math.min(...bGaps);
    const bRadii = [...new Set(groupBRows.map(x => x.radius))];
    const bPads = [...new Set(groupBRows.map(x => x.padding))];
    const visibleTitles = groupBRows.filter(x => x.titleVis);
    const bTitleFs = [...new Set(visibleTitles.map(x => x.titleFs))];
    const bTitleColors = [...new Set(visibleTitles.map(x => x.titleColor))];
    const guestVisSet = [...new Set(groupBRows.map(x => x.guestVis))];

    console.log(`  [${c.label}] Group B: ` + groupBRows.map(x => `${x.key}(gap=${r1(x.gap)}, r=${x.radius}, pad=${x.padding}, h2=${x.titleVis ? x.titleFs : 'hidden'})`).join(' | '));
    console.log(`    -> gapSpread=${r1(bGapSpread)}px, radii=${JSON.stringify(bRadii)}, pads=${JSON.stringify(bPads)}, titleFs=${JSON.stringify(bTitleFs)}, guestVis=${JSON.stringify(guestVisSet)}`);

    assert.ok(bGapSpread <= 1, `[${c.label}] Group B gap spread must be <= 1px, got ${r1(bGapSpread)}px: ${JSON.stringify(groupBRows.map(x => [x.key, r1(x.gap), x.guestVis]))}`);
    assert.equal(bRadii.length, 1, `[${c.label}] Group B border-radius must match across all pages: ${JSON.stringify(groupBRows.map(x => [x.key, x.radius]))}`);
    assert.equal(bPads.length, 1, `[${c.label}] Group B card padding must match across all pages: ${JSON.stringify(groupBRows.map(x => [x.key, x.padding]))}`);
    assert.equal(bTitleFs.length, 1, `[${c.label}] Group B visible h2 font-size must match: ${JSON.stringify(visibleTitles.map(x => [x.key, x.titleFs]))}`);
    assert.equal(bTitleColors.length, 1, `[${c.label}] Group B visible h2 color must match: ${JSON.stringify(visibleTitles.map(x => [x.key, x.titleColor]))}`);
    assert.equal(guestVisSet.length, 1, `[${c.label}] Group B #guestDemoTools visibility must be consistent across all pages: ${JSON.stringify(groupBRows.map(x => [x.key, x.guestVis]))}`);

    await ctx.close();
  }

  // ==========================================================================
  // 3. NORMAL DIALOGS UNIFICATION (Desktop 1440 Classic)
  // ==========================================================================
  console.log('\n=== 3. NORMAL DIALOGS UNIFICATION ===');
  {
    const ctx = await createLoggedInContext({ width: 1440, height: 900 });
    const page = await ctx.newPage();
    page.on('pageerror', e => pageErrors.push('[dialogs] ' + e.message));
    await page.goto(server.url, { waitUntil: 'domcontentloaded' });
    await waitAppReady(page);

    const dialogSpecs = [
      { id: 'appearanceDialog', open: () => page.evaluate(() => show('appearanceDialog')) },
      { id: 'accountsDialog', open: () => page.evaluate(() => { accountsList(); show('accountsDialog'); }) },
      { id: 'helpDialog', open: () => page.evaluate(() => show('helpDialog')) },
      { id: 'siteAccountDialog', open: () => page.evaluate(() => { renderAccountCenter(); show('siteAccountDialog'); }) },
      { id: 'bindDialog', open: () => page.evaluate(() => show('bindDialog')) },
      { id: 'feedbackDialog', open: () => page.click('#siteFeedbackBtn') },
      { id: 'notificationsDialog100', open: () => page.evaluate(() => window.openNotifications100()) },
    ];
    const dlgMetrics = [];
    for (const d of dialogSpecs) {
      await d.open();
      await page.locator(`#${d.id}[open]`).waitFor({ timeout: 10000 });
      await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
      const m = await page.evaluate(id => {
        const el = document.getElementById(id);
        const head = el.querySelector('.dialoghead');
        const closeBtn = head?.querySelector('.close, button:last-of-type');
        const ecs = getComputedStyle(el);
        const hr = head?.getBoundingClientRect();
        const cr = closeBtn?.getBoundingClientRect();
        return {
          id,
          padding: ecs.padding,
          radius: ecs.borderRadius,
          headH: hr ? Math.round(hr.height) : -1,
          closeW: cr ? Math.round(cr.width) : -1,
          closeH: cr ? Math.round(cr.height) : -1,
        };
      }, d.id);
      dlgMetrics.push(m);
      console.log(`  #${m.id}: pad="${m.padding}" r=${m.radius} headH=${m.headH}px close=${m.closeW}x${m.closeH}`);
      await page.keyboard.press('Escape');
      await page.waitForFunction(id => !document.getElementById(id)?.open, d.id);
    }

    assert.equal(new Set(dlgMetrics.map(d => d.padding)).size, 1, `Normal dialogs padding must match: ${JSON.stringify(dlgMetrics)}`);
    assert.equal(new Set(dlgMetrics.map(d => d.radius)).size, 1, `Normal dialogs border-radius must match: ${JSON.stringify(dlgMetrics)}`);
    assert.ok(Math.max(...dlgMetrics.map(d => d.headH)) - Math.min(...dlgMetrics.map(d => d.headH)) <= 1, `Normal dialogs .dialoghead height must match: ${JSON.stringify(dlgMetrics)}`);
    assert.ok(Math.max(...dlgMetrics.map(d => d.closeH)) - Math.min(...dlgMetrics.map(d => d.closeH)) <= 1, `Normal dialogs close button height must match: ${JSON.stringify(dlgMetrics)}`);
    assert.ok(Math.max(...dlgMetrics.map(d => d.closeW)) - Math.min(...dlgMetrics.map(d => d.closeW)) <= 2, `Normal dialogs close button width must match: ${JSON.stringify(dlgMetrics)}`);
    await ctx.close();
  }

  // ==========================================================================
  // 4. SUBTABS / SEGMENTED SWITCH TRACKS UNIFICATION (Desktop 1440 & Mobile 390)
  // ==========================================================================
  console.log('\n=== 4. SUBTABS / SEGMENTED SWITCHES UNIFICATION ===');
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    const page = await ctx.newPage();
    page.on('pageerror', e => pageErrors.push(`[subtabs-${w}] ${e.message}`));
    await page.goto(server.url, { waitUntil: 'domcontentloaded' });
    await waitAppReady(page);

    const subtabSpecs = [
      { tab: 'records', track: '#recordsTools .record-segments', btn: '#recordsTools .record-segments > .btn' },
      { tab: 'versions', track: '#versionPage .version-subtabs120', btn: '#versionPage .version-subtabs120 > .btn' },
      { tab: 'community', track: '#communityPage .community-tabs', btn: '#communityPage .community-tabs > .btn' },
      { tab: 'leaderboard', track: '#leaderboardPage .lb-tabs107', btn: '#leaderboardPage .lb-tabs107 > .btn' },
      { tab: 'games', track: '#gamesPage .games-mode-switch189', btn: '#gamesPage .games-mode-switch189 > .gms-btn189' },
      { tab: 'activity', track: '#activityPage .ah-subtabs', btn: '#activityPage .ah-subtabs > .ah-subtab' },
    ];
    const rows = [];
    for (const s of subtabSpecs) {
      await switchTab(page, s.tab);
      const m = await page.evaluate(({ tab, track, btn }) => {
        const t = document.querySelector(track);
        const b = document.querySelector(btn);
        if (!t || !b || !t.getClientRects().length) return { tab, skipped: true };
        return {
          tab,
          trackH: Math.round(t.getBoundingClientRect().height),
          btnH: Math.round(b.getBoundingClientRect().height),
        };
      }, s);
      if (!m.skipped) rows.push(m);
    }
    console.log(`  [${w}x${h}] ` + rows.map(r => `${r.tab}(track=${r.trackH}px, btn=${r.btnH}px)`).join(' | '));
    const trackHs = rows.map(r => r.trackH);
    const btnHs = rows.map(r => r.btnH);
    assert.ok(Math.max(...trackHs) - Math.min(...trackHs) <= 1, `[${w}] Subtab outer heights must match: ${JSON.stringify(rows)}`);
    assert.ok(Math.max(...btnHs) - Math.min(...btnHs) <= 1, `[${w}] Subtab button heights must match: ${JSON.stringify(rows)}`);
    await ctx.close();
  }

  assert.deepEqual(pageErrors, [], `Unexpected page errors: ${pageErrors.join('\n')}`);
  console.log('\nPASS layout-unify-browser: all appearance, Group A, Group B, dialog, subtab & overflow assertions passed.');
} finally {
  await browser.close();
  await server.close();
}
