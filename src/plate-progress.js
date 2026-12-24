// Lazy-loaded Collection Progress -> Plate Progress (底板进度) view.
(function(){
'use strict';
if(typeof window==='undefined')return;

let plateSubTier='silver',plateSubTierManual=false,plateStatusFilter='missing',plateDiffFilter='all',plateSortMode='gap_asc',platePage=1;
let plateCatalogPending=null,plateCatalogError='',plateProgressCache=null;

function plateProgressSource(regionBase){
 if(regionBase==='cn')return baseCatalog||catalog;
 const defVer=typeof defaultConstantVersion==='function'?defaultConstantVersion(regionBase):(regionBase==='intl'?25000:25500);
 const k=regionBase+':'+defVer;
 return queryCatalogCache.get(k)||(queryCatalog?.meta?.queryKey===k?queryCatalog:null)
  ||(regionBase==='jp'?(queryCatalogCache.get('jp:25000')||(queryCatalog?.meta?.queryKey==='jp:25000'?queryCatalog:null)):null);
}

function ensurePlateProgressSource(regionBase){
 if(regionBase==='cn'||plateProgressSource(regionBase)||plateCatalogPending||plateCatalogError)return;
 const defVer=typeof defaultConstantVersion==='function'?defaultConstantVersion(regionBase):(regionBase==='intl'?25000:25500);
 plateCatalogPending=fetchQueryCatalog(regionBase,defVer).catch(error=>{plateCatalogError=error.message;}).finally(()=>{
  plateCatalogPending=null;
  if(typeof tab==='string'&&tab==='versions'&&typeof versionSubTab120==='string'&&versionSubTab120==='plates'){
   const host=$('#versionPlateHost');
   if(host)renderPlateProgressSection(host,regionBase);
  }
 });
}

function plateProgressSnapshot(regionBase){
 const source=plateProgressSource(regionBase);if(!source)return null;
 const defVer=typeof defaultConstantVersion==='function'?defaultConstantVersion(regionBase):(regionBase==='intl'?25000:25500);
 let originalScores=[];
 if(current){
  if(isDemo(current)){
   if(regionBase==='cn')originalScores=current.demoNationalScores||current.scores||[];
   else{
    const dk=current.demoId+':'+regionBase+':'+(source.meta?.version||defVer);
    if(current._plateDemoKey!==dk){
     current._plateDemoScores=buildDemo(resolvePersonalDemoPreset(current.demoId),chartsForCatalog(source),source.meta?.version||defVer,{region:regionBase,source}).scores;
     current._plateDemoKey=dk;
    }
    originalScores=current._plateDemoScores||[];
   }
  }else{
   originalScores=current.scores||[];
  }
 }
 const scores=effectiveScores(originalScores);
 const stamp=[regionBase,current?.key||'',current?.time||0,current?.scoreRevision||0,scores.length,manualScores?.length||0,source.meta?.queryKey||source.meta?.version||''].join('|');
 if(plateProgressCache&&plateProgressCache.source===source&&plateProgressCache.stamp===stamp)return plateProgressCache;
 // Possession-board verification ignores manual OP exclusions (docs/GAME_RULES.md).
 const plateRows=rowsForCharts(chartsForCatalog(source),scores,{},source.meta?.version||defVer,source);
 const op=calculateOP(plateRows,true);
 const scope=ratingScope(regionBase,defVer);
 const rt=profileRating(plateRows,scope.version,scope.newVersions)?.value;
 const progress=evaluatePossessionBoardProgress(plateRows,op?.pct,rt,regionBase,op);
 plateProgressCache={source,stamp,regionBase,rows:plateRows,op,rating:rt,progress};
 return plateProgressCache;
}

function sortPlateEntries(entries,mode){
 const list=entries.slice();
 const scoreOf=r=>r.played&&Number.isInteger(r.score)?r.score:-1;
 const constOf=r=>Number.isFinite(r.constant)?r.constant:-1;
 if(mode==='score_asc')return list.sort((a,b)=>scoreOf(a)-scoreOf(b)||constOf(b)-constOf(a)||a.id-b.id||a.level_index-b.level_index);
 if(mode==='const_desc')return list.sort((a,b)=>constOf(b)-constOf(a)||scoreOf(a)-scoreOf(b)||a.id-b.id||a.level_index-b.level_index);
 if(mode==='const_asc')return list.sort((a,b)=>constOf(a)-constOf(b)||scoreOf(a)-scoreOf(b)||a.id-b.id||a.level_index-b.level_index);
 // Default gap_asc: closest-to-target played charts first, then unplayed by constant asc, achieved last.
 return list.sort((a,b)=>{
  if(a.achieved!==b.achieved)return a.achieved?1:-1;
  const ap=Boolean(a.played&&Number.isInteger(a.score)),bp=Boolean(b.played&&Number.isInteger(b.score));
  if(!a.achieved&&ap!==bp)return ap?-1:1;
  if(!a.achieved&&ap&&a.gap!==b.gap)return a.gap-b.gap;
  if(!a.achieved&&!ap&&constOf(a)!==constOf(b))return constOf(a)-constOf(b);
  return constOf(b)-constOf(a)||scoreOf(a)-scoreOf(b)||a.id-b.id||a.level_index-b.level_index;
 });
}

function renderPlateProgressSection(host,regionBase='cn',opts={}){
 if(!host)return;
 if(opts.resetPage)platePage=1;
 if(opts.resetError)plateCatalogError='';
 ensurePlateProgressSource(regionBase);
 const regLabel=typeof regionProfile==='function'?regionProfile(regionBase).label:(regionBase==='cn'?'国服':regionBase==='intl'?'国际服':'日服');
 if(regionBase!=='cn'&&!plateProgressSource(regionBase)){
  host.innerHTML=plateCatalogError
   ?`<p role="status">${esc(plateCatalogError)} <button id="retryPlateCatalog" type="button" class="btn small">重试</button></p>`
   :`<p class="note" role="status">正在读取${esc(regLabel)}曲库与底板条件…</p>`;
  const retry=host.querySelector('#retryPlateCatalog');
  if(retry)retry.onclick=()=>{plateCatalogError='';renderPlateProgressSection(host,regionBase);};
  return;
 }
 const snap=plateProgressSnapshot(regionBase);
 if(!snap){host.innerHTML='<p class="note">曲库数据准备中…</p>';return;}
 const p=snap.progress;
 if(!plateSubTierManual){
  const nextOrder={none:'silver',silver:'gold',gold:'platina',platina:'rainbow',rainbow:'rainbow',kiwami:'rainbow'};
  plateSubTier=nextOrder[p.earned]||'silver';
 }
 const activeTier=p.tiers.find(t=>t.id===plateSubTier)||p.tiers[0];
 const ruleTag=p.ruleKey==='mate'?`${regLabel} · MATE 规则`:`${regLabel} · MATE 之前的规则`;
 const tierReqText=t=>`${t.needPct!=null?`OP≥${t.needPct.toFixed(1)}% · `:''}全紫黑 ${t.needGrade}`;
 const pctText=p.opPct!=null?p.opPct.toFixed(2)+'%':'—';
 const rtText=p.rating!=null?p.rating.toFixed(2):'—';
 const rtGap=p.rating!=null&&!p.ratingMet?Math.max(0,activeTier.needRating-p.rating).toFixed(2):null;
 const opGapText=activeTier.needPct==null?'无需 OP% 门槛':activeTier.opPctMet?'已达成':(activeTier.opGap!=null?`差 ${opFixed(activeTier.opGap,2)} OP`:'未达成');
 const diffFiltered=activeTier.entries.filter(r=>plateDiffFilter==='all'||String(r.level_index)===plateDiffFilter);
 const statusCounts={
  missing:diffFiltered.filter(r=>!r.achieved).length,
  unplayed:diffFiltered.filter(r=>!r.played||!Number.isInteger(r.score)).length,
  all:diffFiltered.length,
  achieved:diffFiltered.filter(r=>r.achieved).length
 };
 const filtered=sortPlateEntries(diffFiltered.filter(r=>{
  if(plateStatusFilter==='missing')return !r.achieved;
  if(plateStatusFilter==='unplayed')return !r.played||!Number.isInteger(r.score);
  if(plateStatusFilter==='achieved')return r.achieved;
  return true;
 }),plateSortMode);
 const pages=Math.max(1,Math.ceil(filtered.length/16));
 platePage=Math.min(Math.max(1,platePage),pages);
 const slice=filtered.slice((platePage-1)*16,platePage*16);
 const chartPct=activeTier.total?activeTier.complete/activeTier.total*100:0;
 const sortOptions=[['gap_asc','离目标最近'],['score_asc','分数从低到高'],['const_desc','定数从高到低'],['const_asc','定数从低到高']];

 host.innerHTML=`
  <div class="plate-tier-grid" role="group" aria-label="选择底板档位">
   ${p.tiers.map(t=>{
    const sel=t.id===activeTier.id,tp=t.total?t.complete/t.total*100:0;
    return `<button type="button" class="plate-tier-card is-${t.id}${sel?' is-selected':''}${t.achieved?' is-achieved':''}" data-plate-tier="${t.id}" aria-pressed="${sel}">
     <div class="plate-tier-top"><span class="plate-tier-title"><i class="plate-tier-dot is-${t.id}" aria-hidden="true"></i>${esc(t.name)}</span><span class="plate-tier-state ${t.achieved?'is-ok':''}">${t.achieved?'✦ 已达成':'未达成'}</span></div>
     <div class="plate-tier-req">${esc(tierReqText(t))}</div>
     <div class="plate-tier-foot"><span>紫黑达标 ${t.complete}/${t.total}</span><span>${tp.toFixed(1)}%</span></div>
     <div class="mini-track" aria-hidden="true"><i style="width:${tp}%"></i></div>
    </button>`;
   }).join('')}
  </div>
  <section class="plate-detail-card is-${activeTier.id}" aria-label="${esc(activeTier.name)}进度详情">
   <div class="plate-detail-head">
    <div class="plate-detail-banner">
     <div class="board-preview plate-board-banner possession-${activeTier.id}">${boardPreviewMarkup(activeTier.id)}</div>
     <div class="plate-detail-meta">
      <div class="plate-detail-title-row">
       <h3>${esc(activeTier.name)}进度</h3>
       <span class="plate-rule-pill">${esc(ruleTag)}</span>
       <strong class="plate-verdict ${activeTier.achieved?'is-ok':''}">${activeTier.achieved?'✦ 已达成':'未达成'}</strong>
      </div>
      <p class="plate-rule-desc">要求：Rating ≥ ${activeTier.needRating.toFixed(2)}，${activeTier.needPct!=null?`OP% ≥ ${activeTier.needPct.toFixed(2)}%，`:'无 OP% 要求，'}且${esc(regLabel)}全部已解禁 MASTER / ULTIMA 谱面均达 ${esc(activeTier.needGrade)}（${activeTier.needScore.toLocaleString()}）及以上。</p>
     </div>
    </div>
   </div>
   <div class="plate-checks-grid">
    <div class="plate-check-item ${activeTier.ratingMet?'is-ok':'is-miss'}">
     <span class="plate-check-label">Rating 门槛</span>
     <b class="tabular-nums">${rtText} <small>/ ≥ ${activeTier.needRating.toFixed(2)}</small></b>
     <em>${activeTier.ratingMet?'✓ 已达成':(rtGap?`差 ${rtGap}`:'未达成')}</em>
    </div>
    <div class="plate-check-item ${activeTier.opPctMet?'is-ok':'is-miss'}">
     <span class="plate-check-label">OP% 门槛</span>
     <b class="tabular-nums">${pctText} <small>${activeTier.needPct!=null?`/ ≥ ${activeTier.needPct.toFixed(2)}%`:'· 无要求'}</small></b>
     <em>${activeTier.opPctMet?'✓ '+opGapText:esc(opGapText)}</em>
    </div>
    <div class="plate-check-item ${activeTier.chartsMet?'is-ok':'is-miss'}">
     <span class="plate-check-label">紫黑全谱 ${esc(activeTier.needGrade)}</span>
     <b class="tabular-nums">${activeTier.complete} / ${activeTier.total} <small>（MAS ${activeTier.masComplete}/${activeTier.masTotal} · ULT ${activeTier.ultComplete}/${activeTier.ultTotal}）</small></b>
     <em>${activeTier.chartsMet?'✓ 全部达标':`剩 ${activeTier.missingCount} 谱（未玩 ${activeTier.unplayedCount}）`}</em>
     <div class="mini-track" role="img" aria-label="${esc(activeTier.name)}谱面达标进度 ${activeTier.complete} / ${activeTier.total}"><i style="width:${chartPct}%"></i></div>
    </div>
   </div>
   <div class="plate-toolbar">
    <label>状态<select id="plateStatusFilter" aria-label="底板谱面状态筛选">
     <option value="missing" ${plateStatusFilter==='missing'?'selected':''}>仅未达标 (${statusCounts.missing})</option>
     <option value="unplayed" ${plateStatusFilter==='unplayed'?'selected':''}>仅未游玩 (${statusCounts.unplayed})</option>
     <option value="all" ${plateStatusFilter==='all'?'selected':''}>全部谱面 (${statusCounts.all})</option>
     <option value="achieved" ${plateStatusFilter==='achieved'?'selected':''}>已达标 (${statusCounts.achieved})</option>
    </select></label>
    <label>难度<select id="plateDiffFilter" aria-label="底板谱面难度筛选">
     <option value="all" ${plateDiffFilter==='all'?'selected':''}>全部 (MAS + ULT)</option>
     <option value="3" ${plateDiffFilter==='3'?'selected':''}>MASTER · 紫谱 (${activeTier.masTotal})</option>
     <option value="4" ${plateDiffFilter==='4'?'selected':''}>ULTIMA · 黑谱 (${activeTier.ultTotal})</option>
    </select></label>
    <label>排序<select id="plateSortMode" aria-label="底板谱面排序">
     ${sortOptions.map(([v,n])=>`<option value="${v}" ${plateSortMode===v?'selected':''}>${n}</option>`).join('')}
    </select></label>
   </div>
   <p class="title-list-summary">当前筛选 ${filtered.length} 谱 · 要求 ≥ ${esc(activeTier.needGrade)} (${activeTier.needScore.toLocaleString()}) · ${esc(regLabel)}全部可游玩紫/黑谱（不含删除曲，不受手动未解禁排除放宽）</p>
   <div class="title-song-grid">
    ${slice.map(r=>{
     const played=Boolean(r.played&&Number.isInteger(r.score));
     const scoreInfo=played?(r.achieved?r.score.toLocaleString():`${r.score.toLocaleString()} · 差 ${r.gap.toLocaleString()}`):'未游玩';
     return `<button type="button" class="title-song ${r.achieved?'song-achieved':'song-locked'}" data-plate-song="${chartKey(r)}" style="--d:${COLORS[r.level_index]}"><img class="jacket" src="/jacket/${r.jacket||r.id}?v=90" loading="lazy" decoding="async" width="54" height="54" alt=""><span><b${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(r.title):''}>${esc(r.title)}</b><small>${DIFF[r.level_index]} ${esc(r.level||'—')} · 定数 ${r.constant?.toFixed(1)??'未知'}</small><small>要求 ${esc(activeTier.needGrade)} · ${esc(scoreInfo)}</small></span><em>${r.achieved?'✦ 达成':played?'未达标':'未游玩'}</em></button>`;
    }).join('')||(plateStatusFilter==='missing'&&activeTier.missingCount===0
     ?`<p class="note">当前难度下全部谱面均已达到 ${esc(activeTier.needGrade)}（${activeTier.needScore.toLocaleString()}）要求！</p>`
     :'<p class="note">当前筛选条件下没有匹配谱面。</p>')}
   </div>
   <div class="group-pagination"><button type="button" class="btn small" id="platePrev" ${platePage===1?'disabled':''}>上一页</button><span>${platePage} / ${pages}</span><button type="button" class="btn small" id="plateNext" ${platePage===pages?'disabled':''}>下一页</button></div>
  </section>`;

 host.querySelectorAll('[data-plate-tier]').forEach(b=>b.onclick=()=>{plateSubTier=b.dataset.plateTier;plateSubTierManual=true;platePage=1;renderPlateProgressSection(host,regionBase);});
 host.querySelector('#plateStatusFilter').onchange=e=>{plateStatusFilter=e.target.value;platePage=1;renderPlateProgressSection(host,regionBase);};
 host.querySelector('#plateDiffFilter').onchange=e=>{plateDiffFilter=e.target.value;platePage=1;renderPlateProgressSection(host,regionBase);};
 host.querySelector('#plateSortMode').onchange=e=>{plateSortMode=e.target.value;platePage=1;renderPlateProgressSection(host,regionBase);};
 host.querySelector('#platePrev').onclick=()=>{platePage--;renderPlateProgressSection(host,regionBase);};
 host.querySelector('#plateNext').onclick=()=>{platePage++;renderPlateProgressSection(host,regionBase);};
 host.querySelectorAll('[data-plate-song]').forEach(b=>b.onclick=()=>{
  const k=b.dataset.plateSong;
  const r=snap.rows.find(x=>chartKey(x)===k)||rows.find(x=>chartKey(x)===k);
  if(r)detail(r);else toast('当前曲库未找到该谱面详情');
 });
}

window.renderPlateProgressSection=renderPlateProgressSection;
})();
