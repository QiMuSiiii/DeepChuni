// DeepChuni v222 · Zero-Migration Live Traffic, QQ Bot & Cloudflare Observability Engine.
// Keeps hot-path overhead <0.1ms in isolate memory and flushes at most 1 lightweight minute bucket/min to read_cache99.

const TEL222_MAX_MINUTES=60;
const TEL222_MAX_RECENT=80;
const TEL222_MAX_SAMPLES=40;
const TEL222_CACHE_PREFIX='tel222:m:';

function getTelemetryStore222(){
 if(!globalThis.__dcTel222){
  globalThis.__dcTel222={
   startedAt:Date.now(),
   totalRequests:0,
   totalErrors:0,
   total4xx:0,
   total5xx:0,
   totalMs:0,
   lastFlushSlot:0,
   minutes:new Map(),
   routes:new Map(),
   recent:[],
   edge:{colo:'',country:'',httpProtocol:'',tlsVersion:'',region:'',lastSeenAt:0},
   qqbot:{
    totalCmds:0,
    officialCmds:0,
    partnerCmds:0,
    failures:0,
    byCmd:new Map(),
    rendersTotal:0,
    rendersOk:0,
    rendersFail:0,
    renderSumMs:0,
    r2Hits:0,
    r2Misses:0,
    lastEventAt:0
   }
  };
 }
 return globalThis.__dcTel222;
}

function normalizeTelPath222(pathname){
 const p=String(pathname||'/');
 if(p==='/'||p==='/healthz'||p==='/qq-bot'||p==='/qq-bot/render'||p==='/manifest.webmanifest'||p==='/sw.js')return p;
 if(p.startsWith('/jacket/')||p.startsWith('/_jackets/'))return '/jacket/:id';
 if(p.startsWith('/avatar/')||p.startsWith('/theme/'))return '/theme/:asset';
 if(p.startsWith('/asset/'))return '/asset/:name';
 if(p.startsWith('/chunks/'))return '/chunks/:name';
 if(p.startsWith('/theme-css/'))return '/theme-css/:name';
 if(p.startsWith('/game-art/'))return '/game-art/:kind/:id';
 if(p.startsWith('/u/'))return '/u/:handle';
 if(p.startsWith('/api/qq-bot/webhook'))return '/api/qq-bot/webhook';
 if(p.startsWith('/api/qq-bot/image/'))return '/api/qq-bot/image/:id';
 if(p.startsWith('/api/qq-bot/constant-image/'))return '/api/qq-bot/constant-image/:key';
 if(p.startsWith('/api/qq-bot/help-image/'))return '/api/qq-bot/help-image/:key';
 if(p.startsWith('/api/qq-bot/version-image/'))return '/api/qq-bot/version-image/:key';
 if(p.startsWith('/api/partner/v1/event'))return '/api/partner/v1/event';
 if(p.startsWith('/api/sources/'))return p.replace(/^\/api\/sources\/[^/]+/,'/api/sources/:id');
 if(p.startsWith('/api/mp/rooms/'))return '/api/mp/rooms/:code';
 if(p.startsWith('/api/chart-sheet/')||p.startsWith('/api/chart-layer/'))return '/api/chart-sheet/:id';
 if(p.startsWith('/api/leaderboard/avatar/'))return '/api/leaderboard/avatar/:id';
 if(p.startsWith('/api/public/'))return '/api/public/:slug';
 return p.length>64?p.slice(0,64):p;
}

function classifyTelPath222(pathname){
 const p=String(pathname||'/');
 if(p.startsWith('/api/qq-bot/'))return 'qqbot';
 if(p.startsWith('/api/partner/'))return 'partner';
 if(p.startsWith('/api/'))return 'api';
 if(p==='/'||p.startsWith('/u/')||p==='/qq-bot'||p==='/qq-bot/render')return 'page';
 return 'asset';
}

function percentile222(arr,p){
 if(!Array.isArray(arr)||!arr.length)return 0;
 const sorted=[...arr].sort((a,b)=>a-b);
 const idx=Math.min(sorted.length-1,Math.max(0,Math.floor((sorted.length-1)*p)));
 return Math.round(sorted[idx]);
}

function flushMinuteTelemetry222(env,slot,bucket){
 if(!env?.DB||!bucket||!bucket.total)return Promise.resolve();
 const key=TEL222_CACHE_PREFIX+slot;
 const payload=JSON.stringify({
  slot,
  total:bucket.total,
  api:bucket.api,
  page:bucket.page,
  asset:bucket.asset,
  qqbot:bucket.qqbot,
  partner:bucket.partner,
  ok2xx:bucket.ok2xx,
  redir3xx:bucket.redir3xx,
  err4xx:bucket.err4xx,
  err5xx:bucket.err5xx,
  sumMs:Math.round(bucket.sumMs),
  maxMs:Math.round(bucket.maxMs),
  p50:percentile222(bucket.samples,0.5),
  p95:percentile222(bucket.samples,0.95)
 });
 const exp=Date.now()+86400_000;
 return env.DB.prepare('INSERT INTO qq_bot_contexts149(qq_id,spec,page,total_pages,expires_at) VALUES(?,?,1,1,?) ON CONFLICT(qq_id) DO UPDATE SET spec=excluded.spec,expires_at=excluded.expires_at')
  .bind(key,payload,exp).run().catch(()=>{});
}

