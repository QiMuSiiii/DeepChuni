'use strict';
// DeepChuni v222 · Admin Operations Monitoring (Traffic, QQ Bot, Cloudflare) & Alias Audit UI.
// Zero inline styles or inline event handlers (strict CSP: script-src 'self'; style-src 'self').

const opsState222={
 trafficWindow:'60m',
 trafficIncludeAssets:true,
 trafficAuto:true,
 trafficTimer:null,
 trafficData:null,
 qqData:null,
 qqRevealedKey:null,
 qqKeyEditMode:null,
 napcatBotId:null,
 napcatActiveSlot:47,
 napcatPinnedSlot:null,
 cfData:null,
 aliasTab:'songs',
 aliasSongQ:'',
 aliasSongLevel:'all',
 aliasSongGenre:'all',
 aliasSongVersion:'all',
 aliasSongStatus:'all',
 aliasSongSize:30,
 aliasSongPage:1,
 aliasCreatorQ:'',
 aliasCreatorRole:'all',
 aliasCreatorSize:30,
 aliasCreatorPage:1,
 aliasFacets:{levels:[],genres:[],versions:[]},
 aliasEditCtx:null,
 aliasSearchTimer:null
};

function stopOpsTimers222(){
 if(opsState222.trafficTimer){clearTimeout(opsState222.trafficTimer);opsState222.trafficTimer=null;}
 if(opsState222.aliasSearchTimer){clearTimeout(opsState222.aliasSearchTimer);opsState222.aliasSearchTimer=null;}
}

function fmtUptime222(sec){
 const s=Math.max(0,Math.floor(Number(sec)||0));
 if(s<60)return s+'秒';
 const m=Math.floor(s/60),h=Math.floor(m/60),d=Math.floor(h/24);
 if(d>0)return d+'天 '+(h%24)+'小时';
 if(h>0)return h+'小时 '+(m%60)+'分';
 return m+'分 '+(s%60)+'秒';
}

function fmtClock222(ts,withDate=false){
 if(!ts)return '—';
 const d=new Date(Number(ts));
 if(withDate)return d.toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
 return d.toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
}

function statusBadge222(code){
 const n=Number(code)||0;
 const cls=n>=500?'s5xx':n>=400?'s4xx':n>=300?'s3xx':'s2xx';
 return '<span class="ops-status-badge222 '+cls+'">'+esc(n||'—')+'</span>';
}

function renderTrafficSvg222(series,mode,includeAssets=true){
 const list=Array.isArray(series)&&series.length?series:[];
 const W=920,H=216,PL=44,PR=16,PT=18,PB=30;
 const cw=W-PL-PR,ch=H-PT-PB;
 const valOf=x=>{
  const apiN=Number(x.api)||0;
  const pageN=Number(x.page)||0;
  const qqN=(Number(x.qqbot)||0)+(Number(x.partner)||0);
  const assetN=x.asset!=null?Number(x.asset)||0:Math.max(0,(Number(x.total)||0)-apiN-pageN-qqN);
  return includeAssets?(apiN+pageN+qqN+assetN):(apiN+pageN+qqN);
 };
 const maxVal=Math.max(4,...list.map(valOf));
 const step=list.length?cw/list.length:cw;
 const barW=Math.max(4,Math.min(28,step*0.72));
 const yOf=v=>PT+ch-(Math.max(0,v)/maxVal)*ch;
 const grids=[0,0.25,0.5,0.75,1].map(f=>{
  const val=Math.round(maxVal*f),y=yOf(val);
  return `<line x1="${PL}" y1="${y.toFixed(1)}" x2="${W-PR}" y2="${y.toFixed(1)}" stroke="#dce3f4" stroke-width="1" stroke-dasharray="3 3"/>`+
   `<text x="${PL-6}" y="${(y+4).toFixed(1)}" text-anchor="end" font-size="10" fill="#79709a">${val}</text>`;
 }).join('');
 const bars=list.map((pt,i)=>{
  const x=PL+i*step+(step-barW)/2;
  const apiN=Number(pt.api)||0;
  const pageN=Number(pt.page)||0;
  const qqN=(Number(pt.qqbot)||0)+(Number(pt.partner)||0);
  const assetN=pt.asset!=null?Number(pt.asset)||0:Math.max(0,(Number(pt.total)||0)-apiN-pageN-qqN);
  const shownAsset=includeAssets?assetN:0;
  const err5=Number(pt.err5xx)||0;
  const shownTotal=apiN+pageN+qqN+shownAsset;
  const hApi=(apiN/maxVal)*ch;
  const hPage=(pageN/maxVal)*ch;
  const hQq=(qqN/maxVal)*ch;
  const hAsset=(shownAsset/maxVal)*ch;
  const hTotal=(shownTotal/maxVal)*ch;
  const yTop=PT+ch-hTotal;
  const tip=fmtClock222(pt.ts,mode==='24h')+' · 总请求 '+(apiN+pageN+qqN+assetN)+'（API '+apiN+' · 页面 '+pageN+' · QQ '+qqN+' · 静态资源 '+assetN+'）'+(err5?' · 5xx '+err5:'')+(pt.avgMs?' · 均耗 '+pt.avgMs+'ms':'');
  let segs='';
  if(shownTotal>0){
   let curY=PT+ch;
   if(hApi>0){const hh=Math.max(1.5,hApi);curY-=hh;segs+=`<rect x="${x.toFixed(1)}" y="${curY.toFixed(1)}" width="${barW.toFixed(1)}" height="${hh.toFixed(1)}" fill="#5b4ef0"><title>${esc(tip)}</title></rect>`;}
   if(hPage>0){const hh=Math.max(1.5,hPage);curY-=hh;segs+=`<rect x="${x.toFixed(1)}" y="${curY.toFixed(1)}" width="${barW.toFixed(1)}" height="${hh.toFixed(1)}" fill="#0ea5e9"><title>${esc(tip)}</title></rect>`;}
   if(hQq>0){const hh=Math.max(1.5,hQq);curY-=hh;segs+=`<rect x="${x.toFixed(1)}" y="${curY.toFixed(1)}" width="${barW.toFixed(1)}" height="${hh.toFixed(1)}" fill="#10b981"><title>${esc(tip)}</title></rect>`;}
   if(hAsset>0){const hh=Math.max(1.5,hAsset);curY-=hh;segs+=`<rect x="${x.toFixed(1)}" y="${curY.toFixed(1)}" width="${barW.toFixed(1)}" height="${hh.toFixed(1)}" rx="1.5" fill="#94a3b8"><title>${esc(tip)}</title></rect>`;}
   if(err5>0){
    const hErr=Math.max(3,(err5/maxVal)*ch);
    segs+=`<rect x="${x.toFixed(1)}" y="${Math.max(PT,yTop-2).toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.min(hTotal+2,hErr).toFixed(1)}" rx="1.5" fill="#e11d48"><title>${esc(tip)}</title></rect>`;
   }
  }
  return segs;
 }).join('');
 const labelEvery=mode==='24h'?3:10;
 const labels=list.map((pt,i)=>{
  if(i%labelEvery!==0&&i!==list.length-1)return '';
  const x=PL+i*step+step/2;
  const d=new Date(Number(pt.ts));
  const txt=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
  return `<text x="${x.toFixed(1)}" y="${H-9}" text-anchor="middle" font-size="10" fill="#64748b">${txt}</text>`;
 }).join('');
 return `<svg class="ops-chart-svg222" viewBox="0 0 ${W} ${H}" role="img" aria-label="实时请求流量趋势图">${grids}${bars}${labels}</svg>`;
}

function renderTrafficPanel222(d){
 const sum=d?.summary||{};
 const act=d?.active||{};
 const edge=d?.edge||{};
 const mode=opsState222.trafficWindow;
 const incAssets=opsState222.trafficIncludeAssets!==false;
 const series=mode==='24h'?(d.series24h||[]):(d.series60m||[]);
 const catWin=(mode==='24h'?d?.categories?.h24:d?.categories?.h1)||{total:0,api:0,page:0,qqbot:0,asset:0};
 const winTotal=Number(catWin.total)||series.reduce((s,x)=>s+(Number(x.total)||0),0);
 const winBiz=(Number(catWin.api)||0)+(Number(catWin.page)||0)+(Number(catWin.qqbot)||0);
 const peak=series.reduce((m,x)=>{
  const v=incAssets?(Number(x.total)||0):((Number(x.api)||0)+(Number(x.page)||0)+(Number(x.qqbot)||0)+(Number(x.partner)||0));
  return Math.max(m,v);
 },0);
 const pctOf=(n,tot)=>tot>0?((n/tot)*100).toFixed(1)+'%':'0.0%';
 const catLabelMap={api:'API 接口',page:'网页访问',qqbot:'官方 QQ Bot',partner:'合作方 QQ Bot',asset:'静态资源/曲绘'};
 const errAccent=(sum.errRate5xx1h||0)>=1?'accent-rose':(sum.errRate4xx1h||0)>=5?'accent-amber':'accent-emerald';
 const kpis=`<div class="stats-grid">
  <article class="stat accent-cyan"><span>实时速率 (RPM)</span><b>${Number(sum.rpm||0).toFixed(1)}</b><small class="stat-sub107">当前分钟 ${Number(sum.currentMinuteRequests||0)} 次 · 峰值 ${peak}/${mode==='24h'?'时':'分'}</small></article>
  <article class="stat"><span>近 1h 业务 / 总请求</span><b>${Number(sum.businessReq1h??winBiz).toLocaleString()}</b><small class="stat-sub107">含静态总计 ${Number(sum.req1h||0).toLocaleString()} · 24h ${Number(sum.req24h||0).toLocaleString()}</small></article>
  <article class="stat accent-violet"><span>平均 / P95 延迟</span><b>${Number(sum.avgMs1h||0)} ms</b><small class="stat-sub107">P95 ${Number(sum.p95Ms1h||0)} ms · 本实例 ${Number(sum.isolateTotalRequests||0).toLocaleString()} 次</small></article>
  <article class="stat ${errAccent}"><span>5xx / 4xx 异常率</span><b>${Number(sum.errRate5xx1h||0).toFixed(2)}%</b><small class="stat-sub107">4xx ${Number(sum.errRate4xx1h||0).toFixed(2)}% · 24h 异常 ${Number(sum.err5_24h||0)} / ${Number(sum.err4_24h||0)}</small></article>
  <article class="stat accent-emerald"><span>在线 / 活跃用户</span><b>${Number(act.users15m||0)}</b><small class="stat-sub107">1h 活跃 ${Number(act.users1h||0)} · 24h ${Number(act.users24h||0)} · 有效会话 ${Number(act.activeSessions||0)}</small></article>
  <article class="stat accent-amber"><span>24h 同步与成长快照</span><b>${Number(act.syncs24h||0)}</b><small class="stat-sub107">新增成长快照 ${Number(act.snapshots24h||0)} 份</small></article>
 </div>`;

 const toolbar=`<div class="ops-bar222">
  <div class="ops-bar-left222">
   <span class="ops-pill222 is-ok">● 节点 ${esc(edge.colo||'LOCAL')} · ${esc(edge.country||'—')} · ${esc(edge.httpProtocol||'HTTP')}</span>
   <span class="ops-pill222">实例运行 ${esc(fmtUptime222(d.uptimeSec))}</span>
   <span class="ops-pill222">刷新于 ${esc(fmtClock222(d.serverNow))}</span>
  </div>
  <div class="ops-bar-right222">
   <button type="button" class="${mode==='60m'?'primary':''}" data-traffic-win="60m">近 60 分钟</button>
   <button type="button" class="${mode==='24h'?'primary':''}" data-traffic-win="24h">近 24 小时</button>
   <button type="button" class="${incAssets?'primary':''}" data-traffic-assets>${incAssets?'含静态资源/曲绘':'仅看业务流量'}</button>
   <button type="button" class="${opsState222.trafficAuto?'primary':''}" data-traffic-auto>${opsState222.trafficAuto?'自动刷新：开 (10s)':'自动刷新：关'}</button>
   <button type="button" data-traffic-refresh>立即刷新</button>
  </div>
 </div>`;

 const catStrip=`<div class="ops-cat-strip223">
  <div class="ops-cat-chip223 is-api"><span>API 接口查询</span><b>${Number(catWin.api||0).toLocaleString()}</b><small>${pctOf(catWin.api||0,winTotal)}</small></div>
  <div class="ops-cat-chip223 is-page"><span>网页访问</span><b>${Number(catWin.page||0).toLocaleString()}</b><small>${pctOf(catWin.page||0,winTotal)}</small></div>
  <div class="ops-cat-chip223 is-qq"><span>QQ 机器人调用</span><b>${Number(catWin.qqbot||0).toLocaleString()}</b><small>${pctOf(catWin.qqbot||0,winTotal)}</small></div>
  <div class="ops-cat-chip223 is-asset"><span>静态资源与曲绘</span><b>${Number(catWin.asset||0).toLocaleString()}</b><small>${pctOf(catWin.asset||0,winTotal)}</small></div>
 </div>`;

 const chartPanel=`<section class="panel ops-chart-panel222">
  <div class="ops-chart-head222">
   <h3>${mode==='24h'?'近 24 小时请求流量分布（按小时）':'近 60 分钟实时请求流量（按分钟）'}${incAssets?'':' · 仅业务请求'}</h3>
   <div class="ops-chart-legend222">
    <span class="ops-leg-dot222 is-api"><i></i>API 接口</span>
    <span class="ops-leg-dot222 is-page"><i></i>网页访问</span>
    <span class="ops-leg-dot222 is-qq"><i></i>QQ 机器人</span>
    ${incAssets?'<span class="ops-leg-dot222 is-asset"><i></i>静态资源 / 曲绘</span>':''}
    <span class="ops-leg-dot222 is-err"><i></i>5xx 异常</span>
   </div>
  </div>
  ${renderTrafficSvg222(series,mode,incAssets)}
  ${catStrip}
  <p class="note">柱状图按 <b>API 接口 + 网页访问 + QQ 机器人 + 静态资源/曲绘（灰蓝段）</b> 堆叠展示；鼠标悬停任意时间柱可查看精确明细，点击上方「含静态资源/曲绘」可一键屏蔽静态图片噪音。</p>
 </section>`;

 const routesHtml=(d.topRoutes||[]).length
  ?table(['路由与功能说明','分类','请求 / 占比','平均 / P95 / 峰值','4xx / 5xx'],(d.topRoutes||[]).map(r=>`<tr>
   <td><div class="ops-mono222"><b>${esc(r.method)}</b> ${esc(r.path)}</div>${r.desc?`<small class="ops-route-desc223">${esc(r.desc)}</small>`:''}</td>
   <td><span class="ops-cat-badge222 is-${esc(r.category||'api')}">${esc(catLabelMap[r.category]||r.category)}</span></td>
   <td class="number"><b>${Number(r.count).toLocaleString()}</b> <small>${Number(r.sharePct||0).toFixed(1)}%</small></td>
   <td class="number">${r.avgMs} / ${r.p95Ms} / ${r.maxMs} ms</td>
   <td class="number">${r.err4xx} / ${r.err5xx}</td>
  </tr>`),'热门路由统计')
  :'<p class="empty">当前实例尚未采集到外部请求记录。</p>';

 const recentHtml=(d.recentRequests||[]).length
  ?table(['时间','方法与路由','状态','耗时','边缘节点'],(d.recentRequests||[]).map(r=>`<tr>
   <td>${esc(fmtClock222(r.ts))}</td>
   <td><div class="ops-mono222"><b>${esc(r.method)}</b> ${esc(r.path)}</div>${r.desc?`<small class="ops-route-desc223">${esc(r.desc)}</small>`:''}</td>
   <td>${statusBadge222(r.status)}</td>
   <td class="number">${Number(r.ms||0)} ms</td>
   <td><small>${esc([r.colo,r.country,r.proto].filter(Boolean).join(' · ')||'LOCAL')}</small></td>
  </tr>`),'最近实时请求流')
  :'<p class="empty">暂无近期请求流记录。</p>';

 $('#content').innerHTML=toolbar+kpis+chartPanel+`<div class="two-columns"><section class="panel"><h3>热门路由 TOP 25</h3>${routesHtml}</section><section class="panel"><h3>实时请求流（最新 40 条）</h3>${recentHtml}</section></div>`;
}

