// DeepChuni v220 · Partner gateway for NoneBot / NapCat (OneBot) bots.
// Reuses the official QQ bot command parser, bindings, games and image renderer.
// Auth: Cloudflare Secret PARTNER_BOTS = {"botId":{"token":"...","allowGroups":["..."]}}
const QQ220_RATE=new Map();
const QQ242_STATUS_RATE=new Map();
const QQ222_KEYS_DB_ID='qq222:partner_keys';
const QQ222_KEYS_FOREVER=9999999999999;

function qq222KeyStats(){
 if(!globalThis.__dcPartnerKeyStats222)globalThis.__dcPartnerKeyStats222=new Map();
 return globalThis.__dcPartnerKeyStats222;
}
function qq222RecordKeyUse(botId){
 try{
  const m=qq222KeyStats(),cur=m.get(botId)||{calls:0,lastUsedAt:0};
  cur.calls++;cur.lastUsedAt=Date.now();m.set(botId,cur);
 }catch{}
}
function qq222MaskToken(tok){
 const s=String(tok||'').trim();
 if(!s)return '未配置';
 if(s.length<=8)return '****'+s.slice(-2);
 const pref=s.startsWith('dc_bot_')?'dc_bot_':'';
 return pref+'****'+s.slice(-4);
}
function qq222ParseGroups(raw){
 if(raw==null||raw==='')return null;
 const list=Array.isArray(raw)?raw:String(raw).split(/[,，\s\n]+/);
 const clean=[...new Set(list.map(x=>String(x||'').trim()).filter(x=>/^[A-Za-z0-9_-]{1,64}$/.test(x)))];
 return clean.length?clean:null;
}
function qq222GenerateToken(){
 const arr=crypto.getRandomValues(new Uint8Array(20));
 let hex='';for(const b of arr)hex+=b.toString(16).padStart(2,'0');
 return 'dc_bot_'+hex;
}
function qq222ListEnvBots(env){
 const out=[];
 if(!env?.PARTNER_BOTS)return out;
 try{
  const parsed=typeof env.PARTNER_BOTS==='string'?JSON.parse(env.PARTNER_BOTS):env.PARTNER_BOTS;
  const entries=Array.isArray(parsed)
   ?parsed.map(x=>[String(x?.botId||x?.id||'').trim(),x]).filter(([id])=>id)
   :Object.entries(parsed||{});
  for(const [botId,item] of entries){
   if(!item||typeof item!=='object')continue;
   const token=String(item.token||item.secret||'').trim();
   const grp=Array.isArray(item.allowGroups)?item.allowGroups:(Array.isArray(item.allowedGroups)?item.allowedGroups:null);
   out.push({
    botId,
    label:String(item.label||item.name||botId).trim().slice(0,60),
    token,
    allowGroups:grp&&grp.length?grp.map(String):null,
    allowPrivate:item.allowPrivate!==false,
    enabled:item.enabled!==false,
    source:'env'
   });
  }
 }catch{}
 return out;
}
async function qq222LoadDbKeys(env,force=false){
 const now=Date.now();
 const cached=globalThis.__dcPartnerKeysCache222;
 if(!force&&cached&&cached.expires>now)return cached.data;
 let data={keys:{},envOverrides:{}};
 if(env?.DB){
  try{
   const row=await env.DB.prepare('SELECT spec FROM qq_bot_contexts149 WHERE qq_id=?').bind(QQ222_KEYS_DB_ID).first();
   if(row?.spec){
    let parsed=null;
    if(row.spec.startsWith('sealed:')&&typeof unseal==='function'&&env?.DATA_KEY){
     parsed=await unseal(row.spec.slice(7),env).catch(()=>null);
    }else{
     try{parsed=JSON.parse(row.spec);}catch{}
    }
    if(parsed&&typeof parsed==='object'){
     data={keys:parsed.keys&&typeof parsed.keys==='object'?parsed.keys:{},envOverrides:parsed.envOverrides&&typeof parsed.envOverrides==='object'?parsed.envOverrides:{}};
    }
   }
  }catch{}
 }
 globalThis.__dcPartnerKeysCache222={data,expires:now+60000};
 return data;
}
async function qq222SaveDbKeys(env,data){
 if(!env?.DB)throw new Error('数据库不可用');
 let spec=JSON.stringify(data||{keys:{},envOverrides:{}});
 if(typeof seal==='function'&&env?.DATA_KEY){
  spec='sealed:'+await seal(data||{keys:{},envOverrides:{}},env);
 }
 await env.DB.prepare('INSERT INTO qq_bot_contexts149(qq_id,spec,page,total_pages,expires_at) VALUES(?,?,1,1,?) ON CONFLICT(qq_id) DO UPDATE SET spec=excluded.spec,expires_at=excluded.expires_at')
  .bind(QQ222_KEYS_DB_ID,spec,QQ222_KEYS_FOREVER).run();
 globalThis.__dcPartnerKeysCache222=null;
}
async function qq222MergedBots(env,force=false){
 const db=await qq222LoadDbKeys(env,force);
 const map=new Map();
 for(const eb of qq222ListEnvBots(env)){
  const ov=db.envOverrides?.[eb.botId]||null;
  map.set(eb.botId,{
   botId:eb.botId,
   label:ov?.label??eb.label,
   token:eb.token,
   allowGroups:ov&&Object.hasOwn(ov,'allowGroups')?ov.allowGroups:eb.allowGroups,
   allowPrivate:ov&&typeof ov.allowPrivate==='boolean'?ov.allowPrivate:eb.allowPrivate,
   enabled:ov&&typeof ov.enabled==='boolean'?ov.enabled:eb.enabled,
   source:'env',
   hasOverride:Boolean(ov),
   createdAt:null,
   updatedAt:ov?.updatedAt||null
  });
 }
 for(const [botId,kb] of Object.entries(db.keys||{})){
  if(!kb||typeof kb!=='object')continue;
  map.set(botId,{
   botId,
   label:String(kb.label||botId).slice(0,60),
   token:String(kb.token||'').trim(),
   allowGroups:Array.isArray(kb.allowGroups)&&kb.allowGroups.length?kb.allowGroups.map(String):null,
   allowPrivate:kb.allowPrivate!==false,
   enabled:kb.enabled!==false,
   source:'admin',
   hasOverride:false,
   createdAt:Number(kb.createdAt)||null,
   updatedAt:Number(kb.updatedAt)||null
  });
 }
 return map;
}
export async function adminQQBotKeysList222(env){
 const map=await qq222MergedBots(env,true);
 const stats=qq222KeyStats();
 const out=[];
 for(const item of map.values()){
  const st=stats.get(item.botId)||{calls:0,lastUsedAt:0};
  out.push({
   botId:item.botId,
   label:item.label,
   source:item.source,
   hasOverride:item.hasOverride,
   enabled:item.enabled,
   hasToken:Boolean(item.token),
   tokenMasked:qq222MaskToken(item.token),
   allowGroups:item.allowGroups,
   allowedGroupsCount:Array.isArray(item.allowGroups)?item.allowGroups.length:0,
   allowPrivate:item.allowPrivate,
   createdAt:item.createdAt,
   updatedAt:item.updatedAt,
   calls:st.calls,
   lastUsedAt:st.lastUsedAt||null
  });
 }
 out.sort((a,b)=>(a.source==='env'?-1:b.source==='env'?1:0)||((b.createdAt||0)-(a.createdAt||0))||a.botId.localeCompare(b.botId));
 return out;
}
export async function adminQQBotKeyMutate222(env,body){
 const action=String(body?.action||'').trim();
 const botId=String(body?.botId||'').trim();
 if(!/^[A-Za-z0-9_-]{1,64}$/.test(botId))throw Object.assign(Error('Bot ID 须为 1–64 位字母、数字、下划线或短横线'),{status:400});
 const db=await qq222LoadDbKeys(env,true);
 const merged=await qq222MergedBots(env,true);
 const existing=merged.get(botId);

 if(action==='reveal'){
  if(!existing||!existing.token)throw Object.assign(Error('找不到该 API 密钥'),{status:404});
  return {ok:true,botId,source:existing.source,label:existing.label,token:existing.token};
 }
 if(action==='create'){
  if(existing)throw Object.assign(Error('该 Bot ID 已存在，请换一个标识名'),{status:409});
  const token=qq222GenerateToken();
  const now=Date.now();
  const entry={
   label:String(body?.label||botId).trim().slice(0,60)||botId,
   token,
   allowGroups:qq222ParseGroups(body?.allowGroups),
   allowPrivate:body?.allowPrivate!==false,
   enabled:body?.enabled!==false,
   createdAt:now,
   updatedAt:now
  };
  db.keys[botId]=entry;
  await qq222SaveDbKeys(env,db);
  return {ok:true,botId,token,label:entry.label,tokenMasked:qq222MaskToken(token)};
 }
 if(!existing)throw Object.assign(Error('找不到对应的 API 密钥'),{status:404});
 if(action==='update'){
  const label=String(body?.label??existing.label).trim().slice(0,60)||botId;
  const allowGroups=Object.hasOwn(body||{},'allowGroups')?qq222ParseGroups(body.allowGroups):existing.allowGroups;
  const allowPrivate=typeof body?.allowPrivate==='boolean'?body.allowPrivate:existing.allowPrivate;
  const enabled=typeof body?.enabled==='boolean'?body.enabled:existing.enabled;
  if(existing.source==='env'){
   db.envOverrides[botId]={label,allowGroups,allowPrivate,enabled,updatedAt:Date.now()};
  }else{
   db.keys[botId]={...db.keys[botId],label,allowGroups,allowPrivate,enabled,updatedAt:Date.now()};
  }
  await qq222SaveDbKeys(env,db);
  return {ok:true,botId,enabled,label,allowGroups,allowPrivate};
 }
 if(action==='rotate'){
  if(existing.source==='env')throw Object.assign(Error('环境变量 Secret 密钥请通过 Cloudflare Secret 更新，或新建后台托管密钥替代'),{status:400});
  const token=qq222GenerateToken();
  db.keys[botId]={...db.keys[botId],token,updatedAt:Date.now()};
  await qq222SaveDbKeys(env,db);
  return {ok:true,botId,token,tokenMasked:qq222MaskToken(token)};
 }
 if(action==='delete'){
  if(existing.source==='env'){
   if(db.envOverrides[botId]){
    delete db.envOverrides[botId];
    await qq222SaveDbKeys(env,db);
    return {ok:true,botId,resetOverride:true};
   }
   throw Object.assign(Error('环境变量 Secret 密钥无法直接删除，可点击「停用」即时禁用'),{status:400});
  }
  delete db.keys[botId];
  await qq222SaveDbKeys(env,db);
  return {ok:true,botId,deleted:true};
 }
 throw Object.assign(Error('无效的操作类型'),{status:400});
}

