import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import worker from '../worker/index.js';
import {localDB} from '../scripts/local-db.mjs';

// Use the challenge reader without adding a Worker export.
const playlog=readFileSync(new URL('../src/playlog-server.js',import.meta.url),'utf8');
const readChallengePlaylogsAfterStart=new Function(playlog+'\nreturn readChallengePlaylogsAfterStart;')();
const base='https://history-trust.test',historyPath='/api/import/history',filePath='/api/import/file';
const minute=60000,day=1440*minute,chart=1091,otherChart=76,difficulty=3;
const overallTypes=['rating','op','op&sort=pct','character'];
const sourcePath=id=>'/api/sources/'+id;
const score=(id=chart,value=1008000)=>({id,level_index:difficulty,score:value,full_combo:'fullcombo'});
const file=(scores,extra={})=>({format:'json',region:'cn',name:'fixture-file',scores,...extra});

function historyBody(mode,at,row,archive,server='cn'){
 return {mode,fileName:'fixture.csv',shift:0,history:{
  format:server==='cn'?'lxns':'chusan',server,zone:'fixed',lastPlay:at,
  plays:{t:[at],id:[row.id],lv:[row.level_index],sc:[row.score],fc:[1],ch:[0],cl:[2],tr:[1],nr:[1]},
  marks:{t:[],id:[],lv:[],sc:[],fc:[],ch:[]},counts:{[row.id+':'+row.level_index]:1},names:{[row.id]:'fixture-song'}
 },...(archive?{archive}:{})};
}

