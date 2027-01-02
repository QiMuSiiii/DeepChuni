// v45: player decisions and focused views, layered over the existing console.
let cardMetric=read('chuni-card-metric','rating'),insightStatsIndex=null,insightStatsTask=null,insightContext='';
let evolutionHomeStamp='',evolutionHomeAdvice=[],evolutionLastIdentity='';
let analysisCache84=new WeakMap(),analysisOwner84=null,analysisScores84=null,analysisManual84=null,analysisStamp84='';
function analysisContextKey(){const mergeStamp=typeof window!=='undefined'&&typeof window.effectiveScoresStamp105==='function'?window.effectiveScoresStamp105():'';return [current?.key,libraryRegion,constantVersion,current?.time,current?.scores?.length,current?.scoreRevision,mergeStamp,JSON.stringify(manualScores),JSON.stringify(current?.preferences?.opExcludedCharts||[]),JSON.stringify(current?.preferences?.opExcludedSongs||[]),JSON.stringify(current?.preferences?.opUnlockedCharts||[]),JSON.stringify(current?.preferences?.opUnlockedSongs||[])].join('|');}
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
 const excludeDeletedIds=extraDelCharts.length?new Set(queryCatalog.deletedSongs.map(s=>s.id)):null;
 const a=buildDemo(DEMO_PRESETS.find(p=>p.id===current.demoId)||resolvePersonalDemoPreset(),[...baseCharts,...extraDelCharts],constantVersion,{region:regInfo164.base==='cn'?'cn':'jp',nationalRating,source:queryCatalog,excludeDeletedIds});
 current={...a,demoScope:stamp,demoNationalScores:national,preferences:demoBoardPreferences(a,p)};
 demo=true;setRows();
}
async function ensureInsightStats(){
 if(insightStatsIndex)return insightStatsIndex;
 if(!insightStatsTask)insightStatsTask=(async()=>{if(!chunirecData)chunirecData=typeof ensureChunirec108==='function'?await ensureChunirec108():await chunirecQuery();insightStatsIndex=buildChunirecIndex(chunirecData);return insightStatsIndex;})().catch(e=>{insightStatsTask=null;throw e;});
 return insightStatsTask;
}
function insightDialog(id,title){
 let d=document.getElementById(id);if(!d){d=document.createElement('dialog');d.id=id;d.className='insight-dialog';document.body.append(d);}
 d.innerHTML='<form method="dialog" class="dialoghead"><h2>'+esc(title)+'</h2><button class="btn small close">关闭</button></form><div class="insight-body"></div>';
 if(typeof DialogStack!=='undefined')DialogStack.open(d);else if(!d.open)d.showModal();return d;
}
function insightRowButton(r,caption='查看谱面'){return '<button class="btn small" data-insight-chart="'+key(r)+'">'+caption+'</button>';}
function bindInsightRows(root,all){root.querySelectorAll('[data-insight-chart]').forEach(b=>b.onclick=()=>{const r=all.find(r=>key(r)===b.dataset.insightChart);if(r)detail(r);});}
function scopeCaption(){return (typeof regionDisplayLabel164==='function'?regionDisplayLabel164(libraryRegion)+'曲库':(libraryRegion==='cn'?'国服曲库':'日服曲库'))+' · '+versionLabel(CONSTANT_VERSIONS.find(v=>v.version===constantVersion));}
function sampleCaption(stats){if(!stats)return '暂无公开样本';const vals=['sssp','aj','fc'].map(k=>(k==='sssp'?'SSS+':k.toUpperCase())+' '+(Number.isFinite(stats[k])?stats[k].toFixed(1)+'%':'—')).join(' · ');return vals+' · '+stats.players+'\u00a0人'+(stats.players<30?' · 小样本，仅供参考':'');}
function parseAdviceConstBound(val,isMax=false){if(val==null)return isMax?16.0:10.0;const s=String(val).trim().replace(/＋/g,'+');if(!s)return isMax?16.0:10.0;const mPlus=s.match(/^(\d{1,2}(?:\.0)?)\+$/);if(mPlus){const base=parseFloat(mPlus[1]);return isMax?Number((base+0.9).toFixed(1)):Number((base+0.5).toFixed(1));}const mInt=s.match(/^(\d{1,2})$/);if(mInt){const base=parseInt(mInt[1],10);return isMax?Math.min(16,Number((base+0.4).toFixed(1))):Number((base+0.0).toFixed(1));}const num=parseFloat(s);if(Number.isFinite(num))return num;return isMax?16.0:10.0;}
// Full-library recommendations and paging: tools67.js.
function chartOPText(n){return opFixed(n,Number.isFinite(n)&&Math.abs(n*100-Math.round(n*100))>.01?3:2);}
function renderEvolutionCardMetrics(){
 const cardsRoot=$('#cards');
 if(!cardsRoot)return;
 const op=cardMetric==='op',opVal=cardMetric==='op_value',rowMap=cardsRoot.__rowMap85,sliceRows=cardsRoot.__sliceRows;
 const order=$('#sortSelect')?.value||'',isSampleSort=order.startsWith('sample_'),metric=isSampleSort?order.slice(7):'';
 $$('#cards .scorecard').forEach(el=>{
  const k=el.dataset.key,idx=Number(el.dataset.rowIndex);
  if(!k)return;
  const r=(Number.isInteger(idx)&&sliceRows?.[idx])||(rowMap&&rowMap.get(k))||(typeof list!=='undefined'&&list.find(x=>key(x)===k))||(typeof rows!=='undefined'&&rows.find(x=>key(x)===k))||(typeof analysisRows==='function'&&analysisRows().find(x=>key(x)===k));
  if(!r)return;
  const cell=el.querySelector('.cardbottom>span');
  if(cell&&r.level_index!==5){
   if(opVal){
    const validOp=r.played!==false&&Number.isFinite(r.op);
    cell.innerHTML='<span class="card-op-metric">OP <b>'+(validOp?opFixed(r.op,3):'—')+'</b><small>'+(validOp&&r.maxOp>0?opFixed(r.op/r.maxOp*100)+'% · 满 '+opFixed(r.maxOp):(r.played===false?'未游玩':'资料不足'))+'</small></span>';
   }else if(op){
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
const HOME_SHORTCUTS_KEY='chuni-home-shortcuts';
const HOME_DEFAULT_SHORTCUTS=['rating','op','random'];
const HOME_TOOL_LIST=[
 {id:'annual-report',homeId:'homeAnnualReport',shortLabel:'年度报告',label:'年度报告',icon:'',desc:'把这一年的成绩和想说的话做成一张图片',run:()=>typeof window.openAnnualReportDialog==='function'&&window.openAnnualReportDialog()},
 {id:'challenges',homeId:'homeChallenges',shortLabel:'挑战课题',label:'挑战课题',icon:'',desc:'查看进行中的课题，同步成绩或上传截图即可完成',run:()=>typeof window.openChallengesDialog==='function'&&window.openChallengesDialog()},
 {id:'teams',homeId:'homeTeams',shortLabel:'Team 小队',label:'Team 小队',icon:'',desc:'创建或加入小队，查看队内 3 曲课题、留言板与活跃排行',run:()=>typeof window.openTeamPage==='function'&&window.openTeamPage('my')},
 {id:'rating',homeId:'homeRatingAdvice',shortLabel:'推 Rating',label:'推 Rating',icon:'',desc:'按当前曲库与定数推荐高收益曲目',run:()=>openRecommendations('rating')},
 {id:'op',homeId:'homeOPAdvice',shortLabel:'补 OP',label:'补 OP',icon:'',desc:'排查低达成率与可冲 SSS+ / AJ 谱面',run:()=>openRecommendations('op')},
 {id:'random',homeId:'homeRandomTool',shortLabel:'随机抽曲',label:'随机抽曲',icon:'',desc:'按难度、等级和自己的成绩随机抽几首',run:()=>openRandomSet(3)},
 {id:'lookup',homeId:'homeLookup79',shortLabel:'好友查分',label:'好友查分',icon:'',desc:'输入落雪好友码查看公开资料与 B50',run:()=>typeof openLookup79==='function'&&openLookup79()},
 {id:'growth',homeId:'homeGrowth79',shortLabel:'成长记录',label:'成长记录',icon:'',desc:'查看每次同步的变化、走势和热力图，生成战报图',run:()=>typeof openGrowth79==='function'&&openGrowth79()},
 {id:'versions',homeId:'homeVersionImpact',shortLabel:'定数变化',label:'定数变化',icon:'',desc:'对比国服/日服及版本间定数升降影响',run:()=>openVersionImpact()},
 {id:'mixed-b50',homeId:'homeMixedB50157',shortLabel:'自定义分表',label:'自定义分表',icon:'',desc:'前往 B50 并展开组合筛选，支持混合与拟合分表',run:()=>{if(typeof window.DeepChuni107?.openComboPanel==='function')window.DeepChuni107.openComboPanel();tab='records';recordsView='b50';goalKeys=null;page=1;render();}},
 {id:'b50-export',homeId:'homeB50Export',shortLabel:'导出成绩分表',label:'导出成绩分表',icon:'',desc:'B50、全曲混合或拟合定数 B50 长图',run:()=>openShareExport('b50')},
 {id:'scores',homeId:'homeScoreList102',shortLabel:'导出定数表',label:'导出定数表',icon:'',desc:'按等级或定数范围导出，可叠加我的成绩',run:()=>openShareExport('table')},
 {id:'qq-bot',homeId:'homeQQBot132',shortLabel:'QQ 绑定',label:'QQ 机器人绑定',icon:'',desc:'关联机器人「大肥鹅」，在 QQ 查询成绩',run:()=>location.assign('/qq-bot?theme='+encodeURIComponent(document.body?.dataset?.artTheme||document.documentElement?.dataset?.artTheme||'xvx'))},
 {id:'handcam',homeId:'homeHandcam',shortLabel:'手元封面',label:'手元封面',icon:'',desc:'用曲绘、角色和游玩成绩制作视频封面',run:()=>openHandcamCover()},
 {id:'share',homeId:'homeShareProfile',shortLabel:'制作名片',label:'制作名片',icon:'',desc:'用当前档案制作专属名片，自由搭配角色签名',run:()=>openProfileCardMaker()},
 {id:'feedback',homeId:'homeFeedback',shortLabel:'许愿箱',label:'许愿箱',icon:'',desc:'提交功能建议、数据勘误或玩家交流',run:()=>openFeedbackDialog()}
];
const TOOLBOX_WRENCH_SVG='<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.1-3.1a5 5 0 0 1-6.9 6.9l-6.6 6.6a2.1 2.1 0 0 1-3-3l6.6-6.6a5 5 0 0 1 6.9-6.9l-3.1 3.1z"/></svg>';
function isDevSite(){return document.documentElement.dataset.deepchuniDev==='1'||Boolean(session79?.devSite);}
function activityEconomyOn(){return session79?.activityEconomy!==false;}
function isAnnualReportVisible(){return true;}
if($('#annualReportTopBtn'))$('#annualReportTopBtn').onclick=()=>window.openAnnualReportDialog();
function visibleHomeTools(){return HOME_TOOL_LIST.filter(t=>(t.id!=='annual-report'||isAnnualReportVisible())&&(t.id!=='challenges'||activityEconomyOn())&&(t.id!=='teams'||isDevSite()));}
function homeShortcuts(ids){
 const valid=new Set(visibleHomeTools().map(t=>t.id));
 // const-table 已并入 scores
 const saved=(Array.isArray(ids)?ids:[]).map(id=>id==='const-table'?'scores':id);
 return [...new Set([...saved,...HOME_DEFAULT_SHORTCUTS])].filter(id=>valid.has(id)).slice(0,3);
}
function getHomeShortcuts(){
 try{return homeShortcuts(JSON.parse(localStorage.getItem(HOME_SHORTCUTS_KEY)));}catch{return [...HOME_DEFAULT_SHORTCUTS];}
}
function setHomeShortcuts(ids){
 const picked=homeShortcuts(ids);
 try{localStorage.setItem(HOME_SHORTCUTS_KEY,JSON.stringify(picked));}catch{}
 renderHomeQuickBar();
 return picked;
}
function runHomeTool(id){
 return visibleHomeTools().find(t=>t.id===id)?.run();
}
function toastToolError(err){
 toast(friendlyErrorMessage(err,'模块加载失败，请检查网络后重试'));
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
 }).join('')+`<button type="button" class="btn small home-toolbox-btn" id="openToolboxBtn" aria-label="打开工具箱">${TOOLBOX_WRENCH_SVG}<span>工具箱</span></button><button type="button" class="btn small home-edit-shortcuts" id="editHomeShortcuts" aria-label="添加或更换快捷方式" title="添加或更换快捷方式">＋</button>`;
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
    ret.catch(toastToolError).finally(()=>{btn.disabled=false;btn.removeAttribute('aria-busy');});
   }
  };
 });
 const openBtn=$('#openToolboxBtn');
 if(openBtn)openBtn.onclick=()=>openToolboxDialog(false);
 $('#editHomeShortcuts').onclick=()=>openToolboxDialog(true);
}
function openToolboxDialog(editShortcuts=false){
 if(typeof globalThis.__openToolboxDialogImpl==='function')return globalThis.__openToolboxDialogImpl(editShortcuts);
 if(typeof ensureChunk198==='function')return ensureChunk198('toolbox').then(()=>globalThis.__openToolboxDialogImpl?.(editShortcuts)).catch(()=>toast('工具箱加载失败，请检查网络后重试'));
}
const HOME_CHALLENGE_TTL_MS=60000;
const homeChallengeState={uid:null,fetchedAt:0,summary:null,titles:[],titlesUid:null,titlesFetchedAt:0,summaryReq:null,listReq:null,seq:0};
function homeChallengeUid(){return typeof siteUser!=='undefined'&&siteUser?.id?String(siteUser.id):'guest';}
function formatHomeChallengeTitles(titles,activeCount){
 const list=Array.isArray(titles)?titles.map(t=>String(t||'').trim()).filter(Boolean):[];
 if(!list.length)return '';
 if(list.length===1)return list[0];
 if(list.length===2)return `${list[0]} / ${list[1]}`;
 const total=Math.max(list.length,Number(activeCount)||0);
 return `${list[0]} / ${list[1]} 等 ${total} 期`;
}
function homeChallengeAnchor(){
 const fold=$('#recordsOptions88');
 if(fold&&fold.parentNode)return fold;
 const tools=$('#constantTools');
 if(tools&&tools.parentNode)return tools;
 const prof=$('#profilePage');
 return prof&&prof.parentNode?prof:null;
}
function ensureHomeChallengeEl(){
 let el=$('#homeChallengeEntry');
 if(!el){
  el=document.createElement('button');
  el.type='button';
  el.id='homeChallengeEntry';
  el.className='home-challenge-entry';
  el.hidden=true;
  el.innerHTML=
   '<span class="hce-fx" aria-hidden="true">'+
    '<svg class="hce-snow-svg" viewBox="0 0 220 42" fill="none" xmlns="http://www.w3.org/2000/svg">'+
     '<circle cx="16" cy="11" r="1.4" fill="currentColor" opacity="0.45"/>'+
     '<circle cx="58" cy="31" r="1.2" fill="currentColor" opacity="0.34"/>'+
     '<circle cx="122" cy="9" r="1.5" fill="currentColor" opacity="0.4"/>'+
     '<circle cx="194" cy="30" r="1.3" fill="currentColor" opacity="0.38"/>'+
     '<path d="M164 7v8M160 11h8M161.2 8.2l5.6 5.6M166.8 8.2l-5.6 5.6" stroke="currentColor" stroke-width="1" stroke-linecap="round" opacity="0.44"/>'+
     '<path d="M92 27v6M89 30h6" stroke="currentColor" stroke-width="1" stroke-linecap="round" opacity="0.36"/>'+
    '</svg>'+
   '</span>'+
   '<span class="hce-left">'+
    '<span class="hce-ico" aria-hidden="true">'+
     '<svg viewBox="0 0 20 20" width="16" height="16" fill="none" xmlns="http://www.w3.org/2000/svg">'+
      '<path class="hce-holly-leaf" d="M10 11.2C7.8 8.2 4.6 7.5 2.4 8.7c.9 1.6.7 3.3-.2 4.7 2.4.7 5.2-.1 7.8-2.2Z" fill="currentColor"/>'+
      '<path class="hce-holly-leaf" d="M10 11.2c2.2-3 5.4-3.7 7.6-2.5-.9 1.6-.7 3.3.2 4.7-2.4.7-5.2-.1-7.8-2.2Z" fill="currentColor"/>'+
      '<circle class="hce-holly-berry" cx="10" cy="11.8" r="2.05" fill="currentColor"/>'+
      '<circle class="hce-holly-berry" cx="7.9" cy="13.5" r="1.55" fill="currentColor"/>'+
      '<circle class="hce-holly-berry" cx="12.1" cy="13.5" r="1.55" fill="currentColor"/>'+
      '<path class="hce-star" d="M10 1.7l.95 2.55L13.5 5.2l-2.55.95L10 8.7l-.95-2.55L6.5 5.2l2.55-.95L10 1.7Z" fill="currentColor"/>'+
     '</svg>'+
    '</span>'+
    '<strong class="hce-title">挑战课题</strong>'+
    '<span class="hce-badge" id="homeChallengeBadge"></span>'+
    '<span class="hce-sub" id="homeChallengeSub" hidden></span>'+
   '</span>'+
   '<span class="hce-cta">去挑战 <span class="hce-arrow" aria-hidden="true">→</span></span>';
  el.onclick=()=>{goto?.('activity');window.openActivityHub?.('challenges');};
 }
 return el;
}
function syncHomeChallengePlacement(el){
 const anchor=homeChallengeAnchor();
 if(!anchor||!anchor.parentNode)return;
 if(el.parentNode!==anchor.parentNode||el.nextElementSibling!==anchor){
  anchor.parentNode.insertBefore(el,anchor);
 }
}
function applyHomeChallengeBadgeUI(s){
 const badge=$('#homeChallengeBadge');
 if(!badge||!s)return;
 const a=+s.activeCount||0,d=+s.clearedByMe||0,p=+s.pendingByMe||0;
 badge.textContent=p?`${a} 期 · ${p} 待审`:d?`已达成 ${d}/${Math.max(d,a)}`:a?`${a} 期进行中`:'';
 badge.dataset.state=p?'pending':d?'done':a?'active':'idle';
}
function syncHomeChallengeBanner(){
 if(!activityEconomyOn()){$('#homeChallengeEntry')?.remove();return;}
 const onProfile=(typeof tab==='undefined'||tab==='profile');
 const sum=homeChallengeState.summary;
 const activeCount=Number(sum?.activeCount)||0;
 const existing=$('#homeChallengeEntry');
 if(!onProfile||activeCount<=0){
  if(existing)existing.hidden=true;
  return;
 }
 const el=ensureHomeChallengeEl();
 syncHomeChallengePlacement(el);
 applyHomeChallengeBadgeUI(sum);
 const sub=$('#homeChallengeSub');
 if(sub){
  const txt=formatHomeChallengeTitles(homeChallengeState.titles,activeCount);
  sub.textContent=txt;
  sub.hidden=!txt;
 }
 el.hidden=false;
}
function fetchHomeChallengeTitles(force,uid,seq){
 const now=Date.now();
 if(!force&&homeChallengeState.titlesUid===uid&&now-homeChallengeState.titlesFetchedAt<HOME_CHALLENGE_TTL_MS&&homeChallengeState.titles.length)return;
 if(!force&&homeChallengeState.listReq&&homeChallengeState.titlesUid===uid)return;
 homeChallengeState.titlesUid=uid;
 const req=fetch('/api/challenges',{credentials:'same-origin',headers:{Accept:'application/json'}})
  .then(async r=>{const d=await r.json().catch(()=>null);return r.ok?d:null;})
  .then(data=>{
   if(!data||seq!==homeChallengeState.seq||homeChallengeUid()!==uid)return;
   const active=(Array.isArray(data.challenges)?data.challenges:[]).filter(c=>c&&c.status==='active');
   homeChallengeState.titles=active.map(c=>String(c.title||'').trim()).filter(Boolean);
   homeChallengeState.titlesFetchedAt=Date.now();
   if(data.summary&&typeof data.summary==='object'){
    homeChallengeState.summary=data.summary;
    homeChallengeState.fetchedAt=Date.now();
   }
   syncHomeChallengeBanner();
  })
  .catch(()=>{})
  .finally(()=>{if(homeChallengeState.listReq===req)homeChallengeState.listReq=null;});
 homeChallengeState.listReq=req;
}
function fetchHomeChallengeSummary(force){
 if(!activityEconomyOn())return;
 const uid=homeChallengeUid(),now=Date.now();
 const fresh=!force&&homeChallengeState.uid===uid&&homeChallengeState.summary&&now-homeChallengeState.fetchedAt<HOME_CHALLENGE_TTL_MS;
 if(fresh){
  if(Number(homeChallengeState.summary.activeCount)>0)fetchHomeChallengeTitles(false,uid,homeChallengeState.seq);
  return;
 }
 if(!force&&homeChallengeState.summaryReq&&homeChallengeState.uid===uid)return;
 const seq=++homeChallengeState.seq;
 homeChallengeState.uid=uid;
 const req=fetch('/api/challenges/summary',{credentials:'same-origin',headers:{Accept:'application/json'}})
  .then(async r=>{const d=await r.json().catch(()=>null);return r.ok?d:null;})
  .then(sum=>{
   if(!sum||seq!==homeChallengeState.seq||homeChallengeUid()!==uid)return;
   homeChallengeState.summary=sum;
   homeChallengeState.fetchedAt=Date.now();
   if(Number(sum.activeCount)>0){
    syncHomeChallengeBanner();
    fetchHomeChallengeTitles(force,uid,seq);
   }else{
    homeChallengeState.titles=[];
    homeChallengeState.titlesFetchedAt=Date.now();
    syncHomeChallengeBanner();
   }
  })
  .catch(()=>{})
  .finally(()=>{if(homeChallengeState.summaryReq===req)homeChallengeState.summaryReq=null;});
 homeChallengeState.summaryReq=req;
}
globalThis.__updateHomeChallengeBadge=(s,challenges)=>{
 if(!s)return;
 const uid=homeChallengeUid();
 homeChallengeState.uid=uid;
 homeChallengeState.summary=s;
 homeChallengeState.fetchedAt=Date.now();
 if(Array.isArray(challenges)){
  homeChallengeState.titles=challenges.filter(c=>c&&c.status==='active').map(c=>String(c.title||'').trim()).filter(Boolean);
  homeChallengeState.titlesUid=uid;
  homeChallengeState.titlesFetchedAt=Date.now();
 }
 applyHomeChallengeBadgeUI(s);
 syncHomeChallengeBanner();
};
globalThis.DeepChuniRefreshEquipped=eq=>{if(eq&&session79)session79.devEconomy={...(session79.devEconomy||{}),equipped:eq};if(activityEconomyOn()&&session79?.devEconomy?.equipped&&Object.values(session79.devEconomy.equipped).some(Boolean)){globalThis.ensureCollectiblesFxCss198?.();if(!globalThis.renderSiteTrophyHtml)globalThis.ensureActivityHubChunk198?.().then(()=>tab==='profile'&&renderHome?.());}if(tab==='profile')renderHome?.();};
function renderHomeChallengeEntry(f){
 if(!activityEconomyOn()){
  homeChallengeState.summary=null;
  homeChallengeState.titles=[];
  $('#homeChallengeEntry')?.remove();
  return;
 }
 if(window.DeepChuniActivityHub?.renderHomeBar)return window.DeepChuniActivityHub.renderHomeBar(f);
 const onProfile=(typeof tab==='undefined'||tab==='profile');
 if(!onProfile){
  const existing=$('#homeChallengeEntry');
  if(existing)existing.hidden=true;
  return;
 }
 const uid=homeChallengeUid();
 if(homeChallengeState.uid&&homeChallengeState.uid!==uid&&homeChallengeState.summary){
  homeChallengeState.summary={...homeChallengeState.summary,clearedByMe:0,pendingByMe:0,loggedIn:uid!=='guest'};
 }
 syncHomeChallengeBanner();
 fetchHomeChallengeSummary(Boolean(f));
}
function renderHomeNextGoals(){
 renderHomeChallengeEntry();
 if(tab!=='profile'||!current||current.empty)return;
 renderHomeQuickBar();
 const all=analysisRows(),stamp=[analysisContextKey(),queryCatalog?.meta?.queryKey,!!insightStatsIndex].join('|');
 if(evolutionHomeStamp!==stamp){
  evolutionHomeStamp=stamp;
  const ratingItems=recommendRating(all,{region:libraryRegion,version:constantVersion,limit:Infinity,statsIndex:insightStatsIndex,excludeInTable:true}).map(r=>({...r,goalKind:'rating'}));
  const opItems=recommendOP(all,{limit:Infinity,minConst:opAdviceMinConst(all),maxConst:16,statsIndex:insightStatsIndex}).map(r=>({...r,goalKind:'op'}));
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
 const needsLampTag=!isRating&&lampTarget&&lampTarget!==lampNow&&(lampOnly||r.type==='score-lamp');
 const gain=isRating?'+'+adviceGainText(Number.isFinite(r.singleGain)?r.singleGain:r.gain*(r.legacy?30:50)):'+'+opFixed(r.gain,3);
 const tag=isRating?(r.inTable?'':'<i class="home-goal-tag">入榜 '+(r.group==='N20'?'N20':'B30')+'</i>'):(needsLampTag?'<i class="home-goal-tag" data-lamp="'+(lampTarget==='FC'?'fc':'aj')+'">补 '+lampTarget+'</i>':'');
 const nowHtml=played?`<span class="home-goal-now"><b>${homeScoreText(r.score)}</b><small>${homeRankLabel(r.score)}${lampNow?' '+lampNow:''}</small></span>`:'<span class="home-goal-now is-unplayed">未游玩</span>';
 const targetHtml=`<span class="home-goal-target"><b>${homeScoreText(target)}</b><small>${homeRankLabel(target)}${lampTarget&&lampTarget!==lampNow?' '+lampTarget:''}</small></span>`;
 const gap=played&&target>r.score?`<span class="home-goal-gap">差 ${homeScoreText(target-r.score)}</span>`:'';
 const constant=Number.isFinite(r.constant)?` · ${Number(r.constant).toFixed(1)}`:'';
 return `<button class="home-goal" data-home-chart="${key(r)}" data-goal-kind="${r.goalKind}" type="button"><img class="home-goal-jacket jacket" data-src="/jacket/${r.jacket||r.id}?v=90" width="48" height="48" alt="" decoding="async"><span class="home-goal-title"${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(r.title):''}>${esc(r.title)}</span><span class="home-goal-meta"><i class="goal-diff-tag diff-${r.level_index}">${shortDiff} ${esc(r.level)}${constant}</i>${tag}</span><span class="home-goal-scores">${nowHtml}<span class="home-goal-arrow" aria-hidden="true">→</span>${targetHtml}${gap}</span><strong class="home-goal-gain"><small>${isRating?'单谱 RT':'OP'}</small>${gain}</strong></button>`;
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
 const selected=homeTitleGoalId(),regional=plateRegionBase()!=='cn';
 if(selected!=null&&regional&&!versionProgressSource()){
  ensureVersionProgressSource();
  return `<aside class="home-title-goal is-empty"><p class="home-title-hint" role="status">${versionCatalogError?'称号曲库暂时无法读取':'正在读取称号进度…'}</p></aside>`;
 }
 const chosen=selected==null?null:activeVersionTrophies().find(t=>Number(t.id)===selected);
 if(!chosen||(chosen.region&&chosen.region!==plateRegionBase()))return `<aside class="home-title-goal is-empty"><p class="home-title-hint"><span>未设置称号目标</span><button class="home-title-more" type="button" data-home-title-open="">去「收藏品进度」设置</button></p></aside>`;
 const head=`<div class="home-title-head"><span>称号目标</span><button class="home-title-more" type="button" data-home-title-open="${chosen.id}">更换</button></div>`;
 const goal={t:chosen,p:regional?versionAchievement(chosen):titleAchievement(chosen,all)};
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
 tools.insertAdjacentHTML('beforeend','<div class="insight-record-tools" id="evolutionRecordTools"><label class="metric-switch">卡片显示 <select id="cardMetric"><option value="rating">Rating</option><option value="op">OVER POWER</option><option value="op_value">OP 数值</option></select></label><details class="insight-tool-menu"><summary>工具箱</summary><div><button type="button" class="tool-menu-item" data-tool="rating">推 Rating</button><button type="button" class="tool-menu-item" data-tool="op">补 OP</button><button type="button" class="tool-menu-item" data-tool="todo">待打清单</button><button type="button" class="tool-menu-item" data-tool="sandbox">B50 模拟沙盒</button><button type="button" class="tool-menu-item" data-tool="versions">定数变化</button><button type="button" class="tool-menu-item" data-tool="draw">随机抽曲</button><button type="button" class="tool-menu-item" data-tool="export">导出分表</button><button type="button" class="tool-menu-item insight-all-tools-btn" data-tool="all-tools">全部工具…</button></div></details></div>');
 $('#cardMetric').value=cardMetric;$('#cardMetric').onchange=e=>{cardMetric=e.target.value;localStorage.setItem('chuni-card-metric',JSON.stringify(cardMetric));renderCards();};
 tools.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{const a=b.dataset.tool;b.closest('details').open=false;if(a==='op'||a==='rating')openRecommendations(a);else if(a==='todo')runHomeTool('todo');else if(a==='sandbox')runHomeTool('sandbox');else if(a==='versions')openVersionImpact().catch(toastToolError);else if(a==='draw')openRandomSet(3);else if(a==='feedback')openFeedbackDialog();else if(a==='export')openShareExport('b50');else if(a==='all-tools')openToolboxDialog(false);});
}

