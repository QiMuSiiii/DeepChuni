// Scores sent to the bot are the player's own: they outlive the source they are held with, and are listed on the website.
import assert from 'node:assert/strict';
import {createHash,createPrivateKey,sign,randomUUID} from 'node:crypto';
import worker from '../worker/index.js';
import {localDB} from '../scripts/local-db.mjs';
const DB=localDB(),secret='synthetic-secret-for-this-check',env={DB,DATA_KEY:'ab'.repeat(32),LXNS_CATALOG_VERSION:'24000',QQ_BOT_APP_ID:'12345678',QQ_BOT_SECRET:secret,QQ_BOT_LINKS:'1',PUBLIC_ORIGIN:'https://test.local'};
const pk=createPrivateKey({key:Buffer.concat([Buffer.from('302e020100300506032b657004220420','hex'),Buffer.from(secret.repeat(32)).subarray(0,32)]),format:'der',type:'pkcs8'});
const replies=[];const realFetch=globalThis.fetch;globalThis.fetch=async(u,o)=>{u=String(u);if(u.includes('getAppAccessToken'))return Response.json({access_token:'t',expires_in:7200});if(u.includes('qq.com')){replies.push(JSON.parse(o.body).content);return Response.json({id:'r'});}if(u.includes('alias'))return Response.json({success:true,data:{aliases:[]}});throw Error('offline');};
let n=0;const ok=(what,value,seen)=>assert.ok(value,what+' '+JSON.stringify(seen??''));
const call=async(p,m='GET',b=null,c='')=>{const r=await worker.fetch(new Request('https://test.local'+p,{method:m,headers:{Origin:'https://test.local','Content-Type':'application/json',Cookie:c},...b?{body:JSON.stringify(b)}:{}}),env,{waitUntil(){}});return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};};
const reg=await call('/api/auth/register','POST',{username:'qq_manual_a',password:'a long enough password'}),cookie=reg.cookie,uid=(await call('/api/session','GET',null,cookie)).data.user.id;
const link=()=>DB.prepare('INSERT OR REPLACE INTO qq_bot_links132(qq_id,user_id,linked_at) VALUES(?,?,?)').bind(createHash('sha256').update('group:g:m').digest('hex'),uid,Date.now()).run();
const qq=async text=>{const stamp=String(Math.floor(Date.now()/1000)),body=JSON.stringify({op:0,t:'GROUP_AT_MESSAGE_CREATE',d:{id:'m'+(++n),group_openid:'g',author:{member_openid:'m'},content:text}}),tasks=[];const at=replies.length;
 await worker.fetch(new Request('https://test.local/api/qq-bot/webhook',{method:'POST',body,headers:{'X-Bot-Appid':'12345678','X-Signature-Timestamp':stamp,'X-Signature-Ed25519':sign(null,Buffer.from(stamp+body),pk).toString('hex')}}),env,{waitUntil:p=>tasks.push(p)});while(tasks.length)await tasks.shift();return replies.slice(at).join(' / ');};
