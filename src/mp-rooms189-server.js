// DeepChuni v189 · Multiplayer party rooms (non-bundled module)
// v192 upgrades: avatar validation (data URLs), kick / transfer-host, host-leave handoff,
// host-offline auto transfer + lazy lastSeenAt heartbeat, anytime isPublic/roomName,
// primary-key range index + 3s lobby cache + 80-room cap.
// Concatenated before src/server.js by scripts/compose.mjs. No import/export here.
// Storage: existing qq_bot_contexts149 table, zero D1 migrations.

const MP189_ROOM_PREFIX='mproom189:';
const MP189_MAX_PLAYERS=12;
const MP189_TTL_MS=45*60*1000;
const MP189_HOST_OFFLINE_MS=60000;
const MP189_MAX_ROOMS=80;
const MP189_LOBBY_CACHE_MS=3000;
const MP189_AVATAR_DATA_MAX=24500;
const MP189_REVEAL_MS=8000;
const MP189_PICK_MS=15000;
const MP189_LENS_STAGE_MS=12000;
const MP189_CLUE_STAGE_MS=10000;
const MP189_SPRINT_MS=12000;
function mp194StageMs(room,mode){
 if(room&&room.clueSec!=null&&Number.isFinite(Number(room.clueSec))){
  return mp189Int(room.clueSec,4,30,12)*1000;
 }
 return mode==='clue_rush'?MP189_CLUE_STAGE_MS:MP189_LENS_STAGE_MS;
}
function mp194SprintMs(room){
 if(room&&room.sprintSec!=null&&Number.isFinite(Number(room.sprintSec))){
  return mp189Int(room.sprintSec,5,30,12)*1000;
 }
 return MP189_SPRINT_MS;
}
function mp194RevealMs(room){
 if(room&&room.revealSec!=null&&Number.isFinite(Number(room.revealSec))){
  return mp189Int(room.revealSec,3,15,8)*1000;
 }
 return MP189_REVEAL_MS;
}
const MP189_CODE_ALPHABET='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const MP189_MODES=Object.freeze(['draw','lens_race','letters_race','clue_rush','chartle_race']);
const MP189_DEFAULT_AVATAR='/theme/avatar-blue-whale-reference';
const MP189_POOLS=Object.freeze(['hot14','cn','jp','touhou','orig','nico']);
const MP189_DRAW_POINTS=Object.freeze([120,95,75,60]);
const MP189_LENS_POINTS=Object.freeze([150,120,95,75,55]);
const MP189_CLUE_POINTS=Object.freeze([140,115,90,70,55]);
const MP189_VERSION_NAMES=Object.freeze({
 10000:'ORIGIN',10500:'ORIGIN PLUS',11000:'AIR',11500:'AIR PLUS',
 12000:'STAR',12500:'STAR PLUS',13000:'AMAZON',13500:'AMAZON PLUS',
 14000:'CRYSTAL',14500:'CRYSTAL PLUS',15000:'PARADISE',15500:'PARADISE LOST',
 20000:'NEW',20500:'NEW PLUS',21000:'SUN',21500:'SUN PLUS',
 22000:'LUMINOUS',22500:'LUMINOUS PLUS',23000:'VERSE',24000:'X-VERSE',
 24500:'X-VERSE-X',25000:'MATE'
});
let mp189AliasCache=null;
let mp189LastPruneAt=0;
let mp189LobbyCache={at:0,rooms:null};

function mp189ClearLobbyCache(){mp189LobbyCache={at:0,rooms:null};}

function mp189Json(data,status=200){return json(data,status,{'Cache-Control':'no-store'});}
function mp189Clone(value){try{return JSON.parse(JSON.stringify(value));}catch{return value;}}
function mp189Key(code){return MP189_ROOM_PREFIX+String(code||'');}
function mp189Text(value,max=80){
 return String(value??'').replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim().slice(0,max);
}
function mp189Avatar(value){
 if(typeof value==='string'){
  const raw=value.trim();
  if(/^data:image\//i.test(raw)){
   if(raw.length<=MP189_AVATAR_DATA_MAX&&/^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/=]{16,24000}$/.test(raw))return raw;
   return MP189_DEFAULT_AVATAR;
  }
 }
 const s=mp189Text(value,200);
 if(!s)return MP189_DEFAULT_AVATAR;
 if(/^https?:\/\/[^\s"'<>]{4,300}$/i.test(s))return s;
 if(/^\/theme\/[A-Za-z0-9._\-%/?=&]{1,140}$/.test(s))return s;
 if(/^\/api\/leaderboard\/avatar\/[A-Za-z0-9._-]{4,80}$/.test(s))return s;
 if(/^\/game-art\/[A-Za-z0-9._\-%/]{1,140}$/.test(s))return s;
 if(/^[A-Za-z0-9._-]{1,120}$/.test(s))return s;
 return MP189_DEFAULT_AVATAR;
}
function mp189Int(value,min,max,fallback){
 const n=Number(value);
 if(!Number.isFinite(n))return fallback;
 return Math.max(min,Math.min(max,Math.round(n)));
}
function mp189ValidPlayerId(value){
 const s=String(value??'').trim();
 return /^[A-Za-z0-9._:-]{1,48}$/.test(s)?s:'';
}
function mp189RandomBytes(size){
 const bytes=new Uint8Array(size);
 if(globalThis.crypto&&typeof globalThis.crypto.getRandomValues==='function')globalThis.crypto.getRandomValues(bytes);
 else for(let i=0;i<size;i++)bytes[i]=Math.floor(Math.random()*256);
 return bytes;
}
function mp189Token(){
 return Array.from(mp189RandomBytes(24),b=>b.toString(16).padStart(2,'0')).join('');
}
function mp189Uuid(){
 if(globalThis.crypto&&typeof globalThis.crypto.randomUUID==='function')return globalThis.crypto.randomUUID();
 return 'p'+mp189Token().slice(0,24);
}
function mp189Code(){
 const bytes=mp189RandomBytes(6);
 let out='';
 for(let i=0;i<6;i++)out+=MP189_CODE_ALPHABET[bytes[i]%MP189_CODE_ALPHABET.length];
 return out;
}
function mp189TokenMatch(a,b){
 const x=String(a??''),y=String(b??'');
 if(!x||!y||x.length!==y.length)return false;
 let diff=0;
 for(let i=0;i<x.length;i++)diff|=x.charCodeAt(i)^y.charCodeAt(i);
 return diff===0;
}
function mp189Bump(room,now=Date.now()){
 room.rev=Number(room.rev||0)+1;
 room.updatedAt=now;
 return room.rev;
}
function mp189Norm(value){
 if(typeof searchNorm173==='function')return searchNorm173(value);
 return String(value??'').normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]+/gu,'');
}
function mp189AliasMap(){
 if(mp189AliasCache)return mp189AliasCache;
 const map=new Map();
 const source=typeof BUILTIN_ALIASES==='object'&&BUILTIN_ALIASES?BUILTIN_ALIASES:null;
 const list=Array.isArray(source?.aliases)?source.aliases:[];
 for(const item of list){
  if(!item||item.id==null||!Array.isArray(item.aliases))continue;
  const id=Number(item.id);
  if(!Number.isFinite(id))continue;
  const out=item.aliases.map(a=>mp189Text(a,120)).filter(Boolean);
  if(out.length)map.set(id,out);
 }
 mp189AliasCache=map;
 return map;
}
function mp189AliasesFor(id){
 const list=mp189AliasMap().get(Number(id));
 return Array.isArray(list)?list.slice(0,40):[];
}
function mp189VersionName(version){
 const n=Number(version);
 return MP189_VERSION_NAMES[n]||String(n||'');
}
function mp189GenreLabel(genre){
 if(typeof genreDisplayLabel108==='function')return genreDisplayLabel108(genre,'cn');
 return String(genre??'');
}
function mp189GenreKey(genre){
 if(typeof normalizeGenreKey108==='function')return normalizeGenreKey108(genre);
 const s=String(genre??'').trim().toLowerCase();
 if(s==='东方project'||s==='東方project')return 'touhou';
 if(s==='原创'||s==='original')return 'original';
 if(s==='niconico')return 'niconico';
 return s;
}

// ---------------------------------------------------------------------------
// D1 persistence
// ---------------------------------------------------------------------------

