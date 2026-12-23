// DeepChuni v223 · R2-First Music Catalog, Intel, Aliases, Trophies & Chart Index Hot-Loader.
// Allows updating songs, constants, region splits, song intel, aliases, trophies, jackets & chart indexes
// solely by uploading to Cloudflare R2 (`catalog-data/*`), with zero Worker redeploys and zero D1 edits.

const R2_CATALOG_PREFIX223='catalog-data/';
const R2_CATALOG_MANIFEST_KEY223='catalog-data/manifest.json';
const R2_CATALOG_TTL_MS223=300_000; // Check tiny manifest at most once every 5 minutes per isolate
const R2_CATALOG_LOAD_LIMIT_MS=20_000; // A load that never settles (its request was cancelled) must not block the isolate

const R2_CATALOG_STATE223={
 checkedAt:0,
 manifestRev:'',
 manifestUpdatedAt:null,
 loadedHashes:{},
 jackets:{},
 runtimeAssets:new Map(),
 appliedFiles:[],
 lastError:'',
 inflight:null,
 inflightAt:0,
 pending:[]
};
function getR2CatalogState223(){
 return R2_CATALOG_STATE223;
}

async function readR2JsonAuto223(bucket,key){
 const obj=await bucket.get(key);
 if(!obj)return null;
 const rawBuf=typeof obj.arrayBuffer==='function'?await obj.arrayBuffer():await new Response(obj.body).arrayBuffer();
 const u8=new Uint8Array(rawBuf);
 if(!u8.byteLength)return null;
 // Auto-detect gzip (0x1f 0x8b) so BOTH .json.gz and plain .json uploads to R2 work transparently!
 if(u8.byteLength>=2&&u8[0]===0x1f&&u8[1]===0x8b){
  const stream=new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'));
  return await new Response(stream).json();
 }
 return JSON.parse(new TextDecoder().decode(u8));
}

function invalidateDerivedCatalogCaches223(){
 try{if(typeof regionalCatalogs!=='undefined'&&regionalCatalogs?.clear)regionalCatalogs.clear();}catch{}
 try{if(typeof caches!=='undefined'&&caches?.clear)caches.clear();}catch{}
 try{if(typeof serializedEtagCache139!=='undefined'&&serializedEtagCache139?.clear)serializedEtagCache139.clear();}catch{}
 try{if(typeof constantHistoryByEpoch182!=='undefined'&&constantHistoryByEpoch182?.clear)constantHistoryByEpoch182.clear();}catch{}
 try{if(typeof constantHistoryPromises182!=='undefined'&&constantHistoryPromises182?.clear)constantHistoryPromises182.clear();}catch{}
 try{if(typeof songAliasesCache132!=='undefined')songAliasesCache132=null;}catch{}
 try{if(typeof invalidateAuditCatalogCache222==='function')invalidateAuditCatalogCache222();}catch{}
 try{if(typeof segaFirstJackets!=='undefined'&&typeof JACKET_INDEX==='object'&&Array.isArray(JACKET_INDEX?.segaFirst)){segaFirstJackets.clear();for(const id of JACKET_INDEX.segaFirst)segaFirstJackets.add(id);}}catch{}
}

function setR2RuntimeJson223(state,assetName,obj,rev){
 const text=typeof obj==='string'?obj:JSON.stringify(obj);
 state.runtimeAssets.set(assetName,{
  bytes:new TextEncoder().encode(text),
  type:'application/json; charset=utf-8',
  rev:String(rev||state.manifestRev||'r2')
 });
}

