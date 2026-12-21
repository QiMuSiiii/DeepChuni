// DeepChuni v222 · Song Alias & Creator/Designer/Pen-Name (马甲) Audit Engine.
// Zero-migration durable persistence via qq_bot_contexts149; immediately syncs to /api/aliases, website search & QQ Bot.

const ALIAS_SONGS_KEY222='aliases222:songs';
const ALIAS_CREATORS_KEY222='aliases222:creators';
const ALIAS_FOREVER222=9999999999999;

function getAliasCache222(){
 if(!globalThis.__dcAliasCache222)globalThis.__dcAliasCache222={songs:null,creators:null,expires:0,rev:'0-0'};
 return globalThis.__dcAliasCache222;
}

function normAuditText222(v){
 return String(v??'').normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]+/gu,'');
}
function cleanAliasList222(list){
 const out=[],seen=new Set();
 for(const raw of Array.isArray(list)?list:[]){
  const s=String(raw??'').trim().replace(/\s+/g,' ').slice(0,80);
  if(!s)continue;
  const k=s.toLowerCase();
  if(seen.has(k))continue;
  seen.add(k);
  out.push(s);
 }
 return out;
}

export function invalidateAliasOverrides222(){
 globalThis.__dcAliasCache222={songs:null,creators:null,expires:0,rev:'0-0'};
 try{if(typeof songAliasesCache132!=='undefined')songAliasesCache132=null;}catch{}
}

export async function loadAliasOverrides222(env,force=false){
 const now=Date.now();
 const cache=getAliasCache222();
 if(!force&&cache.songs&&cache.creators&&cache.expires>now){
  return cache;
 }
 let songs={},creators={items:{}},sRev='0',cRev='0';
 if(env?.DB){
  try{
   const rows=await env.DB.prepare('SELECT qq_id, spec FROM qq_bot_contexts149 WHERE qq_id IN (?,?)')
    .bind(ALIAS_SONGS_KEY222,ALIAS_CREATORS_KEY222).all();
   for(const r of (rows?.results||[])){
    try{
     const raw=String(r.spec||'{}');
     const parsed=JSON.parse(raw);
     if(r.qq_id===ALIAS_SONGS_KEY222&&parsed&&typeof parsed==='object'){
      const {_meta,...rest}=parsed;
      songs=rest;
      sRev=String(_meta?.updatedAt||raw.length);
     }
     if(r.qq_id===ALIAS_CREATORS_KEY222&&parsed&&typeof parsed==='object'){
      creators=parsed.items?{items:parsed.items}:{items:parsed};
      cRev=String(parsed._meta?.updatedAt||raw.length);
     }
    }catch{}
   }
  }catch{}
 }
 const rev=sRev+'-'+cRev;
 globalThis.__dcAliasCache222={songs,creators,expires:now+5000,rev};
 return globalThis.__dcAliasCache222;
}

async function saveSongAliasOverrides222(env,songs){
 if(!env?.DB)throw new Error('数据库不可用');
 const payload=JSON.stringify({...songs,_meta:{updatedAt:Date.now()}});
 await env.DB.prepare('INSERT INTO qq_bot_contexts149(qq_id,spec,page,total_pages,expires_at) VALUES(?,?,1,1,?) ON CONFLICT(qq_id) DO UPDATE SET spec=excluded.spec,expires_at=excluded.expires_at')
  .bind(ALIAS_SONGS_KEY222,payload,ALIAS_FOREVER222).run();
 invalidateAliasOverrides222();
}

async function saveCreatorAliasOverrides222(env,creators){
 if(!env?.DB)throw new Error('数据库不可用');
 const payload=JSON.stringify({items:creators?.items||{},_meta:{updatedAt:Date.now()}});
 await env.DB.prepare('INSERT INTO qq_bot_contexts149(qq_id,spec,page,total_pages,expires_at) VALUES(?,?,1,1,?) ON CONFLICT(qq_id) DO UPDATE SET spec=excluded.spec,expires_at=excluded.expires_at')
  .bind(ALIAS_CREATORS_KEY222,payload,ALIAS_FOREVER222).run();
 invalidateAliasOverrides222();
}

