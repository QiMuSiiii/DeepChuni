'use strict';
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function richAdminHtml(value){if(window.DeepRichText)return DeepRichText.renderHtml(value);return esc(value);}
const state={
 view:'overview',
 sampleTab:'enrolled',
 sampleQ:'',
 sampleSort:'default',
 lbTab:'anon_users',
 lbAnonFilter:'all',
 lbQ:'',
 lbOnlyAnon:false,
 page:1,
 q:'',
 provider:'all',
 ratingBand:'all',
 privacy:'all',
 board:'all',
 sampleStatus:'all',
 activity:'all',
 hasQQ:'all',
 minRating:'',
 maxRating:'',
 minScores:'',
 advOpen:false,
 bandsOpen:typeof matchMedia==='function'?!matchMedia('(max-width:760px)').matches:true,
 sort:'last_visit',
 direction:'desc',
 auditPage:1,
 auditAction:'all',
 auditQ:'',
 sourceId:null,
 scorePage:1,
 scoreStatus:'all',
 scoreSort:'id',
 scoreRevision:0,
 scores:[],
 user:null,
 confirm:null,
 request:0,
 roomVis:'all',
 roomStatus:'all',
 roomQ:'',
 roomAutoRefresh:true,
 roomTimer:null,
 roomsCache:null
};
const diff=['BASIC','ADVANCED','EXPERT','MASTER','ULTIMA'];
const date=value=>value?new Date(Number(value)).toLocaleString('zh-CN',{hour12:false}):'—';
const lamp=value=>({fullcombo:'FC',alljustice:'AJ',alljusticecritical:'AJC'}[value]||'—');
const boardLabels115={kiwami:'虹极底',rainbow:'虹底',platina:'白金底',gold:'金底',silver:'银底',none:'无底板'};
const providerBadge107=p=>({
 lxns:'<span class="admin-prov-badge107 prov-lxns">落雪</span>',
 fish:'<span class="admin-prov-badge107 prov-fish">水鱼</span>',
 direct:'<span class="admin-prov-badge107 prov-direct">直连</span>',
 rinnet:'<span class="admin-prov-badge107 prov-rinnet">私服卡号 · RinNET</span>',
 shironet:'<span class="admin-prov-badge107 prov-shironet">私服卡号 · ShiroNet</span>',
 munet:'<span class="admin-prov-badge107 prov-munet">私服卡号 · MuNET</span>',
 private_card:'<span class="admin-prov-badge107 prov-rinnet">私服卡号</span>',
 json:'<span class="admin-prov-badge107 prov-json">JSON · MATE</span>',
 csv:'<span class="admin-prov-badge107 prov-csv">CSV</span>'
}[p]||'<span class="admin-prov-badge107 prov-none">未绑定</span>');
const boardBadge115=b=>{
 const k=['kiwami','rainbow','platina','gold','silver'].includes(b)?b:'none';
 return '<span class="admin-board-badge115 board-'+k+'">'+boardLabels115[k]+'</span>';
};
const privacyBadges115=(lp,compact=false)=>{
 const tags=[];
 const mode=lp?.mode||'public';
 if(mode==='anonymous')tags.push('<span class="admin-priv-badge115 priv-anon" title="公开排行榜使用匿名身份展示">匿名上榜'+(lp?.anonDisplayName&&!compact?' · '+esc(lp.anonDisplayName):'')+'</span>');
 else if(mode==='off')tags.push('<span class="admin-priv-badge115 priv-off">不参与排名</span>');
 else if(!compact)tags.push('<span class="admin-priv-badge115 priv-public">公开上榜</span>');
 if(lp?.hideLevel)tags.push('<span class="admin-priv-badge115 priv-hidelv">隐藏等级</span>');
 return tags.join('');
};
const sampleBadge115=st=>({
 enrolled:'<span class="admin-sample-badge115 is-enrolled">已入池</span>',
 withdrawn:'<span class="admin-sample-badge115 is-withdrawn">已撤回</span>',
 unjoinable:'<span class="admin-sample-badge115 is-unjoinable">未入池</span>'
}[st]||'');
const ratingTierClass107=r=>{const v=Number(r);if(!Number.isFinite(v)||v<=0)return 'tier-unrated';if(v>=17)return 'tier-rich';if(v>=16)return 'tier-pastel';if(v>=15.25)return 'tier-platina';if(v>=14.5)return 'tier-gold';return 'tier-silver';};
function status(text,error=false){$('#status').textContent=text;$('#status').className='status'+(error?' error':'');}
const adminApiCache166=new Map();
function clearAdminApiCache166(){adminApiCache166.clear();}
function adminCacheTtl166(path){
 if(path.startsWith('/api/admin/console/health-audit'))return 60000;
 if(path.startsWith('/api/admin/console/overview')||path.startsWith('/api/admin/users')||path.startsWith('/api/admin/samples')||path.startsWith('/api/admin/console/anonymous')||path.startsWith('/api/admin/console/leaderboard'))return 30000;
 return 0;
}
function stopRoomsTimer194(){if(state.roomTimer){clearTimeout(state.roomTimer);state.roomTimer=null;}if(typeof stopOpsTimers222==='function')stopOpsTimers222();}
function updateNavRoomsBadge194(total){
 const el=$('#navRoomsBadge194');
 if(!el)return;
 const n=Math.max(0,Number(total)||0);
 el.textContent=String(n);
 el.hidden=n<=0;
}
function signedOut(){stopRoomsTimer194();clearAdminApiCache166();state.profileRequest=(state.profileRequest||0)+1;state.userRequest=(state.userRequest||0)+1;state.request++;state.user=null;document.querySelectorAll('dialog[open]').forEach(x=>x.close());$('#console').hidden=true;$('#logout').hidden=true;const who=$('#adminWho');if(who){who.hidden=true;who.textContent='';}$('#loginPanel').hidden=false;$('#resultValue').textContent='';$('#content').innerHTML='';$('#detailContent').innerHTML='';$('#scoreContent').innerHTML='';document.title='登录 · DEEPCHUNI 管理后台';}
async function api(path,method='GET',data,opts={}){
 const isGet=method==='GET'&&!data;
 const ttl=isGet&&!opts.fresh?adminCacheTtl166(path):0;
 if(ttl>0){
  const hit=adminApiCache166.get(path);
  if(hit&&hit.expires>Date.now())return hit.data;
 }
 const reqUrl=opts.fresh&&isGet?(path+(path.includes('?')?'&':'?')+'fresh=1'):path;
 const maxAttempts=isGet&&!opts.noRetry?2:1;
 let lastErr;
 for(let attempt=0;attempt<maxAttempts;attempt++){
  const ctrl=typeof AbortController==='function'&&isGet?new AbortController():null;
  const timer=ctrl?setTimeout(()=>ctrl.abort(),18000):null;
  try{
   const r=await fetch(reqUrl,{method,credentials:'same-origin',cache:'no-store',...(ctrl?{signal:ctrl.signal}:{}),headers:data?{'Content-Type':'application/json'}:{},...(data?{body:JSON.stringify(data)}:{})});
   const text=await r.text();
   let result={};
   try{result=text?JSON.parse(text):{};}catch{result={error:r.ok?'返回数据格式异常':`服务暂时不可用 (${r.status})`};}
   if(!r.ok){
    if(r.status===401)signedOut();
    const err=Object.assign(Error(result.error||`读取失败 (${r.status})`),{status:r.status,code:result.code});
    if(isGet&&attempt+1<maxAttempts&&[502,503,504,522,524].includes(r.status)){lastErr=err;await new Promise(res=>setTimeout(res,350));continue;}
    throw err;
   }
   if(!isGet)clearAdminApiCache166();
   else if(ttl>0){
    if(adminApiCache166.size>=48){const oldest=adminApiCache166.keys().next().value;if(oldest!==undefined)adminApiCache166.delete(oldest);}
    adminApiCache166.set(path,{expires:Date.now()+ttl,data:result});
   }
   return result;
  }catch(err){
   if(err?.name==='AbortError')err=Object.assign(Error('请求超时，请稍后重试'),{status:504,code:'TIMEOUT'});
   lastErr=err;
   const retryable=isGet&&attempt+1<maxAttempts&&(!err.status||[502,503,504,522,524].includes(err.status));
   if(!retryable)throw err;
   await new Promise(res=>setTimeout(res,350));
  }finally{
   if(timer)clearTimeout(timer);
  }
 }
 throw lastErr;
}
function overviewSkeletonHtml(){
 return '<div class="admin-skel-grid" aria-hidden="true">'
  +'<div class="admin-skel-card"><span class="admin-skel-line is-sm"></span><span class="admin-skel-line is-lg"></span><span class="admin-skel-line is-md"></span></div>'.repeat(4)
  +'</div><div class="overview-grid" aria-hidden="true"><section class="panel admin-skel-panel"><span class="admin-skel-line is-md"></span><span class="admin-skel-line is-full"></span><span class="admin-skel-line is-full"></span><span class="admin-skel-line is-md"></span></section><section class="panel admin-skel-panel"><span class="admin-skel-line is-md"></span><span class="admin-skel-line is-full"></span><span class="admin-skel-line is-md"></span></section></div>';
}
async function signedIn(preloadedSession=null){
 const rawHash=String(location.hash||'').replace(/^#/,'').trim();
 const shouldPrefetchOverview=!rawHash||rawHash==='overview';
 let r=preloadedSession;
 let ovPromise=null;
 if(!r){
  const sessPromise=api('/api/admin/console/session');
  if(shouldPrefetchOverview){
   ovPromise=api('/api/admin/console/overview');
   ovPromise.catch(()=>{});
  }
  r=await sessPromise;
 }else if(shouldPrefetchOverview){
  ovPromise=api('/api/admin/console/overview');
  ovPromise.catch(()=>{});
 }
 if(!r?.authenticated)throw Error('管理会话未保存，请允许本站Cookie');
 state.adminSession=r;
 $('#loginPanel').hidden=true;
 $('#console').hidden=false;
 $('#logout').hidden=false;
 const who=$('#adminWho');
 if(who){
  who.textContent=r.mode==='account'?(r.displayName||r.username||'管理员'):'令牌会话';
  who.hidden=false;
 }
 const actOn=Boolean(r.activityEconomy);
 const chNav=$('#navChallengesBtn');if(chNav)chNav.hidden=!actOn;
 const vaultNav=$('#navCollectiblesBtn');if(vaultNav)vaultNav.hidden=!actOn;
 const envPill=$('.environment');
 if(envPill)envPill.textContent=r.devSite?'● dev.deepchuni.xyz (测试站)':'● deepchuni.xyz';
 const validViews=['overview','users','leaderboard','samples','motion-labels','announcements','feedback','aliases','traffic','qqbot','cloudflare','rooms','audit',...(actOn?['challenges','collectibles']:[])];
 const initView=validViews.includes(rawHash)?rawHash:'overview';
 await view(initView,initView==='overview'?ovPromise:null);
}
function table(head,rows,ariaLabel='数据表格'){return '<div class="table-scroll" tabindex="0" role="region" aria-label="'+esc(ariaLabel)+'"><table><thead><tr>'+head.map(x=>'<th scope="col">'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div>';}
function pages(page,size,total,kind){const last=Math.max(1,Math.ceil(total/size));return '<div class="pagination"><span>共 '+total+' 条 · 第 '+page+' / '+last+' 页</span><div><button data-page="'+kind+'" data-n="'+(page-1)+'" '+(page<=1?'disabled':'')+'>上一页</button><button data-page="'+kind+'" data-n="'+(page+1)+'" '+(page>=last?'disabled':'')+'>下一页</button></div></div>';}

function buildUsersQuery115(override={}){
 const p=new URLSearchParams();
 const s={...state,...override};
 p.set('q',s.q||'');
 p.set('provider',s.provider||'all');
 p.set('ratingBand',s.ratingBand||'all');
 p.set('privacy',s.privacy||'all');
 p.set('board',s.board||'all');
 p.set('sampleStatus',s.sampleStatus||'all');
 p.set('activity',s.activity||'all');
 p.set('hasQQ',s.hasQQ||'all');
 if(s.minRating!==''&&s.minRating!=null)p.set('minRating',String(s.minRating));
 if(s.maxRating!==''&&s.maxRating!=null)p.set('maxRating',String(s.maxRating));
 if(s.minScores!==''&&s.minScores!=null)p.set('minScores',String(s.minScores));
 p.set('page',String(s.page||1));
 p.set('size',String(override.size||20));
 p.set('sort',s.sort||'last_visit');
 p.set('direction',s.direction||'desc');
 return '/api/admin/users?'+p.toString();
}
function activeAdvFilterCount115(){
 let n=0;
 if(state.privacy!=='all')n++;
 if(state.board!=='all')n++;
 if(state.sampleStatus!=='all')n++;
 if(state.activity!=='all')n++;
 if(state.hasQQ!=='all')n++;
 if(state.minRating!=='')n++;
 if(state.maxRating!=='')n++;
 if(state.minScores!=='')n++;
 return n;
}

async function view(name,prefetchedOverview=null,forceFresh=false){
 if((name==='challenges'||name==='collectibles')&&!state.adminSession?.activityEconomy)return;
 if(name!=='rooms'&&state.roomTimer){clearTimeout(state.roomTimer);state.roomTimer=null;}
 if(name!=='traffic'&&typeof stopOpsTimers222==='function')stopOpsTimers222();
 state.view=name;
 const titles={overview:'站点概览',rooms:'联机实时房间',traffic:'实时流量监控',qqbot:'QQ 机器人控制台',cloudflare:'Cloudflare 网络与边缘监控',aliases:'乐曲与曲师/谱师/马甲别名审计',users:'用户管理',leaderboard:'榜单与匿名',samples:'群体样本','motion-labels':'谱面标记',feedback:'许愿箱',announcements:'公告管理',challenges:'挑战课题与人工审核',collectibles:'收藏品库、商店与企鹅币',audit:'操作记录'};
 const pageTitle=titles[name]||'站点管理';
 $('#sectionTitle').textContent=pageTitle;
 document.title=pageTitle+' · DEEPCHUNI 管理后台';
 document.querySelectorAll('[data-view]').forEach(b=>{
  const active=b.dataset.view===name;
  b.classList.toggle('active',active);
  if(active){
   b.setAttribute('aria-current','page');
   if(b.closest('nav')&&typeof b.scrollIntoView==='function')b.scrollIntoView({block:'nearest',inline:'nearest'});
  }else{
   b.removeAttribute('aria-current');
  }
 });
 status('');
 const warmPath=name==='overview'?'/api/admin/console/overview':name==='users'?buildUsersQuery115():name==='samples'?'/api/admin/samples':name==='leaderboard'?'/api/admin/console/anonymous':null;
 const hasResolvedPrefetch=!forceFresh&&name==='overview'&&prefetchedOverview&&typeof prefetchedOverview.then!=='function';
 const isWarm=!forceFresh&&(hasResolvedPrefetch||(warmPath&&adminApiCache166.get(warmPath)?.expires>Date.now()));
 if(!isWarm)$('#content').innerHTML=name==='overview'?overviewSkeletonHtml():'<div class="loading">正在读取…</div>';
 const ticket=++state.request;
 try{
  if(name==='overview'){
   const d=(!forceFresh&&prefetchedOverview)?(await prefetchedOverview):await api('/api/admin/console/overview','GET',null,{fresh:forceFresh});
   if(ticket!==state.request)return;
   const st=d.stats||{};
   const pc=d.providerCounts||{};
   const mpSum=d.mpRooms?.summary||{totalRooms:st.mp_rooms_total||0,publicRooms:st.mp_rooms_public||0,privateRooms:st.mp_rooms_private||0,playingRooms:st.mp_rooms_playing||0,lobbyRooms:st.mp_rooms_lobby||0,finishedRooms:st.mp_rooms_finished||0,totalPlayers:st.mp_players_total||0,onlinePlayers:st.mp_players_online||0};
   updateNavRoomsBadge194(mpSum.totalRooms);
   if(state.adminSession?.activityEconomy&&typeof updateNavChallengesBadge==='function'){
    updateNavChallengesBadge(st.pending_challenge_reviews||0);
   }
   const totalUsers=Math.max(0,Number(st.users)||0);
   const boundUsers=Math.max(0,totalUsers-(Number(pc.unbound)||0));
   const avgVisits=totalUsers>0?(Number(st.total_visits||0)/totalUsers).toFixed(1):'0.0';
   const heroCards=[
    ['users','注册用户',`24h 活跃 ${Number(st.visited_today||0).toLocaleString()} · 7日 ${Number(st.visited_7d||0).toLocaleString()}`,'users'],
    ['total_visits','累计访问',`人均 ${avgVisits} 次`,'traffic'],
    ['sources','绑定数据源',`已绑 ${boundUsers.toLocaleString()} 人 · 未绑 ${Number(pc.unbound||0).toLocaleString()} 人`,'users'],
    ['sample_charts','样本谱面',`在池 ${Number(st.samples||0).toLocaleString()} 人 · 未入池 ${Number(st.unjoinable_samples||0).toLocaleString()} 人`,'samples']
   ];
   const privCardTotal=Number(st.private_card_users??(Number(st.rinnet_users||0)+Number(st.shironet_users||0)+Number(st.munet_users||0)));
   const provRows=[
    ['lxns','落雪 LXNS',Number(st.lxns_users||0),'is-lxns'],
    ['private_card',`私服卡号 (Rin ${Number(st.rinnet_users||0)} / Shiro ${Number(st.shironet_users||0)} / Mu ${Number(st.munet_users||0)})`,privCardTotal,'is-priv'],
    ['direct','直连',Number(st.direct_users||0),'is-direct'],
    ['json','JSON (MATE)',Number(st.json_users||0),'is-json'],
    ['fish','水鱼 Fish',Number(st.fish_users||0),'is-fish'],
    ['unbound','未绑定数据源',Number(pc.unbound||0),'is-unbound']
   ];
   const maxProv=Math.max(1,...provRows.map(r=>r[2]));
   const provDistHtml=provRows.map(([key,label,cnt,cls])=>{
    const pct=totalUsers>0?Math.round((cnt/totalUsers)*100):0;
    const barW=cnt>0?Math.max(2,Math.round((cnt/maxProv)*100)):0;
    return `<button type="button" class="ov-dist-row" data-jump-prov="${esc(key)}"><span class="ov-dist-head"><span class="ov-dist-name">${esc(label)}</span><span class="ov-dist-val"><b>${cnt.toLocaleString()}</b><small>${pct}%</small></span></span><progress class="ov-dist-bar ${cls}" max="100" value="${barW}"></progress></button>`;
   }).join('');
   const boardSummary=[
    ['rainbow','虹底',st.rainbow_users||0],
    ['platina','白金底',st.platina_users||0],
    ['gold','金底',st.gold_users||0],
    ['silver','银底',st.silver_users||0]
   ].map(([bk,bl,cnt])=>`<button type="button" class="admin-board-badge115 board-${bk}" data-jump-board="${bk}">${bl} ${Number(cnt).toLocaleString()}</button>`).join('');
   const warnBanner=Array.isArray(d.warnings)&&d.warnings.length
    ?`<div class="ov-warn-banner" role="status"><span>部分统计已降级读取：${esc(d.warnings.join(' · '))}</span><button type="button" data-refresh>重新同步</button></div>`
    :'';
   const mpPreview=Array.isArray(d.mpRooms?.preview)?d.mpRooms.preview:[];
   const mpPreviewHtml=mpPreview.length
    ?`<section class="panel admin-mp-overview-strip194"><div class="panel-head"><h3>实时联机房间（公开 ${mpSum.publicRooms} · 私密 ${mpSum.privateRooms} · 共 ${mpSum.totalPlayers} 人）</h3><button type="button" data-jump-view="rooms">查看全部</button></div>`
     +table(['房间 / 可见性','玩法与节奏','人数','实时进度'],mpPreview.map(rm=>`<tr><td><span class="admin-room-code194">${esc(rm.code)}</span> <b>${esc(rm.name)}</b><div class="admin-tag-strip115"><span class="admin-vis-badge194 ${rm.isPublic?'is-pub':'is-priv'}">${rm.isPublic?'公开':'私密'}</span></div></td><td><b>${esc(rm.modeLabel)}</b><small>${esc(rm.poolLabel)} · 线索 ${rm.clueSec}s</small></td><td class="number"><b>${rm.onlineCount}</b> / ${rm.playerCount} <small>在线 / 总人数</small></td><td><span class="admin-room-st194 is-${esc(rm.status)}">${esc(rm.statusLabel)}</span><small>${esc(rm.progressText)}</small></td></tr>`),'实时联机房间动态')
     +'</section>'
    :'';
   const auditHTML=`<div id="adminHealthAuditMount" class="health-audit-box"><div class="health-head"><b>运行与存储自检</b><span class="muted">正在异步检测…</span></div></div>`;
   $('#content').innerHTML=warnBanner
    +'<div class="stats-grid">'+heroCards.map(([k,label,sub,target])=>`<article class="stat"><div class="stat-head"><span>${esc(label)}</span><button type="button" class="stat-link" data-jump-view="${target}">查看 →</button></div><b>${Number(st[k]||0).toLocaleString()}</b><small class="stat-sub107">${esc(sub)}</small></article>`).join('')+'</div>'
    +'<div class="overview-grid">'
    +'<div class="ov-col-main">'
    +'<section class="panel"><div class="panel-head"><h3>数据源与玩家分布</h3><button type="button" data-jump-view="users">进入用户管理</button></div>'
    +'<div class="ov-dist-list">'+provDistHtml+'</div>'
    +'<div class="ov-sub-section"><div class="ov-sub-label">拥有底板</div><div class="overview-boards115">'+boardSummary+'</div></div>'
    +'<div class="stats-grid ov-mini-metrics">'
    +`<button type="button" class="stat ov-mini-chip" data-jump-anon><span>榜单匿名</span><b>${Number(st.anonymous_users||0).toLocaleString()}</b><small>不上榜 ${Number(st.opted_out_users||0)} · 隐等级 ${Number(st.hide_level_users||0)}</small></button>`
    +`<button type="button" class="stat ov-mini-chip" data-jump-view="samples"><span>无法加入样本</span><b>${Number(st.unjoinable_samples||0).toLocaleString()}</b><small>未绑定/不完整/非街机</small></button>`
    +`<button type="button" class="stat ov-mini-chip" data-jump-view="samples"><span>已撤回样本</span><b>${Number(st.withdrawn_samples||0).toLocaleString()}</b><small>在池样本 ${Number(st.samples||0).toLocaleString()} 人</small></button>`
    +'</div></section>'
    +mpPreviewHtml
    +'</div>'
    +'<div class="ov-col-side">'
    +'<section class="panel"><div class="panel-head"><h3>社区与实时动态</h3></div>'
    +'<div class="stats-grid ov-side-kpis">'
    +`<button type="button" class="stat ov-side-kpi" data-jump-view="feedback"><span>心愿留言</span><b>${Number(st.feedbacks||0).toLocaleString()}</b><small>评论 ${Number(st.feedback_comments||0)} 条</small></button>`
    +`<button type="button" class="stat ov-side-kpi" data-jump-view="announcements"><span>站内公告</span><b>${Number(st.announcements||0).toLocaleString()}</b><small>未读提醒同步</small></button>`
    +`<button type="button" class="stat ov-side-kpi" data-jump-view="rooms"><span>实时联机</span><b>${Number(mpSum.totalRooms||0).toLocaleString()}</b><small>在线 ${Number(mpSum.onlinePlayers||0)} / ${Number(mpSum.totalPlayers||0)} 人</small></button>`
    +(state.adminSession?.activityEconomy?`<button type="button" class="stat ov-side-kpi" data-jump-view="challenges"><span>待审课题</span><b>${Number(st.pending_challenge_reviews||0).toLocaleString()}</b><small>人工证明队列</small></button>`:'')
    +'</div>'
    +'<div class="ov-quick-grid"><button type="button" data-jump-view="traffic" class="primary">实时流量监控</button><button type="button" data-jump-view="qqbot">QQ 机器人</button><button type="button" data-jump-view="cloudflare">Cloudflare 监控</button><button type="button" data-jump-view="aliases">别名审计</button><button type="button" data-jump-view="leaderboard">榜单与匿名</button><button type="button" data-jump-view="audit">操作记录</button></div>'
    +'</section>'
    +'<section class="panel"><div class="panel-head"><h3>运行信息与维护</h3><a class="button" href="/api/admin/export">下载备份 ZIP</a></div>'
    +'<dl class="info-list"><dt>站点地址</dt><dd><a href="'+esc(d.site||'https://deepchuni.xyz')+'" target="_blank" rel="noopener">'+esc(String(d.site||'https://deepchuni.xyz').replace(/^https?:\/\//,''))+' ↗</a></dd><dt>系统版本</dt><dd class="mono-val">'+esc(d.version)+'</dd><dt>数据库</dt><dd class="mono-val">'+esc(d.database)+'</dd><dt>数据备份</dt><dd>含 SQL、密钥与图片关联（R2 需另备）</dd></dl>'
    +auditHTML
    +'</section>'
    +'</div>'
    +'</div>';
   api('/api/admin/console/health-audit','GET',null,{fresh:forceFresh}).then(ha=>{
    const box=$('#adminHealthAuditMount');if(!box||ticket!==state.request||state.view!=='overview')return;
    const hasIssues=(ha.pendingR2Cleanup||0)+(ha.ineligibleSamples||0)+(ha.belowFloorCharts||0)+(ha.missingSummaryMeta||0)+(ha.stuckRefreshes||0)>0;
    box.innerHTML=`<div class="health-head"><b>运行与存储自检</b><span class="health-badge ${hasIssues?'is-warn':'is-ok'}">${hasIssues?'发现待处理项':'状态正常'}</span></div>`
     +`<div class="health-metrics"><span>R2 待清理 <strong>${ha.pendingR2Cleanup}</strong>（${(ha.pendingR2Bytes/1024).toFixed(1)} KB）</span><span>不合格样本 <strong>${ha.ineligibleSamples}</strong></span><span>低分谱面 <strong>${ha.belowFloorCharts||0}</strong></span><span>缺摘要 <strong>${ha.missingSummaryMeta}</strong></span><span>卡住续期 <strong>${ha.stuckRefreshes}</strong></span></div>`
     +`<div class="action-strip"><button type="button" id="runHealthRepair" class="primary">清理 R2 并修复异常</button><button type="button" id="runBackfillSamples">全量重建样本池</button></div>`;
    if($('#runHealthRepair'))$('#runHealthRepair').onclick=async e=>{e.target.disabled=true;try{const rep=await api('/api/admin/console/health-repair','POST',{});status(`已清理 ${rep.cleanedR2||0} 条 R2 记录，移除 ${rep.removedSamples||0} 份不合格样本，清理 ${rep.removedCharts||0} 条低分谱面，补全 ${rep.backfilledMeta||0} 条摘要`);await view('overview',null,true);}catch(ex){status(ex.message,true);e.target.disabled=false;}};
    if($('#runBackfillSamples'))$('#runBackfillSamples').onclick=async e=>{e.target.disabled=true;try{let offset=0,enrolled=0,skipped=0,done=false;while(!done){const r=await api('/api/admin/console/backfill-samples','POST',{offset,limit:15,resetInvalid:offset===0});enrolled+=r.enrolled||0;skipped+=r.skipped||0;offset=r.nextOffset;done=r.done;status(`正在重算并重建样本：${Math.min(offset,r.totalUsers||offset)} / ${r.totalUsers||0}（已纳入 ${enrolled}）…`);}status(`样本池重建完成：纳入 ${enrolled} 份，跳过 ${skipped} 份`);await view('overview',null,true);}catch(ex){status(ex.message,true);e.target.disabled=false;}};
   }).catch(()=>{const box=$('#adminHealthAuditMount');if(box&&ticket===state.request)box.innerHTML='<div class="health-head"><b>运行与存储自检</b><span class="muted">自检信息暂不可用</span></div>';});
   return;
  }
  if(name==='rooms'){await roomsView194(ticket,forceFresh);return;}
  if(name==='traffic'&&typeof trafficView222==='function'){await trafficView222(ticket,forceFresh);return;}
  if(name==='qqbot'&&typeof qqbotView222==='function'){await qqbotView222(ticket,false);return;}
  if(name==='cloudflare'&&typeof cloudflareView222==='function'){await cloudflareView222(ticket,false);return;}
  if(name==='aliases'&&typeof aliasesView222==='function'){await aliasesView222(ticket);return;}
  if(name==='challenges'&&typeof challengesView==='function'){await challengesView(ticket,forceFresh);return;}
  if(name==='collectibles'&&typeof collectiblesAdminView==='function'){await collectiblesAdminView(ticket,forceFresh);return;}
  if(name==='users'){await users(ticket,forceFresh);return;}
  if(name==='motion-labels'){await motionLabelHistory(ticket);return;}
  if(name==='leaderboard'){await leaderboardView115(ticket,forceFresh);return;}
  if(name==='samples'){await samplesView115(ticket,forceFresh);return;}
  if(name==='feedback'){
   const [d,c]=await Promise.all([api('/api/admin/feedbacks'),api('/api/admin/console/wish-comments?page='+(state.commentPage||1))]);
   if(ticket!==state.request)return;
   $('#content').innerHTML='<section class="panel"><h3>心愿留言</h3>'+table(['编号 / 用户','内容','可见范围','时间','操作'],d.feedbacks.map(f=>'<tr><td>#'+Number(f.id)+'<small>'+esc(f.username||'访客')+'</small>'+(f.real_user_id?'<button type="button" class="social-realuser-btn" data-user="'+esc(f.real_user_id)+'">实名: '+esc(f.real_display_name||f.real_username)+'</button>':'')+'</td><td><div class="feedback-content">'+richAdminHtml(f.content)+'</div></td><td>'+(f.is_public?'公开':'仅管理员')+'</td><td>'+esc(f.created_at)+'</td><td><button class="danger" data-feedback="'+Number(f.id)+'">删除</button></td></tr>'))+'</section><section class="panel"><h3>玩家评论</h3>'+table(['编号 / 用户','评论','所属心愿','时间','操作'],c.rows.map(x=>'<tr><td>#'+Number(x.id)+'<small>'+esc(x.username)+'</small>'+(x.real_user_id?'<button type="button" class="social-realuser-btn" data-user="'+esc(x.real_user_id)+'">实名: '+esc(x.real_display_name||x.real_username)+'</button>':'')+'</td><td><div class="feedback-content">'+richAdminHtml(x.content)+'</div></td><td>#'+Number(x.feedback_id)+'<small>'+esc(window.DeepRichText?DeepRichText.excerpt(x.wish_content,60):x.wish_content.slice(0,60))+'</small></td><td>'+esc(x.created_at)+'</td><td><button class="danger" data-comment-delete="'+Number(x.id)+'">删除评论</button></td></tr>'))+pages(c.page,c.size,c.total,'comments')+'</section>';
   window.DeepRichText?.paint($('#content'));
   return;
  }
  if(name==='audit'){await auditView115(ticket);return;}
 }catch(e){
  if(ticket===state.request){status(e.message,true);$('#content').innerHTML='<div class="panel admin-error-state"><p>暂时无法读取此栏目。</p><p class="muted">'+esc(e.message||'请稍后重试')+'</p><button type="button" class="primary" data-refresh>重试</button></div>';}
 }
}

// Read-only revision log. Keep the cursor tied to its submitted filter and
// ignore a late response once the page, filter or detail dialog has changed.
async function motionLabelHistory(ticket){
 const base='/api/admin/console/motion-labels';
 const panel=document.createElement('section');
 panel.className='panel motion-history';
 panel.innerHTML=`
  <form class="motion-filters" aria-label="筛选谱面标记">
   <label>用户<input type="search" name="user" placeholder="用户名、昵称或 ID" maxlength="96"></label>
   <label>谱面编号<input name="chartKey" placeholder="如 504-3" pattern="[1-9][0-9]{0,5}-[234]" title="曲号加难度，2 为 EXP、3 为 MAS、4 为 ULT"></label>
   <label>小节<input type="number" name="measure" min="1" max="1000000" step="1" placeholder="全部"></label>
   <label>开始时间<input type="datetime-local" name="from"></label>
   <label>结束时间<input type="datetime-local" name="to"></label>
   <div><button type="submit" class="primary">查询</button><button type="reset">重置</button></div>
  </form>
  <div class="panel-head">
   <p class="motion-feedback muted" role="status"></p>
   <button type="button" class="motion-all" hidden>加载全部</button>
  </div>
  <div class="motion-revisions"></div>
  <div class="motion-paging" hidden>
   <span></span><button type="button">加载更多</button>
  </div>
  <dialog id="motionHistoryDetails" aria-labelledby="motionHistoryTitle" closedby="any">
   <div class="dialog-heading"><h2 id="motionHistoryTitle">标记明细</h2><button type="button" data-close="motionHistoryDetails">关闭</button></div>
   <div class="motion-diff"></div>
  </dialog>`;
 $('#content').replaceChildren(panel);
 const form=panel.querySelector('form'), feedback=panel.querySelector('.motion-feedback');
 const list=panel.querySelector('.motion-revisions'),pager=panel.querySelector('.motion-paging');
 const more=pager.querySelector('button'),loadAll=panel.querySelector('.motion-all');
 const dialog=panel.querySelector('dialog'),body=dialog.querySelector('.motion-diff');
 const seen=new Set(),saveIds=new Set(),cursors=new Set();
 let query='',nextCursor=null,total=null,tail=null,busy=false,latestList=0,latestDetail=0;
 const active=()=>ticket===state.request&&panel.isConnected;
 function identity(r,revision=r.revision){
  const chart=String(r.chartKey||''),[song,difficulty]=chart.split('-');
  const author=r.displayName||r.username||r.userId||'未知用户';
  const account=[r.username&&r.username!==author?'@'+r.username:'',r.userId&&r.userId!==author?r.userId:''].filter(Boolean).join(' · ');
  const title=r.chartTitle&&r.chartTitle!==chart?r.chartTitle:'曲目 '+song;
  return `<span><b>${esc(author)}</b><small>${esc(account)}</small></span>
    <span><b lang="ja">${esc(title)}</b><small>${esc(chart)} · ${esc(diff[Number(difficulty)]||'')} · 修订 ${esc(revision)}</small></span>`;
 }
 function numberedRanges(values,unit){
  const nums=[...new Set(values.map(Number))].sort((a,b)=>a-b);
  const spans=[];
  for(let i=0;i<nums.length;i++){
   const start=nums[i];
   while(nums[i+1]===nums[i]+1)i++;
   spans.push(nums[i]===start?start:start+'–'+nums[i]);
  }
  return spans.length?'第 '+spans.join('、')+' '+unit:'无'+unit+'编号';
 }
 const measures=values=>numberedRanges(values,'小节');
 function label(action){
  if(!action)return '<span class="muted">无标记</span>';
  const hands={L:'左手',R:'右手',BOTH:'双手'};
  const gestures={join:'并指拍',palm:'大掌拍',beat:'单掌接拍',sweep:'连续扫',glide:'随条',brush:'折返滑',flick:'整腕 Flick',palm_flick:'大掌 Flick',
   rub_protect:'保护搓',rub_ex:'黄键搓',rub_sustain:'贴板搓',press:'独立指压',counter:'对切',fixed_brace:'定掌',air_wave:'挥击',air_hold:'滞空',cloth:'布配置',air_dip:'短落弹回'};
  const segments=action.slideRelays??[];
  const ignored=segments.flatMap((s,i)=>s.ignoreMotion===true?[i+1]:[]);
  const parts=[hands[action.hand]||action.hand,gestures[action.subPrimitive]||action.subPrimitive||action.primitive,action.fingers?.join(' '),
   segments.length>1?'共 '+segments.length+' 段':'',ignored.length?'忽略'+numberedRanges(ignored,'段')+'动作':'',
   action.ignoreAirMotion?'AIR 借挥':'',
   action.ignoreHoldBody?'忽略 HOLD 动作':action.holdBodyPosture?'持条转掌':'',action.row&&action.row!=='auto'?({upper:'上排',lower:'下排',both:'双排'}[action.row]||action.row):'',
   action.slidePosition!=null?'条内位置 '+Math.round(action.slidePosition*10000)/100+'%':
    action.contactX!=null?'横向 X '+action.contactX:action.kind==='slide'?'条内位置自动':'',
   action.x!=null?'X '+action.x:'',action.zCm!=null?'高 '+action.zCm+' cm':'',action.deckV!=null?'纵向 '+action.deckV:'',
   action.ambiguous?'模糊':action.verified?'已核验':action.verified===false?'未核验':''];
  return esc(parts.filter(Boolean).join(' · ')||'已记录')+(action.comment?'<small>'+esc(action.comment)+'</small>':'');
 }
 function changeEntry(change){
  const target=change.noteId!=null?'#'+change.noteId+' '+String(change.kind||'').toUpperCase():'腕轨 '+(change.hand||'');
  const details=JSON.stringify({before:change.before,after:change.after},null,2);
  return `<li><div class="motion-point"><b>第 ${esc(change.measure)} 小节</b> · ${esc(target)} · ${(Number(change.ms)/1000).toFixed(3)} 秒</div>
    <div class="motion-pair"><div><small>修改前</small>${label(change.before)}</div><div><small>修改后</small>${label(change.after)}</div></div>
    <details><summary>完整字段</summary><pre>${esc(details)}</pre></details></li>`;
 }
 async function detail(record){
  const request=++latestDetail;
  const current=()=>active()&&dialog.open&&request===latestDetail;
  body.textContent='正在读取标记明细…';
  dialog.showModal();dialog.scrollTop=0;
  try{
   const {item}=await api(base+'/'+encodeURIComponent(record.id));
   if(!current())return;
   const changes=[...(item.changes||[]),...(item.anchorChanges||[])].sort((a,b)=>a.measure-b.measure||a.ms-b.ms);
   body.innerHTML=`<div class="motion-byline">${identity(item)}<span>${esc(date(item.createdAt))}</span></div>
     <p class="muted">记录 ${esc(item.id)} · ${esc(measures(item.measures||[]))}</p>
     <ol>${changes.map(changeEntry).join('')}</ol>`+(changes.length?'':'<p>本次没有音符或腕轨改动。</p>');
  }catch(e){if(current())body.textContent=e.message||'暂时无法读取详情'}
 }
 function saveButton(r){
  const button=document.createElement('button');
  button.type='button';button.className='motion-record motion-save';
  button.innerHTML=`${identity(r)}<span>${esc(measures(r.measures||[]))}<small>${Number(r.noteCount)||0} 个音符 · ${Number(r.anchorCount)||0} 个腕轨点</small></span>
    <span>${esc(date(r.createdAt))}<small>查看明细 ›</small></span>`;
  button.onclick=()=>detail(r);
  return button;
 }
 // batchStart is calculated before filtering. A gap in this chart's own
 // revisions also breaks the group, even if a measure filter hid the gap.
 function adjacent(newer,older){
  return newer.batchStart===false&&newer.userId===older.userId&&newer.chartKey===older.chartKey&&
   newer.geometrySha256===older.geometrySha256&&newer.revision===older.revision+1&&
   newer.createdAt>=older.createdAt&&newer.createdAt-older.createdAt<=300000;
 }
 function renderGroup({box,items}){
  const newest=items[0],oldest=items.at(-1);
  if(items.length===1){box.replaceChildren(saveButton(newest));return}
  const expanded=box.firstElementChild?.getAttribute('aria-expanded')==='true';
  const button=document.createElement('button'),saves=document.createElement('div');
  const count=new Set(items.map(r=>r.saveId||r.id)).size;
  button.type='button';button.className='motion-record motion-group';
  button.innerHTML=`${identity(newest,oldest.revision+'–'+newest.revision)}
    <span><b>共保存 ${count} 次</b>${count!==items.length?' · '+items.length+' 条修订':''}<small>${esc(measures(items.flatMap(r=>r.measures||[])))}</small></span>
    <span>${esc(date(newest.createdAt))}<small></small></span>`;
  function toggle(open){
   button.setAttribute('aria-expanded',String(open));
   button.querySelector('span:last-child small').textContent=open?'收起记录 ▴':'展开记录 ▾';
   if(open&&!saves.childElementCount)for(const item of items)saves.append(saveButton(item));
   saves.hidden=!open;
  }
  button.onclick=()=>toggle(saves.hidden);
  toggle(expanded);
  box.replaceChildren(button,saves);
 }
 function append(items){
  const changed=new Set();
  for(const r of items){
   if(seen.has(r.id))continue;
   seen.add(r.id);
   saveIds.add(JSON.stringify([r.userId,r.chartKey,r.geometrySha256,r.saveId||r.id]));
   if(!tail||!adjacent(tail.items.at(-1),r)){
    tail={box:document.createElement('div'),items:[]};
    list.append(tail.box);
   }
   tail.items.push(r);
   changed.add(tail);
  }
  for(const group of changed)renderGroup(group);
 }
 // Small histories open in full. Larger ones grow in place, including a
 // partially loaded group spanning a cursor boundary.
 const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
  if(!active())observer.disconnect();
  else if(entries.some(e=>e.isIntersecting)&&!busy&&nextCursor)load();
 },{rootMargin:'250px'}):null;
 async function load(filter,all=false){
  const reset=filter!==undefined;
  if(!active()||!reset&&(busy||!nextCursor))return;
  const request=++latestList;
  observer?.disconnect();
  if(reset){
   query=filter;nextCursor=null;total=null;tail=null;
   seen.clear();saveIds.clear();cursors.clear();list.replaceChildren();
   pager.hidden=loadAll.hidden=true;
   feedback.textContent='正在读取保存记录…';
  }
  busy=more.disabled=loadAll.disabled=true;
  more.textContent='加载中…';
  let failed=false;
  try{
   do{
    const params=new URLSearchParams(query);
    params.set('limit','50');
    if(nextCursor)params.set('cursor',nextCursor);
    const data=await api(base+'?'+params);
    if(!active()||request!==latestList)return;
    if(!Array.isArray(data.items)||data.nextCursor&&cursors.has(data.nextCursor))
     throw Error('记录分页异常，请重新查询。');
    if(total===null&&Number.isSafeInteger(data.total))total=data.total;
    append(data.items);
    nextCursor=data.nextCursor||null;
    if(nextCursor)cursors.add(nextCursor);
    const progress=seen.size+(total==null?'':' / '+total);
    feedback.textContent=seen.size?'已显示 '+progress+' 条修订 · '+saveIds.size+' 次保存，按时间倒序排列。':'没有符合条件的标记记录。';
    pager.querySelector('span').textContent=progress+' 条修订';
    pager.hidden=loadAll.hidden=!nextCursor;
   }while(nextCursor&&(all||reset&&total!==null&&total<=200));
  }catch(e){
   if(!active()||request!==latestList)return;
   failed=true;
   if(nextCursor)pager.querySelector('span').textContent='加载失败';
   feedback.textContent=(e.message||'暂时无法读取标记历史')+(seen.size?' 已保留 '+seen.size+' 条修订。':'');
  }finally{
   if(active()&&request===latestList){
    busy=more.disabled=loadAll.disabled=false;
    more.textContent=failed?'重试':'加载更多';
    if(nextCursor&&!failed)observer?.observe(pager);
   }
  }
 }
 form.onsubmit=e=>{
  e.preventDefault();
  const p=new URLSearchParams();
  for(const [key,value] of new FormData(form)){
   if(!value.trim())continue;
   const field=key==='from'||key==='to'?new Date(value).getTime()+(key==='to'?59999:0):value.trim();
   p.set(key,field);
  }
  if(p.has('from')&&p.has('to')&&+p.get('from')>+p.get('to')){
   feedback.textContent='结束时间不能早于开始时间。';return;
  }
  load(p.toString());
 };
 form.onreset=()=>load('');
 more.onclick=()=>load();
 loadAll.onclick=()=>load(undefined,true);
 await load('');
}

function renderRoomsTable194(data){
 const sum=data?.summary||{totalRooms:0,publicRooms:0,privateRooms:0,playingRooms:0,lobbyRooms:0,finishedRooms:0,totalPlayers:0,onlinePlayers:0,publicPlayers:0,privatePlayers:0,updatedAt:Date.now()};
 updateNavRoomsBadge194(sum.totalRooms);
 const allRooms=Array.isArray(data?.rooms)?data.rooms:[];
 const q=String(state.roomQ||'').trim().toLowerCase();
 const filtered=allRooms.filter(rm=>{
  if(state.roomVis==='public'&&!rm.isPublic)return false;
  if(state.roomVis==='private'&&rm.isPublic)return false;
  if(state.roomStatus==='playing'&&!['picking','playing','reveal'].includes(rm.status))return false;
  if(state.roomStatus==='lobby'&&rm.status!=='lobby')return false;
  if(state.roomStatus==='finished'&&rm.status!=='finished')return false;
  if(!q)return true;
  return String(rm.code||'').toLowerCase().includes(q)
   ||String(rm.name||'').toLowerCase().includes(q)
   ||String(rm.hostName||'').toLowerCase().includes(q)
   ||String(rm.modeLabel||'').toLowerCase().includes(q)
   ||(rm.players||[]).some(p=>String(p?.name||'').toLowerCase().includes(q));
 });
 const kpis=`<div class="stats-grid admin-rooms-kpis194">
  <article class="stat"><span>当前活跃房间</span><b>${Number(sum.totalRooms||0)}</b><small class="stat-sub107">对局中 ${sum.playingRooms||0} · 大厅准备 ${sum.lobbyRooms||0} · 已完赛 ${sum.finishedRooms||0}</small></article>
  <article class="stat"><span>公开房间</span><b>${Number(sum.publicRooms||0)}</b><small class="stat-sub107">大厅可见 · 共 ${sum.publicPlayers||0} 人在房</small></article>
  <article class="stat"><span>私密房间</span><b>${Number(sum.privateRooms||0)}</b><small class="stat-sub107">仅凭码/链接 · 共 ${sum.privatePlayers||0} 人在房</small></article>
  <article class="stat"><span>实时房内人数</span><b>${Number(sum.totalPlayers||0)}</b><small class="stat-sub107">近 60 秒在线 ${sum.onlinePlayers||0} 人</small></article>
 </div>`;
 const visTabs=[
  ['all','全部房间',sum.totalRooms||0],
  ['public','公开房间',sum.publicRooms||0],
  ['private','私密房间',sum.privateRooms||0]
 ].map(([k,lbl,cnt])=>`<button type="button" class="admin-prov-tab107 ${state.roomVis===k?'active':''}" data-room-vis="${k}"><span>${lbl}</span><b>${cnt}</b></button>`).join('');
 const updatedStr=new Date(Number(data?.serverNow||sum.updatedAt||Date.now())).toLocaleTimeString('zh-CN',{hour12:false});
 const bodyHtml=filtered.length
  ?table(['房间 / 可见性','玩法与节奏','人数与成员','实时进度','活跃与过期'],filtered.map(rm=>{
   const ttlMin=rm.expiresAt?Math.max(0,Math.ceil((rm.expiresAt-Date.now())/60000)):null;
   const membersHtml=(rm.players||[]).map(p=>`<span class="admin-room-member194 ${p.online?'is-on':'is-off'}" title="${p.online?'在线':'离线'} · ${p.score||0}分"><i class="admin-dot194"></i>${p.isHost?'[房主] ':''}${esc(p.name)}<em>${p.score||0}</em></span>`).join('');
   const pct=Math.max(0,Math.min(100,Number(rm.progressPct)||0));
   const remTxt=rm.remainingSec!=null?` · 剩余 ${rm.remainingSec}s`:'';
   return `<tr>
    <td><div><span class="admin-room-code194">${esc(rm.code)}</span> <b>${esc(rm.name)}</b></div><div class="admin-tag-strip115"><span class="admin-vis-badge194 ${rm.isPublic?'is-pub':'is-priv'}">${rm.isPublic?'公开':'私密'}</span><span class="badge">房主 ${esc(rm.hostName)}</span></div></td>
    <td><b>${esc(rm.modeLabel)}</b><small>${esc(rm.poolLabel)}</small><small>线索 ${rm.clueSec}s · 冲刺 ${rm.sprintSec}s · 揭晓 ${rm.revealSec}s · 单轮 ${rm.turnSec}s</small></td>
    <td><div class="number"><b>${rm.onlineCount}</b> / ${rm.playerCount} <small class="admin-inline-sub194">/ ${rm.maxPlayers} 人（在线/总）</small></div><div class="admin-room-members194">${membersHtml}</div></td>
    <td class="admin-room-prog-cell194"><div class="admin-room-prog-top194"><span class="admin-room-st194 is-${esc(rm.status)}">${esc(rm.statusLabel)}</span><small>${esc(rm.roundNo)}/${esc(rm.rounds)} 轮${esc(remTxt)}</small></div><div class="admin-room-prog-text194">${esc(rm.progressText)}</div><progress class="admin-room-prog194" max="100" value="${pct}"></progress></td>
    <td><small>更新：${esc(rm.updatedAt?date(rm.updatedAt):'—')}</small><small>创建：${esc(rm.createdAt?date(rm.createdAt):'—')}</small><small>${ttlMin!=null?`约 ${ttlMin} 分钟后过期`:'—'}</small></td>
   </tr>`;
  }))
  :`<p class="empty">${allRooms.length?'当前筛选下暂无匹配房间':'当前暂无活跃的联机房间'}</p>`;
 $('#content').innerHTML=kpis+`<section class="panel admin-rooms-panel194"><div class="admin-users-summary107"><div class="admin-prov-tabs107" role="tablist" aria-label="按房间可见性筛选">${visTabs}</div><div class="admin-rooms-right194"><label class="admin-auto-ref194"><input type="checkbox" id="adminRoomsAuto194"${state.roomAutoRefresh?' checked':''}><span>自动刷新 (10s)</span></label><span class="admin-visit-pill107">最近刷新 <b>${esc(updatedStr)}</b></span></div></div><div class="toolbar"><input id="adminRoomsSearch194" placeholder="搜索房间号、房名、房主、玩法或成员昵称" value="${esc(state.roomQ)}"><select id="adminRoomsStatus194" aria-label="筛选房间状态"><option value="all"${state.roomStatus==='all'?' selected':''}>全部状态</option><option value="playing"${state.roomStatus==='playing'?' selected':''}>仅进行中 (${sum.playingRooms||0})</option><option value="lobby"${state.roomStatus==='lobby'?' selected':''}>仅大厅准备 (${sum.lobbyRooms||0})</option><option value="finished"${state.roomStatus==='finished'?' selected':''}>仅已完赛 (${sum.finishedRooms||0})</option></select><button type="button" class="primary" id="adminRoomsReload194">立即刷新</button></div>${bodyHtml}<p class="note">数据直连实时房间状态（包含全部公开与私密房间），不含任何玩家凭证或未揭晓曲目答案。无人活跃 45 分钟后自动过期清理。</p></section>`;
 if($('#adminRoomsSearch194'))$('#adminRoomsSearch194').oninput=e=>{state.roomQ=e.target.value;renderRoomsTable194(state.roomsCache);};
 if($('#adminRoomsStatus194'))$('#adminRoomsStatus194').onchange=e=>{state.roomStatus=e.target.value;renderRoomsTable194(state.roomsCache);};
 if($('#adminRoomsAuto194'))$('#adminRoomsAuto194').onchange=e=>{state.roomAutoRefresh=Boolean(e.target.checked);if(state.roomAutoRefresh)scheduleRoomsAuto194();else stopRoomsTimer194();};
 if($('#adminRoomsReload194'))$('#adminRoomsReload194').onclick=()=>{roomsView194(++state.request,true);};
}
function scheduleRoomsAuto194(){
 stopRoomsTimer194();
 if(state.view!=='rooms'||!state.roomAutoRefresh||document.hidden)return;
 state.roomTimer=setTimeout(()=>{
  if(state.view==='rooms'&&state.roomAutoRefresh&&!document.hidden){
   roomsView194(++state.request,true,true);
  }
 },10000);
}
async function roomsView194(ticket=++state.request,forceFresh=true,silent=false){
 stopRoomsTimer194();
 try{
  const d=await api('/api/admin/console/mp-rooms','GET',null,{fresh:true});
  if(ticket!==state.request||state.view!=='rooms')return;
  state.roomsCache=d;
  renderRoomsTable194(d);
  scheduleRoomsAuto194();
 }catch(err){
  if(!silent&&ticket===state.request)throw err;
  if(state.view==='rooms'&&state.roomAutoRefresh)scheduleRoomsAuto194();
 }
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)stopRoomsTimer194();
 else if(state.view==='rooms'&&state.roomAutoRefresh)roomsView194(++state.request,true,true);
});

async function users(ticket=++state.request,forceFresh=false){
 const d=await api(buildUsersQuery115(),'GET',null,{fresh:forceFresh});
 if(ticket!==state.request)return;
 const pc=d.providerCounts||{all:d.total,lxns:0,fish:0,direct:0,private_card:0,rinnet:0,shironet:0,munet:0,json:0,csv:0,unbound:0};
 const prc=d.privacyCounts||{all:pc.all,public:0,anonymous:0,off:0,hideLevel:0};
 const bc=d.boardCounts||{all:pc.all,rainbow:0,platina:0,gold:0,silver:0,none:0};
 const sc=d.sampleStatusCounts||{all:pc.all,enrolled:0,withdrawn:0,unjoinable:0};
 const vs=d.visitSummary||{totalVisits:0,visitedToday:0,visited7d:0};
 const provTabs=[
  ['all','全部玩家',pc.all||0],
  ['lxns','落雪 LXNS',pc.lxns||0],
  ['fish','水鱼 Fish',pc.fish||0],
  ['direct','直连',pc.direct||0],
  ['private_card','私服卡号',pc.private_card??((pc.rinnet||0)+(pc.shironet||0)+(pc.munet||0))],
  ['munet','MuNET',pc.munet||0],
  ['json','JSON (MATE)',pc.json||0],
  ['unbound','未绑定',pc.unbound||0]
 ].map(([key,label,cnt])=>`<button type="button" class="admin-prov-tab107 ${state.provider===key&&state.privacy!=='anonymous'?'active':''}" data-prov-filter="${key}"><span>${label}</span><b>${Number(cnt).toLocaleString()}</b></button>`).join('')
 +`<button type="button" class="admin-prov-tab107 is-anon-shortcut115 ${state.privacy==='anonymous'?'active':''}" data-quick-anon><span>匿名上榜</span><b>${Number(prc.anonymous||0).toLocaleString()}</b></button>`;

 const bands=d.ratingBands||[];
 const maxBandCount=Math.max(1,...bands.filter(b=>b.band!=='unrated').map(b=>b.count||0));
 const ratedCount=bands.filter(b=>b.band!=='unrated').reduce((s,b)=>s+(b.count||0),0);
 const bandsHtml=bands.length?`<div class="admin-bands-panel107"><div class="admin-bands-head107"><div><strong>玩家 Rating 分段统计（每 0.1 一段）</strong><span>共 ${ratedCount} 名已定级玩家 · 点击分段快速筛选</span></div><div class="admin-bands-actions115">${state.ratingBand!=='all'?`<button type="button" class="admin-band-reset107" data-band-filter="all">✕ 清除分段（${esc(state.ratingBand==='unrated'?'未定级':state.ratingBand+'0~'+state.ratingBand+'9')}）</button>`:''}<button type="button" data-toggle-bands>${state.bandsOpen?'收起分段图 ▴':'展开分段图 ▾'}</button></div></div>${state.bandsOpen?`<div class="admin-bands-grid107">${bands.map(b=>{
  const isUnrated=b.band==='unrated';
  const pct=isUnrated?0:Math.max(6,Math.round((b.count/maxBandCount)*100));
  const tier=isUnrated?'tier-unrated':ratingTierClass107(b.min);
  const srcParts=[];
  if(b.lxns)srcParts.push(`落雪 ${b.lxns}`);
  if(b.fish)srcParts.push(`水鱼 ${b.fish}`);
  if(b.direct)srcParts.push(`直连 ${b.direct}`);
  const privBandCnt=b.private_card??((b.rinnet||0)+(b.shironet||0)+(b.munet||0));
  if(privBandCnt)srcParts.push(`私服卡号 ${privBandCnt}${b.munet?` (MuNET ${b.munet})`:''}`);
  if(b.json)srcParts.push(`JSON ${b.json}`);
  const barHtml=isUnrated?'':`<progress class="band-bar-progress" max="100" value="${pct}"></progress>`;
  return `<button type="button" class="admin-band-chip107 ${tier} ${state.ratingBand===b.band?'active':''}" data-band-filter="${esc(b.band)}" title="点击筛选 ${esc(b.label)} 分段玩家"><div class="band-top107"><span class="band-label107">${esc(b.label)}</span><b class="band-count107">${b.count} 人</b></div>${barHtml}<small class="band-src-meta107">${srcParts.length?srcParts.join(' · '):(isUnrated?'暂无有效定数成绩':'—')}</small></button>`;
 }).join('')}</div>`:''}</div>`:'';

 const advCount=activeAdvFilterCount115();
 const advHtml=`<div class="admin-adv-wrap115"><div class="admin-adv-head115"><div class="admin-adv-title115"><span>多维高级筛选</span>${advCount?`<span class="admin-adv-active-count115">已启用 ${advCount} 项</span>`:'<span class="muted">隐私 · 底板 · 样本 · 活跃度 · Rating 区间</span>'}</div><div class="admin-adv-actions"><button type="button" data-toggle-adv>${state.advOpen?'收起筛选':'展开筛选'}</button><button type="button" id="exportUsersCsv115">导出 CSV</button></div></div>${state.advOpen?`<div class="admin-adv-grid115">
  <label class="admin-adv-field115">榜单隐私<select id="adminPrivacyFilter">
   <option value="all"${state.privacy==='all'?' selected':''}>全部 (${prc.all})</option>
   <option value="anonymous"${state.privacy==='anonymous'?' selected':''}>匿名上榜 (${prc.anonymous})</option>
   <option value="off"${state.privacy==='off'?' selected':''}>不参与排名 (${prc.off})</option>
   <option value="public"${state.privacy==='public'?' selected':''}>公开上榜 (${prc.public})</option>
   <option value="hide_level"${state.privacy==='hide_level'?' selected':''}>已隐藏等级 (${prc.hideLevel})</option>
  </select></label>
  <label class="admin-adv-field115">拥有底板<select id="adminBoardFilter">
   <option value="all"${state.board==='all'?' selected':''}>全部底板 (${bc.all})</option>
   <option value="rainbow"${state.board==='rainbow'?' selected':''}>虹底 (${bc.rainbow})</option>
   <option value="platina"${state.board==='platina'?' selected':''}>白金底 (${bc.platina})</option>
   <option value="gold"${state.board==='gold'?' selected':''}>金底 (${bc.gold})</option>
   <option value="silver"${state.board==='silver'?' selected':''}>银底 (${bc.silver})</option>
   <option value="none"${state.board==='none'?' selected':''}>无底板 (${bc.none})</option>
  </select></label>
  <label class="admin-adv-field115">样本池状态<select id="adminSampleStatusFilter">
   <option value="all"${state.sampleStatus==='all'?' selected':''}>全部 (${sc.all})</option>
   <option value="enrolled"${state.sampleStatus==='enrolled'?' selected':''}>已入池 (${sc.enrolled})</option>
   <option value="withdrawn"${state.sampleStatus==='withdrawn'?' selected':''}>已撤回 (${sc.withdrawn})</option>
   <option value="unjoinable"${state.sampleStatus==='unjoinable'?' selected':''}>无法加入 (${sc.unjoinable})</option>
  </select></label>
  <label class="admin-adv-field115">活跃与同步<select id="adminActivityFilter">
   <option value="all"${state.activity==='all'?' selected':''}>全部时间</option>
   <option value="today"${state.activity==='today'?' selected':''}>24 小时内活跃</option>
   <option value="7d"${state.activity==='7d'?' selected':''}>7 天内活跃</option>
   <option value="30d"${state.activity==='30d'?' selected':''}>30 天内活跃</option>
   <option value="synced_7d"${state.activity==='synced_7d'?' selected':''}>7 天内同步成绩</option>
   <option value="inactive_30d"${state.activity==='inactive_30d'?' selected':''}>超过 30 天未活跃</option>
   <option value="never_synced"${state.activity==='never_synced'?' selected':''}>从未同步成绩</option>
  </select></label>
  <label class="admin-adv-field115">Rating 区间<div class="admin-range-pair115"><input id="adminMinRating" type="number" step="0.01" min="0" max="18" placeholder="最低" value="${esc(state.minRating)}"><span>~</span><input id="adminMaxRating" type="number" step="0.01" min="0" max="18" placeholder="最高" value="${esc(state.maxRating)}"></div></label>
  <label class="admin-adv-field115">最低谱面数<input id="adminMinScores" type="number" step="1" min="0" placeholder="例如 500" value="${esc(state.minScores)}"></label>
  <label class="admin-adv-field115">联系 QQ<select id="adminHasQQFilter">
   <option value="all"${state.hasQQ==='all'?' selected':''}>不限</option>
   <option value="yes"${state.hasQQ==='yes'?' selected':''}>已填写 QQ</option>
   <option value="no"${state.hasQQ==='no'?' selected':''}>未填写 QQ</option>
  </select></label>
 </div>`:''}</div>`;

 $('#content').innerHTML='<section class="panel"><div class="admin-users-summary107"><div class="admin-prov-tabs107" role="tablist" aria-label="按数据源与匿名分类玩家">'+provTabs+'</div><div class="admin-visit-pill107">累计访问 <b>'+Number(vs.totalVisits||0).toLocaleString()+'</b> 次 · 24h 活跃 <b>'+Number(vs.visitedToday||0)+'</b> 人 · 7日活跃 <b>'+Number(vs.visited7d||0)+'</b> 人</div></div>'+bandsHtml+advHtml+'<form id="userSearchForm" class="toolbar"><input id="userSearch" aria-label="搜索用户" placeholder="搜用户名、昵称、匿名代号、好友码、QQ 或账号ID" value="'+esc(state.q)+'"><button type="submit" class="primary">搜索</button><button type="button" data-clear-search>重置筛选</button><label class="admin-sort-label">分段<select id="adminRatingBandSelect"><option value="all"'+(state.ratingBand==='all'?' selected':'')+'>全部 Rating 分段</option>'+bands.map(b=>'<option value="'+esc(b.band)+'"'+(state.ratingBand===b.band?' selected':'')+'>'+esc(b.label)+' ('+b.count+'人)</option>').join('')+'</select></label><label class="admin-sort-label">排序<select id="adminUserSort">'+[['last_visit','最近访问'],['visit_count','访问次数'],['rating','玩家 Rating'],['fitted_rating','拟合 B50'],['score_count','已游玩谱面'],['last_sync','最近同步'],['registered','注册时间'],['last_bound','最近绑定']].map(([id,label])=>'<option value="'+id+'"'+(state.sort===id?' selected':'')+'>'+label+'</option>').join('')+'</select></label><button type="button" id="adminUserDirection">'+(state.direction==='asc'?'↑ 升序':'↓ 降序')+'</button></form>'+table(['用户与隐私','数据源 / 玩家档案','Rating / 拟合 B50','访问与活跃','最近同步 / 注册','操作'],d.users.map(u=>{
  const provBadges=(u.providers&&u.providers.length)?u.providers.map(providerBadge107).join(' '):providerBadge107('none');
  const playerSub=u.playerName?`<small class="admin-player-sub107">${esc(u.playerName)}${u.scoreCount?` · ${u.scoreCount} 谱面`:''}</small>`:(u.source_count?`<small class="admin-player-sub107">已绑 ${u.source_count} 份档案</small>`:'');
  const tagStrip='<div class="admin-tag-strip115">'+privacyBadges115(u.leaderboardPrivacy,false)+(u.board&&u.board!=='none'?boardBadge115(u.board):'')+sampleBadge115(u.sampleStatus)+(u.anonWishCount||u.anonCommentCount?'<span class="badge">匿名发言 '+(Number(u.anonWishCount||0)+Number(u.anonCommentCount||0))+'</span>':'')+'</div>';
  const ratingCell=(u.rating!=null&&Number.isFinite(Number(u.rating)))
   ?`<div class="admin-rating-cell107 ${ratingTierClass107(u.rating)}"><b>${Number(u.rating).toFixed(2)}</b><span class="admin-rating-scope107">${esc(u.ratingScopeLabel||'B50')}</span></div>${u.fittedRating!=null?`<small>拟合 B50: <b>${Number(u.fittedRating).toFixed(2)}</b></small>`:''}<button type="button" class="admin-band-mini107" data-band-filter="${esc(u.ratingBand)}" title="筛选该 0.1 分段">${esc(u.ratingBandLabel)}</button>`
   :'<span class="muted">未定级</span>';
  const rowCls=u.leaderboardPrivacy?.mode==='anonymous'?' class="admin-lb-row-anon115"':'';
  return '<tr'+rowCls+'><td><button class="user-name-link" data-user="'+esc(u.id)+'">'+esc(u.display_name)+'</button><small>@'+esc(u.username)+(u.qq?' · QQ '+esc(u.qq):'')+'</small>'+tagStrip+'</td><td><div class="admin-prov-cell107">'+provBadges+'</div>'+playerSub+'</td><td class="number">'+ratingCell+'</td><td class="number"><b class="admin-visit-num107">'+Number(u.visit_count||0).toLocaleString()+'</b> <small>次访问'+(u.login_count?` · 登录 ${u.login_count} 次`:'')+'</small><small>访问: '+esc(u.last_visit_at?date(u.last_visit_at):'尚未记录')+'</small></td><td><div>'+esc(u.last_sync?date(u.last_sync):'尚未同步')+'</div><small>注册: '+esc(date(u.created_at))+'</small></td><td><button data-user="'+esc(u.id)+'">查看资料卡</button></td></tr>';
 }))+pages(d.page,d.size,d.total,'users')+(d.total?'':'<p class="empty">没有符合当前多维筛选条件的用户</p>')+'</section>';

 $('#adminUserSort').onchange=async e=>{state.sort=e.target.value;state.page=1;try{await users();}catch(error){status(error.message,true);}};
 $('#adminRatingBandSelect').onchange=async e=>{state.ratingBand=e.target.value;state.page=1;try{await users();}catch(error){status(error.message,true);}};
 $('#adminUserDirection').onclick=async()=>{state.direction=state.direction==='desc'?'asc':'desc';state.page=1;try{await users();}catch(error){status(error.message,true);}};
 const bindAdv=(sel,key)=>{const el=$(sel);if(el)el.onchange=async e=>{state[key]=e.target.value;state.page=1;try{await users();}catch(err){status(err.message,true);}};};
 bindAdv('#adminPrivacyFilter','privacy');
 bindAdv('#adminBoardFilter','board');
 bindAdv('#adminSampleStatusFilter','sampleStatus');
 bindAdv('#adminActivityFilter','activity');
 bindAdv('#adminHasQQFilter','hasQQ');
 bindAdv('#adminMinRating','minRating');
 bindAdv('#adminMaxRating','maxRating');
 bindAdv('#adminMinScores','minScores');
 if($('#exportUsersCsv115'))$('#exportUsersCsv115').onclick=async e=>{
  const btn=e.currentTarget;btn.disabled=true;
  try{
   const exp=await api(buildUsersQuery115({page:1,size:1000}));
   const cols=['账号ID','用户名','显示名','玩家昵称','数据源','底板','国服/MATE Rating','拟合B50','谱面数','榜单隐私','匿名代号','隐藏等级','样本状态','访问次数','最近访问','最近同步','注册时间','QQ'];
   const csvEsc=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
   const lines=[cols.map(csvEsc).join(',')];
   for(const u of exp.users||[]){
    const lp=u.leaderboardPrivacy||{};
    lines.push([u.id,u.username,u.display_name,u.playerName||'',(u.providers||[]).join('/'),boardLabels115[u.board||'none']||'',u.rating??'',u.fittedRating??'',u.scoreCount||0,lp.mode==='anonymous'?'匿名上榜':lp.mode==='off'?'不参与排名':'公开上榜',lp.mode==='anonymous'?lp.anonDisplayName:'',lp.hideLevel?'是':'否',u.sampleStatus||'',u.visit_count||0,u.last_visit_at?date(u.last_visit_at):'',u.last_sync?date(u.last_sync):'',date(u.created_at),u.qq||''].map(csvEsc).join(','));
   }
   const blob=new Blob(['\ufeff'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'});
   const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='deepchuni-users-'+new Date().toISOString().slice(0,10)+'.csv';document.body.append(a);a.click();a.remove();
   setTimeout(()=>URL.revokeObjectURL(a.href),4000);
   status('已导出 '+(exp.users||[]).length+' 条筛选用户记录为 CSV');
  }catch(err){status(err.message,true);}finally{btn.disabled=false;}
 };
}

async function leaderboardView115(ticket=++state.request,forceFresh=false){
 const tabKey=['anon_users','lb_op','lb_rating','anon_social'].includes(state.lbTab)?state.lbTab:'anon_users';
 const [anonData,lbData]=await Promise.all([
  api('/api/admin/console/anonymous','GET',null,{fresh:forceFresh}),
  (tabKey==='lb_op'||tabKey==='lb_rating')?api('/api/admin/console/leaderboard?type='+(tabKey==='lb_rating'?'rating':'op'),'GET',null,{fresh:forceFresh}):Promise.resolve(null)
 ]);
 if(ticket!==state.request)return;
 const sum=anonData.summary||{anonymous:0,off:0,hideLevel:0,anonWishes:0,anonComments:0};
 const subNav=`<div class="admin-subtabs106">
  <button type="button" class="${tabKey==='anon_users'?'active':''}" data-lb-tab="anon_users">匿名与隐私用户 (${sum.anonymous} 匿名 / ${sum.off} 不上榜)</button>
  <button type="button" class="${tabKey==='lb_op'?'active':''}" data-lb-tab="lb_op">OP 榜实名透视</button>
  <button type="button" class="${tabKey==='lb_rating'?'active':''}" data-lb-tab="lb_rating">Rating 榜实名透视</button>
  <button type="button" class="${tabKey==='anon_social'?'active':''}" data-lb-tab="anon_social">匿名心愿与评论 (${sum.anonWishes + sum.anonComments})</button>
 </div>`;

 let bodyHtml='';
 if(tabKey==='anon_users'){
  const q=state.lbQ.trim().toLowerCase();
  const rows=(anonData.privacyUsers||[]).filter(u=>{
   if(state.lbAnonFilter==='anonymous'&&u.leaderboardPrivacy?.mode!=='anonymous')return false;
   if(state.lbAnonFilter==='off'&&u.leaderboardPrivacy?.mode!=='off')return false;
   if(state.lbAnonFilter==='hide_level'&&!u.leaderboardPrivacy?.hideLevel)return false;
   if(state.lbAnonFilter==='social'&&!(u.anonWishCount||u.anonCommentCount))return false;
   if(!q)return true;
   return String(u.username||'').toLowerCase().includes(q)
    ||String(u.display_name||'').toLowerCase().includes(q)
    ||String(u.playerName||'').toLowerCase().includes(q)
    ||String(u.leaderboardPrivacy?.anonDisplayName||'').toLowerCase().includes(q);
  });
  bodyHtml=`<div class="toolbar">
   <input id="lbAnonSearch115" placeholder="搜索真实用户名、游戏昵称或匿名代号（如大肥鹅）" value="${esc(state.lbQ)}">
   <select id="lbAnonFilter115">
    <option value="all"${state.lbAnonFilter==='all'?' selected':''}>全部隐私/匿名账号 (${(anonData.privacyUsers||[]).length})</option>
    <option value="anonymous"${state.lbAnonFilter==='anonymous'?' selected':''}>仅匿名上榜 (${sum.anonymous})</option>
    <option value="off"${state.lbAnonFilter==='off'?' selected':''}>仅不参与排名 (${sum.off})</option>
    <option value="hide_level"${state.lbAnonFilter==='hide_level'?' selected':''}>仅隐藏等级 (${sum.hideLevel})</option>
    <option value="social"${state.lbAnonFilter==='social'?' selected':''}>有匿名心愿/评论</option>
   </select>
   <button type="button" data-refresh>刷新</button>
  </div>`+(rows.length?table(['真实用户','游戏档案 / 底板','榜单隐私与匿名代号','Rating','匿名发言','最近活跃','操作'],rows.map(u=>{
   const lp=u.leaderboardPrivacy||{};
   const isAnon=lp.mode==='anonymous';
   return '<tr'+(isAnon?' class="admin-lb-row-anon115"':'')+'><td><button class="user-name-link" data-user="'+esc(u.id)+'">'+esc(u.display_name)+'</button><small>@'+esc(u.username)+'</small></td><td><div>'+esc(u.playerName||'未绑定')+'</div><div class="admin-tag-strip115">'+(u.providers||[]).map(providerBadge107).join(' ')+(u.board&&u.board!=='none'?boardBadge115(u.board):'')+'</div></td><td><div class="admin-tag-strip115">'+privacyBadges115(lp,false)+'</div></td><td class="number">'+(u.rating!=null?Number(u.rating).toFixed(2):'—')+'</td><td class="number">'+(u.anonWishCount||u.anonCommentCount?`心愿 ${u.anonWishCount} · 评 ${u.anonCommentCount}`:'—')+'</td><td><small>访问: '+esc(u.last_visit_at?date(u.last_visit_at):'—')+'</small><small>同步: '+esc(u.last_sync?date(u.last_sync):'—')+'</small></td><td><button data-user="'+esc(u.id)+'">查看资料卡</button></td></tr>';
  })):'<p class="empty">当前筛选下没有匹配的隐私或匿名用户</p>');
 }else if(tabKey==='lb_op'||tabKey==='lb_rating'){
  const isOp=tabKey==='lb_op';
  const q=state.lbQ.trim().toLowerCase();
  const rows=(lbData?.rows||[]).filter(r=>{
   if(state.lbOnlyAnon&&r.mode!=='anonymous')return false;
   if(!q)return true;
   return String(r.publicName||'').toLowerCase().includes(q)
    ||String(r.playerName||'').toLowerCase().includes(q)
    ||String(r.username||'').toLowerCase().includes(q)
    ||String(r.displayName||'').toLowerCase().includes(q);
  });
  bodyHtml=`<div class="toolbar">
   <input id="lbAnonSearch115" placeholder="搜索榜单排名、匿名代号、真实玩家名或 @用户名" value="${esc(state.lbQ)}">
   <button type="button" class="${state.lbOnlyAnon?'primary':''}" data-lb-only-anon>${state.lbOnlyAnon?'✓ 仅看匿名上榜 ('+(lbData?.anonymousInTop100||0)+')':'仅看匿名上榜 ('+(lbData?.anonymousInTop100||0)+')'}</button>
   <button type="button" data-refresh>刷新快照</button>
  </div>
  <p class="note admin-note-mb">快照日期：<b>${esc(lbData?.dayKey||'—')}</b> · 有效入榜 <b>${Number(lbData?.totalEligible||0)}</b> 人 · Top 100 中匿名 <b>${Number(lbData?.anonymousInTop100||0)}</b> 人 · 全部匿名上榜 <b>${Number(lbData?.totalAnonymousRanked||0)}</b> 人 · 不参与排名 <b>${Number(lbData?.optedOutCount||0)}</b> 人。</p>`
  +(rows.length?table(['排名','公开榜单展示名','真实用户（仅后台可见）','底板',isOp?'OP / 达成率':'国服 Rating','操作'],rows.map(r=>{
   const isAnon=r.mode==='anonymous';
   const scoreText=isOp?`<b>${r.op!=null?Number(r.op).toFixed(2):'—'}</b><small>${r.opPct!=null?Number(r.opPct).toFixed(2)+'%':'—'}</small>`:`<b>${r.rating!=null?Number(r.rating).toFixed(2):'—'}</b>`;
   return '<tr'+(isAnon?' class="admin-lb-row-anon115"':'')+'><td class="number">#'+r.rank+(r.tied?' <small>并列</small>':'')+'</td><td><b>'+esc(r.publicName)+'</b><div class="admin-tag-strip115">'+(isAnon?'<span class="admin-priv-badge115 priv-anon">匿名上榜</span>':'<span class="admin-priv-badge115 priv-public">公开</span>')+(r.hideLevel?'<span class="admin-priv-badge115 priv-hidelv">隐藏等级</span>':'')+(r.sourceOrigin?providerBadge107(r.sourceOrigin):'')+'</div></td><td><button class="user-name-link" data-user="'+esc(r.userId)+'">'+esc(r.playerName||r.displayName)+'</button><small>@'+esc(r.username)+' · 显示名 '+esc(r.displayName)+'</small></td><td>'+boardBadge115(r.board)+'</td><td class="number">'+scoreText+'</td><td><button data-user="'+esc(r.userId)+'">查看资料卡</button></td></tr>';
  })):'<p class="empty">当前筛选条件下无匹配上榜记录</p>');
  if((lbData?.optedOut||[]).length&&!state.lbOnlyAnon&&!q){
   bodyHtml+='<h3 class="admin-sub-h3">已设为「不参与排名」的符合条件玩家 ('+lbData.optedOut.length+')</h3>'+table(['真实用户','游戏昵称','底板','OP / Rating','操作'],lbData.optedOut.map(o=>'<tr><td><button class="user-name-link" data-user="'+esc(o.userId)+'">'+esc(o.displayName)+'</button><small>@'+esc(o.username)+'</small></td><td>'+esc(o.playerName)+(o.sourceOrigin?' '+providerBadge107(o.sourceOrigin):'')+'</td><td>'+boardBadge115(o.board)+'</td><td class="number">'+(o.opPct!=null?Number(o.opPct).toFixed(2)+'%':'—')+' / '+(o.rating!=null?Number(o.rating).toFixed(2):'—')+'</td><td><button data-user="'+esc(o.userId)+'">查看资料卡</button></td></tr>'));
  }
 }else{
  const wishes=anonData.anonWishes||[],comments=anonData.anonComments||[];
  bodyHtml='<h3 class="admin-sub-h3-tight">匿名心愿 ('+wishes.length+')</h3>'
   +(wishes.length?table(['编号 / 匿名代号','真实提交账号','内容','范围','时间'],wishes.map(w=>'<tr><td>#'+w.id+'<small>'+esc(w.username||w.anon_avatar_name||'匿名')+'</small></td><td>'+(w.user_id?'<button class="user-name-link" data-user="'+esc(w.user_id)+'">'+esc(w.real_display_name||w.real_username)+'</button><small>@'+esc(w.real_username)+'</small>':'<span class="muted">游客</span>')+'</td><td><div class="feedback-content">'+richAdminHtml(w.content)+'</div></td><td>'+(w.is_public?'公开':'仅管理员')+'</td><td>'+esc(w.created_at)+'</td></tr>')):'<p class="empty">暂无匿名心愿</p>')
   +'<h3 class="admin-sub-h3">匿名评论 ('+comments.length+')</h3>'
   +(comments.length?table(['编号 / 匿名代号','真实提交账号','评论内容','所属心愿','时间'],comments.map(c=>'<tr><td>#'+c.id+'<small>'+esc(c.username||'匿名')+'</small></td><td>'+(c.user_id?'<button class="user-name-link" data-user="'+esc(c.user_id)+'">'+esc(c.real_display_name||c.real_username)+'</button><small>@'+esc(c.real_username)+'</small>':'<span class="muted">游客</span>')+'</td><td><div class="feedback-content">'+richAdminHtml(c.content)+'</div></td><td>#'+c.feedback_id+'<small>'+esc(window.DeepRichText?DeepRichText.excerpt(c.wish_content,48):(c.wish_content||'').slice(0,48))+'</small></td><td>'+esc(c.created_at)+'</td></tr>')):'<p class="empty">暂无匿名评论</p>');
 }

 $('#content').innerHTML='<section class="panel"><div class="admin-users-summary107"><h3 class="admin-zero-mb194">榜单隐私与匿名用户透视</h3><div class="admin-visit-pill107">匿名上榜 <b>'+sum.anonymous+'</b> 人 · 不参与排名 <b>'+sum.off+'</b> 人 · 隐藏等级 <b>'+sum.hideLevel+'</b> 人</div></div>'+subNav+bodyHtml+'</section>';
 window.DeepRichText?.paint($('#content'));
 if($('#lbAnonFilter115'))$('#lbAnonFilter115').onchange=e=>{state.lbAnonFilter=e.target.value;leaderboardView115();};
 if($('#lbAnonSearch115'))$('#lbAnonSearch115').oninput=e=>{state.lbQ=e.target.value;leaderboardView115();};
}

async function samplesView115(ticket=++state.request,forceFresh=false){
 const d=await api('/api/admin/samples','GET',null,{fresh:forceFresh});
 if(ticket!==state.request)return;
 const sum=d.summary||{enrolled:d.total||0,unjoinable:(d.unjoinable||[]).length,withdrawn:(d.withdrawn||[]).length};
 const tabKey=['enrolled','unjoinable','withdrawn'].includes(state.sampleTab)?state.sampleTab:'enrolled';
 const q=state.sampleQ.trim().toLowerCase();
 const subNav=`<div class="admin-subtabs106"><button type="button" class="${tabKey==='enrolled'?'active':''}" data-sample-tab="enrolled">已纳入样本 (${sum.enrolled})</button><button type="button" class="${tabKey==='unjoinable'?'active':''}" data-sample-tab="unjoinable">无法加入样本 (${sum.unjoinable})</button><button type="button" class="${tabKey==='withdrawn'?'active':''}" data-sample-tab="withdrawn">已撤回样本 (${sum.withdrawn})</button></div>`;
 const filterBar=`<div class="toolbar"><input id="sampleSearch115" placeholder="搜索用户名、昵称、数据源或原因" value="${esc(state.sampleQ)}">${tabKey==='enrolled'?`<select id="sampleSort115"><option value="default"${state.sampleSort==='default'?' selected':''}>按提交时间</option><option value="rating_desc"${state.sampleSort==='rating_desc'?' selected':''}>按拟合 Rating 降序</option><option value="charts_desc"${state.sampleSort==='charts_desc'?' selected':''}>按谱面数降序</option></select>`:''}<button data-refresh>刷新</button></div>`;
 let bodyHtml='';
 if(tabKey==='unjoinable'){
  const list=(d.unjoinable||[]).filter(x=>!q||[x.displayName,x.username,x.provider,x.reason].some(v=>String(v||'').toLowerCase().includes(q)));
  bodyHtml=table(['用户','数据源','无法加入原因','最近活跃/同步'],list.map(x=>'<tr><td><button class="user-name-link" data-user="'+esc(x.userId)+'">'+esc(x.displayName)+'</button><small>@'+esc(x.username)+'</small></td><td>'+providerBadge107(x.provider)+'</td><td><span class="badge">'+esc(x.reason)+'</span></td><td>'+esc(date(x.syncedAt))+'</td></tr>'))+'<p class="note">匹配 '+list.length+' / 共 '+sum.unjoinable+' 名无法加入样本的用户。</p>';
 }else if(tabKey==='withdrawn'){
  const list=(d.withdrawn||[]).filter(x=>!q||[x.displayName,x.username,x.provider,x.reason].some(v=>String(v||'').toLowerCase().includes(q)));
  bodyHtml=table(['用户','数据源','撤回状态','最近同步'],list.map(x=>'<tr><td><button class="user-name-link" data-user="'+esc(x.userId)+'">'+esc(x.displayName)+'</button><small>@'+esc(x.username)+'</small></td><td>'+providerBadge107(x.provider)+'</td><td><span class="badge">'+esc(x.reason)+'</span></td><td>'+esc(date(x.syncedAt))+'</td></tr>'))+'<p class="note">匹配 '+list.length+' / 共 '+sum.withdrawn+' 名已撤回玩家。</p>';
 }else{
  let list=(d.samples||[]).filter(s=>!q||[s.displayName,s.username,s.version,s.ratingBand].some(v=>String(v||'').toLowerCase().includes(q)));
  if(state.sampleSort==='rating_desc')list=[...list].sort((a,b)=>(Number(b.rating)||0)-(Number(a.rating)||0));
  else if(state.sampleSort==='charts_desc')list=[...list].sort((a,b)=>(Number(b.chartCount)||0)-(Number(a.chartCount)||0));
  bodyHtml=table(['用户','版本 / 拟合 Rating','样本谱面','提交时间','操作'],list.map(s=>'<tr><td><button class="user-name-link" data-user="'+esc(s.userId)+'">'+esc(s.displayName)+'</button><small>@'+esc(s.username)+'</small></td><td>'+esc(s.version)+' / '+esc(s.rating!=null?Number(s.rating).toFixed(2):s.ratingBand)+'</td><td class="number">'+esc(s.chartCount)+'</td><td>'+esc(date(s.submittedAt))+'</td><td><button class="danger" data-withdraw="'+esc(s.sampleKey)+'" data-name="'+esc(s.username)+'">撤回样本</button></td></tr>'))+'<p class="note">已入池共 '+d.total+' 份样本（当前匹配 '+list.length+' 份）；无法加入 '+sum.unjoinable+' 人、已撤回 '+sum.withdrawn+' 人。</p>';
 }
 $('#content').innerHTML='<section class="panel"><h3 class="admin-sub-h3-mb">本站样本池状态分区</h3>'+subNav+filterBar+bodyHtml+'</section>';
 if($('#sampleSearch115'))$('#sampleSearch115').oninput=e=>{state.sampleQ=e.target.value;samplesView115();};
 if($('#sampleSort115'))$('#sampleSort115').onchange=e=>{state.sampleSort=e.target.value;samplesView115();};
}

async function auditView115(ticket=++state.request){
 const d=await api('/api/admin/console/audit?page='+state.auditPage+'&action='+encodeURIComponent(state.auditAction)+'&q='+encodeURIComponent(state.auditQ));
 if(ticket!==state.request)return;
 $('#content').innerHTML='<section class="panel"><h3>持久化操作记录</h3><form id="auditSearchForm115" class="toolbar"><input id="auditSearch115" placeholder="搜索操作类型或目标对象 ID" value="'+esc(state.auditQ)+'"><select id="auditActionFilter115">'+[['all','全部操作类型'],['admin.','后台登录'],['user.','账号与会话'],['score.','成绩修订'],['alias.','别名审计'],['qqbot.','QQ 机器人密钥'],['sample.','样本管理'],['social.','公告与社区'],['wish.','许愿与评论'],['system.','系统自检修复']].map(([k,l])=>'<option value="'+k+'"'+(state.auditAction===k?' selected':'')+'>'+l+'</option>').join('')+'</select><button type="submit" class="primary">筛选</button><button type="button" data-audit-reset>重置</button></form>'+table(['时间','操作','对象'],d.rows.map(x=>'<tr><td>'+esc(date(x.created_at))+'</td><td><span class="badge">'+esc(x.action)+'</span></td><td>'+esc(x.subject)+'</td></tr>'))+pages(d.page,d.size,d.total,'audit')+'<p class="note">只记录操作类型、对象和时间，不记录密码、管理令牌或源密钥。</p></section>';
 $('#auditActionFilter115').onchange=e=>{state.auditAction=e.target.value;state.auditPage=1;auditView115();};
 $('#auditSearchForm115').onsubmit=e=>{e.preventDefault();state.auditQ=$('#auditSearch115').value.trim();state.auditPage=1;auditView115();};
}

async function userDetail(id){
 const ticket=(state.userRequest||0)+1;state.userRequest=ticket;
 const d=await api('/api/admin/user?id='+encodeURIComponent(id));
 if(ticket!==state.userRequest)return;
 state.user=d.user;
 $('#detailTitle').textContent=d.user.display_name+' · @'+d.user.username;
 const lp=d.user.leaderboardPrivacy||{mode:'public',hideLevel:false,anonDisplayName:'大肥鹅【匿名】',anonAvatarUrl:'/theme/avatar-blue-whale-reference?head=1'};
 const isAnon=lp.mode==='anonymous';
 const privacyCardHtml=`<section class="admin-privacy-card115 ${lp.mode==='public'?'is-public':''}">
  <div class="admin-privacy-left115">
   ${isAnon?`<img src="${esc(lp.anonAvatarUrl)}" width="42" height="42" alt="匿名角色头像">`:''}
   <div>
    <b>榜单隐私：${isAnon?'匿名上榜（公开显示：'+esc(lp.anonDisplayName)+'）':lp.mode==='off'?'不参与排行榜排名':'公开上榜'}</b>
    <small>${lp.hideLevel?'已隐藏玩家等级':'正常显示玩家等级'} · 样本池：${({enrolled:'已入池',withdrawn:'已撤回',unjoinable:'未入池'}[d.user.sampleStatus]||'未入池')}${(d.user.anonWishCount||d.user.anonCommentCount)?` · 匿名心愿 ${d.user.anonWishCount} / 匿名评论 ${d.user.anonCommentCount}`:''}</small>
   </div>
  </div>
  <div class="admin-tag-strip115 admin-tag-strip-flush">${privacyBadges115(lp,true)}${sampleBadge115(d.user.sampleStatus)}</div>
 </section>`;

 $('#detailContent').innerHTML='<section id="adminPlayerCard87" aria-live="polite">正在读取资料卡…</section>'+privacyCardHtml+'<form id="userProfileForm"><div class="two-columns"><div><label for="editDisplay">显示名称</label><input id="editDisplay" required maxlength="32" value="'+esc(d.user.display_name)+'"></div><div><label for="editQQ">联系QQ</label><input id="editQQ" inputmode="numeric" value="'+esc(d.user.qq||'')+'"></div></div><p class="note">联系QQ与第三方登录身份分开管理。不会展示密码或绑定密钥。</p><button class="primary">保存账号资料</button></form><dl class="info-list"><dt>账号ID</dt><dd>'+esc(d.user.id)+'</dd><dt>访问次数</dt><dd><b>'+Number(d.user.visit_count||0).toLocaleString()+'</b> 次（累计登录 '+Number(d.user.login_count||0)+' 次）</dd><dt>最近访问</dt><dd>'+esc(d.user.last_visit_at?date(d.user.last_visit_at):'尚未记录')+'</dd><dt>最近同步时间</dt><dd>'+esc(d.user.last_sync?date(d.user.last_sync):'尚未同步')+'</dd><dt>注册时间</dt><dd>'+esc(date(d.user.created_at))+'</dd><dt>有效登录</dt><dd>'+Number(d.user.sessions)+' 个会话</dd><dt>第三方身份</dt><dd>'+esc(d.user.methods.join(' / ')||'未关联')+'</dd></dl><h3>绑定档案</h3>'+table(['数据源类型','玩家 / 好友码','Rating / 拟合 B50','绑定时间','同步时间','操作'],d.sources.map(s=>'<tr><td>'+providerBadge107(s.provider)+'</td><td><b>'+esc(s.playerName||'—')+'</b><small>'+esc(s.friend_code)+'</small></td><td class="number">'+(s.rating!=null?'<b>'+Number(s.rating).toFixed(2)+'</b><small>'+esc(s.ratingScopeLabel||'B50')+'</small>':'—')+'<small class="admin-source-fitted108" data-source-fitted="'+esc(s.id)+'">'+(s.fittedRating!=null?'拟合 B50: '+Number(s.fittedRating).toFixed(2):'')+'</small></td><td>'+esc(s.bound_at?date(s.bound_at):'历史未记录')+'</td><td>'+esc(date(s.synced_at))+'</td><td><div class="row-actions"><button data-source="'+esc(s.id)+'">查看 / 修订成绩</button><button class="danger" data-unbind="'+esc(s.id)+'">解绑</button></div></td></tr>'))+'<div class="action-strip"><button data-revoke>注销该账号全部登录</button><button data-password>重置用户密码</button><button class="danger" data-delete-user>删除账号</button></div>';
 if(!$('#detailDialog').open)$('#detailDialog').showModal();
 const bound=d.sources.filter(s=>s.provider!=='manual');
 if(bound.length)loadAdminProfile87(bound[0].id,bound,id);
 else $('#adminPlayerCard87').textContent='尚未绑定玩家档案';
}

async function loadAdminProfile87(id,sources,userId){
 const ticket=(state.profileRequest||0)+1;state.profileRequest=ticket;
 try{
  const card=await api('/api/admin/console/profile-card?sourceId='+encodeURIComponent(id));
  if(ticket!==state.profileRequest||state.user?.id!==userId)return;
  const board=['none','silver','gold','platina','rainbow','kiwami'].includes(card.board)?card.board:'none',tier=card.rating>=17?'rich':card.rating>=16?'pastel':card.rating>=15.25?'platina':card.rating>=14.5?'gold':'';
  const n=(v,d=2)=>Number.isFinite(v)?(Math.floor(v*10**d+1e-7)/10**d).toFixed(d):'—';
  const ratingLabel=(card.provider==='json'||card.region==='jp')?'日服 MATE B50':'国服 RATING';
  const fittedHtml=Number.isFinite(card.fittedRating)?'<div class="admin-card-fitted108" title="群体样本统一口径：全曲混合 B50（国服 XVX / 日服 MATE）"><span>拟合 B50</span><b>'+n(card.fittedRating)+'</b></div>':'';
  if(Number.isFinite(card.fittedRating)){const cell=document.querySelector('[data-source-fitted="'+id+'"]');if(cell)cell.textContent='拟合 B50: '+n(card.fittedRating);}
  const cardTrophyHTML=(()=>{
   const tm=card.trophyMeta;
   if(tm?.art)return '<div class="admin-trophy-row"><img class="admin-trophy-img" src="'+esc(tm.art)+'" alt="'+esc(card.trophy)+'" title="'+esc(tm.description||card.trophy)+'"></div>';
   const color=['silver','gold','platina','rainbow','copper','ultima'].includes(tm?.color)?tm.color:'normal';
   return '<div class="admin-trophy-row"><span class="admin-trophy-plate color-'+color+'" title="'+esc(tm?.description||card.trophy)+'">'+esc(card.trophy)+'</span></div>';
  })();
  $('#adminPlayerCard87').innerHTML=(sources.length>1?'<label>查看档案<select id="adminCardSource87">'+sources.map(s=>'<option value="'+esc(s.id)+'"'+(s.id===id?' selected':'')+'>'+esc(s.provider)+' · '+esc(s.playerName||s.friend_code)+'</option>').join('')+'</select></label>':'')
   +'<article class="admin-player-card board-'+board+'"><div class="admin-card-head"><img width="72" height="72" src="'+esc(card.avatar)+'" alt="玩家头像"><div class="admin-card-name"><strong>'+esc(card.name)+'</strong>'+cardTrophyHTML+'<span>'+boardLabels115[board]+(card.level!=null?' · Lv.'+card.level:'')+'</span></div><div class="admin-card-rating '+tier+'"><div class="admin-card-rating-main115"><small>'+ratingLabel+'</small><b>'+n(card.rating)+'</b></div>'+fittedHtml+'</div></div><div class="admin-card-op"><span>玩家 OP <b>'+n(card.op)+' / '+n(card.max)+'</b></span><strong>'+n(card.percent)+'%</strong></div><progress max="100" value="'+(Number.isFinite(card.percent)?card.percent:0)+'"></progress><small>'+esc(card.scope)+' · '+card.played+' 已游玩'+(card.partial?' · 部分数据未知':'')+'</small></article>';
  if($('#adminCardSource87'))$('#adminCardSource87').onchange=e=>loadAdminProfile87(e.target.value,sources,userId);
 }catch(error){
  if(ticket===state.profileRequest&&state.user?.id===userId)$('#adminPlayerCard87').textContent=error.message;
 }
}

async function scores(){
 const stVal=$('#scoreStatusFilter')?.value||'all',sortVal=$('#scoreSortSelect')?.value||'id';
 const d=await api('/api/admin/console/scores?sourceId='+encodeURIComponent(state.sourceId)+'&page='+state.scorePage+'&q='+encodeURIComponent($('#scoreSearch').value)+'&difficulty='+$('#scoreDiff').value+'&status='+encodeURIComponent(stVal)+'&sort='+encodeURIComponent(sortVal));
 state.scoreRevision=d.revision;state.scores=d.rows;
 $('#scoreContent').innerHTML=table(['乐曲 / 谱面','分数','标记','状态','操作'],d.rows.map((r,i)=>'<tr><td>'+esc(r.title)+'<small>#'+r.id+' · '+diff[r.difficulty]+'</small></td><td class="number '+(r.deleted?'score-deleted':'')+'">'+(r.deleted?'已删除':Number(r.score).toLocaleString())+'</td><td>'+lamp(r.full_combo)+'</td><td><span class="badge">'+(r.deleted?'修订删除':r.corrected?'已修订':'源成绩')+'</span></td><td><div class="row-actions"><button data-score-edit="'+i+'">修改</button><button data-score-delete="'+i+'" '+(r.deleted?'disabled':'')+'>删除成绩</button><button data-score-restore="'+i+'" '+(!r.corrected?'disabled':'')+'>恢复源成绩</button></div></td></tr>'))+pages(d.page,d.size,d.total,'scores');
}
async function openScores(id){state.sourceId=id;state.scorePage=1;$('#scoreSearch').value='';$('#scoreDiff').value='';if($('#scoreStatusFilter'))$('#scoreStatusFilter').value='all';if($('#scoreSortSelect'))$('#scoreSortSelect').value='id';await scores();if(!$('#scoreDialog').open)$('#scoreDialog').showModal();}
function confirmAction(title,text,expected,run){state.confirm={expected,run};$('#confirmTitle').textContent=title;$('#confirmText').textContent=text;$('#confirmLabel').textContent='输入「'+expected+'」确认';$('#confirmInput').value='';$('#confirmError').textContent='';$('#confirmDialog').showModal();$('#confirmInput').focus();}
function editScore(index){const r=state.scores[index];state.editScore=r;$('#scoreEditTitle').textContent=r.title+' / '+diff[r.difficulty];$('#scoreValue').value=r.score;$('#scoreCombo').value=r.full_combo||'';$('#scoreChain').value=r.full_chain||'';$('#scoreError').textContent='';$('#scoreEditDialog').showModal();}
async function scoreAction(r,method,extra={}){await api('/api/admin/console/score',method,{sourceId:state.sourceId,songId:r.id,difficulty:r.difficulty,expectedRevision:state.scoreRevision,...extra});await scores();status('成绩修订已保存');}

document.addEventListener('submit',async e=>{
 const id=e.target.id;
 if(!['loginForm','accountLoginForm','userSearchForm','userProfileForm','scoreEditForm','confirmForm'].includes(id))return;
 e.preventDefault();
 const button=e.target.querySelector('button[type=submit],button:not([type])');
 if(button?.disabled)return;
 const origText=button?button.textContent:'';
 if(button){button.disabled=true;if(id==='accountLoginForm'||id==='loginForm')button.textContent='登录中…';}
 try{
  if(id==='accountLoginForm'){$('#accountLoginError').textContent='';const res=await api('/api/admin/console/account-login','POST',{username:$('#adminUsername').value,password:$('#adminPassword').value});$('#adminPassword').value='';await signedIn(res?.session||null);}
  if(id==='loginForm'){$('#loginError').textContent='';const res=await api('/api/admin/console/login','POST',{token:$('#adminToken').value});$('#adminToken').value='';await signedIn(res?.session||null);}
  if(id==='userSearchForm'){state.q=$('#userSearch').value.trim();state.page=1;await users();}
  if(id==='userProfileForm'){await api('/api/admin/console/profile','PATCH',{userId:state.user.id,displayName:$('#editDisplay').value,qq:$('#editQQ').value});status('账号资料已保存');await userDetail(state.user.id);}
  if(id==='scoreEditForm'){await scoreAction(state.editScore,'PATCH',{score:Number($('#scoreValue').value),full_combo:$('#scoreCombo').value||null,full_chain:$('#scoreChain').value||null});$('#scoreEditDialog').close();}
  if(id==='confirmForm'){if($('#confirmInput').value!==state.confirm.expected)throw Error('确认文本不匹配');await state.confirm.run();$('#confirmDialog').close();status('管理操作已完成');}
 }catch(error){
  if(id==='accountLoginForm'){$('#accountLoginError').textContent=error.message;$('#adminPassword').value='';}
  else if(id==='loginForm'){$('#loginError').textContent=error.message;$('#adminToken').value='';}
  else if(id==='scoreEditForm')$('#scoreError').textContent=error.message;
  else if(id==='confirmForm')$('#confirmError').textContent=error.message;
  else status(error.message,true);
 }finally{if(button){button.disabled=false;if(origText)button.textContent=origText;}}
});

document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 try{
  if(b.dataset.close){$('#'+b.dataset.close).close();if(b.dataset.close==='resultDialog')$('#resultValue').textContent='';return;}
  if(b.dataset.view){await view(b.dataset.view);return;}
  if(b.dataset.jumpView){await view(b.dataset.jumpView);return;}
  if(b.dataset.jumpProv){state.provider=b.dataset.jumpProv;state.privacy='all';state.page=1;await view('users');return;}
  if(b.hasAttribute('data-jump-anon')){state.privacy='anonymous';state.provider='all';state.page=1;state.advOpen=true;await view('users');return;}
  if(b.dataset.jumpBoard){state.board=b.dataset.jumpBoard;state.provider='all';state.privacy='all';state.page=1;state.advOpen=true;await view('users');return;}
  if(b.dataset.sampleTab){state.sampleTab=b.dataset.sampleTab;await view('samples');return;}
  if(b.dataset.lbTab){state.lbTab=b.dataset.lbTab;await leaderboardView115();return;}
  if(b.hasAttribute('data-lb-only-anon')){state.lbOnlyAnon=!state.lbOnlyAnon;await leaderboardView115();return;}
  if(b.hasAttribute('data-toggle-adv')){state.advOpen=!state.advOpen;await users();return;}
  if(b.hasAttribute('data-toggle-bands')){state.bandsOpen=!state.bandsOpen;await users();return;}
  if(b.hasAttribute('data-quick-anon')){state.privacy=state.privacy==='anonymous'?'all':'anonymous';if(state.privacy==='anonymous')state.advOpen=true;state.page=1;await users();return;}
  if(b.hasAttribute('data-audit-reset')){state.auditAction='all';state.auditQ='';state.auditPage=1;await auditView115();return;}
  if(b.hasAttribute('data-refresh')||b.hasAttribute('data-reload-view')){clearAdminApiCache166();await view(state.view,null,true);return;}
  if(b.dataset.page){
   if(b.dataset.page==='users'){state.page=Number(b.dataset.n);await users();}
   if(b.dataset.page==='scores'){state.scorePage=Number(b.dataset.n);await scores();}
   if(b.dataset.page==='comments'){state.commentPage=Number(b.dataset.n);await view('feedback');return;}
   if(b.dataset.page==='audit'){state.auditPage=Number(b.dataset.n);await auditView115();}
   return;
  }
  if(b.dataset.provFilter){state.provider=b.dataset.provFilter;state.page=1;await users();return;}
  if(b.dataset.roomVis){state.roomVis=b.dataset.roomVis;renderRoomsTable194(state.roomsCache);return;}
  if(b.dataset.bandFilter){state.ratingBand=state.ratingBand===b.dataset.bandFilter&&b.dataset.bandFilter!=='all'?'all':b.dataset.bandFilter;state.page=1;await users();return;}
  if(b.hasAttribute('data-clear-search')){
   state.q='';state.provider='all';state.ratingBand='all';state.privacy='all';state.board='all';
   state.sampleStatus='all';state.activity='all';state.hasQQ='all';state.minRating='';state.maxRating='';state.minScores='';
   state.page=1;await users();return;
  }
  if(b.dataset.user){await userDetail(b.dataset.user);return;}
  if(b.dataset.source){await openScores(b.dataset.source);return;}
  if(b.id==='scoreFind'){state.scorePage=1;await scores();return;}
  if(b.dataset.scoreEdit!=null){editScore(Number(b.dataset.scoreEdit));return;}
  if(b.dataset.scoreDelete!=null||b.dataset.scoreRestore!=null){const restore=b.dataset.scoreRestore!=null,r=state.scores[Number(restore?b.dataset.scoreRestore:b.dataset.scoreDelete)];confirmAction(restore?'恢复源成绩':'删除该条成绩','操作仅影响该档案的这一张谱面，原始源成绩保留。',String(r.id),()=>scoreAction(r,restore?'POST':'DELETE'));return;}
  if(b.hasAttribute('data-revoke')){const u=state.user;confirmAction('注销全部登录','该用户所有设备需要重新登录，密码和成绩保留。',u.username,async()=>{await api('/api/admin/console/revoke-sessions','POST',{userId:u.id,confirmName:u.username});await userDetail(u.id);});return;}
  if(b.hasAttribute('data-password')){const u=state.user;confirmAction('重置用户密码','将生成新的临时密码，并注销该用户原登录会话。',u.username,async()=>{const d=await api('/api/admin/reset-password','POST',{userId:u.id,confirmName:u.username});$('#resultMessage').textContent='用户 @'+d.username+' 的临时密码：';$('#resultValue').textContent=d.password;$('#resultDialog').showModal();});return;}
  if(b.hasAttribute('data-delete-user')){const u=state.user;confirmAction('删除用户账号','将永久删除该账号及其绑定、成绩与群体样本。请先下载完整备份。',u.username,async()=>{await api('/api/admin/delete-user','POST',{userId:u.id,confirmName:u.username});$('#detailDialog').close();await view('users');});return;}
  if(b.dataset.unbind){const id=b.dataset.unbind,u=state.user;confirmAction('解绑数据源','将移除这份绑定档案及其样本。请确认已保存备份。',u.username,async()=>{await api('/api/admin/unbind','POST',{sourceId:id});await userDetail(u.id);});return;}
  if(b.dataset.withdraw){const id=b.dataset.withdraw,name=b.dataset.name;confirmAction('撤回群体样本','该样本及对应谱面将从群体统计中移除，用户个人档案保留。',name,async()=>{await api('/api/admin/console/withdraw-sample','POST',{sampleKey:id,confirmName:name});await view('samples');});return;}
  if(b.dataset.commentDelete){const id=Number(b.dataset.commentDelete);confirmAction('删除评论','这条评论将被移除。',String(id),async()=>{await api('/api/admin/console/comment/delete','POST',{id});await view('feedback');});return;}
  if(b.dataset.feedback){const id=Number(b.dataset.feedback);confirmAction('删除心愿','这条心愿及其点赞、评论将一并删除。',String(id),async()=>{await api('/api/admin/feedback/delete','POST',{id});await view('feedback');});return;}
  if(b.id==='logout'){await api('/api/admin/console/logout','POST',{});signedOut();}
 }catch(error){status(error.message,true);}
});
$('#scoreDiff').onchange=async()=>{state.scorePage=1;try{await scores();}catch(e){status(e.message,true);}};
if($('#scoreStatusFilter'))$('#scoreStatusFilter').onchange=async()=>{state.scorePage=1;try{await scores();}catch(e){status(e.message,true);}};
if($('#scoreSortSelect'))$('#scoreSortSelect').onchange=async()=>{state.scorePage=1;try{await scores();}catch(e){status(e.message,true);}};
$('#resultDialog').addEventListener('close',()=>{$('#resultValue').textContent='';});
if(typeof HTMLDialogElement==='function'&&!('closedBy' in HTMLDialogElement.prototype)){
 const outside=(e,dlg)=>{const r=dlg.getBoundingClientRect();return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom;};
 for(const dlg of document.querySelectorAll('dialog[closedby="any"]')){
  let downOutside=false;
  dlg.addEventListener('pointerdown',e=>{downOutside=outside(e,dlg);});
  dlg.addEventListener('pointerup',e=>{if(downOutside&&outside(e,dlg))dlg.close();downOutside=false;});
 }
}
signedIn().catch(e=>{signedOut();if(!e.message.includes('先登录'))$('#accountLoginError').textContent=e.message;});
