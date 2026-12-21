// DeepChuni Dev-Only Challenge System (挑战课题)
// - Admin publish/manage challenges with explicit songs, difficulties, multi-tier targets & rewards
// - Automatic consecutive-window `recents` verification on every score sync (order-independent)
// - Player play-proof image upload (R2 SOCIAL_IMAGES) & Admin manual review workflow
// - Zero drizzle migration conflict: creates isolated dev_challenge_* tables idempotently on first access
// - Hard-gated behind DEV_SITE === '1' (or ENABLE_DEV_CHALLENGES === '1' in tests)

const CHALLENGE_SCHEMA_READY=new WeakSet();
const CHALLENGE_DIFF_NAMES=['BASIC','ADVANCED','EXPERT','MASTER','ULTIMA',"WORLD'S END"];
const CHALLENGE_LAMP_RANK={'':0,fullcombo:1,alljustice:2,alljusticecritical:3};
const CHALLENGE_LAMP_LABELS={'':'不限',fullcombo:'FC',alljustice:'AJ',alljusticecritical:'AJC'};
const CHALLENGE_STATUSES=new Set(['active','paused','archived']);

function isChallengesEnabled(env){
 return String(env?.DEV_SITE||'')==='1'||String(env?.ENABLE_DEV_CHALLENGES||'')==='1';
}

function challengeProofKeys(id){
 return ['challenge-proof/'+id+'/full','challenge-proof/'+id+'/thumb'];
}

async function ensureChallengesSchema(env){
 if(!env?.DB)throw new AppError('数据库未就绪',503,'DB_MISSING');
 if(CHALLENGE_SCHEMA_READY.has(env.DB))return;
 const stmts=[
  `CREATE TABLE IF NOT EXISTS dev_challenges (
   id TEXT PRIMARY KEY,
   title TEXT NOT NULL,
   description TEXT NOT NULL DEFAULT '',
   songs_json TEXT NOT NULL,
   tiers_json TEXT NOT NULL,
   status TEXT NOT NULL DEFAULT 'active',
   starts_at INTEGER,
   ends_at INTEGER,
   sort_order INTEGER NOT NULL DEFAULT 0,
   created_by TEXT,
   created_at INTEGER NOT NULL,
   updated_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_dev_challenges_status_sort ON dev_challenges(status, sort_order, created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS dev_challenge_completions (
   id TEXT PRIMARY KEY,
   challenge_id TEXT NOT NULL,
   user_id TEXT NOT NULL,
   source_id TEXT,
   tier_id TEXT NOT NULL,
   tier_name TEXT NOT NULL,
   reward TEXT NOT NULL,
   verified_by TEXT NOT NULL,
   total_score INTEGER,
   matched_runs_json TEXT,
   submission_id TEXT,
   achieved_at INTEGER NOT NULL,
   updated_at INTEGER NOT NULL,
   UNIQUE(challenge_id, user_id)
  )`,
  `CREATE INDEX IF NOT EXISTS idx_dev_challenge_comp_user ON dev_challenge_completions(user_id, updated_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_dev_challenge_comp_ch ON dev_challenge_completions(challenge_id, updated_at DESC)`,
  `CREATE TABLE IF NOT EXISTS dev_challenge_submissions (
   id TEXT PRIMARY KEY,
   challenge_id TEXT NOT NULL,
   user_id TEXT NOT NULL,
   target_tier_id TEXT NOT NULL,
   target_tier_name TEXT NOT NULL,
   note TEXT NOT NULL DEFAULT '',
   image_ids_json TEXT NOT NULL,
   status TEXT NOT NULL DEFAULT 'pending',
   reviewed_by TEXT,
   review_note TEXT NOT NULL DEFAULT '',
   reviewed_at INTEGER,
   created_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_dev_challenge_sub_status ON dev_challenge_submissions(status, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_dev_challenge_sub_user ON dev_challenge_submissions(user_id, challenge_id, created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS dev_challenge_proof_images (
   id TEXT PRIMARY KEY,
   owner_id TEXT NOT NULL,
   submission_id TEXT,
   mime TEXT NOT NULL,
   thumb_mime TEXT NOT NULL,
   bytes INTEGER NOT NULL,
   width INTEGER NOT NULL,
   height INTEGER NOT NULL,
   ready INTEGER NOT NULL DEFAULT 0,
   created_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_dev_challenge_img_owner ON dev_challenge_proof_images(owner_id, submission_id, created_at)`
 ];
 for(const sql of stmts){
  await env.DB.prepare(sql).run();
 }
 CHALLENGE_SCHEMA_READY.add(env.DB);
}

function challengeSongCatalogMap(){
 const map=new Map();
 const addList=list=>{
  if(!Array.isArray(list))return;
  for(const s of list){
   const id=Number(s?.id);
   if(!Number.isInteger(id)||id<0||map.has(id))continue;
   map.set(id,s);
  }
 };
 if(typeof CATALOG==='object')addList(CATALOG?.songs);
 if(typeof DELETED_SONGS_JP==='object')addList(DELETED_SONGS_JP?.songs);
 return map;
}

function challengeCleanText(raw,maxLen,allowNewlines=false){
 const str=String(raw??'').replace(allowNewlines?/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g:/[\x00-\x1F\x7F]/g,'').trim();
 return str.slice(0,maxLen);
}

function normalizeChallengeSongs(rawSongs){
 if(!Array.isArray(rawSongs)||rawSongs.length<1||rawSongs.length>6){
  throw new AppError('课题歌曲数量须为 1–6 首',400);
 }
 const catMap=challengeSongCatalogMap();
 return rawSongs.map(item=>{
  const id=Number(item?.id??item?.songId);
  const diff=Number(item?.difficulty??item?.level_index);
  if(!Number.isSafeInteger(id)||id<0||id>99999999)throw new AppError('课题曲目 ID 无效',400);
  if(!Number.isInteger(diff)||diff<0||diff>5)throw new AppError('课题难度无效（须为 BASIC–WORLD\'S END）',400);
  const cat=catMap.get(id)||null;
  const diffMeta=(cat?.difficulties||[]).find(d=>Number(d.difficulty)===diff)||null;
  const title=challengeCleanText(item?.title||cat?.title||('曲目 #'+id),120)||('曲目 #'+id);
  const level=challengeCleanText(item?.level||diffMeta?.level||(diff===5?'WE':''),16);
  const rawConst=item?.constant??diffMeta?.level_value??diffMeta?.constant;
  const constant=Number.isFinite(Number(rawConst))?Number(Number(rawConst).toFixed(1)):null;
  return {id,difficulty:diff,title,level,constant};
 });
}

