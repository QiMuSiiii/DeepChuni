HOME_TOOL_LIST.splice(HOME_TOOL_LIST.findIndex(t=>t.id==='challenges')+1,
 {id:'teams',homeId:'homeTeams',shortLabel:'Team 小队',label:'Team 小队',icon:'',desc:'创建或加入小队，查看队内 3 曲课题、留言板与活跃排行',run:()=>typeof window.openTeamPage==='function'&&window.openTeamPage('my')},
);
globalThis.teamRankTab=t=>`<button type="button" class="btn ${t==='team'?'gold':''}" data-lb-type="team" role="tab" aria-label="Team 活跃度排行榜" aria-selected="${t==='team'}">Team 排行</button>`;
globalThis.teamRankLoading='<div id="lbTeamHost"><div class="lb-loading107">正在读取 Team 活跃度排行榜…</div></div>';
globalThis.openTeamPage=async(subTab='my',{skipGoto=false}={})=>{if(!isDevSite?.())return;if(!skipGoto&&typeof goto==='function'&&tab!=='team')goto('team');await globalThis.ensureTeamsChunk();let h=document.getElementById('teamPage');if(!h){const act=document.getElementById('activityPage');if(act?.parentNode){h=document.createElement('section');h.id='teamPage';h.className='feature-page team-page';act.after(h);}}if(h)h.hidden=false;return h&&globalThis.DeepChuniTeams?.mountHubView(h,{initialTab:subTab,standalone:true});};

globalThis.showTeamLeaderboard=(lbState107,paintLeaderboardDOM107)=>{
 lbState107.controller?.abort();
 lbState107.controller=null;
 lbState107.pendingKey='';
 lbState107.loading=false;
 lbState107.error='';
 paintLeaderboardDOM107();
 if(typeof window.ensureTeamsChunk==='function'){
  window.ensureTeamsChunk().then(()=>{
   const host=$('#lbTeamHost');
   if(host&&tab==='leaderboard'&&lbState107.type==='team')window.DeepChuniTeams?.mountLeaderboardView(host);
  }).catch(()=>{
   const host=$('#lbTeamHost');
   if(host&&tab==='leaderboard'&&lbState107.type==='team')host.innerHTML='<div class="lb-empty107">Team 排行榜模块加载失败，请刷新重试</div>';
  });
 }
};

