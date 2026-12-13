// QQ rich-media replies. Public constant charts have a separate, full-image cache.
const QQ150_CONSTANT_PREFIX='qqbot-constants/full-v151/';
const QQ150_CONSTANT_PREFIX_MATE='qqbot-constants/full-v162/';
const QQ209_FITTED_CONSTANT_PREFIX='qqbot-constants/fitted-v221/';
const QQ150_CONSTANT_FILE=/^(?:cn|cn_all|jp|jp_all|intl|intl_all)-(?:10000|10500|11000|11500|12000|12500|13000|13500|14000|14500|15000|15500|20000|20500|21000|21500|22000|22500|23000|23026|24000|24500|24527|25000)-(?:[1-9]|1[0-6])p?-(?:all|[0-4](?:_[0-4]){0,4})\.jpg$/;
const QQ209_FITTED_CONSTANT_FILE=/^fit-(?:hyb|site|ext)-(?:cn|cn_all|jp|jp_all|intl|intl_all)-(?:(?:[1-9]|1[0-6])p?|WE)-(?:all|we|[0-4](?:_[0-4]){0,4})\.jpg$/;
const QQ152_HELP_PREFIX='qqbot-help/v232/';
const QQ233_MYSTERY_HELP_PREFIX='qqbot-help/v242/';
const QQ152_HELP_FILE=/^(?:xvx|mate|luminous|sun|new|paradiselost|crystal|amazon|star|air|origin|mystery)-(?:g|d)\.jpg$/;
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
function qq152HelpKey(name){
 return (name.startsWith('mystery-')?QQ233_MYSTERY_HELP_PREFIX:QQ152_HELP_PREFIX)+name;
}
function qq152HelpUrl(origin,name){
 return origin+'/api/qq-bot/help-image/'+name+(name.startsWith('mystery-')?'?v=242':'');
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
 const validKind=typeof isValidRenderKind==='function'?isValidRenderKind(spec.kind):['level','constants','b50','combo','op','category','song','song-chart','version-songs','version-trophy','help','game-lens','game-chartle'].includes(spec.kind);
 if(!validKind)throw new AppError('图片类型无效');
 return spec;
}
function qq149ImageResult(spec,extra=null){
 return {__qq149Image:true,spec:{...spec,exp:Date.now()+300000},...(extra&&typeof extra==='object'?{_extra:extra}:{})};
}

// v199 + v232 + v248: Browser Rendering concurrency gate (<=8) + 10s CDP warm session & tab reuse + R2 caching
const QQ199_MAX_BROWSER_CONCURRENCY=8;
const QQ199_BROWSER_QUEUE_TIMEOUT_MS=20_000;
const QQ199_BROWSER_KEEP_ALIVE_MS=10_000;
const QQ199_BROWSER_REUSE_WINDOW_MS=9_000;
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
   try{
    browser=await puppeteer.launch(env.BROWSER,{keep_alive:QQ199_BROWSER_KEEP_ALIVE_MS});
   }catch{
    browser=await puppeteer.launch(env.BROWSER);
   }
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
 await collectPrefix('qqbot-help/',obj=>obj.key!==qq152HelpKey(obj.key.split('/').at(-1)));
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

function qq255CompactScores(scores){
 if(!Array.isArray(scores)||!scores.length)return [];
 return scores.map(r=>{
  if(!r||typeof r!=='object')return r;
  const li=r.level_index??r.difficulty;
  const base={
   id:r.id,
   level_index:li,
   score:r.score,
   ...(r.full_combo?{full_combo:r.full_combo}:{}),
   ...(r.full_chain?{full_chain:r.full_chain}:{}),
   ...(r.clear?{clear:r.clear}:{}),
   ...(r.rank?{rank:r.rank}:{}),
   ...(r.manual?{manual:true}:{}),
   ...(r.corrected?{corrected:true}:{}),
   ...(r.is_locked===true?{is_locked:true}:{}),
   ...(r.unlocked===false?{unlocked:false}:{})
  };
  if(Number(li)===5){
   if(r.level!=null)base.level=r.level;
   if(r.kanji!=null)base.kanji=r.kanji;
   if(r.we_kanji!=null)base.we_kanji=r.we_kanji;
   if(r.star!=null)base.star=r.star;
   if(r.we_star!=null)base.we_star=r.we_star;
   if(r.title!=null)base.title=r.title;
   if(r.song_name!=null)base.song_name=r.song_name;
   if(r.artist!=null)base.artist=r.artist;
   if(r.play_time!=null)base.play_time=r.play_time;
  }
  return base;
 });
}

