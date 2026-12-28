// Only real sources own a profile. The manual collection can lead the score order.
function personalSources(){
 return [...cloudSources,{id:'manual',provider:'manual',displayName:'手动成绩'}];
}
function personalPlan(){
 const prefs=siteUser?.preferences||{},saved=prefs.qqBotSource||{};
 const all=personalSources().map(s=>s.id);
 const first=saved.sourceId||prefs.viewSource||current?.sourceId||all[0];
 const plan=saved.plan;
 const previous=plan?.order||[first,...(saved.sourceIds?.length?saved.sourceIds:all)];
 const order=[...new Set([...previous,...all])].filter(id=>all.includes(id));
 const enabled=plan?.enabled?.slice()||(saved.sourceIds?.length?previous:all.filter(id=>id!=='manual'||!prefs.mergeStrategy||manualScores.length));
 if(!enabled.some(id=>all.includes(id)))enabled.push(all[0]);
 return {order,enabled:order.filter(id=>enabled.includes(id)),mode:(plan?.mode||saved.mode||prefs.mergeStrategy)==='primary_fill'?'primary_fill':'best'};
}
function personalView(){
 const prefs=siteUser?.preferences||{},saved=prefs.qqBotSource;
 if(!siteUser)return 'single';
 if(saved?.manualOnly)return 'manual';
 return ['primary_fill','best'].includes(saved?.mode||prefs.mergeStrategy||read('chuni-merge-strategy-105','single'))?'combined':'single';
}
function sourcePlanPrimary(plan){
 return plan.order.find(id=>id!=='manual'&&plan.enabled.includes(id))||current?.sourceId||cloudSources[0]?.id;
}
async function choosePersonalSource(view,plan=personalPlan()){
 const owner=siteUser?.id;
 const combined=view==='combined',manual=view==='manual';
 const id=combined?sourcePlanPrimary(plan):manual?current?.sourceId:view;
 if(!owner||!id||!cloudSources.some(s=>s.id===id))return false;
 const choice={mode:combined?plan.mode:'single',sourceId:id,manualOnly:manual,sourceIds:combined?plan.enabled:[],plan};
 const loaded=current?.sourceId!==id?await loadCloud(id,false):current;
 if(!loaded||siteUser?.id!==owner)return false;
 const patch={qqBotSource:choice,viewSource:id,mergeStrategy:choice.mode,pureCnOnly:false};
 siteUser.preferences={...siteUser.preferences,...patch};
 setRows();render();
 rememberTask=rememberTask.then(async()=>{
  if(siteUser?.id===owner)await api('/api/account/preferences',{method:'PUT',body:JSON.stringify(patch)});
 }).catch(()=>toast('选源设置未同步，请重新选择'));
 await rememberTask;
 return true;
}
function sourcePickerHTML(){
 const view=personalView(),counts=new Map();
 const label=s=>s.provider==='manual'?'手动成绩':sourceProviderShort226(s);
 for(const s of cloudSources)counts.set(label(s),(counts.get(label(s))||0)+1);
 const chip=(id,text,active,provider)=>`<button type="button" class="hsb-chip226${active?' is-active':''}" data-home-switch226="${esc(id)}" aria-pressed="${active}">${provider?'<span class="hsb-dot226 prov-'+esc(provider)+'" aria-hidden="true"></span>':''}<span class="hsb-chip-txt226">${esc(text)}</span>${active?'<span class="hsb-chk226" aria-hidden="true">✓</span>':''}</button>`;
 return `<div class="hsb-list226" role="group" aria-label="快捷切换数据源">${chip('combined','综合',view==='combined')}<button type="button" class="hsb-action-btn226" data-source-plan title="综合设置" aria-label="综合设置">⚙</button>${personalSources().map(s=>{
  const name=s.displayName||s.player?.name,short=label(s);
  return chip(s.id,counts.get(short)>1&&name?short+' · '+name:short,s.id==='manual'?view==='manual':view==='single'&&current?.sourceId===s.id,s.provider);
 }).join('')}</div>`;
}
function wireSourcePicker(bar){
 bar.querySelector('[data-source-plan]').onclick=openSourcePlan;
 for(const btn of bar.querySelectorAll('[data-home-switch226]'))btn.onclick=async()=>{
  if(btn.getAttribute('aria-pressed')==='true')return;
  btn.disabled=true;
  try{await choosePersonalSource(btn.dataset.homeSwitch226);}
  catch(err){toast(err.message);}
  finally{btn.disabled=false;}
 };
 const list=bar.querySelector('.hsb-list226'),active=list.querySelector('.is-active');
 if(active&&list.clientWidth)list.scrollLeft=Math.max(0,active.offsetLeft-list.offsetLeft-list.clientWidth+active.offsetWidth);
}
function openSourcePlan(){
 let dialog=$('#sourcePlanDialog');
 if(!dialog){
  dialog=document.createElement('dialog');
  dialog.id='sourcePlanDialog';dialog.className='insight-dialog';
  document.body.append(dialog);
 }
 const owner=siteUser.id,plan=personalPlan(),sources=personalSources();
 dialog.innerHTML=`<form method="dialog" class="dialoghead"><h2>综合设置</h2><button class="btn small">关闭</button></form>
 <div class="insight-body"><div class="score-scope-switch164" role="group" aria-label="合并方式">
 <button class="score-scope-btn164" data-plan-mode="best">最优</button><button class="score-scope-btn164" data-plan-mode="primary_fill">补全</button></div>
 <p class="note" data-plan-hint></p><div data-plan-list></div>
 <p class="note">第一个勾选的绑定源提供玩家资料。设置与 QQ 机器人同步。</p>
 </div><button class="btn gold" data-plan-save>保存并使用综合</button>`;
 const list=dialog.querySelector('[data-plan-list]'),save=dialog.querySelector('[data-plan-save]');
 let dragging=null;
 function move(from,to){
  if(from===null||from===to||to<0||to>=plan.order.length)return;
  plan.order.splice(to,0,plan.order.splice(from,1)[0]);draw();
 }
 function draw(){
  plan.enabled=plan.order.filter(id=>plan.enabled.includes(id));
  save.disabled=!plan.enabled.length;
  dialog.querySelector('[data-plan-hint]').textContent=plan.mode==='best'?'每张谱面分别取最高分和最高达成灯。':'从上往下，采用第一份已有成绩及其标记。';
  for(const btn of dialog.querySelectorAll('[data-plan-mode]')){
   const on=btn.dataset.planMode===plan.mode;
   btn.classList.toggle('is-active',on);btn.setAttribute('aria-pressed',String(on));
   btn.onclick=()=>{plan.mode=btn.dataset.planMode;draw();};
  }
  list.replaceChildren();
  plan.order.forEach((id,i)=>{
   const s=sources.find(item=>item.id===id),row=document.createElement('div');
   const name=id==='manual'?'手动成绩':[sourceProviderShort226(s),s.displayName||s.player?.name].filter(Boolean).join(' · ');
   row.draggable=true;row.className='source-plan-row';
   row.innerHTML=`<label><input type="checkbox" ${plan.enabled.includes(id)?'checked':''}> ${esc(name)}${id===sourcePlanPrimary(plan)&&plan.enabled.includes(id)?' <small>主源</small>':''}</label>
    <button class="btn small" aria-label="上移${esc(name)}" ${!i?'disabled':''}>↑</button>
    <button class="btn small" aria-label="下移${esc(name)}" ${i===plan.order.length-1?'disabled':''}>↓</button>`;
   row.querySelector('input').onchange=e=>{
    plan.enabled=e.target.checked?[...plan.enabled,id]:plan.enabled.filter(x=>x!==id);draw();list.children[i].querySelector('input').focus();
   };
   row.querySelectorAll('button').forEach((b,k)=>b.onclick=()=>{const target=i+(k?1:-1);move(i,target);list.children[target].querySelector('input').focus();});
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
  try{if(await choosePersonalSource('combined',plan))dialog.close();}
  catch(err){toast(err.message);}
  finally{save.disabled=false;}
 };
 DialogStack.open(dialog);
}
