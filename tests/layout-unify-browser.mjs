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

const A_TABS = ['profile', 'records', 'op'];
const B_TABS = ['versions', 'community', 'calculator', 'leaderboard', 'games', 'activity'];

const settle = async (page) => {
  await page.evaluate(async () => {
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const anims = document.getAnimations?.() || [];
    await Promise.allSettled(anims.filter((a) => a.effect?.getTiming?.().iterations !== Infinity).map((a) => a.finished));
    await new Promise((r) => requestAnimationFrame(r));
  });
};

async function switchTab(page, tab) {
  await page.evaluate((t) => {
    const btn = document.querySelector(`nav.tabs .tab[data-tab="${t}"]`);
    if (btn) btn.click();
    else if (typeof goto === 'function') goto(t);
  }, tab);
  if (tab === 'versions') {
    await page.waitForSelector('#versionPage:not([hidden]) .version-heading', { timeout: 10000 });
  } else if (tab === 'community') {
    await page.waitForSelector('#communityPage:not([hidden]) .section-title', { timeout: 10000 });
  } else if (tab === 'calculator') {
    await page.waitForSelector('#calculatorPage:not([hidden]) .calc-workbench-head', { timeout: 10000 });
  } else if (tab === 'leaderboard') {
    await page.waitForSelector('#leaderboardPage:not([hidden]) .lb-container107', { timeout: 10000 });
  } else if (tab === 'games') {
    await page.waitForSelector('#gamesPage:not([hidden]) .games-page-head167', { timeout: 10000 });
  } else if (tab === 'activity') {
    await page.waitForSelector('#activityPage:not([hidden]) .ah-topbar', { timeout: 10000 });
  } else if (tab === 'profile') {
    await page.waitForSelector('#profilePage:not([hidden])', { timeout: 10000 });
  } else if (tab === 'records') {
    await page.waitForSelector('#recordsTools:not([hidden])', { timeout: 10000 });
  } else if (tab === 'op') {
    await page.waitForSelector('#achievementConsole:not([hidden])', { timeout: 10000 });
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await settle(page);
}

async function setUiStyle(page, style, scheme = 'light') {
  await page.evaluate(async ({ s, sc }) => {
    if (window.DeepChuniCleanUI174) {
      window.DeepChuniCleanUI174.setStyle(s);
      if (s === 'clean') {
        window.DeepChuniCleanUI174.setScheme(sc);
        if (typeof ensureCss198 === 'function') await ensureCss198('clean', 'cleanUiCss198');
      }
    }
  }, { s: style, sc: scheme });
  if (style === 'clean') {
    await page.waitForFunction(() => Boolean(document.getElementById('cleanUiCss198')?.sheet), { timeout: 10000 });
  }
  await settle(page);
}

async function measureGroupA(page, { mobile }) {
  const out = {};
  for (const tab of A_TABS) {
    await switchTab(page, tab);
    out[tab] = await page.evaluate(({ t, isMobile }) => {
      const targetSel = t === 'profile' ? '#profilePage' : t === 'records' ? '#recordsTools' : '#achievementConsole';
      const target = document.querySelector(targetSel);
      const ctrl = isMobile ? document.querySelector('details#recordsOptions88') : document.querySelector('#constantTools');
      const wrap = isMobile ? document.querySelector('#opTopControls108') : null;
      const ctrlRect = ctrl ? ctrl.getBoundingClientRect() : null;
      const wrapRect = wrap ? wrap.getBoundingClientRect() : null;
      const targetRect = target ? target.getBoundingClientRect() : null;
      const barBottom = wrapRect ? wrapRect.bottom : (ctrlRect ? ctrlRect.bottom : 0);
      return {
        ctrlTop: ctrlRect ? Number(ctrlRect.top.toFixed(1)) : null,
        ctrlHeight: ctrlRect ? Number(ctrlRect.height.toFixed(1)) : null,
        wrapHeight: wrapRect ? Number(wrapRect.height.toFixed(1)) : null,
        targetTop: targetRect ? Number(targetRect.top.toFixed(1)) : null,
        gap: ctrlRect && targetRect ? Number((targetRect.top - barBottom).toFixed(1)) : null,
        overflowX: document.documentElement.scrollWidth - window.innerWidth,
      };
    }, { t: tab, isMobile: mobile });
  }
  return out;
}

async function measureGroupB(page, { style }) {
  const out = {};
  for (const tab of B_TABS) {
    await switchTab(page, tab);
    out[tab] = await page.evaluate(({ t, st }) => {
      const refEl = st === 'clean' ? document.querySelector('body > header') : document.querySelector('nav.tabs');
      const cardSel =
        t === 'versions' ? '#versionPage' :
        t === 'community' ? '#communityPage' :
        t === 'calculator' ? '#calculatorPage' :
        t === 'leaderboard' ? '#leaderboardPage > .lb-container107' :
        t === 'activity' ? '#activityPage' :
        '#gamesPage';
      const titleSel =
        t === 'versions' ? '#versionPage .version-heading > h2' :
        t === 'community' ? '#communityPage > .section-title > h2' :
        t === 'calculator' ? '#calculatorPage .calc-workbench-head h2' :
        t === 'leaderboard' ? '#leaderboardPage .leaderboard-heading > h2' :
        t === 'activity' ? '#activityPage .ah-topbar > h2' :
        '#gamesPage .games-page-head167 > h2';
      const headSel =
        t === 'versions' ? '#versionPage .version-heading' :
        t === 'community' ? '#communityPage > .section-title' :
        t === 'calculator' ? '#calculatorPage .calc-workbench-head' :
        t === 'leaderboard' ? '#leaderboardPage .lb-header107' :
        t === 'activity' ? '#activityPage .ah-topbar' :
        '#gamesPage .games-page-head167';
      const refRect = refEl?.getBoundingClientRect();
      const card = document.querySelector(cardSel);
      const cardRect = card?.getBoundingClientRect();
      const cardCs = card ? getComputedStyle(card) : null;
      const title = document.querySelector(titleSel);
      const titleCs = title ? getComputedStyle(title) : null;
      const head = document.querySelector(headSel);
      const headRect = head?.getBoundingClientRect();
      const headCs = head ? getComputedStyle(head) : null;
      const guest = document.querySelector('#guestDemoTools');
      const guestVisible = Boolean(guest && !guest.hidden && guest.getClientRects().length > 0 && getComputedStyle(guest).display !== 'none');
      return {
        refBottom: refRect ? Number(refRect.bottom.toFixed(1)) : null,
        cardTop: cardRect ? Number(cardRect.top.toFixed(1)) : null,
        gap: refRect && cardRect ? Number((cardRect.top - refRect.bottom).toFixed(1)) : null,
        padding: cardCs ? `${cardCs.paddingTop} ${cardCs.paddingRight} ${cardCs.paddingBottom} ${cardCs.paddingLeft}` : null,
        radius: cardCs ? cardCs.borderTopLeftRadius : null,
        borderTopW: cardCs ? parseFloat(cardCs.borderTopWidth) : 0,
        titleVisible: Boolean(title && title.getClientRects().length > 0 && titleCs?.display !== 'none'),
        titleFontSize: titleCs ? titleCs.fontSize : null,
        titleColor: titleCs ? titleCs.color : null,
        headHeight: headRect ? Number(headRect.height.toFixed(1)) : null,
        headInsideCard: Boolean(headRect && cardRect && headRect.top >= cardRect.top - 0.5 && headRect.bottom <= cardRect.bottom + 0.5),
        headBg: headCs ? headCs.backgroundColor : null,
        headTopBorderW: headCs ? parseFloat(headCs.borderTopWidth) : 0,
        guestVisible,
        overflowX: document.documentElement.scrollWidth - window.innerWidth,
      };
    }, { t: tab, st: style });
  }
  return out;
}

async function seedLoggedInContext() {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const headers = { Origin: server.url };
  const reg = await ctx.request.post(server.url + '/api/auth/register', {
    headers,
    data: { username: 'layout_unify_user', password: 'layout-unify-password-123' },
  });
  assert.equal(reg.status(), 201);
  const { user } = await reg.json();
  const now = Date.now();
  const player = {
    name: 'LAYOUT_TEST',
    friend_code: '1008899001122',
    rating: 16.85,
    rating_possession: 'gold',
    character: { id: 101, name: 'Test Chara', level: 20 },
    net: { board: 'gold', boardSource: 'profile', op: 112000, opPct: 94.3, lastPlay: '2026/12/20 12:00' },
  };
  await server.DB.prepare(
    "INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,summary_meta,synced_at) VALUES(?,?,'direct','direct-cloud226',?,'{}',?,?,?,?)"
  ).bind(
    'src-layout-unify',
    user.id,
    player.friend_code,
    JSON.stringify({ player, scores: [{ id: 3, level_index: 3, score: 1008500, full_combo: 'alljustice' }], partial: false, meta: { provider: 'DeepChuni 直连' } }),
    JSON.stringify({ board: 'gold', avatar: 'avatar-blue-whale-reference' }),
    JSON.stringify({ player, cnOp: 90, cnOpMax: 118726, cnOpMaxBase: 118726, cnOpPct: 0.08, cnRating: 16.85, synced: { board: 'gold', op: 112000, opPct: 94.3 } }),
    now
  ).run();
  await server.DB.prepare('UPDATE users SET active_source_id=? WHERE id=?').bind('src-layout-unify', user.id).run();
  return ctx;
}

const spread = (vals) => Number((Math.max(...vals) - Math.min(...vals)).toFixed(2));

try {
  const pageErrors = [];
  const guestCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const guestPage = await guestCtx.newPage();
  guestPage.on('pageerror', (e) => pageErrors.push(`guest: ${e.message}`));
  await guestPage.goto(server.url, { waitUntil: 'domcontentloaded' });
  await guestPage.waitForFunction(() => typeof current !== 'undefined' && current && queryCatalog && !queryBusy, { timeout: 20000 });

  const authCtx = await seedLoggedInContext();
  const authPage = await authCtx.newPage();
  authPage.on('pageerror', (e) => pageErrors.push(`auth: ${e.message}`));
  await authPage.goto(server.url, { waitUntil: 'domcontentloaded' });
  await authPage.waitForFunction(() => typeof current !== 'undefined' && current?.sourceId === 'src-layout-unify' && queryCatalog && !queryBusy, { timeout: 20000 });

  // 1. Appearance Dialog measurements (Desktop 1440 & Mobile 390)
  console.log('\n=== 1. APPEARANCE DIALOG ===');
  for (const vp of [{ name: '1440x900', width: 1440, height: 900 }, { name: '390x844', width: 390, height: 844 }]) {
    await guestPage.setViewportSize({ width: vp.width, height: vp.height });
    await setUiStyle(guestPage, 'classic');
    await guestPage.click('#appearanceBtn');
    await guestPage.locator('#appearanceDialog[open]').waitFor();
    await settle(guestPage);
    const appMetrics = await guestPage.evaluate(() => {
      const dlg = document.getElementById('appearanceDialog');
      const r = dlg.getBoundingClientRect();
      const head = dlg.querySelector('.dialoghead');
      const hr = head.getBoundingClientRect();
      const firstRow = [...dlg.querySelectorAll('.appearance-row')].find((el) => el.getClientRects().length > 0);
      const fr = firstRow?.getBoundingClientRect();
      const labels = [...dlg.querySelectorAll('.appearance-label')].filter((el) => el.getClientRects().length > 0);
      const labelSizes = labels.map((el) => ({ text: el.textContent.trim(), tag: el.tagName, fs: getComputedStyle(el).fontSize }));
      const dividers = [head, ...dlg.querySelectorAll('.appearance-row'), dlg.querySelector('.appearance-foot')].filter(Boolean).reduce((n, el) => {
        if (el.getClientRects().length === 0) return n;
        const cs = getComputedStyle(el);
        return n + (parseFloat(cs.borderTopWidth) > 0 ? 1 : 0) + (parseFloat(cs.borderBottomWidth) > 0 ? 1 : 0);
      }, 0);
      return {
        width: Number(r.width.toFixed(1)),
        height: Number(r.height.toFixed(1)),
        headHeight: Number(hr.height.toFixed(1)),
        topToFirstRow: fr ? Number((fr.top - r.top).toFixed(1)) : null,
        labelSizes,
        dividers,
        overflowX: dlg.scrollWidth - dlg.clientWidth,
        docOverflowX: document.documentElement.scrollWidth - window.innerWidth,
      };
    });
    console.log(`Appearance (${vp.name} classic):`, JSON.stringify(appMetrics));
    if (vp.width === 1440) {
      assert.ok(appMetrics.height < 340, `Appearance dialog height should be compact (<340px), got ${appMetrics.height}px`);
      assert.ok(appMetrics.topToFirstRow <= 80, `Top-to-first-row should be compact (<=80px), got ${appMetrics.topToFirstRow}px`);
    }
    const uniqueFs = new Set(appMetrics.labelSizes.map((l) => l.fs));
    assert.equal(uniqueFs.size, 1, `All appearance labels must share one font-size, got ${JSON.stringify(appMetrics.labelSizes)}`);
    assert.ok(appMetrics.dividers <= 1, `Appearance dialog should have <= 1 horizontal divider, got ${appMetrics.dividers}`);
    assert.ok(appMetrics.overflowX <= 1 && appMetrics.docOverflowX <= 1, `Appearance dialog overflowed on ${vp.name}`);

    // Functional check on desktop: slider + reset
    if (vp.width === 1440) {
      await guestPage.evaluate(() => {
        const s = document.getElementById('sceneStrength');
        s.value = '0.5';
        s.dispatchEvent(new Event('input', { bubbles: true }));
      });
      assert.equal(await guestPage.locator('#sceneStrengthOut').textContent(), '50%');
      await guestPage.click('#appearanceReset');
      assert.equal(await guestPage.locator('#sceneStrengthOut').textContent(), '100%');
    }
    await guestPage.locator('#appearanceDialog .close').click();
    await guestPage.waitForFunction(() => !document.getElementById('appearanceDialog')?.open);
  }

  // 2. Group A & Group B across 4 combos x Guest & Logged-in
  const COMBOS = [
    { name: 'desktop-classic', width: 1440, height: 900, style: 'classic', mobile: false },
    { name: 'desktop-clean', width: 1440, height: 900, style: 'clean', mobile: false },
    { name: 'mobile-classic', width: 390, height: 844, style: 'classic', mobile: true },
    { name: 'mobile-clean', width: 390, height: 844, style: 'clean', mobile: true },
  ];

  console.log('\n=== 2. GROUP A (profile / records / op) ===');
  for (const combo of COMBOS) {
    for (const [persona, page] of [['guest', guestPage], ['auth', authPage]]) {
      await page.setViewportSize({ width: combo.width, height: combo.height });
      await setUiStyle(page, combo.style);
      const resA = await measureGroupA(page, { mobile: combo.mobile });
      console.log(`Group A [${combo.name} | ${persona}]:`, JSON.stringify(resA));
      const gaps = A_TABS.map((t) => resA[t].gap);
      assert.ok(spread(gaps) <= 1, `Group A gap mismatch in ${combo.name}|${persona}: ${JSON.stringify(resA)}`);
      if (combo.mobile) {
        const heights = A_TABS.map((t) => resA[t].ctrlHeight);
        assert.ok(spread(heights) <= 1, `Group A mobile fold height mismatch in ${combo.name}|${persona}: ${JSON.stringify(resA)}`);
      }
      for (const t of A_TABS) {
        assert.ok(resA[t].overflowX <= 1, `Horizontal overflow in Group A ${combo.name}|${persona}|${t}: ${resA[t].overflowX}px`);
      }
    }
  }

  console.log('\n=== 3. GROUP B (versions / community / calculator / leaderboard / games / activity) ===');
  for (const combo of COMBOS) {
    for (const [persona, page] of [['guest', guestPage], ['auth', authPage]]) {
      await page.setViewportSize({ width: combo.width, height: combo.height });
      await setUiStyle(page, combo.style);
      const resB = await measureGroupB(page, { style: combo.style });
      console.log(`Group B [${combo.name} | ${persona}]:`);
      for (const t of B_TABS) {
        console.log(`  ${t.padEnd(11)} gap=${resB[t].gap} top=${resB[t].cardTop} pad="${resB[t].padding}" r=${resB[t].radius} h2=${resB[t].titleVisible ? resB[t].titleFontSize : 'HIDDEN'} c=${resB[t].titleColor} headH=${resB[t].headHeight} guest=${resB[t].guestVisible} ovX=${resB[t].overflowX}`);
      }
      const gaps = B_TABS.map((t) => resB[t].gap);
      assert.ok(spread(gaps) <= 1, `Group B gap mismatch in ${combo.name}|${persona}: ${JSON.stringify(gaps)}`);
      const radii = new Set(B_TABS.map((t) => resB[t].radius));
      assert.equal(radii.size, 1, `Group B border-radius mismatch in ${combo.name}|${persona}: ${[...radii].join(', ')}`);
      const pads = new Set(B_TABS.map((t) => resB[t].padding));
      assert.equal(pads.size, 1, `Group B padding mismatch in ${combo.name}|${persona}: ${[...pads].join(' | ')}`);
      const guestStates = new Set(B_TABS.map((t) => resB[t].guestVisible));
      assert.equal(guestStates.size, 1, `Group B guest demo bar visibility inconsistent in ${combo.name}|${persona}`);

      // Calculator title must be inside bordered outer card
      assert.ok(resB.calculator.borderTopW > 0, `Calculator outer card must have border in ${combo.name}|${persona}`);
      assert.equal(resB.calculator.headInsideCard, true, `Calculator header must sit inside outer card in ${combo.name}|${persona}`);

      // Community page must NOT be card-in-card
      assert.ok(resB.community.borderTopW > 0, `Community outer card must have border in ${combo.name}|${persona}`);
      assert.equal(resB.community.headTopBorderW, 0, `Community .section-title must not be a separate bordered card in ${combo.name}|${persona}`);
      assert.equal(resB.community.headBg, 'rgba(0, 0, 0, 0)', `Community .section-title must have transparent bg in ${combo.name}|${persona}`);

      // Visible B-group titles must share identical font-size & color
      const visibleTitles = B_TABS.filter((t) => resB[t].titleVisible);
      const titleSizes = new Set(visibleTitles.map((t) => resB[t].titleFontSize));
      const titleColors = new Set(visibleTitles.map((t) => resB[t].titleColor));
      assert.equal(titleSizes.size, 1, `Group B title font-size mismatch in ${combo.name}|${persona}: ${JSON.stringify(visibleTitles.map((t) => [t, resB[t].titleFontSize]))}`);
      assert.equal(titleColors.size, 1, `Group B title color mismatch in ${combo.name}|${persona}: ${JSON.stringify(visibleTitles.map((t) => [t, resB[t].titleColor]))}`);

      // Clean mobile must hide duplicate calculator h2
      if (combo.style === 'clean' && combo.mobile) {
        assert.equal(resB.calculator.titleVisible, false, 'Clean mobile must hide duplicate calculator h2');
      }

      for (const t of B_TABS) {
        assert.ok(resB[t].overflowX <= 1, `Horizontal overflow in Group B ${combo.name}|${persona}|${t}: ${resB[t].overflowX}px`);
      }
    }
  }

  // 4. Dialogs unification (Desktop 1440 classic)
  console.log('\n=== 4. DIALOGS UNIFICATION (1440 classic) ===');
  await guestPage.setViewportSize({ width: 1440, height: 900 });
  await setUiStyle(guestPage, 'classic');
  const stdDialogs = [
    ['appearanceDialog', () => show('appearanceDialog')],
    ['accountsDialog', () => { accountsList(); show('accountsDialog'); }],
    ['helpDialog', () => show('helpDialog')],
    ['siteAccountDialog', () => { renderAccountCenter(); show('siteAccountDialog'); }],
    ['feedbackDialog', () => document.getElementById('siteFeedbackBtn')?.click()],
  ];
  const dlgMetrics = {};
  for (const [id, openFn] of stdDialogs) {
    await guestPage.evaluate(openFn);
    await guestPage.locator(`#${id}[open]`).waitFor({ timeout: 10000 });
    await settle(guestPage);
    dlgMetrics[id] = await guestPage.evaluate((did) => {
      const dlg = document.getElementById(did);
      const cs = getComputedStyle(dlg);
      const head = dlg.querySelector('.dialoghead');
      const hr = head?.getBoundingClientRect();
      const closeBtn = head?.querySelector('.close, button:last-of-type');
      const cr = closeBtn?.getBoundingClientRect();
      return {
        padding: `${cs.paddingTop} ${cs.paddingRight} ${cs.paddingBottom} ${cs.paddingLeft}`,
        radius: cs.borderTopLeftRadius,
        headH: hr ? Number(hr.height.toFixed(1)) : null,
        closeW: cr ? Number(cr.width.toFixed(1)) : null,
        closeH: cr ? Number(cr.height.toFixed(1)) : null,
        overflowX: dlg.scrollWidth - dlg.clientWidth,
      };
    }, id);
    console.log(`Dialog [${id}]:`, JSON.stringify(dlgMetrics[id]));
    await guestPage.evaluate((did) => document.getElementById(did)?.close(), id);
  }
  const stdIds = Object.keys(dlgMetrics);
  assert.equal(new Set(stdIds.map((i) => dlgMetrics[i].padding)).size, 1, `Standard dialog padding mismatch: ${JSON.stringify(dlgMetrics)}`);
  assert.equal(new Set(stdIds.map((i) => dlgMetrics[i].radius)).size, 1, `Standard dialog radius mismatch: ${JSON.stringify(dlgMetrics)}`);
  assert.ok(spread(stdIds.map((i) => dlgMetrics[i].headH)) <= 1, `Standard dialog head height mismatch: ${JSON.stringify(dlgMetrics)}`);
  assert.ok(spread(stdIds.map((i) => dlgMetrics[i].closeH)) <= 1, `Standard dialog close button height mismatch: ${JSON.stringify(dlgMetrics)}`);

  // Special dialogs header consistency (#mascotGallery, #toolboxDialog)
  const specDialogs = [
    ['mascotGallery', () => document.getElementById('mascotGalleryBtn')?.click()],
    ['toolboxDialog', () => openToolboxDialog()],
  ];
  for (const [id, openFn] of specDialogs) {
    await guestPage.evaluate(openFn);
    await guestPage.locator(`#${id}[open]`).waitFor({ timeout: 10000 });
    await settle(guestPage);
    const m = await guestPage.evaluate((did) => {
      const dlg = document.getElementById(did);
      const head = dlg.querySelector('.dialoghead');
      const hr = head?.getBoundingClientRect();
      const closeBtn = head?.querySelector('.close, button:last-of-type');
      const cr = closeBtn?.getBoundingClientRect();
      return { headH: hr ? Number(hr.height.toFixed(1)) : null, closeH: cr ? Number(cr.height.toFixed(1)) : null };
    }, id);
    console.log(`Special Dialog [${id}]:`, JSON.stringify(m));
    assert.ok(Math.abs(m.headH - dlgMetrics.appearanceDialog.headH) <= 1, `Special dialog ${id} headH (${m.headH}) must match standard (${dlgMetrics.appearanceDialog.headH})`);
    assert.ok(Math.abs(m.closeH - dlgMetrics.appearanceDialog.closeH) <= 1, `Special dialog ${id} closeH (${m.closeH}) must match standard (${dlgMetrics.appearanceDialog.closeH})`);
    await guestPage.evaluate((did) => document.getElementById(did)?.close(), id);
  }

  // Also check #accountsDialog intro-to-demo spacing and auth-only dialogs (#notificationsDialog100, #profileEditor)
  await guestPage.evaluate(() => { accountsList(); show('accountsDialog'); });
  await guestPage.locator('#accountsDialog[open]').waitFor();
  await settle(guestPage);
  const accGap = await guestPage.evaluate(() => {
    const desc = document.getElementById('sourcesDescription')?.getBoundingClientRect();
    const list = document.getElementById('accountList')?.getBoundingClientRect();
    const grid = document.querySelector('#accountList .demo-player-grid')?.getBoundingClientRect();
    return {
      descToList: desc && list ? Number((list.top - desc.bottom).toFixed(1)) : null,
      descToGrid: desc && grid ? Number((grid.top - desc.bottom).toFixed(1)) : null,
    };
  });
  console.log('AccountsDialog spacing:', JSON.stringify(accGap));
  assert.ok(accGap.descToList <= 12, `#accountsDialog sourcesDescription-to-accountList gap should be tight (<=12px), got ${accGap.descToList}px`);
  await guestPage.evaluate(() => document.getElementById('accountsDialog')?.close());

  await authPage.setViewportSize({ width: 1440, height: 900 });
  await setUiStyle(authPage, 'classic');
  await switchTab(authPage, 'profile');
  await authPage.evaluate(() => document.getElementById('editProfile')?.click());
  await authPage.locator('#profileEditor[open]').waitFor({ timeout: 10000 });
  await settle(authPage);
  const peMetrics = await authPage.evaluate(() => {
    const dlg = document.getElementById('profileEditor');
    const hr = dlg.querySelector('.dialoghead')?.getBoundingClientRect();
    const cr = dlg.querySelector('.dialoghead .close')?.getBoundingClientRect();
    return { headH: hr ? Number(hr.height.toFixed(1)) : null, closeH: cr ? Number(cr.height.toFixed(1)) : null };
  });
  console.log('Special Dialog [profileEditor]:', JSON.stringify(peMetrics));
  assert.ok(Math.abs(peMetrics.headH - dlgMetrics.appearanceDialog.headH) <= 1, `profileEditor headH (${peMetrics.headH}) must match standard (${dlgMetrics.appearanceDialog.headH})`);
  assert.ok(Math.abs(peMetrics.closeH - dlgMetrics.appearanceDialog.closeH) <= 1, `profileEditor closeH (${peMetrics.closeH}) must match standard (${dlgMetrics.appearanceDialog.closeH})`);
  await authPage.evaluate(() => document.getElementById('profileEditor')?.close());

  // Also check dark themes (paradiselost & clean-dark) on desktop 1440
  console.log('\n=== 4B. DARK THEME CHECK (paradiselost & clean-dark) ===');
  await guestPage.evaluate(async () => {
    localStorage.setItem('chuni-art-theme', 'paradiselost');
    await applyVisualTheme();
  });
  await guestPage.waitForFunction(() => document.body.dataset.artTheme === 'paradiselost');
  await settle(guestPage);
  const plB = await measureGroupB(guestPage, { style: 'classic' });
  assert.ok(spread(B_TABS.map((t) => plB[t].gap)) <= 1, `Group B gap mismatch in paradiselost`);
  assert.equal(new Set(B_TABS.map((t) => plB[t].titleColor)).size, 1, `Group B title color mismatch in paradiselost`);
  console.log('PARADISE LOST Group B:', B_TABS.map((t) => `${t}:gap=${plB[t].gap},r=${plB[t].radius},c=${plB[t].titleColor}`).join(' | '));
  await guestPage.evaluate(async () => {
    localStorage.setItem('chuni-art-theme', 'xvx');
    await applyVisualTheme();
  });
  await guestPage.waitForFunction(() => document.body.dataset.artTheme === 'xvx');

  await setUiStyle(guestPage, 'clean', 'dark');
  const cdB = await measureGroupB(guestPage, { style: 'clean' });
  assert.ok(spread(B_TABS.map((t) => cdB[t].gap)) <= 1, `Group B gap mismatch in clean-dark`);
  assert.equal(new Set(B_TABS.map((t) => cdB[t].radius)).size, 1, `Group B radius mismatch in clean-dark`);
  assert.equal(new Set(B_TABS.map((t) => cdB[t].titleColor)).size, 1, `Group B title color mismatch in clean-dark`);
  console.log('Clean Dark Group B:', B_TABS.map((t) => `${t}:gap=${cdB[t].gap},r=${cdB[t].radius},c=${cdB[t].titleColor}`).join(' | '));
  await setUiStyle(guestPage, 'classic');

  // 5. Sub-tabs / Segmented controls & Header controls unification
  console.log('\n=== 5. SEGMENTED SUB-TABS & HEADER CONTROLS ===');
  for (const vp of [{ name: '1440', width: 1440, height: 900 }, { name: '390', width: 390, height: 844 }]) {
    await guestPage.setViewportSize({ width: vp.width, height: vp.height });
    await setUiStyle(guestPage, 'classic');
    const segSpec = [
      ['records', '#recordsTools .record-segments', '#recordsTools .record-segments > .btn'],
      ['versions', '#versionPage .version-subtabs120', '#versionPage .version-subtabs120 > .btn'],
      ['community', '#communityPage .community-tabs', '#communityPage .community-tabs > .btn'],
      ['leaderboard', '#leaderboardPage .lb-tabs107', '#leaderboardPage .lb-tabs107 > .btn'],
      ['games', '#gamesPage .games-mode-switch189', '#gamesPage .games-mode-switch189 > .gms-btn189'],
      ['activity', '#activityPage .ah-subtabs', '#activityPage .ah-subtabs > .ah-subtab'],
    ];
    const segRes = {};
    for (const [tab, boxSel, btnSel] of segSpec) {
      await switchTab(guestPage, tab);
      const m = await guestPage.evaluate(({ bs, bts }) => {
        const box = document.querySelector(bs);
        const btn = document.querySelector(bts);
        if (!box || !btn || box.getClientRects().length === 0) return null;
        return {
          boxH: Number(box.getBoundingClientRect().height.toFixed(1)),
          btnH: Number(btn.getBoundingClientRect().height.toFixed(1)),
        };
      }, { bs: boxSel, bts: btnSel });
      if (m) segRes[tab] = m;
    }
    console.log(`Sub-tabs (${vp.name}px):`, JSON.stringify(segRes));
    const keys = Object.keys(segRes);
    assert.ok(keys.length >= 5, 'Expected at least 5 visible sub-tab bars');
    assert.ok(spread(keys.map((k) => segRes[k].boxH)) <= 1, `Sub-tab outer height mismatch at ${vp.name}px: ${JSON.stringify(segRes)}`);
    assert.ok(spread(keys.map((k) => segRes[k].btnH)) <= 1, `Sub-tab button height mismatch at ${vp.name}px: ${JSON.stringify(segRes)}`);
  }

  // Header action buttons & selects on Desktop 1440
  await guestPage.setViewportSize({ width: 1440, height: 900 });
  const btnSpec = [
    ['community', '#communityPage > .section-title > .btn:not([hidden])'],
    ['games', '#gamesPage .games-page-actions167 > .btn'],
    ['calculator', '#calculatorPage .calc-quick-tools > .btn'],
    ['leaderboard', '#leaderboardPage .lb-header107 > #openLeaderboardSettings, #leaderboardPage .lb-header107 > .leaderboard-settings-button'],
  ];
  const hdrBtns = {};
  for (const [tab, sel] of btnSpec) {
    await switchTab(guestPage, tab);
    const m = await guestPage.evaluate((s) => {
      const el = document.querySelector(s);
      if (!el || el.getClientRects().length === 0) return null;
      const r = el.getBoundingClientRect();
      return { h: Number(r.height.toFixed(1)), r: getComputedStyle(el).borderTopLeftRadius };
    }, sel);
    if (m) hdrBtns[tab] = m;
  }
  await switchTab(authPage, 'leaderboard');
  const lbSetBtn = await authPage.evaluate(() => {
    const el = document.querySelector('#leaderboardPage .lb-header107 > #openLeaderboardSettings, #leaderboardPage .lb-header107 > .leaderboard-settings-button');
    if (!el || el.getClientRects().length === 0) return null;
    return { h: Number(el.getBoundingClientRect().height.toFixed(1)), r: getComputedStyle(el).borderTopLeftRadius };
  });
  if (lbSetBtn) hdrBtns.leaderboard = lbSetBtn;
  console.log('Header action buttons (1440px):', JSON.stringify(hdrBtns));
  const hbKeys = Object.keys(hdrBtns);
  assert.ok(spread(hbKeys.map((k) => hdrBtns[k].h)) <= 1, `Header action button height mismatch: ${JSON.stringify(hdrBtns)}`);
  assert.equal(new Set(hbKeys.map((k) => hdrBtns[k].r)).size, 1, `Header action button radius mismatch: ${JSON.stringify(hdrBtns)}`);

  await switchTab(guestPage, 'profile');
  const ctSel = await guestPage.evaluate(() => {
    const el = document.querySelector('#constantTools select');
    return el ? { h: Number(el.getBoundingClientRect().height.toFixed(1)), r: getComputedStyle(el).borderTopLeftRadius } : null;
  });
  await switchTab(guestPage, 'versions');
  const verSel = await guestPage.evaluate(() => {
    const el = document.querySelector('#versionPage .version-trophy-controls120 select');
    return el ? { h: Number(el.getBoundingClientRect().height.toFixed(1)), r: getComputedStyle(el).borderTopLeftRadius } : null;
  });
  console.log('Selects (1440px):', JSON.stringify({ constantTools: ctSel, versionControls: verSel }));
  assert.ok(Math.abs(ctSel.h - verSel.h) <= 1, `Select height mismatch: ${JSON.stringify({ ctSel, verSel })}`);
  assert.equal(ctSel.r, verSel.r, `Select radius mismatch: ${JSON.stringify({ ctSel, verSel })}`);

  assert.deepEqual(pageErrors, [], 'Zero page errors: ' + pageErrors.join('; '));
  console.log('\nPASS layout-unify-browser');
} finally {
  await browser.close();
  await server.close();
}
