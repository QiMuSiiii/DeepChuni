// 定数变化的计算：同一批谱面、同样的成绩，只把定数换成目标版本的。
// scope 是原版本的 ratingScope()；目标版本没有定数的谱面沿用原来的定数。
function compareVersionImpact(beforeCatalog,afterCatalog,scores,preferences,scope){
 const known=c=>Number.isFinite(c?.constant),byKey=list=>new Map(list.map(c=>[chartKey(c),c]));
 const beforeCharts=chartsForCatalog(beforeCatalog).filter(known),afterCharts=chartsForCatalog(afterCatalog).filter(known);
 const beforeMap=byKey(beforeCharts),afterMap=byKey(afterCharts);
 const moved=beforeCharts.map(c=>{const t=afterMap.get(chartKey(c));return t?{...c,constant:t.constant,level:t.level,maxOp:t.maxOp}:c;});
 const [from,to]=[beforeCharts,moved].map(charts=>rowsForCharts(charts,scores,preferences,scope.selectedVersion));
 const fromRows=byKey(from),toRows=byKey(to);
 const change=k=>{
  const a=beforeMap.get(k),b=afterMap.get(k)||a,x=fromRows.get(k),y=toRows.get(k);
  return {key:k,id:a.id,level_index:a.level_index,title:a.title,level:a.level,from:a.constant,to:b.constant,delta:Math.round((b.constant-a.constant)*10)/10,
   played:!!x?.played,score:x?.score??null,ratingFrom:x?.rating??null,ratingTo:y?.rating??null,opDelta:null};
 };
 const changes=new Map([...beforeMap.keys()].map(k=>[k,change(k)]).filter(([,r])=>r.delta));

 // 每首歌只有一张谱面计入玩家 OP；变化记到造成它的那张谱面上，各行相加等于总变化。
 const [countedFrom,countedTo]=[from,to].map(rows=>selectPlayerOPCharts(rows).earned);
 for(const id of new Set([...countedFrom.keys(),...countedTo.keys()])){
  const a=countedFrom.get(id),b=countedTo.get(id),row=(b&&changes.get(chartKey(b)))||(a&&changes.get(chartKey(a)));
  if(row)row.opDelta=(b?.op??0)-(a?.op??0);
 }

 const mean=rows=>rows.length?rows.reduce((sum,r)=>sum+ratingUnits(r.rating),0)/(rows.length*100):null;
 const best30=pick=>{
  const a=pick(from),b=pick(to),ranks=list=>new Map(list.map((r,i)=>[chartKey(r),i+1])),rankA=ranks(a),rankB=ranks(b);
  // 按换定数后的名次排列，掉出的接在后面；名次为 null 表示不在 B30 里。
  const rows=[...new Set([...rankB.keys(),...rankA.keys()])].map(k=>({...(changes.get(k)||change(k)),rankFrom:rankA.get(k)??null,rankTo:rankB.get(k)??null}));
  return {from:mean(a),to:mean(b),rows};
 };
 return {
  changes:[...changes.values()],
  // 全部 B30 不分新旧曲；版本 B30 只算旧曲。VERSE 之前的版本没有新旧曲之分。
  allB30:best30(rows=>customBest(rows,30,scope.version)),
  versionB30:scope.legacy?null:best30(rows=>bestSelection(rows,null,scope.version,scope.newVersions).bests),
  onlyBefore:unmatchedSongs(beforeCharts,afterMap),onlyAfter:unmatchedSongs(afterCharts,beforeMap)
 };
}

// 只在一个版本里有定数的谱面，按歌曲归并；partial 表示这首歌只有部分难度缺少对应。
function unmatchedSongs(charts,other){
 const songs=new Map();
 for(const c of charts){
  const s=songs.get(c.id)||{title:c.title,diffs:[],partial:false};songs.set(c.id,s);
  if(other.has(chartKey(c)))s.partial=true;else s.diffs.push(c.level_index);
 }
 return [...songs.values()].filter(s=>s.diffs.length);
}
