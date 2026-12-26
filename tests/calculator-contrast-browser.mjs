import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';

const server = await previewServer();
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const outDir = '.work/validation/calculator-overhaul';
await fs.mkdir(outDir, { recursive: true });
const headers = { Origin: server.url };

try {
  // Register a logged-in Direct-sync user so #quickBindTopBtn226 ("绑定数据源") is shown in .workspace-heading
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const reg = await ctx.request.post(server.url + '/api/auth/register', {
    headers,
    data: { username: 'calc_dark_tester', password: 'calc-dark-password-123' }
  });
  assert.equal(reg.status(), 201);
  const { user } = await reg.json();
  const now = Date.now();
  const player = {
    name: 'AOI_TEST',
    friend_code: '1007788990011',
    rating: 17.15,
    rating_possession: 'gold',
    character: { id: 101, name: 'Test Chara', level: 24 },
    net: { board: 'gold', boardSource: 'profile', op: 116256.81, opPct: 97.99, lastPlay: '2026/12/12 02:00' }
  };
  await server.DB.prepare(
    "INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,summary_meta,synced_at) VALUES(?,?,'direct','direct-cloud226',?,'{}',?,?,?,?)"
  ).bind(
    'src-calc-dark',
    user.id,
    player.friend_code,
    JSON.stringify({ player, scores: [{ id: 3, level_index: 3, score: 1008500, full_combo: 'alljustice' }], partial: false, meta: { provider: 'DeepChuni 直连' } }),
    JSON.stringify({ board: 'gold', avatar: 'avatar-blue-whale-reference' }),
    JSON.stringify({ player, cnOp: 90, cnOpMax: 118726, cnOpMaxBase: 118726, cnOpPct: 0.08, cnRating: 17.15, synced: { board: 'gold', op: 116256.81, opPct: 97.99 } }),
    now
  ).run();
  await server.DB.prepare('UPDATE users SET active_source_id=? WHERE id=?').bind('src-calc-dark', user.id).run();

  const page = await ctx.newPage();
  const pageErrors = [];
  page.on('pageerror', err => pageErrors.push(err.message));

  await page.goto(server.url);
  await page.waitForFunction(() => typeof current !== 'undefined' && current?.sourceId === 'src-calc-dark' && !queryBusy);

  // Helper to measure real WCAG contrast ratio of foreground text against effective background
  const auditThemeContrast = async (label) => {
    return page.evaluate((themeLabel) => {
      const parseRgba = (str) => {
        const m = String(str || '').match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,/\s]+([\d.]+))?\s*\)/i);
        if (!m) return null;
        return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] === undefined ? 1 : Number(m[4])];
      };
      const blend = (fg, bg) => {
        const a = fg[3];
        if (a >= 0.999) return [fg[0], fg[1], fg[2], 1];
        return [
          fg[0] * a + bg[0] * (1 - a),
          fg[1] * a + bg[1] * (1 - a),
          fg[2] * a + bg[2] * (1 - a),
          1
        ];
      };
      const effectiveBg = (el) => {
        const chain = [];
        let cur = el;
        while (cur && cur.nodeType === 1) {
          const cs = getComputedStyle(cur);
          const bg = parseRgba(cs.backgroundColor);
          if (bg && bg[3] > 0.01) chain.push(bg);
          else if (cs.backgroundImage && cs.backgroundImage !== 'none') {
            // Sample first rgba/rgb stop inside linear-gradient
            const gm = cs.backgroundImage.match(/rgba?\([^)]+\)/);
            const gbg = gm ? parseRgba(gm[0]) : null;
            if (gbg && gbg[3] > 0.01) chain.push(gbg);
          }
          cur = cur.parentElement;
        }
        const isDarkDoc =
          ['paradiselost', 'star', 'origin'].includes(document.body.dataset.artTheme || '') ||
          document.documentElement.dataset.cleanScheme === 'dark';
        let base = isDarkDoc ? [14, 20, 32, 1] : [244, 247, 252, 1];
        for (let i = chain.length - 1; i >= 0; i--) base = blend(chain[i], base);
        return base;
      };
      const lum = ([r, g, b]) => {
        const f = (v) => {
          const s = v / 255;
          return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
        };
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
      };
      const ratio = (c1, c2) => {
        const l1 = lum(c1), l2 = lum(c2);
        return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      };
      const checkEl = (sel) => {
        const el = document.querySelector(sel);
        if (!el) return { sel, missing: true };
        const cs = getComputedStyle(el);
        const fg = blend(parseRgba(cs.color) || [0, 0, 0, 1], effectiveBg(el));
        const bg = effectiveBg(el);
        return {
          sel,
          text: el.textContent.trim().slice(0, 32),
          contrast: Number(ratio(fg, bg).toFixed(2)),
          fg: cs.color,
          bg: `rgb(${Math.round(bg[0])},${Math.round(bg[1])},${Math.round(bg[2])})`
        };
      };
      const targets = [
        '#quickBindTopBtn226',
        '#calculatorPage .calc-workbench-head h2',
        '#calculatorPage #calcScopePill',
        '#calculatorPage #toleranceToolButton',
        '#calculatorPage .calc-preset-chip',
        '#calculatorPage #calcSongSelectedInfo',
        '#opTools .fieldtitle',
        '#opTools .calcinputs label span',
        '#opTools #calcConstant',
        '#opTools #calcResult',
        '#opTools .calculator-result-detail',
        '#opTools .calc-results .fieldtitle',
        '#opTools #ratingResult strong',
        '.target-tools h3',
        '#targetNoteCount',
        '#targetNotesHelp',
        '#targetResult .calc-tol-meta',
        '#targetResult .target-tolerance91 thead th',
        '#targetResult .target-tolerance91 tbody th',
        '#targetResult .target-tolerance91 tbody td',
        '#targetResult .target-tolerance91 .is-target91 td',
        '#characterRankCalc112 .fieldtitle',
        '#characterRankCalc112 [data-rank-sync]',
        '#characterRankCalc112 .target-tolerance91 caption',
        '#characterRankCalc112 .statue-tile120 small',
        '#characterRankCalc112 .statue-tile120.is-normal b'
      ];
      return { themeLabel, results: targets.map(checkEl) };
    }, label);
  };

  // Populate all calculator sections with real interactive state!
  await page.locator('[data-tab="calculator"]').click();
  await page.waitForSelector('#calculatorPage:not([hidden])');

  // Test 1-tap score preset chips
  await page.locator('[data-calc-preset="1007500"]').click();
  assert.equal(await page.locator('#calcScore').inputValue(), '1007500');
  // One set of fields gives both results, and typing updates both.
  assert.match(await page.locator('#ratingResult').innerText(), /^16\.90/);
  await page.locator('#calcScore').fill('1009000');
  assert.match(await page.locator('#ratingResult').innerText(), /^17\.05/);
  assert.match(await page.locator('#calcResult').innerText(), /满分 [\d.]+ · 达成 [\d.]+%/);
  await page.locator('[data-calc-preset="1007500"]').click();

  // Select a real song via #calcSongSearch
  await page.locator('#calcSongSearch').fill('B.B.K.K.B.K.K.');
  await page.locator('#calcSearchResults [data-chart-key="3:3"]').waitFor();
  await page.locator('#calcSearchResults [data-chart-key="3:3"]').click();
  assert.equal(await page.locator('#targetNoteCount').inputValue(), '960');

  // Trigger character rank calculation (with penguin statue summary!)
  await page.locator('#characterRankCalc112 [name="target"]').fill('55');
  await page.locator('#characterRankCalc112 button[type="submit"]').click();
  await page.locator('#characterRankCalc112 .statue-tile120').first().waitFor();

  // Audit all dark & light themes on mobile 390x844
  // Measure the settled colours: chips fade over 120 ms after a theme switch, and a hovered chip is not its resting state.
  await page.addStyleTag({ content: '*,*::before,*::after{transition:none!important}' });
  await page.mouse.move(0, 0);
  for (const theme of ['paradiselost', 'star', 'origin', 'xvx', 'mate']) {
    await page.evaluate(async (t) => {
      localStorage.setItem('chuni-art-theme', t);
      await applyVisualTheme();
    }, theme);
    await page.waitForFunction((t) => document.body.dataset.artTheme === t, theme);
    // Wait for lazy theme stylesheet if star/origin
    if (theme === 'star' || theme === 'origin') await page.waitForTimeout(200);
    const audit = await auditThemeContrast(theme);
    for (const item of audit.results) {
      assert.ok(!item.missing, `${theme}: missing element ${item.sel}`);
      assert.ok(
        item.contrast >= 4.5,
        `${theme}: low contrast on ${item.sel} ("${item.text}"): ${item.contrast}:1 (fg=${item.fg} on bg=${item.bg})`
      );
    }
    await page.screenshot({ path: `${outDir}/mobile-${theme}-calculator.png`, fullPage: true });
  }

  // Also test Clean UI Dark mode!
  await page.evaluate(() => {
    window.DeepChuniCleanUI174.setStyle('clean');
    window.DeepChuniCleanUI174.setScheme('dark');
  });
  await page.waitForFunction(() => Boolean(document.getElementById('cleanUiCss198')?.sheet) && document.documentElement.dataset.cleanScheme === 'dark');
  await page.waitForTimeout(200);
  const cleanDarkAudit = await auditThemeContrast('clean-dark');
  for (const item of cleanDarkAudit.results) {
    assert.ok(!item.missing, `clean-dark: missing element ${item.sel}`);
    assert.ok(
      item.contrast >= 4.5,
      `clean-dark: low contrast on ${item.sel} ("${item.text}"): ${item.contrast}:1 (fg=${item.fg} on bg=${item.bg})`
    );
  }
  await page.screenshot({ path: `${outDir}/mobile-clean-dark-calculator.png`, fullPage: true });

  // Switch back to Classic PARADISE LOST and verify all 6 required viewports + desktop screenshot!
  await page.evaluate(async () => {
    window.DeepChuniCleanUI174.setStyle('classic');
    localStorage.setItem('chuni-art-theme', 'paradiselost');
    await applyVisualTheme();
  });
  await page.waitForFunction(() => !document.documentElement.dataset.uiStyle && document.body.dataset.artTheme === 'paradiselost');

  for (const [width, height] of [[320, 568], [375, 812], [812, 375], [768, 1024], [1024, 768], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    const geo = await page.evaluate(() => {
      const bindBtn = document.getElementById('quickBindTopBtn226');
      const bindRect = bindBtn?.getBoundingClientRect();
      const heading = document.querySelector('.workspace-heading');
      const sync = document.getElementById('globalSync').getBoundingClientRect();
      const edge = heading.getBoundingClientRect().right - parseFloat(getComputedStyle(heading).paddingRight);
      return {
        overflowX: document.documentElement.scrollWidth <= innerWidth + 1,
        bindVisible: Boolean(bindRect && bindRect.width > 40 && bindRect.right <= innerWidth + 1),
        aligned: Math.abs(edge - sync.right) < 1 && Math.abs(sync.left - bindRect.right - parseFloat(getComputedStyle(heading).columnGap)) < 1
      };
    });
    assert.deepEqual(geo, { overflowX: true, bindVisible: true, aligned: true }, `Calculator & topbar fit at ${width}x${height}`);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `${outDir}/desktop-paradiselost-calculator.png` });

  assert.deepEqual(pageErrors, []);
  console.log('PASS calculator-contrast-browser: WCAG >= 4.5:1 across paradiselost/star/origin/clean-dark/xvx/mate, #quickBindTopBtn226 legibility, and 6 viewports.');
} finally {
  await browser.close();
  await server.close();
}
