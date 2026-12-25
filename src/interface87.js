// Keep stable top query/options fold across profile, records, and op views on mobile;
// keep desktop expanded in normal flow.
let recordSettingsOpen88=false;
const FOLD_QUERY_VIEWS88=new Set(['profile','records','op']);
function isQueryFoldView88(){
 return matchMedia('(max-width:760px)').matches&&FOLD_QUERY_VIEWS88.has(tab);
}
function restoreRecordControls88(){
 const wantFold=isQueryFoldView88(),settings=$('#recordsOptions88');
 const query=$('#constantTools'),rank=$('#rankingMode');
 if(query&&rank&&!query.contains(rank))query.append(rank.closest('label'));
 if(tab!=='records'){
  const actions=$('#recordsTools .records-actions88'),filter=$('#mobileFilterBtn');
  if(actions?.contains(filter))$('#filterPanel').before(filter);actions?.remove();
  const csv=$('#exportBtn');if(csv&&settings?.contains(csv)){csv.classList.remove('tool-menu-item');csv.classList.add('btn');($('#listHeader .listtools')||$('#listHeader')).append(csv);}
  const utility=$('#evolutionRecordTools');if(utility)utility.remove();
 }
 if(wantFold&&settings)return;
 const actions=$('#recordsTools .records-actions88'),filter=$('#mobileFilterBtn');
 if(actions?.contains(filter))$('#filterPanel').before(filter);actions?.remove();
 if(!settings)return;recordSettingsOpen88=settings.open;
 const scopeBar=$('#v105ScopeBar');
 if(query)settings.before(query);
 if(scopeBar&&query&&scopeBar.parentElement!==query)query.append(scopeBar);
 const csv=$('#exportBtn');if(csv&&settings.contains(csv)){csv.classList.remove('tool-menu-item');csv.classList.add('btn');($('#listHeader .listtools')||$('#listHeader')).append(csv);}
 const utility=$('#evolutionRecordTools');if(utility&&settings.contains(utility))utility.remove();settings.remove();
}
// Phones: search and sort share one row, and what else can be done with the list sits beside its count.
function listControls(mobile){
 const tools=$('#listHeader .listtools'),row=$('#searchRow'),sort=$('#sortSelect'),dir=$('#sortDirection'),inversions=$('#quickOpInversionBtn146');
 if(!tools||!row||mobile===row.contains(sort))return;
 if(mobile){row.append(sort,dir);tools.prepend(inversions);}else{tools.prepend(sort,dir);row.append(inversions);}
}
function recordControls87(){
 const inFoldViews=FOLD_QUERY_VIEWS88.has(tab),mobile=matchMedia('(max-width:760px)').matches;
 if(tab==='records'){
  listControls(mobile);
  const tools=$('#recordsTools');
  if(tools){
   const best=bestRecordsView();
   if(best&&!$('#exportScoreSheet87')){const b=document.createElement('button');b.id='exportScoreSheet87';b.className='btn gold';b.textContent='导出图片';b.onclick=()=>openShareExport('b50');tools.append(b);}
   const menu=$('#evolutionRecordTools .insight-tool-menu>div'),manual=$('#manualScoreButton');
   const putInToolMenu=el=>{if(!menu||!el)return;el.classList.remove('btn','manual-entry-button');el.classList.add('tool-menu-item');const anchor=menu.querySelector('.insight-all-tools-btn');if(anchor){if(el.nextElementSibling!==anchor&&(!menu.contains(el)||Array.prototype.indexOf.call(menu.children,el)>Array.prototype.indexOf.call(menu.children,anchor)))menu.insertBefore(el,anchor);}else if(!menu.contains(el))menu.append(el);};
   const restoreOutOfToolMenu=el=>{if(!el)return;el.classList.remove('tool-menu-item');el.classList.add('btn');};
   if(menu&&manual)putInToolMenu(manual);
   tools.querySelector('.b50-scope-filter')?.remove();
   const rank=$('#rankingMode')?.closest('label'),exportButton=$('#exportScoreSheet87'),isSelectionMode=best&&rankingMode==='selection';if(exportButton)exportButton.hidden=!best||isSelectionMode;
   let levelButton=$('#exportLevelSheet99');if(!levelButton){levelButton=document.createElement('button');levelButton.id='exportLevelSheet99';levelButton.type='button';levelButton.className='btn';levelButton.textContent='导出定数表';levelButton.onclick=()=>openShareExport('table');}
   let opReportBtn=$('#exportOpReportBtn151');if(!opReportBtn){opReportBtn=document.createElement('button');opReportBtn.id='exportOpReportBtn151';opReportBtn.type='button';opReportBtn.className='btn';opReportBtn.textContent='导出 OP 图';opReportBtn.title='导出我的 OP / 分类 OP 进度长图';opReportBtn.onclick=()=>openShareExport('op-report',{opMode:'overview',full:typeof playerOPSelected==='function'?!playerOPSelected():false});}
   const menuLevel=menu&&(best||mobile&&recordsView!=='all');if(menuLevel){putInToolMenu(levelButton);putInToolMenu(opReportBtn);}else{restoreOutOfToolMenu(levelButton);restoreOutOfToolMenu(opReportBtn);}
   let actions=tools.querySelector('.records-actions88');if(!actions){actions=document.createElement('div');actions.className='records-actions88';tools.append(actions);}
   const desired=[],filter=$('#mobileFilterBtn');
   if(rank){rank.className='records-scope88';rank.firstChild.textContent='分表 ';const select=rank.querySelector('select'),old=b50Selection?.bests?.length||0,fresh=b50Selection?.new_bests?.length||0,legacy=Number(constantVersion)<=22500;
    const captions={official:legacy?'全部 B30 · '+old:'全部 B50 · '+(old+fresh),new20:'NEW 20 · '+fresh,old30:'OLD 30 · '+old,mixed30:'混合 B30',mixed50:'混合 B50',selection:'候补曲 · S10'};
    for(const option of select.options){const text=captions[option.value]||option.textContent;if(option.textContent!==text)option.textContent=text;}desired.push(rank);
   }
   if(best&&typeof CONSTANT_VERSIONS_DESC!=='undefined'){
    let verWrap=$('#b50ConstantVersionWrap114');
    if(!verWrap){
     verWrap=document.createElement('label');
     verWrap.id='b50ConstantVersionWrap114';
     verWrap.className='records-ver114';
     const shortName=v=>v.version===24527?'中二2027':v.version===23026?'中二2026':v.version===22500?'LMNP':v.version===22000?'LUMINOUS':versionLabel(v);
     verWrap.innerHTML='定数 <select id="b50ConstantVersion114" aria-label="B50 定数版本">'+(typeof constantVersionOptionsHtml216==='function'?constantVersionOptionsHtml216(constantVersion,shortName):CONSTANT_VERSIONS_DESC.map(v=>`<option value="${v.version}">${esc(shortName(v))}</option>`).join(''))+'</select>';
     verWrap.querySelector('select').onchange=e=>{
      const nextVer=Number(e.target.value);
      if(!Number.isFinite(nextVer)||nextVer===Number(constantVersion))return;
      constantVersion=nextVer;
      if($('#constantVersion'))$('#constantVersion').value=String(nextVer);
      changeQueryCatalog();
     };
    }
    const verSel=verWrap.querySelector('select');
    if(verSel&&verSel.value!==String(constantVersion))verSel.value=String(constantVersion);
    desired.push(verWrap);
   }
   if(exportButton&&best&&!isSelectionMode)desired.push(exportButton);if(!menuLevel){if(mobile)$('#listHeader .listtools').append(levelButton,opReportBtn);else desired.push(levelButton,opReportBtn);}
   if(actions.contains(filter))$('#filterPanel').before(filter);
   if([...actions.children].some((el,i)=>el!==desired[i])||actions.children.length!==desired.length)actions.replaceChildren(...desired);
   actions.classList.toggle('records-grade-actions99',!menuLevel);actions.classList.toggle('is-selection-mode151',isSelectionMode);actions.classList.remove('has-filter102');
  }
 }
 if(mobile&&inFoldViews){
  const query=$('#constantTools');if(!query)return;
  let settings=$('#recordsOptions88');
  if(!settings){
   settings=document.createElement('details');
   settings.id='recordsOptions88';
   settings.open=recordSettingsOpen88;
   const summary=document.createElement('summary'),content=document.createElement('div');
   content.className='records-options-content88';
   settings.append(summary,content);
   query.before(settings);
   settings.addEventListener('toggle',()=>{recordSettingsOpen88=settings.open;});
  }
  const summary=settings.querySelector('summary'),pureTxt=typeof pureCnOnly105!=='undefined'&&pureCnOnly105?' · 仅落雪/水鱼':'';
  const rawRegionLabel88=typeof regionDisplayLabel164==='function'?regionDisplayLabel164(libraryRegion):(libraryRegion==='cn'?'国服':libraryRegion==='jp_all'?'日服+删除曲':'日服');
  const regionLabel88=String(rawRegionLabel88||'').replace(/（含删除曲）/g,'+删除曲');
  const caption='曲库 · '+regionLabel88+' · '+versionLabel(CONSTANT_VERSIONS.find(v=>v.version===constantVersion)).replace(/^中二节奏\s*/,'')+pureTxt+(queryBusy?' · 读取中':queryError?' · 读取失败':'');
  if(summary.textContent!==caption)summary.textContent=caption;
  const content=settings.querySelector('.records-options-content88');
  if(query.parentElement!==content)content.append(query);
  const scopeBar=$('#v105ScopeBar');
  if(scopeBar&&scopeBar.parentElement!==query)query.append(scopeBar);
  if(tab==='records'){
   const menu=$('#evolutionRecordTools .insight-tool-menu>div'),utility=$('#evolutionRecordTools'),csv=$('#exportBtn');
   if(utility&&utility.parentElement!==content)content.append(utility);
   if(menu&&csv){csv.classList.remove('btn');csv.classList.add('tool-menu-item');const anchor=menu.querySelector('.insight-all-tools-btn');if(anchor){if(csv.nextElementSibling!==anchor)menu.insertBefore(csv,anchor);}else if(csv.parentElement!==menu)menu.append(csv);}
  }
 }
}
const renderBefore87=render;
render=function(){restoreRecordControls88();const result=renderBefore87();recordControls87();if(typeof syncHomeChallengeBanner==='function')syncHomeChallengeBanner();return result;};
if(typeof window!=='undefined'&&typeof window.matchMedia==='function')window.matchMedia('(max-width:760px)').addEventListener('change',()=>{if(!FOLD_QUERY_VIEWS88.has(tab))return;if(tab==='records')render();else{restoreRecordControls88();recordControls87();if(typeof syncHomeChallengeBanner==='function')syncHomeChallengeBanner();}});
