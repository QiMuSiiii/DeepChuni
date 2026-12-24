// Every parameter that the help image and the /qq-bot page offer for a command must change what the bot answers.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {previewServer} from './preview-server.mjs';
const {sheet,params,slots}=new Function(readFileSync(new URL('../src/qqbot-help-commands.js',import.meta.url),'utf8')+
 ';return {sheet:QQ_HELP_SHEET,params:QQ_HELP_PARAMS,slots:QQ_HELP_SLOTS};')();
const token='help-params-token',hash=s=>createHash('sha256').update(s).digest('hex');
const images={async put(){return {}},async get(){return null},async head(){return null},async list(){return {objects:[]}},async delete(){}};
const server=await previewServer({overrides:{PARTNER_BOTS:JSON.stringify({testbot:{token}}),QQ_BOT_TEST_RENDER:'1',SOCIAL_IMAGES:images}});
server.env.PUBLIC_ORIGIN=server.url;
const ALPHABET='ABCDEFGHJKLMNPQRSTUVWXYZ';
let users=0,messages=0,left=0,userId='',scores=[];
const post=async(message,group)=>{
 delete server.env.__lastRenderSpec;
 const res=await fetch(server.url+'/api/partner/v1/event',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
  body:JSON.stringify({botId:'testbot',userId,message,messageId:'m'+(++messages),...(group?{groupId:'g'+userId,messageType:'group',atMe:true,role:'member'}:{})})});
 const json=await res.json();
 assert.equal(res.status,200,message+': '+JSON.stringify(json));
 const {exp,...spec}=server.env.__lastRenderSpec||{};
 return {image:Boolean(server.env.__lastRenderSpec),text:(json.reply||[]).map(x=>x.text||'').join('\n'),spec:JSON.stringify(spec)};
};
// The gateway allows 30 messages a minute per user, so a fresh bound user takes over every 25 messages.
const newUser=async()=>{
 const n=++users,uid='help-user-'+n,code='ABCDEF'+ALPHABET[Math.floor(n/ALPHABET.length)]+ALPHABET[n%ALPHABET.length];
 userId=String(20000+n);left=25;
 await server.DB.batch([
  server.DB.prepare('INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at) VALUES(?,?,?,?,?,?)').bind(uid,uid,'P','h','s',Date.now()),
  server.DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at) VALUES(?,?,'lxns','personal','f','{}',?,?)").bind('src-'+n,uid,JSON.stringify({player:{name:'P'},scores}),Date.now()),
  server.DB.prepare('UPDATE users SET active_source_id=? WHERE id=?').bind('src-'+n,uid),
  server.DB.prepare("INSERT INTO qq_bot_challenges132(qq_id,code_hash,user_id,confirm_hash,expires_at) VALUES(?,?,?,'web1step',?)").bind('web:'+uid,hash('webbind:'+code),uid,Date.now()+600000)
 ]);
 assert.match((await post('绑定 '+code)).text,/绑定成功/);
};
const say=async(message,{group=false,fresh=false}={})=>{if(left--<=0||fresh)await newUser();return post(message,group);};
const failures=[];
try{
 const catalog=await (await fetch(server.url+'/api/catalog/query?region=cn&constantVersion=24527')).json();
 scores=catalog.songs.flatMap(song=>song.difficulties.filter(d=>d.difficulty>=2&&d.difficulty<5)
  .map(d=>({id:song.id,level_index:d.difficulty,score:1005000+(song.id%5)*1000,full_combo:song.id%2?'alljustice':null}))).slice(0,400);
 const refused=/^(?:用法|用法 ·)|用法[：:]|找不到|未找到曲目|无法识别|请求过于频繁/;
 let checked=0;
 for(const section of sheet.sections)for(const row of section.rows){
  const keys=[...(row.params||[]),...(row.more||[])];
  if(!keys.length&&!row.slots)continue;
  const options={group:section.id==='group',fresh:section.id==='play'&&row.goal!=='给企鹅随机换装'};
  for(const cmd of row.build||[row.cmds[0]]){
   const plain=cmd.replace(/[‹›]/g,''),base=await say(plain,options);
   const check=async(message,mustChange,random)=>{
    const got=await say(message,options);checked++;
    if(refused.test(got.text))failures.push(message+' → '+got.text.slice(0,80));
    else if(base.image&&!got.image&&!random)failures.push(message+' lost its image: '+got.text.slice(0,80));
    else if(mustChange&&got.text===base.text&&(random||got.spec===base.spec))failures.push(message+' is answered like '+plain);
   };
   // Groups without members and an empty sample answer the same whatever is added; only refusals can be seen there.
   const silent=section.id==='group'||row.goal==='大家的 B30 里都有什么';
   for(const key of keys){
    const param=params[key],values=param.flag?[param.label]:param.choices;
    for(const value of values)await check(plain+' '+(param.prefix||'')+value,!silent&&!(['国服','2027'].includes(value)||(key==='theme'&&value==='xvx')||(key==='oneDiff'&&value==='mas')),options.fresh);
    if(param.multi)await check(plain+' mas+ult',!silent);
   }
   const slotTexts=cmd.split(/[‹›]/);
   for(const [i,kind] of (row.slots||[]).entries()){
    if(slotTexts.length<=i*2+1)continue;
    for(const value of slots[kind].choices||slots[kind].hint||[]){
     await check(slotTexts.map((part,n)=>n===i*2+1?value:part).join(''),false,true);
    }
   }
  }
 }
 assert.deepEqual(failures,[],failures.length+' offered parameters do not work');
 console.log(`PASS help parameters: ${checked} combinations accepted by the bot`);
}finally{await server.close();}
