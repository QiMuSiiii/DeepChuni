import assert from 'node:assert/strict';
import path from 'node:path';
import os from 'node:os';
import {mkdtempSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import cfApp from '../deploy/cloudflare/app.mjs';
import {adminConsole} from '../deploy/cloudflare/admin-console.mjs';
import {localDB} from '../scripts/local-db.mjs';
import {jacketAssets90} from '../scripts/jacket-assets90.mjs';
import {localImageBucket100} from '../scripts/social-bucket100.mjs';

const tmpDir=mkdtempSync(path.join(os.tmpdir(),'dc-ch-rereview-'));
const TINY_PNG_B64='iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFElEQVR4nGP8z8DwnwEImBigAAIAJAICAnR2qS4AAAAASUVORK5CYII=';
const publicDir=fileURLToPath(new URL('../deploy/cloudflare/public',import.meta.url));
const TEST_ASSETS={
 async fetch(req){
  const u=new URL(req.url);
  if(u.pathname.startsWith('/_bundled/')||u.pathname==='/index.html'||u.pathname==='/app.js'||u.pathname==='/app.css'){
   try{return new Response(await readFile(path.join(publicDir,u.pathname.replace(/^\//,''))),{status:200});}catch{}
  }
  return jacketAssets90(new URL('../src/assets/jackets90/',import.meta.url)).fetch(req);
 }
};

function makeEnv(name){
 const DB=localDB(path.join(tmpDir,name+'.sqlite'));
 return {
  DB,
  env:{
   DB,
   SOCIAL_IMAGES:localImageBucket100(path.join(tmpDir,name+'-r2')),
   ASSETS:TEST_ASSETS,
   DATA_KEY:'67'.repeat(32),
   ADMIN_TOKEN:'dev-admin-test-token-24chars-min-9999',
   ENVIRONMENT:'production'
  }
 };
}

async function routeFetch(request,env){
 const u=new URL(request.url);
 if(u.pathname==='/admin'||u.pathname.startsWith('/admin/')||u.pathname.startsWith('/api/admin/')){
  const res=await adminConsole(request,env,{waitUntil(){},passThroughOnException(){}});
  if(res)return res;
 }
 return cfApp.fetch(request,env,{waitUntil(){},passThroughOnException(){}});
}

async function req(env,method,reqPath,{body,cookie}={}){
 const h=new Headers({Origin:'https://dev.deepchuni.xyz'});
 if(cookie)h.set('Cookie',cookie);
 let payload;
 if(body!==undefined){
  h.set('Content-Type','application/json');
  payload=JSON.stringify(body);
 }
 const response=await routeFetch(new Request('https://dev.deepchuni.xyz'+reqPath,{method,headers:h,body:payload}),env);
 const text=await response.text();
 let json=null;
 try{json=JSON.parse(text);}catch{}
 return {status:response.status,text,json,cookie:(response.headers.get('set-cookie')||'').split(';')[0]||''};
}

async function registerUser(env,username){
 const r=await req(env,'POST','/api/auth/register',{body:{username,password:'TestPass1234!',displayName:username}});
 assert.ok([200,201].includes(r.status),'register '+username+' failed: '+r.text);
 const me=await req(env,'GET','/api/session',{cookie:r.cookie});
 return {user:me.json.user,cookie:r.cookie};
}

async function adminLogin(env){
 const r=await req(env,'POST','/api/admin/console/login',{body:{token:env.ADMIN_TOKEN}});
 assert.equal(r.status,200,'admin login failed: '+r.text);
 return r.cookie;
}

async function uploadAndSubmit(env,player,challengeId,targetTierId,note){
 const proof=await req(env,'POST','/api/challenges/proof-image',{
  cookie:player.cookie,
  body:{data:TINY_PNG_B64,mime:'image/png',thumbnail:TINY_PNG_B64,thumbMime:'image/png',sourceSize:120}
 });
 assert.ok([200,201].includes(proof.status),'proof upload failed: '+proof.text);
 const sub=await req(env,'POST',`/api/challenges/${challengeId}/submissions`,{
  cookie:player.cookie,
  body:{targetTierId,note,imageIds:[proof.json.id]}
 });
 assert.ok([200,201].includes(sub.status),'submission failed: '+sub.text);
 return sub.json.submission.id;
}

const {DB,env}=makeEnv('main');
const adminCookie=await adminLogin(env);
const alice=await registerUser(env,'alice_rereview');
const bob=await registerUser(env,'bob_rereview');
const carol=await registerUser(env,'carol_rereview');

const created=await req(env,'POST','/api/admin/console/challenges',{
 cookie:adminCookie,
 body:{
  title:'复核录分课题',
  pickCount:3,
  songs:[{id:7,difficulty:3},{id:33,difficulty:3},{id:61,difficulty:3}],
  tiers:[
   {id:'t_base',name:'达标档',minTotalScore:3000000,currencyAmount:10,reward:'达标奖励'},
   {id:'t_high',name:'高分档',minTotalScore:3020000,currencyAmount:20,reward:'高分奖励'}
  ],
  status:'active'
 }
});
assert.equal(created.status,201,created.text);
const ch=created.json.challenge;
const other=await req(env,'POST','/api/admin/console/challenges',{
 cookie:adminCookie,
 body:{
  title:'另一期不受影响',
  pickCount:1,
  songs:[{id:7,difficulty:3}],
  tiers:[{id:'solo',name:'单曲档',currencyAmount:1,reward:'单曲奖励'}],
  status:'active'
 }
});
assert.equal(other.status,201,other.text);
const otherId=other.json.challenge.id;

const maxScore=3*1010000;
const aliceSub=await uploadAndSubmit(env,alice,ch.id,'t_high','Alice 申请高分档');
const bobSub=await uploadAndSubmit(env,bob,ch.id,'t_base','Bob 申请达标档');
const carolSub=await uploadAndSubmit(env,carol,ch.id,'t_high','Carol 先驳回');

for(const bad of [1.5,-1,'12abc',true,maxScore+1]){
 const r=await req(env,'POST',`/api/admin/console/challenges/submissions/${aliceSub}/review`,{
  cookie:adminCookie,body:{action:'approve',tierIds:['t_base','t_high'],totalScore:bad}
 });
 assert.equal(r.status,400,'invalid totalScore must be rejected: '+JSON.stringify(bad)+' '+r.text);
}

const pendingList=await req(env,'GET','/api/admin/console/challenges?status=pending',{cookie:adminCookie});
assert.equal(pendingList.status,200);
assert.equal(pendingList.json.submissions.find(s=>s.id===aliceSub)?.maxTotalScore,maxScore);

const approveAlice=await req(env,'POST',`/api/admin/console/challenges/submissions/${aliceSub}/review`,{
 cookie:adminCookie,
 body:{action:'approve',tierIds:['t_base','t_high'],reviewNote:'录分通过',totalScore:3024000}
});
assert.equal(approveAlice.status,200,approveAlice.text);
assert.equal(approveAlice.json.totalScore,3024000);
const aliceComp=await DB.prepare('SELECT total_score,best_score FROM dev_challenge_completions WHERE challenge_id=? AND user_id=?').bind(ch.id,alice.user.id).first();
assert.equal(aliceComp.total_score,3024000);
assert.equal(aliceComp.best_score,3024000);

const approveBob=await req(env,'POST',`/api/admin/console/challenges/submissions/${bobSub}/review`,{
 cookie:adminCookie,
 body:{action:'approve',tierIds:['t_base'],reviewNote:'Bob 通过',totalScore:3006000}
});
assert.equal(approveBob.status,200,approveBob.text);

let wall=await req(env,'GET',`/api/challenges/${ch.id}/clear-wall`);
assert.equal(wall.status,200);
assert.deepEqual(wall.json.entries.map(e=>e.bestScore),[3024000,3006000],'Clear wall must rank by recorded total score');

const rejectCarol=await req(env,'POST',`/api/admin/console/challenges/submissions/${carolSub}/review`,{
 cookie:adminCookie,body:{action:'reject',reviewNote:'截图不清',totalScore:3010000}
});
assert.equal(rejectCarol.status,200,rejectCarol.text);

const approvedList=await req(env,'GET','/api/admin/console/challenges/submissions?status=approved',{cookie:adminCookie});
const aliceRow=approvedList.json.submissions.find(s=>s.id===aliceSub);
assert.equal(aliceRow.totalScore,3024000);
assert.deepEqual(aliceRow.grantedTierIds.sort(),['t_base','t_high']);
assert.equal(aliceRow.reviewedBy,'admin');
assert.ok(aliceRow.reviewedAt);

const otherSub=await uploadAndSubmit(env,alice,otherId,'solo','另一课题');
const otherApprove=await req(env,'POST',`/api/admin/console/challenges/submissions/${otherSub}/review`,{
 cookie:adminCookie,body:{action:'approve',tierIds:['solo'],totalScore:1008000}
});
assert.equal(otherApprove.status,200,otherApprove.text);

const lower=await req(env,'POST',`/api/admin/console/challenges/submissions/${aliceSub}/review`,{
 cookie:adminCookie,
 body:{reReview:true,action:'approve',tierIds:['t_base','t_high'],reviewNote:'修正填错的分数',totalScore:3012000}
});
assert.equal(lower.status,200,lower.text);
assert.equal(lower.json.totalScore,3012000);
const aliceAfterLower=await DB.prepare('SELECT total_score,best_score FROM dev_challenge_completions WHERE challenge_id=? AND user_id=?').bind(ch.id,alice.user.id).first();
assert.equal(aliceAfterLower.total_score,3012000,'Re-review must be able to lower a mistyped score');
assert.equal(aliceAfterLower.best_score,3012000);
const otherComp=await DB.prepare('SELECT total_score,best_score FROM dev_challenge_completions WHERE challenge_id=? AND user_id=?').bind(otherId,alice.user.id).first();
assert.equal(otherComp.best_score,1008000,'Re-review must not rewrite another challenge');

wall=await req(env,'GET',`/api/challenges/${ch.id}/clear-wall`);
assert.deepEqual(wall.json.entries.map(e=>e.bestScore),[3012000,3006000]);

const uncheck=await req(env,'POST',`/api/admin/console/challenges/submissions/${aliceSub}/review`,{
 cookie:adminCookie,
 body:{reReview:true,action:'approve',tierIds:['t_base'],reviewNote:'只保留达标档',totalScore:3012000}
});
assert.equal(uncheck.status,200,uncheck.text);
assert.deepEqual(uncheck.json.revokedTierIds,['t_high']);
assert.equal(uncheck.json.rewardsRetained,true);
assert.match(uncheck.json.warnings.join(' '),/不会自动撤回/);
const aliceGrants=(await DB.prepare('SELECT tier_id FROM dev_challenge_tier_grants WHERE challenge_id=? AND user_id=?').bind(ch.id,alice.user.id).all()).results.map(r=>r.tier_id);
assert.deepEqual(aliceGrants,['t_base']);
const aliceTier=await DB.prepare('SELECT tier_id,cleared_tier_count FROM dev_challenge_completions WHERE challenge_id=? AND user_id=?').bind(ch.id,alice.user.id).first();
assert.equal(aliceTier.tier_id,'t_base');
assert.equal(aliceTier.cleared_tier_count,1);

const clearScore=await req(env,'POST',`/api/admin/console/challenges/submissions/${aliceSub}/review`,{
 cookie:adminCookie,
 body:{reReview:true,action:'approve',tierIds:['t_base'],reviewNote:'清空总分',totalScore:null}
});
assert.equal(clearScore.status,200,clearScore.text);
const aliceCleared=await DB.prepare('SELECT total_score,best_score FROM dev_challenge_completions WHERE challenge_id=? AND user_id=?').bind(ch.id,alice.user.id).first();
assert.equal(aliceCleared.total_score,null);
assert.equal(aliceCleared.best_score,null);

const rejectAlice=await req(env,'POST',`/api/admin/console/challenges/submissions/${aliceSub}/review`,{
 cookie:adminCookie,
 body:{reReview:true,action:'reject',reviewNote:'复核改为驳回',totalScore:null}
});
assert.equal(rejectAlice.status,200,rejectAlice.text);
assert.equal(rejectAlice.json.completionDeleted,true);
assert.equal(await DB.prepare('SELECT id FROM dev_challenge_completions WHERE challenge_id=? AND user_id=?').bind(ch.id,alice.user.id).first(),null);
assert.equal((await DB.prepare('SELECT COUNT(*) AS n FROM dev_challenge_tier_grants WHERE challenge_id=? AND user_id=?').bind(ch.id,alice.user.id).first()).n,0);
assert.equal((await DB.prepare('SELECT best_score FROM dev_challenge_completions WHERE challenge_id=? AND user_id=?').bind(otherId,alice.user.id).first()).best_score,1008000);

const keepReject=await req(env,'POST',`/api/admin/console/challenges/submissions/${carolSub}/review`,{
 cookie:adminCookie,
 body:{reReview:true,action:'reject',reviewNote:'维持驳回并补充原因',totalScore:3011000}
});
assert.equal(keepReject.status,200,keepReject.text);
const carolRow=(await req(env,'GET','/api/admin/console/challenges/submissions?status=rejected',{cookie:adminCookie})).json.submissions.find(s=>s.id===carolSub);
assert.equal(carolRow.reviewNote,'维持驳回并补充原因');
assert.equal(carolRow.totalScore,3011000);
assert.equal(carolRow.status,'rejected');

const approveCarol=await req(env,'POST',`/api/admin/console/challenges/submissions/${carolSub}/review`,{
 cookie:adminCookie,
 body:{reReview:true,action:'approve',tierIds:['t_base','t_high'],reviewNote:'复核改为通过',totalScore:3021000}
});
assert.equal(approveCarol.status,200,approveCarol.text);
assert.equal(approveCarol.json.status,'approved');
const carolComp=await DB.prepare('SELECT total_score,best_score,verified_by FROM dev_challenge_completions WHERE challenge_id=? AND user_id=?').bind(ch.id,carol.user.id).first();
assert.equal(carolComp.best_score,3021000);
assert.equal(carolComp.verified_by,'manual_admin');

const firstAgain=await req(env,'POST',`/api/admin/console/challenges/submissions/${bobSub}/review`,{
 cookie:adminCookie,body:{action:'approve',tierIds:['t_base'],totalScore:3006000}
});
assert.equal(firstAgain.status,409,'A second first-review without reReview must stay blocked');

const now=Date.now();
await DB.prepare(`INSERT INTO sources(id,user_id,provider,mode,payload,synced_at) VALUES(?,?,?,?,?,?)`).bind(
 'src_bob_auto',bob.user.id,'lxns','personal',JSON.stringify({
  recents:[
   {id:61,level_index:3,score:1009000,full_combo:'fullcombo',play_time:now-1000},
   {id:33,level_index:3,score:1009000,full_combo:'fullcombo',play_time:now-2000},
   {id:7,level_index:3,score:1009000,full_combo:'fullcombo',play_time:now-3000}
  ],
  meta:{authMethod:'personal'}
 }),now
).run().catch(()=>{});

const bobAutoSub=await uploadAndSubmit(env,bob,ch.id,'t_high','Bob 再交一张');
await req(env,'POST',`/api/admin/console/challenges/submissions/${bobAutoSub}/review`,{
 cookie:adminCookie,body:{action:'approve',tierIds:['t_high'],reviewNote:'补高分档',totalScore:3027000}
});
await DB.prepare(`UPDATE dev_challenge_tier_grants SET verified_by='auto_recent' WHERE challenge_id=? AND user_id=? AND tier_id='t_base'`).bind(ch.id,bob.user.id).run();
await DB.prepare(`UPDATE dev_challenge_completions SET verified_by='auto_recent' WHERE challenge_id=? AND user_id=?`).bind(ch.id,bob.user.id).run();
const bobReject=await req(env,'POST',`/api/admin/console/challenges/submissions/${bobSub}/review`,{
 cookie:adminCookie,body:{reReview:true,action:'reject',reviewNote:'只撤人工档',totalScore:3006000}
});
assert.equal(bobReject.status,200,bobReject.text);
const bobRemain=(await DB.prepare('SELECT tier_id,verified_by FROM dev_challenge_tier_grants WHERE challenge_id=? AND user_id=? ORDER BY tier_id').bind(ch.id,bob.user.id).all()).results;
assert.ok(bobRemain.some(r=>r.tier_id==='t_base'&&r.verified_by==='auto_recent'),'Recent auto grant must survive rejecting a later manual review');
assert.ok(await DB.prepare('SELECT id FROM dev_challenge_completions WHERE challenge_id=? AND user_id=?').bind(ch.id,bob.user.id).first(),'Auto completion row must remain');

const counts=await req(env,'GET','/api/admin/console/challenges?status=all',{cookie:adminCookie});
assert.equal(counts.json.submissionCounts.pending,0);
assert.ok(counts.json.submissionCounts.approved>=1);
assert.ok(counts.json.submissionCounts.rejected>=1);

DB.close();
console.log('✓ Challenge review totalScore + re-review flows, bounds, wall ranking and isolation passed');
