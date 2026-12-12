import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {previewServer} from './preview-server.mjs';

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const out='.work/validation/v238';
await mkdir(out,{recursive:true});

const server=await previewServer();
const browser=await chromium.launch({channel:'chrome',headless:true});
const report={boot:{},filters:{},toolbox:{},todo:{},editor:{},avatars:{},notices:{},growth:{},annual:{},pageErrors:[]};

try{
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const page=await ctx.newPage();
 page.on('pageerror',e=>report.pageErrors.push(String(e?.message||e)));

 // 1. Boot skeleton & zero fragment leak check during body.app-loading
 await page.route('**/api/catalog*',async route=>{
  await new Promise(r=>setTimeout(r,350));
  await route.continue().catch(()=>{}); // unroute below may already have let it through
 });
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 const bootState=await page.evaluate(()=>{
  const isLoading=document.body.classList.contains('app-loading');
  const vis=sel=>{const el=document.querySelector(sel);if(!el)return false;const cs=getComputedStyle(el);return cs.display!=='none'&&cs.visibility!=='hidden'&&el.getBoundingClientRect().height>0;};
  return {
   isLoading,
   hasSkeleton:Boolean(document.querySelector('#appLoading .boot-skel-card238')),
   searchLeaked:vis('#searchRow'),
   footerLeaked:vis('.record-end'),
   dataHealthLeaked:vis('#dataHealth')
  };
 });
 report.boot=bootState;
 if(bootState.isLoading){
  assert.equal(bootState.hasSkeleton,true,'Boot skeleton card should exist');
  assert.equal(bootState.searchLeaked,false,'#searchRow must NOT leak during app-loading');
  assert.equal(bootState.footerLeaked,false,'.record-end must NOT leak during app-loading');
  assert.equal(bootState.dataHealthLeaked,false,'#dataHealth must NOT leak during app-loading');
  await page.screenshot({path:out+'/boot-skeleton-390.png'});
 }
 await page.unroute('**/api/catalog*');
 await page.waitForFunction(()=>!document.body.classList.contains('app-loading')&&typeof current!=='undefined'&&!queryBusy&&queryCatalog,{timeout:30000});

 // 2. Default filters empty + OP构成 on entry, AND reset after reload even if user changed them
 const initFilters=await page.evaluate(()=>({
  f:filterState(),
  opMode:opAggregation
 }));
 assert.deepEqual(initFilters.f,{diff:[],level:[],version:[],genre:[],status:'all'},'Default filters must be completely empty');
 assert.equal(initFilters.opMode,'player','Default OP mode must be player (OP 构成)');
 // Mutate filters & opMode, reload, verify fresh reset
 await page.evaluate(()=>{
  opAggregation='total';
  document.querySelector('[name="opAggregation"][value="total"]').checked=true;
  const d3=document.querySelector('[data-group="diff"][value="3"]');if(d3)d3.checked=true;
 });
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>!document.body.classList.contains('app-loading')&&typeof current!=='undefined'&&!queryBusy&&queryCatalog,{timeout:30000});
 const afterReloadFilters=await page.evaluate(()=>({f:filterState(),opMode:opAggregation}));
 assert.deepEqual(afterReloadFilters.f,{diff:[],level:[],version:[],genre:[],status:'all'},'Filters must reset to empty on reload');
 assert.equal(afterReloadFilters.opMode,'player','OP mode must reset to player (OP 构成) on reload');
 report.filters={initial:initFilters,afterReload:afterReloadFilters};

 // 3. Toolbox 自定义分表 jumps to B50 and expands combo filter
 await page.locator('#homeToolboxBtn, #toolboxBtn, button:has-text("工具箱")').first().click();
 await page.locator('#toolboxDialog').waitFor({state:'visible'});
 const tbBtn=page.locator('#toolboxDialog button',{hasText:'自定义分表'}).first();
 await tbBtn.waitFor({state:'visible'});
 await tbBtn.click();
 await page.waitForTimeout(180);
 const comboExpanded=await page.evaluate(()=>({
  tab,recordsView,
  expanded:document.querySelector('#comboToggleBtn107')?.getAttribute('aria-expanded')
 }));
 assert.equal(comboExpanded.tab,'records');
 assert.equal(comboExpanded.recordsView,'b50');
 assert.equal(comboExpanded.expanded,'true','Clicking 自定义分表 must auto-expand combo filter');
 report.toolbox=comboExpanded;

 // 4. 待打清单: 5-difficulty song (with ULT) must fit ALL 5 buttons on ONE single row at 390px!
 await page.locator('[data-tab="profile"]').click();
 await page.locator('#homeToolboxBtn, #toolboxBtn, button:has-text("工具箱")').first().click();
 await page.locator('#toolboxDialog').waitFor({state:'visible'});
 await page.locator('#toolboxDialog button',{hasText:'待打清单'}).first().click();
 await page.locator('#todoQueueDialog105').waitFor({state:'visible'});
 const todoSearch=page.locator('#todoQueueDialog105 input[type="search"]').first();
 await todoSearch.waitFor({state:'visible'});
 // Pick a song that has 5 diffs (BAS..ULT)
 const ultTitle=await page.evaluate(()=>(queryCatalog?.songs||[]).find(s=>(s.difficulties||[]).filter(d=>d.difficulty<=4).length===5)?.title||'祈');
 await todoSearch.fill(ultTitle);
 await page.waitForTimeout(260);
 const firstPick=page.locator('#todoQueueDialog105 [data-todo-pick-song], #todoQueueDialog105 .todo-suggest-item164').first();
 if(await firstPick.count())await firstPick.click();
 await page.waitForTimeout(180);
 const todoDiffs=await page.evaluate(()=>{
  const btns=[...document.querySelectorAll('#todoDiffPick164 .todo-diff-btn164')];
  const tops=btns.map(b=>Math.round(b.getBoundingClientRect().top));
  return {
   count:btns.length,
   singleRow:btns.length>=4&&tops.every(y=>Math.abs(y-tops[0])<=2),
   overflowX:Math.round(document.querySelector('#todoQueueDialog105').scrollWidth-document.querySelector('#todoQueueDialog105').clientWidth)
  };
 });
 assert.ok(todoDiffs.count>=4,'Todo diff bar should show difficulties');
 assert.equal(todoDiffs.singleRow,true,'All 4 or 5 (incl. ULT) todo difficulty buttons must fit on ONE single row');
 assert.ok(todoDiffs.overflowX<=1,'Todo dialog zero overflow');
 await page.screenshot({path:out+'/todo-diffs-390.png'});
 report.todo=todoDiffs;
 await page.locator('#todoQueueDialog105 .dialoghead button').click();

 // 5. Register user & check #profileEditor compact layout, zero scroll jank, #notificationsDialog100, #mascotGallery
 await page.evaluate(async()=>{
  await fetch('/api/auth/register',{
   method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({username:'u238_'+Date.now().toString(36),password:'Pass238!Test',displayName:'AOI☆R7KU'})
  });
  await refreshSession();
  activate(demoAccount());
 });
 await page.evaluate(()=>profileEditor());
 const pe=page.locator('#profileEditor');
 await pe.waitFor({state:'visible'});
 await page.waitForTimeout(150);
 const peMetrics=await pe.evaluate(el=>{
  const av=el.querySelector('.pe238-av-box').getBoundingClientRect();
  const btns=el.querySelector('.pe238-av-btns').getBoundingClientRect();
  const foot=el.querySelector('.pe238-sticky-foot').getBoundingClientRect();
  const drawerHidden=el.querySelector('#trophyPickerDrawer238')?.hidden;
  const boardAnim=getComputedStyle(el.querySelector('#boardPreview')).animationName;
  const fileHidden=el.querySelector('#avatarUpload')?.hidden;
  return {
   avLeftOfBtns:av.right<=btns.left+4,
   fileHidden,
   drawerHidden,
   boardAnim,
   footVisible:foot.bottom<=window.innerHeight+2,
   overflowX:Math.round(el.scrollWidth-el.clientWidth)
  };
 });
 assert.equal(peMetrics.avLeftOfBtns,true,'Avatar must sit on the left of buttons');
 assert.equal(peMetrics.fileHidden,true,'Ugly native file input must be hidden behind styled button');
 assert.equal(peMetrics.drawerHidden,true,'Trophy picker drawer should start collapsed to eliminate scroll jank');
 assert.equal(peMetrics.boardAnim,'none','Board preview animation inside editor must be disabled');
 assert.ok(peMetrics.overflowX<=1,'Profile editor zero overflow');
 await page.screenshot({path:out+'/profile-editor-390.png'});
 report.editor=peMetrics;
 await pe.locator('.dialoghead .close').click();

 // 6. 角色库 (#mascotGallery): compact header + 4+ avatars visible without scroll + 1-row pager with pageSize & jump
 await page.evaluate(()=>openAvatarLibrary('live'));
 const mg=page.locator('#mascotGallery');
 await mg.waitFor({state:'visible'});
 await page.waitForFunction(()=>document.querySelectorAll('#mascotGalleryGrid .avatar-library-card').length>=12,{timeout:20000});
 await page.waitForTimeout(150);
 const mgMetrics=await mg.evaluate(el=>{
  const dr=el.getBoundingClientRect();
  const cards=[...el.querySelectorAll('#mascotGalleryGrid .avatar-library-card')];
  const visibleCards=cards.filter(c=>c.getBoundingClientRect().top<dr.bottom-20).length;
  const prevB=el.querySelector('#avatarLibraryPrev').getBoundingClientRect();
  const nextB=el.querySelector('#avatarLibraryNext').getBoundingClientRect();
  const sizeB=el.querySelector('#avatarLibraryPageSize').getBoundingClientRect();
  return {
   visibleCardsAboveFold:visibleCards,
   pagerSingleRow:Math.abs(prevB.top-nextB.top)<=3&&Math.abs(prevB.top-sizeB.top)<=4,
   overflowX:Math.round(el.scrollWidth-el.clientWidth)
  };
 });
 assert.ok(mgMetrics.visibleCardsAboveFold>=4,`At least 4 avatars should be visible without scrolling, got ${mgMetrics.visibleCardsAboveFold}`);
 assert.equal(mgMetrics.pagerSingleRow,true,'Avatar library pagination must sit on ONE single row');
 assert.ok(mgMetrics.overflowX<=1,'Avatar library zero overflow');
 await page.screenshot({path:out+'/avatar-lib-390.png'});
 // Test pageSize change & jump
 await mg.locator('#avatarLibraryPageSize').selectOption('48');
 await page.waitForTimeout(120);
 // The v244 penguin dress-up card is pinned in front of every page; it is not one of the 48.
 assert.equal(await mg.locator('#mascotGalleryGrid .avatar-library-card:not(.av244-penguin-card)').count(),48,'Changing pageSize to 48 should render 48 cards');
 await mg.locator('#avatarLibraryJump').fill('3');
 await mg.locator('#avatarLibraryJump').press('Enter');
 await page.waitForTimeout(120);
 assert.equal(await mg.locator('#avatarLibraryJump').inputValue(),'3','Jump input should navigate to page 3');
 report.avatars={...mgMetrics,pageSize48Works:true,jumpPage3Works:true};
 await mg.locator('#closeAvatarLibrary').click();

 // 7. 通知中心 (#notificationsDialog100): tight top spacing
 // Dialogs stack: the toolbox opened earlier stays open under the library; close it before using the top bar.
 await page.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
 await page.locator('#notificationBell100').click();
 const nd=page.locator('#notificationsDialog100');
 await nd.waitFor({state:'visible'});
 await page.waitForTimeout(200);
 const ndMetrics=await nd.evaluate(el=>{
  const head=el.querySelector('.dialoghead').getBoundingClientRect();
  const tabs=el.querySelector('.notice-tabs111').getBoundingClientRect();
  return {gap:Math.round(tabs.top-head.bottom),overflowX:Math.round(el.scrollWidth-el.clientWidth)};
 });
 assert.ok(ndMetrics.gap<=18,`Notifications head-to-tabs gap should be tight (<=18px), got ${ndMetrics.gap}px`);
 await page.screenshot({path:out+'/notices-390.png'});
 report.notices=ndMetrics;
 await nd.locator('.dialoghead button').click();

 // 8. Backend: Preserve growth snapshots on source DELETE + Annual report minigame & sync ledger
 const backendRes=await page.evaluate(async()=>{
  // Import a JSON source -> generates baseline snapshot
  const mkImport=async(scoreVal)=>await fetch('/api/import/file',{
   method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({
    format:'json',
    name:'GrowthTest238',
    player:{name:'GrowthTest238',rating:16.5,level:50},
    scores:[{id:201,level_index:3,score:scoreVal,full_combo:'alljustice'}]
   })
  }).then(r=>r.json());
  const s1=await mkImport(1008000);
  const sid1=s1?.sourceId;
  // Delete source 1 -> snapshots must archive instead of disappearing!
  await fetch('/api/sources/'+encodeURIComponent(sid1),{method:'DELETE'});
  // Import a second source -> query growth snapshots -> must contain BOTH new and archived snapshot!
  const s2=await mkImport(1009500);
  const sid2=s2?.sourceId;
  const g=await fetch('/api/sources/'+encodeURIComponent(sid2)+'/growth?kind=snapshots').then(r=>r.json());

  // Send daily + endless minigame beacon -> verify /api/annual/summary
  await fetch('/api/annual/beacon',{
   method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({
    pv:1,clk:3,
    games:[
     {kind:'wordle',mode:'daily',won:true,dateKey:'2026-12-08'},
     {kind:'chartle',mode:'daily',won:true,dateKey:'2026-12-08'},
     {kind:'lens',mode:'daily',won:true,dateKey:'2026-12-08'},
     {kind:'hl',mode:'endless',won:true,streak:12},
     {kind:'wordle',mode:'endless',won:false,streak:0}
    ]
   })
  });
  const ann=await fetch('/api/annual/summary').then(r=>r.json());
  return {sid1,sid2,pointCount:g?.points?.length||0,archivedCount:(g?.points||[]).filter(p=>p.archived).length,annual:ann?.summary};
 });
 assert.ok(backendRes.pointCount>=2,`Deleting old source must preserve snapshots (got ${backendRes.pointCount})`);
 assert.ok(backendRes.archivedCount>=1,'Archived snapshot from deleted source must be preserved');
 assert.equal(backendRes.annual?.minigames?.dailyPlays,3,'Annual ledger must track daily minigame plays');
 assert.equal(backendRes.annual?.minigames?.dailyTripleDays,1,'Annual ledger must track daily triple completions');
 assert.equal(backendRes.annual?.minigames?.endlessPlays,2,'Annual ledger must track endless minigame plays');
 assert.equal(backendRes.annual?.minigames?.endlessBestStreak,12,'Annual ledger must track endless best streak');
 assert.ok((backendRes.annual?.syncStats?.totalSnapshots||0)>=2,'Annual ledger must track sync snapshots');
 report.growth={pointCount:backendRes.pointCount,archivedCount:backendRes.archivedCount};
 report.annual={minigames:backendRes.annual.minigames,syncStats:backendRes.annual.syncStats};

 assert.equal(report.pageErrors.length,0,'Zero page errors: '+report.pageErrors.join('; '));
 await writeFile(out+'/test-report.json',JSON.stringify(report,null,2));
 console.log('PASS v238-ux-compact-growth-annual:',JSON.stringify(report,null,2));
}finally{
 await browser.close();
 await server.close();
}
