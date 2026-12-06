// Persist only derived statistics. Authenticated responses and player snapshots are never cached here.
const readFlights99=new WeakMap();
const readL1Cache166=new WeakMap();
const READ_CACHE_TTL99=3600000,READ_CACHE_LIMIT99=24;
function trimReadCache99(db,key){
 return db.prepare('DELETE FROM read_cache99 WHERE cache_key IN (SELECT cache_key FROM read_cache99 WHERE cache_key<>? ORDER BY created_at DESC,cache_key LIMIT -1 OFFSET ?)').bind(key,READ_CACHE_LIMIT99-1).run();
}
async function coalesceRead99(db,key,build){
 let flights=readFlights99.get(db);if(!flights){flights=new Map();readFlights99.set(db,flights);}
 if(flights.has(key))return flights.get(key);
 const task=build();
 flights.set(key,task);try{return await task;}finally{if(flights.get(key)===task)flights.delete(key);}
}
export async function cachedRead99(env,key,load){
 const db=env.DB;if(!db)return load();
 return coalesceRead99(db,key,async()=>{
  let l1Map=readL1Cache166.get(db);
  if(!l1Map){l1Map=new Map();readL1Cache166.set(db,l1Map);}
  for(let attempt=0;attempt<3;attempt++){
   const mem=l1Map.get(key);
   const knownGen=mem?.generation||'__miss__';
   let hit;
   try{hit=await db.prepare('SELECT generation,CASE WHEN generation=? THEN NULL ELSE payload END payload FROM read_cache99 WHERE cache_key=? AND expires_at>? AND payload IS NOT NULL').bind(knownGen,key,Date.now()).first();}
   catch(error){if(/no such table[^\n]*read_cache99/i.test(error.message||''))return load();throw error;}
   if(hit){
    if(mem&&hit.generation&&hit.generation===mem.generation)return mem.value;
    if(hit.payload){
     try{
      const parsed=JSON.parse(hit.payload);
      if(l1Map.size>=32){const oldest=l1Map.keys().next().value;if(oldest!==undefined)l1Map.delete(oldest);}
      l1Map.set(key,{generation:hit.generation,value:parsed});
      return parsed;
     }catch{/* A malformed derived value is rebuilt below. */}
    }
   }
   // A placeholder is deleted by the same transaction that changes the underlying data.
   // Its token prevents a calculation started before that change from repopulating stale data.
   const token=crypto.randomUUID(),now=Date.now();
   const claim=await db.prepare('INSERT INTO read_cache99(cache_key,generation,payload,expires_at,created_at) VALUES(?,?,NULL,0,?) ON CONFLICT(cache_key) DO UPDATE SET generation=excluded.generation,payload=NULL,expires_at=0,created_at=excluded.created_at WHERE read_cache99.payload IS NOT NULL OR read_cache99.created_at<?').bind(key,token,now,now-30000).run();
   if(!claim.meta?.changes)return load(); // Another isolate is rebuilding; never overwrite its result.
   try{
    await trimReadCache99(db,key);
    const value=await load(),payload=JSON.stringify(value);
    if(new TextEncoder().encode(payload).byteLength>900000){await db.prepare('DELETE FROM read_cache99 WHERE cache_key=? AND generation=?').bind(key,token).run();return value;}
    const saved=await db.prepare('UPDATE read_cache99 SET payload=?,expires_at=? WHERE cache_key=? AND generation=?').bind(payload,Date.now()+READ_CACHE_TTL99,key,token).run();
    if(!saved.meta?.changes){await db.prepare('DELETE FROM read_cache99 WHERE cache_key=? AND generation=?').bind(key,token).run().catch(()=>{});continue;}
    if(l1Map.size>=32){const oldest=l1Map.keys().next().value;if(oldest!==undefined)l1Map.delete(oldest);}
    l1Map.set(key,{generation:token,value});
    return value;
   }catch(error){await db.prepare('DELETE FROM read_cache99 WHERE cache_key=? AND generation=?').bind(key,token).run().catch(()=>{});throw error;}
  }
  return load();
 });
}
export function sampleChartCounts99(env){
 return cachedRead99(env,'sample-counts99',async()=>{
  const rows=await env.DB.prepare('SELECT sample_key,COUNT(*) n FROM sample_charts GROUP BY sample_key').all();
  const counts=Object.fromEntries((rows.results||[]).map(r=>[r.sample_key,Number(r.n)]));
  return {counts,total:Object.values(counts).reduce((a,b)=>a+b,0)};
 });
}
