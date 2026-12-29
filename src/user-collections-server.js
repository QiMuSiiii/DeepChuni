// DeepChuni Account-Wide Permanent Collections Vault (`user_trophies`, `user_characters`, `user_collection_meta`)
// - Unifies owned trophies, characters, direct collections (plates/icons/voices), highest earned board,
//   class emblem unlocks, and equipped cosmetics at the user account level (independent of individual sources).
// - Preserves all collected items permanently even when sources are switched or deleted.

const USER_COLLECTIONS_SCHEMA_READY=new WeakSet();
const USER_COLLECTION_BOARDS=['none','silver','gold','platina','rainbow','kiwami'];
const USER_COLLECTION_FULL_ROSTER_PROVIDERS=new Set(['direct','rinnet','shironet','munet','json']);
const USER_COSMETIC_PROPAGATE_KEYS=[
 'avatar','avatarData','board','boardManual',
 'trophyId','trophyDisplay','trophySub1Id','trophySub1Display','trophySub2Id','trophySub2Display',
 'classEmblem','showHomePenguin','autoSyncAvatar','autoSyncTrophy'
];

async function ensureUserCollectionsSchema(env){
 if(!env?.DB)return;
 if(USER_COLLECTIONS_SCHEMA_READY.has(env.DB))return;
 const stmts=[
  `CREATE TABLE IF NOT EXISTS user_trophies (
   user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
   trophy_id INTEGER NOT NULL,
   trophy TEXT NOT NULL,
   updated_at INTEGER NOT NULL DEFAULT 0,
   PRIMARY KEY (user_id, trophy_id)
  )`,
  `CREATE INDEX IF NOT EXISTS idx_user_trophies_user ON user_trophies(user_id)`,
  `CREATE TABLE IF NOT EXISTS user_characters (
   user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
   char_id INTEGER NOT NULL,
   name TEXT NOT NULL DEFAULT '',
   level INTEGER NOT NULL DEFAULT 1,
   fav INTEGER NOT NULL DEFAULT 0,
   updated_at INTEGER NOT NULL DEFAULT 0,
   PRIMARY KEY (user_id, char_id)
  )`,
  `CREATE INDEX IF NOT EXISTS idx_user_characters_user ON user_characters(user_id)`,
  `CREATE TABLE IF NOT EXISTS user_collection_meta (
   user_id TEXT PRIMARY KEY NOT NULL REFERENCES users(id) ON DELETE CASCADE,
   trophies_backfilled_at INTEGER NOT NULL DEFAULT 0,
   characters_backfilled_at INTEGER NOT NULL DEFAULT 0,
   collections_json TEXT NOT NULL DEFAULT '{}',
   max_earned_board TEXT NOT NULL DEFAULT 'none',
   max_class_base INTEGER NOT NULL DEFAULT 0,
   max_class_medal INTEGER NOT NULL DEFAULT 0,
   equipped_json TEXT NOT NULL DEFAULT '{}',
   updated_at INTEGER NOT NULL DEFAULT 0
  )`
 ];
 await env.DB.batch(stmts.map(sql=>env.DB.prepare(sql)));
 USER_COLLECTIONS_SCHEMA_READY.add(env.DB);
}

function isFullRosterCharacterSource(source){
 if(!source)return false;
 return USER_COLLECTION_FULL_ROSTER_PROVIDERS.has(String(source.provider||''))||String(source.mode||'')==='prod-snapshot';
}

function filterCleanTrophyObjects(rawList,cache){
 const positiveNames=new Set();
 const parsed=[];
 for(const obj of rawList){
  if(!obj||typeof obj!=='object')continue;
  if(Number(obj.id)>=0&&typeof obj.name==='string')positiveNames.add(obj.name.normalize('NFKC').trim());
  parsed.push(obj);
 }
 return parsed.filter(obj=>{
  if(Number(obj.id)>=0||obj.color!=='normal'||typeof obj.name!=='string')return true;
  const nk=obj.name.normalize('NFKC').trim();
  if(nk==='デフォルト称号 セットすると、称号を付け替えられます')return false;
  const cands=cache?.byNameList?.get(nk);
  if(positiveNames.has(nk)&&cands&&!cands.some(c=>(c.color||'normal')==='normal'))return false;
  return true;
 });
}

