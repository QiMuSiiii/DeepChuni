// 综合 in 成长记录: the same profile as the home page after every sync, whichever source it came from.
// Scores come from stand-ins for 落雪 and 水鱼 through real binding and syncing.
import assert from 'node:assert/strict';
import {server,browser,errors,run} from './annual-report-studio.mjs';
import {upstreams} from './score-upstreams.mjs';

const up=upstreams(),DB=server.DB,url=server.url,at=(d,h,m=0)=>Date.parse(`2026-12-${d}T${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:00+08:00`);
const catalog=await (await fetch(url+'/api/catalog/query?region=cn&constantVersion=24527')).json(),known=new Set(up.charts.map(c=>c.id));
const charts=catalog.songs.filter(s=>!s.disabled&&!s.deleted&&known.has(s.id)).flatMap(s=>(s.difficulties||[]).filter(d=>d.difficulty===3&&Number(d.level_value)>=13.5).map(d=>({id:s.id,title:s.title}))).sort((a,b)=>a.id-b.id).slice(0,50);
assert.equal(charts.length,50);
const list=(from,to,score,changes)=>charts.slice(from,to).map((chart,i)=>{const [s,mark=null]=changes[from+i]||[score];return {chart,score:s,mark};});
// 落雪 holds charts 0–29 and 水鱼 20–49, so they share ten.
const lxns=changes=>list(0,30,1002000,changes),fish=changes=>list(20,50,1000000,changes);

