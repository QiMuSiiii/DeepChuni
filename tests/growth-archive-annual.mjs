// Growth snapshots outlive their source, and mini-games are counted in the annual ledger.
import assert from 'node:assert/strict';
import {localDB} from '../scripts/local-db.mjs';
import worker from '../worker/index.js';

const DB=localDB(),env={DB,DATA_KEY:'ab'.repeat(32),LXNS_CATALOG_VERSION:'24000'},origin='https://growth.test';
let cookie='';
const pending=[];
const call=async(path,method='GET',body)=>{
 const r=await worker.fetch(new Request(origin+path,{method,headers:{Origin:origin,'Content-Type':'application/json',Cookie:cookie},...(body?{body:JSON.stringify(body)}:{})}),env,{waitUntil(p){pending.push(p);}});
 cookie=r.headers.get('set-cookie')?.split(';')[0]||cookie;
 const text=await r.text(),data=text?JSON.parse(text):null;
 await Promise.allSettled(pending.splice(0));
 assert.ok(r.ok,path+' '+r.status+' '+text);
 return data;
};
try{
 await call('/api/auth/register','POST',{username:'growth_owner',password:'growth fixture password'});
 const importScore=async (score,name='GrowthTest')=>(await call('/api/import/file','POST',{format:'json',name,player:{name,rating:16.5,level:50},scores:[{id:201,level_index:3,score,full_combo:'alljustice'}]})).sourceId;
 const first=await importScore(1008000);
 await call('/api/sources/'+encodeURIComponent(first),'DELETE');
 const second=await importScore(1009500);
 const {points}=await call('/api/sources/'+encodeURIComponent(second)+'/growth?kind=snapshots');
 assert.ok(points.length>=2,'both sources have snapshots: '+points.length);
 assert.ok(points.some(p=>p.archived),'the deleted source keeps its snapshot');

 const report=async id=>call('/api/sources/'+encodeURIComponent(second)+'/growth?kind=report&snapshot='+id);
 assert.ok((await report(points[0].id)).previous,'an earlier snapshot of the same source type is compared with');
 await DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at) SELECT 'growth-fish',user_id,'fish','fish','growth-fish','x',payload,synced_at FROM sources WHERE id=?").bind(second).run();
 const other=await DB.prepare("INSERT INTO source_snapshots(source_id,recorded_at,fingerprint,summary,changes,records) SELECT 'growth-fish',recorded_at+1000,'other',json_set(summary,'$.provider','fish'),'[]','[]' FROM source_snapshots WHERE id=? RETURNING id").bind(points[0].id).first();
 assert.equal((await report(other.id)).previous,null,'another source type is not compared with');

 const daily=kind=>({kind,mode:'daily',won:true,dateKey:'2026-12-08'});
 await call('/api/annual/beacon','POST',{pv:1,clk:3,games:[daily('wordle'),daily('chartle'),daily('lens'),{kind:'hl',mode:'endless',won:true,streak:12},{kind:'wordle',mode:'endless',won:false,streak:0}]});
 const {minigames,syncStats}=(await call('/api/annual/summary')).summary;
 assert.deepEqual([minigames.dailyPlays,minigames.dailyTripleDays,minigames.endlessPlays,minigames.endlessBestStreak],[3,1,2,12]);
 assert.ok(syncStats.totalSnapshots>=2,'both imports count as snapshots: '+syncStats.totalSnapshots);
 // A site account is one person: a file imported again under a new player name continues the records
 await call('/api/sources/'+encodeURIComponent(second),'DELETE');
 const renamed=await importScore(1007600,'NewName');
 const lines=(await call('/api/sources/'+encodeURIComponent(renamed)+'/growth?kind=snapshots')).points;
 assert.ok(lines.some(p=>p.archived&&p.line===renamed),'the records of the removed file continue');
 assert.ok(!lines.some(p=>p.line==='gone:json'),'none is left on a line of its own');
}finally{DB.close();}
console.log('PASS growth-archive-annual: snapshots of a deleted source are archived; daily, triple and endless plays are counted.');
