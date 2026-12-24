// Shared account/source controls and own-player growth tools.
let lookup79Data=null;
const source79Label=s=>s.provider==='direct'?'直连':s.provider==='rinnet'?'私服卡号 · RinNET':s.provider==='shironet'?'私服卡号 · ShiroNet':s.provider==='munet'?'私服卡号 · MuNET':s.provider==='fish'?(s.mode==='fish-oauth'?'水鱼 · 授权':'水鱼 · Token'):s.provider==='lxns'?(s.mode==='personal'?'落雪 · 密钥':s.mode==='developer'?'落雪 · 查询':'落雪 · 授权'):s.provider.toUpperCase()+' 导入';
const source79ShortTime=ts=>{if(!ts)return '尚未同步';const d=new Date(ts);if(Number.isNaN(d.getTime()))return '尚未同步';const pad=n=>String(n).padStart(2,'0');return `${d.getMonth()+1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;};
function oauth79Form(provider,{id='',login=false,label='',cls='btn gold'}={}){return '<form class="source79-auth" method="post" action="/api/oauth/'+provider+'/start"><input type="hidden" name="intent" value="'+(login?'login':'link')+'"><button class="'+cls+'"'+(id?' id="'+id+'"':'')+'>'+esc(label||'一键绑定'+(provider==='lxns'?'落雪':'水鱼')+'成绩')+'</button></form>';}
const renderAccount79Base=renderAccountCenter;
renderAccountCenter=function(){
 renderAccount79Base();const root=$('#siteAccountBody');if(!root)return;
 if(!siteUser){if(oauthReady&&authMode==='login')root.insertAdjacentHTML('afterbegin',oauth79Form('lxns',{id:'lxnsLogin79',login:true,label:'落雪一键登录'}));return;}
 root.querySelector('#accountFishOAuth')?.closest('form')?.remove();
 const heading=[...root.querySelectorAll('h3')].find(e=>e.textContent==='我的数据源');if(!heading)return;
 root.querySelectorAll('.accountitem').forEach(e=>e.remove());let following=heading.nextElementSibling;if(following?.tagName==='P'&&following.textContent==='还没有绑定数据源。')following.remove();
 const mergedExportBar=cloudSources.length>=2&&typeof sourceExportMenuMarkup==='function'?'<div class="source-merged-export-bar"><div class="source-merged-export-info"><strong>总体成绩</strong><small>合并 '+cloudSources.length+' 个源最优成绩</small></div>'+sourceExportMenuMarkup('data-merged-export','best','导出总体成绩 ▾','合并最优 JSON','合并最优 CSV','source-merged-export-menu')+'</div>':'';
 heading.insertAdjacentHTML('afterend','<section id="sourceHub79"><div class="source79-actions source79-top-bind226">'+(oauthReady?oauth79Form('lxns',{id:'accountLXNSOAuth79',label:'一键绑定落雪'}):'')+(fishReady?oauth79Form('fish',{id:'accountFishOAuth',label:'一键绑定水鱼'}):'')+'<button class="btn small" type="button" id="accountDirectBind226">直连 / 导入</button><button class="btn small" type="button" id="accountLookup79">好友快捷查分</button></div>'+mergedExportBar+'<div class="source79-list">'+(cloudSources.length?cloudSources.map(s=>{
 const isCur=String(current?.sourceId)===String(s.id);
 const status=s.health?.status||'ready';
 const warnBadge=status==='busy'?'<span class="source79-state busy">同步中</span>':status==='reauthorize'?'<span class="source79-state reauthorize">需重新授权</span>':status==='error'?'<span class="source79-state error">同步异常</span>':'';
 const reauth=(s.provider==='lxns'&&oauthReady||s.provider==='fish'&&fishReady)?oauth79Form(s.provider,{label:'重新授权',cls:'btn small source79-reauth-btn226'}):'';
 const syncBtn=s.provider==='direct'?'<button type="button" class="btn small" data-direct-rebind226="'+s.id+'">同步</button>':(!['csv','json'].includes(s.provider)?'<button type="button" class="btn small" data-cloud-sync="'+s.id+'">同步</button>':'');
 const metaParts=['同步 '+source79ShortTime(s.health?.lastSuccess||s.syncedAt)];
 if(s.characterMatch?.name)metaParts.push('头像 '+s.characterMatch.name);
 else if(s.partial)metaParts.push('部分成绩');
 const exportMenu=typeof sourceExportMenuMarkup==='function'?sourceExportMenuMarkup('data-source-export',s.id):'';
 return '<article class="source79-card'+(isCur?' is-current226':'')+'"><div class="source79-head226"><strong>'+esc(s.player?.name||s.displayName||s.label||s.friend_code||'玩家档案')+'</strong><span class="source79-prov226 prov-'+esc(s.provider)+'">'+esc(source79Label(s))+'</span>'+(s.quickSyncPriority?'<span class="bound-tag is-priority">优先</span>':'')+warnBadge+'</div><div class="source79-meta226">'+esc(metaParts.join(' · '))+'</div>'+(s.health?.error?'<p class="source79-error">'+esc(s.health.error)+'</p>':'')+'<div class="source79-actions source79-card-acts226"><button type="button" class="btn small '+(isCur?'is-selected226':'gold')+'" data-cloud-view="'+s.id+'">'+(isCur?'当前使用':'选择')+'</button>'+syncBtn+'<button type="button" class="btn small" data-growth79="'+s.id+'">成长</button></div><div class="source79-foot226">'+reauth+exportMenu+'<button type="button" class="textbtn source79-del226" data-source-delete="'+s.id+'">解绑</button></div></article>';
 }).join(''):'<p class="note">尚未绑定成绩。可以授权落雪、水鱼，或使用直连与文件导入。</p>')+'</div><div class="source79-identity"><b>落雪登录关联</b><p>'+ (session79?.lxnsLinked?'已关联，可以使用落雪账号登录本站。解绑成绩数据源不会自动解除登录身份。':'尚未关联。绑定落雪账号授权后，可用同一个落雪账号登录本站。')+'</p>'+(session79?.lxnsLinked?'<button class="btn small" id="unlinkLXNS79">解除登录关联</button>':'')+'</div></section>');
 if(session79?.passwordLoginEnabled===false){
  root.querySelector('.account-password-card').innerHTML='<summary class="account-card-header"><h4>设置本站密码</h4><small>设置后也可用用户名 '+esc(siteUser.username)+' 和密码登录</small></summary><form id="setPassword79"><label>密码<input id="setPasswordValue79" type="password" required minlength="10" maxlength="128" autocomplete="new-password"></label><label>确认密码<input id="setPasswordConfirm79" type="password" required minlength="10" maxlength="128" autocomplete="new-password"></label><p id="setPasswordError79" class="err"></p><button class="btn">保存密码</button></form>';
  $('#setPassword79').onsubmit=async e=>{e.preventDefault();try{await api('/api/account/password/set',{method:'POST',body:JSON.stringify({password:$('#setPasswordValue79').value,confirmPassword:$('#setPasswordConfirm79').value})});await refreshSession();renderAccountCenter();toast('本站密码已设置');}catch(error){$('#setPasswordError79').textContent=error.message;}};
 }
 if($('#accountDirectBind226'))$('#accountDirectBind226').onclick=()=>{show('bindDialog');};
 $('#accountLookup79').onclick=()=>openLookup79();$('#unlinkLXNS79')?.addEventListener('click',async()=>{try{await api('/api/account/lxns',{method:'DELETE'});await refreshSession();renderAccountCenter();toast('已解除落雪登录关联，成绩档案仍保留');}catch(error){toast(error.message);}});
 wireCloudButtons();
 root.querySelectorAll('[data-direct-rebind226]').forEach(b=>b.onclick=()=>{if(typeof openDirectSyncGuide237==='function')openDirectSyncGuide237();else show('bindDialog');});
 root.querySelectorAll('[data-growth79]').forEach(b=>b.onclick=()=>openGrowth79(b.dataset.growth79));
};
function source79Dialog(title,id='growth79Dialog'){const dialog=insightDialog(id,title);dialog.classList.add('source79-dialog');return {dialog,body:dialog.querySelector('.insight-body')};}
async function resumeLXNSRegistration84(){
 const url=new URL(location.href),fromURL=url.searchParams.get('lxnsRegister');
 if(fromURL){try{sessionStorage.setItem('chuni-lxns-registration',fromURL);}catch{}url.searchParams.delete('lxnsRegister');history.replaceState(null,'',url.pathname+url.search+url.hash);}
 let ticket=fromURL;try{ticket ||= sessionStorage.getItem('chuni-lxns-registration');}catch{}
 if(!ticket)return;
 const clear=()=>{try{sessionStorage.removeItem('chuni-lxns-registration');}catch{}};
 if(siteUser){clear();return;}
 let pending;try{pending=await api('/api/oauth/lxns/register?ticket='+encodeURIComponent(ticket));}catch(error){clear();toast(error.message);return;}
 const {dialog,body}=source79Dialog('完成注册并绑定落雪','lxnsRegisterDialog');
 dialog.querySelector('.dialoghead button').textContent='稍后填写';
 body.innerHTML=accountBrand93('创建账号')+'<p>落雪授权成功。首次使用 DeepChuni，请设置本站账号，注册后自动载入你的成绩。</p><form id="lxnsRegisterForm"><label>用户名<input name="username" required minlength="3" maxlength="24" pattern="[a-zA-Z0-9_]{3,24}" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="3–24位字母、数字或下划线"></label><label>密码<input name="password" type="password" required minlength="10" maxlength="128" autocomplete="new-password" placeholder="至少10位"></label><label>显示名<input name="displayName" required maxlength="32" autocomplete="nickname" value="'+esc(pending.displayName)+'"></label><p class="err" id="lxnsRegisterError" role="alert"></p><button class="btn gold" type="submit">注册并绑定成绩</button></form><p class="note">已有本站账号？请先登录，再绑定落雪，以保留原有资料。</p><button class="btn small" id="lxnsRegisterExisting">已有账号，前往登录</button>';
 const form=body.querySelector('form'),submit=form.querySelector('[type="submit"]');let busy=false;
 form.onsubmit=async event=>{
  event.preventDefault();if(busy)return;busy=true;submit.disabled=true;submit.textContent='正在注册…';$('#lxnsRegisterError').textContent='';
  try{
   const fields=Object.fromEntries(new FormData(form)),result=await api('/api/oauth/lxns/register',{method:'POST',body:JSON.stringify({...fields,ticket})});
   await refreshSession();if(!siteUser||siteUser.id!==result.user?.id&&!result.complete)throw Error('请刷新页面核实登录状态，或使用刚设置的用户名密码登录');
   clear();await selectSessionPlayer('cloud-'+result.sourceId,true);tab='profile';render();dialog.close();toast('注册成功，落雪成绩已绑定');
  }catch(error){$('#lxnsRegisterError').textContent=error.message;}finally{busy=false;submit.disabled=false;submit.textContent='注册并绑定成绩';}
 };
 $('#lxnsRegisterExisting').onclick=async()=>{try{await api('/api/oauth/lxns/register',{method:'DELETE',body:JSON.stringify({ticket})});clear();dialog.close();authMode='login';renderAccountCenter();show('siteAccountDialog');}catch(error){$('#lxnsRegisterError').textContent=error.message;}};
}
const renderHome79Base=renderHome;
// v283: renderHome() rebuilds #profilePage; re-add 下一步目标 (it also renders the quick bar) so a lone
// renderHome (onboarding dismiss, board re-verify) does not drop the section until the next full render().
renderHome=function(){renderHome79Base();if(typeof renderHomeNextGoals==='function'&&typeof tab!=='undefined'&&tab==='profile')renderHomeNextGoals();else if(typeof renderHomeQuickBar==='function')renderHomeQuickBar();};
function growthFmtAxisTime222(ms,spanMs){
 const d=new Date(Number(ms)||Date.now());
 const mm=String(d.getMonth()+1).padStart(2,'0'),dd=String(d.getDate()).padStart(2,'0');
 if(spanMs<3*86400_000){
  const hh=String(d.getHours()).padStart(2,'0'),mi=String(d.getMinutes()).padStart(2,'0');
  return `${mm}/${dd} ${hh}:${mi}`;
 }
 return `${mm}/${dd}`;
}
function source79Line(values,label,opts={}){
 const valid=values.filter(r=>Number.isFinite(r.value));
 if(!valid.length)return '<p class="note">暂无'+esc(label)+'记录。</p>';
 const useTime=opts.axisMode!=='index'&&valid.every(p=>Number.isFinite(p.time));
 const allTimes=valid.map(p=>Number(p.time)||0);
 const fullMinT=useTime?Math.min(...allTimes):0;
 const fullMaxT=useTime?Math.max(...allTimes):Math.max(1,valid.length-1);
 const viewMin=useTime&&Number.isFinite(opts.minTime)?opts.minTime:fullMinT;
 const viewMax=useTime&&Number.isFinite(opts.maxTime)?opts.maxTime:fullMaxT;
 const spanT=Math.max(1,viewMax-viewMin);
 const visible=useTime?valid.filter(p=>p.time>=viewMin-spanT*0.04&&p.time<=viewMax+spanT*0.04):valid;
 const shown=visible.length?visible:valid;
 const lo=Math.min(...shown.map(p=>p.value)),hi=Math.max(...shown.map(p=>p.value)),pad=(hi-lo)*0.08||0.5;
 const yLo=lo-pad,yHi=hi+pad,yRange=Math.max(1e-6,yHi-yLo);
 const xLeft=32,xRight=572,xW=xRight-xLeft,yTop=26,yBot=136,yH=yBot-yTop;
 const xFor=(p,idx)=>{
  if(!useTime)return xLeft+(idx*xW)/Math.max(1,shown.length-1);
  if(viewMax<=viewMin)return xLeft+xW/2;
  return xLeft+((p.time-viewMin)/spanT)*xW;
 };
 const points=shown.map((p,i)=>[xFor(p,i),yBot-((p.value-yLo)/yRange)*yH]);
 const path=points.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ');
 const areaPath=points.length>1?`M${points[0][0].toFixed(1)},${yBot} L${points.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' L')} L${points.at(-1)[0].toFixed(1)},${yBot} Z`:'';
 const delta=shown.length>1?shown.at(-1).value-shown[0].value:0;
 const deltaStr=shown.length>1?` (${delta>=0?'+':''}${fixed(delta)})`:'';
 const uid='g222_'+Math.random().toString(36).slice(2,8);
 const ticks=[];
 if(useTime&&viewMax>viewMin){
  for(let k=0;k<=4;k++){
   const t=viewMin+(spanT*k)/4;
   const x=xLeft+(xW*k)/4;
   ticks.push({x,label:growthFmtAxisTime222(t,spanT)});
  }
 }else if(shown.length){
  ticks.push({x:xLeft,label:shown[0].date},{x:xRight,label:shown.at(-1).date});
 }
 return '<figure class="source79-chart growth-chart107"><figcaption><span>'+esc(label)+'</span><b>'+fixed(shown.at(-1).value)+'<small class="'+(delta>0?'is-up':delta<0?'is-down':'')+'">'+esc(deltaStr)+'</small></b></figcaption><div class="growth-svg-stage222" data-growth-svg-stage="1"><svg viewBox="0 0 600 176" role="img" aria-label="'+esc(label)+'，'+shown.length+' 个记录，范围 '+fixed(lo)+' 至 '+fixed(hi)+'"><defs><linearGradient id="'+uid+'Line" x1="0" x2="1"><stop stop-color="#0ea5e9"/><stop offset="1" stop-color="#2dd4bf"/></linearGradient><linearGradient id="'+uid+'Fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0ea5e9" stop-opacity="0.22"/><stop offset="100%" stop-color="#2dd4bf" stop-opacity="0.02"/></linearGradient></defs><path d="M'+xLeft+' '+yBot+'H'+xRight+' M'+xLeft+' '+((yTop+yBot)/2).toFixed(1)+'H'+xRight+' M'+xLeft+' '+yTop+'H'+xRight+'" stroke="rgba(148,163,184,0.24)" stroke-dasharray="4 4" fill="none"/>'+ticks.map(t=>'<line x1="'+t.x.toFixed(1)+'" y1="'+yTop+'" x2="'+t.x.toFixed(1)+'" y2="'+yBot+'" stroke="rgba(148,163,184,0.14)" stroke-dasharray="2 3"/><text x="'+t.x.toFixed(1)+'" y="160" text-anchor="middle" font-size="10.5" fill="currentColor" opacity="0.68">'+esc(t.label)+'</text>').join('')+(areaPath?'<path d="'+areaPath+'" fill="url(#'+uid+'Fill)"/>':'')+'<polyline points="'+path+'" stroke="url(#'+uid+'Line)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'+points.map((p,i)=>'<circle cx="'+p[0].toFixed(1)+'" cy="'+p[1].toFixed(1)+'" r="4" fill="#0ea5e9" stroke="#fff" stroke-width="1.5"><title>'+esc(shown[i].fullDate||shown[i].date)+' · '+fixed(shown[i].value)+'</title></circle>').join('')+'</svg></div><div class="growth-chart-axis107"><small>起点 '+esc(shown[0].date)+' ('+fixed(shown[0].value)+')</small><small>最新 '+esc(shown.at(-1).date)+' ('+fixed(shown.at(-1).value)+')</small></div></figure>';
}
async function openGrowth79(sourceId){
 if(!requireScores())return;
 const annual=isAnnualReportVisible()?'<button type="button" class="btn small" data-growth-annual>年度报告</button>':'';
 const bindAnnual=()=>body.querySelector('[data-growth-annual]')?.addEventListener('click',()=>window.openAnnualReportDialog());
 const {dialog,body}=source79Dialog('成长记录');dialog.classList.add('v105-dialog');
 const source=cloudSources.find(s=>s.id===sourceId)||(cloudSources?.[0]||null);
 if(!source){
  const curOp=typeof calculateOP==='function'&&Array.isArray(rows)?calculateOP(rows,true):null;
  const curScope=typeof ratingScope==='function'?ratingScope(libraryRegion,constantVersion):{version:24500,newVersions:[24000,24500]};
  const curRt=typeof profileRating==='function'&&Array.isArray(rows)?profileRating(rows,curScope.version,curScope.newVersions):null;
  body.innerHTML=`<div class="v105-kpis growth-kpis107">
   <article class="v105-kpi"><small>当前档案</small><b>${esc(profilePlayerName())}</b><span>${isDemo(current)?'演示档案预览':'本地未绑定云端源'}</span></article>
   <article class="v105-kpi"><small>当前 Rating</small><b>${curRt?.value!=null?fixed(curRt.value):'—'}</b><span>B30 ${curRt?.oldCount||0}/30 · N20 ${curRt?.newCount||0}/20</span></article>
   <article class="v105-kpi"><small>当前玩家 OP</small><b>${curOp?opFixed(curOp.op):'—'}</b><span>完成度 ${curOp?opFixed(curOp.pct)+'%':'—'}</span></article>
  </div>
  <div class="source79-empty growth-empty-card107">
   <b>绑定数据源后自动开启成长轨迹记录与历次战报生成</b>
   <p class="note" style="margin:6px 0 12px">登录账号并绑定落雪、水鱼或导入成绩文件后，每次同步有新成绩变化时都会自动保存一次记录、画出 Rating 和 OP 曲线，也能为任意一次生成战报图。</p>
   <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
    <button type="button" class="btn gold small" id="growthGoBind107">去登录 / 绑定数据源</button>
    <button type="button" class="btn small" id="growthDemoReport222">预览战报图效果</button>
    ${annual}
   </div>
  </div>`;
  body.querySelector('#growthGoBind107').onclick=()=>{show(siteUser?'bindDialog':'siteAccountDialog');};
  body.querySelector('#growthDemoReport222').onclick=()=>{if(typeof window.openAttendanceReport198==='function')window.openAttendanceReport198({simulated:true});};
  bindAnnual();
  return;
 }
 sourceId=source.id;
 body.innerHTML='<div class="source79-tabs growth-tabs107"><button type="button" class="btn small gold" data-growth-kind="snapshots">本站同步记录</button><button type="button" class="btn small" data-growth-kind="trend">落雪 Rating 趋势</button><button type="button" class="btn small" data-growth-kind="heatmap">上传热力图</button>'+annual+'</div><div id="growth79Result" role="status"></div>';
 bindAnnual();
 const result=body.querySelector('#growth79Result');let requestVersion=0;
 async function load(kind='snapshots',cursor=null){
  const serial=++requestVersion;result.innerHTML='<p class="note">正在读取成长记录…</p>';
  try{
   const qLimit=kind==='snapshots'?'&limit=60':'';
   const data=await api('/api/sources/'+sourceId+'/growth?kind='+kind+qLimit+(cursor?'&before='+cursor:''));if(serial!==requestVersion||!body.isConnected)return;
   if(kind==='snapshots'){
    // Snapshots kept under another region's constants are listed, but not compared or drawn with this source's.
    const regionOf=p=>p?.region||'cn',region=regionOf(data.points.find(p=>p.provider===source.provider)||data.points[0]);
    const points=data.points.filter(p=>regionOf(p)===region).reverse();
    const latest=points.at(-1),earliest=points.length>1?points[0]:null;
    const opGain=(latest&&earliest&&!latest.partial&&!earliest.partial&&Number.isFinite(latest.op)&&Number.isFinite(earliest.op))?(latest.op-earliest.op):null;
    const rtGain=(latest&&earliest&&Number.isFinite(latest.rating)&&Number.isFinite(earliest.rating))?(latest.rating-earliest.rating):null;
    const kpiHtml=points.length?`<div class="v105-kpis growth-kpis107">
     <article class="v105-kpi"><small>最新 Rating</small><b>${latest?.rating!=null?fixed(latest.rating):'—'}</b><span class="${rtGain>0?'is-up':rtGain<0?'is-down':''}">${rtGain!=null?`累计变化 ${rtGain>=0?'+':''}${fixed(rtGain)}`:'第一次记录'}</span></article>
     <article class="v105-kpi"><small>最新玩家 OP</small><b>${latest?.op!=null?opFixed(latest.op):'—'}</b><span class="${opGain>0?'is-up':opGain<0?'is-down':''}">${opGain!=null?`累计变化 ${opGain>=0?'+':''}${opFixed(opGain)}`:'第一次记录'}</span></article>
     <article class="v105-kpi"><small>已保存的记录</small><b>${data.points.length} 次</b><span>每次都能查看明细、生成战报图</span></article>
    </div>`:'';
    const historyHtml='<div class="source79-history growth-history-list107">'+data.points.map((p,idx)=>{
     const next=data.points[idx+1],prev=next&&regionOf(next)===regionOf(p)?next:null;
     const dRt=prev&&Number.isFinite(p.rating)&&Number.isFinite(prev.rating)?p.rating-prev.rating:null;
     const dOp=prev&&!p.partial&&!prev.partial&&Number.isFinite(p.op)&&Number.isFinite(prev.op)?p.op-prev.op:null;
     const dStr=[dRt!=null&&Math.abs(dRt)>=0.005?`RT ${dRt>=0?'+':''}${fixed(dRt)}`:'',dOp!=null&&Math.abs(dOp)>=0.005?`OP ${dOp>=0?'+':''}${opFixed(dOp)}`:''].filter(Boolean).join(' · ');
     const provMap238={lxns:'落雪',fish:'水鱼',direct:'直连',json:'JSON',csv:'CSV'};
     const provBadge238=p.provider&&provMap238[p.provider]?'<span class="v105-chip is-prov238">'+provMap238[p.provider]+'</span>':'';
     return '<article class="growth-snap-row222" data-snap-item222="'+p.id+'"><div class="growth-snap-top238"><b>'+new Date(p.time).toLocaleString('zh-CN',{hour12:false})+'</b><div class="growth-snap-tags238">'+provBadge238+(p.baseline?'<span class="v105-chip">第一次记录</span>':'<span class="v105-chip ok">'+p.changeCount+' 谱更新</span>')+(dStr?'<span class="growth-snap-delta238">'+esc(dStr)+'</span>':'')+'</div></div><div class="growth-snap-bot238"><div class="growth-snap-metrics107"><b>'+(p.partial?'≥ ':'')+'OP '+opFixed(p.op)+'</b><span>RT <b>'+fixed(p.rating)+'</b></span></div><div class="growth-snap-actions222"><button type="button" class="btn small" data-snapshot79="'+p.id+'">查看明细</button><button type="button" class="btn small gold" data-snap-report222="'+p.id+'">生成战报图</button></div></div></article>';
    }).join('')+'</div>';
    result.innerHTML=`<div class="course-summary-bar107"><span>${esc(latest?.scope||'国服 · X-VERSE-X 定数 · NEW 20 为 XV＋XVX')}，保留最近 60 次有变化的记录</span>${latest?`<button type="button" class="btn small gold" id="growthLatestReport222">生成最新战报图</button>`:''}</div>`+kpiHtml+(points.length===1?'<div class="source79-empty">再同步到一次新成绩后，这里会画出 OP 和 Rating 的变化曲线。</div>':points.length?`<div class="growth-zoom-toolbar222" id="growthZoomBar222"><div class="growth-zoom-group222" role="group" aria-label="时间跨度"><button type="button" class="btn small" data-gz-preset="7">7天</button><button type="button" class="btn small" data-gz-preset="30">30天</button><button type="button" class="btn small" data-gz-preset="90">90天</button><button type="button" class="btn small gold" data-gz-preset="all">全部</button></div><div class="growth-zoom-group222"><button type="button" class="btn small" id="gzAxisMode222" title="切换横轴按真实时间比例或等距排布">横轴：时间比例</button><button type="button" class="btn small" id="gzZoomIn222" aria-label="放大时间轴">＋ 放大</button><button type="button" class="btn small" id="gzZoomOut222" aria-label="缩小时间轴">－ 缩小</button><button type="button" class="btn small" id="gzReset222">重置</button></div><span class="growth-zoom-hint222" id="gzSpanLabel222">支持滚轮缩放与左右拖动</span></div><div class="growth-charts-grid107" id="growthChartsHost222"></div>`:'<div class="source79-empty">下一次成功同步后，开始记录你的成长。旧成绩不会被当作今天的新进步。</div>')+historyHtml+(data.nextBefore?'<button type="button" class="btn small" id="olderGrowth79" style="margin-top:8px">加载更早记录</button>':'');
    result.querySelector('#olderGrowth79')?.addEventListener('click',()=>load('snapshots',data.nextBefore));
    result.querySelector('#growthLatestReport222')?.addEventListener('click',()=>{if(latest&&typeof window.openAttendanceReport198==='function')window.openAttendanceReport198({sourceId,snapshotId:latest.id});});
    result.querySelectorAll('[data-snapshot79]').forEach(b=>b.onclick=()=>openSnapshot79(sourceId,b.dataset.snapshot79));
    result.querySelectorAll('[data-snap-report222]').forEach(b=>b.onclick=()=>{if(typeof window.openAttendanceReport198==='function')window.openAttendanceReport198({sourceId,snapshotId:Number(b.dataset.snapReport222)});});

    if(points.length>1){
     const times=points.map(p=>Number(p.time)||0);
     const minAll=Math.min(...times),maxAll=Math.max(...times);
     const fullSpan=Math.max(3600_000,maxAll-minAll);
     const minSpan=Math.min(fullSpan,Math.max(3600_000,fullSpan*0.02));
     const zState={minT:minAll,maxT:Math.max(maxAll,minAll+1),axisMode:'time',preset:'all'};
     const opSeries=points.map(p=>({time:Number(p.time)||0,date:new Date(p.time).toLocaleDateString(),fullDate:new Date(p.time).toLocaleString('zh-CN',{hour12:false}),value:p.partial?null:p.op}));
     const rtSeries=points.map(p=>({time:Number(p.time)||0,date:new Date(p.time).toLocaleDateString(),fullDate:new Date(p.time).toLocaleString('zh-CN',{hour12:false}),value:p.rating}));
     const host=result.querySelector('#growthChartsHost222');
     const spanLabel=result.querySelector('#gzSpanLabel222');
     const clampRange=(a,b)=>{
      let span=Math.max(minSpan,Math.min(fullSpan,b-a));
      let lo=a,hi=a+span;
      if(lo<minAll){lo=minAll;hi=lo+span;}
      if(hi>maxAll){hi=maxAll;lo=Math.max(minAll,hi-span);}
      zState.minT=lo;zState.maxT=Math.max(hi,lo+1);
     };
     const paintCharts=()=>{
      if(!host||!host.isConnected)return;
      const opts={axisMode:zState.axisMode,minTime:zState.minT,maxTime:zState.maxT};
      host.innerHTML=source79Line(opSeries,'玩家 OP',opts)+source79Line(rtSeries,'本站重算 Rating',opts);
      const curSpan=Math.max(1,zState.maxT-zState.minT);
      const days=(curSpan/86400_000);
      const pct=Math.min(100,Math.max(1,Math.round((curSpan/fullSpan)*100)));
      if(spanLabel){
       spanLabel.textContent=zState.axisMode==='index'
        ?`等距排列 · 共 ${points.length} 次记录`
        :`${growthFmtAxisTime222(zState.minT,curSpan)} ～ ${growthFmtAxisTime222(zState.maxT,curSpan)} · ${days>=1?days.toFixed(1)+' 天':Math.max(1,Math.round(curSpan/3600_000))+' 小时'} (${pct}%)`;
      }
      result.querySelectorAll('[data-gz-preset]').forEach(btn=>btn.classList.toggle('gold',btn.dataset.gzPreset===zState.preset));
      const modeBtn=result.querySelector('#gzAxisMode222');
      if(modeBtn)modeBtn.textContent=zState.axisMode==='time'?'横轴：时间比例':'横轴：等距序号';
      host.querySelectorAll('[data-growth-svg-stage]').forEach(stage=>{
       stage.addEventListener('wheel',ev=>{
        if(zState.axisMode!=='time'||maxAll<=minAll)return;
        ev.preventDefault();
        const rect=stage.getBoundingClientRect();
        const ratio=Math.max(0,Math.min(1,(ev.clientX-rect.left)/Math.max(1,rect.width)));
        const anchor=zState.minT+(zState.maxT-zState.minT)*ratio;
        const factor=ev.deltaY>0?1.35:0.74;
        const nextSpan=Math.max(minSpan,Math.min(fullSpan,(zState.maxT-zState.minT)*factor));
        zState.preset='';
        clampRange(anchor-nextSpan*ratio,anchor+nextSpan*(1-ratio));
        paintCharts();
       },{passive:false});
       let drag=null;
       stage.addEventListener('pointerdown',ev=>{
        if(zState.axisMode!=='time'||(zState.maxT-zState.minT)>=fullSpan-10)return;
        drag={x:ev.clientX,minT:zState.minT,maxT:zState.maxT,w:Math.max(1,stage.getBoundingClientRect().width)};
        stage.classList.add('is-panning222');
        try{stage.setPointerCapture(ev.pointerId);}catch{}
       });
       stage.addEventListener('pointermove',ev=>{
        if(!drag)return;
        const dx=ev.clientX-drag.x;
        const shift=-((dx/drag.w)*(drag.maxT-drag.minT));
        zState.preset='';
        clampRange(drag.minT+shift,drag.maxT+shift);
        paintCharts();
       });
       const endDrag=()=>{if(drag){drag=null;stage.classList.remove('is-panning222');}};
       stage.addEventListener('pointerup',endDrag);
       stage.addEventListener('pointercancel',endDrag);
      });
     };
     result.querySelectorAll('[data-gz-preset]').forEach(btn=>{
      btn.onclick=()=>{
       const p=btn.dataset.gzPreset;
       zState.axisMode='time';
       zState.preset=p;
       if(p==='all'){zState.minT=minAll;zState.maxT=Math.max(maxAll,minAll+1);}
       else{const win=Number(p)*86400_000;clampRange(Math.max(minAll,maxAll-win),maxAll);}
       paintCharts();
      };
     });
     result.querySelector('#gzAxisMode222').onclick=()=>{zState.axisMode=zState.axisMode==='time'?'index':'time';paintCharts();};
     result.querySelector('#gzZoomIn222').onclick=()=>{
      zState.axisMode='time';zState.preset='';
      const mid=(zState.minT+zState.maxT)/2,half=Math.max(minSpan/2,(zState.maxT-zState.minT)*0.32);
      clampRange(mid-half,mid+half);paintCharts();
     };
     result.querySelector('#gzZoomOut222').onclick=()=>{
      zState.axisMode='time';zState.preset='';
      const mid=(zState.minT+zState.maxT)/2,half=Math.min(fullSpan/2,(zState.maxT-zState.minT)*0.75);
      clampRange(mid-half,mid+half);paintCharts();
     };
     result.querySelector('#gzReset222').onclick=()=>{zState.axisMode='time';zState.preset='all';zState.minT=minAll;zState.maxT=Math.max(maxAll,minAll+1);paintCharts();};
     paintCharts();
    }
   }else if(kind==='trend'){
    const items=Array.isArray(data.data)?data.data:data.data?.trend||data.data?.history||[];result.innerHTML=source79Line(items.map(p=>({time:Date.parse(p.date)||NaN,date:safeDate(p.date),value:Number.isFinite(p.rating)?p.rating:null})),'落雪 Rating')+'<p class="note">'+esc(data.scope)+' 此处为源站历史口径，与本站所选定数重算结果可能不同。</p>';
   }else{
    const entries=Object.entries(data.data||{}).filter(([day,n])=>/^\d{4}-\d{2}-\d{2}$/.test(day)&&Number.isFinite(n)).sort((a,b)=>a[0].localeCompare(b[0])),max=Math.max(1,...entries.map(e=>e[1]));result.innerHTML='<p class="note">表示上传数量，不代表实际游玩次数。'+esc(data.scope)+'</p>'+(entries.length?'<div class="source79-heatmap">'+entries.map(([day,n])=>'<div tabindex="0" title="'+day+' · '+n+' 条" style="--heat:'+Math.max(.12,n/max)+'"><small>'+day.slice(5)+'</small><b>'+n+'</b></div>').join('')+'</div>':'<p class="empty">落雪暂无上传热力图记录。</p>');
   }
  }catch(error){if(serial===requestVersion)result.textContent=error.message;}
 }
 body.querySelectorAll('[data-growth-kind]').forEach(b=>b.onclick=()=>{body.querySelectorAll('[data-growth-kind]').forEach(x=>x.classList.toggle('gold',x===b));load(b.dataset.growthKind);});await load();
}
function source79ChartName(id){return (queryCatalog?.songs||baseCatalog?.songs||catalog?.songs||[]).find(s=>s.id===Number(id))?.title||'曲目 #'+id;}
async function openSnapshot79(sourceId,id,page=1){
 const {dialog,body}=source79Dialog('本次成绩变化明细','snapshot79Dialog');dialog.classList.add('v105-dialog');
 try{
  const data=await api('/api/sources/'+sourceId+'/growth?kind=changes&snapshot='+id+'&page='+page);
  body.innerHTML='<div class="course-summary-bar107"><span>'+new Date(data.time).toLocaleString('zh-CN',{hour12:false})+' · 共 <b>'+data.total+'</b> 张谱面变化</span><button type="button" class="btn small gold" id="snapGenReport222">生成战报图</button></div><div class="v105-list">'+data.changes.map(r=>{
   const diffIdx=Number(r.level_index)||3;
   const delta=(Number.isInteger(r.before)&&Number.isInteger(r.after))?(r.after-r.before):null;
   const deltaTxt=delta!=null?` (${delta>=0?'+':''}${delta.toLocaleString()})`:'';
   return '<article class="course-track105"><img class="course-track-jacket107" src="/jacket/'+r.id+'" width="40" height="40" loading="lazy" decoding="async" alt=""><div class="course-track105-title"><b>'+esc(source79ChartName(r.id))+'</b><small><span class="course-diff-pill107 diff-'+diffIdx+'">'+(DIFF[diffIdx]||'MAS')+'</span> '+({added:'新增记录',removed:'移除 / 不可见',changed:'成绩更新'}[r.kind]||r.kind)+' · <b>'+(r.before==null?'—':r.before.toLocaleString())+' → '+(r.after==null?'—':r.after.toLocaleString())+esc(deltaTxt)+'</b></small></div><div class="course-track-actions105"><span class="v105-chip '+(r.afterMark?'ok':'')+'">'+esc(r.beforeMark||'无')+' → '+esc(r.afterMark||'无')+'</span></div></article>';
  }).join('')+'</div>'+(data.baseline?'<p class="note">这是第一次记录，之后的进步从这里算起。</p>':'')+'<div class="group-pagination"><button type="button" class="btn small" id="snapshotPrev79" '+(page===1?'disabled':'')+'>上一页</button><span>第 '+page+' / '+Math.max(1,Math.ceil(data.total/20))+' 页</span><button type="button" class="btn small" id="snapshotNext79" '+(page*20>=data.total?'disabled':'')+'>下一页</button></div>';
  body.querySelector('#snapGenReport222')?.addEventListener('click',()=>{if(typeof window.openAttendanceReport198==='function')window.openAttendanceReport198({sourceId,snapshotId:Number(id)});});
  body.querySelector('#snapshotPrev79').onclick=()=>openSnapshot79(sourceId,id,page-1);
  body.querySelector('#snapshotNext79').onclick=()=>openSnapshot79(sourceId,id,page+1);
 }catch(error){body.textContent=error.message;}
}
async function openLookup79(){
 if(!siteUser){renderAccountCenter();show('siteAccountDialog');return;}const {body}=source79Dialog('好友快捷查分','lookup79Dialog');
 body.innerHTML='<p class="note">按好友码查看玩家开放的资料与成绩，不会绑定到你的账号，也不会加入站内统计。</p><form id="lookup79Form" class="source79-lookup"><label>查询方式<select id="lookup79Type"><option value="friend">好友码</option><option value="qq">已绑定的 QQ</option></select></label><label>号码<input id="lookup79Friend" inputmode="numeric" required pattern="[0-9]{5,20}"></label><button class="btn gold"'+(session79.lxnsLookupReady?'':' disabled')+'>查分</button></form><div id="lookup79Result" role="status">'+(session79.lxnsLookupReady?'输入好友码开始查询。':'好友查分现在用不了，请过些时候再来。')+'</div>';
 $('#lookup79Friend').addEventListener('input',e=>{e.target.value=e.target.value.replace(/\s/g,'');});
 $('#lookup79Form').onsubmit=async e=>{e.preventDefault();const button=e.submitter,result=$('#lookup79Result');button.disabled=true;result.textContent='正在读取玩家开放的成绩…';try{lookup79Data=await api('/api/lookup/lxns',{method:'POST',body:JSON.stringify({friend:$('#lookup79Friend').value,lookup:$('#lookup79Type').value})});renderLookup79(result);}catch(error){result.textContent=error.message;}finally{button.disabled=false;}};
}
function renderLookup79(result,page=1){
 if(!result?.isConnected||!lookup79Data)return;const data=lookup79Data,records=[...data.scores].sort((a,b)=>(b.rating??-1)-(a.rating??-1)||(b.score??-1)-(a.score??-1)),start=(page-1)*20;
 const eq=data.equippedCollectibles||null;
 if(eq&&(eq.site_trophy||eq.profile_badge)){
  window.ensureCollectiblesFxCss198?.();
  if(!window.renderSiteTrophyHtml&&!window.__dcLookEqWarm){window.__dcLookEqWarm=1;window.ensureActivityHubChunk198?.().then(()=>renderLookup79(result,page)).catch(()=>{window.__dcLookEqWarm=0;});}
 }
 const eqHtml=(eq?.profile_badge&&window.renderProfileBadgeHtml?window.renderProfileBadgeHtml(eq.profile_badge,{dense:true}):'')+(eq?.site_trophy&&window.renderSiteTrophyHtml?window.renderSiteTrophyHtml(eq.site_trophy,{compact:true,dense:true}):'');
 result.innerHTML='<article class="source79-lookup-profile"><b>'+esc(data.player.name)+'</b>'+eqHtml+'<span>Rating '+(Number.isFinite(data.player.rating)?fixed(data.player.rating):'—')+'</span></article><p class="note">'+data.meta.known+' 条有精确分数，'+data.meta.unknown+' 条仅有评级 / 标记。此查询不提供完整全曲 OP。'+(data.cached?' · 显示一分钟内读取的结果':'')+'</p><div class="source79-history">'+records.slice(start,start+20).map(r=>'<article class="source79-record"><strong>'+esc(r.song_name||source79ChartName(r.id))+'</strong><small>'+(DIFF[r.level_index]||'WE')+'</small><b>'+(Number.isInteger(r.score)?r.score.toLocaleString():'精确分数未开放')+'</b><small>'+esc(r.rank||'')+' · '+esc(r.full_combo||'无标记')+'</small></article>').join('')+'</div><div class="source79-actions"><button class="btn" id="lookup79Prev" '+(page===1?'disabled':'')+'>上一页</button><span>'+page+' / '+Math.max(1,Math.ceil(records.length/20))+'</span><button class="btn" id="lookup79Next" '+(start+20>=records.length?'disabled':'')+'>下一页</button></div>';
 result.querySelector('#lookup79Prev').onclick=()=>renderLookup79(result,page-1);result.querySelector('#lookup79Next').onclick=()=>renderLookup79(result,page+1);
}
async function openCollections79(sourceId){
 const {body}=source79Dialog('落雪收藏品进度','collections79Dialog'),source=cloudSources.find(s=>s.id===sourceId);if(source?.provider!=='lxns'||source.mode==='developer'){body.innerHTML='<p>请先绑定本人的落雪完整成绩，再查看收藏品进度。</p>';return;}
 body.innerHTML='<div class="source79-lookup"><label>类型<select id="collectionType79"><option value="trophy">称号</option><option value="character">角色</option><option value="plate">名牌版</option><option value="icon">地图头像</option></select></label><label>搜索<input id="collectionSearch79" type="search" placeholder="输入名称"></label><button class="btn" id="collectionFind79">搜索</button></div><div id="collectionList79"></div><div id="collectionDetail79" role="status"></div>';
 let page=1,revision=0;const load=async()=>{const serial=++revision,list=body.querySelector('#collectionList79');list.textContent='正在读取收藏品…';try{const data=await api('/api/collections/lxns?type='+$('#collectionType79').value+'&search='+encodeURIComponent($('#collectionSearch79').value)+'&page='+page);if(serial!==revision||!body.isConnected)return;list.innerHTML='<div class="source79-collection-list">'+data.items.map(c=>'<button class="btn" data-collection79="'+c.id+'">'+esc(c.name)+'</button>').join('')+'</div><div class="source79-actions"><button class="btn" id="collectionPrev79" '+(page===1?'disabled':'')+'>上一页</button><span>'+page+' / '+Math.max(1,Math.ceil(data.total/20))+'</span><button class="btn" id="collectionNext79" '+(page*20>=data.total?'disabled':'')+'>下一页</button></div>';list.querySelector('#collectionPrev79').onclick=()=>{page--;load();};list.querySelector('#collectionNext79').onclick=()=>{page++;load();};list.querySelectorAll('[data-collection79]').forEach(b=>b.onclick=()=>loadCollection(b.dataset.collection79));}catch(error){list.textContent=error.message;}};
 const loadCollection=async id=>{const detail=body.querySelector('#collectionDetail79');detail.textContent='正在读取本人进度…';try{const result=await api('/api/sources/'+sourceId+'/growth?kind=collection&type='+$('#collectionType79').value+'&id='+id),collection=result.data;detail.innerHTML=collection79Markup(collection);}catch(error){detail.textContent=error.message;}};
 body.querySelector('#collectionFind79').onclick=()=>{page=1;load();};body.querySelector('#collectionType79').onchange=()=>{page=1;load();};await load();
}
function collection79Markup(collection){
 const rules=Array.isArray(collection?.required)?collection.required:[],rank={sssp:'SSS+',sss:'SSS',ssp:'SS+',ss:'SS',sp:'S+',s:'S'},lamp={alljusticecritical:'AJC',alljustice:'AJ',fullcombo:'FC'},known=rules.length&&rules.every(r=>typeof r.completed==='boolean');
 return '<article class="source79-collection-detail"><h3>'+esc(collection?.name||'收藏品')+'</h3>'+(collection?.level!=null?'<p>角色等级 '+esc(collection.level)+'</p>':'')+(known?'<b>'+rules.filter(r=>r.completed).length+' / '+rules.length+' 组条件完成'+(rules.every(r=>r.completed)?' · 源站记录已满足条件':'')+'</b>':'<p class="note">完成状态以落雪返回为准；未提供的部分保持未知。</p>')+rules.map((r,i)=>{
  const requirement=[r.difficulties?.length?r.difficulties.map(d=>DIFF[d]||'WE').join(' / '):'任意难度',rank[r.rank]||r.rank,lamp[r.full_combo]||r.full_combo,r.full_chain].filter(Boolean).join(' · '),songs=Array.isArray(r.songs)?r.songs:[],pending=songs.filter(s=>s.completed!==true);
  return '<details class="source79-collection-rule" '+(i===0?'open':'')+'><summary>条件 '+(i+1)+' · '+esc(requirement)+' · '+(r.completed===true?'已完成':r.completed===false?'未完成':'状态未知')+'</summary>'+(songs.length?'<p>'+songs.filter(s=>s.completed===true).length+' / '+songs.length+' 首已完成</p>'+pending.map(s=>'<p>'+esc(s.title||source79ChartName(s.id))+' · '+(s.completed===false?'未完成':'状态未提供')+(Array.isArray(s.completed_difficulties)&&s.completed_difficulties.length?' · 已完成 '+s.completed_difficulties.map(d=>DIFF[d]||'WE').join('/'):'')+'</p>').join(''):'<p>源站未列出具体曲目。</p>')+'</details>';
 }).join('')+'</article>';
}
