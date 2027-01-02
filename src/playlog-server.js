// DeepChuni Permanent Playlog Archive (`source_playlogs`)
// - Archives dated recents (LXNS, Direct CHUNITHM-NET, JSON/CSV imports) with exact/minute precision & dedup
// - Stitches undated private-server recents (RinNET / ShiroNet / MuNET) via sequence-overlap estimation
// - Serves paginated single-source & cross-source merged playlog queries with search & on-demand backfill
// - Feeds strictly post-start chronological playlogs to the Challenge consecutive-window evaluator

const PLAYLOGS_SCHEMA_READY=new WeakSet();
const PLAYLOG_PROVIDER_LABELS={
 direct:'直连',
 lxns:'落雪',
 fish:'水鱼',
 rinnet:'RinNET',
 shironet:'ShiroNet',
 munet:'MuNET',
 json:'JSON',
 csv:'CSV'
};
const PLAYLOG_VALID_CLEARS=new Set(['failed','clear','hard','brave','absolute','catastrophy']);
const PLAYLOG_VALID_COMBOS=new Set(['fullcombo','alljustice','alljusticecritical']);
const PLAYLOG_VALID_CHAINS=new Set(['fullchain','fullchain2','fullchainrainbow']);
const PLAYLOG_BATCH_SIZE=40;
let playlogSongMapRef=null,playlogSongMapCache=null;

async function ensurePlaylogsSchema(env){
 if(!env?.DB)return;
 if(PLAYLOGS_SCHEMA_READY.has(env.DB))return;
 const stmts=[
  `CREATE TABLE IF NOT EXISTS source_playlogs (
   id INTEGER PRIMARY KEY AUTOINCREMENT,
   source_id TEXT NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
   user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
   provider TEXT NOT NULL DEFAULT '',
   song_id INTEGER NOT NULL,
   level_index INTEGER NOT NULL,
   song_name TEXT NOT NULL DEFAULT '',
   level TEXT NOT NULL DEFAULT '',
   score INTEGER NOT NULL,
   rank TEXT NOT NULL DEFAULT '',
   full_combo TEXT,
   full_chain TEXT,
   clear TEXT,
   play_time TEXT,
   played_at_ms INTEGER NOT NULL DEFAULT 0,
   track INTEGER,
   is_new_record INTEGER NOT NULL DEFAULT 0,
   time_precision TEXT NOT NULL DEFAULT 'minute',
   seq_order INTEGER NOT NULL DEFAULT 0,
   dedup_key TEXT NOT NULL,
   created_at INTEGER NOT NULL,
   UNIQUE(source_id, dedup_key)
  )`,
  `CREATE INDEX IF NOT EXISTS idx_source_playlogs_source_time ON source_playlogs(source_id, played_at_ms DESC, seq_order DESC, id DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_source_playlogs_user_time ON source_playlogs(user_id, played_at_ms DESC, seq_order DESC, id DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_source_playlogs_user_song ON source_playlogs(user_id, song_id, level_index, played_at_ms DESC)`
 ];
 await env.DB.batch(stmts.map(sql=>env.DB.prepare(sql)));
 PLAYLOGS_SCHEMA_READY.add(env.DB);
}

function playlogSongMap(){
 const ref=typeof CATALOG==='object'?CATALOG:null;
 if(playlogSongMapCache&&playlogSongMapRef===ref)return playlogSongMapCache;
 const map=new Map();
 const add=list=>{
  if(!Array.isArray(list))return;
  for(const s of list){
   const id=Number(s?.id);
   if(Number.isSafeInteger(id)&&id>=0&&!map.has(id))map.set(id,s);
  }
 };
 add(ref?.songs);
 if(typeof DELETED_SONGS_JP==='object')add(DELETED_SONGS_JP?.songs);
 playlogSongMapRef=ref;
 playlogSongMapCache=map;
 return map;
}

function playlogRankOf(score){
 return [['sssp',1009000],['sss',1007500],['ssp',1005000],['ss',1000000],['sp',990000],['s',975000],['aaa',950000],['aa',925000],['a',900000],['bbb',800000],['bb',700000],['b',600000],['c',500000],['d',0]].find(x=>score>=x[1])?.[0]||'d';
}

