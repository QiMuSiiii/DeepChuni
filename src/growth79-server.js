// Own-account history only. OP snapshots use the exact shared homepage calculations.
const sampleChartsCache107=new Map();
async function sampleRegionalCharts107(region,version,env){
 const cat=await queryCatalogFor(region,version,env),k=region+':'+version,cached=sampleChartsCache107.get(k);
 if(cached?.cat===cat)return cached.map;
 const m=new Map();
 for(const song of cat.songs||[]){
  if(song.disabled||song.deleted)continue;
  for(const d of song.difficulties||[]){
   if(d.difficulty>=0&&d.difficulty<5&&!d.deleted)m.set(song.id+':'+d.difficulty,{id:song.id,level_index:d.difficulty,songVersion:song.version,chartVersion:d.version||song.version,version:d.version||song.version,constant:d.level_value});
  }
 }
 sampleChartsCache107.set(k,{cat,map:m});
 return m;
}
function sampleJpMateCharts107(env){const v=typeof defaultConstantVersion==='function'?defaultConstantVersion('jp'):25500;return sampleRegionalCharts107('jp',v,env);}
async function computeRegionalB50Rating107(region,version,newVersions,scores,preferences={},env={}){
 const chartMap=await sampleRegionalCharts107(region,version,env),effective=applyScoreOverrides(scores||[],preferences?._scoreOverrides||{}),dedup=new Map();
 for(const r of effective){
  if(!r||!Number.isInteger(r.level_index)||r.level_index<0||r.level_index>=5||!Number.isInteger(r.score)||r.score<0||r.score>1010000)continue;
  const k=r.id+':'+r.level_index,prev=dedup.get(k);
  if(!prev||r.score>prev.score||(r.score===prev.score&&lampRank108(r.full_combo)>lampRank108(prev.full_combo)))dedup.set(k,r);
 }
 const ratedRows=[];
 for(const r of dedup.values()){
  const chart=chartMap.get(r.id+':'+r.level_index);
  if(!chart||!Number.isFinite(chart.constant))continue;
  const sr=rating(chart.constant,r.score);
  if(Number.isFinite(sr))ratedRows.push({...chart,score:r.score,played:true,rating:sr});
 }
 if(!ratedRows.length)return null;
 return profileRating(ratedRows,version,newVersions).value;
}
export function computeMateB50Rating107(scores,preferences={},env={}){const v=typeof defaultConstantVersion==='function'?defaultConstantVersion('jp'):25500;return computeRegionalB50Rating107('jp',v,[v],scores,preferences,env);}
export function computeCnOfficialB50Rating107(scores,preferences={},env={}){return computeRegionalB50Rating107('cn',24500,[24000,24500],scores,preferences,env);}
let cnStandardCatalogRef107=null,cnStandardMaxOp107=0,cnStandardChartsMap107=null,cnStandardNextRelease108=Infinity;
async function ensureCnStandardCatalog107(env){
 const cat=await queryCatalogFor('cn',24500,env),now=Date.now();
 if(cnStandardCatalogRef107===cat&&cnStandardChartsMap107&&now<cnStandardNextRelease108)return {chartMap:cnStandardChartsMap107,maxOp:cnStandardMaxOp107};
 let nextRel=Infinity;
 const order=['none','silver','gold','platina','rainbow','kiwami'];
 const eligible=date=>{
  if(releaseVisible(date,'cn',now))return true;
  const ts=regionReleaseTime(date,'cn');
  if(ts<nextRel)nextRel=ts;
  return false;
 };
 const m=new Map(),allRows=[];
 for(const song of cat.songs||[]){
  if(song.disabled||song.deleted||!eligible(song.release_date))continue;
  for(const d of song.difficulties||[]){
   if(d.difficulty<0||d.difficulty>4||d.deleted||!eligible(d.release_date))continue;
   const constant=d.level_value,maxOp=chartMaxOp(constant);
   const defaultLocked=Boolean(song.defaultLocked||d.defaultLocked);
   const c={id:song.id,level_index:d.difficulty,songVersion:song.version,chartVersion:d.version||song.version,version:d.version||song.version,constant,maxOp,unlocked:d.unlocked,is_locked:d.is_locked,defaultLocked,defaultLockScope:d.defaultLockScope||song.defaultLockScope||null,opLocked:Boolean(d.is_locked===true||d.unlocked===false||defaultLocked),score:null,played:false,op:0};
   m.set(song.id+':'+d.difficulty,c);
   allRows.push(c);
  }
 }
 const selectedMax=selectPlayerOPCharts(allRows);
 cnStandardMaxOp107=sumOP([...selectedMax.maximum.values()].map(r=>r.maxOp));
 cnStandardCatalogRef107=cat;
 cnStandardChartsMap107=m;
 cnStandardNextRelease108=nextRel;
 return {chartMap:m,maxOp:cnStandardMaxOp107};
}
export async function computeCnStandardMetrics107(scores,preferences={},env={}){
 const {chartMap,maxOp:baseMaxOp}=await ensureCnStandardCatalog107(env);
 // Leaderboard OP metrics use raw synced scores (no local _scoreOverrides) while honoring
 // the player's current manual locked-chart exclusions for computed OP & theoretical OP
 // (synced LXNS / Direct leaderboard entries keep their upstream synced OP / OP% untouched).
 // Possession-board verification continues to ignore manual exclusions.
 const effective=Array.isArray(scores)?scores:[],dedup=new Map();
 for(const r of effective){
  if(!r||!Number.isInteger(r.level_index)||r.level_index<0||r.level_index>=5||!Number.isInteger(r.score)||r.score<0||r.score>1010000)continue;
  const k=r.id+':'+r.level_index,prev=dedup.get(k);
  if(!prev||r.score>prev.score||(r.score===prev.score&&lampRank108(r.full_combo)>lampRank108(prev.full_combo)))dedup.set(k,r);
 }
 const playedCtx=buildPlayedOPContext180([...dedup.values()]);
 const lockPrefs=preferences&&typeof preferences==='object'?preferences:{};
 const rows=[],ratedRows=[],boardRows=[];
 for(const [k,c] of chartMap){
  const rec=dedup.get(k);
  const opLocked=chartOPLocked(c,rec,lockPrefs,playedCtx);
  const boardLocked=chartOPLocked(c,rec,{},playedCtx);
  if((c.level_index===3||c.level_index===4)&&Number.isFinite(c.constant)&&!boardLocked){
   boardRows.push({level_index:c.level_index,constant:c.constant,opLocked:false,played:Boolean(rec),score:rec?rec.score:null});
  }
  if(!rec){rows.push({...c,opLocked,played:false,score:null,op:0});continue;}
  const fc=rec.score===1010000?'alljusticecritical':rec.full_combo;
  const sr=Number.isFinite(c.constant)?rating(c.constant,rec.score):NaN;
  const opVal=Number.isFinite(c.constant)?power(c.constant,rec.score,fc):null;
  const row={...c,opLocked,played:true,score:rec.score,op:opVal,rating:Number.isFinite(sr)?sr:null};
  rows.push(row);
  if(Number.isFinite(sr))ratedRows.push(row);
 }
 const scope=ratingScope('cn',defaultConstantVersion('cn'));
 const cnRating=ratedRows.length?profileRating(ratedRows,scope.version,scope.newVersions).value:null;
 const selected=selectPlayerOPCharts(rows);
 const cnOp=sumOP([...selected.earned.values()].map(x=>x.op));
 const maxOp=sumOP([...selected.maximum.values()].map(x=>x.maxOp));
 const cnOpPct=maxOp>0?(cnOp/maxOp)*100:null;
 let boardOpPct=cnOpPct;
 if(lockPrefs.opExcludedSongs?.length||lockPrefs.opExcludedCharts?.length){
  const fullSelected=selectPlayerOPCharts(rows.map(r=>({...r,opLocked:chartOPLocked(r,dedup.get(r.id+':'+r.level_index),{},playedCtx)})));
  const fullOp=sumOP([...fullSelected.earned.values()].map(x=>x.op));
  const fullMax=sumOP([...fullSelected.maximum.values()].map(x=>x.maxOp));
  boardOpPct=fullMax>0?(fullOp/fullMax)*100:null;
 }
 const earnedBoard=computeEarnedPossessionBoard108(boardRows,boardOpPct,cnRating,'cn');
 // cnOpMaxBase = catalog maximum without any default-locked content; the leaderboard adds
 // this player's unlocked extra (cnOpMax - cnOpMaxBase) to the live catalog maximum.
 return {cnRating,cnOp,cnOpMax:maxOp,cnOpMaxBase:baseMaxOp,cnOpPct,earnedBoard};
}
// Rating, OP and possession board with the region's own catalog, constants and board rules.
export async function computeOverseasMetrics(scores,region,env={}){
 const version=defaultConstantVersion(region);
 const catalog=await queryCatalogFor(region,version,env);
 const dedup=new Map();
 for(const r of scores||[]){
  if(!r||!Number.isInteger(r.level_index)||r.level_index<0||r.level_index>=5||!Number.isInteger(r.score)||r.score<0||r.score>1010000)continue;
  const k=r.id+':'+r.level_index,prev=dedup.get(k);
  if(!prev||r.score>prev.score||(r.score===prev.score&&lampRank108(r.full_combo)>lampRank108(prev.full_combo)))dedup.set(k,r);
 }
 const rows=[],ratedRows=[],boardRows=[];
 for(const song of catalog?.songs||[]){
  if(song.disabled||song.deleted)continue;
  for(const d of song.difficulties||[]){
   if(d.difficulty<0||d.difficulty>4||d.deleted)continue;
   const constant=d.level_value,maxOp=chartMaxOp(constant),rec=dedup.get(song.id+':'+d.difficulty);
   const c={id:song.id,level_index:d.difficulty,songVersion:song.version,chartVersion:d.version||song.version,version:d.version||song.version,constant,maxOp,opLocked:false,score:rec?rec.score:null,played:Boolean(rec),op:0};
   if((d.difficulty===3||d.difficulty===4)&&Number.isFinite(constant))boardRows.push({level_index:d.difficulty,constant,opLocked:false,played:Boolean(rec),score:rec?rec.score:null});
   if(!rec){rows.push(c);continue;}
   const fc=rec.score===1010000?'alljusticecritical':rec.full_combo;
   const sr=Number.isFinite(constant)?rating(constant,rec.score):NaN;
   const opVal=Number.isFinite(constant)?power(constant,rec.score,fc):null;
   const row={...c,op:opVal,rating:Number.isFinite(sr)?sr:null};
   rows.push(row);
   if(Number.isFinite(sr))ratedRows.push(row);
  }
 }
 const scope=ratingScope(region,version);
 const regionRating=ratedRows.length?profileRating(ratedRows,scope.version,scope.newVersions).value:null;
 const selected=selectPlayerOPCharts(rows);
 const op=sumOP([...selected.earned.values()].map(x=>x.op));
 const maxOp=sumOP([...selected.maximum.values()].map(x=>x.maxOp));
 const opPct=maxOp>0?(op/maxOp)*100:null;
 const earnedBoard=maxOp>0?normalizePossessionBoard108(computeEarnedPossessionBoard108(boardRows,opPct,regionRating,region)||'none'):null;
 return {rating:regionRating,op,maxOp,opPct,earnedBoard};
}
async function sourceSummaryMetaWithRating108(provider,mode,friendCode,payload,preferences={},env={}){
 const overseas=sourceOverseasRegion(provider,payload);
 if((provider==='lxns'||provider==='fish'||(provider==='direct'&&!overseas))&&payload&&typeof payload==='object'){
  const metrics=await computeCnStandardMetrics107(payload.scores||[],preferences,env);
  const order=['none','silver','gold','platina','rainbow','kiwami'];
  // A partial import or a failed catalog pass (maxOp=0) cannot prove OR revoke a board.
  // Only persist earnedBoard from a complete, internally consistent computation.
  const metricsValid=!payload.partial&&Number.isFinite(metrics.cnOpMax)&&metrics.cnOpMax>0;
  const earned=metricsValid?normalizePossessionBoard108(metrics.earnedBoard||'none'):null;
  if((provider==='fish'||provider==='direct')&&payload.player&&earned){
   const curBoard=normalizePossessionBoard108(payload.player.rating_possession);
   const bestBoard=order[Math.max(order.indexOf(curBoard),order.indexOf(earned))]||'none';
   payload.player.rating_possession=bestBoard==='none'?'normal':bestBoard;
  }
  // lxns upstream possession is kept as-is: a wrong/empty local computation must never
  // permanently destroy the player's stored board. Display/leaderboard cap dynamically
  // against summary_meta.earnedBoard instead.
  payload.meta={...(payload.meta||{}),...(earned?{earnedBoard:earned}:{}),...(Number.isFinite(metrics.cnRating)?{cnRating:metrics.cnRating}:{}),...(Number.isFinite(metrics.cnOp)?{cnOp:metrics.cnOp,cnOpMax:metrics.cnOpMax,cnOpMaxBase:metrics.cnOpMaxBase,cnOpPct:metrics.cnOpPct}:{})};
 }else if((provider==='rinnet'||provider==='shironet'||provider==='munet'||(provider==='direct'&&overseas))&&payload&&typeof payload==='object'){
  try{
   const metrics=await computeOverseasMetrics(payload.scores||[],overseas,env);
   const earned=!payload.partial&&metrics.earnedBoard?normalizePossessionBoard108(metrics.earnedBoard):null;
   if(payload.player&&earned){
    // NET gives a direct source its own board: the computed one can raise it, never lower it.
    const synced=provider==='direct'?normalizePossessionBoard108(payload.player.rating_possession):'none',order=POSSESSION_BOARD_ORDER127;
    const best=order[Math.max(order.indexOf(synced),order.indexOf(earned))];
    payload.player.rating_possession=best==='none'?'normal':best;
   }
   payload.meta={...(payload.meta||{}),...(earned?{earnedBoard:earned}:{}),...(Number.isFinite(metrics.rating)?{mateRating:metrics.rating}:{})};
  }catch{}
 }
 return sourceSummaryMetaJSON(provider,mode,friendCode,payload);
}
// Leaderboard tables and hot-path indexes are managed solely by Drizzle/D1 migrations (0012, 0013, 0021).
async function ensureLeaderboardTables107(){}
async function syncSourceLeaderboardCharts107(sourceId,scores,syncedAt,env){
 if(!sourceId||!env?.DB)return;
 await ensureLeaderboardTables107(env);
 const dedup=new Map();
 for(const r of scores||[]){
  if(!r||r.entered||r.manual||!Number.isSafeInteger(r.id)||r.id<0||!Number.isInteger(r.level_index)||r.level_index<0||r.level_index>=5||!Number.isInteger(r.score)||r.score<0||r.score>1010000)continue;
  const clean=typeof sanitizeScoreRecord127==='function'?sanitizeScoreRecord127(r):r;
  if(!clean)continue;
  const k=clean.id+':'+clean.level_index,prev=dedup.get(k);
  const lampVal=clean.score===1010000?'alljusticecritical':(clean.full_combo||'');
  if(!prev||clean.score>prev.s||(clean.score===prev.s&&lampRank108(lampVal)>lampRank108(prev.l)))dedup.set(k,{id:clean.id,d:clean.level_index,s:clean.score,l:lampVal});
 }
 // Incremental diff against existing D1 rows: avoids full DELETE + INSERT write amplification.
 const existingRes=await env.DB.prepare('SELECT song_id,difficulty,score,lamp FROM leaderboard_charts107 WHERE source_id=?').bind(sourceId).all().catch(()=>({results:[]}));
 const existing=new Map();
 for(const er of existingRes.results||[])existing.set(er.song_id+':'+er.difficulty,{id:er.song_id,d:er.difficulty,s:Number(er.score),l:String(er.lamp||'')});
 const toUpsert=[],toDelete=[];
 for(const [k,item] of dedup){
  const cur=existing.get(k);
  if(!cur||cur.s!==item.s||cur.l!==item.l)toUpsert.push(item);
 }
 for(const [k,cur] of existing){
  if(!dedup.has(k))toDelete.push(cur);
 }
 const ops=[];
 for(let i=0;i<toDelete.length;i+=40){
  const chunk=toDelete.slice(i,i+40);
  const cond=chunk.map(()=>'(song_id=? AND difficulty=?)').join(' OR ');
  const params=[sourceId,...chunk.flatMap(x=>[x.id,x.d])];
  ops.push(env.DB.prepare(`DELETE FROM leaderboard_charts107 WHERE source_id=? AND (${cond})`).bind(...params));
 }
 if(toUpsert.length){
  ops.push(env.DB.prepare("INSERT INTO leaderboard_charts107(source_id,song_id,difficulty,score,lamp) SELECT ?,json_extract(value,'$.id'),json_extract(value,'$.d'),json_extract(value,'$.s'),json_extract(value,'$.l') FROM json_each(?) WHERE true ON CONFLICT(source_id,song_id,difficulty) DO UPDATE SET score=excluded.score,lamp=excluded.lamp").bind(sourceId,JSON.stringify(toUpsert)));
 }
 const idxRow=await env.DB.prepare('SELECT synced_at FROM leaderboard_indexed107 WHERE source_id=?').bind(sourceId).first().catch(()=>null);
 const targetSynced=Number(syncedAt)||Date.now();
 if(ops.length||!idxRow||Number(idxRow.synced_at)!==targetSynced){
  ops.push(env.DB.prepare('INSERT OR REPLACE INTO leaderboard_indexed107(source_id,synced_at) VALUES(?,?)').bind(sourceId,targetSynced));
  await env.DB.batch(ops).catch(()=>{});
 }
}
async function source79Summary(payload,preferences,env,providerHint=null){
 const rawCat79=payload?.jsonCatalog||payload?.meta?.jsonCatalog||null;
 const isJson=providerHint==='json'||providerHint==='rinnet'||providerHint==='shironet'||providerHint==='munet'||payload?.meta?.importFormat==='json'||payload?.meta?.provider==='JSON 导入'||rawCat79==='jp'||rawCat79==='jp_all';
 const intl=['direct','json'].includes(providerHint)&&sourceOverseasRegion(providerHint,payload)==='intl',intlVer=intl?defaultConstantVersion('intl'):null;
 const jpDefVer=typeof defaultConstantVersion==='function'?defaultConstantVersion('jp'):25500;
 const targetRegion=intl?'intl':isJson?'jp':'cn',targetVersion=intl?intlVer:isJson?jpDefVer:24500,newVersions=intl?ratingScope('intl',intlVer).newVersions:isJson?[jpDefVer]:[24000,24500];
 const catalog=await queryCatalogFor(targetRegion,targetVersion,env),scores=applyScoreOverrides(payload.scores||[],preferences._scoreOverrides||{}),map=new Map(scores.map(r=>[chartKey(r),r])),playedCtx=typeof buildPlayedOPContext180==='function'?buildPlayedOPContext180(scores):null;
 const eligible=date=>releaseVisible(date,targetRegion),rows=[];
 for(const song of catalog.songs||[]){if(song.disabled||song.deleted||!eligible(song.release_date))continue;for(const d of song.difficulties||[]){if(d.difficulty<0||d.difficulty>4||d.deleted||!eligible(d.release_date))continue;const c={id:song.id,level_index:d.difficulty,songVersion:song.version,chartVersion:d.version||song.version,version:d.version||song.version,constant:d.level_value,unlocked:d.unlocked,is_locked:d.is_locked,defaultLocked:Boolean(song.defaultLocked||d.defaultLocked),defaultLockScope:d.defaultLockScope||song.defaultLockScope||null,maxOp:chartMaxOp(d.level_value)},record=map.get(chartKey(c)),score=Number.isInteger(record?.score)?record.score:null;rows.push({...c,opLocked:chartOPLocked(c,record,preferences,playedCtx),score,played:!!record,op:score===null?(record?null:0):power(c.constant,score,record.full_combo),rating:score===null?null:rating(c.constant,score)});}}
 const selected=selectPlayerOPCharts(rows),op=sumOP([...selected.earned.values()].map(r=>r.op)),max=sumOP([...selected.maximum.values()].map(r=>r.maxOp)),computed=profileRating(rows,targetVersion,newVersions);
 const jpLbl=typeof gameVersionLabel==='function'?gameVersionLabel(jpDefVer,'MATE PLUS'):'MATE PLUS';
 return {scope:intl?`国际服 · ${gameVersionLabel(intlVer)} 定数`:isJson?`日服 · Chuni-Net (${jpLbl}) 定数 · NEW 20 为 ${jpLbl}`:'国服 · X-VERSE-X 定数 · NEW 20 为 XV＋XVX',constantVersion:targetVersion,region:targetRegion,op,max,percent:max?op/max*100:null,rating:computed.value,reportedRating:Number.isFinite(payload.player?.rating)?payload.player.rating:null,played:rows.filter(r=>r.played).length,songs:selected.maximum.size,partial:!!payload.partial||selected.missing||selected.unknownConstants>0,localCorrections:Object.keys(preferences._scoreOverrides||{}).length>0,excludedCharts:selected.lockedCharts,unknownConstants:selected.unknownConstants};
}
function source79Compact(payload){return (payload.scores||[]).filter(r=>Number.isInteger(r.id)&&Number.isInteger(r.level_index)&&r.level_index>=0&&r.level_index<=4).map(r=>[r.id,r.level_index,Number.isInteger(r.score)?r.score:null,r.full_combo||null,r.rank||null]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);}
function source79Changes(previous,next){
 const a=new Map(previous.map(r=>[r[0]+':'+r[1],r])),b=new Map(next.map(r=>[r[0]+':'+r[1],r])),changes=[];
 for(const key of new Set([...a.keys(),...b.keys()])){const old=a.get(key),current=b.get(key);if(JSON.stringify(old)!==JSON.stringify(current))changes.push({id:(current||old)[0],level_index:(current||old)[1],before:old?.[2]??null,after:current?.[2]??null,beforeMark:old?.[3]||null,afterMark:current?.[3]||null,kind:!old?'added':!current?'removed':'changed'});}
 return changes.sort((a,b)=>(b.after??0)-(b.before??0)-((a.after??0)-(a.before??0))||a.id-b.id);
}
const GROWTH_ARCH238_PREFIX='growth_arch238:';
const GROWTH_ARCH238_RETENTION_MS=10*365*86400*1000;
async function readUserGrowthArchive238(userId,env){
 if(!userId||!env?.DB)return [];
 try{
  const row=await env.DB.prepare('SELECT spec FROM qq_bot_contexts149 WHERE qq_id=?').bind(GROWTH_ARCH238_PREFIX+userId).first();
  if(!row?.spec)return [];
  const parsed=JSON.parse(row.spec);
  return Array.isArray(parsed)?parsed:[];
 }catch{return [];}
}
// `settled`: the yearly record holds these changes too, and moves to the source that takes this one's place.
async function archiveSourceSnapshots238(userId,sourceId,provider,env,settled=null){
 if(!userId||!sourceId||!env?.DB)return;
 try{
  const live=(await env.DB.prepare('SELECT id,recorded_at,fingerprint,summary,changes FROM source_snapshots WHERE source_id=? ORDER BY id DESC LIMIT 40').bind(sourceId).all()).results||[];
  if(!live.length)return;
  const existing=await readUserGrowthArchive238(userId,env),account=(await env.DB.prepare(`SELECT ${GROWTH_ACCOUNT_SQL} FROM sources WHERE id=?`).bind(sourceId).first())?.account||'',removedAt=Date.now();
  const seenFp=new Set(existing.map(x=>`${x.fingerprint||''}:${x.time||0}`));
  const merged=[...existing];
  for(const r of live){
   const fpKey=`${r.fingerprint||''}:${r.recorded_at||0}`;
   if(seenFp.has(fpKey))continue;
   seenFp.add(fpKey);
   let sum={},chs=[];
   try{sum=JSON.parse(r.summary||'{}');}catch{}
   try{chs=JSON.parse(r.changes||'[]');}catch{}
   const archId=900000000000+(Math.floor((Number(r.recorded_at)||Date.now())/1000)%90000000)*1000+(Number(r.id)%1000);
   merged.push({
    id:archId,
    time:Number(r.recorded_at)||Date.now(),
    fingerprint:String(r.fingerprint||''),
    provider:String(sum.provider||provider||''),
    archived:true,
    sourceId,account,removedAt,...(settled?.has(annualSnapshotYear(r))?{settled:true}:{}),
    summary:{...sum,provider:sum.provider||provider||'',archived:true},
    changeCount:Array.isArray(chs)?chs.length:0,
    changes:Array.isArray(chs)?chs:[]
   });
  }
  merged.sort((a,b)=>(Number(b.time)||0)-(Number(a.time)||0)||(Number(b.id)||0)-(Number(a.id)||0));
  // One row holds them all and has a size limit: the newest keep every change, the rest their 200 biggest rises.
  let room=8000;const capped=merged.slice(0,40).map(m=>{const all=Array.isArray(m.changes)?m.changes:[],changes=all.length<=room?all:all.slice(0,200);room=Math.max(0,room-changes.length);return {...m,changes};});
  await env.DB.prepare('INSERT INTO qq_bot_contexts149(qq_id,spec,page,total_pages,expires_at) VALUES(?,?,1,1,?) ON CONFLICT(qq_id) DO UPDATE SET spec=excluded.spec,expires_at=excluded.expires_at')
   .bind(GROWTH_ARCH238_PREFIX+userId,JSON.stringify(capped),Date.now()+GROWTH_ARCH238_RETENTION_MS).run();
 }catch(e){console.warn('growth238.archive_failed',e?.message||e);}
}
// The account a source belongs to. A file has none: its friend_code is a random id, and a player can change names.
const GROWTH_ACCOUNT_SQL="CASE WHEN provider IN ('csv','json') THEN '' ELSE friend_code END AS account";
async function readUserUnifiedSnapshots238(userId,env,includeChanges=false){
 const cols=includeChanges?'ss.id,ss.source_id,ss.recorded_at,ss.fingerprint,ss.summary,ss.changes,s.provider':'ss.id,ss.source_id,ss.recorded_at,ss.fingerprint,ss.summary,json_array_length(ss.changes) AS change_count,s.provider';
 const liveRes=await env.DB.prepare(`SELECT ${cols} FROM source_snapshots ss INNER JOIN sources s ON s.id=ss.source_id WHERE s.user_id=? ORDER BY ss.recorded_at DESC, ss.id DESC LIMIT 120`).bind(userId).all().catch(()=>({results:[]}));
 const archive=await readUserGrowthArchive238(userId,env);
 // `line`: the source a record belongs to; two accounts of one kind are two lines. Records of a removed source continue in
 // the one that took its place: the only one of the kind bound after the removal, and of the same account where that is
 // known. Otherwise they are a line of their own. Older archives do not say when: not before their last record.
 const bound=archive.length?(await env.DB.prepare(`SELECT id,provider,bound_at,${GROWTH_ACCOUNT_SQL} FROM sources WHERE user_id=? AND provider!='manual'`).bind(userId).all()).results||[]:[],removed=new Map();
 const kindOf=a=>String(a.provider||a.summary?.provider||''),groupOf=a=>(a.sourceId||'')+'|'+kindOf(a);
 for(const a of archive)removed.set(groupOf(a),Math.max(removed.get(groupOf(a))||0,Number(a.removedAt||a.time)||0));
 const lineOf=a=>{const next=bound.filter(s=>s.provider===kindOf(a)&&Number(s.bound_at||0)>=removed.get(groupOf(a))-1000&&(!a.account||s.account===a.account));return next.length===1?String(next[0].id):'gone:'+kindOf(a);};
 const items=[],seen=new Set();
 for(const r of (liveRes.results||[])){
  const fpKey=`${r.fingerprint||''}:${r.recorded_at||0}`;
  seen.add(fpKey);
  let sum={};try{sum=JSON.parse(r.summary||'{}');}catch{}
  const chs=includeChanges?(()=>{try{return JSON.parse(r.changes||'[]');}catch{return [];}})():null;
  items.push({
   id:Number(r.id),
   time:Number(r.recorded_at)||0,
   fingerprint:String(r.fingerprint||''),
   provider:String(sum.provider||r.provider||''),
   line:String(r.source_id),
   summary:{...sum,provider:sum.provider||r.provider||''},
   changeCount:includeChanges?(chs?.length||0):Number(r.change_count||0),
   ...(includeChanges?{changes:chs}:{})
  });
 }
 for(const a of archive){
  const fpKey=`${a.fingerprint||''}:${a.time||0}`;
  if(seen.has(fpKey))continue;
  seen.add(fpKey);
  items.push({
   id:Number(a.id),
   time:Number(a.time)||0,
   fingerprint:String(a.fingerprint||''),
   provider:String(a.provider||a.summary?.provider||''),
   line:lineOf(a),settled:a.settled===true,
   summary:{...(a.summary||{}),provider:a.provider||a.summary?.provider||'',archived:true},
   changeCount:Number(a.changeCount??(Array.isArray(a.changes)?a.changes.length:0)),
   ...(includeChanges?{changes:Array.isArray(a.changes)?a.changes:[]}:{})
  });
 }
 items.sort((a,b)=>(b.time-a.time)||(b.id-a.id));
 return items;
}
// `quiet`: the scores came out of files that date them, or went away with one. That is no progress of this day, only what
// the next record is compared with.
async function source79Snapshot(sourceId,payload,env,quiet=false){
 const source=await env.DB.prepare('SELECT user_id,provider,preferences FROM sources WHERE id=?').bind(sourceId).first();if(!source)return;
 const preferences=sourcePreferenceData(source),records=source79Compact(payload),summary=await source79Summary(payload,preferences,env,source.provider),fingerprint=await hash(JSON.stringify({records,summary})),last=await env.DB.prepare('SELECT id,fingerprint,records,summary FROM source_snapshots WHERE source_id=? ORDER BY id DESC LIMIT 1').bind(sourceId).first();
 if(last?.fingerprint===fingerprint)return;
 if(last&&quiet){
  await env.DB.prepare('UPDATE source_snapshots SET fingerprint=?,records=? WHERE id=?').bind(fingerprint,JSON.stringify(records),last.id).run();
  return;
 }
 const changes=last?source79Changes(JSON.parse(last.records||'[]'),records):[];
 const ops=[
  env.DB.prepare('INSERT INTO source_snapshots(source_id,recorded_at,fingerprint,summary,changes,records) VALUES(?,?,?,?,?,?)').bind(sourceId,Date.now(),fingerprint,JSON.stringify({...summary,provider:source.provider,baseline:!last}),JSON.stringify(changes),JSON.stringify(records))
 ];
 // Keep full records only on the newest snapshot (used for next-sync diff); historical snapshots only need summary & changes.
 if(last)ops.push(env.DB.prepare("UPDATE source_snapshots SET records='[]' WHERE source_id=? AND id<=? AND records<>'[]'").bind(sourceId,last.id));
 // Only the newest 30 stay. When the older ones cannot be kept in the annual record, they are not removed either.
 try{ops.unshift(...await annualSourceTrim(env,sourceId));}catch(e){console.warn('annual_source.trim_failed',e?.message||e);}
 await env.DB.batch(ops);
 if(source.user_id&&typeof annual231RecordSnapshot238==='function'){
  let prevSum=null;try{prevSum=last?.summary?JSON.parse(last.summary):null;}catch{}
  const opDelta=prevSum&&prevSum.region===summary.region&&Number.isFinite(summary.op)&&Number.isFinite(prevSum.op)?Number((summary.op-prevSum.op).toFixed(4)):0;
  await annual231RecordSnapshot238(env,source.user_id,{
   provider:source.provider,
   op:summary.op,
   opPct:summary.percent,
   rating:summary.rating,
   opDelta,
   updatedCharts:changes.length,
   baseline:!last
  }).catch(()=>{});
 }
}
async function source79Success(sourceId,payload,env,quiet=false){
 await env.DB.prepare("INSERT INTO source_health(source_id,status,attempted_at,succeeded_at) VALUES(?,'ready',?,?) ON CONFLICT(source_id) DO UPDATE SET status='ready',attempted_at=excluded.attempted_at,succeeded_at=excluded.succeeded_at,error_code=NULL,error_message=NULL").bind(sourceId,Date.now(),Date.now()).run();
 // A failed optional history write must never undo a successful score synchronization.
 try{await source79Snapshot(sourceId,payload,env,quiet);}catch{console.warn('growth79.snapshot_failed');}
}
async function source79Failure(sourceId,error,env){
 // Never clobber healthy status with transient SOURCE_BUSY from concurrent/double-click syncs.
 if(error?.code==='SOURCE_BUSY')return;
 let authorizationLost=false;try{const source=await env.DB.prepare('SELECT credentials FROM sources WHERE id=?').bind(sourceId).first();const c=source?await unseal(source.credentials,env):{};authorizationLost=!!(c.needsReauthorize||(c.refreshPending&&(!Number.isFinite(c.refreshPendingAt)||Date.now()-c.refreshPendingAt<=60000)));}catch{}
 const status=authorizationLost||/REAUTHORIZE|ACCESS_EXPIRED|IDENTITY/.test(error.code||'')?'reauthorize':'error',message=authorizationLost?'授权已经过期，请重新授权；原有成绩还在':error instanceof AppError?error.message:'这次没有同步成功，上次的成绩还在，请过几分钟再试';
 await env.DB.prepare('INSERT INTO source_health(source_id,status,attempted_at,error_code,error_message) VALUES(?,?,?,?,?) ON CONFLICT(source_id) DO UPDATE SET status=excluded.status,attempted_at=excluded.attempted_at,error_code=excluded.error_code,error_message=excluded.error_message').bind(sourceId,status,Date.now(),error.code||'SYNC_FAILED',message).run();
}
async function syncSource79(source,user,env,ctx=null,cnNow=Date.now()){
 if(source.mode==='prod-snapshot')throw new AppError('该档案为正式站只读快照，请在账号中心点击「从正式站刷新成绩快照」，或绑定个人数据源 Token 实时同步',400,'SNAPSHOT_ONLY');
 if(FILE_IMPORT_PROVIDERS.includes(source.provider))throw new AppError('文件成绩请重新导入更新',400,'IMPORT_ONLY');
 if(source.provider==='direct')throw new AppError('该档案为 DeepChuni 直连同步，请在绑定弹窗生成微信直连链接或运行本机同步器推送最新成绩与收藏品',400,'DIRECT_PUSH_ONLY');
 try{
  if(source.mode==='fish-oauth'){
   const payload=await fishOAuthSync(source.id,user,env,ctx,cnNow);
   await resumeKeptPlaysOf(env,source,user.id);
   const runSnap=()=>source79Snapshot(source.id,payload,env).catch(()=>{console.warn('growth79.snapshot_failed');});
   if(ctx&&typeof ctx.waitUntil==='function')ctx.waitUntil(runSnap());
   else await runSnap();
   return payload;
  }
  const until=source.provider==='lxns'?null:await fishSourceLock(source,user,env);
  try{
   const run=async(credentials,latest)=>{
    await rateAuth(requestForFishRate(user),env,'source79-sync');
    const isPrivCard=typeof isPrivateCardProvider==='function'?isPrivateCardProvider(source.provider):(source.provider==='rinnet'||source.provider==='shironet'||source.provider==='munet');
    const knownRinUid=typeof privateCardUidFromFriendCode==='function'?privateCardUidFromFriendCode(source.provider,source.friend_code):(source.provider==='rinnet'&&/^rin-(\d+)$/.test(String(source.friend_code||''))?String(source.friend_code).slice(4):'');
    let prevPayObj=null;
    const getPrevPay=()=>{if(prevPayObj===null){try{prevPayObj=JSON.parse(latest.payload||'{}')||{};}catch{prevPayObj={};}}return prevPayObj;};
    const payload=await syncData(credentials,env,{knownUserId:knownRinUid,sourceId:source.id,ctx,
     previous:source.provider==='shironet'?getPrevPay():undefined});
    const rinTrophies=isPrivCard&&Array.isArray(payload?._rinnetTrophies)?payload._rinnetTrophies:null;
    if(payload&&typeof payload==='object'&&Object.hasOwn(payload,'_rinnetTrophies'))delete payload._rinnetTrophies;
    if(['unavailable','third_party_disabled'].includes(payload.meta.recentsStatus)){const previous=getPrevPay();if(previous.recents?.length){payload.recents=previous.recents;payload.recentsChallengeSeq=previous.recentsChallengeSeq;payload.meta.recentsStatus='stale';payload.meta.recentsReadAt=previous.meta?.recentsReadAt||previous.meta?.readAt;}}
    if(!Array.isArray(payload.characters)){const prevPay=getPrevPay();if(Array.isArray(prevPay.characters)){payload.characters=prevPay.characters;payload.meta={...(payload.meta||{}),...(prevPay.meta?.charactersStatus?{charactersStatus:prevPay.meta.charactersStatus}:{}),...(prevPay.meta?.charactersReadAt?{charactersReadAt:prevPay.meta.charactersReadAt}:{})};}}
    if(source.provider==='lxns'&&String(payload.player.friend_code)!==source.friend_code)throw new AppError('落雪玩家归属发生变化，请重新授权',409,'LXNS_IDENTITY');
    const prevScores180=Array.isArray(getPrevPay().scores)?getPrevPay().scores:[];
    const prevRecents=Array.isArray(getPrevPay().recents)?getPrevPay().recents:[];
    const isEdgeCtx=Boolean(ctx&&typeof ctx.waitUntil==='function'&&typeof ctx.passThroughOnException==='function');
    if(isPrivCard&&typeof persistRinnetExtras==='function'){
     const pJob=persistRinnetExtras(source.id,user,{...payload,_rinnetTrophies:rinTrophies},env).catch(()=>{});
     if(isEdgeCtx)ctx.waitUntil(pJob);
     else await pJob;
    }
    await applySyncedAvatarPreference(source.id,user,payload,env);
    const unlockRes180=typeof applyAutoUnlockLocksAfterSync180==='function'?await applyAutoUnlockLocksAfterSync180(source.id,user,prevScores180,payload.scores,env,cnNow):{autoUnlockedSongs:[],autoUnlockedCharts:[]};
    const updatedSource=await env.DB.prepare('SELECT id,preferences,source_tag FROM sources WHERE id=? AND user_id=?').bind(source.id,user.id).first();
    if(!updatedSource)throw new AppError('找不到该账号的数据源',404,'NOT_FOUND');
    const prunedPrefs231=typeof pruneStaleScoreOverrides231==='function'?pruneStaleScoreOverrides231(updatedSource.preferences,payload.scores):null;
    const effPrefsStr231=prunedPrefs231||updatedSource.preferences||'{}';
    const payloadStr=JSON.stringify(payload);
    const sealed=await seal(credentials,env);assertFileImportRowBudget(payloadStr,sealed,effPrefsStr231);
    const summaryMeta=await sourceSummaryMetaWithRating108(source.provider,source.mode,source.friend_code,payload,JSON.parse(effPrefsStr231),env),elig=sourceSampleEligible(source.provider,source.mode,payload,updatedSource.source_tag);
    const syncedNow=Date.now();
    // Atomically persist new payload, mark source_health ready, and release refreshing_until lock BEFORE post-sync analytics jobs.
    await env.DB.batch([
     prunedPrefs231
      ?env.DB.prepare('UPDATE sources SET payload=?,preferences=?,summary_meta=?,sample_eligible=?,synced_at=?,refreshing_until=NULL WHERE id=? AND user_id=?').bind(payloadStr,prunedPrefs231,summaryMeta,elig,syncedNow,source.id,user.id)
      :env.DB.prepare('UPDATE sources SET payload=?,summary_meta=?,sample_eligible=?,synced_at=?,refreshing_until=NULL WHERE id=? AND user_id=?').bind(payloadStr,summaryMeta,elig,syncedNow,source.id,user.id),
     env.DB.prepare("INSERT INTO source_health(source_id,status,attempted_at,succeeded_at) VALUES(?,'ready',?,?) ON CONFLICT(source_id) DO UPDATE SET status='ready',attempted_at=excluded.attempted_at,succeeded_at=excluded.succeeded_at,error_code=NULL,error_message=NULL").bind(source.id,syncedNow,syncedNow)
    ]);
    if(typeof archiveSourcePlaylogs==='function'&&payload.meta?.recentsStatus!=='stale'&&Array.isArray(payload.recents)&&payload.recents.length){
     const playlogRegion=isPrivCard?'jp':(typeof playlogRegionFromSourceMeta==='function'?playlogRegionFromSourceMeta(source.provider,payload.jsonCatalog||payload.meta?.jsonCatalog,payload.meta?.region):'cn');
     await archiveSourcePlaylogs(env,{sourceId:source.id,userId:user.id,provider:source.provider,region:playlogRegion,recents:payload.recents,prevRecents,lastPlayDate:payload.player?.net?.lastPlay||payload.meta?.playerUploadedAt||null,syncTime:syncedNow}).catch(()=>{});
    }
    await resumeKeptPlaysOf(env,source,user.id);
    if(typeof syncSourceToUserCollections==='function'){
     let smBoard=null;try{smBoard=JSON.parse(summaryMeta||'{}')?.earnedBoard||null;}catch{}
     await syncSourceToUserCollections(env,user.id,source,payload,{earnedBoard:smBoard,now:syncedNow}).catch(()=>{});
    }
    const snapJob=()=>source79Snapshot(source.id,payload,env).catch(()=>{console.warn('growth79.snapshot_failed');});
    const lbJob=()=>syncSourceLeaderboardCharts107(source.id,payload.scores,syncedNow,env).catch(()=>{});
    const sampleJob=()=>isPrivCard&&!elig?Promise.resolve():syncSampleAfterSourceChange(source.id,user,env).catch(()=>{});
    let completedTodos=[],completedChallenges=[];
    const challengeJob=()=>typeof reconcileChallengesAfterSync==='function'?reconcileChallengesAfterSync(user,payload.recents,source.id,env,{source,payload}).catch(()=>[]):Promise.resolve([]);
    if(isEdgeCtx){
     ctx.waitUntil(Promise.all([snapJob(),lbJob(),sampleJob()]));
     [completedTodos,completedChallenges]=await Promise.all([reconcileTodosAfterSync(user,payload.scores,env).catch(()=>[]),challengeJob()]);
    }else{
     [,,,completedTodos,completedChallenges]=await Promise.all([snapJob(),lbJob(),sampleJob(),reconcileTodosAfterSync(user,payload.scores,env).catch(()=>[]),challengeJob()]);
    }
    if(typeof annual231RecordSync==='function'){
     const aJob=annual231RecordSync(env,user.id,{provider:source.provider,summaryMeta,prevScores:prevScores180,nextScores:payload.scores,todosDone:completedTodos.length}).catch(()=>{});
     if(isEdgeCtx)ctx.waitUntil(aJob);
    }
    if(prunedPrefs231)updatedSource.preferences=prunedPrefs231;
    return {...payload,sourceId:source.id,completedTodos,completedChallenges,autoUnlockedSongs:unlockRes180.autoUnlockedSongs,autoUnlockedCharts:unlockRes180.autoUnlockedCharts,...sourceScoreView(updatedSource,payload.scores)};
   };
   if(source.provider==='lxns')return await lxns79Authorized(source,user,env,run);
   const latest=(source&&typeof source.credentials==='string'&&typeof source.payload==='string')?source:await ownedSource(source.id,user,env);
   return await run(await unseal(latest.credentials,env),latest);
  }finally{if(until)await fishRelease(source.id,until,env).catch(()=>{});}
 }catch(error){await source79Failure(source.id,error,env);throw error;}
}
async function lxns79Lookup(request,env){
 await session(request,env);if(!env.LXNS_DEVELOPER_TOKEN)throw new AppError('好友快捷查分尚未配置，请稍后使用',503,'LXNS_LOOKUP_CONFIG');
 const input=await body(request),friend=String(input.friend||'').trim(),lookup=input.lookup==='qq'?'qq':'friend';if(!/^\d{5,20}$/.test(friend))throw new AppError('请填写有效的好友码或 QQ 号');await rateAuth(request,env,'friend79');
 const key=await hash(lookup+':'+friend);
 const cached=await env.DB.prepare('SELECT payload FROM lookup_cache WHERE cache_key=? AND expires_at>?').bind(key,Date.now()).first();
 let payload;
 if(cached)payload={...JSON.parse(cached.payload),cached:true};
 else{
  payload=await lxns79Read({mode:'developer',token:env.LXNS_DEVELOPER_TOKEN,friend,lookup},env);
  payload.meta.lookupOnly=true;
  payload.meta.warnings.push('好友查分包含简化成绩，不能用来证明账号归属或计算完整全曲 OP。');
  await env.DB.prepare('DELETE FROM lookup_cache WHERE expires_at<?').bind(Date.now()).run();
  await env.DB.prepare('INSERT INTO lookup_cache(cache_key,payload,expires_at) VALUES(?,?,?) ON CONFLICT(cache_key) DO UPDATE SET payload=excluded.payload,expires_at=excluded.expires_at')
   .bind(key,JSON.stringify(payload),Date.now()+60000).run();
 }
 // Local identity, equipment and privacy are resolved afresh, outside the shared cache.
 if(typeof isActivityEconomyEnabled!=='function'||!isActivityEconomyEnabled(env))return payload;
 const owners=await env.DB.prepare(lookup==='qq'
  ?`SELECT DISTINCT u.id FROM users u JOIN identities i ON i.user_id=u.id AND i.provider='qq' WHERE u.qq=? LIMIT 2`
  :`SELECT DISTINCT user_id AS id FROM sources WHERE provider='lxns' AND mode IN ('personal','oauth') AND friend_code=? LIMIT 2`
 ).bind(friend).all();
 const id=owners.results.length===1?owners.results[0].id:null;
 let equippedCollectibles=null;
 if(id){
  const settings=(await leaderboardPrivacy(env)).settings.get(id);
  const mode=leaderboardBoardMode(settings,'lookup');
  if(mode==='public')equippedCollectibles=publicCollectibleSlots((await hydrateEquippedCollectibles([id],env)).get(id),settings,mode);
 }
 return {...payload,equippedCollectibles};
}
// The snapshot to compare with, newest first: figures of another region or another source are no earlier state of these.
function earlierSnapshot(items,idx){
 const regionOf=it=>it.summary?.region||'cn';
 return items.slice(idx+1).find(it=>it.line===items[idx].line&&regionOf(it)===regionOf(items[idx]))||null;
}
function growthUtc8DayKey(ts){
 const n=Number(ts);
 if(!Number.isFinite(n)||n<=0)return '';
 const d=new Date(n+8*3600*1000);
 return `${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,'0')}-${String(d.getUTCDate()).padStart(2,'0')}`;
}
function mergeSnapshotChangesChronological(snapsAsc){
 const byChart=new Map();
 for(const snap of snapsAsc){
  const list=Array.isArray(snap?.changes)?snap.changes:[];
  for(const ch of list){
   if(!ch||!Number.isInteger(Number(ch.id))||!Number.isInteger(Number(ch.level_index)))continue;
   const id=Number(ch.id),levelIndex=Number(ch.level_index),k=id+':'+levelIndex;
   const before=Number.isInteger(ch.before)?ch.before:null;
   const after=Number.isInteger(ch.after)?ch.after:null;
   const beforeMark=ch.beforeMark||null;
   const afterMark=ch.afterMark||null;
   if(!byChart.has(k)){
    byChart.set(k,{id,level_index:levelIndex,before,after,beforeMark,afterMark});
   }else{
    const cur=byChart.get(k);
    cur.after=after;
    cur.afterMark=afterMark;
   }
  }
 }
 const merged=[];
 for(const entry of byChart.values()){
  if(entry.before===entry.after&&(entry.beforeMark||null)===(entry.afterMark||null))continue;
  const kind=entry.before==null&&entry.after!=null?'added':entry.before!=null&&entry.after==null?'removed':'changed';
  merged.push({...entry,kind});
 }
 return merged.sort((a,b)=>((b.after??0)-(b.before??0))-((a.after??0)-(a.before??0))||a.id-b.id||a.level_index-b.level_index);
}
// Several syncs of one source and region as one step: what changed between the state before the first and after the last.
// `indexes` point into `allItems` (newest first) and are in the same order.
function foldGrowthSnapshots(allItems,indexes){
 const snapsDesc=indexes.map(i=>allItems[i]),snapsAsc=snapsDesc.slice().reverse(),latest=snapsDesc[0],earliest=snapsAsc[0];
 const provider=String(latest.provider||''),changes=mergeSnapshotChangesChronological(snapsAsc),prevSnap=earlierSnapshot(allItems,indexes.at(-1));
 const startFromEarliestBaseline=snapsAsc.length>1&&Boolean(earliest.summary?.baseline)&&(!Array.isArray(earliest.changes)||earliest.changes.length===0);
 const previous=startFromEarliestBaseline?earliest.summary:(prevSnap?prevSnap.summary:null);
 const baseline=snapsAsc.length===1&&Boolean(latest.summary?.baseline);
 return {
  provider,
  region:latest.summary?.region||'cn',
  id:latest.id,
  time:latest.time,
  firstTime:earliest.time,
  syncCount:snapsDesc.length,
  snapshotIds:snapsDesc.map(s=>s.id),
  summary:{...latest.summary,provider,baseline},
  baseline,
  previous,
  changes,
  changeCount:changes.length
 };
}
function buildDailyGrowthGroups(allItems){
 const buckets=new Map();
 allItems.forEach((it,i)=>{
  const day=growthUtc8DayKey(it.time)||`snap-${it.id}`,key=`${day}|${it.line||it.provider||''}|${it.summary?.region||'cn'}`;
  if(!buckets.has(key))buckets.set(key,{day,indexes:[]});
  buckets.get(key).indexes.push(i);
 });
 return [...buckets.values()].map(b=>({day:b.day,...foldGrowthSnapshots(allItems,b.indexes)})).sort((a,b)=>(b.time-a.time)||(b.id-a.id));
}
// Every sync from one snapshot to another, in either order. Both ends have to be of the same source type and region.
function foldGrowthRange(allItems,fromId,toId){
 const regionOf=it=>it.summary?.region||'cn',ends=[fromId,toId].map(id=>allItems.findIndex(it=>it.id===id));
 if(ends.includes(-1))throw new AppError('找不到这次同步记录',404);
 const [a,b]=ends.sort((x,y)=>x-y),head=allItems[a];
 if(allItems[b].line!==head.line||regionOf(allItems[b])!==regionOf(head))throw new AppError('只能合并同一个数据源、同一区服的同步记录');
 const indexes=[];
 for(let i=a;i<=b;i++)if(allItems[i].line===head.line&&regionOf(allItems[i])===regionOf(head))indexes.push(i);
 return foldGrowthSnapshots(allItems,indexes);
}
function growthRangeParams(url){
 if(!url.searchParams.has('from')&&!url.searchParams.has('to'))return null;
 const ids=['from','to'].map(k=>Number(url.searchParams.get(k)));
 if(ids.some(id=>!Number.isSafeInteger(id)||id<1))throw new AppError('历史记录参数无效');
 return ids;
}
// What the list shows of a sync without its changes: the highest rated charts, lamps gained and charts played for the first time.
async function growthDigest(items,env){
 const maps=new Map(),out=new Map();
 for(const it of items){
  const region=it.summary?.region||'cn',version=it.summary?.constantVersion||defaultConstantVersion(region),key=region+':'+version;
  if(!maps.has(key))maps.set(key,await sampleRegionalCharts107(region,version,env).catch(()=>new Map()));
  const charts=maps.get(key),lamps=[0,0,0];let added=0;
  const top=[];
  for(const c of it.changes||[]){
   if(c.kind==='added')added++;
   const mark=lampRank108(c.afterMark);if(mark>lampRank108(c.beforeMark)&&mark<=3)lamps[mark-1]++;
   if(Number.isInteger(c.after)){const constant=charts.get(c.id+':'+c.level_index)?.constant;top.push([c.id,c.level_index,Number.isFinite(constant)?rating(constant,c.after):0]);}
  }
  top.sort((a,b)=>b[2]-a[2]||a[0]-b[0]);
  out.set(it.id,{top:top.slice(0,5).map(([id,level])=>[id,level]),lamps,added});
 }
 return out;
}
// Activity per day (UTC+8) and source. Plays come from the playlog archive; updates are dated changes of the scores,
// kept for longer than the snapshots by the annual record. `merge`: these sources together, as `all`. A play that two of
// them report (same minute, chart and score) counts once, and so does a chart that several of them update on one day.
async function growthActivity(user,env,merge=[]){
 const plays={},updates={},add=(into,line,day,n)=>{if(day&&n>0){const days=into[line]??={};days[day]=(days[day]||0)+n;}};
 const sources=(await env.DB.prepare("SELECT id,user_id,provider,mode,synced_at,json_extract(preferences,'$._server') server,json_extract(summary_meta,'$.jsonCatalog') jsonCatalog FROM sources WHERE user_id=? AND provider!='manual'").bind(user.id).all()).results||[];
 for(const s of sources)await ensureSourcePlaylogsBackfilled(env,s,user.id).catch(()=>{});
 await ensurePlaylogsSchema(env);
 const imports=await historyReadImports(env,user.id,true);
 const sync=await historySyncRows(env,'user_id=? AND played_at_ms>0',[user.id]);
 const count=async(line,selected)=>{
  const scope=historyScope(selected,imports),days=new Map();
  const rows=sync.filter(r=>scope.groups.has(r.source_id));
  const daily=(day,n)=>days.set(day,(days.get(day)||0)+n);
  if(!scope.files.length&&selected.length===1){
   for(const r of rows)daily(Math.floor((r.played_at_ms+288e5)/864e5),1);
  }else await historyMerge(env,scope,rows,{daily});
  for(const [day,n] of days)add(plays,line,new Date(day*864e5).toISOString().slice(0,10),n);
 };
 for(const s of sources)await count(s.id,[s]);
 if(merge.length)await count('all',sources.filter(s=>merge.includes(s.id)));
 const year=annual231Year(),merged=new Set();
 const update=(line,chart,day)=>{add(updates,line,day,1);const key=day+':'+chart;if(merge.includes(line)&&!merged.has(key)){merged.add(key);add(updates,'all',day,1);}};
 for(const s of sources)for(const y of [year-1,year]){
  const rec=await annualSourceRecord(env,s.id,y).catch(()=>null);
  for(const [chart,steps] of Object.entries(rec?.scores||{}))for(let i=2;i<steps.length;i+=3)update(s.id,chart,growthUtc8DayKey(steps[i]));
 }
 for(const it of (await readUserUnifiedSnapshots238(user.id,env,true)).filter(it=>it.summary.archived&&!(it.settled&&sources.some(s=>s.id===it.line)))){
  for(const c of it.changes)update(it.line,c.id+':'+c.level_index,growthUtc8DayKey(it.time));
  add(updates,it.line,growthUtc8DayKey(it.time),it.changeCount-it.changes.length);
 }
 return {plays,updates};
}
async function growthDayPlays(user,env,day,sources){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(day))throw new AppError('日期参数无效');
 const start=Date.parse(day+'T00:00:00+08:00');if(!Number.isFinite(start))throw new AppError('日期参数无效');
 await ensurePlaylogsSchema(env);
 const owned=(await env.DB.prepare("SELECT id,provider,mode,json_extract(preferences,'$._server') server,json_extract(summary_meta,'$.jsonCatalog') jsonCatalog FROM sources WHERE user_id=? AND provider!='manual' AND id IN (SELECT value FROM json_each(?))").bind(user.id,JSON.stringify(sources)).all()).results;
 const selected=sources.map(id=>owned.find(s=>s.id===id)).filter(Boolean);
 const scope=historyScope(selected,await historyReadImports(env,user.id));
 const ids=[...scope.groups.keys()],end=start+864e5;
 const sync=await historySyncRows(env,'user_id=? AND source_id IN (SELECT value FROM json_each(?)) AND played_at_ms>=? AND played_at_ms<?',
  [user.id,JSON.stringify(ids),start,end]);
 const {page}=await historyMerge(env,scope,sync,{start,end,limit:400});
 const rows=await historyPage(env,user.id,page);
 return {day,plays:rows.map(r=>({source:r.owner||r.source_id,...(r.owner?{file:true}:{}),id:Number(r.song_id),level_index:Number(r.level_index),
  title:r.song_name,score:Number(r.score),mark:r.full_combo||null,time:r.time_precision==='estimated'?null:Number(r.played_at_ms),best:Boolean(r.is_new_record)}))};
}
function findDailyGrowthGroup(groups,{day='',snapshotId=null,provider='',region=''}={}){
 if(Number.isSafeInteger(snapshotId)&&snapshotId>0){
  const bySnap=groups.find(g=>g.snapshotIds.includes(snapshotId));
  if(bySnap)return bySnap;
 }
 if(day){
  const normDay=String(day).trim();
  const prov=String(provider||'').trim();
  const reg=String(region||'').trim();
  const exact=groups.find(g=>g.day===normDay&&(!prov||g.provider===prov)&&(!reg||g.region===reg));
  if(exact)return exact;
  return groups.find(g=>g.day===normDay)||null;
 }
 if(provider||region){
  const prov=String(provider||'').trim();
  const reg=String(region||'').trim();
  const filtered=groups.find(g=>(!prov||g.provider===prov)&&(!reg||g.region===reg));
  if(filtered)return filtered;
 }
 return groups[0]||null;
}
async function source79Growth(request,env,url,sourceId){
 const user=await session(request,env),source=await ownedSource(sourceId,user,env),kind=url.searchParams.get('kind')||'snapshots';
 const groupMode=url.searchParams.get('group')===''||url.searchParams.get('group')==null?(kind==='daily'?'day':''):String(url.searchParams.get('group'));
 if(kind==='snapshots'||kind==='daily'){
  const cursor=Number(url.searchParams.get('before')||Number.MAX_SAFE_INTEGER);if(!Number.isSafeInteger(cursor)||cursor<1)throw new AppError('分页位置无效');
  const rawLimit=Number(url.searchParams.get('limit')||20),limit=Number.isInteger(rawLimit)&&rawLimit>=1?Math.min(200,rawLimit):20,withDigest=url.searchParams.get('digest')==='1',withChanges=withDigest&&url.searchParams.get('changes')==='1';
  if(groupMode==='day'){
   const allItems=await readUserUnifiedSnapshots238(user.id,env,true);
   const groups=buildDailyGrowthGroups(allItems);
   const filtered=cursor===Number.MAX_SAFE_INTEGER?groups:groups.filter(g=>g.time<cursor);
   const slice=filtered.slice(0,limit);
   return {
    points:slice.map(g=>({
     id:g.id,
     time:g.time,
     firstTime:g.firstTime,
     day:g.day,
     syncCount:g.syncCount,
     snapshotIds:g.snapshotIds,
     grouped:'day',
     ...g.summary,
     baseline:g.baseline,
     provider:g.provider,
     changeCount:g.changeCount,
     prevRating:Number.isFinite(g.previous?.rating)?g.previous.rating:null,
     prevOp:Number.isFinite(g.previous?.op)?g.previous.op:null,
     prevPartial:Boolean(g.previous?.partial)
    })),
    grouped:'day',
    nextBefore:filtered.length>limit?slice[slice.length-1].time:null,
    scope:'本站保存的同步快照按自然日（北京时间）合并汇总（跨数据源与解除源后均永久保留）；更早的 OP 历史不会补造。'
   };
  }
  const allItems=await readUserUnifiedSnapshots238(user.id,env,withDigest);
  const filtered=cursor===Number.MAX_SAFE_INTEGER?allItems:allItems.filter(it=>it.time<cursor||it.id<cursor);
  const slice=filtered.slice(0,limit),digest=withDigest?await growthDigest(slice,env):null;
  return {points:slice.map(it=>({id:it.id,time:it.time,day:growthUtc8DayKey(it.time),...it.summary,provider:it.provider,line:it.line,changeCount:it.changeCount,...digest?.get(it.id),...(withChanges?{changes:it.changes.map(c=>[c.id,c.level_index,c.before,c.after,c.beforeMark,c.afterMark,c.kind])}:{})})),...(withChanges?{history:await playHistoryProgress(env,user.id)}:{}),nextBefore:filtered.length>limit?slice[slice.length-1].time:null,scope:'本站保存的同步快照（跨数据源与解除源后均永久保留）；更早的 OP 历史不会补造。'};
 }
 if(kind==='changes'){
  const page=Number(url.searchParams.get('page')||1);if(!Number.isSafeInteger(page)||page<1)throw new AppError('历史记录参数无效');
  if(groupMode==='day'){
   const rawDay=String(url.searchParams.get('day')||'').trim();
   const rawSnap=url.searchParams.get('snapshot');
   const snapId=rawSnap!=null&&rawSnap!==''?Number(rawSnap):null;
   if(rawDay&&!/^\d{4}-\d{2}-\d{2}$/.test(rawDay))throw new AppError('日期参数无效');
   if(!rawDay&&(!Number.isSafeInteger(snapId)||snapId<1))throw new AppError('历史记录参数无效');
   const allItems=await readUserUnifiedSnapshots238(user.id,env,true);
   const groups=buildDailyGrowthGroups(allItems);
   const hit=findDailyGrowthGroup(groups,{day:rawDay,snapshotId:snapId,provider:url.searchParams.get('provider')||'',region:url.searchParams.get('region')||''});
   if(!hit)throw new AppError('找不到这一天的同步记录',404);
   return {
    changes:hit.changes.slice((page-1)*20,page*20),
    total:hit.changes.length,
    page,
    time:hit.time,
    firstTime:hit.firstTime,
    day:hit.day,
    syncCount:hit.syncCount,
    snapshotIds:hit.snapshotIds,
    provider:hit.provider,
    region:hit.region,
    grouped:'day',
    baseline:hit.baseline
   };
  }
  const id=Number(url.searchParams.get('snapshot'));if(!Number.isSafeInteger(id)||id<1)throw new AppError('历史记录参数无效');
  let row=await env.DB.prepare('SELECT ss.changes,ss.recorded_at,ss.summary FROM source_snapshots ss INNER JOIN sources s ON s.id=ss.source_id WHERE ss.id=? AND s.user_id=?').bind(id,user.id).first();
  let changes=[],recordedAt=0,summaryObj={};
  if(row){changes=JSON.parse(row.changes||'[]');recordedAt=row.recorded_at;summaryObj=JSON.parse(row.summary||'{}');}
  else{
   const arch=(await readUserGrowthArchive238(user.id,env)).find(a=>Number(a.id)===id);
   if(!arch)throw new AppError('找不到这次同步记录',404);
   changes=Array.isArray(arch.changes)?arch.changes:[];recordedAt=Number(arch.time)||0;summaryObj=arch.summary||{};
  }
  return {changes:changes.slice((page-1)*20,page*20),total:changes.length,page,time:recordedAt,day:growthUtc8DayKey(recordedAt),baseline:!!summaryObj.baseline};
 }
 if(kind==='activity'){
  const day=url.searchParams.get('day'),ids=String(url.searchParams.get('sources')||'').split(',').filter(Boolean).slice(0,50);
  return day==null?growthActivity(user,env,ids):growthDayPlays(user,env,day,ids);
 }
 if(kind==='latest'||kind==='report'){
  const range=kind==='report'?growthRangeParams(url):null;
  if(range){
   const hit=foldGrowthRange(await readUserUnifiedSnapshots238(user.id,env,true),...range);
   return {snapshot:{id:hit.id,time:hit.time,firstTime:hit.firstTime,syncCount:hit.syncCount,snapshotIds:hit.snapshotIds,...hit.summary},previous:hit.previous,changes:hit.changes,total:hit.changes.length,firstTime:hit.firstTime,syncCount:hit.syncCount,snapshotIds:hit.snapshotIds};
  }
  // Latest or any specific historical snapshot (or UTC+8 daily aggregation) as the authoritative source for Growth/Attendance report.
  if(groupMode==='day'){
   const rawDay=String(url.searchParams.get('day')||'').trim();
   const rawSnap=url.searchParams.get('snapshot');
   const snapId=rawSnap!=null&&rawSnap!==''?Number(rawSnap):null;
   if(rawDay&&!/^\d{4}-\d{2}-\d{2}$/.test(rawDay))throw new AppError('日期参数无效');
   if(kind==='report'&&!rawDay&&(!Number.isSafeInteger(snapId)||snapId<1))throw new AppError('历史记录参数无效');
   const allItems=await readUserUnifiedSnapshots238(user.id,env,true);
   const groups=buildDailyGrowthGroups(allItems);
   const hit=kind==='report'
    ?findDailyGrowthGroup(groups,{day:rawDay,snapshotId:snapId,provider:url.searchParams.get('provider')||'',region:url.searchParams.get('region')||''})
    :findDailyGrowthGroup(groups,{provider:url.searchParams.get('provider')||'',region:url.searchParams.get('region')||''});
   if(!hit){
    if(kind==='report')throw new AppError('找不到这一天的同步记录',404);
    return {snapshot:null,previous:null,changes:[],total:0,grouped:'day',syncCount:0};
   }
   return {
    snapshot:{id:hit.id,time:hit.time,firstTime:hit.firstTime,day:hit.day,syncCount:hit.syncCount,snapshotIds:hit.snapshotIds,grouped:'day',...hit.summary,baseline:hit.baseline,provider:hit.provider},
    previous:hit.previous,
    changes:hit.changes.slice(0,200),
    total:hit.changes.length,
    truncated:hit.changes.length>200,
    day:hit.day,
    firstTime:hit.firstTime,
    syncCount:hit.syncCount,
    snapshotIds:hit.snapshotIds,
    grouped:'day'
   };
  }
  const snapId=kind==='report'?Number(url.searchParams.get('snapshot')):null;
  if(kind==='report'&&(!Number.isSafeInteger(snapId)||snapId<1))throw new AppError('历史记录参数无效');
  const allItems=await readUserUnifiedSnapshots238(user.id,env,true);
  const idx=kind==='report'?allItems.findIndex(it=>it.id===snapId):0;
  const hit=idx>=0?allItems[idx]:null;
  if(!hit){
   if(kind==='report')throw new AppError('找不到这次同步记录',404);
   return {snapshot:null,previous:null,changes:[],total:0};
  }
  const prevHit=earlierSnapshot(allItems,idx);
  const changes=Array.isArray(hit.changes)?hit.changes:[];
  const day=growthUtc8DayKey(hit.time);
  const sameDayCount=allItems.filter(it=>it.provider===hit.provider&&(it.summary?.region||'cn')===(hit.summary?.region||'cn')&&growthUtc8DayKey(it.time)===day).length;
  return {snapshot:{id:hit.id,time:hit.time,day,sameDayCount,...hit.summary,provider:hit.provider},previous:prevHit?prevHit.summary:null,changes,total:Math.max(changes.length,Number(hit.changeCount)||0),day,sameDayCount};
 }
 if(kind==='annual-plays'){
  const ids=(url.searchParams.get('sources')||'').split(',').slice(0,8),own=(await env.DB.prepare("SELECT id,provider,mode,json_extract(preferences,'$._server') server,json_extract(summary_meta,'$.jsonCatalog') jsonCatalog FROM sources WHERE user_id=? AND provider!='manual' AND id IN (SELECT value FROM json_each(?)) ORDER BY id").bind(user.id,JSON.stringify(ids)).all()).results||[];
  return annualPlays(env,user.id,own,annual231Year(url.searchParams.get('year')));
 }
 if(kind==='annual')return annualSourceView(env,source,annual231Year(url.searchParams.get('year')));
 if(source.provider!=='lxns'||source.mode==='developer')throw new AppError('这项历史需要绑定本人的落雪完整成绩',400,'LXNS_HISTORY_SOURCE');
 return lxns79Authorized(source,user,env,async credentials=>{
  const headers=credentials.mode==='personal'?{'X-User-Token':credentials.token}:{Authorization:'Bearer '+credentials.token};
  let path='user/chunithm/player/';
  // 23000 is the 中二节奏2026 curve, used by the annual report.
  if(kind==='trend')path+='trend?version='+(url.searchParams.get('version')==='23000'?23000:24000);
  else if(kind==='heatmap')path+='heatmap';
  else if(kind==='chart'){
   const id=Number(url.searchParams.get('song')),difficulty=Number(url.searchParams.get('difficulty'));if(!Number.isSafeInteger(id)||id<0||!Number.isInteger(difficulty)||difficulty<0||difficulty>4)throw new AppError('请选择有效谱面');path+='score/history?song_id='+id+'&level_index='+difficulty;
  }else if(kind==='collection'){
   const type=url.searchParams.get('type'),id=Number(url.searchParams.get('id'));if(!['trophy','character','plate','icon'].includes(type)||!Number.isSafeInteger(id)||id<1)throw new AppError('请选择有效收藏品');path+=type+'/'+id;
  }else throw new AppError('历史类型无效');
  return {kind,data:await lxns79API(path,headers,env,'读取落雪历史'),scope:'落雪已缓存的数据，历史上传时间不一定等于实际游玩时间。'};
 });
}
const collections79Cache=new Map();
async function collections79List(env,url){
 const type=url.searchParams.get('type')||'trophy',page=Number(url.searchParams.get('page')||1),search=String(url.searchParams.get('search')||'').normalize('NFKC').toLowerCase().slice(0,100);
 if(!['trophy','character','plate','icon'].includes(type)||!Number.isSafeInteger(page)||page<1||page>10000)throw new AppError('收藏品筛选无效');
 let cache=collections79Cache.get(type);if(!cache||cache.until<Date.now()){
  const data=await lxns79API('chunithm/'+type+'/list?version=24000',{},env,'读取收藏品列表'),key={trophy:'trophies',character:'characters',plate:'plates',icon:'icons'}[type],items=Array.isArray(data)?data:data[key];
  if(!Array.isArray(items))throw new AppError('落雪收藏品列表暂不可用',502,'LXNS_RESPONSE');cache={items,until:Date.now()+1800000};collections79Cache.set(type,cache);
 }
 const items=cache.items.filter(c=>Number.isSafeInteger(c.id)&&c.id>0&&(!search||String(c.name||'').normalize('NFKC').toLowerCase().includes(search)));
 return {items:items.slice((page-1)*20,page*20).map(c=>({id:c.id,name:String(c.name||'#'+c.id)})),total:items.length,page};
}
async function account79Route(request,env,url){
 if(url.pathname==='/api/collections/lxns'&&request.method==='GET')return json(await collections79List(env,url));
 if(url.pathname==='/api/lookup/lxns'&&request.method==='POST')return json(await lxns79Lookup(request,env));
 const growth=url.pathname.match(/^\/api\/sources\/([a-z0-9-]+)\/growth$/);if(growth&&request.method==='GET')return json(await source79Growth(request,env,url,growth[1]));
 if(url.pathname==='/api/account/lxns'&&request.method==='DELETE'){
  const user=await session(request,env),row=await env.DB.prepare('SELECT password_login_enabled FROM users WHERE id=?').bind(user.id).first();if(!row?.password_login_enabled)throw new AppError('请先设置本站密码，再解除落雪登录关联');
  await env.DB.prepare("DELETE FROM identities WHERE provider='lxns' AND user_id=?").bind(user.id).run();return json({ok:true});
 }
 if(url.pathname==='/api/account/password/set'&&request.method==='POST'){
  const user=await session(request,env),row=await env.DB.prepare('SELECT password_login_enabled FROM users WHERE id=?').bind(user.id).first();if(row?.password_login_enabled)throw new AppError('已有本站密码，请使用修改密码');
  const input=await body(request);if(!validPassword(input.password)||input.password!==input.confirmPassword)throw new AppError('密码至少10位，且两次输入必须相同');
  const salt=random();await env.DB.prepare('UPDATE users SET password_hash=?,password_salt=?,password_login_enabled=1 WHERE id=?').bind(await passwordHash(input.password,salt,env),salt,user.id).run();return json({ok:true});
 }
 return null;
}

