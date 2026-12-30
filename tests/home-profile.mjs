// Whatever shows a player elsewhere shows what the home page does.
import assert from 'node:assert/strict';
import {createHash,createPrivateKey,sign,randomUUID} from 'node:crypto';
import worker from '../worker/index.js';
import {localDB} from '../scripts/local-db.mjs';
const DB=localDB(),secret='synthetic-secret-for-this-check',env={DB,DATA_KEY:'ab'.repeat(32),LXNS_CATALOG_VERSION:'24000',QQ_BOT_APP_ID:'12345678',QQ_BOT_SECRET:secret,QQ_BOT_LINKS:'1',PUBLIC_ORIGIN:'https://test.local'};
const pk=createPrivateKey({key:Buffer.concat([Buffer.from('302e020100300506032b657004220420','hex'),Buffer.from(secret.repeat(32)).subarray(0,32)]),format:'der',type:'pkcs8'});
const replies=[];const realFetch=globalThis.fetch;globalThis.fetch=async(u,o)=>{u=String(u);if(u.includes('getAppAccessToken'))return Response.json({access_token:'t',expires_in:7200});if(u.includes('qq.com')){replies.push(JSON.parse(o.body).content);return Response.json({id:'r'});}if(u.includes('alias'))return Response.json({success:true,data:{aliases:[]}});throw Error('offline');};
let n=0;const ok=(what,value,seen)=>assert.ok(value,what+' '+JSON.stringify(seen??''));
const call=async(p,m='GET',b=null,c='')=>{const r=await worker.fetch(new Request('https://test.local'+p,{method:m,headers:{Origin:'https://test.local','Content-Type':'application/json',Cookie:c},...b?{body:JSON.stringify(b)}:{}}),env,{waitUntil(){}});return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};};
const reg=await call('/api/auth/register','POST',{username:'home_profile_a',password:'a long enough password'}),cookie=reg.cookie,uid=(await call('/api/session','GET',null,cookie)).data.user.id;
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

// The home page shows 综合, with a source of the Chinese version and one of a private server.
const cnSongs=await songsOf('cn',24527),shared=cnSongs.find(s=>s.id!==moved.id&&constantOf(cnSongs,s.id)&&constantOf(xverse,s.id)),own='查分 '+shared.id+' MAS';
const put=(id,scores)=>DB.prepare("UPDATE sources SET payload=json_set(payload,'$.scores',json(?)) WHERE id=?").bind(JSON.stringify(scores),id).run();
const choose=(view,order,off=[])=>DB.prepare('UPDATE users SET preferences_json=? WHERE id=?').bind(JSON.stringify({serverView:{view,servers:{},all:{mode:'best',order,off},manual:'cn',sig:''}}),uid).run();
const cn=await bind('fish'),priv=await bind('rinnet',{romVersion:'2.40.00'},{},1);
await put(cn,[{id:shared.id,level_index:3,score:990000}]);await put(priv,[{id:shared.id,level_index:3,score:1008000}]);
await DB.prepare("INSERT INTO user_showcase199(user_id,handle,showcase_enabled,rival_enabled,bio,pinned_json,updated_at) VALUES(?,?,1,1,'','[]',?)").bind(uid,'home-profile',Date.now()).run();
const page=async()=>(await worker.fetch(new Request('https://test.local/u/home-profile'),env,{waitUntil(){}})).text();
const player=async()=>(await call('/api/v1/player/home-profile')).data.player;
// A rival, whose home page puts two sources together as well.
const other=await call('/api/auth/register','POST',{username:'home_profile_b',password:'a long enough password'}),bid=(await call('/api/session','GET',null,other.cookie)).data.user.id;
for(const [id,provider,score,server] of [['rival-cn','fish',980000,''],['rival-jp','rinnet',1009000,'jp']])
 await DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,synced_at) VALUES(?,?,?,?,?,'{}',?,'{}',?)").bind(id,bid,provider,provider,id,JSON.stringify({player:{name:'y'},scores:[{id:shared.id,level_index:3,score}],...server?{jsonCatalog:server}:{}}),Date.now()).run();
