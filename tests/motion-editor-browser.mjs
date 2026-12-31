// Exercise the actual toolbox, iframe and worker, using only in-memory accounts.
import assert from 'node:assert/strict';
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import {chromium} from 'playwright';
import {previewServer} from './preview-server.mjs';

const server=await previewServer();
const browser=await chromium.launch({channel:process.env.CHROMIUM_CHANNEL||(process.platform==='win32'?'chrome':undefined)});
const viewports=[[320,568],[375,812],[812,375],[768,1024],[1024,768],[1440,900]];
const ownerId=randomUUID(),token=randomBytes(32).toString('hex');
const errors=[],writes=[];
const title='B.B.K.K.B.K.K.';
async function visit(player,returnVisit=false){
 const page=await browser.newPage({viewport:{width:375,height:812},hasTouch:true,serviceWorkers:'block'});
 page.setDefaultTimeout(10000);
 if(player)await page.context().addCookies([{url:server.url,name:'chuni_session',value:player.token}]);
 await page.route('**/*',route=>new URL(route.request().url()).origin===server.url?route.continue():route.abort());
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',res=>{
  const path=new URL(res.url()).pathname;
  if(path==='/api/motion-labels/draft'&&res.request().method()==='PUT')writes.push(res.request().postDataJSON());
  if(path.startsWith('/motion/')&&!res.ok())errors.push(path+' '+res.status());
 });
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof current!=='undefined'&&current&&!queryBusy&&!document.body.classList.contains('app-loading'));
 assert.equal(await page.evaluate(()=>siteUser?.id??null),player?.id??null);
 await page.locator('#openToolboxBtn').tap();
 const tool=page.locator('#toolboxDialog[open] [data-toolbox-id="motion-labels"]');
 const host=page.locator('#motionWorkbenchDialog[open]');
 const frame=page.frameLocator('#motionWorkbench');
 const close=host.locator('.close');
 const section=m=>frame.locator('#sectionStrip button[data-m="'+m+'"]');
 // Hold the guest's first catalog response until the startup controls are inspected.
 const firstGuest=!player&&!returnVisit;
 let locked;
 if(firstGuest)await page.route(server.url+'/motion/catalog.json',async route=>{
  locked=await frame.locator('#choose').isDisabled();
  await route.continue();
 },{times:1});
 async function open(){
  await tool.tap();
  await frame.locator('#song').filter({hasText:title}).waitFor();
  await section(2).waitFor();
  assert.equal(await frame.locator('#sharedProgress').isVisible(),true);
  assert.match(await frame.locator('#sharedPrivacy').innerText(),/管理员/);
  assert.equal(await host.locator('[role=status]').innerText(),player?'':'登录后可保存');
 }
 await open();
 if(firstGuest){
  assert.equal(locked,true,'the catalog cannot reopen during the initial request');
  await frame.locator('#choose:enabled').waitFor();
 }
 return {page,host,frame,open,close,section};
}

async function checkLayout({page,frame,host},persona){
 for(const [width,height] of viewports){
  const label=persona+' '+width+'×'+height;
  await page.setViewportSize({width,height});
  await frame.locator(width<1200?'body.touch-editor':'body:not(.touch-editor)').waitFor();
  for(const item of [host,frame.locator('html'),frame.locator('#sharedProgress'),frame.locator('main')]){
   assert(await item.evaluate(el=>el.scrollWidth<=el.clientWidth+1),label+' horizontal overflow '+item);
  }
  for(const selector of ['#choose','#save','#lxnsOverlay','#reviewThrough','#quickActions [data-quick=join][data-hand=L]',
   '#quickActions [data-quick=thumb][data-hand=L]','#quickActions [data-quick=ring][data-hand=R]',
   '#quickActions [data-quick=rub][data-hand=R]',
   ...(width<1200?['.touch-sections button:last-child']:[])]){
   const box=await frame.locator(selector).boundingBox();
   assert(box&&box.width>0&&box.height>0&&box.x>=-1&&box.y>=-1&&box.x+box.width<=width+1&&box.y+box.height<=height+1,
    label+' clipped '+selector+' '+JSON.stringify(box));
  }
  const controls=await frame.locator('.qa-row .qa-preset,#reviewThrough').evaluateAll(list=>
   list.filter(b=>b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1).map(b=>b.innerText));
  assert.deepEqual(controls,[],label+' clipped preset text');
 }
 await page.setViewportSize({width:375,height:812});
 await frame.locator('body.touch-editor').waitFor();
}

