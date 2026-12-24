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
 // Register & seed 2 cloud sources so we can verify exporting non-active source without switching active source
 const reg=await ctx.request.post(server.url+'/api/auth/register',{headers,data:{username:'browser_seos_u',password:'pass-word-1234'}});
 assert.equal(reg.status(),201,await reg.text());
 const imp1=await ctx.request.post(server.url+'/api/import/csv',{headers,data:{name:'PrimarySrc',scores:[{id:2135,level_index:3,score:1008500,full_combo:'fullcombo'},{id:2703,level_index:3,score:1009200,full_combo:'alljustice'}]}});
 assert.equal(imp1.status(),200);
 const src1=await imp1.json();
 const imp2=await ctx.request.post(server.url+'/api/import/csv',{headers,data:{name:'BackupSrc',scores:[{id:2652,level_index:3,score:1009900,full_combo:'alljustice'}]}});
 assert.equal(imp2.status(),200);
 const src2=await imp2.json();

 const page=await ctx.newPage();
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(server.url,{waitUntil:'networkidle'});
 await page.waitForFunction(()=>typeof current!=='undefined'&&current&&!current.empty&&!queryBusy,{timeout:15000});

 // 1. Records page: search "air" ranks #317 Air at #1; sort by "op_value" switches card metric & sorts by numeric OP
 await page.locator('[data-tab="records"]').first().click();
 await page.waitForSelector('#sortSelect');
 await page.locator('#sortSelect').selectOption('op_value');
 await page.waitForTimeout(150);
 const opSortState=await page.evaluate(()=>{
  const metric=document.getElementById('cardMetric')?.value;
  const firstCardText=document.querySelector('#cards .scorecard .cardbottom')?.textContent||'';
  const played=list.filter(r=>r.played!==false&&r.level_index!==5&&Number.isFinite(r.op));
  const nonDecreasing=played.every((r,i)=>!i||played[i-1].op>=r.op-1e-9);
  return {metric,firstCardText,playedCount:played.length,nonDecreasing};
 });
 assert.equal(opSortState.metric,'op_value','selecting op_value sort switches cardMetric to op_value');
 assert.ok(opSortState.firstCardText.includes('OP'),'card bottom shows OP numeric value');
 assert.equal(opSortState.nonDecreasing,true,'played rows sorted descending by numeric OP');

 const unfiltered=await page.evaluate(()=>list.length);
 await page.locator('#searchInput').fill('air');
 // The first results count: they come when the pinyin and alias data are there, not after a fixed time.
 await page.waitForFunction(n=>list.length!==n,unfiltered);
 const firstAirId=await page.evaluate(()=>list[0]?.id);
 assert.equal(firstAirId,317,'searching air in records ranks Air (#317) first');
 await page.locator('#searchInput').fill('');
 await page.waitForTimeout(240);

 // 1b. Records-page CSV export matches LXNS CHUNITHM columns and round-trips
 const [recordCsv]=await Promise.all([
  page.waitForEvent('download'),
  page.locator('#exportBtn').click()
 ]);
 assert.ok(/\.csv$/i.test(recordCsv.suggestedFilename()),recordCsv.suggestedFilename());
 const recordCsvText=await fs.readFile(await recordCsv.path(),'utf8');
 assert.equal(recordCsvText.split(/\n/)[0],'id,song_name,level,level_index,score,rating,over_power,clear,full_combo,full_chain,rank,upload_time,play_time');
 await page.evaluate(()=>ensureChunk198('import'));
 await page.waitForFunction(()=>typeof readFileScoreCSV==='function'&&typeof parseIdScoreCSV==='function');
 const recordParsed=await page.evaluate(txt=>{
  const table=readFileScoreCSV(txt);
  return {isChunilib:isChunilibCSV(table),parsed:parseIdScoreCSV(table)};
 },recordCsvText);
 assert.equal(recordParsed.isChunilib,false);
 assert.ok(recordParsed.parsed.scores.length>=1);

 // 2. Single-song leaderboard search: IMPACT, Ai C, air rank #1 and Enter selects
 await page.locator('[data-tab="leaderboard"]').first().click();
 // The list arriving redraws the page: a search box that was just entered keeps the focus, and what is typed next.
 const songList=/\/api\/leaderboard\?type=song/;
 await page.route(songList,async route=>{await new Promise(r=>setTimeout(r,900));await route.continue();});
 await page.locator('[data-lb-type="song"]').click();
 const box=await page.waitForSelector('#lbSongSearchInput107');
 await box.focus();
 await page.waitForFunction(el=>!el.isConnected,box);
 assert.equal(await page.evaluate(()=>document.activeElement.id),'lbSongSearchInput107','the redraw took the focus away');
 await page.unroute(songList);
 for(const [q,expectedId] of [['IMPACT',2135],['Ai C',2703],['air',317]]){
  await page.locator('#lbSongSearchInput107').fill(q);
  await page.waitForSelector('#lbSongDropdown107:not([hidden]) .lb-drop-item107');
  const firstPick=await page.locator('#lbSongDropdown107 .lb-drop-item107').first().getAttribute('data-lb-pick-song');
  assert.equal(Number(firstPick),expectedId,`leaderboard search "${q}" ranks #${expectedId} first`);
 }
 await page.locator('#lbSongSearchInput107').press('Enter');
 await page.waitForFunction(()=>document.querySelector('.lb-selected-song-info107 p')?.textContent?.includes('#317'),{timeout:8000});
 assert.notEqual(await page.evaluate(()=>document.activeElement.id),'lbSongSearchInput107','a chosen song ends the search');

 // 3. Data source export (JSON & CSV) from Manage Sources without switching active source
 const activeBefore=await page.evaluate(()=>current.sourceId);
 await page.locator('#siteAccountBtn').click();
 await page.waitForSelector('#siteAccountDialog[open] .source79-card');
 const nonActiveId=String(activeBefore)===String(src2.sourceId)?src1.sourceId:src2.sourceId;
 const card=page.locator(`.source79-card:has([data-cloud-view="${nonActiveId}"])`);
 await card.locator('.source-export-toggle').click();
 const [jsonDl]=await Promise.all([
  page.waitForEvent('download'),
  card.locator(`[data-source-export="${nonActiveId}"][data-export-format="json"]`).click()
 ]);
 assert.ok(/\.json$/i.test(jsonDl.suggestedFilename()),jsonDl.suggestedFilename());
 const jsonPath=await jsonDl.path();
 const exportedJson=JSON.parse(await (await import('node:fs/promises')).readFile(jsonPath,'utf8'));
 assert.equal(exportedJson.schemaVersion,1);
 assert.ok(exportedJson.scores.length>=1);

 await card.locator('.source-export-toggle').click();
 const [csvDl]=await Promise.all([
  page.waitForEvent('download'),
  card.locator(`[data-source-export="${nonActiveId}"][data-export-format="csv"]`).click()
 ]);
 assert.ok(/\.csv$/i.test(csvDl.suggestedFilename()),csvDl.suggestedFilename());
 const sourceCsvText=await fs.readFile(await csvDl.path(),'utf8');
 assert.equal(sourceCsvText.split(/\n/)[0],'id,song_name,level,level_index,score,rating,over_power,clear,full_combo,full_chain,rank,upload_time,play_time');
 await page.evaluate(()=>ensureChunk198('import'));
 await page.waitForFunction(()=>typeof readFileScoreCSV==='function'&&typeof parseIdScoreCSV==='function');
 const sourceParsed=await page.evaluate(txt=>{
  const table=readFileScoreCSV(txt);
  return {isChunilib:isChunilibCSV(table),parsed:parseIdScoreCSV(table)};
 },sourceCsvText);
 assert.equal(sourceParsed.isChunilib,false);
 assert.ok(sourceParsed.parsed.scores.length>=1);
 const activeAfter=await page.evaluate(()=>current.sourceId);
 assert.equal(activeAfter,activeBefore,'exporting non-active source must NOT switch active source');

 // Check mobile 320px / 375px zero horizontal overflow inside account dialog
 for(const [w,h] of [[320,568],[375,812]]){
  await page.setViewportSize({width:w,height:h});
  await page.waitForTimeout(80);
  const ov=await page.evaluate(()=>{
   const d=document.getElementById('siteAccountDialog');
   return d?d.scrollWidth-d.clientWidth:0;
  });
  assert.ok(ov<=2,`siteAccountDialog overflow at ${w}x${h}: ${ov}`);
 }

 // 4. Character lore card for G.O.D／魔縁 shows Gate of Doom (not Gate of Fate)
 await page.locator('#siteAccountDialog .dialoghead button').first().click();
 await page.setViewportSize({width:1440,height:900});
 const godCheck=await page.evaluate(async()=>{
  await window.ensureChunk198('stories');
  const idx=await window.ensureStoryIndex139();
  const res=window.resolveCharacterLoreSync139({avatarId:'character-4360',name:'G．O．D／魔縁'},idx);
  return {key:res?.character?.key,song:res?.character?.song,storySong:res?.storyMeta?.song};
 });
 assert.equal(godCheck.key,'chunithm/cs24');
 assert.equal(godCheck.song,'Gate of Doom');
 assert.equal(godCheck.storySong,'Gate of Fate');

 assert.deepEqual(errors,[],'no page errors: '+errors.join('; '));
 console.log('PASS search-export-op-sort-browser: op_value sort, LB search & Enter, non-switching JSON/CSV export, mobile fit, G.O.D／魔縁 lore.');
}finally{
 await browser.close();
 await server.close();
}