// Recompute stored leaderboard metrics (cnOp/cnOpMax/cnOpMaxBase/cnOpPct/cnRating/earnedBoard)
// for a batch of verified sources. Used by the admin repair endpoint and by the hourly cron
// after a scheduled release goes live, so numerators and maxima always come from one catalog.
export async function recomputeSourceSummaries265(env,{offset=0,limit=10}={}){
 const rows=await env.DB.prepare("SELECT id,provider,payload,preferences,summary_meta FROM sources WHERE provider IN ('lxns','fish','direct') AND summary_meta IS NOT NULL ORDER BY id LIMIT ? OFFSET ?").bind(limit,offset).all();
 const out=[];
 for(const row of rows.results||[]){
  let payload={},pref={},summary={};
  try{payload=JSON.parse(row.payload||'{}');}catch{}
  pref=sourcePreferenceData(row);
  try{summary=JSON.parse(row.summary_meta||'{}');}catch{}
  const overseas=sourceOverseasRegion(row.provider,payload);
  if(overseas){
   const own=await computeOverseasMetrics(payload.scores||[],overseas,env).catch(()=>null);
   // Without that region's catalog keep the row as it is, and let the rest of the batch go on.
   if(!own){out.push({id:row.id,provider:row.provider,region:overseas,changed:false});continue;}
   const fixed={...summary,cnRating:null,cnOp:null,cnOpMax:null,cnOpPct:null};delete fixed.cnOpMaxBase;
   if(Number.isFinite(own.rating)){fixed.mateRating=own.rating;fixed.player={...(summary.player||{}),rating:own.rating};}
   if(!payload.partial&&own.earnedBoard)fixed.earnedBoard=own.earnedBoard;
   const changed=JSON.stringify(fixed)!==JSON.stringify(summary);
   if(changed)await env.DB.prepare('UPDATE sources SET summary_meta=? WHERE id=? AND summary_meta=?').bind(JSON.stringify(fixed),row.id,row.summary_meta||'{}').run();
   out.push({id:row.id,provider:row.provider,region:overseas,rating:own.rating,earnedBoard:fixed.earnedBoard,changed});
   continue;
  }
  const metrics=await computeCnStandardMetrics107(payload.scores||[],pref,env);
  const valid=!payload.partial&&Number.isFinite(metrics.cnOpMax)&&metrics.cnOpMax>0;
  const next={...summary};
  if(Number.isFinite(metrics.cnOp))next.cnOp=metrics.cnOp;
  if(Number.isFinite(metrics.cnOpMax))next.cnOpMax=metrics.cnOpMax;
  if(Number.isFinite(metrics.cnOpMaxBase))next.cnOpMaxBase=metrics.cnOpMaxBase;
  if(Number.isFinite(metrics.cnOpPct))next.cnOpPct=metrics.cnOpPct;else delete next.cnOpPct;
  if(Number.isFinite(metrics.cnRating))next.cnRating=metrics.cnRating;
  const synced=syncedPlayerStats(row.provider,payload.player);
  if(synced)next.synced=synced;else delete next.synced;
  if(valid){next.earnedBoard=metrics.earnedBoard||'none';next.boardVerifiedAt=Date.now();}
  const changed=JSON.stringify(next)!==JSON.stringify(summary);
  if(changed)await env.DB.prepare('UPDATE sources SET summary_meta=? WHERE id=? AND summary_meta=?').bind(JSON.stringify(next),row.id,row.summary_meta||'{}').run();
  out.push({id:row.id,provider:row.provider,cnOp:next.cnOp,cnOpMax:next.cnOpMax,earnedBoard:next.earnedBoard,syncedBoard:next.synced?.board??null,syncedOp:next.synced?.op??null,syncedOpPct:next.synced?.opPct??null,changed});
 }
 return {offset,nextOffset:offset+out.length,done:out.length<limit,rows:out};
}
const RELEASE_RECOMPUTE_KEY265='ops/release-recompute265.json';
// Hourly cron: when the CN release epoch changes (content enters the catalog or goes live),
// recompute every verified source in bounded batches; the cursor survives across runs.
export async function recomputeAfterRelease265(env,now=Date.now(),{budgetMs=20000,batch=25}={}){
 const r2=env?.SOCIAL_IMAGES;
 if(!env?.DB||!r2||typeof r2.get!=='function')return {ok:false,reason:'missing_bindings'};
 const epoch=releaseEpoch('cn',now);
 let state={};
 try{const obj=await r2.get(RELEASE_RECOMPUTE_KEY265);if(obj)state=JSON.parse(await obj.text());}catch{}
 if(state.epoch===epoch&&state.done)return {ok:true,epoch,skipped:true};
 // First run after deploy: remember the current epoch without touching stored data. A full
 // recompute of existing data is a separate, explicitly approved admin operation (op/repair).
 if(state.epoch==null){
  await r2.put(RELEASE_RECOMPUTE_KEY265,JSON.stringify({epoch,offset:0,done:true,seededAt:now}),{httpMetadata:{contentType:'application/json'}});
  return {ok:true,epoch,seeded:true};
 }
 if(state.epoch!==epoch)state={epoch,offset:0,done:false,startedAt:now};
 const started=Date.now();let processed=0;
 while(!state.done&&Date.now()-started<budgetMs){
  const res=await recomputeSourceSummaries265(env,{offset:state.offset,limit:batch});
  processed+=res.rows.length;state.offset=res.nextOffset;state.done=res.done;
 }
 if(state.done)state.finishedAt=Date.now();
 await r2.put(RELEASE_RECOMPUTE_KEY265,JSON.stringify(state),{httpMetadata:{contentType:'application/json'}});
 return {ok:true,epoch,processed,offset:state.offset,done:state.done};
}
