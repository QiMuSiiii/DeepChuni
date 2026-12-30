const PLAY_HISTORY_READY=new WeakSet();
const PLAY_HISTORY_LIMIT=1500000;
async function ensurePlayHistorySchema(env){
 if(PLAY_HISTORY_READY.has(env.DB))return;
 await env.DB.batch([
  env.DB.prepare(`CREATE TABLE IF NOT EXISTS play_imports (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  server TEXT NOT NULL,
  kind TEXT NOT NULL,
  provider TEXT NOT NULL,
  source_id TEXT,
  account TEXT NOT NULL DEFAULT '',
  label TEXT NOT NULL DEFAULT '',
  revision TEXT,
  shift INTEGER NOT NULL DEFAULT 0,
  first_ms INTEGER,
  last_ms INTEGER,
  plays INTEGER NOT NULL,
  marks INTEGER NOT NULL,
  days TEXT NOT NULL,
  bests TEXT,
  data BLOB NOT NULL,
  created_at INTEGER NOT NULL
)`),
  env.DB.prepare(`CREATE INDEX IF NOT EXISTS idx_play_imports_user ON play_imports(user_id,server)`)
 ]);
 PLAY_HISTORY_READY.add(env.DB);
}

const PLAY_HISTORY_MARK={t:0,id:Number.MAX_SAFE_INTEGER,lv:5,sc:1010000,fc:3,ch:3};
const PLAY_HISTORY_PLAY={...PLAY_HISTORY_MARK,cl:6,tr:20,nr:1};
const PLAY_HISTORY_FC=[null,'fullcombo','alljustice','alljusticecritical'];
const PLAY_HISTORY_CLEAR=[null,'failed','clear','hard','brave','absolute','catastrophy'];
function historyInvalid(code='HISTORY_INVALID'){throw new AppError(code==='HISTORY_EMPTY'?'文件里没有带时间的记录':'没有读懂这份文件，没有导入任何内容',400,code);}
function historyCapacity(){throw new AppError('文件里的记录太多，超出单次导入上限（约 15 万条）。没有导入任何内容',413,'IMPORT_CAPACITY');}
function historyConflict(){throw new AppError('数据刚刚有更新，请重新打开页面再试一次',409,'IMPORT_CONFLICT');}
function historyObject(value){return value!==null&&typeof value==='object'&&!Array.isArray(value);}
function historyInt(value,max=Number.MAX_SAFE_INTEGER){return Number.isSafeInteger(value)&&value>=0&&value<=max;}
function historyColumns(spec){return Object.fromEntries(Object.keys(spec).map(k=>[k,[]]));}

function cleanPlayHistory(input){
 if(!historyObject(input))historyInvalid();
 const {format,server,zone,lastPlay}=input,latest=Date.now()+86400000;
 const validTime=t=>historyInt(t,latest)&&t>=Date.UTC(2015,0,1);
 if(!['lxns','rinnet','munet','shironet','chusan'].includes(format)||
    !(server===null||GAME_SERVERS.includes(server))||!['utc','fixed'].includes(zone)||
    !(lastPlay===null||validTime(lastPlay))||!historyObject(input.counts)||!historyObject(input.names))historyInvalid();
 const columns=(raw,spec)=>{
  if(!historyObject(raw)||!Array.isArray(raw.t))historyInvalid();
  const out=historyColumns(spec);
  for(const [key,max] of Object.entries(spec)){
   const values=raw[key];
   if(!Array.isArray(values)||values.length!==raw.t.length)historyInvalid();
   for(let i=0;i<values.length;i++){
    const n=values[i];
    if(key==='t'?(!validTime(n)||(i>0&&n<values[i-1])):!historyInt(n,max))historyInvalid();
   }
   out[key]=values.slice();
  }
  return out;
 };
 const plays=columns(input.plays,PLAY_HISTORY_PLAY),marks=columns(input.marks,PLAY_HISTORY_MARK),counts={},names={};
 for(const k of Object.keys(input.counts).sort()){
  const n=input.counts[k];
  if(!/^(0|[1-9]\d*):[0-5]$/.test(k)||!historyInt(Number(k.slice(0,-2)))||!historyInt(n))historyInvalid();
  counts[k]=n;
 }
 for(const k of Object.keys(input.names).sort()){
  const name=input.names[k];
  if(!/^(0|[1-9]\d*)$/.test(k)||!historyInt(Number(k))||typeof name!=='string'||name.length>160)historyInvalid();
  names[k]=name.replace(/\p{Cc}/gu,'');
 }
 const versions=input.versions??[];
 if(!Array.isArray(versions)||versions.length>CONSTANT_VERSIONS.length||versions.some(v=>!Array.isArray(v)||v.length!==2||!validTime(v[0])||!CONSTANT_VERSIONS.some(k=>k.version===v[1])))historyInvalid();
 if(!plays.t.length&&!marks.t.length)historyInvalid('HISTORY_EMPTY');
 return {format,server,zone,lastPlay,plays,marks,counts,names,...(versions.length?{versions:risingVersions(versions)}:{})};
}

function shiftPlayHistory(doc,hours){
 if(!['utc','fixed'].includes(doc.zone)||!(doc.zone==='utc'?[0,-8,-9]:[0]).includes(hours))historyInvalid();
 if(!hours)return doc;
 const shift=t=>t+hours*3600000;
 return {...doc,lastPlay:doc.lastPlay===null?null:shift(doc.lastPlay),
  plays:{...doc.plays,t:doc.plays.t.map(shift)},marks:{...doc.marks,t:doc.marks.t.map(shift)}};
}

async function readPlayImportBody(request){
 const gzip=request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase()==='application/gzip';
 const limit=gzip?3000000:8000000;
 if(Number(request.headers.get('Content-Length'))>limit)historyCapacity();
 if(!request.body)historyInvalid();
 let exceeded=false;
 const bounded=(stream,max)=>{
  const reader=stream.getReader();
  let bytes=0;
  return new ReadableStream({
   async pull(controller){
    const {done,value}=await reader.read();
    if(done){controller.close();return;}
    bytes+=value.byteLength;
    if(bytes>max){
     exceeded=true;
     reader.cancel().catch(()=>{});
     historyCapacity();
    }
    controller.enqueue(value);
   },
   cancel(reason){return reader.cancel(reason);}
  });
 };
 try{
  let stream=bounded(request.body,limit);
  if(gzip)stream=bounded(stream.pipeThrough(new DecompressionStream('gzip')),32000000);
  return JSON.parse(await new Response(stream).text());
 }catch{
  if(exceeded)historyCapacity();
  historyInvalid();
 }
}

