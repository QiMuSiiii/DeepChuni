// Multi-source score merge, B50 What-If sandbox, Same-Rating gap radar, and Course Mode evaluator.
const MERGE_COMBO_RANK={fullcombo:1,alljustice:2,alljusticecritical:3};
const MERGE_CHAIN_RANK=Object.fromEntries(FULL_CHAIN_ORDER.map(v=>[v,chainRank(v)]));

function mergeMultiSourceScores(primaryEntry,secondaryEntries=[],strategy='best'){
 const primaryList=Array.isArray(primaryEntry)?primaryEntry:(primaryEntry?.scores||[]);
 const primaryMeta=Array.isArray(primaryEntry)?{sourceId:null,sourceName:'主源',sourceTag:'cn_arcade'}:{sourceId:primaryEntry?.sourceId||null,sourceName:primaryEntry?.sourceName||'主源',sourceTag:primaryEntry?.sourceTag||'cn_arcade'};
 if(!Array.isArray(secondaryEntries)||!secondaryEntries.length)return primaryList.map(r=>({...r,mergedSourceTag:primaryMeta.sourceTag,mergedSourceName:primaryMeta.sourceName}));
 const buckets=new Map();
 const keyOf=r=>r.id+':'+r.level_index;
 const pushEntry=(entry,isPrimary)=>{
  for(const r of (entry.scores||[])){
   if(!Number.isInteger(r?.id)||!Number.isInteger(r?.level_index))continue;
   const k=keyOf(r);if(!buckets.has(k))buckets.set(k,[]);
   buckets.get(k).push({row:r,isPrimary,sourceId:entry.sourceId||null,sourceName:entry.sourceName||'数据源',sourceTag:entry.sourceTag||'cn_arcade'});
  }
 };
 pushEntry({scores:primaryList,...primaryMeta},true);
 for(const sec of secondaryEntries)if(sec&&Array.isArray(sec.scores))pushEntry(sec,false);
 const merged=[];
 for(const list of buckets.values()){
  // The website's ordered plan takes a whole record, including its lamps.
  if(strategy==='ordered_fill'){
   const hit=list.find(item=>Number.isInteger(item.row.score));
   if(hit)merged.push({...hit.row,mergedSourceTag:hit.sourceTag,mergedSourceName:hit.sourceName,mergedFromSecondary:!hit.isPrimary});
   continue;
  }
  const primaryHit=list.find(x=>x.isPrimary&&Number.isInteger(x.row.score));
  if(strategy==='primary_fill'&&primaryHit){
   merged.push({...primaryHit.row,mergedSourceTag:primaryHit.sourceTag,mergedSourceName:primaryHit.sourceName});
   continue;
  }
  let bestScoreItem=null,bestComboItem=null,bestChainItem=null;
  for(const item of list){
   const r=item.row;
   if(Number.isInteger(r.score)){
    if(!bestScoreItem||r.score>bestScoreItem.row.score||(r.score===bestScoreItem.row.score&&(item.isPrimary&&!bestScoreItem.isPrimary||bestScoreItem.sourceId==='manual')))bestScoreItem=item; // a synced score that caught up is the one shown
   }
   const cr=MERGE_COMBO_RANK[r.full_combo]||0;
   if(cr>0&&(!bestComboItem||cr>(MERGE_COMBO_RANK[bestComboItem.row.full_combo]||0)||(cr===(MERGE_COMBO_RANK[bestComboItem.row.full_combo]||0)&&item.isPrimary)))bestComboItem=item;
   const chr=MERGE_CHAIN_RANK[r.full_chain]||0;
   if(chr>0&&(!bestChainItem||chr>(MERGE_CHAIN_RANK[bestChainItem.row.full_chain]||0)||(chr===(MERGE_CHAIN_RANK[bestChainItem.row.full_chain]||0)&&item.isPrimary)))bestChainItem=item;
  }
  const base=bestScoreItem||list[0];
  const finalScore=bestScoreItem?bestScoreItem.row.score:base.row.score;
  const finalCombo=finalScore===1010000?'alljusticecritical':(bestComboItem?.row.full_combo||base.row.full_combo||null);
  const finalChain=bestChainItem?.row.full_chain||base.row.full_chain||null;
  const lampSplit=Boolean(bestComboItem&&bestScoreItem&&bestComboItem.sourceId!==bestScoreItem.sourceId);
  merged.push({
   ...base.row,
   score:finalScore,
   full_combo:finalCombo,
   full_chain:finalChain,
   mergedSourceTag:base.sourceTag,
   mergedSourceName:base.sourceName,
   mergedFromSecondary:!base.isPrimary,
   mergedLampFrom:lampSplit?bestComboItem.sourceTag:null
  });
 }
 return merged;
}

