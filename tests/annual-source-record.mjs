// One source's year, as the annual report reads it: real syncs through the Worker, with stand-ins for 落雪 and 水鱼.
import assert from 'node:assert/strict';
import worker from '../worker/index.js';
import {localDB} from '../scripts/local-db.mjs';
import {upstreams} from './score-upstreams.mjs';

const DB=localDB(),base='https://deepchuni.xyz',env={DB,DATA_KEY:'67'.repeat(32),LXNS_CATALOG_VERSION:'24000'},pending=[];
const ctx={waitUntil:p=>pending.push(p),passThroughOnException(){}},settled=async()=>{while(pending.length)await pending.shift();};
const up=upstreams(),year=new Date(Date.now()+288e5).getUTCFullYear();
const call=async(path,{method='GET',data,cookie=''}={})=>{
 // Rate limits are not what is tested here.
 await DB.prepare('DELETE FROM auth_attempts').run();
 const r=await worker.fetch(new Request(base+path,{method,headers:{Cookie:cookie,...(method==='GET'?{}:{Origin:base,'Content-Type':'application/json'})},...(data?{body:JSON.stringify(data)}:{})}),env,ctx);
 const body=r.status===204?null:await r.json();assert.ok(r.ok,path+' '+JSON.stringify(body));return {body,cookie:r.headers.get('Set-Cookie')?.split(';')[0]};
};
const player=async(name,modes)=>{
 const {cookie}=await call('/api/auth/register',{method:'POST',data:{username:name,password:'annual-source-2026',displayName:name}}),ids={};
 for(const mode of modes)ids[mode]=(await call('/api/sources',{method:'POST',cookie,data:{mode,token:name}})).body.sourceId;
 await settled();return {cookie,ids,id:(await call('/api/session',{cookie})).body.user.id};
};
const sync=(p,mode)=>call('/api/sources/'+p.ids[mode]+'/sync',{method:'POST',cookie:p.cookie,data:{}});
const annual=async(p,mode)=>(await call(`/api/sources/${p.ids[mode]}/growth?kind=annual&year=${year}`,{cookie:p.cookie})).body;
const snapshots=async id=>(await DB.prepare('SELECT id,recorded_at FROM source_snapshots WHERE source_id=? ORDER BY id').bind(id).all()).results;
const charts=up.charts.slice(0,3),row=(chart,score,mark=null)=>({chart,score,mark});

