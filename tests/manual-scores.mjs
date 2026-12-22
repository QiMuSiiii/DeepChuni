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
 const {context:c,run}=frontend();c.source=[{id:1,level_index:3,score:1009500,full_combo:'alljustice'}];c.manual=[{id:1,level_index:3,score:1009000},{id:2,level_index:3,score:1009000}];
 assert.equal(run('mergeManualScores(source,manual).length'),2);assert.equal(run('mergeManualScores(source,manual)[0].score'),1009500);assert.equal(run('source.length'),1);
 console.log('Passed: login and ownership, atomic manual upsert/delete, source isolation, perfect-score normalization and non-destructive best merge.');
}finally{globalThis.fetch=originalFetch;DB.close();}