function normalizeChallengeTiers(rawTiers,songCount){
 if(!Array.isArray(rawTiers)||rawTiers.length<1||rawTiers.length>6){
  throw new AppError('请至少设置 1 个目标档位（最多 6 档）',400);
 }
 const maxTotal=songCount*1010000;
 const usedIds=new Set();
 return rawTiers.map((t,idx)=>{
  const name=challengeCleanText(t?.name,32);
  if(!name)throw new AppError(`第 ${idx+1} 档目标名称不能为空`,400);
  const reward=challengeCleanText(t?.reward,80);
  if(!reward)throw new AppError(`第 ${idx+1} 档目标奖励不能为空`,400);
  const rawTotal=t?.minTotalScore;
  let minTotalScore=null;
  if(rawTotal!==null&&rawTotal!==undefined&&String(rawTotal).trim()!==''){
   const n=Number(rawTotal);
   if(!Number.isInteger(n)||n<0||n>maxTotal)throw new AppError(`第 ${idx+1} 档总分要求须为 0–${maxTotal.toLocaleString()} 的整数`,400);
   minTotalScore=n;
  }
  const rawPer=t?.minPerSongScore;
  let minPerSongScore=null;
  if(rawPer!==null&&rawPer!==undefined&&String(rawPer).trim()!==''){
   const n=Number(rawPer);
   if(!Number.isInteger(n)||n<0||n>1010000)throw new AppError(`第 ${idx+1} 档单曲最低分须为 0–1,010,000 的整数`,400);
   minPerSongScore=n;
  }
  const rawLamp=String(t?.minLamp||'').trim().toLowerCase();
  if(!Object.hasOwn(CHALLENGE_LAMP_RANK,rawLamp))throw new AppError(`第 ${idx+1} 档达成灯要求无效`,400);
  let tid=challengeCleanText(t?.id,24).replace(/[^a-zA-Z0-9_-]/g,'');
  if(!tid||usedIds.has(tid))tid='tier_'+(idx+1);
  while(usedIds.has(tid))tid+='_x';
  usedIds.add(tid);
  return {id:tid,name,minTotalScore,minPerSongScore,minLamp:rawLamp,reward};
 });
}

function challengeLampRank(lamp){
 return CHALLENGE_LAMP_RANK[String(lamp||'').toLowerCase()]||0;
}

// Strict-dominance comparison first, falling back to tier order index so higher-tier targets always win
// even if an admin entered thresholds in descending order.
function compareChallengeTiers(a,b,tiers){
 if(!a&&!b)return 0;
 if(!a)return -1;
 if(!b)return 1;
 if(a.id===b.id)return 0;
 const aTot=a.minTotalScore??0,bTot=b.minTotalScore??0;
 const aPer=a.minPerSongScore??0,bPer=b.minPerSongScore??0;
 const aLamp=challengeLampRank(a.minLamp),bLamp=challengeLampRank(b.minLamp);
 const aDom=aTot>=bTot&&aPer>=bPer&&aLamp>=bLamp&&(aTot>bTot||aPer>bPer||aLamp>bLamp);
 const bDom=bTot>=aTot&&bPer>=aPer&&bLamp>=aLamp&&(bTot>aTot||bPer>aPer||bLamp>aLamp);
 if(aDom)return 1;
 if(bDom)return -1;
 const ia=tiers.findIndex(x=>x.id===a.id),ib=tiers.findIndex(x=>x.id===b.id);
 return ia-ib;
}

function parseChallengeRow(row){
 if(!row)return null;
 let songs=[],tiers=[];
 try{songs=JSON.parse(row.songs_json||'[]')||[];}catch{songs=[];}
 try{tiers=JSON.parse(row.tiers_json||'[]')||[];}catch{tiers=[];}
 return {
  id:row.id,
  title:row.title,
  description:row.description||'',
  songs,
  tiers,
  status:row.status||'active',
  startsAt:row.starts_at!=null?Number(row.starts_at):null,
  endsAt:row.ends_at!=null?Number(row.ends_at):null,
  sortOrder:Number(row.sort_order)||0,
  createdBy:row.created_by||null,
  createdAt:Number(row.created_at)||0,
  updatedAt:Number(row.updated_at)||0
 };
}

function parseRecentTimestampMs(rec){
 const raw=rec?.play_time??rec?.playTime??rec?.user_play_date??rec?.userPlayDate??null;
 if(raw==null||raw==='')return null;
 if(typeof raw==='number'&&Number.isFinite(raw))return raw>1e12?raw:raw*1000;
 const s=String(raw).trim();
 if(!s)return null;
 const ms=Date.parse(s.includes('T')||s.includes('Z')||/[+-]\d{2}:?\d{2}$/.test(s)?s:s.replace(' ','T')+'+08:00');
 return Number.isFinite(ms)?ms:null;
}

