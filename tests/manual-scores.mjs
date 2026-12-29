import assert from 'node:assert/strict';
import worker from '../worker/index.js';
import {localDB} from '../scripts/local-db.mjs';
import {frontend} from './frontend-vm.mjs';
const originalFetch=globalThis.fetch;globalThis.fetch=async()=>{throw Error('offline');};
const DB=localDB(),env={DB,DATA_KEY:'ab'.repeat(32),LXNS_CATALOG_VERSION:'24000'};
const request=async(path,method='GET',body=null,cookie='')=>{const r=await worker.fetch(new Request('https://test.local'+path,{method,headers:{Origin:'https://test.local','Content-Type':'application/json',Cookie:cookie},...body?{body:JSON.stringify(body)}:{}}),env,{waitUntil:()=>{}});return {r,data:await r.json()};};
try{
 // Songs that only exist in Japan can be recorded by hand.
 const [cn,jp]=await Promise.all(['cn','jp'].map(async region=>(await request(`/api/catalog/query?region=${region}&constantVersion=25000`)).data)),cnIds=new Set(cn.songs.map(s=>s.id)),exclusives=jp.songs.filter(s=>!cnIds.has(s.id));
 assert.equal((await request('/api/manual-scores')).r.status,401);
 const reg=await request('/api/auth/register','POST',{username:'manual_a',password:'manual account password'});assert.equal(reg.r.status,201);const cookie=reg.r.headers.get('set-cookie').split(';')[0];
 const other=await request('/api/auth/register','POST',{username:'manual_b',password:'another manual password'});const cookie2=other.r.headers.get('set-cookie').split(';')[0];
 const [song,second]=exclusives;const record={id:song.id,level_index:song.difficulties[0].difficulty,score:1009000,full_combo:'alljustice'};
 assert.equal((await request('/api/manual-scores','POST',record)).r.status,401);
 let saved=await request('/api/manual-scores','POST',record,cookie);assert.equal(saved.r.status,200,JSON.stringify(saved.data));assert.equal(saved.data.scores.length,1);
 saved=await request('/api/manual-scores','POST',{...record,id:second.id,level_index:second.difficulties[0].difficulty,score:1010000},cookie);assert.equal(saved.data.scores.length,2);assert.equal(saved.data.scores.find(s=>s.id===second.id).full_combo,'alljusticecritical');
 assert.equal((await request('/api/manual-scores','POST',{...record,score:1010001},cookie)).r.status,400);
 assert.equal((await request('/api/manual-scores','POST',{...record,level_index:5},cookie)).r.status,400);
 assert.equal((await request('/api/manual-scores','POST',{...record,id:99999999},cookie)).r.status,400);
 assert.equal((await request('/api/manual-scores','GET',null,cookie2)).data.scores.length,0);
 assert.equal((await request('/api/session','GET',null,cookie)).data.manualScores.length,2);
 assert.equal((await request('/api/session')).data.manualScores.length,0);
 assert.equal((await request('/api/sources','GET',null,cookie)).data.sources.length,0,'manual store is not a bound source');
 const internal=await DB.prepare("SELECT id FROM sources WHERE provider='manual'").first();assert.equal((await request('/api/sources/'+internal.id,'GET',null,cookie)).r.status,404);
 await request('/api/manual-scores/'+record.id+'/'+record.level_index,'DELETE',null,cookie2);assert.equal((await request('/api/manual-scores','GET',null,cookie)).data.scores.length,2);
 await request('/api/manual-scores/'+record.id+'/'+record.level_index,'DELETE',null,cookie);assert.equal((await request('/api/manual-scores','GET',null,cookie)).data.scores.length,1);
 // One chart has a score of its own on every server. Those that name none, as all did before, stay as they are.
 const at=(data,server)=>data.scores.filter(s=>s.id===record.id&&(s.server||'')===server).map(s=>s.score),send=data=>request('/api/manual-scores','POST',{...record,...data},cookie),drop=query=>request('/api/manual-scores/'+record.id+'/'+record.level_index+query,'DELETE',null,cookie);
 await send({score:1001000});await send({score:1002000,server:'cn'});saved=await send({score:1003000,server:'rinnet'});
 assert.deepEqual(['','cn','rinnet'].map(s=>at(saved.data,s)),[[1001000],[1002000],[1003000]],'entering one on a server leaves the others');
 assert.equal((await send({score:1004000,server:'cn',from:''})).r.status,409);await drop('?server=cn');
 saved=await send({score:1004000,server:'cn',from:''});assert.deepEqual(['','cn','rinnet'].map(s=>at(saved.data,s)),[[],[1004000],[1003000]],'one that is corrected takes a server');
 for(const from of ['','munet'])assert.equal((await send({score:1008000,server:'cn',from})).r.status,409,'changed on another page meanwhile');
 assert.equal((await send({score:1008000,server:'cn',from:'rinnet'})).r.status,409,'one score does not replace that of another server');
 saved=await send({score:1005000,server:'munet',from:'rinnet'});assert.deepEqual(['rinnet','munet'].map(s=>at(saved.data,s)),[[],[1005000]]);
 for(const bad of [{server:'nowhere'},{server:'cn',from:'nowhere'},{server:{}}])assert.equal((await send(bad)).r.status,400);
 saved=await drop('?server=munet');assert.deepEqual(['cn','munet'].map(s=>at(saved.data,s)),[[1004000],[]]);
 assert.equal((await drop('?server=nowhere')).r.status,400);
 await send({score:1006000,server:'jp'});await send({score:1001000});saved=await drop('');assert.deepEqual(['','cn','jp'].map(s=>at(saved.data,s)),[[],[1004000],[1006000]],'an older page names no server, and deletes one score');
 saved=await drop('');assert.deepEqual(['cn','jp'].map(s=>at(saved.data,s)),[[1004000],[]]);assert.deepEqual((await drop('')).data.scores.map(s=>s.id),[second.id]);
 // The records of a server and those of the bot's own command keep apart as well.
 const {user}=(await request('/api/session','GET',null,cookie)).data,override=(id,server)=>DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,synced_at) VALUES(?,?,'json','json',?,'{}','{}',?,1)").bind(id,user.id,id,JSON.stringify({_scoreOverrides:{[record.id+':'+record.level_index]:{score:1007000,updatedAt:1,...server?{server}:{}}}})).run();
 await override('older','');await override('newer','rinnet');
 let all=(await request('/api/manual-scores','GET',null,cookie)).data;assert.deepEqual([at(all,''),at(all,'rinnet')],[[],[]],'deleted before they were read');
 await DB.prepare("UPDATE sources SET preferences=replace(preferences,'\"updatedAt\":1','\"updatedAt\":99999999999999') WHERE id IN ('older','newer')").run();
 all=(await request('/api/manual-scores','GET',null,cookie)).data;assert.deepEqual([at(all,''),at(all,'rinnet')],[[1007000],[1007000]]);
 {const {context:c,run}=frontend(['score-domain.js']);c.entered=[{id:1,level_index:3,score:1,tag:'loose'},{id:1,level_index:3,score:5,server:'cn'},{id:1,level_index:3,score:3,server:'rinnet'},{id:2,level_index:3,score:9,server:'munet'}];
  const shown=choice=>run(`JSON.stringify(manualScoresOf(${JSON.stringify(choice)},entered).map(r=>r.id+':'+r.score))`);const tabs=['cn','rinnet','all'];
  assert.equal(shown({view:'cn',tabs,manual:'cn'}),'["1:5"]');assert.equal(shown({view:'rinnet',tabs,manual:'cn'}),'["1:3"]');assert.equal(shown({view:'rinnet',tabs,manual:'rinnet'}),'["1:3"]');
  assert.equal(shown({view:'all',tabs,manual:'cn'}),'["1:5"]','a server that is no longer bound does not count');assert.equal(shown({view:'all',tabs:['cn','rinnet','all'],manual:'munet'}),'["1:5"]','nor does one that was settled there');assert.equal(shown({view:'',tabs:[],manual:''}),'["1:1","1:5","1:3","2:9"]');}
 const {context:c,run}=frontend();c.source=[{id:1,level_index:3,score:1009500,full_combo:'alljustice'}];c.manual=[{id:1,level_index:3,score:1009000},{id:2,level_index:3,score:1009000}];
 assert.equal(run('mergeManualScores(source,manual).length'),2);assert.equal(run('mergeManualScores(source,manual)[0].score'),1009500);assert.equal(run('source.length'),1);
 console.log('Passed: login and ownership, atomic manual upsert/delete, source isolation, perfect-score normalization and non-destructive best merge.');
}finally{globalThis.fetch=originalFetch;DB.close();}
