import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {previewServer} from './preview-server.mjs';

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const liveURL=process.env.DEEPCHUNI_VALIDATION_URL;
const server=liveURL?null:await previewServer();
const browser=await chromium.launch({channel:'chrome',headless:true});
const report={source:liveURL?'production':'local',viewport:390,editions:[],errors:[]};
const wanted=[[15500,2101,2168],[20000,2168,2128],[20500,2128,2254],[21000,2366,2386],[21500,2386,2490]];
try{
 const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const page=await mobile.newPage();
 page.on('pageerror',error=>report.errors.push(error.message));
 if(!liveURL)await page.route('**/jacket/**',route=>route.fulfill({status:204}));
 await page.goto(liveURL||server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof current!=='undefined'&&current?.demoScope&&!queryBusy);
 await page.locator('[data-tab=records]').click();
 await page.locator('#recordsOptions88 > summary').click();
 await page.selectOption('#libraryRegion','jp');
 await page.waitForFunction(()=>libraryRegion==='jp'&&queryCatalog?.meta?.queryKey==='jp:25500'&&!queryBusy);
 await page.locator('[data-record-view=b50]').click();

 for(const [version,included,excluded] of wanted){
  await page.selectOption('#b50ConstantVersion114',String(version));
  await page.waitForFunction(v=>queryCatalog?.meta?.queryKey===`jp:${v}`&&!queryBusy,version);
  await page.evaluate(()=>ensureChunk198('export')); // 导出模型随 /chunks/export.js 按需加载
  const state=await page.evaluate(({version,included,excluded})=>{
   const available=new Set(rows.map(key));
   const selected=(b50Selection?.bests||[]);
   const exported=shareExportModel('b50',true,{version,mode:'mixed50',catalog:queryCatalog,independent:true});
   return {version,songs:queryCatalog.songs.length,cutoff:queryCatalog.meta.cutoffDate,
    maxSong:Math.max(...rows.map(r=>r.songVersion)),maxChart:Math.max(...rows.map(r=>r.chartVersion)),
    includes:available.has(`${included}:3`),excludes:!available.has(`${excluded}:3`),
    legacy:selected.length,exported:exported.selectedCount,
    allRankedInside:[...selected,...exported.groups.flatMap(g=>g.rows)].every(r=>available.has(key(r))&&r.chartVersion<=version),
    hasNew20:!!b50Selection?.new_bests?.length};
  },{version,included,excluded});
  assert.equal(state.maxSong,version);
  assert.equal(state.maxChart,version);
  assert.ok(state.includes&&state.excludes&&state.allRankedInside);
  assert.equal(state.legacy,30);
  assert.equal(state.exported,50);
  assert.equal(state.hasNew20,false);
  assert.match(await page.locator('#constantTools .query-scope-note').textContent(),new RegExp(state.cutoff));
  report.editions.push(state);
 }

 await page.selectOption('#b50ConstantVersion114','15500');
 await page.waitForFunction(()=>queryCatalog?.meta?.queryKey==='jp:15500'&&!queryBusy);
 await page.locator('[data-tab=op]').click();
 await page.locator('#categoryExplorer').waitFor();
 await page.evaluate(()=>ensureChunk198('export')); // 导出模型随 /chunks/export.js 按需加载
 const category=await page.evaluate(()=>{
  const level=rows.find(r=>r.id===982&&r.level_index===3).level;
  const exported=levelExportSelection99(analysisRows(),level).groups.flatMap(g=>g.rows);
  // Since v142 WORLD'S END rows join the list; count regular charts separately and keep WE inside the edition.
  const regular=rows.filter(r=>r.level_index!==5),we=rows.filter(r=>r.level_index===5);
  return {count:regular.length,ultima:rows.some(r=>r.level_index===4),metaverse:exported.find(r=>r.id===982&&r.level_index===3)?.constant,
   future:exported.some(r=>r.chartVersion>15500)||we.some(r=>Number(r.chartVersion)>15500),historicalScope:analysisRows().filter(r=>r.level_index!==5).length};
 });
 assert.deepEqual(category,{count:3572,ultima:false,metaverse:14.1,future:false,historicalScope:3572});
 report.category=category;

 await page.evaluate(()=>goto('calculator'));
 await page.locator('#calcSongSearch').fill('J219');
 await page.waitForFunction(()=>document.querySelector('#calcSearchResults')?.textContent.includes('未找到匹配乐曲'));
 await page.locator('#calcSongSearch').fill('The Metaverse');
 await page.locator('#calcSearchResults [data-chart-key="982:3"]').click();
 assert.equal(await page.locator('#calcConstant').inputValue(),'14.1');
 report.calculator=true;
 assert.deepEqual(report.errors,[]);
 report.status='PASS';
 await mobile.close();
}catch(error){report.status='FAIL';report.error=error.message;throw error;}
finally{
 const out='.work/validation/v119';
 await mkdir(out,{recursive:true});
 await writeFile(`${out}/historical-${report.source}-browser.json`,JSON.stringify(report,null,2)+'\n');
 await browser.close();
 await server?.close();
}
console.log('PASS v119 mobile: five scoped editions, B30/B50 export, category OP, level export, calculator and version cutoffs');