function playlogTzOffsetForRegion(region='cn'){
 const r=String(region||'cn').trim().toLowerCase();
 if(r==='jp'||r==='jp_all'||r==='intl'||r==='intl_all'||
    r.includes('jp')||r.includes('intl')||r.includes('日服')||r.includes('国际')||
    r.includes('rinnet')||r.includes('shironet')||r.includes('munet')){
  return '+09:00';
 }
 return '+08:00';
}

function parsePlaylogTimeMs(raw,region='cn'){
 const none={ms:0,iso:null,precision:'none'};
 if(raw==null||raw===''||typeof raw==='boolean')return none;
 const finish=ms=>{
  if(!Number.isFinite(ms)||ms<=0||ms>8.64e15)return none;
  const rounded=Math.round(ms);
  const precision=(rounded%60000)!==0?'exact':'minute';
  return {ms:rounded,iso:new Date(rounded).toISOString(),precision};
 };
 if(raw instanceof Date)return finish(raw.getTime());
 if(typeof raw==='number'){
  if(!Number.isFinite(raw)||raw<=0)return none;
  return finish(raw<1e12?raw*1000:raw);
 }
 if(typeof raw!=='string')return none;
 const s=raw.trim();
 if(!s)return none;
 if(/^\d{10,13}$/.test(s)){
  const n=Number(s);
  return finish(s.length<=10?n*1000:n);
 }
 // ISO timestamp with explicit timezone (Z or +/-HH:MM or +/-HHMM)
 if(/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})$/i.test(s)){
  const normalized=s.replace(' ','T').replace(/([+-]\d{2})(\d{2})$/,'$1:$2');
  return finish(Date.parse(normalized));
 }
 // Local datetime without timezone: YYYY/MM/DD HH:mm(:ss)? or YYYY-MM-DD HH:mm(:ss)?
 const m=s.match(/^(\d{4})[\/\-.\s](\d{1,2})[\/\-.\s](\d{1,2})[T\s]+(\d{1,2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?$/);
 if(m){
  const mo=Number(m[2]),day=Number(m[3]),hh=Number(m[4]),mm=Number(m[5]),ss=Number(m[6]||0);
  if(mo<1||mo>12||day<1||day>31||hh<0||hh>23||mm<0||mm>59||ss<0||ss>59)return none;
  const tz=playlogTzOffsetForRegion(region);
  const frac=m[7]?'.'+m[7].padEnd(3,'0'):'';
  const isoStr=`${m[1]}-${String(mo).padStart(2,'0')}-${String(day).padStart(2,'0')}T${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')}:${String(ss).padStart(2,'0')}${frac}${tz}`;
  return finish(Date.parse(isoStr));
 }
 // Date-only fallback: YYYY/MM/DD or YYYY-MM-DD
 const dm=s.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
 if(dm){
  const mo=Number(dm[2]),day=Number(dm[3]);
  if(mo<1||mo>12||day<1||day>31)return none;
  const tz=playlogTzOffsetForRegion(region);
  const ms=Date.parse(`${dm[1]}-${String(mo).padStart(2,'0')}-${String(day).padStart(2,'0')}T00:00:00${tz}`);
  return Number.isFinite(ms)&&ms>0?{ms,iso:new Date(ms).toISOString(),precision:'minute'}:none;
 }
 // General Date.parse fallback (e.g. RFC 2822)
 return finish(Date.parse(s));
}

function playlogSourceBaseLabel(src){
 const provider=String(src?.provider||'').trim().toLowerCase();
 const mode=String(src?.mode||'').trim().toLowerCase();
 if(Object.hasOwn(PLAYLOG_PROVIDER_LABELS,provider))return PLAYLOG_PROVIDER_LABELS[provider];
 if(Object.hasOwn(PLAYLOG_PROVIDER_LABELS,mode))return PLAYLOG_PROVIDER_LABELS[mode];
 if(mode==='fish-oauth')return '水鱼';
 return provider?provider.toUpperCase():'数据源';
}

function playlogSourceDisplayName(src){
 let pref=src?.prefObj||null;
 if(!pref&&typeof src?.preferences==='string'&&src.preferences){
  try{pref=JSON.parse(src.preferences)||{};}catch{pref={};}
 }else if(!pref&&src?.preferences&&typeof src.preferences==='object'){
  pref=src.preferences;
 }
 const prefName=typeof pref?.displayName==='string'?pref.displayName.trim():'';
 if(prefName)return prefName;
 if(typeof src?.displayName==='string'&&src.displayName.trim())return src.displayName.trim();
 let meta=src?.metaObj||null;
 if(!meta&&typeof src?.summary_meta==='string'&&src.summary_meta){
  try{meta=JSON.parse(src.summary_meta)||{};}catch{meta={};}
 }else if(!meta&&src?.summary_meta&&typeof src.summary_meta==='object'){
  meta=src.summary_meta;
 }
 const playerName=typeof meta?.player?.name==='string'?meta.player.name.trim():'';
 if(playerName)return playerName;
 return '';
}

function playlogSourceLabel(src,allSources=null){
 const base=playlogSourceBaseLabel(src);
 if(Array.isArray(allSources)&&allSources.length>1){
  let same=0;
  for(const item of allSources){
   if(playlogSourceBaseLabel(item)===base)same++;
  }
  if(same>1){
   const dn=playlogSourceDisplayName(src);
   if(dn)return `${base} · ${dn}`;
  }
 }
 return base;
}

function playlogNormalizeItem(item,songMap){
 if(!item||typeof item!=='object'||item._barrier)return null;
 const rawId=item.id??item.song_id??item.musicId;
 const rawDiff=item.level_index??item.difficulty??item.difficultId;
 const rawScore=item.score;
 if(typeof rawId==='boolean'||typeof rawDiff==='boolean'||typeof rawScore==='boolean')return null;
 if(rawId==null||rawId===''||rawDiff==null||rawDiff===''||rawScore==null||rawScore==='')return null;
 const song_id=Number(rawId),level_index=Number(rawDiff),score=Number(rawScore);
 if(!Number.isSafeInteger(song_id)||song_id<0||!Number.isInteger(level_index)||level_index<0||level_index>5||!Number.isInteger(score)||score<0||score>1010000)return null;
 const songMeta=songMap?songMap.get(song_id):null;
 const diffMeta=songMeta?(songMeta.difficulties||[]).find(d=>Number(d.difficulty)===level_index):null;
 const rawName=typeof item.song_name==='string'&&item.song_name.trim()?item.song_name.trim():(typeof item.title==='string'&&item.title.trim()?item.title.trim():'');
 const song_name=(rawName||songMeta?.title||('曲目 #'+song_id)).slice(0,160);
 const rawLv=typeof item.level==='string'&&item.level.trim()?item.level.trim():'';
 const level=(rawLv||diffMeta?.level||(level_index===5?'WE':'')).slice(0,24);
 const rawRank=typeof item.rank==='string'&&item.rank.trim()?item.rank.trim().toLowerCase():'';
 const rank=(rawRank||playlogRankOf(score)).slice(0,12);
 const rawFc=String(item.full_combo??item.fullCombo??item.fc??item.lamp??'').trim().toLowerCase();
 let full_combo=null;
 if(score===1010000)full_combo='alljusticecritical';
 else if(PLAYLOG_VALID_COMBOS.has(rawFc)){
  if(rawFc==='alljustice'&&score>=1000000)full_combo='alljustice';
  else if(rawFc==='fullcombo'&&score>0)full_combo='fullcombo';
 }
 const rawChain=String(item.full_chain??item.fullChain??'').trim().toLowerCase();
 const full_chain=PLAYLOG_VALID_CHAINS.has(rawChain)?rawChain:(typeof isFullChain==='function'&&isFullChain(rawChain)?rawChain:null);
 const rawClear=String(item.clear??'').trim().toLowerCase();
 const clear=PLAYLOG_VALID_CLEARS.has(rawClear)?rawClear:(score>=800000?'clear':'failed');
 const rawTrack=item.track;
 const trackNum=rawTrack==null||rawTrack===''||typeof rawTrack==='boolean'?NaN:Number(rawTrack);
 const track=Number.isInteger(trackNum)&&trackNum>=1&&trackNum<=20?trackNum:null;
 const is_new_record=(item.is_new_record===true||item.is_new_record===1||item.isNewRecord===true)?1:0;
 const rawTime=item.play_time??item.playTime??item.user_play_date??item.userPlayDate??item.playDate??null;
 return {song_id,level_index,song_name,level,score,rank,full_combo,full_chain,clear,track,is_new_record,rawTime};
}

async function playlogBatchInsert(env,rows){
 if(!rows.length)return 0;
 const sql=`INSERT OR IGNORE INTO source_playlogs(
  source_id,user_id,provider,song_id,level_index,song_name,level,score,rank,
  full_combo,full_chain,clear,play_time,played_at_ms,track,is_new_record,
  time_precision,seq_order,dedup_key,created_at
 ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`;
 let inserted=0;
 for(let i=0;i<rows.length;i+=PLAYLOG_BATCH_SIZE){
  const slice=rows.slice(i,i+PLAYLOG_BATCH_SIZE);
  const stmts=slice.map(r=>env.DB.prepare(sql).bind(
   r.source_id,r.user_id,r.provider,r.song_id,r.level_index,r.song_name,r.level,r.score,r.rank,
   r.full_combo,r.full_chain,r.clear,r.play_time,r.played_at_ms,r.track,r.is_new_record,
   r.time_precision,r.seq_order,r.dedup_key,r.created_at
  ));
  const results=await env.DB.batch(stmts);
  for(const res of results||[])inserted+=Number(res?.meta?.changes||0);
 }
 return inserted;
}

async function archiveSourcePlaylogs(env,{sourceId,userId,provider='',region='cn',recents=[],prevRecents=null,lastPlayDate=null,syncTime=Date.now()}={}){
 if(!env?.DB||!sourceId||!userId||!Array.isArray(recents)||!recents.length){
  return {inserted:0,dated:0,estimated:0};
 }
 try{
  await ensurePlaylogsSchema(env);
  const songMap=playlogSongMap();
  const createdAt=Number.isFinite(Number(syncTime))&&Number(syncTime)>0?Math.round(Number(syncTime)):Date.now();
  const cleanProvider=String(provider||'').trim().toLowerCase().slice(0,32);

  const datedEntries=[];
  const undatedCurr=[];
  for(const raw of recents){
   const item=playlogNormalizeItem(raw,songMap);
   if(!item)continue;
   const parsed=parsePlaylogTimeMs(item.rawTime,region);
   if(parsed.precision!=='none'&&parsed.ms>0){
    const activity=cleanProvider==='shironet'&&raw.shiroActivity===true;
    const precision=activity&&raw.time_precision==='estimated'?'estimated':parsed.precision;
    datedEntries.push({...item,ms:parsed.ms,iso:parsed.iso,precision,activity});
   }else{
    undatedCurr.push(item);
   }
  }

  let datedInserted=0;
  if(datedEntries.length){
   const isAscending=datedEntries.length>=2&&datedEntries[0].ms<datedEntries[datedEntries.length-1].ms;
   const byMs=new Map();
   for(const entry of datedEntries){
    if(!byMs.has(entry.ms))byMs.set(entry.ms,[]);
    byMs.get(entry.ms).push(entry);
   }
   for(const group of byMs.values()){
    const n=group.length;
    for(let pos=0;pos<n;pos++){
     group[pos].seq_order=isAscending?pos:(n-1-pos);
    }
   }
   // A single-play best can fall out of the rating window after it was already
   // archived. Never insert it again under the more precise activity timestamp.
   const activityIds=datedEntries.filter(e=>e.activity).map(e=>e.song_id);
   const archivedActivity=new Set();
   if(activityIds.length){
    const res=await env.DB.prepare(`SELECT song_id,level_index,score FROM source_playlogs
     WHERE source_id=? AND song_id IN (SELECT value FROM json_each(?))`).bind(String(sourceId),JSON.stringify(activityIds)).all();
    for(const r of res.results||[])archivedActivity.add(r.song_id+':'+r.level_index+':'+r.score);
   }
   const candidateRows=[];
   const seenKeys=new Set();
   for(const entry of datedEntries){
    const fp=entry.song_id+':'+entry.level_index+':'+entry.score;
    if(entry.activity&&archivedActivity.has(fp))continue;
    const dedup_key=entry.activity?'shiro:'+fp:`d:${entry.ms}:${fp}:${entry.track??''}`;
    if(seenKeys.has(dedup_key))continue;
    seenKeys.add(dedup_key);
    candidateRows.push({
     source_id:String(sourceId),
     user_id:String(userId),
     provider:cleanProvider,
     song_id:entry.song_id,
     level_index:entry.level_index,
     song_name:entry.song_name,
     level:entry.level,
     score:entry.score,
     rank:entry.rank,
     full_combo:entry.full_combo,
     full_chain:entry.full_chain,
     clear:entry.clear,
     play_time:entry.iso,
     played_at_ms:entry.ms,
     track:entry.track,
     is_new_record:entry.is_new_record,
     time_precision:entry.precision,
     seq_order:entry.seq_order,
     dedup_key,
     created_at:createdAt
    });
   }
   // Batch-check existing dedup_keys using the UNIQUE(source_id, dedup_key) index to avoid redundant writes.
   const existingKeys=new Set();
   const allKeys=candidateRows.map(r=>r.dedup_key);
   for(let i=0;i<allKeys.length;i+=400){
    const slice=allKeys.slice(i,i+400);
    const res=await env.DB.prepare('SELECT dedup_key FROM source_playlogs WHERE source_id=? AND dedup_key IN (SELECT value FROM json_each(?))')
     .bind(String(sourceId),JSON.stringify(slice)).all();
    for(const r of (res?.results||[]))existingKeys.add(String(r.dedup_key));
   }
   const missingRows=candidateRows.filter(r=>!existingKeys.has(r.dedup_key));
   if(missingRows.length)datedInserted=await playlogBatchInsert(env,missingRows);
  }

  let estInserted=0;
  if(undatedCurr.length){
   const hasExisting=await env.DB.prepare('SELECT 1 AS ok FROM source_playlogs WHERE source_id=? LIMIT 1').bind(String(sourceId)).first();
   const undatedPrev=[];
   if(hasExisting){
    if(Array.isArray(prevRecents)){
     for(const raw of prevRecents){
      const item=playlogNormalizeItem(raw,null);
      if(!item)continue;
      if(parsePlaylogTimeMs(item.rawTime,region).precision==='none')undatedPrev.push(item);
     }
    }
    if(!undatedPrev.length){
     const prevRows=await env.DB.prepare("SELECT song_id,level_index,score FROM source_playlogs WHERE source_id=? AND time_precision=? AND dedup_key NOT LIKE 'shiro:%' ORDER BY played_at_ms DESC, seq_order DESC, id DESC LIMIT 30")
      .bind(String(sourceId),'estimated').all();
     for(const r of (prevRows?.results||[])){
      undatedPrev.push({song_id:Number(r.song_id),level_index:Number(r.level_index),score:Number(r.score)});
     }
    }
   }
   const fp=r=>`${r.song_id}:${r.level_index}:${r.score}`;
   let shiftK=undatedCurr.length;
   if(undatedPrev.length>0){
    const currFps=undatedCurr.map(fp);
    const prevFps=undatedPrev.map(fp);
    for(let k=0;k<=currFps.length;k++){
     if(k===currFps.length){shiftK=currFps.length;break;}
     const overlapLen=Math.min(currFps.length-k,prevFps.length);
     if(overlapLen<=0)continue;
     if(!(overlapLen>=2||k+overlapLen===currFps.length||prevFps.length<2))continue;
     let ok=true;
     for(let j=0;j<overlapLen;j++){
      if(currFps[k+j]!==prevFps[j]){ok=false;break;}
     }
     if(ok){shiftK=k;break;}
    }
   }
   if(shiftK>0){
    const newItems=undatedCurr.slice(0,shiftK);
    const m=newItems.length;
    const estMs=parsePlaylogTimeMs(lastPlayDate,'jp').ms||createdAt;
    const maxRow=await env.DB.prepare('SELECT COALESCE(MAX(seq_order), 0) AS m FROM source_playlogs WHERE source_id=? AND played_at_ms=?')
     .bind(String(sourceId),estMs).first();
    const baseSeq=Number(maxRow?.m||0)+1;
    const estIso=new Date(estMs).toISOString();
    const estRows=[];
    for(let idx=0;idx<m;idx++){
     const item=newItems[idx];
     const seq=baseSeq+(m-1-idx);
     const dedup_key=`e:${estMs}:${seq}:${item.song_id}:${item.level_index}:${item.score}`;
     estRows.push({
      source_id:String(sourceId),
      user_id:String(userId),
      provider:cleanProvider,
      song_id:item.song_id,
      level_index:item.level_index,
      song_name:item.song_name,
      level:item.level,
      score:item.score,
      rank:item.rank,
      full_combo:item.full_combo,
      full_chain:item.full_chain,
      clear:item.clear,
      play_time:estIso,
      played_at_ms:estMs,
      track:null,
      is_new_record:item.is_new_record,
      time_precision:'estimated',
      seq_order:seq,
      dedup_key,
      created_at:createdAt
     });
    }
    estInserted=await playlogBatchInsert(env,estRows);
   }
  }

  return {inserted:datedInserted+estInserted,dated:datedInserted,estimated:estInserted};
 }catch(err){
  console.warn('playlogs.archive_failed',String(err?.message||err));
  return {inserted:0,dated:0,estimated:0};
 }
}

function playlogRegionFromSourceMeta(provider,jsonCatalog,metaRegion){
 const p=String(provider||'').toLowerCase();
 if(p==='rinnet'||p==='shironet'||p==='munet')return 'jp';
 const jc=String(jsonCatalog||'').toLowerCase();
 if(jc==='jp'||jc==='jp_all')return 'jp';
 if(jc==='intl'||jc==='intl_all')return 'intl';
 const mr=String(metaRegion||'').toLowerCase();
 if(mr==='jp'||mr==='jp_all'||mr.includes('日服'))return 'jp';
 if(mr==='intl'||mr==='intl_all'||mr.includes('国际'))return 'intl';
 return 'cn';
}

async function ensureSourcePlaylogsBackfilled(env,sourceRow,userId){
 if(!env?.DB||!sourceRow?.id)return false;
 await ensurePlaylogsSchema(env);
 const sid=String(sourceRow.id);
 const uid=String(userId||sourceRow.user_id||'');
 if(!uid)return false;
 const exists=await env.DB.prepare('SELECT 1 AS ok FROM source_playlogs WHERE source_id=? LIMIT 1').bind(sid).first();
 if(exists)return false;
 let recents=null,lastPlay=null,recentsReadAt=null,jsonCatalog=null,metaRegion=null;
 if(sourceRow.payload!=null){
  let payload=sourceRow.payload;
  if(typeof payload==='string'){
   try{payload=JSON.parse(payload||'{}');}catch{payload=null;}
  }
  if(payload&&typeof payload==='object'){
   if(payload.meta?.playHistory)return false;
   recents=Array.isArray(payload.recents)?payload.recents:null;
   lastPlay=payload.player?.net?.lastPlay||payload.meta?.playerUploadedAt||null;
   recentsReadAt=payload.meta?.recentsReadAt||payload.meta?.readAt||null;
   jsonCatalog=payload.jsonCatalog||payload.meta?.jsonCatalog||null;
   metaRegion=payload.meta?.region||null;
  }
 }else{
  const extracted=await env.DB.prepare(`SELECT
   json_extract(payload,'$.recents') AS recents_json,
   COALESCE(json_extract(payload,'$.player.net.lastPlay'),json_extract(payload,'$.meta.playerUploadedAt')) AS last_play,
   COALESCE(json_extract(payload,'$.meta.recentsReadAt'),json_extract(payload,'$.meta.readAt')) AS recents_read_at,
   COALESCE(json_extract(payload,'$.jsonCatalog'),json_extract(payload,'$.meta.jsonCatalog')) AS json_catalog,
   json_extract(payload,'$.meta.region') AS meta_region
   FROM sources WHERE id=? AND user_id=? AND NOT COALESCE(json_extract(payload,'$.meta.playHistory'),0)`).bind(sid,uid).first();
  if(extracted?.recents_json){
   try{recents=JSON.parse(extracted.recents_json);}catch{recents=null;}
  }
  lastPlay=extracted?.last_play||null;
  recentsReadAt=extracted?.recents_read_at||null;
  jsonCatalog=extracted?.json_catalog||null;
  metaRegion=extracted?.meta_region||null;
 }
 if(!Array.isArray(recents)||!recents.length)return false;
 const region=playlogRegionFromSourceMeta(sourceRow.provider,jsonCatalog,metaRegion);
 const syncTime=Number(sourceRow.synced_at)||Date.now();
 const res=await archiveSourcePlaylogs(env,{
  sourceId:sid,
  userId:uid,
  provider:sourceRow.provider||'',
  region,
  recents,
  prevRecents:[],
  lastPlayDate:lastPlay||recentsReadAt||null,
  syncTime
 });
 return res.inserted>0;
}

function parsePlaylogQueryParams(u){
 const rawPage=Number(u.searchParams.get('page')||1);
 const page=Number.isSafeInteger(rawPage)&&rawPage>=1?rawPage:1;
 const rawLimit=Number(u.searchParams.get('limit')||50);
 const limit=Number.isInteger(rawLimit)&&rawLimit>=1?Math.min(200,rawLimit):50;
 const q=String(u.searchParams.get('q')||'').trim().slice(0,120);
 const rawSongIds=String(u.searchParams.get('songIds')||'').trim();
 const songIds=rawSongIds
  ?[...new Set(rawSongIds.split(',').map(s=>s.trim()).filter(s=>/^\d{1,8}$/.test(s)).map(Number))].slice(0,500)
  :[];
 return {page,limit,q,songIds};
}

async function querySourcePlaylogs(env,{userId,sourceRows=[],page=1,limit=50,q='',songIds=[]}={}){
 const safePage=Number.isSafeInteger(Number(page))&&Number(page)>=1?Number(page):1;
 const safeLimit=Number.isInteger(Number(limit))&&Number(limit)>=1?Math.min(200,Number(limit)):50;
 await ensurePlaylogsSchema(env);
 const rows=Array.isArray(sourceRows)?sourceRows.filter(s=>s&&s.id):[];
 const sourceIds=rows.map(s=>String(s.id));
 if(!rows.length){
  return {ok:true,mode:'single',sourceId:null,sourceIds:[],page:safePage,limit:safeLimit,total:0,hasMore:false,items:[]};
 }
 for(const src of rows){
  await ensureSourcePlaylogsBackfilled(env,src,userId);
 }
 const scope=historyScope(rows,await historyReadImports(env,userId));
 const cleanQ=String(q||'').trim().slice(0,120);
 const cleanSongIds=[...new Set((Array.isArray(songIds)?songIds:[]).map(Number).filter(n=>Number.isSafeInteger(n)&&n>=0))].slice(0,500);
 const whereParts=['user_id = ?'];
 const params=[String(userId)];
 if(sourceIds.length===1){
  whereParts.push('source_id = ?');
  params.push(sourceIds[0]);
 }else{
  whereParts.push('source_id IN ('+sourceIds.map(()=>'?').join(',')+')');
  params.push(...sourceIds);
 }
 if(cleanQ||cleanSongIds.length){
  const searchParts=[];
  if(cleanQ){
   searchParts.push('instr(LOWER(song_name),?)>0');
   params.push(cleanQ.toLowerCase());
   searchParts.push('CAST(song_id AS TEXT) = ?');
   params.push(cleanQ);
  }
  if(cleanSongIds.length){
   searchParts.push('song_id IN (SELECT value FROM json_each(?))');
   params.push(JSON.stringify(cleanSongIds));
  }
  whereParts.push('('+searchParts.join(' OR ')+')');
 }
 const whereSql=whereParts.join(' AND ');
 const offset=(safePage-1)*safeLimit;
 let total,data;
 if(!scope.files.length&&scope.owners.size===rows.length){
  const countRow=await env.DB.prepare('SELECT COUNT(*) AS total FROM source_playlogs WHERE '+whereSql).bind(...params).first();
  total=Number(countRow?.total||0);
  data=total>offset?(await env.DB.prepare(`SELECT id,source_id,provider,song_id,level_index,song_name,level,score,rank,
   full_combo,full_chain,clear,play_time,played_at_ms,track,is_new_record,time_precision,seq_order
   FROM source_playlogs WHERE ${whereSql}
   ORDER BY played_at_ms DESC, seq_order DESC, id DESC LIMIT ? OFFSET ?`)
   .bind(...params,safeLimit,offset).all()).results:[];
 }else{
  const ids=new Set(cleanSongIds),needle=cleanQ.toLowerCase();
  const matches=(id,title)=>ids.has(id)||!!needle&&(String(id)===cleanQ||title.toLowerCase().includes(needle));
  const filter=!!needle||ids.size>0;
  const sync=await historySyncRows(env,whereSql,params);
  const result=await historyMerge(env,scope,sync,{offset,limit:safeLimit,
   match:filter?(id,doc)=>matches(id,historyTitle(doc,id)):null});
  total=result.total;
  data=await historyPage(env,userId,result.page);
 }
 const srcMetaMap=new Map(rows.map(s=>[String(s.id),{provider:String(s.provider||''),server:sourceServer(s)}]));
 const items=data.map(r=>{
  const {provider,server}=r.owner?{provider:r.provider,server:r.source_server}:srcMetaMap.get(String(r.source_id));
  const file=r.source_file===true;
  return {
   playlogId:r.id==null?null:Number(r.id),
   id:Number(r.song_id),
   level_index:Number(r.level_index),
   song_name:String(r.song_name||''),
   level:String(r.level||''),
   score:Number(r.score),
   rank:String(r.rank||playlogRankOf(Number(r.score))),
   full_combo:r.full_combo||null,
   full_chain:r.full_chain||null,
   clear:r.clear||null,
   play_time:r.play_time||null,
   played_at_ms:Number(r.played_at_ms)||0,
   time_precision:r.time_precision||'minute',
   is_new_record:Boolean(r.is_new_record),
   source_id:String(r.source_id),
   source_provider:provider,
   source_name:sourceMark({provider,server,file}).name,
   source_file:file,
   source_server:server
  };
 });
 return {
  ok:true,
  mode:rows.length>1?'merged':'single',
  sourceId:rows.length===1?String(rows[0].id):null,
  sourceIds,
  page:safePage,
  limit:safeLimit,
  total,
  hasMore:(safePage*safeLimit)<total,
  items
 };
}

async function readChallengePlaylogsAfterStart(env,sourceId,startsAt,endsAt=null){
 if(!env?.DB||!sourceId||startsAt==null||!Number.isFinite(Number(startsAt)))return [];
 try{
  await ensurePlaylogsSchema(env);
  const startMs=Number(startsAt);
  const hasEnd=endsAt!=null&&Number.isFinite(Number(endsAt));
  const res=hasEnd
   ?await env.DB.prepare(`SELECT song_id,level_index,score,full_combo,full_chain,clear,play_time,played_at_ms,time_precision
     FROM source_playlogs WHERE source_id=? AND played_at_ms>=? AND played_at_ms<? AND dedup_key NOT LIKE 'shiro:%'
     ORDER BY played_at_ms ASC, seq_order ASC, id ASC LIMIT 2000`).bind(String(sourceId),startMs,Number(endsAt)).all()
   :await env.DB.prepare(`SELECT song_id,level_index,score,full_combo,full_chain,clear,play_time,played_at_ms,time_precision
     FROM source_playlogs WHERE source_id=? AND played_at_ms>=? AND dedup_key NOT LIKE 'shiro:%'
     ORDER BY played_at_ms ASC, seq_order ASC, id ASC LIMIT 2000`).bind(String(sourceId),startMs).all();
  return (res?.results||[]).map(r=>({
   id:Number(r.song_id),
   level_index:Number(r.level_index),
   score:Number(r.score),
   full_combo:r.full_combo||null,
   full_chain:r.full_chain||null,
   clear:r.clear||null,
   play_time:r.play_time||null,
   played_at_ms:Number(r.played_at_ms)||0,
   time_precision:r.time_precision||'minute'
  }));
 }catch(err){
  console.warn('playlogs.challenge_read_failed',String(err?.message||err));
  return [];
 }
}