async function encodePlayHistory(doc){
 const delta=a=>a.map((n,i)=>i?n-a[i-1]:n);
 const plays={...doc.plays,t:delta(doc.plays.t)};
 if(plays.ca)plays.ca=delta(plays.ca);
 const jsonText=JSON.stringify({...doc,v:1,plays,marks:{...doc.marks,t:delta(doc.marks.t)}});
 const stream=new Blob([jsonText]).stream().pipeThrough(new CompressionStream('gzip'));
 const data=new Uint8Array(await new Response(stream).arrayBuffer());
 if(data.byteLength>PLAY_HISTORY_LIMIT)historyCapacity();
 return data;
}
async function decodePlayHistory(blob){
 const stream=new Blob([blob instanceof Uint8Array?blob:new Uint8Array(blob)]).stream().pipeThrough(new DecompressionStream('gzip'));
 const doc=await new Response(stream).json();
 if(doc.v!==1)historyInvalid();
 delete doc.v;
 for(const values of [doc.plays.t,doc.marks.t,doc.plays.ca]){
  if(values)for(let i=1;i<values.length;i++)values[i]+=values[i-1];
 }
 return doc;
}

// Callers treat cached columns as read-only. Lists and previews can omit the BLOB.
const PLAY_HISTORY_CACHE=new Map();
let playHistoryCacheSize=0;
export async function readPlayImportDoc(env,row){
 const key=row.id+':'+row.created_at;
 let doc=PLAY_HISTORY_CACHE.get(key);
 if(doc)PLAY_HISTORY_CACHE.delete(key);
 else{
  const data=row.data??(await env.DB.prepare('SELECT data FROM play_imports WHERE id=? AND user_id=? AND created_at=?').bind(row.id,row.user_id,row.created_at).first())?.data;
  if(!data)historyConflict();
  doc=await decodePlayHistory(data);
  if(PLAY_HISTORY_CACHE.has(key))return PLAY_HISTORY_CACHE.get(key);
  playHistoryCacheSize+=doc.plays.t.length+doc.marks.t.length;
 }
 PLAY_HISTORY_CACHE.set(key,doc);
 while(playHistoryCacheSize>400000||PLAY_HISTORY_CACHE.size>64){
  const [old,item]=PLAY_HISTORY_CACHE.entries().next().value;
  PLAY_HISTORY_CACHE.delete(old);
  playHistoryCacheSize-=item.plays.t.length+item.marks.t.length;
 }
 return doc;
}

function playImportReplaces(doc){
 const p=doc.plays,counts=new Map(),scores=new Set();
 for(let i=0;i<p.t.length;i++){
  const key=p.id[i]+':'+p.lv[i];
  counts.set(key,(counts.get(key)||0)+1);
  scores.add(key+':'+p.sc[i]);
 }
 return row=>{
  const key=row.song_id+':'+row.level_index;
  return row.time_precision==='estimated'&&doc.lastPlay!=null&&row.played_at_ms<=doc.lastPlay&&
   counts.get(key)===doc.counts[key]&&scores.has(key+':'+row.score);
 };
}

