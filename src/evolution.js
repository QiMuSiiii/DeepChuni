// v45: player decisions and focused views, layered over the existing console.
let cardMetric=read('chuni-card-metric','rating'),insightStatsIndex=null,insightStatsTask=null,insightContext='';
let evolutionHomeStamp='',evolutionHomeAdvice=[],evolutionLastIdentity='';
let analysisCache84=new WeakMap(),analysisOwner84=null,analysisScores84=null,analysisManual84=null,analysisStamp84='';
function analysisContextKey(){return [current?.key,libraryRegion,constantVersion,current?.time,current?.scores?.length,current?.scoreRevision,JSON.stringify(manualScores),JSON.stringify(current?.preferences?.opExcludedCharts||[]),JSON.stringify(current?.preferences?.opExcludedSongs||[]),JSON.stringify(current?.preferences?.opUnlockedCharts||[]),JSON.stringify(current?.preferences?.opUnlockedSongs||[])].join('|');}
function analysisRows(source=queryCatalog?.meta.queryKey===libraryRegion+':'+constantVersion?queryCatalog:isEarlyHistoricalConstant(constantVersion)?null:baseCatalog||catalog){
 if(!source||!current)return [];
 const stamp=analysisContextKey();
 if(analysisOwner84!==current||analysisScores84!==current.scores||analysisManual84!==manualScores||analysisStamp84!==stamp){analysisCache84=new WeakMap();analysisOwner84=current;analysisScores84=current.scores;analysisManual84=manualScores;analysisStamp84=stamp;}
 if(analysisCache84.has(source))return analysisCache84.get(source);
 const scores=effectiveScores();
 const result=rowsForCharts(chartsForCatalog(source),scores,preferences(),source?.meta?.version,source);analysisCache84.set(source,result);return result;
}
function syncDemoForScope(){
 if(siteUser||!isDemo(current)||!queryCatalog||queryCatalog.meta?.queryKey!==libraryRegion+':'+constantVersion)return;
 const stamp=current.demoId+':'+libraryRegion+':'+constantVersion;
 if(current.demoScope===stamp)return;
 const national=current.demoNationalScores||current.scores;
 const p=current.preferences||{},nationalRating=nationalProfileRating(rowsForCharts(chartsForCatalog(baseCatalog||catalog),effectiveScores(national),p,24527)).value;
 const baseCharts=chartsForCatalog(queryCatalog);
 const regInfo164=typeof parseLibraryRegion164==='function'?parseLibraryRegion164(libraryRegion):{base:libraryRegion==='cn'?'cn':'jp',includeDeleted:libraryRegion==='jp_all'};
 const extraDelCharts=(!regInfo164.includeDeleted&&Array.isArray(queryCatalog.deletedSongs)&&queryCatalog.deletedSongs.length)?chartsForCatalog({songs:queryCatalog.deletedSongs}):[];
 const a=buildDemo(DEMO_PRESETS.find(p=>p.id===current.demoId)||resolvePersonalDemoPreset(),[...baseCharts,...extraDelCharts],constantVersion,{region:regInfo164.base==='cn'?'cn':'jp',nationalRating,source:queryCatalog});
 current={...a,demoScope:stamp,demoNationalScores:national,preferences:demoBoardPreferences(a,p)};
 demo=true;setRows();
}
async function ensureInsightStats(){
 if(insightStatsIndex)return insightStatsIndex;
 if(!insightStatsTask)insightStatsTask=(async()=>{if(!chunirecData)chunirecData=typeof ensureChunirec108==='function'?await ensureChunirec108():await api('/api/community/chunirec');insightStatsIndex=buildChunirecIndex(chunirecData);return insightStatsIndex;})().catch(e=>{insightStatsTask=null;throw e;});
 return insightStatsTask;
}
function insightDialog(id,title){
 let d=document.getElementById(id);if(!d){d=document.createElement('dialog');d.id=id;d.className='insight-dialog';document.body.append(d);}
 d.innerHTML='<form method="dialog" class="dialoghead"><h2>'+esc(title)+'</h2><button class="btn small">关闭</button></form><div class="insight-body"></div>';
 if(typeof DialogStack!=='undefined')DialogStack.open(d);else if(!d.open)d.showModal();return d;
}
function insightRowButton(r,caption='查看谱面'){return '<button class="btn small" data-insight-chart="'+key(r)+'">'+caption+'</button>';}
function bindInsightRows(root,all){root.querySelectorAll('[data-insight-chart]').forEach(b=>b.onclick=()=>{const r=all.find(r=>key(r)===b.dataset.insightChart);if(r)detail(r);});}
function scopeCaption(){return (typeof regionDisplayLabel164==='function'?regionDisplayLabel164(libraryRegion)+'曲库':(libraryRegion==='cn'?'国服曲库':'日服曲库'))+' · '+versionLabel(CONSTANT_VERSIONS.find(v=>v.version===constantVersion));}
function sampleCaption(stats){if(!stats)return '暂无公开样本';const vals=['sssp','aj','fc'].map(k=>(k==='sssp'?'SSS+':k.toUpperCase())+' '+(Number.isFinite(stats[k])?stats[k].toFixed(1)+'%':'—')).join(' · ');return vals+' · '+stats.players+' 人'+(stats.players<30?' · 小样本，仅供参考':'');}
function parseAdviceConstBound(val,isMax=false){if(val==null)return isMax?16.0:10.0;const s=String(val).trim().replace(/＋/g,'+');if(!s)return isMax?16.0:10.0;const mPlus=s.match(/^(\d{1,2}(?:\.0)?)\+$/);if(mPlus){const base=parseFloat(mPlus[1]);return isMax?Number((base+0.9).toFixed(1)):Number((base+0.5).toFixed(1));}const mInt=s.match(/^(\d{1,2})$/);if(mInt){const base=parseInt(mInt[1],10);return isMax?Math.min(16,Number((base+0.4).toFixed(1))):Number((base+0.0).toFixed(1));}const num=parseFloat(s);if(Number.isFinite(num))return num;return isMax?16.0:10.0;}
// Full-library recommendations and paging: tools67.js.
function chartOPText(n){return opFixed(n,Number.isFinite(n)&&Math.abs(n*100-Math.round(n*100))>.01?3:2);}
function renderEvolutionCardMetrics(){
 const cardsRoot=$('#cards');
 if(!cardsRoot)return;
 const op=cardMetric==='op',rowMap=cardsRoot.__rowMap85,sliceRows=cardsRoot.__sliceRows;
 const order=$('#sortSelect')?.value||'',isSampleSort=order.startsWith('sample_'),metric=isSampleSort?order.slice(7):'';
 $$('#cards .scorecard').forEach(el=>{
  const k=el.dataset.key,idx=Number(el.dataset.rowIndex);
  if(!k)return;
  const r=(Number.isInteger(idx)&&sliceRows?.[idx])||(rowMap&&rowMap.get(k))||(typeof list!=='undefined'&&list.find(x=>key(x)===k))||(typeof rows!=='undefined'&&rows.find(x=>key(x)===k))||(typeof analysisRows==='function'&&analysisRows().find(x=>key(x)===k));
  if(!r)return;
  const cell=el.querySelector('.cardbottom>span');
  if(cell&&r.level_index!==5){
   if(op){
    cell.innerHTML='<span class="card-op-metric">OP <b>'+chartOPText(r.op)+'</b> / '+opFixed(r.maxOp)+'<small>'+((Number.isFinite(r.op)&&r.maxOp>0)?opFixed(r.op/r.maxOp*100)+'% · 差 '+chartOPText(Math.max(0,r.maxOp-r.op)):'资料不足')+'</small></span>';
   }else if(tab!=='op'){
    cell.innerHTML=(r.fittedMode?'拟合 RT ':'RATING ')+ratingMarkup(r.rating);
   }
  }
  let sampleLine=el.querySelector('.card-sample');
  if(isSampleSort){
   if(!sampleLine){sampleLine=document.createElement('p');sampleLine.className='card-sample';el.append(sampleLine);}
   const rates=sampleChartRates(findChunirecChart(insightStatsIndex,r));
   sampleLine.textContent=rates&&Number.isFinite(rates[metric])?'chunirec '+(metric==='sssp'?'SSS+':'AJ')+' '+rates[metric].toFixed(1)+'% · '+rates.players+' 人':'chunirec 暂无匹配样本';
  }else if(sampleLine)sampleLine.remove();
 });
}
const evolutionCardsBase=renderCards;
renderCards=function(){evolutionCardsBase();renderEvolutionCardMetrics();};
function matrixMarkup(all){
 const levels=['13+','14','14+','15','15+'];
 if(all.some(r=>r.level==='16'))levels.push('16');
 if(all.some(r=>r.level==='16+'))levels.push('16+');
 const marks=[['S',r=>r.score>=975000],['SS',r=>r.score>=1000000],['SSS',r=>r.score>=1007500],['SSS+',r=>r.score>=1009000],['FC',fc],['AJ',aj],['AJC',r=>r.full_combo==='alljusticecritical']];
 return '<details class="insight-matrix"><summary>等级制霸进度</summary><p>点击格子，查看还没完成的谱面</p><div class="table-scroll"><table><thead><tr><th>等级</th>'+marks.map(([m])=>'<th>'+m+'</th>').join('')+'</tr></thead><tbody>'+levels.map(l=>{const pool=all.filter(r=>r.level===l&&!r.opLocked);return '<tr><th>'+l+'<small>'+pool.length+' 谱</small></th>'+marks.map(([m,test])=>{const n=pool.filter(r=>r.played&&test(r)).length;return '<td><button data-matrix-level="'+l+'" data-matrix-mark="'+m+'" style="--completion:'+(pool.length?n/pool.length:0)+'">'+n+'/'+pool.length+'</button></td>';}).join('')+'</tr>';}).join('')+'</tbody></table></div></details>';
}
function jumpToMatrix(level,mark){
 const pool=analysisRows(),test={S:r=>r.score>=975000,SS:r=>r.score>=1000000,SSS:r=>r.score>=1007500,'SSS+':r=>r.score>=1009000,FC:fc,AJ:aj,AJC:r=>r.full_combo==='alljusticecritical'}[mark];
 reset(false);goalKeys=new Set(pool.filter(r=>r.level===level&&!r.opLocked&&!(r.played&&test(r))).map(key));goto('all');
}
const HOME_SHORTCUTS_KEY='chuni-home-shortcuts';
const HOME_DEFAULT_SHORTCUTS=['rating','op','random'];
const HOME_TOOL_LIST=[
 {id:'rating',homeId:'homeRatingAdvice',shortLabel:'推 Rating',label:'推 Rating',icon:'',desc:'按当前曲库与定数推荐高收益曲目',run:()=>openRecommendations('rating')},
 {id:'op',homeId:'homeOPAdvice',shortLabel:'补 OP',label:'补 OP 建议',icon:'',desc:'排查低达成率与可冲 SSS+ / AJ 谱面',run:()=>openRecommendations('op')},
 {id:'random',homeId:'homeRandomTool',shortLabel:'随机抽曲',label:'随机抽曲',icon:'',desc:'按定数与范围抽取练习曲单',run:()=>openRandomSet(3)},
 {id:'lookup',homeId:'homeLookup79',shortLabel:'好友查分',label:'好友查分',icon:'',desc:'输入落雪好友码查看公开资料与 B50',run:()=>typeof openLookup79==='function'&&openLookup79()},
 {id:'growth',homeId:'homeGrowth79',shortLabel:'成长战报',label:'成长记录与战报',icon:'',desc:'查看历次同步成长曲线，为每次成长生成战报图',run:()=>typeof openGrowth79==='function'&&openGrowth79(current?.sourceId)},
 {id:'versions',homeId:'homeVersionImpact',shortLabel:'定数变化',label:'定数变化',icon:'',desc:'对比国服/日服及版本间定数升降影响',run:()=>openVersionImpact()},
 {id:'mixed-b50',homeId:'homeMixedB50157',shortLabel:'自定义分表',label:'自定义分表',icon:'',desc:'前往 B50 并展开组合筛选，支持混合、拟合与多维自定义分表',run:()=>{if(typeof window.DeepChuni107?.openComboPanel==='function')window.DeepChuni107.openComboPanel();tab='records';recordsView='b50';goalKeys=null;page=1;render();}},
 {id:'scores',homeId:'homeScoreList102',shortLabel:'导出分数表',label:'导出分数表',icon:'',desc:'按等级查看完整成绩并导出分表图片',run:()=>openShareExport('level')},
 {id:'qq-bot',homeId:'homeQQBot132',shortLabel:'QQ 绑定',label:'QQ 机器人绑定',icon:'',desc:'关联机器人「大肥鹅」，在 QQ 查询成绩',run:()=>location.assign('/qq-bot?theme='+encodeURIComponent(document.body?.dataset?.artTheme||document.documentElement?.dataset?.artTheme||'xvx'))},
 {id:'share',homeId:'homeShareProfile',shortLabel:'制作名片',label:'制作名片',icon:'',desc:'用当前档案制作专属名片，自由搭配角色签名',run:()=>openProfileCardMaker()},
 {id:'feedback',homeId:'homeFeedback',shortLabel:'许愿箱',label:'许愿箱',icon:'',desc:'提交功能建议、数据勘误或玩家交流',run:()=>openFeedbackDialog()}
];
function getHomeShortcuts(){
 const valid=new Set(HOME_TOOL_LIST.map(t=>t.id));
 try{
  const raw=JSON.parse(localStorage.getItem(HOME_SHORTCUTS_KEY)||'null');
  if(Array.isArray(raw)){
   const picked=[];
   for(const id of raw){if(valid.has(id)&&!picked.includes(id))picked.push(id);}
   for(const def of HOME_DEFAULT_SHORTCUTS){if(picked.length<3&&!picked.includes(def))picked.push(def);}
   if(picked.length===3)return picked;
  }
 }catch{}
 return [...HOME_DEFAULT_SHORTCUTS];
}
function setHomeShortcuts(ids){
 const valid=new Set(HOME_TOOL_LIST.map(t=>t.id)),picked=[];
 for(const id of (ids||[])){if(valid.has(id)&&!picked.includes(id))picked.push(id);}
 for(const def of HOME_DEFAULT_SHORTCUTS){if(picked.length<3&&!picked.includes(def))picked.push(def);}
 try{localStorage.setItem(HOME_SHORTCUTS_KEY,JSON.stringify(picked.slice(0,3)));}catch{}
 renderHomeQuickBar();
 return picked.slice(0,3);
}
function runHomeTool(id){
 const item=HOME_TOOL_LIST.find(t=>t.id===id);
 return item?item.run():undefined;
}
function renderHomeQuickBar(){
 const profile=$('#profilePage');
 if(!profile)return;
 const existing=$('#homeQuickBar');
 if(!current||current.empty){if(existing)existing.remove();return;}
 const ids=getHomeShortcuts();
 if(existing&&existing.dataset.shortcuts104===ids.join(','))return;
 const bar=existing||document.createElement('section');
 bar.id='homeQuickBar';
 bar.className='source79-home-tools home-quick-bar';bar.dataset.shortcuts104=ids.join(',');
 bar.setAttribute('aria-label','快捷工具栏');
 bar.innerHTML=ids.map(id=>{
  const t=HOME_TOOL_LIST.find(x=>x.id===id);
  return `<button type="button" class="btn small home-quick-btn" id="${t.homeId}" data-home-tool="${t.id}">${esc(t.shortLabel)}</button>`;
 }).join('')+`<button type="button" class="btn small home-toolbox-btn" id="openToolboxBtn" aria-label="打开工具箱">工具箱</button><button type="button" class="btn small home-edit-shortcuts" id="editHomeShortcuts" aria-label="添加或更换快捷方式" title="添加或更换快捷方式">＋</button>`;
 const goals=$('#homeNextGoals');
 if(!bar.parentNode){
  if(goals&&goals.parentNode===profile)profile.insertBefore(bar,goals);
  else profile.append(bar);
 }else if(goals&&goals.parentNode===profile&&bar.nextElementSibling!==goals){
  profile.insertBefore(bar,goals);
 }
 bar.querySelectorAll('[data-home-tool]').forEach(btn=>{
  btn.onclick=()=>{
   if(btn.getAttribute('aria-busy')==='true')return;
   const ret=runHomeTool(btn.dataset.homeTool);
   if(ret&&typeof ret.then==='function'){
    btn.disabled=true;btn.setAttribute('aria-busy','true');
    ret.catch(err=>{
     const msg=typeof friendlyErrorMessage==='function'?friendlyErrorMessage(err,'模块加载失败，请检查网络后重试'):'模块加载失败，请检查网络后重试';
     toast(msg);
    }).finally(()=>{btn.disabled=false;btn.removeAttribute('aria-busy');});
   }
  };
 });
 const openBtn=$('#openToolboxBtn');
 if(openBtn)openBtn.onclick=()=>openToolboxDialog(false);
 $('#editHomeShortcuts').onclick=()=>openToolboxDialog(true);
}
// Tools that leave the toolbox for a page/route close it; every other tool opens its own dialog stacked
// on top, so closing that dialog lands back in the toolbox instead of dropping the user to the page.
const TOOLBOX_NAV_TOOLS=new Set(['mixed-b50','guess-hub','qq-bot']);
function bindToolboxPendingGuards(d){
 if(!d||d.dataset.toolboxGuardBound)return;
 d.dataset.toolboxGuardBound='1';
 d.addEventListener('cancel',e=>{
  if(typeof d.__pendingToolCancel==='function'){
   e.preventDefault();
   d.__pendingToolCancel();
  }
 });
 d.addEventListener('close',()=>{
  if(typeof d.__pendingToolCancel==='function')d.__pendingToolCancel();
 });
}
function runToolboxTool(d,id,btn){
 if(TOOLBOX_NAV_TOOLS.has(id)){if(typeof d.__pendingToolCancel==='function')d.__pendingToolCancel();d.close();runHomeTool(id);return;}
 if(typeof d.__pendingToolCancel==='function')d.__pendingToolCancel();
 const before=new Set(document.querySelectorAll('dialog[open]'));
 const opened=()=>[...document.querySelectorAll('dialog[open]')].some(x=>x!==d&&!before.has(x));
 const guard={cancelled:false};
 window.__dcLazyToolGuard198=guard;
 let ret;
 try{ret=runHomeTool(id);}finally{window.__dcLazyToolGuard198=null;}
 if(opened())return;
 if(ret&&typeof ret.then==='function'){
  let done=false,badge=null;
  if(btn){
   btn.disabled=true;
   btn.setAttribute('aria-busy','true');
   const head=btn.querySelector('.toolbox-item-head');
   if(head){badge=document.createElement('span');badge.className='toolbox-loading-badge';badge.textContent='加载中…';head.append(badge);}
  }
  const finish=()=>{
   if(done)return;
   done=true;
   if(d.__pendingToolCancel===cancelPending)d.__pendingToolCancel=null;
   if(d.__onChildDialogOpen===finish)d.__onChildDialogOpen=null;
   if(btn){btn.disabled=false;btn.removeAttribute('aria-busy');}
   if(badge)badge.remove();
  };
  const cancelPending=()=>{
   guard.cancelled=true;
   finish();
  };
  d.__pendingToolCancel=cancelPending;
  d.__onChildDialogOpen=finish;
  ret.then(()=>{finish();},err=>{
   const wasCancelled=guard.cancelled;
   finish();
   if(!wasCancelled){
    const msg=typeof friendlyErrorMessage==='function'?friendlyErrorMessage(err,'工具模块加载失败，请检查网络后重试'):'工具模块加载失败，请检查网络后重试';
    toast(msg);
   }
  });
  return;
 }
 // Non-promise lazy tools open once ready; if nothing opens at all, the tool acted on the page itself.
 let timer=0;
 const mo=new MutationObserver(()=>{if(opened()){mo.disconnect();clearTimeout(timer);}});
 mo.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open']});
 timer=setTimeout(()=>{mo.disconnect();if(!opened()&&d.open)d.close();},2500);
}
function openToolboxDialog(editShortcuts=false){
 const wantEditShortcuts=editShortcuts===true;
 const d=insightDialog('toolboxDialog','工具箱'),body=d.querySelector('.insight-body');
 bindToolboxPendingGuards(d);
 if(typeof d.__pendingToolCancel==='function')d.__pendingToolCancel();
 const paint=()=>{
  const pinned=getHomeShortcuts(),pinnedSet=new Set(pinned);
  const slotOptions=(selectedId)=>HOME_TOOL_LIST.map(t=>`<option value="${t.id}"${t.id===selectedId?' selected':''}>${esc(t.shortLabel)}</option>`).join('');
  body.innerHTML=`
   <p class="toolbox-subtitle">推分分析、谱面工坊、互动玩法与导图工具</p>
   <div class="toolbox-grid">
    ${HOME_TOOL_LIST.map(t=>`<button type="button" class="btn toolbox-item${pinnedSet.has(t.id)?' pinned':''}" data-toolbox-id="${t.id}"><span class="toolbox-item-head"><strong>${t.icon?t.icon+' ':''}${esc(t.label)}</strong>${pinnedSet.has(t.id)?'<span class="toolbox-pin-badge">快捷</span>':''}</span><span class="toolbox-item-desc">${esc(t.desc)}</span></button>`).join('')}
   </div>
   <div class="toolbox-custom-panel">
    <div class="toolbox-custom-head"><strong>自定义首页快捷 3 项</strong><button type="button" class="btn small" id="resetHomeShortcuts">恢复默认</button></div>
    <div class="toolbox-slot-grid">
     ${[0,1,2].map(idx=>`<label class="toolbox-slot-field"><span>第 ${idx+1} 位</span><select class="toolbox-slot-select" data-slot-index="${idx}">${slotOptions(pinned[idx])}</select></label>`).join('')}
    </div>
   </div>`;
  body.querySelectorAll('[data-toolbox-id]').forEach(btn=>{
   btn.onclick=()=>runToolboxTool(d,btn.dataset.toolboxId,btn);
  });
  body.querySelectorAll('.toolbox-slot-select').forEach(sel=>{
   sel.onchange=()=>{
    const idx=Number(sel.dataset.slotIndex),nextVal=sel.value;
    const cur=getHomeShortcuts(),prevVal=cur[idx],otherIdx=cur.indexOf(nextVal);
    if(otherIdx!==-1&&otherIdx!==idx)cur[otherIdx]=prevVal;
    cur[idx]=nextVal;
    setHomeShortcuts(cur);
    paint();
   };
  });
  const resetBtn=body.querySelector('#resetHomeShortcuts');
  if(resetBtn)resetBtn.onclick=()=>{setHomeShortcuts(HOME_DEFAULT_SHORTCUTS);paint();};
 };
 paint();
 if(wantEditShortcuts){const panel=body.querySelector('.toolbox-custom-panel');panel.scrollIntoView({block:'nearest'});panel.querySelector('select').focus({preventScroll:true});}
 else{d.scrollTop=0;const closeBtn=d.querySelector('.dialoghead button');if(closeBtn)closeBtn.focus({preventScroll:true});}
}
function renderHomeNextGoals(){
 if(tab!=='profile'||!current||current.empty)return;
 renderHomeQuickBar();
 const all=analysisRows(),stamp=analysisContextKey()+'|'+!!insightStatsIndex;
 if(evolutionHomeStamp!==stamp){
  evolutionHomeStamp=stamp;
  const ratingItems=recommendRating(all,{region:libraryRegion,version:constantVersion,limit:Infinity,statsIndex:insightStatsIndex,excludeInTable:true}).map(r=>({...r,goalKind:'rating'}));
  const opItems=recommendOP(all,{limit:Infinity,minConst:10,maxConst:16,statsIndex:insightStatsIndex}).map(r=>({...r,goalKind:'op'}));
  const ratingMean=ratingItems.length?ratingItems.reduce((n,r)=>n+ratingRecommendationWeight(r),0)/ratingItems.length:1;
  const opMean=opItems.length?opItems.reduce((n,r)=>n+opRecommendationWeight99(r),0)/opItems.length:1;
  const combined=weightedAdviceOrder([...ratingItems,...opItems],r=>r.goalKind==='rating'?ratingRecommendationWeight(r)/ratingMean:opRecommendationWeight99(r)/opMean);
  const picked=[],seenSongs=new Set();
  for(const item of combined){
   if(seenSongs.has(String(item.id)))continue;
   seenSongs.add(String(item.id));
   picked.push(item);
   if(picked.length>=3)break;
  }
  evolutionHomeAdvice=picked;
 }
 let root=$('#homeNextGoals');if(!root){root=document.createElement('section');root.id='homeNextGoals';root.className='insight-home';$('#profilePage').append(root);}
 renderHomeQuickBar();
 root.classList.add('home-goals');
 root.innerHTML=`<div class="insight-heading"><h3>下一步目标</h3><button class="btn small" id="homeRerollAdvice" type="button">换一批</button></div>
 <div class="home-goals-body${homeTitleGoalId()==null?' no-title-goal':''}"><div class="home-goal-list">${evolutionHomeAdvice.length?evolutionHomeAdvice.map(homeGoalRowHtml).join(''):'<p class="home-goal-empty">暂时没有可提升的目标，试试切换定数版本。</p>'}</div>${homeTitleGoalHtml(all)}</div>`;
 // Jackets and title art load once the section nears the viewport, keeping them out of the first-load budget.
 const showImages=()=>root.querySelectorAll('img[data-src]').forEach(img=>{img.src=img.dataset.src;img.removeAttribute('data-src');});
 root.homeGoalObserver?.disconnect();
 if(typeof IntersectionObserver==='function'){root.homeGoalObserver=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){root.homeGoalObserver.disconnect();showImages();}});root.homeGoalObserver.observe(root);}else showImages();
 $('#homeRerollAdvice').onclick=()=>{evolutionHomeStamp='';renderHomeNextGoals();};
 root.querySelectorAll('[data-home-chart]').forEach(b=>b.onclick=()=>detail(all.find(r=>key(r)===b.dataset.homeChart)));
 root.querySelectorAll('[data-home-title-open]').forEach(open=>open.onclick=()=>openTitleProgress(open.dataset.homeTitleOpen));
}
function homeTitleGoalId(){const id=Number(preferences()?.titleGoalId);return Number.isInteger(id)&&trophyData?.some(t=>Number(t.id)===id)?id:null;}
const HOME_LAMP_LABEL={fullcombo:'FC',alljustice:'AJ',alljusticecritical:'AJC'};
function homeScoreText(score){return Number.isFinite(score)?Number(score).toLocaleString('en-US'):'—';}
function homeRankLabel(score){return Number.isFinite(score)?RANKS.find(x=>score>=x[1])?.[2]||'':'';}
function homeGoalRowHtml(r){
 const shortDiff=['BASIC','ADVANCED','EXPERT','MASTER','ULTIMA'][r.level_index]||DIFF[r.level_index];
 const played=Number.isFinite(r.score)&&r.played!==false,lampNow=HOME_LAMP_LABEL[r.full_combo]||'';
 const isRating=r.goalKind==='rating',target=r.targetScore,lampTarget=isRating?'':HOME_LAMP_LABEL[r.targetLamp]||'';
 const lampOnly=!isRating&&played&&target===r.score;
 const gain=isRating?'+'+adviceGainText(Number.isFinite(r.singleGain)?r.singleGain:r.gain*(r.legacy?30:50)):'+'+opFixed(r.gain,3);
 const tag=isRating?(r.inTable?'':'<i class="home-goal-tag">入榜 '+(r.group==='N20'?'N20':'B30')+'</i>'):(lampOnly?'<i class="home-goal-tag">补 '+lampTarget+'</i>':'');
 const nowHtml=played?`<span class="home-goal-now"><b>${homeScoreText(r.score)}</b><small>${homeRankLabel(r.score)}${lampNow?' '+lampNow:''}</small></span>`:'<span class="home-goal-now is-unplayed">未游玩</span>';
 const targetHtml=`<span class="home-goal-target"><b>${homeScoreText(target)}</b><small>${homeRankLabel(target)}${lampTarget&&lampTarget!==lampNow?' '+lampTarget:''}</small></span>`;
 const gap=played&&target>r.score?`<span class="home-goal-gap">差 ${homeScoreText(target-r.score)}</span>`:'';
 const constant=Number.isFinite(r.constant)?` · ${Number(r.constant).toFixed(1)}`:'';
 return `<button class="home-goal" data-home-chart="${key(r)}" data-goal-kind="${r.goalKind}" type="button"><img class="home-goal-jacket jacket" data-src="/jacket/${r.jacket||r.id}?v=90" width="48" height="48" alt="" decoding="async"><span class="home-goal-title"${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(r.title):''}>${esc(r.title)}</span><span class="home-goal-meta"><i class="goal-diff-tag diff-${r.level_index}">${shortDiff} ${esc(r.level)}${constant}</i>${tag}</span><span class="home-goal-scores">${nowHtml}<span class="home-goal-arrow" aria-hidden="true">→</span>${targetHtml}${gap}</span><strong class="home-goal-gain"><small>${isRating?'Rating':'OP'}</small>${gain}</strong></button>`;
}
function homeTitleEntryNeed(entry){
 const rankLabel=String(entry.requirement||'').split(' + ').find(x=>RANKS.some(r=>r[2]===x));
 const needScore=RANKS.find(r=>r[2]===rankLabel)?.[1];
 const lamp=String(entry.requirement||'').split(' + ').find(x=>['FC','AJ','AJC'].includes(x))||'';
 const played=Number.isFinite(entry.score);
 const gap=Number.isFinite(needScore)?Math.max(0,needScore-(played?entry.score:0)):0;
 return {rankLabel,needScore,lamp,played,gap};
}
// 称号目标 is set from 收藏品进度 (title detail) and shown on the home page; it is saved in player preferences.
function openTitleProgress(id){
 versionSubTab120='trophies';
 const t=id?trophyData.find(x=>String(x.id)===String(id)):null;
 if(t){trophyVersionName=t.name.replace(/^(Spirit|Tribute|Legend) of /,'');trophyDetailId=t.id;trophyDifficulty='3';trophyPage=1;}
 goto('versions');
}
function titleGoalButtonHtml(t){
 if(!current||current.empty||!trophyData?.some(x=>String(x.id)===String(t?.id)))return '';
 const on=homeTitleGoalId()===Number(t.id);
 return `<button type="button" class="btn small title-goal-toggle${on?' is-on':''}" data-title-goal-toggle="${t.id}" aria-pressed="${on}">${on?'★ 首页称号目标 · 取消':'☆ 设为首页称号目标'}</button>`;
}
function bindTitleGoalButton(root,after){
 if(typeof root?.querySelector!=='function')return;const b=root.querySelector('[data-title-goal-toggle]');if(!b)return;
 b.onclick=async()=>{
  const id=Number(b.dataset.titleGoalToggle),on=homeTitleGoalId()===id,draft={...preferences()};
  if(on)delete draft.titleGoalId;else draft.titleGoalId=id;
  b.disabled=true;
  try{await persistPreferences(draft);toast(on?'已取消首页称号目标':'已设为首页称号目标');}catch(e){toast(e.message);}
  after?.();
 };
}
const HOME_DIFF_COLOR_NAME=['绿谱','黄谱','红谱','紫谱','黑谱'];
// 还差 N 张紫谱 / 还差 N 张（紫 2 · 红 3）: name every difficulty that still has unmet charts.
// The list below shows the hardest unmet charts first: higher constant, then higher difficulty, then smaller score gap.
function homeTitleRemainingText(entries){
 const left=[4,3,2,1,0].map(d=>[d,entries.filter(e=>!e.achieved&&e.level_index===d).length]).filter(([,n])=>n);
 const total=left.reduce((n,[,c])=>n+c,0);
 if(left.length===1)return `还差 <b>${total}</b> 张${HOME_DIFF_COLOR_NAME[left[0][0]]}`;
 return `还差 <b>${total}</b> 张（${left.map(([d,n])=>HOME_DIFF_COLOR_NAME[d][0]+' '+n).join(' · ')}）`;
}
function homeTitleGoalHtml(all){
 if(!trophyData?.length)return '';
 const selected=homeTitleGoalId(),chosen=selected==null?null:trophyData.find(t=>Number(t.id)===selected);
 if(!chosen)return `<aside class="home-title-goal is-empty"><p class="home-title-hint"><span>未设置称号目标</span><button class="home-title-more" type="button" data-home-title-open="">去「收藏品进度」设置</button></p></aside>`;
 const head=`<div class="home-title-head"><span>称号目标</span><button class="home-title-more" type="button" data-home-title-open="${chosen.id}">更换</button></div>`;
 const goal={t:chosen,p:titleAchievement(chosen,all)};
 const {t,p}=goal,pct=p.total?Math.round(p.complete/p.total*1000)/10:0;
 const todo=p.entries.filter(e=>!e.achieved).map(e=>({e,n:homeTitleEntryNeed(e)})).sort((a,b)=>((Number(b.e.constant)||0)-(Number(a.e.constant)||0))||(b.e.level_index-a.e.level_index)||(a.n.gap-b.n.gap)).slice(0,5);
 const summary='<span>'+(p.achieved?'已全部达成':homeTitleRemainingText(p.entries))+'</span>';
 const todoHtml=todo.map(({e,n})=>{
  const shortDiff=['BAS','ADV','EXP','MAS','ULT'][e.level_index]||DIFF[e.level_index];
  const now=n.played?homeScoreText(e.score)+(HOME_LAMP_LABEL[e.full_combo]?' '+HOME_LAMP_LABEL[e.full_combo]:''):'未游玩';
  const chart=all.find(r=>String(r.id)===String(e.id)&&r.level_index===e.level_index);
  const tagName=chart?'button':'div',attrs=chart?` type="button" data-home-chart="${key(chart)}"`:'';
  return `<li><${tagName} class="home-title-todo"${attrs}><i class="goal-diff-tag diff-${e.level_index}">${shortDiff}</i><span class="home-title-todo-name"${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(e.title):''}>${esc(e.title||'')}</span><span class="home-title-todo-score">${now}<span aria-hidden="true"> → </span><b>${esc(e.requirement||'')}</b>${n.played&&n.gap?`<small>差 ${homeScoreText(n.gap)}</small>`:''}</span></${tagName}></li>`;
 }).join('');
 return `<aside class="home-title-goal">${head}
 <button class="home-title-art" type="button" data-home-title-open="${t.id}" aria-label="查看「${esc(t.name)}」全部要求">${typeof versionTrophyArt==='function'?versionTrophyArt(t,p.achieved).replace(/(<img\b[^>]*?) src=/g,'$1 data-src='):esc(t.name)}</button>
 <div class="home-title-progress"><span class="home-title-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${p.total}" aria-valuenow="${p.complete}" aria-label="称号进度"><i style="width:${pct}%"></i></span><span class="home-title-count"><b>${p.complete}</b>/${p.total}</span></div>
 <p class="home-title-summary">${summary}<button class="home-title-more" type="button" data-home-title-open="${t.id}">全部要求</button></p>
 ${todoHtml?`<ul class="home-title-todos">${todoHtml}</ul>`:''}</aside>`;
}
function renderEvolutionRecordTools(){
 if(tab!=='records')return;
 const tools=$('#recordsTools');if(!tools||$('#evolutionRecordTools'))return;
 tools.insertAdjacentHTML('beforeend','<div class="insight-record-tools" id="evolutionRecordTools"><label class="metric-switch">卡片显示 <select id="cardMetric"><option value="rating">Rating</option><option value="op">OVER POWER</option></select></label><details class="insight-tool-menu"><summary>工具箱</summary><div><button class="btn" data-tool="op">补 OP 建议</button><button class="btn" data-tool="rating">推 Rating</button><button class="btn" data-tool="versions">定数变化</button><button class="btn" data-tool="draw">随机抽曲</button><button class="btn" data-tool="feedback">许愿箱</button><button class="btn" data-tool="export">导出分表</button></div></details></div>');
 $('#cardMetric').value=cardMetric;$('#cardMetric').onchange=e=>{cardMetric=e.target.value;localStorage.setItem('chuni-card-metric',JSON.stringify(cardMetric));renderCards();};
 tools.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{const a=b.dataset.tool;if(a==='op'||a==='rating')openRecommendations(a);if(a==='versions')openVersionImpact();if(a==='draw')openRandomSet(3);if(a==='feedback')openFeedbackDialog();if(a==='export')openShareExport('b50');b.closest('details').open=false;});
}

