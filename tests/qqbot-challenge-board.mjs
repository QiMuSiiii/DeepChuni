// QQ「课题榜」：选课题、上榜隐私，以及交给渲染服务的内容。
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import http from 'node:http';
import {gunzipSync} from 'node:zlib';
import {previewServer} from './preview-server.mjs';

// The fake renderer records what it is asked to draw and then refuses, which ends the request.
let sent=null;
const renderer=http.createServer(async(req,res)=>{
 const chunks=[];for await(const c of req)chunks.push(c);
 const raw=Buffer.concat(chunks);
 if(req.method==='POST')sent=JSON.parse(req.headers['content-encoding']==='gzip'?gunzipSync(raw):raw);
 res.writeHead(400,{'Content-Type':'application/json'});res.end('{"ok":false,"error":"stub"}');
});
await new Promise(resolve=>renderer.listen(0,'127.0.0.1',resolve));
const token='challenge-board-token';
const server=await previewServer({overrides:{PARTNER_BOTS:JSON.stringify({testbot:{token,allowPrivate:true}}),RENDER_SHARED_SECRET:'s'.repeat(40),RENDER_SERVICE_URL:'http://127.0.0.1:'+renderer.address().port}});
server.env.PUBLIC_ORIGIN=server.url;
const {DB}=server,now=Date.now();
let messages=0;
const say=async(user,message,group=true)=>{
 sent=null;
 const res=await fetch(server.url+'/api/partner/v1/event',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
  body:JSON.stringify({botId:'testbot',userId:String(20000+user),message,messageId:'m'+(++messages),...(group?{groupId:'777',messageType:'group',role:'member'}:{messageType:'private'})})});
 const data=await res.json();
 assert.equal(res.status,200,message+': '+JSON.stringify(data));
 return {text:(data.reply||[]).map(x=>x.text||'').join('\n'),boards:sent?.challengeBoards||null,raw:sent};
};
const addChallenge=(id,title,description,{order=0,startsAt=null,endsAt=null,status='active'}={})=>DB.prepare(`INSERT INTO dev_challenges(id,title,description,songs_json,tiers_json,status,starts_at,ends_at,sort_order,created_at,updated_at)
 VALUES(?,?,?,'[{"id":3,"difficulty":3,"title":"B.B.K.K.B.K.K.","level":"13","constant":13}]','[]',?,?,?,?,?,1)`).bind(id,title,description,status,startsAt,endsAt,order,now).run();