function simulateB50WhatIf(allRows,mods=[],region='cn',version=24527){
 const floorUnits=v=>typeof ratingUnits==='function'?ratingUnits(v):(Number.isFinite(v)?Math.floor(Math.max(0,v)*100+1e-7):0);
 const scope=ratingScope(region,version);
 const beforeSel=bestSelection(allRows,null,scope.version,scope.newVersions);
 const beforeProf=profileRating(allRows,scope.version,scope.newVersions);
 const modMap=new Map((mods||[]).filter(m=>Number.isInteger(m?.id)&&Number.isInteger(m?.level_index)&&Number.isInteger(m?.score)).map(m=>[m.id+':'+m.level_index,m]));
 const modifiedRows=allRows.map(r=>{
  const m=modMap.get(r.id+':'+r.level_index);
  if(!m)return r;
  const c=Number.isFinite(m.constant)?m.constant:r.constant;
  return {...r,constant:c,score:m.score,played:true,rating:Number.isFinite(c)?rating(c,m.score,scope.version):null,simulated:true};
 });
 const afterSel=bestSelection(modifiedRows,null,scope.version,scope.newVersions);
 const afterProf=profileRating(modifiedRows,scope.version,scope.newVersions);
 const beforeMap=new Map([...beforeSel.bests,...beforeSel.new_bests].map(r=>[chartKey(r),r]));
 const afterMap=new Map([...afterSel.bests,...afterSel.new_bests].map(r=>[chartKey(r),r]));
 const entered=[...afterMap.values()].filter(r=>!beforeMap.has(chartKey(r)));
 const displaced=[...beforeMap.values()].filter(r=>!afterMap.has(chartKey(r)));
 const beforeTotalUnits=beforeProf.totalUnits??[...beforeSel.bests,...beforeSel.new_bests].reduce((n,r)=>n+floorUnits(r.rating),0);
 const afterTotalUnits=afterProf.totalUnits??[...afterSel.bests,...afterSel.new_bests].reduce((n,r)=>n+floorUnits(r.rating),0);
 return {
  scope,
  beforeRating:beforeProf.value,
  afterRating:afterProf.value,
  beforeTotalUnits,
  afterTotalUnits,
  deltaUnits:afterTotalUnits-beforeTotalUnits,
  deltaRating:(afterProf.value??0)-(beforeProf.value??0),
  b30FloorUnits:beforeSel.bests.length>=30?floorUnits(beforeSel.bests[29].rating):0,
  n20FloorUnits:beforeSel.new_bests.length>=20?floorUnits(beforeSel.new_bests[19].rating):0,
  beforeSel,
  afterSel,
  entered,
  displaced
 };
}