// v255: Metadata-only loader for cache-key fingerprinting (NEVER reads megabyte s.payload from D1 on cache hit!).
async function qq232LoadSourceMeta(env,sourceId,reqMemo=null){
 const metaKey='srcMeta:'+sourceId;
 if(reqMemo?.has(metaKey))return reqMemo.get(metaKey);
 const seeded=reqMemo?.get('playerMeta:'+sourceId)||null;
 let row=seeded?.row||null;
 if(!row){
  row=await env.DB.prepare('SELECT s.id,s.user_id,s.provider,s.source_tag,s.synced_at,s.preferences,u.preferences_json FROM sources s LEFT JOIN users u ON u.id=s.user_id WHERE s.id=?').bind(String(sourceId)).first();
 }
 const profileCard=row?.user_id&&typeof readUserProfileCard236==='function'?await readUserProfileCard236(row.user_id,env):null;
 const bundle={row:row||null,profileCard,mergeSig:seeded?.mergeSig??null};
 if(reqMemo)reqMemo.set(metaKey,bundle);
 return bundle;
}

async function qq232LoadSourceBundle(env,sourceId,reqMemo=null){
 const key='src:'+sourceId;
 if(reqMemo?.has(key))return reqMemo.get(key);
 const metaCached=reqMemo?.get('srcMeta:'+sourceId)||null;
 if(metaCached?.row&&metaCached.row.payload){
  if(reqMemo)reqMemo.set(key,metaCached);
  return metaCached;
 }
 if(metaCached?.row){
  const pRow=await env.DB.prepare('SELECT payload FROM sources WHERE id=?').bind(String(sourceId)).first();
  const fullRow=pRow?{...metaCached.row,payload:pRow.payload}:null;
  const bundle={row:fullRow,profileCard:metaCached.profileCard};
  if(reqMemo)reqMemo.set(key,bundle);
  return bundle;
 }
 const row=await env.DB.prepare('SELECT s.id,s.user_id,s.provider,s.source_tag,s.synced_at,s.payload,s.preferences,u.preferences_json FROM sources s LEFT JOIN users u ON u.id=s.user_id WHERE s.id=?').bind(String(sourceId)).first();
 const profileCard=row?.user_id&&typeof readUserProfileCard236==='function'?await readUserProfileCard236(row.user_id,env):null;
 const bundle={row:row||null,profileCard};
 if(reqMemo)reqMemo.set(key,bundle);
 return bundle;
}