function extractTrophiesFromSourcePayload(payload,pref=null){
 if(!payload||typeof payload!=='object')return [];
 const p=payload.player||{},scores=Array.isArray(payload.scores)?payload.scores:null;
 const rec=t=>typeof reconcileTrophyWithCatalog299==='function'?reconcileTrophyWithCatalog299(t,scores):t;
 return [
  ...(typeof titleList109==='function'?titleList109(payload):[]),
  ...(typeof titleList109==='function'?titleList109(p):[]),
  rec(p.trophy),rec(p.trophySub1),rec(p.trophySub2),
  pref?.trophyDisplay,pref?.trophySub1Display,pref?.trophySub2Display
 ].filter(Boolean);
}

async function upsertUserTrophies(env,userId,rawEntries,{scores=null,now=Date.now()}={}){
 if(!env?.DB||!userId||!Array.isArray(rawEntries)||!rawEntries.length)return 0;
 try{
  await ensureUserCollectionsSchema(env);
  const cache=typeof ensureOwnedTrophyCatalogCache299==='function'?ensureOwnedTrophyCatalogCache299():null;
  const reconciled=rawEntries.map(t=>typeof reconcileTrophyWithCatalog299==='function'?reconcileTrophyWithCatalog299(t,scores):t);
  const cleaned=filterCleanTrophyObjects(reconciled,cache);
  const normalized=typeof normalizeOwnedTrophies109==='function'?normalizeOwnedTrophies109(cleaned,cache?.list||[]):cleaned;
  if(!normalized.length)return 0;
  const ts=Number.isFinite(Number(now))?Math.round(Number(now)):Date.now();
  const batchSize=400;
  for(let i=0;i<normalized.length;i+=batchSize){
   const slice=normalized.slice(i,i+batchSize);
   await env.DB.prepare(`INSERT INTO user_trophies(user_id,trophy_id,trophy,updated_at)
    SELECT ?,CAST(json_extract(value,'$.id') AS INTEGER),value,? FROM json_each(?)
    WHERE json_extract(value,'$.id') IS NOT NULL
    ON CONFLICT(user_id,trophy_id) DO UPDATE SET trophy=excluded.trophy,updated_at=excluded.updated_at`)
    .bind(String(userId),ts,JSON.stringify(slice)).run();
  }
  return normalized.length;
 }catch(err){
  console.warn('user_collections.upsert_trophies_failed',String(err?.message||err));
  return 0;
 }
}

async function upsertUserCharacters(env,userId,rawEntries,player=null,{includePlayer=true,now=Date.now()}={}){
 if(!env?.DB||!userId)return 0;
 try{
  await ensureUserCollectionsSchema(env);
  const list=typeof normalizeOwnedCharacters137==='function'
   ?normalizeOwnedCharacters137(Array.isArray(rawEntries)?rawEntries:[],includePlayer?player:null)
   :[];
  if(!list.length)return 0;
  const ts=Number.isFinite(Number(now))?Math.round(Number(now)):Date.now();
  const compact=list.map(c=>({
   id:Number(c.id),
   name:typeof c.name==='string'?c.name.slice(0,120):'',
   level:Math.max(1,Number(c.level)||1),
   fav:c.fav?1:0
  })).filter(c=>Number.isInteger(c.id)&&c.id>=0);
  if(!compact.length)return 0;
  const batchSize=400;
  for(let i=0;i<compact.length;i+=batchSize){
   const slice=compact.slice(i,i+batchSize);
   await env.DB.prepare(`INSERT INTO user_characters(user_id,char_id,name,level,fav,updated_at)
    SELECT ?,CAST(json_extract(value,'$.id') AS INTEGER),
     COALESCE(json_extract(value,'$.name'),''),
     MAX(1,CAST(COALESCE(json_extract(value,'$.level'),1) AS INTEGER)),
     CASE WHEN json_extract(value,'$.fav') THEN 1 ELSE 0 END,
     ?
    FROM json_each(?) WHERE json_extract(value,'$.id') IS NOT NULL
    ON CONFLICT(user_id,char_id) DO UPDATE SET
     level=MAX(user_characters.level,excluded.level),
     fav=MAX(user_characters.fav,excluded.fav),
     name=CASE WHEN excluded.name!='' THEN excluded.name ELSE user_characters.name END,
     updated_at=excluded.updated_at`)
    .bind(String(userId),ts,JSON.stringify(slice)).run();
  }
  return compact.length;
 }catch(err){
  console.warn('user_collections.upsert_characters_failed',String(err?.message||err));
  return 0;
 }
}

