// Scores that the catalogue shown does not have are told next to the picture, and only then.
import assert from 'node:assert/strict';
import {createHash,createPrivateKey,sign,randomUUID} from 'node:crypto';
import worker from '../worker/index.js';
import {localDB} from '../scripts/local-db.mjs';
const DB=localDB(),secret='synthetic-secret-for-this-check',env={DB,DATA_KEY:'ab'.repeat(32),LXNS_CATALOG_VERSION:'24000',QQ_BOT_APP_ID:'12345678',QQ_BOT_SECRET:secret,QQ_BOT_LINKS:'1',QQ_BOT_TEST_RENDER:'1',PUBLIC_ORIGIN:'https://test.local'};
const pk=createPrivateKey({key:Buffer.concat([Buffer.from('302e020100300506032b657004220420','hex'),Buffer.from(secret.repeat(32)).subarray(0,32)]),format:'der',type:'pkcs8'});
const replies=[];const realFetch=globalThis.fetch;
globalThis.fetch=async(u,o)=>{u=String(u);if(u.includes('getAppAccessToken'))return Response.json({access_token:'t',expires_in:7200});if(u.includes('/files'))return Response.json({file_info:'f'});if(u.includes('qq.com')){replies.push(JSON.parse(o.body).content);return Response.json({id:'r'});}if(u.includes('alias'))return Response.json({success:true,data:{aliases:[]}});throw Error('offline');};
let n=0;
const call=async(p,m='GET',b=null,c='')=>{const r=await worker.fetch(new Request('https://test.local'+p,{method:m,headers:{Origin:'https://test.local','Content-Type':'application/json',Cookie:c},...b?{body:JSON.stringify(b)}:{}}),env,{waitUntil(){}});return {data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};};
const reg=await call('/api/auth/register','POST',{username:'hidden_scores_a',password:'a long enough password'}),uid=(await call('/api/session','GET',null,reg.cookie)).data.user.id;
const qq=async text=>{const stamp=String(Math.floor(Date.now()/1000)),body=JSON.stringify({op:0,t:'GROUP_AT_MESSAGE_CREATE',d:{id:'m'+(++n),group_openid:'g',author:{member_openid:'m'},content:text}}),tasks=[];const at=replies.length;
 await worker.fetch(new Request('https://test.local/api/qq-bot/webhook',{method:'POST',body,headers:{'X-Bot-Appid':'12345678','X-Signature-Timestamp':stamp,'X-Signature-Ed25519':sign(null,Buffer.from(stamp+body),pk).toString('hex')}}),env,{waitUntil:p=>tasks.push(p)});while(tasks.length)await tasks.shift();return replies.slice(at).join(' / ');};
await qq('状态').catch(()=>{});
await DB.prepare('INSERT OR REPLACE INTO qq_bot_links132(qq_id,user_id,linked_at) VALUES(?,?,?)').bind(createHash('sha256').update('group:g:m').digest('hex'),uid,Date.now()).run();
const chartsOf=async(region,version)=>(await call(`/api/catalog/query?region=${region}&constantVersion=${version}`)).data.songs.flatMap(s=>s.difficulties.filter(d=>d.difficulty<5).map(d=>({id:s.id,level_index:d.difficulty,level:d.level})));
const keyOf=c=>c.id+':'+c.level_index,cn=new Set((await chartsOf('cn',24527)).map(keyOf)),jp=await chartsOf('jp',25500);
const level=l=>jp.filter(c=>c.level===l),missing=l=>level(l).filter(c=>!cn.has(keyOf(c))).length;
assert.ok(missing('15+')>0&&missing('15')>0,'the Japanese version has charts the Chinese one does not');
const bind=(provider,preferences={},region='jp',scores=[...level('15'),...level('15+')].map(({id,level_index})=>({id,level_index,score:1005000})))=>{const id=randomUUID();return DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,synced_at) VALUES(?,?,?,?,?,'{}',?,?,?)")
 .bind(id,uid,provider,provider,id,JSON.stringify({player:{name:'x'},scores,...region?{jsonCatalog:region}:{},meta:{}}),JSON.stringify(preferences),Date.now()).run();};
const drop=()=>DB.prepare('DELETE FROM sources WHERE user_id=?').bind(uid).run();
const told=(said,count,what)=>assert.equal(Number(said.match(/还有 (\d+) 张成绩不在/)?.[1]||0),count,what+': '+said);

await bind('json',{_server:'cn'});
told(await qq('分数列表 15+'),missing('15+'),'a Japanese file placed with the Chinese version, by level');
told(await qq('b50'),missing('15')+missing('15+'),'all of them elsewhere');
assert.match(await qq('b50'),/^国服 · 中二节奏2027\n还有 \d+ 张成绩不在国服曲库，加「日服」可看$/);
told(await qq('分数列表 15+ 日服'),0,'the region the command names');
told(await qq('分数列表 15+ 国服'),0,'the region the command names');
await drop();await bind('rinnet');told(await qq('分数列表 15+'),0,'a private server in its own region');
await drop();await bind('rinnet',{libraryRegion:'cn'});told(await qq('分数列表 15+'),missing('15+'),'a private server shown in the Chinese catalogue');
await drop();await bind('fish',{},'');told(await qq('b50'),0,'a source of the region shown');
// Songs deleted in the region shown have a setting of their own. A direct sync of the Chinese version does not say its region.
const jpKeys=new Set(jp.map(keyOf)),deleted=(await chartsOf('cn',24527)).filter(c=>!jpKeys.has(keyOf(c))).map(({id,level_index})=>({id,level_index,score:1005000}));
await drop();await bind('direct',{libraryRegion:'jp'},'',deleted);told(await qq('b50'),0,'songs deleted there');
globalThis.fetch=realFetch;DB.close();
console.log('Passed: scores left out by the catalogue are told.');
