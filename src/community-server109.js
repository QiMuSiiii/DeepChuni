const COMMUNITY_COLUMNS109=['id','difficulty','played','score_total','low','high','best_count','max_score','sssp','sss','ssp','ss','sp','s','fc_only','aj_only','ajc','b30_count'];
const COMMUNITY_SCOPE109='本站符合条件的玩家样本（单谱 950,000 分及以上计入；所有玩家统一按国服 X-VERSE-X 曲库定数计算 B30 分段）';
const COMMUNITY_BUCKETS_PREFIX227='statistics/community/buckets-v227-';
const COMMUNITY_BUCKETS_SCALE='cn_b30_keys_1';
const COMMUNITY_BUCKETS_L1_TTL227=5*60*1000;
const COMMUNITY_BUCKETS_STALE227=15*60*1000;
const COMMUNITY_STRIDE227=COMMUNITY_COLUMNS109.length;
// NULL during a legacy backfill is unknown, not a zero adoption rate. Keep the
// original best_count column at index 6 for B50 consumers (radar and API clients).
const COMMUNITY_B30_TOTAL=`CASE WHEN COUNT(s.best30_keys)=COUNT(*) THEN
 SUM(instr(s.best30_keys,','||(c.song_id*8+c.difficulty)||',')>0) END b30_count`;
const COMMUNITY_RATING_EXPR='COALESCE(s.rating_b30, s.rating)';
const COMMUNITY_BUCKET_EXPR227=`((CAST(ROUND(${COMMUNITY_RATING_EXPR} * 10000) AS INT) / 1000) * 2 + CASE WHEN (CAST(ROUND(${COMMUNITY_RATING_EXPR} * 10000) AS INT) % 1000) = 0 THEN 0 ELSE 1 END)`;
const communityL1Cache166=new WeakMap();
const communityBucketsL1_227=new WeakMap();
const communityBucketsInflight227=new WeakMap();

const COMMUNITY_AGGREGATE112=`SELECT c.song_id id,c.difficulty,COUNT(*) played,SUM(c.score) score_total,
 MIN(c.score) low,MAX(c.score) high,SUM(c.in_best) best_count,SUM(c.score=1010000) max_score,
 SUM(c.rank='sssp') sssp,SUM(c.rank='sss') sss,SUM(c.rank='ssp') ssp,SUM(c.rank='ss') ss,
 SUM(c.rank='sp') sp,SUM(c.rank='s') s,SUM(c.lamp='fullcombo') fc_only,SUM(c.lamp='alljustice') aj_only,
 SUM(c.lamp='alljusticecritical') ajc,${COMMUNITY_B30_TOTAL}
 FROM json_each(?) member
 CROSS JOIN samples s ON s.sample_key=json_extract(member.value,'$[0]') AND s.submitted_at=json_extract(member.value,'$[1]')
 CROSS JOIN sample_charts c ON c.sample_key=s.sample_key
 WHERE c.score>=950000 GROUP BY c.song_id,c.difficulty HAVING COUNT(*)>=3`;

function communityL1Bucket166(db){
 let bucket=communityL1Cache166.get(db);
 if(!bucket){bucket=new Map();communityL1Cache166.set(db,bucket);}
 return bucket;
}
function setCommunityL1166(db,reqKey,entry){
 const bucket=communityL1Bucket166(db);
 if(bucket.size>=32){const oldest=bucket.keys().next().value;if(oldest!==undefined)bucket.delete(oldest);}
 bucket.set(reqKey,entry);
}

