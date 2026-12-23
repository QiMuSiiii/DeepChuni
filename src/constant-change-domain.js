// 定数变化的计算：同样的成绩，从原版本换到目标版本后，定数、曲目和 B30 怎么变。
// before / after 是两个版本的 ratingScope()；deletedIds 是日服已删除的曲目。
function compareVersionImpact(beforeCatalog,afterCatalog,deletedIds,scores,preferences,{before,after}){
 const byKey=list=>new Map(list.map(c=>[chartKey(c),c])),chartVersion=c=>c.chartVersion??c.version;
 // 日服曲库只列现存曲目，removedSongs 是当时还在、后来删掉的歌；早期版本的歌单本来就是完整的。
 const japanese=catalogBaseRegion(beforeCatalog)==='jp';
 const load=(catalog,version)=>{
  const charts=byKey(chartsForCatalog(japanese?{...catalog,songs:[...catalog.songs.filter(s=>!s.deleted),...(catalog.removedSongs||[])]}:catalog));
  // 曲库会给更新的歌也带上定数，版本号更大的不算这个版本的歌。
  const present=c=>Number.isFinite(c?.constant)&&chartVersion(c)<=version;
  return {charts,version,present,songs:new Set([...charts.values()].filter(present).map(c=>c.id))};
 };
 const start=load(beforeCatalog,before.version),target=load(afterCatalog,after.version),beforeCharts=start.charts,afterCharts=target.charts;
 // present 收录；missing 收录但缺定数；absent 当时还没有；deleted 已删除；withdrawn 以前收录过、这个版本没有，后来又回来。
 const status=({charts,version,present,songs},k)=>{
  const own=charts.get(k),c=own||beforeCharts.get(k)||afterCharts.get(k);
  if(present(own))return 'present';
  if(own?.constantEvidenceType==='missing')return 'missing';
  // 旧曲后来追加的 ULTIMA 沿用原曲版本号：歌在而谱面不在，就是当时还没追加。ULTIMA 从 NEW 开始才有。
  if(chartVersion(c)>version||(c.level_index===4&&(version<20000||songs.has(c.id))))return 'absent';
  return deletedIds.has(Number(c.id))?'deleted':'withdrawn';
 };
 const statusFrom=k=>status(start,k),statusTo=k=>status(target,k);
 const startCharts=[...beforeCharts.values()].filter(c=>statusFrom(chartKey(c))==='present');
 const added=[...afterCharts.values()].filter(c=>statusTo(chartKey(c))==='present'&&statusFrom(chartKey(c))!=='present');
 // 换到目标版本：换上新定数，去掉那时没有的谱面；只是缺定数的沿用原定数，不能算成损失。
 const moved=startCharts.flatMap(c=>{
  const state=statusTo(chartKey(c));
  if(state==='missing')return [c];
  if(state!=='present')return [];
  const t=afterCharts.get(chartKey(c));
  return [{...c,constant:t.constant,level:t.level,maxOp:t.maxOp}];
 });
 // 两边各用自己版本的 Rating 算法：NEW 之前的上限是定数 +2.0，之后是 +2.15。
 const [from,to]=[[startCharts,before],[[...moved,...added],after]].map(([charts,scope])=>rowsForCharts(charts,scores,preferences,scope.selectedVersion));
 const fromRows=byKey(from),toRows=byKey(to);
 const compare=k=>{
  const fromStatus=statusFrom(k),toStatus=statusTo(k),a=beforeCharts.get(k),b=afterCharts.get(k),c=fromStatus==='present'?a:b,x=fromRows.get(k),y=toRows.get(k);
  const constantFrom=fromStatus==='present'?a.constant:null,constantTo=toStatus==='present'?b.constant:null;
  return {key:k,id:c.id,level_index:c.level_index,title:c.title,level:c.level,from:constantFrom,to:constantTo,fromStatus,toStatus,
   delta:constantFrom===null||constantTo===null?0:Math.round((constantTo-constantFrom)*10)/10,
   played:!!(x||y)?.played,score:(x||y)?.score??null,ratingFrom:x?.rating??null,ratingTo:y?.rating??null,opDelta:null};
 };
 const changes=new Map([...startCharts,...added].map(c=>[chartKey(c),compare(chartKey(c))]).filter(([,r])=>r.delta||r.from===null||r.to===null));

 // 每首歌只有一张谱面计入玩家 OP；变化记到造成它的那张谱面上，各行相加等于总变化。
 const [countedFrom,countedTo]=[from,to].map(rows=>selectPlayerOPCharts(rows).earned);
 for(const id of new Set([...countedFrom.keys(),...countedTo.keys()])){
  const a=countedFrom.get(id),b=countedTo.get(id),row=(b&&changes.get(chartKey(b)))||(a&&changes.get(chartKey(a))),delta=(b?.op??0)-(a?.op??0);
  if(row&&delta)row.opDelta=delta;
 }

 const mean=rows=>rows.length?rows.reduce((sum,r)=>sum+ratingUnits(r.rating),0)/(rows.length*100):null;
 const best30=pick=>{
  const a=pick(from),b=pick(to),ranks=list=>new Map(list.map((r,i)=>[chartKey(r),i+1])),rankA=ranks(a),rankB=ranks(b);
  // 按换版本后的名次排列，掉出的接在后面；名次为 null 表示不在 B30 里。
  const rows=[...new Set([...rankB.keys(),...rankA.keys()])].map(k=>({...(changes.get(k)||compare(k)),rankFrom:rankA.get(k)??null,rankTo:rankB.get(k)??null}));
  return {from:mean(a),to:mean(b),rows};
 };
 return {
  changes:[...changes.values()],
  sameRating:isParadiseLostRating120(before.selectedVersion)===isParadiseLostRating120(after.selectedVersion),
  // 两边都只取原版本为止的歌，更新的歌换代后算新曲。全部 B30 不分新旧曲；版本 B30 只算旧曲。VERSE 之前的版本没有新旧曲之分。
  allB30:best30(rows=>customBest(rows,30,before.version)),
  versionB30:before.legacy?null:best30(rows=>bestSelection(rows,null,before.version,before.newVersions).bests)
 };
}

