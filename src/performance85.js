// v85: O(1) per-song OP/inversion lookups, zero-:has badge class sync, and IntersectionObserver animation scoping.
(function(){
 let rowSongMapCache85=new WeakMap();
 function getSongChartIndex85(allCharts){
  if(!Array.isArray(allCharts))return null;
  let index=rowSongMapCache85.get(allCharts);
  if(index)return index;
  index=new Map();
  for(let i=0;i<allCharts.length;i++){
   const chart=allCharts[i];
   if(!chart)continue;
   const sid=chart.id;
   let bucket=index.get(sid);
   if(!bucket){bucket=[];index.set(sid,bucket);}
   bucket.push(chart);
  }
  rowSongMapCache85.set(allCharts,index);
  return index;
 }

 // Preserve exact semantics & output of detectScoreInversion / isChartCountedInPlayerOP while upgrading O(N^2) to O(1).
 if(typeof detectScoreInversion==='function'){
  detectScoreInversion=function(r,allCharts){
   if(!r||!Array.isArray(allCharts))return null;
   const bucket=allCharts.length>24?getSongChartIndex85(allCharts).get(r.id)||[]:allCharts;
   let exp=null,mas=null,ult=null;
   for(let i=0;i<bucket.length;i++){
    const x=bucket[i];
    if(!x||x.id!==r.id||!isPlayerOPChart(x))continue;
    if(x.level_index===2)exp=x;
    else if(x.level_index===3)mas=x;
    else if(x.level_index===4)ult=x;
   }
   const expOP=(exp&&Number.isFinite(exp.op)&&exp.op>0)?exp.op:0;
   const masOP=(mas&&Number.isFinite(mas.op)&&mas.op>0)?mas.op:0;
   const ultOP=(ult&&Number.isFinite(ult.op)&&ult.op>0)?ult.op:0;
   if(ult&&masOP>0&&masOP>ultOP&&(r.level_index===3||r.level_index===4)){
    const masStr=opFixed(masOP,3),ultStr=ultOP>0?('黑 '+opFixed(ultOP,3)):'黑未打';
    return {type:'mas_over_ult',label:`紫超黑 · 紫 OP ${masStr} ＞ ${ultStr}`,short:`紫超黑 (紫 ${masStr} ＞ ${ultStr})`};
   }
   if(mas&&expOP>0&&expOP>masOP&&(r.level_index===2||r.level_index===3)){
    const expStr=opFixed(expOP,3),masStr=masOP>0?('紫 '+opFixed(masOP,3)):'紫未打';
    return {type:'exp_over_mas',label:`红超紫 · 红 OP ${expStr} ＞ ${masStr}`,short:`红超紫 (红 ${expStr} ＞ ${masStr})`};
   }
   if(typeof lowerDiffHigherOPInfo146==='function'){
    const genInv=lowerDiffHigherOPInfo146(r,allCharts);
    if(genInv&&(r.level_index===genInv.lowChart.level_index||r.level_index===genInv.highChart.level_index)){
     return {type:genInv.type,label:genInv.label,short:genInv.short};
    }
   }
   return null;
  };
 }

 if(typeof isChartCountedInPlayerOP==='function'){
  isChartCountedInPlayerOP=function(r,allCharts){
   if(!r||!isPlayerOPChart(r)||r.opLocked)return false;
   if(typeof getRowsDerived104==='function'&&allCharts===rows)return getRowsDerived104(allCharts).countedKeys.has(chartKey(r));
   const bucket=Array.isArray(allCharts)?(allCharts.length>24?getSongChartIndex85(allCharts).get(r.id)||[]:allCharts):[];
   const candidates=bucket.filter(x=>x?.id===r.id&&isPlayerOPChart(x)&&!x.opLocked);
   const chosen=playerOPProgressRows(candidates)[0];
   return !!chosen&&chartKey(chosen)===chartKey(r);
  };
 }

 if(typeof setRows==='function'){
  const setRowsBefore85=setRows;
  setRows=function(){
   const out=setRowsBefore85.apply(this,arguments);
   if(Array.isArray(rows)){rowSongMapCache85.delete(rows);if(typeof opDerivedCache104!=='undefined')opDerivedCache104.delete(rows);}
   return out;
  };
 }

 // Viewport Animation Controller: keep visible effects live while pausing off-screen items.
 const ANIM_SELECTORS85='.composite-folder,.categorycard,.achievement-console,.player-home,.insight-home,.ver-trophy-fx108,.gem-bar,.award-plaque';
 const reduceMotionMql85=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion:reduce)'):null;
 const observed85=new Set();
 const pendingOffscreen85=new Map();
 let suspended85=false;
 let animObserver85=null;
 let animRefreshRaf85=0;
 let animFlushRaf85=0;

 function isReducedMotion85(){
  return !!document.body?.classList.contains('lowmotion')||!!reduceMotionMql85?.matches;
 }

 function inHiddenContainer85(el){
  return !!(el&&el.closest&&el.closest('[hidden],dialog:not([open])'));
 }

 function flushViewportOffscreen85(){
  animFlushRaf85=0;
  if(suspended85||isReducedMotion85()){pendingOffscreen85.clear();return;}
  for(const [target,offscreen] of pendingOffscreen85){
   if(!target.isConnected){
    animObserver85?.unobserve(target);
    observed85.delete(target);
    continue;
   }
   if(!observed85.has(target))continue;
   if(target.classList.contains('offscreen85')!==offscreen)target.classList.toggle('offscreen85',offscreen);
  }
  pendingOffscreen85.clear();
 }

 function ensureAnimObserver85(){
  if(animObserver85||typeof IntersectionObserver!=='function')return animObserver85;
  animObserver85=new IntersectionObserver(entries=>{
   if(suspended85)return;
   for(let i=0;i<entries.length;i++){
    const entry=entries[i],target=entry.target;
    if(!observed85.has(target))continue;
    if(!target.isConnected){
     animObserver85.unobserve(target);
     observed85.delete(target);
     pendingOffscreen85.delete(target);
     continue;
    }
    if(entry.isIntersecting){
     pendingOffscreen85.set(target,false);
    }else{
     if(!entry.rootBounds?.height&&!inHiddenContainer85(target))continue;
     pendingOffscreen85.set(target,true);
    }
   }
   if(pendingOffscreen85.size&&!animFlushRaf85){
    if(typeof requestAnimationFrame==='function')animFlushRaf85=requestAnimationFrame(flushViewportOffscreen85);
    else flushViewportOffscreen85();
   }
  },{root:null,rootMargin:'64px 0px',threshold:0});
  return animObserver85;
 }

 function syncViewportAnimations85(){
  if(typeof document==='undefined'||!document.querySelectorAll)return;
  if(isReducedMotion85()){
   if(animRefreshRaf85){cancelAnimationFrame(animRefreshRaf85);animRefreshRaf85=0;}
   if(animFlushRaf85){cancelAnimationFrame(animFlushRaf85);animFlushRaf85=0;}
   pendingOffscreen85.clear();
   if(!suspended85){animObserver85?.disconnect();observed85.clear();document.querySelectorAll('.offscreen85').forEach(el=>el.classList.remove('offscreen85'));}
   suspended85=true;return;
  }
  suspended85=false;
  const obs=ensureAnimObserver85();
  if(!obs)return;
  const targets=new Set(document.querySelectorAll(ANIM_SELECTORS85));
  for(const el of observed85){
   if(targets.has(el)&&el.isConnected&&!inHiddenContainer85(el))continue;
   obs.unobserve(el);
   observed85.delete(el);
   pendingOffscreen85.delete(el);
   if(el.isConnected){
    const want=targets.has(el);
    if(el.classList.contains('offscreen85')!==want)el.classList.toggle('offscreen85',want);
   }
  }
  for(const el of targets){
   if(observed85.has(el))continue;
   if(inHiddenContainer85(el)){
    if(!el.classList.contains('offscreen85'))el.classList.add('offscreen85');
    continue;
   }
   observed85.add(el);
   obs.observe(el);
  }
 }

 function scheduleViewportAnimations85(){
  if(typeof requestAnimationFrame!=='function'){syncViewportAnimations85();return;}
  if(animRefreshRaf85)return;
  animRefreshRaf85=requestAnimationFrame(()=>{
   animRefreshRaf85=0;
   syncViewportAnimations85();
  });
 }

 for(const fnName of ['renderCards','renderGroups','renderCategories','renderFilteredProgress','renderHome','renderTrophies','renderTitleSongs','renderVersionPage','render']){
  if(typeof globalThis[fnName]==='function'){
   const prev=globalThis[fnName];
   globalThis[fnName]=function(){
    const out=prev.apply(this,arguments);
    scheduleViewportAnimations85();
    return out;
   };
  }
 }
 if(typeof document!=='undefined')document.addEventListener('close',scheduleViewportAnimations85,true);

 // v227: Lightweight passive scroll-fling guard (pauses ambient/card animations in-place via animation-play-state: paused, zero flash/jump)
 if(typeof window!=='undefined'&&typeof document!=='undefined'){
  let scrollIdleTimer227=0;
  const onWindowScroll227=()=>{
   if(!document.body||isReducedMotion85())return;
   if(!document.body.classList.contains('is-scrolling227'))document.body.classList.add('is-scrolling227');
   if(scrollIdleTimer227)clearTimeout(scrollIdleTimer227);
   scrollIdleTimer227=setTimeout(()=>{
    scrollIdleTimer227=0;
    document.body?.classList.remove('is-scrolling227');
    if(typeof window.__onScrollSettled227==='function')window.__onScrollSettled227();
   },140);
  };
  window.addEventListener('scroll',onWindowScroll227,{passive:true});
 }

 if(typeof window!=='undefined'){
  window.__perf85={
   version:'v85',
   syncViewportAnimations:syncViewportAnimations85,
   stats(){
    let paused=0;
    for(const el of observed85)if(el.classList.contains('offscreen85'))paused++;
    return {observed:observed85.size,paused,active:observed85.size-paused,suspended:suspended85};
   }
  };
 }
})();