async function qq220Config(env,botId){
 const map=await qq222MergedBots(env,false);
 const item=map.get(botId);
 if(!item||item.enabled===false||!item.token)return null;
 return {botId,token:item.token,allowGroups:item.allowGroups,allowPrivate:item.allowPrivate!==false};
}
function qq220TokenOk(expected,provided){
 const a=String(expected||''),b=String(provided||'');
 if(!a||a.length!==b.length)return false;
 let diff=0;
 for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);
 return diff===0;
}
function qq220RateOk(botId,userId,groupId){
 const now=Date.now(),win=60000;
 const userKey=botId+':u:'+userId,groupKey=groupId?botId+':g:'+groupId:'';
 const hit=QQ220_RATE.get(userKey);
 if(!hit||hit.reset<=now)QQ220_RATE.set(userKey,{n:1,reset:now+win});
 else if(++hit.n>30)return false;
 if(groupKey){
  const gh=QQ220_RATE.get(groupKey);
  if(!gh||gh.reset<=now)QQ220_RATE.set(groupKey,{n:1,reset:now+win});
  else if(++gh.n>120)return false;
 }
 if(QQ220_RATE.size>4000)for(const [key,val] of QQ220_RATE)if(val.reset<=now)QQ220_RATE.delete(key);
 return true;
}
function qq220CleanText(value){
 return String(value??'').replace(/^(?:\s*(?:<@!?[^<>]{1,128}>|@[^\s@]{1,64}))+/,'').normalize('NFKC').trim().slice(0,500);
}
function qq220InternalEvent(body,botId){
 const group=body.messageType==='group'||body.message_type==='group'||body.groupId!=null||body.group_id!=null;
 const groupId=group?String(body.groupId??body.group_id??'').trim():'';
 const userId=String(body.userId??body.user_id??body.qq??'').trim();
 const rawMessage=qq220CleanText(body.message??body.text??body.raw_message??'');
 if(!/^[A-Za-z0-9_-]{1,64}$/.test(userId))throw new AppError('userId 无效',400,'PARTNER_USER');
 if(group&&!groupId)throw new AppError('groupId 必填',400,'PARTNER_GROUP');
 if(group&&groupId.length>128)throw new AppError('groupId 过长',400,'PARTNER_GROUP');
 const atMe=body.atMe===true||body.at_me===true||body.mentioned===true;
 const role=String(body.role||body.memberRole||body.member_role||'').trim().toLowerCase();
 const messageId=String(body.messageId??body.message_id??'').trim().slice(0,128)||(Date.now()+'-'+Math.random().toString(36).slice(2,8));
 const peers=(Array.isArray(body.mentions)?body.mentions:[]).map(m=>{
  const id=String(m?.userId??m?.user_id??m?.id??m?.qq??'').trim();
  if(!/^[A-Za-z0-9_-]{1,64}$/.test(id))return null;
  return {openid:id,unionOpenid:'napcat:'+id,username:String(m?.nickname??m?.name??'').trim().slice(0,40)};
 }).filter(Boolean);
 const mentions=group?[...peers,...(atMe?[]:[{is_you:true}])]:peers;
 return {
  botId,
  event:{recipient:group?groupId:userId,sender:userId,unionOpenid:'napcat:'+userId,group,passiveGroup:group&&!atMe,memberRole:role,dmTargetOpenid:userId,mentions,messageId,botAppId:botId,isPrimaryBot:false,content:rawMessage},
  group,groupId,userId,message:rawMessage,atMe
 };
}
function qq255SanitizeTraceId(raw){
 const s=String(raw||'').trim();
 if(/^[a-zA-Z0-9_-]{6,64}$/.test(s))return s;
 const arr=crypto.getRandomValues(new Uint8Array(8));
 let hex='';for(const b of arr)hex+=b.toString(16).padStart(2,'0');
 return 'dc_'+hex;
}
function qq255ResolveR2Target(env,image){
 const origin=qq132Origin(env);
 if(image.constantFile){
  const rev=String(image.constantRev||'').trim();
  return {
   r2Key:qq150ConstantKey(image.constantFile),
   url:origin+'/api/qq-bot/constant-image/'+image.constantFile+(rev?'?v='+encodeURIComponent(rev):''),
   customMetadata:{total:String(image.total||''),...(rev?{rev}:{})}
  };
 }
 if(image.helpFile){
  return {
   r2Key:qq152HelpKey(image.helpFile),
   url:qq152HelpUrl(origin,image.helpFile),
   customMetadata:undefined
  };
 }
 if(image.versionFile){
  const rev=String(image.versionRev||'').trim();
  return {
   r2Key:qq153VersionKey(image.versionFile),
   url:origin+'/api/qq-bot/version-image/'+image.versionFile+(rev?'?v='+encodeURIComponent(rev):''),
   customMetadata:{total:String(image.total||''),...(rev?{rev}:{})}
  };
 }
 if(image.cachedImageFile){
  return {
   r2Key:'qqbot/'+image.cachedImageFile,
   url:origin+'/api/qq-bot/image/'+image.cachedImageFile,
   customMetadata:{total:String(image.total||''),label:String(image.label||'').slice(0,80)}
  };
 }
 return null;
}
async function qq220ImageUrl(env,image,ctx=null,opts={}){
 const origin=qq132Origin(env);
 const target=qq255ResolveR2Target(env,image);
 // v255: Fast-path for co-located HK partner bot — skip blocking R2 upload on critical path
 // and asynchronously backfill R2 after NapCat completes its QQ uplink transfer!
 if(image.artifact&&!image.bytes){
  let url='',r2Key='',customMetadata;
  if(target){
   url=target.url;r2Key=target.r2Key;customMetadata=target.customMetadata;
  }else{
   const ext=image.contentType==='image/png'?'.png':'.jpg';
   const filename=String(image.artifact.sha256||image.artifact.id)+ext;
   r2Key='qqbot/'+filename;
   url=origin+'/api/qq-bot/image/'+filename;
  }
  if(env.SOCIAL_IMAGES&&typeof fetchRemoteRenderArtifact==='function'&&ctx&&typeof ctx.waitUntil==='function'){
   const artId=image.artifact.id;
   const artBytes=Number(image.artifact.bytes)||0;
   const ctype=image.contentType||'image/jpeg';
   const traceId=opts?.traceId||'';
   // Size-aware stagger so NapCat finishes QQ uplink before background R2 backfill starts on 12 Mbps link
   const defaultDelay=artBytes>1_800_000?4200:artBytes>500_000?2800:1200;
   const delayMs=Math.max(0,Number(opts?.backfillDelayMs??defaultDelay));
   ctx.waitUntil((async()=>{
    try{
     if(delayMs>0)await new Promise(r=>setTimeout(r,delayMs));
     const fetched=await fetchRemoteRenderArtifact(env,artId,{traceId,timeoutMs:24000});
     if(fetched?.bytes?.byteLength){
      await env.SOCIAL_IMAGES.put(r2Key,fetched.bytes,{
       httpMetadata:{contentType:fetched.contentType||ctype},
       ...(customMetadata?{customMetadata}:{})
      });
     }
    }catch{}
   })());
  }
  return url;
 }
 if(target){
  if(image.bytes){
   await env.SOCIAL_IMAGES.put(target.r2Key,image.bytes,{
    httpMetadata:{contentType:image.contentType},
    ...(target.customMetadata?{customMetadata:target.customMetadata}:{})
   });
  }
  return target.url;
 }
 if(!env.SOCIAL_IMAGES)throw new AppError('图片存储暂不可用',503,'PARTNER_STORAGE');
 if(!image.bytes?.byteLength)throw new AppError('图片渲染失败',502,'PARTNER_RENDER');
 const digest=qq132Hex(new Uint8Array(await crypto.subtle.digest('SHA-256',image.bytes)));
 const filename=digest+(image.contentType==='image/jpeg'?'.jpg':'.png');
 await env.SOCIAL_IMAGES.put('qqbot/'+filename,image.bytes,{httpMetadata:{contentType:image.contentType}});
 return origin+'/api/qq-bot/image/'+filename;
}
async function qq220PartnerEvent(request,env,ctx=null,initMs=0){
 const perfNow=()=>typeof performance!=='undefined'&&typeof performance.now==='function'?performance.now():Date.now();
 const tReq0=perfNow();
 const rawTraceHdr=request.headers.get('X-DeepChuni-Trace-Id')||'';
 const traceId=qq255SanitizeTraceId(rawTraceHdr);
 const wantPerf=request.headers.get('X-DeepChuni-Perf')==='1'||Boolean(rawTraceHdr);
 const wantLocalArtifact=request.headers.get('X-DeepChuni-Local-Artifact')==='1';
 const respHeaders={'Cache-Control':'no-store',...(wantPerf?{'X-DeepChuni-Trace-Id':traceId}:{})};
 if(!env?.DB)return json({error:'服务暂不可用'},503,respHeaders);
 const rawLength=Number(request.headers.get('Content-Length')||0);
 if(rawLength>32768)return json({error:'请求过大'},413,respHeaders);
 let body;
 try{body=await request.json();}catch{return json({error:'JSON 无效'},400,respHeaders);}
 const botId=String(body?.botId??body?.bot_id??'').trim();
 if(!/^[A-Za-z0-9_-]{1,64}$/.test(botId))return json({error:'botId 无效'},400,respHeaders);
 const cfg=await qq220Config(env,botId);
 if(!cfg)return json({error:'合作方机器人未配置或已停用'},401,respHeaders);
 const provided=String(request.headers.get('Authorization')||'').replace(/^Bearer\s+/i,'').trim()||String(request.headers.get('X-Partner-Token')||'').trim();
 if(!qq220TokenOk(cfg.token,provided))return json({error:'合作方 token 无效'},401,respHeaders);
 qq222RecordKeyUse(botId);
 let built;
 try{built=qq220InternalEvent(body,botId);}catch(error){return json({error:error.message},error.status||400,respHeaders);}
 const {event,group,groupId,userId,message,atMe}=built;
 if(Array.isArray(cfg.allowGroups)&&cfg.allowGroups.length&&group&&!cfg.allowGroups.includes(groupId))return json({error:'该群未授权'},403,respHeaders);
 if(!group&&cfg.allowPrivate===false)return json({error:'暂不开放私聊'},403,respHeaders);
 if(!qq220RateOk(botId,userId,groupId))return json({error:'请求过于频繁，请稍后再试'},429,respHeaders);
 let command=null;
 if(group&&!atMe){
  const parsed=qq195ParseGroupFull(event,botId);
  command=parsed.command;
 }else{
  command=qq132Parse(message);
 }
 if(!command)return json({reply:[],botId,reason:'ignored'},200,respHeaders);
 // Dedupe one reply per OneBot message id (D1-backed across isolates).
 try{
  const receipt=await env.DB.prepare('INSERT OR IGNORE INTO qq_bot_receipts132(id,expires_at) VALUES(?,?)')
   .bind(await hash('partner:'+botId+':'+(group?groupId:userId)+':'+event.messageId),Date.now()+600000).run();
  if(!receipt.meta.changes)return json({reply:[],botId,cached:true,reason:'deduped'},200,respHeaders);
 }catch{}
 const authDedupeMs=Math.round(perfNow()-tReq0);
 let result,cmdOk222=true;
 const cmdT0223=Date.now();
 const tCmd0=perfNow();
 try{result=await qq132Command(env,event,command,ctx);}
 catch(error){
  cmdOk222=false;
  result=error instanceof AppError?error.message:'暂时无法查询，请稍后再试。';
  console.warn('Partner command failed','bot=*'+botId.slice(-4),command.name,error instanceof AppError?error.code:'error');
 }
 const cmdMs=Math.round(perfNow()-tCmd0);
 if(typeof recordQQBotTelemetry222==='function')recordQQBotTelemetry222('partner',command?.name,cmdOk222,{env,ctx,groupId:group?groupId:'',botId,ms:Date.now()-cmdT0223});
 if(result==null||result==='')return json({reply:[],botId,reason:'empty_result'},200,respHeaders);
 if(typeof result==='object'&&result.__qq149Image&&result.spec){
  const renderPerf={
   initMs:Math.round(Number(initMs)||0),
   authDedupeMs,
   cmdMs,
   kind:String(result.spec.kind||''),
   cacheStatus:'',
   cacheCheckMs:0,
   buildDataMs:0,
   renderRpcMs:0,
   r2PutMs:0,
   deliveryMode:'cache-hit'
  };
  try{
   const image=await qq149Render(env,result.spec,ctx,{
    traceId,
    responseMode:wantLocalArtifact?'artifact-ref':'binary',
    reqMemo:result?._extra?.reqMemo,
    perf:renderPerf
   });
   const tR20=perfNow();
   const url=await qq220ImageUrl(env,image,ctx,{traceId});
   renderPerf.r2PutMs=Math.round(perfNow()-tR20);
   renderPerf.totalMs=Math.round((Number(initMs)||0)+(perfNow()-tReq0));
   const {content}=qq149Caption(result.spec,result?._extra?.hint);
   const imgSeg={
    type:'image',
    url,
    ...(wantLocalArtifact&&image.artifact?{
     localArtifact:{
      id:image.artifact.id,
      token:image.artifact.token,
      sha256:image.artifact.sha256,
      bytes:image.artifact.bytes,
      contentType:image.artifact.contentType||'image/jpeg'
     }
    }:{})
   };
   return json({
    reply:[...(content?[{type:'text',text:content}]:[]),imgSeg],
    botId,
    ...(wantPerf?{traceId,perf:renderPerf}:{})
   },200,respHeaders);
  }catch(error){
   console.warn('Partner render failed','bot=*'+botId.slice(-4),traceId,error instanceof AppError?error.code:qq134ErrorKind(error));
   return json({
    reply:[{type:'text',text:'长图生成失败 · '+(error instanceof AppError?error.message:'请稍后重试')}],
    botId,
    ...(wantPerf?{traceId,perf:{...renderPerf,totalMs:Math.round((Number(initMs)||0)+(perfNow()-tReq0))}}:{})
   },200,respHeaders);
  }
 }
 return json({reply:[{type:'text',text:String(result)}],botId,...(wantPerf?{traceId,perf:{initMs:Math.round(Number(initMs)||0),authDedupeMs,cmdMs,totalMs:Math.round((Number(initMs)||0)+(perfNow()-tReq0))}}:{})},200,respHeaders);
}