function communityBucketsMap227(r2){
 let m=communityBucketsL1_227.get(r2);
 if(!m){m=new Map();communityBucketsL1_227.set(r2,m);}
 return m;
}
function communityBucketsInflightMap227(r2){
 let m=communityBucketsInflight227.get(r2);
 if(!m){m=new Map();communityBucketsInflight227.set(r2,m);}
 return m;
}
function resolveCommunityBucketRange227(min,max,band){
 if(min===null&&band===null)return {all:true,minB:-1e9,maxB:1e9};
 if(min===null&&band!==null){
  // samples.rating_band is floor(rating*2)/2, i.e. 0.5 wide; buckets are 0.05 wide.
  if(!Number.isInteger(band*2))return null;
  const lo=Math.round(band*20);
  return {all:false,minB:lo,maxB:lo+9};
 }
 if(min!==null&&max!==null){
  const lo10=min*10,hi10=max*10;
  if(Math.abs(Math.round(lo10)-lo10)<1e-6&&Math.abs(Math.round(hi10)-hi10)<1e-6){
   return {all:false,minB:Math.round(lo10)*2,maxB:Math.round(hi10)*2};
  }
 }
 return null;
}

async function readCommunityBucketsGzip227(r2,key){
 const obj=await r2.get(key);
 if(!obj)return null;
 if(typeof DecompressionStream==='function'&&obj.body){
  try{return await new Response(obj.body.pipeThrough(new DecompressionStream('gzip'))).json();}catch{}
 }
 try{return await obj.json();}catch{}
 return null;
}
async function writeCommunityBucketsGzip227(r2,key,payload){
 const text=JSON.stringify(payload);
 if(typeof CompressionStream==='function'){
  const bytes=await new Response(new Response(text).body.pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
  await r2.put(key,bytes,{httpMetadata:{contentType:'application/gzip'}});
  return bytes.byteLength;
 }
 await r2.put(key,text,{httpMetadata:{contentType:'application/json; charset=utf-8'}});
 return text.length;
}

async function loadCommunityBuckets227(r2,version){
 if(!r2||typeof r2.get!=='function')return {snap:null,fromL1:false};
 const cache=communityBucketsMap227(r2);
 const key=String(version);
 const now=Date.now();
 const hit=cache.get(key);
 if(hit&&hit.expires>now)return {snap:hit.snap,fromL1:true};
 let snap=await readCommunityBucketsGzip227(r2,`${COMMUNITY_BUCKETS_PREFIX227}${version}.json.gz`).catch(()=>null);
 if(!snap)snap=await readCommunityBucketsGzip227(r2,`${COMMUNITY_BUCKETS_PREFIX227}latest.json.gz`).catch(()=>null);
 if(snap&&snap.v===227&&snap.scale===COMMUNITY_BUCKETS_SCALE&&snap.buckets&&snap.meta){
  cache.set(key,{snap,expires:now+COMMUNITY_BUCKETS_L1_TTL227});
  cache.set(String(snap.version),{snap,expires:now+COMMUNITY_BUCKETS_L1_TTL227});
  return {snap,fromL1:false};
 }
 return {snap:null,fromL1:false};
}

function mergeCommunityBuckets227(snap,range){
 let sampleCount=0,updatedAt=null;
 const meta=snap.meta||{},buckets=snap.buckets||{};
 const matchedKeys=[];
 for(const k of Object.keys(meta)){
  const b=Number(k);
  if(!range.all&&(b<range.minB||b>range.maxB))continue;
  const info=meta[k];
  const cnt=Number(info?.[0])||0;
  const upd=info?.[1]==null?null:Number(info[1]);
  sampleCount+=cnt;
  if(upd!==null&&(updatedAt===null||upd>updatedAt))updatedAt=upd;
  if(buckets[k]?.length)matchedKeys.push(k);
 }
 if(sampleCount<3)return {sampleCount,updatedAt,tuples:[]};
 const accMap=new Map();
 for(let bi=0;bi<matchedKeys.length;bi++){
  const flat=buckets[matchedKeys[bi]];
  for(let i=0;i<flat.length;i+=COMMUNITY_STRIDE227){
   const sid=flat[i],diff=flat[i+1],ck=sid*8+diff;
   const acc=accMap.get(ck);
   if(!acc){
    accMap.set(ck,flat.slice(i,i+COMMUNITY_STRIDE227));
   }else{
    acc[2]+=flat[i+2];
    acc[3]+=flat[i+3];
    if(flat[i+4]<acc[4])acc[4]=flat[i+4];
    if(flat[i+5]>acc[5])acc[5]=flat[i+5];
    acc[6]+=flat[i+6];
    acc[7]+=flat[i+7];
    acc[8]+=flat[i+8];
    acc[9]+=flat[i+9];
    acc[10]+=flat[i+10];
    acc[11]+=flat[i+11];
    acc[12]+=flat[i+12];
    acc[13]+=flat[i+13];
    acc[14]+=flat[i+14];
    acc[15]+=flat[i+15];
    acc[16]+=flat[i+16];
    acc[17]=acc[17]==null||flat[i+17]==null?null:acc[17]+flat[i+17];
   }
  }
 }
 const tuples=[];
 for(const acc of accMap.values()){
  if(acc[2]>=3)tuples.push(acc);
 }
 return {sampleCount,updatedAt,tuples};
}

async function refreshCommunityBuckets227(env,requestedVersion=null){
 const db=env?.DB,r2=env?.SOCIAL_IMAGES;
 if(!db||!r2||typeof r2.put!=='function')return {ok:false,reason:'missing_bindings'};
 const targetReq=Number(requestedVersion||versionOf(env)||24000);
 const verRow=await db.prepare('SELECT COALESCE((SELECT version FROM samples WHERE version=? LIMIT 1),(SELECT version FROM samples ORDER BY version DESC LIMIT 1),?) version').bind(targetReq,targetReq).first();
 const version=Number(verRow?.version||targetReq);
 const inflight=communityBucketsInflightMap227(r2);
 const key=String(version);
 if(inflight.has(key))return inflight.get(key);
 const task=(async()=>{
  const t0=Date.now();
  if(typeof ensureSamplesRatingB30Column==='function')await ensureSamplesRatingB30Column(db);
  if(!await backfillBest30Keys(env,version))return {ok:false,reason:'b30_backfill_pending'};
  const nullRow=await db.prepare(`SELECT COUNT(*) c FROM samples s WHERE s.version=? AND ${COMMUNITY_RATING_EXPR} IS NULL`).bind(version).first();
  const nullRatings=Number(nullRow?.c)||0;
  const metaRes=await db.prepare(`SELECT ${COMMUNITY_BUCKET_EXPR227} bucket,COUNT(*) sample_count,MAX(s.submitted_at) updated_at FROM samples s WHERE s.version=? AND ${COMMUNITY_RATING_EXPR} IS NOT NULL GROUP BY bucket ORDER BY bucket`).bind(version).all();
  const metaRows=metaRes?.results||[];
  const meta={};
  let totalSamples=0,maxUpdatedAt=null;
  const chunks=[];
  let curChunk=null;
  for(const row of metaRows){
   const b=Number(row.bucket),cnt=Number(row.sample_count)||0,upd=row.updated_at==null?null:Number(row.updated_at);
   meta[String(b)]=[cnt,upd];
   totalSamples+=cnt;
   if(upd!==null&&(maxUpdatedAt===null||upd>maxUpdatedAt))maxUpdatedAt=upd;
   if(!curChunk||curChunk.samples+cnt>140){
    curChunk={lo:b,hi:b,samples:cnt};
    chunks.push(curChunk);
   }else{
    curChunk.hi=b;
    curChunk.samples+=cnt;
   }
  }
  const buckets={};
  const chunkSql=`WITH b AS (
   SELECT ${COMMUNITY_BUCKET_EXPR227} bucket,c.song_id id,c.difficulty,
    COUNT(*) played,SUM(c.score) score_total,MIN(c.score) low,MAX(c.score) high,
    SUM(c.in_best) best_count,SUM(c.score=1010000) max_score,
    SUM(c.rank='sssp') sssp,SUM(c.rank='sss') sss,SUM(c.rank='ssp') ssp,
    SUM(c.rank='ss') ss,SUM(c.rank='sp') sp,SUM(c.rank='s') s,
    SUM(c.lamp='fullcombo') fc_only,SUM(c.lamp='alljustice') aj_only,
    SUM(c.lamp='alljusticecritical') ajc,${COMMUNITY_B30_TOTAL}
   FROM samples s
   JOIN sample_charts c ON c.sample_key=s.sample_key
   WHERE s.version=? AND ${COMMUNITY_RATING_EXPR} IS NOT NULL
     AND ${COMMUNITY_BUCKET_EXPR227} BETWEEN ? AND ?
     AND c.score>=950000
   GROUP BY bucket,c.song_id,c.difficulty
  )
  SELECT bucket,json_group_array(json_array(${COMMUNITY_COLUMNS109.join(',')})) rows_json
  FROM b GROUP BY bucket`;
  let totalRows=0;
  for(const ch of chunks){
   const res=await db.prepare(chunkSql).bind(version,ch.lo,ch.hi).all();
   for(const row of (res?.results||[])){
    const arr=JSON.parse(row.rows_json||'[]');
    const flat=[];
    for(let i=0;i<arr.length;i++){
     const t=arr[i];
     for(let j=0;j<COMMUNITY_STRIDE227;j++)flat.push(t[j]);
    }
    totalRows+=arr.length;
    buckets[String(row.bucket)]=flat;
   }
  }
  const snap={v:227,scale:COMMUNITY_BUCKETS_SCALE,version,builtAt:Date.now(),updatedAt:maxUpdatedAt,totalSamples,nullRatings,meta,buckets};
  const gzipBytes=await writeCommunityBucketsGzip227(r2,`${COMMUNITY_BUCKETS_PREFIX227}${version}.json.gz`,snap);
  await writeCommunityBucketsGzip227(r2,`${COMMUNITY_BUCKETS_PREFIX227}latest.json.gz`,snap).catch(()=>{});
  communityBucketsMap227(r2).set(key,{snap,expires:Date.now()+COMMUNITY_BUCKETS_L1_TTL227});
  return {ok:true,version,totalSamples,bucketCount:metaRows.length,totalRows,chunks:chunks.length,gzipBytes,elapsedMs:Date.now()-t0};
 })().finally(()=>inflight.delete(key));
 inflight.set(key,task);
 return task;
}

function communityAggregate112(db,cacheKey,members,cacheAvailable,ctx){
 const load=async()=>{
  const {results}=await db.prepare(COMMUNITY_AGGREGATE112).bind(members).all();
  const tuples=results.map(row=>COMMUNITY_COLUMNS109.map(column=>row[column]));
  return {tuples,payloadText:null,generation:null};
 };
 if(!cacheAvailable)return load();
 return coalesceRead99(db,cacheKey,async()=>{
  const now=Date.now();
  const gen=crypto.randomUUID();
  // Cache writes and aggregation run in one statement so a concurrent sample update
  // cannot invalidate the old value and then have it written back by this request.
  const inserted=await db.prepare(`WITH candidate AS (
   SELECT json_group_array(json_array(${COMMUNITY_COLUMNS109.join(',')})) payload FROM (${COMMUNITY_AGGREGATE112})
  ) INSERT INTO read_cache99(cache_key,generation,payload,expires_at,created_at)
    SELECT ?,?,payload,?,? FROM candidate
    WHERE length(payload)<=900000 AND NOT EXISTS(
     SELECT 1 FROM read_cache99 WHERE cache_key=? AND expires_at>? AND payload IS NOT NULL
    )
    ON CONFLICT(cache_key) DO UPDATE SET generation=excluded.generation,payload=excluded.payload,expires_at=excluded.expires_at,created_at=excluded.created_at
    RETURNING generation,payload`).bind(members,cacheKey,gen,now+READ_CACHE_TTL99,now,cacheKey,now).first();
  if(inserted&&inserted.payload){
   const trim=trimReadCache99(db,cacheKey).catch(()=>{});
   ctx?.waitUntil(trim);
   return {tuples:null,payloadText:inserted.payload,generation:inserted.generation||gen};
  }
  const cached=await db.prepare('SELECT generation,payload FROM read_cache99 WHERE cache_key=? AND expires_at>? AND payload IS NOT NULL').bind(cacheKey,Date.now()).first();
  return cached&&cached.payload?{tuples:null,payloadText:cached.payload,generation:cached.generation||null}:load();
 });
}

function buildCompactCommunityJson166(summary,chartsJsonText){
 return `{"sampleCount":${summary.sampleCount},"minimum":${summary.minimum},"version":${summary.version},"updatedAt":${summary.updatedAt===null?'null':summary.updatedAt},"scope":${JSON.stringify(summary.scope)},"charts":${chartsJsonText},"columns":${JSON.stringify(COMMUNITY_COLUMNS109)}}`;
}

function formatCommunityResponse227(summary,tuples,compact,wantRaw,etag,sourceTag){
 const columns=compact?{columns:COMMUNITY_COLUMNS109}:{};
 if(compact){
  const rawJsonText=buildCompactCommunityJson166(summary,JSON.stringify(tuples));
  if(wantRaw)return {rawJsonText,etag,data:null,sourceTag};
  return {...summary,charts:tuples,...columns};
 }
 const fullOut={...summary,charts:tuples.map(tuple=>{
  const row=Object.fromEntries(COMMUNITY_COLUMNS109.map((column,index)=>[column,tuple[index]]));
  const average=row.score_total/row.played;
  delete row.score_total;
  return {...row,average};
 })};
 return wantRaw?{rawJsonText:JSON.stringify(fullOut),etag,data:fullOut,sourceTag}:fullOut;
}

async function communityStats109(env,requestedVersion,min,max,band,compact,ctx,wantRaw=false,forceFresh=false){
 const db=env.DB,r2=env.SOCIAL_IMAGES,versionRequested=Number(requestedVersion);
 // v227 Fast Path: serve 0.1-step ranges, bands, and full-cohort queries directly from pre-aggregated R2 buckets (< 15ms RAM merge, zero D1 scan!)
 const bucketRange=resolveCommunityBucketRange227(min,max,band);
 if(r2&&bucketRange){
  const {snap,fromL1}=await loadCommunityBuckets227(r2,versionRequested);
  if(snap&&snap.nullRatings===0){
   const ageMs=Date.now()-(Number(snap.builtAt)||0);
   if((ageMs>COMMUNITY_BUCKETS_STALE227||(forceFresh&&ageMs>60_000))&&db&&ctx?.waitUntil){
    ctx.waitUntil(refreshCommunityBuckets227(env,snap.version).catch(()=>{}));
   }
   const merged=mergeCommunityBuckets227(snap,bucketRange);
   const summary={sampleCount:merged.sampleCount,minimum:3,version:snap.version,updatedAt:merged.updatedAt,scope:COMMUNITY_SCOPE109};
   const etag=`comm227-adoption30-${summary.version}-${summary.sampleCount}-${summary.updatedAt||0}-${snap.builtAt||0}-${compact?1:0}`;
   return formatCommunityResponse227(summary,merged.tuples,compact,wantRaw,etag,fromL1?'r2-buckets-l1':'r2-buckets');
  }
  // Cold first boot (snapshot not yet in R2): kick off non-blocking background build so every subsequent request is instant
  if(db&&ctx?.waitUntil){
   ctx.waitUntil(refreshCommunityBuckets227(env,versionRequested).catch(()=>{}));
  }
 }
 if(db&&typeof ensureSamplesRatingB30Column==='function')await ensureSamplesRatingB30Column(db);
 if(db&&!r2)await backfillBest30Keys(env,versionRequested);
 const matchedFrom=min!==null
  ?`(SELECT s.sample_key,s.submitted_at,s.best30_keys IS NULL pending FROM samples s JOIN chosen ON s.version=chosen.version WHERE ${COMMUNITY_RATING_EXPR} IS NOT NULL AND ${COMMUNITY_RATING_EXPR} BETWEEN ? AND ?
     UNION ALL
     SELECT s.sample_key,s.submitted_at,s.best30_keys IS NULL pending FROM samples s JOIN chosen ON s.version=chosen.version WHERE s.rating_b30 IS NULL AND s.rating IS NULL AND COALESCE((SELECT CAST(json_extract(p.payload,'$.player.rating') AS REAL) FROM sources p WHERE p.id=s.source_id),s.rating_band) BETWEEN ? AND ?)`
  :band!==null
   ?`(SELECT s.sample_key,s.submitted_at,s.best30_keys IS NULL pending FROM samples s JOIN chosen ON s.version=chosen.version WHERE (${COMMUNITY_RATING_EXPR} IS NOT NULL AND ${COMMUNITY_RATING_EXPR}>=? AND ${COMMUNITY_RATING_EXPR}<?+0.5) OR (${COMMUNITY_RATING_EXPR} IS NULL AND s.rating_band=?))`
   :`(SELECT s.sample_key,s.submitted_at,s.best30_keys IS NULL pending FROM samples s JOIN chosen ON s.version=chosen.version)`;
 const params=[versionRequested,versionRequested,...(min!==null?[min,max,min,max]:band!==null?[band,band,band]:[])];
 // v227: Quantize MAX(submitted_at) into 10-minute cache windows so single-player syncs do not thrash read_cache99 on fallback queries.
 const selection=`WITH chosen AS (
   SELECT COALESCE((SELECT version FROM samples WHERE version=? LIMIT 1),(SELECT version FROM samples ORDER BY version DESC LIMIT 1),?) version
  ), base_matched AS (
   SELECT sample_key,submitted_at,pending FROM ${matchedFrom} ORDER BY sample_key
  ), matched AS (
   SELECT COUNT(*) total,MAX(submitted_at) updated_at,MAX(pending) pending,
    COUNT(*)||':'||COALESCE(MIN(sample_key),'')||':'||COALESCE(MAX(sample_key),'')||':'||(COALESCE(MAX(submitted_at),0)/600000) sig,
    json_group_array(json_array(sample_key,submitted_at)) members
   FROM base_matched
  )`;
 const columns=compact?{columns:COMMUNITY_COLUMNS109}:{};
 const reqKey=`${versionRequested}:${min??''}:${max??''}:${band??''}:${compact?1:0}`;
 const l1Hit=db?communityL1Bucket166(db).get(reqKey):null;
 const knownGen=l1Hit?.generation||'__miss__';
 let cohort=null,cacheAvailable=true;
 if(db){
  try{
   // Single round trip checks the current cohort, reuses L1 RAM on matching generation (0-byte payload transfer!), or pulls read_cache99 without slow json_valid().
   cohort=await db.prepare(selection+` SELECT chosen.version,matched.total,matched.updated_at,matched.pending,
    'community227:adoption30-ready:'||matched.sig cache_key,cached.generation,
    CASE WHEN cached.payload IS NULL AND matched.total>=3 THEN matched.members END members,
    CASE WHEN cached.generation=? THEN NULL ELSE cached.payload END payload
    FROM chosen CROSS JOIN matched LEFT JOIN read_cache99 cached
     ON matched.total>=3 AND matched.pending=0 AND cached.cache_key='community227:adoption30-ready:'||matched.sig AND cached.expires_at>? AND cached.payload IS NOT NULL`)
    .bind(...params,knownGen,Date.now()).first();
  }catch(error){
   if(!/no such table[^\n]*read_cache99/i.test(error.message||''))throw error;
   cacheAvailable=false;
   cohort=await db.prepare(selection+" SELECT chosen.version,matched.total,matched.updated_at,matched.pending,'community227:adoption30-ready:'||matched.sig cache_key,NULL generation,matched.members,NULL payload FROM chosen CROSS JOIN matched").bind(...params).first();
  }
 }
 const summary={sampleCount:cohort?.total??0,minimum:3,version:cohort?.version??versionRequested,updatedAt:cohort?.updated_at??null,scope:COMMUNITY_SCOPE109};
 if(summary.sampleCount<summary.minimum){
  const emptyObj={...summary,charts:[],...columns};
  return wantRaw?{rawJsonText:JSON.stringify(emptyObj),etag:`comm-adoption30-${summary.version}-0-0-${compact?1:0}`,data:emptyObj,sourceTag:'d1-empty'}:emptyObj;
 }
 // Missing B30 keys must not pin an incomplete aggregate to an otherwise
 // unchanged sample generation. A custom range can also be the first request.
 const pending=Boolean(cohort?.pending);
 if(pending&&!r2)best30Backfills.get(db)?.delete(summary.version);
 if(pending&&r2&&!bucketRange&&ctx?.waitUntil){
  ctx.waitUntil(backfillBest30Keys(env,summary.version).catch(error=>console.warn('B30 backfill',error.message)));
 }
 // Ultra-fast L1 Worker isolate hit: generation matched D1's live read_cache99 row, zero 374KB transfer & zero JSON parse/stringify!
 if(l1Hit&&cohort?.generation&&cohort.generation===l1Hit.generation&&cohort.cache_key===l1Hit.cacheKey){
  if(wantRaw&&l1Hit.rawJsonText)return {rawJsonText:l1Hit.rawJsonText,etag:l1Hit.etag,data:l1Hit.data,sourceTag:'d1-l1'};
  if(!wantRaw&&l1Hit.data)return l1Hit.data;
 }
 let payloadText=cohort?.payload||null;
 let tuples=null;
 let generation=cohort?.generation||null;
 const wasCached=Boolean(payloadText);
 if(!payloadText){
  const built=await communityAggregate112(db,cohort.cache_key,cohort.members,cacheAvailable&&!pending,ctx);
  payloadText=built.payloadText;
  tuples=built.tuples;
  generation=built.generation||generation;
 }
 const sourceTag=pending?'b30-pending':wasCached?'d1-cache':'d1-live';
 const etag=`comm-adoption30-${summary.version}-${summary.sampleCount}-${summary.updatedAt||0}-${generation||'live'}-${compact?1:0}`;
 if(compact){
  const rawJsonText=buildCompactCommunityJson166(summary,payloadText||JSON.stringify(tuples));
  if(wantRaw){
   if(db&&generation)setCommunityL1166(db,reqKey,{generation,cacheKey:cohort.cache_key,etag,rawJsonText,data:null});
   return {rawJsonText,etag,data:null,sourceTag};
  }
  const parsedCharts=tuples||JSON.parse(payloadText);
  const out={...summary,charts:parsedCharts,...columns};
  if(db&&generation)setCommunityL1166(db,reqKey,{generation,cacheKey:cohort.cache_key,etag,rawJsonText,data:out});
  return out;
 }
 const parsedTuples=tuples||JSON.parse(payloadText);
 const fullOut={...summary,charts:parsedTuples.map(tuple=>{
  const row=Object.fromEntries(COMMUNITY_COLUMNS109.map((column,index)=>[column,tuple[index]]));
  const average=row.score_total/row.played;
  delete row.score_total;
  return {...row,average};
 })};
 const rawJsonText=wantRaw?JSON.stringify(fullOut):null;
 if(db&&generation)setCommunityL1166(db,reqKey,{generation,cacheKey:cohort.cache_key,etag,rawJsonText,data:fullOut});
 return wantRaw?{rawJsonText,etag,data:fullOut,sourceTag}:fullOut;
}
