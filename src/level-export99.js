// Grade sheets & Constant Chart Tables use the whole selected library, independently of search, paging and B50 membership.
function levelExportLevels99(all){
 return [...new Set((all||[]).filter(r=>r.level_index>=0&&r.level_index<=4).map(r=>String(r.level||'')).filter(s=>/^\d{1,2}\+?$/.test(s)))].sort((a,b)=>parseInt(a)-parseInt(b)||(a.endsWith('+')?1:0)-(b.endsWith('+')?1:0));
}
const LEVEL_EXPORT_DIFF_LABELS143=['BAS','ADV','EXP','MAS','ULT'];
function levelExportNormalizeDiffs143(difficulties){
 if(!Array.isArray(difficulties))return [0,1,2,3,4];
 const parsed=[];
 for(const v of difficulties){
  if(typeof v==='number'&&Number.isInteger(v)&&v>=0&&v<=4)parsed.push(v);
  else if(typeof v==='string'&&/^[0-4]$/.test(v.trim()))parsed.push(Number(v.trim()));
 }
 return [...new Set(parsed)].sort((a,b)=>a-b);
}
function parseExportConstRange182(rawRange){
 const parseVal=v=>{
  if(v===null||v===undefined||v==='')return null;
  const n=Number(String(v).trim());
  if(!Number.isFinite(n))return null;
  return Math.max(1,Math.min(17,Math.round(n*10)/10));
 };
 let a=parseVal(rawRange?.min),b=parseVal(rawRange?.max);
 if(a===null&&b===null)throw Error('请输入有效的定数范围（例如 15.0 – 15.2）');
 if(a===null)a=b;
 if(b===null)b=a;
 const min=Math.min(a,b),max=Math.max(a,b);
 const tag=min===max?min.toFixed(1):(min.toFixed(1)+'–'+max.toFixed(1));
 const fileTag=min===max?min.toFixed(1):(min.toFixed(1)+'-'+max.toFixed(1));
 return {min,max,tag,fileTag};
}
function fittedModeNormalize209(raw){
 const v=String(raw||'').trim().toLowerCase();
 return v==='site'||v==='ext'||v==='hyb'?v:'';
}
function fittedLevelBounds209(level){
 const m=String(level||'').trim().match(/^(\d{1,2})(\+)?$/);
 if(!m)return null;
 const base=Number(m[1]),plus=Boolean(m[2]);
 if(!Number.isInteger(base)||base<1||base>16)return null;
 if(base===16)return {min:16.0,max:16.999};
 return plus?{min:base+0.5,max:base+0.999}:{min:base,max:base+0.499};
}
function fittedBucketKey209(val){
 return (Math.floor(Number(val)*10+1e-6)/10).toFixed(1);
}
function fittedPillAccent209(row){
 if(row?.deleted)return {border:'#f59e0b',bg:'rgba(28,22,12,0.88)',fg:'#fde68a'};
 if(typeof fittedDeltaTier189==='function'&&Number.isFinite(row?.fittedDelta)){
  const tier=fittedDeltaTier189(row.fittedDelta);
  if(tier.id==='dry')return {border:'#f87171',bg:'rgba(69,10,10,0.88)',fg:'#fecaca'};
  if(tier.id==='hard')return {border:'#fbbf24',bg:'rgba(69,36,6,0.88)',fg:'#fde68a'};
  if(tier.id==='soft')return {border:'#34d399',bg:'rgba(6,52,38,0.88)',fg:'#a7f3d0'};
  if(tier.id==='water')return {border:'#38bdf8',bg:'rgba(8,38,66,0.88)',fg:'#bae6fd'};
 }
 return {border:'rgba(255,255,255,0.62)',bg:'rgba(15,23,42,0.86)',fg:'#ffffff'};
}
function exportNormalizeGenres316(raw){
 if(!Array.isArray(raw)||!raw.length)return [];
 const seen=new Set(),out=[];
 for(const item of raw){
  const key=typeof normalizeGenreKey108==='function'?normalizeGenreKey108(item):String(item||'').trim();
  if(key&&!seen.has(key)){seen.add(key);out.push(key);}
 }
 if(typeof CANONICAL_GENRES108!=='undefined'&&Array.isArray(CANONICAL_GENRES108)&&out.length>=CANONICAL_GENRES108.length&&CANONICAL_GENRES108.every(g=>seen.has(g.id)))return [];
 return out;
}
function exportNormalizeSongVersions316(raw){
 if(!Array.isArray(raw)||!raw.length)return [];
 const seen=new Set(),out=[];
 for(const item of raw){
  const n=Number(item);
  if(Number.isFinite(n)&&n>0&&!seen.has(n)){seen.add(n);out.push(n);}
 }
 return out.sort((a,b)=>b-a);
}
function exportRowMatchesSongVersions316(row,verSet){
 if(!verSet||!verSet.size)return true;
 const sv=Number(row?.songVersion??row?.version);
 return Number.isFinite(sv)&&verSet.has(sv);
}
function exportSongVersionName316(ver){
 const n=Number(ver);
 const def=typeof CONSTANT_VERSIONS!=='undefined'&&Array.isArray(CONSTANT_VERSIONS)?CONSTANT_VERSIONS.find(v=>Number(v.version)===n):null;
 if(def&&typeof versionLabel==='function')return versionLabel(def);
 if(def)return def.version===10000?'ORIGIN':String(def.title||n).replace(/^CHUNITHM\s+/i,'');
 if(typeof RESERVED_GAME_VERSIONS!=='undefined'&&Array.isArray(RESERVED_GAME_VERSIONS)){
  const rv=RESERVED_GAME_VERSIONS.find(v=>Number(v.version)===n);
  if(rv)return String(rv.short||rv.title||n).replace(/^CHUNITHM\s+/i,'');
 }
 return String(ver);
}
function exportFilterSummary316(genres,songVersions,region){
 const parts=[];
 if(Array.isArray(genres)&&genres.length){
  const names=genres.map(g=>typeof genreDisplayLabel108==='function'?genreDisplayLabel108(g,region):String(g));
  parts.push('种类:'+(names.length<=2?names.join('+'):(names[0]+'等'+names.length+'类')));
 }
 if(Array.isArray(songVersions)&&songVersions.length){
  const names=songVersions.map(exportSongVersionName316);
  parts.push('版本:'+(names.length<=2?names.join('+'):(names[0]+'等'+names.length+'版')));
 }
 return parts.join(' · ');
}
function levelExportSelection99(all,level,opts={}){
 const scoreOrder=level==='all-score-desc'?'desc':level==='all-score-asc'?'asc':null;
 const isConstRange=level==='const-range';
 const constRange=isConstRange?parseExportConstRange182(opts?.constRange):null;
 if(!scoreOrder&&!isConstRange&&!/^\d{1,2}\+?$/.test(String(level||'')))throw Error('请选择乐曲等级');
 const options=opts&&typeof opts==='object'?opts:{};
 const fittedMode=fittedModeNormalize209(options.fittedMode);
 const opContribOnly=Boolean(options.opContribOnly);
 const fittedBounds=fittedMode&&!scoreOrder&&!isConstRange?fittedLevelBounds209(level):null;
 const playedOnly=Boolean(options.playedOnly);
 const difficulties=levelExportNormalizeDiffs143(options.difficulties);
 const genres=exportNormalizeGenres316(options.genres);
 const songVersions=exportNormalizeSongVersions316(options.songVersions);
 const songVerSet=songVersions.length?new Set(songVersions):null;
 const diffSet=new Set(difficulties);
 const isAllDiffs=difficulties.length===5;
 const diffTag=!isAllDiffs&&difficulties.length?difficulties.map(i=>LEVEL_EXPORT_DIFF_LABELS143[i]).join('+'):'';
 const isPlayed=row=>row.played!==false&&Number.isInteger(row.score);
 const scoreOf=row=>isPlayed(row)?row.score:-1;
 const byScore=(a,b,direction=-1)=>Number(isPlayed(b))-Number(isPlayed(a))
  ||direction*(scoreOf(a)-scoreOf(b))
  ||String(a.title||'').localeCompare(String(b.title||''),'zh-CN')||a.id-b.id||a.level_index-b.level_index;
 const charts=new Map();
 for(const row of all||[]){
  if(!Number.isInteger(row.level_index)||row.level_index<0||row.level_index>4||!diffSet.has(row.level_index))continue;
  if(genres.length&&(typeof matchesGenreFilter108==='function'?!matchesGenreFilter108(row.genre,genres):!genres.includes(row.genre)))continue;
  if(songVerSet&&!exportRowMatchesSongVersions316(row,songVerSet))continue;
  let item=row;
  if(fittedMode){
   const fv=typeof fittedConstantValue188==='function'?fittedConstantValue188(row.id,row.level_index,fittedMode,row):null;
   if(!Number.isFinite(fv))continue;
   if(isConstRange){
    const bk=Math.floor(fv*10+1e-6)/10;
    if(bk<constRange.min-1e-6||bk>constRange.max+1e-6)continue;
   }else if(fittedBounds){
    if(fv<fittedBounds.min-1e-6||fv>fittedBounds.max+1e-6)continue;
   }
   const offC=Number.isFinite(row.constant)?row.constant:null;
   item={...row,fittedConstant:fv,officialConstant:offC,fittedDelta:offC!=null?Number((fv-offC).toFixed(2)):null,fittedMode};
  }else if(isConstRange){
   if(!Number.isFinite(row.constant)||row.constant<constRange.min-1e-6||row.constant>constRange.max+1e-6)continue;
  }else if(!scoreOrder&&String(row.level)!==String(level)){
   continue;
  }
  const key=chartKey(item),prior=charts.get(key);
  if(!prior||scoreOf(item)>scoreOf(prior))charts.set(key,item);
 }
 const buckets=new Map();
 let allMatched=[...charts.values()];
 if(opContribOnly){
  const fullNormal=(all||[]).filter(r=>!r.unmatched&&Number.isInteger(r.level_index)&&r.level_index>=0&&r.level_index<5);
  allMatched=typeof playerOPContributionRows101==='function'
   ?playerOPContributionRows101(allMatched,fullNormal)
   :allMatched.filter(r=>!r.opLocked&&Number.isFinite(r.maxOp)&&r.maxOp>0);
 }
 const rows=playedOnly?allMatched.filter(isPlayed):allMatched;
 if(isConstRange&&rows.length>600)throw Error(`自定义定数范围包含 ${rows.length} 张谱面（单图上限 600 张），请缩小定数范围`);
 let opSummary=null;
 if(opContribOnly&&typeof selectPlayerOPCharts==='function'&&typeof sumOP==='function'){
  const picked=selectPlayerOPCharts(rows.filter(r=>!r.opLocked&&Number.isFinite(r.maxOp)&&r.maxOp>0));
  const opVal=sumOP([...picked.earned.values()].map(r=>Number.isFinite(r.op)?r.op:0));
  const maxVal=sumOP([...picked.maximum.values()].map(r=>r.maxOp));
  opSummary={op:opVal,max:maxVal,pct:maxVal>0?(opVal/maxVal)*100:0,gap:Math.max(0,maxVal-opVal)};
 }
 const orderLabel=scoreOrder==='asc'?'分数升序':'分数降序';
 let groups;
 if(scoreOrder){
  groups=rows.length?[{label:orderLabel,rows:rows.slice().sort((a,b)=>byScore(a,b,scoreOrder==='asc'?1:-1))}]:[];
 }else if(fittedMode){
  for(const row of rows){const key=fittedBucketKey209(row.fittedConstant);if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(row);}
  groups=[...buckets].sort(([a],[b])=>Number(b)-Number(a)).map(([constant,items])=>({
   constant,label:constant,
   rows:items.sort((a,b)=>(b.fittedConstant-a.fittedConstant)||byScore(a,b))
  }));
 }else{
  for(const row of rows){const key=Number.isFinite(row.constant)?row.constant.toFixed(1):'unknown';if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(row);}
  groups=[...buckets].sort(([a],[b])=>a==='unknown'?1:b==='unknown'?-1:Number(b)-Number(a)).map(([constant,items])=>({constant,label:constant==='unknown'?'定数未知':constant,rows:items.sort((a,b)=>byScore(a,b))}));
 }
 const played=rows.filter(isPlayed);
 const fitShort=fittedMode?(typeof fittedModeLabel188==='function'?fittedModeLabel188(fittedMode,true):fittedMode):'';
 const labelParts=scoreOrder
  ?['全部等级',...(opContribOnly?['计入 OP']:[]),...(fittedMode?[`拟合(${fitShort})`]:[]),...(diffTag?[diffTag]:[]),orderLabel,...(playedOnly?['仅已游玩']:[])]
  :[isConstRange?((fittedMode?'拟合定数 ':'定数 ')+constRange.tag):('LEVEL '+level),...(opContribOnly?['计入 OP']:[]),...(diffTag?[diffTag]:[]),fittedMode?(playedOnly?`拟合(${fitShort})·仅已游玩`:`拟合分数列表 (${fitShort})`):(opContribOnly?(playedOnly?'OP 谱面·仅已游玩':'OP 谱面列表'):(playedOnly?'仅已游玩':'分数列表'))];
 return {custom:true,fittedMode,opContribOnly,opSummary,isConstRange,constRange,label:labelParts.join(' · '),level:scoreOrder?'all':(isConstRange?constRange.tag:String(level)),scoreOrder,playedOnly,difficulties,genres,songVersions,groups,levelCounts:{total:rows.length,played:played.length,sssp:played.filter(r=>r.score>=1009000).length,sss:played.filter(r=>r.score>=1007500).length,aj:played.filter(r=>['alljustice','alljusticecritical'].includes(r.full_combo)).length,fc:played.filter(r=>['fullcombo','alljustice','alljusticecritical'].includes(r.full_combo)).length}};
}
function levelExportImagePage(model,page){
 if(!model.scoreOrder)return model;
 const rows=model.groups[0]?.rows||[],perImage=384;
 const pageCount=Math.max(1,Math.ceil(rows.length/perImage));
 page=Math.max(1,Math.min(pageCount,page));
 const offset=(page-1)*perImage;
 const imageRows=rows.slice(offset,offset+perImage);
 return {...model,page,pageCount,groups:imageRows.length?[{label:offset+1+'–'+(offset+imageRows.length),rows:imageRows}]:[]};
}
function constTableSelection126(all,level,opts={}){
 const isConstRange=level==='const-range';
 const constRange=isConstRange?parseExportConstRange182(opts?.constRange):null;
 if(!isConstRange&&!/^\d{1,2}\+?$/.test(String(level||'')))throw Error('请选择乐曲等级');
 const fittedMode=fittedModeNormalize209(opts?.fittedMode);
 const fittedBounds=fittedMode&&!isConstRange?fittedLevelBounds209(level):null;
 const genres=exportNormalizeGenres316(opts?.genres);
 const songVersions=exportNormalizeSongVersions316(opts?.songVersions);
 const songVerSet=songVersions.length?new Set(songVersions):null;
 const charts=new Map();
 for(const row of all||[]){
  if(row.level_index<0||row.level_index>4)continue;
  if(genres.length&&(typeof matchesGenreFilter108==='function'?!matchesGenreFilter108(row.genre,genres):!genres.includes(row.genre)))continue;
  if(songVerSet&&!exportRowMatchesSongVersions316(row,songVerSet))continue;
  let item=row;
  if(fittedMode){
   const fv=typeof fittedConstantValue188==='function'?fittedConstantValue188(row.id,row.level_index,fittedMode,row):null;
   if(!Number.isFinite(fv))continue;
   if(isConstRange){
    const bk=Math.floor(fv*10+1e-6)/10;
    if(bk<constRange.min-1e-6||bk>constRange.max+1e-6)continue;
   }else if(fittedBounds){
    if(fv<fittedBounds.min-1e-6||fv>fittedBounds.max+1e-6)continue;
   }
   const offC=Number.isFinite(row.constant)?row.constant:null;
   item={...row,fittedConstant:fv,officialConstant:offC,fittedDelta:offC!=null?Number((fv-offC).toFixed(2)):null,fittedMode};
  }else if(isConstRange){
   if(!Number.isFinite(row.constant)||row.constant<constRange.min-1e-6||row.constant>constRange.max+1e-6)continue;
  }else if(String(row.level)!==String(level)){
   continue;
  }
  const key=chartKey(item),prior=charts.get(key);
  if(!prior||(Number.isInteger(item.score)?item.score:-1)>(Number.isInteger(prior.score)?prior.score:-1))charts.set(key,item);
 }
 const buckets=new Map(),rows=[...charts.values()];
 if(isConstRange&&rows.length>600)throw Error(`自定义定数范围包含 ${rows.length} 张谱面（单图上限 600 张），请缩小定数范围`);
 let groups;
 if(fittedMode){
  for(const row of rows){const key=fittedBucketKey209(row.fittedConstant);if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(row);}
  groups=[...buckets].sort(([a],[b])=>Number(b)-Number(a)).map(([constant,items])=>({
   constant,label:constant,
   rows:items.sort((a,b)=>(b.fittedConstant-a.fittedConstant)||(b.level_index-a.level_index)||String(a.title||'').localeCompare(String(b.title||''),'ja')||a.id-b.id)
  }));
 }else{
  for(const row of rows){const key=Number.isFinite(row.constant)?row.constant.toFixed(1):'unknown';if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(row);}
  groups=[...buckets].sort(([a],[b])=>a==='unknown'?1:b==='unknown'?-1:Number(b)-Number(a)).map(([constant,items])=>({
   constant,
   label:constant==='unknown'?'待核实':constant,
   rows:items.sort((a,b)=>(b.level_index-a.level_index)||String(a.title||'').localeCompare(String(b.title||''),'ja')||a.id-b.id)
  }));
 }
 const knownConsts=rows.map(r=>fittedMode?r.fittedConstant:r.constant).filter(Number.isFinite);
 const minConst=knownConsts.length?Math.min(...knownConsts):null;
 const maxConst=knownConsts.length?Math.max(...knownConsts):null;
 const diffCounts=[0,0,0,0,0];
 for(const r of rows)if(r.level_index>=0&&r.level_index<=4)diffCounts[r.level_index]++;
 const played=rows.filter(r=>r.played!==false&&Number.isInteger(r.score));
 const fitShort=fittedMode?(typeof fittedModeLabel188==='function'?fittedModeLabel188(fittedMode,true):fittedMode):'';
 return {
  custom:true,
  fittedMode,
  isConstRange,
  constRange,
  overlayScores:Boolean(opts.overlayScores),
  label:fittedMode
   ?(isConstRange?(`拟合定数 ${constRange.tag} · 定数表 (${fitShort})`):(`LV ${level} · 拟合定数表 (${fitShort})`))
   :(isConstRange?('定数 '+constRange.tag+' · 定数表'):('LV '+level+' · 定数表')),
  level:isConstRange?constRange.tag:String(level),
  genres,
  songVersions,
  groups,
  diffCounts,
  minConst,
  maxConst,
  levelCounts:{total:rows.length,played:played.length,sssp:played.filter(r=>r.score>=1009000).length,sss:played.filter(r=>r.score>=1007500).length,aj:played.filter(r=>['alljustice','alljusticecritical'].includes(r.full_combo)).length,fc:played.filter(r=>['fullcombo','alljustice','alljusticecritical'].includes(r.full_combo)).length}
 };
}