async function findChart(frame){
 await frame.locator('#choose').tap();
 const query=frame.locator('#query');
 const match=key=>frame.locator('#results .entry[data-key="'+key+'"]');
 assert.equal(await frame.locator('#sort').inputValue(),'priority');
 await frame.locator('#results .entry').first().waitFor();
 assert.equal(await frame.locator('#loadError').textContent(),'');
 const first=await frame.locator('#results .entry').first().evaluate(b=>[b.dataset.completion,b.children[4].innerText]);
 assert.equal(first[0],'unfinished');
 assert.match(first[1],/^(?:MAS|EXP|ULT) 1\d/,'an unfinished level 10+ chart comes first');
 // Alternate songs so that a previous search result cannot satisfy the next assertion.
 // The parent catalog supplies the alias and credits missing from the motion packet.
 for(const [search,key] of [['Solstånd','710-3'],['曲师:nora2r','3-2'],['710','710-3'],
  ['谱师:Techno Kitchen','3-2'],['Solstånd','710-3'],['汉堡王','3-2']]){
  await query.fill(search);
  await match(key).waitFor();
  if(key==='710-3')await match('3-2').waitFor({state:'detached'});
 }
 assert.equal(await match('3-2').locator('.track-title').innerText(),title);
 await match('3-2').tap();
 await frame.locator('#library').waitFor({state:'hidden'});
}

async function checkTouchJudgment({frame,host,page}){
 await frame.locator('[data-pane=monitor]').tap();
 const next=frame.locator('#nextJudgment'),prev=frame.locator('#prevJudgment');
 const rank=async()=>Number((await frame.locator('#judgeRank').innerText()).split('/')[0]);
 await next.tap();
 const first=await rank(),time=Number(await frame.locator('#seek').inputValue());
 assert(first>0);
 await next.tap();
 assert.equal(await rank(),first+1);
 assert(Number(await frame.locator('#seek').inputValue())>time);
 await prev.tap();
 assert.equal(await rank(),first);
 assert.equal(Number(await frame.locator('#seek').inputValue()),time);
 for(const [width,height] of viewports){
  await page.setViewportSize({width,height});
  await frame.locator(width<1200?'body.touch-editor':'body:not(.touch-editor)').waitFor();
  const usable=await frame.locator('aside').evaluate(el=>{
   const bar=el.querySelector('.panels').getBoundingClientRect(),monitor=el.querySelector('#monitor').getBoundingClientRect();
   return bar.bottom<=monitor.top+1&&[...el.querySelectorAll('#judgeNav,#judgeNav button,#judgeRank')]
    .every(b=>b.clientWidth>0&&b.scrollWidth<=b.clientWidth+1);
  });
  assert(usable,'judgment controls overlap or overflow at '+width+'×'+height);
 }
 await page.setViewportSize({width:375,height:812});
 await frame.locator('body.touch-editor').waitFor();
 assert.equal(await host.getByText('尚未保存',{exact:true}).count(),0,'stepping through judgments does not edit the chart');
 await frame.locator('[data-pane=editing]').tap();
}

