import assert from 'node:assert/strict';
import {readFileSync,existsSync,unlinkSync} from 'node:fs';
import {resolve} from 'node:path';
import {randomBytes} from 'node:crypto';
import vm from 'node:vm';
import {localDB} from '../scripts/local-db.mjs';
import worker from '../worker/index.js';
const declaredMigrationCount=JSON.parse(readFileSync('drizzle/meta/_journal.json')).entries.length;
const file=resolve('.openai/score67-'+crypto.randomUUID()+'.sqlite');
let DB=localDB(file);const env={DB,DATA_KEY:randomBytes(32).toString('hex'),LXNS_CATALOG_VERSION:'24000'},nativeFetch=globalThis.fetch;
const apply=vm.runInNewContext(readFileSync('src/score-domain.js','utf8')+';applyScoreOverrides');
const call=async(path,method='GET',data,cookie='',origin='https://score67.test')=>{
 const response=await worker.fetch(new Request('https://score67.test'+path,{method,headers:{Origin:origin,'Content-Type':'application/json',Cookie:cookie,'CF-Connecting-IP':cookie||path},...data?{body:JSON.stringify(data)}:{}}),env,{waitUntil:()=>{}});
 return {status:response.status,data:await response.json(),cookie:response.headers.get('Set-Cookie')?.split(';')[0]};
};
let upstreamScore=1009000;
globalThis.fetch=async url=>{
 const path=new URL(url).pathname;
 const row={id:3,level_index:3,score:upstreamScore,full_combo:'alljustice',full_chain:'fullchain'};
 const data=path.endsWith('/scores')?[row]:path.endsWith('/bests')?{bests:[{...row,rating:14.65}],new_bests:[],selections:[]}:path.endsWith('/recents')?[]:{name:'测试档案 · 非真实玩家',friend_code:670000,rating:14.65,rating_possession:'silver'};
 return Response.json({success:true,data});
};
try{
 const a=await call('/api/auth/register','POST',{username:'score67_owner',password:'local fixture password 67'}),b=await call('/api/auth/register','POST',{username:'score67_other',password:'another fixture password 67'});assert.equal(a.status,201);assert.equal(b.status,201);
 const owner=a.cookie,other=b.cookie,source=await call('/api/sources','POST',{mode:'personal',token:'fixture-only-not-a-real-token'},owner);assert.equal(source.status,200);
 const id=source.data.sourceId,root='/api/sources/'+id,route=root+'/scores/3/3',initial=await DB.prepare('SELECT payload,preferences FROM sources WHERE id=?').bind(id).first();
 const update={expectedRevision:0,score:970000,full_combo:'fullcombo',full_chain:null};
 assert.equal((await call(route,'PATCH',update)).status,401);
 assert.equal((await call(route,'PATCH',update,other)).status,404);
 assert.equal((await call(route,'PATCH',update,owner,'https://elsewhere.test')).status,403);
 for(const invalid of [{score:-1},{score:1010001},{score:1.5},{score:'1000000'},{score:999999,full_combo:'alljustice'},{score:1009999,full_combo:'alljusticecritical'},{full_combo:'unknown'},{full_chain:'bad'}])assert.equal((await call(route,'PATCH',{...update,...invalid},owner)).status,400,JSON.stringify(invalid));
 assert.equal((await call(route,'PATCH',{...update,padding:'x'.repeat(2200)},owner)).status,413);
 const edited=await call(route,'PATCH',update,owner);assert.equal(edited.status,200);assert.equal(edited.data.scoreRevision,1);
 let read=await call(root,'GET',null,owner);assert.equal(read.data.scores[0].score,1009000,'upstream payload remains raw');assert.equal(apply(read.data.scores,read.data.scoreOverrides)[0].score,970000,'explicit lower score wins');assert.equal(apply(read.data.scores,read.data.scoreOverrides)[0].full_chain,null,'explicit chain removal wins');
 assert.equal((await call(route,'PATCH',update,owner)).status,409,'stale editor cannot overwrite');
 const profile={board:'silver',avatar:'mascot-0',trophyId:null,displayName:'修正后的档案',_scoreOverrides:{'3:3':{score:1010000}},_scoreRevision:99};
 assert.equal((await call(root+'/preferences','PATCH',profile,owner)).status,200);
 read=await call(root,'GET',null,owner);assert.equal(read.data.scoreRevision,1);assert.equal(read.data.scoreOverrides['3:3'].score,970000);assert.equal(read.data.preferences._scoreOverrides,undefined,'server fields are never accepted as profile edits or exposed as visible preferences');
 // Re-sync with unchanged upstream: a deliberate downward correction survives (the correction records `base`).
 const synced=await call(root+'/sync','POST',{},owner);assert.equal(synced.status,200);assert.equal(synced.data.scores[0].score,1009000);assert.equal(synced.data.scoreOverrides['3:3'].score,970000,'unchanged re-sync keeps the correction');
 const rebinding=await call('/api/sources','POST',{mode:'personal',token:'fixture-only-not-a-real-token'},owner);assert.equal(rebinding.data.sourceId,id);assert.equal(rebinding.data.scoreOverrides['3:3'].score,970000,'rebind retains source correction');
 const races=await Promise.all([call(route,'PATCH',{expectedRevision:1,score:1000000,full_combo:null},owner),call(route,'PATCH',{expectedRevision:1,score:1007500,full_combo:'alljustice'},owner)]);assert.deepEqual(races.map(r=>r.status).sort(),[200,409],'compare-and-swap prevents lost edits');
 read=await call(root,'GET',null,owner);const revision=read.data.scoreRevision;
 const changed=await Promise.all([call(root+'/preferences','PATCH',{...profile,displayName:'并发资料编辑'},owner),call(route,'PATCH',{expectedRevision:revision,score:985000,full_combo:'fullcombo'},owner)]);assert.equal(changed[0].status,200);assert.ok([200,409].includes(changed[1].status));
 read=await call(root,'GET',null,owner);if(changed[1].status===409)assert.equal((await call(route,'PATCH',{expectedRevision:read.data.scoreRevision,score:985000,full_combo:'fullcombo'},owner)).status,200);
 read=await call(root,'GET',null,owner);assert.equal(read.data.preferences.displayName,'并发资料编辑');assert.equal(read.data.scoreOverrides['3:3'].score,985000);
 assert.equal((await call(root+'/scores/99999999/3','PATCH',{expectedRevision:read.data.scoreRevision,score:1000000},owner)).status,400);
 const jp=await call('/api/catalog/query?region=jp&constantVersion=25000'),cn=await call('/api/catalog/query?region=cn&constantVersion=24500');const cnIds=new Set(cn.data.songs.map(s=>s.id)),exclusive=jp.data.songs.find(s=>!cnIds.has(s.id));assert.ok(exclusive);
 const extra=root+'/scores/'+exclusive.id+'/'+exclusive.difficulties[0].difficulty;
 assert.equal((await call(extra,'PATCH',{expectedRevision:read.data.scoreRevision,score:1000000,full_combo:'alljustice'},owner)).status,200,'JP-exclusive unplayed chart can be added');
 read=await call(root,'GET',null,owner);
 const deleted=await call(route,'DELETE',{expectedRevision:read.data.scoreRevision},owner);assert.equal(deleted.status,200);assert.equal(deleted.data.scoreOverrides['3:3'].deleted,true);
 read=await call(root,'GET',null,owner);assert.ok(!apply([...read.data.scores,{id:3,level_index:3,score:1010000}],read.data.scoreOverrides).some(r=>r.id===3&&r.level_index===3),'tombstone follows every best merge');
 assert.equal((await call(root+'/sample','POST',{},owner)).status,200);const rawSample=await DB.prepare('SELECT c.score FROM sample_charts c JOIN samples s ON s.sample_key=c.sample_key WHERE s.source_id=? AND c.song_id=3 AND c.difficulty=3').bind(id).first();assert.equal(rawSample.score,1009000,'site-only corrections never enter real public samples');
 DB.close();DB=localDB(file);env.DB=DB;
 read=await call(root,'GET',null,owner);assert.equal(read.data.scoreOverrides['3:3'].deleted,true,'restart persists deletion');
 const restore=await call(route+'/restore','POST',{expectedRevision:read.data.scoreRevision},owner);assert.equal(restore.status,200);read=await call(root,'GET',null,owner);assert.equal(read.data.scoreOverrides['3:3'],undefined);assert.equal(apply(read.data.scores,read.data.scoreOverrides).find(r=>r.id===3).score,1009000,'restore uses latest upstream score');
 const ajc=await call(route,'PATCH',{expectedRevision:read.data.scoreRevision,score:1010000,full_combo:null},owner);assert.equal(ajc.status,200);assert.equal(ajc.data.scoreOverrides['3:3'].full_combo,'alljusticecritical');
 // A new real play moves upstream past `base`: the outdated lower correction is cleared; an upward one stays until reached.
 const lower=await call(route,'PATCH',{expectedRevision:ajc.data.scoreRevision,score:980000,full_combo:null},owner);assert.equal(lower.status,200);assert.equal(lower.data.scoreOverrides['3:3'].base,1009000);
 upstreamScore=1009500;
 const resynced=await call(root+'/sync','POST',{},owner);assert.equal(resynced.status,200);assert.equal(resynced.data.scoreOverrides['3:3'],undefined,'new play clears the outdated correction');
 const upward=await call(route,'PATCH',{expectedRevision:resynced.data.scoreRevision,score:1009800,full_combo:null},owner);assert.equal(upward.status,200);
 upstreamScore=1009600;
 assert.equal((await call(root+'/sync','POST',{},owner)).data.scoreOverrides['3:3'].score,1009800,'upward correction stays until upstream reaches it');
 // Existing import/undo snapshots remain compatible; local corrections live in preferences.
 const imported=await call('/api/import/file','POST',{format:'json',region:'cn',scores:[{id:3,level_index:3,score:1009000}]},owner);assert.equal(imported.status,200);const fid=imported.data.sourceId,froot='/api/sources/'+fid;
 assert.equal((await call(froot+'/scores/3/3','PATCH',{expectedRevision:0,score:900000,full_combo:null},owner)).status,200);
 const reimport=await call('/api/import/file','POST',{format:'json',region:'cn',sourceId:fid,expectedRevision:imported.data.meta.importRevision,scores:[{id:3,level_index:3,score:1010000}]},owner);assert.equal(reimport.status,200);assert.equal(reimport.data.scoreOverrides['3:3'].score,900000);assert.equal(reimport.data.preferences._scoreOverrides,undefined);
 const undone=await call('/api/import/file/'+fid+'/undo','POST',{revision:reimport.data.meta.importRevision},owner);assert.equal(undone.status,200);assert.equal(undone.data.scores[0].score,1009000);assert.equal(undone.data.scoreOverrides['3:3'].score,900000);
 const before=await DB.prepare('SELECT preferences FROM sources WHERE id=?').bind(fid).first();await DB.prepare('UPDATE sources SET preferences=? WHERE id=?').bind(JSON.stringify({...JSON.parse(before.preferences),legacyPadding:'x'.repeat(2000000)}),fid).run();
 const full=await call(froot+'/scores/3/3','PATCH',{expectedRevision:1,score:1000000},owner);assert.equal(full.status,413,'oversized row rejected before update');
 assert.equal((await call(froot,'GET',null,owner)).data.scoreOverrides['3:3'].score,900000);await DB.prepare('UPDATE sources SET preferences=? WHERE id=?').bind(before.preferences,fid).run();
 assert.equal((await DB.prepare('SELECT COUNT(*) n FROM local_migrations').first()).n,declaredMigrationCount,'editing does not change migration state');
 console.log('PASS score67: ownership/CSRF, validation, lower scores, explicit lamps, CAS races, profile preservation, sync/rebind, JP additions, tombstones/restoration, SQLite restart, raw-only samples, file import/undo, row-size budget and unchanged migrations.');
}finally{globalThis.fetch=nativeFetch;DB.close();for(const suffix of ['', '-wal','-shm'])if(existsSync(file+suffix))unlinkSync(file+suffix);}
