// 账号中心「隐私设置」：别人能看到什么，都在这里开关。与上榜设置同在 lb-settings 分包，打开时才加载。
// 展柜与劲敌的开关存在 /api/showcase/settings，站内统计按数据源存。
async function openPrivacySettings({handle=''}={}){
 if(!siteUser){show('siteAccountDialog');return;}
 const dialog=insightDialog('privacyDialog','隐私设置'),body=dialog.querySelector('.insight-body');
 body.innerHTML='<p class="note" role="status">正在读取…</p>';
 let showcase,saving=false;
 try{showcase=(await api('/api/showcase/settings')).settings;}
 catch(error){body.innerHTML='<p class="err" role="alert">'+esc(error.message)+'</p>';return;}
 const modeNames={public:'公开上榜',anonymous:'匿名上榜',off:'不参与'};
 function boardSummary(){
  const pref=leaderboardPreferences(siteUser.preferences),own=Object.values(pref.boards).filter(mode=>mode!==pref.mode).length;
  return modeNames[pref.mode]+(own?`，${own} 个榜单单独设置`:'');
 }
 const row=(attr,title,note,on)=>`<label class="ui-switch-row"><span><b>${title}</b><small>${note}</small></span><input type="checkbox" role="switch" class="ui-switch" ${attr}${on?' checked':''}${saving?' disabled':''}></label>`;
 const sources=cloudSources.filter(s=>s.sampleEligible!==false&&!['csv','manual'].includes(s.provider)&&!['csv','manual'].includes(s.mode));
 function paint(){
  body.innerHTML=`<p class="err" role="alert" hidden></p>
  <div class="ui-switch-row"><span><b>排行榜</b><small>${boardSummary()}</small></span><button type="button" class="btn small" id="privacyBoards">上榜设置</button></div>
  ${row('data-privacy="showcaseEnabled"','个人展柜',showcase.showcaseEnabled?`公开中：${esc(location.host)}/u/${esc(showcase.handle)}`:'打开后，拿到链接的人能看到你的 Rating、OP、代表作和前 10 首成绩',showcase.showcaseEnabled)}
  ${row('data-privacy="rivalEnabled"','允许别人把我加为劲敌',`对方输入你的用户名「${esc(siteUser.username)}」就能添加，并逐首比较成绩`,showcase.rivalEnabled)}
  ${sources.length?`<h3>站内统计</h3><p class="note">成绩匿名计入统计数据页，别人看不到是谁。</p>${sources.map(s=>row(`data-privacy-sample="${esc(s.id)}"`,esc(sourceProviderLabel(s)),esc(s.player?.name||s.displayName||s.label||s.friend_code||'玩家档案'),!s.sampleOptedOut)).join('')}`:''}`;
  body.querySelector('#privacyBoards').onclick=()=>{openLeaderboardSettings();$('#leaderboardSettings').addEventListener('close',paint,{once:true});};
  body.querySelectorAll('[data-privacy]').forEach(input=>{input.onchange=()=>change(input,async()=>{
   // Read again first: the showcase may have been edited meanwhile, and saving replaces all of it.
   const {settings}=await api('/api/showcase/settings');
   settings[input.dataset.privacy]=input.checked;
   if(settings.showcaseEnabled)settings.handle ||= handle||siteUser.username.toLowerCase();
   showcase=(await api('/api/showcase/settings',{method:'PUT',body:JSON.stringify(settings)})).settings;
  });});
  body.querySelectorAll('[data-privacy-sample]').forEach(input=>{input.onchange=()=>change(input,async()=>{
   const id=input.dataset.privacySample,source=sources.find(s=>String(s.id)===id);
   await api('/api/sources/'+encodeURIComponent(id)+'/sample',input.checked?{method:'POST',body:'{}'}:{method:'DELETE'});
   source.sampleOptedOut=!input.checked;
   // The choice is stored by now; a failed refresh must not turn the switch back.
   try{await window.idbCache105?.invalidateSource(id);await refreshSession();}catch(error){toast('已保存，页面刷新失败：'+error.message);}
   renderAccountCenter();updateCommunitySourceStatus();
   if($('#localCommunityPanel')?.dataset.ready&&typeof loadCommunity==='function')loadCommunity(true);
  });});
 }
 async function change(input,save){
  const attr=[...input.attributes].find(a=>a.name.startsWith('data-privacy'));
  // Saving replaces all the settings, so one switch at a time.
  const lock=on=>{saving=on;body.querySelectorAll('.ui-switch').forEach(s=>{s.disabled=on;});};
  lock(true);
  try{await save();lock(false);if(!dialog.open)return;paint();body.querySelector(`[${attr.name}="${CSS.escape(attr.value)}"]`)?.focus();}
  catch(error){
   lock(false);input.checked=!input.checked;
   const box=body.querySelector('[role=alert]');box.textContent=error.message;box.hidden=false;
   // The username does not always work as a link name; the showcase is where to pick another.
   if(input.dataset.privacy==='showcaseEnabled'&&[400,409].includes(error.status)){toast(error.message);if($('#showcaseDialog')?.open)dialog.close();else openShowcaseSettings199();}
  }
 }
 paint();
}
window.openPrivacySettings=openPrivacySettings;