// Pure consecutive-window recent evaluator (order-independent multiset matching).
// `recents` preserves exact playlog order (newest-first or oldest-first — contiguous slices are identical).
function evaluateChallengeRecents(challenge,recents){
 const songs=Array.isArray(challenge?.songs)?challenge.songs:[];
 const tiers=Array.isArray(challenge?.tiers)?challenge.tiers:[];
 const k=songs.length;
 if(!k||!tiers.length||!Array.isArray(recents)||recents.length<k)return null;
 const need=new Map();
 for(const s of songs){
  const key=Number(s.id)+':'+Number(s.difficulty);
  need.set(key,(need.get(key)||0)+1);
 }
 // Keep every valid play record intact so unrelated songs played in between break consecutiveness!
 const plays=[];
 for(const r of recents){
  if(!r||typeof r!=='object')continue;
  const id=Number(r.id??r.song_id);
  const diff=Number(r.level_index??r.difficulty);
  const score=Number(r.score);
  if(!Number.isInteger(id)||!Number.isInteger(diff)||!Number.isFinite(score))continue;
  const normScore=Math.max(0,Math.min(1010000,Math.round(score)));
  const rawFc=String(r.full_combo??r.fullCombo??'').toLowerCase();
  const lamp=normScore===1010000?'alljusticecritical':(Object.hasOwn(CHALLENGE_LAMP_RANK,rawFc)?rawFc:'');
  plays.push({
   id,
   difficulty:diff,
   score:normScore,
   lamp,
   songName:String(r.song_name||r.title||''),
   playTime:r.play_time||r.user_play_date||null,
   playMs:parseRecentTimestampMs(r)
  });
 }
 if(plays.length<k)return null;
 let best=null;
 let bestWindowTotal=null;
 for(let i=0;i<=plays.length-k;i++){
  const win=plays.slice(i,i+k);
  const seen=new Map();
  let match=true;
  for(const p of win){
   const key=p.id+':'+p.difficulty;
   const req=need.get(key)||0;
   if(!req){match=false;break;}
   const next=(seen.get(key)||0)+1;
   if(next>req){match=false;break;}
   seen.set(key,next);
  }
  if(!match||seen.size!==need.size)continue;
  // Optional time-window check when play timestamps exist
  const allHaveMs=win.every(p=>p.playMs!=null);
  if(allHaveMs){
   if(challenge.startsAt!=null&&win.some(p=>p.playMs<challenge.startsAt))continue;
   if(challenge.endsAt!=null&&win.some(p=>p.playMs>challenge.endsAt))continue;
  }
  const totalScore=win.reduce((sum,p)=>sum+p.score,0);
  const minScore=win.reduce((m,p)=>Math.min(m,p.score),1010000);
  const minLampRank=win.reduce((m,p)=>Math.min(m,challengeLampRank(p.lamp)),3);
  if(bestWindowTotal===null||totalScore>bestWindowTotal)bestWindowTotal=totalScore;
  let winBestTier=null;
  for(const tier of tiers){
   if(tier.minTotalScore!=null&&totalScore<tier.minTotalScore)continue;
   if(tier.minPerSongScore!=null&&minScore<tier.minPerSongScore)continue;
   if(tier.minLamp&&minLampRank<challengeLampRank(tier.minLamp))continue;
   if(!winBestTier||compareChallengeTiers(tier,winBestTier,tiers)>0)winBestTier=tier;
  }
  if(!winBestTier)continue;
  const better=!best
   ||compareChallengeTiers(winBestTier,best.tier,tiers)>0
   ||(winBestTier.id===best.tier.id&&totalScore>best.totalScore);
  if(better){
   best={
    tier:winBestTier,
    totalScore,
    minScore,
    windowIndex:i,
    runs:win.map(p=>({id:p.id,difficulty:p.difficulty,score:p.score,full_combo:p.lamp||null,play_time:p.playTime||null}))
   };
  }
 }
 if(!best)return bestWindowTotal!==null?{matched:false,bestWindowTotal}:null;
 return {matched:true,...best};
}

async function reconcileChallengesAfterSync(user,recents,sourceId,env){
 if(!isChallengesEnabled(env)||!env?.DB||!user?.id||!Array.isArray(recents)||!recents.length)return [];
 try{
  await ensureChallengesSchema(env);
  const now=Date.now();
  const rows=(await env.DB.prepare("SELECT * FROM dev_challenges WHERE status='active' ORDER BY sort_order ASC, created_at DESC").all()).results||[];
  if(!rows.length)return [];
  const active=rows.map(parseChallengeRow).filter(ch=>
   ch&&ch.songs.length&&ch.tiers.length
   &&(ch.startsAt==null||now>=ch.startsAt)
   &&(ch.endsAt==null||now<=ch.endsAt)
  );
  if(!active.length)return [];
  const existingRows=(await env.DB.prepare('SELECT * FROM dev_challenge_completions WHERE user_id=?').bind(user.id).all()).results||[];
  const existingByCh=new Map(existingRows.map(r=>[r.challenge_id,r]));
  const newlyAchieved=[];
  for(const ch of active){
   const evalRes=evaluateChallengeRecents(ch,recents);
   if(!evalRes?.matched)continue;
   const prev=existingByCh.get(ch.id)||null;
   const prevTier=prev?(ch.tiers.find(t=>t.id===prev.tier_id)||{id:prev.tier_id,name:prev.tier_name,minTotalScore:0,minPerSongScore:0,minLamp:''}):null;
   const cmp=prev?compareChallengeTiers(evalRes.tier,prevTier,ch.tiers):1;
   if(!prev){
    await env.DB.prepare('INSERT INTO dev_challenge_completions(id,challenge_id,user_id,source_id,tier_id,tier_name,reward,verified_by,total_score,matched_runs_json,submission_id,achieved_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,NULL,?,?)')
     .bind(crypto.randomUUID(),ch.id,user.id,sourceId||null,evalRes.tier.id,evalRes.tier.name,evalRes.tier.reward,'auto_recent',evalRes.totalScore,JSON.stringify(evalRes.runs),now,now).run();
    newlyAchieved.push({
     challengeId:ch.id,
     title:ch.title,
     tierId:evalRes.tier.id,
     tierName:evalRes.tier.name,
     reward:evalRes.tier.reward,
     totalScore:evalRes.totalScore,
     upgraded:false
    });
   }else if(cmp>0){
    await env.DB.prepare('UPDATE dev_challenge_completions SET source_id=?,tier_id=?,tier_name=?,reward=?,verified_by=?,total_score=?,matched_runs_json=?,updated_at=? WHERE id=?')
     .bind(sourceId||null,evalRes.tier.id,evalRes.tier.name,evalRes.tier.reward,'auto_recent',evalRes.totalScore,JSON.stringify(evalRes.runs),now,prev.id).run();
    newlyAchieved.push({
     challengeId:ch.id,
     title:ch.title,
     tierId:evalRes.tier.id,
     tierName:evalRes.tier.name,
     reward:evalRes.tier.reward,
     totalScore:evalRes.totalScore,
     upgraded:true
    });
   }else if(cmp===0&&prev.verified_by==='auto_recent'&&Number(evalRes.totalScore||0)>Number(prev.total_score||0)){
    await env.DB.prepare('UPDATE dev_challenge_completions SET source_id=?,total_score=?,matched_runs_json=?,updated_at=? WHERE id=?')
     .bind(sourceId||null,evalRes.totalScore,JSON.stringify(evalRes.runs),now,prev.id).run();
   }
  }
  return newlyAchieved;
 }catch(err){
  console.warn('challenges.reconcile_failed',String(err?.message||err));
  return [];
 }
}

async function checkAllUserSourcesForChallenges(user,env){
 const rows=(await env.DB.prepare("SELECT id,payload FROM sources WHERE user_id=? AND provider!='manual' ORDER BY synced_at DESC").bind(user.id).all()).results||[];
 const allAchieved=[];
 const seen=new Map();
 let scannedSources=0,totalRecents=0;
 for(const src of rows){
  let payload={};
  try{payload=JSON.parse(src.payload||'{}')||{};}catch{continue;}
  const recents=Array.isArray(payload.recents)?payload.recents:[];
  scannedSources++;
  totalRecents+=recents.length;
  if(!recents.length)continue;
  const hit=await reconcileChallengesAfterSync(user,recents,src.id,env);
  for(const item of hit){
   seen.set(item.challengeId,item);
  }
 }
 for(const v of seen.values())allAchieved.push(v);
 return {completedChallenges:allAchieved,scannedSources,totalRecents};
}