async function checkPicker({page,frame},mine,others,layouts=true){
 const route='/api/motion-labels/catalog';
 const pending=page.waitForResponse(r=>new URL(r.url()).pathname===route);
 await frame.locator('#choose').tap();
 const response=await pending;
 assert.equal(response.status(),200);
 const refs=new URL(response.url()).searchParams.get('charts').split(',');
 assert(refs.length>1&&refs.length<=80,'one bounded batch for visible rows');
 assert(refs.every(t=>/^\d+-[234]\.[0-9a-f]{64}$/.test(t)));
 // Never assume a particular chart is in the virtual first page.
 await frame.locator('#query').fill(title);
 const button=frame.locator('#results .entry[data-key="3-2"]');
 await button.locator('.coverage-others').filter({hasText:'他人已标记 '+others+' 节'}).waitFor();
 assert.equal(await button.locator('.track-completion').innerText(),'未标记完');
 if(mine)assert.equal(await button.locator('.coverage-mine').innerText(),'我已标记 '+mine+' 节');
 else assert.equal(await button.locator('.coverage-mine').count(),0,'guest has no owner badge');
 if(layouts)for(const [width,height] of viewports){
  await page.setViewportSize({width,height});
  await frame.locator(width<1200?'body.touch-editor':'body:not(.touch-editor)').waitFor();
  const fit=await button.evaluate(b=>[b,b.closest('#results'),...b.querySelectorAll('.track-completion,.track-coverage,.track-coverage span')]
    .every(el=>el.scrollWidth<=el.clientWidth+1&&(el.id==='results'||el.scrollHeight<=el.clientHeight+1)));
  assert(fit,'catalog badge cropped at '+width+'×'+height);
 }
 await page.setViewportSize({width:375,height:812});
 await frame.locator('#library [data-close]').tap();
 await frame.locator('#library').waitFor({state:'hidden'});
}

async function mark({section,frame,host},m,hand){
 await section(m).tap();
 await frame.locator('#quickActions [data-hand="'+hand+'"][data-quick=join]').tap();
 await host.getByText('尚未保存',{exact:true}).waitFor();
}
async function saved(page,button){
 const [response]=await Promise.all([
  page.waitForResponse(r=>r.request().method()==='PUT'&&new URL(r.url()).pathname==='/api/motion-labels/draft'),
  button.tap()
 ]);
 const data=await response.json();
 assert.equal(response.status(),200,JSON.stringify(data));
 assert.equal(data.ok,true);
 return data;
}

async function register(id,session,suffix){
 await server.DB.prepare("INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at) VALUES (?,?,?,'','',?)")
  .bind(id,'motion_tester'+suffix,'测试玩家'+suffix,Date.now()).run();
 await server.DB.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)')
  .bind(createHash('sha256').update(session).digest('hex'),id,Date.now()+300000).run();
 // A signed-in player needs a current score source to see the home toolbox.
 const profile={name:'MOTION_TEST',friend_code:'100000000000'+suffix,rating:13.5};
 await server.DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,summary_meta,synced_at) VALUES(?,?,'direct','direct-cloud226',?,'{}',?,'{}',?,?)")
  .bind('motion-source'+suffix,id,profile.friend_code,JSON.stringify({player:profile,scores:[{id:3,level_index:2,score:1000000}],partial:false,meta:{provider:'DeepChuni 直连'}}),
   JSON.stringify({player:profile,cnRating:13.5}),Date.now()).run();
 await server.DB.prepare('UPDATE users SET active_source_id=? WHERE id=?').bind('motion-source'+suffix,id).run();
 return {id,token:session};
}