function mergeVaultDirectCollections(existingObj,incomingObj){
 const prev=existingObj&&typeof existingObj==='object'?existingObj:{};
 const inc=incomingObj&&typeof incomingObj==='object'?incomingObj:{};
 if(typeof mergeDirectCollections225==='function')return mergeDirectCollections225(prev,inc);
 const out={};
 for(const k of ['plates','icons','voices']){
  const seen=new Map();
  const add=arr=>{
   if(!Array.isArray(arr))return;
   for(const it of arr){
    if(!it||typeof it!=='object')continue;
    const key=it.id!=null?('id:'+it.id):(it.name?'n:'+String(it.name).trim():'');
    if(key&&!seen.has(key))seen.set(key,it);
   }
  };
  add(prev[k]);add(inc[k]);
  if(seen.size)out[k]=[...seen.values()];
 }
 return out;
}

function maxBoardRankName(a,b){
 const na=typeof normalizePossessionBoard108==='function'?normalizePossessionBoard108(a):String(a||'none');
 const nb=typeof normalizePossessionBoard108==='function'?normalizePossessionBoard108(b):String(b||'none');
 const ia=Math.max(0,USER_COLLECTION_BOARDS.indexOf(na));
 const ib=Math.max(0,USER_COLLECTION_BOARDS.indexOf(nb));
 return USER_COLLECTION_BOARDS[Math.max(ia,ib)]||'none';
}

function parseClassEmblemPair(raw){
 if(!raw||typeof raw!=='object')return {base:0,medal:0};
 const clamp=v=>{const n=Number(v);return Number.isInteger(n)&&n>=1&&n<=6?n:0;};
 return {base:clamp(raw.base),medal:clamp(raw.medal)};
}

function extractCosmeticEquipFields(pref){
 if(!pref||typeof pref!=='object')return {};
 const out={};
 for(const k of USER_COSMETIC_PROPAGATE_KEYS){
  if(Object.hasOwn(pref,k))out[k]=pref[k];
 }
 return out;
}

async function readUserCollectionMeta(env,userId){
 if(!env?.DB||!userId)return null;
 try{
  await ensureUserCollectionsSchema(env);
  const row=await env.DB.prepare('SELECT trophies_backfilled_at,characters_backfilled_at,collections_json,max_earned_board,max_class_base,max_class_medal,equipped_json,updated_at FROM user_collection_meta WHERE user_id=?')
   .bind(String(userId)).first();
  if(!row)return {trophiesBackfilledAt:0,charactersBackfilledAt:0,collections:{},maxEarnedBoard:'none',maxClassBase:0,maxClassMedal:0,equipped:{},updatedAt:0};
  let collections={},equipped={};
  try{collections=JSON.parse(row.collections_json||'{}')||{};}catch{}
  try{equipped=JSON.parse(row.equipped_json||'{}')||{};}catch{}
  return {
   trophiesBackfilledAt:Number(row.trophies_backfilled_at)||0,
   charactersBackfilledAt:Number(row.characters_backfilled_at)||0,
   collections,
   maxEarnedBoard:USER_COLLECTION_BOARDS.includes(row.max_earned_board)?row.max_earned_board:'none',
   maxClassBase:Number(row.max_class_base)||0,
   maxClassMedal:Number(row.max_class_medal)||0,
   equipped,
   updatedAt:Number(row.updated_at)||0
  };
 }catch{
  return null;
 }
}

