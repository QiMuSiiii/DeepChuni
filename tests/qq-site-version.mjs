// The bot counts a player's scores by the version the website shows them in, unless the command names one.
import assert from 'node:assert/strict';
import {createHash,createPrivateKey,sign,randomUUID} from 'node:crypto';
import worker from '../worker/index.js';
import {localDB} from '../scripts/local-db.mjs';
const DB=localDB(),secret='synthetic-secret-for-this-check',env={DB,DATA_KEY:'ab'.repeat(32),LXNS_CATALOG_VERSION:'24000',QQ_BOT_APP_ID:'12345678',QQ_BOT_SECRET:secret,QQ_BOT_LINKS:'1',PUBLIC_ORIGIN:'https://test.local'};
const pk=createPrivateKey({key:Buffer.concat([Buffer.from('302e020100300506032b657004220420','hex'),Buffer.from(secret.repeat(32)).subarray(0,32)]),format:'der',type:'pkcs8'});
const replies=[];const realFetch=globalThis.fetch;globalThis.fetch=async(u,o)=>{u=String(u);if(u.includes('getAppAccessToken'))return Response.json({access_token:'t',expires_in:7200});if(u.includes('qq.com')){replies.push(JSON.parse(o.body).content);return Response.json({id:'r'});}if(u.includes('alias'))return Response.json({success:true,data:{aliases:[]}});throw Error('offline');};
let n=0;const ok=(what,value,seen)=>assert.ok(value,what+' '+JSON.stringify(seen??''));
const call=async(p,m='GET',b=null,c='')=>{const r=await worker.fetch(new Request('https://test.local'+p,{method:m,headers:{Origin:'https://test.local','Content-Type':'application/json',Cookie:c},...b?{body:JSON.stringify(b)}:{}}),env,{waitUntil(){}});return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};};
const reg=await call('/api/auth/register','POST',{username:'qq_site_a',password:'a long enough password'}),cookie=reg.cookie,uid=(await call('/api/session','GET',null,cookie)).data.user.id;
const link=()=>DB.prepare('INSERT OR REPLACE INTO qq_bot_links132(qq_id,user_id,linked_at) VALUES(?,?,?)').bind(createHash('sha256').update('group:g:m').digest('hex'),uid,Date.now()).run();
const qq=async text=>{const stamp=String(Math.floor(Date.now()/1000)),body=JSON.stringify({op:0,t:'GROUP_AT_MESSAGE_CREATE',d:{id:'m'+(++n),group_openid:'g',author:{member_openid:'m'},content:text}}),tasks=[];const at=replies.length;
 await worker.fetch(new Request('https://test.local/api/qq-bot/webhook',{method:'POST',body,headers:{'X-Bot-Appid':'12345678','X-Signature-Timestamp':stamp,'X-Signature-Ed25519':sign(null,Buffer.from(stamp+body),pk).toString('hex')}}),env,{waitUntil:p=>tasks.push(p)});while(tasks.length)await tasks.shift();return replies.slice(at).join(' / ');};
await qq('状态').catch(()=>{});await link();
const songsOf=async(region,version)=>(await call(`/api/catalog/query?region=${region}&constantVersion=${version}`)).data.songs;
const constantOf=(songs,id)=>songs.find(s=>s.id===id)?.difficulties.find(d=>d.difficulty===3)?.level_value;
const [xverse,plus]=[await songsOf('jp',24000),await songsOf('jp',25500)];
// A chart whose constant changed after X-VERSE.
const moved=xverse.find(s=>constantOf(xverse,s.id)&&constantOf(plus,s.id)&&constantOf(xverse,s.id)!==constantOf(plus,s.id));
assert.ok(moved);
const bind=async(provider,meta={},preferences={},readAt=Date.now(),region=provider==='fish'?'':'jp')=>{const id=randomUUID();await DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,synced_at) VALUES(?,?,?,?,?,'{}',?,?,?)")
 .bind(id,uid,provider,provider,id,JSON.stringify({player:{name:'x'},scores:[{id:moved.id,level_index:3,score:1005000}],...region?{jsonCatalog:region}:{},meta}),JSON.stringify(preferences),readAt).run();return id;};
