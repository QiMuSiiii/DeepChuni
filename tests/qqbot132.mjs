import assert from 'node:assert/strict';
import {createPrivateKey,createPublicKey,createHash,createHmac,sign,verify} from 'node:crypto';
import worker from '../worker/index.js';
import {localDB} from '../scripts/local-db.mjs';
import {readFileSync} from 'node:fs';

const buildVersion=JSON.parse(readFileSync(new URL('../VERSION.json',import.meta.url),'utf8')).version;

const db=localDB(),secret='synthetic-qq-app-secret-for-test';
const env={DB:db,QQ_BOT_APP_ID:'12345678',QQ_BOT_SECRET:secret,QQ_BOT_LINKS:'1',QQ_BOT_TEST_RENDER:'1',PUBLIC_ORIGIN:'https://deepchuni.test'};
const endpoint=env.PUBLIC_ORIGIN+'/api/qq-bot/webhook';
const bindingPage=env.PUBLIC_ORIGIN+'/qq-bot';
const headers={'X-Bot-Appid':env.QQ_BOT_APP_ID};
const seed=Buffer.from(secret.repeat(32)).subarray(0,32);
const privateKey=createPrivateKey({key:Buffer.concat([Buffer.from('302e020100300506032b657004220420','hex'),seed]),format:'der',type:'pkcs8'});
const timestamp=String(Math.floor(Date.now()/1000)),demoToken='synthetic-test-token';
const replies=[],tasks=[],cachedReads=[],tokenFetches=[];
const botSecrets=new Map([[env.QQ_BOT_APP_ID,secret]]);
let failFirstToken=true,failFirstReply=true,extra401Once=true;
const fetchOriginal=globalThis.fetch;
globalThis.fetch=async(url,options)=>{
 if(String(url).endsWith('/chunithm/alias/list'))return Response.json({success:true,data:{aliases:[{song_id:2339,aliases:['测试外号']}]}});
 assert.equal(options.redirect,'manual');
 const data=JSON.parse(options.body);
 if(url==='https://bots.qq.com/app/getAppAccessToken'||url==='https://api.bot.qq.com/app/getAppAccessToken'){
  const expected=botSecrets.get(String(data.appId));
  assert.ok(expected,'unexpected appId token request: '+data.appId);
  assert.equal(data.clientSecret,expected);
  tokenFetches.push(String(data.appId));
  if(url.startsWith('https://bots.qq.com')&&failFirstToken){failFirstToken=false;throw new TypeError('network connection lost');}
  const tok=String(data.appId)===env.QQ_BOT_APP_ID?demoToken:'synthetic-extra-token';
  return Response.json({access_token:tok,expires_in:7200});
 }
 assert.match(url,/^https:\/\/api\.(?:bot|sgroup)\.qq\.com\/v2\/(?:groups\/group-(?:[ab]|v197)|users\/(?:member-[abc]|legacy-member|u-(?:admin|dm-ok|dm-fail)-197))\/(?:messages|files)$/);
 assert.ok(['QQBot '+demoToken,'QQBot synthetic-extra-token'].includes(options.headers.Authorization),'authorization token must belong to a configured bot');
 if(options.headers.Authorization==='QQBot synthetic-extra-token'&&extra401Once&&data.msg_id==='extra-401-once'){extra401Once=false;return new Response(JSON.stringify({code:11244,message:'token expired'}),{status:401});}
 if(url.includes('/v2/users/u-dm-fail-197/'))return new Response(JSON.stringify({code:304023,message:'dm forbidden'}),{status:403});
 if(url.endsWith('/files')){
  assert.equal(data.file_type,1);
  assert.equal(data.srv_send_msg,false);
  assert.match(data.url,/^https:\/\/deepchuni\.test\/api\/qq-bot\/(?:image\/[a-f0-9]{64}\.(?:png|jpg)|constant-image\/jp-25000-14p-all\.jpg(?:\?v=[a-f0-9]+)?|help-image\/[a-z]+-[gd]\.jpg|version-image\/[a-z0-9_-]+\.jpg(?:\?v=[a-f0-9]+)?)$/);
  return Response.json({file_info:'test-file-info'});
 }
 assert.ok([0,7].includes(data.msg_type));
 assert.ok([1,2].includes(data.msg_seq));
 if(data.msg_type===7)assert.deepEqual(data.media,{file_info:'test-file-info'});
 if(url.startsWith('https://api.bot.qq.com')&&failFirstReply&&data.msg_type===0&&data.msg_seq===1){failFirstReply=false;return new Response('',{status:503});}
 replies.push({...data,_url:url});
 return Response.json({id:'mock-reply-'+data.msg_id});
};
const context={waitUntil:promise=>tasks.push(promise)};
const callback=async(payload,signature=null,stamp=timestamp,appHeaders=headers)=>{
 const body=JSON.stringify(payload);
 const signed=signature??sign(null,Buffer.from(stamp+body),privateKey).toString('hex');
 return worker.fetch(new Request(endpoint,{method:'POST',body,headers:{...appHeaders,'X-Signature-Ed25519':signed,'X-Signature-Timestamp':stamp}}),env,context);
};
let seq=0;
const message=(content,member='member-a',id=String(++seq),direct=false,extra={})=>({op:0,t:direct?'C2C_MESSAGE_CREATE':'GROUP_AT_MESSAGE_CREATE',d:{
 id,group_openid:extra.groupId||'group-a',
 author:{...(direct?{user_openid:member}:{member_openid:member}),...(extra.unionOpenid?{union_openid:extra.unionOpenid}:{})},
 content
}});
async function command(content,member,id,direct=false,extra={}){
 const result=await callback(message(content,member,id,direct,extra));
 assert.equal(result.status,200);
 assert.deepEqual(await result.json(),{op:12,d:0});
 await Promise.all(tasks.splice(0));
 return replies.at(-1)?.content;
}
try{
 const token='test-qq-challenge';
 const validation=await callback({op:13,d:{plain_token:token,event_ts:timestamp}});
 assert.equal(validation.status,200);
 const challenge=await validation.json();
 assert.equal(challenge.plain_token,token);
 assert.equal(verify(null,Buffer.from(timestamp+token),createPublicKey(privateKey),Buffer.from(challenge.signature,'hex')),true);
 assert.equal((await callback(message('帮助'),'0'.repeat(128))).status,401);
 assert.equal((await callback(message('帮助'),null,String(Number(timestamp)-301))).status,401);
 assert.equal((await callback({op:13,d:{plain_token:token,event_ts:timestamp}},null,timestamp,{})).status,401);
 assert.equal((await callback(message('帮助'),null,timestamp,{'X-Bot-Appid':'55555555'})).status,401);
 assert.equal(tasks.length,0);
 assert.equal((await callback(message('帮助'),null,timestamp,{})).status,200);
 await Promise.all(tasks.splice(0));
 assert.equal(replies.at(-1).msg_type,7,'help must reply as pure one-image infographic');
 assert.equal(replies.at(-1).content,undefined,'help infographic must not output text content');
 assert.equal(failFirstToken,false);
 assert.equal((await worker.fetch(new Request(env.PUBLIC_ORIGIN+'/api/qq-bot/connection'),env)).status,404);

 await command('<@!12345678> /帮助');
 assert.equal(replies.at(-1).msg_type,7);
 assert.equal(replies.at(-1).content,undefined);
 await command('@大肥鹅 /帮助');
 assert.equal(replies.at(-1).msg_type,7);
 assert.equal(replies.at(-1).content,undefined);
 assert.equal(await command('状态',undefined,undefined,true),'大肥鹅已连接 · '+buildVersion);
 assert.equal(failFirstReply,false);
 await command('/help',undefined,undefined,true);
 assert.equal(replies.at(-1).msg_type,7);
 assert.equal(replies.at(-1).content,undefined);
 assert.equal(await command('<@!12345678> /定数表13+'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.kind,'constants');
 assert.equal(env.__lastRenderSpec?.level,'13+');
 assert.equal(await command('/查歌Daphnis',undefined,undefined,true),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.kind,'song');
 assert.match(String(env.__lastRenderSpec?.songTitle||''),/Daphnis/);
 assert.match(await command('/鸟率15'),/^国服 · 中二节奏2027 · 15 全难度 SSS率.*[0-9.]+%/s);
 assert.match(await command('/鸟加率14+'),/^国服 · 中二节奏2027 · 14\+ 全难度 SSS\+率.*[0-9.]+%/s);
 assert.match(await command('/AJC率15'),/^国服 · 中二节奏2027 · 15 全难度 AJC率.*[0-9.]+%/s);
 assert.match(await command('/随机14'),/^国服 · 中二节奏2027 · 抽选结果.* 14 /s);
 assert.equal(await command('查歌 外神 MAS'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.diffLabel,'MASTER');
 assert.equal(await command('查歌 测试外号 MAS'),'国服 · 中二节奏2027');
 assert.match(String(env.__lastRenderSpec?.songTitle||''),/Daphnis/);
 for(const [query,expectedCaption,songRe,diffLabel,level,constStr] of [
  ['查谱狂命','日服 · MATE PLUS',/狂命/,'MASTER','15','15.2'],
  ['查歌 狂命 MAS','日服 · MATE PLUS',/狂命/,'MASTER','15','15.2'],
  ['查谱 outrage','国服 · 中二节奏2027',/OUTRAGE/,'MASTER','15','15.4'],
  ['查谱面 OUTRAGE EXP','国服 · 中二节奏2027',/OUTRAGE/,'EXPERT',null,null],
  ['查谱 星界のプレアデス MAS','日服 · MATE PLUS',/星界のプレアデス/,'MASTER','13','13.0']
 ]){
  assert.equal(await command(query),expectedCaption,query);
  assert.equal(replies.at(-1).msg_type,7,query);
  assert.equal(env.__lastRenderSpec?.kind,'song-chart',query);
  assert.match(String(env.__lastRenderSpec?.songTitle||''),songRe,query);
  assert.equal(env.__lastRenderSpec?.diffLabel,diffLabel,query);
  if(level)assert.equal(env.__lastRenderSpec?.level,level,query);
  if(constStr)assert.equal(env.__lastRenderSpec?.constStr,constStr,query);
 }
 // v173: maimai DX crossover aliases, JP-only curated aliases, alias pinyin & Kanji simplification
 for(const [query,titleRe,expectedCaption] of [
  ['查歌 汉堡王',/B\.B\.K\.K\.B\.K\.K\./,'国服 · 中二节奏2027'],
  ['查歌 阿泰尔',/Altale/,'国服 · 中二节奏2027'],
  ['查歌 芭蕾舞者',/バレリーコ/,'国服 · 中二节奏2027'],
  ['查歌 潘多拉',/PANDORA PARADOXXX/,'日服 · MATE PLUS'],
  ['查歌 panduola',/PANDORA PARADOXXX/,'日服 · MATE PLUS'],
  ['查歌 毁灭321',/DESTRUCTION 3,2,1/,'日服 · MATE PLUS'],
  ['查歌 豆荚',/DESTRUCTION 3,2,1/,'日服 · MATE PLUS'],
  ['查歌 蜘蛛舞',/スパイダーダンス/,'国服 · 中二节奏2027'],
  ['查歌 u3',/μ3/,'日服 · MATE PLUS'],
  ['查歌 千本樱',/千本桜/,'日服 · MATE PLUS'],
  ['查歌 星界昴宿',/星界のプレアデス/,'日服 · MATE PLUS'],
  ['查歌 waishen',/Tru'nembra/i,'国服 · 中二节奏2027'],
  ['查歌 guzheguang',/Fracture Ray/,'国服 · 中二节奏2027'],
  ['查歌 山茶花 元宇宙',/Metaverse Do Be Like This/,'日服 · MATE PLUS'],
  ['查歌 QUATTUORUX',/QUATTUORUX/,'日服 · MATE PLUS']
 ]){
  assert.equal(await command(query),expectedCaption,query);
  assert.match(String(env.__lastRenderSpec?.songTitle||''),titleRe,query);
 }
 assert.match(await command('查谱 狂命 国服'),/找不到曲目/);
 assert.equal(await command('查谱 outrage 国服'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.kind,'song-chart');
 assert.match(String(env.__lastRenderSpec?.songTitle||''),/OUTRAGE/);
 assert.equal(env.__lastRenderSpec?.constStr,'15.4');
 const beforeImage=replies.length;
 assert.equal(await command('定数表 13+ 3页'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.kind,'constants');
 assert.equal(env.__lastRenderSpec?.level,'13+');
 assert.equal(replies.length,beforeImage+1);
 assert.equal(replies.at(-1).msg_type,7);
 assert.doesNotMatch(replies.at(-1).content,/第.*页/);
 assert.ok(replies.some(r=>r.msg_type===7));
 assert.match(await command('定数查歌 14.8'),/^国服 · 中二节奏2027 · 14\.8.*14\.8 MASTER/s);
 assert.equal(await command('定数表 13 日服 PARADISE LOST'),'日服 · PARADISE LOST');
 assert.match(await command('鸟率 15'),/^国服 · 中二节奏2027 · 15 全难度 SSS率 · rec\+support.*[0-9.]+%/s);
 assert.match(await command('鸟率 15 cr'),/^国服 · 中二节奏2027 · 15 全难度 SSS率 · chunirec.*[0-9.]+%/s);
 assert.match(await command('鸟加率 15 ChuniSupport'),/^国服 · 中二节奏2027 · 15 全难度 SSS\+率 · ChuniSupport.*[0-9.]+%/s);
 assert.match(await command('AJC率 15 ChuniSupport'),/^国服 · 中二节奏2027 · 15 全难度 AJC率 · ChuniSupport.*[0-9.]+%/s);
 // v184: Rate rankings default to ALL difficulties (BAS–ULT); user can optionally filter by difficulty (e.g. mas, ult, exp, mas+ult)
 assert.match(await command('sssp 14.9'),/14\.9 全难度 SSS\+率 · rec\+support.*\[(?:EXP|MAS|ULT)\].*[0-9.]+%/s);
 assert.match(await command('sssp14.9'),/14\.9 全难度 SSS\+率 · rec\+support.*[0-9.]+%/s);
 assert.match(await command('sssp 14.9 mas'),/14\.9 MASTER SSS\+率 · rec\+support.*[0-9.]+%/s);
 assert.match(await command('aj 14.8'),/14\.8 全难度 AJ率 · rec\+support.*[0-9.]+%/s);
 assert.match(await command('AJ率 14.8 cs asc'),/14\.8 全难度 AJ率\(升序\) · ChuniSupport.*[0-9.]+%/s);
 assert.match(await command('fc 14.5'),/14\.5 全难度 FC率 · rec\+support.*[0-9.]+%/s);
 assert.match(await command('sss 14.5-14.9 mas+ult'),/14\.5-14\.9 MAS\+ULT SSS率 · rec\+support.*\[(?:MAS|ULT) 14\.[5-9]\].*[0-9.]+%/s);
 assert.match(await command('sp 14.9'),/14\.9 全难度 S\+率 · ChuniSupport.*[0-9.]+%/s);
 assert.match(await command('sssp 15 ult'),/15 ULTIMA SSS\+率 · rec\+support.*[0-9.]+%/s);
 // v156: Rate rankings default to CN catalog + CN constants; JP catalog keywords switch to JP catalog + JP constants
 const cnRate155=await command('sssp 15.5');
 const cnRate155Explicit=await command('sssp 15.5 国服曲库');
 const jpRate155=await command('sssp 15.5 日服曲库');
 const jpRate155Lead=await command('sssp 日服曲库 15.5');
 const jpRate155Glued=await command('sssp15.5日服');
 assert.match(cnRate155,/^国服 · 中二节奏2027 · 15\.5 全难度 SSS\+率 · rec\+support/);
 assert.equal(cnRate155Explicit.split('\n')[0],cnRate155.split('\n')[0],'国服曲库 must match default CN catalog & CN constants');
 assert.match(jpRate155,/^日服 · MATE PLUS · 15\.5 全难度 SSS\+率 · rec\+support/);
 assert.equal(jpRate155Lead.split('\n')[0],jpRate155.split('\n')[0],'日服曲库 before constant must parse cleanly');
 assert.equal(jpRate155Glued.split('\n')[0],jpRate155.split('\n')[0],'glued 15.5日服 must parse cleanly');
 const cnCnt155=Number(cnRate155.match(/· (\d+) 项/)?.[1]||0);
 const jpCnt155=Number(jpRate155.match(/· (\d+) 项/)?.[1]||0);
 assert.ok(jpCnt155>cnCnt155,`JP MATE PLUS 15.5 (${jpCnt155}) should include JP-exclusive/MATE PLUS charts beyond CN 2027 (${cnCnt155})`);
 assert.match(await command('aj 15 日服曲库 cs'),/^日服 · MATE PLUS · 15 全难度 AJ率 · ChuniSupport/);
 assert.match(await command('aj 15 日服 mate cs'),/^日服 · MATE · 15 全难度 AJ率 · ChuniSupport/);
 assert.match(await command('aj 15 日服 MATE PLUS cs'),/^日服 · MATE PLUS · 15 全难度 AJ率 · ChuniSupport/);
 assert.match(await command('aj 15 日服 MATE+ cs'),/^日服 · MATE PLUS · 15 全难度 AJ率 · ChuniSupport/);
 assert.match(await command('ajc 15 日服 xvx'),/^日服 · X-VERSE-X · 15 全难度 AJC率 · rec\+support/);
 // v313: Default merged rate stats combine site + chunirec + ChuniSupport (post-chunirec MATE charts like Re:Still get ChuniSupport samples!)
 const jpSss150All=await command('sss 15.0 日服 1页');
 assert.match(jpSss150All,/^日服 · MATE PLUS · 15\.0 全难度 SSS率 · rec\+support · \d+ 项/);
 const jpSss150Ext=await command('sss 15.0 日服 仅站外');
 assert.match(jpSss150Ext,/^日服 · MATE PLUS · 15\.0 全难度 SSS率 · 仅站外·rec\+support · \d+ 项/);
 const jpSss150Rec=await command('sss 15.0 日服 rec');
 assert.match(jpSss150Rec,/^日服 · MATE PLUS · 15\.0 全难度 SSS率 · chunirec · \d+ 项/);
 const jpSss150Sup=await command('sss 15.0 日服 support');
 assert.match(jpSss150Sup,/^日服 · MATE PLUS · 15\.0 全难度 SSS率 · ChuniSupport · \d+ 项/);
 assert.match(await command('sss 15.0 日服 mate 1页'),/^日服 · MATE · 15\.0 全难度 SSS率 · rec\+support · \d+ 项/);
 assert.ok(jpSss150All.includes('Re:Still [MAS]')&&/Re:Still \[MAS\] \d+\.\d+%（2874\/4353人）/.test(jpSss150All),'Re:Still [MAS] must receive ChuniSupport samples in default rec+support mode');
 // Seed local site samples for Re:Still (2988:3) & Aiolos (2432:3) and verify 3-way 站内+rec+support sum!
 const sampleNow313=Date.now();
 for(let i=0;i<5;i++){
  const uid='u313-rate-'+i,sid='s313-rate-'+i,skey='k313-rate-'+i;
  await db.prepare("INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at) VALUES(?,?,?,'','',?)").bind(uid,uid,uid,sampleNow313).run();
  await db.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at) VALUES(?,?,'lxns','lxns',?,'','{}',?)").bind(sid,uid,sid,sampleNow313).run();
  await db.prepare('INSERT INTO samples(sample_key,user_id,source_id,version,rating_band,submitted_at,rating) VALUES(?,?,?,?,?,?,?)').bind(skey,uid,sid,24000,16.5,sampleNow313,16.5).run();
  await db.prepare('INSERT INTO sample_charts(sample_key,song_id,difficulty,score,rank,lamp,in_best) VALUES(?,?,?,?,?,?,0)')
   .bind(skey,2988,3,i<3?1008000:1005000,i<3?'sss':'ssp','').run();
  await db.prepare('INSERT INTO sample_charts(sample_key,song_id,difficulty,score,rank,lamp,in_best) VALUES(?,?,?,?,?,?,0)')
   .bind(skey,2432,3,i<4?1008000:1005000,i<4?'sss':'ssp','').run();
 }
 const jpSss150Merged3=await command('sss 15.0 日服');
 assert.match(jpSss150Merged3,/^日服 · MATE PLUS · 15\.0 全难度 SSS率 · 站内\+rec\+support · 61 项/);
 assert.ok(/Re:Still \[MAS\] \d+\.\d+%（2877\/4358人）/.test(jpSss150Merged3),'Re:Still [MAS] must sum site (3/5) + ChuniSupport (2874/4353) = 2877/4358');
 let aiolosLine313='';
 for(let pg=1;pg<=8;pg++){
  const txt=await command('sss 15.0 日服 '+pg+'页');
  const hit=txt.split('\n').find(l=>l.includes('Aiolos [MAS]'));
  if(hit){aiolosLine313=hit;break;}
 }
 assert.ok(/Aiolos \[MAS\] \d+\.\d+%（9965\/16216人）/.test(aiolosLine313),'Aiolos [MAS] must sum site (4/5) + chunirec (7285/12361) + ChuniSupport (2676/3850) = 9965/16216, got: '+aiolosLine313);
 assert.match(await command('sss 15.0 日服 cr'),/^日服 · MATE PLUS · 15\.0 全难度 SSS率 · 站内\+chunirec/);
 assert.match(await command('sss 15.0 日服 cs'),/^日服 · MATE PLUS · 15\.0 全难度 SSS率 · 站内\+ChuniSupport/);
 assert.match(await command('sss 15.0 日服 仅站内'),/^日服 · MATE PLUS · 15\.0 全难度 SSS率 · 仅站内 · 2 项/);
 await db.prepare("DELETE FROM users WHERE id LIKE 'u313-rate-%'").run();
 // v153: Version song list image (查歌 origin / 查歌 crystal plus -> XVX constants & levels)
 assert.equal(await command('查歌 origin'),'日服 · ORIGIN');
 assert.equal(env.__lastRenderSpec?.kind,'version-songs');
 assert.equal(env.__lastRenderSpec?.songVersionName,'ORIGIN');
 assert.equal(replies.at(-1).msg_type,7);
 assert.equal(await command('查歌 crystal plus'),'日服 · CRYSTAL PLUS');
 assert.equal(env.__lastRenderSpec?.songVersionName,'CRYSTAL PLUS');
 assert.equal(replies.at(-1).msg_type,7);
 assert.equal(await command('查歌 origin 紫黑 国服'),'国服 · ORIGIN');
 assert.deepEqual(env.__lastRenderSpec?.difficulties,[3,4]);
 assert.match(await command('查歌 Air MAS'),/用法：查歌|国服 · 中二节奏2027/);
 assert.match(await command('随机 14 MAS'),/MASTER 14/);
 const count=replies.length;
 await command('帮助','member-a','duplicate-1');
 await command('帮助','member-a','duplicate-1');
 assert.equal(replies.length,count+1);
 assert.match(await command('我的OP'),/尚未绑定账号。请打开 DeepChuni「QQ 机器人绑定」页复制 8 位指令绑定。/);

 const account='test-user',sessionToken='a'.repeat(64);
 await db.prepare("INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at) VALUES(?,?,?,'','',?)").bind(account,account,'测试玩家',Date.now()).run();
 await db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)')
  .bind(createHash('sha256').update(sessionToken).digest('hex'),account,Date.now()+60000).run();
 await db.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,synced_at) VALUES(?,?,'csv','csv','test','',?,json_object('libraryRegion','cn'),?)")
  .bind('source-a',account,JSON.stringify({scores:[],player:{name:'PRIVATE-TEST-NAME'}}),Date.now()).run();
 const bindGuide=await command('绑定');
 assert.equal(bindGuide,'登录 DeepChuni 打开 '+bindingPage+'，一键复制 8 位指令「绑定 XXXXXXXX」发给我即可直接绑定！');
 const page=(value,origin=env.PUBLIC_ORIGIN)=>worker.fetch(new Request(bindingPage,{method:'POST',body:value,headers:{
  'Content-Type':'application/x-www-form-urlencoded','Content-Length':String(value.length),Origin:origin,Cookie:'chuni_session='+sessionToken
 }}),env);
 const diagnostic=await worker.fetch(new Request(env.PUBLIC_ORIGIN+'/api/qq-bot/connection',{
  headers:{Cookie:'chuni_session='+sessionToken}
 }),{...env,ADMIN_USER_ID:account,ADMIN_USERNAME:account});
 assert.deepEqual(await diagnostic.json(),{ok:true,stage:'token'});
 assert.equal((await page('action=refresh','https://example.com')).status,403);
 // The removed 12-char legacy flow must stay gone: no form, no 确认绑定 command
 const started=await (await page('action=refresh')).text();
 assert.doesNotMatch(started,/12 位|确认绑定|name="code"/);
 assert.match(await command('绑定 a1b2c3d4e5f6'),/格式不正确/);
 const webCode=started.match(/id="qbQuickCmd">绑定 ([A-HJ-NP-Z2-9]{8})</)[1];
 assert.match(await command('绑定 '+webCode),/绑定成功/);
 assert.equal(await command('我的OP'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.kind,'op');
 assert.equal(await command('等级OP 13+'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.kind,'op');
 assert.equal(env.__lastRenderSpec?.level,'13+');
 assert.equal(await command('分类OP 定数'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.kind,'category');
 assert.equal(env.__lastRenderSpec?.grouping,'定数');
 assert.equal(await command('分数列表 13+'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.kind,'level');
 assert.equal(env.__lastRenderSpec?.level,'13+');
 assert.equal(await command('/分数列表13+'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.level,'13+');
 assert.equal(await command('/我的OP'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.kind,'op');
 assert.equal(await command('/分类OP'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.grouping,'等级');
 env.QQ_BOT_LINKS='0';
 const textList=await command('分数列表 13+');
 assert.equal(textList,'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.kind,'level');
 assert.doesNotMatch(textList,/https?:/);
 const bindText=await command('绑定','member-b');
 assert.match(bindText,/QQ 机器人绑定/);
 assert.doesNotMatch(bindText,/https?:/);
 assert.match(await command('查分 Daphnis MAS'),/未游玩/);
 assert.ok(replies.every(reply=>!String(reply.content||'').includes('PRIVATE-TEST-NAME')));
 assert.match(await command('我的OP','member-b'),/尚未绑定账号。请打开 DeepChuni「QQ 机器人绑定」页复制 8 位指令绑定。/);
 assert.match(await command('我的OP',undefined,undefined,true),/尚未绑定账号。请打开 DeepChuni「QQ 机器人绑定」页复制 8 位指令绑定。/);
 assert.equal(await command('B50'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.kind,'b50');
 assert.equal(await command('分表 AJ50'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.kind,'combo');
 assert.match(String(env.__lastRenderSpec?.command||''),/AJ50/);
 assert.equal(await command('/B50'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.kind,'b50');
 assert.equal(await command('/定数表14+'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.kind,'constants');
 assert.equal(env.__lastRenderSpec?.level,'14+');
 assert.equal(await command('/分表AJ50'),'国服 · 中二节奏2027');
 assert.match(String(env.__lastRenderSpec?.command||''),/AJ50/);
 assert.equal(replies.at(-1).msg_type,7);
 assert.equal(await command('B50 日服 MATE'),'日服 · MATE');
 assert.equal(env.__lastRenderSpec?.kind,'b50');
 assert.equal(await command('/分表低难度OP更高'),'国服 · 中二节奏2027');
 assert.match(String(env.__lastRenderSpec?.command||''),/低难度OP更高/);
 // v151 streamlined commands, 2027/2026 constants, theme flag & score list playedOnly/all filters
 assert.equal(await command('ds 14+'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.kind,'constants');
 assert.equal(env.__lastRenderSpec?.level,'14+');
 assert.equal(await command('ds14+'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.level,'14+');
 assert.match(await command('ds 14.8'),/^国服 · 中二节奏2027 · 14\.8/);
 assert.equal(await command('fs 13+ 已游玩'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.kind,'level');
 assert.equal(env.__lastRenderSpec?.level,'13+');
 assert.equal(env.__lastRenderSpec?.playedOnly,true);
 assert.equal(await command('@大肥鹅 fs12+ 已游玩 mas+ult'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.level,'12+');
 assert.equal(env.__lastRenderSpec?.playedOnly,true);
 assert.deepEqual(env.__lastRenderSpec?.difficulties,[3,4]);
 assert.equal(await command('fs 12+ 紫黑 已游玩'),'国服 · 中二节奏2027');
 assert.deepEqual(env.__lastRenderSpec?.difficulties,[3,4]);
 assert.equal(await command('fs 12+ 已游玩 mas ult'),'国服 · 中二节奏2027');
 assert.deepEqual(env.__lastRenderSpec?.difficulties,[3,4]);
 assert.equal(await command('ds 14+ mas+ult'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.kind,'constants');
 assert.deepEqual(env.__lastRenderSpec?.difficulties,[3,4]);
 assert.equal(await command('fs 13+ 全部'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.playedOnly,false);
 // 定数表 / 分数列表「不分组」：整表按定数或分数连排，其余参数照常生效；默认仍按定数分组。
 assert.equal(await command('ds 14+ 不分组'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.kind,'constants');
 assert.equal(env.__lastRenderSpec?.level,'14+');
 assert.equal(env.__lastRenderSpec?.grouping,'none');
 assert.equal(await command('ds 15.0-15.2 不分组'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.level,'const-range');
 assert.equal(env.__lastRenderSpec?.grouping,'none');
 assert.equal(await command('fs 13+ 不分组 升序 已游玩'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.kind,'level');
 assert.equal(env.__lastRenderSpec?.level,'13+');
 assert.equal(env.__lastRenderSpec?.grouping,'none');
 assert.equal(env.__lastRenderSpec?.ascending,true);
 assert.equal(env.__lastRenderSpec?.playedOnly,true);
 assert.equal(await command('fs 13+'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.grouping,undefined);
 assert.equal(await command('fb 倒挂'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.command,'倒挂');
 assert.equal(await command('b 2026'),'国服 · 中二节奏2026');
 assert.equal(env.__lastRenderSpec?.kind,'b50');
 // v156: Custom B<N> sheet count (b20 / b30 / b40 / b200, max b200, while b2026/b50 stay official B50)
 assert.equal(await command('b2026'),'国服 · 中二节奏2026');
 assert.equal(env.__lastRenderSpec?.kind,'b50');
 assert.equal(await command('b40'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.sheetCount,40);
 assert.equal(replies.at(-1).msg_type,7);
 assert.equal(await command('b30 2026'),'国服 · 中二节奏2026');
 assert.equal(env.__lastRenderSpec?.sheetCount,30);
 assert.equal(await command('b20'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.sheetCount,20);
 assert.equal(await command('B200 jp mate'),'日服 · MATE');
 assert.equal(env.__lastRenderSpec?.sheetCount,200);
 assert.equal(await command('b 40 日服曲库'),'日服 · MATE PLUS');
 assert.equal(env.__lastRenderSpec?.sheetCount,40);
 assert.equal(await command('b 40 JP MATE PLUS'),'日服 · MATE PLUS');
 assert.equal(env.__lastRenderSpec?.version,25500);
 assert.equal(await command('b 40 JP MATE+'),'日服 · MATE PLUS');
 assert.equal(env.__lastRenderSpec?.version,25500);
 assert.equal(await command('b40 MAS'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.command,'MAS b40');
 assert.equal(await command('fb AJ200'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.command,'AJ200');
 assert.match(await command('b201'),/最高支持 B200/);
 assert.equal(replies.at(-1).msg_type,0);
 assert.match(await command('b0'),/最高支持 B200/);
 assert.match(await command('b 300'),/最高支持 B200/);
 assert.match(await command('fb AJ250'),/最高支持 B200/);
 // v157: Mixed B50 commands (CN + MATE & custom counts)
 assert.equal(await command('混合b50 mate'),'国服 · MATE');
 assert.equal(env.__lastRenderSpec?.mixed,true);
 assert.equal(env.__lastRenderSpec?.sheetCount,50);
 assert.equal(await command('b 混合 mate'),'国服 · MATE');
 assert.equal(env.__lastRenderSpec?.mixed,true);
 assert.equal(await command('b50 混合 mate'),'国服 · MATE');
 assert.equal(env.__lastRenderSpec?.mixed,true);
 assert.equal(await command('b50混合 mate'),'国服 · MATE');
 assert.equal(env.__lastRenderSpec?.mixed,true);
 assert.equal(await command('m50 mate'),'国服 · MATE');
 assert.equal(env.__lastRenderSpec?.mixed,true);
 assert.equal(await command('混合b30 mate'),'国服 · MATE');
 assert.equal(env.__lastRenderSpec?.mixed,true);
 assert.equal(env.__lastRenderSpec?.sheetCount,30);
 assert.equal(await command('混合b40 mate'),'国服 · MATE');
 assert.equal(env.__lastRenderSpec?.mixed,true);
 assert.equal(env.__lastRenderSpec?.sheetCount,40);
 assert.match(await command('混合b201'),/最高支持 B200/);
 // v164: Version trophy progress commands (grouped by level, lit/gray trophy plate) & INTL/AIR/ORIGIN support
 assert.equal(await command('版本称号 origin'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.kind,'version-trophy');
 assert.equal(env.__lastRenderSpec?.trophyTier,'Legend');
 assert.equal(env.__lastRenderSpec?.trophyVersionName,'ORIGIN');
 assert.equal(replies.at(-1).msg_type,7);
 assert.equal(await command('tribute sun+'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.trophyTier,'Tribute');
 assert.equal(env.__lastRenderSpec?.trophyVersionName,'SUN PLUS');
 assert.equal(await command('spirit 失乐园 全难度'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.trophyTier,'Spirit');
 assert.equal(env.__lastRenderSpec?.trophyVersionName,'PARADISE LOST');
 assert.equal(env.__lastRenderSpec?.viewDiff,'all');
 assert.equal(await command('legend x-verse'),'日服 · MATE PLUS');
 assert.equal(env.__lastRenderSpec?.trophyVersionName,'X-VERSE');
 assert.equal(await command('legend mate'),'日服 · MATE PLUS');
 assert.equal(env.__lastRenderSpec?.trophyVersionName,'MATE');
 assert.equal(env.__lastRenderSpec?.songVersion,25000);
 assert.equal(env.__lastRenderSpec?.region,'jp');
 assert.equal(await command('spirit verse 国际服'),'国际服 · MATE');
 assert.equal(env.__lastRenderSpec?.kind,'version-trophy');
 assert.equal(env.__lastRenderSpec?.region,'intl');
 assert.equal(env.__lastRenderSpec?.version,25000);
 assert.match(await command('legend mate 国际服'),/仅开放日服/);
 assert.equal(await command('ds 14+ 国际服'),'国际服 · MATE');
 assert.equal(env.__lastRenderSpec?.kind,'constants');
 assert.equal(await command('help 主题:air'),undefined);
 assert.equal(replies.at(-1).msg_type,7);
 assert.equal(await command('help 主题:origin'),undefined);
 assert.equal(replies.at(-1).msg_type,7);
 // v167: Ensure b30 & glued/spaced/old30/MAS variants strictly return 30-chart B30 (never B50!)
 assert.equal(await command('b30'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.sheetCount,30);
 assert.equal(await command('/b30'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.sheetCount,30);
 assert.equal(await command('b30日服'),'日服 · MATE PLUS');
 assert.equal(env.__lastRenderSpec?.sheetCount,30);
 assert.equal(await command('b30mate'),'国服 · MATE');
 assert.equal(env.__lastRenderSpec?.sheetCount,30);
 assert.equal(await command('b302026'),'国服 · 中二节奏2026');
 assert.equal(env.__lastRenderSpec?.sheetCount,30);
 assert.equal(await command('b30 MAS'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.command,'MAS b30');
 assert.equal(await command('old30'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.mode,'old30');
 // v169 + v172: QQ Bot interactive song games (scope filters, unified `cg` song reveal card, blind Higher/Lower!)
 const readActiveGame=async()=>{
  const row=await db.prepare('SELECT spec FROM qq_bot_contexts149 WHERE qq_id=?').bind('game:g:group-a').first();
  return row?JSON.parse(row.spec):null;
 };
 assert.match(await command('猜歌 14+','member-c'),/^视野 28% · 国服 · LV 14\+/);
 assert.equal(replies.at(-1).msg_type,7);
 assert.match(await command('提示','member-a'),/^视野 46%/);
 assert.equal(replies.at(-1).msg_type,7);
 assert.match(await command('放弃','member-c'),/曲绘猜歌答案揭晓/);
 assert.equal(replies.at(-1).msg_type,7);
 // Scope filters: genre + glued level, constant range, level range, JP-only version auto-switch!
 assert.match(await command('猜歌 原创14+','member-c'),/国服 · 原创 · LV 14\+/);
 const lensTarget=(await readActiveGame())?.target;
 assert.ok(lensTarget&&(lensTarget.masLevel==='14+'||lensTarget.ultLevel==='14+'),'glued scope 猜歌 原创14+ must pick LV 14+ (MAS or ULT)');
 assert.match(await command('猜 '+lensTarget.title,'member-a'),/🎉 曲绘猜歌猜中！/);
 assert.equal(replies.at(-1).msg_type,7);
 assert.match(await command('猜歌 14.5-15.4','member-c'),/14\.5–15\.4/);
 await command('放弃','member-c');
 assert.match(await command('猜歌 13+-14+','member-c'),/13\.5–14\.9/);
 await command('放弃','member-c');
 assert.match(await command('猜歌 mate','member-c'),/日服 · MATE/);
 await command('放弃','member-c');
 // Chartle: scope filter + win unified reveal card
 assert.match(await command('看谱猜歌 东方 14.0-14.9','member-c'),/^(?:ULTIMA )?实谱 2 小节 · 国服 · 东方Project · 14\.0–14\.9/);
 assert.equal(replies.at(-1).msg_type,7);
 assert.match(await command('提示','member-c'),/^(?:ULTIMA )?实谱 4 小节/);
 assert.match(await command('换一段','member-c'),/^(?:ULTIMA )?实谱 2 小节/);
 const chTarget=(await readActiveGame())?.target;
 assert.ok(chTarget,'Chartle state must exist');
 assert.match(await command('猜 '+chTarget.title,'member-a'),/🎉 看谱猜歌猜中！/);
 assert.equal(replies.at(-1).msg_type,7);
 // Letters: scope filter + solving a song sends unified `cg` song info image + updated board
 assert.match(await command('开字母 luminous 日服','member-c'),/CHUNITHM 开字母（日服 · LUMINOUS/);
 assert.match(await command('开 a','member-a'),/开了「a」/);
 assert.match(await command('提示','member-c'),/提示已自动开出字符/);
 const ltState=await readActiveGame();
 const ltUnsolved=ltState?.songs?.findIndex(s=>!s.solved);
 if(ltUnsolved>=0){
  assert.match(await command(`猜 ${ltUnsolved+1} ${ltState.songs[ltUnsolved].title}`,'member-a'),/猜中第/);
  assert.equal(replies.at(-1).msg_type,7,'Solving a song in 开字母 must send unified song info image');
 }
 assert.match(await command('放弃','member-c'),/全部答案揭晓/);
 assert.match(await command('小游戏','member-c'),/支持限定范围/);
 // Higher/Lower: blind right card (NO constant shown!) + scope filter
 const hlMsg=await command('高低擂台 地狱','member-c');
 assert.match(hlMsg,/高低擂台（仅 MAS\/ULT · 定数 · 地狱/);
 const hlRightLine=hlMsg.split('\n').find(l=>l.includes('右侧：'))||'';
 assert.match(hlRightLine,/^📌 右侧：《.+》 \[(?:MAS|ULT)\]（.*）$/,'HL right line must contain only song metadata');
 assert.match(await command('高','member-a'),/答对了|判断失误/);
 await command('放弃','member-c');
 assert.match(await command('高低擂台 14+ 偏难','member-c'),/LV 14\+ · 仅 MAS\/ULT · 定数 · 偏难/);
 await command('放弃','member-c');
 // Wordle: genre scope + win/giveup sends unified `cg` song reveal image
 assert.match(await command('wordle 术力口','member-c'),/CHUNITHM Wordle 属性猜歌已开启（国服 · niconico/);
 assert.match(await command('猜 Daphnis','member-a'),/Wordle|Wordle猜中/);
 assert.match(await command('提示','member-c'),/Wordle 目标提示|没有进行中/);
 const wdStill=await readActiveGame();
 if(wdStill){
  assert.match(await command('放弃','member-c'),/Wordle答案揭晓/);
  assert.equal(replies.at(-1).msg_type,7);
 }
 // v157: Multi-source list, switch, select, merge (best & primary_fill), inline override, unmerge, and tenant isolation
 const testSongId=53;
 await db.prepare('UPDATE sources SET payload=? WHERE id=?').bind(JSON.stringify({scores:[{id:testSongId,level_index:3,score:1007600,full_combo:'fullcombo'}],player:{name:'PRIVATE-TEST-NAME'}}),'source-a').run();
 const src2Payload={
  player:{name:'FishPlayer',rating:16.5},
  scores:[
   {id:testSongId,level_index:3,score:1009876,full_combo:'alljustice'},
   {id:51,level_index:3,score:1008200,full_combo:'fullcombo'}
  ],
  recents:[],meta:{provider:'水鱼'}
 };
 const src3Payload={
  player:{name:'HandPlayer',rating:16.2},
  scores:[
   {id:testSongId,level_index:3,score:1006500,full_combo:null},
   {id:52,level_index:3,score:1009999,full_combo:'alljustice'}
  ],
  recents:[],meta:{provider:'JSON 导入'}
 };
 await db.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,source_tag,synced_at) VALUES('qq-src-fish',?,'fish','fish','fish-u1','{}',?,'cn_arcade',?)").bind(account,JSON.stringify(src2Payload),Date.now()-2000).run();
 await db.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,source_tag,synced_at) VALUES('qq-src-hand',?,'json','json','hand-u1','{}',?,'hand',?)").bind(account,JSON.stringify(src3Payload),Date.now()-4000).run();
 const srcListMsg=await command('数据源');
 assert.match(srcListMsg,/我的数据源 · 共 3 个/);
 assert.match(srcListMsg,/水鱼 · FishPlayer/);
 assert.match(srcListMsg,/JSON · HandPlayer（未归到服务器/);
 // Switch to fish source by provider name
 assert.match(await command('切源 水鱼'),/已切换 QQ 查分数据源为.*水鱼 · FishPlayer/);
 const fishScoreMsg=await command('cf '+testSongId+' MAS');
 assert.match(fishScoreMsg,/1,009,876/);
 assert.match(fishScoreMsg,/水鱼/);
 assert.equal(await command('b mate'),'国服 · MATE');
 assert.match(String(env.__lastRenderSpec?.note||''),/国服 · MATE · 水鱼/);
 // Switch by index & tag
 assert.match(await command('选择数据源 手台'),/已切换 QQ 查分数据源为.*JSON · HandPlayer/);
 assert.match(await command('cf '+testSongId+' MAS'),/1,006,500/);
 assert.match(await command('切源 1'),/已切换 QQ 查分数据源为/);
 // Merge all sources (best) -> picks highest score across all 3 sources (1,009,876 on testSongId & 1,009,999 on id 52)
 assert.match(await command('合并数据源'),/已开启 QQ 查分多源合并（取最优）/);
 const mergedCf=await command('cf '+testSongId+' MAS');
 assert.match(mergedCf,/1,009,876/);
 assert.match(mergedCf,/合并3源\(最优\)/);
 assert.equal(await command('混合b50 mate'),'国服 · MATE');
 assert.match(String(env.__lastRenderSpec?.note||''),/合并3源\(最优\)/);
 // Merge specific subset (1+2)
 assert.match(await command('合并数据源 1+2'),/已开启 QQ 查分多源合并（取最优）/);
 assert.equal(await command('混合b50 mate'),'国服 · MATE');
 assert.match(String(env.__lastRenderSpec?.note||''),/合并2源\(最优\)/);
 // Merge with primary_fill (primary source #1 wins on testSongId with 1,007,600 instead of fish's 1,009,876, while filling missing id 51 from fish)
 assert.match(await command('合并数据源 补全 1+2'),/主源补全/);
 const fillCf=await command('cf '+testSongId+' MAS');
 assert.match(fillCf,/合并2源\(补全\)/);
 assert.match(fillCf,/1,007,600/);
 assert.doesNotMatch(fillCf,/1,009,876/);
 const fillMissingCf=await command('cf 51 MAS');
 assert.match(fillMissingCf,/1,008,200/);
 // Inline temporary override does not overwrite persistent merge setting
 const tempFishCf=await command('cf '+testSongId+' MAS 源:水鱼');
 assert.match(tempFishCf,/1,009,876/);
 assert.match(await command('数据源'),/主源补全/);
 const shared=JSON.parse((await db.prepare('SELECT preferences_json FROM users WHERE id=?').bind(account).first()).preferences_json);
 assert.equal(shared.viewSource,'source-a');
 assert.deepEqual(shared.personalSource.plan.enabled,['source-a','qq-src-fish']);
 assert.equal(shared.personalSource.plan.mode,'primary_fill');
 // Verify /api/qq-bot/render-data merges user's sources AND enforces strict cross-tenant isolation
 await db.prepare("INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at) VALUES('other-tenant-u','other-tenant-u','Other','h','s',1)").run();
 await db.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at) VALUES('other-tenant-s','other-tenant-u','fish','fish','other-fc','{}',?,1)").bind(JSON.stringify({player:{name:'Evil'},scores:[{id:999,level_index:3,score:1010000,full_combo:'alljusticecritical'}]})).run();
 const mergeSpec={kind:'b50',mixed:true,mode:'mixed50',sheetCount:50,region:'cn',version:25000,sourceId:'source-a',mergeStrategy:'best',mergeSourceIds:['source-a','qq-src-fish','other-tenant-s'],exp:Date.now()+300000};
 const mergePayload=Buffer.from(JSON.stringify(mergeSpec)).toString('base64url');
 const mergeSig=createHmac('sha256',secret).update(mergePayload).digest('hex');
 const mergeRenderRes=await worker.fetch(new Request(env.PUBLIC_ORIGIN+'/api/qq-bot/render-data?t='+mergePayload+'.'+mergeSig),env);
 assert.equal(mergeRenderRes.status,200);
 const mergeRenderJson=await mergeRenderRes.json();
 assert.ok(mergeRenderJson.account.scores.some(s=>s.id===testSongId&&s.level_index===3&&s.score===1009876),'render-data must merge same-user secondary source');
 assert.ok(!mergeRenderJson.account.scores.some(s=>s.id===999),'render-data MUST reject cross-tenant mergeSourceIds');
 // Close merge back to single source
 assert.match(await command('合并数据源 关闭'),/已关闭多源合并/);
 assert.match(await command('数据源'),/单源/);
 // Web /qq-bot POST action=save_source persists qqBotSource cleanly
 const saveSrcRes=await page('action=save_source&primary_source_id=qq-src-fish&source_mode=best&merge_source_ids=qq-src-fish&merge_source_ids=qq-src-hand');
 assert.equal(saveSrcRes.status,200);
 const saveSrcHtml=await saveSrcRes.text();
 assert.match(saveSrcHtml,/已保存数据源设置：合并 · 取最优/);
 assert.match(await command('数据源'),/多源合并（取最优 · 2 源/);
 // By server: 水鱼 is 国服, the file joins RinNET, the other one belongs to no server yet.
 await db.prepare("UPDATE sources SET preferences=json_set(COALESCE(preferences,'{}'),'$._server','rinnet') WHERE id='qq-src-hand'").run();
 assert.match(await command('切源 国服'),/已切换到国服：水鱼 · FishPlayer/);
 assert.match(await command('cf '+testSongId+' MAS'),/1,009,876/);
 assert.match(await command('切源 rinnet'),/已切换到RinNET：.*HandPlayer/);
 assert.match(await command('cf '+testSongId+' MAS'),/1,006,500/);
 assert.match(await command('cf '+testSongId+' MAS 源:国服'),/1,009,876/,'for this query only');
 const byServer=await command('数据源');
 assert.match(byServer,/当前服务器：RinNET/);assert.match(byServer,/换服务器：切源 国服 ｜ 切源 RinNET ｜ 切源 综合/);
 assert.match(await command('切源 综合'),/已切换到综合：/);
 assert.match(await command('cf '+testSongId+' MAS'),/综合 · 合并2源\(最优\)/,'综合 keeps the sources that were chosen before');
 const botSource=async()=>JSON.parse((await db.prepare('SELECT preferences_json FROM users WHERE id=?').bind(account).first()).preferences_json).qqBotSource;
 assert.equal((await botSource()).sourceId,'qq-src-hand','综合 is not what the boards of a group read');
 assert.match(await command('切源 MuNET'),/还没有绑定MuNET的数据源/);
 const chosen=JSON.parse((await db.prepare('SELECT preferences_json FROM users WHERE id=?').bind(account).first()).preferences_json);
 assert.equal(chosen.serverView.view,'all');assert.deepEqual(chosen.personalSource.sourceIds,['qq-src-fish','qq-src-hand']);
 // Clean up extra sources & reset pref so remaining tests see clean baseline
 await command('切源 1');
 await db.prepare('UPDATE sources SET payload=? WHERE id=?').bind(JSON.stringify({scores:[],player:{name:'PRIVATE-TEST-NAME'}}),'source-a').run();
 await db.prepare("DELETE FROM sources WHERE id IN ('qq-src-fish','qq-src-hand','other-tenant-s')").run();
 await db.prepare("DELETE FROM users WHERE id='other-tenant-u'").run();
 assert.equal(await command('op 定数 主题:luminous'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.kind,'category');
 assert.equal(env.__lastRenderSpec?.grouping,'定数');
 assert.equal(env.__lastRenderSpec?.theme,'luminous');
 assert.equal(await command('op 14+ 细定数'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.kind,'op');
 assert.equal(env.__lastRenderSpec?.level,'14+');
 assert.equal(env.__lastRenderSpec?.exactConst,true);
 assert.equal(await command('op 定数 13+'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.level,'13+');
 assert.equal(env.__lastRenderSpec?.exactConst,true);
 assert.equal(await command('分类OP 定数 14+'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.level,'14+');
 assert.equal(env.__lastRenderSpec?.exactConst,true);
 assert.equal(await command('op 定数 全谱'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.grouping,'定数');
 assert.equal(env.__lastRenderSpec?.full,true);
 assert.equal(await command('op 14+'),'国服 · 中二节奏2027');
 assert.ok(!env.__lastRenderSpec?.full);
 // OP 图难度可多选，与定数表一致。
 assert.equal(await command('op 14+ mas+ult'),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.level,'14+');
 assert.deepEqual(env.__lastRenderSpec?.difficulties,[3,4]);
 const before=replies.length;
 assert.equal(await command('3页'),'请发送完整指令如「鸟率 15 2页」。');
 assert.equal(replies.length,before+1);
 assert.equal(replies.at(-1).msg_type,0);
 await page('action=clear');
 assert.match(await command('绑定状态'),/尚未绑定/);

 // v154: 1-Step Web-to-QQ Binding + Replay Protection + Refresh + Cross-Group union_openid + Legacy Preservation
 const clientJsRes=await worker.fetch(new Request(env.PUBLIC_ORIGIN+'/qq-bot/client.js'),env);
 assert.equal(clientJsRes.status,200);
 assert.match(clientJsRes.headers.get('Content-Type')||'',/javascript/);
 const authedGet=await worker.fetch(new Request(bindingPage,{headers:{Cookie:'chuni_session='+sessionToken}}),env);
 assert.equal(authedGet.status,200);
 const authedHtml=await authedGet.text();
 const quickBindMatch=authedHtml.match(/id="qbQuickCmd">绑定 ([A-HJ-NP-Z2-9]{8})</);
 assert.ok(quickBindMatch,'logged-in /qq-bot must render an 8-char 1-step bind code');
 const code1=quickBindMatch[1];
 // Refresh invalidates old code and issues a new 8-char code
 const refreshedRes=await page('action=refresh');
 const code2=(await refreshedRes.text()).match(/id="qbQuickCmd">绑定 ([A-HJ-NP-Z2-9]{8})</)[1];
 assert.notEqual(code2,code1,'refresh must rotate 1-step bind code');
 assert.match(await command('绑定 '+code1,'member-a',undefined,false,{unionOpenid:'union-u1'}),/无效、已过期或已被使用/);
 // 1-step bind succeeds immediately (supports no-space & lowercase)
 assert.match(await command('绑定'+code2.toLowerCase(),'member-a',undefined,false,{unionOpenid:'union-u1'}),/绑定成功.*跨群\/私聊互通/);
 // Replay protection: another member cannot reuse the consumed code
 assert.match(await command('绑定 '+code2,'member-b',undefined,false,{unionOpenid:'union-u2'}),/无效、已过期或已被使用/);
 // Cross-group + direct C2C work automatically via union_openid with ZERO extra binds!
 assert.equal(await command('我的OP','member-a',undefined,false,{groupId:'group-b',unionOpenid:'union-u1'}),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.kind,'op');
 assert.equal(await command('我的OP','member-a',undefined,true,{unionOpenid:'union-u1'}),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.kind,'op');
 assert.match(await command('绑定状态','member-a',undefined,false,{groupId:'group-b',unionOpenid:'union-u1'}),/已绑定.*跨群\/私聊互通/);
 // Account isolation: different union_openid remains unbound
 assert.match(await command('我的OP','member-b',undefined,false,{groupId:'group-b',unionOpenid:'union-u2'}),/尚未绑定账号。请打开 DeepChuni「QQ 机器人绑定」页复制 8 位指令绑定。/);
 // Existing legacy binding preservation: pre-existing group-scoped row MUST keep working without rebinding AND auto-upgrade!
 const legacyHash=createHash('sha256').update('group:group-a:legacy-member').digest('hex');
 await db.prepare('INSERT INTO qq_bot_links132(qq_id,user_id,linked_at) VALUES(?,?,?)').bind(legacyHash,account,Date.now()-86400000).run();
 assert.equal(await command('我的OP','legacy-member',undefined,false,{groupId:'group-a'}),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.kind,'op');
 assert.match(await command('绑定状态','legacy-member',undefined,false,{groupId:'group-a',unionOpenid:'union-legacy-1'}),/已绑定.*跨群\/私聊互通/);
 // After auto-promotion on first union_openid contact, legacy user also works in group-b!
 assert.equal(await command('我的OP','legacy-member',undefined,false,{groupId:'group-b',unionOpenid:'union-legacy-1'}),'国服 · 中二节奏2027');
 assert.equal(env.__lastRenderSpec?.kind,'op');
 await page('action=clear');
 assert.match(await command('绑定状态','member-a',undefined,false,{groupId:'group-b',unionOpenid:'union-u1'}),/尚未绑定/);
 assert.match(await command('绑定状态','legacy-member',undefined,false,{groupId:'group-a'}),/尚未绑定/);
  // 公开定数表（无 sourceId）必须能取到渲染数据，否则群里会静默无回复
 const publicSpec={kind:'constants',level:'13+',region:'cn',version:24500,page:1,theme:'xvx',sourceId:'',exp:Date.now()+300000};
 const publicPayload=Buffer.from(JSON.stringify(publicSpec)).toString('base64url');
 const publicSig=createHmac('sha256',secret).update(publicPayload).digest('hex');
 const renderData=await worker.fetch(new Request(env.PUBLIC_ORIGIN+'/api/qq-bot/render-data?t='+publicPayload+'.'+publicSig),env);
 assert.equal(renderData.status,200);
 assert.equal((await renderData.json()).account.key,'qq-public');
 // 渲染失败必须降级为文字，不能静默丢弃
 const beforeFail=replies.length;
 env.QQ_BOT_TEST_RENDER='0';
 const failResult=await callback(message('定数表 13+','member-a','fail-render-1'));
 assert.equal(failResult.status,200);
 await Promise.all(tasks.splice(0));
 env.QQ_BOT_TEST_RENDER='1';
 assert.ok(replies.length>beforeFail,'渲染失败也要有兜底回复');
 assert.match(String(replies.at(-1)?.content||''),/长图发送失败/);

 const cacheKey='qqbot-constants/full-v162/jp-25000-14p-all.jpg';
 const jpeg=Uint8Array.of(255,216,255,217);
 env.SOCIAL_IMAGES={
  async head(key){cachedReads.push(key);return key===cacheKey?{size:jpeg.length,customMetadata:{total:'244'}}:null;},
  async get(key){cachedReads.push(key);return key===cacheKey?{size:jpeg.length,body:jpeg}:null;},
 };
 env.__lastRenderSpec=null;
 assert.equal(await command('定数表 14+ 日服 MATE'),'日服 · MATE');
 assert.equal(replies.at(-1).msg_type,7);
 assert.equal(env.__lastRenderSpec?.kind,'constants','stale R2 constant image without matching customMetadata.rev must miss and re-render');
 cachedReads.length=0;
 const cached=await worker.fetch(new Request(env.PUBLIC_ORIGIN+'/api/qq-bot/constant-image/jp-25000-14p-all.jpg?v=abcdef123456'),env);
 assert.equal(cached.headers.get('Content-Type'),'image/jpeg');
 assert.deepEqual(new Uint8Array(await cached.arrayBuffer()),jpeg);
 const info=await worker.fetch(new Request(env.PUBLIC_ORIGIN+'/api/qq-bot/constant-image/jp-25000-14p-all.jpg?v=abcdef123456',{method:'HEAD'}),env);
 assert.equal(info.status,200);
 assert.equal(info.headers.get('Content-Length'),String(jpeg.length));
 assert.ok(cachedReads.length>0&&cachedReads.every(key=>key===cacheKey));
 const panel=await worker.fetch(new Request(bindingPage),env);
 const panelHtml=await panel.text();
 // /qq-bot lists every command, synonym, example and explanation in src/qqbot-help-commands.js
 const {sheet,plain}=new Function(readFileSync(new URL('../src/qqbot-help-commands.js',import.meta.url),'utf8')+';return {sheet:QQ_HELP_SHEET,plain:qqHelpPlain};')();
 const esc=v=>String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
 for(const section of sheet.sections)for(const row of section.rows){
  for(const text of [section.title,row.goal,row.tip,row.info,...(row.words||[])].filter(Boolean))assert.ok(panelHtml.includes(esc(text)),'/qq-bot missing help text: '+text);
  const alternatives=(row.also||[]).map(word=>plain(row.cmds[0]).replace(/^[^ ]+/,word));
  for(const cmd of [...row.cmds.map(plain),...alternatives,...(row.ex||[])])assert.ok(panelHtml.includes(`data-copy-cmd="${esc(cmd)}"`),'/qq-bot cannot copy: '+cmd);
 }
 assert.doesNotMatch(panelHtml,/群生态|先 @大肥鹅|@大肥鹅，/);
 assert.doesNotMatch(panelHtml,/Daphnis|外神/);

 // v195: GROUP_MESSAGE_CREATE (免@全量群消息模式) 端到端测试与防误触验证
 const groupFullMsg=(content,member='member-a',id=String(++seq),extra={})=>({op:0,t:'GROUP_MESSAGE_CREATE',d:{
  id,group_openid:extra.groupId||'group-a',
  author:{member_openid:member,...(extra.bot?{bot:true}:{}),...(extra.unionOpenid?{union_openid:extra.unionOpenid}:{})},
  ...(extra.mentions?{mentions:extra.mentions}:{}),
  content
 }});
 const sendFull=async(content,member='member-a',id=undefined,extra={})=>{
  const before=replies.length;
  const res=await callback(groupFullMsg(content,member,id,extra));
  assert.equal(res.status,200);
  assert.deepEqual(await res.json(),{op:12,d:0});
  await Promise.all(tasks.splice(0));
  return replies.length>before?replies.at(-1):null;
 };
 // 1. 显式前缀（/、.、。、!、！）解锁全部指令
 const prefHelp=await sendFull('/帮助');
 assert.ok(prefHelp,'/帮助 必须触发回复');
 const prefSong=await sendFull('.cg Daphnis');
 assert.ok(prefSong&&prefSong.msg_type===7&&prefSong.content==='国服 · 中二节奏2027'&&env.__lastRenderSpec?.kind==='song','.cg 必须触发查歌且仅输出曲库版本');
 const prefConst=await sendFull('!ds 14.8');
 assert.ok(prefConst&&/^国服 · 中二节奏2027 · 14\.8/.test(String(prefConst.content||'')),'!ds 14.8 必须触发定数查歌');
 const prefFullWidth=await sendFull('。b50');
 assert.ok(prefFullWidth,'。b50 必须触发');
 // 2. 无前缀高置信常用指令直接触发
 const bareSong=await sendFull('cg Daphnis');
 assert.ok(bareSong&&bareSong.msg_type===7&&bareSong.content==='国服 · 中二节奏2027'&&env.__lastRenderSpec?.kind==='song','无前缀 cg Daphnis 必须触发');
 const bareChart=await sendFull('查歌 Daphnis');
 assert.ok(bareChart&&bareChart.msg_type===7&&bareChart.content==='国服 · 中二节奏2027'&&env.__lastRenderSpec?.kind==='song','无前缀 查歌 Daphnis 必须触发');
 const bareConst=await sendFull('ds 14.8');
 assert.ok(bareConst&&/^国服 · 中二节奏2027 · 14\.8/.test(String(bareConst.content||'')),'无前缀 ds 14.8 必须触发');
 const bareRate=await sendFull('sssp 15');
 assert.ok(bareRate&&/SSS\+/.test(String(bareRate.content||'')),'无前缀 sssp 15 必须触发');
 const bareB50=await sendFull('b50');
 assert.ok(bareB50,'无前缀 b50 必须触发');
 const bareMixB50=await sendFull('混合b50 mate');
 assert.ok(bareMixB50,'无前缀 混合b50 mate 必须触发');
 const bareFitB50=await sendFull('拟合b50 站内');
 assert.ok(bareFitB50,'无前缀 拟合b50 站内 必须触发');
 const bareMyOp=await sendFull('我的OP');
 assert.ok(bareMyOp,'无前缀 我的OP 必须触发');
 const bareHelp=await sendFull('help');
 assert.ok(bareHelp,'无前缀 help 必须触发');
 const bareConstCn=await sendFull('定数 14.8');
 assert.ok(bareConstCn&&/^国服 · 中二节奏2027 · 14\.8/.test(String(bareConstCn.content||'')),'无前缀 定数 14.8 必须触发');
 const bareCgNoSpace=await sendFull('cg狂命');
 assert.ok(bareCgNoSpace&&bareCgNoSpace.msg_type===7&&bareCgNoSpace.content==='日服 · MATE PLUS'&&env.__lastRenderSpec?.kind==='song','无前缀 cg狂命 必须触发');
 const elemOnlyRes=await callback({op:0,t:'GROUP_MESSAGE_CREATE',d:{
  id:String(++seq),group_openid:'group-a',author:{id:'member-a'},content:'',msg_elements:[{type:1,text_element:{content:'ds 14.8'}}]
 }});
 assert.equal(elemOnlyRes.status,200);
 await Promise.all(tasks.splice(0));
 assert.match(String(replies.at(-1)?.content||''),/^国服 · 中二节奏2027 · 14\.8/,'支持 author.id 与 msg_elements 文本兜底');
 const isYouRes=await callback({op:0,t:'GROUP_MESSAGE_CREATE',d:{
  id:String(++seq),group_openid:'group-a',author:{member_openid:'member-a'},content:'<@bot-open> 状态',mentions:[{member_openid:'bot-open',is_you:true}]
 }});
 assert.equal(isYouRes.status,200);
 await Promise.all(tasks.splice(0));
 assert.match(String(replies.at(-1)?.content||''),/^大肥鹅已连接 · v\d+/,'支持 mentions.is_you 判定 @ 机器人');
 // 3. 日常闲聊、单字符、空消息、@他人、机器人自身发言必须 100% 静默忽略
 for(const noise of [
  '','   ','/','...','。。。','!!!','b','op','s','g','?','帮助','状态','随机抽一个',
  '版本更新了','分数好低','定数涨了','aj了！','sss差点','猜对了','开始了','查歌怎么用',
  '绑定一下','牌子拿到了','混合双打','拟合得真准','<@other_user> b50','<@all> b50',
  '高','低','相等','放弃','提示','猜 Daphnis','开 a'
 ]){
  assert.equal(await sendFull(noise),null,'日常消息必须静默忽略: '+JSON.stringify(noise));
 }
 assert.equal(await sendFull('b50','member-a',undefined,{bot:true}),null,'机器人自身消息必须忽略防死循环');
 // 4. 进行中的猜歌局支持免@直接猜/提示/放弃，且对错误模式（如看谱猜歌时发「高」）保持静默
 const gameStart=await sendFull('wordle','member-a',undefined,{groupId:'group-b'});
 assert.ok(gameStart&&/Wordle/.test(String(gameStart.content||'')),'无前缀 wordle 开局');
 assert.equal(await sendFull('高','member-a',undefined,{groupId:'group-b'}),null,'非高低擂台时免@发「高」应静默');
 assert.equal(await sendFull('开 a','member-a',undefined,{groupId:'group-b'}),null,'非开字母时免@发「开 a」应静默');
 const gameHint=await sendFull('提示','member-a',undefined,{groupId:'group-b'});
 assert.ok(gameHint&&/Wordle 目标提示/.test(String(gameHint.content||'')),'猜歌局中免@发「提示」应生效');
 const gameGuess=await sendFull('猜 Daphnis','member-a',undefined,{groupId:'group-b'});
 assert.ok(gameGuess,'猜歌局中免@发「猜 曲名」应生效');
 assert.match(String(gameGuess.content||''),/版本 .*(?:✅|EARLY\(早了·目标更晚\)|LATE\(晚了·目标更早\))/,'Wordle 版本线索必须使用清晰的 EARLY/LATE 提示而非裸箭头');
 const gameEnd=await sendFull('放弃','member-a',undefined,{groupId:'group-b'});
 assert.ok(gameEnd,'猜歌局中免@发「放弃」应揭晓');
 assert.equal(await sendFull('放弃','member-a',undefined,{groupId:'group-b'}),null,'猜歌局结束后免@发「放弃」恢复静默');
 // 5. GROUP_AT_MESSAGE_CREATE 与 GROUP_MESSAGE_CREATE 同 msg_id 双推去重，严格只回复一次
 const dupId='dup-msg-v195';
 const beforeDup=replies.length;
 const [rAt,rFull]=await Promise.all([
  callback(message('ds 14.8','member-a',dupId)),
  callback(groupFullMsg('<@'+env.QQ_BOT_APP_ID+'> ds 14.8','member-a',dupId,{mentions:[{id:env.QQ_BOT_APP_ID,bot:true}]}))
 ]);
 assert.equal(rAt.status,200);
 assert.equal(rFull.status,200);
 await Promise.all(tasks.splice(0));
 assert.equal(replies.length,beforeDup+1,'同 msg_id 的 AT 与全量双推必须严格去重只回复一次');

 // 6. v197: 闲聊忽略不打日志刹车 + 群主/管理员「群设置」(猜歌开关 / 长图私聊 + 回退群内)
 {
  const origLog=console.log;
  const logged=[];
  console.log=(...a)=>logged.push(a.join(' '));
  try{
   assert.equal(await sendFull('今晚去不去打中二啊','member-a',undefined,{groupId:'group-v197'}),null);
  }finally{console.log=origLog;}
  assert.equal(logged.filter(l=>/ignored/.test(l)).length,0,'默认关闭闲聊忽略日志，避免高活群 Workers Logs 暴涨');

  const sendRole=async(content,role,groupId='group-v197',userId='admin-197')=>{
   const before=replies.length;
   const r=await callback({op:0,t:'GROUP_AT_MESSAGE_CREATE',d:{
    id:String(++seq),group_openid:groupId,author:{member_openid:userId,user_openid:'u-'+userId,member_role:role},content
   }});
   assert.equal(r.status,200);
   await Promise.all(tasks.splice(0));
   return replies.slice(before);
  };
  const viewCfg=await sendRole('群设置','member');
  assert.match(String(viewCfg.at(-1)?.content||''),/群设置.*猜歌.*长图私聊/s,'普通成员可查看本群设置');
  const denyCfg=await sendRole('群设置 猜歌 关','member');
  assert.match(String(denyCfg.at(-1)?.content||''),/仅群主、群管理员/,'普通成员修改群设置应被拦截');

  const closeGame=await sendRole('群设置 猜歌 关','admin');
  assert.match(String(closeGame.at(-1)?.content||''),/猜歌小游戏已关闭/,'管理员可关闭本群猜歌');
  assert.equal(await sendFull('wordle','member-a',undefined,{groupId:'group-v197'}),null,'猜歌关闭后免@触发保持静默');
  const blockedAt=await sendRole('wordle','member');
  assert.match(String(blockedAt.at(-1)?.content||''),/本群已关闭群内猜歌小游戏/,'猜歌关闭后显式@应提示已关闭');
  const reopenGame=await sendRole('群设置 猜歌 开','owner');
  assert.match(String(reopenGame.at(-1)?.content||''),/猜歌小游戏已开启/,'群主可重新开启猜歌');

  const enableDm=await sendRole('群设置 长图私聊 开','admin');
  assert.match(String(enableDm.at(-1)?.content||''),/长图私聊防刷屏模式已开启/,'管理员可开启长图私聊');
  const dmReplies=await sendRole('ds 14+','member','group-v197','dm-ok-197');
  assert.ok(dmReplies.some(r=>String(r._url||'').includes('/v2/users/u-dm-ok-197/messages')),'长图私聊开启后长图优先走私聊送达');
  assert.ok(dmReplies.some(r=>String(r._url||'').includes('/v2/groups/group-v197/messages')&&/已私聊发送/.test(String(r.content||''))),'私聊送达后在群内回短提示');
  const dmFallback=await sendRole('ds 14+','member','group-v197','dm-fail-197');
  assert.ok(dmFallback.some(r=>String(r._url||'').includes('/v2/groups/group-v197/messages')&&r.msg_type===7),'私聊被拒时自动回退群内发图不丢图');
  const disableDm=await sendRole('群设置 长图私聊 关','admin');
  assert.match(String(disableDm.at(-1)?.content||''),/长图私聊防刷屏模式已关闭/,'管理员可关闭长图私聊');

  // v217: Multi-Bot hosting (extra AppID via QQ_BOT_EXTRA_APPS) — route, credential, token, dedupe & identity isolation
  const extraAppId='2233445566',extraSecret='synthetic-extra-qq-app-secret-217';
  botSecrets.set(extraAppId,extraSecret);
  env.QQ_BOT_EXTRA_APPS=JSON.stringify({[extraAppId]:extraSecret,'bad id':'ignored'});
  const extraSeed=Buffer.from(extraSecret.repeat(32)).subarray(0,32);
  const extraPrivateKey=createPrivateKey({key:Buffer.concat([Buffer.from('302e020100300506032b657004220420','hex'),extraSeed]),format:'der',type:'pkcs8'});
  const extraEndpoint=env.PUBLIC_ORIGIN+'/api/qq-bot/webhook/'+extraAppId;
  const extraHeaders={'X-Bot-Appid':extraAppId};
  const extraCallback=async(payload,endpoint=extraEndpoint,appHeaders=extraHeaders)=>{
   const body=JSON.stringify(payload);
   const sig=sign(null,Buffer.from(timestamp+body),extraPrivateKey).toString('hex');
   return worker.fetch(new Request(endpoint,{method:'POST',body,headers:{...appHeaders,'X-Signature-Ed25519':sig,'X-Signature-Timestamp':timestamp}}),env,context);
  };
  const extraValidation=await extraCallback({op:13,d:{plain_token:'extra-challenge-token',event_ts:timestamp}});
  assert.equal(extraValidation.status,200,'extra bot op13 verification via /webhook/<appId>');
  const extraChallenge=await extraValidation.json();
  assert.equal(verify(null,Buffer.from(timestamp+'extra-challenge-token'),createPublicKey(extraPrivateKey),Buffer.from(extraChallenge.signature,'hex')),true,'extra bot op13 signature must use its own secret');
  assert.equal((await extraCallback({op:13,d:{plain_token:'extra-challenge-token-2',event_ts:timestamp}},endpoint)).status,200,'extra bot also works on legacy webhook path via X-Bot-Appid');
  assert.equal((await extraCallback({op:13,d:{plain_token:'extra-challenge-token',event_ts:timestamp}},extraEndpoint,headers)).status,401,'path/header appId mismatch must be rejected');
  assert.equal((await extraCallback({op:13,d:{plain_token:'extra-challenge-token',event_ts:timestamp}},env.PUBLIC_ORIGIN+'/api/qq-bot/webhook/9999999999')).status,401,'unknown path appId');
  assert.equal((await callback({op:13,d:{plain_token:'extra-challenge-token',event_ts:timestamp}},null,timestamp,{'X-Bot-Appid':'9999999999'})).status,401,'unknown header appId');
  assert.equal((await extraCallback({op:13,d:{plain_token:'extra-challenge-token',event_ts:timestamp}},env.PUBLIC_ORIGIN+'/api/qq-bot/webhook/abc!')).status,401,'malformed path token');
  const customPath=env.PUBLIC_ORIGIN+'/api/qq-bot/webhook/xgfH8FCXqE';
  const customValidation=await extraCallback({op:13,d:{plain_token:'custom-path-token',event_ts:timestamp}},customPath);
  assert.equal(customValidation.status,200,'custom callback path is routable by X-Bot-Appid');
  const customJson=await customValidation.json();
  assert.equal(verify(null,Buffer.from(timestamp+'custom-path-token'),createPublicKey(extraPrivateKey),Buffer.from(customJson.signature,'hex')),true,'custom path signature uses header bot secret');
  assert.equal((await extraCallback({op:13,d:{plain_token:'custom-path-token',event_ts:timestamp}},customPath,{})).status,401,'custom path without appid header must be rejected');
  assert.equal((await extraCallback({op:13,d:{plain_token:'custom-path-token',event_ts:timestamp}},customPath,{'X-Bot-Appid':'9999999999'})).status,401,'custom path with unknown header must be rejected');

  const extraMsg=(content,member='member-a',id=String(++seq),extra={})=>({op:0,t:'GROUP_AT_MESSAGE_CREATE',d:{
   id,group_openid:extra.groupId||'group-a',
   author:{member_openid:member,user_openid:'u-'+member,...(extra.role?{member_role:extra.role}:{})},
   content
  }});
  const extraCommand=async(payload)=>{
   const before=replies.length;
   const r=await extraCallback(payload);
   assert.equal(r.status,200);
   assert.deepEqual(await r.json(),{op:12,d:0});
   await Promise.all(tasks.splice(0));
   return replies.length>before?replies.at(-1):null;
  };
  const extraFetchBefore=tokenFetches.filter(x=>x===extraAppId).length;
  const extraReply=await extraCommand(extraMsg('绑定状态'));
  assert.match(String(extraReply?.content||''),/尚未绑定/,'extra bot must answer independently');
  assert.ok(String(extraReply?._url||'').includes('/v2/groups/group-a/messages'));
  assert.equal(tokenFetches.filter(x=>x===extraAppId).length,extraFetchBefore+1,'extra bot must obtain its own access token');

  const dupId='multi-bot-dup-1';
  assert.match(String(await command('绑定状态','member-a',dupId)||''),/尚未绑定/);
  assert.match(String((await extraCommand(extraMsg('绑定状态','member-a',dupId)))?.content||''),/尚未绑定/,'same message id across bots must not collide');

  const primaryTokenCount=tokenFetches.filter(x=>x===env.QQ_BOT_APP_ID).length;
  const refreshReply=await extraCommand(extraMsg('绑定状态','member-a','extra-401-once'));
  assert.match(String(refreshReply?.content||''),/尚未绑定/,'extra bot must recover from its own 11244 token expiry');
  assert.equal(tokenFetches.filter(x=>x===extraAppId).length,extraFetchBefore+2,'extra token refreshed exactly once');
  assert.equal(tokenFetches.filter(x=>x===env.QQ_BOT_APP_ID).length,primaryTokenCount,'primary token cache must not be invalidated by extra bot');

  const primaryLegacyHash=createHash('sha256').update('group:group-a:member-a').digest('hex');
  await db.prepare('INSERT OR REPLACE INTO qq_bot_links132(qq_id,user_id,linked_at) VALUES(?,?,?)').bind(primaryLegacyHash,account,Date.now()).run();
  assert.match(String((await extraCommand(extraMsg('我的OP')))?.content||''),/尚未绑定账号。请打开 DeepChuni「QQ 机器人绑定」页复制 8 位指令绑定。/,'extra bot must not see primary binding');
  assert.equal(await command('我的OP','member-a'),'国服 · 中二节奏2027','primary legacy binding still works');
  assert.equal(env.__lastRenderSpec?.kind,'op');
  // Bare passive group fb creator/designer commands (spaced, glued & negative sign)
  for(const [fbTxt,expectedCmd] of [
   ['fb sskr30','sskr30'],
   ['fb 100号30','100号30'],
   ['fbsskr30','sskr30'],
   ['fb100号30','100号30'],
   ['fb -100号30','-100号30'],
   ['fb 不死鸟30','不死鸟30']
  ]){
   const fbRes=await sendFull(fbTxt,'member-a',undefined,{groupId:'group-a'});
   assert.ok(fbRes&&fbRes.msg_type===7,'免@自定义分表指令必须正常出图: '+fbTxt);
   assert.equal(env.__lastRenderSpec?.kind,'combo');
   assert.equal(env.__lastRenderSpec?.command,expectedCmd,'combo command parsed cleanly for '+fbTxt);
  }
  // Per-command 含删除曲 keeps CN player on cn_all (not jp_all), and 默认含删除曲 开/关 syncs default preference!
  assert.equal(await command('b50 含删除曲','member-a'),'国服（含删除曲） · 中二节奏2027','单次 b50 含删除曲保留国服区服 cn_all');
  assert.equal(env.__lastRenderSpec?.region,'cn_all');
  const delOn=await sendFull('默认含删除曲 开','member-a',undefined,{groupId:'group-a'});
  assert.match(String(delOn?.content||''),/已开启「默认包含删除曲」/,'免@默认含删除曲 开应生效');
  assert.equal(await command('b50','member-a'),'国服（含删除曲） · 中二节奏2027','开启默认含删除曲后 b50 自动包含删除曲');
  assert.equal(env.__lastRenderSpec?.region,'cn_all');
  assert.equal(await command('fb sskr30','member-a'),'国服（含删除曲） · 中二节奏2027','开启默认含删除曲后 fb 自动包含删除曲');
  assert.equal(env.__lastRenderSpec?.region,'cn_all');
  assert.equal(await command('b50 不含删除曲','member-a'),'国服 · 中二节奏2027','单次不含删除曲可临时覆盖默认设置');
  assert.equal(env.__lastRenderSpec?.region,'cn');
  const delOff=await sendFull('默认含删除曲 关','member-a',undefined,{groupId:'group-a'});
  assert.match(String(delOff?.content||''),/已关闭「默认包含删除曲」/,'免@默认含删除曲 关应生效');
  assert.equal(await command('b50','member-a'),'国服 · 中二节奏2027','关闭默认含删除曲后恢复仅统计现行收录曲');
  assert.equal(env.__lastRenderSpec?.region,'cn');
  await db.prepare('DELETE FROM qq_bot_links132 WHERE qq_id=?').bind(primaryLegacyHash).run();

  const exOff=await extraCommand(extraMsg('群设置 猜歌 关','member-a',undefined,{role:'owner'}));
  assert.match(String(exOff?.content||''),/猜歌小游戏已关闭/,'extra bot writes its own group config');
  assert.match(String((await extraCommand(extraMsg('群设置','member-a',undefined,{role:'owner'})))?.content||''),/猜歌[\s\S]*关/);
  assert.match(String(await command('群设置','member-a')||''),/猜歌[\s\S]*开/,'primary group config unaffected by extra bot');
  await extraCommand(extraMsg('群设置 猜歌 开','member-a',undefined,{role:'owner'}));

  const connExtra=await worker.fetch(new Request(env.PUBLIC_ORIGIN+'/api/qq-bot/connection?appId='+extraAppId,{headers:{Cookie:'chuni_session='+sessionToken}}),{...env,ADMIN_USER_ID:account,ADMIN_USERNAME:account});
  assert.equal(connExtra.status,200,'admin connection probe for extra bot');
  const connExtraJson=await connExtra.json();
  assert.equal(connExtraJson.ok,true);
  assert.equal(connExtraJson.appIdTail,extraAppId.slice(-4));
  assert.equal(connExtraJson.configuredBots,2);
  assert.ok(!JSON.stringify(connExtraJson).includes(extraSecret),'connection status must never leak secret');
  const connUnknown=await worker.fetch(new Request(env.PUBLIC_ORIGIN+'/api/qq-bot/connection?appId=9999999999',{headers:{Cookie:'chuni_session='+sessionToken}}),{...env,ADMIN_USER_ID:account,ADMIN_USERNAME:account});
  assert.equal(connUnknown.status,404);

  env.QQ_BOT_EXTRA_APPS='{broken-json';
  assert.equal((await callback({op:13,d:{plain_token:'primary-after-broken-json',event_ts:timestamp}})).status,200,'malformed QQ_BOT_EXTRA_APPS must not break the primary bot');
  env.QQ_BOT_EXTRA_APPS=JSON.stringify({[extraAppId]:extraSecret,'bad id':'ignored'});
  assert.equal((await extraCallback({op:13,d:{plain_token:'extra-restored',event_ts:timestamp}})).status,200);
  delete env.QQ_BOT_EXTRA_APPS;
  assert.equal((await extraCallback({op:13,d:{plain_token:'extra-after-removal',event_ts:timestamp}})).status,401,'removed extra app must be rejected');
 }

 // Cross-bot anti-trigger guard: NO emitted QQ bot reply may start with common bot command triggers!
 const CROSS_BOT_TRIGGER_RE=/^(?:b\d+|old\s*b\d+|混合\s*b\d+|分表|定数表|拟合定数表|拟合分数列表|分数列表|我的\s*op|等级\s*op|分类\s*op|定数\s*op|查歌|查谱|谱面|版本曲目|曲绘猜歌|看谱猜歌|随机抽曲|绑定成功|绑定码|传分)/i;
 for(const r of replies){
  const c=String(r.content||'').trim();
  if(!c)continue;
  assert.doesNotMatch(c,CROSS_BOT_TRIGGER_RE,'QQ bot reply must never start with cross-bot trigger keyword: '+c);
 }

console.log('QQ callback, single image replies, legacy page guidance, replay handling, binding, account isolation and v195/v197 GROUP_MESSAGE_CREATE passed.');
}finally{
 globalThis.fetch=fetchOriginal;
 db.close();
}
