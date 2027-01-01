// The home page by server: switching, the note for who kept to one channel, a file that joins a server, and syncing.
import assert from 'node:assert/strict';
import {server,browser,errors,run} from './annual-report-studio.mjs';
import {upstreams} from './score-upstreams.mjs';

const up=upstreams(),DB=server.DB,url=server.url;
const catalog=await (await fetch(url+'/api/catalog/query?region=cn&constantVersion=24527')).json(),known=new Set(up.charts.map(c=>c.id));
const charts=catalog.songs.filter(s=>!s.disabled&&!s.deleted&&known.has(s.id)).flatMap(s=>(s.difficulties||[]).filter(d=>d.difficulty===3&&Number(d.level_value)>=13).map(()=>({id:s.id,title:s.title}))).sort((a,b)=>a.id-b.id).slice(0,30);
assert.equal(charts.length,30);
const list=(from,to,score)=>charts.slice(from,to).map(chart=>({chart,score}));
const file=(from,to,score)=>charts.slice(from,to).map(c=>({id:c.id,level_index:3,score}));

async function player(name,viewport){
 const ctx=await browser.newContext({viewport}),page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));
 const send=async(method,path,data)=>{await DB.prepare('DELETE FROM auth_attempts').run();const r=await page.request.fetch(url+path,{method,headers:{Origin:url},data});assert.ok(r.ok(),path+' '+await r.text());return r.json();};
 const post=(path,data)=>send('POST',path,data);
 const {user}=await post('/api/auth/register',{username:name,password:'server-view-2026',displayName:name});
 up.set('lxns:'+name,list(0,20,1005000));up.set('fish:'+name,list(10,30,1007000));
 const lxns=(await post('/api/sources',{mode:'personal',token:name})).sourceId,fish=(await post('/api/sources',{mode:'fish',token:name})).sourceId;
 const open=async()=>{await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>siteUser&&current?.sourceId&&!queryBusy&&queryCatalog);};
 const tabs=()=>page.locator('#homeSourceBar226 [data-server-tab]').evaluateAll(l=>l.map(b=>b.textContent.replace(/[✓\s]/g,'')+(b.getAttribute('aria-pressed')==='true'?'*':'')));
 const shown=n=>page.waitForFunction(n=>rows.filter(r=>r.played).length===n&&!queryBusy,n);
 const figures=()=>page.evaluate(()=>{const m=profileScopedMetrics();return [fixed(m.rating.value),opFixed(m.op.op)];});
 const tidy=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=1,'No sideways scrolling');
 return {ctx,page,send,post,user,lxns,fish,open,tabs,shown,figures,tidy};
}

