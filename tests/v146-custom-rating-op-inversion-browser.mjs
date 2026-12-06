import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { previewServer } from './preview-server.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const server = await previewServer();
const browser = await chromium.launch({ channel: 'chrome', headless: true });

try {
  // 1. Desktop 1440px: Custom B50 top-right Rating + Lower-diff Higher-OP quick button, checkbox, Alt+I hotkey & Custom B50 preset
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(server.url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof demoChoice === 'function' && typeof shareExportModel === 'function' && Boolean(current && queryCatalog && !queryBusy));

    // A. Verify Custom B50 top-right Rating uses the custom table's Rating (and official/profile still use homepage Rating)
    await page.evaluate(() => { demoChoice('sample-gold'); goto('records'); });
    await page.locator('[data-record-view="b50"]').click();
    await page.locator('#comboToggleBtn107').click();
    // Pick a custom filter that yields a distinctly different Rating from the official B50 (e.g. level 12 or diff=2 EXP)
    await page.locator('#comboDiff107').selectOption('2');
    await page.waitForTimeout(150);

    const ratingCheck = await page.evaluate(() => {
      const official = shareExportModel('b50', true, { catalog: queryCatalog, mode: 'official', ignoreCombo: true, independent: true });
      const combo = shareExportModel('b50', true, { catalog: queryCatalog, mode: 'official', ignoreCombo: false, independent: true });
      const mixed30 = shareExportModel('b50', true, { catalog: queryCatalog, mode: 'mixed30', ignoreCombo: true, independent: true });
      const profile = shareExportModel('profile', true, { catalog: queryCatalog, independent: true });
      return {
        officialRating: official.rating,
        officialLabel: official.profileRatingLabel,
        officialSelectedMean: official.selectedMean,
        comboRating: combo.rating,
        comboProfileRating: combo.profileRating,
        comboSelectedMean: combo.selectedMean,
        comboLabel: combo.profileRatingLabel,
        comboTier: combo.ratingTier,
        comboTierLabel: combo.ratingLabel,
        comboCount: combo.selectedCount,
        mixed30Rating: mixed30.rating,
        mixed30SelectedMean: mixed30.selectedMean,
        mixed30Label: mixed30.profileRatingLabel,
        profileRating: profile.rating,
        profileLabel: profile.profileRatingLabel
      };
    });

    assert.ok(ratingCheck.comboCount > 0, 'EXP custom table must have charts');
    assert.ok(Math.abs(ratingCheck.comboRating - ratingCheck.comboSelectedMean) < 1e-9, `Custom combo rating (${ratingCheck.comboRating}) must equal custom selectedMean (${ratingCheck.comboSelectedMean})`);
    assert.notEqual(Math.floor(ratingCheck.comboRating * 100), Math.floor(ratingCheck.officialRating * 100), 'EXP custom table rating must differ from official B50 rating');
    assert.equal(ratingCheck.comboLabel, '自定义分表 RATING');
    assert.equal(ratingCheck.comboProfileRating, ratingCheck.officialRating, 'Original profileRating preserved');
    assert.ok(Math.abs(ratingCheck.mixed30Rating - ratingCheck.mixed30SelectedMean) < 1e-9, 'Mixed B30 top-right rating must equal mixed B30 selectedMean');
    assert.equal(ratingCheck.mixed30Label, '混合分表 RATING');
    assert.equal(ratingCheck.profileRating, ratingCheck.officialRating, 'Profile card export must keep official homepage rating');
    assert.match(ratingCheck.officialLabel, /主页 RATING/);

    // Verify exported PNG canvas actually renders the custom rating in the top-right header
    const canvasHeaderTexts = await page.evaluate(async () => {
      const m = shareExportModel('b50', true, { catalog: queryCatalog, mode: 'official', ignoreCombo: false, independent: true });
      const texts = [];
      const origFill = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (t, x, y, mw) {
        texts.push(String(t));
        return origFill.call(this, t, x, y, mw);
      };
      try {
        await shareExportRender(m, 'hd', () => {});
      } finally {
        CanvasRenderingContext2D.prototype.fillText = origFill;
      }
      return { expectedText: fixed(m.rating), officialText: fixed(m.profileRating), texts };
    });
    assert.ok(canvasHeaderTexts.texts.includes(canvasHeaderTexts.expectedText), `Exported canvas must draw custom rating ${canvasHeaderTexts.expectedText}`);
    assert.ok(canvasHeaderTexts.texts.some((t) => t.includes('自定义分表 RATING')), 'Exported canvas must draw 自定义分表 RATING header');

    // Reset combo state
    await page.locator('#comboResetTop107').click();

    // B. Verify lowerDiffHigherOPIndex146 exact logic (zero false positives on BAS+MAS, detects MAS>ULT, EXP>MAS, ADV>MAS)
    const logicCheck = await page.evaluate(() => {
      const synth = [
        // Song 1001: normal (BAS played, ADV/EXP unplayed, MAS higher OP) -> MUST NOT trigger
        { id: 1001, level_index: 0, op: 20, maxOp: 25, played: true, score: 1000000, constant: 3, unmatched: false },
        { id: 1001, level_index: 1, op: 0, maxOp: 40, played: false, score: null, constant: 6, unmatched: false },
        { id: 1001, level_index: 2, op: 0, maxOp: 60, played: false, score: null, constant: 10, unmatched: false },
        { id: 1001, level_index: 3, op: 86.5, maxOp: 87.5, played: true, score: 1009500, constant: 14.5, unmatched: false },
        // Song 1002: MAS > ULT (紫超黑) -> MUST trigger (low=3, high=4)
        { id: 1002, level_index: 2, op: 60, maxOp: 65, played: true, score: 1009000, constant: 11, unmatched: false },
        { id: 1002, level_index: 3, op: 85.63, maxOp: 87, played: true, score: 1009587, constant: 14.4, unmatched: false },
        { id: 1002, level_index: 4, op: 85.255, maxOp: 90, played: true, score: 1009006, constant: 15, unmatched: false },
        // Song 1003: EXP > MAS (红超紫, MAS unplayed) -> MUST trigger (low=2, high=3)
        { id: 1003, level_index: 2, op: 65.5, maxOp: 67.5, played: true, score: 1009200, constant: 11.5, unmatched: false },
        { id: 1003, level_index: 3, op: 0, maxOp: 88, played: false, score: null, constant: 14.6, unmatched: false },
        // Song 1004: ADV > MAS (黄超紫) -> MUST trigger (low=1, high=3)
        { id: 1004, level_index: 1, op: 42.5, maxOp: 45, played: true, score: 1009000, constant: 7, unmatched: false },
        { id: 1004, level_index: 3, op: 30, maxOp: 85, played: true, score: 975000, constant: 14, unmatched: false }
      ];
      const idx = window.lowerDiffHigherOPIndex146(synth);
      return {
        size: idx.size,
        has1001: idx.has(1001),
        inv1002: idx.get(1002) ? { low: idx.get(1002).lowChart.level_index, high: idx.get(1002).highChart.level_index, short: idx.get(1002).short } : null,
        inv1003: idx.get(1003) ? { low: idx.get(1003).lowChart.level_index, high: idx.get(1003).highChart.level_index, short: idx.get(1003).short } : null,
        inv1004: idx.get(1004) ? { low: idx.get(1004).lowChart.level_index, high: idx.get(1004).highChart.level_index, short: idx.get(1004).short } : null
      };
    });
    assert.equal(logicCheck.size, 3);
    assert.equal(logicCheck.has1001, false, 'BAS+MAS with MAS higher must NOT trigger');
    assert.deepEqual({ low: logicCheck.inv1002.low, high: logicCheck.inv1002.high }, { low: 3, high: 4 });
    assert.match(logicCheck.inv1002.short, /紫超黑/);
    assert.deepEqual({ low: logicCheck.inv1003.low, high: logicCheck.inv1003.high }, { low: 2, high: 3 });
    assert.match(logicCheck.inv1003.short, /红超紫/);
    assert.deepEqual({ low: logicCheck.inv1004.low, high: logicCheck.inv1004.high }, { low: 1, high: 3 });
    assert.match(logicCheck.inv1004.short, /黄超紫/);

    // C. Inject 2 controlled OP inversions into active rows and test 1-click quick button, Alt+I hotkey, and Custom B50 preset!
    await page.locator('[data-record-view="all"]').click();
    const injectedIds = await page.evaluate(() => {
      // Find one song with ULT (MAS > ULT) and one song without ULT (EXP > MAS)
      const bySong = new Map();
      for (const r of rows) {
        if (r.unmatched || r.opLocked || r.level_index < 0 || r.level_index >= 5) continue;
        if (!bySong.has(r.id)) bySong.set(r.id, []);
        bySong.get(r.id).push(r);
      }
      let sUlt = null, sMas = null;
      for (const [id, arr] of bySong) {
        const exp = arr.find((c) => c.level_index === 2);
        const mas = arr.find((c) => c.level_index === 3);
        const ult = arr.find((c) => c.level_index === 4);
        if (!sUlt && mas && ult && Number.isFinite(mas.constant) && Number.isFinite(ult.constant)) sUlt = { id, mas, ult };
        if (!sMas && exp && mas && !ult && Number.isFinite(exp.constant) && Number.isFinite(mas.constant)) sMas = { id, exp, mas };
        if (sUlt && sMas) break;
      }
      // Make MAS > ULT on sUlt and EXP > MAS on sMas
      sUlt.mas.played = true; sUlt.mas.score = 1009500; sUlt.mas.op = 88.5; sUlt.mas.rating = sUlt.mas.constant + 2.15;
      sUlt.ult.played = true; sUlt.ult.score = 1005000; sUlt.ult.op = 80.0; sUlt.ult.rating = sUlt.ult.constant + 1.5;
      sMas.exp.played = true; sMas.exp.score = 1009500; sMas.exp.op = 75.0; sMas.exp.rating = sMas.exp.constant + 2.15;
      sMas.mas.played = true; sMas.mas.score = 980000; sMas.mas.op = 60.0; sMas.mas.rating = sMas.mas.constant + 0.2;
      // Refresh rows reference so WeakMap recomputes
      rows = rows.slice();
      render();
      return { ultSongId: sUlt.id, masSongId: sMas.id, totalInv: window.lowerDiffHigherOPIndex146(rows).size };
    });
    assert.ok(injectedIds.totalInv >= 2, 'Injected inversions must be detected');

    // Click #quickOpInversionBtn146
    await page.locator('#quickOpInversionBtn146').click();
    await page.waitForTimeout(150);
    const afterClick = await page.evaluate(({ ultSongId, masSongId }) => {
      const btn = document.querySelector('#quickOpInversionBtn146');
      const chk = document.querySelector('#opInversionOnly146');
      const listIds = new Set(list.map((r) => r.id));
      return {
        checked: chk.checked,
        pressed: btn.getAttribute('aria-pressed'),
        hasUltSong: listIds.has(ultSongId),
        hasMasSong: listIds.has(masSongId),
        allInverted: list.length > 0 && list.every((r) => {
          const inv = window.lowerDiffHigherOPInfo146(r, rows);
          return Boolean(inv && (r.level_index === inv.lowChart.level_index || r.level_index === inv.highChart.level_index));
        }),
        chipText: document.querySelector('#selectedFilters')?.innerText || '',
        overflow: document.documentElement.scrollWidth - window.innerWidth
      };
    }, injectedIds);
    assert.equal(afterClick.checked, true);
    assert.equal(afterClick.pressed, 'true');
    assert.equal(afterClick.hasUltSong, true, 'Quick button must include MAS>ULT song');
    assert.equal(afterClick.hasMasSong, true, 'Quick button must include EXP>MAS song');
    assert.equal(afterClick.allInverted, true, 'Filtered list must ONLY contain inverted chart pairs');
    assert.match(afterClick.chipText, /低难度 OP 更高/);
    assert.equal(afterClick.overflow, 0);

    // Test keyboard shortcut Alt+I toggles it OFF, then Alt+I toggles it back ON
    await page.keyboard.press('Alt+i');
    await page.waitForTimeout(120);
    assert.equal(await page.evaluate(() => document.querySelector('#opInversionOnly146').checked), false, 'Alt+I must toggle filter OFF');
    await page.keyboard.press('Alt+i');
    await page.waitForTimeout(120);
    assert.equal(await page.evaluate(() => document.querySelector('#opInversionOnly146').checked), true, 'Alt+I must toggle filter ON');

    // Test Custom B50 quick preset [data-combo-preset="op_inversion"]
    await page.locator('[data-record-view="b50"]').click();
    await page.waitForSelector('#comboQueryPanel107:not([hidden])');
    const quickHiddenOnB50 = await page.evaluate(() => document.querySelector('#quickOpInversionBtn146')?.hidden);
    assert.equal(quickHiddenOnB50, true, '#quickOpInversionBtn146 should stay hidden on B50 view');
    if (await page.locator('[data-combo-preset="op_inversion"]').count() === 0) {
      await page.locator('#comboToggleBtn107').click();
    }
    await page.locator('[data-combo-preset="op_inversion"]').click();
    await page.waitForTimeout(150);
    const comboInv = await page.evaluate(() => ({
      count: list.length,
      allLowCharts: list.length >= 2 && list.every((r) => {
        const inv = window.lowerDiffHigherOPInfo146(r, rows);
        return Boolean(inv && r.level_index === inv.lowChart.level_index);
      }),
      exportModel: (() => {
        const m = shareExportModel('b50', true, { catalog: queryCatalog, mode: 'official', ignoreCombo: false, independent: true });
        return { rating: m.rating, selectedMean: m.selectedMean, label: m.profileRatingLabel };
      })()
    }));
    assert.equal(comboInv.allLowCharts, true, 'Custom B50 OP inversion preset must show lower-diff higher-OP charts');
    assert.equal(comboInv.exportModel.label, '自定义分表 RATING');
    assert.ok(Math.abs(comboInv.exportModel.rating - comboInv.exportModel.selectedMean) < 1e-9);

    assert.deepEqual(errors, []);
    await ctx.close();
  }

  // 2. Mobile 390px & 320px: Zero horizontal overflow on #searchRow with #quickOpInversionBtn146
  for (const width of [390, 320]) {
    const ctx = await browser.newContext({ viewport: { width, height: 844 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    await page.goto(server.url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof goto === 'function' && Boolean(current && queryCatalog && !queryBusy));
    await page.evaluate(() => { goto('records'); });
    await page.waitForSelector('#quickOpInversionBtn146:not([hidden])');
    const mob = await page.evaluate(() => {
      const row = document.querySelector('#searchRow').getBoundingClientRect();
      const btn = document.querySelector('#quickOpInversionBtn146').getBoundingClientRect();
      return {
        btnVisible: btn.width > 60 && btn.height >= 32,
        btnInsideViewport: btn.right <= window.innerWidth + 1,
        rowInsideViewport: row.right <= window.innerWidth + 1,
        overflow: document.documentElement.scrollWidth - window.innerWidth
      };
    });
    assert.equal(mob.btnVisible, true, `${width}px quick button visible`);
    assert.equal(mob.btnInsideViewport, true, `${width}px quick button inside viewport`);
    assert.equal(mob.rowInsideViewport, true, `${width}px searchRow inside viewport`);
    assert.equal(mob.overflow, 0, `${width}px zero horizontal overflow`);
    await ctx.close();
  }

  console.log('PASS v146-custom-rating-op-inversion-browser: custom B50 top-right rating + lower-diff higher-OP quick button, filter, Alt+I hotkey, and custom B50 preset verified.');
} finally {
  await browser.close();
  server.close();
}