export function recordRequestTelemetry222(request,status,durationMs,env=null,ctx=null){
 try{
  const url=new URL(request.url);
  const path=url.pathname;
  if(path==='/admin'||path.startsWith('/admin/')||path.startsWith('/api/admin/'))return;
  const store=getTelemetryStore222();
  const now=Date.now();
  const ms=Math.max(0,Math.min(120000,Number(durationMs)||0));
  const st=Number(status)||200;
  const cat=classifyTelPath222(path);
  const normPath=normalizeTelPath222(path);
  const slot=Math.floor(now/60000);
  const cf=request?.cf||null;
  if(cf){
   store.edge={
    colo:String(cf.colo||store.edge.colo||''),
    country:String(cf.country||store.edge.country||''),
    httpProtocol:String(cf.httpProtocol||store.edge.httpProtocol||''),
    tlsVersion:String(cf.tlsVersion||store.edge.tlsVersion||''),
    region:String(cf.region||store.edge.region||''),
    lastSeenAt:now
   };
  }
  store.totalRequests++;
  store.totalMs+=ms;
  if(st>=400&&st<500)store.total4xx++;
  if(st>=500){store.total5xx++;store.totalErrors++;}

  let b=store.minutes.get(slot);
  if(!b){
   // Flush previous completed minute once to read_cache99 (at most 1 tiny D1 write/minute!)
   if(store.lastFlushSlot&&store.lastFlushSlot!==slot&&store.minutes.has(store.lastFlushSlot)&&env?.DB){
    const prevSlot=store.lastFlushSlot,prevBucket=store.minutes.get(prevSlot);
    const job=flushMinuteTelemetry222(env,prevSlot,prevBucket);
    if(ctx&&typeof ctx.waitUntil==='function')ctx.waitUntil(job);
   }
   store.lastFlushSlot=slot;
   b={slot,total:0,api:0,page:0,asset:0,qqbot:0,partner:0,ok2xx:0,redir3xx:0,err4xx:0,err5xx:0,sumMs:0,maxMs:0,samples:[]};
   store.minutes.set(slot,b);
   while(store.minutes.size>TEL222_MAX_MINUTES){
    const oldest=store.minutes.keys().next().value;
    if(oldest===undefined)break;
    store.minutes.delete(oldest);
   }
  }
  b.total++;
  b[cat]=(b[cat]||0)+1;
  if(st<300)b.ok2xx++;
  else if(st<400)b.redir3xx++;
  else if(st<500)b.err4xx++;
  else b.err5xx++;
  b.sumMs+=ms;
  if(ms>b.maxMs)b.maxMs=ms;
  if(b.samples.length<TEL222_MAX_SAMPLES)b.samples.push(ms);
  else b.samples[b.total%TEL222_MAX_SAMPLES]=ms;

  const rKey=request.method+' '+normPath;
  let rs=store.routes.get(rKey);
  if(!rs){
   if(store.routes.size>=120){
    const firstK=store.routes.keys().next().value;
    if(firstK!==undefined)store.routes.delete(firstK);
   }
   rs={method:request.method,path:normPath,category:cat,count:0,err4xx:0,err5xx:0,sumMs:0,maxMs:0,samples:[]};
   store.routes.set(rKey,rs);
  }
  rs.count++;
  if(st>=400&&st<500)rs.err4xx++;
  if(st>=500)rs.err5xx++;
  rs.sumMs+=ms;
  if(ms>rs.maxMs)rs.maxMs=ms;
  if(rs.samples.length<40)rs.samples.push(ms);
  else rs.samples[rs.count%40]=ms;

  store.recent.unshift({
   ts:now,
   method:request.method,
   path:normPath,
   status:st,
   ms:Math.round(ms),
   category:cat,
   colo:cf?.colo||'',
   country:cf?.country||'',
   proto:cf?.httpProtocol||''
  });
  if(store.recent.length>TEL222_MAX_RECENT)store.recent.length=TEL222_MAX_RECENT;
 }catch{}
}

export function recordQQBotTelemetry222(kind,cmdName,ok=true){
 try{
  const q=getTelemetryStore222().qqbot;
  q.totalCmds++;
  if(kind==='partner')q.partnerCmds++;else q.officialCmds++;
  if(!ok)q.failures++;
  const name=String(cmdName||'other').slice(0,32);
  q.byCmd.set(name,(q.byCmd.get(name)||0)+1);
  q.lastEventAt=Date.now();
 }catch{}
}

export function recordBrowserRenderTelemetry222(event,durationMs=0){
 try{
  const q=getTelemetryStore222().qqbot;
  if(event==='r2_hit'){q.r2Hits++;return;}
  if(event==='r2_miss'){q.r2Misses++;return;}
  q.rendersTotal++;
  if(event==='ok'){q.rendersOk++;q.renderSumMs+=Math.max(0,Number(durationMs)||0);}
  else q.rendersFail++;
 }catch{}
}

function maskAppId222(id){
 const s=String(id||'').trim();
 if(!s)return '未配置';
 return s.length<=4?s:'****'+s.slice(-4);
}