async function trafficView222(ticket=++state.request,forceFresh=false){
 stopOpsTimers222();
 const d=await api('/api/admin/console/traffic','GET',null,{fresh:forceFresh});
 if(ticket!==state.request||state.view!=='traffic')return;
 opsState222.trafficData=d;
 renderTrafficPanel222(d);
 if(opsState222.trafficAuto&&state.view==='traffic'){
  opsState222.trafficTimer=setTimeout(()=>{
   if(state.view==='traffic'&&opsState222.trafficAuto)trafficView222(++state.request,true).catch(()=>{});
  },10000);
 }
}

const NAPCAT_REASON_LABELS242={
 ok:'QQ 已登录',
 qq_offline:'QQ 未登录',
 service_not_good:'NapCat 服务异常',
 onebot_disconnected:'OneBot 断连',
 probe_failed:'状态探测失败',
 heartbeat_timeout:'心跳超时',
 no_data:'未接入状态上报',
 other:'其他异常'
};

function napcatStatusMeta242(status,reason){
 const rLabel=NAPCAT_REASON_LABELS242[reason]||'状态未知';
 if(status==='online')return {cls:'is-ok',label:'在线',detail:rLabel};
 if(status==='offline')return {cls:'is-bad',label:'离线',detail:rLabel};
 if(status==='stale')return {cls:'is-stale',label:'失联',detail:rLabel};
 const isErr=Boolean(reason&&reason!=='no_data'&&reason!=='ok');
 return {cls:isErr?'is-warn':'is-muted',label:'未知',detail:rLabel};
}

function napcatSlotMeta242(slot){
 const st=slot?.status||'unknown';
 if(st==='online')return {cls:'is-ok',label:'在线'};
 if(st==='degraded')return {cls:'is-warn',label:'部分异常'};
 if(st==='offline')return {cls:'is-bad',label:'离线'};
 if(st==='stale')return {cls:'is-stale',label:'失联'};
 const hasErrReason=Boolean((slot?.samples?.unk||0)>0||(slot?.pendingTick&&slot?.pendingReason&&slot.pendingReason!=='no_data'));
 return {cls:hasErrReason?'is-warn':'is-muted',label:'未知'};
}

function fmtNapcatRange242(startAt,endAt,serverNow){
 const s=new Date(Number(startAt)),e=new Date(Number(endAt)),now=new Date(Number(serverNow||Date.now()));
 const hm=d=>String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
 const sameDay=s.getFullYear()===now.getFullYear()&&s.getMonth()===now.getMonth()&&s.getDate()===now.getDate();
 const prefix=sameDay?'':(String(s.getMonth()+1).padStart(2,'0')+'-'+String(s.getDate()).padStart(2,'0')+' ');
 return prefix+hm(s)+'–'+hm(e);
}

function renderNapcatDetailHtml242(bot,slot,serverNow,isPinned){
 if(!bot||!slot)return '<span class="note">悬停柱条或点击色块查看半小时明细</span>';
 const rangeTxt=fmtNapcatRange242(slot.startAt,slot.endAt,serverNow);
 const sm=napcatSlotMeta242(slot);
 const callTxt=!slot.callHasData
  ?'调用量：无数据（统计启用前）'
  :'服务端执行指令 '+Number(slot.calls||0)+' 次'+(slot.callFails>0?'（异常 '+Number(slot.callFails)+'）':'')+(slot.callPartial?' · 本段启用':'');
 const smp=slot.samples||{on:0,off:0,unk:0};
 const total=(smp.on||0)+(smp.off||0)+(smp.unk||0);
 let statusDetail='';
 if(total===0){
  if(slot.pendingTick){
   const pm=napcatStatusMeta242(slot.status,slot.pendingReason);
   statusDetail='当前时段尚无新采样，沿用最近状态（'+pm.detail+'）';
  }else if(slot.status==='stale'){
   statusDetail='已接入监控，该时段无心跳上报';
  }else{
   statusDetail='无状态上报数据';
  }
 }else{
  const counts=[];
  if(smp.on>0)counts.push('在线 '+smp.on);
  if(smp.off>0)counts.push('离线 '+smp.off);
  if(smp.unk>0)counts.push('未知 '+smp.unk);
  const extras=[];
  if(slot.hasStale)extras.push('期间曾心跳静默');
  if(slot.onboardedInSlot)extras.push('本段首次接入');
  const reasonKeys=Object.keys(slot.reasons||{}).filter(k=>k&&k!=='ok');
  if(reasonKeys.length){
   extras.push('原因：'+reasonKeys.map(k=>NAPCAT_REASON_LABELS242[k]||k).join('、'));
  }
  statusDetail='采样 '+total+' 次（'+counts.join(' / ')+'）'+(extras.length?' · '+extras.join(' · '):'');
 }
 return `<div class="napcat-detail-main242">
  <span class="napcat-detail-time242">${esc(rangeTxt)}${slot.isCurrent?' <span class="napcat-tag-cur242">进行中</span>':''}${isPinned?' <span class="napcat-tag-pin242">已锁定</span>':''}</span>
  <span class="napcat-detail-calls242">${esc(callTxt)}</span>
  <span class="ops-pill222 ${sm.cls} napcat-detail-pill242">● ${esc(sm.label)}</span>
  <span class="napcat-detail-status242">${esc(statusDetail)}</span>
 </div>`;
}

