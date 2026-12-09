// DeepChuni v223 · Zero-Migration Live Traffic, Persistent QQ Bot Group/Render Analytics & Cloudflare Observability Engine.
// Keeps hot-path overhead <0.1ms in isolate memory and persists lightweight minute/hour rollups to qq_bot_contexts149 (zero D1 migrations!).

const TEL222_MAX_MINUTES=60;
const TEL222_MAX_RECENT=80;
const TEL222_MAX_SAMPLES=40;
const TEL222_CACHE_PREFIX='tel222:m:';
const TEL223_QQ_HOUR_PREFIX='tel222:qqh:';
const TEL223_QQ_TTL_MS=7*86400_000;
const TEL242_SLOT_MS=1800_000;
const TEL242_SLOTS_COUNT=48;
const TEL242_SLOT_KEEP=52;
const TEL242_PSTAT_PREFIX='tel222:pstat:';
const TEL242_PC30_PREFIX='tel222:pc30:';
const TEL242_PC30_META_KEY='tel222:pc30:meta';
const TEL242_PSTAT_TTL_MS=30*86400_000;
const TEL242_PC30_TTL_MS=48*3600_000;
const TEL242_STATUS_SET=new Set(['online','offline','unknown']);
const TEL242_REASON_SET=new Set(['ok','qq_offline','service_not_good','onebot_disconnected','probe_failed','other']);
const TEL242_PC30_META_INIT=new WeakSet();
const TEL242_PC30_INFLIGHT=new Set();
const TEL242_PRUNE_STATE=new WeakMap();

function getPartnerPruneState242(db){
 let st=TEL242_PRUNE_STATE.get(db);
 if(!st){st={pc30Slot:null,pstatHour:null};TEL242_PRUNE_STATE.set(db,st);}
 return st;
}

async function pruneExpiredPartnerTelemetry242(db,now,includePstat=false){
 try{
  await db.prepare(
   "DELETE FROM qq_bot_contexts149 WHERE qq_id >= 'tel222:pc30:' AND qq_id < 'tel222:pc30;' AND qq_id != ? AND expires_at <= ?"
  ).bind(TEL242_PC30_META_KEY,now).run();
  if(includePstat){
   await db.prepare(
    "DELETE FROM qq_bot_contexts149 WHERE qq_id >= 'tel222:pstat:' AND qq_id < 'tel222:pstat;' AND expires_at <= ?"
   ).bind(now).run();
  }
 }catch{}
}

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
    byGroup:new Map(),
    rendersTotal:0,
    rendersOk:0,
    rendersFail:0,
    renderSumMs:0,
    renderMaxMs:0,
    renderSamples:[],
    renderByKind:new Map(),
    r2Hits:0,
    r2Misses:0,
    lastEventAt:0
   }
  };
 }
 return globalThis.__dcTel222;
}

function describeTelRoute223(path){
 const p=String(path||'');
 if(p==='/')return '查分台首页';
 if(p==='/healthz')return '健康检查';
 if(p==='/qq-bot')return 'QQ 机器人绑定页';
 if(p==='/qq-bot/render')return '无头长图渲染页';
 if(p==='/manifest.webmanifest'||p==='/sw.js')return 'PWA 清单与脚本';
 if(p==='/api/catalog/query'||p==='/api/catalog')return '曲库与定数查询';
 if(p==='/api/aliases')return '乐曲别名索引';
 if(p==='/api/pinyin')return '拼音搜索索引';
 if(p==='/api/session'||p==='/api/me')return '登录态校验';
 if(p==='/api/leaderboard'||p.startsWith('/api/leaderboard/'))return '全站排行榜';
 if(p==='/api/community'||p==='/api/samples')return '站内群体统计';
 if(p==='/api/chart/constant-history')return '谱面定数变迁';
 if(p.startsWith('/api/sources/'))return '数据源成绩同步';
 if(p==='/api/qq-bot/webhook')return '官方 QQ 机器人回调';
 if(p==='/api/partner/v1/event')return '合作方 QQ 机器人指令';
 if(p==='/api/partner/v1/status')return '合作方 QQ 状态心跳';
 if(p.startsWith('/api/qq-bot/image/')||p.startsWith('/api/qq-bot/constant-image/')||p.startsWith('/api/qq-bot/help-image/')||p.startsWith('/api/qq-bot/version-image/'))return 'QQ 机器人图片下发';
 if(p.startsWith('/api/qq-bot/'))return 'QQ 机器人接口';
 if(p==='/jacket/:id')return '乐曲曲绘图片';
 if(p==='/theme/:asset')return '主题立绘与素材';
 if(p==='/theme-css/:name')return '主题样式表';
 if(p==='/chunks/:name')return '前端按需脚本分包';
 if(p==='/asset/:name')return '前端静态资源';
 if(p==='/game-art/:kind/:id')return '游戏美术立绘';
 if(p==='/api/mp/rooms/:code')return '多人联机房间';
 if(p==='/api/chart-sheet/:id')return '高清谱面图层';
 if(p==='/u/:handle'||p==='/api/public/:slug')return '公开个人展柜';
 if(p==='/app.js'||p==='/app.css'||p.startsWith('/core'))return '前端核心脚本/样式';
 return '';
}

const QQ223_CMD_LABELS={
 b50:'B50 分表',
 combo:'自定义分表 (b30/b40/n20等)',
 level:'等级/定数分数列表',
 constants:'定数表',
 op:'OP 进度统计',
 category:'分类 OP 统计',
 song:'查歌 / 曲目总览 (cg / 是什么歌)',
 'song-chart':'高清谱面查看 (cf)',
 score:'单曲查分 (c)',
 random:'随机抽曲',
 'version-songs':'版本曲目一览',
 'version-trophy':'版本称号进度',
 bind:'账号绑定',
 unbind:'解绑账号',
 sync:'刷新成绩',
 profile:'个人资料 / 名片',
 help:'指令帮助',
 'guess-lens':'曲绘猜歌',
 'guess-chart':'看谱猜歌',
 'guess-letter':'开字母猜歌',
 'guess-wordle':'猜歌 Wordle',
 'guess-answer':'猜歌作答',
 'guess-end':'结束猜歌',
 rank:'群内排行 / 查排名',
 'group-config':'群聊设置',
 other:'其他指令'
};
function describeQQCmd223(cmd){
 const k=String(cmd||'other').trim();
 return QQ223_CMD_LABELS[k]||k;
}