async function mp189DeleteRoom(env,code){
 mp189ClearLobbyCache();
 try{await env.DB.prepare('DELETE FROM qq_bot_contexts149 WHERE qq_id=?').bind(mp189Key(code)).run();}catch{}
}
async function mp189Prune(env){
 const now=Date.now();
 if(now-mp189LastPruneAt<60000)return;
 mp189LastPruneAt=now;
 try{await env.DB.prepare("DELETE FROM qq_bot_contexts149 WHERE qq_id >= 'mproom189:' AND qq_id < 'mproom189;' AND expires_at <= ?").bind(now).run();}catch{}
}
async function mp189InsertRoom(env,room){
 const res=await env.DB.prepare('INSERT OR IGNORE INTO qq_bot_contexts149(qq_id,spec,page,total_pages,expires_at) VALUES(?,?,?,?,?)')
  .bind(mp189Key(room.code),JSON.stringify(room),Number(room.rev)||1,Array.isArray(room.players)?room.players.length:0,Date.now()+MP189_TTL_MS).run();
 return (res?.meta?.changes||0)>0;
}
async function mp189ReadRoomRow(env,code){
 const row=await env.DB.prepare('SELECT spec,page,total_pages,expires_at FROM qq_bot_contexts149 WHERE qq_id=?').bind(mp189Key(code)).first();
 if(!row)return null;
 if(Number(row.expires_at)<=Date.now()){await mp189DeleteRoom(env,code);return null;}
 let room;
 try{room=JSON.parse(row.spec);}catch{await mp189DeleteRoom(env,code);return null;}
 if(!room||typeof room!=='object'||String(room.code||'').toUpperCase()!==String(code||'').toUpperCase()){await mp189DeleteRoom(env,code);return null;}
 return {row,room};
}
async function mp199NotifyRoomDO(env,code,payload={}){
 try{
  const ns=env?.MP_ROOMS_DO;
  if(!ns||!code)return;
  const stub=typeof ns.getByName==='function'?ns.getByName(String(code).toUpperCase()):ns.get(ns.idFromName(String(code).toUpperCase()));
  await stub.fetch(new Request('https://mp-room.internal/notify',{
   method:'POST',
   headers:{'Content-Type':'application/json'},
   body:JSON.stringify(payload)
  })).catch(()=>{});
 }catch{}
}
async function mp199UpgradeRoomWs(request,env,u,code){
 if(request.headers.get('Upgrade')?.toLowerCase()!=='websocket'){
  return mp189Json({error:'需要 WebSocket 升级请求',fallback:'http'},426);
 }
 const ns=env?.MP_ROOMS_DO;
 if(!ns){
  return mp189Json({error:'当前部署未启用 Durable Objects WebSocket，自动降级为 HTTP 轮询',fallback:'http'},426);
 }
 const pid=mp189ValidPlayerId(u.searchParams.get('pid'));
 const ptok=String(u.searchParams.get('ptok')||'');
 const loaded=await mp189ReadRoomRow(env,code);
 if(!loaded)return mp189Json({error:'房间不存在或已过期'},404);
 const player=mp189PlayerFor(loaded.room,pid,ptok);
 if(!player)return mp189Json({error:'玩家凭证无效'},403);
 const stub=typeof ns.getByName==='function'?ns.getByName(code):ns.get(ns.idFromName(code));
 const wsUrl=`https://mp-room.internal/ws?code=${encodeURIComponent(code)}&pid=${encodeURIComponent(player.id)}&name=${encodeURIComponent(player.name||'')}`;
 return stub.fetch(new Request(wsUrl,request));
}
async function mp189MutateRoom(env,code,mutator){
 for(let attempt=0;attempt<5;attempt++){
  const loaded=await mp189ReadRoomRow(env,code);
  if(!loaded)return {error:'房间不存在或已过期',status:404};
  const {row,room}=loaded;
  let res;
  try{res=await mutator(room,row)||{};}catch(err){return {error:err?.message||'房间操作失败',status:500};}
  if(res.error)return res;
  if(res.delete){await mp189DeleteRoom(env,code);await mp199NotifyRoomDO(env,code,{deleted:true,kind:'delete'});return res;}
  const next=res.room||room;
  if(res.skip){res.room=next;res.rev=next.rev;return res;}
  if(Number(next.rev)===Number(row.page))mp189Bump(next,Date.now());
  const upd=await env.DB.prepare('UPDATE qq_bot_contexts149 SET spec=?,page=?,total_pages=?,expires_at=? WHERE qq_id=? AND page=?')
   .bind(JSON.stringify(next),Number(next.rev)||1,Array.isArray(next.players)?next.players.length:0,Date.now()+MP189_TTL_MS,mp189Key(code),row.page).run();
  if((upd?.meta?.changes||0)>0){
   res.room=next;res.rev=next.rev;
   await mp199NotifyRoomDO(env,code,{rev:next.rev,kind:'mutation'});
   return res;
  }
 }
 return {error:'房间状态繁忙，请稍后重试',status:409};
}
async function mp189LoadAndAdvance(env,code){
 for(let attempt=0;attempt<6;attempt++){
  const loaded=await mp189ReadRoomRow(env,code);
  if(!loaded)return null;
  const changed=await mp189AdvanceRoom(loaded.room,env,Date.now());
  if(!changed)return loaded;
  const upd=await env.DB.prepare('UPDATE qq_bot_contexts149 SET spec=?,page=?,total_pages=?,expires_at=? WHERE qq_id=? AND page=?')
   .bind(JSON.stringify(loaded.room),Number(loaded.room.rev)||1,loaded.room.players.length,Date.now()+MP189_TTL_MS,mp189Key(code),loaded.row.page).run();
  if((upd?.meta?.changes||0)>0)return {room:loaded.room,row:{...loaded.row,page:loaded.room.rev}};
 }
 return await mp189ReadRoomRow(env,code);
}

// ---------------------------------------------------------------------------
// Player identity & room helpers
// ---------------------------------------------------------------------------

function mp189PlayerFor(room,pid,ptok){
 const id=String(pid??'');
 if(!id)return null;
 const player=(room.players||[]).find(p=>p.id===id);
 if(!player)return null;
 return mp189TokenMatch(player.token,ptok)?player:null;
}
function mp189NewPlayer(id,name,avatar,token,now){
 return {id,name,avatar:avatar||'',score:0,streak:0,ready:false,connectedAt:now,lastSeenAt:now,token};
}
function mp189PushChat(room,entry,now){
 room.chat=Array.isArray(room.chat)?room.chat:[];
 const rawAvatar=typeof entry.avatar==='string'?entry.avatar:'';
 const msg={
  id:mp189Token().slice(0,12),
  pid:String(entry.pid||''),
  name:String(entry.name||'').slice(0,36),
  avatar:/^data:image\//i.test(rawAvatar)?'':mp189Avatar(rawAvatar),
  text:String(entry.text||'').slice(0,80),
  at:now,
  system:!!entry.system
 };
 room.chat.push(msg);
 if(room.chat.length>50)room.chat=room.chat.slice(-50);
}
function mp189SystemChat(room,text,now){
 mp189PushChat(room,{pid:'system',name:'系统',text,system:true},now);
}
function mp189AllSolved(room){
 const round=room.round;
 if(!round)return false;
 if(round.mode==='letters_race')return Array.isArray(round.songs)&&round.songs.length>0&&round.songs.every(s=>s.solved);
 if(round.mode==='draw'){
  const eligible=(room.players||[]).filter(p=>p.id!==round.drawerId);
  return eligible.length>0&&eligible.every(p=>(round.solved||[]).includes(p.id));
 }
 return (room.players||[]).length>0&&(room.players||[]).every(p=>(round.solved||[]).includes(p.id));
}

// ---------------------------------------------------------------------------
// Catalog pools & round creation
// ---------------------------------------------------------------------------

