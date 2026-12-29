// 成长记录 before the first sync, out of an imported file: dated by day, never on the day of the import, and the newest
// record is still the home page.
import assert from 'node:assert/strict';
import {server,browser,errors,run} from './annual-report-studio.mjs';
import {upstreams} from './score-upstreams.mjs';

const up=upstreams(),DB=server.DB,url=server.url,at=(month,d,h=20)=>Date.parse(`2026-${String(month).padStart(2,'0')}-${String(d).padStart(2,'0')}T${h}:00:00+08:00`);
const catalog=await (await fetch(url+'/api/catalog/query?region=cn&constantVersion=24527')).json(),known=new Set(up.charts.map(c=>c.id));
const charts=catalog.songs.filter(s=>!s.disabled&&!s.deleted&&known.has(s.id)&&s.difficulties?.some(d=>d.difficulty===3&&Number(d.level_value)>=13.5)).map(s=>({id:s.id,title:s.title})).slice(0,4);
assert.equal(charts.length,4);
const cols=(rows,more=[])=>({t:rows.map(r=>r[0]),id:rows.map(r=>charts[r[1]].id),lv:rows.map(()=>3),sc:rows.map(r=>r[2]),fc:rows.map(()=>0),ch:rows.map(()=>0),...Object.fromEntries(more.map(k=>[k,rows.map(()=>1)]))});

async function history(){
 const name='growth_file',ctx=await browser.newContext({viewport:{width:1440,height:900}}),page=await ctx.newPage();
 page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));
 await page.clock.install({time:at(12,28)});
 const post=async(path,data)=>{await DB.prepare('DELETE FROM auth_attempts').run();const r=await page.request.post(url+path,{headers:{Origin:url},data});assert.ok(r.ok(),path+' '+await r.text());return r.json();};
 await post('/api/auth/register',{username:name,password:'growth-history-2026',displayName:name});
 // Chart 1 rose on a day the file does not tell, and nothing at all is known about chart 3.
 up.set(name,[[0,1005000],[1,1000000],[2,1001000],[3,998000]].map(([i,score])=>({chart:charts[i],score})));
 const {sourceId}=await post('/api/sources',{mode:'personal',token:name});
 for(let i=0;i<80&&!(await DB.prepare('SELECT 1 FROM source_snapshots WHERE source_id=?').bind(sourceId).first());i++)await new Promise(r=>setTimeout(r,100));
 await DB.prepare('UPDATE source_snapshots SET recorded_at=? WHERE source_id=?').bind(at(12,20),sourceId).run();
 const saved=await post('/api/import/history',{mode:'history',fileName:'plays.csv',shift:0,history:{format:'lxns',server:'cn',zone:'fixed',lastPlay:at(6,1),
  plays:cols([[at(6,1),2,1001000]],['cl','tr','nr']),marks:cols([[at(1,5),0,1000000],[at(1,5),1,990000],[at(3,1),0,1005000]]),counts:{},names:Object.fromEntries(charts.map(c=>[c.id,c.title]))}});
 assert.deepEqual([saved.plays,saved.marks],[1,3]);

 await page.goto(url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof current!=='undefined'&&current?.sourceId&&!queryBusy&&queryCatalog);
 const growth=page.locator('#growth79Dialog'),rows=growth.locator('.gr-row');
 await page.locator('#openToolboxBtn').click();await page.locator('#toolboxDialog [data-toolbox-id="growth"]').click();await rows.first().waitFor();
 assert.deepEqual(await rows.locator('.gr-count').allTextContents(),['第一次同步','1 张','1 张','第一次记录']);
 assert.deepEqual(await growth.locator('.gr-row').evaluateAll(l=>l.slice(1).map(e=>e.querySelector('.gr-time').textContent.trim())),['当天','当天','当天']);
 assert.match(await growth.locator('.gr-plan').innerText(),/^按.+定数计算$/);
 const [shown,home]=[await rows.first().evaluate(e=>[e.querySelector('.gr-rating b').textContent,e.querySelector('.gr-op b').textContent]),
  await page.evaluate(()=>{const m=profileScopedMetrics();return [fixed(m.rating.value),opFixed(m.op.op)];})];
 assert.deepEqual(shown,home,'the newest record is the home page');
 // Taking the import back leaves the syncs alone.
 const removed=await page.request.delete(url+'/api/import/history/'+saved.importId,{headers:{Origin:url}});assert.ok(removed.ok());
 await page.keyboard.press('Escape');
 if(!await page.locator('#toolboxDialog[open]').count())await page.locator('#openToolboxBtn').click();
 await page.locator('#toolboxDialog [data-toolbox-id="growth"]').click();await rows.first().waitFor();
 assert.deepEqual(await rows.locator('.gr-count').allTextContents(),['第一次记录']);
 await ctx.close();
}
await run('growth-history-browser: an imported file dates the scores from before the first sync',[history]);