async function qq232BuildRenderData(env,spec,reqMemo=null){
 const sourceId=String(spec.sourceId||'');
 let account,userTheme='';
 if(sourceId){
  const {row:source,profileCard}=await qq232LoadSourceBundle(env,sourceId,reqMemo);
  if(!source)throw new AppError('成绩源不存在，请重新同步后再查');
  const data=JSON.parse(source.payload);
  try{const up=JSON.parse(source.preferences_json||'{}');if(typeof up?.artTheme==='string'&&up.artTheme!=='auto')userTheme=up.artTheme;}catch{}
  const sv=sourceScoreView(source);
  let effectiveAccount={...data,...sv,key:'cloud-'+source.id,sourceId:source.id,time:Date.parse(data?.meta?.readAt)||0,...(profileCard?{profileCard}:{})};
  if(['best','primary_fill'].includes(spec.mergeStrategy)&&source.user_id&&typeof qq157MergeScores==='function'){
   const others=(await env.DB.prepare("SELECT id,provider,source_tag,payload,preferences FROM sources WHERE user_id=? AND id!=? AND provider!='manual' ORDER BY synced_at DESC").bind(source.user_id,source.id).all()).results||[];
   const allowSet=Array.isArray(spec.mergeSourceIds)&&spec.mergeSourceIds.length?new Set(spec.mergeSourceIds.map(String)):null;
   const secondaryEntries=[];
   for(const other of others){
    if(allowSet&&!allowSet.has(String(other.id)))continue;
    try{
     const oData=JSON.parse(other.payload||'{}'),oPref=sourcePreferenceData(other);
     secondaryEntries.push({sourceId:other.id,sourceName:qq157ProviderLabel(other.provider),sourceTag:other.source_tag||'cn_arcade',scores:applyScoreOverrides(oData.scores||[],oPref._scoreOverrides)});
    }catch{}
   }
   if(secondaryEntries.length){
    const pPref=sourcePreferenceData(source);
    const primaryEntry={sourceId:source.id,sourceName:qq157ProviderLabel(source.provider),sourceTag:source.source_tag||'cn_arcade',scores:applyScoreOverrides(data.scores||[],pPref._scoreOverrides)};
    effectiveAccount={...effectiveAccount,scores:qq157MergeScores(primaryEntry,secondaryEntries,spec.mergeStrategy),scoreOverrides:{}};
   }
  }
  account={...effectiveAccount,scores:qq255CompactScores(effectiveAccount.scores)};
 }else{
  const allowPublic=typeof isPublicRenderKind==='function'?isPublicRenderKind(spec.kind):['constants','song','song-chart','version-songs','help','game-lens','game-chartle'].includes(spec.kind);
  if(!allowPublic)throw new AppError('请先绑定并同步可用成绩');
  account={key:'qq-public',player:{name:'DeepChuni',friend_code:''},scores:[],preferences:{},region:spec.region||'cn',empty:false,time:Date.now()};
 }
 let songInfo=null;
 if((spec.kind==='song'||spec.kind==='song-chart')&&Number.isFinite(Number(spec.songId))){
  const targetId=Number(spec.songId);
  const reg=spec.region||'cn',ver=Number(spec.version)||24527;
  const primaryCat=await queryCatalogFor(reg,ver,env);
  let song=primaryCat.songs.find(s=>Number(s.id)===targetId)||null;
  let jpCat=null;
  // v255: song-chart does NOT use recentConstants or JP version titles when already found in primaryCat!
  if(spec.kind==='song'||!song){
   jpCat=await queryCatalogFor('jp',25000,env).catch(()=>null);
   if(!song)song=jpCat?.songs?.find(s=>Number(s.id)===targetId)||null;
  }
  if(!song){
   const jpAllCat=await queryCatalogFor('jp_all',25000,env).catch(()=>null);
   song=jpAllCat?.songs?.find(s=>Number(s.id)===targetId)||null;
  }
  const jpSong=jpCat?.songs?.find(s=>Number(s.id)===targetId)||song;
  if(!song)throw new AppError('未找到该曲目数据');
  const recentVersions=[24000,24500,25000];
  const recentConstants={};
  if(spec.kind==='song'){
   const histIndex=typeof buildRecentConstantIndex143==='function'
    ?await buildRecentConstantIndex143(recentVersions).catch(()=>null)
    :await buildConstantHistoryIndex143().catch(()=>null);
   for(let d=0;d<=4;d++){
    const vm=histIndex?.charts?.get(`${targetId}:${d}`);
    recentConstants[d]=recentVersions.map(v=>{
     const rec=vm?.get(v);
     if(rec&&typeof rec.constant==='number'&&Number.isFinite(rec.constant))return rec.constant;
     if(v===25000){
      const dObj=jpSong?.difficulties?.find(x=>Number(x.difficulty)===d);
      if(dObj&&typeof dObj.level_value==='number'&&Number.isFinite(dObj.level_value))return Number(dObj.level_value.toFixed(1));
      if(vm&&vm.size){
       let bestVer=-1,bestConst=null;
       for(const [hv,hrec] of vm.entries()){
        if(hv>bestVer&&typeof hrec?.constant==='number'&&Number.isFinite(hrec.constant)){bestVer=hv;bestConst=hrec.constant;}
       }
       if(bestConst!==null)return bestConst;
      }
     }
     return null;
    });
   }
  }
  const verObj=(jpCat?.versions||primaryCat.versions||[]).find(v=>Number(v.version)===Number(song.version));
  songInfo={
   song,
   versionTitle:verObj?.title||String(song.version||''),
   releaseDate:song.release_date||jpSong?.release_date||song.difficulties?.[0]?.release_date||'',
   recentVersions,
   recentConstants,
   sdvxChart:spec.sdvxId?{folder:spec.sdvxFolder||String(spec.sdvxId).slice(0,2),sid:String(spec.sdvxId),diffKey:String(spec.diffKey||'mst'),weId:spec.weId||null,weInfo:spec.weInfo||null}:null
  };
 }
 return {spec,account,userTheme,...(songInfo?{songInfo}:{})};
}