async function mp189PickSongs(room,env,count,now){
 const region=room.pool==='jp'?'jp':'cn';
 const version=room.pool==='jp'?25000:24527;
 let catalog;
 try{catalog=await queryCatalogFor(region,version,env,now);}catch{return [];}
 const source=Array.isArray(catalog?.songs)?catalog.songs:[];
 const used=new Set();
 for(const item of room.history||[]){
  if(Number.isFinite(Number(item.answerId)))used.add(Number(item.answerId));
  for(const id of item.songIds||[])if(Number.isFinite(Number(id)))used.add(Number(id));
 }
 const candidates=[];
 const seen=new Set();
 for(const song of source){
  if(!song||song.disabled||!String(song.title||'').trim())continue;
  const id=Number(song.id);
  if(!Number.isFinite(id)||id<=0||seen.has(id))continue;
  const mas=(song.difficulties||[]).find(d=>Number(d.difficulty)===3);
  if(!mas||mas.disabled)continue;
  const ult=(song.difficulties||[]).find(d=>Number(d.difficulty)===4);
  const masConst=Number(mas.level_value);
  if(room.pool==='hot14'&&(!Number.isFinite(masConst)||masConst<14.0))continue;
  const genreKey=mp189GenreKey(song.genre);
  if(room.pool==='touhou'&&genreKey!=='touhou')continue;
  if(room.pool==='orig'&&genreKey!=='original')continue;
  if(room.pool==='nico'&&genreKey!=='niconico')continue;
  const notesTotal=typeof mas.notes==='number'?mas.notes:(mas.notes?.total??null);
  const ultConst=Number(ult?.level_value);
  const ultNotesTotal=typeof ult?.notes==='number'?ult.notes:(ult?.notes?.total??null);
  seen.add(id);
  candidates.push({
   id,
   title:String(song.title||'').slice(0,180),
   artist:String(song.artist||'').slice(0,120),
   genre:String(song.genre||'').slice(0,40),
   version:Number(song.version)||0,
   bpm:Number(song.bpm)||0,
   masConst:Number.isFinite(masConst)&&masConst>0?masConst:null,
   masLevel:String(mas.level||''),
   notes:Number.isFinite(notesTotal)?Number(notesTotal):null,
   designer:String(mas.note_designer||'').slice(0,80),
   ultConst:Number.isFinite(ultConst)&&ultConst>0?ultConst:null,
   ultLevel:String(ult?.level||''),
   ultNotes:Number.isFinite(ultNotesTotal)?Number(ultNotesTotal):null,
   ultDesigner:String(ult?.note_designer||'').slice(0,80),
   aliases:mp189AliasesFor(id)
  });
 }
 if(!candidates.length)return [];
 const unused=candidates.filter(c=>!used.has(c.id));
 const pool=unused.length>=count?unused:candidates;
 mp189Shuffle(pool);
 return pool.slice(0,Math.max(1,count));
}
function mp189Shuffle(list){
 for(let i=list.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  const t=list[i];list[i]=list[j];list[j]=t;
 }
 return list;
}
function mp189Crop(stage){
 const s=Math.max(1,Math.min(5,Number(stage)||1));
 const w=Math.min(1,0.32+0.17*(s-1));
 const x=Math.round(((1-w)/2)*1000)/1000;
 return {x,y:x,w:Math.round(w*1000)/1000};
}
function mp189LensClue(round,stage){
 const a=round.answer;
 if(!a)return null;
 if(stage===2)return '版本：'+mp189VersionName(a.version);
 if(stage===3)return '乐曲种类：'+mp189GenreLabel(a.genre);
 if(stage===4)return 'MAS 定数：'+(Number.isFinite(a.masConst)?a.masConst.toFixed(1):'—')+' · 物量：'+(a.notes??'—');
 if(stage===5)return '曲师：'+(a.artist||'—')+' · BPM：'+(a.bpm||'—');
 return null;
}
function mp189AliasHint(answer){
 const alias=(answer.aliases||[]).find(a=>mp189Norm(a));
 if(!alias)return '暂无';
 return Array.from(String(alias)).slice(0,2).join('')+'…';
}
function mp189ClueRushClue(round,stage){
 const a=round.answer;
 if(!a)return null;
 if(stage===1)return '版本：'+mp189VersionName(a.version)+' · 乐曲种类：'+mp189GenreLabel(a.genre);
 if(stage===2)return 'MAS 定数：'+(Number.isFinite(a.masConst)?a.masConst.toFixed(1):'—')+' · BPM：'+(a.bpm||'—')+' · 物量：'+(a.notes??'—');
 if(stage===3)return '曲师：'+(a.artist||'—')+' · 谱师：'+(a.designer||'—');
 if(stage===4)return '曲名长度：'+Array.from(String(a.title||'')).length+' · 别名提示：'+mp189AliasHint(a);
 if(stage===5)return '模糊曲绘已开放';
 return null;
}
function mp189PickChartCrops(list,count=3){
 const items=(Array.isArray(list)?list:[]).filter(c=>Array.isArray(c)&&c.length>=4&&c.slice(0,4).every(v=>Number.isFinite(Number(v))));
 if(!items.length)return [];
 const shuffled=mp189Shuffle(items.slice());
 const picked=[];
 const keyOf=c=>[Number(c[0]),Number(c[1]),Number(c[2]),Number(c[3])].join(',');
 for(const c of shuffled){
  if(picked.length>=count)break;
  const x=Number(c[0]);
  if(picked.some(p=>Math.abs(Number(p[0])-x)<160))continue;
  picked.push([Number(c[0]),Number(c[1]),Number(c[2]),Number(c[3])]);
 }
 if(picked.length<count){
  const seen=new Set(picked.map(keyOf));
  for(const c of shuffled){
   if(picked.length>=count)break;
   const key=keyOf(c);
   if(seen.has(key))continue;
   seen.add(key);
   picked.push([Number(c[0]),Number(c[1]),Number(c[2]),Number(c[3])]);
  }
 }
 return picked;
}
function mp189ChartleClue(round,stage){
 const a=round?.answer;
 if(!a)return null;
 const isUlt=round.chartDiff==='ult';
 const diffLabel=isUlt?'ULTIMA':'MASTER';
 if(stage===1)return '难度 '+diffLabel;
 if(stage===2)return '版本 '+mp189VersionName(a.version)+' · 乐曲种类 '+mp189GenreLabel(a.genre);
 if(stage===3){
  const chartConst=isUlt&&Number.isFinite(a.ultConst)?a.ultConst:a.masConst;
  const chartNotes=isUlt&&a.ultNotes!=null?a.ultNotes:a.notes;
  return '定数 '+(Number.isFinite(chartConst)?chartConst.toFixed(1):'—')+' · BPM '+(a.bpm||'—')+' · 物量 '+(chartNotes??'—');
 }
 if(stage===4){
  const designer=isUlt&&a.ultDesigner?a.ultDesigner:a.designer;
  return '曲师 '+(a.artist||'—')+(designer?' · 谱师 '+designer:'');
 }
 if(stage===5)return '曲名长度 '+Array.from(String(a.title||'')).length+' · 别名提示 '+mp189AliasHint(a);
 return null;
}
function mp189UnsolvedTargets(round){
 if(!round)return [];
 if(round.mode==='letters_race')return (round.songs||[]).filter(s=>!s.solved).map(s=>s.song).filter(Boolean);
 return round.answer?[round.answer]:[];
}
async function mp189BuildRound(room,env,now){
 if(!Array.isArray(room.players)||!room.players.length)throw new Error('房间内没有玩家');
 const roundNo=Number(room.roundIdx||0)+1;
 if(room.mode==='draw'){
  const candidates=await mp189PickSongs(room,env,3,now);
  if(!candidates.length)throw new Error('当前曲池暂无可用曲目');
  const drawer=room.players[Number(room.roundIdx||0)%room.players.length]||room.players[0];
  room.round={
   no:roundNo,mode:'draw',drawerId:drawer?.id||room.hostId,
   candidates,pickedSongId:null,answer:null,
   strokes:[],hints:[],solved:[],results:[],
   startedAt:now,pickEndsAt:now+MP189_PICK_MS,playEndsAt:null,
   endedAt:null,revealEndsAt:null
  };
  room.status='picking';
  return;
 }
 if(room.mode==='letters_race'){
  const picks=await mp189PickSongs(room,env,3,now);
  if(!picks.length)throw new Error('当前曲池暂无可用曲目');
  const songs=picks.map(song=>({
   song,
   openChars:[],
   masked:mp189MaskedTitle(song.title,[]),
   solved:false,
   solvedBy:null,
   solvedAt:null
  }));
  room.round={
   no:roundNo,mode:'letters_race',songs,solved:[],results:[],
   startedAt:now,endsAt:now+mp189Int(room.turnSec,30,180,90)*1000,
   endedAt:null,revealEndsAt:null
  };
  room.status='playing';
  return;
 }
 if(room.mode==='chartle_race'){
  const [sdvxIdx,cropsData]=await Promise.all([
   typeof qq152SdvxIndex==='function'?qq152SdvxIndex(env).catch(()=>null):Promise.resolve(null),
   typeof qq169ChartleCrops==='function'?qq169ChartleCrops(env).catch(()=>null):Promise.resolve(null)
  ]);
  const cropsMap=cropsData?.charts||{};
  const hasCrops=ce=>Boolean(ce&&(Array.isArray(ce.c)?ce.c.length>0:Array.isArray(ce.crops)&&ce.crops.length>0));
  let chartlePool=[];
  try{
   const allSongs=await mp189PickSongs(room,env,9999,now);
   const used=new Set();
   for(const item of room.history||[]){
    if(Number.isFinite(Number(item.answerId)))used.add(Number(item.answerId));
    for(const id of item.songIds||[])if(Number.isFinite(Number(id)))used.add(Number(id));
   }
   for(const song of allSongs){
    const entry=sdvxIdx?.bySong?.[String(song.id)];
    if(!entry)continue;
    const sid=String(entry[0]);
    const folder=sid.slice(0,2);
    const mask=Number(entry[1])||0;
    if(mask&2){
     const key=folder+'/'+sid+'_mst';
     if(hasCrops(cropsMap[key]))chartlePool.push({song,diff:'mst',folder,sid,key,used:used.has(Number(song.id))});
    }
    if(mask&4){
     const key=folder+'/'+sid+'_ult';
     if(hasCrops(cropsMap[key]))chartlePool.push({song,diff:'ult',folder,sid,key,used:used.has(Number(song.id))});
    }
   }
  }catch{chartlePool=[];}
  const unused=chartlePool.filter(x=>!x.used);
  const pickList=mp189Shuffle((unused.length?unused:chartlePool).slice());
  let chosen=pickList[0]||null;
  if(!chosen){
   const [fallbackSong]=await mp189PickSongs(room,env,1,now);
   if(!fallbackSong)throw new Error('当前曲池暂无可用曲目');
   chosen={song:fallbackSong,diff:'mst',folder:'',sid:'',key:''};
  }
  const target=chosen.song;
  const cropEntry=chosen.key?cropsMap[chosen.key]:null;
  const chartCrops=mp189PickChartCrops(cropEntry?.c||cropEntry?.crops||[],3);
  const hasSheet=Boolean(chosen.folder&&chosen.sid);
  room.round={
   no:roundNo,mode:'chartle_race',stage:1,answer:target,
   chartUrl:hasSheet?'/api/chart-sheet/'+chosen.folder+'/'+chosen.sid+'/'+chosen.diff+'.webp':'',
   chartFallback:hasSheet?{folder:chosen.folder,sid:chosen.sid,diff:chosen.diff}:null,
   chartDiff:chosen.diff,chartCrops,
   clues:[],solved:[],results:[],
   startedAt:now,stageEndsAt:now+mp194StageMs(room,'chartle_race'),sprintEndsAt:null,
   endedAt:null,revealEndsAt:null
  };
  const firstClue=mp189ChartleClue(room.round,1);
  if(firstClue)room.round.clues.push(firstClue);
  room.status='playing';
  return;
 }
 const [target]=await mp189PickSongs(room,env,1,now);
 if(!target)throw new Error('当前曲池暂无可用曲目');
 if(room.mode==='lens_race'){
  room.round={
   no:roundNo,mode:'lens_race',stage:1,answer:target,
   crop:mp189Crop(1),jacketUrl:'/jacket/'+Number(target.id)+'?v=90',
   clues:[],solved:[],results:[],
   startedAt:now,stageEndsAt:now+mp194StageMs(room,'lens_race'),sprintEndsAt:null,
   endedAt:null,revealEndsAt:null
  };
  room.status='playing';
  return;
 }
 room.round={
  no:roundNo,mode:'clue_rush',stage:1,answer:target,
  crop:null,jacketUrl:'/jacket/'+Number(target.id)+'?v=90',
  clues:[],solved:[],results:[],blur:false,
  startedAt:now,stageEndsAt:now+mp194StageMs(room,'clue_rush'),sprintEndsAt:null,
  endedAt:null,revealEndsAt:null
 };
 const firstClue=mp189ClueRushClue(room.round,1);
 if(firstClue)room.round.clues.push(firstClue);
 room.status='playing';
}
function mp189StartDrawPlaying(room,round,candidate,now){
 round.answer=candidate;
 round.pickedSongId=Number(candidate.id);
 round.strokes=[];
 round.hints=[];
 round.startedAt=now;
 round.playEndsAt=now+mp189Int(room.turnSec,15,180,90)*1000;
 room.status='playing';
}
function mp189EndRound(room,now){
 if(!room.round||room.status==='reveal'||room.status==='finished')return;
 const round=room.round;
 round.endedAt=now;
 round.revealEndsAt=now+mp194RevealMs(room);
 room.status='reveal';
 const summary={no:round.no,mode:round.mode,at:now,solved:(round.results||[]).map(x=>({pid:x.pid,points:x.points}))};
 if(round.mode==='letters_race'){
  summary.songIds=(round.songs||[]).map(s=>s.song?.id).filter(Number.isFinite);
  summary.titles=(round.songs||[]).map(s=>s.song?.title||'');
  mp189SystemChat(room,'本轮答案：'+summary.titles.map(t=>'《'+t+'》').join('、'),now);
 }else if(round.answer){
  summary.answerId=round.answer.id;
  summary.title=round.answer.title;
  mp189SystemChat(room,'本轮答案：《'+round.answer.title+'》',now);
 }
 room.history=Array.isArray(room.history)?room.history:[];
 room.history.push(summary);
 if(room.history.length>50)room.history=room.history.slice(-50);
 mp189Bump(room,now);
}
function mp189FinishMatch(room,now){
 if(room.status==='finished')return;
 room.status='finished';
 if(room.round)room.round.revealEndsAt=now;
 mp189SystemChat(room,'比赛结束，感谢参与！',now);
 mp189Bump(room,now);
}
async function mp189StartNextRound(room,env,now){
 if(room.status==='finished')return;
 if(Number(room.roundIdx||0)+1>=Number(room.rounds||1)){
  mp189FinishMatch(room,now);
  return;
 }
 room.roundIdx=Number(room.roundIdx||0)+1;
 try{
  await mp189BuildRound(room,env,now);
  mp189Bump(room,now);
 }catch{
  mp189FinishMatch(room,now);
 }
}
async function mp189BeginMatch(room,env,now){
 room.roundIdx=0;
 room.round=null;
 room.history=[];
 room.chat=[];
 room.status='lobby';
 for(const player of room.players||[]){
  player.score=0;
  player.streak=0;
  player.ready=false;
 }
 await mp189BuildRound(room,env,now);
 mp189Bump(room,now);
}