export function applySongAliasOverrides222(aliasMap,songOverrides){
 if(!(aliasMap instanceof Map)||!songOverrides||typeof songOverrides!=='object')return aliasMap;
 for(const [sid,patch] of Object.entries(songOverrides)){
  if(!patch||typeof patch!=='object')continue;
  const key=String(sid);
  const removed=new Set((patch.remove||[]).map(x=>String(x||'').trim().toLowerCase()));
  const cur=(aliasMap.get(key)||[]).filter(a=>!removed.has(String(a||'').trim().toLowerCase()));
  const merged=cleanAliasList222([...cur,...(patch.add||[])]);
  if(merged.length)aliasMap.set(key,merged);
  else aliasMap.delete(key);
 }
 return aliasMap;
}

export function invalidateAuditCatalogCache222(){
 cachedAuditSongsIndex222=null;
 cachedBuiltinCreators222=null;
}

let cachedAuditSongsIndex222=null;
async function buildAuditSongsCatalog222(env){
 if(typeof ensureLiveCatalogData223==='function'&&env)await ensureLiveCatalogData223(env);
 const r2Rev=typeof getR2CatalogState223==='function'?String(getR2CatalogState223()?.manifestRev||''):'';
 const jpEpoch=typeof releaseEpoch==='function'?String(releaseEpoch('jp')):'';
 const latestJpVersion=(()=>{
  if(typeof HISTORY_SNAPSHOTS==='object'&&HISTORY_SNAPSHOTS){
   const nums=Object.keys(HISTORY_SNAPSHOTS).map(Number).filter(v=>Number.isInteger(v)&&v>=25000);
   if(nums.length)return Math.max(...nums);
  }
  return typeof defaultConstantVersion==='function'?defaultConstantVersion('jp'):25500;
 })();
 const cacheKey=`jp_all:${latestJpVersion}:${r2Rev}:${jpEpoch}`;
 if(cachedAuditSongsIndex222&&cachedAuditSongsIndex222.cacheKey===cacheKey)return cachedAuditSongsIndex222;
 const jpCatalog=typeof queryCatalogFor==='function'?await queryCatalogFor('jp_all',latestJpVersion,env):null;
 const sourceCatalog=jpCatalog||CATALOG;
 const byId=new Map();
 const verTitles=new Map();
 for(const v of (CATALOG?.versions||[]))verTitles.set(Number(v.version),String(v.title||v.version).replace(/^CHUNITHM\s+/i,''));
 for(const v of (sourceCatalog?.versions||[]))verTitles.set(Number(v.version),String(v.title||v.version).replace(/^CHUNITHM\s+/i,''));
 const JP_GENRE_NORM222={
  '原创':'ORIGINAL',
  '流行 & 动漫':'POPS & ANIME',
  '流行&动漫':'POPS & ANIME',
  '其他游戏':'VARIETY',
  '东方Project':'東方Project',
  '彩绿':'イロドリミドリ',
  '音击舞萌':'ゲキマイ'
 };
 const normGenre=g=>{const raw=String(g||'').trim();return JP_GENRE_NORM222[raw]||raw;};
 const addSong=(s,extra={})=>{
  const id=Number(s?.id);
  if(!Number.isFinite(id))return;
  const existing=byId.get(id);
  const diffs=Array.isArray(s?.difficulties)?s.difficulties:(Array.isArray(s?.charts)?s.charts:[]);
  const designers=new Set(existing?.designers||[]);
  const levels=new Set(existing?.levels||[]);
  for(const d of diffs){
   const nd=String(d?.note_designer||d?.designer||'').trim();
   if(nd&&nd!=='-')designers.add(nd);
   const lv=String(d?.level||'').trim();
   if(lv)levels.add(lv);
  }
  if(extra.isWE||id>=8000){
   const weLv=String(s?.level||s?.we_kanji||'WE').trim();
   if(weLv)levels.add(weLv);
   levels.add('WE');
  }
  const ver=Number(s?.version)||existing?.version||0;
  const genre=normGenre(s?.genre||existing?.genre||(extra.isWE?"WORLD'S END":'ORIGINAL'));
  byId.set(id,{
   id,
   title:String(s?.title||s?.name||existing?.title||('曲目 #'+id)),
   artist:String(s?.artist||existing?.artist||''),
   genre,
   version:ver,
   versionLabel:ver===10000?'ORIGIN':(verTitles.get(ver)||(ver?String(ver):(extra.isWE?"WORLD'S END":'未知'))),
   designers:[...designers],
   levels:[...levels],
   isWE:Boolean(existing?.isWE||extra.isWE||id>=8000),
   isDeleted:Boolean(existing?existing.isDeleted:extra.isDeleted)
  });
 };
 for(const s of (sourceCatalog?.songs||[]))addSong(s,{isWE:Number(s?.id)>=8000,isDeleted:Boolean(s?.deleted)});
 for(const s of (sourceCatalog?.worldsEndSongs||[]))addSong(s,{isWE:true,isDeleted:Boolean(s?.deleted)});
 for(const s of (typeof DELETED_SONGS_JP!=='undefined'&&Array.isArray(DELETED_SONGS_JP?.songs)?DELETED_SONGS_JP.songs:[])){
  addSong(s,{isWE:Number(s?.id)>=8000,isDeleted:true});
 }

 const builtinMap=new Map();
 for(const row of (BUILTIN_ALIASES?.aliases||[])){
  const id=Number(row?.id||row?.song_id);
  if(!Number.isFinite(id)||!Array.isArray(row?.aliases))continue;
  builtinMap.set(id,cleanAliasList222([...(builtinMap.get(id)||[]),...row.aliases]));
 }

 // Also build creator term lookup (artist/designer -> pen-names & nicknames) for ultra-fast song search!
 const creatorLookup=new Map();
 const indexCreator=(names,aliases)=>{
  const blob=normAuditText222([...names,...aliases].join(' '));
  for(const n of names){
   const k=normAuditText222(n);
   if(k)creatorLookup.set(k,(creatorLookup.get(k)||'')+' '+blob);
  }
 };
 if(typeof CREATOR_ARTISTS143!=='undefined'&&Array.isArray(CREATOR_ARTISTS143)){
  for(const row of CREATOR_ARTISTS143)indexCreator([...(row[0]||[]),...(row[1]||[])],row[2]||[]);
 }
 if(typeof CREATOR_DESIGNERS143!=='undefined'&&Array.isArray(CREATOR_DESIGNERS143)){
  for(const row of CREATOR_DESIGNERS143)indexCreator([...(row[0]||[]),...(row[1]||[])],row[2]||[]);
 }

 const list=[...byId.values()].sort((a,b)=>a.id-b.id).map(song=>{
  const py=Array.isArray(PINYIN?.[song.id])?PINYIN[song.id]:[];
  const builtinAliases=builtinMap.get(song.id)||[];
  const extraCreatorTerms=[];
  const aNorm=normAuditText222(song.artist);
  for(const [ck,blob] of creatorLookup){if(ck.length>=2&&aNorm.includes(ck))extraCreatorTerms.push(blob);}
  for(const d of song.designers){
   const dNorm=normAuditText222(d);
   for(const [ck,blob] of creatorLookup){if(ck.length>=2&&dNorm.includes(ck))extraCreatorTerms.push(blob);}
  }
  const baseSearch=normAuditText222([song.id,song.title,song.artist,...song.designers,...py,...extraCreatorTerms].join(' '));
  return {...song,pinyin:py,builtinAliases,baseSearch};
 });

 const levelsSet=new Set(),genresSet=new Set(),versionsMap=new Map();
 for(const s of list){
  for(const lv of s.levels){if(lv==='WE'||/^\d+\+?$/.test(lv))levelsSet.add(lv);}
  if(s.genre)genresSet.add(s.genre);
  if(s.version)versionsMap.set(s.version,s.versionLabel);
 }
 const levels=[...levelsSet].sort((a,b)=>{
  if(a==='WE')return 1;if(b==='WE')return -1;
  return (parseFloat(b)||0)-(parseFloat(a)||0)||(Number(b.includes('+'))-Number(a.includes('+')));
 });
 const genres=[...genresSet].sort();
 const versions=[...versionsMap.entries()].sort((a,b)=>b[0]-a[0]).map(([v,label])=>({version:v,label}));

 cachedAuditSongsIndex222={cacheKey,catalogRegion:'jp',list,byId:new Map(list.map(s=>[s.id,s])),facets:{levels,genres,versions}};
 cachedBuiltinCreators222=null;
 return cachedAuditSongsIndex222;
}