function qq149LiveFittedRev(){
 const live=typeof fittedConstantsRevToken188==='function'?fittedConstantsRevToken188():'';
 if(live)return live;
 return typeof BUILD_INFO==='object'&&BUILD_INFO?.fittedRevision?String(BUILD_INFO.fittedRevision):'';
}
function qq149ScheduleEpoch(spec){
 return typeof releaseEpoch==='function'?String(releaseEpoch(spec?.region||'cn')||''):'';
}
async function qq150PublicRevTag(spec){
 const r2Rev=typeof r2CatalogRev223==='function'?r2CatalogRev223():'';
 const fittedRev=qq149LiveFittedRev();
 const scheduleEpoch=qq149ScheduleEpoch(spec);
 const token=typeof buildRenderCacheRevToken==='function'
  ?buildRenderCacheRevToken(spec,typeof BUILD_INFO!=='undefined'?BUILD_INFO:null,{catalogManifestRev:r2Rev,fittedRev,scheduleEpoch})
  :[typeof BUILD_INFO!=='undefined'?BUILD_INFO.renderRevision||BUILD_INFO.appRevision||'':'v315',r2Rev,scheduleEpoch,fittedRev].filter(Boolean).join('|');
 const raw='v315-pubrev|'+token;
 const digest=typeof hash==='function'
  ?await hash(raw)
  :qq132Hex(new Uint8Array(await crypto.subtle.digest('SHA-256',qq132Encoder.encode(raw))));
 return digest.slice(0,12);
}

async function qq232CacheKey(env,spec,reqMemo=null){
 if(!env?.SOCIAL_IMAGES||env.QQ_BOT_TEST_RENDER==='1')return null;
 const kind=String(spec?.kind||'');
 const kindSpec=typeof getRenderKindSpec==='function'?getRenderKindSpec(kind):null;
 // Never cache random/mutable mini-game snapshots unless revealed, skip game-lens/game-chartle
 if(kindSpec?kindSpec.cacheClass==='none':(kind==='game-lens'||kind==='game-chartle'))return null;
 const r2Rev=typeof r2CatalogRev223==='function'?r2CatalogRev223():'';
 const fittedRev=qq149LiveFittedRev();
 const scheduleEpoch=qq149ScheduleEpoch(spec);
 const rev=typeof buildRenderCacheRevToken==='function'
  ?buildRenderCacheRevToken(spec,typeof BUILD_INFO!=='undefined'?BUILD_INFO:null,{catalogManifestRev:r2Rev,fittedRev,scheduleEpoch})
  :(typeof BUILD_INFO!=='undefined'?`${BUILD_INFO.renderRevision||BUILD_INFO.appRevision||''}:${BUILD_INFO.chunkJsRevs?.['qqbot-render']||''}:${BUILD_INFO.sdvxinRevision||''}:${BUILD_INFO.catalogDataHashes?.['catalog-24000']||''}:${scheduleEpoch}:${fittedRev}`:'v232');
 const cleanSpec={...spec};
 delete cleanSpec.exp;
 // Public songs/charts & custom-themed public constant/version tables (zero user data)
 const isPubCache=kindSpec?(!spec.sourceId&&['public-static','public-hash','hybrid'].includes(kindSpec.cacheClass)):(!spec.sourceId&&['song','song-chart','constants','version-songs'].includes(kind));
 if(isPubCache){
  const h=await hash('v232-pub|'+rev+'|'+JSON.stringify(cleanSpec));
  return 'pub-'+h+'.jpg';
 }
 // Fingerprinted personal player images (auto-invalidated on sync, 传分, avatar/trophy/theme edit, or build/data update)
 const isUserCache=kindSpec?(Boolean(spec.sourceId&&env.DB)&&['personal-fingerprint','hybrid'].includes(kindSpec.cacheClass)):(Boolean(spec.sourceId&&env.DB)&&['b50','combo','level','op','category','version-trophy','song'].includes(kind));
 if(isUserCache){
  try{
   const {row,profileCard:pc,mergeSig:seededMergeSig}=await qq232LoadSourceMeta(env,String(spec.sourceId),reqMemo);
   if(!row)return null;
   const pref=sourcePreferenceData(row);
   const upref=(()=>{try{return JSON.parse(row.preferences_json||'{}');}catch{return {};}})();
   let mergeSig='';
   if(['best','primary_fill'].includes(spec.mergeStrategy)&&row.user_id){
    if(seededMergeSig!=null){
     mergeSig=seededMergeSig;
    }else{
     const mRow=await env.DB.prepare("SELECT MAX(synced_at) AS ms, COUNT(*) AS cnt FROM sources WHERE user_id=? AND id!=? AND provider!='manual'").bind(row.user_id,String(spec.sourceId)).first();
     mergeSig=`${mRow?.ms||0}:${mRow?.cnt||0}`;
    }
   }
   let cardSig='';
   if(pc)cardSig=String(pc.updatedAt||'')+':'+JSON.stringify(pc.applyTo||{});
   const fp=[
    'v232-usr',rev,JSON.stringify(cleanSpec),
    String(row.synced_at||0),
    String(pref._scoreRevision||0),
    String(pref.avatarId||pref.characterId||''),
    String(pref.trophyId||''),
    String(pref.trophyColor||''),
    String(pref.board||''),
    String(pref.displayName||''),
    String(upref.artTheme||''),
    mergeSig,
    cardSig
   ].join('|');
   const h=await hash(fp);
   return 'usr-'+h+'.jpg';
  }catch{return null;}
 }
 return null;
}

