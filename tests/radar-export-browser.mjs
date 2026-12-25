import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium} from 'playwright';
import {previewServer} from './preview-server.mjs';

const out='.work/validation/v129';
await fs.mkdir(out,{recursive:true});
const server=await previewServer();
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,acceptDownloads:true});
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.goto(server.url);
 await page.waitForFunction(()=>current?.demoScope&&queryCatalog&&!queryBusy);
 await page.locator('[data-tab=community]').click();
 await page.locator('[data-community-mode=radar]').click();
 await page.locator('[data-radar-mode=strong]').click();
 const cards=page.locator('#gapRadarPanel105 .radar-card108');
 await cards.first().waitFor();
 const sources=await cards.evaluateAll(nodes=>nodes.map(card=>{
  const source=card.querySelector('.radar-sub-row108 small')?.textContent;
  const metrics=[...card.querySelectorAll('.radar-metric108')].map(x=>[x.querySelector('small').textContent,x.querySelector('b').textContent]);
  return {source,metrics};
 }));
 assert.ok(sources.some(x=>x.source.startsWith('ChuniSupport')));
 for(const card of sources.filter(x=>x.source.startsWith('chunirec'))){
  assert.equal(card.metrics[0][0],'BEST 入选均分');
  assert.deepEqual(card.metrics.slice(2).map(m=>m[1]),['—','—']);
 }
 await page.screenshot({path:out+'/radar-mobile.png'});
 await page.locator('[data-radar-mode=weak]').click();
 await page.locator('#gapRadarPanel105 .radar-list105').waitFor();
 assert.ok(await cards.evaluateAll(nodes=>nodes.every(card=>Number(card.querySelector('.radar-myscore108 b').textContent.replace(/,/g,''))>=975000)));

 await page.locator('[data-tab=records]').click();
 await page.locator('#exportLevelSheet99').click();
 const picker=page.locator('#shareExportLevel'),pages=page.locator('#shareExportPage'),grouped=page.locator('#shareExportGrouped');
 const render=async()=>page.waitForFunction(()=>document.querySelector('#shareExportDownload')?.disabled===false,null,{timeout:45000});
 await picker.selectOption('all-score');
 await render();
 assert.equal(await picker.inputValue(),'all-score');
 // 全部等级只能不分组：「按定数分组」自动取消并禁用。
 assert.equal(await grouped.isChecked(),false);
 assert.equal(await grouped.isDisabled(),true);
 const result=await page.evaluate(()=>document.querySelector('#shareExportDialog').dataset.exportResult||'');
 assert.match(result,/第 1 \/ [1-9]\d* 张/);
 const image=page.locator('#shareExportPreview img');
 const dimensions=await image.evaluate(el=>[el.naturalWidth,el.naturalHeight]);
 assert.ok(dimensions[0]>1000&&dimensions[1]<16000);
 await page.screenshot({path:out+'/export-mobile.png'});
 await pages.selectOption('2');
 await render();
 const next=page.waitForEvent('download');
 await page.locator('#shareExportDownload').click();
 const download=await next;
 assert.match(download.suggestedFilename(),/^CHUNI_ALL_LEVELS_SCORE_DESC_02-of-\d+_/);
 const png=await fs.readFile(await download.path());
 assert.deepEqual([...png.subarray(0,8)],[137,80,78,71,13,10,26,10]);
 // 换筛选条件后回到第 1 页。
 await page.locator('#shareExportMore').evaluate((d) => { d.open = true; });
 await page.selectOption('#shareExportPlayed143','played');
 await render();
 assert.equal(await pages.inputValue(),'1');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
 assert.deepEqual(errors,[]);
 await fs.writeFile(out+'/radar-export-browser.json',JSON.stringify({status:'PASS',radarCards:sources.length,dimensions,download:download.suggestedFilename(),sortStartsAtFirstPage:true},null,2)+'\n');
}finally{
 await browser.close();
 await server.close();
}
console.log('PASS v129 Chrome: source-labeled radar, weak score floor, both score orders, and page-specific PNG download.');