function levelCanvasGeometry99(model){
 const width=1440,pad=42,gap=13,columns=8,cardWidth=(width-pad*2-gap*(columns-1))/columns,cardHeight=198;
 const topPad=model.theme==='mate'?36:24;
 const brandH=84;
 const headH=268;
 const footerBand=model.theme==='mate'?96:78;
 const height=Math.max(760,topPad+brandH+16+headH+26+model.groups.reduce((n,g)=>n+68+Math.ceil(g.rows.length/columns)*(cardHeight+gap)+22,0)+footerBand);
 const requested=1920;
 // Keep a single complete image strictly within iOS WebKit <=15M px ceiling; never truncate charts.
 const fit197=typeof fitCanvasPixels197==='function'?fitCanvasPixels197(width,height,requested):{width:Math.max(1,Math.floor(Math.min(requested,15600*width/height,Math.sqrt(14800000*width/height)))),height:0};
 const outputWidth=fit197.width;
 const outputHeight=fit197.height||Math.max(1,Math.floor(height*outputWidth/width));
 return {width,height,pad,gap,columns,cardWidth,cardHeight,topPad,brandH,headH,outputWidth,outputHeight,requested};
}

function levelRankTag126(score){
 if(!Number.isInteger(score))return null;
 if(score>=1009000)return {label:'SSS+',bg:'linear',fg:'#ffffff'};
 if(score>=1007500)return {label:'SSS',bg:'#d99b18',fg:'#fffdf2'};
 if(score>=1005000)return {label:'SS+',bg:'#e07a22',fg:'#ffffff'};
 if(score>=1000000)return {label:'SS',bg:'#c98b32',fg:'#ffffff'};
 if(score>=990000)return {label:'S+',bg:'#4385d8',fg:'#ffffff'};
 if(score>=975000)return {label:'S',bg:'#3a9b78',fg:'#ffffff'};
 if(score>=950000)return {label:'AAA',bg:'#6e768a',fg:'#ffffff'};
 return {label:'AA-',bg:'#64748b',fg:'#ffffff'};
}

