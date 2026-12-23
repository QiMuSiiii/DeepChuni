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
  await page.waitForSelector('#shareExportFittedToggle209');
  await page.click('#shareExportFittedToggle209');
  await page.waitForFunction(() => {
    const img = document.querySelector('#shareExportPreview img');
    const st = document.querySelector('#shareExportDialog')?.dataset.exportResult || '';
    return img && img.naturalWidth > 800 && /PNG/.test(st);
  }, { timeout: 20000 });
  const ctDesktopUI = await page.evaluate(() => {
    const ctrl = document.querySelector('#shareExportDialog .share-export-controls');
    const footer = ctrl.querySelector('.export-const-footer187');
    const toggles = footer.querySelector('.export-footer-toggles209');
    const actions = footer.querySelector('.export-actions-row108');
    const pill = document.querySelector('#shareExportFittedToggle209')?.checked ? '拟合' : '';
    const img = document.querySelector('#shareExportPreview img');
    return {
      ctrlH: Math.round(ctrl.getBoundingClientRect().height),
      footerH: Math.round(footer.getBoundingClientRect().height),
      sameFooterRow: Math.abs(toggles.getBoundingClientRect().top - actions.getBoundingClientRect().top) < 8,
      overflow: ctrl.scrollWidth > ctrl.clientWidth + 2,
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
  await page.waitForSelector('#shareExportFittedToggle209');
  await page.click('#shareExportFittedToggle209');
  await page.waitForFunction(() => {
    const img = document.querySelector('#shareExportPreview img');
    const st = document.querySelector('#shareExportDialog')?.dataset.exportResult || '';
    return img && img.naturalWidth > 800 && /PNG/.test(st);
  }, { timeout: 20000 });
  const lvDesktopUI = await page.evaluate(() => {
    const ctrl = document.querySelector('#shareExportDialog .share-export-controls');
    const footer = ctrl.querySelector('.export-const-footer187');
    const toggles = footer.querySelector('.export-footer-toggles209');
    const actions = footer.querySelector('.export-actions-row108');
    const diffBar = ctrl.querySelector('.export-diff-filter143');
    const img = document.querySelector('#shareExportPreview img');
    return {
      ctrlH: Math.round(ctrl.getBoundingClientRect().height),
      diffH: Math.round(diffBar.getBoundingClientRect().height),
      footerH: Math.round(footer.getBoundingClientRect().height),
      sameFooterRow: Math.abs(toggles.getBoundingClientRect().top - actions.getBoundingClientRect().top) < 8,
      overflow: ctrl.scrollWidth > ctrl.clientWidth + 2,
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
  await page.waitForSelector('#shareExportFittedToggle209');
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

  assert.equal(errors.length, 0, 'Zero page errors: ' + errors.join('; '));
  console.log('\nALL v209 BROWSER & FITTED SHEET CHECKS PASSED!');
} finally {
  await browser.close();
  server.close();
}