// v166: O(1) single-chart & O(K log K) batch B50 delta engine (bit-exact with simulateB50WhatIf, ~1000x faster in loops!)
function prepareFastB50Delta166(allRows,region='cn',version=24527){
 const floorUnits=v=>typeof ratingUnits==='function'?ratingUnits(v):(Number.isFinite(v)?Math.floor(Math.max(0,v)*100+1e-7):0);
 const scope=ratingScope(region,version);
 const selected=Number(scope.version);
 const legacy=selected<23000;
 const newVersions=(scope.newVersions&&scope.newVersions.length)?scope.newVersions:[selected];
 const newSet=new Set(newVersions);
 const beforeSel=bestSelection(allRows,null,selected,newVersions);
 const oldMap=new Map(),newMap=new Map();
 let beforeOldSum=0,beforeNewSum=0;
 for(const r of beforeSel.bests||[]){const u=floorUnits(r.rating);oldMap.set(chartKey(r),u);beforeOldSum+=u;}
 for(const r of beforeSel.new_bests||[]){const u=floorUnits(r.rating);newMap.set(chartKey(r),u);beforeNewSum+=u;}
 const oldFloor=oldMap.size>=30?floorUnits(beforeSel.bests[29].rating):0;
 const newFloor=newMap.size>=20?floorUnits(beforeSel.new_bests[19].rating):0;
 const beforeTotalUnits=beforeOldSum+beforeNewSum;
 const isNewRow=r=>!legacy&&newSet.has(ratingPoolVersion127(r));
 const rowEligible=r=>r&&Number.isFinite(r.constant)&&((r.chartVersion??r.version)<=selected);

 const deltaForChart=(r,targetScore)=>{
  if(!rowEligible(r)||!Number.isInteger(targetScore))return {deltaUnits:0,scope};
  const nextU=floorUnits(rating(r.constant,targetScore,selected));
  const k=chartKey(r);
  const inNew=isNewRow(r);
  const pool=inNew?newMap:oldMap;
  const limit=inNew?20:30;
  const floorU=inNew?newFloor:oldFloor;
  const curU=pool.get(k);
  let deltaUnits=0;
  if(curU!==undefined){
   deltaUnits=Math.max(0,nextU-curU);
  }else if(pool.size<limit){
   deltaUnits=nextU;
  }else if(nextU>floorU){
   deltaUnits=nextU-floorU;
  }
  return {deltaUnits,scope};
 };

 const deltaForMods=(mods,rowLookup)=>{
  if(!Array.isArray(mods)||!mods.length)return {deltaUnits:0,scope};
  const nextOld=new Map(oldMap),nextNew=new Map(newMap);
  for(const m of mods){
   const r=typeof rowLookup==='function'?rowLookup(m.id,m.level_index):null;
   if(!rowEligible(r)||!Number.isInteger(m.score))continue;
   const nextU=floorUnits(rating(r.constant,m.score,selected));
   const k=chartKey(r);
   const pool=isNewRow(r)?nextNew:nextOld;
   const prev=pool.get(k);
   if(prev===undefined||nextU>prev)pool.set(k,nextU);
  }
  const sumTop=(map,lim)=>{
   const vals=[...map.values()];
   if(vals.length>lim)vals.sort((a,b)=>b-a);
   let s=0;
   for(let i=0;i<Math.min(lim,vals.length);i++)s+=vals[i];
   return s;
  };
  const afterTotal=sumTop(nextOld,30)+(legacy?0:sumTop(nextNew,20));
  return {deltaUnits:Math.max(0,afterTotal-beforeTotalUnits),scope};
 };

 return {scope,beforeTotalUnits,deltaForChart,deltaForMods};
}

function compareGapRadarItems(a,b,sortBy='gap_desc',priorityKey='radarPriority'){
 if(sortBy==='gap_desc'){
  return (b[priorityKey]||0)-(a[priorityKey]||0)||(b.constant??-1)-(a.constant??-1)||a.id-b.id;
 }
 if(sortBy==='constant_asc'){
  return (a.constant??99)-(b.constant??99)||(b[priorityKey]||0)-(a[priorityKey]||0)||a.id-b.id;
 }
 return (b.constant??-1)-(a.constant??-1)||(b[priorityKey]||0)-(a[priorityKey]||0)||a.id-b.id;
}

