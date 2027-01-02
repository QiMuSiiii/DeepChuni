// DeepChuni Challenge System (挑战课题)
// - Admin publish/manage challenges with explicit songs, difficulties, multi-tier targets & rewards
// - Automatic consecutive-window `recents` verification on trusted syncs (optional strict order)
// - Player play-proof image upload (R2 SOCIAL_IMAGES) & Admin manual review workflow
// - Zero drizzle migration conflict: creates isolated dev_challenge_* tables idempotently on first access
// - Controlled by isActivityEconomyEnabled(env) (enabled on prod & dev unless ACTIVITY_ECONOMY === '0')

const CHALLENGE_SCHEMA_READY=new WeakSet();
const CHALLENGE_DIFF_NAMES=['BASIC','ADVANCED','EXPERT','MASTER','ULTIMA',"WORLD'S END"];
const CHALLENGE_LAMP_RANK={'':0,fullcombo:1,alljustice:2,alljusticecritical:3};
const CHALLENGE_LAMP_LABELS={'':'不限',fullcombo:'FC',alljustice:'AJ',alljusticecritical:'AJC'};
const CHALLENGE_STATUSES=new Set(['active','paused','archived']);

function isChallengesEnabled(env){
 return isActivityEconomyEnabled(env);
}

function challengeProofKeys(id){
 return ['challenge-proof/'+id+'/full','challenge-proof/'+id+'/thumb'];
}

async function ensureChallengesSchema(env){
 if(!isChallengesEnabled(env))return;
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
 await ensureCollectiblesSchema(env);
 stmts.push(
  `CREATE TABLE IF NOT EXISTS dev_challenge_tier_grants (
   id TEXT PRIMARY KEY,challenge_id TEXT NOT NULL,user_id TEXT NOT NULL,tier_id TEXT NOT NULL,tier_name TEXT NOT NULL,
   reward_snapshot_json TEXT NOT NULL,evidence_json TEXT NOT NULL,verified_by TEXT NOT NULL,granted_at INTEGER NOT NULL,
   UNIQUE(challenge_id,user_id,tier_id))`,
  'CREATE INDEX IF NOT EXISTS idx_dev_tier_grants_user ON dev_challenge_tier_grants(user_id,challenge_id)',
  `CREATE TRIGGER IF NOT EXISTS trg_dev_challenge_claim_proofs AFTER INSERT ON dev_challenge_submissions
   WHEN NEW.status='pending' BEGIN
    SELECT RAISE(ABORT,'PENDING_LIMIT') WHERE (SELECT COUNT(*) FROM dev_challenge_submissions
     WHERE user_id=NEW.user_id AND challenge_id=NEW.challenge_id AND status='pending')>2;
    UPDATE dev_challenge_proof_images SET submission_id=NEW.id
     WHERE owner_id=NEW.user_id AND ready=1 AND submission_id IS NULL AND id IN (SELECT value FROM json_each(NEW.image_ids_json));
    SELECT RAISE(ABORT,'PROOF_UNAVAILABLE') WHERE json_array_length(NEW.image_ids_json) NOT BETWEEN 1 AND 4
     OR changes()!=json_array_length(NEW.image_ids_json);
   END`,
  // First-review races are guarded by UPDATE ... WHERE status='pending'. Re-review must be
  // able to change approved/rejected rows, so the old once-only trigger is removed idempotently.
  'DROP TRIGGER IF EXISTS trg_dev_challenge_review_once'
 );
 const db=env.DB;
 await db.batch(stmts.map(sql=>db.prepare(sql)));
 for(const [table,cols] of [
  ['dev_challenges',['pick_count INTEGER','strict_order INTEGER NOT NULL DEFAULT 0']],
  ['dev_challenge_completions',['first_clear_at INTEGER','best_score INTEGER','best_updated_at INTEGER','cleared_tier_count INTEGER NOT NULL DEFAULT 1']],
  ['dev_challenge_submissions',['reviewed_total_score INTEGER']]
 ]){
  const existing=(await db.prepare('PRAGMA table_info('+table+')').all()).results;
  for(const col of cols){
   if(existing.some(r=>r.name===col.split(' ')[0]))continue;
   try{await db.prepare('ALTER TABLE '+table+' ADD COLUMN '+col).run();}
   catch(err){if(!/duplicate column name/i.test(err.message))throw err;}
  }
 }
 await db.batch([
  db.prepare(`UPDATE dev_challenge_completions SET first_clear_at=achieved_at,best_score=total_score,
   best_updated_at=CASE WHEN total_score IS NOT NULL THEN updated_at END WHERE first_clear_at IS NULL`),
  db.prepare(`INSERT INTO dev_challenge_tier_grants(id,challenge_id,user_id,tier_id,tier_name,reward_snapshot_json,evidence_json,verified_by,granted_at)
   SELECT 'legacy:'||id,challenge_id,user_id,tier_id,tier_name,json_object('reward',reward,'collectibleIds',json('[]'),'currencyAmount',0),
   json_object('totalScore',total_score,'submissionId',submission_id,'sourceId',source_id,'runs',
    CASE WHEN json_valid(matched_runs_json) THEN json(matched_runs_json) ELSE json('[]') END),verified_by,achieved_at
   FROM dev_challenge_completions WHERE 1 ON CONFLICT(challenge_id,user_id,tier_id) DO NOTHING`)
 ]);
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
 const normalized=allowNewlines?String(raw??'').replace(/\r\n?/g,'\n'):String(raw??'');
 const str=normalized.replace(allowNewlines?/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g:/[\x00-\x1F\x7F]/g,'').trim();
 return str.slice(0,maxLen);
}
function challengeCleanRichText(raw,maxLen){
 const RT=globalThis.DeepRichText;
 if(!RT)return challengeCleanText(raw,maxLen,true);
 let stored=RT.toStorage(String(raw??''));
 if(RT.visibleLength(stored)>maxLen)stored=RT.htmlToPlain(RT.looksLikeRichHtml(stored)?RT.sanitizeRichHtml(stored):stored).slice(0,maxLen);
 if([...stored].length>maxLen*16)stored=RT.htmlToPlain(stored).slice(0,maxLen);
 return stored;
}

function challengeMaxTotalScore(ch){
 const k=Number(ch?.pickCount||ch?.songs?.length||1);
 return Math.max(1,Number.isInteger(k)?k:1)*1010000;
}

function parseChallengeReviewTotalScore(raw,ch){
 if(raw==null||raw==='')return null;
 if(typeof raw==='boolean'||typeof raw==='object')throw new AppError('连打总分须为合法非负整数',400,'INVALID_TOTAL_SCORE');
 const text=String(raw).trim();
 if(text==='')return null;
 if(!/^\d+$/.test(text))throw new AppError('连打总分须为合法非负整数',400,'INVALID_TOTAL_SCORE');
 const n=Number(text),max=challengeMaxTotalScore(ch);
 if(!Number.isSafeInteger(n)||n<0||n>max)throw new AppError(`连打总分须为 0–${max.toLocaleString('en-US')} 的整数`,400,'INVALID_TOTAL_SCORE');
 return n;
}

function parseChallengeGrantEvidence(row){
 try{return JSON.parse(row?.evidence_json||'{}')||{};}catch{return {};}
}

function normalizeChallengeSongs(rawSongs){
 if(!Array.isArray(rawSongs)||rawSongs.length<1||rawSongs.length>32){
  throw new AppError('课题歌曲数量须为 1–32 首',400);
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
  const constant=rawConst!=null&&Number.isFinite(Number(rawConst))?Number(Number(rawConst).toFixed(1)):null;
  return {id,difficulty:diff,title,level,constant,...challengeSongRule(item)};
 });
}

function challengeSongRule(rule){
 const minLamp=String(rule?.minLamp||'').toLowerCase();
 if(!Object.hasOwn(CHALLENGE_LAMP_RANK,minLamp))throw new AppError('单曲达成灯无效');
 const minScore=rule?.minScore==null||rule.minScore===''?null:devEconomyInt(rule.minScore,0,1010000);
 return {minScore,minLamp};
}

function normalizeChallengeTiers(rawTiers,songCount,songs){
 if(!Array.isArray(rawTiers)||rawTiers.length<1||rawTiers.length>6){
  throw new AppError('请至少设置 1 个目标档位（最多 6 档）',400);
 }
 const maxTotal=songCount*1010000;
 const usedIds=new Set();
 return rawTiers.map((t,idx)=>{
  const name=challengeCleanText(t?.name,32);
  if(!name)throw new AppError(`第 ${idx+1} 档目标名称不能为空`,400);
  const currencyAmount=devEconomyInt(t?.currencyAmount??0);
  if(!Array.isArray(t?.collectibleIds??[])||(t.collectibleIds||[]).some(id=>typeof id!=='string'||!id))throw new AppError('藏品列表无效');
  const collectibleIds=[...new Set(t.collectibleIds||[])];
  const reward=challengeCleanText(t?.reward,80)||[collectibleIds.length?'藏品 × '+collectibleIds.length:'',currencyAmount?'货币 × '+currencyAmount:''].filter(Boolean).join(' · ');
  if(!reward)throw new AppError('请填写目标奖励');
  const songRules={};
  for(const [key,rule] of Object.entries(t.songRules||{})){
   if(!songs.some(s=>s.id+':'+s.difficulty===key))throw new AppError('单曲规则未匹配曲池');
   songRules[key]=challengeSongRule(rule);
  }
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
  return {id:tid,name,minTotalScore,minPerSongScore,minLamp:rawLamp,songRules,collectibleIds,currencyAmount,reward};
 });
}

function challengeLampRank(lamp){
 return CHALLENGE_LAMP_RANK[String(lamp||'').toLowerCase()]||0;
}

