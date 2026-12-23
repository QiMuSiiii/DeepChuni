// Regression tests for the account-takeover, token-forgery and clickjacking fixes (audit W-S1, W-S2, W-S5).
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {localDB} from '../scripts/local-db.mjs';
import worker from '../deploy/cloudflare/entry.mjs';

const base='https://auth-hardening.test';
const DB=localDB();
const env={DB,DATA_KEY:'ab'.repeat(32),ASSETS:{fetch:async()=>new Response('<!doctype html><title>shell</title>',{headers:{'Content-Type':'text/html'}})}};
async function call(path,{method='GET',data,cookie='',headers={},useEnv=env}={}){
 const r=await worker.fetch(new Request(base+path,{method,headers:{Cookie:cookie,...(method!=='GET'?{Origin:base,'Content-Type':'application/json'}:{}),...headers},...(data?{body:JSON.stringify(data)}:{})}),useEnv);
 const type=r.headers.get('Content-Type')||'';
 return {status:r.status,headers:r.headers,data:type.includes('json')?await r.json():null,cookie:r.headers.get('Set-Cookie')?.split(';')[0]||''};
}
const b64url=s=>Buffer.from(s).toString('base64url');
const forge=(prefix,context,secret,payload)=>{const p=b64url(JSON.stringify(payload));return prefix+p+'.'+createHmac('sha256',context+':'+secret).update(p).digest('base64url');};

