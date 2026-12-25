import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';

const production = process.argv.includes('--production');
const secret = 'synthetic-mate-chart-render-test';
const server = production ? null : await previewServer({overrides:{QQ_BOT_SECRET:secret}});
const origin = server?.url || 'https://deepchuni.xyz';
const title = '星界のプレアデス';
let browser;

try {
  const response = await fetch(origin + '/api/catalog/query?region=jp&constantVersion=25000');
  assert.equal(response.status, 200);
  const jp = await response.json();
  assert.equal(jp.songs.length, 1716);
  assert.equal(jp.songs.reduce((count,song) => count + song.difficulties.length, 0), 6979);
  assert.equal(jp.worldsEndSongs.length, 65);
  assert.equal(jp.meta.unknownConstants, 3);
  const jp255 = await (await fetch(origin + '/api/catalog/query?region=jp&constantVersion=25500')).json();
  assert.equal(jp255.meta.unknownConstants, 0);
  const song = jp.songs.find(song => song.id === 3078);
  assert.equal(song.title, title);
  assert.deepEqual(song.difficulties.map(chart => [chart.level, chart.level_value]), [
    ['1',null], ['4',null], ['9',null], ['13',13], ['15+',15.6]
  ]);
  assert.deepEqual(song.difficulties.slice(2).map(chart => [chart.note_designer, chart.notes.total]), [
    ['ミストルティン',1250], ['エンディング',2500], ['譜面ボーイズからの挑戦状',2500]
  ]);

  browser = await chromium.launch({channel:'chrome',headless:true});
  const page = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  // v198: stitched sheets live in private R2, which the local preview lacks; serve a stand-in so the
  // viewer takes its 本站高速谱面 path instead of the sdvx.in layer fallback.
  if (!production) await page.route('**/api/chart-sheet/11/11077/*.webp', route => route.fulfill({path:'src/assets/avatar-blue-whale-reference.webp',contentType:'image/webp'}));
  await page.goto(origin, {waitUntil:'domcontentloaded'});
  await page.waitForFunction(() => window.DeepChuniArcade151 && current && typeof fetchQueryCatalog === 'function');
  const weRows = await page.evaluate(async () => {
    libraryRegion = 'jp';
    constantVersion = 25000;
    queryCatalog = await fetchQueryCatalog(libraryRegion,constantVersion);
    const we = analysisRows(queryCatalog).filter(row => row.id >= 8333 && row.id <= 8335 && row.level_index === 5);
    window.DeepChuniArcade151.openChartViewerForRow({id:3078, level_index:3});
    return we.map(row => [row.id,row.level,row.jacket,row.op,row.rating]);
  });
  assert.deepEqual(weRows, [[8333,'両☆2',8333,null,null],[8334,'両☆3',8334,null,null],[8335,'両☆5',8335,null,null]]);
  const dialog = page.locator('#chartViewerDialog152[open]');
  const stage = dialog.locator('#cvStageStatus151');
  await dialog.getByRole('heading',{name:title}).waitFor();
  await dialog.locator('img.cv151-sheet-media[src$="11077/mst.webp"]').waitFor();
  assert.match(await dialog.locator('.cv151-meta').innerText(), /定数 13\.0[\s\S]*エンディング/);
  assert.match(await stage.innerText(), /谱面已载入/);
  assert.doesNotMatch(await dialog.locator('.cv151-header-card').innerText(), /TAP|HOLD|SLIDE|FLICK/, 'only the total note count');
  await dialog.locator('[data-cv-diff="2"]').click();
  await dialog.locator('img.cv151-sheet-media[src$="11077/exp.webp"]').waitFor();
  assert.match(await dialog.locator('.cv151-meta').innerText(), /定数未知[\s\S]*ミストルティン/);
  assert.equal(await dialog.locator('[data-cv-diff="4"]').count(),0);
  await dialog.locator('#cvFilterSelect152').selectOption('ult');
  await dialog.locator('#cvSearchInput151').fill(title);
  // Wait until the autocomplete has settled: either it rendered for this query (a list or the
  // .ac151-empty message), or a viewer repaint replaced the input and cleared the query.
  await page.waitForFunction(() => {
    const list = document.getElementById('cvSearchList151'), input = document.getElementById('cvSearchInput151');
    return !list.hidden || !input.value;
  });
  assert.equal(await dialog.locator('#cvSearchList151').getByText(title,{exact:true}).count(),0);
  // The viewer only offers EXPERT, MASTER, ULTIMA and WORLD'S END (moved from v151).
  const viewerDiffs = await page.evaluate(() => {
    const dlg = document.getElementById('chartViewerDialog152');
    return { filters: [...dlg.querySelectorAll('#cvFilterSelect152 option')].map(o => o.textContent.trim()), tabs: [...dlg.querySelectorAll('.cv151-diff-tabs button')].map(b => b.textContent.trim()) };
  });
  assert.ok(viewerDiffs.filters.length === 5 && viewerDiffs.filters.every(t => !/BAS|ADV/i.test(t)), 'viewer filters: ' + JSON.stringify(viewerDiffs));
  assert.ok(viewerDiffs.tabs.length > 0 && viewerDiffs.tabs.every(t => !/BASIC|ADVANCED/i.test(t)), 'viewer tabs: ' + JSON.stringify(viewerDiffs));
  await dialog.getByRole('button',{name:'关闭谱面查看',exact:true}).click();

  await page.evaluate(() => detail(analysisRows(queryCatalog).find(row => row.id===3078 && row.level_index===4)));
  const detailDialog=page.locator('#detailDialog[open]');
  await detailDialog.locator('#detailTolerance').getByText('物量 2,500').waitFor();
  assert.match(await detailDialog.innerText(),/15\.6/);
  assert.ok(await detailDialog.locator('#detailViewChartBtn151').isHidden());
  await detailDialog.getByRole('button',{name:'关闭',exact:true}).click();

  await page.evaluate(() => window.openSongIntelExplorer158());
  await page.locator('#intelSearch158').fill(title);
  const intel = page.locator('.intel-list-item158').filter({has:page.getByText(title,{exact:true})}).first();
  await intel.click();
  await intel.locator('[data-inline-box]').getByText(/第 7 届 UNLOCK CHALLENGE/).waitFor();

  if (!production) {
    const chartRoutes = [
      {songId:3078, sdvxId:'11077'},
      ...(process.argv.includes('--r2-fixtures') ? [{songId:3069,sdvxId:'11073'},{songId:2869,sdvxId:'10156'}] : [])
    ];
    const render = await browser.newPage();
    // Same stand-in as above: keep the local run off the network-dependent sdvx.in layer fallback.
    await render.route('**/api/chart-sheet/11/11077/mst.webp', route => route.fulfill({path:'src/assets/avatar-blue-whale-reference.webp',contentType:'image/webp'}));
    for (const {sdvxId} of chartRoutes.slice(1)) {
      await render.route(`**/api/chart-sheet/${sdvxId.slice(0,2)}/${sdvxId}/mst.webp`, route =>
        route.fulfill({path:`.work/v162/${sdvxId}_mst.webp`,contentType:'image/webp'}));
    }
    await render.goto(origin + '/qq-bot/render', {waitUntil:'domcontentloaded'});
    await render.waitForFunction(() => typeof qq150BrowserRender === 'function');
    for (const chart of chartRoutes) {
      const spec = {kind:'song-chart',region:'jp',version:25000,difficulty:3,diffKey:'mst',...chart,exp:Date.now()+300000};
      const payload = Buffer.from(JSON.stringify(spec)).toString('base64url');
      const token = payload + '.' + createHmac('sha256',secret).update(payload).digest('hex');
      const result = await render.evaluate(t => qq150BrowserRender({token:t}), token);
      const bytes = Buffer.from(result.base64,'base64');
      assert.equal(result.contentType,'image/jpeg');
      assert.equal(result.total,1);
      assert.match(result.label,/MASTER/);
      assert.ok(bytes.length >= 8000 && bytes.length <= 4_500_000 && bytes[0] === 255 && bytes[1] === 216 && bytes.at(-1) === 217);
      console.log(`QQ chart ${chart.songId}: ${result.width}×${result.height}, ${bytes.length} bytes`);
    }
  }
  console.log('PASS MATE catalogue, WE, Pleiades EXP/MAS viewer, ULT metadata and song intel' + (production ? ' in production' : ' locally'));
} finally {
  await browser?.close();
  await server?.close();
}