async function recordUserCollectionMeta(env,userId,{collections=null,earnedBoard=null,classEmblem=null,equipped=null,markTrophiesBackfilled=false,markCharactersBackfilled=false,now=Date.now()}={}){
 if(!env?.DB||!userId)return null;
 try{
  await ensureUserCollectionsSchema(env);
  const cur=await readUserCollectionMeta(env,userId)||{trophiesBackfilledAt:0,charactersBackfilledAt:0,collections:{},maxEarnedBoard:'none',maxClassBase:0,maxClassMedal:0,equipped:{},updatedAt:0};
  const ts=Number.isFinite(Number(now))?Math.round(Number(now)):Date.now();
  const nextTrophiesAt=markTrophiesBackfilled?(cur.trophiesBackfilledAt||ts):cur.trophiesBackfilledAt;
  const nextCharsAt=markCharactersBackfilled?(cur.charactersBackfilledAt||ts):cur.charactersBackfilledAt;
  const nextCollections=collections?mergeVaultDirectCollections(cur.collections,collections):cur.collections;
  const nextBoard=earnedBoard?maxBoardRankName(cur.maxEarnedBoard,earnedBoard):cur.maxEarnedBoard;
  const ce=parseClassEmblemPair(classEmblem);
  const nextBase=Math.max(cur.maxClassBase,ce.base);
  const nextMedal=Math.max(cur.maxClassMedal,ce.medal);
  let nextEquipped=cur.equipped;
  if(equipped&&typeof equipped==='object'){
   nextEquipped={...cur.equipped};
   for(const [k,v] of Object.entries(extractCosmeticEquipFields(equipped))){
    if(v===undefined)delete nextEquipped[k];
    else nextEquipped[k]=v;
   }
  }
  await env.DB.prepare(`INSERT INTO user_collection_meta(user_id,trophies_backfilled_at,characters_backfilled_at,collections_json,max_earned_board,max_class_base,max_class_medal,equipped_json,updated_at)
   VALUES(?,?,?,?,?,?,?,?,?)
   ON CONFLICT(user_id) DO UPDATE SET
    trophies_backfilled_at=MAX(user_collection_meta.trophies_backfilled_at,excluded.trophies_backfilled_at),
    characters_backfilled_at=MAX(user_collection_meta.characters_backfilled_at,excluded.characters_backfilled_at),
    collections_json=excluded.collections_json,
    max_earned_board=excluded.max_earned_board,
    max_class_base=MAX(user_collection_meta.max_class_base,excluded.max_class_base),
    max_class_medal=MAX(user_collection_meta.max_class_medal,excluded.max_class_medal),
    equipped_json=excluded.equipped_json,
    updated_at=excluded.updated_at`)
   .bind(String(userId),nextTrophiesAt,nextCharsAt,JSON.stringify(nextCollections),nextBoard,nextBase,nextMedal,JSON.stringify(nextEquipped),ts).run();
  return {trophiesBackfilledAt:nextTrophiesAt,charactersBackfilledAt:nextCharsAt,collections:nextCollections,maxEarnedBoard:nextBoard,maxClassBase:nextBase,maxClassMedal:nextMedal,equipped:nextEquipped,updatedAt:ts};
 }catch(err){
  console.warn('user_collections.meta_failed',String(err?.message||err));
  return null;
 }
}

async function ensureUserTrophiesBackfilled(env,userId){
 if(!env?.DB||!userId)return;
 await ensureUserCollectionsSchema(env);
 const meta=await readUserCollectionMeta(env,userId);
 if(meta&&meta.trophiesBackfilledAt>0)return;
 const now=Date.now();
 try{
  // Fast SQL copy of all existing source_trophies109 rows belonging to this user
  await env.DB.prepare(`INSERT OR IGNORE INTO user_trophies(user_id,trophy_id,trophy,updated_at)
   SELECT s.user_id,st.trophy_id,st.trophy,?
   FROM source_trophies109 st JOIN sources s ON s.id=st.source_id
   WHERE s.user_id=?`).bind(now,String(userId)).run().catch(()=>{});
  // Extract player.trophy* / ownedTrophies / pref displays across all user sources
  const srcs=(await env.DB.prepare("SELECT id,provider,payload,preferences FROM sources WHERE user_id=? AND provider!='manual'").bind(String(userId)).all().catch(()=>({results:[]}))).results||[];
  const extra=[];
  for(const s of srcs){
   let pay=null,pref=null;
   try{pay=JSON.parse(s.payload||'{}');}catch{}
   try{pref=JSON.parse(s.preferences||'{}');}catch{}
   if(pay)extra.push(...extractTrophiesFromSourcePayload(pay,pref));
  }
  if(extra.length)await upsertUserTrophies(env,userId,extra,{now});
  await recordUserCollectionMeta(env,userId,{markTrophiesBackfilled:true,now});
 }catch(err){
  console.warn('user_collections.backfill_trophies_failed',String(err?.message||err));
 }
}

async function ensureUserCharactersBackfilled(env,userId){
 if(!env?.DB||!userId)return;
 await ensureUserCollectionsSchema(env);
 const meta=await readUserCollectionMeta(env,userId);
 if(meta&&meta.charactersBackfilledAt>0)return;
 const now=Date.now();
 try{
  const srcs=(await env.DB.prepare("SELECT id,provider,mode,payload FROM sources WHERE user_id=? AND provider!='manual'").bind(String(userId)).all().catch(()=>({results:[]}))).results||[];
  const merged=[];
  let extraCols=null,maxBase=0,maxMedal=0;
  for(const s of srcs){
   let pay=null;
   try{pay=JSON.parse(s.payload||'{}');}catch{}
   if(!pay)continue;
   if(pay.collections&&typeof pay.collections==='object')extraCols=mergeVaultDirectCollections(extraCols,pay.collections);
   const ce=parseClassEmblemPair(pay.player?.class_emblem);
   if(ce.base>maxBase)maxBase=ce.base;
   if(ce.medal>maxMedal)maxMedal=ce.medal;
   if(isFullRosterCharacterSource(s)){
    if(Array.isArray(pay.characters))merged.push(...pay.characters);
    if(pay.player?.character&&typeof pay.player.character==='object')merged.push(pay.player.character);
   }
  }
  if(merged.length)await upsertUserCharacters(env,userId,merged,null,{includePlayer:false,now});
  await recordUserCollectionMeta(env,userId,{
   collections:extraCols,
   classEmblem:(maxBase||maxMedal)?{base:maxBase,medal:maxMedal}:null,
   markCharactersBackfilled:true,
   now
  });
 }catch(err){
  console.warn('user_collections.backfill_characters_failed',String(err?.message||err));
 }
}

