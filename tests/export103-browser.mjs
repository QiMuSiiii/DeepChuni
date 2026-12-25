import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createRequire} from 'node:module';
import {previewServer} from './preview-server.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const server=await previewServer(),browser=await chromium.launch({channel:'chrome',headless:true}),out='.work/validation/v103';await fs.mkdir(out,{recursive:true});
const report={fixtureOnly:true,slowNetworkSimulated:true,errors:[]};
try{
 const context=await browser.newContext({viewport:{width:390,height:900},isMobile:true,hasTouch:true,acceptDownloads:true}),page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));
 await page.goto(server.url);await page.waitForFunction(()=>typeof current!=='undefined'&&current?.demoScope&&queryCatalog&&!queryBusy);
 let nativeFallbacks=0;const nativeRequest=request=>{const url=new URL(request.url());if(url.pathname.startsWith('/jacket/')&&url.searchParams.get('v')==='103')nativeFallbacks++;};page.on('request',nativeRequest);
 await page.evaluate(()=>{void openLevelScoreList102('15+');});await page.waitForFunction(()=>document.getElementById('shareExportDownload')?.disabled===false,null,{timeout:15000});
 assert.match(await page.evaluate(()=>document.querySelector('#shareExportDialog')?.dataset.exportResult||''),/^\d+×\d+\s*PNG/);assert.equal(nativeFallbacks,0,'bundled manifest URLs must actually load without the legacy fallback');
 await page.locator('#shareExportDialog .dialoghead button[aria-label="关闭图片导出"]').click();page.off('request',nativeRequest);report.nativeStaticCovers=true;
 const colors=await page.evaluate(()=>{
  const canvas=document.createElement('canvas');canvas.width=660;canvas.height=200;const ctx=canvas.getContext('2d'),data=[];
  ['fullcombo','alljustice','alljusticecritical',null].forEach((mark,i)=>{const row={id:i,level_index:3,title:'颜色验证 · 演示',score:mark==='alljusticecritical'?1010000:1008500,played:true,full_combo:mark};levelCanvasCard99(ctx,row,i*165+5,5,145,168,null);/* v204 moved the lamp into the footer badge row: find it by colour inside the card */const px=ctx.getImageData(i*165+5,5,145,168).data,want=[[5,150,105],[245,158,11],[236,72,153]],hit=[0,0,0];for(let k=0;k<px.length;k+=4)want.forEach((c,j)=>{if(Math.abs(px[k]-c[0])+Math.abs(px[k+1]-c[1])+Math.abs(px[k+2]-c[2])<24)hit[j]++;});data.push(hit);});
  return{pixels:data,png:canvas.toDataURL('image/png').split(',')[1]};
 });
 // Per card: pixel counts matching FC emerald #059669, AJ amber #f59e0b, AJC pink #ec4899 (fallback badges; no sprites here)
 assert.ok(colors.pixels[0][0]>40,'FC lamp badge must be emerald green: '+colors.pixels[0]);
 assert.ok(colors.pixels[1][1]>40,'AJ lamp badge must be amber gold: '+colors.pixels[1]);
 assert.ok(colors.pixels[2][2]>40,'AJC lamp badge must be vivid pink: '+colors.pixels[2]);
 assert.ok(colors.pixels[3].every(n=>n<40),'unlamped card has no lamp badge: '+colors.pixels[3]);report.markColors=colors.pixels;await fs.writeFile(out+'/fc-aj-ajc-colors.png',Buffer.from(colors.png,'base64'));
 const manifest=await(await context.request.get(server.url+'/api/jackets/manifest')).json();
 await page.evaluate(()=>ensureChunk198('export')); // 导出模型随 /chunks/export.js 按需加载
 const info=await page.evaluate(files=>{const model=shareExportModel('level',true,{level:'13+',catalog:queryCatalog,independent:true}),rows=model.groups.flatMap(g=>g.rows),urls=[...new Set(rows.map(r=>files[r.jacket||r.id]).filter(Boolean))];return{rows:rows.length,unique:urls.length,fail:urls[0],transient:urls[1],failIds:[...new Set(rows.filter(r=>files[r.jacket||r.id]===urls[0]).map(r=>String(r.jacket||r.id)))],missing:rows.filter(r=>files[r.jacket||r.id]===urls[0]).length};},manifest.files);
 const art=Buffer.from(await(await fetch(server.url+'/theme/verse-jacket')).arrayBuffer());
 let slow=true,fail=true,transient=true,requests=0,fallbacks=0,completed=0,active=0,maxActive=0;
 const delay=Math.ceil(22500/Math.ceil(info.unique/6));
 await page.route(/\/(?:_jackets|jacket)\//,async route=>{
  const url=new URL(route.request().url()),fallback=url.pathname.startsWith('/jacket/'),id=url.pathname.split('/').at(-1);if(fallback&&url.searchParams.get('v')!=='103'){await route.continue();return;}requests++;active++;maxActive=Math.max(maxActive,active);
  try{
   if(slow)await new Promise(resolve=>setTimeout(resolve,delay));
   if(fail&&(url.pathname===info.fail||fallback&&info.failIds.includes(id))){await route.fulfill({status:404,body:'fixture unavailable'});return;}
   if(transient&&url.pathname===info.transient){transient=false;await route.fulfill({status:503,body:'fixture temporary error'});return;}
   if(fallback)fallbacks++;await route.fulfill({status:200,contentType:'image/png',body:art});completed++;
  }catch{}finally{active--;}
 });
 const start=Date.now();await page.evaluate(()=>{window.artConcurrency103={active:0,max:0};const original=shareExportImage;shareExportImage=async function(){artConcurrency103.active++;artConcurrency103.max=Math.max(artConcurrency103.max,artConcurrency103.active);try{return await original.apply(this,arguments);}finally{artConcurrency103.active--;}};void openLevelScoreList102('13+');});
 await page.waitForFunction(()=>document.getElementById('shareExportDownload')?.disabled===false,null,{timeout:45000});
 const elapsed=Date.now()-start,status=await page.locator('#shareExportStatus').innerText();
 const exportConcurrency=await page.evaluate(()=>artConcurrency103.max);
 assert.ok(elapsed>20000,'must finish covers after the former 20-second cutoff');assert.ok(fallbacks>0,'transient cover failure retries through same-origin fallback');assert.match(status,new RegExp(info.missing+' 张曲绘缺失'));assert.ok(completed>=info.unique-1);assert.ok(exportConcurrency<=6);
 report.first={elapsed,requests,completed,maxActive,exportConcurrency,fallbacks,expectedMissing:info.missing,status};
 fail=false;slow=false;await page.locator('#shareExportGenerate').click();await page.waitForFunction(()=>document.getElementById('shareExportDownload')?.disabled===false,null,{timeout:15000});
 assert.match(await page.evaluate(()=>document.querySelector('#shareExportDialog')?.dataset.exportResult||''),/^\d+×\d+\s*PNG/);report.retryAllLoaded=true;
 const pending=page.waitForEvent('download');await page.locator('#shareExportDownload').click();const download=await pending;assert.match(download.suggestedFilename(),/LEVEL_13\+_/);await download.saveAs(out+'/level13plus-network-fixture.png');
 // Cancel a new queued batch, then ensure it cannot overwrite the next level.
 slow=true;await page.locator('#shareExportGenerate').click();await page.waitForTimeout(80);await page.locator('#shareExportDialog .dialoghead button[aria-label="关闭图片导出"]').click();const atClose=requests;
 await page.waitForTimeout(delay+150);assert.equal(requests,atClose,'closed export must stop scheduling queued artwork');
 slow=false;await page.evaluate(()=>{void openLevelScoreList102('15+');});await page.waitForFunction(()=>document.getElementById('shareExportDownload')?.disabled===false,null,{timeout:15000});assert.equal(await page.locator('#shareExportLevel').inputValue(),'15+');assert.match(await page.evaluate(()=>document.querySelector('#shareExportDialog')?.dataset.exportResult||''),/^\d+×\d+\s*PNG/);report.cancelAndNextGrade=true;
 await page.locator('#shareExportDialog .dialoghead button[aria-label="关闭图片导出"]').click();
 // The custom table's Rating (moved from v146): with a custom filter on, B50 export reports the custom table's own mean,
 // labelled 自定义分表 RATING; the official, mixed B30 and profile exports keep their own Rating and label.
 await page.evaluate(()=>{demoChoice('sample-gold');goto('records');});await page.waitForFunction(()=>current&&queryCatalog&&!queryBusy);
 await page.locator('[data-record-view="b50"]').click();await page.locator('#comboToggleBtn107').click();await page.locator('#comboMore>summary').click();await page.locator('#comboDiff107').selectOption('2');assert.equal(await page.locator('#comboMore').evaluate(e=>e.open&&e.querySelector('summary').textContent.includes('已选 1 项')),true,'conditions stay open and are counted');await page.waitForTimeout(150);
 await page.evaluate(()=>ensureChunk198('export')); // 导出模型随 /chunks/export.js 按需加载
 const rating=await page.evaluate(()=>{const opt=extra=>shareExportModel(extra.kind||'b50',true,{catalog:queryCatalog,independent:true,...extra});
  const official=opt({mode:'official',ignoreCombo:true}),combo=opt({mode:'official',ignoreCombo:false}),mixed30=opt({mode:'mixed30',ignoreCombo:true}),profile=opt({kind:'profile'});
  return{official:[official.rating,official.profileRatingLabel],combo:[combo.rating,combo.selectedMean,combo.profileRating,combo.profileRatingLabel,combo.selectedCount],mixed30:[mixed30.rating,mixed30.selectedMean,mixed30.profileRatingLabel],profile:profile.rating};});
 assert.ok(rating.combo[4]>0,'EXP custom table has charts');
 assert.ok(Math.abs(rating.combo[0]-rating.combo[1])<1e-9,'custom table Rating is its selected mean');
 assert.notEqual(Math.floor(rating.combo[0]*100),Math.floor(rating.official[0]*100),'EXP custom table Rating differs from the official B50');
 assert.equal(rating.combo[3],'自定义分表 RATING');assert.equal(rating.combo[2],rating.official[0],'custom export keeps the homepage Rating as profileRating');
 assert.ok(Math.abs(rating.mixed30[0]-rating.mixed30[1])<1e-9,'mixed B30 Rating is its selected mean');assert.equal(rating.mixed30[2],'混合分表 RATING');
 assert.equal(rating.profile,rating.official[0],'profile export keeps the homepage Rating');assert.match(rating.official[1],/主页 RATING/);
 report.customTableRating=rating;
 // The 低难度 OP 更高 preset keeps only the lower-difficulty chart of each inverted pair (src/features107.js matchComboAch107).
 const preset=await page.evaluate(()=>{const synth=[
  {id:1001,level_index:0,op:20,maxOp:25,played:true,score:1000000,constant:3},{id:1001,level_index:3,op:86.5,maxOp:87.5,played:true,score:1009500,constant:14.5},
  {id:1002,level_index:3,op:85.63,maxOp:87,played:true,score:1009587,constant:14.4},{id:1002,level_index:4,op:85.255,maxOp:90,played:true,score:1009006,constant:15},
  {id:1003,level_index:2,op:65.5,maxOp:67.5,played:true,score:1009200,constant:11.5},{id:1003,level_index:3,op:0,maxOp:88,played:false,score:null,constant:14.6},
  {id:1004,level_index:1,op:42.5,maxOp:45,played:true,score:1009000,constant:7},{id:1004,level_index:3,op:30,maxOp:85,played:true,score:975000,constant:14}
 ].map(r=>({...r,version:10000,unmatched:false}));
  DeepChuni107.parseComboCommand('倒挂');const ids=DeepChuni107.computeComboB50Rows(synth).map(r=>r.id+':'+r.level_index).sort();DeepChuni107.resetCombo();return ids;});
 assert.deepEqual(preset,['1002:3','1003:2','1004:1'],'op_inversion preset keeps only the lower-difficulty chart of each inversion');
 // The web OP poster opens on the player's OP composition (OP 构成), like the rest of the site (moved from v151).
 await page.evaluate(()=>{for(const d of [...document.querySelectorAll('dialog[open]')].reverse())d.close();openShareExport('op-report',{opMode:'overview'});}); // what the toolbox 导出 OP 图 entry runs (src/arcade-core151.js)
 await page.waitForSelector('#shareExportDialog[open] #shareExportOpMode151',{state:'attached'});
 assert.deepEqual(await page.evaluate(()=>[document.querySelector('#shareExportOpMode151')?.value,document.querySelector('#shareExportOpScope151')?.value]),['overview','player'],'OP poster defaults to the overview of 玩家 OP 构成');
 // 单等级细定数 OP, all charts, MATE theme: the download is named by level, scope and theme.
 await page.evaluate(()=>document.querySelector('#shareExportDialog [data-op-mode214="level-const"]').click());
 await page.waitForFunction(()=>document.querySelector('#shareExportOpLevelWrap151')?.hidden===false);
 await page.locator('#shareExportOpLevel151').selectOption('14+');await page.locator('#shareExportOpScope151').selectOption('full');
 await page.evaluate(()=>document.querySelector('#shareExportThemeGroup108 [data-export-theme="mate"]').click());
 await page.waitForFunction(()=>{const st=document.querySelector('#shareExportDialog')?.dataset.exportResult||'';return document.querySelector('#shareExportDownload')?.disabled===false&&st.includes('MATE')&&st.includes('LV 14+');},null,{timeout:25000});
 const opDownload=page.waitForEvent('download');await page.evaluate(()=>document.querySelector('#shareExportDownload').click());
 assert.match((await opDownload).suggestedFilename(),/^CHUNI_OP_LV_14P_FULL_.*_mate\.png$/);
 await page.evaluate(()=>{for(const d of [...document.querySelectorAll('dialog[open]')].reverse())d.close();});
 // The category tab's 导出 OP 图 keeps the active grouping (乐曲种类).
 await page.evaluate(()=>{goto('op');const by=document.getElementById('categoryBy');by.value='genre';by.dispatchEvent(new Event('change',{bubbles:true}));document.getElementById('exportCategoryOpBtn151').click();});
 await page.waitForSelector('#shareExportDialog[open] #shareExportOpMode151',{state:'attached'});
 await page.waitForFunction(()=>document.querySelector('#shareExportDownload')?.disabled===false,null,{timeout:25000});
 const catMode=await page.evaluate(()=>[document.querySelector('#shareExportOpMode151')?.value,document.querySelector('#shareExportDialog')?.dataset.exportResult||'']);
 assert.equal(catMode[0],'cat-genre','category OP export inherits the genre grouping');assert.match(catMode[1],/乐曲种类/);
 await page.evaluate(()=>{for(const d of [...document.querySelectorAll('dialog[open]')].reverse())d.close();});
 assert.deepEqual(report.errors,[]);report.status='PASS';await context.close();
}catch(error){report.status='FAIL';report.error=error.stack;throw error;}finally{await fs.writeFile(out+'/export-browser.json',JSON.stringify(report,null,2)+'\n');await browser.close();await server.close();}
console.log('PASS export103 browser: FC/AJ/AJC pixels, >20-second complete batch, transient retry, accurate missing count, recovery, PNG and cancellation.');
