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
 const mergedExportBar=cloudSources.length>=2&&typeof sourceExportMenuMarkup==='function'?'<div class="source-merged-export-bar"><div class="source-merged-export-info"><strong>总体成绩</strong><small>'+cloudSources.length+' 个数据源里每张谱面的最高成绩</small></div>'+sourceExportMenuMarkup('data-merged-export','best','导出总体成绩 ▾','合并最优 JSON','合并最优 CSV','source-merged-export-menu')+'</div>':'';
 heading.insertAdjacentHTML('afterend','<section id="sourceHub79"><div class="source79-actions source79-top-bind226">'+(oauthReady?oauth79Form('lxns',{id:'accountLXNSOAuth79',label:'一键绑定落雪'}):'')+(fishReady?oauth79Form('fish',{id:'accountFishOAuth',label:'一键绑定水鱼'}):'')+'</div><div class="source79-list">'+(cloudSources.length?cloudSources.map(s=>{
 const isCur=String(current?.sourceId)===String(s.id);
 const status=s.health?.status||'ready';
 const warnBadge=status==='busy'?'<span class="source79-state busy">同步中</span>':status==='reauthorize'?'<span class="source79-state reauthorize">需重新授权</span>':status==='error'?'<span class="source79-state error">同步异常</span>':'';
 const reauth=(s.provider==='lxns'&&oauthReady||s.provider==='fish'&&fishReady)?oauth79Form(s.provider,{label:'重新授权',cls:'btn small source79-reauth-btn226'}):'';
 const syncBtn=s.provider==='direct'?'<button type="button" class="btn small" data-direct-rebind226="'+s.id+'">同步</button>':(!['csv','json'].includes(s.provider)?'<button type="button" class="btn small" data-cloud-sync="'+s.id+'">同步</button>':'');
 const metaParts=['同步 '+source79ShortTime(s.health?.lastSuccess||s.syncedAt)];
 if(s.characterMatch?.name)metaParts.push('头像 '+s.characterMatch.name);
 else if(s.partial)metaParts.push('部分成绩');
 const exportMenu=typeof sourceExportMenuMarkup==='function'?sourceExportMenuMarkup('data-source-export',s.id):'';
 return '<article class="source79-card'+(isCur?' is-current226':'')+'"><div class="source79-head226"><strong>'+esc(s.player?.name||s.displayName||s.label||s.friend_code||'玩家档案')+'</strong><span class="source79-prov226 prov-'+esc(s.provider)+'">'+esc(source79Label(s))+'</span>'+(s.quickSyncPriority?'<span class="bound-tag is-priority">优先</span>':'')+warnBadge+'</div><div class="source79-meta226">'+esc(metaParts.join(' · '))+'</div>'+(s.health?.error?'<p class="source79-error">'+esc(s.health.error)+'</p>':'')+'<div class="source79-actions source79-card-acts226"><button type="button" class="btn small '+(isCur?'is-selected226':'gold')+'" data-cloud-view="'+s.id+'">'+(isCur?'使用中':'使用')+'</button>'+syncBtn+'<button type="button" class="btn small" data-growth79="'+s.id+'">成长</button>'+exportMenu+'<button type="button" class="btn small source79-del226" data-source-delete="'+s.id+'">解绑</button></div>'+(reauth?'<div class="source79-foot226">'+reauth+'</div>':'')+'</article>';
 }).join(''):'<p class="note">还没有绑定成绩。可以授权落雪、水鱼，也可以直连或导入文件。</p>')+'</div>'+mergedExportBar+'<div class="source79-identity"><b>落雪登录关联</b><p>'+ (session79?.lxnsLinked?'已关联，可以使用落雪账号登录本站。解绑成绩数据源不会自动解除登录身份。':'没有关联。用落雪授权绑定后，就能用落雪账号登录本站。')+'</p>'+(session79?.lxnsLinked?'<button class="btn small" id="unlinkLXNS79">解除登录关联</button>':'')+'</div></section>');
 if(session79?.passwordLoginEnabled===false){
  root.querySelector('.account-password-card:has(#passwordForm)').innerHTML='<summary class="account-card-header"><h4>设置本站密码</h4><small>设置后也可用用户名 '+esc(siteUser.username)+' 和密码登录</small></summary><form id="setPassword79"><label>密码<input id="setPasswordValue79" type="password" required minlength="10" maxlength="128" autocomplete="new-password"></label><label>确认密码<input id="setPasswordConfirm79" type="password" required minlength="10" maxlength="128" autocomplete="new-password"></label><p id="setPasswordError79" class="err"></p><button class="btn">保存密码</button></form>';
  $('#setPassword79').onsubmit=async e=>{e.preventDefault();try{await api('/api/account/password/set',{method:'POST',body:JSON.stringify({password:$('#setPasswordValue79').value,confirmPassword:$('#setPasswordConfirm79').value})});await refreshSession();renderAccountCenter();toast('本站密码已设置');}catch(error){$('#setPasswordError79').textContent=error.message;}};
 }
 $('#unlinkLXNS79')?.addEventListener('click',async()=>{try{await api('/api/account/lxns',{method:'DELETE'});await refreshSession();renderAccountCenter();toast('已解除落雪登录关联，成绩档案仍保留');}catch(error){toast(error.message);}});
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
function source79Line(values,label,opts={}){
 const valid=values.filter(r=>Number.isFinite(r.value));
 if(!valid.length)return '<p class="note">暂无'+esc(label)+'记录。</p>';
 const useTime=valid.every(p=>Number.isFinite(p.time));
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
 // Between the figures as shown, so 16.06 → 16.07 never reads +0.00.
 const delta=shown.length>1?Number(fixed(shown.at(-1).value))-Number(fixed(shown[0].value)):0;
 const deltaStr=Math.abs(delta)>=0.005?` (${delta>=0?'+':''}${fixed(delta)})`:'';
 const uid='g222_'+Math.random().toString(36).slice(2,8);
 const ticks=[];
 if(useTime&&viewMax>viewMin){
  for(let k=0;k<=4;k++){
   const x=xLeft+(xW*k)/4;
   ticks.push({x});
  }
 }else if(shown.length){
  ticks.push({x:xLeft},{x:xRight});
 }
 return '<figure class="source79-chart growth-chart107"><figcaption><span>'+esc(label)+'</span><b>'+fixed(shown.at(-1).value)+'<small class="'+(delta>0?'is-up':delta<0?'is-down':'')+'">'+esc(deltaStr)+'</small></b></figcaption><div class="growth-svg-stage222"><svg viewBox="0 0 600 150" role="img" aria-label="'+esc(label)+'，'+shown.length+' 个记录，范围 '+fixed(lo)+' 至 '+fixed(hi)+'"><defs><linearGradient id="'+uid+'Line" x1="0" x2="1"><stop stop-color="#0ea5e9"/><stop offset="1" stop-color="#2dd4bf"/></linearGradient><linearGradient id="'+uid+'Fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0ea5e9" stop-opacity="0.22"/><stop offset="100%" stop-color="#2dd4bf" stop-opacity="0.02"/></linearGradient></defs><path d="M'+xLeft+' '+yBot+'H'+xRight+' M'+xLeft+' '+((yTop+yBot)/2).toFixed(1)+'H'+xRight+' M'+xLeft+' '+yTop+'H'+xRight+'" stroke="rgba(148,163,184,0.24)" stroke-dasharray="4 4" fill="none"/>'+ticks.map(t=>'<line x1="'+t.x.toFixed(1)+'" y1="'+yTop+'" x2="'+t.x.toFixed(1)+'" y2="'+yBot+'" stroke="rgba(148,163,184,0.14)" stroke-dasharray="2 3"/>').join('')+(areaPath?'<path d="'+areaPath+'" fill="url(#'+uid+'Fill)"/>':'')+'<polyline points="'+path+'" stroke="url(#'+uid+'Line)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'+points.map((p,i)=>'<circle cx="'+p[0].toFixed(1)+'" cy="'+p[1].toFixed(1)+'" r="4" fill="#0ea5e9" stroke="#fff" stroke-width="1.5"><title>'+esc(shown[i].fullDate||shown[i].date)+' · '+fixed(shown[i].value)+'</title></circle>').join('')+'</svg></div><div class="growth-chart-axis107"><small>'+esc(shown[0].date)+' · '+fixed(shown[0].value)+'</small><small>'+esc(shown.at(-1).date)+' · '+fixed(shown.at(-1).value)+'</small></div></figure>';
}
async function openGrowth79(sourceId){
 if(!requireScores())return;
 const annual=isAnnualReportVisible()?'<button type="button" class="btn small" data-growth-annual>年度报告</button>':'';
 const bindAnnual=()=>body.querySelector('[data-growth-annual]')?.addEventListener('click',()=>window.openAnnualReportDialog());
 const {dialog,body}=source79Dialog('成长记录');dialog.classList.add('v105-dialog');
 const source=cloudSources.find(s=>s.id===sourceId)||cloudSources[0]||null;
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
 // The other two are LXNS's own history, read through the player's own LXNS source.
 const ownLXNS=s=>s.provider==='lxns'&&s.mode!=='developer',lxns=ownLXNS(source)?source:cloudSources.find(ownLXNS);
 const tabs=lxns?[['snapshots','同步记录'],['trend','落雪 Rating'],['heatmap','上传热力图']]:[];
 body.innerHTML='<div class="growth-bar">'+(tabs.length?'<div class="ui-seg growth-tabs107" role="group" aria-label="记录类型">'+tabs.map(([kind,label],i)=>'<button type="button" data-growth-kind="'+kind+'" aria-pressed="'+!i+'">'+label+'</button>').join('')+'</div>':'')+'<div class="growth-acts"><button type="button" class="btn small gold" id="growthLatestReport222" hidden>生成战报图</button>'+annual+'</div></div><div id="growth79Result" role="status"></div>';
 bindAnnual();
 const result=body.querySelector('#growth79Result'),reportBtn=body.querySelector('#growthLatestReport222');let requestVersion=0,shownProvider='',groupMode='day';
 const utc8Clock=ts=>{const n=Number(ts);if(!Number.isFinite(n)||n<=0)return '';const d=new Date(n+8*3600*1000);return String(d.getUTCHours()).padStart(2,'0')+':'+String(d.getUTCMinutes()).padStart(2,'0');};
 const formatDayHeading=p=>{
  const dayLabel=p.day?p.day.replace(/-/g,'/'):new Date(p.time).toLocaleDateString('zh-CN');
  const firstC=utc8Clock(p.firstTime),lastC=utc8Clock(p.time);
  const range=(Number(p.syncCount)>1&&firstC&&lastC&&firstC!==lastC)?`${firstC}–${lastC}`:lastC;
  return range?`${dayLabel} ${range}`:dayLabel;
 };
 async function load(kind='snapshots',cursor=null){
  const serial=++requestVersion;reportBtn.hidden=true;result.innerHTML='<p class="note">正在读取成长记录…</p>';
  try{
   const qLimit=kind==='snapshots'?('&limit=60'+(groupMode==='day'?'&group=day':'')):'';
   const data=await api('/api/sources/'+(kind==='snapshots'?sourceId:lxns.id)+'/growth?kind='+kind+qLimit+(cursor?'&before='+cursor:''));if(serial!==requestVersion||!body.isConnected)return;
   if(kind==='snapshots'){const isDaily=groupMode==='day'&&data.grouped==='day';const show=()=>{
    // One source at a time: 落雪 and 水鱼 are rarely equally up to date, so a step between them is no progress or loss.
    const provMap238={lxns:'落雪',fish:'水鱼',direct:'直连',json:'JSON',csv:'CSV',rinnet:'RinNET',shironet:'ShiroNet',munet:'MuNET'};
    const providers=[...new Set(data.points.map(p=>p.provider||''))];
    if(!providers.includes(shownProvider))shownProvider=providers.includes(source.provider)?source.provider:providers[0]||'';
    const listed=data.points.filter(p=>(p.provider||'')===shownProvider);
    // Snapshots kept under another region's constants are listed, but not compared or drawn with this source's.
    const regionOf=p=>p?.region||'cn',region=regionOf(listed[0]);
    const points=listed.filter(p=>regionOf(p)===region).reverse();
    const latest=points.at(-1);
    const totalSyncs=listed.reduce((sum,p)=>sum+Math.max(1,Number(p.syncCount)||1),0);
    // From the second record on, the chart captions carry these figures.
    const kpiHtml=points.length===1?`<div class="v105-kpis growth-kpis107">
     <article class="v105-kpi"><small>Rating</small><b>${latest.rating!=null?fixed(latest.rating):'—'}</b></article>
     <article class="v105-kpi"><small>玩家 OP</small><b>${latest.op!=null?(latest.partial?'≥ ':'')+opFixed(latest.op):'—'}</b></article>
    </div>`:'';
    const historyHtml='<div class="source79-history growth-history-list107">'+listed.map((p,idx)=>{
     const next=listed[idx+1],prev=next&&regionOf(next)===regionOf(p)?next:null;
     const baseRt=isDaily&&Number.isFinite(p.prevRating)?p.prevRating:(prev&&Number.isFinite(prev.rating)?prev.rating:null);
     const baseOp=isDaily&&!p.partial&&!p.prevPartial&&Number.isFinite(p.prevOp)?p.prevOp:(prev&&!p.partial&&!prev.partial&&Number.isFinite(prev.op)?prev.op:null);
     const dRt=baseRt!=null&&Number.isFinite(p.rating)?Number(fixed(p.rating))-Number(fixed(baseRt)):null;
     const dOp=baseOp!=null&&!p.partial&&Number.isFinite(p.op)?p.op-baseOp:null;
     const step=(d,format)=>d!=null&&Math.abs(d)>=0.005?' <em class="'+(d>0?'is-up':'is-down')+'">'+(d>0?'+':'')+format(d)+'</em>':'';
     const syncCount=Math.max(1,Number(p.syncCount)||1);
     const timeText=isDaily?formatDayHeading(p):new Date(p.time).toLocaleString('zh-CN',{hour12:false,dateStyle:'short',timeStyle:'short'});
     const mergeBadge=isDaily&&syncCount>1?'<span class="growth-day-badge">合并 '+syncCount+' 次同步</span>':'';
     const metaAttrs=' data-growth-day="'+esc(p.day||'')+'" data-growth-provider="'+esc(p.provider||'')+'" data-growth-region="'+esc(regionOf(p))+'" data-growth-latest="'+(idx===0?'1':'0')+'"';
     return '<article class="growth-snap-row222" data-snap-item222="'+p.id+'"><div class="growth-snap-info"><b>'+esc(timeText)+'</b>'+mergeBadge+'<span>'+(p.baseline?'第一次记录':p.changeCount+' 张谱面有更新')+'</span></div><div class="growth-snap-actions222"><button type="button" class="btn small" data-snapshot79="'+p.id+'"'+metaAttrs+'>明细</button><button type="button" class="btn small" data-snap-report222="'+p.id+'"'+metaAttrs+'>战报图</button></div><div class="growth-snap-info"><span>Rating <b>'+fixed(p.rating)+'</b>'+step(dRt,fixed)+'</span><span>OP <b>'+(p.partial?'≥ ':'')+opFixed(p.op)+'</b>'+step(dOp,opFixed)+'</span></div></article>';
    }).join('')+'</div>';
    const spanDays=points.length>1?(points.at(-1).time-points[0].time)/86400_000:0,ranges=[7,30,90].filter(d=>d<spanDays);
    const singleDayHint=isDaily&&latest&&Number(latest.syncCount)>1
     ?`本日已合并 ${latest.syncCount} 次同步，可直接点击「战报图」生成今日汇总战报；不同日期再有新同步后，这里会画出按日变化曲线。`
     :'再同步到一次新成绩后，这里会画出 OP 和 Rating 的变化曲线。';
    const chartsHtml=points.length>1?`${ranges.length?`<div class="ui-seg growth-ranges" role="group" aria-label="时间范围">${ranges.map(d=>`<button type="button" data-gz-preset="${d}">${d} 天</button>`).join('')}<button type="button" data-gz-preset="all">全部</button></div>`:''}<div class="growth-charts-grid107" id="growthChartsHost222"></div>`:'<div class="source79-empty">'+(points.length?singleDayHint:'下一次成功同步后，开始记录你的成长。旧成绩不会被当作今天的新进步。')+'</div>';
    const groupBar=data.points.length?'<div class="growth-toolbar"><div class="ui-seg growth-group-seg" role="group" aria-label="汇总方式"><button type="button" data-growth-group="day" aria-pressed="'+(groupMode==='day')+'">按日汇总</button><button type="button" data-growth-group="sync" aria-pressed="'+(groupMode==='sync')+'">逐次同步</button></div>'+(providers.length>1?'<div class="ui-seg growth-sources" role="group" aria-label="数据源">'+providers.map(v=>'<button type="button" data-growth-source="'+esc(v)+'" aria-pressed="'+(v===shownProvider)+'">'+esc(provMap238[v]||v||'其他')+'</button>').join('')+'</div>':'')+'</div>':'';
    const listTitle=isDaily
     ?`按日汇总 <small>${data.nextBefore?'最近 ':''}${listed.length} 天${totalSyncs>listed.length?` · 共 ${totalSyncs} 次同步`:''}</small>`
     :`同步记录 <small>${data.nextBefore?'最近 ':''}${listed.length} 次</small>`;
    result.innerHTML=groupBar+kpiHtml+chartsHtml+(listed.length?'<h3 class="growth-list-title">'+listTitle+'</h3>':'')+historyHtml+(data.nextBefore?'<button type="button" class="btn small" id="olderGrowth79">更早的记录</button>':'');
    result.querySelectorAll('[data-growth-group]').forEach(b=>b.onclick=()=>{const nextMode=b.dataset.growthGroup==='sync'?'sync':'day';if(nextMode===groupMode)return;groupMode=nextMode;load('snapshots');});
    result.querySelectorAll('[data-growth-source]').forEach(b=>b.onclick=()=>{shownProvider=b.dataset.growthSource;show();});
    result.querySelector('#olderGrowth79')?.addEventListener('click',()=>load('snapshots',data.nextBefore));
    reportBtn.hidden=!latest;reportBtn.onclick=()=>{if(typeof window.openAttendanceReport198==='function')window.openAttendanceReport198({sourceId,snapshotId:latest.id,group:isDaily?'day':'sync',day:latest.day||'',provider:latest.provider||'',region:regionOf(latest),isLatest:true});};
    result.querySelectorAll('[data-snapshot79]').forEach(b=>b.onclick=()=>openSnapshot79(sourceId,b.dataset.snapshot79,1,isDaily?{group:'day',day:b.dataset.growthDay||'',provider:b.dataset.growthProvider||'',region:b.dataset.growthRegion||''}:{group:'sync'}));
    result.querySelectorAll('[data-snap-report222]').forEach(b=>b.onclick=()=>{if(typeof window.openAttendanceReport198==='function')window.openAttendanceReport198({sourceId,snapshotId:Number(b.dataset.snapReport222),group:isDaily?'day':'sync',day:b.dataset.growthDay||'',provider:b.dataset.growthProvider||'',region:b.dataset.growthRegion||'',isLatest:b.dataset.growthLatest==='1'});});

    if(points.length>1){
     const times=points.map(p=>Number(p.time)||0);
     const minAll=Math.min(...times),maxAll=Math.max(...times);
     const pointDate=p=>isDaily&&p.day?p.day.slice(5).replace('-','/'):new Date(p.time).toLocaleDateString();
     const pointFullDate=p=>isDaily&&p.day?(p.day+(Number(p.syncCount)>1?` · 合并 ${p.syncCount} 次同步`:'')):new Date(p.time).toLocaleString('zh-CN',{hour12:false});
     const opSeries=points.map(p=>({time:Number(p.time)||0,date:pointDate(p),fullDate:pointFullDate(p),value:p.partial?null:p.op}));
     const rtSeries=points.map(p=>({time:Number(p.time)||0,date:pointDate(p),fullDate:pointFullDate(p),value:p.rating}));
     const host=result.querySelector('#growthChartsHost222');
     const paintCharts=range=>{
      const opts={minTime:range==='all'?minAll:Math.max(minAll,maxAll-Number(range)*86400_000),maxTime:Math.max(maxAll,minAll+1)};
      host.innerHTML=source79Line(opSeries,'玩家 OP',opts)+source79Line(rtSeries,'Rating',opts);
      result.querySelectorAll('[data-gz-preset]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.gzPreset===range)));
     };
     result.querySelectorAll('[data-gz-preset]').forEach(btn=>{btn.onclick=()=>paintCharts(btn.dataset.gzPreset);});
     paintCharts('all');
    }
    };show();
   }else if(kind==='trend'){
    const items=Array.isArray(data.data)?data.data:data.data?.trend||data.data?.history||[];result.innerHTML=source79Line(items.map(p=>({time:Date.parse(p.date)||NaN,date:safeDate(p.date),value:Number.isFinite(p.rating)?p.rating:null})),'落雪 Rating')+'<p class="note">这是落雪记录的 Rating，和本站按所选定数算出的可能不同。</p>';
   }else{
    const entries=Object.entries(data.data||{}).filter(([day,n])=>/^\d{4}-\d{2}-\d{2}$/.test(day)&&Number.isFinite(n)).sort((a,b)=>a[0].localeCompare(b[0])),max=Math.max(1,...entries.map(e=>e[1]));result.innerHTML='<p class="note">每天上传到落雪的成绩条数，不等于游玩次数。</p>'+(entries.length?'<div class="source79-heatmap">'+entries.map(([day,n])=>'<div tabindex="0" title="'+day+' · '+n+' 条" style="--heat:'+Math.max(.12,n/max)+'"><small>'+day.slice(5)+'</small><b>'+n+'</b></div>').join('')+'</div>':'<p class="empty">落雪暂无上传热力图记录。</p>');
   }
  }catch(error){if(serial===requestVersion)result.textContent=error.message;}
 }
 body.querySelectorAll('[data-growth-kind]').forEach(b=>b.onclick=()=>{body.querySelectorAll('[data-growth-kind]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));load(b.dataset.growthKind);});await load();
}
function source79ChartName(id){return (queryCatalog?.songs||baseCatalog?.songs||catalog?.songs||[]).find(s=>s.id===Number(id))?.title||'曲目 #'+id;}
async function openSnapshot79(sourceId,id,page=1,opts={}){
 const isDaily=opts?.group==='day';
 const {dialog,body}=source79Dialog(isDaily?'本日成绩变化汇总':'本次成绩变化明细','snapshot79Dialog');dialog.classList.add('v105-dialog');
 try{
  const params=new URLSearchParams({kind:'changes',page:String(page)});
  if(isDaily){
   params.set('group','day');
   if(opts.day)params.set('day',opts.day);
   else params.set('snapshot',String(id));
   if(opts.provider)params.set('provider',opts.provider);
   if(opts.region)params.set('region',opts.region);
  }else{
   params.set('snapshot',String(id));
  }
  const data=await api('/api/sources/'+sourceId+'/growth?'+params.toString());
  const headInfo=isDaily&&Number(data.syncCount)>1
   ?`${esc(data.day||'')} · 合并 <b>${data.syncCount}</b> 次同步 · 共 <b>${data.total}</b> 张谱面变化`
   :`${isDaily&&data.day?esc(data.day):new Date(data.time).toLocaleString('zh-CN',{hour12:false})} · 共 <b>${data.total}</b> 张谱面变化`;
  body.innerHTML='<div class="course-summary-bar107"><span>'+headInfo+'</span><button type="button" class="btn small gold" id="snapGenReport222">生成战报图</button></div><div class="v105-list">'+data.changes.map(r=>{
   const diffIdx=Number(r.level_index)||3;
   const delta=(Number.isInteger(r.before)&&Number.isInteger(r.after))?(r.after-r.before):null;
   const deltaTxt=delta!=null?` (${delta>=0?'+':''}${delta.toLocaleString()})`:'';
   return '<article class="course-track105"><img class="course-track-jacket107" src="/jacket/'+r.id+'" width="40" height="40" loading="lazy" decoding="async" alt=""><div class="course-track105-title"><b>'+esc(source79ChartName(r.id))+'</b><small><span class="course-diff-pill107 diff-'+diffIdx+'">'+(DIFF[diffIdx]||'MAS')+'</span> '+({added:'新增记录',removed:'移除 / 不可见',changed:'成绩更新'}[r.kind]||r.kind)+' · <b>'+(r.before==null?'—':r.before.toLocaleString())+' → '+(r.after==null?'—':r.after.toLocaleString())+esc(deltaTxt)+'</b></small></div><div class="course-track-actions105"><span class="v105-chip '+(r.afterMark?'ok':'')+'">'+esc(r.beforeMark||'无')+' → '+esc(r.afterMark||'无')+'</span></div></article>';
  }).join('')+'</div>'+(data.baseline?'<p class="note">这是第一次记录，之后的进步从这里算起。</p>':'')+'<div class="group-pagination"><button type="button" class="btn small" id="snapshotPrev79" '+(page===1?'disabled':'')+'>上一页</button><span>第 '+page+' / '+Math.max(1,Math.ceil(data.total/20))+' 页</span><button type="button" class="btn small" id="snapshotNext79" '+(page*20>=data.total?'disabled':'')+'>下一页</button></div>';
  body.querySelector('#snapGenReport222')?.addEventListener('click',()=>{if(typeof window.openAttendanceReport198==='function')window.openAttendanceReport198({sourceId,snapshotId:Number(id),...(isDaily?{group:'day',day:data.day||opts.day||'',provider:data.provider||opts.provider||'',region:data.region||opts.region||''}:{group:'sync'})});});
  body.querySelector('#snapshotPrev79').onclick=()=>openSnapshot79(sourceId,id,page-1,opts);
  body.querySelector('#snapshotNext79').onclick=()=>openSnapshot79(sourceId,id,page+1,opts);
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