export async function adminAliasSongsList222(env,url){
 const idx=await buildAuditSongsCatalog222(env);
 const ov=await loadAliasOverrides222(env);
 const songOvs=ov.songs||{};
 const qRaw=String(url.searchParams.get('q')||'').trim();
 const qTokens=qRaw?qRaw.split(/\s+/).map(normAuditText222).filter(Boolean):[];
 const level=String(url.searchParams.get('level')||'all').trim();
 const genre=String(url.searchParams.get('genre')||'all').trim();
 const version=String(url.searchParams.get('version')||'all').trim();
 const status=String(url.searchParams.get('status')||'all').trim();
 const rawSize=Number(url.searchParams.get('size')||30);
 const size=[20,30,50,100,200].includes(rawSize)?rawSize:30;
 const page=Math.max(1,Math.floor(Number(url.searchParams.get('page')||1))||1);

 let modifiedTotal=0,withAliasTotal=0;
 const matched=[];
 for(const s of idx.list){
  const patch=songOvs[String(s.id)]||null;
  const added=cleanAliasList222(patch?.add||[]);
  const removed=cleanAliasList222(patch?.remove||[]);
  const remSet=new Set(removed.map(x=>x.toLowerCase()));
  const effective=cleanAliasList222([...s.builtinAliases.filter(x=>!remSet.has(x.toLowerCase())),...added]);
  const modified=added.length>0||removed.length>0;
  if(modified)modifiedTotal++;
  if(effective.length>0)withAliasTotal++;

  if(level!=='all'&&!s.levels.includes(level))continue;
  if(genre!=='all'&&s.genre!==genre)continue;
  if(version!=='all'&&String(s.version)!==version)continue;
  if(status==='has_alias'&&!effective.length)continue;
  if(status==='no_alias'&&effective.length)continue;
  if(status==='modified'&&!modified)continue;

  if(qTokens.length){
   const aliasBlob=normAuditText222([...effective,...removed].join(' '));
   const hay=s.baseSearch+' '+aliasBlob;
   if(!qTokens.every(t=>hay.includes(t)))continue;
  }

  matched.push({
   id:s.id,title:s.title,artist:s.artist,designers:s.designers,genre:s.genre,
   version:s.version,versionLabel:s.versionLabel,levels:s.levels,
   isWE:s.isWE,isDeleted:s.isDeleted,
   builtinAliases:s.builtinAliases,addedAliases:added,removedAliases:removed,
   effectiveAliases:effective,pinyin:s.pinyin.slice(0,6),modified
  });
 }

 const total=matched.length;
 const pages=Math.max(1,Math.ceil(total/size));
 const curPage=Math.min(page,pages);
 const rows=matched.slice((curPage-1)*size,curPage*size);

 return {
  catalogRegion:idx.catalogRegion||'jp',
  total,totalSongs:idx.list.length,withAliasTotal,modifiedSongs:modifiedTotal,
  page:curPage,size,pages,facets:idx.facets,rows
 };
}