async function combined(){
 const name='growth_both',calm=()=>DB.prepare('DELETE FROM auth_attempts').run();
 const ctx=await browser.newContext({viewport:{width:1440,height:900}}),page=await ctx.newPage();page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));
 await page.clock.install({time:at(28,20)});
 const post=async(path,data)=>{await calm();const r=await page.request.post(url+path,{headers:{Origin:url},data});assert.ok(r.ok(),path+' '+await r.text());return r.json();};
 await post('/api/auth/register',{username:name,password:'growth-combined-2026',displayName:name});
 up.set('lxns:'+name,lxns({}));up.set('fish:'+name,fish({}));
 const own=(await post('/api/sources',{mode:'personal',token:name})).sourceId,other=(await post('/api/sources',{mode:'fish',token:name})).sourceId;
 const taken=async(id,n,time)=>{
  for(let i=0;i<80;i++){const rows=(await DB.prepare('SELECT id FROM source_snapshots WHERE source_id=? ORDER BY id').bind(id).all()).results;if(rows.length===n)return DB.prepare('UPDATE source_snapshots SET recorded_at=? WHERE id=?').bind(time,rows.at(-1).id).run();await new Promise(r=>setTimeout(r,50));}
  assert.fail('The sync was not recorded');
 };
 const sync=async(id,n,time)=>{await post(`/api/sources/${id}/sync`,{});await taken(id,n,time);};
 await taken(own,1,at(20,20));await taken(other,1,at(21,20));
 // One evening both sites receive the same play (25); 落雪 also has one that 水鱼 has no chart for (0).
 const same=[1009200,'alljustice'];
 up.set('lxns:'+name,lxns({0:[1008000],25:same}));await sync(own,2,at(25,20));
 up.set('fish:'+name,fish({25:same}));await sync(other,2,at(25,20,5));
 // Then 水鱼 alone: a new best (40), and one that stays below what 落雪 holds (21).
 up.set('fish:'+name,fish({25:same,40:[1009500,'fullcombo'],21:[1001000]}));await sync(other,3,at(26,20));

 await page.goto(url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof current!=='undefined'&&current?.sourceId&&!queryBusy&&queryCatalog&&cloudSources.length===2);
 const use=(view,mode='best')=>page.evaluate(([view,mode,ids])=>choosePersonalSource(view,{order:[...ids,'manual'],enabled:[...ids,'manual'],mode}),[view,mode,[own,other]]);
 const growth=page.locator('#growth79Dialog'),report=page.locator('#attendanceDialog198'),rows=growth.locator('.gr-row');
 // Through the toolbox, as a visitor does; it stays open underneath.
 const open=async()=>{if(!await page.locator('#toolboxDialog[open]').count())await page.locator('#openToolboxBtn').click();await page.locator('#toolboxDialog [data-toolbox-id="growth"]').click();await rows.first().waitFor();};
 const view=()=>growth.locator('[data-set="view"]').inputValue();
 const songs=()=>rows.evaluateAll(l=>l.map(e=>[e.querySelector('.gr-from')?.textContent||'',e.querySelector('.gr-count').textContent]));
 const home=()=>page.evaluate(()=>{const m=profileScopedMetrics();return [fixed(m.rating.value),opFixed(m.op.op)];});
 const newest=()=>rows.first().evaluate(e=>[e.querySelector('.gr-rating b').textContent,e.querySelector('.gr-op b').textContent]);

 // Follows the choice of the home page.
 await use(other);await open();
 assert.equal(await view(),other);assert.deepEqual(await songs(),[['','2 张'],['','1 张'],['','第一次记录']],'水鱼 on its own');
 assert.equal(await growth.locator('.gr-plan').isVisible(),false);
 await page.keyboard.press('Escape');
 await use('combined');await page.waitForFunction(()=>!window.scoreSources().fetching.size);await open();
 assert.equal(await view(),'all');assert.deepEqual(await growth.locator('[data-set="view"] option').allTextContents().then(t=>[t[0],...t.slice(1).sort()]),['综合',...['落雪','水鱼'].sort()]);
 assert.equal(await growth.locator('.gr-plan span').textContent(),'落雪、水鱼 · 最优');
 // The second report of the same play, and a score below the held one, are no change of the profile.
 assert.deepEqual(await songs(),[['水鱼','1 张'],['落雪','2 张'],['落雪','第一次记录']]);
 assert.deepEqual(await newest(),await home(),'the newest record is the home page');

 // Every record against a full recalculation with the functions of the home page.
 const replay=()=>page.evaluate(async()=>{
  const C=window.DeepChuniGrowthCombined,plan=C.plan(),points=(await api('/api/sources/'+current.sourceId+'/growth?kind=snapshots&limit=200&digest=1&changes=1')).points,list=await C.build(points,plan,()=>true),held=window.scoreSources().held;
  const state=new Map(plan.ids.map(id=>[id,new Map((id===current.sourceId?current.scores:held.get(id).data.scores).map(r=>[r.id+':'+r.level_index,r]))]));
  const now=()=>{const s=ratingScope(libraryRegion,constantVersion),r=rowsForCharts(chartsForCatalog(queryCatalog),effectiveScores(current.scores,current,id=>[...state.get(String(id)).values()]),preferences(),queryCatalog.meta.version,queryCatalog);return [profileRating(r,s.version,s.newVersions).value.toFixed(4),calculateOP(r,true).op.toFixed(4)];};
  const want=[],got=list.map(p=>[p.id,p.rating.toFixed(4),p.op.toFixed(4)]);
  for(const p of points.filter(p=>state.has(p.line))){
   if(list.some(q=>q.id===p.id))want.push([p.id,...now()]);
   for(const [id,level,before,,mark,,kind] of p.changes){const m=state.get(p.line),k=id+':'+level;kind==='added'?m.delete(k):m.set(k,{...m.get(k),id,level_index:level,score:before,full_combo:mark});}
  }
  return {want,got};
 });
 let r=await replay();assert.equal(r.got.length,3);assert.deepEqual(r.got,r.want);

 // A report over both sources counts every chart once and names what it shows.
 await growth.locator('.gr-pick').nth(1).click();await growth.locator('#growthLatestReport222').click();
 await report.locator('.insight198-preview-img').waitFor();
 assert.match(await report.locator('h2').innerText(),/12月25日 – 26日 · 2 次同步 · 综合/);
 assert.deepEqual((await report.locator('.att198-item').evaluateAll(l=>l.map(e=>Number(e.dataset.attOpen.split(':')[0])))).sort((a,b)=>a-b),[0,25,40].map(i=>charts[i].id));
 assert.match(await report.locator('.gr-strip').innerText(),/新点灯\s*2/);
 await page.keyboard.press('Escape');

 // The chart and the calendar follow the same choice.
 await growth.locator('[data-value="trend"]').click();await growth.locator('.gr-plot svg').waitFor();
 assert.equal(await growth.locator('[data-series][aria-pressed="true"]').textContent(),'综合');
 await growth.locator('[data-value="heat"]').click();await growth.locator('[data-value="updates"]').click();
 assert.match(await growth.locator('.gr-heat .gr-strip').innerText(),/成绩更新\s*3/);

 // 综合设置 opens on top; the records are worked out again by the new rule.
 await growth.locator('.gr-plan button').click();await page.locator('#sourcePlanDialog [data-plan-mode="primary_fill"]').click();await page.locator('#sourcePlanDialog [data-plan-save]').click();
 await page.waitForFunction(()=>document.querySelector('#growth79Dialog .gr-plan span').textContent==='落雪、水鱼 · 补全'&&document.querySelector('#growth79Dialog .gr-heat .gr-strip'));
 await growth.locator('[data-value="records"]').click();await rows.first().waitFor();
 assert.deepEqual(await newest(),await home(),'and still agrees with the home page');
 r=await replay();assert.deepEqual(r.got,r.want);
 // Choosing 综合 while its curve is still being worked out for the chart leaves the dialog usable.
 await growth.locator('[data-set="view"]').selectOption(own);await growth.locator('[data-value="trend"]').click();await growth.locator('[data-series="all"]').waitFor();
 await page.evaluate(()=>{document.querySelector('#growth79Dialog [data-series="all"]').click();const s=document.querySelector('#growth79Dialog [data-set="view"]');s.value='all';s.dispatchEvent(new Event('change',{bubbles:true}));});
 await growth.locator('.gr-plan').waitFor();await growth.locator('[data-value="records"]').click();await page.waitForFunction(()=>document.querySelectorAll('#growth79Dialog .gr-row').length===3);
 await growth.locator('[data-set="view"]').selectOption(own);
 await page.waitForFunction(()=>document.querySelectorAll('#growth79Dialog .gr-row').length===2);
 assert.deepEqual(await songs(),[['','2 张'],['','第一次记录']],'落雪 on its own');
 await ctx.close();
}
await run('growth-combined-browser: 综合 follows the home page, counts a play once, agrees with a full recalculation',[combined]);
