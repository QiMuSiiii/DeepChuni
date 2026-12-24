// Diving-Fish confidential web client. All provider tokens remain server-side.
const FISH_ISSUER='https://auth.diving-fish.com';
const FISH_SCOPES='openid profile chunithm.records.read';
let fishDiscoveryCache=null,fishKeysCache=null;
function fishOAuthReady(env){return !!(env.FISH_CLIENT_ID&&env.FISH_CLIENT_SECRET);}
function fishCallback(request,env){return (env.PUBLIC_ORIGIN||new URL(request.url).origin).replace(/\/$/,'')+'/oauth/fish/callback';}
function fishRedirect(request,env,params){const url=new URL('/',fishCallback(request,env));for(const [k,v]of Object.entries(params))url.searchParams.set(k,v);url.hash='profile';return new Response(null,{status:303,headers:{Location:url.href,'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});}
async function fishJSON(url,init={},stage='水鱼服务',timeout=15000){
 let response,data;
 try{response=await fetch(url,{...init,redirect:'manual',signal:AbortSignal.timeout(timeout)});}catch(error){console.warn('fish77.connection',JSON.stringify({stage,errorType:error?.name||'Error'}));throw new AppError(stage+'暂时连不上，请过几分钟再试',502,'FISH_NETWORK');}
 if(response.status>=300&&response.status<400)throw new AppError(stage+'暂时出错，请过几分钟再试',502,'FISH_REDIRECT');
 try{data=await response.json();}catch{console.warn('fish77.response',JSON.stringify({stage,status:response.status,type:response.headers.get('Content-Type')?.slice(0,80)}));throw new AppError(stage+'暂时出错（'+response.status+'），请过几分钟再试',502,'FISH_RESPONSE');}
 return {response,data};
}
async function fishDiscovery(){
 if(fishDiscoveryCache?.until>Date.now())return fishDiscoveryCache.value;
 const {response,data}=await fishJSON(FISH_ISSUER+'/.well-known/openid-configuration',{},'水鱼授权服务',8000);
 if(!response.ok||data.issuer!==FISH_ISSUER)throw new AppError('水鱼的授权服务暂时出错，请过几分钟再试',502,'FISH_DISCOVERY');
 for(const name of ['authorization_endpoint','token_endpoint','userinfo_endpoint','jwks_uri']){
  let u;try{u=new URL(data[name]);}catch{throw new AppError('水鱼的授权服务暂时出错，请过几分钟再试',502,'FISH_DISCOVERY');}
  if(u.origin!==FISH_ISSUER||u.username||u.password||u.hash)throw new AppError('水鱼的授权服务暂时出错，请过几分钟再试',502,'FISH_DISCOVERY');
 }
 fishDiscoveryCache={value:data,until:Date.now()+300000};return data;
}
function fishTokenData(data,previous=null){
 const token=data?.access_token,refresh=data?.refresh_token,expires=Number(data?.expires_in),scope=data?.scope??previous?.scope;
 if(data?.token_type?.toLowerCase()!=='bearer'||typeof token!=='string'||!token||token.length>16000||/[\r\n]/.test(token)||typeof refresh!=='string'||!refresh||refresh.length>16000||/[\r\n]/.test(refresh)||!Number.isFinite(expires)||expires<=0||expires>86400||typeof scope!=='string'||!FISH_SCOPES.split(' ').every(s=>scope.split(' ').includes(s)))throw new AppError('水鱼返回的授权信息不完整，请重新授权',409,'FISH_REAUTHORIZE');
 return {token,refresh_token:refresh,expiresAt:Date.now()+expires*1000,scope};
}
async function fishToken(fields,env){
 const discovery=await fishDiscovery();
 const {response,data}=await fishJSON(discovery.token_endpoint,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({...fields,client_id:env.FISH_CLIENT_ID,client_secret:env.FISH_CLIENT_SECRET})},'水鱼授权',20000);
 if(!response.ok){
  if(data?.error==='invalid_client')throw new AppError('本站的水鱼授权设置有问题，请联系管理员',503,'FISH_CONFIG');
  if(data?.error==='invalid_scope')throw new AppError('本站的水鱼授权设置有问题，请联系管理员',503,'FISH_CONFIG');
  if(response.status===429)throw new AppError('水鱼现在请求太多，请等一分钟再试',429,'FISH_LIMIT');
  if(response.status>=500)throw new AppError('水鱼的授权服务暂时出错，请过几分钟再试',502,'FISH_TRANSIENT_REFRESH');
  throw new AppError('水鱼授权已过期或已撤销，请重新授权',409,'FISH_REAUTHORIZE');
 }
 return data;
}
function fishJWTPart(part){if(typeof part!=='string'||!/^[A-Za-z0-9_-]+$/.test(part))throw Error('jwt');const b64=part.replace(/-/g,'+').replace(/_/g,'/');return Uint8Array.from(atob(b64+'='.repeat((4-b64.length%4)%4)),c=>c.charCodeAt(0));}
async function fishIDToken(token,nonce,env){
 try{
  if(typeof token!=='string'||token.length>24000)throw Error('jwt');const parts=token.split('.');if(parts.length!==3)throw Error('jwt');const header=JSON.parse(new TextDecoder().decode(fishJWTPart(parts[0]))),claims=JSON.parse(new TextDecoder().decode(fishJWTPart(parts[1])));
  if(header.alg!=='RS256'||typeof header.kid!=='string'||header.crit)throw Error('header');
  const discovery=await fishDiscovery();let key=fishKeysCache?.until>Date.now()?fishKeysCache.keys.find(k=>k.kid===header.kid):null;
  if(!key){const {response,data}=await fishJSON(discovery.jwks_uri,{},'水鱼身份校验',8000);if(!response.ok||!Array.isArray(data.keys)||data.keys.length>32)throw Error('jwks');fishKeysCache={keys:data.keys,until:Date.now()+300000};key=data.keys.find(k=>k.kid===header.kid);}
  if(!key||key.kty!=='RSA'||key.use&&key.use!=='sig'||key.alg&&key.alg!=='RS256')throw Error('key');
  const imported=await crypto.subtle.importKey('jwk',key,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
  if(!await crypto.subtle.verify('RSASSA-PKCS1-v1_5',imported,fishJWTPart(parts[2]),encoder.encode(parts[0]+'.'+parts[1])))throw Error('signature');
  const now=Date.now()/1000,aud=Array.isArray(claims.aud)?claims.aud:[claims.aud];
  if(claims.iss!==FISH_ISSUER||!aud.includes(env.FISH_CLIENT_ID)||aud.length>1&&claims.azp!==env.FISH_CLIENT_ID||claims.azp&&claims.azp!==env.FISH_CLIENT_ID||!Number.isFinite(claims.exp)||claims.exp<now-30||!Number.isFinite(claims.iat)||claims.iat>now+60||claims.nbf!=null&&claims.nbf>now+60||typeof claims.nonce!=='string'||!equal(claims.nonce,nonce)||typeof claims.sub!=='string'||!claims.sub||claims.sub.length>128)throw Error('claims');
  return claims;
 }catch{throw new AppError('水鱼身份校验未通过，请重新授权',409,'FISH_IDENTITY');}
}
async function fishUserInfo(accessToken,env,claims){
 const discovery=await fishDiscovery(),{response,data}=await fishJSON(discovery.userinfo_endpoint,{headers:{Authorization:'Bearer '+accessToken}},'水鱼用户资料',10000);
 if(!response.ok||data.sub!==claims.sub)throw new AppError('水鱼授权身份不一致，请重新授权',409,'FISH_IDENTITY');return data;
}
async function fishOAuthRecords(credentials,env){
 const {response,data}=await fishJSON('https://www.diving-fish.com/api/chunithmprober/player/records',{headers:{Authorization:'Bearer '+credentials.token}},'水鱼成绩',20000);
 if(response.status===401)throw new AppError('水鱼授权已失效，请重新授权',409,'FISH_ACCESS_EXPIRED');
 if(response.status===403)throw new AppError('水鱼没有允许本站读取成绩，请到水鱼确认已同意使用条款，再授权一次中二成绩',403,'FISH_ACCESS');
 if(response.status===429)throw new AppError('水鱼今天的查询次数可能用完了，请晚些或明天再试',429,'FISH_LIMIT');
 if(!response.ok)throw new AppError('水鱼网站暂时出错，不是你的账号问题，请过几分钟再试',502,'FISH_UPSTREAM');
 const payload=await normalizeFishRecords(data,env);payload.meta.authMethod='fish-oauth';return payload;
}
async function fishSourceLock(source,user,env){
 const until=Date.now()+35000,result=await env.DB.prepare('UPDATE sources SET refreshing_until=? WHERE id=? AND user_id=? AND (refreshing_until IS NULL OR refreshing_until<?)').bind(until,source.id,user.id,Date.now()).run();
 if(!result.meta.changes)throw new AppError('这份成绩正在同步，请稍后再试',409,'SOURCE_BUSY');return until;
}
async function fishRelease(sourceId,until,env){await env.DB.prepare('UPDATE sources SET refreshing_until=NULL WHERE id=? AND refreshing_until=?').bind(sourceId,until).run();}
async function fishSaveCredentials(id,credentials,env){await env.DB.prepare('UPDATE sources SET credentials=? WHERE id=?').bind(await seal(credentials,env),id).run();}
async function fishRefresh(source,credentials,env){
 const pendingStale=Boolean(credentials.refreshPending&&!credentials.needsReauthorize&&Number.isFinite(credentials.refreshPendingAt)&&Date.now()-credentials.refreshPendingAt>60000);
 if((credentials.refreshPending&&!pendingStale)||credentials.needsReauthorize)throw new AppError('水鱼授权需要重新确认，请重新授权后同步',409,'FISH_REAUTHORIZE');
 // Never reuse a possibly consumed refresh token after a timeout or worker restart.
 const pending={...credentials,refreshPending:true,refreshPendingAt:Date.now()};await fishSaveCredentials(source.id,pending,env);
 let next;try{next=fishTokenData(await fishToken({grant_type:'refresh_token',refresh_token:credentials.refresh_token},env),credentials);}
 catch(error){if(['FISH_LIMIT','FISH_TRANSIENT_REFRESH','FISH_CONFIG'].includes(error.code)){await fishSaveCredentials(source.id,{...credentials,refreshPending:false,refreshPendingAt:null},env);}else{await fishSaveCredentials(source.id,{...pending,needsReauthorize:true},env);}throw error;}
 const fresh={...credentials,...next,refreshPending:false,refreshPendingAt:null,needsReauthorize:false};
 await fishSaveCredentials(source.id,fresh,env);return fresh;
}
async function fishOAuthSync(sourceId,user,env,ctx=null,cnNow=Date.now()){
 if(!fishOAuthReady(env))throw new AppError('水鱼授权暂未配置，请联系站点管理员',503,'FISH_CONFIG');
 const first=await ownedSource(sourceId,user,env),until=await fishSourceLock(first,user,env);
 try{
  await rateAuth(requestForFishRate(user),env,'fish-sync');
  const source=await ownedSource(sourceId,user,env);let credentials=await unseal(source.credentials,env);
  if(source.mode!=='fish-oauth'||credentials.mode!=='fish-oauth'||credentials.clientId!==env.FISH_CLIENT_ID)throw new AppError('水鱼应用已变更，请重新授权',409,'FISH_REAUTHORIZE');
  const pendingStale=Boolean(credentials.refreshPending&&!credentials.needsReauthorize&&Number.isFinite(credentials.refreshPendingAt)&&Date.now()-credentials.refreshPendingAt>60000);
  if(credentials.needsReauthorize||(credentials.refreshPending&&!pendingStale))throw new AppError('水鱼授权需要重新确认，请重新授权后同步',409,'FISH_REAUTHORIZE');
  let renewed=false;if(credentials.expiresAt<Date.now()+60000){credentials=await fishRefresh(source,credentials,env);renewed=true;}
  let payload;try{payload=await fishOAuthRecords(credentials,env);}catch(error){if(error.code!=='FISH_ACCESS_EXPIRED'||renewed)throw error;credentials=await fishRefresh(source,credentials,env);payload=await fishOAuthRecords(credentials,env);}
  if(String(payload.meta.fishUser)!==source.friend_code)throw new AppError('水鱼成绩归属已变化，请重新绑定',409,'FISH_IDENTITY');
  const latest=await ownedSource(sourceId,user,env);assertFileImportRowBudget(JSON.stringify(payload),await seal(credentials,env),latest.preferences||'{}');
  const prevScores180=(()=>{try{return JSON.parse(latest.payload||'{}')?.scores||[];}catch{return [];}})();
  await applySyncedAvatarPreference(sourceId,user,payload,env);
  const unlockRes180=typeof applyAutoUnlockLocksAfterSync180==='function'?await applyAutoUnlockLocksAfterSync180(sourceId,user,prevScores180,payload.scores,env,cnNow):{autoUnlockedSongs:[],autoUnlockedCharts:[]};
  const refreshedLatest=await ownedSource(sourceId,user,env);
  const prunedPrefs231=typeof pruneStaleScoreOverrides231==='function'?pruneStaleScoreOverrides231(refreshedLatest.preferences,payload.scores):null;
  const effPrefs231=prunedPrefs231||refreshedLatest.preferences||'{}';
  const summaryMeta=await sourceSummaryMetaWithRating108('fish',refreshedLatest.mode,refreshedLatest.friend_code,payload,JSON.parse(effPrefs231),env),elig=sourceSampleEligible('fish',refreshedLatest.mode,payload,refreshedLatest.source_tag);
  const syncedNow=Date.now();
  await env.DB.batch([
   prunedPrefs231
    ?env.DB.prepare('UPDATE sources SET payload=?,preferences=?,summary_meta=?,sample_eligible=?,synced_at=?,refreshing_until=NULL WHERE id=? AND user_id=?').bind(JSON.stringify(payload),prunedPrefs231,summaryMeta,elig,syncedNow,sourceId,user.id)
    :env.DB.prepare('UPDATE sources SET payload=?,summary_meta=?,sample_eligible=?,synced_at=?,refreshing_until=NULL WHERE id=? AND user_id=?').bind(JSON.stringify(payload),summaryMeta,elig,syncedNow,sourceId,user.id),
   env.DB.prepare("INSERT INTO source_health(source_id,status,attempted_at,succeeded_at) VALUES(?,'ready',?,?) ON CONFLICT(source_id) DO UPDATE SET status='ready',attempted_at=excluded.attempted_at,succeeded_at=excluded.succeeded_at,error_code=NULL,error_message=NULL").bind(sourceId,syncedNow,syncedNow)
  ]);
  const [,,completedTodos,completedChallenges]=await Promise.all([
   syncSourceLeaderboardCharts107(sourceId,payload.scores,syncedNow,env).catch(()=>{}),
   syncSampleAfterSourceChange(sourceId,user,env).catch(()=>{}),
   reconcileTodosAfterSync(user,payload.scores,env).catch(()=>[]),
   typeof reconcileChallengesAfterSync==='function'?reconcileChallengesAfterSync(user,payload.recents,sourceId,env,{trustedSource:true}).catch(()=>[]):Promise.resolve([])
  ]);
  if(typeof annual231RecordSync==='function'){
   const aJob=annual231RecordSync(env,user.id,{provider:'fish',summaryMeta,prevScores:prevScores180,nextScores:payload.scores,todosDone:completedTodos.length}).catch(()=>{});
   if(ctx&&typeof ctx.waitUntil==='function')ctx.waitUntil(aJob);
  }
  if(prunedPrefs231)refreshedLatest.preferences=prunedPrefs231;
  return {...payload,sourceId,completedTodos,completedChallenges,autoUnlockedSongs:unlockRes180.autoUnlockedSongs,autoUnlockedCharts:unlockRes180.autoUnlockedCharts,...sourceScoreView(refreshedLatest)};
 }finally{await fishRelease(sourceId,until,env).catch(()=>{});}
}
function requestForFishRate(user){return {headers:new Headers({'CF-Connecting-IP':'fish-user:'+user.id})};}
async function saveFishOAuthSource(user,credentials,payload,env){
 const existing=await env.DB.prepare("SELECT id FROM sources WHERE user_id=? AND provider='fish' AND friend_code=?").bind(user.id,String(payload.meta.fishUser)).first();
 if(!existing&&(await env.DB.prepare("SELECT COUNT(*) AS n FROM sources WHERE user_id=? AND provider!='manual'").bind(user.id).first()).n>=8)throw new AppError('每个账号最多保存 8 份成绩，请先移除不需要的档案');
 let until;if(existing)until=await fishSourceLock(existing,user,env);
 try{assertFileImportRowBudget(JSON.stringify(payload),await seal(credentials,env),existing?(await ownedSource(existing.id,user,env)).preferences||'{}':'{}');return await saveSource(user,credentials,payload,env);}
 finally{if(existing)await fishRelease(existing.id,until,env);}
}
async function fishLanding(request,env){
 const user=await session(request,env,false),bound=user?await env.DB.prepare("SELECT id FROM sources WHERE user_id=? AND provider='fish' ORDER BY synced_at DESC LIMIT 1").bind(user.id).first():null;
 const view=bound?'/?linked=fish&source='+encodeURIComponent(bound.id)+'#profile':'/';
 const content=!user?'<p>先登录 DeepChuni，再绑定自己的水鱼成绩。</p><a class="button" href="/">返回首页登录</a>':bound?'<p>水鱼成绩已经绑定。可以直接查看档案，需要更换授权时再重新授权。</p><a class="button" href="'+view+'">查看已绑定成绩</a><form action="/api/oauth/fish/start" method="post"><button class="secondary">重新授权水鱼</button></form>':'<p>在水鱼页面登录并同意后，自动返回本站同步你的中二成绩。</p><form action="/api/oauth/fish/start" method="post"><button class="button">前往水鱼授权</button></form>';
 return new Response('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>绑定水鱼成绩 · DeepChuni</title><style>body{margin:0;min-height:100dvh;display:grid;place-items:center;background:linear-gradient(135deg,#e0fcfa,#efe5ff);font:16px/1.7 system-ui,sans-serif;color:#453453}main{box-sizing:border-box;width:min(460px,calc(100% - 32px));padding:28px;border:1px solid #cdbce4;border-radius:20px;background:#fffefd;box-shadow:0 12px 40px #795a9a15}small{color:#88759b}h1{font-size:25px;margin:12px 0}p{color:#72617d}.button,button{box-sizing:border-box;display:block;width:100%;border:1px solid #bda4d7;border-radius:10px;padding:12px;font:600 15px system-ui;text-align:center;text-decoration:none;cursor:pointer;background:linear-gradient(120deg,#e6fcff,#f0e2ff);color:#62447f}form{margin:12px 0 0}.secondary{background:#fff}a.back{display:block;text-align:center;margin-top:18px;color:#8a729d;font-size:13px}</style><main><small>DeepChuni | 深度查分</small><h1>绑定水鱼成绩</h1>'+content+'<a class="back" href="/">返回 DeepChuni</a></main></html>',{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'same-origin','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self' https://auth.diving-fish.com; base-uri 'none'; frame-ancestors 'none'"}});
}
async function fishOAuthRoute(request,env,url){
 if(url.pathname==='/api/oauth/fish/start'){
  // GET may be fetched by link previews. Only an explicit same-origin POST starts OAuth.
  if(request.method==='GET')return fishLanding(request,env);
  if(request.method!=='POST')return json({error:'请使用授权入口'},405);
  const user=await session(request,env);if(!fishOAuthReady(env))throw new AppError('水鱼快捷授权暂未开放，可先使用 Import-Token',503,'FISH_CONFIG');
  await rateAuth(request,env,'fish-authorize');const discovery=await fishDiscovery(),state=random(),verifier=random(),nonce=random(),challenge=b64url(await crypto.subtle.digest('SHA-256',encoder.encode(verifier))),sessionHash=await hash(request.headers.get('Cookie')?.match(/(?:^|;\s*)chuni_session=([a-f0-9]{64})/)?.[1]||'');
  await env.DB.prepare('DELETE FROM oauth_states WHERE expires_at<?').bind(Date.now()).run();
  await env.DB.prepare('INSERT INTO oauth_states(state_hash,user_id,verifier,expires_at) VALUES(?,?,?,?)').bind('fish:'+await hash(state),user.id,await seal({provider:'fish',verifier,nonce,sessionHash,clientId:env.FISH_CLIENT_ID,redirect:fishCallback(request,env)},env),Date.now()+600000).run();
  const auth=new URL(discovery.authorization_endpoint);for(const [k,v]of Object.entries({response_type:'code',client_id:env.FISH_CLIENT_ID,redirect_uri:fishCallback(request,env),scope:FISH_SCOPES,state,nonce,code_challenge:challenge,code_challenge_method:'S256'}))auth.searchParams.set(k,v);
  return new Response(null,{status:302,headers:{Location:auth.href,'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
 }
 if(url.pathname!=='/oauth/fish/callback')return null;
 try{
  if(request.method!=='GET')throw new AppError('授权回调格式不正确');
  const user=await session(request,env),state=url.searchParams.get('state')||'';if(!/^[a-f0-9]{64}$/.test(state))throw new AppError('授权链接无效或已过期，请从本站重新发起',400,'FISH_STATE');
  const stateHash='fish:'+await hash(state),row=await env.DB.prepare('SELECT verifier FROM oauth_states WHERE state_hash=? AND user_id=? AND expires_at>?').bind(stateHash,user.id,Date.now()).first();if(!row)throw new AppError('授权链接已使用或过期，请从本站重新发起',400,'FISH_STATE');
  const saved=await unseal(row.verifier,env),sessionHash=await hash(request.headers.get('Cookie')?.match(/(?:^|;\s*)chuni_session=([a-f0-9]{64})/)?.[1]||'');
  if(saved.provider!=='fish'||saved.sessionHash!==sessionHash||saved.clientId!==env.FISH_CLIENT_ID||saved.redirect!==fishCallback(request,env))throw new AppError('登录状态已变化，请重新发起水鱼授权',409,'FISH_STATE');
  if(saved.status==='complete'){const source=await ownedSource(saved.sourceId,user,env);return fishRedirect(request,env,{linked:'fish',source:source.id});}
  if(saved.status==='pending')return fishRedirect(request,env,{authPending:'fish'});
  if(url.searchParams.has('error')){await env.DB.prepare('DELETE FROM oauth_states WHERE state_hash=? AND user_id=?').bind(stateHash,user.id).run();throw new AppError('已取消水鱼授权，原有成绩未受影响');}
  const code=url.searchParams.get('code');if(!code||code.length>4096||!fishOAuthReady(env))throw new AppError('授权信息不完整，请重新发起');
  const claimed=await env.DB.prepare('UPDATE oauth_states SET verifier=? WHERE state_hash=? AND user_id=? AND verifier=?').bind(await seal({...saved,status:'pending'},env),stateHash,user.id,row.verifier).run();if(!claimed.meta.changes)return fishRedirect(request,env,{authPending:'fish'});
  try{
   const token=await fishToken({grant_type:'authorization_code',code,redirect_uri:saved.redirect,code_verifier:saved.verifier},env),valid=fishTokenData(token),claims=await fishIDToken(token.id_token,saved.nonce,env),info=await fishUserInfo(valid.token,env,claims);
   const credentials={mode:'fish-oauth',...valid,subject:info.sub,clientId:env.FISH_CLIENT_ID,refreshPending:false},payload=await fishOAuthRecords(credentials,env);
   if(info.preferred_username&&String(info.preferred_username).normalize('NFKC').toLowerCase()!==String(payload.meta.fishUser).normalize('NFKC').toLowerCase())throw new AppError('水鱼资料与成绩归属不一致，请重新授权',409,'FISH_IDENTITY');
   const source=await saveFishOAuthSource(user,credentials,payload,env);
   await env.DB.prepare('UPDATE oauth_states SET verifier=? WHERE state_hash=? AND user_id=?').bind(await seal({provider:'fish',status:'complete',sourceId:source.sourceId,sessionHash,clientId:env.FISH_CLIENT_ID,redirect:saved.redirect},env),stateHash,user.id).run();
   return fishRedirect(request,env,{linked:'fish',source:source.sourceId});
  }catch(error){await env.DB.prepare('DELETE FROM oauth_states WHERE state_hash=? AND user_id=?').bind(stateHash,user.id).run();throw error;}
 }catch(error){return fishRedirect(request,env,{authError:error instanceof AppError?error.message:'水鱼授权暂未完成，请稍后从本站重试'});}
}