function renderNapcatSvg242(bot,activeIdx,serverNow){
 const slots=Array.isArray(bot?.slots)?bot.slots:[];
 const W=920,H=186,PL=40,PR=12,PT=14,BAR_B=106,ST_T=126,ST_H=24;
 const cw=W-PL-PR,ch=BAR_B-PT;
 const n=slots.length||48;
 const step=cw/n;
 const colW=Math.max(8,Math.min(14,step*0.74));
 const rawMax=slots.reduce((m,s)=>s.callHasData?Math.max(m,Number(s.calls)||0):m,0);
 const maxVal=rawMax<=4?4:Math.ceil(rawMax/4)*4;
 const yOf=v=>PT+ch-(Math.max(0,v)/maxVal)*ch;
 const safeActive=Math.max(0,Math.min(n-1,Number(activeIdx)||0));
 const hlX=PL+safeActive*step;

 const defs=`<defs>
  <pattern id="napcatStalePat242" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
   <rect width="6" height="6" fill="#e2e8f0"/>
   <rect width="2.2" height="6" fill="#64748b"/>
  </pattern>
  <pattern id="napcatDegPat242" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
   <rect width="6" height="6" fill="#d97706"/>
   <rect width="1.6" height="6" fill="#fef3c7"/>
  </pattern>
 </defs>`;

 const grids=[0,0.5,1].map(f=>{
  const val=Math.round(maxVal*f),y=yOf(val);
  return `<line x1="${PL}" y1="${y.toFixed(1)}" x2="${W-PR}" y2="${y.toFixed(1)}" stroke="#dce3f4" stroke-width="1" stroke-dasharray="3 3"/>`+
   `<text x="${PL-6}" y="${(y+3.5).toFixed(1)}" text-anchor="end" font-size="10" fill="#79709a">${val}</text>`;
 }).join('');

 const divider=`<line x1="${PL}" y1="116" x2="${W-PR}" y2="116" stroke="#e2e8f4" stroke-width="1"/>`+
  `<text x="${PL-6}" y="${(ST_T+ST_H/2+3.5).toFixed(1)}" text-anchor="end" font-size="10" fill="#79709a">状态</text>`;

 const hlRect=`<rect id="napcatColHl242" class="napcat-col-hl242" x="${hlX.toFixed(2)}" y="8" width="${step.toFixed(2)}" height="148" rx="4"/>`;

 let bars='',blocks='',hits='',labels='';
 for(let i=0;i<slots.length;i++){
  const s=slots[i];
  const x=PL+i*step+(step-colW)/2;
  const hx=PL+i*step;
  if(!s.callHasData){
   bars+=`<line x1="${x.toFixed(1)}" y1="${(BAR_B-1.5).toFixed(1)}" x2="${(x+colW).toFixed(1)}" y2="${(BAR_B-1.5).toFixed(1)}" stroke="#cbd5e1" stroke-width="2" stroke-dasharray="2 2"/>`;
  }else if((Number(s.calls)||0)===0){
   bars+=`<rect x="${x.toFixed(1)}" y="${(BAR_B-1.5).toFixed(1)}" width="${colW.toFixed(1)}" height="1.5" rx="0.75" fill="#cbd5e1"/>`;
  }else{
   const hh=Math.max(3,(Number(s.calls)/maxVal)*ch);
   const y=BAR_B-hh;
   bars+=`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${colW.toFixed(1)}" height="${hh.toFixed(1)}" rx="2.5" fill="#5b4ef0"/>`;
  }
  const st=s.status||'unknown';
  let fill='#eef2f7',stroke='#cbd5e1',sw='0.8',extra='';
  if(st==='online'){
   fill='#059669';stroke='#047857';sw='0.6';
   if(s.pendingTick)extra=' fill-opacity="0.58" stroke-dasharray="2.5 1.5"';
  }else if(st==='degraded'){
   fill='url(#napcatDegPat242)';stroke='#b45309';sw='0.8';
  }else if(st==='offline'){
   fill='#be123c';stroke='#9f1239';sw='0.6';
   if(s.pendingTick)extra=' fill-opacity="0.58" stroke-dasharray="2.5 1.5"';
  }else if(st==='stale'){
   fill='url(#napcatStalePat242)';stroke='#64748b';sw='0.8';
  }else if((s.samples?.unk||0)>0||(s.pendingTick&&s.pendingReason&&s.pendingReason!=='no_data')){
   fill='#cbd5e1';stroke='#b45309';sw='1.2';
   if(s.pendingTick)extra=' stroke-dasharray="2.5 1.5"';
  }
  blocks+=`<rect x="${x.toFixed(1)}" y="${ST_T}" width="${colW.toFixed(1)}" height="${ST_H}" rx="3" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"${extra}/>`;
  const rangeTxt=fmtNapcatRange242(s.startAt,s.endAt,serverNow);
  const sm=napcatSlotMeta242(s);
  const callAria=s.callHasData?(Number(s.calls||0)+'次指令'):'无调用数据';
  hits+=`<rect class="napcat-hit242" data-napcat-slot="${i}" data-napcat-x="${hx.toFixed(2)}" x="${hx.toFixed(2)}" y="8" width="${step.toFixed(2)}" height="148" tabindex="0" role="button" aria-label="${esc(rangeTxt+'，'+callAria+'，状态'+sm.label)}"/>`;
  if(i%6===0||i===slots.length-1){
   const d=new Date(Number(s.startAt));
   const txt=i===slots.length-1?'现在':(String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'));
   labels+=`<text x="${(hx+step/2).toFixed(1)}" y="${H-10}" text-anchor="middle" font-size="10" fill="#64748b">${txt}</text>`;
  }
 }
 return `<svg class="napcat-svg242" viewBox="0 0 ${W} ${H}" role="img" aria-label="最近 24 小时 NapCat 指令调用量与在线状态联动图">${defs}${hlRect}${grids}${divider}${bars}${blocks}${labels}${hits}</svg>`;
}

function getActiveNapcatBot242(d){
 const list=d?.partnerMonitor?.bots||[];
 if(!list.length)return null;
 const found=list.find(b=>b.botId===opsState222.napcatBotId);
 if(found)return found;
 const preferred=list.find(b=>b.current?.lastSeenAt)||list[0];
 opsState222.napcatBotId=preferred.botId;
 return preferred;
}

function updateNapcatSelection242(idx,pin=false){
 const d=opsState222.qqData;
 const bot=getActiveNapcatBot242(d);
 if(!bot||!Array.isArray(bot.slots)||!bot.slots.length)return;
 const safe=Math.max(0,Math.min(bot.slots.length-1,Number(idx)||0));
 opsState222.napcatActiveSlot=safe;
 if(pin)opsState222.napcatPinnedSlot=safe;
 const detailEl=document.getElementById('napcatDetail242');
 if(detailEl){
  detailEl.innerHTML=renderNapcatDetailHtml242(bot,bot.slots[safe],d?.partnerMonitor?.serverNow||d?.serverNow,opsState222.napcatPinnedSlot===safe);
 }
 const hit=document.querySelector(`.napcat-hit242[data-napcat-slot="${safe}"]`);
 const hl=document.getElementById('napcatColHl242');
 if(hit&&hl&&hit.dataset.napcatX)hl.setAttribute('x',hit.dataset.napcatX);
}

function renderNapcatMonitorCard242(d){
 const pm=d?.partnerMonitor;
 const bots=Array.isArray(pm?.bots)?pm.bots:[];
 if(!bots.length){
  return `<section class="panel napcat-panel242"><div class="ops-chart-head222"><h3>NapCat 运行监控（近 24 小时）</h3></div><p class="empty">当前尚未配置合作方 NapCat Bot；在下方创建 API 密钥后即可在此查看在线状态与 24 小时调用趋势。</p></section>`;
 }
 const bot=getActiveNapcatBot242(d);
 const cur=bot.current||{status:'unknown',reason:'no_data',lastSeenAt:null};
 const cm=napcatStatusMeta242(cur.status,cur.reason);
 const activeIdx=Math.max(0,Math.min((bot.slots?.length||1)-1,opsState222.napcatPinnedSlot??opsState222.napcatActiveSlot??((bot.slots?.length||1)-1)));
 opsState222.napcatActiveSlot=activeIdx;
 const selectorHtml=bots.length>1
  ?`<div class="napcat-bot-tabs242" role="tablist" aria-label="选择合作方 Bot">${bots.map(b=>{
    const bm=napcatStatusMeta242(b.current?.status,b.current?.reason);
    const active=b.botId===bot.botId;
    return `<button type="button" class="napcat-bot-tab242${active?' is-active':''}" data-napcat-bot="${esc(b.botId)}" role="tab" aria-selected="${active?'true':'false'}"><i class="napcat-dot242 ${bm.cls}"></i><span>${esc(b.botId)}</span></button>`;
   }).join('')}</div>`
  :`<span class="ops-pill222 ops-mono222">${esc(bot.botId)}${bot.label&&bot.label!==bot.botId?' · '+esc(bot.label):''}</span>`;
 const updatedTxt=cur.lastSeenAt?'最近上报 '+fmtClock222(cur.lastSeenAt,true):'尚未收到状态上报';
 const totalCallsTxt=bot.hasAnyCallData?'24h 指令 '+Number(bot.totalCalls24h||0).toLocaleString()+' 次':'24h 指令 无数据';
 return `<section class="panel napcat-panel242" id="napcatMonitorPanel242">
  <div class="napcat-head242">
   <div class="napcat-head-left242">
    <h3>NapCat 运行监控（近 24 小时 · 半小时）</h3>
    ${selectorHtml}
   </div>
   <div class="napcat-head-right242">
    <span class="ops-pill222 ${cm.cls}">● ${esc(cm.label)}${cm.detail&&cur.status!=='online'?' · '+esc(cm.detail):''}</span>
    <span class="ops-pill222">${esc(totalCallsTxt)}</span>
    <span class="napcat-updated242">${esc(updatedTxt)}</span>
   </div>
  </div>
  <div class="napcat-detail242" id="napcatDetail242" aria-live="polite">${renderNapcatDetailHtml242(bot,bot.slots?.[activeIdx],pm.serverNow||d?.serverNow,opsState222.napcatPinnedSlot===activeIdx)}</div>
  <p class="napcat-mobile-hint242">← 左右滑动查看完整 24 小时 · 点击任意柱列锁定详情</p>
  <div class="napcat-chart-scroll242" id="napcatChartScroll242">${renderNapcatSvg242(bot,activeIdx,pm.serverNow||d?.serverNow)}</div>
  <div class="napcat-foot242">
   <div class="napcat-legend242">
    <span class="napcat-leg242 is-calls"><i></i>指令调用量</span>
    <span class="napcat-leg242 is-ok"><i></i>在线</span>
    <span class="napcat-leg242 is-deg"><i></i>部分异常</span>
    <span class="napcat-leg242 is-bad"><i></i>离线 (QQ未登录)</span>
    <span class="napcat-leg242 is-stale"><i></i>失联 (心跳超时)</span>
    <span class="napcat-leg242 is-unk"><i></i>未知 / 无数据</span>
   </div>
   <p class="note napcat-note242">调用量统计服务端实际进入业务执行的 DeepChuni 指令数（不含未匹配闲聊与重复消息，不代表 QQ 最终投递成功）；无调用不代表离线，无数据不代表正常。</p>
  </div>
 </section>`;
}

function renderQQBotPanel222(d){
 const bots=d?.bots||{official:[],partner:[]};
 const usage=d?.usage||{};
 const rt=d?.runtime||{};
 const grp=d?.groups||{totalGroups:usage.activeGroups||0,active24h:0,active7d:0,totalMembers:usage.groupMembers||0,list:[]};
 const cmds=d?.commands||{total24h:0,total7d:rt.isolateTotalCmds||0,official7d:rt.officialCmds||0,partner7d:rt.partnerCmds||0,failures7d:rt.failures||0,successRate7d:100,list:[]};
 const ren=d?.renders||{totalOut24h:0,totalOut7d:rt.browserRenders?.total||0,browser7d:rt.browserRenders?.browserTotal||0,ok7d:rt.browserRenders?.ok||0,fail7d:rt.browserRenders?.fail||0,r2Hits7d:rt.browserRenders?.r2Hits||0,r2HitRatePct:rt.browserRenders?.r2HitRatePct??null,successRatePct:rt.browserRenders?.successRatePct??100,avgMs:rt.browserRenders?.avgMs||0,p95Ms:rt.browserRenders?.p95Ms||0,maxMs:rt.browserRenders?.maxMs||0,byKind:[]};
 const stg=d?.storage||{prefixes:[]};
 const unionPct=usage.totalLinks?Math.round((usage.unionLinks/usage.totalLinks)*100):0;

 const toolbar=`<div class="ops-bar222">
  <div class="ops-bar-left222">
   <span class="ops-pill222 ${bots.official.length?'is-ok':'is-warn'}">官方 QQ Bot：${bots.official.length} 个</span>
   <span class="ops-pill222 ${bots.partner.length?'is-ok':''}">合作方 NapCat Bot：${bots.partner.length} 个</span>
   <span class="ops-pill222 ${bots.renderServiceConfigured?'is-ok':'is-warn'}">渲染引擎：${bots.renderServiceConfigured?'HK Chromium (常驻)':'未配置'}</span>
   <span class="ops-pill222">外链开关：${bots.linksEnabled?'开启':'关闭'}</span>
  </div>
  <div class="ops-bar-right222">
   <button type="button" class="primary" data-qqbot-probe>⚡ 一键检测连通性与 Token 探活</button>
   <button type="button" data-qqbot-refresh>刷新状态</button>
  </div>
 </div>`;

 const probesHtml=(d.probes||[]).length
  ?`<section class="panel"><h3>实时连通性探活结果</h3><div class="ops-probe-grid222">${(d.probes||[]).map(p=>`<article class="ops-probe-card222 ${p.ok?'is-ok':'is-bad'}"><div class="ops-probe-head222"><b>${esc(p.label)}</b><span class="ops-pill222 ${p.ok?'is-ok':'is-bad'}">${p.ok?'● 正常':'✕ 异常'} · ${Number(p.ms||0)} ms</span></div><small>${esc(p.detail||'')}</small></article>`).join('')}</div></section>`
  :`<section class="panel"><p class="note">点击上方「⚡ 一键检测连通性与 Token 探活」可实时向腾讯开放平台请求鉴权 Token 并测量网关延迟与丢包率（不会暴露任何密钥或 Token）。</p></section>`;

 const kpis=`<div class="stats-grid">
  <article class="stat accent-emerald"><span>绑定用户数（独立 / 会话）</span><b>${Number(usage.uniqueUsers||0).toLocaleString()}</b><small class="stat-sub107">总绑定会话 ${Number(usage.totalLinks||0)}（跨群 ${unionPct}% · NapCat ${Number(usage.partnerLinks||0)}）· 24h +${Number(usage.links24h||0)} / 7d +${Number(usage.links7d||0)}</small></article>
  <article class="stat accent-cyan"><span>已入群聊 / 活跃群</span><b>${Number(grp.totalGroups||0).toLocaleString()}</b><small class="stat-sub107">24h 活跃 ${Number(grp.active24h||0)} 群 · 7d 活跃 ${Number(grp.active7d||0)} 群 · 记录成员 ${Number(grp.totalMembers||0)}</small></article>
  <article class="stat accent-violet"><span>指令调用（24h / 7d）</span><b>${Number(cmds.total24h||0).toLocaleString()}</b><small class="stat-sub107">7d 累计 ${Number(cmds.total7d||0).toLocaleString()}（官方 ${Number(cmds.official7d||0)} · 合作方 ${Number(cmds.partner7d||0)}）· 成功率 ${Number(cmds.successRate7d??100)}%</small></article>
  <article class="stat accent-amber"><span>长图出图与耗时（7d）</span><b>${Number(ren.totalOut7d||0).toLocaleString()}</b><small class="stat-sub107">实时渲染 ${Number(ren.browser7d||0)}（均 ${Number(ren.avgMs||0)}ms · P95 ${Number(ren.p95Ms||0)}ms）· R2 命中 ${Number(ren.r2Hits7d||0)}${ren.r2HitRatePct!=null?' ('+ren.r2HitRatePct+'%)':''}</small></article>
  <article class="stat"><span>进行中猜歌 / 防重回执</span><b>${Number(usage.activeGames||0)}</b><small class="stat-sub107">有效回执 ${Number(usage.activeReceipts||0)} · 上下文 ${Number(usage.activeContexts||0)} · 群配置 ${Number(usage.groupConfigs||0)}</small></article>
  <article class="stat"><span>R2 机器人缓存消耗</span><b>${Number(stg.totalMB||0).toFixed(2)} MB</b><small class="stat-sub107">共 ${Number(stg.totalObjects||0).toLocaleString()} 个缓存图片对象</small></article>
 </div>`;

 const officialTable=bots.official.length
  ?table(['角色','AppID（已脱敏）','Secret 状态','Webhook 路由'],bots.official.map(b=>`<tr>
   <td><span class="badge">${b.role==='primary'?'主 Bot':'扩展 Bot'}</span></td>
   <td class="ops-mono222">${esc(b.appIdMasked)}</td>
   <td><span class="ops-pill222 ${b.secretPresent?'is-ok':'is-bad'}">${b.secretPresent?'已配置':'缺失'}</span></td>
   <td class="ops-mono222">${esc(b.webhookPath)}</td>
  </tr>`),'官方 QQ 机器人配置')
  :'<p class="empty">当前环境尚未配置 QQ_BOT_APP_ID。</p>';

 const endpointUrl=bots.partnerEndpoint||(location.origin+'/api/partner/v1/event');
 const revealedHtml=opsState222.qqRevealedKey
  ?`<div class="qq-key-result222">
     <div><b>${esc(opsState222.qqRevealedKey.title||'API 密钥明文')}</b> · Bot ID：<code>${esc(opsState222.qqRevealedKey.botId)}</code></div>
     <code>${esc(opsState222.qqRevealedKey.token)}</code>
     <div class="action-strip">
      <button type="button" class="primary" data-qqkey-copy-revealed>📋 复制完整密钥</button>
      <button type="button" data-qqkey-copy-header>复制请求头示例</button>
      <button type="button" data-qqkey-hide-revealed>隐藏明文</button>
     </div>
    </div>`
  :'';

 const partnerTable=bots.partner.length
  ?table(['Bot ID / 备注','来源','API 密钥','授权范围','状态 / 调用','操作'],bots.partner.map(b=>{
   const grpTxt=Array.isArray(b.allowGroups)&&b.allowGroups.length?b.allowGroups.join(', '):'不限群';
   const lm=napcatStatusMeta242(b.liveStatus?.status||'unknown',b.liveStatus?.reason||'no_data');
   return `<tr>
    <td><b class="ops-mono222">${esc(b.botId)}</b><small>${esc(b.label||b.botId)}</small></td>
    <td><span class="ops-pill222 ${b.source==='env'?'is-warn':'is-ok'}">${b.source==='env'?'环境变量 (现有)':'后台创建'}</span>${b.hasOverride?'<small>已覆写规则</small>':''}</td>
    <td><div class="qq-key-box222"><code class="qq-key-code222">${esc(b.tokenMasked||'****')}</code><button type="button" data-qqkey-reveal="${esc(b.botId)}">👁 查看</button><button type="button" data-qqkey-copy="${esc(b.botId)}">📋 复制</button></div></td>
    <td><small>群白名单：<b>${esc(grpTxt)}</b></small><small>私聊：${b.allowPrivate!==false?'允许':'禁止'}</small></td>
    <td><div class="napcat-key-badges242"><span class="ops-pill222 ${b.enabled?'is-ok':'is-bad'}">${b.enabled?'已启用':'已停用'}</span><span class="ops-pill222 ${lm.cls}" title="${esc(lm.detail)}">● ${esc(lm.label)}</span></div><small>${b.liveStatus?.lastSeenAt?'上报 '+esc(fmtClock222(b.liveStatus.lastSeenAt,true))+' · ':''}本实例调用 ${Number(b.calls||0)} 次</small></td>
    <td class="alias-cell-actions222"><div class="row-actions">
     <button type="button" data-qqkey-edit="${esc(b.botId)}">编辑</button>
     <button type="button" data-qqkey-toggle="${esc(b.botId)}" data-next-en="${b.enabled?'0':'1'}">${b.enabled?'停用':'启用'}</button>
     ${b.source==='admin'?`<button type="button" data-qqkey-rotate="${esc(b.botId)}">轮换</button>`:''}
     ${b.source==='admin'||b.hasOverride?`<button type="button" class="danger" data-qqkey-del="${esc(b.botId)}" data-src="${esc(b.source)}">${b.source==='env'?'还原默认':'删除'}</button>`:''}
    </div></td>
   </tr>`;
  }),'QQ 机器人 API 密钥列表')
  :'<p class="note">当前暂无已配置的合作方 QQ 机器人 API 密钥，点击上方「＋ 创建新的 API 密钥」即可立即签发。</p>';

 const partnerSection=`<section class="panel">
  <div class="ops-chart-head222">
   <h3>QQ 机器人授权 API 密钥管理（Partner / NapCat / OneBot）</h3>
   <div class="ops-bar-right222">
    <button type="button" data-qqkey-copy-endpoint="${esc(endpointUrl)}">复制接口地址</button>
    <button type="button" class="primary" data-qqkey-create>＋ 创建新的 API 密钥</button>
   </div>
  </div>
  <p class="note">接入端点：<code class="qq-key-code222">${esc(endpointUrl)}</code> · 鉴权方式：<code>Authorization: Bearer &lt;API Key&gt;</code>（或 <code>X-Partner-Token</code>）。下方已自动显示现有环境变量密钥与全部后台签发密钥。</p>
  ${revealedHtml}
  ${partnerTable}
 </section>`;

 const groupsTable=(grp.list||[]).length
  ?table(['群聊标识 / 接入来源','24h 调用','7d 调用','频率（日均 / 时均）','群内成员','高频指令','最近活跃'],(grp.list||[]).map(g=>`<tr>
   <td><b class="ops-mono222">${esc(g.label||g.groupId)}</b><small>${g.botKind==='partner'?'合作方 NapCat':'官方 QQ Bot'}${g.botId?' · '+esc(g.botId):''}</small></td>
   <td class="number"><b>${Number(g.calls24h||0).toLocaleString()}</b></td>
   <td class="number"><b>${Number(g.calls7d||0).toLocaleString()}</b></td>
   <td class="number">${Number(g.callsPerDay||0).toFixed(1)}/天 <small>${Number(g.callsPerHour24h||0).toFixed(2)}/时</small></td>
   <td class="number">${Number(g.memberCount||0)}</td>
   <td><small class="ops-mono222">${esc((g.topCmds||[]).join(', ')||'—')}</small></td>
   <td><small>${g.lastActiveAt?esc(fmtClock222(g.lastActiveAt,true)):'—'}</small></td>
  </tr>`),'QQ 群聊调用统计与频率')
  :'<p class="empty">近 7 天暂无持久化的群聊调用记录（新指令调用将自动按小时写入 D1 统计）。</p>';

 const cmdRows=cmds.list&&cmds.list.length?cmds.list:(rt.topCommands||[]).map(c=>({cmd:c.cmd,label:c.cmd,count24h:c.count,count7d:c.count,sharePct7d:0,okRatePct:100,avgMs:0}));
 const maxCmd=Math.max(1,...cmdRows.map(c=>Number(c.count7d||c.count)||0));
 const cmdTable=cmdRows.length
  ?table(['指令名称与说明','24h 调用','7d 调用 / 占比','成功率 / 均耗','分布占比'],cmdRows.map(c=>`<tr>
   <td><b>${esc(c.cmd)}</b>${c.label&&c.label!==c.cmd?`<small class="ops-route-desc223">${esc(c.label)}</small>`:''}</td>
   <td class="number">${Number(c.count24h||0).toLocaleString()}</td>
   <td class="number"><b>${Number(c.count7d||c.count||0).toLocaleString()}</b> <small>${Number(c.sharePct7d||0).toFixed(1)}%</small></td>
   <td class="number">${Number(c.okRatePct??100).toFixed(1)}% <small>${Number(c.avgMs||0)} ms</small></td>
   <td><progress class="ops-cmd-bar222" max="${maxCmd}" value="${Number(c.count7d||c.count)||0}"></progress></td>
  </tr>`),'QQ 机器人全量指令统计与分布')
  :'<p class="empty">近 7 天暂无持久化指令调用记录。</p>';

 const renderKindTable=(ren.byKind||[]).length
  ?table(['长图类型','7d 总出图','实时渲染','R2 缓存命中','平均耗时'],(ren.byKind||[]).map(k=>`<tr>
   <td><b>${esc(k.label||k.kind)}</b> <small class="ops-mono222">${esc(k.kind)}</small></td>
   <td class="number"><b>${Number(k.total7d||0).toLocaleString()}</b></td>
   <td class="number">${Number(k.browser7d||0).toLocaleString()}</td>
   <td class="number">${Number(k.r2Hits7d||0).toLocaleString()}</td>
   <td class="number">${k.avgMs?k.avgMs+' ms':'R2 直出'}</td>
  </tr>`),'长图渲染分类型统计')
  :'<p class="note">近 7 天暂无新的长图渲染记录；当机器人生成 B50 / 定数表 / 查歌图或命中 R2 缓存时会自动持久化统计到 D1（不再因 Worker 实例切换归零）。</p>';

 const r2Table=table(['缓存前缀','对象数量','存储消耗 (MB)','扫描状态'],(stg.prefixes||[]).map(p=>`<tr>
  <td class="ops-mono222">${esc(p.prefix)}</td>
  <td class="number">${Number(p.objects||0).toLocaleString()}</td>
  <td class="number"><b>${Number(p.mb||0).toFixed(2)} MB</b></td>
  <td>${p.supported?(p.truncated?'<span class="badge">前 2000 采样</span>':'<span class="ops-pill222 is-ok">完整统计</span>'):'<span class="ops-pill222 is-warn">'+(esc(p.error||'R2 未绑定'))+'</span>'}</td>
 </tr>`),'QQ 机器人 R2 缓存分项');

 const napcatMonitorHtml=renderNapcatMonitorCard242(d);
 $('#content').innerHTML=`<div class="ops-stack222">${toolbar}${probesHtml}${kpis}${napcatMonitorHtml}<section class="panel"><h3>群聊调用次数与频率统计（已入群 ${Number(grp.totalGroups||0)} · 24h / 7d 跨实例持久化）</h3>${groupsTable}</section><section class="panel"><h3>全量指令调用统计与分布（24h / 7d 跨实例持久化）</h3>${cmdTable}</section>${partnerSection}<div class="two-columns"><section class="panel"><h3>长图渲染与耗时明细（7d · 均耗 ${Number(ren.avgMs||0)} ms · 峰值 ${Number(ren.maxMs||0)} ms）</h3>${renderKindTable}</section><section class="panel"><h3>R2 缓存与存储消耗明细</h3>${r2Table}</section></div><section class="panel"><h3>官方 QQ 机器人实例</h3>${officialTable}</section></div>`;
 const scroller=document.getElementById('napcatChartScroll242');
 if(scroller&&scroller.scrollWidth>scroller.clientWidth){
  scroller.scrollLeft=scroller.scrollWidth;
 }
}

async function qqbotView222(ticket=++state.request,doProbe=false){
 const d=doProbe
  ?await api('/api/admin/console/qqbot/probe','POST',{})
  :await api('/api/admin/console/qqbot','GET',null,{fresh:true});
 if(ticket!==state.request||state.view!=='qqbot')return;
 opsState222.qqData=d;
 renderQQBotPanel222(d);
 if(doProbe)status('QQ 机器人连通性探活已完成');
}

function renderCloudflarePanel222(d){
 const pr=d?.pressure||{level:'low',levelLabel:'运行平稳',score:0,reasons:[]};
 const edge=d?.edge||{};
 const d1=d?.d1||{probe:{},stats:{health:{}}};
 const r2=d?.r2||{probe:{},prefixes:[]};
 const net=d?.networkProbes||[];
 const cfApi=d?.cfApi||{configured:false};

 const banner=`<section class="cf-pressure-banner222 is-${esc(pr.level||'low')}">
  <div class="cf-pressure-main222">
   <small class="eyebrow">CLOUDFLARE PRESSURE &amp; HEALTH VERDICT</small>
   <h2>${esc(pr.levelLabel||'运行平稳')}</h2>
   <div class="ops-mini-meta222">
    <span class="ops-pill222">实时 RPM：${Number(pr.rpm||0).toFixed(1)}</span>
    <span class="ops-pill222 ${pr.errRate5xx>=1?'is-bad':'is-ok'}">5xx 错误率：${Number(pr.errRate5xx||0).toFixed(2)}%</span>
    <span class="ops-pill222 ${pr.netLossAvg>0?'is-warn':'is-ok'}">上游平均丢包：${Number(pr.netLossAvg||0)}%</span>
    <span class="ops-pill222 ${pr.syncErrPct>=15?'is-warn':'is-ok'}">数据源异常比：${Number(pr.syncErrPct||0)}%</span>
   </div>
   <div class="cf-pressure-reasons222">${(pr.reasons||[]).map(r=>`<span class="cf-reason-chip222">${esc(r)}</span>`).join('')}</div>
  </div>
  <div class="cf-pressure-score222">
   <b>${Number(pr.score||0)} / 100</b>
   <small>综合压力指数</small>
   <div class="action-strip">
    <button type="button" class="primary" data-cf-probe>📡 探测速度与丢包率</button>
    <button type="button" data-cf-refresh>刷新</button>
   </div>
  </div>
 </section>`;

 const edgeCard=`<section class="panel">
  <h3>边缘节点与运行环境 (request.cf)</h3>
  <dl class="info-list">
   <dt>运行时</dt><dd><b>${esc(edge.runtime||'—')}</b></dd>
   <dt>边缘机房</dt><dd>${esc(edge.colo||'LOCAL')}（${esc(edge.country||'—')}${edge.region?' · '+esc(edge.region):''}）</dd>
   <dt>传输协议</dt><dd>${esc(edge.httpProtocol||'HTTP')} / ${esc(edge.tlsVersion||'—')}</dd>
   <dt>站点源站</dt><dd class="ops-mono222">${esc(edge.publicOrigin||'—')}</dd>
   <dt>检测时间</dt><dd>${esc(fmtClock222(d.serverNow))}</dd>
  </dl>
 </section>`;

 const h=d1.stats?.health||{};
 const d1Card=`<section class="panel">
  <h3>D1 数据库速度与表规模</h3>
  <div class="ops-mini-meta222">
   <span class="ops-pill222 ${d1.probe?.lossPct>0?'is-bad':'is-ok'}">3 轮探针丢包：${Number(d1.probe?.lossPct||0)}%</span>
   <span class="ops-pill222">平均延迟：${d1.probe?.avgMs!=null?d1.probe.avgMs+' ms':'—'}</span>
   <span class="ops-pill222">区间：${d1.probe?.minMs!=null?d1.probe.minMs+'–'+d1.probe.maxMs+' ms':'—'}</span>
  </div>
  <dl class="info-list">
   <dt>核心业务表</dt><dd>用户 ${Number(d1.stats?.users||0)} · 源 ${Number(d1.stats?.sources||0)} · 样本 ${Number(d1.stats?.samples||0)}</dd>
   <dt>统计大表</dt><dd>样本谱面 ${Number(d1.stats?.sampleCharts||0).toLocaleString()} · 榜单谱面 ${Number(d1.stats?.leaderboardCharts||0).toLocaleString()}</dd>
   <dt>成长与缓存</dt><dd>快照 ${Number(d1.stats?.snapshots||0).toLocaleString()} · read_cache99 ${Number(d1.stats?.readCache||0).toLocaleString()} · QQ 绑定 ${Number(d1.stats?.qqLinks||0)}</dd>
   <dt>源同步健康</dt><dd>正常 ${Number(h.ready||0)} · 繁忙 ${Number(h.busy||0)} · 需重授权 ${Number(h.reauthorize||0)} · 错误 ${Number(h.error||0)}</dd>
  </dl>
 </section>`;

 const r2Card=`<section class="panel">
  <h3>R2 存储响应速度与配额压力</h3>
  <div class="ops-mini-meta222">
   <span class="ops-pill222 ${r2.probe?.bound?'is-ok':'is-warn'}">${r2.probe?.bound?'R2 已绑定':'R2 未绑定'}</span>
   <span class="ops-pill222">HEAD 均耗：${r2.probe?.avgMs!=null?r2.probe.avgMs+' ms':'—'}</span>
   <span class="ops-pill222 ${r2.probe?.lossPct>0?'is-bad':'is-ok'}">失败率：${Number(r2.probe?.lossPct||0)}%</span>
  </div>
  <progress class="ops-quota-bar222" max="100" value="${Math.min(100,Number(r2.quotaPct)||0)}"></progress>
  <p class="note">已用约 <b>${Number(r2.usedMB||0).toFixed(2)} MB</b> / 配额 ${Number(r2.quotaMB||2048)} MB（占比 <b>${Number(r2.quotaPct||0).toFixed(2)}%</b>）</p>
  ${table(['存储目录','抽样对象','占用体积'],(r2.prefixes||[]).map(p=>`<tr><td class="ops-mono222">${esc(p.prefix)}</td><td class="number">${Number(p.objects||0).toLocaleString()}</td><td class="number">${Number(p.mb||0).toFixed(2)} MB</td></tr>`),'R2 存储目录占比')}
 </section>`;

 const cfApiCard=`<section class="panel">
  <h3>Cloudflare 官方边缘分析 (GraphQL API)</h3>
  ${cfApi.configured&&cfApi.ok
   ?`<dl class="info-list">
     <dt>近 24h 总请求</dt><dd><b>${Number(cfApi.requests||0).toLocaleString()}</b>（边缘缓存命中 <b>${Number(cfApi.cacheHitPct||0).toFixed(1)}%</b>）</dd>
     <dt>边缘总带宽</dt><dd>${Number(cfApi.bandwidthMB||0).toFixed(2)} MB（缓存节省 ${Number(cfApi.cachedBandwidthMB||0).toFixed(2)} MB）</dd>
     <dt>安全拦截</dt><dd>${Number(cfApi.threats||0).toLocaleString()} 次威胁拦截</dd>
     <dt>边缘状态分布</dt><dd>4xx：${Number(cfApi.status4xx||0).toLocaleString()} · 5xx：${Number(cfApi.status5xx||0).toLocaleString()}（${Number(cfApi.edgeErrorRatePct||0).toFixed(3)}%）</dd>
    </dl>`
   :`<p class="notice">${esc(cfApi.note||'未配置 Cloudflare Analytics Token。')}</p>
     <p class="note">如需同步 Cloudflare 控制台的全球 CDN 缓存命中率与带宽统计，可在 Cloudflare Workers 环境变量中补充只读权限的 <code>CLOUDFLARE_API_TOKEN</code>（Zone Analytics: Read）与 <code>CLOUDFLARE_ZONE_ID</code>。</p>`}
 </section>`;

 const netSection=`<section class="panel">
  <h3>多目标连接速度与丢包率主动探针</h3>
  ${net.length
   ?table(['探测目标','轮次','丢包率','平均延迟','最小 / 最大','HTTP 状态 / 诊断'],net.map(p=>`<tr>
     <td><b>${esc(p.label)}</b><small class="ops-mono222">${esc(p.url)}</small></td>
     <td class="number">${p.ok} / ${p.rounds}</td>
     <td><span class="ops-pill222 ${p.lossPct===0?'is-ok':p.lossPct<50?'is-warn':'is-bad'}">${Number(p.lossPct||0)}%</span></td>
     <td class="number"><b>${p.avgMs!=null?p.avgMs+' ms':'超时'}</b></td>
     <td class="number">${p.minMs!=null?p.minMs+' / '+p.maxMs+' ms':'—'}</td>
     <td>${p.status?statusBadge222(p.status):''} <small>${esc(p.error||'连接顺畅')}</small></td>
    </tr>`),'网络速度与丢包率探针')
   :'<p class="note">点击上方「📡 探测速度与丢包率」按钮，将实时对主站边缘 <code>/healthz</code>、落雪 LXNS API、水鱼 Diving-Fish API 与腾讯 QQ Bot 网关执行多轮探测，测算实时连接耗时与丢包率。</p>'}
 </section>`;

 const r2Cat=d?.r2Catalog||null;
 const r2CatalogCard=`<section class="panel">
  <div class="ops-chart-head222">
   <h3>R2 曲库数据热更新（catalog-data/）</h3>
   <button type="button" class="primary" data-r2-catalog-reload>↻ 立即从 R2 热重载曲库</button>
  </div>
  <dl class="info-list">
   <dt>当前来源</dt><dd><span class="ops-pill222 ${r2Cat?.source==='r2'?'is-ok':'is-warn'}">${r2Cat?.source==='r2'?'R2 热加载已激活':'内置打包兜底'}</span></dd>
   <dt>数据修订号</dt><dd class="ops-mono222">${esc(r2Cat?.revision||'builtin')}</dd>
   <dt>已载入数据集</dt><dd>${Number(r2Cat?.loadedDatasets?.length||0)} / ${Number(r2Cat?.datasetCount||16)} 项（曲库 / 删曲 / 区域 / 情报 / 称号 / 谱面索引 / 别名）</dd>
   <dt>上次检查</dt><dd>${r2Cat?.lastCheckedAt?esc(fmtClock222(r2Cat.lastCheckedAt,true)):'尚未检查'}</dd>
  </dl>
  <p class="note">更新 R2 <code>catalog-data/</code>（或运行 <code>node scripts/sync-r2-catalog223.mjs</code>）后，站点与 QQ 机器人将在 5 分钟内自动生效，或点击上方按钮立刻强制重载，无需修改 D1 或重新部署 Worker。</p>
 </section>`;

 $('#content').innerHTML=`<div class="ops-stack222">${banner}<div class="two-columns">${edgeCard}${d1Card}</div><div class="two-columns">${r2Card}${r2CatalogCard}</div>${cfApiCard}${netSection}</div>`;
}

async function cloudflareView222(ticket=++state.request,doProbe=false){
 const d=doProbe
  ?await api('/api/admin/console/cloudflare/probe','POST',{})
  :await api('/api/admin/console/cloudflare','GET',null,{fresh:true});
 if(ticket!==state.request||state.view!=='cloudflare')return;
 opsState222.cfData=d;
 renderCloudflarePanel222(d);
 if(doProbe)status('Cloudflare 网络速度与丢包率探针已完成');
}

// Delegated click handlers for Step 5 panels
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');
 if(!b)return;
 try{
  if(b.dataset.trafficWin){
   opsState222.trafficWindow=b.dataset.trafficWin;
   if(opsState222.trafficData)renderTrafficPanel222(opsState222.trafficData);
   return;
  }
  if(b.hasAttribute('data-traffic-assets')){
   opsState222.trafficIncludeAssets=!(opsState222.trafficIncludeAssets!==false);
   if(opsState222.trafficData)renderTrafficPanel222(opsState222.trafficData);
   return;
  }
  if(b.hasAttribute('data-r2-catalog-reload')){
   b.disabled=true;
   status('正在从 R2 重新加载曲库、情报与谱面索引…');
   const res=await api('/api/admin/console/catalog/reload','POST',{});
   status('R2 曲库重载完成 · 修订号 '+(res?.revision||'builtin')+'（变更 '+Number(res?.changed?.length||0)+' 项）');
   await cloudflareView222(++state.request,false);
   return;
  }
  if(b.hasAttribute('data-traffic-auto')){
   opsState222.trafficAuto=!opsState222.trafficAuto;
   if(opsState222.trafficData)renderTrafficPanel222(opsState222.trafficData);
   if(opsState222.trafficAuto&&state.view==='traffic'){
    opsState222.trafficTimer=setTimeout(()=>trafficView222(++state.request,true).catch(()=>{}),10000);
   }else{
    stopOpsTimers222();
   }
   return;
  }
  if(b.hasAttribute('data-traffic-refresh')){
   b.disabled=true;
   await trafficView222(++state.request,true);
   return;
  }
  if(b.hasAttribute('data-qqbot-probe')){
   b.disabled=true;
   status('正在探活腾讯 QQ 开放平台 Token 与网关连通性…');
   await qqbotView222(++state.request,true);
   return;
  }
  if(b.hasAttribute('data-qqbot-refresh')){
   b.disabled=true;
   await qqbotView222(++state.request,false);
   return;
  }
  if(b.hasAttribute('data-cf-probe')){
   b.disabled=true;
   status('正在执行主站边缘与各上游连接速度及丢包率探测…');
   await cloudflareView222(++state.request,true);
   return;
  }
  if(b.hasAttribute('data-cf-refresh')){
   b.disabled=true;
   await cloudflareView222(++state.request,false);
   return;
  }
 }catch(err){
  status(err.message||'操作失败',true);
  b.disabled=false;
 }
});

