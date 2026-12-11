import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import app,{cachedRead99,sampleChartCounts99} from '../worker/index.js';
import entry from '../deploy/cloudflare/entry.mjs';
import {localDB} from '../scripts/local-db.mjs';
const raw=localDB(),queries=[];
const wrap=(sql,args=[])=>({bind:(...a)=>wrap(sql,a),first:async()=>{queries.push(sql);return raw.prepare(sql).bind(...args).first();},all:async()=>{queries.push(sql);return raw.prepare(sql).bind(...args).all();},run:async()=>{queries.push(sql);return raw.prepare(sql).bind(...args).run();}});
const DB={prepare:sql=>wrap(sql),batch:ops=>raw.batch(ops)},env={DB,DATA_KEY:'99'.repeat(32),ADMIN_TOKEN:'fixture-read99'},origin='https://cache99.test';
const get=async(path,admin=false)=>{const r=await entry.fetch(new Request(origin+path,{headers:admin?{Authorization:'Bearer '+env.ADMIN_TOKEN}:{}}),env,{waitUntil:p=>p.catch(()=>{})});const data=await r.json();assert.equal(r.status,200,JSON.stringify(data));return data;};
const expensive=()=>queries.filter(q=>/\b(?:FROM|JOIN) sample_charts\b/.test(q));
try{
 await raw.prepare('CREATE TABLE IF NOT EXISTS admin_audit(id INTEGER PRIMARY KEY AUTOINCREMENT,action TEXT,subject TEXT,created_at INTEGER)').run();
 for(let i=1;i<=3;i++){
  await raw.prepare('INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at) VALUES(?,?,?,?,?,?)').bind('u'+i,'fixture99_'+i,'隔离测试99 '+i,'not-a-real-hash','salt',Date.now()).run();
  await raw.prepare('INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at) VALUES(?,?,?,?,?,?,?,?)').bind('s'+i,'u'+i,'lxns','personal','fixture'+i,'PRIVATE-KEY99',JSON.stringify({player:{rating:17,name:'fixture'}}),Date.now()).run();
  await raw.prepare('INSERT INTO samples(sample_key,user_id,source_id,version,rating_band,submitted_at) VALUES(?,?,?,?,?,?)').bind('k'+i,'u'+i,'s'+i,24000,17,Date.now()).run();
  await raw.prepare("WITH RECURSIVE nums(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM nums WHERE n<600) INSERT INTO sample_charts SELECT ?,n,3,1007500+n,'sss','fullcombo',1 FROM nums").bind('k'+i).run();
 }
 queries.length=0;
 const cold=await get('/api/community?version=24000&ratingMin=16&ratingMax=18');assert.equal(cold.sampleCount,3);assert.equal(cold.charts.length,600);
 assert.equal(expensive().length,1);
 queries.length=0;
 for(let n=0;n<25;n++)assert.deepEqual(await get('/api/community?version=24000&ratingMin=16.0&ratingMax=18.00'),cold);
 const warmQueries=queries.length;assert.equal(expensive().length,0);
 assert.equal(queries.filter(q=>q.includes('LEFT JOIN read_cache99')).length,25,'the cohort lookup joins its cached aggregate');
 assert.equal(warmQueries,25,'warm requests use one database round trip');
 assert.equal((await get('/api/admin/console/overview',true)).stats.sample_charts,1800);
 queries.length=0;
 for(let n=0;n<10;n++){assert.equal((await get('/api/admin/samples',true)).samples[0].chartCount,600);assert.equal((await get('/api/admin/console/overview',true)).stats.sample_charts,1800);}
 assert.equal(expensive().length,0,'admin list/overview reuse the same derived count');
 assert.doesNotMatch(JSON.stringify(cold),/PRIVATE-KEY99|fixture99_|friend_code|credentials|password/);
 await raw.prepare("UPDATE sample_charts SET score=1010000,rank='sssp',lamp='alljusticecritical' WHERE sample_key='k1' AND song_id=1").run();
 assert.equal((await get('/api/community?version=24000&ratingMin=16&ratingMax=18')).charts.find(r=>r.id===1).sssp,1);
 await raw.prepare("UPDATE sources SET payload=? WHERE id='s1'").bind(JSON.stringify({player:{rating:12}})).run();
 const narrowed=await get('/api/community?version=24000&ratingMin=16&ratingMax=18');assert.equal(narrowed.sampleCount,2);assert.deepEqual(narrowed.charts,[]);
 await raw.prepare("UPDATE sources SET payload=? WHERE id='s1'").bind(JSON.stringify({player:{rating:17}})).run();
 assert.equal((await get('/api/community?version=24000&ratingMin=16&ratingMax=18')).sampleCount,3);
 await raw.prepare("INSERT INTO sample_charts VALUES('k1',9001,3,1000000,'ss','',0)").run();assert.equal((await sampleChartCounts99(env)).counts.k1,601);
 await raw.prepare("DELETE FROM sample_charts WHERE sample_key='k1' AND song_id=9001").run();assert.equal((await sampleChartCounts99(env)).counts.k1,600);
 await raw.prepare("DELETE FROM read_cache99").run();queries.length=0;
 await Promise.all(Array.from({length:15},()=>get('/api/community?version=24000')));assert.equal(expensive().length,1,'same-isolate concurrent requests coalesce');
 let loads=0;
 assert.equal(await cachedRead99(env,'racing99',async()=>{loads++;if(loads===1)await raw.prepare("UPDATE samples SET submitted_at=submitted_at+1 WHERE sample_key='k1'").run();return loads;}),2);
 assert.equal(JSON.parse((await raw.prepare("SELECT payload FROM read_cache99 WHERE cache_key='racing99'").first()).payload),2,'in-flight invalidated result cannot be stored');
 await assert.rejects(cachedRead99(env,'failure99',async()=>{throw Error('fixture failure');}),/fixture failure/);
 assert.equal(await raw.prepare("SELECT 1 FROM read_cache99 WHERE cache_key='failure99'").first(),null);
 for(let i=0;i<32;i++)await cachedRead99(env,'bounded99:'+i,async()=>({n:i}));
 const cacheRows=(await raw.prepare('SELECT COUNT(*) n FROM read_cache99').first()).n;assert.ok(cacheRows<=24);
 // Invalidating an entire multi-row write deletes the cache once, rather than writing a revision per chart.
 const before=(await raw.prepare('SELECT total_changes() n').first()).n;
 await raw.prepare("WITH RECURSIVE nums(n) AS (SELECT 10000 UNION ALL SELECT n+1 FROM nums WHERE n<10999) INSERT INTO sample_charts SELECT 'k1',n,3,1007500,'sss','',0 FROM nums").run();
 const extraWrites=(await raw.prepare('SELECT total_changes() n').first()).n-before-1000;assert.equal(extraWrites,cacheRows);
 await raw.prepare("DELETE FROM sources WHERE id='s1'").run();
 assert.equal((await get('/api/community?version=24000')).sampleCount,2);assert.equal((await sampleChartCounts99(env)).total,1200);
 assert.equal((await get('/api/admin/samples',true)).total,2);
 const unauth=await entry.fetch(new Request(origin+'/api/admin/samples'),env);assert.equal(unauth.status,401);
 const bad=await app.fetch(new Request(origin+'/api/community?ratingMin=20&ratingMax=10'),env);assert.equal(bad.status,400);
 const result={status:'PASS',fixtureOnly:true,chartsInFixture:1800,warmRequests:25,warmDatabaseQueries:warmQueries,warmChartScans:0,adminRepeatedChartScans:0,concurrentCoalesced:15,invalidations:['chart insert','chart update','chart delete','source rating','sample update','source cascade'],staleInFlightNotStored:true,cacheRowLimit:24,extraWritesFor1000InsertedCharts:extraWrites,privacyThresholdRetained:true};
 await fs.mkdir('.work/validation/v99',{recursive:true});await fs.writeFile('.work/validation/v99/read-cache.json',JSON.stringify(result,null,2)+'\n');
 console.log('PASS read-cache99: persistent warm reads, shared admin counts, bounded cache, write/cascade invalidation, coalescing, race protection and privacy.');
}finally{raw.close();}