await qq('状态').catch(()=>{});await link();
const list=async()=>(await call('/api/manual-scores','GET',null,cookie)).data.scores.map(r=>[r.id,r.level_index,r.server||'',r.score].join(':')).sort();
const cat=(await call('/api/catalog/query?region=cn&constantVersion=25000')).data.songs.filter(s=>s.difficulties.some(d=>d.difficulty===3)).slice(0,31);
const say=(s,score)=>qq(`传分 ${s.id} MAS ${score}`);
await say(cat[0],1001000);ok('listed without a source',(await list()).join()===`${cat[0].id}:3::1001000`,await list());
{const said=await say(cat[1],1005000),b50=said.match(/B50：([\d.]+)/);ok('the total counts those before',Number(b50?.[1])>0,said);await qq(`撤销传分 ${cat[1].id} MAS`);}
await qq(`撤销传分 ${cat[0].id} MAS`);ok('taken back',!(await list()).length,await list());
const bind=async(code='c1',provider='fish')=>{const id=randomUUID();await DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,synced_at) VALUES(?,?,?,?,?,'{}',?,'{}',?)").bind(id,uid,provider,provider,code,JSON.stringify({player:{name:'x'},scores:[{id:cat[5].id,level_index:3,score:900000}],recents:[],meta:{}}),Date.now()-9000).run();return id;};
let id=await bind();
await Promise.all([say(cat[1],1002000),say(cat[2],1003000)]);let l=await list();ok('two at once are both kept',l.length===2&&l.every(x=>x.includes(':cn:')),l);
for(let i=3;i<30;i++)await DB.prepare("UPDATE sources SET preferences=json_set(preferences,?,json(?)) WHERE id=?").bind(`$._scoreOverrides."${cat[i].id}:3"`,JSON.stringify({score:1000000+i,full_combo:null,full_chain:null,updatedAt:Date.now(),server:'cn'}),id).run();
l=await list();const del=await call('/api/sources/'+id,'DELETE',null,cookie);ok('removed',del.status===200,del);ok('all kept after the source went',JSON.stringify(await list())===JSON.stringify(l)&&l.length===29,await list());
id=await bind();ok('not twice once bound again',JSON.stringify(await list())===JSON.stringify(l),await list());
await call(`/api/manual-scores/${cat[1].id}/3?server=cn`,'DELETE',null,cookie);ok('deleted on the website',(await list()).length===28);
await say(cat[1],1004000);ok('sent again after that',(await list()).includes(`${cat[1].id}:3:cn:1004000`),await list());
const drop=async(query='')=>{const r=await call('/api/sources/'+id+query,'DELETE',null,cookie);ok('source removed',r.status===200,r);ok('source gone',!await DB.prepare('SELECT 1 FROM sources WHERE id=?').bind(id).first());};
const has=async s=>(await list()).filter(x=>x.startsWith(s.id+':'));
await call(`/api/manual-scores/${cat[1].id}/3?server=cn`,'DELETE',null,cookie);await drop();ok('what was deleted does not come back',!(await has(cat[1])).length,await list());
// Deleted or changed on the website while the source is being removed: what is newer stays.
id=await bind();await say(cat[1],1006000);await say(cat[2],1006000);
ok('both are held',(await has(cat[1])).some(r=>r.endsWith(':1006000'))&&(await has(cat[2])).some(r=>r.endsWith(':1006000')),await list());
{const batch=DB.batch.bind(DB);let raced=false;DB.batch=async ops=>{
  if(!raced){raced=true;const later=Date.now()+60000,put=(s,r)=>DB.prepare("UPDATE sources SET payload=json_set(payload,?,json(?)) WHERE user_id=? AND provider='manual' AND friend_code='manual'").bind(`$.records."${s.id}:3:cn"`,JSON.stringify(r),uid).run();
   await put(cat[1],{deleted:true,updated_at:later});await put(cat[2],{id:cat[2].id,level_index:3,score:999000,server:'cn',manual:true,updated_at:later});}
  return batch(ops);};
 try{await drop();}finally{DB.batch=batch;}ok('raced',raced);}
ok('a newer deletion wins',!(await has(cat[1])).length,await list());ok('a newer score wins',(await has(cat[2])).join()===`${cat[2].id}:3:cn:999000`,await list());
// Taken back after its source went, and once another one is bound.
id=await bind();await say(cat[0],1005000);await drop();ok('kept',(await has(cat[0])).length===1,await list());
id=await bind();const back=await qq(`撤销传分 ${cat[0].id} MAS`);ok('taken back once bound again',!(await has(cat[0])).length,back);
id&&await say(cat[0],1005000);await drop();await qq(`撤销传分 ${cat[0].id} MAS`);ok('taken back without a source',!(await has(cat[0])).length,await list());
// One for each of two servers: only the last one sent is taken back.
id=await bind();await say(cat[0],1005000);await drop();id=await bind('r1','rinnet');await say(cat[0],1006000);await drop();ok('one for each',(await has(cat[0])).length===2,await list());
await qq(`撤销传分 ${cat[0].id} MAS`);ok('the other server keeps its own',(await has(cat[0])).join()===`${cat[0].id}:3:cn:1005000`,await list());
// The website changes it just before it is taken back.
{const prepare=DB.prepare.bind(DB);let raced=false;DB.prepare=sql=>{if(!sql.includes('json_extract(payload,?1) IS ?4'))return prepare(sql);const real=prepare(sql);return {bind:(...v)=>({run:async()=>{raced=true;const same=JSON.parse(v[3]).updated_at;await prepare("UPDATE sources SET payload=json_set(payload,?,json(?)) WHERE user_id=? AND provider='manual' AND friend_code='manual'").bind(`$.records."${cat[0].id}:3:cn"`,JSON.stringify({score:1007000,server:'cn',updated_at:same}),uid).run();return real.bind(...v).run();}})};};
 let said;try{said=await qq(`撤销传分 ${cat[0].id} MAS`);}finally{DB.prepare=prepare;}ok('changed meanwhile: not taken back',raced&&said.includes('没有生效')&&(await has(cat[0])).join()===`${cat[0].id}:3:cn:1007000`,said);}
