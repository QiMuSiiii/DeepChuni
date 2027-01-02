// The home page shows one server at a time, or 综合: all of them together. What each is put together from is worked out
// in score-domain.js. Only real sources own a profile; the manual collection can take part.
function personalSources(view){
 return [...cloudSources,{id:'manual',provider:'manual',displayName:'手动成绩',scores:manualScoresIn(view)}];
}
// The entered scores that belong to what is shown, or to another view.
const manualScoresIn=view=>manualScores.length?manualScoresOf(personalChoice(view),manualScores):manualScores;
// Where a score entered now goes: a server the player has. Without one it names none, as before.
function manualServers(){
 const {view,tabs,manual}=personalChoice(),servers=tabs.filter(v=>GAME_SERVERS.includes(v));
 return {servers,home:manual,shown:servers.find(s=>s===view)||servers.find(s=>s===manual)||servers[0]||''};
}
const manualScoreAt=(id,level,server,{home}=manualServers())=>manualScores.filter(r=>r.id===id&&r.level_index===level&&(r.server||home)===(server||home)).sort((a,b)=>!!b.server-!!a.server)[0];
// What a score entered there starts from: the best that the sources of that server have for the chart, if they are read already.
function syncedScoreAt(id,level,server){
 const {sourceId,plan}=personalChoice(server),held=window.scoreSources().held;
 return [...new Set([sourceId,...plan.enabled])].flatMap(own=>(own===current?.sourceId?current.scores:held.get(own)?.data?.scores)||[])
  .filter(r=>r.id===id&&r.level_index===level).sort((a,b)=>b.score-a.score)[0];
}
function manualServerField(id,{servers,shown}=manualServers(),value=shown){
 return servers.length>1?`<label for="${id}">服务器<select id="${id}">${servers.map(s=>`<option value="${s}"${s===value?' selected':''}>${SERVER_NAMES[s]}</option>`).join('')}</select></label>`:'';
}
async function saveManualScore(record,server,old){
 const owner=siteUser.id,result=await api('/api/manual-scores',{method:'POST',body:JSON.stringify({...record,server,...old?{from:old.server||''}:{}})});
 if(siteUser?.id!==owner)throw Error('账号已切换');
 manualScores=result.scores;
 const next=server&&countEntered(serverState(),server);if(next)await saveServerView(next);
}
async function removeManualScore(record){
 const owner=siteUser.id,result=await api(`/api/manual-scores/${record.id}/${record.level_index}?server=${record.server||''}`,{method:'DELETE'});
 if(siteUser?.id!==owner)throw Error('账号已切换');
 manualScores=result.scores;
}
// Told on saving, as the score would not be seen anywhere.
function manualSavedText(server){
 if(!server||personalChoice(server).plan.enabled.includes('manual'))return '已保存手动成绩';
 return `已保存。${SERVER_NAMES[server]}没有计入手动成绩，可以在它的「合并设置」里勾选`;
}
// Before choices were kept with the account, whether sources are put together was noted in the browser only.
function personalPrefs(fallbackId=current?.sourceId){
 const prefs=siteUser?.preferences||{};
 if(prefs.serverView||prefs.personalSource||prefs.qqBotSource||prefs.mergeStrategy||!SERVER_MODES.includes(read('chuni-merge-strategy-105','single')))return prefs;
 const ids=cloudSources.map(s=>s.id),first=[prefs.viewSource,fallbackId,...ids].find(id=>ids.includes(id)),order=[...new Set([first,...ids,'manual'])].filter(Boolean);
 return {...prefs,personalSource:{mode:'best',sourceId:first,sourceIds:order,plan:{mode:'best',order,enabled:order}}};
}
// Those choices, and the constants noted in this browser only, go to the account once, so that the bot and other devices follow.
async function keepLocalChoices(){
 const owner=siteUser?.id;if(!owner||!cloudSources.length)return;
 for(const s of cloudSources)if(!s.libraryRegion&&!s.constantVersion){
  const noted=readLocalSourceCatalogPref('cloud-'+s.id);if(!noted)continue;
  try{await api('/api/sources/'+encodeURIComponent(s.id)+'/preferences',{method:'PATCH',body:JSON.stringify(noted)});Object.assign(s,noted);}catch{return;}
  if(siteUser?.id!==owner)return;
 }
 const {personalSource}=personalPrefs();
 if(personalSource&&!siteUser.preferences?.personalSource&&!siteUser.preferences?.serverView)await saveServerView(serverState());
}
const personalChoice=view=>personalSourceChoice(personalPrefs(),cloudSources,current?.sourceId,view);
// The catalogue and constants of a source: those of its server, which the page has when it shows that server.
function sourceScope(source,account=null,sources=cloudSources){
 if(!account&&source&&serverOfSource(source.id)===serverOfSource(current?.sourceId))return {libraryRegion,constantVersion};
 return resolveSourceCatalogPreference({key:'cloud-'+source?.id,provider:source?.provider,meta:{region:source?.server},jsonCatalog:source?.jsonCatalog,...account,sourceId:source?.id,server:source?.server},sources);
}
const personalPlan=()=>personalChoice().plan;
const personalView=()=>siteUser&&personalChoice().sourceIds.length?'combined':'single';
const serverOfSource=id=>Object.entries(serverGroups(cloudSources)).find(([,ids])=>ids.includes(id))?.[0]||'';
function serverViewName(view){
 if(view==='all')return '综合';
 const file=cloudSources.find(s=>'source:'+s.id===view);
 return SERVER_NAMES[view]||fileViewName(file?.displayName||file?.player?.name,Object.keys(serverGroups(cloudSources)).filter(v=>v.startsWith('source:')).length);
}
// Every server has its colour, next to its name wherever servers are told apart. A file has its own mark.
const serverDot=view=>view.startsWith('source:')?'<i class="file-mark" aria-hidden="true"></i>':`<i class="server-dot" data-server="${esc(view)}" aria-hidden="true"></i>`;
// The channel shown while others of the same server are left out, as in 「仅水鱼」.
function onlySource({view,mode,sourceId}=personalChoice()){
 if(mode!=='single'||(serverGroups(cloudSources)[view]||[]).length<2)return '';
 return sourceProviderShort226(cloudSources.find(s=>s.id===sourceId));
}
function withServerView(state){
 const {choice,...fields}=serverViewFields(personalPrefs(),cloudSources,current?.sourceId,state);
 return {choice,patch:{...fields,viewSource:choice.sourceId,mergeStrategy:choice.mode,pureCnOnly:false}};
}
const serverState=()=>structuredClone(serverViewState(personalPrefs(),cloudSources,current?.sourceId));
// The last choice made is the one that stays, and one that could not be saved gives way to the last that was.
let viewTurn=0,viewWaiting=0,viewSaved=null;
async function saveServerView(state){
 const owner=siteUser?.id;
 if(!owner||!cloudSources.length)return false;
 const turn=++viewTurn,{choice,patch}=withServerView(state),here=()=>siteUser?.id===owner;
 if(!viewWaiting++||viewSaved.owner!==owner)viewSaved={owner,prefs:siteUser.preferences,account:current};
 const held=viewSaved;
 let saved=true;
 try{
  const loaded=current?.sourceId!==choice.sourceId?await loadCloud(choice.sourceId,false):current;
  if(!loaded||!here()||turn!==viewTurn)return false;
  cloudLoad++;
  siteUser.preferences={...siteUser.preferences,...patch};viewPatch={owner,fields:patch};
  setRows();render();
  rememberTask=rememberTask.then(async()=>{
   if(!here())return;
   await api('/api/account/preferences',{method:'PUT',body:JSON.stringify(patch)});
   Object.assign(held,{prefs:{...held.prefs,...patch},account:loaded});
  }).catch(()=>{
   saved=false;
   if(!here()||turn!==viewTurn)return;
   viewPatch=null;
   siteUser.preferences={...siteUser.preferences,...Object.fromEntries(Object.keys(patch).map(k=>[k,held.prefs?.[k]]))};
   if(held.account&&current===loaded&&held.account!==loaded)activate(held.account,false);
   else{setRows();render();}
   toast('保存失败，已恢复原选择');
  });
  await rememberTask;
  return saved;
 }finally{if(!--viewWaiting&&viewPatch?.owner===owner)viewPatch=null;}
}
const chooseServerView=view=>saveServerView({...serverState(),view});
// The source whose name, level and catalogue go with what is shown.
async function showPrimary(){
 const id=siteUser&&cloudSources.length&&personalChoice().sourceId;
 if(id&&id!==current?.sourceId)await loadCloud(id,false);
}
// A source was just bound or updated. It is shown where it belongs, with the profile of that server.
function rememberSource(id){
 const home=siteUser&&serverOfSource(id);if(!home)return;
 const {view,sourceId,sourceIds}=personalChoice(),owner=siteUser.id,later=()=>setTimeout(()=>{if(siteUser?.id===owner)showPrimary().catch(e=>toast(e.message));});
 if(view===home||view==='all'&&(sourceIds.includes(id)||sourceId===id))return later();
 const {patch}=withServerView({...serverState(),view:home});viewTurn++;
 siteUser.preferences={...siteUser.preferences,...patch};viewPatch={owner,fields:patch};
 rememberTask=rememberTask.then(()=>siteUser?.id===owner?api('/api/account/preferences',{method:'PUT',body:JSON.stringify(patch)}):null).catch(()=>{}).then(()=>{if(viewPatch?.fields===patch)viewPatch=null;});
 later();
}
function sourcePickerHTML(){
 const choice=personalChoice(),only=onlySource(choice);
 const chip=v=>`<button type="button" class="hsb-chip226${v===choice.view?' is-active':''}" data-server-tab="${esc(v)}" data-server="${esc(v)}" aria-pressed="${v===choice.view}">${v===choice.view?'<span class="hsb-chk226" aria-hidden="true">✓</span>':serverDot(v)}<span class="hsb-chip-txt226">${esc(serverViewName(v))}</span></button>`;
 return `<div class="hsb-list226" role="group" aria-label="选择服务器">${choice.tabs.length>1?choice.tabs.map(chip).join(''):`<span class="hsb-label226">${serverDot(choice.view)}${esc(serverViewName(choice.view))}</span>`}${only?`<span class="hsb-only">仅${esc(only)}</span>`:''}</div>`;
}
function wireSourcePicker(bar){
 for(const btn of bar.querySelectorAll('[data-server-tab]'))btn.onclick=async()=>{
  if(btn.getAttribute('aria-pressed')==='true')return;
  btn.disabled=true;
  try{await chooseServerView(btn.dataset.serverTab);}
  catch(err){toast(err.message);}
  finally{btn.disabled=false;}
 };
 const list=bar.querySelector('.hsb-list226'),active=list?.querySelector('.is-active');
 if(active&&list.clientWidth)list.scrollLeft=Math.max(0,active.offsetLeft-list.offsetLeft-list.clientWidth+active.offsetWidth);
}
// Who kept to one channel before servers came in still does, and is told once that they can be put together.
function mountServerAsk(bar){
 const choice=siteUser&&cloudSources.length?personalChoice():null,only=choice&&GAME_SERVERS.includes(choice.view)?onlySource(choice):'';
 if(!only||serverState().asked)return;
 const {view,sourceId}=choice,others=[...new Set(serverGroups(cloudSources)[view].filter(id=>id!==sourceId).map(id=>sourceProviderShort226(cloudSources.find(s=>s.id===id))))].filter(n=>n!==only).join('、');
 const note=document.createElement('section');note.className='server-ask';
 note.innerHTML=`<p>现在只看${esc(only)}。${esc(serverViewName(view))}还绑定了${others?esc(others):'另一个账号'}，可以合并成一份，每张谱面取最高成绩。</p><div><button type="button" class="btn small gold" data-merge>合并显示</button><button type="button" class="btn small" data-keep>仍只看${esc(only)}</button></div>`;
 const save=async(e,state,done)=>{
  for(const b of note.querySelectorAll('button'))b.disabled=true;
  try{if(await saveServerView({...state,asked:true}))toast(done);}
  catch(err){toast(err.message);for(const b of note.querySelectorAll('button'))b.disabled=false;}
 };
 note.querySelector('[data-merge]').onclick=e=>{
  const state=serverState(),own=state.servers[view]||{};
  state.servers[view]={mode:'best',order:own.order||[],off:(own.off||[]).filter(id=>id==='manual'),...own.quiet?{quiet:true}:{}};
  save(e,state,'已合并显示，可以在「管理数据源」的「合并设置」里改回');
 };
 note.querySelector('[data-keep]').onclick=e=>save(e,serverState(),'以后可以在「管理数据源」的「合并设置」里合并');
 bar.after(note);
}
// Scores the region shown does not have, for sources of another one. 综合 follows the region of its first source, which
// belongs to that server, so it only says so.
function mountHiddenScores(bar){
 if(!siteUser||!current?.sourceId||queryBusy||queryCatalog?.meta?.queryKey!==libraryRegion+':'+constantVersion)return;
 const {base,label}=parseLibraryRegion164(libraryRegion);if(constantVersion!==defaultConstantVersion(base))return;
 const {merged,held}=window.scoreSources(),away=merged.map(s=>sourceRegion({provider:s.provider,jsonCatalog:(s.id===current.sourceId?current:held.get(String(s.id))?.data)?.jsonCatalog})).find(r=>r&&r!==base);
 const n=away?scoresOutside(effectiveScores(),queryCatalog).length:0;if(!n)return;
 const note=document.createElement('section'),name=parseLibraryRegion164(away).label;note.className='server-ask';note.dataset.hiddenScores=n;
 note.innerHTML=`<p>有 ${n.toLocaleString()} 张谱面的成绩不在${esc(label.replace(/（.*/,''))}曲库，这里没有显示。</p>${personalChoice().view==='all'?'':`<div><button type="button" class="btn small">改用${name}曲库</button></div>`}`;
 note.querySelector('button')?.addEventListener('click',()=>{
  libraryRegion=composeLibraryRegion164(away,parseLibraryRegion164(libraryRegion).includeDeleted);
  constantVersion=away==='jp'&&privateServerVersion(cloudSources.find(s=>s.id===current.sourceId),cloudSources)||defaultConstantVersion(away);
  changeQueryCatalog();
 });
 bar.after(note);
}
// Views that are put together from more than one part have something to set.
const settableViews=()=>personalChoice().tabs.filter(v=>{
 const {order,enabled}=personalChoice(v).plan;
 return order.filter(id=>id!=='manual'||manualScoresIn(v).length).length>1||order.some(id=>id!=='manual'&&!enabled.includes(id));
});
// How a view is put together, in a few words: 「最优 · 落雪、水鱼」, or by servers for 综合.
function planSummary(view){
 const {mode,enabled}=personalChoice(view).plan,parts=enabled.filter(id=>id!=='manual'||manualScoresIn(view).length);
 const names=[...new Set(parts.map(id=>id==='manual'?'手动成绩':view==='all'?serverViewName(serverOfSource(id)):sourceName226(cloudSources.find(s=>s.id===id))))];
 return parts.length>1?(mode==='best'?'最优':'补全')+' · '+names.join('、'):names.length?'仅'+names[0]:'';
}
// 综合 names the server of a channel, as 落雪 alone does not say it.
function planSourceName(view,id){
 const s=cloudSources.find(s=>s.id===id),name=sourceName226(s),server=SERVER_NAMES[serverOfSource(id)];
 return view==='all'&&server&&!name.startsWith(server)?server+' · '+name:name;
}
// Each server, and 综合, is set by itself, from where it is listed.
function openSourcePlan(wanted){
 let dialog=$('#sourcePlanDialog');
 if(!dialog){
  dialog=document.createElement('dialog');
  dialog.id='sourcePlanDialog';dialog.className='insight-dialog';
  document.body.append(dialog);
 }
 const owner=siteUser.id,views=settableViews(),shown=personalChoice().view;
 if(!views.length)return toast('绑定第二个数据源后，可以在这里设置怎么合并');
 const view=[wanted,shown].find(v=>views.includes(v))||views[0],plan=personalChoice(view).plan,entered=manualScoresIn(view).length;
 let changed=false;
 // Manual scores that do not exist yet are not listed, and would be in the way of moving the others.
 if(!entered)plan.order.sort((a,b)=>(a==='manual')-(b==='manual'));
 dialog.innerHTML=`<form method="dialog" class="dialoghead"><h2>${serverDot(view)}${esc(serverViewName(view))}的合并设置</h2><button class="btn small">关闭</button></form>
 <div class="insight-body"><h3 id="planModeTitle">合并方式</h3>
 <div class="score-scope-switch164" role="group" aria-labelledby="planModeTitle">
 <button class="score-scope-btn164" data-plan-mode="best">最优</button><button class="score-scope-btn164" data-plan-mode="primary_fill">补全</button></div>
 <p class="note" data-plan-hint></p>
 <h3 id="planListTitle">参与合并的数据源</h3><div data-plan-list role="group" aria-labelledby="planListTitle"></div>
 <p class="note">第一个勾选的数据源提供昵称、好友码和等级。QQ 机器人使用同样的设置。</p>
 </div><button class="btn gold" data-plan-save>保存</button>`;
 const list=dialog.querySelector('[data-plan-list]'),save=dialog.querySelector('[data-plan-save]');
 let dragging=null;
 const touch=()=>{changed=true;};
 function move(from,to){
  if(from===null||from===to||to<0||to>=plan.order.length)return;
  plan.order.splice(to,0,plan.order.splice(from,1)[0]);touch();draw();
 }
 function draw(){
  plan.enabled=plan.order.filter(id=>plan.enabled.includes(id));
  save.disabled=!plan.enabled.some(id=>id!=='manual'||entered);
  dialog.querySelector('[data-plan-hint]').textContent=plan.mode==='best'?'每张谱面分别取最高分、最高灯和最高 FULL CHAIN。':'从上往下，采用第一份已有成绩及其标记。';
  for(const btn of dialog.querySelectorAll('[data-plan-mode]')){
   const on=btn.dataset.planMode===plan.mode;
   btn.classList.toggle('is-active',on);btn.setAttribute('aria-pressed',String(on));
   btn.onclick=()=>{plan.mode=btn.dataset.planMode;touch();draw();};
  }
  list.replaceChildren();
  plan.order.forEach((id,i)=>{
   // Nothing to put in order while there are no manual scores.
   if(id==='manual'&&!entered)return;
   const row=document.createElement('div');
   const name=id==='manual'?'手动成绩':planSourceName(view,id);
   row.draggable=true;row.className='source-plan-row';row.dataset.planId=id;
   row.innerHTML=`<label><input type="checkbox" ${plan.enabled.includes(id)?'checked':''}> ${view==='all'&&id!=='manual'?serverDot(serverOfSource(id)):''}${esc(name)}${id===plan.order.find(x=>x!=='manual'&&plan.enabled.includes(x))?' <small>主来源</small>':''}</label>
    <button class="btn small" aria-label="上移${esc(name)}" ${!i?'disabled':''}>↑</button>
    <button class="btn small" aria-label="下移${esc(name)}" ${i===plan.order.length-1?'disabled':''}>↓</button>`;
   row.querySelector('input').onchange=e=>{
    plan.enabled=e.target.checked?[...plan.enabled,id]:plan.enabled.filter(x=>x!==id);touch();draw();list.querySelector(`[data-plan-id="${CSS.escape(id)}"] input`).focus();
   };
   row.querySelectorAll('button').forEach((b,k)=>b.onclick=()=>{move(i,i+(k?1:-1));list.querySelector(`[data-plan-id="${CSS.escape(id)}"] input`).focus();});
   row.ondragstart=e=>{dragging=i;e.dataTransfer.setData('text/plain',String(i));};
   row.ondragover=e=>e.preventDefault();
   row.ondrop=e=>{e.preventDefault();move(dragging,i);dragging=null;};
   row.ondragend=()=>{dragging=null;};
   list.append(row);
  });
 }
 draw();
 save.onclick=async()=>{
  if(siteUser?.id!==owner)return dialog.close();
  save.disabled=true;
  try{
   const state=serverState();
   if(changed){
    const {mode,order,enabled}=plan,set={mode,order,off:order.filter(id=>!enabled.includes(id))};
    if(view==='all')state.all=set;else state.servers[view]=set;
   }
   if(!changed||await saveServerView({...state,asked:true})){
    dialog.close();
    if($('#siteAccountDialog')?.open)renderAccountCenter();
   }
  }
  catch(err){toast(err.message);}
  finally{save.disabled=false;}
 };
 DialogStack.open(dialog);
}
