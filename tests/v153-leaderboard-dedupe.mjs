import assert from 'node:assert/strict';
import worker,{adminLeaderboardSnapshot115,reconcileStaleDuplicateSamples153,updateSample} from '../worker/index.js';
import {localDB} from '../scripts/local-db.mjs';

// v153: several accounts bound to the SAME upstream player must collapse into one entry on every
// leaderboard (op / rating / character / song + admin snapshot) and into one community sample,
// keeping only the most recently synced source (including Fish username casing variants & stale D1 healing).
const db=localDB();
const env={DB:db,DATA_KEY:'b7'.repeat(32),LXNS_CATALOG_VERSION:'24000'};
const base='https://v153.test';
const jobs=[];
const call=async(path,cookie='')=>{
 const headers={Origin:base};
 if(cookie)headers.Cookie=cookie;
 const res=await worker.fetch(new Request(base+path,{headers}),env,{waitUntil:job=>jobs.push(job)});
 const text=await res.text();
 await Promise.all(jobs.splice(0));
 return {status:res.status,data:text?JSON.parse(text):{}};
};

try{
 const cat=(await call('/api/catalog/query?region=cn&constantVersion=24500')).data;
 const charts=cat.songs.flatMap(s=>s.difficulties.filter(d=>d.difficulty===3&&Number.isFinite(d.level_value)&&d.level_value>=13).map(d=>({id:s.id,level_index:3,c:d.level_value}))).slice(0,40);
 assert.ok(charts.length>=30,'need 30+ CN MASTER charts for fixtures');
 const songChart=charts[0];
 const scoresFor=score=>charts.map(c=>({id:c.id,level_index:3,score,full_combo:''}));

 const now=Date.now();
 const users=[
  {id:'u-old',name:'DupOld',provider:'lxns',mode:'personal',fc:'123456789',synced:now-3600000,score:1005000,op:2100,rating:16.8,charLv:3,partial:false},
  {id:'u-new',name:'DupNew',provider:'lxns',mode:'oauth',fc:'123456789',synced:now-60000,score:1007000,op:2200,rating:16.9,charLv:17,partial:false},
  {id:'u-dev',name:'DupDevPartial',provider:'lxns',mode:'developer',fc:'123456789',synced:now-1000,score:1007500,op:2250,rating:17.0,charLv:18,partial:true},
  {id:'u-fish-old',name:'FishOld',provider:'fish',mode:'fish',fc:'Takagi',synced:now-7200000,score:1002000,op:1900,rating:16.3,charLv:null,partial:false},
  {id:'u-fish-new',name:'FishNew',provider:'fish',mode:'fish-oauth',fc:'takagi',synced:now-30000,score:1006000,op:2150,rating:16.7,charLv:null,partial:false},
  {id:'u-solo',name:'Solo',provider:'lxns',mode:'oauth',fc:'987654321',synced:now-120000,score:1003000,op:2000,rating:16.5,charLv:9,partial:false},
  {id:'u-json',name:'ForgedJson',provider:'json',mode:'json',fc:'123456789',synced:now,score:1009000,op:0,rating:17.2,charLv:30,partial:true},
  {id:'u-partial',name:'PartialOnly',provider:'lxns',mode:'developer',fc:'321654987',synced:now,score:1005000,op:2100,rating:16.8,charLv:null,partial:true}
 ];
 for(const u of users){
  await db.prepare("INSERT INTO users(id,username,display_name,password_hash,password_salt,preferences_json,created_at) VALUES(?,?,?,'','','{}',1)").bind(u.id,u.id,u.name).run();
  const friendCode=u.provider==='json'?'json-'+u.id:u.fc;
  const scores=scoresFor(u.score);
  if(u.provider==='json')scores.push({id:2869,level_index:3,score:1008000,full_combo:'alljustice'});
  const payload={player:{name:u.name,rating:u.rating,friend_code:u.fc,...(u.charLv!=null?{character:{id:1,level:u.charLv,name:'TestChara'}}:{})},scores,partial:u.partial,meta:{cnOp:u.op||null,cnRating:u.rating,cnOpMax:3000}};
  const meta={player:{name:u.name,rating:u.rating,friend_code:u.fc,...(u.charLv!=null?{characterId:1,characterLevel:u.charLv,characterName:'TestChara'}:{})},cnOp:u.op||null,cnOpMax:3000,cnRating:u.provider!=='json'?u.rating:null,partial:u.partial};
  const elig=(u.provider==='json'||(!u.partial&&u.mode!=='developer'))?1:0;
  await db.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,summary_meta,source_tag,sample_eligible,synced_at) VALUES(?,?,?,?,?,'',?,?,'cn_arcade',?,?)")
   .bind('src-'+u.id,u.id,u.provider,u.mode,friendCode,JSON.stringify(payload),JSON.stringify(meta),elig,u.synced).run();
  await db.prepare('UPDATE users SET active_source_id=? WHERE id=?').bind('src-'+u.id,u.id).run();
  await db.prepare('INSERT INTO leaderboard_charts107(source_id,song_id,difficulty,score,lamp) VALUES(?,?,?,?,?)').bind('src-'+u.id,songChart.id,3,u.score,'').run();
  if(u.provider==='json')await db.prepare('INSERT INTO leaderboard_charts107(source_id,song_id,difficulty,score,lamp) VALUES(?,2869,3,1008000,\'alljustice\')').bind('src-'+u.id).run();
  await db.prepare('INSERT INTO leaderboard_indexed107(source_id,synced_at) VALUES(?,?)').bind('src-'+u.id,u.synced).run();
 }

 const names=rows=>rows.map(r=>r.name);
 for(const type of ['op','rating','character']){
  const board=await call('/api/leaderboard?type='+type);
  assert.equal(board.status,200,type+' board must respond 200');
  const list=names(board.data.rows);
  assert.ok(list.includes('DupNew'),`${type}: most recently synced full duplicate source must stay (${list})`);
  assert.ok(!list.includes('DupOld'),`${type}: older duplicate source must be removed (${list})`);
  assert.ok(!list.includes('DupDevPartial'),`${type}: newer partial developer-token bind must not displace full source (${list})`);
  assert.ok(!list.includes('ForgedJson')&&!list.includes('PartialOnly'),`${type}: main board preserves its source requirements`);
  if(type!=='character'){
   assert.ok(list.includes('FishNew')&&!list.includes('FishOld'),`${type}: Fish case-variant duplicates must keep only latest synced (${list})`);
   assert.ok(list.includes('Solo'),`${type}: unrelated player must stay`);
  }
 }

 // Admin leaderboard snapshot must also keep only the latest duplicate source
 const adminOp=await adminLeaderboardSnapshot115('op',env);
 const adminNames=adminOp.rows.map(r=>r.publicName);
 assert.ok(adminNames.includes('DupNew')&&!adminNames.includes('DupOld')&&adminNames.includes('FishNew')&&!adminNames.includes('FishOld'),'admin leaderboard snapshot must dedupe identical sources');

 // Song leaderboard must keep only latest synced source for both LXNS & Fish duplicates
 const song=await call(`/api/leaderboard?type=song&songId=${songChart.id}&difficulty=3`);
 assert.equal(song.status,200);
 const songNames=names(song.data.rows);
 assert.ok(songNames.includes('DupNew')&&!songNames.includes('DupOld'),`song board must keep only latest LXNS duplicate (${songNames})`);
 assert.ok(songNames.includes('FishNew')&&!songNames.includes('FishOld'),`song board must keep only latest Fish duplicate (${songNames})`);
 assert.equal(song.data.rows.find(r=>r.name==='DupNew').score,1007000,'song board must use latest source score');
 assert.ok(songNames.includes('PartialOnly')&&!songNames.includes('DupDevPartial'),'Song board accepts a partial source without displacing its verified duplicates');
 const jpSong=await call('/api/leaderboard?type=song&songId=2869&difficulty=3');
 assert.equal(jpSong.data.song.title,'OUTRAGE');
 assert.deepEqual(jpSong.data.rows.map(row=>[row.name,row.score]),[['ForgedJson',1008000]],'JP chart can rank a saved JSON import');

 // Community sample: one per player, owned by the most recently synced source
 const src=async id=>db.prepare('SELECT * FROM sources WHERE id=?').bind(id).first();
 // v258: partial / developer sources are sample-eligible, so the leaderboard backfill above already gave
 // this player's single sample to the newest source (DupDevPartial). Opt it out to exercise the LXNS pair.
 assert.equal((await db.prepare("SELECT source_id FROM samples WHERE user_id='u-dev'").first())?.source_id,'src-u-dev','v258: newest partial developer source owns the sample');
 await db.prepare("UPDATE sources SET sample_opted_out=1 WHERE id='src-u-dev'").run();
 await db.prepare("DELETE FROM samples WHERE source_id='src-u-dev'").run();
 const r1=await updateSample(await src('src-u-new'),{id:'u-new'},env,{explicit:false});
 assert.equal(r1.ok,true,'newest source creates the sample: '+JSON.stringify(r1));
 const r2=await updateSample(await src('src-u-old'),{id:'u-old'},env,{explicit:false});
 assert.equal(r2.skipped,'duplicate_player','older sync must not steal the sample');
 let samples=(await db.prepare('SELECT user_id,source_id FROM samples').all()).results;
 assert.equal(samples.filter(s=>s.source_id==='src-u-old'||s.source_id==='src-u-new').length,1,'only one LXNS sample per player');
 assert.equal(samples.find(s=>s.source_id==='src-u-new')?.user_id,'u-new');

 // Fish case-variant sample dedupe: Takagi (older) created first, then takagi (newer) syncs -> collapses to 1 row owned by FishNew!
 // The v258 leaderboard backfill already sampled the newest Fish source; start this scenario from an empty slot.
 await db.prepare("DELETE FROM samples WHERE source_id LIKE 'src-u-fish-%'").run();
 const rfOld=await updateSample(await src('src-u-fish-old'),{id:'u-fish-old'},env,{explicit:false});
 assert.equal(rfOld.ok,true,'older fish sample inserted first');
 const rfNew=await updateSample(await src('src-u-fish-new'),{id:'u-fish-new'},env,{explicit:false});
 assert.equal(rfNew.ok,true,'newer case-variant fish sync replaces older sibling sample');
 samples=(await db.prepare('SELECT user_id,source_id FROM samples').all()).results;
 const fishSamples=samples.filter(s=>s.source_id.startsWith('src-u-fish-'));
 assert.deepEqual(fishSamples.map(s=>({user_id:s.user_id,source_id:s.source_id})),[{user_id:'u-fish-new',source_id:'src-u-fish-new'}],'only one community sample across Fish casing variants');

 // Old account re-syncs later -> becomes newest and takes over the single LXNS sample
 await db.prepare('UPDATE sources SET synced_at=? WHERE id=?').bind(now+60000,'src-u-old').run();
 const r3=await updateSample(await src('src-u-old'),{id:'u-old'},env,{explicit:false});
 assert.equal(r3.ok,true,'re-synced source must take over the sample: '+JSON.stringify(r3));
 samples=(await db.prepare('SELECT user_id,source_id FROM samples').all()).results;
 const dupSamples=samples.filter(s=>s.source_id==='src-u-old'||s.source_id==='src-u-new');
 assert.deepEqual(dupSamples.map(s=>({user_id:s.user_id,source_id:s.source_id})),[{user_id:'u-old',source_id:'src-u-old'}],'sample follows the latest synced source only');
 const clock=Date.now;
 try{
  Date.now=()=>now+25*3600000;
  for(const path of ['/api/leaderboard?type=op','/api/leaderboard?type=rating','/api/leaderboard?type=character',`/api/leaderboard?type=song&songId=${songChart.id}&difficulty=3`]){
   const rows=(await call(path)).data.rows;
   assert.ok(names(rows).includes('DupOld')&&!names(rows).includes('DupNew'),path+' must follow the latest sync even when it has lower scores');
  }
 }finally{Date.now=clock;}

 // Forged JSON import with the same friend code cannot displace a verified sample
 const r4=await updateSample(await src('src-u-json'),{id:'u-json'},env,{explicit:false});
 assert.notEqual(r4.ok,true,'JSON import must not displace verified sample');

 // Auto-reconciler test: simulate pre-existing stale sample (src-u-old owns sample, but src-u-new has newer synced_at!)
 await db.prepare('UPDATE sources SET synced_at=? WHERE id=?').bind(now+120000,'src-u-new').run();
 const healed=await reconcileStaleDuplicateSamples153(env);
 assert.equal(healed,1,'reconcileStaleDuplicateSamples153 must heal 1 stale duplicate sample');
 samples=(await db.prepare('SELECT user_id,source_id FROM samples').all()).results;
 assert.deepEqual(samples.filter(s=>s.source_id==='src-u-old'||s.source_id==='src-u-new').map(s=>({user_id:s.user_id,source_id:s.source_id})),[{user_id:'u-new',source_id:'src-u-new'}],'reconciler transfers stale sample to newest synced account');

 // Legacy Fish keys could leave two rows for one player; reconciling removes the stale row and its charts.
 await db.prepare('INSERT INTO samples(sample_key,user_id,source_id,version,rating_band,rating,submitted_at) VALUES(?,?,?,?,?,?,?)')
  .bind('legacy-takagi','u-fish-old','src-u-fish-old',24000,16,16.3,now).run();
 await db.prepare('INSERT INTO sample_charts(sample_key,song_id,difficulty,score,rank,lamp,in_best) VALUES(?,?,?,?,?,?,?)')
  .bind('legacy-takagi',songChart.id,3,1002000,'ss','',1).run();
 assert.equal(await reconcileStaleDuplicateSamples153(env),1);
 assert.equal(await db.prepare("SELECT 1 FROM sample_charts WHERE sample_key='legacy-takagi'").first(),null);

 // Concurrent writes from two accounts must keep the winning profile and its scores in the same transaction.
 await db.prepare("DELETE FROM samples WHERE source_id IN ('src-u-old','src-u-new')").run();
 const older=await src('src-u-old'),newer=await src('src-u-new');
 await Promise.all([updateSample(older,{id:'u-old'},env,{explicit:false}),updateSample(newer,{id:'u-new'},env,{explicit:false})]);
 const winner=(await db.prepare("SELECT sample_key,source_id FROM samples WHERE source_id IN ('src-u-old','src-u-new')").all()).results;
 assert.deepEqual(winner.map(row=>row.source_id),['src-u-new']);
 assert.equal((await db.prepare('SELECT score FROM sample_charts WHERE sample_key=? AND song_id=? AND difficulty=3').bind(winner[0].sample_key,songChart.id).first())?.score,1007000);

 console.log('PASS v153-leaderboard-dedupe: duplicate player bindings collapse to the most recently synced source across op/rating/character/song/admin boards, Fish casing variants, and community sample auto-reconciliation.');
}finally{
 db.close();
}
