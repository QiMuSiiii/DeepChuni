import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import path from 'node:path';
import {server,browser,previewDir,errors,checkHeading,studio,run} from './annual-report-studio.mjs';

async function signedIn(){
 const {ctx,page,visit,start,click,action,tab,layout,theme,fill,draft,openSlot,reset,inspect}=await studio();
 await visit('/');let shown;
 // Signed-in profile with site records.
 const registration=await page.request.post(server.url+'/api/auth/register',{headers:{Origin:server.url},data:{username:'annual_studio_test',password:'annual-studio-test-2026',displayName:'年报测试玩家'}});assert.equal(registration.status(),201);
 const account=(await (await page.request.get(server.url+'/api/session')).json()).user;assert.ok(account?.id);
 await page.evaluate(user=>{
  siteUser=user;cloudSources=[{id:'annual-test-source',provider:'lxns',player:{name:'年报测试玩家'}}];
  const fixtureScores=rows.filter(r=>r.played&&r.level_index===3).slice(0,8).map((r,i)=>({id:r.id,level_index:r.level_index,score:r.score,full_combo:r.full_combo,play_count:i===2?37:1}));
  window.__annualProfileFixture={...current,key:'cloud-annual-test-source',ownerId:user.id,sourceId:'annual-test-source',demo:false,demoScope:null,demoId:null,empty:false,player:{...current.player,name:user.display_name},preferences:{...current.preferences,displayName:user.display_name},meta:{...current.meta,provider:'浏览器测试档案'},scores:fixtureScores};
  activate(window.__annualProfileFixture);setAccountBtnLabel(user.display_name);applyAccessUI();renderAccountCenter();
 },account);
 await checkHeading(page,true);
 // The account's own record mixes all of its sources, so its Rating and OP growth are not shown.
 const summary={firstAt:Date.parse('2026-02-01T04:00:00Z')/1000,ratingJourney:{start:15.25,peak:17.23,current:17.01,monthlyPeak:{7:17.99}},activeDays:42,longestStreak:8,syncStats:{totalSnapshots:23,totalUpdatedCharts:456,totalOpGain:4321.5},minigames:{dailyPlays:31,dailyWins:22},qqTotalCommands:123};
 let respond=r=>r.fulfill({json:{ok:true,hasData:true,summary}});
 await page.route('**/api/annual/summary?**',r=>respond(r));
 // 中二节奏2026 ended on 2026-09-10; anything after that belongs to the next version.
 const trend=[['2026-01-05',16.02],['2026-04-02',16.55],['2026-08-30',17.17],['2026-09-20',15.1]].map(([date,value])=>({date:date+'T04:00:00Z',rating:value}));
 let trendPoints=[],record=null;const trendRequests=[];
 const [id,level,now]=await page.evaluate(()=>{const r=window.__annualProfileFixture.scores[0];return [r.id,r.level_index,r.score];}),played={since:Date.parse('2026-03-01T04:00:00Z'),until:Date.parse('2026-12-02T04:00:00Z'),syncs:3,region:'cn',rating:{6:16.4,12:17.23},scores:[[id,level,now-20000,null,[[Date.parse('2026-12-02T04:00:00Z'),now,null]]]]};
 await page.route('**/api/sources/*/growth?**',r=>{
  const query=new URL(r.request().url()).searchParams;if(query.get('kind')==='annual')return r.fulfill({json:{ok:true,record,older:null}});if(query.get('kind')==='trend')trendRequests.push(query.get('version'));
  return r.fulfill({json:query.get('version')==='23000'?{ok:true,data:trendPoints}:{points:[]}});
 });
 const statusIs=text=>page.waitForFunction(text=>document.querySelector('.ar-status')?.textContent.includes(text),text);
 // A failed request keeps the profile data, and the next open tries again.
 respond=r=>r.fulfill({status:503,json:{error:'temporarily unavailable'}});
 await page.evaluate(()=>openGrowth79('annual-test-source'));await page.locator('#growth79Dialog .growth-tabs107 [data-growth-annual]').click();
 await page.waitForFunction(()=>document.querySelector('.ar-status')?.textContent==='2026 年记录读取失败');assert.ok(await page.locator('[data-ar-action="retry"]').isVisible());assert.equal((await draft()).playerName,'年报测试玩家');await page.keyboard.press('Escape');
 respond=r=>r.fulfill({json:{ok:true,hasData:false}});
 await page.evaluate(()=>window.openAnnualReportDialog());await statusIs('没有其他记录');await page.keyboard.press('Escape');
 // Records that arrive while the player is typing leave that field and its focus alone.
 trendPoints=trend;record=played;let release;const home=await page.evaluate(()=>document.querySelector('#playerRating').textContent);assert.match(home,/^\d+\.\d\d$/);
 const gate=new Promise(resolve=>release=resolve);
 respond=async r=>{await gate;await r.fulfill({json:{ok:true,hasData:true,summary}});};
 await page.evaluate(()=>window.openAnnualReportDialog());await tab('info');
 await fill('playerName','正在输入的名字');release();
 await statusIs('和 2026 年记录');
 assert.equal(await page.evaluate(()=>document.activeElement.dataset.arField),'playerName','Typing keeps its focus');
 const ratings=d=>[d.playerName,d.ratingStart,d.rating2026,d.ratingNow];
 let filled=await draft();assert.deepEqual(ratings(filled),['正在输入的名字','16.02','17.17',home]);
 assert.ok(trendRequests.includes('23000'));
 await reset();filled=await draft();assert.deepEqual(ratings(filled),['年报测试玩家','16.02','17.17',home]);
 const grown=filled.tiles.find(t=>t.label==='今年 OP 增长');assert.match(grown.value,/^\+\d+\.\d\d$/);assert.equal(grown.caption,'自 3 月 1 日起');
 shown=await inspect('records');assert.ok(shown.includes('1 月')&&shown.includes('12 月'),'Monthly records draw the Rating curve');
 assert.ok(shown.includes('年初 16.02  →  中二节奏2026 结算 17.17（+1.15）'));
 // Every point of the curve carries its month and its Rating, in each layout, with a full year of steady, steep and falling steps.
 const year=[16.02,16.11,16.24,16.55,16.58,16.71,16.8,17.17,15.1,15.86,15.86,16.43];
 trendPoints=year.slice(0,8).map((rating,i)=>({date:`2026-0${i+1}-05T04:00:00Z`,rating}));record={...played,rating:Object.fromEntries(year.slice(8).map((v,i)=>[i+9,v]))};
 // The history of a source is read once, so the year comes from another one.
 await page.keyboard.press('Escape');
 await page.evaluate(()=>{cloudSources=cloudSources.map(v=>({...v,id:'annual-year-source'}));activate({...window.__annualProfileFixture,key:'cloud-annual-year-source',sourceId:'annual-year-source'});window.openAnnualReportDialog();});
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('chuni-annual-report-draft:v1')).trend.length===12);
 for(const [size,look] of [['poster','star'],['card','mate'],['sheet','xvx']]){
  await layout(size);await theme(look);shown=await inspect('a full year '+size);const from=shown.indexOf('16.02');
  assert.deepEqual(shown.slice(from,from+24),year.flatMap((v,i)=>[v.toFixed(2),i+1+' 月']),size);
 }
 // The player decides which months the curve shows, and that choice is kept.
 const month=m=>`[data-ar-month="${m}"]`,pressed=()=>page.locator('[data-ar-month][aria-pressed="true"]').evaluateAll(all=>all.map(b=>Number(b.dataset.arMonth))),onCurve=list=>list.filter(v=>/^(\d+ 月|年初)$/.test(v));
 await tab('info');assert.equal(await page.locator('[data-ar-month]').count(),12);
 for(const m of [1,9,10])await click(month(m));
 assert.equal(await page.evaluate(()=>document.activeElement.dataset.arMonth),'10','The switch keeps its focus');
 shown=await inspect('three months hidden');assert.deepEqual(onCurve(shown),[2,3,4,5,6,7,8,11,12].map(m=>m+' 月'));assert.ok(!shown.includes('15.10'));
 assert.ok(shown.includes('年初 16.02  →  中二节奏2026 结算 17.17（+1.15）'),'Only the curve changes');
 await page.keyboard.press('Escape');await page.evaluate(()=>window.openAnnualReportDialog());await statusIs('和 2026 年记录');await tab('info');
 assert.deepEqual(await pressed(),[2,3,4,5,6,7,8,11,12]);assert.deepEqual((await draft()).monthsOff,[1,9,10]);
 for(const m of [2,3,4,5,6,7,8])await click(month(m));assert.deepEqual(onCurve(await inspect('two months')),['11 月','12 月']);
 await click(month(11));shown=await inspect('one month');assert.deepEqual(onCurve(shown),[]);assert.ok(shown.includes(home));assert.match(await page.locator('.ar-months small').innerText(),/至少选两个月/);
 await reset();await tab('info');assert.equal((await pressed()).length,12);
 // Without a January of its own the curve begins with 年初, which can be typed and left out like a month.
 trendPoints=[{date:'2025-12-20T04:00:00Z',rating:15.9},...trendPoints.slice(3)];await page.keyboard.press('Escape');
 await page.evaluate(()=>{cloudSources=cloudSources.map(v=>({...v,id:'annual-late-source'}));activate({...window.__annualProfileFixture,key:'cloud-annual-late-source',sourceId:'annual-late-source'});window.openAnnualReportDialog();});
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('chuni-annual-report-draft:v1')).trend.length===9);await tab('info');
 assert.equal(await page.locator(month(0)).innerText(),'年初 15.90');await fill('ratingStart','15.5');assert.equal(await page.locator(month(0)).innerText(),'年初 15.50');
 await click(month(0));assert.deepEqual((await draft()).monthsOff,[0],'The click that leaves the field counts');
 shown=await inspect('no start of the year');assert.deepEqual(onCurve(shown),[4,5,6,7,8,9,10,11,12].map(m=>m+' 月'));assert.ok(shown.some(v=>v.startsWith('年初 15.50  →')));
 await click(month(0));assert.deepEqual(onCurve(await inspect('start of the year')).slice(0,2),['年初','4 月']);await reset();
 trendPoints=trend;record=played;
 // Other providers keep no Rating history, so nothing is claimed about the end of 中二节奏2026.
 await page.keyboard.press('Escape');trendRequests.length=0;
 await page.evaluate(()=>{cloudSources=cloudSources.map(v=>({...v,id:'annual-other-source',provider:'fish'}));activate({...window.__annualProfileFixture,key:'cloud-annual-other-source',sourceId:'annual-other-source'});window.openAnnualReportDialog();});
 await statusIs('和 2026 年记录');filled=await draft();
 assert.deepEqual([filled.ratingStart,filled.rating2026,filled.ratingNow],['','',home]);assert.deepEqual(trendRequests,[]);
 assert.ok(!(await inspect('no history')).some(v=>v.includes('2026 结算')));
 // What the player types there stays when the profile is read again.
 await tab('info');await fill('rating2026','16.88');await page.keyboard.press('Escape');await page.evaluate(()=>window.openAnnualReportDialog());
 await statusIs('和 2026 年记录');assert.equal((await draft()).rating2026,'16.88');assert.ok((await inspect('typed for another provider')).some(v=>v.includes('中二节奏2026 结算 16.88')||v.includes('2026 结算 16.88')));
 await reset();
 await page.keyboard.press('Escape');
 await page.evaluate(()=>{cloudSources=cloudSources.map(v=>({...v,id:'annual-test-source',provider:'lxns'}));activate(window.__annualProfileFixture);window.openAnnualReportDialog();});await statusIs('和 2026 年记录');
 await tab('info');await click('[data-ar-stat="played"], [data-ar-stat][aria-pressed="true"]');await click('[data-ar-stat="qq"]');
 assert.ok((await draft()).tiles.some(t=>t.value==='123 次'));
 // A chosen title that the scores can answer is filled in and keeps following them.
 const playCount=async()=>(await inspect('play count')).filter(v=>v==='累计 37 次').length,plays='[data-ar-title="游玩次数最多"]';
 assert.equal(await playCount(),0,'It is offered, not added by itself');
 await tab('content');await click(plays);assert.equal(await playCount(),1);await click(plays);assert.equal(await playCount(),0);await click(plays);
 await page.keyboard.press('Escape');await page.evaluate(()=>window.openAnnualReportDialog());await statusIs('和 2026 年记录');assert.equal(await playCount(),1);
 // Hidden level and board preferences are respected by a new report.
 await page.evaluate(()=>{siteUser={...siteUser,preferences:{...siteUser.preferences,leaderboard:{hideLevel:true,hideBoard:true}}};});
 await reset();assert.deepEqual((({showLevel,showBoard})=>[showLevel,showBoard])(await draft()),[false,false]);assert.ok(!(await inspect('private')).includes('Lv.'));
 await tab('decor');await page.locator('[data-ar-category]').first().waitFor();await action('library');await click('#mascotGallery [data-choose-avatar]');
 // All six required geometries, both data personas, Classic and Clean light/dark.
 for(const persona of ['guest','authenticated']){
  await page.evaluate(({persona,user})=>{siteUser=persona==='guest'?null:user;cloudSources=persona==='guest'?[]:[{id:'annual-test-source',provider:'lxns',player:{name:'年报测试玩家'}}];activate(persona==='guest'?demoAccount():window.__annualProfileFixture);setAccountBtnLabel(persona==='guest'?'登录 / 注册':user.display_name);applyAccessUI();},{persona,user:account});
  for(const [style,art,scheme] of [['classic','xvx','light'],['classic','paradiselost','dark'],['clean','xvx','light'],['clean','paradiselost','dark']]){
   await page.evaluate(async({style,art,scheme})=>{localStorage.setItem('chuni-art-theme',art);applyVisualTheme();await window.DeepChuniCleanUI174.setStyle(style);window.DeepChuniCleanUI174.setScheme(scheme);},{style,art,scheme});
   for(const [w,h] of [[320,568],[375,812],[812,375],[768,1024],[1024,768],[1440,900]]){
    await page.setViewportSize({width:w,height:h});
    for(const name of ['content','info','style','decor']){
     await tab(name);
     if(name==='content')await openSlot(1);
     if(name==='decor')await page.locator('#ar-select-layer').selectOption('0');
     const g=await page.evaluate(()=>{
      const d=document.getElementById('annualReportDialog'),box=e=>e.getBoundingClientRect(),title=d.querySelector('h2');
      const visible=[...d.querySelectorAll('select,textarea,button,.ar-field,.ar-section,.ar-tile,.ar-slots,.ar-editor-body')].filter(e=>box(e).width&&!e.closest('.ar-preview'));
      return {page:document.documentElement.scrollWidth-innerWidth,dialog:d.scrollWidth-d.clientWidth+d.scrollTop,body:d.querySelector('.ar-editor-body').scrollWidth-d.querySelector('.ar-editor-body').clientWidth,
       editor:box(d.querySelector('.ar-editor-body')).height,preview:box(d.querySelector('.ar-preview')).height,
       footer:[...d.querySelectorAll('.ar-actions button')].every(b=>box(b).bottom<=innerHeight&&box(b).left>=0&&box(b).right<=innerWidth),
       tabs:[...d.querySelectorAll('.ar-tabs button')].every((t,i,all)=>t.offsetTop===all[0].offsetTop&&t.scrollWidth<=t.clientWidth+1),
       title:title.scrollWidth-title.clientWidth,overflow:visible.filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.className||e.id||e.textContent.slice(0,20))};
     });
     const note=JSON.stringify({persona,style,scheme,w,h,name,g});
     assert.ok(g.page===0&&g.dialog===0&&g.body<=0&&g.footer&&g.tabs&&g.title<=1,note);
     assert.ok(g.editor>=120&&g.preview>=140,'Both panes stay usable '+note);
     assert.deepEqual(g.overflow,[],note);
     if(process.env.SAVE_ANNUAL_PREVIEWS==='1'&&persona==='authenticated'&&[375,1440].includes(w)){await mkdir(previewDir,{recursive:true});await page.screenshot({path:path.join(previewDir,`annual-editor-${style}-${scheme}-${w}-${name}.png`)});}
    }
   }
  }
 }
 await ctx.close();
}
async function onPhone(){
 // On a phone: searching scrolls the editor column only, and two fingers scale and rotate a sticker.
 const phone=await (await browser.newContext({viewport:{width:375,height:812},hasTouch:true,isMobile:true})).newPage();phone.on('pageerror',e=>errors.push(e.message));
 const drawn=()=>phone.waitForFunction(()=>document.querySelector('#ar-canvas')?.dataset.ready==='true');
 await phone.goto(server.url+'/');await phone.waitForFunction(()=>typeof current!=='undefined'&&current?.demoScope&&!queryBusy);await phone.evaluate(()=>window.openAnnualReportDialog());
 await drawn();
 await phone.locator('[data-ar-slot="1"]').tap();await phone.locator('[data-ar-field="picks.1.caption"]').fill('a');await phone.locator('.ar-song-hit').first().waitFor();
 assert.equal(await phone.locator('#annualReportDialog').evaluate(d=>d.scrollTop),0);await phone.locator('.ar-song-hit').first().tap();
 assert.ok(await phone.evaluate(()=>{const body=document.querySelector('.ar-editor-body').getBoundingClientRect(),next=document.querySelector('[data-ar-step="1"]').getBoundingClientRect();return next.top>=body.top&&next.bottom<=body.bottom&&next.height>=40;}),'The next button is in reach after a song was chosen');
 await phone.locator('[data-ar-tab="decor"]').tap();await phone.locator('[data-ar-part="EX TAP"]').tap();await phone.locator('.ar-grip').first().waitFor();
 const layer=()=>phone.evaluate(()=>JSON.parse(localStorage.getItem('chuni-annual-report-draft:v1')).layers[0]),still=await layer();
 await drawn();// The redraw replaces the handles.
 const area=await phone.locator('[data-ar-layer="0"]').boundingBox(),px=area.x+area.width/2,py=area.y+area.height/2,cdp=await phone.context().newCDPSession(phone);
 const touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x,y,id}))});
 await touch('touchStart',[[px,py]]);await touch('touchStart',[[px,py],[px+60,py]]);for(let i=1;i<=6;i++)await touch('touchMove',[[px,py],[px+60+i*5,py+i*10]]);await touch('touchEnd',[]);
 await phone.waitForFunction(()=>JSON.parse(localStorage.getItem('chuni-annual-report-draft:v1')).layers[0].angle>20);assert.ok((await layer()).scale>still.scale*1.4);
 await phone.context().close();
}
await run('annual-report-devices-browser: signed-in records, 2 personas × 4 skins × 6 viewports × 4 tabs, touch',[signedIn],[onPhone]);