async function isChallengeAdminRequest(request,env,user){
 if(user&&typeof isBoundAdmin222==='function'&&isBoundAdmin222(user,env))return true;
 if(env?.ADMIN_TOKEN){
  const rawCookie=(request.headers.get('Cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('chuni_admin='))?.slice(12)||'';
  const expected=await hash(String(env.ADMIN_TOKEN));
  if(rawCookie&&equal(rawCookie,expected))return true;
 }
 return false;
}

async function cleanupOrphanChallengeImages(env){
 if(!env?.DB||!env?.SOCIAL_IMAGES)return 0;
 const cutoff=Date.now()-86400000;
 const rows=(await env.DB.prepare('SELECT id FROM dev_challenge_proof_images WHERE submission_id IS NULL AND created_at<? LIMIT 40').bind(cutoff).all().catch(()=>({results:[]}))).results||[];
 if(!rows.length)return 0;
 for(const r of rows){
  const keys=challengeProofKeys(r.id);
  await Promise.allSettled(keys.map(k=>env.SOCIAL_IMAGES.delete(k)));
  await env.DB.prepare('DELETE FROM dev_challenge_proof_images WHERE id=?').bind(r.id).run().catch(()=>{});
 }
 return rows.length;
}

async function uploadChallengeProofImage(request,env,user){
 if(!env.SOCIAL_IMAGES)throw new AppError('图片存储暂未就绪，请稍后重试',503);
 await ensureChallengesSchema(env);
 const b=await body(request,3500000);
 if(!Number.isFinite(b.sourceSize)||b.sourceSize<1||b.sourceSize>10*1024*1024)throw new AppError('原始图片须小于 10MB',413);
 const image=socialBinaryImage100(b.data,b.mime,2*1024*1024);
 const thumb=socialBinaryImage100(b.thumbnail,b.thumbMime,160*1024);
 if(thumb.width>768||thumb.height>768)throw new AppError('缩略图尺寸无效',400);
 if(typeof wishRate==='function')await wishRate(request,env,'challenge_img',user.id,40);
 await cleanupOrphanChallengeImages(env).catch(()=>{});
 const id=crypto.randomUUID(),size=image.data.byteLength+thumb.data.byteLength,now=Date.now();
 await env.DB.prepare('INSERT INTO dev_challenge_proof_images(id,owner_id,submission_id,mime,thumb_mime,bytes,width,height,ready,created_at) VALUES(?,?,NULL,?,?,?,?,?,0,?)')
  .bind(id,user.id,image.mime,thumb.mime,size,image.width,image.height,now).run();
 const [fullKey,thumbKey]=challengeProofKeys(id);
 try{
  const writes=await Promise.allSettled([
   env.SOCIAL_IMAGES.put(fullKey,image.data,{httpMetadata:{contentType:image.mime}}),
   env.SOCIAL_IMAGES.put(thumbKey,thumb.data,{httpMetadata:{contentType:thumb.mime}})
  ]);
  if(writes.some(r=>r.status==='rejected'))throw Error('R2 write failed');
  await env.DB.prepare('UPDATE dev_challenge_proof_images SET ready=1 WHERE id=? AND owner_id=?').bind(id,user.id).run();
 }catch{
  await env.DB.prepare('DELETE FROM dev_challenge_proof_images WHERE id=?').bind(id).run().catch(()=>{});
  await Promise.allSettled([env.SOCIAL_IMAGES.delete(fullKey),env.SOCIAL_IMAGES.delete(thumbKey)]);
  throw new AppError('图片上传失败，请重试',502);
 }
 return {id,width:image.width,height:image.height,bytes:size,url:'/api/challenges/proof-image/'+id,thumbUrl:'/api/challenges/proof-image/'+id+'?size=thumb'};
}

async function serveChallengeProofImage(request,env,id,url){
 await ensureChallengesSchema(env);
 if(!env.SOCIAL_IMAGES)throw new AppError('图片存储暂未就绪',503);
 const row=await env.DB.prepare('SELECT id,owner_id,mime,thumb_mime,ready FROM dev_challenge_proof_images WHERE id=?').bind(id).first();
 if(!row?.ready)throw new AppError('图片不存在',404);
 const user=await session(request,env,false).catch(()=>null);
 const isAdmin=await isChallengeAdminRequest(request,env,user);
 if(!isAdmin&&(!user||user.id!==row.owner_id))throw new AppError('图片不存在或无权访问',404);
 const isThumb=url.searchParams.get('size')==='thumb';
 const obj=await env.SOCIAL_IMAGES.get(challengeProofKeys(id)[isThumb?1:0]);
 if(!obj)throw new AppError('图片不存在',404);
 return new Response(obj.body,{
  headers:{
   ...security,
   'Content-Type':isThumb?row.thumb_mime:row.mime,
   'Content-Disposition':'inline',
   'Content-Security-Policy':"default-src 'none'; sandbox",
   'Cache-Control':'private, no-store',
   'Cross-Origin-Resource-Policy':'same-origin',
   'X-Content-Type-Options':'nosniff'
  }
 });
}

function searchCatalogSongsForChallenge(rawQ){
 const q=String(rawQ||'').trim();
 const catMap=challengeSongCatalogMap();
 const all=[...catMap.values()].filter(s=>Array.isArray(s.difficulties)&&s.difficulties.length);
 const mapOut=s=>({
  id:Number(s.id),
  title:s.title||('曲目 #'+s.id),
  artist:s.artist||'',
  genre:s.genre||'',
  jacket:'/jacket/'+s.id+'?v=90',
  difficulties:(s.difficulties||[]).filter(d=>d&&d.difficulty>=0&&d.difficulty<=5).sort((a,b)=>a.difficulty-b.difficulty).map(d=>({
   difficulty:Number(d.difficulty),
   name:CHALLENGE_DIFF_NAMES[Number(d.difficulty)]||'DIFF',
   level:d.level||(d.difficulty===5?'WE':''),
   constant:Number.isFinite(Number(d.level_value??d.constant))?Number(Number(d.level_value??d.constant).toFixed(1)):null
  }))
 });
 if(!q){
  return all
   .filter(s=>(s.difficulties||[]).some(d=>d.difficulty===3&&Number(d.level_value||0)>=14.5))
   .slice(0,18)
   .map(mapOut);
 }
 const nq=q.normalize('NFKC').toLowerCase();
 const compactQ=nq.replace(/[\s\u3000]+/g,'');
 const isNum=/^\d{1,8}$/.test(compactQ);
 const scored=[];
 const aliasesObj=typeof BUILTIN_ALIASES==='object'&&BUILTIN_ALIASES?BUILTIN_ALIASES:{};
 const pinyinObj=typeof PINYIN==='object'&&PINYIN?PINYIN:{};
 for(const s of all){
  const sid=String(s.id);
  const title=String(s.title||'').normalize('NFKC').toLowerCase();
  const artist=String(s.artist||'').normalize('NFKC').toLowerCase();
  const rawAl=aliasesObj[sid]||aliasesObj[s.id]||[];
  const aliases=Array.isArray(rawAl)?rawAl.map(a=>String(a||'').normalize('NFKC').toLowerCase()):[];
  const py=String(pinyinObj[sid]||pinyinObj[s.id]||'').toLowerCase();
  let rank=0;
  if(isNum&&sid===compactQ)rank=100;
  else if(title===nq)rank=95;
  else if(aliases.some(a=>a===nq))rank=90;
  else if(title.startsWith(nq))rank=82;
  else if(title.includes(nq))rank=74;
  else if(aliases.some(a=>a.includes(nq)))rank=68;
  else if(py&&(py.includes(compactQ)||py.includes(nq)))rank=58;
  else if(artist.includes(nq))rank=46;
  else if(isNum&&sid.includes(compactQ))rank=40;
  if(rank>0)scored.push({rank,s});
 }
 scored.sort((a,b)=>(b.rank-a.rank)||(Number(a.s.id)-Number(b.s.id)));
 return scored.slice(0,24).map(x=>mapOut(x.s));
}

async function listChallengesForPlayer(env,user){
 await ensureChallengesSchema(env);
 const chRows=(await env.DB.prepare("SELECT * FROM dev_challenges WHERE status IN ('active','paused') ORDER BY CASE status WHEN 'active' THEN 0 ELSE 1 END, sort_order ASC, created_at DESC").all()).results||[];
 const challenges=chRows.map(parseChallengeRow);
 const chIds=challenges.map(c=>c.id);
 const countsMap=new Map();
 if(chIds.length){
  const ph=chIds.map(()=>'?').join(',');
  const cRes=(await env.DB.prepare(`SELECT challenge_id, COUNT(*) AS n FROM dev_challenge_completions WHERE challenge_id IN (${ph}) GROUP BY challenge_id`).bind(...chIds).all()).results||[];
  for(const r of cRes)countsMap.set(r.challenge_id,Number(r.n)||0);
 }
 const myCompMap=new Map();
 const mySubsMap=new Map();
 if(user?.id&&chIds.length){
  const ph=chIds.map(()=>'?').join(',');
  const [compRes,subRes]=await Promise.all([
   env.DB.prepare(`SELECT * FROM dev_challenge_completions WHERE user_id=? AND challenge_id IN (${ph})`).bind(user.id,...chIds).all(),
   env.DB.prepare(`SELECT * FROM dev_challenge_submissions WHERE user_id=? AND challenge_id IN (${ph}) ORDER BY created_at DESC`).bind(user.id,...chIds).all()
  ]);
  for(const c of (compRes.results||[]))myCompMap.set(c.challenge_id,c);
  for(const s of (subRes.results||[])){
   if(!mySubsMap.has(s.challenge_id))mySubsMap.set(s.challenge_id,[]);
   let imgIds=[];try{imgIds=JSON.parse(s.image_ids_json||'[]')||[];}catch{}
   mySubsMap.get(s.challenge_id).push({
    id:s.id,
    targetTierId:s.target_tier_id,
    targetTierName:s.target_tier_name,
    note:s.note||'',
    images:imgIds.map(id=>({id,url:'/api/challenges/proof-image/'+id,thumbUrl:'/api/challenges/proof-image/'+id+'?size=thumb'})),
    status:s.status,
    reviewNote:s.review_note||'',
    reviewedAt:s.reviewed_at!=null?Number(s.reviewed_at):null,
    createdAt:Number(s.created_at)||0
   });
  }
 }
 const items=challenges.map(ch=>{
  const comp=myCompMap.get(ch.id)||null;
  let matchedRuns=[];
  if(comp?.matched_runs_json){try{matchedRuns=JSON.parse(comp.matched_runs_json)||[];}catch{}}
  return {
   ...ch,
   songs:ch.songs.map(s=>({...s,jacket:'/jacket/'+s.id+'?v=90',diffName:CHALLENGE_DIFF_NAMES[s.difficulty]||'DIFF'})),
   clearedCount:countsMap.get(ch.id)||0,
   myCompletion:comp?{
    tierId:comp.tier_id,
    tierName:comp.tier_name,
    reward:comp.reward,
    verifiedBy:comp.verified_by,
    totalScore:comp.total_score!=null?Number(comp.total_score):null,
    matchedRuns,
    achievedAt:Number(comp.achieved_at)||0,
    updatedAt:Number(comp.updated_at)||0
   }:null,
   mySubmissions:(mySubsMap.get(ch.id)||[]).slice(0,5)
  };
 });
 const activeCount=items.filter(c=>c.status==='active').length;
 const clearedByMe=items.filter(c=>c.myCompletion).length;
 const pendingByMe=items.filter(c=>c.mySubmissions.some(s=>s.status==='pending')).length;
 return {
  challenges:items,
  summary:{total:items.length,activeCount,clearedByMe,pendingByMe},
  loggedIn:Boolean(user?.id)
 };
}

async function challengesAPI(request,env,url,ctx=null){
 const path=url.pathname,method=request.method;
 if(path!=='/api/challenges'&&!path.startsWith('/api/challenges/'))return null;
 if(!isChallengesEnabled(env))return json({error:'挑战课题功能仅在测试站开放'},404);
 requireDB(env);
 await ensureChallengesSchema(env);

 if(path==='/api/challenges'&&method==='GET'){
  const user=await session(request,env,false).catch(()=>null);
  return json(await listChallengesForPlayer(env,user));
 }
 if(path==='/api/challenges/summary'&&method==='GET'){
  const user=await session(request,env,false).catch(()=>null);
  const activeRow=await env.DB.prepare("SELECT COUNT(*) AS n FROM dev_challenges WHERE status='active'").first();
  let clearedByMe=0,pendingByMe=0;
  if(user?.id){
   const [cRow,pRow]=await Promise.all([
    env.DB.prepare("SELECT COUNT(*) AS n FROM dev_challenge_completions c JOIN dev_challenges ch ON ch.id=c.challenge_id WHERE c.user_id=? AND ch.status IN ('active','paused')").bind(user.id).first(),
    env.DB.prepare("SELECT COUNT(*) AS n FROM dev_challenge_submissions WHERE user_id=? AND status='pending'").bind(user.id).first()
   ]);
   clearedByMe=Number(cRow?.n)||0;
   pendingByMe=Number(pRow?.n)||0;
  }
  return json({activeCount:Number(activeRow?.n)||0,clearedByMe,pendingByMe,loggedIn:Boolean(user?.id)});
 }
 if(path==='/api/challenges/check'&&method==='POST'){
  const user=await session(request,env);
  if(typeof wishRate==='function')await wishRate(request,env,'challenge_chk',user.id,30);
  const res=await checkAllUserSourcesForChallenges(user,env);
  return json({ok:true,...res});
 }
 if(path==='/api/challenges/proof-image'&&method==='POST'){
  const user=await session(request,env);
  return json(await uploadChallengeProofImage(request,env,user),201);
 }
 const imgMatch=/^\/api\/challenges\/proof-image\/([a-f0-9-]{36})$/.exec(path);
 if(imgMatch){
  if(method==='GET')return await serveChallengeProofImage(request,env,imgMatch[1],url);
  if(method==='DELETE'){
   const user=await session(request,env);
   const row=await env.DB.prepare('SELECT id FROM dev_challenge_proof_images WHERE id=? AND owner_id=? AND submission_id IS NULL').bind(imgMatch[1],user.id).first();
   if(!row)throw new AppError('图片不存在或已提交审核',404);
   await env.DB.prepare('DELETE FROM dev_challenge_proof_images WHERE id=?').bind(row.id).run();
   if(env.SOCIAL_IMAGES)await Promise.allSettled(challengeProofKeys(row.id).map(k=>env.SOCIAL_IMAGES.delete(k)));
   return json({ok:true});
  }
  return json({error:'不支持此操作'},405);
 }
 const subMatch=/^\/api\/challenges\/([a-zA-Z0-9_-]{4,64})\/submissions$/.exec(path);
 if(subMatch&&method==='POST'){
  const user=await session(request,env);
  const challengeId=subMatch[1];
  const chRow=await env.DB.prepare('SELECT * FROM dev_challenges WHERE id=?').bind(challengeId).first();
  const ch=parseChallengeRow(chRow);
  if(!ch||ch.status!=='active')throw new AppError('该课题不存在或已结束，无法提交人工审核',404);
  if(typeof wishRate==='function')await wishRate(request,env,'challenge_sub',user.id,15);
  const b=await body(request,16384);
  const targetTier=ch.tiers.find(t=>t.id===String(b.targetTierId||''))||ch.tiers[0];
  if(!targetTier)throw new AppError('请选择有效的目标档位',400);
  const rawImgs=Array.isArray(b.imageIds)?b.imageIds:[];
  const imageIds=[...new Set(rawImgs.map(x=>String(x||'').trim()).filter(x=>/^[a-f0-9-]{36}$/.test(x)))];
  if(!imageIds.length||imageIds.length>4)throw new AppError('请上传 1–4 张游玩结算截图',400);
  const note=challengeCleanText(b.note,300,true);
  const ph=imageIds.map(()=>'?').join(',');
  const ownedImgs=(await env.DB.prepare(`SELECT id FROM dev_challenge_proof_images WHERE owner_id=? AND ready=1 AND submission_id IS NULL AND id IN (${ph})`).bind(user.id,...imageIds).all()).results||[];
  if(ownedImgs.length!==imageIds.length)throw new AppError('部分上传图片无效或已使用，请重新上传',400);
  const pendingRow=await env.DB.prepare("SELECT COUNT(*) AS n FROM dev_challenge_submissions WHERE user_id=? AND challenge_id=? AND status='pending'").bind(user.id,ch.id).first();
  if(Number(pendingRow?.n||0)>=2)throw new AppError('该课题已有待审核记录，请等待管理员处理后再提交',429);
  const subId=crypto.randomUUID(),now=Date.now();
  await env.DB.batch([
   env.DB.prepare("INSERT INTO dev_challenge_submissions(id,challenge_id,user_id,target_tier_id,target_tier_name,note,image_ids_json,status,review_note,created_at) VALUES(?,?,?,?,?,?,?,'pending','',?)")
    .bind(subId,ch.id,user.id,targetTier.id,targetTier.name,note,JSON.stringify(imageIds),now),
   env.DB.prepare(`UPDATE dev_challenge_proof_images SET submission_id=? WHERE owner_id=? AND submission_id IS NULL AND id IN (${ph})`)
    .bind(subId,user.id,...imageIds)
  ]);
  return json({ok:true,submission:{id:subId,challengeId:ch.id,targetTierId:targetTier.id,targetTierName:targetTier.name,status:'pending',createdAt:now}},201);
 }
 return json({error:'接口不存在'},404);
}

export async function challengesAdminAPI(request,env,ctx=null,adminActor=null){
 const url=new URL(request.url),path=url.pathname,method=request.method;
 const prefix='/api/admin/console/challenges';
 if(path!==prefix&&!path.startsWith(prefix+'/'))return null;
 if(!isChallengesEnabled(env))return json({error:'挑战课题仅在测试站可用'},404);
 requireDB(env);
 await ensureChallengesSchema(env);

 if(path===prefix+'/songs'&&method==='GET'){
  return json({songs:searchCatalogSongsForChallenge(url.searchParams.get('q')||'')});
 }
 if(path===prefix&&method==='GET'){
  const [chRes,compRes,subRes]=await Promise.all([
   env.DB.prepare('SELECT * FROM dev_challenges ORDER BY sort_order ASC, created_at DESC').all(),
   env.DB.prepare('SELECT challenge_id, verified_by, COUNT(*) AS n FROM dev_challenge_completions GROUP BY challenge_id, verified_by').all(),
   env.DB.prepare('SELECT challenge_id, status, COUNT(*) AS n FROM dev_challenge_submissions GROUP BY challenge_id, status').all()
  ]);
  const compCounts=new Map(),subCounts=new Map();
  let totalCompletions=0,pendingReviews=0;
  for(const r of (compRes.results||[])){
   const cur=compCounts.get(r.challenge_id)||{total:0,auto:0,manual:0};
   const n=Number(r.n)||0;
   cur.total+=n;
   if(r.verified_by==='manual_admin')cur.manual+=n;else cur.auto+=n;
   totalCompletions+=n;
   compCounts.set(r.challenge_id,cur);
  }
  for(const r of (subRes.results||[])){
   const cur=subCounts.get(r.challenge_id)||{pending:0,approved:0,rejected:0};
   const n=Number(r.n)||0;
   if(Object.hasOwn(cur,r.status))cur[r.status]+=n;
   if(r.status==='pending')pendingReviews+=n;
   subCounts.set(r.challenge_id,cur);
  }
  const challenges=(chRes.results||[]).map(row=>{
   const ch=parseChallengeRow(row);
   const cc=compCounts.get(ch.id)||{total:0,auto:0,manual:0};
   const sc=subCounts.get(ch.id)||{pending:0,approved:0,rejected:0};
   return {
    ...ch,
    songs:ch.songs.map(s=>({...s,jacket:'/jacket/'+s.id+'?v=90',diffName:CHALLENGE_DIFF_NAMES[s.difficulty]||'DIFF'})),
    stats:{completions:cc.total,autoCompletions:cc.auto,manualCompletions:cc.manual,pendingSubmissions:sc.pending,approvedSubmissions:sc.approved,rejectedSubmissions:sc.rejected}
   };
  });
  return json({
   challenges,
   summary:{
    totalChallenges:challenges.length,
    activeChallenges:challenges.filter(c=>c.status==='active').length,
    totalCompletions,
    pendingReviews
   }
  });
 }
 if(path===prefix&&method==='POST'){
  const b=await body(request,32768);
  const title=challengeCleanText(b.title,64);
  if(!title)throw new AppError('请填写课题名称（1–64 字）',400);
  const description=challengeCleanText(b.description,600,true);
  const songs=normalizeChallengeSongs(b.songs);
  const tiers=normalizeChallengeTiers(b.tiers,songs.length);
  const status=CHALLENGE_STATUSES.has(String(b.status||'active'))?String(b.status||'active'):'active';
  const startsAt=b.startsAt!=null&&b.startsAt!==''&&Number.isFinite(Number(b.startsAt))?Number(b.startsAt):null;
  const endsAt=b.endsAt!=null&&b.endsAt!==''&&Number.isFinite(Number(b.endsAt))?Number(b.endsAt):null;
  if(startsAt!=null&&endsAt!=null&&endsAt<=startsAt)throw new AppError('结束时间必须晚于开始时间',400);
  const sortOrder=Number.isInteger(Number(b.sortOrder))?Math.max(-999,Math.min(999,Number(b.sortOrder))):0;
  const id='ch_'+crypto.randomUUID().replace(/-/g,'').slice(0,16),now=Date.now();
  await env.DB.prepare('INSERT INTO dev_challenges(id,title,description,songs_json,tiers_json,status,starts_at,ends_at,sort_order,created_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)')
   .bind(id,title,description,JSON.stringify(songs),JSON.stringify(tiers),status,startsAt,endsAt,sortOrder,adminActor?.username||'admin',now,now).run();
  return json({ok:true,id,challenge:{id,title,description,songs,tiers,status,startsAt,endsAt,sortOrder,createdAt:now,updatedAt:now}},201);
 }
 if(path===prefix+'/submissions'&&method==='GET'){
  const st=String(url.searchParams.get('status')||'pending').trim();
  const challengeId=String(url.searchParams.get('challengeId')||'').trim();
  const conds=[],args=[];
  if(['pending','approved','rejected'].includes(st)){conds.push('s.status=?');args.push(st);}
  if(challengeId){conds.push('s.challenge_id=?');args.push(challengeId);}
  const where=conds.length?' WHERE '+conds.join(' AND '):'';
  const [rowsRes,cntRes]=await Promise.all([
   env.DB.prepare(`SELECT s.*,u.username,u.display_name,ch.title AS challenge_title,ch.tiers_json,ch.songs_json FROM dev_challenge_submissions s LEFT JOIN users u ON u.id=s.user_id LEFT JOIN dev_challenges ch ON ch.id=s.challenge_id${where} ORDER BY CASE s.status WHEN 'pending' THEN 0 ELSE 1 END, s.created_at DESC LIMIT 120`).bind(...args).all(),
   env.DB.prepare('SELECT status, COUNT(*) AS n FROM dev_challenge_submissions GROUP BY status').all()
  ]);
  const counts={all:0,pending:0,approved:0,rejected:0};
  for(const r of (cntRes.results||[])){
   const n=Number(r.n)||0;
   counts.all+=n;
   if(Object.hasOwn(counts,r.status))counts[r.status]+=n;
  }
  const submissions=(rowsRes.results||[]).map(s=>{
   let imgIds=[],tiers=[],songs=[];
   try{imgIds=JSON.parse(s.image_ids_json||'[]')||[];}catch{}
   try{tiers=JSON.parse(s.tiers_json||'[]')||[];}catch{}
   try{songs=JSON.parse(s.songs_json||'[]')||[];}catch{}
   return {
    id:s.id,
    challengeId:s.challenge_id,
    challengeTitle:s.challenge_title||'（已删除课题）',
    challengeTiers:tiers,
    challengeSongs:songs,
    userId:s.user_id,
    username:s.username||'unknown',
    displayName:s.display_name||s.username||'未知玩家',
    targetTierId:s.target_tier_id,
    targetTierName:s.target_tier_name,
    note:s.note||'',
    images:imgIds.map(id=>({id,url:'/api/challenges/proof-image/'+id,thumbUrl:'/api/challenges/proof-image/'+id+'?size=thumb'})),
    status:s.status,
    reviewedBy:s.reviewed_by||null,
    reviewNote:s.review_note||'',
    reviewedAt:s.reviewed_at!=null?Number(s.reviewed_at):null,
    createdAt:Number(s.created_at)||0
   };
  });
  return json({submissions,counts});
 }
 const reviewMatch=/^\/api\/admin\/console\/challenges\/submissions\/([a-f0-9-]{36})\/review$/.exec(path);
 if(reviewMatch&&method==='POST'){
  const subId=reviewMatch[1];
  const sub=await env.DB.prepare('SELECT * FROM dev_challenge_submissions WHERE id=?').bind(subId).first();
  if(!sub)throw new AppError('审核记录不存在',404);
  const b=await body(request,8192);
  const decision=String(b.decision||'').trim();
  if(!['approved','rejected'].includes(decision))throw new AppError('审核结果须为 approved 或 rejected',400);
  const reviewNote=challengeCleanText(b.reviewNote,240,true);
  const now=Date.now(),reviewer=adminActor?.username||'admin';
  if(decision==='rejected'){
   await env.DB.prepare("UPDATE dev_challenge_submissions SET status='rejected',reviewed_by=?,review_note=?,reviewed_at=? WHERE id=?")
    .bind(reviewer,reviewNote,now,sub.id).run();
   return json({ok:true,id:sub.id,status:'rejected'});
  }
  const chRow=await env.DB.prepare('SELECT * FROM dev_challenges WHERE id=?').bind(sub.challenge_id).first();
  const ch=parseChallengeRow(chRow);
  if(!ch)throw new AppError('关联课题已被删除，无法通过审核',404);
  const chosenTier=ch.tiers.find(t=>t.id===String(b.tierId||sub.target_tier_id))||ch.tiers.find(t=>t.id===sub.target_tier_id)||ch.tiers[0];
  if(!chosenTier)throw new AppError('目标档位无效',400);
  const prev=await env.DB.prepare('SELECT * FROM dev_challenge_completions WHERE challenge_id=? AND user_id=?').bind(ch.id,sub.user_id).first();
  const prevTier=prev?(ch.tiers.find(t=>t.id===prev.tier_id)||{id:prev.tier_id,name:prev.tier_name,minTotalScore:0,minPerSongScore:0,minLamp:''}):null;
  const shouldUpdateComp=!prev||compareChallengeTiers(chosenTier,prevTier,ch.tiers)>=0;
  const ops=[
   env.DB.prepare("UPDATE dev_challenge_submissions SET status='approved',target_tier_id=?,target_tier_name=?,reviewed_by=?,review_note=?,reviewed_at=? WHERE id=?")
    .bind(chosenTier.id,chosenTier.name,reviewer,reviewNote,now,sub.id)
  ];
  if(!prev){
   ops.push(env.DB.prepare("INSERT INTO dev_challenge_completions(id,challenge_id,user_id,source_id,tier_id,tier_name,reward,verified_by,total_score,matched_runs_json,submission_id,achieved_at,updated_at) VALUES(?,?,?,NULL,?,?,?,'manual_admin',NULL,NULL,?,?,?)")
    .bind(crypto.randomUUID(),ch.id,sub.user_id,chosenTier.id,chosenTier.name,chosenTier.reward,sub.id,now,now));
  }else if(shouldUpdateComp){
   ops.push(env.DB.prepare("UPDATE dev_challenge_completions SET tier_id=?,tier_name=?,reward=?,verified_by='manual_admin',total_score=NULL,matched_runs_json=NULL,submission_id=?,updated_at=? WHERE id=?")
    .bind(chosenTier.id,chosenTier.name,chosenTier.reward,sub.id,now,prev.id));
  }
  await env.DB.batch(ops);
  return json({ok:true,id:sub.id,status:'approved',tierId:chosenTier.id,tierName:chosenTier.name,reward:chosenTier.reward});
 }
 const chItemMatch=/^\/api\/admin\/console\/challenges\/([a-zA-Z0-9_-]{4,64})(?:\/(completions))?$/.exec(path);
 if(chItemMatch){
  const chId=chItemMatch[1],subPath=chItemMatch[2];
  const existingRow=await env.DB.prepare('SELECT * FROM dev_challenges WHERE id=?').bind(chId).first();
  const existing=parseChallengeRow(existingRow);
  if(!existing)throw new AppError('课题不存在',404);
  if(subPath==='completions'&&method==='GET'){
   const rows=(await env.DB.prepare('SELECT c.*,u.username,u.display_name FROM dev_challenge_completions c LEFT JOIN users u ON u.id=c.user_id WHERE c.challenge_id=? ORDER BY c.updated_at DESC LIMIT 200').bind(chId).all()).results||[];
   return json({
    challengeId:chId,
    title:existing.title,
    completions:rows.map(r=>({
     id:r.id,
     userId:r.user_id,
     username:r.username||'unknown',
     displayName:r.display_name||r.username||'未知玩家',
     tierId:r.tier_id,
     tierName:r.tier_name,
     reward:r.reward,
     verifiedBy:r.verified_by,
     totalScore:r.total_score!=null?Number(r.total_score):null,
     achievedAt:Number(r.achieved_at)||0,
     updatedAt:Number(r.updated_at)||0
    }))
   });
  }
  if(!subPath&&method==='PATCH'){
   const b=await body(request,32768);
   const title=b.title!==undefined?challengeCleanText(b.title,64):existing.title;
   if(!title)throw new AppError('课题名称不能为空',400);
   const description=b.description!==undefined?challengeCleanText(b.description,600,true):existing.description;
   const songs=b.songs!==undefined?normalizeChallengeSongs(b.songs):existing.songs;
   const tiers=b.tiers!==undefined?normalizeChallengeTiers(b.tiers,songs.length):existing.tiers;
   const status=b.status!==undefined?(CHALLENGE_STATUSES.has(String(b.status))?String(b.status):existing.status):existing.status;
   const startsAt=b.startsAt!==undefined?(b.startsAt!=null&&b.startsAt!==''&&Number.isFinite(Number(b.startsAt))?Number(b.startsAt):null):existing.startsAt;
   const endsAt=b.endsAt!==undefined?(b.endsAt!=null&&b.endsAt!==''&&Number.isFinite(Number(b.endsAt))?Number(b.endsAt):null):existing.endsAt;
   if(startsAt!=null&&endsAt!=null&&endsAt<=startsAt)throw new AppError('结束时间必须晚于开始时间',400);
   const sortOrder=b.sortOrder!==undefined&&Number.isInteger(Number(b.sortOrder))?Math.max(-999,Math.min(999,Number(b.sortOrder))):existing.sortOrder;
   const now=Date.now();
   await env.DB.prepare('UPDATE dev_challenges SET title=?,description=?,songs_json=?,tiers_json=?,status=?,starts_at=?,ends_at=?,sort_order=?,updated_at=? WHERE id=?')
    .bind(title,description,JSON.stringify(songs),JSON.stringify(tiers),status,startsAt,endsAt,sortOrder,now,chId).run();
   return json({ok:true,id:chId,status,updatedAt:now});
  }
  if(!subPath&&method==='DELETE'){
   const subRows=(await env.DB.prepare('SELECT id FROM dev_challenge_submissions WHERE challenge_id=?').bind(chId).all()).results||[];
   const subIds=subRows.map(r=>r.id);
   let imgIds=[];
   if(subIds.length){
    const ph=subIds.map(()=>'?').join(',');
    const imgRows=(await env.DB.prepare(`SELECT id FROM dev_challenge_proof_images WHERE submission_id IN (${ph})`).bind(...subIds).all()).results||[];
    imgIds=imgRows.map(r=>r.id);
   }
   const ops=[
    env.DB.prepare('DELETE FROM dev_challenge_completions WHERE challenge_id=?').bind(chId),
    env.DB.prepare('DELETE FROM dev_challenge_submissions WHERE challenge_id=?').bind(chId),
    env.DB.prepare('DELETE FROM dev_challenges WHERE id=?').bind(chId)
   ];
   if(imgIds.length){
    const ph=imgIds.map(()=>'?').join(',');
    ops.unshift(env.DB.prepare(`DELETE FROM dev_challenge_proof_images WHERE id IN (${ph})`).bind(...imgIds));
   }
   await env.DB.batch(ops);
   if(env.SOCIAL_IMAGES&&imgIds.length){
    await Promise.allSettled(imgIds.flatMap(id=>challengeProofKeys(id).map(k=>env.SOCIAL_IMAGES.delete(k))));
   }
   return json({ok:true,deleted:chId});
  }
 }
 return json({error:'没有这个课题管理接口'},404);
}