// ---------------------------------------------------------------------------
// Guess matching & sanitization
// ---------------------------------------------------------------------------

function mp189TargetNames(target){
 const names=[target?.title,...(Array.isArray(target?.aliases)?target.aliases:[])]
  .map(mp189Norm).filter(Boolean);
 return [...new Set(names)];
}
function mp189MatchTargets(text,targets){
 const q=mp189Norm(text);
 if(!q||!Array.isArray(targets)||!targets.length)return null;
 const exact=[];
 for(const target of targets){
  if(!target)continue;
  if(mp189TargetNames(target).includes(q))exact.push(target);
 }
 if(exact.length===1)return exact[0];
 if(exact.length>1)return null;
 if(q.length<3)return null;
 const partial=[];
 for(const target of targets){
  if(!target)continue;
  const names=mp189TargetNames(target).filter(n=>n.length>=3);
  if(names.some(n=>n.includes(q)||q.includes(n)))partial.push(target);
 }
 return partial.length===1?partial[0]:null;
}
function mp189PublicAnswer(answer){
 if(!answer)return null;
 return {
  id:Number(answer.id),
  title:String(answer.title||''),
  artist:String(answer.artist||''),
  genre:String(answer.genre||''),
  version:Number(answer.version)||0,
  bpm:Number(answer.bpm)||0,
  masConst:Number.isFinite(Number(answer.masConst))?Number(answer.masConst):null,
  masLevel:String(answer.masLevel||''),
  notes:answer.notes??null,
  designer:String(answer.designer||''),
  aliases:Array.isArray(answer.aliases)?answer.aliases.slice(0,40):[],
  jacketId:Number(answer.jacketId||answer.id)||0
 };
}
function mp189DrawerAnswer(answer){
 if(!answer)return null;
 return {
  id:Number(answer.id),
  title:String(answer.title||''),
  jacketId:Number(answer.jacketId||answer.id)||0,
  aliases:Array.isArray(answer.aliases)?answer.aliases.slice(0,40):[],
  masConst:Number.isFinite(Number(answer.masConst))?Number(answer.masConst):null
 };
}
function mp189MaskableChar(ch){
 return !/[\s\p{P}]/u.test(ch);
}
function mp189MaskedTitle(title,openSet){
 const opened=new Set(Array.from(openSet||[]).map(x=>String(x).toLowerCase()));
 return Array.from(String(title||'')).map(ch=>{
  if(!mp189MaskableChar(ch))return ch;
  return opened.has(ch.toLowerCase())?ch:'■';
 }).join('');
}
function mp189RevealChar(slot,ch){
 const low=String(ch||'').toLowerCase();
 if(!low)return 0;
 const chars=Array.from(String(slot?.song?.title||''));
 let hits=0;
 for(const c of chars)if(mp189MaskableChar(c)&&c.toLowerCase()===low)hits++;
 if(!hits)return 0;
 const opened=new Set((slot.openChars||[]).map(x=>String(x).toLowerCase()));
 if(opened.has(low))return 0;
 opened.add(low);
 slot.openChars=[...opened];
 slot.masked=mp189MaskedTitle(slot.song.title,opened);
 return hits;
}
function mp189SanitizeRound(round,room,viewer){
 if(!round)return null;
 const status=room.status;
 const base={no:round.no,mode:round.mode,startedAt:round.startedAt};
 if(round.drawerId)base.drawerId=round.drawerId;
 if(status==='picking'){
  const isDrawer=!!viewer&&viewer.id===round.drawerId;
  return {...base,pickEndsAt:round.pickEndsAt,candidates:isDrawer?mp189Clone(round.candidates||[]):[]};
 }
 if(status==='playing'){
  if(round.mode==='draw'){
   const isDrawer=!!viewer&&viewer.id===round.drawerId;
   return {
    ...base,playEndsAt:round.playEndsAt,
    hints:mp189Clone(round.hints||[]),
    strokes:mp189Clone(round.strokes||[]),
    solved:mp189Clone(round.solved||[]),
    results:mp189Clone(round.results||[]),
    answer:isDrawer?mp189DrawerAnswer(round.answer):null
   };
  }
  if(round.mode==='lens_race'||round.mode==='clue_rush'){
   const solved=!!viewer&&(round.solved||[]).includes(viewer.id);
   return {
    ...base,stage:round.stage,stageEndsAt:round.stageEndsAt,
    sprintEndsAt:round.sprintEndsAt||null,crop:round.crop||null,
    jacketUrl:round.jacketUrl||'',blur:!!round.blur,
    clues:mp189Clone(round.clues||[]),
    solved:mp189Clone(round.solved||[]),
    results:mp189Clone(round.results||[]),
    answer:solved?mp189PublicAnswer(round.answer):null
   };
  }
  if(round.mode==='chartle_race'){
   const solved=!!viewer&&(round.solved||[]).includes(viewer.id);
   const stage=Number(round.stage||1);
   return {
    ...base,stage,stageEndsAt:round.stageEndsAt,sprintEndsAt:round.sprintEndsAt||null,
    chartUrl:round.chartUrl||'',
    chartFallback:round.chartFallback||null,
    chartDiff:round.chartDiff||'mst',
    visibleCrops:(round.chartCrops||[]).slice(0,stage>=4?3:stage>=2?2:1),
    clues:mp189Clone(round.clues||[]),
    solved:mp189Clone(round.solved||[]),
    results:mp189Clone(round.results||[]),
    answer:solved?mp189PublicAnswer(round.answer):null
   };
  }
  if(round.mode==='letters_race'){
   const openedSet=new Set();
   for(const sl of (round.songs||[]))for(const ch of (sl.openChars||[]))openedSet.add(ch);
   return {
    ...base,endsAt:round.endsAt,
    opened:[...openedSet],
    songs:(round.songs||[]).map((slot,i)=>slot.solved
     ?{slot:i,masked:slot.masked,solved:true,solvedBy:slot.solvedBy,...mp189PublicAnswer(slot.song)}
     :{slot:i,masked:slot.masked,solved:false,solvedBy:null,genre:mp189GenreLabel(slot.song?.genre),masConst:slot.song?.masConst??null}),
    solved:mp189Clone(round.solved||[]),
    results:mp189Clone(round.results||[])
   };
  }
 }
 if(status==='reveal'||status==='finished'){
  const out={
   ...base,endedAt:round.endedAt,revealEndsAt:round.revealEndsAt,
   solved:mp189Clone(round.solved||[]),
   results:mp189Clone(round.results||[]),
   answer:mp189PublicAnswer(round.answer)
  };
  if(round.mode==='draw'){
   out.hints=mp189Clone(round.hints||[]);
   out.strokes=mp189Clone(round.strokes||[]);
  }
  if(round.mode==='letters_race'){
   out.songs=(round.songs||[]).map((slot,i)=>({
    slot:i,masked:slot.masked,solved:!!slot.solved,solvedBy:slot.solvedBy||null,...mp189PublicAnswer(slot.song)
   }));
  }
  return out;
 }
 return base;
}
function sanitizeRoomForPlayer(room,pid,ptok){
 const viewer=mp189PlayerFor(room,pid,ptok);
 const now=Date.now();
 const out=mp189Clone(room);
 out.players=(out.players||[]).map(player=>{
  const copy={...player};
  delete copy.token;
  copy.offline=(now-Number(player.lastSeenAt||player.connectedAt||now))>=45000;
  return copy;
 });
 out.round=mp189SanitizeRound(room.round,room,viewer);
 return out;
}

// ---------------------------------------------------------------------------
// Timer transitions
// ---------------------------------------------------------------------------

