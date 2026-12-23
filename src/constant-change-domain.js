// 定数变化的计算：同一批谱面、同一套 B30 / N20 划分，只把定数换成目标版本的。
// before / after 是两个版本各自的 ratingScope()。
function compareVersionImpact(beforeCatalog,afterCatalog,scores,preferences,{before,after}){
 const beforeCharts=chartsForCatalog(beforeCatalog),afterCharts=chartsForCatalog(afterCatalog);
 const beforeMap=new Map(beforeCharts.map(c=>[chartKey(c),c])),afterMap=new Map(afterCharts.map(c=>[chartKey(c),c]));
 const known=c=>Number.isFinite(c?.constant);
 const measure=(charts,scope)=>{
  const rows=rowsForCharts(charts,scores,preferences,scope.selectedVersion),{op,max}=calculateOP(rows,true);
  const {bests,new_bests}=bestSelection(rows,null,scope.version,scope.newVersions),slots=new Map();
  for(const r of bests)slots.set(chartKey(r),'B30');
  for(const r of new_bests)slots.set(chartKey(r),'N20');
  return {op,max,rating:profileRating(rows,scope.version,scope.newVersions),slots,
   rows:new Map(rows.map(r=>[chartKey(r),r])),
   // 每首歌只有一张谱面计入玩家 OP。
   counted:new Map([...selectPlayerOPCharts(rows).earned.values()].map(r=>[String(r.id),{key:chartKey(r),op:r.op}]))};
 };
 // 目标版本没有定数的谱面沿用原来的定数，不能把缺资料算成损失。
 const moved=beforeCharts.map(c=>{const t=afterMap.get(chartKey(c));return known(c)&&known(t)?{...c,constant:t.constant,level:t.level,maxOp:t.maxOp}:c;});
 const from=measure(beforeCharts,before),to=measure(moved,before),target=measure(afterCharts,after);
 const changes=new Map(),onlyBefore=[],onlyAfter=[];
 for(const [k,a] of beforeMap){
  const b=afterMap.get(k);
  if(!known(a))continue;
  if(!known(b)){onlyBefore.push(a);continue;}
  const delta=Math.round((b.constant-a.constant)*10)/10;
  if(!delta)continue;
  const x=from.rows.get(k),y=to.rows.get(k);
  changes.set(k,{key:k,id:a.id,level_index:a.level_index,title:a.title,level:a.level,toLevel:b.level,from:a.constant,to:b.constant,delta,
   played:!!x?.played,score:x?.score??null,ratingFrom:x?.rating??null,ratingTo:y?.rating??null,
   slotFrom:from.slots.get(k)||null,slotTo:to.slots.get(k)||null,opDelta:null});
 }
 for(const [k,b] of afterMap)if(known(b)&&!known(beforeMap.get(k)))onlyAfter.push(b);
 // 把每首歌的玩家 OP 变化记到造成变化的那张谱面上，各行相加等于总变化。
 for(const id of new Set([...from.counted.keys(),...to.counted.keys()])){
  const a=from.counted.get(id),b=to.counted.get(id),row=changes.get(b?.key)||changes.get(a?.key);
  if(row)row.opDelta=(b?.op??0)-(a?.op??0);
 }
 return {from,to,target,changes:[...changes.values()],onlyBefore,onlyAfter,
  ratingDelta:from.rating.value===null||to.rating.value===null?null:to.rating.value-from.rating.value,
  opDelta:to.op-from.op,maxDelta:to.max-from.max};
}