async function loadUserOwnedTrophies(env,userId,{currentSource=null,currentPayload=null}={}){
 if(!env?.DB||!userId)return [];
 await ensureUserTrophiesBackfilled(env,userId);
 const cache=typeof ensureOwnedTrophyCatalogCache299==='function'?ensureOwnedTrophyCatalogCache299():null;
 const invParsed=[];
 const pushRows=rows=>{
  for(const row of (rows||[])){
   try{
    const obj=JSON.parse(row.trophy);
    if(obj)invParsed.push(obj);
   }catch{}
  }
 };
 const userRows=await env.DB.prepare('SELECT trophy FROM user_trophies WHERE user_id=?').bind(String(userId)).all().catch(()=>({results:[]}));
 pushRows(userRows?.results);
 // Also union currentSource's source_trophies109 in case tests or handoff inserted directly into source_trophies109 after backfill
 if(currentSource?.id){
  const srcRows=await env.DB.prepare('SELECT trophy FROM source_trophies109 WHERE source_id=?').bind(String(currentSource.id)).all().catch(()=>({results:[]}));
  pushRows(srcRows?.results);
 }
 const extras=[];
 if(currentSource&&currentPayload){
  const pref=typeof sourcePreferenceData==='function'?sourcePreferenceData(currentSource,currentPayload?.scores):null;
  extras.push(...extractTrophiesFromSourcePayload(currentPayload,pref));
 }
 const cleaned=filterCleanTrophyObjects([...extras,...invParsed],cache);
 return typeof normalizeOwnedTrophies109==='function'?normalizeOwnedTrophies109(cleaned,cache?.list||[]):cleaned;
}

async function loadUserOwnedCharacters(env,userId,{activePlayer=null,extraEntries=null}={}){
 if(!env?.DB||!userId)return {entries:[],vaultCount:0};
 await ensureUserCharactersBackfilled(env,userId);
 const res=await env.DB.prepare('SELECT char_id AS id,name,level,fav FROM user_characters WHERE user_id=?').bind(String(userId)).all().catch(()=>({results:[]}));
 const vaultRows=(res?.results||[]).map(r=>({
  id:Number(r.id),
  ...(r.name?{name:String(r.name)}:{}),
  level:Math.max(1,Number(r.level)||1),
  ...(r.fav?{fav:1}:{})
 }));
 const combined=[...vaultRows,...(Array.isArray(extraEntries)?extraEntries:[])];
 const normalized=typeof normalizeOwnedCharacters137==='function'
  ?normalizeOwnedCharacters137(combined,activePlayer)
  :combined;
 return {entries:normalized,vaultCount:vaultRows.length};
}

async function syncSourceToUserCollections(env,userId,sourceInfo,payload,{trophies=null,earnedBoard=null,now=Date.now()}={}){
 if(!env?.DB||!userId||!payload||typeof payload!=='object')return;
 try{
  const extraTrophies=[
   ...(Array.isArray(trophies)?trophies:[]),
   ...extractTrophiesFromSourcePayload(payload,null)
  ];
  if(extraTrophies.length){
   await upsertUserTrophies(env,userId,extraTrophies,{scores:payload.scores,now});
  }
  if(isFullRosterCharacterSource(sourceInfo)){
   const chars=Array.isArray(payload.characters)?payload.characters:[];
   if(chars.length||payload.player?.character){
    await upsertUserCharacters(env,userId,chars,payload.player,{includePlayer:true,now});
   }
  }
  const syncedB=typeof syncedAccountBoard==='function'?syncedAccountBoard({provider:sourceInfo?.provider,player:payload.player}):null;
  const boardFromPayload=maxBoardRankName(earnedBoard,syncedB);
  const ce=parseClassEmblemPair(payload.player?.class_emblem);
  const hasCols=payload.collections&&typeof payload.collections==='object'&&Object.keys(payload.collections).length>0;
  if(hasCols||boardFromPayload!=='none'||(ce.base||ce.medal)){
   await recordUserCollectionMeta(env,userId,{
    collections:hasCols?payload.collections:null,
    earnedBoard:boardFromPayload!=='none'?boardFromPayload:null,
    classEmblem:(ce.base||ce.medal)?ce:null,
    now
   });
  }
 }catch(err){
  console.warn('user_collections.sync_failed',String(err?.message||err));
 }
}