try{
 // W-S1: reset-password accepts only the original password.
 const victim=await call('/api/auth/register',{method:'POST',data:{username:'victim01',password:'victim original pw'}});
 assert.equal(victim.status,201);
 const victimId=victim.data.user.id;
 await DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at) VALUES('src-manual',?,'manual','manual','manual','{}','{}',?)").bind(victimId,Date.now()).run();
 await DB.prepare('UPDATE users SET qq=? WHERE id=?').bind('987654321',victimId).run();
 await DB.prepare("INSERT INTO identities(provider,subject,user_id,created_at) VALUES('qq','qq-subject-01',?,?)").bind(victimId,Date.now()).run();
 for(const credential of ['manual','987654321','qq-subject-01','']){
  const r=await call('/api/auth/reset-password',{method:'POST',data:{username:'victim01',credential,password:'attacker-pw-999'}});
  assert.equal(r.status,401,`credential ${JSON.stringify(credential)} must not reset the password`);
  assert.equal(r.cookie,'',`credential ${JSON.stringify(credential)} must not issue a session`);
 }
 assert.equal((await call('/api/auth/reset-password',{method:'POST',data:{username:'victim01',friendCode:'manual',qq:'987654321',password:'attacker-pw-999'}})).status,401,'legacy friendCode/qq fields are ignored');
 assert.equal((await call('/api/auth/login',{method:'POST',data:{username:'victim01',password:'victim original pw'}})).status,200,'original password still works after failed attempts');

 // Unknown user and wrong credential are indistinguishable.
 const unknown=await call('/api/auth/reset-password',{method:'POST',data:{username:'nobody_here',credential:'whatever pw 1',password:'attacker-pw-999'}});
 const wrong=await call('/api/auth/reset-password',{method:'POST',data:{username:'victim01',credential:'whatever pw 1',password:'attacker-pw-999'}});
 assert.equal(unknown.status,wrong.status);
 assert.deepEqual(unknown.data,wrong.data);

 // The original password resets it, signs out every other session and signs in the caller.
 const other=await call('/api/auth/login',{method:'POST',data:{username:'victim01',password:'victim original pw'}});
 assert.equal((await call('/api/session',{cookie:other.cookie})).data.user?.id,victimId);
 const reset=await call('/api/auth/reset-password',{method:'POST',data:{username:'victim01',credential:'victim original pw',password:'victim new password'}});
 assert.equal(reset.status,200);
 assert.match(reset.cookie,/^chuni_session=/);
 assert.equal((await call('/api/session',{cookie:other.cookie})).data.user??null,null,'existing sessions are revoked');
 assert.equal((await call('/api/session',{cookie:reset.cookie})).data.user?.id,victimId);
 assert.equal((await call('/api/auth/login',{method:'POST',data:{username:'victim01',password:'victim original pw'}})).status,401);

 // W-S2: tokens signed with the old public fallback strings are rejected; issued tokens verify.
 const session=reset.cookie;
 const issued=await call('/api/open-api/key',{method:'POST',data:{},cookie:session});
 assert.equal(issued.status,201);
 const me=await call('/api/v1/me',{headers:{Authorization:'Bearer '+issued.data.apiKey}});
 assert.equal(me.status,200,'a valid key works on the migrated schema');
 assert.equal(me.data.user.qqVerified,true,'QQ counts as verified through its linked identity');
 // Every personal read works on the migrated schema, also for an account without QQ.
 await DB.prepare('DELETE FROM auth_attempts').run();// The attempts above used up this address's sign-ups.
 const plain=await call('/api/auth/register',{method:'POST',data:{username:'no_qq_01',password:'no qq original pw'}});assert.equal(plain.status,201);
 const plainKey=(await call('/api/open-api/key',{method:'POST',data:{},cookie:plain.cookie})).data.apiKey;assert.match(plainKey,/^dc_api_/);
 for(const path of ['','/sources','/scores','/b50','/op','/recents','/trophies','/characters','/growth','/annual','/todos']){
  const r=await call('/api/v1/me'+path,{headers:{Authorization:'Bearer '+plainKey}});
  // Without a data source there is nothing to rate, which is an answer of its own and not a server error.
  assert.ok(r.status===200||r.status===404,path+' '+r.status+' '+JSON.stringify(r.data));
  if(!path)assert.equal(r.data.user.qqVerified,false);
 }
 const forgedApi=forge('dc_api_','dc-open-api-v1','deepchuni-local-dev-secret-228',{u:victimId,r:1,s:['profile:read','scores:read'],t:Date.now()});
 const forgedApiRes=await call('/api/v1/me',{headers:{Authorization:'Bearer '+forgedApi}});
 assert.equal(forgedApiRes.status,401,'dc_api_ forged with the public fallback secret is rejected');

 const sync=await call('/api/direct-sync/token',{method:'POST',data:{},cookie:session});
 assert.equal(sync.status,200);
 assert.equal((await call('/api/direct-sync/verify',{headers:{Authorization:'Bearer '+sync.data.token}})).status,200);
 const forgedSync=forge('dc_sync_','dc-direct-sync-v1','deepchuni-local-dev-secret-224',{u:victimId,r:sync.data.tokenRev,t:Date.now()});
 assert.equal((await call('/api/direct-sync/verify',{headers:{Authorization:'Bearer '+forgedSync}})).status,401,'dc_sync_ forged with the public fallback secret is rejected');

 // An explicit SESSION_SECRET takes over (rotation), and a too-short one is ignored in favour of DATA_KEY.
 const rotated={...env,SESSION_SECRET:'x'.repeat(40)};
 assert.equal((await call('/api/v1/me',{headers:{Authorization:'Bearer '+issued.data.apiKey},useEnv:rotated})).status,401,'rotating SESSION_SECRET invalidates old keys');
 assert.equal((await call('/api/v1/me',{headers:{Authorization:'Bearer '+issued.data.apiKey},useEnv:{...env,SESSION_SECRET:'short'}})).status,200,'short SESSION_SECRET falls back to DATA_KEY');

 // Without any signing secret the endpoints fail closed instead of using a constant.
 const bare={DB};
 const noSecret=await call('/api/v1/me',{headers:{Authorization:'Bearer '+forgedApi},useEnv:bare});
 assert.equal(noSecret.status,503);
 assert.equal((await call('/api/direct-sync/verify',{headers:{Authorization:'Bearer '+forgedSync},useEnv:bare})).status,503);

 // W-S5: the main document cannot be framed.
 const page=await call('/');
 assert.equal(page.status,200);
 assert.equal(page.headers.get('X-Frame-Options'),'DENY');
 assert.match(page.headers.get('Content-Security-Policy')||'',/(?:^|;\s*)frame-ancestors 'none'(?:;|$)/);

 console.log('PASS auth-hardening: original-password-only reset, no username enumeration, session revocation, no public token-signing fallback, fail-closed signing, anti-framing headers.');
}finally{DB.close();}
