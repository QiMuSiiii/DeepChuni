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

function effectiveLuminanceOnDark(rgba, backdrop = [18, 24, 36]) {
  const [r, g, b, a = 1] = rgba;
  const er = r * a + backdrop[0] * (1 - a);
  const eg = g * a + backdrop[1] * (1 - a);
  const eb = b * a + backdrop[2] * (1 - a);
  return relLuminance([er, eg, eb]);
}

function surfaceLuminanceOnDark(bgColor, bgImage, backdrop = [18, 24, 36]) {
  const bgRgba = parseRgba(bgColor);
  let baseRgb = [...backdrop];
  if (bgRgba && bgRgba[3] > 0.005) {
    const a = bgRgba[3];
    baseRgb = [
      bgRgba[0] * a + backdrop[0] * (1 - a),
      bgRgba[1] * a + backdrop[1] * (1 - a),
      bgRgba[2] * a + backdrop[2] * (1 - a)
    ];
  }
  let maxLum = relLuminance(baseRgb);
  if (bgImage && bgImage !== 'none' && /gradient/i.test(bgImage)) {
    const stopMatches = [...bgImage.matchAll(/rgba?\(\s*[\d.]+[,\s]+[\d.]+[,\s]+[\d.]+(?:\s*[,/]\s*[\d.]+%?)?\s*\)/gi)];
    for (const m of stopMatches) {
      const stopRgba = parseRgba(m[0]);
      if (!stopRgba || stopRgba[3] <= 0.005) continue;
      const lum = effectiveLuminanceOnDark(stopRgba, baseRgb);
      if (lum > maxLum) maxLum = lum;
    }
  }
  return maxLum;
}

function isSameRgb(colorStr, r, g, b) {
  const parsed = parseRgba(colorStr);
  return Boolean(parsed && Math.round(parsed[0]) === r && Math.round(parsed[1]) === g && Math.round(parsed[2]) === b);
}

function clusterRowsByTop(items, tolerancePx = 6) {
  const sorted = [...items].sort((a, b) => a.top - b.top || a.left - b.left);
  const rows = [];
  for (const item of sorted) {
    const target = rows.find(row => Math.abs(row.refTop - item.top) <= tolerancePx);
    if (target) {
      target.items.push(item);
    } else {
      rows.push({ refTop: item.top, items: [item] });
    }
  }
  for (const row of rows) {
    row.items.sort((a, b) => a.left - b.left);
  }
  return rows;
}

const settleFrames = page =>
  page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));

const toggleMotion = async page => {
  await page.locator('#appearanceBtn').click();
  await page.locator('#appearanceDialog[open]').waitFor();
  await page.locator('#appearanceDialog #motionBtn').click();
  await page.locator('#appearanceDialog .close').click();
  await page.waitForFunction(() => !document.getElementById('appearanceDialog')?.open);
};

const EXPECTED_RANK_KEYS = ['sssp', 'sss', 'ssp', 'ss', 's'];
const OFFICIAL_BADGE_ASPECT = 132 / 24;

const VIEWPORTS = [
  { name: '320px', width: 320, height: 700, isMobile: true },
  { name: '390px', width: 390, height: 844, isMobile: true },
  { name: '1440px', width: 1440, height: 900, isMobile: false }
];
const THEMES = ['xvx', 'mate', 'paradiselost'];

const server = await previewServer({ app });
server.env.PUBLIC_ORIGIN = server.url;
const browser = await chromium.launch({ channel: 'chrome', headless: true });