try{
 await fetch(server.url+'/api/challenges');
 await addChallenge('ch-later','还没开始','',{startsAt:now+3600000});
 await addChallenge('ch-over','已经截止','',{endsAt:now-1000});
 await addChallenge('ch-paused','暂停中','',{status:'paused'});
 assert.match((await say(0,'课题榜')).text,/没有进行中的课题/);

 await addChallenge('ch-one','White Set','<b>圣诞</b>限定',{order:1});
 await addChallenge('ch-two','Golden Set','圣诞限定',{order:2});
 // Twelve clears of the first challenge; player 0 is the best.
 for(let i=0;i<12;i++){
  const pref=i===2?{mode:'anonymous'}:i===3?{hideName:true}:i===4?{boards:{challenge:'off'}}:i===11?{mode:'anonymous'}:null;
  await DB.prepare('INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at,preferences_json) VALUES(?,?,?,?,?,1,?)')
   .bind('u'+i,'user'+i,'玩家'+i,'','',JSON.stringify(pref?{leaderboard:pref}:{})).run();
  await DB.prepare(`INSERT INTO dev_challenge_completions(id,challenge_id,user_id,tier_id,tier_name,reward,verified_by,total_score,best_score,first_clear_at,best_updated_at,cleared_tier_count,achieved_at,updated_at)
   VALUES(?,'ch-one',?,'t1','S','x','sync',?,?,1,1,1,1,1)`).bind('c'+i,'u'+i,1000000-i,1000000-i).run();
 }
 // Player 0 has a synced game name distinct from users.display_name; anonymous player 2 must not leak its game name either.
 await DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,summary_meta,synced_at,sample_eligible,source_tag) VALUES('s0','u0','lxns','oauth','100001','',?,?,?,1,1,'cn_arcade')")
  .bind(JSON.stringify({player:{name:'ＧＡＭＥ０'}}),JSON.stringify({}),JSON.stringify({player:{name:'ＧＡＭＥ０'}})).run();
 await DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,summary_meta,synced_at,sample_eligible,source_tag) VALUES('s2','u2','lxns','oauth','100002','',?,?,?,1,1,'cn_arcade')")
  .bind(JSON.stringify({player:{name:'ＳＥＣＲＥＴ２'}}),JSON.stringify({}),JSON.stringify({player:{name:'ＳＥＣＲＥＴ２'}})).run();
 await DB.prepare("UPDATE users SET active_source_id='s0' WHERE id='u0'").run();
 await DB.prepare("UPDATE users SET active_source_id='s2' WHERE id='u2'").run();
 const bind=async i=>{
  const code='ABCDEF'+'ABCDEFGHJKLM'[i]+'A';
  await DB.prepare("INSERT INTO qq_bot_challenges132(qq_id,code_hash,user_id,confirm_hash,expires_at) VALUES(?,?,?,'web1step',?)")
   .bind('web:u'+i,createHash('sha256').update('webbind:'+code).digest('hex'),'u'+i,now+600000).run();
  assert.match((await say(i,'绑定 '+code,false)).text,/绑定成功/);
 };
 for(const i of [1,2,3,10,11])await bind(i);

 // Everyone can look, without an account: only running challenges, numbered in site order, ten rows each.
 const guest=await say(99,'课题榜');
 assert.deepEqual(guest.boards.map(b=>[b.no,b.title,b.total,b.rows.length]),[[1,'White Set',11,10],[2,'Golden Set',0,0]]);
 assert.ok(guest.boards[0].rows.every(r=>!r.isMe)&&guest.boards[0].own===null);
 const names=guest.boards[0].rows.map(r=>r.name);
 assert.equal(names[0],'ＧＡＭＥ０','QQ challenge board uses synced game player name when available');
 assert.deepEqual(names.filter(n=>n.endsWith('【匿名】')).length,2,'anonymous and hidden names are masked');
 assert.ok(!names.includes('玩家0')&&!names.includes('玩家2')&&!names.includes('玩家3')&&!names.includes('玩家4')&&!names.includes('ＳＥＣＲＥＴ２'),names.join());
 assert.ok(!/"u\d+"/.test(JSON.stringify(guest.raw)),'no account id reaches the renderer');

 // The asker's own row.
 assert.deepEqual((await say(1,'课题榜')).boards[0].rows.filter(r=>r.isMe).map(r=>r.rank),[2]);
 const tail=await say(10,'课题榜');
 assert.deepEqual([tail.boards[0].rows.at(-1).name,tail.boards[0].rows.at(-1).isMe,tail.boards[0].own],['玩家10',true,null],'player 4 takes no place');
 for(const i of [2,3,11]){
  const inGroup=(await say(i,'课题榜')).boards[0];
  assert.ok(inGroup.rows.every(r=>!r.isMe)&&inGroup.own===null,'a group must not learn which masked row belongs to player '+i);
  const direct=(await say(i,'课题榜',false)).boards[0];
  assert.ok(direct.rows.some(r=>r.isMe)||direct.own?.isMe,'player '+i+' finds the own row in a direct chat');
 }
 assert.ok(!JSON.stringify((await say(1,'课题榜')).raw).includes('viewerId'));

 // Choosing one challenge: number, title, description; several matches stay an overview.
 const picked=async message=>{const r=await say(99,message);return [r.raw?.spec.detail,(r.boards||[]).map(b=>b.no)];};
 assert.deepEqual(await picked('课题榜 2'),[true,[2]]);
 assert.deepEqual(await picked('课题榜1'),[true,[1]]);
 assert.deepEqual(await picked('课题排行 golden'),[true,[2]]);
 assert.deepEqual(await picked('课题排行榜 圣诞'),[false,[1,2]]);
 const themed=await say(99,'课题榜 1 主题:pl');
 assert.deepEqual([themed.raw.spec.theme,themed.raw.spec.detail,themed.boards[0].rows.length],['paradiselost',true,11]);
 for(const message of ['课题榜 9','课题榜 没有这个'])assert.match((await say(99,message)).text,/没有找到这个课题[\s\S]*1\. White Set\n2\. Golden Set/);
 const chat=await say(99,'课题榜怎么看');
 assert.ok(!chat.text&&!chat.raw,'chat that only starts with the command is ignored');

 // The website board is unchanged by the shared function.
 const wall=await (await fetch(server.url+'/api/challenges/ch-one/clear-wall')).json();
 assert.deepEqual(Object.keys(wall),['ok','challengeId','entries']);
 assert.equal(wall.entries.length,11);

 // Player pictures may be proxied by the render service, but never cached there.
 const assets=readFileSync(new URL('../services/render-node/local-assets.mjs',import.meta.url),'utf8');
 assert.match(assets,/startsWith\('\/api\/leaderboard\/avatar\/'\)\) \{[^}]*cacheKey = null;/);
 console.log('PASS QQ challenge board: selection, privacy, own row and renderer payload');
}finally{
 await server.close();renderer.closeAllConnections();await new Promise(resolve=>renderer.close(resolve));
}
