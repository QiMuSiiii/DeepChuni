import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {previewServer} from './preview-server.mjs';

const server=await previewServer(),browser=await chromium.launch({channel:'chrome',headless:true}),errors=[];
try{
 const page=await browser.newPage({viewport:{width:390,height:900},hasTouch:true});page.on('pageerror',e=>errors.push(e.message));
 await page.goto(server.url);await page.waitForFunction(()=>typeof current!=='undefined'&&current?.demoScope&&queryCatalog&&!queryBusy);
 await page.locator('[data-tab=records]').click();
 await page.locator('#searchInput').fill('THIS SEARCH MATCHES NO CHART99');await page.waitForFunction(()=>list.length===0);
 await page.locator('#exportLevelSheet99').click();await page.waitForFunction(()=>document.querySelector('#shareExportDownload')?.disabled===false,null,{timeout:45000});
 await page.selectOption('#shareExportLevel','13+');/* level change regenerates by itself */await page.waitForFunction(()=>document.querySelector('#shareExportDownload')?.disabled===false,null,{timeout:45000});
 let image=page.locator('#shareExportPreview img');assert.ok(await image.evaluate(e=>e.complete&&e.naturalWidth>0&&e.naturalHeight>e.naturalWidth));
 await page.evaluate(()=>ensureChunk198('export')); // 导出模型随 /chunks/export.js 按需加载
 const check=await page.evaluate(()=>{const model=shareExportModel('level',true,{level:'13+',catalog:queryCatalog,independent:true}),rows=analysisRows().filter(r=>r.level==='13+'&&r.level_index<5);return{count:model.selectedCount,expected:new Set(rows.map(chartKey)).size,groups:model.groups.map(g=>({label:g.label,count:g.rows.length})),played:model.levelCounts.played};});assert.equal(check.count,check.expected);assert.ok(check.count>100);
 const pngDownload=page.waitForEvent('download');await page.locator('#shareExportDownload').click();const download=await pngDownload;assert.ok(download.suggestedFilename().includes('LEVEL_13+'));
 assert.equal(await page.locator('#shareExportSize').count(),0,'size selector removed in v107.12');await page.locator('#shareExportGenerate').click();await page.waitForFunction(()=>!document.querySelector('#shareExportDownload')?.disabled,null,{timeout:45000});
 const hdDimensions=await image.evaluate(e=>({width:e.naturalWidth,height:e.naturalHeight}));assert.ok(hdDimensions.height<=16384);assert.ok(hdDimensions.width*hdDimensions.height<16777216);
 await page.selectOption('#shareExportVersion','24000');await page.locator('#shareExportGenerate').click();await page.waitForFunction(()=>!document.querySelector('#shareExportDownload')?.disabled,null,{timeout:45000});
 await page.locator('#shareExportDialog .dialoghead button[aria-label="关闭图片导出"]').click();
 await page.evaluate(()=>openRecommendations('op'));await page.waitForFunction(()=>document.querySelectorAll('#adviceResults article').length>0);assert.match(await page.locator('#adviceStatus').innerText(),/\d 张谱面/);await page.locator('#recommendDialog .dialoghead button').click();
 await page.evaluate(()=>openRecommendations('rating'));await page.waitForFunction(()=>document.querySelectorAll('#adviceResults article').length>0);assert.match(await page.locator('#adviceStatus').innerText(),/\d 张谱面/);
 await page.locator('#recommendDialog .dialoghead button').click();

 // The B50 sheet: own constants, modes and edition, no friend code, and the profile picture.
 await page.selectOption('#guestDemoPreset','sample-gold');await page.waitForFunction(()=>current?.demoId==='sample-gold'&&!queryBusy);
 await page.locator('[data-tab=records]').click();await page.locator('[data-record-view=b50]').click();
 await page.locator('#exportScoreSheet87').click();await page.waitForFunction(()=>document.querySelector('#shareExportDownload')?.disabled===false,{},{timeout:30000});
 image=page.locator('#shareExportPreview img');await image.waitFor();assert.ok(await image.evaluate(e=>e.complete&&e.naturalWidth===1920));
 await page.selectOption('#shareExportVersion','24000');await page.selectOption('#shareExportMode','mixed30');await page.locator('#shareExportGenerate').click();await page.waitForFunction(()=>!document.querySelector('#shareExportDownload')?.disabled);assert.ok(await image.evaluate(e=>e.naturalHeight>1000));
 await page.evaluate(()=>ensureChunk198('export')); // 导出模型随 /chunks/export.js 按需加载
 const model=await page.evaluate(()=>shareExportModel('b50',true,{version:24000,mode:'mixed30',catalog:queryCatalogCache.get(libraryRegion+':24000'),independent:true}));assert.equal(model.version,24000);assert.equal(model.custom,true);assert.equal(model.selectedCount,30);assert.equal(model.hideCode,true);assert.equal(model.friendCode,'');
 const matrix=await page.evaluate(async()=>{const results=[];for(const version of CONSTANT_VERSIONS.map(v=>v.version)){const source=await fetchQueryCatalog(libraryRegion,version);for(const mode of ['official','mixed30','mixed50']){const model=shareExportModel('b50',true,{version,mode,catalog:source,independent:true});if(model.custom!==mode.startsWith('mixed'))throw Error('wrong custom label');if(!model.custom&&version<23000&&model.groups.length!==1)throw Error('legacy must be B30');if(model.selectedCount>(mode==='mixed30'||!model.custom&&version<23000?30:50))throw Error('wrong cap');results.push({version,mode,count:model.selectedCount});}}return results;});assert.equal(matrix.length,75);
 const sheet=page.waitForEvent('download');await page.locator('#shareExportDownload').click();const file=await sheet;assert.ok(file.suggestedFilename().includes('SCORE_SHEET'));
 await page.locator('#shareExportDialog .dialoghead button[aria-label="关闭图片导出"]').click();await page.evaluate(()=>openShareExport('profile'));await page.waitForFunction(()=>!document.querySelector('#shareExportDownload')?.disabled);image=page.locator('#shareExportPreview img');assert.ok(await image.evaluate(e=>e.complete&&e.naturalWidth===1600&&e.naturalHeight>=920));
 const profileDownload=page.waitForEvent('download');await page.locator('#shareExportDownload').click();assert.ok(!(await(await profileDownload).failure()));await page.locator('#shareExportDialog .dialoghead button[aria-label="关闭图片导出"]').click();
 // A queued close event must not cancel a newly opened export in the same turn.
 await page.evaluate(async()=>{await openShareExport('profile');document.querySelector('#shareExportDialog').close();await openShareExport('profile');});
 await page.waitForFunction(()=>!document.querySelector('#shareExportDownload')?.disabled,null,{timeout:5000});assert.ok(await page.locator('#shareExportPreview img').evaluate(e=>e.complete&&e.naturalWidth===1600));await page.locator('#shareExportDialog .dialoghead button[aria-label="关闭图片导出"]').click();
 assert.deepEqual(errors,[]);
}finally{
 await browser.close();
 await server.close();
}
console.log('PASS export-sheets-browser: a whole level independent of the list filter, canvas limits, file names, every edition and mode of the B50 sheet, private codes, quick reopening.');