function qq242StatusRateOk(botId){
 const now=Date.now(),win=60000;
 const hit=QQ242_STATUS_RATE.get(botId);
 if(!hit||hit.reset<=now)QQ242_STATUS_RATE.set(botId,{n:1,reset:now+win});
 else if(++hit.n>12)return false;
 if(QQ242_STATUS_RATE.size>500)for(const [k,v] of QQ242_STATUS_RATE)if(v.reset<=now)QQ242_STATUS_RATE.delete(k);
 return true;
}

async function qq242PartnerStatus(request,env,ctx=null){
 if(!env?.DB)return json({error:'服务暂不可用'},503,{'Cache-Control':'no-store'});
 const rawLength=Number(request.headers.get('Content-Length')||0);
 if(rawLength>4096)return json({error:'请求过大'},413,{'Cache-Control':'no-store'});
 let rawText='';
 try{rawText=await request.text();}catch{return json({error:'请求读取失败'},400,{'Cache-Control':'no-store'});}
 if(new TextEncoder().encode(rawText).byteLength>4096)return json({error:'请求过大'},413,{'Cache-Control':'no-store'});
 let body;
 try{body=JSON.parse(rawText);}catch{return json({error:'JSON 无效'},400,{'Cache-Control':'no-store'});}
 if(!body||typeof body!=='object'||Array.isArray(body))return json({error:'JSON 须为对象'},400,{'Cache-Control':'no-store'});
 const botId=String(body.botId??body.bot_id??'').trim();
 if(!/^[A-Za-z0-9_-]{1,64}$/.test(botId))return json({error:'botId 无效'},400,{'Cache-Control':'no-store'});
 const cfg=await qq220Config(env,botId);
 if(!cfg)return json({error:'合作方机器人未配置或已停用'},401,{'Cache-Control':'no-store'});
 const provided=String(request.headers.get('Authorization')||'').replace(/^Bearer\s+/i,'').trim()||String(request.headers.get('X-Partner-Token')||'').trim();
 if(!qq220TokenOk(cfg.token,provided))return json({error:'合作方 token 无效'},401,{'Cache-Control':'no-store'});
 if(!qq242StatusRateOk(botId))return json({error:'状态上报过于频繁，请稍后再试'},429,{'Cache-Control':'no-store'});
 try{
  const result=await recordPartnerStatus242(env,{
   botId,
   status:body.status,
   reason:body.reason,
   observedAt:body.observedAt??body.observed_at,
   intervalSec:body.intervalSec??body.interval_sec
  });
  return json(result,200,{'Cache-Control':'no-store'});
 }catch(error){
  return json({error:error?.message||'状态上报失败'},error?.status||500,{'Cache-Control':'no-store'});
 }
}