function applyR2Dataset223(state,id,data,rev){
 if(!data||typeof data!=='object')return false;
 switch(id){
  case 'catalog-24000':
   if(!Array.isArray(data.songs)||!data.songs.length)return false;
   CATALOG=data;return true;
  case 'deleted-songs-jp': {
   if(!Array.isArray(data.songs))return false;
   const curVer=Number(DELETED_SONGS_JP?.version||0),nextVer=Number(data.version||0);
   if(curVer>nextVer&&Array.isArray(DELETED_SONGS_JP?.songs)){
    const merged=new Map(data.songs.map(s=>[Number(s.id),s]));
    for(const s of DELETED_SONGS_JP.songs)if(!merged.has(Number(s.id)))merged.set(Number(s.id),s);
    DELETED_SONGS_JP={...DELETED_SONGS_JP,songs:[...merged.values()].sort((a,b)=>a.id-b.id),count:merged.size};
   }else DELETED_SONGS_JP=data;
   return true;
  }
  case 'region-availability164': {
   if(!Array.isArray(data.intlActiveIds))return false;
   const intl=REGION_AVAILABILITY164;
   if((data.intlVersion?.verifiedAt||'')<(intl.intlVersion?.verifiedAt||'')){
    // Retain the newer official INTL lists while still accepting a CN refresh.
    REGION_AVAILABILITY164={...data,
     intlVersion:intl.intlVersion,intlActiveIds:intl.intlActiveIds,intlDeletedIds:intl.intlDeletedIds,
     intlUltimaIds:intl.intlUltimaIds,intlWorldsEndIds:intl.intlWorldsEndIds};
   }else REGION_AVAILABILITY164=data;
   return true;
  }
  case 'history-snapshots': {
   if(!Object.keys(data).length)return false;
   const merged={...(typeof HISTORY_SNAPSHOTS==='object'&&HISTORY_SNAPSHOTS?HISTORY_SNAPSHOTS:{})};
   for(const [k,v] of Object.entries(data)){
    const cur=merged[k];
    if(!cur||String(v?.retrievedAt||'')>=String(cur?.retrievedAt||''))merged[k]=v;
   }
   HISTORY_SNAPSHOTS=merged;return true;
  }
  case 'aliases': {
   if(!Array.isArray(data.aliases)&&typeof data!=='object')return false;
   if(Array.isArray(data.aliases)&&Array.isArray(BUILTIN_ALIASES?.aliases)){
    const merged=new Map();
    for(const row of BUILTIN_ALIASES.aliases){
     const id=Number(row?.id||row?.song_id);if(!Number.isFinite(id))continue;
     const list=Array.isArray(row.aliases)?row.aliases:Array.isArray(row.alias)?row.alias:[];
     if(list.length)merged.set(id,[...new Set([...(merged.get(id)||[]),...list])]);
    }
    for(const row of data.aliases){
     const id=Number(row?.id||row?.song_id);if(!Number.isFinite(id))continue;
     const list=Array.isArray(row.aliases)?row.aliases:Array.isArray(row.alias)?row.alias:[];
     if(list.length)merged.set(id,[...new Set([...(merged.get(id)||[]),...list])]);
    }
    BUILTIN_ALIASES={...data,aliases:[...merged.entries()].map(([id,aliases])=>({id,aliases}))};
   }else BUILTIN_ALIASES=data;
   return true;
  }
  case 'pinyin':
   PINYIN=data;return true;
  case 'jacket-index':
   if(typeof data.files!=='object')return false;
   JACKET_INDEX=data;return true;
  case 'courses':
   COURSES_DATA=data;return true;
  case 'maps':
   MAPS_DATA=data;return true;
  case 'profile-trophies':
   PROFILE_TROPHIES=data;return true;
  case 'trophy-catalog109':
   OWNED_TROPHY_CATALOG109=data;return true;
  case 'song-intel158':
   if(data.index)setR2RuntimeJson223(state,'song-intel-index158',data.index,rev);
   if(data.chunks&&typeof data.chunks==='object'){
    for(const [ck,cv] of Object.entries(data.chunks))setR2RuntimeJson223(state,'song-intel-chunk158-'+ck,cv,rev);
   }
   return true;
  case 'sdvxin-charts151':
   setR2RuntimeJson223(state,'sdvxin-charts151',data,rev);return true;
  case 'chartle-slices151':
   setR2RuntimeJson223(state,'chartle-slices151',data,rev);return true;
  case 'chartle-crops151':
   setR2RuntimeJson223(state,'chartle-crops151',data,rev);return true;
  case 'trophy-guide158':
   setR2RuntimeJson223(state,'trophy-guide158',data,rev);return true;
  case 'penguin-wardrobe244':
   setR2RuntimeJson223(state,'penguin-wardrobe244',data,rev);return true;
  default:
   return false;
 }
}

