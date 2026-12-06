// Only visible SSS / SSS+ text animates (capped at 6 active nodes via rAF batching); old render targets are disconnected.
const MAX_ACTIVE_SCORES89=6;
const reduceMotionMql89=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion:reduce)'):null;
let scoreObserver89=null,scoreObserverFrame89=0,scoreFlushFrame89=0;
const observedScores89=new Set(),visibleScores89=new Set(),activeScores89=new Set();

function isReducedMotion89(){
 return !!document.body?.classList.contains('lowmotion')||!!reduceMotionMql89?.matches;
}

let scorePendingAfterScroll227=false;
function flushScoreMotion89(){
 scoreFlushFrame89=0;
 if(isReducedMotion89()){
  scorePendingAfterScroll227=false;
  for(const el of activeScores89)el.classList.remove('score-flow-active89');
  activeScores89.clear();visibleScores89.clear();
  return;
 }
 if(document.body?.classList.contains('is-scrolling227')){
  scorePendingAfterScroll227=true;
  return;
 }
 scorePendingAfterScroll227=false;
 for(const el of visibleScores89){
  if(!el.isConnected||!observedScores89.has(el)){
   scoreObserver89?.unobserve(el);
   observedScores89.delete(el);
   visibleScores89.delete(el);
  }
 }
 const nextActive=new Set();
 if(visibleScores89.size<=MAX_ACTIVE_SCORES89){
  for(const el of visibleScores89)nextActive.add(el);
 }else{
  for(const el of visibleScores89){
   if(nextActive.size>=MAX_ACTIVE_SCORES89)break;
   if(el.closest?.('dialog[open]'))nextActive.add(el);
  }
  for(const el of activeScores89){
   if(nextActive.size>=MAX_ACTIVE_SCORES89)break;
   if(visibleScores89.has(el))nextActive.add(el);
  }
  if(nextActive.size<MAX_ACTIVE_SCORES89){
   for(const el of observedScores89){
    if(nextActive.size>=MAX_ACTIVE_SCORES89)break;
    if(visibleScores89.has(el))nextActive.add(el);
   }
  }
 }
 for(const el of activeScores89){
  if(!nextActive.has(el)){
   el.classList.remove('score-flow-active89');
   activeScores89.delete(el);
  }
 }
 for(const el of nextActive){
  if(!activeScores89.has(el)){
   el.classList.add('score-flow-active89');
   activeScores89.add(el);
  }
 }
}

function scheduleScoreFlush89(){
 if(scoreFlushFrame89)return;
 if(typeof requestAnimationFrame==='function')scoreFlushFrame89=requestAnimationFrame(flushScoreMotion89);
 else flushScoreMotion89();
}

function observeScoreMotion89(){
 if(isReducedMotion89()){
  if(scoreObserverFrame89){cancelAnimationFrame(scoreObserverFrame89);scoreObserverFrame89=0;}
  if(scoreFlushFrame89){cancelAnimationFrame(scoreFlushFrame89);scoreFlushFrame89=0;}
  scoreObserver89?.disconnect();
  observedScores89.clear();visibleScores89.clear();activeScores89.clear();
  document.querySelectorAll('.score-flow-active89').forEach(el=>el.classList.remove('score-flow-active89'));
  return;
 }
 if(scoreObserverFrame89||typeof requestAnimationFrame!=='function')return;
 scoreObserverFrame89=requestAnimationFrame(()=>{
  scoreObserverFrame89=0;
  if(isReducedMotion89())return;
  if(typeof IntersectionObserver!=='function')return;
  if(!scoreObserver89)scoreObserver89=new IntersectionObserver(entries=>{
   if(isReducedMotion89())return;
   let changed=false;
   for(let i=0;i<entries.length;i++){
    const entry=entries[i],target=entry.target;
    if(!observedScores89.has(target))continue;
    if(!target.isConnected){
     scoreObserver89.unobserve(target);
     observedScores89.delete(target);
     if(visibleScores89.delete(target))changed=true;
     if(activeScores89.delete(target))changed=true;
     continue;
    }
    const visible=entry.isIntersecting&&entry.intersectionRect.width>0&&entry.intersectionRect.height>0;
    if(visible){
     if(!visibleScores89.has(target)){visibleScores89.add(target);changed=true;}
    }else if(visibleScores89.delete(target)){
     changed=true;
    }
   }
   if(changed)scheduleScoreFlush89();
  },{root:null,rootMargin:'48px 0px',threshold:0});
  const targets=new Set();
  for(const el of document.querySelectorAll('.scorevalue.score-sss,.scorevalue.score-sssp')){
   if(!el.closest('[hidden],dialog:not([open])'))targets.add(el);
  }
  let removedActive=false;
  for(const value of observedScores89){
   if(targets.has(value))continue;
   scoreObserver89.unobserve(value);
   observedScores89.delete(value);
   visibleScores89.delete(value);
   if(activeScores89.delete(value))removedActive=true;
   if(value.classList.contains('score-flow-active89'))value.classList.remove('score-flow-active89');
  }
  for(const value of targets){
   if(value.dataset.score104!==value.textContent)value.dataset.score104=value.textContent;
   if(observedScores89.has(value))continue;
   observedScores89.add(value);
   scoreObserver89.observe(value);
  }
  if(removedActive&&visibleScores89.size>activeScores89.size)scheduleScoreFlush89();
 });
}
const renderCardsBefore89=renderCards;
renderCards=function(){const result=renderCardsBefore89.apply(this,arguments);observeScoreMotion89();return result;};
const detailBefore89=detail;
detail=function(){const result=detailBefore89.apply(this,arguments);observeScoreMotion89();return result;};
if(typeof render==='function'){
 const renderBefore89=render;
 render=function(){const result=renderBefore89.apply(this,arguments);observeScoreMotion89();return result;};
}
document.addEventListener('close',observeScoreMotion89,true);
document.getElementById('motionBtn')?.addEventListener('click',observeScoreMotion89);
if(reduceMotionMql89){
 if(reduceMotionMql89.addEventListener)reduceMotionMql89.addEventListener('change',observeScoreMotion89);
 else reduceMotionMql89.addListener?.(observeScoreMotion89);
}
if(typeof window!=='undefined'){
 const prevSettled227=window.__onScrollSettled227;
 window.__onScrollSettled227=()=>{
  if(typeof prevSettled227==='function')prevSettled227();
  if(scorePendingAfterScroll227)scheduleScoreFlush89();
 };
}
observeScoreMotion89();