async function reviewPublished(){
 const reviewer=await register(randomUUID(),randomBytes(32).toString('hex'),2);
 const work=await visit(reviewer);
 const {frame,host,section,page}=work;
 const before=writes.length;
 await frame.locator('#sharedTotal').filter({hasText:'已发布手法'}).waitFor();
 await section(9).tap();
 assert.equal(await section(9).getAttribute('data-state'),'shared');
 assert(await frame.locator('.qa-match[data-quick=join][data-hand=L]').isVisible());
 assert.equal(await frame.locator('.touch-sections button:last-child').innerText(),'核验本节');
 await frame.locator('#save').tap();
 await frame.locator('#toast').filter({hasText:'没有新的标记'}).waitFor();
 assert.equal(writes.length,before,'loading and saving a reference alone cannot create a contribution');
 await mark(work,9,'R');
 await saved(page,frame.locator('#save'));
 assert.equal(writes.at(-1).ownerId,reviewer.id);
 assert.deepEqual(writes.at(-1).measures.map(m=>m.measure),[9],'other published measures are excluded');
 await work.close.tap();
 await host.waitFor({state:'detached'});
 await work.open();
 await section(9).tap();
 assert.equal(await section(9).getAttribute('data-state'),'mine');
 assert(await frame.locator('.qa-match[data-quick=join][data-hand=R]').isVisible(),'personal edits win over public reference');
 await section(10).tap();
 assert.equal(await section(10).getAttribute('data-state'),'shared');
 const prompt=frame.locator('#throughPrompt[open]');
 await frame.locator('#reviewThrough').tap();
 assert.match(await prompt.locator('#throughRange').innerText(),/第 1 至 10 小节/);
 assert.match(await prompt.locator('#throughSite').innerText(),/已有他人标记/);
 await prompt.locator('[value=cancel]').tap();
 await prompt.waitFor({state:'hidden'});
 assert.equal(await frame.locator('.touch-sections button:last-child').innerText(),'核验本节');
 await frame.locator('#reviewThrough').tap();
 await prompt.locator('#confirmThrough').tap();
 await host.getByText('尚未保存',{exact:true}).waitFor();
 assert.equal(writes.length,before+1,'review does not save until requested');
 await saved(page,frame.locator('#save'));
 const reviewed=writes.at(-1).measures;
 assert.deepEqual(reviewed.map(m=>m.measure),[2,3,4,5,6,7,8,10]);
 assert(reviewed.every(m=>m.notes.length&&m.notes.every(n=>n.verified&&n.source==='human_confirmed')));
 assert.equal(await section(11).getAttribute('data-state'),'none');
 // Finish the rest through the same UI. Wait for all batches, not just the first PUT.
 await frame.locator('#sectionStrip button').last().tap();
 await frame.locator('#reviewThrough').tap();
 await prompt.locator('#confirmThrough').tap();
 await host.getByText('尚未保存',{exact:true}).waitFor();
 await frame.locator('#save').tap();
 await frame.locator('#save:not(.dirty)').waitFor();
 const snapshot=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/motion-labels/progress');
 await frame.locator('#choose').tap();
 const data=await (await snapshot).json();
 const complete=data.items.find(t=>t.chartKey==='3-2');
 assert(complete?.total>0&&complete.reviewed===complete.total,'multiple reviewers count once per note');
 const result=frame.locator('#results .entry[data-key="3-2"]');
 const filter=frame.locator('#completionFilter');
 await frame.locator('#query').fill(title);
 await result.waitFor();
 assert.equal(await result.locator('.track-completion').innerText(),'已标记完');
 await filter.selectOption('unfinished');
 await result.waitFor({state:'detached'});
 await filter.selectOption('complete');
 await result.waitFor();
 assert.equal(await frame.locator('#results .entry').count(),1);
 await page.close();
}

