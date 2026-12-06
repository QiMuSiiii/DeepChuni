import assert from 'node:assert/strict';
import {localDB} from '../scripts/local-db.mjs';
import worker from '../worker/index.js';

const DB=localDB(),base='https://origin78.test',env={DB,DATA_KEY:'78'.repeat(32),FISH_CLIENT_ID:'fixture78',FISH_CLIENT_SECRET:'not-a-real-secret'};
try{
 const call=(path,init={})=>worker.fetch(new Request(base+path,init),env);
 for(const path of ['/','/index.html','/api/oauth/fish/start']){
  const r=await call(path);assert.equal(r.status,200);assert.equal(r.headers.get('Referrer-Policy'),'same-origin');
  const policy=r.headers.get('Content-Security-Policy').split(';').find(s=>s.trim().startsWith('form-action '));assert.ok(policy.includes("'self'")&&policy.includes('https://auth.diving-fish.com')&&!policy.includes('*'));
 }
 assert.equal((await DB.prepare('SELECT COUNT(*) n FROM oauth_states').first()).n,0,'GET previews do not start authorization');
 for(const headers of [{},{Origin:'null'},{Origin:'https://other.test'},{Origin:base,'Sec-Fetch-Site':'cross-site'}]){
  const r=await call('/api/oauth/fish/start',{method:'POST',headers});assert.equal(r.status,403);assert.equal((await r.json()).code,'ORIGIN');
 }
 const allowed=await call('/api/oauth/fish/start',{method:'POST',headers:{Origin:base,'Sec-Fetch-Site':'same-origin'}});
 assert.equal(allowed.status,401,'same-origin request passes CSRF guard and still requires a session');
 const callback=await call('/oauth/fish/callback');assert.equal(callback.status,303);assert.equal(callback.headers.get('Referrer-Policy'),'no-referrer');
 const session=await call('/api/session');assert.equal(session.headers.get('Referrer-Policy'),'no-referrer');
 console.log('PASS origin78: native form document policies, safe preview GET, strict null/missing/cross-site Origin rejection, session requirement and private callback policy.');
}finally{DB.close();}