// ============================================================================
// Step 6 · Song Alias & Artist / Designer / Pen-Name (马甲) Audit Workbench
// ============================================================================

function renderAliasPager222(kind,page,pages,total){
 const p=Math.max(1,Number(page)||1),last=Math.max(1,Number(pages)||1);
 return `<div class="alias-pager222">
  <span>共 <b>${Number(total||0).toLocaleString()}</b> 条匹配 · 第 <b>${p}</b> / ${last} 页</span>
  <div class="alias-pager-ctrl222">
   <button type="button" data-alias-page="${kind}" data-n="1" ${p<=1?'disabled':''}>首页</button>
   <button type="button" data-alias-page="${kind}" data-n="${p-1}" ${p<=1?'disabled':''}>上一页</button>
   <span>第</span>
   <input type="number" class="alias-jump-input222" data-alias-jump="${kind}" min="1" max="${last}" value="${p}" aria-label="输入页码跳转">
   <span>/ ${last} 页</span>
   <button type="button" data-alias-page="${kind}" data-n="${p+1}" ${p>=last?'disabled':''}>下一页</button>
   <button type="button" data-alias-page="${kind}" data-n="${last}" ${p>=last?'disabled':''}>末页</button>
  </div>
 </div>`;
}

function renderAliasSongsHtml222(d){
 const facets=d.facets||opsState222.aliasFacets||{levels:[],genres:[],versions:[]};
 opsState222.aliasFacets=facets;
 const kpis=`<div class="stats-grid">
  <article class="stat"><span>日服曲库总曲目（含 WE / 删曲）</span><b>${Number(d.totalSongs||0).toLocaleString()}</b><small class="stat-sub107">当前筛选命中 ${Number(d.total||0).toLocaleString()} 首</small></article>
  <article class="stat accent-cyan"><span>已配置别名曲目</span><b>${Number(d.withAliasTotal||0).toLocaleString()}</b><small class="stat-sub107">占比 ${d.totalSongs?((d.withAliasTotal/d.totalSongs)*100).toFixed(1):'0.0'}%</small></article>
  <article class="stat accent-emerald"><span>后台人工修订曲目</span><b>${Number(d.modifiedSongs||0).toLocaleString()}</b><small class="stat-sub107">改动即时同步至 /api/aliases、网站搜索与 QQ 机器人</small></article>
 </div>`;

 const levelOpts=['<option value="all">全部等级</option>',...(facets.levels||[]).map(lv=>`<option value="${esc(lv)}"${opsState222.aliasSongLevel===lv?' selected':''}>Lv.${esc(lv)}</option>`)].join('');
 const genreOpts=['<option value="all">全部乐曲种类</option>',...(facets.genres||[]).map(g=>`<option value="${esc(g)}"${opsState222.aliasSongGenre===g?' selected':''}>${esc(g)}</option>`)].join('');
 const verOpts=['<option value="all">全部收录版本</option>',...(facets.versions||[]).map(v=>`<option value="${esc(String(v.version))}"${opsState222.aliasSongVersion===String(v.version)?' selected':''}>${esc(v.label)}</option>`)].join('');
 const statusOpts=[['all','全部别名状态'],['has_alias','仅有别名'],['no_alias','仅无别名'],['modified','仅后台已修订']].map(([k,l])=>`<option value="${k}"${opsState222.aliasSongStatus===k?' selected':''}>${l}</option>`).join('');
 const sizeOpts=[20,30,50,100,200].map(n=>`<option value="${n}"${Number(opsState222.aliasSongSize)===n?' selected':''}>每页 ${n} 首</option>`).join('');

 const filters=`<div class="alias-filter-grid222">
  <input id="aliasSongSearch222" type="search" value="${esc(opsState222.aliasSongQ)}" placeholder="极速搜索曲名 / ID / 别名 / 拼音 / 曲师 / 谱师 / 马甲…" aria-label="搜索乐曲与别名">
  <select id="aliasSongLevel222" aria-label="按等级筛选">${levelOpts}</select>
  <select id="aliasSongGenre222" aria-label="按乐曲种类筛选">${genreOpts}</select>
  <select id="aliasSongVersion222" aria-label="按版本筛选">${verOpts}</select>
  <select id="aliasSongStatus222" aria-label="按别名状态筛选">${statusOpts}</select>
  <div class="alias-filter-tail222">
   <select id="aliasSongSize222" aria-label="每页数量">${sizeOpts}</select>
   <button type="button" data-alias-song-reset-filters>重置</button>
  </div>
 </div>`;

 const rowsHtml=(d.rows||[]).map(s=>{
  const addedSet=new Set((s.addedAliases||[]).map(x=>x.toLowerCase()));
  const designerText=(s.designers||[]).slice(0,3).join(' / ')+((s.designers||[]).length>3?' 等':'');
  const levelsText=(s.levels||[]).join(' · ');
  const chips=(s.effectiveAliases||[]).map(a=>{
   const isAdded=addedSet.has(a.toLowerCase());
   return `<span class="alias-chip222${isAdded?' is-added':''}"><span class="alias-chip-text222">${esc(a)}</span><button type="button" class="alias-chip-btn222" data-song-alias-edit data-song-id="${s.id}" data-song-title="${esc(s.title)}" data-val="${esc(a)}" title="修改此别名" aria-label="修改别名 ${esc(a)}">✎</button><button type="button" class="alias-chip-btn222 is-del" data-song-alias-del data-song-id="${s.id}" data-val="${esc(a)}" title="删除此别名" aria-label="删除别名 ${esc(a)}">×</button></span>`;
  }).join('');
  const removedChips=(s.removedAliases||[]).map(a=>`<span class="alias-chip222 is-removed" title="已屏蔽的内置别名"><span class="alias-chip-text222">${esc(a)}</span><button type="button" class="alias-chip-btn222" data-song-alias-restore data-song-id="${s.id}" data-val="${esc(a)}" title="恢复此别名" aria-label="恢复别名 ${esc(a)}">↺</button></span>`).join('');
  return `<tr>
   <td class="alias-cell-song222">
    <div><b>#${s.id} ${esc(s.title)}</b></div>
    <small>曲师：${esc(s.artist||'—')}${designerText?' · 谱师：'+esc(designerText):''}</small>
    <div class="alias-song-meta222">
     <span class="alias-tag222">${esc(s.genre)}</span>
     <span class="alias-tag222">${esc(s.versionLabel)}</span>
     ${levelsText?`<span class="alias-tag222">Lv.${esc(levelsText)}</span>`:''}
     ${s.isWE?'<span class="alias-tag222 is-we">WORLD\'S END</span>':''}
     ${s.isDeleted?'<span class="alias-tag222 is-del">日服已删</span>':''}
     ${s.modified?'<span class="alias-tag222 is-mod">已修订</span>':''}
    </div>
   </td>
   <td class="alias-cell-list222">
    <div class="alias-chip-list222">
     ${chips||'<span class="note">暂无别名</span>'}
     ${removedChips}
     <button type="button" class="alias-inline-add222" data-song-alias-add data-song-id="${s.id}" data-song-title="${esc(s.title)}">＋ 添加别名</button>
    </div>
   </td>
   <td class="alias-cell-actions222">
    <div class="row-actions">
     <button type="button" data-song-alias-add data-song-id="${s.id}" data-song-title="${esc(s.title)}">＋ 添加</button>
     ${s.modified?`<button type="button" class="danger" data-song-alias-reset data-song-id="${s.id}" data-song-title="${esc(s.title)}">还原默认</button>`:''}
    </div>
   </td>
  </tr>`;
 });

 const tbl=rowsHtml.length
  ?table(['乐曲信息（ID / 曲师 / 谱师 / 分类）','全部别名（绿标为后台新增 · 可编辑或删除）','操作'],rowsHtml,'乐曲别名审计列表')
  :'<p class="empty">当前搜索或分类条件下暂无匹配乐曲。</p>';

 return kpis+`<section class="panel">${filters}${tbl}${renderAliasPager222('songs',d.page,d.pages,d.total)}</section>`;
}