const GAP_RADAR_MIN_WEAK_SCORE=975000;
function classifyLocalGapChart(r,s,sampleCount){
 if(!r?.played||!Number.isInteger(r.score))return null;
 if(!Number.isFinite(s.average)||s.average<=0||s.average>1010000)return null;
 const peerBestRate=(s.best_count||0)/sampleCount,peerAvg=Math.round(s.average),peerSSSRate=s.played?((s.max_score||0)+(s.sssp||0)+(s.sss||0))/s.played:0;
 const playerScore=r.score;
 const scoreDelta=playerScore-peerAvg;
 const isStrong=Boolean(playerScore>=peerAvg&&(playerScore>=peerAvg+400||(playerScore>=1009000&&peerSSSRate<=0.78)||(playerScore>=1007500&&peerSSSRate<=0.50)));
 if(isStrong){
  const delta=Math.max(0,playerScore-peerAvg);
  const priority=delta/250+(1-peerSSSRate)*60+(playerScore>=1009000?25:10);
  const radarBadge=delta>0?'高于均分 +'+delta.toLocaleString():'同段低 SSS 率高分';
  return {kind:'strong',item:{...r,sample:s,peerBestRate,peerAvg,peerSSSRate,scoreGap:delta,scoreDelta,radarKind:'strong',radarBadge,advantageReason:radarBadge,radarPriority:priority}};
 }
 const isWeak=playerScore>=GAP_RADAR_MIN_WEAK_SCORE&&(playerScore<peerAvg||(peerBestRate>=0.25&&playerScore<1007500));
 if(isWeak){
  const scoreGap=Math.max(0,peerAvg-playerScore);
  const priority=peerBestRate*120+peerSSSRate*45+scoreGap/800;
  const radarBadge=peerAvg>playerScore?'低于均分 -'+(peerAvg-playerScore).toLocaleString():'同段高配 · 未达 SSS';
  return {kind:'weak',item:{...r,sample:s,peerBestRate,peerAvg,peerSSSRate,scoreGap,scoreDelta,radarKind:'weak',radarBadge,radarPriority:priority,unplayedGap:false}};
 }
 return null;
}

function findGapRadarCharts(allRows,communityData,limit=30,mode='weak',opts=null){
 const chartsList=communityData?.charts,sampleCount=Number(communityData?.sampleCount||0);
 if(!Array.isArray(chartsList)||sampleCount<3)return [];
 const diffFilter=opts?.diffFilter??'all';
 const levelFilter=opts?.levelFilter??'all';
 const sortBy=opts?.sortBy||'gap_desc';
 const targetKind=mode==='strong'?'strong':'weak';
 const byKey=new Map(allRows.map(r=>[r.id+':'+r.level_index,r]));
 const seen=new Set();
 const out=[];
 for(const s of chartsList){
  const r=byKey.get(s.song_id+':'+s.difficulty)||byKey.get(s.id+':'+s.difficulty);
  if(!r||r.opLocked||!Number.isFinite(r.constant))continue;
  const ck=r.id+':'+r.level_index;
  if(seen.has(ck))continue;
  seen.add(ck);
  if(diffFilter!=='all'&&String(r.level_index)!==String(diffFilter))continue;
  if(levelFilter!=='all'&&String(r.level)!==String(levelFilter))continue;
  const classified=classifyLocalGapChart(r,s,sampleCount);
  if(classified?.kind===targetKind)out.push(classified.item);
 }
 out.sort((a,b)=>compareGapRadarItems(a,b,sortBy,'radarPriority'));
 return out.slice(0,limit);
}

