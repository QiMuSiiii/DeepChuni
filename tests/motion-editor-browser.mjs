// Exercise the actual toolbox, iframe and worker, using only an in-memory account.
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
async function visit(player){
 const page=await browser.newPage({viewport:{width:375,height:812},hasTouch:true,serviceWorkers:'block'});
 page.setDefaultTimeout(10000);
 if(player)await page.context().addCookies([{url:server.url,name:'chuni_session',value:token}]);
 await page.route('**/*',route=>new URL(route.request().url()).origin===server.url?route.continue():route.abort());
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',res=>{
  const path=new URL(res.url()).pathname;
  if(path==='/api/motion-labels/draft'&&res.request().method()==='PUT')writes.push(res.request().postDataJSON());
  if(path.startsWith('/motion/')&&!res.ok())errors.push(path+' '+res.status());
 });
 await page.goto(server.url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof current!=='undefined'&&current&&!queryBusy&&!document.body.classList.contains('app-loading'));
 assert.equal(await page.evaluate(()=>siteUser?.id??null),player?ownerId:null);
 await page.locator('#openToolboxBtn').tap();
 const tool=page.locator('#toolboxDialog[open] [data-toolbox-id="motion-labels"]');
 const host=page.locator('#motionWorkbenchDialog[open]');
 const frame=page.frameLocator('#motionWorkbench');
 const close=host.locator('.close');
 const section=m=>frame.locator('#sectionStrip button[data-m="'+m+'"]');
 async function open(){
  await tool.tap();
  await frame.locator('#song').filter({hasText:title}).waitFor();
  await section(2).waitFor();
  assert.equal(await frame.locator('#sharedProgress').isVisible(),true);
  assert.match(await frame.locator('#sharedPrivacy').innerText(),/管理员/);
  assert.equal(await host.locator('[role=status]').innerText(),player?'':'登录后可保存');
 }
 await open();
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
  for(const selector of ['#choose','#save','#lxnsOverlay','#quickActions [data-quick=join][data-hand=L]',
   '#quickActions [data-quick=thumb][data-hand=L]','#quickActions [data-quick=ring][data-hand=R]',
   '#quickActions [data-quick=rub][data-hand=R]',
   ...(width<1200?['.touch-sections button:last-child']:[])]){
   const box=await frame.locator(selector).boundingBox();
   assert(box&&box.width>0&&box.height>0&&box.x>=-1&&box.y>=-1&&box.x+box.width<=width+1&&box.y+box.height<=height+1,
    label+' clipped '+selector+' '+JSON.stringify(box));
  }
  const controls=await frame.locator('.qa-row .qa-preset').evaluateAll(list=>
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

async function checkPicker({page,frame},mine,others,layouts=true){
 const route='/api/motion-labels/catalog';
 const pending=page.waitForResponse(r=>new URL(r.url()).pathname===route);
 await frame.locator('#choose').tap();
 const response=await pending;
 assert.equal(response.status(),200);
 const refs=new URL(response.url()).searchParams.get('charts').split(',');
 assert(refs.length>1&&refs.length<=80,'one bounded batch for visible rows');
 assert(refs.every(t=>/^\d+-[234]\.[0-9a-f]{64}$/.test(t)));
 const button=frame.locator('#results .entry[data-key="3-2"]');
 await button.locator('.coverage-others').filter({hasText:'他人已标记 '+others+' 节'}).waitFor();
 if(mine)assert.equal(await button.locator('.coverage-mine').innerText(),'我已标记 '+mine+' 节');
 else assert.equal(await button.locator('.coverage-mine').count(),0,'guest has no owner badge');
 if(layouts)for(const [width,height] of viewports){
  await page.setViewportSize({width,height});
  await frame.locator(width<1200?'body.touch-editor':'body:not(.touch-editor)').waitFor();
  const fit=await button.evaluate(b=>[b,b.closest('#results'),...b.querySelectorAll('.track-coverage,.track-coverage span')]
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

try{
 await server.DB.prepare("INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at) VALUES (?,?,?,'','',?)")
  .bind(ownerId,'motion_tester','测试玩家',Date.now()).run();
 await server.DB.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)')
  .bind(createHash('sha256').update(token).digest('hex'),ownerId,Date.now()+300000).run();
 // A signed-in player needs a current score source to see the home toolbox.
 const profile={name:'MOTION_TEST',friend_code:'1000000000001',rating:13.5};
 await server.DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,summary_meta,synced_at) VALUES(?,?,'direct','direct-cloud226',?,'{}',?,'{}',?,?)")
  .bind('motion-source',ownerId,profile.friend_code,JSON.stringify({player:profile,scores:[{id:3,level_index:2,score:1000000}],partial:false,meta:{provider:'DeepChuni 直连'}}),
   JSON.stringify({player:profile,cnRating:13.5}),Date.now()).run();
 await server.DB.prepare('UPDATE users SET active_source_id=? WHERE id=?').bind('motion-source',ownerId).run();
 const guest=await visit(false);
 await checkLayout(guest,'guest');
 for(const [hand,key] of [['L','thumb'],['R','ring']]){
  const preset=guest.frame.locator('.qa-row [data-quick='+key+'][data-hand='+hand+']');
  await preset.tap();
  assert.equal(await preset.getAttribute('aria-pressed'),'true');
  await guest.page.keyboard.press('Control+z');
 }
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

 const player=await visit(true);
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
 const lastSave=await saved(page,frame.locator('#save'));
 assert.equal(writes.at(-1).measures[0].notes[0].slidePosition??null,null);
 await close.tap();
 await host.waitFor({state:'detached'});
 await page.close();
 const publicView=await visit(false);
 await checkPicker(publicView,0,lastSave.measures.length);
 for(const m of [9,10])assert.equal(await publicView.section(m).getAttribute('data-state'),'shared');
 await publicView.section(9).tap();
 assert.equal(await publicView.frame.locator('.touch-sections button:last-child').innerText(),'核验本节');
 assert.deepEqual(errors,[]);
 console.log('PASS motion toolbox iframe, title/alias lookup, six touch layouts, guest privacy, save/exit and reload');
}finally{
 await browser.close();
 await server.close();
}
