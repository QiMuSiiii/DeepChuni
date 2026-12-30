// Shared account/source controls and own-player growth tools.
let lookup79Data=null;
const source79Label=s=>s.provider==='direct'?'直连':s.provider==='rinnet'?'私服卡号 · RinNET':s.provider==='shironet'?'私服卡号 · ShiroNet':s.provider==='munet'?'私服卡号 · MuNET':s.provider==='fish'?(s.mode==='fish-oauth'?'水鱼 · 授权':'水鱼 · Token'):s.provider==='lxns'?(s.mode==='personal'?'落雪 · 密钥':s.mode==='developer'?'落雪 · 查询':'落雪 · 授权'):sourceMark(s).title;
const source79ShortTime=ts=>{if(!ts)return '尚未同步';const d=new Date(ts);if(Number.isNaN(d.getTime()))return '尚未同步';const pad=n=>String(n).padStart(2,'0');return `${d.getMonth()+1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;};
function oauth79Form(provider,{id='',login=false,label='',cls='btn gold'}={}){return '<form class="source79-auth" method="post" action="/api/oauth/'+provider+'/start"><input type="hidden" name="intent" value="'+(login?'login':'link')+'"><button class="'+cls+'"'+(id?' id="'+id+'"':'')+'>'+esc(label||'一键绑定'+(provider==='lxns'?'落雪':'水鱼')+'成绩')+'</button></form>';}
const renderAccount79Base=renderAccountCenter;
renderAccountCenter=function(){
 renderAccount79Base();const root=$('#siteAccountBody');
 if(root&&!siteUser&&oauthReady&&authMode==='login')root.insertAdjacentHTML('afterbegin',oauth79Form('lxns',{id:'lxnsLogin79',login:true,label:'落雪一键登录'}));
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
async function openLookup79(){
 if(!siteUser){renderAccountCenter();show('siteAccountDialog');return;}const {body}=source79Dialog('好友快捷查分','lookup79Dialog');
 body.innerHTML='<p class="note">按好友码查看玩家开放的资料与成绩，不会绑定到你的账号，也不会加入站内统计。</p><form id="lookup79Form" class="source79-lookup"><label>查询方式<select id="lookup79Type"><option value="friend">好友码</option><option value="qq">已绑定的 QQ</option></select></label><label>号码<input id="lookup79Friend" inputmode="numeric" required pattern="[0-9]{5,20}"></label><button class="btn gold"'+(session79.lxnsLookupReady?'':' disabled')+'>查分</button></form><div id="lookup79Result" role="status">'+(session79.lxnsLookupReady?'输入好友码开始查询。':'好友查分现在用不了，请过些时候再来。')+'</div>';
 $('#lookup79Friend').addEventListener('input',e=>{e.target.value=e.target.value.replace(/\s/g,'');});
 $('#lookup79Form').onsubmit=async e=>{e.preventDefault();const button=e.submitter,result=$('#lookup79Result');button.disabled=true;result.textContent='正在读取玩家开放的成绩…';try{lookup79Data=await api('/api/lookup/lxns',{method:'POST',body:JSON.stringify({friend:$('#lookup79Friend').value,lookup:$('#lookup79Type').value})});renderLookup79(result);}catch(error){result.textContent=error.message;}finally{button.disabled=false;}};
}
function source79ChartName(id){return (queryCatalog?.songs||baseCatalog?.songs||catalog?.songs||[]).find(s=>s.id===Number(id))?.title||'曲目 #'+id;}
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
