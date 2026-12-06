import assert from 'node:assert/strict';import fs from 'node:fs/promises';
import worker from '../deploy/cloudflare/entry.mjs';import {localDB} from '../scripts/local-db.mjs';
const DB=localDB(),origin='https://admin87.test',env={DB,DATA_KEY:'87'.repeat(32),ADMIN_TOKEN:'isolated-admin-token87'};let cookie;
async function call(path,method='GET',data=null,authorized=true){const r=await worker.fetch(new Request(origin+path,{method,headers:{...(authorized?{Cookie:cookie}:{}),Origin:origin,...(data?{'Content-Type':'application/json'}:{})},...(data?{body:JSON.stringify(data)}:{})}),env);return {status:r.status,headers:r.headers,data:await r.json()};}
try{
 for(const sql of (await fs.readFile('deploy/cloudflare/migrations/0001_admin_audit.sql','utf8')).split(';').filter(s=>s.trim()))await DB.prepare(sql).run();
 const auth=await call('/api/admin/console/login','POST',{token:env.ADMIN_TOKEN},false);cookie=auth.headers.get('Set-Cookie').split(';')[0];
 await call('/api/admin/users');const cat=JSON.parse(await fs.readFile('src/catalog-24000.json','utf8')),song=cat.songs.find(s=>s.difficulties.some(d=>d.difficulty===3));
 for(let i=0;i<7;i++){
  await DB.prepare('INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at,last_login_at) VALUES(?,?,?,?,?,?,?)').bind('u87-'+i,'user87_'+i,'测试用户'+i,'hash','salt',1000+i*100,i===6?null:2000+(6-i)*100).run();
  const payload={player:{name:'资料卡测试 · 非真实玩家',friend_code:123456789012345,rating:17.1,rating_possession:'gold'},scores:[{id:song.id,level_index:3,score:1009000,full_combo:'alljustice'}]};
  await DB.prepare('INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at,preferences) VALUES(?,?,?,?,?,?,?,?,?)').bind('s87-'+i,'u87-'+i,'json','json','fixture'+i,'DO-NOT-EXPOSE-87',JSON.stringify(payload),900000+i,JSON.stringify({avatar:'avatar-blue-whale-reference',board:'gold'})).run();
  assert.ok((await DB.prepare('SELECT bound_at FROM sources WHERE id=?').bind('s87-'+i).first()).bound_at>Date.now()-10000,'new source bindings tracked');
  await DB.prepare('UPDATE sources SET bound_at=? WHERE id=?').bind(i===6?null:3000+((i+3)%6)*100,'s87-'+i).run();
 }
 const ids=r=>r.data.users.map(u=>u.id);
 assert.deepEqual(ids(await call('/api/admin/users?sort=registered&size=100&fresh=1')),['u87-6','u87-5','u87-4','u87-3','u87-2','u87-1','u87-0']);
 assert.deepEqual(ids(await call('/api/admin/users?sort=last_login&size=100')),['u87-0','u87-1','u87-2','u87-3','u87-4','u87-5','u87-6']);
 const bound=await call('/api/admin/users?sort=last_bound&size=100');assert.deepEqual(ids(bound),['u87-2','u87-1','u87-0','u87-5','u87-4','u87-3','u87-6']);
 const asc=await call('/api/admin/users?sort=last_bound&direction=asc&size=100');assert.equal(ids(asc).at(-1),'u87-6','unknown time remains last in both directions');
 const page2=await call('/api/admin/users?sort=last_bound&size=5&page=2');assert.deepEqual(ids(page2),['u87-3','u87-6']);
 assert.equal((await call('/api/admin/users?sort=last_bound&q=user87_2')).data.total,1);
 assert.equal((await call('/api/admin/users?sort=DROP%20TABLE%20users')).data.sort,'last_visit');
 await DB.prepare('UPDATE sources SET synced_at=? WHERE id=?').bind(Date.now(),'s87-6').run();assert.equal((await DB.prepare('SELECT bound_at FROM sources WHERE id=?').bind('s87-6').first()).bound_at,null,'sync is not a historical binding');
 const card=await call('/api/admin/console/profile-card?sourceId=s87-0');assert.equal(card.status,200);assert.equal(card.data.name,'资料卡测试 · 非真实玩家');assert.ok(card.data.op>0&&card.data.max>0);assert.equal(card.data.board,'gold');assert.equal(card.data.avatar,'/theme/avatar-blue-whale-reference');assert.ok(!/DO-NOT-EXPOSE|password_hash|password_salt|credentials/.test(JSON.stringify(card.data)));
 assert.equal((await call('/api/admin/console/profile-card?sourceId=not-found')).status,404);assert.equal((await call('/api/admin/console/profile-card?sourceId=s87-0','GET',null,false)).status,401);
 assert.ok(!/password_hash|password_salt|DO-NOT-EXPOSE/.test(JSON.stringify(bound.data)));
 console.log('PASS admin87: independent global sorting, nulls/ties/pagination/search, immutable binding timestamps, real formula profile cards, auth and credential privacy');
}finally{DB.close();}