export async function adminScoreSongSearch222(env,query,records){
 const tokens=String(query).trim().split(/\s+/).map(normAuditText222).filter(Boolean);
 if(!tokens.length)return new Set();
 await ensureLiveCatalogData223(env);
 const jpLatestVer=typeof defaultConstantVersion==='function'?defaultConstantVersion('jp'):25500;
 const [overrides,cn,jp]=await Promise.all([
  loadAliasOverrides222(env),queryCatalogFor('cn_all',24527,env),queryCatalogFor('jp_all',jpLatestVer,env)
 ]);
 const songs=new Map();
 const chartCredits=new Map();
 for(const catalog of [cn,jp]){
  for(const song of [...catalog.songs,...(catalog.worldsEndSongs||[])]){
   if(!songs.has(song.id))songs.set(song.id,song);
   for(const diff of song.difficulties||[]){
    const k=`${song.id}:${diff.difficulty}`;
    if(diff.note_designer&&!chartCredits.has(k))chartCredits.set(k,diff.note_designer);
   }
  }
 }
 const aliases=new Map();
 for(const row of BUILTIN_ALIASES?.aliases||[]){
  const id=String(row.id||row.song_id);
  aliases.set(id,[...(aliases.get(id)||[]),...(row.aliases||[])]);
 }
 applySongAliasOverrides222(aliases,overrides.songs);
 const creators=(await buildBuiltinCreatorsCatalog222(env)).byId;
 const custom=overrides.creators?.items||{};
 const groups=[];
 for(const id of new Set([...creators.keys(),...Object.keys(custom)])){
  const group={...creators.get(id),...custom[id]};
  if(group.deleted)continue;
  const identities=(group.identities||[]).map(normAuditText222).filter(Boolean);
  const terms=[...identities,...[group.name,...(group.aliases||[])].map(normAuditText222)].filter(Boolean);
  const hits=tokens.filter(t=>terms.some(term=>term.includes(t)));
  if(hits.length&&identities.length)groups.push({role:group.role,identities,hits});
 }
 const creditMatches=(credit,ids)=>ids.some(id=>credit===id||(!(id.length<=3&&/^[a-z0-9]+$/.test(id))&&credit.includes(id)));
 const matched=new Set();
 for(const row of records){
  const id=Number(row.id),k=`${id}:${row.level_index}`,song=songs.get(id);
  const artist=normAuditText222(song?.artist||row.artist);
  const designer=normAuditText222(chartCredits.get(k)||row.note_designer);
  const fields=[id,song?.title,row.song_name,row.title,artist,designer,...(PINYIN?.[id]||[]),...(aliases.get(String(id))||[])].map(normAuditText222);
  const creditHits=new Set();
  for(const g of groups){
   if((g.role!=='designer'&&creditMatches(artist,g.identities))||(g.role!=='artist'&&creditMatches(designer,g.identities))){
    for(const t of g.hits)creditHits.add(t);
   }
  }
  if(tokens.every(t=>creditHits.has(t)||fields.some(field=>field.includes(t))))matched.add(k);
 }
 return matched;
}