export async function ensureLiveCatalogData223(env,opts={}){
 const bucket=env?.SOCIAL_IMAGES;
 if(!bucket||typeof bucket.get!=='function')return {ok:false,skipped:true};
 const state=getR2CatalogState223();
 const now=Date.now();
 const force=Boolean(opts?.force);
 // checkedAt is set once the manifest is read, before the data sets arrive, so a running load comes first.
 if(state.inflight&&now-state.inflightAt<R2_CATALOG_LOAD_LIMIT_MS)return state.inflight;
 if(!force&&state.checkedAt&&now-state.checkedAt<R2_CATALOG_TTL_MS223){
  return {ok:true,cached:true,rev:state.manifestRev,applied:state.appliedFiles.length};
 }
 state.inflightAt=now;
 const load=state.inflight=(async()=>{
  try{
   const manifest=await readR2JsonAuto223(bucket,R2_CATALOG_MANIFEST_KEY223);
   state.checkedAt=Date.now();
   if(!manifest||typeof manifest!=='object'||typeof manifest.files!=='object'){
    return {ok:true,present:false,rev:state.manifestRev};
   }
   const nextRev=String(manifest.revision||manifest.updatedAt||'').slice(0,32);
   state.manifestUpdatedAt=manifest.updatedAt||null;
   if(manifest.jackets&&typeof manifest.jackets==='object')state.jackets=manifest.jackets;
   if(!force&&nextRev&&nextRev===state.manifestRev&&!state.pending.length){
    return {ok:true,unchanged:true,rev:state.manifestRev};
   }
   const bundledHashes=(typeof BUILD_INFO==='object'&&BUILD_INFO?.catalogDataHashes)?BUILD_INFO.catalogDataHashes:{};
   const changedEntries=[];
   for(const [id,meta] of Object.entries(manifest.files)){
    if(!meta||!meta.key)continue;
    const targetSha=String(meta.sha256||'');
    const curSha=state.loadedHashes[id]||bundledHashes[id]||'';
    if(force||!targetSha||targetSha!==curSha){
     changedEntries.push([id,meta]);
    }
   }
   let appliedCount=0;
   // Data sets that could not be read stay pending, so the next check loads them even though the revision is unchanged.
   let pending=[];
   const appliedNow=[];
   if(changedEntries.length){
    const results=await Promise.allSettled(changedEntries.map(async([id,meta])=>{
     const key=String(meta.key).startsWith(R2_CATALOG_PREFIX223)?String(meta.key):(R2_CATALOG_PREFIX223+String(meta.key));
     const data=await readR2JsonAuto223(bucket,key);
     if(!data)throw Error('R2 object missing: '+key);
     const ok=applyR2Dataset223(state,id,data,meta.sha256||nextRev);
     if(ok){
      state.loadedHashes[id]=String(meta.sha256||nextRev||'r2');
      return id;
     }
     return null;
    }));
    for(const r of results){
     if(r.status==='fulfilled'&&r.value){appliedCount++;appliedNow.push(r.value);}
    }
    pending=changedEntries.map(([id])=>id).filter((id,i)=>results[i].status==='rejected');
   }
   state.pending=pending;
   if(appliedCount>0){
    state.manifestRev=nextRev||('r2-'+Date.now());
    state.appliedFiles=[...new Set([...state.appliedFiles,...appliedNow])];
    invalidateDerivedCatalogCaches223();
   }else if(nextRev&&!state.manifestRev){
    state.manifestRev=nextRev;
   }
   state.lastError=pending.length?('r2 data sets not read: '+pending.join(', ')).slice(0,120):'';
   return {ok:true,rev:state.manifestRev,...(pending.length?{pending}:{}),checked:Object.keys(manifest.files).length,applied:appliedCount,appliedNow};
  }catch(err){
   state.checkedAt=Date.now();
   state.lastError=String(err?.message||'r2 catalog read failed').slice(0,120);
   return {ok:false,error:state.lastError};
  }finally{
   if(state.inflight===load)state.inflight=null;
  }
 })();
 // Other requests wait for this load too: keep it running if the request that started it is dropped.
 opts?.ctx?.waitUntil?.(load);
 return load;
}

export function r2CatalogRev223(){
 return getR2CatalogState223().manifestRev||'';
}

// The revision for keys of shared caches. A partly loaded set gets its own key, so what is built from it never
// stands in for the complete revision.
export function r2CatalogCacheRev223(){
 const state=getR2CatalogState223();
 return (state.manifestRev||'')+(state.pending.length?'~'+state.pending.slice().sort().join('+'):'');
}

export function getR2RuntimeAsset223(assetName){
 return getR2CatalogState223().runtimeAssets.get(assetName)||null;
}

export function getR2JacketOverride223(id){
 const j=getR2CatalogState223().jackets;
 if(!j||typeof j!=='object')return null;
 const key=j[String(id)];
 return typeof key==='string'&&key?key:null;
}

export async function getR2CatalogStatus223(env){
 const state=getR2CatalogState223();
 let manifest=null;
 if(env?.SOCIAL_IMAGES&&typeof env.SOCIAL_IMAGES.get==='function'){
  manifest=await readR2JsonAuto223(env.SOCIAL_IMAGES,R2_CATALOG_MANIFEST_KEY223).catch(()=>null);
 }
 const revision=manifest?.revision||state.manifestRev||'';
 const fileCount=manifest?.files?Object.keys(manifest.files).length:0;
 const manifestPresent=Boolean(manifest&&fileCount>0);
 return {
  source:manifestPresent?'r2':'builtin',
  revision:revision||'builtin',
  datasetCount:fileCount||16,
  loadedDatasets:Array.isArray(state.appliedFiles)?state.appliedFiles:[],
  lastCheckedAt:state.checkedAt||null,
  prefix:R2_CATALOG_PREFIX223,
  manifestKey:R2_CATALOG_MANIFEST_KEY223,
  manifestPresent,
  manifestRevision:revision,
  manifestUpdatedAt:manifest?.updatedAt||state.manifestUpdatedAt||null,
  fileCount,
  files:manifest?.files||{},
  isolateLoadedCount:Object.keys(state.loadedHashes).length,
  isolateAppliedFiles:state.appliedFiles,
  checkedAt:state.checkedAt||null,
  lastError:state.lastError||''
 };
}

export async function adminReloadR2Catalog223(env){
 const res=await ensureLiveCatalogData223(env,{force:true});
 const status=await getR2CatalogStatus223(env);
 return {
  ok:Boolean(res?.ok),
  revision:status.revision,
  source:status.source,
  changed:Array.isArray(res?.appliedFiles)?res.appliedFiles:status.loadedDatasets,
  reload:res,
  status
 };
}