function levelCanvasCard99(ctx,row,x,y,w,h,image,theme,showLevel=false,opts=null){
 const t=theme||shareExportThemeSpec108('xvx');
 const isDark=Boolean(t.isDark);
 const unplayed=row.played===false||!Number.isInteger(row.score);
 const trophyMode=Boolean(opts?.trophyMode);
 const trophyAchieved=trophyMode&&Boolean(row.achieved);
 const trophyLocked=trophyMode&&!trophyAchieved;
 const diffCol=COLORS[row.level_index]||'#8b5cf6';
 const lampKey=row.score===1010000?'alljusticecritical':row.full_combo;
 const isAjc=!unplayed&&lampKey==='alljusticecritical';
 const isSssp=!unplayed&&row.score>=1009000;
 const lamp={fullcombo:['FC','#059669','#ffffff'],alljustice:['AJ','#f59e0b','#2a1604'],alljusticecritical:['AJC','#ec4899','#ffffff']}[lampKey];
 const hasLamp=Boolean(lamp&&!unplayed);

 // Elevated Card Surface with refined depth shadow (24K glossy champagne enamel for 'mystery')
 if(t.id==='mystery'&&typeof mysteryDrawEnamelCard232==='function'){
  mysteryDrawEnamelCard232(ctx,x,y,w,h,16,opts?.images||null,{corners:true,sparks:isAjc,sparkSize:11});
 }else{
  ctx.save();
  ctx.shadowColor=isAjc?'rgba(236,72,153,0.24)':isSssp?'rgba(139,92,246,0.20)':t.cardShadow;
  ctx.shadowBlur=isAjc?16:isSssp?14:11;
  ctx.shadowOffsetY=4;
  const cardGrad=ctx.createLinearGradient(x,y,x,y+h);
  cardGrad.addColorStop(0,t.cardBgTop);cardGrad.addColorStop(1,t.cardBgBot||t.cardBg||t.cardBgTop);
  ctx.fillStyle=cardGrad;
  shareCanvasRound(ctx,x,y,w,h,16);ctx.fill();
  ctx.restore();
 }

 ctx.save();
 shareCanvasRound(ctx,x,y,w,h,16);ctx.clip();

 // Top Difficulty Accent Rim (metallic crimson-obsidian blade for ULT)
 if(row.level_index===4){
  const ug=ctx.createLinearGradient(x,y,x+w,y);
  ug.addColorStop(0,'#ff2e63');ug.addColorStop(0.5,'#23142e');ug.addColorStop(1,'#ff2e63');
  ctx.fillStyle=ug;
 }else{
  ctx.fillStyle=diffCol;
 }
 ctx.fillRect(x,y,w,4);

 // Crisp Square Jacket with tight zero-waste margin
 const jPad=6,jSize=w-jPad*2,jx=x+jPad,jy=y+7;
 if(unplayed)ctx.globalAlpha=isDark?0.34:0.40;
 else if(trophyLocked)ctx.globalAlpha=isDark?0.56:0.60;
 shareCanvasImage(ctx,image,jx,jy,jSize,jSize,true,10);
 ctx.globalAlpha=1;

 // Full-Width Dark Glass Title Scrim along Bottom of Jacket
 ctx.save();
 shareCanvasRound(ctx,jx,jy,jSize,jSize,10);ctx.clip();
 const titleMask=ctx.createLinearGradient(0,jy+jSize-44,0,jy+jSize);
 titleMask.addColorStop(0,'rgba(8,12,24,0)');
 titleMask.addColorStop(0.38,'rgba(8,12,24,0.74)');
 titleMask.addColorStop(1,'rgba(8,12,24,0.95)');
 ctx.fillStyle=titleMask;
 ctx.fillRect(jx,jy+jSize-44,jSize,44);
 shareCanvasText(ctx,row.title||'',jx+6,jy+jSize-6,jSize-12,11.8,'#ffffff',800);
 ctx.restore();

 ctx.save();
 ctx.strokeStyle=isDark?'rgba(255,255,255,0.14)':'rgba(15,23,42,0.10)';
 ctx.lineWidth=1;
 shareCanvasRound(ctx,jx+0.5,jy+0.5,jSize-1,jSize-1,10);ctx.stroke();
 ctx.restore();

 // Official SEGA Rank & Lamp Sprite Textures — Placed cleanly BELOW jacket (ZERO face blocking!)
 const imgs204=opts?.images||null;
 const rkKey204=!unplayed&&typeof rankOf==='function'?rankOf(row):'';
 const rankSprite204=rkKey204&&imgs204?imgs204.get('rank:'+rkKey204):null;
 const lampSprite204=hasLamp&&imgs204?imgs204.get('lamp:'+lampKey):null;
 const rk=unplayed?null:levelRankTag126(row.score);

 // Top-Left on Jacket: Crisp two-decimal Fitted Constant pill and/or per-chart OP pill (zero face blocking!)
 let leftStackY=jy+3.5;
 if(Number.isFinite(row.fittedConstant)){
  const fp=fittedPillAccent209(row);
  shareCanvasPill108(ctx,row.fittedConstant.toFixed(2),jx+3.5,leftStackY,{align:'left',size:10.4,weight:900,height:18,padX:5.5,radius:5,bg:fp.bg,border:fp.border,color:fp.fg});
  leftStackY+=20;
 }
 if(opts?.opContribOnly&&Number.isFinite(row.maxOp)&&row.maxOp>0){
  const opNum=Number.isFinite(row.op)?row.op:0;
  const opStr=typeof opFixed==='function'?opFixed(opNum):opNum.toFixed(2);
  const fullOp=opNum>=row.maxOp-1e-6;
  shareCanvasPill108(ctx,'OP '+opStr,jx+3.5,leftStackY,{align:'left',size:9.6,weight:900,height:17,padX:5,radius:5,bg:fullOp?'rgba(190,24,93,0.90)':'rgba(15,23,42,0.86)',border:fullOp?'#fbcfe8':'rgba(125,211,252,0.68)',color:'#ffffff'});
 }
 // Top-Right on Jacket: ONLY compact Level / Trophy / Non-MASTER Difficulty tag (keeps artwork & faces unobstructed!)
 let rightStackY=jy+3.5;
 if(showLevel){
  const diff=['BAS','ADV','EXP','MAS','ULT'][row.level_index];
  shareCanvasPill108(ctx,diff+' '+(row.level||'—'),jx+jSize-3.5,rightStackY,{align:'right',size:9.8,weight:900,height:19,padX:5.5,radius:5,bg:'rgba(20,24,42,0.88)',border:'rgba(255,255,255,0.62)',color:'#ffffff'});
  rightStackY+=22;
 }else if(trophyMode){
  ctx.save();
  const stLabel=trophyAchieved?'✓ 达成':(unplayed?'未游玩':(opts?.reqShort||'待达标'));
  const lw=stLabel.length>=3?44:38,lh=19,lx=jx+jSize-lw-3.5,ly=rightStackY;
  ctx.fillStyle=trophyAchieved?'#059669':'rgba(30,41,59,0.88)';
  shareCanvasRound(ctx,lx,ly,lw,lh,5);ctx.fill();
  ctx.strokeStyle=trophyAchieved?'rgba(255,255,255,0.84)':'rgba(148,163,184,0.58)';ctx.lineWidth=1;ctx.stroke();
  ctx.textAlign='center';
  shareCanvasText(ctx,stLabel,lx+lw/2,ly+13.5,lw-6,9.8,trophyAchieved?'#ffffff':'#e2e8f0',900);
  ctx.restore();
  rightStackY+=22;
 }
 if(!showLevel&&row.level_index!==3){
  const diffShort=['BAS','ADV','EXP','MAS','ULT'][row.level_index]||'';
  if(diffShort){
   ctx.save();
   const dw=34,dh=17,dx=jx+jSize-dw-3.5,dy=rightStackY;
   ctx.fillStyle=row.level_index===4?'rgba(20,14,32,0.90)':diffCol;
   shareCanvasRound(ctx,dx,dy,dw,dh,5);ctx.fill();
   ctx.strokeStyle=row.level_index===4?'rgba(255,46,99,0.85)':'rgba(255,255,255,0.65)';ctx.lineWidth=1;ctx.stroke();
   ctx.textAlign='center';
   shareCanvasText(ctx,diffShort,dx+dw/2,dy+12.2,dw-4,9.5,'#ffffff',900);
   ctx.restore();
  }
 }

 // Compact Unified Footer Bar: Official Rank + Lamp Row -> Score (Zero Blank Gap & Zero Face Blocking!)
 const barY=jy+jSize+2,barH=h-(barY-y);
 const footGrad=ctx.createLinearGradient(x,barY,x,y+h);
 if(isDark){
  footGrad.addColorStop(0,'rgba(14,20,34,0.94)');footGrad.addColorStop(1,'rgba(9,13,24,0.98)');
 }else if(t.id==='mate'){
  footGrad.addColorStop(0,'rgba(255,251,238,0.96)');footGrad.addColorStop(1,'rgba(255,244,214,0.96)');
 }else{
  footGrad.addColorStop(0,'rgba(248,250,255,0.96)');footGrad.addColorStop(1,'rgba(238,244,255,0.96)');
 }
 ctx.fillStyle=footGrad;
 ctx.fillRect(x,barY,w,barH);
 ctx.fillStyle=isDark?'rgba(255,255,255,0.08)':'rgba(15,23,42,0.06)';
 ctx.fillRect(x,barY,w,1);

 const drawFooterSprite204=(img,sx,sy,maxW,targetH)=>{
  if(!img||!img.naturalWidth||!img.naturalHeight)return 0;
  let sh=targetH,sw=img.naturalWidth*(sh/img.naturalHeight);
  if(sw>maxW){sw=maxW;sh=img.naturalHeight*(sw/img.naturalWidth);}
  ctx.save();
  ctx.shadowColor=isDark?'rgba(0,0,0,0.55)':'rgba(15,23,42,0.20)';
  ctx.shadowBlur=3;ctx.shadowOffsetY=1;
  ctx.drawImage(img,sx,sy+(targetH-sh)/2,sw,sh);
  ctx.restore();
  return sw;
 };

 if(!unplayed){
  const badgeRowY=barY+3;
  const badgeRowH=13.2;
  const innerPad=5;
  const availW=w-innerPad*2;
  if(hasLamp){
   // Side-by-side official Rank (left) + Official Lamp (right), crisp 3px gap
   const slotW=(availW-3)/2;
   if(rankSprite204&&rankSprite204.naturalWidth){
    drawFooterSprite204(rankSprite204,x+innerPad,badgeRowY,slotW,badgeRowH);
   }else if(rk){
    ctx.save();
    ctx.fillStyle=rk.bg==='linear'?'#8b5cf6':rk.bg;
    shareCanvasRound(ctx,x+innerPad,badgeRowY,Math.min(slotW,44),badgeRowH,4);ctx.fill();
    ctx.textAlign='center';ctx.textBaseline='middle';
    shareCanvasText(ctx,rk.label,x+innerPad+Math.min(slotW,44)/2,badgeRowY+badgeRowH/2+0.5,40,9.5,rk.fg,900);
    ctx.restore();
   }
   if(lampSprite204&&lampSprite204.naturalWidth){
    const lw=Math.min(slotW,lampSprite204.naturalWidth*(badgeRowH/lampSprite204.naturalHeight));
    drawFooterSprite204(lampSprite204,x+w-innerPad-lw,badgeRowY,slotW,badgeRowH);
   }else if(lamp){
    ctx.save();
    const lw=38;
    ctx.fillStyle=lamp[1];
    shareCanvasRound(ctx,x+w-innerPad-lw,badgeRowY,lw,badgeRowH,4);ctx.fill();
    ctx.textAlign='center';ctx.textBaseline='middle';
    shareCanvasText(ctx,lamp[0],x+w-innerPad-lw/2,badgeRowY+badgeRowH/2+0.5,lw-4,9.5,lamp[2],900);
    ctx.restore();
   }
  }else{
   // Only Rank (no FC/AJ/AJC): center cleanly with slightly larger sprite
   if(rankSprite204&&rankSprite204.naturalWidth){
    const rw=Math.min(82,rankSprite204.naturalWidth*(14/rankSprite204.naturalHeight));
    drawFooterSprite204(rankSprite204,x+(w-rw)/2,badgeRowY-0.3,82,14);
   }else if(rk){
    ctx.save();
    const rw=44;
    ctx.fillStyle=rk.bg==='linear'?'#8b5cf6':rk.bg;
    shareCanvasRound(ctx,x+(w-rw)/2,badgeRowY,rw,badgeRowH,4);ctx.fill();
    ctx.textAlign='center';ctx.textBaseline='middle';
    shareCanvasText(ctx,rk.label,x+w/2,badgeRowY+badgeRowH/2+0.5,rw-4,9.5,rk.fg,900);
    ctx.restore();
   }
  }
  const scoreAreaTop=badgeRowY+badgeRowH+2;
  const scoreAreaH=Math.max(18,(y+h)-scoreAreaTop);
  const color=shareCanvasScoreColor108(ctx,row.score,x+10,scoreAreaTop,w-20,t);
  ctx.save();
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  shareCanvasText(ctx,Number(row.score).toLocaleString('en-US'),x+w/2,scoreAreaTop+scoreAreaH/2+0.5,w-12,20.5,color,900);
  ctx.restore();
 }else{
  ctx.save();
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  shareCanvasText(ctx,'未游玩',x+w/2,barY+barH/2+0.5,w-12,14.5,t.inkMuted,900);
  ctx.restore();
 }
 ctx.restore();

 // Prestige Outer Rim (AJC rose-gold gradient, trophy achieved emerald glow, SSS+ violet-cyan sheen, default clean border)
 ctx.save();
 if(isAjc){
  const rg=ctx.createLinearGradient(x,y,x+w,y+h);
  rg.addColorStop(0,'#ec4899');rg.addColorStop(0.5,'#facc15');rg.addColorStop(1,'#38bdf8');
  ctx.strokeStyle=rg;ctx.lineWidth=2.2;
 }else if(trophyAchieved){
  ctx.strokeStyle=isDark?'rgba(52,211,153,0.72)':'rgba(16,185,129,0.68)';ctx.lineWidth=2.0;
 }else if(isSssp&&!trophyLocked){
  ctx.strokeStyle=isDark?'rgba(52,245,181,0.62)':'rgba(124,58,237,0.52)';ctx.lineWidth=1.9;
 }else{
  ctx.strokeStyle=t.cardBorder;ctx.lineWidth=1.3;
 }
 shareCanvasRound(ctx,x,y,w,h,16);ctx.stroke();
 ctx.restore();
}