export async function adminAliasSongMutate222(env,body){
 const songId=Number(body?.songId);
 const action=String(body?.action||'').trim();
 if(!Number.isInteger(songId)||songId<0)throw Object.assign(Error('曲目 ID 无效'),{status:400});
 const idx=await buildAuditSongsCatalog222(env);
 const song=idx.byId.get(songId);
 if(!song)throw Object.assign(Error('找不到该曲目'),{status:404});
 const ov=await loadAliasOverrides222(env,true);
 const songs={...(ov.songs||{})};
 const key=String(songId);
 const cur=songs[key]?{add:[...(songs[key].add||[])],remove:[...(songs[key].remove||[])]}:{add:[],remove:[]};
 const builtinLower=new Set(song.builtinAliases.map(x=>x.toLowerCase()));

 const addOne=raw=>{
  const val=String(raw||'').trim().replace(/\s+/g,' ').slice(0,80);
  if(!val)return;
  const low=val.toLowerCase();
  cur.remove=cur.remove.filter(x=>x.toLowerCase()!==low);
  if(!builtinLower.has(low)&&!cur.add.some(x=>x.toLowerCase()===low))cur.add.push(val);
 };
 const removeOne=raw=>{
  const val=String(raw||'').trim();
  if(!val)return;
  const low=val.toLowerCase();
  cur.add=cur.add.filter(x=>x.toLowerCase()!==low);
  if(builtinLower.has(low)&&!cur.remove.some(x=>x.toLowerCase()===low))cur.remove.push(val);
 };

 if(action==='add'){
  const items=String(body?.alias||'').split(/[,，\n]+/).map(x=>x.trim()).filter(Boolean);
  if(!items.length)throw Object.assign(Error('请输入要添加的别名'),{status:400});
  for(const item of items)addOne(item);
 }else if(action==='edit'){
  const oldVal=String(body?.oldAlias||'').trim(),newVal=String(body?.newAlias||'').trim();
  if(!oldVal||!newVal)throw Object.assign(Error('请填写原别名与新别名'),{status:400});
  removeOne(oldVal);
  addOne(newVal);
 }else if(action==='delete'){
  const val=String(body?.alias||'').trim();
  if(!val)throw Object.assign(Error('请指定要删除的别名'),{status:400});
  removeOne(val);
 }else if(action==='reset'){
  delete songs[key];
  await saveSongAliasOverrides222(env,songs);
  return {ok:true,songId,action,effectiveAliases:song.builtinAliases};
 }else{
  throw Object.assign(Error('无效的操作类型'),{status:400});
 }

 if(!cur.add.length&&!cur.remove.length)delete songs[key];
 else songs[key]={add:cleanAliasList222(cur.add),remove:cleanAliasList222(cur.remove)};
 await saveSongAliasOverrides222(env,songs);
 const remSet=new Set(cur.remove.map(x=>x.toLowerCase()));
 const effective=cleanAliasList222([...song.builtinAliases.filter(x=>!remSet.has(x.toLowerCase())),...cur.add]);
 return {ok:true,songId,action,effectiveAliases:effective,addedAliases:cur.add,removedAliases:cur.remove};
}

