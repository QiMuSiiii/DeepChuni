// 定数变化的计算：同样的成绩，从原版本换到目标版本后，定数、曲目和 B30 怎么变。
// before / after 是两个版本的 ratingScope()；deletedSongs 是日服删除曲档案（/api/deleted-songs）。
function compareVersionImpact(beforeCatalog,afterCatalog,deletedSongs,scores,preferences,{before,after}){
 const known=c=>Number.isFinite(c?.constant),lastVersion=new Map(deletedSongs.map(s=>[Number(s.id),s.lastVersion]));
 // 日服曲库只收现存曲目，删除曲从档案补回，按最后存在的版本判断；其他曲库里它们还在歌单中，只是没有定数。
 const archived=catalogBaseRegion(beforeCatalog)==='jp';
 const load=(catalog,version)=>{
  if(archived){
   const songs=catalog.songs.filter(s=>!s.deleted),ids=new Set(songs.map(s=>Number(s.id)));
   catalog={...catalog,songs:[...songs,...deletedSongs.filter(s=>!ids.has(Number(s.id))).map(s=>({...s,deleted:false}))]};
   for(const id of ids)lastVersion.delete(id);
  }
  const status=c=>{
   if(known(c)&&!archived)return 'present';
   if(lastVersion.get(Number(c.id))<version)return 'deleted';
   // 旧曲后来追加的 ULTIMA 沿用原曲版本号，只能从没有定数看出当时还没有。
   if((c.chartVersion??c.version)>version||(!known(c)&&c.level_index===4))return 'absent';
   return known(c)?'present':'unknown';
  };
  return new Map(chartsForCatalog(catalog).map(c=>[chartKey(c),{chart:c,status:status(c)}]));
 };
 const beforeMap=load(beforeCatalog,before.version),afterMap=load(afterCatalog,after.version);
 const statusIn=(map,k)=>map.get(k)?.status??'absent',present=map=>[...map.values()].filter(x=>x.status==='present').map(x=>x.chart);
 const beforeCharts=present(beforeMap),added=present(afterMap).filter(c=>statusIn(beforeMap,chartKey(c))!=='present');
 // 换到目标版本：换上新定数，去掉那时没有的谱面；只是缺资料的沿用原定数，不能算成损失。
 const moved=beforeCharts.flatMap(c=>{
  const status=statusIn(afterMap,chartKey(c));
  if(status==='unknown')return [c];
  if(status!=='present')return [];
  const t=afterMap.get(chartKey(c)).chart;
  return [{...c,constant:t.constant,level:t.level,maxOp:t.maxOp}];
 });
 const byKey=list=>new Map(list.map(c=>[chartKey(c),c]));
 const [from,to]=[beforeCharts,[...moved,...added]].map(charts=>rowsForCharts(charts,scores,preferences,before.selectedVersion));
 const fromRows=byKey(from),toRows=byKey(to);
 const compare=k=>{
  const fromStatus=statusIn(beforeMap,k),toStatus=statusIn(afterMap,k),a=beforeMap.get(k)?.chart,b=afterMap.get(k)?.chart,c=fromStatus==='present'?a:b,x=fromRows.get(k),y=toRows.get(k);
  const constantFrom=fromStatus==='present'?a.constant:null,constantTo=toStatus==='present'?b.constant:null;
  return {key:k,id:c.id,level_index:c.level_index,title:c.title,level:c.level,from:constantFrom,to:constantTo,fromStatus,toStatus,
   delta:constantFrom===null||constantTo===null?0:Math.round((constantTo-constantFrom)*10)/10,
   played:!!(x||y)?.played,score:(x||y)?.score??null,ratingFrom:x?.rating??null,ratingTo:y?.rating??null,opDelta:null};
 };
 const changes=new Map([...beforeCharts,...added].map(c=>[chartKey(c),compare(chartKey(c))]).filter(([,r])=>r.delta||r.from===null||r.to===null));

 // 每首歌只有一张谱面计入玩家 OP；变化记到造成它的那张谱面上，各行相加等于总变化。
 const [countedFrom,countedTo]=[from,to].map(rows=>selectPlayerOPCharts(rows).earned);
 for(const id of new Set([...countedFrom.keys(),...countedTo.keys()])){
  const a=countedFrom.get(id),b=countedTo.get(id),row=(b&&changes.get(chartKey(b)))||(a&&changes.get(chartKey(a))),delta=(b?.op??0)-(a?.op??0);
  if(row&&delta)row.opDelta=delta;
 }

 const kept=to.filter(r=>fromRows.has(chartKey(r)));
 const mean=rows=>rows.length?rows.reduce((sum,r)=>sum+ratingUnits(r.rating),0)/(rows.length*100):null;
 const best30=pick=>{
  const a=pick(from),b=pick(kept),ranks=list=>new Map(list.map((r,i)=>[chartKey(r),i+1])),rankA=ranks(a),rankB=ranks(b);
  // 按换版本后的名次排列，掉出的接在后面；名次为 null 表示不在 B30 里。
  const rows=[...new Set([...rankB.keys(),...rankA.keys()])].map(k=>({...(changes.get(k)||compare(k)),rankFrom:rankA.get(k)??null,rankTo:rankB.get(k)??null}));
  return {from:mean(a),to:mean(b),rows};
 };
 return {
  changes:[...changes.values()],
  // 全部 B30 不分新旧曲；版本 B30 只算旧曲。VERSE 之前的版本没有新旧曲之分。
  allB30:best30(rows=>customBest(rows,30,before.version)),
  versionB30:before.legacy?null:best30(rows=>bestSelection(rows,null,before.version,before.newVersions).bests),
  // 档案只有删除曲最后一个版本的定数。
  archivedConstants:archived&&beforeCharts.some(c=>lastVersion.get(Number(c.id))>before.version)
 };
}
