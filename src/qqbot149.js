// QQ rich-media replies. Public constant charts have a separate, full-image cache.
const QQ150_CONSTANT_PREFIX='qqbot-constants/full-v151/';
const QQ150_CONSTANT_PREFIX_MATE='qqbot-constants/full-v162/';
const QQ209_FITTED_CONSTANT_PREFIX='qqbot-constants/fitted-v221/';
const QQ150_CONSTANT_FILE=/^(?:cn|cn_all|jp|jp_all|intl|intl_all)-(?:10000|10500|11000|11500|12000|12500|13000|13500|14000|14500|15000|15500|20000|20500|21000|21500|22000|22500|23000|23026|24000|24500|24527|25000)-(?:[1-9]|1[0-6])p?-(?:all|[0-4](?:_[0-4]){0,4})\.jpg$/;
const QQ209_FITTED_CONSTANT_FILE=/^fit-(?:hyb|site|ext)-(?:cn|cn_all|jp|jp_all|intl|intl_all)-(?:(?:[1-9]|1[0-6])p?|WE)-(?:all|we|[0-4](?:_[0-4]){0,4})\.jpg$/;
const QQ152_HELP_PREFIX='qqbot-help/v221a/';
const QQ152_HELP_FILE=/^(?:xvx|mate|luminous|sun|new|paradiselost|crystal|amazon|star|air|origin)-(?:g|d)\.jpg$/;
const QQ153_VERSION_PREFIX='qqbot-version/v156/';
const QQ153_VERSION_PREFIX_MATE='qqbot-version/v162/';
const QQ153_VERSION_FILE=/^(?:cn|jp)-(?:10000|10500|11000|11500|12000|12500|13000|13500|14000|14500|15000|15500|20000|20500|21000|21500|22000|22500|23000|24000|24500|25000)-(?:24500|25000)-(?:default|[0-4](?:_[0-4]){0,4})\.jpg$/;
function qq150ConstantKey(name){
 if(/^fit-/.test(String(name||'')))return QQ209_FITTED_CONSTANT_PREFIX+name;
 return (/-25000-/.test(String(name||''))?QQ150_CONSTANT_PREFIX_MATE:QQ150_CONSTANT_PREFIX)+name;
}
function qq153VersionKey(name){return (/-25000-/.test(String(name||''))?QQ153_VERSION_PREFIX_MATE:QQ153_VERSION_PREFIX)+name;}
function qq150ConstantFile(spec){
 if(spec.theme||spec.kind!=='constants')return null;
 const weMode=Boolean(spec.weOnly)||String(spec.level||'').toUpperCase()==='WE';
 if(weMode&&(spec.weLevel||spec.weConstRange))return null;
 const diffKey=weMode?'we':(Array.isArray(spec.difficulties)&&spec.difficulties.length?spec.difficulties.join('_'):(spec.difficulty??'all'));
 if(spec.fittedMode){
  const fm=String(spec.fittedMode).toLowerCase();
  const name=['fit',fm,spec.region,weMode?'WE':String(spec.level||'').replace('+','p'),diffKey].join('-')+'.jpg';
  return QQ209_FITTED_CONSTANT_FILE.test(name)?name:null;
 }
 const name=[spec.region,spec.version,String(spec.level||'').replace('+','p'),diffKey].join('-')+'.jpg';
 return QQ150_CONSTANT_FILE.test(name)?name:null;
}
function qq152HelpFile(spec){
 if(spec.kind!=='help')return null;
 const th=String(spec.theme||'xvx').toLowerCase();
 const name=`${th}-${spec.group?'g':'d'}.jpg`;
 return QQ152_HELP_FILE.test(name)?name:null;
}
function qq153VersionFile(spec){
 if(spec.kind!=='version-songs'||spec.theme)return null;
 const diffKey=Array.isArray(spec.difficulties)&&spec.difficulties.length?spec.difficulties.join('_'):'default';
 const name=[spec.region||'jp',Number(spec.songVersion)||0,Number(spec.version)||24500,diffKey].join('-')+'.jpg';
 return QQ153_VERSION_FILE.test(name)?name:null;
}
const qq150MaxImageBytes=4_500_000;
const QQ149_TINY_PNG='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==';