function computeStrictlyDominatedTiers(targetTier,tiers,songs=[]){
 if(!targetTier)return [];
 return tiers.filter(t=>{
  if(t.id===targetTier.id)return false;
  const keys=new Set([...Object.keys(targetTier.songRules||{}),...Object.keys(t.songRules||{})]);
  const pool=songs.length?songs:[...keys,''].map(key=>({key}));
  const vector=tier=>[tier.minTotalScore||0,...pool.flatMap(song=>{
   const rule=tier.songRules?.[song.key??(song.id+':'+song.difficulty)];
   return [Math.max(song.minScore||0,tier.minPerSongScore||0,rule?.minScore||0),
    Math.max(challengeLampRank(song.minLamp),challengeLampRank(tier.minLamp),challengeLampRank(rule?.minLamp))];
  })];
  const a=vector(targetTier),b=vector(t);
  return a.every((v,i)=>v>=b[i])&&a.some((v,i)=>v>b[i]);
 }).map(t=>t.id);
}

function compareChallengeTiers(a,b,songs){
 if(computeStrictlyDominatedTiers(a,[b],songs).length)return 1;
 if(computeStrictlyDominatedTiers(b,[a],songs).length)return -1;
 return 0;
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
  songs:songs.map(s=>({minScore:null,minLamp:'',...s})),
  pickCount:row.pick_count||songs.length,
  strictOrder:!!row.strict_order,
  tiers:tiers.map(t=>({songRules:{},collectibleIds:[],currencyAmount:0,...t})),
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
 const raw=rec?.play_time??rec?.playTime??rec?.user_play_date??rec?.userPlayDate??(Number.isFinite(Number(rec?.played_at_ms))&&Number(rec?.played_at_ms)>0?Number(rec.played_at_ms):null);
 if(raw==null||raw==='')return null;
 if(typeof raw==='number'&&Number.isFinite(raw))return raw>1e12?raw:raw*1000;
 const s=String(raw).trim();
 if(!s)return null;
 if(/^\d{10,13}$/.test(s))return s.length===10?+s*1000:+s;
 const ms=Date.parse(s.includes('T')||s.includes('Z')||/[+-]\d{2}:?\d{2}$/.test(s)?s:s.replace(' ','T')+'+08:00');
 return Number.isFinite(ms)?ms:null;
}

function challengePlay(r){
 if(r?._barrier)return {invalid:true};
 const fields=[r?.id??r?.song_id,r?.level_index??r?.difficulty,r?.score];
 if(fields.some(x=>typeof x!=='number'&&!(typeof x==='string'&&/^\d+$/.test(x))))return {invalid:true};
 const [id,difficulty,score]=fields.map(Number);
 if(![id,difficulty,score].every(Number.isSafeInteger)||id<0||difficulty<0||difficulty>5||score<0||score>1010000)return {invalid:true};
 const raw=String(r.full_combo??r.fullCombo??r.lamp??'').toLowerCase();
 const lamp=score===1010000?'alljusticecritical':Object.hasOwn(CHALLENGE_LAMP_RANK,raw)?raw:'';
 const playTime=r.play_time??r.playTime??r.user_play_date??r.userPlayDate??null;
 const playMs=parseRecentTimestampMs(r);
 return {id,difficulty,score,lamp,playTime,playMs,undated:playMs==null&&(playTime==null||String(playTime).trim()==='')};
}

// One pool entry may satisfy only one play. Reassign duplicate charts when their individual rules differ.
function matchChallengePool(songs,win,strictOrder){
 const matches=(p,s)=>p.id===Number(s.id)&&p.difficulty===Number(s.difficulty)
  &&p.score>=(s.minScore||0)&&challengeLampRank(p.lamp)>=challengeLampRank(s.minLamp);
 if(strictOrder){
  let next=0;
  for(const p of win){
   while(next<songs.length&&!matches(p,songs[next]))next++;
   if(next++>=songs.length)return false;
  }
  return true;
 }
 const assigned=new Map();
 function assign(play,visited){
  for(let i=0;i<songs.length;i++){
   if(visited.has(i)||!matches(play,songs[i]))continue;
   visited.add(i);
   if(!assigned.has(i)||assign(assigned.get(i),visited)){
    assigned.set(i,play);
    return true;
   }
  }
  return false;
 }
 return win.every(p=>assign(p,new Set()));
}

function evaluateChallengeRecents(challenge,recents,{undatedReadAt=null}={}){
 const songs=challenge?.songs||[],tiers=challenge?.tiers||[],k=challenge?.pickCount||songs.length;
 const plays=Array.isArray(recents)?Array.from(recents,challengePlay):[];
 // When startsAt is set, pre-guard so plays before startsAt (or undated plays without
 // a post-start read timestamp) can never enter a matching consecutive window.
 if(challenge?.startsAt!=null){
  for(let idx=0;idx<plays.length;idx++){
   const p=plays[idx];
   if(p.invalid)continue;
   if(p.playMs!=null&&p.playMs<challenge.startsAt){
    plays[idx]={...p,preStart:true};
   }else if(p.playMs==null&&(undatedReadAt==null||!p.undated||undatedReadAt<challenge.startsAt)){
    plays[idx]={...p,preStartUndated:true};
   }
  }
 }
 const bestByTier=new Map();
 let bestWindowTotal=null,bestWindowRuns=[],breakReason='';
 for(let i=0;Number.isInteger(k)&&k>0&&k<=songs.length&&i+k<=plays.length;i++){
  const win=plays.slice(i,i+k);
  if(win.some(p=>p.invalid)){breakReason||='游玩记录不完整';continue;}
  if(win.some(p=>p.preStart)){breakReason||='游玩时间不在课题时段内';continue;}
  if(win.some(p=>p.preStartUndated)){breakReason='缺少游玩时间戳，请上传截图人工审核';continue;}
  if(!matchChallengePool(songs,win,challenge.strictOrder)){breakReason||='曲目、难度、顺序或单曲条件不符';continue;}
  if((challenge.startsAt!=null||challenge.endsAt!=null)&&win.some(p=>p.playMs==null)){
   // Private-server GetUserRecentRatingApi has no play time. Such plays count only when
   // the sync that read them happened inside the challenge window.
   if(undatedReadAt==null||win.some(p=>p.playMs==null&&!p.undated)||
      (challenge.startsAt!=null&&undatedReadAt<challenge.startsAt)||(challenge.endsAt!=null&&undatedReadAt>=challenge.endsAt)){
    breakReason='缺少游玩时间戳，请上传截图人工审核';
    continue;
   }
  }
  if(win.some(p=>p.playMs!=null&&((challenge.startsAt!=null&&p.playMs<challenge.startsAt)||(challenge.endsAt!=null&&p.playMs>=challenge.endsAt)))){
   breakReason||='游玩时间不在课题时段内';
   continue;
  }
  const totalScore=win.reduce((sum,p)=>sum+p.score,0);
  const minScore=Math.min(...win.map(p=>p.score)),minLampRank=Math.min(...win.map(p=>challengeLampRank(p.lamp)));
  const runs=win.map(p=>({id:p.id,difficulty:p.difficulty,score:p.score,full_combo:p.lamp||null,play_time:p.playTime}));
  if(bestWindowTotal===null||totalScore>bestWindowTotal){bestWindowTotal=totalScore;bestWindowRuns=runs;}
  for(const tier of tiers){
   if(totalScore<(tier.minTotalScore||0)||minScore<(tier.minPerSongScore||0)||minLampRank<challengeLampRank(tier.minLamp))continue;
   if(!win.every(p=>{
    const rule=tier.songRules?.[p.id+':'+p.difficulty];
    return p.score>=(rule?.minScore||0)&&challengeLampRank(p.lamp)>=challengeLampRank(rule?.minLamp);
   }))continue;
   if(!bestByTier.has(tier.id)||bestByTier.get(tier.id).totalScore<totalScore)
    bestByTier.set(tier.id,{tier,totalScore,minScore,runs,windowIndex:i});
  }
 }
 const qualifiedTiers=[...bestByTier.values()];
 const best=qualifiedTiers.reduce((a,b)=>!a||compareChallengeTiers(b.tier,a.tier,songs)>0?b:a,null);
 return {matched:qualifiedTiers.length>0,qualifiedTiers,bestWindowTotal,bestWindowRuns,
  breakReason:best?'':breakReason||'尚未达到课题要求',...best};
}

function challengeWriteError(err){
 const message=String(err?.message||err);
 if(message.includes('dev_challenge_completions.challenge_id'))throw new AppError('课题已变更，请刷新后重试',409,'CHALLENGE_CHANGED');
 if(message.includes('ALREADY_REVIEWED'))throw new AppError('该记录已审核',409,'ALREADY_REVIEWED');
 if(message.includes('PENDING_LIMIT'))throw new AppError('该课题已有待审核记录，请等待管理员处理后再提交',429,'PENDING_LIMIT');
 if(message.includes('PROOF_UNAVAILABLE'))throw new AppError('部分上传图片无效或已使用，请重新上传',400,'PROOF_UNAVAILABLE');
 throw err;
}

