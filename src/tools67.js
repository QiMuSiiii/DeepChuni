// Full-library analysis is separate from the short, positive-gain home recommendations.
const _adviceMemo67=new Map();
if(typeof document!=='undefined'&&document.addEventListener){
 document.addEventListener('chuni:score-change',()=>_adviceMemo67.clear());
}
function adviceGainText(value){return fixed(value,2);}
function adviceLevelRank127(lv){
 const m=/^(\d+)(\+)?$/.exec(String(lv||'').trim());
 return m?Number(m[1])*2+(m[2]?1:0):-1;
}
function ratingB50Summary127(allRows,region,version){
 const scope=ratingScope(region,version),selected=scope.version,fresh=scope.newVersions,legacy=scope.legacy;
 const all=insightRegularRows(allRows).filter(r=>Number.isFinite(r.chartVersion??r.version)&&(r.chartVersion??r.version)<=selected);
 const sel=bestSelection(all,null,selected,fresh);
 return {
  legacy,
  b30Count:sel.bests.length,
  b30Floor:sel.bests.length>=30?(sel.bests.at(-1)?.rating??0):0,
  n20Count:sel.new_bests.length,
  n20Floor:sel.new_bests.length>=20?(sel.new_bests.at(-1)?.rating??0):0,
  newLabel:scope.newLabel
 };
}
function ratingSongAdvice(allRows,options={}){
 const scope=ratingScope(options.region,options.version),selected=scope.version,fresh=scope.newVersions,freshSet=new Set(fresh),legacy=scope.legacy;
 const all=insightRegularRows(allRows).filter(r=>Number.isFinite(r.chartVersion??r.version)&&(r.chartVersion??r.version)<=selected);
 const positive=recommendRating(all,{...options,limit:Infinity,excludeInTable:false,perChart:Boolean(options.perChart)});
 if(options.onlyB50Eligible)return positive;
 const bySong=new Map(positive.map(r=>[String(r.id),r]));
 const selection=bestSelection(all,null,selected,fresh),groups={B30:selection.bests,N20:selection.new_bests};
 const poolMembers={B30:new Map(selection.bests.map(r=>[chartKey(r),r])),N20:new Map(selection.new_bests.map(r=>[chartKey(r),r]))};
 const b30TailFloor=selection.bests.length<30?0:(selection.bests.at(-1)?.rating??0);
 const n20TailFloor=selection.new_bests.length<20?0:(selection.new_bests.at(-1)?.rating??0);
 const denom=legacy?30:50,lazyStats=!!options.lazyStats;
 const bestRest=new Map(),fallbackRow=new Map();
 for(const r of all){
  const id=String(r.id);
  if(bySong.has(id))continue;
  const fb=fallbackRow.get(id);
  if(!fb||r.level_index>fb.level_index)fallbackRow.set(id,r);
  if(r.opLocked||!Number.isFinite(r.constant)||(r.played&&!Number.isInteger(r.score)))continue;
  const poolVer=typeof ratingPoolVersion127==='function'?ratingPoolVersion127(r):(r.chartVersion??r.version);
  const group=!legacy&&freshSet.has(poolVer)?'N20':'B30';
  const member=poolMembers[group].get(chartKey(r));
  const floor=member?.rating??(group==='N20'?n20TailFloor:b30TailFloor);
  const capScore=typeof ratingCapScore120==='function'?ratingCapScore120(selected):(selected>0&&selected<20000?1007500:1009000);
  const targetRating=rating(r.constant,capScore,selected),singleGain=ratingAdviceGain(targetRating,floor),gain=singleGain/denom;
  const cur=bestRest.get(id);
  if(!cur||gain>cur.gain||(gain===cur.gain&&((r.constant??-1)>(cur.constant??-1)||((r.constant??-1)===(cur.constant??-1)&&r.level_index>cur.level_index)))){
   bestRest.set(id,{...r,group,floor,inTable:!!member,targetScore:singleGain>1e-9?capScore:null,targetRating,gain,singleGain,legacy,stats:null,combinedRate:0,label:singleGain>1e-9?(capScore===1007500?'目标 SSS':'目标 SSS+'):'暂不能提高总 Rating',reason:r.score>=capScore?'当前单谱 Rating 已达上限':'暂未找到能提高总 Rating 的目标'});
  }
 }
 const rest=[];
 for(const [id,fb] of fallbackRow){
  if(bySong.has(id))continue;
  let item=bestRest.get(id);
  if(item){
   if(!lazyStats&&options.statsIndex)item.stats=insightStats(item,options.statsIndex);
  }else{
   const fbPoolVer=typeof ratingPoolVersion127==='function'?ratingPoolVersion127(fb):(fb.chartVersion??fb.version);
   item={...fb,gain:null,singleGain:null,targetScore:null,targetRating:null,group:!legacy&&freshSet.has(fbPoolVer)?'N20':'B30',reason:!Number.isFinite(fb.constant)?'当前版本定数未知':fb.opLocked?'谱面未解禁或已排除':'成绩分数未知',stats:(!lazyStats&&options.statsIndex)?insightStats(fb,options.statsIndex):null};
  }
  rest.push(item);
 }
 rest.sort((a,b)=>(b.gain??-1)-(a.gain??-1)||(b.constant??-1)-(a.constant??-1)||a.id-b.id);
 return [...positive,...rest];
}
async function openRecommendations(kind='op'){
 if(current?.empty){toast('请先绑定数据源或导入成绩');return;}
 const d=insightDialog('recommendDialog',kind==='rating'?'推 Rating':'补 OP'),body=d.querySelector('.insight-body');
 const DIFF_SHORT=['BAS','ADV','EXP','MAS','ULT'];
 let context=analysisContextKey(),all=analysisRows(),pageNumber=1,pageSize=20,useFilters=false,minValue=String(opAdviceMinConst(all)),maxValue='16',search='',diffSet=new Set(),levelSet=new Set(),poolFilter='all',cacheKey='',cache=[],orderKeys=new Map(),sortMode='random',sortDirection=-1;
 body.innerHTML=`<div class="advice-topbar93"><div class="advice-kind-switch"><button class="btn ${kind==='op'?'gold':''}" data-recommend-kind="op" aria-pressed="${kind==='op'}">补 OP</button><button class="btn ${kind==='rating'?'gold':''}" data-recommend-kind="rating" aria-pressed="${kind==='rating'}">推 Rating</button></div></div><div id="adviceKpiBar127" class="advice-kpi-bar127"></div><div id="adviceQuickFilters127" class="advice-quick-filters127"></div><details class="advice-options93" id="adviceOptions93"><summary><span>更多筛选与排序</span><small id="adviceSettingsHint93"></small></summary><div class="insight-controls advice-toolbar">${kind==='op'?'<div class="advice-range-inputs"><label>最低定数<input type="text" inputmode="decimal" id="adviceMinConst" value="'+minValue+'" aria-label="最低定数"></label><span>～</span><label>最高定数<input type="text" inputmode="decimal" id="adviceMaxConst" value="16" aria-label="最高定数"></label></div><label class="checkbox-row"><input type="checkbox" id="adviceUseFilters">使用当前筛选</label>':''}<label class="advice-search">搜索乐曲<input type="search" id="adviceSearch" placeholder="曲名、拼音、别名或 ID"></label><label>每页<select id="advicePageSize"><option value="20">20 首</option><option value="50">50 首</option><option value="100">100 首</option></select></label></div></details><p id="adviceStatus" role="status">正在分析…</p><div id="adviceResults"></div><nav id="advicePagination" class="tool-pagination" aria-label="建议列表分页"></nav>`;
 d.scrollTop=0;
 body.querySelector('.advice-topbar93').insertAdjacentHTML('beforeend','<button class="btn advice-reroll" id="adviceReroll" type="button">换一批</button>');
 if(typeof DialogStack!=='undefined')DialogStack.registerLayer(d,()=>{const opt=d.querySelector('#adviceOptions93');if(opt?.open){opt.open=false;return true;}return false;});
 const sortChoices=[['random','随机推荐'],['gain',kind==='rating'?'Rating 收益':'本次 OP 收益'],...(kind==='op'?[['opGap','距理论 OP']]:[]),['scoreGap','目标分差'],['constant','谱面定数'],['score','当前分数'],['title','曲名']];
 body.querySelector('.advice-toolbar').insertAdjacentHTML('beforeend','<div class="advice-order91"><label>排序<select id="adviceSort91">'+sortChoices.map(([id,label])=>'<option value="'+id+'">'+label+'</option>').join('')+'</select></label><button id="adviceDirection91" class="btn small" type="button" disabled>↓ 降序</button></div>');
 $('#adviceSort91').onchange=e=>{sortMode=e.target.value;sortDirection=['title','scoreGap'].includes(sortMode)?1:-1;cacheKey='';pageNumber=1;draw();};
 $('#adviceDirection91').onclick=()=>{sortDirection=-sortDirection;cacheKey='';pageNumber=1;draw();};
 $('#adviceReroll').onclick=()=>{orderKeys.clear();cacheKey='';pageNumber=1;draw();};
 function getBaseAdvice(minC,maxC){
  const memoKey=kind==='rating'?['rating127',context,!!insightStatsIndex].join('|'):['op',context,minC,maxC,!!insightStatsIndex,sortMode==='random'].join('|');
  let base=_adviceMemo67.get(memoKey);
  if(!base){
   if(!all.length)all=analysisRows();
   base=kind==='rating'?ratingSongAdvice(all,{region:libraryRegion,version:constantVersion,statsIndex:insightStatsIndex,lazyStats:true,onlyB50Eligible:true,perChart:true}):recommendOP(all,{limit:Infinity,minConst:minC,maxConst:maxC,statsIndex:insightStatsIndex,lazyStats:true,byLevel:sortMode==='random'});
   if(_adviceMemo67.size>8)_adviceMemo67.clear();
   _adviceMemo67.set(memoKey,base);
  }
  return base;
 }
 function rebuild(){context=analysisContextKey();all=analysisRows();cacheKey='';pageNumber=1;draw();}
 function randomFor(row){const id=chartKey(row);if(!orderKeys.has(id))orderKeys.set(id,Math.random());return orderKeys.get(id);}
 function renderKpiAndQuickFilters(base,minC,maxC){
  const kpi=$('#adviceKpiBar127'),qf=$('#adviceQuickFilters127');
  if(!kpi||!qf)return;
  const prevScrolls=[...qf.querySelectorAll('.advice-pill-group127')].map(g=>g.scrollLeft);
  if(kind==='rating'){
   const summary=ratingB50Summary127(all,libraryRegion,constantVersion);
   const b30Cnt=base.filter(r=>r.group==='B30').length,n20Cnt=base.filter(r=>r.group==='N20').length;
   kpi.innerHTML=`<div class="advice-kpi-item127"><small>${summary.legacy?'旧版 B30 末位':'B30 末位线'}</small><b>${summary.b30Floor>0?adviceGainText(summary.b30Floor):`未满 (${summary.b30Count}/30)`}</b></div>${summary.legacy?'':`<div class="advice-kpi-item127"><small>N20 末位线</small><b>${summary.n20Floor>0?adviceGainText(summary.n20Floor):`未满 (${summary.n20Count}/20)`}</b></div>`}<div class="advice-kpi-item127 is-highlight"><small>理论可入/提升 B50</small><b>${base.length.toLocaleString()} <small>张谱面</small></b></div>`;
   if(summary.legacy&&poolFilter!=='all')poolFilter='all';
   const poolPills=!summary.legacy?`<div class="advice-filter-row127"><span class="advice-filter-label127">分池</span><div class="advice-pill-group127"><button type="button" class="advice-pill127 ${poolFilter==='all'?'is-active':''}" data-advice-pool="all" aria-pressed="${poolFilter==='all'}">全部 <em>${base.length}</em></button><button type="button" class="advice-pill127 is-b30 ${poolFilter==='B30'?'is-active':''}" data-advice-pool="B30" aria-pressed="${poolFilter==='B30'}">B30 <em>${b30Cnt}</em></button><button type="button" class="advice-pill127 is-n20 ${poolFilter==='N20'?'is-active':''}" data-advice-pool="N20" aria-pressed="${poolFilter==='N20'}">N20 <em>${n20Cnt}</em></button></div></div>`:'';
   const scopedForDiff=poolFilter==='all'?base:base.filter(r=>r.group===poolFilter);
   const diffCounts=[0,1,2,3,4].map(di=>scopedForDiff.filter(r=>r.level_index===di).length);
   for(const v of [...diffSet]){if(!diffCounts[Number(v)])diffSet.delete(v);}
   const scopedForLv=diffSet.size===0?scopedForDiff:scopedForDiff.filter(r=>diffSet.has(String(r.level_index)));
   const levelMap=new Map();
   for(const r of scopedForLv){if(r.level)levelMap.set(r.level,(levelMap.get(r.level)||0)+1);}
   const levels=[...levelMap.keys()].sort((a,b)=>adviceLevelRank127(b)-adviceLevelRank127(a));
   for(const lv of [...levelSet]){if(!levelMap.has(lv))levelSet.delete(lv);}
   qf.innerHTML=`${poolPills}<div class="advice-filter-row127"><span class="advice-filter-label127">难度</span><div class="advice-pill-group127"><button type="button" class="advice-pill127 ${diffSet.size===0?'is-active':''}" data-advice-diff="all" aria-pressed="${diffSet.size===0}">全部 <em>${scopedForDiff.length}</em></button>${[0,1,2,3,4].map(di=>{const on=diffSet.has(String(di));return `<button type="button" class="advice-pill127 diff-pill-${di} ${on?'is-active':''}" data-advice-diff="${di}" aria-pressed="${on}" ${diffCounts[di]?'':'disabled'}>${DIFF_SHORT[di]} <em>${diffCounts[di]}</em></button>`;}).join('')}</div></div><div class="advice-filter-row127"><span class="advice-filter-label127">等级</span><div class="advice-pill-group127 advice-level-pills127"><button type="button" class="advice-pill127 ${levelSet.size===0?'is-active':''}" data-advice-level="all" aria-pressed="${levelSet.size===0}">全部</button>${levels.map(lv=>{const on=levelSet.has(lv);return `<button type="button" class="advice-pill127 ${on?'is-active':''}" data-advice-level="${esc(lv)}" aria-pressed="${on}">${esc(lv)} <em>${levelMap.get(lv)}</em></button>`;}).join('')}</div></div>`;
  }else{
   const scopedOp=typeof calculateOP==='function'?calculateOP(all,true):null;
   kpi.innerHTML=`<div class="advice-kpi-item127"><small>当前玩家 OP</small><b>${scopedOp&&scopedOp.max>0?opFixed(scopedOp.pct)+'%':'—'}</b></div><div class="advice-kpi-item127"><small>定数筛选范围</small><b>${minC.toFixed(1)} ～ ${maxC.toFixed(1)}</b></div><div class="advice-kpi-item127 is-highlight"><small>当前可补谱面</small><b>${base.length.toLocaleString()} <small>张谱面</small></b></div>`;
   const diffCounts=[0,1,2,3,4].map(di=>base.filter(r=>r.level_index===di).length);
   for(const v of [...diffSet]){if(!diffCounts[Number(v)])diffSet.delete(v);}
   const scopedForLv=diffSet.size===0?base:base.filter(r=>diffSet.has(String(r.level_index)));
   const levelMap=new Map();
   for(const r of scopedForLv){if(r.level)levelMap.set(r.level,(levelMap.get(r.level)||0)+1);}
   const levels=[...levelMap.keys()].sort((a,b)=>adviceLevelRank127(b)-adviceLevelRank127(a));
   for(const lv of [...levelSet]){if(!levelMap.has(lv))levelSet.delete(lv);}
   qf.innerHTML=`<div class="advice-filter-row127"><span class="advice-filter-label127">难度</span><div class="advice-pill-group127"><button type="button" class="advice-pill127 ${diffSet.size===0?'is-active':''}" data-advice-diff="all" aria-pressed="${diffSet.size===0}">全部 <em>${base.length}</em></button>${[0,1,2,3,4].map(di=>{const on=diffSet.has(String(di));return `<button type="button" class="advice-pill127 diff-pill-${di} ${on?'is-active':''}" data-advice-diff="${di}" aria-pressed="${on}" ${diffCounts[di]?'':'disabled'}>${DIFF_SHORT[di]} <em>${diffCounts[di]}</em></button>`;}).join('')}</div></div><div class="advice-filter-row127"><span class="advice-filter-label127">等级</span><div class="advice-pill-group127 advice-level-pills127"><button type="button" class="advice-pill127 ${levelSet.size===0?'is-active':''}" data-advice-level="all" aria-pressed="${levelSet.size===0}">全部</button>${levels.map(lv=>{const on=levelSet.has(lv);return `<button type="button" class="advice-pill127 ${on?'is-active':''}" data-advice-level="${esc(lv)}" aria-pressed="${on}">${esc(lv)} <em>${levelMap.get(lv)}</em></button>`;}).join('')}</div></div>`;
  }
  [...qf.querySelectorAll('.advice-pill-group127')].forEach((g,i)=>{if(prevScrolls[i])g.scrollLeft=prevScrolls[i];});
  qf.querySelectorAll('[data-advice-pool]').forEach(b=>b.onclick=()=>{poolFilter=b.dataset.advicePool;pageNumber=1;draw();});
  qf.querySelectorAll('[data-advice-diff]').forEach(b=>b.onclick=()=>{
   if(b.disabled)return;
   const v=b.dataset.adviceDiff;
   if(v==='all')diffSet.clear();
   else if(diffSet.has(v))diffSet.delete(v);
   else diffSet.add(v);
   pageNumber=1;draw();
  });
  qf.querySelectorAll('[data-advice-level]').forEach(b=>b.onclick=()=>{
   const lv=b.dataset.adviceLevel;
   if(lv==='all')levelSet.clear();
   else if(levelSet.has(lv))levelSet.delete(lv);
   else levelSet.add(lv);
   pageNumber=1;draw();
  });
 }
 function draw(){
  if(!d.open||body!==d.querySelector('.insight-body')||context!==analysisContextKey())return;
  const minC=parseAdviceConstBound(minValue,false),maxC=parseAdviceConstBound(maxValue,true),stamp=[context,minC,maxC,!!insightStatsIndex,sortMode,sortDirection].join('|');
  const base=getBaseAdvice(minC,maxC);
  if(stamp!==cacheKey){
   cache=sortMode==='random'?(kind==='rating'?randomizeRatingAdvice(base,randomFor):weightedAdviceOrder(base,opRecommendationWeight99,randomFor)):sortAdvice91(base,kind,sortMode,sortDirection);
   cacheKey=stamp;
  }
  renderKpiAndQuickFilters(base,minC,maxC);
  $('#adviceDirection91').disabled=sortMode==='random';$('#adviceDirection91').textContent=sortDirection===1?'↑ 升序':'↓ 降序';$('#adviceReroll').hidden=sortMode!=='random';
  $('#adviceSettingsHint93').textContent=[kind==='op'?'定数 '+minC.toFixed(1)+'–'+maxC.toFixed(1):'仅理论可入 B50',poolFilter!=='all'?poolFilter:'',diffSet.size?[...diffSet].map(d=>DIFF_SHORT[Number(d)]).join('+'):'',levelSet.size?'LV '+[...levelSet].join('+'):'',search?'搜索中':'',useFilters?'当前筛选':'',sortMode==='random'?'随机推荐':sortChoices.find(([id])=>id===sortMode)[1]+(sortDirection===1?'升序':'降序')].filter(Boolean).join(' · ');
  const hasFilter=diffSet.size>0||levelSet.size>0||poolFilter!=='all'||search||useFilters;
  const filterSnapshot=useFilters?filterState():null;
  const rawChosen=hasFilter?cache.filter(r=>(poolFilter==='all'||r.group===poolFilter)&&(diffSet.size===0||diffSet.has(String(r.level_index)))&&(levelSet.size===0||levelSet.has(String(r.level)))&&(!search||searchMatch(r,search))&&(!useFilters||matchesCategory(r,filterSnapshot)&&listFilter(r))):cache;
  const chosen=search&&typeof rankMusicSearch104==='function'?rankMusicSearch104(rawChosen,search,{filter:false,byTierOnly:true}):rawChosen;
  const total=Math.max(1,Math.ceil(chosen.length/pageSize));pageNumber=Math.max(1,Math.min(pageNumber,total));const visible=chosen.slice((pageNumber-1)*pageSize,pageNumber*pageSize);
  $('#adviceStatus').textContent=(sortMode==='random'?(kind==='rating'?'优先当前水平够得到、收益与目标评级达成率高的谱面。':'优先当前水平够得到、未 FC、未 AJ 或低分的谱面。'):'按'+sortChoices.find(([id])=>id===sortMode)[1]+(sortDirection===1?'升序':'降序')+'排列。')+' 共 '+chosen.length+(kind==='rating'?' 张':' 首')+' · 第\u00a0'+pageNumber+'\u00a0/\u00a0'+total+'\u00a0页'+(kind==='op'?' · 定数 '+minC.toFixed(1)+'～'+maxC.toFixed(1):'');
  $('#adviceResults').innerHTML=visible.map(r=>{
   const stats=r.stats||(r.stats=insightStats(r,insightStatsIndex)),reference99=kind==='rating'?ratingTargetReference99(r):null;
   const jacket=`<img class="advice-jacket127" src="/jacket/${r.jacket||r.id}?v=90" alt="" width="54" height="54" loading="lazy">`;
   if(kind==='rating'){
    const curScore=Number.isInteger(r.score)?r.score:null;
    const scorePct=curScore!=null&&r.targetScore?Math.max(4,Math.min(100,Math.round(((curScore-950000)/Math.max(1,r.targetScore-950000))*100))):0;
    const gapText=curScore!=null&&r.targetScore!=null?`+${(r.targetScore-curScore).toLocaleString()}`:'新入榜';
    return `<article class="insight-result advice-result advice-card127" style="--d:${COLORS[r.level_index]}">
     ${jacket}
     <div class="advice-main127">
      <div class="advice-song">
       <b${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(r.title):''} title="${esc(r.title)}">${esc(r.title)}</b>
       <div class="advice-badges127">
        <span class="advice-diff-badge127 diff-${r.level_index}">${DIFF_SHORT[r.level_index]||'MAS'} ${esc(r.level||'')}</span>
        <span class="advice-const-badge127">定数 ${r.constant?.toFixed(1)??'未知'}</span>
        <span class="advice-pool-badge127 is-${(r.group||'B30').toLowerCase()}">${esc(r.group||'B30')}</span>
        <span class="advice-state-badge127 ${r.inTable?'is-in':'is-new'}">${r.inTable?'已在榜':'可入榜'}</span>
       </div>
      </div>
      <div class="advice-progress-line127">
       <div class="advice-score-flow127"><span>${curScore==null?'未游玩':curScore.toLocaleString()}</span><i aria-hidden="true">→</i><b>${r.targetScore!=null?r.targetScore.toLocaleString():'—'}</b><em class="advice-gap-pill127">${esc(gapText)}</em></div>
       <div class="advice-meter127" aria-hidden="true"><i style="width:${scorePct}%"></i></div>
      </div>
      <div class="advice-foot127">
       <span>目标单谱 RT <b>${adviceGainText(r.targetRating)}</b></span>
       ${reference99?.rate!=null?`<span>${esc(reference99.label)} 达成率 <b>${reference99.rate.toFixed(1)}%</b></span>`:''}
       <span class="advice-sample127">${esc(sampleCaption(stats))}</span>
      </div>
     </div>
     <div class="advice-side127">
      <strong class="insight-gain">+${adviceGainText(r.singleGain)}<small>单谱 RT</small>${Number.isFinite(r.gain)?`<em class="advice-total-gain127">总 +${fixed(r.gain,4)}</em>`:''}</strong>
      <div class="advice-actions127">${insightRowButton(r)}</div>
     </div>
    </article>`;
   }
   const opPct=r.maxOp>0&&Number.isFinite(r.currentOP)?Math.max(2,Math.min(100,Math.round((r.currentOP/r.maxOp)*100))):0;
   const lampTag=!r.played?'未游玩':r.full_combo==='alljusticecritical'?'AJC':r.full_combo==='alljustice'?'AJ':r.full_combo==='fullcombo'?'FC':'未 FC';
   const lampCls=!r.played?'is-unplayed':r.full_combo==='alljustice'||r.full_combo==='alljusticecritical'?'is-aj':r.full_combo==='fullcombo'?'is-fc':'is-none';
   return `<article class="insight-result advice-result advice-card127" style="--d:${COLORS[r.level_index]}">
    ${jacket}
    <div class="advice-main127">
     <div class="advice-song">
      <b${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(r.title):''} title="${esc(r.title)}">${esc(r.title)}</b>
      <div class="advice-badges127">
       <span class="advice-diff-badge127 diff-${r.level_index}">${DIFF_SHORT[r.level_index]||'MAS'} ${esc(r.level||'')}</span>
       <span class="advice-const-badge127">定数 ${r.constant?.toFixed(1)??'未知'}</span>
       <span class="advice-lamp-badge127 ${lampCls}">${lampTag}</span>
      </div>
     </div>
     <div class="advice-progress-line127">
      <div class="advice-score-flow127"><span>当前 ${chartOPText(r.currentOP)}</span><i aria-hidden="true">/</i><b>理论 ${opFixed(r.maxOp)} OP</b><em class="advice-gap-pill127 is-op">+${opFixed(r.gain,3)} OP</em></div>
      <div class="advice-meter127 is-op" aria-hidden="true"><i style="width:${opPct}%"></i></div>
     </div>
     <div class="advice-foot127">
      <span><b>${esc(r.label)}</b></span>
      <span class="advice-sample127">${esc(sampleCaption(stats))}</span>
     </div>
    </div>
    <div class="advice-side127">
     <strong class="insight-gain">${opFixed(r.opGap,3)}<small>距理论 OP</small></strong>
     <div class="advice-actions127">${insightRowButton(r)}</div>
    </div>
   </article>`;
  }).join('')||(kind==='rating'&&!base.length?'<div class="empty"><b>当前 B50 已无理论上可继续提升的谱面</b>你的 B50 曲目均已达到当前版本定数上限。</div>':'<div class="empty"><b>没有符合条件的歌曲</b>请调整难度、等级、搜索或定数筛选条件。</div>');
  $('#advicePagination').innerHTML=`<button class="btn small" id="advicePrev" ${pageNumber===1?'disabled':''}>上一页</button><label>页码<select id="advicePageSelect" aria-label="跳转建议页码">${Array.from({length:total},(_,i)=>`<option value="${i+1}" ${i+1===pageNumber?'selected':''}>${i+1} / ${total}</option>`).join('')}</select></label><button class="btn small" id="adviceNext" ${pageNumber===total?'disabled':''}>下一页</button>`;
  const jump=n=>{pageNumber=n;draw();$('#adviceResults').scrollIntoView({block:'start'});};$('#advicePrev').onclick=()=>jump(pageNumber-1);$('#adviceNext').onclick=()=>jump(pageNumber+1);$('#advicePageSelect').onchange=e=>jump(Number(e.target.value));bindInsightRows(body,visible);
 }
 body.querySelectorAll('[data-recommend-kind]').forEach(b=>b.onclick=()=>{d.close();openRecommendations(b.dataset.recommendKind);});
 const reset=()=>{pageNumber=1;draw();};
 if($('#adviceMinConst'))$('#adviceMinConst').oninput=e=>{minValue=e.target.value;reset();};if($('#adviceMaxConst'))$('#adviceMaxConst').oninput=e=>{maxValue=e.target.value;reset();};if($('#adviceUseFilters'))$('#adviceUseFilters').onchange=e=>{useFilters=e.target.checked;reset();};
 $('#adviceSearch').oninput=e=>{search=e.target.value.trim();reset();};$('#advicePageSize').onchange=e=>{pageSize=Number(e.target.value);reset();};
 const onScoreChange=()=>{_adviceMemo67.clear();rebuild();};
 const onRecClose=()=>{if(d.open||(typeof DialogStack!=='undefined'&&DialogStack.isPromoting(d))){d.addEventListener('close',onRecClose,{once:true});return;}document.removeEventListener('chuni:score-change',onScoreChange);};
 document.addEventListener('chuni:score-change',onScoreChange);d.addEventListener('close',onRecClose,{once:true});
 const hadStats=!!insightStatsIndex;
 const warmMemoKey=kind==='rating'?['rating127',context,hadStats].join('|'):['op',context,parseAdviceConstBound(minValue,false),16,hadStats,true].join('|');
 if(_adviceMemo67.has(warmMemoKey)){
  rebuild();
 }else{
  requestAnimationFrame(()=>{if(d.open&&body===d.querySelector('.insight-body'))rebuild();});
 }
 try{await ensureInsightStats();if(!hadStats&&insightStatsIndex&&d.open&&body===d.querySelector('.insight-body')){cacheKey='';draw();}}catch{if(d.open&&body===d.querySelector('.insight-body'))$('#adviceStatus').textContent+=' · 公开样本暂不可用';}
}
globalThis.__openCnUploadGuideDialog197=function openCnUploadGuideDialog197(){
 let dlg=document.getElementById('cnUploadGuideDialog197');
 if(!dlg){
  dlg=document.createElement('dialog');
  dlg.id='cnUploadGuideDialog197';
  dlg.className='onboard197-dialog';
  dlg.setAttribute('aria-labelledby','cnUploadGuideTitle197');
  dlg.innerHTML=`
   <form method="dialog" class="dialoghead">
    <h2 id="cnUploadGuideTitle197">国服首次传分说明</h2>
    <button type="submit" class="textbtn" value="close" aria-label="关闭指引">关闭</button>
   </form>
   <p class="onboard197-dialog-lead">第一次查中二节奏国服成绩，需要先在落雪或水鱼完成一次传分，之后可同步到本站。登录本站后也可在「绑定数据源」中使用 DeepChuni 微信直连，无需第三方查分器。</p>
   <ol class="onboard197-steps">
    <li>
     <b>第 1 步 · 注册国服查分器</b>
     <p>选择 <b>落雪查分器</b>（<code>maimai.lxns.net</code>，支持完整全曲成绩与角色信息）或 <b>水鱼查分器</b>（<code>diving-fish.com</code>），注册并登录账号。</p>
    </li>
    <li>
     <b>第 2 步 · 微信端同步一次机厅成绩</b>
     <p>在查分器教程页开启本地代理或使用小程序/传分脚本，在微信「舞萌｜中二」公众号内进入中二节奏成绩页，等待自动上传完成。</p>
    </li>
    <li>
     <b>第 3 步 · 回到 DeepChuni 查看 B50 与全曲 OP</b>
     <p>传分后，可在主页「预览 B50」输入水鱼用户名或落雪好友码试看；登录本站并授权落雪或水鱼后，可保存成长曲线并使用 QQ 机器人查分。</p>
    </li>
   </ol>
   <div class="onboard197-dialog-actions">
    <button type="button" class="btn gold" id="guideGoLogin197">前往登录 / 一键授权</button>
    <button type="button" class="btn" id="guideGoPreview197">我已传分，预览 B50</button>
   </div>`;
  dlg.addEventListener('close',()=>{dlg.returnValue='';});
  dlg.querySelector('#guideGoLogin197')?.addEventListener('click',()=>{
   if(typeof renderAccountCenter==='function')renderAccountCenter();
   show('siteAccountDialog');
  });
  dlg.querySelector('#guideGoPreview197')?.addEventListener('click',()=>{
   dlg.close('preview');
   try{localStorage.removeItem('chuni-onboard197-dismissed');}catch{}
   if(tab==='profile')renderHome();
   setTimeout(()=>document.getElementById('previewQuery197')?.focus(),40);
  });
  document.body.append(dlg);
 }
 if(typeof DialogStack!=='undefined')DialogStack.open(dlg);else if(!dlg.open)dlg.showModal();
};
function toleranceMarkup(r){
 const data=chartTolerance(r);
 if(!data.available)return '<p>暂无物量资料，无法计算容错。</p>';
 return '<p>总物量 '+data.notes+' · 除所列失误外，其余音符均为最高判定。</p><div class="table-scroll"><table><thead><tr><th>目标</th><th>最多赤 J</th><th>最多 Attack</th><th>最多 Miss</th></tr></thead><tbody>'+data.targets.map(t=>'<tr><th>'+Number(t.target).toLocaleString()+'</th><td>'+t.maxJustice+'</td><td>'+t.maxAttack+'</td><td>'+t.maxMiss+'</td></tr>').join('')+'</tbody></table></div><p>单个赤 J 损失约 '+fixed(data.lossOf.justice,3)+' 分；Attack 约 '+fixed(data.lossOf.attack,3)+' 分；Miss 约 '+fixed(data.lossOf.miss,3)+' 分。</p>'+(data.breakdownComplete?'<div class="insight-note-types">'+data.breakdown.map(x=>'<span>'+x.type.toUpperCase()+' <b>'+x.count+'</b></span>').join('')+'</div>':'<p>此定数版本没有完整键型明细。</p>');
}
globalThis.__openTolerancePickerImpl=async function openTolerancePickerImpl(initial=null){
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
};
