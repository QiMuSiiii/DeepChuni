// Browser regression tests for U-6 (short landscape + scrollable mobile tab hint),
// U-8 (WCAG AA contrast & >=11px stat captions), and U-9 (dark-theme onboarding & player-home).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';

const server = await previewServer();
const browser = await chromium.launch({
  channel: process.env.CHROMIUM_CHANNEL || (process.platform === 'win32' ? 'chrome' : undefined),
  headless: true
});

function parseRgb(str) {
  const m = String(str || '').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}
function relLum([r, g, b]) {
  const f = v => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.7152 * 0 + 0.0722 * f(b);
}
function contrast(c1, c2) {
  const l1 = relLum(c1), l2 = relLum(c2);
  return Number(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2));
}

// --ds-accent is for fills, borders and progress; as small text it is below 4.5:1 in the light
// themes, so text must use --ds-accent-text. Only the tab-bar overflow arrow keeps the fill colour.
{
  const dir = new URL('../src/', import.meta.url);
  const misuse = [];
  for (const file of fs.readdirSync(dir).filter(f => f.endsWith('.css') && !f.startsWith('admin'))) {
    const css = fs.readFileSync(new URL(file, dir), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of css.matchAll(/([^{};]*)\{([^{}]*)\}/g)) {
      if (/(?:^|[;\s])color\s*:\s*var\(--(?:ds|art|fp|dt|cu)-accent\s*[,)]/.test(m[2]) && !/tabs-shell\[data-overflow/.test(m[1])) misuse.push(`${file}: ${m[1].trim().slice(0, 90)}`);
    }
  }
  assert.deepEqual(misuse, [], 'Small text must use --ds-accent-text, not the fill colour --ds-accent');
}

try {
  const ctx = await browser.newContext({ viewport: { width: 812, height: 375 } });
  const page = await ctx.newPage();
  const pageErrors = [];
  page.on('pageerror', e => pageErrors.push(e.message));

  await page.goto(server.url);
  await page.waitForFunction(() => typeof current !== 'undefined' && current && queryCatalog && !queryBusy, { timeout: 15000 });

  // U-6a: 812x375 phone landscape surfaces player card above the fold with zero horizontal overflow
  const land = await page.evaluate(() => {
    const ph = document.querySelector('.player-home');
    const sb = document.getElementById('sidebar');
    return {
      playerHomeTop: ph ? Math.round(ph.getBoundingClientRect().top) : 9999,
      sidebarDisp: sb ? getComputedStyle(sb).display : null,
      overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
    };
  });
  assert.equal(land.sidebarDisp, 'none', 'Sidebar must collapse on short landscape (812x375)');
  assert.ok(land.playerHomeTop < 310, `Player card must be visible above the fold at 812x375 (got top=${land.playerHomeTop}px)`);
  assert.equal(land.overflowX, false, 'No horizontal overflow at 812x375');

  // Verify zero horizontal overflow across all 6 standard viewports
  for (const [width, height] of [[320, 568], [375, 812], [812, 375], [768, 1024], [1024, 768], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    const over = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    assert.equal(over, false, `Horizontal overflow at ${width}x${height}`);
  }

  // U-6b: 375x812 scrollable tab bar shows fade hint until scrolled to end
  await page.setViewportSize({ width: 375, height: 812 });
  await page.waitForFunction(() => document.querySelector('nav.tabs')?.classList.contains('is-scrollable'), { timeout: 5000 });
  const navStart = await page.evaluate(() => {
    const nav = document.querySelector('nav.tabs');
    return {
      isScrollable: nav.classList.contains('is-scrollable'),
      atEnd: nav.classList.contains('at-end'),
      mask: getComputedStyle(nav).maskImage || getComputedStyle(nav).webkitMaskImage
    };
  });
  assert.equal(navStart.isScrollable, true);
  assert.equal(navStart.atEnd, false);
  assert.match(navStart.mask, /linear-gradient/);
  await page.evaluate(() => {
    const nav = document.querySelector('nav.tabs');
    nav.scrollLeft = nav.scrollWidth;
    nav.dispatchEvent(new Event('scroll'));
  });
  const navEnd = await page.evaluate(() => {
    const nav = document.querySelector('nav.tabs');
    return {
      atEnd: nav.classList.contains('at-end'),
      mask: getComputedStyle(nav).maskImage || getComputedStyle(nav).webkitMaskImage
    };
  });
  assert.equal(navEnd.atEnd, true);
  assert.equal(navEnd.mask, 'none');

  // U-9: Dark themes (paradiselost, star, origin) render dark onboarding card & dark rainbow player-home
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const theme of ['paradiselost', 'star', 'origin']) {
    await page.evaluate(async t => {
      window.DeepChuniCleanUI174.setStyle('classic');
      document.body.dataset.artTheme = t;
      await ensureThemeCss198(t);
    }, theme);
    await page.waitForTimeout(100);
    const darkInfo = await page.evaluate(() => {
      const ph = document.querySelector('.player-home');
      const cp = document.querySelector('.player-home .compact-player');
      const h2 = document.querySelector('.player-home .compact-name h2');
      const ob = document.getElementById('onboardingCard197');
      const isColoredBoard = Boolean(ph && /\bpossession-(?:silver|gold|platina|rainbow|kiwami)\b/.test(ph.className));
      return {
        isColoredBoard,
        phBgImg: ph ? getComputedStyle(ph).backgroundImage : '',
        phInk: ph ? getComputedStyle(ph).color : '',
        cpBg: cp ? getComputedStyle(cp).backgroundColor : '',
        cpBgImg: cp ? getComputedStyle(cp).backgroundImage : '',
        h2Color: h2 ? getComputedStyle(h2).color : '',
        obBgImg: ob ? getComputedStyle(ob).backgroundImage : '',
        obInk: ob ? getComputedStyle(ob).color : ''
      };
    });
    const h2Rgb = parseRgb(darkInfo.h2Color);
    if (darkInfo.isColoredBoard) {
      // v346: colored boards (silver/gold/platina/rainbow) unify across dark & light modes with bright card surfaces + high-contrast dark ink
      assert.ok(h2Rgb && relLum(h2Rgb) < 0.25, `${theme} colored board .compact-name h2 ink must be high-contrast dark on bright board, got ${darkInfo.h2Color}`);
    } else {
      assert.ok(!darkInfo.phBgImg.includes('rgb(255, 222, 249)'), `${theme} unboarded .player-home must not use light pastel rainbow: ${darkInfo.phBgImg}`);
      assert.equal(darkInfo.cpBgImg, 'none', `${theme} .compact-player must not paint a light gradient overlay: ${darkInfo.cpBgImg}`);
      const cpAlphaMatch = String(darkInfo.cpBg || '').match(/rgba\(\d+,\s*\d+,\s*\d+,\s*([\d.]+)\)/);
      const cpAlpha = cpAlphaMatch ? Number(cpAlphaMatch[1]) : 1;
      const cpRgb = parseRgb(darkInfo.cpBg);
      assert.ok(cpRgb && cpAlpha >= 0.45 && relLum(cpRgb) < 0.15, `${theme} .compact-player inner card must be an opaque/smoked dark surface, got ${darkInfo.cpBg}`);
      assert.ok(h2Rgb && relLum(h2Rgb) > 0.7, `${theme} .compact-name h2 ink must be high-contrast light on dark inner card, got ${darkInfo.h2Color}`);
    }
    assert.ok(darkInfo.obBgImg.includes('linear-gradient'), `${theme} #onboardingCard197 must use dark surface gradient: ${darkInfo.obBgImg}`);
    const obInkRgb = parseRgb(darkInfo.obInk);
    assert.ok(obInkRgb && relLum(obInkRgb) > 0.7, `${theme} #onboardingCard197 ink must be light on dark surface: ${darkInfo.obInk}`);
  }

  // Stage 1 dark-theme & Clean Dark regression guards:
  // 1) Clean Dark must keep neutral Mantine blue --ds-accent (#1971c2), never paradiselost mint (#2ef2b8 / #34f5b5)
  await page.evaluate(async () => {
    window.DeepChuniCleanUI174.setStyle('clean');
    window.DeepChuniCleanUI174.setScheme('dark');
    await ensureCss198('clean', 'cleanUiCss198');
  });
  await page.waitForTimeout(100);
  const cleanDarkAccent = await page.evaluate(() => getComputedStyle(document.body).getPropertyValue('--ds-accent').trim().toLowerCase());
  assert.equal(cleanDarkAccent, '#1971c2', `Clean Dark --ds-accent must not bleed paradiselost mint-green, got ${cleanDarkAccent}`);

  // 1b) Accent-coloured small text stays readable on the accent tint in every theme. Real chips sit on
  // panels that are slightly darker than white, hence 5:1 here instead of the 4.5:1 floor.
  for (const theme of ['xvx', 'mate', 'luminous', 'sun', 'new', 'crystal', 'amazon', 'air', 'paradiselost', 'star', 'origin', 'clean-light', 'clean-dark']) {
    const swatch = await page.evaluate(async t => {
      if (t.startsWith('clean-')) {
        window.DeepChuniCleanUI174.setStyle('clean');
        window.DeepChuniCleanUI174.setScheme(t.slice(6));
      } else {
        window.DeepChuniCleanUI174.setStyle('classic');
        document.body.dataset.artTheme = t;
        await ensureThemeCss198(t);
      }
      const el = document.createElement('i');
      el.style.cssText = 'transition:none;color:var(--ds-accent-text);background-color:var(--ds-accent-soft)';
      document.body.append(el);
      const { color, backgroundColor } = getComputedStyle(el);
      el.remove();
      return { color, tint: backgroundColor.match(/[\d.]+/g).map(Number) };
    }, theme);
    const base = /^(?:paradiselost|star|origin|clean-dark)$/.test(theme) ? [37, 38, 43] : [255, 255, 255];
    const alpha = swatch.tint[3] ?? 1;
    const bg = base.map((v, i) => swatch.tint[i] * alpha + v * (1 - alpha));
    const ratio = contrast(parseRgb(swatch.color), bg);
    assert.ok(ratio >= 5, `${theme} --ds-accent-text on --ds-accent-soft must be >= 5:1, got ${ratio} (${swatch.color})`);
  }

  // 2) Empty #modeLabel must collapse (display: none) in classic theme so logged-in header has no blank pill
  await page.evaluate(() => {
    window.DeepChuniCleanUI174.setStyle('classic');
    document.body.dataset.artTheme = 'xvx';
    const ml = document.getElementById('modeLabel');
    if (ml) { ml.dataset.prevText = ml.textContent; ml.textContent = ''; }
  });
  const emptyModeDisp = await page.evaluate(() => {
    const ml = document.getElementById('modeLabel');
    const disp = ml ? getComputedStyle(ml).display : 'none';
    if (ml && ml.dataset.prevText !== undefined) { ml.textContent = ml.dataset.prevText; delete ml.dataset.prevText; }
    return disp;
  });
  assert.equal(emptyModeDisp, 'none', 'Empty #modeLabel must not render a visible blank pill');

  // U-8: Clean Light muted tokens & XVX community stats captions / MASTER badge meet WCAG AA >= 4.5:1
  await page.evaluate(async () => {
    window.DeepChuniCleanUI174.setStyle('clean');
    window.DeepChuniCleanUI174.setScheme('light');
    await ensureCss198('clean', 'cleanUiCss198');
  });
  await page.waitForTimeout(100);
  const cleanMuted = await page.evaluate(() => getComputedStyle(document.body).getPropertyValue('--cu-ink-3').trim());
  assert.equal(cleanMuted.toLowerCase(), '#5c6670', 'Clean light muted ink must be darkened to #5c6670 (>=5.7:1)');

  await page.evaluate(() => {
    window.DeepChuniCleanUI174.setStyle('classic');
    document.body.dataset.artTheme = 'xvx';
    document.querySelector('.tab[data-tab="community"]').click();
  });
  await page.waitForSelector('#externalTableWrap tbody tr', { timeout: 15000 });
  const commContrast = await page.evaluate(() => {
    const sm = document.querySelector('#externalTableWrap .sample-grade-rate small');
    const d3 = document.querySelector('#externalTableWrap .stat-diff-3');
    return {
      smSize: sm ? parseFloat(getComputedStyle(sm).fontSize) : 0,
      smColor: sm ? getComputedStyle(sm).color : '',
      d3Color: d3 ? getComputedStyle(d3).color : '',
      d3Bg: d3 ? getComputedStyle(d3).backgroundColor : ''
    };
  });
  assert.ok(commContrast.smSize >= 11, `Stat caption must be >= 11px, got ${commContrast.smSize}`);
  const d3Ratio = contrast(parseRgb(commContrast.d3Color), parseRgb(commContrast.d3Bg));
  assert.ok(d3Ratio >= 4.5, `.stat-diff-3 contrast must be >= 4.5:1, got ${d3Ratio} (${commContrast.d3Color} on ${commContrast.d3Bg})`);
  const smRatio = contrast(parseRgb(commContrast.smColor), [255, 255, 255]);
  assert.ok(smRatio >= 4.5, `Stat caption contrast on light surface must be >= 4.5:1, got ${smRatio} (${commContrast.smColor})`);

  // U-7 checks: 20/page option on stats, Category OP zero-cell collapsing, responsive contain-intrinsic-size, quiet demo #editProfile
  const u7Stats = await page.evaluate(() => ({
    hasExt20: Boolean(document.querySelector('#externalPageSize108 option[value="20"]')),
    hasDemoQuiet: Boolean(document.querySelector('#editProfile.demo-quiet-action'))
  }));
  assert.equal(u7Stats.hasExt20, true, 'External stats page size must offer 20/page option');

  await page.evaluate(() => document.querySelector('.tab[data-tab="profile"]').click());
  await page.waitForSelector('#editProfile');
  assert.equal(await page.evaluate(() => document.getElementById('editProfile')?.classList.contains('demo-quiet-action')), true, 'Demo #editProfile must be de-emphasized with .demo-quiet-action');

  await page.evaluate(() => document.querySelector('.tab[data-tab="op"]').click());
  await page.waitForSelector('.composite-folder .rail-legend');
  const opZeroCheck = await page.evaluate(() => {
    const zSpans = [...document.querySelectorAll('.composite-folder .rail-legend > span[data-zero="1"]')];
    return { count: zSpans.length, allMuted: zSpans.every(el => parseFloat(getComputedStyle(el).opacity) <= 0.5) };
  });
  assert.ok(opZeroCheck.count > 0 && opZeroCheck.allMuted, 'Category OP zero-count legend cells must be visually muted: ' + JSON.stringify(opZeroCheck));

  await page.evaluate(() => document.querySelector('.tab[data-tab="records"]').click());
  await page.waitForSelector('#cards .scorecard:nth-child(13)');
  const deskCis = await page.evaluate(() => getComputedStyle(document.querySelector('#cards .scorecard:nth-child(13)')).containIntrinsicBlockSize);
  assert.equal(deskCis, 'auto 168px', 'Desktop scorecard intrinsic size must be auto 168px');
  await page.setViewportSize({ width: 375, height: 812 });
  await page.waitForTimeout(60);
  const mobCis = await page.evaluate(() => getComputedStyle(document.querySelector('#cards .scorecard:nth-child(13)')).containIntrinsicBlockSize);
  assert.equal(mobCis, 'auto 130px', 'Mobile scorecard intrinsic size must be auto 130px');

  assert.deepEqual(pageErrors, [], 'Zero page errors: ' + pageErrors.join('; '));
  console.log('PASS ui-responsive-contrast-browser:', { land, d3Ratio, smRatio, cleanMuted, opZeroCheck, deskCis, mobCis });
} finally {
  await browser.close();
  await server.close();
}