let feedbackActiveTab='submit';
// Wish board UI: wishes76.js.
let randomSetCount=3,randomSetMinConst='',randomSetMaxConst='',randomSetDiffs=new Set(['2','3','4']),randomSetVersions=new Set(),randomFiltersOpen=false;

async function openVersionImpact(){
 const d=insightDialog('versionImpactDialog','定数变化对照'),body=d.querySelector('.insight-body'),context=analysisContextKey();
 d.classList.add('v105-dialog');
 const options=typeof constantVersionOptionsHtml216==='function'?constantVersionOptionsHtml216():CONSTANT_VERSIONS_DESC.map(v=>'<option value="'+v.version+'">'+esc(versionLabel(v))+'</option>').join('');
 const regionTxt=typeof regionDisplayLabel164==='function'?regionDisplayLabel164(libraryRegion)+'曲库':(libraryRegion==='cn'?'国服曲库':libraryRegion==='jp_all'?'日服+删除曲':'日服版本曲库');
 body.innerHTML=`<div class="course-summary-bar107"><span>当前范围：<b>${esc(regionTxt)}</b> · 按个人实得成绩测算</span><span id="impactStatus" role="status"></span></div>
 <div class="insight-controls impact-toolbar107">
  <label class="impact-sel-wrap107"><span>基准</span><select id="impactBefore">${options}</select></label>
  <span class="impact-arrow107">→</span>
  <label class="impact-sel-wrap107"><span>目标</span><select id="impactAfter">${options}</select></label>
  <button type="button" class="btn gold small" id="calculateImpact">立即对比</button>
 </div>
 <div id="impactResults"></div>`;
 const jpLatestVer=typeof defaultConstantVersion==='function'?defaultConstantVersion('jp'):25500;
 $('#impactBefore').value=String(constantVersion);$('#impactAfter').value=String(constantVersion===jpLatestVer?24527:jpLatestVer);
 const draw=async()=>{const button=$('#calculateImpact');button.disabled=true;$('#impactStatus').textContent='正在比较定数…';try{
  const a=Number($('#impactBefore').value),b=Number($('#impactAfter').value),[before,after]=await Promise.all([fetchQueryCatalog(libraryRegion,a),fetchQueryCatalog(libraryRegion,b)]);
  if(!d.open||context!==analysisContextKey())return;
  const scores=effectiveScores();
  const result=compareVersionImpact(before,after,scores,preferences(),{beforeVersion:a,afterVersion:b,poolVersion:ratingScope(libraryRegion,a).version,newVersions:ratingScope(libraryRegion,a).newVersions,beforeNewVersions:ratingScope(libraryRegion,a).newVersions,afterNewVersions:ratingScope(libraryRegion,b).newVersions,beforePoolVersion:ratingScope(libraryRegion,a).version,afterPoolVersion:ratingScope(libraryRegion,b).version});
  const signed=(n,p=3)=>n==null?'—':(n>0?'+':'')+opFixed(n,p);
  const toneCls=n=>!Number.isFinite(n)||Math.abs(n)<1e-6?'':n>0?'is-up':'is-down';
  const p=result.pureConstant;
  const summary=(label,x)=>`<article><small>${label}</small><b class="${toneCls(x)}">${x!=null?signed(x):'—'}</b></article>`;
  const upCount=result.changes.filter(r=>r.status==='up').length;
  const downCount=result.changes.filter(r=>r.status==='down').length;
  const playedCount=result.changes.filter(r=>r.played).length;
  const beforeLevelMap143=new Map(chartsForCatalog(before).map(c=>[chartKey(c),String(c.level||'').trim()]));
  const afterLevelMap143=new Map(chartsForCatalog(after).map(c=>[chartKey(c),String(c.level||'').trim()]));
  const fallbackLevel143=(c,ver)=>{
   if(!Number.isFinite(c))return '';
   const base=Math.floor(c+1e-6),frac=c-base,cut=Number(ver)<20000?0.699:0.499;
   return base+(frac>=cut?'+':'');
  };
  const levelRank143=lv=>{
   const m=String(lv||'').trim().match(/^(\d+)(\+)?$/);
   return m?Number(m[1])*2+(m[2]?1:0):-1;
  };
  const resolveChangeLevel143=r=>{
   const k=chartKey(r);
   return String(r.toLevel||'').trim()||afterLevelMap143.get(k)||String(r.fromLevel||'').trim()||beforeLevelMap143.get(k)||String(r.level||'').trim()||fallbackLevel143(r.afterConstant,b)||fallbackLevel143(r.beforeConstant,a);
  };
  const changeLevelMap143=new Map(result.changes.map(r=>[chartKey(r),resolveChangeLevel143(r)]));
  const levelList143=[...new Set([...changeLevelMap143.values()].filter(Boolean))].sort((x,y)=>(levelRank143(y)-levelRank143(x))||String(y).localeCompare(String(x)));
  const DIFF_CHIPS143=[[0,'BAS','BASIC'],[1,'ADV','ADVANCED'],[2,'EXP','EXPERT'],[3,'MAS','MASTER'],[4,'ULT','ULTIMA']];
  $('#impactResults').innerHTML=`<div class="impact-dual-cards107">
   <section class="impact-kpi-box107">
    <h4>只比较定数变化（同谱面范围）</h4>
    <div class="insight-summary">${summary('玩家 OP',p.opDelta)}${summary('理论 OP',p.maxDelta)}${summary('参考 Rating',p.ratingDelta)}</div>
   </section>
   <section class="impact-kpi-box107">
    <h4>按目标版本完整重算（含新旧曲池）</h4>
    <div class="insight-summary">${summary('玩家 OP',result.opDelta)}${summary('理论 OP',result.maxDelta)}${summary('参考 Rating',result.ratingDelta)}</div>
   </section>
  </div>
  <div class="course-summary-bar107" style="margin-top:8px">
   <span>新增 <b>${result.availability.added.length}</b> 张 · 移除 <b>${result.availability.removed.length}</b> 张</span>
   <span>OP 代表谱切换 <b>${result.winnerChanges.length}</b> 首</span>
   <span>未知定数 <b>${result.unknown.before} → ${result.unknown.after}</b> 张</span>
  </div>
  <div class="bill-filter-bar impact-filter-strip107" id="billFilters">
   <button type="button" class="btn small active" data-bfilter="all">全部变动 (${result.changes.length})</button>
   <button type="button" class="btn small" data-bfilter="up">升定数 (${upCount})</button>
   <button type="button" class="btn small" data-bfilter="down">降定数 (${downCount})</button>
   <button type="button" class="btn small" data-bfilter="played">已游玩 (${playedCount})</button>
  </div>
  <div class="impact-extra-filters143" id="billExtraFilters143">
   <label class="impact-filter-field143"><span>等级</span><select id="billLevelFilter143" aria-label="按等级筛选定数变化"><option value="all">全部等级</option>${levelList143.map(lv=>`<option value="${esc(lv)}">${esc(lv)}</option>`).join('')}</select></label>
   <div class="impact-diff-group143" id="billDiffFilters143" role="group" aria-label="按难度筛选定数变化">
    <span class="impact-diff-label143">难度</span>
    <div class="impact-diff-chips143">${DIFF_CHIPS143.map(([idx,shortName,fullName])=>`<label class="impact-diff-chip143 diff-${idx} is-checked" title="${fullName}"><input type="checkbox" value="${idx}" checked aria-label="${fullName}"><span>${shortName}</span></label>`).join('')}</div>
    <div class="impact-diff-presets143">
     <button type="button" class="btn small impact-diff-quick143 active is-active" data-bdiff-preset="all">全选</button>
     <button type="button" class="btn small impact-diff-quick143" data-bdiff-preset="mas-ult">紫+黑</button>
    </div>
   </div>
  </div>
  <div class="impact-hit-bar143" id="billHitStatus143" aria-live="polite"></div>
  <div class="table-scroll impact-table-wrap107"><table id="billTable"><thead><tr><th>曲目</th><th>难度</th><th>定数变动</th><th>单谱 OP 差</th><th>变化说明</th></tr></thead><tbody id="billTableBody"></tbody></table></div>`;
  let activeFilter='all';
  const renderBillTable=()=>{
   const levelSel=$('#billLevelFilter143')?.value||'all';
   const diffInputs=$$('#billDiffFilters143 input[type="checkbox"]');
   const activeDiffs=new Set(diffInputs.filter(el=>el.checked).map(el=>Number(el.value)));
   diffInputs.forEach(el=>el.closest('.impact-diff-chip143')?.classList.toggle('is-checked',el.checked));
   const isAllDiffs=activeDiffs.size===DIFF_CHIPS143.length;
   const isMasUlt=activeDiffs.size===2&&activeDiffs.has(3)&&activeDiffs.has(4);
   const allBtn=$('#billDiffFilters143 [data-bdiff-preset="all"]'),masUltBtn=$('#billDiffFilters143 [data-bdiff-preset="mas-ult"]');
   if(allBtn){allBtn.classList.toggle('active',isAllDiffs);allBtn.classList.toggle('is-active',isAllDiffs);}
   if(masUltBtn){masUltBtn.classList.toggle('active',isMasUlt);masUltBtn.classList.toggle('is-active',isMasUlt);}
   const rows=result.changes.filter(r=>{
    if(activeFilter==='up'&&r.status!=='up')return false;
    if(activeFilter==='down'&&r.status!=='down')return false;
    if(activeFilter==='played'&&!r.played)return false;
    if(levelSel!=='all'&&(changeLevelMap143.get(chartKey(r))||'')!==levelSel)return false;
    if(!activeDiffs.has(Number(r.level_index)))return false;
    return true;
   });
   const totalCount=result.changes.length,hitCount=rows.length;
   const hitBar=$('#billHitStatus143');
   if(hitBar){
    hitBar.innerHTML=`<span>筛选命中 <b>${hitCount}</b> / ${totalCount} 条</span>${hitCount>200?'<small>仅展示前 200 条，可叠加等级或难度缩小范围</small>':''}`;
   }
   const emptyMsg=activeDiffs.size===0?'未勾选任何难度，请至少勾选 1 个难度或点击「全选」':'当前筛选条件下没有符合的定数变化记录';
   $('#billTableBody').innerHTML=rows.slice(0,200).map(r=>{
    let investTag='';
    if(r.status==='up'){
     const gain=r.delta?`+${r.delta.toFixed(1)}`:'';
     investTag=`<span class="badge-invest">升 ${gain}</span>`;
     if(r.beforeRating!=null&&r.afterRating!=null&&r.afterRating>r.beforeRating){
      investTag+=`<span class="badge-invest-b30">+${(r.afterRating-r.beforeRating).toFixed(2)} RT</span>`;
     }
    }else if(r.status==='down'){
     investTag=`<span class="badge-nerf">降 ${(r.delta||0).toFixed(1)}</span>`;
    }
    const opCls=toneCls(r.opDelta);
    const lvTag=changeLevelMap143.get(chartKey(r))||'';
    return `<tr>
     <td><div class="impact-song-cell107"><img src="/jacket/${r.id}" width="32" height="32" loading="lazy" decoding="async" alt=""><div><b${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(r.title):''}>${esc(r.title)}</b>${r.played&&r.score!=null?`<small>我的成绩：${r.score.toLocaleString()}</small>`:''}</div></div></td>
     <td><span class="course-diff-pill107 diff-${r.level_index}">${DIFF[r.level_index]}${lvTag?' '+esc(lvTag):''}</span></td>
     <td><b>${r.beforeConstant?.toFixed?.(1)??(r.beforeConstant??'—')}</b> → <b>${r.afterConstant?.toFixed?.(1)??(r.afterConstant??'—')}</b></td>
     <td class="${opCls}"><b>${signed(r.opDelta)}</b></td>
     <td>${esc(({added:'新增',removed:'移除',unknown:'定数未知',up:'升定数',down:'降定数',same:'定数不变'})[r.status]||r.status)}${r.winnerChanged?' · 代表谱变化':''} ${investTag}</td>
    </tr>`;
   }).join('')||`<tr class="impact-empty-row143"><td colspan="5">${esc(emptyMsg)}</td></tr>`;
  };
  renderBillTable();
  $$('#billFilters [data-bfilter]').forEach(b=>b.onclick=()=>{
   $$('#billFilters [data-bfilter]').forEach(x=>x.classList.remove('active'));
   b.classList.add('active');
   activeFilter=b.dataset.bfilter||'all';
   renderBillTable();
  });
  $('#billLevelFilter143')?.addEventListener('change',renderBillTable);
  $$('#billDiffFilters143 input[type="checkbox"]').forEach(el=>el.addEventListener('change',renderBillTable));
  $$('#billDiffFilters143 [data-bdiff-preset]').forEach(btn=>btn.onclick=()=>{
   const preset=btn.dataset.bdiffPreset;
   $$('#billDiffFilters143 input[type="checkbox"]').forEach(el=>{
    const idx=Number(el.value);
    el.checked=preset==='mas-ult'?(idx===3||idx===4):true;
   });
   renderBillTable();
  });
  $('#impactStatus').textContent='✓ 对比完成'+(a<23000||b<23000?'（旧版仅提供 B30 参考）':'');
 }catch(e){if(d.open)$('#impactStatus').textContent='比较失败：'+e.message;}finally{if(d.open)button.disabled=false;}};
 $('#calculateImpact').onclick=draw;await draw();
}
function toleranceMarkup(r){
 const data=chartTolerance(r);
 if(!data.available)return '<p>暂无物量资料，无法计算容错。</p>';
 return '<p>总物量 '+data.notes+' · 除所列失误外，其余音符均为最高判定。</p><div class="table-scroll"><table><thead><tr><th>目标</th><th>最多赤 J</th><th>最多 Attack</th><th>最多 Miss</th></tr></thead><tbody>'+data.targets.map(t=>'<tr><th>'+Number(t.target).toLocaleString()+'</th><td>'+t.maxJustice+'</td><td>'+t.maxAttack+'</td><td>'+t.maxMiss+'</td></tr>').join('')+'</tbody></table></div><p>单个赤 J 损失约 '+fixed(data.lossOf.justice,3)+' 分；Attack 约 '+fixed(data.lossOf.attack,3)+' 分；Miss 约 '+fixed(data.lossOf.miss,3)+' 分。</p>'+(data.breakdownComplete?'<div class="insight-note-types">'+data.breakdown.map(x=>'<span>'+x.type.toUpperCase()+' <b>'+x.count+'</b></span>').join('')+'</div>':'<p>此定数版本没有完整键型明细。</p>');
}
async function openTolerancePicker(initial=null){
 const all=analysisRows(),d=insightDialog('tolerancePicker','谱面物量与容错'),body=d.querySelector('.insight-body');
 body.innerHTML='<label>搜索曲名<input id="toleranceSearch" type="search" placeholder="曲名 / 曲师 / 谱师 / 别名"></label><select id="toleranceChart" size="6" aria-label="选择谱面"></select><div id="toleranceResult"></div>';
 const show=()=>{const r=all.find(r=>key(r)===$('#toleranceChart').value);$('#toleranceResult').innerHTML=r?toleranceMarkup(r):'没有匹配谱面';};
 const search=()=>{
  const q=normalizedAliasText($('#toleranceSearch').value);
  const filtered=all.filter(r=>!q||searchMatch(r,$('#toleranceSearch').value)).sort((a,b)=>b.level_index-a.level_index||b.constant-a.constant).slice(0,100);
  $('#toleranceChart').innerHTML=filtered.map(r=>'<option value="'+key(r)+'"'+(typeof songTitleLangAttr200==='function'?songTitleLangAttr200(r.title):'')+'>'+esc(r.title)+' · '+DIFF[r.level_index]+' '+esc(r.level)+'</option>').join('');
  if(initial&&filtered.some(r=>key(r)===key(initial))){
   $('#toleranceChart').value=key(initial);
   initial=null;
  }else if(filtered.length>0&&(!$('#toleranceChart').value||!filtered.some(r=>key(r)===$('#toleranceChart').value))){
   $('#toleranceChart').value=key(filtered[0]);
  }
  show();
 };
 $('#toleranceSearch').oninput=search;$('#toleranceChart').onchange=show;search();
}
function detailInsightSections(r){
 const root=$('#detailBody');if(!root)return;
 root.insertAdjacentHTML('beforeend',detailToleranceMarkup(r)+'<section class="dt223-section dt-sample" id="detailSampleStats"><div class="dt223-sec-head"><h3 class="dt223-sec-title">chunirec 达成率</h3><span class="dt223-sec-hint">读取中</span></div></section>');
 wireDetailTolerance(r);
 const identity=analysisContextKey(),chart=key(r);
 ensureInsightStats().then(index=>{const element=$('#detailSampleStats');if(!element||identity!==analysisContextKey()||!$('#detailDialog').open||root.dataset.insightChart!==chart)return;
  const sample=findChunirecChart(index,r),rates=sample?sampleChartRates(sample):null;
  element.innerHTML=detailSampleMarkup(rates,safeDate(chunirecData.meta.retrievedAt).split(' ')[0]);
 }).catch(()=>{const element=$('#detailSampleStats');if(element)element.innerHTML=detailSampleMarkup(null,'',true);});
 root.dataset.insightChart=chart;
}
// 容错: enter the mistakes already made (any mix); the table shows how many more of one kind
// SSS, SSS+ and a score the player types in still allow, and whether that score can be reached.
function detailToleranceMarkup(r){
 const data=chartTolerance(r,[1007500,1009000]);
 const head='<div class="dt223-sec-head"><h3 class="dt223-sec-title">容错</h3>'+(data.available?'<span class="dt223-sec-hint">物量 '+data.notes.toLocaleString()+'</span>':'')+'</div>';
 if(!data.available)return '<section class="dt223-section dt-tol" id="detailTolerance">'+head+'<p class="dt223-muted-note">缺少物量数据，无法计算。</p></section>';
 const field=(key,label)=>'<label class="dt-tol-field"><span>'+label+'</span><input data-tol-used="'+key+'" type="text" inputmode="numeric" autocomplete="off" maxlength="5" placeholder="0"></label>';
 const row=(label,target)=>'<tr data-tol-target="'+target+'"><th scope="row"><b>'+label+'</b><small>'+target.toLocaleString()+'</small></th><td></td><td></td><td></td></tr>';
 return '<section class="dt223-section dt-tol" id="detailTolerance">'+head
  +'<div class="dt-tol-used"><div class="dt-tol-fields">'+field('justice','已出赤 J')+field('attack','已出 Attack')+field('miss','已出 Miss')+'</div>'
  +'<div class="dt-tol-now" id="detailTolNow" aria-live="polite"></div></div>'
  +'<table class="dt-tol-table"><tbody><tr class="dt-tol-head"><th scope="col">目标 · 还能再出</th><th scope="col">赤 J</th><th scope="col">Attack</th><th scope="col">Miss</th></tr>'
  +row('SSS',1007500)+row('SSS+',1009000)
  +'<tr class="dt-tol-custom"><th scope="row"><input id="detailTolScore" type="text" inputmode="numeric" autocomplete="off" maxlength="9" placeholder="输入分数" aria-label="自定义目标分数"></th><td>—</td><td>—</td><td>—</td></tr>'
  +'</tbody></table>'
  +'<div class="dt-tol-status" id="detailTolStatus" aria-live="polite"></div>'
  +'<div class="dt-tol-foot">每个赤 J −'+fixed(data.lossOf.justice,2)+' / Attack −'+fixed(data.lossOf.attack,1)+' / Miss −'+fixed(data.lossOf.miss,1)+' 分</div>'
  +'</section>';
}
function wireDetailTolerance(r){
 const section=$('#detailTolerance'),scoreInput=$('#detailTolScore'),status=$('#detailTolStatus'),now=$('#detailTolNow');if(!section||!scoreInput)return;
 const notes=chartTolerance(r).notes,usedInputs=[...section.querySelectorAll('[data-tol-used]')];
 const digits=input=>input.value.replace(/[,，\s]/g,'');
 const fill=(tr,result)=>{
  tr.querySelectorAll('td').forEach(td=>td.remove());
  if(!result)tr.insertAdjacentHTML('beforeend','<td>—</td><td>—</td><td>—</td>');
  else if(!result.reached)tr.insertAdjacentHTML('beforeend','<td colspan="3" class="dt-tol-short">差 '+result.short.toLocaleString()+' 分</td>');
  else tr.insertAdjacentHTML('beforeend','<td>'+result.justice+'</td><td>'+result.attack+'</td><td>'+result.miss+'</td>');
 };
 const update=()=>{
  const used={};let bad=false;
  for(const input of usedInputs){const raw=digits(input);if(raw&&!/^\d+$/.test(raw))bad=true;used[input.dataset.tolUsed]=raw?Number(raw):0;input.classList.toggle('is-bad',!!raw&&!/^\d+$/.test(raw));}
  const raw=digits(scoreInput),score=Number(raw),scoreOk=!raw||(/^\d+$/.test(raw)&&score<=1010000);
  const budget=bad?{valid:false}:chartMistakeBudget(notes,used,[1007500,1009000,...(raw&&scoreOk?[score]:[])]);
  if(!budget.valid){
   now.textContent=bad?'失误数要填整数':'失误合计超过物量 '+notes.toLocaleString();now.className='dt-tol-now is-bad';
  }else if(budget.count){
   now.innerHTML='<b>'+budget.score.toLocaleString()+'</b> '+esc(gradeLabel(budget.score))+'<small>共 '+budget.count+' 个失误</small>';now.className='dt-tol-now';
  }else{now.textContent='';now.className='dt-tol-now';}
  section.querySelectorAll('tr[data-tol-target]').forEach((tr,i)=>fill(tr,budget.valid?budget.rows[i]:null));
  fill(scoreInput.closest('tr'),budget.valid&&raw&&scoreOk?budget.rows[2]:null);
  let text='',tone='';
  if(!scoreOk){text='分数范围是 0 – 1,010,000';tone='is-bad';}
  else if(raw&&notes<=10000){
   if(chartScoreReachable(notes,score)){text=score.toLocaleString()+' 可以打出';tone='is-ok';}
   else{const near=[...Object.values(nearestReachableScores(notes,score))].filter(Number.isInteger);text=score.toLocaleString()+' 打不出'+(near.length?'，相邻可达 '+near.map(n=>n.toLocaleString()).join(' / '):'');tone='is-bad';}
  }
  status.textContent=text;status.className='dt-tol-status'+(tone?' '+tone:'');
 };
 section.addEventListener('input',update);
 update();
}
// chunirec clear rates as bars: share of players with a record on this chart who reached each mark.
function detailSampleMarkup(rates,date,failed=false){
 const head=hint=>'<div class="dt223-sec-head"><h3 class="dt223-sec-title">chunirec 达成率</h3>'+(hint?'<span class="dt223-sec-hint">'+esc(hint)+'</span>':'')+'</div>';
 if(failed)return head('')+'<p class="dt223-muted-note">chunirec 数据暂时读取失败。</p>';
 if(!rates)return head('')+'<p class="dt223-muted-note">chunirec 没有这张谱面的数据。</p>';
 const marks=[['SSS','sss'],['SSS+','sssp'],['FC','fc'],['AJ','aj'],['理论值','max']].filter(([,k])=>Number.isFinite(rates[k]));
 return head(rates.players.toLocaleString()+' 人'+(rates.players<30?'（样本少）':'')+(date?' · '+date:''))
  +'<div class="dt-rate-list">'+marks.map(([label,k])=>'<div class="dt-rate"><span>'+label+'</span><i style="--rate:'+Math.min(100,rates[k]).toFixed(2)+'%"></i><b>'+rates[k].toFixed(1)+'%</b></div>').join('')+'</div>';
}
function setupCalculatorSongAutocomplete(){
 const input=$('#calcSongSearch'),results=$('#calcSearchResults');
 if(!input||!results||input.dataset.bound)return;
 input.dataset.bound='1';
 let timer;
 const doSearch=()=>{
  const raw=input.value.trim();
  const normFn=typeof searchNorm173==='function'?searchNorm173:normalizedAliasText;
  const q=normFn(raw);
  if(!q){results.classList.remove('open');results.innerHTML='';return;}
  const scoped=analysisRows();
  const all=!scoped.length&&!isEarlyHistoricalConstant(constantVersion)&&catalog?rowsForCharts(chartsForCatalog(catalog),effectiveScores(),preferences()):scoped;
  const scoreRow=r=>{
   if(String(r.id)===raw)return 1000;
   let best=0;
   const tn=normFn(r.title);
   if(tn===q)best=950;else if(tn.startsWith(q))best=830;else if(tn.includes(q))best=710;
   const aliases=(aliasIndex.get(Number(r.id))||[]).concat(r.aliases||[]);
   for(const a of aliases){
    const an=normFn(a);
    if(an===q){best=Math.max(best,920);break;}
    if(an.startsWith(q))best=Math.max(best,790);
    else if(an.includes(q))best=Math.max(best,660);
   }
   const py=pinyinData[r.id]||[];
   for(const p of py){
    const pn=normFn(p);
    if(pn===q){best=Math.max(best,750);break;}
    if(pn.startsWith(q))best=Math.max(best,620);
    else if(pn.includes(q))best=Math.max(best,520);
   }
   if(!best&&typeof searchMatch==='function'&&searchMatch(r,raw))best=420;
   return best;
  };
  const scored=[];
  for(const r of all){const sc=scoreRow(r);if(sc>0)scored.push({r,sc});}
  const matched=scored.sort((a,b)=>(b.sc-a.sc)||(b.r.level_index-a.r.level_index)||((b.r.constant||0)-(a.r.constant||0))).slice(0,35).map(x=>x.r);
  if(!matched.length){
   results.innerHTML='<div class="calc-song-empty139">未找到匹配乐曲（支持曲名、曲师、谱师、别名与拼音）</div>';
   results.classList.add('open');
   return;
  }
  results.innerHTML=matched.map(r=>{
   const al=aliasIndex.get(Number(r.id))||[];
   const chip=typeof bestMatchedAlias173==='function'?bestMatchedAlias173(al,raw,pinyinData[r.id]):(al[0]||'');
   return `<div class="calc-song-item" data-chart-key="${key(r)}" tabindex="0" role="button"><div><b${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(r.title):''}>${esc(r.title)}</b> <span class="calc-diff-tag139 diff-${r.level_index}">[${DIFF[r.level_index]} ${r.level}]</span>${chip?` <em class="calc-alias-pill173">${esc(chip)}</em>`:''}</div><span>定数 ${r.constant?.toFixed(1)??'—'} · 个人成绩: ${r.score!=null?r.score.toLocaleString()+' ('+r.rank+')':'未游玩'}</span></div>`;
  }).join('');
  results.classList.add('open');
  results.querySelectorAll('.calc-song-item').forEach(el=>{
   const pick=()=>{
    const r=all.find(x=>key(x)===el.dataset.chartKey);
    if(r){
     input.value=r.title+' ['+DIFF[r.level_index]+']';
     results.classList.remove('open');
     if(typeof selectCalculatorChart91==='function')selectCalculatorChart91(r);
     $('#calcSongSelectedInfo').textContent='已载入：'+r.title+' · '+DIFF[r.level_index]+' '+r.level+' (定数 '+(r.constant?.toFixed(1)??'—')+' · 记录 '+(r.score!=null?r.score.toLocaleString():'未游玩')+')';
     if($('#calcConstant'))$('#calcConstant').value=Number.isFinite(r.constant)?r.constant.toFixed(1):'';
     if($('#ratingConstant'))$('#ratingConstant').value=Number.isFinite(r.constant)?r.constant.toFixed(1):'';
     if($('#calcScore'))$('#calcScore').value=r.score!=null?r.score:1007500;
     if($('#ratingScore'))$('#ratingScore').value=r.score!=null?r.score:1007500;
     if($('#calcCombo'))$('#calcCombo').value=r.full_combo==='fullcombo'?'fullcombo':['alljustice','alljusticecritical'].includes(r.full_combo)?'alljustice':'';
     if(typeof opCalculator==='function')opCalculator();
     if(typeof ratingCalculator==='function')ratingCalculator();
     if(typeof calculator==='function')calculator();
    }
   };
   el.onclick=pick;
   el.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')pick();};
  });
 };
 input.oninput=()=>{if(typeof clearCalculatorChart91==='function')clearCalculatorChart91();clearTimeout(timer);timer=setTimeout(doSearch,100);};
 input.onfocus=()=>{if(input.value.trim())doSearch();};
 document.addEventListener('click',e=>{
  if(!input.contains(e.target)&&!results.contains(e.target))results.classList.remove('open');
 });
 document.addEventListener('keydown',e=>{
  if(typeof DialogStack!=='undefined'&&DialogStack.hasOpen())return;
  if(e.key==='Escape'&&results.classList.contains('open'))results.classList.remove('open');
 });
}
function applyEvolution(){
 if(!current||!catalog)return;
 setupCalculatorSongAutocomplete();
 const identity=current.key+'|'+libraryRegion+'|'+constantVersion;
 if(evolutionLastIdentity&&evolutionLastIdentity!==identity){if(typeof lastFileImport!=='undefined'&&lastFileImport?.ownerId!==siteUser?.id){lastFileImport=null;$('#fileImportReceipt')?.remove();}}
 if(evolutionLastIdentity&&evolutionLastIdentity!==identity)for(const id of ['recommendDialog','versionImpactDialog','randomSetDialog','tolerancePicker']){const d=$('#'+id);if(d?.open)d.close();}
 evolutionLastIdentity=identity;
 if(typeof applyVisualTheme==='function')applyVisualTheme();
 const metrics=profileScopedMetrics();if(metrics?.rating){const evoRt120=ratingTier(metrics.rating.value);$('#playerRating').textContent=metrics.rating.value==null?'—':fixed(metrics.rating.value);$('#playerRating').className='rating-tone rating-'+evoRt120.id+(evoRt120.legacyPL?' rating-pl':'');$('#playerRatingTier').textContent=metrics.rating.value==null?'':'【'+ratingLabel(metrics.rating.value)+'】';}
 renderHomeNextGoals();renderEvolutionRecordTools();
 if(siteUser&&current.ownerId===siteUser.id&&!current.sourceId&&String(current.key).startsWith('import-')&&!$('#saveLocalToCloud')){$('#profilePage').insertAdjacentHTML('beforeend','<button class="btn gold" id="saveLocalToCloud">将本机成绩保存到账号</button>');$('#saveLocalToCloud').onclick=saveLocalFileToAccount;}
 const sort=$('#sortSelect');if(sort&&!sort.dataset.evolutionSort){sort.dataset.evolutionSort='1';const prior=sort.onchange;sort.insertAdjacentHTML('beforeend','<option value="sample_sssp">chunirec SSS+ 率</option><option value="sample_aj">chunirec AJ 率</option>');sort.onchange=e=>{if(sort.value.startsWith('sample_'))ensureInsightStats().then(()=>render()).catch(()=>toast('公开样本暂不可用'));if(sort.value==='op'){cardMetric='op';localStorage.setItem('chuni-card-metric',JSON.stringify(cardMetric));}prior?.call(sort,e);if($('#cardMetric'))$('#cardMetric').value=cardMetric;renderEvolutionCardMetrics();};}
 if($('#bindBtn')){$('#bindBtn').textContent='数据源';$('#bindBtn').onclick=()=>{if(siteUser){renderAccountCenter();show('siteAccountDialog');}else show('bindDialog');};}
 if($('#globalSync'))$('#globalSync').hidden=!siteUser;
 const quickTarget=typeof preferredQuickSyncSource==='function'?preferredQuickSyncSource():null;
 if($('#homeSync')&&typeof isFileSource==='function'&&isFileSource(current)&&quickTarget?.mode!=='priority'){$('#homeSync').textContent='重新导入';$('#homeSync').onclick=()=>show('bindDialog');}
 if(tab==='calculator'&&!$('#toleranceToolButton'))$('#calculatorPage').insertAdjacentHTML('beforeend','<div class="insight-actions"><button class="btn" id="toleranceToolButton">谱面物量与容错</button><button class="btn" id="calculatorAdvice">补 OP 建议</button><button class="btn" id="calculatorImpact">定数变化</button></div>');
 if($('#toleranceToolButton')){$('#toleranceToolButton').onclick=openTolerancePicker;$('#calculatorAdvice').onclick=()=>openRecommendations('op');$('#calculatorImpact').onclick=openVersionImpact;}
 if($('#siteFeedbackBtn')&&!$('#siteFeedbackBtn').dataset.bound){$('#siteFeedbackBtn').dataset.bound='1';$('#siteFeedbackBtn').onclick=openFeedbackDialog;}
 const tabsNav=document.querySelector('nav.tabs');
 if(tabsNav){
  const updateTabScrollHint=()=>{
   const scrollable=tabsNav.scrollWidth>tabsNav.clientWidth+2;
   tabsNav.classList.toggle('is-scrollable',scrollable);
   tabsNav.classList.toggle('at-end',!scrollable||tabsNav.scrollLeft+tabsNav.clientWidth>=tabsNav.scrollWidth-2);
  };
  if(!tabsNav.dataset.scrollHintBound){
   tabsNav.dataset.scrollHintBound='1';
   tabsNav.addEventListener('scroll',updateTabScrollHint,{passive:true});
   window.addEventListener('resize',updateTabScrollHint,{passive:true});
  }
  updateTabScrollHint();
 }

}
const evolutionRenderBase=render;
render=function(){evolutionRenderBase();applyEvolution();};


const evolutionRankingBase=renderRankingList;
renderRankingList=function(){evolutionRankingBase();const field=$('#sortSelect').value;if(recordsView==='all'&&field.startsWith('sample_')){const metric=field.slice(7);list.sort((a,b)=>compareSortValues(sampleChartRates(findChunirecChart(insightStatsIndex,a))?.[metric],sampleChartRates(findChunirecChart(insightStatsIndex,b))?.[metric],scoreSortDirection));renderCards();}};
