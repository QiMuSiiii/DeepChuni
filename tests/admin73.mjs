import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {localDB} from '../scripts/local-db.mjs';
import worker from '../deploy/cloudflare/entry.mjs';
const DB=localDB(),env={DB,DATA_KEY:'73'.repeat(32),ADMIN_TOKEN:'test-admin73-not-a-production-token'};
for(const sql of (await fs.readFile('drizzle/d1-applied/0001_admin_audit.sql','utf8')).split(';').filter(s=>s.trim()))await DB.prepare(sql).run();
const base='https://admin73.test';let cookie='';
async function call(path,method='GET',data,authorized=true,origin=base){const r=await worker.fetch(new Request(base+path,{method,headers:{...(authorized?{Cookie:cookie}:{}),...(method!=='GET'?{Origin:origin,'Content-Type':'application/json'}:{})},...(data?{body:JSON.stringify(data)}:{})}),env);const text=await r.text();return {status:r.status,data:r.headers.get('Content-Type')?.includes('json')?JSON.parse(text):text,headers:r.headers};}
try{
 assert.equal((await call('/api/admin/users','GET',null,false)).status,401);
 assert.equal((await call('/api/admin/console/login','POST',{token:env.ADMIN_TOKEN},false,'https://evil.test')).status,403);
 const login=await call('/api/admin/console/login','POST',{token:env.ADMIN_TOKEN},false);assert.equal(login.status,200);assert.match(login.headers.get('Set-Cookie'),/HttpOnly; Secure; SameSite=Strict/);cookie=login.headers.get('Set-Cookie').split(';')[0];
 assert.equal((await call('/api/admin/console/session')).data.authenticated,true);assert.equal((await call('/api/session')).data.user,null,'admin cookie is not a player session');
 const reg=await call('/api/auth/register','POST',{username:'admin73_owner',password:'fixture password 73',displayName:'<img src=x>'},false);assert.equal(reg.status,201);const uid=reg.data.user.id;
 const reg2=await call('/api/auth/register','POST',{username:'admin73_other',password:'fixture password 73'},false);const other=reg2.data.user.id;
 const raw=JSON.stringify({player:{name:'测试档案'},scores:Array.from({length:105},(_,i)=>({id:i+1,level_index:3,score:1009000,full_combo:'alljustice'}))});
 await DB.prepare('INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at,preferences) VALUES(?,?,?,?,?,?,?,?,?)').bind('source73',uid,'json','file','fixture','DO-NOT-EXPOSE-THIS-CREDENTIAL',raw,Date.now(),'{}').run();
 const userData=await call('/api/admin/users');assert.equal(userData.status,200);assert.equal(JSON.stringify(userData.data).includes('password_hash'),false);assert.equal((await call('/api/admin/users?q=admin73_owner')).data.total,1);
 let scores=(await call('/api/admin/console/scores?sourceId=source73')).data;assert.equal(scores.total,105);assert.equal(scores.rows.length,50);assert.equal(scores.revision,0);assert.equal(JSON.stringify(scores).includes('DO-NOT-EXPOSE'),false);assert.equal((await call('/api/admin/console/scores?sourceId=source73&page=3')).data.rows.length,5);
 const pinyin=await call('/api/admin/console/scores?sourceId=source73&q=hanbaowang');
 assert.equal(pinyin.status,200);
 assert.ok(pinyin.data.rows.some(r=>r.id===3),'score search uses song pinyin');
 assert.equal((await call('/api/admin/console/aliases/song','POST',{songId:3,action:'add',alias:'新增測試別名'})).status,200);
 const alias=await call('/api/admin/console/scores?sourceId=source73&q='+encodeURIComponent('新增測試別名'));
 assert.deepEqual(alias.data.rows.map(r=>r.id),[3]);
 const national=await call('/api/catalog/query?region=cn_all&constantVersion=24527');
 const fixtureSong=national.data.songs.find(s=>s.id===3);
 const fixtureChart=fixtureSong.difficulties.find(d=>d.difficulty===3);
 for(const credit of [fixtureSong.artist,fixtureChart.note_designer]){
  assert.ok(credit);
  const found=await call('/api/admin/console/scores?sourceId=source73&q='+encodeURIComponent(credit));
  assert.ok(found.data.rows.some(r=>r.id===3&&r.difficulty===3),`title-independent creator search for ${credit}: ${found.data.total} matches`);
 }
 const payload={sourceId:'source73',songId:3,difficulty:3,expectedRevision:0,score:999000,full_combo:'fullcombo',full_chain:'fullchain2'};
 assert.equal((await call('/api/admin/console/score','PATCH',payload,true,'https://evil.test')).status,403);
 assert.equal((await call('/api/admin/console/score','PATCH',{...payload,full_combo:'alljusticecritical'})).status,400);
 assert.equal((await call('/api/admin/console/score','PATCH',payload)).status,200);
 assert.equal((await call('/api/admin/console/score','PATCH',payload)).status,409,'stale revision rejected');
 scores=(await call('/api/admin/console/scores?sourceId=source73&q=3')).data;assert.equal(scores.rows.find(r=>r.id===3).score,999000);assert.equal((await DB.prepare('SELECT payload FROM sources WHERE id=?').bind('source73').first()).payload,raw);
 assert.equal((await call('/api/admin/console/score','DELETE',{...payload,expectedRevision:1})).status,200);assert.equal((await call('/api/admin/console/scores?sourceId=source73&q=3')).data.rows.find(r=>r.id===3).deleted,true);
 assert.equal((await call('/api/admin/console/score','POST',{...payload,expectedRevision:2})).status,200);assert.equal((await call('/api/admin/console/scores?sourceId=source73&q=3')).data.rows.find(r=>r.id===3).score,1009000);
 assert.equal((await call('/api/admin/console/profile','PATCH',{userId:uid,displayName:'新昵称',qq:'123456789'})).status,200);assert.equal((await call('/api/admin/user?id='+uid)).data.user.display_name,'新昵称');
 assert.equal((await call('/api/admin/console/revoke-sessions','POST',{userId:uid,confirmName:'wrong'})).status,400);assert.equal((await call('/api/admin/console/revoke-sessions','POST',{userId:uid,confirmName:'admin73_owner'})).status,200);assert.equal((await DB.prepare('SELECT COUNT(*) AS n FROM sessions WHERE user_id=?').bind(uid).first()).n,0);assert.ok((await DB.prepare('SELECT COUNT(*) AS n FROM sessions WHERE user_id=?').bind(other).first()).n>0);
 await DB.prepare('INSERT INTO samples(sample_key,user_id,source_id,version,rating_band,submitted_at) VALUES(?,?,?,?,?,?)').bind('sample73',uid,'source73',24500,17,Date.now()).run();
 assert.equal((await call('/api/admin/console/withdraw-sample','POST',{sampleKey:'sample73',confirmName:'admin73_owner'})).status,200);assert.ok(await DB.prepare('SELECT id FROM sources WHERE id=?').bind('source73').first());
 const reset=await call('/api/admin/reset-password','POST',{userId:uid,confirmName:'admin73_owner'});assert.equal(reset.status,200);const restoredLogin=await call('/api/auth/login','POST',{username:'admin73_owner',password:reset.data.password},false);assert.equal(restoredLogin.status,200,'temporary password uses the player login hash format');
 const audit=(await call('/api/admin/console/audit')).data;assert.ok(audit.total>=7);assert.ok(audit.rows.some(x=>x.action==='score.restore'));assert.equal(JSON.stringify(audit).includes(env.ADMIN_TOKEN),false);
 const logout=await call('/api/admin/console/logout','POST',{});assert.match(logout.headers.get('Set-Cookie'),/Max-Age=0/);
 for(let i=0;i<6;i++)assert.equal((await call('/api/admin/console/login','POST',{token:'wrong'},false)).status,401);assert.equal((await call('/api/admin/console/login','POST',{token:'wrong'},false)).status,429);
 console.log('PASS admin73: protected access, same-origin writes, safe cookie, pagination, profile edit, score edit/delete/restore and CAS, owner isolation, sample withdrawal, persistent audit, credential exclusion and rate limits.');
}finally{DB.close();}
