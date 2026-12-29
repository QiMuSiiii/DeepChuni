import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createRequire} from 'node:module';
import {previewServer} from './preview-server.mjs';

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const server=await previewServer();
const browser=await chromium.launch({channel:'chrome',headless:true});
const headers={Origin:server.url};

try{
 const ctx=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true});
 const reg=await ctx.request.post(server.url+'/api/auth/register',{headers,data:{username:'browser_mexp_u',password:'pass-word-1234'}});
 assert.equal(reg.status(),201,await reg.text());

 // Bind 1st source only first -> verify merged export entry is hidden with <2 sources
 const imp1=await ctx.request.post(server.url+'/api/import/csv',{headers,data:{
  name:'PrimarySrc',
  scores:[
   {id:2135,level_index:3,score:1008500,full_combo:'fullcombo',full_chain:'fullchain2'},
   {id:2703,level_index:3,score:1009200,full_combo:'alljustice',full_chain:null}
  ]
 }});
 assert.equal(imp1.status(),200);
 const src1=await imp1.json();

 const page=await ctx.newPage();
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(server.url,{waitUntil:'networkidle'});
 await page.waitForFunction(()=>typeof current!=='undefined'&&current&&!current.empty&&!queryBusy,{timeout:15000});

 await page.locator('#siteAccountBtn').click();
 await page.waitForSelector('#siteAccountDialog[open] .source79-card');
 assert.equal(await page.locator('#siteAccountDialog .source-merged-export-bar').count(),0,'merged export bar hidden when only 1 source is bound');
 await page.locator('#siteAccountDialog .dialoghead button').first().click();

 // Bind 2nd & 3rd sources (overlapping charts, lamp split, AJC 1010000, WE chart, plus override on src1)
 const imp2=await ctx.request.post(server.url+'/api/import/csv',{headers,data:{
  name:'SecondarySrc',
  scores:[
   {id:2135,level_index:3,score:1009300,full_combo:null,full_chain:'fullchain'},
   {id:2703,level_index:3,score:1009200,full_combo:'fullcombo',full_chain:'fullchain2'},
   {id:8000,level_index:5,score:1008888,full_combo:'alljustice',full_chain:null,song_name:'幾四音-Ixion-'}
  ]
 }});
 assert.equal(imp2.status(),200);
 const src2=await imp2.json();

 const imp3=await ctx.request.post(server.url+'/api/import/csv',{headers,data:{
  name:'ThirdSrc',
  scores:[
   {id:2652,level_index:3,score:1010000,full_combo:'alljusticecritical',full_chain:null}
  ]
 }});
 assert.equal(imp3.status(),200);
 const src3=await imp3.json();

 // Apply a manual score correction on non-active src2 (#2703:3 -> 1009700 AJ)
 const patchRes=await ctx.request.patch(`${server.url}/api/sources/${src2.sourceId}/scores/2703/3`,{
  headers,
  data:{score:1009700,full_combo:'alljustice',full_chain:'fullchain2',expectedRevision:0}
 });
 assert.equal(patchRes.status(),200,await patchRes.text());

 // Reload so session picks up all 3 sources
 await page.reload({waitUntil:'networkidle'});
 await page.waitForFunction(()=>typeof current!=='undefined'&&current&&!current.empty&&!queryBusy,{timeout:15000});

 const allSourceIds=[String(src1.sourceId),String(src2.sourceId),String(src3.sourceId)];
 const activeBefore=await page.evaluate(()=>String(current.sourceId));
 assert.ok(allSourceIds.includes(activeBefore),'active source is one of the bound sources');
 const nonActiveIds=allSourceIds.filter(id=>id!==activeBefore);
 assert.equal(nonActiveIds.length,2);

 await page.locator('#siteAccountBtn').click();
 await page.waitForSelector('#siteAccountDialog[open] .source-merged-export-bar');

 // Track /api/sources/:id requests during merged export
 const fetchedSourceIds=[];
 const reqListener=req=>{
  const m=new URL(req.url()).pathname.match(/^\/api\/sources\/([^/]+)$/);
  if(m&&req.method()==='GET')fetchedSourceIds.push(m[1]);
 };
 page.on('request',reqListener);

 // 1. Export Merged Best JSON
 const bar=page.locator('#siteAccountDialog .source-merged-export-bar');
 await bar.locator('.source-export-toggle').click();
 const [jsonDl]=await Promise.all([
  page.waitForEvent('download'),
  bar.locator('[data-merged-export="best"][data-export-format="json"]').click()
 ]);
 page.off('request',reqListener);

 assert.ok(/^deepchuni-merged-best-.*\.json$/i.test(jsonDl.suggestedFilename()),jsonDl.suggestedFilename());
 assert.ok(!fetchedSourceIds.includes(activeBefore),'active source must be reused from current without GET /api/sources/:id');
 for(const nid of nonActiveIds)assert.ok(fetchedSourceIds.includes(nid),'non-active source fetched: '+nid);

 const exportedJson=JSON.parse(await fs.readFile(await jsonDl.path(),'utf8'));
 assert.equal(exportedJson.schemaVersion,1);
 assert.equal(exportedJson.source.provider,'merged-best');
 assert.equal(exportedJson.source.strategy,'best');
 assert.equal(exportedJson.source.sourceCount,3);
 assert.equal(exportedJson.source.sources.length,3);
 const byKey=new Map(exportedJson.scores.map(r=>[r.id+':'+r.level_index,r]));
 assert.equal(byKey.get('2135:3').score,1009300,'2135:3 takes higher score from src2');
 assert.equal(byKey.get('2135:3').full_combo,'fullcombo','2135:3 keeps FC from src1');
 assert.equal(byKey.get('2135:3').full_chain,'fullchain','2135:3 takes platinum chain from src2');
 assert.equal(byKey.get('2703:3').score,1009700,'2703:3 reflects manual score correction on non-active src2');
 assert.equal(byKey.get('2703:3').full_chain,'fullchain2','2703:3 merges gold chain from src2');
 assert.equal(byKey.get('2652:3').score,1010000);
 assert.equal(byKey.get('2652:3').full_combo,'alljusticecritical');
 assert.equal(byKey.get('8000:5').score,1008888);
 assert.equal(byKey.get('8000:5').kanji,'止');
 assert.equal(byKey.get('8000:5').star,1);

 assert.equal(await page.evaluate(()=>String(current.sourceId)),activeBefore,'merged JSON export must NOT switch active source');

 // 2. Export Merged Best CSV & verify round-trip parser in browser
 await bar.locator('.source-export-toggle').click();
 const [csvDl]=await Promise.all([
  page.waitForEvent('download'),
  bar.locator('[data-merged-export="best"][data-export-format="csv"]').click()
 ]);
 assert.ok(/^deepchuni-merged-best-.*\.csv$/i.test(csvDl.suggestedFilename()),csvDl.suggestedFilename());
 const csvText=await fs.readFile(await csvDl.path(),'utf8');
 assert.equal(csvText.split(/\n/)[0],'id,song_name,level,level_index,score,rating,over_power,clear,full_combo,full_chain,rank,upload_time,play_time,manual');
 const csvParsed=await page.evaluate(txt=>{
  const table=readFileScoreCSV(txt);
  return {isChunilib:isChunilibCSV(table),parsed:parseIdScoreCSV(table)};
 },csvText);
 assert.equal(csvParsed.isChunilib,false);
 assert.equal(csvParsed.parsed.scores.length,exportedJson.scores.length);
 assert.equal(await page.evaluate(()=>String(current.sourceId)),activeBefore,'merged CSV export must NOT switch active source');

 // 3. Fail-closed when any non-active source fails (HTTP 500 -> no download, explicit error toast, UI restored)
 const failId=nonActiveIds[0];
 await page.evaluate(id=>window.idbCache105?.invalidateSource?.(id),failId);
 await page.route(`**/api/sources/${failId}`,route=>route.fulfill({status:500,contentType:'application/json',body:JSON.stringify({error:'模拟源站异常'})}));
 let unexpectedDownload=false;
 const dlGuard=()=>{unexpectedDownload=true;};
 page.on('download',dlGuard);
 await bar.locator('.source-export-toggle').click();
 await bar.locator('[data-merged-export="best"][data-export-format="json"]').click();
 await page.waitForFunction(()=>document.getElementById('toast')?.textContent?.includes('导出失败'),null,{timeout:8000});
 await page.waitForTimeout(250);
 page.off('download',dlGuard);
 await page.unroute(`**/api/sources/${failId}`);

 assert.equal(unexpectedDownload,false,'must NOT trigger download when any source fails');
 const failToast=await page.locator('#toast').textContent();
 assert.ok(failToast.includes('已中止导出'),failToast);
 assert.equal(await bar.locator('.source-export-toggle').textContent(),'导出总体成绩 ▾');
 assert.equal(await bar.locator('[data-merged-export="best"][data-export-format="json"]').isDisabled(),false);
 assert.equal(await page.evaluate(()=>String(current.sourceId)),activeBefore,'active source unchanged after failed export');

 // 4. Mobile 320px / 375px + Clean Dark theme layout & popover bounds check
 for(const [w,h] of [[320,568],[375,812]]){
  await page.setViewportSize({width:w,height:h});
  await page.waitForTimeout(80);
  // Ensure popover open for bounds check
  const isOpen=await bar.locator('.source-export-menu').evaluate(el=>el.open);
  if(!isOpen)await bar.locator('.source-export-toggle').click();
  await page.waitForTimeout(60);
  const layout=await page.evaluate(()=>{
   const d=document.getElementById('siteAccountDialog');
   const pop=d?.querySelector('.source-merged-export-menu .source-export-popover');
   const pr=pop?.getBoundingClientRect();
   const dr=d?.getBoundingClientRect();
   return {
    overflow:d?d.scrollWidth-d.clientWidth:0,
    popVisible:Boolean(pr&&pr.width>0&&pr.height>0),
    withinX:Boolean(pr&&dr&&pr.left>=dr.left-2&&pr.right<=dr.right+2)
   };
  });
  assert.ok(layout.overflow<=2,`siteAccountDialog overflow at ${w}x${h}: ${layout.overflow}`);
  assert.equal(layout.popVisible,true,`merged export popover visible at ${w}x${h}`);
  assert.equal(layout.withinX,true,`merged export popover within dialog bounds at ${w}x${h}`);
 }

 // Check dark scheme has no errors
 await page.evaluate(()=>{document.documentElement.dataset.uiStyle='clean';document.documentElement.dataset.cleanScheme='dark';});
 await page.waitForTimeout(60);

 assert.deepEqual(errors,[],'no page errors: '+errors.join('; '));
 console.log('PASS merged-source-export-browser: visibility, non-switching JSON/CSV export, override merge, fail-closed 500, mobile 320/375 fit.');
}finally{
 await browser.close();
 await server.close();
}
