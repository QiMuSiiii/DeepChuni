import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import worker,{adminLeaderboardSnapshot115,refreshScheduledLeaderboards136} from '../worker/index.js';
import {localDB} from '../scripts/local-db.mjs';

const config=JSON.parse(readFileSync(new URL('../deploy/cloudflare/wrangler.jsonc',import.meta.url),'utf8'));
// Hourly leaderboard refresh plus the two daily jobs dispatched in deploy/cloudflare/workflow-entry.mjs.
assert.deepEqual(config.triggers.crons,['0 * * * *','0 17 * * *','0 20 * * *']);
assert.deepEqual(config.workflows.find(x=>x.binding==='CHUNISUPPORT_REFRESH').schedules,['0 16 * * *']);

const db=localDB(),env={DB:db},realNow=Date.now;
const cutoff=Date.parse('2026-11-24T00:00:00+08:00');
const hour=3600000;
const readBoard=async(type)=>{
 const jobs=[];
 const response=await worker.fetch(new Request('https://test.example/api/leaderboard?type='+type),env,{waitUntil:job=>jobs.push(job)});
 assert.equal(response.status,200);
 await Promise.all(jobs);
 return response.json();
};
try{
 Date.now=()=>cutoff-hour;
 const prior=await readBoard('song');
 assert.equal(prior.dayKey,'2026-11-23');
 assert.equal(prior.nextRefreshAt,cutoff);
 assert.equal(prior.refreshTime,'00:00');
 assert.equal(prior.refreshCadence,'daily');
 assert.equal(prior.song.id,2652);
 const priorHour=await refreshScheduledLeaderboards136(env);
 assert.deepEqual(priorHour.map(row=>row.type),['op','op-pct','rating','character']); // v276 added the OP% board

 Date.now=()=>cutoff-1;
 assert.equal((await readBoard('song')).refreshedAt,prior.refreshedAt);
 assert.equal((await adminLeaderboardSnapshot115('op',env)).nextRefreshAt,cutoff);

 Date.now=()=>cutoff;
 const warmed=await refreshScheduledLeaderboards136(env);
 assert.deepEqual(warmed.map(row=>row.type),['op','op-pct','rating','character','song']);
 for(const row of warmed){
  assert.equal(row.dayKey,'2026-11-24');
  assert.equal(row.nextRefreshAt,cutoff+(row.type==='song'?24:1)*hour);
  assert.equal(row.refreshedAt,cutoff);
 }
 assert.equal((await db.prepare("SELECT COUNT(*) AS n FROM leaderboard_snapshots108 WHERE cache_key LIKE 'lb:v11:hour:2026-11-23%'").first()).n,0);
 const cached=await db.prepare("SELECT cache_key,day_key FROM leaderboard_snapshots108 WHERE cache_key LIKE 'lb:v11:%'").all();
 assert.equal(cached.results.length,7); // +1 for the v276 OP% board
 assert.ok(cached.results.every(row=>row.day_key==='2026-11-24'));
 assert.ok(cached.results.some(row=>row.cache_key.startsWith('lb:v11:song:2652:3:')));

 Date.now=()=>cutoff+hour;
 assert.deepEqual((await refreshScheduledLeaderboards136(env)).map(row=>row.type),['op','op-pct','rating','character']);
 Date.now=()=>cutoff+hour+60000;
 for(const type of ['op','rating','character']){
  const current=await readBoard(type);
  assert.equal(current.refreshCadence,'hourly');
  assert.equal(current.refreshTime,'02:00');
  assert.equal(current.refreshedAt,cutoff+hour);
  assert.ok(['memory','db'].includes(current.cacheHit));
 }
 const song=await readBoard('song');
 assert.equal(song.refreshedAt,cutoff);
 assert.equal(song.refreshTime,'00:00');
 assert.equal(song.nextRefreshAt,cutoff+24*hour);
 assert.ok(['memory','db'].includes(song.cacheHit));
 assert.equal((await adminLeaderboardSnapshot115('rating',env)).refreshedAt,cutoff+hour);

 // Former 04:00 hour must only refresh hourly main boards, keeping the 00:00 song snapshot intact.
 Date.now=()=>cutoff+4*hour;
 assert.deepEqual((await refreshScheduledLeaderboards136(env)).map(row=>row.type),['op','op-pct','rating','character']);
 assert.equal((await readBoard('song')).refreshedAt,cutoff);
 console.log('Hourly main boards and 00:00 song boards refresh cleanly at midnight without duplicate 04:00 song refreshes.');
}finally{
 Date.now=realNow;
 db.close();
}
