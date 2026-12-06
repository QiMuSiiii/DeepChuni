import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import app from '../worker/index.js';
import { previewServer } from './preview-server.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');

function parseRgba(str) {
  const m = String(str || '').match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)/i);
  if (!m) return null;
  let a = 1;
  if (m[4] !== undefined) {
    a = m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
  }
  return [Number(m[1]), Number(m[2]), Number(m[3]), Number.isFinite(a) ? a : 1];
}

function relLuminance([r, g, b]) {
  const f = v => {
    const x = Math.max(0, Math.min(255, v)) / 255;
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

function effectiveLuminanceOnDark(rgba) {
  const [r, g, b, a = 1] = rgba;
  const er = r * a + 18 * (1 - a);
  const eg = g * a + 24 * (1 - a);
  const eb = b * a + 36 * (1 - a);
  return relLuminance([er, eg, eb]);
}

function isSameRgb(colorStr, r, g, b) {
  const parsed = parseRgba(colorStr);
  return Boolean(parsed && Math.round(parsed[0]) === r && Math.round(parsed[1]) === g && Math.round(parsed[2]) === b);
}

const settleFrames = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));

const server = await previewServer({ app });
server.env.PUBLIC_ORIGIN = server.url;
const browser = await chromium.launch({ channel: 'chrome', headless: true });