async function grantChallengeTiers(env,ch,userId,hits,{sourceId=null,submissionId=null,review=null,forceScore=false}={}){
 if(!isChallengesEnabled(env)||!hits.length)return [];
 const db=env.DB,now=Date.now(),verifiedBy=submissionId?'manual_admin':'auto_recent';
 const ops=review?[review]:[],indices=[];
 const prior=await db.prepare('SELECT tier_id FROM dev_challenge_tier_grants WHERE challenge_id=? AND user_id=?').bind(ch.id,userId).all();
 const owned=new Set(prior.results.map(r=>r.tier_id));
 const fresh=hits.filter(h=>!owned.has(h.tier.id));
 const best=hits.reduce((a,b)=>(b.totalScore??-1)>(a.totalScore??-1)?b:a);
 for(const {tier,totalScore=null,runs=[]} of fresh){
  const grantId=crypto.randomUUID(),grantKey='challenge:'+ch.id+':'+userId+':'+tier.id;
  const snapshot={reward:tier.reward,collectibleIds:tier.collectibleIds,currencyAmount:tier.currencyAmount};
  const evidence={totalScore,runs,sourceId,submissionId};
  indices.push(ops.length);
  ops.push(db.prepare(`INSERT INTO dev_challenge_tier_grants(id,challenge_id,user_id,tier_id,tier_name,reward_snapshot_json,evidence_json,verified_by,granted_at)
   VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(challenge_id,user_id,tier_id) DO NOTHING`)
   .bind(grantId,ch.id,userId,tier.id,tier.name,JSON.stringify(snapshot),JSON.stringify(evidence),verifiedBy,now));
  await grantCollectiblesAndCurrency(env,{userId,grantKey,reason:'challenge',refId:ch.id,...snapshot},{ops,grantId});
 }
 // Keep the strongest comparable tier independently from the best verified score and its evidence.
 const top=hits.reduce((a,b)=>compareChallengeTiers(b.tier,a.tier,ch.songs)>0?b:a).tier;
 const dominated=JSON.stringify(computeStrictlyDominatedTiers(top,ch.tiers,ch.songs));
 const better='excluded.best_score IS NOT NULL AND (best_score IS NULL OR excluded.best_score>best_score)';
 const higher='tier_id IN (SELECT value FROM json_each(?))';
 const preserve=(fields,condition)=>fields.map(field=>field+'=CASE WHEN '+condition+' THEN excluded.'+field+' ELSE '+field+' END').join(', ');
 const score=best.totalScore??null;
 // Admin re-review may lower or clear a mistyped score; ordinary grants still keep MAX(best_score).
 const scoreAssign=forceScore
  ?'best_score=excluded.best_score, total_score=excluded.total_score, best_updated_at=excluded.best_updated_at, matched_runs_json=CASE WHEN excluded.matched_runs_json IS NOT NULL AND excluded.matched_runs_json!=\'[]\' THEN excluded.matched_runs_json ELSE matched_runs_json END, source_id=CASE WHEN excluded.source_id IS NOT NULL THEN excluded.source_id ELSE source_id END'
  :preserve(['best_score','total_score','best_updated_at','matched_runs_json','source_id'],better);
 const scoreWhere=forceScore?'1':`excluded.cleared_tier_count>cleared_tier_count OR (${better})`;
 // A missing or superseded revision yields NULL in the required challenge_id.
 // The constraint aborts the entire D1 batch, including review and ledger writes.
 ops.push(db.prepare(`INSERT INTO dev_challenge_completions(id,challenge_id,user_id,source_id,tier_id,tier_name,reward,verified_by,total_score,
  matched_runs_json,submission_id,achieved_at,updated_at,first_clear_at,best_score,best_updated_at,cleared_tier_count)
  VALUES(?,(SELECT id FROM dev_challenges WHERE id=? AND updated_at=?),?,?,?,?,?,?,?,?,?,?,?,?,?,?,(SELECT COUNT(*) FROM dev_challenge_tier_grants WHERE challenge_id=? AND user_id=?))
  ON CONFLICT(challenge_id,user_id) DO UPDATE SET
   ${preserve(['tier_id','tier_name','reward','verified_by','submission_id'],higher)},
   ${scoreAssign},
   cleared_tier_count=excluded.cleared_tier_count,updated_at=excluded.updated_at
  WHERE ${scoreWhere}`)
  .bind(crypto.randomUUID(),ch.id,ch.updatedAt,userId,sourceId,top.id,top.name,top.reward,verifiedBy,score,
   JSON.stringify(best.runs||[]),submissionId,now,now,now,score,score==null?null:now,ch.id,userId,...Array(5).fill(dominated)));
 const results=await db.batch(ops).catch(challengeWriteError);
 if(review&&!results[0]?.meta?.changes)throw new AppError('该记录已审核或状态已变更，请刷新后重试',409,'ALREADY_REVIEWED');
 return fresh.filter((_,i)=>results[indices[i]].meta.changes).map(({tier,totalScore})=>({
  challengeId:ch.id,title:ch.title,tierId:tier.id,tierName:tier.name,reward:tier.reward,totalScore,upgraded:owned.size>0
 }));
}

async function revokeManualChallengeGrants(env,ch,userId,submissionId,keepTierIds=[]){
 const db=env.DB;
 const grants=(await db.prepare('SELECT * FROM dev_challenge_tier_grants WHERE challenge_id=? AND user_id=?').bind(ch.id,userId).all()).results||[];
 const keep=new Set(keepTierIds);
 const revoked=[],keptProtected=[];
 for(const grant of grants){
  if(keep.has(grant.tier_id))continue;
  const evidence=parseChallengeGrantEvidence(grant);
  const fromThis=grant.verified_by==='manual_admin'&&evidence.submissionId===submissionId;
  if(fromThis)revoked.push(grant);
  else keptProtected.push(grant);
 }
 if(revoked.length){
  await db.prepare(`DELETE FROM dev_challenge_tier_grants WHERE challenge_id=? AND user_id=? AND verified_by='manual_admin'
   AND tier_id IN (SELECT value FROM json_each(?))`).bind(ch.id,userId,JSON.stringify(revoked.map(g=>g.tier_id))).run();
 }
 return {revoked,keptProtected};
}

async function refreshChallengeCompletionAfterGrantChange(env,ch,userId,{submissionId=null,forceScore=false,totalScore=null}={}){
 const db=env.DB,now=Date.now();
 const grants=(await db.prepare('SELECT * FROM dev_challenge_tier_grants WHERE challenge_id=? AND user_id=?').bind(ch.id,userId).all()).results||[];
 const completion=await db.prepare('SELECT * FROM dev_challenge_completions WHERE challenge_id=? AND user_id=?').bind(ch.id,userId).first();
 if(!grants.length){
  if(completion?.verified_by==='auto_recent')return {deleted:false,remaining:0,completion};
  if(completion&&completion.verified_by==='manual_admin'&&(!submissionId||!completion.submission_id||completion.submission_id===submissionId)){
   await db.prepare("DELETE FROM dev_challenge_completions WHERE challenge_id=? AND user_id=? AND verified_by='manual_admin'").bind(ch.id,userId).run();
   return {deleted:true,remaining:0,completion:null};
  }
  return {deleted:false,remaining:0,completion};
 }
 const remainingTiers=grants.map(g=>ch.tiers.find(t=>t.id===g.tier_id)).filter(Boolean);
 const top=remainingTiers.reduce((a,b)=>!a||compareChallengeTiers(b,a,ch.songs)>0?b:a,null)||ch.tiers.find(t=>t.id===completion?.tier_id)||ch.tiers[0];
 const verifiedBy=grants.some(g=>g.verified_by==='auto_recent')?'auto_recent':(completion?.verified_by||'manual_admin');
 const submissionKeep=verifiedBy==='manual_admin'?(submissionId||completion?.submission_id||null):completion?.submission_id||null;
 if(!completion)return {deleted:false,remaining:grants.length,completion:null};
 if(forceScore){
  await db.prepare(`UPDATE dev_challenge_completions SET tier_id=?,tier_name=?,reward=?,verified_by=?,submission_id=?,
   cleared_tier_count=?,total_score=?,best_score=?,best_updated_at=?,updated_at=? WHERE challenge_id=? AND user_id=?`)
   .bind(top.id,top.name,top.reward,verifiedBy,submissionKeep,grants.length,totalScore,totalScore,totalScore==null?null:now,now,ch.id,userId).run();
 }else{
  await db.prepare(`UPDATE dev_challenge_completions SET tier_id=?,tier_name=?,reward=?,verified_by=?,submission_id=?,
   cleared_tier_count=?,updated_at=? WHERE challenge_id=? AND user_id=?`)
   .bind(top.id,top.name,top.reward,verifiedBy,submissionKeep,grants.length,now,ch.id,userId).run();
 }
 return {deleted:false,remaining:grants.length,completion:await db.prepare('SELECT * FROM dev_challenge_completions WHERE challenge_id=? AND user_id=?').bind(ch.id,userId).first()};
}

function challengeReviewWarnings({revoked=[],keptProtected=[]}={}){
 const warnings=[];
 if(revoked.length){
  warnings.push('已回退本次人工核定档位：'+revoked.map(g=>g.tier_name||g.tier_id).join('、')+'。已发放的收藏品与企鹅币不会自动撤回，请必要时人工处理。');
 }
 if(keptProtected.length){
  warnings.push('以下档位由 Recent 自动核验或其他审核记录达成，已保留：'+keptProtected.map(g=>g.tier_name||g.tier_id).join('、')+'。');
 }
 return warnings;
}

async function challengeReviewGrantSummary(env,ch,userId,grantedTiers){
 const keys=grantedTiers.map(t=>'challenge:'+ch.id+':'+userId+':'+t.tierId);
 const owned=keys.length?await env.DB.prepare('SELECT item_id FROM dev_user_collectibles WHERE user_id=? AND grant_key IN (SELECT value FROM json_each(?))')
  .bind(userId,JSON.stringify(keys)).all():{results:[]};
 const totals=keys.length?await env.DB.prepare(`SELECT COALESCE(SUM(delta),0) AS currencyDelta,
  COALESCE(SUM(CASE WHEN reason='duplicate_refund' THEN delta END),0) AS refundedCurrency
  FROM dev_currency_ledger WHERE user_id=? AND ref_id=? AND EXISTS(SELECT 1 FROM json_each(?) k
   WHERE idem_key='reward:'||k.value OR instr(idem_key,'refund:'||k.value||':')=1)`).bind(userId,ch.id,JSON.stringify(keys)).first():{currencyDelta:0,refundedCurrency:0};
 return {grantedCollectibles:await devVaultItems(env,(owned.results||[]).map(r=>r.item_id)),currencyDelta:Number(totals?.currencyDelta||0),refundedCurrency:Number(totals?.refundedCurrency||0)};
}

function selectedChallengeReviewTiers(ch,sub,b){
 const target=ch.tiers.find(t=>t.id===(b.tierId||sub.target_tier_id));
 const ids=b.tierIds??[target?.id,...computeStrictlyDominatedTiers(target,ch.tiers,ch.songs)];
 if(!Array.isArray(ids)||!ids.length||ids.some(id=>!ch.tiers.some(t=>t.id===id)))throw new AppError('请选择有效档位');
 return [...new Set(ids)].map(id=>({tier:ch.tiers.find(t=>t.id===id)}));
}

