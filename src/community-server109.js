const COMMUNITY_COLUMNS109=['id','difficulty','played','score_total','low','high','best_count','max_score','sssp','sss','ssp','ss','sp','s','fc_only','aj_only','ajc'];
const COMMUNITY_SCOPE109='本站符合条件的玩家样本（单谱 950,000 分及以上计入）';
const communityL1Cache166=new WeakMap();

const COMMUNITY_AGGREGATE112=`SELECT c.song_id id,c.difficulty,COUNT(*) played,SUM(c.score) score_total,
 MIN(c.score) low,MAX(c.score) high,SUM(c.in_best) best_count,SUM(c.score=1010000) max_score,
 SUM(c.rank='sssp') sssp,SUM(c.rank='sss') sss,SUM(c.rank='ssp') ssp,SUM(c.rank='ss') ss,
 SUM(c.rank='sp') sp,SUM(c.rank='s') s,SUM(c.lamp='fullcombo') fc_only,SUM(c.lamp='alljustice') aj_only,
 SUM(c.lamp='alljusticecritical') ajc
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

async function communityStats109(env,requestedVersion,min,max,band,compact,ctx,wantRaw=false){
 const db=env.DB,versionRequested=Number(requestedVersion);
 const matchedFrom=min!==null
  ?`(SELECT s.sample_key,s.submitted_at FROM samples s JOIN chosen ON s.version=chosen.version WHERE s.rating IS NOT NULL AND s.rating BETWEEN ? AND ?
     UNION ALL
     SELECT s.sample_key,s.submitted_at FROM samples s JOIN chosen ON s.version=chosen.version WHERE s.rating IS NULL AND COALESCE((SELECT CAST(json_extract(p.payload,'$.player.rating') AS REAL) FROM sources p WHERE p.id=s.source_id),s.rating_band) BETWEEN ? AND ?)`
  :band!==null
   ?`(SELECT s.sample_key,s.submitted_at FROM samples s JOIN chosen ON s.version=chosen.version AND s.rating_band=?)`
   :`(SELECT s.sample_key,s.submitted_at FROM samples s JOIN chosen ON s.version=chosen.version)`;
 const params=[versionRequested,versionRequested,...(min!==null?[min,max,min,max]:band!==null?[band]:[])];
 // Compact deterministic cohort signature (~140 bytes instead of 50KB) still maps identical player cohorts to the same read_cache99 row.
 const selection=`WITH chosen AS (
   SELECT COALESCE((SELECT version FROM samples WHERE version=? LIMIT 1),(SELECT version FROM samples ORDER BY version DESC LIMIT 1),?) version
  ), base_matched AS (
   SELECT sample_key,submitted_at FROM ${matchedFrom} ORDER BY sample_key
  ), matched AS (
   SELECT COUNT(*) total,MAX(submitted_at) updated_at,
    COUNT(*)||':'||COALESCE(MIN(sample_key),'')||':'||COALESCE(MAX(sample_key),'')||':'||COALESCE(MIN(submitted_at),0)||':'||COALESCE(MAX(submitted_at),0)||':'||COALESCE(SUM(submitted_at),0) sig,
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
   cohort=await db.prepare(selection+` SELECT chosen.version,matched.total,matched.updated_at,
    'community112:'||matched.sig cache_key,cached.generation,
    CASE WHEN cached.payload IS NULL AND matched.total>=3 THEN matched.members END members,
    CASE WHEN cached.generation=? THEN NULL ELSE cached.payload END payload
    FROM chosen CROSS JOIN matched LEFT JOIN read_cache99 cached
     ON matched.total>=3 AND cached.cache_key='community112:'||matched.sig AND cached.expires_at>? AND cached.payload IS NOT NULL`)
    .bind(...params,knownGen,Date.now()).first();
  }catch(error){
   if(!/no such table[^\n]*read_cache99/i.test(error.message||''))throw error;
   cacheAvailable=false;
   cohort=await db.prepare(selection+" SELECT chosen.version,matched.total,matched.updated_at,'community112:'||matched.sig cache_key,NULL generation,matched.members,NULL payload FROM chosen CROSS JOIN matched").bind(...params).first();
  }
 }
 const summary={sampleCount:cohort?.total??0,minimum:3,version:cohort?.version??versionRequested,updatedAt:cohort?.updated_at??null,scope:COMMUNITY_SCOPE109};
 if(summary.sampleCount<summary.minimum){
  const emptyObj={...summary,charts:[],...columns};
  return wantRaw?{rawJsonText:JSON.stringify(emptyObj),etag:`comm-${summary.version}-0-0-${compact?1:0}`,data:emptyObj}:emptyObj;
 }
 // Ultra-fast L1 Worker isolate hit: generation matched D1's live read_cache99 row, zero 374KB transfer & zero JSON parse/stringify!
 if(l1Hit&&cohort?.generation&&cohort.generation===l1Hit.generation&&cohort.cache_key===l1Hit.cacheKey){
  if(wantRaw&&l1Hit.rawJsonText)return {rawJsonText:l1Hit.rawJsonText,etag:l1Hit.etag,data:l1Hit.data};
  if(!wantRaw&&l1Hit.data)return l1Hit.data;
 }
 let payloadText=cohort?.payload||null;
 let tuples=null;
 let generation=cohort?.generation||null;
 if(!payloadText){
  const built=await communityAggregate112(db,cohort.cache_key,cohort.members,cacheAvailable,ctx);
  payloadText=built.payloadText;
  tuples=built.tuples;
  generation=built.generation||generation;
 }
 const etag=`comm-${summary.version}-${summary.sampleCount}-${summary.updatedAt||0}-${generation||'live'}-${compact?1:0}`;
 if(compact){
  const rawJsonText=buildCompactCommunityJson166(summary,payloadText||JSON.stringify(tuples));
  if(wantRaw){
   if(db&&generation)setCommunityL1166(db,reqKey,{generation,cacheKey:cohort.cache_key,etag,rawJsonText,data:null});
   return {rawJsonText,etag,data:null};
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
 return wantRaw?{rawJsonText,etag,data:fullOut}:fullOut;
}