async function sampleR2Prefix222(bucket,prefix,maxPages=2){
 if(!bucket||typeof bucket.list!=='function')return {supported:false,prefix,objects:0,bytes:0,truncated:false};
 let objects=0,bytes=0,cursor=undefined,truncated=false;
 try{
  for(let p=0;p<maxPages;p++){
   const res=await bucket.list({prefix,limit:1000,...(cursor?{cursor}:{})});
   const list=Array.isArray(res?.objects)?res.objects:[];
   objects+=list.length;
   for(const o of list)bytes+=Number(o?.size)||0;
   if(res?.truncated&&res?.cursor){cursor=res.cursor;truncated=p===maxPages-1;}
   else{truncated=false;break;}
  }
  return {supported:true,prefix,objects,bytes,mb:+(bytes/1048576).toFixed(2),truncated};
 }catch(err){
  return {supported:false,prefix,objects:0,bytes:0,mb:0,error:String(err?.message||'list unavailable').slice(0,80)};
 }
}

async function probeHttpTarget222(label,url,rounds=2,method='HEAD'){
 const times=[];
 let ok=0,lastStatus=0,lastErr='';
 for(let i=0;i<rounds;i++){
  const t0=Date.now();
  try{
   const res=await fetch(url,{method,redirect:'manual',signal:AbortSignal.timeout(4500),headers:{'User-Agent':'DeepChuni-AdminProbe/222'}});
   const ms=Math.max(1,Date.now()-t0);
   lastStatus=res.status;
   if(res.status<500){ok++;times.push(ms);}
   else lastErr='HTTP '+res.status;
   try{await res.body?.cancel?.();}catch{}
  }catch(err){
   lastErr=err?.name==='TimeoutError'?'超时 (>4.5s)':String(err?.message||'连接失败').slice(0,60);
  }
 }
 const avgMs=times.length?Math.round(times.reduce((a,b)=>a+b,0)/times.length):null;
 const minMs=times.length?Math.min(...times):null;
 const maxMs=times.length?Math.max(...times):null;
 const lossPct=Math.round(((rounds-ok)/rounds)*100);
 return {label,url,rounds,ok,lossPct,avgMs,minMs,maxMs,status:lastStatus,error:ok===rounds?'':lastErr};
}