// Server-side adapters establish ownership. Direct-sync uploads (push token or
// session) are accepted for challenges by owner decision (2026-12-24); CSV/JSON
// file imports stay untrusted.
function trustedChallengeSource({provider,mode},payload){
 const meta=payload?.meta||{};
 if(!payload||meta.importRevision||meta.fileImport||meta.lookupOnly||
    [mode,meta.mode,meta.authMethod].some(m=>['developer','import','prod-snapshot'].includes(m)))return false;
 if(provider==='lxns')return ['oauth','personal'].includes(mode)&&!payload.partial&&(!meta.authMethod||meta.authMethod===mode);
 if(provider==='fish')return mode==='fish'||mode==='fish-oauth';
 if(provider==='direct')return true;
 return ['rinnet','shironet','munet'].includes(provider)&&mode===provider;
}

// Indexes point into the display array. A null index breaks the window even
// when the rejected record did not have a usable timestamp.
function challengeEvidence(provider,payload){
 const recents=Array.isArray(payload.recents)?payload.recents:[];
 const seq=payload.recentsChallengeSeq;
 const evidence=Array.isArray(seq)?seq.map(i=>Number.isInteger(i)?recents[i]:null):recents;
 if(provider!=='lxns')return evidence;
 // Walk LXNS newest-first input backwards. Sort each uninterrupted run
 // chronologically, using the original index to preserve timestamp ties.
 const ordered=[],dated=[];
 function flush(){
  dated.sort((a,b)=>a.time-b.time||a.index-b.index);
  for(const {index} of dated)ordered.push(evidence[index]);
  dated.length=0;
 }
 for(let index=evidence.length-1;index>=0;index--){
  const record=evidence[index],play=challengePlay(record);
  if(play.invalid||play.playMs==null){flush();ordered.push(record);}
  else dated.push({index,time:play.playMs});
 }
 flush();
 return ordered;
}

// Time at which a private-server source last read its recents (null when unknown or stale-unknown).
function challengeUndatedReadAt(payload){
 const raw=payload?.meta?.recentsReadAt??payload?.meta?.readAt??null;
 const ms=typeof raw==='number'?raw:Date.parse(String(raw??''));
 return Number.isFinite(ms)&&ms>0?ms:null;
}

async function reconcileChallengesAfterSync(user,recents,sourceId,env,opts={}){
 if(!isChallengesEnabled(env)||!env?.DB||!user?.id||opts.trustedSource===false)return [];
 const achieved=[];
 try{
  let {source,payload}=opts;
  // The separate fish OAuth adapter calls with just a source ID.
  if(!source){
   source=await env.DB.prepare('SELECT provider,mode,payload FROM sources WHERE id=? AND user_id=?').bind(sourceId,user.id).first();
   if(!source)return [];
   payload=JSON.parse(source.payload);
  }
  if(!trustedChallengeSource(source,payload))return [];
  const evidence=challengeEvidence(source.provider,payload);
  const undatedReadAt=['rinnet','shironet','munet'].includes(source.provider)?challengeUndatedReadAt(payload):null;
  await ensureChallengesSchema(env);
  const now=Date.now();
  const rows=await env.DB.prepare(`SELECT * FROM dev_challenges WHERE status='active'
   AND (starts_at IS NULL OR starts_at<=?) AND (ends_at IS NULL OR ends_at>?) ORDER BY sort_order,created_at DESC`).bind(now,now).all();
  for(const row of rows.results){
   const ch=parseChallengeRow(row);
   const chRecents=ch.startsAt!=null
    ?await buildPostStartChallengeRecents(env,source,sourceId,ch,evidence,undatedReadAt)
    :evidence;
   if(!chRecents.length)continue;
   const result=evaluateChallengeRecents(ch,chRecents,{undatedReadAt});
   if(result.matched)achieved.push(...await grantChallengeTiers(env,ch,user.id,result.qualifiedTiers,{sourceId}));
  }
 }catch(err){
  console.warn('challenges.reconcile_failed',String(err?.message||err));
 }
 return achieved;
}

function chronologicalChallengeEvidence(provider,evidence){
 if(!Array.isArray(evidence)||!evidence.length)return [];
 if(provider==='lxns')return evidence;
 if(['rinnet','shironet','munet'].includes(provider))return evidence.slice().reverse();
 const dated=[];
 for(let i=0;i<evidence.length;i++){
  const p=challengePlay(evidence[i]);
  if(!p.invalid&&p.playMs!=null)dated.push({i,ms:p.playMs,track:Number(evidence[i]?.track)||0});
 }
 if(dated.length>=2){
  const first=dated[0],last=dated[dated.length-1];
  if(first.ms>last.ms)return evidence.slice().reverse();
  if(first.ms<last.ms)return evidence;
  if(first.track&&last.track&&first.track!==last.track){
   return first.track>last.track?evidence.slice().reverse():evidence;
  }
 }
 return provider==='direct'?evidence.slice().reverse():evidence;
}

// Reads ONLY plays at or after ch.startsAt (never pre-start plays!) from source_playlogs
// and splices chronologically with the post-start portion of payload evidence without duplicates.
async function buildPostStartChallengeRecents(env,source,sourceId,ch,evidence,undatedReadAt){
 const archived=typeof readChallengePlaylogsAfterStart==='function'
  ?await readChallengePlaylogsAfterStart(env,sourceId,ch.startsAt,ch.endsAt)
  :[];
 const chronoEv=chronologicalChallengeEvidence(source.provider,evidence);
 const isPrivUndated=['rinnet','shironet','munet'].includes(source.provider)
  &&!chronoEv.some(rec=>{const p=challengePlay(rec);return !p.invalid&&p.playMs!=null;});

 if(isPrivUndated){
  if(archived.length){
   const hasBarrier=chronoEv.some(rec=>challengePlay(rec).invalid);
   if(!hasBarrier)return archived;
   // Preserve any barrier inside the post-start suffix of chronoEv while excluding pre-start items.
   const fp=r=>{const p=challengePlay(r);return p.invalid?'':`${p.id}:${p.difficulty}:${p.score}`;};
   let archIdx=archived.length-1,startIdx=chronoEv.length,matched=0;
   for(let i=chronoEv.length-1;i>=0&&archIdx>=0;i--){
    const p=challengePlay(chronoEv[i]);
    if(p.invalid)continue;
    if(fp(chronoEv[i])===fp(archived[archIdx])){
     startIdx=i;
     archIdx--;
     matched++;
    }else break;
   }
   return matched>0?[...archived.slice(0,archived.length-matched),...chronoEv.slice(startIdx)]:archived;
  }
  // No post-start rows in source_playlogs: if this source already has archived rows, all plays were pre-start.
  const hasAnyArchived=await env.DB.prepare('SELECT 1 AS ok FROM source_playlogs WHERE source_id=? LIMIT 1').bind(String(sourceId)).first().catch(()=>null);
  if(hasAnyArchived)return [];
  if(undatedReadAt!=null&&undatedReadAt>=ch.startsAt&&(ch.endsAt==null||undatedReadAt<ch.endsAt))return chronoEv;
  return [];
 }

 const postEv=[];
 let earliestEvMs=null;
 for(const rec of chronoEv){
  const p=challengePlay(rec);
  if(p.invalid){
   if(postEv.length>0||archived.length>0)postEv.push(rec);
   continue;
  }
  if(p.playMs!=null){
   if(p.playMs<ch.startsAt){
    if(postEv.length>0&&postEv.every(x=>challengePlay(x).invalid))postEv.length=0;
    continue;
   }
   if(ch.endsAt!=null&&p.playMs>=ch.endsAt)continue;
   if(earliestEvMs===null||p.playMs<earliestEvMs)earliestEvMs=p.playMs;
   postEv.push(rec);
  }else if(p.undated){
   if(undatedReadAt!=null&&undatedReadAt>=ch.startsAt&&(ch.endsAt==null||undatedReadAt<ch.endsAt)){
    postEv.push(rec);
   }
  }
 }

 const hasValidPostEv=postEv.some(rec=>!challengePlay(rec).invalid);
 if(!hasValidPostEv)return archived;
 if(!archived.length||earliestEvMs===null)return postEv;

 const strictlyOlder=[],sameMinuteArch=[];
 for(const item of archived){
  const ms=Number(item.played_at_ms)||0;
  if(ms<earliestEvMs)strictlyOlder.push(item);
  else if(ms===earliestEvMs)sameMinuteArch.push(item);
 }
 let extraSameMinute=[];
 if(sameMinuteArch.length){
  const evCounts=new Map();
  for(const rec of postEv){
   const p=challengePlay(rec);
   if(p.invalid||p.playMs!==earliestEvMs)continue;
   const k=`${p.id}:${p.difficulty}:${p.score}`;
   evCounts.set(k,(evCounts.get(k)||0)+1);
  }
  const keptRev=[];
  for(let i=sameMinuteArch.length-1;i>=0;i--){
   const it=sameMinuteArch[i];
   const k=`${it.id}:${it.level_index}:${it.score}`;
   const cnt=evCounts.get(k)||0;
   if(cnt>0)evCounts.set(k,cnt-1);
   else keptRev.push(it);
  }
  extraSameMinute=keptRev.reverse();
 }
 return [...strictlyOlder,...extraSameMinute,...postEv];
}