async function levelExportRender99(model,layout,onProgress,signal){
 const t=shareExportThemeSpec108(model.theme);
 const g=levelCanvasGeometry99(model),{width,height,pad,gap,columns,cardWidth,cardHeight,topPad,brandH,headH}=g;
 const canvas=document.createElement('canvas');canvas.width=g.outputWidth;canvas.height=g.outputHeight;
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('当前设备无法生成图片，请刷新重试');
 const images=await shareExportLoadAssets(model,onProgress,signal);canvas.exportMissing103=images.missingJackets103;ctx.scale(canvas.width/width,canvas.height/height);

 shareCanvasThemeBackdrop108(ctx,model.theme,images,width,height);

 // 1. Crisp Studio Top Brand Strip (matches Flagship OP Report & B50 hierarchy!)
 const brandY=topPad;
 const logo=images.get('logo');
 let titleX=pad;
 if(logo&&logo.naturalWidth&&logo.naturalHeight){
  if(model.theme==='mate'){
   ctx.save();
   const halo=ctx.createRadialGradient(pad+96,brandY+38,12,pad+96,brandY+38,118);
   halo.addColorStop(0,'rgba(255,255,255,0.90)');halo.addColorStop(0.65,'rgba(255,252,236,0.52)');halo.addColorStop(1,'rgba(255,255,255,0)');
   ctx.fillStyle=halo;ctx.fillRect(pad-24,brandY-16,240,112);
   ctx.restore();
  }
  ctx.save();ctx.shadowColor=t.isDark?'rgba(0,0,0,0.48)':'rgba(36,24,80,0.22)';ctx.shadowBlur=10;ctx.shadowOffsetY=2;
  const placed=shareCanvasImageContain108(ctx,logo,pad,brandY+2,196,76,0,0.5);
  ctx.restore();
  titleX=pad+Math.ceil(placed.w)+20;
  ctx.fillStyle=t.pillBorder;
  shareCanvasRound(ctx,titleX-11,brandY+16,2.5,46,2);ctx.fill();
 }
 const regTxt=shareExportRegionLabel108(model.region);
 const headLabel143=model.label||(model.scoreOrder?'全部等级 · 分数降序':'LEVEL '+model.level+' · 分数列表');
 let rCursor=width-pad;
 const pDate=shareCanvasPill108(ctx,model.date||'',rCursor,brandY+22,{align:'right',size:14.5,weight:800,height:34,padX:13,bg:t.pillBg,border:t.pillBorder,color:t.inkSub});
 rCursor=pDate.x-8;
 const pScope=shareCanvasPill108(ctx,`${regTxt} · ${model.versionName}`,rCursor,brandY+22,{align:'right',size:15,weight:800,height:34,padX:14,bg:t.pillBg,border:t.pillBorder,color:t.pillText});
 rCursor=pScope.x-8;
 const pTheme=shareCanvasPill108(ctx,t.name,rCursor,brandY+22,{align:'right',size:15,weight:900,height:34,padX:14,bg:t.pillBg,border:t.sectionAccent,color:t.sectionAccent});
 const maxHeadW=Math.max(220,pTheme.x-titleX-18);
 shareCanvasText(ctx,headLabel143,titleX,brandY+38,maxHeadW,31,t.headerInk||t.ink,900);
 const footDiffTag143=Array.isArray(model.difficulties)&&model.difficulties.length>0&&model.difficulties.length<5?model.difficulties.map(i=>LEVEL_EXPORT_DIFF_LABELS143[i]).filter(Boolean).join('+'):'全难度';
 const fitModeShort209=model.fittedMode?(typeof fittedModeLabel188==='function'?fittedModeLabel188(model.fittedMode,true):model.fittedMode):'';
 const filterNote316=exportFilterSummary316(model.genres,model.songVersions,model.region);
 const subHeadLine=`DeepChuni  ·  ${footDiffTag143}${model.opContribOnly?' · 仅计入 OP 谱面':''}${model.playedOnly?' · 仅已游玩':''}${filterNote316?' · '+filterNote316:''}${model.fittedMode?` · 拟合(${fitModeShort209}) 按0.1分组/次位降序`:(model.scoreOrder?' · 分数排序':' · 按定数分层')}${model.demo?' · 演示档案':''}`;
 shareCanvasText(ctx,subHeadLine,titleX,brandY+66,maxHeadW,15.5,t.headerSub||t.inkSub,800);

 // 2. Flagship Equipped Possession Board or Custom Profile Card Header
 const boardY=brandY+brandH+16;
 const cc=model.customCard||null;
 const bs=cc&&typeof resolveCardBoardSpec236==='function'?resolveCardBoardSpec236(model,cc):shareBoardSpec108(model.board,model.theme);
 const bsStroke=bs.isDark?(bs.strokeColor||'rgba(72,214,172,0.34)'):'rgba(255,255,255,0.84)';
 ctx.save();ctx.shadowColor='rgba(12,16,36,0.20)';ctx.shadowBlur=22;ctx.shadowOffsetY=7;
 if(cc&&typeof drawCardCustomBackdrop236==='function'){
  drawCardCustomBackdrop236(ctx,cc,images,pad,boardY,width-pad*2,headH,24,model);
  if(typeof drawCardCustomLayers236==='function')drawCardCustomLayers236(ctx,cc,images,pad,boardY,width-pad*2,headH,24,'back');
 }else{
  shareCanvasBoard(ctx,model,pad,boardY,width-pad*2,headH,24);
 }
 ctx.restore();

 // Inner Frosted Identity Panel
 const npX=pad+18,npY=boardY+18,npW=width-pad*2-36,npH=156;
 ctx.save();
 ctx.fillStyle=bs.frostBg;
 shareCanvasRound(ctx,npX,npY,npW,npH,18);ctx.fill();
 ctx.strokeStyle=bsStroke;ctx.lineWidth=1.5;ctx.stroke();
 ctx.restore();
 if(model.theme==='mystery')mysteryDrawHeroInlay232(ctx,images,npX,npY,npW,npH,0.56);

 // Double-bordered Square Headshot Avatar
 const ax=npX+16,ay=npY+16,aSize=124;
 ctx.save();ctx.shadowColor='rgba(24,20,52,0.18)';ctx.shadowBlur=12;ctx.shadowOffsetY=4;
 ctx.fillStyle=bs.isDark?(bs.avatarRim||'rgba(52,245,181,0.52)'):'#ffffff';
 shareCanvasRound(ctx,ax-4,ay-4,aSize+8,aSize+8,20);ctx.fill();ctx.restore();
 const avImg=images.get('avatar');
 const avCrop=avImg&&typeof avatarHeadCropRect138==='function'?avatarHeadCropRect138(avImg):null;
 if(avImg&&avCrop){
  ctx.save();shareCanvasRound(ctx,ax,ay,aSize,aSize,16);ctx.clip();
  ctx.drawImage(avImg,avCrop.sx,avCrop.sy,avCrop.sw,avCrop.sh,ax,ay,aSize,aSize);
  ctx.restore();
 }else{
  shareCanvasImage(ctx,avImg,ax,ay,aSize,aSize,true,16);
 }

 // Player Name, Level & Trophy Plate
 const rightBoxW=340;
 const rightBoxX=npX+npW-rightBoxW;
 const nx=ax+aSize+22,maxNW=Math.max(220,rightBoxX-nx-22);
 const lvText=model.rebornCount>0&&model.rawLevel!=null?('Lv. ★'+model.rebornCount+' '+model.rawLevel):model.totalLevel!=null?('Lv. '+model.totalLevel):'';
 const lvDisplayName236=(cc?.name?.trim())||model.name;
 if(cc&&typeof drawCardNameStyled236==='function')drawCardNameStyled236(ctx,lvDisplayName236,nx,ay+34,maxNW,38,bs.ink,cc);
 else shareCanvasText(ctx,lvDisplayName236,nx,ay+34,maxNW,38,bs.ink,900);
 const subLine=`${regTxt} · ${model.versionName}${lvText?' · '+lvText:''}${model.scoreOrder?` · 第 ${model.page||1}/${model.pageCount||1} 页`:''}`;
 shareCanvasText(ctx,subLine,nx,ay+62,maxNW,16.5,bs.muted,800);
 shareCanvasTrophyPlate108(ctx,model,images,nx,ay+76,Math.min(500,maxNW),48,'left');

 // Hairline divider + Right Completion & Emblem Showcase
 ctx.save();
 ctx.strokeStyle=bsStroke;ctx.lineWidth=1.3;
 ctx.beginPath();ctx.moveTo(rightBoxX,npY+18);ctx.lineTo(rightBoxX,npY+npH-18);ctx.stroke();
 ctx.restore();

 const c=model.levelCounts||{total:0,played:0,sssp:0,sss:0,aj:0,fc:0};
 const playPct=c.total>0?(c.played/c.total*100):0;
 const ssspPct=c.total>0?(c.sssp/c.total*100):0;
 const rEdgeX=npX+npW-20;
 const sealPill=shareCanvasPill108(ctx,bs.badge,rEdgeX,ay+2,{align:'right',size:13,weight:900,height:28,padX:13,bg:bs.pillBg,border:bs.border,color:bs.ink});
 const ceBase=images.get('ceBase'),ceMedal=images.get('ceMedal');
 if(ceBase||ceMedal){
  const ceH=30,ceW=Math.round(ceH*94/46);
  ctx.save();ctx.shadowColor='rgba(12,16,32,0.26)';ctx.shadowBlur=6;ctx.shadowOffsetY=2;
  if(ceBase)ctx.drawImage(ceBase,sealPill.x-ceW-10,ay+1,ceW,ceH);
  if(ceMedal)ctx.drawImage(ceMedal,sealPill.x-ceW-10,ay+1,ceW,ceH);
  ctx.restore();
 }
 ctx.save();ctx.textAlign='right';
 if(model.opContribOnly&&model.opSummary&&model.opSummary.max>0){
  const opFmt213=v=>typeof opFixed==='function'?opFixed(v):Number(v||0).toFixed(2);
  shareCanvasText(ctx,'范围 OP 达成率',rEdgeX,ay+58,rightBoxW-36,13,bs.muted,850);
  shareCanvasText(ctx,opFmt213(model.opSummary.pct)+'%',rEdgeX,ay+100,rightBoxW-36,40,bs.ink,900);
  shareCanvasText(ctx,`OP ${opFmt213(model.opSummary.op)} / ${opFmt213(model.opSummary.max)}  ·  ${c.total} 谱`,rEdgeX,ay+124,rightBoxW-36,14,bs.muted,800);
 }else{
  shareCanvasText(ctx,'SSS+ 达成率',rEdgeX,ay+58,rightBoxW-36,13,bs.muted,850);
  shareCanvasText(ctx,ssspPct.toFixed(1)+'%',rEdgeX,ay+100,rightBoxW-36,40,bs.ink,900);
  shareCanvasText(ctx,`已游玩 ${playPct.toFixed(1)}%  ·  共 ${c.total} 谱`,rEdgeX,ay+124,rightBoxW-36,14.5,bs.muted,800);
 }
 ctx.restore();

 // 5-Tile Visual KPI Strip inside Header Card (with micro-ratios)
 const pctOf=n=>c.total>0?Math.round(n/c.total*100)+'%':'0%';
 const kpis=[
  ['已游玩',`${c.played} / ${c.total}`,pctOf(c.played),t.sectionAccent],
  ['SSS+',String(c.sssp),pctOf(c.sssp),'#ec4899'],
  ['SSS 以上',String(c.sss),pctOf(c.sss),'#eab308'],
  ['AJ 以上',String(c.aj),pctOf(c.aj),'#f59e0b'],
  ['FC 以上',String(c.fc),pctOf(c.fc),'#10b981']
 ];
 const kpiY=npY+npH+14,kpiW=(npW-12*4)/5,kpiH=62;
 kpis.forEach(([lbl,val,ratio,accent],idx)=>{
  const kx=npX+idx*(kpiW+12);
  ctx.save();
  ctx.fillStyle=bs.kpiBg;
  shareCanvasRound(ctx,kx,kpiY,kpiW,kpiH,13);ctx.fill();
  ctx.strokeStyle=bsStroke;ctx.lineWidth=1.2;ctx.stroke();
  ctx.fillStyle=accent;
  shareCanvasRound(ctx,kx+10,kpiY+11,4.5,kpiH-22,2.5);ctx.fill();
  shareCanvasText(ctx,lbl,kx+22,kpiY+23,kpiW-72,13,bs.muted,800);
  ctx.textAlign='right';
  shareCanvasText(ctx,ratio,kx+kpiW-12,kpiY+23,56,12.5,accent,900);
  ctx.textAlign='left';
  shareCanvasText(ctx,val,kx+22,kpiY+50,kpiW-30,23,bs.ink,900);
  ctx.restore();
 });
 if(cc&&typeof drawCardCustomLayers236==='function'){
  drawCardCustomLayers236(ctx,cc,images,pad,boardY,width-pad*2,headH,24,'front');
 }

 // 3. Constant Groups with Editorial Section Bars
 let y=boardY+headH+26;
 if(!model.groups.length){
  const emptyDiffs143=Array.isArray(model.difficulties)&&model.difficulties.length===0;
  const hasFilter143=Boolean(model.playedOnly)||(Array.isArray(model.difficulties)&&model.difficulties.length<5)||(Array.isArray(model.genres)&&model.genres.length>0)||(Array.isArray(model.songVersions)&&model.songVersions.length>0);
  const emptyMsg143=emptyDiffs143?'请至少勾选一个难度':hasFilter143?'当前筛选条件下没有可导出的谱面':model.scoreOrder?'当前曲库没有可导出的谱面':'当前曲库没有这个等级的谱面';
  ctx.save();
  ctx.fillStyle=t.sectionBg;
  shareCanvasRound(ctx,pad,y+20,width-pad*2,136,18);ctx.fill();
  ctx.strokeStyle=t.sectionBorder;ctx.lineWidth=1.5;ctx.stroke();
  ctx.textAlign='center';
  shareCanvasText(ctx,emptyMsg143,width/2,y+98,width-pad*2-48,30,t.headerInk||t.inkSub,800);
  ctx.restore();
 }
 for(const [groupIndex,group] of model.groups.entries()){
  const gPlayed=group.rows.filter(r=>r.played!==false&&Number.isInteger(r.score));
  const gSssp=gPlayed.filter(r=>r.score>=1009000).length;
  const gSss=gPlayed.filter(r=>r.score>=1007500).length;
  const gAj=gPlayed.filter(r=>['alljustice','alljusticecritical'].includes(r.full_combo)).length;
  const pct=group.rows.length?gPlayed.length/group.rows.length:0;

  // Editorial Constant Band Bar (Imperial crimson-gold lacquer plaque for 'mystery')
  const isMysterySec232=t.id==='mystery'&&typeof mysteryDrawSectionPlaque232==='function';
  ctx.save();
  if(isMysterySec232){
   mysteryDrawSectionPlaque232(ctx,pad,y,width-pad*2,52,15,images,groupIndex%2===0?'dragon':'tiger');
  }else{
   ctx.shadowColor=t.cardShadow;ctx.shadowBlur=12;ctx.shadowOffsetY=3;
   ctx.fillStyle=t.sectionBg;
   shareCanvasRound(ctx,pad,y,width-pad*2,52,15);ctx.fill();
   ctx.shadowColor='transparent';ctx.strokeStyle=t.sectionBorder;ctx.lineWidth=1.5;ctx.stroke();
  }
  const pillW=model.scoreOrder||group.constant==='unknown'?156:112;
  const pg=ctx.createLinearGradient(pad+6,y+6,pad+6+pillW,y+46);
  t.accentBar.forEach((col,i,arr)=>pg.addColorStop(i/Math.max(1,arr.length-1),col));
  ctx.fillStyle=pg;
  shareCanvasRound(ctx,pad+6,y+6,pillW,40,11);ctx.fill();
  ctx.textAlign='center';
  shareCanvasText(ctx,group.label,pad+6+pillW/2,y+34,pillW-12,model.scoreOrder||group.constant==='unknown'?21:27,(t.id==='mate'||isMysterySec232)?'#3b1400':'#ffffff',900);
  ctx.textAlign='left';
  let gOpSuffix213='';
  if(model.opContribOnly&&typeof selectPlayerOPCharts==='function'&&typeof sumOP==='function'){
   const gp=selectPlayerOPCharts(group.rows.filter(r=>!r.opLocked&&Number.isFinite(r.maxOp)&&r.maxOp>0));
   const gOp=sumOP([...gp.earned.values()].map(r=>Number.isFinite(r.op)?r.op:0));
   const gMax=sumOP([...gp.maximum.values()].map(r=>r.maxOp));
   const gPct=gMax>0?(gOp/gMax)*100:0;
   const fmt=v=>typeof opFixed==='function'?opFixed(v):Number(v||0).toFixed(2);
   gOpSuffix213=`  ·  OP ${fmt(gOp)}/${fmt(gMax)} (${fmt(gPct)}%)`;
  }
  shareCanvasText(ctx,`${group.rows.length} 谱  ·  已玩 ${gPlayed.length}  ·  SSS+ ${gSssp}  ·  SSS ${gSss}  ·  AJ ${gAj}${gOpSuffix213}`,pad+pillW+20,y+32,width-pad*2-pillW-290,17,isMysterySec232?'#fff6d1':t.ink,800);
  // Glossy completion bar + percentage readout on right
  ctx.textAlign='right';
  shareCanvasText(ctx,Math.round(pct*100)+'%',width-pad-18,y+31,52,15.5,isMysterySec232?'#ffd954':t.sectionAccent,900);
  const barW=156,barX=width-pad-barW-76,barY=y+21;
  ctx.fillStyle=(t.isDark||isMysterySec232)?'rgba(255,255,255,0.18)':'rgba(40,48,82,0.12)';
  shareCanvasRound(ctx,barX,barY,barW,10,5);ctx.fill();
  if(pct>0){
   const barGrad=ctx.createLinearGradient(barX,barY,barX+barW,barY);
   barGrad.addColorStop(0,t.accentBar[0]);barGrad.addColorStop(1,t.accentBar[t.accentBar.length-1]);
   ctx.fillStyle=barGrad;
   shareCanvasRound(ctx,barX,barY,Math.max(10,barW*pct),10,5);ctx.fill();
   const gloss=ctx.createLinearGradient(barX,barY,barX,barY+5);
   gloss.addColorStop(0,'rgba(255,255,255,0.45)');gloss.addColorStop(1,'rgba(255,255,255,0)');
   ctx.fillStyle=gloss;
   shareCanvasRound(ctx,barX,barY,Math.max(10,barW*pct),5,3);ctx.fill();
  }
  ctx.restore();
  y+=68;

  group.rows.forEach((row,i)=>levelCanvasCard99(ctx,row,pad+(i%columns)*(cardWidth+gap),y+Math.floor(i/columns)*(cardHeight+gap),cardWidth,cardHeight,images.get('jacket:'+chartKey(row)),t,Boolean(model.scoreOrder),{images,opContribOnly:Boolean(model.opContribOnly)}));
  y+=Math.ceil(group.rows.length/columns)*(cardHeight+gap)+22;
 }

 const footFilter143=[...(model.opContribOnly?['仅计入 OP']:[]),...(footDiffTag143!=='全难度'?[footDiffTag143]:[]),...(model.playedOnly?['仅已游玩']:[])].join(' · ');
 const footerScope=model.scoreOrder?model.label+' · 第 '+model.page+'/'+model.pageCount+' 张':(model.fittedMode?(`拟合定数(${fitModeShort209})`):'按定数分组 / 分数降序')+(footFilter143?' · '+footFilter143:'');
 if(model.theme==='mystery'){
  mysteryDrawFooter232(ctx,width,height,pad,'DeepChuni · '+footerScope,t.badge+' · '+model.date);
 }else{
  const footY=height-(model.theme==='mate'?64:52);
  ctx.save();ctx.fillStyle=t.pillBg;shareCanvasRound(ctx,pad,footY,width-pad*2,38,12);ctx.fill();ctx.strokeStyle=t.pillBorder;ctx.lineWidth=1.2;ctx.stroke();
  shareCanvasText(ctx,'DeepChuni  ·  '+footerScope+'  ·  '+model.date+'  ·  非官方工具，素材版权归 SEGA 所有',pad+18,footY+25,width-pad*2-340,15.5,t.footerInk,800);
  ctx.textAlign='right';shareCanvasText(ctx,t.name+'  ·  DEEPCHUNI.XYZ',width-pad-18,footY+25,330,17,t.sectionAccent,900);ctx.restore();
 }
 return canvas;
}