async function qq149Render(env,spec,ctx=null,opts={}){
 const perfNow=()=>typeof performance!=='undefined'&&typeof performance.now==='function'?performance.now():Date.now();
 const perf=opts?.perf||null;
 const rMeta223={env,ctx,kind:spec?.kind||'other'};
 const bypassCache=Boolean(spec?.bypassCache);
 const tCache0=perfNow();
 const file=!bypassCache&&env.SOCIAL_IMAGES?qq150ConstantFile(spec):null;
 const constRev=file?await qq150PublicRevTag(spec):'';
 const object=file?await env.SOCIAL_IMAGES.head(qq150ConstantKey(file)):null;
 if(object&&object.size>0&&object.size<=qq150MaxImageBytes&&object.customMetadata?.rev===constRev){
  if(perf){perf.cacheCheckMs=Math.round(perfNow()-tCache0);perf.cacheStatus='hit';}
  if(typeof recordBrowserRenderTelemetry222==='function')recordBrowserRenderTelemetry222('r2_hit',0,rMeta223);
  return {constantFile:file,constantRev:constRev,contentType:'image/jpeg',label:spec.weOnly?"WORLD'S END · 拟合定数表":(spec.fittedMode?('LV '+spec.level+' · 拟合定数表'):('LV '+spec.level+' · 定数表')),total:Number(object.customMetadata?.total)||null};
 }
 const helpFile=!bypassCache&&env.SOCIAL_IMAGES?qq152HelpFile(spec):null;
 const helpObj=helpFile?await env.SOCIAL_IMAGES.head(qq152HelpKey(helpFile)):null;
 if(helpObj&&helpObj.size>0&&helpObj.size<=qq150MaxImageBytes){
  if(perf){perf.cacheCheckMs=Math.round(perfNow()-tCache0);perf.cacheStatus='hit';}
  if(typeof recordBrowserRenderTelemetry222==='function')recordBrowserRenderTelemetry222('r2_hit',0,rMeta223);
  return {helpFile,contentType:'image/jpeg',label:'大肥鹅完整指令一图流',total:1};
 }
 const versionFile=!bypassCache&&env.SOCIAL_IMAGES?qq153VersionFile(spec):null;
 const verRev=versionFile?await qq150PublicRevTag(spec):'';
 const versionObj=versionFile?await env.SOCIAL_IMAGES.head(qq153VersionKey(versionFile)):null;
 if(versionObj&&versionObj.size>0&&versionObj.size<=qq150MaxImageBytes&&versionObj.customMetadata?.rev===verRev){
  if(perf){perf.cacheCheckMs=Math.round(perfNow()-tCache0);perf.cacheStatus='hit';}
  if(typeof recordBrowserRenderTelemetry222==='function')recordBrowserRenderTelemetry222('r2_hit',0,rMeta223);
  return {versionFile,versionRev:verRev,contentType:'image/jpeg',label:(spec.songVersionName||'')+' 曲目一览',total:Number(versionObj.customMetadata?.total)||null};
 }
 // v232: R2 cache for public song/chart cards & fingerprinted personal charts (b50/op/fs/category/version-trophy)
 const reqMemo=opts?.reqMemo instanceof Map?opts.reqMemo:new Map();
 const cachedImageFile=(!bypassCache&&!file&&!helpFile&&!versionFile)?await qq232CacheKey(env,spec,reqMemo):null;
 const cachedImgObj=cachedImageFile?await env.SOCIAL_IMAGES.head('qqbot/'+cachedImageFile):null;
 if(cachedImgObj&&cachedImgObj.size>0&&cachedImgObj.size<=qq150MaxImageBytes){
  if(perf){perf.cacheCheckMs=Math.round(perfNow()-tCache0);perf.cacheStatus='hit';}
  if(typeof recordBrowserRenderTelemetry222==='function')recordBrowserRenderTelemetry222('r2_hit',0,rMeta223);
  return {cachedImageFile,contentType:'image/jpeg',label:cachedImgObj.customMetadata?.label||spec.kind,total:Number(cachedImgObj.customMetadata?.total)||null};
 }
 if(perf){
  perf.cacheCheckMs=Math.round(perfNow()-tCache0);
  perf.cacheStatus=bypassCache?'bypass':(file||helpFile||versionFile||cachedImageFile)?'miss':'ephemeral';
 }
 if(typeof recordBrowserRenderTelemetry222==='function'&&(file||helpFile||versionFile||cachedImageFile))recordBrowserRenderTelemetry222('r2_miss',0,rMeta223);
 const qq149DecodeBase64=s=>typeof Uint8Array.fromBase64==='function'?Uint8Array.fromBase64(s):Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 if(env.QQ_BOT_TEST_RENDER==='1'){
  env.__lastRenderSpec=spec;
  if(typeof recordBrowserRenderTelemetry222==='function')recordBrowserRenderTelemetry222('ok',12,rMeta223);
  return {bytes:qq149DecodeBase64(QQ149_TINY_PNG),total:1,label:spec.kind==='help'?'大肥鹅完整指令一图流':'测试图片',contentType:'image/png',helpFile:null,versionFile:null};
 }
 // Phase 3: Route to HK persistent Chromium ONLY when RENDER_TRAFFIC_ENABLED=1 (or explicit diag forceEngine='hk').
 // Prevents premature traffic cutover during initial setup; once enabled, ZERO fallback to Cloudflare Browser Rendering!
 const useRemoteHk=(typeof isRemoteRenderTrafficEnabled==='function'&&isRemoteRenderTrafficEnabled(env))
  ||(spec?.forceEngine==='hk'&&typeof isRemoteRenderConfigured==='function'&&isRemoteRenderConfigured(env));
 if(useRemoteHk){
  const renderT0=Date.now();
  try{
   const tBuild0=perfNow();
   const preloadedData=await qq232BuildRenderData(env,spec,reqMemo);
   if(perf)perf.buildDataMs=Math.round(perfNow()-tBuild0);
   const expectedAssetRev=typeof r2CatalogRev223==='function'?r2CatalogRev223():'';
   const tRpc0=perfNow();
   const remoteOut=await renderViaRemoteService(env,preloadedData,{
    maxBytes:qq150MaxImageBytes,
    expectedAssetRev,
    traceId:opts?.traceId||'',
    responseMode:opts?.responseMode==='artifact-ref'?'artifact-ref':'binary'
   });
   if(perf){
    perf.renderRpcMs=Math.round(perfNow()-tRpc0);
    perf.deliveryMode=remoteOut.deliveryMode||'binary';
    if(remoteOut.timings)perf.hk=remoteOut.timings;
   }
   if(typeof recordBrowserRenderTelemetry222==='function')recordBrowserRenderTelemetry222('ok',Math.max(1,Date.now()-renderT0),rMeta223);
   return {...remoteOut,constantFile:file,constantRev:constRev,helpFile,versionFile,versionRev:verRev,cachedImageFile};
  }catch(err){
   if(typeof recordBrowserRenderTelemetry222==='function')recordBrowserRenderTelemetry222('fail',Math.max(1,Date.now()-renderT0),rMeta223);
   throw err;
  }
 }
 if(!env.BROWSER)throw new AppError('图片渲染暂不可用');
 const renderT0=Date.now();
 try{
  // v232: Prepare preloadedData in Worker in parallel with browser connect/launch — avoids extra browser->Worker HTTP round-trip!
  const renderDataPromise=(typeof qq232BuildRenderData==='function'?qq232BuildRenderData(env,spec,reqMemo).catch(()=>null):Promise.resolve(null));
  const tokenPromise=qq149Sign(env,{...spec,exp:Date.now()+300000});
  const out=await qq199WithBrowserSession(env,async browser=>{
   let page=null;
   try{
    const build=typeof BUILD_INFO==='undefined'?'':BUILD_INFO.version+'-'+BUILD_INFO.appRevision;
    const targetUrl=qq132Origin(env)+'/qq-bot/render?v='+encodeURIComponent(build);
    const existingPages=typeof browser.pages==='function'?(await browser.pages().catch(()=>[])):[];
    for(const p of existingPages){
     try{
      if(p.url()===targetUrl){
       const ok=await p.evaluate(()=>window.__qq232RenderLoaded===true&&typeof qq150BrowserRender==='function').catch(()=>false);
       if(ok){page=p;break;}
      }
     }catch{}
    }
    if(!page){
     page=await browser.newPage();
     await page.goto(targetUrl,{waitUntil:'domcontentloaded',timeout:18000});
     await page.waitForFunction(()=>window.__qq232RenderLoaded===true&&typeof qq150BrowserRender==='function',{timeout:10000});
    }
    const [preloadedData,token]=await Promise.all([renderDataPromise,tokenPromise]);
    const useDirect=preloadedData&&JSON.stringify(preloadedData).length<=1_200_000;
    const result=useDirect
     ?await page.evaluate((data,maxBytes)=>qq150BrowserRender({preloadedData:data,maxBytes}),preloadedData,qq150MaxImageBytes)
     :await page.evaluate((tok,maxBytes)=>qq150BrowserRender({token:tok,maxBytes}),token,qq150MaxImageBytes);
    const {base64,...meta}=result;
    const bytes=qq149DecodeBase64(base64);
    if(!bytes.length||bytes.length>qq150MaxImageBytes)throw new AppError('完整长图编码失败');
    return {...meta,bytes,constantFile:file,constantRev:constRev,helpFile,versionFile,versionRev:verRev,cachedImageFile};
   }catch(err){
    // Close broken tab so it is never reused
    if(page)await page.close().catch(()=>{});
    throw err;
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
const QQ197_LONG_IMAGE_KINDS=new Set(typeof RENDER_KIND_LIST!=='undefined'&&typeof isLongImageRenderKind==='function'?RENDER_KIND_LIST.filter(isLongImageRenderKind):['b50','combo','level','constants','op','category','version-songs','version-trophy','help']);
function qq149ScopeCaption(spec){
 if(spec.isDeletedSong)return '已删除曲 · 历史档案';
 const regParsed=typeof parseLibraryRegion164==='function'
  ?parseLibraryRegion164(spec.region||'cn')
  :{base:spec.region==='cn'?'cn':'jp',label:spec.region==='cn'?'国服':'日服'};
 const regLabel=regParsed.label||'国服';
 if(spec.kind==='version-songs'&&spec.songVersionName){
  return regLabel+' · '+spec.songVersionName;
 }
 const verDisplay=spec.versionName
  ||(typeof QQ132_VERSION_DISPLAY151==='object'&&QQ132_VERSION_DISPLAY151[spec.version])
  ||(regParsed.base==='cn'?'中二节奏2027':regParsed.base==='intl'?'X-VERSE-X':'MATE');
 return regLabel+' · '+verDisplay;
}
function qq149Caption(spec){
 if(spec.kind==='help')return {title:'',content:''};
 const scopeCaption=qq149ScopeCaption(spec);
 if(spec.kind==='game-lens'){
  if(spec.reveal){
   const revealText=spec.won?`🎉 猜中！《${spec.songTitle||''}》`:`🏳️ 答案揭晓 · 《${spec.songTitle||''}》`;
   return {title:revealText,content:spec.contentOverride||revealText};
  }
  const lensText=`视野 ${spec.zoomPct||28}%`+(spec.note?' · '+spec.note:'');
  return {title:`视野 ${spec.zoomPct||28}%`,content:spec.contentOverride||lensText};
 }
 if(spec.kind==='game-chartle'){
  if(spec.reveal){
   const revealText=spec.won?`🎉 猜中！《${spec.songTitle||''}》`:`🏳️ 答案揭晓 · 《${spec.songTitle||''}》`;
   return {title:revealText,content:spec.contentOverride||revealText};
  }
  const chartleText=`${spec.chartDiff==='ult'?'ULTIMA ':''}实谱 ${spec.visibleMeasures||2} 小节`+(spec.note?' · '+spec.note:'');
  return {title:`实谱 ${spec.visibleMeasures||2} 小节`,content:spec.contentOverride||chartleText};
 }
 if(spec.kind==='song'&&spec.gameTitle){
  return {title:spec.gameTitle,content:spec.contentOverride||[spec.gameTitle,spec.note].filter(Boolean).join(' · ')};
 }
 // Score sheets, constant tables, OP reports, song/chart cards & version boards only emit "曲库 · 版本"
 // so other QQ rhythm-game bots in the group are never cross-triggered by keywords like B50 / 定数表 / 查歌 / OP.
 const content=spec.contentOverride||scopeCaption;
 return {title:scopeCaption,content};
}
async function qq149Deliver(env,event,result,route,tokenRef,ctx=null){
 const spec=result.spec,image=await qq149Render(env,spec,ctx,{reqMemo:result?._extra?.reqMemo});
 const origin=qq132Origin(env);
 let url;
 if(image.constantFile){
  const rev=String(image.constantRev||'').trim();
  if(image.bytes)await env.SOCIAL_IMAGES.put(qq150ConstantKey(image.constantFile),image.bytes,{
   httpMetadata:{contentType:image.contentType},customMetadata:{total:String(image.total||''),...(rev?{rev}:{})}
  });
  url=origin+'/api/qq-bot/constant-image/'+image.constantFile+(rev?'?v='+encodeURIComponent(rev):'');
 }else if(image.helpFile){
  if(image.bytes)await env.SOCIAL_IMAGES.put(qq152HelpKey(image.helpFile),image.bytes,{
   httpMetadata:{contentType:image.contentType}
  });
  url=qq152HelpUrl(origin,image.helpFile);
 }else if(image.versionFile){
  const rev=String(image.versionRev||'').trim();
  if(image.bytes)await env.SOCIAL_IMAGES.put(qq153VersionKey(image.versionFile),image.bytes,{
   httpMetadata:{contentType:image.contentType},customMetadata:{total:String(image.total||''),...(rev?{rev}:{})}
  });
  url=origin+'/api/qq-bot/version-image/'+image.versionFile+(rev?'?v='+encodeURIComponent(rev):'');
 }else if(image.cachedImageFile){
  if(image.bytes){
   if(!env.SOCIAL_IMAGES)throw new AppError('图片存储暂不可用');
   await env.SOCIAL_IMAGES.put('qqbot/'+image.cachedImageFile,image.bytes,{
    httpMetadata:{contentType:image.contentType},
    customMetadata:{total:String(image.total||''),label:String(image.label||'').slice(0,80)}
   });
  }
  url=origin+'/api/qq-bot/image/'+image.cachedImageFile;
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
      await qq149Api(env,'reply',route,{msg_type:0,content:'📩 已私聊发送长图，请查收（本群已开启防刷屏长图私聊模式）。',msg_id:event.messageId,msg_seq:2},tokenRef).catch(()=>{});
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

async function qq149Probe(env,opts={}){
 const wantHk=opts?.engine==='hk'||(typeof isRemoteRenderTrafficEnabled==='function'&&isRemoteRenderTrafficEnabled(env));
 if(wantHk&&typeof isRemoteRenderConfigured==='function'&&isRemoteRenderConfigured(env)){
  const status=await probeRemoteRenderer(env);
  if(!status.ok)throw new AppError(status.reason||'远端渲染服务未就绪',503,'RENDER_NOT_READY');
  return {engine:'hk-chromium',trafficEnabled:typeof isRemoteRenderTrafficEnabled==='function'&&isRemoteRenderTrafficEnabled(env),...status};
 }
 if(opts?.engine==='hk')throw new AppError('RENDER_SERVICE_URL missing',503,'RENDER_NOT_CONFIGURED');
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
  const perf={};
  const result=await qq149Render(env,{...spec,sourceId:spec.sourceId||'',who:'probe'},null,{perf});
  return {ok:true,bytes:result.bytes?.byteLength,width:result.width,height:result.height,total:result.total,label:result.label,cacheHit:!result.bytes&&!result.artifact,renderRevision:result.renderRevision||'',assetRevision:result.assetRevision||'',renderMs:result.renderMs??null,queueMs:result.queueMs??null,recovered:Boolean(result.recovered),timings:result.timings||null,perf};
 }catch(error){
  return {ok:false,stage:error instanceof QQ132ApiError?'api':'render',name:error?.name,code:error?.code||'',message:String(error?.message||error),stack:String(error?.stack||'').split('\n').slice(0,4)};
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
 if(/Protocol error|Target crashed|Page crashed|Target closed|Session closed/i.test(reason))return '渲染会话中断，请重试';
 if(reason&&reason.length<=28)return reason;
 return '请稍后重试';
}