async function checkAllUserSourcesForChallenges(user,env){
 const rows=await env.DB.prepare(`SELECT id,provider,mode,payload FROM sources WHERE user_id=?
  AND provider IN ('lxns','fish','direct','rinnet','shironet','munet')
  AND mode NOT IN ('import','prod-snapshot') ORDER BY synced_at DESC`).bind(user.id).all();
 const completedChallenges=[];
 let scannedSources=0,totalRecents=0;
 for(const src of rows.results){
  let payload;
  try{payload=JSON.parse(src.payload);}catch{continue;}
  if(!trustedChallengeSource(src,payload))continue;
  const recents=Array.isArray(payload?.recents)?payload.recents:[];
  scannedSources++;
  totalRecents+=recents.length;
  completedChallenges.push(...await reconcileChallengesAfterSync(user,recents,src.id,env,{source:src,payload}));
 }
 return {completedChallenges,scannedSources,totalRecents};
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
 let count=0;
 for(const r of rows){
  const removed=await env.DB.prepare('DELETE FROM dev_challenge_proof_images WHERE id=? AND submission_id IS NULL AND created_at<?').bind(r.id,cutoff).run();
  if(!removed.meta.changes)continue;
  count++;
  await Promise.allSettled(challengeProofKeys(r.id).map(k=>env.SOCIAL_IMAGES.delete(k)));
 }
 return count;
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
  const removed=await env.DB.prepare('DELETE FROM dev_challenge_proof_images WHERE id=? AND submission_id IS NULL').bind(id).run().catch(()=>null);
  if(removed?.meta.changes)await Promise.allSettled([env.SOCIAL_IMAGES.delete(fullKey),env.SOCIAL_IMAGES.delete(thumbKey)]);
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

async function hydrateChallengeRewards(env,challenges,vault=null){
 const tiers=challenges.flatMap(ch=>ch.tiers);
 const items=vault||await devVaultItems(env,[...new Set(tiers.flatMap(t=>t.collectibleIds))]);
 const byId=new Map(items.map(i=>[i.id,i]));
 for(const tier of tiers)tier.collectibles=tier.collectibleIds.map(id=>byId.get(id)).filter(Boolean);
}

function challengeWallPickText(...vals){
 for(const value of vals){
  if(typeof value==='string'&&value.trim())return value;
 }
 return null;
}
function challengeWallPickMetric(...vals){
 for(const value of vals){
  if(value===null||value===undefined||value==='')continue;
  const n=Number(value);
  if(Number.isFinite(n))return n;
 }
 return null;
}
function challengeWallBoardFromSource(s,liveMaxOp){
 const meta=s?.meta||{};
 const cnOp=challengeWallPickMetric(meta?.cnOp,s?.payload_cn_op);
 const rawOpMax=challengeWallPickMetric(meta?.cnOpMax,s?.payload_cn_op_max);
 const opMaxBase=challengeWallPickMetric(meta?.cnOpMaxBase);
 const cnOpMax=(liveMaxOp>0)?(opMaxBase!=null&&rawOpMax!=null?Math.max(0,liveMaxOp+(rawOpMax-opMaxBase)):liveMaxOp):rawOpMax;
 const cnOpPct=(cnOp!=null&&cnOpMax>0)?(cnOp/cnOpMax)*100:challengeWallPickMetric(meta?.cnOpPct,s?.payload_cn_op_pct);
 const cnRating=challengeWallPickMetric(meta?.cnRating,meta?.player?.rating,s?.payload_cn_rating);
 if(typeof resolveLeaderboardBoard108!=='function'||typeof leaderboardDisplay267!=='function')return 'none';
 const display=leaderboardDisplay267(s.provider,meta,{board:resolveLeaderboardBoard108(meta?.player?.rating_possession,cnOpPct,cnRating,meta?.earnedBoard),cnOp,cnOpPct});
 return display?.board||'none';
}

async function challengeWallPlayerSources(env,userIds){
 const players=new Map();
 if(!userIds.length)return players;
 const [{maxOp:liveMaxOp},sourcesRes]=await Promise.all([
  typeof ensureCnStandardCatalog107==='function'?ensureCnStandardCatalog107(env).catch(()=>({maxOp:0})):Promise.resolve({maxOp:0}),
  env.DB.prepare(`SELECT s.id,s.user_id,s.provider,s.synced_at,u.active_source_id,
  json_object('avatar',json_extract(s.preferences,'$.avatar'),'displayName',json_extract(s.preferences,'$.displayName'),
   'quickSyncPriority',json_extract(s.preferences,'$.quickSyncPriority'),
   'trophyId',json_extract(s.preferences,'$.trophyId'),'trophyDisplay',json_extract(s.preferences,'$.trophyDisplay')) preferences,
  CASE WHEN json_extract(s.preferences,'$.avatarData') LIKE 'data:image/%;base64,%' THEN 1 ELSE 0 END custom_avatar,
  CASE WHEN json_extract(s.summary_meta,'$.player.name') IS NULL THEN json_extract(s.payload,'$.player.name') END AS payload_player_name,
  COALESCE(json_extract(s.summary_meta,'$.player.characterId'),json_extract(s.payload,'$.player.character.id'),json_extract(s.payload,'$.player.characterId')) AS equipped_character_id,
  COALESCE(json_extract(s.summary_meta,'$.player.characterName'),json_extract(s.payload,'$.player.character.name')) AS character_name,
  CASE WHEN json_extract(s.summary_meta,'$.cnOp') IS NULL THEN json_extract(s.payload,'$.meta.cnOp') END AS payload_cn_op,
  CASE WHEN json_extract(s.summary_meta,'$.cnOpMax') IS NULL THEN json_extract(s.payload,'$.meta.cnOpMax') END AS payload_cn_op_max,
  CASE WHEN json_extract(s.summary_meta,'$.cnOpPct') IS NULL THEN json_extract(s.payload,'$.meta.cnOpPct') END AS payload_cn_op_pct,
  CASE WHEN json_extract(s.summary_meta,'$.cnRating') IS NULL THEN json_extract(s.payload,'$.meta.cnRating') END AS payload_cn_rating,
  s.summary_meta
  FROM sources s JOIN users u ON u.id=s.user_id
  WHERE s.user_id IN (SELECT value FROM json_each(?)) AND s.provider!='manual'`).bind(JSON.stringify(userIds)).all()
 ]);
 const byUser=new Map();
 for(const s of sourcesRes.results||[]){
  let meta={},pref={};
  try{meta=JSON.parse(s.summary_meta||'{}');}catch{}
  try{pref=JSON.parse(s.preferences||'{}');}catch{}
  const foreignRegion=s.provider==='direct'&&/^(?:jp|intl)/.test(meta?.jsonCatalog||'')?meta.jsonCatalog:null;
  const item={...s,meta,pref,foreignRegion,priority:pref?.quickSyncPriority?1:0,syncedAt:Number(s.synced_at)||0};
  if(!byUser.has(s.user_id))byUser.set(s.user_id,[]);
  byUser.get(s.user_id).push(item);
 }
 const isPriv=typeof isPrivateCardProvider==='function'?isPrivateCardProvider:p=>p==='rinnet'||p==='shironet'||p==='munet';
 for(const userId of userIds){
  const list=byUser.get(userId)||[];
  if(!list.length)continue;
  const activeId=list[0].active_source_id;
  list.sort((a,b)=>(a.id===activeId?-1:b.id===activeId?1:0)||(b.priority-a.priority)||(b.syncedAt-a.syncedAt)||String(a.id).localeCompare(String(b.id)));
  const s=list.find(x=>!isPriv(x.provider)&&!x.foreignRegion)||list[0];
  players.set(userId,{
   name:challengeWallPickText(s.pref?.displayName,s.meta?.player?.name,s.payload_player_name),
   avatar:resolveLeaderboardSourceAvatarUrl(s,s.pref,s.meta),
   board:challengeWallBoardFromSource(s,Number(liveMaxOp)||0),
   ...leaderboardPlayerDetails(s.pref,s.meta?.player)
  });
 }
 return players;
}

function challengeWallTierTrophy(ch,completionRow,grantedTierIds=null){
 if(!ch||!Array.isArray(ch.tiers)||!ch.tiers.length)return null;
 const pickTrophy=tier=>{
  const item=(tier?.collectibles||[]).find(c=>c&&c.type==='site_trophy');
  if(!item)return null;
  const {id,type,name,assetUrl,plateTone,fxPreset,rarity}=item;
  return {id,type,name,assetUrl,plateTone,fxPreset,rarity,fxEnabled:true};
 };
 const primary=ch.tiers.find(t=>t.id===completionRow.tier_id)||ch.tiers.find(t=>t.name===completionRow.tier_name)||null;
 const direct=pickTrophy(primary);
 if(direct)return direct;
 if(grantedTierIds&&grantedTierIds.size){
  let bestTier=null;
  for(const tier of ch.tiers){
   if(!grantedTierIds.has(tier.id)||!pickTrophy(tier))continue;
   if(!bestTier||compareChallengeTiers(tier,bestTier,ch.songs)>=0)bestTier=tier;
  }
  if(bestTier)return pickTrophy(bestTier);
 }
 if(primary){
  let bestDominated=null;
  for(const tier of ch.tiers){
   if(tier.id===primary.id||!pickTrophy(tier))continue;
   if(compareChallengeTiers(primary,tier,ch.songs)>0&&(!bestDominated||compareChallengeTiers(tier,bestDominated,ch.songs)>=0))bestDominated=tier;
  }
  if(bestDominated)return pickTrophy(bestDominated);
 }
 return null;
}

// The published board of one challenge, for the site's clear wall and the QQ picture. Every leaderboard privacy
// setting is applied here. `ownName` is false when the current user is listed under a hidden name.
async function challengeBoard(env,challengeId,currentUser=null){
 const {settings:privacy}=await leaderboardPrivacy(env);
 const mode=id=>leaderboardBoardMode(privacy.get(id),'challenge');
 const excluded=[...privacy.keys()].filter(id=>mode(id)==='off');
 const [chRow,rows]=await Promise.all([
  env.DB.prepare('SELECT * FROM dev_challenges WHERE id=?').bind(challengeId).first(),
  env.DB.prepare(`SELECT c.*,u.display_name,u.username FROM dev_challenge_completions c
   JOIN users u ON u.id=c.user_id WHERE c.challenge_id=? AND c.user_id NOT IN (SELECT value FROM json_each(?))
   ORDER BY c.best_score DESC,c.first_clear_at ASC,c.id LIMIT 100`).bind(challengeId,JSON.stringify(excluded)).all()
 ]);
 const ch=chRow?parseChallengeRow(chRow):null;
 const wallUserIds=rows.results.map(r=>r.user_id);
 const publicUserIds=rows.results.filter(r=>mode(r.user_id)==='public').map(r=>r.user_id);
 const [equipment,playerSources,grantsRes]=await Promise.all([
  hydrateEquippedCollectibles(publicUserIds,env),
  challengeWallPlayerSources(env,wallUserIds),
  wallUserIds.length
   ?env.DB.prepare('SELECT user_id,tier_id FROM dev_challenge_tier_grants WHERE challenge_id=? AND user_id IN (SELECT value FROM json_each(?))').bind(challengeId,JSON.stringify(wallUserIds)).all()
   :Promise.resolve({results:[]}),
  ch?hydrateChallengeRewards(env,[ch]):Promise.resolve()
 ]);
 const grantsByUser=new Map();
 for(const g of (grantsRes?.results||[])){
  if(!grantsByUser.has(g.user_id))grantsByUser.set(g.user_id,new Set());
  grantsByUser.get(g.user_id).add(g.tier_id);
 }
 const entries=rows.results.map((r,i)=>{
  const player=playerSources.get(r.user_id),visibility=mode(r.user_id);
  const settings=privacy.get(r.user_id),anonymous=visibility==='anonymous';
  const equipped=publicCollectibleSlots(equipment.get(r.user_id),settings,visibility);
  const character=avatarById.get(settings?.avatarId)||avatarById.get(DEFAULT_AVATAR_ID);
  const displayName=anonymous||settings?.hideName?(character?.name||'大肥鹅')+'【匿名】':(challengeWallPickText(player?.name,r.display_name,r.username)||'玩家');
  const hideAvatar=anonymous||settings?.hideAvatar;
  const fallback=hideAvatar?(character?.id||DEFAULT_AVATAR_ID):null;
  const playerAvatar=hideAvatar?'/theme/'+encodeURIComponent(fallback)+'?head=1':(player?.avatar||'/theme/'+encodeURIComponent(DEFAULT_AVATAR_ID)+'?head=1');
  const isMe=Boolean(currentUser?.id&&r.user_id===currentUser.id);
  // 匿名上榜仍显示底板；隐藏底板时按无底板发布。
  const board=settings?.hideBoard?'none':(player?.board||'none');
  const highestTierTrophy=challengeWallTierTrophy(ch,r,grantsByUser.get(r.user_id));
  return {rank:i+1,isMe,displayName,avatarUrl:equipped?.avatar?.assetUrl||playerAvatar,board,
   ...publicLeaderboardDetails(player,settings,visibility),
   bestScore:r.best_score,firstClearAt:r.first_clear_at,bestUpdatedAt:r.best_updated_at,clearedTierCount:r.cleared_tier_count,
   highestTierId:r.tier_id||null,highestTierName:r.tier_name,highestTierTrophy,equipped};
 });
 const own=currentUser?.id?privacy.get(currentUser.id):null;
 return {challenge:ch,entries,ownName:mode(currentUser?.id)==='public'&&!own?.hideName};
}
async function challengeClearWall(env,challengeId,currentUser=null){
 const {entries}=await challengeBoard(env,challengeId,currentUser);
 return json({ok:true,challengeId,entries},200,{'Cache-Control':'private, no-store, no-cache, must-revalidate','Vary':'Cookie'});
}

// QQ bot 「课题榜」: running challenges are numbered in the order of the site's list.
const CHALLENGE_BOARD_OVERVIEW_ROWS=10,CHALLENGE_BOARD_DETAIL_ROWS=50,CHALLENGE_BOARD_MAX=6;
async function runningChallenges(env,now=Date.now()){
 await ensureChallengesSchema(env);
 const rows=(await env.DB.prepare(`SELECT * FROM dev_challenges WHERE status='active' AND (starts_at IS NULL OR starts_at<=?) AND (ends_at IS NULL OR ends_at>?)
  ORDER BY sort_order ASC,created_at DESC`).bind(now,now).all()).results||[];
 return rows.map((row,i)=>({...parseChallengeRow(row),no:i+1}));
}
async function challengeBoardCommand(env,event,input){
 if(!isChallengesEnabled(env))return '挑战课题功能暂未开放。';
 const challenges=await runningChallenges(env);
 if(!challenges.length)return '现在没有进行中的课题，有新课题时可以再来看。';
 let theme='';
 const query=String(input||'').replace(/(?:^|\s)(?:主题|theme)[:=]?\s*(\S+)/i,(all,name)=>{
  theme=Object.hasOwn(QQ151_THEME_MAP,name.toLowerCase())?QQ151_THEME_MAP[name.toLowerCase()]:'';
  return theme?' ':all;
 }).trim();
 let picked=challenges;
 if(query){
  const fold=text=>String(text||'').normalize('NFKC').toLowerCase().replace(/\s+/g,''),key=fold(query);
  picked=/^\d{1,2}$/.test(query)?challenges.filter(ch=>ch.no===Number(query)):challenges.filter(ch=>fold(ch.title).includes(key));
  if(!picked.length&&!/^\d+$/.test(query))picked=challenges.filter(ch=>fold(globalThis.DeepRichText.htmlToPlain(ch.description)).includes(key));
  if(!picked.length)return ['没有找到这个课题。进行中的课题：',...challenges.map(ch=>`${ch.no}. ${ch.title}`),'发「课题榜 编号」查看。'].join('\n');
 }
 const viewer=await qq154LookupLinkMemo(env.DB,event).catch(()=>null);
 return qq149ImageResult({
  kind:'challenge-board',
  boards:picked.slice(0,CHALLENGE_BOARD_MAX).map(({id,no})=>({id,no})),
  running:challenges.length,
  detail:Boolean(query)&&picked.length===1,
  group:Boolean(event.group),
  ...(viewer?.user_id?{viewerId:viewer.user_id}:{}),
  region:'cn',version:24527,
  ...(theme?{theme}:{})
 });
}
// What the renderer needs to draw the picture. In a group the asker's own row is marked only when
// it is listed under their real name; marking an anonymous row would reveal who it is.
async function challengeBoardRenderData(env,spec){
 const rowLimit=spec.detail?CHALLENGE_BOARD_DETAIL_ROWS:CHALLENGE_BOARD_OVERVIEW_ROWS;
 const boards=await Promise.all(spec.boards.map(async({id,no})=>{
  const {challenge,entries,ownName}=await challengeBoard(env,id,spec.viewerId?{id:spec.viewerId}:null);
  if(!challenge)return null;
  const showOwn=!spec.group||ownName;
  const row=e=>({rank:e.rank,name:e.displayName,avatar:e.avatarUrl,frame:e.equipped?.avatar_frame?.assetUrl||'',board:e.board,score:e.bestScore,
   tier:e.highestTierName,trophy:e.highestTierTrophy,isMe:showOwn&&e.isMe});
  const own=showOwn?entries.find(e=>e.isMe&&e.rank>rowLimit):null;
  return {no,title:challenge.title,startsAt:challenge.startsAt,endsAt:challenge.endsAt,pickCount:challenge.pickCount,
   songs:challenge.songs.map(({id:songId,difficulty,title,level,constant})=>({id:songId,difficulty,title,level,constant})),
   total:entries.length,rows:entries.slice(0,rowLimit).map(row),own:own?row(own):null};
 }));
 return boards.filter(Boolean);
}

async function listChallengesForPlayer(env,user){
 await ensureChallengesSchema(env);
 const chRows=(await env.DB.prepare("SELECT * FROM dev_challenges WHERE status IN ('active','paused') ORDER BY CASE status WHEN 'active' THEN 0 ELSE 1 END, sort_order ASC, created_at DESC").all()).results||[];
 const challenges=chRows.map(parseChallengeRow);
 await hydrateChallengeRewards(env,challenges);
 const {currencyName,balance}=await getUserDevEconomy(user?.id,env);
 const counts=await env.DB.prepare('SELECT challenge_id,COUNT(*) AS n FROM dev_challenge_completions GROUP BY challenge_id').all();
 const countsMap=new Map(counts.results.map(r=>[r.challenge_id,r.n]));
 const myCompMap=new Map(),mySubsMap=new Map(),myGrants=new Map();
 if(user?.id&&challenges.length){
  const ids=JSON.stringify(challenges.map(c=>c.id));
  const [compRes,subRes,grants]=await Promise.all([
   env.DB.prepare('SELECT * FROM dev_challenge_completions WHERE user_id=? AND challenge_id IN (SELECT value FROM json_each(?))').bind(user.id,ids).all(),
   env.DB.prepare('SELECT * FROM dev_challenge_submissions WHERE user_id=? AND challenge_id IN (SELECT value FROM json_each(?)) ORDER BY created_at DESC').bind(user.id,ids).all(),
   env.DB.prepare('SELECT challenge_id,tier_id,tier_name,verified_by,granted_at,reward_snapshot_json FROM dev_challenge_tier_grants WHERE user_id=? ORDER BY granted_at').bind(user.id).all()
  ]);
  for(const g of grants.results){
   if(!myGrants.has(g.challenge_id))myGrants.set(g.challenge_id,[]);
   myGrants.get(g.challenge_id).push({tierId:g.tier_id,tierName:g.tier_name,verifiedBy:g.verified_by,grantedAt:g.granted_at,rewardSnapshot:JSON.parse(g.reward_snapshot_json)});
  }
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
   clearCount:countsMap.get(ch.id)||0,locked:countsMap.has(ch.id),myGrants:myGrants.get(ch.id)||[],
   clearedCount:countsMap.get(ch.id)||0,
   myCompletion:comp?{
    tierId:comp.tier_id,
    tierName:comp.tier_name,
    reward:comp.reward,
    verifiedBy:comp.verified_by,
    totalScore:comp.total_score!=null?Number(comp.total_score):null,
    bestScore:comp.best_score,bestUpdatedAt:comp.best_updated_at,firstClearAt:comp.first_clear_at,clearedTierCount:comp.cleared_tier_count,
    matchedRuns,runs:matchedRuns,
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
  ok:true,currencyName,balance,challenges:items,
  summary:{total:items.length,activeCount,clearedByMe,pendingByMe},
  loggedIn:Boolean(user?.id)
 };
}

async function challengesAPI(request,env,url,ctx=null){
 const path=url.pathname,method=request.method;
 if(path!=='/api/challenges'&&!path.startsWith('/api/challenges/'))return null;
 if(!isChallengesEnabled(env))return json({error:'挑战课题功能暂未开放'},404);
 requireDB(env);
 await ensureChallengesSchema(env);

 const wall=/^\/api\/challenges\/([\w-]{4,64})\/clear-wall$/.exec(path);
 if(wall&&method==='GET'){
  const user=await session(request,env,false).catch(()=>null);
  return challengeClearWall(env,wall[1],user);
 }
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
   const removed=await env.DB.prepare('DELETE FROM dev_challenge_proof_images WHERE id=? AND owner_id=? AND submission_id IS NULL').bind(imgMatch[1],user.id).run();
   if(!removed.meta.changes)throw new AppError('图片不存在或已提交审核',404);
   if(env.SOCIAL_IMAGES)await Promise.allSettled(challengeProofKeys(imgMatch[1]).map(k=>env.SOCIAL_IMAGES.delete(k)));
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
  if(!ch||ch.status!=='active'||ch.startsAt!=null&&Date.now()<ch.startsAt||ch.endsAt!=null&&Date.now()>=ch.endsAt)throw new AppError('该课题不存在或已结束，无法提交人工审核',404);
  if(typeof wishRate==='function')await wishRate(request,env,'challenge_sub',user.id,15);
  const b=await body(request,16384);
  const targetTier=b.targetTierId?ch.tiers.find(t=>t.id===String(b.targetTierId)):ch.tiers[0];
  if(!targetTier)throw new AppError('请选择有效的目标档位',400);
  const rawImgs=Array.isArray(b.imageIds)?b.imageIds:[];
  const imageIds=[...new Set(rawImgs.map(x=>String(x||'').trim()).filter(x=>/^[a-f0-9-]{36}$/.test(x)))];
  if(!imageIds.length||imageIds.length>4||imageIds.length!==rawImgs.length)throw new AppError('请上传 1–4 张游玩结算截图',400);
  const note=challengeCleanText(b.note,300,true);
  const subId=crypto.randomUUID(),now=Date.now();
  // The insert trigger claims every proof and enforces the per-user pending limit atomically.
  const inserted=await env.DB.prepare(`INSERT INTO dev_challenge_submissions
   (id,challenge_id,user_id,target_tier_id,target_tier_name,note,image_ids_json,status,review_note,created_at)
   SELECT ?,id,?,?,?,?,?,'pending','',? FROM dev_challenges WHERE id=? AND updated_at=? AND status='active'
    AND (starts_at IS NULL OR starts_at<=?) AND (ends_at IS NULL OR ends_at>?)`)
   .bind(subId,user.id,targetTier.id,targetTier.name,note,JSON.stringify(imageIds),now,ch.id,ch.updatedAt,now,now)
   .run().catch(challengeWriteError);
  if(!inserted.meta.changes)throw new AppError('课题已变更，请刷新后重试',409,'CHALLENGE_CHANGED');
  return json({ok:true,submission:{id:subId,challengeId:ch.id,targetTierId:targetTier.id,targetTierName:targetTier.name,status:'pending',createdAt:now}},201);
 }
 return json({error:'接口不存在'},404);
}

async function saveDevChallenge(env,b,actor,existing=null){
 const db=env.DB,now=Math.max(Date.now(),(existing?.updatedAt||0)+1),id=existing?.id||'ch_'+crypto.randomUUID().replace(/-/g,'').slice(0,16);
 const input={...existing,...b};
 const title=challengeCleanText(input.title,64),description=challengeCleanRichText(input.description,600);
 if(!title)throw new AppError('请填写课题名称');
 const status=input.status||'active',sortOrder=devEconomyInt(input.sortOrder??0,-999,999);
 if(!CHALLENGE_STATUSES.has(status))throw new AppError('课题状态无效');
 const date=v=>v==null||v===''?null:devEconomyInt(v,0,Number.MAX_SAFE_INTEGER);
 const startsAt=date(input.startsAt),endsAt=date(input.endsAt);
 if(startsAt!=null&&endsAt!=null&&endsAt<=startsAt)throw new AppError('结束时间必须晚于开始时间');
 const songs=normalizeChallengeSongs(input.songs);
 const defaultCount=existing&&existing.pickCount!==existing.songs.length?existing.pickCount:songs.length;
 const pickCount=devEconomyInt(b.pickCount??defaultCount,1,songs.length);
 const strictOrder=input.strictOrder??false;
 if(typeof strictOrder!=='boolean')throw new AppError('顺序设置无效');
 const tiers=normalizeChallengeTiers(input.tiers,pickCount,songs);
 const ids=[...new Set(tiers.flatMap(t=>t.collectibleIds))];
 const items=await devVaultItems(env,ids);
 if(items.length!==ids.length)throw new AppError('奖励藏品不存在');
 const clearCount=existing?(await db.prepare('SELECT COUNT(*) AS n FROM dev_challenge_completions WHERE challenge_id=?').bind(id).first()).n:0;
 const args=[title,description,JSON.stringify(songs),JSON.stringify(tiers),pickCount,+strictOrder,status,startsAt,endsAt,sortOrder,now,id];
 if(existing){
  const changed=startsAt!==existing.startsAt||pickCount!==existing.pickCount||strictOrder!==existing.strictOrder
   ||JSON.stringify(songs)!==JSON.stringify(normalizeChallengeSongs(existing.songs))
   ||JSON.stringify(tiers)!==JSON.stringify(normalizeChallengeTiers(existing.tiers,existing.pickCount,existing.songs));
  if(changed&&clearCount)throw new AppError('已有玩家通关，请克隆课题后修改规则或奖励',409,'CHALLENGE_LOCKED');
  const result=changed?await db.prepare(`UPDATE dev_challenges SET title=?,description=?,songs_json=?,tiers_json=?,pick_count=?,strict_order=?,
   status=?,starts_at=?,ends_at=?,sort_order=?,updated_at=? WHERE id=? AND updated_at=?
   AND NOT EXISTS(SELECT 1 FROM dev_challenge_completions WHERE challenge_id=?)`).bind(...args,existing.updatedAt,id).run()
   :await db.prepare('UPDATE dev_challenges SET title=?,description=?,status=?,ends_at=?,sort_order=?,updated_at=? WHERE id=? AND updated_at=?')
    .bind(title,description,status,endsAt,sortOrder,now,id,existing.updatedAt).run();
  if(!result.meta.changes)throw new AppError('课题已变更，请刷新后重试',409,'CHALLENGE_CHANGED');
 }else{
  await db.prepare(`INSERT INTO dev_challenges(title,description,songs_json,tiers_json,pick_count,strict_order,status,starts_at,ends_at,
   sort_order,updated_at,id,created_at,created_by) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).bind(...args,now,actor?.username||'admin').run();
 }
 const challenge={id,title,description,songs,tiers,pickCount,strictOrder,status,startsAt,endsAt,sortOrder,
  clearCount,locked:clearCount>0,createdAt:existing?.createdAt??now,updatedAt:now};
 await hydrateChallengeRewards(env,[challenge],items);
 return json({ok:true,id,status,updatedAt:now,challenge},existing?200:201);
}

async function challengeAdminSubmissions(env,url){
  const st=String(url.searchParams.get('status')||'pending').trim();
  if(!['pending','approved','rejected','all'].includes(st))throw new AppError('审核状态无效',400,'INVALID_STATUS');
  const challengeId=String(url.searchParams.get('challengeId')||'').trim();
  const conds=[],args=[];
  if(['pending','approved','rejected'].includes(st)){conds.push('s.status=?');args.push(st);}
  if(challengeId){conds.push('s.challenge_id=?');args.push(challengeId);}
  const where=conds.length?' WHERE '+conds.join(' AND '):'';
  const [rowsRes,cntRes]=await Promise.all([
   env.DB.prepare(`SELECT s.*,u.username,u.display_name,ch.title AS challenge_title,ch.tiers_json,ch.songs_json,ch.pick_count,
    c.total_score AS completion_total_score,c.best_score AS completion_best_score,c.verified_by AS completion_verified_by,
    c.submission_id AS completion_submission_id,c.tier_id AS completion_tier_id
    FROM dev_challenge_submissions s LEFT JOIN users u ON u.id=s.user_id LEFT JOIN dev_challenges ch ON ch.id=s.challenge_id
    LEFT JOIN dev_challenge_completions c ON c.challenge_id=s.challenge_id AND c.user_id=s.user_id
    ${where} ORDER BY CASE s.status WHEN 'pending' THEN 0 ELSE 1 END, s.created_at DESC LIMIT 120`).bind(...args).all(),
   env.DB.prepare('SELECT status, COUNT(*) AS n FROM dev_challenge_submissions GROUP BY status').all()
  ]);
  const counts={all:0,pending:0,approved:0,rejected:0};
  for(const r of (cntRes.results||[])){
   const n=Number(r.n)||0;
   counts.all+=n;
   if(Object.hasOwn(counts,r.status))counts[r.status]+=n;
  }
  const rows=rowsRes.results||[];
  const pairKeys=[...new Set(rows.map(s=>s.challenge_id+'|'+s.user_id))];
  const grantMap=new Map();
  if(pairKeys.length){
   const grants=(await env.DB.prepare(`SELECT challenge_id,user_id,tier_id,tier_name,verified_by,evidence_json
    FROM dev_challenge_tier_grants WHERE challenge_id||'|'||user_id IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(pairKeys)).all()).results||[];
   for(const g of grants){
    const key=g.challenge_id+'|'+g.user_id;
    if(!grantMap.has(key))grantMap.set(key,[]);
    grantMap.get(key).push({tierId:g.tier_id,tierName:g.tier_name,verifiedBy:g.verified_by,submissionId:parseChallengeGrantEvidence(g).submissionId||null});
   }
  }
  const submissions=rows.map(s=>{
   let imgIds=[],tiers=[],songs=[];
   try{imgIds=JSON.parse(s.image_ids_json||'[]')||[];}catch{}
   try{tiers=JSON.parse(s.tiers_json||'[]')||[];}catch{}
   try{songs=JSON.parse(s.songs_json||'[]')||[];}catch{}
   const pickCount=Number(s.pick_count)||songs.length||1;
   const grantedTiers=grantMap.get(s.challenge_id+'|'+s.user_id)||[];
   const reviewedTotalScore=s.reviewed_total_score!=null?Number(s.reviewed_total_score):null;
   const completionScore=s.completion_submission_id===s.id&&s.completion_total_score!=null?Number(s.completion_total_score):null;
   return {
    id:s.id,
    challengeId:s.challenge_id,
    challengeTitle:s.challenge_title||'（已删除课题）',
    dominatedTierIds:computeStrictlyDominatedTiers(tiers.find(t=>t.id===s.target_tier_id),tiers,songs),
    challengeTiers:tiers,
    challengeSongs:songs,
    pickCount,
    maxTotalScore:pickCount*1010000,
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
    reviewedTotalScore,
    totalScore:reviewedTotalScore??completionScore??(s.status==='approved'&&s.completion_best_score!=null?Number(s.completion_best_score):null),
    bestScore:s.completion_best_score!=null?Number(s.completion_best_score):null,
    grantedTierIds:grantedTiers.map(g=>g.tierId),
    grantedTiers,
    completionVerifiedBy:s.completion_verified_by||null,
    completionSubmissionId:s.completion_submission_id||null,
    createdAt:Number(s.created_at)||0
   };
  });
  return {submissions,counts};
}

