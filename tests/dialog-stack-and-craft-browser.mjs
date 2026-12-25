// Stage 2 regression tests: CSS @layer cascade contract, CJK/JA/tabular typography,
// unified DialogStack (stacking, layered Esc, drag-out-safe backdrop), toolbar alignment,
// and anti-over-cardification craft checks.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';

const server = await previewServer();
const browser = await chromium.launch({
  channel: process.env.CHROMIUM_CHANNEL || (process.platform === 'win32' ? 'chrome' : undefined),
  headless: true,
});

try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));

  await page.goto(server.url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => typeof current !== 'undefined' && current && queryCatalog && !queryBusy, { timeout: 15000 });

  // 1. CSS @layer & global typography craft
  const typo = await page.evaluate(async () => {
    const cssLink = document.querySelector('link[href^="/app.css"]');
    const cssText = cssLink ? await (await fetch(cssLink.href)).text() : '';
    const htmlSt = getComputedStyle(document.documentElement);
    const bodySt = getComputedStyle(document.body);
    const rt = document.querySelector('.player-home .profile-rating > .rating-tone');
    const op = document.querySelector('.player-home .compact-op > strong');
    return {
      hasLayerOrder: cssText.startsWith('@layer boot,field-visibility,mobile-filter-underlay,chart-history-credit,legacy,tokens,base,components,themes,utilities;'),
      hasUiSystemLayer: /@layer\s+components\s*\{/.test(cssText),
      fontSynthWeight: htmlSt.fontSynthesisWeight,
      jaFont: bodySt.getPropertyValue('--ja-font').trim(),
      monoFont: bodySt.getPropertyValue('--mono-font').trim(),
      rtNum: rt ? getComputedStyle(rt).fontVariantNumeric : '',
      opNum: op ? getComputedStyle(op).fontVariantNumeric : '',
      hasDialogStack: typeof window.DialogStack === 'object' && typeof window.DialogStack.open === 'function',
    };
  });
  assert.equal(typo.hasLayerOrder, true, '/app.css must declare canonical @layer order');
  assert.equal(typo.hasUiSystemLayer, true, '/app.css must include @layer components from ui-system.css');
  assert.equal(typo.fontSynthWeight, 'none', 'html must enforce font-synthesis: none');
  assert.ok(typo.jaFont.length > 0, '--ja-font must be defined');
  assert.ok(typo.monoFont.length > 0, '--mono-font must be defined');
  assert.ok(!typo.rtNum.includes('proportional-nums'), `Hero rating must not force proportional-nums: ${typo.rtNum}`);
  assert.ok(!typo.opNum.includes('proportional-nums'), `Hero OP must not force proportional-nums: ${typo.opNum}`);
  assert.equal(typo.hasDialogStack, true, 'window.DialogStack must be exposed');

  // 2. DialogStack: parent stays open when opening child + drag-out safety + layered Esc
  const openIds = () => page.evaluate(() => [...document.querySelectorAll('dialog[open]')].map((d) => d.id));

  // 2a. #accountsDialog -> #addAccountBtn -> #siteAccountDialog (guest) keeps #accountsDialog open
  await page.click('#accountsBtn');
  await page.locator('#accountsDialog[open]').waitFor();
  await page.click('#addAccountBtn');
  await page.locator('#siteAccountDialog[open]').waitFor();
  assert.deepEqual((await openIds()).sort(), ['accountsDialog', 'siteAccountDialog'], 'Parent #accountsDialog must remain open underneath child dialog');

  // Drag-out test: pointerdown inside #siteAccountDialog, pointerup outside -> must NOT close
  const box = await page.locator('#siteAccountDialog').boundingBox();
  assert.ok(box && box.width > 100, 'siteAccountDialog bounding box visible');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(Math.max(4, box.x - 40), Math.max(4, box.y - 20));
  await page.mouse.up();
  await page.waitForTimeout(80);
  assert.ok((await openIds()).includes('siteAccountDialog'), 'Dragging text selection from inside dialog to backdrop must NOT close dialog');

  // Pressing Escape closes ONLY top dialog (#siteAccountDialog), returning to #accountsDialog
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.getElementById('siteAccountDialog')?.open);
  assert.deepEqual(await openIds(), ['accountsDialog'], 'Escape must close only topmost dialog and return to #accountsDialog');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.getElementById('accountsDialog')?.open);

  // 2b. #toolboxDialog -> #recommendDialog -> open <details id="adviceOptions93"> -> Esc peels details first, then recommendDialog, keeping toolboxDialog
  await page.evaluate(() => openToolboxDialog());
  await page.locator('#toolboxDialog[open]').waitFor();
  await page.locator('#toolboxDialog [data-toolbox-id="op"]').click();
  await page.locator('#recommendDialog[open]').waitFor({ timeout: 10000 });
  assert.deepEqual((await openIds()).sort(), ['recommendDialog', 'toolboxDialog'], '#toolboxDialog must stay open under #recommendDialog');

  const detailsOpenBefore = await page.evaluate(() => {
    const det = document.querySelector('#recommendDialog details');
    if (det) det.open = true;
    return Boolean(det?.open);
  });
  if (detailsOpenBefore) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(80);
    const afterFirstEsc = await page.evaluate(() => ({
      detailsOpen: Boolean(document.querySelector('#recommendDialog details')?.open),
      recOpen: Boolean(document.getElementById('recommendDialog')?.open),
    }));
    assert.equal(afterFirstEsc.detailsOpen, false, 'First Escape must peel open <details> inside #recommendDialog');
    assert.equal(afterFirstEsc.recOpen, true, 'First Escape must keep #recommendDialog open');
  }
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.getElementById('recommendDialog')?.open);
  assert.deepEqual(await openIds(), ['toolboxDialog'], 'Second Escape must close #recommendDialog and return to #toolboxDialog');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.getElementById('toolboxDialog')?.open);

  // 3. Records tab: lang="ja" on Japanese song titles + toolbar height alignment
  await page.click('.tab[data-tab="records"]');
  await page.waitForSelector('#cards .scorecard', { timeout: 10000 });
  const recordsCraft = await page.evaluate(() => {
    const jaNodes = document.querySelectorAll('#cards [lang="ja"]');
    const firstJa = jaNodes[0];
    const seg = document.querySelector('#recordsTools .record-segments');
    const metric = document.getElementById('cardMetric');
    const search = document.getElementById('searchInput');
    const opInv = document.getElementById('quickOpInversionBtn146');
    const listHead = document.getElementById('listHeader');
    return {
      jaCount: jaNodes.length,
      jaFontApplied: firstJa ? /Hiragino|Yu Gothic|Meiryo|Noto Sans JP/i.test(getComputedStyle(firstJa).fontFamily) : false,
      segH: seg ? Math.round(seg.getBoundingClientRect().height) : 0,
      metricH: metric ? Math.round(metric.getBoundingClientRect().height) : 0,
      searchH: search ? Math.round(search.getBoundingClientRect().height) : 0,
      opInvH: opInv ? Math.round(opInv.getBoundingClientRect().height) : 0,
      listHeadBg: listHead ? getComputedStyle(listHead).backgroundColor : '',
    };
  });
  assert.ok(recordsCraft.jaCount > 0, 'Records cards must apply lang="ja" to Japanese song titles');
  assert.equal(recordsCraft.jaFontApplied, true, '[lang="ja"] elements must resolve to Japanese font stack');
  assert.ok(Math.abs(recordsCraft.segH - recordsCraft.metricH) <= 4, `#recordsTools .record-segments (${recordsCraft.segH}px) and #cardMetric (${recordsCraft.metricH}px) must align within 4px`);
  assert.ok(Math.abs(recordsCraft.searchH - recordsCraft.opInvH) <= 4, `#searchInput (${recordsCraft.searchH}px) and #quickOpInversionBtn146 (${recordsCraft.opInvH}px) must align within 4px`);

  // 4. Calculator & Sidebar anti-over-cardification checks
  await page.click('.tab[data-tab="calculator"]');
  await page.waitForSelector('#calculatorPage:not([hidden])', { timeout: 5000 });
  const craftChecks = await page.evaluate(() => {
    const calcPage = document.getElementById('calculatorPage');
    const calcRes = document.querySelector('#calculatorPage .calcresult');
    const sqStat = document.querySelector('.sidebar .sq-stat');
    const partnerChip = document.getElementById('partnerMetaChip');
    return {
      calcPageBg: calcPage ? getComputedStyle(calcPage).backgroundColor : '',
      calcPageBorder: calcPage ? parseFloat(getComputedStyle(calcPage).borderTopWidth) : 99,
      calcResBorder: calcRes ? parseFloat(getComputedStyle(calcRes).borderTopWidth) : 99,
      sqStatBorder: sqStat ? parseFloat(getComputedStyle(sqStat).borderTopWidth) : 99,
      partnerChipBorder: partnerChip ? parseFloat(getComputedStyle(partnerChip).borderTopWidth) : 99,
    };
  });
  assert.ok(craftChecks.calcPageBorder > 0, '#calculatorPage must render the unified outer card shell around .calc-workbench-head and .calcpanel cards');
  assert.equal(craftChecks.calcResBorder, 0, '.calcresult hero figure must not be boxed inside a bordered pill');
  assert.equal(craftChecks.sqStatBorder, 0, '.sidebar .sq-stat must be flattened without individual box borders');
  assert.equal(craftChecks.partnerChipBorder, 0, '#partnerMetaChip static hint must not look like a bordered button');

  // The control that merges several sources is named, and says what the choice does.
  assert.equal(await page.evaluate(() => document.querySelector('#mergeControlWrap105 > span')?.textContent), '多个数据源');
  assert.match(await page.evaluate(() => document.querySelector('#mergeControlWrap105').title), /数据源/);
  // It looks like the library and version controls beside it, with no box of its own, in both skins and with motion off.
  for (const [style, width] of [['classic', 1440], ['classic', 375], ['clean', 1440], ['clean', 375]]) {
    await page.setViewportSize({ width, height: 900 });
    const looks = await page.evaluate((name) => {
      window.DeepChuniCleanUI174.setStyle(name);
      document.body.classList.add('lowmotion');
      goto('records');
      const bar = document.querySelector('#v105ScopeBar'), wrap = document.querySelector('#mergeControlWrap105'), fold = document.querySelector('#recordsOptions88');
      if (fold) fold.open = true;
      bar.hidden = wrap.hidden = false;
      bar.classList.remove('is-single-source114');
      const height = (sel) => document.querySelector(sel).offsetHeight, size = (e) => getComputedStyle(e).fontSize;
      const plain = (e) => { const c = getComputedStyle(e); return [c.backgroundColor, c.backgroundImage, c.boxShadow, c.borderTopWidth].join(); };
      const out = { height: height('#mergeStrategy105') - height('#libraryRegion'), size: [size(wrap), size(document.querySelector('#libraryRegion').closest('label'))], bar: plain(bar), wrap: plain(wrap) };
      wrap.hidden = true;
      bar.classList.add('is-single-source114');
      return out;
    }, style);
    const none = 'rgba(0, 0, 0, 0),none,none,0px';
    assert.deepEqual([looks.height, looks.bar, looks.wrap], [0, none, none], `${style} ${width}px`);
    assert.equal(looks.size[0], looks.size[1], `${style} ${width}px: names in one size`);
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => { window.DeepChuniCleanUI174.setStyle('classic'); document.body.classList.remove('lowmotion'); });

  // 5. Visual regression guards: single-source #mergeControlWrap105 hidden on desktop,
  // PARADISE LOST --glass-pill dark, and Clean Dark calculator zero mint-green bleed.
  await page.click('.tab[data-tab="profile"]');
  const mergeDisp = await page.evaluate(() => {
    const el = document.getElementById('mergeControlWrap105');
    return el ? getComputedStyle(el).display : 'none';
  });
  assert.equal(mergeDisp, 'none', 'Single-source guest desktop must hide #mergeControlWrap105');

  await page.evaluate(() => {
    window.DeepChuniCleanUI174.setStyle('classic');
    document.body.dataset.artTheme = 'paradiselost';
  });
  await page.waitForTimeout(80);
  const plGlassPill = await page.evaluate(() => getComputedStyle(document.body).getPropertyValue('--glass-pill').trim());
  assert.ok(/rgba\((2\d|3\d|1\d),/.test(plGlassPill), `PARADISE LOST --glass-pill must stay dark smoked obsidian, got ${plGlassPill}`);

  await page.evaluate(async () => {
    window.DeepChuniCleanUI174.setStyle('clean');
    window.DeepChuniCleanUI174.setScheme('dark');
    await ensureCss198('clean', 'cleanUiCss198');
    document.querySelector('.tab[data-tab="calculator"]')?.click();
  });
  await page.waitForTimeout(100);
  const cleanDarkChecks = await page.evaluate(() => {
    const calc = document.getElementById('calcResult');
    const footerLink = document.querySelector('.footer-actions a');
    return {
      calcColor: calc ? getComputedStyle(calc).color : '',
      footerLinkColor: footerLink ? getComputedStyle(footerLink).color : '',
      footerLinkBg: footerLink ? getComputedStyle(footerLink).backgroundColor : '',
    };
  });
  assert.notEqual(cleanDarkChecks.calcColor, 'rgb(110, 252, 208)', 'Clean Dark #calcResult must not bleed paradiselost #6efcd0 mint-green');
  assert.notEqual(cleanDarkChecks.calcColor, 'rgb(52, 245, 181)', 'Clean Dark #calcResult must not bleed paradiselost #34f5b5 mint-green');
  assert.notEqual(cleanDarkChecks.footerLinkColor, 'rgb(89, 82, 96)', 'Clean Dark footer link must not inherit dark #595260 from upgrade17.css');

  // Right-click on backdrop must NOT close dialog
  await page.evaluate(() => { window.DeepChuniCleanUI174.setStyle('classic'); document.body.dataset.artTheme = 'xvx'; });
  await page.click('#accountsBtn');
  await page.locator('#accountsDialog[open]').waitFor();
  const abox = await page.locator('#accountsDialog').boundingBox();
  await page.mouse.click(Math.max(4, abox.x - 30), Math.max(4, abox.y - 20), { button: 'right' });
  await page.waitForTimeout(80);
  assert.ok((await openIds()).includes('accountsDialog'), 'Right-click on backdrop must NOT dismiss topmost dialog');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.getElementById('accountsDialog')?.open);

  // Every dialog has a name for screen readers: its heading, also when it changes or is built later.
  for (const [open, name] of [
    [() => show('appearanceDialog'), '外观设置'], [() => show('accountsDialog'), '我的档案'], [() => openToolboxDialog(), '工具箱'],
    [() => manualScoreEditor(), '手动录入成绩'], [() => detail(rows[0]), null]
  ]) {
    await page.evaluate(open);
    const expected = name ?? await page.locator('#detailTitle').textContent();
    await page.getByRole('dialog', { name: expected, exact: true }).waitFor();
    await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
  }

  assert.deepEqual(pageErrors, [], 'Zero page errors: ' + pageErrors.join('; '));
  console.log('PASS dialog-stack-and-craft-browser:', { typo, recordsCraft, craftChecks, mergeDisp, cleanDarkChecks });
} finally {
  await browser.close();
  await server.close();
}
