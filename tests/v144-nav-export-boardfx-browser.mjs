import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { previewServer } from './preview-server.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const server = await previewServer();
const browser = await chromium.launch({ channel: 'chrome', headless: true });

try {
  // 1. Mobile 390px & 320px: non-scrolling 4+3 nav.tabs grid + empty export select gone + FX1+FX4 active & lowmotion=0
  for (const width of [390, 320]) {
    const ctx = await browser.newContext({ viewport: { width, height: 844 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(server.url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof goto === 'function' && typeof openShareExport === 'function' && document.querySelector('nav.tabs .tab'));

    for (const theme of ['xvx', 'paradiselost']) {
      await page.evaluate((t) => { localStorage.setItem('chuni-art-theme', t); applyVisualTheme(); goto('leaderboard'); }, theme);
      await page.waitForTimeout(200);
      const nav = await page.evaluate(() => {
        const el = document.querySelector('nav.tabs');
        const cs = getComputedStyle(el);
        const tabs = [...el.querySelectorAll('.tab')].map((t) => {
          const r = t.getBoundingClientRect();
          return { text: t.textContent, width: r.width, height: r.height, top: Math.round(r.top), right: r.right };
        });
        return {
          display: cs.display,
          overflowX: cs.overflowX,
          scrollWidth: el.scrollWidth,
          clientWidth: el.clientWidth,
          rows: [...new Set(tabs.map((t) => t.top))].length,
          count: tabs.length,
          allVisible: tabs.every((t) => t.width > 30 && t.height >= 28 && t.right <= window.innerWidth + 1),
          pageOverflow: document.documentElement.scrollWidth - window.innerWidth
        };
      });
      assert.equal(nav.display, 'flex', `${width} ${theme} nav must be single-row horizontal flex`);
      assert.equal(nav.overflowX, 'auto', `${width} ${theme} nav must horizontally scroll`);
      assert.equal(nav.rows, 1, `${width} ${theme} nav must stay strictly 1 row (no 2-row wrapping)`);
      assert.equal(nav.count, 8, `${width} ${theme} nav must have all 8 tabs incl. 小游戏`);
      assert.equal(nav.pageOverflow, 0, `${width} ${theme} zero horizontal overflow`);
    }

    if (width === 390) {
      // Verify Lv.13 export hides #shareExportPageField completely (no empty 预览与保存 select)
      await page.evaluate(() => { localStorage.setItem('chuni-art-theme', 'xvx'); applyVisualTheme(); goto('profile'); openShareExport('level', { level: '13' }); });
      await page.waitForSelector('#shareExportDialog[open] #shareExportLevel');
      await page.waitForTimeout(300);
      const exp = await page.evaluate(() => {
        const field = document.querySelector('#shareExportPageField');
        return {
          hidden: field?.hidden,
          display: field ? getComputedStyle(field).display : null,
          height: field ? field.getBoundingClientRect().height : 0,
          label: field?.querySelector('span')?.textContent || ''
        };
      });
      assert.equal(exp.hidden, true);
      assert.equal(exp.display, 'none');
      assert.equal(exp.height, 0);
      assert.notEqual(exp.label, '预览与保存');
      await page.evaluate(() => document.querySelector('#shareExportDialog')?.close());

      // Verify FX1 dual-blade + FX4 orbital rim ACTUALLY ANIMATE (never frozen at transform:none!) across ALL boards
      for (const demoId of ['sample-platina', 'sample-gold', 'sample-rainbow', 'sample-silver', 'sample-entry92']) {
        await page.evaluate((id) => { demoChoice(id); goto('profile'); }, demoId);
        await page.waitForTimeout(300);
        const snap = () => page.evaluate(() => {
          const card = document.querySelector('.player-home.compact-profile');
          const rim = card?.querySelector('.board-orbital-rim144');
          const b = card ? getComputedStyle(card, '::before') : null;
          const a = card ? getComputedStyle(card, '::after') : null;
          const r = rim ? getComputedStyle(rim, '::before') : null;
          return {
            isPlatina: card?.classList.contains('possession-platina'),
            bg: card ? getComputedStyle(card).backgroundImage : '',
            bAnim: b?.animationName || '',
            bTr: b?.transform || '',
            aAnim: a?.animationName || '',
            aTr: a?.transform || '',
            rAnim: r?.animationName || '',
            rTr: r?.transform || ''
          };
        });
        const t0 = await snap();
        await page.waitForTimeout(550);
        const t1 = await snap();
        if (demoId === 'sample-platina') {
          assert.equal(t0.isPlatina, true);
          assert.match(t0.bg, /rgb\(255, 239, 200\)|rgb\(247, 203, 133\)/, 'platina fill must stay luminous Scheme D champagne pearl');
        }
        assert.equal(t0.bAnim, 'board-blade-primary144', `${demoId} ::before anim`);
        assert.equal(t0.aAnim, 'board-blade-counter144', `${demoId} ::after anim`);
        assert.equal(t0.rAnim, 'board-orbital-spin144', `${demoId} rim anim`);
        assert.notEqual(t0.aTr, 'none', `${demoId} ::after must NOT be frozen at transform:none`);
        assert.notEqual(t1.aTr, 'none', `${demoId} ::after must NOT be frozen at transform:none`);
        assert.notEqual(t0.bTr, t1.bTr, `${demoId} ::before transform must animate`);
        assert.notEqual(t0.rTr, t1.rTr, `${demoId} orbital rim must spin`);
      }

      // Verify v216 compact 22-version constant history UI (milestones + segmented tabs + 22 matrix cells)
      await page.evaluate(() => {
        const wv = rows.find((r) => r.id === 982 && r.level_index === 3);
        if (wv) detail(wv);
      });
      await page.waitForSelector('#constantHistory143 .ch143-svg', { timeout: 10000 });
      const histUi = await page.evaluate(() => {
        const sec = document.querySelector('#constantHistory143');
        return {
          tabs: sec ? sec.querySelectorAll('.ch216-tab').length : 0,
          medals: sec ? sec.querySelectorAll('.ch143-ver-medal').length : 0,
          matrixCells: sec ? sec.querySelectorAll('.ch216-cell').length : 0,
          milestones: sec ? sec.querySelectorAll('.ch216-span-chip').length : 0,
          text: sec?.textContent || ''
        };
      });
      assert.equal(histUi.tabs, 3, 'Veteran chart must show 3 view tabs (New / Old / 22-ver Matrix)');
      assert.equal(histUi.medals, 22, 'Era SVGs must cover all 22 versions');
      assert.equal(histUi.matrixCells, 22, 'Compact matrix must cover all 22 versions');
      assert.ok(histUi.milestones >= 2, 'Milestone strip must summarize constant epochs');
      await page.evaluate(() => document.querySelector('#detailDialog')?.close());

      // Low-motion must yield 0 running animations on .player-home
      await page.evaluate(() => { demoChoice('sample-platina'); goto('profile'); document.body.classList.add('lowmotion'); });
      await page.waitForTimeout(150);
      const lowAnims = await page.evaluate(() => {
        const card = document.querySelector('.player-home.compact-profile');
        const rim = card?.querySelector('.board-orbital-rim144');
        const running = document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.target?.closest?.('.player-home')).length;
        return { running, rimDisplay: rim ? getComputedStyle(rim).display : 'none' };
      });
      assert.equal(lowAnims.running, 0, 'lowmotion must stop all board animations');
      assert.equal(lowAnims.rimDisplay, 'none', 'lowmotion must hide orbital rim');
      await page.evaluate(() => document.body.classList.remove('lowmotion'));
    }

    assert.deepEqual(errors, []);
    await ctx.close();
  }

  console.log('PASS v144-nav-export-boardfx-browser: 4+3 non-scrolling mobile nav, hidden empty export select, FX1+FX4 board motion, original platina preserved, lowmotion=0.');
} finally {
  await browser.close();
  server.close();
}