export async function challengesAdminAPI(request,env,ctx=null,adminActor=null){
 const url=new URL(request.url),path=url.pathname,method=request.method;
 const prefix='/api/admin/console/challenges';
 if(path!==prefix&&!path.startsWith(prefix+'/'))return null;
 if(!isChallengesEnabled(env))return json({error:'挑战课题功能暂未开放'},404);
 if(!adminActor)adminActor=await adminConsoleAuth(request,env);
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
    ...ch,clearCount:cc.total,locked:cc.total>0,
    songs:ch.songs.map(s=>({...s,jacket:'/jacket/'+s.id+'?v=90',diffName:CHALLENGE_DIFF_NAMES[s.difficulty]||'DIFF'})),
    stats:{completions:cc.total,autoCompletions:cc.auto,manualCompletions:cc.manual,pendingSubmissions:sc.pending,approvedSubmissions:sc.approved,rejectedSubmissions:sc.rejected}
   };
  });
  const vaultItems=await devVaultItems(env);
  await hydrateChallengeRewards(env,challenges,vaultItems);
  const {currencyName}=await getUserDevEconomy(null,env);
  const {submissions,counts}=await challengeAdminSubmissions(env,url);
  return json({
   ok:true,currencyName,challenges,vaultItems,submissions,submissionCounts:counts,
   summary:{
    totalChallenges:challenges.length,
    activeChallenges:challenges.filter(c=>c.status==='active').length,
    totalCompletions,
    pendingReviews
   }
  });
 }
 if(path===prefix&&method==='POST'){
  return saveDevChallenge(env,await body(request,65536),adminActor);
 }
 if(path===prefix+'/submissions'&&method==='GET')return json({ok:true,...await challengeAdminSubmissions(env,url)});
 const reviewMatch=/^\/api\/admin\/console\/challenges\/submissions\/([a-f0-9-]{36})\/review$/.exec(path);
 if(reviewMatch&&method==='POST'){
  const subId=reviewMatch[1];
  const sub=await env.DB.prepare('SELECT * FROM dev_challenge_submissions WHERE id=?').bind(subId).first();
  if(!sub)throw new AppError('审核记录不存在',404);
  const b=await body(request,8192);
  const reReview=b.reReview===true;
  if(reReview){
   if(!['approved','rejected'].includes(sub.status))throw new AppError('仅已通过或已驳回的申请可以复核',409,'NOT_REVIEWED');
  }else if(sub.status!=='pending')throw new AppError('该记录已审核',409,'ALREADY_REVIEWED');
  const decision=b.action==='approve'?'approved':b.action==='reject'?'rejected':b.decision;
  if(!['approved','rejected'].includes(decision))throw new AppError('审核操作无效',400);
  const ch=parseChallengeRow(await env.DB.prepare('SELECT * FROM dev_challenges WHERE id=?').bind(sub.challenge_id).first());
  if(!ch&&decision==='approved')throw new AppError('关联课题已被删除',404);
  const totalScore=ch?parseChallengeReviewTotalScore(b.totalScore,ch):parseChallengeReviewTotalScore(b.totalScore,{pickCount:1,songs:[{}]});
  const reviewNote=challengeCleanText(b.reviewNote,240,true),reviewedBy=adminActor?.username||'admin',now=Date.now();
  const reviewSql=reReview
   ?'UPDATE dev_challenge_submissions SET status=?,reviewed_by=?,review_note=?,reviewed_at=?,reviewed_total_score=? WHERE id=? AND status IN (\'approved\',\'rejected\')'
   :'UPDATE dev_challenge_submissions SET status=?,reviewed_by=?,review_note=?,reviewed_at=?,reviewed_total_score=? WHERE id=? AND status=\'pending\'';
  const review=env.DB.prepare(reviewSql).bind(decision,reviewedBy,reviewNote,now,totalScore,sub.id);
  if(decision==='rejected'){
   const updated=await review.run().catch(challengeWriteError);
   if(!updated.meta.changes)throw new AppError(reReview?'该记录状态已变更，请刷新后重试':'该记录已审核',409,'ALREADY_REVIEWED');
   let warnings=[],revokedTierIds=[],keptProtectedTierIds=[];
   if(reReview&&sub.status==='approved'&&ch){
    const revoked=await revokeManualChallengeGrants(env,ch,sub.user_id,sub.id,[]);
    const refreshed=await refreshChallengeCompletionAfterGrantChange(env,ch,sub.user_id,{submissionId:sub.id,forceScore:false});
    warnings=challengeReviewWarnings(revoked);
    revokedTierIds=revoked.revoked.map(g=>g.tier_id);
    keptProtectedTierIds=revoked.keptProtected.map(g=>g.tier_id);
    return json({ok:true,id:sub.id,status:decision,reReview:true,totalScore,warnings,revokedTierIds,keptProtectedTierIds,
     completionDeleted:refreshed.deleted,rewardsRetained:revoked.revoked.length>0});
   }
   return json({ok:true,id:sub.id,status:decision,reReview,totalScore,warnings});
  }
  if(!ch)throw new AppError('关联课题已被删除',404);
  const selected=selectedChallengeReviewTiers(ch,sub,b).map(hit=>({...hit,totalScore}));
  const chosen=selected[0].tier;
  const grantedTiers=await grantChallengeTiers(env,ch,sub.user_id,selected,{review,submissionId:sub.id,forceScore:reReview});
  let revoked={revoked:[],keptProtected:[]};
  if(reReview&&sub.status==='approved'){
   revoked=await revokeManualChallengeGrants(env,ch,sub.user_id,sub.id,selected.map(h=>h.tier.id));
  }
  if(reReview)await refreshChallengeCompletionAfterGrantChange(env,ch,sub.user_id,{submissionId:sub.id,forceScore:true,totalScore});
  const summary=await challengeReviewGrantSummary(env,ch,sub.user_id,grantedTiers);
  const warnings=reReview?challengeReviewWarnings(revoked):[];
  return json({ok:true,id:sub.id,status:decision,reReview,tierId:chosen.id,tierName:chosen.name,reward:chosen.reward,totalScore,
   grantedTiers,grantedTierIds:grantedTiers.map(t=>t.tierId),revokedTierIds:revoked.revoked.map(g=>g.tier_id),
   keptProtectedTierIds:revoked.keptProtected.map(g=>g.tier_id),warnings,rewardsRetained:revoked.revoked.length>0,...summary});
 }
 const chItemMatch=/^\/api\/admin\/console\/challenges\/([a-zA-Z0-9_-]{4,64})(?:\/(completions|clone))?$/.exec(path);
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
     bestScore:r.best_score,firstClearAt:r.first_clear_at,bestUpdatedAt:r.best_updated_at,clearedTierCount:r.cleared_tier_count,
     totalScore:r.total_score!=null?Number(r.total_score):null,
     achievedAt:Number(r.achieved_at)||0,
     updatedAt:Number(r.updated_at)||0
    }))
   });
  }
  if(subPath==='clone'&&method==='POST'){
   return saveDevChallenge(env,{...existing,title:existing.title.slice(0,58)+'（副本）',status:'paused'},adminActor);
  }
  if(!subPath&&['PATCH','PUT'].includes(method))return saveDevChallenge(env,await body(request,65536),adminActor,existing);
  if(!subPath&&method==='DELETE'){
   const db=env.DB;
   const images=await db.prepare(`SELECT id FROM dev_challenge_proof_images WHERE submission_id IN
    (SELECT id FROM dev_challenge_submissions WHERE challenge_id=?)`).bind(chId).all();
   const [del]=await db.batch([
    db.prepare('DELETE FROM dev_challenges WHERE id=? AND NOT EXISTS(SELECT 1 FROM dev_challenge_completions WHERE challenge_id=?)').bind(chId,chId),
    db.prepare("UPDATE dev_challenges SET status='archived',updated_at=max(updated_at+1,?) WHERE id=?").bind(Date.now(),chId),
    db.prepare(`DELETE FROM dev_challenge_proof_images WHERE submission_id IN (SELECT id FROM dev_challenge_submissions WHERE challenge_id=?)
     AND NOT EXISTS(SELECT 1 FROM dev_challenges WHERE id=?)`).bind(chId,chId),
    db.prepare('DELETE FROM dev_challenge_submissions WHERE challenge_id=? AND NOT EXISTS(SELECT 1 FROM dev_challenges WHERE id=?)').bind(chId,chId)
   ]);
   if(!del.meta.changes)return json({ok:true,mode:'archived',id:chId});
   if(env.SOCIAL_IMAGES)await Promise.allSettled(images.results.flatMap(r=>challengeProofKeys(r.id).map(k=>env.SOCIAL_IMAGES.delete(k))));
   return json({ok:true,mode:'deleted',deleted:chId});
  }
 }
 return json({error:'没有这个课题管理接口'},404);
}