async function mp189AdvanceOnce(room,env,now){
 const roster=Array.isArray(room.players)?room.players:[];
 if(roster.length>1){
  const host=roster.find(p=>p.id===room.hostId);
  const hostLast=Number(host?.lastSeenAt||host?.connectedAt||room.updatedAt||now);
  if(!host||(now-hostLast>=MP189_HOST_OFFLINE_MS)){
   const onlineOthers=roster.filter(p=>p.id!==room.hostId&&(now-Number(p.lastSeenAt||p.connectedAt||0)<MP189_HOST_OFFLINE_MS));
   if(onlineOthers.length>0){
    const picked=onlineOthers[Math.floor(Math.random()*onlineOthers.length)];
    room.hostId=picked.id;
    picked.lastSeenAt=now;
    mp189SystemChat(room,(host?('房主 '+host.name+' 离线时间过长，系统已随机将房主交接给 '+picked.name):('系统已随机将房主交接给 '+picked.name)),now);
    mp189Bump(room,now);
    mp189ClearLobbyCache();
    return true;
   }
  }
 }
 const round=room.round;
 if(!round)return false;
 if(room.status==='picking'&&round.mode==='draw'){
  if(now<round.pickEndsAt)return false;
  const candidate=(round.candidates||[])[0];
  if(candidate){
   mp189StartDrawPlaying(room,round,candidate,now);
   mp189Bump(room,now);
  }else{
   mp189EndRound(room,now);
  }
  return true;
 }
 if(room.status==='playing'){
  if(round.mode==='draw'){
   if(!round.playEndsAt)return false;
   const total=Math.max(1,round.playEndsAt-round.startedAt);
   const hintFactor=room.clueSec!=null&&Number.isFinite(Number(room.clueSec))?Math.max(0.4,Math.min(1.4,mp189Int(room.clueSec,4,30,12)/12)):1;
   const h1Frac=Math.max(0.2,Math.min(0.65,0.5*hintFactor));
   const h2Frac=Math.max(0.45,Math.min(0.85,0.75*hintFactor));
   if((round.hints||[]).length<1&&now>=round.startedAt+total*h1Frac){
    round.hints=[...(round.hints||[]),'提示：乐曲种类 '+mp189GenreLabel(round.answer?.genre)+' · 版本 '+mp189VersionName(round.answer?.version)];
    mp189Bump(room,now);
    return true;
   }
   if((round.hints||[]).length<2&&now>=round.startedAt+total*h2Frac){
    round.hints=[...(round.hints||[]),'提示：曲师 '+(round.answer?.artist||'—')+' · BPM '+(round.answer?.bpm||'—')];
    mp189Bump(room,now);
    return true;
   }
   if(now>=round.playEndsAt){mp189EndRound(room,now);return true;}
   return false;
  }
  if(round.mode==='lens_race'||round.mode==='clue_rush'){
   if(round.sprintEndsAt){
    if(now>=round.sprintEndsAt){mp189EndRound(room,now);return true;}
    return false;
   }
   if(now<round.stageEndsAt)return false;
   if(Number(round.stage)<5){
    round.stage=Number(round.stage||1)+1;
    round.stageEndsAt=now+mp194StageMs(room,round.mode);
    round.crop=round.mode==='lens_race'?mp189Crop(round.stage):(round.stage===5?mp189Crop(5):null);
    const clue=round.mode==='lens_race'?mp189LensClue(round,round.stage):mp189ClueRushClue(round,round.stage);
    if(clue)round.clues=[...(round.clues||[]),clue];
    if(round.mode==='clue_rush'&&round.stage===5)round.blur=true;
    mp189Bump(room,now);
    return true;
   }
   mp189EndRound(room,now);
   return true;
  }
  if(round.mode==='chartle_race'){
   if(round.sprintEndsAt){
    if(now>=round.sprintEndsAt){mp189EndRound(room,now);return true;}
    return false;
   }
   if(now<round.stageEndsAt)return false;
   if(Number(round.stage)<5){
    round.stage=Number(round.stage||1)+1;
    round.stageEndsAt=now+mp194StageMs(room,'chartle_race');
    const clue=mp189ChartleClue(round,round.stage);
    if(clue)round.clues=[...(round.clues||[]),clue];
    mp189Bump(room,now);
    return true;
   }
   mp189EndRound(room,now);
   return true;
  }
  if(round.mode==='letters_race'){
   if(now>=round.endsAt){mp189EndRound(room,now);return true;}
   return false;
  }
 }
 if(room.status==='reveal'&&round.revealEndsAt&&now>=round.revealEndsAt){
  await mp189StartNextRound(room,env,now);
  return true;
 }
 return false;
}
async function mp189AdvanceRoom(room,env,now){
 let changed=false;
 for(let i=0;i<6;i++){
  const step=await mp189AdvanceOnce(room,env,now);
  if(!step)break;
  changed=true;
 }
 return changed;
}

// ---------------------------------------------------------------------------
// HTTP actions
// ---------------------------------------------------------------------------