try {
  const pageErrors = [];

  for (const vp of VIEWPORTS) {
    const ctx = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      isMobile: vp.isMobile,
      hasTouch: vp.isMobile
    });
    const page = await ctx.newPage();
    page.on('pageerror', e => pageErrors.push(`v142(${vp.name}): ${e.message}`));

    await page.goto(server.url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof current !== 'undefined' && Boolean(current && catalog && !queryBusy));

    // Switch to sample-gold (or retain default demo preset) to guarantee visible .award-plaque instances
    if (await page.locator('#guestDemoPreset').count()) {
      await page.locator('#guestDemoPreset').selectOption('sample-gold');
      await page.waitForFunction(() => current?.demoId === 'sample-gold' && !queryBusy);
    }

    // Enter OP tab covering both #achievementConsole and #categoryExplorer .composite-folder
    await page.locator('nav [data-tab="op"]').click();
    await page.locator('#achievementConsole .op-result strong.op-pct-tone128').waitFor({ state: 'visible' });
    await page.locator('#categoryExplorer .composite-folder').first().waitFor({ state: 'visible' });

    const isDesktop = vp.width === 1440;
    const isPrimaryViewport = vp.width === 390 || vp.width === 1440;

    for (const theme of THEMES) {
      await page.evaluate(t => {
        localStorage.setItem('chuni-art-theme', t);
        if (typeof applyVisualTheme === 'function') applyVisualTheme();
        else document.body.dataset.artTheme = t;
      }, theme);
      await settleFrames(page);

      const appliedTheme = await page.evaluate(() => document.body.dataset.artTheme);
      assert.equal(appliedTheme, theme, `Expected body[data-art-theme="${theme}"], got "${appliedTheme}"`);

      // =====================================================================
      // A. Zero Horizontal Overflow across ALL 3 viewports (320/390/1440) × 3 themes
      // =====================================================================
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth
      }));
      assert.ok(
        overflow.scrollWidth <= overflow.innerWidth,
        `Horizontal overflow at ${vp.name} / ${theme}: scrollWidth=${overflow.scrollWidth} > innerWidth=${overflow.innerWidth}`
      );

      // =====================================================================
      // B. v142 Grand Visual Hierarchy Contract (390px & 1440px × 3 themes)
      // =====================================================================
      if (isPrimaryViewport) {
        // -------------------------------------------------------------------
        // B1. Oversized Main Progress Bars & Main-to-Sub Height Ratios
        // -------------------------------------------------------------------
        const barMetrics = await page.evaluate(() => {
          const readBar = el => {
            if (!el) return null;
            const rect = el.getBoundingClientRect();
            const cs = getComputedStyle(el);
            return {
              height: rect.height,
              width: rect.width,
              borderRadius: cs.borderRadius,
              borderRadiusPx: parseFloat(cs.borderTopLeftRadius || cs.borderRadius)
            };
          };
          const overviewMain = readBar(document.querySelector('#achievementConsole .op-main-track .gem-bar'));
          const overviewSubs = [...document.querySelectorAll('#achievementConsole .subrail .rail-track .gem-bar')].map(readBar);
          const firstFolder = document.querySelector('#categoryExplorer .composite-folder');
          const folderMain = readBar(firstFolder?.querySelector(':scope > .gem-bar'));
          const folderSubs = firstFolder
            ? [...firstFolder.querySelectorAll('.subrail .rail-track .gem-bar')].map(readBar)
            : [];
          return { overviewMain, overviewSubs, folderMain, folderSubs };
        });

        const minOverviewMainH = isDesktop ? 24 : 21;
        const minFolderMainH = isDesktop ? 19 : 17;
        const maxSubBarH = isDesktop ? 14 : 12;

        assert.ok(barMetrics.overviewMain, `Missing #achievementConsole .op-main-track .gem-bar at ${vp.name} / ${theme}`);
        assert.ok(
          barMetrics.overviewMain.height >= minOverviewMainH,
          `Expected overview main .gem-bar height >= ${minOverviewMainH}px at ${vp.name} / ${theme}, got ${barMetrics.overviewMain.height.toFixed(2)}px`
        );
        assert.ok(
          Number.isFinite(barMetrics.overviewMain.borderRadiusPx) && barMetrics.overviewMain.borderRadiusPx >= 10,
          `Expected overview main .gem-bar borderRadius >= 10px at ${vp.name} / ${theme}, got ${barMetrics.overviewMain.borderRadius} (${barMetrics.overviewMain.borderRadiusPx}px)`
        );

        assert.ok(barMetrics.folderMain, `Missing #categoryExplorer .composite-folder > .gem-bar at ${vp.name} / ${theme}`);
        assert.ok(
          barMetrics.folderMain.height >= minFolderMainH,
          `Expected folder main .gem-bar height >= ${minFolderMainH}px at ${vp.name} / ${theme}, got ${barMetrics.folderMain.height.toFixed(2)}px`
        );

        assert.ok(
          barMetrics.overviewSubs.length >= 2,
          `Expected >= 2 overview sub-bars at ${vp.name} / ${theme}, got ${barMetrics.overviewSubs.length}`
        );
        for (let i = 0; i < barMetrics.overviewSubs.length; i++) {
          const sub = barMetrics.overviewSubs[i];
          assert.ok(
            sub.height > 0 && sub.height <= maxSubBarH,
            `Expected overview sub-bar[${i}] height in (0, ${maxSubBarH}]px at ${vp.name} / ${theme}, got ${sub.height.toFixed(2)}px`
          );
          const ratio = barMetrics.overviewMain.height / sub.height;
          assert.ok(
            barMetrics.overviewMain.height + 1e-4 >= 1.8 * sub.height,
            `Expected overview main/sub height ratio >= 1.8x at ${vp.name} / ${theme}, got ${ratio.toFixed(2)}x (${barMetrics.overviewMain.height.toFixed(2)}px vs ${sub.height.toFixed(2)}px)`
          );
        }

        assert.ok(
          barMetrics.folderSubs.length >= 2,
          `Expected >= 2 folder sub-bars at ${vp.name} / ${theme}, got ${barMetrics.folderSubs.length}`
        );
        for (let i = 0; i < barMetrics.folderSubs.length; i++) {
          const sub = barMetrics.folderSubs[i];
          assert.ok(
            sub.height > 0 && sub.height <= maxSubBarH,
            `Expected folder sub-bar[${i}] height in (0, ${maxSubBarH}]px at ${vp.name} / ${theme}, got ${sub.height.toFixed(2)}px`
          );
          const ratio = barMetrics.folderMain.height / sub.height;
          assert.ok(
            barMetrics.folderMain.height + 1e-4 >= 1.5 * sub.height,
            `Expected folder main/sub height ratio >= 1.5x at ${vp.name} / ${theme}, got ${ratio.toFixed(2)}x (${barMetrics.folderMain.height.toFixed(2)}px vs ${sub.height.toFixed(2)}px)`
          );
        }

        // -------------------------------------------------------------------
        // B2. Grand Cast Metallic Award Plaques (Desktop >= 44px, Mobile >= 38px, Visible <small>)
        // -------------------------------------------------------------------
        const plaqueMetrics = await page.evaluate(() => {
          const nodes = [...document.querySelectorAll('#achievementConsole .award-plaque, #categoryExplorer .award-plaque')];
          return nodes
            .filter(el => {
              const r = el.getBoundingClientRect();
              const cs = getComputedStyle(el);
              return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden';
            })
            .map(el => {
              const rect = el.getBoundingClientRect();
              const cs = getComputedStyle(el);
              const span = el.querySelector(':scope > span');
              const spanRect = span ? span.getBoundingClientRect() : null;
              const spanCs = span ? getComputedStyle(span) : null;
              const small = el.querySelector('small');
              const smallRect = small ? small.getBoundingClientRect() : null;
              const smallCs = small ? getComputedStyle(small) : null;
              return {
                label: el.getAttribute('aria-label') || el.textContent?.trim().slice(0, 32) || '',
                rect: { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, width: rect.width, height: rect.height },
                maxWidth: cs.maxWidth,
                transform: cs.transform,
                span: span
                  ? {
                      text: span.textContent?.trim() || '',
                      color: spanCs.color,
                      overflowX: spanCs.overflowX,
                      textOverflow: spanCs.textOverflow,
                      clientWidth: span.clientWidth,
                      scrollWidth: span.scrollWidth,
                      rect: { left: spanRect.left, right: spanRect.right, top: spanRect.top, bottom: spanRect.bottom, width: spanRect.width, height: spanRect.height }
                    }
                  : null,
                small: small
                  ? {
                      text: small.textContent?.trim() || '',
                      display: smallCs.display,
                      visibility: smallCs.visibility,
                      width: smallRect.width,
                      height: smallRect.height
                    }
                  : null
              };
            });
        });

        const minPlaqueH = isDesktop ? 44 : 38;
        assert.ok(
          plaqueMetrics.length >= 1,
          `Expected at least 1 visible .award-plaque at ${vp.name} / ${theme}, found 0`
        );
        for (const p of plaqueMetrics) {
          assert.ok(
            p.rect.height >= minPlaqueH,
            `Expected .award-plaque (${p.label}) height >= ${minPlaqueH}px at ${vp.name} / ${theme}, got ${p.rect.height.toFixed(2)}px`
          );
          assert.equal(
            p.maxWidth,
            'none',
            `Expected .award-plaque (${p.label}) maxWidth === 'none' at ${vp.name} / ${theme}, got ${p.maxWidth}`
          );
          assert.ok(
            p.transform && p.transform !== 'none' && /matrix/i.test(p.transform),
            `Expected .award-plaque (${p.label}) to keep skewed matrix transform at ${vp.name} / ${theme}, got ${p.transform}`
          );

          assert.ok(p.span, `Expected direct > span inside .award-plaque (${p.label}) at ${vp.name} / ${theme}`);
          assert.ok(
            p.span.rect.width > 0 && p.span.rect.height > 0,
            `Expected non-zero > span rect inside .award-plaque (${p.label}) at ${vp.name} / ${theme}`
          );
          assert.ok(
            p.span.rect.left >= p.rect.left - 1.5 &&
              p.span.rect.right <= p.rect.right + 1.5 &&
              p.span.rect.top >= p.rect.top - 1.5 &&
              p.span.rect.bottom <= p.rect.bottom + 1.5,
            `Detected clipping on .award-plaque > span (${p.label}) at ${vp.name} / ${theme}: span=${JSON.stringify(p.span.rect)} plaque=${JSON.stringify(p.rect)}`
          );
          assert.notEqual(
            p.span.textOverflow,
            'ellipsis',
            `Expected no ellipsis clipping on .award-plaque > span (${p.label}) at ${vp.name} / ${theme}`
          );
          if (p.span.clientWidth > 0 && p.span.overflowX !== 'visible') {
            assert.ok(
              p.span.scrollWidth <= p.span.clientWidth + 2,
              `Expected zero horizontal scroll clip on .award-plaque > span (${p.label}) at ${vp.name} / ${theme}: scrollWidth=${p.span.scrollWidth} > clientWidth=${p.span.clientWidth}`
            );
          }
          assert.equal(
            isSameRgb(p.span.color, 182, 154, 80),
            false,
            `Visible .award-plaque > span (${p.label}) at ${vp.name} / ${theme} must not compute to muddy yellow rgb(182, 154, 80), got ${p.span.color}`
          );

          assert.ok(p.small, `Expected <small> caption inside .award-plaque (${p.label}) at ${vp.name} / ${theme}`);
          assert.notEqual(
            p.small.display,
            'none',
            `Expected .award-plaque small caption display !== 'none' at ${vp.name} / ${theme} (${p.label})`
          );
          assert.notEqual(
            p.small.visibility,
            'hidden',
            `Expected .award-plaque small caption visibility !== 'hidden' at ${vp.name} / ${theme} (${p.label})`
          );
          assert.ok(
            p.small.height > 0 && p.small.width > 0,
            `Expected visible non-zero .award-plaque small caption at ${vp.name} / ${theme} (${p.label}), got ${p.small.width.toFixed(1)}×${p.small.height.toFixed(1)}`
          );
          assert.ok(
            p.small.text.length > 0,
            `Expected non-empty .award-plaque small caption text at ${vp.name} / ${theme} (${p.label})`
          );
        }

        // -------------------------------------------------------------------
        // B3. Hero OP% Font-Size Pyramid & Recessed Glass Subrail Pods
        // -------------------------------------------------------------------
        const hierarchyMetrics = await page.evaluate(() => {
          const ovStrong = document.querySelector('#achievementConsole .op-result strong');
          const firstFolder = document.querySelector('#categoryExplorer .composite-folder');
          const folderStrong = firstFolder?.querySelector('.folder-op strong');
          const subrails = [
            ...document.querySelectorAll('#achievementConsole .subrail'),
            ...(firstFolder ? firstFolder.querySelectorAll('.subrail') : [])
          ].map(el => {
            const cs = getComputedStyle(el);
            return {
              gauge: el.dataset.gauge || '',
              inOverview: Boolean(el.closest('#achievementConsole')),
              borderRadius: cs.borderRadius,
              borderRadiusPx: parseFloat(cs.borderTopLeftRadius || cs.borderRadius),
              backgroundColor: cs.backgroundColor,
              backgroundImage: cs.backgroundImage
            };
          });
          return {
            overviewFontPx: ovStrong ? parseFloat(getComputedStyle(ovStrong).fontSize) : NaN,
            folderFontPx: folderStrong ? parseFloat(getComputedStyle(folderStrong).fontSize) : NaN,
            subrails
          };
        });

        const minOverviewFontPx = isDesktop ? 44 : 36;
        const minFolderFontPx = isDesktop ? 34 : 30;
        assert.ok(
          Number.isFinite(hierarchyMetrics.overviewFontPx) && hierarchyMetrics.overviewFontPx >= minOverviewFontPx,
          `Expected #achievementConsole .op-result strong fontSize >= ${minOverviewFontPx}px at ${vp.name} / ${theme}, got ${hierarchyMetrics.overviewFontPx}px`
        );
        assert.ok(
          Number.isFinite(hierarchyMetrics.folderFontPx) && hierarchyMetrics.folderFontPx >= minFolderFontPx,
          `Expected .composite-folder .folder-op strong fontSize >= ${minFolderFontPx}px at ${vp.name} / ${theme}, got ${hierarchyMetrics.folderFontPx}px`
        );

        assert.ok(
          hierarchyMetrics.subrails.length >= 4,
          `Expected >= 4 .subrail pods (overview + first folder) at ${vp.name} / ${theme}, got ${hierarchyMetrics.subrails.length}`
        );
        for (const sr of hierarchyMetrics.subrails) {
          const loc = `${sr.inOverview ? '#achievementConsole' : '.composite-folder'} .subrail[data-gauge="${sr.gauge}"]`;
          assert.ok(
            Number.isFinite(sr.borderRadiusPx) && sr.borderRadiusPx >= 8,
            `Expected ${loc} borderRadius >= 8px at ${vp.name} / ${theme}, got ${sr.borderRadius} (${sr.borderRadiusPx}px)`
          );
          const bgRgba = parseRgba(sr.backgroundColor);
          const hasBgColor = Boolean(bgRgba && bgRgba[3] > 0.02);
          const hasBgImage = Boolean(sr.backgroundImage && sr.backgroundImage !== 'none');
          assert.ok(
            hasBgColor || hasBgImage,
            `Expected ${loc} to have recessed non-transparent pod surface at ${vp.name} / ${theme}, got bgColor=${sr.backgroundColor}, bgImage=${sr.backgroundImage}`
          );
        }

        // -------------------------------------------------------------------
        // B4. 6-Cell Rank Distribution Contract (S+ Merged into S, .rail-empty in 6th Cell)
        //     + Desktop 1-Col Wide Cards & 6-Col 1-Row Rank Grid
        //     + Mobile 3-Col 2-Row Rank Grid & Crisp Official 132:24 Badges
        // -------------------------------------------------------------------
        const rankContract = await page.evaluate(() => {
          const inspectLegend = root => {
            const legend = root?.querySelector('[data-gauge="rank"] .rail-legend');
            if (!legend) return null;
            const cs = getComputedStyle(legend);
            const cols = cs.gridTemplateColumns.trim().split(/\s+/).filter(Boolean);
            const spans = [...legend.querySelectorAll(':scope > span')].map((el, idx) => {
              const r = el.getBoundingClientRect();
              const img = el.querySelector('img.rankimg');
              const imgR = img ? img.getBoundingClientRect() : null;
              return {
                idx,
                isEmpty: el.classList.contains('rail-empty'),
                text: el.textContent?.trim() || '',
                top: r.top,
                left: r.left,
                width: r.width,
                height: r.height,
                img: img
                  ? {
                      src: img.getAttribute('src') || '',
                      alt: img.getAttribute('alt') || '',
                      width: imgR.width,
                      height: imgR.height
                    }
                  : null
              };
            });
            const allImgs = [...legend.querySelectorAll('img.rankimg')].map(img => ({
              src: img.getAttribute('src') || '',
              alt: img.getAttribute('alt') || ''
            }));
            return {
              display: cs.display,
              colsCount: cols.length,
              gridTemplateColumns: cs.gridTemplateColumns,
              spans,
              allImgs
            };
          };

          const gridEl = document.querySelector('#categoryCards.composite-groups');
          const gridCs = gridEl ? getComputedStyle(gridEl) : null;
          const gridCols = gridCs ? gridCs.gridTemplateColumns.trim().split(/\s+/).filter(Boolean) : [];
          return {
            categoryGrid: gridCs
              ? { display: gridCs.display, colsCount: gridCols.length, gridTemplateColumns: gridCs.gridTemplateColumns }
              : null,
            overviewRank: inspectLegend(document.querySelector('#achievementConsole')),
            folderRank: inspectLegend(document.querySelector('#categoryExplorer .composite-folder'))
          };
        });

        for (const [label, legend] of [
          ['#achievementConsole', rankContract.overviewRank],
          ['.composite-folder', rankContract.folderRank]
        ]) {
          assert.ok(legend, `Missing ${label} [data-gauge="rank"] .rail-legend at ${vp.name} / ${theme}`);
          assert.equal(
            legend.spans.length,
            6,
            `Expected strictly 6 cells in ${label} [data-gauge="rank"] .rail-legend at ${vp.name} / ${theme}, got ${legend.spans.length}`
          );
          assert.equal(
            legend.allImgs.some(i => /music_rank_sp(?:$|[?#])/.test(i.src) || i.alt === 'S+'),
            false,
            `Expected S+ (music_rank_sp) to be completely removed from ${label} rank legend at ${vp.name} / ${theme}, got ${JSON.stringify(legend.allImgs)}`
          );

          for (let i = 0; i < EXPECTED_RANK_KEYS.length; i++) {
            const cell = legend.spans[i];
            const expectedKey = EXPECTED_RANK_KEYS[i];
            const expectedSrcRe = new RegExp(`music_rank_${expectedKey}(?:$|[?#])`);
            assert.equal(
              cell.isEmpty,
              false,
              `Expected cell[${i}] (${expectedKey}) in ${label} rank legend not to be .rail-empty at ${vp.name} / ${theme}`
            );
            assert.ok(
              cell.img && expectedSrcRe.test(cell.img.src),
              `Expected cell[${i}] in ${label} rank legend to render music_rank_${expectedKey} at ${vp.name} / ${theme}, got ${JSON.stringify(cell.img)}`
            );
          }

          const emptyCell = legend.spans[5];
          assert.equal(
            emptyCell.isEmpty,
            true,
            `Expected 6th cell in ${label} rank legend to be .rail-empty at ${vp.name} / ${theme}`
          );
          assert.match(
            emptyCell.text,
            /未达\s*S|未游玩/,
            `Expected .rail-empty cell in ${label} to describe unplayed/below-S at ${vp.name} / ${theme}, got ${JSON.stringify(emptyCell.text)}`
          );

          assert.ok(
            legend.display.includes('grid'),
            `Expected ${label} [data-gauge="rank"] .rail-legend display:grid at ${vp.name} / ${theme}, got ${legend.display}`
          );

          const rows = clusterRowsByTop(legend.spans, 6);
          const ssCell = legend.spans[3];
          const sCell = legend.spans[4];

          if (isDesktop) {
            assert.equal(
              legend.colsCount,
              6,
              `Expected 6 grid columns in ${label} [data-gauge="rank"] .rail-legend at 1440px / ${theme}, got ${legend.colsCount} (${legend.gridTemplateColumns})`
            );
            assert.equal(
              rows.length,
              1,
              `Expected all 6 rank cells (including .rail-empty) in ${label} to fit in 1 single row at 1440px / ${theme}, got ${rows.length} rows`
            );
            assert.ok(
              emptyCell.left > sCell.left && Math.abs(emptyCell.top - legend.spans[0].top) <= 6,
              `Expected .rail-empty at rightmost slot of row 1 in ${label} at 1440px / ${theme}`
            );
            assert.ok(
              Math.abs(emptyCell.height - sCell.height) <= 4,
              `Expected .rail-empty height (${emptyCell.height.toFixed(1)}px) to match S cell (${sCell.height.toFixed(1)}px) in ${label} at 1440px / ${theme}`
            );
          } else {
            // 390px Mobile: 3 columns × 2 rows, zero 3rd-row overflow!
            assert.equal(
              legend.colsCount,
              3,
              `Expected 3 grid columns in ${label} [data-gauge="rank"] .rail-legend at 390px / ${theme}, got ${legend.colsCount} (${legend.gridTemplateColumns})`
            );
            assert.equal(
              rows.length,
              2,
              `Expected all 6 rank cells (including .rail-empty) in ${label} to cluster into strictly 2 rows at 390px / ${theme}, got ${rows.length} rows (${JSON.stringify(legend.spans.map(s => Math.round(s.top)))})`
            );
            assert.equal(
              rows[0].items.length,
              3,
              `Expected row 1 of ${label} rank legend to hold 3 items at 390px / ${theme}, got ${rows[0].items.length}`
            );
            assert.equal(
              rows[1].items.length,
              3,
              `Expected row 2 of ${label} rank legend to hold 3 items at 390px / ${theme}, got ${rows[1].items.length}`
            );
            assert.ok(
              Math.abs(emptyCell.top - ssCell.top) <= 6 &&
                Math.abs(emptyCell.top - sCell.top) <= 6 &&
                emptyCell.left > sCell.left &&
                sCell.left > ssCell.left,
              `Expected .rail-empty at row 2 col 3 beside SS/S in ${label} at 390px / ${theme}: SS=(${ssCell.left.toFixed(1)},${ssCell.top.toFixed(1)}) S=(${sCell.left.toFixed(1)},${sCell.top.toFixed(1)}) empty=(${emptyCell.left.toFixed(1)},${emptyCell.top.toFixed(1)})`
            );
            assert.ok(
              Math.abs(emptyCell.height - ssCell.height) <= 4 && Math.abs(emptyCell.height - sCell.height) <= 4,
              `Expected .rail-empty height (${emptyCell.height.toFixed(1)}px) to match same-row SS (${ssCell.height.toFixed(1)}px) and S (${sCell.height.toFixed(1)}px) in ${label} at 390px / ${theme}`
            );

            // Crisp official 132:24 rankimg badges on mobile (>= 11px tall, aspect ratio ≈ 5.5 ± 0.6)
            for (let i = 0; i < EXPECTED_RANK_KEYS.length; i++) {
              const img = legend.spans[i].img;
              assert.ok(
                img.height >= 11,
                `Expected ${label} rankimg[${i}] (${img.alt}) height >= 11px at 390px / ${theme}, got ${img.height.toFixed(2)}px`
              );
              const aspect = img.width / img.height;
              assert.ok(
                Math.abs(aspect - OFFICIAL_BADGE_ASPECT) < 0.6,
                `Expected ${label} rankimg[${i}] (${img.alt}) aspect ratio near ${OFFICIAL_BADGE_ASPECT.toFixed(2)} (±0.6) at 390px / ${theme}, got ${aspect.toFixed(2)} (${img.width.toFixed(1)}×${img.height.toFixed(1)})`
              );
            }
          }
        }

        if (isDesktop) {
          assert.ok(rankContract.categoryGrid, `Missing #categoryCards.composite-groups at 1440px / ${theme}`);
          assert.ok(
            rankContract.categoryGrid.display.includes('grid'),
            `Expected #categoryCards.composite-groups display:grid at 1440px / ${theme}, got ${rankContract.categoryGrid.display}`
          );
          assert.equal(
            rankContract.categoryGrid.colsCount,
            1,
            `Expected 1 wide grid column in #categoryCards.composite-groups at 1440px / ${theme}, got ${rankContract.categoryGrid.colsCount} (${rankContract.categoryGrid.gridTemplateColumns})`
          );
        }

        // -------------------------------------------------------------------
        // B5. lowmotion (#motionBtn) Zero Running Animations & Stable Bar/Plaque Geometry
        // -------------------------------------------------------------------
        const measureHeroGeometry = () =>
          page.evaluate(() => {
            const ovBar = document.querySelector('#achievementConsole .op-main-track .gem-bar');
            const folderBar = document.querySelector('#categoryExplorer .composite-folder > .gem-bar');
            const plaque = [...document.querySelectorAll('#achievementConsole .award-plaque, #categoryExplorer .award-plaque')].find(el => {
              const r = el.getBoundingClientRect();
              const cs = getComputedStyle(el);
              return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden';
            });
            const runningAnims = document.getAnimations().filter(a => a.playState === 'running' && a.constructor?.name !== 'CSSTransition');
            return {
              lowmotion: document.body.classList.contains('lowmotion'),
              runningCount: runningAnims.length,
              runningDetails: runningAnims.map(a => `${a.constructor.name}:${a.animationName || a.transitionProperty || '?'}@${a.effect?.target?.tagName || ''}.${a.effect?.target?.className || ''}${a.effect?.pseudoElement || ''}`),
              overviewMainH: ovBar ? ovBar.getBoundingClientRect().height : 0,
              folderMainH: folderBar ? folderBar.getBoundingClientRect().height : 0,
              plaqueH: plaque ? plaque.getBoundingClientRect().height : 0,
              plaqueW: plaque ? plaque.getBoundingClientRect().width : 0
            };
          });

        // Guarantee normal motion baseline before toggling #motionBtn ON
        if (await page.evaluate(() => document.body.classList.contains('lowmotion'))) {
          await toggleMotion(page);
          await settleFrames(page);
        }
        const beforeLowMotion = await measureHeroGeometry();
        assert.equal(beforeLowMotion.lowmotion, false, `Expected lowmotion OFF before toggle at ${vp.name} / ${theme}`);

        await toggleMotion(page);
        await settleFrames(page);
        const duringLowMotion = await measureHeroGeometry();

        assert.equal(duringLowMotion.lowmotion, true, `Expected body.lowmotion ON after clicking #motionBtn at ${vp.name} / ${theme}`);
        assert.equal(
          duringLowMotion.runningCount,
          0,
          `Expected 0 running animations under body.lowmotion at ${vp.name} / ${theme}, got ${duringLowMotion.runningCount}: ${JSON.stringify(duringLowMotion.runningDetails)}`
        );
        assert.ok(
          Math.abs(duringLowMotion.overviewMainH - beforeLowMotion.overviewMainH) <= 0.5 &&
            duringLowMotion.overviewMainH >= minOverviewMainH,
          `Expected overview main bar height unchanged under lowmotion at ${vp.name} / ${theme}: before=${beforeLowMotion.overviewMainH.toFixed(2)}px, after=${duringLowMotion.overviewMainH.toFixed(2)}px`
        );
        assert.ok(
          Math.abs(duringLowMotion.folderMainH - beforeLowMotion.folderMainH) <= 0.5 &&
            duringLowMotion.folderMainH >= minFolderMainH,
          `Expected folder main bar height unchanged under lowmotion at ${vp.name} / ${theme}: before=${beforeLowMotion.folderMainH.toFixed(2)}px, after=${duringLowMotion.folderMainH.toFixed(2)}px`
        );
        assert.ok(
          Math.abs(duringLowMotion.plaqueH - beforeLowMotion.plaqueH) <= 0.5 &&
            Math.abs(duringLowMotion.plaqueW - beforeLowMotion.plaqueW) <= 1.0 &&
            duringLowMotion.plaqueH >= minPlaqueH,
          `Expected .award-plaque geometry unchanged under lowmotion at ${vp.name} / ${theme}: before=${beforeLowMotion.plaqueW.toFixed(1)}×${beforeLowMotion.plaqueH.toFixed(1)}, after=${duringLowMotion.plaqueW.toFixed(1)}×${duringLowMotion.plaqueH.toFixed(1)}`
        );

        // Restore motion ON before moving to next theme
        await toggleMotion(page);
        await settleFrames(page);
        assert.equal(
          await page.evaluate(() => document.body.classList.contains('lowmotion')),
          false,
          `Expected body.lowmotion OFF after restoring #motionBtn at ${vp.name} / ${theme}`
        );
      }

      // =====================================================================
      // C. PARADISE LOST Purity across ALL 3 viewports (0 Unexpected Pale/White Slabs)
      // =====================================================================
      if (theme === 'paradiselost') {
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
    }

    await ctx.close();
  }

  // =========================================================================
  // 3. Wish Box (#feedbackDialog) No-Floor-Number Layout & PARADISE LOST
  //    High-Contrast Dark Surface Regression (390×844 & 1440×900)
  // =========================================================================
  const WISHBOX_VIEWPORTS = [
    { name: '390px', width: 390, height: 844, isMobile: true },
    { name: '1440px', width: 1440, height: 900, isMobile: false }
  ];

  const MOCK_WISHES = [
    {
      id: 4,
      kind: 'wish',
      title: '',
      status: 'planned',
      username: '七海あおい · 星海观测站特派员',
      avatar: 'avatar-blue-whale-reference',
      content: '希望许愿箱在 PARADISE LOST 暗黑主题下保持高对比度正文与深色评论区，不要出现低对比深紫文字或刺眼浅白块。',
      isAnonymous: true,
      isAdmin: false,
      isPublic: true,
      mine: false,
      createdAt: '2026-11-25T14:32:18.000Z',
      announcedAt: null,
      likes: 12,
      comments: 2,
      imageCount: 0,
      liked: true,
      images: []
    },
    {
      id: 1,
      kind: 'wish',
      title: '',
      status: 'pending',
      username: '夜空漫游观测员_DeepChuni',
      avatar: 'avatar-blue-whale-reference',
      content: '期待后续支持更多自定义筛选预设，移动端刷图查分体验很流畅！',
      isAnonymous: true,
      isAdmin: false,
      isPublic: true,
      mine: false,
      createdAt: '2026-11-24T09:15:42.000Z',
      announcedAt: null,
      likes: 3,
      comments: 0,
      imageCount: 0,
      liked: false,
      images: []
    }
  ];

  const MOCK_COMMENTS_BY_WISH = {
    4: {
      comments: [
        {
          id: 101,
          username: '大肥鹅观测员',
          avatar: 'avatar-blue-whale-reference',
          content: '非常支持！暗黑主题评论区底色与正文对比度确实需要保持清晰易读。',
          createdAt: '2026-11-25T15:08:20.000Z',
          mine: false,
          isAdmin: true,
          isAnonymous: false,
          replyTo: 100,
          replyName: '七海あおい · 星海观测站特派员',
          likes: 5,
          liked: true,
          images: []
        }
      ],
      total: 2,
      page: 1,
      pages: 1,
      canInteract: true
    }
  };

  for (const vp of WISHBOX_VIEWPORTS) {
    const ctx = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      isMobile: vp.isMobile,
      hasTouch: vp.isMobile
    });
    const page = await ctx.newPage();
    page.on('pageerror', e => pageErrors.push(`v142-wishbox(${vp.name}): ${e.message}`));

    await page.route('**/api/feedbacks*', async route => {
      const u = new URL(route.request().url());
      if (/^\/api\/feedbacks\/\d+\/comments/.test(u.pathname)) {
        return route.fallback();
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json; charset=utf-8',
        body: JSON.stringify({
          feedbacks: MOCK_WISHES,
          total: MOCK_WISHES.length,
          page: 1,
          pages: 1,
          canInteract: true,
          highlights: [
            {
              id: 4,
              excerpt: '希望许愿箱在 PARADISE LOST 暗黑主题下保持高对比度正文与深色评论区',
              status: 'planned',
              likes: 12
            }
          ]
        })
      });
    });

    await page.route('**/api/feedbacks/*/comments*', async route => {
      const u = new URL(route.request().url());
      const m = /^\/api\/feedbacks\/(\d+)\/comments/.exec(u.pathname);
      const wishId = m ? Number(m[1]) : 0;
      const payload = MOCK_COMMENTS_BY_WISH[wishId] || {
        comments: [],
        total: 0,
        page: 1,
        pages: 1,
        canInteract: true
      };
      await route.fulfill({
        status: 200,
        contentType: 'application/json; charset=utf-8',
        body: JSON.stringify(payload)
      });
    });

    await page.goto(server.url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof current !== 'undefined' && Boolean(current && catalog && !queryBusy));

    await page.locator('#siteFeedbackBtn').click();
    await page.locator('#feedbackDialog[open]').waitFor({ state: 'visible' });
    await page.locator('#feedbackDialog .social-post100[data-wish-id="4"]').waitFor({ state: 'visible' });
    await page.locator('#feedbackDialog .social-post100[data-wish-id="1"]').waitFor({ state: 'visible' });

    for (const theme of THEMES) {
      await page.evaluate(t => {
        localStorage.setItem('chuni-art-theme', t);
        if (typeof applyVisualTheme === 'function') applyVisualTheme();
        else document.body.dataset.artTheme = t;
      }, theme);
      await settleFrames(page);

      const appliedTheme = await page.evaluate(() => document.body.dataset.artTheme);
      assert.equal(appliedTheme, theme, `Expected body[data-art-theme="${theme}"] in wishbox test, got "${appliedTheme}"`);

      // 3A. Zero Horizontal Overflow, Zero Floor Tags & Author Header Layout (All 3 Themes)
      const wishLayout = await page.evaluate(() => {
        const dialog = document.querySelector('#feedbackDialog');
        const floorTags = [...(dialog?.querySelectorAll('.social-floor-tag107') || [])];
        const visibleFloorTags = floorTags.filter(el => {
          const r = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden';
        });
        const cards = [...(dialog?.querySelectorAll('.social-post100') || [])].map(card => {
          const head = card.querySelector(':scope > .social-post-head100');
          const author = head?.querySelector(':scope > .social-post-author107');
          const small = author?.querySelector(':scope > small');
          const headRect = head ? head.getBoundingClientRect() : null;
          const authorRect = author ? author.getBoundingClientRect() : null;
          const smallRect = small ? small.getBoundingClientRect() : null;
          const standaloneFloorPills = [...card.querySelectorAll('span, div, small, em, i, b')]
            .filter(el => el.children.length === 0)
            .map(el => (el.textContent || '').trim())
            .filter(tx => /^#[14]$/.test(tx) || /^#\d+$/.test(tx));
          return {
            wishId: card.dataset.wishId || '',
            text: (card.innerText || '').trim(),
            standaloneFloorPills,
            headWidth: headRect ? headRect.width : 0,
            authorWidth: authorRect ? authorRect.width : 0,
            smallText: (small?.textContent || '').trim(),
            smallHeight: smallRect ? smallRect.height : 0
          };
        });
        return {
          dialogOpen: Boolean(dialog?.open),
          dialogScrollWidth: dialog ? dialog.scrollWidth : 0,
          dialogClientWidth: dialog ? dialog.clientWidth : 0,
          pageScrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          floorTagCount: floorTags.length,
          visibleFloorTagCount: visibleFloorTags.length,
          cards
        };
      });

      assert.equal(wishLayout.dialogOpen, true, `Expected #feedbackDialog open at ${vp.name} / ${theme}`);
      assert.ok(
        wishLayout.dialogScrollWidth <= wishLayout.dialogClientWidth + 1,
        `Horizontal overflow inside #feedbackDialog at ${vp.name} / ${theme}: scrollWidth=${wishLayout.dialogScrollWidth} > clientWidth=${wishLayout.dialogClientWidth}`
      );
      assert.ok(
        wishLayout.pageScrollWidth <= wishLayout.innerWidth + 1,
        `Page horizontal overflow with #feedbackDialog open at ${vp.name} / ${theme}: scrollWidth=${wishLayout.pageScrollWidth} > innerWidth=${wishLayout.innerWidth}`
      );

      // No wish floor tags (.social-floor-tag107 === 0, no standalone #4 / #1 capsules)
      assert.equal(
        wishLayout.floorTagCount,
        0,
        `Expected 0 .social-floor-tag107 elements in #feedbackDialog at ${vp.name} / ${theme}, got ${wishLayout.floorTagCount}`
      );
      assert.equal(
        wishLayout.visibleFloorTagCount,
        0,
        `Expected 0 visible .social-floor-tag107 elements in #feedbackDialog at ${vp.name} / ${theme}, got ${wishLayout.visibleFloorTagCount}`
      );
      assert.equal(
        wishLayout.cards.length,
        2,
        `Expected 2 mocked wish cards in #feedbackDialog at ${vp.name} / ${theme}, got ${wishLayout.cards.length}`
      );

      for (const card of wishLayout.cards) {
        assert.equal(
          card.standaloneFloorPills.length,
          0,
          `Unexpected standalone floor number pills on wish[${card.wishId}] at ${vp.name} / ${theme}: ${JSON.stringify(card.standaloneFloorPills)}`
        );
        assert.equal(
          /(?:^|\s)#[14](?=\s|$)/.test(card.text),
          false,
          `Unexpected #4 / #1 floor tag token in wish[${card.wishId}] card text at ${vp.name} / ${theme}: ${JSON.stringify(card.text.slice(0, 120))}`
        );

        // Author header layout: .social-post-author107 >= 65% of .social-post-head100
        assert.ok(
          card.headWidth > 0 && card.authorWidth > 0,
          `Missing author/head width on wish[${card.wishId}] at ${vp.name} / ${theme}`
        );
        const authorRatio = card.authorWidth / card.headWidth;
        assert.ok(
          authorRatio >= 0.65,
          `Expected .social-post-author107 width >= 65% of .social-post-head100 on wish[${card.wishId}] at ${vp.name} / ${theme}, got ${(authorRatio * 100).toFixed(1)}% (${card.authorWidth.toFixed(1)}px / ${card.headWidth.toFixed(1)}px)`
        );

        assert.match(
          card.smallText,
          /2026\/.*匿名发言/,
          `Expected anonymous timestamp metadata on wish[${card.wishId}] at ${vp.name} / ${theme}, got ${JSON.stringify(card.smallText)}`
        );
        if (vp.width === 390) {
          assert.ok(
            card.smallHeight > 0 && card.smallHeight <= 26,
            `Expected single-line metadata <small> height <= 26px at 390px / ${theme} on wish[${card.wishId}] (${JSON.stringify(card.smallText)}), got ${card.smallHeight.toFixed(1)}px`
          );
        }
      }

      // 3B. PARADISE LOST High-Contrast Text & Zero Pale/White Surfaces Inside #feedbackDialog
      if (theme === 'paradiselost') {
        const plBoard = await page.evaluate(() => {
          const dialog = document.querySelector('#feedbackDialog');
          const readStyle = el => {
            const cs = getComputedStyle(el);
            return {
              tag: el.tagName,
              text: (el.textContent || '').trim().slice(0, 48),
              color: cs.color,
              bgColor: cs.backgroundColor,
              bgImage: cs.backgroundImage
            };
          };
          return {
            mainTexts: [...(dialog?.querySelectorAll('.social-post100 > .social-text100') || [])].map(readStyle),
            headSmalls: [...(dialog?.querySelectorAll('.social-post100 > .social-post-head100 small') || [])].map(readStyle),
            commentCounts: [...(dialog?.querySelectorAll('.social-comments-toggle101 > .social-comment-count101') || [])].map(readStyle),
            likedBtns: [...(dialog?.querySelectorAll('.social-like-btn107[aria-pressed="true"]') || [])].map(readStyle)
          };
        });

        assert.equal(
          plBoard.mainTexts.length,
          2,
          `Expected 2 main post .social-text100 blocks in PARADISE LOST at ${vp.name}, got ${plBoard.mainTexts.length}`
        );
        for (const item of plBoard.mainTexts) {
          assert.equal(
            item.tag,
            'DIV',
            `Expected main post .social-text100 to be a <div> at ${vp.name}, got <${item.tag}>`
          );
          assert.equal(
            isSameRgb(item.color, 61, 48, 78),
            false,
            `PARADISE LOST main .social-text100 must not stay dark purple rgb(61, 48, 78) at ${vp.name}, got ${item.color}`
          );
          const rgba = parseRgba(item.color);
          const lum = rgba ? effectiveLuminanceOnDark(rgba) : -1;
          assert.ok(
            rgba && lum > 0.60,
            `Expected PARADISE LOST main .social-text100 effective luminance > 0.60 at ${vp.name}, got ${lum.toFixed(3)} (${item.color})`
          );
        }

        assert.ok(
          plBoard.headSmalls.length >= 2,
          `Expected >= 2 .social-post-head100 small metadata labels in PARADISE LOST at ${vp.name}, got ${plBoard.headSmalls.length}`
        );
        for (const item of plBoard.headSmalls) {
          const rgba = parseRgba(item.color);
          const lum = rgba ? effectiveLuminanceOnDark(rgba) : -1;
          assert.ok(
            rgba && lum > 0.45,
            `Expected PARADISE LOST .social-post-head100 small effective luminance > 0.45 at ${vp.name}, got ${lum.toFixed(3)} (${item.color})`
          );
        }

        assert.equal(
          plBoard.commentCounts.length,
          2,
          `Expected 2 .social-comment-count101 badges in PARADISE LOST at ${vp.name}, got ${plBoard.commentCounts.length}`
        );
        for (const item of plBoard.commentCounts) {
          assert.equal(
            isSameRgb(item.bgColor, 233, 226, 247),
            false,
            `PARADISE LOST .social-comment-count101 must not stay pale lavender #e9e2f7 at ${vp.name}, got ${item.bgColor}`
          );
          const bgLum = surfaceLuminanceOnDark(item.bgColor, item.bgImage);
          assert.ok(
            bgLum < 0.25,
            `Expected PARADISE LOST .social-comment-count101 bg luminance < 0.25 at ${vp.name}, got ${bgLum.toFixed(3)} (bgColor=${item.bgColor}, bgImage=${item.bgImage})`
          );
          const fgRgba = parseRgba(item.color);
          const fgLum = fgRgba ? effectiveLuminanceOnDark(fgRgba) : -1;
          assert.ok(
            fgRgba && fgLum > 0.55,
            `Expected PARADISE LOST .social-comment-count101 text luminance > 0.55 at ${vp.name}, got ${fgLum.toFixed(3)} (${item.color})`
          );
        }

        assert.ok(
          plBoard.likedBtns.length >= 1,
          `Expected >= 1 .social-like-btn107[aria-pressed="true"] in PARADISE LOST at ${vp.name}, got ${plBoard.likedBtns.length}`
        );
        for (const item of plBoard.likedBtns) {
          const bgLum = surfaceLuminanceOnDark(item.bgColor, item.bgImage);
          assert.ok(
            bgLum < 0.25,
            `Expected PARADISE LOST .social-like-btn107[aria-pressed="true"] bg luminance < 0.25 at ${vp.name}, got ${bgLum.toFixed(3)} (bgColor=${item.bgColor}, bgImage=${item.bgImage})`
          );
          const fgRgba = parseRgba(item.color);
          const fgLum = fgRgba ? effectiveLuminanceOnDark(fgRgba) : -1;
          assert.ok(
            fgRgba && fgLum > 0.55,
            `Expected PARADISE LOST .social-like-btn107[aria-pressed="true"] text luminance > 0.55 at ${vp.name}, got ${fgLum.toFixed(3)} (${item.color})`
          );
        }

        // Expand comment thread on wish #4 and verify dark thread surface + high-contrast comment text
        const wish4Toggle = page.locator('#feedbackDialog .social-post100[data-wish-id="4"] [data-wish-comments]');
        await wish4Toggle.click();
        await page
          .locator('#feedbackDialog .social-post100[data-wish-id="4"] .wish-thread:not([hidden]) .social-comment100')
          .waitFor({ state: 'visible' });
        await settleFrames(page);

        const plThread = await page.evaluate(() => {
          const dialog = document.querySelector('#feedbackDialog');
          const post = dialog?.querySelector('.social-post100[data-wish-id="4"]');
          const thread = post?.querySelector('.wish-thread');
          const threadCs = thread ? getComputedStyle(thread) : null;
          const replyLabel = thread?.querySelector('.social-reply-label100');
          const commentTexts = [...(thread?.querySelectorAll('.social-comment100 .social-text100') || [])].map(el => ({
            text: (el.textContent || '').trim().slice(0, 48),
            color: getComputedStyle(el).color
          }));
          const commentSmalls = [...(thread?.querySelectorAll('.social-comment100 .social-post-head100 small') || [])].map(el => ({
            text: (el.textContent || '').trim(),
            color: getComputedStyle(el).color
          }));
          return {
            threadHidden: Boolean(thread?.hidden),
            threadBgColor: threadCs ? threadCs.backgroundColor : '',
            threadBgImage: threadCs ? threadCs.backgroundImage : '',
            replyLabelText: (replyLabel?.textContent || '').trim(),
            commentTexts,
            commentSmalls,
            dialogScrollWidth: dialog ? dialog.scrollWidth : 0,
            dialogClientWidth: dialog ? dialog.clientWidth : 0
          };
        });

        assert.equal(plThread.threadHidden, false, `Expected wish[4] .wish-thread expanded at ${vp.name}`);
        assert.match(
          plThread.replyLabelText,
          /回复/,
          `Expected reply label inside mocked comment at ${vp.name}, got ${JSON.stringify(plThread.replyLabelText)}`
        );

        const threadBgLum = surfaceLuminanceOnDark(plThread.threadBgColor, plThread.threadBgImage);
        assert.ok(
          threadBgLum < 0.22,
          `Expected PARADISE LOST .wish-thread bg luminance < 0.22 (no white slab) at ${vp.name}, got ${threadBgLum.toFixed(3)} (bgColor=${plThread.threadBgColor}, bgImage=${plThread.threadBgImage})`
        );

        assert.ok(
          plThread.commentTexts.length >= 1,
          `Expected >= 1 .social-comment100 .social-text100 in PARADISE LOST at ${vp.name}`
        );
        for (const item of plThread.commentTexts) {
          assert.equal(
            isSameRgb(item.color, 61, 48, 78),
            false,
            `PARADISE LOST comment .social-text100 must not stay dark purple rgb(61, 48, 78) at ${vp.name}, got ${item.color}`
          );
          const rgba = parseRgba(item.color);
          const lum = rgba ? effectiveLuminanceOnDark(rgba) : -1;
          assert.ok(
            rgba && lum > 0.60,
            `Expected PARADISE LOST comment .social-text100 effective luminance > 0.60 at ${vp.name}, got ${lum.toFixed(3)} (${item.color})`
          );
        }

        for (const item of plThread.commentSmalls) {
          const rgba = parseRgba(item.color);
          const lum = rgba ? effectiveLuminanceOnDark(rgba) : -1;
          assert.ok(
            rgba && lum > 0.45,
            `Expected PARADISE LOST comment .social-post-head100 small effective luminance > 0.45 at ${vp.name}, got ${lum.toFixed(3)} (${item.color})`
          );
        }

        assert.ok(
          plThread.dialogScrollWidth <= plThread.dialogClientWidth + 1,
          `Horizontal overflow inside #feedbackDialog after expanding comments in PARADISE LOST at ${vp.name}: scrollWidth=${plThread.dialogScrollWidth} > clientWidth=${plThread.dialogClientWidth}`
        );
      }
    }

    await ctx.close();
  }

  // =========================================================================
  // 4. Desktop 1440×900 Layout Unification, Story Archive Left-Rail Anti-Overlap,
  //    Collection Progress 4-Subtab Coordinate Lock & 3-Column Toolbox Cards
  // =========================================================================
  {
    const desktopCtx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      isMobile: false,
      hasTouch: false
    });
    const desktopPage = await desktopCtx.newPage();
    desktopPage.on('pageerror', e => pageErrors.push(`v142-desktop1440: ${e.message}`));

    await desktopPage.goto(server.url, { waitUntil: 'domcontentloaded' });
    await desktopPage.waitForFunction(() => typeof current !== 'undefined' && Boolean(current && catalog && !queryBusy));

    // -----------------------------------------------------------------------
    // 4A. Figure 1: #storyArchiveDialog139 Desktop Left Roster Rail Must Never
    //     Be Overlapped or Clipped by Right Content Column
    // -----------------------------------------------------------------------
    const openedStoryViaFn = await desktopPage.evaluate(() => {
      if (typeof window.openStoryArchive139 === 'function') {
        window.openStoryArchive139('relation/shinonome');
        return true;
      }
      return false;
    });
    if (!openedStoryViaFn) {
      await desktopPage.locator('#openToolboxBtn').click();
      await desktopPage.locator('#toolboxDialog[open] [data-toolbox-id="storyArchive"]').click();
    }

    await desktopPage.locator('#storyArchiveDialog139[open] .story-wv-rail139').waitFor({ state: 'visible' });

    const relationTab = desktopPage.locator('#storyArchiveDialog139 [data-story-wv="relation"]');
    if ((await relationTab.count()) && !(await relationTab.evaluate(el => el.classList.contains('is-active')))) {
      await relationTab.click();
      await desktopPage.locator('#storyArchiveDialog139 [data-story-wv="relation"].is-active').waitFor({ state: 'visible' });
    }

    const charactersModeBtn = desktopPage.locator('#storyArchiveDialog139 [data-story-mode="characters"]');
    if ((await charactersModeBtn.count()) && !(await charactersModeBtn.evaluate(el => el.classList.contains('gold')))) {
      await charactersModeBtn.click();
      await desktopPage.locator('#storyArchiveDialog139 [data-story-mode="characters"].gold').waitFor({ state: 'visible' });
    }

    await desktopPage.locator('#storyArchiveDialog139 .story-roster-item139').first().waitFor({ state: 'visible' });
    await desktopPage.locator('#storyArchiveDialog139 .story-wv-overview-btn139').waitFor({ state: 'visible' });
    await desktopPage.locator('#storyArchiveDialog139 .story-content-col139').waitFor({ state: 'visible' });
    await desktopPage.locator('#storyArchiveDialog139 .story-content-col139 .story-chara-title139').waitFor({ state: 'visible' });
    await settleFrames(desktopPage);

    const storyLayout = await desktopPage.evaluate(() => {
      const dlg = document.querySelector('#storyArchiveDialog139');
      const pickRect = el => {
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
      };
      const rosterRect = pickRect(dlg?.querySelector('.story-roster-rail139'));
      const contentRect = pickRect(dlg?.querySelector('.story-content-col139'));
      const overviewRect = pickRect(dlg?.querySelector('.story-wv-overview-btn139'));
      const items = [...(dlg?.querySelectorAll('.story-roster-item139') || [])]
        .filter(el => {
          const r = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden';
        })
        .slice(0, 5)
        .map((el, idx) => {
          const badge = el.querySelector('.story-ep-badge139');
          return {
            idx,
            label: (el.querySelector('b')?.textContent || el.textContent || '').trim().slice(0, 32),
            rect: pickRect(el),
            badge: badge
              ? {
                  text: (badge.textContent || '').trim(),
                  rect: pickRect(badge)
                }
              : null
          };
        });
      return { rosterRect, contentRect, overviewRect, items };
    });

    assert.ok(
      storyLayout.rosterRect && storyLayout.rosterRect.width > 0 && storyLayout.rosterRect.height > 0,
      'Expected visible .story-roster-rail139 inside #storyArchiveDialog139 at 1440px'
    );
    assert.ok(
      storyLayout.contentRect && storyLayout.contentRect.width > 0 && storyLayout.contentRect.height > 0,
      'Expected visible .story-content-col139 inside #storyArchiveDialog139 at 1440px'
    );
    assert.ok(
      storyLayout.overviewRect && storyLayout.overviewRect.width > 0 && storyLayout.overviewRect.height > 0,
      'Expected visible .story-wv-overview-btn139 inside #storyArchiveDialog139 at 1440px'
    );

    assert.ok(
      storyLayout.rosterRect.right <= storyLayout.contentRect.left + 1,
      `Left roster rail overlaps right content column in #storyArchiveDialog139 at 1440px: rosterRight=${storyLayout.rosterRect.right.toFixed(1)} > contentLeft=${storyLayout.contentRect.left.toFixed(1)}`
    );
    assert.ok(
      storyLayout.overviewRect.right <= storyLayout.rosterRect.right + 1,
      `Worldview overview button overflows left roster rail in #storyArchiveDialog139 at 1440px: overviewRight=${storyLayout.overviewRect.right.toFixed(1)} > rosterRight=${storyLayout.rosterRect.right.toFixed(1)}`
    );
    assert.ok(
      storyLayout.items.length >= 5,
      `Expected at least 5 visible .story-roster-item139 entries in 心连羁绊 at 1440px, got ${storyLayout.items.length}`
    );
    assert.ok(
      storyLayout.items.some(it => /11\s*话/.test(it.badge?.text || '')),
      `Expected visible 11 话 episode badges in 心连羁绊 roster at 1440px, got ${JSON.stringify(storyLayout.items.map(i => i.badge?.text))}`
    );

    for (const item of storyLayout.items) {
      assert.ok(
        item.rect.height >= 48,
        `Roster item[${item.idx}] (${item.label}) collapsed vertically at 1440px: height=${item.rect.height.toFixed(1)}px`
      );
      assert.ok(
        item.rect.right <= storyLayout.rosterRect.right + 1,
        `Roster item[${item.idx}] (${item.label}) overflows .story-roster-rail139 at 1440px: itemRight=${item.rect.right.toFixed(1)} > rosterRight=${storyLayout.rosterRect.right.toFixed(1)}`
      );
      assert.ok(
        item.badge && item.badge.rect && item.badge.rect.width > 0 && item.badge.rect.height > 0,
        `Expected visible .story-ep-badge139 on roster item[${item.idx}] (${item.label}) at 1440px`
      );
      assert.ok(
        item.badge.rect.right <= storyLayout.rosterRect.right + 1,
        `Episode badge (${item.badge.text}) on roster item[${item.idx}] (${item.label}) clipped past .story-roster-rail139 at 1440px: badgeRight=${item.badge.rect.right.toFixed(1)} > rosterRight=${storyLayout.rosterRect.right.toFixed(1)}`
      );
    }

    await desktopPage.locator('#storyArchiveDialog139 .dialoghead button').click();
    await desktopPage.waitForFunction(() => !document.querySelector('#storyArchiveDialog139')?.open);
    // v264 menu hierarchy: the archive was opened from the toolbox, so closing it returns to the toolbox.
    if (await desktopPage.locator('#toolboxDialog[open]').count()) {
      await desktopPage.locator('#toolboxDialog[open] .dialoghead button').click();
      await desktopPage.waitForFunction(() => !document.querySelector('#toolboxDialog')?.open);
    }

    // -----------------------------------------------------------------------
    // 4B. Figures 2 & 3: Collection Progress (#versionPage) 4-Subtab Coordinate
    //     Lock + Trophy Sort Button Alignment (No 1000px Far-Right Drift)
    // -----------------------------------------------------------------------
    await desktopPage.locator('nav [data-tab="versions"]').click();
    await desktopPage.locator('#versionPage .version-subtabs120').waitFor({ state: 'visible' });

    const VERSION_SUBTABS = [
      { key: 'trophies', label: '版本称号', readySelector: '#trophyProgress .trophy-card' },
      { key: 'courses', label: '段位进度', readySelector: '#versionCourseHost120 [data-course-toolbar]' },
      { key: 'plates', label: '底板进度', readySelector: '#versionPlateHost .plate-tier-grid' },
      { key: 'maps', label: '地图奖励', readySelector: '#versionMapHost125 [data-map-toolbar]' },
      { key: 'characters', label: '我的角色', readySelector: '#versionCharacterHost137 .net-chara-console137' }
    ];

    const subtabCoords = [];
    for (const sub of VERSION_SUBTABS) {
      await desktopPage.locator(`#versionPage [data-ver-subtab="${sub.key}"]`).click();
      await desktopPage
        .locator(`#versionPage [data-ver-subtab="${sub.key}"][aria-selected="true"]`)
        .waitFor({ state: 'visible' });
      await desktopPage.locator(sub.readySelector).first().waitFor({ state: 'visible' });
      await desktopPage.evaluate(() => window.scrollTo(0, 0));
      await settleFrames(desktopPage);

      const rect = await desktopPage.evaluate(() => {
        const el = document.querySelector('#versionPage .version-subtabs120');
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
      });
      assert.ok(
        rect && rect.width > 0 && rect.height > 0,
        `Missing #versionPage .version-subtabs120 rect on subtab "${sub.key}" (${sub.label}) at 1440px`
      );
      subtabCoords.push({ ...sub, ...rect });
    }

    const subtabLefts = subtabCoords.map(c => c.left);
    const subtabTops = subtabCoords.map(c => c.top);
    const maxSubtabLeftDelta = Math.max(...subtabLefts) - Math.min(...subtabLefts);
    const maxSubtabTopDelta = Math.max(...subtabTops) - Math.min(...subtabTops);

    assert.ok(
      maxSubtabLeftDelta <= 2,
      `Expected #versionPage .version-subtabs120 left drift <= 2px across 4 subtabs at 1440px, got ${maxSubtabLeftDelta.toFixed(2)}px (${subtabCoords.map(c => `${c.key}=${c.left.toFixed(1)}`).join(', ')})`
    );
    assert.ok(
      maxSubtabTopDelta <= 2,
      `Expected #versionPage .version-subtabs120 top drift <= 2px across 4 subtabs at 1440px, got ${maxSubtabTopDelta.toFixed(2)}px (${subtabCoords.map(c => `${c.key}=${c.top.toFixed(1)}`).join(', ')})`
    );

    // Switch back to 「版本称号」 subtab and verify #trophyDifficulty & #trophySortDirection sit tightly together
    await desktopPage.locator('#versionPage [data-ver-subtab="trophies"]').click();
    await desktopPage.locator('#trophyDifficulty').waitFor({ state: 'visible' });
    await desktopPage.locator('#trophySortDirection').waitFor({ state: 'visible' });
    await settleFrames(desktopPage);

    const trophySortLayout = await desktopPage.evaluate(() => {
      const sel = document.querySelector('#trophyDifficulty');
      const btn = document.querySelector('#trophySortDirection');
      if (!sel || !btn) return null;
      const sr = sel.getBoundingClientRect();
      const br = btn.getBoundingClientRect();
      return {
        selectRect: { left: sr.left, right: sr.right, top: sr.top, bottom: sr.bottom, width: sr.width, height: sr.height },
        sortRect: { left: br.left, right: br.right, top: br.top, bottom: br.bottom, width: br.width, height: br.height }
      };
    });

    assert.ok(trophySortLayout, 'Expected visible #trophyDifficulty and #trophySortDirection rects at 1440px');
    const trophySortGap = trophySortLayout.sortRect.left - trophySortLayout.selectRect.right;
    const trophySortTopDiff = Math.abs(trophySortLayout.sortRect.top - trophySortLayout.selectRect.top);
    assert.ok(
      trophySortGap >= -2 && trophySortGap <= 60,
      `Expected #trophySortDirection horizontal gap from #trophyDifficulty within [-2, 60]px at 1440px (not flung to far right), got ${trophySortGap.toFixed(2)}px (selectRight=${trophySortLayout.selectRect.right.toFixed(1)}, sortLeft=${trophySortLayout.sortRect.left.toFixed(1)})`
    );
    assert.ok(
      trophySortTopDiff <= 14,
      `Expected #trophySortDirection vertically aligned with #trophyDifficulty (|top diff| <= 14px) at 1440px, got ${trophySortTopDiff.toFixed(2)}px (selectTop=${trophySortLayout.selectRect.top.toFixed(1)}, sortTop=${trophySortLayout.sortRect.top.toFixed(1)})`
    );

    // -----------------------------------------------------------------------
    // 4C. Desktop #toolboxDialog 3-Column Sculpted Card Grid & Zero Overflow
    // -----------------------------------------------------------------------
    await desktopPage.locator('nav [data-tab="profile"]').click();
    await desktopPage.locator('#openToolboxBtn').waitFor({ state: 'visible' });
    await desktopPage.locator('#openToolboxBtn').click();
    await desktopPage.locator('#toolboxDialog[open] .toolbox-grid').waitFor({ state: 'visible' });
    await settleFrames(desktopPage);

    const desktopToolbox = await desktopPage.evaluate(() => {
      const dlg = document.querySelector('#toolboxDialog');
      const grid = dlg?.querySelector('.toolbox-grid');
      const gridCs = grid ? getComputedStyle(grid) : null;
      const cols = gridCs ? gridCs.gridTemplateColumns.trim().split(/\s+/).filter(Boolean).length : 0;
      const items = [...(grid?.querySelectorAll('.toolbox-item') || [])].map(el => {
        const cs = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return {
          id: el.dataset.toolboxId || '',
          width: r.width,
          height: r.height,
          borderTopWidth: parseFloat(cs.borderTopWidth) || 0,
          borderTopStyle: cs.borderTopStyle,
          borderTopColor: cs.borderTopColor,
          boxShadow: cs.boxShadow
        };
      });
      return {
        open: Boolean(dlg?.open),
        scrollWidth: dlg ? dlg.scrollWidth : 0,
        clientWidth: dlg ? dlg.clientWidth : 0,
        gridDisplay: gridCs ? gridCs.display : '',
        gridTemplateColumns: gridCs ? gridCs.gridTemplateColumns : '',
        cols,
        items
      };
    });

    assert.equal(desktopToolbox.open, true, 'Expected #toolboxDialog open at 1440px');
    assert.ok(
      desktopToolbox.gridDisplay.includes('grid'),
      `Expected #toolboxDialog .toolbox-grid display:grid at 1440px, got ${desktopToolbox.gridDisplay}`
    );
    assert.equal(
      desktopToolbox.cols,
      3,
      `Expected 3 columns in #toolboxDialog .toolbox-grid at 1440px, got ${desktopToolbox.cols} (${desktopToolbox.gridTemplateColumns})`
    );
    assert.ok(
      desktopToolbox.scrollWidth <= desktopToolbox.clientWidth + 1,
      `Horizontal overflow inside #toolboxDialog at 1440px: scrollWidth=${desktopToolbox.scrollWidth} > clientWidth=${desktopToolbox.clientWidth}`
    );
    assert.ok(
      desktopToolbox.items.length >= 6,
      `Expected at least 6 .toolbox-item cards inside #toolboxDialog at 1440px, got ${desktopToolbox.items.length}`
    );

    for (const card of desktopToolbox.items) {
      assert.ok(
        card.width > 0 && card.height > 0,
        `Expected non-zero dimensions for .toolbox-item[${card.id}] at 1440px, got ${card.width.toFixed(1)}×${card.height.toFixed(1)}`
      );
      const borderRgba = parseRgba(card.borderTopColor);
      assert.ok(
        card.borderTopWidth >= 0.9 && card.borderTopStyle !== 'none' && borderRgba && borderRgba[3] > 0.05,
        `Expected crisp visible border on .toolbox-item[${card.id}] at 1440px, got ${card.borderTopWidth}px ${card.borderTopStyle} ${card.borderTopColor}`
      );
      assert.ok(
        card.boxShadow && card.boxShadow !== 'none',
        `Expected sculpted 3D box-shadow on .toolbox-item[${card.id}] at 1440px, got ${card.boxShadow}`
      );
    }

    await desktopPage.locator('#toolboxDialog .dialoghead button').click();
    await desktopPage.waitForFunction(() => !document.querySelector('#toolboxDialog')?.open);

    await desktopCtx.close();
  }

  assert.equal(pageErrors.length, 0, `Unexpected pageerrors: ${pageErrors.join('; ')}`);
  console.log('PASS tests/v142-grand-visual-hierarchy-browser.mjs');
} finally {
  await browser.close();
  await server.close();
}