async function preserveSourceCollectionsBeforeDelete(env,userId,source){
 if(!env?.DB||!userId||!source?.id)return;
 try{
  await ensureUserCollectionsSchema(env);
  const now=Date.now();
  // Copy any source_trophies109 rows directly before ON DELETE CASCADE removes them
  await env.DB.prepare(`INSERT OR IGNORE INTO user_trophies(user_id,trophy_id,trophy,updated_at)
   SELECT ?,trophy_id,trophy,? FROM source_trophies109 WHERE source_id=?`)
   .bind(String(userId),now,String(source.id)).run().catch(()=>{});
  let payload={},pref={},summary={};
  try{payload=JSON.parse(source.payload||'{}')||{};}catch{}
  try{pref=JSON.parse(source.preferences||'{}')||{};}catch{}
  try{summary=JSON.parse(source.summary_meta||'{}')||{};}catch{}
  const payloadTrophies=extractTrophiesFromSourcePayload(payload,pref);
  if(payloadTrophies.length){
   await upsertUserTrophies(env,userId,payloadTrophies,{scores:payload.scores,now});
  }
  // Always preserve characters on delete (full roster if available, plus equipped player.character even for LXNS/Fish)
  const chars=isFullRosterCharacterSource(source)&&Array.isArray(payload.characters)?payload.characters:[];
  if(chars.length||payload.player?.character){
   await upsertUserCharacters(env,userId,chars,payload.player,{includePlayer:true,now});
  }
  const boardCandidate=maxBoardRankName(
   summary?.earnedBoard,
   typeof syncedAccountBoard==='function'?syncedAccountBoard({provider:source.provider,player:payload.player}):payload.player?.rating_possession
  );
  const ce=parseClassEmblemPair(payload.player?.class_emblem);
  const equipped=extractCosmeticEquipFields(pref);
  await recordUserCollectionMeta(env,userId,{
   collections:payload.collections&&typeof payload.collections==='object'?payload.collections:null,
   earnedBoard:boardCandidate!=='none'?boardCandidate:null,
   classEmblem:(ce.base||ce.medal)?ce:null,
   equipped:Object.keys(equipped).length?equipped:null,
   now
  });
 }catch(err){
  console.warn('user_collections.preserve_delete_failed',String(err?.message||err));
 }
}

async function propagateUserCosmeticsToSources(env,userId,originSourceId,savedPreferences,explicitKeys=null){
 if(!env?.DB||!userId||!savedPreferences||typeof savedPreferences!=='object')return;
 try{
  const cosmeticPatch={};
  const keysToSync=Array.isArray(explicitKeys)&&explicitKeys.length
   ?USER_COSMETIC_PROPAGATE_KEYS.filter(k=>explicitKeys.includes(k))
   :USER_COSMETIC_PROPAGATE_KEYS;
  if(!keysToSync.length)return;
  for(const k of keysToSync){
   cosmeticPatch[k]=Object.hasOwn(savedPreferences,k)?savedPreferences[k]:undefined;
  }
  // Persist unified equipped cosmetics in user_collection_meta so they survive deleting all sources
  await recordUserCollectionMeta(env,userId,{equipped:cosmeticPatch});
  const others=(await env.DB.prepare("SELECT id,provider,preferences,LENGTH(CAST(payload AS BLOB)) AS p_bytes,LENGTH(CAST(credentials AS BLOB)) AS c_bytes FROM sources WHERE user_id=? AND id!=? AND provider!='manual'")
   .bind(String(userId),String(originSourceId||'')).all().catch(()=>({results:[]}))).results||[];
  for(const o of others){
   let next={};
   try{next=JSON.parse(o.preferences||'{}')||{};}catch{}
   let changed=false;
   for(const [k,v] of Object.entries(cosmeticPatch)){
    if(v===undefined){
     if(Object.hasOwn(next,k)){delete next[k];changed=true;}
    }else if(JSON.stringify(next[k])!==JSON.stringify(v)){
     next[k]=v;changed=true;
    }
   }
   if(!changed)continue;
   const text=JSON.stringify(next);
   if(typeof FILE_IMPORT_ROW_BUDGET==='number'&&(Number(o.p_bytes)||0)+(Number(o.c_bytes)||0)+encoder.encode(text).byteLength+2048>FILE_IMPORT_ROW_BUDGET){
    // Skip avatarData on nearly-full file-import rows rather than breaking their row budget
    if(next.avatarData){
     delete next.avatarData;
     const smaller=JSON.stringify(next);
     if((Number(o.p_bytes)||0)+(Number(o.c_bytes)||0)+encoder.encode(smaller).byteLength+2048>FILE_IMPORT_ROW_BUDGET)continue;
     await env.DB.prepare('UPDATE sources SET preferences=? WHERE id=? AND user_id=?').bind(smaller,o.id,String(userId)).run().catch(()=>{});
    }
    continue;
   }
   await env.DB.prepare('UPDATE sources SET preferences=? WHERE id=? AND user_id=?').bind(text,o.id,String(userId)).run().catch(()=>{});
  }
 }catch(err){
  console.warn('user_collections.propagate_failed',String(err?.message||err));
 }
}