async function mp189ReadBody(request){
 try{
  const raw=await request.text();
  if(!raw)return {};
  const data=JSON.parse(raw);
  return data&&typeof data==='object'&&!Array.isArray(data)?data:{};
 }catch{return {};}
}
async function mp189Session(request,env){
 try{
  return typeof session==='function'?await session(request,env,false):null;
 }catch{return null;}
}
async function mp189RoomIndex(env){
 const cachedAt=Date.now();
 if(Array.isArray(mp189LobbyCache.rooms)&&cachedAt-mp189LobbyCache.at<MP189_LOBBY_CACHE_MS)return mp189Json({rooms:mp189LobbyCache.rooms});
 await mp189Prune(env);
 let rows=[];
 try{
  const res=await env.DB.prepare("SELECT qq_id,spec,page,total_pages,expires_at FROM qq_bot_contexts149 WHERE qq_id >= 'mproom189:' AND qq_id < 'mproom189;' AND expires_at > ? ORDER BY expires_at DESC LIMIT 30").bind(Date.now()).all();
  rows=res?.results||[];
 }catch{rows=[];}
 const rooms=[];
 for(const row of rows){
  let room;
  try{room=JSON.parse(row.spec);}catch{continue;}
  if(!room||!room.isPublic||!Array.isArray(room.players)||!room.players.length)continue;
  const host=(room.players||[]).find(p=>p.id===room.hostId)||room.players[0];
  rooms.push({
   code:String(room.code||''),
   name:String(room.name||''),
   mode:String(room.mode||''),
   pool:String(room.pool||''),
   status:String(room.status||'lobby'),
   playerCount:room.players.length,
   maxPlayers:MP189_MAX_PLAYERS,
   hostName:String(host?.name||'房主'),
   roundIdx:room.status==='lobby'?0:Number(room.round?.no||(Number(room.roundIdx||0)+1)),
   rounds:Number(room.rounds||1),
   clueSec:room.clueSec!=null?Number(room.clueSec):(room.mode==='clue_rush'?10:12),
   turnSec:Number(room.turnSec||90)
  });
 }
 mp189LobbyCache={at:Date.now(),rooms};
 return mp189Json({rooms});
}
async function mp189CreateRoom(request,env,body){
 const user=await mp189Session(request,env);
 const mode=body.mode==null?'draw':String(body.mode);
 const pool=body.pool==null?'hot14':String(body.pool);
 if(!MP189_MODES.includes(mode))return mp189Json({error:'未知的多人玩法'},400);
 if(!MP189_POOLS.includes(pool))return mp189Json({error:'未知的曲池'},400);
 const nickname=mp189Text(body.nickname||user?.display_name||user?.username,36)||'房主';
 const pid=mp189ValidPlayerId(body.playerId)||mp189Uuid();
 const token=mp189Token();
 const now=Date.now();
 try{
  const countRow=await env.DB.prepare("SELECT COUNT(*) AS cnt FROM qq_bot_contexts149 WHERE qq_id >= 'mproom189:' AND qq_id < 'mproom189;' AND expires_at > ?").bind(now).first();
  if(Number(countRow?.cnt||0)>=MP189_MAX_ROOMS)return mp189Json({error:'当前联机房间数已达上限，请稍后再试'},429);
 }catch{}
 const room={
  code:'',
  name:mp189Text(body.roomName,24)||nickname+'的房间',
  isPublic:body.isPublic!==false,
  mode,pool,
  rounds:mp189Int(body.rounds,1,20,5),
  turnSec:mp189Int(body.turnSec,15,180,90),
  clueSec:body.clueSec!=null?mp189Int(body.clueSec,4,30,12):(mode==='clue_rush'?10:12),
  sprintSec:body.sprintSec!=null?mp189Int(body.sprintSec,5,30,12):12,
  revealSec:body.revealSec!=null?mp189Int(body.revealSec,3,15,8):8,
  status:'lobby',hostId:pid,rev:1,createdAt:now,updatedAt:now,
  players:[mp189NewPlayer(pid,nickname,mp189Avatar(body.avatar),token,now)],
  roundIdx:0,round:null,history:[],chat:[]
 };
 for(let i=0;i<8;i++){
  room.code=mp189Code();
  if(await mp189InsertRoom(env,room)){mp189ClearLobbyCache();return mp189Json({serverNow:Date.now(),room:sanitizeRoomForPlayer(room,pid,token),self:{id:pid,token,name:nickname}});}
 }
 return mp189Json({error:'房间号生成失败，请重试'},503);
}
async function mp189JoinRoom(request,env,code,body){
 const user=await mp189Session(request,env);
 const res=await mp189MutateRoom(env,code,async room=>{
  const now=Date.now();
  const pid=mp189ValidPlayerId(body.playerId);
  if(pid&&Array.isArray(room.kicked)&&room.kicked.includes(pid))return {error:'你已被房主移出该房间',status:403};
  let player=pid?(room.players||[]).find(p=>p.id===pid):null;
  if(player&&!mp189TokenMatch(player.token,body.token))return {error:'玩家凭证无效，无法接管该席位',status:403};
  if(player){
   const nickname=mp189Text(body.nickname,36);
   if(nickname)player.name=nickname;
   const rawAvatar=typeof body.avatar==='string'?body.avatar.trim():'';
   if(rawAvatar)player.avatar=mp189Avatar(rawAvatar);
   player.connectedAt=now;
   player.lastSeenAt=now;
   mp189Bump(room,now);
   return {ok:true,self:{id:player.id,token:player.token,name:player.name}};
  }
  if((room.players||[]).length>=MP189_MAX_PLAYERS)return {error:'房间已满（最多 12 人）',status:409};
  const id=pid&&!(room.players||[]).some(p=>p.id===pid)?pid:mp189Uuid();
  const token=mp189Token();
  const nickname=mp189Text(body.nickname||user?.display_name||user?.username,36)||('玩家'+((room.players||[]).length+1));
  player=mp189NewPlayer(id,nickname,mp189Avatar(body.avatar),token,now);
  room.players.push(player);
  mp189Bump(room,now);
  return {ok:true,self:{id:player.id,token:player.token,name:player.name}};
 });
 if(res.error)return mp189Json({error:res.error},res.status||400);
 return mp189Json({serverNow:Date.now(),room:sanitizeRoomForPlayer(res.room,res.self.id,res.self.token),self:res.self});
}
async function mp189TouchHeartbeat(env,code,loaded,viewer,now){
 try{
  viewer.lastSeenAt=now;
  await env.DB.prepare('UPDATE qq_bot_contexts149 SET spec=?, expires_at=? WHERE qq_id=? AND page=?')
   .bind(JSON.stringify(loaded.room),Date.now()+MP189_TTL_MS,mp189Key(code),loaded.row.page).run();
 }catch{}
}
async function mp189GetRoom(env,u,code){
 const loaded=await mp189LoadAndAdvance(env,code);
 if(!loaded)return mp189Json({error:'房间不存在或已过期'},404);
 const pid=mp189Text(u?.searchParams?.get('pid'),48);
 const ptok=mp189Text(u?.searchParams?.get('ptok'),80);
 if(pid&&Array.isArray(loaded.room.kicked)&&loaded.room.kicked.includes(pid))return mp189Json({error:'你已被房主移出该房间',kicked:true},403);
 const viewer=mp189PlayerFor(loaded.room,pid,ptok);
 if(viewer){
  const now=Date.now();
  if(now-Number(viewer.lastSeenAt||viewer.connectedAt||0)>=20000)await mp189TouchHeartbeat(env,code,loaded,viewer,now);
 }
 const since=u?.searchParams?.get('since');
 if(since!=null&&since!==''&&Number(since)===Number(loaded.room.rev)){
  return mp189Json({unchanged:true,rev:Number(loaded.room.rev),serverNow:Date.now()});
 }
 return mp189Json({unchanged:false,rev:Number(loaded.room.rev),serverNow:Date.now(),room:sanitizeRoomForPlayer(loaded.room,pid,ptok)});
}
async function mp189ConfigRoom(env,code,body){
 const pid=mp189ValidPlayerId(body.pid);
 const ptok=String(body.ptok??'');
 const res=await mp189MutateRoom(env,code,async room=>{
  const player=mp189PlayerFor(room,pid,ptok);
  if(!player)return {error:'玩家凭证无效',status:403};
  const now=Date.now();
  player.lastSeenAt=now;
  if(room.hostId!==player.id)return {error:'只有房主可以修改房间设置',status:403};
  if(body.isPublic!=null){
   const next=!!body.isPublic;
   if(next!==!!room.isPublic){
    room.isPublic=next;
    mp189SystemChat(room,next?'房主已将房间切换为公开（大厅可见）':'房主已将房间切换为私密（仅凭房间码或链接加入）',now);
   }
  }
  if(body.roomName!=null){
   const name=mp189Text(body.roomName,24);
   if(name)room.name=name;
  }
  const configurable=room.status==='lobby'||room.status==='finished';
  const wantsModeOrPool=body.mode!=null||body.pool!=null;
  if(!configurable&&wantsModeOrPool)return {error:'比赛进行中无法修改玩法或曲池',status:409};
  if(body.mode!=null){
   const mode=String(body.mode);
   if(!MP189_MODES.includes(mode))return {error:'未知的多人玩法',status:400};
   room.mode=mode;
  }
  if(body.pool!=null){
   const pool=String(body.pool);
   if(!MP189_POOLS.includes(pool))return {error:'未知的曲池',status:400};
   room.pool=pool;
  }
  const paceNotes=[];
  if(body.rounds!=null){
   const rawRounds=Math.round(Number(body.rounds));
   if(!Number.isFinite(Number(body.rounds))||rawRounds<1||rawRounds>20)return {error:'回合数需为 1–20',status:400};
   const rounds=rawRounds;
   const minAllowed=!configurable?Math.max(1,Number(room.round?.no||(Number(room.roundIdx||0)+1))):1;
   if(rounds<minAllowed)return {error:`当前已进行到第 ${minAllowed} 轮，总轮次不能小于 ${minAllowed}`,status:400};
   if(rounds!==Number(room.rounds))paceNotes.push(`总轮次 ${rounds} 轮`);
   room.rounds=rounds;
  }
  if(body.turnSec!=null){
   const rawTurn=Math.round(Number(body.turnSec));
   if(!Number.isFinite(Number(body.turnSec))||rawTurn<15||rawTurn>180)return {error:'回合时长需为 15–180 秒',status:400};
   const turnSec=rawTurn;
   if(turnSec!==Number(room.turnSec))paceNotes.push(`单轮时长 ${turnSec}s`);
   room.turnSec=turnSec;
  }
  if(body.clueSec!=null){
   const rawClue=Math.round(Number(body.clueSec));
   if(!Number.isFinite(Number(body.clueSec))||rawClue<4||rawClue>30)return {error:'线索揭露间隔需为 4–30 秒',status:400};
   const clueSec=rawClue;
   const prevClue=room.clueSec!=null?Number(room.clueSec):(room.mode==='clue_rush'?10:12);
   if(clueSec!==prevClue)paceNotes.push(`线索每 ${clueSec}s`);
   room.clueSec=clueSec;
   if(room.status==='playing'&&room.round&&['chartle_race','lens_race','clue_rush'].includes(room.round.mode)&&!room.round.sprintEndsAt&&Number.isFinite(room.round.stageEndsAt)){
    room.round.stageEndsAt=Math.min(room.round.stageEndsAt,now+clueSec*1000);
   }
  }
  if(body.sprintSec!=null){
   const rawSprint=Math.round(Number(body.sprintSec));
   if(!Number.isFinite(Number(body.sprintSec))||rawSprint<5||rawSprint>30)return {error:'首杀冲刺时长需为 5–30 秒',status:400};
   const sprintSec=rawSprint;
   const prevSprint=room.sprintSec!=null?Number(room.sprintSec):12;
   if(sprintSec!==prevSprint)paceNotes.push(`冲刺 ${sprintSec}s`);
   room.sprintSec=sprintSec;
   if(room.status==='playing'&&room.round?.sprintEndsAt){
    room.round.sprintEndsAt=Math.min(room.round.sprintEndsAt,now+sprintSec*1000);
   }
  }
  if(body.revealSec!=null){
   const rawRev=Math.round(Number(body.revealSec));
   if(!Number.isFinite(Number(body.revealSec))||rawRev<3||rawRev>15)return {error:'揭晓停留时长需为 3–15 秒',status:400};
   const revealSec=rawRev;
   const prevRev=room.revealSec!=null?Number(room.revealSec):8;
   if(revealSec!==prevRev)paceNotes.push(`揭晓 ${revealSec}s`);
   room.revealSec=revealSec;
   if(room.status==='reveal'&&room.round?.revealEndsAt){
    room.round.revealEndsAt=Math.min(room.round.revealEndsAt,now+revealSec*1000);
   }
  }
  if(!configurable&&paceNotes.length){
   mp189SystemChat(room,'房主调整了房间节奏：'+paceNotes.join(' · '),now);
  }
  mp189Bump(room,now);
  return {ok:true};
 });
 if(res.error)return mp189Json({error:res.error},res.status||400);
 mp189ClearLobbyCache();
 return mp189Json({ok:true,rev:res.rev,serverNow:Date.now(),room:sanitizeRoomForPlayer(res.room,pid,ptok)});
}
async function mp189StartRoom(env,code,body){
 const pid=mp189ValidPlayerId(body.pid);
 const ptok=String(body.ptok??'');
 const res=await mp189MutateRoom(env,code,async room=>{
  const player=mp189PlayerFor(room,pid,ptok);
  if(!player)return {error:'玩家凭证无效',status:403};
  player.lastSeenAt=Date.now();
  if(room.hostId!==player.id)return {error:'只有房主可以开始游戏',status:403};
  if(room.status!=='lobby'&&room.status!=='finished')return {error:'比赛已经开始',status:409};
  if(!(room.players||[]).length)return {error:'房间内没有玩家',status:409};
  try{await mp189BeginMatch(room,env,Date.now());}
  catch(err){return {error:err?.message||'曲库加载失败，请稍后重试',status:503};}
  return {ok:true};
 });
 if(res.error)return mp189Json({error:res.error},res.status||400);
 return mp189Json({ok:true,rev:res.rev,serverNow:Date.now(),room:sanitizeRoomForPlayer(res.room,pid,ptok)});
}
async function mp189PickSong(env,code,body){
 const pid=mp189ValidPlayerId(body.pid);
 const ptok=String(body.ptok??'');
 const res=await mp189MutateRoom(env,code,async room=>{
  const player=mp189PlayerFor(room,pid,ptok);
  if(!player)return {error:'玩家凭证无效',status:403};
  player.lastSeenAt=Date.now();
  if(room.status!=='picking'||room.mode!=='draw')return {error:'当前不在选曲阶段',status:409};
  const round=room.round;
  if(!round||round.drawerId!==player.id)return {error:'只有画手可以选择曲目',status:403};
  const songId=Number(body.songId);
  const candidate=(round.candidates||[]).find(c=>Number(c.id)===songId);
  if(!candidate)return {error:'候选曲目不存在',status:400};
  mp189StartDrawPlaying(room,round,candidate,Date.now());
  mp189Bump(room,Date.now());
  return {ok:true};
 });
 if(res.error)return mp189Json({error:res.error},res.status||400);
 return mp189Json({ok:true,rev:res.rev,serverNow:Date.now(),room:sanitizeRoomForPlayer(res.room,pid,ptok)});
}
function mp189ClampCoord(value,min,max){
 const n=Number(value);
 if(!Number.isFinite(n))return min;
 return Math.max(min,Math.min(max,Math.round(n)));
}
function mp189SanitizeStrokes(input){
 if(!Array.isArray(input))throw new Error('笔画数据格式无效');
 if(input.length>220)throw new Error('笔画数量超过 220 条上限');
 return input.map(stroke=>{
  const color=String(stroke?.c||'#ffffff');
  if(!/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(color))throw new Error('笔画颜色无效');
  const width=Number(stroke?.w??4);
  if(!Number.isFinite(width)||width<1||width>40)throw new Error('笔画粗细无效');
  const pts=stroke?.pts;
  if(!Array.isArray(pts)||!pts.length)throw new Error('笔画坐标无效');
  const flat=[];
  if(typeof pts[0]==='object'){
   if(pts.length*2>600)throw new Error('单条笔画坐标超过上限');
   for(const point of pts){
    flat.push(mp189ClampCoord(point?.x,0,640),mp189ClampCoord(point?.y,0,420));
   }
  }else{
   if(pts.length>600||pts.length%2!==0)throw new Error('单条笔画坐标超过上限');
   for(let i=0;i<pts.length;i+=2){
    flat.push(mp189ClampCoord(pts[i],0,640),mp189ClampCoord(pts[i+1],0,420));
   }
  }
  return {c:color.toLowerCase(),w:Math.round(width),pts:flat};
 });
}
async function mp189Draw(env,code,body){
 const pid=mp189ValidPlayerId(body.pid);
 const ptok=String(body.ptok??'');
 const res=await mp189MutateRoom(env,code,async room=>{
  const player=mp189PlayerFor(room,pid,ptok);
  if(!player)return {error:'玩家凭证无效',status:403};
  player.lastSeenAt=Date.now();
  if(room.status!=='playing'||room.mode!=='draw')return {error:'当前不在绘画阶段',status:409};
  const round=room.round;
  if(!round||round.drawerId!==player.id)return {error:'只有画手可以作画',status:403};
  const op=String(body.op||'strokes');
  if(op==='clear'){
   round.strokes=[];
  }else if(op==='undo'){
   round.strokes=(round.strokes||[]).slice(0,-1);
  }else if(op==='strokes'){
   try{
    const clean=mp189SanitizeStrokes(body.strokes||[]);
    round.strokes=body.replace?clean:[...(round.strokes||[]),...clean].slice(0,220);
   }
   catch(err){return {error:err?.message||'笔画数据无效',status:400};}
  }else{
   return {error:'未知的绘画操作',status:400};
  }
  mp189Bump(room,Date.now());
  return {ok:true,strokeCount:(round.strokes||[]).length};
 });
 if(res.error)return mp189Json({error:res.error},res.status||400);
 return mp189Json({ok:true,rev:res.rev,strokeCount:res.strokeCount,serverNow:Date.now(),room:sanitizeRoomForPlayer(res.room,pid,ptok)});
}
async function mp189Guess(env,code,body){
 const pid=mp189ValidPlayerId(body.pid);
 const ptok=String(body.ptok??'');
 const res=await mp189MutateRoom(env,code,async room=>{
  const player=mp189PlayerFor(room,pid,ptok);
  if(!player)return {error:'玩家凭证无效',status:403};
  player.lastSeenAt=Date.now();
  if(room.status!=='playing')return {error:'当前不在作答阶段',status:409};
  const text=mp189Text(body.text,80);
  if(!text)return {error:'请输入答案',status:400};
  const round=room.round;
  if(!round)return {error:'当前没有进行中的回合',status:409};
  const now=Date.now();
  if(round.mode==='draw'){
   if(round.drawerId===player.id){
    if((body.songId!=null&&Number(body.songId)===Number(round.answer?.id))||mp189MatchTargets(text,[round.answer]))return {ok:true,blocked:true,skip:true,hint:'你是本轮画手，不能剧透答案，请在下方聊天室与大家互动哦～'};
    return {ok:true,correct:false,wrongGuess:true,skip:true};
   }
   if((round.solved||[]).includes(player.id))return {ok:true,correct:true,already:true,skip:true};
   const hitDraw=(body.songId!=null&&Number(body.songId)===Number(round.answer?.id))||mp189MatchTargets(text,[round.answer]);
   if(!hitDraw)return {ok:true,correct:false,wrongGuess:true,skip:true};
   const order=(round.solved||[]).length;
   const points=MP189_DRAW_POINTS[order]??60;
   player.score=Number(player.score||0)+points;
   player.streak=Number(player.streak||0)+1;
   const drawer=room.players.find(p=>p.id===round.drawerId);
   const beforeBonus=Math.min(120,30*(round.solved||[]).length);
   round.solved=[...(round.solved||[]),player.id];
   const afterBonus=Math.min(120,30*round.solved.length);
   if(drawer)drawer.score=Number(drawer.score||0)+(afterBonus-beforeBonus);
   round.results=[...(round.results||[]),{pid:player.id,points,at:now}];
   mp189SystemChat(room,player.name+' 猜中了！ +'+points,now);
   if(mp189AllSolved(room))mp189EndRound(room,now);
   else mp189Bump(room,now);
   return {ok:true,blocked:false,correct:true,points};
  }
  if(round.mode==='lens_race'||round.mode==='clue_rush'||round.mode==='chartle_race'){
   if((round.solved||[]).includes(player.id))return {ok:true,correct:true,already:true,skip:true};
   const hitRace=(body.songId!=null&&Number(body.songId)===Number(round.answer?.id))||mp189MatchTargets(text,[round.answer]);
   if(!hitRace)return {ok:true,correct:false,wrongGuess:true,skip:true};
   const table=round.mode==='clue_rush'?MP189_CLUE_POINTS:MP189_LENS_POINTS;
   const order=(round.solved||[]).length;
   const base=table[Math.max(0,Math.min(4,Number(round.stage||1)-1))]||55;
   const points=Math.max(20,base-Math.min(40,order*10));
   player.score=Number(player.score||0)+points;
   player.streak=Number(player.streak||0)+1;
   round.solved=[...(round.solved||[]),player.id];
   round.results=[...(round.results||[]),{pid:player.id,points,at:now}];
   if(!round.sprintEndsAt)round.sprintEndsAt=now+mp194SprintMs(room);
   mp189SystemChat(room,player.name+' 抢答成功！ +'+points,now);
   if(mp189AllSolved(room))mp189EndRound(room,now);
   else mp189Bump(room,now);
   return {ok:true,blocked:false,correct:true,points};
  }
  if(round.mode==='letters_race'){
   let targets=(round.songs||[]).filter(s=>!s.solved).map(s=>s.song);
   if(body.songId!=null){
    const sid=Number(body.songId);
    const slot=(round.songs||[]).find(s=>Number(s.song?.id)===sid);
    if(slot?.solved)return {ok:true,correct:true,already:true,skip:true};
    targets=targets.filter(s=>Number(s.id)===sid);
   }
   const match=mp189MatchTargets(text,targets);
   if(!match)return {ok:true,correct:false,wrongGuess:true,skip:true};
   const slot=(round.songs||[]).find(s=>s.song?.id===match.id&&!s.solved);
   if(!slot)return {ok:true,correct:true,already:true,skip:true};
   slot.solved=true;
   slot.solvedBy=player.id;
   slot.solvedAt=now;
   player.score=Number(player.score||0)+100;
   player.streak=Number(player.streak||0)+1;
   if(!(round.solved||[]).includes(player.id))round.solved=[...(round.solved||[]),player.id];
   round.results=[...(round.results||[]),{pid:player.id,points:100,at:now,songId:match.id}];
   mp189SystemChat(room,player.name+' 猜出了第'+((round.songs||[]).indexOf(slot)+1)+'首！ +100',now);
   if(mp189AllSolved(room))mp189EndRound(room,now);
   else mp189Bump(room,now);
   return {ok:true,blocked:false,correct:true,points:100};
  }
  return {error:'当前玩法不支持作答',status:400};
 });
 if(res.error)return mp189Json({error:res.error},res.status||400);
 if(res.blocked)return mp189Json({ok:true,blocked:true,hint:res.hint||'这轮不能剧透答案哦～'});
 if(res.wrongGuess)return mp189Json({ok:true,rev:res.rev,correct:false,wrongGuess:true,hint:'猜错了，再试试！'});
 return mp189Json({ok:true,rev:res.rev,serverNow:Date.now(),correct:!!res.correct,already:!!res.already,points:res.points||0,room:res.room?sanitizeRoomForPlayer(res.room,pid,ptok):undefined});
}
async function mp189Chat(env,code,body){
 const pid=mp189ValidPlayerId(body.pid);
 const ptok=String(body.ptok??'');
 const text=mp189Text(body.text,80);
 if(!text)return mp189Json({error:'请输入内容'},400);
 const res=await mp189MutateRoom(env,code,async room=>{
  const player=mp189PlayerFor(room,pid,ptok);
  if(!player)return {error:'玩家凭证无效',status:403};
  const now=Date.now();
  player.lastSeenAt=now;
  if(room.status==='playing'&&room.round){
   const targets=mp189UnsolvedTargets(room.round);
   if(targets.length&&mp189MatchTargets(text,targets))return {ok:true,blocked:true,skip:true};
  }
  mp189PushChat(room,{pid:player.id,name:player.name,avatar:player.avatar,text},now);
  mp189Bump(room,now);
  return {ok:true};
 });
 if(res.error)return mp189Json({error:res.error},res.status||400);
 if(res.blocked)return mp189Json({ok:true,blocked:true,hint:'检测到曲名关键词，请到「抢答框」提交答案，不要在聊天室剧透哦～'});
 return mp189Json({ok:true,rev:res.rev,serverNow:Date.now(),room:sanitizeRoomForPlayer(res.room,pid,ptok)});
}
async function mp189OpenLetter(env,code,body){
 const pid=mp189ValidPlayerId(body.pid);
 const ptok=String(body.ptok??'');
 const res=await mp189MutateRoom(env,code,async room=>{
  const player=mp189PlayerFor(room,pid,ptok);
  if(!player)return {error:'玩家凭证无效',status:403};
  player.lastSeenAt=Date.now();
  if(room.status!=='playing'||room.mode!=='letters_race')return {error:'当前不在开字母阶段',status:409};
  const chars=Array.from(String(body.ch??'').trim());
  if(chars.length!==1||/\s/u.test(chars[0])||chars[0]==='■')return {error:'请提供单个字母',status:400};
  const ch=chars[0];
  const now=Date.now();
  const round=room.round;
  let hits=0;
  for(const slot of round.songs||[]){
   if(slot.solved)continue;
   const hit=mp189RevealChar(slot,ch);
   hits+=hit;
   if(!slot.solved&&!slot.masked.includes('■')){
    slot.solved=true;
    slot.solvedBy=player.id;
    slot.solvedAt=now;
    if(!(round.solved||[]).includes(player.id))round.solved=[...(round.solved||[]),player.id];
   }
  }
  if(hits>0){
   const points=hits*10;
   player.score=Number(player.score||0)+points;
   mp189SystemChat(room,player.name+' 打开了 '+hits+' 个字符！ +'+points,now);
  }else if(!mp189AllSolved(room)){
   return {ok:true,hits:0,points:0,skip:true};
  }
  if(mp189AllSolved(room))mp189EndRound(room,now);
  else mp189Bump(room,now);
  return {ok:true,hits,points:hits*10};
 });
 if(res.error)return mp189Json({error:res.error},res.status||400);
 return mp189Json({ok:true,rev:res.rev,serverNow:Date.now(),hits:res.hits,points:res.points,room:sanitizeRoomForPlayer(res.room,pid,ptok)});
}
async function mp189Next(env,code,body){
 const pid=mp189ValidPlayerId(body.pid);
 const ptok=String(body.ptok??'');
 const res=await mp189MutateRoom(env,code,async room=>{
  const player=mp189PlayerFor(room,pid,ptok);
  if(!player)return {error:'玩家凭证无效',status:403};
  player.lastSeenAt=Date.now();
  if(room.hostId!==player.id)return {error:'只有房主可以推进回合',status:403};
  const now=Date.now();
  if(String(body.action||'')==='lobby'){
   room.status='lobby';
   room.round=null;
   room.roundIdx=0;
   room.history=[];
   for(const p of room.players||[]){p.score=0;p.streak=0;p.ready=false;}
   mp189SystemChat(room,'房主结束了当前对局，返回房间准备切换玩法',now);
   mp189Bump(room,now);
   return {ok:true};
  }
  if(String(body.action||'')==='advance_clue'){
   if(room.status!=='playing'||!room.round)return {error:'当前不在作答阶段',status:409};
   const round=room.round;
   if(round.mode==='draw'){
    const cnt=(round.hints||[]).length;
    if(cnt>=2)return {error:'本轮线索已全部揭露',status:409};
    const nextHint=cnt===0
     ?('提示：乐曲种类 '+mp189GenreLabel(round.answer?.genre)+' · 版本 '+mp189VersionName(round.answer?.version))
     :('提示：曲师 '+(round.answer?.artist||'—')+' · BPM '+(round.answer?.bpm||'—'));
    round.hints=[...(round.hints||[]),nextHint];
    mp189SystemChat(room,'房主提前揭示了一条线索',now);
    mp189Bump(room,now);
    return {ok:true};
   }
   if(['chartle_race','lens_race','clue_rush'].includes(round.mode)){
    if(round.sprintEndsAt)return {error:'冲刺倒计时中，即将揭晓答案',status:409};
    if(Number(round.stage||1)>=5)return {error:'已是最后阶段线索',status:409};
    round.stage=Number(round.stage||1)+1;
    round.stageEndsAt=now+mp194StageMs(room,round.mode);
    if(round.mode==='lens_race')round.crop=mp189Crop(round.stage);
    else if(round.mode==='clue_rush'&&round.stage===5){round.crop=mp189Crop(5);round.blur=true;}
    const clue=round.mode==='chartle_race'?mp189ChartleClue(round,round.stage):(round.mode==='lens_race'?mp189LensClue(round,round.stage):mp189ClueRushClue(round,round.stage));
    if(clue)round.clues=[...(round.clues||[]),clue];
    mp189SystemChat(room,`房主提前揭示了第 ${round.stage}/5 阶段线索`,now);
    mp189Bump(room,now);
    return {ok:true};
   }
   return {error:'当前玩法不支持提前揭示线索',status:400};
  }
  if(room.status==='lobby')return {error:'比赛尚未开始',status:409};
  if(room.status==='picking'||room.status==='playing'){
   if(room.status==='picking'&&room.mode==='draw'&&room.round&&!room.round.answer){
    room.round.answer=(room.round.candidates||[])[0]||null;
    room.round.pickedSongId=Number(room.round.answer?.id)||null;
   }
   mp189EndRound(room,now);
   return {ok:true};
  }
  if(room.status==='reveal'){
   await mp189StartNextRound(room,env,now);
   return {ok:true};
  }
  if(room.status==='finished')return {error:'比赛已结束，请使用 action: lobby 返回大厅',status:409};
  return {error:'当前无法推进回合',status:409};
 });
 if(res.error)return mp189Json({error:res.error},res.status||400);
 return mp189Json({ok:true,rev:res.rev,serverNow:Date.now(),room:sanitizeRoomForPlayer(res.room,pid,ptok)});
}
async function mp189Leave(env,code,body){
 const pid=mp189ValidPlayerId(body.pid);
 const ptok=String(body.ptok??'');
 const nextHostId=mp189ValidPlayerId(body.nextHostId);
 const res=await mp189MutateRoom(env,code,async room=>{
  const player=mp189PlayerFor(room,pid,ptok);
  if(!player)return {error:'玩家凭证无效',status:403};
  const now=Date.now();
  const wasHost=room.hostId===player.id;
  player.lastSeenAt=now;
  room.players=(room.players||[]).filter(p=>p.id!==player.id);
  if(!room.players.length)return {ok:true,deleted:true,delete:true};
  if(wasHost){
   let nextHost=nextHostId?room.players.find(p=>p.id===nextHostId):null;
   if(!nextHost){
    const online=room.players.filter(p=>now-Number(p.lastSeenAt||p.connectedAt||0)<MP189_HOST_OFFLINE_MS);
    const pool=online.length?online:room.players;
    nextHost=pool[Math.floor(Math.random()*pool.length)];
   }
   room.hostId=nextHost.id;
   nextHost.lastSeenAt=now;
   mp189SystemChat(room,player.name+' 退出了房间，房主已交接给 '+nextHost.name,now);
  }else{
   mp189SystemChat(room,player.name+' 退出了房间',now);
  }
  const round=room.round;
  if(round&&round.mode==='draw'&&round.drawerId===player.id&&(room.status==='picking'||room.status==='playing')){
   if(!round.answer)round.answer=(round.candidates||[])[0]||null;
   mp189EndRound(room,now);
  }else if(room.status==='playing'&&mp189AllSolved(room)){
   mp189EndRound(room,now);
  }else{
   mp189Bump(room,now);
  }
  return {ok:true};
 });
 if(res.error)return mp189Json({error:res.error},res.status||400);
 mp189ClearLobbyCache();
 if(res.deleted)return mp189Json({ok:true,deleted:true});
 return mp189Json({ok:true,rev:res.rev,room:sanitizeRoomForPlayer(res.room,pid,ptok)});
}
async function mp189Kick(env,code,body){
 const pid=mp189ValidPlayerId(body.pid);
 const ptok=String(body.ptok??'');
 const targetPid=mp189ValidPlayerId(body.targetPid);
 const res=await mp189MutateRoom(env,code,async room=>{
  const player=mp189PlayerFor(room,pid,ptok);
  if(!player)return {error:'玩家凭证无效',status:403};
  if(room.hostId!==player.id)return {error:'只有房主可以踢出玩家',status:403};
  const now=Date.now();
  player.lastSeenAt=now;
  const target=targetPid&&targetPid!==player.id?(room.players||[]).find(p=>p.id===targetPid):null;
  if(!target)return {error:'目标玩家不在房间内',status:404};
  room.players=(room.players||[]).filter(p=>p.id!==target.id);
  room.kicked=(Array.isArray(room.kicked)?room.kicked:[]).filter(id=>id&&id!==target.id);
  room.kicked.push(target.id);
  if(room.kicked.length>30)room.kicked=room.kicked.slice(-30);
  mp189SystemChat(room,'房主将 '+target.name+' 移出了房间',now);
  const round=room.round;
  if(round&&round.mode==='draw'&&round.drawerId===target.id&&(room.status==='picking'||room.status==='playing')){
   if(!round.answer)round.answer=(round.candidates||[])[0]||null;
   mp189EndRound(room,now);
  }else if(room.status==='playing'&&mp189AllSolved(room)){
   mp189EndRound(room,now);
  }else{
   mp189Bump(room,now);
  }
  return {ok:true};
 });
 if(res.error)return mp189Json({error:res.error},res.status||400);
 mp189ClearLobbyCache();
 return mp189Json({ok:true,rev:res.rev,serverNow:Date.now(),room:sanitizeRoomForPlayer(res.room,pid,ptok)});
}
async function mp189TransferHost(env,code,body){
 const pid=mp189ValidPlayerId(body.pid);
 const ptok=String(body.ptok??'');
 const targetPid=mp189ValidPlayerId(body.targetPid);
 const res=await mp189MutateRoom(env,code,async room=>{
  const player=mp189PlayerFor(room,pid,ptok);
  if(!player)return {error:'玩家凭证无效',status:403};
  if(room.hostId!==player.id)return {error:'只有房主可以交接房主',status:403};
  const now=Date.now();
  player.lastSeenAt=now;
  const target=targetPid&&targetPid!==player.id?(room.players||[]).find(p=>p.id===targetPid):null;
  if(!target)return {error:'目标玩家不在房间内',status:404};
  room.hostId=target.id;
  target.lastSeenAt=now;
  mp189SystemChat(room,player.name+' 将房主交接给了 '+target.name,now);
  mp189Bump(room,now);
  return {ok:true};
 });
 if(res.error)return mp189Json({error:res.error},res.status||400);
 mp189ClearLobbyCache();
 return mp189Json({ok:true,rev:res.rev,serverNow:Date.now(),room:sanitizeRoomForPlayer(res.room,pid,ptok)});
}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------

