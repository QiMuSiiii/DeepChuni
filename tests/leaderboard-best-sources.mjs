import assert from 'node:assert/strict';
import worker,{adminLeaderboardSnapshot115} from '../worker/index.js';
import {localDB} from '../scripts/local-db.mjs';

const DB=localDB(),env={DB,DATA_KEY:'72'.repeat(32)};
const base='https://lb-sources.test',path='/api/leaderboard/preferences';
let cookie='';
async function call(url,method='GET',data,status=200){
 const jobs=[];
 const r=await worker.fetch(new Request(base+url,{method,headers:{Origin:base,Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify(data)}),env,{waitUntil:p=>jobs.push(p)});
 const result=await r.json();
 await Promise.all(jobs);
 assert.equal(r.status,status,JSON.stringify(result));
 if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];
 return result;
}
const patch=async bestAcrossSources=>(await call(path,'PATCH',{bestAcrossSources})).leaderboard;
const revision=async()=>(await DB.prepare('SELECT revision FROM leaderboard_privacy_revision WHERE id=1').first())?.revision||0;
const snapshots=async()=>(await DB.prepare("SELECT count(*) AS n FROM leaderboard_snapshots108 WHERE cache_key LIKE 'lb:%'").first()).n;
const now=Date.now();
async function seed(uid,id,provider,fc,{op=150000,pct=100,rating=19,level=198,score=1001000,lamp='',partial=false,age=1000,priority=false}={}){
 const player={name:id,rating,characterName:'Chara-'+id,characterLevel:level,character:{name:'Chara-'+id,level}};
 const summary={player,partial,cnOp:op,cnRating:rating,cnOpMax:120000,scoreCount:1};
 if(['direct','lxns'].includes(provider)){
  summary.synced={op,opPct:pct};
  summary.cnOp=50000; // The displayed, synced metric must beat a larger computed Fish OP.
 }
 const payload={player,partial,scores:[{id:2652,level_index:3,score,full_combo:lamp}],meta:{version:24500}};
 await DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,summary_meta,synced_at) VALUES(?,?,?,?,?,'',?,?,?,?)")
  .bind(id,uid,provider,provider==='lxns'?'oauth':provider,fc,JSON.stringify(payload),JSON.stringify({quickSyncPriority:priority}),JSON.stringify(summary),now-age).run();
 await DB.prepare('INSERT INTO leaderboard_charts107(source_id,song_id,difficulty,score,lamp) VALUES(?,2652,3,?,?)').bind(id,score,lamp).run();
 await DB.prepare('INSERT INTO leaderboard_indexed107(source_id,synced_at) VALUES(?,?)').bind(id,now-age).run();
}
const song='song&songId=2652&difficulty=3';
async function check(type,name,field,value,provider){
 const board=await call('/api/leaderboard?type='+type);
 assert.equal(board.rows.length,1,type+' '+JSON.stringify(board.rows));
 const row=board.rows[0];
 assert.equal(row.name,name,type);
 assert.equal(row.sourceOrigin,provider,type);
 assert.equal(row[field],value,type+' '+field);
 assert.deepEqual(board.myStatus.entry,row);
 return board.cacheHit;
}
async function defaults(){
 await check('op','Active','op',90000,'lxns');
 await check('op&sort=pct','Active','rankOpPct',91,'lxns');
 await check('rating','Active','rating',16.25,'lxns');
 await check('character','Active','characterLevel',14,'lxns');
 await check(song,'Active','score',1005000,'lxns');
}
try{
 const {user}=await call('/api/auth/register','POST',{username:'best_sources',password:'lb-test-password'},201);
 const uid=user.id;
 await seed(uid,'Active','lxns','12345678',{op:90000,pct:91,rating:16.25,level:14,score:1005000,age:5000});
 await seed(uid,'Direct','direct','12345678',{op:114000,pct:92,rating:16.8,level:78,score:1007000,priority:true,age:6000});
 await seed(uid,'Percent','lxns','12345679',{op:98000,pct:98.76,rating:16.9,level:32,score:1006000});
 await seed(uid,'Fish','fish','fish-player',{op:87000,rating:17.25,level:42,score:1008500,lamp:'alljustice'});
 await seed(uid,'Rin','rinnet','rin-12',{score:1009000,lamp:'fullcombo'});
 await seed(uid,'Shiro','shironet','shiro-13',{score:1009000,lamp:'alljustice',age:3000});
 await seed(uid,'Mu','munet','mu-14');
 await seed(uid,'Import','json','json-1');
 await seed(uid,'Csv','csv','csv-1');
 await seed(uid,'Partial','lxns','12345680',{partial:true});
 await seed(uid,'Manual','manual','manual',{score:1010000});
 await DB.prepare("UPDATE users SET active_source_id='Active' WHERE id=?").bind(uid).run();
 // An older account sharing the Direct / LXNS identity has inflated scores on every board.
 await DB.prepare("INSERT INTO users(id,username,display_name,password_hash,password_salt,preferences_json,created_at) VALUES('other','other','Other','','','{}',1)").run();
 await seed('other','Duplicate','direct','12345678',{age:20000,score:1010000});
 assert.equal((await patch(false)).bestAcrossSources,false);
 for(const bad of [1,'true',null,{}]){
  const err=await call(path,'PATCH',{bestAcrossSources:bad},400);
  assert.match(JSON.stringify(err),/同步源取值设置无效/);
 }
 // A personal plan may start with manual scores and omit the active source.
 const order=['manual','Fish','Rin'];
 await call('/api/account/preferences','PUT',{viewSource:'Fish',personalSource:{
  sourceId:'Fish',mode:'primary_fill',sourceIds:order,plan:{mode:'primary_fill',order,enabled:order}
 }});
 assert.equal((await DB.prepare('SELECT active_source_id FROM users WHERE id=?').bind(uid).first()).active_source_id,'Active');
 const prefs=JSON.parse((await DB.prepare('SELECT preferences_json FROM users WHERE id=?').bind(uid).first()).preferences_json);
 assert.deepEqual(prefs.personalSource.sourceIds,order);
 assert.equal(prefs.qqBotSource,undefined,'web plans must not change the group leaderboard source');
 await defaults();
 assert.equal(await check(song,'Active','score',1005000,'lxns'),'memory');
 assert.ok(await snapshots()>=7);
 // A separate Worker instance has its own in-memory cache and shares only D1.
 const {default:secondWorker}=await import('../worker/index.js?second-isolate');
 const secondSong=async()=>{
  const r=await secondWorker.fetch(new Request(base+'/api/leaderboard?type='+song),env);
  assert.equal(r.status,200);
  return (await r.json()).rows[0].name;
 };
 assert.equal(await secondSong(),'Active');
 const before=await revision();
 await DB.prepare("INSERT INTO leaderboard_snapshots108 VALUES('maint:rinnet-resync-v307','zz','{}',1)").run();
 assert.equal((await patch(true)).bestAcrossSources,true);
 assert.equal(await revision(),before+1);
 assert.equal(await snapshots(),0);
 assert.ok(await DB.prepare("SELECT 1 FROM leaderboard_snapshots108 WHERE cache_key='maint:rinnet-resync-v307'").first());
 assert.equal((await call('/api/account/preferences')).preferences.leaderboard.bestAcrossSources,true);
 assert.equal(await check('op','Direct','op',114000,'direct'),'build');
 await check('op&sort=pct','Percent','rankOpPct',98.76,'lxns');
 await check('rating','Fish','rating',17.25,'fish');
 await check('character','Direct','characterLevel',78,'direct');
 await check(song,'Shiro','score',1009000,'shironet');
 assert.equal(await secondSong(),'Shiro','a warm second isolate observes the toggle');
 assert.equal((await adminLeaderboardSnapshot115('op',env)).rows.length,1);
 const count=await snapshots();
 await patch(true);
 assert.equal(await revision(),before+1);
 assert.equal(await snapshots(),count);
 await call(path,'PATCH',{bestAcrossSources:true,hideLevel:true});
 assert.equal(await snapshots(),count,'visibility changes keep score snapshots');
 assert.equal(await check(song,'Shiro','score',1009000,'shironet'),'db');
 assert.equal((await patch(false)).hideLevel,true);
 assert.equal(await secondSong(),'Active');
 await defaults();
 // A non-active, non-private source must also be considered. Exact ties keep priority order.
 await DB.prepare("UPDATE leaderboard_charts107 SET score=1009500,lamp='alljustice' WHERE source_id IN ('Fish','Percent')").run();
 await DB.prepare("UPDATE sources SET synced_at=? WHERE id='Fish'").bind(now).run();
 await patch(true);
 await check(song,'Fish','score',1009500,'fish');
 // With a private card active the default overall board falls back to quick-sync priority.
 await DB.prepare("UPDATE users SET active_source_id='Rin' WHERE id=?").bind(uid).run();
 await patch(false);
 await check('op','Direct','op',114000,'direct');
 // A Direct sync of the 日服 NET stays off the national boards and cannot displace the CN player with the same code.
 await DB.prepare("INSERT INTO users(id,username,display_name,password_hash,password_salt,preferences_json,created_at) VALUES('tokyo','tokyo','Tokyo','','','{}',1)").run();
 await seed('tokyo','Tokyo','direct','12345678',{op:116000,pct:97,rating:17.4,level:99,score:1009900,age:0});
 await DB.prepare("UPDATE sources SET summary_meta=json_set(summary_meta,'$.jsonCatalog','jp') WHERE id='Tokyo'").run();
 for(const [region,best] of [['jp',true],['jp',false],['intl',true],['intl',false]]){
  await DB.prepare("UPDATE sources SET summary_meta=json_set(summary_meta,'$.jsonCatalog',?) WHERE id='Tokyo'").bind(region).run();
  await patch(!best);await patch(best);
  await check('op','Direct','op',114000,'direct');
  await check('rating',best?'Fish':'Direct','rating',best?17.25:16.8,best?'fish':'direct');
  await check('character','Direct','characterLevel',78,'direct');
 }
 await DB.prepare("DELETE FROM sources WHERE id='Tokyo'").run();
 await check(song,'Rin','score',1009000,'rinnet');
 await DB.prepare("UPDATE users SET active_source_id='Active' WHERE id=?").bind(uid).run();
 await patch(true);
 // A different account now owns the newest full copy. Only the remaining identities compete.
 await DB.prepare("UPDATE sources SET synced_at=? WHERE id='Duplicate'").bind(now+5000).run();
 await patch(false);
 await patch(true);
 for(const type of ['op','op&sort=pct','rating','character',song]){
  const board=await call('/api/leaderboard?type='+type);
  assert.equal(board.rows.length,2,type);
  assert.equal(board.rows[0].name,'Duplicate',type);
  assert.ok(!board.rows.some(row=>['Direct','Active'].includes(row.name)),type);
  assert.equal(board.rows.filter(row=>row.isMe).length,1);
 }
 console.log('PASS leaderboard best sources: both toggle directions, cache, metrics, lamps, exclusions and cross-account ownership.');
}finally{DB.close();}
