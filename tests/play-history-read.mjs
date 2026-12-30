import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {localDB} from '../scripts/local-db.mjs';

const read=name=>readFileSync(new URL('../src/'+name+'.js',import.meta.url),'utf8');
const domain=read('domain'),catalog={songs:[{id:1,title:'Alpha%_Beta',difficulties:[{difficulty:3,level:'14+'}]}]};
const api=new Function('CATALOG','encoder',[
 domain.slice(domain.indexOf('const SERVER_NAMES='),domain.indexOf('const REGION_PROFILES=')),
 domain.slice(domain.indexOf('const GAME_SERVERS='),domain.indexOf('function isFullChain(')),
 read('server').split('\n').find(s=>s.startsWith('class AppError ')),
 ...['playlog-server','play-history-server','growth79-server','annual231'].map(name=>read(name).replace(/^export /gm,'')),
 'return {ensurePlayHistorySchema,historyInsert,querySourcePlaylogs,growthActivity,growthDayPlays,annualSourceView,annualSourceJoin,readChallengePlaylogsAfterStart};'
].join('\n'))(catalog,new TextEncoder());
const DB=localDB(),user={id:'reader'},at=Date.UTC(2024,11,31,16),minute=60000,day=864e5;
let blobs=0,serial=0;
const env={DB:{prepare(sql){
 // Reading may archive the plays a source holds. The imports are only read, and their table is not created.
 if(!/^SELECT /i.test(sql))assert.doesNotMatch(sql,/play_imports/);
 if(sql.startsWith('SELECT data FROM play_imports'))blobs++;
 return DB.prepare(sql);
},batch:ops=>DB.batch(ops)}};
const run=(sql,...args)=>DB.prepare(sql).bind(...args).run();
const sources=[
 ['a','lxns','cn'],['b','fish','cn'],['c','rinnet','rinnet'],['d','json',''],['e','csv',''],
 ['f','direct','jp'],['g','json','cn']
].map(([id,provider,group])=>({id,user_id:user.id,provider,group:group||':'+id,
 preferences:JSON.stringify(id==='g'?{_server:'cn'}:{}),summary_meta:JSON.stringify(id==='f'?{jsonCatalog:'jp_all'}:{})}));
const [a,b,c,d,e,f,g]=sources;
const query=(rows,options={})=>api.querySourcePlaylogs(env,{userId:user.id,sourceRows:rows,...options});
const activity=rows=>api.growthActivity(user,env,rows.map(s=>s.id));
const onDay=(rows,date='2025-01-01')=>api.growthDayPlays(user,env,date,rows.map(s=>s.id));
const dateOf=t=>new Date(t+288e5).toISOString().slice(0,10);
const play=(t=at,id=1,lv=3,score=1000000,estimated=false)=>({t,id,lv,score,estimated});
let sync=[],files=[];
async function reset(){
 await run('DELETE FROM source_playlogs');
 await run('DELETE FROM play_imports');
 sync=[];files=[];
}
async function addSync(source,r,seq=0){
 const key=++serial;
 await run(`INSERT INTO source_playlogs(id,user_id,source_id,provider,song_id,level_index,song_name,level,score,rank,
  full_combo,full_chain,clear,play_time,played_at_ms,is_new_record,time_precision,seq_order,dedup_key,created_at)
  VALUES(?,?,?,?,?,?,'Stored','13+',?,'ss','fullcombo','fullchain','hard',?,?,1,?,?,?,?)`,
  key,user.id,source.id,source.provider,r.id,r.lv,r.score,new Date(r.t).toISOString(),r.t,r.estimated?'estimated':'exact',seq,'key'+key,at);
 sync.push({...r,source,key,seq,group:source.group});
}
async function addFile(server,rows,opts={}){
 const sorted=[...rows].sort((x,y)=>x.t-y.t),kind=opts.kind||'file',key='doc'+(++serial);
 const created=opts.created??serial,source=opts.source||null,group=server||':'+source;
 const plays={t:[],id:[],lv:[],sc:[],fc:[],ch:[],cl:[],tr:[],nr:[]};
 if(kind==='kept')plays.pr=[];
 for(const r of sorted){
  plays.t.push(r.t);plays.id.push(r.id);plays.lv.push(r.lv);plays.sc.push(r.score);
  plays.fc.push(2);plays.ch.push(1);plays.cl.push(r.clear??0);plays.tr.push(1);plays.nr.push(1);
  if(plays.pr)plays.pr.push(r.estimated?2:1);
 }
 const doc={plays,marks:{t:[]},names:{1:'Ignored',2:'Unlisted'},counts:opts.counts||{},
  lastPlay:opts.lastPlay===undefined?plays.t.at(-1):opts.lastPlay};
 const entry={id:key,userId:opts.user||user.id,server,kind,sourceId:source,provider:opts.provider||'lxns',label:'fixture',createdAt:created};
 await (await api.historyInsert({DB},entry,doc)).run();
 const file={key,group,server,source,kind,created,rows:sorted,doc};
 if(entry.userId===user.id)files.push(file);
 return file;
}