function renderAliasCreatorsHtml222(d){
 const c=d.counts||{total:0,artist:0,designer:0,penname:0,modified:0};
 const kpis=`<div class="stats-grid stats-grid-4col222">
  <article class="stat"><span>曲师 / 谱师 / 马甲条目</span><b>${Number(c.total||0)}</b><small class="stat-sub107">当前命中 ${Number(d.total||0)} 条</small></article>
  <article class="stat accent-cyan"><span>曲师 (Artist)</span><b>${Number(c.artist||0)}</b><small class="stat-sub107">含别名与常用中文昵称</small></article>
  <article class="stat accent-violet"><span>谱师 (Note Designer)</span><b>${Number(c.designer||0)}</b><small class="stat-sub107">含多马甲 / 化名归集</small></article>
  <article class="stat accent-amber"><span>含马甲 / 合作名义</span><b>${Number(c.penname||0)}</b><small class="stat-sub107">后台已修订 ${Number(c.modified||0)} 条</small></article>
 </div>`;

 const rolePills=[
  ['all','全部',c.total],
  ['artist','曲师',c.artist],
  ['designer','谱师',c.designer],
  ['penname','含马甲 / 合作名义',c.penname],
  ['modified','后台已修订',c.modified]
 ].map(([k,lbl,cnt])=>`<button type="button" class="admin-prov-tab107${opsState222.aliasCreatorRole===k?' active':''}" data-creator-role="${k}"><span>${lbl}</span><b>${Number(cnt||0)}</b></button>`).join('');

 const sizeOpts=[20,30,50,100].map(n=>`<option value="${n}"${Number(opsState222.aliasCreatorSize)===n?' selected':''}>每页 ${n} 条</option>`).join('');
 const bar=`<div class="alias-role-pills222">${rolePills}</div>
 <div class="alias-creator-bar222">
  <input id="aliasCreatorSearch222" type="search" value="${esc(opsState222.aliasCreatorQ)}" placeholder="极速搜索曲师 / 谱师主名、马甲署名、合作名义或中文别名…" aria-label="搜索曲师谱师马甲">
  <select id="aliasCreatorSize222" aria-label="每页数量">${sizeOpts}</select>
  <button type="button" class="primary" data-creator-create>＋ 新建曲师 / 谱师 / 马甲组</button>
 </div>`;

 const roleLabel=r=>({artist:'曲师',designer:'谱师',penname:'马甲/合作组'}[r]||'马甲组');
 const rowsHtml=(d.rows||[]).map(item=>{
  const idChips=(item.identities||[]).map(v=>`<span class="alias-chip222 is-identity"><span class="alias-chip-text222">${esc(v)}</span><button type="button" class="alias-chip-btn222" data-creator-edit-id data-cid="${esc(item.id)}" data-cname="${esc(item.name)}" data-val="${esc(v)}" title="修改此马甲/署名">✎</button><button type="button" class="alias-chip-btn222 is-del" data-creator-del-id data-cid="${esc(item.id)}" data-val="${esc(v)}" title="删除此马甲/署名">×</button></span>`).join('');
  const alChips=(item.aliases||[]).map(v=>`<span class="alias-chip222"><span class="alias-chip-text222">${esc(v)}</span><button type="button" class="alias-chip-btn222" data-creator-edit-alias data-cid="${esc(item.id)}" data-cname="${esc(item.name)}" data-val="${esc(v)}" title="修改此别名">✎</button><button type="button" class="alias-chip-btn222 is-del" data-creator-del-alias data-cid="${esc(item.id)}" data-val="${esc(v)}" title="删除此别名">×</button></span>`).join('');
  return `<tr>
   <td class="alias-cell-song222">
    <div><span class="alias-role-badge222 role-${esc(item.role||'penname')}">${esc(roleLabel(item.role))}</span> <b>${esc(item.name)}</b></div>
    <div class="alias-song-meta222">
     <span class="alias-tag222">关联 ${Number(item.songCount||0)} 首</span>
     ${item.hasPenNames?'<span class="alias-tag222 is-we">多马甲</span>':''}
     ${item.modified?'<span class="alias-tag222 is-mod">'+(item.custom?'后台新建':'已修订')+'</span>':''}
    </div>
   </td>
   <td class="alias-cell-list222">
    <div class="alias-chip-list222">
     ${idChips||'<span class="note">无署名</span>'}
     <button type="button" class="alias-inline-add222" data-creator-add-id data-cid="${esc(item.id)}" data-cname="${esc(item.name)}">＋ 加马甲</button>
    </div>
   </td>
   <td class="alias-cell-list222">
    <div class="alias-chip-list222">
     ${alChips||'<span class="note">无别名</span>'}
     <button type="button" class="alias-inline-add222" data-creator-add-alias data-cid="${esc(item.id)}" data-cname="${esc(item.name)}">＋ 加别名</button>
    </div>
   </td>
   <td class="alias-cell-actions222">
    <div class="row-actions">
     <button type="button" data-creator-rename data-cid="${esc(item.id)}" data-cname="${esc(item.name)}">改主名</button>
     ${item.builtin&&item.modified?`<button type="button" data-creator-reset data-cid="${esc(item.id)}" data-cname="${esc(item.name)}">还原默认</button>`:''}
     <button type="button" class="danger" data-creator-delete data-cid="${esc(item.id)}" data-cname="${esc(item.name)}">删除</button>
    </div>
   </td>
  </tr>`;
 });

 const tbl=rowsHtml.length
  ?table(['主名 / 类型 / 关联曲数','马甲 / 曲库署名名义（可增删改）','搜索别名 / 昵称（可增删改）','操作'],rowsHtml,'曲师谱师马甲别名审计列表')
  :'<p class="empty">当前筛选条件下暂无匹配的曲师、谱师或马甲记录。</p>';

 return kpis+`<section class="panel">${bar}${tbl}${renderAliasPager222('creators',d.page,d.pages,d.total)}</section>`;
}