try{
 // 落雪 requests are queued, so the long run uses 水鱼.
 // 40 syncs: only 30 snapshots stay, the record still starts at the first one and holds every change with its time.
 up.set('many',[row(charts[0],1000000),row(charts[1],1000000,'fullcombo')]);
 const many=await player('many',['fish']),first=(await snapshots(many.ids.fish))[0].recorded_at;
 for(let i=1;i<=39;i++){
  up.set('many',[row(charts[0],1000000+i*100),row(charts[1],i%2?1002000:1000000,'fullcombo'),...(i>5?[row(charts[2],990000)]:[])]);
  await sync(many,'fish');await settled();
 }
 const {record,older}=await annual(many,'fish'),kept=await snapshots(many.ids.fish);
 assert.equal(kept.length,30);assert.equal(record.syncs,40);assert.equal(record.since,first);assert.equal(record.until,kept.at(-1).recorded_at);assert.equal(older,null);
 const of=(rec,chart)=>rec.scores.find(c=>c[0]===chart.id),[rising,turning,added]=charts.map(chart=>of(record,chart));
 assert.deepEqual([rising.slice(0,4),turning.slice(0,4),added.slice(0,4)],[[charts[0].id,3,1000000,null],[charts[1].id,3,1000000,'fullcombo'],[charts[2].id,3,null,null]]);
 assert.deepEqual(rising[4].map(v=>v[1]),Array.from({length:39},(_,i)=>1000100+i*100));assert.deepEqual(turning[4].map(v=>v.slice(1)),Array.from({length:39},(_,i)=>[i%2?1000000:1002000,'fullcombo']));
 assert.equal(added[4].length,1);assert.deepEqual(rising[4].slice(-29).map(v=>v[0]),kept.slice(-29).map(v=>v.recorded_at));assert.ok(rising[4].every((v,i,all)=>v[0]>(all[i-1]?.[0]??first)));
 assert.deepEqual(Object.keys(record.rating).length,1);assert.ok(Object.values(record.rating)[0]>0);

 // A snapshot is only removed together with a record that holds it: when that cannot be written, nothing is lost.
 const batch=DB.batch;DB.batch=ops=>batch(ops.filter(op=>!(op._sql.startsWith('INSERT INTO qq_bot_contexts149')&&String(op._args[0]).startsWith('annual_source:'))));
 up.set('many',[row(charts[0],1009000)]);await sync(many,'fish');await settled();DB.batch=batch;
 assert.equal((await snapshots(many.ids.fish)).length,31);
 up.set('many',[row(charts[0],1009100)]);await sync(many,'fish');await settled();
 assert.equal((await snapshots(many.ids.fish)).length,30);const after=(await annual(many,'fish')).record;
 assert.equal(after.syncs,42);assert.deepEqual(of(after,charts[0])[4].slice(-2).map(v=>v[1]),[1009000,1009100]);

 // The same plays through two sources: each source tells its own year, whichever was synced last.
 up.set('both',[row(charts[0],1000000)]);const both=await player('both',['personal','fish']);
 up.set('both',[row(charts[0],1005000)]);
 // Everything a sync writes to the account's record lands there, also when the page reports at the same moment.
 const beacon=()=>call('/api/annual/beacon',{method:'POST',cookie:both.cookie,data:{pv:1}});
 await Promise.all([sync(both,'personal'),beacon(),sync(both,'fish'),beacon(),beacon()]);await settled();
 const doc=JSON.parse((await DB.prepare('SELECT spec FROM qq_bot_contexts149 WHERE qq_id=?').bind(`annual231:${year}:${both.id}`).first()).spec);
 assert.deepEqual([doc.act.pv,doc.mile.syncs.lxns,doc.mile.syncs.fish,doc.mile.syncStats.totalSnapshots,doc.mile.bigPush.length],[3,1,1,4,2]);
 for(const mode of ['personal','fish']){const {scores,until}=(await annual(both,mode)).record;assert.deepEqual(scores,[[charts[0].id,3,1000000,null,[[until,1005000,null]]]]);}
 assert.equal((await annual(both,'personal')).older,null,'Two sources: the account record belongs to neither');

 // Where the snapshots of an only source were removed before they were kept, the account's own record reaches back further.
 const day=864e5,start=Date.now()-3*day;up.set('only',[row(charts[0],1000000)]);const only=await player('only',['fish']);
 await DB.prepare('UPDATE sources SET bound_at=? WHERE id=?').bind(start-day,only.ids.fish).run();
 const older231={v:1,year,mile:{rtStart:[1500,start/1000],rtM:{'01':1510},syncs:{fish:9},bigPush:[[charts[1].id,3,980000,1001000,60,start/1000]],syncStats:{totalSnapshots:9,totalOpGain100:12345}}};
 const put=v=>DB.prepare('INSERT INTO qq_bot_contexts149(qq_id,spec,page,total_pages,expires_at) VALUES(?,?,1,1,?) ON CONFLICT(qq_id) DO UPDATE SET spec=excluded.spec').bind(`annual231:${year}:${only.id}`,JSON.stringify(v),Date.now()+day).run();
 await put(older231);
 assert.deepEqual((await annual(only,'fish')).older,{since:start,opGain:123.45,rating:{1:15.1},gains:[[charts[1].id,3,980000,1001000]]});
 await put({...older231,mile:{...older231.mile,syncs:{fish:5,lxns:4}}});assert.equal((await annual(only,'fish')).older,null,'Another source took part');
 await put({...older231,mile:{...older231.mile,rtStart:[1500,(start-2*day)/1000]}});assert.equal((await annual(only,'fish')).older,null,'It started before this source was bound');

 // Records go with the play history of their source when that is deleted too, and with the account.
 const left=async p=>(await DB.prepare("SELECT qq_id FROM qq_bot_contexts149 WHERE qq_id LIKE 'annual%' AND (qq_id LIKE ? OR qq_id LIKE ?)").bind('%'+p.ids.fish,'%'+p.id).all()).results.map(r=>r.qq_id.split(':')[0]).sort();
 assert.deepEqual(await left(many),['annual231','annual_source']);
 await call('/api/sources/'+many.ids.fish+'?history=delete',{method:'DELETE',cookie:many.cookie});assert.deepEqual(await left(many),['annual231']);
 await call('/api/account',{method:'DELETE',cookie:only.cookie,data:{password:'annual-source-2026',confirmUsername:'only'}});assert.deepEqual(await left(only),[]);
 console.log('PASS annual-source-record: 40 syncs, trimming, simultaneous writers, older account record, clean-up');
}finally{up.restore();DB.close();}
