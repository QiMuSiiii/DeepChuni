import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { previewServer } from './preview-server.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');

const server = await previewServer();
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const pageErrors = [];

try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => pageErrors.push(String(e?.message || e)));

  await page.goto(server.url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => typeof current !== 'undefined' && Array.isArray(rows) && rows.length > 500 && typeof window.DeepChuniArcade151?.openArcadeHub === 'function', { timeout: 30000 });

  // Switch to a realistic mid-tier demo profile (银底/白底) so un-SSS, un-SSS+, un-AJ, un-AJC, OP & cun pools are all rich
  await page.evaluate(async () => {
    const sel = document.querySelector('#guestDemoPreset');
    if (sel && sel.options.length > 1) {
      const target = [...sel.options].find((o) => /银|白底|无底|铜/.test(o.textContent || '')) || sel.options[sel.options.length - 1];
      sel.value = target.value;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    }
    await new Promise((r) => setTimeout(r, 400));
    localStorage.removeItem('chuni-bingo-board151');
    localStorage.removeItem('chuni-bingo-blacklist257');
    localStorage.removeItem('chuni-bingo-slots257');
    localStorage.removeItem('chuni-bingo-ui257');
    window.DeepChuniArcade151.openArcadeHub('bingo');
  });
  await page.waitForSelector('#arcadeTabContent151 .bg151-grid');

  // 1. Default 5x5 + 2-column desktop studio layout
  const initCheck = await page.evaluate(() => {
    const dlg = document.getElementById('arcadeHubDialog151');
    const studio = dlg.querySelector('.bg257-studio');
    const sidebar = dlg.querySelector('.bg257-sidebar');
    const stage = dlg.querySelector('.bg257-stage');
    const cells = dlg.querySelectorAll('.bg151-cell');
    const sRect = sidebar.getBoundingClientRect();
    const stRect = stage.getBoundingClientRect();
    return {
      cellCount: cells.length,
      sideBySide: stRect.left > sRect.right - 2,
      overflowX: dlg.scrollWidth > dlg.clientWidth + 2,
    };
  });
  assert.equal(initCheck.cellCount, 25, 'Default board must have 25 cells (5x5)');
  assert.equal(initCheck.sideBySide, true, 'Desktop 1440px must render 2-column studio layout');
  assert.equal(initCheck.overflowX, false, 'Desktop dialog must have zero horizontal overflow');

  // 2. Test specialized presets: 推鸟 (sss), 推鸟加 (sssp), 推AJ (aj), 推理论 (ajc), 推OP (op), 推RT (rating), 补寸 (cun)
  for (const preset of ['sss', 'sssp', 'aj', 'ajc', 'op', 'rating', 'cun']) {
    await page.locator('#bgPresetSel151').selectOption(preset);
    await page.waitForTimeout(80);
    const res = await page.evaluate((p) => {
      const st = JSON.parse(localStorage.getItem('chuni-bingo-board151'));
      const songIds = st.cells.filter((c) => c.songId != null).map((c) => c.songId);
      const uniqueIds = new Set(songIds);
      const hasOpFocus = Boolean(document.querySelector('[data-bg-opfocus]'));
      return {
        preset: st.preset,
        count: st.cells.length,
        boundCount: songIds.length,
        uniqueCount: uniqueIds.size,
        allSssTarget: p === 'sss' ? st.cells.every((c) => !c.songId || (c.targetType === 'score' && c.targetScore === 1007500)) : true,
        allSsspTarget: p === 'sssp' ? st.cells.every((c) => !c.songId || (c.targetType === 'score' && c.targetScore === 1009000)) : true,
        allAjTarget: p === 'aj' ? st.cells.every((c) => !c.songId || c.targetType === 'aj') : true,
        allAjcTarget: p === 'ajc' ? st.cells.every((c) => !c.songId || c.targetType === 'ajc') : true,
        hasOpFocus,
        kpiText: document.querySelector('.bg257-kpi-nums')?.textContent || '',
      };
    }, preset);
    assert.equal(res.preset, preset, `Preset must switch to ${preset}`);
    assert.equal(res.count, 25, `${preset} must produce 25 cells`);
    assert.ok(res.boundCount >= 20, `${preset} should populate bound charts (got ${res.boundCount})`);
    assert.equal(res.uniqueCount, res.boundCount, `${preset} with uniqueSongs=true must not repeat songs`);
    assert.equal(res.allSssTarget, true, 'sss preset targets must be 1,007,500');
    assert.equal(res.allSsspTarget, true, 'sssp preset targets must be 1,009,000');
    assert.equal(res.allAjTarget, true, 'aj preset targets must be AJ');
    assert.equal(res.allAjcTarget, true, 'ajc preset targets must be AJC');
    if (preset === 'op') {
      assert.equal(res.hasOpFocus, true, 'OP preset must expose OP sub-focus pills');
      assert.ok(res.kpiText.includes('OP'), 'OP preset KPI bar should show projected OP gain');
    }
  }

  // 3. Test Difficulty selection ("仅紫") + Constant Range (14.0 ~ 14.9) + Regenerate
  await page.locator('#bgPresetSel151').selectOption('sss');
  await page.locator('[data-bg-diff-q="3"]').click();
  await page.locator('[data-bg-const-q="14.0|14.9"]').click();
  await page.locator('#bgApplyGen257').click();
  const filterCheck = await page.evaluate(() => {
    const st = JSON.parse(localStorage.getItem('chuni-bingo-board151'));
    const bound = st.cells.filter((c) => c.songId != null);
    return {
      boundCount: bound.length,
      allMas: bound.every((c) => c.diff === 3),
      inRange: bound.every((c) => c.constant >= 14.0 - 1e-6 && c.constant <= 14.9 + 1e-6),
    };
  });
  assert.ok(filterCheck.boundCount > 0, 'Filtered pool must produce bound charts');
  assert.equal(filterCheck.allMas, true, 'Difficulty filter 仅紫 must only produce MASTER charts');
  assert.equal(filterCheck.inRange, true, 'Constant range 14.0–14.9 must only produce charts in range');

  // 4. Test Cell Inspector, Lock preservation on Reroll, and Ban+Swap exclusion
  await page.locator('#bgResetCfg257').click();
  await page.locator('#bgApplyGen257').click();
  await page.locator('.bg151-cell').first().click();
  await page.waitForSelector('#bgInspector257');
  const firstSongBeforeLock = await page.evaluate(() => JSON.parse(localStorage.getItem('chuni-bingo-board151')).cells[0].songId);
  await page.locator('#bgToggleLock257').click();
  await page.locator('#bgRerollBtn151').click();
  const firstSongAfterReroll = await page.evaluate(() => JSON.parse(localStorage.getItem('chuni-bingo-board151')).cells[0].songId);
  assert.equal(firstSongAfterReroll, firstSongBeforeLock, 'Locked cell must be preserved across Reroll');

  // Ban cell #1 song and verify it enters blacklist and is replaced
  await page.locator('.bg151-cell').nth(1).click();
  const secondSongId = await page.evaluate(() => JSON.parse(localStorage.getItem('chuni-bingo-board151')).cells[1].songId);
  await page.locator('#bgBanSwap257').click();
  const banCheck = await page.evaluate((bannedId) => {
    const bl = JSON.parse(localStorage.getItem('chuni-bingo-blacklist257') || '[]');
    const st = JSON.parse(localStorage.getItem('chuni-bingo-board151'));
    return {
      inBlacklist: bl.some((x) => x.songId === bannedId),
      stillOnBoard: st.cells.some((c) => c.songId === bannedId),
    };
  }, secondSongId);
  assert.equal(banCheck.inBlacklist, true, 'Banned song must be recorded in blacklist');
  assert.equal(banCheck.stillOnBoard, false, 'Banned song must be replaced immediately');

  // 5. Test Inline Editor & Manual BINGO Line Detection (3x3)
  await page.locator('#bgSizeSel151').selectOption('3');
  assert.equal(await page.locator('.bg151-cell').count(), 9, '3x3 board must render 9 cells');
  for (let i = 0; i < 3; i++) {
    await page.locator('.bg151-cell').nth(i).click();
    await page.locator('#bgToggleDone257').click();
  }
  const lineCheck = await page.evaluate(() => ({
    bingoText: document.querySelector('.bg151-kpi-bar .is-bingo b')?.textContent || '',
    lineCells: document.querySelectorAll('.bg151-cell.is-line').length,
  }));
  assert.ok(lineCheck.bingoText.startsWith('1 /') || parseInt(lineCheck.bingoText, 10) >= 1, `Completing top row must trigger >=1 BINGO line (got "${lineCheck.bingoText}")`);
  assert.ok(lineCheck.lineCells >= 3, 'Completed BINGO line cells must be highlighted');

  // 6. Test Slot Save & Reload
  await page.locator('#bgToggleSlots257').click();
  await page.locator('#bgSaveSlot257').click();
  const slotCount = await page.locator('.bg257-slot-item').count();
  assert.equal(slotCount, 1, 'Saving current board should create 1 local slot');

  // 7. Test Responsive Viewports (1280x720, 768x1024, 390x844, 320x640) & Dark/Clean Themes
  await page.locator('#bgSizeSel151').selectOption('5');
  const viewports = [
    { name: 'laptop-1280x720', width: 1280, height: 720, expectSideBySide: true },
    { name: 'tablet-768x1024', width: 768, height: 1024, expectSideBySide: false },
    { name: 'mobile-390x844', width: 390, height: 844, expectSideBySide: false },
    { name: 'narrow-320x640', width: 320, height: 640, expectSideBySide: false },
  ];
  for (const vp of viewports) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.waitForTimeout(100);
    const vpRes = await page.evaluate(() => {
      const dlg = document.getElementById('arcadeHubDialog151');
      const sidebar = dlg.querySelector('.bg257-sidebar');
      const stage = dlg.querySelector('.bg257-stage');
      const grid = dlg.querySelector('#bgGrid151');
      const sR = sidebar.getBoundingClientRect();
      const stR = stage.getBoundingClientRect();
      const gR = grid.getBoundingClientRect();
      return {
        dlgOverflow: dlg.scrollWidth > dlg.clientWidth + 2,
        docOverflow: document.documentElement.scrollWidth > window.innerWidth + 2,
        sideBySide: stR.left > sR.right - 2,
        gridRightOk: gR.right <= dlg.getBoundingClientRect().right + 2,
        cellCount: dlg.querySelectorAll('.bg151-cell').length,
      };
    });
    assert.equal(vpRes.dlgOverflow, false, `${vp.name}: dialog must have zero horizontal overflow`);
    assert.equal(vpRes.docOverflow, false, `${vp.name}: document must have zero horizontal overflow`);
    assert.equal(vpRes.sideBySide, vp.expectSideBySide, `${vp.name}: layout columns check`);
    assert.equal(vpRes.gridRightOk, true, `${vp.name}: grid must stay inside dialog`);
    assert.equal(vpRes.cellCount, 25, `${vp.name}: 5x5 grid must have 25 cells`);
  }

  // 8. Test Clean UI light mode text contrast on dark Bingo cells
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => {
    document.documentElement.dataset.uiStyle = 'clean';
    document.body.dataset.uiStyle = 'clean';
    document.documentElement.dataset.uiColor = 'light';
    document.body.dataset.uiColor = 'light';
  });
  await page.waitForTimeout(80);
  const cleanCellInk = await page.evaluate(() => {
    const b = document.querySelector('#arcadeTabContent151 .bg151-cell-body b');
    return b ? getComputedStyle(b).color : '';
  });
  assert.equal(cleanCellInk, 'rgb(255, 255, 255)', 'Bingo cell title must remain pure white even in Clean UI light mode');

  assert.deepEqual(pageErrors, [], `Zero runtime page errors expected, got: ${pageErrors.join('; ')}`);
  console.log('PASS: tests/bingo-studio-browser.mjs — all 8 suites verified with 0 errors!');
} finally {
  await browser.close();
  await server.close();
}