function bindAliasControls222(){
 const songSearch=$('#aliasSongSearch222');
 if(songSearch){
  songSearch.oninput=e=>{
   opsState222.aliasSongQ=e.target.value;
   opsState222.aliasSongPage=1;
   clearTimeout(opsState222.aliasSearchTimer);
   opsState222.aliasSearchTimer=setTimeout(()=>aliasesView222(++state.request,true).catch(()=>{}),220);
  };
 }
 const bindSel=(id,key)=>{
  const el=$(id);
  if(!el)return;
  el.onchange=e=>{opsState222[key]=key.endsWith('Size')?Number(e.target.value)||30:e.target.value;if(key.startsWith('aliasSong'))opsState222.aliasSongPage=1;else opsState222.aliasCreatorPage=1;aliasesView222(++state.request).catch(()=>{});};
 };
 bindSel('#aliasSongLevel222','aliasSongLevel');
 bindSel('#aliasSongGenre222','aliasSongGenre');
 bindSel('#aliasSongVersion222','aliasSongVersion');
 bindSel('#aliasSongStatus222','aliasSongStatus');
 bindSel('#aliasSongSize222','aliasSongSize');
 bindSel('#aliasCreatorSize222','aliasCreatorSize');

 const creatorSearch=$('#aliasCreatorSearch222');
 if(creatorSearch){
  creatorSearch.oninput=e=>{
   opsState222.aliasCreatorQ=e.target.value;
   opsState222.aliasCreatorPage=1;
   clearTimeout(opsState222.aliasSearchTimer);
   opsState222.aliasSearchTimer=setTimeout(()=>aliasesView222(++state.request,true).catch(()=>{}),220);
  };
 }

 document.querySelectorAll('[data-alias-jump]').forEach(inp=>{
  const commit=()=>{
   const kind=inp.dataset.aliasJump;
   const max=Number(inp.max)||1;
   const target=Math.max(1,Math.min(max,Math.floor(Number(inp.value)||1)));
   if(kind==='songs'){
    if(target===opsState222.aliasSongPage)return;
    opsState222.aliasSongPage=target;
   }else{
    if(target===opsState222.aliasCreatorPage)return;
    opsState222.aliasCreatorPage=target;
   }
   aliasesView222(++state.request).catch(()=>{});
  };
  inp.onchange=commit;
  inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();commit();}};
 });
}