let cachedBuiltinCreators222=null;
async function buildBuiltinCreatorsCatalog222(env){
 const idx=await buildAuditSongsCatalog222(env);
 if(cachedBuiltinCreators222&&cachedBuiltinCreators222.cacheKey===idx.cacheKey)return cachedBuiltinCreators222;
 const items=[];
 const countSongs=(role,identities)=>{
  const norms=identities.map(normAuditText222).filter(Boolean);
  if(!norms.length)return 0;
  let n=0;
  for(const s of idx.list){
   if(role==='designer'){
    if(s.designers.some(d=>{const dn=normAuditText222(d);return norms.some(k=>k.length>=2?dn.includes(k):dn===k);}))n++;
   }else{
    const an=normAuditText222(s.artist);
    if(norms.some(k=>k.length>=2?an.includes(k):an===k))n++;
   }
  }
  return n;
 };

 if(typeof CREATOR_ARTISTS143!=='undefined'&&Array.isArray(CREATOR_ARTISTS143)){
  CREATOR_ARTISTS143.forEach((row,i)=>{
   const identities=cleanAliasList222([...(row[0]||[]),...(row[1]||[])]);
   const aliases=cleanAliasList222(row[2]||[]);
   const name=aliases[0]||identities[0]||('Artist #'+i);
   const hasPenNames=identities.length>1;
   items.push({
    id:'artist:'+i,
    role:'artist',
    hasPenNames,
    name,
    identities,
    aliases,
    songCount:countSongs('artist',identities),
    builtin:true
   });
  });
 }
 if(typeof CREATOR_COLLABS143!=='undefined'&&Array.isArray(CREATOR_COLLABS143)){
  CREATOR_COLLABS143.forEach((row,i)=>{
   const identities=cleanAliasList222(row[0]||[]);
   const aliases=cleanAliasList222(row[2]||[]);
   const name=identities[0]||('Collab #'+i);
   items.push({
    id:'penname:collab:'+i,
    role:'penname',
    hasPenNames:true,
    name,
    identities,
    aliases,
    songCount:countSongs('artist',identities),
    builtin:true
   });
  });
 }
 if(typeof CREATOR_DESIGNERS143!=='undefined'&&Array.isArray(CREATOR_DESIGNERS143)){
  CREATOR_DESIGNERS143.forEach((row,i)=>{
   const identities=cleanAliasList222([...(row[0]||[]),...(row[1]||[])]);
   const aliases=cleanAliasList222(row[2]||[]);
   const name=aliases[0]||identities[0]||('Designer #'+i);
   items.push({
    id:'designer:'+i,
    role:'designer',
    hasPenNames:identities.length>1,
    name,
    identities,
    aliases,
    songCount:countSongs('designer',identities),
    builtin:true
   });
  });
 }

 cachedBuiltinCreators222={cacheKey:idx.cacheKey,items,byId:new Map(items.map(x=>[x.id,x])),idxList:idx.list};
 return cachedBuiltinCreators222;
}