try {
  const pageErrors = [];

  // =========================================================================
  // 1. Story Cache Revision Contract (API + Real Browser Interception + Fault Recovery)
  // =========================================================================

  // 1A. API Contract: /api/build storyRevision & story asset Cache-Control
  const buildRes = await fetch(`${server.url}/api/build`);
  assert.equal(buildRes.status, 200, `Expected HTTP 200 from /api/build, got ${buildRes.status}`);
  const build = await buildRes.json();
  assert.match(
    String(build.storyRevision || ''),
    /^[0-9a-f]{16}$/i,
    `Expected build.storyRevision to be a 16-char hex string, got ${JSON.stringify(build.storyRevision)}`
  );

  // Legacy poisoned URL (?v=139 & ?v=v139) MUST return Cache-Control: no-store
  for (const staleVer of ['139', 'v139']) {
    const staleIdxRes = await fetch(`${server.url}/asset/chunithm-story-index?v=${staleVer}`);
    assert.equal(staleIdxRes.status, 200, `Expected HTTP 200 from stale story index ?v=${staleVer}`);
    const staleCC = staleIdxRes.headers.get('cache-control') || '';
    assert.ok(
      staleCC.toLowerCase().includes('no-store'),
      `Expected Cache-Control to include no-store for stale ?v=${staleVer}, got ${JSON.stringify(staleCC)}`
    );
  }
  const staleShardRes = await fetch(`${server.url}/asset/chunithm-stories-relation?v=139`);
  assert.equal(staleShardRes.status, 200);
  assert.ok(
    (staleShardRes.headers.get('cache-control') || '').toLowerCase().includes('no-store'),
    `Expected Cache-Control to include no-store for stale shard ?v=139, got ${staleShardRes.headers.get('cache-control')}`
  );

  // Current storyRevision URL MUST return HTTP 200 + immutable + full index payload
  const freshIdxRes = await fetch(`${server.url}/asset/chunithm-story-index?v=${encodeURIComponent(build.storyRevision)}`);
  assert.equal(freshIdxRes.status, 200, `Expected HTTP 200 for current storyRevision index, got ${freshIdxRes.status}`);
  const freshCC = freshIdxRes.headers.get('cache-control') || '';
  assert.ok(
    freshCC.toLowerCase().includes('immutable'),
    `Expected Cache-Control to include immutable for ?v=${build.storyRevision}, got ${JSON.stringify(freshCC)}`
  );
  const freshIdx = await freshIdxRes.json();
  assert.ok(
    Array.isArray(freshIdx.stories) && freshIdx.stories.length >= 400,
    `Expected stories.length >= 400, got ${freshIdx.stories?.length}`
  );
  assert.ok(
    Array.isArray(freshIdx.siteOriginals) && freshIdx.siteOriginals.length >= 1,
    `Expected siteOriginals.length >= 1, got ${freshIdx.siteOriginals?.length}`
  );

  const freshShardRes = await fetch(`${server.url}/asset/chunithm-stories-relation?v=${encodeURIComponent(build.storyRevision)}`);
  assert.equal(freshShardRes.status, 200);
  assert.ok(
    (freshShardRes.headers.get('cache-control') || '').toLowerCase().includes('immutable'),
    `Expected Cache-Control to include immutable for current shard, got ${freshShardRes.headers.get('cache-control')}`
  );

  // 1B. Browser Story Request Interception + Reader Verification
  {
    const storyCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const storyPage = await storyCtx.newPage();
    storyPage.on('pageerror', e => pageErrors.push(`storyPage: ${e.message}`));

    const recordedStoryUrls = [];
    await storyPage.route('**/asset/chunithm-stor*', async route => {
      recordedStoryUrls.push(route.request().url());
      await route.continue();
    });

    await storyPage.goto(server.url, { waitUntil: 'domcontentloaded' });
    await storyPage.waitForFunction(() => typeof current !== 'undefined' && Boolean(current && catalog && !queryBusy));

    // Verify window.buildRev105 is a function and never falls back to 'v139'
    const buildRevInfo = await storyPage.evaluate(() => ({
      fnType: typeof window.buildRev105,
      value: typeof window.buildRev105 === 'function' ? window.buildRev105() : null
    }));
    assert.equal(buildRevInfo.fnType, 'function', `Expected window.buildRev105 to be a function, got ${buildRevInfo.fnType}`);
    assert.ok(typeof buildRevInfo.value === 'string' && buildRevInfo.value.length > 0, `Expected non-empty window.buildRev105(), got ${JSON.stringify(buildRevInfo.value)}`);
    assert.notEqual(buildRevInfo.value, 'v139', 'window.buildRev105() must not return stale "v139"');
    assert.notEqual(buildRevInfo.value, '139', 'window.buildRev105() must not return stale "139"');

    // Open 【我的角色】 -> character-11300 (七海 あおい／夢の合わさる場所で) -> open story
    await storyPage.evaluate(() => window.selectMyCharacterByAvatarId139('character-11300'));
    await storyPage.locator('#myCharaLoreBox139 [data-open-lore-target]').waitFor({ state: 'visible' });
    await storyPage.locator('#myCharaLoreBox139 [data-open-lore-target]').click();
    await storyPage.waitForFunction(() => {
      const dlg = document.querySelector('#storyArchiveDialog139[open]');
      return Boolean(dlg && dlg.querySelector('.story-ep-article139') && /七海/.test(dlg.innerText || ''));
    });

    const aoiEp1 = await storyPage.evaluate(() => {
      const dlg = document.querySelector('#storyArchiveDialog139');
      return {
        tabCount: dlg.querySelectorAll('.story-ep-tab139').length,
        pager: dlg.querySelector('.story-ep-pager139')?.innerText || '',
        bodyText: dlg.querySelector('.story-ep-body139')?.innerText?.trim() || '',
        title: dlg.querySelector('.story-chara-title139')?.innerText || '',
        jpName: dlg.querySelector('.story-chara-jp139')?.innerText || ''
      };
    });
    assert.equal(aoiEp1.tabCount, 11, `Expected 11 episode tabs for character-11300, got ${aoiEp1.tabCount}`);
    assert.match(aoiEp1.pager, /1\s*\/\s*11/, `Expected pager "1 / 11", got ${JSON.stringify(aoiEp1.pager)}`);
    assert.ok(aoiEp1.bodyText.length > 40, `Expected non-trivial episode 1 story body for character-11300, got len=${aoiEp1.bodyText.length}`);

    // Navigate to episode 11 to verify all 11 episodes are loaded
    await storyPage.locator('#storyArchiveDialog139 .story-ep-tab139[data-story-ep="10"]').click();
    await storyPage.waitForFunction(() => /11\s*\/\s*11/.test(document.querySelector('#storyArchiveDialog139 .story-ep-pager139')?.innerText || ''));
    const aoiEp11Body = await storyPage.locator('#storyArchiveDialog139 .story-ep-body139').evaluate(el => el.innerText.trim());
    assert.ok(aoiEp11Body.length > 40, `Expected non-trivial episode 11 story body for character-11300, got len=${aoiEp11Body.length}`);
    await storyPage.evaluate(() => document.querySelector('#storyArchiveDialog139').close());

    // Select avatar-blue-whale-reference (大肥鹅) -> open story
    await storyPage.evaluate(() => window.selectMyCharacterByAvatarId139('avatar-blue-whale-reference'));
    await storyPage.waitForFunction(() => {
      const t = document.querySelector('#myCharaLoreBox139')?.innerText || '';
      return t.includes('大肥鹅') && t.includes('DeepChuni');
    });
    await storyPage.locator('#myCharaLoreBox139 [data-open-lore-target]').click();
    await storyPage.waitForFunction(() => {
      const dlg = document.querySelector('#storyArchiveDialog139[open]');
      return Boolean(dlg && dlg.querySelector('.story-ep-article139') && /作者：DeepChuni/.test(dlg.innerText || ''));
    });

    const whalpenCh1 = await storyPage.evaluate(() => {
      const dlg = document.querySelector('#storyArchiveDialog139');
      const modeSwitch = dlg.querySelector('.story-mode-switch139');
      const activeWv = dlg.querySelector('[data-story-wv].is-active');
      return {
        modeBtnCount: modeSwitch ? modeSwitch.querySelectorAll('button').length : 0,
        modeSwitchText: modeSwitch?.innerText || '',
        siteOrigModeBtnCount: dlg.querySelectorAll('[data-story-mode="site-original"]').length,
        activeWvId: activeWv?.dataset?.storyWv || '',
        activeWvText: activeWv?.innerText || '',
        tabCount: dlg.querySelectorAll('.story-ep-tab139').length,
        pager: dlg.querySelector('.story-ep-pager139')?.innerText || '',
        bodyText: dlg.querySelector('.story-ep-body139')?.innerText?.trim() || '',
        dialogText: dlg.innerText || ''
      };
    });
    assert.equal(whalpenCh1.siteOrigModeBtnCount, 0, 'Must NOT render standalone [data-story-mode="site-original"] button');
    assert.equal(whalpenCh1.modeBtnCount, 2, `Expected 2 mode buttons in .story-mode-switch139, got ${whalpenCh1.modeBtnCount}`);
    assert.doesNotMatch(whalpenCh1.modeSwitchText, /站点原创/, 'Mode switch must not include standalone 站点原创 button');
    assert.equal(whalpenCh1.activeWvId, 'other', `Expected active worldview tab "other" (特别收录与联动角色) for 大肥鹅, got ${whalpenCh1.activeWvId}`);
    assert.match(whalpenCh1.activeWvText, /特别收录/);
    assert.match(whalpenCh1.activeWvText, /6\s*篇/);
    assert.equal(whalpenCh1.tabCount, 6, `Expected 6 chapters for 大肥鹅, got ${whalpenCh1.tabCount}`);
    assert.match(whalpenCh1.pager, /1\s*\/\s*6/, `Expected pager "1 / 6" for 大肥鹅, got ${JSON.stringify(whalpenCh1.pager)}`);
    assert.ok(whalpenCh1.bodyText.length > 40, `Expected non-trivial chapter 1 story body for 大肥鹅, got len=${whalpenCh1.bodyText.length}`);
    assert.match(whalpenCh1.dialogText, /作者：DeepChuni/, 'Expected 大肥鹅 story reader to show 作者：DeepChuni');

    // Navigate to chapter 6 to verify all 6 chapters are loaded
    await storyPage.locator('#storyArchiveDialog139 .story-ep-tab139[data-story-ep="5"]').click();
    await storyPage.waitForFunction(() => /6\s*\/\s*6/.test(document.querySelector('#storyArchiveDialog139 .story-ep-pager139')?.innerText || ''));
    const whalpenCh6Body = await storyPage.locator('#storyArchiveDialog139 .story-ep-body139').evaluate(el => el.innerText.trim());
    assert.ok(whalpenCh6Body.length > 40, `Expected non-trivial chapter 6 story body for 大肥鹅, got len=${whalpenCh6Body.length}`);
    await storyPage.evaluate(() => document.querySelector('#storyArchiveDialog139').close());

    // Assert every intercepted /asset/chunithm-stor* request used ?v=${build.storyRevision}
    const parsedStoryReqs = recordedStoryUrls.map(raw => {
      const u = new URL(raw);
      return { raw, pathname: u.pathname, v: u.searchParams.get('v') };
    });
    assert.ok(
      parsedStoryReqs.some(r => r.pathname === '/asset/chunithm-story-index'),
      `Expected /asset/chunithm-story-index request, got ${JSON.stringify(parsedStoryReqs)}`
    );
    assert.ok(
      parsedStoryReqs.some(r => r.pathname === '/asset/chunithm-stories-relation'),
      `Expected /asset/chunithm-stories-relation request, got ${JSON.stringify(parsedStoryReqs)}`
    );
    assert.ok(
      parsedStoryReqs.some(r => r.pathname === '/asset/chunithm-stories-deepchuni-original'),
      `Expected /asset/chunithm-stories-deepchuni-original request, got ${JSON.stringify(parsedStoryReqs)}`
    );
    for (const req of parsedStoryReqs) {
      assert.notEqual(req.v, '139', `Intercepted stale ?v=139 on ${req.raw}`);
      assert.notEqual(req.v, 'v139', `Intercepted stale ?v=v139 on ${req.raw}`);
      assert.equal(
        req.v,
        build.storyRevision,
        `Expected ?v=${build.storyRevision} on ${req.raw}, got ?v=${JSON.stringify(req.v)}`
      );
    }

    await storyCtx.close();
  }

  // 1C. Shard Failure Tolerance & Retry Self-Healing (Isolated Fresh Context -> Clean IndexedDB)
  {
    const faultCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const faultPage = await faultCtx.newPage();
    faultPage.on('pageerror', e => pageErrors.push(`faultPage: ${e.message}`));

    let relationFailHits = 0;
    const failRelationShard = async route => {
      relationFailHits++;
      await route.fulfill({
        status: 500,
        contentType: 'application/json; charset=utf-8',
        body: JSON.stringify({ error: '故事分片服务暂时异常 (HTTP 500)' })
      });
    };
    await faultPage.route('**/asset/chunithm-stories-relation*', failRelationShard);

    await faultPage.goto(server.url, { waitUntil: 'domcontentloaded' });
    await faultPage.waitForFunction(() => typeof current !== 'undefined' && Boolean(current && catalog && !queryBusy));

    await faultPage.evaluate(() => window.selectMyCharacterByAvatarId139('character-11300'));
    await faultPage.locator('#myCharaLoreBox139 [data-open-lore-target]').waitFor({ state: 'visible' });
    await faultPage.locator('#myCharaLoreBox139 [data-open-lore-target]').click();

    await faultPage.locator('#storyArchiveDialog139[open] [data-retry-story-shard]').waitFor({ state: 'visible' });
    assert.ok(relationFailHits >= 1, 'Expected HTTP 500 route interceptor to be triggered for chunithm-stories-relation');

    const errorState = await faultPage.evaluate(() => {
      const dlg = document.querySelector('#storyArchiveDialog139');
      const errBox = dlg.querySelector('.story-no-ep139.is-error141');
      const retryBtn = dlg.querySelector('[data-retry-story-shard]');
      return {
        hasErrorBox: Boolean(errBox),
        errText: errBox?.innerText?.trim() || '',
        dialogText: dlg.innerText || '',
        retryShard: retryBtn?.dataset?.retryStoryShard || '',
        retryDisabled: Boolean(retryBtn?.disabled)
      };
    });
    assert.equal(errorState.hasErrorBox, true, 'Expected .story-no-ep139.is-error141 error box on shard HTTP 500');
    assert.ok(errorState.errText.length >= 6, `Expected clear error message in error box, got ${JSON.stringify(errorState.errText)}`);
    assert.equal(errorState.retryDisabled, false, 'Expected [data-retry-story-shard] button to be enabled');
    assert.doesNotMatch(
      errorState.dialogText,
      /当前暂未公开长篇文字章节/,
      'Shard failure must NEVER show misleading "当前暂未公开长篇文字章节" fallback text'
    );

    // Unroute HTTP 500 and click retry -> must recover all 11 episodes!
    await faultPage.unroute('**/asset/chunithm-stories-relation*', failRelationShard);
    await faultPage.locator('#storyArchiveDialog139 [data-retry-story-shard]').click();
    await faultPage.locator('#storyArchiveDialog139[open] .story-ep-article139').waitFor({ state: 'visible' });

    const recovered = await faultPage.evaluate(() => {
      const dlg = document.querySelector('#storyArchiveDialog139');
      return {
        tabCount: dlg.querySelectorAll('.story-ep-tab139').length,
        pager: dlg.querySelector('.story-ep-pager139')?.innerText || '',
        bodyLen: dlg.querySelector('.story-ep-body139')?.innerText?.trim().length || 0,
        retryLeft: dlg.querySelectorAll('[data-retry-story-shard]').length
      };
    });
    assert.equal(recovered.tabCount, 11, `Expected 11 episodes after retry recovery, got ${recovered.tabCount}`);
    assert.match(recovered.pager, /1\s*\/\s*11/, `Expected pager "1 / 11" after recovery, got ${JSON.stringify(recovered.pager)}`);
    assert.ok(recovered.bodyLen > 40, `Expected full story body after recovery, got len=${recovered.bodyLen}`);
    assert.equal(recovered.retryLeft, 0, 'Expected retry error box to disappear after successful recovery');

    await faultCtx.close();
  }

  // =========================================================================
  // 2. Three-Theme SEGA Arcade HUD Visual & High-Density Layout Contract
  //    (320px / 390px / 1440px) × (xvx / mate / paradiselost)
  // =========================================================================

  const VIEWPORTS = [
    { name: '320px', width: 320, height: 700, isMobile: true },
    { name: '390px', width: 390, height: 844, isMobile: true },
    { name: '1440px', width: 1440, height: 900, isMobile: false }
  ];
  const THEMES = ['xvx', 'mate', 'paradiselost'];

  for (const vp of VIEWPORTS) {
    const ctx = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      isMobile: vp.isMobile,
      hasTouch: vp.isMobile
    });
    const page = await ctx.newPage();
    page.on('pageerror', e => pageErrors.push(`hud(${vp.name}): ${e.message}`));

    await page.goto(server.url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof current !== 'undefined' && Boolean(current && catalog && !queryBusy));

    // Switch to OP tab (covers both #achievementConsole and #categoryExplorer .composite-folder)
    await page.locator('nav [data-tab="op"]').click();
    await page.locator('#achievementConsole .op-result strong.op-pct-tone128').waitFor({ state: 'visible' });
    await page.locator('#categoryExplorer .composite-folder').first().waitFor({ state: 'visible' });

    for (const theme of THEMES) {
      await page.evaluate(t => {
        localStorage.setItem('chuni-art-theme', t);
        if (typeof applyVisualTheme === 'function') applyVisualTheme();
        else document.body.dataset.artTheme = t;
      }, theme);
      await settleFrames(page);

      const appliedTheme = await page.evaluate(() => document.body.dataset.artTheme);
      assert.equal(appliedTheme, theme, `Expected body[data-art-theme="${theme}"], got "${appliedTheme}"`);

      // A. Zero horizontal overflow across ALL 3 viewports × ALL 3 themes
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth
      }));
      assert.ok(
        overflow.scrollWidth <= overflow.innerWidth,
        `Horizontal overflow at ${vp.name} / ${theme}: scrollWidth=${overflow.scrollWidth} > innerWidth=${overflow.innerWidth}`
      );

      // B. 390×844 Mobile Arcade HUD Density & Visual Invariants
      if (vp.width === 390) {
        // B1. #achievementConsole .op-next-goal: borderRadius >= 6px & paddingLeft >= 6px
        const nextGoalMetrics = await page.locator('#achievementConsole .op-next-goal').first().evaluate(el => {
          const cs = getComputedStyle(el);
          const rect = el.getBoundingClientRect();
          return {
            width: rect.width,
            height: rect.height,
            borderRadius: cs.borderRadius,
            borderTopLeftRadius: cs.borderTopLeftRadius,
            paddingLeft: cs.paddingLeft
          };
        });
        assert.ok(nextGoalMetrics.width > 0 && nextGoalMetrics.height > 0, `Expected visible #achievementConsole .op-next-goal (${theme})`);
        const radiusPx = parseFloat(nextGoalMetrics.borderRadius || nextGoalMetrics.borderTopLeftRadius);
        const padLeftPx = parseFloat(nextGoalMetrics.paddingLeft);
        assert.ok(
          Number.isFinite(radiusPx) && radiusPx >= 6,
          `Expected #achievementConsole .op-next-goal borderRadius >= 6px at 390px (${theme}), got ${nextGoalMetrics.borderRadius} (${radiusPx}px)`
        );
        assert.ok(
          Number.isFinite(padLeftPx) && padLeftPx >= 6,
          `Expected #achievementConsole .op-next-goal paddingLeft >= 6px at 390px (${theme}), got ${nextGoalMetrics.paddingLeft} (${padLeftPx}px)`
        );

        // B2. First .composite-folder height in [340px, 620px]
        // (v142 evolution: relaxed from <= 460px because v142 thickened the main progress bars and
        // restored grand two-line cast plaques, while merging S+ into S + folding .rail-empty into
        // row 2 removed the 3rd full-width legend row.)
        const firstFolderHeight = await page.locator('#categoryExplorer .composite-folder').first().evaluate(el => el.getBoundingClientRect().height);
        assert.ok(
          firstFolderHeight >= 340 && firstFolderHeight <= 620,
          `Expected first .composite-folder height in [340px, 620px] at 390px (${theme}), got ${firstFolderHeight.toFixed(1)}px`
        );

        // B3. #achievementConsole [data-gauge="rank"] .rail-legend mobile grid keeps 3 columns
        // (v142 evolution: rank legend now contains exactly 6 cells — SSS+/SSS/SS+/SS/S + .rail-empty —
        // so 3 columns cleanly packs all 6 items into 3×2 rows with zero 3rd-row overflow.)
        const rankLegendGrid = await page.locator('#achievementConsole [data-gauge="rank"] .rail-legend').evaluate(el => {
          const cs = getComputedStyle(el);
          const cols = cs.gridTemplateColumns.trim().split(/\s+/).filter(Boolean);
          return { display: cs.display, colsCount: cols.length, gridTemplateColumns: cs.gridTemplateColumns };
        });
        assert.ok(
          rankLegendGrid.display.includes('grid'),
          `Expected #achievementConsole [data-gauge="rank"] .rail-legend display:grid at 390px (${theme}), got ${rankLegendGrid.display}`
        );
        assert.equal(
          rankLegendGrid.colsCount,
          3,
          `Expected 3 grid columns in #achievementConsole [data-gauge="rank"] .rail-legend at 390px (${theme}), got ${rankLegendGrid.colsCount} (${rankLegendGrid.gridTemplateColumns})`
        );

        // B4. No visible .award-plaque > span may compute to muddy yellow rgb(182, 154, 80) (#b69a50)
        const awardSpanColors = await page.evaluate(() => {
          const spans = [...document.querySelectorAll('#achievementConsole .award-plaque > span, #categoryExplorer .award-plaque > span')];
          return spans
            .filter(el => {
              const r = el.getBoundingClientRect();
              const cs = getComputedStyle(el);
              return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none';
            })
            .map(el => ({
              text: el.textContent?.trim().slice(0, 32) || '',
              color: getComputedStyle(el).color
            }));
        });
        assert.ok(
          awardSpanColors.length >= 1,
          `Expected at least 1 visible .award-plaque > span on OP tab at 390px (${theme}), found 0`
        );
        for (const item of awardSpanColors) {
          assert.equal(
            isSameRgb(item.color, 182, 154, 80),
            false,
            `Visible .award-plaque > span (${item.text}) at 390px (${theme}) must not use legacy muddy yellow rgb(182, 154, 80), got ${item.color}`
          );
        }

        // B5. #achievementConsole .op-result strong.op-pct-tone128 across platina / silver / gold: zero text-stroke & zero text-shadow
        const opTierStyles = await page.locator('#achievementConsole .op-result strong.op-pct-tone128').evaluate(el => {
          const origClass = el.className;
          const origTier = el.dataset.opTier;
          const out = {};
          for (const tier of ['platina', 'silver', 'gold']) {
            el.className = `op-pct-tone128 op-tone-${tier}`;
            el.dataset.opTier = tier;
            const cs = getComputedStyle(el);
            out[tier] = {
              strokeWidth: cs.webkitTextStrokeWidth,
              textShadow: cs.textShadow
            };
          }
          el.className = origClass;
          if (origTier === undefined) delete el.dataset.opTier;
          else el.dataset.opTier = origTier;
          return out;
        });
        for (const tier of ['platina', 'silver', 'gold']) {
          assert.equal(
            opTierStyles[tier].strokeWidth,
            '0px',
            `Expected 0px webkitTextStrokeWidth on OP% tier=${tier} at 390px (${theme}), got ${opTierStyles[tier].strokeWidth}`
          );
          assert.equal(
            opTierStyles[tier].textShadow,
            'none',
            `Expected textShadow === 'none' on OP% tier=${tier} at 390px (${theme}), got ${opTierStyles[tier].textShadow}`
          );
        }
      }

      // C. 1440×900 Desktop 1-Column Wide Category Grid
      // (v142 evolution: updated from 2 columns to 1 wide-format column for grand visual hierarchy
      // and single-row 6-column rank distributions.)
      if (vp.width === 1440) {
        const desktopGrid = await page.locator('#categoryCards.composite-groups').evaluate(el => {
          const cs = getComputedStyle(el);
          const cols = cs.gridTemplateColumns.trim().split(/\s+/).filter(Boolean);
          return { display: cs.display, colsCount: cols.length, gridTemplateColumns: cs.gridTemplateColumns };
        });
        assert.ok(
          desktopGrid.display.includes('grid'),
          `Expected #categoryCards.composite-groups display:grid at 1440px (${theme}), got ${desktopGrid.display}`
        );
        assert.equal(
          desktopGrid.colsCount,
          1,
          `Expected 1 wide grid column in #categoryCards.composite-groups at 1440px (${theme}), got ${desktopGrid.colsCount} (${desktopGrid.gridTemplateColumns})`
        );
      }

      // D. PARADISE LOST High-Contrast & Zero Pale/White Background Slabs
      if (theme === 'paradiselost') {
        const plComp = await page.locator('#achievementConsole .op-scope-comparison').evaluate(el => {
          const sum = el.querySelector('summary');
          return {
            compColor: getComputedStyle(el).color,
            summaryColor: sum ? getComputedStyle(sum).color : getComputedStyle(el).color
          };
        });
        assert.equal(
          isSameRgb(plComp.compColor, 121, 96, 143),
          false,
          `PARADISE LOST .op-scope-comparison at ${vp.name} must not use dark purple rgb(121, 96, 143)`
        );
        const plCompRgba = parseRgba(plComp.compColor);
        const plSumRgba = parseRgba(plComp.summaryColor);
        assert.ok(plCompRgba, `Could not parse .op-scope-comparison color: ${plComp.compColor}`);
        assert.ok(
          effectiveLuminanceOnDark(plCompRgba) > 0.45,
          `Expected PARADISE LOST .op-scope-comparison luminance > 0.45 at ${vp.name}, got ${effectiveLuminanceOnDark(plCompRgba).toFixed(3)} (${plComp.compColor})`
        );
        assert.ok(
          plSumRgba && effectiveLuminanceOnDark(plSumRgba) > 0.45,
          `Expected PARADISE LOST .op-scope-comparison summary luminance > 0.45 at ${vp.name}, got ${plSumRgba ? effectiveLuminanceOnDark(plSumRgba).toFixed(3) : 'null'} (${plComp.summaryColor})`
        );

        // Scan #achievementConsole and #categoryExplorer .composite-folder for unexpected light/white background slabs
        const bgSnapshot = await page.evaluate(() => {
          const roots = [
            document.querySelector('#achievementConsole'),
            ...document.querySelectorAll('#categoryExplorer .composite-folder')
          ].filter(Boolean);
          const entries = [];
          for (const root of roots) {
            const nodes = [root, ...root.querySelectorAll('*')];
            for (const el of nodes) {
              const tag = el.tagName;
              if (tag === 'IMG' || tag === 'SVG' || tag === 'PATH') continue;
              const rect = el.getBoundingClientRect();
              if (rect.width < 2 || rect.height < 2) continue;
              const cs = getComputedStyle(el);
              if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) continue;
              if (cs.backgroundClip === 'text' || cs.webkitBackgroundClip === 'text') continue;
              if (el.matches('.gem-bar > i')) continue;
              entries.push({
                label: `${tag.toLowerCase()}${el.id ? '#' + el.id : ''}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 3).join('.') : ''}`,
                isAwardPlaque: Boolean(el.closest('.award-plaque')),
                bgColor: cs.backgroundColor,
                bgImage: cs.backgroundImage
              });
            }
          }
          return entries;
        });

        const whiteSlabs = [];
        for (const item of bgSnapshot) {
          const bgRgba = parseRgba(item.bgColor);
          if (bgRgba && bgRgba[3] >= 0.25 && relLuminance(bgRgba) > 0.50) {
            whiteSlabs.push(`${item.label} [backgroundColor=${item.bgColor}]`);
            continue;
          }
          if (!item.isAwardPlaque && item.bgImage && item.bgImage.includes('gradient')) {
            const stopMatches = [...item.bgImage.matchAll(/rgba?\(\s*[\d.]+[,\s]+[\d.]+[,\s]+[\d.]+(?:\s*[,/]\s*[\d.]+%?)?\s*\)/gi)];
            const opaqueStops = stopMatches.map(m => parseRgba(m[0])).filter(c => c && c[3] >= 0.35);
            if (opaqueStops.length >= 2 && opaqueStops.every(c => relLuminance(c) > 0.60)) {
              whiteSlabs.push(`${item.label} [backgroundImage=${item.bgImage.slice(0, 120)}]`);
            }
          }
        }
        assert.equal(
          whiteSlabs.length,
          0,
          `Unexpected light/white background slabs in PARADISE LOST at ${vp.name}: ${whiteSlabs.slice(0, 5).join('; ')}`
        );
      }

      // E. MATE Theme: Warm Palette Parity (No Old Cold Purple on .op-label or .op-scope-comparison)
      if (theme === 'mate') {
        const mateColors = await page.evaluate(() => {
          const lbl = document.querySelector('#achievementConsole .op-label');
          const comp = document.querySelector('#achievementConsole .op-scope-comparison');
          const sum = comp?.querySelector('summary');
          return {
            labelColor: lbl ? getComputedStyle(lbl).color : '',
            compColor: comp ? getComputedStyle(comp).color : '',
            summaryColor: sum ? getComputedStyle(sum).color : ''
          };
        });
        assert.ok(mateColors.labelColor, `Expected #achievementConsole .op-label to exist on MATE (${vp.name})`);
        assert.ok(mateColors.compColor, `Expected #achievementConsole .op-scope-comparison to exist on MATE (${vp.name})`);
        assert.equal(
          isSameRgb(mateColors.labelColor, 94, 67, 120),
          false,
          `MATE #achievementConsole .op-label at ${vp.name} must not use legacy cold purple rgb(94, 67, 120)`
        );
        assert.equal(
          isSameRgb(mateColors.labelColor, 121, 96, 143),
          false,
          `MATE #achievementConsole .op-label at ${vp.name} must not use legacy cold purple rgb(121, 96, 143)`
        );
        assert.equal(
          isSameRgb(mateColors.compColor, 121, 96, 143),
          false,
          `MATE .op-scope-comparison at ${vp.name} must not use legacy cold purple rgb(121, 96, 143)`
        );
        assert.equal(
          isSameRgb(mateColors.compColor, 94, 67, 120),
          false,
          `MATE .op-scope-comparison at ${vp.name} must not use legacy cold purple rgb(94, 67, 120)`
        );
        if (mateColors.summaryColor) {
          assert.equal(
            isSameRgb(mateColors.summaryColor, 121, 96, 143),
            false,
            `MATE .op-scope-comparison summary at ${vp.name} must not use legacy cold purple rgb(121, 96, 143)`
          );
        }
      }
    }

    await ctx.close();
  }

  assert.equal(pageErrors.length, 0, `Unexpected pageerrors: ${pageErrors.join('; ')}`);
  console.log('PASS tests/v141-arcade-hud-stories-browser.mjs');
} finally {
  await browser.close();
  await server.close();
}