/* ==========================================================================
   v126 — Official Constant Chart Table PNG Export (`定数表导出`)
   ========================================================================== */
function constTableCanvasGeometry126(model){
 const width=1600,pad=36,pillarW=124,innerPad=16,gap=10,columns=9;
 const gridW=width-pad*2-pillarW-innerPad*2-14;
 const tileW=(gridW-gap*(columns-1))/columns; // ~136px
 const tileH=Math.round(tileW+40); // square jacket + generous 2-line readable title strip (~176px)
 const topPad=model.theme==='mate'?40:28;
 const headH=166;
 const footerBand=model.theme==='mate'?92:74;
 const groupHeights=model.groups.map(g=>{
  const rowsCount=Math.max(1,Math.ceil(g.rows.length/columns));
  return Math.max(120,innerPad*2+rowsCount*tileH+(rowsCount-1)*gap);
 });
 const contentH=groupHeights.length?groupHeights.reduce((s,h)=>s+h+14,0):140;
 const height=Math.max(640,topPad+headH+22+contentH+footerBand);
 const requested=1920;
 const fit197=typeof fitCanvasPixels197==='function'?fitCanvasPixels197(width,height,requested):{width:Math.max(1,Math.floor(Math.min(requested,15600*width/height,Math.sqrt(14800000*width/height)))),height:0};
 const outputWidth=fit197.width;
 const outputHeight=fit197.height||Math.max(1,Math.floor(height*outputWidth/width));
 return {width,height,pad,pillarW,innerPad,gap,columns,tileW,tileH,topPad,headH,groupHeights,outputWidth,outputHeight,requested};
}

