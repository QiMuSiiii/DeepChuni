// LXNS authorization, OIDC, read and optional direct-sync write-back. Provider secrets never leave the server.
const LXNS79_ISSUER='https://maimai.lxns.net',LXNS79_SCOPES='openid profile read_player',LXNS79_WRITE_SCOPES='openid profile read_player write_player';
let lxns79KeysCache=null,lxns93KeysTask=null;
// Verified against the issuer's public discovery document on 2026-11-14.
const LXNS93_ENDPOINTS=Object.freeze({issuer:LXNS79_ISSUER,authorization_endpoint:LXNS79_ISSUER+'/oauth/authorize',token_endpoint:LXNS79_ISSUER+'/api/v0/oauth/token',userinfo_endpoint:LXNS79_ISSUER+'/api/v0/oauth/userinfo',jwks_uri:LXNS79_ISSUER+'/.well-known/jwks.json'});
const lxns79Sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function lxns79Ready(env){return !!env.LXNS_CLIENT_ID;}
function lxns79Origin(request,env){return new URL(env.PUBLIC_ORIGIN||request.url).origin;}
function lxns79Callback(request,env){return lxns79Origin(request,env)+'/oauth/lxns/callback';}
function lxns79FlowCookie(value){return 'chuni_lxns_flow='+value+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600';}
function lxns79CookieValue(request,name){return request.headers.get('Cookie')?.match(new RegExp('(?:^|;\\s*)'+name+'=([a-f0-9]{64})'))?.[1]||'';}
function lxns79Redirect(request,env,params={},sessionCookie=null){const url=new URL('/',lxns79Origin(request,env));for(const [key,value]of Object.entries(params))url.searchParams.set(key,value);url.hash='profile';return new Response(null,{status:303,headers:{Location:url.href,'Cache-Control':'no-store','Referrer-Policy':'no-referrer',...(sessionCookie?{'Set-Cookie':sessionCookie}:{})}});}
async function lxns79Slot(env,provider='lxns',maxDelay=10000){
 if(!env.DB)return;
 const now=Date.now(),budget=Math.max(1,maxDelay),row=await env.DB.prepare("INSERT INTO upstream_limiter(provider,next_at) VALUES(?,?) ON CONFLICT(provider) DO UPDATE SET next_at=MAX(upstream_limiter.next_at,?)+260 WHERE upstream_limiter.next_at<? RETURNING next_at").bind(provider,now+260,now,now+budget).first();
 if(!row)throw new AppError(provider==='lxns-auth'?'现在用落雪登录的人太多，请等一分钟再试':'现在同步落雪的人太多，请等一分钟再试',429,'LXNS_QUEUE');
 const delay=row.next_at-260-Date.now();if(delay>0)await lxns79Sleep(delay);
}
async function lxns79JSON(url,init={},env={},stage='落雪服务',policy={}){
 const parsed=new URL(url);if(parsed.origin!==LXNS79_ISSUER||parsed.username||parsed.password)throw new AppError('本站的落雪设置有问题，请联系管理员',500,'LXNS_CONFIG');
 const canRetry=!init.method||init.method==='GET',attempts=canRetry?(policy.attempts??3):1,deadline=Date.now()+(policy.totalMs??(canRetry?30000:22000));
 const channel=parsed.pathname.startsWith('/api/v0/oauth/')?'lxns-auth':'lxns';
 for(let attempt=0;attempt<attempts;attempt++){
  let left=deadline-Date.now();if(left<=0)throw new AppError(stage+'等了太久没有回应，请过几分钟再试',502,'LXNS_NETWORK');
  if(!policy.skipQueue)await lxns79Slot(env,channel,Math.min(policy.queueMs??(channel==='lxns-auth'?3000:12000),Math.max(1,left-50)));
  left=deadline-Date.now();if(left<=0)throw new AppError(stage+'等了太久没有回应，请过几分钟再试',502,'LXNS_NETWORK');
  let response,data;
  try{
   response=await fetch(url,{...init,redirect:'manual',signal:AbortSignal.timeout(Math.max(1,Math.min(left,policy.timeoutMs??(canRetry?15000:20000))))});
   if(canRetry&&[408,429,500,502,503,504].includes(response.status)&&attempt+1<attempts){
    const retry=Number(response.headers.get('Retry-After')),delay=Number.isFinite(retry)&&retry>0?Math.min(2000,retry*1000):350;
    await response.body?.cancel();if(deadline-Date.now()>delay+50){await lxns79Sleep(delay);continue;}
    throw new AppError(stage+'暂时连不上，请过几分钟再试',502,'LXNS_NETWORK');
   }
   if(response.status>=300&&response.status<400)throw new AppError(stage+'暂时出错，请过几分钟再试',502,'LXNS_REDIRECT');
   data=await response.json();
  }catch(error){
   if(error instanceof AppError)throw error;
   if(canRetry&&attempt+1<attempts&&deadline-Date.now()>400){await lxns79Sleep(250);continue;}
   throw new AppError(stage+'暂时连不上，请过几分钟再试',502,'LXNS_NETWORK');
  }
  return {response,data};
 }
}
async function lxns79Discovery(){return LXNS93_ENDPOINTS;}
function lxns93ValidKeys(data){return Array.isArray(data?.keys)&&data.keys.length>0&&data.keys.length<=32&&data.keys.every(k=>k&&typeof k.kid==='string'&&k.kid.length<=256&&k.kty==='RSA'&&typeof k.n==='string'&&typeof k.e==='string'&&(!k.use||k.use==='sig')&&(!k.alg||k.alg==='RS256'));}
async function lxns93SigningKeys(env,force=false){
 if(!force&&lxns79KeysCache?.until>Date.now())return lxns79KeysCache.keys;
 const cache=globalThis.caches?.default,key=new Request(new URL('/.internal/lxns-signing-keys-v93',env.PUBLIC_ORIGIN||'https://deepchuni.xyz'));
 if(!force&&cache){try{const hit=await cache.match(key),data=hit?await hit.json():null;if(data?.issuer===LXNS79_ISSUER&&data.until>Date.now()&&data.until<=Date.now()+3600000&&lxns93ValidKeys(data)){lxns79KeysCache=data;return data.keys;}}catch{}}
 if(lxns93KeysTask)return lxns93KeysTask;
 lxns93KeysTask=(async()=>{
  const {response,data}=await lxns79JSON(LXNS93_ENDPOINTS.jwks_uri,{},env,'落雪身份校验',{skipQueue:true,totalMs:8500,timeoutMs:4000});
  if(!response.ok||!lxns93ValidKeys(data))throw new AppError('落雪身份服务暂不可用，请稍后重试',502,'LXNS_KEYS');
  const seconds=Math.max(1,Math.min(3600,Number(response.headers.get('Cache-Control')?.match(/max-age=(\d+)/i)?.[1])||3600));
  lxns79KeysCache={issuer:LXNS79_ISSUER,keys:data.keys,until:Date.now()+seconds*1000};
  if(cache)try{await cache.put(key,Response.json(lxns79KeysCache,{headers:{'Cache-Control':'public,max-age='+seconds}}));}catch{}
  return data.keys;
 })();try{return await lxns93KeysTask;}finally{lxns93KeysTask=null;}
}
async function lxns79Token(fields,env){
 const config=await lxns79Discovery(env),params={...fields,client_id:env.LXNS_CLIENT_ID};if(env.LXNS_CLIENT_SECRET)params.client_secret=env.LXNS_CLIENT_SECRET;
 const {response,data}=await lxns79JSON(config.token_endpoint,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(params)},env,'落雪授权');
 if(!response.ok){if(data?.error==='invalid_client'||data?.error==='invalid_scope')throw new AppError('本站的落雪授权设置有问题，请联系管理员',503,'LXNS_CONFIG');if(response.status===429||response.status>=500)throw new AppError('落雪的授权服务暂时出错，请过几分钟再试',response.status===429?429:502,'LXNS_TRANSIENT_REFRESH');throw new AppError('落雪授权已失效，请重新授权',409,'LXNS_REAUTHORIZE');}return data;
}
function lxns79Tokens(data,previous={},requiredScopes=LXNS79_SCOPES){
 const token=data?.access_token,refresh=data?.refresh_token,scope=data?.scope??previous.scope,seconds=Number(data?.expires_in);
 if(data?.token_type?.toLowerCase()!=='bearer'||typeof token!=='string'||!token||token.length>16000||/[\r\n]/.test(token)||typeof refresh!=='string'||!refresh||refresh.length>16000||/[\r\n]/.test(refresh)||!Number.isFinite(seconds)||seconds<=0||seconds>86400||typeof scope!=='string'||!requiredScopes.split(' ').every(s=>scope.split(' ').includes(s)))throw new AppError('落雪返回的授权信息不完整，请重新授权',409,'LXNS_REAUTHORIZE');
 return {token,refresh_token:refresh,scope,expiresAt:Date.now()+seconds*1000};
}
async function lxns79IDToken(token,nonce,env){
 try{
  if(typeof token!=='string'||token.length>24000)throw Error();const parts=token.split('.');if(parts.length!==3)throw Error();const header=JSON.parse(new TextDecoder().decode(fishJWTPart(parts[0]))),claims=JSON.parse(new TextDecoder().decode(fishJWTPart(parts[1])));
  if(header.alg!=='RS256'||typeof header.kid!=='string'||header.crit)throw Error();
  let key=(await lxns93SigningKeys(env)).find(k=>k.kid===header.kid);
  if(!key)key=(await lxns93SigningKeys(env,true)).find(k=>k.kid===header.kid);
  if(!key||key.kty!=='RSA'||key.use&&key.use!=='sig'||key.alg&&key.alg!=='RS256')throw Error();
  const cryptoKey=await crypto.subtle.importKey('jwk',key,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);if(!await crypto.subtle.verify('RSASSA-PKCS1-v1_5',cryptoKey,fishJWTPart(parts[2]),encoder.encode(parts[0]+'.'+parts[1])))throw Error();
  const now=Date.now()/1000,aud=Array.isArray(claims.aud)?claims.aud:[claims.aud];
  if(claims.iss!==LXNS79_ISSUER||!aud.includes(env.LXNS_CLIENT_ID)||aud.length>1&&claims.azp!==env.LXNS_CLIENT_ID||claims.azp&&claims.azp!==env.LXNS_CLIENT_ID||!Number.isFinite(claims.exp)||claims.exp<now-30||!Number.isFinite(claims.iat)||claims.iat>now+60||claims.nbf!=null&&claims.nbf>now+60||claims.nonce!==nonce||typeof claims.sub!=='string'||!claims.sub||claims.sub.length>128)throw Error();return claims;
 }catch(error){if(error instanceof AppError&&['LXNS_NETWORK','LXNS_KEYS','LXNS_QUEUE'].includes(error.code))throw error;throw new AppError('落雪身份校验未通过，请重新授权',409,'LXNS_IDENTITY');}
}
async function lxns79API(path,headers,env,stage='读取落雪数据',policy={}){
 const {response,data}=await lxns79JSON(LXNS79_ISSUER+'/api/v0/'+path,{headers},env,stage,policy);
 if(!response.ok||data?.success===false){const status=response.status===200?Number(data.code)||502:response.status;const messages={401:'落雪授权已失效，请重新授权',403:'落雪没有允许本站读取这项数据，请到落雪网站的第三方设置里打开读取权限',404:'落雪里还没有这项数据，请先到落雪同步一次',429:'落雪现在请求太多，请等一分钟再试'};throw new AppError(messages[status]||(status>=500?stage+'时落雪网站出错，不是你的账号问题，请过几分钟再试':stage+'没有成功，请过几分钟再试'),status===401?409:status===429?429:status===403?403:502,status===401?'LXNS_REAUTHORIZE':'LXNS_'+status,stage);}return data.data??data;
}
async function lxns79PostAPI(path,headers,bodyVal,contentType,env,stage='写回落雪数据',policy={}){
 const {response,data}=await lxns79JSON(LXNS79_ISSUER+'/api/v0/'+path,{method:'POST',headers:{...headers,'Content-Type':contentType},body:bodyVal},env,stage,{attempts:1,totalMs:20000,timeoutMs:18000,...policy});
 if(!response.ok||data?.success===false){const status=response.status===200?Number(data.code)||502:response.status;const messages={401:'落雪授权已失效，请重新授权',403:'落雪未授予写入权限，请重新授权写入权限或检查落雪设置',404:'落雪查分器未找到对应玩家档案，请先在落雪同步一次基础资料',429:'落雪现在请求太多，请等一分钟再试'};throw new AppError(messages[status]||data?.message||stage+'暂时失败',status===401?409:status===429?429:status===403?403:502,status===401?'LXNS_REAUTHORIZE':'LXNS_'+status,stage);}
 return data?.data??data;
}
function lxnsHasWriteScope(cred){
 if(!cred||typeof cred!=='object')return false;
 if(cred.mode==='personal')return Boolean(cred.token);
 if(cred.mode==='oauth'){
  if(cred.needsReauthorize)return false;
  return String(cred.scope||'').split(/\s+/).includes('write_player');
 }
 return false;
}
async function lxnsWriteBackStatusForUser(userId,env){
 if(!env?.DB||!userId)return {bound:false,ready:false,needsWriteAuth:false,mode:null,friendCode:null,playerName:null};
 const rows=(await env.DB.prepare("SELECT id,mode,friend_code,credentials,summary_meta FROM sources WHERE user_id=? AND provider='lxns' AND mode IN ('oauth','personal') ORDER BY synced_at DESC").bind(userId).all()).results||[];
 if(!rows.length)return {bound:false,ready:false,needsWriteAuth:false,mode:null,friendCode:null,playerName:null};
 let fallback=null;
 for(const row of rows){
  let cred=null,sm={};
  try{cred=await unseal(row.credentials,env);}catch{continue;}
  try{sm=JSON.parse(row.summary_meta||'{}');}catch{}
  const item={bound:true,ready:lxnsHasWriteScope(cred),needsWriteAuth:!lxnsHasWriteScope(cred),mode:row.mode,friendCode:row.friend_code||null,playerName:sm?.player?.name||null};
  if(item.ready)return item;
  if(!fallback)fallback=item;
 }
 return fallback||{bound:true,ready:false,needsWriteAuth:true,mode:rows[0].mode,friendCode:rows[0].friend_code||null,playerName:null};
}
async function lxnsWriteBackDirectSync(user,parsed,finalScores,env){
 if(parsed?.region!=='cn')return {attempted:false,ok:false,status:'skipped_region',message:'非国服直连成绩，已跳过写回落雪'};
 if(!env?.DB||!user?.id)return {attempted:false,ok:false,status:'unavailable',message:'数据库未就绪，跳过写回落雪'};
 const rows=(await env.DB.prepare("SELECT * FROM sources WHERE user_id=? AND provider='lxns' AND mode IN ('oauth','personal') ORDER BY synced_at DESC").bind(user.id).all()).results||[];
 if(!rows.length)return {attempted:false,ok:false,status:'not_bound',message:'未绑定落雪账号，跳过写回落雪'};
 const directFc=/^\d{5,20}$/.test(String(parsed?.player?.friend_code||''))?String(parsed.player.friend_code):'';
 let target=null,mismatchFound=false;
 if(directFc){
  target=rows.find(r=>String(r.friend_code||'')===directFc)||null;
  if(!target&&rows.some(r=>/^\d{5,20}$/.test(String(r.friend_code||''))))mismatchFound=true;
 }
 if(mismatchFound)return {attempted:false,ok:false,status:'friend_code_mismatch',message:'直连好友码与已绑定的落雪账号不一致，为防串号已跳过写回'};
 if(!target)target=rows[0];
 let initialCred=null;
 try{initialCred=await unseal(target.credentials,env);}catch{}
 if(!lxnsHasWriteScope(initialCred)){
  return {attempted:false,ok:false,status:'needs_write_scope',message:'已绑定落雪但尚未授予写入权限，请在直连设置中点击「授权落雪写入权限」'};
 }
 const validClears=new Set(['catastrophy','absolute','brave','hard','clear','failed']);
 const validCombos=new Set(['alljusticecritical','alljustice','fullcombo']);
 const scoreSource=(Array.isArray(parsed?.scores)&&parsed.scores.length)?parsed.scores:(Array.isArray(finalScores)?finalScores:[]);
 const lxnsScores=scoreSource
  .filter(s=>s&&Number.isInteger(Number(s.id))&&Number.isInteger(Number(s.level_index))&&Number(s.level_index)>=0&&Number(s.level_index)<=5&&Number.isInteger(Number(s.score))&&Number(s.score)>=0&&Number(s.score)<=1010000)
  .map(s=>({
   id:Number(s.id),
   level_index:Number(s.level_index),
   score:Number(s.score),
   clear:validClears.has(s.clear)?s.clear:(Number(s.score)>=800000?'clear':'failed'),
   full_combo:Number(s.score)===1010000?'alljusticecritical':(validCombos.has(s.full_combo)?s.full_combo:null),
   full_chain:(s.full_chain==='fullchain'||s.full_chain==='fullchain2')?s.full_chain:(s.full_chain==='fullchainrainbow'?'fullchain':null)
  }));
 if(!lxnsScores.length&&!parsed?.lxnsHtml?.playlog&&!parsed?.lxnsHtml?.playerData){
  return {attempted:false,ok:false,status:'empty',message:'本次无成绩可写回落雪'};
 }
 try{
  const outcome=await lxns79Authorized(target,user,env,async cred=>{
   if(!lxnsHasWriteScope(cred))throw new AppError('落雪 OAuth 未授予写入权限，请重新授权',403,'LXNS_NO_WRITE_SCOPE');
   const hdrs=cred.mode==='personal'?{'X-User-Token':cred.token}:{Authorization:'Bearer '+cred.token};
   let uploadedPlayerData=false,uploadedPlaylog=false,uploadedScores=0;
   if(parsed?.lxnsHtml?.playerData){
    try{
     await lxns79PostAPI('user/chunithm/player/html',hdrs,String(parsed.lxnsHtml.playerData),'text/plain; charset=utf-8',env,'写回落雪玩家资料');
     uploadedPlayerData=true;
    }catch{}
   }
   const chunkSize=2000;
   for(let i=0;i<lxnsScores.length;i+=chunkSize){
    const slice=lxnsScores.slice(i,i+chunkSize);
    await lxns79PostAPI('user/chunithm/player/scores',hdrs,JSON.stringify({scores:slice}),'application/json',env,'写回落雪成绩');
    uploadedScores+=slice.length;
   }
   if(parsed?.lxnsHtml?.playlog){
    try{
     await lxns79PostAPI('user/chunithm/player/html',hdrs,String(parsed.lxnsHtml.playlog),'text/plain; charset=utf-8',env,'写回落雪最近游玩');
     uploadedPlaylog=true;
    }catch{}
   }
   return {uploadedScores,uploadedPlayerData,uploadedPlaylog};
  });
  const extras=[outcome.uploadedPlaylog?'含最近游玩':'',outcome.uploadedPlayerData?'含玩家资料':''].filter(Boolean).join('、');
  return {
   attempted:true,
   ok:true,
   status:'synced',
   ...outcome,
   message:`已写回落雪 ${outcome.uploadedScores} 条成绩${extras?'（'+extras+'）':''}`
  };
 }catch(error){
  return {
   attempted:true,
   ok:false,
   status:error?.code||'LXNS_WRITE_FAILED',
   message:'写回落雪失败：'+(error instanceof AppError?error.message:'落雪服务暂不可用（DeepChuni 本地已保存成功）')
  };
 }
}
async function lxns79Read(input,env){
 if(!['personal','oauth','developer'].includes(input.mode)||typeof input.token!=='string'||!input.token.trim()||input.token.length>16000||/[\r\n]/.test(input.token))throw new AppError('请选择数据源并填写有效密钥');
 const headers=input.mode==='personal'?{'X-User-Token':input.token}:{Authorization:input.mode==='oauth'?'Bearer '+input.token:input.token};let base='user/chunithm/player';
 if(input.mode==='developer'){if(!/^\d{5,20}$/.test(String(input.friend)))throw new AppError('请填写有效的好友码或 QQ 号');const found=await lxns79API('chunithm/player/'+(input.lookup==='qq'?'qq/':'')+input.friend,headers,env,'查找玩家');base='chunithm/player/'+found.friend_code;}
 const core=await Promise.allSettled([lxns79API(base,headers,env,'读取玩家'),lxns79API(base+'/scores',headers,env,'读取成绩')]);
 if(core[0].status==='rejected')throw core[0].reason;if(core[1].status==='rejected')throw core[1].reason;
 const player=core[0].value,raw=core[1].value,records=Array.isArray(raw)?raw:raw?.scores;
 if(!player?.name||!/^\d{5,20}$/.test(String(player.friend_code)))throw new AppError('落雪玩家资料不完整，请先在落雪同步',502,'LXNS_INCOMPLETE');
 if(!Array.isArray(records))throw new AppError('落雪未返回成绩列表，已保留上次成绩',502,'LXNS_INCOMPLETE');
 let bests=null,rawRecents=null,recentsStatus='unavailable';const warnings=[],optional={attempts:1,totalMs:6000,timeoutMs:5000,queueMs:2000};
 const extra=await Promise.allSettled([lxns79API(base+'/bests?version='+versionOf(env),headers,env,'读取 B50',optional),lxns79API(base+'/recents',headers,env,'读取最近游玩',optional)]);
 if(extra[0].status==='fulfilled'&&Array.isArray(extra[0].value?.bests)&&Array.isArray(extra[0].value?.new_bests))bests=extra[0].value;else warnings.push('B50 暂不可用，本站按明确标注的规则重算。');
 if(extra[1].status==='fulfilled'&&Array.isArray(extra[1].value)){rawRecents=extra[1].value;}
 else if(input.mode!=='developer'&&env?.LXNS_DEVELOPER_TOKEN&&/^\d{5,20}$/.test(String(player.friend_code))){
  try{
   const devRec=await lxns79API('chunithm/player/'+player.friend_code+'/recents',{Authorization:env.LXNS_DEVELOPER_TOKEN},env,'读取最近游玩',optional);
   if(Array.isArray(devRec))rawRecents=devRec;
  }catch(err){
   if(err?.status===403||err?.code==='LXNS_403')recentsStatus='third_party_disabled';
  }
 }else if(extra[1].status==='rejected'&&(extra[1].reason?.status===403||extra[1].reason?.code==='LXNS_403')){
  recentsStatus='third_party_disabled';
 }
 let lxnsWeCatalog142=null;
 function lxnsWeLookup142(id){
  if(!lxnsWeCatalog142){
   lxnsWeCatalog142=new Map();
   if(typeof CATALOG==='object'&&Array.isArray(CATALOG?.songs)){
    for(const s of CATALOG.songs){
     const d=(s.difficulties||[]).find(x=>x.difficulty===5);
     if(d)lxnsWeCatalog142.set(Number(s.id),{title:s.title,kanji:d.kanji||null,star:d.star??null,origin_id:d.origin_id??null,level:d.level||null});
    }
   }
   if(typeof COURSES_DATA==='object'&&COURSES_DATA?.versions){
    for(const vo of Object.values(COURSES_DATA.versions)){
     const list=Array.isArray(vo)?vo:(vo?.courses||[]);
     for(const c of list)for(const tr of c.tracks||[]){
      if(tr.difficulty===5&&!tr.random&&tr.id!=null&&!lxnsWeCatalog142.has(Number(tr.id))){
       lxnsWeCatalog142.set(Number(tr.id),{title:tr.title||null,kanji:null,star:null,origin_id:null,level:tr.level||null});
      }
     }
    }
   }
  }
  return lxnsWeCatalog142.get(Number(id))||null;
 }
 function enrichLxnsWORLDSEND142(r){
  if(r.level_index!==5)return r;
  const cat=lxnsWeLookup142(r.id);
  const parseWE=typeof parseWELevelMeta142==='function'?parseWELevelMeta142:(lv,k,st)=>({kanji:k||null,star:st??null,level:k?(st?`${k}☆${st}`:k):(lv&&lv!=='0'?lv:'WE')});
  const parsed=parseWE(r.level&&r.level!=='0'?r.level:(cat?.level||''),r.kanji??r.we_kanji??cat?.kanji,r.star??r.we_star??cat?.star);
  const songName=(typeof r.song_name==='string'&&r.song_name.trim())?r.song_name.trim().slice(0,160):(cat?.title||null);
  return {
   ...r,
   ...(songName?{song_name:songName}:{}),
   level:parsed.level,
   ...(parsed.kanji?{kanji:parsed.kanji}:{}),
   ...(parsed.star!=null?{star:parsed.star}:{}),
   ...(r.origin_id!=null?{origin_id:r.origin_id}:cat?.origin_id!=null?{origin_id:cat.origin_id}:{})
  };
 }
 const map=new Map(records.map(r=>[r.id+':'+r.level_index,r]));if(input.mode==='developer'&&bests)for(const r of [...bests.bests,...bests.new_bests,...bests.selections||[]])map.set(r.id+':'+r.level_index,r);
 const scores=[...map.values()].filter(r=>Number.isInteger(r.id)&&Number.isInteger(r.level_index)&&r.level_index>=0&&r.level_index<=5).map(r=>enrichLxnsWORLDSEND142({...r,...Number.isInteger(r.score)&&r.score===1010000?{full_combo:'alljusticecritical'}:{}}));
 const evidence=(rawRecents||[]).slice(0,50).map(r=>{
  if(!Number.isInteger(r?.id)||r.id<0||!Number.isInteger(r.level_index)||r.level_index<0||r.level_index>5||
     !Number.isInteger(r.score)||r.score<0||r.score>1010000)return null;
  return enrichLxnsWORLDSEND142({...r,...r.score===1010000?{full_combo:'alljusticecritical'}:{}});
 });
 const recents=evidence.filter(Boolean).sort((a,b)=>(Date.parse(b.play_time)||0)-(Date.parse(a.play_time)||0));
 const recentsChallengeSeq=evidence.map(r=>r?recents.indexOf(r):null);
 if(Array.isArray(rawRecents))recentsStatus=recents.length?'ready':'empty';
 return {player,scores,bests,recents,recentsChallengeSeq,partial:input.mode==='developer',meta:{provider:'落雪 LXNS',authMethod:input.mode,region:'国服',version:versionOf(env),readAt:new Date().toISOString(),playerUploadedAt:player.upload_time||null,recentsStatus,recentsReadAt:recentsStatus==='unavailable'||recentsStatus==='third_party_disabled'?null:new Date().toISOString(),known:scores.filter(r=>Number.isInteger(r.score)).length,unknown:scores.filter(r=>!Number.isInteger(r.score)).length,warnings}};
}
async function lxns79Refresh(source,credentials,env){
 const pendingStale=Boolean(credentials.refreshPending&&!credentials.needsReauthorize&&Number.isFinite(credentials.refreshPendingAt)&&Date.now()-credentials.refreshPendingAt>60000);
 if((credentials.refreshPending&&!pendingStale)||credentials.needsReauthorize)throw new AppError('落雪授权需要重新确认，请重新授权',409,'LXNS_REAUTHORIZE');
 await fishSaveCredentials(source.id,{...credentials,refreshPending:true,refreshPendingAt:Date.now()},env);let fresh;
 try{fresh={...credentials,...lxns79Tokens(await lxns79Token({grant_type:'refresh_token',refresh_token:credentials.refresh_token},env),credentials),refreshPending:false,refreshPendingAt:null,needsReauthorize:false};}
 catch(error){if(['LXNS_QUEUE','LXNS_TRANSIENT_REFRESH','LXNS_CONFIG'].includes(error.code)){await fishSaveCredentials(source.id,{...credentials,refreshPending:false,refreshPendingAt:null},env);}else{await fishSaveCredentials(source.id,{...credentials,needsReauthorize:true,refreshPending:true,refreshPendingAt:Date.now()},env);}throw error;}
 await fishSaveCredentials(source.id,fresh,env);return fresh;
}
async function lxns79Authorized(source,user,env,read){
 const until=await fishSourceLock(source,user,env);
 try{
  source=await ownedSource(source.id,user,env);let c=await unseal(source.credentials,env),refreshed=false;
  if(c.mode==='oauth'&&c.provider==='lxns'){
   const pendingStale=Boolean(c.refreshPending&&!c.needsReauthorize&&Number.isFinite(c.refreshPendingAt)&&Date.now()-c.refreshPendingAt>60000);
   if(c.clientId!==env.LXNS_CLIENT_ID||(c.refreshPending&&!pendingStale)||c.needsReauthorize)throw new AppError('落雪授权需要重新确认，请重新授权',409,'LXNS_REAUTHORIZE');
   if(c.expiresAt<Date.now()+60000){c=await lxns79Refresh(source,c,env);refreshed=true;}
  }else if(c.mode==='oauth'&&c.refresh_token&&c.expiresAt<Date.now()+60000){c=await lxns79Refresh(source,{...c,scope:LXNS79_SCOPES},env);refreshed=true;}
  try{return await read(c,source);}catch(error){if(error.code!=='LXNS_REAUTHORIZE'||c.mode!=='oauth'||!c.refresh_token||refreshed)throw error;c=await lxns79Refresh(source,c,env);return await read(c,source);}
 }finally{await fishRelease(source.id,until,env);}
}
async function lxns79Save(user,credentials,payload,env){
 const existing=await env.DB.prepare("SELECT id FROM sources WHERE user_id=? AND provider='lxns' AND friend_code=?").bind(user.id,String(payload.player.friend_code)).first();
 if(!existing&&(await env.DB.prepare("SELECT COUNT(*) n FROM sources WHERE user_id=? AND provider!='manual'").bind(user.id).first()).n>=8)throw new AppError('每个账号最多保存 8 份成绩，请先移除不需要的档案');
 let until;if(existing)until=await fishSourceLock(existing,user,env);
 try{assertFileImportRowBudget(JSON.stringify(payload),await seal(credentials,env),existing?(await ownedSource(existing.id,user,env)).preferences||'{}':'{}');const saved=await saveSource(user,credentials,payload,env);return saved;}finally{if(existing)await fishRelease(existing.id,until,env);}
}
// A verified returning identity can log in using its existing owned snapshot.
async function lxns93CachedLogin(owner,credentials,env){
 const candidates=await env.DB.prepare("SELECT * FROM sources WHERE user_id=? AND provider='lxns' AND mode='oauth' ORDER BY synced_at DESC").bind(owner.id).all();
 for(const source of candidates.results||[]){
  let old,payload;try{old=await unseal(source.credentials,env);payload=JSON.parse(source.payload);}catch{continue;}
  if(old.subject!==credentials.subject||old.clientId!==env.LXNS_CLIENT_ID||!payload.player?.name||!Array.isArray(payload.scores))continue;
  let until;try{until=await fishSourceLock(source,owner,env);}catch(error){if(error.code==='SOURCE_BUSY')return {source,canSync:false};throw error;}
  try{await fishSaveCredentials(source.id,credentials,env);}finally{await fishRelease(source.id,until,env);}
  return {source,canSync:Date.now()-Number(source.synced_at)>60000};
 }
 return null;
}
async function lxns79IdentityOwner(claims,info,saved,currentUser,env){
 const row=await env.DB.prepare("SELECT user_id FROM identities WHERE provider='lxns' AND subject=?").bind(claims.sub).first();
 if(saved.intent==='link'){
  if(!currentUser||currentUser.id!==saved.userId)throw new AppError('登录账号已变化，请重新授权',409,'LXNS_STATE');
  if(row&&row.user_id!==currentUser.id)throw new AppError('这个落雪账号已关联其他本站账号，请先登录原账号',409,'LXNS_IDENTITY_CONFLICT');
  const own=await env.DB.prepare("SELECT subject FROM identities WHERE provider='lxns' AND user_id=?").bind(currentUser.id).first();if(own&&own.subject!==claims.sub)throw new AppError('本站账号已关联另一个落雪身份，请先解除登录关联',409,'LXNS_IDENTITY_CONFLICT');
  if(!row){try{await env.DB.prepare("INSERT INTO identities(provider,subject,user_id,created_at) VALUES('lxns',?,?,?)").bind(claims.sub,currentUser.id,Date.now()).run();}catch{const winner=await env.DB.prepare("SELECT user_id FROM identities WHERE provider='lxns' AND subject=?").bind(claims.sub).first();if(winner?.user_id!==currentUser.id)throw new AppError('落雪身份关联发生冲突，请重新确认当前账号',409,'LXNS_IDENTITY_CONFLICT');}}
  return currentUser;
 }
 if(currentUser&&(!row||row.user_id!==currentUser.id))throw new AppError('当前已登录其他本站账号，请先退出再使用落雪登录',409,'LXNS_STATE');
 if(row){const user=await env.DB.prepare('SELECT id,username,display_name,qq FROM users WHERE id=?').bind(row.user_id).first();if(!user)throw new AppError('原本站账号不存在，请联系管理员');return user;}
 // A verified external identity is not a completed local registration.
 return null;
}
async function lxns84Registration(request,env,url){
 const input=request.method==='GET'?Object.fromEntries(url.searchParams):await body(request),ticket=String(input.ticket||'');
 if(!/^[a-f0-9]{64}$/.test(ticket))throw new AppError('注册授权已失效，请重新使用落雪登录',409,'LXNS_REGISTRATION');
 const stateHash=await hash(ticket),row=await env.DB.prepare('SELECT * FROM external_auth_states WHERE state_hash=? AND expires_at>?').bind(stateHash,Date.now()).first();
 if(!row)throw new AppError('注册授权已过期，请重新使用落雪登录',409,'LXNS_REGISTRATION');
 const saved=await unseal(row.verifier,env),user=await session(request,env,false);
 if(saved.provider!=='lxns'||saved.intent!=='login'||saved.clientId!==env.LXNS_CLIENT_ID||saved.redirect!==lxns79Callback(request,env)||saved.flowHash!==await hash(lxns79CookieValue(request,'chuni_lxns_flow')))throw new AppError('请回到发起落雪登录的浏览器完成注册',409,'LXNS_STATE');
 if(saved.status==='complete'){
  if(user?.id!==saved.resultUserId)throw new AppError('注册已完成，请用刚设置的用户名和密码登录',409,'LXNS_REGISTRATION');
  return json({ok:true,sourceId:saved.sourceId,complete:true});
 }
 if(saved.status!=='registration'||user)throw new AppError('登录状态已变化，请先退出账号再重新使用落雪登录',409,'LXNS_STATE');
 if(request.method==='GET')return json({displayName:saved.displayName,expiresAt:row.expires_at});
 if(request.method==='DELETE'){await env.DB.prepare('DELETE FROM external_auth_states WHERE state_hash=? AND verifier=?').bind(stateHash,row.verifier).run();return json({ok:true});}
 const username=String(input.username||'').trim().toLowerCase(),display=String(input.displayName||'').trim();
 if(!/^[a-z0-9_]{3,24}$/.test(username)||!validPassword(input.password)||!display||display.length>32)throw new AppError('请填写用户名（3–24位字母、数字或下划线）、密码（10–128位）和显示名（1–32字）');
 await rateAuth(request,env,'auth');await rateAuth(request,env,username);
 if(await env.DB.prepare('SELECT id FROM users WHERE username=?').bind(username).first())throw new AppError('这个用户名已被使用，请换一个；落雪授权仍然有效',409,'USERNAME_TAKEN');
 if(await env.DB.prepare("SELECT user_id FROM identities WHERE provider='lxns' AND subject=?").bind(saved.credentials.subject).first())throw new AppError('这个落雪账号已经关联本站账号，请关闭注册并重新使用落雪登录',409,'LXNS_IDENTITY_CONFLICT');
 const owner={id:crypto.randomUUID(),username,display_name:display,qq:null},sourceId=crypto.randomUUID(),salt=random(),token=random(),now=Date.now();
 const credentials=saved.credentials,payload=await lxns79Read(credentials,env),{next,matched,characterId}=resolveSyncedAvatarPreferences(payload);
 payload.meta={...(payload.meta||{}),characterAvatar:{characterId,matched:!!matched,avatarId:matched?.id||null,avatarName:matched?.name||null}};
 const sealed=await seal(credentials,env),data=JSON.stringify(payload),pref=JSON.stringify(next);assertFileImportRowBudget(data,sealed,pref);
 // One transaction creates the user, binding, scores and session, and consumes the ticket.
 // The conditional first insert makes concurrent/replayed submissions roll back via FK constraints.
 const complete=await seal({provider:'lxns',intent:'login',clientId:saved.clientId,redirect:saved.redirect,flowHash:saved.flowHash,status:'complete',resultUserId:owner.id,sourceId},env);
 const summaryMeta108=await sourceSummaryMetaWithRating108('lxns','oauth',String(payload.player.friend_code),payload,next,env);
 try{await env.DB.batch([
  env.DB.prepare('INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at,password_login_enabled,active_source_id,preferences_json) SELECT ?,?,?,?,?,?,1,?,? WHERE EXISTS(SELECT 1 FROM external_auth_states WHERE state_hash=? AND verifier=? AND expires_at>?)').bind(owner.id,username,display,await passwordHash(input.password,salt),salt,now,sourceId,NEW_USER_PREFERENCES,stateHash,row.verifier,now),
  env.DB.prepare("INSERT INTO identities(provider,subject,user_id,created_at) VALUES('lxns',?,?,?)").bind(credentials.subject,owner.id,now),
  env.DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,summary_meta,source_tag,sample_eligible,synced_at,preferences) VALUES(?,?,'lxns','oauth',?,?,?,?,'cn_arcade',1,?,?)").bind(sourceId,owner.id,String(payload.player.friend_code),sealed,data,summaryMeta108,now,pref),
  env.DB.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)').bind(await hash(token),owner.id,now+2592000000),
  env.DB.prepare('UPDATE external_auth_states SET verifier=?,user_id=? WHERE state_hash=? AND verifier=?').bind(complete,owner.id,stateHash,row.verifier)
 ]);}catch{
  if(await env.DB.prepare('SELECT id FROM users WHERE username=?').bind(username).first())throw new AppError('用户名已被使用或注册已完成，请更换用户名或使用密码登录',409,'USERNAME_TAKEN');
  throw new AppError('注册未完成，请重试；若落雪账号已关联，请重新使用落雪登录',409,'LXNS_REGISTRATION');
 }
 if(typeof archiveSourcePlaylogs==='function'&&Array.isArray(payload.recents)&&payload.recents.length){
  await archiveSourcePlaylogs(env,{sourceId,userId:owner.id,provider:'lxns',region:'cn',recents:payload.recents,prevRecents:[],lastPlayDate:payload.meta?.playerUploadedAt||null,syncTime:now}).catch(()=>{});
 }
 if(typeof syncSourceToUserCollections==='function'){
  let smBoard=null;try{smBoard=JSON.parse(summaryMeta108||'{}')?.earnedBoard||null;}catch{}
  await syncSourceToUserCollections(env,owner.id,{provider:'lxns',mode:'oauth'},payload,{earnedBoard:smBoard,now}).catch(()=>{});
 }
 if(typeof reconcileChallengesAfterSync==='function')
  await reconcileChallengesAfterSync(owner,payload.recents,sourceId,env,{source:{provider:'lxns',mode:'oauth'},payload});
 try{await source79Success(sourceId,payload,env);}catch{console.warn('lxns84.registration_history_failed');}
 try{await syncSourceLeaderboardCharts107(sourceId,payload.scores,now,env);}catch{}
 try{await syncSampleAfterSourceChange(sourceId,owner,env);}catch{console.warn('lxns84.sample_enroll_failed');}
 return json({user:owner,sourceId},201,{'Set-Cookie':cookie(token)});
}
function lxns79Landing(request,env,user){
 const content=user?'<p>授权后将完整成绩绑定到当前本站账号，已有档案与设置会保留。</p><form method="post" action="/api/oauth/lxns/start"><input type="hidden" name="intent" value="link"><button>前往落雪授权</button></form>':'<p>使用落雪账号登录，并读取你的中二成绩。首次使用需设置用户名、密码和显示名，完成注册后自动绑定成绩。</p><form method="post" action="/api/oauth/lxns/start"><input type="hidden" name="intent" value="login"><button>落雪一键登录</button></form>';
 return new Response('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>落雪账号授权 · DeepChuni</title><style>body{background:linear-gradient(120deg,#e4fcfc,#f1e4ff);color:#49365d;font:16px/1.7 system-ui;display:grid;min-height:95vh;place-items:center}main{max-width:420px;padding:28px;background:#fff;border:1px solid #d0bbdf;border-radius:20px}button,a{font:600 16px system-ui;color:#694784}button{padding:12px 24px;border:1px solid #bca2d1;border-radius:12px;background:#eef9fd;cursor:pointer}</style><main><small>DeepChuni | 深度查分</small><h1>落雪账号授权</h1>'+content+'<p><a href="/">返回首页</a></p></main></html>',{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'same-origin','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self' https://maimai.lxns.net; base-uri 'none'; frame-ancestors 'none'"}});
}
async function lxns79OAuthRoute(request,env,url,ctx={}){
 if(url.pathname==='/api/oauth/lxns/register'){
  if(!['GET','POST','DELETE'].includes(request.method))return json({error:'不支持此操作'},405);
  return lxns84Registration(request,env,url);
 }
 if(url.pathname==='/api/oauth/lxns/start'){
  const user=await session(request,env,false);if(!lxns79Ready(env))throw new AppError('落雪账号授权尚未开放，可先使用个人密钥',503,'OAUTH_CONFIG');
  if(request.method==='GET')return lxns79Landing(request,env,user);if(request.method!=='POST')return json({error:'请使用授权按钮'},405);
  const type=request.headers.get('Content-Type')||'',input=type.includes('application/json')?await body(request):Object.fromEntries(new URLSearchParams(await request.text())),intent=input.intent==='login'?'login':'link',wantWrite=env.DEV_SITE!=='1'&&env.DISABLE_LXNS_WRITEBACK!=='1'&&(input.write===true||input.write==='true'||input.write==='1');
  if(intent==='link'&&!user)throw new AppError('请先登录本站账号',401,'LOGIN');if(intent==='login'&&user)throw new AppError('请先退出当前账号，或选择绑定落雪成绩',409,'LXNS_STATE');
  await rateAuth(request,env,'lxns-authorize');const config=await lxns79Discovery(env),state=random(),flow=random(),verifier=random(),nonce=random(),challenge=b64url(await crypto.subtle.digest('SHA-256',encoder.encode(verifier)));
  const requestedScope=wantWrite?LXNS79_WRITE_SCOPES:LXNS79_SCOPES;
  const saved={provider:'lxns',intent,write:wantWrite,userId:user?.id||null,sessionHash:await hash(lxns79CookieValue(request,'chuni_session')),flowHash:await hash(flow),clientId:env.LXNS_CLIENT_ID,redirect:lxns79Callback(request,env),verifier,nonce};
  await env.DB.prepare('DELETE FROM external_auth_states WHERE expires_at<?').bind(Date.now()).run();await env.DB.prepare('INSERT INTO external_auth_states(state_hash,user_id,verifier,expires_at) VALUES(?,?,?,?)').bind(await hash(state),user?.id||null,await seal(saved,env),Date.now()+600000).run();
  const auth=new URL(config.authorization_endpoint);for(const [k,v]of Object.entries({response_type:'code',client_id:env.LXNS_CLIENT_ID,redirect_uri:saved.redirect,scope:requestedScope,state,nonce,code_challenge:challenge,code_challenge_method:'S256'}))auth.searchParams.set(k,v);
  if(request.headers.get('Accept')?.includes('application/json'))return json({authorizationUrl:auth.href},200,{'Set-Cookie':lxns79FlowCookie(flow)});
  return new Response(null,{status:302,headers:{Location:auth.href,'Cache-Control':'no-store','Referrer-Policy':'no-referrer','Set-Cookie':lxns79FlowCookie(flow)}});
 }
 if(url.pathname!=='/oauth/lxns/callback')return null;
 try{
  if(request.method!=='GET')throw new AppError('授权回调格式无效');const state=url.searchParams.get('state')||'';if(!/^[a-f0-9]{64}$/.test(state))throw new AppError('授权链接无效，请重新发起',400,'LXNS_STATE');
  const stateHash=await hash(state),row=await env.DB.prepare('SELECT * FROM external_auth_states WHERE state_hash=? AND expires_at>?').bind(stateHash,Date.now()).first();if(!row)throw new AppError('授权链接已使用或过期，请重新发起',409,'LXNS_STATE');
  const saved=await unseal(row.verifier,env),user=await session(request,env,false);
  if(saved.provider!=='lxns'||saved.clientId!==env.LXNS_CLIENT_ID||saved.redirect!==lxns79Callback(request,env)||saved.flowHash!==await hash(lxns79CookieValue(request,'chuni_lxns_flow')))throw new AppError('授权浏览器已变化，请重新发起',409,'LXNS_STATE');
  if(saved.status==='complete'){if(user?.id!==saved.resultUserId)throw new AppError('登录状态已变化，请重新发起',409,'LXNS_STATE');await ownedSource(saved.sourceId,user,env);return lxns79Redirect(request,env,{linked:'lxns',source:saved.sourceId,...(saved.intent==='login'?{signedIn:'lxns'}:{})});}
  if(saved.status==='registration'){if(user)throw new AppError('登录状态已变化，请重新发起',409,'LXNS_STATE');return lxns79Redirect(request,env,{lxnsRegister:state});}
  if(saved.intent==='link'&&(!user||user.id!==saved.userId||saved.sessionHash!==await hash(lxns79CookieValue(request,'chuni_session'))))throw new AppError('登录状态已变化，请重新发起',409,'LXNS_STATE');
  if(saved.status==='pending')return lxns79Redirect(request,env,{authPending:'lxns'});
  if(url.searchParams.has('error')){await env.DB.prepare('DELETE FROM external_auth_states WHERE state_hash=?').bind(stateHash).run();throw new AppError('已取消落雪授权，原有数据未受影响');}
  const code=url.searchParams.get('code');if(!code||code.length>4096)throw new AppError('未收到有效授权码，请重新发起');
  const claimed=await env.DB.prepare('UPDATE external_auth_states SET verifier=? WHERE state_hash=? AND verifier=?').bind(await seal({...saved,status:'pending'},env),stateHash,row.verifier).run();if(!claimed.meta.changes)return lxns79Redirect(request,env,{authPending:'lxns'});
  try{
   const token=await lxns79Token({grant_type:'authorization_code',code,redirect_uri:saved.redirect,code_verifier:saved.verifier},env),valid=lxns79Tokens(token,{},saved.write?LXNS79_WRITE_SCOPES:LXNS79_SCOPES),config=await lxns79Discovery(env);
   const identity=await Promise.allSettled([lxns79IDToken(token.id_token,saved.nonce,env),lxns79JSON(config.userinfo_endpoint,{headers:{Authorization:'Bearer '+valid.token}},env,'落雪身份信息')]);
   if(identity[0].status==='rejected')throw identity[0].reason;if(identity[1].status==='rejected')throw identity[1].reason;
   const claims=identity[0].value,{response,data:info}=identity[1].value;if(!response.ok||info.sub!==claims.sub)throw new AppError('落雪授权身份不一致',409,'LXNS_IDENTITY');
   const credentials={mode:'oauth',provider:'lxns',...valid,subject:claims.sub,clientId:env.LXNS_CLIENT_ID,refreshPending:false},owner=await lxns79IdentityOwner(claims,info,saved,user,env);
   if(!owner){
    const pending={provider:'lxns',intent:'login',clientId:saved.clientId,redirect:saved.redirect,flowHash:saved.flowHash,status:'registration',displayName:String(info.name||info.preferred_username||'落雪玩家').trim().slice(0,32),credentials};
    await env.DB.prepare('UPDATE external_auth_states SET verifier=?,expires_at=? WHERE state_hash=?').bind(await seal(pending,env),Math.min(Date.now()+600000,credentials.expiresAt),stateHash).run();
    return lxns79Redirect(request,env,{lxnsRegister:state});
   }
   if(saved.intent==='login'){
    const cached=await lxns93CachedLogin(owner,credentials,env);
    if(cached){
     await env.DB.prepare('UPDATE external_auth_states SET verifier=? WHERE state_hash=?').bind(await seal({...saved,status:'complete',resultUserId:owner.id,sourceId:cached.source.id,verifier:undefined,nonce:undefined},env),stateHash).run();
     const sessionCookie=await issueSession(owner,env),syncing=cached.canSync&&typeof ctx.waitUntil==='function';
     if(syncing)ctx.waitUntil(syncSource79(cached.source,owner,env,ctx).catch(()=>{}));
     return lxns79Redirect(request,env,{linked:'lxns',signedIn:'lxns',source:cached.source.id,...(syncing?{syncing:'1'}:{})},sessionCookie);
    }
   }
   const payload=await lxns79Read(credentials,env),source=await lxns79Save(owner,credentials,payload,env);
   if(saved.write){
    try{
     const uRow=await env.DB.prepare('SELECT preferences_json FROM users WHERE id=?').bind(owner.id).first();
     let uPrefs={};try{uPrefs=JSON.parse(uRow?.preferences_json||'{}')||{};}catch{}
     uPrefs.syncWriteLxns=true;
     await env.DB.prepare('UPDATE users SET preferences_json=? WHERE id=?').bind(JSON.stringify(uPrefs),owner.id).run();
    }catch{}
   }
   await env.DB.prepare('UPDATE external_auth_states SET verifier=? WHERE state_hash=?').bind(await seal({...saved,status:'complete',resultUserId:owner.id,sourceId:source.sourceId,verifier:undefined,nonce:undefined},env),stateHash).run();
   return lxns79Redirect(request,env,{linked:'lxns',source:source.sourceId,...(saved.intent==='login'?{signedIn:'lxns'}:{}),...(saved.write?{lxnsWriteReady:'1'}:{})},saved.intent==='login'?await issueSession(owner,env):null);
  }catch(error){await env.DB.prepare('DELETE FROM external_auth_states WHERE state_hash=?').bind(stateHash).run();throw error;}
 }catch(error){return lxns79Redirect(request,env,{authError:error instanceof AppError?error.message:'落雪授权暂未完成，请重新尝试'});}
}