export async function adminTrafficReport222(request,env){
 const store=getTelemetryStore222();
 const now=Date.now();
 const curSlot=Math.floor(now/60000);
 const cutoff15m=now-15*60_000,cutoff1h=now-3600_000,cutoff24h=now-86400_000;

 // Merge in-memory 60m buckets with persisted D1 minute buckets (24h)
 const mergedBySlot=new Map();
 if(env?.DB){
  try{
   const persisted=await env.DB.prepare("SELECT spec FROM qq_bot_contexts149 WHERE qq_id >= 'tel222:m:' AND qq_id < 'tel222:m;' AND expires_at>? ORDER BY qq_id DESC LIMIT 1440").bind(now).all();
   for(const row of (persisted.results||[])){
    try{
     const item=JSON.parse(row.spec||'{}');
     if(Number.isFinite(item.slot))mergedBySlot.set(item.slot,item);
    }catch{}
   }
  }catch{}
 }
 for(const [slot,b] of store.minutes){
  const prev=mergedBySlot.get(slot);
  const live={
   slot,total:b.total,api:b.api,page:b.page,asset:b.asset,qqbot:b.qqbot,partner:b.partner,
   ok2xx:b.ok2xx,redir3xx:b.redir3xx,err4xx:b.err4xx,err5xx:b.err5xx,
   sumMs:Math.round(b.sumMs),maxMs:Math.round(b.maxMs),
   p50:percentile222(b.samples,0.5),p95:percentile222(b.samples,0.95)
  };
  if(!prev||live.total>=prev.total)mergedBySlot.set(slot,live);
 }

 // Build continuous 60-minute series & 24-hour series
 const series60m=[];
 let req1h=0,err4_1h=0,err5_1h=0,sumMs1h=0,p95Candidates=[];
 for(let s=curSlot-59;s<=curSlot;s++){
  const b=mergedBySlot.get(s)||{slot:s,total:0,api:0,page:0,asset:0,qqbot:0,partner:0,ok2xx:0,redir3xx:0,err4xx:0,err5xx:0,sumMs:0,maxMs:0,p50:0,p95:0};
  req1h+=b.total;err4_1h+=b.err4xx;err5_1h+=b.err5xx;sumMs1h+=b.sumMs;
  if(b.p95>0)p95Candidates.push(b.p95);
  series60m.push({ts:s*60000,total:b.total,api:b.api,page:b.page,asset:b.asset,qqbot:b.qqbot,partner:b.partner,err4xx:b.err4xx,err5xx:b.err5xx,avgMs:b.total?Math.round(b.sumMs/b.total):0,p95:b.p95||0});
 }
 const hourMap=new Map();
 const curHour=Math.floor(now/3600_000);
 for(let h=curHour-23;h<=curHour;h++)hourMap.set(h,{ts:h*3600_000,total:0,api:0,page:0,qqbot:0,err4xx:0,err5xx:0,sumMs:0});
 let req24h=0,err4_24h=0,err5_24h=0;
 for(const b of mergedBySlot.values()){
  const h=Math.floor((b.slot*60000)/3600_000);
  const hb=hourMap.get(h);
  if(hb){
   hb.total+=b.total;hb.api+=b.api;hb.page+=b.page;hb.qqbot+=(b.qqbot||0)+(b.partner||0);
   hb.err4xx+=b.err4xx;hb.err5xx+=b.err5xx;hb.sumMs+=b.sumMs;
  }
  if(b.slot>=curSlot-1440){req24h+=b.total;err4_24h+=b.err4xx;err5_24h+=b.err5xx;}
 }
 const series24h=[...hourMap.values()].map(h=>({...h,avgMs:h.total?Math.round(h.sumMs/h.total):0}));

 // Last 5-min average RPM for realistic live rate
 const last5=series60m.slice(-5).reduce((a,b)=>a+b.total,0);
 const rpm=+(last5/5).toFixed(1);
 const curMinReq=series60m.at(-1)?.total||0;

 // D1 live user activity
 let active={users15m:0,users1h:0,users24h:0,activeSessions:0,syncs24h:0,snapshots24h:0};
 if(env?.DB){
  try{
   const row=await env.DB.prepare(`SELECT
    (SELECT COUNT(*) FROM users WHERE last_visit_at>=?) AS u15,
    (SELECT COUNT(*) FROM users WHERE last_visit_at>=?) AS u1h,
    (SELECT COUNT(*) FROM users WHERE last_visit_at>=?) AS u24,
    (SELECT COUNT(*) FROM sessions WHERE expires_at>?) AS sess,
    (SELECT COUNT(*) FROM sources WHERE synced_at>=?) AS sync24,
    (SELECT COUNT(*) FROM source_snapshots WHERE recorded_at>=?) AS snap24
   `).bind(cutoff15m,cutoff1h,cutoff24h,now,cutoff24h,cutoff24h).first();
   if(row)active={users15m:Number(row.u15)||0,users1h:Number(row.u1h)||0,users24h:Number(row.u24)||0,activeSessions:Number(row.sess)||0,syncs24h:Number(row.sync24)||0,snapshots24h:Number(row.snap24)||0};
  }catch{}
 }

 const topRoutes=[...store.routes.values()]
  .sort((a,b)=>b.count-a.count)
  .slice(0,25)
  .map(r=>({
   method:r.method,path:r.path,category:r.category,count:r.count,
   sharePct:store.totalRequests?+((r.count/store.totalRequests)*100).toFixed(1):0,
   avgMs:r.count?Math.round(r.sumMs/r.count):0,
   p95Ms:percentile222(r.samples,0.95),
   maxMs:Math.round(r.maxMs),
   err4xx:r.err4xx,err5xx:r.err5xx
  }));

 const cf=request?.cf||null;
 return {
  serverNow:now,
  isolateStartedAt:store.startedAt,
  uptimeSec:Math.round((now-store.startedAt)/1000),
  summary:{
   rpm,
   currentMinuteRequests:curMinReq,
   req1h,
   req24h,
   isolateTotalRequests:store.totalRequests,
   avgMs1h:req1h?Math.round(sumMs1h/req1h):0,
   p95Ms1h:p95Candidates.length?percentile222(p95Candidates,0.95):0,
   errRate4xx1h:req1h?+((err4_1h/req1h)*100).toFixed(2):0,
   errRate5xx1h:req1h?+((err5_1h/req1h)*100).toFixed(2):0,
   err4_24h,err5_24h
  },
  active,
  edge:{
   colo:cf?.colo||store.edge.colo||'LOCAL',
   country:cf?.country||store.edge.country||'—',
   httpProtocol:cf?.httpProtocol||store.edge.httpProtocol||'HTTP',
   tlsVersion:cf?.tlsVersion||store.edge.tlsVersion||'—'
  },
  series60m,
  series24h,
  topRoutes,
  recentRequests:store.recent.slice(0,40)
 };
}

