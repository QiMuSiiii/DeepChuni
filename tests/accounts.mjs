import assert from 'node:assert/strict';
import {localDB} from '../scripts/local-db.mjs';
import worker from '../worker/index.js';
const DB=localDB(),env={DB,DATA_KEY:'a'.repeat(64),LXNS_CATALOG_VERSION:'24000'};
const call=async(path,method='GET',data,session='',origin='https://test.local')=>{const r=await worker.fetch(new Request('https://test.local'+path,{method,headers:{...(method!=='GET'?{'Origin':origin,'Content-Type':'application/json'}:{}),'Cookie':session,'CF-Connecting-IP':session||'test-register'},...(data?{body:JSON.stringify(data)}:{})}),env);return {status:r.status,data:r.headers.get('Content-Type')?.includes('json')?await r.json():null,headers:r.headers,cookie:r.headers.get('Set-Cookie')?.split(';')[0]}};
let a=await call('/api/auth/register','POST',{username:'alice',password:'example-test-123',displayName:'Alice'});assert.equal(a.status,201);const alice=a.cookie;assert.ok(alice);assert.match(a.headers.get('Set-Cookie'),/HttpOnly; Secure; SameSite=Lax/);
let b=await call('/api/auth/register','POST',{username:'bob',password:'example-test-456'});const bob=b.cookie;assert.equal(b.status,201);
assert.equal((await call('/api/account','PATCH',{qq:'12345'},alice,'https://evil.local')).status,403);
assert.equal((await call('/api/account','PATCH',{qq:'12345'},alice)).status,200);
// The QQ number is set only by binding through the bot; a PATCH cannot write it.
assert.equal((await call('/api/session','GET',null,alice)).data.user.qq,null);assert.deepEqual((await call('/api/session','GET',null,alice)).data.user.qq_bot,{linked:false,qqs:[]});assert.equal((await call('/api/session','GET',null,alice)).data.user.qq_verified,0);
assert.equal((await call('/api/auth/login','POST',{username:'alice',password:'wrong'})).status,401);
assert.equal((await call('/api/sources')).status,401);
assert.equal((await call('/api/sources','POST',{mode:'personal',token:'guest-forbidden'})).status,401);
assert.equal((await call('/api/sync','POST',{mode:'personal',token:'guest-forbidden'})).status,401);
const realFetch=globalThis.fetch;let fail=false;let friend=123456;
globalThis.fetch=async url=>{if(fail)return new Response('{}',{status:503});const path=new URL(url).pathname;let data;if(path.endsWith('/bests'))data={bests:[{id:3,level_index:3,score:1009000,rating:14.65}],new_bests:[],selections:[]};else if(path.endsWith('/recents'))data=[];else if(path.endsWith('/scores'))data=[{id:3,level_index:3,score:1009000,full_combo:'alljustice'}];else data={name:'Test Player',friend_code:friend,rating:14.65,rating_possession:'silver',over_power_progress:99.5};return Response.json({success:true,data});};
let source=await call('/api/sources','POST',{mode:'personal',token:'unit-test-only-not-real'},alice);assert.equal(source.status,200);assert.ok(source.data.sourceId);const id=source.data.sourceId;assert.ok(!JSON.stringify(source.data).includes('unit-test-only-not-real'));
// A board above the verified cap is clamped down instead of rejected (src/server.js preferences PATCH).
assert.equal((await call('/api/sources/'+id+'/preferences','PATCH',{board:'rainbow',avatar:'mascot-0'},alice)).status,200);
assert.notEqual((await call('/api/sources/'+id,'GET',null,alice)).data.preferences.board,'rainbow','unearned board is clamped');
assert.equal((await call('/api/sources/'+id+'/preferences','PATCH',{board:'silver',avatar:'mascot-0',trophyId:null},alice)).status,200);
assert.equal((await call('/api/sources/'+id,'GET',null,alice)).data.preferences.avatar,'mascot-0');
const edit={board:'silver',avatar:'mascot-0',trophyId:null};
assert.equal((await call('/api/sources/'+id+'/preferences','PATCH',{...edit,opExcludedSongs:[2711,2711],opExcludedCharts:['76:4']},alice)).status,200);
const exclusions=(await call('/api/sources/'+id,'GET',null,alice)).data.preferences;
assert.deepEqual(exclusions.opExcludedSongs,[2711]);assert.deepEqual(exclusions.opExcludedCharts,['76:4']);
assert.equal((await call('/api/sources/'+id+'/preferences','PATCH',{...edit,opExcludedSongs:[99999999]},alice)).status,400);
assert.equal((await call('/api/sources/'+id+'/preferences','PATCH',{...edit,displayName:'  自定义玩家  '},alice)).data.preferences.displayName,'自定义玩家');
assert.equal((await call('/api/sources/'+id+'/preferences','PATCH',edit,alice)).data.preferences.displayName,'自定义玩家');
const renamed=await call('/api/sources/'+id,'GET',null,alice);
assert.equal(renamed.data.player.name,'Test Player');
assert.equal(renamed.data.preferences.displayName,'自定义玩家');
assert.equal((await call('/api/sources/'+id+'/preferences','PATCH',{...edit,displayName:'甲\n乙'},alice)).status,400);
assert.equal((await call('/api/sources/'+id+'/preferences','PATCH',{...edit,displayName:''},alice)).data.preferences.displayName,undefined);
assert.equal((await call('/api/sources/'+id+'/preferences','PATCH',{board:'silver',avatar:'mascot-0',avatarData:'data:image/svg+xml;base64,AAA'},alice)).status,400);
assert.equal((await call('/api/sources/'+id+'/preferences','PATCH',{board:'silver',avatar:'mascot-0',trophyId:8756},alice)).status,403);
assert.equal((await call('/api/sources/'+id+'/preferences','PATCH',{board:'none',avatar:'mascot-0'},bob)).status,404);
const stored=await DB.prepare('SELECT credentials,payload FROM sources WHERE id=?').bind(id).first();assert.ok(!stored.credentials.includes('unit-test-only-not-real'));assert.ok(!stored.payload.includes('unit-test-only-not-real'));
assert.equal((await call('/api/sources/'+id,'GET',null,bob)).status,404);
assert.equal((await call('/api/sources/'+id,'DELETE',null,bob)).status,404);
assert.equal((await call('/api/sources/'+id+'/sample','POST',{},alice)).status,200);
assert.equal((await call('/api/community')).data.sampleCount,1);assert.equal((await call('/api/community')).data.charts.length,0);
fail=true;assert.equal((await call('/api/sources/'+id+'/sync','POST',{},alice)).status,502);assert.equal((await call('/api/sources/'+id,'GET',null,alice)).data.scores[0].score,1009000);fail=false;
// Distinct user aliases of the same player cannot inflate the cohort.
source=await call('/api/sources','POST',{mode:'personal',token:'unit-test-only-not-real'},bob);assert.equal(source.status,200);
const latestId=source.data.sourceId;
assert.equal((await call('/api/community')).data.sampleCount,1);
assert.equal((await DB.prepare('SELECT source_id FROM samples').first()).source_id,latestId);
assert.equal((await call('/api/sources/'+id+'/sample','POST',{},alice)).status,409);
assert.equal((await call('/api/sources/'+latestId+'/sample','DELETE',null,bob)).status,200);assert.equal((await call('/api/community')).data.sampleCount,0);
// At least three players are required per chart, in addition to the cohort threshold.
const userId=(await call('/api/session','GET',null,alice)).data.user.id;
for(let i=0;i<6;i++){await DB.prepare('INSERT INTO samples(sample_key,user_id,source_id,version,rating_band,submitted_at) VALUES(?,?,?,?,?,?)').bind('fixture-'+i,userId,id,24000,16,Date.now()).run();if(i<5)await DB.prepare('INSERT INTO sample_charts VALUES(?,?,?,?,?,?,?)').bind('fixture-'+i,3,3,1000000+i,'ss','',1).run();if(i<2)await DB.prepare('INSERT INTO sample_charts VALUES(?,?,?,?,?,?,?)').bind('fixture-'+i,6,3,1000000+i,'ss','',0).run();}
const result=(await call('/api/community?version=24000&band=16')).data;assert.equal(result.sampleCount,6);assert.equal(result.charts.length,1);assert.equal(result.charts[0].id,3);assert.equal(result.charts[0].played,5);assert.ok(!JSON.stringify(result).includes(userId));const fallback=(await call("/api/community?version=23000")).data;assert.equal(fallback.version,24000);assert.equal(fallback.sampleCount,6);await DB.prepare("INSERT INTO samples(sample_key,user_id,source_id,version,rating_band,submitted_at) VALUES(?,?,?,?,?,?)").bind("explicit-old-version",userId,id,23000,16,Date.now()).run();const isolated=(await call("/api/community?version=23000")).data;assert.equal(isolated.sampleCount,1);assert.equal(isolated.charts.length,0);
assert.equal((await call('/api/oauth/lxns/start','GET',null,alice)).status,503);assert.equal((await call('/api/oauth/qq/start','GET',null,alice)).status,503);
const oauthEnv={...env,LXNS_CLIENT_ID:'test-client',QQ_CLIENT_ID:'123',QQ_CLIENT_SECRET:'test-key'};
const request=path=>new Request('https://test.local'+path,{headers:{Cookie:alice}});
const start=await worker.fetch(request('/api/oauth/lxns/start'),oauthEnv);assert.equal(start.status,200);assert.equal(start.headers.get('Location'),null);assert.ok((await start.text()).includes('前往落雪授权')); // Explicit native POST and scoped PKCE are covered by lxns79.mjs.
const invalid=await worker.fetch(request('/oauth/lxns/callback?state=invalid&code=bad'),oauthEnv);assert.equal(invalid.status,303);assert.ok(new URL(invalid.headers.get('Location')).searchParams.has('authError'));
assert.equal((await call('/api/account/password','POST',{oldPassword:'wrong',password:'new-test-789'},alice)).status,400);
const changed=await call('/api/account/password','POST',{oldPassword:'example-test-123',password:'new-test-789'},alice);assert.equal(changed.status,200);assert.equal((await call('/api/session','GET',null,alice)).data.user,null);assert.ok((await call('/api/session','GET',null,changed.cookie)).data.user);
assert.equal((await call('/api/auth/logout','POST',{},changed.cookie)).status,200);assert.equal((await call('/api/session','GET',null,changed.cookie)).data.user,null);
globalThis.fetch=realFetch;DB.close();console.log('Passed: registration, login, CSRF, encrypted credentials, source ownership, retained cache, deduplicated opt-in samples, per-chart privacy floor, version isolation, OAuth state/PKCE, QQ configuration, password rotation and logout.');
