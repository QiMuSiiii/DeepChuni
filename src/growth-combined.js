// 综合 in 成长记录: the profile of the home page after every sync of the sources it is put together from, by the rules of
// 综合设置. A sync that changes nothing in the profile, such as the same plays read from a second source, is left out.
//
// Only syncs are dated. Each source is taken to have held the scores of its first record all along, so binding another
// one is no gain, and manual scores stay as they are now. The newest state is therefore exactly the home page.
(function(){
'use strict';
const MARKS={fullcombo:1,alljustice:2,alljusticecritical:3};
const sourceName=s=>{
 const name=s.provider==='manual'?'手动成绩':sourceProviderShort226(s),own=s.displayName||s.player?.name;
 return s.provider!=='manual'&&own&&cloudSources.filter(o=>sourceProviderShort226(o)===name).length>1?name+' · '+own:name;
};
// The sources of 综合, or null when there is only one and 综合 would repeat it.
function plan(){
 const {enabled,mode}=personalPlan(),all=personalSources();
 const list=enabled.map(id=>all.find(s=>s.id===id)).filter(s=>s&&(s.id!=='manual'||manualScores.length));
 const bound=list.filter(s=>s.id!=='manual');
 if(!bound.length||cloudSources.length<2&&list.length<2)return null;
 return {list,ids:bound.map(s=>s.id),mode,key:[mode,...enabled].join(),text:list.map(sourceName).join('、')+(list.length>1?' · '+(mode==='best'?'最优':'补全'):'')};
}
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function ready({ids},alive){
 const loader=window.scoreSources(),until=Date.now()+30000;loader.failed.clear();
 for(;;){
  if(!alive())return false;
  // Read anew each time: a source may be synced meanwhile, and its copy is then loaded again.
  const cloud=ids.map(id=>cloudSources.find(s=>s.id===id)).filter(Boolean);loader.load(cloud);
  const waiting=cloud.filter(s=>s.id!==current?.sourceId&&loader.held.get(String(s.id))?.stamp!==loader.stampOf(s));
  const lost=waiting.find(s=>loader.failed.has(String(s.id))&&!loader.fetching.has(String(s.id)));
  if(lost)throw new Error(`${sourceName(lost)}的成绩没有读取成功`);
  if(!waiting.length&&queryCatalog?.meta.queryKey===libraryRegion+':'+constantVersion)return true;
  if(queryError&&!queryBusy)throw new Error(queryError);
  if(Date.now()>until)throw new Error('读取时间过长，请重试');
  await pause(100);
 }
}
// `points`: every record with its changes, newest first. Returns the records of 综合, newest first, or null when `alive` ends.
async function build(points,combined,alive){
 if(!await ready(combined,alive))return null;
 const {enabled,mode}=personalPlan(),all=personalSources(),catalog=queryCatalog,pref=preferences(),version=catalog.meta.version,scope=ratingScope(libraryRegion,constantVersion);
 const entries=window.scoreSources().entries(enabled.map(id=>all.find(s=>s.id===id)).filter(Boolean),current,current.scores||[]);
 const held=entries.map(e=>({...e,id:String(e.sourceId),scores:new Map(e.scores.map(r=>[chartKey(r),r]))}));
 const merge=keys=>{
  const parts=held.map(h=>({...h,scores:keys?keys.map(k=>h.scores.get(k)).filter(Boolean):[...h.scores.values()]}));
  return new Map((parts.length>1?mergeMultiSourceScores(parts[0],parts.slice(1),mode==='primary_fill'?'ordered_fill':'best'):parts[0]?.scores||[]).map(r=>[chartKey(r),r]));
 };
 const merged=merge(),songs=new Map();
 for(const c of chartsForCatalog(catalog))songs.has(c.id)?songs.get(c.id).push(c):songs.set(c.id,[c]);
 // What a chart is worth depends on the scores of its own song only, so a step recalculates the songs it touches.
 // WORLD'S END counts for neither figure.
 const bySong=new Map(),worked=(list,scores)=>rowsForCharts(list,scores,pref,version,catalog).filter(r=>r.level_index<5);
 const work=ids=>{
  if(ids.size>80){bySong.clear();for(const r of worked([...songs.values()].flat(),[...merged.values()]))bySong.has(r.id)?bySong.get(r.id).push(r):bySong.set(r.id,[r]);return;}
  for(const id of ids)if(songs.has(id))bySong.set(id,worked(songs.get(id),songs.get(id).map(c=>merged.get(chartKey(c))).filter(Boolean)));
 };
 work(songs);
 const figures=()=>{
  const rows=[...bySong.values()].flat(),op=calculateOP(rows,true);
  return {rating:profileRating(rows,scope.version,scope.newVersions).value,op:op.op,max:op.max,percent:op.max?op.op/op.max*100:null,played:rows.filter(r=>r.played).length,region:parseLibraryRegion164(libraryRegion).base};
 };
 const out=[],steps=points.filter(p=>held.some(h=>h.id===p.line));
 let now=figures(),since=performance.now();
 for(const p of steps){
  const own=held.find(h=>h.id===p.line).scores,keys=[];
  for(const [id,level,before,,mark,,kind] of p.changes||[]){
   const key=id+':'+level;keys.push(key);
   if(kind==='added')own.delete(key);else own.set(key,{...(own.get(key)||{id,level_index:level}),score:before,full_combo:mark});
  }
  const earlier=merge(keys),changes=[],lamps=[0,0,0],touched=new Set();
  for(const key of new Set(keys)){
   const a=earlier.get(key),b=merged.get(key);
   a?merged.set(key,a):merged.delete(key);
   if((a?.score??null)===(b?.score??null)&&(a?.full_combo||null)===(b?.full_combo||null))continue;
   const {id,level_index}=b||a,mark=MARKS[b?.full_combo]||0;
   changes.push({id,level_index,before:a?.score??null,after:b?.score??null,beforeMark:a?.full_combo||null,afterMark:b?.full_combo||null,kind:!a?'added':!b?'removed':'changed'});
   if(mark>(MARKS[a?.full_combo]||0))lamps[mark-1]++;
   touched.add(id);
  }
  const first=p===steps.at(-1)&&p.baseline;
  if(!changes.length&&!first)continue;
  const worth=c=>bySong.get(c.id)?.find(r=>r.level_index===c.level_index)?.rating||0;
  const top=changes.filter(c=>Number.isInteger(c.after)).map(c=>[c.id,c.level_index,worth(c)]).sort((a,b)=>b[2]-a[2]||a[0]-b[0]).slice(0,5);
  const point={...now,id:p.id,time:p.time,line:'all',from:p.line,provider:p.provider,baseline:Boolean(first),changeCount:changes.length,changes,lamps,top,added:changes.filter(c=>c.kind==='added').length,prev:null};
  if(touched.size){work(touched);now=figures();}
  // The state before the oldest record is known too, which its gain is measured from.
  if(!first)point.prev={...now};
  if(out.length)out.at(-1).prev=point;
  out.push(point);
  if(performance.now()-since>24){await pause(0);if(!alive())return null;since=performance.now();}
 }
 return out;
}
// A run of records (newest first) as one report: the first state against the last one, for each chart.
function report(run){
 const byChart=new Map(),last=run[0],first=run.at(-1);
 for(const p of run.toReversed())for(const c of p.changes){
  const key=c.id+':'+c.level_index,seen=byChart.get(key);
  byChart.set(key,seen?{...c,before:seen.before,beforeMark:seen.beforeMark,kind:seen.kind==='added'?'added':c.kind}:c);
 }
 const changes=[...byChart.values()].filter(c=>c.before!==c.after||c.beforeMark!==c.afterMark);
 return {snapshot:{...last,firstTime:first.time,syncCount:run.length},previous:first.prev||(run.length>1?first:null),changes};
}
window.DeepChuniGrowthCombined={plan,build,report,sourceName};
})();