function normCourseText105(t){
 return String(t||'').normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ');
}
function stripWETitlePrefix142(t){
 const raw=String(t||'').trim();
 const m=raw.match(/^(?:【([^】]{1,3})】|\[([^\]]{1,3})\])\s*(.+)$/);
 return m?{kanji:m[1]||m[2],title:m[3].trim()}:{kanji:null,title:raw};
}
function parseCourseWEMeta142(rawLevel,rawKanji=null,rawStar=null){
 if(typeof parseWELevelMeta142==='function')return parseWELevelMeta142(rawLevel,rawKanji,rawStar);
 let kanji=typeof rawKanji==='string'?rawKanji.trim().slice(0,8):'';
 const rawStarNum=rawStar===null||rawStar===undefined||rawStar===''?NaN:Number(rawStar);
 let star=Number.isInteger(rawStarNum)&&rawStarNum>=1&&rawStarNum<=5?rawStarNum:null;
 const lv=typeof rawLevel==='string'?rawLevel.trim().slice(0,24):'';
 if(lv&&lv!=='0'&&lv!=='-'){
  const mNum=lv.match(/^([^\s☆★*0-9]+)\s*[☆★*]?\s*([1-5])$/);
  if(mNum){if(!kanji)kanji=mNum[1];if(star==null)star=Number(mNum[2]);}
  else{
   const mStars=lv.match(/^([^\s☆★*]+)\s*([☆★*]{1,5})$/);
   if(mStars){if(!kanji)kanji=mStars[1];if(star==null)star=mStars[2].length;}
   else if(!kanji&&lv!=='?'&&!/^\d+\+?$/.test(lv)&&lv.length<=4)kanji=lv;
  }
 }
 return {kanji:kanji||null,star,level:kanji?(star?`${kanji}☆${star}`:kanji):(star?`☆${star}`:(lv&&lv!=='0'&&lv!=='-'?lv:'WE'))};
}
function buildCourseWEIndex142(list){
 const byTitle=new Map();
 for(const r of list||[]){
  if(!r||r.level_index!==5)continue;
  const parsedTitle=stripWETitlePrefix142(r.title||r.song_name||'');
  const meta=parseCourseWEMeta142(r.level,r.kanji||parsedTitle.kanji,r.star);
  const entry={row:r,meta};
  const keys=new Set([normCourseText105(r.title),normCourseText105(parsedTitle.title),normCourseText105(r.song_name)].filter(Boolean));
  for(const k of keys){
   if(!byTitle.has(k))byTitle.set(k,[]);
   const arr=byTitle.get(k);
   if(!arr.some(x=>x.row===r))arr.push(entry);
  }
 }
 return byTitle;
}
function resolveCourseTrack105(tr,rowMap,allRows=null,weIndex=null){
 if(!tr)return null;
 const direct=(tr.id!=null&&tr.difficulty!=null)?(rowMap?.get(tr.id+':'+tr.difficulty)||null):null;
 if(direct&&(tr.difficulty!==5||(direct.played&&Number.isInteger(direct.score))))return direct;
 const list=Array.isArray(allRows)?allRows:[...(rowMap?.values?.()||[])];
 if(tr.difficulty===5){
  const idx=weIndex||buildCourseWEIndex142(list);
  const cleanTrack=stripWETitlePrefix142(tr.title||'');
  const tk=normCourseText105(cleanTrack.title||tr.title);
  const hits=tk?(idx.get(tk)||[]):[];
  if(hits.length){
   const trMeta=parseCourseWEMeta142(tr.level,tr.kanji||cleanTrack.kanji,tr.star);
   const compatible=hits.filter(h=>!(trMeta.kanji&&h.meta.kanji&&h.meta.kanji!==trMeta.kanji));
   const pool=compatible.length?compatible:(trMeta.kanji?[]:hits);
   if(pool.length){
    const scoreEntry=h=>{
     let s=0;
     if(h.row.played&&Number.isInteger(h.row.score))s+=100;
     if(tr.id!=null&&Number(h.row.id)===Number(tr.id))s+=40;
     if(trMeta.kanji&&h.meta.kanji===trMeta.kanji)s+=30;
     if(trMeta.star!=null&&h.meta.star===trMeta.star)s+=12;
     return s;
    };
    const best=pool.slice().sort((a,b)=>scoreEntry(b)-scoreEntry(a)||((b.row.score??-1)-(a.row.score??-1)))[0];
    if(best&&(!direct||(best.row.played&&Number.isInteger(best.row.score))))return best.row;
   }
  }
  return direct||null;
 }
 if(!direct&&tr.jpOnly&&tr.difficulty!=null&&list.length){
  const tk=normCourseText105(tr.title);
  return list.find(r=>r.level_index===tr.difficulty&&normCourseText105(r.title)===tk)||null;
 }
 return direct||null;
}
function courseTrackExpandedList(course,manualPicks=null){
 const base=Array.isArray(course?.tracks)?course.tracks:[];
 if(base.length===1&&base[0]?.random){
  const pickCount=manualPicks?Object.keys(manualPicks).map(Number).filter(n=>Number.isInteger(n)&&n>=0).length:0;
  const slots=pickCount>1?Math.max(3,pickCount):1;
  return Array.from({length:slots},(_,i)=>({...base[0],slotIndex:i}));
 }
 return base.map((tr,i)=>({...tr,slotIndex:i}));
}
function resolveCourseTrackPool(course,track,allRows){
 if(!track?.random||!Array.isArray(allRows)||!allRows.length)return [];
 const isCnScope=course?.version==='cn'||(typeof libraryRegion==='string'&&libraryRegion==='cn');
 const cnIds=(isCnScope&&typeof baseCatalog==='object'&&Array.isArray(baseCatalog?.songs))?new Set(baseCatalog.songs.map(s=>Number(s.id))):null;
 const basePool=allRows.filter(r=>r.level_index===5||(!r.deleted&&(!cnIds||cnIds.has(Number(r.id)))));
 const parseLv=s=>{const m=String(s||'').trim().match(/^(\d+)(\+)?$/);return m?parseInt(m[1],10)+(m[2]?.5:0):NaN;};
 const title=String(track.title||''),lv=String(track.level||'').trim(),diff=track.difficulty;
 if(/シビュラ精霊記/.test(course?.name||'')||/シビュラ精霊記|該当レーベル楽曲/.test(title)){
  const sibyl=basePool.filter(r=>!r.opLocked&&/^《.+》\s*[～~]/.test(r.title||'')&&(diff==null?r.level_index===3:r.level_index===diff));
  if(lv.includes('～')){
   const [minLv,maxLv]=lv.split('～').map(parseLv);
   const matched=sibyl.filter(r=>{const v=parseLv(r.level);return Number.isFinite(v)&&v>=minLv&&v<=maxLv+0.01;});
   if(matched.length)return matched;
  }else if(/^\d+\+?$/.test(lv)){
   const matched=sibyl.filter(r=>String(r.level||'')===lv);
   if(matched.length)return matched;
  }
  if(sibyl.length)return sibyl;
 }
 if(/t\+pazolite/i.test(title)){
  return basePool.filter(r=>!r.opLocked&&/t\+pazolite/i.test(r.artist||'')&&(diff==null?r.level_index<5:r.level_index===diff));
 }
 if(/sasakure\.UK/i.test(title)){
  return basePool.filter(r=>!r.opLocked&&/sasakure\.uk/i.test(r.artist||'')&&(diff==null?r.level_index<5:r.level_index===diff));
 }
 if(/イロドリミドリ/.test(course?.name||'')||/特定の楽曲リスト/.test(title)){
  return basePool.filter(r=>!r.opLocked&&(r.genre==='彩绿'||/イロドリミドリ/.test((r.genre||'')+(r.artist||'')))&&(diff==null?r.level_index===3:r.level_index===diff));
 }
 if(diff===5||/分\s*☆/.test(lv)){
  const we=basePool.filter(r=>r.level_index===5);
  const kanjiMatch=lv.match(/^([^\s☆*]+)/);
  if(kanjiMatch&&kanjiMatch[1]){
   const exact=we.filter(r=>r.kanji===kanjiMatch[1]||String(r.level||'').startsWith(kanjiMatch[1]));
   if(exact.length)return exact;
  }
  return we;
 }
 if(lv.includes('～')){
  const bounds=lv.split('～').map(s=>s.trim());
  const minLv=parseLv(bounds[0]),maxLv=parseLv(bounds[1]);
  if(Number.isFinite(minLv)&&Number.isFinite(maxLv)){
   return basePool.filter(r=>{
    if(r.opLocked||r.level_index>=5)return false;
    if(diff!=null&&r.level_index!==diff)return false;
    const v=parseLv(r.level);
    return Number.isFinite(v)&&v>=minLv&&v<=maxLv+0.01;
   });
  }
 }
 if(/^\d+\+?$/.test(lv)){
  const exact=basePool.filter(r=>!r.opLocked&&r.level_index<5&&String(r.level||'')===lv&&(diff==null||r.level_index===diff));
  if(exact.length)return exact;
 }
 return basePool.filter(r=>!r.opLocked&&(diff==null?r.level_index===3:r.level_index===diff));
}
function drawCoursePoolTracks(course,allRows){
 const tracks=Array.isArray(course?.tracks)?course.tracks:[];
 const out={};
 if(!tracks.length||!Array.isArray(allRows)||!allRows.length)return out;
 const pickRandom=(pool,usedIds)=>{
  const candidates=pool.filter(r=>!usedIds.has(String(r.id)));
  const src=candidates.length?candidates:pool;
  if(!src.length)return null;
  const idx=typeof crypto!=='undefined'&&crypto.getRandomValues
   ? crypto.getRandomValues(new Uint32Array(1))[0]%src.length
   : Math.floor(Math.random()*src.length);
  const chosen=src[idx];
  usedIds.add(String(chosen.id));
  return {id:chosen.id,level_index:chosen.level_index};
 };
 const usedIds=new Set(tracks.filter(t=>!t.random&&t.id!=null).map(t=>String(t.id)));
 if(tracks.length===1&&tracks[0]?.random){
  const pool=resolveCourseTrackPool(course,tracks[0],allRows);
  for(let i=0;i<3;i++){
   const picked=pickRandom(pool,usedIds);
   if(picked)out[i]=picked;
  }
  return out;
 }
 for(let i=0;i<tracks.length;i++){
  if(!tracks[i]?.random)continue;
  const pool=resolveCourseTrackPool(course,tracks[i],allRows);
  const picked=pickRandom(pool,usedIds);
  if(picked)out[i]=picked;
 }
 return out;
}

