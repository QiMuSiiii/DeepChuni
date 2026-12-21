import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {createRequire} from 'node:module';import {previewServer} from './preview-server.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright'),server=await previewServer(),browser=await chromium.launch({channel:'chrome',headless:true}),out='.work/validation/v99';await fs.mkdir(out,{recursive:true});
const report={fixtureOnly:true,errors:[],widths:[],exports:[]};
try{
 const context=await browser.newContext({viewport:{width:390,height:900},isMobile:true,hasTouch:true,acceptDownloads:true}),page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));
 await page.goto(server.url);await page.waitForFunction(()=>typeof current!=='undefined'&&!!current?.demoScope&&!queryBusy);await page.evaluate(()=>document.fonts.ready);
 await page.locator('[data-tab=records]').click();
 for(const width of [320,360,390,430,768,1440]){
  await page.setViewportSize({width,height:900});await page.evaluate(()=>render());
  await page.locator('#exportLevelSheet99').waitFor({state:'visible'});
  const geometry=await page.evaluate(()=>{const b=document.querySelector('#exportLevelSheet99').getBoundingClientRect();return{overflow:document.documentElement.scrollWidth-innerWidth,x:b.x,width:b.width,right:b.right};});assert.equal(geometry.overflow,0);assert.ok(geometry.x>=0&&geometry.right<=width);report.widths.push({width,...geometry});
 }
 await page.setViewportSize({width:390,height:900});await page.evaluate(()=>render());
 await page.locator('#searchInput').fill('THIS SEARCH MATCHES NO CHART99');await page.waitForFunction(()=>list.length===0);
 await page.locator('#exportLevelSheet99').click();await page.waitForFunction(()=>document.querySelector('#shareExportDownload')?.disabled===false,null,{timeout:45000});
 await page.selectOption('#shareExportLevel','13+');/* level change regenerates by itself */await page.waitForFunction(()=>document.querySelector('#shareExportDownload')?.disabled===false,null,{timeout:45000});
 let image=page.locator('#shareExportPreview img');assert.ok(await image.evaluate(e=>e.complete&&e.naturalWidth>0&&e.naturalHeight>e.naturalWidth));
 await page.evaluate(()=>ensureChunk198('export')); // 导出模型随 /chunks/export.js 按需加载
 const check=await page.evaluate(()=>{const model=shareExportModel('level',true,{level:'13+',catalog:queryCatalog,independent:true}),rows=analysisRows().filter(r=>r.level==='13+'&&r.level_index<5);return{count:model.selectedCount,expected:new Set(rows.map(chartKey)).size,groups:model.groups.map(g=>({label:g.label,count:g.rows.length})),played:model.levelCounts.played};});assert.equal(check.count,check.expected);assert.ok(check.count>100);report.exports.push(check);
 const pngDownload=page.waitForEvent('download');await page.locator('#shareExportDownload').click();const download=await pngDownload;assert.ok(download.suggestedFilename().includes('LEVEL_13+'));await download.saveAs(out+'/level13plus-demo.png');
 await page.screenshot({path:out+'/390-level-preview.png'});
 assert.equal(await page.locator('#shareExportSize').count(),0,'size selector removed in v107.12');await page.locator('#shareExportGenerate').click();await page.waitForFunction(()=>!document.querySelector('#shareExportDownload')?.disabled,null,{timeout:45000});
 report.hdDimensions=await image.evaluate(e=>({width:e.naturalWidth,height:e.naturalHeight}));assert.ok(report.hdDimensions.height<=16384);assert.ok(report.hdDimensions.width*report.hdDimensions.height<16777216);
 await page.selectOption('#shareExportVersion','24000');await page.locator('#shareExportGenerate').click();await page.waitForFunction(()=>!document.querySelector('#shareExportDownload')?.disabled,null,{timeout:45000});report.otherVersion=true;
 await page.locator('#shareExportDialog .dialoghead button[aria-label="关闭图片导出"]').click();
 await page.evaluate(()=>openRecommendations('op'));await page.waitForFunction(()=>document.querySelectorAll('#adviceResults article').length>0);assert.match(await page.locator('#adviceStatus').innerText(),/未 FC/);await page.locator('#recommendDialog .dialoghead button').click();
 await page.evaluate(()=>openRecommendations('rating'));await page.waitForFunction(()=>document.querySelectorAll('#adviceResults article').length>0);assert.match(await page.locator('#adviceStatus').innerText(),/目标评级/);
 await page.locator('#recommendDialog .dialoghead button').click();await page.locator('[data-record-view=b50]').click();await page.locator('#exportScoreSheet87').click();await page.waitForFunction(()=>!document.querySelector('#shareExportDownload')?.disabled,null,{timeout:45000});assert.ok(await page.locator('#shareExportPreview img').evaluate(e=>e.complete&&e.naturalWidth===1920));report.b50Preserved=true;
 assert.deepEqual(report.errors,[]);report.status='PASS';await context.close();
}catch(error){report.status='FAIL';report.error=error.stack;throw error;}finally{await fs.writeFile(out+'/level-browser.json',JSON.stringify(report,null,2)+'\n');await browser.close();await server.close();}
console.log('PASS level-export99 browser: six widths, whole-grade PNG preview/download, filtered-list independence, mobile canvas limits, alternate constants, weighted UI and existing B50.');