let feedbackActiveTab='submit';
// Wish board UI: wishes76.js.
let randomSetCount=3,randomSetDiffs=new Set(['2','3','4']),randomSetLevels=new Set(),randomSetGoal='',randomSetVersion='';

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
  const rawQ=$('#toleranceSearch').value;
  const filtered=typeof rankMusicSearch104==='function'?rankMusicSearch104(all,rawQ,{limit:100,tieBreak:(a,b)=>b.level_index-a.level_index||(b.constant||0)-(a.constant||0)}):all.filter(r=>!normalizedAliasText(rawQ)||searchMatch(r,rawQ)).sort((a,b)=>b.level_index-a.level_index||b.constant-a.constant).slice(0,100);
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
  const matched=typeof rankMusicSearch104==='function'
   ?rankMusicSearch104(all,raw,{limit:35,tieBreak:(a,b)=>(b.level_index-a.level_index)||((b.constant||0)-(a.constant||0))})
   :all.filter(r=>searchMatch(r,raw)).sort((a,b)=>(b.level_index-a.level_index)||((b.constant||0)-(a.constant||0))).slice(0,35);
  if(!matched.length){
   results.innerHTML='<div class="calc-song-empty139">未找到匹配乐曲（支持曲名、曲师、谱师、别名与拼音）</div>';
   results.classList.add('open');
   return;
  }
  results.innerHTML=matched.map(r=>{
   const al=aliasIndex.get(Number(r.id))||[];
   const chip=typeof bestMatchedAlias173==='function'?bestMatchedAlias173(al,raw,pinyinData[r.id]):(al[0]||'');
   return `<div class="calc-song-item" data-chart-key="${key(r)}" tabindex="0" role="button"><div><b${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(r.title):''}>${esc(r.title)}</b> <span class="calc-diff-tag139 diff-${r.level_index}">[${DIFF[r.level_index]} ${r.level}]</span>${chip?` <em class="calc-alias-pill173">${esc(chip)}</em>`:''}</div><span>定数 ${r.constant?.toFixed(1)??'—'} · ${r.score!=null?r.score.toLocaleString()+' '+(RANKS.find(x=>r.score>=x[1])?.[2]||''):'未游玩'}</span></div>`;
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
     if($('#calcScore'))$('#calcScore').value=r.score!=null?r.score:1007500;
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
 const sort=$('#sortSelect');if(sort&&!sort.dataset.evolutionSort){sort.dataset.evolutionSort='1';const prior=sort.onchange;sort.insertAdjacentHTML('beforeend','<option value="sample_sssp">chunirec SSS+ 率</option><option value="sample_aj">chunirec AJ 率</option>');sort.onchange=e=>{if(sort.value.startsWith('sample_'))ensureInsightStats().then(()=>render()).catch(()=>toast('公开样本暂不可用'));if(sort.value==='op'||sort.value==='op_value'){cardMetric=sort.value;localStorage.setItem('chuni-card-metric',JSON.stringify(cardMetric));}prior?.call(sort,e);if($('#cardMetric'))$('#cardMetric').value=cardMetric;renderEvolutionCardMetrics();};}
 if($('#bindBtn')){$('#bindBtn').textContent='数据源';$('#bindBtn').onclick=()=>{if(siteUser){renderAccountCenter();show('siteAccountDialog');}else show('bindDialog');};}
 if($('#globalSync'))$('#globalSync').hidden=!siteUser;
 if(tab==='calculator'&&!$('#toleranceToolButton'))$('#calculatorPage').insertAdjacentHTML('beforeend','<div class="insight-actions"><button class="btn" id="toleranceToolButton">谱面物量与容错</button><button class="btn" id="calculatorAdvice">补 OP</button><button class="btn" id="calculatorImpact">定数变化</button></div>');
 if($('#toleranceToolButton')){$('#toleranceToolButton').onclick=openTolerancePicker;$('#calculatorAdvice').onclick=()=>openRecommendations('op');$('#calculatorImpact').onclick=()=>openVersionImpact().catch(toastToolError);}
 const actOn=activityEconomyOn();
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
 if(actOn&&tabsNav&&!$('#activityTabBtn')){
  const b=document.createElement('button');b.type='button';b.className='tab';b.dataset.tab='activity';b.id='activityTabBtn';b.textContent='活动与商店';b.onclick=()=>goto('activity');tabsNav.append(b);
 }else if(!actOn){$('#activityTabBtn')?.remove();}
 if(actOn&&session79?.devEconomy?.equipped&&Object.values(session79.devEconomy.equipped).some(Boolean))globalThis.ensureCollectiblesFxCss198?.();
 if($('#siteFeedbackBtn')&&!$('#siteFeedbackBtn').dataset.bound){$('#siteFeedbackBtn').dataset.bound='1';$('#siteFeedbackBtn').onclick=openFeedbackDialog;}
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
renderRankingList=function(){evolutionRankingBase();const field=$('#sortSelect').value;if(recordsView==='all'&&field.startsWith('sample_')){const metric=field.slice(7);const cmp=(a,b)=>compareSortValues(sampleChartRates(findChunirecChart(insightStatsIndex,a))?.[metric],sampleChartRates(findChunirecChart(insightStatsIndex,b))?.[metric],scoreSortDirection);if(typeof sortRowsWithSearch104==='function')sortRowsWithSearch104(list,$('#searchInput')?.value,cmp);else list.sort(cmp);renderCards();}};