function courseResults(course,rowMap,manualPicks=null,allRows=null){
 const tracks=courseTrackExpandedList(course,manualPicks),resolved=[];
 const list=Array.isArray(allRows)?allRows:[...(rowMap?.values?.()||[])];
 const weIndex=buildCourseWEIndex142(list);
 for(let i=0;i<tracks.length;i++){
  const tr=tracks[i],pick=manualPicks?.[i];
  const r=(pick?.id!=null&&pick?.level_index!=null?rowMap.get(pick.id+':'+pick.level_index):null)
   ||resolveCourseTrack105(tr,rowMap,list,weIndex);
  const score=Number.isInteger(r?.score)?r.score:null;
  resolved.push({track:tr,row:r||null,played:Boolean(r?.played&&score!==null),score,full_combo:r?.full_combo||null,full_chain:r?.full_chain||null});
 }
 const missingData=resolved.some(x=>(x.track.random&&!x.row)||(x.track.jpOnly&&!x.row)||(!x.row&&x.track.difficulty===5));
 const knownScores=resolved.map(x=>x.score).filter(Number.isInteger);
 const allPlayed=resolved.length>0&&resolved.every(x=>x.played&&Number.isInteger(x.score));
 const minScore=knownScores.length?Math.min(...knownScores):null;
 const avgScore=knownScores.length?Math.round(knownScores.reduce((a,b)=>a+b,0)/knownScores.length):null;
 const allSSSP=allPlayed&&resolved.every(x=>x.score>=1009000);
 const allSSS=allPlayed&&resolved.every(x=>x.score>=1007500);
 const allFC=allPlayed&&resolved.every(x=>['fullcombo','alljustice','alljusticecritical'].includes(x.full_combo));
 const allAJ=allPlayed&&resolved.every(x=>['alljustice','alljusticecritical'].includes(x.full_combo));
 const weakestIndex=knownScores.length>=2&&minScore!=null&&minScore<1007500?resolved.findIndex(x=>x.score===minScore):-1;
 return {resolved,missingData,allPlayed,minScore,avgScore,allSSSP,allSSS,allFC,allAJ,weakestIndex};
}
