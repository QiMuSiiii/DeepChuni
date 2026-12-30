// The lines of 成长记录 that are worked out here: every server put together from more than one source, 综合, and every
// source with play history from before its first sync.
//
// The first two are the profile of the home page after every sync of the sources it is put together from, by the rules of
// 合并设置. A sync that changes nothing in the profile, such as the same plays read from a second source, is left out.
//
// Only syncs are dated. Each source is taken to have held the scores of its first record all along, so binding another
// one is no gain, and manual scores stay as they are now. The newest state is therefore exactly the home page.
//
// Before the first sync of a source, imported files and kept plays tell when each score was reached (historyProgress on
// the server). A profile that consists of files has no syncs: they tell all of it.
// They only date scores the source has: a better score in a file is not counted, and a chart without history counts as
// held all along.
//
// Every record counts by the version its server ran that day: constants, charts and which songs are new. The newest
// version is the one chosen on the home page, and no earlier one goes past it.
(function(){
'use strict';
const MARKS={fullcombo:1,alljustice:2,alljusticecritical:3},LAMPS=[null,...Object.keys(MARKS)];
const dayOf=t=>Math.floor((t+28800000)/86400000);
const sourceName=s=>{
 const name=s.provider==='manual'?'手动成绩':sourceProviderShort226(s),own=s.displayName||s.player?.name;
 return s.provider!=='manual'&&own&&cloudSources.filter(o=>sourceProviderShort226(o)===name).length>1?name+' · '+own:name;
};
// Every line counts by the catalogue and constants of the server its first source belongs to.
const scopeOf=source=>{const {libraryRegion:region,constantVersion:version}=sourceScope(source);return {region,version};};
// The servers and 综合 by their view, without those that would only repeat one source.
function plans(){
 const found=new Map();
 for(const view of cloudSources.length?personalChoice().tabs:[]){
  const {enabled,mode}=personalChoice(view).plan,all=personalSources(view);
  const list=enabled.map(id=>all.find(s=>s.id===id)).filter(s=>s&&(s.id!=='manual'||s.scores.length));
  const bound=list.filter(s=>s.id!=='manual');
  if(bound.length&&list.length>1)found.set(view,{id:view,scope:scopeOf(bound[0]),name:serverViewName(view),list,enabled,ids:bound.map(s=>s.id),mode,key:[mode,...Object.values(scopeOf(bound[0])),...enabled].join(),text:list.map(sourceName).join('、')+' · '+(mode==='best'?'最优':'补全')});
 }
 return found;
}
// One source by itself, for the history before its first sync.
const only=source=>({id:source.id,scope:scopeOf(source),list:[source],enabled:[source.id],ids:[source.id],mode:'best',key:[source.id,source.syncedAt,...Object.values(scopeOf(source))].join(':'),text:''});
// What the home page shows, as one line.
const home=()=>{const own=cloudSources.find(s=>s.id===current?.sourceId);return plans().get(personalChoice().view)||(own?only(own):null);};
// Whether a line is worked out here. Without history the records of its source are the line. Those of a private server
// were counted by the newest version, which is not the one that the home page shows for it.
const counted=source=>['rinnet','munet','shironet'].includes(source.server)&&scopeOf(source).version!==defaultConstantVersion('jp');
const dated=(own,history)=>own.list.some(s=>historyOf(history,s)||counted(s));
const historyOf=(history,source)=>history?.[source?.server]||history?.[source?.id]||null;
// When the versions opened outside Japan, whose dates are in CONSTANT_VERSIONS with those of 中二节奏2026 and 2027.
// CN before that: Wikipedia (ja), which also names the Japanese version each is based on. International: info-chunithm.sega.com.
const OPENED={
 cn:[['2022-09-08',20000],['2023-09-21',20500],['2024-10-01',22000],...CONSTANT_VERSIONS.filter(v=>v.baseVersion).map(v=>[v.launched,v.version])],
 intl:[['2022-03-03',20000],['2022-08-18',20500],['2023-03-02',21000],['2023-09-28',21500],['2024-03-21',22000],['2024-10-17',22500],['2025-04-17',23000],['2025-11-20',24000],['2026-04-16',24500],['2026-10-22',25000]],
 jp:CONSTANT_VERSIONS.filter(v=>!v.baseVersion).map(v=>[v.launched,v.version])
};
// [from, version] of a server, oldest first, none past the chosen one. The home page has the last word on what an official
// server runs now. A private server updates when it likes: only the plays of its files tell, and the last of them holds.
// So do those of a file that is not placed yet.
function versionsOf(server,region,chosen,versions){
 const base=canonicalConstantVersion151,own=OPENED[server]||(server||versions?.length?null:OPENED[parseLibraryRegion164(region).base]);
 const list=own?own.map(([day,version])=>[Date.parse(day+'T07:00:00'+(own===OPENED.cn?'+08:00':'+09:00')),version]):versions||[];
 return list.length?list.map(([from,version],i)=>[from,own&&i===list.length-1||base(version)>=base(chosen)?chosen:version]):[[-Infinity,chosen]];
}
const versionAt=(list,time)=>(list.findLast(([from])=>from<=time)||list[0])[1];
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function ready({ids,scope},alive){
 const loader=window.scoreSources(),until=Date.now()+30000;loader.failed.clear();
 for(;;){
  if(!alive())return false;
  // Read anew each time: a source may be synced meanwhile, and its copy is then loaded again.
  const cloud=ids.map(id=>cloudSources.find(s=>s.id===id)).filter(Boolean);loader.load(cloud);
  const waiting=cloud.filter(s=>s.id!==current?.sourceId&&loader.held.get(String(s.id))?.stamp!==loader.stampOf(s));
  const lost=waiting.find(s=>loader.failed.has(String(s.id))&&!loader.fetching.has(String(s.id)));
  if(lost)throw new Error(`${sourceName(lost)}的成绩没有读取成功`);
  const other=scope.region!==libraryRegion||scope.version!==constantVersion;
  if(!waiting.length&&(other||queryCatalog?.meta.queryKey===libraryRegion+':'+constantVersion))return other?fetchQueryCatalog(scope.region,scope.version):queryCatalog;
  if(queryError&&!queryBusy)throw new Error(queryError);
  if(Date.now()>until)throw new Error('读取时间过长，请重试');
  await pause(100);
 }
}
// `points`: every record with its changes, newest first. Returns the records of the line, newest first, or null when `alive` ends.
async function build(points,combined,alive,history){
 const newest=await ready(combined,alive);if(!newest||!alive())return null;
 const {enabled,mode,scope:{region,version:chosen}}=combined,all=personalSources();
 const profile=combined.ids[0],pref=profile===current?.sourceId?preferences():window.scoreSources().held.get(String(profile))?.data.preferences||{};
 const entries=window.scoreSources().entries(combined.list.map(s=>s.id==='manual'?s:all.find(a=>a.id===s.id)).filter(Boolean),current,current.scores||[]);
 const held=entries.map(e=>({...e,id:String(e.sourceId),scores:new Map(e.scores.map(r=>[chartKey(r),r]))}));
 const merge=keys=>{
  const parts=held.map(h=>({...h,scores:keys?keys.map(k=>h.scores.get(k)).filter(Boolean):[...h.scores.values()]}));
  return new Map((parts.length>1?mergeMultiSourceScores(parts[0],parts.slice(1),mode==='primary_fill'?'ordered_fill':'best'):parts[0]?.scores||[]).map(r=>[chartKey(r),r]));
 };
 const merged=merge();
 let catalog,ran,version,scope,songs;
 // What a chart is worth depends on the scores of its own song only, so a step recalculates the songs it touches.
 // WORLD'S END counts for neither figure.
 // Its OP is kept beside it, and Rating is only sorted out again when a chart good enough for it changed.
 const bySong=new Map(),songOP=new Map(),worked=(list,scores)=>rowsForCharts(list,scores,pref,version,catalog).filter(r=>r.level_index<5);
 const work=ids=>{
  const own=[...ids].filter(id=>songs.has(id)),before=own.map(id=>bySong.get(id)||[]);
  if(own.length>80){
   for(const id of own)bySong.set(id,[]);
   const charts=own.flatMap(id=>songs.get(id));
   for(const r of worked(charts,charts.map(c=>merged.get(chartKey(c))).filter(Boolean)))bySong.get(r.id).push(r);
  }else for(const id of own){
   // Asked for one chart at a time, it does not go through every WORLD'S END.
   const scores=songs.get(id).map(c=>merged.get(chartKey(c))).filter(Boolean);
   bySong.set(id,songs.get(id).filter(c=>c.level_index<5).flatMap(c=>worked([c],scores)));
  }
  for(const id of own){const rows=bySong.get(id),{op,max}=calculateOP(rows,true);songOP.set(id,{op,max,played:rows.filter(r=>r.played).length});}
  if([...before,...own.map(id=>bySong.get(id))].flat().some(r=>r.rating>=least))best=null;
 };
 let best=null,least=-1;
 const figures=()=>{
  if(!best){
   const rows=[...bySong.values()].flat().filter(r=>r.played),{bests,new_bests}=bestSelection(rows,null,scope.version,scope.newVersions);
   best={value:profileRating([...bests,...new_bests],scope.version,scope.newVersions).value};
   least=bests.length===30&&(scope.version<23000||new_bests.length===20)?Math.min(...[...bests,...new_bests].map(r=>r.rating)):-1;
  }
  const all=[...songOP.values()],op=sumOP(all.map(s=>s.op)),max=sumOP(all.map(s=>s.max));
  return {rating:best.value,op,max,percent:max?op/max*100:null,played:all.reduce((n,s)=>n+s.played,0),region:parseLibraryRegion164(region).base,version:ran};
 };
 // Everything there is, by the charts and constants of one version. What came later was not there to be played.
 const enter=async next=>{
  catalog=next===chosen?newest:await fetchQueryCatalog(region,next);
  ran=next;version=catalog.meta.version;scope=ratingScope(region,next);songs=new Map();bySong.clear();songOP.clear();best=null;least=-1;
  for(const c of chartsForCatalog(catalog))if(next===chosen||c.version<=scope.version)songs.has(c.id)?songs.get(c.id).push(c):songs.set(c.id,[c]);
  work(new Set(songs.keys()));
  return figures();
 };
 const sourceOf=h=>all.find(s=>s.id===h.id),told=held.filter(h=>historyOf(history,sourceOf(h))),files=told.filter(h=>sourceOf(h).imported);
 const out=[],steps=points.filter(p=>held.some(h=>h.id===p.line)&&!files.some(h=>h.id===p.line));
 const lead=sourceOf(held.find(h=>h.id===String(combined.ids[0]))||held[0]),versions=versionsOf(lead?.server,region,chosen,historyOf(history,lead)?.versions);
 let now=await enter(chosen),since=performance.now(),before=null;
 const undo=(own,changes)=>changes.map(([id,level,before,,mark,,kind])=>{
  const key=id+':'+level;
  if(kind==='added')own.delete(key);else own.set(key,{...(own.get(key)||{id,level_index:level}),score:before,full_combo:mark});
  return key;
 });
 // Where the history of each source takes over: at its first record.
 const joins=new Map(),join=(step,h)=>joins.set(step,[...joins.get(step)||[],h]);
 for(const h of told.filter(h=>!files.includes(h))){
  let first=steps.findLast(p=>p.line===h.id);
  if(!first){
   first={id:0,time:sourceOf(h).syncedAt||Date.now(),line:h.id,provider:sourceOf(h).provider,baseline:true,changes:[]};
   const at=steps.findIndex(p=>p.time<first.time);steps.splice(at<0?steps.length:at,0,first);
  }
  join(first,h);
 }
 // Days of several sources are one step.
 const take=(list,until,i)=>{
  const [rest,...days]=historySteps(list,h=>historyOf(history,sourceOf(h)),until);
  steps.splice(i,0,rest);
  for(const day of days){
   const same=steps.find((p,k)=>k>i&&p.id===day.id&&!p.line);
   if(same){if(day.baseline)same.time=Math.min(same.time,day.time);else{same.parts.push(...day.parts);same.time=Math.max(same.time,day.time);}continue;}
   const at=steps.findIndex((p,k)=>k>i&&(p.id===-1||p.time<day.time));steps.splice(at<0?steps.length:at,0,day);
  }
  // A day that several sources share can now be later than one it was put before.
  steps.push(...steps.splice(i+1).sort((a,b)=>(a.id===-1)-(b.id===-1)||b.time-a.time));
  // The start of the history comes last, before any record.
  const start=steps.findIndex(p=>p.id===-1);if(start>=0&&start<steps.length-1)steps.push(...steps.splice(start,1).map(p=>({...p,time:Math.min(p.time,steps.at(-1).time)})));
 };
 const earliest=steps.at(-1);
 if(files.length)take(files,Infinity,0);
 for(let i=0;i<steps.length;i++){
  const p=steps[i],then=versionAt(versions,p.time);
  // An update is no gain: the record after it is measured from the state before it by its own version.
  if(!p.rest&&then!==ran){if(out.length)before??={...now};now=await enter(then);if(!alive())return null;}
  const keys=p.parts?p.parts.flatMap(([h,changes])=>undo(h.scores,changes)):undo(held.find(h=>h.id===p.line).scores,p.changes||[]);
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
  const first=p.baseline&&(p===earliest||i===steps.length-1&&!joins.has(p));
  // From the first record on, the days before it come from the history. What it does not date is left without a day.
  if(joins.has(p))take(joins.get(p),p.time,i+1);
  if(p.rest){if(touched.size){work(touched);now=figures();}continue;}
  if(!changes.length&&!first)continue;
  const worth=c=>bySong.get(c.id)?.find(r=>r.level_index===c.level_index)?.rating||0;
  const top=changes.filter(c=>Number.isInteger(c.after)).map(c=>[c.id,c.level_index,worth(c)]).sort((a,b)=>b[2]-a[2]||a[0]-b[0]).slice(0,5);
  const point={...now,id:p.id,time:p.time,line:combined.id,...(combined.ids.length>1?{from:p.line}:{}),provider:p.provider,...(p.parts?{history:true}:{}),baseline:Boolean(first),changeCount:changes.length,changes,lamps,top,added:changes.filter(c=>c.kind==='added').length,prev:null};
  if(touched.size){work(touched);now=figures();}
  // The state before the oldest record is known too, which its gain is measured from.
  if(!first)point.prev={...now};
  if(out.length&&!out.at(-1).baseline)out.at(-1).prev=before||point;
  before=null;
  out.push(point);
  if(performance.now()-since>24){await pause(0);if(!alive())return null;since=performance.now();}
 }
 return out;
}
// Undoes the history below the state each source has at its first record, a day at a time, newest first.
// The first step takes back what no play or upload accounts for.
function historySteps(told,progressOf,until){
 const rest={rest:true,parts:[]},days=new Map();
 for(const h of told){
  const {base,events}=progressOf(h),at=new Map(),left=[];
  const reach=(key,sc,fc)=>{const own=h.scores.get(key);return own&&Number.isInteger(own.score)?[Math.min(sc,own.score),Math.min(fc,MARKS[own.full_combo]||0)]:null;};
  for(const [id,lv,sc,fc] of base){const value=reach(id+':'+lv,sc,fc);if(value)at.set(id+':'+lv,value);}
  for(const [t,id,lv,sc,fc] of events){
   if(t>=until)break;
   const key=id+':'+lv,value=reach(key,sc,fc),was=at.get(key);
   if(!value||was&&was[0]===value[0]&&was[1]===value[1])continue;
   at.set(key,value);
   const day=days.get(dayOf(t))||{time:t,parts:new Map()};days.set(dayOf(t),day);day.time=Math.max(day.time,t);
   const part=day.parts.get(h)||new Map();day.parts.set(h,part);
   if(!part.has(key))part.set(key,[id,lv,was?.[0]??null,null,LAMPS[was?.[1]||0],null,was?'changed':'added']);
  }
  for(const [key,[sc,fc]] of at){
   const own=h.scores.get(key);
   if(own.score!==sc||(MARKS[own.full_combo]||0)!==fc)left.push([...key.split(':').map(Number),sc,null,LAMPS[fc],null,'changed']);
  }
  // Reached after the last upload: not held before the first record, on a day nobody knows.
  for(const [t,id,lv,,] of events)if(t>=until&&!at.has(id+':'+lv)&&h.scores.has(id+':'+lv)){at.set(id+':'+lv,null);left.push([id,lv,null,null,null,null,'added']);}
  rest.parts.push([h,left]);
 }
 const start=Math.min(...told.map(h=>progressOf(h).start));
 return [rest,...[...days].sort((a,b)=>b[0]-a[0]).map(([day,d])=>({id:-day,time:d.time,line:'',parts:[...d.parts].map(([h,part])=>[h,[...part.values()]])})),...(start<until?[{id:-1,time:start,line:'',parts:[],baseline:true}]:[])];
}
// What a run of records (newest first) started from. Across an update that is no figure of the time: the gains of its
// records, each by its own version, are taken off the last one.
function since(run){
 const last=run[0],first=run.at(-1),from=first.prev||first;
 if(run.every(p=>p.version===last.version))return from;
 const start=k=>last[k]-run.reduce((n,p)=>p.prev?n+p[k]-p.prev[k]:n,0);
 return {...from,rating:start('rating'),op:start('op')};
}
// A run of records (newest first) as one report: the first state against the last one, for each chart.
function report(run){
 const byChart=new Map(),last=run[0],first=run.at(-1);
 for(const p of run.toReversed())for(const c of p.changes){
  const key=c.id+':'+c.level_index,seen=byChart.get(key);
  byChart.set(key,seen?{...c,before:seen.before,beforeMark:seen.beforeMark,kind:seen.kind==='added'?'added':c.kind}:c);
 }
 const changes=[...byChart.values()].filter(c=>c.before!==c.after||c.beforeMark!==c.afterMark);
 return {snapshot:{...last,firstTime:first.time,syncCount:run.length},previous:first.prev||run.length>1?since(run):null,changes};
}
window.DeepChuniGrowthCombined={plans,only,home,dated,historyOf,build,report,since,sourceName};
})();