export async function adminAliasCreatorsList222(env,url){
 const base=await buildBuiltinCreatorsCatalog222(env);
 const ov=await loadAliasOverrides222(env);
 const customMap=ov.creators?.items||{};
 const qRaw=String(url.searchParams.get('q')||'').trim();
 const qTokens=qRaw?qRaw.split(/\s+/).map(normAuditText222).filter(Boolean):[];
 const roleFilter=String(url.searchParams.get('role')||'all').trim();
 const rawSize=Number(url.searchParams.get('size')||30);
 const size=[20,30,50,100].includes(rawSize)?rawSize:30;
 const page=Math.max(1,Math.floor(Number(url.searchParams.get('page')||1))||1);

 const merged=[];
 const seenIds=new Set();
 for(const item of base.items){
  seenIds.add(item.id);
  const patch=customMap[item.id];
  if(patch?.deleted)continue;
  const identities=patch?.identities?cleanAliasList222(patch.identities):item.identities;
  const aliases=patch?.aliases?cleanAliasList222(patch.aliases):item.aliases;
  const name=patch?.name||item.name;
  const role=patch?.role||item.role;
  merged.push({
   ...item,
   role,name,identities,aliases,
   hasPenNames:identities.length>1||role==='penname',
   modified:Boolean(patch),
   custom:false
  });
 }
 for(const [id,custom] of Object.entries(customMap)){
  if(seenIds.has(id)||custom?.deleted)continue;
  const identities=cleanAliasList222(custom.identities||[]);
  const aliases=cleanAliasList222(custom.aliases||[]);
  const role=custom.role||'penname';
  let songCount=0;
  const norms=identities.map(normAuditText222).filter(Boolean);
  if(norms.length&&base.idxList){
   for(const s of base.idxList){
    if(role==='designer'||role==='penname'){
     if(s.designers.some(d=>{const dn=normAuditText222(d);return norms.some(k=>k.length>=2?dn.includes(k):dn===k);})){songCount++;continue;}
    }
    if(role==='artist'||role==='penname'){
     const an=normAuditText222(s.artist);
     if(norms.some(k=>k.length>=2?an.includes(k):an===k))songCount++;
    }
   }
  }
  merged.push({
   id,
   role,
   name:String(custom.name||identities[0]||aliases[0]||id),
   identities,aliases,
   hasPenNames:identities.length>1||role==='penname',
   songCount,
   builtin:false,
   modified:true,
   custom:true
  });
 }

 const counts={
  total:merged.length,
  artist:merged.filter(x=>x.role==='artist').length,
  designer:merged.filter(x=>x.role==='designer').length,
  penname:merged.filter(x=>x.hasPenNames).length,
  modified:merged.filter(x=>x.modified).length
 };

 const filtered=merged.filter(item=>{
  if(roleFilter==='artist'&&item.role!=='artist')return false;
  if(roleFilter==='designer'&&item.role!=='designer')return false;
  if(roleFilter==='penname'&&!item.hasPenNames)return false;
  if(roleFilter==='modified'&&!item.modified)return false;
  if(qTokens.length){
   const hay=normAuditText222([item.name,item.id,...item.identities,...item.aliases].join(' '));
   if(!qTokens.every(t=>hay.includes(t)))return false;
  }
  return true;
 });

 filtered.sort((a,b)=>(Number(b.modified)-Number(a.modified))||(b.songCount-a.songCount)||a.name.localeCompare(b.name));
 const total=filtered.length;
 const pages=Math.max(1,Math.ceil(total/size));
 const curPage=Math.min(page,pages);
 return {
  total,counts,page:curPage,size,pages,
  rows:filtered.slice((curPage-1)*size,curPage*size)
 };
}