async function aliasesView222(ticket=++state.request,keepFocus=false){
 const activeId=keepFocus?document.activeElement?.id:null;
 const selStart=keepFocus&&document.activeElement?.selectionStart!=null?document.activeElement.selectionStart:null;
 const subTabs=`<div class="alias-subtabs222">
  <button type="button" class="${opsState222.aliasTab==='songs'?'primary':''}" data-alias-tab="songs">🎵 乐曲别名审计</button>
  <button type="button" class="${opsState222.aliasTab==='creators'?'primary':''}" data-alias-tab="creators">✍️ 曲师 / 谱师 / 马甲审计</button>
 </div>`;
 let inner='';
 if(opsState222.aliasTab==='songs'){
  const p=new URLSearchParams({
   q:opsState222.aliasSongQ||'',
   level:opsState222.aliasSongLevel||'all',
   genre:opsState222.aliasSongGenre||'all',
   version:opsState222.aliasSongVersion||'all',
   status:opsState222.aliasSongStatus||'all',
   size:String(opsState222.aliasSongSize||30),
   page:String(opsState222.aliasSongPage||1)
  });
  const d=await api('/api/admin/console/aliases/songs?'+p.toString(),'GET',null,{fresh:true});
  if(ticket!==state.request||state.view!=='aliases')return;
  inner=renderAliasSongsHtml222(d);
 }else{
  const p=new URLSearchParams({
   q:opsState222.aliasCreatorQ||'',
   role:opsState222.aliasCreatorRole||'all',
   size:String(opsState222.aliasCreatorSize||30),
   page:String(opsState222.aliasCreatorPage||1)
  });
  const d=await api('/api/admin/console/aliases/creators?'+p.toString(),'GET',null,{fresh:true});
  if(ticket!==state.request||state.view!=='aliases')return;
  inner=renderAliasCreatorsHtml222(d);
 }
 $('#content').innerHTML=subTabs+inner;
 bindAliasControls222();
 if(activeId){
  const el=$('#'+activeId);
  if(el){el.focus();if(selStart!=null&&typeof el.setSelectionRange==='function')try{el.setSelectionRange(selStart,selStart);}catch{}}
 }
}

function openAliasEditor222(cfg){
 opsState222.aliasEditCtx=cfg;
 $('#aliasEditTitle222').textContent=cfg.title||'编辑别名';
 $('#aliasEditDesc222').textContent=cfg.desc||'';
 $('#aliasEditLabel222').textContent=cfg.label||'内容';
 const inp=$('#aliasEditInput222');
 inp.value=cfg.initial||'';
 inp.placeholder=cfg.placeholder||'输入名称';
 $('#aliasEditError222').textContent='';
 $('#aliasEditDialog222').showModal();
 inp.focus();
 inp.select();
}

document.addEventListener('submit',async e=>{
 const id=e.target.id;
 if(id!=='aliasEditForm222'&&id!=='creatorCreateForm222')return;
 e.preventDefault();
 if(id==='aliasEditForm222'){
  const ctx=opsState222.aliasEditCtx;
  if(!ctx)return;
  const val=$('#aliasEditInput222').value.trim();
  if(!val){$('#aliasEditError222').textContent='请输入内容';return;}
  const btn=$('#aliasEditSubmit222');
  btn.disabled=true;
  $('#aliasEditError222').textContent='';
  try{
   await ctx.onSave(val);
   try{localStorage.setItem('dc-alias-rev222',String(Date.now()));}catch{}
   $('#aliasEditDialog222').close();
   status(ctx.doneText||'已保存并同步生效');
   await aliasesView222(++state.request);
  }catch(err){
   $('#aliasEditError222').textContent=err.message||'保存失败';
  }finally{
   btn.disabled=false;
  }
  return;
 }
 if(id==='creatorCreateForm222'){
  const btn=$('#creatorCreateSubmit222');
  btn.disabled=true;
  $('#creatorCreateError222').textContent='';
  try{
   const role=$('#creatorCreateRole222').value;
   const name=$('#creatorCreateName222').value.trim();
   const identities=$('#creatorCreateIdentities222').value.trim();
   const aliases=$('#creatorCreateAliases222').value.trim();
   await api('/api/admin/console/aliases/creator','POST',{action:'create',role,name,identities,aliases});
   try{localStorage.setItem('dc-alias-rev222',String(Date.now()));}catch{}
   $('#creatorCreateDialog222').close();
   $('#creatorCreateForm222').reset();
   status('已新建曲师/谱师/马甲条目并立即生效');
   await aliasesView222(++state.request);
  }catch(err){
   $('#creatorCreateError222').textContent=err.message||'创建失败';
  }finally{
   btn.disabled=false;
  }
 }
});

document.addEventListener('click',async e=>{
 const b=e.target.closest('button');
 if(!b)return;
 try{
  if(b.dataset.aliasTab){
   opsState222.aliasTab=b.dataset.aliasTab;
   await aliasesView222(++state.request);
   return;
  }
  if(b.dataset.aliasPage){
   const n=Math.max(1,Number(b.dataset.n)||1);
   if(b.dataset.aliasPage==='songs')opsState222.aliasSongPage=n;
   else opsState222.aliasCreatorPage=n;
   await aliasesView222(++state.request);
   return;
  }
  if(b.hasAttribute('data-alias-song-reset-filters')){
   opsState222.aliasSongQ='';
   opsState222.aliasSongLevel='all';
   opsState222.aliasSongGenre='all';
   opsState222.aliasSongVersion='all';
   opsState222.aliasSongStatus='all';
   opsState222.aliasSongPage=1;
   await aliasesView222(++state.request);
   return;
  }
  if(b.dataset.creatorRole){
   opsState222.aliasCreatorRole=b.dataset.creatorRole;
   opsState222.aliasCreatorPage=1;
   await aliasesView222(++state.request);
   return;
  }
  if(b.hasAttribute('data-creator-create')){
   $('#creatorCreateError222').textContent='';
   $('#creatorCreateDialog222').showModal();
   $('#creatorCreateName222').focus();
   return;
  }
  if(b.hasAttribute('data-song-alias-add')){
   const songId=Number(b.dataset.songId),title=b.dataset.songTitle||'';
   openAliasEditor222({
    title:`添加乐曲别名 · #${songId}`,
    desc:`为《${title}》新增别名（支持逗号分隔一次添加多个）`,
    label:'新别名',
    placeholder:'例如：冰火, 冰火二重奏',
    doneText:`已为 #${songId} 添加别名`,
    onSave:v=>api('/api/admin/console/aliases/song','POST',{action:'add',songId,alias:v})
   });
   return;
  }
  if(b.hasAttribute('data-song-alias-edit')){
   const songId=Number(b.dataset.songId),title=b.dataset.songTitle||'',oldAlias=b.dataset.val||'';
   openAliasEditor222({
    title:`修改乐曲别名 · #${songId}`,
    desc:`修改《${title}》的别名「${oldAlias}」`,
    label:'修改为',
    initial:oldAlias,
    doneText:`已修改 #${songId} 的别名`,
    onSave:v=>api('/api/admin/console/aliases/song','POST',{action:'edit',songId,oldAlias,newAlias:v})
   });
   return;
  }
  if(b.hasAttribute('data-song-alias-del')){
   const songId=Number(b.dataset.songId),alias=b.dataset.val||'';
   b.disabled=true;
   await api('/api/admin/console/aliases/song','POST',{action:'delete',songId,alias});
   status(`已删除 #${songId} 的别名「${alias}」`);
   await aliasesView222(++state.request);
   return;
  }
  if(b.hasAttribute('data-song-alias-restore')){
   const songId=Number(b.dataset.songId),alias=b.dataset.val||'';
   b.disabled=true;
   await api('/api/admin/console/aliases/song','POST',{action:'add',songId,alias});
   status(`已恢复 #${songId} 的别名「${alias}」`);
   await aliasesView222(++state.request);
   return;
  }
  if(b.hasAttribute('data-song-alias-reset')){
   const songId=Number(b.dataset.songId),title=b.dataset.songTitle||'';
   b.disabled=true;
   await api('/api/admin/console/aliases/song','POST',{action:'reset',songId});
   status(`已将《${title}》的别名还原为默认内置列表`);
   await aliasesView222(++state.request);
   return;
  }
  if(b.hasAttribute('data-creator-add-id')){
   const id=b.dataset.cid,cname=b.dataset.cname||'';
   openAliasEditor222({
    title:`添加马甲 / 署名 · ${cname}`,
    desc:`为「${cname}」新增曲库署名或马甲名义（可用逗号分隔多个）`,
    label:'马甲 / 署名名称',
    placeholder:'例如：MONSTER, Lem Nemesis',
    doneText:`已为 ${cname} 添加马甲`,
    onSave:v=>api('/api/admin/console/aliases/creator','POST',{action:'add_identity',id,value:v})
   });
   return;
  }
  if(b.hasAttribute('data-creator-edit-id')){
   const id=b.dataset.cid,cname=b.dataset.cname||'',oldValue=b.dataset.val||'';
   openAliasEditor222({
    title:`修改马甲 / 署名 · ${cname}`,
    desc:`修改「${cname}」的马甲「${oldValue}」`,
    label:'修改为',
    initial:oldValue,
    doneText:`已修改 ${cname} 的马甲`,
    onSave:v=>api('/api/admin/console/aliases/creator','POST',{action:'edit_identity',id,oldValue,newValue:v})
   });
   return;
  }
  if(b.hasAttribute('data-creator-del-id')){
   const id=b.dataset.cid,value=b.dataset.val||'';
   b.disabled=true;
   await api('/api/admin/console/aliases/creator','POST',{action:'delete_identity',id,value});
   status(`已移除马甲「${value}」`);
   await aliasesView222(++state.request);
   return;
  }
  if(b.hasAttribute('data-creator-add-alias')){
   const id=b.dataset.cid,cname=b.dataset.cname||'';
   openAliasEditor222({
    title:`添加搜索别名 · ${cname}`,
    desc:`为「${cname}」新增常用昵称、拼音简称或中文别名（支持逗号分隔多个）`,
    label:'搜索别名',
    placeholder:'例如：柠檬, 杂鱼柠檬, nm',
    doneText:`已为 ${cname} 添加别名`,
    onSave:v=>api('/api/admin/console/aliases/creator','POST',{action:'add_alias',id,value:v})
   });
   return;
  }
  if(b.hasAttribute('data-creator-edit-alias')){
   const id=b.dataset.cid,cname=b.dataset.cname||'',oldValue=b.dataset.val||'';
   openAliasEditor222({
    title:`修改搜索别名 · ${cname}`,
    desc:`修改「${cname}」的搜索别名「${oldValue}」`,
    label:'修改为',
    initial:oldValue,
    doneText:`已修改 ${cname} 的别名`,
    onSave:v=>api('/api/admin/console/aliases/creator','POST',{action:'edit_alias',id,oldValue,newValue:v})
   });
   return;
  }
  if(b.hasAttribute('data-creator-del-alias')){
   const id=b.dataset.cid,value=b.dataset.val||'';
   b.disabled=true;
   await api('/api/admin/console/aliases/creator','POST',{action:'delete_alias',id,value});
   try{localStorage.setItem('dc-alias-rev222',String(Date.now()));}catch{}
   status(`已移除别名「${value}」`);
   await aliasesView222(++state.request);
   return;
  }
  if(b.hasAttribute('data-creator-rename')){
   const id=b.dataset.cid,cname=b.dataset.cname||'';
   openAliasEditor222({
    title:`修改主名 · ${cname}`,
    desc:`修改条目「${cname}」的显示主名`,
    label:'新主名',
    initial:cname,
    doneText:'已更新主名',
    onSave:v=>api('/api/admin/console/aliases/creator','POST',{action:'rename',id,name:v})
   });
   return;
  }
  if(b.hasAttribute('data-creator-reset')){
   const id=b.dataset.cid,cname=b.dataset.cname||'';
   b.disabled=true;
   await api('/api/admin/console/aliases/creator','POST',{action:'reset',id});
   try{localStorage.setItem('dc-alias-rev222',String(Date.now()));}catch{}
   status(`已将「${cname}」还原为默认内置配置`);
   await aliasesView222(++state.request);
   return;
  }
  if(b.hasAttribute('data-creator-delete')){
   const id=b.dataset.cid,cname=b.dataset.cname||'';
   confirmAction('删除曲师/谱师/马甲条目',`将删除「${cname}」的别名映射组（内置条目日后仍可通过接口恢复）。`,cname,async()=>{
    await api('/api/admin/console/aliases/creator','POST',{action:'delete_group',id});
    try{localStorage.setItem('dc-alias-rev222',String(Date.now()));}catch{}
    await aliasesView222(++state.request);
   });
   return;
  }
 }catch(err){
  status(err.message||'操作失败',true);
  b.disabled=false;
 }
});

