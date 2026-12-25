// 导出弹窗：成绩分表 / 定数表 / OP 图 三类在同一弹窗内切换；定数表用「显示我的成绩」在含成绩与纯定数之间切换；成绩分表可直接选拟合 B50。
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {previewServer} from './preview-server.mjs';

const {chromium} = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const server = await previewServer();
const browser = await chromium.launch({channel: 'chrome', headless: true});
const errors = [];
try {
 const page = await browser.newPage({viewport: {width: 1440, height: 900}});
 page.on('pageerror', e => errors.push(e.message));
 await page.goto(server.url);
 await page.waitForFunction(() => typeof current !== 'undefined' && !!current?.demoScope && !queryBusy);
 const ready = () => page.waitForFunction(() => document.querySelector('#shareExportDownload')?.disabled === false && document.querySelector('#shareExportPreview img'), null, {timeout: 60000});
 const tabs = () => page.locator('#shareExportDialog .export-kind-tab').evaluateAll(els => els.map(e => [e.textContent, e.classList.contains('is-active'), e.getAttribute('aria-selected')]));

 await page.evaluate(() => openShareExport('b50'));
 await ready();
 assert.deepEqual(await tabs(), [['成绩分表', true, 'true'], ['定数表', false, 'false'], ['OP 图', false, 'false']]);
 assert.equal(await page.locator('#shareExportDialog h2').innerText(), '导出成绩分表');
 // 生成摘要不占界面；标题行的胶囊、名片按钮与关闭按钮同一水平线。
 assert.equal(await page.locator('#shareExportStatus').innerText(), '');
 assert.match(await page.evaluate(() => document.querySelector('#shareExportDialog').dataset.exportResult), /^\d+×\d+ PNG/);
 const headMids = await page.locator('#shareExportDialog .export-dialog-head108').evaluate(h => [...h.querySelectorAll('h2, .export-board-pill108, :scope > button')].filter(e => e.offsetParent).map(e => { const r = e.getBoundingClientRect(); return Math.round(r.top + r.height / 2); }));
 assert.ok(headMids.length >= 3 && Math.max(...headMids) - Math.min(...headMids) <= 2, 'dialog head items share one centre line: ' + headMids);
 // 标题后不再有说明胶囊；底板胶囊只在成绩分表显示。
 assert.equal(await page.locator('#shareExportDialog .export-spec-pill108').count(), 0);
 // 定制名片在底部开关行，与「更多条件…」和按钮同一中线。
 const footMids = await page.locator('#shareExportDialog .export-const-footer187').evaluate(f => [...f.querySelectorAll('#shareExportEditCard236, #shareExportComboMore, #shareExportGenerate')].map(e => { const r = e.getBoundingClientRect(); return Math.round(r.top + r.height / 2); }));
 assert.ok(footMids.length === 3 && Math.max(...footMids) - Math.min(...footMids) <= 2, 'card control sits on the footer row: ' + footMids);

 // 主题只占一个按钮，预览图在首屏上半部分开始；从弹出层选主题后关闭弹出层并重新生成。
 const previewTop = await page.locator('#shareExportPreview').evaluate(el => el.getBoundingClientRect().top);
 assert.ok(previewTop < 900 * 0.5, 'preview starts in the upper half at 1440×900: ' + previewTop);
 assert.equal(await page.locator('#shareExportThemeGroup108').isVisible(), false);
 await page.locator('#shareExportThemeBtn').click();
 await page.locator('#shareExportThemeGroup108 [data-export-theme="mate"]').click();
 await page.locator('#shareExportThemePop').waitFor({state: 'hidden'});
 assert.equal(await page.locator('#shareExportThemeName').innerText(), 'MATE');
 assert.equal(await page.locator('#shareExportThemeBtn').getAttribute('aria-expanded'), 'false');
 await ready();
 assert.equal(await page.evaluate(() => document.querySelector('#shareExportDialog').dataset.exportTheme108), 'mate');

 // 拟合 B50 直接在弹窗里生成，不改动成绩页上的自定义分表状态。
 await page.selectOption('#shareExportMode', 'fitted50');
 await ready();
 assert.equal(await page.evaluate(() => window.DeepChuni107.isComboActive()), false);
 const fittedLabel = await page.evaluate(async () => {
  const cat = await fetchQueryCatalog(composeLibraryRegion164(libraryRegion.replace(/_all$/, ''), true), constantVersion);
  return shareExportModel('b50', true, {region: cat.meta.queryKey.split(':')[0], version: constantVersion, catalog: cat, independent: true, mode: 'official', comboCommand: '拟合混合 b50'}).label;
 });
 assert.match(fittedLabel, /拟合/);
 assert.equal(await page.evaluate(() => window.DeepChuni107.isComboActive()), false);

 // 切到定数表：有成绩档案时默认叠加我的成绩，默认按定数分组。
 await page.locator('[data-export-family="table"]').click();
 await ready();
 assert.equal(await page.locator('#shareExportDialog h2').innerText(), '导出定数表');
 assert.equal(await page.locator('#shareExportShowScores').isChecked(), true);
 assert.equal(await page.locator('#shareExportGrouped').isChecked(), true);
 await page.selectOption('#shareExportLevel', '14');
 await ready();
 assert.equal(await page.locator('#shareExportGrouped').isVisible(), false, 'rarely used conditions are folded');
 await page.locator('#shareExportMore > summary').click();
 await page.locator('#shareExportGrouped').uncheck();
 await ready();

 // 关闭「显示我的成绩」得到纯定数表，等级与分组开关保留。
 await page.locator('#shareExportShowScores').uncheck();
 await ready();
 assert.equal(await page.locator('#shareExportShowScores').isChecked(), false);
 assert.equal(await page.locator('#shareExportDialog .export-dialog-head108 .export-board-pill108, #shareExportDialog .export-spec-pill108').count(), 0);
 assert.equal(await page.locator('#shareExportLevel').inputValue(), '14');
 assert.equal(await page.locator('#shareExportGrouped').isChecked(), false);
 assert.match(await page.locator('#shareExportPreview img').getAttribute('alt'), /定数表/);

 await page.locator('[data-export-family="op-report"]').click();
 await ready();
 assert.equal(await page.locator('#shareExportDialog h2').innerText(), '导出 OP 图');
 assert.equal(await page.locator('#shareExportDialog .export-dialog-head108 .export-board-pill108, #shareExportDialog .export-spec-pill108').count(), 0);
 assert.equal((await tabs())[2][1], true);
 // OP 图的谱面难度与定数表一样可多选；只勾 MAS+ULT 时图里标出所选难度。
 assert.equal(await page.locator('#shareExportOpDiff151').count(), 0);
 assert.deepEqual(await page.locator('[data-op-mode214]').evaluateAll(b => b.map(x => x.textContent)), ['按等级', '按定数', '按种类', '按版本', '单等级', '定数范围']);
 await page.locator('#shareExportDiffs143 [data-diff-preset143="mas-ult"]').click();
 await ready();
 assert.deepEqual(await page.locator('#shareExportDiffs143 input:checked').evaluateAll(b => b.map(x => x.value)), ['3', '4']);
 const opDiffNote = await page.evaluate(async () => {
  const cat = await fetchQueryCatalog(libraryRegion, constantVersion);
  const one = await qq150BrowserOpReport({kind: 'op', level: null, difficulties: [3, 4]}, libraryRegion, constantVersion, 'xvx', cat);
  const all = await qq150BrowserOpReport({kind: 'op', level: null, difficulties: null}, libraryRegion, constantVersion, 'xvx', cat);
  return [one.canvas.width > 0, all.canvas.width > 0];
 });
 assert.deepEqual(opDiffNote, [true, true]);

 // 切换类型在同一层弹窗里完成，Esc 一次即关闭。
 await page.keyboard.press('Escape');
 await page.waitForFunction(() => !document.querySelector('#shareExportDialog')?.open);

 // 「更多条件…」关闭全部弹窗（含工具箱）并直接跳到成绩页的组合筛选。
 await page.evaluate(() => openToolboxDialog());
 await page.waitForFunction(() => document.querySelectorAll('dialog[open]').length === 1);
 await page.evaluate(() => openShareExport('b50'));
 await ready();
 await page.locator('#shareExportComboMore').click();
 await page.waitForFunction(() => !document.querySelector('dialog[open]'));
 assert.equal(await page.evaluate(() => [tab, recordsView].join('/')), 'records/b50');

 // 窄屏下三个页签不截断、不横向溢出。
 await page.setViewportSize({width: 320, height: 568});
 await page.evaluate(() => openShareExport('table'));
 await ready();
 const fit = await page.evaluate(() => {
  const d = document.querySelector('#shareExportDialog');
  const clipped = [...d.querySelectorAll('.export-kind-tab, #shareExportThemeBtn, #shareExportPlayedWrap316 select')].some(el => el.scrollWidth > el.clientWidth + 1);
  return {overflow: d.scrollWidth - d.clientWidth, page: document.documentElement.scrollWidth - innerWidth, clipped};
 });
 assert.deepEqual(fit, {overflow: 0, page: 0, clipped: false});
 assert.deepEqual(errors, []);
} finally {
 await browser.close();
 await server.close();
}
console.log('PASS export-dialog-tabs: 三类图同窗切换、显示我的成绩切换、拟合 B50 不改页面状态、OP 难度多选、更多条件关闭全部弹窗、窄屏无溢出。');