export async function adminAliasCreatorMutate222(env,body){
 const action=String(body?.action||'').trim();
 const ov=await loadAliasOverrides222(env,true);
 const items={...(ov.creators?.items||{})};
 const base=await buildBuiltinCreatorsCatalog222(env);

 if(action==='create'){
  const role=['artist','designer','penname'].includes(body?.role)?body.role:'penname';
  const name=String(body?.name||'').trim().slice(0,80);
  const identities=cleanAliasList222(String(body?.identities||name).split(/[,，\n]+/));
  const aliases=cleanAliasList222(String(body?.aliases||'').split(/[,，\n]+/));
  if(!name)throw Object.assign(Error('请输入主名'),{status:400});
  const id='custom:'+role+':'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  items[id]={role,name,identities:identities.length?identities:[name],aliases,custom:true};
  await saveCreatorAliasOverrides222(env,{items});
  return {ok:true,id,item:items[id]};
 }

 const id=String(body?.id||'').trim();
 if(!id)throw Object.assign(Error('缺少条目 ID'),{status:400});
 const builtin=base.byId.get(id);
 const curRaw=items[id]||(builtin?{role:builtin.role,name:builtin.name,identities:[...builtin.identities],aliases:[...builtin.aliases]}:null);
 if(!curRaw)throw Object.assign(Error('找不到该曲师/谱师/马甲条目'),{status:404});
 const cur={...curRaw,identities:[...(curRaw.identities||[])],aliases:[...(curRaw.aliases||[])]};

 const field=action.includes('identity')?'identities':'aliases';
 if(action==='add_alias'||action==='add_identity'){
  const vals=String(body?.value||'').split(/[,，\n]+/).map(x=>x.trim()).filter(Boolean);
  if(!vals.length)throw Object.assign(Error('请输入要添加的名称'),{status:400});
  cur[field]=cleanAliasList222([...cur[field],...vals]);
 }else if(action==='edit_alias'||action==='edit_identity'){
  const oldVal=String(body?.oldValue||'').trim(),newVal=String(body?.newValue||'').trim();
  if(!oldVal||!newVal)throw Object.assign(Error('请填写原名称与新名称'),{status:400});
  cur[field]=cleanAliasList222(cur[field].map(x=>x.toLowerCase()===oldVal.toLowerCase()?newVal:x));
 }else if(action==='delete_alias'||action==='delete_identity'){
  const val=String(body?.value||'').trim();
  if(!val)throw Object.assign(Error('请指定要删除的名称'),{status:400});
  cur[field]=cur[field].filter(x=>x.toLowerCase()!==val.toLowerCase());
 }else if(action==='rename'){
  const nextName=String(body?.name||'').trim().slice(0,80);
  if(!nextName)throw Object.assign(Error('请输入新的主名'),{status:400});
  cur.name=nextName;
 }else if(action==='delete_group'){
  if(builtin)items[id]={deleted:true};
  else delete items[id];
  await saveCreatorAliasOverrides222(env,{items});
  return {ok:true,id,deleted:true};
 }else if(action==='reset'){
  delete items[id];
  await saveCreatorAliasOverrides222(env,{items});
  return {ok:true,id,reset:true};
 }else{
  throw Object.assign(Error('无效的操作类型'),{status:400});
 }

 items[id]=cur;
 await saveCreatorAliasOverrides222(env,{items});
 return {ok:true,id,item:cur};
}