const drop=()=>DB.prepare('DELETE FROM sources WHERE user_id=?').bind(uid).run();
const listed=async()=>(await call('/api/sources','GET',null,cookie)).data.sources;
const says=async(text,scope,constant,what)=>{const said=await qq(text);ok(what,said.startsWith(scope+' · ')&&(constant==null||said.includes(' · '+constant.toFixed(1))),said);};
const ask='查分 '+moved.id+' MAS';

await bind('rinnet',{romVersion:'2.40.00'});
assert.equal((await listed())[0].gameVersion,24000,'the website is told as well');
await says(ask,'日服 · X-VERSE',constantOf(xverse,moved.id),'by what the server runs');
// A summary from before it told the version, which the next sync would replace.
await DB.prepare("UPDATE sources SET summary_meta=json_remove(summary_meta,'$.gameVersion') WHERE user_id=?").bind(uid).run();
assert.equal((await listed())[0].gameVersion,24000,'an old summary');
await says(ask,'日服 · X-VERSE',constantOf(xverse,moved.id),'an old summary');
await says(ask+' MATE+','日服 · MATE PLUS',constantOf(plus,moved.id),'the command comes first');
// Another source of the same server has seen an update since; one of another server says nothing about it.
await bind('json',{gameVersion:24500},{_server:'rinnet'},1);await bind('munet',{romVersion:'2.55.00'},{},2);
await says(ask,'日服 · X-VERSE-X',null,'the newest any of its sources saw');
await drop();await bind('rinnet');
await says(ask,'日服 · MATE PLUS',constantOf(plus,moved.id),'without a word from the server, as before');
await drop();await bind('rinnet',{romVersion:'2.40.00'},{libraryRegion:'jp',constantVersion:25000});
await says(ask,'日服 · MATE',null,'what was chosen on the website comes before the server');
// A file placed with a private server counts there, though every song of it is in the Chinese version too.
await drop();await bind('json',{gameVersion:24000},{_server:'rinnet'},Date.now(),'cn');await says(ask,'日服 · X-VERSE',constantOf(xverse,moved.id),'a file placed with it');
// The Chinese version, by the choice on the website or without one.
const cn=(await songsOf('cn',23026)).find(s=>constantOf([s],s.id));
const own='查分 '+cn.id+' MAS';
await drop();await bind('fish');await says(own,'国服 · 中二节奏2027',null,'the default');
await drop();await bind('fish',{},{libraryRegion:'cn',constantVersion:23026});await says(own,'国服 · 中二节奏2026',constantOf([cn],cn.id),'the choice');
await says(own+' 日服','日服 · MATE PLUS',null,'a choice for one region is none for another');
// 综合 goes by its first source, as on the website, whatever region the others are from.
await drop();{
 const first=await bind('fish'),second=await bind('rinnet',{romVersion:'2.40.00'},{},1),choose=order=>DB.prepare('UPDATE users SET preferences_json=? WHERE id=?').bind(JSON.stringify({serverView:{view:'all',servers:{},all:{mode:'best',order,off:[]},manual:'cn',sig:''}}),uid).run();
 const {preferences_json:kept}=await DB.prepare('SELECT preferences_json FROM users WHERE id=?').bind(uid).first();
 await choose([first,second]);await says(own,'国服 · 中二节奏2027',null,'综合, 国服 first');
 await choose([second,first]);await says(ask,'日服 · X-VERSE',constantOf(xverse,moved.id),'综合, a private server first');
 await DB.prepare('UPDATE users SET preferences_json=? WHERE id=?').bind(kept,uid).run();
}
// The Best 50 told after a score is sent is the one of that player's server.
const b50=said=>Number(said.match(/B50：[\d.]+ → ([\d.]+)/)?.[1]);
await drop();await bind('rinnet',{romVersion:'2.40.00'});const older=b50(await qq(`传分 ${moved.id} MAS 1009000`));
await drop();await bind('rinnet');const newer=b50(await qq(`传分 ${moved.id} MAS 1009000`));
const box=songs=>Math.floor((constantOf(songs,moved.id)+2.15)/50*100+1e-6)/100;
await drop();await bind('direct',{},{},Date.now(),'intl');const away=b50(await qq(`传分 ${moved.id} MAS 1009000`)),home=(await songsOf('cn',24527));
ok('without a choice elsewhere as before',away===box(home),[away,box(home)]);
ok('a sent score counts by that version',older===box(xverse)&&newer===box(plus),[older,newer,box(xverse),box(plus)]);
globalThis.fetch=realFetch;DB.close();
console.log('Passed: the bot shows the version of the website.');
