// Sample only k unique songs; no full-pool shuffle or per-song crypto calls.
function sampleRandomSongs(groups,count){
 const k=Math.min(groups.length,Math.max(0,Math.floor(count))),random=crypto.getRandomValues(new Uint32Array(k*2)),swaps=new Map(),out=[];
 for(let i=0;i<k;i++){const j=i+Math.floor(random[i*2]/4294967296*(groups.length-i)),index=swaps.get(j)??j;swaps.set(j,swaps.get(i)??i);const charts=groups[index];out.push(charts[Math.floor(random[i*2+1]/4294967296*charts.length)]);}
 return out;
}
function snapshotRecordPredicate(){
 const min=Number($('#rankFilter').value),combo=$('#comboFilter').value,fcOnly127=Boolean($('#fullChainOnly127')?.checked),opInvOnly146=Boolean($('#opInversionOnly146')?.checked),fcSel222=typeof selected==='function'?selected('fc222'):[],fchSel222=typeof selected==='function'?selected('fch222'):[],q=$('#searchInput').value.trim().toLowerCase();
 const opInvMap146=opInvOnly146&&typeof lowerDiffHigherOPIndex146==='function'&&Array.isArray(rows)?lowerDiffHigherOPIndex146(rows):null;
 const bounds=[['minScore','score',1],['maxScore','score',-1],['minOp','pct',1],['maxOp','pct',-1]].map(([id,field,dir])=>({field,dir,value:$('#'+id).value})).filter(b=>b.value!=='');
 return r=>{
  if(min&&(r.score==null?!(RANKS.find(x=>x[0]===r.rank)?.[1]>=min):r.score<min))return false;
  if(fcSel222.length&&!fcSel222.includes(r.full_combo||'none'))return false;
  if(fchSel222.length&&!fchSel222.includes(r.full_chain||'none'))return false;
  if(combo==='fc'&&!fc(r)||combo==='fc_only'&&r.full_combo!=='fullcombo'||combo==='aj'&&!aj(r)||combo==='aj_only'&&r.full_combo!=='alljustice'||combo==='ajc'&&r.full_combo!=='alljusticecritical'||combo==='no_aj'&&aj(r)||combo==='fh'&&!isFullChain(r.full_chain)||combo==='fh_plat'&&r.full_chain!=='fullchain'||combo==='fh_gold'&&r.full_chain!=='fullchain2'||combo==='none'&&fc(r))return false;
  if(fcOnly127&&!isFullChain(r.full_chain))return false;
  if(opInvOnly146){const inv=opInvMap146?opInvMap146.get(r.id):null;if(!inv||(r.level_index!==inv.lowChart.level_index&&r.level_index!==inv.highChart.level_index))return false;}
  if(q&&!searchMatch(r,q))return false;
  return bounds.every(b=>{const v=b.field==='pct'?(r.op===null?null:100*r.op/r.maxOp):r.score;return v!==null&&b.dir*(v-Number(b.value))>=0;});
 };
}
function openRandomSet(initialCount=null){
 if(initialCount)randomSetCount=Math.max(1,Math.min(50,Number(initialCount)||3));
 const d=insightDialog('randomSetDialog','随机抽曲工具'),body=d.querySelector('.insight-body'),allVersions=catalog?.versions||CONSTANT_VERSIONS;
 d.classList.add('v105-dialog');
 let sourceStamp='',sourcePool=[],poolStamp='',groups=[],poolCount=0,inputTimer;
 const presets=[['','',['全部定数']],['13.5','13.9',['13+ (13.5~13.9)']],['14.0','14.4',['14 (14.0~14.4)']],['14.5','14.9',['14+ (14.5~14.9)']],['15.0','16.5',['15+ 高难 (15.0+)']]];
 body.innerHTML=`<div class="course-summary-bar107"><span>${esc(scopeCaption())}</span><span>候选池：<b id="randomPoolCount" role="status"></b></span></div>
 <div class="random-set-filters rnd-toolbar107">
  <div class="random-primary-controls rnd-primary-row107">
   <label class="rnd-count-label107">抽选曲数<input type="number" id="rndCount" min="1" max="50" value="${randomSetCount}"></label>
   <button type="button" class="btn small" id="toggleRndFilters">${randomFiltersOpen?'收起条件 ▴':'筛选条件 ▾'}</button>
   <button type="button" class="btn gold small" id="redrawSet">抽取乐曲</button>
  </div>
  <div class="rnd-preset-strip107" role="group" aria-label="定数快捷区间">
   ${presets.map(([lo,hi,[lbl]])=>`<button type="button" class="btn small combo-pill107 ${randomSetMinConst===lo&&randomSetMaxConst===hi?'is-active':''}" data-rnd-preset="${lo}:${hi}">${esc(lbl)}</button>`).join('')}
  </div>
  <div id="rndFiltersDrawer" class="rnd-drawer107" ${randomFiltersOpen?'':'hidden'}>
   <div class="random-range rnd-range-grid107">
    <label>最低定数<input type="number" id="rndMinConst" min="1" max="17" step="0.1" value="${randomSetMinConst}" placeholder="10.0"></label>
    <label>最高定数<input type="number" id="rndMaxConst" min="1" max="17" step="0.1" value="${randomSetMaxConst}" placeholder="16.5"></label>
   </div>
   <div class="random-checks">${DIFF.map((n,i)=>`<label><input type="checkbox" class="rnd-diff-cb" value="${i}" ${randomSetDiffs.has(String(i))?'checked':''}>${n}</label>`).join('')}<button type="button" class="btn small" id="rndDiffToggle">全选 / 清空</button></div>
   <div class="random-checks">${allVersions.map(v=>`<label><input type="checkbox" class="rnd-ver-cb" value="${v.version}" ${randomSetVersions.has(String(v.version))?'checked':''}>${esc(versionLabel(v))}</label>`).join('')}<button type="button" class="btn small" id="rndVerToggle">全选 / 清空</button></div>
   <small class="note">难度或版本清空时不限该条件；默认继承当前页面的筛选状态。</small>
  </div>
 </div>
 <div id="randomSetResults" class="insight-home-goals rnd-results-list107"></div>`;
 const syncPresetHighlight=()=>{
  body.querySelectorAll('[data-rnd-preset]').forEach(btn=>{
   const [lo,hi]=btn.dataset.rndPreset.split(':');
   btn.classList.toggle('is-active',String(randomSetMinConst)===lo&&String(randomSetMaxConst)===hi);
  });
 };
 const draw=()=>{
  if(!d.open)return;
  syncPresetHighlight();
  const activeCat=(libraryRegion!=='cn'&&(queryCatalogCache.get(libraryRegion+':'+constantVersion)||queryCatalog?.meta?.libraryRegion===libraryRegion&&queryCatalog))||(queryCatalog?.meta?.queryKey===libraryRegion+':'+constantVersion?queryCatalog:baseCatalog||catalog);
  const context=analysisContextKey()+'|'+(activeCat?.meta?.queryKey||'base');
  if(context!==sourceStamp){const f=filterState(),accept=snapshotRecordPredicate();sourcePool=analysisRows(activeCat).filter(r=>!r.opLocked&&matchesCategory(r,f)&&accept(r));sourceStamp=context;poolStamp='';}
  const min=randomSetMinConst===''?10:Number(randomSetMinConst),max=randomSetMaxConst===''?17:Number(randomSetMaxConst),stamp=JSON.stringify([min,max,[...randomSetDiffs],[...randomSetVersions]]);
  if(stamp!==poolStamp){const map=new Map();poolCount=0;for(const r of sourcePool){if(!Number.isFinite(r.constant)||r.constant<min||r.constant>max||randomSetDiffs.size&&!randomSetDiffs.has(String(r.level_index))||randomSetVersions.size&&!randomSetVersions.has(String(r.version)))continue;if(!map.has(r.id))map.set(r.id,[]);map.get(r.id).push(r);poolCount++;}groups=[...map.values()];poolStamp=stamp;}
  const picked=min<=max?sampleRandomSongs(groups,randomSetCount):[];$('#randomPoolCount').textContent=`${poolCount} 谱面 / ${groups.length} 首乐曲`;
  const results=$('#randomSetResults');
  results.innerHTML=picked.map((r,i)=>{
   const fcTxt=r.full_combo==='alljusticecritical'?'AJC':r.full_combo==='alljustice'?'AJ':r.full_combo==='fullcombo'?'FC':'';
   const rkTxt=r.played&&r.score!=null?(RANKS.find(x=>r.score>=x[1])?.[2]||''):'';
   const scoreTxt=r.played&&r.score!=null?`${r.score.toLocaleString()}${rkTxt?' · '+rkTxt:''}${fcTxt?' · '+fcTxt:''}${r.rating!=null?' · RT '+fixed(r.rating):''}`:'未游玩';
   return `<article class="insight-result rnd-card107">
    <img class="jacket rnd-card-jacket107" src="/jacket/${r.jacket??r.id}" width="54" height="54" loading="lazy" decoding="async" alt="">
    <div class="rnd-card-meta107">
     <div class="rnd-card-top107">
      <small class="course-track-idx107">TRACK ${i+1}</small>
      <span class="course-diff-pill107 diff-${r.level_index}">${DIFF[r.level_index]} ${esc(r.level)} · 定数 ${r.constant.toFixed(1)}</span>
     </div>
     <b${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(r.title):''}>${esc(r.title)}</b>
     <small class="rnd-card-score107"><span${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(r.artist):''}>${esc(r.artist||'')}</span> · <span class="course-score-meta107">${esc(scoreTxt)}</span></small>
    </div>
    <div class="rnd-card-actions107">${insightRowButton(r,'详情')}</div>
   </article>`;
  }).join('')||'<p class="empty">没有符合条件的歌曲，请调整定数或筛选。</p>';
  bindInsightRows(results,picked);
 };
 body.querySelectorAll('[data-rnd-preset]').forEach(btn=>btn.onclick=()=>{
  const [lo,hi]=btn.dataset.rndPreset.split(':');
  randomSetMinConst=lo;randomSetMaxConst=hi;
  if($('#rndMinConst'))$('#rndMinConst').value=lo;
  if($('#rndMaxConst'))$('#rndMaxConst').value=hi;
  draw();
 });
 $('#toggleRndFilters').onclick=()=>{randomFiltersOpen=!randomFiltersOpen;$('#rndFiltersDrawer').hidden=!randomFiltersOpen;$('#toggleRndFilters').textContent=randomFiltersOpen?'收起条件 ▴':'筛选条件 ▾';};
 if(typeof DialogStack!=='undefined')DialogStack.registerLayer(d,()=>{if(!randomFiltersOpen)return false;randomFiltersOpen=false;const dr=$('#rndFiltersDrawer'),tg=$('#toggleRndFilters');if(dr)dr.hidden=true;if(tg)tg.textContent='筛选条件 ▾';return true;});
 $('#rndCount').onchange=e=>{randomSetCount=Math.max(1,Math.min(50,parseInt(e.target.value)||3));e.target.value=randomSetCount;draw();};
 for(const [id,set]of [['rndMinConst',v=>randomSetMinConst=v],['rndMaxConst',v=>randomSetMaxConst=v]])$('#'+id).oninput=e=>{set(e.target.value);clearTimeout(inputTimer);inputTimer=setTimeout(draw,100);};
 for(const [cls,get]of [['rnd-diff-cb',()=>randomSetDiffs],['rnd-ver-cb',()=>randomSetVersions]])body.querySelectorAll('.'+cls).forEach(cb=>cb.onchange=()=>{cb.checked?get().add(cb.value):get().delete(cb.value);draw();});
 for(const [id,cls,get,values]of [['rndDiffToggle','rnd-diff-cb',()=>randomSetDiffs,DIFF.map((_,i)=>String(i))],['rndVerToggle','rnd-ver-cb',()=>randomSetVersions,allVersions.map(v=>String(v.version))]])$('#'+id).onclick=()=>{const set=get(),clear=set.size>=values.length;set.clear();if(!clear)values.forEach(v=>set.add(v));body.querySelectorAll('.'+cls).forEach(cb=>cb.checked=set.has(cb.value));draw();};
 const onRndClose=()=>{if(d.open||(typeof DialogStack!=='undefined'&&DialogStack.isPromoting(d))){d.addEventListener('close',onRndClose,{once:true});return;}clearTimeout(inputTimer);document.removeEventListener('chuni:score-change',draw);};
 $('#redrawSet').onclick=draw;document.addEventListener('chuni:score-change',draw);d.addEventListener('close',onRndClose,{once:true});
 if(libraryRegion!=='cn'&&!queryCatalogCache.has(libraryRegion+':'+constantVersion)&&typeof fetchQueryCatalog==='function'){
  fetchQueryCatalog(libraryRegion,constantVersion).then(()=>{sourceStamp='';draw();}).catch(()=>{});
 }
 draw();
}
