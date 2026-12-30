import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import worker,{readPlayImportDoc} from '../worker/index.js';
import {localDB} from '../scripts/local-db.mjs';
import {upstreams} from './score-upstreams.mjs';

// Exercise the column helpers without adding test-only exports to the Worker.
const read=name=>readFileSync(new URL('../src/'+name+'.js',import.meta.url),'utf8');
const domain=read('domain'),server=read('server');
const helpers=new Function([
 domain.slice(domain.indexOf('const CONSTANT_VERSIONS='),domain.indexOf('function isFullChain(')),
 server.split('\n').find(line=>line.startsWith('class AppError ')),
 read('playlog-server'),read('play-history-server').replace('export async function readPlayImportDoc','async function readPlayImportDoc'),
 'return {sourceServer,encodePlayHistory,decodePlayHistory,cleanPlayHistory,shiftPlayHistory,playImportReplaces,archiveSourcePlaylogs,ensureSourcePlaylogsBackfilled};'
].join('\n'))();
const {sourceServer,encodePlayHistory,decodePlayHistory,cleanPlayHistory,shiftPlayHistory,playImportReplaces,archiveSourcePlaylogs,ensureSourcePlaylogsBackfilled}=helpers;
const DB=localDB(),env={DB,DATA_KEY:'73'.repeat(32),LXNS_CATALOG_VERSION:'24000'},up=upstreams();
const base='https://history.test',path='/api/import/history',password='history-test-password',start=Date.UTC(2025,4,26,4),hour=3600000;
const first=(sql,...args)=>DB.prepare(sql).bind(...args).first();
const all=async(sql,...args)=>(await DB.prepare(sql).bind(...args).all()).results;
const run=(sql,...args)=>DB.prepare(sql).bind(...args).run();
const count=async(table,where='1',...args)=>(await first('SELECT count(*) n FROM '+table+' WHERE '+where,...args)).n;
let cookie='';
async function call(url,method='GET',data,status=200,gzip=false){
 const pending=[],headers={Origin:base,Cookie:cookie,'Content-Type':gzip?'application/gzip':'application/json'};
 const raw=data===undefined?undefined:JSON.stringify(data);
 const response=await worker.fetch(new Request(base+url,{method,headers,body:gzip?gzipSync(raw):raw}),env,{waitUntil:p=>pending.push(p)});
 const result=await response.json();
 while(pending.length)await pending.shift();
 assert.equal(response.status,status,url+' '+JSON.stringify(result).slice(0,400));
 if(url==='/api/auth/register')cookie=response.headers.get('Set-Cookie').split(';')[0];
 return result;
}
const register=async username=>(await call('/api/auth/register','POST',{username,password},201)).user;
const post=(data,status,gzip)=>call(path,'POST',data,status,gzip);
const undo=(id,status)=>call(path+'/'+id,'DELETE',undefined,status);
const sourcePath=id=>'/api/sources/'+id;
const stored=id=>first('SELECT * FROM play_imports WHERE id=?',id);
const score=(n=1000000)=>({id:1091,level_index:3,score:n,full_combo:null,full_chain:null});
const archive=(n,opts={})=>({format:'json',name:'fixture',region:'cn',scores:[score(n)],...opts});
function history(n=3,offset=0){
 const fill=x=>Array(n).fill(x);
 return {format:'lxns',server:'cn',zone:'utc',lastPlay:start+offset+n*60000,
  plays:{t:Array.from({length:n},(_,i)=>start+offset+i*60000),id:fill(1091),lv:fill(3),sc:fill(1000000),fc:fill(1),ch:fill(2),cl:fill(2),tr:fill(1),nr:fill(0)},
  marks:{t:[],id:[],lv:[],sc:[],fc:[],ch:[]},counts:{'1091:3':n},names:{1091:'fixture'}};
}
const body=(doc=history(),extra={})=>({mode:'history',fileName:'fixture.csv',history:doc,...extra});
const profile=(doc,details)=>body(doc,{mode:'profile',archive:details});
const seed=async(id,userId,provider='fish',account='fish_history')=>{
 await run("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at) VALUES(?,?,?,?,?,'','{}',?)",id,userId,provider,provider,account,Date.now());
};
const failBatch=async (sql,operation)=>{
 const batch=DB.batch;
 let hit=false;
 DB.batch=ops=>{
  if(!ops.some(s=>s._sql.includes(sql)))return batch(ops);
  hit=true;
  return batch([...ops,DB.prepare('INSERT INTO nonexistent_history_table VALUES(1)')]);
 };
 try{await operation();assert.ok(hit);}finally{DB.batch=batch;}
};
try{
 assert.equal(sourceServer({provider:'direct',summary_meta:'{"jsonCatalog":"jp_all"}'}),'jp');
 assert.equal(sourceServer({provider:'direct',meta:{jsonCatalog:'intl_all'}}),'intl');
 assert.equal(sourceServer({provider:'manual'}),null);
 assert.equal(sourceServer({provider:'json',preferences:'{"_server":"munet"}'}),'munet');
 const doc=history(),encoded=await encodePlayHistory(doc);
 assert.ok(encoded instanceof Uint8Array);
 assert.deepEqual(await decodePlayHistory(encoded),doc);
 assert.deepEqual(await decodePlayHistory([...encoded]),doc);
 const packed=JSON.parse(gunzipSync(encoded));
 assert.equal(packed.v,1);
 assert.deepEqual(packed.plays.t,[start,60000,60000]);
 const shifted=shiftPlayHistory(doc,-9);
 assert.equal(shifted.lastPlay,doc.lastPlay-9*hour);
 assert.equal(doc.plays.t[0],start);
 const invalid={code:'HISTORY_INVALID'};
 for(const [key,value] of Object.entries({t:0,id:-1,lv:6,sc:1010001,fc:4,ch:4,cl:7,tr:21,nr:true})){
  const bad=history();bad.plays[key][1]=value;
  assert.throws(()=>cleanPlayHistory(bad),invalid);
 }
 for(const bad of [{server:'xx'},{zone:'local'},{format:'json'},{names:{1:'x'.repeat(161)}},{counts:{'1:6':2}},{counts:{'1:3':-1}},{marks:{...doc.marks,fc:[1]}}]){
  assert.throws(()=>cleanPlayHistory({...doc,...bad}),invalid);
 }
 assert.throws(()=>cleanPlayHistory(history(0)),{code:'HISTORY_EMPTY'});
 assert.throws(()=>shiftPlayHistory({...doc,zone:'fixed'},-8),invalid);
 const row={song_id:1091,level_index:3,score:1000000,time_precision:'estimated',played_at_ms:doc.lastPlay};
 const replaces=playImportReplaces(doc);
 assert.ok(replaces(row));
 for(const diff of [{song_id:0},{level_index:2},{score:999999},{time_precision:'minute'},{played_at_ms:doc.lastPlay+1}])assert.ok(!replaces({...row,...diff}));
 assert.ok(!playImportReplaces({...doc,counts:{'1091:3':2}})(row));
 assert.ok(!playImportReplaces({...doc,lastPlay:null})(row));

 await post(body(),401);
 const user=await register('history_a'),owner=cookie;
 const state=async()=>[await all('SELECT * FROM auth_attempts'),await count('sources'),await count('source_playlogs'),
  await count('sqlite_master',"name='play_imports'")];
 const before=await state();
 const preview=await post(body(doc,{dryRun:true}));
 assert.deepEqual([preview.shift,preview.shiftMatched,preview.known,preview.higher,preview.same],[0,false,0,1,null]);
 assert.deepEqual(await state(),before);
 assert.equal((await post(body({...doc,server:null}),400)).code,'HISTORY_INVALID');
 for(const versions of [{},[[start]],[[start,23]],[[0,24000]],[[start,'24000']]])assert.equal((await post(body({...doc,versions}),400)).code,'HISTORY_INVALID','A made-up version');
 const initial=await post(body(doc,{shift:0}));
 assert.equal(initial.duplicate,false);
 const old=await readPlayImportDoc(env,await stored(initial.importId));
 assert.equal(old.plays.t[0],start);
 for(const shift of [0,-8]){
  const saved=await post(body(doc,{shift}));
  assert.equal(saved.importId,initial.importId);assert.ok(saved.duplicate);
 }
 assert.equal(await count('play_imports'),1);
 const changed=await stored(initial.importId);
 assert.equal(changed.shift,-8);
 assert.equal((await readPlayImportDoc(env,changed)).plays.t[0],start-8*hour);
 assert.deepEqual(JSON.parse(changed.days),{'2025-05-26':3});
 assert.deepEqual(JSON.parse(changed.bests),{'1091:3':[1000000,1]});
 assert.deepEqual((await post(body(doc,{dryRun:true}))).same,{id:initial.importId,shift:-8});
 const overlap=await post(body(history(4),{shift:-8,dryRun:true}));
 assert.equal(overlap.known,3);
 const marks=history(0);
 marks.marks={t:[start,start+1,start+2],id:[1091,1091,99999999],lv:[3,3,5],sc:[1000000,1000000,1009999],fc:[1,2,1],ch:[1,1,0]};
 const markPreview=await post(body(marks,{dryRun:true}));
 assert.deepEqual([markPreview.first,markPreview.last,markPreview.plays,markPreview.marks,markPreview.higher],[null,null,0,3,1]);
 assert.ok(markPreview.unknown>=1);
 const justMarks=await post(body(marks,{fileName:'x'.repeat(125)}));
 assert.equal(justMarks.truncated,5);
 assert.deepEqual(JSON.parse((await stored(justMarks.importId)).bests),{'1091:3':[1000000,2]});
 await undo(justMarks.importId);
 await register('history_b');
 assert.deepEqual(await call(path),{imports:[],sources:{}});
 await undo(initial.importId,404);
 cookie=owner;
 assert.equal((await undo(initial.importId)).removed,3);
 assert.equal(await stored(initial.importId),null);
 {
  const large=await post(body(history(150000)),200,true);
  const data=await stored(large.importId);
  assert.equal(data.plays,150000);
  assert.equal((await readPlayImportDoc(env,data)).plays.t.at(-1),start+149999*60000);
  assert.equal((await undo(large.importId)).removed,150000);
  const noise=randomBytes(1700000).toString('base64').match(/.{1,150}/g);
  const huge=history();huge.names=Object.fromEntries(noise.map((name,i)=>[i,name]));
  assert.equal((await post(body(huge),413,true)).code,'IMPORT_CAPACITY');
  assert.equal(await count('play_imports'),0);
  assert.equal((await post(body(doc,{pad:'x'.repeat(8000000)}),413)).code,'IMPORT_CAPACITY');
  assert.equal((await post(body(doc,{pad:'x'.repeat(32000000)}),413,true)).code,'IMPORT_CAPACITY');
  assert.equal((await post(body(doc,{pad:randomBytes(3100000).toString('base64')}),413,true)).code,'IMPORT_CAPACITY');
 }
 await run('DELETE FROM auth_attempts');
 await failBatch('INSERT INTO play_imports',()=>post(profile(doc,archive()),502));
 assert.equal(await count('sources'),0);
 assert.equal(await count('play_imports'),0);
 const secret={accessCode:'secret-code',aimeCardId:'secret-card'},tainted=history(60);
 Object.assign(tainted,secret,{stats:secret});Object.assign(tainted.plays,secret);
 tainted.names[1091]='fix\u0000ture';
 const a=await post(profile(tainted,{...archive(),...secret,player:secret,scores:[{...score(),...secret}]}));
 const sid=a.source.sourceId,url=sourcePath(sid);
 assert.equal(a.source.recents.length,50);
 assert.equal(a.source.recents[0].play_time,new Date(tainted.plays.t.at(-1)).toISOString());
 assert.ok(a.source.meta.fromImports&&a.source.meta.playHistory);
 const raw=await first('SELECT * FROM sources WHERE id=?',sid);
 assert.equal(raw.sample_eligible,0);
 assert.equal(JSON.parse(raw.preferences)._server,'cn');
 assert.equal((await call(url)).sampleEligible,false);
 assert.equal((await call(path)).sources[sid],0);
 await call(url+'/preferences','PATCH',{libraryRegion:'jp'});
 const [listed]=(await call('/api/sources')).sources;
 assert.equal(listed.server,'cn');assert.equal(listed.sampleEligible,false);
 assert.ok(!Object.hasOwn((await call(url)).preferences,'_server'));
 await call(url+'/recents');
 await ensureSourcePlaylogsBackfilled(env,{id:sid},user.id);
 for(const table of ['samples','source_playlogs'])assert.equal(await count(table,'source_id=?',sid),0);
 // The songs a profile put together from files has scores for do have a rank.
 assert.equal(await count('leaderboard_charts107','source_id=?',sid),1);
 const savedRow=await stored(a.importId),savedDoc=await readPlayImportDoc(env,savedRow);
 assert.equal(savedDoc.names[1091],'fixture');
 assert.ok(!Object.hasOwn(savedDoc,'stats'));
 assert.doesNotMatch(JSON.stringify([raw,{...savedRow,data:savedDoc}]),/accessCode|aimeCardId|secret-code|secret-card/);
 const b=await post(profile(history(4),archive(1005000,{sourceId:sid,expectedRevision:a.source.meta.importRevision})));
 assert.equal(b.source.scores[0].score,1005000);
 const restored=await undo(b.importId);
 assert.equal(restored.source.scores[0].score,1000000);
 assert.deepEqual(restored.source,await call(url));
 assert.equal((await undo(a.importId)).sourceDeleted,true);
 await call(url,'GET',undefined,404);
 assert.equal(await count('play_imports'),0);

 const unassigned=await post(body({...doc,server:null,format:'chusan'},{mode:'archive',archive:archive()}));
 const independent=await stored(unassigned.importId);
 assert.equal(independent.server,'');assert.equal(independent.provider,'chusan');
 await call(sourcePath(independent.source_id),'DELETE');
 assert.equal((await stored(independent.id)).source_id,independent.source_id);
 await undo(independent.id);
 const legacy=await call('/api/import/file','POST',{...archive(),recents:[{...score(),play_time:new Date(start).toISOString()}]});
 const legacyId=legacy.sourceId;
 assert.equal((await call(sourcePath(legacyId))).sampleEligible,true);
 assert.equal(await count('source_playlogs','source_id=?',legacyId),1);
 const legacyUpdate=await post(profile(history(5),archive(1004000,{sourceId:legacyId,expectedRevision:legacy.meta.importRevision})));
 assert.equal(legacyUpdate.source.meta.fromImports,false);
 assert.equal((await stored(legacyUpdate.importId)).revision,legacyUpdate.source.meta.importRevision);
 const retry=await post({...profile(history(5),archive(1004000,{sourceId:legacyId,expectedRevision:legacyUpdate.source.meta.importRevision})),shift:-9});
 assert.equal(retry.importId,legacyUpdate.importId);
 assert.equal((await undo(legacyUpdate.importId)).source.scores[0].score,1000000);
 const legacyAgain=await post(profile(history(6),archive(1002000,{sourceId:legacyId,expectedRevision:(await call(sourcePath(legacyId))).meta.importRevision})));
 const normalUpdate=await call('/api/import/file','POST',archive(1006000,{sourceId:legacyId,expectedRevision:legacyAgain.source.meta.importRevision}));
 assert.equal(normalUpdate.meta.fromImports,false);
 await undo(legacyAgain.importId);
 assert.equal((await call(sourcePath(legacyId))).scores[0].score,1006000);
 assert.equal((await call(sourcePath(legacyId)+'?history=delete','DELETE')).removed,1);
 await run('DELETE FROM auth_attempts');

 // Feed the real sync archiver both dated and undated rows, including a nonstandard historical key.
 const oldId='history-fish';
 await seed(oldId,user.id);
 const recents=doc.plays.t.map((t,i)=>({...score(),play_time:new Date(t).toISOString(),track:i||null,song_name:'fixture '+i,level:'13+',full_chain:'fullchain2'}));
 recents.push({...score(),song_name:'estimated'},{...score(990000),song_name:'uncertain'});
 const sync=sourceId=>archiveSourcePlaylogs(env,{userId:user.id,sourceId,provider:'fish',recents,lastPlayDate:doc.lastPlay,syncTime:start+hour});
 assert.equal((await sync(oldId)).inserted,5);
 await run("UPDATE source_playlogs SET rank='old',play_time=NULL,dedup_key='old-key' WHERE score=990000");
 const rows=async id=>(await all('SELECT * FROM source_playlogs WHERE source_id=? ORDER BY dedup_key',id))
  .map(({id,source_id,...fields})=>fields);
 const original=await rows(oldId);
 for(const h of [0,8,9]){
  const info=await post(body(history(3,h*hour),{dryRun:true}));
  assert.deepEqual([info.shift,info.shiftMatched,info.known,info.replaced,info.uncertain,info.first],[h?-h:0,true,3,1,1,start]);
 }
 const fixed=await post(body({...doc,zone:'fixed'},{dryRun:true}));
 assert.deepEqual([fixed.shift,fixed.shiftMatched],[0,true]);
 const tooFew=await post(body(history(2,8*hour),{dryRun:true}));
 assert.deepEqual([tooFew.shift,tooFew.shiftMatched],[0,false]);
 assert.equal((await post(profile(doc,archive()),409)).code,'HAS_SOURCE');
 const annualKey=id=>'annual_source:2025:'+id,growthKey='growth_arch238:'+user.id;
 const writeContext=(key,data)=>run('INSERT OR REPLACE INTO qq_bot_contexts149 VALUES(?,?,1,1,?)',key,JSON.stringify(data),Date.now()+86400000);
 const context=async key=>JSON.parse((await first('SELECT spec FROM qq_bot_contexts149 WHERE qq_id=?',key))?.spec||'null');
 await writeContext(annualKey(oldId),{v:1});
 await writeContext(growthKey,[{sourceId:oldId,provider:'fish',account:'fish_history'},{sourceId:'unrelated'}]);
 await failBatch('INSERT INTO play_imports',()=>call(sourcePath(oldId),'DELETE',undefined,502));
 assert.deepEqual(await rows(oldId),original);
 assert.equal(await count('play_imports'),0);
 assert.equal((await call(sourcePath(oldId),'DELETE')).kept,5);
 assert.deepEqual(await rows(oldId),[]);
 assert.deepEqual(await context(annualKey(oldId)),{v:1});
 const [kept]=(await call(path)).imports;
 assert.equal(kept.kind,'kept');assert.equal(kept.server,'cn');
 const keptDoc=await readPlayImportDoc(env,await stored(kept.id));
 assert.deepEqual(keptDoc.plays.dk.filter(Boolean),['old-key']);
 up.set('history',[{chart:up.charts[0],score:1000000}]);
 const bind=()=>call('/api/sources','POST',{mode:'fish',token:'history'});
 const rebound=(await bind()).sourceId;
 assert.deepEqual(await rows(rebound),original);
 assert.equal((await sync(rebound)).inserted,0);
 assert.deepEqual(await rows(rebound),original);
 assert.equal(await context(annualKey(oldId)),null);
 assert.deepEqual(await context(annualKey(rebound)),{v:1});
 assert.equal(await stored(kept.id),null);
 await call(sourcePath(rebound),'DELETE');
 const [again]=(await call(path)).imports;
 assert.equal((await undo(again.id)).removed,5);
 assert.equal(await context(annualKey(rebound)),null);
 assert.ok(!(await context(growthKey)).some(r=>r.sourceId===rebound));

 const purgeId=(await bind()).sourceId;
 await sync(purgeId);
 await writeContext(annualKey(purgeId),{v:1});
 await writeContext(growthKey,[{sourceId:purgeId},{sourceId:'unrelated'}]);
 assert.equal((await call(sourcePath(purgeId)+'?history=delete','DELETE')).removed,5);
 assert.equal(await context(annualKey(purgeId)),null);
 assert.deepEqual(await context(growthKey),[{sourceId:'unrelated'}]);
 assert.equal(await count('source_playlogs'),0);
 assert.equal(await count('play_imports'),0);
 assert.equal(await count('sources'),0);
 const empty=(await bind()).sourceId;
 await writeContext(annualKey(empty),{v:1});
 assert.equal((await call(sourcePath(empty),'DELETE')).kept,0);
 // Nothing to show, but it finds the yearly record again.
 assert.deepEqual((await call(path)).imports,[]);
 assert.equal(await count('play_imports',"kind='kept' AND plays=0"),1);
 assert.deepEqual(await context(annualKey(empty)),{v:1});
 const linked=await post(profile(doc,archive()));
 await call(sourcePath(linked.source.sourceId),'DELETE');
 assert.equal((await stored(linked.importId)).source_id,null);
 const purgeFile=await post(profile(history(4),archive()));
 assert.equal((await call(sourcePath(purgeFile.source.sourceId)+'?history=delete','DELETE')).removed,4);
 assert.equal(await stored(purgeFile.importId),null);
 const rebind=(await bind()).sourceId;
 assert.equal(await context(annualKey(empty)),null);
 assert.deepEqual(await context(annualKey(rebind)),{v:1});
 await sync(rebind);
 await call(sourcePath(rebind),'DELETE');
 assert.ok(await count('play_imports')>=2);
 {
  // A file without times is one of the files such a profile consists of: each is taken back by itself.
  const owner=cookie;
  await run('DELETE FROM auth_attempts');
  await register('history_c');
  const first=await post(profile(doc,archive())),id=first.source.sourceId;
  const update=async()=>call('/api/import/file','POST',archive(1006000,{sourceId:id,expectedRevision:(await call(sourcePath(id))).meta.importRevision}));
  const undone=(await update()).meta;
  assert.ok(undone.fromImports);
  assert.deepEqual((await call(path)).imports.map(i=>i.plays).sort(),[0,3]);
  assert.equal((await call('/api/import/file/'+id+'/undo','POST',{revision:undone.importRevision})).scores[0].score,1000000);
  await update();
  const left=await undo(first.importId);
  assert.equal(left.sourceDeleted,false);assert.equal(left.source.scores[0].score,1006000);
  // The day of an import is no day of progress.
  assert.equal(await count('source_snapshots','source_id=?',id),1);
  cookie=owner;
 }
 await call('/api/account','DELETE',{confirmUsername:'history_a',password});
 for(const table of ['sources','play_imports','source_playlogs'])assert.equal(await count(table,'user_id=?',user.id),0);
 assert.equal(await context(growthKey),null);
 assert.equal(await context(annualKey(rebind)),null);
 console.log('PASS play-history-store');
}finally{up.restore();DB.close();}