// 两个所选版本的先后和称呼。先后只看实际稼动日期，不看版本号：国服 2027 用 X-VERSE-X 的定数，却晚于日服 MATE。
// 国服版本的收录情况只有国服曲库才有；在其他曲库里是按日服资料推算的（inferred），一律用中性说法。
function versionRelation(from,to,base){
 const a=gameVersionInfo(from),b=gameVersionInfo(to),server=v=>v?.baseVersion?'国服':'日服';
 const inferred=base!=='cn'&&[a,b].some(v=>v?.baseVersion),cross=!inferred&&server(a)!==server(b);
 const order=inferred||!a?.launched||!b?.launched?0:a.launched<b.launched?1:a.launched>b.launched?-1:0;
 const [fromName,toName]=cross?[server(a),server(b)]:order>0?['旧版','新版']:order<0?['新版','旧版']:['左侧','右侧'];
 return {order,cross,inferred,chinese:!!(a?.baseVersion&&b?.baseVersion),from:fromName,to:toName,deleted:base==='jp'?'已删除':'日服已删'};
}

// 只在一个版本有定数的谱面怎么说。日服首发，日服没有就是当时还没有；国服没有则可能只是进度不同，不推断原因。
function inclusionLabel(r,{order,cross,inferred,from,to,deleted}){
 const gone=r.to===null,side=gone?to:from,state=gone?r.toStatus:r.fromStatus,absent=side+'未收录';
 if(state==='missing')return side+'缺定数';
 if(inferred||side==='国服')return absent;
 if(state==='deleted'&&cross)return gone?deleted:'国服仍收录';
 if(state==='absent')return gone?(order<0?'旧版尚未收录':absent):order>0?'新增':absent;
 if(cross||!order)return absent;
 return gone?(order>0?deleted:absent):order>0?'重新收录':'旧版仍收录';
}