await DB.prepare('UPDATE users SET preferences_json=? WHERE id=?').bind(JSON.stringify({serverView:{view:'all',servers:{},all:{mode:'best',order:['rival-cn','rival-jp'],off:[]},manual:'cn',sig:''}}),bid).run();
await DB.prepare("INSERT INTO user_showcase199(user_id,handle,showcase_enabled,rival_enabled,bio,pinned_json,updated_at) VALUES(?,?,1,1,'','[]',?)").bind(bid,'home-rival',Date.now()).run();
await DB.prepare("INSERT INTO user_rivals199(user_id,rival_user_id,alias,created_at) VALUES(?,?,'',?)").bind(uid,bid,Date.now()).run();
const compared=async()=>(await call(`/api/rivals/${bid}/compare`,'GET',null,cookie)).data;
// The first source gives the region and the constants, everywhere.
for(const [order,region,version,name] of [[[cn,priv],'cn',24527,'国服 · 中二节奏2027'],[[priv,cn],'jp',24000,'日服 · X-VERSE']]){
 await choose('all',order);
 const said=await qq(own),shown=await page(),open=await player(),songs=region==='cn'?cnSongs:xverse;
 ok('the bot',said.startsWith(name)&&said.includes('1,008,000')&&said.includes(' · '+constantOf(songs,shared.id).toFixed(1)),said);
 ok('the showcase',shown.includes(name)&&shown.includes('1,008,000'),shown.match(/class="handle">[^<]*/)?.[0]);
 const {scope,pairs}=await compared();ok('the comparison',scope?.region===region&&scope.version===version&&pairs.some(p=>p.id===shared.id&&p.myScore===1008000&&p.rivalScore===1009000),{scope,pairs});
 ok('the open API',open.region===region&&open.version===version&&open.rating>0,open);
}
// A server by itself takes nothing from the other one.
await choose('cn',[cn,priv]);
ok('one server',(await qq(own)).includes('990,000')&&!(await page()).includes('1,008,000'));
// A to-do is done once the home page shows the score, not when some other source has it.
await DB.prepare("INSERT INTO user_todos(id,user_id,song_id,difficulty,target_type,target_value,note,status,created_at,updated_at) VALUES('todo',?,?,3,'score',1007500,'','pending',?,?)").bind(uid,shared.id,Date.now(),Date.now()).run();
const status=async()=>(await DB.prepare("SELECT status FROM user_todos WHERE id='todo'").first()).status;
await qq(`传分 ${shared.id} MAS 1000000`);assert.equal(await status(),'pending','the private server has it, 国服 has not');
// The receipt goes by what the home page has before and after.
await choose('all',[cn,priv]);
const lower=await qq(`传分 ${shared.id} MAS 1001000`);ok('lower than what is shown',lower.includes('1,008,000')&&lower.includes('覆盖'),lower);
const forced=await qq(`传分 ${shared.id} MAS 1001000 覆盖`);ok('kept, but not what is shown',/分数：1,008,000[^→]*→ 1,008,000/.test(forced)&&forced.includes('首页仍采用更高的成绩')&&forced.includes('(+0.00)'),forced);
assert.equal(await status(),'done','综合 shows the score');
const undone=await qq(`撤销传分 ${shared.id} MAS`);ok('what is left',undone.includes('1,008,000'),undone);
// Who never said anything about entered scores has one counted as soon as it is entered. Turned off by hand, they stay off.
const prefs=async v=>v===undefined?JSON.parse((await DB.prepare('SELECT preferences_json p FROM users WHERE id=?').bind(uid).first()).p||'{}'):DB.prepare('UPDATE users SET preferences_json=? WHERE id=?').bind(JSON.stringify(v),uid).run();
await DB.prepare("DELETE FROM sources WHERE user_id=? AND id<>?").bind(uid,cn).run();await prefs({mergeStrategy:'single'});
const first=await qq(`传分 ${shared.id} MAS 1002000`);ok('counted at once',/→ 1,002,000/.test(first)&&!first.includes('没有计入')&&(await qq(own)).includes('1,002,000'),first);
await prefs({serverView:{view:'cn',servers:{cn:{mode:'best',order:[],off:['manual']}},manual:'cn',sig:''}});
const refused=await qq(`传分 ${shared.id} MAS 1003000`);ok('turned off by hand',refused.includes('首页没有计入手动成绩')&&(await qq(own)).includes('990,000'),refused);
assert.deepEqual((await prefs()).serverView.servers.cn.off,['manual']);
globalThis.fetch=realFetch;DB.close();
console.log('Passed: the bot, the showcase, the open API and to-dos follow the home page.');