const QQ223_RENDER_LABELS={
 b50:'B50 分表长图',
 combo:'自定义分表长图',
 level:'等级/定数分数列表',
 constants:'定数表 / 拟合定数表',
 op:'OP 汇总长图',
 category:'分类 OP 长图',
 song:'查歌总览图 (cg)',
 'song-chart':'高清谱面图 (cf)',
 'version-songs':'版本曲目一览',
 'version-trophy':'版本称号进度',
 help:'指令帮助一图流',
 'game-lens':'曲绘猜歌图',
 'game-chartle':'看谱猜歌图',
 other:'其他出图'
};
function describeRenderKind223(kind){
 const k=String(kind||'other').trim();
 return QQ223_RENDER_LABELS[k]||k;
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
 if(p.startsWith('/api/partner/v1/status'))return '/api/partner/v1/status';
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

function emptyQQHourBucket223(hourSlot){
 return {
  h:hourSlot,
  totalCmds:0,
  officialCmds:0,
  partnerCmds:0,
  failures:0,
  byCmd:{},
  byGroup:{},
  renders:{browser:0,ok:0,fail:0,sumMs:0,maxMs:0,r2Hits:0,r2Misses:0,byKind:{},samples:[]}
 };
}

function applyQQDeltaToBucket223(doc,delta){
 if(delta.type==='cmd'){
  doc.totalCmds=(doc.totalCmds||0)+1;
  if(delta.kind==='partner')doc.partnerCmds=(doc.partnerCmds||0)+1;
  else doc.officialCmds=(doc.officialCmds||0)+1;
  if(!delta.ok)doc.failures=(doc.failures||0)+1;
  const cname=String(delta.cmd||'other').slice(0,32);
  if(!doc.byCmd||typeof doc.byCmd!=='object')doc.byCmd={};
  const c=doc.byCmd[cname]||{n:0,ok:0,fail:0,sumMs:0};
  c.n++;
  if(delta.ok)c.ok++;else c.fail++;
  c.sumMs+=Math.max(0,Math.round(Number(delta.ms)||0));
  doc.byCmd[cname]=c;
  const gid=String(delta.groupId||'').trim().slice(0,80);
  if(gid){
   if(!doc.byGroup||typeof doc.byGroup!=='object')doc.byGroup={};
   if(Object.keys(doc.byGroup).length<200||Object.hasOwn(doc.byGroup,gid)){
    const g=doc.byGroup[gid]||{n:0,kind:delta.kind||'official',botId:'',lastAt:0,cmds:{}};
    g.n++;
    if(delta.kind)g.kind=delta.kind;
    if(delta.botId)g.botId=String(delta.botId).slice(0,40);
    g.lastAt=Math.max(Number(g.lastAt)||0,Number(delta.at)||Date.now());
    if(!g.cmds||typeof g.cmds!=='object')g.cmds={};
    g.cmds[cname]=(g.cmds[cname]||0)+1;
    doc.byGroup[gid]=g;
   }
  }
 }else if(delta.type==='render'){
  if(!doc.renders||typeof doc.renders!=='object')doc.renders={browser:0,ok:0,fail:0,sumMs:0,maxMs:0,r2Hits:0,r2Misses:0,byKind:{},samples:[]};
  const r=doc.renders;
  const rkind=String(delta.renderKind||'other').slice(0,32);
  if(!r.byKind||typeof r.byKind!=='object')r.byKind={};
  const rk=r.byKind[rkind]||{n:0,hits:0,sumMs:0};
  if(delta.event==='r2_hit'){
   r.r2Hits=(r.r2Hits||0)+1;
   rk.hits=(rk.hits||0)+1;
   r.byKind[rkind]=rk;
  }else if(delta.event==='r2_miss'){
   r.r2Misses=(r.r2Misses||0)+1;
  }else{
   const ms=Math.max(0,Math.round(Number(delta.ms)||0));
   r.browser=(r.browser||0)+1;
   if(delta.event==='ok'){
    r.ok=(r.ok||0)+1;
    r.sumMs=(r.sumMs||0)+ms;
    r.maxMs=Math.max(Number(r.maxMs)||0,ms);
    if(!Array.isArray(r.samples))r.samples=[];
    if(r.samples.length<60)r.samples.push(ms);
    else r.samples[r.browser%60]=ms;
    rk.n=(rk.n||0)+1;
    rk.sumMs=(rk.sumMs||0)+ms;
    r.byKind[rkind]=rk;
   }else{
    r.fail=(r.fail||0)+1;
   }
  }
 }
}

function enqueueQQPersist223(env,ctx,delta){
 if(!env?.DB)return;
 const hourSlot=Math.floor((Number(delta.at)||Date.now())/3600_000);
 const key=TEL223_QQ_HOUR_PREFIX+hourSlot;
 const prev=globalThis.__dcTelQQQueue223||Promise.resolve();
 const job=prev.catch(()=>{}).then(async()=>{
  try{
   const row=await env.DB.prepare('SELECT spec FROM qq_bot_contexts149 WHERE qq_id=?').bind(key).first();
   let doc=emptyQQHourBucket223(hourSlot);
   if(row?.spec){
    try{const parsed=JSON.parse(row.spec);if(parsed&&typeof parsed==='object')doc={...doc,...parsed};}catch{}
   }
   applyQQDeltaToBucket223(doc,delta);
   const exp=Date.now()+TEL223_QQ_TTL_MS;
   await env.DB.prepare('INSERT INTO qq_bot_contexts149(qq_id,spec,page,total_pages,expires_at) VALUES(?,?,1,1,?) ON CONFLICT(qq_id) DO UPDATE SET spec=excluded.spec,expires_at=excluded.expires_at')
    .bind(key,JSON.stringify(doc),exp).run();
  }catch{}
 });
 globalThis.__dcTelQQQueue223=job;
 if(ctx&&typeof ctx.waitUntil==='function')ctx.waitUntil(job);
}

function partnerStaleThresholdMs242(intervalSec){
 const sec=Math.max(30,Math.min(600,Math.round(Number(intervalSec)||120)));
 return Math.max(300_000,Math.round(sec*2.5*1000));
}

function enqueuePartnerCmd30_242(env,ctx,botId,ok,at){
 if(!env?.DB||!botId)return null;
 const ts=Number(at)||Date.now();
 const slot=Math.floor(ts/TEL242_SLOT_MS);
 const key=TEL242_PC30_PREFIX+botId+':'+slot;
 const failInc=ok?0:1;
 const exp=(slot+1)*TEL242_SLOT_MS+TEL242_PC30_TTL_MS;
 const job=(async()=>{
  try{
   if(!TEL242_PC30_META_INIT.has(env.DB)){
    await env.DB.prepare('INSERT OR IGNORE INTO qq_bot_contexts149(qq_id,spec,page,total_pages,expires_at) VALUES(?,?,1,1,9999999999999)')
     .bind(TEL242_PC30_META_KEY,JSON.stringify({startedAt:ts})).run();
    TEL242_PC30_META_INIT.add(env.DB);
   }
   await env.DB.prepare(
    'INSERT INTO qq_bot_contexts149(qq_id,spec,page,total_pages,expires_at) VALUES(?,?,1,?,?) ON CONFLICT(qq_id) DO UPDATE SET page=qq_bot_contexts149.page+1,total_pages=qq_bot_contexts149.total_pages+excluded.total_pages,expires_at=MAX(qq_bot_contexts149.expires_at,excluded.expires_at)'
   ).bind(key,botId,failInc,exp).run();
   const ps=getPartnerPruneState242(env.DB);
   if(ps.pc30Slot!==slot){
    ps.pc30Slot=slot;
    await pruneExpiredPartnerTelemetry242(env.DB,ts,false);
   }
  }catch{}
 })();
 TEL242_PC30_INFLIGHT.add(job);
 job.finally(()=>TEL242_PC30_INFLIGHT.delete(job));
 if(ctx&&typeof ctx.waitUntil==='function')ctx.waitUntil(job);
 return job;
}

export async function recordPartnerStatus242(env,input){
 if(!env?.DB)throw Object.assign(Error('服务暂不可用'),{status:503});
 const botId=String(input?.botId||'').trim();
 if(!/^[A-Za-z0-9_-]{1,64}$/.test(botId))throw Object.assign(Error('botId 无效'),{status:400});
 const status=String(input?.status||'').trim().toLowerCase();
 if(!TEL242_STATUS_SET.has(status))throw Object.assign(Error('status 须为 online / offline / unknown'),{status:400});
 const rawReason=String(input?.reason||'').trim().toLowerCase().slice(0,32);
 const defaultReason=status==='online'?'ok':(status==='offline'?'qq_offline':'other');
 const reason=rawReason?(TEL242_REASON_SET.has(rawReason)?rawReason:'other'):defaultReason;
 const intervalSec=Math.max(30,Math.min(600,Math.round(Number(input?.intervalSec)||120)));
 const serverNow=(input?.now!=null&&Number.isFinite(Number(input.now))&&Number(input.now)>0)?Math.round(Number(input.now)):Date.now();
 let eventTs=serverNow;
 if(input?.observedAt!=null&&input.observedAt!==''){
  const obs=Number(input.observedAt);
  if(!Number.isFinite(obs)||obs<=0)throw Object.assign(Error('observedAt 无效'),{status:400});
  if(obs<serverNow-10*60_000){
   return {ok:true,botId,accepted:false,ignored:'too_old',serverNow};
  }
  eventTs=Math.min(Math.round(obs),serverNow);
 }
 const key=TEL242_PSTAT_PREFIX+botId;
 for(let attempt=0;attempt<4;attempt++){
  const row=await env.DB.prepare('SELECT spec,page,total_pages FROM qq_bot_contexts149 WHERE qq_id=?').bind(key).first();
  if(!row){
   const curSlot=Math.floor(eventTs/TEL242_SLOT_MS);
   const slotRec={on:0,off:0,unk:0,firstAt:eventTs,lastAt:eventTs};
   if(status==='online')slotRec.on=1;
   else if(status==='offline')slotRec.off=1;
   else slotRec.unk=1;
   if(status!=='online'||reason!=='ok')slotRec.reasons={[reason]:1};
   const doc={
    v:1,
    botId,
    firstSeenAt:eventTs,
    lastEventAt:eventTs,
    lastReceivedAt:serverNow,
    status,
    reason,
    intervalSec,
    slots:{[String(curSlot)]:slotRec}
   };
   const ins=await env.DB.prepare('INSERT OR IGNORE INTO qq_bot_contexts149(qq_id,spec,page,total_pages,expires_at) VALUES(?,?,1,?,?)')
    .bind(key,JSON.stringify(doc),eventTs,serverNow+TEL242_PSTAT_TTL_MS).run();
   if(ins?.meta?.changes===1){
    return {ok:true,botId,accepted:true,status,reason,serverNow};
   }
   continue;
  }
  const curRev=Number(row.page)||0;
  let doc=null;
  try{doc=JSON.parse(row.spec||'{}');}catch{doc={};}
  if(!doc||typeof doc!=='object')doc={};
  const prevEventAt=Number(doc.lastEventAt)||Number(row.total_pages)||0;
  if(prevEventAt>0&&eventTs<prevEventAt){
   return {ok:true,botId,accepted:false,ignored:'out_of_order',status:doc.status||'unknown',reason:doc.reason||'other',serverNow};
  }
  const prevIntervalSec=Number(doc.intervalSec)||120;
  const staleMs=partnerStaleThresholdMs242(prevIntervalSec);
  const curSlot=Math.floor(eventTs/TEL242_SLOT_MS);
  const minKeepSlot=curSlot-TEL242_SLOT_KEEP;
  if(!doc.slots||typeof doc.slots!=='object')doc.slots={};
  if(prevEventAt>0&&eventTs-prevEventAt>staleMs){
   const staleStart=prevEventAt+staleMs;
   const sFrom=Math.max(minKeepSlot,Math.floor(staleStart/TEL242_SLOT_MS));
   const sTo=Math.floor((eventTs-1)/TEL242_SLOT_MS);
   for(let s=sFrom;s<=sTo;s++){
    const sk=String(s);
    const ex=doc.slots[sk]&&typeof doc.slots[sk]==='object'?doc.slots[sk]:{on:0,off:0,unk:0};
    ex.stale=1;
    doc.slots[sk]=ex;
   }
  }
  const sk=String(curSlot);
  const sr=doc.slots[sk]&&typeof doc.slots[sk]==='object'?doc.slots[sk]:{on:0,off:0,unk:0};
  sr.on=Number(sr.on)||0;
  sr.off=Number(sr.off)||0;
  sr.unk=Number(sr.unk)||0;
  if(status==='online')sr.on++;
  else if(status==='offline')sr.off++;
  else sr.unk++;
  if(!sr.firstAt||eventTs<sr.firstAt)sr.firstAt=eventTs;
  sr.lastAt=Math.max(Number(sr.lastAt)||0,eventTs);
  if(status!=='online'||reason!=='ok'){
   if(!sr.reasons||typeof sr.reasons!=='object')sr.reasons={};
   sr.reasons[reason]=(Number(sr.reasons[reason])||0)+1;
  }
  doc.slots[sk]=sr;
  for(const k of Object.keys(doc.slots)){
   if(Number(k)<minKeepSlot)delete doc.slots[k];
  }
  if(!doc.firstSeenAt||eventTs<doc.firstSeenAt)doc.firstSeenAt=eventTs;
  doc.v=1;
  doc.botId=botId;
  doc.lastEventAt=eventTs;
  doc.lastReceivedAt=serverNow;
  doc.status=status;
  doc.reason=reason;
  doc.intervalSec=intervalSec;
  const upd=await env.DB.prepare('UPDATE qq_bot_contexts149 SET spec=?,page=?,total_pages=?,expires_at=? WHERE qq_id=? AND page=?')
   .bind(JSON.stringify(doc),curRev+1,eventTs,serverNow+TEL242_PSTAT_TTL_MS,key,curRev).run();
  if(upd?.meta?.changes===1){
   return {ok:true,botId,accepted:true,status,reason,serverNow};
  }
 }
 throw Object.assign(Error('状态更新繁忙，请稍后重试'),{status:409});
}

function buildPartnerMonitorBot242(bot,doc,pc30BySlot,trackingSinceAt,curSlot,now){
 const intervalSec=Number(doc?.intervalSec)||120;
 const staleMs=partnerStaleThresholdMs242(intervalSec);
 const lastEventAt=Number(doc?.lastEventAt)||0;
 const firstSeenAt=Number(doc?.firstSeenAt)||0;
 const isStaleNow=Boolean(doc&&lastEventAt>0&&(now-lastEventAt)>staleMs);
 const current=doc
  ?{
   status:isStaleNow?'stale':(TEL242_STATUS_SET.has(doc.status)?doc.status:'unknown'),
   reason:isStaleNow?'heartbeat_timeout':(String(doc.reason||'other')),
   lastSeenAt:lastEventAt||null,
   firstSeenAt:firstSeenAt||null,
   intervalSec,
   staleThresholdSec:Math.round(staleMs/1000)
  }
  :{
   status:'unknown',
   reason:'no_data',
   lastSeenAt:null,
   firstSeenAt:null,
   intervalSec:120,
   staleThresholdSec:300
  };
 const ongoingStaleStart=isStaleNow?(lastEventAt+staleMs):Infinity;
 const trackSlot=trackingSinceAt>0?Math.floor(trackingSinceAt/TEL242_SLOT_MS):null;
 const slots=[];
 let totalCalls24h=0,hasAnyCallData=false;
 for(let s=curSlot-(TEL242_SLOTS_COUNT-1);s<=curSlot;s++){
  const startAt=s*TEL242_SLOT_MS;
  const endAt=(s+1)*TEL242_SLOT_MS;
  const isCurrent=s===curSlot;
  const callRec=pc30BySlot?.get(s)||null;
  const callHasData=Boolean(callRec)||(trackSlot!==null&&s>=trackSlot);
  const callPartial=Boolean(trackSlot!==null&&s===trackSlot&&trackingSinceAt>startAt);
  const calls=callHasData?(Number(callRec?.calls)||0):null;
  const callFails=callHasData?(Number(callRec?.fails)||0):0;
  if(callHasData){
   totalCalls24h+=calls;
   hasAnyCallData=true;
  }
  const sr=doc?.slots?.[String(s)]||null;
  const on=Number(sr?.on)||0;
  const off=Number(sr?.off)||0;
  const unk=Number(sr?.unk)||0;
  const total=on+off+unk;
  const effEnd=Math.min(endAt,now);
  const overlapsOngoingStale=Boolean(isStaleNow&&ongoingStaleStart<effEnd&&now>startAt);
  const hasStale=Boolean(sr?.stale)||overlapsOngoingStale;
  const onboardedInSlot=Boolean(firstSeenAt>=startAt&&firstSeenAt<endAt);
  let slotStatus='unknown';
  let pendingTick=false;
  let pendingReason='';
  if(total===0){
   if(isCurrent&&doc&&lastEventAt>0&&!isStaleNow){
    slotStatus=current.status;
    pendingTick=true;
    pendingReason=current.reason;
   }else if(hasStale){
    slotStatus='stale';
   }else{
    slotStatus='unknown';
   }
  }else{
   if(on>0&&off===0&&unk===0&&!hasStale)slotStatus='online';
   else if(on===0&&off>0&&unk===0&&!hasStale)slotStatus='offline';
   else if(on===0&&off===0&&unk>0&&!hasStale)slotStatus='unknown';
   else slotStatus='degraded';
  }
  const reasons={};
  if(sr?.reasons&&typeof sr.reasons==='object'){
   for(const [rk,rv] of Object.entries(sr.reasons)){
    const cnt=Number(rv)||0;
    if(cnt>0)reasons[rk]=cnt;
   }
  }
  slots.push({
   slot:s,
   startAt,
   endAt,
   isCurrent,
   status:slotStatus,
   pendingTick,
   pendingReason,
   onboardedInSlot,
   samples:{on,off,unk},
   hasStale,
   reasons,
   calls,
   callFails,
   callHasData,
   callPartial
  });
 }
 return {
  botId:bot.botId,
  label:bot.label||bot.botId,
  enabled:bot.enabled!==false,
  current,
  totalCalls24h,
  hasAnyCallData,
  slots
 };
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
   // Flush previous completed minute once to qq_bot_contexts149 (at most 1 tiny D1 write/minute!)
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
   desc:describeTelRoute223(normPath),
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

export function recordQQBotTelemetry222(kind,cmdName,ok=true,meta=null){
 try{
  const now=Date.now();
  const q=getTelemetryStore222().qqbot;
  q.totalCmds++;
  if(kind==='partner')q.partnerCmds++;else q.officialCmds++;
  if(!ok)q.failures++;
  const name=String(cmdName||'other').slice(0,32);
  q.byCmd.set(name,(q.byCmd.get(name)||0)+1);
  q.lastEventAt=now;
  const groupId=String(meta?.groupId||'').trim().slice(0,80);
  const botId=String(meta?.botId||'').trim().slice(0,40);
  const ms=Math.max(0,Math.round(Number(meta?.ms)||0));
  if(groupId){
   const g=q.byGroup.get(groupId)||{n:0,kind:kind||'official',botId,lastAt:0,cmds:{}};
   g.n++;
   if(kind)g.kind=kind;
   if(botId)g.botId=botId;
   g.lastAt=now;
   g.cmds[name]=(g.cmds[name]||0)+1;
   q.byGroup.set(groupId,g);
  }
  if(meta?.env?.DB){
   enqueueQQPersist223(meta.env,meta.ctx||null,{type:'cmd',kind:kind||'official',cmd:name,ok:Boolean(ok),groupId,botId,ms,at:now});
   if(kind==='partner'&&botId){
    enqueuePartnerCmd30_242(meta.env,meta.ctx||null,botId,Boolean(ok),now);
   }
  }
 }catch{}
}

export function recordBrowserRenderTelemetry222(event,durationMs=0,meta=null){
 try{
  const now=Date.now();
  const q=getTelemetryStore222().qqbot;
  const rkind=String(meta?.kind||'other').slice(0,32);
  const ms=Math.max(0,Math.round(Number(durationMs)||0));
  if(event==='r2_hit'){
   q.r2Hits++;
   const rk=q.renderByKind.get(rkind)||{n:0,hits:0,sumMs:0};
   rk.hits++;q.renderByKind.set(rkind,rk);
  }else if(event==='r2_miss'){
   q.r2Misses++;
  }else{
   q.rendersTotal++;
   if(event==='ok'){
    q.rendersOk++;
    q.renderSumMs+=ms;
    q.renderMaxMs=Math.max(q.renderMaxMs||0,ms);
    if(q.renderSamples.length<60)q.renderSamples.push(ms);
    else q.renderSamples[q.rendersTotal%60]=ms;
    const rk=q.renderByKind.get(rkind)||{n:0,hits:0,sumMs:0};
    rk.n++;rk.sumMs+=ms;q.renderByKind.set(rkind,rk);
   }else{
    q.rendersFail++;
   }
  }
  if(meta?.env?.DB){
   enqueueQQPersist223(meta.env,meta.ctx||null,{type:'render',event,renderKind:rkind,ms,at:now});
  }
 }catch{}
}

function maskAppId222(id){
 const s=String(id||'').trim();
 if(!s)return '未配置';
 return s.length<=4?s:'****'+s.slice(-4);
}

function formatAdminGroupLabel223(gid){
 const s=String(gid||'').trim();
 if(!s)return '—';
 if(/^\d{5,15}$/.test(s))return '群 '+s;
 if(s.length>18)return s.slice(0,8)+'…'+s.slice(-6);
 return s;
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

 // Build continuous 60-minute series & 24-hour series (explicitly preserving asset in BOTH!)
 const series60m=[];
 let req1h=0,err4_1h=0,err5_1h=0,sumMs1h=0,p95Candidates=[];
 const cat1h={total:0,api:0,page:0,qqbot:0,asset:0,err4xx:0,err5xx:0};
 for(let s=curSlot-59;s<=curSlot;s++){
  const b=mergedBySlot.get(s)||{slot:s,total:0,api:0,page:0,asset:0,qqbot:0,partner:0,ok2xx:0,redir3xx:0,err4xx:0,err5xx:0,sumMs:0,maxMs:0,p50:0,p95:0};
  const qqSum=(b.qqbot||0)+(b.partner||0);
  const assetN=b.asset!=null?Number(b.asset)||0:Math.max(0,(b.total||0)-(b.api||0)-(b.page||0)-qqSum);
  req1h+=b.total;err4_1h+=b.err4xx;err5_1h+=b.err5xx;sumMs1h+=b.sumMs;
  cat1h.total+=b.total;cat1h.api+=b.api||0;cat1h.page+=b.page||0;cat1h.qqbot+=qqSum;cat1h.asset+=assetN;cat1h.err4xx+=b.err4xx||0;cat1h.err5xx+=b.err5xx||0;
  if(b.p95>0)p95Candidates.push(b.p95);
  series60m.push({ts:s*60000,total:b.total,api:b.api||0,page:b.page||0,asset:assetN,qqbot:b.qqbot||0,partner:b.partner||0,err4xx:b.err4xx||0,err5xx:b.err5xx||0,avgMs:b.total?Math.round(b.sumMs/b.total):0,p95:b.p95||0});
 }
 const hourMap=new Map();
 const curHour=Math.floor(now/3600_000);
 for(let h=curHour-23;h<=curHour;h++)hourMap.set(h,{ts:h*3600_000,total:0,api:0,page:0,asset:0,qqbot:0,err4xx:0,err5xx:0,sumMs:0});
 let req24h=0,err4_24h=0,err5_24h=0;
 const cat24h={total:0,api:0,page:0,qqbot:0,asset:0,err4xx:0,err5xx:0};
 for(const b of mergedBySlot.values()){
  const qqSum=(b.qqbot||0)+(b.partner||0);
  const assetN=b.asset!=null?Number(b.asset)||0:Math.max(0,(b.total||0)-(b.api||0)-(b.page||0)-qqSum);
  const h=Math.floor((b.slot*60000)/3600_000);
  const hb=hourMap.get(h);
  if(hb){
   hb.total+=b.total;hb.api+=b.api||0;hb.page+=b.page||0;hb.asset+=assetN;hb.qqbot+=qqSum;
   hb.err4xx+=b.err4xx||0;hb.err5xx+=b.err5xx||0;hb.sumMs+=b.sumMs||0;
  }
  if(b.slot>=curSlot-1440){
   req24h+=b.total;err4_24h+=b.err4xx||0;err5_24h+=b.err5xx||0;
   cat24h.total+=b.total;cat24h.api+=b.api||0;cat24h.page+=b.page||0;cat24h.qqbot+=qqSum;cat24h.asset+=assetN;cat24h.err4xx+=b.err4xx||0;cat24h.err5xx+=b.err5xx||0;
  }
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
   method:r.method,path:r.path,desc:describeTelRoute223(r.path),category:r.category,count:r.count,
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
   businessReq1h:cat1h.api+cat1h.page+cat1h.qqbot,
   businessReq24h:cat24h.api+cat24h.page+cat24h.qqbot,
   isolateTotalRequests:store.totalRequests,
   avgMs1h:req1h?Math.round(sumMs1h/req1h):0,
   p95Ms1h:p95Candidates.length?percentile222(p95Candidates,0.95):0,
   errRate4xx1h:req1h?+((err4_1h/req1h)*100).toFixed(2):0,
   errRate5xx1h:req1h?+((err5_1h/req1h)*100).toFixed(2):0,
   err4_24h,err5_24h
  },
  categories:{h1:cat1h,h24:cat24h},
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

export async function adminQQBotReport222(request,env,doProbe=false,nowOverride=null){
 const now=(nowOverride!=null&&Number.isFinite(Number(nowOverride))&&Number(nowOverride)>0)?Math.round(Number(nowOverride)):Date.now();
 const dayAgo=now-86400_000,weekAgo=now-7*86400_000;
 const curHour=Math.floor(now/3600_000);
 const curSlot30=Math.floor(now/TEL242_SLOT_MS);
 const store=getTelemetryStore222();

 // Wait for any in-flight QQ telemetry flush on this isolate so reports are immediately consistent
 const pendingTel=[];
 if(globalThis.__dcTelQQQueue223)pendingTel.push(globalThis.__dcTelQQQueue223.catch(()=>{}));
 for(const p of TEL242_PC30_INFLIGHT)pendingTel.push(p.catch(()=>{}));
 if(pendingTel.length){
  await Promise.race([Promise.all(pendingTel),new Promise(r=>setTimeout(r,350))]);
 }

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

 // D1 persistent usage stats + per-group directory + 7-day persisted QQ telemetry rollups
 let usage={
  totalLinks:0,uniqueUsers:0,unionLinks:0,scopedLinks:0,partnerLinks:0,officialLinks:0,links24h:0,links7d:0,
  activeReceipts:0,activeGroups:0,groupMembers:0,groupActive24h:0,groupActive7d:0,
  activeContexts:0,activeGames:0,groupConfigs:0,browserBound:Boolean(env?.BROWSER)
 };
 const dbGroupMeta=new Map();
 const persistedHours=[];
 const pstatByBot=new Map();
 const pc30ByBot=new Map();
 let pc30TrackingSince=0;
 if(env?.DB){
  try{
   const ps=getPartnerPruneState242(env.DB);
   if(ps.pstatHour!==curHour){
    ps.pstatHour=curHour;
    await pruneExpiredPartnerTelemetry242(env.DB,now,true);
   }
   const [linksRow,rcpRow,grpRow,ctxRow,grpListRes,cfgGrpRes,qqTelRes,pstatRes,pc30Res]=await Promise.all([
    env.DB.prepare(`SELECT COUNT(*) AS total, COUNT(DISTINCT user_id) AS users,
      SUM(CASE WHEN qq_id LIKE 'u:%' THEN 1 ELSE 0 END) AS union_cnt,
      SUM(CASE WHEN qq_id LIKE 'u:napcat:%' THEN 1 ELSE 0 END) AS partner_cnt,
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
      FROM qq_bot_contexts149`).bind(now).first().catch(()=>null),
    env.DB.prepare('SELECT group_id, COUNT(*) AS members, MAX(last_seen_at) AS last_seen FROM qq_group_members199 GROUP BY group_id ORDER BY last_seen DESC LIMIT 200').all().catch(()=>({results:[]})),
    env.DB.prepare("SELECT qq_id FROM qq_bot_contexts149 WHERE qq_id LIKE 'gcfg:%' LIMIT 200").all().catch(()=>({results:[]})),
    env.DB.prepare("SELECT spec FROM qq_bot_contexts149 WHERE qq_id >= 'tel222:qqh:' AND qq_id < 'tel222:qqh;' AND expires_at>? ORDER BY qq_id DESC LIMIT 170").bind(now).all().catch(()=>({results:[]})),
    env.DB.prepare("SELECT qq_id, spec FROM qq_bot_contexts149 WHERE qq_id >= 'tel222:pstat:' AND qq_id < 'tel222:pstat;' AND expires_at>? LIMIT 100").bind(now).all().catch(()=>({results:[]})),
    env.DB.prepare("SELECT qq_id, spec, page, total_pages FROM qq_bot_contexts149 WHERE qq_id >= 'tel222:pc30:' AND qq_id < 'tel222:pc30;' AND expires_at>? LIMIT 2500").bind(now).all().catch(()=>({results:[]}))
   ]);
   const totalLinks=Number(linksRow?.total)||0;
   const partnerLinks=Number(linksRow?.partner_cnt)||0;
   usage={
    totalLinks,
    uniqueUsers:Number(linksRow?.users)||0,
    unionLinks:Number(linksRow?.union_cnt)||0,
    scopedLinks:Math.max(0,totalLinks-(Number(linksRow?.union_cnt)||0)),
    partnerLinks,
    officialLinks:Math.max(0,totalLinks-partnerLinks),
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
   for(const r of (grpListRes?.results||[])){
    const gid=String(r.group_id||'').trim();
    if(!gid)continue;
    dbGroupMeta.set(gid,{memberCount:Number(r.members)||0,lastSeenAt:Number(r.last_seen)||0});
   }
   for(const r of (cfgGrpRes?.results||[])){
    const gid=String(r.qq_id||'').replace(/^gcfg:/,'').trim();
    if(gid&&!dbGroupMeta.has(gid))dbGroupMeta.set(gid,{memberCount:0,lastSeenAt:0});
   }
   for(const r of (qqTelRes?.results||[])){
    try{
     const doc=JSON.parse(r.spec||'{}');
     if(doc&&Number.isFinite(Number(doc.h)))persistedHours.push(doc);
    }catch{}
   }
   for(const r of (pstatRes?.results||[])){
    const bid=String(r.qq_id||'').slice(TEL242_PSTAT_PREFIX.length).trim();
    if(!bid)continue;
    try{
     const doc=JSON.parse(r.spec||'{}');
     if(doc&&typeof doc==='object')pstatByBot.set(bid,doc);
    }catch{}
   }
   for(const r of (pc30Res?.results||[])){
    const qid=String(r.qq_id||'');
    if(qid===TEL242_PC30_META_KEY){
     try{
      const meta=JSON.parse(r.spec||'{}');
      if(Number.isFinite(Number(meta?.startedAt)))pc30TrackingSince=Number(meta.startedAt);
     }catch{}
     continue;
    }
    const rest=qid.slice(TEL242_PC30_PREFIX.length);
    const idx=rest.lastIndexOf(':');
    if(idx<=0)continue;
    const bid=rest.slice(0,idx),slotNum=Number(rest.slice(idx+1));
    if(!bid||!Number.isFinite(slotNum))continue;
    let m=pc30ByBot.get(bid);
    if(!m){m=new Map();pc30ByBot.set(bid,m);}
    m.set(slotNum,{calls:Math.max(0,Number(r.page)||0),fails:Math.max(0,Number(r.total_pages)||0)});
   }
   if(!pc30TrackingSince){
    pc30TrackingSince=now;
    await env.DB.prepare('INSERT OR IGNORE INTO qq_bot_contexts149(qq_id,spec,page,total_pages,expires_at) VALUES(?,?,1,1,9999999999999)')
     .bind(TEL242_PC30_META_KEY,JSON.stringify({startedAt:now})).run().catch(()=>{});
    TEL242_PC30_META_INIT.add(env.DB);
   }
  }catch{}
 }

 // Aggregate 24h & 7d QQ Bot commands, per-group call frequency, and Browser/R2 render telemetry
 const cmdAgg=new Map();
 const grpAgg=new Map();
 const renderKindAgg=new Map();
 const renderSamples=[];
 let total24h=0,total7d=0,off24h=0,part24h=0,off7d=0,part7d=0,fail24h=0,fail7d=0;
 let br24h=0,br7d=0,brOk24h=0,brOk7d=0,brFail24h=0,brFail7d=0,brSumMs7d=0,brMaxMs7d=0;
 let r2Hits24h=0,r2Hits7d=0,r2Miss7d=0;
 let lastEventAt=store.qqbot.lastEventAt||0;

 const addGroupBase=(gid)=>{
  if(!grpAgg.has(gid)){
   const meta=dbGroupMeta.get(gid)||{memberCount:0,lastSeenAt:0};
   grpAgg.set(gid,{groupId:gid,botKind:'',botId:'',calls24h:0,calls7d:0,memberCount:meta.memberCount,lastActiveAt:meta.lastSeenAt,cmds:{}});
  }
  return grpAgg.get(gid);
 };
 for(const gid of dbGroupMeta.keys())addGroupBase(gid);

 if(persistedHours.length){
  for(const doc of persistedHours){
   const h=Number(doc.h)||0;
   const in24=h>=curHour-23;
   const in7d=h>=curHour-167;
   if(!in7d)continue;
   total7d+=Number(doc.totalCmds)||0;
   off7d+=Number(doc.officialCmds)||0;
   part7d+=Number(doc.partnerCmds)||0;
   fail7d+=Number(doc.failures)||0;
   if(in24){
    total24h+=Number(doc.totalCmds)||0;
    off24h+=Number(doc.officialCmds)||0;
    part24h+=Number(doc.partnerCmds)||0;
    fail24h+=Number(doc.failures)||0;
   }
   for(const [cname,c] of Object.entries(doc.byCmd||{})){
    const cur=cmdAgg.get(cname)||{cmd:cname,count24h:0,count7d:0,ok7d:0,fail7d:0,sumMs7d:0};
    const n=Number(c?.n)||0;
    cur.count7d+=n;
    if(in24)cur.count24h+=n;
    cur.ok7d+=Number(c?.ok)||0;
    cur.fail7d+=Number(c?.fail)||0;
    cur.sumMs7d+=Number(c?.sumMs)||0;
    cmdAgg.set(cname,cur);
   }
   for(const [gid,g] of Object.entries(doc.byGroup||{})){
    const cur=addGroupBase(gid);
    const n=Number(g?.n)||0;
    cur.calls7d+=n;
    if(in24)cur.calls24h+=n;
    if(g?.kind)cur.botKind=g.kind;
    if(g?.botId)cur.botId=g.botId;
    const lat=Number(g?.lastAt)||0;
    if(lat>cur.lastActiveAt)cur.lastActiveAt=lat;
    if(lat>lastEventAt)lastEventAt=lat;
    for(const [cn,cnt] of Object.entries(g?.cmds||{})){
     cur.cmds[cn]=(cur.cmds[cn]||0)+(Number(cnt)||0);
    }
   }
   const r=doc.renders||{};
   br7d+=Number(r.browser)||0;
   brOk7d+=Number(r.ok)||0;
   brFail7d+=Number(r.fail)||0;
   brSumMs7d+=Number(r.sumMs)||0;
   brMaxMs7d=Math.max(brMaxMs7d,Number(r.maxMs)||0);
   r2Hits7d+=Number(r.r2Hits)||0;
   r2Miss7d+=Number(r.r2Misses)||0;
   if(in24){
    br24h+=Number(r.browser)||0;
    brOk24h+=Number(r.ok)||0;
    brFail24h+=Number(r.fail)||0;
    r2Hits24h+=Number(r.r2Hits)||0;
   }
   for(const s of (Array.isArray(r.samples)?r.samples:[])){
    if(Number.isFinite(Number(s))&&Number(s)>0)renderSamples.push(Number(s));
   }
   for(const [rk,rv] of Object.entries(r.byKind||{})){
    const cur=renderKindAgg.get(rk)||{kind:rk,browser7d:0,r2Hits7d:0,sumMs7d:0};
    cur.browser7d+=Number(rv?.n)||0;
    cur.r2Hits7d+=Number(rv?.hits)||0;
    cur.sumMs7d+=Number(rv?.sumMs)||0;
    renderKindAgg.set(rk,cur);
   }
  }
 }else{
  // Fallback to live isolate RAM when D1 has no persisted hourly docs yet (e.g. unit test without D1)
  const q=store.qqbot;
  total24h=total7d=q.totalCmds;
  off24h=off7d=q.officialCmds;
  part24h=part7d=q.partnerCmds;
  fail24h=fail7d=q.failures;
  for(const [cname,cnt] of q.byCmd.entries()){
   cmdAgg.set(cname,{cmd:cname,count24h:cnt,count7d:cnt,ok7d:cnt,fail7d:0,sumMs7d:0});
  }
  for(const [gid,g] of q.byGroup.entries()){
   const cur=addGroupBase(gid);
   cur.calls24h+=g.n;cur.calls7d+=g.n;cur.botKind=g.kind||cur.botKind;cur.botId=g.botId||cur.botId;
   cur.lastActiveAt=Math.max(cur.lastActiveAt,g.lastAt||0);
   for(const [cn,cnt] of Object.entries(g.cmds||{}))cur.cmds[cn]=(cur.cmds[cn]||0)+cnt;
  }
  br24h=br7d=q.rendersTotal;
  brOk24h=brOk7d=q.rendersOk;
  brFail24h=brFail7d=q.rendersFail;
  brSumMs7d=q.renderSumMs;
  brMaxMs7d=q.renderMaxMs||0;
  r2Hits24h=r2Hits7d=q.r2Hits;
  r2Miss7d=q.r2Misses;
  for(const s of (q.renderSamples||[]))if(s>0)renderSamples.push(s);
  for(const [rk,rv] of q.renderByKind.entries()){
   renderKindAgg.set(rk,{kind:rk,browser7d:rv.n||0,r2Hits7d:rv.hits||0,sumMs7d:rv.sumMs||0});
  }
 }

 const groupsList=[...grpAgg.values()]
  .map(g=>{
   const topCmds=Object.entries(g.cmds||{}).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([cmd,n])=>`${cmd}(${n})`);
   return {
    groupId:g.groupId,
    label:formatAdminGroupLabel223(g.groupId),
    botKind:g.botKind||(/^\d{5,15}$/.test(g.groupId)?'partner':'official'),
    botId:g.botId||'',
    calls24h:g.calls24h,
    calls7d:g.calls7d,
    callsPerDay:+(g.calls7d/7).toFixed(1),
    callsPerHour24h:+(g.calls24h/24).toFixed(2),
    memberCount:g.memberCount,
    lastActiveAt:g.lastActiveAt||null,
    topCmds
   };
  })
  .sort((a,b)=>(b.calls7d-a.calls7d)||(b.calls24h-a.calls24h)||(b.memberCount-a.memberCount)||((b.lastActiveAt||0)-(a.lastActiveAt||0)));

 const totalKnownGroups=Math.max(usage.activeGroups,groupsList.length);
 const activeGroups24h=groupsList.filter(g=>g.calls24h>0||(g.lastActiveAt&&g.lastActiveAt>=dayAgo)).length;
 const activeGroups7d=groupsList.filter(g=>g.calls7d>0||(g.lastActiveAt&&g.lastActiveAt>=weekAgo)).length;
 usage.activeGroups=totalKnownGroups;

 const commandsList=[...cmdAgg.values()]
  .sort((a,b)=>(b.count7d-a.count7d)||(b.count24h-a.count24h))
  .slice(0,25)
  .map(c=>({
   cmd:c.cmd,
   label:describeQQCmd223(c.cmd),
   count:c.count7d,
   count24h:c.count24h,
   count7d:c.count7d,
   sharePct7d:total7d?+((c.count7d/total7d)*100).toFixed(1):0,
   okRatePct:(c.ok7d+c.fail7d)?+((c.ok7d/(c.ok7d+c.fail7d))*100).toFixed(1):100,
   avgMs:c.count7d?Math.round(c.sumMs7d/c.count7d):0
  }));

 const renderKindsList=[...renderKindAgg.values()]
  .map(rk=>({
   kind:rk.kind,
   label:describeRenderKind223(rk.kind),
   total7d:rk.browser7d+rk.r2Hits7d,
   browser7d:rk.browser7d,
   r2Hits7d:rk.r2Hits7d,
   avgMs:rk.browser7d?Math.round(rk.sumMs7d/rk.browser7d):0
  }))
  .sort((a,b)=>b.total7d-a.total7d);

 const totalOut24h=br24h+r2Hits24h;
 const totalOut7d=br7d+r2Hits7d;
 const r2TotalLookups=r2Hits7d+r2Miss7d;
 const avgRenderMs=brOk7d?Math.round(brSumMs7d/brOk7d):0;
 const p95RenderMs=renderSamples.length?percentile222(renderSamples,0.95):avgRenderMs;
 const renderSuccessRate=br7d?+((brOk7d/br7d)*100).toFixed(1):100;

 // R2 consumption breakdown across QQ bot prefixes
 const r2Prefixes=await Promise.all([
  sampleR2Prefix222(env?.SOCIAL_IMAGES,'qqbot/',2),
  sampleR2Prefix222(env?.SOCIAL_IMAGES,'qqbot-constants/',2),
  sampleR2Prefix222(env?.SOCIAL_IMAGES,'qqbot-help/',1),
  sampleR2Prefix222(env?.SOCIAL_IMAGES,'qqbot-version/',1)
 ]);
 const r2TotalObjects=r2Prefixes.reduce((a,x)=>a+(x.objects||0),0);
 const r2TotalBytes=r2Prefixes.reduce((a,x)=>a+(x.bytes||0),0);

 const partnerMonitorBots=partnerBots.map(bot=>buildPartnerMonitorBot242(bot,pstatByBot.get(bot.botId)||null,pc30ByBot.get(bot.botId)||null,pc30TrackingSince,curSlot30,now));
 const partnerMonitorByBot=new Map(partnerMonitorBots.map(b=>[b.botId,b]));
 const partnerBotsWithStatus=partnerBots.map(bot=>{
  const m=partnerMonitorByBot.get(bot.botId);
  return {
   ...bot,
   liveStatus:m?{status:m.current.status,reason:m.current.reason,lastSeenAt:m.current.lastSeenAt}:{status:'unknown',reason:'no_data',lastSeenAt:null}
  };
 });

 return {
  serverNow:now,
  bots:{
   official:officialBots.map(({rawAppId,secret,...safe})=>safe),
   partner:partnerBotsWithStatus,
   partnerEndpoint:String(env?.PUBLIC_ORIGIN||'https://deepchuni.xyz').replace(/\/$/,'')+'/api/partner/v1/event',
   partnerStatusEndpoint:String(env?.PUBLIC_ORIGIN||'https://deepchuni.xyz').replace(/\/$/,'')+'/api/partner/v1/status',
   linksEnabled:String(env?.QQ_BOT_LINKS||'0')==='1',
   renderEngine:(typeof isRemoteRenderTrafficEnabled==='function'&&isRemoteRenderTrafficEnabled(env))?'hk-chromium':(env?.BROWSER?'cf-browser':'none'),
   renderServiceConfigured:typeof isRemoteRenderConfigured==='function'&&isRemoteRenderConfigured(env),
   renderTrafficEnabled:typeof isRemoteRenderTrafficEnabled==='function'&&isRemoteRenderTrafficEnabled(env),
   browserRenderingBound:Boolean(env?.BROWSER)
  },
  partnerMonitor:{
   serverNow:now,
   slotMs:TEL242_SLOT_MS,
   slotsCount:TEL242_SLOTS_COUNT,
   trackingSinceAt:pc30TrackingSince||null,
   bots:partnerMonitorBots
  },
  probes,
  usage,
  groups:{
   totalGroups:totalKnownGroups,
   active24h:activeGroups24h,
   active7d:activeGroups7d,
   totalMembers:usage.groupMembers,
   list:groupsList.slice(0,50)
  },
  commands:{
   total24h,
   total7d,
   official24h:off24h,
   partner24h:part24h,
   official7d:off7d,
   partner7d:part7d,
   failures24h:fail24h,
   failures7d:fail7d,
   successRate24h:total24h?+(((total24h-fail24h)/total24h)*100).toFixed(1):100,
   successRate7d:total7d?+(((total7d-fail7d)/total7d)*100).toFixed(1):100,
   list:commandsList
  },
  renders:{
   totalOut24h,
   totalOut7d,
   browser24h:br24h,
   browser7d:br7d,
   ok24h:brOk24h,
   ok7d:brOk7d,
   fail24h:brFail24h,
   fail7d:brFail7d,
   r2Hits24h,
   r2Hits7d,
   r2Misses7d:r2Miss7d,
   r2HitRatePct:r2TotalLookups?+((r2Hits7d/r2TotalLookups)*100).toFixed(1):(totalOut7d?+((r2Hits7d/totalOut7d)*100).toFixed(1):null),
   successRatePct:renderSuccessRate,
   avgMs:avgRenderMs,
   p95Ms:p95RenderMs,
   maxMs:brMaxMs7d,
   byKind:renderKindsList
  },
  runtime:{
   isolateTotalCmds:total7d,
   officialCmds:off7d,
   partnerCmds:part7d,
   failures:fail7d,
   lastEventAt,
   topCommands:commandsList.slice(0,15).map(c=>({cmd:c.cmd,count:c.count7d})),
   browserRenders:{
    total:totalOut7d,
    browserTotal:br7d,
    ok:brOk7d,
    fail:brFail7d,
    successRatePct:renderSuccessRate,
    avgMs:avgRenderMs,
    p95Ms:p95RenderMs,
    maxMs:brMaxMs7d,
    r2Hits:r2Hits7d,
    r2Misses:r2Miss7d,
    r2HitRatePct:r2TotalLookups?+((r2Hits7d/r2TotalLookups)*100).toFixed(1):null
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

 // 2. R2 Speed Probe (3 lightweight HEAD checks) + Storage Quota Usage + R2 Catalog Status
 const r2Times=[];
 let r2Ok=0;
 if(env?.SOCIAL_IMAGES&&typeof env.SOCIAL_IMAGES.head==='function'){
  for(let i=0;i<3;i++){
   const t0=Date.now();
   try{
    await env.SOCIAL_IMAGES.head('catalog-data/manifest.json').catch(()=>env.SOCIAL_IMAGES.head('statistics/fitted-constants/latest.json.gz'));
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
  sampleR2Prefix222(env?.SOCIAL_IMAGES,'catalog-data/',1),
  sampleR2Prefix222(env?.SOCIAL_IMAGES,'social100/',1),
  sampleR2Prefix222(env?.SOCIAL_IMAGES,'public-assets/',1),
  sampleR2Prefix222(env?.SOCIAL_IMAGES,'statistics/',1),
  sampleR2Prefix222(env?.SOCIAL_IMAGES,'qqbot/',1)
 ]);
 const r2SampledBytes=r2Prefixes.reduce((a,x)=>a+(x.bytes||0),0);
 const usedQuotaBytes=Math.max(dbStats.socialBytes||0,r2SampledBytes);
 const quotaPct=+Math.min(100,(usedQuotaBytes/quotaBytes)*100).toFixed(2);
 const r2Catalog=typeof getR2CatalogStatus223==='function'?await getR2CatalogStatus223(env).catch(()=>null):null;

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
  r2Catalog,
  networkProbes,
  cfApi
 };
}
