import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';

const server = await previewServer();
const browser = await chromium.launch({
  channel: process.env.CHROMIUM_CHANNEL || (process.platform === 'win32' ? 'chrome' : undefined),
  headless: true
});

try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 680 } });
  const page = await ctx.newPage();
  const pageErrors = [];
  const consoleErrors = [];
  page.on('pageerror', e => pageErrors.push(e.message));
  page.on('console', m => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });

  await page.goto(server.url);
  await page.waitForFunction(() => typeof current !== 'undefined' && current && queryCatalog && !queryBusy);

  // U-1 browser check: XVerse WOFF2 fonts load cleanly with zero OTS errors
  const fontStatus = await page.evaluate(async () => {
    await Promise.all([
      document.fonts.load('700 24px XVerse', '17.25 RATING'),
      document.fonts.load('500 24px XVerse', '1009500')
    ]);
    return [...document.fonts]
      .filter(f => f.family.replace(/['"]/g, '') === 'XVerse')
      .map(f => ({ family: f.family, weight: f.weight, status: f.status }));
  });
  assert.ok(fontStatus.length >= 2 && fontStatus.every(f => f.status === 'loaded'), 'XVerse WOFF2 fonts must load cleanly: ' + JSON.stringify(fontStatus));
  assert.equal(consoleErrors.filter(t => /OTS parsing error|Failed to decode downloaded font/i.test(t)).length, 0, 'No OTS font errors allowed: ' + consoleErrors.join('; '));

  // U-2: Clicking #openToolboxBtn opens at top without focusing bottom shortcut select;
  // clicking #editHomeShortcuts still scrolls/focuses the shortcut editor;
  // reopening via #openToolboxBtn resets scroll back to top.
  await page.locator('#openToolboxBtn').click();
  await page.locator('#toolboxDialog[open]').waitFor();
  const openedNormal = await page.evaluate(() => {
    const d = document.getElementById('toolboxDialog');
    return {
      scrollTop: d.scrollTop,
      activeTag: document.activeElement?.tagName,
      activeInCustom: Boolean(document.activeElement?.closest('.toolbox-custom-panel'))
    };
  });
  assert.equal(openedNormal.scrollTop, 0, 'Toolbox opened via button must start at top: ' + JSON.stringify(openedNormal));
  assert.equal(openedNormal.activeInCustom, false, 'Toolbox opened via button must not focus bottom shortcut select');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.getElementById('toolboxDialog')?.open);

  await page.locator('#editHomeShortcuts').click();
  await page.locator('#toolboxDialog[open]').waitFor();
  const openedEdit = await page.evaluate(() => ({
    activeTag: document.activeElement?.tagName,
    activeInCustom: Boolean(document.activeElement?.closest('.toolbox-custom-panel'))
  }));
  assert.equal(openedEdit.activeTag, 'SELECT', 'Edit shortcuts button must focus slot select');
  assert.equal(openedEdit.activeInCustom, true, 'Edit shortcuts button must focus inside .toolbox-custom-panel');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.getElementById('toolboxDialog')?.open);

  await page.locator('#openToolboxBtn').click();
  await page.locator('#toolboxDialog[open]').waitFor();
  const reopenedNormal = await page.evaluate(() => {
    const d = document.getElementById('toolboxDialog');
    return {
      scrollTop: d.scrollTop,
      activeInCustom: Boolean(document.activeElement?.closest('.toolbox-custom-panel'))
    };
  });
  assert.equal(reopenedNormal.scrollTop, 0, 'Reopening toolbox normally after edit must reset scrollTop to 0');
  assert.equal(reopenedNormal.activeInCustom, false);
  await page.keyboard.press('Escape');

  // U-3: Clean skin (light & dark) segmented controls in #filterPanel have high-contrast active state (>= 4.5:1)
  // and #resetBtn remains styled as a secondary control.
  await page.evaluate(() => {
    document.querySelector('.tab[data-tab="records"]').click();
  });
  await page.waitForFunction(() => document.querySelector('#filterPanel')?.offsetParent !== null);

  for (const scheme of ['light', 'dark']) {
    await page.evaluate(async (sc) => {
      window.DeepChuniCleanUI174.setStyle('clean');
      window.DeepChuniCleanUI174.setScheme(sc);
      if (typeof window.ensureCss198 === 'function') await window.ensureCss198('clean', 'cleanUiCss198');
      // Reveal deleted filter group so all three segmented controls can be checked
      const delGrp = document.getElementById('deletedFilterGroup108');
      if (delGrp) delGrp.hidden = false;
    }, scheme);
    await page.waitForTimeout(100);

    const segAudit = await page.evaluate(() => {
      const parseRgb = (s) => {
        const m = String(s).match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
        return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
      };
      const lum = ([r, g, b]) => {
        const f = v => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
      };
      const contrast = (c1, c2) => {
        const l1 = lum(c1), l2 = lum(c2);
        return Number(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2));
      };
      const groups = [
        ['play', '#playFilters label:has(input:checked)'],
        ['deleted', '#deletedModeFilters223 label:has(input:checked)'],
        ['opMode', '.op-mode-group .statechoices label:has(input:checked)']
      ];
      const out = {};
      for (const [name, sel] of groups) {
        const lbl = document.querySelector(sel);
        const span = lbl?.querySelector('span') || lbl;
        const bg = getComputedStyle(lbl).backgroundColor;
        const fg = getComputedStyle(span).color;
        const rgbBg = parseRgb(bg), rgbFg = parseRgb(fg);
        out[name] = { bg, fg, ratio: rgbBg && rgbFg ? contrast(rgbBg, rgbFg) : 0 };
      }
      const resetStyle = getComputedStyle(document.getElementById('resetBtn'));
      out.resetBg = resetStyle.backgroundColor;
      return out;
    });

    for (const name of ['play', 'deleted', 'opMode']) {
      assert.equal(segAudit[name].bg, 'rgb(25, 113, 194)', `Clean ${scheme} ${name} active bg must be #1971c2: ${JSON.stringify(segAudit[name])}`);
      assert.equal(segAudit[name].fg, 'rgb(255, 255, 255)', `Clean ${scheme} ${name} active fg must be #ffffff: ${JSON.stringify(segAudit[name])}`);
      assert.ok(segAudit[name].ratio >= 4.5, `Clean ${scheme} ${name} contrast must be >= 4.5:1: ${JSON.stringify(segAudit[name])}`);
    }
    assert.notEqual(segAudit.resetBg, 'rgb(25, 113, 194)', `Clean ${scheme} #resetBtn must stay secondary: ${segAudit.resetBg}`);
  }

  // Switch back to classic before testing U-4 offline leaderboard
  await page.evaluate(() => window.DeepChuniCleanUI174.setStyle('classic'));

  // U-4b: Network failure on leaderboard shows friendly Chinese error, never English "Failed to fetch"
  await page.route('**/api/leaderboard*', route => route.abort('failed'));
  await page.evaluate(() => document.querySelector('.tab[data-tab="leaderboard"]').click());
  await page.waitForFunction(() => {
    const el = document.getElementById('leaderboardPage');
    return el && !el.hidden && /网络连接失败/.test(el.textContent || '');
  }, { timeout: 8000 });
  const lbText = await page.locator('#leaderboardPage').innerText();
  assert.ok(!/Failed to fetch|NetworkError|Load failed/i.test(lbText), 'Leaderboard must not show English fetch error: ' + lbText);
  await page.unroute('**/api/leaderboard*');

  // U-4a: Catalog 503 boot failure hides all data-dependent chrome, shows friendly error, and recovers on retry
  const bootCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const bootPage = await bootCtx.newPage();
  const bootErrors = [];
  bootPage.on('pageerror', e => bootErrors.push(e.message));
  let failCatalog = true;
  await bootPage.route('**/api/catalog?fast=1', route => {
    if (failCatalog) return route.fulfill({ status: 503, contentType: 'text/plain', body: 'Service Unavailable' });
    return route.continue();
  });
  await bootPage.goto(server.url);
  await bootPage.waitForSelector('#retryInit', { timeout: 8000 });
  const bootState = await bootPage.evaluate(() => {
    const ids = ['achievementConsole', 'mobileFilterBtn', 'filterPanel', 'listHeader', 'searchRow', 'pagination', 'globalSync'];
    return {
      hasBootFailed: document.body.classList.contains('boot-failed'),
      profileText: document.getElementById('profilePage')?.innerText || '',
      hiddenMap: Object.fromEntries(ids.map(id => [id, getComputedStyle(document.getElementById(id)).display]))
    };
  });
  assert.equal(bootState.hasBootFailed, true, 'body must have .boot-failed on catalog failure');
  assert.match(bootState.profileText, /服务器暂时不可用/, 'Boot failure must display friendly Chinese 5xx message: ' + bootState.profileText);
  assert.ok(!/Failed to fetch|Service Unavailable/i.test(bootState.profileText));
  for (const [id, disp] of Object.entries(bootState.hiddenMap)) {
    assert.equal(disp, 'none', `#${id} must be hidden during boot-failed (got ${disp})`);
  }
  // Check boot-failed layout across 6 standard viewports (no horizontal overflow)
  for (const [width, height] of [[320, 568], [375, 812], [812, 375], [768, 1024], [1024, 768], [1440, 900]]) {
    await bootPage.setViewportSize({ width, height });
    const over = await bootPage.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    assert.equal(over, false, `boot-failed overflow at ${width}x${height}`);
  }
  // Retry recovers cleanly
  failCatalog = false;
  await bootPage.locator('#retryInit').click();
  await bootPage.waitForFunction(() => !document.body.classList.contains('boot-failed') && !document.body.classList.contains('app-loading') && typeof current !== 'undefined' && current, { timeout: 10000 });
  assert.deepEqual(bootErrors, [], 'No page errors in boot-failed recovery: ' + bootErrors.join('; '));
  await bootCtx.close();

  // U-4c: Lazy toolbox tool shows aria-busy while chunk loads, Esc cancels pending load without
  // closing the toolbox and prevents ghost dialog when the chunk later resolves.
  const lazyCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const lazyPage = await lazyCtx.newPage();
  const lazyErrors = [];
  lazyPage.on('pageerror', e => lazyErrors.push(e.message));
  let releaseChunk;
  const chunkPaused = new Promise(resolve => { releaseChunk = resolve; });
  let chunkIntercepted = false;
  await lazyPage.route('**/chunks/encyclopedia.js*', async route => {
    if (!chunkIntercepted) {
      chunkIntercepted = true;
      await chunkPaused;
    }
    await route.continue();
  });
  await lazyPage.goto(server.url);
  await lazyPage.waitForFunction(() => typeof current !== 'undefined' && current && queryCatalog && !queryBusy);
  await lazyPage.locator('#openToolboxBtn').click();
  await lazyPage.locator('#toolboxDialog[open]').waitFor();

  const trophyBtn = lazyPage.locator('[data-toolbox-id="trophyGuide158"]');
  await trophyBtn.click();
  await lazyPage.waitForFunction(() => document.querySelector('[data-toolbox-id="trophyGuide158"]')?.getAttribute('aria-busy') === 'true');
  const busyInfo = await lazyPage.evaluate(() => {
    const b = document.querySelector('[data-toolbox-id="trophyGuide158"]');
    return { busy: b.getAttribute('aria-busy'), disabled: b.disabled, text: b.innerText };
  });
  assert.equal(busyInfo.busy, 'true');
  assert.equal(busyInfo.disabled, true);
  assert.match(busyInfo.text, /加载中/);

  // Press Esc during lazy load: cancels load, keeps toolbox open, restores button
  await lazyPage.keyboard.press('Escape');
  await lazyPage.waitForFunction(() => document.querySelector('[data-toolbox-id="trophyGuide158"]')?.getAttribute('aria-busy') !== 'true');
  assert.equal(await lazyPage.evaluate(() => Boolean(document.getElementById('toolboxDialog')?.open)), true, 'First Esc during lazy load must keep toolbox open');

  // Now let the chunk finish loading — ghost dialog must NOT appear
  releaseChunk();
  await lazyPage.waitForTimeout(300);
  const ghostOpened = await lazyPage.evaluate(() => Boolean(document.getElementById('trophyGuideDialog158')?.open));
  assert.equal(ghostOpened, false, 'Cancelled lazy tool must not open a ghost dialog after chunk finishes');

  // Clicking again now opens cleanly stacked above toolbox
  await trophyBtn.click();
  await lazyPage.locator('#trophyGuideDialog158[open]').waitFor({ timeout: 8000 });
  assert.equal(await lazyPage.evaluate(() => Boolean(document.getElementById('toolboxDialog')?.open)), true, 'Toolbox stays stacked under opened lazy dialog');
  assert.deepEqual(lazyErrors, [], 'No page errors in lazy cancel test: ' + lazyErrors.join('; '));
  await lazyCtx.close();

  assert.deepEqual(pageErrors, [], 'No page errors: ' + pageErrors.join('; '));
  console.log('PASS ui-audit-fixes-browser (U-1 fonts + U-2 toolbox + U-3 clean segmented controls + U-4 error/offline/lazy-cancel).');
} finally {
  await browser.close();
  await server.close();
}