try{
 const account=await register(ownerId,token,1);
 const guest=await visit(false);
 await checkLayout(guest,'guest');
 for(const [hand,key] of [['L','thumb'],['R','ring']]){
  const preset=guest.frame.locator('.qa-row [data-quick='+key+'][data-hand='+hand+']');
  await preset.tap();
  assert.equal(await preset.getAttribute('aria-pressed'),'true');
  await guest.page.keyboard.press('Control+z');
 }
 await checkTouchJudgment(guest);
 await findChart(guest.frame);
 await mark(guest,9,'R');
 await guest.frame.locator('#save').tap();
 await guest.frame.locator('#toast').filter({hasText:'请先登录'}).waitFor();
 await guest.close.tap();
 const guestPrompt=guest.frame.locator('#leavePrompt[open]');
 await guestPrompt.waitFor();
 assert(await guestPrompt.locator('#saveExit').isDisabled());
 await guestPrompt.locator('[value=discard]').tap();
 await guest.host.waitFor({state:'detached'});
 assert.equal(writes.length,0);
 await guest.page.close();

 const player=await visit(account);
 const {page,host,frame,section,open,close}=player;
 await checkLayout(player,'player');
 await mark(player,9,'L');
 await close.tap();
 const prompt=frame.locator('#leavePrompt[open]');
 await prompt.locator('[value=cancel]').tap();
 await prompt.waitFor({state:'hidden'});
 assert.equal(writes.length,0);
 const first=await saved(page,frame.locator('#save'));
 assert.equal(first.revision,1);
 assert.deepEqual(first.measures,[9]);
 await frame.locator('#sectionStrip [data-m="9"][data-state="mine"]').waitFor();
 assert.equal(writes[0].ownerId,ownerId);
 assert.equal(writes[0].chartKey,'3-2');
 assert.equal(writes[0].baseRevision,0);
 assert.deepEqual(writes[0].measures.map(m=>m.measure),[9]);
 assert.deepEqual(writes[0].measures[0].notes.map(n=>n.noteId),[12,13,14,15]);
 assert(writes[0].measures[0].notes.every(n=>n.hand==='L'&&n.subPrimitive==='join'&&n.verified));
 await checkPicker(player,1,0,false);
 await mark(player,10,'R');
 await close.tap();
 const second=await saved(page,prompt.locator('#saveExit'));
 assert.equal(second.revision,2);
 assert.deepEqual(second.measures,[9,10]);
 assert.equal(writes[1].baseRevision,1);
 assert.deepEqual(writes[1].measures.map(m=>m.measure),[10]);
 await host.waitFor({state:'detached'});
 await open();
 await checkPicker(player,2,0);
 for(const [m,hand] of [[9,'L'],[10,'R']]){
  assert.equal(await section(m).getAttribute('data-state'),'mine');
  await section(m).tap();
  assert(await frame.locator('#quickActions .qa-match[data-quick=join][data-hand="'+hand+'"]').isVisible());
  assert.equal(await frame.locator('.touch-sections button:last-child').innerText(),'已核验');
 }
 await close.tap();
 await host.waitFor({state:'detached'});
 assert.equal(writes.length,2);
 // The opening slide of 3-2 occupies measure two. Edit through the
 // compact touch panel, then verify that reopening reads the stored ratio.
 await open();
 async function selectSlide(){
  await section(2).tap();
  await frame.getByText('精调',{exact:true}).tap();
  return frame.getByRole('slider',{name:'SLIDE 持条位置'});
 }
 const slider=await selectSlide();
 await frame.locator('.slide-presets button').filter({hasText:'偏右'}).tap();
 assert.equal(await slider.inputValue(),'0.75');
 await saved(page,frame.locator('#save'));
 assert.equal(writes.at(-1).measures[0].notes[0].slidePosition,.75);
 await close.tap();
 await host.waitFor({state:'detached'});
 await open();
 assert.equal(await (await selectSlide()).inputValue(),'0.75');
 await frame.locator('.slide-presets button').filter({hasText:'自动'}).tap();
 // A burst of four explicit clicks must produce four serialized saves
 // with a single motion change. No duplicate contribution is created.
 const beforeBurst=writes.length;
 const finalResponse=page.waitForResponse(async r=>new URL(r.url()).pathname==='/api/motion-labels/draft'&&
   r.request().method()==='PUT'&&r.ok()&&(await r.json()).revision===7);
 await frame.locator('#save').evaluate(button=>{for(let i=0;i<4;i++)button.click()});
 const lastSave=await (await finalResponse).json();
 const burst=writes.slice(beforeBurst);
 assert.equal(burst.length,4);
 assert.equal(new Set(burst.map(r=>r.saveId)).size,4);
 assert.deepEqual(burst.map(r=>r.baseRevision),[3,4,5,6]);
 assert.deepEqual(burst.map(r=>r.measures.length),[1,0,0,0]);
 assert.equal(burst[0].measures[0].notes[0].slidePosition??null,null);
 await frame.locator('#toast').filter({hasText:'手法无变化'}).waitFor();
 await close.tap();
 await host.waitFor({state:'detached'});
 await page.close();
 const publicView=await visit(false,true);
 await publicView.frame.locator('#sharedTotal').filter({hasText:'已发布手法'}).waitFor();
 await checkPicker(publicView,0,lastSave.measures.length);
 for(const m of [9,10])assert.equal(await publicView.section(m).getAttribute('data-state'),'shared');
 await publicView.section(9).tap();
 assert(await publicView.frame.locator('.qa-match[data-quick=join][data-hand=L]').isVisible());
 assert.equal(await publicView.frame.locator('.touch-sections button:last-child').innerText(),'核验本节');
 await publicView.page.close();
 await reviewPublished();
 const later=await visit(false,true);
 await later.section(9).tap();
 assert(await later.frame.locator('.qa-match[data-quick=join][data-hand=R]').isVisible(),
   'a new visitor receives the second contributor’s edits through the live API');
 await later.page.close();
 assert.deepEqual(errors,[]);
 console.log('PASS motion toolbox, title/alias lookup, six touch layouts, guest privacy, reference ownership, range review, completion filters and reload');
}finally{
 await browser.close();
 await server.close();
}