export async function adminQQBotReport222(request,env,doProbe=false){
 const now=Date.now();
 const dayAgo=now-86400_000,weekAgo=now-7*86400_000;
 const store=getTelemetryStore222();

 // Collect configured official bots (masked, zero secrets returned!)
 const officialBots=[];
 if(env?.QQ_BOT_APP_ID){
  officialBots.push({
   role:'primary',
   appIdMasked:maskAppId222(env.QQ_BOT_APP_ID),
   rawAppId:String(env.QQ_BOT_APP_ID).trim(),
   secretPresent:Boolean(env?.QQ_BOT_SECRET),
   secret:String(env?.QQ_BOT_SECRET||'').trim(),
   webhookPath:'/api/qq-bot/webhook'
  });
 }
 if(env?.QQ_BOT_EXTRA_APPS){
  try{
   const parsed=JSON.parse(env.QQ_BOT_EXTRA_APPS);
   const list=Array.isArray(parsed)?parsed:Object.entries(parsed||{}).map(([appId,v])=>typeof v==='string'?{appId,secret:v}:{appId,...v});
   for(const item of list){
    const aid=String(item?.appId||item?.id||'').trim();
    const sec=String(item?.secret||'').trim();
    if(!aid)continue;
    officialBots.push({
     role:'extra',
     appIdMasked:maskAppId222(aid),
     rawAppId:aid,
     secretPresent:Boolean(sec),
     secret:sec,
     webhookPath:`/api/qq-bot/webhook/${maskAppId222(aid)}`
    });
   }
  }catch{}
 }

 const partnerBots=typeof adminQQBotKeysList222==='function'?await adminQQBotKeysList222(env):[];

 // Optional live connectivity probe (calls Tencent getAppAccessToken, never leaks token)
 const probes=[];
 if(doProbe){
  for(const bot of officialBots){
   if(!bot.secretPresent){
    probes.push({label:`官方 Bot (${bot.appIdMasked})`,ok:false,ms:0,stage:'config',detail:'未配置 QQ_BOT_SECRET'});
    continue;
   }
   const t0=Date.now();
   try{
    const res=await fetch('https://bots.qq.com/app/getAppAccessToken',{
     method:'POST',
     headers:{'Content-Type':'application/json'},
     body:JSON.stringify({appId:bot.rawAppId,clientSecret:bot.secret}),
     signal:AbortSignal.timeout(6000)
    });
    const ms=Math.max(1,Date.now()-t0);
    const body=await res.json().catch(()=>({}));
    const ok=res.ok&&Boolean(body?.access_token);
    probes.push({
     label:`官方 Bot (${bot.appIdMasked})`,
     ok,ms,stage:'token',
     detail:ok?`Token 签发正常 (TTL ${body.expires_in||'—'}s)`:`鉴权异常 HTTP ${res.status}${body?.message?' · '+String(body.message).slice(0,48):''}`
    });
   }catch(err){
    probes.push({label:`官方 Bot (${bot.appIdMasked})`,ok:false,ms:Math.max(1,Date.now()-t0),stage:'network',detail:err?.name==='TimeoutError'?'请求超时 (>6s)':String(err?.message||'网络失败').slice(0,60)});
   }
  }
  const apiProbe=await probeHttpTarget222('QQ 开放平台 API (api.sgroup.qq.com)','https://api.sgroup.qq.com',2,'HEAD');
  probes.push({label:apiProbe.label,ok:apiProbe.ok>0,ms:apiProbe.avgMs||0,stage:'gateway',detail:apiProbe.ok>0?`可达 · HTTP ${apiProbe.status} · 丢包 ${apiProbe.lossPct}%`:apiProbe.error});
 }

 // D1 persistent usage stats
 let usage={
  totalLinks:0,uniqueUsers:0,unionLinks:0,scopedLinks:0,links24h:0,links7d:0,
  activeReceipts:0,activeGroups:0,groupMembers:0,groupActive24h:0,groupActive7d:0,
  activeContexts:0,activeGames:0,groupConfigs:0,browserBound:Boolean(env?.BROWSER)
 };
 if(env?.DB){
  try{
   const [linksRow,rcpRow,grpRow,ctxRow]=await Promise.all([
    env.DB.prepare(`SELECT COUNT(*) AS total, COUNT(DISTINCT user_id) AS users,
      SUM(CASE WHEN qq_id LIKE 'u:%' THEN 1 ELSE 0 END) AS union_cnt,
      SUM(CASE WHEN linked_at>=? THEN 1 ELSE 0 END) AS l24,
      SUM(CASE WHEN linked_at>=? THEN 1 ELSE 0 END) AS l7
      FROM qq_bot_links132`).bind(dayAgo,weekAgo).first().catch(()=>null),
    env.DB.prepare('SELECT COUNT(*) AS active FROM qq_bot_receipts132 WHERE expires_at>?').bind(now).first().catch(()=>null),
    env.DB.prepare(`SELECT COUNT(DISTINCT group_id) AS groups, COUNT(*) AS members,
      SUM(CASE WHEN last_seen_at>=? THEN 1 ELSE 0 END) AS a24,
      SUM(CASE WHEN last_seen_at>=? THEN 1 ELSE 0 END) AS a7
      FROM qq_group_members199`).bind(dayAgo,weekAgo).first().catch(()=>null),
    env.DB.prepare(`SELECT
      SUM(CASE WHEN qq_id NOT LIKE 'aliases222:%' AND qq_id NOT LIKE 'tel222:%' AND qq_id NOT LIKE 'mproom189:%' AND qq_id NOT LIKE 'qq222:%' THEN 1 ELSE 0 END) AS total,
      SUM(CASE WHEN qq_id LIKE 'game:%' AND expires_at>? THEN 1 ELSE 0 END) AS games,
      SUM(CASE WHEN qq_id LIKE 'gcfg:%' THEN 1 ELSE 0 END) AS cfgs
      FROM qq_bot_contexts149`).bind(now).first().catch(()=>null)
   ]);
   usage={
    totalLinks:Number(linksRow?.total)||0,
    uniqueUsers:Number(linksRow?.users)||0,
    unionLinks:Number(linksRow?.union_cnt)||0,
    scopedLinks:Math.max(0,(Number(linksRow?.total)||0)-(Number(linksRow?.union_cnt)||0)),
    links24h:Number(linksRow?.l24)||0,
    links7d:Number(linksRow?.l7)||0,
    activeReceipts:Number(rcpRow?.active)||0,
    activeGroups:Number(grpRow?.groups)||0,
    groupMembers:Number(grpRow?.members)||0,
    groupActive24h:Number(grpRow?.a24)||0,
    groupActive7d:Number(grpRow?.a7)||0,
    activeContexts:Number(ctxRow?.total)||0,
    activeGames:Number(ctxRow?.games)||0,
    groupConfigs:Number(ctxRow?.cfgs)||0,
    browserBound:Boolean(env?.BROWSER)
   };
  }catch{}
 }

 // R2 consumption breakdown across QQ bot prefixes
 const r2Prefixes=await Promise.all([
  sampleR2Prefix222(env?.SOCIAL_IMAGES,'qqbot/',2),
  sampleR2Prefix222(env?.SOCIAL_IMAGES,'qqbot-constants/',2),
  sampleR2Prefix222(env?.SOCIAL_IMAGES,'qqbot-help/',1),
  sampleR2Prefix222(env?.SOCIAL_IMAGES,'qqbot-version/',1)
 ]);
 const r2TotalObjects=r2Prefixes.reduce((a,x)=>a+(x.objects||0),0);
 const r2TotalBytes=r2Prefixes.reduce((a,x)=>a+(x.bytes||0),0);

 const q=store.qqbot;
 const topCommands=[...q.byCmd.entries()].sort((a,b)=>b[1]-a[1]).slice(0,15).map(([cmd,count])=>({cmd,count}));
 const renderTotal=q.rendersTotal;
 const r2TotalLookups=q.r2Hits+q.r2Misses;

 return {
  serverNow:now,
  bots:{
   official:officialBots.map(({rawAppId,secret,...safe})=>safe),
   partner:partnerBots,
   partnerEndpoint:String(env?.PUBLIC_ORIGIN||'https://deepchuni.xyz').replace(/\/$/,'')+'/api/partner/v1/event',
   linksEnabled:String(env?.QQ_BOT_LINKS||'0')==='1',
   browserRenderingBound:Boolean(env?.BROWSER)
  },
  probes,
  usage,
  runtime:{
   isolateTotalCmds:q.totalCmds,
   officialCmds:q.officialCmds,
   partnerCmds:q.partnerCmds,
   failures:q.failures,
   lastEventAt:q.lastEventAt,
   topCommands,
   browserRenders:{
    total:renderTotal,
    ok:q.rendersOk,
    fail:q.rendersFail,
    successRatePct:renderTotal?+((q.rendersOk/renderTotal)*100).toFixed(1):100,
    avgMs:q.rendersOk?Math.round(q.renderSumMs/q.rendersOk):0,
    r2Hits:q.r2Hits,
    r2Misses:q.r2Misses,
    r2HitRatePct:r2TotalLookups?+((q.r2Hits/r2TotalLookups)*100).toFixed(1):null
   }
  },
  storage:{
   totalObjects:r2TotalObjects,
   totalBytes:r2TotalBytes,
   totalMB:+(r2TotalBytes/1048576).toFixed(2),
   prefixes:r2Prefixes
  }
 };
}