function qq149B64Encode(value){
 const bytes=new TextEncoder().encode(String(value));let binary='';
 for(const byte of bytes)binary+=String.fromCharCode(byte);
 return btoa(binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
function qq149B64Decode(value){
 const text=String(value||'').replace(/-/g,'+').replace(/_/g,'/');
 const binary=atob(text+'='.repeat((4-text.length%4)%4));
 return new TextDecoder().decode(Uint8Array.from(binary,c=>c.charCodeAt(0)));
}
async function qq149Key(env){
 return crypto.subtle.importKey('raw',qq132Encoder.encode(String(env.QQ_BOT_SECRET||'')),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
}
async function qq149Sign(env,spec){
 const payload=qq149B64Encode(JSON.stringify(spec));
 const signature=qq132Hex(new Uint8Array(await crypto.subtle.sign('HMAC',await qq149Key(env),qq132Encoder.encode(payload))));
 return payload+'.'+signature;
}
async function qq149Verify(env,token){
 const [payload,signature]=String(token||'').split('.');
 if(!payload||!/^[a-f0-9]{64}$/.test(signature||''))throw new AppError('图片链接已失效，请重新查询');
 const valid=await crypto.subtle.verify('HMAC',await qq149Key(env),qq132Bytes(signature),qq132Encoder.encode(payload));
 if(!valid)throw new AppError('图片链接校验失败');
 let spec;try{spec=JSON.parse(qq149B64Decode(payload));}catch{throw new AppError('图片链接已损坏');}
 if(!(Number(spec.exp)>Date.now()))throw new AppError('图片链接已过期，请重新查询');
 if(!['level','constants','b50','combo','op','category','song','song-chart','version-songs','version-trophy','help','game-lens','game-chartle'].includes(spec.kind))throw new AppError('图片类型无效');
 return spec;
}
function qq149ImageResult(spec){
 return {__qq149Image:true,spec:{...spec,exp:Date.now()+300000}};
}

// v199: Browser Rendering concurrency gate (<=8) + CDP session reuse (connect/disconnect) + R2 7-day cleanup
const QQ199_MAX_BROWSER_CONCURRENCY=8;
const QQ199_BROWSER_QUEUE_TIMEOUT_MS=20_000;
const QQ199_BROWSER_KEEP_ALIVE_MS=60_000;
const QQ199_BROWSER_REUSE_WINDOW_MS=50_000;
const QQ199_MAX_WARM_SESSIONS=4;
const QQ199_R2_RETENTION_MS=7*86400_000;
const QQ199_R2_CLEANUP_LIMIT=400;
const qq199BrowserState={active:0,peak:0,queued:0,launches:0,reuses:0,timeouts:0,queue:[],warmSessions:[]};

export function qq199BrowserStats(){
 return {
  active:qq199BrowserState.active,
  peak:qq199BrowserState.peak,
  queued:qq199BrowserState.queue.length,
  launches:qq199BrowserState.launches,
  reuses:qq199BrowserState.reuses,
  timeouts:qq199BrowserState.timeouts,
  warmCount:qq199BrowserState.warmSessions.length,
  maxConcurrency:QQ199_MAX_BROWSER_CONCURRENCY
 };
}

function qq199PopWarmSession(nowMs=Date.now()){
 while(qq199BrowserState.warmSessions.length){
  const item=qq199BrowserState.warmSessions.pop();
  if(item&&item.id&&item.expiresAt>nowMs)return item.id;
 }
 return null;
}

function qq199PushWarmSession(id,nowMs=Date.now()){
 if(!id||typeof id!=='string')return;
 qq199BrowserState.warmSessions=qq199BrowserState.warmSessions.filter(s=>s&&s.expiresAt>nowMs&&s.id!==id);
 qq199BrowserState.warmSessions.push({id,expiresAt:nowMs+QQ199_BROWSER_REUSE_WINDOW_MS});
 while(qq199BrowserState.warmSessions.length>QQ199_MAX_WARM_SESSIONS)qq199BrowserState.warmSessions.shift();
}

async function qq199AcquireBrowserSlot(limit=QQ199_MAX_BROWSER_CONCURRENCY,timeoutMs=QQ199_BROWSER_QUEUE_TIMEOUT_MS){
 const cap=Math.max(1,Number(limit)||QQ199_MAX_BROWSER_CONCURRENCY);
 if(qq199BrowserState.active<cap){
  qq199BrowserState.active+=1;
  if(qq199BrowserState.active>qq199BrowserState.peak)qq199BrowserState.peak=qq199BrowserState.active;
  return;
 }
 await new Promise((resolve,reject)=>{
  const entry={resolve,reject,done:false,timer:null};
  entry.timer=setTimeout(()=>{
   if(entry.done)return;
   entry.done=true;
   const idx=qq199BrowserState.queue.indexOf(entry);
   if(idx>=0)qq199BrowserState.queue.splice(idx,1);
   qq199BrowserState.timeouts+=1;
   reject(new AppError('当前出图排队人数较多，请稍后重试'));
  },Math.max(100,Number(timeoutMs)||QQ199_BROWSER_QUEUE_TIMEOUT_MS));
  qq199BrowserState.queue.push(entry);
 });
}

function qq199ReleaseBrowserSlot(){
 while(qq199BrowserState.queue.length){
  const next=qq199BrowserState.queue.shift();
  if(!next||next.done)continue;
  next.done=true;
  clearTimeout(next.timer);
  next.resolve();
  return;
 }
 qq199BrowserState.active=Math.max(0,qq199BrowserState.active-1);
}

export async function qq199WithBrowserSession(env,fn,opts={}){
 const puppeteer=opts.puppeteer||(await import('@cloudflare/puppeteer')).default;
 await qq199AcquireBrowserSlot(opts.limit,opts.timeoutMs);
 let browser=null,reused=false,healthy=false;
 try{
  const warmId=typeof puppeteer.connect==='function'?qq199PopWarmSession():null;
  if(warmId){
   try{
    browser=await puppeteer.connect(env.BROWSER,warmId);
    reused=true;
    qq199BrowserState.reuses+=1;
   }catch{
    browser=null;
   }
  }
  if(!browser){
   browser=await puppeteer.launch(env.BROWSER,{keep_alive:QQ199_BROWSER_KEEP_ALIVE_MS});
   qq199BrowserState.launches+=1;
  }
  const result=await fn(browser,{reused});
  healthy=true;
  return result;
 }finally{
  if(browser){
   const sid=typeof browser.sessionId==='function'?browser.sessionId():null;
   if(healthy&&sid&&typeof browser.disconnect==='function'){
    await browser.disconnect().catch(()=>{});
    qq199PushWarmSession(sid);
   }else{
    await browser.close().catch(()=>{});
   }
  }
  qq199ReleaseBrowserSlot();
 }
}

export async function qq199CleanupOldR2Cache(env,nowMs=Date.now(),opts={}){
 if(!env?.SOCIAL_IMAGES||typeof env.SOCIAL_IMAGES.list!=='function')return {ok:false,skipped:true,deleted:0,scanned:0};
 const retentionMs=Number.isFinite(opts.retentionMs)?opts.retentionMs:QQ199_R2_RETENTION_MS;
 const maxDeletes=Math.max(1,Math.min(1000,Number(opts.maxDeletes)||QQ199_R2_CLEANUP_LIMIT));
 const cutoff=nowMs-retentionMs;
 const toDelete=[];
 let scanned=0;
 const collectPrefix=async(prefix,shouldDelete)=>{
  let cursor=undefined;
  for(let page=0;page<6&&toDelete.length<maxDeletes;page++){
   const listing=await env.SOCIAL_IMAGES.list({prefix,limit:200,...(cursor?{cursor}:{})});
   const objects=Array.isArray(listing?.objects)?listing.objects:[];
   for(const obj of objects){
    scanned+=1;
    if(!obj?.key)continue;
    if(String(obj.key).startsWith('statistics/'))continue;
    if(shouldDelete(obj)){
     toDelete.push(obj.key);
     if(toDelete.length>=maxDeletes)break;
    }
   }
   if(!listing?.truncated||!listing.cursor)break;
   cursor=listing.cursor;
  }
 };
 // 1. Dynamic generated QQ bot images older than 7 days
 await collectPrefix('qqbot/',obj=>{
  const ts=obj.uploaded instanceof Date?obj.uploaded.getTime():Date.parse(obj.uploaded||'');
  return Number.isFinite(ts)&&ts>0&&ts<cutoff;
 });
 // 2. Superseded help infographic caches from older versions
 await collectPrefix('qqbot-help/',obj=>!obj.key.startsWith(QQ152_HELP_PREFIX));
 // 3. Superseded version-songs caches from older prefixes
 await collectPrefix('qqbot-version/',obj=>!obj.key.startsWith(QQ153_VERSION_PREFIX)&&!obj.key.startsWith(QQ153_VERSION_PREFIX_MATE));

 let deleted=0;
 if(toDelete.length&&typeof env.SOCIAL_IMAGES.delete==='function'){
  // Batch delete in chunks of 100 (R2 supports string[] delete); fallback per-key if mock only accepts string
  for(let i=0;i<toDelete.length;i+=100){
   const batch=toDelete.slice(i,i+100);
   try{
    await env.SOCIAL_IMAGES.delete(batch);
    deleted+=batch.length;
   }catch{
    for(const key of batch){
     await env.SOCIAL_IMAGES.delete(key).catch(()=>{});
     deleted+=1;
    }
   }
  }
 }
 return {ok:true,scanned,deleted,prefixes:['qqbot/','qqbot-help/','qqbot-version/']};
}

async function qq149Render(env,spec,ctx=null){
 const rMeta223={env,ctx,kind:spec?.kind||'other'};
 const file=env.SOCIAL_IMAGES?qq150ConstantFile(spec):null;
 const object=file?await env.SOCIAL_IMAGES.head(qq150ConstantKey(file)):null;
 if(object&&object.size>0&&object.size<=qq150MaxImageBytes){
  if(typeof recordBrowserRenderTelemetry222==='function')recordBrowserRenderTelemetry222('r2_hit',0,rMeta223);
  return {constantFile:file,contentType:'image/jpeg',label:spec.weOnly?"WORLD'S END · 拟合定数表":(spec.fittedMode?('LV '+spec.level+' · 拟合定数表'):('LV '+spec.level+' · 定数表')),total:Number(object.customMetadata?.total)||null};
 }
 const helpFile=env.SOCIAL_IMAGES?qq152HelpFile(spec):null;
 const helpObj=helpFile?await env.SOCIAL_IMAGES.head(QQ152_HELP_PREFIX+helpFile):null;
 if(helpObj&&helpObj.size>0&&helpObj.size<=qq150MaxImageBytes){
  if(typeof recordBrowserRenderTelemetry222==='function')recordBrowserRenderTelemetry222('r2_hit',0,rMeta223);
  return {helpFile,contentType:'image/jpeg',label:'大肥鹅完整指令一图流',total:1};
 }
 const versionFile=env.SOCIAL_IMAGES?qq153VersionFile(spec):null;
 const versionObj=versionFile?await env.SOCIAL_IMAGES.head(qq153VersionKey(versionFile)):null;
 if(versionObj&&versionObj.size>0&&versionObj.size<=qq150MaxImageBytes){
  if(typeof recordBrowserRenderTelemetry222==='function')recordBrowserRenderTelemetry222('r2_hit',0,rMeta223);
  return {versionFile,contentType:'image/jpeg',label:(spec.songVersionName||'')+' 曲目一览',total:Number(versionObj.customMetadata?.total)||null};
 }
 if(typeof recordBrowserRenderTelemetry222==='function'&&(file||helpFile||versionFile))recordBrowserRenderTelemetry222('r2_miss',0,rMeta223);
const qq149DecodeBase64=s=>typeof Uint8Array.fromBase64==='function'?Uint8Array.fromBase64(s):Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 if(env.QQ_BOT_TEST_RENDER==='1'){
  if(typeof recordBrowserRenderTelemetry222==='function')recordBrowserRenderTelemetry222('ok',12,rMeta223);
  return {bytes:qq149DecodeBase64(QQ149_TINY_PNG),total:1,label:spec.kind==='help'?'大肥鹅完整指令一图流':'测试图片',contentType:'image/png',helpFile:null,versionFile:null};
 }
 if(!env.BROWSER)throw new AppError('图片渲染暂不可用');
 const token=await qq149Sign(env,{...spec,exp:Date.now()+300000});
 const renderT0=Date.now();
 try{
  const out=await qq199WithBrowserSession(env,async browser=>{
   let ctxObj=null,page=null;
   try{
    if(typeof browser.createBrowserContext==='function'){
     ctxObj=await browser.createBrowserContext();
     page=await ctxObj.newPage();
    }else if(typeof browser.createIncognitoBrowserContext==='function'){
     ctxObj=await browser.createIncognitoBrowserContext();
     page=await ctxObj.newPage();
    }else{
     page=await browser.newPage();
    }
    await page.goto(qq132Origin(env)+'/qq-bot/render',{waitUntil:'domcontentloaded',timeout:18000});
    await page.waitForFunction(()=>typeof qq150BrowserRender==='function',{timeout:10000});
    const result=await page.evaluate((token,maxBytes)=>qq150BrowserRender({token,maxBytes}),token,qq150MaxImageBytes);
    const {base64,...meta}=result;
    const bytes=qq149DecodeBase64(base64);
    if(!bytes.length||bytes.length>qq150MaxImageBytes)throw new AppError('完整长图编码失败');
    return {...meta,bytes,constantFile:file,helpFile,versionFile};
   }finally{
    if(page)await page.close().catch(()=>{});
    if(ctxObj)await ctxObj.close().catch(()=>{});
   }
  });
  if(typeof recordBrowserRenderTelemetry222==='function')recordBrowserRenderTelemetry222('ok',Math.max(1,Date.now()-renderT0),rMeta223);
  return out;
 }catch(err){
  if(typeof recordBrowserRenderTelemetry222==='function')recordBrowserRenderTelemetry222('fail',Math.max(1,Date.now()-renderT0),rMeta223);
  throw err;
 }
}

async function qq149Api(env,stage,path,body,tokenRef){
 try{return await qq134Api(stage,path,body,{Authorization:'QQBot '+tokenRef.token});}
 catch(error){
  if(!(error instanceof QQ132ApiError)||![401,11244].includes(error.status))throw error;
  const creds=tokenRef?.botCreds||null;
  if(typeof qq132InvalidateToken==='function')qq132InvalidateToken(creds?.appId||env?.QQ_BOT_APP_ID);
  tokenRef.token=await qq132AccessToken(env,creds);
  return qq134Api(stage,path,body,{Authorization:'QQBot '+tokenRef.token});
 }
}
const QQ197_LONG_IMAGE_KINDS=new Set(['b50','combo','level','constants','op','category','version-songs','version-trophy','help']);
function qq149Caption(spec){
 const levelTitle183=spec.constRange?('定数 '+spec.constRange.tag):spec.level;
 const fitTag209=spec.fittedMode?('（拟合·'+(typeof fittedModeLabel188==='function'?fittedModeLabel188(spec.fittedMode,true):spec.fittedMode)+'）'):'';
 const title=spec.kind==='help'?'':spec.kind==='level'?(spec.fittedMode?'拟合分数列表 ':'分数列表 ')+levelTitle183+fitTag209+(spec.playedOnly?'（仅已游玩）':''):spec.kind==='constants'?(spec.fittedMode?'拟合定数表 ':'定数表 ')+(spec.weOnly?"WORLD'S END":levelTitle183)+fitTag209:
  spec.kind==='version-songs'?'版本曲目 · '+(spec.songVersionName||''):
  spec.kind==='version-trophy'?((spec.trophyTier||'Legend')+' of '+(spec.trophyVersionName||'')+' 称号进度'):
  spec.kind==='game-lens'?(spec.reveal?(spec.won?`✦ 猜中了！《${spec.songTitle||''}》`:`答案揭晓 · 《${spec.songTitle||''}》`):`曲绘猜歌 · 视野 ${spec.zoomPct||28}%`):
  spec.kind==='game-chartle'?(spec.reveal?(spec.won?`✦ 猜中了！《${spec.songTitle||''}》`:`答案揭晓 · 《${spec.songTitle||''}》`):`看谱猜歌 · ${spec.chartDiff==='ult'?'ULTIMA ':''}${spec.visibleMeasures||2} 小节 sdvx.in 实谱`):
  spec.kind==='song'?(spec.gameTitle?spec.gameTitle:('查歌 · '+(spec.songTitle||'')+(spec.diffLabel?' · '+spec.diffLabel+(spec.level?' '+spec.level:''):''))):
  spec.kind==='song-chart'?'谱面 · '+(spec.songTitle||'')+' · '+(spec.diffLabel||'MASTER')+(spec.level?' '+spec.level:'')+(spec.constStr&&spec.constStr!=='WE'?' ('+spec.constStr+')':''):
  spec.kind==='combo'?(spec.sheetCount&&spec.command==='b'+spec.sheetCount?((spec.mixed?'混合 ':'')+'B'+spec.sheetCount+' 分表'):((spec.mixed?'混合 ':'')+'分表 '+spec.command)):spec.kind==='category'?'分类 OP · '+spec.grouping+(spec.full?'（全谱面）':''):
  spec.kind==='op'?(spec.constRange?('定数 OP · '+spec.constRange.tag+(spec.full?'（全谱面）':'')):spec.level?'等级 OP · LV '+spec.level+(spec.exactConst?' 细定数':'')+(spec.full?'（全谱面）':''):'我的 OP'+(spec.full?'（全谱面）':'')):
  (spec.mode==='old30'?'OLD B30 分表':spec.mixed?('混合 B'+(spec.sheetCount||50)+' 分表'):spec.sheetCount&&spec.sheetCount!==50?('B'+spec.sheetCount+' 分表'):'B50 分表');
 const content=spec.kind==='help'?'':(spec.contentOverride||[title,spec.note].filter(Boolean).join(' · '));
 return {title,content};
}
async function qq149Deliver(env,event,result,route,tokenRef,ctx=null){
 const spec=result.spec,image=await qq149Render(env,spec,ctx);
 const origin=qq132Origin(env);
 let url;
 if(image.constantFile){
  if(image.bytes)await env.SOCIAL_IMAGES.put(qq150ConstantKey(image.constantFile),image.bytes,{
   httpMetadata:{contentType:image.contentType},customMetadata:{total:String(image.total)}
  });
  url=origin+'/api/qq-bot/constant-image/'+image.constantFile;
 }else if(image.helpFile){
  if(image.bytes)await env.SOCIAL_IMAGES.put(QQ152_HELP_PREFIX+image.helpFile,image.bytes,{
   httpMetadata:{contentType:image.contentType}
  });
  url=origin+'/api/qq-bot/help-image/'+image.helpFile;
 }else if(image.versionFile){
  if(image.bytes)await env.SOCIAL_IMAGES.put(qq153VersionKey(image.versionFile),image.bytes,{
   httpMetadata:{contentType:image.contentType},customMetadata:{total:String(image.total||'')}
  });
  url=origin+'/api/qq-bot/version-image/'+image.versionFile;
 }else{
  const digest=qq132Hex(new Uint8Array(await crypto.subtle.digest('SHA-256',image.bytes)));
  const filename=digest+(image.contentType==='image/jpeg'?'.jpg':'.png');
  if(env.QQ_BOT_TEST_RENDER!=='1'){
   if(!env.SOCIAL_IMAGES)throw new AppError('图片存储暂不可用');
   await env.SOCIAL_IMAGES.put('qqbot/'+filename,image.bytes,{httpMetadata:{contentType:image.contentType}});
  }
  url=origin+'/api/qq-bot/image/'+filename;
 }
 const {title,content}=qq149Caption(spec);
 if(event.group&&event.dmLongImages&&QQ197_LONG_IMAGE_KINDS.has(spec.kind)){
  const dmUser=event.dmTargetOpenid||event.sender;
  if(dmUser&&qq132Id.test(dmUser)){
   try{
    const dmUploadPath='/v2/users/'+encodeURIComponent(dmUser)+'/files';
    const dmRoute='/v2/users/'+encodeURIComponent(dmUser)+'/messages';
    const dmUpload=await qq149Api(env,'richmedia',dmUploadPath,{file_type:1,url,srv_send_msg:false},tokenRef);
    if(typeof dmUpload?.file_info==='string'&&dmUpload.file_info){
     const dmReply=await qq149Api(env,'reply',dmRoute,{msg_type:7,...(content?{content}:{}),media:{file_info:dmUpload.file_info},msg_id:event.messageId,msg_seq:1},tokenRef);
     if(typeof dmReply?.id==='string'&&dmReply.id){
      await qq149Api(env,'reply',route,{msg_type:0,content:`📩 已私聊发送${title?'「'+title+'」':'长图'}，请查收（本群已开启防刷屏长图私聊模式）。`,msg_id:event.messageId,msg_seq:2},tokenRef).catch(()=>{});
      return image;
     }
    }
   }catch{
    // Non-friend or DM rejected: gracefully fall back to in-group delivery.
   }
  }
 }
 const uploadPath='/v2/'+(event.group?'groups/':'users/')+encodeURIComponent(event.recipient)+'/files';
 const upload=await qq149Api(env,'richmedia',uploadPath,{file_type:1,url,srv_send_msg:false},tokenRef);
 if(typeof upload?.file_info!=='string'||!upload.file_info)throw new QQ132ApiError('richmedia','missing_file_info');
 const payload={msg_type:7,...(content?{content}:{}),media:{file_info:upload.file_info},msg_id:event.messageId,msg_seq:1};
 const reply=await qq149Api(env,'reply',route,payload,tokenRef);
 if(typeof reply?.id!=='string'||!reply.id)throw new QQ132ApiError('reply','missing_message_id');
 return image;
}

async function qq149Probe(env){
 if(!env.BROWSER)throw new AppError('BROWSER binding missing');
 const {default:puppeteer}=await import('@cloudflare/puppeteer');
 const browser=await puppeteer.launch(env.BROWSER);
 try{
  const page=await browser.newPage();
  await page.goto(qq132Origin(env)+'/',{waitUntil:'domcontentloaded',timeout:45000});
  return {title:await page.title()};
 }finally{await browser.close().catch(()=>{});}
}

async function qq149ProbeRender(env,spec){
 try{
  const result=await qq149Render(env,{...spec,sourceId:spec.sourceId||'',who:'probe'});
  return {ok:true,bytes:result.bytes?.byteLength,width:result.width,height:result.height,total:result.total,label:result.label,cacheHit:!result.bytes};
 }catch(error){
  return {ok:false,stage:error instanceof QQ132ApiError?'api':'render',name:error?.name,message:String(error?.message||error),stack:String(error?.stack||'').split('\n').slice(0,4)};
 }
}

// Short, non-technical reason shown in chat when an image reply fails.
function qq149ErrorHint(error){
 if(error instanceof AppError)return error.message;
 if(error instanceof QQ132ApiError){
  const where=error.stage==='richmedia'?'图片上传失败':error.stage==='reply'?'图片消息发送失败':'接口调用失败';
  return where+'（'+error.status+'）';
 }
 const reason=String(error?.message||'').split('\n')[0].trim();
 if(/timeout|timed out/i.test(reason))return '生成长图超时，请重试';
 if(/Protocol error|Target closed|Session closed/i.test(reason))return '渲染会话中断，请重试';
 if(reason&&reason.length<=28)return reason;
 return '请稍后重试';
}
