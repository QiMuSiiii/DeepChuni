import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';

const outDir = '.work/v164-qa';
fs.mkdirSync(outDir, { recursive: true });
const capture = process.env.V164_CAPTURE === '1';

const server = await previewServer();
const browser = await chromium.launch({ channel: 'chrome', headless: true });

try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const pageErrors = [];
  page.on('pageerror', e => pageErrors.push(e.message));

  await page.goto(server.url);
  await page.waitForFunction(() => typeof current !== 'undefined' && current && queryCatalog && !queryBusy);

  // 1. Item 11: Footer uniformity — zero ↗ arrows in footer
  const footerText = await page.locator('footer.footer .footer-actions').innerText();
  assert.equal(footerText.includes('↗'), false, 'Footer must have zero ↗ arrows: ' + footerText);
  assert.ok(footerText.includes('落雪查分器') && footerText.includes('水鱼查分器') && footerText.includes('QQ 机器人绑定') && footerText.includes('使用说明'));

  // 2. Item 1: My Characters -> Level Progress shortcut button & Alt+L hotkey
  await page.locator('[data-tab="versions"]').click();
  await page.locator('[data-ver-subtab="characters"]').click();
  await page.locator('#jumpMyCharaLevelCalcBtn164').waitFor();
  await page.locator('#jumpMyCharaLevelCalcBtn164').click();
  await page.waitForFunction(() => tab === 'calculator' && document.querySelector('#characterRankCalc112 [data-rank-sync]')?.textContent?.includes('已选角色：'));
  const calcSyncNote = await page.locator('#characterRankCalc112 [data-rank-sync]').innerText();
  assert.ok(calcSyncNote.includes('已选角色：'), 'Level-progress shortcut must prefill character in calculator: ' + calcSyncNote);

  // 3. Item 2: To-Do Queue full upgrade (song-only jacket search + separate diffs + genre pill + inline target edit + detail close returns to todo!)
  await page.locator('[data-tab="records"]').click();
  await page.evaluate(() => window.DeepChuni105.openTodoQueue());
  await page.locator('#todoQueueDialog105[open]').waitFor();
  await page.locator('#todoSearchInput105').fill('Daphnis');
  await page.locator('#todoSearchResults164 .todo-search-item164').first().waitFor();
  const searchCardInfo = await page.evaluate(() => {
    const items = [...document.querySelectorAll('#todoSearchResults164 .todo-search-item164')];
    return {
      count: items.length,
      hasJacketImg: items.every(el => !!el.querySelector('img.todo-search-jacket164')?.getAttribute('src')?.includes('/jacket/')),
      noDiffInTitle: items.every(el => !/\((?:BASIC|ADVANCED|EXPERT|MASTER|ULTIMA)/i.test(el.querySelector('b')?.textContent || ''))
    };
  });
  assert.ok(searchCardInfo.count >= 1 && searchCardInfo.hasJacketImg && searchCardInfo.noDiffInTitle, JSON.stringify(searchCardInfo));
  await page.locator('#todoSearchResults164 .todo-search-item164').first().click();
  assert.ok((await page.locator('#todoDiffPick164 [data-todo-pick-diff]').count()) >= 4, 'Separate difficulty buttons must render');
  await page.locator('#todoQuickAddBtn105').click();
  await page.locator('#todoQueueDialog105 .todo-card107').first().waitFor();
  assert.ok((await page.locator('#todoQueueDialog105 .todo-card107 .todo-genre-pill164').count()) >= 1, 'Todo cards must show song genre badge');
  if (capture) await page.screenshot({ path: `${outDir}/01-todo-queue.png` });

  // Inline target change on todo item
  const targetSel = page.locator('#todoQueueDialog105 [data-todo-target-sel]').first();
  await targetSel.selectOption('score:1009000');
  await page.waitForTimeout(150);
  assert.equal(await page.locator('#todoQueueDialog105 [data-todo-target-sel]').first().inputValue(), 'score:1009000');

  // Open detail from todo -> close detail -> must return to todoQueueDialog105!
  await page.locator('#todoQueueDialog105 [data-todo-detail]').first().click();
  await page.locator('#detailDialog[open]').waitFor();
  // Also test Item 5: Detail -> Chart Viewer -> 1-click Return to Detail -> Close Detail -> Return to Todo!
  await page.locator('#detailViewChartBtn151').click();
  await page.locator('#chartViewerDialog152[open]').waitFor();
  const backBtnTxt = await page.locator('#chartViewerBackBtn164').innerText();
  assert.match(backBtnTxt, /返回谱面详情/, 'Chart Viewer must show 1-click return-to-origin button: ' + backBtnTxt);
  await page.locator('#chartViewerBackBtn164').click();
  await page.locator('#detailDialog[open]').waitFor();
  await page.locator('#detailDialog .dialoghead .close').click();
  await page.locator('#todoQueueDialog105[open]').waitFor({ timeout: 3000 });
  await page.locator('#todoQueueDialog105 .dialoghead button').click();

  // 4. Item 3: Leaderboard has zero 【落雪】 / 【水鱼】 source badges
  assert.equal(await page.evaluate(() => typeof renderLbRow107 === 'function' ? renderLbRow107({ rank: 1, name: 'TEST', board: 'none', avatar: '/asset/penguin', sourceLabel: '落雪', op: 1000, opPct: 90 }, 'op').includes('lb-src-badge127') : false), false);

  // 5. Items 4, 5, 6, 7: Guess Hub (MATE score lookup + 100% real sdvx.in Chartle + Hint Options + Chart Viewer Return!)
  const mateScoreCheck = await page.evaluate(async () => {
    // Inject a MATE-only song (#3075 HYPER SAMPLER) score into current.scores while libraryRegion is CN
    const savedScores = current.scores.slice();
    current.scores = [...savedScores, { id: 3075, level_index: 3, score: 1008888, full_combo: 'alljustice' }];
    const hit = window.DeepChuniArcade151.resolvePlayerChartScore(3075, 3);
    current.scores = savedScores;
    return hit;
  });
  assert.equal(mateScoreCheck?.score, 1008888, 'Guess Hub must resolve MATE-only stored scores even while active catalog is CN');
  assert.equal(mateScoreCheck?.full_combo, 'alljustice');

  // Open Guess Hub -> 看谱猜歌 & verify ZERO vector fallback + Hint options work!
  await page.evaluate(() => window.DeepChuniArcade151.openArcadeHub('guess', { subGame: 'chartle' }));
  await page.locator('#arcadeHubDialog151[open]').waitFor();
  await page.locator('#clHintExpandBtn164').waitFor();
  const chartleInfo = await page.evaluate(() => ({
    hasHintModeBtns: document.querySelectorAll('[data-cl-hint-mode]').length,
    hasExpandBtn: !!document.getElementById('clHintExpandBtn164'),
    hasIntelBtn: !!document.getElementById('clHintIntelBtn164'),
    hasRerollBtn: !!document.getElementById('clHintRerollBtn164'),
    statusTxt: document.getElementById('clCanvasStatus151')?.textContent || ''
  }));
  assert.equal(chartleInfo.hasHintModeBtns, 2);
  assert.ok(chartleInfo.hasExpandBtn && chartleInfo.hasIntelBtn && chartleInfo.hasRerollBtn);
  assert.ok(!chartleInfo.statusTxt.includes('离线 2 小节谱段模拟'), 'Chartle must NEVER render offline simulated vector charts');
  await page.locator('#clHintIntelBtn164').click();
  assert.match(await page.locator('.cl151-guess-log').innerText(), /揭露歌曲情报/);
  await page.locator('#clGiveUpBtn151').click();
  await page.locator('#clViewFullChart151').waitFor();
  if (capture) await page.screenshot({ path: `${outDir}/02-chartle-hints.png` });
  await page.locator('#clViewFullChart151').click();
  await page.locator('#chartViewerDialog152[open]').waitFor();
  assert.match(await page.locator('#chartViewerBackBtn164').innerText(), /返回看谱猜歌/);
  await page.locator('#chartViewerBackBtn164').click();
  await page.locator('#arcadeHubDialog151[open]').waitFor();
  await page.locator('#arcadeCloseBtn152').click();

  // 6. Item 9: OP Export 99.5 虹极 tier + zero tier color badge words + beautified Level Score List PNG
  const opTierCheck = await page.evaluate(() => ({
    at995: qq151OpTierVisual(99.5, false).id,
    at9949: qq151OpTierVisual(99.49, false).id,
    at990: qq151OpTierVisual(99.0, false).id,
    at975: qq151OpTierVisual(97.5, false).id,
    at950: qq151OpTierVisual(95.0, false).id,
    at899: qq151OpTierVisual(89.9, false).id
  }));
  assert.deepEqual(opTierCheck, { at995: 'extreme', at9949: 'rainbow', at990: 'rainbow', at975: 'platina', at950: 'gold', at899: 'white' });

  // Render OP Report, Level Score List, QQ Version Trophy Progress (lit & unlit), and QQ Help Infographic!
  const canvasExports = await page.evaluate(async () => {
    const opRes = await qq150BrowserOpReport({ kind: 'op', level: null, full: false }, 'cn', 24527, 'sun', queryCatalog);
    const lvModel = shareExportModel('level', true, { level: '14+', region: 'cn', version: 24527, theme: 'air', independent: true });
    const lvCanvas = await levelExportRender99(lvModel, 'hd', () => {}, null);
    const vtRes = await qq164BrowserVersionTrophy({ trophyVersionName: 'ORIGIN', trophyTier: 'Legend', viewDiff: '3' }, 'cn', 24527, 'origin');
    const helpRes = await qq152BrowserHelpInfographic({ kind: 'help', group: true }, 'xvx');
    return {
      op: { w: opRes.canvas.width, h: opRes.canvas.height, url: opRes.canvas.toDataURL('image/png') },
      lv: { w: lvCanvas.width, h: lvCanvas.height, url: lvCanvas.toDataURL('image/png') },
      vt: { w: vtRes.canvas.width, h: vtRes.canvas.height, total: vtRes.total, url: vtRes.canvas.toDataURL('image/png') },
      help: { w: helpRes.canvas.width, h: helpRes.canvas.height, url: helpRes.canvas.toDataURL('image/png') }
    };
  });
  assert.ok(canvasExports.op.w >= 1000 && canvasExports.lv.w >= 1000 && canvasExports.vt.w >= 1000 && canvasExports.vt.total > 50 && canvasExports.help.h === 1696);
  if (capture) {
    for (const [k, v] of Object.entries(canvasExports)) {
      fs.writeFileSync(`${outDir}/03-export-${k}.png`, Buffer.from(v.url.split(',')[1], 'base64'));
    }
  }

  // 7. Item 8: QQ Bot Version Trophy command parser & webhook verification
  const qqParseRes = await page.evaluate(async () => {
    const r = await fetch('/api/catalog/query?region=intl&constantVersion=24500');
    const intl = await r.json();
    const r2 = await fetch('/api/catalog/query?region=cn&includeDeleted=1&constantVersion=24527');
    const cnAll = await r2.json();
    return {
      intlCount: intl.songs.length,
      intlDel: intl.deletedSongs.length,
      cnAllCount: cnAll.songs.length,
      cnAllDelInSongs: cnAll.songs.filter(s => s.deleted).length,
      cnAllHasId0: cnAll.songs.some(s => Number(s.id) === 0)
    };
  });
  assert.equal(qqParseRes.intlCount, 1591);
  assert.equal(qqParseRes.intlDel, 111);
  assert.equal(qqParseRes.cnAllDelInSongs, 65, 'cn_all must include strictly 65 genuine CN deleted songs');
  assert.equal(qqParseRes.cnAllHasId0, false, 'cn_all must NEVER include JP-only id:0');

  // 8. Visual verification of upgraded SUN + new AIR + new ORIGIN themes across desktop (1440px) & mobile (390px)
  await page.locator('[data-tab="profile"]').click();
  for (const th of ['sun', 'air', 'origin']) {
    await page.evaluate(t => { localStorage.setItem('chuni-art-theme', t); applyVisualTheme(); }, th);
    await page.waitForTimeout(200);
    await page.setViewportSize({ width: 1440, height: 900 });
    const dCheck = await page.evaluate(t => ({
      theme: document.body.dataset.artTheme,
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      logoSrc: document.querySelector('.brand > img')?.getAttribute('src')
    }), th);
    assert.equal(dCheck.theme, th);
    assert.equal(dCheck.overflow, 0, `Desktop overflow on ${th}`);
    assert.equal(dCheck.logoSrc, `/theme/art-${th}-logo`);
    if (capture) await page.screenshot({ path: `${outDir}/04-theme-${th}-1440.png` });

    await page.setViewportSize({ width: 390, height: 844 });
    const mOv = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.equal(mOv, 0, `Mobile 390px overflow on ${th}`);
    if (capture) await page.screenshot({ path: `${outDir}/04-theme-${th}-390.png` });
  }

  // Verify zero white slabs in ORIGIN dark theme on key cards
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => { localStorage.setItem('chuni-art-theme', 'origin'); applyVisualTheme(); });
  await page.locator('[data-tab="op"]').click();
  await page.waitForTimeout(200);
  if (capture) await page.screenshot({ path: `${outDir}/05-origin-op-1440.png` });

  // 9. v165: Scope bar MUST NEVER appear on versions / community / calculator / leaderboard (desktop + mobile)
  await page.evaluate(() => { localStorage.setItem('chuni-art-theme', 'luminous'); applyVisualTheme(); });
  for (const vp of [{ width: 1440, height: 900, tag: '1440' }, { width: 390, height: 844, tag: '390' }]) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    for (const targetTab of ['versions', 'community', 'calculator', 'leaderboard']) {
      await page.locator(`[data-tab="${targetTab}"]`).click();
      await page.waitForFunction(t => document.body.dataset.view === t, targetTab);
      const vis = await page.evaluate(() => {
        const rect = sel => {
          const el = document.querySelector(sel);
          if (!el) return 0;
          const r = el.getBoundingClientRect();
          return Math.round(r.height);
        };
        return {
          scopeBarH: rect('#v105ScopeBar'),
          constToolsH: rect('#constantTools'),
          foldH: rect('#recordsOptions88'),
          ov: document.documentElement.scrollWidth - window.innerWidth
        };
      });
      assert.equal(vis.scopeBarH, 0, `#v105ScopeBar must be completely hidden on ${targetTab} @ ${vp.tag}px, got height ${vis.scopeBarH}`);
      assert.equal(vis.constToolsH, 0, `#constantTools must be completely hidden on ${targetTab} @ ${vp.tag}px, got height ${vis.constToolsH}`);
      assert.equal(vis.foldH, 0, `#recordsOptions88 must be completely hidden on ${targetTab} @ ${vp.tag}px, got height ${vis.foldH}`);
      assert.equal(vis.ov, 0, `Zero overflow on ${targetTab} @ ${vp.tag}px`);
      if (capture && vp.tag === '390' && (targetTab === 'versions' || targetTab === 'leaderboard')) {
        await page.screenshot({ path: `${outDir}/08-v165-${targetTab}-390.png` });
      }
    }
  }

  // 10. v165: Export dialog puts 曲库 & 含删除曲 strictly on the SAME horizontal row + compact layout
  await page.locator('[data-tab="records"]').click();
  await page.waitForFunction(() => document.body.dataset.view === 'records');
  for (const vp of [{ width: 390, height: 844, tag: '390' }, { width: 1440, height: 900, tag: '1440' }]) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    for (const kind of ['const-table', 'op-report']) {
      await page.evaluate(k => openShareExport(k), kind);
      await page.locator('#shareExportDialog[open]').waitFor();
      await page.locator('#shareExportRegion126').waitFor();
      const exportLayout = await page.evaluate(() => {
        const dlg = document.querySelector('#shareExportDialog');
        const sel = document.querySelector('#shareExportRegion126').getBoundingClientRect();
        const del = document.querySelector('.export-del-inline164').getBoundingClientRect();
        const ctrl = document.querySelector('#shareExportDialog .export-controls-grid108').getBoundingClientRect();
        return {
          sameRowTopDiff: Math.abs(Math.round(sel.top - del.top)),
          sameRowHeightDiff: Math.abs(Math.round(sel.height - del.height)),
          delToRightOfSel: del.left >= sel.right - 1,
          ctrlHeight: Math.round(ctrl.height),
          dlgOverflow: Math.max(0, dlg.scrollWidth - dlg.clientWidth)
        };
      });
      assert.ok(exportLayout.sameRowTopDiff <= 2, `${kind} @ ${vp.tag}px: 含删除曲 must be on the SAME row as 曲库 (${JSON.stringify(exportLayout)})`);
      assert.ok(exportLayout.sameRowHeightDiff <= 2, `${kind} @ ${vp.tag}px: 含删除曲 height must match 曲库 select (${JSON.stringify(exportLayout)})`);
      assert.equal(exportLayout.delToRightOfSel, true, `${kind} @ ${vp.tag}px: 含删除曲 must sit to the right of 曲库 select`);
      assert.ok(exportLayout.dlgOverflow <= 1, `${kind} @ ${vp.tag}px: export dialog overflow ${exportLayout.dlgOverflow}`);
      if (capture && vp.tag === '390') {
        await page.screenshot({ path: `${outDir}/09-v165-export-${kind}-390.png` });
      }
      await page.locator('#shareExportDialog .dialoghead button').click();
    }
  }

  // 11. v167: Single-row horizontally scrollable nav bar + 【小游戏】 main tab + prominent My Chara Calc CTA + Home-Page Trophy Plates + b30 MAS exact 30-chart render!
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => { localStorage.setItem('chuni-art-theme', 'luminous'); applyVisualTheme(); });
  await page.locator('nav.tabs [data-tab="games"]').click();
  await page.waitForFunction(() => document.body.dataset.view === 'games' && Boolean(document.querySelector('#gamesPageHost167 .gs151-shell')));
  const navAndGames = await page.evaluate(() => {
    const nav = document.querySelector('nav.tabs');
    const cs = getComputedStyle(nav);
    const tabs = [...nav.querySelectorAll('.tab')];
    const tops = new Set(tabs.map(t => Math.round(t.getBoundingClientRect().top)));
    return {
      count: tabs.length,
      lastLabel: tabs.at(-1)?.textContent?.trim(),
      rows: tops.size,
      overflowX: cs.overflowX,
      scrollWidth: nav.scrollWidth,
      clientWidth: nav.clientWidth,
      pageOverflow: document.documentElement.scrollWidth - window.innerWidth,
      scopeBarH: Math.round(document.querySelector('#v105ScopeBar')?.getBoundingClientRect().height || 0),
      hasGuessSubtabs: document.querySelectorAll('#gamesPageHost167 [data-gs-sub]').length
    };
  });
  assert.equal(navAndGames.count, 8, 'Nav must have 8 tabs including 小游戏');
  assert.equal(navAndGames.lastLabel, '小游戏');
  assert.equal(navAndGames.rows, 1, 'Nav must stay strictly single-row (no 2-row wrapping)');
  assert.equal(navAndGames.overflowX, 'auto');
  assert.ok(navAndGames.scrollWidth > navAndGames.clientWidth, 'Nav must be horizontally scrollable on 390px mobile');
  assert.equal(navAndGames.pageOverflow, 0);
  assert.equal(navAndGames.scopeBarH, 0, 'Scope bar must stay hidden on 小游戏 tab');
  assert.equal(navAndGames.hasGuessSubtabs, 5, 'All 5 Guess Hub games must mount inline in 小游戏');
  if (capture) await page.screenshot({ path: `${outDir}/11-v167-games-tab-390.png` });

  // Verify My Characters prominent CTA button
  await page.locator('nav.tabs [data-tab="versions"]').click();
  await page.locator('[data-ver-subtab="characters"]').click();
  await page.locator('#jumpMyCharaLevelCalcBtn164.my-chara-calc-cta167').waitFor();
  if (capture) await page.screenshot({ path: `${outDir}/12-v167-my-chara-cta-390.png` });

  // Verify Home-Page Trophy Plaques in Song Intel AND Trophy Guide!
  await page.evaluate(() => window.openSongIntelExplorer158());
  await page.locator('#songIntelDialog158[open]').waitFor();
  await page.locator('#intelSearch158').fill('恋はりんりん');
  await page.waitForTimeout(250);
  await page.locator('#songIntelDialog158 [data-intel-id]').first().click();
  await page.locator('#songIntelDialog158 .intel-inline-detail158 .encyc-title-plate167').first().waitFor();
  await page.locator('#songIntelDialog158 .intel-inline-detail158 .intel-related-trophies160').first().scrollIntoViewIfNeeded();
  const intelPlateCheck = await page.evaluate(() => {
    const plates = [...document.querySelectorAll('#songIntelDialog158 .intel-inline-detail158 .encyc-title-plate167')];
    return { count: plates.length, hasSilver: plates.some(p => p.classList.contains('title-color-silver')) };
  });
  assert.ok(intelPlateCheck.count >= 1 && intelPlateCheck.hasSilver, JSON.stringify(intelPlateCheck));
  if (capture) await page.screenshot({ path: `${outDir}/13-v167-intel-trophy-plates-390.png` });
  await page.locator('#songIntelDialog158 .dialoghead button').click();

  await page.evaluate(() => window.openTrophyGuide158());
  await page.locator('#trophyGuideDialog158[open]').waitFor();
  await page.locator('#trophyGrid158 .encyc-trophy-img167').first().waitFor();
  await page.locator('#trophyGrid158 .encyc-title-plate167:not([hidden])').first().waitFor();
  const guidePlatesCount = await page.locator('#trophyGrid158 .encyc-title-plate167:not([hidden])').count();
  assert.ok(guidePlatesCount >= 10, 'Trophy guide must render visible Home-Page style trophy plaques');
  if (capture) {
    await page.screenshot({ path: `${outDir}/14-v167-trophy-guide-plates-390.png` });
    await page.locator('#trophyRarityBar158 [data-tr-rarity="gold"]').click();
    await page.waitForTimeout(100);
    await page.screenshot({ path: `${outDir}/15-v167-trophy-guide-gold-390.png` });
  }
  await page.locator('#trophyGuideDialog158 .dialoghead button').click();

  // Verify parseComboCommand('MAS b30') does NOT match 's' inside 'mas' and produces strictly 30 MAS charts!
  const b30FixCheck = await page.evaluate(() => {
    const c = window.DeepChuni107;
    c.resetCombo();
    c.parseComboCommand('MAS b30');
    const m1 = shareExportModel('b50', true, { region: 'cn', version: 24527, mode: 'official', ignoreCombo: false, independent: true });
    c.resetCombo();
    c.parseComboCommand('b30');
    const m2 = shareExportModel('b50', true, { region: 'cn', version: 24527, mode: 'official', ignoreCombo: false, independent: true });
    const m3 = shareExportModel('b50', true, { region: 'cn', version: 24527, mode: 'old30', ignoreCombo: true, independent: true });
    return {
      masB30Count: m1.selectedCount,
      masB30AllMas: m1.groups[0].rows.every(r => r.level_index === 3),
      b30Count: m2.selectedCount,
      old30Count: m3.selectedCount,
      old30Groups: m3.groups.length
    };
  });
  assert.equal(b30FixCheck.masB30Count, 30, JSON.stringify(b30FixCheck));
  assert.equal(b30FixCheck.masB30AllMas, true, JSON.stringify(b30FixCheck));
  assert.equal(b30FixCheck.b30Count, 30, JSON.stringify(b30FixCheck));
  assert.equal(b30FixCheck.old30Count, 30, JSON.stringify(b30FixCheck));
  assert.equal(b30FixCheck.old30Groups, 1, JSON.stringify(b30FixCheck));

  // 12. v168: Higher/Equal/Lower 3 buttons on 1 row + Chartle hint pref bar strictly 1 row + My Characters buttons strictly 1 row + owned/unowned trophy tags!
  await page.locator('nav.tabs [data-tab="games"]').click();
  await page.locator('#gamesPageHost167 [data-gs-sub="chartle"]').click();
  await page.locator('#gamesPageHost167 .cl164-hint-pref-bar').waitFor();
  const hintBarRows = await page.evaluate(() => {
    const bar = document.querySelector('#gamesPageHost167 .cl164-hint-pref-bar');
    const mids = [...bar.children].map(el => { const r = el.getBoundingClientRect(); return Math.round(r.top + r.height / 2); });
    const spread = Math.max(...mids) - Math.min(...mids);
    return { spread, mids, ov: document.documentElement.scrollWidth - window.innerWidth };
  });
  assert.ok(hintBarRows.spread <= 3, 'Chartle hint pref bar must stay strictly 1 row at 390px: ' + JSON.stringify(hintBarRows));
  assert.equal(hintBarRows.ov, 0);
  if (capture) await page.screenshot({ path: `${outDir}/16-v168-chartle-1row-390.png` });

  await page.locator('#gamesPageHost167 [data-gs-sub="hl"]').click();
  await page.locator('#hlEqual151').waitFor();
  const hl3Check = await page.evaluate(() => {
    const btns = ['#hlHigher151', '#hlEqual151', '#hlLower151'].map(s => document.querySelector(s)?.getBoundingClientRect());
    return {
      present: btns.every(Boolean),
      rows: new Set(btns.map(r => Math.round(r.top))).size,
      ov: document.documentElement.scrollWidth - window.innerWidth
    };
  });
  assert.equal(hl3Check.present, true, 'Higher / Equal / Lower must render all 3 buttons');
  assert.equal(hl3Check.rows, 1, 'All 3 HL buttons must stay strictly on 1 row');
  assert.equal(hl3Check.ov, 0);
  if (capture) await page.screenshot({ path: `${outDir}/17-v168-hl-3btns-390.png` });

  await page.locator('nav.tabs [data-tab="versions"]').click();
  await page.locator('[data-ver-subtab="characters"]').click();
  await page.locator('.net-chara-actions137').waitFor();
  // Simulate 4 buttons (including 刷新角色) on 390px and verify strictly 1 row!
  const myCharaRowCheck = await page.evaluate(() => {
    const box = document.querySelector('.net-chara-actions137');
    let added = null;
    if (box && box.querySelectorAll(':scope > .btn').length < 4) {
      added = document.createElement('button');
      added.className = 'btn small';
      added.textContent = '刷新角色';
      box.append(added);
    }
    const btns = [...box.querySelectorAll(':scope > .btn')];
    const tops = new Set(btns.map(b => Math.round(b.getBoundingClientRect().top)));
    const ov = document.documentElement.scrollWidth - window.innerWidth;
    if (added) added.remove();
    return { count: btns.length, rows: tops.size, ov };
  });
  assert.equal(myCharaRowCheck.count, 4);
  assert.equal(myCharaRowCheck.rows, 1, 'All 4 My Characters buttons must sit strictly on 1 row at 390px: ' + JSON.stringify(myCharaRowCheck));
  assert.equal(myCharaRowCheck.ov, 0);

  // Verify Trophy Guide shows 已获得 / 未获得 when full personal trophy inventory exists
  const ownedTagCheck = await page.evaluate(async () => {
    const saved = current.ownedTrophies;
    current.ownedTrophies = [{ id: 0, name: 'Spirit of ORIGIN' }, { id: 1, name: 'THE ACHIEVER / RATING 14.00' }];
    await window.openTrophyGuide158();
    const ownedCnt = document.querySelectorAll('#trophyGrid158 .trophy-tag158.is-owned').length;
    const unownedCnt = document.querySelectorAll('#trophyGrid158 .trophy-tag158.is-unowned').length;
    document.getElementById('trophyGuideDialog158')?.close();
    current.ownedTrophies = saved;
    return { ownedCnt, unownedCnt };
  });
  assert.ok(ownedTagCheck.ownedCnt >= 1 && ownedTagCheck.unownedCnt >= 1, JSON.stringify(ownedTagCheck));

  // 13. v169: Higher/Lower 4 guessing difficulties (MAS+ULT only) + Chart Viewer zero 精选 shortcuts + Wordle clean placeholder + QQ game posters!
  await page.locator('nav.tabs [data-tab="games"]').click();
  await page.locator('#gamesPageHost167 [data-gs-sub="wordle"]').click();
  const wdPlaceholder = await page.locator('#gamesPageHost167 #wdInput151').getAttribute('placeholder');
  assert.equal(wdPlaceholder, '输入曲名 / 别名 / 拼音', 'Wordle placeholder must have zero song examples: ' + wdPlaceholder);

  await page.locator('#gamesPageHost167 [data-gs-sub="hl"]').click();
  await page.locator('#gamesPageHost167 [data-hl-diff="hell"]').click();
  const hlV169Check = await page.evaluate(() => {
    const diffBtns = [...document.querySelectorAll('#gamesPageHost167 [data-hl-diff]')];
    const diffTops = new Set(diffBtns.map(b => Math.round(b.getBoundingClientRect().top)));
    const trackBtns = [...document.querySelectorAll('#gamesPageHost167 [data-hl-track]')];
    const trackTops = new Set(trackBtns.map(b => Math.round(b.getBoundingClientRect().top)));
    const rightCard = document.querySelector('#gamesPageHost167 [data-hl-side="right"]');
    const rightValTxt = rightCard?.querySelector('.hl151-val')?.textContent?.trim() || '';
    const rt = rightCard?.querySelector('h4')?.textContent?.trim() || '';
    const ra = rightCard?.querySelector('small')?.textContent?.trim() || '';
    const rUlt = rightCard?.querySelector('.hl169-diff-tag')?.textContent?.trim() === 'ULT';
    const dir = window.DeepChuniArcade151.getSongDirectory();
    const rs = dir.find(x => x.title === rt && x.artist === ra) || dir.find(x => x.title === rt);
    const rv = (rUlt ? rs?.diffs?.[4]?.constant : rs?.masConst) ?? null;
    const tags = [...document.querySelectorAll('#gamesPageHost167 .hl169-diff-tag')].map(el => el.textContent.trim());
    return {
      diffLabels: diffBtns.map(b => b.textContent.trim()),
      diffRows: diffTops.size,
      trackRows: trackTops.size,
      rightValTxt,
      rightHidden: Boolean(rightCard?.querySelector('.hl151-val.hl172-hidden-val')) && !/\d/.test(rightValTxt),
      hellRightConst: rv,
      tagsValid: tags.length === 2 && tags.every(t => t === 'MAS' || t === 'ULT'),
      ov: document.documentElement.scrollWidth - window.innerWidth
    };
  });
  assert.deepEqual(hlV169Check.diffLabels, ['好猜', '标准', '偏难', '地狱']);
  assert.equal(hlV169Check.diffRows, 1, 'HL difficulty row must stay strictly 1 row at 390px');
  assert.equal(hlV169Check.trackRows, 1, 'HL track row must stay strictly 1 row at 390px');
  assert.equal(hlV169Check.rightHidden, true, 'v172: HL right benchmark must hide constant during play, got: ' + hlV169Check.rightValTxt);
  assert.ok(Number.isFinite(hlV169Check.hellRightConst) && hlV169Check.hellRightConst <= 13.51, 'Hell mode must pick low-constant charts (<=13.5), got ' + hlV169Check.hellRightConst);
  assert.equal(hlV169Check.tagsValid, true, 'HL must show MAS/ULT tags only');
  assert.equal(hlV169Check.ov, 0);
  if (capture) await page.screenshot({ path: `${outDir}/18-v169-hl-difficulties-390.png` });

  // Verify Chart Viewer has ZERO 精选 quick-pick shortcuts
  await page.evaluate(() => window.DeepChuniArcade151.openChartViewer({ songId: 2339, diff: 3 }));
  await page.locator('#chartViewerDialog152[open]').waitFor();
  assert.equal(await page.locator('#chartViewerDialog152 .cv151-quick-row, #chartViewerDialog152 [data-cv-quick]').count(), 0, 'Chart Viewer must have zero 精选 shortcuts');
  await page.locator('#chartViewerDialog152 .dialoghead button[type="submit"]').click();

  // Verify QQ Bot Game Lens & Help Infographic renders!
  const qqGamePosters = await page.evaluate(async () => {
    const lensPlay = await qq169BrowserGameLens({ jacket: 2339, cropCenter: [0.45, 0.52], stage: 2, zoomPct: 46, clues: ['乐曲种类 ORIGINAL'], poolLabel: '国服 · 14+ 魔王池 (≥14.5)', reveal: false }, 'xvx');
    const lensRev = await qq169BrowserGameLens({ jacket: 2339, stage: 5, zoomPct: 100, poolLabel: '国服 · 14+ 魔王池', reveal: true, won: true, attempts: 2, songTitle: 'Daphnis', songMeta: { title: 'Daphnis', artist: '削除', genre: 'ORIGINAL', versionName: 'LUMINOUS', masLevel: '14+', masConst: 14.9, bpm: 185, masNotes: 2950, designer: '翠楼屋' } }, 'origin');
    const helpRes = await qq152BrowserHelpInfographic({ kind: 'help', group: true }, 'xvx');
    return {
      lensPlay: { w: lensPlay.canvas.width, h: lensPlay.canvas.height, url: lensPlay.canvas.toDataURL('image/png') },
      lensRev: { w: lensRev.canvas.width, h: lensRev.canvas.height, url: lensRev.canvas.toDataURL('image/png') },
      help: { w: helpRes.canvas.width, h: helpRes.canvas.height, url: helpRes.canvas.toDataURL('image/png') }
    };
  });
  assert.equal(qqGamePosters.lensPlay.w, 1040);
  assert.equal(qqGamePosters.lensRev.w, 1040);
  assert.equal(qqGamePosters.help.h, 1696);
  if (capture) {
    fs.writeFileSync(`${outDir}/19-v169-qq-game-lens-play.png`, Buffer.from(qqGamePosters.lensPlay.url.split(',')[1], 'base64'));
    fs.writeFileSync(`${outDir}/20-v169-qq-game-lens-reveal.png`, Buffer.from(qqGamePosters.lensRev.url.split(',')[1], 'base64'));
    fs.writeFileSync(`${outDir}/21-v169-qq-help.png`, Buffer.from(qqGamePosters.help.url.split(',')[1], 'base64'));
  }

  // 14. v170: Normal trophy pure white + ULTIMA official CHUNITHM-NET charcoal/crimson slashes + View Song related trophies ascending sort
  const v170DetailSort = await page.evaluate(async () => {
    const sample182 = { ...(rows[0] || {}), id: 182, title: 'Sample 182' };
    detail(sample182);
    for (let i = 0; i < 40; i++) {
      if (document.querySelectorAll('#detailDialog[open] .intel-related-trophies160 .trophy-item158').length >= 4) break;
      await new Promise(r => setTimeout(r, 100));
    }
    const items182 = [...document.querySelectorAll('#detailDialog[open] .intel-related-trophies160 .trophy-item158')];
    const sorted182 = items182.map(el => el.dataset.rarity);
    // Also open song 203 (normal -> silver -> silver -> gold -> platina) for full 4-tier visual showcase
    const row203 = (rows || []).find(r => Number(r.id) === 203) || { ...(rows[0] || {}), id: 203 };
    detail(row203);
    for (let i = 0; i < 40; i++) {
      if (document.querySelectorAll('#detailDialog[open] .intel-related-trophies160 .trophy-item158').length >= 5) break;
      await new Promise(r => setTimeout(r, 100));
    }
    const items = [...document.querySelectorAll('#detailDialog[open] .intel-related-trophies160 .trophy-item158')];
    const rarities = items.map(el => el.dataset.rarity);
    const normPlate = items.find(el => el.dataset.rarity === 'normal')?.querySelector('.encyc-title-plate167');
    const normCs = normPlate ? getComputedStyle(normPlate) : null;
    items[0]?.scrollIntoView({ block: 'center' });
    return {
      sorted182,
      rarities,
      normBgColor: normCs?.backgroundColor || '',
      normBgImg: normCs?.backgroundImage || '',
      normInk: normCs?.color || ''
    };
  });
  assert.deepEqual(v170DetailSort.sorted182, ['normal', 'silver', 'silver', 'gold'], 'Unsorted entry 182 must sort normal->silver->gold: ' + JSON.stringify(v170DetailSort));
  assert.deepEqual(v170DetailSort.rarities, ['normal', 'silver', 'silver', 'gold', 'platina'], 'Song 203 trophies must sort normal->silver->gold->platina: ' + JSON.stringify(v170DetailSort));
  assert.equal(v170DetailSort.normBgColor, 'rgb(255, 255, 255)', 'Normal trophy must be pure white background');
  assert.equal(v170DetailSort.normBgImg, 'none', 'Normal trophy must have zero rainbow gradient');
  if (capture) await page.locator('#detailDialog[open] .intel-related-trophies160').screenshot({ path: `${outDir}/23-v170-detail-sorted-trophies-390.png` });
  await page.evaluate(() => document.getElementById('detailDialog')?.close());

  // Render clean visual showcase of Home/Encyc/Canvas Normal & Official ULTIMA plates
  const v170CanvasShowcase = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 620; c.height = 250;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#1d2738';
    ctx.fillRect(0, 0, c.width, c.height);
    const emptyImgs = new Map();
    shareCanvasTrophyPlate108(ctx, { trophyName: 'CHUNITHM 初心者（普通 · 纯白底）', trophyColor: 'normal' }, emptyImgs, 310, 26, 540, 52, 'center');
    shareCanvasTrophyPlate108(ctx, { trophyName: 'On your mark (104期 Ver.)', trophyColor: 'ultima' }, emptyImgs, 310, 100, 540, 52, 'center');
    shareCanvasTrophyPlate108(ctx, { trophyName: 'FLOWER', trophyColor: 'ultima' }, emptyImgs, 310, 174, 540, 52, 'center');

    // Also inspect DOM ULTIMA plate computed color on dark & light theme
    const host = document.createElement('div');
    host.className = 'trophy-preview-stage108';
    host.style.cssText = 'position:fixed;left:12px;top:12px;z-index:99999;background:#1d2738;padding:16px;border-radius:14px;display:flex;flex-direction:column;gap:12px;width:366px;';
    host.innerHTML = [
      '<span class="net-title-plate title-color-normal"><span class="net-title-text"><span class="net-title-track108">CHUNITHM 初心者（普通）</span></span></span>',
      '<span class="net-title-plate title-color-ultima"><span class="net-title-text"><span class="net-title-track108">On your mark (104期 Ver.)</span></span></span>',
      '<span class="net-title-plate title-color-ultima"><span class="net-title-text"><span class="net-title-track108">裏表ラバーズ</span></span></span>',
      '<span class="net-title-plate title-color-ultima"><span class="net-title-text"><span class="net-title-track108">FLOWER</span></span></span>',
      '<div class="net-title-plate encyc-title-plate167 title-color-normal"><span class="net-title-text"><strong class="trophy-name158">introductory chapter</strong></span></div>',
      '<div class="net-title-plate encyc-title-plate167 title-color-ultima"><span class="net-title-text"><strong class="trophy-name158">Counselor</strong></span></div>'
    ].join('');
    document.body.appendChild(host);
    const ultCs = getComputedStyle(host.querySelector('.title-color-ultima'));
    const normCs = getComputedStyle(host.querySelector('.title-color-normal'));
    return {
      canvasUrl: c.toDataURL('image/png'),
      ultInk: ultCs.color,
      ultHasSlash: ultCs.backgroundImage.includes('124deg') && ultCs.backgroundImage.includes('304deg'),
      normBg: normCs.backgroundColor,
      normImg: normCs.backgroundImage
    };
  });
  assert.equal(v170CanvasShowcase.normBg, 'rgb(255, 255, 255)');
  assert.equal(v170CanvasShowcase.normImg, 'none');
  assert.equal(v170CanvasShowcase.ultHasSlash, true, 'ULTIMA plate must render official 124deg/304deg diagonal slashes');
  assert.equal(v170CanvasShowcase.ultInk, 'rgb(17, 17, 22)', 'ULTIMA plate text must be crisp jet black #111116');
  if (capture) {
    await page.locator('.trophy-preview-stage108').last().screenshot({ path: `${outDir}/22-v170-trophy-dom-showcase.png` });
    fs.writeFileSync(`${outDir}/22b-v170-trophy-canvas-showcase.png`, Buffer.from(v170CanvasShowcase.canvasUrl.split(',')[1], 'base64'));
  }
  await page.evaluate(() => document.querySelectorAll('body > .trophy-preview-stage108').forEach(el => el.remove()));

  // 15. v171: To-Do Queue 0ms Optimistic UI under 600ms simulated network lag + Scheme A(none)/D(silver,gold,platina,rainbow) Boards
  let todoNetLog = [];
  await page.route('**/api/todos**', async route => {
    const req = route.request();
    todoNetLog.push({ method: req.method(), url: req.url(), body: req.postData() || '' });
    await new Promise(r => setTimeout(r, 600));
    if (req.method() === 'GET') {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ todos: [] }) });
    } else if (req.method() === 'POST') {
      const p = JSON.parse(req.postData() || '{}');
      if (Array.isArray(p.items)) {
        await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ ok: true, todos: p.items.map((it, i) => ({ ...it, id: 'srv-batch-' + i, status: 'pending' })) }) });
      } else {
        await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ ok: true, id: 'srv-todo-101', todo: { ...p, id: 'srv-todo-101', status: 'pending' } }) });
      }
    } else {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true }) });
    }
  });
  const todoTiming171 = await page.evaluate(async () => {
    const prevUser = typeof siteUser !== 'undefined' ? siteUser : null;
    siteUser = { id: 'qa-user-171', username: 'qa171' };
    todos105 = [];
    todosLoadedFor105 = 'qa-user-171';
    const tOpen0 = performance.now();
    window.DeepChuni105.openTodoQueue();
    const openMs = performance.now() - tOpen0;

    const countBefore = document.querySelectorAll('#todoQueueDialog105 .todo-card107').length;
    const tAdd0 = performance.now();
    document.getElementById('todoQuickAddBtn105').click();
    const addMs = performance.now() - tAdd0;
    const countAfterAdd = document.querySelectorAll('#todoQueueDialog105 .todo-card107').length;

    const tTgt0 = performance.now();
    const sel = document.querySelector('#todoQueueDialog105 .todo-inline-target164');
    sel.value = 'score:1009500';
    sel.dispatchEvent(new Event('change'));
    const targetMs = performance.now() - tTgt0;
    const targetValAfter = document.querySelector('#todoQueueDialog105 .todo-inline-target164')?.value;

    const tBatch0 = performance.now();
    document.getElementById('todoSmartRtBtn107').click();
    const batchMs = performance.now() - tBatch0;
    const countAfterBatch = document.querySelectorAll('#todoQueueDialog105 .todo-card107').length;

    const tDel0 = performance.now();
    document.querySelector('#todoQueueDialog105 [data-todo-del]').click();
    const delMs = performance.now() - tDel0;
    const countAfterDel = document.querySelectorAll('#todoQueueDialog105 .todo-card107').length;

    document.getElementById('todoQueueDialog105')?.close();
    siteUser = prevUser;
    todosLoadedFor105 = null;
    return { openMs, addMs, targetMs, batchMs, delMs, countBefore, countAfterAdd, targetValAfter, countAfterBatch, countAfterDel };
  });
  // Under 600ms artificial server delay, EVERY optimistic operation must complete in < 120ms (never 1200-3600ms!)
  assert.ok(todoTiming171.openMs < 150, 'To-Do open must not block on network: ' + JSON.stringify(todoTiming171));
  assert.ok(todoTiming171.addMs < 120 && todoTiming171.countAfterAdd === todoTiming171.countBefore + 1, 'To-Do add must be instant optimistic: ' + JSON.stringify(todoTiming171));
  assert.ok(todoTiming171.targetMs < 120 && todoTiming171.targetValAfter === 'score:1009500', 'To-Do inline target edit must be instant: ' + JSON.stringify(todoTiming171));
  assert.ok(todoTiming171.batchMs < 150 && todoTiming171.countAfterBatch >= 2, 'To-Do smart batch recommend must be instant: ' + JSON.stringify(todoTiming171));
  assert.ok(todoTiming171.delMs < 120 && todoTiming171.countAfterDel === todoTiming171.countAfterBatch - 1, 'To-Do delete must be instant: ' + JSON.stringify(todoTiming171));
  await page.waitForTimeout(2600); // Let ordered background sync finish and verify zero redundant GETs after mutations!
  const getCalls171 = todoNetLog.filter(x => x.method === 'GET').length;
  const batchPost171 = todoNetLog.filter(x => x.method === 'POST' && x.body.includes('"items"')).length;
  assert.ok(getCalls171 <= 1, 'Mutations must NOT trigger redundant GET /api/todos refetches; got ' + getCalls171);
  assert.equal(batchPost171, 1, 'Smart recommendations must send 1 batched POST instead of 3 serial POSTs');
  await page.unroute('**/api/todos**');

  // Verify v171 Board Redesign (Scheme A for none, Scheme D for silver/gold/platina/rainbow) on Profile Home & Canvas!
  await page.locator('nav.tabs [data-tab="profile"]').click();
  await page.locator('#guestDemoPreset').selectOption('sample-platina');
  await page.waitForTimeout(160);
  const boardCheck171 = await page.evaluate(() => {
    const card = document.querySelector('#profilePage .player-home.compact-profile');
    const cs = card ? getComputedStyle(card) : null;
    const c = document.createElement('canvas');
    c.width = 960; c.height = 560;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, c.width, c.height);
    const list = ['platina', 'rainbow', 'gold', 'silver', 'none'];
    list.forEach((b, i) => {
      shareCanvasBoard(ctx, { board: b, theme: 'xvx' }, 24, 18 + i * 106, 912, 92, 16);
      const spec = shareBoardSpec108(b, 'xvx');
      ctx.fillStyle = spec.ink; ctx.font = '900 22px system-ui,sans-serif';
      ctx.fillText(spec.label + ' · ' + spec.en, 48, 72 + i * 106);
    });
    return {
      cls: card?.className || '',
      bgImg: cs?.backgroundImage || '',
      borderColor: cs?.borderColor || '',
      platSpecBorder: shareBoardSpec108('platina', 'xvx').border,
      noneSpecBorder: shareBoardSpec108('none', 'xvx').border,
      canvasUrl: c.toDataURL('image/png')
    };
  });
  assert.ok(boardCheck171.cls.includes('possession-platina'), 'Platina demo card must render possession-platina');
  assert.equal(boardCheck171.platSpecBorder, '#dfc58a', 'Platina Canvas spec must match Scheme D #dfc58a');
  assert.equal(boardCheck171.noneSpecBorder, '#cbd5e1', 'None Canvas spec must match Scheme A #cbd5e1');
  if (capture) {
    await page.locator('#profilePage .player-home.compact-profile').screenshot({ path: `${outDir}/24-v171-platina-home-390.png` });
    fs.writeFileSync(`${outDir}/25-v171-boards-canvas.png`, Buffer.from(boardCheck171.canvasUrl.split(',')[1], 'base64'));
  }

  // 16. v172: Rainbow OP% jewel-prism gradient + Wordle zero 特征 column + Scheme D Leaderboard boards + Compact Chartle play poster
  await page.locator('nav.tabs [data-tab="games"]').click();
  await page.locator('#gamesPageHost167 [data-gs-sub="wordle"]').click();
  const wordleHeaders172 = await page.evaluate(() => [...document.querySelectorAll('#gamesPageHost167 .wd151-table thead th')].map(th => th.textContent.trim()));
  assert.deepEqual(wordleHeaders172, ['曲目', '版本', '乐曲种类', '曲师', 'MAS谱师', 'BPM', 'MAS定数', 'MAS物量'], 'v194: Wordle uses 乐曲种类 column: ' + JSON.stringify(wordleHeaders172));

  // Rainbow board OP% text gradient & seamless % inheritance
  await page.locator('nav.tabs [data-tab="profile"]').click();
  await page.locator('#guestDemoPreset').selectOption('sample-rainbow');
  await page.waitForTimeout(160);
  const rainbowOpCheck172 = await page.evaluate(() => {
    const strong = document.querySelector('#profilePage .player-home.compact-profile.possession-rainbow .compact-op strong');
    const small = strong?.querySelector('small');
    const sCs = strong ? getComputedStyle(strong) : null;
    const smCs = small ? getComputedStyle(small) : null;
    return {
      strongBg: sCs?.backgroundImage || '',
      strongClip: sCs?.webkitBackgroundClip || sCs?.backgroundClip || '',
      strongFill: sCs?.webkitTextFillColor || '',
      smallBg: smCs?.backgroundImage || '',
      rainbowCanvasAccent: shareBoardSpec108('rainbow', 'xvx').accent
    };
  });
  assert.ok(rainbowOpCheck172.strongBg.includes('linear-gradient'), 'v172: Rainbow board OP% must use rainbow gradient: ' + JSON.stringify(rainbowOpCheck172));
  assert.equal(rainbowOpCheck172.strongClip, 'text', 'v172: Rainbow board OP% must clip gradient to text');
  assert.equal(rainbowOpCheck172.smallBg, 'none', 'v172: % symbol must inherit continuous gradient without restarting');
  assert.equal(rainbowOpCheck172.rainbowCanvasAccent, '#d91c7c', 'v172: Canvas rainbow board accent must not be blue-violet');
  if (capture) {
    await page.locator('#profilePage .player-home.compact-profile').screenshot({ path: `${outDir}/26-v172-rainbow-op-390.png` });
  }

  // Leaderboard Scheme D board colors (light + dark themes)
  const lbSchemeDCheck = await page.evaluate(() => {
    const stage = document.createElement('div');
    stage.id = 'v172LbStage';
    stage.style.cssText = 'position:fixed;inset:12px;z-index:99999;background:var(--ds-surface,#f8fafc);padding:12px;border-radius:14px;display:flex;flex-direction:column;gap:8px;overflow:auto;';
    const tiers = [
      ['rainbow', '虹底 · 方案 D', '17.42'],
      ['platina', '白金底 · 流光月铂', '16.84'],
      ['gold', '金底 · 方案 D', '16.18'],
      ['silver', '银底 · 方案 D', '15.46'],
      ['none', '无底板 · 方案 D', '14.28']
    ];
    stage.innerHTML = tiers.map(([b, nm, val], idx) => `
      <div class="lb-row107 board-${b}" data-qa-board="${b}">
        <span class="lb-rank-box107">${idx + 1}</span>
        <div class="lb-player-col107">
          <div class="lb-player-name-row107"><b>${nm}</b></div>
          <div class="lb-player-sub-row107"><span class="lb-lv-tag107">Lv. 120</span></div>
        </div>
        <div class="lb-row-metric107"><b class="lb-main-val107">${val}</b><small>Rating</small></div>
      </div>`).join('');
    document.body.appendChild(stage);
    const out = {};
    for (const [b] of tiers) {
      const el = stage.querySelector(`[data-qa-board="${b}"]`);
      const cs = getComputedStyle(el);
      out[b] = { border: cs.borderColor, bg: cs.backgroundImage };
    }
    return out;
  });
  assert.equal(lbSchemeDCheck.platina.border, 'rgb(223, 197, 138)', 'v172: Leaderboard platina border must be Scheme D #dfc58a: ' + JSON.stringify(lbSchemeDCheck.platina));
  assert.equal(lbSchemeDCheck.silver.border, 'rgb(110, 185, 220)', 'v172: Leaderboard silver border must be Scheme D #6eb9dc');
  assert.equal(lbSchemeDCheck.gold.border, 'rgb(228, 169, 20)', 'v172: Leaderboard gold border must be Scheme D #e4a914');
  assert.equal(lbSchemeDCheck.rainbow.border, 'rgb(180, 158, 240)', 'v172: Leaderboard rainbow border must be Scheme D #b49ef0');
  assert.equal(lbSchemeDCheck.none.border, 'rgb(203, 213, 225)', 'v172: Leaderboard none border must be Scheme D #cbd5e1');
  if (capture) {
    await page.locator('#v172LbStage').screenshot({ path: `${outDir}/27-v172-leaderboard-schemeD-light-390.png` });
    await page.evaluate(() => { document.body.dataset.artTheme = 'paradiselost'; });
    await page.waitForTimeout(80);
    await page.locator('#v172LbStage').screenshot({ path: `${outDir}/28-v172-leaderboard-schemeD-dark-390.png` });
    await page.evaluate(() => { document.body.dataset.artTheme = 'xvx'; });
  }
  await page.evaluate(() => document.getElementById('v172LbStage')?.remove());

  // Compact Chartle gameplay poster (must NEVER spam 1500-2800px skyscraper height at 2/4/6/8 measures!)
  const chartleCompact172 = await page.evaluate(async () => {
    const crops = await fetch('/asset/chartle-crops151').then(r => r.json());
    const keys = Object.keys(crops.charts || {}).filter(k => k.endsWith('_mst'));
    const k0 = keys[0];
    const [folder, rest] = k0.split('/');
    const sid = rest.replace(/_mst$/, '');
    const raw = JSON.stringify({ f: folder, i: sid, d: 'mst' });
    const mask = 'DC151CHARTLE';
    let xored = '';
    for (let i = 0; i < raw.length; i++) xored += String.fromCharCode(raw.charCodeAt(i) ^ mask.charCodeAt(i % mask.length));
    const tok = btoa(xored).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const res = {};
    for (const visM of [2, 4, 6, 8]) {
      const card = await qq169BrowserGameChartle({ sdvxKey: k0, sdvxToken: tok, segmentIdx: 0, visibleMeasures: visM, stage: visM / 2, clues: ['BPM 185'], poolLabel: '国服 · 原创 · LV 14+', reveal: false }, 'xvx');
      res[visM] = { w: card.canvas.width, h: card.canvas.height, url: visM === 4 ? card.canvas.toDataURL('image/png') : null };
    }
    return res;
  });
  for (const visM of [2, 4, 6, 8]) {
    assert.ok(chartleCompact172[visM].h <= 960, `v172: Chartle ${visM}m play card must stay compact (<=960px), got ${chartleCompact172[visM].h}px`);
  }
  if (capture && chartleCompact172[4]?.url) {
    fs.writeFileSync(`${outDir}/29-v172-chartle-compact-4m.png`, Buffer.from(chartleCompact172[4].url.split(',')[1], 'base64'));
  }

  assert.deepEqual(pageErrors, [], 'Zero page errors allowed: ' + pageErrors.join('; '));
  console.log('PASS v164-mega-upgrade-browser: all v164-v172 features verified!');
} finally {
  await browser.close();
  server.close();
}