async function handleMultiplayerRoute189(request,env,u,path,method){
 if(typeof path!=='string'||!path.startsWith('/api/mp/'))return null;
 if(typeof isMultiplayerGamesEnabled189!=='function'||!isMultiplayerGamesEnabled189(u.hostname))return json({error:'多人联机实验功能仅在测试域名开放'},404);
 const httpMethod=String(method||request.method||'GET').toUpperCase();
 const cleanPath=String(path||'').split('?')[0];
 const parts=cleanPath.slice('/api/mp/'.length).split('/').filter(Boolean);
 try{
  if(parts[0]!=='rooms')return mp189Json({error:'多人联机接口不存在'},404);
  if(parts.length===1){
   if(httpMethod==='GET')return await mp189RoomIndex(env);
   if(httpMethod==='POST')return await mp189CreateRoom(request,env,await mp189ReadBody(request));
   return mp189Json({error:'方法不允许'},405);
  }
  const code=String(parts[1]||'').toUpperCase();
  if(!/^[A-Z0-9]{6}$/.test(code))return mp189Json({error:'房间号无效'},400);
  if(parts.length===2){
   if(httpMethod==='GET')return await mp189GetRoom(env,u,code);
   return mp189Json({error:'方法不允许'},405);
  }
  if(parts.length===3&&httpMethod==='GET'&&String(parts[2]||'').toLowerCase()==='ws'){
   return await mp199UpgradeRoomWs(request,env,u,code);
  }
  if(parts.length===3&&httpMethod==='POST'){
   const body=await mp189ReadBody(request);
   switch(String(parts[2]||'').toLowerCase()){
    case 'join':return await mp189JoinRoom(request,env,code,body);
    case 'config':return await mp189ConfigRoom(env,code,body);
    case 'start':return await mp189StartRoom(env,code,body);
    case 'pick':return await mp189PickSong(env,code,body);
    case 'draw':return await mp189Draw(env,code,body);
    case 'guess':return await mp189Guess(env,code,body);
    case 'chat':return await mp189Chat(env,code,body);
    case 'open-letter':return await mp189OpenLetter(env,code,body);
    case 'next':return await mp189Next(env,code,body);
    case 'leave':return await mp189Leave(env,code,body);
    case 'kick':return await mp189Kick(env,code,body);
    case 'transfer':return await mp189TransferHost(env,code,body);
    default:return mp189Json({error:'多人联机接口不存在'},404);
   }
  }
  return mp189Json({error:'多人联机接口不存在'},404);
 }catch(err){
  console.warn('handleMultiplayerRoute189 failed',err?.message||err);
  return mp189Json({error:'多人联机服务暂时不可用，请稍后重试'},500);
 }
}