function drawConstTableTile126(ctx,row,x,y,w,h,image,theme,overlayScores){
 const t=theme||shareExportThemeSpec108('xvx');
 const isDark=Boolean(t.isDark);
 const diffCol=COLORS[row.level_index]||'#8b5cf6';
 const unplayed=overlayScores&&(row.played===false||!Number.isInteger(row.score));

 ctx.save();
 ctx.shadowColor=t.cardShadow;ctx.shadowBlur=8;ctx.shadowOffsetY=3;
 ctx.fillStyle=isDark?(overlayScores?'rgba(20,28,42,0.94)':'rgb(20,28,42)'):(overlayScores?(t.cardBgTop||'rgba(239,242,252,0.91)'):(typeof shareExportSolidColor108==='function'?shareExportSolidColor108(t.cardBgTop||'rgba(239,242,252,0.91)'):'rgb(239,242,252)'));
 shareCanvasRound(ctx,x,y,w,h,12);ctx.fill();
 ctx.restore();

 ctx.save();
 shareCanvasRound(ctx,x,y,w,h,12);ctx.clip();
 // Top Difficulty Trim
 if(row.level_index===4){
  const ug=ctx.createLinearGradient(x,y,x+w,y);
  ug.addColorStop(0,'#ff2e63');ug.addColorStop(0.5,'#231830');ug.addColorStop(1,'#ff2e63');
  ctx.fillStyle=ug;
 }else ctx.fillStyle=diffCol;
 ctx.fillRect(x,y,w,4);

 // Crisp Square Jacket
 const jPad=5,jSize=w-jPad*2,jx=x+jPad,jy=y+7;
 if(unplayed)ctx.globalAlpha=0.35;
 shareCanvasImage(ctx,image,jx,jy,jSize,jSize,true,8);
 ctx.globalAlpha=1;

 // Non-MASTER Difficulty Pill + Deleted Tag
 if(row.level_index!==3){
  const tag=row.level_index===5?String(row.level||'WE'):(['BAS','ADV','EXP','MAS','ULT'][row.level_index]||'');
  if(tag){
   const tagW=row.level_index===5?Math.max(34,Math.min(52,14+tag.length*11)):34;
   ctx.save();
   ctx.fillStyle=row.level_index===4?'rgba(18,14,28,0.92)':diffCol;
   shareCanvasRound(ctx,jx+4,jy+4,tagW,18,5);ctx.fill();
   ctx.strokeStyle='rgba(255,255,255,0.72)';ctx.lineWidth=1;ctx.stroke();
   ctx.textAlign='center';
   shareCanvasText(ctx,tag,jx+4+tagW/2,jy+16.5,tagW-4,10.5,'#ffffff',900);
   ctx.restore();
  }
 }
 if(row.deleted){
  ctx.save();
  ctx.fillStyle='rgba(190,24,93,0.90)';
  shareCanvasRound(ctx,jx+jSize-34,jy+4,30,18,5);ctx.fill();
  ctx.textAlign='center';
  shareCanvasText(ctx,'削除',jx+jSize-19,jy+16.5,28,10,'#ffffff',900);
  ctx.restore();
 }
 if(Number.isFinite(row.fittedConstant)){
  const fp=fittedPillAccent209(row);
  const fy=row.deleted?jy+24:jy+4;
  shareCanvasPill108(ctx,row.fittedConstant.toFixed(2),jx+jSize-4,fy,{align:'right',size:10.4,weight:900,height:18,padX:5.5,radius:5,bg:fp.bg,border:fp.border,color:fp.fg});
 }

 // Optional Personal Score/Lamp Overlay
 if(overlayScores&&!unplayed){
  const lampKey=row.score===1010000?'alljusticecritical':row.full_combo;
  const lamp={fullcombo:['FC','#10b981','#ffffff'],alljustice:['AJ','#fbbf24','#3b2304'],alljusticecritical:['AJC','#f43f8e','#ffffff']}[lampKey];
  if(lamp){
   ctx.save();
   const lw=lamp[0].length>=3?36:28;
   ctx.fillStyle=lamp[1];
   shareCanvasRound(ctx,jx+jSize-lw-3,jy+jSize-22,lw,19,5);ctx.fill();
   ctx.textAlign='center';
   shareCanvasText(ctx,lamp[0],jx+jSize-lw/2-3,jy+jSize-8.5,lw-4,11,lamp[2],900);
   ctx.restore();
  }
  const rk=levelRankTag126(row.score);
  if(rk){
   ctx.save();
   const rw=rk.label.length>=4?40:32;
   ctx.fillStyle=rk.bg==='linear'?'#8b5cf6':rk.bg;
   shareCanvasRound(ctx,jx+3,jy+jSize-22,rw,19,5);ctx.fill();
   ctx.textAlign='center';
   shareCanvasText(ctx,rk.label,jx+3+rw/2,jy+jSize-8.5,rw-4,10.5,rk.fg,900);
   ctx.restore();
  }
 }

 // Clean Word-Aware 2-Line Song Title Band below Jacket (never slices English words mid-word!)
 const titleY=jy+jSize+3,titleH=h-(titleY-y);
 ctx.font=shareCanvasFont108(11.5,750);
 ctx.fillStyle=t.ink;
 const rawTitle=String(row.title||'').trim();
 const maxW=w-12;
 const isLatinCh=ch=>/[A-Za-z0-9'']/.test(ch);
 const lines=[];
 let pos=0;
 while(pos<rawTitle.length&&lines.length<2){
  const isLast=lines.length===1;
  let line='',end=pos;
  while(end<rawTitle.length){
   const test=line+rawTitle[end];
   if(ctx.measureText(test).width>maxW&&line.length)break;
   line=test;end++;
  }
  if(end<rawTitle.length){
   if(isLast){
    while(line.length>1&&ctx.measureText(line.trimEnd()+'…').width>maxW)line=line.slice(0,-1);
    lines.push(line.trimEnd()+'…');
    break;
   }
   if(isLatinCh(rawTitle[end-1])&&isLatinCh(rawTitle[end])){
    const cutIdx=Math.max(line.lastIndexOf(' '),line.lastIndexOf('-'),line.lastIndexOf('/'));
    if(cutIdx>Math.floor(line.length*0.35)){
     const keepSep=line[cutIdx]==='-'||line[cutIdx]==='/';
     const nextEnd=pos+cutIdx+(keepSep?1:0);
     line=line.slice(0,cutIdx+(keepSep?1:0)).trimEnd();
     end=nextEnd;
    }
   }
   lines.push(line.trimEnd());
   while(end<rawTitle.length&&rawTitle[end]===' ')end++;
   pos=end;
  }else{
   lines.push(line.trimEnd());
   pos=end;
  }
 }
 ctx.textAlign='center';
 if(lines.length>=2){
  ctx.fillText(lines[0],x+w/2,titleY+14.5);
  ctx.fillText(lines[1],x+w/2,titleY+29);
 }else if(lines.length===1){
  ctx.fillText(lines[0],x+w/2,titleY+titleH/2+3.5);
 }
 ctx.restore();

 ctx.save();
 ctx.strokeStyle=t.cardBorder;ctx.lineWidth=1.2;
 shareCanvasRound(ctx,x,y,w,h,12);ctx.stroke();
 ctx.restore();
}