async function fresh(){
 const p=await player('server_new',{width:320,height:568}),{page}=p;
 await p.open();await p.shown(30);
 // One server: its name stands there, with nothing to choose.
 assert.deepEqual(await p.tabs(),[]);assert.equal(await page.locator('.hsb-label226').textContent(),'国服');
 assert.equal(await page.locator('.server-ask').count(),0,'A new player has nothing to decide');
 const file1=(await p.post('/api/import/file',{format:'json',name:'RinFile',scores:file(0,5,1009000)})).sourceId;
 await p.open();assert.deepEqual(await p.tabs(),['国服*','文件','综合']);await p.shown(30);const before=await p.figures();await p.tidy();
 // The file by itself, then as RinNET. 国服 stays what it was.
 await page.locator(`[data-server-tab="source:${file1}"]`).click();await p.shown(5);
 await page.locator('#homeQuickManageBtn226').click();await page.locator('.ac-source > .ac-acts > [data-assign-server]').click();
 const dialog=page.locator('#serverAssignDialog');await dialog.locator('[data-target]').selectOption('rinnet');
 await page.waitForFunction(()=>!document.querySelector('#serverAssignDialog [data-confirm]').disabled);await p.tidy();
 await dialog.locator('[data-confirm]').click();await dialog.waitFor({state:'hidden'});
 assert.ok(await page.locator('#siteAccountDialog').isVisible(),'The dialog underneath stays');await page.keyboard.press('Escape');
 assert.deepEqual(await p.tabs(),['国服','RinNET*','综合']);await p.shown(5);
 await page.locator('[data-server-tab="cn"]').click();await p.shown(30);assert.deepEqual(await p.figures(),before);
 await page.locator('[data-server-tab="all"]').click();await p.shown(30);assert.notDeepEqual(await p.figures(),before,'综合 has the better scores of the file');
 // 管理数据源 marks what the view shown is put together from.
 await page.locator('#homeQuickManageBtn226').click();await page.locator('.ac-source').first().waitFor();
 const [marked,left,parts]=await page.evaluate(()=>[[...document.querySelectorAll('.ac-source[data-counted]')].map(c=>c.dataset.sourceId).sort(),[...document.querySelectorAll('.ac-source')].filter(c=>c.textContent.includes('没有计入')).map(c=>c.dataset.sourceId).sort(),cloudSources.map(s=>[s.id,personalChoice().sourceIds.includes(s.id)])]);
 assert.deepEqual(marked,parts.filter(v=>v[1]).map(v=>v[0]).sort());assert.deepEqual(left,parts.filter(v=>!v[1]).map(v=>v[0]).sort());await page.keyboard.press('Escape');
 await p.open();assert.deepEqual(await p.tabs(),['国服','RinNET','综合*'],'The choice is kept');
 // Moved to 国服 instead, its better scores count there. The figures shown before saving are the ones after.
 await page.locator('#homeQuickManageBtn226').click();await page.locator(`.ac-source[data-source-id="${file1}"] .ac-more summary`).click();await page.locator('.ac-more[open] [data-assign-server]').click();
 await dialog.locator('[data-target]').selectOption('cn');await page.waitForFunction(()=>!document.querySelector('#serverAssignDialog [data-confirm]').disabled);
 const promised=(await dialog.locator('[data-figures] dd').allTextContents()).map(t=>t.split(' → ')[1]);
 assert.match(await dialog.locator('[data-status]').textContent(),/^5 张谱面/);
 await dialog.locator('[data-confirm]').click();await dialog.waitFor({state:'hidden'});await p.shown(30);
 assert.deepEqual(await p.figures(),promised);assert.deepEqual(await p.tabs(),[]);
 await p.ctx.close();
}
async function earlier(){
 const p=await player('server_old',{width:1024,height:768}),{page}=p;
 // As it was saved before servers came in: 水鱼 only.
 await DB.prepare('UPDATE users SET preferences_json=? WHERE id=?').bind(JSON.stringify({viewSource:p.fish,mergeStrategy:'single',personalSource:{mode:'single',sourceId:p.fish,manualOnly:false,sourceIds:[]}}),p.user.id).run();
 await p.open();await p.shown(20);
 assert.equal(await page.locator('.hsb-only').textContent(),'仅水鱼');assert.equal(await page.locator('.server-ask').count(),1);
 const alone=await p.figures();
 await page.locator('.server-ask [data-keep]').click();await page.locator('.server-ask').waitFor({state:'detached'});assert.deepEqual(await p.figures(),alone);
 await p.open();await p.shown(20);assert.equal(await page.locator('.server-ask').count(),0,'Asked once');
 // 合并设置 stands with the server it is for, and sets that one only.
 await page.locator('#homeQuickManageBtn226').click();await page.locator('[data-server-plan="cn"]').click();const plan=page.locator('#sourcePlanDialog');
 assert.equal(await plan.locator('h2').textContent(),'国服的合并设置');assert.equal(await plan.locator('[role="group"].score-scope-switch164').count(),1,'One row to choose from');
 await plan.locator('.source-plan-row').filter({hasText:'落雪'}).locator('input').check();await plan.locator('[data-plan-save]').click();await plan.waitFor({state:'hidden'});await p.shown(30);
 assert.equal(await page.locator('.ac-server > header small').first().textContent(),'最优 · 水鱼、落雪');await page.keyboard.press('Escape');
 assert.equal(await page.locator('.hsb-only').count(),0);
 // 同步成绩 brings every channel of the server up to date; one that fails does not stop the other.
 const synced=[];page.on('request',r=>{const m=new URL(r.url()).pathname.match(/^\/api\/sources\/([^/]+)\/sync$/);if(m&&r.method()==='POST')synced.push(m[1]);});
 await page.route('**/api/sources/'+p.fish+'/sync',r=>r.fulfill({status:502,json:{error:'水鱼暂时无法访问'}}));up.set('lxns:server_old',list(0,20,1009500));
 const before=await p.figures();await page.locator('#homeSync').click();await page.waitForFunction(()=>!syncBusy&&/水鱼/.test(syncMessage));
 assert.deepEqual([...new Set(synced)].sort(),[p.lxns,p.fish].sort());await page.waitForFunction(()=>rows.some(r=>r.score===1009500));assert.notDeepEqual(await p.figures(),before);
 assert.equal(await page.locator('#bindDialog').isVisible(),false);
 // A direct binding needs a WeChat link even when another source supplies the displayed scores.
 await DB.prepare(`INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,synced_at,bound_at,source_tag,sample_eligible,summary_meta)
  SELECT 'mixed-direct',user_id,'direct','direct-cloud226','999999999999','',payload,'{}',synced_at-1,bound_at+1,source_tag,0,summary_meta FROM sources WHERE id=?`).bind(p.lxns).run();
 await p.open();synced.length=0;
 await page.locator('#homeSync').click();
 await page.locator('#bindDialog[open] #directGenCloudBtn226').waitFor({state:'visible'});
 await page.waitForFunction(()=>!syncBusy);
 assert.deepEqual([...new Set(synced)].sort(),[p.lxns,p.fish].sort());
 assert.ok(await page.locator('#directGenCloudBtn226').isVisible(),'the link generator stays open after sync');
 await p.tidy();await p.ctx.close();
}
await run('server-view-browser: one profile per server, older choices kept until changed, and every channel synced',[fresh,earlier]);
