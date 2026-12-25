import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { chromium } from 'playwright';

const root = process.cwd();
const { default: worker } = await import('../dist/server/index.js');

const CHROME_PATH = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'
].find(p => fs.existsSync(p));

// Start lightweight local server backed by built Worker
const pubDir = path.join(root, 'deploy/cloudflare/public');
const mockAssets = {
  async fetch(req) {
    const u = new URL(req.url);
    const fp = path.join(pubDir, decodeURIComponent(u.pathname).replace(/^\/+/, ''));
    if (fs.existsSync(fp) && fs.statSync(fp).isFile()) {
      const ext = path.extname(fp).toLowerCase();
      const ct = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' }[ext] || 'application/octet-stream';
      return new Response(fs.readFileSync(fp), { headers: { 'Content-Type': ct } });
    }
    return new Response('Not found', { status: 404 });
  }
};

const env = { ASSETS: mockAssets, PUBLIC_ORIGIN: 'http://127.0.0.1' };
const server = http.createServer(async (req, res) => {
  try {
    const url = 'http://127.0.0.1:' + server.address().port + req.url;
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = chunks.length ? Buffer.concat(chunks) : undefined;
    const webReq = new Request(url, { method: req.method, headers: req.headers, body });
    const webRes = await worker.fetch(webReq, { ...env, PUBLIC_ORIGIN: 'http://127.0.0.1:' + server.address().port }, { waitUntil: () => {} });
    res.writeHead(webRes.status, Object.fromEntries(webRes.headers.entries()));
    const ab = await webRes.arrayBuffer();
    res.end(Buffer.from(ab));
  } catch (e) {
    res.writeHead(500);
    res.end(String(e));
  }
});

await new Promise(r => server.listen(0, '127.0.0.1', r));
const baseUrl = 'http://127.0.0.1:' + server.address().port;

