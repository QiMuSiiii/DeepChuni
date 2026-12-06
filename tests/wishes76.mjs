import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {localDB} from '../scripts/local-db.mjs';
import worker from '../deploy/cloudflare/entry.mjs';
const DB=localDB(),env={DB,DATA_KEY:'76'.repeat(32),ADMIN_TOKEN:'fixture76-only'};
for(const sql of (await fs.readFile('deploy/cloudflare/migrations/0001_admin_audit.sql','utf8')).split(';').filter(s=>s.trim()))await DB.prepare(sql).run();
const base='https://wishes76.test';
async function call(path,method='GET',data,cookie='',origin=base,token=''){
 const r=await worker.fetch(new Request(base+path,{method,headers:{Origin:origin,Cookie:cookie,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(data?{body:JSON.stringify(data)}:{})}),env);const text=await r.text();return {status:r.status,data:r.headers.get('Content-Type')?.includes('json')?JSON.parse(text):text,cookie:r.headers.get('Set-Cookie')?.split(';')[0]};
}
try{
 const a=await call('/api/auth/register','POST',{username:'wish76_a',password:'test-password76-a'}),b=await call('/api/auth/register','POST',{username:'wish76_b',password:'test-password76-b'});assert.equal(a.status,201);assert.equal(b.status,201);
 const privatePost=await call('/api/feedback','POST',{content:'只给管理员',is_public:false,is_anonymous:false},a.cookie),publicPost=await call('/api/feedback','POST',{content:'<img src=x onerror=alert(1)>\n支持移动端',is_public:true,is_anonymous:true},a.cookie),id=publicPost.data.id,priv=privatePost.data.id;
 assert.equal(publicPost.status,200);assert.equal((await call('/api/feedback','POST',{content:'   '},a.cookie)).status,400);assert.equal((await call('/api/feedback','POST',{content:'文'.repeat(2001)},a.cookie)).status,400);
 const board=await call('/api/feedbacks');assert.equal(board.data.feedbacks.length,1);assert.equal(board.data.canInteract,false);const pub=board.data.feedbacks[0];assert.equal(pub.id,id);assert.equal(pub.isAnonymous,true);assert.equal(pub.content.includes('<img'),true);assert.equal(pub.likes,0);assert.equal(pub.comments,0);assert.ok(!JSON.stringify(pub).includes('wish76_a'));for(const secret of ['user_id','client_ip','password','token'])assert.equal(JSON.stringify(pub).includes(secret),false);
 assert.equal((await call(`/api/feedbacks/${id}/like`,'PUT',{liked:true})).status,401);assert.equal((await call(`/api/feedbacks/${id}/comments`,'POST',{content:'访客评论'})).status,401);
 assert.equal((await call(`/api/feedbacks/${priv}/comments`)).status,404);assert.equal((await call(`/api/feedbacks/${priv}/like`,'PUT',{liked:true},b.cookie)).status,404);assert.equal((await call(`/api/feedbacks/${priv}/comments`,'POST',{content:'不能评论私有'},b.cookie)).status,404);
 assert.equal((await call(`/api/feedbacks/${id}/like`,'PUT',{liked:true},a.cookie,'https://evil.test')).status,403);assert.equal((await call(`/api/feedbacks/${id}/like`,'PUT',{liked:'yes'},a.cookie)).status,400);
 for(let i=0;i<3;i++)assert.equal((await call(`/api/feedbacks/${id}/like`,'PUT',{liked:true},a.cookie)).data.likes,1,'retry is idempotent');assert.equal((await call(`/api/feedbacks/${id}/like`,'PUT',{liked:true},b.cookie)).data.likes,2);
 assert.equal((await call('/api/feedbacks','GET',null,a.cookie)).data.feedbacks[0].liked,true);assert.equal((await call('/api/feedbacks')).data.feedbacks[0].liked,false);
 assert.equal((await call(`/api/feedbacks/${id}/like`,'PUT',{liked:false},a.cookie)).data.likes,1);assert.equal((await call(`/api/feedbacks/${id}/like`,'PUT',{liked:false},a.cookie)).data.likes,1);
 const content='评论 <script>alert(1)</script>\n保留换行',comment=await call(`/api/feedbacks/${id}/comments`,'POST',{content},a.cookie);assert.equal(comment.status,201);assert.equal(comment.data.comments,1);
 assert.equal((await call(`/api/feedbacks/${id}/comments`,'POST',{content:'长'.repeat(501)},a.cookie)).status,400);assert.equal((await call(`/api/feedbacks/${id}/comments`,'POST',{content:'😃'.repeat(500)},a.cookie)).status,201,'500 Unicode characters accepted');
 const thread=(await call(`/api/feedbacks/${id}/comments`,'GET',null,a.cookie)).data;assert.equal(thread.comments[0].content,content);assert.equal(thread.comments[0].mine,true);assert.equal(Object.hasOwn(thread.comments[0],'user_id'),false);assert.equal((await call(`/api/feedbacks/${id}/comments`,'GET',null,b.cookie)).data.comments[0].mine,false);
 assert.equal((await call(`/api/feedbacks/${id}/comments/${comment.data.id}`,'DELETE',null,b.cookie)).status,404);assert.equal((await call(`/api/feedbacks/${priv}/comments/${comment.data.id}`,'DELETE',null,a.cookie)).status,404);assert.equal((await call(`/api/feedbacks/${id}/comments/${comment.data.id}`,'DELETE',null,a.cookie)).status,200);
 for(let i=0;i<25;i++)await DB.prepare('INSERT INTO feedback_comments(feedback_id,user_id,username,avatar_id,content,created_at) VALUES(?,?,?,?,?,?)').bind(id,a.data.user.id,'测试','avatar-blue-whale-reference','分页 '+i,new Date().toISOString()).run();
 const p1=(await call(`/api/feedbacks/${id}/comments`)).data,p2=(await call(`/api/feedbacks/${id}/comments?page=2`)).data;assert.equal(p1.comments.length,20);assert.equal(p2.comments.length,6);assert.equal(new Set([...p1.comments,...p2.comments].map(x=>x.id)).size,26);assert.equal((await call('/api/feedbacks?page=not-a-page')).status,400);
 assert.equal((await call('/api/admin/console/wish-comments')).status,401);const admin=(await call('/api/admin/console/wish-comments','GET',null,'',base,env.ADMIN_TOKEN)).data;assert.equal(admin.total,26);
 const target=admin.rows[0].id;assert.equal((await call('/api/admin/console/comment/delete','POST',{id:target},'',base,env.ADMIN_TOKEN)).status,200);assert.equal((await DB.prepare('SELECT COUNT(*) n FROM admin_audit WHERE action=?').bind('wish.comment.delete').first()).n,1);
 await DB.prepare('DELETE FROM users WHERE id=?').bind(b.data.user.id).run();assert.equal((await DB.prepare('SELECT COUNT(*) n FROM feedback_likes WHERE user_id=?').bind(b.data.user.id).first()).n,0);
 for(let i=0;i<18;i++)assert.equal((await call(`/api/feedbacks/${id}/comments`,'POST',{content:'限流 '+i},a.cookie)).status,201);assert.equal((await call(`/api/feedbacks/${id}/comments`,'POST',{content:'超出限流'},a.cookie)).status,429);
 assert.equal((await call('/api/admin/feedback/delete','POST',{id},'',base,env.ADMIN_TOKEN)).status,200);assert.equal((await DB.prepare('SELECT COUNT(*) n FROM feedback_comments WHERE feedback_id=?').bind(id).first()).n,0);assert.equal((await DB.prepare('SELECT COUNT(*) n FROM feedback_likes WHERE feedback_id=?').bind(id).first()).n,0);assert.equal((await call(`/api/feedbacks/${id}/comments`)).status,404);
 assert.equal((await DB.prepare('SELECT content FROM feedbacks WHERE id=?').bind(priv).first()).content,'只给管理员','private legacy-style post survives');
 console.log('PASS wishes76: private/anonymous isolation, account auth and ownership, same-origin writes, idempotent likes, comments/paging/limits, Unicode, admin moderation/audit and cascade cleanup.');
}finally{DB.close();}
