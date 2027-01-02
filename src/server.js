let chunirecSnapshotCache;
const LEADERBOARD_SNAPSHOT_PREFIX='lb:v13';
const HOURLY_LEADERBOARD_PREFIX=LEADERBOARD_SNAPSHOT_PREFIX+':hour:';
const LEADERBOARD_VERIFIED_PROVIDERS=new Set(['lxns','fish','direct']);
const LEADERBOARD_HOUR_MS=3600000;
const LEADERBOARD_DAY_MS=24*LEADERBOARD_HOUR_MS;
const LEADERBOARD_SHANGHAI_OFFSET=8*LEADERBOARD_HOUR_MS;
const SONG_LEADERBOARD_REFRESH_HOUR=0;
function prefSig108(raw){
 const s=typeof raw==='string'?raw:JSON.stringify(raw||{});
 let h=2166136261>>>0;
 for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0;}
 return h.toString(36)+'-'+s.length.toString(36);
}
// Called only by the authenticated admin router; no public HTTP route exposes it.
export function adminBuildVersion115(){
 return typeof BUILD_INFO!=='undefined'&&BUILD_INFO?.version?BUILD_INFO.version:'v115';
}
export function adminLeaderboardPrivacy115(preferencesRaw){
 let parsed={};
 if(preferencesRaw&&typeof preferencesRaw==='object')parsed=preferencesRaw;
 else if(typeof preferencesRaw==='string'&&preferencesRaw.trim()){try{parsed=JSON.parse(preferencesRaw);}catch{}}
 const pref=leaderboardPreferences(parsed);
 const character=avatarById.get(pref.avatarId)||avatarById.get(DEFAULT_AVATAR_ID);
 const avatarId=character?.id||DEFAULT_AVATAR_ID;
 const avatarName=character?.name||'大肥鹅';
 return {
  mode:pref.mode,
  hideLevel:!!pref.hideLevel,
  hideName:pref.hideName,
  hideAvatar:pref.hideAvatar,
  hideTrophy:pref.hideTrophy,
  hideBoard:pref.hideBoard,
  boards:pref.boards,
  anonAvatarId:avatarId,
  anonAvatarName:avatarName,
  anonDisplayName:avatarName+'【匿名】',
  anonAvatarUrl:'/theme/'+encodeURIComponent(avatarId)+'?head=1'
 };
}
export async function adminLeaderboardSnapshot115(typeInput,env){
 requireDB(env);
 const type=typeInput==='rating'?'rating':'op';
 const period=leaderboardPeriod136(type);
 const [{settings:privacy,revision},usersRes]=await Promise.all([
  leaderboardPrivacy(env),
  env.DB.prepare('SELECT id,username,display_name FROM users').all().catch(()=>({results:[]}))
 ]);
 const userById=new Map((usersRes.results||[]).map(u=>[u.id,u]));
 const snapRes=await getPlayerLeaderboardSnapshot281(env,{...period,privacy,revision},type,'op');
 const snap=snapRes.data||{entries:[],refreshedAt:period.startAt};
 const rankedEntries=[],optedOut=[];
 for(const entry of snap.entries||[]){
  const settings=privacy.get(entry.userId);
  const mode=leaderboardBoardMode(settings,type);
  const u=userById.get(entry.userId);
  if(mode==='off'){
   optedOut.push({userId:entry.userId,username:u?.username||'',displayName:u?.display_name||entry.name,playerName:entry.name,board:entry.board||'none',sourceOrigin:entry.sourceOrigin||null,op:entry.op,opPct:entry.opPct,rating:entry.rating});
  }else{
   rankedEntries.push({entry,settings,mode,u});
  }
 }
 const rows=[];
 let rank=0,anonymousInTop100=0,totalAnonymousRanked=0;
 for(let i=0;i<rankedEntries.length;i++){
  const {entry,settings,mode,u}=rankedEntries[i];
  const sameAsPrevious=entry.rankKey===rankedEntries[i-1]?.entry.rankKey;
  if(!sameAsPrevious)rank=i+1;
  const tied=sameAsPrevious||entry.rankKey===rankedEntries[i+1]?.entry.rankKey;
  const isAnon=mode==='anonymous';
  if(isAnon)totalAnonymousRanked++;
  if(i>=100)continue;
  if(isAnon)anonymousInTop100++;
  const character=isAnon?(avatarById.get(settings.avatarId)||avatarById.get(DEFAULT_AVATAR_ID)):null;
  rows.push({
   rank,tied,mode,hideLevel:!!settings?.hideLevel,
   publicName:isAnon?((character?.name||'大肥鹅')+'【匿名】'):entry.name,
   publicAvatar:isAnon?('/theme/'+encodeURIComponent(character?.id||DEFAULT_AVATAR_ID)+'?head=1'):entry.avatar,
   userId:entry.userId,
   username:u?.username||'',
   displayName:u?.display_name||entry.name,
   playerName:entry.name,
   realAvatar:entry.avatar,
   board:entry.board||'none',
   sourceOrigin:entry.sourceOrigin||null,
   trophy:entry.trophy||'',
   level:entry.level??null,
   op:entry.op,
   opPct:entry.opPct,
   opSource:entry.opSource||'computed',
   computedOp:entry.computedOp??entry.op,
   rating:entry.rating
  });
 }
 return {type,...period.schedule,refreshedAt:snap.refreshedAt,totalEligible:rankedEntries.length,anonymousInTop100,totalAnonymousRanked,optedOutCount:optedOut.length,rows,optedOut:optedOut.slice(0,200)};
}
export async function adminProfileCard87(source,env){
 const payload=JSON.parse(source.payload||'{}'),pref=sourcePreferenceData(source,payload?.scores),rawP=payload.player||{};
 const p=typeof reconcileTrophyWithCatalog299==='function'
  ?{...rawP,...(rawP.trophy?{trophy:reconcileTrophyWithCatalog299(rawP.trophy,payload?.scores)}:{}),...(rawP.trophySub1?{trophySub1:reconcileTrophyWithCatalog299(rawP.trophySub1,payload?.scores)}:{}),...(rawP.trophySub2?{trophySub2:reconcileTrophyWithCatalog299(rawP.trophySub2,payload?.scores)}:{})}
  :rawP;
 const [summary,sample]=await Promise.all([source79Summary(payload,pref,env,source.provider),computeMixedB50Sample(payload,source.provider,env).catch(()=>null)]);
 const avatarId=avatarById.has(pref.avatar)?pref.avatar:DEFAULT_AVATAR_ID;
 const fullTrophyCat=typeof ownedTrophyCatalog109==='function'?ownedTrophyCatalog109():PROFILE_TROPHIES.trophies;
 const trophy=selectedTrophy109(fullTrophyCat,pref,p);
 const isImage=trophy&&(trophy.art||trophy.color==='image'||/^(?:Spirit|Tribute|Legend)\s+of\s+/i.test(trophy.name||''));
 const art=trophy?.art?'/theme/'+encodeURIComponent(trophy.art):(isImage&&trophy?.id?'/game-art/trophy/'+Number(trophy.id):null);
 const resolvedColor=isImage?'image':(trophy?(trophyGroup109(trophy)==='aj-ult'?'ultima':resolveTrophyColor108(trophy)):'normal');
 return {sourceId:source.id,provider:source.provider,region:summary.region,name:pref.displayName||p.name||'未命名玩家',avatar:pref.avatarData||('/theme/'+encodeURIComponent(avatarId)+'?head=1'),board:pref.board||p.rating_possession||'none',trophy:trophy?.name||'未佩戴称号',trophyMeta:{id:trophy?.id??null,name:trophy?.name||'未佩戴称号',color:resolvedColor,art,description:trophy?.description||''},level:p.level??null,rebornCount:p.reborn_count??null,sourceTag:source.source_tag||'cn_arcade',rating:summary.rating,fittedRating:sample?.fittedRating??null,op:summary.op,max:summary.max,percent:summary.percent,played:summary.played,songs:summary.songs,partial:summary.partial,scope:summary.scope};
}
async function publicChunirec(){if(!chunirecSnapshotCache){const data=Uint8Array.from(atob(CHUNIREC_SNAPSHOT.gzip),c=>c.charCodeAt(0));chunirecSnapshotCache=new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).json();}return chunirecSnapshotCache;}
const CHUNISUPPORT_DIFFS=['basic','advanced','expert','master','ultima'],CHUNISUPPORT_TTL_MS=3600000,chunisupportStatsCache=new Map();
let chunisupportWindow107={start:0,count:0};
function chunisupportAllow107(){const now=Date.now();if(now-chunisupportWindow107.start>=60000)chunisupportWindow107={start:now,count:0};if(chunisupportWindow107.count>=30)return false;chunisupportWindow107.count++;return true;}
let embeddedChunisupportCache130=null,chunisupportMetaCache250=null;
const liveChunisupportCache130=new WeakMap(),chunisupportBandCache108=new WeakMap();
async function chunisupportChartMeta250(){
 const jpVer=typeof defaultConstantVersion==='function'?defaultConstantVersion('jp'):25500;
 const ref=typeof HISTORY_SNAPSHOTS!=='undefined'?(HISTORY_SNAPSHOTS[jpVer]||HISTORY_SNAPSHOTS[25000]):null;
 if(!chunisupportMetaCache250||chunisupportMetaCache250.ref!==ref){
  chunisupportMetaCache250={ref,promise:(async()=>{
   const map=new Map();
   const addSongs=songs=>{
    for(const s of songs||[]){
     const sid=Number(s.id);if(!Number.isInteger(sid))continue;
     for(const d of s.difficulties||[]){
      const di=Number(d.difficulty);if(!Number.isInteger(di)||di<0||di>4)continue;
      const key=sid+':'+di;
      if(!map.has(key))map.set(key,{title:s.title||'',level:d.level||'',artist:s.artist||'',note_designer:d.note_designer||''});
     }
    }
   };
   try{const jp=await archivedCatalog(jpVer);addSongs(jp?.songs);}catch{}
   if(jpVer!==25000){try{const jp25=await archivedCatalog(25000);addSongs(jp25?.songs);}catch{}}
   if(typeof CATALOG!=='undefined')addSongs(CATALOG?.songs);
   if(typeof DELETED_SONGS_JP!=='undefined')addSongs(DELETED_SONGS_JP?.songs);
   return map;
  })()};
 }
 return chunisupportMetaCache250.promise;
}
async function embeddedChunisupportSnapshot108(){
 if(!embeddedChunisupportCache130){
  const raw=typeof CHUNISUPPORT_SNAPSHOT!=='undefined'?CHUNISUPPORT_SNAPSHOT:null;
  if(!raw?.gzip)throw new AppError('chunisupport 快照暂不可用',503,'UNAVAILABLE','chunisupport');
  const data=Uint8Array.from(atob(raw.gzip),c=>c.charCodeAt(0));
  embeddedChunisupportCache130=(async()=>{
   const payload=await readSupportGzip130(new Blob([data]).stream());
   const charts={...(payload?.charts||{})};
   const extraRaw=typeof CHUNISUPPORT_EXTRA221!=='undefined'?CHUNISUPPORT_EXTRA221:null;
   if(extraRaw?.gzip){
    try{
     const eData=Uint8Array.from(atob(extraRaw.gzip),c=>c.charCodeAt(0));
     const extraCharts=await readSupportGzip130(new Blob([eData]).stream());
     if(extraCharts&&typeof extraCharts==='object'){
      for(const [k,v] of Object.entries(extraCharts)){
       if(!charts[k]&&v&&v.bands&&Number(v.id)>0&&Number.isInteger(v.difficulty))charts[k]=v;
      }
     }
    }catch{}
   }
   return {...payload,charts,retrievedAt:raw.retrievedAt,source:raw.source,chartCount:Object.keys(charts).length};
  })();
 }
 return embeddedChunisupportCache130;
}
async function publicChunisupportSnapshot108(env){
 const bucket=env?.SOCIAL_IMAGES;
 if(!bucket)return embeddedChunisupportSnapshot108();
 const now=Date.now(),cached=liveChunisupportCache130.get(bucket);
 if(cached?.expires>now)return cached.data;
 const data=readLiveChunisupport130(bucket).catch(()=>null).then(async live=>{
  if(!live)return embeddedChunisupportSnapshot108();
  const base=await embeddedChunisupportSnapshot108().catch(()=>null);
  if(!base?.charts)return live;
  const charts={...(base.charts||{}),...(live.charts||{})};
  return {...base,...live,charts,chartCount:Object.keys(charts).length,retainedCount:Object.keys(charts).length-(Number(live.refreshedCount)||0)};
 }).catch(()=>embeddedChunisupportSnapshot108());
 liveChunisupportCache130.set(bucket,{expires:now+300000,data});
 return data;
}
function chunisupportConstant109(id,difficulty){
 const chart=typeof CHUNISUPPORT_MAP==='undefined'?null:CHUNISUPPORT_MAP.byChart?.[id+':'+difficulty];
 return {constant:chart?.[0]??null,constantSource:chart?.[0]!=null?(chart[1]?'deepchuni':'chunisupport'):null};
}
async function chunisupportBand107(band,env){
 const raw=String(band||'').trim();
 const label=raw.toLowerCase()==='all'?'all':raw;
 if(label!=='all'&&!/^1[5-7]\.\d$/.test(label))throw new AppError('Rating 分段无效');
 const [snap,metaMap]=await Promise.all([publicChunisupportSnapshot108(env),chunisupportChartMeta250().catch(()=>null)]),charts=[];
 let bands=chunisupportBandCache108.get(snap);
 if(!bands){bands=new Map();chunisupportBandCache108.set(snap,bands);}
 if(bands.has(label))return bands.get(label);
 for(const c of Object.values(snap.charts||{})){
  const v=c.bands?.[label==='all'?'ALL':label==='17.7'?'17.7+':label];
  if(!v||!(Number(v.players)>0))continue;
  const meta=metaMap?.get(c.id+':'+c.difficulty)||null;
  charts.push({id:c.id,difficulty:c.difficulty,...(meta?{title:meta.title,level:meta.level,artist:meta.artist,note_designer:meta.note_designer}:{}),...chunisupportConstant109(c.id,c.difficulty),players:Number(v.players)||0,avg:Number.isFinite(v.avg)?Math.round(v.avg):null,median:Number.isFinite(v.median)?Math.round(v.median):null,max:Number(v.rank?.max)||0,sssp:Number(v.rank?.sssp)||0,sss:Number(v.rank?.sss)||0,ssp:Number(v.rank?.ssp)||0,ss:Number(v.rank?.ss)||0,sp:Number(v.rank?.sp)||0,s:Number(v.rank?.s)||0,aaal:Number(v.rank?.aaal)||0,aj:Number(v.combo?.aj)||0,ajc:Number(v.combo?.ajc)||0,fc:Number(v.combo?.fc)||0});
 }
 const data={band:label,source:'chunisupport',updatedAt:snap.retrievedAt,refreshedCount:snap.refreshedCount??null,retainedCount:snap.retainedCount??null,charts};
 bands.set(label,data);
 return data;
}
async function chunisupportChartStats107(songId,difficulty,env){
 const official=String(songId||'').trim(),diff=Number(difficulty);
 if(!/^\d+$/.test(official)||!Number.isInteger(diff)||diff<0||diff>4)throw new AppError('曲目或难度无效');
 const map=typeof CHUNISUPPORT_MAP!=='undefined'?CHUNISUPPORT_MAP:null,csId=map?.byOfficialId?.[official];
 if(!csId)throw new AppError('该曲目暂未收录到 chunisupport',404,'NOT_FOUND','chunisupport');
 const key=csId+':'+diff,now=Date.now(),cached=chunisupportStatsCache.get(key);
 if(cached&&cached.expires>now)return cached.data;
 if(!chunisupportAllow107())throw new AppError('chunisupport 查询过于频繁，请稍后重试',429,'RATE_LIMITED','chunisupport');
 const token=String(env.CHUNISUPPORT_TOKEN||'').trim(),diffName=CHUNISUPPORT_DIFFS[diff];
 const url=(token?CHUNISUPPORT_STATS_URL130:'https://api.chunisupport.net/internal/songs/')+encodeURIComponent(csId)+'/stats/'+diffName;
 let response;
 try{response=await fetch(url,{headers:{Accept:'application/json',...(token?{Authorization:'Bearer '+token}:{})}})}
 catch{throw new AppError('chunisupport 暂时无法连接，请稍后重试',502,'UPSTREAM','chunisupport')}
 if(response.status===404)throw new AppError('该谱面在 chunisupport 暂无统计数据',404,'NOT_FOUND','chunisupport');
 if(!response.ok)throw new AppError('chunisupport 返回异常（'+response.status+'）',502,'UPSTREAM','chunisupport');
 let payload;try{payload=await response.json()}catch{throw new AppError('chunisupport 返回格式异常',502,'UPSTREAM','chunisupport')}
 if(!Array.isArray(payload.stats))throw new AppError('chunisupport 返回格式异常',502,'UPSTREAM','chunisupport');
 const data={songId:official,difficulty:diff,...chunisupportConstant109(official,diff),source:'chunisupport',sourceUrl:'https://chunisupport.net/songs/'+encodeURIComponent(official)+'/chart-detail',retrievedAt:new Date().toISOString(),bands:payload.stats};
 if(chunisupportStatsCache.size>=400)chunisupportStatsCache.delete(chunisupportStatsCache.keys().next().value);
 chunisupportStatsCache.set(key,{expires:now+CHUNISUPPORT_TTL_MS,data});
 return data;
}

// Composed with the embedded page, catalog and verified local textures.
const CURRENT_VERSION=24000;
const json=(data,status=200,headers={})=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',...headers}});
class AppError extends Error{constructor(message,status=400,code='INVALID',stage=''){super(message);this.status=status;this.code=code;this.stage=stage;}}
const encoder=new TextEncoder();
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
const random=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
const hash=async s=>hex(await crypto.subtle.digest('SHA-256',encoder.encode(s)));
const bytes=s=>Uint8Array.from(s.match(/../g)||[],x=>parseInt(x,16));
const b64url=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
async function passwordHmac127(derivedHex,pepper){
 const macKey=await crypto.subtle.importKey('raw',encoder.encode(String(pepper)),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 return 'p2$'+hex(await crypto.subtle.sign('HMAC',macKey,encoder.encode(derivedHex)));
}
// Cloudflare Workers Web Crypto caps PBKDF2 at 100,000 iterations; pair with optional secret PASSWORD_PEPPER HMAC-SHA256.
async function passwordHash(password,salt,env=null){
 const key=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveBits']);
 const derived=hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:bytes(salt),iterations:100000},key,256));
 const pepper=String(env?.PASSWORD_PEPPER||'').trim();
 return pepper?passwordHmac127(derived,pepper):derived;
}
async function verifyPassword127(password,salt,storedHash,env=null){
 const stored=String(storedHash||'');
 const key=await crypto.subtle.importKey('raw',encoder.encode(String(password||'').slice(0,128)),'PBKDF2',false,['deriveBits']);
 const derived=hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:bytes(salt||'00'.repeat(32)),iterations:100000},key,256));
 const pepper=String(env?.PASSWORD_PEPPER||'').trim();
 if(stored.startsWith('p2$')){
  if(!pepper)return {ok:false,needsUpgrade:false};
  const candidate=await passwordHmac127(derived,pepper);
  return {ok:equal(candidate,stored),needsUpgrade:false};
 }
 const ok=equal(derived,stored);
 return {ok,needsUpgrade:Boolean(ok&&pepper)};
}
function equal(a,b){let n=a.length^b.length;for(let i=0;i<Math.max(a.length,b.length);i++)n|=(a.charCodeAt(i)||0)^(b.charCodeAt(i)||0);return n===0;}
async function seal(value,env){if(!/^[a-f0-9]{64}$/i.test(env.DATA_KEY||''))throw new AppError('本站设置有问题，暂时保存不了数据源，请联系管理员',503,'CONFIG');const iv=crypto.getRandomValues(new Uint8Array(12)),key=await crypto.subtle.importKey('raw',bytes(env.DATA_KEY),'AES-GCM',false,['encrypt']);const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,encoder.encode(JSON.stringify(value)));return hex(iv)+':'+hex(data);}
async function unseal(value,env){try{const [iv,data]=value.split(':'),key=await crypto.subtle.importKey('raw',bytes(env.DATA_KEY),'AES-GCM',false,['decrypt']);return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(iv)},key,bytes(data))));}catch{throw new AppError('数据源授权需要重新绑定',409,'REAUTHORIZE');}}
// HMAC secret for stateless dc_api_ / dc_sync_ tokens. An explicit SESSION_SECRET or TOKEN_SECRET (32+ chars) wins, so it can be rotated on its own;
// otherwise it is derived from the already-required DATA_KEY. Never fall back to a constant: tokens would be forgeable from the public source.
function tokenSigningSecret(env){const explicit=String(env?.SESSION_SECRET||env?.TOKEN_SECRET||'').trim();if(explicit.length>=32)return 'secret:'+explicit;if(/^[a-f0-9]{64}$/i.test(env?.DATA_KEY||''))return 'data-key:'+env.DATA_KEY.toLowerCase();throw new AppError('本站设置有问题，暂时用不了这项功能，请联系管理员',503,'CONFIG');}
function requireDB(env){if(!env.DB)throw new AppError('账号数据库暂未就绪，请稍后重试',503,'DATABASE');return env.DB;}
function originGuard(request){const origin=request.headers.get('Origin');if(origin!==new URL(request.url).origin)throw new AppError('请在本站页面提交操作',403,'ORIGIN');if(request.headers.get('Sec-Fetch-Site')==='cross-site')throw new AppError('不允许跨站操作',403,'ORIGIN');}
async function readBoundedText127(request,max){
 const cl=Number(request.headers.get('Content-Length')||0);
 if(Number.isFinite(cl)&&cl>max)throw new AppError('请求内容过大',413);
 if(!request.body){
  const text=await request.text();
  if(encoder.encode(text).byteLength>max)throw new AppError('请求内容过大',413);
  return text;
 }
 const reader=request.body.getReader(),chunks=[];
 let total=0;
 try{
  while(true){
   const {done,value}=await reader.read();
   if(done)break;
   if(!value)continue;
   total+=value.byteLength;
   if(total>max){await reader.cancel().catch(()=>{});throw new AppError('请求内容过大',413);}
   chunks.push(value);
  }
 }finally{try{reader.releaseLock();}catch{}}
 const merged=new Uint8Array(total);
 let offset=0;
 for(const c of chunks){merged.set(c,offset);offset+=c.byteLength;}
 return new TextDecoder().decode(merged);
}
async function body(request,max=16000){const text=await readBoundedText127(request,max);try{return JSON.parse(text)}catch{throw new AppError('请求格式不正确')}}
const cookie=(token,age=2592000)=>`chuni_session=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}`;
async function session(request,env,required=true){const token=request.headers.get('Cookie')?.match(/(?:^|;\s*)chuni_session=([a-f0-9]{64})/)?.[1];if(!token||!env.DB){if(required)throw new AppError('请先登录账号',401,'LOGIN');return null;}const user=await env.DB.prepare('SELECT u.id,u.username,u.display_name,u.qq,u.password_login_enabled,u.preferences_json,u.active_source_id,EXISTS(SELECT 1 FROM identities i WHERE i.user_id=u.id AND i.provider=\'qq\') qq_verified FROM users u JOIN sessions s ON s.user_id=u.id WHERE s.token_hash=? AND s.expires_at>?').bind(await hash(token),Date.now()).first();if(!user&&required)throw new AppError('登录已过期，请重新登录',401,'LOGIN');if(user){try{user.preferences=JSON.parse(user.preferences_json||'{}');}catch{user.preferences={};}delete user.preferences_json;}return user||null;}
async function recordVisit97(user,env,isPageLoad=false){
 if(!user||!env?.DB)return;
 const now=Date.now();
 try{
  // Throttle last_visit_at D1 writes to >=55s (compatible with 60s heartbeat) and visit_count to 30m session windows.
  const gap=1800000;
  await env.DB.prepare('UPDATE users SET visit_count=COALESCE(visit_count,0)+(CASE WHEN last_visit_at IS NULL OR last_visit_at<? THEN 1 ELSE 0 END),last_visit_at=? WHERE id=? AND (last_visit_at IS NULL OR last_visit_at<?)').bind(now-gap,now,user.id,now-55000).run();
 }catch{
  await env.DB.prepare('UPDATE users SET last_visit_at=? WHERE id=? AND (last_visit_at IS NULL OR last_visit_at<?)').bind(now,user.id,now-55000).run().catch(()=>{});
 }
}
let authPruneCounter127=0;
const GENERIC_RATE_BUCKETS127=new Set(['','auth','sync','import','source79-sync','friend79','preview197','dev-handoff','dev-handoff-exchange']);
async function rateAuth(request,env,username){
 const db=requireDB(env),now=Date.now(),ip=request.headers.get('CF-Connecting-IP')||'preview',bucket=String(username||'');
 const ipKey=await hash(ip+':'+bucket);
 await db.prepare('INSERT INTO auth_attempts(attempt_key,count,expires_at) VALUES(?,1,?) ON CONFLICT(attempt_key) DO UPDATE SET count=CASE WHEN expires_at<? THEN 1 ELSE count+1 END,expires_at=CASE WHEN expires_at<? THEN excluded.expires_at ELSE expires_at END').bind(ipKey,now+900000,now,now).run();
 const row=await db.prepare('SELECT count FROM auth_attempts WHERE attempt_key=?').bind(ipKey).first();
 if(row.count>12)throw new AppError('尝试过于频繁，请15分钟后重试',429,'RATE_LIMIT');
 // IP-independent per-account brute-force ceiling (prevents distributed credential stuffing).
 if(!GENERIC_RATE_BUCKETS127.has(bucket)){
  const acctKey=await hash('acct:'+bucket);
  await db.prepare('INSERT INTO auth_attempts(attempt_key,count,expires_at) VALUES(?,1,?) ON CONFLICT(attempt_key) DO UPDATE SET count=CASE WHEN expires_at<? THEN 1 ELSE count+1 END,expires_at=CASE WHEN expires_at<? THEN excluded.expires_at ELSE expires_at END').bind(acctKey,now+900000,now,now).run();
  const acctRow=await db.prepare('SELECT count FROM auth_attempts WHERE attempt_key=?').bind(acctKey).first();
  if(acctRow.count>20)throw new AppError('该账号尝试过于频繁，请15分钟后重试',429,'RATE_LIMIT');
 }
 if((++authPruneCounter127%20)===0){
  await db.prepare('DELETE FROM auth_attempts WHERE expires_at<?').bind(now-3600000).run().catch(()=>{});
 }
}
async function issueSession(user,env){const token=random();await env.DB.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)').bind(await hash(token),user.id,Date.now()+2592000000).run();return cookie(token);}
function validPassword(p){return typeof p==='string'&&p.length>=10&&p.length<=128;}
function versionOf(env){return Number(env.LXNS_CATALOG_VERSION)||CURRENT_VERSION;}
async function upstream(path,headers={},stage='读取成绩'){
 const response=await fetch('https://maimai.lxns.net/api/v0/'+path,{headers,signal:AbortSignal.timeout(20000)});
 let data;try{data=await response.json()}catch{throw new AppError('落雪网站暂时出错，不是你的账号问题，请过几分钟再试',502,'UPSTREAM',stage)}
 if(!response.ok||data.success===false){const messages={401:'落雪不认这次授权，密钥可能已重置或填错，请重新授权',403:'落雪没有允许本站读取你的成绩，请到落雪网站的第三方设置里打开读取权限',404:'落雪里还没有你的中二成绩，请先到落雪同步一次',429:'落雪现在请求太多，请等一分钟再试'};throw new AppError(messages[response.status]||(response.status>=500?'落雪网站暂时出错，不是你的账号问题，请过几分钟再试':'落雪没有给出成绩，请过几分钟再试'),response.status===429?429:502,'LXNS_'+response.status,stage);}
 return data.data??data;
}
const caches=new Map();
function archivedCatalog(version){const saved=HISTORY_SNAPSHOTS[version];if(!saved)return null;return (async()=>{const compressed=Uint8Array.from(atob(saved.gzip),c=>c.charCodeAt(0)),body=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip')),snapshot=await new Response(body).json();return {...snapshot,meta:{provider:saved.provider||'落雪 LXNS 版本快照',region:saved.region||'国服',version,requestedVersion:version,source:'snapshot',retrievedAt:saved.retrievedAt,sourceURL:saved.source,reference:!!saved.reference,unknownConstants:saved.unknownConstants||0,...(saved.cutoffDate?{cutoffDate:saved.cutoffDate,constantEvidence:saved.constantEvidence}:{}),theme:'X-VERSE-X'}}})();}
async function catalogFor(version,archive=false){if(archive&&HISTORY_SNAPSHOTS[version])return archivedCatalog(version);const cached=caches.get(version);if(cached&&Date.now()-cached.at<1800000)return {...cached.value,meta:{...cached.value.meta,source:'memory'}};try{const data=await upstream(`chunithm/song/list?version=${version}&notes=true`,{},'读取曲库');if(!Array.isArray(data.songs)||!data.songs.length)throw Error();const value={...data,meta:{provider:'落雪 LXNS',region:'国服',version,requestedVersion:version,source:'live',retrievedAt:new Date().toISOString(),theme:'X-VERSE-X'}};if(caches.size>=8)caches.delete(caches.keys().next().value);caches.set(version,{value,at:Date.now()});return value;}catch(error){if(cached)return {...cached.value,meta:{...cached.value.meta,source:'stale',error:error.message}};if(version!==CURRENT_VERSION&&HISTORY_SNAPSHOTS[version])return archivedCatalog(version);if(version!==CURRENT_VERSION)throw new AppError('该历史版本曲库暂时无法取得；未使用其他版本冒充',502,'VERSION_UNAVAILABLE');return {...CATALOG,meta:{provider:'内置曲库快照',region:'国服',version:CURRENT_VERSION,requestedVersion:version,source:'snapshot',retrievedAt:null,packagedAt:'2026-12-09',versionMismatch:false,theme:'X-VERSE-X'}};}}
const JP_TO_CN_GENRE180={
 'POPS & ANIME':'流行 & 动漫',
 'niconico':'niconico',
 '東方Project':'东方Project',
 'ORIGINAL':'原创',
 'VARIETY':'其他游戏',
 'イロドリミドリ':'彩绿',
 'ゲキマイ':'音击舞萌'
};
let cnScheduledRefMap180=null;
async function ensureCnScheduledRef180(now=Date.now()){
 if(!activeReleases('cn',now).length)return null;
 if(cnScheduledRefMap180)return cnScheduledRefMap180;
 const [cat245,cat250,cat255]=await Promise.all([
  Promise.resolve(archivedCatalog(24500)).catch(()=>null),
  Promise.resolve(archivedCatalog(25000)).catch(()=>null),
  Promise.resolve(archivedCatalog(25500)).catch(()=>null)
 ]);
 const map=new Map();
 for(const cat of [cat255,cat250,cat245]){
  for(const s of (cat?.songs||[]))map.set(Number(s.id),s);
 }
 if(map.size)cnScheduledRefMap180=map;
 return cnScheduledRefMap180;
}
// A CN release can differ from the source catalog and the Japanese charts.
// CN ULTIMA charts need an in-game unlock: an unplayed (or <=950,000) ULTIMA without a manual
// unlock counts toward neither OP nor the possession board. MASTER needs no unlock.
const ULTIMA_UNLOCK_REASON266='ULTIMA 需在游戏内解禁';
function withUltimaUnlock266(source){
 if(!source||!Array.isArray(source.songs))return source;
 let touched=false;
 const songs=source.songs.map(s=>{
  if(!(s.difficulties||[]).some(d=>Number(d.difficulty)===4&&!d.defaultLocked))return s;
  touched=true;
  return {...s,difficulties:s.difficulties.map(d=>Number(d.difficulty)===4&&!d.defaultLocked?{...d,defaultLocked:true,defaultLockScope:'chart',defaultLockReason:ULTIMA_UNLOCK_REASON266}:d)};
 });
 return touched?{...source,songs}:source;
}
// With conditional unlocks off, drop every unlock-type lock (catalog VERSE map songs, release
// defaultLocked entries); only the pre-go-live lock stays.
function withoutUnlockLocks266(source){
 if(!source||!Array.isArray(source.songs))return source;
 const strip=o=>{if(!o?.defaultLocked||isReleasePendingReason(o.defaultLockReason))return o;const c={...o};delete c.defaultLocked;delete c.defaultLockScope;delete c.defaultLockReason;return c;};
 let touched=false;
 const songs=source.songs.map(s=>{
  const next=strip(s),diffs=(s.difficulties||[]).map(strip);
  if(next===s&&diffs.every((d,i)=>d===s.difficulties[i]))return s;
  touched=true;return {...next,difficulties:diffs};
 });
 return touched?{...source,songs}:source;
}
function withNationalAvailability(source,jpRef=null,now=Date.now()){
 const base=withNationalReleases180(source,jpRef,now);
 return CONDITIONAL_UNLOCK_ENABLED?withUltimaUnlock266(base):withoutUnlockLocks266(base);
}
function withNationalReleases180(source,jpRef=null,now=Date.now()){
 if(!source||!Array.isArray(source.songs))return source;
 const unblocked=releaseAddedCharts('cn',now);
 const cnReleases=activeReleases('cn',now);
 let songs=source.songs;
 let unavailableCharts=Array.isArray(source.meta?.unavailableCharts)?source.meta.unavailableCharts.slice():[];
 if(!unblocked.has('76:4')){
  const luna=songs.find(s=>Number(s.id)===76),ultima=luna?.difficulties?.find(d=>Number(d.difficulty)===4);
  if(ultima){
   songs=songs.map(s=>s===luna?{...s,difficulties:s.difficulties.filter(d=>Number(d.difficulty)!==4)}:s);
   if(!unavailableCharts.some(x=>Number(x.id)===76&&Number(x.level_index)===4)){
    unavailableCharts.push({id:luna.id,title:luna.title,level_index:4,reason:'国服未上线'});
   }
  }
 }else{
  unavailableCharts=unavailableCharts.filter(x=>!(Number(x.id)===76&&Number(x.level_index)===4));
 }
 if(!cnReleases.length){
  return songs===source.songs&&unavailableCharts.length===(source.meta?.unavailableCharts?.length||0)
   ?source
   :{...source,songs,meta:{...source.meta,unavailableCharts}};
 }
 const removedSet=releaseRemovedSongIds('cn',now);
 const jpMap=jpRef instanceof Map?jpRef:(Array.isArray(jpRef?.songs)?new Map(jpRef.songs.map(s=>[Number(s.id),s])):cnScheduledRefMap180);
 const nextSongs=[];
 const byId=new Map();
 for(const s of songs){
  const sid=Number(s.id);
  if(removedSet.has(sid))continue;
  byId.set(sid,nextSongs.length);
  nextSongs.push(s);
 }
 for(const rel of cnReleases){
  const isLocked=releaseLocked(rel,now);
  const releaseReason=releasePendingReason(rel.date);
  for(const entry of rel.addSongs||[]){
   const sid=Number(entry.id);
   if(removedSet.has(sid))continue;
   const locked=isLocked||(CONDITIONAL_UNLOCK_ENABLED&&Boolean(entry.defaultLocked));
   const lockTags=locked?{defaultLocked:true,defaultLockScope:'song',defaultLockReason:isLocked?releaseReason:(entry.lockReason||'需在游戏内解禁')}:{};
   if(byId.has(sid)){
    const idx=byId.get(sid),cur=nextSongs[idx];
    if(locked){
     nextSongs[idx]={...cur,...lockTags,difficulties:(cur.difficulties||[]).map(d=>d.difficulty>=0&&d.difficulty<5?{...d,...lockTags}:d)};
    }else if(cur.defaultLockReason===releaseReason){
     // 07:00 launch: drop the temporary hard lock left by an earlier merged catalog.
     const cleared={...cur};
     delete cleared.defaultLocked;delete cleared.defaultLockScope;delete cleared.defaultLockReason;
     cleared.difficulties=(cur.difficulties||[]).map(d=>{
      if(d.difficulty<0||d.difficulty>4||d.defaultLockReason!==releaseReason)return d;
      const cd={...d};delete cd.defaultLocked;delete cd.defaultLockScope;delete cd.defaultLockReason;return cd;
     });
     nextSongs[idx]=cleared;
    }
    continue;
   }
   const refSong=jpMap?.get(sid);
   if(!refSong)continue;
   const mappedSong={
    ...refSong,
    genre:JP_TO_CN_GENRE180[refSong.genre]||refSong.genre,
    jp_release_date:refSong.jp_release_date||refSong.release_date||'',
    release_date:rel.date,
    ...lockTags,
    difficulties:(refSong.difficulties||[]).filter(d=>d.difficulty>=0&&d.difficulty<5).map(d=>({
     ...d,
     release_date:rel.date,
     ...lockTags
    }))
   };
   byId.set(sid,nextSongs.length);
   nextSongs.push(mappedSong);
  }
  for(const entry of rel.addCharts||[]){
   const sid=Number(entry.id),diff=Number(entry.difficulty);
   if(removedSet.has(sid)||!byId.has(sid))continue;
   const idx=byId.get(sid),cur=nextSongs[idx];
   const locked=isLocked||(CONDITIONAL_UNLOCK_ENABLED&&Boolean(entry.defaultLocked));
   const lockTags=locked?{defaultLocked:true,defaultLockScope:'chart',defaultLockReason:isLocked?releaseReason:(entry.lockReason||'需在游戏内解禁')}:{};
   const hasDiff=(cur.difficulties||[]).some(d=>Number(d.difficulty)===diff);
   if(hasDiff){
    if(locked){
     nextSongs[idx]={...cur,difficulties:cur.difficulties.map(d=>Number(d.difficulty)===diff?{...d,...lockTags}:d)};
    }else{
     const target=cur.difficulties.find(d=>Number(d.difficulty)===diff);
     if(target&&target.defaultLockReason===releaseReason){
      const cleared={...target};delete cleared.defaultLocked;delete cleared.defaultLockScope;delete cleared.defaultLockReason;
      nextSongs[idx]={...cur,difficulties:cur.difficulties.map(d=>Number(d.difficulty)===diff?cleared:d)};
     }
    }
    continue;
   }
   const refDiff=jpMap?.get(sid)?.difficulties?.find(d=>Number(d.difficulty)===diff);
   if(!refDiff)continue;
   const addedDiff={...refDiff,release_date:rel.date,...lockTags};
   const nextDiffs=[...(cur.difficulties||[]),addedDiff].sort((a,b)=>Number(a.difficulty)-Number(b.difficulty));
   nextSongs[idx]={...cur,difficulties:nextDiffs};
  }
 }
 const epoch=releaseEpoch('cn',now);
 return {
  ...source,
  songs:nextSongs,
  meta:{
   ...source.meta,
   unavailableCharts,
   ...(epoch?{cnScheduleEpoch:epoch,scheduledReleases:cnReleases.map(r=>r.id)}:{})
  }
 };
}
async function withNationalAvailabilityAsync180(source,jpRef=null,now=Date.now()){
 const ref=jpRef||await ensureCnScheduledRef180(now);
 return withNationalAvailability(source,ref,now);
}

function buildIntlAvailability164(jpSource){
 const regAvail=typeof REGION_AVAILABILITY164==='object'&&REGION_AVAILABILITY164?REGION_AVAILABILITY164:null;
 const activeIds=new Set(Array.isArray(regAvail?.intlActiveIds)?regAvail.intlActiveIds.map(Number):[]);
 if(!activeIds.size||!jpSource)return jpSource;
 const ultimaIds=Array.isArray(regAvail.intlUltimaIds)?new Set(regAvail.intlUltimaIds):null;
 const weIds=Array.isArray(regAvail.intlWorldsEndIds)?new Set(regAvail.intlWorldsEndIds):null;
 const byId=new Map();
 for(const s of (jpSource.songs||[]))byId.set(Number(s.id),s);
 const delJp=(typeof DELETED_SONGS_JP!=='undefined'&&Array.isArray(DELETED_SONGS_JP.songs))?DELETED_SONGS_JP.songs:[];
 for(const ds of delJp){
  const id=Number(ds.id);
  if(!byId.has(id)&&activeIds.has(id)){
   byId.set(id,{...ds,deleted:false,difficulties:(ds.difficulties||[]).map(d=>({...d,deleted:false}))});
  }
 }
 const songs=[];
 for(const id of activeIds){
  const s=byId.get(id);
  if(s&&!s.disabled)songs.push({
   ...s,deleted:false,
   difficulties:ultimaIds&&!ultimaIds.has(id)?s.difficulties.filter(d=>d.difficulty!==4):s.difficulties
  });
 }
 return {
  ...jpSource,
  songs,
  worldsEndSongs:weIds?(jpSource.worldsEndSongs||[]).filter(song=>weIds.has(song.id)):[],
  meta:{...(jpSource.meta||{}),version:regAvail.intlVersion?.version||24500,region:'国际服',
   intlAvailabilityVerifiedAt:regAvail.intlVersion?.verifiedAt||null}
 };
}

function regionDeletedSongs164(baseRegion,jpLatest,constants,now=Date.now()){
 const delJp=(typeof DELETED_SONGS_JP!=='undefined'&&Array.isArray(DELETED_SONGS_JP.songs))?DELETED_SONGS_JP.songs:[];
 if(baseRegion==='jp')return delJp;
 const regAvail=typeof REGION_AVAILABILITY164==='object'&&REGION_AVAILABILITY164?REGION_AVAILABILITY164:null;
 const baseIds=baseRegion==='cn'?(regAvail?.cnDeletedIds||[]):(regAvail?.intlDeletedIds||[]);
 const extraCnIds=baseRegion==='cn'?[...releaseRemovedSongIds('cn',now)]:[];
 const idList=[...new Set([...(Array.isArray(baseIds)?baseIds:[]),...extraCnIds].map(Number))];
 if(!idList.length)return [];
 const delJpMap=new Map(delJp.map(s=>[Number(s.id),s]));
 const jpMap=new Map((jpLatest?.songs||[]).map(s=>[Number(s.id),s]));
 const constMap=new Map((constants?.songs||[]).map(s=>[Number(s.id),s]));
 const out=[];
 for(const rawId of idList){
  const id=Number(rawId);
  const src=delJpMap.get(id)||jpMap.get(id)||constMap.get(id);
  if(!src)continue;
  const cSong=constMap.get(id);
  const cDiffs=new Map((cSong?.difficulties||[]).map(d=>[d.difficulty,d]));
  out.push({
   ...src,
   deleted:true,
   deletedRegion:baseRegion,
   difficulties:(src.difficulties||[]).filter(d=>d.difficulty>=0&&d.difficulty<5).map(d=>{
    const cv=cDiffs.get(d.difficulty);
    const lvVal=Number.isFinite(cv?.level_value)?cv.level_value:(Number.isFinite(d.level_value)?d.level_value:null);
    return {
     ...d,
     deleted:true,
     level:cv?.level||d.level,
     level_value:lvVal
    };
   })
  });
 }
 return out;
}

// Availability is independent of the selected constant table.
function catalogWithConstants(availability,constants,region,version,introductory=null,regionDelSongs=null,now=Date.now(),includeCnWe=false){
 const parsedReg=typeof parseLibraryRegion164==='function'?parseLibraryRegion164(region):{base:region==='cn'?'cn':'jp',includeDeleted:region==='jp_all',label:region==='cn'?'国服':region==='jp_all'?'日服（含删除曲）':'日服'};
 const byId=new Map(constants.songs.map(s=>[String(s.id),s])),introById=new Map((introductory?.songs||[]).map(s=>[String(s.id),s]));let unknownConstants=0,introductoryConstants=0,historicalReferenceConstants=0;
 const available=s=>!s.disabled&&releaseVisible(s.release_date,parsedReg.base,now);
 const songs=availability.songs.filter(available).map(song=>{
  const match=byId.get(String(song.id));const ds=new Map((match?.difficulties||[]).map(d=>[d.difficulty,d]));
  return {...song,difficulties:song.difficulties.filter(d=>d.difficulty>=0&&d.difficulty<5&&available(d)).map(d=>{let value=ds.get(d.difficulty),sourceVersion=version;
   // CN's mixed new pool includes charts introduced after the historical XV table.
   // Only absent new charts may use XVX; unknown historical values stay unknown.
   if(!value&&(d.version||song.version)>=24000&&introductory){value=introById.get(String(song.id))?.difficulties.find(x=>x.difficulty===d.difficulty);if(Number.isFinite(value?.level_value)){sourceVersion=Number(introductory.meta?.version||24500);introductoryConstants++;}}
   if(!value&&parsedReg.base==='intl'&&version>=24500&&Number.isFinite(d.level_value)){value=d;}
   if(!Number.isFinite(value?.level_value))unknownConstants++;if(value?.constantEvidenceType==='historical-op-crosscheck')historicalReferenceConstants++;return {...d,level:value?.level||d.level,level_value:Number.isFinite(value?.level_value)?value.level_value:null,constantSourceVersion:sourceVersion,constantEvidenceType:value?.constantEvidenceType||(value&&!Number.isFinite(value.level_value)?'missing':null)};})};
 }).filter(s=>s.difficulties.length);
 // Songs this version had that the current Japanese list no longer has, with the constants of that version.
 const listed=new Set(songs.map(s=>Number(s.id)));
 const removedSongs=parsedReg.base!=='jp'?null:constants.songs.filter(s=>Number(s.id)<8000&&!listed.has(Number(s.id))).map(({id,title,artist,genre,version:songVersion,release_date,difficulties})=>({id,title,artist,genre,version:songVersion,release_date,
  difficulties:difficulties.filter(d=>d.difficulty<5).map(d=>({difficulty:d.difficulty,level:d.level,level_value:d.level_value,version:d.version}))}));
 const delSongs=Array.isArray(regionDelSongs)?regionDelSongs:((typeof DELETED_SONGS_JP!=='undefined'&&Array.isArray(DELETED_SONGS_JP.songs))?DELETED_SONGS_JP.songs:[]);
 if(parsedReg.includeDeleted&&delSongs.length){
  const existingIds=new Set(songs.map(s=>Number(s.id)));
  for(const ds of delSongs){
   if(existingIds.has(Number(ds.id)))continue;
   songs.push({
    ...ds,
    deleted:true,
    difficulties:(ds.difficulties||[]).filter(d=>d.difficulty>=0&&d.difficulty<5).map(d=>({
     ...d,
     deleted:true,
     level_value:Number.isFinite(d.level_value)?d.level_value:null,
     constantSourceVersion:ds.lastVersion||ds.version||version
    }))
   });
  }
 }
 const regionLabel=parsedReg.label;
 const cnWorldsEnd=includeCnWe&&parsedReg.base==='cn'
  ?{worldsEndSongs:(availability.songs||[]).filter(s=>available(s)&&(Number(s.id)>=8000||(s.difficulties||[]).some(d=>d.difficulty===5&&available(d))))}:{};
 const jpWorldsEnd=parsedReg.base!=='cn'&&Array.isArray(availability.worldsEndSongs)
  ?{worldsEndSongs:availability.worldsEndSongs.filter(available)}:{};
 const versions=parsedReg.base==='jp'
  ?[...availability.versions,...RESERVED_GAME_VERSIONS.filter(entry=>!availability.versions.some(v=>v.version===entry.version))]
  :availability.versions;
 const intlVerifiedAt=availability.meta?.intlAvailabilityVerifiedAt;
 return {songs, ...(removedSongs?{removedSongs}:{}), ...(delSongs.length?{deletedSongs:delSongs}:{deletedSongs:[]}), ...cnWorldsEnd, ...jpWorldsEnd, genres:availability.genres,versions,meta:{...constants.meta,version,libraryRegion:region,baseRegion:parsedReg.base,includeDeleted:parsedReg.includeDeleted,region:regionLabel,availabilityVersion:availability.meta?.version,...(intlVerifiedAt?{intlAvailabilityVerifiedAt:intlVerifiedAt}:{}),unavailableCharts:availability.meta?.unavailableCharts||[],...(availability.meta?.cnScheduleEpoch?{cnScheduleEpoch:availability.meta.cnScheduleEpoch,scheduledReleases:availability.meta.scheduledReleases||[]}:{}),unknownConstants,constantVersion:version,introductoryConstants,historicalReferenceConstants}};
}
const regionalCatalogs=new Map();
function earlyHistoricalCatalog(archive,region,national,jpRef=null,now=Date.now()){
 const parsedReg=typeof parseLibraryRegion164==='function'?parseLibraryRegion164(region):{base:region==='cn'?'cn':'jp',includeDeleted:region==='jp_all',label:region};
 const version=archive.meta.version,cutoff=archive.meta.cutoffDate;
 const availableDate=value=>!value||value<=cutoff;
 let supported=null;
 if(parsedReg.base==='cn'){
  const extraCnDel=[...releaseRemovedSongIds('cn',now)];
  const cnDelIds=parsedReg.includeDeleted&&typeof REGION_AVAILABILITY164==='object'?new Set([...(REGION_AVAILABILITY164.cnDeletedIds||[]),...extraCnDel].map(Number)):null;
  supported=new Set(withNationalAvailability(national,jpRef,now).songs.filter(s=>!s.disabled&&releaseVisible(s.release_date,'cn',now)).flatMap(s=>
   s.difficulties.filter(d=>!d.disabled&&releaseVisible(d.release_date,'cn',now)).map(d=>`${s.id}:${d.difficulty}`)));
  if(cnDelIds){
   for(const s of archive.songs)if(cnDelIds.has(Number(s.id)))for(const d of s.difficulties||[])supported.add(`${s.id}:${d.difficulty}`);
  }
 }else if(parsedReg.base==='intl'&&typeof REGION_AVAILABILITY164==='object'){
  const intlSet=new Set([
   ...(REGION_AVAILABILITY164.intlActiveIds||[]).map(Number),
   ...(parsedReg.includeDeleted?(REGION_AVAILABILITY164.intlDeletedIds||[]).map(Number):[])
  ]);
  supported=new Set();
  for(const s of archive.songs)if(intlSet.has(Number(s.id)))for(const d of s.difficulties||[])supported.add(`${s.id}:${d.difficulty}`);
 }
 let unknownConstants=0;
 const songs=archive.songs.filter(s=>!s.disabled&&s.version<=version&&availableDate(s.release_date)).flatMap(s=>{
  const difficulties=s.difficulties.filter(d=>!d.disabled&&d.difficulty>=0&&d.difficulty<(version<20000?4:5)&&d.version<=version&&availableDate(d.release_date)&&(!supported||supported.has(`${s.id}:${d.difficulty}`)));
  if(!difficulties.length)return [];
  unknownConstants+=difficulties.filter(d=>!Number.isFinite(d.level_value)).length;
  return [{...s,difficulties}];
 });
 const genres=new Set(songs.map(song=>song.genre));
 return {...archive,songs,genres:archive.genres.filter(g=>genres.has(g.genre)),deletedSongs:[],meta:{...archive.meta,
  libraryRegion:region,baseRegion:parsedReg.base,includeDeleted:parsedReg.includeDeleted,
  region:parsedReg.base==='cn'?(parsedReg.includeDeleted?'国服（含删除曲）· 历史定数':'国服曲库 · 日服历史定数'):parsedReg.base==='intl'?(parsedReg.includeDeleted?'国际服（含删除曲）· 历史在库':'国际服 · 历史档案'):(parsedReg.includeDeleted?'日服（含删除曲）· 历史在库':'日服历史档案'),
  constantVersion:version,availabilityVersion:version,unknownConstants}};
}
async function queryCatalogFor(region,version,env,now=Date.now(),includeCnWe=false){
 const baseVersion=typeof canonicalConstantVersion151==='function'?canonicalConstantVersion151(version):(version===24527?24500:version===23026?23000:version);
 if(!['cn','cn_all','jp','jp_all','intl','intl_all'].includes(region)||!Number.isInteger(version)||!Object.hasOwn(HISTORY_SNAPSHOTS,baseVersion))throw new AppError('曲库或定数版本无效');
 const parsedReg=typeof parseLibraryRegion164==='function'?parseLibraryRegion164(region):{base:region==='cn'?'cn':'jp',includeDeleted:region==='jp_all'};
 const schedEpoch=releaseEpoch(parsedReg.base,now);
 const key=region+':'+version+':'+versionOf(env)+':'+(parsedReg.base==='cn'?(caches.get(versionOf(env))?.at||0):0)+':'+schedEpoch+(includeCnWe?':we':''),cached=regionalCatalogs.get(key);if(cached&&Date.now()-cached.at<1800000)return cached.value;
 const constants=await archivedCatalog(baseVersion);if(!constants)throw new AppError('定数版本暂不可用',503);
 // The JP X-VERSE archive is a constant table; it must never replace CN availability.
 const national=caches.get(versionOf(env))?.value||(versionOf(env)===CURRENT_VERSION?CATALOG:await archivedCatalog(versionOf(env)))||CATALOG;
 let value;
 if(isEarlyHistoricalConstant(baseVersion)){
  const jpRef=parsedReg.base==='cn'?await ensureCnScheduledRef180(now):null;
  value=earlyHistoricalCatalog(constants,region,national,jpRef,now);
 }else{
  const jpLatestVer=typeof defaultConstantVersion==='function'?defaultConstantVersion('jp'):25500;
  const jpLatest=baseVersion===jpLatestVer?constants:(await archivedCatalog(jpLatestVer))||(await archivedCatalog(25000));
  const intlAvailVer=Number(typeof REGION_AVAILABILITY164==='object'&&REGION_AVAILABILITY164?.intlVersion?.version)||(typeof defaultConstantVersion==='function'?defaultConstantVersion('intl'):25000);
  const intlBase=parsedReg.base==='intl'?(baseVersion===intlAvailVer?constants:(await archivedCatalog(intlAvailVer))||jpLatest):null;
  const availability=parsedReg.base==='cn'?await withNationalAvailabilityAsync180(national,baseVersion===24500?constants:null,now):parsedReg.base==='intl'?buildIntlAvailability164(intlBase||jpLatest||constants):(jpLatest||constants);
  const introductory=parsedReg.base!=='cn'&&baseVersion!==jpLatestVer?jpLatest:null;
  const delForRegion=regionDeletedSongs164(parsedReg.base,jpLatest||constants,constants,now);
  value=catalogWithConstants(availability,constants,region,version,introductory,delForRegion,now,includeCnWe);
  if(value?.meta)value.meta.baseConstantVersion=baseVersion;
 }
 if(regionalCatalogs.size>=24)regionalCatalogs.delete(regionalCatalogs.keys().next().value);
 regionalCatalogs.set(key,{at:Date.now(),value});
 return value;
}
async function applyAutoUnlockLocksAfterSync180(sourceId,user,previousScores,nextScores,env,now=Date.now()){
 if(!sourceId||!user?.id||!env?.DB||typeof reconcileOPLocksOnScores180!=='function')return {autoUnlockedSongs:[],autoUnlockedCharts:[]};
 for(let attempt=0;attempt<3;attempt++){
  const row=await ownedSource(sourceId,user,env);
  const oldPref=sourcePreferenceData(row);
  const rec=reconcileOPLocksOnScores180(previousScores,nextScores,oldPref,now);
  if(!rec.changed)return {autoUnlockedSongs:rec.autoUnlockedSongs,autoUnlockedCharts:rec.autoUnlockedCharts};
  const text=JSON.stringify(rec.preferences);
  try{assertFileImportRowBudget(row.payload,row.credentials,text);}catch{return {autoUnlockedSongs:rec.autoUnlockedSongs,autoUnlockedCharts:rec.autoUnlockedCharts};}
  const res=await env.DB.prepare('UPDATE sources SET preferences=? WHERE id=? AND user_id=? AND preferences=?').bind(text,row.id,user.id,row.preferences||'{}').run();
  if(res.meta.changes)return {autoUnlockedSongs:rec.autoUnlockedSongs,autoUnlockedCharts:rec.autoUnlockedCharts};
 }
 return {autoUnlockedSongs:[],autoUnlockedCharts:[]};
}
const manualKey=(id,level,server)=>id+':'+level+(server?':'+server:'');
async function saveManualScores(user,changes,env){
 const now=Date.now(),records=Object.fromEntries(Object.entries(changes).map(([key,r])=>[key,{...r||{deleted:true},updated_at:now}]));
 await (await manualScoresWrite(user,records,env)).run();
 return manualScoresFor(user,env);
}
async function manualScoresWrite(user,records,env){
 const now=Date.now(),keys=Object.keys(records);
 return env.DB.prepare(`INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at) VALUES(?,?,'manual','manual','manual',?,?,?) ON CONFLICT(user_id,provider,friend_code) DO UPDATE SET payload=json_set(sources.payload${',?,json(?)'.repeat(keys.length)}),synced_at=excluded.synced_at`)
  .bind(crypto.randomUUID(),user.id,await seal({mode:'manual'},env),JSON.stringify({records}),now,...keys.flatMap(k=>['$.records."'+k+'"',JSON.stringify(records[k])]));
}
// Scores entered through the bot are held with a source. They are the player's own: when the source goes, they join the others.
// Compared when they are written, as the website may delete or change the same score meanwhile. Those marked `bot` can still be taken back there.
async function manualScoresOfSource(user,source,env){
 const moved={},time=v=>`COALESCE(json_extract(${v}.value,'$.updated_at'),json_extract(${v}.value,'$.updatedAt'),0)`;
 for(const [chart,r] of Object.entries(sourcePreferenceData(source)._scoreOverrides||{})){
  if(!Number.isInteger(r?.score)||r.deleted)continue;
  const [id,level_index]=chart.split(':').map(Number);
  moved[manualKey(id,level_index,r.server)]={...r,id,level_index,manual:true,...source.provider==='manual'?{bot:true}:{},updated_at:r.updated_at||r.updatedAt||0};
 }
 if(!Object.keys(moved).length)return [];
 return [await manualScoresWrite(user,{},env),env.DB.prepare(`UPDATE sources SET payload=json_set(payload,'$.records',json((SELECT json_group_object(key,json(value)) FROM (
  SELECT h.key,h.value FROM json_each(sources.payload,'$.records') h WHERE NOT EXISTS(SELECT 1 FROM json_each(?1) m WHERE m.key=h.key AND ${time('m')}>${time('h')})
  UNION ALL SELECT m.key,m.value FROM json_each(?1) m WHERE NOT EXISTS(SELECT 1 FROM json_each(sources.payload,'$.records') h WHERE h.key=m.key AND ${time('h')}>=${time('m')})))))
  WHERE user_id=?2 AND provider='manual' AND friend_code='manual'`).bind(JSON.stringify(moved),user.id)];
}
async function manualScoresFor(user,env){
 if(!user)return [];
 // Read old per-source edits without mutating synced records or requiring a migration.
 const {results}=await env.DB.prepare(`SELECT provider,
  CASE WHEN provider='manual' THEN payload ELSE json_extract(preferences,'$._scoreOverrides') END edits
  FROM sources WHERE user_id=? AND (provider='manual' OR json_type(preferences,'$._scoreOverrides')='object')`).bind(user.id).all();
 const records=new Map(),removed=new Map();
 for(const row of results){
  const data=JSON.parse(row.edits||'{}');

  for(const [chart,value] of Object.entries(row.provider==='manual'?data.records||{}:data)){
   // One score for each chart and server. Those that name no server keep the key they always had.
   const [id,level_index]=chart.split(':').map(Number),key=manualKey(id,level_index,row.provider==='manual'?chart.split(':')[2]:value?.server);
   if(row.provider==='manual'&&value?.deleted)removed.set(key,value.updated_at||0);
   if(!Number.isInteger(value?.score)||value.deleted)continue;
   const record={...value,id,level_index,manual:true};
   if(!records.has(key)||Number(value.updated_at||value.updatedAt||0)>Number(records.get(key).updated_at||records.get(key).updatedAt||0))records.set(key,record);
  }
 }
 return [...records].filter(([key,r])=>!removed.has(key)||(r.updated_at||r.updatedAt||0)>removed.get(key)).map(([,r])=>r);
}
const publicPreviewCache197=new Map();
async function previewPublicB50_197(request,env){
 if(env?.DB)await rateAuth(request,env,'preview197');
 const input=await body(request,2048);
 const provider=input.provider==='lxns'?'lxns':'fish';
 const rawQuery=String(input.query??input.username??input.friend??'').trim();
 if(!rawQuery||rawQuery.length>64||/[\r\n\t\0]/.test(rawQuery))throw new AppError(provider==='lxns'?'请填写 5–20 位纯数字落雪好友码':'请填写有效的水鱼用户名');
 if(provider==='lxns'&&!/^\d{5,20}$/.test(rawQuery))throw new AppError('请填写 5–20 位纯数字落雪好友码');
 const cacheKey=provider+':'+rawQuery.toLowerCase();
 const hit=publicPreviewCache197.get(cacheKey);
 if(hit&&hit.expires>Date.now())return {...hit.payload,cached:true};
 let payload;
 if(provider==='lxns'){
  if(!env.LXNS_DEVELOPER_TOKEN)throw new AppError('落雪免登录公开预览暂未开启，可改用水鱼用户名预览或一键授权登录',503,'LXNS_PREVIEW_CONFIG');
  payload=await lxns79Read({mode:'developer',token:env.LXNS_DEVELOPER_TOKEN,friend:rawQuery,lookup:'friend'},env);
  payload.meta={...(payload.meta||{}),previewOnly:true,lookupOnly:true,warnings:[...(payload.meta?.warnings||[]),'当前为免注册只读预览（仅含简化成绩，不保存到云端、不计入排行榜与站内样本）。']};
  payload.partial=true;
 }else{
  const resp=await fetch('https://www.diving-fish.com/api/chunithmprober/query/player',{
   method:'POST',
   headers:{'Content-Type':'application/json; charset=utf-8'},
   body:JSON.stringify({username:rawQuery}),
   signal:AbortSignal.timeout(15000)
  });
  let data=null;
  try{data=await resp.json();}catch{}
  if(resp.status===400||resp.status===404)throw new AppError('未找到该水鱼用户，请检查用户名拼写（区分大小写）',404,'FISH_NOT_FOUND');
  if(resp.status===403)throw new AppError('该水鱼账号已开启隐私保护，暂不支持免登录公开预览；登录后一键绑定水鱼即可查看完整成绩',403,'FISH_PRIVATE');
  if(!resp.ok||!data)throw new AppError('水鱼网站暂时查不到，请过几分钟再试',502,'FISH_UPSTREAM');
  const recObj=data.records&&typeof data.records==='object'?data.records:{};
  const merged=Array.isArray(data.records)?data.records:[
   ...(Array.isArray(recObj.best)?recObj.best:[]),
   ...(Array.isArray(recObj.b30)?recObj.b30:[]),
   ...(Array.isArray(recObj.n20)?recObj.n20:[]),
   ...(Array.isArray(recObj.r10)?recObj.r10:[])
  ];
  payload=await normalizeFishRecords({...data,username:String(data.username||rawQuery),records:{best:merged}},env);
  payload.meta={...(payload.meta||{}),provider:'水鱼免注册预览',previewOnly:true,lookupOnly:true,warnings:[...(payload.meta?.warnings||[]),'当前为水鱼公开 B50 只读预览（不保存到云端、不计入排行榜与站内样本）。']};
  payload.partial=true;
 }
 const result={...payload,key:`preview197-${provider}-${encodeURIComponent(rawQuery)}`,previewOnly:true,partial:true,time:Date.now()};
 if(publicPreviewCache197.size>=64)publicPreviewCache197.delete(publicPreviewCache197.keys().next().value);
 publicPreviewCache197.set(cacheKey,{payload:result,expires:Date.now()+60000});
 return {...result,cached:false};
}
async function syncFish(input,env){
 if(typeof input.token!=='string'||!input.token.trim()||input.token.length>8000||/[\r\n]/.test(input.token))throw new AppError('请填写水鱼个人 Import-Token');
 const response=await fetch('https://www.diving-fish.com/api/chunithmprober/player/records',{headers:{'Import-Token':input.token.trim()},signal:AbortSignal.timeout(20000)});let data;try{data=await response.json()}catch{throw new AppError('水鱼网站暂时出错，不是你的账号问题，请过几分钟再试',502,'FISH_RESPONSE')}if(!response.ok)throw new AppError(response.status===429?'水鱼现在请求太多，请等一分钟再试':response.status<500?'水鱼不认这个 Import-Token，请到水鱼重新复制一份再绑定':'水鱼网站暂时出错，不是你的账号问题，请过几分钟再试',502,'FISH_UPSTREAM');
 return normalizeFishRecords(data,env);
}
async function syncData(input,env,opts={}){if(input.mode==='fish')return syncFish(input,env);if(input.mode==='rinnet')return syncRinnet(input,env,opts);if(input.mode==='shironet')return syncShiroNet(input,env,opts);if(input.mode==='munet')return syncMuNet(input,env,opts);if(input.mode==='private_card'){const srv=String(input.privateServer||input.server||'rinnet').toLowerCase();return srv==='shironet'?syncShiroNet(input,env,opts):srv==='munet'?syncMuNet(input,env,opts):syncRinnet(input,env,opts);}return lxns79Read(input,env);}
async function saveSource(user,credentials,payload,env,ctx=null){const id=crypto.randomUUID(),now=Date.now(),rawPrivSrv=String(credentials.privateServer||credentials.server||'rinnet').toLowerCase(),normMode=credentials.mode==='private_card'?(rawPrivSrv==='shironet'?'shironet':rawPrivSrv==='munet'?'munet':'rinnet'):credentials.mode,provider=['fish','fish-oauth'].includes(normMode)?'fish':isPrivateCardProvider(normMode)?normMode:'lxns',isPrivCard=isPrivateCardProvider(provider),identity=provider==='fish'?String(payload.meta.fishUser):String(payload.player.friend_code||''),sourceTag=isPrivCard?'other':'cn_arcade';const cleanCreds=isPrivCard?{mode:provider,provider,token:String(credentials.token||'').replace(/\D+/g,'')}:credentials;const rinTrophies=isPrivCard&&Array.isArray(payload?._rinnetTrophies)?payload._rinnetTrophies:null;if(payload&&typeof payload==='object'&&Object.hasOwn(payload,'_rinnetTrophies'))delete payload._rinnetTrophies;const existingSrc=await env.DB.prepare('SELECT preferences,payload FROM sources WHERE user_id=? AND provider=? AND friend_code=?').bind(user.id,provider,identity).first();const existingPref=sourcePreferenceData(existingSrc||{});const prevPay773=(()=>{try{return JSON.parse(existingSrc?.payload||'{}')||{};}catch{return {};}})();const prevScores180=Array.isArray(prevPay773.scores)?prevPay773.scores:[];const prevRecents773=Array.isArray(prevPay773.recents)?prevPay773.recents:[];if(provider==='json'&&!Array.isArray(payload?.characters)&&existingSrc?.payload){try{const prevPay=JSON.parse(existingSrc.payload);if(Array.isArray(prevPay.characters)){payload.characters=prevPay.characters;payload.meta={...(payload.meta||{}),...(prevPay.meta?.charactersStatus?{charactersStatus:prevPay.meta.charactersStatus}:{}),...(prevPay.meta?.charactersReadAt?{charactersReadAt:prevPay.meta.charactersReadAt}:{})};}}catch{}}const preMatched=matchAvatarByCharacterId(payload);if(payload&&typeof payload==='object')payload.meta={...(payload.meta||{}),characterAvatar:{characterId:extractPlayerCharacterId(payload),matched:Boolean(preMatched),avatarId:preMatched?.id||null,avatarName:preMatched?.name||null}};if(!existingSrc)await keepServerView(user.id,env);const summaryMeta=await sourceSummaryMetaWithRating108(provider,cleanCreds.mode,identity,payload,existingPref,env),elig=sourceSampleEligible(provider,cleanCreds.mode,payload,sourceTag);await env.DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,summary_meta,source_tag,sample_eligible,synced_at,bound_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(user_id,provider,friend_code) DO UPDATE SET mode=excluded.mode,credentials=excluded.credentials,payload=excluded.payload,summary_meta=excluded.summary_meta,source_tag=excluded.source_tag,sample_eligible=excluded.sample_eligible,synced_at=excluded.synced_at,bound_at=excluded.bound_at").bind(id,user.id,provider,cleanCreds.mode,identity,await seal(cleanCreds,env),JSON.stringify(payload),summaryMeta,sourceTag,elig,now,now).run();const row=await env.DB.prepare('SELECT id,preferences FROM sources WHERE user_id=? AND provider=? AND friend_code=?').bind(user.id,provider,identity).first();if(typeof resumeKeptPlays==='function')await resumeKeptPlays(env,{userId:user.id,sourceId:id,provider,account:identity});if(typeof archiveSourcePlaylogs==='function'&&Array.isArray(payload?.recents)&&payload.recents.length){const playlogRegion=isPrivCard?'jp':(typeof playlogRegionFromSourceMeta==='function'?playlogRegionFromSourceMeta(provider,payload.jsonCatalog||payload.meta?.jsonCatalog,payload.meta?.region):'cn');await archiveSourcePlaylogs(env,{sourceId:row.id,userId:user.id,provider,region:playlogRegion,recents:payload.recents,prevRecents:prevRecents773,lastPlayDate:payload.player?.net?.lastPlay||payload.meta?.playerUploadedAt||null,syncTime:now}).catch(()=>{});}const isEdgeCtx=Boolean(ctx&&typeof ctx.waitUntil==='function'&&typeof ctx.passThroughOnException==='function');if(isPrivCard&&typeof persistRinnetExtras==='function'){const pJob=persistRinnetExtras(row.id,user,{...payload,_rinnetTrophies:rinTrophies},env).catch(()=>{});if(isEdgeCtx)ctx.waitUntil(pJob);else await pJob;}else if(typeof syncSourceToUserCollections==='function'){let smBoard=null;try{smBoard=JSON.parse(summaryMeta||'{}')?.earnedBoard||null;}catch{}const vJob=syncSourceToUserCollections(env,user.id,{provider,mode:cleanCreds.mode},payload,{trophies:rinTrophies,earnedBoard:smBoard,now}).catch(()=>{});if(isEdgeCtx)ctx.waitUntil(vJob);else await vJob;}await applySyncedAvatarPreference(row.id,user,payload,env);const unlockRes180=await applyAutoUnlockLocksAfterSync180(row.id,user,prevScores180,payload.scores,env);if(isEdgeCtx){await env.DB.prepare("INSERT INTO source_health(source_id,status,attempted_at,succeeded_at) VALUES(?,'ready',?,?) ON CONFLICT(source_id) DO UPDATE SET status='ready',attempted_at=excluded.attempted_at,succeeded_at=excluded.succeeded_at,error_code=NULL,error_message=NULL").bind(row.id,now,now).run();ctx.waitUntil(source79Snapshot(row.id,payload,env).catch(()=>{}));}else{await source79Success(row.id,payload,env);}{const lbJob=syncSourceLeaderboardCharts107(row.id,payload.scores,now,env).catch(()=>{});if(isEdgeCtx)ctx.waitUntil(lbJob);else await lbJob;}await setActiveSourceAndSyncSample(user,row.id,env).catch(()=>{});const completedTodos=await reconcileTodosAfterSync(user,payload.scores,env);const completedChallenges=typeof reconcileChallengesAfterSync==='function'?await reconcileChallengesAfterSync(user,payload.recents,row.id,env,{source:{provider,mode:cleanCreds.mode},payload}):[];const freshPrefRow=await env.DB.prepare('SELECT preferences FROM sources WHERE id=? AND user_id=?').bind(row.id,user.id).first();return {...payload,provider,mode:cleanCreds.mode,sourceId:row.id,completedTodos,completedChallenges,autoUnlockedSongs:unlockRes180.autoUnlockedSongs,autoUnlockedCharts:unlockRes180.autoUnlockedCharts,...sourceScoreView(freshPrefRow||row,payload.scores)};}
async function ownedSource(id,user,env){const row=await env.DB.prepare('SELECT * FROM sources WHERE id=? AND user_id=?').bind(id,user.id).first();if(!row)throw new AppError('找不到该账号的数据源',404,'NOT_FOUND');return row;}
function compactStoredCharacters137(entries,player){
 return normalizeOwnedCharacters137(entries,player).map(({equipped,...c})=>{
  const cat=avatarByGameId.get(c.id);
  if(cat&&c.name===cat.name)delete c.name;
  return c;
 });
}
function enrichOwnedCharacters137(entries,player){
 return normalizeOwnedCharacters137(entries,player).map(item=>{
  const cat=avatarByGameId.get(item.id)||(typeof matchAvatarByCharacterName==='function'?matchAvatarByCharacterName(item.name):null);
  let fullCat=cat;
  if(cat&&cat.kind!=='sega'&&Number.isInteger(item.id)){
   const baseCand=avatarByGameId.get(Math.floor(item.id/10)*10);
   const p1=String(cat.name||'').split(/[／/【]/)[0].replace(/\s+/g,'');
   const p2=String(baseCand?.name||'').split(/[／/【]/)[0].replace(/\s+/g,'');
   if(baseCand?.kind==='sega'&&p1&&p2&&(p1.includes(p2)||p2.includes(p1)))fullCat=baseCand;
  }
  const tierMeta=characterRankTierMeta137(item.level);
  return {
   id:item.id,
   name:cat?.name||item.name||('角色 #'+item.id),
   level:item.level,
   tier:tierMeta.id,
   tierLabel:tierMeta.label,
   frame:'/theme/'+tierMeta.frame,
   avatar:fullCat?('/theme/'+encodeURIComponent(fullCat.id)):('/game-art/character/'+item.id),
   fallbackAvatar:cat&&fullCat!==cat?('/theme/'+encodeURIComponent(cat.id)):('/game-art/character/'+item.id),
   seriesName:fullCat?.seriesName||cat?.seriesName||'',
   label:fullCat?.label||cat?.label||'',
   artist:fullCat?.artist||cat?.artist||'',
   equipped:Boolean(item.equipped),
   fav:Boolean(item.fav)
  };
 });
}
async function handleSourceCharacters137(request,source,user,env){
 const method=request.method;
 const isLxns=source.provider==='lxns';
 const syncable=isLxns&&source.mode!=='developer';
 let payload=JSON.parse(source.payload||'{}');
 // Native JSON, DeepChuni Direct Sync & Private Card (RinNET / ShiroNet) imports carry per-character real levels; merge with account-wide character vault!
 if(source.mode==='prod-snapshot'||source.provider==='json'||source.provider==='direct'||isPrivateCardProvider(source.provider)){
  if(method==='POST')throw new AppError(source.provider==='direct'?'DeepChuni 直连角色等级由本机同步器或书签脚本直接推送，重新运行一次直连同步即可刷新全角色真实等级。':isPrivateCardProvider(source.provider)?'私服卡号角色等级随卡号同步一并读取，点击档案「同步」即可刷新全部角色真实等级。':'JSON 档案角色由导入文件直接提供，重新导入含 userCharacterList 的导出即可更新。',400,'UNSUPPORTED_PROVIDER');
  const loaded=typeof loadUserOwnedCharacters==='function'
   ?await loadUserOwnedCharacters(env,user.id,{activePlayer:payload.player,extraEntries:payload.characters||[]})
   :{entries:payload.characters||[],vaultCount:0};
  const list=enrichOwnedCharacters137(loaded.entries,payload.player);
  const status=list.length>1?'ready':(list.length===1?'equipped_only':'empty');
  return json({characters:list,status,readAt:payload.meta?.charactersReadAt||payload.meta?.readAt||null,provider:source.provider,syncable:false,crawlHint:false,lxnsEquippedOnly:false});
 }
 // Verified empirically: LXNS /user/chunithm/player/characters returns owned character IDs WITHOUT per-character levels;
 // only player.character carries a genuine rank/level. Therefore for LXNS (and Fish), retain ONLY the currently equipped character.
 let refreshedPlayer=false;
 if(method==='POST'&&syncable){
  await rateAuth(request,env,'source79-sync');
  const result=await lxns79Authorized(source,user,env,async(credentials,latest)=>{
   const headers=credentials.mode==='personal'?{'X-User-Token':credentials.token}:{Authorization:'Bearer '+credentials.token};
   const freshPlayer=await lxns79API('user/chunithm/player',headers,env,'读取当前装备角色',{attempts:1,totalMs:5000,timeoutMs:4000,queueMs:1500});
   return {freshPlayer,latest};
  });
  payload=JSON.parse(result.latest.payload||'{}');
  if(result.freshPlayer?.character&&typeof result.freshPlayer.character==='object'){
   payload.player={...(payload.player||{}),character:result.freshPlayer.character};
   refreshedPlayer=true;
  }
 }
 const equippedOnly=compactStoredCharacters137([],payload.player);
 const hadStaleList=Array.isArray(payload.characters)&&payload.characters.length>equippedOnly.length;
 if(refreshedPlayer||hadStaleList){
  payload.characters=equippedOnly;
  payload.meta={...(payload.meta||{}),charactersStatus:equippedOnly.length?'equipped_only':'empty',charactersReadAt:new Date().toISOString()};
  try{
   const nextText=JSON.stringify(payload);
   assertFileImportRowBudget(nextText,source.credentials,source.preferences||'{}');
   const pref=sourcePreferenceData(source);
   const summaryMeta=await sourceSummaryMetaWithRating108(source.provider,source.mode,source.friend_code,payload,pref,env);
   await env.DB.prepare('UPDATE sources SET payload=?,summary_meta=? WHERE id=? AND user_id=?').bind(nextText,summaryMeta,source.id,user.id).run();
  }catch{}
 }
 const loadedVault=typeof loadUserOwnedCharacters==='function'
  ?await loadUserOwnedCharacters(env,user.id,{activePlayer:payload.player})
  :{entries:[],vaultCount:0};
 if(loadedVault.vaultCount>0){
  const mergedList=enrichOwnedCharacters137(loadedVault.entries,payload.player);
  return json({
   characters:mergedList,
   status:mergedList.length>1?'ready':(mergedList.length===1?'equipped_only':'empty'),
   readAt:payload.meta?.charactersReadAt||payload.meta?.readAt||null,
   provider:source.provider,
   syncable,
   crawlHint:false,
   lxnsEquippedOnly:false
  });
 }
 const list=enrichOwnedCharacters137([],payload.player);
 return json({
  characters:list,
  status:list.length?'equipped_only':'empty',
  readAt:payload.meta?.charactersReadAt||payload.meta?.readAt||null,
  provider:source.provider,
  syncable,
  crawlHint:false,
  lxnsEquippedOnly:isLxns
 });
}
let opValidationIndex105=null,opValidationEpoch105='';
// Account-level board verification: union every linked source so an incomplete scrape
// cannot revoke a board that another complete source proves. Shared by verify-board and
// the preferences save so the editor can never offer a board the save would clamp away.
async function computeUserEarnedBoard259(env,user,source,payload){
 try{
  const overseas=source.provider==='csv'?null:sourceOverseasRegion(source.provider,payload);
  if(overseas){
   if(payload?.partial)return {earned:null,cnOpPct:null,cnRating:null};
   const ownScores=applyScoreOverrides(Array.isArray(payload?.scores)?payload.scores:[],sourcePreferenceData(source)?._scoreOverrides||{});
   const own=await computeOverseasMetrics(ownScores,overseas,env);
   return {earned:own.earnedBoard?normalizePossessionBoard108(own.earnedBoard):null,cnOpPct:own.opPct??null,cnRating:own.rating??null};
  }
  const merged=new Map();
  const put=(arr,pref)=>{
   for(const r of applyScoreOverrides(Array.isArray(arr)?arr:[],pref?._scoreOverrides||{})){
    if(!r||!Number.isInteger(r.id)||!Number.isInteger(r.level_index))continue;
    const k=r.id+':'+r.level_index,prev=merged.get(k);
    if(!prev||(Number(r.score)||0)>(Number(prev.score)||0))merged.set(k,r);
   }
  };
  put(payload?.scores,sourcePreferenceData(source));
  let complete=!payload?.partial;
  const others=(await env.DB.prepare("SELECT provider,payload,preferences FROM sources WHERE user_id=? AND id!=? AND provider NOT IN ('manual','rinnet','shironet','munet','csv')").bind(user.id,source.id).all().catch(()=>({results:[]}))).results||[];
  for(const o of others){try{const p=JSON.parse(o.payload||'{}');if(sourceOverseasRegion(o.provider,p)||p.partial)continue;complete=true;put(p.scores,JSON.parse(o.preferences||'{}'));}catch{}}
  // Incomplete data (partial scrape / CSV / developer token) can neither prove nor revoke a board.
  if(!complete)return {earned:null,cnOpPct:null,cnRating:null};
  const cm=await computeCnStandardMetrics107([...merged.values()],sourcePreferenceData(source),env);
  return {earned:normalizePossessionBoard108(cm?.earnedBoard||'none'),cnOpPct:cm?.cnOpPct,cnRating:cm?.cnRating};
 }catch{
  return {earned:null};
 }
}
async function getOPValidationIndex105(env){
 const epoch=releaseEpoch('cn');
 if(opValidationIndex105&&opValidationEpoch105===epoch)return opValidationIndex105;
 const knownSongs=new Set(),knownCharts=new Set();
 const add=cat=>{for(const s of cat?.songs||[]){knownSongs.add(s.id);for(const d of s.difficulties||[])if(d.difficulty>=0&&d.difficulty<5)knownCharts.add(s.id+':'+d.difficulty);}};
 add(CATALOG);
 // Include the runtime national catalog (scheduled releases such as Ver.CN1.40 and their
 // new ULTIMA charts) so manual unlock lists never fail the "not in catalog" check.
 try{if(env&&typeof queryCatalogFor==='function')add(await queryCatalogFor('cn',versionOf(env),env));}catch{}
 for(const version of Object.keys(HISTORY_SNAPSHOTS).map(Number).sort((a,b)=>b-a)){const snap=await archivedCatalog(version);if(snap)add(snap);}
 opValidationIndex105={knownSongs,knownCharts};
 opValidationEpoch105=epoch;
 return opValidationIndex105;
}
async function validateOPExclusions(preferences,previous,env){
 const charts=Object.hasOwn(preferences,'opExcludedCharts')?preferences.opExcludedCharts:previous.opExcludedCharts||[];
 const songs=Object.hasOwn(preferences,'opExcludedSongs')?preferences.opExcludedSongs:previous.opExcludedSongs||[];
 const unlockedCharts=Object.hasOwn(preferences,'opUnlockedCharts')?preferences.opUnlockedCharts:previous.opUnlockedCharts||[];
 const unlockedSongs=Object.hasOwn(preferences,'opUnlockedSongs')?preferences.opUnlockedSongs:previous.opUnlockedSongs||[];
 const validChart=k=>typeof k==='string'&&/^\d{1,8}:[0-4]$/.test(k);
 const validSong=id=>Number.isSafeInteger(id)&&id>=0&&id<=99999999;
 if(!Array.isArray(charts)||charts.length>5000||charts.some(k=>!validChart(k))||
    !Array.isArray(songs)||songs.length>2000||songs.some(id=>!validSong(id))||
    !Array.isArray(unlockedCharts)||unlockedCharts.length>5000||unlockedCharts.some(k=>!validChart(k))||
    !Array.isArray(unlockedSongs)||unlockedSongs.length>2000||unlockedSongs.some(id=>!validSong(id)))throw new AppError('未解禁曲目或谱面列表无效');
 if(charts.length||songs.length||unlockedCharts.length||unlockedSongs.length){
  const {knownSongs,knownCharts}=await getOPValidationIndex105(env);
  if(songs.some(id=>!knownSongs.has(id))||charts.some(k=>!knownCharts.has(k))||
     unlockedSongs.some(id=>!knownSongs.has(id))||unlockedCharts.some(k=>!knownCharts.has(k)))throw new AppError('未解禁曲目或谱面不在已收录曲库');
 }
 const cleanUnSongs=[...new Set(unlockedSongs)],cleanUnCharts=[...new Set(unlockedCharts)];
 return {
  opExcludedSongs:[...new Set(songs)],
  opExcludedCharts:[...new Set(charts)],
  ...(cleanUnSongs.length?{opUnlockedSongs:cleanUnSongs}:{}),
  ...(cleanUnCharts.length?{opUnlockedCharts:cleanUnCharts}:{})
 };
}
// File imports store compact normalized data; raw exports never leave the device.
const FILE_IMPORT_PROVIDERS=['csv','json'];
function isFileImportProvider(p){return FILE_IMPORT_PROVIDERS.includes(String(p||'').toLowerCase());}
// D1 permits at most 2,000,000 bytes per string/BLOB/table row. Reserve headroom.
const FILE_IMPORT_ROW_BUDGET=1900000;
const FILE_IMPORT_SNAPSHOT_LIMIT=2200000;
function assertFileImportRowBudget(payload,credentials,preferences='{}'){
 const size=encoder.encode(payload).byteLength+encoder.encode(credentials).byteLength+encoder.encode(preferences).byteLength+2048;
 if(size>FILE_IMPORT_ROW_BUDGET)throw new AppError('成绩与撤销记录超过云端档案容量，请拆分文件或新建档案保存',413,'IMPORT_CAPACITY');
}
async function compressFileImportUndo(payload){
 if(encoder.encode(payload).byteLength>FILE_IMPORT_SNAPSHOT_LIMIT)throw new AppError('原档案过大，无法安全保存撤销记录，请新建文件档案',413,'IMPORT_CAPACITY');
 const stream=new Blob([payload]).stream().pipeThrough(new CompressionStream('gzip'));
 const compressed=new Uint8Array(await new Response(stream).arrayBuffer());
 let binary='';for(let i=0;i<compressed.length;i+=32768)binary+=String.fromCharCode(...compressed.subarray(i,i+32768));
 return btoa(binary);
}
async function readFileImportUndo(undo){
 if(typeof undo.previousPayloadGzip==='string'){
  if(undo.previousPayloadGzip.length>FILE_IMPORT_SNAPSHOT_LIMIT)throw new AppError('撤销记录过大，请重新导入原成绩文件',413,'IMPORT_CAPACITY');
  let data;try{data=Uint8Array.from(atob(undo.previousPayloadGzip),c=>c.charCodeAt(0));}catch{throw new AppError('撤销记录损坏，请重新导入原成绩文件',409,'IMPORT_UNDO');}
  const reader=new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
  const parts=[];let total=0;
  try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>FILE_IMPORT_SNAPSHOT_LIMIT){await reader.cancel();throw new AppError('撤销记录过大，请重新导入原成绩文件',413,'IMPORT_CAPACITY');}parts.push(value);}}
  catch(error){if(error instanceof AppError)throw error;throw new AppError('撤销记录损坏，请重新导入原成绩文件',409,'IMPORT_UNDO');}
  return new Response(new Blob(parts)).text();
 }
 // Compatibility for imports created before compressed undo snapshots were introduced.
 if(typeof undo.previousPayload==='string'&&encoder.encode(undo.previousPayload).byteLength<=FILE_IMPORT_SNAPSHOT_LIMIT)return undo.previousPayload;
 throw new AppError('没有可用的撤销记录，请重新导入原成绩文件',409,'IMPORT_UNDO');
}

function fileImportLockFields(r){if(r.is_locked===true||r.unlocked===false)return {is_locked:true,unlocked:false};if(r.is_locked===false||r.unlocked===true)return {is_locked:false,unlocked:true};return {};}
function cleanImportScores(input){
 if(!Array.isArray(input)||!input.length||input.length>20000)throw new AppError('请提供 1–20000 条成绩');
 const seen=new Set();return input.map(r=>{
  const k=r?.id+':'+r?.level_index;
  if(!r||!Number.isSafeInteger(r.id)||r.id<0||!Number.isInteger(r.level_index)||r.level_index<0||r.level_index>5||!Number.isInteger(r.score)||r.score<0||r.score>1010000||seen.has(k)||![null,undefined,'fullcombo','alljustice','alljusticecritical'].includes(r.full_combo)||!(r.full_chain==null||isFullChain(r.full_chain)))throw new AppError('成绩数据无效或存在重复谱面');
  const clean=typeof sanitizeScoreRecord127==='function'?sanitizeScoreRecord127(r):r;
  if(!clean)throw new AppError('存在超出谱面物量计分边界的异常分数，请检查导入文件');
  seen.add(k);return {id:r.id,level_index:r.level_index,score:r.score,full_combo:clean.full_combo,full_chain:clean.full_chain,...(r.entered===true?{entered:true}:{}),...typeof r.song_name==='string'&&r.song_name.trim()?{song_name:r.song_name.trim().slice(0,160)}:{},...(r.level_index===5&&typeof r.level==='string'&&r.level.trim()?{level:r.level.trim().slice(0,24)}:{}),...(r.level_index===5&&typeof r.kanji==='string'&&r.kanji.trim()?{kanji:r.kanji.trim().slice(0,8)}:{}),...(r.level_index===5&&Number.isInteger(Number(r.star))&&Number(r.star)>=1&&Number(r.star)<=5?{star:Number(r.star)}:{}),...fileImportLockFields(r),...typeof r.isLock==='boolean'?{isLock:r.isLock}:{},...Number.isInteger(r.native_full_chain)?{native_full_chain:r.native_full_chain}:{}};
 });
}
function mergeFileScores(before,after){
 const rows=new Map(before.map(r=>[r.id+':'+r.level_index,r]));
 const lamps=['fullcombo','alljustice','alljusticecritical'],chains=Object.fromEntries(FULL_CHAIN_ORDER.map(v=>[v,chainRank(v)]));
 for(const r of after){const k=r.id+':'+r.level_index,p=rows.get(k);if(!p){rows.set(k,r);continue;}const best=r.score>p.score?r:p,full_combo=lamps[Math.max(lamps.indexOf(p.full_combo),lamps.indexOf(r.full_combo))]||null,full_chain=(chains[r.full_chain]||0)>(chains[p.full_chain]||0)?r.full_chain:p.full_chain;
  const {entered:_,...row}={...p,...r,...best};
  rows.set(k,{...row,...(best.entered?{entered:true}:{}),full_combo,full_chain:full_chain||null,...fileImportLockFields(r)});
 }
 return [...rows.values()];
}
function resolveImportedTrophy305(rawObj,rawId,trophyById){
 if(rawObj&&typeof rawObj==='object'&&typeof rawObj.name==='string'&&rawObj.name.trim()){
  const tid=Number(rawObj.id);
  const meta=Number.isInteger(tid)&&tid>0?trophyById.get(tid):null;
  return {
   ...(Number.isInteger(tid)&&tid>0?{id:tid}:{}),
   name:rawObj.name.replace(/[\p{Cc}]/gu,'').trim().slice(0,120),
   color:String(rawObj.color||meta?.color||'normal').slice(0,24),
   ...((rawObj.group||meta?.group)?{group:String(rawObj.group||meta.group).slice(0,32)}:{}),
   ...((rawObj.art||meta?.art)?{art:String(rawObj.art||meta.art).slice(0,64)}:{})
  };
 }
 const tid=Number(rawId);
 if(!Number.isInteger(tid)||tid<=0)return null;
 const meta=trophyById.get(tid);
 if(!meta)return {id:tid,name:'称号 #'+tid,color:'normal'};
 return {id:meta.id,name:meta.name,color:meta.color||'normal',...(meta.group?{group:meta.group}:{}),...(meta.art?{art:meta.art}:{})};
}

function cleanImportRecents305(input,songById,validKeys,region='cn'){
 if(!Array.isArray(input)||!input.length)return [];
 const out=[];
 const validClears=['failed','clear','hard','brave','absolute','catastrophy'];
 for(const r of input.slice(0,5000)){
  if(!r||!Number.isSafeInteger(r.id)||r.id<0||!Number.isInteger(r.level_index)||r.level_index<0||r.level_index>5||!Number.isInteger(r.score)||r.score<0||r.score>1010000)continue;
  if(validKeys){
   const isWE=r.level_index===5&&(validKeys.has(r.id+':5')||(r.id>=8000&&r.id<99999));
   if(!validKeys.has(r.id+':'+r.level_index)&&!isWE)continue;
  }
  const song=songById?.get(r.id)||null;
  const diffMeta=(song?.difficulties||[]).find(d=>Number(d.difficulty)===r.level_index)||null;
  const fc=r.score===1010000?'alljusticecritical':(['fullcombo','alljustice','alljusticecritical'].includes(r.full_combo)&&(r.full_combo!=='alljustice'||r.score>=1000000)?r.full_combo:null);
  const fch=isFullChain(r.full_chain)?r.full_chain:null;
  const clr=validClears.includes(r.clear)?r.clear:(r.score>=800000?'clear':'failed');
  const rawTime=r.play_time??r.playTime??r.user_play_date??r.userPlayDate??null;
  const rawStr=typeof rawTime==='string'&&rawTime.trim()&&!/[\p{Cc}]/u.test(rawTime)?rawTime.trim().slice(0,40):null;
  const rawUserDt=typeof r.user_play_date==='string'&&r.user_play_date.trim()&&!/[\p{Cc}]/u.test(r.user_play_date)?r.user_play_date.trim().slice(0,40):null;
  const parsedTime=(typeof parsePlaylogTimeMs==='function'&&rawTime!=null&&rawTime!=='')?parsePlaylogTimeMs(rawTime,region):{ms:0,iso:null,precision:'none'};
  const playTime=parsedTime.iso||rawStr||rawUserDt||null;
  const userPlayDate=rawUserDt||playTime||null;
  out.push({
   id:r.id,
   song_name:(typeof r.song_name==='string'&&r.song_name.trim()?r.song_name.trim().slice(0,160):null)||song?.title||('曲目 #'+r.id),
   level:diffMeta?.level||(r.level_index===5?'WE':''),
   level_index:r.level_index,
   score:r.score,
   rank:typeof rinnetRankOf==='function'?rinnetRankOf(r.score):'d',
   full_combo:fc,
   full_chain:fch,
   clear:clr,
   ...(playTime?{play_time:playTime}:{}),
   ...(userPlayDate?{user_play_date:userPlayDate}:{}),
   ...(r.is_new_record===true?{is_new_record:true}:{}),
   ...(Number.isInteger(r.track)&&r.track>=1&&r.track<=20?{track:r.track}:{})
  });
 }
 return out;
}

function importedPlayer(raw,name){
 const player={name,rating:null,rating_possession:'normal'};
 if(raw&&typeof raw==='object'){
  if(Number.isFinite(raw.rating)&&raw.rating>=0&&raw.rating<=30)player.rating=raw.rating;
  for(const k of ['level','reborn_count'])if(Number.isInteger(raw[k])&&raw[k]>=0&&raw[k]<1000000)player[k]=raw[k];
  if(Number.isInteger(raw.total_play_count)&&raw.total_play_count>0&&raw.total_play_count<10000000)player.total_play_count=raw.total_play_count;
  if(Number.isFinite(raw.over_power)&&raw.over_power>=0&&raw.over_power<=500000)player.over_power=Number(Number(raw.over_power).toFixed(2));
  if(Number.isFinite(raw.over_power_progress)&&raw.over_power_progress>=0&&raw.over_power_progress<=105)player.over_power_progress=Number(Number(raw.over_power_progress).toFixed(2));
  const lastPlay=typeof raw.last_play_date==='string'&&raw.last_play_date.trim()&&!/[\p{Cc}]/u.test(raw.last_play_date)?raw.last_play_date.trim().slice(0,40):null;
  if(player.over_power!=null||lastPlay){
   player.net={board:null,op:player.over_power??null,opPct:player.over_power_progress??null,lastPlay};
  }
  if(/^[0-9]{5,20}$/.test(String(raw.friend_code||'')))player.friend_code=String(raw.friend_code);
  const rawChara=raw.character?.id??raw.character_id??raw.chara_id??(Number.isInteger(raw.character)?raw.character:null);
  const rawCharaName=typeof raw.character?.name==='string'?raw.character.name.trim().slice(0,100):(typeof raw.characterName==='string'?raw.characterName.trim().slice(0,100):'');
  const hasValidCharaId=rawChara!==null&&rawChara!==undefined&&rawChara!==''&&Number.isInteger(Number(rawChara))&&Number(rawChara)>=0&&Number(rawChara)<10000000;
  if(hasValidCharaId||rawCharaName){
   const level=equippedCharacterLevel(raw);
   player.character={...(hasValidCharaId?{id:Number(rawChara)}:{}),...(rawCharaName&&!/[\p{Cc}]/u.test(rawCharaName)?{name:rawCharaName}:{}),...(level!==null?{level}:{})};
  }
  const rawCe=raw.class_emblem&&typeof raw.class_emblem==='object'?raw.class_emblem:{base:raw.classEmblemBase,medal:raw.classEmblemMedal};
  const ceBase=Number.isInteger(Number(rawCe?.base))&&Number(rawCe.base)>=1&&Number(rawCe.base)<=6?Number(rawCe.base):0;
  const ceMedal=Number.isInteger(Number(rawCe?.medal))&&Number(rawCe.medal)>=1&&Number(rawCe.medal)<=6?Number(rawCe.medal):0;
  if(ceBase||ceMedal)player.class_emblem={base:ceBase,medal:ceMedal};
  const trophyMap=typeof buildRinnetTrophyMap305==='function'?buildRinnetTrophyMap305():new Map();
  const t0=resolveImportedTrophy305(raw.trophy,raw.trophy_id,trophyMap);
  const t1=resolveImportedTrophy305(raw.trophySub1,raw.trophy_sub1_id,trophyMap);
  const t2=resolveImportedTrophy305(raw.trophySub2,raw.trophy_sub2_id,trophyMap);
  if(t0)player.trophy=t0;
  if(t1)player.trophySub1=t1;
  if(t2)player.trophySub2=t2;
 }
 return player;
}
async function importFileData(request,env,history=null){
 const user=history?.user||await session(request,env),b=history?.b||await body(request,2200000),format=['json','chunilib-json','fish-csv','chunilib-csv','csv'].includes(b.format)?b.format:'csv',provider=(format==='json'||format==='chunilib-json')?'json':'csv',region=b.region==='jp_all'?'jp_all':b.region==='jp'?'jp':'cn';
 let scores=cleanImportScores(b.scores),skipped=0,songById305=null,validKeys305=null;
 if(provider==='json'){
  const catalog=await queryCatalogFor(region==='cn'?'cn':'jp',region==='cn'?24500:defaultConstantVersion('jp'),env);
  const allSongs=[...catalog.songs,...(catalog.deletedSongs||[]),...(catalog.worldsEndSongs||[]),...(DELETED_SONGS_JP?.songs||[])];
  songById305=new Map();
  for(const s of allSongs)if(Number.isInteger(Number(s?.id))&&!songById305.has(Number(s.id)))songById305.set(Number(s.id),s);
  const keys=new Set(allSongs.flatMap(s=>s.difficulties.map(d=>s.id+':'+d.difficulty)));
  validKeys305=keys;
  scores=scores.filter(r=>{
   const isWE=r.level_index===5&&(keys.has(r.id+':5')||(r.id>=8000&&r.id<99999)||(typeof r.song_name==='string'&&r.song_name.trim()));
   if((keys.has(r.id+':'+r.level_index)&&r.level_index<5)||isWE){
    if(r.level_index===5&&!r.song_name&&songById305.has(r.id))r.song_name=songById305.get(r.id).title;
    return true;
   }
   skipped++;return false;
  });
  if(!scores.length)throw new AppError('没有可匹配的成绩');
 }
 const source=b.sourceId?await ownedSource(String(b.sourceId),user,env):null;
 if(source&&!FILE_IMPORT_PROVIDERS.includes(source.provider))throw new AppError('只能更新文件导入的档案');
 const previous=source?JSON.parse(source.payload):null;
 const placed=source?sourceServer({...source,jsonCatalog:previous.jsonCatalog||previous.meta?.jsonCatalog})||'':'';
 if(source&&(String(b.expectedRevision||'')!==String(previous.meta?.importRevision||source.synced_at)||history&&placed!==history.entry.placed))throw new AppError('这份档案已发生变化，请重新打开导入预览',409,'IMPORT_CONFLICT');
 let boundIds=history?.entry.sourceIds;
 if(!source){boundIds||=(await env.DB.prepare("SELECT id FROM sources WHERE user_id=? AND provider!='manual'").bind(user.id).all()).results.map(r=>r.id);if(boundIds.length>=8)throw new AppError('每个账号最多保存8个数据源，可选择更新已有文件档案');}
 const id=source?.id||crypto.randomUUID(),now=Date.now(),revision=crypto.randomUUID(),name=String(b.name||b.player?.name||'文件导入成绩').trim().slice(0,64)||'文件导入成绩';
 if(/[\p{Cc}]/u.test(name))throw new AppError('玩家名称须为单行文字');
 const merged=source?mergeFileScores(previous.scores||[],scores):scores;
 if(merged.length>20000)throw new AppError('合并后的谱面超过 20000 张');
 const nextPlayer=importedPlayer({...previous?.player,...b.player},name);
 const mergedChars=mergeOwnedCharacters137(previous?.characters,b.characters,nextPlayer).map(({equipped,...c})=>{const cat=avatarByGameId.get(c.id);if(cat&&c.name===cat.name)delete c.name;return c;});
 const incomingRecents=history?historyRecents(history.entry.doc):cleanImportRecents305(b.recents,songById305||(typeof buildRinnetSongMap==='function'?buildRinnetSongMap():null),validKeys305,region);
 const nextRecents=(history||incomingRecents.length?incomingRecents:(Array.isArray(previous?.recents)?previous.recents:[])).slice(0,50);
 const nowIso=new Date(now).toISOString();
 const fileMetaVersion=region==='cn'?versionOf(env):(typeof defaultConstantVersion==='function'?defaultConstantVersion('jp'):25500);
 const payload={player:nextPlayer,scores:merged,recents:nextRecents,...(mergedChars.length?{characters:mergedChars}:{}),partial:true,jsonCatalog:region,meta:{provider:provider==='json'?'JSON 导入':'CSV 导入',fileImport:true,importFormat:format,jsonCatalog:region,version:fileMetaVersion,readAt:nowIso,...(nextPlayer.net?.lastPlay?{playerUploadedAt:nextPlayer.net.lastPlay}:{}),...(nextRecents.length?{recentsStatus:'ready',recentsReadAt:incomingRecents.length?nowIso:(previous?.meta?.recentsReadAt||nowIso)}:{}),...(mergedChars.length?{charactersStatus:'ready',charactersReadAt:nowIso}:{}),importRevision:revision,importedCount:scores.length,skipped,previousCount:previous?.scores?.length||0,warnings:[]}};
 const preMatched=matchAvatarByCharacterId(payload);
 if(preMatched)payload.meta.characterAvatar={characterId:extractPlayerCharacterId(payload),matched:true,avatarId:preMatched.id,avatarName:preMatched.name};
 let initialPreferences=source?(source.preferences||'{}'):(preMatched?JSON.stringify({avatar:preMatched.id}):'{}');
 if(history||previous?.meta?.playHistory){
  payload.meta.playHistory=true;
  payload.meta.fromImports=history&&!source||!!previous?.meta?.fromImports;
  const gameVersion=Math.max(previous?.meta?.gameVersion||0,history?.entry.doc.versions?.at(-1)[1]||0);
  if(gameVersion)payload.meta.gameVersion=gameVersion;
  if(history?.entry.server)initialPreferences=JSON.stringify({...JSON.parse(initialPreferences),_server:history.entry.server});
 }
 if(provider==='json'||region==='jp'||region==='jp_all'){
  const mateRating=await computeMateB50Rating107(merged,JSON.parse(initialPreferences||'{}'),env);
  if(Number.isFinite(mateRating)){payload.player.rating=mateRating;payload.meta.mateRating=mateRating;}
 }
 const serialized=JSON.stringify(payload);if(encoder.encode(serialized).byteLength>2200000)throw new AppError('合并后的档案超过 2.2 MB，请新建文件档案保存',413);
 // Imports with history that follow each other share the state from before the first, so that each can be taken back by itself.
 const heldUndo=history&&source?(await unseal(source.credentials,env)).undo:null;
 const priorUndo=heldUndo?.imports&&heldUndo.revision===previous?.meta?.importRevision?heldUndo:null;
 const undo=payload.meta.fromImports?undefined:{revision,created:!source,...history?{imports:[...new Set([...(priorUndo?.imports||[]),history.entry.id])]}:{},...source?{previousPayloadGzip:priorUndo?.previousPayloadGzip||await compressFileImportUndo(source.payload)}:{preferences:initialPreferences}};
 const credentials=await seal({mode:provider,undo},env);
 assertFileImportRowBudget(serialized,credentials,initialPreferences);
 const summaryMeta=sourceSummaryMetaJSON(provider,provider,id,payload);
 const defaultTag=provider==='json'?'cn_arcade':'other';
 let historyWrite=null;
 const kept=()=>({scores,player:importedPlayer(b.player,name),format,region,name,characters:mergeOwnedCharacters137([],b.characters)});
 if(history){
  const {entry}=history;
  historyWrite=await historyInsert(env,{...entry,sourceId:id,revision:payload.meta.fromImports?null:revision},{...entry.doc,archive:kept()});
  if(history.dryRun)return {skipped};
 }else if(payload.meta.fromImports){
  // Without times it is still one of the files this archive consists of, to be taken back like the others.
  const entry={userId:user.id,server:sourceServer(source)||'',kind:'file',provider:format,label:name,createdAt:now,sourceId:id,revision};
  entry.id=await hash([user.id,id,JSON.stringify(b.scores)].join('|'));
  entry.same=await env.DB.prepare('SELECT created_at FROM play_imports WHERE user_id=? AND id=?').bind(user.id,entry.id).first();
  if(entry.same)entry.createdAt=Math.max(now,entry.same.created_at+1);
  historyWrite=await historyInsert(env,entry,{format,server:entry.server,zone:'fixed',lastPlay:null,plays:historyColumns(PLAY_HISTORY_PLAY),marks:historyColumns(PLAY_HISTORY_MARK),names:{},counts:{},archive:kept()});
 }
 if(!source)await keepServerView(user.id,env);
 let write;
 if(source){
  const nextTag=source.source_tag||defaultTag,nextElig=sourceSampleEligible(provider,provider,payload,nextTag);
  write=env.DB.prepare(`UPDATE sources SET provider=?,mode=?,credentials=?,payload=?,summary_meta=?,sample_eligible=?,synced_at=?${history?',preferences=?':''}
   WHERE id=? AND user_id=? AND payload=? AND synced_at=? AND ${history?'preferences=?':"json_extract(COALESCE(preferences,'{}'),'$._server') IS ?"}`)
   .bind(provider,provider,credentials,serialized,summaryMeta,nextElig,now,...(history?[initialPreferences]:[]),id,user.id,source.payload,source.synced_at,history?source.preferences:JSON.parse(source.preferences||'{}')._server??null);
 }else{
  const defaultElig=sourceSampleEligible(provider,provider,payload,defaultTag);
  // Written only while the account has the sources this was decided with.
  write=env.DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,summary_meta,source_tag,sample_eligible,synced_at,preferences) SELECT ?,?,?,?,?,?,?,?,?,?,?,? WHERE (SELECT json_group_array(id) FROM (SELECT id FROM sources WHERE user_id=? AND provider!='manual' ORDER BY id))=?").bind(id,user.id,provider,provider,id,credentials,serialized,summaryMeta,defaultTag,defaultElig,now,initialPreferences,user.id,JSON.stringify([...boundIds].sort()));
 }
 if(historyWrite){
  await playImportBatch(env,[write,historyWrite],2);
 }else{
  const changed=await write.run();
  if(!changed.meta.changes)throw new AppError('档案已被另一操作更新，请重试',409,'IMPORT_CONFLICT');
 }
 if(source)await applySyncedAvatarPreference(id,user,payload,env);
 if(!history&&typeof archiveSourcePlaylogs==='function'&&incomingRecents.length){
  await archiveSourcePlaylogs(env,{sourceId:id,userId:user.id,provider,region,recents:incomingRecents,prevRecents:Array.isArray(previous?.recents)?previous.recents:[],lastPlayDate:nextPlayer.net?.lastPlay||null,syncTime:now}).catch(()=>{});
 }
 if(typeof persistRinnetExtras==='function'){
  const impTrophies=typeof resolveTrophyListFromIds305==='function'
   ?resolveTrophyListFromIds305(b.trophyIds,[nextPlayer.trophy,nextPlayer.trophySub1,nextPlayer.trophySub2])
   :[];
  const impOutfit={};
  if(b.penguinOutfit&&typeof b.penguinOutfit==='object'){
   for(const s of ['wear','head','face','skin','item','front','back']){
    const v=Number(b.penguinOutfit[s]);
    if(Number.isInteger(v)&&v>0&&v<99999999)impOutfit[s]=v;
   }
  }
  if(impTrophies.length||Object.keys(impOutfit).length){
   await persistRinnetExtras(id,user,{...payload,_rinnetTrophies:impTrophies,...(Object.keys(impOutfit).length?{penguin:{outfit:impOutfit,source:'json'}}:{})},env).catch(()=>{});
  }else if(typeof syncSourceToUserCollections==='function'){
   await syncSourceToUserCollections(env,user.id,{provider,mode:provider},payload,{now}).catch(()=>{});
  }
 }else if(typeof syncSourceToUserCollections==='function'){
  await syncSourceToUserCollections(env,user.id,{provider,mode:provider},payload,{now}).catch(()=>{});
 }
 await syncSourceLeaderboardCharts107(id,merged,now,env).catch(()=>{});
 // The active source decides what the overall boards and samples use: a file with history only becomes it when it is the first one.
 if(!history||await env.DB.prepare("SELECT 1 FROM sources WHERE user_id=? AND id<>? AND provider!='manual' LIMIT 1").bind(user.id,id).first()===null)await setActiveSourceAndSyncSample(user,id,env).catch(()=>{});
 const unlockRes180=await applyAutoUnlockLocksAfterSync180(id,user,previous?.scores||[],merged,env);
 const completedTodos=await reconcileTodosAfterSync(user,merged,env);
 const completedChallenges=!history&&typeof reconcileChallengesAfterSync==='function'?await reconcileChallengesAfterSync(user,nextRecents,id,env,{trustedSource:false}):[];
 const freshPrefRow=await env.DB.prepare('SELECT preferences FROM sources WHERE id=? AND user_id=?').bind(id,user.id).first();
 return {...payload,provider,mode:provider,sourceId:id,completedTodos,completedChallenges,autoUnlockedSongs:unlockRes180.autoUnlockedSongs,autoUnlockedCharts:unlockRes180.autoUnlockedCharts,...sourceScoreView(freshPrefRow||{preferences:initialPreferences},merged),undoAvailable:true};
}
async function undoFileImport(request,env,id,history=null){
 const user=history?.user||await session(request,env),source=await ownedSource(id,user,env),b=history||await body(request),payload=JSON.parse(source.payload);
 if(!FILE_IMPORT_PROVIDERS.includes(source.provider))throw new AppError('该档案不是文件导入');
 if(!history&&payload.meta?.fromImports){
  const file=await env.DB.prepare('SELECT id FROM play_imports WHERE user_id=? AND source_id=? AND revision=?').bind(user.id,id,String(b.revision||'')).first(),done=file&&await deletePlayImport(request,env,user,file.id);
  if(done)return done.source?{...done.source,undoAvailable:false}:{ok:true,deleted:true};
 }
 const credentials=await unseal(source.credentials,env),undo=credentials.undo;
 if(!undo||undo.revision!==b.revision||payload.meta?.importRevision!==b.revision)throw new AppError('档案已变化，本次导入无法撤销',409,'IMPORT_CONFLICT');
 if(undo.created){if(typeof archiveSourceSnapshots238==='function')await archiveSourceSnapshots238(user.id,id,source.provider,env);
  // Scores sent through the bot are not an edit of the archive, and stay.
  const edited=text=>{const {_scoreOverrides:held={},_scoreRevision,...rest}=JSON.parse(text||'{}');return JSON.stringify([rest,Object.entries(held).filter(([,r])=>!r?.bot)]);};
  if(edited(source.preferences)!==edited(undo.preferences))throw new AppError('档案已被编辑，不能自动撤销',409,'IMPORT_CONFLICT');
  const drop=env.DB.prepare('DELETE FROM sources WHERE id=? AND user_id=? AND payload=? AND preferences=?').bind(id,user.id,source.payload,source.preferences),kept=await manualScoresOfSource(user,source,env);
  if(kept.length){await ensurePlayHistorySchema(env);await playImportBatch(env,[drop,...kept]);}
  else if(!(await drop.run()).meta.changes)throw new AppError('档案已被编辑，不能自动撤销',409,'IMPORT_CONFLICT');
  await env.DB.prepare('DELETE FROM source_playlogs WHERE source_id=?').bind(id).run().catch(()=>{});const fallbackId=await resolveUserActiveSourceId(user.id,env);await setActiveSourceAndSyncSample(user,fallbackId,env).catch(()=>{});return {ok:true,deleted:true};}
 let restored;try{restored=JSON.parse(await readFileImportUndo(undo));}catch(error){if(error instanceof AppError)throw error;throw new AppError('撤销记录损坏，请重新导入原成绩文件',409,'IMPORT_UNDO');}restored.meta={...restored.meta,importRevision:crypto.randomUUID()};
 const provider=restored.meta?.provider==='JSON 导入'?'json':'csv';
 const restoredRegion=restored.jsonCatalog||restored.meta?.jsonCatalog||null;
 if(provider==='json'||restoredRegion==='jp'||restoredRegion==='jp_all'){
  const mateRating=await computeMateB50Rating107(restored.scores||[],JSON.parse(source.preferences||'{}'),env);
  if(Number.isFinite(mateRating)){restored.player={...(restored.player||{}),rating:mateRating};restored.meta.mateRating=mateRating;}
 }
 const restoredPayload=JSON.stringify(restored),restoredCredentials=await seal({mode:provider},env);
 assertFileImportRowBudget(restoredPayload,restoredCredentials,source.preferences||'{}');
 const nowUndo=Date.now(),summaryMeta=sourceSummaryMetaJSON(provider,provider,id,restored),elig=sourceSampleEligible(provider,provider,restored,source.source_tag||'cn_arcade'),write=env.DB.prepare('UPDATE sources SET provider=?,mode=?,payload=?,summary_meta=?,sample_eligible=?,credentials=?,synced_at=? WHERE id=? AND user_id=? AND payload=? AND synced_at=?').bind(provider,provider,restoredPayload,summaryMeta,elig,restoredCredentials,nowUndo,id,user.id,source.payload,source.synced_at);
 const result=history?(await playImportBatch(env,[write,history.remove],2))[0]:await write.run();
 if(!result.meta.changes)throw new AppError('档案已被另一操作更新，不能撤销',409,'IMPORT_CONFLICT');
 await syncSourceLeaderboardCharts107(id,restored.scores||[],nowUndo,env).catch(()=>{});
 await setActiveSourceAndSyncSample(user,id,env).catch(()=>{});
 if(history)await source79Snapshot(id,restored,env,true).catch(()=>{});
 return {...restored,sourceId:id,...sourceScoreView(source),undoAvailable:false};
}

function historySourceView(source){
 const rawPay=JSON.parse(source.payload),sv=sourceScoreView(source,rawPay?.scores);
 if(rawPay?.player&&typeof reconcileTrophyWithCatalog299==='function'){
  for(const key of ['trophy','trophySub1','trophySub2'])if(rawPay.player[key])rawPay.player[key]=reconcileTrophyWithCatalog299(rawPay.player[key],rawPay.scores);
 }
 const sourceTag=source.source_tag||'cn_arcade';
 return {...rawPay,provider:source.provider,mode:source.mode,sourceId:source.id,sourceTag,
  sampleEligible:Boolean(sourceSampleEligible(source.provider,source.mode,rawPay,sourceTag)),
  sampleOptedOut:Boolean(source.sample_opted_out),prefSig:prefSig108(source.preferences),...sv};
}

async function listSources(user,env,ctx=null){
 const result=await env.DB.prepare("SELECT s.id,s.rowid AS bound,s.provider,s.mode,s.friend_code,s.summary_meta,s.source_tag,s.sample_eligible,COALESCE(s.sample_opted_out,0) AS sample_opted_out,CASE WHEN s.summary_meta IS NULL THEN s.payload ELSE NULL END AS payload,"+GAME_VERSION_SQL+",s.preferences,s.synced_at,h.status,h.attempted_at,h.succeeded_at,h.error_code,h.error_message FROM sources s LEFT JOIN source_health h ON h.source_id=s.id WHERE s.user_id=? AND s.provider!='manual' ORDER BY s.synced_at DESC").bind(user.id).all();
 return result.results.map(r=>{
  let p=null,needsBackfill=false;
  if(r.summary_meta){try{p=JSON.parse(r.summary_meta);}catch{}}
  if(!p){p=JSON.parse(r.payload||'{}');needsBackfill=true;}
  const tag=effectiveSourceTag109(r.provider,r.source_tag),computedElig=sourceSampleEligible(r.provider,r.mode,p,tag);
  if(needsBackfill){
   const metaStr=sourceSummaryMetaJSON(r.provider,r.mode,r.friend_code,p);
   const q=env.DB.prepare('UPDATE sources SET summary_meta=?,sample_eligible=? WHERE id=? AND summary_meta IS NULL').bind(metaStr,computedElig,r.id).run().catch(()=>{});
   if(ctx?.waitUntil)ctx.waitUntil(q);
  }
  const pref=JSON.parse(r.preferences||'{}'),charaId=p.player?.characterId??extractPlayerCharacterId(p),matched=(charaId!=null&&avatarByGameId.get(Number(charaId)))||matchAvatarByCharacterId(p)||(typeof matchAvatarByCharacterName==='function'?matchAvatarByCharacterName(p.player?.characterName):null);
  if(p?.player?.trophy&&typeof reconcileTrophyWithCatalog299==='function')p.player={...p.player,trophy:reconcileTrophyWithCatalog299(p.player.trophy,p.scores)};
  const elig=Boolean(computedElig);
  const cat=String(p.jsonCatalog||p.meta?.jsonCatalog||''),gameVersion=gameVersionOfRow(r,p);
  return {id:r.id,bound:r.bound,...(cat&&(cat.endsWith('_all')||isFileImportProvider(r.provider))?{jsonCatalog:cat}:{}),...(p.fromImports?{imported:true}:{}),...(gameVersion?{gameVersion}:{}),server:sourceServer({...r,jsonCatalog:p.jsonCatalog||p.meta?.jsonCatalog}),provider:r.provider,mode:r.mode,friend_code:r.friend_code,player:p.player,scoreCount:p.scoreCount??(p.scores?.length||null),sourceTag:tag,sampleEligible:elig,sampleOptedOut:Boolean(r.sample_opted_out),syncedAt:r.synced_at,scoreRevision:Number(pref._scoreRevision||0),prefSig:prefSig108(r.preferences),trophyId:pref.trophyId??null,board:pref.board||null,libraryRegion:normalizeSavedLibraryRegion(pref.libraryRegion),constantVersion:normalizeSavedConstantVersion(pref.constantVersion),partial:!!p.partial,syncable:r.mode!=='prod-snapshot'&&!FILE_IMPORT_PROVIDERS.includes(r.provider)&&r.provider!=='direct',quickSyncPriority:Boolean(pref.quickSyncPriority),avatar:pref.avatar||DEFAULT_AVATAR_ID,displayName:pref.displayName||null,characterId:charaId,characterMatch:matched?{id:matched.id,name:matched.name,gameId:matched.gameId}:null,health:{status:r.status||'ready',lastAttempt:r.attempted_at,lastSuccess:r.succeeded_at||r.synced_at,error:r.error_message||null,code:r.error_code||null}};
 });
}

let sampleCnCatalogRef106=null,sampleCnChartsMap106=null;
async function sampleCnCharts106(env){
 const cat=await queryCatalogFor('cn',24500,env);
 if(sampleCnCatalogRef106===cat&&sampleCnChartsMap106)return sampleCnChartsMap106;
 const m=new Map();
 for(const song of cat.songs||[]){
  if(song.disabled||song.deleted)continue;
  for(const d of song.difficulties||[]){
   if(d.difficulty>=0&&d.difficulty<5&&!d.deleted)m.set(song.id+':'+d.difficulty,{id:song.id,level_index:d.difficulty,chartVersion:d.version||song.version,constant:d.level_value});
  }
 }
 sampleCnCatalogRef106=cat;sampleCnChartsMap106=m;
 return m;
}
const samplesRatingB30Ready=new WeakSet();
async function ensureSamplesRatingB30Column(db){
 if(!db||samplesRatingB30Ready.has(db))return;
 for(const [column,type] of [['rating_b30','REAL'],['best30_keys','TEXT']]){
  try{
   await db.prepare(`SELECT ${column} FROM samples LIMIT 1`).bind().first();
  }catch(error){
   if(/no such column/i.test(String(error?.message||''))){
    try{await db.prepare(`ALTER TABLE samples ADD COLUMN ${column} ${type}`).bind().run();}catch(altErr){
     if(!/duplicate column/i.test(String(altErr?.message||'')))throw altErr;
    }
   }else if(!/no such table/i.test(String(error?.message||'')))throw error;
  }
 }
 samplesRatingB30Ready.add(db);
}
// Delimit packed numeric ids so 12 cannot match 112. Only qualifying sample rows are counted.
function encodeSampleBest30(rows){
 return ','+rows.filter(r=>r.score>=950000).map(r=>r.id*8+r.level_index).join(',')+',';
}
async function computeMixedB50Sample(p,provider,env){
 const cnCharts=await sampleCnCharts106(env),dedup=new Map();
 for(const r of p?.scores||[]){
  if(!r||!Number.isInteger(r.level_index)||r.level_index<0||r.level_index>=5||!Number.isInteger(r.score)||r.score<0||r.score>1010000)continue;
  const k=r.id+':'+r.level_index,prev=dedup.get(k);
  if(!prev||r.score>prev.score||(r.score===prev.score&&lampRank108(r.full_combo)>lampRank108(prev.full_combo)))dedup.set(k,r);
 }
 const rawScores=[...dedup.values()],rawCatalog=p?.jsonCatalog||p?.meta?.jsonCatalog||null;
 const isPrivCard=isPrivateCardProvider(provider);
 const isJpDirect=provider==='direct'&&(rawCatalog==='jp'||rawCatalog==='jp_all');
 const jpCharts=(provider==='json'||isPrivCard||isJpDirect)?await sampleJpMateCharts107(env):null;
 const isJpJson=isPrivCard||isJpDirect||(provider==='json'&&(rawCatalog==='jp'||rawCatalog==='jp_all'||(rawCatalog!=='cn'&&rawScores.some(r=>{const k=r.id+':'+r.level_index;return !cnCharts.has(k)&&jpCharts?.has(k);}))));
 const chartMap=isJpJson?jpCharts:cnCharts;
 const ratedRows=[];
 for(const r of rawScores){
  const chart=chartMap.get(r.id+':'+r.level_index);
  if(!chart||!Number.isFinite(chart.constant))continue;
  const sr=rating(chart.constant,r.score);
  if(Number.isFinite(sr))ratedRows.push({...chart,score:r.score,played:true,rating:sr,units:ratingUnits(sr)});
 }
 // Unified All-Song Mixed B50 (no B30/N20 split): CN uses XVX 24500, JP JSON & Private Card (RinNET/ShiroNet) use MATE 25000.
 // Kept untouched on samples.rating for daily fitted-constants (FITTED_DAILY_SQL221) and Plan-A external ChuniSupport alignment.
 ratedRows.sort((a,b)=>b.units-a.units||b.rating-a.rating||b.score-a.score||a.id-b.id||a.level_index-b.level_index);
 const picked=ratedRows.slice(0,50);
 let fittedRating=null;
 if(picked.length>0){
  const totalUnits=picked.reduce((sum,r)=>sum+r.units,0);
  // Sample banding averages the filled slots (site metric, not the in-game rating): a sparse
  // export is banded by skill rather than by how many charts it happens to contain.
  fittedRating=ratingFloor(totalUnits/(picked.length*100));
 }else if(Number.isFinite(p?.player?.rating)){
  fittedRating=ratingFloor(Number(p.player.rating));
 }
 // Fair cross-region Mixed B30: ALWAYS evaluated on CN XVX (24500) catalog & CN constants for EVERY player
 // (CN/JP/RinNET/ShiroNet/JSON), used exclusively for site stats, same-tier comparison, and QQ same-tier rates.
 let cnRatedRows=ratedRows;
 if(isJpJson){
  cnRatedRows=[];
  for(const r of rawScores){
   const chart=cnCharts.get(r.id+':'+r.level_index);
   if(!chart||!Number.isFinite(chart.constant))continue;
   const sr=rating(chart.constant,r.score);
   if(Number.isFinite(sr))cnRatedRows.push({...chart,score:r.score,played:true,rating:sr,units:ratingUnits(sr)});
  }
  cnRatedRows.sort((a,b)=>b.units-a.units||b.rating-a.rating||b.score-a.score||a.id-b.id||a.level_index-b.level_index);
 }
 const pickedB30=cnRatedRows.slice(0,30);
 let fittedRatingB30=null;
 if(pickedB30.length>0){
  const totalB30Units=pickedB30.reduce((sum,r)=>sum+r.units,0);
  fittedRatingB30=ratingFloor(totalB30Units/(pickedB30.length*100));
 }else if(rawScores.length===0&&Number.isFinite(p?.player?.rating)){
  fittedRatingB30=ratingFloor(Number(p.player.rating));
 }
 // A chart can be in the CN top 30 without being in a JP player's top 50.
 const best30Keys=encodeSampleBest30(pickedB30);
 const bestKeys=new Set(picked.map(r=>r.id+':'+r.level_index));
 const ranks=[['sssp',1009000],['sss',1007500],['ssp',1005000],['ss',1000000],['sp',990000],['s',975000],['aaa',950000]];
 let delChartKeys=null;
 if(provider==='json'||isPrivCard||isJpDirect){
  delChartKeys=new Set();
  for(const ds of DELETED_SONGS_JP?.songs||[]){
   for(const d of ds?.difficulties||[])if(d.difficulty>=0&&d.difficulty<5)delChartKeys.add(ds.id+':'+d.difficulty);
  }
  const cnDelIds=new Set((typeof REGION_AVAILABILITY164==='object'&&Array.isArray(REGION_AVAILABILITY164?.cnDeletedIds)?REGION_AVAILABILITY164.cnDeletedIds:[]).map(Number));
  if(cnDelIds.size){
   for(const s of CATALOG?.songs||[])if(cnDelIds.has(Number(s.id)))for(const d of s.difficulties||[])if(d.difficulty>=0&&d.difficulty<5)delChartKeys.add(s.id+':'+d.difficulty);
  }
 }
 const normalized=[];
 for(const r of rawScores){
  if(r.score<950000||r.score>1010000)continue;
  const k=r.id+':'+r.level_index;
  if((provider==='json'||isPrivCard||isJpDirect)&&!chartMap.has(k)&&!delChartKeys?.has(k))continue;
  normalized.push({id:r.id,d:r.level_index,s:r.score,r:ranks.find(x=>r.score>=x[1])[0],l:r.full_combo||'',b:bestKeys.has(k)?1:0});
 }
 return {fittedRating,fittedRatingB30,best30Keys,ratingBand:fittedRating===null?null:Math.floor(fittedRating*2)/2,filledSlots:picked.length,filledB30Slots:pickedB30.length,normalized};
}
async function sampleKeyForSource(source,p,env){
 const identity=leaderboardPlayerIdentity153(source.provider,source.friend_code);
 if(source.provider==='fish'&&identity)return hash(env.DATA_KEY+':player:'+identity);
 if(source.provider==='lxns'&&identity)return hash(env.DATA_KEY+':player:'+identity.slice(5));
 if(isPrivateCardProvider(source.provider))return hash(env.DATA_KEY+':'+source.provider+':'+String(source.friend_code||source.id));
 if(source.provider!=='json')return hash(env.DATA_KEY+':player:'+source.friend_code);
 const fc=String(p?.player?.friend_code||'');
 return hash(env.DATA_KEY+(/^\d{5,20}$/.test(fc)?':player:'+fc:':json-src:'+source.id));
}
async function resolveUserActiveSourceId(userId,env){
 const u=await env.DB.prepare('SELECT active_source_id FROM users WHERE id=?').bind(userId).first();
 if(u?.active_source_id){
  const hit=await env.DB.prepare("SELECT id FROM sources WHERE id=? AND user_id=? AND provider!='manual'").bind(u.active_source_id,userId).first();
  if(hit)return hit.id;
 }
 const pick=await env.DB.prepare("SELECT id FROM sources WHERE user_id=? AND provider!='manual' ORDER BY COALESCE(json_extract(preferences,'$.quickSyncPriority'),0) DESC, synced_at DESC LIMIT 1").bind(userId).first();
 const nextId=pick?.id||null;
 await env.DB.prepare('UPDATE users SET active_source_id=? WHERE id=?').bind(nextId,userId).run().catch(()=>{});
 return nextId;
}
export async function updateSample(source,user,env,options={}){
 const explicit=options.explicit!==false,makeActive=Boolean(options.makeActive);
 const p=JSON.parse(source.payload||'{}');
 const tag=source.source_tag||'cn_arcade',elig=sourceSampleEligible(source.provider,source.mode,p,tag);
 if(!elig){
  if(explicit)throw new AppError('仅除手动传分与 CSV 以外的数据源可纳入本站样本；手动传分与 CSV 不纳入统计');
  await env.DB.prepare('DELETE FROM samples WHERE source_id=? AND user_id=?').bind(source.id,user.id).run();
  return {ok:false,skipped:'ineligible'};
 }
 if(Number(source.sample_opted_out)===1&&!explicit){
  await env.DB.prepare('DELETE FROM samples WHERE source_id=? AND user_id=?').bind(source.id,user.id).run();
  return {ok:false,skipped:'opted_out'};
 }
 await ensureSamplesRatingB30Column(env.DB);
 const identity=leaderboardPlayerIdentity153(source.provider,source.friend_code);
 const key=await sampleKeyForSource(source,p,env);
 const candidates=(await env.DB.prepare(`SELECT s.*,src.provider,src.mode,src.synced_at,src.friend_code
  FROM samples s JOIN sources src ON src.id=s.source_id
  WHERE s.sample_key=? OR (? IS NOT NULL AND src.provider=? AND LOWER(TRIM(src.friend_code))=?)
    OR s.sample_key IN (SELECT value FROM json_each(?))`)
  .bind(key,identity,source.provider,identity?identity.slice(identity.indexOf(':')+1):'',JSON.stringify(options.legacyKeys||[])).all()).results||[];
 const exists=candidates.find(sample=>sample.sample_key===key);
 const staleSiblings=candidates.filter(sample=>sample.sample_key!==key&&leaderboardPlayerIdentity153(sample.provider,sample.friend_code)===identity);
 const competing=exists?[exists,...staleSiblings]:staleSiblings;
 const verified=Boolean(identity),sourceSyncedAt=Number(source.synced_at||0);
 for(const previous of competing){
  if(previous.source_id===source.id)continue;
  const previousVerified=Boolean(leaderboardPlayerIdentity153(previous.provider,previous.friend_code));
  const newer=compareSyncedSource153(sourceSyncedAt,user.id,source.id,previous.synced_at,previous.user_id,previous.source_id)>0;
  if((previousVerified&&!verified)||(previousVerified===verified&&!newer)){
   if(explicit)throw new AppError('该玩家已有一份更新的样本，群体样本仅保留最近一次同步的数据源',409);
   return {ok:false,skipped:'duplicate_player'};
  }
 }
 const computed=await computeMixedB50Sample(p,source.provider,env);
 if(computed.fittedRating===null){
  if(explicit)throw new AppError('当前档案缺少可匹配定数的有效成绩，暂时无法拟合分段');
  return {ok:false,skipped:'no_rating'};
 }
 // Incremental diff on sample_charts to avoid thousands of unnecessary D1 row writes & trigger firings.
 const prevChartsRes=await env.DB.prepare('SELECT song_id,difficulty,score,rank,lamp,in_best FROM sample_charts WHERE sample_key=?').bind(key).all().catch(()=>({results:[]}));
 const prevCharts=new Map();
 for(const pr of prevChartsRes.results||[])prevCharts.set(pr.song_id+':'+pr.difficulty,{id:pr.song_id,d:pr.difficulty,s:Number(pr.score),r:String(pr.rank||''),l:String(pr.lamp||''),b:Number(pr.in_best||0)});
 const nextKeys=new Set(),toUpsert=[],toDelete=[];
 for(const item of computed.normalized){
  const ck=item.id+':'+item.d;nextKeys.add(ck);
  const old=prevCharts.get(ck);
  if(!old||old.s!==item.s||old.r!==String(item.r||'')||old.l!==String(item.l||'')||old.b!==Number(item.b||0))toUpsert.push(item);
 }
 for(const [ck,old] of prevCharts){if(!nextKeys.has(ck))toDelete.push(old);}
 const isIndependentSample=isPrivateCardProvider(source.provider)||source.provider==='json';
 if(isIndependentSample&&computed.normalized.length===0){
  if(explicit)throw new AppError('当前档案没有 ≥ 950,000 分的有效成绩，暂时无法纳入站内统计');
  return {ok:false,skipped:'no_scores'};
 }
 const targetVersion=isIndependentSample?versionOf(env):(p.meta?.version||versionOf(env));
 const otherSample=isIndependentSample
  ?null
  :await env.DB.prepare("SELECT 1 FROM samples WHERE user_id=? AND sample_key!=? AND source_id NOT IN (SELECT id FROM sources WHERE user_id=? AND provider IN ('rinnet','shironet','munet','json')) LIMIT 1").bind(user.id,key,user.id).first().catch(()=>null);
 const sameB30=(exists?.rating_b30==null&&computed.fittedRatingB30==null)
  ||(exists?.rating_b30!=null&&computed.fittedRatingB30!=null&&Math.abs(Number(exists.rating_b30)-Number(computed.fittedRatingB30))<1e-9);
 const sampleUnchanged=Boolean(
  exists&&!otherSample&&staleSiblings.length===0&&toUpsert.length===0&&toDelete.length===0
  &&String(exists.source_id)===String(source.id)
  &&Number(exists.version)===Number(targetVersion)
  &&Number(exists.rating_band)===Number(computed.ratingBand)
  &&exists.rating!==null&&Math.abs(Number(exists.rating)-Number(computed.fittedRating))<1e-9
  &&sameB30&&exists.best30_keys===computed.best30Keys
 );
 const result={ok:true,charts:computed.normalized.length,rating:computed.fittedRating,ratingB30:computed.fittedRatingB30,ratingBand:computed.ratingBand,filledSlots:computed.filledSlots,unchanged:sampleUnchanged};
 if(sampleUnchanged&&!explicit&&!makeActive)return result;
 // Claim the sample against the row read above. A slower concurrent sync cannot apply its chart diff after losing the claim.
 const submittedAt=Math.max(Date.now(),Number(exists?.submitted_at||0)+1);
 const ownsClaim='EXISTS(SELECT 1 FROM samples WHERE sample_key=? AND source_id=? AND submitted_at=?)';
 const claimArgs=[key,source.id,submittedAt];
 const batch=[env.DB.prepare(`INSERT INTO samples(sample_key,user_id,source_id,version,rating_band,rating,rating_b30,best30_keys,submitted_at)
  SELECT ?,user_id,id,?,?,?,?,?,? FROM sources WHERE id=? AND user_id=? AND synced_at=? AND (? OR COALESCE(sample_opted_out,0)=0)
   AND (SELECT submitted_at FROM samples WHERE sample_key=?) IS ?
  ON CONFLICT(sample_key) DO UPDATE SET user_id=excluded.user_id,source_id=excluded.source_id,version=excluded.version,
   rating_band=excluded.rating_band,rating=excluded.rating,rating_b30=excluded.rating_b30,best30_keys=excluded.best30_keys,submitted_at=excluded.submitted_at`)
  .bind(key,targetVersion,computed.ratingBand,computed.fittedRating,computed.fittedRatingB30,computed.best30Keys,submittedAt,source.id,user.id,sourceSyncedAt,Number(explicit),key,exists?.submitted_at??null)];
 if(explicit||makeActive)batch.push(env.DB.prepare(`UPDATE users SET active_source_id=? WHERE id=? AND ${ownsClaim}`).bind(source.id,user.id,...claimArgs));
 if(explicit)batch.push(env.DB.prepare(`UPDATE sources SET sample_opted_out=0,sample_eligible=? WHERE id=? AND user_id=? AND ${ownsClaim}`).bind(elig,source.id,user.id,...claimArgs));
 if(staleSiblings.length)batch.push(env.DB.prepare(`DELETE FROM samples WHERE sample_key IN (SELECT value FROM json_each(?)) AND ${ownsClaim}`)
  .bind(JSON.stringify(staleSiblings.map(sample=>sample.sample_key)),...claimArgs));
 if(otherSample)batch.push(env.DB.prepare(`DELETE FROM samples WHERE user_id=? AND sample_key!=? AND source_id NOT IN (SELECT id FROM sources WHERE user_id=? AND provider IN ('rinnet','shironet','munet','json')) AND ${ownsClaim}`).bind(user.id,key,user.id,...claimArgs));
 for(let i=0;i<toDelete.length;i+=40){
  const chunk=toDelete.slice(i,i+40);
  const cond=chunk.map(()=>'(song_id=? AND difficulty=?)').join(' OR ');
  batch.push(env.DB.prepare(`DELETE FROM sample_charts WHERE sample_key=? AND (${cond}) AND ${ownsClaim}`).bind(key,...chunk.flatMap(x=>[x.id,x.d]),...claimArgs));
 }
 if(toUpsert.length){
  batch.push(env.DB.prepare(`INSERT INTO sample_charts(sample_key,song_id,difficulty,score,rank,lamp,in_best)
   SELECT ?,json_extract(value,'$.id'),json_extract(value,'$.d'),json_extract(value,'$.s'),json_extract(value,'$.r'),json_extract(value,'$.l'),json_extract(value,'$.b')
   FROM json_each(?) WHERE ${ownsClaim} ON CONFLICT(sample_key,song_id,difficulty) DO UPDATE SET score=excluded.score,rank=excluded.rank,lamp=excluded.lamp,in_best=excluded.in_best`).bind(key,JSON.stringify(toUpsert),...claimArgs));
 }
 const [claimed]=await env.DB.batch(batch);
 if(claimed.meta?.changes)return result;
 if(!options.retried){
  const current=await env.DB.prepare('SELECT * FROM sources WHERE id=? AND user_id=?').bind(source.id,user.id).first();
  if(current&&current.synced_at===source.synced_at)return updateSample(current,user,env,{...options,retried:true});
 }
 if(explicit)throw new AppError('样本正在同步，请稍后重试',409);
 return {ok:false,skipped:'superseded'};
}
async function setActiveSourceAndSyncSample(user,sourceId,env){
 const id=sourceId?String(sourceId):null;
 if(!id){
  await env.DB.batch([
   env.DB.prepare('UPDATE users SET active_source_id=NULL WHERE id=?').bind(user.id),
   env.DB.prepare('DELETE FROM samples WHERE user_id=?').bind(user.id)
  ]);
  return {ok:true,activeSourceId:null,sampleResult:{ok:false,skipped:'none'}};
 }
 const source=await ownedSource(id,user,env);
 if(source.provider==='manual')throw new AppError('没有找到该数据源',404);
 const isIndep=isPrivateCardProvider(source.provider)||source.provider==='json';
 await env.DB.batch(isIndep
  ?[env.DB.prepare('UPDATE users SET active_source_id=? WHERE id=?').bind(source.id,user.id)]
  :[
   env.DB.prepare('UPDATE users SET active_source_id=? WHERE id=?').bind(source.id,user.id),
   env.DB.prepare("DELETE FROM samples WHERE user_id=? AND source_id!=? AND source_id NOT IN (SELECT id FROM sources WHERE user_id=? AND provider IN ('rinnet','shironet','munet','json'))").bind(user.id,source.id,user.id)
  ]);
 const sampleResult=await updateSample(source,user,env,{explicit:false,makeActive:true});
 return {ok:true,activeSourceId:source.id,sampleResult};
}
async function syncSampleAfterSourceChange(sourceId,user,env){
 const source=await ownedSource(sourceId,user,env);
 if(isPrivateCardProvider(source.provider)||source.provider==='json'){
  return updateSample(source,user,env,{explicit:false});
 }
 const activeId=await resolveUserActiveSourceId(user.id,env);
 if(!activeId||String(sourceId)!==String(activeId))return {ok:false,skipped:'inactive'};
 return updateSample(source,user,env,{explicit:false});
}
let lbSongCatalogCache107=null;
async function getLeaderboardSongIndex107(env){
 if(lbSongCatalogCache107)return lbSongCatalogCache107;
 const jpLbVer=typeof defaultConstantVersion==='function'?defaultConstantVersion('jp'):25500;
 const [cnCat,jpCat]=await Promise.all([queryCatalogFor('cn',24500,env),queryCatalogFor('jp_all',jpLbVer,env).catch(()=>queryCatalogFor('jp',jpLbVer,env))]);
 const byId=new Map();
 const mergeSong=(s,isCn)=>{
  if(!s||!Number.isSafeInteger(s.id)||s.id<0)return;
  const prev=byId.get(s.id);
  const diffs=(s.difficulties||[]).filter(d=>d.difficulty>=0&&d.difficulty<5).map(d=>({difficulty:d.difficulty,level:d.level||'?',constant:Number.isFinite(d.level_value)?d.level_value:null}));
  if(!diffs.length)return;
  if(!prev||isCn){
   byId.set(s.id,{id:s.id,title:s.title,artist:s.artist||'',genre:s.genre||'',deleted:Boolean(s.deleted),difficulties:diffs});
  }else{
   const existingDiffs=new Map(prev.difficulties.map(d=>[d.difficulty,d]));
   for(const d of diffs)if(!existingDiffs.has(d.difficulty))existingDiffs.set(d.difficulty,d);
   prev.difficulties=[...existingDiffs.values()].sort((a,b)=>a.difficulty-b.difficulty);
  }
 };
 for(const s of jpCat?.songs||[])mergeSong(s,false);
 for(const s of cnCat?.songs||[])mergeSong(s,true);
 lbSongCatalogCache107=byId;
 return byId;
}
async function ensureLeaderboardDataBackfill107(env,needSongIndex=false){
 await ensureLeaderboardTables107(env);
 const needMeta=(await env.DB.prepare("SELECT id FROM sources WHERE provider IN ('lxns','fish') AND (summary_meta IS NULL OR summary_meta='' OR json_extract(summary_meta,'$.cnOp') IS NULL) LIMIT 25").all().catch(()=>({results:[]}))).results||[];
 for(const item of needMeta){
  try{
   const row=await env.DB.prepare('SELECT id,provider,mode,friend_code,payload,preferences FROM sources WHERE id=?').bind(item.id).first();
   if(!row)continue;
   const p=JSON.parse(row.payload||'{}'),pref=sourcePreferenceData(row);
   const metaStr=await sourceSummaryMetaWithRating108(row.provider,row.mode,row.friend_code,p,pref,env);
   await env.DB.prepare('UPDATE sources SET summary_meta=? WHERE id=?').bind(metaStr,row.id).run();
  }catch{}
 }
 await env.DB.prepare("UPDATE sources SET summary_meta=json_set(summary_meta,'$.charBackfilled',1,'$.player.characterId',COALESCE(json_extract(summary_meta,'$.player.characterId'),json_extract(payload,'$.player.character.id')),'$.player.characterLevel',COALESCE(json_extract(summary_meta,'$.player.characterLevel'),json_extract(payload,'$.player.character.level')),'$.player.characterName',COALESCE(json_extract(summary_meta,'$.player.characterName'),json_extract(payload,'$.player.character.name'))) WHERE provider='lxns' AND summary_meta IS NOT NULL AND summary_meta!='' AND json_type(summary_meta,'$.player.characterLevel') IS NULL AND IFNULL(json_extract(summary_meta,'$.charBackfilled'),0)=0").run().catch(()=>{});
 if(needSongIndex){
  const unindexed=(await env.DB.prepare("SELECT s.id,s.synced_at FROM sources s LEFT JOIN leaderboard_indexed107 li ON li.source_id=s.id WHERE s.provider!='manual' AND (li.source_id IS NULL OR li.synced_at<s.synced_at) LIMIT 25").all().catch(()=>({results:[]}))).results||[];
  for(const item of unindexed){
   try{
    const row=await env.DB.prepare('SELECT id,payload,synced_at FROM sources WHERE id=?').bind(item.id).first();
    if(!row)continue;
    const p=JSON.parse(row.payload||'{}');
    await syncSourceLeaderboardCharts107(row.id,p.scores||[],row.synced_at,env);
   }catch{}
  }
 }
 await reconcileStaleDuplicateSamples153(env).catch(()=>{});
}
// One-time read-through upgrade of old snapshots. Match the submission revision in the
// UPDATE, so a concurrent sync, withdrawal or replacement always wins. Never expose keys.
const best30Backfills=new WeakMap();
function backfillBest30Keys(env,version){
 let pending=best30Backfills.get(env.DB);
 if(!pending){pending=new Map();best30Backfills.set(env.DB,pending);}
 if(pending.has(version))return pending.get(version);
 // Local instances have no R2 fast path. Remember completed migrations there
 // so a warm aggregate still needs just one SQL round trip.
 const task=fillMissingBest30Keys(env,version).then(done=>{
  if(!done||env.SOCIAL_IMAGES)pending.delete(version);
  return done;
 },error=>{pending.delete(version);throw error;});
 pending.set(version,task);
 return task;
}
async function fillMissingBest30Keys(env,version){
 const db=env.DB;
 for(let batch=0;batch<24;batch++){
  const {results}=await db.prepare(`SELECT s.sample_key,s.submitted_at,json_extract(src.payload,'$.scores') scores
   FROM samples s LEFT JOIN sources src ON src.id=s.source_id
   WHERE s.version=? AND s.best30_keys IS NULL ORDER BY s.sample_key LIMIT 12`).bind(version).all();
  if(!results?.length)return true;
  const updates=[];
  for(const row of results){
   const scores=JSON.parse(row.scores||'[]');
   const {best30Keys}=await computeMixedB50Sample({scores},'lxns',env);
   updates.push([row.sample_key,row.submitted_at,best30Keys]);
  }
  await db.prepare(`UPDATE samples AS s SET best30_keys=json_extract(j.value,'$[2]')
    FROM json_each(?) j WHERE s.sample_key=json_extract(j.value,'$[0]')
    AND s.submitted_at=json_extract(j.value,'$[1]') AND s.best30_keys IS NULL`).bind(JSON.stringify(updates)).run();
  if(results.length<12)return true;
 }
 return false;
}

export async function backfillSamplesRatingB30(env,{batchSize=25,maxBatches=12}={}){
 if(!env?.DB)return {updated:0,scanned:0,skippedNoCn:0,hasMore:false};
 await ensureSamplesRatingB30Column(env.DB);
 let cursor='',updated=0,scanned=0,skippedNoCn=0,hasMore=false;
 for(let b=0;b<maxBatches;b++){
  const res=await env.DB.prepare(`SELECT s.sample_key,src.provider,src.payload FROM samples s
   JOIN sources src ON src.id=s.source_id
   WHERE s.rating_b30 IS NULL AND COALESCE(json_array_length(src.payload,'$.scores'),0)>0 AND s.sample_key>?
   ORDER BY s.sample_key ASC LIMIT ?`).bind(cursor,batchSize).all().catch(()=>({results:[]}));
  const rows=res?.results||[];
  if(!rows.length)break;
  const stmts=[];
  for(const row of rows){
   cursor=row.sample_key;
   scanned++;
   try{
    const p=JSON.parse(row.payload||'{}');
    const computed=await computeMixedB50Sample(p,row.provider,env);
    if(computed.fittedRatingB30!==null){
     stmts.push(env.DB.prepare('UPDATE samples SET rating_b30=? WHERE sample_key=? AND rating_b30 IS NULL').bind(computed.fittedRatingB30,row.sample_key));
    }else{
     skippedNoCn++;
    }
   }catch{}
  }
  if(stmts.length){
   if(typeof env.DB.batch==='function')await env.DB.batch(stmts);
   else for(const st of stmts)await st.run();
   updated+=stmts.length;
  }
  if(rows.length<batchSize)break;
  if(b===maxBatches-1)hasMore=true;
 }
 return {updated,scanned,skippedNoCn,hasMore};
}
export async function reconcileStaleDuplicateSamples153(env){
 // Low-read O(N) pass: ensure every verified player identity owns at most one community sample,
 // and that it always reflects the most recently synced eligible active source across accounts.
 const [sourcesRes,samplesRes]=await Promise.all([
  env.DB.prepare("SELECT s.id,s.user_id,s.provider,s.mode,s.friend_code,s.synced_at,s.sample_eligible,COALESCE(s.sample_opted_out,0) AS opted_out,u.active_source_id FROM sources s JOIN users u ON u.id=s.user_id WHERE s.provider IN ('lxns','fish','direct') AND TRIM(COALESCE(s.friend_code,''))!=''").all().catch(()=>({results:[]})),
  env.DB.prepare('SELECT sample_key,user_id,source_id FROM samples').all().catch(()=>({results:[]}))
 ]);
 const srcById=new Map(),bestByIdent=new Map();
 for(const s of sourcesRes.results||[]){
  srcById.set(s.id,s);
  const ident=leaderboardPlayerIdentity153(s.provider,s.friend_code);
  if(!ident)continue;
  const isActive=!s.active_source_id||String(s.active_source_id)===String(s.id);
  const eligible=isActive&&sourceSampleEligible(s.provider,s.mode,null,null)===1&&Number(s.opted_out)===0;
  if(!eligible)continue;
  const prev=bestByIdent.get(ident);
  if(!prev||compareSyncedSource153(s.synced_at,s.user_id,s.id,prev.synced_at,prev.user_id,prev.id)>0)bestByIdent.set(ident,s);
 }
 const samplesByIdent=new Map();
 for(const smp of samplesRes.results||[]){
  const src=srcById.get(smp.source_id);
  if(!src)continue;
  const ident=leaderboardPlayerIdentity153(src.provider,src.friend_code);
  if(!ident)continue;
  if(!samplesByIdent.has(ident))samplesByIdent.set(ident,[]);
  samplesByIdent.get(ident).push({smp,src});
 }
 let reconciled=0;
 for(const [ident,list] of samplesByIdent){
  const best=bestByIdent.get(ident);
  if(!best)continue;
  const needsUpdate=list.length>1||list[0].smp.source_id!==best.id;
  if(!needsUpdate)continue;
  try{
   const fullSrc=await env.DB.prepare('SELECT * FROM sources WHERE id=?').bind(best.id).first();
   if(!fullSrc)continue;
   const res=await updateSample(fullSrc,{id:best.user_id},env,{explicit:false,legacyKeys:list.map(item=>item.smp.sample_key)});
   if(res?.ok)reconciled++;
  }catch{}
 }
 // Backfill ALL non-opted-out Private Card (RinNET / ShiroNet / MuNET) & JSON sources into community samples regardless of active_source_id
 const missingMultiRes=await env.DB.prepare(`SELECT s.id,s.user_id FROM sources s
  WHERE s.provider IN ('rinnet','shironet','munet','json')
   AND NOT COALESCE(json_extract(s.summary_meta,'$.fromImports'),0)
   AND COALESCE(s.sample_opted_out,0)=0
   AND NOT EXISTS(SELECT 1 FROM samples sp WHERE sp.source_id=s.id)
  ORDER BY s.synced_at DESC LIMIT 100`).all().catch(()=>({results:[]}));
 for(const row of missingMultiRes.results||[]){
  try{
   const fullSrc=await env.DB.prepare('SELECT * FROM sources WHERE id=?').bind(row.id).first();
   if(!fullSrc)continue;
   if(Number(fullSrc.sample_eligible)===0){
    await env.DB.prepare('UPDATE sources SET sample_eligible=1 WHERE id=?').bind(fullSrc.id).run().catch(()=>{});
    fullSrc.sample_eligible=1;
   }
   const res=await updateSample(fullSrc,{id:row.user_id},env,{explicit:false});
   if(res?.ok)reconciled++;
  }catch{}
 }
 // Backfill eligible active non-opted-out sources (other providers) that don't yet have a sample row
 const missingRes=await env.DB.prepare(`SELECT s.id,s.user_id FROM sources s JOIN users u ON u.id=s.user_id
  WHERE s.provider NOT IN ('csv','manual','rinnet','shironet','munet','json') AND s.mode NOT IN ('csv','manual')
   AND COALESCE(s.sample_opted_out,0)=0
   AND (u.active_source_id=s.id OR u.active_source_id IS NULL)
   AND NOT EXISTS(SELECT 1 FROM samples sp WHERE sp.user_id=s.user_id AND sp.source_id=s.id)
  ORDER BY s.synced_at DESC LIMIT 25`).all().catch(()=>({results:[]}));
 const seenUsers=new Set();
 for(const row of missingRes.results||[]){
  if(seenUsers.has(row.user_id))continue;
  seenUsers.add(row.user_id);
  try{
   const fullSrc=await env.DB.prepare('SELECT * FROM sources WHERE id=?').bind(row.id).first();
   if(!fullSrc)continue;
   if(Number(fullSrc.sample_eligible)===0){
    await env.DB.prepare('UPDATE sources SET sample_eligible=1 WHERE id=?').bind(fullSrc.id).run().catch(()=>{});
    fullSrc.sample_eligible=1;
   }
   const res=await updateSample(fullSrc,{id:row.user_id},env,{explicit:false});
   if(res?.ok)reconciled++;
  }catch{}
 }
 const b30Backfill=await backfillSamplesRatingB30(env,{batchSize:20,maxBatches:15}).catch(()=>({updated:0}));
 return reconciled+(b30Backfill?.updated||0);
}
const lbMemoryCache108=new Map();
const leaderboardFlights109=new WeakMap();
const leaderboardPrivacyCache=new WeakMap();
async function leaderboardPrivacy(env){
 const db=env.DB;
 const row=await db.prepare('SELECT revision FROM leaderboard_privacy_revision WHERE id=1').first();
 const revision=row?.revision??0,cached=leaderboardPrivacyCache.get(db);
 if(cached?.revision===revision)return {revision,settings:await cached.settings};
 const settings=db.prepare("SELECT id,json_extract(preferences_json,'$.leaderboard') AS privacy FROM users WHERE json_type(preferences_json,'$.leaderboard')='object'").all().then(result=>new Map((result.results||[]).map(user=>[user.id,leaderboardPreferences({leaderboard:JSON.parse(user.privacy)})])));
 const entry={revision,settings};
 leaderboardPrivacyCache.set(db,entry);
 try{return {revision,settings:await settings};}
 catch(error){if(leaderboardPrivacyCache.get(db)===entry)leaderboardPrivacyCache.delete(db);throw error;}
}
async function updateLeaderboardPreferences(request,env,user){
 const input=await body(request,2000),patch={};
 if(Object.hasOwn(input,'bestAcrossSources')){
  if(typeof input.bestAcrossSources!=='boolean')throw new AppError('同步源取值设置无效');
  patch.bestAcrossSources=input.bestAcrossSources;
 }
 if(Object.hasOwn(input,'mode')){
  if(!['public','anonymous','off'].includes(input.mode))throw new AppError('上榜方式无效');
  patch.mode=input.mode;
 }
 if(Object.hasOwn(input,'avatarId')){
  if(!avatarById.has(input.avatarId))throw new AppError('请从角色库中选择匿名头像');
  patch.avatarId=input.avatarId;
 }
 for(const field of LEADERBOARD_HIDE_FIELDS){
  if(!Object.hasOwn(input,field))continue;
  if(typeof input[field]!=='boolean')throw new AppError('个人信息展示设置无效');
  patch[field]=input[field];
 }
 if(Object.hasOwn(input,'boards')){
  // 每个榜单单独的上榜方式；null 表示跟随默认（json_patch 会删除该键）。
  const boards=input.boards;
  if(!boards||typeof boards!=='object'||Array.isArray(boards))throw new AppError('榜单设置无效');
  patch.boards={};
  for(const [type,mode] of Object.entries(boards)){
   if(!LEADERBOARD_BOARD_TYPES.includes(type)||!(mode===null||LEADERBOARD_MODES.includes(mode)))throw new AppError('榜单设置无效');
   patch.boards[type]=mode;
  }
 }
 const current=leaderboardPreferences(user.preferences);
 const unchanged=key=>key==='boards'?Object.entries(patch.boards).every(([type,mode])=>(current.boards[type]||null)===mode):patch[key]===current[key];
 if(Object.keys(patch).every(unchanged))return json({leaderboard:current});
 const sourceChanged=Object.hasOwn(patch,'bestAcrossSources')&&!unchanged('bestAcrossSources');
 const writes=[
  env.DB.prepare("UPDATE users SET preferences_json=json_set(preferences_json,'$.leaderboard',json_patch(COALESCE(json_extract(preferences_json,'$.leaderboard'),'{}'),json(?))) WHERE id=?").bind(JSON.stringify(patch),user.id),
  env.DB.prepare('INSERT INTO leaderboard_privacy_revision(id,revision) VALUES(1,1) ON CONFLICT(id) DO UPDATE SET revision=revision+1')
 ];
 if(sourceChanged)writes.push(env.DB.prepare('DELETE FROM leaderboard_snapshots108 WHERE cache_key!=?').bind(RINNET_MAINT_KEY307));
 await env.DB.batch(writes);
 if(sourceChanged)lbMemoryCache108.clear();
 const saved=await env.DB.prepare('SELECT preferences_json FROM users WHERE id=?').bind(user.id).first();
 return json({leaderboard:leaderboardPreferences(JSON.parse(saved.preferences_json))});
}
function resolveLeaderboardBoard108(metaPoss,cnOpPct,cnRating,earnedBoard){
 const order=['none','silver','gold','platina','rainbow','kiwami'];
 const unlocked=normalizePossessionBoard108(metaPoss);
 let idx=order.indexOf(unlocked);
 if(idx<0)idx=0;
 // Verified board from the player's real MAS/ULT chart data (computed on sync/verify).
 // Upstream rating_possession tops out at rainbow, so a proven kiwami is promoted above it;
 // every lower tier is still capped by what the actual scores prove, even when the upstream
 // rating_possession is stale after a catalog/season update.
 const rawEarned=String(earnedBoard??'').trim();
 if(rawEarned){
  const earned=normalizePossessionBoard108(rawEarned),earnedIdx=order.indexOf(earned);
  if(earned==='kiwami')idx=Math.max(idx,earnedIdx);
  else if(earnedIdx>=0)idx=(idx<=0?earnedIdx:Math.min(idx,earnedIdx));
 }
 const pct=cnOpPct!=null&&Number.isFinite(Number(cnOpPct))?Math.trunc(Number(cnOpPct)*100+1e-7)/100:null;
 const rt=cnRating!=null&&Number.isFinite(Number(cnRating))?ratingFloor(Number(cnRating)):null;
 // Cap stale upstream rating_possession against current CN OP% & Rating thresholds.
 // Leaderboard metrics are CN-standard, so the CN rule table applies.
 const rules=possessionRulesFor('cn');
 if(idx>=5&&pct!=null&&pct<rules.kiwami[0])idx=4;
 if(idx>=4&&pct!=null&&pct<rules.rainbow[0])idx=3;
 if(idx>=3&&pct!=null&&pct<rules.platina[0])idx=2;
 if(idx>=2&&pct!=null&&pct<rules.gold[0])idx=1;
 if(idx>=1&&rt!=null&&rt<rules.rating)idx=0;
 return order[idx]||'none';
}
function leaderboardSyncedStats267(provider,meta){
 if(provider!=='lxns'&&provider!=='direct')return null;
 const stored=meta?.synced;
 // Older LXNS summaries contain the upstream rating_possession on the player.
 const raw=syncedPlayerStats(provider,meta?.player);
 return {board:stored?.board||raw?.board,op:stored?.op??raw?.op,opPct:stored?.opPct??raw?.opPct};
}
// Also retain the computed total for the admin comparison.
function leaderboardOpFields267(e){
 const t=v=>v!=null&&Number.isFinite(Number(v))?Math.trunc(Number(v)*100+1e-7)/100:null;
 return {op:t(e.shownOp!==undefined?e.shownOp:e.cnOp),opPct:t(e.shownOpPct!==undefined?e.shownOpPct:e.cnOpPct),opSource:e.opSource||'computed',computedOp:t(e.cnOp)};
}
function leaderboardDisplay267(provider,meta,computed){
 const synced=leaderboardSyncedStats267(provider,meta);
 const syncedOp=Number(synced?.op);
 const useSyncedOp=synced?.op!=null&&synced.op!==''&&Number.isFinite(syncedOp)&&syncedOp>=0;
 const syncedPct=synced?.opPct!=null&&synced.opPct!==''?normalizeSyncedOpPct(synced.opPct):null;
 const computedBoard=computed?.board;
 return {
  // Synced upstream boards top out at rainbow; keep a score-verified kiwami from computed instead.
  board:computedBoard==='kiwami'?'kiwami':(synced?.board?normalizePossessionBoard108(synced.board):computedBoard),
  shownOp:useSyncedOp?syncedOp:computed.cnOp,
  shownOpPct:syncedPct??computed.cnOpPct,
  opSource:useSyncedOp?'synced':'computed',
  opPctSource:syncedPct!=null?'synced':'computed'
 };
}
function leaderboardPeriod136(type,nowMs=Date.now()){
 const hourly=type!=='song';
 const duration=hourly?LEADERBOARD_HOUR_MS:LEADERBOARD_DAY_MS;
 const offset=LEADERBOARD_SHANGHAI_OFFSET-(hourly?0:SONG_LEADERBOARD_REFRESH_HOUR*LEADERBOARD_HOUR_MS);
 const startAt=Math.floor((nowMs+offset)/duration)*duration-offset;
 const nextRefreshAt=startAt+duration;
 const localStart=new Date(startAt+LEADERBOARD_SHANGHAI_OFFSET).toISOString();
 const dayKey=localStart.slice(0,10);
 const refreshTime=new Date(nextRefreshAt+LEADERBOARD_SHANGHAI_OFFSET).toISOString().slice(11,16);
 return {
  hourly,startAt,periodKey:hourly?localStart.slice(0,13):dayKey,
  schedule:{dayKey,nextRefreshAt,refreshTime,refreshCadence:hourly?'hourly':'daily'}
 };
}
function leaderboardCacheKey136(period,section){
 return period.hourly?`${HOURLY_LEADERBOARD_PREFIX}${period.periodKey}:${section}`:
  `${LEADERBOARD_SNAPSHOT_PREFIX}:${section}:${period.periodKey}`;
}
function setLbMemory108(cacheKey,dayKey,data){
 if(lbMemoryCache108.size>=64){
  const oldestKey=lbMemoryCache108.keys().next().value;
  if(oldestKey)lbMemoryCache108.delete(oldestKey);
 }
 lbMemoryCache108.set(cacheKey,{dayKey,data});
}
let lbLastBackfillMs108=0;
function scheduleLeaderboardBackfill108(env,ctx,needSongIndex=false){
 if(typeof ctx?.waitUntil!=='function')return;
 const now=Date.now();
 if(now-lbLastBackfillMs108<900000)return;
 lbLastBackfillMs108=now;
 ctx.waitUntil(ensureLeaderboardDataBackfill107(env,needSongIndex).catch(()=>{}));
}
async function handleLeaderboardAvatar108(request,env,sourceId){
 requireDB(env);
 if(!/^[a-z0-9_-]{4,80}$/i.test(sourceId))return new Response('Not found',{status:404});
 const row=await env.DB.prepare("SELECT s.preferences FROM sources s JOIN users u ON u.id=s.user_id WHERE s.id=? AND COALESCE(json_extract(u.preferences_json,'$.leaderboard.mode'),'public')='public'").bind(sourceId).first();
 const headers={...security,'Cache-Control':'private, no-store'};
 if(!row)return new Response('Not found',{status:404,headers});
 let dataUrl='';
 try{dataUrl=String(JSON.parse(row?.preferences||'{}')?.avatarData||'');}catch{}
 const m=dataUrl.match(/^data:(image\/(?:webp|png|jpeg));base64,([A-Za-z0-9+/=]+)$/);
 if(!m){
  const def=THEME_ASSETS[DEFAULT_AVATAR_ID+'-head']||THEME_ASSETS['mascot-0'];
  if(def)return new Response(Uint8Array.from(atob(def.b64),c=>c.charCodeAt(0)),{headers:{...headers,'Content-Type':def.type}});
  return new Response('Not found',{status:404,headers});
 }
 // The browser asks every time, because the player can leave the public ranking at any time; an unchanged picture is
 // not sent again.
 const etag='"'+(await hash(dataUrl)).slice(0,32)+'"',cached={...headers,'Cache-Control':'private, no-cache','ETag':etag};
 if(etagMatches139(request,etag))return new Response(null,{status:304,headers:cached});
 return new Response(Uint8Array.from(atob(m[2]),c=>c.charCodeAt(0)),{headers:{...cached,'Content-Type':m[1]}});
}
async function getLeaderboardCache136(env,period,section,builder,ctx){
 const cacheKey=leaderboardCacheKey136(period,section);
 // Other Worker isolates may still have a warm cache or in-flight build from before a PATCH.
 const memoryKey=period.revision+':'+cacheKey;
 let flights=leaderboardFlights109.get(env.DB);
 if(!flights){flights=new Map();leaderboardFlights109.set(env.DB,flights);}
 if(flights.has(memoryKey))return flights.get(memoryKey);
 const task=loadLeaderboardCache136(env,cacheKey,memoryKey,period,section,builder,ctx);
 flights.set(memoryKey,task);
 try{return await task;}finally{if(flights.get(memoryKey)===task)flights.delete(memoryKey);}
}
async function loadLeaderboardCache136(env,cacheKey,memoryKey,period,section,builder,ctx){
 const {dayKey}=period.schedule;
 const mem=lbMemoryCache108.get(memoryKey);
 if(mem&&mem.dayKey===dayKey)return {data:mem.data,hit:'memory'};
 try{
  const row=await env.DB.prepare('SELECT day_key,payload FROM leaderboard_snapshots108 WHERE cache_key=?').bind(cacheKey).first();
  if(row&&row.day_key===dayKey&&row.payload){
   const parsed=JSON.parse(row.payload);
   setLbMemory108(memoryKey,dayKey,parsed);
   return {data:parsed,hit:'db'};
  }
 }catch{
  await ensureLeaderboardTables107(env);
 }
 const fresh=await builder();
 setLbMemory108(memoryKey,dayKey,fresh);
 // A pre-toggle waitUntil must never repopulate D1 after the invalidation transaction.
 const snapshotInsert=serialized=>env.DB.prepare('INSERT OR REPLACE INTO leaderboard_snapshots108(cache_key,day_key,payload,updated_at) SELECT ?,?,?,? WHERE COALESCE((SELECT revision FROM leaderboard_privacy_revision WHERE id=1),0)=?')
  .bind(cacheKey,dayKey,serialized,Date.now(),period.revision);
 const persist=async()=>{
  try{
   const serialized=JSON.stringify(fresh);
   if(serialized.length<900000){
    const insert=snapshotInsert(serialized);
    if(section==='roster'){
     const prune=period.hourly
      ?env.DB.prepare('DELETE FROM leaderboard_snapshots108 WHERE cache_key>=? AND cache_key<?')
       .bind(HOURLY_LEADERBOARD_PREFIX,HOURLY_LEADERBOARD_PREFIX+period.periodKey)
      :env.DB.prepare('DELETE FROM leaderboard_snapshots108 WHERE day_key<?').bind(dayKey);
     await env.DB.batch([insert,prune]);
    }else await insert.run();
   }
  }catch{
   try{
    await ensureLeaderboardTables107(env);
    const serialized=JSON.stringify(fresh);
    if(serialized.length<900000){
     await snapshotInsert(serialized).run();
    }
   }catch{}
  }
 };
 if(ctx&&typeof ctx.waitUntil==='function')ctx.waitUntil(persist());
 else await persist();
 return {data:fresh,hit:'build'};
}
// Verified upstream bindings (LXNS friend code / Diving-Fish username / native Direct CHUNITHM-NET friend code) identify a real player;
// file imports can carry arbitrary friend codes and therefore never displace another account.
function leaderboardPlayerIdentity153(provider,friendCode){
 const fc=String(friendCode||'').trim();
 if((provider==='lxns'||provider==='direct')&&/^\d{5,20}$/.test(fc))return 'lxns:'+fc;
 if(provider==='fish'&&fc)return 'fish:'+fc.normalize('NFKC').toLowerCase();
 if(provider==='rinnet'&&/^rin-\d+$/.test(fc))return 'rinnet:'+fc;
 if(provider==='shironet'&&/^shiro-\d+$/.test(fc))return 'shironet:'+fc;
 if(provider==='munet'&&/^mu-\d+$/.test(fc))return 'munet:'+fc;
 return null;
}
function compareSyncedSource153(time,userId,sourceId,previousTime,previousUserId,previousSourceId){
 return (Number(time||0)-Number(previousTime||0))||String(previousUserId).localeCompare(String(userId))||String(previousSourceId).localeCompare(String(sourceId));
}
const LB_DUPLICATE_MESSAGE153='该数据源已被其他账号更晚同步，排行榜仅保留最近一次同步的账号成绩。重新同步后将于下一轮刷新时计入。';
// Resolve ownership before comparing metrics. A full sync wins over a partial one, then the
// latest sync wins. Opted-in owners can compare their own LXNS and Direct copies of a player.
function dedupeLeaderboardSources(groups,duplicates,privacy){
 const newestByIdentity=new Map();
 for(const group of groups){
  for(const entry of group){
   if(!entry.identity)continue;
   const prev=newestByIdentity.get(entry.identity);
   const rankDiff=(prev?.partial?1:0)-(entry.partial?1:0);
   if(!prev||rankDiff>0||(rankDiff===0&&compareSyncedSource153(entry.syncedAt,entry.userId,entry.sourceId,prev.syncedAt,prev.userId,prev.sourceId)>0))newestByIdentity.set(entry.identity,entry);
  }
 }
 const result=[];
 for(const group of groups){
  const userId=group[0].userId,best=privacy.get(userId)?.bestAcrossSources;
  const valid=group.filter(entry=>{
   const owner=newestByIdentity.get(entry.identity);
   return !owner||(best?owner.userId===userId:owner===entry);
  });
  if(valid.length)result.push(valid);
  else duplicates.push(userId);
 }
 return result;
}
// Ties retain the original active / priority / latest source order.
function bestLeaderboardEntries(entries,metric){
 const winners=new Map();
 for(const entry of entries){
  const prev=winners.get(entry.userId);
  if(!prev||entry[metric]>prev[metric])winners.set(entry.userId,entry);
 }
 return [...winners.values()];
}
function leaderboardPlayerDetails(pref,player){
 if(typeof reconcileTrophyWithCatalog299==='function'){
  if(pref?.trophyDisplay)pref={...pref,trophyDisplay:reconcileTrophyWithCatalog299(pref.trophyDisplay)};
  if(player?.trophy)player={...player,trophy:reconcileTrophyWithCatalog299(player.trophy)};
 }
 const catalog=typeof ownedTrophyCatalog109==='function'?ownedTrophyCatalog109():PROFILE_TROPHIES.trophies;
 const trophyObj=selectedTrophy109(catalog,pref,player);
 return {
  trophy:trophyObj?.name||null,
  trophyColor:trophyGroup109(trophyObj)==='aj-ult'?'ultima':resolveTrophyColor108(trophyObj),
  level:player?.level??null,
  rebornCount:player?.reborn_count??null
 };
}

async function getLeaderboardRoster136(env,period,needSongIndex=false,ctx=null){
 const res=await getLeaderboardCache136(env,period,'roster',async()=>{
  scheduleLeaderboardBackfill108(env,ctx,needSongIndex);
  const [{maxOp:liveMaxOp},usersRes,sourcesRes]=await Promise.all([
   ensureCnStandardCatalog107(env).catch(()=>({maxOp:0})),
   env.DB.prepare('SELECT id,display_name,active_source_id FROM users').all(),
   env.DB.prepare(`SELECT id,user_id,provider,mode,friend_code,summary_meta,synced_at,
    COALESCE(json_extract(summary_meta,'$.partial'),json_extract(payload,'$.partial'),0) AS is_partial,
    CASE WHEN json_extract(summary_meta,'$.cnOp') IS NULL THEN json_extract(payload,'$.meta.cnOp') END AS payload_cn_op,
    CASE WHEN json_extract(summary_meta,'$.cnOpMax') IS NULL THEN json_extract(payload,'$.meta.cnOpMax') END AS payload_cn_op_max,
    CASE WHEN json_extract(summary_meta,'$.cnOpPct') IS NULL THEN json_extract(payload,'$.meta.cnOpPct') END AS payload_cn_op_pct,
    CASE WHEN json_extract(summary_meta,'$.cnRating') IS NULL THEN json_extract(payload,'$.meta.cnRating') END AS payload_cn_rating,
    json_object('avatar',json_extract(preferences,'$.avatar'),'displayName',json_extract(preferences,'$.displayName'),
      'trophyId',json_extract(preferences,'$.trophyId'),
      'trophyDisplay',json_extract(preferences,'$.trophyDisplay'),'quickSyncPriority',json_extract(preferences,'$.quickSyncPriority'),'server',json_extract(preferences,'$._server')) preferences,
    CASE WHEN json_extract(preferences,'$.avatarData') LIKE 'data:image/%;base64,%' THEN 1 ELSE 0 END custom_avatar,
    CASE WHEN provider IN ('lxns','fish','direct','rinnet','shironet','munet') THEN CASE WHEN summary_meta IS NOT NULL AND (json_type(summary_meta,'$.player.characterLevel') IS NOT NULL OR json_extract(summary_meta,'$.charBackfilled')=1) THEN json_extract(summary_meta,'$.player.characterId') ELSE COALESCE(json_extract(summary_meta,'$.player.characterId'),json_extract(payload,'$.player.character.id')) END END AS equipped_character_id,
    CASE WHEN provider IN ('lxns','fish','direct','rinnet','shironet','munet') THEN CASE WHEN summary_meta IS NOT NULL AND (json_type(summary_meta,'$.player.characterLevel') IS NOT NULL OR json_extract(summary_meta,'$.charBackfilled')=1) THEN json_extract(summary_meta,'$.player.characterLevel') ELSE COALESCE(json_extract(summary_meta,'$.player.characterLevel'),json_extract(payload,'$.player.character.level')) END END AS character_level,
    CASE WHEN provider IN ('lxns','fish','direct','rinnet','shironet','munet') THEN CASE WHEN summary_meta IS NOT NULL AND (json_type(summary_meta,'$.player.characterLevel') IS NOT NULL OR json_extract(summary_meta,'$.charBackfilled')=1) THEN json_extract(summary_meta,'$.player.characterName') ELSE COALESCE(json_extract(summary_meta,'$.player.characterName'),json_extract(payload,'$.player.character.name')) END END AS character_name
    FROM sources WHERE provider!='manual'`).all()
  ]);
  const sourcesByUser=new Map();
  for(const s of sourcesRes.results||[]){
   let meta={},pref={};
   try{meta=JSON.parse(s.summary_meta||'{}');}catch{}
   try{pref=JSON.parse(s.preferences||'{}');}catch{}
   const charaId=meta?.player?.characterId!=null?Number(meta.player.characterId):null;
   const equippedId=s.equipped_character_id??charaId;
   const equippedAvatar=(equippedId!=null&&avatarByGameId.get(Number(equippedId)))||(typeof matchAvatarByCharacterName==='function'?matchAvatarByCharacterName(s.character_name||meta?.player?.characterName):null)||null;
   const equippedName=(typeof s.character_name==='string'&&s.character_name.trim().slice(0,100))||equippedAvatar?.name||null;
   const avatarUrl=resolveLeaderboardSourceAvatarUrl(s,pref,meta);
   const pickMetric=(...vals)=>{for(const value of vals){if(value===null||value===undefined||value==='')continue;const n=Number(value);if(Number.isFinite(n))return n;}return null;};
   const cnOp=pickMetric(meta?.cnOp,s.payload_cn_op);
   const rawOpMax=pickMetric(meta?.cnOpMax,s.payload_cn_op_max);
   // Live catalog maximum adjusted by this player's own unlocked / manually-excluded OP delta.
   const opMaxBase=pickMetric(meta?.cnOpMaxBase);
   const cnOpMax=(liveMaxOp>0)?(opMaxBase!=null&&rawOpMax!=null?Math.max(0,liveMaxOp+(rawOpMax-opMaxBase)):liveMaxOp):rawOpMax;
   const cnOpPct=(cnOp!=null&&cnOpMax>0)?(cnOp/cnOpMax)*100:pickMetric(meta?.cnOpPct,s.payload_cn_op_pct);
   const cnRating=pickMetric(meta?.cnRating,meta?.player?.rating,s.payload_cn_rating);
   const display=leaderboardDisplay267(s.provider,meta,{board:resolveLeaderboardBoard108(meta?.player?.rating_possession,cnOpPct,cnRating,meta?.earnedBoard),cnOp,cnOpPct});
   const board=display.board;
   // A Direct sync of the 日服 / 国际服 NET is another game region: it stays off the national boards, and its
   // friend code never claims a CN player's identity.
   const foreignRegion=s.provider==='direct'&&/^(?:jp|intl)/.test(meta?.jsonCatalog||'')?meta.jsonCatalog:null;
   const item={
    sourceId:s.id,
    userId:s.user_id,
    identity:foreignRegion?`${foreignRegion}:${s.friend_code}`:leaderboardPlayerIdentity153(s.provider,s.friend_code),
    provider:s.provider,
    ...(pref?.server?{server:pref.server}:{}),
    ...(meta?.fromImports?{imported:true}:{}),
    ...(foreignRegion?{foreignRegion}:{}),
    mode:s.mode,
    priority:pref?.quickSyncPriority?1:0,
    syncedAt:Number(s.synced_at)||0,
    playerName:pref?.displayName||meta?.player?.name||null,
    avatar:avatarUrl,
    board,
    ...leaderboardPlayerDetails(pref,meta?.player),
    characterName:equippedName,
    characterLevel:equippedCharacterLevel({character:{level:s.character_level}}),
    characterAvatar:equippedAvatar?('/theme/'+encodeURIComponent(equippedAvatar.id)+'?head=1'):null,
    partial:Boolean(s.is_partial||s.mode==='developer'),
    cnOp,
    cnOpMax,
    cnOpPct,
    cnRating,
    shownOp:display.shownOp,
    shownOpPct:display.shownOpPct,
    opSource:display.opSource,
    opPctSource:display.opPctSource
   };
   if(!sourcesByUser.has(s.user_id))sourcesByUser.set(s.user_id,[]);
   sourcesByUser.get(s.user_id).push(item);
  }
  const overallCandidates=[],songCandidatesRaw=[],unboundUserIds=[];
  for(const usr of usersRes.results||[]){
   // Scores that only exist in an imported file count for single songs, not for the overall boards.
   const list=sourcesByUser.get(usr.id)||[];
   if(!list.length){unboundUserIds.push(usr.id);continue;}
   list.sort((a,b)=>Number(!!a.imported)-Number(!!b.imported)||(a.sourceId===usr.active_source_id?-1:b.sourceId===usr.active_source_id?1:0)||(b.priority-a.priority)||(b.syncedAt-a.syncedAt)||a.sourceId.localeCompare(b.sourceId));
   for(const entry of list)entry.name=entry.playerName||usr.display_name||'玩家';
   const synced=list.filter(x=>!x.imported);
   if(!synced.length)unboundUserIds.push(usr.id);
   if(period.privacy.get(usr.id)?.bestAcrossSources){
    if(synced.length)overallCandidates.push(synced);
    songCandidatesRaw.push(list);
   }else{
    const isSongExtra=p=>isPrivateCardProvider(p)||isFileImportProvider(p);
    const main=synced.find(x=>!isPrivateCardProvider(x.provider)&&!x.foreignRegion)||synced[0];
    if(main)overallCandidates.push([main]);
    songCandidatesRaw.push(isSongExtra(list[0].provider)?list:list.filter((x,i)=>i===0||isSongExtra(x.provider)));
   }
  }
  const duplicateUserIds=[],songDuplicateUserIds=[];
  const activeList=dedupeLeaderboardSources(overallCandidates,duplicateUserIds,period.privacy).flat();
  const songCandidates=dedupeLeaderboardSources(songCandidatesRaw,songDuplicateUserIds,period.privacy);
  return {refreshedAt:period.startAt,activeList,songCandidates,songDuplicateUserIds,unboundUserIds,duplicateUserIds};
 },ctx);
 return res.data;
}
function resolveLeaderboardSourceAvatarUrl(s,pref,meta){
 const charaId=meta?.player?.characterId!=null?Number(meta.player.characterId):null;
 const equippedId=s?.equipped_character_id??charaId;
 const equippedAvatar=(equippedId!=null&&avatarByGameId.get(Number(equippedId)))||(typeof matchAvatarByCharacterName==='function'?matchAvatarByCharacterName(s?.character_name||meta?.player?.characterName):null)||null;
 const avatarId=(pref?.avatar&&avatarById.has(pref.avatar))?pref.avatar:(equippedAvatar?.id||(charaId!=null&&avatarByGameId.has(charaId)?avatarByGameId.get(charaId).id:DEFAULT_AVATAR_ID));
 return s?.custom_avatar?('/api/leaderboard/avatar/'+encodeURIComponent(s.id)):('/theme/'+encodeURIComponent(avatarId)+'?head=1');
}
function publicCollectibleSlots(raw,settings,mode){
 if(!raw||mode!=='public')return null;
 return {
  site_trophy:settings?.hideTrophy?null:raw.site_trophy||null,
  avatar:settings?.hideAvatar?null:raw.avatar||null,
  avatar_frame:settings?.hideAvatar?null:raw.avatar_frame||null,
  profile_badge:settings?.hideName?null:raw.profile_badge||null
 };
}

function publicLeaderboardDetails(entry,settings,mode){
 if(mode!=='public'||!entry)return {};
 return {
  ...(settings?.hideTrophy?{}:{trophy:entry.trophy,trophyColor:entry.trophyColor}),
  ...(settings?.hideLevel?{}:{level:entry.level,rebornCount:entry.rebornCount})
 };
}

function publishedLeaderboard(snap,type,user,privacy,equippedMap=null){
 const modeOf=userId=>leaderboardBoardMode(privacy.get(userId),type);
 const entries=snap.entries.filter(entry=>modeOf(entry.userId)!=='off');
 const rows=[];
 let rank=0,myStatus=null;
 for(let i=0;i<entries.length;i++){
  const entry=entries[i],sameAsPrevious=entry.rankKey===entries[i-1]?.rankKey;
  if(!sameAsPrevious)rank=i+1;
  const isMe=entry.userId===user?.id;
  if(i>=100&&!isMe)continue;
  const settings=privacy.get(entry.userId),anonymous=modeOf(entry.userId)==='anonymous';
  // 匿名上榜隐藏全部个人信息（底板除外）；公开上榜按各项开关隐藏。
  const hidden=field=>anonymous||settings?.[field]===true;
  const character=hidden('hideName')||hidden('hideAvatar')?(avatarById.get(settings?.avatarId)||avatarById.get(DEFAULT_AVATAR_ID)):null;
  const tied=sameAsPrevious||entry.rankKey===entries[i+1]?.rankKey;
  const pubEq=publicCollectibleSlots(equippedMap?.get(entry.userId),settings,modeOf(entry.userId));
  const hasEq=pubEq&&(pubEq.site_trophy||pubEq.avatar||pubEq.avatar_frame||pubEq.profile_badge);
  const row={rank,tied,isMe,board:settings?.hideBoard?'none':entry.board,name:hidden('hideName')?(character?.name||'大肥鹅')+'【匿名】':entry.name,...(entry.sourceOrigin?{sourceOrigin:entry.sourceOrigin}:{}),...(entry.sourceFile?{sourceFile:true,sourceServer:entry.sourceServer}:{}),...(hasEq?{equippedCollectibles:pubEq}:{})};
  if(type==='character'){
   row.characterName=entry.characterName;
   row.characterLevel=entry.characterLevel;
   row.characterAvatar=entry.characterAvatar;
   if(i<100)rows.push(row);
   if(isMe)myStatus={status:'ranked',rank,tied,inTop100:i<100,totalEligible:entries.length,entry:row};
   continue;
  }
  row.avatar=hidden('hideAvatar')?'/theme/'+encodeURIComponent(character?.id||DEFAULT_AVATAR_ID)+'?head=1':entry.avatar;
  Object.assign(row,publicLeaderboardDetails(entry,settings,modeOf(entry.userId)));
  if(type==='song')row.score=entry.score;
  else if(type==='rating')row.rating=entry.rating;
  else{
   row.op=entry.op;
   row.opPct=entry.opPct;
   row.opSource=entry.opSource||'computed';
   if(entry.rankOpPct!=null){row.rankOpPct=entry.rankOpPct;row.rankOpPctSource=entry.rankOpPctSource||'computed';}
  }
  if(i<100)rows.push(row);
  if(isMe)myStatus={status:'ranked',rank,tied,inTop100:i<100,totalEligible:entries.length,entry:row};
 }
 if(user&&modeOf(user.id)==='off')myStatus={status:'opted_out',message:'你已设为不参与本榜排名。'};
 return {rows,myStatus,totalEligible:entries.length};
}
function nationalLeaderboardEntry(entry){return LEADERBOARD_VERIFIED_PROVIDERS.has(entry.provider)&&!entry.foreignRegion;}
async function characterLeaderboard130(env,period,ctx){
 const roster=await getLeaderboardRoster136(env,period,false,ctx);
 const eligible=roster.activeList.filter(entry=>nationalLeaderboardEntry(entry)&&!entry.partial&&entry.characterName&&entry.characterLevel!==null);
 const entries=bestLeaderboardEntries(eligible,'characterLevel')
  .sort((a,b)=>b.characterLevel-a.characterLevel||a.syncedAt-b.syncedAt||String(a.userId).localeCompare(String(b.userId)))
  .map(({userId,board,provider,name,characterName,characterLevel,characterAvatar})=>({userId,board,sourceOrigin:provider,name,characterName,characterLevel,characterAvatar,rankKey:characterLevel}));
 return {entries,refreshedAt:period.startAt,duplicateUserIds:roster.duplicateUserIds||[]};
}
function getPlayerLeaderboardSnapshot281(env,period,type,sort,ctx=null){
 return getLeaderboardCache136(env,period,sort==='pct'?'op-pct':type,async()=>{
  const roster=await getLeaderboardRoster136(env,period,false,ctx);
  const candidates=[],statusByUserId={};
  for(const uid of roster.unboundUserIds||[])statusByUserId[uid]={status:'unbound'};
  for(const uid of roster.duplicateUserIds||[])statusByUserId[uid]={status:'duplicate_source'};
  for(const entry of roster.activeList||[]){
   if(!nationalLeaderboardEntry(entry)){
    statusByUserId[entry.userId]??={status:'ineligible_provider'};
    continue;
   }
   if(entry.partial){
    if(statusByUserId[entry.userId]?.status!=='unranked')statusByUserId[entry.userId]={status:'ineligible_partial'};
    continue;
   }
   if(type==='op'){
    const hasOp=Number.isFinite(entry.shownOp)&&entry.shownOp>0;
    const pctValue=entry.shownOpPct;
    const hasPct=Number.isFinite(pctValue);
    if(sort==='pct'?(!hasPct||(!hasOp&&pctValue<=0)):!hasOp){
     statusByUserId[entry.userId]={status:'unranked'};
     continue;
    }
    candidates.push({...entry,opUnits:hasOp?Math.round(entry.shownOp*10000):0,
     pctUnits:hasPct?Math.trunc(pctValue*100+1e-7):null,rtUnits:ratingUnits(entry.cnRating||0)});
   }else{
    if(!Number.isFinite(entry.cnRating)||entry.cnRating<=0){
     statusByUserId[entry.userId]={status:'unranked'};
     continue;
    }
    candidates.push({...entry,rtUnits:ratingUnits(entry.cnRating),opUnits:Math.round((entry.cnOp||0)*200)});
   }
  }
  const eligible=bestLeaderboardEntries(candidates,type==='rating'?'cnRating':sort==='pct'?'shownOpPct':'shownOp');
  for(const entry of eligible)delete statusByUserId[entry.userId];
  if(sort==='pct'){
   eligible.sort((a,b)=>b.pctUnits-a.pctUnits||b.opUnits-a.opUnits||b.rtUnits-a.rtUnits||a.syncedAt-b.syncedAt||String(a.userId).localeCompare(String(b.userId)));
  }else if(type==='op'){
   eligible.sort((a,b)=>(b.opUnits-a.opUnits)||(b.rtUnits-a.rtUnits)||(a.syncedAt-b.syncedAt)||String(a.userId).localeCompare(String(b.userId)));
  }else{
   eligible.sort((a,b)=>(b.rtUnits-a.rtUnits)||(b.opUnits-a.opUnits)||(a.syncedAt-b.syncedAt)||String(a.userId).localeCompare(String(b.userId)));
  }
  const keyProp=sort==='pct'?'pctUnits':type==='op'?'opUnits':'rtUnits';
  const entries=eligible.map(e=>({
   userId:e.userId,
   rankKey:e[keyProp],
   name:e.name,
   avatar:e.avatar,
   board:e.board,
   sourceOrigin:e.provider,
   trophy:e.trophy,
   trophyColor:e.trophyColor,
   level:e.level,
   rebornCount:e.rebornCount,
   ...leaderboardOpFields267(e),
   ...(sort==='pct'?{rankOpPct:e.pctUnits/100,rankOpPctSource:e.opPctSource}:{}),
   rating:e.cnRating!=null?ratingFloor(e.cnRating):null
  }));
  return {refreshedAt:period.startAt,entries,statusByUserId};
 },ctx);
}

const RINNET_MAINT_KEY307='maint:rinnet-resync-v307';
// Marker day_key sorts AFTER every real YYYY-MM-DD day key, so the roster prune
// (DELETE ... WHERE day_key < currentDay) can never drop the maintenance lock.
const RINNET_MAINT_DONE307='~done',RINNET_MAINT_RUN307='~running';
const RINNET_MAINT_STALE307=90000,RINNET_MAINT_BATCH307=3,RINNET_MAINT_BUDGET307=22000;
let rinnetBatchMaintDone307=false;
export async function runRinnetBatchResyncAndRefreshLb307(env,{force=false}={}){
 if(!env?.DB)return null;
 if(!force&&rinnetBatchMaintDone307)return null;
 await ensureLeaderboardTables107(env);
 let doneIds=[],succeeded=0,failed=0;
 const details=[];
 if(!force){
  const existing=await env.DB.prepare('SELECT day_key,payload,updated_at FROM leaderboard_snapshots108 WHERE cache_key=?').bind(RINNET_MAINT_KEY307).first().catch(()=>null);
  if(existing?.day_key===RINNET_MAINT_DONE307){rinnetBatchMaintDone307=true;return null;}
  if(existing?.day_key===RINNET_MAINT_RUN307&&Date.now()-Number(existing.updated_at||0)<RINNET_MAINT_STALE307)return null;
  if(existing?.day_key===RINNET_MAINT_RUN307){
   try{
    const prevState=JSON.parse(existing.payload||'{}')||{};
    doneIds=Array.isArray(prevState.doneIds)?prevState.doneIds.map(String):[];
    succeeded=Number(prevState.succeeded)||0;failed=Number(prevState.failed)||0;
   }catch{doneIds=[];}
  }
  const nowLock=Date.now();
  // Claim (or resume) the pass. Stale abandoned passes are safely re-entered because every sync is idempotent.
  const claim=await env.DB.prepare(`INSERT INTO leaderboard_snapshots108(cache_key,day_key,payload,updated_at) VALUES(?,?,?,?) ON CONFLICT(cache_key) DO UPDATE SET day_key=excluded.day_key,payload=excluded.payload,updated_at=excluded.updated_at WHERE leaderboard_snapshots108.day_key!=? AND leaderboard_snapshots108.updated_at<?`)
   .bind(RINNET_MAINT_KEY307,RINNET_MAINT_RUN307,JSON.stringify({doneIds,succeeded,failed}),nowLock,RINNET_MAINT_DONE307,nowLock-RINNET_MAINT_STALE307).run().catch(()=>null);
  if(!claim?.meta?.changes)return null;
 }
 const allRinSources=(await env.DB.prepare("SELECT * FROM sources WHERE provider='rinnet' ORDER BY synced_at DESC").all().catch(()=>({results:[]}))).results||[];
 const rinSources=allRinSources.filter(row=>!doneIds.includes(String(row.id)));
 const startedAt=Date.now();
 let processed=0;
 for(const srcRow of rinSources){
  if(!force&&processed>=RINNET_MAINT_BATCH307)break;
  if(!force&&processed>0&&Date.now()-startedAt>RINNET_MAINT_BUDGET307)break;
  processed++;
  try{
   const uRow=await env.DB.prepare('SELECT id,username,display_name,preferences_json,active_source_id FROM users WHERE id=?').bind(srcRow.user_id).first();
   if(!uRow){
    failed++;doneIds.push(String(srcRow.id));
    details.push({sourceId:srcRow.id,friendCode:srcRow.friend_code,ok:false,error:'user_not_found'});
    continue;
   }
   let prefs={};try{prefs=JSON.parse(uRow.preferences_json||'{}')||{};}catch{}
   const userObj={id:uRow.id,username:uRow.username,display_name:uRow.display_name,active_source_id:uRow.active_source_id,preferences:prefs};
   if(srcRow.refreshing_until){
    await env.DB.prepare('UPDATE sources SET refreshing_until=NULL WHERE id=?').bind(srcRow.id).run().catch(()=>{});
    srcRow.refreshing_until=null;
   }
   const synced=await syncSource79(srcRow,userObj,env,null,Date.now());
   succeeded++;doneIds.push(String(srcRow.id));
   details.push({sourceId:srcRow.id,friendCode:srcRow.friend_code,name:synced?.player?.name||null,scores:synced?.scores?.length||0,ok:true});
  }catch(err){
   failed++;doneIds.push(String(srcRow.id));
   details.push({sourceId:srcRow.id,friendCode:srcRow.friend_code,ok:false,error:String(err?.message||err).slice(0,160)});
  }
 }
 const remaining=allRinSources.length-doneIds.length;
 if(!force&&remaining>0){
  // More players left: persist progress and let the next leaderboard request resume (each pass stays well inside Worker limits).
  await env.DB.prepare('INSERT OR REPLACE INTO leaderboard_snapshots108(cache_key,day_key,payload,updated_at) VALUES(?,?,?,?)').bind(RINNET_MAINT_KEY307,RINNET_MAINT_RUN307,JSON.stringify({doneIds,succeeded,failed}),Date.now()).run().catch(()=>{});
  return {ok:true,partial:true,total:allRinSources.length,remaining,succeeded,failed,details};
 }
 // All bound RinNET players healed: flush in-memory + D1 leaderboard snapshots (roster, OP, OP%, Rating, Character and every per-song board) and rebuild the overall boards immediately.
 lbMemoryCache108.clear();
 await env.DB.prepare('DELETE FROM leaderboard_snapshots108 WHERE cache_key!=?').bind(RINNET_MAINT_KEY307).run().catch(()=>{});
 rinnetBatchMaintDone307=true;
 const nowRefresh=Date.now(),refreshed=[];
 for(const t of ['op','op-pct','rating','character']){
  try{
   const lbUrl=new URL('https://leaderboard.internal/api/leaderboard');
   lbUrl.searchParams.set('type',t==='op-pct'?'op':t);
   if(t==='op-pct')lbUrl.searchParams.set('sort','pct');
   const resp=await handleLeaderboardAPI107(new Request(lbUrl),env,lbUrl,null,nowRefresh);
   const data=await resp.json();
   refreshed.push({type:t,totalEligible:data.totalEligible??0,rows:data.rows?.length||0,refreshedAt:data.refreshedAt});
  }catch(err){
   refreshed.push({type:t,error:String(err?.message||err).slice(0,120)});
  }
 }
 const report={ok:true,total:rinSources.length,succeeded,failed,details,refreshed,completedAt:Date.now()};
 await env.DB.prepare('INSERT OR REPLACE INTO leaderboard_snapshots108(cache_key,day_key,payload,updated_at) VALUES(?,?,?,?)').bind(RINNET_MAINT_KEY307,RINNET_MAINT_DONE307,JSON.stringify(report),report.completedAt).run().catch(()=>{});
 return report;
}

function scheduleRinnetMaint307(env,ctx){
 if(rinnetBatchMaintDone307)return;
 if(!ctx||typeof ctx.waitUntil!=='function'||typeof ctx.passThroughOnException!=='function')return;
 const hasRinCfg=Boolean(String(env?.RINNET_KEYCHIP||'').trim()||(String(env?.RINNET_BRIDGE_URL||'').trim()&&String(env?.RINNET_BRIDGE_SECRET||'').trim()));
 if(!hasRinCfg)return;
 if(String(env?.RINNET_HOST||'').startsWith('http://127.0.0.1')||String(env?.RINNET_BRIDGE_URL||'').startsWith('http://127.0.0.1'))return;
 ctx.waitUntil(runRinnetBatchResyncAndRefreshLb307(env,{force:false}).catch(()=>{}));
}

async function handleLeaderboardAPI107(request,env,u,ctx=null,nowMs=Date.now()){
 requireDB(env);
 scheduleRinnetMaint307(env,ctx);
 const type=['op','rating','song','character'].includes(u.searchParams.get('type'))?u.searchParams.get('type'):'op';
 const [currentUser,{settings:privacy,revision}]=await Promise.all([session(request,env,false),leaderboardPrivacy(env)]);
 const period={...leaderboardPeriod136(type,nowMs),privacy,revision};
 const {schedule}=period;
 const lbHeaders={'Cache-Control':'private, no-store, no-cache, must-revalidate','Vary':'Cookie'};

 async function lbEqMap(snap){
  if(typeof isActivityEconomyEnabled!=='function'||!isActivityEconomyEnabled(env)||typeof hydrateEquippedCollectibles!=='function')return null;
  const visible=(snap?.entries||[]).filter(e=>leaderboardBoardMode(privacy.get(e.userId),type)!=='off');
  const ids=visible.filter((e,i)=>(i<100||e.userId===currentUser?.id)&&leaderboardBoardMode(privacy.get(e.userId),type)==='public')
   .map(e=>e.userId).filter(Boolean);
  return ids.length?await hydrateEquippedCollectibles(ids,env).catch(()=>null):null;
 }

 if(type==='character'){
  const snapRes=await getLeaderboardCache136(env,period,'character-full',()=>characterLeaderboard130(env,period,ctx),ctx);
  const snap=snapRes.data,board=publishedLeaderboard(snap,type,currentUser,privacy,await lbEqMap(snap));
  const myStatus=board.myStatus||(currentUser
   ?((snap.duplicateUserIds||[]).includes(currentUser.id)?{status:'duplicate_source',message:LB_DUPLICATE_MESSAGE153}:{status:'unranked',message:'暂无可上榜的装备角色等级。完整同步国服角色资料后将于下一个整点计入。'})
   :{status:'guest',message:'登录并同步含装备角色等级的成绩，即可查看自己的排名。'});
  return json({type,...schedule,refreshedAt:snap.refreshedAt,cacheHit:snapRes.hit,totalEligible:board.totalEligible,rows:board.rows,myStatus},200,lbHeaders);
 }

 if(type==='op'||type==='rating'){
  const sort=type==='op'&&u.searchParams.get('sort')==='pct'?'pct':'op';
  const snapRes=await getPlayerLeaderboardSnapshot281(env,period,type,sort,ctx);
  const snap=snapRes.data;
  const board=publishedLeaderboard(snap,type,currentUser,privacy,await lbEqMap(snap));
  let {myStatus}=board;
  if(!currentUser){
   myStatus={status:'guest',message:'登录账号并绑定落雪或水鱼数据源后，即可在此查看你的全站排名'};
  }else if(!myStatus){
   const st=snap.statusByUserId?.[currentUser.id];
   if(st?.status==='unbound'){
    myStatus={status:'unbound',message:'你的账号尚未绑定成绩数据源，绑定落雪或水鱼后即可参与排行'};
   }else if(st?.status==='duplicate_source'){
    myStatus={status:'duplicate_source',message:LB_DUPLICATE_MESSAGE153};
   }else if(st?.status==='ineligible_provider'){
    myStatus={status:'ineligible_provider',message:`${type==='op'?'OP':'Rating'} 榜只收录国服的落雪、水鱼与直连成绩，可查看单曲榜。`};
   }else if(st?.status==='ineligible_partial'){
    myStatus={status:'ineligible_partial',message:`当前成绩尚未同步完整，暂未计入 ${type==='op'?'OP':'Rating'} 榜。`};
   }else if(st?.status==='unranked'){
    myStatus={status:'unranked',message:'当前暂无有效的国服成绩'};
   }else{
    myStatus={status:'pending_refresh',message:'排行榜每小时整点刷新。新注册或变更数据源后，将于下一轮刷新时计入。'};
   }
  }
  return json({
   type,
   ...(type==='op'?{sort}:{}),
   scope:'',
   ...schedule,
   refreshedAt:snap.refreshedAt,
   cacheHit:snapRes.hit,
   totalEligible:board.totalEligible,
   rows:board.rows,
   myStatus
  },200,lbHeaders);
 }

 // type === 'song'
 const songIndex=await getLeaderboardSongIndex107(env);
 const requestedSong=u.searchParams.get('songId');
 let songId=requestedSong?.trim()?Number(requestedSong):NaN;
 if(!Number.isSafeInteger(songId)||!songIndex.has(songId)){
  songId=songIndex.has(2652)?2652:(songIndex.has(76)?76:songIndex.keys().next().value);
 }
 const songMeta=songIndex.get(songId);
 const availDiffs=songMeta?.difficulties?.map(d=>d.difficulty)||[3];
 let difficulty=u.searchParams.has('difficulty')?Number(u.searchParams.get('difficulty')):3;
 if(!availDiffs.includes(difficulty))difficulty=availDiffs.includes(3)?3:availDiffs[availDiffs.length-1];
 const diffInfo=songMeta?.difficulties?.find(d=>d.difficulty===difficulty)||{difficulty,level:'?',constant:null};

 const snapRes=await getLeaderboardCache136(env,period,`song:${songId}:${difficulty}`,async()=>{
  scheduleLeaderboardBackfill108(env,ctx,true);
  const [roster,chartQuery,importQuery]=await Promise.all([
   getLeaderboardRoster136(env,period,true,ctx),
   env.DB.prepare('SELECT source_id,score,lamp FROM leaderboard_charts107 WHERE song_id=? AND difficulty=?').bind(songId,difficulty).all().catch(()=>({results:[]})),
   // Files that only added history have no source of their own. Their best scores take part like any other file.
   env.DB.prepare("SELECT * FROM (SELECT user_id,provider,server,json_extract(bests,?) AS best FROM play_imports WHERE kind='file' AND source_id IS NULL) WHERE best IS NOT NULL").bind(`$."${songId}:${difficulty}"`).all().catch(()=>({results:[]}))
  ]);
  // Song candidates can include private cards, file imports and partial syncs.
  const chartRows=chartQuery.results||[],chartNotes=typeof lookupChartNoteCount127==='function'?lookupChartNoteCount127(songId,difficulty):null;
  const validChartBySourceId=new Map(),importsByUser=new Map();
  const lampOrderMap={alljusticecritical:3,alljustice:2,fullcombo:1};
  for(const [i,row] of (importQuery.results||[]).entries()){
   const [score,fc]=JSON.parse(row.best),source_id='import:'+i;
   chartRows.push({source_id,score,lamp:[null,'fullcombo','alljustice','alljusticecritical'][fc]});
   if(!importsByUser.has(row.user_id))importsByUser.set(row.user_id,[]);
   importsByUser.get(row.user_id).push({sourceId:source_id,provider:row.provider,server:row.server,file:true});
  }
  for(const cr of chartRows){
   const sc=Number(cr.score);
   if(!Number.isInteger(sc)||sc<0||sc>1010000)continue;
   if(typeof isImpossibleVoidScore127==='function'&&isImpossibleVoidScore127(sc,chartNotes))continue;
   const rawLamp=sc===1010000?'alljusticecritical':(['fullcombo','alljustice','alljusticecritical'].includes(cr.lamp)?cr.lamp:'');
   const lamp=(rawLamp==='alljustice'&&sc<1000000)||(rawLamp==='fullcombo'&&sc<500000)||(rawLamp==='alljusticecritical'&&sc!==1010000)?'':rawLamp;
   const lampOrder=lampOrderMap[lamp]||0;
   validChartBySourceId.set(cr.source_id,{sc,lampOrder,rankKey:sc*4+lampOrder});
  }
  const songGroups=Array.isArray(roster.songCandidates)?roster.songCandidates:(roster.activeList||[]).map(e=>[e]);
  const entries=[];
  const isFile=c=>c.file||isFileImportProvider(c.provider);
  for(const group of songGroups){
   const own=group[0],best=privacy.get(own?.userId)?.bestAcrossSources;
   const cands=[...group,...(importsByUser.get(own?.userId)||[]).map(item=>({...own,...item}))];
   let winner=null;
   for(const act of cands){
    const hit=validChartBySourceId.get(act.sourceId);
    if(!hit)continue;
    if(!winner){
     winner={...act,score:hit.sc,lampOrder:hit.lampOrder,rankKey:hit.rankKey};
     if(!best&&!cands.some(isFile))break;
     continue;
    }
    if((best||isFile(act))&&hit.rankKey>winner.rankKey){
     winner={...act,score:hit.sc,lampOrder:hit.lampOrder,rankKey:hit.rankKey};
    }
   }
   if(winner)entries.push(winner);
  }
  entries.sort((a,b)=>(b.score-a.score)||(b.lampOrder-a.lampOrder)||(a.syncedAt-b.syncedAt)||String(a.userId).localeCompare(String(b.userId)));
  const ranked=entries.map(e=>({
   userId:e.userId,
   rankKey:e.rankKey,
   name:e.name,
   avatar:e.avatar,
   board:e.board,
   sourceOrigin:e.provider,
   ...(isFile(e)?{sourceFile:true,sourceServer:e.server||null}:{}),
   trophy:e.trophy,
   trophyColor:e.trophyColor,
   level:e.level,
   rebornCount:e.rebornCount,
   score:e.score
  }));
  const songBoundUserIds=songGroups.map(cands=>cands[0]?.userId).filter(Boolean);
  const songDupUserIds=Array.isArray(roster.songDuplicateUserIds)?roster.songDuplicateUserIds:roster.duplicateUserIds;
  return {refreshedAt:period.startAt,entries:ranked,duplicateUserIds:songDupUserIds,unboundUserIds:roster.unboundUserIds,boundUserIds:songBoundUserIds};
 },ctx);
 const snap=snapRes.data;
 const board=publishedLeaderboard(snap,type,currentUser,privacy,await lbEqMap(snap));
 let {myStatus}=board;
 if(!currentUser){
  myStatus={status:'guest',message:'登录账号后即可查看你在该谱面的个人排名'};
 }else if(!myStatus){
  if((snap.unboundUserIds||[]).includes(currentUser.id))myStatus={status:'unbound',message:'你的账号尚无成绩档案，导入或同步后即可参与单曲排行'};
  else if((snap.duplicateUserIds||[]).includes(currentUser.id))myStatus={status:'duplicate_source',message:LB_DUPLICATE_MESSAGE153};
  else if((snap.boundUserIds||[]).includes(currentUser.id))myStatus={status:'unplayed',message:'该谱面暂无你的成绩'};
  else myStatus={status:'pending_refresh',message:`单曲榜每日 ${schedule.refreshTime} 更新成绩`};
 }
 return json({
  type:'song',
  song:songMeta,
  difficulty,
  diffInfo,
  scope:'',
  ...schedule,
  refreshedAt:snap.refreshedAt,
  cacheHit:snapRes.hit,
  totalEligible:board.totalEligible,
  rows:board.rows,
  myStatus
 },200,lbHeaders);
}
export async function refreshScheduledLeaderboards136(env,scheduledAt=Date.now(),nowMs=Date.now()){
 await reconcileStaleDuplicateSamples153(env).catch(()=>{});
 const results=[];
 const url=new URL('https://leaderboard.internal/api/leaderboard');
 const boards=['op','op-pct','rating','character'];
 const scheduledSong=leaderboardPeriod136('song',scheduledAt);
 if(scheduledAt-scheduledSong.startAt<LEADERBOARD_HOUR_MS&&scheduledSong.periodKey===leaderboardPeriod136('song',nowMs).periodKey)boards.push('song');
 for(const type of boards){
  url.searchParams.set('type',type==='op-pct'?'op':type);
  if(type==='op-pct')url.searchParams.set('sort','pct');else url.searchParams.delete('sort');
  // Await snapshot persistence so the next request can use the warmed cache.
  const response=await handleLeaderboardAPI107(new Request(url),env,url,null,nowMs);
  const {dayKey,refreshedAt,nextRefreshAt}=await response.json();
  results.push({type,dayKey,refreshedAt,nextRefreshAt});
 }
 return results;
}
// Native form POSTs need a non-opaque Origin; external destinations receive no referrer.
const security={'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'same-origin','Permissions-Policy':'camera=(),microphone=(),geolocation=()','Content-Security-Policy':"default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; worker-src 'self' blob:; media-src 'self' blob:; connect-src 'self' wss://deepchuni.xyz wss://*.workers.dev; base-uri 'self'; form-action 'self' https://auth.diving-fish.com https://maimai.lxns.net; object-src 'none'; frame-ancestors 'none'"};
// Public artwork only: share concurrent loads and keep successful images at the edge.
// SEGA's list supplies hashed filenames for the JP catalog, including MATE.
const jacketLoads=new Map();
const segaFirstJackets=new Set(JACKET_INDEX.segaFirst);
async function fetchJacket(id){
 const controller=new AbortController(),deadline=setTimeout(()=>controller.abort(),9000);
 const urls=['assets.lxns.net','assets2.lxns.net'].map(host=>'https://'+host+'/chunithm/jacket/'+id+'.png');
 const filename=JACKET_INDEX.files[id];
 if(filename){const sega='https://new.chunithm-net.com/chuni-mobile/html/mobile/img/'+filename;if(segaFirstJackets.has(id))urls.unshift(sega);else urls.push(sega);}
 const load=async url=>{const r=await fetch(url,{signal:controller.signal}),type=r.headers.get('Content-Type');if(!r.ok)throw {status:r.status};if(!type?.startsWith('image/')||Number(r.headers.get('Content-Length'))>2*1024*1024)throw {status:502};const body=await r.arrayBuffer();if(!body.byteLength||body.byteLength>2*1024*1024)throw {status:502};return {body,type};};
 const start=[],timers=[];
 const attempts=urls.map((url,i)=>new Promise((resolve,reject)=>{
  let started=false;
  start[i]=()=>{if(started)return;started=true;clearTimeout(timers[i]);load(url).then(resolve,e=>{if(!controller.signal.aborted)start[i+1]?.();reject(e)});};
  if(i)timers[i]=setTimeout(start[i],750*i);
 }));
 start[0]();
 try{return await Promise.any(attempts)}catch(e){return {status:e.errors?.every(x=>x.status===404)?404:502}}finally{clearTimeout(deadline);timers.forEach(clearTimeout);controller.abort()}
}
async function jacketResponse(request,id,ctx,env={}){
 // v223: Zero-overhead R2 jacket override when listed in catalog-data/manifest.json
 const r2OverrideKey=typeof getR2JacketOverride223==='function'?getR2JacketOverride223(id):null;
 if(r2OverrideKey&&env?.SOCIAL_IMAGES&&typeof env.SOCIAL_IMAGES.get==='function'){
  try{
   const r2j=await env.SOCIAL_IMAGES.get(r2OverrideKey.startsWith('catalog-data/')?r2OverrideKey:'catalog-data/jackets/'+r2OverrideKey);
   if(r2j){
    const bytes=typeof r2j.arrayBuffer==='function'?await r2j.arrayBuffer():r2j.body;
    const ctype=r2j.httpMetadata?.contentType||(r2OverrideKey.endsWith('.png')?'image/png':r2OverrideKey.endsWith('.jpg')?'image/jpeg':'image/webp');
    return new Response(request.method==='HEAD'?null:bytes,{headers:{...security,'Content-Type':ctype,'Cache-Control':'public, max-age=3600','X-Jacket-Source':'r2-catalog'}});
   }
  }catch{}
 }
 const thumbnail=typeof JACKET_THUMBS90==='object'?JACKET_THUMBS90.files?.[id]:null;
 if(thumbnail&&env.ASSETS&&/^[a-f0-9]{64}$/.test(thumbnail.asset)){
  const etag='"j90-'+thumbnail.asset+'"',headers={...security,'Cache-Control':'public, max-age=2592000, immutable','ETag':etag,'X-Jacket-Source':'bundled'};
  if((request.headers.get('If-None-Match')||'').split(',').some(tag=>tag.trim()==='*'||tag.trim().replace(/^W\//,'')===etag))return new Response(null,{status:304,headers});
  try{const asset=await env.ASSETS.fetch(new Request(new URL('/_jackets/'+thumbnail.asset+'.webp',request.url),{method:request.method==='HEAD'?'HEAD':'GET'}));if(asset.ok&&asset.headers.get('Content-Type')?.startsWith('image/')){const merged=new Headers(asset.headers);for(const[k,v]of Object.entries(headers))merged.set(k,v);merged.delete('Set-Cookie');return new Response(asset.body,{headers:merged});}}catch{}
 }
 const cache=globalThis.caches?.default,cacheKey=new Request(new URL('/jacket/'+id+'?cache=jacket-v2',request.url).href);
 if(cache){try{const hit=await cache.match(cacheKey);if(hit)return hit}catch{}}
 if(env?.SOCIAL_IMAGES){
  try{
   const obj=await env.SOCIAL_IMAGES.get('catalog-data/jackets/'+id+'.webp')||await env.SOCIAL_IMAGES.get('public-assets/jackets-id/'+id);
   if(obj){const bytes=await obj.arrayBuffer(),type=obj.httpMetadata?.contentType||'image/png',res=new Response(bytes,{headers:{...security,'Content-Type':type,'Cache-Control':'public, max-age=2592000, stale-while-revalidate=604800'}});if(cache&&ctx?.waitUntil)ctx.waitUntil(cache.put(cacheKey,res.clone()).catch(()=>{}));return res;}
  }catch{}
 }
 let pending=jacketLoads.get(id);if(!pending){pending=fetchJacket(id);jacketLoads.set(id,pending);pending.finally(()=>{if(jacketLoads.get(id)===pending)jacketLoads.delete(id)}).catch(()=>{})}
 const result=await pending;
 if(result.status)return new Response('Jacket unavailable',{status:result.status,headers:{...security,'Cache-Control':'no-store'}});
 if(env?.SOCIAL_IMAGES&&ctx?.waitUntil)ctx.waitUntil(env.SOCIAL_IMAGES.put('public-assets/jackets-id/'+id,result.body.slice(0),{httpMetadata:{contentType:result.type}}).catch(()=>{}));
 const response=new Response(result.body.slice(0),{headers:{...security,'Content-Type':result.type,'Cache-Control':'public, max-age=2592000, stale-while-revalidate=604800'}});
 if(cache){const save=cache.put(cacheKey,response.clone()).catch(()=>{});ctx.waitUntil(save)}
 return response;
}
const jacketManifest103=Object.fromEntries(Object.entries(typeof JACKET_THUMBS90==='object'?JACKET_THUMBS90.files||{}:{}).filter(([,v])=>/^[a-f0-9]{64}$/.test(v.asset)).map(([id,v])=>[id,'/_jackets/'+v.asset+'.webp']));
const serializedEtagCache139=new Map();
// Serialized body with an ETag taken from its content: after a release that leaves the data unchanged, clients get a
// 304 instead of downloading it again. `ref` tells whether the entry is still current.
async function serializedBody139(key,ref,data=()=>ref){
 let body=serializedEtagCache139.get(key);
 if(!body||body.ref!==ref){
  const text=JSON.stringify(data());
  body={ref,text,etag:'"'+(await hash(text)).slice(0,32)+'"'};
  if(serializedEtagCache139.size>48)serializedEtagCache139.clear();
  serializedEtagCache139.set(key,body);
 }
 return body;
}
function etagMatches139(request,etag){return Boolean(etag)&&(request.headers.get('If-None-Match')||'').split(',').some(t=>t.trim()==='*'||t.trim().replace(/^W\//,'')===etag.replace(/^W\//,''));}
function edgeHit139(request,hit){
 const etag=hit.headers.get('ETag')||'';
 return etagMatches139(request,etag)?new Response(null,{status:304,headers:{...security,'ETag':etag,'Cache-Control':hit.headers.get('Cache-Control')||'no-cache'}}):hit;
}
// ============================================================================
// v199: Rival 1v1 Head-to-Head Compare + Opt-In Public Showcase (/u/{handle})
// ============================================================================
const SHOWCASE_HANDLE_RE199=/^[a-z0-9][a-z0-9_-]{2,23}$/;
const SHOWCASE_RESERVED199=new Set(['admin','api','login','logout','qq-bot','healthz','u','user','users','deepchuni','guest','demo','settings','rivals','showcase','about','help','status']);
function escHtml199(s){
 return String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}
function parsePinned199(raw){
 try{
  const arr=JSON.parse(raw||'[]');
  if(!Array.isArray(arr))return [];
  const out=[],seen=new Set();
  for(const item of arr){
   const id=Number(item?.id),li=Number(item?.level_index??item?.difficulty);
   if(!Number.isSafeInteger(id)||id<1||!Number.isInteger(li)||li<0||li>4)continue;
   const k=id+':'+li;
   if(seen.has(k))continue;
   seen.add(k);
   out.push({id,level_index:li,note:String(item?.note||'').replace(/[\r\n\t]+/g,' ').trim().slice(0,40)});
   if(out.length>=3)break;
  }
  return out;
 }catch{return [];}
}
function scoreRankLabel199(score){return Number.isInteger(score)?gradeLabel(score):'—';}
async function handleShowcaseAndRivals199(request,env,u){
 const path=u.pathname,method=request.method;
 // 1. Public Read-Only SSR Showcase: GET /u/:handle
 const uMatch=path.match(/^\/u\/([a-zA-Z0-9_-]{2,32})\/?$/);
 if(uMatch&&['GET','HEAD'].includes(method)){
  const handle=uMatch[1].toLowerCase();
  const notFoundHtml=()=>{
   const body=`<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>未找到公开个人展柜 · DeepChuni</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;font-family:system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;background:#0f172a;color:#f1f5f9;padding:24px}main{max-width:460px;background:#1e293b;border:1px solid rgba(148,163,184,.25);border-radius:20px;padding:28px;text-align:center}h1{margin:0 0 10px;font-size:22px}p{margin:0 0 18px;color:#94a3b8;line-height:1.6;font-size:14px}a{display:inline-block;padding:10px 18px;border-radius:999px;background:#f59e0b;color:#0f172a;font-weight:800;text-decoration:none}</style></head><body><main><h1>该公开个人展柜未开启或不存在</h1><p>DeepChuni 默认保护玩家隐私：仅当本人主动在「工具箱 → 公开个人展柜」中开启公开链接后，此页面才对外可见。</p><a href="/">返回 DeepChuni 查分台</a></main></body></html>`;
   return new Response(method==='HEAD'?null:body,{status:404,headers:{...security,'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
  };
  if(!env.DB||!SHOWCASE_HANDLE_RE199.test(handle))return notFoundHtml();
  const sc=await env.DB.prepare('SELECT s.user_id,s.handle,s.showcase_enabled,s.rival_enabled,s.bio,s.pinned_json,s.updated_at,u.username,u.display_name FROM user_showcase199 s JOIN users u ON u.id=s.user_id WHERE s.handle=?').bind(handle).first().catch(()=>null);
  if(!sc||Number(sc.showcase_enabled)!==1)return notFoundHtml();
  const player=await homeProfile(env,sc.user_id).catch(()=>null);
  const region=player?.site.base||'cn',version=qqSiteVersion(player?.site,region);
  const catalog=await queryCatalogFor(region,version,env);
  const charts=qq132Charts(catalog.songs||[]);
  const scope=ratingScope(region,version);
  const pRows=player?qq132PlayerRows(charts,player,scope.version):[];
  const metrics=player?qq199ComputePlayerMetrics(pRows,scope):{rating:0,op:0,maxOp:0,opPct:0,bests:[],new_bests:[],playedCount:0};
  const rowMap=new Map(pRows.map(r=>[chartKey(r),r]));
  const pinnedSpecs=parsePinned199(sc.pinned_json);
  const pinnedRows=pinnedSpecs.map(p=>{
   const r=rowMap.get(`${p.id}:${p.level_index}`);
   return r?{...r,pinNote:p.note}:null;
  }).filter(Boolean);
  const top10=[...(metrics.bests||[]),...(metrics.new_bests||[])]
   .sort((a,b)=>(b.rating||0)-(a.rating||0)||(b.score||0)-(a.score||0))
   .slice(0,10);
  const playerName=String(player?.data?.player?.name||sc.display_name||sc.username||handle).slice(0,32);
  const bio=String(sc.bio||'').trim();
  const origin=(env.PUBLIC_ORIGIN||u.origin||'https://deepchuni.xyz').replace(/\/$/,'');
  const pageUrl=`${origin}/u/${encodeURIComponent(handle)}`;
  const rtStr=fixed(metrics.rating,2);
  const opStr=qq199OpFmt(metrics.op,2);
  const pctStr=qq199OpFmt(metrics.opPct,2);
  const ogTitle=`${playerName} · Rating ${rtStr} · DeepChuni 公开成绩展柜`;
  const ogDesc=`玩家 OP ${opStr} (${pctStr}%) · 已游玩 ${metrics.playedCount} 谱${bio?' · '+bio:''} — 由 DeepChuni 生成`;
  const diffNames=['BAS','ADV','EXP','MAS','ULT'];
  const diffCols=['#22c55e','#f59e0b','#ef4444','#a855f7','#1e293b'];
  const lampText=l=>l==='alljusticecritical'?'AJC':l==='alljustice'?'AJ':l==='fullcombo'?'FC':'';
  const pinnedHtml=pinnedRows.length?pinnedRows.map(r=>`
    <article class="pin-card">
     <img class="pin-jacket" src="/jacket/${r.id}" alt="${escHtml199(r.title)}" width="64" height="64" loading="lazy">
     <div class="pin-body">
      <div class="pin-top"><span class="diff-pill" style="--dc:${diffCols[r.level_index]||'#a855f7'}">${diffNames[r.level_index]||'MAS'} ${Number.isFinite(r.constant)?r.constant.toFixed(1):escHtml199(r.level)}</span>${lampText(r.lamp)?`<span class="lamp-pill">${lampText(r.lamp)}</span>`:''}</div>
      <h3>${escHtml199(r.title)}</h3>
      <div class="pin-score"><strong>${Number.isInteger(r.score)?r.score.toLocaleString('en-US'):'未游玩'}</strong><span>${scoreRankLabel199(r.score)}${Number.isFinite(r.rating)?' · RT '+fixed(r.rating,2):''}</span></div>
      ${r.pinNote?`<p class="pin-note">${escHtml199(r.pinNote)}</p>`:''}
     </div>
    </article>`).join(''):'<p class="empty-tip">玩家暂未置顶代表作，下方展示当前最高 Rating 构成曲目。</p>';
  const tableRows=top10.length?top10.map((r,idx)=>`
    <tr>
     <td class="num">${idx+1}</td>
     <td><div class="song-cell"><img src="/jacket/${r.id}" alt="" width="34" height="34" loading="lazy"><span>${escHtml199(r.title)}</span></div></td>
     <td><span class="diff-pill" style="--dc:${diffCols[r.level_index]||'#a855f7'}">${diffNames[r.level_index]||'MAS'}</span></td>
     <td class="num">${Number.isFinite(r.constant)?r.constant.toFixed(1):escHtml199(r.level)}</td>
     <td class="num strong">${Number.isInteger(r.score)?r.score.toLocaleString('en-US'):'—'}</td>
     <td class="num">${scoreRankLabel199(r.score)}${lampText(r.lamp)?' · '+lampText(r.lamp):''}</td>
     <td class="num strong">${Number.isFinite(r.rating)?fixed(r.rating,2):'—'}</td>
    </tr>`).join(''):'<tr><td colspan="7" class="empty-tip">暂无已同步成绩</td></tr>';
  const html=`<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escHtml199(playerName)} · DeepChuni 公开成绩展柜</title>
<meta name="description" content="${escHtml199(ogDesc)}">
<meta property="og:type" content="profile">
<meta property="og:site_name" content="DeepChuni">
<meta property="og:title" content="${escHtml199(ogTitle)}">
<meta property="og:description" content="${escHtml199(ogDesc)}">
<meta property="og:url" content="${escHtml199(pageUrl)}">
<meta property="og:image" content="${escHtml199(origin)}/favicon-512.png">
<meta name="twitter:card" content="summary">
<link rel="icon" href="/favicon.png">
<style>
*{box-sizing:border-box}
body{margin:0;font-family:system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;background:radial-gradient(circle at top right,#1e293b 0%,#0f172a 55%,#090d1a 100%);color:#f1f5f9;min-height:100vh}
.wrap{max-width:960px;margin:0 auto;padding:24px 16px 48px}
header.hero{background:rgba(15,23,42,.88);border:1px solid rgba(148,163,184,.24);border-radius:22px;padding:22px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:18px;box-shadow:0 18px 42px rgba(2,6,23,.45)}
.brand-row{display:flex;align-items:center;gap:10px;margin-bottom:8px;flex-wrap:wrap}
.tag{display:inline-flex;align-items:center;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:800;background:rgba(56,189,248,.16);color:#7dd3fc;border:1px solid rgba(56,189,248,.35)}
.tag.rival{background:rgba(245,158,11,.16);color:#fcd34d;border-color:rgba(245,158,11,.38)}
h1{margin:0;font-size:clamp(24px,4vw,32px);letter-spacing:-.02em}
.handle{color:#94a3b8;font-size:14px;font-weight:700;margin-top:4px}
.bio{margin:10px 0 0;color:#cbd5e1;font-size:14px;line-height:1.55;max-width:560px}
.kpis{display:grid;grid-template-columns:repeat(3,minmax(108px,1fr));gap:10px;width:min(100%,420px)}
.kpi{background:rgba(30,41,59,.82);border:1px solid rgba(148,163,184,.2);border-radius:14px;padding:12px 14px}
.kpi small{display:block;font-size:11px;color:#94a3b8;font-weight:700}
.kpi strong{display:block;font-size:21px;font-weight:900;font-variant-numeric:tabular-nums;margin-top:3px;color:#f8fafc}
.kpi em{display:block;font-style:normal;font-size:11px;color:#38bdf8;font-weight:700;margin-top:2px}
section{margin-top:22px;background:rgba(15,23,42,.82);border:1px solid rgba(148,163,184,.2);border-radius:20px;padding:20px}
section h2{margin:0 0 14px;font-size:17px;font-weight:900;display:flex;align-items:center;justify-content:space-between;gap:10px}
.pin-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px}
.pin-card{display:flex;gap:12px;align-items:flex-start;background:rgba(30,41,59,.78);border:1px solid rgba(148,163,184,.22);border-radius:14px;padding:12px}
.pin-jacket{width:64px;height:64px;border-radius:10px;object-fit:cover;flex:0 0 64px;background:#0f172a}
.pin-body{min-width:0;flex:1}
.pin-top{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:5px}
.pin-card h3{margin:0;font-size:14.5px;line-height:1.3;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pin-score{display:flex;gap:8px;align-items:baseline;margin-top:6px;font-variant-numeric:tabular-nums}
.pin-score strong{font-size:16px;color:#fde68a}
.pin-score span{font-size:12px;color:#94a3b8;font-weight:700}
.pin-note{margin:6px 0 0;font-size:12px;color:#cbd5e1}
.diff-pill{display:inline-flex;padding:2px 8px;border-radius:6px;font-size:11px;font-weight:900;color:#fff;background:var(--dc,#a855f7)}
.lamp-pill{display:inline-flex;padding:2px 7px;border-radius:6px;font-size:11px;font-weight:900;background:rgba(250,204,21,.2);color:#fde047;border:1px solid rgba(250,204,21,.45)}
.table-wrap{overflow-x:auto}
table{width:100%;border-collapse:collapse;font-size:13.5px}
caption{text-align:left;font-size:12px;color:#94a3b8;margin-bottom:10px}
th,td{padding:10px 8px;border-bottom:1px solid rgba(148,163,184,.14);text-align:left}
th{font-size:12px;color:#94a3b8;font-weight:800;white-space:nowrap}
td.num,th.num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
td.strong{font-weight:900;color:#f8fafc}
.song-cell{display:flex;align-items:center;gap:10px;min-width:160px}
.song-cell img{width:34px;height:34px;border-radius:7px;object-fit:cover;flex:0 0 34px;background:#0f172a}
.empty-tip{color:#94a3b8;font-size:13px;margin:4px 0}
footer{margin-top:26px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;color:#94a3b8;font-size:12px}
footer a.cta{display:inline-flex;padding:9px 16px;border-radius:999px;background:#f59e0b;color:#0f172a;font-weight:900;text-decoration:none}
@media (max-width:640px){.kpis{grid-template-columns:repeat(3,minmax(0,1fr));width:100%}.kpi strong{font-size:17px}th,td{padding:8px 5px;font-size:12px}.song-cell{min-width:110px;gap:6px}.song-cell img{width:28px;height:28px;flex-basis:28px}}
</style>
</head>
<body>
<div class="wrap">
 <header class="hero">
  <div>
   <div class="brand-row">
    <span class="tag">DEEPCHUNI · 公开成绩展柜</span>
    ${Number(sc.rival_enabled)===1?`<span class="tag rival">⚔️ 开放劲敌 1v1 对比 · ${escHtml199(handle)}</span>`:''}
   </div>
   <h1>${escHtml199(playerName)}</h1>
   <div class="handle">@${escHtml199(handle)} · ${escHtml199(qqScopeName(region,version))}</div>
   ${bio?`<p class="bio">${escHtml199(bio)}</p>`:''}
  </div>
  <div class="kpis">
   <div class="kpi"><small>${escHtml199(parseLibraryRegion164(region).label)} Rating</small><strong>${rtStr}</strong><em>${version<23000?'B30':'B30+N20'}</em></div>
   <div class="kpi"><small>玩家 OP</small><strong>${opStr}</strong><em>${pctStr}%</em></div>
   <div class="kpi"><small>已游玩谱面</small><strong>${metrics.playedCount}</strong><em>公开只读</em></div>
  </div>
 </header>
 <main>
  <section aria-labelledby="pinnedHeading199">
   <h2 id="pinnedHeading199"><span>生涯代表作（置顶精选）</span><span class="handle">${pinnedRows.length} / 3</span></h2>
   <div class="pin-grid">${pinnedHtml}</div>
  </section>
  <section aria-labelledby="top10Heading199">
   <h2 id="top10Heading199"><span>B50 高光 Top 10</span><span class="handle">按单曲 Rating 降序</span></h2>
   <div class="table-wrap">
    <table>
     <caption>${escHtml199(playerName)} 最高的 10 首代表谱面</caption>
     <thead><tr><th scope="col" class="num">#</th><th scope="col">曲目</th><th scope="col">难度</th><th scope="col" class="num">定数</th><th scope="col" class="num">最高分</th><th scope="col" class="num">评级</th><th scope="col" class="num">Rating</th></tr></thead>
     <tbody>${tableRows}</tbody>
    </table>
   </div>
  </section>
 </main>
 <footer>
  <span>DeepChuni 为非官方第三方 CHUNITHM 成绩记录工具，与 SEGA 无隶属关系。仅展示玩家主动公开的数据。</span>
  <a class="cta" href="/">进入 DeepChuni 查分台</a>
 </footer>
</div>
</body>
</html>`;
  return new Response(method==='HEAD'?null:html,{status:200,headers:{...security,'Content-Type':'text/html; charset=utf-8','Cache-Control':'public, max-age=60'}});
 }

 // 2. Authenticated Showcase Settings: GET/PUT /api/showcase/settings
 if(path==='/api/showcase/settings'){
  const user=await session(request,env);
  if(method==='GET'){
   const row=await env.DB.prepare('SELECT handle,showcase_enabled,rival_enabled,bio,pinned_json,updated_at FROM user_showcase199 WHERE user_id=?').bind(user.id).first().catch(()=>null);
   return json({
    settings:{
     handle:row?.handle||'',
     showcaseEnabled:Boolean(row?.showcase_enabled),
     rivalEnabled:Boolean(row?.rival_enabled),
     bio:row?.bio||'',
     pinnedCharts:parsePinned199(row?.pinned_json),
     updatedAt:row?.updated_at||null
    },
    username:user.username,
    displayName:user.display_name||user.username
   },200,{'Cache-Control':'no-store'});
  }
  if(method==='PUT'){
   const b=await body(request,16384);
   const rawHandle=String(b.handle??'').trim().toLowerCase().replace(/^@+/,'');
   const showcaseEnabled=Boolean(b.showcaseEnabled);
   const rivalEnabled=Boolean(b.rivalEnabled);
   if(rawHandle){
    if(!SHOWCASE_HANDLE_RE199.test(rawHandle))throw new AppError('短链接名须为 3–24 位小写字母、数字、下划线或短横线，且以字母或数字开头');
    if(SHOWCASE_RESERVED199.has(rawHandle))throw new AppError('该短链接名为系统保留词，请更换一个');
    const clash=await env.DB.prepare('SELECT user_id FROM user_showcase199 WHERE handle=? AND user_id!=?').bind(rawHandle,user.id).first();
    if(clash)throw new AppError('该短链接名已被其他玩家使用，请换一个',409);
   }
   if(showcaseEnabled&&!rawHandle)throw new AppError('先设置短链名，才能公开展柜');
   const bio=String(b.bio??'').replace(/[\r\n\t]+/g,' ').trim().slice(0,120);
   const pinnedCharts=parsePinned199(JSON.stringify(Array.isArray(b.pinnedCharts)?b.pinnedCharts:[]));
   const now=Date.now();
   await env.DB.prepare(`INSERT INTO user_showcase199(user_id,handle,showcase_enabled,rival_enabled,bio,pinned_json,updated_at)
    VALUES(?,?,?,?,?,?,?)
    ON CONFLICT(user_id) DO UPDATE SET handle=excluded.handle,showcase_enabled=excluded.showcase_enabled,rival_enabled=excluded.rival_enabled,bio=excluded.bio,pinned_json=excluded.pinned_json,updated_at=excluded.updated_at`)
    .bind(user.id,rawHandle||null,showcaseEnabled?1:0,rivalEnabled?1:0,bio,JSON.stringify(pinnedCharts),now).run();
   return json({
    ok:true,
    settings:{handle:rawHandle,showcaseEnabled,rivalEnabled,bio,pinnedCharts,updatedAt:now}
   },200,{'Cache-Control':'no-store'});
  }
 }

 // 3. Authenticated Rival List & Bind: GET/POST /api/rivals
 if(path==='/api/rivals'){
  const user=await session(request,env);
  if(method==='GET'){
   const selfSc=await env.DB.prepare('SELECT handle,showcase_enabled,rival_enabled FROM user_showcase199 WHERE user_id=?').bind(user.id).first().catch(()=>null);
   const rows=(await env.DB.prepare(`SELECT r.rival_user_id,r.alias,r.created_at,u.username,u.display_name,s.handle,s.rival_enabled,s.showcase_enabled,
     (SELECT json_extract(payload,'$.player.name') FROM sources WHERE user_id=r.rival_user_id ORDER BY synced_at DESC LIMIT 1) AS player_name
     FROM user_rivals199 r
     JOIN users u ON u.id=r.rival_user_id
     LEFT JOIN user_showcase199 s ON s.user_id=r.rival_user_id
     WHERE r.user_id=? ORDER BY r.created_at DESC LIMIT 10`).bind(user.id).all()).results||[];
   return json({
    self:{handle:selfSc?.handle||'',showcaseEnabled:Boolean(selfSc?.showcase_enabled),rivalEnabled:Boolean(selfSc?.rival_enabled)},
    maxRivals:10,
    rivals:rows.map(r=>({
     userId:r.rival_user_id,
     alias:r.alias||'',
     name:r.player_name||r.display_name||r.username||'玩家',
     username:r.username,
     handle:r.handle||'',
     rivalEnabled:Boolean(r.rival_enabled),
     showcaseEnabled:Boolean(r.showcase_enabled),
     createdAt:r.created_at
    }))
   },200,{'Cache-Control':'no-store'});
  }
  if(method==='POST'){
   const b=await body(request,4096);
   const rawTarget=String(b.target||'').trim().replace(/^@+/,'');
   const alias=String(b.alias||'').replace(/[\r\n\t]+/g,' ').trim().slice(0,24);
   if(!rawTarget||rawTarget.length<2||rawTarget.length>40)throw new AppError('请输入对方的专属短链名或 DeepChuni 用户名');
   const lower=rawTarget.toLowerCase();
   let targetUser=await env.DB.prepare('SELECT u.id,u.username,u.display_name,s.handle,s.rival_enabled,s.showcase_enabled FROM user_showcase199 s JOIN users u ON u.id=s.user_id WHERE s.handle=?').bind(lower).first();
   if(!targetUser){
    targetUser=await env.DB.prepare('SELECT u.id,u.username,u.display_name,s.handle,s.rival_enabled,s.showcase_enabled FROM users u LEFT JOIN user_showcase199 s ON s.user_id=u.id WHERE LOWER(u.username)=?').bind(lower).first();
   }
   if(!targetUser)throw new AppError('未找到该玩家，请核对专属短链名或用户名',404);
   if(String(targetUser.id)===String(user.id))throw new AppError('不能将自己添加为劲敌哦');
   if(Number(targetUser.rival_enabled)!==1){
    throw new AppError('对方还没有允许别人把 TA 加为劲敌。请让对方在「账号中心 → 隐私设置」里打开',403);
   }
   const existing=await env.DB.prepare('SELECT 1 FROM user_rivals199 WHERE user_id=? AND rival_user_id=?').bind(user.id,targetUser.id).first();
   if(!existing){
    const cntRow=await env.DB.prepare('SELECT COUNT(*) AS c FROM user_rivals199 WHERE user_id=?').bind(user.id).first();
    if(Number(cntRow?.c||0)>=10)throw new AppError('最多绑定 10 位劲敌，请先移除一位再添加');
   }
   const now=Date.now();
   await env.DB.prepare('INSERT INTO user_rivals199(user_id,rival_user_id,alias,created_at) VALUES(?,?,?,?) ON CONFLICT(user_id,rival_user_id) DO UPDATE SET alias=excluded.alias')
    .bind(user.id,targetUser.id,alias,now).run();
   const pNameRow=await env.DB.prepare("SELECT json_extract(payload,'$.player.name') AS player_name FROM sources WHERE user_id=? ORDER BY synced_at DESC LIMIT 1").bind(targetUser.id).first();
   return json({
    ok:true,
    rival:{
     userId:targetUser.id,
     alias,
     name:pNameRow?.player_name||targetUser.display_name||targetUser.username,
     username:targetUser.username,
     handle:targetUser.handle||'',
     rivalEnabled:true,
     showcaseEnabled:Boolean(targetUser.showcase_enabled),
     createdAt:now
    }
   },201,{'Cache-Control':'no-store'});
  }
 }

 // 4. DELETE /api/rivals/:rivalUserId
 const delMatch=path.match(/^\/api\/rivals\/([a-zA-Z0-9_-]{4,64})$/);
 if(delMatch&&method==='DELETE'){
  const user=await session(request,env);
  await env.DB.prepare('DELETE FROM user_rivals199 WHERE user_id=? AND rival_user_id=?').bind(user.id,delMatch[1]).run();
  return json({ok:true},200,{'Cache-Control':'no-store'});
 }

 // 5. GET /api/rivals/:rivalUserId/compare
 const cmpMatch=path.match(/^\/api\/rivals\/([a-zA-Z0-9_-]{4,64})\/compare$/);
 if(cmpMatch&&method==='GET'){
  const user=await session(request,env);
  const rivalUserId=cmpMatch[1];
  const rel=await env.DB.prepare('SELECT alias FROM user_rivals199 WHERE user_id=? AND rival_user_id=?').bind(user.id,rivalUserId).first();
  if(!rel)throw new AppError('尚未绑定该劲敌',404);
  const rvSc=await env.DB.prepare('SELECT handle,rival_enabled,showcase_enabled FROM user_showcase199 WHERE user_id=?').bind(rivalUserId).first();
  if(Number(rvSc?.rival_enabled)!==1)throw new AppError('对方已不允许别人把 TA 加为劲敌',403);
  const [mePlayer,rvPlayer]=await Promise.all([
   homeProfile(env,user.id),
   homeProfile(env,rivalUserId)
  ]);
  if(!mePlayer)throw new AppError('你尚未同步可用成绩，请先同步后再对比');
  if(!rvPlayer)throw new AppError('对方尚未同步可用成绩');
  const asked=u.searchParams.get('region'),region=['cn','jp','intl'].includes(asked)?asked:mePlayer.site.base;
  const version=normalizeSavedConstantVersion(u.searchParams.get('version'))||qqSiteVersion(mePlayer.site,region);
  const filterLevel=String(u.searchParams.get('level')||'').trim();
  const rawDiff=u.searchParams.get('diff');
  const filterDiff=rawDiff!==null&&rawDiff!==''&&/^[0-4]$/.test(rawDiff)?Number(rawDiff):null;
  const catalog=await queryCatalogFor(region,version,env);
  const charts=qq132Charts(catalog.songs||[]);
  const scope=ratingScope(region,version);
  const myRows=qq132PlayerRows(charts,mePlayer,scope.version);
  const rvRows=qq132PlayerRows(charts,rvPlayer,scope.version);
  const myMet=qq199ComputePlayerMetrics(myRows,scope);
  const rvMet=qq199ComputePlayerMetrics(rvRows,scope);
  const rvMap=new Map(rvRows.filter(r=>r.played&&Number.isInteger(r.score)).map(r=>[chartKey(r),r]));
  let wins=0,ties=0,losses=0,deltaSum=0;
  const allPairs=[],closeLosses=[],biggestWins=[];
  for(const mr of myRows){
   if(!mr.played||!Number.isInteger(mr.score))continue;
   if(filterLevel&&String(mr.level||'')!==filterLevel)continue;
   if(filterDiff!==null&&mr.level_index!==filterDiff)continue;
   const rr=rvMap.get(chartKey(mr));
   if(!rr)continue;
   const delta=mr.score-rr.score;
   deltaSum+=delta;
   const entry={
    id:mr.id,title:mr.title,level_index:mr.level_index,level:mr.level,
    constant:Number.isFinite(mr.constant)?mr.constant:null,
    myScore:mr.score,rivalScore:rr.score,delta,
    myLamp:mr.lamp||'',rivalLamp:rr.lamp||''
   };
   allPairs.push(entry);
   if(delta>0){wins++;biggestWins.push(entry);}
   else if(delta<0){losses++;closeLosses.push(entry);}
   else ties++;
  }
  closeLosses.sort((a,b)=>Math.abs(a.delta)-Math.abs(b.delta)||(b.constant||0)-(a.constant||0));
  biggestWins.sort((a,b)=>b.delta-a.delta);
  const pairs=allPairs.sort((a,b)=>Math.max(b.myScore,b.rivalScore)-Math.max(a.myScore,a.rivalScore)||(b.constant||0)-(a.constant||0)).slice(0,300);
  const total=wins+ties+losses;
  return json({
   scope:{region,version,label:qqScopeName(region,version),level:filterLevel||'',diff:filterDiff},
   me:{name:String(mePlayer.data?.player?.name||user.display_name||user.username||'我').slice(0,28),rating:Number(fixed(myMet.rating,2)),op:Number(qq199OpFmt(myMet.op,2)),opPct:Number(qq199OpFmt(myMet.opPct,2)),playedCount:myMet.playedCount},
   rival:{userId:rivalUserId,alias:rel.alias||'',handle:rvSc?.handle||'',showcaseEnabled:Boolean(rvSc?.showcase_enabled),name:String(rvPlayer.data?.player?.name||'对手').slice(0,28),rating:Number(fixed(rvMet.rating,2)),op:Number(qq199OpFmt(rvMet.op,2)),opPct:Number(qq199OpFmt(rvMet.opPct,2)),playedCount:rvMet.playedCount},
   summary:{total,wins,ties,losses,avgDelta:total?Math.round(deltaSum/total):0},
   pairs,
   closeLosses:closeLosses.slice(0,20),
   biggestWins:biggestWins.slice(0,10)
  },200,{'Cache-Control':'no-store'});
 }
 return null;
}

const PROFILE_CARD_CTX_PREFIX236='pcard236:';
const PROFILE_CARD_THEMES236=new Set(['xvx','mate','luminous','sun','new','paradiselost','crystal','amazon','star','air','origin','mystery']);
const PROFILE_CARD_BGS236=new Set(['board','theme','solid','grid','stripe','halo','split']);
const PROFILE_CARD_COLORS236=new Set(['','#171827','#ffffff','#d42444','#efb624','#2970d5','#18a172']);
const PROFILE_CARD_PART_CATS236=new Set(['battle','class','notes','balloon']);
function sanitizeProfileCard236(raw){
 if(!raw||typeof raw!=='object')throw new AppError('名片配置格式无效');
 const layout=raw.layout==='poster'?'poster':'banner';
 const maxW=layout==='poster'?1280:1600,maxH=layout==='poster'?720:360;
 const clamp=(v,def,lo,hi)=>Math.min(hi,Math.max(lo,Number.isFinite(Number(v))?Number(v):def));
 const rawApply=raw.applyTo&&typeof raw.applyTo==='object'?raw.applyTo:{};
 const applyTo={
  b50:Boolean(rawApply.b50),
  level:Boolean(rawApply.level),
  op:Boolean(rawApply.op),
  versionTrophy:Boolean(rawApply.versionTrophy),
  attendance:Boolean(rawApply.attendance)
 };
 const rawLayers=Array.isArray(raw.layers)?raw.layers:[];
 const layers=[];
 for(const item of rawLayers){
  if(!item||!['text','character','part'].includes(item.kind))continue;
  const kind=item.kind;
  const value=typeof item.value==='string'?item.value.trim().slice(0,160):'';
  if(!value)continue;
  if(kind==='character'&&!/^[\w-]{1,100}$/.test(value))continue;
  const variant=kind==='part'?String(item.variant||''):(item.variant==='portrait'?'portrait':'full');
  if(kind==='part'&&!PROFILE_CARD_PART_CATS236.has(variant))continue;
  layers.push({
   kind,
   value,
   variant,
   font:item.font==='serif'?'serif':'sans',
   color:PROFILE_CARD_COLORS236.has(item.color)?item.color:'',
   x:Math.round(clamp(item.x,maxW/2,-maxW,2*maxW)*10)/10,
   y:Math.round(clamp(item.y,maxH/2,-maxH,2*maxH)*10)/10,
   scale:Math.round(clamp(item.scale,1,0.25,4)*100)/100,
   angle:Math.round(clamp(item.angle,0,-180,180)),
   depth:item.depth==='back'?'back':'front'
  });
 }
 const card={
  v:236,
  layout,
  theme:PROFILE_CARD_THEMES236.has(raw.theme)?raw.theme:'xvx',
  background:PROFILE_CARD_BGS236.has(raw.background)?raw.background:'board',
  tint:/^#[a-f0-9]{6}$/i.test(raw.tint||'')?String(raw.tint):'#5551a8',
  name:typeof raw.name==='string'?raw.name.replace(/[\p{Cc}]/gu,'').slice(0,36):'',
  nameFont:raw.nameFont==='serif'?'serif':'sans',
  nameColor:PROFILE_CARD_COLORS236.has(raw.nameColor)?raw.nameColor:'',
  rating:raw.rating!=null&&raw.rating!==''&&Number.isFinite(Number(raw.rating))?Math.round(clamp(raw.rating,0,0,99.99)*100)/100:null,
  details:raw.details!==false,
  applyTo,
  layers,
  updatedAt:Date.now()
 };
 const serialized=JSON.stringify(card);
 if(encoder.encode(serialized).byteLength>524288)throw new AppError('名片配置超出大小限制',413);
 return card;
}
async function readUserProfileCard236(userId,env){
 if(!userId||!env?.DB)return null;
 try{
  const row=await env.DB.prepare('SELECT spec FROM qq_bot_contexts149 WHERE qq_id=?').bind(PROFILE_CARD_CTX_PREFIX236+userId).first();
  if(!row?.spec)return null;
  const parsed=JSON.parse(row.spec);
  return parsed&&typeof parsed==='object'?parsed:null;
 }catch{return null;}
}

async function readAppDocument(request,env){
 if(HTML)return HTML;
 const shell=await env.ASSETS?.fetch(new Request(new URL('/index.html',request.url)));
 if(!shell?.ok)throw new AppError('页面资源暂不可用',502,'APP_DOCUMENT_UNAVAILABLE');
 return shell.text();
}

async function handleFetch222(request,env={},ctx={waitUntil:()=>{}}){try{
 const u=new URL(request.url),path=u.pathname,method=request.method;
 if(path.startsWith('/motion/')&&['GET','HEAD'].includes(method)){
  const asset=path==='/motion/index.html'||path==='/motion/'?'/motion/workbench.txt':path;
  const ext=asset.split('.').pop();
  const types={txt:'text/html',css:'text/css',mjs:'text/javascript',json:'application/json'};
  if(!env.ASSETS||!/^\/motion\/(?:[\w-]+\/)*[\w-]+\.(?:txt|css|mjs|json)$/.test(asset))return new Response('Not found',{status:404});
  const r=await env.ASSETS.fetch(new Request(new URL(asset,u)));
  if(!r.ok)return new Response('Not found',{status:404});
  const immutable=/^\/motion\/bundle\/[a-f0-9]{64}\/(?:app|motion-worker|shared-[A-Z0-9]+)\.mjs$/.test(asset);
  return new Response(method==='HEAD'?null:r.body,{headers:{
   ...security,'X-Frame-Options':'SAMEORIGIN','Content-Type':types[ext]+'; charset=utf-8',
   // Only the isolated motion workbench imports digest-pinned local player
   // modules. Its media requests stay same-origin or in the local blob store.
   'Content-Security-Policy':"default-src 'self'; frame-ancestors 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; script-src 'self' blob:; worker-src 'self' blob:; connect-src 'self' blob:; media-src 'self' blob:; base-uri 'none'; object-src 'none'; form-action 'self'",
   'Cache-Control':immutable?'public, max-age=31536000, immutable':
    ext==='json'&&asset.startsWith('/motion/data/')?'public, max-age=1800':'no-cache'
  }});
 }
 const isQqImageDownload=path.startsWith('/api/qq-bot/constant-image/')
  ||path.startsWith('/api/qq-bot/help-image/')
  ||path.startsWith('/api/qq-bot/version-image/')
  ||path.startsWith('/api/qq-bot/image/');
 const needsLiveFitted=path==='/api/fitted-constants'
  ||(path.startsWith('/api/qq-bot/')&&!isQqImageDownload&&path!=='/api/qq-bot/connection')
  ||path==='/api/partner/v1/event'
  ||path.startsWith('/api/community/')
  ||path.startsWith('/api/catalog')
  ||path.startsWith('/api/public/')
  ||path==='/api/v1'||path.startsWith('/api/v1/')
  ||path.startsWith('/u/');
 let initMs255=0;
 const liveCatalog=async()=>typeof ensureLiveCatalogData223==='function'?ensureLiveCatalogData223(env,{ctx}):null;
 if(needsLiveFitted){
  const tInit0=typeof performance!=='undefined'&&typeof performance.now==='function'?performance.now():Date.now();
  await Promise.all([ensureLiveFittedConstants188(env),liveCatalog()]);
  initMs255=Math.round((typeof performance!=='undefined'&&typeof performance.now==='function'?performance.now():Date.now())-tInit0);
 }else if(path==='/'||path==='/index.html'){
  // The page itself uses none of this data: load it in the background for the API calls that follow.
  ctx?.waitUntil?.(ensureLiveFittedConstants188(env));
  liveCatalog();
 }else if(['/api/aliases','/api/courses','/api/maps','/api/deleted-songs','/api/pinyin','/api/profile-trophies'].includes(path)||path.startsWith('/api/chart/')||path.startsWith('/asset/')||path.startsWith('/jacket/')||path.startsWith('/api/internal/render-assets/')){
  await liveCatalog();
 }
 if(path.startsWith('/api/internal/render-')&&typeof handleRenderInternalRoutes==='function'){
  const renderInternalRes=await handleRenderInternalRoutes(request,env,path,method);
  if(renderInternalRes)return renderInternalRes;
 }
 if(path==='/api/qq-bot/webhook'&&method==='POST')return await qq132Webhook(request,env,ctx,null);
 if(path==='/api/partner/v1/status'&&method==='POST')return await qq242PartnerStatus(request,env,ctx);
 if(path==='/api/partner/v1/event'&&method==='POST')return await qq220PartnerEvent(request,env,ctx,initMs255);
 if((path==='/dev-authorize'||path==='/api/dev-handoff/exchange')&&typeof handleDevHandoffProdRoutes==='function'){
  const handoffRes=await handleDevHandoffProdRoutes(request,env,u,path,method);
  if(handoffRes)return handoffRes;
 }
 if((path.startsWith('/api/direct-sync/')||path==='/docs/direct-sync'||path==='/docs/direct-sync/'||path==='/direct-sync-docs'||path==='/docs/direct-sync.js')&&typeof handleDirectSyncRoutes224==='function'){
  const directRes=await handleDirectSyncRoutes224(request,path,method,env,ctx);
  if(directRes)return directRes;
 }
 if((path==='/api/annual/beacon'||path==='/api/annual/summary')&&typeof handleAnnualRoutes231==='function'){
  const annualRes=await handleAnnualRoutes231(request,env,u,ctx,path,method);
  if(annualRes)return annualRes;
 }
 if((path==='/api-docs'||path==='/api-docs/'||path==='/api-docs.js'||path==='/api/open-api/key'||path==='/api/v1'||path.startsWith('/api/v1/'))&&typeof handleOpenApiRoutes228==='function'){
  const openApiRes=await handleOpenApiRoutes228(request,env,u,ctx,path,method);
  if(openApiRes)return openApiRes;
 }
 if(path.startsWith('/api/qq-bot/webhook/')&&method==='POST'){
  let botPathToken='';
  try{botPathToken=decodeURIComponent(path.slice('/api/qq-bot/webhook/'.length));}catch{return json({ok:false},401,{'Cache-Control':'no-store'});}
  if(!/^[A-Za-z0-9_-]{1,64}\/?$/.test(botPathToken))return json({ok:false},401,{'Cache-Control':'no-store'});
  return await qq132Webhook(request,env,ctx,botPathToken);
 }
 if(path==='/api/qq-bot/connection'&&method==='GET'){
  const user=await session(request,env,false);
  if(!isBoundAdmin222(user,env)){
   return json({ok:false},404,{'Cache-Control':'no-store'});
  }
  const reqAppId=String(u.searchParams.get('appId')||'').trim()||null;
  const creds=typeof qqBotResolveCreds==='function'?qqBotResolveCreds(env,reqAppId):null;
  if(!creds)return json({ok:false,stage:'config',reason:'unknown_app_id'},404,{'Cache-Control':'no-store'});
  try{
   await qq132AccessToken(env,creds);
   if(!reqAppId)return json({ok:true,stage:'token'},200,{'Cache-Control':'no-store'});
   const configuredBots=typeof qqBotListCreds217==='function'?qqBotListCreds217(env).size:1;
   return json({ok:true,stage:'token',appIdTail:creds.appId.slice(-4),configuredBots},200,{'Cache-Control':'no-store'});
  }catch(error){
   return json({ok:false,stage:'token',reason:error instanceof QQ132ApiError?error.status:qq134ErrorKind(error)},502,{'Cache-Control':'no-store'});
  }
 }
 if(path==='/api/qq-bot/diag'&&method==='GET'){
  const providedDiag=String(request.headers.get('X-Diag-Token')||'');
  if(!env.QQ_BOT_DIAG_TOKEN||!providedDiag||!equal(providedDiag,String(env.QQ_BOT_DIAG_TOKEN)))return json({ok:false},404,{'Cache-Control':'no-store'});
  if(u.searchParams.get('render')){
   const spec={
    kind:u.searchParams.get('kind')||'constants',
    level:u.searchParams.get('level')||'13',
    region:u.searchParams.get('region')||'jp',
    version:Number(u.searchParams.get('version'))||(typeof defaultConstantVersion==='function'?defaultConstantVersion('jp'):25500),
    difficulty:u.searchParams.has('difficulty')?Number(u.searchParams.get('difficulty')):null,
    sourceId:u.searchParams.get('sourceId')||'',
    ...(u.searchParams.get('theme')?{theme:u.searchParams.get('theme')}:{}),
    ...(u.searchParams.get('group')==='1'?{group:true}:{}),
    ...(u.searchParams.get('songId')?{songId:Number(u.searchParams.get('songId'))}:{}),
    ...(u.searchParams.get('songVersion')?{songVersion:Number(u.searchParams.get('songVersion')),songVersionName:u.searchParams.get('songVersionName')||u.searchParams.get('songVersion')}:{}),
    ...(u.searchParams.get('nocache')==='1'?{bypassCache:true}:{})
   };
   return json(await qq149ProbeRender(env,spec),200,{'Cache-Control':'no-store'});
  }
  try{return json({ok:true,...await qq149Probe(env)},200,{'Cache-Control':'no-store'});}
  catch(error){return json({ok:false,reason:String(error?.message||error)},502,{'Cache-Control':'no-store'});}
 }
 if(path==='/api/qq-bot/render-data'&&method==='GET'){
  const spec=await qq149Verify(env,u.searchParams.get('t'));
  const payload=await qq232BuildRenderData(env,spec);
  return json(payload,200,{'Cache-Control':'no-store'});
 }
 const servePublicEdgeR2=async(r2Key,cacheCtl)=>{
  const edgeCache=method==='GET'?globalThis.caches?.default:null;
  const vParam=u.searchParams.get('v')||'';
  const edgeKey=edgeCache?new Request(new URL(`${path}?r2k=${encodeURIComponent(r2Key)}${vParam?'&v='+encodeURIComponent(vParam):''}`,u.origin).href):null;
  if(edgeCache&&edgeKey){try{const hit=await edgeCache.match(edgeKey);if(hit)return hit;}catch{}}
  const object=r2Key&&env.SOCIAL_IMAGES?await (method==='HEAD'?env.SOCIAL_IMAGES.head(r2Key):env.SOCIAL_IMAGES.get(r2Key)):null;
  if(!object)return json({error:'图片不存在'},404,{'Cache-Control':'no-store'});
  const type=object.httpMetadata?.contentType||'image/jpeg';
  const hdrs={...security,'Content-Type':type,'Cache-Control':cacheCtl};
  if(Number.isFinite(object.size))hdrs['Content-Length']=String(object.size);
  const res=new Response(method==='HEAD'?null:object.body,{headers:hdrs});
  if(edgeCache&&edgeKey&&ctx?.waitUntil)ctx.waitUntil(edgeCache.put(edgeKey,res.clone()).catch(()=>{}));
  return res;
 };
 if(path.startsWith('/api/qq-bot/constant-image/')&&['GET','HEAD'].includes(method)){
  const name=path.slice('/api/qq-bot/constant-image/'.length);
  const key=(QQ150_CONSTANT_FILE.test(name)||QQ209_FITTED_CONSTANT_FILE.test(name))?qq150ConstantKey(name):'';
  return await servePublicEdgeR2(key,'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400');
 }
 if(path.startsWith('/api/qq-bot/help-image/')&&['GET','HEAD'].includes(method)){
  const name=path.slice('/api/qq-bot/help-image/'.length);
  const key=QQ152_HELP_FILE.test(name)?qq152HelpKey(name):'';
  return await servePublicEdgeR2(key,'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400');
 }
 if(path.startsWith('/api/qq-bot/version-image/')&&['GET','HEAD'].includes(method)){
  const name=path.slice('/api/qq-bot/version-image/'.length);
  const key=QQ153_VERSION_FILE.test(name)?qq153VersionKey(name):'';
  return await servePublicEdgeR2(key,'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400');
 }
 if(/^\/api\/qq-bot\/image\/(?:(?:pub|usr)-)?[a-f0-9]{64}(?:\.(?:png|jpg))?$/.test(path)&&['GET','HEAD'].includes(method)){
  const name=path.split('/').pop(),stem=name.replace(/\.(?:png|jpg)$/,'');
  const isPublicImg=name.startsWith('pub-');
  const isPersonalImg=name.startsWith('usr-');
  if(isPublicImg){
   return await servePublicEdgeR2('qqbot/'+name,'public, max-age=86400, s-maxage=604800, immutable');
  }
  let object=env.SOCIAL_IMAGES?await env.SOCIAL_IMAGES.get('qqbot/'+name):null;
  if(!object&&env.SOCIAL_IMAGES)object=await env.SOCIAL_IMAGES.get('qqbot/'+stem+'.png')||await env.SOCIAL_IMAGES.get('qqbot/'+stem+'.jpg');
  if(!object)return json({error:'图片不存在'},404,{'Cache-Control':'no-store'});
  const type=object.httpMetadata?.contentType||(name.endsWith('.jpg')?'image/jpeg':'image/png');
  const headers=new Headers(security);headers.set('Content-Type',type);
  headers.set('Cache-Control',isPersonalImg?'private, max-age=300':'private, max-age=300');
  if(Number.isFinite(object.size))headers.set('Content-Length',String(object.size));
  return new Response(method==='HEAD'?null:object.body,{headers});
 }
 if(/^\/_jackets\/[a-f0-9]{64}\.webp$/.test(path)&&['GET','HEAD'].includes(method)&&env.ASSETS){const asset=await env.ASSETS.fetch(request),headers=new Headers(asset.headers);for(const[k,v]of Object.entries(security))headers.set(k,v);if(asset.ok)headers.set('Cache-Control','public, max-age=31536000, immutable');return new Response(method==='HEAD'?null:asset.body,{status:asset.status,headers});}
 if(/^\/api\/(?:admin\/console\/)?(?:challenges|collectibles|shop|currency)(?:\/|$)/.test(path)&&!isActivityEconomyEnabled(env))
  return json({error:'接口不存在',status:404,code:'NOT_FOUND'},404);
 if(/^\/api\/teams(?:\/|$)/.test(path)&&(typeof isTeamsEnabled!=='function'||!isTeamsEnabled(env)))
  return json({error:'接口不存在',status:404,code:'NOT_FOUND'},404);
 if(['POST','PUT','PATCH','DELETE'].includes(method))originGuard(request);
 if(path.startsWith('/api/motion-labels/'))return await motionLabelsAPI(request,env,u);
 if(path==='/qq-bot'&&['GET','POST'].includes(method))return await qq132BindingPage(request,env);
 if(path==='/qq-bot/client.js'&&['GET','HEAD'].includes(method))return qq154BindingClientJs(method);
 if(path==='/api/jackets/manifest'&&method==='GET')return json({version:103,files:jacketManifest103},200,{'Cache-Control':'public, max-age=86400, stale-while-revalidate=604800'});
 if(path==='/api/build'&&method==='GET')return json(typeof BUILD_INFO==='undefined'?{version:'v67'}:BUILD_INFO,200,{'Cache-Control':'no-store'});
 if(path==='/manifest.webmanifest'&&['GET','HEAD'].includes(method)){
  const manifestBody=JSON.stringify({
   name:'DeepChuni | 深度查分',
   short_name:'DeepChuni',
   description:'CHUNITHM 中二节奏国服/国际服/日服全功能查分台、OP/Rating 精算与猜歌游乐场',
   start_url:'/',
   scope:'/',
   display:'standalone',
   background_color:'#0b1120',
   theme_color:'#fbc900',
   lang:'zh-CN',
   icons:[
    {src:'/favicon-192.png',sizes:'192x192',type:'image/png',purpose:'any'},
    {src:'/favicon-512.png',sizes:'512x512',type:'image/png',purpose:'any maskable'}
   ]
  });
  return new Response(method==='HEAD'?null:manifestBody,{headers:{...security,'Content-Type':'application/manifest+json; charset=utf-8','Cache-Control':'public, max-age=86400'}});
 }
 if(path==='/sw.js'&&['GET','HEAD'].includes(method)){
  const swRev=typeof BUILD_INFO!=='undefined'?(BUILD_INFO.version+'-'+(BUILD_INFO.appRevision||'0')):'v197';
  // Requests with If-None-Match pass through: that page keeps its own copy and wants the server's answer.
  // The worker's cache lives until the next release, so `keep` only takes what browsers may keep for a week or longer.
  // Placeholders (no-store) and data that R2 can change at any time (minutes) stay with the HTTP cache.
  const swSource=`const CACHE='dc-static-${swRev}';
self.addEventListener('install',e=>{self.skipWaiting();});
self.addEventListener('activate',e=>{
 e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('dc-static-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
 const req=e.request;
 if(req.method!=='GET'||req.headers.has('If-None-Match'))return;
 const url=new URL(req.url);
 if(url.origin!==self.location.origin)return;
 const p=url.pathname;
 if(p.startsWith('/chart-kit/')||p.startsWith('/api/')||p.startsWith('/admin')||p.startsWith('/qq-bot')||p.startsWith('/auth/'))return;
 const isStatic=p.startsWith('/_jackets/')||p.startsWith('/theme/')||p.startsWith('/penguin-asset/')||p.startsWith('/asset/')||p==='/favicon-192.png'||p==='/favicon-512.png'||((p==='/app.js'||p==='/app.css'||p==='/theme-boot.js'||p.startsWith('/theme-css/')||p.startsWith('/chunks/'))&&url.searchParams.has('v'));
 if(!isStatic)return;
 const keep=res=>{const cc=res.headers.get('Cache-Control')||'';return res.ok&&res.type==='basic'&&!/no-store|no-cache/.test(cc)&&Number((cc.match(/max-age=(\\d+)/)||[])[1]||0)>=604800;};
 e.respondWith(caches.open(CACHE).then(cache=>(req.cache==='reload'||req.cache==='no-store'?Promise.resolve():cache.match(req)).then(hit=>{
  if(hit)return hit;
  return fetch(req).then(res=>{
   if(res&&keep(res))cache.put(req,res.clone()).catch(()=>{});
   return res;
  });
 })));
});`;
  return new Response(method==='HEAD'?null:swSource,{headers:{...security,'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-cache','Service-Worker-Allowed':'/'}});
 }
 if(path.startsWith('/api/mp/')&&typeof handleMultiplayerRoute189==='function'){const mpRes=await handleMultiplayerRoute189(request,env,u,path,method);if(mpRes)return mpRes;}
 // Admin-only release preview: ?asOf=<ISO time> evaluates the release schedule at that moment
 // for read-only catalog endpoints. Never cached, never used for writes or leaderboards.
 const asOfRaw=u.searchParams.get('asOf');
 let releasePreview=false,cnNow182=Date.now();
 if(asOfRaw&&Number.isFinite(Date.parse(asOfRaw))){
  const adminTok=request.headers.get('x-admin-token')||request.headers.get('Cookie')?.match(/(?:^|;\s*)chuni_admin=([^\s;]+)/)?.[1];
  const expectedTok=env.ADMIN_TOKEN||(typeof process!=='undefined'?process.env.ADMIN_TOKEN:'');
  let authorized=Boolean(expectedTok&&adminTok&&equal(String(adminTok),String(expectedTok)));
  if(!authorized&&env.DB&&listBoundAdmins222(env).length){
   const pu=await session(request,env,false).catch(()=>null);
   authorized=isBoundAdmin222(pu,env);
  }
  if(authorized){releasePreview=true;cnNow182=Date.parse(asOfRaw);}
 }
 if(path==='/api/chart/constant-history'&&method==='GET'){
  const chRes=await handleConstantHistory143(request,u,cnNow182);
  if(releasePreview&&chRes){const h=new Headers(chRes.headers);h.set('Cache-Control','private, no-store');h.set('Vary','Cookie');return new Response(chRes.body,{status:chRes.status,headers:h});}
  return chRes;
 }
 // v152: Locally-hosted / R2-mirrored pre-composited sdvx.in chart sheets (1 single WebP, 0 hotlink dependency!)
 if(path==='/api/chart-key'||path.startsWith('/chart-kit/'))return await chartKitRequest(request,env,ctx,path);
 const chartSheetMatch152=path.match(/^\/api\/chart-sheet\/(\d{2}|end)\/([a-z0-9]{1,8})\/(exp|mst|ult|end)\.webp$/);
 if(chartSheetMatch152&&['GET','HEAD'].includes(method)){
  const [,folder,sid,diff]=chartSheetMatch152;
  const edgeCache=globalThis.caches?.default;
  const cacheKey=new Request(new URL(`/api/chart-sheet/${folder}/${sid}/${diff}.webp`,request.url).href);
  if(edgeCache){try{const hit=await edgeCache.match(cacheKey);if(hit)return method==='HEAD'?new Response(null,{status:hit.status,headers:hit.headers}):hit;}catch{}}
  const r2Key=`sdvxin-charts/${folder}/${sid}_${diff}.webp`;
  const obj=env?.SOCIAL_IMAGES?await (method==='HEAD'&&typeof env.SOCIAL_IMAGES.head==='function'?env.SOCIAL_IMAGES.head(r2Key):env.SOCIAL_IMAGES.get(r2Key)).catch(()=>null):null;
  if(!obj)return json({error:'本地谱面尚未收录'},404,{'Cache-Control':'no-store'});
  if(method==='HEAD')return new Response(null,{status:200,headers:{...security,'Content-Type':'image/webp',...(Number.isFinite(obj.size)?{'Content-Length':String(obj.size)}:{}),'Cache-Control':'public, max-age=31536000, immutable','X-Chart-Source':'r2'}});
  const bytes=typeof obj.arrayBuffer==='function'?await obj.arrayBuffer():obj.body;
  const byteLen=bytes?.byteLength??obj.size;
  const outRes=new Response(bytes,{status:200,headers:{...security,'Content-Type':'image/webp',...(Number.isFinite(byteLen)?{'Content-Length':String(byteLen)}:{}),'Cache-Control':'public, max-age=31536000, immutable','X-Chart-Source':'r2'}});
  if(edgeCache&&ctx?.waitUntil)ctx.waitUntil(edgeCache.put(cacheKey,outRes.clone()).catch(()=>{}));
  return outRes;
 }
 // v198: sdvx.in lazy R2 read-through/write-through cache + circuit breaker (fast-fails when sdvx.in degrades)
 if(!globalThis.__sdvxBreaker198)globalThis.__sdvxBreaker198={fails:0,openUntil:0};
 const fetchSdvxLayer198=async(folder,sub,file,ua,ttlSec)=>{
  const r2Key=`sdvxin-layers/${folder}/${sub}/${file}`;
  const breaker=globalThis.__sdvxBreaker198;
  const r2Obj=env?.SOCIAL_IMAGES?await env.SOCIAL_IMAGES.get(r2Key).catch(()=>null):null;
  if(r2Obj){
   const bytes=typeof r2Obj.arrayBuffer==='function'?await r2Obj.arrayBuffer():r2Obj.body;
   const ctype=r2Obj.httpMetadata?.contentType||'image/webp';
   return {ok:true,bytes,ctype,source:'r2'};
  }
  if(Date.now()<breaker.openUntil){
   return {ok:false,status:503,error:'谱面源站暂时熔断保护中，请稍后重试'};
  }
  const upstreamUrl=`https://sdvx.in/chunithm/${folder}/${sub}/${file}`;
  const upRes=await fetch(upstreamUrl,{headers:{'User-Agent':ua,'Accept':'image/webp,image/*,*/*'},signal:AbortSignal.timeout(12000)}).catch(()=>null);
  if(!upRes||!upRes.ok){
   if(!upRes||upRes.status>=500||upRes.status===429){
    breaker.fails=(breaker.fails||0)+1;
    if(breaker.fails>=4)breaker.openUntil=Date.now()+45000;
   }
   return {ok:false,status:upRes?.status===404?404:502,error:'谱面图层暂不可用'};
  }
  const ctype=upRes.headers.get('Content-Type')||'image/webp';
  if(!ctype.startsWith('image/'))return {ok:false,status:502,error:'谱面图层格式异常'};
  const bytes=await upRes.arrayBuffer();
  breaker.fails=0;breaker.openUntil=0;
  if(env?.SOCIAL_IMAGES&&typeof env.SOCIAL_IMAGES.put==='function'&&bytes.byteLength>64&&bytes.byteLength<4_000_000){
   const putTask=env.SOCIAL_IMAGES.put(r2Key,bytes.slice(0),{httpMetadata:{contentType:ctype,cacheControl:`public, max-age=${ttlSec}`}}).catch(()=>{});
   if(ctx?.waitUntil)ctx.waitUntil(putTask);
  }
  return {ok:true,bytes,ctype,source:'upstream'};
 };
 // v151/v198: Same-origin Edge + R2 lazy-backed sdvx.in chart layer proxy (strictly EXP/MAS/ULT/WE allowlist, 0 D1 reads/writes)
 const chartLayerMatch151=path.match(/^\/api\/chart-layer\/(\d{2}|end)\/(bg|obj)\/((?:data|mrr)?[a-z0-9]{1,12}(?:bg|bar|exp|mst|ult|end)\.webp)$/);
 if(chartLayerMatch151&&['GET','HEAD'].includes(method)){
  const [,folder,sub,file]=chartLayerMatch151;
  const edgeCache=globalThis.caches?.default;
  const cacheKey=new Request(new URL(`/api/chart-layer/${folder}/${sub}/${file}`,request.url).href);
  if(edgeCache){try{const hit=await edgeCache.match(cacheKey);if(hit)return method==='HEAD'?new Response(null,{status:hit.status,headers:hit.headers}):hit;}catch{}}
  const got=await fetchSdvxLayer198(folder,sub,file,'DeepChuni-ChartViewer/1.0',604800);
  if(!got.ok)return json({error:got.error},got.status,{'Cache-Control':'no-store'});
  const outRes=new Response(got.bytes,{status:200,headers:{...security,'Content-Type':got.ctype,'Content-Length':String(got.bytes.byteLength),'X-Chart-Source':got.source,'Cache-Control':'public, max-age=604800, immutable'}});
  if(edgeCache&&ctx?.waitUntil)ctx.waitUntil(edgeCache.put(cacheKey,outRes.clone()).catch(()=>{}));
  return method==='HEAD'?new Response(null,{status:200,headers:outRes.headers}):outRes;
 }
 // v151/v152/v198: Anti-spoiler opaque-token proxy for DeepChartle (serves local R2 sheet/layer first, circuit-breaker protected)
 if(path==='/api/games/chartle/layer'&&['GET','HEAD'].includes(method)){
  const tok=u.searchParams.get('t')||'',layer=u.searchParams.get('l')||'sheet';
  if(!tok||tok.length>128||!/^(?:sheet|bg|bar|obj|mrr)$/.test(layer))return json({error:'参数无效'},400,{'Cache-Control':'no-store'});
  let spec;
  try{
   const pad=tok.replace(/-/g,'+').replace(/_/g,'/');
   const bin=atob(pad+'='.repeat((4-pad.length%4)%4));
   const mask='DC151CHARTLE';
   let dec='';
   for(let i=0;i<bin.length;i++)dec+=String.fromCharCode(bin.charCodeAt(i)^mask.charCodeAt(i%mask.length));
   spec=JSON.parse(dec);
  }catch{return json({error:'令牌无效'},400,{'Cache-Control':'no-store'});}
  const folder=String(spec?.f||''),sid=String(spec?.i||''),diff=String(spec?.d||'');
  if(!/^(?:\d{2}|end)$/.test(folder)||!/^[a-z0-9]{1,8}$/.test(sid)||!/^(?:exp|mst|ult|end)$/.test(diff))return json({error:'谱面令牌范围无效'},400,{'Cache-Control':'no-store'});
  const edgeCache=globalThis.caches?.default;
  if(layer==='sheet'){
   const cacheKey=new Request(new URL(`/api/chart-sheet/${folder}/${sid}/${diff}.webp`,request.url).href);
   if(edgeCache){try{const hit=await edgeCache.match(cacheKey);if(hit)return method==='HEAD'?new Response(null,{status:hit.status,headers:hit.headers}):hit;}catch{}}
   const r2Key=`sdvxin-charts/${folder}/${sid}_${diff}.webp`;
   const obj=env?.SOCIAL_IMAGES?await env.SOCIAL_IMAGES.get(r2Key).catch(()=>null):null;
   if(!obj)return json({error:'本地谱面尚未收录'},404,{'Cache-Control':'no-store'});
   const bytes=typeof obj.arrayBuffer==='function'?await obj.arrayBuffer():obj.body;
   const byteLen=bytes?.byteLength??obj.size;
   const outRes=new Response(bytes,{status:200,headers:{...security,'Content-Type':'image/webp',...(Number.isFinite(byteLen)?{'Content-Length':String(byteLen)}:{}),'Cache-Control':'public, max-age=86400'}});
   if(edgeCache&&ctx?.waitUntil)ctx.waitUntil(edgeCache.put(cacheKey,outRes.clone()).catch(()=>{}));
   return method==='HEAD'?new Response(null,{status:200,headers:outRes.headers}):outRes;
  }
  const sub=(layer==='bg'||layer==='bar')?'bg':'obj';
  const file=layer==='bg'?`${sid}bg.webp`:layer==='bar'?`${sid}bar.webp`:layer==='mrr'?`mrr${sid}${diff}.webp`:`data${sid}${diff}.webp`;
  const cacheKey=new Request(new URL(`/api/chart-layer/${folder}/${sub}/${file}`,request.url).href);
  if(edgeCache){try{const hit=await edgeCache.match(cacheKey);if(hit)return method==='HEAD'?new Response(null,{status:hit.status,headers:hit.headers}):hit;}catch{}}
  const got=await fetchSdvxLayer198(folder,sub,file,'DeepChuni-Chartle/1.0',86400);
  if(!got.ok)return json({error:got.error},got.status,{'Cache-Control':'no-store'});
  const outRes=new Response(got.bytes,{status:200,headers:{...security,'Content-Type':got.ctype,'Content-Length':String(got.bytes.byteLength),'X-Chart-Source':got.source,'Cache-Control':'public, max-age=86400'}});
  if(edgeCache&&ctx?.waitUntil)ctx.waitUntil(edgeCache.put(cacheKey,outRes.clone()).catch(()=>{}));
  return method==='HEAD'?new Response(null,{status:200,headers:outRes.headers}):outRes;
 }
 if(path==='/api/catalog/fish-charts'&&method==='GET')return json(FISH_CHART_INDEX,200,{'Cache-Control':'public,max-age=86400'});
 if(path==='/api/catalog/query'&&method==='GET'){
  const rawReg=u.searchParams.get('region')||'cn',incDel=u.searchParams.get('includeDeleted')==='1'||u.searchParams.get('includeDeleted')==='true';
  const withWe=u.searchParams.get('withWe')==='1',cols=u.searchParams.get('cols')==='1';
  const reg=incDel&&!rawReg.endsWith('_all')&&typeof composeLibraryRegion164==='function'?composeLibraryRegion164(rawReg,true):rawReg;
  const cv=Number(u.searchParams.get('constantVersion')||24527);
  const schedEpoch=releaseEpoch(reg,cnNow182);
  const r2Rev223=r2CatalogCacheRev223();
  const buildRev=typeof BUILD_INFO!=='undefined'?BUILD_INFO.appRevision:'v166';
  const regionRev=typeof BUILD_INFO!=='undefined'&&reg.startsWith('intl')?BUILD_INFO.catalogDataHashes?.['region-availability164']:'';
  const rev=[buildRev,regionRev,r2Rev223].filter(Boolean).join('-');
  const cc=releasePreview?'private, no-store':'public, max-age=300, s-maxage=1800, stale-while-revalidate=3600';
  const edgeCache=releasePreview?null:globalThis.caches?.default;
  const edgeKey=edgeCache?new Request(new URL(`/api/catalog/query?region=${encodeURIComponent(reg)}&constantVersion=${cv}${withWe?'&withWe=1':''}${cols?'&cols=1':''}&v=${rev}${schedEpoch?'&e='+encodeURIComponent(schedEpoch):''}`,u.origin).href):null;
  if(edgeCache&&edgeKey){try{const hit=await edgeCache.match(edgeKey);if(hit)return edgeHit139(request,hit);}catch{}}
  const queried=await queryCatalogFor(reg,cv,env,cnNow182,withWe);
  const {text,etag}=await serializedBody139(`qcat-${reg}-${cv}-${withWe}-${cols}-${schedEpoch}`,queried,()=>cols?packCatalog(queried):queried);
  const resp=new Response(text,{status:200,headers:{...security,'Content-Type':'application/json; charset=utf-8','Cache-Control':cc,'ETag':etag}});
  if(edgeCache&&edgeKey&&ctx?.waitUntil)ctx.waitUntil(edgeCache.put(edgeKey,resp.clone()).catch(()=>{}));
  return releasePreview?resp:edgeHit139(request,resp);
 }
 const status93=path.match(/^\/api\/sources\/([a-f0-9-]{36})\/sync-status$/);
 if(status93&&method==='GET'){
  const user=await session(request,env),row=await env.DB.prepare('SELECT s.id,s.synced_at,h.status,h.attempted_at,h.succeeded_at,h.error_code FROM sources s LEFT JOIN source_health h ON h.source_id=s.id WHERE s.id=? AND s.user_id=?').bind(status93[1],user.id).first();
  if(!row)throw new AppError('数据源不存在',404);return json({sourceId:row.id,syncedAt:row.synced_at,status:row.status||'ready',attemptedAt:row.attempted_at,lastSuccess:row.succeeded_at,errorCode:row.error_code||null});
 }
 if(path==='/api/manual-scores'&&method==='GET'){const user=await session(request,env);return json({scores:await manualScoresFor(user,env)});}
 if(path==='/api/manual-scores'&&method==='POST'){
  const user=await session(request,env),b=await body(request),id=b.id,d=b.level_index,score=b.score,mark=score===1010000?'alljusticecritical':b.full_combo||null;
  if(!Number.isSafeInteger(id)||id<0||!Number.isInteger(d)||d<0||d>4||!Number.isInteger(score)||score<0||score>1010000||![null,'fullcombo','alljustice','alljusticecritical'].includes(mark)||mark==='alljusticecritical'&&score!==1010000||mark==='alljustice'&&score<1000000||mark==='fullcombo'&&score<500000)throw new AppError('曲目、难度、分数或达成标记无效');
  const jpManualVer=typeof defaultConstantVersion==='function'?defaultConstantVersion('jp'):25500;
  const catalog=await queryCatalogFor('jp_all',jpManualVer,env),song=catalog.songs.find(s=>s.id===id),diffObj=song?.difficulties.find(x=>x.difficulty===d);if(!diffObj)throw new AppError('该谱面不在日服曲库中');
  const chartNotes=typeof diffObj.notes==='number'?diffObj.notes:diffObj.notes?.total;
  if(typeof isImpossibleVoidScore127==='function'&&isImpossibleVoidScore127(score,chartNotes))throw new AppError('该分数处于谱面物量物理不可达区间，请核对实际分数');
  const server=b.server||'',from=b.from??server;if(![server,from].every(s=>s===''||GAME_SERVERS.includes(s)))throw new AppError('请选择服务器');
  const record={id,level_index:d,score,full_combo:mark,full_chain:isFullChain(b.full_chain)?b.full_chain:null,manual:true,...server?{server}:{}};
  // `from`: the server of the score this one replaces. What another page entered or changed meanwhile is not lost to it.
  if(from!==server){
   const held=(await manualScoresFor(user,env)).filter(r=>r.id===id&&r.level_index===d).map(r=>r.server||'');
   if(!held.includes(from))throw new AppError('这条手动成绩刚刚改过，请刷新页面再试',409);
   if(held.includes(server))throw new AppError(SERVER_NAMES[server]+'已经有这张谱面的手动成绩，请直接改那一条',409);
  }
  return json({scores:await saveManualScores(user,{[manualKey(id,d,from)]:null,[manualKey(id,d,server)]:record},env)});
 }
 const manualRoute=path.match(/^\/api\/manual-scores\/(\d+)\/([0-5])$/);
 if(manualRoute&&method==='DELETE'){
  const user=await session(request,env),id=Number(manualRoute[1]),d=Number(manualRoute[2]),server=u.searchParams.get('server');
  if(server&&!GAME_SERVERS.includes(server))throw new AppError('请选择服务器');
  // A page from before servers came in names none: the score without a server, or the one entered last.
  const held=server===null?(await manualScoresFor(user,env)).filter(r=>r.id===id&&r.level_index===d).sort((a,b)=>!!a.server-!!b.server||(b.updated_at||0)-(a.updated_at||0))[0]?.server||'':server;
  return json({scores:await saveManualScores(user,{[manualKey(id,d,held)]:null},env)});
 }
 if(path==='/api/catalog'){
  const version=Number(u.searchParams.get('version')||versionOf(env));
  if(!Number.isInteger(version)||version<10000||version>versionOf(env)&&!Object.hasOwn(HISTORY_SNAPSHOTS,version))throw new AppError('版本编号不正确');
  if(u.searchParams.get('fast')==='1'&&version===versionOf(env)&&HISTORY_SNAPSHOTS[version]){
   const cached=caches.get(version);if(!cached||Date.now()-cached.at>1800000)ctx.waitUntil(catalogFor(version).catch(()=>{}));
   const data=cached?{...cached.value,meta:{...cached.value.meta,source:'memory'}}:version===CURRENT_VERSION?{...CATALOG,meta:{provider:'内置国服曲库快照',region:'国服',version:CURRENT_VERSION,requestedVersion:version,source:'snapshot',retrievedAt:null,packagedAt:'2026-12-09',theme:'X-VERSE-X'}}:await archivedCatalog(version);
   const outData=await withNationalAvailabilityAsync180(data,null,cnNow182);
   const schedEpoch=releaseEpoch('cn',cnNow182);
   const fastCatCc=releasePreview?'private, no-store':'public, max-age=60, stale-while-revalidate=3600';
   const {text,etag}=await serializedBody139(`fastcat-${version}-${outData.meta?.retrievedAt||outData.meta?.packagedAt||'snap'}-${schedEpoch}-${releasePreview}`,'',()=>outData);
   if(!releasePreview&&etagMatches139(request,etag))return new Response(null,{status:304,headers:{...security,'ETag':etag,'Cache-Control':fastCatCc}});
   return new Response(text,{status:200,headers:{...security,'Content-Type':'application/json; charset=utf-8','Cache-Control':fastCatCc,'ETag':etag}});
  }
  const data=await catalogFor(version,isEarlyHistoricalConstant(version)||u.searchParams.get('archive')==='1');
  return json(version===versionOf(env)||data.meta?.region==='国服'?await withNationalAvailabilityAsync180(data,null,cnNow182):data);
 }
 const etagJSON=async(ref,cacheControl,key,data)=>{
  const {text,etag}=await serializedBody139(key,ref,data);
  if(etagMatches139(request,etag))return new Response(null,{status:304,headers:{...security,'ETag':etag,'Cache-Control':cacheControl}});
  return new Response(text,{status:200,headers:{...security,'Content-Type':'application/json; charset=utf-8','Cache-Control':cacheControl,'ETag':etag}});
 };
 if(path==='/api/aliases'){
  const ov222=typeof loadAliasOverrides222==='function'?await loadAliasOverrides222(env,true):{songs:{},creators:{items:{}},rev:'0-0'};
  if(u.searchParams.get('fast')==='1'&&(!songAliasesCache132||songAliasesCache132.expires<=Date.now())){
   ctx.waitUntil(songAliases132(env).catch(()=>{}));
   return await etagJSON(BUILTIN_ALIASES,'public, max-age=0, must-revalidate','aliases-builtin-'+ov222.rev,()=>{
   const fastMap=new Map();
   for(const row of (BUILTIN_ALIASES?.aliases||[])){
    const id=String(row.id||row.song_id),names=row.aliases||row.alias;
    if(Array.isArray(names))fastMap.set(id,[...new Set([...(fastMap.get(id)||[]),...names])]);
   }
   if(typeof applySongAliasOverrides222==='function')applySongAliasOverrides222(fastMap,ov222.songs);
   return {aliases:[...fastMap].map(([id,aliases])=>({id:Number(id),aliases})),creatorOverrides:ov222.creators};
   });
  }
  const index=await songAliases132(env);
  return await etagJSON(index,'public, max-age=0, must-revalidate','aliases-'+ov222.rev,()=>({aliases:[...index].map(([id,aliases])=>({id:Number(id),aliases})),creatorOverrides:ov222.creators}));
 }
 if(path==='/api/fitted-constants'&&method==='GET')return await publicFittedConstantsApi221(request,env,ctx);
 if(path==='/api/courses')return await etagJSON(typeof COURSES_DATA!=='undefined'?COURSES_DATA:{versions:{}},'public, max-age=300, stale-while-revalidate=3600','courses');
 if(path==='/api/maps')return await etagJSON(typeof MAPS_DATA!=='undefined'?MAPS_DATA:{maps:[]},'public, max-age=300, stale-while-revalidate=3600','maps');
 if(path==='/api/deleted-songs')return await etagJSON(typeof DELETED_SONGS_JP!=='undefined'?DELETED_SONGS_JP:{songs:[]},'public, max-age=300, stale-while-revalidate=3600','deleted-songs');
 if(path==='/api/pinyin')return await etagJSON(PINYIN,'public,max-age=86400','pinyin');
 if(path==='/api/avatars')return await etagJSON(AVATAR_CATALOG,'public,max-age=3600','avatars');
 if(path==='/api/profile-trophies')return await etagJSON(PROFILE_TROPHIES,'public,max-age=86400','trophies');
 if(path==='/api/oauth/fish/start'||path==='/oauth/fish/callback')return await fishOAuthRoute(request,env,u);
 if(path==='/api/oauth/lxns/start'||path==='/api/oauth/lxns/register'||path==='/oauth/lxns/callback')return await lxns79OAuthRoute(request,env,u,ctx);
 if(path==='/api/public/preview-b50'&&method==='POST')return json(await previewPublicB50_197(request,env));
 if(path==='/api/collections/lxns'||path==='/api/lookup/lxns'||path==='/api/account/lxns'||path==='/api/account/password/set'||/^\/api\/sources\/[a-z0-9-]+\/growth$/.test(path)){const result=await account79Route(request,env,u);if(result)return result;}
 if(path==='/api/account/visit'&&method==='POST'){const user=await session(request,env);await recordVisit97(user,env,false);return json({ok:true});}
 if(path==='/api/session'){
  const user=await session(request,env,false);
  const [,sources,manualScores,lxnsIdRow,profileCard,qqLinks,vault,fileTimes]=await Promise.all([
   recordVisit97(user,env,true),
   user?listSources(user,env,ctx):Promise.resolve([]),
   manualScoresFor(user,env),
   user?env.DB.prepare("SELECT 1 FROM identities WHERE provider='lxns' AND user_id=?").bind(user.id).first():Promise.resolve(null),
   user?readUserProfileCard236(user.id,env):Promise.resolve(null),
   user?qqLiveLinks(env,user.id,user.preferences).catch(()=>null):Promise.resolve(null),
   user&&typeof getUserVaultSessionSummary==='function'?getUserVaultSessionSummary(env,user.id):Promise.resolve(null),
   // The table is only made with the first import.
   user?playImportTimes(env,user.id).catch(()=>({})):{}
  ]);
  if(user)user.qq_bot={linked:!!qqLinks?.total,qqs:qqLinks?.qqs||[]};
  const quickSyncSourceId=sources.find(s=>s.quickSyncPriority)?.id||null;
  const activeSourceId=user?(sources.find(s=>s.id===user.active_source_id)?.id||quickSyncSourceId||sources[0]?.id||null):null;
  if(user)user.admin_access=isBoundAdmin222(user,env);
  const activityEconomy=typeof isActivityEconomyEnabled==='function'&&isActivityEconomyEnabled(env);
  const devEconomy=activityEconomy&&typeof getUserDevEconomy==='function'?await getUserDevEconomy(user?.id||null,env).catch(()=>null):null;
  const devTeam=user?.id&&typeof isTeamsEnabled==='function'&&isTeamsEnabled(env)&&typeof getUserDevTeamSummary==='function'?await getUserDevTeamSummary(user.id,env).catch(()=>null):null;
  const chartKit=await visibleChartKit(env,user?.admin_access);
  return json({...(chartKit?{chartKit}:{}),user,sources,fileTimes,quickSyncSourceId,activeSourceId,manualScores,profileCard,activityEconomy,...(devEconomy?{devEconomy}:{}),...(vault?{vault}:{}),...(devTeam?{devTeam}:{}),oauthReady:lxns79Ready(env),lxnsLoginReady:lxns79Ready(env),lxnsLookupReady:!!env.LXNS_DEVELOPER_TOKEN,lxnsLinked:!!lxnsIdRow,passwordLoginEnabled:user?user.password_login_enabled!==0:false,fishOAuthReady:fishOAuthReady(env),qqReady:!!(env.QQ_CLIENT_ID&&env.QQ_CLIENT_SECRET),qqVerifiedLogin:!!(user?.qq_verified)});
 }
 if(path==='/api/account/trophies'||path==='/api/account/characters'||path==='/api/account/collections'||path==='/api/account/cosmetics'){
  const user=await session(request,env);
  if(typeof handleAccountCollectionsRoute==='function'){
   const res=await handleAccountCollectionsRoute(request,env,u,user);
   if(res)return res;
  }
 }
 if(path==='/api/account/profile-card'){
  const user=await session(request,env);
  if(method==='GET')return json({ok:true,profileCard:await readUserProfileCard236(user.id,env)},200,{'Cache-Control':'no-store'});
  if(method==='PUT'){
   const b=await body(request,600000);
   const card=sanitizeProfileCard236(b?.profileCard??b);
   const farFuture=Date.now()+365*86400000*10;
   await env.DB.prepare('INSERT INTO qq_bot_contexts149(qq_id,spec,page,total_pages,expires_at) VALUES(?,?,1,1,?) ON CONFLICT(qq_id) DO UPDATE SET spec=excluded.spec,expires_at=excluded.expires_at')
    .bind(PROFILE_CARD_CTX_PREFIX236+user.id,JSON.stringify(card),farFuture).run();
   return json({ok:true,profileCard:card},200,{'Cache-Control':'no-store'});
  }
  if(method==='DELETE'){
   await env.DB.prepare('DELETE FROM qq_bot_contexts149 WHERE qq_id=?').bind(PROFILE_CARD_CTX_PREFIX236+user.id).run();
   return json({ok:true,profileCard:null},200,{'Cache-Control':'no-store'});
  }
  return json({error:'方法不支持'},405);
 }
 if((path==='/api/account/leaderboard'||path==='/api/leaderboard/preferences')&&method==='PATCH')return await updateLeaderboardPreferences(request,env,await session(request,env));
 if(path==='/api/account/preferences'){
  const user=await session(request,env);
  if(method==='GET')return json({preferences:user.preferences||{}});
  if(method==='PUT'){
   const b=await body(request,10000),allowed=['chartViewer','shortcuts','cardMetric','sort','sortDirection','hideFriendCode','artTheme','lowMotion','libraryRegion','defaultIncludeDeleted','constantVersion','viewSource','personalSource','serverView','mergeStrategy','pureCnOnly','panelStrength','sceneStrength','penguinOutfit','syncPenguinOutfit','syncWriteLxns','updatedAt'],next={...(user.preferences||{})};
   // Check the merged size atomically, including any preferences saved concurrently.
   const savePreferences=async(update,params)=>{
    const saved=await env.DB.prepare("UPDATE users SET preferences_json="+update+" WHERE id=? AND length(CAST("+update+" AS BLOB))<=8192 RETURNING preferences_json")
     .bind(...params,user.id,...params).first();
    if(!saved)throw new AppError('偏好配置过大',413);
    return json({ok:true,preferences:JSON.parse(saved.preferences_json)});
   };
   if(Object.hasOwn(b,'chartViewer')){
    const value=b.chartViewer;
    if(b.chartViewerOwner!==undefined&&b.chartViewerOwner!==user.id)throw new AppError('账号已切换，请刷新页面',409);
    if(!value||typeof value!=='object'||Array.isArray(value)||encoder.encode(JSON.stringify(value)).length>2048)
     throw new AppError('谱面设置无效或超过 2 KB');
    // Slider writes must not replace unrelated preferences from a stale session snapshot.
    if(Object.keys(b).every(k=>k==='chartViewer'||k==='chartViewerOwner')){
     return await savePreferences("json_set(COALESCE(preferences_json,'{}'),'$.chartViewer',json(?))",[JSON.stringify(value)]);
    }
   }
   for(const k of allowed)if(Object.hasOwn(b,k))next[k]=b[k];
   if(Object.hasOwn(b,'libraryRegion')){const normReg=normalizeSavedLibraryRegion(b.libraryRegion);if(normReg)next.libraryRegion=normReg;else delete next.libraryRegion;}
   if(Object.hasOwn(b,'constantVersion')){const normVer=normalizeSavedConstantVersion(b.constantVersion);if(normVer)next.constantVersion=normVer;else delete next.constantVersion;}
   if(Object.hasOwn(b,'updatedAt')){const ts=Math.floor(Number(b.updatedAt));if(Number.isFinite(ts)&&ts>0)next.updatedAt=Math.min(ts,Date.now()+60000);else delete next.updatedAt;}
   if(Object.hasOwn(b,'defaultIncludeDeleted'))next.defaultIncludeDeleted=Boolean(b.defaultIncludeDeleted);
   if(Object.hasOwn(b,'personalSource')){
    const choice=b.personalSource,plan=choice?.plan;
    const validIds=ids=>Array.isArray(ids)&&ids.every(id=>typeof id==='string'&&id.length>0&&id.length<=64)&&new Set(ids).size===ids.length;
    if(!validIds([choice?.sourceId])||!validIds(plan?.order)||!validIds(plan.enabled)||
       !plan.enabled.length||!plan.enabled.every(id=>plan.order.includes(id))||
       !['best','primary_fill'].includes(plan.mode)||!['best','primary_fill','single'].includes(choice.mode))throw new AppError('请检查综合来源与优先级');
    const enabled=plan.order.filter(id=>plan.enabled.includes(id));
    const mode=choice.mode==='single'?'single':plan.mode;
    next.personalSource={mode,sourceId:choice.sourceId,manualOnly:mode==='single'&&choice.manualOnly===true,
     sourceIds:mode==='single'?[]:enabled,plan:{mode:plan.mode,order:plan.order,enabled}};
   }
   // A page from before servers came in only knows the older fields. What it chose counts, even when it says the same again.
   if(!Object.hasOwn(b,'serverView')&&next.serverView&&['personalSource','viewSource','mergeStrategy'].some(k=>Object.hasOwn(b,k)))next.serverView={...next.serverView,sig:'?'};
   if(Object.hasOwn(b,'serverView'))next.serverView={...cleanServerView(b.serverView),sig:personalSourceSig(next)};
   if(Object.hasOwn(b,'viewSource'))next.viewSource=String(b.viewSource||'').slice(0,64);
   if(Object.hasOwn(b,'syncPenguinOutfit'))next.syncPenguinOutfit=Boolean(b.syncPenguinOutfit);
   if(Object.hasOwn(b,'syncWriteLxns'))next.syncWriteLxns=(String(env?.DEV_SITE||'')==='1'||String(env?.DISABLE_LXNS_WRITEBACK||'')==='1')?false:Boolean(b.syncWriteLxns);
   if(next.penguinOutfit&&typeof next.penguinOutfit==='object'&&!Array.isArray(next.penguinOutfit)){
    const cleanOut={};
    for(const sk of ['wear','head','face','skin','item','front','back']){
     const v=Math.floor(Number(next.penguinOutfit[sk]));
     if(Number.isFinite(v)&&v>0&&v<99999999)cleanOut[sk]=v;
    }
    if(next.penguinOutfit.source==='direct'||next.penguinOutfit.source==='manual')cleanOut.source=next.penguinOutfit.source;
    if(Number.isFinite(Number(next.penguinOutfit.syncedAt))&&Number(next.penguinOutfit.syncedAt)>0)cleanOut.syncedAt=Math.floor(Number(next.penguinOutfit.syncedAt));
    if(next.penguinOutfit.rawNames&&typeof next.penguinOutfit.rawNames==='object'&&!Array.isArray(next.penguinOutfit.rawNames)){
     const rn={};
     for(const sk of ['wear','head','face','skin','item','front','back']){
      if(typeof next.penguinOutfit.rawNames[sk]==='string'&&next.penguinOutfit.rawNames[sk].trim()){
       rn[sk]=next.penguinOutfit.rawNames[sk].trim().slice(0,80);
      }
     }
     if(Object.keys(rn).length)cleanOut.rawNames=rn;
    }
    next.penguinOutfit=cleanOut;
   }else if(next.penguinOutfit===null){delete next.penguinOutfit;}
   if(Array.isArray(next.shortcuts))next.shortcuts=next.shortcuts.filter(x=>typeof x==='string').slice(0,5);
   const serialized=JSON.stringify(next);if(encoder.encode(serialized).byteLength>8192)throw new AppError('偏好配置过大',413);
   delete next.leaderboard;
   // What this request does not set may have been saved by another one meanwhile.
   const chosen=['personalSource','serverView','viewSource','mergeStrategy','pureCnOnly'],keep=['qqBotSource',...chosen.some(k=>Object.hasOwn(b,k))?[]:chosen];
   for(const k of keep)delete next[k];
   const general=JSON.stringify(next),merged=`json_patch(?,json_object(${keep.map(k=>`'${k}',preferences_json->'$.${k}'`).join()}))`;
   // json_patch would strip nested nulls such as the automatic column length.
   const preserveObject=(field,base)=>`CASE WHEN json_type(preferences_json,'$.${field}')='object' THEN json_set(${base},'$.${field}',json_extract(preferences_json,'$.${field}')) ELSE ${base} END`;
   const withChart=Object.hasOwn(b,'chartViewer')?merged:preserveObject('chartViewer',merged);
   const update=preserveObject('leaderboard',withChart);
   const params=Array(Object.hasOwn(b,'chartViewer')?2:4).fill(general);
   return await savePreferences(update,params);
  }
 }
 if(path==='/api/todos'&&method==='GET'){
  const user=await session(request,env);
  const rows=(await env.DB.prepare("SELECT id,song_id,difficulty,target_type,target_value,note,status,baseline_score,baseline_combo,resolved_score,resolved_at,created_at,updated_at FROM user_todos WHERE user_id=? ORDER BY CASE status WHEN 'pending' THEN 0 ELSE 1 END, updated_at DESC LIMIT 200").bind(user.id).all()).results||[];
  return json({todos:rows.map(r=>({id:r.id,songId:r.song_id,difficulty:r.difficulty,targetType:r.target_type,targetValue:r.target_value,note:r.note,status:r.status,baselineScore:r.baseline_score,baselineCombo:r.baseline_combo,resolvedScore:r.resolved_score,resolvedAt:r.resolved_at,createdAt:r.created_at,updatedAt:r.updated_at}))});
 }
 if(path==='/api/todos'&&method==='POST'){
  const user=await session(request,env),b=await body(request,32768);
  if(Array.isArray(b.items)){
   const rawItems=b.items.slice(0,30);
   if(!rawItems.length)return json({ok:true,todos:[]},201);
   const existingRows=(await env.DB.prepare('SELECT id,song_id,difficulty,status FROM user_todos WHERE user_id=?').bind(user.id).all()).results||[];
   const existingMap=new Map(existingRows.map(r=>[Number(r.song_id)+':'+Number(r.difficulty),r.id]));
   const existingStatus=new Map(existingRows.map(r=>[Number(r.song_id)+':'+Number(r.difficulty),r.status]));
   let totalCount=existingRows.length,pendingCount=existingRows.filter(r=>r.status==='pending').length;
   const now=Date.now(),stmts=[],created=[];
   for(let idx=0;idx<rawItems.length;idx++){
    const it=rawItems[idx]||{};
    const songId=Number(it.songId),diff=Number(it.difficulty),targetType=String(it.targetType||'score'),targetValue=Number(it.targetValue??1007500),note=String(it.note||'').trim().slice(0,120);
    if(!Number.isSafeInteger(songId)||songId<1||!Number.isInteger(diff)||diff<0||diff>4)throw new AppError('谱面参数无效');
    if(!['score','fc','aj','ajc'].includes(targetType)||!Number.isInteger(targetValue)||targetValue<0||targetValue>1010000)throw new AppError('目标值无效');
    const k=songId+':'+diff,existingId=existingMap.get(k);
    const wasPending=existingId&&existingStatus.get(k)==='pending';
    if(!wasPending&&pendingCount>=100)throw new AppError('待打清单最多同时保留 100 张未完成谱面，请先完成或移除部分曲目');
    if(!existingId&&totalCount>=200)throw new AppError('待打清单（含已完成）最多保存 200 张谱面，请先清理已完成项');
    if(!wasPending){pendingCount++;existingStatus.set(k,'pending');}
    const id=existingId||crypto.randomUUID(),ts=now+idx,baseScore=Number.isInteger(it.baselineScore)?it.baselineScore:null,baseCombo=typeof it.baselineCombo==='string'?it.baselineCombo.slice(0,32):null;
    if(!existingId){existingMap.set(k,id);totalCount++;}
    stmts.push(env.DB.prepare("INSERT INTO user_todos(id,user_id,song_id,difficulty,target_type,target_value,note,status,baseline_score,baseline_combo,resolved_score,resolved_at,created_at,updated_at) VALUES(?,?,?,?,?,?,?,'pending',?,?,NULL,NULL,?,?) ON CONFLICT(user_id,song_id,difficulty) DO UPDATE SET target_type=excluded.target_type,target_value=excluded.target_value,note=excluded.note,status='pending',baseline_score=excluded.baseline_score,baseline_combo=excluded.baseline_combo,resolved_score=NULL,resolved_at=NULL,updated_at=excluded.updated_at").bind(id,user.id,songId,diff,targetType,targetValue,note,baseScore,baseCombo,ts,ts));
    created.push({id,songId,difficulty:diff,targetType,targetValue,note,status:'pending',baselineScore:baseScore,baselineCombo:baseCombo,resolvedScore:null,resolvedAt:null,createdAt:ts,updatedAt:ts});
   }
   if(stmts.length)await env.DB.batch(stmts);
   return json({ok:true,todos:created},201);
  }
  const songId=Number(b.songId),diff=Number(b.difficulty),targetType=String(b.targetType||'score'),targetValue=Number(b.targetValue??1007500),note=String(b.note||'').trim().slice(0,120);
  if(!Number.isSafeInteger(songId)||songId<1||!Number.isInteger(diff)||diff<0||diff>4)throw new AppError('谱面参数无效');
  if(!['score','fc','aj','ajc'].includes(targetType)||!Number.isInteger(targetValue)||targetValue<0||targetValue>1010000)throw new AppError('目标值无效');
  const meta=await env.DB.prepare("SELECT COUNT(*) AS n, SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END) AS pending_n, MAX(CASE WHEN song_id=? AND difficulty=? THEN id END) AS existing_id, MAX(CASE WHEN song_id=? AND difficulty=? THEN status END) AS existing_status FROM user_todos WHERE user_id=?").bind(songId,diff,songId,diff,user.id).first();
  if(meta?.existing_status!=='pending'&&Number(meta?.pending_n||0)>=100)throw new AppError('待打清单最多同时保留 100 张未完成谱面，请先完成或移除部分曲目');
  if(!meta?.existing_id&&Number(meta?.n||0)>=200)throw new AppError('待打清单（含已完成）最多保存 200 张谱面，请先清理已完成项');
  const now=Date.now(),id=meta?.existing_id||crypto.randomUUID(),baseScore=Number.isInteger(b.baselineScore)?b.baselineScore:null,baseCombo=typeof b.baselineCombo==='string'?b.baselineCombo.slice(0,32):null;
  await env.DB.prepare("INSERT INTO user_todos(id,user_id,song_id,difficulty,target_type,target_value,note,status,baseline_score,baseline_combo,resolved_score,resolved_at,created_at,updated_at) VALUES(?,?,?,?,?,?,?,'pending',?,?,NULL,NULL,?,?) ON CONFLICT(user_id,song_id,difficulty) DO UPDATE SET target_type=excluded.target_type,target_value=excluded.target_value,note=excluded.note,status='pending',baseline_score=excluded.baseline_score,baseline_combo=excluded.baseline_combo,resolved_score=NULL,resolved_at=NULL,updated_at=excluded.updated_at").bind(id,user.id,songId,diff,targetType,targetValue,note,baseScore,baseCombo,now,now).run();
  return json({ok:true,id,todo:{id,songId,difficulty:diff,targetType,targetValue,note,status:'pending',baselineScore:baseScore,baselineCombo:baseCombo,resolvedScore:null,resolvedAt:null,createdAt:now,updatedAt:now}},201);
 }
 if(path==='/api/todos/bulk'&&method==='POST'){
  const user=await session(request,env),b=await body(request,32768),action=String(b.action||''),now=Date.now();
  if(action==='clearDone'){
   const res=await env.DB.prepare("DELETE FROM user_todos WHERE user_id=? AND status='done'").bind(user.id).run();
   return json({ok:true,deleted:Number(res?.meta?.changes||0)});
  }
  const cleanIds=Array.isArray(b.ids)?[...new Set(b.ids.map(x=>String(x||'').trim()).filter(x=>/^[a-z0-9-]{8,64}$/.test(x)))].slice(0,100):[];
  if(action==='delete'){
   if(!cleanIds.length)return json({ok:true,deleted:0});
   await env.DB.batch(cleanIds.map(id=>env.DB.prepare('DELETE FROM user_todos WHERE id=? AND user_id=?').bind(id,user.id)));
   return json({ok:true,deleted:cleanIds.length});
  }
  if(action==='status'){
   const st=String(b.status||'');
   if(!['pending','done'].includes(st))throw new AppError('状态无效');
   if(!cleanIds.length)return json({ok:true,updated:0});
   const scoreMap=(b.resolvedScores&&typeof b.resolvedScores==='object')?b.resolvedScores:{};
   const stmts=cleanIds.map(id=>{
    if(st==='done'){
     const rs=Number.isInteger(Number(scoreMap[id]))&&Number(scoreMap[id])>=0&&Number(scoreMap[id])<=1010000?Number(scoreMap[id]):null;
     return rs!=null
      ? env.DB.prepare("UPDATE user_todos SET status='done',resolved_score=?,resolved_at=?,updated_at=? WHERE id=? AND user_id=?").bind(rs,now,now,id,user.id)
      : env.DB.prepare("UPDATE user_todos SET status='done',resolved_at=?,updated_at=? WHERE id=? AND user_id=?").bind(now,now,id,user.id);
    }
    return env.DB.prepare("UPDATE user_todos SET status='pending',resolved_score=NULL,resolved_at=NULL,updated_at=? WHERE id=? AND user_id=?").bind(now,id,user.id);
   });
   await env.DB.batch(stmts);
   return json({ok:true,updated:cleanIds.length});
  }
  if(action==='target'){
   const tt=String(b.targetType||'score'),tv=Number(b.targetValue??1007500);
   if(!['score','fc','aj','ajc'].includes(tt)||!Number.isInteger(tv)||tv<0||tv>1010000)throw new AppError('目标值无效');
   if(!cleanIds.length)return json({ok:true,updated:0});
   await env.DB.batch(cleanIds.map(id=>env.DB.prepare('UPDATE user_todos SET target_type=?,target_value=?,updated_at=? WHERE id=? AND user_id=?').bind(tt,tv,now,id,user.id)));
   return json({ok:true,updated:cleanIds.length});
  }
  if(action==='note'){
   const updates=Array.isArray(b.updates)?b.updates.slice(0,100):[];
   const stmts=[];
   for(const u of updates){
    const id=String(u?.id||'').trim();
    if(!/^[a-z0-9-]{8,64}$/.test(id)||typeof u?.note!=='string')continue;
    stmts.push(env.DB.prepare('UPDATE user_todos SET note=?,updated_at=? WHERE id=? AND user_id=?').bind(u.note.trim().slice(0,120),now,id,user.id));
   }
   if(stmts.length)await env.DB.batch(stmts);
   return json({ok:true,updated:stmts.length});
  }
  throw new AppError('未知批量操作');
 }
 const todoItemRoute=path.match(/^\/api\/todos\/([a-z0-9-]{8,64})$/);
 if(todoItemRoute){
  const user=await session(request,env),id=todoItemRoute[1];
  if(method==='DELETE'){await env.DB.prepare('DELETE FROM user_todos WHERE id=? AND user_id=?').bind(id,user.id).run();return json({ok:true});}
  if(method==='PATCH'){
   const b=await body(request,2048),st=b.status!=null?String(b.status):null,now=Date.now();
   if(st&&!['pending','done'].includes(st))throw new AppError('状态无效');
   const sets=[],vals=[];
   if(b.targetType!=null||b.targetValue!=null){
    const tt=String(b.targetType||'score'),tv=Number(b.targetValue??1007500);
    if(!['score','fc','aj','ajc'].includes(tt)||!Number.isInteger(tv)||tv<0||tv>1010000)throw new AppError('目标值无效');
    sets.push('target_type=?','target_value=?');
    vals.push(tt,tv);
   }
   if(st==='done'){
    sets.push("status='done'",'resolved_at=?');
    vals.push(now);
    if(Number.isInteger(Number(b.resolvedScore))&&Number(b.resolvedScore)>=0&&Number(b.resolvedScore)<=1010000){
     sets.push('resolved_score=?');
     vals.push(Number(b.resolvedScore));
    }
   }else if(st==='pending'){
    sets.push("status='pending'",'resolved_score=NULL','resolved_at=NULL');
    if(b.baselineScore!==undefined){
     const bs=b.baselineScore===null?null:Number(b.baselineScore);
     if(bs!==null&&(!Number.isInteger(bs)||bs<0||bs>1010000))throw new AppError('基线分数无效');
     sets.push('baseline_score=?');
     vals.push(bs);
    }
   }
   if(typeof b.note==='string'){
    sets.push('note=?');
    vals.push(b.note.trim().slice(0,120));
   }
   if(sets.length){
    sets.push('updated_at=?');
    vals.push(now,id,user.id);
    await env.DB.prepare(`UPDATE user_todos SET ${sets.join(',')} WHERE id=? AND user_id=?`).bind(...vals).run();
   }
   return json({ok:true});
  }
 }
 if(path==='/api/auth/register'&&method==='POST'){
  const b=await body(request),name=String(b.username||'').trim().toLowerCase();if(!/^[a-z0-9_]{3,24}$/.test(name)||!validPassword(b.password))throw new AppError('用户名用3–24位字母、数字或下划线；密码至少10位');await rateAuth(request,env,'auth');await rateAuth(request,env,name);if(await env.DB.prepare('SELECT id FROM users WHERE username=?').bind(name).first())throw new AppError('该用户名已注册',409);
  const user={id:crypto.randomUUID(),username:name,display_name:String(b.displayName||name).trim().slice(0,32),qq:null},salt=random();try{await env.DB.prepare('INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at,preferences_json) VALUES(?,?,?,?,?,?,?)').bind(user.id,name,user.display_name,await passwordHash(b.password,salt,env),salt,Date.now(),NEW_USER_PREFERENCES).run()}catch{throw new AppError('用户名已被使用，请换一个',409)}return json({user},201,{'Set-Cookie':await issueSession(user,env)});
 }
 if(path==='/api/auth/login'&&method==='POST'){const b=await body(request),name=String(b.username||'').trim().toLowerCase();await rateAuth(request,env,'auth');await rateAuth(request,env,name);const row=await env.DB.prepare('SELECT * FROM users WHERE username=?').bind(name).first();const check=await verifyPassword127(b.password,row?.password_salt||'00'.repeat(32),row?.password_hash||'',env);if(!row||row.password_login_enabled===0||!check.ok)throw new AppError('用户名或密码不正确',401,'CREDENTIALS');if(check.needsUpgrade){const upgraded=await passwordHash(String(b.password||'').slice(0,128),row.password_salt,env);await env.DB.prepare('UPDATE users SET password_hash=? WHERE id=?').bind(upgraded,row.id).run().catch(()=>{});}const user={id:row.id,username:row.username,display_name:row.display_name,qq:row.qq,qq_verified:!!(await env.DB.prepare("SELECT 1 FROM identities WHERE user_id=? AND provider='qq'").bind(row.id).first()),admin_access:isBoundAdmin222(row,env)};return json({user},200,{'Set-Cookie':await issueSession(user,env)});}
 if(path==='/api/auth/reset-password'&&method==='POST'){
  const b=await body(request),name=String(b.username||'').trim().toLowerCase();
  await rateAuth(request,env,'auth');await rateAuth(request,env,name);
  if(!name)throw new AppError('请输入用户名',400);
  const newPwd=b.newPassword||b.password;
  if(!validPassword(newPwd))throw new AppError('新密码须至少10位',400);
  if(b.confirmPassword&&b.confirmPassword!==newPwd)throw new AppError('两次输入的新密码不一致',400);
  // The original password is the only self-service credential: friend codes, the self-declared QQ number and QQ subjects are public or unverified.
  // Unknown users still run the hash check and get the same answer, so the response does not reveal whether a username exists.
  const row=await env.DB.prepare('SELECT * FROM users WHERE username=?').bind(name).first();
  const check=await verifyPassword127(String(b.credential||b.oldPassword||''),row?.password_salt||'00'.repeat(32),row?.password_hash||'',env);
  if(!row||row.password_login_enabled===0||!check.ok)throw new AppError('用户名或原密码不正确。忘记原密码：已绑定落雪的账号请用落雪登录，其他账号请联系管理员重置',401,'CREDENTIALS');
  const salt=random();
  await env.DB.batch([
   env.DB.prepare('UPDATE users SET password_hash=?,password_salt=? WHERE id=?').bind(await passwordHash(newPwd,salt,env),salt,row.id),
   env.DB.prepare('DELETE FROM sessions WHERE user_id=?').bind(row.id)
  ]);
  const user={id:row.id,username:row.username,display_name:row.display_name,qq:row.qq,qq_verified:!!(await env.DB.prepare("SELECT 1 FROM identities WHERE user_id=? AND provider='qq'").bind(row.id).first()),admin_access:isBoundAdmin222(row,env)};
  return json({ok:true,user,message:'密码重置成功，已自动登录'},200,{'Set-Cookie':await issueSession(user,env)});
 }
 if(path==='/api/auth/logout'&&method==='POST'){const token=request.headers.get('Cookie')?.match(/chuni_session=([a-f0-9]{64})/)?.[1];if(token&&env.DB)await env.DB.prepare('DELETE FROM sessions WHERE token_hash=?').bind(await hash(token)).run();return json({ok:true},200,{'Set-Cookie':cookie('',0)});}
 if(path==='/api/account'&&method==='PATCH'){const user=await session(request,env),b=await body(request),name=String(b.displayName||user.display_name).trim();if(!name||name.length>32)throw new AppError('显示名须为1–32个字符');await env.DB.prepare('UPDATE users SET display_name=? WHERE id=?').bind(name,user.id).run();return json({user:{...user,display_name:name,admin_access:isBoundAdmin222(user,env)}});}
 if(path==='/api/account'&&method==='DELETE'){
  const user=await session(request,env),b=await body(request,2048);
  await rateAuth(request,env,'auth');
  if(isBoundAdmin222(user,env))throw new AppError('站点管理员账号不能自助注销，请通过管理配置变更',403,'ADMIN_PROTECTED');
  if(String(b.confirmUsername||'').trim().toLowerCase()!==user.username)throw new AppError('请准确输入当前用户名以确认注销',400);
  const row=await env.DB.prepare('SELECT password_hash,password_salt,password_login_enabled FROM users WHERE id=?').bind(user.id).first();
  if(!row)throw new AppError('账号不存在',404);
  if(row.password_login_enabled!==0){
   const check=await verifyPassword127(b.password,row.password_salt,row.password_hash,env);
   if(!check.ok)throw new AppError('当前密码不正确，无法注销账号',403,'CREDENTIALS');
  }
  const ownImgs=(await env.DB.prepare('SELECT id,bytes FROM social_images100 WHERE owner_id=?').bind(user.id).all().catch(()=>({results:[]}))).results||[];
  await ensurePlayHistorySchema(env);
  const eraseOps=[await annualForgetUser(env,user.id),...await playImportEraseUser(env,user.id)];
  for(const img of ownImgs){
   eraseOps.push(env.DB.prepare('INSERT OR IGNORE INTO social_image_cleanup100(id,bytes,created_at) VALUES(?,?,?)').bind(img.id,Number(img.bytes)||0,Date.now()));
  }
  eraseOps.push(
   env.DB.prepare('DELETE FROM sessions WHERE user_id=?').bind(user.id),
   env.DB.prepare('DELETE FROM oauth_states WHERE user_id=?').bind(user.id),
   env.DB.prepare('DELETE FROM identities WHERE user_id=?').bind(user.id),
   env.DB.prepare('DELETE FROM user_todos WHERE user_id=?').bind(user.id),
   env.DB.prepare('DELETE FROM samples WHERE user_id=?').bind(user.id),
   env.DB.prepare('DELETE FROM sources WHERE user_id=?').bind(user.id),
   env.DB.prepare('DELETE FROM notifications100 WHERE user_id=?').bind(user.id),
   env.DB.prepare('DELETE FROM feedback_likes WHERE user_id=?').bind(user.id),
   env.DB.prepare('DELETE FROM comment_likes100 WHERE user_id=?').bind(user.id),
   env.DB.prepare('DELETE FROM feedback_comments WHERE user_id=?').bind(user.id),
   env.DB.prepare('DELETE FROM feedbacks WHERE user_id=?').bind(user.id),
   env.DB.prepare('DELETE FROM social_images100 WHERE owner_id=?').bind(user.id),
   env.DB.prepare('DELETE FROM qq_bot_contexts149 WHERE qq_id=?').bind(PROFILE_CARD_CTX_PREFIX236+user.id),
   env.DB.prepare('DELETE FROM qq_bot_contexts149 WHERE qq_id=?').bind('growth_arch238:'+user.id),
   env.DB.prepare('DELETE FROM users WHERE id=?').bind(user.id)
  );
  await env.DB.prepare('DELETE FROM source_playlogs WHERE user_id=?').bind(user.id).run().catch(()=>{});
  await env.DB.batch(eraseOps);
  await socialCleanup100(env,true).catch(()=>{});
  return json({ok:true,deleted:true,message:'账号及云端凭据、成绩与样本已彻底清除'},200,{'Set-Cookie':cookie('',0)});
 }
 if(path==='/api/sync'&&method==='POST'){await session(request,env);await rateAuth(request,env,'sync');const b=await body(request);return json(await syncData(b,env));}
 if(path==='/api/import/history'&&method==='POST')return json(await savePlayImport(request,env));
 if(path==='/api/import/history'&&method==='GET')return json(await listPlayImports(env,(await session(request,env)).id));
 const historyRoute=path.match(/^\/api\/import\/history\/([a-z0-9-]+)$/);
 if(historyRoute&&method==='DELETE')return json(await deletePlayImport(request,env,await session(request,env),historyRoute[1]));
 if(path==='/api/import/file'&&method==='POST'){const saved=await importFileData(request,env);if(saved.sourceId)await source79Success(saved.sourceId,saved,env,!!saved.meta.fromImports);return json(saved);}
 const undoImportRoute=path.match(/^\/api\/import\/file\/([a-z0-9-]+)\/undo$/);
 if(undoImportRoute&&method==='POST')return json(await undoFileImport(request,env,undoImportRoute[1]));
 if(path==='/api/import/csv'&&method==='POST'){
  const user=await session(request,env),b=await body(request,2200000);if(!Array.isArray(b.scores)||!b.scores.length||b.scores.length>20000)throw new AppError('请提供 1–20000 条成绩');const seen=new Set(),scores=[];
  for(const r of b.scores){const k=r?.id+':'+r?.level_index;if(!r||!Number.isSafeInteger(r.id)||r.id<0||!Number.isInteger(r.level_index)||r.level_index<0||r.level_index>5||!Number.isInteger(r.score)||r.score<0||r.score>1010000||seen.has(k)||![null,undefined,'fullcombo','alljustice','alljusticecritical'].includes(r.full_combo)||!(r.full_chain==null||isFullChain(r.full_chain)))throw new AppError('成绩数据无效或存在重复谱面');const clean=typeof sanitizeScoreRecord127==='function'?sanitizeScoreRecord127(r):r;if(!clean)throw new AppError('存在超出谱面物量计分边界的异常分数，请检查导入文件');seen.add(k);scores.push({id:r.id,level_index:r.level_index,score:r.score,full_combo:clean.full_combo,full_chain:clean.full_chain,...(r.entered===true?{entered:true}:{}),...typeof r.song_name==='string'&&r.song_name.trim()?{song_name:r.song_name.trim().slice(0,160)}:{}});}
  const count=await env.DB.prepare("SELECT COUNT(*) n FROM sources WHERE user_id=? AND provider!='manual'").bind(user.id).first();if(count.n>=8)throw new AppError('每个账号最多保存8个数据源');const id=crypto.randomUUID(),now=Date.now(),name=String(b.name||'CSV 导入成绩').trim().slice(0,32)||'CSV 导入成绩',payload={player:{name,rating:null,rating_possession:'normal'},scores,recents:[],partial:true,meta:{provider:'CSV 导入',version:versionOf(env),readAt:new Date(now).toISOString(),warnings:['CSV 仅包含文件中记录；Rating 和未导入谱面不代表游戏实际数据。']}};
  await keepServerView(user.id,env);
  await env.DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,summary_meta,source_tag,sample_eligible,synced_at) VALUES(?,?,?,?,?,?,?,?,'other',0,?)").bind(id,user.id,'csv','csv',id,await seal({mode:'csv'},env),JSON.stringify(payload),sourceSummaryMetaJSON('csv','csv',id,payload),now).run();await syncSourceLeaderboardCharts107(id,scores,now,env).catch(()=>{});await setActiveSourceAndSyncSample(user,id,env).catch(()=>{});return json({...payload,sourceId:id,preferences:{}});
 }
 if(path==='/api/sources'&&method==='GET'){const user=await session(request,env);return json({sources:await listSources(user,env,ctx)});}
 if(path==='/api/sources'&&method==='POST'){const user=await session(request,env),b=await body(request);await rateAuth(request,env,'sync');const count=await env.DB.prepare("SELECT COUNT(*) n FROM sources WHERE user_id=? AND provider!='manual'").bind(user.id).first();if(count.n>=8)throw new AppError('每个账号最多保存8个数据源');return json(await saveSource(user,b,await syncData(b,env,{ctx}),env,ctx));}
 if(path==='/api/recents/merged'&&method==='GET'){
  const user=await session(request,env);
  const {page,limit,q,songIds}=parsePlaylogQueryParams(u);
  const rawSourceIds=String(u.searchParams.get('sourceIds')||'').trim();
  const requestedIds=rawSourceIds?[...new Set(rawSourceIds.split(',').map(s=>s.trim()).filter(s=>/^[a-z0-9-]{4,64}$/i.test(s)))]:[];
  const allOwned=(await env.DB.prepare("SELECT id,user_id,provider,mode,friend_code,preferences,summary_meta,synced_at FROM sources WHERE user_id=? AND provider!='manual' ORDER BY synced_at DESC").bind(user.id).all()).results||[];
  const sourceRows=requestedIds.length?allOwned.filter(s=>requestedIds.includes(String(s.id))):allOwned;
  return json(await querySourcePlaylogs(env,{userId:user.id,sourceRows,page,limit,q,songIds}),200,{'Cache-Control':'private, no-store'});
 }
 const chartScoreRoute=path.match(/^\/api\/sources\/([a-z0-9-]+)\/scores\/([0-9]+)\/([0-4])(?:\/(restore))?$/);
 if(chartScoreRoute&&((!chartScoreRoute[4]&&['PATCH','DELETE'].includes(method))||(chartScoreRoute[4]&&method==='POST')))return json(await mutateSourceScore(request,env,chartScoreRoute[1],chartScoreRoute[2],chartScoreRoute[3],!!chartScoreRoute[4]));
 const sourceRoute=path.match(/^\/api\/sources\/([a-z0-9-]+)(?:\/(sync|recents|sample|preferences|tag|server|trophies|characters|verify-board))?$/);
 if(sourceRoute){const user=await session(request,env),source=await ownedSource(sourceRoute[1],user,env),action=sourceRoute[2];if(source.provider==='manual')throw new AppError('没有找到该数据源',404);
  if(action==='recents'&&method==='GET'){const {page,limit,q,songIds}=parsePlaylogQueryParams(u);return json(await querySourcePlaylogs(env,{userId:user.id,sourceRows:[source],page,limit,q,songIds}),200,{'Cache-Control':'private, no-store'});}
  if(action==='trophies'&&(method==='GET'||method==='PUT'))return sourceTrophyInventory109(request,source,env);
  if(action==='characters'&&(method==='GET'||method==='POST'))return handleSourceCharacters137(request,source,user,env);
  if(method==='DELETE'&&!action)return json(await deleteHistorySource(env,user,source,u.searchParams.get('history')==='delete'));
  // A character sync rewrites the payload without a new synced_at, so its own time is part of the tag.
  if(method==='GET'&&!action){const pSig=prefSig108(source.preferences),scoreRev=(()=>{try{return Number(JSON.parse(source.preferences||'{}')._scoreRevision)||0;}catch{return 0;}})(),charsAt=(/"charactersReadAt":"([^"]*)"/.exec(source.payload||'')?.[1]||'').replace(/\D/g,''),etag=`"src-${source.id}-${source.synced_at}-${charsAt}-${scoreRev}-${source.source_tag||'cn_arcade'}-${Number(source.sample_opted_out||0)}-${pSig}-t300"`;if((request.headers.get('If-None-Match')||'').includes(etag))return new Response(null,{status:304,headers:{...security,'ETag':etag,'Cache-Control':'private, no-cache','Vary':'Cookie'}});return json(historySourceView(source),200,{'ETag':etag,'Cache-Control':'private, no-cache','Vary':'Cookie'});}
  if(action==='server'&&method==='PATCH')return json(await assignSourceServer(request,source,user,env));
  if(action==='tag'&&method==='PATCH'){
   if(!FILE_IMPORT_PROVIDERS.includes(source.provider))throw new AppError('同步档案固定使用国服归属');
   const b=await body(request,1024),tag=String(b.sourceTag||'');if(!['cn_arcade','hand','other'].includes(tag))throw new AppError('数据源归属标签无效');
   const payload=JSON.parse(source.payload||'{}'),elig=sourceSampleEligible(source.provider,source.mode,payload,tag);
   await env.DB.prepare('UPDATE sources SET source_tag=?,sample_eligible=? WHERE id=? AND user_id=?').bind(tag,elig,source.id,user.id).run();
   if(!elig)await env.DB.prepare('DELETE FROM samples WHERE source_id=? AND user_id=?').bind(source.id,user.id).run().catch(()=>{});
   else await syncSampleAfterSourceChange(source.id,user,env).catch(()=>{});
   return json({ok:true,sourceTag:tag,sampleEligible:Boolean(elig)});
  }
  if(action==='preferences'&&method==='PATCH'){const pref=await body(request,150000),previousPreferences=sourcePreferenceData(source);
   const hasLibReg=Object.hasOwn(pref,'libraryRegion'),hasConstVer=Object.hasOwn(pref,'constantVersion');
   let nextLibraryRegion=normalizeSavedLibraryRegion(previousPreferences.libraryRegion);
   if(hasLibReg){
    if(pref.libraryRegion===null||pref.libraryRegion===''){nextLibraryRegion=null;}
    else{nextLibraryRegion=normalizeSavedLibraryRegion(pref.libraryRegion);if(!nextLibraryRegion)throw new AppError('曲库区域参数无效',400,'INVALID_LIBRARY_REGION');}
   }
   let nextConstantVersion=normalizeSavedConstantVersion(previousPreferences.constantVersion);
   if(hasConstVer){
    if(pref.constantVersion===null||pref.constantVersion===''){nextConstantVersion=null;}
    else{nextConstantVersion=normalizeSavedConstantVersion(pref.constantVersion);if(!nextConstantVersion)throw new AppError('定数版本参数无效',400,'INVALID_CONSTANT_VERSION');}
   }
   const prefKeys=Object.keys(pref||{});
   if(prefKeys.length>0&&prefKeys.every(k=>k==='libraryRegion'||k==='constantVersion')){
    const nextVisible={...publicSourcePreferences(previousPreferences)};
    if(nextLibraryRegion)nextVisible.libraryRegion=nextLibraryRegion;else delete nextVisible.libraryRegion;
    if(nextConstantVersion)nextVisible.constantVersion=nextConstantVersion;else delete nextVisible.constantVersion;
    const savedPreferences=await persistProfilePreferences(source,user,env,nextVisible);
    return json({preferences:savedPreferences,prefSig:prefSig108(savedPreferences)});
   }
   const payload=JSON.parse(source.payload),boards=['none','silver','gold','platina','rainbow','kiwami'];const syncedBoard=syncedAccountBoard({provider:source.provider,player:payload?.player});let maxBoard=syncedBoard||normalizePossessionBoard108(payload?.player?.rating_possession);if(['lxns','fish','direct','rinnet','shironet','munet'].includes(source.provider)){const boardCheck=await computeUserEarnedBoard259(env,user,source,payload);if(boardCheck.earned){const earned=normalizePossessionBoard108(boardCheck.earned),curBoard=normalizePossessionBoard108(maxBoard);const curIdx=Math.max(0,boards.indexOf(curBoard)),earnedIdx=Math.max(0,boards.indexOf(earned));maxBoard=earned==='kiwami'?earned:(syncedBoard?(boards[Math.max(curIdx,earnedIdx)]||'none'):(boards[curIdx<=0?earnedIdx:Math.min(curIdx,earnedIdx)]||'none'));}}const vaultMeta421=typeof readUserCollectionMeta==='function'?await readUserCollectionMeta(env,user.id):null;if(vaultMeta421?.maxEarnedBoard&&typeof maxBoardRankName==='function'){maxBoard=maxBoardRankName(maxBoard,vaultMeta421.maxEarnedBoard);}const max=Math.max(0,boards.indexOf(maxBoard));
   // Never block a title/avatar/lock-list save because the client still holds a stale
   // (pre-07:00) catalog and sends a higher board than the data currently proves.
   // Missing board = keep the stored one; a board above the verified cap is clamped down.
   const srcPref=previousPreferences;
   const rawBoard=(pref.board==null||pref.board==='')?srcPref.board:pref.board;
   if(rawBoard!=null&&rawBoard!==''&&!boards.includes(String(rawBoard)))throw new AppError('底板参数无效',400,'INVALID_BOARD');
   let chosenBoard=normalizePossessionBoard108(rawBoard??maxBoard);
   if(boards.indexOf(chosenBoard)>max)chosenBoard=boards[max];
   const isValidSourceAvatar304=aid=>aid==='custom-penguin-244'||avatarById.has(aid);
   // Partial payloads (trophy-only / board-only / unlock-only saves) must not wipe or
   // invalidate the stored avatar; only an explicitly provided bad avatar is rejected.
   const nextAvatar=(pref.avatar==null||pref.avatar==='')
    ?(isValidSourceAvatar304(previousPreferences.avatar)?previousPreferences.avatar:DEFAULT_AVATAR_ID)
    :String(pref.avatar);
   if(!isValidSourceAvatar304(nextAvatar))throw new AppError('头像选项无效');
   const explicitClearAvatarData=Object.hasOwn(pref,'avatarData')&&(pref.avatarData===null||pref.avatarData==='');
   const switchedToCatalogAvatar=pref.avatar!=null&&pref.avatar!==''&&nextAvatar!=='custom-penguin-244'&&!Object.hasOwn(pref,'avatarData')&&Boolean(previousPreferences.avatarData);
   const nextAvatarData=(explicitClearAvatarData||switchedToCatalogAvatar)
    ?null
    :(Object.hasOwn(pref,'avatarData')?pref.avatarData:previousPreferences.avatarData);
   if(nextAvatarData&&(!/^data:image\/(?:webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(nextAvatarData)||nextAvatarData.length>130000))throw new AppError('头像格式或大小无效');
   let ownedTrophiesCache297=null,otherRecordsLoaded297=false,trophyRecords297=null;
   const ensureOwnedTrophies297=async()=>{if(!ownedTrophiesCache297)ownedTrophiesCache297=await sourceOwnedTrophies109(source,payload,env);return ownedTrophiesCache297;};
   const validateAchievedTrophy297=async tid=>{
    const t=PROFILE_TROPHIES.trophies.find(item=>Number(item.id)===tid);
    if(!t?.required?.length)throw new AppError('称号条件尚未全部完成',403,'LOCKED_TROPHY');
    if(!trophyRecords297)trophyRecords297=new Map(applyScoreOverrides(payload.scores,sourcePreferenceData(source)._scoreOverrides).map(r=>[r.id+':'+r.level_index,r]));
    const ranks=['d','c','b','bb','bbb','a','aa','aaa','s','sp','ss','ssp','sss','sssp'],lampRank={fullcombo:1,alljustice:2,alljusticecritical:3},scoreRank=r=>[['sssp',1009000],['sss',1007500],['ssp',1005000],['ss',1000000],['sp',990000],['s',975000],['aaa',950000],['aa',925000],['a',900000],['bbb',800000],['bb',700000],['b',600000],['c',500000],['d',0]].find(x=>r.score>=x[1])?.[0]||r.rank;
    const checkComplete=()=>t.required.every(rule=>(rule.songs||[]).every(song=>(rule.difficulties||[]).every(d=>{const r=trophyRecords297.get(song.id+':'+d);return r&&(!rule.rank||ranks.indexOf(scoreRank(r))>=ranks.indexOf(rule.rank))&&(!rule.full_combo||(rule.full_combo==='alljustice'?['alljustice','alljusticecritical'].includes(r.full_combo):rule.full_combo==='fullcombo'?['fullcombo','alljustice','alljusticecritical'].includes(r.full_combo):r.full_combo===rule.full_combo))})));
    let complete=checkComplete();
    if(!complete&&!otherRecordsLoaded297){
     otherRecordsLoaded297=true;
     try{const otherRows=await env.DB.prepare("SELECT payload,preferences FROM sources WHERE user_id=? AND id!=? AND provider!='manual'").bind(user.id,source.id).all();for(const orow of (otherRows.results||[])){const opay=JSON.parse(orow.payload||'{}'),opref=sourcePreferenceData(orow);for(const r of applyScoreOverrides(opay.scores||[],opref._scoreOverrides||{})){const k=r.id+':'+r.level_index,prev=trophyRecords297.get(k);if(!prev){trophyRecords297.set(k,{...r});}else{const bestScore=Math.max(Number(prev.score??-1),Number(r.score??-1));const bestLamp=(lampRank[r.full_combo]||0)>(lampRank[prev.full_combo]||0)?r.full_combo:prev.full_combo;trophyRecords297.set(k,{...prev,...(bestScore>=0?{score:bestScore}:{}),full_combo:bestLamp});}}}}catch{}
     complete=checkComplete();
    }
    if(!complete)throw new AppError('称号条件尚未全部完成',403,'LOCKED_TROPHY');
   };
   const resolveTrophySlotPref297=async(idKey,dispKey)=>{
    const rawId=Object.hasOwn(pref,idKey)?(pref[idKey]!==null&&pref[idKey]!==''?Number(pref[idKey]):null):(previousPreferences[idKey]??null);
    const nextId=Number.isFinite(rawId)?(ownedTrophyCatalogById299().get(rawId)?.id??rawId):null;
    if(nextId===null||nextId===0)return {id:nextId,display:null};
    const unchanged=previousPreferences[idKey]!=null&&Number(previousPreferences[idKey])===nextId;
    if(unchanged){const prevDisp=previousPreferences[dispKey]||null;return {id:nextId,display:prevDisp&&typeof reconcileTrophyWithCatalog299==='function'?reconcileTrophyWithCatalog299(prevDisp,payload?.scores):prevDisp};}
    const owned=(await ensureOwnedTrophies297()).find(t=>Number(t.id)===nextId)||null;
    if(owned)return {id:nextId,display:owned};
    await validateAchievedTrophy297(nextId);
    return {id:nextId,display:null};
   };
   const slot0Trophy297=await resolveTrophySlotPref297('trophyId','trophyDisplay');
   const slot1Trophy297=await resolveTrophySlotPref297('trophySub1Id','trophySub1Display');
   const slot2Trophy297=await resolveTrophySlotPref297('trophySub2Id','trophySub2Display');
   const nextTrophyId=slot0Trophy297.id,trophyDisplay=slot0Trophy297.display;
   const opExclusions=await validateOPExclusions(pref,previousPreferences,env);const rawDisplayName=Object.hasOwn(pref,'displayName')?pref.displayName:previousPreferences.displayName??'';if(typeof rawDisplayName!=='string'||rawDisplayName.trim().length>64||/[\p{Cc}]/u.test(rawDisplayName.trim()))throw new AppError('显示名称须为 64 字以内的单行文字');const displayName=rawDisplayName.trim();const parsePct=raw=>{if(raw==null||raw==='')return null;const tn=Number(raw);if(!Number.isFinite(tn)||tn<=0||tn>100)throw new AppError('目标 OP 百分比须在 0.01～100 之间');return Number(tn.toFixed(2));};const targetOpPct=parsePct(Object.hasOwn(pref,'targetOpPct')?pref.targetOpPct:null);const categoryTargetOpPct=parsePct(Object.hasOwn(pref,'categoryTargetOpPct')?pref.categoryTargetOpPct:null);const rawTitleGoal=Object.hasOwn(pref,'titleGoalId')?pref.titleGoalId:previousPreferences.titleGoalId??null;const titleGoalId=rawTitleGoal==null||rawTitleGoal===''?null:Number(rawTitleGoal);if(titleGoalId!==null&&!PROFILE_TROPHIES.trophies.some(t=>Number(t.id)===titleGoalId))throw new AppError('称号目标无效');const autoSyncAvatar=Object.hasOwn(pref,'autoSyncAvatar')?Boolean(pref.autoSyncAvatar):previousPreferences.autoSyncAvatar!==false;const autoSyncTrophy=Object.hasOwn(pref,'autoSyncTrophy')?Boolean(pref.autoSyncTrophy):previousPreferences.autoSyncTrophy!==false;const cleanClassEmblem=raw=>{if(!raw||typeof raw!=='object')return null;const parseField=v=>{if(v===undefined||v===null||v===''||v==='auto')return null;const n=Number(v);if(!Number.isInteger(n)||n<0||n>6)throw new AppError('段位标识参数无效');return n;};const b=parseField(raw.base),m=parseField(raw.medal);return b===null&&m===null?null:{...(b!==null?{base:b}:{}),...(m!==null?{medal:m}:{})};};const classEmblem=Object.hasOwn(pref,'classEmblem')?cleanClassEmblem(pref.classEmblem):cleanClassEmblem(previousPreferences.classEmblem);const boardManual=boards.indexOf(chosenBoard)<max;const preferences={...displayName?{displayName}:{},...opExclusions,board:chosenBoard,...boardManual?{boardManual:true}:{},avatar:nextAvatar,trophyId:nextTrophyId,...trophyDisplay?{trophyDisplay}:{},...(slot1Trophy297.id!==null?{trophySub1Id:slot1Trophy297.id}:{}),...(slot1Trophy297.display?{trophySub1Display:slot1Trophy297.display}:{}),...(slot2Trophy297.id!==null?{trophySub2Id:slot2Trophy297.id}:{}),...(slot2Trophy297.display?{trophySub2Display:slot2Trophy297.display}:{}),...nextAvatarData?{avatarData:nextAvatarData}:{},hideFriendCode:Boolean(pref.hideFriendCode??previousPreferences.hideFriendCode??true),autoSyncAvatar,...(autoSyncTrophy===false?{autoSyncTrophy:false}:{}),...classEmblem?{classEmblem}:{},...Object.hasOwn(pref,'showCharacterLevel')?{showCharacterLevel:pref.showCharacterLevel===true}:{},...(Object.hasOwn(pref,'showHomePenguin')?{showHomePenguin:pref.showHomePenguin!==false}:(previousPreferences.showHomePenguin===false?{showHomePenguin:false}:{})),...targetOpPct!=null?{targetOpPct}:{},...categoryTargetOpPct!=null?{categoryTargetOpPct}:{},...titleGoalId!=null?{titleGoalId}:{},...nextLibraryRegion?{libraryRegion:nextLibraryRegion}:{},...nextConstantVersion?{constantVersion:nextConstantVersion}:{},...previousPreferences.quickSyncPriority?{quickSyncPriority:true}:{}};if(FILE_IMPORT_PROVIDERS.includes(source.provider))assertFileImportRowBudget(source.payload,source.credentials,JSON.stringify(preferences));const savedPreferences=await persistProfilePreferences(source,user,env,preferences);
   let rawStoredPref={};try{rawStoredPref=JSON.parse(source.preferences||'{}');}catch{}
   const hadLegacyLocks=rawStoredPref._opLocksEpoch!==OP_LOCKS_RESET_EPOCH&&Boolean(rawStoredPref.opExcludedSongs?.length||rawStoredPref.opExcludedCharts?.length||rawStoredPref.opUnlockedSongs?.length||rawStoredPref.opUnlockedCharts?.length);
   const prevLocks={opExcludedSongs:previousPreferences.opExcludedSongs||[],opExcludedCharts:previousPreferences.opExcludedCharts||[],...(previousPreferences.opUnlockedSongs?.length?{opUnlockedSongs:previousPreferences.opUnlockedSongs}:{}),...(previousPreferences.opUnlockedCharts?.length?{opUnlockedCharts:previousPreferences.opUnlockedCharts}:{})};
   if((hadLegacyLocks||JSON.stringify(opExclusions)!==JSON.stringify(prevLocks))&&['lxns','fish','direct'].includes(source.provider)&&!sourceOverseasRegion(source.provider,payload)){
    try{
     const metrics=await computeCnStandardMetrics107(payload.scores||[],savedPreferences,env);
     let summary={};try{summary=JSON.parse(source.summary_meta||'{}');}catch{}
     const nextSummary={...summary};
     if(Number.isFinite(metrics.cnOp))nextSummary.cnOp=metrics.cnOp;
     if(Number.isFinite(metrics.cnOpMax))nextSummary.cnOpMax=metrics.cnOpMax;
     if(Number.isFinite(metrics.cnOpMaxBase))nextSummary.cnOpMaxBase=metrics.cnOpMaxBase;
     if(Number.isFinite(metrics.cnOpPct))nextSummary.cnOpPct=metrics.cnOpPct;else delete nextSummary.cnOpPct;
     await env.DB.prepare('UPDATE sources SET summary_meta=? WHERE id=? AND user_id=?').bind(JSON.stringify(nextSummary),source.id,user.id).run();
    }catch{}
   }
   if(typeof propagateUserCosmeticsToSources==='function'){
    const explicitCosmeticKeys=USER_COSMETIC_PROPAGATE_KEYS.filter(k=>Object.hasOwn(pref,k)||(k==='boardManual'&&Object.hasOwn(pref,'board'))||(k==='trophyDisplay'&&Object.hasOwn(pref,'trophyId'))||(k==='trophySub1Display'&&Object.hasOwn(pref,'trophySub1Id'))||(k==='trophySub2Display'&&Object.hasOwn(pref,'trophySub2Id'))||(k==='avatarData'&&Object.hasOwn(pref,'avatar')&&pref.avatar!=='custom-penguin-244'));
    if(explicitCosmeticKeys.length)await propagateUserCosmeticsToSources(env,user.id,source.id,savedPreferences,explicitCosmeticKeys);
   }
   // Leaderboards only change at their scheduled refresh; profile edits show up in the next round.
   return json({preferences:savedPreferences,prefSig:prefSig108(savedPreferences)});}
  if(action==='verify-board'&&method==='POST'){
    const boards=['none','silver','gold','platina','rainbow','kiwami'];
    let payload={};
    try{payload=JSON.parse(source.payload||'{}');}catch{}
    const verified=await computeUserEarnedBoard259(env,user,source,payload);
    const earned=verified.earned;
    const syncedBoard=syncedAccountBoard({provider:source.provider,player:payload?.player});
    const cur=syncedBoard||normalizePossessionBoard108(payload?.player?.rating_possession);
    let board=cur;
    if(earned){
     const earnedBoard=normalizePossessionBoard108(earned),curIdx=Math.max(0,boards.indexOf(normalizePossessionBoard108(cur))),earnedIdx=Math.max(0,boards.indexOf(earnedBoard));
     board=earnedBoard==='kiwami'?earnedBoard:(syncedBoard?(boards[Math.max(curIdx,earnedIdx)]||'none'):(boards[curIdx<=0?earnedIdx:Math.min(curIdx,earnedIdx)]||'none'));
    }
    const vaultMetaV=typeof readUserCollectionMeta==='function'?await readUserCollectionMeta(env,user.id):null;
    if(vaultMetaV?.maxEarnedBoard&&typeof maxBoardRankName==='function'){board=maxBoardRankName(board,vaultMetaV.maxEarnedBoard);}
    if((earned||syncedBoard)&&typeof recordUserCollectionMeta==='function'){
     await recordUserCollectionMeta(env,user.id,{earnedBoard:board}).catch(()=>{});
    }
    let summary={};try{summary=JSON.parse(source.summary_meta||'{}');}catch{}
    // Unknown (partial data) must not overwrite an existing verified board with "none".
    if(earned&&summary.earnedBoard!==board){
     summary={...summary,earnedBoard:board,boardVerifiedAt:Date.now()};
     try{await env.DB.prepare('UPDATE sources SET summary_meta=? WHERE id=? AND user_id=?').bind(JSON.stringify(summary),source.id,user.id).run();}catch{}
    }
    return json({ok:true,board,earned:earned??null,unlocked:cur},200,{...security,'Cache-Control':'private, no-store'});
   }
   if(action==='sample'&&method==='POST'&&source.mode==='prod-snapshot')throw new AppError('快照不参与群体样本',403,'SNAPSHOT_ONLY');
   if(action==='sample'&&method==='POST')return json(await updateSample(source,user,env,{explicit:true,makeActive:true}));
  if(action==='sample'&&method==='DELETE'){await env.DB.batch([env.DB.prepare('UPDATE sources SET sample_opted_out=1 WHERE id=? AND user_id=?').bind(source.id,user.id),env.DB.prepare('DELETE FROM samples WHERE source_id=? AND user_id=?').bind(source.id,user.id)]);return json({ok:true,sampleOptedOut:true});}
  if(action==='sync'&&method==='POST')return json(await syncSource79(source,user,env,ctx,Date.now()));
 }
 if(path==='/api/account/active-source'&&method==='POST'){
  const user=await session(request,env),b=await body(request,1024);
  return json(await setActiveSourceAndSyncSample(user,b?.sourceId||null,env));
 }
 if(path==='/api/account/quick-sync'&&method==='POST'){
  const user=await session(request,env),b=await body(request);
  const quickSyncSourceId=await setQuickSyncPriority(user,b?.sourceId||null,env);
  return json({ok:true,quickSyncSourceId});
 }
 if(path==='/api/account/password'&&method==='POST'){
  const user=await session(request,env),b=await body(request);await rateAuth(request,env,'auth');
  const row=await env.DB.prepare('SELECT password_hash,password_salt FROM users WHERE id=?').bind(user.id).first();
  const newPwd=b.newPassword||b.password;
  if(b.confirmPassword&&b.confirmPassword!==newPwd)throw new AppError('两次输入的新密码不一致',400);
  if(!validPassword(newPwd)||!(await verifyPassword127(b.oldPassword,row.password_salt,row.password_hash,env)).ok)throw new AppError('原密码不正确，或新密码不足10位',400);
  const salt=random();
  await env.DB.batch([env.DB.prepare('UPDATE users SET password_hash=?,password_salt=? WHERE id=?').bind(await passwordHash(newPwd,salt,env),salt,user.id),env.DB.prepare('DELETE FROM sessions WHERE user_id=?').bind(user.id)]);
  return json({ok:true,message:'密码已成功重置，其他设备已退出'},200,{'Set-Cookie':await issueSession(user,env)});
 }
 if(path==='/api/account/qq'&&method==='DELETE'){const user=await session(request,env);await env.DB.prepare("DELETE FROM identities WHERE user_id=? AND provider='qq'").bind(user.id).run();return json({ok:true});}
 if(path==='/api/oauth/qq/start'&&method==='GET'){const user=await session(request,env);if(!env.QQ_CLIENT_ID||!env.QQ_CLIENT_SECRET)throw new AppError('QQ互联应用尚未配置；填写QQ号只保存联系资料，不验证身份',503,'QQ_CONFIG');const state=random();await env.DB.prepare('INSERT INTO oauth_states(state_hash,user_id,verifier,expires_at) VALUES(?,?,?,?)').bind(await hash(state),user.id,await seal({provider:'qq'},env),Date.now()+600000).run();const auth=new URL('https://graph.qq.com/oauth2.0/authorize');for(const[k,v]of Object.entries({response_type:'code',client_id:env.QQ_CLIENT_ID,redirect_uri:u.origin+'/oauth/qq/callback',state,scope:'get_user_info'}))auth.searchParams.set(k,v);return Response.redirect(auth.href,302);}
 if(path==='/oauth/qq/callback'){const user=await session(request,env),state=u.searchParams.get('state')||'',code=u.searchParams.get('code'),row=await env.DB.prepare('DELETE FROM oauth_states WHERE state_hash=? AND user_id=? AND expires_at>? RETURNING verifier').bind(await hash(state),user.id,Date.now()).first();if(!row||!code||(await unseal(row.verifier,env)).provider!=='qq')throw new AppError('QQ授权已取消或已过期',400,'OAUTH_STATE');const tokenURL=new URL('https://graph.qq.com/oauth2.0/token');for(const[k,v]of Object.entries({grant_type:'authorization_code',client_id:env.QQ_CLIENT_ID,client_secret:env.QQ_CLIENT_SECRET,code,redirect_uri:u.origin+'/oauth/qq/callback',fmt:'json',need_openid:'1'}))tokenURL.searchParams.set(k,v);const response=await fetch(tokenURL,{signal:AbortSignal.timeout(15000)}),token=await response.json();if(!response.ok||token.error||!token.access_token)throw new AppError('QQ授权交换失败，请重新绑定',502,'QQ_EXCHANGE');let openid=token.openid;if(!openid){const me=new URL('https://graph.qq.com/oauth2.0/me');me.searchParams.set('access_token',token.access_token);me.searchParams.set('fmt','json');const identity=await(await fetch(me,{signal:AbortSignal.timeout(15000)})).json();if(String(identity.client_id)!==String(env.QQ_CLIENT_ID))throw new AppError('QQ应用身份不匹配',403);openid=identity.openid;}if(!/^[a-z0-9]{16,128}$/i.test(openid||''))throw new AppError('QQ未返回有效身份',502);const other=await env.DB.prepare("SELECT user_id FROM identities WHERE provider='qq' AND subject=?").bind(openid).first();if(other&&other.user_id!==user.id)throw new AppError('该QQ已关联其他账号',409);await env.DB.prepare("INSERT INTO identities(provider,subject,user_id,created_at) VALUES('qq',?,?,?) ON CONFLICT(user_id,provider) DO UPDATE SET subject=excluded.subject,created_at=excluded.created_at").bind(openid,user.id,Date.now()).run();return Response.redirect(u.origin+'/?linked=qq#profile',303);}
 const lbAvatarRoute=path.match(/^\/api\/leaderboard\/avatar\/([a-z0-9_-]{4,80})$/i);
 if(lbAvatarRoute&&method==='GET')return await handleLeaderboardAvatar108(request,env,lbAvatarRoute[1]);
 if(path==='/api/leaderboard'&&method==='GET')return await handleLeaderboardAPI107(request,env,u,ctx);
 if(path==='/api/community/chunisupport'&&method==='GET'){
  const band=u.searchParams.get('band');
  if(band){
   const rev=typeof BUILD_INFO!=='undefined'?BUILD_INFO.appRevision:'v166';
   const edgeCache=globalThis.caches?.default;
   const edgeKey=edgeCache?new Request(new URL(`/api/community/chunisupport?band=${encodeURIComponent(band)}&v=${rev}`,u.origin).href):null;
   const bypassEdge=/no-cache|no-store/i.test(request.headers.get('Cache-Control')||'');
   if(edgeCache&&edgeKey&&!bypassEdge){try{const hit=await edgeCache.match(edgeKey);if(hit)return edgeHit139(request,hit);}catch{}}
   const bd=await chunisupportBand107(band,env);
   const resp=await etagJSON(bd,'public, max-age=300, s-maxage=900, stale-while-revalidate=3600','csband-'+bd.band);
   if(edgeCache&&edgeKey&&resp.status===200&&ctx?.waitUntil)ctx.waitUntil(edgeCache.put(edgeKey,resp.clone()).catch(()=>{}));
   return resp;
  }
  return json(await chunisupportChartStats107(u.searchParams.get('songId'),u.searchParams.get('difficulty'),env),200,{'Cache-Control':'public,max-age=3600'});
 }
 if(path==='/api/community/chunirec'&&method==='GET'){
  const rev=typeof BUILD_INFO!=='undefined'?BUILD_INFO.appRevision:'v166';
  const edgeCache=globalThis.caches?.default;
  const cols=u.searchParams.get('cols')==='1';
  const edgeKey=edgeCache?new Request(new URL(`/api/community/chunirec?v=${rev}${cols?'&cols=1':''}`,u.origin).href):null;
  if(edgeCache&&edgeKey){try{const hit=await edgeCache.match(edgeKey);if(hit)return edgeHit139(request,hit);}catch{}}
  const cr=await publicChunirec();
  const resp=await etagJSON(cr,'public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400',cols?'chunirec-cols':'chunirec',()=>cols?{...cr,charts:packRows(cr.charts)}:cr);
  if(edgeCache&&edgeKey&&resp.status===200&&ctx?.waitUntil)ctx.waitUntil(edgeCache.put(edgeKey,resp.clone()).catch(()=>{}));
  return resp;
 }
 if(path==='/api/community'&&method==='GET'){
  const version=Number(u.searchParams.get('version')||versionOf(env));
  const low=u.searchParams.get('ratingMin'),high=u.searchParams.get('ratingMax'),rawBand=u.searchParams.get('band');
  const min=low===null?null:Number(low),max=high===null?null:Number(high),band=rawBand&&Number.isFinite(Number(rawBand))?Number(rawBand):null;
  const compact=u.searchParams.get('format')==='compact';
  if(!Number.isInteger(version)||version<1||version>99999)throw new AppError('版本无效');
  if((low!==null||high!==null)&&(!low?.trim()||!high?.trim()||!Number.isFinite(min)||!Number.isFinite(max)||min<0||max>30||min>max))throw new AppError('Rating 范围无效');
  const edgeCache=globalThis.caches?.default;
  const bypassEdge=/no-cache|no-store/i.test(request.headers.get('Cache-Control')||'')||u.searchParams.get('fresh')==='1';
  const normMin=min===null?'':String(min),normMax=max===null?'':String(max),normBand=band===null?'':String(band);
  const edgeKey=edgeCache?new Request(new URL(`/api/community?version=${version}&ratingMin=${normMin}&ratingMax=${normMax}&band=${normBand}&compact=${compact?1:0}&scale=cn_b30_keys_ready`,u.origin).href):null;
  const cc='public, max-age=120, s-maxage=300, stale-while-revalidate=1800';
  if(edgeCache&&edgeKey&&!bypassEdge){
   try{
    const hit=await edgeCache.match(edgeKey);
    if(hit){
     const reqEtag=request.headers.get('If-None-Match')||'',hitEtag=hit.headers.get('ETag')||'';
     if(hitEtag&&reqEtag&&reqEtag.split(',').some(t=>t.trim()==='*'||t.trim().replace(/^W\//,'')===hitEtag))return new Response(null,{status:304,headers:{...security,'ETag':hitEtag,'Cache-Control':cc,'X-Community-Source':'edge-304'}});
     return hit;
    }
   }catch{}
  }
  const built=await communityStats109(env,version,min,max,band,compact,ctx,true,bypassEdge);
  const etag=`"${built.etag}"`;
  const srcHdr=built.sourceTag||'d1-live';
  if(srcHdr==='b30-pending'){
   return new Response(built.rawJsonText,{status:200,headers:{...security,'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Community-Source':srcHdr}});
  }
  if((request.headers.get('If-None-Match')||'').split(',').some(t=>t.trim()==='*'||t.trim().replace(/^W\//,'')===etag))return new Response(null,{status:304,headers:{...security,'ETag':etag,'Cache-Control':cc,'X-Community-Source':srcHdr}});
  const resp=new Response(built.rawJsonText,{status:200,headers:{...security,'Content-Type':'application/json; charset=utf-8','Cache-Control':cc,'ETag':etag,'X-Community-Source':srcHdr}});
  if(edgeCache&&edgeKey&&ctx?.waitUntil)ctx.waitUntil(edgeCache.put(edgeKey,resp.clone()).catch(()=>{}));
  return resp;
 }
 const socialResponse100=await socialAPI100(request,env,u,ctx);if(socialResponse100)return socialResponse100;
 if(typeof collectiblesAPI==='function'){const colRes=await collectiblesAPI(request,env,u,ctx);if(colRes)return colRes;}
 if(typeof challengesAPI==='function'){const challengeRes=await challengesAPI(request,env,u,ctx);if(challengeRes)return challengeRes;}
 if(typeof teamsAPI==='function'){const teamRes=await teamsAPI(request,env,u,ctx);if(teamRes)return teamRes;}
 const showcaseRes199=await handleShowcaseAndRivals199(request,env,u);if(showcaseRes199)return showcaseRes199;
 if(path==='/api/admin/console/resync-rinnet'&&method==='POST'){
  requireDB(env);
  const adminToken=String(request.headers.get('x-admin-token')||'');
  const expected=env.ADMIN_TOKEN||(typeof process!=='undefined'?process.env.ADMIN_TOKEN:'');
  let authorized=Boolean(expected&&adminToken&&equal(adminToken,String(expected)));
  if(!authorized&&listBoundAdmins222(env).length){
   const pu=await session(request,env,false).catch(()=>null);
   authorized=isBoundAdmin222(pu,env);
  }
  if(!authorized)return json({error:'未授权'},401);
  const report=await runRinnetBatchResyncAndRefreshLb307(env,{force:true});
  return json(report);
 }
 if(path==='/api/admin/feedbacks'&&method==='GET'){
  if(!env.DB)return json({feedbacks:[]});
  const adminToken=String(request.headers.get('x-admin-token')||'');
  const expected=env.ADMIN_TOKEN||(typeof process!=='undefined'?process.env.ADMIN_TOKEN:'');
  if(!expected||!adminToken||!equal(adminToken,String(expected)))return json({error:'未授权'},401);
  await env.DB.prepare("UPDATE feedbacks SET anon_avatar_id = 'irodori-sd-04' WHERE anon_avatar_id = 'irodori-sd-02'").run().catch(()=>{});
  const rows=await env.DB.prepare("SELECT f.*,u.id AS real_user_id,u.username AS real_username,u.display_name AS real_display_name FROM feedbacks f LEFT JOIN users u ON u.id=f.user_id WHERE COALESCE(f.kind,'wish')='wish' ORDER BY f.id DESC LIMIT 300").all();
  return json({feedbacks:rows.results||[]});
 }
 if(path==='/app.css'||path==='/app.js'){
  const js=path==='/app.js',rev=typeof BUILD_INFO==='undefined'?'':js?BUILD_INFO.appRevision:BUILD_INFO.cssRevision;
  const headers={...security,'Content-Type':(js?'text/javascript':'text/css')+'; charset=utf-8','Cache-Control':rev&&u.searchParams.get('v')===rev?'public, max-age=31536000, immutable':'no-store, no-cache, must-revalidate'};
  // Cloudflare compresses quickly rather than well. The build stores both files as brotli 11 (prepare-cloudflare.mjs),
  // about a quarter smaller. Such a response must not be cloned: only encodeBody marks its body as already compressed.
  if(env?.ASSETS&&/\bbr\b/.test(request.cf?.clientAcceptEncoding||'')){
   const packed=await env.ASSETS.fetch(new Request(new URL(path+'.br',request.url)));
   if(packed.ok)return new Response(packed.body,{encodeBody:'manual',headers:{...headers,'Content-Encoding':'br','Vary':'Accept-Encoding'}});
  }
  return js?new Response(APP,{headers}):new Response(CSS,{headers});
 }
 if(path==='/theme-boot.js'){
  const a=ASSETS['theme-boot181'];
  if(a){
   const rev=typeof BUILD_INFO!=='undefined'?BUILD_INFO.themeBootRevision:'';
   const cacheHeader=rev&&u.searchParams.get('v')===rev?'public, max-age=31536000, immutable':'no-store, no-cache, must-revalidate';
   return new Response(Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0)),{headers:{...security,'Content-Type':'text/javascript; charset=utf-8','Cache-Control':cacheHeader}});
  }
 }
 if(path.startsWith('/theme-css/')&&path.endsWith('.css')){
  const name=path.slice(11,-4),a=ASSETS['theme-css-'+name];
  if(a){
   const rev=typeof BUILD_INFO!=='undefined'?BUILD_INFO.themeCssRevs?.[name]:'';
   const cacheHeader=rev&&u.searchParams.get('v')===rev?'public, max-age=31536000, immutable':'no-store, no-cache, must-revalidate';
   const etag=rev?`"tcss-${rev}-${name}"`:`"tcss-${name}"`;
   if((request.headers.get('If-None-Match')||'').includes(etag))return new Response(null,{status:304,headers:{...security,'ETag':etag,'Cache-Control':cacheHeader}});
   return new Response(Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0)),{headers:{...security,'ETag':etag,'Content-Type':'text/css; charset=utf-8','Cache-Control':cacheHeader}});
  }
 }
 if(path.startsWith('/chunks/')&&path.endsWith('.js')){
  const name=path.slice(8,-3),a=ASSETS['chunk-js-'+name];
  if(a){
   const rev=typeof BUILD_INFO!=='undefined'?BUILD_INFO.chunkJsRevs?.[name]:'';
   const cacheHeader=rev&&u.searchParams.get('v')===rev?'public, max-age=31536000, immutable':'no-store, no-cache, must-revalidate';
   const etag=rev?`"cjs-${rev}-${name}"`:`"cjs-${name}"`;
   if((request.headers.get('If-None-Match')||'').includes(etag))return new Response(null,{status:304,headers:{...security,'ETag':etag,'Cache-Control':cacheHeader}});
   return new Response(Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0)),{headers:{...security,'ETag':etag,'Content-Type':'text/javascript; charset=utf-8','Cache-Control':cacheHeader}});
  }
 }
 if(path==='/qq-bot/render'){
  // v232: Dedicated lightweight render shell — strips unused site CSS, preloads export + qqbot-render chunks in parallel with app.js, and enables browser HTTP caching.
  const expRev=typeof BUILD_INFO!=='undefined'&&BUILD_INFO.chunkJsRevs?.export?BUILD_INFO.chunkJsRevs.export:'';
  const csRev=typeof BUILD_INFO!=='undefined'&&BUILD_INFO.chunkJsRevs?.['creator-search']?BUILD_INFO.chunkJsRevs['creator-search']:'';
  const qrRev=typeof BUILD_INFO!=='undefined'&&BUILD_INFO.chunkJsRevs?.['qqbot-render']?BUILD_INFO.chunkJsRevs['qqbot-render']:'';
  const fontsTag=typeof RENDER_FONTS_CSS==='string'&&RENDER_FONTS_CSS?`<style>${RENDER_FONTS_CSS}</style>`:'';
  let renderHtml=(await readAppDocument(request,env)).replace(/<link[^>]+href="\/app\.css[^"]*"[^>]*>/i,fontsTag);
  const extraScripts=(csRev?`<script src="/chunks/creator-search.js?v=${csRev}" defer></script>`:'')+(expRev?`<script src="/chunks/export.js?v=${expRev}" defer></script>`:'')+(qrRev?`<script src="/chunks/qqbot-render.js?v=${qrRev}" defer></script>`:'');
  if(extraScripts){
   renderHtml=renderHtml.replace(/(<script[^>]+src="\/app\.js[^"]*"[^>]*><\/script>)/i,`$1${extraScripts}`);
  }
  return new Response(renderHtml,{headers:{...security,'Content-Type':'text/html; charset=utf-8','Cache-Control':'public, max-age=300'}});
 }
 if(path==='/'||path==='/index.html'){
  const baseRes=new Response(await readAppDocument(request,env),{headers:{...security,'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store, no-cache, must-revalidate','Vary':'Cookie'}});
  const rawCookie=request.headers.get('Cookie')||'';
  const cTheme=rawCookie.match(/(?:^|;\s*)chuni_art_theme=([a-z]{2,16})/)?.[1]||'';
  const cUi=rawCookie.match(/(?:^|;\s*)chuni_ui_style=(clean|classic)/)?.[1]||'';
  const cScheme=rawCookie.match(/(?:^|;\s*)chuni_clean_scheme=(light|dark)/)?.[1]||'';
  const validThemes=new Set(['xvx','mate','luminous','sun','new','paradiselost','crystal','amazon','star','air','origin']);
  // Same colours as src/theme-boot181.js and src/theme-controller.js, so first paint matches what the page script sets.
  const themeColors={xvx:'#eef4ff',mate:'#fff7ed',luminous:'#f0f9ff',sun:'#fef9c3',new:'#e0f2fe',paradiselost:'#0f1024',crystal:'#ecfeff',amazon:'#dcfce7',star:'#0b1224',air:'#e0f2fe',origin:'#161214'};
  const wantClean=cUi==='clean';
  const effTheme=wantClean?(cScheme==='dark'?'paradiselost':'xvx'):(validThemes.has(cTheme)?cTheme:'');
  const roomParam197=String(u.searchParams.get('room')||'').trim().toUpperCase();
  const validRoomCode197=/^[A-Z0-9]{4,8}$/.test(roomParam197)?roomParam197:'';
  const splitThemeRev198=!wantClean&&effTheme&&typeof BUILD_INFO!=='undefined'?BUILD_INFO.themeCssRevs?.[effTheme]:'';
  const cleanCssRev198=wantClean&&typeof BUILD_INFO!=='undefined'?BUILD_INFO.themeCssRevs?.clean:'';
  const earlyHints198=[];
  if(typeof BUILD_INFO!=='undefined'&&BUILD_INFO.cssRevision)earlyHints198.push(`</app.css?v=${BUILD_INFO.cssRevision}>; rel=preload; as=style`);
  if(splitThemeRev198)earlyHints198.push(`</theme-css/${effTheme}.css?v=${splitThemeRev198}>; rel=preload; as=style`);
  else if(cleanCssRev198)earlyHints198.push(`</theme-css/clean.css?v=${cleanCssRev198}>; rel=preload; as=style`);
  if(typeof BUILD_INFO!=='undefined'&&BUILD_INFO.appRevision)earlyHints198.push(`</app.js?v=${BUILD_INFO.appRevision}>; rel=preload; as=script`);
  const respHeaders198=new Headers(baseRes.headers);
  if(earlyHints198.length)respHeaders198.set('Link',earlyHints198.join(', '));
  const needRewrite=wantClean||Boolean(effTheme&&effTheme!=='xvx')||Boolean(validRoomCode197)||Boolean(splitThemeRev198)||Boolean(cleanCssRev198);
  if(!needRewrite)return new Response(baseRes.body,{status:baseRes.status,headers:respHeaders198});
  let html=await baseRes.text();
  const extraAttrs=(effTheme?` data-art-theme="${effTheme}"`:'')+(wantClean?` data-ui-style="clean"${cScheme?` data-clean-scheme="${cScheme}"`:''}`:'');
  if(extraAttrs){
   html=html.replace('<html lang="zh-CN">','<html lang="zh-CN"'+extraAttrs+'>');
   html=html.replace('<body class="app-loading">','<body class="app-loading"'+extraAttrs+'>');
  }
  const extraCssLinks198=(splitThemeRev198?`<link rel="stylesheet" id="artThemeCss198" href="/theme-css/${effTheme}.css?v=${splitThemeRev198}">`:'')+(cleanCssRev198?`<link rel="stylesheet" id="cleanUiCss198" href="/theme-css/clean.css?v=${cleanCssRev198}">`:'');
  if(extraCssLinks198){
   html=html.replace(/(<link rel="stylesheet" href="\/app\.css\?v=[^"]+">)/,'$1'+extraCssLinks198);
  }
  const tc=wantClean?(cScheme==='dark'?'#1a1b1e':'#ffffff'):(themeColors[effTheme]||'');
  if(tc)html=html.replace(/<meta name="theme-color" content="[^"]*">/,'<meta name="theme-color" content="'+tc+'">');
  if(wantClean&&(cScheme==='light'||cScheme==='dark')){
   html=html.replace('<meta name="color-scheme" content="light dark">','<meta name="color-scheme" content="'+cScheme+'">');
  }
  if(!wantClean&&effTheme&&effTheme!=='xvx'){
   html=html.replaceAll('/theme/xvx-logo?v=xvx56','/theme/art-'+effTheme+'-logo');
  }
  if(validRoomCode197){
   const escAttr197=s=>String(s||'').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
   let ogTitle='邀请你加入 DeepChuni 联机猜歌房间';
   let ogDesc='点击进入房间，一起玩你画我猜、看谱猜歌、曲绘抢答与开字母竞速！';
   if(env.DB){
    try{
     const row=await env.DB.prepare('SELECT spec,expires_at FROM qq_bot_contexts149 WHERE qq_id=?').bind('mproom189:'+validRoomCode197).first();
     if(row&&Number(row.expires_at)>Date.now()){
      const rm=JSON.parse(row.spec||'{}');
      if(rm&&rm.isPublic!==false){
       const modeMap={draw:'你画我猜',chartle_race:'看谱面猜歌',lens_race:'曲绘抢答赛',letters_race:'开字母竞速',clue_rush:'线索连环抢答'};
       const rName=String(rm.name||('房间 '+validRoomCode197)).slice(0,28);
       const pCnt=Array.isArray(rm.players)?rm.players.length:0;
       const maxP=Number(rm.maxPlayers)||12;
       const rounds=Number(rm.rounds)||5;
       ogTitle=`邀请你加入「${rName}」· DeepChuni 联机房`;
       ogDesc=`玩法：${modeMap[rm.mode]||'猜歌联机'} · 当前 ${pCnt}/${maxP} 人 · ${rounds} 轮，点击链接即刻加入开玩！`;
      }
     }
    }catch{}
   }
   const ogUrl=(env.PUBLIC_ORIGIN||'https://deepchuni.xyz').replace(/\/$/,'')+'/?room='+validRoomCode197;
   html=html.replace(/<meta property="og:title" content="[^"]*">/,'<meta property="og:title" content="'+escAttr197(ogTitle)+'">');
   html=html.replace(/<meta property="og:description" content="[^"]*">/,'<meta property="og:description" content="'+escAttr197(ogDesc)+'">');
   html=html.replace(/<meta property="og:url" content="[^"]*">/,'<meta property="og:url" content="'+escAttr197(ogUrl)+'">');
  }
  return new Response(html,{status:baseRes.status,headers:respHeaders198});
 }
 if(path==='/favicon.ico'||path==='/favicon.png'||path==='/favicon-192.png'||path==='/favicon-512.png'){
  const key=path==='/favicon-512.png'?'favicon-512':'favicon-192';
  const def=THEME_ASSETS[key]||THEME_ASSETS['avatar-blue-whale-reference'];
  if(def)return new Response(Uint8Array.from(atob(def.b64),c=>c.charCodeAt(0)),{headers:{...security,'Content-Type':path.endsWith('.ico')?'image/x-icon':def.type||'image/png','Cache-Control':'public,max-age=604800'}});
 }
 if(path.startsWith('/penguin-asset/')){
  const segs=path.slice(15).split('/');
  if(segs.length===2&&typeof penguinAssetResponse244==='function'){
   return await penguinAssetResponse244(request,segs[0],decodeURIComponent(segs[1]),ctx,security,env);
  }
  return new Response('Not found',{status:404});
 }
 if(path.startsWith('/theme/')){
  let id=decodeURIComponent(path.slice(7));
  if(['uni-chibi','avatar-blue-whale','avatar-starlight'].includes(id))return new Response('Not found',{status:404});
  const themeAliases={'irodori-sd-02':'irodori-sd-04','irodori-sd-01':'irodori-sd-03'};
  if(themeAliases[id])id=themeAliases[id];
  const numericAvatar=/^character-(\d+)$/.exec(id);
  if(numericAvatar&&!avatarById.has(id)){
   const mapped=avatarByGameId.get(Number(numericAvatar[1]));
   if(mapped?.r2AssetId===id)id=mapped.id;
  }
  const a=THEME_ASSETS[id],download=u.searchParams.get('download')==='1',wantHead=u.searchParams.get('head')==='1'&&!download,wantMid=u.searchParams.get('mid')==='1'&&!download&&!wantHead;
  const avMeta244=typeof avatarById!=='undefined'?avatarById.get(id):null;
  if(wantHead){
   // Avatars without a head shot in R2 can bring a small version of their own.
   const def=THEME_ASSETS[id+'-head'];
   if(def)return new Response(Uint8Array.from(atob(def.b64),c=>c.charCodeAt(0)),{headers:{...security,'Content-Type':def.type,'Cache-Control':'public,max-age=604800'}});
   const headImage=await avatarImageResponse(request,id,ctx,security,env,{head:true});
   if(headImage)return headImage;
  }
  if(avMeta244?.r2V244===1||avMeta244?.fullBodyR2==='v216'){
   const r2Img=await avatarImageResponse(request,id,ctx,security,env,{mid:wantMid});
   if(r2Img&&r2Img.ok)return avatarDownloadResponse(r2Img,id,download);
  }
  if(a){
   // Tagged by content: a release that leaves the picture as it was answers 304.
   const etag=a.etag||=`"th-${(await hash(a.b64)).slice(0,16)}"`;
   if(!download&&(request.headers.get('If-None-Match')||'').includes(etag))return new Response(null,{status:304,headers:{...security,'ETag':etag,'Cache-Control':'public,max-age=604800'}});
   return avatarDownloadResponse(new Response(Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0)),{headers:{...security,'ETag':etag,'Content-Type':a.type,'Cache-Control':'public,max-age=604800'}}),id,download);
  }
  const image=await avatarImageResponse(request,id,ctx,security,env,{mid:wantMid});
  if(image)return avatarDownloadResponse(image,id,download);
  const def=THEME_ASSETS['mascot-4600']||THEME_ASSETS['mascot-0'];
  if(def)return new Response(Uint8Array.from(atob(def.b64),c=>c.charCodeAt(0)),{headers:{...security,'Content-Type':def.type,'Cache-Control':'public,max-age=86400'}});
 }
 if(path.startsWith('/asset/')){
  const assetName=path.slice(7);
  const r2Asset223=typeof getR2RuntimeAsset223==='function'?getR2RuntimeAsset223(assetName):null;
  if(r2Asset223){
   const etag=`"r2-${r2Asset223.rev}-${assetName}"`;
   const cacheCtl='public, max-age=300, stale-while-revalidate=3600';
   if((request.headers.get('If-None-Match')||'').includes(etag))return new Response(null,{status:304,headers:{...security,'ETag':etag,'Cache-Control':cacheCtl}});
   return new Response(r2Asset223.bytes,{headers:{...security,'ETag':etag,'Content-Type':r2Asset223.type,'Cache-Control':cacheCtl,'X-Data-Source':'r2-catalog'}});
  }
  const a=ASSETS[assetName];
  if(a){
   const isRevAsset=assetName.startsWith('chunithm-stor')||assetName==='sdvxin-charts151'||assetName==='chartle-slices151'||assetName==='chartle-crops151'||assetName==='trophy-guide158'||assetName==='penguin-wardrobe244'||assetName.startsWith('song-intel');
   const wantRev=typeof BUILD_INFO!=='undefined'?(assetName==='sdvxin-charts151'?BUILD_INFO.sdvxinRevision:assetName==='chartle-slices151'?BUILD_INFO.chartleRevision:assetName==='chartle-crops151'?BUILD_INFO.chartleCropsRevision:assetName==='trophy-guide158'?BUILD_INFO.trophyGuideRevision:assetName==='penguin-wardrobe244'?BUILD_INFO.penguinWardrobeRevision:assetName.startsWith('song-intel')?BUILD_INFO.songIntelRevision:(BUILD_INFO.storyRevision||BUILD_INFO.appRevision)):'';
   const reqV=u.searchParams.get('v')||'';
   const cacheCtl=isRevAsset?(wantRev&&reqV===wantRev?'public, max-age=31536000, immutable':'no-store, no-cache, must-revalidate'):'public,max-age=604800';
   const etag=wantRev?`"${wantRev}-${assetName}"`:`"as-${assetName}"`;
   if((request.headers.get('If-None-Match')||'').includes(etag))return new Response(null,{status:304,headers:{...security,'ETag':etag,'Cache-Control':cacheCtl}});
   return new Response(Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0)),{headers:{...security,'ETag':etag,'Content-Type':a.type,'Cache-Control':cacheCtl}});
  }
 }
 // Only serve indexed public sheets. These have no upstream numeric game-art ID.
 const sheet=path.match(/^\/game-art\/mate-plus\/(CHU_UI_[A-Za-z0-9_]{1,70})$/);
 if(sheet&&MAPS_DATA.interfaceArt?.some(a=>a.id===sheet[1])){
  const obj=await env?.SOCIAL_IMAGES?.get('public-assets/game-art/mate-plus/'+sheet[1]);
  if(!obj)return new Response('Not found',{status:404});
  return new Response(obj.body||await obj.arrayBuffer(),{headers:{...security,'Content-Type':'image/webp','Cache-Control':'public,max-age=604800'}});
 }
 const art=path.match(/^\/(jacket|game-art\/(character|trophy|plate|icon))\/(\d{1,7})$/);
 if(art?.[1]==='jacket')return await jacketResponse(request,art[3],ctx,env);
 if(art){
  const kind=art[2]||'jacket';
  if(kind==='character'){
   const avatar=avatarByGameId.get(Number(art[3]));
   if(avatar?.r2AssetId){
    const head=await avatarImageResponse(request,avatar.id,ctx,security,env,{head:true});
    if(head?.ok)return head;
   }
  }
  if(kind==='trophy'){const bundled=THEME_ASSETS['trophy-'+art[3]];if(bundled){const a=bundled;return new Response(Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0)),{headers:{...security,'Content-Type':a.type,'Cache-Control':'public,max-age=604800'}});}}
  const cache=globalThis.caches?.default,cacheKey=new Request(new URL('/game-art/'+kind+'/'+art[3],request.url).href);
  if(cache){try{const hit=await cache.match(cacheKey);if(hit)return hit;}catch{}}
  if(env?.SOCIAL_IMAGES){try{const obj=await env.SOCIAL_IMAGES.get('public-assets/game-art/'+kind+'/'+art[3]);if(obj){const bytes=await obj.arrayBuffer(),res=new Response(bytes,{headers:{...security,'Content-Type':obj.httpMetadata?.contentType||'image/png','Cache-Control':'public,max-age=604800'}});if(cache&&ctx?.waitUntil)ctx.waitUntil(cache.put(cacheKey,res.clone()).catch(()=>{}));return res;}}catch{}}
  const response=await fetch('https://assets2.lxns.net/chunithm/'+kind+'/'+art[3]+'.png',{signal:AbortSignal.timeout(12000)});
  if(response.ok&&response.headers.get('Content-Type')?.startsWith('image/')){
   const bytes=await response.arrayBuffer(),type=response.headers.get('Content-Type');
   if(env?.SOCIAL_IMAGES&&ctx?.waitUntil)ctx.waitUntil(env.SOCIAL_IMAGES.put('public-assets/game-art/'+kind+'/'+art[3],bytes.slice(0),{httpMetadata:{contentType:type}}).catch(()=>{}));
   const res=new Response(bytes,{headers:{...security,'Content-Type':type,'Cache-Control':'public,max-age=86400'}});
   if(cache&&ctx?.waitUntil)ctx.waitUntil(cache.put(cacheKey,res.clone()).catch(()=>{}));
   return res;
  }
  return new Response('Not found',{status:404});
 }
 return json({error:'没有这个页面'},404);
 }catch(e){if(new URL(request.url).pathname.startsWith('/oauth/'))return Response.redirect(new URL('/?authError='+encodeURIComponent(e instanceof AppError?e.message:'授权失败，请重新尝试')+'#profile',request.url).href,303);return json({error:e instanceof AppError?e.message:e.name==='TimeoutError'?'等了太久没有回应，请过几分钟再试':'本站暂时出错，请过几分钟再试',code:e.name==='TimeoutError'?'UPSTREAM_TIMEOUT':e.code||'SERVER_ERROR',stage:e.stage||''},e.status||502);}}
export async function refreshCommunityBucketsScheduled227(env,version=null){
 await reconcileStaleDuplicateSamples153(env).catch(()=>{});
 return refreshCommunityBuckets227(env,version);
}
export default {async fetch(request,env={},ctx={waitUntil:()=>{}}){const t0=Date.now();const res=await handleFetch222(request,env,ctx);if(typeof recordRequestTelemetry222==='function')recordRequestTelemetry222(request,res?.status||500,Date.now()-t0,env,ctx);return res;}};
