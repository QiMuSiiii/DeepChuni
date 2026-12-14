import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {createHash} from 'node:crypto';
import {localDB} from '../scripts/local-db.mjs';import worker from '../deploy/cloudflare/entry.mjs';
const DB=localDB(),env={DB,DATA_KEY:'74'.repeat(32),ADMIN_TOKEN:'admin74-test-emergency-key',ADMIN_USERNAME:'2759983778'},base='https://admin74.test';
for(const sql of (await fs.readFile('drizzle/d1-applied/0001_admin_audit.sql','utf8')).split(';').filter(s=>s.trim()))await DB.prepare(sql).run();
async function call(path,method='GET',data,cookie='',origin=base){const r=await worker.fetch(new Request(base+path,{method,headers:{Cookie:cookie,...(method!=='GET'?{Origin:origin,'Content-Type':'application/json'}:{})},...(data?{body:JSON.stringify(data)}:{})}),env);return {status:r.status,data:r.headers.get('Content-Type')?.includes('json')?await r.json():null,cookie:r.headers.get('Set-Cookie')?.split(';')[0]};}
try{
 const registered=await call('/api/auth/register','POST',{username:'2759983778',password:'existing password 74'});assert.equal(registered.status,201);env.ADMIN_USER_ID=registered.data.user.id;
 const normal=await call('/api/auth/register','POST',{username:'ordinary74',password:'ordinary password 74'});assert.equal(normal.status,201);
 assert.equal((await call('/api/admin/users')).status,401);
 assert.equal((await call('/api/admin/users','GET',null,normal.cookie)).status,403);
 assert.equal((await call('/api/session','GET',null,normal.cookie)).data.user.admin_access,false);
 assert.equal((await call('/api/admin/console/account-login','POST',{username:'ordinary74',password:'ordinary password 74'})).status,403);
 assert.equal((await call('/api/admin/console/account-login','POST',{username:'2759983778',password:'wrong'})).status,401);
 assert.equal((await call('/api/admin/console/account-login','POST',{username:'2759983778',password:'existing password 74'},'','https://evil.test')).status,403);
 const login=await call('/api/admin/console/account-login','POST',{username:'2759983778',password:'existing password 74'});assert.equal(login.status,200);assert.match(login.cookie,/chuni_session=/);
 assert.equal((await call('/api/session','GET',null,login.cookie)).data.user.admin_access,true);
 assert.equal((await call('/api/admin/console/session','GET',null,login.cookie)).data.mode,'account');
 assert.equal((await call('/api/admin/users','GET',null,login.cookie)).status,200,'legacy management APIs accept verified administrator player session');
 assert.equal((await call('/api/admin/delete-user','POST',{userId:env.ADMIN_USER_ID,confirmName:'2759983778'},login.cookie)).status,403,'bound admin cannot be deleted');
 const token=login.cookie.split('=')[1],tokenHash=createHash('sha256').update(token).digest('hex');await DB.prepare('UPDATE sessions SET expires_at=0 WHERE token_hash=?').bind(tokenHash).run();assert.equal((await call('/api/admin/users','GET',null,login.cookie)).status,401,'expired session denied');
 const next=await call('/api/admin/console/account-login','POST',{username:'2759983778',password:'existing password 74'});assert.equal(next.status,200);
 assert.equal((await call('/api/admin/console/logout','POST',{},next.cookie)).status,200);assert.equal((await call('/api/admin/users','GET',null,next.cookie)).status,401,'logout revokes account management session');
 assert.equal((await call('/api/admin/console/session','GET',null,registered.cookie)).status,200,'other valid admin device remains signed in');
 const saved=env.ADMIN_USER_ID;env.ADMIN_USER_ID='different-immutable-id';assert.equal((await call('/api/admin/users','GET',null,registered.cookie)).status,403);env.ADMIN_USER_ID=saved;
 const emergency=await call('/api/admin/console/login','POST',{token:env.ADMIN_TOKEN});assert.equal(emergency.status,200);assert.equal((await call('/api/admin/users','GET',null,emergency.cookie)).status,200);
 await DB.prepare('UPDATE users SET qq=? WHERE id=?').bind('123456789',env.ADMIN_USER_ID).run();
 assert.equal((await call('/api/auth/reset-password','POST',{username:'2759983778',credential:'123456789',password:'changed admin password 74'})).status,401,'public QQ cannot reset administrator password');
 assert.equal((await call('/api/auth/reset-password','POST',{username:'2759983778',credential:'existing password 74',password:'changed admin password 74'})).status,200);
 assert.equal((await call('/api/admin/console/account-login','POST',{username:'2759983778',password:'changed admin password 74'})).status,200);
 await DB.prepare('UPDATE users SET qq=? WHERE id=?').bind('987654321',normal.data.user.id).run();assert.equal((await call('/api/auth/reset-password','POST',{username:'ordinary74',credential:'987654321',password:'changed ordinary password 74'})).status,401,'self-declared QQ cannot reset a normal account password either');
 console.log('PASS admin74: existing-account password login, player SSO, strict ID/name binding, normal/expired/mismatched access denial, same-origin checks, protected admin deletion, logout and emergency compatibility.');
}finally{DB.close();}
