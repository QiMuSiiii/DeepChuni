import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import { previewServer } from './preview-server.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const server = await previewServer();
const browser = await chromium.launch({ channel: 'chrome', headless: true });

try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const pageErrors = [];
  page.on('pageerror', e => pageErrors.push(e.message));

  await page.goto(server.url);
  await page.waitForFunction(() => typeof current !== 'undefined' && !queryBusy);

  // Verify external /app.css stylesheet loaded cleanly
  const cssLoaded = await page.evaluate(() => [...document.styleSheets].some(s => s.href && s.href.includes('/app.css')));
  assert.equal(cssLoaded, true, '/app.css must load via link tag');

  // Verify mobile viewports (320, 390) + desktop (1440) across XVX & MATE have 0 horizontal overflow + unified fold
  for (const theme of ['xvx', 'mate']) {
    await page.evaluate(t => { localStorage.setItem('chuni-art-theme', t); applyVisualTheme(); }, theme);
    for (const width of [320, 390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const viewTab of ['profile', 'records', 'op']) {
        await page.locator(`[data-tab=${viewTab}]`).click();
        await page.waitForTimeout(40);
        const metrics = await page.evaluate((w) => {
          const fold = document.querySelector('#recordsOptions88');
          const bar = document.querySelector('#v105ScopeBar');
          const pure = document.querySelector('#pureCnToggle105');
          const appearance = document.querySelector('#appearanceBtn');
          return {
            innerWidth: window.innerWidth,
            overflow: document.documentElement.scrollWidth - window.innerWidth,
            foldCount: fold ? 1 : 0,
            foldOpen: fold ? fold.open : null,
            scopeInFold: fold && bar ? fold.contains(bar) : false,
            // v342: phones reach 外观设置 through the heading icon button, not a button inside the fold.
            appearanceVisible: getComputedStyle(appearance).display !== 'none' && appearance.getBoundingClientRect().width > 0,
            pureCnExists: !!pure
          };
        }, width);
        assert.equal(metrics.innerWidth, width, `innerWidth drifted at ${theme} ${viewTab} ${width}px`);
        assert.equal(metrics.overflow, 0, `Horizontal overflow at ${theme} ${viewTab} ${width}px: ${metrics.overflow}`);
        assert.equal(metrics.appearanceVisible, true, `Appearance button must stay accessible at ${width}px`);
        assert.equal(metrics.pureCnExists, true, '#pureCnToggle105 must exist');
        if (width <= 760) {
          assert.equal(metrics.foldCount, 1, `Mobile ${viewTab} must unify into #recordsOptions88`);
          assert.equal(metrics.foldOpen, false, `Mobile ${viewTab} fold must start collapsed`);
          assert.equal(metrics.scopeInFold, true, `Mobile ${viewTab} fold must contain #v105ScopeBar`);
          const acctHit = await page.evaluate(() => {
            const btn = document.querySelector('#siteAccountBtn');
            const r = btn.getBoundingClientRect();
            const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            return btn.contains(el);
          });
          assert.equal(acctHit, true, `#siteAccountBtn must not be overlapped at ${width}px`);
        } else {
          assert.equal(metrics.foldCount, 0, `Desktop ${viewTab} must remain expanded`);
        }
      }
    }
  }

  // Open mobile fold on profile: library, constant version, and 含删除曲 share one compact row without wrapping, 0 overflow
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('[data-tab=profile]').click();
  await page.locator('#recordsOptions88>summary').click();
  const rowMetrics = await page.evaluate(() => {
    const box = s => document.querySelector(s).getBoundingClientRect();
    const r1 = ['#libraryRegion', '#constantVersion'].map(box);
    const del = box('#includeDeletedWrap164');
    return {
      r1Tops: r1.map(x => Math.round(x.top)),
      r1Bottoms: r1.map(x => Math.round(x.bottom)),
      r1Rights: r1.map(x => Math.round(x.right)),
      delTop: Math.round(del.top),
      delBottom: Math.round(del.bottom),
      delLeft: Math.round(del.left),
      delH: Math.round(del.height),
      themeInFold: !!document.querySelector('#recordsOptions88 [data-art-theme-control], #mobileAppearBtn105'),
      ov: document.documentElement.scrollWidth - window.innerWidth
    };
  });
  assert.equal(rowMetrics.ov, 0);
  assert.equal(rowMetrics.themeInFold, false, 'Theme and appearance controls live in 外观设置, not in the library fold');
  assert.ok(Math.abs(rowMetrics.r1Tops[0] - rowMetrics.r1Tops[1]) <= 2, 'Library and constant version share one row');
  assert.ok(Math.abs(rowMetrics.delBottom - rowMetrics.r1Bottoms[1]) <= 2 && Math.abs(rowMetrics.delTop - rowMetrics.r1Tops[1]) <= 2, `含删除曲 shares the exact same control row: ${JSON.stringify(rowMetrics)}`);
  assert.ok(rowMetrics.delLeft >= rowMetrics.r1Rights[1] - 1, '含删除曲 sits to the right of constant version on row 1');
  await page.locator('#recordsOptions88>summary').click();

  // Switch to sample-rainbow for Course WE, Random Draw, Toolbox Course Random, and Gap Radar Strong verification
  await page.locator('#guestDemoPreset').selectOption('sample-rainbow');
  await page.waitForFunction(() => current?.demoId === 'sample-rainbow' && !queryBusy);

  // Test To-Do dialog & add + Sandbox dialog
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => window.DeepChuni105.openTodoQueue());
  await page.locator('#todoQueueDialog105[open]').waitFor();
  // v264: the add panel opens after a song is picked from the search results.
  await page.locator('#todoSearchInput105').fill('a');
  await page.locator('#todoQueueDialog105 [data-todo-pick-song]').first().click();
  await page.locator('#todoQuickAddBtn105').click();
  await page.waitForFunction(() => document.querySelectorAll('#todoQueueDialog105 .v105-row').length >= 1);
  await page.locator('#todoQueueDialog105 .dialoghead button').click();

  await page.evaluate(() => window.DeepChuni105.openB50Sandbox());
  await page.locator('#b50SandboxDialog105[open]').waitFor();
  await page.locator('#sbAdd105').click();
  await page.waitForFunction(() => document.querySelectorAll('#b50SandboxDialog105 .v105-row').length >= 1);
  await page.locator('#b50SandboxDialog105 .dialoghead button').click();

  // Toolbox Course Random dialog
  await page.evaluate(() => window.DeepChuni105.openCourseRandom());
  await page.locator('#courseRandomDialog105[open]').waitFor();
  await page.waitForFunction(() => document.querySelectorAll('#courseRandomDialog105 .v105-row').length >= 3);
  await page.locator('#crRollBtn105').click();
  await page.locator('#courseRandomDialog105 .dialoghead button').click();

  // Course Mode via Toolbox dialog: defaults to CN (40 courses) when in CN mode, removes wikiwiki URL, shows WE 狂, rolls random pool, 0 overflow on 320/390/560
  await page.evaluate(() => goto('versions'));
  assert.equal(await page.locator('#versionSubSwitch105').count(), 0, 'Course Mode sub-switch must be removed from versions page');
  await page.evaluate(() => window.DeepChuni105.openCourseDialog());
  await page.locator('#courseModeDialog105[open] .course-card105').first().waitFor();
  assert.equal(await page.locator('#courseModeDialog105 .course-card105').count(), 40, 'Must default to 40 CN courses when libraryRegion is cn');

  await page.locator('#courseModePanel105 [data-c-ver="xverse"]').click();
  const courseState = await page.evaluate(() => {
    const panel = document.querySelector('#courseModePanel105');
    return {
      hasWikiUrl: /wikiwiki\.jp/i.test(panel.innerText || ''),
      horizonText: [...panel.querySelectorAll('.course-card105')].find(c => /HORIZON Set/i.test(c.innerText))?.innerText || ''
    };
  });
  assert.equal(courseState.hasWikiUrl, false, 'Must remove wikiwiki URL text');
  assert.match(courseState.horizonText, /WORLD'S END/, 'HORIZON Set must visibly badge WORLD\'S END');
  assert.match(courseState.horizonText, /狂☆4/, 'HORIZON Set must show 狂☆4 level');

  // Test Course in-pool roll button on a Random course
  await page.locator('#courseModePanel105 [data-course-roll]').first().click();
  await page.waitForFunction(() => document.querySelector('#courseModePanel105 [data-course-roll]')?.textContent.includes('换一批'));

  // Test zero overflow & zero card scrollWidth breach across ALL 4 course versions on mobile widths
  for (const ver of ['cn', 'xverse', 'verse', 'luminous']) {
    await page.locator(`#courseModePanel105 [data-c-ver="${ver}"]`).click();
    await page.waitForTimeout(40);
    for (const w of [320, 390, 560]) {
      await page.setViewportSize({ width: w, height: 844 });
      await page.waitForTimeout(30);
      const ov = await page.evaluate(() => {
        const bad = [];
        for (const card of document.querySelectorAll('#courseModePanel105 .course-card105')) {
          const cr = card.getBoundingClientRect();
          if (cr.right > window.innerWidth + 0.5 || card.scrollWidth > card.clientWidth + 2) {
            bad.push({ type: 'card', right: Math.round(cr.right), cw: card.clientWidth, sw: card.scrollWidth });
          }
          for (const el of card.querySelectorAll('*')) {
            const er = el.getBoundingClientRect();
            const cs = getComputedStyle(el);
            if (er.width > 0 && er.right > cr.right + 1) {
              bad.push({ type: 'child-rect', tag: el.tagName, cls: String(el.className), erRight: Math.round(er.right), crRight: Math.round(cr.right) });
            }
            if (cs.overflowX !== 'hidden' && cs.overflowX !== 'clip' && el.clientWidth > 0 && el.scrollWidth - el.clientWidth > 2) {
              bad.push({ type: 'child-sw', tag: el.tagName, cls: String(el.className), cw: el.clientWidth, sw: el.scrollWidth });
            }
          }
        }
        return { innerW: window.innerWidth, scrollW: document.documentElement.scrollWidth, bad };
      });
      assert.equal(ov.innerW, w, `Mobile Course innerWidth swelled at ${ver} ${w}px`);
      assert.equal(ov.scrollW, w, `Mobile Course horizontal scroll at ${ver} ${w}px`);
      assert.deepEqual(ov.bad, [], `Course inner container overflow at ${ver} ${w}px: ${JSON.stringify(ov.bad.slice(0, 3))}`);
    }
  }
  await page.locator('#courseModeDialog105 .dialoghead button').click();

  // Gap Radar under community tab: verify "我的超常优势" returns actual matches + 2-row aligned controls + unconstrained scroll height
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => goto('community'));
  await page.locator('[data-community-mode="radar"]').waitFor();
  await page.locator('[data-community-mode="radar"]').click();
  await page.locator('[data-radar-mode="strong"]').waitFor();
  await page.locator('[data-radar-mode="strong"]').click();
  await page.waitForFunction(() => document.querySelectorAll('#gapRadarPanel105 .v105-row').length >= 1);
  const radarLayout = await page.evaluate(() => {
    const modeEls = ['[data-radar-mode="weak"]', '[data-radar-mode="strong"]'].map(s => document.querySelector(s).getBoundingClientRect());
    const filterEls = ['#radarDiffSel105', '#radarLevelSel106', '#radarSortSel106'].map(s => document.querySelector(s).getBoundingClientRect());
    const listStyle = getComputedStyle(document.querySelector('#gapRadarPanel105 .v105-list'));
    return {
      modeTops: modeEls.map(r => Math.round(r.top)),
      filterTops: filterEls.map(r => Math.round(r.top)),
      defaultSort: document.querySelector('#radarSortSel106')?.value,
      maxHeight: listStyle.maxHeight,
      overflow: document.documentElement.scrollWidth - window.innerWidth
    };
  });
  assert.ok(Math.max(...radarLayout.modeTops) - Math.min(...radarLayout.modeTops) <= 2, 'Weak/Strong mode controls must sit on the same row');
  assert.ok(Math.max(...radarLayout.filterTops) - Math.min(...radarLayout.filterTops) <= 2, 'Difficulty/LV/Sort controls must sit on the same row');
  assert.equal(radarLayout.defaultSort, 'constant_desc', 'Default radar sort must be constant_desc');
  assert.equal(radarLayout.overflow, 0, 'Mobile Gap Radar toolbar must have 0 horizontal overflow');
  assert.equal(radarLayout.maxHeight, 'none', 'Gap radar song list must not be capped by a tiny inner max-height');

  assert.deepEqual(pageErrors, [], 'Zero uncaught pageerrors expected: ' + pageErrors.join('; '));
  await ctx.close();
  console.log('PASS v105_browser: unified mobile fold, aligned controls, Course overflow-free + WE badges + Random roll + Toolbox Course Random + Strong Gap Radar verified.');
} finally {
  await browser.close();
  await server.close();
}