async function getUserVaultSessionSummary(env,userId){
 if(!env?.DB||!userId)return null;
 try{
  const meta=await readUserCollectionMeta(env,userId);
  if(!meta)return null;
  const cols=meta.collections||{};
  return {
   maxEarnedBoard:meta.maxEarnedBoard||'none',
   maxClassBase:meta.maxClassBase||0,
   maxClassMedal:meta.maxClassMedal||0,
   collectionsCounts:{
    plates:Array.isArray(cols.plates)?cols.plates.length:0,
    icons:Array.isArray(cols.icons)?cols.icons.length:0,
    voices:Array.isArray(cols.voices)?cols.voices.length:0
   }
  };
 }catch{
  return null;
 }
}

async function handleAccountCollectionsRoute(request,env,u,user){
 const path=u.pathname,method=request.method;
 if(path==='/api/account/trophies'){
  if(method==='GET'){
   const trophies=await loadUserOwnedTrophies(env,user.id);
   return json({ok:true,count:trophies.length,trophies},200,{'Cache-Control':'private, no-store'});
  }
  if(method==='PUT'){
   const input=await body(request,2_000_000);
   if(!Array.isArray(input?.trophies)||input.trophies.length>8000)throw new AppError('请上传不超过 8,000 条的个人称号清单');
   const titles=typeof normalizeOwnedTrophies109==='function'?normalizeOwnedTrophies109(input.trophies,ownedTrophyCatalog109()):[];
   if(!titles.length)throw new AppError('这份清单里没有可识别的称号');
   await upsertUserTrophies(env,user.id,titles);
   const trophies=await loadUserOwnedTrophies(env,user.id);
   return json({ok:true,imported:titles.length,count:trophies.length,trophies},200,{'Cache-Control':'private, no-store'});
  }
  return json({error:'方法不支持'},405);
 }
 if(path==='/api/account/characters'){
  if(method!=='GET')return json({error:'方法不支持'},405);
  const {entries}=await loadUserOwnedCharacters(env,user.id);
  const list=typeof enrichOwnedCharacters137==='function'?enrichOwnedCharacters137(entries,null):entries;
  return json({
   ok:true,
   characters:list,
   count:list.length,
   status:list.length>1?'ready':(list.length===1?'equipped_only':'empty'),
   provider:'account',
   syncable:false,
   crawlHint:false,
   lxnsEquippedOnly:false
  },200,{'Cache-Control':'private, no-store'});
 }
 if(path==='/api/account/collections'){
  if(method!=='GET')return json({error:'方法不支持'},405);
  await ensureUserTrophiesBackfilled(env,user.id);
  await ensureUserCharactersBackfilled(env,user.id);
  const [meta,trRow,chRow]=await Promise.all([
   readUserCollectionMeta(env,user.id),
   env.DB.prepare('SELECT COUNT(*) AS n FROM user_trophies WHERE user_id=?').bind(user.id).first().catch(()=>null),
   env.DB.prepare('SELECT COUNT(*) AS n FROM user_characters WHERE user_id=?').bind(user.id).first().catch(()=>null)
  ]);
  const cols=meta?.collections||{};
  return json({
   ok:true,
   trophiesCount:Number(trRow?.n)||0,
   charactersCount:Number(chRow?.n)||0,
   collections:{
    plates:Array.isArray(cols.plates)?cols.plates:[],
    icons:Array.isArray(cols.icons)?cols.icons:[],
    voices:Array.isArray(cols.voices)?cols.voices:[]
   },
   maxEarnedBoard:meta?.maxEarnedBoard||'none',
   maxClassEmblem:{base:meta?.maxClassBase||0,medal:meta?.maxClassMedal||0},
   equipped:meta?.equipped||{}
  },200,{'Cache-Control':'private, no-store'});
 }
 if(path==='/api/account/cosmetics'&&method==='PATCH'){
  const pref=await body(request,150000);
  const meta=await readUserCollectionMeta(env,user.id)||{maxEarnedBoard:'none',equipped:{}};
  const prev=meta.equipped||{};
  const boards=USER_COLLECTION_BOARDS;
  const maxIdx=Math.max(0,boards.indexOf(meta.maxEarnedBoard||'none'));
  const next={...prev};
  if(Object.hasOwn(pref,'board')){
   const b=String(pref.board||'none');
   if(!boards.includes(b))throw new AppError('底板参数无效',400,'INVALID_BOARD');
   const clamped=boards.indexOf(b)>maxIdx?boards[maxIdx]:b;
   next.board=clamped;
   if(boards.indexOf(clamped)<maxIdx)next.boardManual=true;else delete next.boardManual;
  }
  if(Object.hasOwn(pref,'avatar')){
   const aid=String(pref.avatar||'');
   if(aid!=='custom-penguin-244'&&!avatarById.has(aid))throw new AppError('头像选项无效');
   next.avatar=aid;
   if(aid!=='custom-penguin-244'&&!Object.hasOwn(pref,'avatarData'))delete next.avatarData;
  }
  if(Object.hasOwn(pref,'avatarData')){
   const ad=pref.avatarData;
   if(ad===null||ad===''){delete next.avatarData;}
   else{
    if(typeof ad!=='string'||!/^data:image\/(?:webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(ad)||ad.length>130000)throw new AppError('头像格式或大小无效');
    next.avatarData=ad;
   }
  }
  if(Object.hasOwn(pref,'autoSyncAvatar'))next.autoSyncAvatar=Boolean(pref.autoSyncAvatar);
  if(Object.hasOwn(pref,'autoSyncTrophy'))next.autoSyncTrophy=Boolean(pref.autoSyncTrophy);
  if(Object.hasOwn(pref,'showHomePenguin'))next.showHomePenguin=pref.showHomePenguin!==false;
  if(Object.hasOwn(pref,'classEmblem')){
   const raw=pref.classEmblem;
   if(!raw||typeof raw!=='object'){delete next.classEmblem;}
   else{
    const parseF=v=>{if(v===undefined||v===null||v===''||v==='auto')return null;const n=Number(v);if(!Number.isInteger(n)||n<0||n>6)throw new AppError('段位标识参数无效');return n;};
    const b=parseF(raw.base),m=parseF(raw.medal);
    if(b===null&&m===null)delete next.classEmblem;
    else next.classEmblem={...(b!==null?{base:b}:{}),...(m!==null?{medal:m}:{})};
   }
  }
  let ownedTrophiesCache=null;
  const resolveSlot=async(idKey,dispKey)=>{
   if(!Object.hasOwn(pref,idKey))return;
   const rawId=pref[idKey]!==null&&pref[idKey]!==''?Number(pref[idKey]):null;
   const nextId=Number.isFinite(rawId)?(ownedTrophyCatalogById299().get(rawId)?.id??rawId):null;
   if(nextId===null||nextId===0){next[idKey]=nextId;delete next[dispKey];return;}
   if(!ownedTrophiesCache)ownedTrophiesCache=await loadUserOwnedTrophies(env,user.id);
   const owned=ownedTrophiesCache.find(t=>Number(t.id)===nextId)||null;
   if(!owned)throw new AppError('称号条件尚未全部完成',403,'LOCKED_TROPHY');
   next[idKey]=nextId;next[dispKey]=owned;
  };
  await resolveSlot('trophyId','trophyDisplay');
  await resolveSlot('trophySub1Id','trophySub1Display');
  await resolveSlot('trophySub2Id','trophySub2Display');
  const explicitKeys=USER_COSMETIC_PROPAGATE_KEYS.filter(k=>Object.hasOwn(pref,k)||(k==='boardManual'&&Object.hasOwn(pref,'board'))||(k==='trophyDisplay'&&Object.hasOwn(pref,'trophyId'))||(k==='trophySub1Display'&&Object.hasOwn(pref,'trophySub1Id'))||(k==='trophySub2Display'&&Object.hasOwn(pref,'trophySub2Id'))||(k==='avatarData'&&Object.hasOwn(pref,'avatar')&&pref.avatar!=='custom-penguin-244'));
  await propagateUserCosmeticsToSources(env,user.id,'',next,explicitKeys);
  return json({ok:true,preferences:next,equipped:next},200,{'Cache-Control':'private, no-store'});
 }
 return null;
}
