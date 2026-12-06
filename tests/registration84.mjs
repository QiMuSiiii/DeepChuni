import assert from 'node:assert/strict';
import worker from '../worker/index.js';
import {localDB} from '../scripts/local-db.mjs';
import {lxnsFixture79} from './lxns79-fixture.mjs';
const DB=localDB(),fixture=await lxnsFixture79(),origin='https://registration84.test',env={DB,DATA_KEY:'84'.repeat(32),LXNS_CLIENT_ID:fixture.clientId,LXNS_CLIENT_SECRET:fixture.secret,PUBLIC_ORIGIN:origin};let ip=0;
async function call(path,method='GET',input=null,cookies='',headers={}){
 const r=await worker.fetch(new Request(origin+path,{method,headers:{Origin:origin,Cookie:cookies,'CF-Connecting-IP':'qa84-'+ip++,...(input?{'Content-Type':'application/json'}:{}),...headers},...(input?{body:JSON.stringify(input)}:{})}),env);
 return {status:r.status,headers:r.headers,cookie:r.headers.get('Set-Cookie')?.split(';')[0]||'',data:r.headers.get('Content-Type')?.includes('json')?await r.json():null};
}
async function pending(subject){
 fixture.subject=subject;const start=await call('/api/oauth/lxns/start','POST',{intent:'login'});assert.equal(start.status,302);fixture.auth=new URL(start.headers.get('Location')).searchParams;
 const callback=()=>call('/oauth/lxns/callback?'+new URLSearchParams({state:fixture.auth.get('state'),code:'fixture84'}),'GET',null,start.cookie);
 const response=await callback(),ticket=new URL(response.headers.get('Location')).searchParams.get('lxnsRegister');assert.ok(ticket);assert.equal(response.cookie,'');return {ticket,flow:start.cookie,callback};
}
const counts=async()=>({users:(await DB.prepare('SELECT COUNT(*) n FROM users').first()).n,sources:(await DB.prepare('SELECT COUNT(*) n FROM sources').first()).n});
const fields={username:'newplayer84',password:'fixture-password84',displayName:'新玩家测试 · 非真实资料'};
try{
 const p=await pending('new-identity84');assert.deepEqual(await counts(),{users:0,sources:0});assert.equal(fixture.reads,0,'unregistered identity does not download records into pending state');
 const info=await call('/api/oauth/lxns/register?ticket='+p.ticket,'GET',null,p.flow);assert.equal(info.status,200);assert.ok(info.data.displayName);assert.ok(!/fixture-access|fixture-refresh|subject|credentials/.test(JSON.stringify(info.data)));
 assert.equal((await call('/api/oauth/lxns/register?ticket='+p.ticket)).status,409);
 assert.equal((await call('/api/oauth/lxns/register','POST',{...fields,ticket:p.ticket},p.flow,{Origin:'null'})).status,403);
 assert.equal((await call('/api/oauth/lxns/register','POST',{...fields,ticket:p.ticket},p.flow,{'Sec-Fetch-Site':'cross-site'})).status,403);
 assert.equal((await call('/api/oauth/lxns/register','POST',{...fields,password:'short',ticket:p.ticket},p.flow)).status,400);
 const owner=await call('/api/auth/register','POST',{username:fields.username,password:fields.password});assert.equal(owner.status,201);
 assert.equal((await call('/api/oauth/lxns/register','POST',{...fields,ticket:p.ticket},p.flow)).data.code,'USERNAME_TAKEN');
 assert.equal((await call('/api/oauth/lxns/register','POST',{...fields,username:'second84',ticket:p.ticket},owner.cookie+'; '+p.flow)).status,409);
 const exchanges=fixture.exchanges;await p.callback();assert.equal(fixture.exchanges,exchanges,'duplicate callback resumes signup without exchanging the code twice');
 // Failure in the source write must leave neither a user nor an identity/session behind.
 const originalBatch=DB.batch;DB.batch=async ops=>originalBatch([...ops,DB.prepare('INSERT INTO no_such_fixture_table(x) VALUES(1)')]);
 const failed=await call('/api/oauth/lxns/register','POST',{...fields,username:'second84',ticket:p.ticket},p.flow);assert.equal(failed.status,409);assert.deepEqual(await counts(),{users:1,sources:0});assert.equal((await DB.prepare('SELECT COUNT(*) n FROM identities').first()).n,0);DB.batch=originalBatch;
 const success=await call('/api/oauth/lxns/register','POST',{...fields,username:'second84',ticket:p.ticket},p.flow);assert.equal(success.status,201,JSON.stringify(success.data));assert.ok(success.cookie);assert.deepEqual(await counts(),{users:2,sources:1});
 const session=await call('/api/session','GET',null,success.cookie);assert.equal(session.data.user.username,'second84');assert.equal(session.data.passwordLoginEnabled,true);assert.equal(session.data.lxnsLinked,true);assert.equal(session.data.sources[0].id,success.data.sourceId);
 const source=await call('/api/sources/'+success.data.sourceId,'GET',null,success.cookie);assert.equal(source.status,200);assert.equal(source.data.scores.length,1);assert.ok(!/fixture-access|fixture-refresh/.test(JSON.stringify(source.data)));
 const repeat=await call('/api/oauth/lxns/register','POST',{...fields,ticket:p.ticket},success.cookie+'; '+p.flow);assert.equal(repeat.status,200);assert.equal(repeat.data.complete,true);assert.deepEqual(await counts(),{users:2,sources:1});
 assert.equal((await call('/api/oauth/lxns/register','POST',{...fields,ticket:p.ticket},p.flow)).status,409);
 assert.equal((await call('/api/auth/login','POST',{username:'second84',password:fields.password})).status,200);
 const done=await DB.prepare('SELECT verifier FROM external_auth_states WHERE user_id=?').bind(success.data.user.id).first();assert.ok(!done.verifier.includes('fixture-access'));
 // A linked subject still directly logs in to the same local user.
 const old=await call('/api/oauth/lxns/start','POST',{intent:'login'});fixture.auth=new URL(old.headers.get('Location')).searchParams;const logged=await call('/oauth/lxns/callback?'+new URLSearchParams({state:fixture.auth.get('state'),code:'existing84'}),'GET',null,old.cookie);assert.equal(new URL(logged.headers.get('Location')).searchParams.get('source'),success.data.sourceId);
 const other=await pending('cancel-identity84');assert.equal((await call('/api/oauth/lxns/register','DELETE',{ticket:other.ticket},other.flow)).status,200);assert.equal((await call('/api/oauth/lxns/register?ticket='+other.ticket,'GET',null,other.flow)).status,409);
 const expired=await pending('expired-identity84');await DB.prepare('UPDATE external_auth_states SET expires_at=1').run();assert.equal((await call('/api/oauth/lxns/register','POST',{...fields,ticket:expired.ticket},expired.flow)).status,409);assert.deepEqual(await counts(),{users:2,sources:1});
 console.log('PASS v84 staged registration, retry, privacy, origin, browser/account isolation, rollback, replay, cancellation, expiry and stable login');
}finally{DB.close();fixture.restore();}