let caseNumber=0;
function trustCase(name,check){
 // Distinct time periods keep the Worker's in-memory snapshots independent of other databases.
 const start=Date.UTC(2026,11,30,4)+caseNumber++*7*day;
 return test(name,async()=>{
  const DB=localDB(),env={DB,DATA_KEY:'73'.repeat(32),LXNS_CATALOG_VERSION:'24000'};
  const realNow=Date.now,realFetch=globalThis.fetch;
  let now=start;
  Date.now=()=>now;
  globalThis.fetch=async()=>{throw new Error('UNEXPECTED_FETCH');};
  async function request(cookie,path,method='GET',body,status=200){
   const jobs=[];
   const response=await worker.fetch(new Request(base+path,{
    method,headers:{Origin:base,Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify(body)
   }),env,{waitUntil:job=>jobs.push(job)});
   while(jobs.length)await Promise.all(jobs.splice(0));
   const data=await response.json();
   assert.equal(response.status,status,method+' '+path+' '+JSON.stringify(data).slice(0,350));
   return {response,data};
  }
  async function register(username='trust_player'){
   const {response,data}=await request('','/api/auth/register','POST',{username,password:'fixture-password'},201);
   const cookie=response.headers.get('Set-Cookie').split(';')[0];
   return {...data.user,call:async(...args)=>(await request(cookie,...args)).data};
  }
  // The API reports the boundary for both hourly overall and daily song snapshots.
  const refresh=(...boards)=>{now=Math.max(now,...boards.map(board=>board.nextRefreshAt))+1;};
  try{await check({DB,env,register,refresh});}
  finally{Date.now=realNow;globalThis.fetch=realFetch;DB.close();}
 });
}

async function seedSync(DB,user,scores=[],sourceId='fixture-sync',account='950000000001'){
 const syncedAt=Date.now(),player={name:'fixture-synced',rating:16.25,character:{id:480,name:'fixture-character',level:42}};
 const summary={player:{...player,characterId:480,characterName:player.character.name,characterLevel:42},
  cnRating:16.25,cnOp:90000,cnOpMax:120000,synced:{op:90000,opPct:91},partial:false};
 await DB.prepare(`INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,summary_meta,synced_at)
  VALUES(?,?,'lxns','oauth',?,'',?,?,?)`)
  .bind(sourceId,user.id,account,JSON.stringify({player,scores,partial:false,recents:[]}),JSON.stringify(summary),syncedAt).run();
 await DB.prepare('UPDATE users SET active_source_id=? WHERE id=?').bind(sourceId,user.id).run();
 for(const row of scores){
  await DB.prepare('INSERT INTO leaderboard_charts107(source_id,song_id,difficulty,score,lamp) VALUES(?,?,?,?,?)')
   .bind(sourceId,row.id,row.level_index,row.score,row.full_combo).run();
 }
 await DB.prepare('INSERT INTO leaderboard_indexed107(source_id,synced_at) VALUES(?,?)').bind(sourceId,syncedAt).run();
 return sourceId;
}

async function addSyncedPlay(DB,user,sourceId,row,at){
 await DB.prepare(`INSERT INTO source_playlogs(user_id,source_id,provider,song_id,level_index,score,full_combo,clear,
  play_time,played_at_ms,time_precision,dedup_key,created_at) VALUES(?,?,'lxns',?,?,?,?,'clear',?,?,'exact',?,?)`)
  .bind(user.id,sourceId,row.id,row.level_index,row.score,row.full_combo,new Date(at).toISOString(),at,'fixture:'+at,Date.now()).run();
}

async function startChallenge(DB,call){
 await call('/api/challenges');
 const startsAt=Date.now()-2*minute,endsAt=Date.now()+7*day;
 const songs=[{id:chart,difficulty,minScore:1007500,minLamp:'fullcombo'}];
 const tiers=[{id:'fixture-tier',name:'fixture-tier',reward:'fixture-reward',minTotalScore:1007500}];
 await DB.prepare(`INSERT INTO dev_challenges(id,title,songs_json,tiers_json,starts_at,ends_at,created_at,updated_at)
  VALUES('fixture-challenge','fixture-challenge',?,?,?,?,?,?)`)
  .bind(JSON.stringify(songs),JSON.stringify(tiers),startsAt,endsAt,startsAt,startsAt).run();
 return {startsAt,endsAt,playedAt:startsAt+minute};
}

async function challengeProgress(call){
 const {challenges,summary,loggedIn}=await call('/api/challenges');
 assert.equal(loggedIn,true);
 const challenge=challenges.find(item=>item.id==='fixture-challenge');
 assert.ok(challenge,'MISSING_FIXTURE_CHALLENGE');
 const {status,myCompletion,myGrants,mySubmissions,clearCount}=challenge;
 return {status,myCompletion,myGrants,mySubmissions,clearCount,clearedByMe:summary.clearedByMe};
}

async function assertNoChallengeProgress(call,before){
 assert.deepEqual((await call('/api/challenges/check','POST')).completedChallenges,[]);
 assert.deepEqual(await challengeProgress(call),before);
}

async function songBoard(call,id=chart){
 const board=await call(`/api/leaderboard?type=song&songId=${id}&difficulty=${difficulty}`);
 assert.deepEqual([board.song.id,board.difficulty],[id,difficulty]);
 return board;
}

function ownRow(board){
 const row=board.rows.find(entry=>entry.isMe);
 assert.deepEqual(row,board.myStatus.entry,board.type);
 assert.equal(Boolean(row),board.myStatus.status==='ranked',board.type);
 return row;
}

const overallBoards=call=>Promise.all(overallTypes.map(type=>call('/api/leaderboard?type='+type)));
const sampleRows=async(DB,user)=>(await DB.prepare('SELECT * FROM samples WHERE user_id=? ORDER BY sample_key').bind(user.id).all()).results;
const eligibility=async(DB,id)=>({...await DB.prepare('SELECT provider,sample_eligible FROM sources WHERE id=?').bind(id).first()});

for(const mode of ['history','profile']){
 await trustCase(mode+' import earns no challenge progress',async({DB,env,register})=>{
  const user=await register(),{call}=user;
  const {startsAt,endsAt,playedAt}=await startChallenge(DB,call);
  const before=await challengeProgress(call),row=score();
  assert.equal(before.status,'active');
  assert.equal(before.myCompletion,null);
  const syncedId=mode==='history'?await seedSync(DB,user):null;
  const saved=await call(historyPath,'POST',historyBody(mode,playedAt,row,mode==='profile'?file([row]):undefined));
  const sourceId=syncedId||saved.source.sourceId;
  const {items}=await call(sourcePath(sourceId)+'/recents');
  assert.deepEqual(items.map(r=>[r.id,r.level_index,r.score,r.played_at_ms,r.source_file]),
   [[row.id,row.level_index,row.score,playedAt,true]]);
  assert.deepEqual(await readChallengePlaylogsAfterStart(env,sourceId,startsAt,endsAt),[]);
  await assertNoChallengeProgress(call,before);

  // Prove the same play clears the same active challenge as synchronized evidence.
  const controlId=syncedId||await seedSync(DB,user);
  await addSyncedPlay(DB,user,controlId,row,playedAt);
  const [trusted]=await readChallengePlaylogsAfterStart(env,controlId,startsAt,endsAt);
  assert.deepEqual([trusted.id,trusted.level_index,trusted.score,trusted.played_at_ms],[row.id,row.level_index,row.score,playedAt]);
  assert.equal((await call('/api/challenges/check','POST')).completedChallenges.length,1);
  assert.equal((await challengeProgress(call)).myCompletion.totalScore,row.score);
 });
}

await trustCase('kept plays earn no challenge progress and no song rank',async({DB,env,register,refresh})=>{
 const user=await register(),{call}=user,row=score();
 const {startsAt,endsAt,playedAt}=await startChallenge(DB,call);
 const progress=await challengeProgress(call),id=await seedSync(DB,user,[row]);
 await addSyncedPlay(DB,user,id,row,playedAt);
 assert.equal((await readChallengePlaylogsAfterStart(env,id,startsAt,endsAt))[0]?.score,row.score);
 const before=await songBoard(call);
 assert.equal(ownRow(before)?.score,row.score);
 assert.equal((await call(sourcePath(id),'DELETE')).kept,1);
 const {imports}=await call(historyPath);
 assert.deepEqual(imports.map(({kind,plays})=>[kind,plays]),[['kept',1]]);

 const replacement=await seedSync(DB,user,[],'fixture-replacement','950000000002');
 const {items}=await call(sourcePath(replacement)+'/recents');
 assert.deepEqual(items.map(r=>[r.score,r.played_at_ms]),[[row.score,playedAt]]);
 for(const sourceId of [id,replacement])assert.deepEqual(await readChallengePlaylogsAfterStart(env,sourceId,startsAt,endsAt),[]);
 await assertNoChallengeProgress(call,progress);
 refresh(before);
 assert.equal(ownRow(await songBoard(call)),undefined);
});

await trustCase('profile imports leave all four overall boards unchanged',async({DB,register,refresh})=>{
 const synced=await register('trust_synced'),imported=await register('trust_imported');
 await seedSync(DB,synced,[score(chart,1005000)]);
 const before=await overallBoards(synced.call);
 before.forEach((board,i)=>assert.equal(ownRow(board)?.sourceOrigin,'lxns',overallTypes[i]));
 const high=score(chart,1010000),archive=file([high],{player:{rating:20,over_power:250000,over_power_progress:100,
  character:{id:480,name:'fixture-imported',level:200}}});
 const at=Date.now()-minute;
 await imported.call(historyPath,'POST',historyBody('profile',at,high,archive));
 await synced.call(historyPath,'POST',historyBody('profile',at,high,archive,'jp'));
 refresh(...before);
 const after=await overallBoards(synced.call),other=await overallBoards(imported.call);
 for(const [i,type] of overallTypes.entries()){
  assert.deepEqual(ownRow(after[i]),ownRow(before[i]),type);
  assert.equal(ownRow(other[i]),undefined,type);
  assert.equal(after[i].totalEligible,before[i].totalEligible,type);
 }
});

await trustCase('history, profile and new archive imports do not create sample rows',async({DB,register})=>{
 const user=await register(),{call}=user,row=score();
 const before=await sampleRows(DB,user);
 assert.deepEqual(before,[]);
 await call(historyPath,'POST',historyBody('history',Date.now()-2*minute,row));
 assert.deepEqual(await sampleRows(DB,user),before);
 const {source}=await call(historyPath,'POST',historyBody('profile',Date.now()-minute,row,file([row])));
 assert.deepEqual(await eligibility(DB,source.sourceId),{provider:'json',sample_eligible:0});
 assert.deepEqual(await sampleRows(DB,user),before);
 const archived=await call(historyPath,'POST',historyBody('archive',Date.now()-minute,row,file([row])));
 assert.deepEqual(await eligibility(DB,archived.source.sourceId),{provider:'json',sample_eligible:0});
 assert.deepEqual(await sampleRows(DB,user),before);
});

await trustCase('imports preserve existing synchronized samples',async({DB,register})=>{
 const user=await register(),{call}=user,row=score();
 const sourceId=await seedSync(DB,user,[score(chart,1000000)]);
 assert.equal((await call('/api/account/active-source','POST',{sourceId})).sampleResult.ok,true);
 const before=await sampleRows(DB,user),at=Date.now()-minute;
 assert.equal(before.length,1);
 await call(historyPath,'POST',historyBody('history',at,row));
 assert.deepEqual(await sampleRows(DB,user),before);
 const {source}=await call(historyPath,'POST',historyBody('profile',at,row,file([row]),'jp'));
 assert.deepEqual(await eligibility(DB,source.sourceId),{provider:'json',sample_eligible:0});
 assert.deepEqual(await sampleRows(DB,user),before);
});

await trustCase('archiving into a legacy JSON profile keeps its eligibility',async({DB,register})=>{
 const user=await register(),{call}=user,row=score();
 const legacy=await call(filePath,'POST',file([score(chart,1000000)]));
 const {sourceId,meta}=legacy,eligible=await eligibility(DB,sourceId);
 assert.deepEqual(eligible,{provider:'json',sample_eligible:1});
 const before=await sampleRows(DB,user);
 assert.equal(before.length,1);
 assert.equal(before[0].source_id,sourceId);
 const {source}=await call(historyPath,'POST',historyBody('archive',Date.now()-minute,row,
  file([row],{sourceId,expectedRevision:meta.importRevision})));
 assert.equal(source.sourceId,sourceId);
 assert.equal(source.scores[0].score,row.score);
 assert.deepEqual(await eligibility(DB,sourceId),eligible);
 // Its sample follows the profile, as after any other update from a file.
 assert.deepEqual((await sampleRows(DB,user)).map(r=>r.source_id),[sourceId]);
});

for(const mode of ['history','profile']){
 await trustCase(mode+' import enters the song board and undo removes it',async({DB,register,refresh})=>{
  const user=await register(),{call}=user,row=score();
  if(mode==='history')await seedSync(DB,user,[score(otherChart)]);
  const before=await songBoard(call);
  assert.equal(ownRow(before),undefined);
  const {importId}=await call(historyPath,'POST',historyBody(mode,Date.now()-minute,row,mode==='profile'?file([row]):undefined));
  refresh(before);
  const after=await songBoard(call),entry=ownRow(after);
  assert.ok(entry,'MISSING_IMPORTED_SONG_ENTRY');
  assert.deepEqual([entry.score,entry.sourceFile,entry.sourceServer],[row.score,true,'cn']);
  await call(historyPath+'/'+importId,'DELETE');
  refresh(after);
  assert.equal(ownRow(await songBoard(call)),undefined);
 });
}

await trustCase('history without any bound source stays off the song board',async({register})=>{
 const {call}=await register(),row=score(),at=Date.now()-minute;
 await call(historyPath,'POST',historyBody('history',at,row));
 assert.equal(ownRow(await songBoard(call)),undefined);
});

for(const first of [0,1]){
 await trustCase('imports into a legacy archive can each be taken back, starting with number '+(first+1),async({register})=>{
  const {call}=await register(),old=[score(chart,1000000),score(otherChart,1000000)];
  const {sourceId}=await call(filePath,'POST',file(old)),ids=[];
  const held=async()=>{const source=await call(sourcePath(sourceId));return {source,scores:[chart,otherChart].map(id=>source.scores.find(r=>r.id===id).score)};};
  for(const [i,id] of [chart,otherChart].entries()){
   const {source}=await held(),row=score(id,1005000+i);
   ids.push((await call(historyPath,'POST',historyBody('archive',Date.now()-(9-i)*minute,row,file([row],{sourceId,expectedRevision:source.meta.importRevision})))).importId);
  }
  assert.deepEqual((await held()).scores,[1005000,1005001]);
  await call(historyPath+'/'+ids[first],'DELETE');
  assert.deepEqual((await held()).scores,first?[1005000,1000000]:[1000000,1005001]);
  await call(historyPath+'/'+ids[1-first],'DELETE');
  assert.deepEqual((await held()).scores,[1000000,1000000]);
 });
}

await trustCase('an ordinary update does not make an imported profile eligible',async({DB,register})=>{
 const user=await register(),{call}=user,row=score();
 const {source}=await call(historyPath,'POST',historyBody('profile',Date.now()-minute,row,file([row])));
 await call(filePath,'POST',file([score(otherChart)],{sourceId:source.sourceId,expectedRevision:source.meta.importRevision}));
 assert.deepEqual(await eligibility(DB,source.sourceId),{provider:'json',sample_eligible:0});
 assert.deepEqual(await sampleRows(DB,user),[]);
});

await trustCase('higher synchronized scores win over history and profile imports',async({DB,register})=>{
 const user=await register(),{call}=user,higher=1009000;
 await seedSync(DB,user,[score(chart,higher),score(otherChart,higher)]);
 const history=score(),profile=score(otherChart),at=Date.now()-minute;
 await call(historyPath,'POST',historyBody('history',at,history));
 await call(historyPath,'POST',historyBody('profile',at,profile,file([profile]),'jp'));
 for(const id of [chart,otherChart]){
  const entry=ownRow(await songBoard(call,id));
  assert.ok(entry,'MISSING_SYNCED_SONG_ENTRY '+id);
  assert.deepEqual([entry.score,entry.sourceOrigin,entry.sourceFile,entry.sourceServer],[higher,'lxns',undefined,undefined]);
 }
});

await trustCase('manual scores never enter song or overall boards',async({DB,register,refresh})=>{
 const user=await register(),{call}=user,row=score();
 await seedSync(DB,user,[score(otherChart)]);
 const before=await overallBoards(call);
 for(const board of before)assert.equal(ownRow(board)?.sourceOrigin,'lxns',board.type);
 const {scores}=await call('/api/manual-scores','POST',row);
 assert.equal(scores[0]?.score,row.score);
 refresh(...before);
 assert.equal(ownRow(await songBoard(call)),undefined);
 const after=await overallBoards(call);
 overallTypes.forEach((type,i)=>assert.deepEqual(ownRow(after[i]),ownRow(before[i]),type));
});

await trustCase('score corrections leave song and overall entries unchanged',async({DB,register,refresh})=>{
 const user=await register(),{call}=user,row=score(chart,1000000);
 const id=await seedSync(DB,user,[row]);
 const song=await songBoard(call),overall=await overallBoards(call);
 assert.equal(ownRow(song)?.score,row.score);
 for(const board of overall)assert.equal(ownRow(board)?.sourceOrigin,'lxns',board.type);
 const {scoreOverrides}=await call(`${sourcePath(id)}/scores/${chart}/${difficulty}`,'PATCH',
  {score:1010000,expectedRevision:0});
 assert.equal(scoreOverrides[chart+':'+difficulty]?.score,1010000);
 refresh(song,...overall);
 assert.deepEqual(ownRow(await songBoard(call)),ownRow(song));
 const after=await overallBoards(call);
 overallTypes.forEach((type,i)=>assert.deepEqual(ownRow(after[i]),ownRow(overall[i]),type));
});

for(const path of [filePath,historyPath]){
 await trustCase(path+' indexes only unentered file scores and keeps the winning score flag',async({register,refresh})=>{
  const {call}=await register();
  const importScores=async(scores,extra)=>{
   const archive=file(scores,extra);
   if(path===filePath)return call(path,'POST',archive);
   const {source}=await call(path,'POST',historyBody('archive',Date.now()-minute,scores[0],archive));
   return source;
  };
  const initial=await importScores([{...score(chart,1000000),entered:true},score(otherChart,1000000)]);
  assert.equal(initial.scores.find(r=>r.id===chart)?.entered,true);
  const excluded=await songBoard(call),included=await songBoard(call,otherChart),overall=await overallBoards(call);
  assert.equal(ownRow(excluded),undefined);
  assert.equal(ownRow(included)?.score,1000000);
  for(const board of overall)assert.equal(ownRow(board),undefined,board.type);

  refresh(excluded,included,...overall);
  const updated=await importScores([score(chart,1005000),{...score(otherChart,1005000),entered:true}],
   {sourceId:initial.sourceId,expectedRevision:initial.meta.importRevision});
  const higher=updated.scores.find(r=>r.id===chart),higherEntered=updated.scores.find(r=>r.id===otherChart);
  assert.equal(higher.score,1005000);
  assert.equal(Object.hasOwn(higher,'entered'),false);
  assert.deepEqual([higherEntered.score,higherEntered.entered],[1005000,true]);
  const nowIncluded=await songBoard(call),nowExcluded=await songBoard(call,otherChart);
  assert.equal(ownRow(nowIncluded)?.score,1005000);
  assert.equal(ownRow(nowExcluded),undefined);
  const afterOverall=await overallBoards(call);
  for(const board of afterOverall)assert.equal(ownRow(board),undefined,board.type);

  refresh(nowIncluded,nowExcluded,...afterOverall);
  const retried=await importScores([{...score(chart,1000000),entered:true},score(otherChart,1000000)],
   {sourceId:initial.sourceId,expectedRevision:updated.meta.importRevision});
  const kept=retried.scores.find(r=>r.id===chart),keptEntered=retried.scores.find(r=>r.id===otherChart);
  assert.equal(kept.score,1005000);
  assert.equal(Object.hasOwn(kept,'entered'),false);
  assert.deepEqual([keptEntered.score,keptEntered.entered],[1005000,true]);
 });
}

await trustCase('history imports and archive targets are scoped to their owner',async({register})=>{
 const owner=await register('trust_owner'),other=await register('trust_other'),row=score();
 const at=Date.now()-2*minute;
 const {source,importId}=await owner.call(historyPath,'POST',historyBody('archive',at,row,file([row])));
 const path=historyPath+'/'+importId,sourceUrl=sourcePath(source.sourceId),before=await owner.call(historyPath);
 assert.deepEqual(before.imports.map(r=>r.id),[importId]);
 const ownPlays=await owner.call(sourceUrl+'/recents');
 assert.equal(ownPlays.items[0]?.score,row.score);
 assert.deepEqual(await other.call(historyPath),{imports:[],sources:{}});
 await other.call(path,'GET',undefined,404);
 await other.call(sourceUrl+'/recents','GET',undefined,404);
 await other.call(path,'DELETE',undefined,404);

 const next=score(chart,1009000),target=file([next],{sourceId:source.sourceId,expectedRevision:source.meta.importRevision});
 const update=historyBody('archive',at+minute,next,target);
 await other.call(historyPath,'POST',update,404);
 assert.deepEqual(await other.call(historyPath),{imports:[],sources:{}});
 assert.deepEqual(await owner.call(historyPath),before);
 assert.deepEqual(await owner.call(sourceUrl+'/recents'),ownPlays);
 assert.equal((await owner.call(historyPath,'POST',update)).source.sourceId,source.sourceId);
});
