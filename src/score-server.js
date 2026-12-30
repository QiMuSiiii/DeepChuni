const DEFAULT_AVATAR_ID='avatar-blue-whale-reference';
const avatarByGameId=new Map(AVATAR_CATALOG.avatars.filter(a=>Number.isInteger(a.gameId)).map(a=>[a.gameId,a]));
function normCharaMatchKey344(s){return String(s||'').normalize('NFKC').toLowerCase().replace(/[\s\u3000・･•‧\-_=/／【】「」『』()（）♡♥☆♪!！?？]+/g,'');}
const avatarByNormName344=(()=>{
 const exact=new Map(),base=new Map();
 for(const a of AVATAR_CATALOG.avatars){
  const k=normCharaMatchKey344(a.name);
  if(k&&(!exact.has(k)||a.kind==='sega'))exact.set(k,a);
  for(const al of (a.aliases||[])){
   const ak=normCharaMatchKey344(al);
   if(ak&&!exact.has(ak))exact.set(ak,a);
  }
  const rawBase=String(a.name||'').split(/[／/]/)[0];
  const bk=normCharaMatchKey344(rawBase);
  if(bk&&(!base.has(bk)||a.kind==='sega'))base.set(bk,a);
 }
 return {exact,base};
})();
function matchAvatarByCharacterName(rawName){
 const s=String(rawName||'').trim();if(!s)return null;
 const k=normCharaMatchKey344(s);
 if(k&&avatarByNormName344.exact.has(k))return avatarByNormName344.exact.get(k);
 if(/[／/]/.test(s)){
  const bk=normCharaMatchKey344(s.split(/[／/]/)[0]);
  if(bk&&avatarByNormName344.base.has(bk))return avatarByNormName344.base.get(bk);
 }
 return null;
}
function extractPlayerCharacterId(payload){
 const p=payload?.player;if(!p||typeof p!=='object')return null;
 const raw=p.character?.id??p.character_id??p.chara_id??(Number.isInteger(p.character)?p.character:null);
 if(raw===null||raw===undefined||raw==='')return null;
 const id=Number(raw);
 return Number.isInteger(id)&&id>=0?id:null;
}
function extractPlayerCharacterName(payload){
 const p=payload?.player;if(!p||typeof p!=='object')return '';
 return String(p.character?.name||p.characterName||p.character_name||'').trim();
}
function matchAvatarByCharacterId(payload){
 const gameId=extractPlayerCharacterId(payload);
 if(gameId!=null&&avatarByGameId.has(gameId))return avatarByGameId.get(gameId);
 return matchAvatarByCharacterName(extractPlayerCharacterName(payload));
}
function resolveSyncedAvatarPreferences(payload,old={}){
 const matched=matchAvatarByCharacterId(payload),next={...old};let changed=false;
 const autoSync=old?.autoSyncAvatar!==false;
 if(autoSync&&matched){
  if(next.avatar!==matched.id){next.avatar=matched.id;changed=true;}
  if(next.avatarData){delete next.avatarData;changed=true;}
 }else if(!next.avatar&&!next.avatarData){
  next.avatar=matched?.id||DEFAULT_AVATAR_ID;changed=true;
 }
 const boardOrder=['none','silver','gold','platina','rainbow','kiwami'];
 const syncedBoard=normalizePossessionBoard108(payload?.player?.rating_possession);
 const curBoard=normalizePossessionBoard108(next.board);
 const curIdx=boardOrder.indexOf(curBoard),syncIdx=boardOrder.indexOf(syncedBoard);
 if(syncIdx>curIdx&&!old?.boardManual){
  next.board=syncedBoard;delete next.boardManual;changed=true;
 }else if(curIdx>syncIdx&&(!old?.boardManual||syncedBoard!=='none')){
  next.board=syncedBoard;delete next.boardManual;changed=true;
 }
 if(syncedBoard!=='none'){
  if(next._syncedBoard!==syncedBoard){next._syncedBoard=syncedBoard;changed=true;}
 }else if(Object.hasOwn(next,'_syncedBoard')){
  delete next._syncedBoard;changed=true;
 }
 const autoSyncTrophy=old?.autoSyncTrophy!==false;
 const p=payload?.player;
 if(autoSyncTrophy&&p&&typeof p==='object'){
  const is3SlotNet=payload?.meta?.provider==='DeepChuni 直连'||payload?.meta?.provider==='RinNET'||payload?.meta?.provider==='RinNET 私服'||payload?.meta?.provider==='ShiroNet 私服'||payload?.meta?.provider==='MuNET 私服'||payload?.meta?.authMethod==='rinnet'||payload?.meta?.authMethod==='shironet'||payload?.meta?.authMethod==='munet'||Object.hasOwn(p,'trophySub1')||Object.hasOwn(p,'trophySub2');
  if(is3SlotNet&&Boolean(p.trophy||p.trophySub1||p.trophySub2)){
   if(next.trophyId!=null){next.trophyId=null;changed=true;}
   for(const k of ['trophyDisplay','trophySub1Id','trophySub1Display','trophySub2Id','trophySub2Display']){
    if(Object.hasOwn(next,k)){delete next[k];changed=true;}
   }
  }else if(!is3SlotNet&&p.trophy){
   if(next.trophyId!=null){next.trophyId=null;changed=true;}
   if(Object.hasOwn(next,'trophyDisplay')){delete next.trophyDisplay;changed=true;}
  }
 }
 return {next,changed,matched,characterId:extractPlayerCharacterId(payload),autoSyncAvatar:autoSync,autoSyncTrophy};
}
async function applySyncedAvatarPreference(sourceId,user,payload,env){
 let vaultEquipped=null;
 if(user?.id&&typeof readUserCollectionMeta==='function'){
  try{vaultEquipped=(await readUserCollectionMeta(env,user.id))?.equipped||null;}catch{}
 }
 for(let attempt=0;attempt<3;attempt++){
  const row=await env.DB.prepare('SELECT id,preferences,LENGTH(CAST(payload AS BLOB)) AS p_bytes,LENGTH(CAST(credentials AS BLOB)) AS c_bytes FROM sources WHERE id=? AND user_id=?').bind(sourceId,user.id).first();
  if(!row)throw new AppError('找不到该账号的数据源',404,'NOT_FOUND');
  const rawOld=sourcePreferenceData(row);
  let old=rawOld;
  if(vaultEquipped&&Object.keys(rawOld).length===0){
   old={...rawOld};
   if(vaultEquipped.autoSyncAvatar===false){
    old.autoSyncAvatar=false;
    if(vaultEquipped.avatar)old.avatar=vaultEquipped.avatar;
    if(vaultEquipped.avatarData)old.avatarData=vaultEquipped.avatarData;
   }
   if(vaultEquipped.autoSyncTrophy===false){
    old.autoSyncTrophy=false;
    for(const k of ['trophyId','trophyDisplay','trophySub1Id','trophySub1Display','trophySub2Id','trophySub2Display']){
     if(Object.hasOwn(vaultEquipped,k))old[k]=vaultEquipped[k];
    }
   }
   if(vaultEquipped.boardManual&&vaultEquipped.board){old.board=vaultEquipped.board;old.boardManual=true;}
   if(vaultEquipped.classEmblem)old.classEmblem=vaultEquipped.classEmblem;
   if(vaultEquipped.showHomePenguin===false)old.showHomePenguin=false;
  }
  const {next,changed:syncChanged,matched,characterId}=resolveSyncedAvatarPreferences(payload,old);
  const changed=syncChanged||Object.keys(old).length!==Object.keys(rawOld).length;
  if(payload&&typeof payload==='object'){
   payload.meta={...(payload.meta||{}),characterAvatar:{characterId,matched:Boolean(matched),avatarId:matched?.id||null,avatarName:matched?.name||null}};
  }
  if(!changed)return {preferences:publicSourcePreferences(old),matched,characterId};
  const text=JSON.stringify(next);
  if((Number(row.p_bytes)||0)+(Number(row.c_bytes)||0)+encoder.encode(text).byteLength+2048>FILE_IMPORT_ROW_BUDGET){
   return {preferences:publicSourcePreferences(old),matched,characterId};
  }
  const result=await env.DB.prepare('UPDATE sources SET preferences=? WHERE id=? AND user_id=? AND preferences=?').bind(text,row.id,user.id,row.preferences||'{}').run();
  if(result.meta.changes)return {preferences:publicSourcePreferences(next),matched,characterId};
 }
 const latest=await env.DB.prepare('SELECT preferences FROM sources WHERE id=? AND user_id=?').bind(sourceId,user.id).first();
 return {preferences:publicSourcePreferences(sourcePreferenceData(latest||{})),matched:matchAvatarByCharacterId(payload),characterId:extractPlayerCharacterId(payload)};
}
async function setQuickSyncPriority(user,sourceId,env){
 const targetId=sourceId?String(sourceId):null;
 if(targetId){
  const target=await ownedSource(targetId,user,env);
  if(target.provider==='manual')throw new AppError('请选择有效的玩家数据源',404);
  if(target.mode==='prod-snapshot'||FILE_IMPORT_PROVIDERS.includes(target.provider))throw new AppError('文件导入档案暂不支持自动同步，请选择落雪或水鱼数据源',400,'IMPORT_ONLY');
 }
 const list=await env.DB.prepare("SELECT * FROM sources WHERE user_id=? AND provider!='manual'").bind(user.id).all();
 for(const row of (list.results||[])){
  const pref=sourcePreferenceData(row),want=Boolean(targetId&&row.id===targetId);
  if(Boolean(pref.quickSyncPriority)===want)continue;
  const visible=publicSourcePreferences(pref);
  if(want)visible.quickSyncPriority=true;else delete visible.quickSyncPriority;
  await persistProfilePreferences(row,user,env,visible);
 }
 return targetId;
}
function sourcePreferenceData(source,scores=null){
 let raw={};
 try{raw=typeof source?.preferences==='string'?JSON.parse(source.preferences||'{}'):(source?.preferences||{});}catch{}
 const out=normalizeStoredOpLocks(raw);
 if(typeof reconcileTrophyWithCatalog299==='function'){
  if(out.trophyDisplay)out.trophyDisplay=reconcileTrophyWithCatalog299(out.trophyDisplay,scores);
  if(out.trophySub1Display)out.trophySub1Display=reconcileTrophyWithCatalog299(out.trophySub1Display,scores);
  if(out.trophySub2Display)out.trophySub2Display=reconcileTrophyWithCatalog299(out.trophySub2Display,scores);
 }
 return out;
}
function publicSourcePreferences(preferences){const {_server,_scoreOverrides,_scoreRevision,_syncedBoard,_opLocksEpoch,...visible}=preferences||{};return visible;}
function sourceScoreView(source,scores=null){const pref=sourcePreferenceData(source,scores);return {preferences:publicSourcePreferences(pref),scoreOverrides:pref._scoreOverrides||{},scoreRevision:pref._scoreRevision||0};}
let chartNotesIndex127=null;
function lookupChartNoteCount127(songId,difficulty){
 if(!chartNotesIndex127){
  chartNotesIndex127=new Map();
  if(typeof CATALOG==='object'&&Array.isArray(CATALOG?.songs)){
   for(const s of CATALOG.songs){
    for(const d of s.difficulties||[]){
     const raw=typeof d.notes==='number'?d.notes:d.notes?.total;
     const n=Number(raw);
     if(Number.isSafeInteger(n)&&n>0&&n<20000)chartNotesIndex127.set(s.id+':'+(d.difficulty??d.level_index),n);
    }
   }
  }
 }
 return chartNotesIndex127.get(Number(songId)+':'+Number(difficulty))??null;
}
function isImpossibleVoidScore127(score,noteCount){
 if(!Number.isInteger(score)||score<0||score>1010000)return true;
 const n=Number(noteCount);
 if(!Number.isSafeInteger(n)||n<=0||n>=20000)return false;
 // Exact CHUNITHM 1-JUSTICE score: 1010000 - ceil(10000/N). Scores strictly between 1J and 1,010,000 are mathematically unreachable.
 const oneJ=1010000-Math.floor((10000+n-1)/n);
 return score>oneJ&&score<1010000;
}
function sanitizeScoreRecord127(row,noteCount=null){
 if(!row||!Number.isInteger(row.score)||row.score<0||row.score>1010000)return null;
 const notes=noteCount!=null?noteCount:lookupChartNoteCount127(row.id,row.level_index);
 if(isImpossibleVoidScore127(row.score,notes))return null;
 let lamp=['fullcombo','alljustice','alljusticecritical'].includes(row.full_combo)?row.full_combo:null;
 if(row.score===1010000)lamp='alljusticecritical';
 else if(lamp==='alljusticecritical')lamp=row.score>=1000000?'alljustice':row.score>=500000?'fullcombo':null;
 else if(lamp==='alljustice'&&row.score<1000000)lamp=row.score>=500000?'fullcombo':null;
 else if(lamp==='fullcombo'&&row.score<500000)lamp=null;
 const chain=isFullChain(row.full_chain)?row.full_chain:null;
 return {...row,full_combo:lamp,full_chain:chain};
}
function validateScoreCorrection(input,noteCount=null){
 if(!Number.isInteger(input.score)||input.score<0||input.score>1010000)throw new AppError('分数须为 0–1,010,000 的整数');
 if(![null,undefined,'fullcombo','alljustice','alljusticecritical'].includes(input.full_combo)||![null,undefined,'fullchain','fullchain2'].includes(input.full_chain))throw new AppError('达成标记无效');
 if(input.full_combo==='fullcombo'&&input.score<500000)throw new AppError('FC 分数不能低于 500,000');
 if(input.full_combo==='alljustice'&&input.score<1000000)throw new AppError('AJ 分数不能低于 1,000,000');
 if(input.full_combo==='alljusticecritical'&&input.score!==1010000)throw new AppError('AJC 必须对应 1,010,000 分');
 if(isImpossibleVoidScore127(input.score,noteCount))throw new AppError('该分数处于谱面物量物理不可达区间，请核对实际分数');
 return {score:input.score,full_combo:input.score===1010000?'alljusticecritical':input.full_combo||null,full_chain:input.full_chain||null,updatedAt:Date.now()};
}
async function mutateSourceScore(request,env,id,song,difficulty,restore=false){
 const user=await session(request,env),source=await ownedSource(id,user,env),input=await body(request,2048),pref=sourcePreferenceData(source),revision=pref._scoreRevision||0;
 if(source.provider==='manual')throw new AppError('请选择一个玩家数据源',400);
 if(input.expectedRevision!==revision)throw new AppError('成绩已被另一处修改，请重新读取后操作',409,'SCORE_CONFLICT');
 const songId=Number(song),d=Number(difficulty),key=songId+':'+d;
 const local=(JSON.parse(source.payload).scores||[]).some(r=>r.id===songId&&r.level_index===d);
 let known=false;
 const baseSong=CATALOG.songs.find(s=>s.id===songId);known=!!baseSong?.difficulties?.some(c=>(c.difficulty??c.level_index)===d);
 // Historical/JP-exclusive records can be present in a valid source payload.
 if(!local&&!known){const data=await queryCatalogFor('jp',defaultConstantVersion('jp'),env);known=!!data.songs?.some(s=>s.id===songId&&s.difficulties.some(c=>(c.difficulty??c.level_index)===d));}
 if(!local&&!known)throw new AppError('没有找到对应谱面',400,'UNKNOWN_CHART');
 const overrides={...(pref._scoreOverrides||{})};
 const chartNotes=lookupChartNoteCount127(songId,d);
 // `base` = the synced score when the correction was made, so a later sync only clears it once the
 // upstream data actually moves (pruneStaleScoreOverrides231); a deliberate downward correction survives re-syncs.
 const upstreamBase=(JSON.parse(source.payload).scores||[]).filter(r=>r.id===songId&&r.level_index===d).reduce((m,r)=>Math.max(m,Number(r.score)||0),-1);
 if(restore)delete overrides[key];else overrides[key]=request.method==='DELETE'?{deleted:true,updatedAt:Date.now()}:{...validateScoreCorrection(input,chartNotes),...(upstreamBase>=0?{base:upstreamBase}:{})};
 const next={...pref,_scoreOverrides:overrides,_scoreRevision:revision+1},text=JSON.stringify(next);
 assertFileImportRowBudget(source.payload,source.credentials,text);
 const result=await env.DB.prepare('UPDATE sources SET preferences=? WHERE id=? AND user_id=? AND preferences=?').bind(text,source.id,user.id,source.preferences||'{}').run();
 if(!result.meta.changes)throw new AppError('档案已更新，请重新读取后操作',409,'SCORE_CONFLICT');
 return {ok:true,scoreOverrides:overrides,scoreRevision:revision+1};
}
async function persistProfilePreferences(source,user,env,visible){
 // Preserve server-owned corrections even if profile and score editors overlap.
 for(let attempt=0;attempt<3;attempt++){
  const latest=attempt?await ownedSource(source.id,user,env):source,old=sourcePreferenceData(latest);
  const next={...visible,_server:old._server,_opLocksEpoch:OP_LOCKS_RESET_EPOCH,...old._scoreOverrides?{_scoreOverrides:old._scoreOverrides}:{},...old._scoreRevision?{_scoreRevision:old._scoreRevision}:{},...old._syncedBoard?{_syncedBoard:old._syncedBoard}:{}};
  if(!Object.hasOwn(visible,'showCharacterLevel')&&old.showCharacterLevel===true)next.showCharacterLevel=true;
  const text=JSON.stringify(next);assertFileImportRowBudget(latest.payload,latest.credentials,text);
  const result=await env.DB.prepare('UPDATE sources SET preferences=? WHERE id=? AND user_id=? AND preferences=?').bind(text,source.id,user.id,latest.preferences||'{}').run();
  if(result.meta.changes)return publicSourcePreferences(next);
 }
 throw new AppError('档案正在被另一操作修改，请重试',409,'SCORE_CONFLICT');
}
function effectiveSourceTag109(provider,tag){
 if(provider==='rinnet'||provider==='shironet'||provider==='munet')return 'other';
 return provider==='lxns'||provider==='fish'?'cn_arcade':tag||'cn_arcade';
}
function sourceSampleEligible(provider,mode,payload,sourceTag='cn_arcade'){
 if(mode==='prod-snapshot'||payload?.meta?.fromImports||payload?.fromImports)return 0;
 return (!['csv','manual'].includes(provider)&&mode!=='csv'&&mode!=='manual')?1:0;
}
// The game region outside CN that a source plays in, or null. Such sources never use the CN catalog or board rules.
function sourceOverseasRegion(provider,payload){
 if(!['direct','json','csv'].includes(provider))return isPrivateCardProvider(provider)?'jp':null;
 const catalog=String(payload?.jsonCatalog||payload?.meta?.jsonCatalog||'');
 return catalog.startsWith('jp')?'jp':catalog.startsWith('intl')?'intl':null;
}
function sourceSummaryMetaJSON(provider,mode,friendCode,payload){
 const p=payload?.player||{};
 const overseas=['direct','csv'].includes(provider)&&!!sourceOverseasRegion(provider,payload);
 const useCnMetrics=provider==='lxns'||provider==='fish'||(provider==='direct'&&!overseas);
 const mateRating=payload?.meta?.mateRating??((provider==='json'||provider==='rinnet'||provider==='shironet'||provider==='munet'||overseas)?p.rating??null:null);
 const cnRating=useCnMetrics?(payload?.meta?.cnRating??null):null;
 const cnOp=useCnMetrics?(payload?.meta?.cnOp??null):null;
 const cnOpMax=useCnMetrics?(payload?.meta?.cnOpMax??null):null;
 const cnOpPct=useCnMetrics?(payload?.meta?.cnOpPct??null):null;
 const gameVersion=gameVersionIn(payload);
 const effectiveRating=useCnMetrics?(cnRating??p.rating??null):(mateRating??p.rating??null);
 return JSON.stringify({
  player:{name:p.name||null,rating:effectiveRating,rating_possession:p.rating_possession||'none',friend_code:p.friend_code||friendCode||null,level:p.level??null,reborn_count:p.reborn_count??null,trophy:(p.trophy&&typeof reconcileTrophyWithCatalog299==='function'?reconcileTrophyWithCatalog299(p.trophy,payload?.scores):(p.trophy||null)),characterId:extractPlayerCharacterId(payload),characterLevel:equippedCharacterLevel(p),characterName:typeof p.character?.name==='string'?p.character.name.trim().slice(0,100)||null:null,class_emblem:p.class_emblem||null},
  mateRating:mateRating??null,
  cnRating:cnRating??null,
  cnOp:cnOp??null,
  cnOpMax:cnOpMax??null,
  synced:syncedPlayerStats(provider,p),
  ...(Number.isFinite(payload?.meta?.cnOpMaxBase)&&cnOpMax!=null?{cnOpMaxBase:payload.meta.cnOpMaxBase}:{}),
  cnOpPct:cnOpPct??null,
  ...(payload?.meta?.earnedBoard?{earnedBoard:String(payload.meta.earnedBoard)}:{}),
  ...(provider==='json'?{mateRatingChecked:true}:{}),
  ...(provider==='lxns'||provider==='fish'||provider==='direct'?{cnRatingChecked:true,cnOpChecked:cnOp!=null}:{}),
  scoreCount:Array.isArray(payload?.scores)?payload.scores.length:0,
  ...(payload?.meta?.fromImports?{fromImports:true}:{}),
  ...(gameVersion?{gameVersion}:{}),
  partial:!!payload?.partial,
  readAt:payload?.meta?.readAt||null,
  jsonCatalog:payload?.jsonCatalog||payload?.meta?.jsonCatalog||null
 });
}
function todoTargetMet(todo,row){
 if(!row)return false;
 if(todo.target_type==='fc')return ['fullcombo','alljustice','alljusticecritical'].includes(row.full_combo);
 if(todo.target_type==='aj')return ['alljustice','alljusticecritical'].includes(row.full_combo);
 if(todo.target_type==='ajc')return row.score===1010000||row.full_combo==='alljusticecritical';
 return Number.isInteger(row.score)&&row.score>=Number(todo.target_value||1007500);
}
async function reconcileTodosAfterSync(user,scores,env){
 if(!user?.id||!env?.DB||!Array.isArray(scores)||!scores.length)return [];
 try{
  const pending=(await env.DB.prepare("SELECT id,song_id,difficulty,target_type,target_value,note FROM user_todos WHERE user_id=? AND status='pending'").bind(user.id).all()).results||[];
  if(!pending.length)return [];
  // Done by what the home page shows, not by a source that takes no part in it.
  const shown=(await homeProfile(env,user.id))?.data.scores||scores,map=new Map(shown.map(r=>[r.id+':'+r.level_index,r])),now=Date.now(),completed=[];
  for(const todo of pending){
   const r=map.get(todo.song_id+':'+todo.difficulty);
   if(!todoTargetMet(todo,r))continue;
   const upd=await env.DB.prepare("UPDATE user_todos SET status='done',resolved_score=?,resolved_at=?,updated_at=? WHERE id=? AND user_id=? AND status='pending'").bind(r.score??null,now,now,todo.id,user.id).run();
   if(upd.meta?.changes)completed.push({id:todo.id,songId:todo.song_id,difficulty:todo.difficulty,targetType:todo.target_type,targetValue:todo.target_value,resolvedScore:r.score??null,combo:r.full_combo||null,note:todo.note||''});
  }
  return completed;
 }catch{return [];}
}
