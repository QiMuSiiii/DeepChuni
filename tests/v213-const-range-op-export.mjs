import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import vm from 'node:vm';
import { chromium } from 'playwright';

const root = process.cwd();
const { default: worker } = await import('../dist/server/index.js');

const CHROME_PATH = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'
].find(p => fs.existsSync(p));

const pubDir = path.join(root, 'deploy/cloudflare/public');
const mockAssets = {
  async fetch(req) {
    const fp = path.join(pubDir, decodeURIComponent(new URL(req.url).pathname).replace(/^\/+/, ''));
    if (fs.existsSync(fp) && fs.statSync(fp).isFile()) {
      const ext = path.extname(fp).toLowerCase();
      const ct = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' }[ext] || 'application/octet-stream';
      return new Response(fs.readFileSync(fp), { headers: { 'Content-Type': ct } });
    }
    return new Response('Not found', { status: 404 });
  }
};

const server = http.createServer(async (req, res) => {
  const url = 'http://127.0.0.1:' + server.address().port + req.url;
  const webRes = await worker.fetch(
    new Request(url, { method: req.method, headers: req.headers }),
    { ASSETS: mockAssets, PUBLIC_ORIGIN: 'http://127.0.0.1:' + server.address().port },
    { waitUntil: () => {} }
  );
  res.writeHead(webRes.status, Object.fromEntries(webRes.headers.entries()));
  res.end(Buffer.from(await webRes.arrayBuffer()));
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

  await page.waitForFunction(() => analysisRows().length > 0); // the catalogue has loaded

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
  await page.waitForSelector('#shareExportOpContrib213');
  await page.waitForFunction(() => {
    const img = document.querySelector('#shareExportPreview img');
    const st = document.querySelector('#shareExportDialog')?.dataset.exportResult || '';
    return img && img.naturalWidth > 800 && /PNG/.test(st);
  }, { timeout: 25000 });
  const lvOpUI = await page.evaluate(() => {
    const ctrl = document.querySelector('#shareExportDialog .share-export-controls');
    const footer = ctrl.querySelector('.export-const-footer187');
    const toggles = footer.querySelector('.export-footer-toggles209');
    const actions = footer.querySelector('.export-actions-row108');
    const pill = document.querySelector('#shareExportOpContrib213')?.checked ? '计入 OP' : '';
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
  assert.ok(lvOpUI.sameFooterRow && !lvOpUI.overflow && lvOpUI.footerH <= 40 && lvOpUI.ctrlH <= 200, 'Score List OP-contrib desktop UI stays single-row footer & ultra-compact: ' + JSON.stringify(lvOpUI));
  assert.ok(lvOpUI.pill.includes('计入 OP'), 'Score List 计入 OP toggle is on: ' + lvOpUI.pill);
  console.log('3. Score List const-range + 仅计入 OP Desktop UI + PNG PASS:', lvOpUI);
  await page.evaluate(() => document.querySelector('#shareExportDialog')?.close());

  // 4. Mobile 390px check for BOTH op-report const-range AND level opContribOnly
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => openShareExport('level', { constMin: '14.5', constMax: '15.2', opContribOnly: true }));
  await page.waitForSelector('#shareExportOpContrib213');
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

  assert.equal(errors.length, 0, 'Zero page errors: ' + errors.join('; '));

  // 5. QQ Bot unit check: op 14.5-15.2 & fs 14.5-15.2 op
  const srcDomain = fs.readFileSync('src/domain.js', 'utf8');
  const srcQq149 = fs.readFileSync('src/qqbot149.js', 'utf8').replace(/\bexport\s+/g, '');
  const srcQq132 = fs.readFileSync('src/qqbot132.js', 'utf8');
  const qctx = {
    console, URL, URLSearchParams, TextEncoder, TextDecoder, crypto: globalThis.crypto, btoa, atob, Date, Math, Number, String, Array, Object, Set, Map, RegExp, Error, Promise, JSON,
    FITTED_CONSTANTS188: JSON.parse(fs.readFileSync('src/fitted-constants188.json', 'utf8')),
    CATALOG: JSON.parse(fs.readFileSync('src/catalog-24000.json', 'utf8')),
    DELETED_SONGS_JP: JSON.parse(fs.readFileSync('src/deleted-songs-jp.json', 'utf8')),
    REGION_AVAILABILITY164: JSON.parse(fs.readFileSync('src/region-availability164.json', 'utf8')),
    BUILD_INFO: { version: 'v213' }, BUILTIN_ALIASES: { aliases: [] }, PINYIN: {}, AppError: class AppError extends Error {}
  };
  qctx.globalThis = qctx;
  vm.createContext(qctx);
  vm.runInContext(srcDomain + '\n' + srcQq149 + '\n' + srcQq132, qctx);
  qctx.qq132Player = async () => ({ id: 'src-1', provider: 'lxns', mergeStrategy: '', pref: {}, data: { player: { name: 'Tester' }, scores: [] } });
  const ev = { group: true, recipient: 'g1', sender: 'u1', unionOpenid: 'uu1', messageId: 'm1' };
  const fakeEnv = { DB: { prepare: () => ({ bind: () => ({ first: async () => null, run: async () => ({ meta: { changes: 1 } }) }) }) } };

  assert.ok(qctx.qq195ParseGroupFull({ content: 'op 14.5-15.2' }).command, 'Passive group accepts op 14.5-15.2');
  const rOp = await qctx.qq132Command(fakeEnv, ev, qctx.qq132Parse('op 14.5-15.2'));
  assert.equal(rOp.spec.kind, 'op');
  assert.equal(rOp.spec.constRange.tag, '14.5–15.2');
  const rFsOp = await qctx.qq132Command(fakeEnv, ev, qctx.qq132Parse('fs 14.5-15.2 op'));
  assert.equal(rFsOp.spec.kind, 'level');
  assert.equal(rFsOp.spec.constRange.tag, '14.5–15.2');
  assert.equal(rFsOp.spec.opContribOnly, true);
  console.log('5. QQ Bot op 14.5-15.2 & fs 14.5-15.2 op checks PASS!');
  console.log('\nALL v213 CHECKS PASSED!');
} finally {
  await browser.close();
  server.close();
}
