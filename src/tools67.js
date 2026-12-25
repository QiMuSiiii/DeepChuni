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
 if(!requireScores())return;
 const d=insightDialog('recommendDialog',kind==='rating'?'推 Rating':'补 OP'),body=d.querySelector('.insight-body');
 const rating=kind==='rating';
 let context=analysisContextKey(),all=analysisRows(),pageNumber=1,pageSize=20,useFilters=false,minValue=String(opAdviceMinConst(all)),maxValue='16',search='',diff='',level='',pool='',cacheKey='',cache=[],orderKeys=new Map(),sortMode='random',sortDirection=-1;
 body.innerHTML=`<div class="advice-top"><div class="ui-seg" role="group" aria-label="推荐目标"><button type="button" data-recommend-kind="op" aria-pressed="${!rating}">补 OP</button><button type="button" data-recommend-kind="rating" aria-pressed="${rating}">推 Rating</button></div><button class="btn" id="adviceReroll" type="button">换一批</button></div>
  <div class="advice-bar"><div class="advice-filters"><select id="adviceLevel" aria-label="等级"></select><select id="adviceDiff" aria-label="难度"></select>${rating?'<select id="advicePool" aria-label="分表"></select>':''}</div>
  <details class="advice-more" id="adviceOptions93"><summary aria-label="更多筛选与排序">更多</summary><div>
   <label class="advice-search">搜索乐曲<input type="search" id="adviceSearch" placeholder="曲名、拼音、别名或 ID"></label>
   ${rating?'':`<label>最低定数<input type="text" inputmode="decimal" id="adviceMinConst" value="${minValue}"></label><label>最高定数<input type="text" inputmode="decimal" id="adviceMaxConst" value="16"></label><label class="checkbox-row"><input type="checkbox" id="adviceUseFilters">使用「乐曲成绩」页的筛选</label>`}
   <div class="advice-order"><label>排序<select id="adviceSort91"></select></label><button id="adviceDirection91" class="btn" type="button" disabled>↓ 降序</button><label>每页<select id="advicePageSize"><option value="20">20 首</option><option value="50">50 首</option><option value="100">100 首</option></select></label></div>
  </div></details></div>
  <p id="adviceStatus" role="status">正在分析…</p><p id="adviceSettingsHint93"></p><div id="adviceResults" class="course-rows"></div><nav id="advicePagination" class="tool-pagination" aria-label="建议列表分页"></nav>`;
 d.scrollTop=0;
 if(typeof DialogStack!=='undefined')DialogStack.registerLayer(d,()=>{const opt=d.querySelector('#adviceOptions93');if(opt?.open){opt.open=false;return true;}return false;});
 const sortChoices=[['random','随机推荐'],['gain',kind==='rating'?'Rating 收益':'本次 OP 收益'],...(kind==='op'?[['opGap','距理论 OP']]:[]),['scoreGap','目标分差'],['constant','谱面定数'],['score','当前分数'],['title','曲名']];
 $('#adviceSort91').innerHTML=sortChoices.map(([id,label])=>'<option value="'+id+'">'+label+'</option>').join('');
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
 // Each choice counts what the other choices leave; one that leaves nothing is dropped.
 function paintFilters(base){
  const fits=(r,skip)=>(skip==='pool'||!pool||r.group===pool)&&(skip==='diff'||!diff||String(r.level_index)===diff)&&(skip==='level'||!level||String(r.level)===level);
  const fill=(id,skip,value,name,values,label,of)=>{
   const count=new Map();for(const r of base)if(fits(r,skip))count.set(String(of(r)),(count.get(String(of(r)))||0)+1);
   const kept=count.has(value)?value:'';
   $(id).innerHTML=`<option value="">${name}</option>`+values(count).map(v=>`<option value="${esc(v)}"${v===kept?' selected':''}>${esc(label(v))}（${count.get(v)}）</option>`).join('');
   return kept;
  };
  if(rating)pool=fill('#advicePool','pool',pool,'分表',c=>['B30','N20'].filter(v=>c.has(v)),v=>v,r=>r.group);
  diff=fill('#adviceDiff','diff',diff,'难度',c=>['0','1','2','3','4'].filter(v=>c.has(v)),v=>DIFF[v],r=>r.level_index);
  level=fill('#adviceLevel','level',level,'等级',c=>[...c.keys()].sort((a,b)=>adviceLevelRank127(b)-adviceLevelRank127(a)),v=>v,r=>r.level);
 }
 function adviceScope(){
  if(!rating){const op=calculateOP(all,true);return op.max>0?` · 玩家 OP ${opFixed(op.pct)}%`:'';}
  const s=ratingB50Summary127(all,libraryRegion,constantVersion),floor=(name,value,count,size)=>` · ${name} ${count<size?`${count}/${size} 首`:`末位 ${adviceGainText(value)}`}`;
  $('#advicePool').hidden=s.legacy;
  return floor('B30',s.b30Floor,s.b30Count,30)+(s.legacy?'':floor('N20',s.n20Floor,s.n20Count,20));
 }
 // 待打 aims at what the row suggests, not at the usual next rank. A row that asks for a score and AJ is kept by its score:
 // a lamp target would count as done at any score.
 const TODO_LAMP={fullcombo:'fc',alljustice:'aj',alljusticecritical:'ajc'};
 const todoTarget=r=>!rating&&TODO_LAMP[r.targetLamp]&&r.targetLamp!==r.full_combo&&(r.type==='lamp'||r.targetLamp==='alljusticecritical')?{targetType:TODO_LAMP[r.targetLamp],targetValue:{fullcombo:975000,alljustice:1000000,alljusticecritical:1010000}[r.targetLamp]}:{targetType:'score',targetValue:r.targetScore};
 function rowHTML(r){
  const k=chartKey(r),stats=r.stats||(r.stats=insightStats(r,insightStatsIndex)),lamp=x=>HOME_LAMP_LABEL[x]?' '+HOME_LAMP_LABEL[x]:'';
  const played=r.played&&Number.isInteger(r.score),lampTarget=rating||r.targetLamp===r.full_combo?'':lamp(r.targetLamp),gap=played?r.targetScore-r.score:0;
  const reach=rating?ratingTargetReference99(r):null,byGap=sortMode==='opGap',added=Boolean(window.DeepChuni105?.isInTodo(r.id,r.level_index));
  return `<article class="course-row advice-row"><img class="course-track-jacket107" src="/jacket/${r.jacket||r.id}?v=90" alt="" width="38" height="38" loading="lazy" decoding="async">
   <div class="course-row-main"><b><button type="button" class="course-row-open" data-insight-chart="${k}"${songTitleLangAttr200(r.title)}>${esc(r.title)}</button></b>
    <small><span class="course-diff-pill107 diff-${r.level_index}">${DIFF[r.level_index]} ${esc(r.level||'')}${Number.isFinite(r.constant)?' · '+r.constant.toFixed(1):''}</span>${reach?.rate!=null?`<span title="打过这张谱面的玩家里，达到 ${reach.label} 的比例">${reach.label} 达成率 ${Math.round(reach.rate)}%</span>`:''}</small>
    <small class="advice-score">${played?`${r.score.toLocaleString()}${lamp(r.full_combo)}`:'未打过'} → <b>${gap===0&&played?'':r.targetScore.toLocaleString()}${lampTarget}</b>${gap>0?`<span>差 ${gap.toLocaleString()}</span>`:''}</small></div>
   <div class="advice-end"><strong>${rating?'+'+adviceGainText(r.singleGain):byGap?opFixed(r.opGap,3):'+'+opFixed(r.gain,3)}<small>${rating?'RT':byGap?'距理论':'OP'}</small></strong><button type="button" class="btn small todo-btn105 course-row-todo${added?' is-added':''}" data-quick-todo105="${k}" aria-pressed="${added}">${added?'已待打':'+ 待打'}</button></div></article>`;
 }
 function draw(){
  if(!d.open||body!==d.querySelector('.insight-body')||context!==analysisContextKey())return;
  const minC=parseAdviceConstBound(minValue,false),maxC=parseAdviceConstBound(maxValue,true),stamp=[context,minC,maxC,!!insightStatsIndex,sortMode,sortDirection].join('|');
  const base=getBaseAdvice(minC,maxC);
  if(stamp!==cacheKey){
   cache=sortMode==='random'?(kind==='rating'?randomizeRatingAdvice(base,randomFor):weightedAdviceOrder(base,opRecommendationWeight99,randomFor)):sortAdvice91(base,kind,sortMode,sortDirection);
   cacheKey=stamp;
  }
  paintFilters(base);choiceFilters(d.querySelector('.advice-filters'));
  $('#adviceDirection91').disabled=sortMode==='random';$('#adviceDirection91').textContent=sortDirection===1?'↑ 升序':'↓ 降序';$('#adviceReroll').hidden=sortMode!=='random';
  $('#adviceSettingsHint93').textContent=[sortMode==='random'?'':sortChoices.find(([id])=>id===sortMode)[1]+(sortDirection===1?'升序':'降序'),!rating&&(minC!==opAdviceMinConst(all)||maxC!==16)?`定数 ${minC.toFixed(1)}–${maxC.toFixed(1)}`:'',search?'搜索中':'',useFilters?'乐曲成绩页筛选':''].filter(Boolean).join(' · ');
  const hasFilter=diff||level||pool||search||useFilters;
  const filterSnapshot=useFilters?filterState():null;
  const rawChosen=hasFilter?cache.filter(r=>(!pool||r.group===pool)&&(!diff||String(r.level_index)===diff)&&(!level||String(r.level)===level)&&(!search||searchMatch(r,search))&&(!useFilters||matchesCategory(r,filterSnapshot)&&listFilter(r))):cache;
  const chosen=search&&typeof rankMusicSearch104==='function'?rankMusicSearch104(rawChosen,search,{filter:false,byTierOnly:true}):rawChosen;
  const total=Math.max(1,Math.ceil(chosen.length/pageSize));pageNumber=Math.max(1,Math.min(pageNumber,total));const visible=chosen.slice((pageNumber-1)*pageSize,pageNumber*pageSize);
  $('#adviceStatus').textContent=chosen.length.toLocaleString()+' 张谱面'+adviceScope();
  $('#adviceResults').innerHTML=visible.map(rowHTML).join('')||(rating&&!base.length?'<div class="empty"><b>B50 已经推满</b>榜上每首歌都到了当前版本的 Rating 上限。</div>':'<div class="empty"><b>没有符合条件的谱面</b>换个等级、难度或搜索词试试。</div>');
  $('#adviceResults').querySelectorAll('[data-quick-todo105]').forEach((b,i)=>b.onclick=()=>window.DeepChuni105.toggleTodo(visible[i],todoTarget(visible[i])));
  $('#advicePagination').innerHTML=`<button class="btn small" id="advicePrev" ${pageNumber===1?'disabled':''}>上一页</button><label>页码<select id="advicePageSelect" aria-label="跳转建议页码">${Array.from({length:total},(_,i)=>`<option value="${i+1}" ${i+1===pageNumber?'selected':''}>${i+1} / ${total}</option>`).join('')}</select></label><button class="btn small" id="adviceNext" ${pageNumber===total?'disabled':''}>下一页</button>`;
  const jump=n=>{pageNumber=n;draw();$('#adviceResults').scrollIntoView({block:'start'});};$('#advicePrev').onclick=()=>jump(pageNumber-1);$('#adviceNext').onclick=()=>jump(pageNumber+1);$('#advicePageSelect').onchange=e=>jump(Number(e.target.value));bindInsightRows(body,visible);
 }
 body.querySelectorAll('[data-recommend-kind]').forEach(b=>b.onclick=()=>{d.close();openRecommendations(b.dataset.recommendKind);});
 const reset=()=>{pageNumber=1;draw();};
 $('#adviceLevel').onchange=e=>{level=e.target.value;reset();};$('#adviceDiff').onchange=e=>{diff=e.target.value;reset();};if(rating)$('#advicePool').onchange=e=>{pool=e.target.value;reset();};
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