const browser = await chromium.launch({ ...(CHROME_PATH ? { executablePath: CHROME_PATH } : { channel: 'chrome' }), headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));

  await page.goto(baseUrl + '/', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => typeof window.openShareExport === 'function' && typeof window.ensureChunk198 === 'function');
  await page.evaluate(()=>ensureChunk198('export')); // 导出模型随 /chunks/export.js 按需加载

  // 1. Verify all 19 user-reported WE #8xxx IDs resolve title, kanji, star, origin_id, and buildWERows142 produces zero "WORLD'S END #"
  const weCheck = await page.evaluate(() => {
    const ids = [8108,8136,8144,8201,8203,8230,8231,8235,8242,8255,8256,8258,8261,8269,8273,8284,8285,8288,8302];
    const metas = ids.map(id => fittedWeMeta209(id));
    const fakeScores = ids.map(id => ({ id, level_index: 5, score: 1005000, level: 'WE' }));
    const built = buildWERows142(charts, fakeScores, false);
    const builtMap = new Map(built.map(r => [r.id, r]));
    const rows = ids.map(id => {
      const r = builtMap.get(id);
      return { id, title: r?.title, level: r?.level, kanji: r?.kanji, star: r?.star, jacket: r?.jacket, origin_id: r?.origin_id };
    });
    return { metaCount: metas.filter(Boolean).length, rows };
  });
  assert.equal(weCheck.metaCount, 19, 'All 19 screenshot WE IDs must resolve in fittedWeMeta209');
  for (const r of weCheck.rows) {
    assert.ok(r.title && !r.title.startsWith("WORLD'S END #"), `WE #${r.id} title resolved: ${r.title}`);
    assert.ok(r.kanji && r.star >= 1 && r.star <= 5, `WE #${r.id} kanji/star resolved: ${r.level}`);
    assert.ok(r.origin_id && r.origin_id < 8000 && r.jacket === r.origin_id, `WE #${r.id} jacket points to origin song: ${r.jacket}`);
  }
  console.log('1. WE #8xxx resolution check PASS (19/19 titles, kanji☆star & origin jackets):', weCheck.rows.slice(0, 3));

  // 2. Verify Fitted Constant Table & Fitted Score List 0.1 grouping + left-to-right 2nd decimal descending order
  await page.evaluate(()=>ensureChunk198('export')); // 导出模型随 /chunks/export.js 按需加载
  const fitOrderCheck = await page.evaluate(() => {
    const allRows = analysisRows();
    const ct = constTableSelection126(allRows, '15', { fittedMode: 'hyb' });
    const lv = levelExportSelection99(allRows, '15', { fittedMode: 'hyb' });
    const ctRange = constTableSelection126(allRows, 'const-range', { fittedMode: 'hyb', constRange: { min: 15.0, max: 15.2 } });
    const checkGroups = groups => {
      const groupKeys = groups.map(g => g.constant);
      const groupsDesc = groupKeys.every((k, i) => i === 0 || Number(groupKeys[i - 1]) > Number(k));
      const allSorted2ndDec = groups.every(g => {
        const b = Number(g.constant);
        return g.rows.every((r, idx) => {
          const inBucket = Math.floor(r.fittedConstant * 10 + 1e-6) / 10 === b;
          const descOk = idx === 0 || g.rows[idx - 1].fittedConstant >= r.fittedConstant - 1e-9;
          return inBucket && descOk;
        });
      });
      return { count: groups.length, groupKeys, groupsDesc, allSorted2ndDec, sample: groups[groups.length - 1]?.rows.slice(0, 6).map(r => r.fittedConstant.toFixed(2)) };
    };
    return { ct: checkGroups(ct.groups), lv: checkGroups(lv.groups), ctRange: checkGroups(ctRange.groups) };
  });
  assert.ok(fitOrderCheck.ct.count >= 4 && fitOrderCheck.ct.groupsDesc && fitOrderCheck.ct.allSorted2ndDec, 'Fitted const-table grouped by 0.1 and sorted .x9->.x0: ' + JSON.stringify(fitOrderCheck.ct));
  assert.ok(fitOrderCheck.lv.count >= 4 && fitOrderCheck.lv.groupsDesc && fitOrderCheck.lv.allSorted2ndDec, 'Fitted level score-list grouped by 0.1 and sorted .x9->.x0: ' + JSON.stringify(fitOrderCheck.lv));
  assert.deepEqual(fitOrderCheck.ctRange.groupKeys, ['15.2', '15.1', '15.0'], 'Fitted range 15.0-15.2 yields exact 15.2, 15.1, 15.0 groups');
  console.log('2. Fitted 0.1 grouping + 2nd-decimal sorting PASS:', fitOrderCheck.ct.sample);

  // 3. Desktop UI check: Constant Table dialog & Score List dialog (compact, ZERO ugly wraps, fitted toggle renders real PNG!)
  await page.evaluate(() => openShareExport('const-table', { level: '15' }));
  await page.waitForSelector('#shareExportFittedToggle209', { state: 'attached' });
  await page.locator('#shareExportMore').evaluate((d) => { d.open = true; });
  await page.click('#shareExportFittedToggle209');
  await page.waitForFunction(() => {
    const img = document.querySelector('#shareExportPreview img');
    const st = document.querySelector('#shareExportDialog')?.dataset.exportResult || '';
    return img && img.naturalWidth > 800 && /PNG/.test(st);
  }, { timeout: 20000 });
  const ctDesktopUI = await page.evaluate(() => {
    const ctrl = document.querySelector('#shareExportDialog .share-export-controls');
    const more = ctrl.querySelector('#shareExportMore');
    const overflowOpen = ctrl.scrollWidth > ctrl.clientWidth + 2;
    more.open = false;
    const footer = ctrl.querySelector('.export-const-footer187');
    const toggles = more.querySelector('summary');
    const actions = footer.querySelector('.export-actions-row108');
    const pill = document.querySelector('#shareExportFittedToggle209')?.checked ? '拟合' : '';
    const img = document.querySelector('#shareExportPreview img');
    return {
      ctrlH: Math.round(ctrl.getBoundingClientRect().height),
      footerH: Math.round(footer.getBoundingClientRect().height),
      sameFooterRow: Math.abs(toggles.getBoundingClientRect().top - actions.getBoundingClientRect().top) < 8,
      overflow: overflowOpen || ctrl.scrollWidth > ctrl.clientWidth + 2,
      pill,
      imgW: img?.naturalWidth,
      imgH: img?.naturalHeight
    };
  });
  assert.ok(ctDesktopUI.sameFooterRow, 'Constant Table desktop footer toggles + actions stay on ONE single row: ' + JSON.stringify(ctDesktopUI));
  assert.ok(!ctDesktopUI.overflow && ctDesktopUI.ctrlH <= 150, 'Constant Table desktop controls ultra-compact & 0 overflow: ' + JSON.stringify(ctDesktopUI));
  assert.ok(ctDesktopUI.pill.includes('拟合'), 'Constant Table fitted toggle is on: ' + ctDesktopUI.pill);
  console.log('3a. Constant Table Desktop UI + PNG PASS:', ctDesktopUI);
  await page.evaluate(() => document.querySelector('#shareExportDialog')?.close());

  // Score List desktop check
  await page.evaluate(() => openShareExport('level', { level: '15' }));
  await page.waitForSelector('#shareExportFittedToggle209', { state: 'attached' });
  await page.locator('#shareExportMore').evaluate((d) => { d.open = true; });
  await page.click('#shareExportFittedToggle209');
  await page.waitForFunction(() => {
    const img = document.querySelector('#shareExportPreview img');
    const st = document.querySelector('#shareExportDialog')?.dataset.exportResult || '';
    return img && img.naturalWidth > 800 && /PNG/.test(st);
  }, { timeout: 20000 });
  const lvDesktopUI = await page.evaluate(() => {
    const ctrl = document.querySelector('#shareExportDialog .share-export-controls');
    const more = ctrl.querySelector('#shareExportMore');
    const overflowOpen = ctrl.scrollWidth > ctrl.clientWidth + 2;
    more.open = false;
    const footer = ctrl.querySelector('.export-const-footer187');
    const toggles = more.querySelector('summary');
    const actions = footer.querySelector('.export-actions-row108');
    const diffBar = ctrl.querySelector('.export-diff-filter143');
    const img = document.querySelector('#shareExportPreview img');
    return {
      ctrlH: Math.round(ctrl.getBoundingClientRect().height),
      diffH: Math.round(diffBar.getBoundingClientRect().height),
      footerH: Math.round(footer.getBoundingClientRect().height),
      sameFooterRow: Math.abs(toggles.getBoundingClientRect().top - actions.getBoundingClientRect().top) < 8,
      overflow: overflowOpen || ctrl.scrollWidth > ctrl.clientWidth + 2,
      imgW: img?.naturalWidth,
      imgH: img?.naturalHeight
    };
  });
  assert.ok(lvDesktopUI.sameFooterRow && !lvDesktopUI.overflow && lvDesktopUI.diffH <= 46 && lvDesktopUI.ctrlH <= 200, 'Score List desktop controls ultra-compact & single-row footer: ' + JSON.stringify(lvDesktopUI));
  console.log('3b. Score List Desktop UI + PNG PASS:', lvDesktopUI);
  await page.evaluate(() => document.querySelector('#shareExportDialog')?.close());

  // 4. Mobile 390px UI check: zero horizontal overflow & crisp compact layout
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => openShareExport('const-table', { level: '15', fittedMode: 'hyb' }));
  await page.waitForSelector('#shareExportFittedToggle209', { state: 'attached' });
  const ctMobUI = await page.evaluate(() => {
    const dlg = document.querySelector('#shareExportDialog');
    const ctrl = dlg.querySelector('.share-export-controls');
    const toggles = ctrl.querySelector('.export-footer-toggles209');
    return {
      ctrlH: Math.round(ctrl.getBoundingClientRect().height),
      togglesH: Math.round(toggles.getBoundingClientRect().height),
      overflow: ctrl.scrollWidth > ctrl.clientWidth + 2 || dlg.scrollWidth > dlg.clientWidth + 2
    };
  });
  assert.ok(!ctMobUI.overflow && ctMobUI.togglesH <= 42, 'Mobile 390px Constant Table toggles single-line & 0 overflow: ' + JSON.stringify(ctMobUI));
  console.log('4. Mobile 390px Constant Table UI PASS:', ctMobUI);
  await page.evaluate(() => document.querySelector('#shareExportDialog')?.close());
  await page.setViewportSize({ width: 1440, height: 960 });

  // 1. Verify levelExportSelection99 opContribOnly filters out non-OP-contributing charts & computes exact opSummary
  const logicCheck = await page.evaluate(() => {
    const all = analysisRows();
    const allSel = levelExportSelection99(all, 'const-range', { constRange: { min: 14.5, max: 15.2 } });
    const opSel = levelExportSelection99(all, 'const-range', { constRange: { min: 14.5, max: 15.2 }, opContribOnly: true });
    return {
      allTotal: allSel.levelCounts.total,
      opTotal: opSel.levelCounts.total,
      opSummary: opSel.opSummary,
      label: opSel.label
    };
  });
  assert.ok(logicCheck.opTotal > 0 && logicCheck.opTotal < logicCheck.allTotal, 'opContribOnly strictly filters out non-OP charts: ' + JSON.stringify(logicCheck));
  assert.ok(logicCheck.opSummary && logicCheck.opSummary.max > 0 && logicCheck.opSummary.pct >= 0, 'opSummary computed accurately: ' + JSON.stringify(logicCheck.opSummary));
  console.log('1. OP-contributing chart filter & opSummary check PASS:', logicCheck);

  // 2. Desktop UI & PNG check: 导出 OP 进度长图 -> 指定定数范围 OP (14.5 - 15.2)
  await page.evaluate(() => openShareExport('op-report', { opMode: 'const-range', constMin: '14.5', constMax: '15.2' }));
  await page.waitForSelector('#shareExportOpRangeWrap213:not([hidden])');
  await page.waitForFunction(() => {
    const img = document.querySelector('#shareExportPreview img');
    const st = document.querySelector('#shareExportDialog')?.dataset.exportResult || '';
    return img && img.naturalWidth > 800 && /PNG/.test(st);
  }, { timeout: 25000 });
  const opRangeUI = await page.evaluate(() => {
    const ctrl = document.querySelector('#shareExportDialog .share-export-controls');
    const footer = ctrl.querySelector('.export-const-footer187');
    const actions = footer.querySelector('.export-actions-row108');
    const pill = document.querySelector('#shareExportDialog')?.dataset.exportResult || '';
    const img = document.querySelector('#shareExportPreview img');
    return {
      ctrlH: Math.round(ctrl.getBoundingClientRect().height),
      footerH: Math.round(footer.getBoundingClientRect().height),
      actionsH: Math.round(actions.getBoundingClientRect().height),
      overflow: ctrl.scrollWidth > ctrl.clientWidth + 2,
      pill,
      imgW: img?.naturalWidth,
      imgH: img?.naturalHeight
    };
  });
  assert.ok(!opRangeUI.overflow && opRangeUI.footerH <= 40 && opRangeUI.ctrlH <= 200, 'OP Report const-range desktop UI ultra-compact (incl. one-line multi-difficulty row) & 0 overflow: ' + JSON.stringify(opRangeUI));
  assert.ok(opRangeUI.pill.includes('14.5–15.2'), 'OP Report result shows range: ' + opRangeUI.pill);
  console.log('2. OP Progress Report const-range (14.5-15.2) Desktop UI + PNG PASS:', opRangeUI);
  await page.evaluate(() => document.querySelector('#shareExportDialog')?.close());

  // 3. Desktop UI & PNG check: 分数列表导出 -> 定数范围 14.5-15.2 + 仅计入 OP
  await page.evaluate(() => openShareExport('level', { constMin: '14.5', constMax: '15.2', opContribOnly: true }));
  await page.waitForSelector('#shareExportOpContrib213', { state: 'attached' });
  await page.waitForFunction(() => {
    const img = document.querySelector('#shareExportPreview img');
    const st = document.querySelector('#shareExportDialog')?.dataset.exportResult || '';
    return img && img.naturalWidth > 800 && /PNG/.test(st);
  }, { timeout: 25000 });
  const lvOpUI = await page.evaluate(() => {
    const ctrl = document.querySelector('#shareExportDialog .share-export-controls');
    const more = ctrl.querySelector('#shareExportMore');
    const overflowOpen = ctrl.scrollWidth > ctrl.clientWidth + 2;
    more.open = false;
    const footer = ctrl.querySelector('.export-const-footer187');
    const toggles = more.querySelector('summary');
    const actions = footer.querySelector('.export-actions-row108');
    const pill = document.querySelector('#shareExportOpContrib213')?.checked ? '计入 OP' : '';
    const img = document.querySelector('#shareExportPreview img');
    return {
      ctrlH: Math.round(ctrl.getBoundingClientRect().height),
      footerH: Math.round(footer.getBoundingClientRect().height),
      sameFooterRow: Math.abs(toggles.getBoundingClientRect().top - actions.getBoundingClientRect().top) < 8,
      overflow: overflowOpen || ctrl.scrollWidth > ctrl.clientWidth + 2,
      pill,
      imgW: img?.naturalWidth,
      imgH: img?.naturalHeight
    };
  });
  assert.ok(lvOpUI.sameFooterRow && !lvOpUI.overflow && lvOpUI.footerH <= 40 && lvOpUI.ctrlH <= 200, 'Score List OP-contrib desktop UI stays single-row footer & ultra-compact: ' + JSON.stringify(lvOpUI));
  assert.ok(lvOpUI.pill.includes('计入 OP'), 'Score List 计入 OP toggle is on: ' + lvOpUI.pill);
  console.log('3. Score List const-range + 仅计入 OP Desktop UI + PNG PASS:', lvOpUI);
  await page.evaluate(() => document.querySelector('#shareExportDialog')?.close());

  // 4. Mobile 390px check for BOTH op-report const-range AND level opContribOnly
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => openShareExport('level', { constMin: '14.5', constMax: '15.2', opContribOnly: true }));
  await page.waitForSelector('#shareExportOpContrib213', { state: 'attached' });
  const mobLv = await page.evaluate(() => {
    const dlg = document.querySelector('#shareExportDialog');
    const ctrl = dlg.querySelector('.share-export-controls');
    const toggles = ctrl.querySelector('.export-footer-toggles209');
    return { togglesH: Math.round(toggles.getBoundingClientRect().height), overflow: ctrl.scrollWidth > ctrl.clientWidth + 2 || dlg.scrollWidth > dlg.clientWidth + 2 };
  });
  // 加了「按定数分组」与定制名片后，手机上开关最多两行。
  assert.ok(!mobLv.overflow && mobLv.togglesH <= 70, 'Mobile 390px Score List toggles at most two rows & 0 overflow: ' + JSON.stringify(mobLv));
  await page.evaluate(() => document.querySelector('#shareExportDialog')?.close());

  await page.evaluate(() => openShareExport('op-report', { opMode: 'const-range', constMin: '14.5', constMax: '15.2' }));
  await page.waitForSelector('#shareExportOpRangeWrap213:not([hidden])');
  const mobOp = await page.evaluate(() => {
    const dlg = document.querySelector('#shareExportDialog');
    const ctrl = dlg.querySelector('.share-export-controls');
    return { ctrlH: Math.round(ctrl.getBoundingClientRect().height), overflow: ctrl.scrollWidth > ctrl.clientWidth + 2 || dlg.scrollWidth > dlg.clientWidth + 2 };
  });
  assert.ok(!mobOp.overflow, 'Mobile 390px OP Report 0 overflow: ' + JSON.stringify(mobOp));
  console.log('4. Mobile 390px compact layout checks PASS:', { mobLv, mobOp });
  await page.evaluate(() => document.querySelector('#shareExportDialog')?.close());

  // Fitted constants of WORLD'S END and removed charts, also by origin song or title.
  const weFitCheck = await page.evaluate(() => {
    const air = typeof fittedConstantEntry188 === 'function' ? fittedConstantEntry188(8087, 5) : null;
    const airOrigin = typeof fittedConstantEntry188 === 'function' ? fittedConstantEntry188(317, 5, { title: 'Air', kanji: '狂' }) : null;
    const gof = typeof fittedConstantEntry188 === 'function' ? fittedConstantEntry188(8196, 5) : null;
    const gofOrigin = typeof fittedConstantEntry188 === 'function' ? fittedConstantEntry188(63, 5, { title: 'Gate of Fate', kanji: '改' }) : null;
    const gofShiku = typeof fittedConstantEntry188 === 'function' ? fittedConstantEntry188(63, 5, { title: 'Gate of Fate', kanji: '敷' }) : null;
    const gofTitleOnly = typeof fittedConstantEntry188 === 'function' ? fittedConstantEntry188(99999, 5, { title: 'Gate of Fate', level: '改☆3' }) : null;
    const honnou = typeof fittedConstantEntry188 === 'function' ? fittedConstantEntry188(8229, 5) : null;
    const honnouOrigin = typeof fittedConstantEntry188 === 'function' ? fittedConstantEntry188(1033, 5, { title: '《本能》 ～ ReCoda', kanji: '半' }) : null;
    const fd = typeof fittedConstantEntry188 === 'function' ? fittedConstantEntry188(8026, 5) : null;
    const totalWe = Object.keys(FITTED_CONSTANTS188?.m || {}).filter(k => k.endsWith(':5')).length;
    const delTentai = typeof fittedConstantEntry188 === 'function' ? fittedConstantEntry188(0, 3) : null;
    const delRedoUlt = typeof fittedConstantEntry188 === 'function' ? fittedConstantEntry188(417, 4) : null;
    const delGodKnows = typeof fittedConstantEntry188 === 'function' ? fittedConstantEntry188(908, 3) : null;
    const delKenshi = typeof fittedConstantEntry188 === 'function' ? fittedConstantEntry188(2391, 3) : null;
    const qWe = typeof fittedB50QualityStats189 === 'function'
      ? fittedB50QualityStats189([
          { level_index: 3, fittedDelta: 0.20, rating: 17.5 },
          { level_index: 5, fittedDelta: null, rating: 17.8 },
          { level_index: 3, deleted: true, fittedDelta: null, rating: 16.5 }
        ], [], 3, 25000)
      : null;
    const souzou = typeof fittedConstantEntry188 === 'function' ? fittedConstantEntry188(2461, 3) : null;
    const inori = typeof fittedConstantEntry188 === 'function' ? fittedConstantEntry188(1086, 3) : null;
    const daat = typeof fittedConstantEntry188 === 'function' ? fittedConstantEntry188(2241, 3) : null;
    const demoWePlayed = (typeof rows !== 'undefined' ? rows : []).filter(r => r.level_index === 5 && r.played && Number.isInteger(r.score)).length;
    return { air, airOrigin, gof, gofOrigin, gofShiku, gofTitleOnly, honnou, honnouOrigin, fd, delTentai, delRedoUlt, delGodKnows, delKenshi, souzou, inori, daat, demoWePlayed, totalWe, totalCount: FITTED_CONSTANTS188?.count || 0, qWe };
  });
  console.log('Legacy WE, Deleted & v207 check:', JSON.stringify(weFitCheck));
  assert.ok(weFitCheck.totalWe >= 167, 'At least 167 WE charts in primary map');
  assert.ok(weFitCheck.totalCount >= 2651, 'At least 2,651 total fitted entries incl. 286 deleted charts');
  assert.equal(weFitCheck.souzou?.extOnly, false, '2461:3 《創造》 MUST have site data (extOnly=false)!');
  assert.ok(Math.abs((weFitCheck.souzou?.site ?? NaN) - 15.12) <= 0.05, '2461:3 《創造》 site=15.12');
  assert.equal(weFitCheck.inori?.extOnly, false, '1086:3 祈 MUST have site data (extOnly=false)!');
  assert.equal(weFitCheck.daat?.extOnly, false, "2241:3 DA'AT MUST have site data (extOnly=false)!");
  assert.ok(weFitCheck.demoWePlayed >= 40, 'Demo account has WE play scores: ' + weFitCheck.demoWePlayed);
  assert.ok(Math.abs((weFitCheck.air?.hyb ?? NaN) - 15.25) <= 0.05, '8087 Air WE = 15.25');
  assert.ok(Math.abs((weFitCheck.airOrigin?.hyb ?? NaN) - 15.25) <= 0.05, 'origin 317 Air WE = 15.25');
  assert.ok(Math.abs((weFitCheck.gof?.hyb ?? NaN) - 15.12) <= 0.05, '8196 Gate of Fate WE = 15.12');
  assert.ok(Math.abs((weFitCheck.gofOrigin?.hyb ?? NaN) - 15.12) <= 0.05, 'origin 63 Gate of Fate [改] = 15.12');
  assert.ok(weFitCheck.gofShiku && weFitCheck.gofShiku.hyb >= 15.3, 'origin 63 Gate of Fate [敷] resolved');
  assert.ok(Math.abs((weFitCheck.gofTitleOnly?.hyb ?? NaN) - 15.12) <= 0.05, 'title-only Gate of Fate [改☆3] resolved');
  assert.ok(Math.abs((weFitCheck.honnou?.hyb ?? NaN) - 15.16) <= 0.05, '8229 本能 WE = 15.16');
  assert.ok(Math.abs((weFitCheck.honnouOrigin?.hyb ?? NaN) - 15.16) <= 0.05, 'origin 1033 本能 WE = 15.16');
  assert.ok(weFitCheck.fd && weFitCheck.fd.hyb > 15.5, 'Active WE 8026 FREEDOM DiVE preserved');
  assert.ok(weFitCheck.delTentai && weFitCheck.delTentai.hyb >= 8.8 && weFitCheck.delTentai.hyb <= 9.5, 'Deleted 0:3 天体観測 D1-fitted: ' + weFitCheck.delTentai?.hyb);
  assert.ok(weFitCheck.delRedoUlt && weFitCheck.delRedoUlt.hyb >= 13.3 && weFitCheck.delRedoUlt.hyb <= 14.0, 'Deleted 417:4 Redo ULT D1-fitted: ' + weFitCheck.delRedoUlt?.hyb);
  assert.ok(weFitCheck.delGodKnows && weFitCheck.delGodKnows.hyb >= 12.1 && weFitCheck.delGodKnows.hyb <= 12.8, 'Deleted 908:3 God knows... D1-fitted: ' + weFitCheck.delGodKnows?.hyb);
  // Frozen in src/fitted-deleted-frozen221.json since v221 (hyb 1478).
  assert.ok(Math.abs((weFitCheck.delKenshi?.hyb ?? NaN) - 14.78) <= 0.05, 'Deleted 2391:3 刃渡り2億センチ D1-fitted (frozen 14.78): ' + weFitCheck.delKenshi?.hyb);
  assert.equal(weFitCheck.qWe?.we, 1, 'WE separated into dedicated 终末 bucket');
  assert.equal(weFitCheck.qWe?.del, 1, 'Deleted song separated into dedicated 删曲 bucket (no dry/water)');
  assert.equal(weFitCheck.qWe?.dry, 1, 'Only non-WE non-deleted regular chart counted in dry');

  assert.deepEqual(errors, []);
  console.log('PASS export-fitted-range-browser: fitted grouping, constant ranges, compact one-line controls, WORLD\'S END and removed charts.');
} finally {
  await browser.close();
  server.close();
}