function historyBests(doc){
 const bests={};
 for(const c of [doc.plays,doc.marks])for(let i=0;i<c.t.length;i++){
  if(c.lv[i]>=5)continue;
  const k=c.id[i]+':'+c.lv[i],prev=bests[k],sc=c.sc[i],fc=c.fc[i];
  if(!prev||sc>prev[0]||(sc===prev[0]&&fc>prev[1]))bests[k]=[sc,fc];
 }
 return bests;
}
function historyDays(times){
 const days={};
 let prev,key;
 for(const t of times){
  const day=Math.floor((t+28800000)/86400000);
  if(day!==prev){prev=day;key=new Date(day*86400000).toISOString().slice(0,10);}
  days[key]=(days[key]||0)+1;
 }
 return days;
}
// Songs of every server: the JP catalogue first, then the CN and removed ones.
async function playImportSongs(env){
 return buildRinnetSongMap(await queryCatalogFor('jp_all',defaultConstantVersion('jp'),env));
}
function historyRecents(doc){
 const rows=[],p=doc.plays;
 for(let i=p.t.length-1;i>=0&&rows.length<50;i--){
  rows.push({id:p.id[i],level_index:p.lv[i],song_name:doc.names[p.id[i]],score:p.sc[i],
   full_combo:PLAY_HISTORY_FC[p.fc[i]],full_chain:FULL_CHAIN_ORDER[p.ch[i]-1],clear:PLAY_HISTORY_CLEAR[p.cl[i]],
   track:p.tr[i],is_new_record:!!p.nr[i],play_time:new Date(p.t[i]).toISOString()});
 }
 return cleanImportRecents305(rows,new Map(Object.entries(doc.names).map(([id,title])=>[Number(id),{title}])),null);
}
async function historyInsert(env,entry,doc){
 const {id,userId,server,kind,provider,sourceId,account='',label,revision=null,shift=0,createdAt}=entry;
 const data=await encodePlayHistory(doc),times=doc.plays.t;
 const days=JSON.stringify(historyDays(times)),bests=kind==='file'?JSON.stringify(historyBests(doc)):null;
 if(data.length+encoder.encode(days).length+encoder.encode(bests||'').length+4096>2000000)historyCapacity();
 const first=times[0]??null,last=times.at(-1)??null;
 if(entry.same){
  return env.DB.prepare(`UPDATE play_imports SET source_id=?,revision=?,label=?,shift=?,first_ms=?,last_ms=?,days=?,bests=?,data=?,created_at=?
   WHERE id=? AND user_id=? AND created_at=?`).bind(sourceId,revision,label,shift,first,last,days,bests,data,createdAt,id,userId,entry.same.created_at);
 }
 return env.DB.prepare(`INSERT INTO play_imports(id,user_id,server,kind,provider,source_id,account,label,revision,shift,
  first_ms,last_ms,plays,marks,days,bests,data,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
  .bind(id,userId,server,kind,provider,sourceId,account,label,revision,shift,first,last,times.length,doc.marks.t.length,days,bests,data,createdAt);
}

function historyMinute(t,id,lv,sc){return Math.floor(t/60000)+':'+id+':'+lv+':'+sc;}
function playImportHits(p,known,hours){
 let hits=0;
 for(let i=0;i<p.t.length;i++)if(known.has(historyMinute(p.t[i]+hours*3600000,p.id[i],p.lv[i],p.sc[i])))hits++;
 return hits;
}
async function playImportPreview(env,entry,sources,rows,known,hasImports){
 const {doc,userId,server,sourceId,id,shift,shiftMatched,same}=entry;
 const p=doc.plays,charts=new Set(),uncertain=new Set(),existing=new Map(),replaces=playImportReplaces(doc);
 const catalogs=[await playImportSongs(env),playlogSongMap()],matched=new Map();
 let unknown=0,replaced=0;
 for(const c of [p,doc.marks])for(let i=0;i<c.t.length;i++){
  const key=c.id[i]+':'+c.lv[i];
  if(!matched.has(key))matched.set(key,catalogs.some(songs=>songs.get(c.id[i])?.difficulties?.some(d=>Number(d.difficulty)===c.lv[i])));
  if(!matched.get(key))unknown++;
  if(c===p)charts.add(key);
 }
 for(const src of sources){
  const row=await env.DB.prepare("SELECT json_extract(payload,'$.scores') scores FROM sources WHERE id=? AND user_id=?").bind(src.id,userId).first();
  for(const r of JSON.parse(row?.scores||'[]')){
   const k=r.id+':'+r.level_index;
   existing.set(k,Math.max(existing.get(k)??-1,r.score));
  }
 }
 const estimated=row=>{
  const k=row.song_id+':'+row.level_index;
  if(replaces(row))replaced++;
  else if(charts.has(k))uncertain.add(k);
 };
 for(const r of rows)if(r.time_precision==='estimated')estimated(r);
 if(hasImports&&(server||sourceId)){
  const imports=await env.DB.prepare(`SELECT id,user_id,created_at FROM play_imports
   WHERE user_id=? AND server=? AND id<>? AND (server<>'' OR source_id=?)`).bind(userId,server,id,sourceId).all();
  for(const row of imports.results){
   const {plays:c}=await readPlayImportDoc(env,row);
   for(let i=0;i<c.t.length;i++){
    if(c.pr?.[i]===2)estimated({song_id:c.id[i],level_index:c.lv[i],score:c.sc[i],played_at_ms:c.t[i],time_precision:'estimated'});
    else known.add(historyMinute(c.t[i],c.id[i],c.lv[i],c.sc[i]));
   }
  }
 }
 const higher=Object.entries(historyBests(doc)).filter(([k,[sc]])=>sc>(existing.get(k)??-1)).length;
 return {ok:true,plays:p.t.length,marks:doc.marks.t.length,unknown,first:p.t[0]??null,last:p.t.at(-1)??null,
  shift,shiftMatched,known:playImportHits(p,known,0),replaced,uncertain:uncertain.size,higher,
  sources:sources.map(s=>({id:s.id,provider:s.provider,file:isFileImportProvider(s.provider)})),
  same:same?{id,shift:same.shift}:null};
}

// Previews must not create tables, backfill recents or write rate-limit counters.
const PLAY_HISTORY_PREVIEWS=new Map();
function playImportPreviewLimit(userId){
 const now=Date.now();
 for(const [id,slot] of PLAY_HISTORY_PREVIEWS)if(slot.until<=now)PLAY_HISTORY_PREVIEWS.delete(id);
 const slot=PLAY_HISTORY_PREVIEWS.get(userId)||{count:0,until:now+900000};
 PLAY_HISTORY_PREVIEWS.set(userId,slot);
 if(++slot.count>60)throw new AppError('操作太频繁，请过几分钟再试',429,'RATE_LIMIT');
}
async function savePlayImport(request,env){
 const user=await session(request,env),userId=user.id,b=await readPlayImportBody(request);
 if(!historyObject(b)||!['history','profile','archive'].includes(b.mode)||
    (b.dryRun!==undefined&&typeof b.dryRun!=='boolean')||typeof b.fileName!=='string')historyInvalid();
 const {mode,dryRun}=b,archive=mode==='history'?null:b.archive;
 if(dryRun)playImportPreviewLimit(userId);
 else await rateAuth(request,env,'import');
 if(mode!=='history'&&(!historyObject(archive)||!Array.isArray(archive.scores)))historyInvalid();
 const raw=cleanPlayHistory(b.history),server=mode==='archive'?'':raw.server;
 if(server===null)historyInvalid();
 let sourceId=archive?.sourceId||null;
 if(sourceId&&typeof sourceId!=='string')historyInvalid();
 // Two files can hold the same plays and different scores, and each can be taken back.
 const id=await hash([userId,server,...(mode==='archive'?[sourceId||'new',JSON.stringify(archive.scores)]:[server]),JSON.stringify(raw)].join('|'));
 if(!dryRun)await ensurePlayHistorySchema(env);
 const tables=new Set((await env.DB.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name IN ('play_imports','source_playlogs')").all()).results.map(r=>r.name));
 const hasImports=tables.has('play_imports');
 const same=hasImports?await env.DB.prepare("SELECT id,shift,source_id,revision,created_at FROM play_imports WHERE user_id=? AND id=?").bind(userId,id).first():null;
 const all=(await env.DB.prepare(`SELECT id,provider,preferences,summary_meta,COALESCE(json_extract(payload,'$.jsonCatalog'),json_extract(payload,'$.meta.jsonCatalog')) jsonCatalog,
  json_extract(payload,'$.meta.importRevision') revision FROM sources WHERE user_id=? AND provider!='manual'`).bind(userId).all()).results;
 if(same?.source_id&&archive&&!sourceId){
  const target=all.find(s=>s.id===same.source_id);
  if(target){sourceId=target.id;archive.sourceId=sourceId;archive.expectedRevision=target.revision;}
 }
 // A history-only retry must not orphan a profile's score snapshot.
 if(same?.source_id&&all.some(s=>s.id===same.source_id)&&same.source_id!==sourceId&&!dryRun)historyConflict();
 const sources=all.filter(s=>server?sourceServer(s)===server:s.id===sourceId);
 const synced=sources.filter(s=>!isFileImportProvider(s.provider));
 if(mode==='profile'&&synced.length)throw new AppError('这个服务器已经绑定了数据源，请选择只补充历史',409,'HAS_SOURCE');
 if(sourceId){
  const target=all.find(s=>s.id===sourceId);
  if(!target)throw new AppError('没有找到要更新的档案',404,'NOT_FOUND');
  if(!isFileImportProvider(target.provider)||(sourceServer(target)&&sourceServer(target)!==server))historyInvalid();
 }
 const auto=raw.zone==='utc'&&b.shift===undefined,known=new Set();
 let shift=b.shift===undefined?0:b.shift,shiftMatched=raw.zone==='fixed',rows=[];
 if((auto||dryRun)&&synced.length&&tables.has('source_playlogs')){
  rows=(await env.DB.prepare(`SELECT song_id,level_index,score,played_at_ms,time_precision FROM source_playlogs
   WHERE user_id=? AND source_id IN (SELECT value FROM json_each(?))`).bind(userId,JSON.stringify(synced.map(s=>s.id))).all()).results;
  for(const r of rows)if(r.time_precision!=='estimated')known.add(historyMinute(r.played_at_ms,r.song_id,r.level_index,r.score));
  if(auto&&known.size){
   const [best,next]=[0,-8,-9].map(h=>({h,n:playImportHits(raw.plays,known,h)})).sort((a,b)=>b.n-a.n);
   if(best.n>=3&&best.n>=next.n*3){shift=best.h;shiftMatched=true;}
  }
 }
 const doc=shiftPlayHistory(raw,shift),label=b.fileName.replace(/\p{Cc}/gu,'').slice(0,120);
 const entry={id,userId,server,kind:'file',provider:doc.format,sourceId,label,shift,shiftMatched,doc,same,sourceIds:all.map(s=>s.id),placed:sourceId&&sourceServer(all.find(s=>s.id===sourceId))||'',
  createdAt:Math.max(Date.now(),(same?.created_at||0)+1)};
 const truncated=b.fileName.length-label.length;
 if(dryRun){
  const preview=await playImportPreview(env,entry,sources,rows,known,hasImports);
  if(archive){
   const {skipped}=await importFileData(request,env,{user,b:archive,entry,dryRun});
   if(skipped)preview.skipped=skipped;
  }else await encodePlayHistory(doc);
  return {...preview,...(truncated?{truncated}:{})};
 }
 // Private-server files have no titles. They are kept with the plays, so reading them needs no catalogue.
 const songs=await playImportSongs(env);
 for(const c of [doc.plays,doc.marks])for(const songId of c.id)doc.names[songId]||=songs.get(songId)?.title;
 let source=null;
 if(archive){
  source=await importFileData(request,env,{user,b:archive,entry});
  await source79Success(source.sourceId,source,env,true);
 }else{
  const write=await historyInsert(env,entry,doc);
  try{if(!(await write.run()).meta.changes)historyConflict();}
  catch(e){
   if(String(e.message).includes('UNIQUE constraint failed: play_imports.id'))historyConflict();
   throw e;
  }
 }
 return {ok:true,importId:id,plays:doc.plays.t.length,marks:doc.marks.t.length,duplicate:!!same,source,...(truncated?{truncated}:{})};
}

async function listPlayImports(env,userId){
 await ensurePlayHistorySchema(env);
 await ensurePlaylogsSchema(env);
 const imports=(await env.DB.prepare(`SELECT id,server,kind,provider,source_id AS sourceId,label,first_ms AS first,
  last_ms AS last,plays,marks,shift,created_at AS createdAt FROM play_imports WHERE user_id=? AND (kind='file' OR plays>0) ORDER BY created_at DESC,id`).bind(userId).all()).results;
 const counts=await env.DB.prepare(`SELECT s.id,count(p.id) n FROM sources s LEFT JOIN source_playlogs p ON p.source_id=s.id
  WHERE s.user_id=? AND s.provider!='manual' GROUP BY s.id`).bind(userId).all();
 return {imports,sources:Object.fromEntries(counts.results.map(s=>[s.id,s.n]))};
}

// D1 batches roll back on errors, but a stale conditional UPDATE is a successful no-op.
// The NOT NULL constraint turns a failed compare-and-swap into a batch rollback.
async function playImportBatch(env,writes,required=1){
 const ops=[];
 for(const write of writes){
  ops.push(write);
  if(required-- > 0)ops.push(env.DB.prepare('INSERT INTO play_imports(id) SELECT NULL WHERE changes()<>1'));
 }
 try{return await env.DB.batch(ops);}
 catch(e){
  if(/NOT NULL constraint failed: play_imports.(?:user_id|id)|UNIQUE constraint failed: play_imports.id/.test(e.message))historyConflict();
  throw e;
 }
}
const PLAY_HISTORY_PRECISION=['minute','exact','estimated'];
function keptPlayKey(p,i,track){
 const song=p.id[i]+':'+p.lv[i]+':'+p.sc[i];
 return p.pr[i]===2?'e:'+p.t[i]+':'+p.sq[i]+':'+song:'d:'+p.t[i]+':'+song+':'+(track??'');
}
function keptPlayDoc(source){
 return {format:source.provider,server:sourceServer(source),zone:'fixed',lastPlay:null,
  plays:historyColumns({...PLAY_HISTORY_PLAY,pr:0,sq:0,ca:0,dk:0}),marks:historyColumns(PLAY_HISTORY_MARK),
  names:{},counts:{},levels:{},extra:{}};
}
// Store display text independently of the live catalog. Only exceptions need per-row text.
function keptPlayFields(doc,i){
 const p=doc.plays;
 return {provider:doc.format,song_name:doc.names[p.id[i]],level:doc.levels[p.id[i]+':'+p.lv[i]],
  rank:playlogRankOf(p.sc[i]),full_combo:PLAY_HISTORY_FC[p.fc[i]],full_chain:FULL_CHAIN_ORDER[p.ch[i]-1]||null,
  clear:PLAY_HISTORY_CLEAR[p.cl[i]],play_time:new Date(p.t[i]).toISOString(),track:p.tr[i]||null,
  time_precision:PLAY_HISTORY_PRECISION[p.pr[i]]};
}
function appendKeptPlay(doc,r){
 const p=doc.plays,i=p.t.length;
 doc.names[r.song_id]??=r.song_name;
 doc.levels[r.song_id+':'+r.level_index]??=r.level;
 doc.lastPlay=r.played_at_ms;
 p.t.push(r.played_at_ms);
 p.id.push(r.song_id);
 p.lv.push(r.level_index);
 p.sc.push(r.score);
 p.fc.push(Math.max(0,PLAY_HISTORY_FC.indexOf(r.full_combo)));
 p.ch.push(chainRank(r.full_chain));
 p.cl.push(Math.max(0,PLAY_HISTORY_CLEAR.indexOf(r.clear)));
 p.tr.push(r.track??0);
 p.nr.push(r.is_new_record);
 p.pr.push(Math.max(0,PLAY_HISTORY_PRECISION.indexOf(r.time_precision)));
 p.sq.push(r.seq_order);
 p.ca.push(r.created_at);
 p.dk.push(r.dedup_key===keptPlayKey(p,i,r.track)?0:r.dedup_key);
 for(const [key,value] of Object.entries(keptPlayFields(doc,i))){
  if(value!==r[key])(doc.extra[i]??={})[key]=r[key];
 }
}
function keptPlayRow(doc,i){
 const p=doc.plays,fields={...keptPlayFields(doc,i),...doc.extra[i]};
 return {...fields,song_id:p.id[i],level_index:p.lv[i],score:p.sc[i],played_at_ms:p.t[i],is_new_record:p.nr[i],
  seq_order:p.sq[i],created_at:p.ca[i],dedup_key:p.dk[i]===0?keptPlayKey(p,i,fields.track):p.dk[i]};
}
async function keptPlayWrites(env,source,payload,total){
 const writes=[],entry={userId:source.user_id,server:sourceServer(source)||'',kind:'kept',provider:source.provider,
  sourceId:source.id,account:source.friend_code||'',label:payload.player?.name||'',createdAt:Date.now()};
 const pack=async doc=>{
  try{writes.push(await historyInsert(env,{...entry,id:crypto.randomUUID()},doc));}
  catch(e){
   if(e.code!=='IMPORT_CAPACITY'||doc.plays.t.length<2)throw e;
   const mid=Math.floor(doc.plays.t.length/2);
   for(const [start,end] of [[0,mid],[mid,doc.plays.t.length]]){
    const part=keptPlayDoc(source);
    for(let i=start;i<end;i++)appendKeptPlay(part,keptPlayRow(doc,i));
    await pack(part);
   }
  }
 };
 const doc=keptPlayDoc(source);
 let seen=0,cursor=null;
 while(seen<total){
  const after=cursor?' AND (played_at_ms,seq_order,id)>(?,?,?)':'';
  const rows=(await env.DB.prepare(`SELECT * FROM source_playlogs WHERE source_id=? AND user_id=?${after}
   ORDER BY played_at_ms,seq_order,id LIMIT 2000`).bind(source.id,source.user_id,...(cursor||[])).all()).results;
  if(!rows.length)historyConflict();
  for(const r of rows)appendKeptPlay(doc,r);
  seen+=rows.length;
  const last=rows.at(-1);
  cursor=[last.played_at_ms,last.seq_order,last.id];
 }
 if(seen!==total)historyConflict();
 // Without plays it is still what finds the yearly record again, when the account is bound anew or deleted.
 if(seen||!isFileImportProvider(source.provider)&&await env.DB.prepare('SELECT 1 FROM source_snapshots WHERE source_id=? LIMIT 1').bind(source.id).first())await pack(doc);
 return writes;
}

function historyGrowthDelete(env,userId,ids){
 return env.DB.prepare(`UPDATE qq_bot_contexts149 SET spec=(
  SELECT json_group_array(json(j.value)) FROM json_each(spec) j
  WHERE COALESCE(json_extract(j.value,'$.sourceId'),'') NOT IN (SELECT value FROM json_each(?))
 ) WHERE qq_id=?`).bind(JSON.stringify(ids),GROWTH_ARCH238_PREFIX+userId);
}
async function playImportEraseUser(env,userId){
 const rows=await env.DB.prepare("SELECT DISTINCT source_id FROM play_imports WHERE user_id=? AND source_id IS NOT NULL").bind(userId).all();
 const archived=await readUserGrowthArchive238(userId,env);
 const ids=new Set([...rows.results.map(r=>r.source_id),...archived.map(r=>r.sourceId).filter(Boolean)]);
 return [annualForget(env,[...ids].flatMap(id=>annualKeys(ANNUAL_SOURCE_PREFIX,id))),
  env.DB.prepare('DELETE FROM play_imports WHERE user_id=?').bind(userId)];
}

async function deleteHistorySource(env,user,source,purge,remove=null){
 const userId=user.id,id=source.id,payload=JSON.parse(source.payload);
 if(!source.summary_meta)source={...source,jsonCatalog:payload.jsonCatalog||payload.meta?.jsonCatalog};
 await ensurePlayHistorySchema(env);
 await ensurePlaylogsSchema(env);
 if(!purge){
  // A sync that has just saved its scores is still writing its plays.
  const wait=source.synced_at+3000-Date.now();
  if(wait>0)await new Promise(resolve=>setTimeout(resolve,Math.min(wait,3000)));
  await ensureSourcePlaylogsBackfilled(env,source,userId);
 }
 const {n,maxId}=await env.DB.prepare('SELECT count(*) n,COALESCE(max(id),0) maxId FROM source_playlogs WHERE source_id=? AND user_id=?').bind(id,userId).first();
 if(!purge&&!n&&!payload.meta?.playHistory&&Array.isArray(payload.recents)&&payload.recents.some(r=>playlogNormalizeItem(r,null)))historyConflict();
 let settled=null;
 const writes=[env.DB.prepare(`DELETE FROM sources WHERE id=? AND user_id=? AND synced_at=? AND payload=? AND preferences=?
  AND (SELECT count(*) FROM source_playlogs WHERE source_id=?)=?
  AND COALESCE((SELECT max(id) FROM source_playlogs WHERE source_id=?),0)=?`)
  .bind(id,userId,source.synced_at,source.payload,source.preferences,id,n,id,maxId)];
 let removed=n;
 if(remove)writes.push(remove);
 if(!purge||remove)writes.push(...await manualScoresOfSource(user,source,env));
 if(purge){
  const matches=`user_id=? AND ((kind='file' AND source_id=?) OR (kind='kept' AND provider=? AND account=?))`;
  const args=[userId,id,source.provider,source.friend_code];
  const rows=(await env.DB.prepare('SELECT source_id,plays FROM play_imports WHERE '+matches).bind(...args).all()).results;
  const ids=new Set([id]);
  for(const r of rows){removed+=r.plays;ids.add(r.source_id);}
  const archived=await readUserGrowthArchive238(userId,env);
  for(const r of archived)if(source.friend_code&&r.provider===source.provider&&r.account===source.friend_code&&r.sourceId)ids.add(r.sourceId);
  writes.push(env.DB.prepare('DELETE FROM play_imports WHERE '+matches).bind(...args),
   annualForget(env,[...ids].flatMap(s=>annualKeys(ANNUAL_SOURCE_PREFIX,s))),historyGrowthDelete(env,userId,[...ids]));
 }else{
  // A file cannot be bound again, so nothing would find its yearly record any more.
  settled=isFileImportProvider(source.provider)?{ops:[annualForgetSource(env,id)],years:null}:await annualSourceSettle(env,id);
  writes.push(...await keptPlayWrites(env,source,payload,n),...settled.ops);
  writes.push(env.DB.prepare("UPDATE play_imports SET source_id=NULL,bests=NULL WHERE user_id=? AND kind='file' AND source_id=? AND server<>''").bind(userId,id));
 }
 if(typeof preserveSourceCollectionsBeforeDelete==='function')await preserveSourceCollectionsBeforeDelete(env,userId,source);
 if(!purge)await archiveSourceSnapshots238(userId,id,source.provider,env,settled.years);
 await playImportBatch(env,writes,remove?2:1);
 const fallbackId=await resolveUserActiveSourceId(userId,env);
 await setActiveSourceAndSyncSample(user,fallbackId,env).catch(()=>{});
 return purge?{ok:true,removed}:{ok:true,kept:n};
}

function keptPlayRestoreInsert(env,sourceId,userId,values){
 const keys=['provider','song_id','level_index','song_name','level','score','rank','full_combo','full_chain','clear',
  'play_time','played_at_ms','track','is_new_record','time_precision','seq_order','dedup_key','created_at'];
 return env.DB.prepare(`INSERT OR IGNORE INTO source_playlogs(source_id,user_id,${keys.join(',')})
  SELECT ?,?,${keys.map(k=>"json_extract(value,'$."+k+"')").join(',')} FROM json_each(?)`)
  .bind(sourceId,userId,'['+values.join(',')+']');
}

async function restoreKeptPlays(env,{userId,sourceId,provider,account}){
 if(!account||!String(account).trim())return;
 await ensurePlayHistorySchema(env);
 const rows=(await env.DB.prepare(`SELECT id,user_id,source_id,created_at FROM play_imports
  WHERE user_id=? AND kind='kept' AND provider=? AND account=? ORDER BY first_ms,rowid`)
  .bind(userId,provider,account).all()).results;
 const oldIds=new Set(rows.map(r=>r.source_id));
 // A source without any plays has no kept row, but its archived snapshots identify it.
 for(const item of await readUserGrowthArchive238(userId,env)){
  if(item.provider===provider&&item.account===account&&item.sourceId&&item.sourceId!==sourceId)oldIds.add(item.sourceId);
 }
 if(!oldIds.size)return;
 await ensurePlaylogsSchema(env);
 const owner=await env.DB.prepare('SELECT id FROM sources WHERE id=? AND user_id=? AND provider=? AND friend_code=?').bind(sourceId,userId,provider,account).first();
 if(!owner)historyConflict();
 const writes=[];
 // Only inserts are flushed early. Until the final commit, all chunks remain replayable.
 for(const row of rows){
  if(writes.length>=8)await env.DB.batch(writes.splice(0));
  const doc=await readPlayImportDoc(env,row);
  let values=[],size=0;
  for(let i=0;i<doc.plays.t.length;i++){
   const value=JSON.stringify(keptPlayRow(doc,i));
   values.push(value);
   size+=encoder.encode(value).length+1;
   if(size>=500000||i===doc.plays.t.length-1){
    writes.push(keptPlayRestoreInsert(env,sourceId,userId,values));
    values=[];size=0;
    if(writes.length>=8&&i<doc.plays.t.length-1)await env.DB.batch(writes.splice(0));
   }
  }
 }
 oldIds.delete(sourceId);
 const {puts,drops}=await annualSourceMove(env,oldIds,sourceId);
 writes.push(...drops);
 if(rows.length)writes.push(env.DB.prepare("DELETE FROM play_imports WHERE user_id=? AND kind='kept' AND id IN (SELECT value FROM json_each(?))")
  .bind(userId,JSON.stringify(rows.map(r=>r.id))));
 if(puts.length||writes.length)await playImportBatch(env,[...puts,...writes],puts.length);
}

// The source is bound by now. What fails here is taken up again by its next sync.
async function resumeKeptPlays(env,entry){
 try{await restoreKeptPlays(env,entry);}
 catch(e){console.warn('playlogs.restore_failed',e?.message||e);}
}

// Kept plays that could not be taken over when the account was bound again.
async function resumeKeptPlaysOf(env,source,userId){
 if(source.friend_code&&await env.DB.prepare("SELECT 1 FROM play_imports WHERE user_id=? AND kind='kept' AND provider=? AND account=? LIMIT 1").bind(userId,source.provider,source.friend_code).first().catch(()=>null))await resumeKeptPlays(env,{userId,sourceId:source.id,provider:source.provider,account:source.friend_code});
}

// `undo`: for an archive that is older than these imports, what it held before the first of them.
async function rebuildPlayImportSource(env,source,rows,remove,undo=null){
 const base=undo&&JSON.parse(await readFileImportUndo(undo)),payload=base||JSON.parse(source.payload),now=Date.now();
 let scores=base?.scores||[],characters=base?.characters,player=base?.player,recents=[],latest,previousCount=0,gameVersion=base?.meta?.gameVersion||0;
 for(const row of rows){
  latest=await readPlayImportDoc(env,row);
  previousCount=scores.length;
  scores=mergeFileScores(scores,latest.archive.scores);
  player={...player,...latest.archive.player};
  characters=mergeOwnedCharacters137(characters,latest.archive.characters,player);
  if(latest.plays.t.length)recents=historyRecents(latest);
  gameVersion=Math.max(gameVersion,latest.versions?.at(-1)[1]||0);
 }
 const {format,region}=latest.archive,provider=['json','chunilib-json'].includes(format)?'json':'csv';
 const readAt=new Date(now).toISOString();
 const meta={provider:provider==='json'?'JSON 导入':'CSV 导入',fileImport:true,playHistory:true,fromImports:!base,
  importFormat:format,jsonCatalog:region,version:region==='cn'?versionOf(env):defaultConstantVersion('jp'),
  readAt,importRevision:crypto.randomUUID(),importedCount:latest.archive.scores.length,previousCount,skipped:0,warnings:[],
  ...(player.net?.lastPlay?{playerUploadedAt:player.net.lastPlay}:{}),
  ...(recents.length?{recentsStatus:'ready',recentsReadAt:readAt}:{}),...(gameVersion?{gameVersion}:{})};
 Object.assign(payload,{player,scores,recents,characters:characters.length?characters:undefined,jsonCatalog:region,meta});
 const avatar=matchAvatarByCharacterId(payload);
 if(avatar)meta.characterAvatar={characterId:extractPlayerCharacterId(payload),matched:true,avatarId:avatar.id,avatarName:avatar.name};
 if(provider==='json'||region!=='cn'){
  const rating=await computeMateB50Rating107(scores,JSON.parse(source.preferences||'{}'),env);
  if(Number.isFinite(rating))payload.player.rating=meta.mateRating=rating;
 }
 const serialized=JSON.stringify(payload);
 const credentials=await seal({mode:provider,...(base?{undo:{...undo,revision:meta.importRevision,imports:rows.map(r=>r.id)}}:{})},env);
 assertFileImportRowBudget(serialized,credentials,source.preferences);
 const summary=sourceSummaryMetaJSON(provider,provider,source.id,payload);
 const eligible=sourceSampleEligible(provider,provider,payload,source.source_tag||'cn_arcade');
 await playImportBatch(env,[env.DB.prepare(`UPDATE sources SET provider=?,mode=?,payload=?,summary_meta=?,credentials=?,sample_eligible=?,synced_at=?
  WHERE id=? AND user_id=? AND payload=? AND synced_at=?`)
  .bind(provider,provider,serialized,summary,credentials,eligible,now,source.id,source.user_id,source.payload,source.synced_at),remove],2);
 await syncSourceLeaderboardCharts107(source.id,scores,now,env).catch(()=>{});
 await source79Snapshot(source.id,payload,env,true).catch(()=>{});
}

async function deletePlayImport(request,env,user,id){
 await ensurePlayHistorySchema(env);
 const row=await env.DB.prepare('SELECT kind,source_id,plays,revision,created_at FROM play_imports WHERE user_id=? AND id=?').bind(user.id,id).first();
 if(!row)throw new AppError('没有找到这次导入，可能已经撤销',404,'NOT_FOUND');
 const remove=env.DB.prepare('DELETE FROM play_imports WHERE user_id=? AND id=? AND created_at=?').bind(user.id,id,row.created_at);
 const result={ok:true,removed:row.plays,sourceDeleted:false,source:null};
 const sid=row.source_id;
 if(row.kind==='kept'){
  await playImportBatch(env,[remove,annualForgetSource(env,sid),historyGrowthDelete(env,user.id,[sid])]);
  return result;
 }
 const source=sid?await env.DB.prepare('SELECT * FROM sources WHERE user_id=? AND id=?').bind(user.id,sid).first():null;
 const meta=source?JSON.parse(source.payload).meta:null;
 const remaining=source?(await env.DB.prepare(`SELECT id,user_id,created_at FROM play_imports
  WHERE user_id=? AND source_id=? AND kind='file' AND id<>? ORDER BY created_at,rowid`).bind(user.id,sid,id).all()).results:[];
 if(meta?.fromImports){
  if(!remaining.length){
   await deleteHistorySource(env,user,source,true,remove);
   return {...result,sourceDeleted:true};
  }
  await rebuildPlayImportSource(env,source,remaining,remove);
 }else if(source){
  // Another kind of update since then made these scores part of the archive. Only the history can still be taken back.
  const {undo}=await unseal(source.credentials,env),imports=undo?.imports||[];
  if(undo?.revision!==meta.importRevision||!imports.includes(id)){
   if(!(await remove.run()).meta.changes)historyConflict();
   return result;
  }
  const others=remaining.filter(r=>imports.includes(r.id));
  if(others.length)await rebuildPlayImportSource(env,source,others,remove,undo);
  else await undoFileImport(request,env,sid,{user,revision:undo.revision,remove});
 }else{
  if(!(await remove.run()).meta.changes)historyConflict();
  return result;
 }
 return {...result,source:historySourceView(await ownedSource(sid,user,env))};
}

// When a file was last added to each server without being a source itself. Those that are one have a time of their own.
async function playImportTimes(env,userId){
 const {results}=await env.DB.prepare("SELECT server,MAX(created_at) at FROM play_imports WHERE user_id=? AND kind='file' AND source_id IS NULL AND server<>'' GROUP BY server").bind(userId).all();
 return Object.fromEntries(results.map(r=>[r.server,r.at]));
}
// Reading must not create the table.
async function historyReadImports(env,userId,daily=false){
 try{
  return (await env.DB.prepare(`SELECT id,user_id,source_id,server,kind,provider,created_at,first_ms,last_ms,plays${daily?',days':''}
   FROM play_imports WHERE user_id=? AND plays>0 ORDER BY created_at,id`).bind(userId).all()).results;
 }catch(e){
  if(/no such table: (?:main\.)?play_imports/i.test(e.message))return [];
  throw e;
 }
}
function historyScope(sources,imports){
 const groups=new Map(),owners=new Map();
 for(const s of sources){
  const group=sourceServer(s)||':'+s.id;
  groups.set(s.id,group);
  if(!owners.has(group))owners.set(group,s.id);
 }
 const files=[];
 for(const row of imports){
  if(!(row.server&&owners.has(row.server))&&!groups.has(row.source_id))continue;
  const group=row.server||':'+row.source_id;
  files.push({row,group,owner:owners.get(group)||row.source_id});
 }
 return {groups,owners,files};
}

async function historySyncRows(env,where,params){
 return (await env.DB.prepare(`SELECT id,source_id,song_id,level_index,score,played_at_ms,seq_order,time_precision
  FROM source_playlogs WHERE ${where} ORDER BY played_at_ms DESC,seq_order DESC,id DESC`).bind(...params).all()).results;
}
function historyTitle(doc,id){
 return playlogSongMap().get(id)?.title||doc.names?.[id]||'曲目 #'+id;
}
function historyLowerBound(times,t){
 let lo=0,hi=times.length;
 while(lo<hi){
  const mid=(lo+hi)>>>1;
  if(times[mid]<t)lo=mid+1;
  else hi=mid;
 }
 return lo;
}
async function historyLoad(env,file){
 if(file.doc!==undefined)return file.doc;
 try{
  const doc=await readPlayImportDoc(env,file.row);
  if(!Object.keys(PLAY_HISTORY_PLAY).every(k=>Array.isArray(doc.plays[k])&&doc.plays[k].length===file.row.plays))throw new Error('HISTORY_INVALID');
  return file.doc=doc;
 }catch{
  console.warn('playlogs.import_read_failed',file.row.id);
  return file.doc=null;
 }
}

// A day with just one file can use its stored count. Kept estimates may
// still be superseded by a file whose own plays fall on other days.
function historyDailyPlan(sync,files){
 const occupied=new Set(),overlap=new Set(),dayOf=t=>Math.floor((t+288e5)/864e5);
 for(const r of sync)occupied.add(dayOf(r.played_at_ms));
 for(const file of files){
  file.days=Object.entries(JSON.parse(file.row.days)).map(([day,n])=>[Date.parse(day)/864e5,n]);
  const checkKept=file.row.kind==='kept'&&files.some(f=>f.group===file.group&&f.row.kind==='file');
  for(const [day] of file.days){
   if(occupied.has(day)||checkKept)overlap.add(day);
   occupied.add(day);
  }
 }
 return overlap;
}

// Walk the sorted inputs in winner order. Keep only integer positions for
// pagination; merge the surviving streams by time after resolving duplicates.
async function historyMerge(env,{groups,files},sync,{start=0,end=Infinity,offset=0,limit=0,match,visit,daily}={}){
 const overlap=daily?historyDailyPlan(sync,files):null;
 const estimates=new Set();
 for(const r of sync)if(r.time_precision==='estimated')estimates.add(groups.get(r.source_id));
 const streams=[],loaded=[];
 for(const file of files){
  const {row}=file;
  file.inRange=row.last_ms>=start&&row.first_ms<end&&(!daily||file.days.some(([day])=>overlap.has(day)));
  if(row.kind!=='kept'||!file.inRange)continue;
  const doc=await historyLoad(env,file);
  if(doc?.plays.pr?.includes(2))estimates.add(file.group);
 }
 const replacements=new Map();
 for(const file of files){
  const replace=file.row.kind==='file'&&estimates.has(file.group);
  if(file.inRange||replace){
   const doc=await historyLoad(env,file);
   if(!doc)continue;
   if(replace&&doc.lastPlay!=null){
    if(!replacements.has(file.group))replacements.set(file.group,[]);
    replacements.get(file.group).push(playImportReplaces(doc));
   }
   if(file.inRange)loaded.push(file);
  }
  if(daily)for(const [day,n] of file.days)if(!overlap.has(day))daily(day,n);
 }
 const seen=new Map();
 let total=0;
 const accept=(group,t,id,lv,score,estimated)=>{
  if(estimated){
   const tests=replacements.get(group);
   if(!tests)return true;
   const r={song_id:id,level_index:lv,score,played_at_ms:t,time_precision:'estimated'};
   return !tests.some(test=>test(r));
  }
  let songs=seen.get(group);
  if(!songs)seen.set(group,songs=new Map());
  let keys=songs.get(id);
  if(!keys)songs.set(id,keys=new Set());
  // Pack minute, difficulty and score independently of the (possibly large) song id.
  const packed=(Math.floor(t/60000)*6+lv)*1010001+score;
  const key=Number.isSafeInteger(packed)?packed:historyMinute(t,id,lv,score);
  if(keys.has(key))return false;
  keys.add(key);
  return true;
 };
 const record=(indices,i,t,id,lv)=>{
  total++;
  if(limit&&indices.length<offset+limit)indices.push(i);
  if(visit)visit(id,lv);
  if(daily)daily(Math.floor((t+288e5)/864e5),1);
 };
 const indices=[];
 for(let i=0;i<sync.length;i++){
  const r=sync[i],t=r.played_at_ms;
  if(t>=start&&t<end&&accept(groups.get(r.source_id),t,r.song_id,r.level_index,r.score,r.time_precision==='estimated')){
   record(indices,i,t,r.song_id,r.level_index);
  }
 }
 if(indices.length)streams.push({indices,pos:0,time:i=>sync[i].played_at_ms});
 for(const file of loaded){
  const {doc,group}=file,p=doc.plays,indices=[];
  const lo=historyLowerBound(p.t,start),hi=historyLowerBound(p.t,end);
  for(let i=hi-1;i>=lo;i--){
   const t=p.t[i],id=p.id[i],lv=p.lv[i];
   if(daily&&!overlap.has(Math.floor((t+288e5)/864e5)))continue;
   if(match&&!match(id,doc))continue;
   if(accept(group,t,id,lv,p.sc[i],p.pr?.[i]===2))record(indices,i,t,id,lv);
  }
  if(indices.length)streams.push({indices,pos:0,time:i=>p.t[i],file});
 }
 const page=[];
 for(let n=0;limit&&n<Math.min(total,offset+limit);n++){
  let next=null,latest=-Infinity;
  for(const stream of streams){
   const t=stream.time(stream.indices[stream.pos]);
   if(t>latest){next=stream;latest=t;}
  }
  const i=next.indices[next.pos++];
  if(n>=offset)page.push(next.file?{file:next.file,i}:sync[i]);
  if(next.pos===next.indices.length)streams.splice(streams.indexOf(next),1);
 }
 return {page,total};
}

async function historyPage(env,userId,page){
 const ids=page.filter(r=>!r.file).map(r=>r.id);
 const rows=ids.length?(await env.DB.prepare(`SELECT id,source_id,provider,song_id,level_index,song_name,level,score,rank,
  full_combo,full_chain,clear,play_time,played_at_ms,track,is_new_record,time_precision,seq_order
  FROM source_playlogs WHERE user_id=? AND id IN (SELECT value FROM json_each(?))`).bind(userId,JSON.stringify(ids)).all()).results:[];
 const full=new Map(rows.map(r=>[r.id,r]));
 return page.map(r=>{
  if(!r.file)return full.get(r.id);
  const {file:{row,doc,owner},i}=r,p=doc.plays,id=p.id[i],lv=p.lv[i];
  const level=playlogSongMap().get(id)?.difficulties?.find(d=>Number(d.difficulty)===lv)?.level;
  return {id:null,source_id:row.source_id||'import:'+row.id,owner,provider:row.provider,source_server:row.server||null,
   source_file:row.kind==='file',song_id:id,level_index:lv,song_name:historyTitle(doc,id),level:level||(lv===5?'WE':''),
   score:p.sc[i],rank:playlogRankOf(p.sc[i]),full_combo:PLAY_HISTORY_FC[p.fc[i]],full_chain:FULL_CHAIN_ORDER[p.ch[i]-1]||null,
   clear:PLAY_HISTORY_CLEAR[p.cl[i]],play_time:new Date(p.t[i]).toISOString(),played_at_ms:p.t[i],
   time_precision:p.pr?.[i]===2?'estimated':'minute',is_new_record:p.nr[i]};
 }).filter(Boolean);
}