await call(`/api/manual-scores/${cat[0].id}/3?server=cn`,'DELETE',null,cookie);
// Another source of the same server holds a newer one: taking back the older leaves it.
id=await bind();await say(cat[7],1005000);await drop();const pair=[await bind('c1'),await bind('c2')];await say(cat[8],1005000);
const used=(await DB.prepare("SELECT id FROM sources WHERE user_id=? AND provider='fish' AND json_type(preferences,'$._scoreOverrides')='object'").bind(uid).all()).results.map(r=>r.id);ok('one of the two is used',used.length===1&&pair.includes(used[0]),used);
id=pair.find(x=>x!==used[0]);await DB.prepare("UPDATE sources SET preferences=json_set(preferences,'$._scoreOverrides',json(?)) WHERE id=?").bind(JSON.stringify({[cat[7].id+':3']:{score:1008000,server:'cn',bot:true,updatedAt:Date.now()+50}}),id).run();
await qq(`撤销传分 ${cat[7].id} MAS`);ok('the newer one of another source stays',(await has(cat[7])).join()===`${cat[7].id}:3:cn:1008000`,await has(cat[7]));
await drop();ok('and once that source goes',(await has(cat[7])).join()===`${cat[7].id}:3:cn:1008000`,await has(cat[7]));id=used[0];await drop();
// Entered on the website: not the bot's to take back.
const typed=await call('/api/manual-scores','POST',{id:cat[0].id,level_index:3,score:1001000},cookie);ok('entered',typed.status===200,typed);
await qq(`撤销传分 ${cat[0].id} MAS`);ok('what the website entered stays',(await has(cat[0])).length===1,await list());
await call(`/api/manual-scores/${cat[0].id}/3`,'DELETE',null,cookie);
// Held by earlier versions where only the bot looked.
await DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,synced_at) VALUES(?,?,'manual','manual','','{}','{\"scores\":[]}',?,1)").bind(randomUUID(),uid,JSON.stringify({_scoreOverrides:{[cat[30].id+':3']:{score:1002000,updatedAt:Date.now()}}})).run();
await say(cat[3],1009000);ok('old ones are listed',(await has(cat[30])).join()===`${cat[30].id}:3::1002000`,await list());
await qq(`撤销传分 ${cat[30].id} MAS`);ok('old ones can be taken back',!(await has(cat[30])).length,await list());
const held=await DB.prepare("SELECT count(*) n FROM sources WHERE user_id=? AND provider='manual' AND json_type(preferences,'$._scoreOverrides') IS NOT NULL").bind(uid).first();ok('and are held in one place',held.n===0,held);
// The source goes while a score is on its way: say so.
id=await bind();{const prepare=DB.prepare.bind(DB);DB.prepare=sql=>{if(sql.includes('json_set(CASE WHEN json_type')){DB.prepare=prepare;const real=prepare(sql);return {bind:(...v)=>({run:async()=>{await prepare('DELETE FROM sources WHERE id=?').bind(id).run();return real.bind(...v).run();}})};}return prepare(sql);};
 let said;try{said=await say(cat[0],1005000);}finally{DB.prepare=prepare;}ok('not reported as kept',said.includes('没有生效'),said);}
// Taking back a file keeps the scores sent meanwhile.
const file=await call('/api/import/file','POST',{format:'csv',region:'cn',name:'file',scores:[{id:cat[5].id,level_index:3,score:900000}]},cookie);ok('file bound',file.status===200,file);
id=file.data.sourceId;await say(cat[0],1005000);const undone=await call('/api/import/file/'+id+'/undo','POST',{revision:file.data.meta.importRevision},cookie);
ok('file taken back',undone.data.deleted===true,undone);ok('its score stays',(await has(cat[0])).length===1,await list());
// A correction made on the website is an edit of the archive.
{const f=await call('/api/import/file','POST',{format:'csv',region:'cn',name:'edited',scores:[{id:cat[6].id,level_index:3,score:900000}]},cookie),fid=f.data.sourceId;
 await DB.prepare("UPDATE sources SET preferences=json_set(preferences,'$._scoreOverrides',json(?)) WHERE id=?").bind(JSON.stringify({[cat[6].id+':3']:{score:950000,base:900000,updatedAt:1}}),fid).run();
 const r=await call('/api/import/file/'+fid+'/undo','POST',{revision:f.data.meta.importRevision},cookie);ok('an edited archive is not taken back',r.status===409,r);await DB.prepare('DELETE FROM sources WHERE id=?').bind(fid).run();}
id=await bind();await say(cat[4],1009000);ok('sent',(await has(cat[4])).some(x=>x.endsWith(':1009000')),await list());await drop('?history=delete');ok('deleting everything includes them',!(await has(cat[4])).some(x=>x.endsWith(':1009000')),await list());
globalThis.fetch=realFetch;DB.close();
console.log('Passed: scores sent to the bot are kept when their source goes.');