export async function adminCloudflareMonitor222(request,env,doProbe=false){
 const now=Date.now();
 const store=getTelemetryStore222();
 const cf=request?.cf||null;

 // 1. D1 Speed Probe (3 sequential lightweight reads) + Table Scale + Source Health
 const d1Times=[];
 let d1Ok=0;
 if(env?.DB){
  for(let i=0;i<3;i++){
   const t0=Date.now();
   try{
    await env.DB.prepare('SELECT 1 AS ok').first();
    d1Times.push(Math.max(1,Date.now()-t0));
    d1Ok++;
   }catch{}
  }
 }
 const d1Probe={
  rounds:3,ok:d1Ok,lossPct:Math.round(((3-d1Ok)/3)*100),
  avgMs:d1Times.length?Math.round(d1Times.reduce((a,b)=>a+b,0)/d1Times.length):null,
  minMs:d1Times.length?Math.min(...d1Times):null,
  maxMs:d1Times.length?Math.max(...d1Times):null
 };

 let dbStats={users:0,sources:0,samples:0,sampleCharts:0,leaderboardCharts:0,snapshots:0,readCache:0,qqLinks:0,feedbacks:0,health:{ready:0,busy:0,reauthorize:0,error:0}};
 if(env?.DB){
  try{
   const [counts,healthRows,socialUsage]=await Promise.all([
    env.DB.prepare(`SELECT
      (SELECT COUNT(*) FROM users) AS u,
      (SELECT COUNT(*) FROM sources) AS s,
      (SELECT COUNT(*) FROM samples) AS smp,
      (SELECT COUNT(*) FROM sample_charts) AS sc,
      (SELECT COUNT(*) FROM leaderboard_charts107) AS lbc,
      (SELECT COUNT(*) FROM source_snapshots) AS snap,
      (SELECT COUNT(*) FROM read_cache99) AS rc,
      (SELECT COUNT(*) FROM qq_bot_links132) AS qql,
      (SELECT COUNT(*) FROM feedbacks) AS fb`).first().catch(()=>null),
    env.DB.prepare('SELECT status, COUNT(*) AS n FROM source_health GROUP BY status').all().catch(()=>({results:[]})),
    env.DB.prepare('SELECT bytes, images FROM social_image_usage100 WHERE id=1').first().catch(()=>null)
   ]);
   const health={ready:0,busy:0,reauthorize:0,error:0};
   for(const r of (healthRows?.results||[]))if(Object.hasOwn(health,r.status))health[r.status]=Number(r.n)||0;
   dbStats={
    users:Number(counts?.u)||0,sources:Number(counts?.s)||0,samples:Number(counts?.smp)||0,
    sampleCharts:Number(counts?.sc)||0,leaderboardCharts:Number(counts?.lbc)||0,
    snapshots:Number(counts?.snap)||0,readCache:Number(counts?.rc)||0,
    qqLinks:Number(counts?.qql)||0,feedbacks:Number(counts?.fb)||0,
    socialBytes:Number(socialUsage?.bytes)||0,socialImages:Number(socialUsage?.images)||0,
    health
   };
  }catch{}
 }

 // 2. R2 Speed Probe (3 lightweight HEAD checks) + Storage Quota Usage
 const r2Times=[];
 let r2Ok=0;
 if(env?.SOCIAL_IMAGES&&typeof env.SOCIAL_IMAGES.head==='function'){
  for(let i=0;i<3;i++){
   const t0=Date.now();
   try{
    await env.SOCIAL_IMAGES.head('statistics/fitted-constants/latest.json.gz');
    r2Times.push(Math.max(1,Date.now()-t0));
    r2Ok++;
   }catch{}
  }
 }
 const r2Probe={
  bound:Boolean(env?.SOCIAL_IMAGES),
  rounds:3,ok:r2Ok,lossPct:env?.SOCIAL_IMAGES?Math.round(((3-r2Ok)/3)*100):0,
  avgMs:r2Times.length?Math.round(r2Times.reduce((a,b)=>a+b,0)/r2Times.length):null,
  minMs:r2Times.length?Math.min(...r2Times):null,
  maxMs:r2Times.length?Math.max(...r2Times):null
 };
 const quotaBytes=Number(env?.SOCIAL_IMAGE_STORAGE_LIMIT_BYTES)||2*1024*1024*1024;
 const r2Prefixes=await Promise.all([
  sampleR2Prefix222(env?.SOCIAL_IMAGES,'social100/',1),
  sampleR2Prefix222(env?.SOCIAL_IMAGES,'public-assets/',1),
  sampleR2Prefix222(env?.SOCIAL_IMAGES,'statistics/',1),
  sampleR2Prefix222(env?.SOCIAL_IMAGES,'qqbot/',1)
 ]);
 const r2SampledBytes=r2Prefixes.reduce((a,x)=>a+(x.bytes||0),0);
 const usedQuotaBytes=Math.max(dbStats.socialBytes||0,r2SampledBytes);
 const quotaPct=+Math.min(100,(usedQuotaBytes/quotaBytes)*100).toFixed(2);

 // 3. Network Connection Speed & Packet/Request Loss Probes (when requested or ?probe=1)
 let networkProbes=[];
 if(doProbe){
  const origin=String(env?.PUBLIC_ORIGIN||'').replace(/\/$/,'');
  const targets=[
   ...(origin&&origin.startsWith('https://')?[['主站边缘 (/healthz)',origin+'/healthz','GET']]:[]),
   ['落雪 LXNS API','https://maimai.lxns.net/api/v0/chunithm/song/list?notes=false','HEAD'],
   ['水鱼 Diving-Fish API','https://www.diving-fish.com/api/chunithmprober/music_data','HEAD'],
   ['腾讯 QQ Bot 网关','https://bots.qq.com','HEAD']
  ];
  networkProbes=await Promise.all(targets.map(([label,u,m])=>probeHttpTarget222(label,u,2,m)));
 }

 // 4. Optional Cloudflare GraphQL Analytics API (if CLOUDFLARE_API_TOKEN secret is configured)
 let cfApi={configured:false,note:'未配置 CLOUDFLARE_API_TOKEN（可选）。配置后可在此同步拉取 Cloudflare 官方全球边缘 24h 请求、缓存命中率与带宽数据；当前已启用 Worker 实时采集与主动探针。'};
 const cfToken=String(env?.CLOUDFLARE_API_TOKEN||'').trim();
 const cfZoneId=String(env?.CLOUDFLARE_ZONE_ID||'').trim();
 if(cfToken&&cfZoneId){
  try{
   const since=new Date(now-86400_000).toISOString().slice(0,10);
   const until=new Date(now+86400_000).toISOString().slice(0,10);
   const gql=`query($zone:String!,$since:Date!,$until:Date!){viewer{zones(filter:{zoneTag:$zone}){httpRequests1dGroups(limit:2,filter:{date_geq:$since,date_leq:$until}){dimensions{date}sum{requests cachedRequests bytes cachedBytes threats responseStatusMap{edgeResponseStatus requests}}}}}}`;
   const r=await fetch('https://api.cloudflare.com/client/v4/graphql',{
    method:'POST',
    headers:{Authorization:'Bearer '+cfToken,'Content-Type':'application/json'},
    body:JSON.stringify({query:gql,variables:{zone:cfZoneId,since,until}}),
    signal:AbortSignal.timeout(6000)
   });
   const d=await r.json().catch(()=>null);
   const groups=d?.data?.viewer?.zones?.[0]?.httpRequests1dGroups||[];
   if(r.ok&&groups.length){
    let requests=0,cachedRequests=0,bytes=0,cachedBytes=0,threats=0,s4xx=0,s5xx=0;
    for(const g of groups){
     const s=g.sum||{};
     requests+=Number(s.requests)||0;cachedRequests+=Number(s.cachedRequests)||0;
     bytes+=Number(s.bytes)||0;cachedBytes+=Number(s.cachedBytes)||0;threats+=Number(s.threats)||0;
     for(const st of (s.responseStatusMap||[])){
      const code=Number(st.edgeResponseStatus)||0,n=Number(st.requests)||0;
      if(code>=400&&code<500)s4xx+=n;else if(code>=500)s5xx+=n;
     }
    }
    cfApi={
     configured:true,ok:true,requests,cachedRequests,
     cacheHitPct:requests?+((cachedRequests/requests)*100).toFixed(1):0,
     bandwidthMB:+(bytes/1048576).toFixed(2),
     cachedBandwidthMB:+(cachedBytes/1048576).toFixed(2),
     threats,status4xx:s4xx,status5xx:s5xx,
     edgeErrorRatePct:requests?+((s5xx/requests)*100).toFixed(3):0
    };
   }else{
    cfApi={configured:true,ok:false,note:'Cloudflare GraphQL 返回异常（请检查 Token 的 Zone Analytics Read 权限与 CLOUDFLARE_ZONE_ID）'};
   }
  }catch(err){
   cfApi={configured:true,ok:false,note:'Cloudflare API 请求失败：'+String(err?.message||'timeout').slice(0,60)};
  }
 }

 // 5. Synthesize Overall Pressure Assessment
 const recentMins=[...store.minutes.values()].slice(-5);
 const recentReq=recentMins.reduce((a,b)=>a+b.total,0);
 const recentErr5=recentMins.reduce((a,b)=>a+b.err5xx,0);
 const recentRpm=+(recentReq/Math.max(1,recentMins.length||1)).toFixed(1);
 const recentErrRate=recentReq?+((recentErr5/recentReq)*100).toFixed(2):0;
 const netLossAvg=networkProbes.length?Math.round(networkProbes.reduce((a,p)=>a+p.lossPct,0)/networkProbes.length):0;
 const reasons=[];
 let score=0;
 if(recentRpm>=300){score+=35;reasons.push(`高频请求 (${recentRpm} RPM)`);}
 else if(recentRpm>=80){score+=15;reasons.push(`中等流量 (${recentRpm} RPM)`);}
 if(recentErrRate>=5){score+=35;reasons.push(`5xx 错误率偏高 (${recentErrRate}%)`);}
 else if(recentErrRate>=1){score+=15;reasons.push(`存在少量 5xx (${recentErrRate}%)`);}
 if((d1Probe.avgMs||0)>=150){score+=20;reasons.push(`D1 响应偏慢 (${d1Probe.avgMs}ms)`);}
 if(d1Probe.lossPct>0){score+=30;reasons.push(`D1 探测失败率 ${d1Probe.lossPct}%`);}
 if(quotaPct>=80){score+=20;reasons.push(`R2 配额使用 ${quotaPct}%`);}
 if(netLossAvg>=25){score+=20;reasons.push(`外部上游探针丢包率 ${netLossAvg}%`);}
 const healthTotal=dbStats.health.ready+dbStats.health.busy+dbStats.health.reauthorize+dbStats.health.error;
 const syncErrPct=healthTotal?+(((dbStats.health.error+dbStats.health.reauthorize)/healthTotal)*100).toFixed(1):0;
 if(!reasons.length)reasons.push('各项指标平稳，Worker / D1 / R2 与边缘连接均处于健康区间');
 const level=score>=50?'high':score>=20?'medium':'low';
 const levelLabel={low:'压力低 · 运行平稳',medium:'中等负载 · 建议关注',high:'高压告警 · 需要排查'}[level];

 return {
  serverNow:now,
  pressure:{level,levelLabel,score:Math.min(100,score),reasons,rpm:recentRpm,errRate5xx:recentErrRate,syncErrPct,netLossAvg},
  edge:{
   runtime:cf?'Cloudflare Workers':'Node.js Standalone / Dev',
   colo:cf?.colo||store.edge.colo||'LOCAL',
   country:cf?.country||store.edge.country||'—',
   httpProtocol:cf?.httpProtocol||store.edge.httpProtocol||'HTTP',
   tlsVersion:cf?.tlsVersion||store.edge.tlsVersion||'—',
   region:cf?.region||store.edge.region||'—',
   publicOrigin:env?.PUBLIC_ORIGIN||'https://deepchuni.xyz'
  },
  d1:{probe:d1Probe,stats:dbStats},
  r2:{probe:r2Probe,usedBytes:usedQuotaBytes,usedMB:+(usedQuotaBytes/1048576).toFixed(2),quotaBytes,quotaMB:+(quotaBytes/1048576).toFixed(0),quotaPct,prefixes:r2Prefixes},
  networkProbes,
  cfApi
 };
}
