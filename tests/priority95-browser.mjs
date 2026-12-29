import {showSources} from './server-view-page.mjs';
import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {createHash} from 'node:crypto';import {createRequire} from 'node:module';import app from '../worker/index.js';import {adminConsole} from '../deploy/cloudflare/admin-console.mjs';import {previewServer} from './preview-server.mjs';import {fishFixture} from './fish77-fixture.mjs';import {lxnsFixture79} from './lxns79-fixture.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright'),fish=await fishFixture(),lxns=await lxnsFixture79(),fixtureFetch=globalThis.fetch;
globalThis.fetch=async(input,init={})=>{const r=await fixtureFetch(input,init),u=new URL(typeof input==='string'?input:input.url);if(u.origin==='https://maimai.lxns.net'&&u.pathname==='/api/v0/user/chunithm/player'){const p=await r.json();p.data.name='落雪优先源超长昵称测试（非真实玩家）';p.data.rating_possession='gold';return Response.json(p);}return r;};
const server=await previewServer({app:{fetch(request,env,ctx){const p=new URL(request.url).pathname;return p.startsWith('/admin')||p.startsWith('/api/admin/')?adminConsole(request,env):app.fetch(request,env,ctx);}},overrides:{ADMIN_TOKEN:'isolated-admin95-browser',LXNS_CLIENT_ID:lxns.clientId,LXNS_CLIENT_SECRET:lxns.secret,FISH_CLIENT_ID:fish.clientId,FISH_CLIENT_SECRET:fish.secret}}),out='.work/validation/'+JSON.parse(await fs.readFile('VERSION.json','utf8')).version;server.env.PUBLIC_ORIGIN=server.url;await fs.mkdir(out,{recursive:true});
for(const sql of (await fs.readFile('drizzle/d1-applied/0001_admin_audit.sql','utf8')).split(';').filter(s=>s.trim()))await server.DB.prepare(sql).run();
const browser=await chromium.launch({channel:'chrome',headless:true}),report={status:'RUNNING',fixtureOnly:true,layouts:[],recommendations:[],errors:[]};
try{
 const ctx=await browser.newContext({viewport:{width:390,height:900},isMobile:true,hasTouch:true,timezoneId:'Asia/Shanghai'}),headers={Origin:server.url},registered=await ctx.request.post(server.url+'/api/auth/register',{headers,data:{username:'priority95_owner',password:'isolated-password95'}});assert.equal(registered.status(),201);const owner=(await registered.json()).user;
 const r1=await ctx.request.post(server.url+'/api/sources',{headers,data:{mode:'personal',token:'fixture-personal95'}});assert.equal(r1.status(),200);const a=(await r1.json()).sourceId;const r2=await ctx.request.post(server.url+'/api/sources',{headers,data:{mode:'fish',token:'fixture-fish95'}});assert.equal(r2.status(),200);const b=(await r2.json()).sourceId;
 await server.DB.prepare('INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at) VALUES(?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(),owner.id,'json','json','fixture-file95','PRIVATE-FILE95',JSON.stringify({player:{name:'离线测试（非真实玩家）'},scores:[],partial:true}),Date.now()-86400000).run();
 await server.DB.prepare('INSERT INTO samples(sample_key,user_id,source_id,version,rating_band,submitted_at) VALUES(?,?,?,?,?,?)').bind('fixture95-sample',owner.id,a,24000,17,Date.now()).run();await server.DB.prepare('INSERT INTO sample_charts(sample_key,song_id,difficulty,score,rank,lamp,in_best) VALUES(?,?,?,?,?,?,?)').bind('fixture95-sample',lxns.song.id,3,1009000,'sssp','alljustice',1).run();
 const page=await ctx.newPage();page.on('pageerror',e=>report.errors.push(e.message));await page.goto(server.url);await page.waitForFunction(()=>siteUser&&current?.sourceId&&!queryBusy);await page.evaluate(id=>loadCloud(id),a);await page.locator('#siteAccountBtn').click();assert.equal(await page.locator('#accountQuickSync95 option').count(),3);
 await page.locator('#accountDisplay').fill('尚未保存的显示名');await page.locator('#accountQuickSync95').selectOption(b);await page.waitForFunction(()=>!document.querySelector('#accountQuickSync95').disabled&&document.querySelector('#accountQuickSyncStatus95').textContent==='已保存');assert.equal(await page.locator('#accountDisplay').inputValue(),'尚未保存的显示名');assert.equal(await page.evaluate(()=>current.sourceId),a);assert.equal((await(await ctx.request.get(server.url+'/api/session')).json()).quickSyncSourceId,b);report.unsavedFormPreserved=true;
 await page.locator('#siteAccountDialog .close').click();const sync=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/sources/'+b+'/sync'&&r.request().method()==='POST');await page.locator('#homeSync').click();assert.equal((await sync).status(),200);await page.waitForFunction(()=>!syncBusy&&!queryBusy);assert.equal(await page.evaluate(()=>current.sourceId),a,'The page keeps showing what it did');report.prioritySyncExecutesSelectedSource=true;
 await showSources(page,[b]);await page.waitForFunction(id=>current?.sourceId===id&&!queryBusy,b);
 await page.locator('#editProfile').click();assert.equal(await page.locator('#quickSyncSourceSelect').inputValue(),b);await page.locator('#quickSyncSourceSelect').selectOption(a);await page.locator('#saveProfile').click();await page.waitForFunction(id=>quickSyncSourceId===id&&!document.querySelector('#profileEditor').open,a);await page.locator('#siteAccountBtn').click();assert.equal(await page.locator('#accountQuickSync95').inputValue(),a);await page.locator('#accountQuickSync95').selectOption('');await page.waitForFunction(()=>quickSyncSourceId===null&&!document.querySelector('#accountQuickSync95').disabled);assert.equal((await(await ctx.request.get(server.url+'/api/session')).json()).quickSyncSourceId,null);await page.locator('#accountQuickSync95').selectOption(a);await page.waitForFunction(id=>quickSyncSourceId===id&&!document.querySelector('#accountQuickSync95').disabled,a);await page.locator('#siteAccountDialog .close').click();await page.reload();await page.waitForFunction(id=>!!current?.sourceId&&quickSyncSourceId===id&&!queryBusy,a);assert.equal(await page.evaluate(()=>current.sourceId),b,'Priority must not replace the remembered viewing source');await showSources(page,[a]);await page.waitForFunction(id=>current?.sourceId===id&&!queryBusy,a);report.editorAccountAndReloadAgree=true;
 await page.locator('#editProfile').click();
 const characterLevel=page.locator('#profileShowCharacterLevel');
 assert.equal(await characterLevel.isChecked(),false);
 await characterLevel.check();
 await page.locator('#saveProfile').click();
 await page.locator('#profilePage .home-character-rank').getByText('RANK 47').waitFor();
 await page.reload();
 await page.waitForFunction(id=>current?.sourceId===id&&!queryBusy,a);
 await page.locator('#profilePage .home-character-rank').getByText('RANK 47').waitFor();
 await page.locator('#editProfile').click();
 assert.equal(await characterLevel.isChecked(),true);
 await characterLevel.uncheck();
 await page.locator('#saveProfile').click();
 await page.locator('#profileEditor').waitFor({state:'hidden'});
 assert.equal(await page.locator('#profilePage .home-character-rank').count(),0);
 const saved=await (await ctx.request.get(server.url+'/api/sources/'+a)).json();
 assert.equal(saved.preferences.showCharacterLevel,false);
 report.characterLevelVisibilityPersists=true;
 await page.evaluate(()=>{
  current.meta.readAt='2026-11-21T05:54:17.000Z';
  syncMessage='';
  renderHome();
 });
 assert.equal(await page.locator('.profile-read-time95').textContent(),'上次读取 2026/11/21 13:54:17');
 assert.equal(await page.locator('#profilePage').getByText('装备角色',{exact:false}).count(),0);
 for(const theme of ['xvx','mate']){
  await page.evaluate(t=>{localStorage.setItem('chuni-art-theme',t);applyVisualTheme();},theme);
  for(const width of [320,360,390,430,768,1440]){
   await page.setViewportSize({width,height:900});
   const geometry=await page.locator('.player-home').evaluate(card=>{
    const box=selector=>{
     const node=card.querySelector(selector),rect=node.getBoundingClientRect();
     return {x:rect.x,y:rect.y,w:rect.width,h:rect.height,right:rect.right,bottom:rect.bottom,truncated:node.scrollWidth>node.clientWidth};
    };
    return {cardHeight:card.getBoundingClientRect().height, row:box('.profile-read-line95'),time:box('.profile-read-time95'),hint:box('.quick-sync-priority-chip'),
     rating:box('.profile-rating-count95'),edit:box('#editProfile'),sync:box('#homeSync'),overflow:document.documentElement.scrollWidth-innerWidth};
   });
   assert.equal(geometry.overflow,0);
   assert.equal(geometry.time.truncated,false,JSON.stringify({theme,width,geometry}));
   assert.ok(geometry.time.x>=geometry.sync.x-1&&Math.abs(geometry.time.right-geometry.sync.right)<=1);
   assert.ok(geometry.time.y>=geometry.sync.bottom&&geometry.time.y-geometry.sync.bottom<=6);
   assert.ok(geometry.hint.right<=geometry.time.x+1&&geometry.hint.x>=geometry.sync.x-1);
   const centerY=box=>box.y+box.h/2;
   assert.ok(Math.abs(centerY(geometry.time)-centerY(geometry.hint))<2);
   assert.ok(Math.abs(centerY(geometry.time)-centerY(geometry.rating))<2);
   assert.ok(geometry.rating.x>=geometry.edit.x-1&&geometry.rating.right<=geometry.edit.right+1);
   report.layouts.push({theme,width,...geometry});
   await page.locator('#siteAccountBtn').click();assert.equal(await page.locator('#accountQuickSync95').inputValue(),a);assert.equal(await page.locator('#siteAccountBody').evaluate(r=>r.scrollWidth-r.clientWidth),0);if(width===390)await page.locator('#siteAccountDialog').screenshot({path:out+'/390-'+theme+'-account-priority.png'});await page.locator('#siteAccountDialog .close').click();if(width===390)await page.locator('.player-home').screenshot({path:out+'/390-'+theme+'-aligned-status.png'});
   for(const kind of ['rating','op']){
    await page.evaluate(k=>{openRecommendations(k);},kind);await page.locator('#adviceResults article').first().waitFor();
    for(const large of [false,true]){
     const style=large?await page.addStyleTag({content:'#recommendDialog .advice-top button{font-size:18px!important}'}):null;
     const buttons=await page.locator('.advice-top').evaluate(e=>[...e.querySelectorAll('button')].filter(b=>!b.hidden).map(b=>{const r=b.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(b);const t=range.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {text:b.textContent,x:r.x,y:r.y,right:r.right,bottom:r.bottom,textX:t.x,textRight:t.right,clickable:hit===b||b.contains(hit)};}));assert.equal(buttons.length,3);for(const button of buttons){assert.ok(button.textX>=button.x-1&&button.textRight<=button.right+1,JSON.stringify({theme,width,kind,large,button}));assert.ok(button.clickable);}for(let i=0;i<buttons.length;i++)for(let j=i+1;j<buttons.length;j++){const x=buttons[i],y=buttons[j];assert.ok(x.right<=y.x+1||y.right<=x.x+1||x.bottom<=y.y+1||y.bottom<=x.y+1,JSON.stringify(buttons));}report.recommendations.push({theme,width,kind,large,buttons});if(style)await style.evaluate(e=>e.remove());
    }
    if(width===390)await page.locator('#recommendDialog').screenshot({path:out+'/390-'+theme+'-'+kind+'-buttons.png'});await page.locator('#adviceSort91').evaluate(e=>{e.value='gain';e.dispatchEvent(new Event('change',{bubbles:true}));});assert.ok(await page.locator('#adviceReroll').isHidden());await page.locator('#recommendDialog .dialoghead button').click();
   }
  }
 }
 const admin=await browser.newContext({viewport:{width:390,height:900}});await admin.addCookies([{name:'chuni_admin',value:createHash('sha256').update(server.env.ADMIN_TOKEN).digest('hex'),url:server.url}]);const ap=await admin.newPage();ap.on('pageerror',e=>report.errors.push(e.message));await ap.goto(server.url+'/admin');await ap.locator('#console').waitFor();await ap.locator('nav [data-view=samples]').click();await ap.locator('[data-withdraw][data-name="priority95_owner"]').waitFor();assert.match(await ap.locator('#content').innerText(),/priority95_owner/);await ap.locator('#content [data-user]').first().click();await ap.locator('.admin-player-card').waitFor();assert.ok(!(await ap.locator('#detailContent').innerText()).includes('PRIVATE-FILE95'));await ap.locator('[data-close=detailDialog]').click();await ap.screenshot({path:out+'/390-admin-samples.png'});report.adminSampleListAndProfile=true;await admin.close();await ctx.close();assert.deepEqual(report.errors,[]);report.status='PASS';
}catch(e){report.status='FAIL';report.error=e.stack;throw e;}finally{await fs.writeFile(out+'/priority-browser.json',JSON.stringify(report,null,2)+'\n');await browser.close();await server.close();lxns.restore();fish.restore();}
console.log('PASS priority95 browser: account/editor shared priority, persistence, real selected-source sync, offline exclusion, form preservation, aligned profile rows, 48 button/font layouts and admin sample-to-profile navigation.');
