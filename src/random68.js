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
const RANDOM_LEVELS=['1–9','10','10+','11','11+','12','12+','13','13+','14','14+','15','15+'];
const RANDOM_DIFFS=['BAS','ADV','EXP','MAS','ULT'];
const randomLevelOf=r=>parseInt(r.level)<10?'1–9':String(r.level);
const RANDOM_GOALS={
 '':['不限',()=>true],
 fresh:['没打过',r=>!r.played],
 sss:['没到 SSS',r=>r.played&&!(r.score>=1007500)],
 sssp:['没到 SSS+',r=>r.played&&!(r.score>=1009000)],
 fc:['没 FC',r=>r.played&&!fc(r)],
 aj:['没 AJ',r=>r.played&&!aj(r)]
};
function openRandomSet(initialCount=null){
 if(initialCount)randomSetCount=Math.max(1,Math.min(50,Number(initialCount)||3));
 const d=insightDialog('randomSetDialog','随机抽曲'),body=d.querySelector('.insight-body'),versions=catalog?.versions||CONSTANT_VERSIONS;
 d.classList.add('v105-dialog');
 const option=(value,label,now)=>`<option value="${esc(value)}"${String(value)===String(now)?' selected':''}>${esc(label)}</option>`;
 const picks=(name,label,values,labels,set)=>`<fieldset class="rnd-picks rnd-picks-${name}"><legend>${label}</legend>${values.map((v,i)=>`<button type="button" class="rnd-pick${name==='diff'?' diff-'+v:''}" data-rnd-${name}="${v}" aria-pressed="${set.has(v)}"${name==='diff'?` aria-label="${DIFF[i]}"`:''}>${labels[i]}</button>`).join('')}</fieldset>`;
 body.innerHTML=`<div class="rnd-form">
  ${picks('diff','难度',RANDOM_DIFFS.map((_,i)=>String(i)),RANDOM_DIFFS,randomSetDiffs)}
  ${picks('level','等级',RANDOM_LEVELS,RANDOM_LEVELS,randomSetLevels)}
  <div class="rnd-selects">
   <label>我的成绩<select id="rndGoal">${Object.entries(RANDOM_GOALS).map(([v,[label]])=>option(v,label,randomSetGoal)).join('')}</select></label>
   <label>版本<select id="rndVersion">${option('','全部版本',randomSetVersion)}${option('new','Rating 新曲',randomSetVersion)}${option('old','Rating 旧曲',randomSetVersion)}${[...versions].reverse().map(v=>option(v.version,versionLabel(v),randomSetVersion)).join('')}</select></label>
  </div>
  <label class="rnd-page" hidden><input type="checkbox" id="rndPage" checked><span>只从「乐曲成绩」当前的筛选结果里抽</span></label>
  <div class="rnd-go">
   <select id="rndCount" aria-label="抽几首">${[...new Set([1,2,3,4,5,6,8,10,15,20,30,50,randomSetCount])].sort((a,b)=>a-b).map(n=>option(n,n+' 首',randomSetCount)).join('')}</select>
   <button type="button" class="btn gold" id="redrawSet">换一批</button>
  </div>
 </div>
 <p class="rnd-pool" id="randomPoolCount" role="status"></p>
 <div id="randomSetResults" class="course-rows"></div>`;
 let context='',all=[],page=[];
 const draw=()=>{
  if(!d.open)return;
  const activeCat=(libraryRegion!=='cn'&&(queryCatalogCache.get(libraryRegion+':'+constantVersion)||queryCatalog?.meta?.libraryRegion===libraryRegion&&queryCatalog))||(queryCatalog?.meta?.queryKey===libraryRegion+':'+constantVersion?queryCatalog:baseCatalog||catalog);
  const now=analysisContextKey()+'|'+(activeCat?.meta?.queryKey||'base');
  if(now!==context){
   context=now;all=analysisRows(activeCat).filter(r=>!r.opLocked&&r.level_index<5&&Number.isFinite(r.constant));
   const f=filterState(),accept=snapshotRecordPredicate();page=all.filter(r=>matchesCategory(r,f)&&accept(r));
   body.querySelector('.rnd-page').hidden=page.length===all.length;
  }
  const newVersions=ratingScope(libraryRegion,constantVersion).newVersions.map(String),isNew=r=>newVersions.includes(String(typeof ratingPoolVersion127==='function'?ratingPoolVersion127(r):(r.chartVersion??r.version)));
  const inVersion=!randomSetVersion?()=>true:randomSetVersion==='new'?isNew:randomSetVersion==='old'?r=>!isNew(r):r=>String(r.songVersion??r.version)===randomSetVersion;
  const inGoal=RANDOM_GOALS[randomSetGoal][1],groups=new Map();
  for(const r of $('#rndPage').checked?page:all){
   if(randomSetDiffs.size&&!randomSetDiffs.has(String(r.level_index))||randomSetLevels.size&&!randomSetLevels.has(randomLevelOf(r))||!inVersion(r)||!inGoal(r))continue;
   if(!groups.has(r.id))groups.set(r.id,[]);groups.get(r.id).push(r);
  }
  const picked=sampleRandomSongs([...groups.values()],randomSetCount),results=$('#randomSetResults');
  $('#randomPoolCount').textContent=groups.size?`${scopeCaption().split(' · ')[0]} ${groups.size} 首符合条件`:'';
  results.innerHTML=picked.map(r=>{
   const rank=r.played&&r.score!=null?(RANKS.find(x=>r.score>=x[1])?.[2]||''):'',lamp={alljusticecritical:'AJC',alljustice:'AJ',fullcombo:'FC'}[r.full_combo]||'';
   return `<article class="course-row"><img class="course-track-jacket107" src="/jacket/${r.jacket??r.id}" width="38" height="38" loading="lazy" decoding="async" alt=""><div class="course-row-main"><b><button type="button" class="course-row-open" data-insight-chart="${key(r)}"${songTitleLangAttr200(r.title)}>${esc(r.title)}</button></b><small><span class="course-diff-pill107 diff-${r.level_index}">${DIFF[r.level_index]} ${esc(r.level)}</span><span>${r.constant.toFixed(1)}</span><span class="course-score-meta107">${r.played&&r.score!=null?[r.score.toLocaleString(),rank,lamp].filter(Boolean).join(' · '):'没打过'}</span></small></div></article>`;
  }).join('')||'<p class="empty">没有符合条件的歌，请少选几个条件。</p>';
  bindInsightRows(results,picked);
 };
 for(const [name,set] of [['diff',randomSetDiffs],['level',randomSetLevels]])body.querySelectorAll(`[data-rnd-${name}]`).forEach(b=>b.onclick=()=>{
  const v=b.getAttribute('data-rnd-'+name);set.has(v)?set.delete(v):set.add(v);b.setAttribute('aria-pressed',String(set.has(v)));draw();
 });
 $('#rndGoal').onchange=e=>{randomSetGoal=e.target.value;draw();};
 $('#rndVersion').onchange=e=>{randomSetVersion=e.target.value;draw();};
 $('#rndPage').onchange=draw;
 $('#rndCount').onchange=e=>{randomSetCount=Number(e.target.value);draw();};
 const onRndClose=()=>{if(d.open||(typeof DialogStack!=='undefined'&&DialogStack.isPromoting(d))){d.addEventListener('close',onRndClose,{once:true});return;}document.removeEventListener('chuni:score-change',draw);};
 $('#redrawSet').onclick=draw;document.addEventListener('chuni:score-change',draw);d.addEventListener('close',onRndClose,{once:true});
 if(libraryRegion!=='cn'&&!queryCatalogCache.has(libraryRegion+':'+constantVersion)&&typeof fetchQueryCatalog==='function'){
  fetchQueryCatalog(libraryRegion,constantVersion).then(()=>{context='';draw();}).catch(()=>{});
 }
 draw();
}