globalThis.syncTeamNavigation=()=>{
 const devOn=isDevSite();
 const tabsNav=document.querySelector('nav.tabs');
 if(devOn&&tabsNav&&!$('#teamTabBtn')){
  const tb=document.createElement('button');tb.type='button';tb.className='tab';tb.dataset.tab='team';tb.id='teamTabBtn';tb.textContent='Team';tb.onclick=()=>goto('team');
  const lbBtn=tabsNav.querySelector('[data-tab="leaderboard"]');
  if(lbBtn)lbBtn.after(tb);else tabsNav.append(tb);
 }else if(!devOn){$('#teamTabBtn')?.remove();}
 if(devOn&&!$('#teamPage')){
  const actPage=$('#activityPage');
  if(actPage?.parentNode){
   const sec=document.createElement('section');sec.id='teamPage';sec.className='feature-page team-page';sec.hidden=tab!=='team';
   actPage.after(sec);
  }
 }else if(!devOn){$('#teamPage')?.remove();}
 const syncSidebarTeamBadge=()=>{
  const prof=$('#sidebar .profile');
  if(!prof)return;
  const info=devOn&&session79?.devTeam?session79.devTeam:null;
  let el=$('#sidebarTeamBadge');
  if(!info){el?.remove();return;}
  const emId=/^(?:rainbow|gold|silver|purple|red|yellow|green|normal)$/.test(String(info.emblem?.id||''))?info.emblem.id:'normal';
  const accent=/^#[0-9a-f]{6}$/i.test(String(info.themeColor||''))?info.themeColor:'#0ea5e9';
  if(!el){
   el=document.createElement('button');el.type='button';el.id='sidebarTeamBadge';
   el.onclick=()=>window.openTeamPage?.('my');
   const rr=prof.querySelector('.ratingrow');
   if(rr)prof.insertBefore(el,rr);else prof.append(el);
  }
  el.className='sidebar-team-badge is-emblem-'+emId;
  el.style.setProperty('--tm-accent',accent);
  el.title=`所属 Team · ${info.name}（点击进入 Team 主页）`;
  el.innerHTML=`<span class="stb-tag">${esc(info.tag)}</span><strong class="stb-name">${esc(info.name)}</strong>${info.rank?`<span class="stb-rank">#${Number(info.rank)}</span>`:''}`;
 };
 syncSidebarTeamBadge();
 if(typeof globalThis.DeepChuniRefreshTeam!=='function'){
  globalThis.DeepChuniRefreshTeam=team=>{
   if(!session79)return;
   session79.devTeam=team?{
    id:team.id,name:team.name,tag:team.tag,themeColor:team.themeColor,role:team.viewerRole||team.role||'member',
    rank:team.rank??null,totalTeams:team.totalTeams??0,activityScore:team.activityScore??0,
    memberCount:team.memberCount??0,maxMembers:team.maxMembers??30,activeMemberCount:team.activeMemberCount??0,
    checkedInToday:Boolean(team.checkedInToday),hasCourse:Boolean(team.hasCourse||team.course),
    courseTitle:team.courseTitle||team.course?.title||'',emblem:team.emblem||null
   }:null;
   syncSidebarTeamBadge();
   if(tab==='profile')renderHome?.();
  };
 }
 if(devOn&&!globalThis.__dcTeamJoinHandled){
  const joinCode=new URLSearchParams(location.search).get('teamJoin');
  if(joinCode&&/^[a-zA-Z0-9]{4,16}$/.test(joinCode.trim())){
   globalThis.__dcTeamJoinHandled=true;
   globalThis.__dcPendingTeamJoinCode=joinCode.trim().toUpperCase();
   try{const u=new URL(location.href);u.searchParams.delete('teamJoin');history.replaceState(null,'',u.pathname+u.search+u.hash);}catch{}
   queueMicrotask(()=>window.openTeamPage?.('my'));
  }
 }
};

globalThis.teamPlateMarkup=()=>{
  const devTeamInfo=session79?.devTeam;
  if(!devTeamInfo)return '';
  const emId=/^(?:rainbow|gold|silver|purple|red|yellow|green|normal)$/.test(String(devTeamInfo.emblem?.id||''))?devTeamInfo.emblem.id:'normal';
  const accent=/^#[0-9a-f]{6}$/i.test(String(devTeamInfo.themeColor||''))?devTeamInfo.themeColor:'#0ea5e9';
  const rankBadge=devTeamInfo.rank?`<span class="htp-rank">#${Number(devTeamInfo.rank)}</span>`:'';
  const ckBadge=devTeamInfo.checkedInToday
   ?'<span class="htp-ck is-done" title="今日已完成小队打卡">已打卡</span>'
   :'<span class="htp-ck is-todo" title="点击前往小队打卡">打卡</span>';
  return `<button type="button" class="home-team-plate is-emblem-${emId}" id="homeTeamPlate" style="--tm-accent:${accent}" aria-label="进入所属小队 ${esc(devTeamInfo.name)}" title="所属 Team · ${esc(devTeamInfo.name)}（${esc(devTeamInfo.emblem?.label||'灰')}徽章 · 点击进入 Team 主页）"><span class="htp-emblem" aria-hidden="true"><svg viewBox="0 0 20 20" width="14" height="14" fill="none"><path d="M10 1.8 17.2 5.2v5.1c0 4.2-3 7.2-7.2 8.2-4.2-1-7.2-4-7.2-8.2V5.2L10 1.8Z" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M10 5.4 13.4 9.8 10 14.2 6.6 9.8 10 5.4Z" fill="currentColor"/></svg></span><span class="htp-tag">${esc(devTeamInfo.tag)}</span><strong class="htp-name">${esc(devTeamInfo.name)}</strong><span class="htp-right">${rankBadge}${ckBadge}<span class="htp-arrow" aria-hidden="true">→</span></span></button>`;
};

syncTeamNavigation();
if(tab==='profile')renderHome();
if(tab==='team')openTeamPage('my',{skipGoto:true});
window.dispatchEvent(new Event('team-ready'));