// ============================================================================
// QQ Bot API Key Management Handlers (Create / Reveal / Copy / Edit / Rotate / Delete)
// ============================================================================

async function copyText222(text){
 if(navigator.clipboard?.writeText){
  await navigator.clipboard.writeText(text);
  return true;
 }
 const ta=document.createElement('textarea');
 ta.value=text;ta.setAttribute('readonly','');
 document.body.appendChild(ta);ta.select();
 try{document.execCommand('copy');}finally{ta.remove();}
 return true;
}

function openQQKeyDialog222(existing=null){
 opsState222.qqKeyEditMode=existing?'update':'create';
 $('#qqKeyDialogTitle222').textContent=existing?`编辑 API 密钥规则 · ${existing.botId}`:'创建新的 QQ 机器人 API 密钥';
 const idInp=$('#qqKeyBotId222');
 idInp.value=existing?existing.botId:'';
 idInp.readOnly=Boolean(existing);
 $('#qqKeyLabel222').value=existing?(existing.label||existing.botId):'';
 $('#qqKeyGroups222').value=existing&&Array.isArray(existing.allowGroups)?existing.allowGroups.join(', '):'';
 $('#qqKeyAllowPrivate222').checked=existing?existing.allowPrivate!==false:true;
 $('#qqKeyEnabled222').checked=existing?existing.enabled!==false:true;
 $('#qqKeyError222').textContent='';
 $('#qqKeyDialog222').showModal();
 (existing?$('#qqKeyLabel222'):idInp).focus();
}

document.addEventListener('submit',async e=>{
 if(e.target.id!=='qqKeyForm222')return;
 e.preventDefault();
 const btn=$('#qqKeySubmit222');
 btn.disabled=true;
 $('#qqKeyError222').textContent='';
 try{
  const action=opsState222.qqKeyEditMode==='update'?'update':'create';
  const payload={
   action,
   botId:$('#qqKeyBotId222').value.trim(),
   label:$('#qqKeyLabel222').value.trim(),
   allowGroups:$('#qqKeyGroups222').value.trim(),
   allowPrivate:$('#qqKeyAllowPrivate222').checked,
   enabled:$('#qqKeyEnabled222').checked
  };
  const res=await api('/api/admin/console/qqbot/keys','POST',payload);
  $('#qqKeyDialog222').close();
  if(action==='create'&&res.token){
   opsState222.qqRevealedKey={botId:res.botId,token:res.token,title:'新创建的 API 密钥（已自动保存并即时生效）'};
   status(`已创建 QQ 机器人 API 密钥：${res.botId}`);
  }else{
   status(`已保存 ${res.botId} 的授权配置`);
  }
  await qqbotView222(++state.request,false);
 }catch(err){
  $('#qqKeyError222').textContent=err.message||'保存失败';
 }finally{
  btn.disabled=false;
 }
});

document.addEventListener('click',async e=>{
 const b=e.target.closest('button');
 if(!b)return;
 try{
  if(b.hasAttribute('data-qqkey-create')){
   openQQKeyDialog222(null);
   return;
  }
  if(b.dataset.qqkeyEdit){
   const item=(opsState222.qqData?.bots?.partner||[]).find(x=>x.botId===b.dataset.qqkeyEdit);
   if(item)openQQKeyDialog222(item);
   return;
  }
  if(b.dataset.qqkeyReveal){
   const botId=b.dataset.qqkeyReveal;
   b.disabled=true;
   const res=await api('/api/admin/console/qqbot/keys','POST',{action:'reveal',botId});
   opsState222.qqRevealedKey={botId:res.botId,token:res.token,title:(res.source==='env'?'现有环境变量密钥':'后台托管密钥')+' · '+(res.label||res.botId)};
   if(opsState222.qqData)renderQQBotPanel222(opsState222.qqData);
   status(`已展示 ${botId} 的完整 API 密钥（仅当前页面可见）`);
   return;
  }
  if(b.dataset.qqkeyCopy){
   const botId=b.dataset.qqkeyCopy;
   b.disabled=true;
   const res=await api('/api/admin/console/qqbot/keys','POST',{action:'reveal',botId});
   await copyText222(res.token);
   b.disabled=false;
   status(`已复制 ${botId} 的完整 API 密钥`);
   return;
  }
  if(b.hasAttribute('data-qqkey-copy-revealed')&&opsState222.qqRevealedKey?.token){
   await copyText222(opsState222.qqRevealedKey.token);
   status('已复制完整 API 密钥到剪贴板');
   return;
  }
  if(b.hasAttribute('data-qqkey-copy-header')&&opsState222.qqRevealedKey?.token){
   await copyText222('Authorization: Bearer '+opsState222.qqRevealedKey.token);
   status('已复制 Authorization 请求头示例');
   return;
  }
  if(b.hasAttribute('data-qqkey-hide-revealed')){
   opsState222.qqRevealedKey=null;
   if(opsState222.qqData)renderQQBotPanel222(opsState222.qqData);
   return;
  }
  if(b.dataset.qqkeyCopyEndpoint){
   await copyText222(b.dataset.qqkeyCopyEndpoint);
   status('已复制接入接口地址');
   return;
  }
  if(b.dataset.qqkeyToggle){
   const botId=b.dataset.qqkeyToggle,enabled=b.dataset.nextEn==='1';
   b.disabled=true;
   await api('/api/admin/console/qqbot/keys','POST',{action:'update',botId,enabled});
   status(`已${enabled?'启用':'停用'} ${botId}`);
   await qqbotView222(++state.request,false);
   return;
  }
  if(b.dataset.qqkeyRotate){
   const botId=b.dataset.qqkeyRotate;
   confirmAction('轮换 API 密钥',`将为「${botId}」生成全新的 API 密钥，旧密钥将立即失效。`,botId,async()=>{
    const res=await api('/api/admin/console/qqbot/keys','POST',{action:'rotate',botId});
    opsState222.qqRevealedKey={botId:res.botId,token:res.token,title:'轮换后的新 API 密钥（旧密钥已失效）'};
    await qqbotView222(++state.request,false);
   });
   return;
  }
  if(b.dataset.qqkeyDel){
   const botId=b.dataset.qqkeyDel,isEnv=b.dataset.src==='env';
   confirmAction(isEnv?'还原环境变量默认规则':'删除 API 密钥',isEnv?`将清除「${botId}」在后台覆写的白名单/启停规则，恢复为环境变量默认配置。`:`将永久删除「${botId}」的 API 密钥，使用该密钥的机器人将立即无法访问。`,botId,async()=>{
    await api('/api/admin/console/qqbot/keys','POST',{action:'delete',botId});
    if(opsState222.qqRevealedKey?.botId===botId)opsState222.qqRevealedKey=null;
    await qqbotView222(++state.request,false);
   });
   return;
  }
  if(b.dataset.napcatBot){
   opsState222.napcatBotId=b.dataset.napcatBot;
   opsState222.napcatPinnedSlot=null;
   opsState222.napcatActiveSlot=47;
   if(opsState222.qqData)renderQQBotPanel222(opsState222.qqData);
   return;
  }
 }catch(err){
  status(err.message||'操作失败',true);
  b.disabled=false;
 }
});

// Delegated linked hover / tap / keyboard interaction for NapCat 24h dual chart
document.addEventListener('pointerover',e=>{
 if(e.pointerType==='touch')return;
 const hit=e.target?.closest?.('.napcat-hit242');
 if(!hit||hit.dataset.napcatSlot==null)return;
 updateNapcatSelection242(Number(hit.dataset.napcatSlot),false);
});
document.addEventListener('focusin',e=>{
 const hit=e.target?.closest?.('.napcat-hit242');
 if(!hit||hit.dataset.napcatSlot==null)return;
 updateNapcatSelection242(Number(hit.dataset.napcatSlot),false);
});
document.addEventListener('click',e=>{
 const hit=e.target?.closest?.('.napcat-hit242');
 if(!hit||hit.dataset.napcatSlot==null)return;
 const idx=Number(hit.dataset.napcatSlot);
 if(opsState222.napcatPinnedSlot===idx){
  opsState222.napcatPinnedSlot=null;
  updateNapcatSelection242(idx,false);
 }else{
  updateNapcatSelection242(idx,true);
 }
});
document.addEventListener('keydown',e=>{
 if(e.key!=='Enter'&&e.key!==' ')return;
 const hit=e.target?.closest?.('.napcat-hit242');
 if(!hit||hit.dataset.napcatSlot==null)return;
 e.preventDefault();
 const idx=Number(hit.dataset.napcatSlot);
 if(opsState222.napcatPinnedSlot===idx){
  opsState222.napcatPinnedSlot=null;
  updateNapcatSelection242(idx,false);
 }else{
  updateNapcatSelection242(idx,true);
 }
});
document.addEventListener('pointerout',e=>{
 if(e.pointerType==='touch')return;
 const svg=e.target?.closest?.('.napcat-svg242');
 if(!svg)return;
 if(e.relatedTarget&&svg.contains(e.relatedTarget))return;
 const bot=getActiveNapcatBot242(opsState222.qqData);
 const fallback=opsState222.napcatPinnedSlot??((bot?.slots?.length||1)-1);
 updateNapcatSelection242(fallback,false);
});