async function constTableExportRender126(model,layout,onProgress,signal){
 const solid=Boolean(model.solid);
 const t=solid?shareExportSolidTheme108(model.theme):shareExportThemeSpec108(model.theme);
 const g=constTableCanvasGeometry126(model),{width,height,pad,pillarW,innerPad,gap,columns,tileW,tileH,topPad,headH,groupHeights}=g;
 const canvas=document.createElement('canvas');canvas.width=g.outputWidth;canvas.height=g.outputHeight;
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('当前设备无法生成图片，请刷新重试');
 const images=await shareExportLoadAssets(model,onProgress,signal);canvas.exportMissing103=images.missingJackets103;ctx.scale(canvas.width/width,canvas.height/height);

 shareCanvasThemeBackdrop108(ctx,model.theme,images,width,height,solid);

 // Editorial Header Card
 if(model.theme==='mystery'&&typeof mysteryDrawEnamelCard232==='function'){
  mysteryDrawEnamelCard232(ctx,pad,topPad,width-pad*2,headH,22,images,{lineWidth:3.4,corners:true,sparks:true,sparkSize:16});
  mysteryDrawHeroInlay232(ctx,images,pad,topPad+18,width-pad*2,headH-25,0.62);
 }else{
  ctx.save();
  ctx.shadowColor=t.cardShadow;ctx.shadowBlur=22;ctx.shadowOffsetY=7;
  ctx.fillStyle=t.sectionBg;
  shareCanvasRound(ctx,pad,topPad,width-pad*2,headH,22);ctx.fill();
  ctx.restore();
  ctx.strokeStyle=t.sectionBorder;ctx.lineWidth=1.8;
  shareCanvasRound(ctx,pad,topPad,width-pad*2,headH,22);ctx.stroke();
 }

 // Top Theme Accent Stripe
 const accentGrad=ctx.createLinearGradient(pad+18,topPad+14,width-pad-18,topPad+14);
 t.accentBar.forEach((c,i)=>accentGrad.addColorStop(i/(t.accentBar.length-1),c));
 ctx.fillStyle=accentGrad;
 shareCanvasRound(ctx,pad+18,topPad+14,width-pad*2-36,5,3);ctx.fill();

 // Left Hero Title + Version / Region / Constant Range Pills
 const hx=pad+32,hy=topPad+38;
 const ctFitShort209=model.fittedMode?(typeof fittedModeLabel188==='function'?fittedModeLabel188(model.fittedMode,true):model.fittedMode):'';
 const ctWe209=String(model.level||'').toUpperCase()==='WE';
 const ctHero209=ctWe209
  ?('WORLD\'S END 拟合定数表')
  :model.fittedMode
   ?(model.isConstRange?('拟合定数 '+model.level+' 定数表'):('LV '+model.level+' 拟合定数表'))
   :(model.isConstRange?('定数 '+model.level+' 定数表'):('LV '+model.level+' 定数表'));
 shareCanvasText(ctx,ctHero209,hx,hy+44,680,52,t.ink,900);
 const rangePrec209=model.fittedMode?2:1;
 const rangeTxt=model.minConst!=null&&model.maxConst!=null?(model.minConst===model.maxConst?model.minConst.toFixed(rangePrec209):(model.minConst.toFixed(rangePrec209)+' ～ '+model.maxConst.toFixed(rangePrec209))):'定数参考';
 const regTxt=shareExportRegionLabel108(model.region);
 const p1Label=model.fittedMode?(`拟合·${ctFitShort209}`):model.versionName;
 const p1=shareCanvasPill108(ctx,p1Label,hx,hy+64,{height:32,size:15.5,weight:900,padX:14,bg:t.pillBg,border:t.sectionAccent,color:t.ink});
 const p2=shareCanvasPill108(ctx,regTxt,p1.x+p1.w+10,hy+64,{height:32,size:15.5,weight:800,padX:14,bg:t.pillBg,border:t.pillBorder,color:t.inkSub});
 const p3=shareCanvasPill108(ctx,(model.fittedMode?'拟合 ':'定数 ')+rangeTxt,p2.x+p2.w+10,hy+64,{height:32,size:15.5,weight:800,padX:14,bg:t.pillBg,border:t.pillBorder,color:t.sectionAccent});
 const diffParts=[[5,'WE'],[4,'ULT'],[3,'MAS'],[2,'EXP'],[1,'ADV'],[0,'BAS']].filter(([i])=>(model.diffCounts?.[i]||0)>0).map(([i,lbl])=>lbl+' '+model.diffCounts[i]);
 const ctFilterNote316=exportFilterSummary316(model.genres,model.songVersions,model.region);
 const countNote='共 '+model.selectedCount+' 张谱面'+(diffParts.length?'  ·  '+diffParts.join(' / '):'')+(ctFilterNote316?'  ·  '+ctFilterNote316:'')+(model.fittedMode?'  ·  左→右按次位降序':'')+(model.overlayScores?'  ·  已叠加 '+model.name+' 个人点灯':'');
 const countMaxW=Math.max(180,(width-pad-312)-(p3.x+p3.w+16));
 shareCanvasText(ctx,countNote,p3.x+p3.w+16,hy+86,countMaxW,17,t.inkSub,800);

 // Right Official Theme Logo
 const logo=images.get('logo');
 if(logo&&logo.naturalWidth&&logo.naturalHeight){
  ctx.save();ctx.shadowColor='rgba(20,16,44,0.22)';ctx.shadowBlur=10;ctx.shadowOffsetY=2;
  shareCanvasImageContain108(ctx,logo,width-pad-294,topPad+32,262,102,1,0.5);
  ctx.restore();
 }

 // Left-Pillar Horizontal Constant Bands
 let y=topPad+headH+22;
 if(!model.groups.length){
  const ctEmptyMsg=ctWe209?'所选版本与曲库中暂无 WORLD\'S END 谱面':ctFilterNote316?('当前筛选条件下暂无 '+(model.isConstRange?'定数 ':'LV ')+model.level+' 谱面（'+ctFilterNote316+'）'):('所选版本与曲库中暂无 '+(model.isConstRange?'定数 ':'LV ')+model.level+' 谱面');
  shareCanvasText(ctx,ctEmptyMsg,pad+20,y+70,width-pad*2,28,t.ink,800);
 }
 model.groups.forEach((group,gi)=>{
  const gh=groupHeights[gi];
  ctx.save();
  if(model.theme==='mystery'&&typeof mysteryDrawEnamelCard232==='function'){
   mysteryDrawEnamelCard232(ctx,pad,y,width-pad*2,gh,18,images,{corners:true,beast:gi%2===0?'dragon':'tiger',beastOpacity:0.44});
  }else{
   ctx.shadowColor=t.cardShadow;ctx.shadowBlur=12;ctx.shadowOffsetY=4;
   ctx.fillStyle=t.sectionBg;
   shareCanvasRound(ctx,pad,y,width-pad*2,gh,18);ctx.fill();
   ctx.shadowColor='transparent';ctx.strokeStyle=t.sectionBorder;ctx.lineWidth=1.5;ctx.stroke();
  }

  // Left Constant Pillar
  const px=pad+8,py=y+8,pw=pillarW-8,ph=gh-16;
  const pg=ctx.createLinearGradient(px,py,px,py+ph);
  pg.addColorStop(0,t.isMystery?'#ffd670':solid?(t.isDark?'#1a2636':'#f6f9ff'):(t.isDark?'rgba(26,38,54,0.96)':'rgba(240,244,255,0.92)'));
  pg.addColorStop(1,t.isMystery?'#dc9228':solid?(t.isDark?'#101826':'#eef3ff'):(t.isDark?'rgba(16,24,38,0.96)':'rgba(232,238,255,0.88)'));
  ctx.fillStyle=pg;
  shareCanvasRound(ctx,px,py,pw,ph,13);ctx.fill();
  if(t.isMystery){
   ctx.save();
   ctx.clip();
   const crest=Math.min(pw*1.15,ph*0.70);
   mysteryDrawBeast232(ctx,images,gi%2===0?'dragon':'tiger',px+(pw-crest)/2,py+ph*0.15,crest,0.54);
   ctx.restore();
  }
  const barG=ctx.createLinearGradient(px,py,px,py+ph);
  barG.addColorStop(0,t.accentBar[0]);barG.addColorStop(0.5,t.accentBar[2]||t.accentBar[1]);barG.addColorStop(1,t.accentBar[t.accentBar.length-1]);
  ctx.fillStyle=barG;
  shareCanvasRound(ctx,px,py+10,5,ph-20,3);ctx.fill();
  ctx.textAlign='center';
  const midX=px+pw/2+2,midY=py+ph/2;
  shareCanvasText(ctx,group.label,midX,midY+4,pw-16,group.constant==='unknown'?24:40,t.ink,900);
  shareCanvasText(ctx,group.rows.length+' 曲',midX,midY+30,pw-16,15,t.inkSub,800);
  ctx.restore();

  // Right Jacket Grid
  const gx=pad+pillarW+14;
  group.rows.forEach((row,i)=>{
   const tx=gx+(i%columns)*(tileW+gap);
   const ty=y+innerPad+Math.floor(i/columns)*(tileH+gap);
   drawConstTableTile126(ctx,row,tx,ty,tileW,tileH,images.get('jacket:'+chartKey(row)),t,model.overlayScores);
  });
  y+=gh+14;
 });

 // Footer Bar
 const ctFootTag=model.fittedMode?(`拟合定数表 (${ctFitShort209} · ${regTxt})`):(`定数表 (${model.versionName} · ${regTxt})`);
 if(model.theme==='mystery'){
  mysteryDrawFooter232(ctx,width,height,pad,'DeepChuni · '+ctFootTag,t.badge+' · '+model.date);
 }else{
  const footY=height-(model.theme==='mate'?60:48);
  ctx.save();ctx.fillStyle=t.pillBg;shareCanvasRound(ctx,pad,footY,width-pad*2,36,11);ctx.fill();ctx.strokeStyle=t.pillBorder;ctx.lineWidth=1.2;ctx.stroke();
  shareCanvasText(ctx,'DeepChuni  ·  CHUNITHM '+ctFootTag+'  ·  '+model.date+'  ·  非官方工具，素材版权归 SEGA 所有',pad+18,footY+23,width-pad*2-340,15.5,t.footerInk,800);
  ctx.textAlign='right';shareCanvasText(ctx,t.name+'  ·  DEEPCHUNI.XYZ',width-pad-18,footY+23,320,16.5,t.sectionAccent,900);ctx.restore();
 }
 return canvas;
}