// Independent quadratic oracle: compare each candidate against all better ones.
function reference(selected){
 const relevant=files.filter(f=>selected.some(s=>s.group===f.server||s.id===f.source));
 const candidates=sync.filter(r=>selected.includes(r.source));
 for(const file of relevant)file.rows.forEach((r,i)=>candidates.push({...r,file,i,group:file.group}));
 const priority=(x,y)=>!x.file&&!y.file?y.t-x.t||y.seq-x.seq||y.key-x.key:
  !x.file?-1:!y.file?1:x.file.created-y.file.created||x.file.key.localeCompare(y.file.key)||y.i-x.i;
 const keep=candidates.filter(x=>{
  if(x.estimated)return !relevant.some(f=>{
   if(f.group!==x.group||f.doc.lastPlay==null||x.t>f.doc.lastPlay)return false;
   const chart=f.rows.filter(r=>r.id===x.id&&r.lv===x.lv);
   return chart.length===f.doc.counts[x.id+':'+x.lv]&&chart.some(r=>r.score===x.score);
  });
  return !candidates.some(y=>!y.estimated&&y.group===x.group&&y.id===x.id&&y.lv===x.lv&&y.score===x.score&&
   Math.floor(y.t/minute)===Math.floor(x.t/minute)&&priority(y,x)<0);
 });
 return keep.sort((x,y)=>y.t-x.t||priority(x,y));
}
function expectedRow(r){
 const file=r.file;
 return [r.key??null,file?file.source||'import:'+file.key:r.source.id,r.group.startsWith(':')?null:r.group,
  file?.kind==='file',r.t,r.id,r.lv,r.score,r.estimated?'estimated':file?'minute':'exact'];
}
const actualRow=r=>[r.playlogId,r.source_id,r.source_server,r.source_file,r.played_at_ms,r.id,r.level_index,r.score,r.time_precision];
async function pages(selected,limit,want){
 const result=[];
 for(let page=1;page<=Math.ceil(want.length/limit)+1;page++){
  const resp=await query(selected,{page,limit});
  assert.equal(resp.total,want.length);
  assert.equal(resp.hasMore,page*limit<want.length);
  assert.equal(resp.items.length,Math.max(0,Math.min(limit,want.length-(page-1)*limit)));
  result.push(...resp.items);
 }
 assert.deepEqual(result.map(actualRow),want.map(expectedRow));
 return result;
}
function daysOf(rows){
 const days={};
 for(const r of rows)days[dateOf(r.t)]=(days[dateOf(r.t)]||0)+1;
 return days;
}
const seed=0x5a71c0de;
let state=seed;
const random=n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state/4294967296*n);};
console.log('play-history-read seed',seed);
try{
 for(const uid of [user.id,'other'])await run("INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at) VALUES(?,?,?,'','',1)",uid,uid,uid);
 for(const s of sources)await run(`INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at,preferences,summary_meta)
  VALUES(?,?,?,?,?,'','{}',?,?,?)`,s.id,user.id,s.provider,s.provider,s.id,at,s.preferences,s.summary_meta);
 await addSync(a,play());
 const original={ok:true,mode:'single',sourceId:'a',sourceIds:['a'],page:1,limit:50,total:1,hasMore:false,items:[{
  playlogId:sync[0].key,id:1,level_index:3,song_name:'Stored',level:'13+',score:1000000,rank:'ss',full_combo:'fullcombo',
  full_chain:'fullchain',clear:'hard',play_time:new Date(at).toISOString(),played_at_ms:at,time_precision:'exact',
  is_new_record:true,source_id:'a',source_provider:'lxns',source_name:'落雪',source_file:false,source_server:'cn'
 }]};
 assert.deepEqual(await query([a]),original);
 await api.ensurePlayHistorySchema({DB});
 await addFile('cn',[play(at+minute)],{user:'other'});
 assert.deepEqual(await query([a]),original);
 assert.deepEqual((await activity([a])).plays,{a:{'2025-01-01':1},all:{'2025-01-01':1}});
 await reset();
 await run("UPDATE sources SET payload=? WHERE id='c'",JSON.stringify({recents:[{id:1,level_index:3,score:990000}]}));
 assert.equal((await query([c])).items[0].time_precision,'estimated');
 assert.deepEqual((await DB.prepare('SELECT source_id,score,time_precision FROM source_playlogs').all()).results.map(r=>({...r})),[{source_id:'c',score:990000,time_precision:'estimated'}],'the first reading keeps what the source holds');
 await run("UPDATE sources SET payload='{}' WHERE id='c'");
 await reset();
 await run("UPDATE sources SET payload=? WHERE id='g'",JSON.stringify({meta:{playHistory:true,fromImports:true},
  recents:[{id:7,level_index:3,score:1009000,play_time:new Date(at).toISOString()}]}));
 const fake=await addFile('cn',[{...play(),clear:2},play(at+minute,2),play(at+2*minute,3,5)],{source:g.id});
 assert.equal((await query([g])).total,3);
 assert.deepEqual(await api.readChallengePlaylogsAfterStart({DB},g.id,at-1),[]);
 assert.equal((await query([d])).total,0);
 const found=await query([a],{q:'%_bEt',songIds:[3]});
 assert.deepEqual(found.items.map(r=>r.song_name),['曲目 #3','Alpha%_Beta']);
 assert.deepEqual(found.items.map(r=>r.level),['WE','14+']);
 assert.deepEqual(found.items.map(r=>r.clear),[null,'clear']);
 assert.deepEqual(found.items[1],{playlogId:null,id:1,level_index:3,song_name:'Alpha%_Beta',level:'14+',score:1000000,
  rank:'ss',full_combo:'alljustice',full_chain:'fullchain2',clear:'clear',play_time:new Date(at).toISOString(),played_at_ms:at,
  time_precision:'minute',is_new_record:true,source_id:g.id,source_provider:'lxns',source_name:'落雪',source_file:true,source_server:'cn'});
 assert.equal((await query([a],{q:'unlisted'})).total,1);
 assert.equal((await query([a],{q:'2'})).total,1);
 assert.equal((await query([a],{q:'Ignored'})).total,0);
 assert.ok((await onDay([b,a])).plays.every(r=>r.source===b.id&&r.file));
 const broken=await addFile('cn',[play(at+3*minute)]);
 await run('UPDATE play_imports SET data=? WHERE id=?',new Uint8Array([1,2,3]),broken.key);
 const warn=console.warn,warnings=[];
 console.warn=(...args)=>warnings.push(args.join(' '));
 try{
  const good=await query([a]);
  assert.equal(good.total,fake.rows.length);
  assert.ok(warnings.some(x=>x.includes(broken.key)));
 }finally{console.warn=warn;}

 await reset();
 for(const s of [a,b,c])await addSync(s,play(),1);
 await addSync(a,play(),2);
 await addSync(b,play(),2);
 assert.deepEqual((await query([a,b,c])).items.map(r=>r.source_id),[b.id,c.id]);
 assert.deepEqual((await activity([a,b,c])).plays.all,{'2025-01-01':2});
 assert.equal((await onDay([a,b,c])).plays.length,2);
 await reset();
 await addFile('cn',[play(at+50000)],{created:50});
 await addFile('cn',[play(at),play(at+minute),play(at+minute,1,2)],{created:10});
 await addSync(a,play(at+minute+1));
 const expected=reference([a]);
 assert.equal(expected.length,3);
 const before=blobs;
 await pages([a],1,expected);
 assert.equal(blobs-before,2);
 assert.deepEqual((await pages([a],2,expected)).map(r=>r.played_at_ms),[at+minute+1,at+minute,at]);

 await reset();
 await addSync(a,play(at+day));
 await addFile('cn',[play(),play(at+minute),play(at+minute,2)]);
 await addFile('',[play(at-day)],{source:d.id,provider:'chusan'});
 const initialBlobs=blobs;
 assert.deepEqual((await activity([a,d])).plays.all,{'2024-12-31':1,'2025-01-01':3,'2025-01-02':1});
 assert.equal(blobs,initialBlobs);
 assert.equal((await query([e])).total,0);
 const separated=reference([a,d]);
 assert.deepEqual(await pages([a,d],2,separated),await pages([a,d],3,separated));
 assert.equal(blobs-initialBlobs,2);
 assert.deepEqual((await query([d])).items.map(r=>[r.source_id,r.source_server,r.source_file]),[[d.id,null,true]]);
 await reset();
 await addSync(e,play());
 assert.deepEqual((await query([e])).items.map(r=>[r.source_file,r.source_server]),[[false,null]]);

 for(const change of [{},{lastPlay:null},{lastPlay:at-1},{counts:{}},{counts:{'1:3':2}},{score:999999},{lv:4},{id:2},{exact:true}]){
  await reset();
  const estimate=play(at,change.id??1,change.lv??3,change.score??1000000,!change.exact);
  await addSync(a,estimate);
  await addFile('cn',[play(at-day)],{counts:{'1:3':1},lastPlay:at,...change});
  const n=Object.keys(change).length?1:0;
  assert.equal((await query([a])).total,1+n);
  assert.equal((await onDay([a])).plays.length,n);
  assert.equal((await api.annualSourceView(env,a,2025)).playTotal,n);
  assert.equal((await activity([a])).plays.a['2025-01-01']||0,n);
 }
 await reset();
 await addFile('cn',[play(at,1,3,1000000,true),play(at,2,3,1000000,true)],{kind:'kept',source:'removed'});
 await addFile('cn',[play(at-day)],{counts:{'1:3':1},lastPlay:at});
 const remaining=(await query([a])).items;
 assert.deepEqual(remaining.map(r=>[r.id,r.time_precision,r.source_file]),[[2,'estimated',false],[1,'minute',true]]);
 assert.equal((await onDay([a])).plays[0].time,null);
 assert.deepEqual((await activity([a])).plays.a,{'2024-12-31':1,'2025-01-01':1});

 await reset();
 const end=Date.UTC(2025,11,31,16);
 await addFile('jp',[play(at-1),play(at),play(at+minute),play(end-1,2),play(end)]);
 await addSync(f,play(at+1));
 const annual=await api.annualSourceView(env,f,2025);
 assert.equal(annual.playTotal,3);
 assert.deepEqual(annual.plays,[[1,3,2],[2,3,1]]);
 assert.deepEqual((await api.annualSourceView(env,f,2023)).plays,[]);
 await addFile('jp',Array.from({length:410},(_,i)=>play(at+day+i*minute,100+i)));
 const top=await api.annualSourceView(env,f,2025);
 assert.equal(top.playTotal,413);assert.equal(top.plays.length,300);
 assert.equal((await onDay([f],'2025-01-02')).plays.length,400);

 for(let round=0;round<200;round++){
  await reset();
  const pool=Array.from({length:12},()=>play(at+(random(5)-2)*minute+random(3)*1000,1+random(3),2+random(2),1000000+random(2)));
  pool.push(play(),play(at+minute),play(at,1,2));
  const pick=()=>pool[random(pool.length)];
  for(const s of sources){
   for(let n=1+random(4);n>0;n--)await addSync(s,{...pick(),estimated:random(4)===0},random(3));
  }
  for(const server of ['cn','cn','rinnet','','','jp']){
   const candidates=[pick(),pick(),pick(),pick(),pick(),...pool.slice(-3)];
   // Export files already collapse equal minute/chart/score keys.
   const entries=candidates.filter((r,i)=>!candidates.slice(0,i).some(x=>x.id===r.id&&x.lv===r.lv&&x.score===r.score&&Math.floor(x.t/minute)===Math.floor(r.t/minute)));
   const counts={};
   for(const r of entries)counts[r.id+':'+r.lv]=(counts[r.id+':'+r.lv]||0)+1;
   await addFile(server,entries,{source:server?null:random(2)?d.id:e.id,counts:random(2)?counts:{},created:random(5)});
  }
  await addFile('cn',[{...pick(),estimated:true},{...pick(),estimated:true}],{kind:'kept',source:'gone'});
  const selected=[a,b,c,d,e,...(random(2)?[f,g]:[])],want=reference(selected);
  const first=await pages(selected,3+random(5),want);
  assert.deepEqual(await pages(selected,10+random(14),want),first,'round '+round);
  const counts=await activity(selected);
  assert.deepEqual(counts.plays.all,daysOf(want),'all '+round);
  for(const s of sources){
   const expected=reference([s]);
   // SQL preserves one source verbatim when there is no applicable import.
   const single=files.some(file=>file.source===s.id||file.server===s.group)?expected:sync.filter(r=>r.source===s);
   assert.deepEqual(counts.plays[s.id]||{},daysOf(single),'source '+s.id+' round '+round);
  }
  const listed=(await onDay(selected)).plays;
  assert.deepEqual(listed.map(r=>[r.time,r.id,r.level_index,r.score]),want.filter(r=>dateOf(r.t)==='2025-01-01').map(r=>[r.estimated?null:r.t,r.id,r.lv,r.score]));
 }
 await reset();
 await addFile('cn',Array.from({length:30000},(_,i)=>play(at+i*minute)));
 await run(`WITH RECURSIVE n(i) AS (VALUES(0) UNION ALL SELECT i+1 FROM n WHERE i<9999)
  INSERT INTO source_playlogs(user_id,source_id,provider,song_id,level_index,score,played_at_ms,dedup_key,created_at)
  SELECT ?,'a','lxns',1,3,1000000,?+i*120000,'perf'||i,? FROM n`,user.id,at,at);
 const cold=await query([a]);
 assert.equal(cold.total,30000);
 const start=performance.now();
 const warm=await query([a],{page:400});
 console.log('play-history-read 30000+10000 warm page including SQLite (ms)',performance.now()-start);
 assert.equal(warm.total,30000);
 assert.equal(warm.items[0].played_at_ms,at+(29999-399*50)*minute);
 // Bound again, a source continues its record of the year in whatever order the two are read.
{
 const old={v:1,since:1,until:5,last:3,syncs:2,region:'cn',rating:{1:1600},scores:{'1:3':[1,0,2,3,0],'2:3':[7,0,4,8,1]}};
 const now={v:1,since:8,until:9,last:12,syncs:1,region:'cn',rating:{1:1590,2:1610},scores:{'1:3':[3,0,9,4,1]}};
 const joined={v:1,since:1,until:9,last:12,syncs:3,region:'cn',rating:{1:1600,2:1610},scores:{'1:3':[1,0,2,3,0,9,4,1],'2:3':[7,0,4,8,1]}};
 assert.deepEqual(api.annualSourceJoin(old,now),joined);
 assert.deepEqual(api.annualSourceJoin(now,old),joined);
}
console.log('PASS play-history-read',seed);
}finally{DB.close();}
