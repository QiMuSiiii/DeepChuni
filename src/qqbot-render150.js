// Render complete QQ studio charts with the exact 11+1 theme engine used on the site (including export-only 'mystery').
const QQ151_VALID_THEMES=typeof RENDER_VALID_THEMES!=='undefined'?RENDER_VALID_THEMES:['xvx','mate','luminous','sun','new','paradiselost','crystal','amazon','star','air','origin','mystery'];

function qq151ResolveTheme(spec,version,userTheme){
 const explicit=String(spec?.theme||'').toLowerCase();
 if(QQ151_VALID_THEMES.includes(explicit))return explicit;
 const saved=String(userTheme||'').toLowerCase();
 if(QQ151_VALID_THEMES.includes(saved))return saved;
 return resolvedArtTheme('auto',version);
}

function qq151LevelRank(lv){
 const m=String(lv||'').trim().match(/^(\d{1,2})(\+)?$/);
 if(!m)return -1;
 return Number(m[1])+(m[2]?0.5:0);
}

function qq151IsInCategoryRange(row,region){
 if(!row||row.unmatched||row.level_index<0||row.level_index>=5)return false;
 const isCn=typeof parseLibraryRegion164==='function'?parseLibraryRegion164(region).base==='cn':region==='cn';
 const maxRank=isCn?15.5:16.5;
 const maxConst=isCn?15.999:16.999;
 const rk=qq151LevelRank(row.level);
 if(rk>=0)return rk>=10&&rk<=maxRank;
 if(Number.isFinite(row.constant))return row.constant>=10&&row.constant<=maxConst;
 return false;
}

let qq209WeBaseCatalogCache=null;
async function qq209LoadWeBaseCatalog(){
 if(qq209WeBaseCatalogCache)return qq209WeBaseCatalogCache;
 try{const res=await fetch('/api/catalog',{cache:'force-cache'});if(res.ok)qq209WeBaseCatalogCache=await res.json();}catch{}
 return qq209WeBaseCatalogCache;
}
async function qq209WeRowsForRegion(region){
 const isCn=String(region||'cn').startsWith('cn');
 let sources;
 if(isCn){
  const base=typeof baseCatalog==='object'&&baseCatalog?baseCatalog:await qq209LoadWeBaseCatalog();
  sources=[(base?.songs||[]),(typeof catalog==='object'&&catalog?catalog.songs:[]),(queryCatalog?.songs||[])];
 }else{
  const we=Array.isArray(queryCatalog?.worldsEndSongs)?queryCatalog.worldsEndSongs:[];
  sources=we.length?[we]:[(queryCatalog?.songs||[]),(typeof baseCatalog==='object'&&baseCatalog?baseCatalog.songs:[]),(await qq209LoadWeBaseCatalog())?.songs||[]];
 }
 const seen=new Set(),out=[];
 for(const list of sources)for(const song of list||[]){
  if(!song||song.disabled)continue;
  const d=(song.difficulties||[]).find(x=>Number(x.difficulty)===5);
  if(!d)continue;
  const id=Number(song.id);
  if(!Number.isSafeInteger(id)||seen.has(id))continue;
  seen.add(id);out.push({song,d});
 }
 return out;
}
function qq209MergeFittedSelections209(base,extra){
 const buckets=new Map();
 const add=group=>{for(const row of group.rows||[]){const key=group.constant;if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(row);}};
 for(const group of base?.groups||[])add(group);
 for(const group of extra?.groups||[])add(group);
 const groups=[...buckets].sort(([a],[b])=>Number(b)-Number(a)).map(([constant,items])=>({constant,label:constant,rows:items.sort((a,b)=>(b.fittedConstant-a.fittedConstant)||(b.level_index-a.level_index)||String(a.title||'').localeCompare(String(b.title||''),'ja')||a.id-b.id)}));
 const rows=groups.flatMap(group=>group.rows);
 const played=rows.filter(r=>r.played&&Number.isInteger(r.score));
 const diffCounts=[0,0,0,0,0,0];
 for(const row of rows)if(Number.isInteger(row.level_index)&&row.level_index>=0&&row.level_index<=5)diffCounts[row.level_index]++;
 return {groups,diffCounts,selectedCount:rows.length,
  minConst:rows.length?Math.min(...rows.map(r=>r.fittedConstant)):null,
  maxConst:rows.length?Math.max(...rows.map(r=>r.fittedConstant)):null,
  levelCounts:{total:rows.length,played:played.length,sssp:played.filter(r=>r.score>=1009000).length,sss:played.filter(r=>r.score>=1007500).length,aj:played.filter(r=>['alljustice','alljusticecritical'].includes(r.full_combo)).length,fc:played.filter(r=>['fullcombo','alljustice','alljusticecritical'].includes(r.full_combo)).length}};
}
async function qq209WeFittedSelection209(mode,region,opts={}){
 const fittedMode=typeof fittedModeNormalize209==='function'?fittedModeNormalize209(mode):'';
 const bounds=opts.range?{min:Number(opts.range.min),max:Number(opts.range.max)}:(opts.level&&typeof fittedLevelBounds209==='function'?fittedLevelBounds209(opts.level):null);
 const scoreMap=new Map();
 if(typeof effectiveScores==='function')for(const r of effectiveScores())if(r&&Number(r.level_index)===5)scoreMap.set(Number(r.id),r);
 const rows=[];
 for(const {song,d} of await qq209WeRowsForRegion(region)){
  const id=Number(song.id);
  const meta={...d,title:song.title,origin_id:d.origin_id??song.origin_id??null};
  const fv=typeof fittedConstantValue188==='function'?fittedConstantValue188(id,5,fittedMode||'hyb',meta):null;
  if(!Number.isFinite(fv))continue;
  if(bounds&&(fv<bounds.min-1e-6||fv>bounds.max+1e-6))continue;
  const kanji=d.kanji??null,star=Number(d.star)||null,rawLevel=String(d.level??'');
  const level=rawLevel&&rawLevel!=='0'&&rawLevel!=='WE'?rawLevel:(kanji&&star?`${kanji}☆${star}`:(kanji||'WE'));
  const sc=scoreMap.get(id);
  rows.push({id,title:song.title,artist:song.artist,genre:song.genre,bpm:song.bpm,notes:d.notes,
   level_index:5,level,kanji,star,jacket:d.origin_id??song.origin_id??song.jacket??id,
   constant:null,fittedConstant:fv,officialConstant:null,fittedDelta:null,fittedMode:fittedMode||'hyb',
   played:Boolean(sc),score:sc?.score??null,full_combo:sc?.full_combo??null,isWE:true});
 }
 const buckets=new Map();
 for(const row of rows){
  const key=typeof fittedBucketKey209==='function'?fittedBucketKey209(row.fittedConstant):(Math.floor(row.fittedConstant*10+1e-6)/10).toFixed(1);
  if(!buckets.has(key))buckets.set(key,[]);
  buckets.get(key).push(row);
 }
 const groups=[...buckets].sort(([a],[b])=>Number(b)-Number(a)).map(([constant,items])=>({constant,label:constant,rows:items.sort((a,b)=>(b.fittedConstant-a.fittedConstant)||String(a.title||'').localeCompare(String(b.title||''),'ja')||a.id-b.id)}));
 const played=rows.filter(r=>r.played&&Number.isInteger(r.score));
 const fitShort=typeof fittedModeLabel188==='function'?fittedModeLabel188(fittedMode||'hyb',true):(fittedMode||'混合');
 return {custom:true,fittedMode:fittedMode||'hyb',isConstRange:false,constRange:null,
  label:'WORLD\'S END · 拟合定数表 ('+fitShort+')',level:'WE',groups,
  diffCounts:[0,0,0,0,0,rows.length],
  minConst:rows.length?Math.min(...rows.map(r=>r.fittedConstant)):null,
  maxConst:rows.length?Math.max(...rows.map(r=>r.fittedConstant)):null,
  levelCounts:{total:rows.length,played:played.length,sssp:played.filter(r=>r.score>=1009000).length,sss:played.filter(r=>r.score>=1007500).length,aj:played.filter(r=>['alljustice','alljusticecritical'].includes(r.full_combo)).length,fc:played.filter(r=>['fullcombo','alljustice','alljusticecritical'].includes(r.full_combo)).length}};
}
async function qq150BrowserRender({token,publicSpec,preloadedData,maxBytes=4_500_000}){
 const perfNow=()=>typeof performance!=='undefined'&&typeof performance.now==='function'?performance.now():Date.now();
 const tStart=perfNow();
 const rtTimings={catalogMs:0,prepareMs:0,drawMs:0,encodeMs:0,encodeAttempts:0,encodeQuality:null};
 const data=preloadedData||(token?await api('/api/qq-bot/render-data?t='+encodeURIComponent(token)):null);
 const spec=data?.spec||publicSpec;
 if(!spec||(!data&&spec.kind!=='constants'))throw Error('缺少导出参数');
 const region=spec.region||'cn',version=Number(spec.version)||24527;
 const publicAccount={key:'qq-public',player:{name:'DeepChuni'},scores:[],preferences:{}};
 const finishEncode=(canvas,meta)=>{
  const tEnc0=perfNow();
  return qq150EncodeJpeg(canvas,meta,maxBytes).then(out=>{
   rtTimings.encodeMs=Math.round(perfNow()-tEnc0);
   if(out._encodeInfo){
    rtTimings.encodeAttempts=out._encodeInfo.attempts;
    rtTimings.encodeQuality=out._encodeInfo.quality;
    delete out._encodeInfo;
   }
   rtTimings.totalMs=Math.round(perfNow()-tStart);
   return {...out,_timings:rtTimings};
  });
 };
 try{
  current=data?.account||publicAccount;
  full=true;
  demo=false;
  const theme=qq151ResolveTheme(spec,version,data?.userTheme);
  document.documentElement.dataset.artTheme=theme;
  document.body.dataset.artTheme=theme;
  if(spec.kind==='help'){
   const tDraw0=perfNow();
   const helpCard=await qq152BrowserHelpInfographic(spec,theme);
   rtTimings.drawMs=Math.round(perfNow()-tDraw0);
   return await finishEncode(helpCard.canvas,{total:1,label:helpCard.label});
  }
  if(spec.kind==='game-lens'){
   const tDraw0=perfNow();
   const card=await qq169BrowserGameLens(spec,theme);
   rtTimings.drawMs=Math.round(perfNow()-tDraw0);
   return await finishEncode(card.canvas,{total:1,label:card.label});
  }
  if(spec.kind==='game-chartle'){
   const tDraw0=perfNow();
   const card=await qq169BrowserGameChartle(spec,theme);
   rtTimings.drawMs=Math.round(perfNow()-tDraw0);
   return await finishEncode(card.canvas,{total:1,label:card.label});
  }
  if(spec.kind==='random-penguin'){
   const tDraw0=perfNow();
   const card=await qqBrowserRandomPenguin(spec,theme);
   rtTimings.drawMs=Math.round(perfNow()-tDraw0);
   return await finishEncode(card.canvas,{total:7,label:card.label});
  }
  if(spec.kind==='challenge-board'){
   const tDraw0=perfNow();
   const card=await qqBrowserChallengeBoard(spec,theme,data?.challengeBoards||[]);
   rtTimings.drawMs=Math.round(perfNow()-tDraw0);
   return await finishEncode(card.canvas,{total:card.total,label:card.label});
  }
  if(spec.kind==='song'){
   const tDraw0=perfNow();
   const card=await qq152BrowserSongOverview(data,region,version,theme);
   rtTimings.drawMs=Math.round(perfNow()-tDraw0);
   return await finishEncode(card.canvas,{total:card.total,label:card.label});
  }
  if(spec.kind==='song-chart'){
   const tDraw0=perfNow();
   const sheet=await qq152BrowserSongChart(data,region,version,theme);
   rtTimings.drawMs=Math.round(perfNow()-tDraw0);
   return await finishEncode(sheet.canvas,{total:1,label:sheet.label});
  }
  const tCat0=perfNow();
  libraryRegion=region;
  constantVersion=version;
  // v232 + v315: Memoize queryCatalog + parsed charts in warm browser tab across renders (scoped to releaseEpoch!)
  const catEpoch232=typeof releaseEpoch==='function'?releaseEpoch(region):'';
  const catCacheKey232=`${region}:${version}:${catEpoch232}`;
  const catCache232=(window.__qq232CatalogCache=window.__qq232CatalogCache||new Map());
  const cachedCat232=catCache232.get(catCacheKey232);
  if(cachedCat232){
   queryCatalog=cachedCat232.catalog;
   catalog=queryCatalog;
   charts=cachedCat232.charts;
  }else{
   queryCatalog=await fetchQueryCatalog(region,version);
   catalog=queryCatalog;
   makeCharts();
   if(catCache232.size>=4){const oldest=catCache232.keys().next().value;if(oldest!==undefined)catCache232.delete(oldest);}
   catCache232.set(catCacheKey232,{catalog:queryCatalog,charts});
  }
  if(current?.preferences?.trophyId&&(!Array.isArray(trophyData)||!trophyData.length)){
   try{
    const td=await api('/asset/profile-trophies');
    if(Array.isArray(td?.trophies))trophyData=td.trophies;
    else if(Array.isArray(td))trophyData=td;
   }catch{}
  }
  rows=rowsForCharts(charts,effectiveScores(),preferences(),version);
  rtTimings.catalogMs=Math.round(perfNow()-tCat0);
  if(spec.kind==='version-songs'){
   const tDraw0=perfNow();
   const verSheet=await qq153BrowserVersionSongs(spec,region,version,theme);
   rtTimings.drawMs=Math.round(perfNow()-tDraw0);
   return await finishEncode(verSheet.canvas,{total:verSheet.total,label:verSheet.label});
  }
  if(spec.kind==='version-trophy'){
   const tDraw0=perfNow();
   const vtSheet=await qq164BrowserVersionTrophy(spec,region,version,theme);
   rtTimings.drawMs=Math.round(perfNow()-tDraw0);
   return await finishEncode(vtSheet.canvas,{total:vtSheet.total,label:vtSheet.label});
  }
  if(spec.kind==='op'||spec.kind==='category'){
   const tDraw0=perfNow();
   const report=await qq150BrowserOpReport(spec,region,version,theme);
   rtTimings.drawMs=Math.round(perfNow()-tDraw0);
   return await finishEncode(report.canvas,{total:report.total,label:report.label});
  }

  const tPrep0=perfNow();
  const options={region,version,theme,catalog:queryCatalog,independent:true};
  const specDiffs=Array.isArray(spec.difficulties)&&spec.difficulties.length
   ?spec.difficulties.filter(d=>Number.isInteger(d)&&d>=0&&d<=4)
   :(spec.difficulty==null?null:[spec.difficulty]);
  const includesWe209=Array.isArray(spec.difficulties)&&spec.difficulties.some(d=>Number(d)===5);
  const specFitted209=typeof fittedModeNormalize209==='function'?fittedModeNormalize209(spec.fittedMode):'';
  let model;
  if(spec.kind==='level'){
   model=shareExportModel('level',true,{...options,level:spec.level,constRange:spec.constRange||null,difficulties:specDiffs,playedOnly:Boolean(spec.playedOnly),fittedMode:specFitted209,opContribOnly:Boolean(spec.opContribOnly),grouping:spec.grouping,ascending:Boolean(spec.ascending)});
  }else if(spec.kind==='constants'){
   if(spec.weOnly){
    const selection=await qq209WeFittedSelection209(specFitted209||'hyb',region,{level:spec.weLevel||'',range:spec.weConstRange||null});
    if(!selection.groups.length)throw Error('当前范围没有可导出的 WORLD\'S END 拟合谱面');
    model={...shareExportModel('const-table',true,{...options,level:'15',fittedMode:specFitted209}),...selection};
    model.selectedCount=selection.levelCounts.total;
   }else if(specDiffs&&specDiffs.length){
    const dSet=new Set(specDiffs);
    const selection=constTableSelection126(rows.filter(r=>dSet.has(r.level_index)),spec.level,{constRange:spec.constRange||null,fittedMode:specFitted209,grouping:spec.grouping});
    model={...shareExportModel('const-table',true,{...options,level:spec.level,constRange:spec.constRange||null,fittedMode:specFitted209,grouping:spec.grouping}),...selection};
    model.selectedCount=selection.levelCounts.total;
    if(includesWe209){
     const weOpts209=spec.level==='const-range'?{range:spec.constRange||null}:{level:spec.level||''};
     const weSel209=await qq209WeFittedSelection209(specFitted209||'hyb',region,weOpts209);
     model={...model,...qq209MergeFittedSelections209(model,weSel209)};
    }
   }else{
    model=shareExportModel('const-table',true,{...options,level:spec.level,constRange:spec.constRange||null,fittedMode:specFitted209,grouping:spec.grouping});
    if(includesWe209){
     const weOpts209=spec.level==='const-range'?{range:spec.constRange||null}:{level:spec.level||''};
     const weSel209=await qq209WeFittedSelection209(specFitted209||'hyb',region,weOpts209);
     model={...model,...qq209MergeFittedSelections209(model,weSel209)};
    }
   }
   model.solid=true;
  }else{
   const combo=window.DeepChuni107;
   combo.resetCombo();
   const explicitCount=Number.isInteger(Number(spec.sheetCount??spec.customLimit))&&Number(spec.sheetCount??spec.customLimit)>=1&&Number(spec.sheetCount??spec.customLimit)<=200?Number(spec.sheetCount??spec.customLimit):null;
   if(spec.kind==='combo'){
    if(typeof applyCreatorAliasOverrides222==='function'){
     applyCreatorAliasOverrides222(data?.creatorOverrides||null);
    }
    combo.parseComboCommand(spec.command,spec.fittedB50?spec.difficulties:null);
    if(explicitCount&&typeof combo.setComboLimit==='function')combo.setComboLimit(explicitCount);
    if(!combo.isComboActive())throw Error('未识别分表条件，请试试「分表 AJ50」');
   }
   const forceCountMode=spec.kind==='b50'&&explicitCount&&explicitCount!==50&&spec.mode!=='old30';
   const b50Mode=spec.kind==='b50'
    ?(spec.mode==='old30'?'old30':(spec.mixed||forceCountMode)?(spec.mode||(explicitCount===30?'mixed30':'mixed50')):'official')
    :'official';
   model=shareExportModel('b50',true,{...options,mode:b50Mode,customLimit:spec.mode==='old30'?30:explicitCount,ignoreCombo:spec.kind==='b50'});
   if(spec.kind==='combo'&&spec.mixed&&explicitCount&&spec.command==='b'+explicitCount){
    model.label='全曲混合 B'+explicitCount;
    if(model.groups?.[0])model.groups[0].label='全曲混合 B'+explicitCount;
   }
  }
  if(!model.selectedCount)throw Error(spec.kind==='combo'?'没有符合分表条件的成绩':spec.kind==='level'&&spec.playedOnly?'当前等级暂无已游玩的谱面（去掉「已游玩」可查看等级下全部谱面）':'当前范围没有可导出的谱面');
  model.qqImage=true;
  rtTimings.prepareMs=Math.round(perfNow()-tPrep0);
  const tDraw0=perfNow();
  const canvas=await shareExportRender(model);
  rtTimings.drawMs=Math.round(perfNow()-tDraw0);
  return await finishEncode(canvas,{total:model.selectedCount,label:model.label,groups:model.groups.map(g=>[g.label,g.rows.length]),missingJackets:canvas.exportMissing103?.length||0});
 }finally{
  // Clear per-user state cleanly so reused warm tab never retains previous user's scores
  current=publicAccount;
  rows=[];
  if(typeof window!=='undefined'&&window.__dcLeanRenderShell){
   queryCatalog=null;
   catalog=null;
   charts=[];
  }
 }
}

function qq150ReleaseCanvas(cv){
 if(!cv)return;
 if(typeof releaseCanvasVram197==='function'){releaseCanvasVram197(cv);return;}
 try{cv.width=0;cv.height=0;}catch{}
}

async function qq150EncodeJpeg(canvas,meta,maxBytes){
 // v232: Direct toDataURL with crisp 0.86/0.78/0.68 ladder — cuts output size ~45% and avoids Blob+FileReader double copy!
 let image=canvas;
 let encodeAttempts=0;
 try{
  for(let attempt=0;attempt<5;attempt++){
   for(const quality of [0.86,0.78,0.68]){
    encodeAttempts+=1;
    const dataUrl=image.toDataURL('image/jpeg',quality);
    const base64=dataUrl&&dataUrl.startsWith('data:image/jpeg;base64,')?dataUrl.slice(23):'';
    if(!base64)throw Error('浏览器未能编码长图');
    const estBytes=Math.floor(base64.length*0.75);
    if(estBytes>maxBytes)continue;
    return {...meta,base64,width:image.width,height:image.height,contentType:'image/jpeg',_encodeInfo:{attempts:encodeAttempts,quality}};
   }
   const smaller=document.createElement('canvas');
   smaller.width=Math.max(1,Math.floor(image.width*0.82));
   smaller.height=Math.max(1,Math.floor(image.height*0.82));
   const ctx=smaller.getContext('2d');
   ctx.imageSmoothingQuality='high';
   ctx.drawImage(image,0,0,smaller.width,smaller.height);
   if(image!==canvas)qq150ReleaseCanvas(image);
   image=smaller;
  }
  throw Error('无法压缩到长图发送大小');
 }finally{
  if(image&&image!==canvas)qq150ReleaseCanvas(image);
  if(canvas)qq150ReleaseCanvas(canvas);
 }
}

// Official OP% colour bands (opPctTier in domain.js): 95+ 虹 / 90+ 白金 / 80+ 金 / 70+ 银 / <70 白
function qq151OpTierVisual(pct,isDark){
 const p=Number.isFinite(pct)?pct:0,tier=opPctTier(p);
 if(tier==='rainbow')return {
  id:'rainbow',badge:'虹',
  textStops:isDark
   ?['#ff7eb6','#fde047','#2ef2b8','#38bdf8','#c084fc']
   :['#e6196b','#f0600c','#05a370','#0288d1','#7c3aed'],
  barStops:['#f43f5e','#f59e0b','#10b981','#0ea5e9','#8b5cf6'],
  accent:'#0ea5e9',
  border:isDark?'rgba(56,189,248,0.52)':'rgba(14,165,233,0.40)',
  glow:'rgba(14,165,233,0.42)',
  badgeBg:isDark?'rgba(14,165,233,0.20)':'rgba(224,242,254,0.95)',
  badgeInk:isDark?'#bae6fd':'#0369a1',
  shimmer:0.28,
  tipColor:'#e0f2fe'
 };
 if(tier==='platina')return {
  id:'platina',badge:'白金',
  textStops:isDark
   ?['#d7b26a','#f5e2b5','#fffdf4','#cbd5e1','#ebd194','#cfa458']
   :['#705626','#bfa054','#d9c282','#6b7f9e','#c7a454','#694e1e'],
  barStops:['#a8843b','#e6cd8b','#fff8dc','#9ec5e6','#d8b562'],
  accent:'#c8a454',
  border:isDark?'rgba(235,209,148,0.52)':'rgba(180,144,68,0.46)',
  glow:'rgba(218,184,102,0.44)',
  badgeBg:isDark?'rgba(218,184,102,0.22)':'rgba(254,249,231,0.96)',
  badgeInk:isDark?'#fef0c7':'#7c5b18',
  shimmer:0.30,
  tipColor:'#fffdf2'
 };
 if(tier==='gold')return {
  id:'gold',badge:'金',
  textStops:isDark
   ?['#f59e0b','#fcd34d','#fffbeb','#fbbf24','#d97706']
   :['#9c5304','#e08d08','#f5b718','#c97704','#8a4703'],
  barStops:['#b45309','#f59e0b','#fde047','#f59e0b','#d97706'],
  accent:'#f59e0b',
  border:isDark?'rgba(251,191,36,0.48)':'rgba(217,119,6,0.38)',
  glow:'rgba(245,158,11,0.38)',
  badgeBg:isDark?'rgba(245,158,11,0.20)':'rgba(254,243,199,0.96)',
  badgeInk:isDark?'#fde68a':'#9a5004',
  shimmer:0.22,
  tipColor:'#fef9c3'
 };
 if(tier==='silver')return {
  id:'silver',badge:'银',
  textStops:isDark
   ?['#94a3b8','#cbd5e1','#ffffff','#7dd3fc','#94a3b8']
   :['#2c3e55','#54749c','#7ea4cc','#2a5d90','#1c2b40'],
  barStops:['#334155','#64748b','#93c5fd','#cbd5e1','#38bdf8'],
  accent:'#64748b',
  border:isDark?'rgba(148,163,184,0.44)':'rgba(100,116,139,0.34)',
  glow:'rgba(100,116,139,0.30)',
  badgeBg:isDark?'rgba(148,163,184,0.18)':'rgba(241,245,249,0.96)',
  badgeInk:isDark?'#e2e8f0':'#334155',
  shimmer:0.16,
  tipColor:'#e2e8f0'
 };
 return {
  id:'white',badge:'推进',
  textStops:isDark
   ?['#94a3b8','#cbd5e1','#64748b']
   :['#334155','#5b6b82','#1e293b'],
  barStops:['#475569','#64748b','#94a3b8'],
  accent:'#64748b',
  border:isDark?'rgba(100,116,139,0.30)':'rgba(148,163,184,0.32)',
  glow:'rgba(71,85,105,0.20)',
  badgeBg:isDark?'rgba(71,85,105,0.24)':'rgba(241,245,249,0.88)',
  badgeInk:isDark?'#cbd5e1':'#475569',
  shimmer:0.08,
  tipColor:'#cbd5e1'
 };
}

function qq151DrawOpPctText(ctx,pctStr,rightX,baselineY,fontSize,vis,isDark,heroMode=false){
 ctx.save();
 ctx.font=shareCanvasFont108(fontSize,900);
 ctx.textAlign='right';
 const w=Math.max(60,ctx.measureText(pctStr).width);
 const x0=rightX-w;
 const y0=baselineY-fontSize*0.86;
 const grad=ctx.createLinearGradient(x0,y0,rightX,baselineY+4);
 vis.textStops.forEach((c,i,arr)=>grad.addColorStop(i/Math.max(1,arr.length-1),c));
 ctx.lineJoin='round';
 ctx.lineWidth=heroMode?(isDark?4.5:5.5):(isDark?2.8:3.6);
 ctx.strokeStyle=isDark?'rgba(8,12,24,0.84)':'rgba(255,255,255,0.92)';
 ctx.strokeText(pctStr,rightX,baselineY);
 if(vis.id==='extreme'||vis.id==='rainbow'||vis.id==='platina'||vis.id==='gold'){
  ctx.shadowColor=vis.glow;ctx.shadowBlur=heroMode?12:6;ctx.shadowOffsetY=heroMode?2:1;
 }
 ctx.fillStyle=grad;
 ctx.fillText(pctStr,rightX,baselineY);
 ctx.restore();
 return w;
}

function qq151DrawLuxuryBar(ctx,x,y,w,h,pct,vis,isDark,heroMode=false,mysteryMode=false){
 const r=h/2;
 const clamped=Math.max(0,Math.min(100,Number.isFinite(pct)?pct:0));
 ctx.save();
 const bgGrad=ctx.createLinearGradient(x,y,x,y+h);
 if(isDark){bgGrad.addColorStop(0,'rgba(8,12,24,0.72)');bgGrad.addColorStop(1,'rgba(24,34,54,0.60)');}
 else{bgGrad.addColorStop(0,'rgba(15,23,42,0.14)');bgGrad.addColorStop(1,'rgba(15,23,42,0.06)');}
 ctx.fillStyle=bgGrad;
 shareCanvasRound(ctx,x,y,w,h,r);ctx.fill();
 ctx.strokeStyle=isDark?'rgba(255,255,255,0.14)':'rgba(15,23,42,0.12)';
 ctx.lineWidth=1;
 ctx.stroke();

 if(clamped>0){
  const fw=Math.max(h+2,Math.min(w,w*(clamped/100)));
  ctx.save();
  ctx.shadowColor=vis.glow;
  ctx.shadowBlur=heroMode?14:8;
  ctx.shadowOffsetY=1;
  const fg=ctx.createLinearGradient(x,y,x+fw,y);
  vis.barStops.forEach((c,i,arr)=>fg.addColorStop(i/Math.max(1,arr.length-1),c));
  ctx.fillStyle=fg;
  shareCanvasRound(ctx,x,y,fw,h,r);ctx.fill();
  ctx.restore();

  ctx.save();
  shareCanvasRound(ctx,x,y,fw,h,r);ctx.clip();
  // Diagonal luxury crystal facet shimmer
  ctx.fillStyle=`rgba(255,255,255,${vis.shimmer||0.18})`;
  const step=Math.max(18,h*1.9);
  for(let sx=x-h;sx<x+fw+h;sx+=step){
   ctx.beginPath();
   ctx.moveTo(sx,y+h);ctx.lineTo(sx+h*0.75,y);
   ctx.lineTo(sx+h*1.35,y);ctx.lineTo(sx+h*0.60,y+h);
   ctx.closePath();ctx.fill();
  }
  // Top specular gloss + bottom depth shade (crystal glass-tube sheen boosted for 'mystery')
  const isMysBar232=Boolean(mysteryMode)||(typeof document!=='undefined'&&document.documentElement?.dataset?.artTheme==='mystery');
  const gloss=ctx.createLinearGradient(x,y,x,y+h*0.58);
  gloss.addColorStop(0,isMysBar232?'rgba(255,255,255,0.82)':'rgba(255,255,255,0.58)');
  gloss.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=gloss;ctx.fillRect(x,y,fw,h*0.58);
  if(isMysBar232){
   ctx.fillStyle='rgba(255,255,244,0.68)';
   shareCanvasRound(ctx,x+4,y+1.5,Math.max(8,fw-8),Math.max(2,h*0.22),r);ctx.fill();
  }
  const depth=ctx.createLinearGradient(x,y+h*0.62,x,y+h);
  depth.addColorStop(0,'rgba(0,0,0,0)');
  depth.addColorStop(1,'rgba(0,0,0,0.22)');
  ctx.fillStyle=depth;ctx.fillRect(x,y+h*0.62,fw,h*0.38);
  ctx.restore();

  // Leading luminous tip orb
  if(fw>h*1.4){
   ctx.save();
   ctx.fillStyle=vis.tipColor||'#ffffff';
   ctx.shadowColor=vis.tipColor||'#ffffff';
   ctx.shadowBlur=heroMode?10:6;
   ctx.beginPath();ctx.arc(x+fw-r,y+r,Math.max(2.2,r*0.42),0,Math.PI*2);ctx.fill();
   ctx.restore();
  }
 }
 ctx.restore();
}

function qq151GroupStats(pool,all,reps,fullMode){
 const eligible=fullMode
  ?pool.filter(r=>!r.opLocked&&Number.isFinite(r.maxOp)&&r.maxOp>0)
  :(typeof playerOPContributionRows101==='function'?playerOPContributionRows101(pool,all,reps):pool.filter(r=>!r.opLocked&&Number.isFinite(r.maxOp)&&r.maxOp>0));
 let op=0,max=0,count=0,played=0,ajc=0,aj=0,fcCnt=0,sssp=0,sss=0,ssp=0;
 if(fullMode){
  op=sumOP(eligible.map(r=>Number.isFinite(r.op)?r.op:0));
  max=sumOP(eligible.map(r=>r.maxOp));
  count=eligible.length;
  for(const r of eligible){
   if(r.played&&Number.isInteger(r.score)){
    played++;
    if(r.score===1010000||r.full_combo==='alljusticecritical')ajc++;
    if(r.score===1010000||['alljustice','alljusticecritical'].includes(r.full_combo))aj++;
    if(r.score===1010000||['fullcombo','alljustice','alljusticecritical'].includes(r.full_combo))fcCnt++;
    if(r.score>=1009000)sssp++;
    if(r.score>=1007500)sss++;
    if(r.score>=1005000)ssp++;
   }
  }
 }else{
  const picked=selectPlayerOPCharts(eligible);
  op=sumOP([...picked.earned.values()].map(r=>r.op));
  max=sumOP([...picked.maximum.values()].map(r=>r.maxOp));
  count=picked.maximum.size;
  for(const r of picked.maximum.values()){
   const rep=picked.earned.get(String(r.id))||r;
   if(rep.played&&Number.isInteger(rep.score)){
    played++;
    if(rep.score===1010000||rep.full_combo==='alljusticecritical')ajc++;
    if(rep.score===1010000||['alljustice','alljusticecritical'].includes(rep.full_combo))aj++;
    if(rep.score===1010000||['fullcombo','alljustice','alljusticecritical'].includes(rep.full_combo))fcCnt++;
    if(rep.score>=1009000)sssp++;
    if(rep.score>=1007500)sss++;
    if(rep.score>=1005000)ssp++;
   }
  }
 }
 const pct=max>0?(op/max)*100:0;
 const crown=count>0&&ajc===count?'ALL AJC':count>0&&aj===count?'ALL AJ':count>0&&sssp===count?'ALL SSS+':count>0&&sss===count?'ALL SSS':count>0&&fcCnt===count?'ALL FC':'';
 return {op,max,pct,gap:Math.max(0,max-op),count,played,ajc,aj,fc:fcCnt,sssp,sss,ssp,crown};
}

async function qq150BrowserOpReport(spec,region,version,themeId,catalogOverride=null,onProgress=null,signal=null){
 const srcCatalog=catalogOverride||queryCatalog;
 const baseRows=(!catalogOverride&&Array.isArray(rows)&&rows.length)?rows:rowsForCharts(chartsForCatalog(srcCatalog),effectiveScores(),preferences(),version);
 const all=baseRows.filter(r=>!r.unmatched&&r.level_index>=0&&r.level_index<5);
 const reps=new Map((typeof playerOPProgressRows==='function'?playerOPProgressRows(all):[]).map(r=>[String(r.id),r]));
 const rangeText=region==='cn'?'LV 10–15+':'LV 10–16';
 const rangedAll=all.filter(r=>qq151IsInCategoryRange(r,region));
 const fullMode=Boolean(spec.full);
 const diffNames=['BAS','ADV','EXP','MAS','ULT'];
 // 难度可多选（网站勾选 / QQ「mas+ult」）；旧调用只传单个 difficulty。
 const opDiffList=(Array.isArray(spec.difficulties)&&spec.difficulties.length?spec.difficulties:spec.difficulty!=null?[spec.difficulty]:[]).map(Number).filter(d=>d>=0&&d<=4);
 const opDiffSet=opDiffList.length&&opDiffList.length<5?new Set(opDiffList):null;
 const inDiff=r=>!opDiffSet||opDiffSet.has(Number(r.level_index));
 const diffNote=opDiffSet?[...opDiffSet].sort((a,b)=>a-b).map(i=>diffNames[i]).join('+'):'';

 const groups=[];
 let sectionTitle='';
 let heroPool=all;
 let heroScopeNote='';

 if(spec.kind==='category'){
  // Strictly Lv 10–15+ on CN, Lv 10–16 on JP/JP+Deleted
  const scoped=rangedAll.filter(inDiff);
  heroPool=scoped;
  heroScopeNote=`${rangeText}${diffNote?' · '+diffNote:''}`;
  const versionTitles=new Map((srcCatalog?.versions||[]).map(v=>[Number(v.version),typeof versionLabel==='function'?versionLabel(v):String(v.title||v.version)]));
  const buckets=new Map();

  for(const row of scoped){
   let k=null,sortVal=0,display='';
   if(spec.grouping==='乐曲种类'||spec.grouping==='曲风'){
    k=typeof normalizeGenreKey108==='function'?normalizeGenreKey108(row.genre):String(row.genre||'');
    display=typeof genreDisplayLabel108==='function'?genreDisplayLabel108(k,region):k;
    sortVal=typeof genreOrderIndex108==='function'?(100-genreOrderIndex108(k)):0;
   }else if(spec.grouping==='版本'){
    const vNum=Number(row.songVersion||row.version||0);
    if(!vNum)continue;
    k=String(vNum);
    display=versionTitles.get(vNum)||String(vNum);
    sortVal=vNum;
   }else if(spec.grouping==='等级'){
    const lv=String(row.level||'').trim();
    const rk=qq151LevelRank(lv);
    if(rk<10||rk>(region==='cn'?15.5:16.5))continue;
    k=lv;display='LV '+lv;sortVal=rk*10;
   }else{
    if(!Number.isFinite(row.constant))continue;
    const maxC=region==='cn'?15.999:16.999;
    if(row.constant<10||row.constant>maxC)continue;
    k=row.constant.toFixed(1);display=k;sortVal=Math.round(row.constant*10);
   }
   if(!k)continue;
   if(!buckets.has(k))buckets.set(k,{key:k,label:display,sortVal,rows:[]});
   buckets.get(k).rows.push(row);
  }
  for(const b of buckets.values()){
   const st=qq151GroupStats(b.rows,all,reps,fullMode);
   if(st.count>0)groups.push({label:b.label,sortVal:b.sortVal,stats:st});
  }
  groups.sort((a,b)=>b.sortVal-a.sortVal||String(b.label).localeCompare(String(a.label),'zh-CN',{numeric:true}));
  const dispGrouping=spec.grouping==='曲风'?'乐曲种类':spec.grouping;
  sectionTitle=`分类 OP 明细 · 按${dispGrouping}（${rangeText}${fullMode?' · 全体难度全谱面':''}）`;
 }else if(spec.constRange&&Number.isFinite(Number(spec.constRange.min))&&Number.isFinite(Number(spec.constRange.max))){
  // v213: Custom constant-range OP report (e.g. 14.5–15.2) strictly following 玩家 OP 构成 / 全谱面!
  const lo=Math.min(Number(spec.constRange.min),Number(spec.constRange.max));
  const hi=Math.max(Number(spec.constRange.min),Number(spec.constRange.max));
  const tag=spec.constRange.tag||(lo===hi?lo.toFixed(1):(lo.toFixed(1)+'–'+hi.toFixed(1)));
  const scoped=all.filter(r=>Number.isFinite(r.constant)&&r.constant>=lo-1e-6&&r.constant<=hi+1e-6&&inDiff(r));
  heroPool=scoped;
  heroScopeNote=`定数 ${tag}${diffNote?' · '+diffNote:''}`;
  const byConst=new Map();
  for(const row of scoped){
   const k=row.constant.toFixed(1);
   if(!byConst.has(k))byConst.set(k,{label:'定数 '+k,sortVal:Math.round(Number(k)*10),rows:[]});
   byConst.get(k).rows.push(row);
  }
  for(const b of byConst.values()){
   const st=qq151GroupStats(b.rows,all,reps,fullMode);
   if(st.count>0)groups.push({label:b.label,sortVal:b.sortVal,stats:st});
  }
  groups.sort((a,b)=>b.sortVal-a.sortVal);
  sectionTitle=`定数 ${tag} 细定数进度拆分（${fullMode?'全体难度全谱面':'玩家 OP 构成'}）`;
 }else if(spec.level){
  // 等级 OP / 特定等级细定数 OP: show exact level hero + sub-breakdown by exact constant!
  const scoped=all.filter(r=>String(r.level)===String(spec.level)&&inDiff(r));
  heroPool=scoped;
  heroScopeNote=`LV ${spec.level}${diffNote?' · '+diffNote:''}`;
  const byConst=new Map();
  for(const row of scoped){
   const k=Number.isFinite(row.constant)?row.constant.toFixed(1):'未知';
   if(!byConst.has(k))byConst.set(k,{label:k==='未知'?'定数待核实':'定数 '+k,sortVal:k==='未知'?-1:Math.round(Number(k)*10),rows:[]});
   byConst.get(k).rows.push(row);
  }
  for(const b of byConst.values()){
   const st=qq151GroupStats(b.rows,all,reps,fullMode);
   if(st.count>0)groups.push({label:b.label,sortVal:b.sortVal,stats:st});
  }
  groups.sort((a,b)=>b.sortVal-a.sortVal);
  sectionTitle=`LV ${spec.level} 细定数进度拆分（${fullMode?'全体难度全谱面':'玩家 OP 构成'}）`;
 }else{
  // 我的 OP: full player OP hero + automatic LV 10–15+ (16 on JP) level breakdown grid!
  const scoped=all.filter(inDiff);
  heroPool=scoped;
  heroScopeNote=diffNote?diffNote+' 全部谱面':'全曲总览';
  const byLv=new Map();
  for(const row of rangedAll){
   if(!inDiff(row))continue;
   const lv=String(row.level||'').trim(),rk=qq151LevelRank(lv);
   if(rk<10||rk>(region==='cn'?15.5:16.5))continue;
   if(!byLv.has(lv))byLv.set(lv,{label:'LV '+lv,sortVal:rk*10,rows:[]});
   byLv.get(lv).rows.push(row);
  }
  for(const b of byLv.values()){
   const st=qq151GroupStats(b.rows,all,reps,fullMode);
   if(st.count>0)groups.push({label:b.label,sortVal:b.sortVal,stats:st});
  }
  groups.sort((a,b)=>b.sortVal-a.sortVal);
  sectionTitle=`各等级 OP 分布（${rangeText}${fullMode?' · 全体难度全谱面':''}）`;
 }

 const overall=qq151GroupStats(heroPool,all,reps,fullMode);
 const pref=typeof preferences==='function'?preferences():{};
 if(pref?.trophyId&&(!Array.isArray(trophyData)||!trophyData.length)){
  try{
   const td=await api('/asset/profile-trophies');
   if(Array.isArray(td?.trophies))trophyData=td.trophies;
   else if(Array.isArray(td))trophyData=td;
  }catch{}
 }
 const theme=QQ151_VALID_THEMES.includes(themeId)?themeId:resolvedArtTheme('auto',version);
 const t=shareExportThemeSpec108(theme);
 const boardKey=pref.board||'none';
 const ccOp236=typeof resolveExportCustomCard236==='function'?resolveExportCustomCard236('op',spec?.customCard):null;
 const bs=ccOp236&&typeof resolveCardBoardSpec236==='function'?resolveCardBoardSpec236({board:boardKey,theme},ccOp236):shareBoardSpec108(boardKey,theme);
 const bsStroke=bs.isDark?(bs.strokeColor||'rgba(72,214,172,0.34)'):'rgba(255,255,255,0.84)';
 const verMeta=typeof CONSTANT_VERSIONS!=='undefined'?CONSTANT_VERSIONS.find(v=>v.version===version):null;
 const verName=verMeta&&typeof versionLabel==='function'?versionLabel(verMeta):String(version);
 const regionTxt=shareExportRegionLabel108(region);
 const trophy=current&&!current.empty&&typeof selectedTrophy109==='function'?selectedTrophy109(typeof trophyData!=='undefined'?trophyData:[],pref,current.player):null;
 const playerName=current&&!current.empty&&typeof profilePlayerName==='function'?profilePlayerName():'DeepChuni';
 const dateStr=new Date().toLocaleDateString('zh-CN');
 const label=spec.kind==='category'?'分类 OP · '+spec.grouping:spec.constRange?('定数 OP · '+(spec.constRange.tag||'')):spec.level?'等级 OP · LV '+spec.level:'我的 OP 总览';

 // Load official theme logo, backdrop, avatar, trophy & class emblem via shared asset loader!
 const assetModel={
  theme,
  version,
  avatar:current&&!current.empty&&typeof avatarHeadURL==='function'?avatarHeadURL(pref):themeHeadURL('avatar-blue-whale-reference'),
  trophyArt:trophy?.art?themeURL(trophy.art):trophy?.id&&(trophy.color==='image'||/^(?:Spirit|Tribute|Legend) of /i.test(trophy.name||''))?'/game-art/trophy/'+Number(trophy.id):null,
  trophyName:trophy?.name||'',
  trophyColor:typeof trophyColor==='function'?trophyColor(trophy):(trophy?.color||'normal'),
  classEmblem:current?.player&&typeof playerClassEmblem120==='function'?playerClassEmblem120(current.player,pref):null,
  board:boardKey,
  customCard:ccOp236,
  groups:[]
 };
 const images=await shareExportLoadAssets(assetModel,typeof onProgress==='function'?onProgress:()=>{},signal);

 // Dynamic studio canvas geometry (1440px wide, 2 columns when >= 6 groups for crisp readability)
 const isMysteryOp232=theme==='mystery';
 const W=1440,pad=44,innerW=W-pad*2;
 const topShift=theme==='mate'?16:8;
 const brandY=22+topShift;
 const heroY=brandY+92,heroH=334;
 const secY=heroY+heroH+22,secH=48;
 const cols=groups.length>=6?2:1;
 const cardGap=16;
 const cardW=cols===2?(innerW-cardGap)/2:innerW;
 const cardH=126;
 const gridY=secY+secH+16;
 const gridRows=Math.max(1,Math.ceil(groups.length/cols));
 const gridH=groups.length?gridRows*cardH+(gridRows-1)*cardGap:110;
 const footBand=theme==='mate'?96:76;
 const H=Math.max(760,gridY+gridH+24+footBand);

 const safeScale=Math.min(1,15800/H,Math.sqrt(15500000/(W*H)));
 const canvas=document.createElement('canvas');
 canvas.width=Math.max(1,Math.round(W*safeScale));
 canvas.height=Math.max(1,Math.round(H*safeScale));
 const ctx=canvas.getContext('2d');
 ctx.scale(canvas.width/W,canvas.height/H);

 // 1. Full 9-Theme Official Art Backdrop
 shareCanvasThemeBackdrop108(ctx,theme,images,W,H,false);

 // 2. Top Brand Strip (strictly non-overlapping left logo+title vs right pill chain)
 const logo=images.get('logo');
 let titleX=pad;
 if(logo&&logo.naturalWidth&&logo.naturalHeight){
  if(theme==='mate'){
   ctx.save();
   const halo=ctx.createRadialGradient(pad+96,brandY+36,12,pad+96,brandY+36,122);
   halo.addColorStop(0,'rgba(255,255,255,0.92)');halo.addColorStop(0.65,'rgba(255,252,236,0.55)');halo.addColorStop(1,'rgba(255,255,255,0)');
   ctx.fillStyle=halo;ctx.fillRect(pad-28,brandY-20,248,116);
   ctx.restore();
  }
  ctx.save();
  ctx.shadowColor=t.isDark?'rgba(0,0,0,0.48)':'rgba(48,30,96,0.22)';ctx.shadowBlur=10;ctx.shadowOffsetY=2;
  const placed=shareCanvasImageContain108(ctx,logo,pad,brandY-2,196,78,0,0.5);
  ctx.restore();
  titleX=pad+Math.ceil(placed.w)+20;
  ctx.fillStyle=t.pillBorder;
  shareCanvasRound(ctx,titleX-11,brandY+14,2.5,46,2);ctx.fill();
 }
 let rightCursor=W-pad;
 const pDate=shareCanvasPill108(ctx,dateStr,rightCursor,brandY+20,{align:'right',size:14.5,weight:800,height:34,padX:13,bg:t.pillBg,border:t.pillBorder,color:t.inkSub});
 rightCursor=pDate.x-8;
 const pVer=shareCanvasPill108(ctx,`${regionTxt} · ${verName}`,rightCursor,brandY+20,{align:'right',size:15,weight:800,height:34,padX:14,bg:t.pillBg,border:t.pillBorder,color:t.pillText});
 rightCursor=pVer.x-8;
 const pTheme=shareCanvasPill108(ctx,t.name,rightCursor,brandY+20,{align:'right',size:15,weight:900,height:34,padX:14,bg:t.pillBg,border:t.sectionAccent,color:t.sectionAccent});
 const maxTitleW=Math.max(220,pTheme.x-titleX-18);
 shareCanvasText(ctx,label,titleX,brandY+36,maxTitleW,32,t.headerInk||t.ink,900);
 shareCanvasText(ctx,`DeepChuni  ·  ${fullMode?'全谱面分数 OP':'玩家 OP 构成'}  ·  ${heroScopeNote}`,titleX,brandY+64,maxTitleW,15.5,t.headerSub||t.inkSub,800);

 // 3. Player Passport + Hero OP Card (using authentic shareCanvasBoard or Custom Profile Card)
 if(ccOp236&&typeof drawCardCustomBackdrop236==='function'){
  drawCardCustomBackdrop236(ctx,ccOp236,images,pad,heroY,innerW,heroH,24,{board:boardKey,theme});
  if(typeof drawCardCustomLayers236==='function')drawCardCustomLayers236(ctx,ccOp236,images,pad,heroY,innerW,heroH,24,'back');
 }else{
  shareCanvasBoard(ctx,{board:boardKey,theme},pad,heroY,innerW,heroH,24);
 }

 // Top row inside board
 shareCanvasPill108(ctx,bs.badge,pad+22,heroY+14,{size:14.5,weight:900,height:32,padX:15,bg:bs.pillBg,border:bs.border,color:bs.ink});
 let boardRight=pad+innerW-22;
 const pScope=shareCanvasPill108(ctx,`${heroScopeNote} · ${overall.count} ${fullMode?'谱':'曲'}`,boardRight,heroY+14,{align:'right',size:14,weight:800,height:32,padX:13,bg:bs.pillBg,border:bs.border,color:bs.ink});
 boardRight=pScope.x-8;
 shareCanvasPill108(ctx,fullMode?'全谱面分数 OP':'玩家 OP 构成',boardRight,heroY+14,{align:'right',size:14,weight:800,height:32,padX:13,bg:bs.pillBg,border:bs.border,color:bs.muted});

 // Frosted Nameplate + Dedicated Non-Overlapping Right OP Showcase
 const npX=pad+22,npY=heroY+56,npW=innerW-44,npH=156;
 ctx.save();
 ctx.fillStyle=bs.frostBg;shareCanvasRound(ctx,npX,npY,npW,npH,18);ctx.fill();
 ctx.strokeStyle=bsStroke;ctx.lineWidth=1.6;ctx.stroke();
 ctx.restore();
 if(isMysteryOp232)mysteryDrawHeroInlay232(ctx,images,npX,npY,npW,npH,0.53);

 // Avatar
 const ax=npX+18,ay=npY+18,aSize=120;
 ctx.save();
 ctx.fillStyle=bs.isDark?(bs.avatarRim||'rgba(52,245,181,0.56)'):'#ffffff';
 shareCanvasRound(ctx,ax-4,ay-4,aSize+8,aSize+8,20);ctx.fill();
 ctx.restore();
 const avImg=images.get('avatar');
 const avCrop=avImg&&typeof avatarHeadCropRect138==='function'?avatarHeadCropRect138(avImg):null;
 if(avImg&&avCrop){
  ctx.save();shareCanvasRound(ctx,ax,ay,aSize,aSize,16);ctx.clip();
  ctx.drawImage(avImg,avCrop.sx,avCrop.sy,avCrop.sw,avCrop.sh,ax,ay,aSize,aSize);
  ctx.restore();
 }else{
  shareCanvasImage(ctx,avImg,ax,ay,aSize,aSize,true,16);
 }

 // Strict horizontal partition: Left Name/Trophy zone vs Right OP Hero zone (510px wide)
 const opZoneW=510;
 const opZoneX=npX+npW-opZoneW;
 const nameX=ax+aSize+22;
 const nameMaxW=Math.max(220,opZoneX-nameX-26);
 const opDisplayName236=(ccOp236?.name?.trim())||playerName;
 if(ccOp236&&typeof drawCardNameStyled236==='function')drawCardNameStyled236(ctx,opDisplayName236,nameX,ay+36,nameMaxW,40,bs.ink,ccOp236);
 else shareCanvasText(ctx,opDisplayName236,nameX,ay+36,nameMaxW,40,bs.ink,900);
 shareCanvasText(ctx,`${regionTxt}  ·  ${verName}  ·  已游玩 ${overall.played} / ${overall.count} ${fullMode?'谱':'曲'}`,nameX,ay+64,nameMaxW,16,bs.muted,800);
 shareCanvasTrophyPlate108(ctx,assetModel,images,nameX,ay+78,Math.min(480,nameMaxW),46,'left');

 // Hairline divider between Nameplate & OP Hero Box
 ctx.save();
 ctx.strokeStyle=bsStroke;ctx.lineWidth=1.4;
 ctx.beginPath();ctx.moveTo(opZoneX,npY+18);ctx.lineTo(opZoneX,npY+npH-18);ctx.stroke();
 ctx.restore();

 // Right OP Hero Showcase (100% right-aligned, stacked vertically — ZERO tier-color text labels!)
 const opRightX=npX+npW-24;
 const heroVis=qq151OpTierVisual(overall.pct,Boolean(bs.isDark));
 ctx.save();
 ctx.textAlign='right';
 shareCanvasText(ctx,'OVER POWER',opRightX,ay+19,opZoneW-44,14.5,bs.muted,900);
 const pctStr=opFixed(overall.pct,2)+'%';
 qq151DrawOpPctText(ctx,pctStr,opRightX,ay+84,64,heroVis,Boolean(bs.isDark),true);
 const exactOpLine=`${opFixed(overall.op,3)} / ${opFixed(overall.max,3)} OP`;
 shareCanvasText(ctx,exactOpLine,opRightX,ay+112,opZoneW-44,19,bs.ink,900);
 const gapInfo=typeof calcNext001Gap==='function'&&overall.max>0?calcNext001Gap(overall.op,overall.max):null;
 const subGapLine=gapInfo&&!gapInfo.achieved?`距理论差 ${opFixed(overall.gap,3)} OP  ·  距 ${gapInfo.nextPct}% 还需 ${gapInfo.gap} OP`:`已达成理论满分！`;
 shareCanvasText(ctx,subGapLine,opRightX,ay+134,opZoneW-44,13.5,bs.muted,800);
 ctx.restore();

 // Bottom OP Luxury Crystal Bar + 6 Even Achievement KPI Tiles inside Hero Board
 const railX=pad+22,railY=npY+npH+14,railW=innerW-44,railH=16;
 qq151DrawLuxuryBar(ctx,railX,railY,railW,railH,overall.pct,heroVis,Boolean(bs.isDark),true,isMysteryOp232);

 const kpiY=railY+railH+12,kpiH=72,kpiGap=12;
 const kpis=[
  ['已游玩',`${overall.played} / ${overall.count}`,t.sectionAccent],
  ['AJC 理论',`${overall.ajc}`,'#ec4899'],
  ['AJ 以上',`${overall.aj}`,'#f59e0b'],
  ['FC 以上',`${overall.fc}`,'#10b981'],
  ['SSS+',`${overall.sssp}`,'#a855f7'],
  ['SSS 以上',`${overall.sss}`,'#eab308']
 ];
 const kpiW=(railW-kpiGap*(kpis.length-1))/kpis.length;
 kpis.forEach(([lbl,val,acc],idx)=>{
  const kx=railX+idx*(kpiW+kpiGap);
  ctx.save();
  if(isMysteryOp232&&typeof mysteryDrawEnamelCard232==='function'){
   mysteryDrawEnamelCard232(ctx,kx,kpiY,kpiW,kpiH,13,images,{corners:true,sparks:idx===0||idx===5,sparkSize:16});
  }else{
   ctx.fillStyle=bs.kpiBg;shareCanvasRound(ctx,kx,kpiY,kpiW,kpiH,13);ctx.fill();
   ctx.strokeStyle=bsStroke;ctx.lineWidth=1.2;ctx.stroke();
  }
  ctx.fillStyle=acc;shareCanvasRound(ctx,kx+10,kpiY+12,4.5,kpiH-24,2.5);ctx.fill();
  shareCanvasText(ctx,lbl,kx+22,kpiY+26,kpiW-30,13.5,bs.muted,800);
  shareCanvasText(ctx,val,kx+22,kpiY+55,kpiW-30,24,bs.ink,900);
  ctx.restore();
 });
 if(ccOp236&&typeof drawCardCustomLayers236==='function'){
  drawCardCustomLayers236(ctx,ccOp236,images,pad,heroY,innerW,heroH,24,'front');
 }

 // 4. Section Header Bar (Imperial crimson-gold lacquer plaque for 'mystery')
 ctx.save();
 if(isMysteryOp232&&typeof mysteryDrawSectionPlaque232==='function'){
  mysteryDrawSectionPlaque232(ctx,pad,secY,innerW,secH,14,images,'tiger');
 }else{
  ctx.shadowColor=t.cardShadow;ctx.shadowBlur=12;ctx.shadowOffsetY=4;
  ctx.fillStyle=t.sectionBg;shareCanvasRound(ctx,pad,secY,innerW,secH,14);ctx.fill();
  ctx.shadowColor='transparent';ctx.strokeStyle=t.sectionBorder;ctx.lineWidth=1.4;ctx.stroke();
 }
 const secBar=ctx.createLinearGradient(pad,secY,pad,secY+secH);
 secBar.addColorStop(0,t.accentBar[0]);secBar.addColorStop(0.5,t.accentBar[2]||t.accentBar[1]);secBar.addColorStop(1,t.accentBar[t.accentBar.length-1]);
 ctx.fillStyle=secBar;shareCanvasRound(ctx,pad+10,secY+10,7,secH-20,3.5);ctx.fill();
 const groupItemSum=groups.reduce((s,g)=>s+(g.stats?.count||0),0);
 shareCanvasText(ctx,sectionTitle,pad+28,secY+31,innerW-320,21,isMysteryOp232?'#fff6d1':t.ink,900);
 shareCanvasPill108(ctx,`共 ${groups.length} 组 · ${groupItemSum||overall.count} ${fullMode?'谱':'曲'}`,pad+innerW-14,secY+9,{align:'right',size:14,weight:800,height:30,padX:13,radius:10,bg:t.pillBg,border:t.pillBorder,color:t.sectionAccent});
 ctx.restore();

 // 5. Prestige Category Cards Grid
 if(!groups.length){
  ctx.save();
  ctx.fillStyle=t.sectionBg;shareCanvasRound(ctx,pad,gridY,innerW,100,16);ctx.fill();
  ctx.strokeStyle=t.sectionBorder;ctx.lineWidth=1.4;ctx.stroke();
  ctx.textAlign='center';
  shareCanvasText(ctx,`当前 ${rangeText} 范围内暂无统计分组`,W/2,gridY+58,innerW-40,22,t.inkSub,800);
  ctx.restore();
 }else{
  groups.forEach((g,i)=>{
   const col=i%cols,row=Math.floor(i/cols);
   const cx=pad+col*(cardW+cardGap);
   const cy=gridY+row*(cardH+cardGap);
   const st=g.stats;
   const vis=qq151OpTierVisual(st.pct,Boolean(t.isDark));

   ctx.save();
   if(isMysteryOp232&&typeof mysteryDrawEnamelCard232==='function'){
    mysteryDrawEnamelCard232(ctx,cx,cy,cardW,cardH,16,images,{corners:true,sparks:true,sparkSize:16,beast:true,beastOpacity:0.30});
   }else{
    ctx.shadowColor=t.cardShadow;ctx.shadowBlur=12;ctx.shadowOffsetY=4;
    const cg=ctx.createLinearGradient(cx,cy,cx,cy+cardH);
    cg.addColorStop(0,t.cardBgTop||t.sectionBg);cg.addColorStop(1,t.cardBgBot||t.sectionBg);
    ctx.fillStyle=cg;shareCanvasRound(ctx,cx,cy,cardW,cardH,16);ctx.fill();
    ctx.shadowColor='transparent';
    ctx.strokeStyle=st.crown?vis.border:t.cardBorder;
    ctx.lineWidth=st.crown?1.8:1.3;ctx.stroke();
   }

   // Left vertical prestige tier accent blade
   const lg=ctx.createLinearGradient(cx,cy+12,cx,cy+cardH-12);
   vis.barStops.forEach((c,idx,arr)=>lg.addColorStop(idx/Math.max(1,arr.length-1),c));
   ctx.fillStyle=lg;shareCanvasRound(ctx,cx+8,cy+13,6,cardH-26,3);ctx.fill();

   // Row 1: Metallic OP% + optional ALL crown vs Left label (no tier color text!)
   const rEdge=cx+cardW-18;
   const pctTxt=opFixed(st.pct,2)+'%';
   const pctW=qq151DrawOpPctText(ctx,pctTxt,rEdge,cy+40,30,vis,Boolean(t.isDark),false);

   let labelRightLimit=rEdge-pctW-10;
   if(st.crown){
    const cr=shareCanvasPill108(ctx,'✦ '+st.crown,labelRightLimit,cy+16,{align:'right',size:11.5,weight:900,height:23,padX:9,radius:8,bg:t.isDark?'rgba(250,204,21,0.18)':'#fef9c3',border:t.isDark?'rgba(250,204,21,0.52)':'rgba(202,138,4,0.45)',color:t.isDark?'#fde047':'#854d0e'});
    labelRightLimit=cr.x-7;
   }
   const labelMaxW=Math.max(96,labelRightLimit-(cx+24));
   shareCanvasText(ctx,g.label,cx+24,cy+39,labelMaxW,24,t.ink,900);

   // Row 2: Exact OP / Max on left, Gap + Count on right
   const opMeta=`${opFixed(st.op,2)} / ${opFixed(st.max,2)} OP`;
   const rightMeta=`差 ${opFixed(st.gap,2)}  ·  ${st.played}/${st.count} ${fullMode?'谱':'曲'}`;
   shareCanvasText(ctx,opMeta,cx+24,cy+63,cardW*0.52,14.5,t.inkSub,800);
   ctx.textAlign='right';
   shareCanvasText(ctx,rightMeta,rEdge,cy+63,cardW*0.42,14,t.inkMuted||t.inkSub,700);
   ctx.textAlign='left';

   // Row 3: Luxury Crystal Progress Bar
   const bx=cx+24,by=cy+73,bw=cardW-42,bh=11;
   qq151DrawLuxuryBar(ctx,bx,by,bw,bh,st.pct,vis,Boolean(t.isDark),false,isMysteryOp232);

   // Row 4: Achievement Chips with colored accents
   const chips=[
    ['AJC',st.ajc,'#ec4899'],
    ['AJ',st.aj,'#f59e0b'],
    ['FC',st.fc,'#10b981'],
    ['SSS+',st.sssp,'#8b5cf6'],
    ['SSS',st.sss,'#eab308']
   ];
   let chipX=cx+24;
   const chipY=cy+93;
   for(const [cn,cv,cc] of chips){
    const active=cv>0;
    const labelStr=`${cn} ${cv}`;
    ctx.font=shareCanvasFont108(12,active?850:700);
    const tw=Math.ceil(ctx.measureText(labelStr).width);
    const cw=tw+18;
    if(chipX+cw>rEdge)break;
    ctx.fillStyle=isMysteryOp232?'#fff6d4':active?(t.isDark?cc+'26':cc+'18'):t.pillBg;
    shareCanvasRound(ctx,chipX,chipY,cw,23,7);ctx.fill();
    ctx.strokeStyle=active?cc+'66':t.pillBorder;ctx.lineWidth=1.1;ctx.stroke();
    const chipInk=isMysteryOp232?{AJC:'#921849',AJ:'#7a3408',FC:'#10624a','SSS+':'#5f278b',SSS:'#6b4207'}[cn]:t.isDark?'#f8fafc':cc;
    shareCanvasText(ctx,labelStr,chipX+9,chipY+15.5,tw+2,12,active?chipInk:(t.inkMuted||t.inkSub),active?850:700);
    chipX+=cw+7;
   }
   ctx.restore();
  });
 }

 // 6. Footer
 const footScope=spec.kind==='op'&&spec.level?label:`${label}（${rangeText}）`;
 if(isMysteryOp232){
  mysteryDrawFooter232(ctx,W,H,pad,`DeepChuni · ${footScope} · ${regionTxt} ${verName}`,`${t.badge} · ${dateStr}`);
 }else{
  const footY=H-(theme==='mate'?66:52);
  ctx.save();
  ctx.fillStyle=t.pillBg;shareCanvasRound(ctx,pad,footY,innerW,40,12);ctx.fill();
  ctx.strokeStyle=t.pillBorder;ctx.lineWidth=1.2;ctx.stroke();
  shareCanvasText(ctx,`DeepChuni  ·  ${footScope}  ·  ${regionTxt} ${verName}  ·  非官方工具，素材版权归 SEGA 所有`,pad+18,footY+26,innerW-320,14.5,t.footerInk||t.inkSub,800);
  ctx.textAlign='right';
  shareCanvasText(ctx,`${t.name}  ·  ${dateStr}`,pad+innerW-18,footY+26,280,15,t.sectionAccent,900);
  ctx.restore();
 }

 return {canvas,total:groups.length||overall.count,label};
}

// ============================================================================
// DeepChuni v152 · QQ Bot Song Overview Card (modeled on arcade constant/notes card)
// & Direct Detailed sdvx.in Chart Sheet Renderer
// ============================================================================

function qq152StrokeFillText(ctx,text,x,y,maxW,size,fillColor,strokeColor,weight=900,strokeW=4,align='left'){
 ctx.save();
 ctx.font=shareCanvasFont108(size,weight);
 ctx.textAlign=align;
 let s=String(text??'');
 if(Number.isFinite(maxW)&&ctx.measureText(s).width>maxW){
  while(s.length&&ctx.measureText(s+'…').width>maxW)s=s.slice(0,-1);
  s+='…';
 }
 if(strokeColor&&strokeW>0){
  ctx.lineJoin='round';
  ctx.lineWidth=strokeW;
  ctx.strokeStyle=strokeColor;
  ctx.strokeText(s,x,y);
 }
 ctx.fillStyle=fillColor;
 ctx.fillText(s,x,y);
 ctx.restore();
}

async function qq152BrowserSongOverview(data,region,version,resolvedTheme){
 const spec=data?.spec||{};
 const info=data?.songInfo;
 if(!info||!info.song)throw Error('未找到曲目信息');
 const song=info.song;
 // Default to vibrant MATE arcade style (matching user reference) unless explicit/user theme is chosen
 const explicitTheme=String(spec.theme||'').toLowerCase();
 const savedTheme=String(data?.userTheme||'').toLowerCase();
 const theme=QQ151_VALID_THEMES.includes(explicitTheme)?explicitTheme:QQ151_VALID_THEMES.includes(savedTheme)?savedTheme:'mate';
 const t=shareExportThemeSpec108(theme);
 const isDark=Boolean(t.isDark);

 const diffsByIdx=new Map((song.difficulties||[]).map(d=>[Number(d.difficulty),d]));
 const diffRows=[];
 for(let d=0;d<=3;d++){
  if(diffsByIdx.has(d))diffRows.push({d,obj:diffsByIdx.get(d)});
 }
 if(diffsByIdx.has(4))diffRows.push({d:4,obj:diffsByIdx.get(4)});
 if(diffsByIdx.has(5))diffRows.push({d:5,obj:diffsByIdx.get(5)});

 const hasUlt=diffRows.some(r=>r.d===4);
 const W=1280;
 const barGap=14;
 const barHeights=diffRows.map(r=>(r.d>=2||r.obj?.note_designer)?100:76);
 const barsTotalH=barHeights.reduce((s,h)=>s+h,0)+Math.max(0,diffRows.length-1)*barGap;
 const barsStartY=216;
 const H=Math.max(hasUlt?804:700,barsStartY+barsTotalH+44);

 // Load theme backdrop + jacket + X-VERSE-X & MATE official logos in parallel (v255: eliminate 3-step serial waterfall!)
 const jacketId=Number(song.jacket||song.id||0);
 const assetModel={theme,avatar:'',board:'none',groups:[],qqImage:true};
 const jacketPromise=shareExportJackets103()
  .catch(()=>({}))
  .then(manifest=>shareExportImage(manifest[jacketId]||`/jacket/${jacketId}?v=103`,4000))
  .then(img=>img||shareExportImage(`/jacket/${jacketId}?v=90`,3000));
 const [images,jacketImg,xverseLogo,xvxLogo,mateLogo,matePlusLogo]=await Promise.all([
  shareExportLoadAssets(assetModel,()=>{}),
  jacketPromise,
  shareExportImage('/theme/art-xverse-logo',3000),
  shareExportImage('/theme/art-xvx-logo',3000),
  shareExportImage('/theme/art-mate-logo',3000),
  shareExportImage('/theme/art-mate-plus-logo',3000)
 ]);

 const canvas=document.createElement('canvas');
 canvas.width=W;canvas.height=H;
 const ctx=canvas.getContext('2d');

 // 1. Vibrant Official Theme Wallpaper Backdrop + Subtle Readability Sheen
 shareCanvasThemeBackdrop108(ctx,theme,images,W,H,false);
 ctx.save();
 ctx.fillStyle=isDark?'rgba(6,10,20,0.22)':'rgba(255,255,255,0.16)';
 ctx.fillRect(0,0,W,H);
 ctx.restore();

 // 2. Left Column: Square Jacket + 4 Metadata Rows (分类 / 版本 / BPM / 上线时间)
 const leftX=56,jackY=48,jackSize=296;
 ctx.save();
 ctx.shadowColor=isDark?'rgba(0,0,0,0.55)':'rgba(40,25,10,0.22)';
 ctx.shadowBlur=18;ctx.shadowOffsetY=6;
 ctx.fillStyle=isDark?'rgba(30,41,59,0.9)':'#ffffff';
 shareCanvasRound(ctx,leftX-4,jackY-4,jackSize+8,jackSize+8,8);ctx.fill();
 ctx.restore();
 shareCanvasImage(ctx,jacketImg,leftX,jackY,jackSize,jackSize,true,4);

 const rawGenre=typeof normalizeGenreKey108==='function'?normalizeGenreKey108(song.genre):String(song.genre||'');
 const genreTxt=typeof genreDisplayLabel108==='function'?genreDisplayLabel108(rawGenre,region):rawGenre||'—';
 const verTxt=String(info.versionTitle||song.version||'—').replace(/^CHUNITHM\s+/i,'').trim()||'—';
 const bpmVal=Number(song.bpm);
 const bpmTxt=Number.isFinite(bpmVal)&&bpmVal>0?bpmVal.toFixed(1):'—';
 const relTxt=String(info.releaseDate||'—').slice(0,10)||'—';

 const metaRows=[
  ['分类',genreTxt],
  ['版本',verTxt],
  ['BPM',bpmTxt],
  ['上线时间',relTxt]
 ];
 const metaStartY=jackY+jackSize+30;
 const metaRowH=48,metaStep=58,chipW=108;
 const inkMain=isDark?'#f8fafc':'#111827';
 const inkHalo=isDark?'rgba(8,12,24,0.75)':'rgba(255,255,255,0.88)';

 metaRows.forEach(([k,v],idx)=>{
  const ry=metaStartY+idx*metaStep;
  ctx.save();
  ctx.fillStyle='rgba(76,78,84,0.78)';
  shareCanvasRound(ctx,leftX,ry,chipW,metaRowH,12);ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,0.22)';
  ctx.lineWidth=1.2;ctx.stroke();
  ctx.textAlign='center';
  ctx.font=shareCanvasFont108(20,850);
  ctx.fillStyle='#ffffff';
  ctx.fillText(k,leftX+chipW/2,ry+31);
  ctx.restore();
  qq152StrokeFillText(ctx,v,leftX+chipW+16,ry+32,210,23,inkMain,inkHalo,900,3.5,'left');
 });

 // 3. Right Column: Bold Title, Artist, 3 Version Logos (X-VERSE / X-VERSE-X / MATE), & Difficulty Capsules
 const rightX=402,rightW=W-rightX-52;
 // Auto-size title cleanly so long names never look cramped
 ctx.font=shareCanvasFont108(46,900);
 let titleSize=46;
 while(titleSize>30&&ctx.measureText(song.title||'').width>rightW){
  titleSize-=2;
  ctx.font=shareCanvasFont108(titleSize,900);
 }
 qq152StrokeFillText(ctx,song.title||'',rightX,96,rightW,titleSize,inkMain,inkHalo,900,5,'left');
 const artistLine223=(song.deleted||spec.isDeletedSong)?`[已删除曲] · ${song.artist||'—'}`:(song.artist||'—');
 qq152StrokeFillText(ctx,artistLine223,rightX,144,rightW,25,isDark?'#e2e8f0':'#1e222d',inkHalo,800,3.5,'left');

 // 3 Version Constant Column Centers + 6 Note Column Centers
 const colVerX=[rightX+168,rightX+260,rightX+358];
 const colNoteX=[rightX+442,rightX+512,rightX+582,rightX+652,rightX+722,rightX+788];

 // Official Version Logos right above the 3 constant columns (y = 156..206), driven by songInfo.recentVersions
 const logoCenterY=181;
 const recentVers150=Array.isArray(info?.recentVersions)&&info.recentVersions.length===3?info.recentVersions:[24500,25000,25500];
 for(let ci=0;ci<3;ci++){
  const cv=Number(recentVers150[ci]),cx=colVerX[ci];
  if(cv===24000){
   if(xverseLogo&&xverseLogo.naturalWidth)shareCanvasImageContain108(ctx,xverseLogo,cx-52,logoCenterY-25,104,50,0.5,0.5);
   else qq152StrokeFillText(ctx,'X-VERSE',cx,logoCenterY+6,84,15,inkMain,inkHalo,900,2,'center');
  }else if(cv===24500){
   if(xvxLogo&&xvxLogo.naturalWidth)shareCanvasImageContain108(ctx,xvxLogo,cx-52,logoCenterY-25,104,50,0.5,0.5);
   else qq152StrokeFillText(ctx,'XVX',cx,logoCenterY+6,84,16,inkMain,inkHalo,900,2,'center');
  }else if(cv===25000){
   if(mateLogo&&mateLogo.naturalWidth)shareCanvasImageContain108(ctx,mateLogo,cx-52,logoCenterY-25,104,50,0.5,0.5);
   else qq152StrokeFillText(ctx,'MATE',cx,logoCenterY+6,84,16,inkMain,inkHalo,900,2,'center');
  }else if(cv===25500){
   if(matePlusLogo&&matePlusLogo.naturalWidth){
    shareCanvasImageContain108(ctx,matePlusLogo,cx-52,logoCenterY-25,104,50,0.5,0.5);
   }else if(mateLogo&&mateLogo.naturalWidth){
    shareCanvasImageContain108(ctx,mateLogo,cx-54,logoCenterY-26,84,44,0.5,0.5);
    qq152StrokeFillText(ctx,'PLUS',cx+34,logoCenterY+14,38,11,'#ec4899',inkHalo,900,2.2,'center');
   }else{
    qq152StrokeFillText(ctx,'MATE+',cx,logoCenterY+6,84,16,inkMain,inkHalo,900,2,'center');
   }
  }else{
   const lbl=typeof gameVersionCode==='function'?gameVersionCode(cv,String(cv)):String(cv);
   qq152StrokeFillText(ctx,lbl,cx,logoCenterY+6,84,15,inkMain,inkHalo,900,2,'center');
  }
 }

 // Thin accent hairline below logos
 ctx.save();
 ctx.strokeStyle=isDark?'rgba(255,255,255,0.22)':'rgba(180,140,60,0.38)';
 ctx.lineWidth=1.5;
 ctx.beginPath();ctx.moveTo(rightX,206);ctx.lineTo(rightX+rightW,206);ctx.stroke();
 ctx.restore();

 // Difficulty Badge Palette matching official CHUNITHM arcade colors
 const diffSpec={
  0:{label:'BASIC',bg:'#1ac64b',txt:'#ffffff',border:null},
  1:{label:'ADV',bg:'#f5a618',txt:'#ffffff',border:null},
  2:{label:'EXPERT',bg:'#f03d52',txt:'#ffffff',border:null},
  3:{label:'MASTER',bg:'#a318c7',txt:'#ffffff',border:null},
  4:{label:'ULTIMA',bg:'#12141c',txt:'#fda4af',border:'#f43f5e'},
  5:{label:'WE',bg:'#0284c7',txt:'#ffffff',border:'#38bdf8'}
 };
 const noteCols=[
  ['NOTES','total','#f8fafc'],
  ['TAP','tap','#fb7185'],
  ['HOLD','hold','#fcd34d'],
  ['SLIDE','slide','#60a5fa'],
  ['AIR','air','#4ade80'],
  ['FLICK','flick','#cbd5e1']
 ];

 let curY=barsStartY;
 diffRows.forEach(({d,obj},idx)=>{
  const bh=barHeights[idx];
  const ds=diffSpec[d]||diffSpec[3];
  const isHighlighted=spec.difficulty!=null&&Number(spec.difficulty)===d;

  // Translucent Rounded Grey Capsule matching arcade constant card
  ctx.save();
  ctx.shadowColor=isDark?'rgba(0,0,0,0.45)':'rgba(20,16,8,0.18)';
  ctx.shadowBlur=14;ctx.shadowOffsetY=4;
  ctx.fillStyle=isDark?'rgba(24,30,44,0.86)':'rgba(62,64,70,0.78)';
  shareCanvasRound(ctx,rightX,curY,rightW,bh,18);ctx.fill();
  ctx.shadowColor='transparent';
  ctx.strokeStyle=isHighlighted?'#facc15':'rgba(255,255,255,0.22)';
  ctx.lineWidth=isHighlighted?2.6:1.2;
  ctx.stroke();
  ctx.restore();

  // Difficulty pill on left
  const badgeW=112,badgeH=40;
  const badgeX=rightX+18;
  const badgeY=curY+(bh>=96?18:18);
  ctx.save();
  ctx.fillStyle=ds.bg;
  shareCanvasRound(ctx,badgeX,badgeY,badgeW,badgeH,9);ctx.fill();
  if(ds.border){ctx.strokeStyle=ds.border;ctx.lineWidth=1.8;ctx.stroke();}
  ctx.textAlign='center';
  ctx.font=shareCanvasFont108(20,900);
  ctx.fillStyle=ds.txt;
  ctx.fillText(ds.label,badgeX+badgeW/2,badgeY+27.5);
  ctx.restore();

  // 3 Recent Version Constants (X-VERSE | X-VERSE-X | MATE)
  const constTriple=info.recentConstants?.[d]||[null,null,null];
  const constBaseline=badgeY+29;
  ctx.save();
  ctx.textAlign='center';
  for(let ci=0;ci<3;ci++){
   const cv=constTriple[ci];
   const hasVal=typeof cv==='number'&&Number.isFinite(cv);
   ctx.font=shareCanvasFont108(hasVal?26:22,hasVal?900:700);
   ctx.fillStyle=hasVal?'#ffffff':'rgba(226,232,240,0.72)';
   ctx.fillText(hasVal?cv.toFixed(1):'—',colVerX[ci],constBaseline);
  }
  ctx.restore();

  // 6 Colored Note Breakdown Columns (NOTES / TAP / HOLD / SLIDE / AIR / FLICK)
  const notes=obj?.notes;
  const noteTopY=curY+(bh>=96?28:26);
  const noteValY=curY+(bh>=96?55:54);
  ctx.save();
  ctx.textAlign='center';
  noteCols.forEach(([hdr,key,color],ni)=>{
   const nx=colNoteX[ni];
   ctx.font=shareCanvasFont108(15,850);
   ctx.fillStyle=color;
   ctx.fillText(hdr,nx,noteTopY);
   let val=null;
   if(typeof notes==='number'&&key==='total')val=notes;
   else if(notes&&typeof notes==='object'&&Number.isFinite(Number(notes[key]))&&Number(notes[key])>0)val=Number(notes[key]);
   ctx.font=shareCanvasFont108(21,900);
   ctx.fillStyle=val!=null?'#ffffff':'rgba(226,232,240,0.68)';
   ctx.fillText(val!=null?String(val):'—',nx,noteValY);
  });
  ctx.restore();

  // Bottom strip inside EXPERT / MASTER / ULTIMA / WE:
  // Left half (420..800): v188 3-Edition Fitted Constants (in exact original dark-capsule style, zero extra height!)
  // Right half (814..1210): DESIGNER line (original position untouched!)
  if(bh>=96){
   const desX=colNoteX[0]-30;
   const fitId188=d===5?([obj?.weId,obj?.id,obj?.songId,song.weId,song.id].map(Number).find(id=>id>=8000)||song.id):song.id;
   const fc188=typeof fittedConstantEntry188==='function'?fittedConstantEntry188(fitId188,d,d===5?{...obj,title:obj?.title||song.title,origin_id:obj?.origin_id||obj?.originId||song.id}:obj):null;
   if(fc188){
    const baseConst=d<5?(typeof constTriple[2]==='number'&&Number.isFinite(constTriple[2])?constTriple[2]:typeof constTriple[1]==='number'&&Number.isFinite(constTriple[1])?constTriple[1]:Number.isFinite(Number(obj?.level_value))?Number(obj.level_value):null):null;
    const delta=baseConst!=null?Number((fc188.hyb-baseConst).toFixed(2)):null;
    const dStr=delta!=null?((delta>0.004?'+':delta<-0.004?'':'±')+(Math.abs(delta)<=0.004?'0.00':delta.toFixed(2))):'';
    const dColor=delta!=null&&delta>=0.15?'#fca5a5':delta!=null&&delta<=-0.15?'#6ee7b7':'#cbd5e1';
    const pillX=rightX+18,pillY=curY+69,pillW=44,pillH=20;
    ctx.save();
    ctx.fillStyle='#6366f1';
    shareCanvasRound(ctx,pillX,pillY,pillW,pillH,5);ctx.fill();
    ctx.textAlign='center';
    ctx.font=shareCanvasFont108(12.5,900);
    ctx.fillStyle='#ffffff';
    ctx.fillText('拟合',pillX+pillW/2,pillY+14.5);
    ctx.textAlign='left';
    let cx=pillX+pillW+8;
    const mainTxt=fc188.hyb.toFixed(2);
    ctx.font=shareCanvasFont108(17,900);
    ctx.fillStyle='#ffffff';
    ctx.fillText(mainTxt,cx,curY+84.5);
    cx+=ctx.measureText(mainTxt).width+6;
    if(dStr){
     ctx.font=shareCanvasFont108(14,900);
     ctx.fillStyle=dColor;
     ctx.fillText(dStr,cx,curY+84);
     cx+=ctx.measureText(dStr).width+8;
    }
    const fitLbl188=typeof fittedSourceLabel188==='function'?fittedSourceLabel188(fc188,true):(fc188.extOnly?'仅站外':'站内+站外');
    const subTxt=fitLbl188+(fc188.hasSite&&fc188.hasExt?(' '+fc188.site.toFixed(2)+'/'+fc188.ext.toFixed(2)):'');
    const maxSubW=Math.max(60,desX-14-cx);
    shareCanvasText(ctx,subTxt,cx,curY+84,maxSubW,13.5,'#cbd5e1',750);
    ctx.restore();
   }
   const designer=String(obj?.note_designer||'—').trim()||'—';
   ctx.save();
   shareCanvasText(ctx,`DESIGNER  ·  ${designer}`,desX,curY+84,rightX+rightW-desX-18,15,'#e2e8f0',750);
   ctx.restore();
  }

  curY+=bh+barGap;
 });

 // 4. Clean Bottom-Right Watermark
 qq152StrokeFillText(ctx,'Generated by DeepChuni',W-52,H-16,380,15.5,inkMain,inkHalo,800,3,'right');

 return {canvas,total:diffRows.length,label:`查歌 · ${song.title}`};
}

async function renderKitSheet({version,id,revision}){
 if(!/^[a-zA-Z0-9_-]{1,64}$/.test(version)||!/^\d{4}_0[0-5]$/.test(id)||!/^\d+$/.test(revision))throw Error('谱面版本无效');
 const base='/chart-kit/'+version;
 const [{loadOverviewAssets,renderChartImage},{loadChart,keyFrom}]=await Promise.all([
  import(base+'/sdk/overview.js'),import(base+'/sdk/chart.js')
 ]);
 const [chart,assets]=await Promise.all([
  loadChart({baseUrl:base+'/charts',getKey:keyFrom('/api/chart-key')},id,revision),
  loadOverviewAssets(base+'/assets')
 ]);
 return renderChartImage(chart,{assets,maxPixels:16e6});
}
async function qq152BrowserSongChart(data,region,version,resolvedTheme){
 const spec=data?.spec||{};
 const info=data?.songInfo;
 const sc=info?.sdvxChart||{};
 if(!info?.song||(!sc.sid&&!spec.kitChart))throw Error('未找到该难度的谱面图源');
 const song=info.song;
 const diff=Number(spec.difficulty??3);
 const dObj=diff<5?(song.difficulties||[]).find(x=>Number(x.difficulty)===diff):null;

 // 1. Load pre-composited sheet AND jacket in parallel (v255: eliminate serial waterfall on song-chart!)
 const sheetUrl=`/api/chart-sheet/${sc.folder}/${sc.sid}/${sc.diffKey}.webp`;
 const jacketId=Number(song.jacket||song.id||0);
 const jacketPromise=shareExportJackets103()
  .catch(()=>({}))
  .then(manifest=>shareExportImage(manifest[jacketId]||`/jacket/${jacketId}?v=103`,4000))
  .then(img=>img||shareExportImage(`/jacket/${jacketId}?v=90`,3000));
 let [sheetSource,jacketImg]=await Promise.all([
  spec.kitChart?renderKitSheet(spec.kitChart).catch(()=>null):null,
  jacketPromise
 ]);
 const fromKit=Boolean(sheetSource);
 let tempSheetCanvas=sheetSource;
 if(!sheetSource&&!sc.sid)throw Error('新版谱面暂不可用，请稍后重试');
 if(!sheetSource)sheetSource=await shareExportImage(sheetUrl,8000);
 if(!sheetSource){
  const [bg,obj,bar]=await Promise.all([
   shareExportImage(`/api/chart-layer/${sc.folder}/bg/${sc.sid}bg.webp`,7000),
   shareExportImage(`/api/chart-layer/${sc.folder}/obj/data${sc.sid}${sc.diffKey}.webp`,8000),
   shareExportImage(`/api/chart-layer/${sc.folder}/bg/${sc.sid}bar.webp`,7000)
  ]);
  if(!obj)throw Error('详细谱面图片暂不可用，请稍后重试');
  const tmp=document.createElement('canvas');
  tmp.width=obj.naturalWidth;tmp.height=obj.naturalHeight;
  const tctx=tmp.getContext('2d');
  tctx.fillStyle='#080c16';tctx.fillRect(0,0,tmp.width,tmp.height);
  if(bg)tctx.drawImage(bg,0,0,tmp.width,tmp.height);
  tctx.drawImage(obj,0,0,tmp.width,tmp.height);
  if(bar)tctx.drawImage(bar,0,0,tmp.width,tmp.height);
  sheetSource=tmp;
  tempSheetCanvas=tmp;
 }

 try{

 const sw=sheetSource.naturalWidth||sheetSource.width;
 const sh=sheetSource.naturalHeight||sheetSource.height;
 const pad=24,headH=152,footH=42;
 const W=Math.max(1140,sw+pad*2);
 const H=headH+pad+sh+pad+footH;

 const fitChart=typeof fitCanvasPixels197==='function'?fitCanvasPixels197(W,H,W):{width:W,height:H,scale:1};
 const canvas=document.createElement('canvas');
 canvas.width=fitChart.width;canvas.height=fitChart.height;
 const ctx=canvas.getContext('2d');
 if(!ctx)throw Error('当前设备无法生成图片，请刷新重试');
 if(canvas.width!==W||canvas.height!==H)ctx.scale(canvas.width/W,canvas.height/H);

 // Deep arcade canvas backdrop
 ctx.fillStyle='#070b14';
 ctx.fillRect(0,0,W,H);

 // Top Arcade Header Bar
 const diffMeta={
  0:{label:'BASIC',color:'#16a34a'},
  1:{label:'ADVANCED',color:'#d97706'},
  2:{label:'EXPERT',color:'#ef4444'},
  3:{label:'MASTER',color:'#a855f7'},
  4:{label:'ULTIMA',color:'#f43f5e'},
  5:{label:"WORLD'S END",color:'#0ea5e9'}
 }[diff]||{label:'MASTER',color:'#a855f7'};

 const hg=ctx.createLinearGradient(0,0,W,headH);
 hg.addColorStop(0,'#111a2e');hg.addColorStop(0.55,'#0d1424');hg.addColorStop(1,'#131c33');
 ctx.fillStyle=hg;ctx.fillRect(0,0,W,headH);
 ctx.fillStyle=diffMeta.color;ctx.fillRect(0,0,10,headH);
 ctx.fillStyle='rgba(148,163,184,0.22)';ctx.fillRect(0,headH-1,W,1);

 // Jacket
 const jx=28,jy=20,js=112;
 shareCanvasImage(ctx,jacketImg,jx,jy,js,js,true,12);
 ctx.strokeStyle='rgba(255,255,255,0.28)';ctx.lineWidth=2;
 shareCanvasRound(ctx,jx,jy,js,js,12);ctx.stroke();

 // Title, Artist, Difficulty Pill & Constant/BPM/Designer
 const tx=jx+js+22;
 const rightZoneW=430;
 const titleMaxW=Math.max(300,W-tx-rightZoneW-30);
 const lvTxt=diff===5?(sc.weInfo?.tag||'WE'):`${diffMeta.label} ${dObj?.level||spec.level||''}`.trim();
 const constVal=dObj&&typeof dObj.level_value==='number'&&Number.isFinite(dObj.level_value)?dObj.level_value.toFixed(1):(spec.constStr||'');
 const badgeText=diff===5?`WORLD'S END · ${lvTxt}`:`${lvTxt}${constVal?' · 定数 '+constVal:''}`;

 shareCanvasPill108(ctx,badgeText,tx,jy,{size:15,weight:900,height:30,padX:12,radius:8,bg:diffMeta.color,border:'rgba(255,255,255,0.3)',color:'#ffffff'});
 shareCanvasText(ctx,song.title||'',tx,jy+66,titleMaxW,32,'#f8fafc',900);
 const designer=diff===5?(sc.weInfo?.designer||'—'):(dObj?.note_designer||'—');
 const bpmVal=diff===5?(sc.weInfo?.bpm||song.bpm||'—'):(song.bpm||'—');
 shareCanvasText(ctx,`${song.artist||'—'}   ·   BPM ${bpmVal}   ·   谱师: ${designer}`,tx,jy+102,titleMaxW,17,'#94a3b8',700);

 // Right-side 6 Colored Note Breakdown Grid inside Header
 const notes=dObj?.notes;
 if(notes){
  const rx=W-rightZoneW-16;
  const cols=[
   ['NOTES','total','#f8fafc'],
   ['TAP','tap','#fb7185'],
   ['HOLD','hold','#fcd34d'],
   ['SLIDE','slide','#60a5fa'],
   ['AIR','air','#4ade80'],
   ['FLICK','flick','#cbd5e1']
  ];
  const cw=rightZoneW/6;
  ctx.save();
  ctx.fillStyle='rgba(8,12,24,0.68)';
  shareCanvasRound(ctx,rx-8,jy+20,rightZoneW+16,74,12);ctx.fill();
  ctx.strokeStyle='rgba(148,163,184,0.22)';ctx.lineWidth=1;ctx.stroke();
  ctx.textAlign='center';
  cols.forEach(([hdr,k,col],i)=>{
   const cx=rx+cw*i+cw/2;
   ctx.font=shareCanvasFont108(13.5,800);ctx.fillStyle=col;
   ctx.fillText(hdr,cx,jy+47);
   const v=typeof notes==='number'&&k==='total'?notes:(notes&&typeof notes==='object'&&Number.isFinite(Number(notes[k]))&&Number(notes[k])>0?Number(notes[k]):null);
   ctx.font=shareCanvasFont108(19,900);ctx.fillStyle=v!=null?'#ffffff':'#64748b';
   ctx.fillText(v!=null?String(v):'-',cx,jy+77);
  });
  ctx.restore();
 }

 // Center Full-Resolution Chart Sheet
 const sx=Math.round((W-sw)/2),sy=headH+pad;
 ctx.fillStyle='#080c16';
 ctx.fillRect(sx-2,sy-2,sw+4,sh+4);
 ctx.drawImage(sheetSource,sx,sy,sw,sh);
 ctx.strokeStyle='rgba(56,189,248,0.28)';ctx.lineWidth=1.5;
 ctx.strokeRect(sx-1,sy-1,sw+2,sh+2);

 // Bottom Strip
 ctx.fillStyle='#0b1120';ctx.fillRect(0,H-footH,W,footH);
 shareCanvasText(ctx,`DeepChuni  ·  ${song.title}  ·  ${badgeText}`,24,H-15,W-340,15,'#94a3b8',800);
 ctx.textAlign='right';
 shareCanvasText(ctx,fromKit?'Generated by deepchuni.xyz':'Source: sdvx.in  ·  Generated by DeepChuni',W-24,H-15,340,14.5,'#38bdf8',800);
 ctx.textAlign='left';

 return {canvas,label:`谱面 · ${song.title} · ${diffMeta.label}`};
 }finally{
  if(tempSheetCanvas)qq150ReleaseCanvas(tempSheetCanvas);
 }
}

// ============================================================================
// v153 · QQ Bot Version Song List Image (查歌 <版本名> · 按 X-VERSE-X 等级分类出图)
// ============================================================================
async function qq153BrowserVersionSongs(spec,region,version,resolvedTheme){
 const targetVer=Number(spec.songVersion)||10000;
 const verLabel=String(spec.songVersionName||targetVer);
 const constVerLabel=Number(version)===25000?'MATE':'X-VERSE-X';
 const themeKey=QQ151_VALID_THEMES.includes(resolvedTheme)?resolvedTheme:'xvx';
 const t=shareExportSolidTheme108(themeKey);
 const explicitDiffs=Array.isArray(spec.difficulties)&&spec.difficulties.length
  ?spec.difficulties.filter(d=>Number.isInteger(d)&&d>=0&&d<=4)
  :null;

 // Build songs belonging strictly to targetVer using current loaded catalog (XVX 24500 constants & levels)
 const bySong=new Map();
 for(const r of rows){
  if(r.deleted||r.unmatched||r.level_index<0||r.level_index>4)continue;
  if(Number(r.songVersion)!==targetVer)continue;
  if(!bySong.has(r.id))bySong.set(r.id,[]);
  bySong.get(r.id).push(r);
 }
 const selected=[];
 for(const [,songCharts] of bySong){
  if(explicitDiffs){
   const dSet=new Set(explicitDiffs);
   for(const c of songCharts){
    if(dSet.has(c.level_index))selected.push({...c,ultConst:null});
   }
  }else{
   // Default: one entry per song using MASTER (or highest available diff <= 3), attaching ULTIMA XVX constant pill if present.
   const mas=songCharts.find(c=>c.level_index===3)||songCharts.slice().sort((a,b)=>b.level_index-a.level_index)[0];
   const ult=songCharts.find(c=>c.level_index===4)||null;
   if(mas)selected.push({...mas,ultConst:ult&&Number.isFinite(ult.constant)?ult.constant:null,ultLevel:ult?.level||null});
  }
 }
 if(!selected.length)throw Error(`当前曲库暂未收录 ${verLabel} 版本曲目`);

 // Group by XVX level descending (15+, 15, 14+, 14, ..., 10, ...)
 const buckets=new Map();
 for(const r of selected){
  const lv=String(r.level||'?');
  if(!buckets.has(lv))buckets.set(lv,[]);
  buckets.get(lv).push(r);
 }
 const groups=[...buckets.entries()]
  .sort(([a],[b])=>qq151LevelRank(b)-qq151LevelRank(a)||String(b).localeCompare(String(a)))
  .map(([lv,items])=>({
   level:lv,
   label:'LV '+lv,
   rows:items.sort((a,b)=>
    ((Number.isFinite(b.constant)?b.constant:-1)-(Number.isFinite(a.constant)?a.constant:-1))
    ||(b.level_index-a.level_index)
    ||String(a.title||'').localeCompare(String(b.title||''),'ja')
    ||a.id-b.id
   )
  }));

 const isMysVs232=themeKey==='mystery';
 const width=1600,pad=36,pillarW=130,innerPad=16,gap=10,columns=9;
 const gridW=width-pad*2-pillarW-innerPad*2-14;
 const tileW=(gridW-gap*(columns-1))/columns;
 const tileH=Math.round(tileW+40);
 const topPad=themeKey==='mate'?40:28,headH=166,footerBand=themeKey==='mate'?92:74;
 const groupHeights=groups.map(g=>{
  const rc=Math.max(1,Math.ceil(g.rows.length/columns));
  return Math.max(116,innerPad*2+rc*tileH+(rc-1)*gap);
 });
 const contentH=groupHeights.reduce((s,h)=>s+h+14,0);
 const height=Math.max(640,topPad+headH+22+contentH+footerBand);
 const requested=1920;
 const outputWidth=Math.max(1,Math.floor(Math.min(requested,15800*width/height,Math.sqrt(15500000*width/height))));
 const outputHeight=Math.ceil(height*outputWidth/width);

 const canvas=document.createElement('canvas');
 canvas.width=outputWidth;canvas.height=outputHeight;
 const ctx=canvas.getContext('2d');
 if(!ctx)throw Error('当前设备无法生成图片，请刷新重试');

 const model={kind:'const-table',theme:themeKey,groups,solid:true,qqImage:true};
 const images=await shareExportLoadAssets(model,()=>{},null);
 ctx.scale(canvas.width/width,canvas.height/height);
 shareCanvasThemeBackdrop108(ctx,themeKey,images,width,height,true);

 // Editorial Header Card
 if(isMysVs232){
  mysteryDrawEnamelCard232(ctx,pad,topPad,width-pad*2,headH,22,images,{corners:true,sparks:true});
  mysteryDrawHeroInlay232(ctx,images,pad,topPad+18,width-pad*2,headH-25,0.61);
 }else{
  ctx.save();
  ctx.shadowColor=t.cardShadow;ctx.shadowBlur=22;ctx.shadowOffsetY=7;
  ctx.fillStyle=t.sectionBg;
  shareCanvasRound(ctx,pad,topPad,width-pad*2,headH,22);ctx.fill();
  ctx.restore();
  ctx.strokeStyle=t.sectionBorder;ctx.lineWidth=1.8;
  shareCanvasRound(ctx,pad,topPad,width-pad*2,headH,22);ctx.stroke();
 }

 const accentGrad=ctx.createLinearGradient(pad+18,topPad+14,width-pad-18,topPad+14);
 t.accentBar.forEach((c,i)=>accentGrad.addColorStop(i/(t.accentBar.length-1),c));
 ctx.fillStyle=accentGrad;
 shareCanvasRound(ctx,pad+18,topPad+14,width-pad*2-36,5,3);ctx.fill();

 const hx=pad+32,hy=topPad+38;
 shareCanvasText(ctx,verLabel+' 版本曲目一览',hx,hy+44,960,50,t.ink,900);
 const p1=shareCanvasPill108(ctx,constVerLabel+' 定数/等级',hx,hy+64,{height:32,size:15.5,weight:900,padX:14,bg:t.pillBg,border:t.sectionAccent,color:t.ink});
 const regLabel=region==='cn'?'国服曲库':'日服全曲';
 const p2=shareCanvasPill108(ctx,regLabel,p1.x+p1.w+10,hy+64,{height:32,size:15.5,weight:800,padX:14,bg:t.pillBg,border:t.pillBorder,color:t.inkSub});
 const diffLbls=['BAS','ADV','EXP','MAS','ULT'];
 const modeTxt=explicitDiffs?explicitDiffs.map(d=>diffLbls[d]).join('+'):'按等级分类 · 含定数标注';
 const p3=shareCanvasPill108(ctx,modeTxt,p2.x+p2.w+10,hy+64,{height:32,size:15.5,weight:800,padX:14,bg:t.pillBg,border:t.pillBorder,color:t.sectionAccent});
 const countNote=`共 ${selected.length} ${explicitDiffs?'张谱面':'首曲目'} · ${groups.length} 个等级档`;
 shareCanvasText(ctx,countNote,p3.x+p3.w+16,hy+86,Math.max(180,(width-pad-312)-(p3.x+p3.w+16)),17,t.inkSub,800);

 const logo=images.get('logo');
 if(logo&&logo.naturalWidth&&logo.naturalHeight){
  ctx.save();ctx.shadowColor='rgba(20,16,44,0.22)';ctx.shadowBlur=10;ctx.shadowOffsetY=2;
  shareCanvasImageContain108(ctx,logo,width-pad-294,topPad+32,262,102,1,0.5);
  ctx.restore();
 }

 // Level-Grouped Horizontal Bands
 let y=topPad+headH+22;
 groups.forEach((group,gi)=>{
  const gh=groupHeights[gi];
  ctx.save();
  if(isMysVs232){
   mysteryDrawEnamelCard232(ctx,pad,y,width-pad*2,gh,18,images,{corners:true,beast:gi%2===0?'dragon':'tiger'});
  }else{
   ctx.shadowColor=t.cardShadow;ctx.shadowBlur=12;ctx.shadowOffsetY=4;
   ctx.fillStyle=t.sectionBg;
   shareCanvasRound(ctx,pad,y,width-pad*2,gh,18);ctx.fill();
   ctx.shadowColor='transparent';ctx.strokeStyle=t.sectionBorder;ctx.lineWidth=1.5;ctx.stroke();
  }

  const px=pad+8,py=y+8,pw=pillarW-8,ph=gh-16;
  const pg=ctx.createLinearGradient(px,py,px,py+ph);
  pg.addColorStop(0,isMysVs232?'#ffd670':t.isDark?'#1a2636':'#f6f9ff');
  pg.addColorStop(1,isMysVs232?'#dc9228':t.isDark?'#101826':'#eef3ff');
  ctx.fillStyle=pg;
  shareCanvasRound(ctx,px,py,pw,ph,13);ctx.fill();
  const barG=ctx.createLinearGradient(px,py,px,py+ph);
  barG.addColorStop(0,t.accentBar[0]);barG.addColorStop(0.5,t.accentBar[2]||t.accentBar[1]);barG.addColorStop(1,t.accentBar[t.accentBar.length-1]);
  ctx.fillStyle=barG;
  shareCanvasRound(ctx,px,py+10,5,ph-20,3);ctx.fill();
  ctx.textAlign='center';
  const midX=px+pw/2+2,midY=py+ph/2;
  shareCanvasText(ctx,'LEVEL',midX,midY-24,pw-14,12,t.sectionAccent,900);
  shareCanvasText(ctx,group.level,midX,midY+13,pw-14,40,t.ink,900);
  shareCanvasText(ctx,group.rows.length+(explicitDiffs?' 谱':' 曲'),midX,midY+37,pw-14,14.5,t.inkSub,800);
  ctx.restore();

  const gx=pad+pillarW+14;
  group.rows.forEach((row,i)=>{
   const tx=gx+(i%columns)*(tileW+gap);
   const ty=y+innerPad+Math.floor(i/columns)*(tileH+gap);
   drawConstTableTile126(ctx,row,tx,ty,tileW,tileH,images.get('jacket:'+chartKey(row)),t);
   // Overlay XVX constant pill on bottom-right of jacket (and ULT constant pill on top-left when in default song mode)
   const jPad=5,jSize=tileW-jPad*2,jx=tx+jPad,jy=ty+7;
   if(Number.isFinite(row.constant)){
    ctx.save();
    ctx.fillStyle='rgba(10,16,30,0.88)';
    shareCanvasRound(ctx,jx+jSize-40,jy+jSize-21,37,18,5);ctx.fill();
    ctx.strokeStyle='rgba(255,255,255,0.45)';ctx.lineWidth=1;ctx.stroke();
    ctx.textAlign='center';
    shareCanvasText(ctx,row.constant.toFixed(1),jx+jSize-21.5,jy+jSize-8.5,34,11,'#fde047',900);
    ctx.restore();
   }
   if(!explicitDiffs&&Number.isFinite(row.ultConst)){
    ctx.save();
    ctx.fillStyle='rgba(18,14,28,0.92)';
    shareCanvasRound(ctx,jx+3,jy+4,56,18,5);ctx.fill();
    ctx.strokeStyle='#ff2e63';ctx.lineWidth=1.1;ctx.stroke();
    ctx.textAlign='center';
    shareCanvasText(ctx,'ULT '+row.ultConst.toFixed(1),jx+31,jy+16.5,52,10,'#ffffff',900);
    ctx.restore();
   }
  });
  y+=gh+14;
 });

 const footY=height-(themeKey==='mate'?60:48);
 const todayStr=new Date(Date.now()+8*3600000).toISOString().slice(0,10);
 ctx.save();ctx.fillStyle=t.pillBg;shareCanvasRound(ctx,pad,footY,width-pad*2,36,11);ctx.fill();ctx.strokeStyle=t.pillBorder;ctx.lineWidth=1.2;ctx.stroke();
 shareCanvasText(ctx,`DeepChuni  ·  ${verLabel} 曲目一览 (${constVerLabel} 定数/等级 · ${regLabel})  ·  ${todayStr}  ·  非官方工具，素材版权归 SEGA 所有`,pad+18,footY+23,width-pad*2-340,15,t.footerInk,800);
 ctx.textAlign='right';shareCanvasText(ctx,t.name+'  ·  DEEPCHUNI.XYZ',width-pad-18,footY+23,320,16.5,t.sectionAccent,900);ctx.restore();
 return {canvas,total:selected.length,label:`${verLabel} 版本曲目一览 (${constVerLabel})`};
}

// ============================================================================
// v164 · QQ Bot Version Trophy Progress Image (版本称号进度 · 按等级分类 + 称号点亮/灰显)
// ============================================================================
function qq164GrayscaleCanvas(img){
 if(!img||!(img.naturalWidth||img.width)||!(img.naturalHeight||img.height))return null;
 const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;
 const cv=document.createElement('canvas');
 cv.width=w;cv.height=h;
 const c=cv.getContext('2d',{willReadFrequently:true});
 c.drawImage(img,0,0,w,h);
 try{
  const id=c.getImageData(0,0,w,h),d=id.data;
  for(let i=0;i<d.length;i+=4){
   if(d[i+3]===0)continue;
   const g=Math.round((0.299*d[i]+0.587*d[i+1]+0.114*d[i+2])*0.86+16);
   d[i]=d[i+1]=d[i+2]=Math.max(0,Math.min(255,g));
  }
  c.putImageData(id,0,0);
 }catch{}
 return cv;
}

function qq164DrawVersionTrophyPlate(ctx,trophy,artImg,achieved,confirmed,x,y,w,h,isDark){
 const tierLower=String(trophy?.name||'').split(' of ')[0].toLowerCase();
 ctx.save();
 if(achieved){
  const glowCol=tierLower==='legend'?'rgba(236,72,153,0.50)':tierLower==='tribute'?'rgba(245,158,11,0.46)':'rgba(14,165,233,0.44)';
  ctx.shadowColor=glowCol;ctx.shadowBlur=16;ctx.shadowOffsetY=2;
  const rimGrad=ctx.createLinearGradient(x,y,x+w,y+h);
  if(tierLower==='legend'){
   rimGrad.addColorStop(0,'#ff4b9f');rimGrad.addColorStop(0.28,'#fde047');rimGrad.addColorStop(0.55,'#2ef2b8');rimGrad.addColorStop(0.8,'#38bdf8');rimGrad.addColorStop(1,'#a855f7');
  }else if(tierLower==='tribute'){
   rimGrad.addColorStop(0,'#d97706');rimGrad.addColorStop(0.5,'#fef08a');rimGrad.addColorStop(1,'#f59e0b');
  }else{
   rimGrad.addColorStop(0,'#0284c7');rimGrad.addColorStop(0.5,'#bae6fd');rimGrad.addColorStop(1,'#6366f1');
  }
  ctx.fillStyle=isDark?'rgba(16,24,40,0.92)':'rgba(255,255,255,0.94)';
  shareCanvasRound(ctx,x,y,w,h,12);ctx.fill();
  ctx.strokeStyle=rimGrad;ctx.lineWidth=2.6;ctx.stroke();
 }else{
  ctx.fillStyle=isDark?'rgba(26,32,44,0.82)':'rgba(226,232,240,0.86)';
  shareCanvasRound(ctx,x,y,w,h,12);ctx.fill();
  ctx.strokeStyle=isDark?'rgba(148,163,184,0.34)':'rgba(148,163,184,0.56)';ctx.lineWidth=1.5;ctx.stroke();
 }
 ctx.restore();

 const padX=8,padY=4;
 const drawW=w-padX*2,drawH=h-padY*2;
 if(artImg&&(artImg.naturalWidth||artImg.width)){
  const grayCv=achieved?null:qq164GrayscaleCanvas(artImg);
  const srcImg=grayCv||artImg;
  try{
   ctx.save();
   if(!achieved)ctx.globalAlpha=0.72;
   shareCanvasImageContain108(ctx,srcImg,x+padX,y+padY,drawW,drawH,0.5,0.5);
   ctx.restore();
  }finally{
   if(grayCv)qq150ReleaseCanvas(grayCv);
  }
 }else{
  ctx.save();
  ctx.textAlign='center';
  shareCanvasText(ctx,trophy?.name||'',x+w/2,y+h/2+6,drawW-8,19,achieved?(isDark?'#fef08a':'#1e293b'):'#64748b',900);
  ctx.restore();
 }

 // Status corner tag (点亮 / 紫谱已确认 / 未达成)
 const tagTxt=achieved?'已达成 · 点亮':confirmed?'紫谱已确认':'未达成';
 const tagBg=achieved?'#10b981':confirmed?'#0284c7':'#64748b';
 shareCanvasPill108(ctx,tagTxt,x+w-6,y-10,{align:'right',size:11.5,weight:900,height:22,padX:9,radius:7,bg:tagBg,border:'#ffffff',color:'#ffffff'});
}

async function qq164BrowserVersionTrophy(spec,region,version,resolvedTheme){
 if(!Array.isArray(trophyData)||!trophyData.length){
  try{
   const td=await api('/api/profile-trophies');
   if(Array.isArray(td?.trophies))trophyData=td.trophies;
   else if(Array.isArray(td))trophyData=td;
  }catch{}
 }
 const verRegion=parseLibraryRegion164(region).base;
 const trophies=typeof versionProgressTrophies==='function'?versionProgressTrophies(trophyData||[],queryCatalog,verRegion):[];
 const tier=String(spec.trophyTier||'Legend');
 const verName=String(spec.trophyVersionName||'ORIGIN');
 const fullName=tier+' of '+verName;
 const trophy=trophies.find(t=>t.name.toLowerCase()===fullName.toLowerCase());
 if(!trophy)throw Error(`未找到 ${fullName} 称号进度（当前曲库：${shareExportRegionLabel108(region)}）`);

 const progress=typeof titleAchievement==='function'?titleAchievement(trophy,rows):null;
 if(!progress||!progress.entries.length)throw Error(`${fullName} 在当前曲库暂无要求谱面`);

 const viewDiff=String(spec.viewDiff??'3');
 const viewEntries=progress.entries.filter(r=>viewDiff==='all'||String(r.level_index)===viewDiff);
 if(!viewEntries.length)throw Error(`${fullName} 在所选难度暂无要求谱面`);

 // Strictly group by LEVEL descending (15+, 15, 14+, 14, ...), matching Level Score List (levelExportRender99) art & layout!
 const buckets=new Map();
 for(const r of viewEntries){
  const lv=String(r.level||'?');
  if(!buckets.has(lv))buckets.set(lv,[]);
  buckets.get(lv).push(r);
 }
 const groups=[...buckets.entries()]
  .sort(([a],[b])=>qq151LevelRank(b)-qq151LevelRank(a)||String(b).localeCompare(String(a)))
  .map(([lv,items])=>({
   level:lv,
   label:'LV '+lv,
   achievedCount:items.filter(x=>x.achieved).length,
   rows:items.sort((a,b)=>
    ((Number.isFinite(b.constant)?b.constant:-1)-(Number.isFinite(a.constant)?a.constant:-1))
    ||((Number.isInteger(b.score)?b.score:-1)-(Number.isInteger(a.score)?a.score:-1))
    ||(b.level_index-a.level_index)
    ||String(a.title||'').localeCompare(String(b.title||''),'ja')
   )
  }));

 const themeKey=QQ151_VALID_THEMES.includes(resolvedTheme)?resolvedTheme:'xvx';
 const t=shareExportThemeSpec108(themeKey);
 const pref=typeof preferences==='function'?preferences():{};
 const boardKey=pref.board||'none';
 const ccVt236=typeof resolveExportCustomCard236==='function'?resolveExportCustomCard236('versionTrophy',spec?.customCard):null;
 const bs=ccVt236&&typeof resolveCardBoardSpec236==='function'?resolveCardBoardSpec236({board:boardKey,theme:themeKey},ccVt236):shareBoardSpec108(boardKey,themeKey);
 const bsStroke=bs.isDark?(bs.strokeColor||'rgba(72,214,172,0.34)'):'rgba(255,255,255,0.84)';
 const playerName=current&&!current.empty&&typeof profilePlayerName==='function'?profilePlayerName():'DeepChuni';
 const regionTxt=shareExportRegionLabel108(region);
 const verMeta=CONSTANT_VERSIONS.find(v=>v.version===Number(version));
 const versionName=verMeta?versionLabel(verMeta):String(version);
 const diffNames=['BASIC','ADVANCED','EXPERT','MASTER','ULTIMA'];
 const viewDiffLabel=viewDiff==='all'?'全难度 (BAS–MAS)':(diffNames[Number(viewDiff)]||'MASTER');
 const reqRuleLabel=tier==='Legend'?'全谱面 AJ':tier==='Tribute'?'全谱面 SSS':'全谱面 S';
 const reqShort=tier==='Legend'?'待 AJ':tier==='Tribute'?'待 SSS':'待 S';
 const viewAchieved=viewEntries.filter(x=>x.achieved).length;
 const overallPct=progress.total>0?(progress.complete/progress.total*100):0;
 const todayStr=new Date(Date.now()+8*3600000).toISOString().slice(0,10);

 const trophyArtUrl=trophy.art?themeURL(trophy.art):(trophy.id?'/game-art/trophy/'+Number(trophy.id):null);
 const assetModel={
  kind:'level',
  theme:themeKey,
  avatar:current&&!current.empty&&typeof avatarHeadURL==='function'?avatarHeadURL(pref):themeHeadURL('avatar-blue-whale-reference'),
  trophyArt:trophyArtUrl,
  trophyName:trophy.name,
  trophyColor:'image',
  classEmblem:current?.player&&typeof playerClassEmblem120==='function'?playerClassEmblem120(current.player,pref):null,
  board:boardKey,
  customCard:ccVt236,
  groups
 };
 const images=await shareExportLoadAssets(assetModel,()=>{},null);

 // Exact Flagship Level Score List (levelExportRender99) geometry: 1600px, 7 columns, editorial horizontal level bars!
 const isMysVt232=themeKey==='mystery';
 const width=1600,pad=36,gap=12,columns=7;
 const cardWidth=(width-pad*2-gap*(columns-1))/columns;
 const cardHeight=Math.round(cardWidth+40);
 const topPad=themeKey==='mate'?40:30,brandH=82,headH=266,footerBand=themeKey==='mate'?86:70;
 let height=topPad+brandH+16+headH+26;
 for(const g of groups)height+=68+Math.ceil(g.rows.length/columns)*(cardHeight+gap)+22;
 if(!groups.length)height+=180;
 height+=footerBand;
 const requested=1920;
 const outW=Math.max(1,Math.floor(Math.min(requested,15800*width/height,Math.sqrt(15500000*width/height))));
 const outH=Math.ceil(height*outW/width);

 const canvas=document.createElement('canvas');
 canvas.width=outW;canvas.height=outH;
 const ctx=canvas.getContext('2d');
 if(!ctx)throw Error('当前设备无法生成图片，请刷新重试');
 ctx.scale(outW/width,outH/height);

 // 1. Official Theme Backdrop
 shareCanvasThemeBackdrop108(ctx,themeKey,images,width,height);

 // 2. Crisp Studio Top Brand Strip (1:1 with levelExportRender99!)
 const brandY=topPad;
 const logo=images.get('logo');
 let titleX=pad;
 if(logo&&logo.naturalWidth&&logo.naturalHeight){
  if(themeKey==='mate'){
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
 let rCursor=width-pad;
 const pDate=shareCanvasPill108(ctx,todayStr,rCursor,brandY+22,{align:'right',size:14.5,weight:800,height:34,padX:13,bg:t.pillBg,border:t.pillBorder,color:t.inkSub});
 rCursor=pDate.x-8;
 const pScope=shareCanvasPill108(ctx,`${regionTxt} · ${versionName}`,rCursor,brandY+22,{align:'right',size:15,weight:800,height:34,padX:14,bg:t.pillBg,border:t.pillBorder,color:t.pillText});
 rCursor=pScope.x-8;
 const pTheme=shareCanvasPill108(ctx,t.name,rCursor,brandY+22,{align:'right',size:15,weight:900,height:34,padX:14,bg:t.pillBg,border:t.sectionAccent,color:t.sectionAccent});
 const maxHeadW=Math.max(220,pTheme.x-titleX-18);
 shareCanvasText(ctx,`${trophy.name} · 称号进度`,titleX,brandY+38,maxHeadW,31,t.headerInk||t.ink,900);
 shareCanvasText(ctx,`DeepChuni  ·  ${viewDiffLabel} · 按等级分组 · ${reqRuleLabel}`,titleX,brandY+66,maxHeadW,15.5,t.headerSub||t.inkSub,800);

 // 3. Flagship Equipped Possession Board Header Card (or Custom Profile Card)
 const boardY=brandY+brandH+16;
 ctx.save();ctx.shadowColor='rgba(12,16,36,0.20)';ctx.shadowBlur=22;ctx.shadowOffsetY=7;
 if(ccVt236&&typeof drawCardCustomBackdrop236==='function'){
  drawCardCustomBackdrop236(ctx,ccVt236,images,pad,boardY,width-pad*2,headH,24,{board:boardKey,theme:themeKey});
  if(typeof drawCardCustomLayers236==='function')drawCardCustomLayers236(ctx,ccVt236,images,pad,boardY,width-pad*2,headH,24,'back');
 }else{
  shareCanvasBoard(ctx,{board:boardKey,theme:themeKey},pad,boardY,width-pad*2,headH,24);
 }
 ctx.restore();

 // Inner Frosted Identity Panel
 const npX=pad+18,npY=boardY+18,npW=width-pad*2-36,npH=156;
 ctx.save();
 ctx.fillStyle=bs.frostBg;
 shareCanvasRound(ctx,npX,npY,npW,npH,18);ctx.fill();
 ctx.strokeStyle=bsStroke;ctx.lineWidth=1.5;ctx.stroke();
 ctx.restore();
 if(isMysVt232)mysteryDrawHeroInlay232(ctx,images,npX,npY,npW,npH,0.55);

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

 // Player Name, Subtitle & Queried Version Trophy Plate (Lit if achieved, Grayscale if not!)
 const rightBoxW=370;
 const rightBoxX=npX+npW-rightBoxW;
 const nx=ax+aSize+22,maxNW=Math.max(240,rightBoxX-nx-22);
 const pRec=current?.player||{};
 const lvText=pRec.reborn_count>0&&pRec.level!=null?('Lv. ★'+pRec.reborn_count+' '+pRec.level):pRec.level!=null?('Lv. '+pRec.level):'';
 const vtDisplayName236=(ccVt236?.name?.trim())||playerName;
 if(ccVt236&&typeof drawCardNameStyled236==='function')drawCardNameStyled236(ctx,vtDisplayName236,nx,ay+34,maxNW,38,bs.ink,ccVt236);
 else shareCanvasText(ctx,vtDisplayName236,nx,ay+34,maxNW,38,bs.ink,900);
 shareCanvasText(ctx,`${regionTxt} · ${versionName}${lvText?' · '+lvText:''} · ${viewDiffLabel}`,nx,ay+62,maxNW,16.5,bs.muted,800);
 qq164DrawVersionTrophyPlate(ctx,trophy,images.get('trophy'),progress.achieved,progress.confirmed,nx,ay+74,Math.min(500,maxNW),50,Boolean(bs.isDark));

 // Hairline Divider + Right Completion & Class Emblem Showcase
 ctx.save();
 ctx.strokeStyle=bsStroke;ctx.lineWidth=1.3;
 ctx.beginPath();ctx.moveTo(rightBoxX,npY+18);ctx.lineTo(rightBoxX,npY+npH-18);ctx.stroke();
 ctx.restore();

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
 shareCanvasText(ctx,'称号总达成率',rEdgeX,ay+56,rightBoxW-36,13,bs.muted,850);
 shareCanvasText(ctx,overallPct.toFixed(1)+'%',rEdgeX,ay+99,rightBoxW-36,40,progress.achieved?(bs.isDark?'#34d399':'#047857'):bs.ink,900);
 const verdictSub=progress.achieved?'✦ 已达成并点亮':(progress.confirmed?`✓ 紫谱确认 · 差 ${progress.total-progress.complete} 谱`:`距点亮差 ${progress.total-progress.complete} 谱`);
 shareCanvasText(ctx,verdictSub,rEdgeX,ay+124,rightBoxW-36,14.5,progress.achieved?(bs.isDark?'#34d399':'#047857'):bs.muted,850);
 ctx.restore();

 // 5-Tile Visual KPI Strip inside Header Card (with micro-ratios, identical to levelExportRender99!)
 const pctOf=(a,b)=>b>0?(a>=b?'100%':Math.min(99,Math.floor(a/b*100))+'%'):'0%';
 const kpis=[
  ['全难度达成',`${progress.complete} / ${progress.total}`,pctOf(progress.complete,progress.total),t.sectionAccent],
  ['紫谱达成',`${progress.purpleComplete} / ${progress.purpleTotal}`,pctOf(progress.purpleComplete,progress.purpleTotal),'#a855f7'],
  [`${viewDiff==='all'?'当前视图':diffNames[Number(viewDiff)]||'MASTER'} 达成`,`${viewAchieved} / ${viewEntries.length}`,pctOf(viewAchieved,viewEntries.length),'#10b981'],
  ['待攻克谱面',`${Math.max(0,viewEntries.length-viewAchieved)} 谱`,pctOf(Math.max(0,viewEntries.length-viewAchieved),viewEntries.length),'#f59e0b'],
  ['称号要求',reqRuleLabel,progress.achieved?'已点亮':(progress.confirmed?'紫谱确认':'进行中'),tier==='Legend'?'#ec4899':tier==='Tribute'?'#eab308':'#0ea5e9']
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
  shareCanvasText(ctx,lbl,kx+22,kpiY+23,kpiW-84,13,bs.muted,800);
  ctx.textAlign='right';
  shareCanvasText(ctx,ratio,kx+kpiW-12,kpiY+23,68,12.5,accent,900);
  ctx.textAlign='left';
  shareCanvasText(ctx,val,kx+22,kpiY+50,kpiW-30,22,bs.ink,900);
  ctx.restore();
 });
 if(ccVt236&&typeof drawCardCustomLayers236==='function'){
  drawCardCustomLayers236(ctx,ccVt236,images,pad,boardY,width-pad*2,headH,24,'front');
 }

 // 4. Level Groups with Editorial Horizontal Section Bars + 7-Column Score List Cards!
 let y=boardY+headH+26;
 for(const [groupIndex,group] of groups.entries()){
  const gPlayed=group.rows.filter(r=>r.played!==false&&Number.isInteger(r.score));
  const gSssp=gPlayed.filter(r=>r.score>=1009000).length;
  const gAj=gPlayed.filter(r=>['alljustice','alljusticecritical'].includes(r.full_combo)).length;
  const gRem=Math.max(0,group.rows.length-group.achievedCount);
  const pct=group.rows.length?group.achievedCount/group.rows.length:0;

  // Editorial Level Band Bar (identical geometry & sheen to levelExportRender99!)
  ctx.save();
  if(isMysVt232){
   mysteryDrawSectionPlaque232(ctx,pad,y,width-pad*2,52,15,images,groupIndex%2===0?'dragon':'tiger');
  }else{
   ctx.shadowColor=t.cardShadow;ctx.shadowBlur=12;ctx.shadowOffsetY=3;
   ctx.fillStyle=t.sectionBg;
   shareCanvasRound(ctx,pad,y,width-pad*2,52,15);ctx.fill();
   ctx.shadowColor='transparent';ctx.strokeStyle=t.sectionBorder;ctx.lineWidth=1.5;ctx.stroke();
  }
  const pillW=116;
  const pg=ctx.createLinearGradient(pad+6,y+6,pad+6+pillW,y+46);
  t.accentBar.forEach((col,i,arr)=>pg.addColorStop(i/Math.max(1,arr.length-1),col));
  ctx.fillStyle=pg;
  shareCanvasRound(ctx,pad+6,y+6,pillW,40,11);ctx.fill();
  ctx.textAlign='center';
  shareCanvasText(ctx,group.label,pad+6+pillW/2,y+34,pillW-12,25,t.id==='mate'||isMysVt232?'#2a1804':'#ffffff',900);
  ctx.textAlign='left';
  shareCanvasText(ctx,`${group.rows.length} 谱  ·  已达成 ${group.achievedCount}  ·  待攻克 ${gRem}  ·  SSS+ ${gSssp}  ·  AJ ${gAj}`,pad+pillW+20,y+32,width-pad*2-pillW-290,17,isMysVt232?'#fff6d1':t.ink,800);
  // Glossy completion bar + percentage readout on right
  ctx.textAlign='right';
  shareCanvasText(ctx,Math.round(pct*100)+'%',width-pad-18,y+31,52,15.5,isMysVt232?'#ffe99b':pct>=1?'#10b981':t.sectionAccent,900);
  const barW=156,barX=width-pad-barW-76,barY=y+21;
  ctx.fillStyle=t.isDark?'rgba(255,255,255,0.12)':'rgba(40,48,82,0.12)';
  shareCanvasRound(ctx,barX,barY,barW,10,5);ctx.fill();
  if(pct>0){
   const barGrad=ctx.createLinearGradient(barX,barY,barX+barW,barY);
   if(pct>=1){barGrad.addColorStop(0,'#10b981');barGrad.addColorStop(1,'#34d399');}
   else{barGrad.addColorStop(0,t.accentBar[0]);barGrad.addColorStop(1,t.accentBar[t.accentBar.length-1]);}
   ctx.fillStyle=barGrad;
   shareCanvasRound(ctx,barX,barY,Math.max(10,barW*pct),10,5);ctx.fill();
   const gloss=ctx.createLinearGradient(barX,barY,barX,barY+5);
   gloss.addColorStop(0,'rgba(255,255,255,0.45)');gloss.addColorStop(1,'rgba(255,255,255,0)');
   ctx.fillStyle=gloss;
   shareCanvasRound(ctx,barX,barY,Math.max(10,barW*pct),5,3);ctx.fill();
  }
  ctx.restore();
  y+=68;

  // 7-Column Flagship Score List Cards!
  group.rows.forEach((row,i)=>levelCanvasCard99(ctx,row,pad+(i%columns)*(cardWidth+gap),y+Math.floor(i/columns)*(cardHeight+gap),cardWidth,cardHeight,images.get('jacket:'+chartKey(row)),t,false,{trophyMode:true,reqShort,images}));
  y+=Math.ceil(group.rows.length/columns)*(cardHeight+gap)+22;
 }

 // 5. Studio Footer Bar (1:1 with levelExportRender99!)
 const footY=height-(themeKey==='mate'?64:52);
 ctx.save();
 ctx.fillStyle=t.pillBg;shareCanvasRound(ctx,pad,footY,width-pad*2,36,11);ctx.fill();
 ctx.strokeStyle=t.pillBorder;ctx.lineWidth=1.2;ctx.stroke();
 shareCanvasText(ctx,`DeepChuni  ·  ${trophy.name} 称号进度 (${regionTxt} · ${viewDiffLabel})  ·  ${todayStr}  ·  非官方工具，素材版权归 SEGA 所有`,pad+18,footY+23,width-pad*2-340,15,t.footerInk,800);
 ctx.textAlign='right';
 shareCanvasText(ctx,t.name+'  ·  DEEPCHUNI.XYZ',width-pad-18,footY+23,320,16,t.sectionAccent,900);
 ctx.restore();
 if(isMysVt232&&typeof mysteryDrawPiercingEyeOverlay242==='function')mysteryDrawPiercingEyeOverlay242(ctx);
 return {canvas,total:viewEntries.length,label:`${trophy.name} 称号进度`};
}

// ============================================================================
// v153 · QQ Bot Complete Command Guide One-Image Infographic (帮助一图流)
// Replaces text help entirely with a crisp, scannable, theme-matched visual sheet
// ============================================================================
// The sheet has its own rounded Simplified Chinese face, subset to the characters it prints; loaded only when a help image is drawn.
// The render page is long-lived, so each weight is registered once; a failed load is retried on the next draw.
const qqHelpFontLoads=new Map();
async function qqHelpLoadFont(){
 await Promise.all([['help-sc-medium','500'],['help-sc-bold','700']].map(async([file,weight])=>{
  if(!qqHelpFontLoads.has(file))qqHelpFontLoads.set(file,new FontFace('DeepChuni Help SC',`url(/theme/${file}?v=3)`,{weight}).load());
  try{document.fonts.add(await qqHelpFontLoads.get(file));}catch{qqHelpFontLoads.delete(file);}
 }));
}
// Mix two #rrggbb colours; amount is the share of the second one.
function qqHelpMix(a,b,amount){
 const at=(hex,i)=>parseInt(hex.slice(1+i*2,3+i*2),16);
 return '#'+[0,1,2].map(i=>Math.round(at(a,i)*(1-amount)+at(b,i)*amount).toString(16).padStart(2,'0')).join('');
}
async function qq152BrowserHelpInfographic(spec,resolvedTheme){
 const themeKey=QQ151_VALID_THEMES.includes(resolvedTheme)?resolvedTheme:'xvx';
 const t=shareExportThemeSpec108(themeKey);
 const sheet=QQ_HELP_SHEET;
 // Laid out on a 1080-unit sheet and exported at 1440px: the smallest text stays readable when QQ fits the image to a phone screen.
 const W=1080,SCALE=4/3,pad=32,gap=18,inner=30,panelW=W-pad*2,bodyW=panelW-inner*2,x0=pad+inner;
 const [images]=await Promise.all([
  shareExportLoadAssets({kind:'help',theme:themeKey,avatar:'/theme/avatar-blue-whale-reference'}),
  qqHelpLoadFont()
 ]);
 // Calm reading colours: near-neutral paper and ink, with the theme colour only in the commands and small marks.
 const dark=Boolean(t.isDark);
 const paper=dark?qqHelpMix('#1d1f27',t.sectionAccent,0.03):qqHelpMix('#fbfaf8',t.sectionAccent,0.025);
 const ink=dark?'#dcdce0':'#34363d',sub=dark?'#a3a5ae':'#676a74';
 const accent=dark?qqHelpMix(t.sectionAccent,'#cfcfd6',0.45):qqHelpMix(t.sectionAccent,'#2b3040',0.5);
 const tint=qqHelpMix(paper,accent,dark?0.14:0.08),line=qqHelpMix(paper,ink,0.12),edge=qqHelpMix(paper,accent,0.28);
 const chipBg=qqHelpMix(paper,accent,dark?0.34:0.24),chipInk=dark?qqHelpMix(accent,'#ffffff',0.45):qqHelpMix(accent,'#1d2130',0.3);

 const font=(size,weight)=>`${weight} ${size}px "DeepChuni Help SC","Noto Sans CJK SC","Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif`;
 const canvas=document.createElement('canvas');
 const ctx=canvas.getContext('2d');
 const widthOf=(value,size,weight)=>{ctx.font=font(size,weight);return ctx.measureText(value).width;};
 const text=(value,x,y,size,color,weight=500,align='left')=>{ctx.font=font(size,weight);ctx.fillStyle=color;ctx.textAlign=align;ctx.fillText(value,x,y);ctx.textAlign='left';};
 const wrap=(value,size,maxW)=>{
  const lines=[''];
  for(const token of value.match(/[A-Za-z0-9+:.]+[、，]?|.[、，。]?/gu)||[]){
   if(lines.at(-1)&&widthOf(lines.at(-1)+token,size,500)>maxW)lines.push(token);else lines[lines.length-1]+=token;
  }
  return lines;
 };
 const GOAL=24,TIP=20,CMD=25,bubbleH=44;
 // One command: its trigger word (and synonyms) as solid chips, then the arguments. Returns the width.
 const bubble=(cmd,x,y,{also=[],size=CMD,h=bubbleH,suffix=false}={})=>{
  const {trigger,args}=qqHelpSplit(cmd,suffix);
  const orW=28,chips=trigger?[trigger,...also]:[],chipW=chips.map(word=>Math.ceil(widthOf(word,size,700))+20);
  const argW=args.map(part=>widthOf(part.text,size,suffix&&part.slot?700:500)),argsW=argW.reduce((sum,w)=>sum+w,0);
  const chipsW=chipW.reduce((sum,w)=>sum+w,0)+Math.max(0,chips.length-1)*orW;
  const lead=chips.length?6+chipsW+(args.length?11:6):14;
  const w=Math.ceil(lead+(args.length?argsW+14:0));
  const base=y+h/2+size*0.36;
  ctx.fillStyle=tint;shareCanvasRound(ctx,x,y,w,h,12);ctx.fill();
  let cx=x+6;
  chips.forEach((word,i)=>{
   ctx.fillStyle=chipBg;shareCanvasRound(ctx,cx,y+6,chipW[i],h-12,8);ctx.fill();
   text(word,cx+10,base,size,chipInk,700);
   if(i<chips.length-1)text('或',cx+chipW[i]+orW/2,base-1,17,sub,500,'center');
   cx+=chipW[i]+orW;
  });
  cx=x+lead;
  args.forEach((part,i)=>{
   text(part.text,cx,base,size,suffix?(part.slot?accent:sub):ink,suffix&&part.slot?700:500);
   if(part.slot){ctx.fillStyle=accent;ctx.globalAlpha=0.6;ctx.fillRect(cx,base+size*0.24,argW[i],2);ctx.globalAlpha=1;}
   cx+=argW[i];
  });
  return w;
 };

 // Commands sit in a grid (halves, thirds or a full line), each below what it is for. The hint shares the title's line when it fits.
 const HEAD=62,STRIP=62,GAPX=26;
 const sections=sheet.sections.map(section=>{
  const cells=[],lines=[];
  let y=HEAD+(section.strip?STRIP:0),used=0,tipLines=0;
  let words=false;
  const endLine=()=>{y+=words?50:98+tipLines*27;used=0;tipLines=0;words=false;};
  for(const row of section.rows){
   const cols=row.wide?1:row.word?3:section.cols||2,w=(bodyW-GAPX*(cols-1))/cols;
   if(used+1/cols>1.001)endLine();
   if(!used)lines.push(y);
   const goalW=widthOf(row.goal,GOAL,700),inline=Boolean(row.tip)&&goalW+12+widthOf(row.tip,TIP,500)<=w;
   const tips=row.tip&&!inline?wrap(row.tip,TIP,w):[];
   cells.push({...row,goalW,inline,tips,x:Math.round(used*cols)*(w+GAPX),y,w});
   tipLines=Math.max(tipLines,tips.length);words=Boolean(row.word);
   used+=1/cols;
  }
  if(used)endLine();
  return {...section,cells,lines,h:y+6};
 });
 const heroH=302,footH=58;
 const H=pad+heroH+gap+sections.reduce((sum,s)=>sum+s.h+gap,0)+footH;
 canvas.width=Math.round(W*SCALE);canvas.height=Math.round(H*SCALE);
 shareCanvasThemeBackdrop108(ctx,themeKey,images,canvas.width,canvas.height);
 ctx.globalAlpha=dark?0.35:0.4;ctx.fillStyle=paper;ctx.fillRect(0,0,canvas.width,canvas.height);ctx.globalAlpha=1;
 ctx.scale(SCALE,SCALE);

 const panel=(y,h)=>{
  ctx.fillStyle=paper;shareCanvasRound(ctx,pad,y,panelW,h,22);ctx.fill();
  ctx.strokeStyle=edge;ctx.lineWidth=1.2;ctx.stroke();
 };
 let y=pad;
 panel(y,heroH);
 shareCanvasImage(ctx,images.get('avatar'),x0,y+24,96,96,true,22);
 text(sheet.title,x0+120,y+70,44,ink,700);
 text(spec.group?sheet.hint.group:sheet.hint.direct,x0+120,y+108,22,sub);
 const logo=images.get('logo');
 if(logo&&logo.naturalWidth)shareCanvasImageContain108(ctx,logo,W-pad-inner-210,y+22,210,100,1,0.5);
 // Worked example: one command taken apart.
 ctx.fillStyle=line;ctx.fillRect(x0,y+140,bodyW,1.5);
 text(sheet.howto.title,x0,y+180,26,ink,700);
 sheet.howto.note.forEach((note,i)=>text(note,x0+bodyW,y+226+i*32,20,ink,500,'right'));
 let px=x0;
 for(const [cmd,caption,synonym] of sheet.howto.parts){
  const w=bubble(cmd,px,y+198,{also:synonym?[synonym]:[],size:30,h:52,suffix:cmd.startsWith('‹')});
  text(caption,px+2,y+277,20,sub);
  px+=Math.max(w,widthOf(caption,20,500))+32;
 }
 y+=heroH+gap;

 for(const section of sections){
  panel(y,section.h);
  text(section.title,x0,y+45,30,ink,700);
  text(section.note,x0+bodyW,y+43,20,sub,500,'right');
  if(section.strip){
   ctx.fillStyle=tint;shareCanvasRound(ctx,x0,y+HEAD-4,bodyW,54,14);ctx.fill();
   text(section.strip[0],x0+18,y+HEAD+31,22,accent,700);
   text(section.strip[1],x0+18+widthOf(section.strip[0],22,700)+22,y+HEAD+31,22,ink);
  }
  for(const at of section.lines.slice(1)){ctx.fillStyle=line;ctx.fillRect(x0,y+at,bodyW,1.2);}
  for(const cell of section.cells){
   const cx=x0+cell.x,top=y+cell.y;
   text(cell.goal,cx,top+31,GOAL,ink,700);
   if(cell.inline)text(cell.tip,cx+cell.goalW+12,top+30,TIP,sub);
   cell.tips.forEach((tip,n)=>text(tip,cx,top+59+n*27,TIP,sub));
   if(cell.word)continue;
   let bx=cx;
   cell.cmds.forEach((cmd,n)=>{bx+=bubble(cmd,bx,top+42+cell.tips.length*27,{also:n?[]:cell.also,suffix:section.suffix||cell.suffix})+10;});
   // Parameters this command accepts, in the free space right of it; the last section explains each of them.
   if(cell.params){
    const labels=cell.params.map((key,n)=>(n?'':'可加 ')+QQ_HELP_PARAMS[key].label+(n<cell.params.length-1?'、':'')),lines=[''];
    for(const label of labels){
     if(lines.at(-1)&&widthOf((lines.at(-1)+label).replace(/、$/,''),18,500)>cx+cell.w-bx)lines.push(label);else lines[lines.length-1]+=label;
    }
    if(lines.length>2)console.warn('help sheet parameters do not fit: '+cell.goal);
    lines.forEach((value,n)=>text(value,bx,top+42+cell.tips.length*27+(lines.length>1?18+n*22:28),18,sub));
   }
   if(bx-10>cx+cell.w+1||cell.goalW>cell.w)console.warn('help sheet cell too wide: '+cell.goal);
  }
  y+=section.h+gap;
 }
 const footW=widthOf(sheet.footer,22,700)+48;
 ctx.fillStyle=paper;shareCanvasRound(ctx,(W-footW)/2,y-6,footW,44,22);ctx.fill();
 text(sheet.footer,W/2,y+24,22,ink,700,'center');
 if(themeKey==='mystery'&&typeof mysteryDrawPiercingEyeOverlay242==='function'){ctx.setTransform(1,0,0,1,0,0);mysteryDrawPiercingEyeOverlay242(ctx);}

 return {canvas,label:'大肥鹅完整指令一图流'};
}

// ============================================================================
// v169 · QQ Bot Interactive Song Games Studio Posters (曲绘猜歌 / 看谱猜歌)
// ============================================================================
async function qq169BrowserGameLens(spec,resolvedTheme){
 const themeKey=QQ151_VALID_THEMES.includes(resolvedTheme)?resolvedTheme:'xvx';
 const t=shareExportThemeSpec108(themeKey);
 const isDark=Boolean(t.isDark);
 const W=1040,H=720,pad=34;
 const [bgImg,logoImg,jacketImg]=await Promise.all([
  t.bgPath?shareExportImage(t.bgPath,3500):Promise.resolve(null),
  t.logoPath?shareExportImage(t.logoPath,2500):Promise.resolve(null),
  spec.jacket!=null?shareExportImage('/jacket/'+Number(spec.jacket)+'?v=90',4500):Promise.resolve(null)
 ]);
 const canvas=document.createElement('canvas');
 canvas.width=W;canvas.height=H;
 const ctx=canvas.getContext('2d');
 const imgs=new Map();
 if(bgImg)imgs.set('bg',bgImg);
 if(logoImg)imgs.set('logo',logoImg);
 shareCanvasThemeBackdrop108(ctx,themeKey,imgs,W,H);

 // Top Brand Strip
 const topY=26;
 let titleX=pad;
 if(logoImg&&logoImg.naturalWidth){
  const placed=shareCanvasImageContain108(ctx,logoImg,pad,topY,168,62,0,0.5);
  titleX=pad+Math.ceil(placed.w)+18;
  ctx.fillStyle=t.pillBorder;
  shareCanvasRound(ctx,titleX-10,topY+10,2.5,42,2);ctx.fill();
 }
 const headTitle=spec.reveal?(spec.won?'✦ 回答正确！曲绘猜歌':'答案揭晓 · 曲绘猜歌'):'曲绘猜歌 · 互动挑战';
 shareCanvasText(ctx,headTitle,titleX,topY+32,480,29,t.headerInk||t.ink,900);
 shareCanvasText(ctx,spec.poolLabel||'DeepChuni 群内互动猜歌',titleX,topY+56,480,15,t.headerSub||t.inkSub,800);
 shareCanvasPill108(ctx,spec.reveal?(spec.won?'猜中通关':'本局揭晓'):(`视野 ${spec.zoomPct||28}%`),W-pad,topY+14,{align:'right',size:14.5,weight:900,height:34,padX:14,bg:spec.reveal?(spec.won?'#10b981':'#64748b'):t.pillBg,border:spec.reveal?'#ffffff':t.sectionAccent,color:spec.reveal?'#ffffff':t.sectionAccent});

 // Main Card Panel
 const cardX=pad,cardY=108,cardW=W-pad*2,cardH=530;
 ctx.save();
 ctx.shadowColor=t.cardShadow;ctx.shadowBlur=22;ctx.shadowOffsetY=7;
 ctx.fillStyle=t.sectionBg;
 shareCanvasRound(ctx,cardX,cardY,cardW,cardH,22);ctx.fill();
 ctx.shadowColor='transparent';ctx.strokeStyle=t.sectionBorder;ctx.lineWidth=1.6;ctx.stroke();
 ctx.restore();

 // Left Square Jacket Stage (460x460)
 const jSize=460,jx=cardX+28,jy=cardY+35;
 ctx.save();
 ctx.fillStyle='#0b1120';
 shareCanvasRound(ctx,jx,jy,jSize,jSize,18);ctx.fill();
 shareCanvasRound(ctx,jx,jy,jSize,jSize,18);ctx.clip();
 if(jacketImg&&jacketImg.naturalWidth){
  const iw=jacketImg.naturalWidth,ih=jacketImg.naturalHeight;
  if(spec.reveal){
   ctx.drawImage(jacketImg,0,0,iw,ih,jx,jy,jSize,jSize);
  }else{
   const ratio=Math.max(0.22,Math.min(0.95,(Number(spec.zoomPct)||28)/100));
   const sw=Math.max(32,Math.round(iw*ratio)),sh=Math.max(32,Math.round(ih*ratio));
   const cx=Array.isArray(spec.cropCenter)?Number(spec.cropCenter[0]):0.5;
   const cy=Array.isArray(spec.cropCenter)?Number(spec.cropCenter[1]):0.5;
   const sx=Math.max(0,Math.min(iw-sw,Math.round(iw*cx-sw/2)));
   const sy=Math.max(0,Math.min(ih-sh,Math.round(ih*cy-sh/2)));
   ctx.drawImage(jacketImg,sx,sy,sw,sh,jx,jy,jSize,jSize);
   // Subtle viewfinder corner ticks
   ctx.strokeStyle='rgba(255,255,255,0.75)';ctx.lineWidth=3;
   const m=18,l=26;
   [[jx+m,jy+m,1,1],[jx+jSize-m,jy+m,-1,1],[jx+m,jy+jSize-m,1,-1],[jx+jSize-m,jy+jSize-m,-1,-1]].forEach(([px,py,dx,dy])=>{
    ctx.beginPath();ctx.moveTo(px,py+dy*l);ctx.lineTo(px,py);ctx.lineTo(px+dx*l,py);ctx.stroke();
   });
  }
 }
 ctx.restore();
 ctx.save();
 ctx.strokeStyle=spec.reveal?(spec.won?'#10b981':'#94a3b8'):t.sectionAccent;
 ctx.lineWidth=spec.reveal?3:2;
 shareCanvasRound(ctx,jx,jy,jSize,jSize,18);ctx.stroke();
 ctx.restore();

 // Right Information / Clues Panel
 const rx=jx+jSize+30,rw=cardX+cardW-rx-26;
 let ry=jy+12;
 if(spec.reveal&&spec.songMeta){
  const m=spec.songMeta;
  shareCanvasPill108(ctx,spec.won?`第 ${spec.attempts||1} 次猜中`:'已揭晓答案',rx,ry,{size:14,weight:900,height:32,padX:14,bg:spec.won?'#10b981':'#64748b',color:'#ffffff'});
  ry+=56;
  shareCanvasText(ctx,m.title||spec.songTitle||'',rx,ry,rw,32,t.ink,900);
  ry+=34;
  shareCanvasText(ctx,m.artist||'',rx,ry,rw,18,t.inkSub,750);
  ry+=36;
  const rowsInfo=[
   ['乐曲种类',m.genre||'—'],
   ['收录版本',m.versionName||'—'],
   ['MASTER',`LV ${m.masLevel||'—'} · 定数 ${m.masConst!=null?m.masConst.toFixed(1):'—'}`],
   ['BPM / 物量',`${m.bpm||'—'} BPM  ·  ${m.masNotes?m.masNotes.toLocaleString()+' notes':'—'}`],
   ['谱面作者',m.designer||'—']
  ];
  for(const [k,v] of rowsInfo){
   ctx.save();
   ctx.fillStyle=isDark?'rgba(255,255,255,0.06)':'rgba(15,23,42,0.04)';
   shareCanvasRound(ctx,rx,ry,rw,48,11);ctx.fill();
   ctx.restore();
   shareCanvasText(ctx,k,rx+14,ry+20,120,12.5,t.inkMuted,800);
   shareCanvasText(ctx,v,rx+14,ry+40,rw-28,16.5,t.ink,850);
   ry+=56;
  }
 }else{
  shareCanvasText(ctx,'观察左侧曲绘局部截图',rx,ry+22,rw,24,t.ink,900);
  ry+=44;
  shareCanvasText(ctx,'猜出这首 CHUNITHM 乐曲的名称！',rx,ry+12,rw,15.5,t.inkSub,750);
  ry+=36;
  // Zoom Progress Bar
  const pct=Number(spec.zoomPct)||28;
  shareCanvasText(ctx,`当前视野比例：${pct}%`,rx,ry+14,rw,14,t.sectionAccent,900);
  ry+=24;
  ctx.fillStyle=isDark?'rgba(255,255,255,0.12)':'rgba(15,23,42,0.10)';
  shareCanvasRound(ctx,rx,ry,rw,12,6);ctx.fill();
  const bg=ctx.createLinearGradient(rx,ry,rx+rw,ry);
  bg.addColorStop(0,t.accentBar[0]);bg.addColorStop(1,t.accentBar[t.accentBar.length-1]);
  ctx.fillStyle=bg;
  shareCanvasRound(ctx,rx,ry,Math.max(16,rw*pct/100),12,6);ctx.fill();
  ry+=34;

  shareCanvasText(ctx,'已解锁线索',rx,ry+14,rw,14.5,t.inkMuted,850);
  ry+=26;
  const clues=Array.isArray(spec.clues)?spec.clues:[];
  if(!clues.length){
   ctx.save();
   ctx.fillStyle=isDark?'rgba(255,255,255,0.05)':'rgba(15,23,42,0.04)';
   shareCanvasRound(ctx,rx,ry,rw,54,12);ctx.fill();
   ctx.restore();
   shareCanvasText(ctx,'暂无线索 · 发「提示」放大曲绘并解锁乐曲种类/版本',rx+14,ry+32,rw-28,14.5,t.inkMuted,700);
   ry+=68;
  }else{
   for(const clue of clues.slice(0,4)){
    ctx.save();
    ctx.fillStyle=isDark?'rgba(56,189,248,0.12)':'rgba(14,165,233,0.10)';
    shareCanvasRound(ctx,rx,ry,rw,44,11);ctx.fill();
    ctx.strokeStyle=isDark?'rgba(56,189,248,0.34)':'rgba(14,165,233,0.28)';ctx.lineWidth=1.2;ctx.stroke();
    ctx.restore();
    shareCanvasText(ctx,'✦ '+clue,rx+14,ry+27,rw-28,15.5,t.ink,850);
    ry+=52;
   }
  }

  // Command Box at bottom of right panel
  const cmdY=jy+jSize-96;
  ctx.save();
  ctx.fillStyle=t.pillBg;
  shareCanvasRound(ctx,rx,cmdY,rw,96,14);ctx.fill();
  ctx.strokeStyle=t.pillBorder;ctx.lineWidth=1.3;ctx.stroke();
  ctx.restore();
  shareCanvasText(ctx,'互动指令',rx+16,cmdY+26,rw-32,14,t.sectionAccent,900);
  shareCanvasText(ctx,'猜 曲名 / 别名 / 拼音   ·   提交猜测',rx+16,cmdY+52,rw-32,14.5,t.ink,800);
  shareCanvasText(ctx,'提示（放大视野）  ·  放弃（揭晓答案）',rx+16,cmdY+78,rw-32,14.5,t.inkSub,750);
 }

 // Footer
 const footY=H-56;
 ctx.save();
 ctx.fillStyle=t.pillBg;shareCanvasRound(ctx,pad,footY,W-pad*2,34,10);ctx.fill();
 ctx.strokeStyle=t.pillBorder;ctx.lineWidth=1.1;ctx.stroke();
 shareCanvasText(ctx,'DeepChuni · QQ 群互动猜歌（曲绘模式 · 无需绑定）',pad+16,footY+22,640,14.5,t.footerInk,800);
 ctx.textAlign='right';
 shareCanvasText(ctx,t.name+'  ·  DEEPCHUNI.XYZ',W-pad-16,footY+22,300,14.5,t.sectionAccent,900);
 ctx.restore();
 return {canvas,label:'曲绘猜歌'};
}

async function qq169BrowserGameChartle(spec,resolvedTheme){
 const themeKey=QQ151_VALID_THEMES.includes(resolvedTheme)?resolvedTheme:'xvx';
 const t=shareExportThemeSpec108(themeKey);
 const isDark=Boolean(t.isDark);
 const visM=Math.max(2,Math.min(8,Number(spec.visibleMeasures)||2));
 const cropsPromise=window.__dcChartleCropsCache
  ?Promise.resolve(window.__dcChartleCropsCache)
  :api('/asset/chartle-crops151').then(d=>{if(d)window.__dcChartleCropsCache=d;return d;}).catch(()=>null);
 const [bgImg,logoImg,sheetImg,cropsData,jacketImg]=await Promise.all([
  t.bgPath?shareExportImage(t.bgPath,3500):Promise.resolve(null),
  t.logoPath?shareExportImage(t.logoPath,2500):Promise.resolve(null),
  spec.sdvxToken?shareExportImage('/api/games/chartle/layer?t='+encodeURIComponent(spec.sdvxToken)+'&l=sheet',8000):Promise.resolve(null),
  cropsPromise,
  spec.reveal&&spec.songMeta?.jacket!=null?shareExportImage('/jacket/'+Number(spec.songMeta.jacket)+'?v=90',4500):Promise.resolve(null)
 ]);
 const cropEntry=spec.sdvxKey?cropsData?.charts?.[spec.sdvxKey]||null:null;

 // v172: Compact 1:1 uncompressed sdvx.in strips — split 4/6/8 measures into side-by-side 2-measure columns so Chartle NEVER spams 2000px+ skyscraper images!
 let strips=[];
 if(sheetImg&&sheetImg.naturalWidth){
  const iw=sheetImg.naturalWidth,ih=sheetImg.naturalHeight;
  const g=Array.isArray(cropEntry?.g)&&cropEntry.g.length>=5?cropEntry.g:[iw,ih,50,200,150];
  const colOff=Number(g[2])||50,colStride=Number(g[3])||200,colW=Number(g[4])||150;
  const maxCol=Math.max(0,Math.floor((iw-colOff-colW)/colStride));
  const pre=Array.isArray(cropEntry?.c)?cropEntry.c:(Array.isArray(cropEntry?.crops)?cropEntry.crops:[]);
  const baseRect=pre.length?pre[Math.abs(Number(spec.segmentIdx)||0)%pre.length]:[colOff+Math.floor(maxCol/2)*colStride,Math.round(ih*0.25),colW,Math.round(ih*0.49)];
  const bx=Math.max(colOff,Math.min(iw-colW,Math.round(baseRect[0])));
  const bw=Math.min(colW,iw-bx);
  const bh=Math.min(ih-16,Math.max(200,Math.round(baseRect[3])));
  const by=Math.max(4,Math.min(ih-bh-4,Math.round(baseRect[1])));
  const colIdx=Math.max(0,Math.round((bx-colOff)/colStride));
  const halfH=Math.min(ih-16,Math.max(220,Math.round(ih*0.49)));
  const topY=8,botY=Math.max(8,ih-halfH-8);
  const colX=c=>colOff+c*colStride;
  if(visM<=2){
   strips=[{rect:[colX(colIdx),by,bw,bh],tag:'2 小节'}];
  }else if(visM<=4){
   // Bottom half = earlier measures 1-2, Top half = later measures 3-4 (CHUNITHM scrolls bottom-to-top)
   strips=[
    {rect:[colX(colIdx),botY,colW,halfH],tag:'1–2 小节'},
    {rect:[colX(colIdx),topY,colW,halfH],tag:'3–4 小节'}
   ];
  }else{
   const pairCol=colIdx<maxCol?(colIdx+1):Math.max(0,colIdx-1);
   const c1=Math.min(colIdx,pairCol),c2=Math.max(colIdx,pairCol);
   if(c1===c2){
    strips=[
     {rect:[colX(c1),botY,colW,halfH],tag:'1–2 小节'},
     {rect:[colX(c1),topY,colW,halfH],tag:'3–4 小节'}
    ];
   }else if(visM<=6){
    strips=[
     {rect:[colX(c1),botY,colW,halfH],tag:'1–2'},
     {rect:[colX(c1),topY,colW,halfH],tag:'3–4'},
     {rect:[colX(c2),botY,colW,halfH],tag:'5–6'}
    ];
   }else{
    strips=[
     {rect:[colX(c1),botY,colW,halfH],tag:'1–2'},
     {rect:[colX(c1),topY,colW,halfH],tag:'3–4'},
     {rect:[colX(c2),botY,colW,halfH],tag:'5–6'},
     {rect:[colX(c2),topY,colW,halfH],tag:'7–8'}
    ];
   }
  }
 }
 const stripCount=Math.max(1,strips.length);
 const isMultiCol=stripCount>=2;
 const colGap=stripCount>=4?8:10;
 const maxWByCount=stripCount>=4?130:stripCount===3?142:stripCount===2?152:166;
 const maxAspect=strips.length?Math.max(...strips.map(st=>st.rect[3]/Math.max(1,st.rect[2]))):4.8;
 const maxStripH=640;
 const singleW=Math.max(108,Math.min(maxWByCount,Math.floor(maxStripH/Math.max(1,maxAspect))));
 const stripHeights=strips.map(st=>Math.max(240,Math.round(singleW*(st.rect[3]/Math.max(1,st.rect[2])))));
 const labelH=isMultiCol?24:0;
 const stageW=stripCount*singleW+(stripCount-1)*colGap+28;
 const stageH=Math.max(500,(stripHeights.length?Math.max(...stripHeights):500)+28+labelH);
 const W=1080,pad=34;
 const H=Math.max(700,108+stageH+44+60);

 const canvas=document.createElement('canvas');
 canvas.width=W;canvas.height=H;
 const ctx=canvas.getContext('2d');
 const imgs=new Map();
 if(bgImg)imgs.set('bg',bgImg);
 if(logoImg)imgs.set('logo',logoImg);
 shareCanvasThemeBackdrop108(ctx,themeKey,imgs,W,H);

 // Top Brand Strip
 const topY=26;
 let titleX=pad;
 if(logoImg&&logoImg.naturalWidth){
  const placed=shareCanvasImageContain108(ctx,logoImg,pad,topY,168,62,0,0.5);
  titleX=pad+Math.ceil(placed.w)+18;
  ctx.fillStyle=t.pillBorder;
  shareCanvasRound(ctx,titleX-10,topY+10,2.5,42,2);ctx.fill();
 }
 const isUlt180=spec.chartDiff==='ult';
 const headTitle=spec.reveal?(spec.won?'✦ 回答正确！看谱猜歌':'答案揭晓 · 看谱猜歌'):(isUlt180?'看谱猜歌 · ULTIMA 实谱':'看谱猜歌 · sdvx.in 实谱');
 shareCanvasText(ctx,headTitle,titleX,topY+32,500,29,t.headerInk||t.ink,900);
 shareCanvasText(ctx,spec.poolLabel||'1:1 原比例高清实谱截图 · 隐藏小节号',titleX,topY+56,500,15,t.headerSub||t.inkSub,800);
 shareCanvasPill108(ctx,spec.reveal?(spec.won?'猜中通关':'本局揭晓'):(isUlt180?`ULT · ${visM} 小节实谱`:`${visM} 小节实谱`),W-pad,topY+14,{align:'right',size:14.5,weight:900,height:34,padX:14,bg:spec.reveal?(spec.won?'#10b981':'#64748b'):(isUlt180?'#18181b':t.pillBg),border:spec.reveal?'#ffffff':(isUlt180?'#ef4444':t.sectionAccent),color:spec.reveal?'#ffffff':(isUlt180?'#fecaca':t.sectionAccent)});

 // Main Card Panel
 const cardX=pad,cardY=108,cardW=W-pad*2,cardH=stageH+44;
 ctx.save();
 ctx.shadowColor=t.cardShadow;ctx.shadowBlur=22;ctx.shadowOffsetY=7;
 ctx.fillStyle=t.sectionBg;
 shareCanvasRound(ctx,cardX,cardY,cardW,cardH,22);ctx.fill();
 ctx.shadowColor='transparent';ctx.strokeStyle=t.sectionBorder;ctx.lineWidth=1.6;ctx.stroke();
 ctx.restore();

 // Left Dark Chart Stage (1:1 Uncompressed sdvx.in, compact horizontal multi-strip!)
 const sx0=cardX+22,sy0=cardY+22;
 ctx.save();
 ctx.fillStyle='#080c16';
 shareCanvasRound(ctx,sx0,sy0,stageW,stageH,16);ctx.fill();
 shareCanvasRound(ctx,sx0,sy0,stageW,stageH,16);ctx.clip();
 const innerTop=sy0+14+labelH;
 const innerH=stageH-28-labelH;
 strips.forEach((st,idx)=>{
  const [rx0,ry0,rw0,rh0]=st.rect;
  const dx=sx0+14+idx*(singleW+colGap);
  const drawH=stripHeights[idx];
  const dy=innerTop+Math.max(0,Math.floor((innerH-drawH)/2));
  if(isMultiCol&&st.tag){
   ctx.fillStyle='rgba(56,189,248,0.88)';
   ctx.font=shareCanvasFont108(11.5,850);
   ctx.textAlign='center';
   ctx.fillText(st.tag,dx+singleW/2,sy0+26);
   ctx.textAlign='left';
  }
  ctx.drawImage(sheetImg,rx0,ry0,rw0,rh0,dx,dy,singleW,drawH);
  if(idx>0){
   ctx.fillStyle='rgba(56,189,248,0.34)';
   ctx.fillRect(dx-Math.ceil(colGap/2)-1,sy0+12,1.5,stageH-24);
  }
 });
 ctx.restore();
 ctx.save();
 ctx.strokeStyle='rgba(56,189,248,0.55)';ctx.lineWidth=2;
 shareCanvasRound(ctx,sx0,sy0,stageW,stageH,16);ctx.stroke();
 ctx.restore();

 // Right Information / Clues Panel
 const rx=sx0+stageW+26,rw=cardX+cardW-rx-24;
 let ry=sy0+10;
 if(spec.reveal&&spec.songMeta){
  const m=spec.songMeta;
  if(jacketImg&&jacketImg.naturalWidth){
   shareCanvasImage(ctx,jacketImg,rx,ry,160,160,true,16);
   ctx.save();ctx.strokeStyle=spec.won?'#10b981':t.sectionBorder;ctx.lineWidth=2;shareCanvasRound(ctx,rx,ry,160,160,16);ctx.stroke();ctx.restore();
   shareCanvasPill108(ctx,spec.won?`第 ${spec.attempts||1} 次猜中`:'已揭晓答案',rx+176,ry+8,{size:14,weight:900,height:32,padX:14,bg:spec.won?'#10b981':'#64748b',color:'#ffffff'});
   shareCanvasText(ctx,m.title||spec.songTitle||'',rx+176,ry+74,rw-176,26,t.ink,900);
   shareCanvasText(ctx,m.artist||'',rx+176,ry+104,rw-176,16,t.inkSub,750);
   ry+=184;
  }else{
   shareCanvasText(ctx,m.title||spec.songTitle||'',rx,ry+28,rw,28,t.ink,900);
   ry+=54;
  }
  const rowsInfo=[
   ['乐曲种类 / 版本',`${m.genre||'—'} · ${m.versionName||'—'}`],
   ['MASTER',`LV ${m.masLevel||'—'} · 定数 ${m.masConst!=null?m.masConst.toFixed(1):'—'}`],
   ['BPM / 物量',`${m.bpm||'—'} BPM  ·  ${m.masNotes?m.masNotes.toLocaleString()+' notes':'—'}`],
   ['谱面作者',m.designer||'—']
  ];
  for(const [k,v] of rowsInfo){
   ctx.save();
   ctx.fillStyle=isDark?'rgba(255,255,255,0.06)':'rgba(15,23,42,0.04)';
   shareCanvasRound(ctx,rx,ry,rw,52,11);ctx.fill();
   ctx.restore();
   shareCanvasText(ctx,k,rx+14,ry+20,160,12.5,t.inkMuted,800);
   shareCanvasText(ctx,v,rx+14,ry+42,rw-28,16,t.ink,850);
   ry+=60;
  }
 }else{
  shareCanvasText(ctx,'观察左侧 sdvx.in 实谱切片',rx,ry+24,rw,24,t.ink,900);
  ry+=44;
  shareCanvasText(ctx,'1:1 原比例呈现 · 隐藏小节号防剧透',rx,ry+12,rw,15,t.inkSub,750);
  ry+=38;
  shareCanvasText(ctx,'已解锁线索',rx,ry+14,rw,14.5,t.inkMuted,850);
  ry+=26;
  const clues=Array.isArray(spec.clues)?spec.clues:[];
  if(!clues.length){
   ctx.save();
   ctx.fillStyle=isDark?'rgba(255,255,255,0.05)':'rgba(15,23,42,0.04)';
   shareCanvasRound(ctx,rx,ry,rw,54,12);ctx.fill();
   ctx.restore();
   shareCanvasText(ctx,'发「提示」向后扩展 +2 小节并揭露 BPM/定数线索',rx+14,ry+32,rw-28,14,t.inkMuted,700);
   ry+=68;
  }else{
   for(const clue of clues.slice(0,4)){
    ctx.save();
    ctx.fillStyle=isDark?'rgba(56,189,248,0.12)':'rgba(14,165,233,0.10)';
    shareCanvasRound(ctx,rx,ry,rw,44,11);ctx.fill();
    ctx.strokeStyle=isDark?'rgba(56,189,248,0.34)':'rgba(14,165,233,0.28)';ctx.lineWidth=1.2;ctx.stroke();
    ctx.restore();
    shareCanvasText(ctx,'✦ '+clue,rx+14,ry+27,rw-28,15,t.ink,850);
    ry+=52;
   }
  }
  const cmdY=Math.max(ry+16,sy0+stageH-122);
  ctx.save();
  ctx.fillStyle=t.pillBg;
  shareCanvasRound(ctx,rx,cmdY,rw,118,14);ctx.fill();
  ctx.strokeStyle=t.pillBorder;ctx.lineWidth=1.3;ctx.stroke();
  ctx.restore();
  shareCanvasText(ctx,'群内互动指令',rx+16,cmdY+26,rw-32,14,t.sectionAccent,900);
  shareCanvasText(ctx,'猜 曲名 / 别名 / 拼音   ·   提交猜测',rx+16,cmdY+52,rw-32,14.5,t.ink,800);
  shareCanvasText(ctx,'提示（+2小节+线索） · 换一段（重抽2小节）',rx+16,cmdY+78,rw-32,14,t.inkSub,750);
  shareCanvasText(ctx,'放弃 / 揭晓   ·   结束本局并查看答案',rx+16,cmdY+102,rw-32,14,t.inkSub,750);
 }

 // Footer
 const footY=H-54;
 ctx.save();
 ctx.fillStyle=t.pillBg;shareCanvasRound(ctx,pad,footY,W-pad*2,34,10);ctx.fill();
 ctx.strokeStyle=t.pillBorder;ctx.lineWidth=1.1;ctx.stroke();
 shareCanvasText(ctx,'DeepChuni · QQ 群互动看谱猜歌（1:1 sdvx.in 实谱 · 无需绑定）',pad+16,footY+22,680,14.5,t.footerInk,800);
 ctx.textAlign='right';
 shareCanvasText(ctx,t.name+'  ·  DEEPCHUNI.XYZ',W-pad-16,footY+22,300,14.5,t.sectionAccent,900);
 ctx.restore();
 return {canvas,label:'看谱猜歌'};
}

// ============================================================================
// Random Penguin Showcase Card (14-Layer Official CHUNITHM-NET Compositor)
// ============================================================================
async function qqBrowserRandomPenguin(spec,resolvedTheme){
 const themeKey=QQ151_VALID_THEMES.includes(resolvedTheme)?resolvedTheme:'xvx';
 const t=shareExportThemeSpec108(themeKey);
 const isDark=Boolean(t.isDark);
 const isMystery=themeKey==='mystery';
 const DEFAULTS={wear:1100001,head:1200001,face:1300001,skin:1400001,item:1500001,front:1600001,back:1700001};
 const SLOTS=[
  {key:'wear',label:'服装',en:'WEAR',accent:'#3b82f6'},
  {key:'head',label:'头饰',en:'HEAD',accent:'#ec4899'},
  {key:'face',label:'脸部',en:'FACE',accent:'#f59e0b'},
  {key:'skin',label:'鞋套',en:'SKIN',accent:'#10b981'},
  {key:'item',label:'手持',en:'ITEM',accent:'#8b5cf6'},
  {key:'front',label:'前景',en:'FRONT',accent:'#06b6d4'},
  {key:'back',label:'背景',en:'BACK',accent:'#6366f1'}
 ];
 const rawOutfit=spec?.outfit&&typeof spec.outfit==='object'?spec.outfit:{};
 const o={};
 for(const s of SLOTS){
  const v=Math.floor(Number(rawOutfit[s.key]));
  o[s.key]=Number.isFinite(v)&&v>0?v:DEFAULTS[s.key];
 }
 const partMap=new Map();
 for(const p of (Array.isArray(spec?.parts)?spec.parts:[])){
  if(p?.key)partMap.set(String(p.key),p);
 }

 const loadImg=url=>new Promise(resolve=>{
  if(!url){resolve(null);return;}
  const img=new Image();
  img.crossOrigin='anonymous';
  img.onload=()=>resolve(img.naturalWidth>0?img:null);
  img.onerror=()=>resolve(null);
  img.src=url;
 });
 const texUrl=id=>`/penguin-asset/tex/${encodeURIComponent(id)}?v=244`;
 const iconUrl=id=>`/penguin-asset/icon/${encodeURIComponent(id)}?v=244`;
 const baseUrl=name=>`/penguin-asset/base/${encodeURIComponent(name)}?v=303`;

 const useHair=!o.head||Number(o.head)===DEFAULTS.head;
 const texSpecs={
  hair:useHair?baseUrl('hair'):null,
  face:baseUrl('face'),
  handR:baseUrl('hand_r'),
  handL:baseUrl('hand_l'),
  skin:texUrl(o.skin),
  wear:o.wear?texUrl(o.wear):null,
  head:o.head?texUrl(o.head):null,
  faceCover:o.face!==DEFAULTS.face?texUrl(o.face):null,
  item:o.item!==DEFAULTS.item?texUrl(o.item):null,
  front:o.front!==DEFAULTS.front?texUrl(o.front):null,
  back:o.back!==DEFAULTS.back?texUrl(o.back):null
 };
 const texKeys=Object.keys(texSpecs);
 const [texLoaded,iconLoaded,bgImg,mysteryArt]=await Promise.all([
  Promise.all(texKeys.map(k=>loadImg(texSpecs[k]))),
  Promise.all(SLOTS.map(s=>loadImg(iconUrl(o[s.key])))),
  t.bgPath?shareExportImage(t.bgPath,3500):Promise.resolve(null),
  isMystery?shareExportLoadAssets({kind:'help',theme:themeKey}).catch(()=>null):Promise.resolve(null)
 ]);
 const im={};
 texKeys.forEach((k,i)=>{im[k]=texLoaded[i];});
 const icons={};
 SLOTS.forEach((s,i)=>{icons[s.key]=iconLoaded[i];});
 const bgImgs=new Map();
 if(bgImg)bgImgs.set('bg',bgImg);
 if(mysteryArt instanceof Map)for(const [mk,mv] of mysteryArt)bgImgs.set(mk,mv);

 // Exact 14-layer official CHUNITHM-NET 544x660 compositor (matches src/penguin-dressup244.js)
 const pCv=document.createElement('canvas');
 pCv.width=544;pCv.height=660;
 const pCtx=pCv.getContext('2d');
 if(pCtx){
  if(im.back)pCtx.drawImage(im.back,0,50,544,588);
  if(im.skin){
   const sw=im.skin.naturalWidth||256,sh=im.skin.naturalHeight||512;
   const fy=Math.round(sh*408/512),fh=sh-fy,fw=Math.round(sw*84/256);
   pCtx.drawImage(im.skin,0,fy,fw,fh,168,560,84,104);
   pCtx.drawImage(im.skin,fw,fy,fw,fh,294,560,84,104);
  }
  if(im.hair)pCtx.drawImage(im.hair,220,42,92,156);
  if(im.skin){
   const sw=im.skin.naturalWidth||256,sh=im.skin.naturalHeight||512;
   const bh=Math.round(sh*408/512);
   pCtx.drawImage(im.skin,0,0,sw,bh,144,186,256,408);
  }
  if(im.wear)pCtx.drawImage(im.wear,14,212,516,436);
  if(im.face)pCtx.drawImage(im.face,214,200,116,128);
  if(im.faceCover)pCtx.drawImage(im.faceCover,156,192,232,208);
  if(im.head)pCtx.drawImage(im.head,74,56,400,300);
  if(im.handR)pCtx.drawImage(im.handR,104,356,72,144);
  if(im.handL)pCtx.drawImage(im.handL,368,356,72,144);
  if(im.item){
   const iw=im.item.naturalWidth||400,ih=im.item.naturalHeight||544,half=Math.floor(iw/2);
   pCtx.save();pCtx.translate(18+100,100+272);pCtx.rotate(-5*Math.PI/180);pCtx.drawImage(im.item,0,0,half,ih,-100,-272,200,544);pCtx.restore();
   pCtx.save();pCtx.translate(326+100,100+272);pCtx.rotate(5*Math.PI/180);pCtx.drawImage(im.item,half,0,iw-half,ih,-100,-272,200,544);pCtx.restore();
  }
  if(im.front)pCtx.drawImage(im.front,0,60,544,588);
 }

 const W=960,H=706,pad=26;
 const canvas=document.createElement('canvas');
 canvas.width=W;canvas.height=H;
 const ctx=canvas.getContext('2d');
 try{
  shareCanvasThemeBackdrop108(ctx,themeKey,bgImgs,W,H);

  // Header
  const headY=22;
  const hInk=t.headerInk||t.ink,hSub=t.headerSub||t.inkSub;
  shareCanvasPill108(ctx,'DEEPCHUNI · PENGUIN STUDIO',pad,headY,{size:12.5,weight:900,height:26,padX:12,radius:8,bg:t.pillBg,border:t.pillBorder,color:t.sectionAccent});
  ctx.save();
  if(isMystery){ctx.shadowColor='rgba(46,6,0,0.88)';ctx.shadowBlur=8;ctx.shadowOffsetY=2;}
  shareCanvasText(ctx,'随机企鹅换装',pad,headY+58,420,30,hInk,900);
  shareCanvasText(ctx,'7 部位官方素材全随机组合 · 发送「随机企鹅」再来一套',pad+198,headY+56,470,14.5,hSub,700);
  ctx.restore();
  shareCanvasPill108(ctx,t.badge||t.name,W-pad,headY+16,{align:'right',size:13.5,weight:900,height:30,padX:14,radius:10,bg:t.pillBg,border:t.pillBorder,color:t.pillText});

  // Main two-column layout
  const mainY=96,mainH=548;
  const leftW=444,gap=18,rightX=pad+leftW+gap,rightW=W-pad-rightX;

  // Left Stage Panel (Penguin Showcase)
  if(isMystery&&typeof mysteryDrawEnamelCard232==='function'){
   mysteryDrawEnamelCard232(ctx,pad,mainY,leftW,mainH,18,mysteryArt,{lineWidth:2.4,corners:true,sparks:true,sparkSize:14});
  }else{
   ctx.save();
   ctx.shadowColor=t.cardShadow;ctx.shadowBlur=18;ctx.shadowOffsetY=6;
   const sg=ctx.createLinearGradient(pad,mainY,pad,mainY+mainH);
   sg.addColorStop(0,t.cardBgTop);sg.addColorStop(1,t.cardBg);
   ctx.fillStyle=sg;
   shareCanvasRound(ctx,pad,mainY,leftW,mainH,18);ctx.fill();
   ctx.shadowColor='transparent';
   ctx.strokeStyle=t.cardBorder;ctx.lineWidth=1.5;ctx.stroke();
   ctx.restore();
  }

  // Soft stage spotlight & pedestal shadow behind penguin
  ctx.save();
  shareCanvasRound(ctx,pad,mainY,leftW,mainH,18);ctx.clip();
  const cx=pad+leftW/2,cy=mainY+mainH*0.48;
  const spot=ctx.createRadialGradient(cx,cy-20,24,cx,cy,230);
  spot.addColorStop(0,isDark?'rgba(255,255,255,0.12)':'rgba(255,255,255,0.52)');
  spot.addColorStop(0.65,isDark?'rgba(56,189,248,0.05)':'rgba(255,255,255,0.12)');
  spot.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=spot;ctx.fillRect(pad,mainY,leftW,mainH);
  // Subtle pedestal shadow under penguin feet
  ctx.fillStyle=isDark?'rgba(0,0,0,0.42)':'rgba(30,41,59,0.14)';
  ctx.beginPath();ctx.ellipse(cx,mainY+mainH-42,118,16,0,0,Math.PI*2);ctx.fill();
  // Draw composited 544x660 penguin crisp & centered
  const drawH=506,drawW=Math.round(drawH*544/660);
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  ctx.drawImage(pCv,Math.round(cx-drawW/2),mainY+Math.round((mainH-drawH)/2)-4,drawW,drawH);
  ctx.restore();

  // Right Outfit List Panel
  if(isMystery&&typeof mysteryDrawEnamelCard232==='function'){
   mysteryDrawEnamelCard232(ctx,rightX,mainY,rightW,mainH,18,mysteryArt,{lineWidth:2.4,corners:true,sparks:false});
  }else{
   ctx.save();
   ctx.shadowColor=t.cardShadow;ctx.shadowBlur=18;ctx.shadowOffsetY=6;
   const rg=ctx.createLinearGradient(rightX,mainY,rightX,mainY+mainH);
   rg.addColorStop(0,t.cardBgTop);rg.addColorStop(1,t.cardBg);
   ctx.fillStyle=rg;
   shareCanvasRound(ctx,rightX,mainY,rightW,mainH,18);ctx.fill();
   ctx.shadowColor='transparent';
   ctx.strokeStyle=t.cardBorder;ctx.lineWidth=1.5;ctx.stroke();
   ctx.restore();
  }

  // Right panel header
  shareCanvasText(ctx,'✦  本次随机装扮清单（7 部位）',rightX+18,mainY+34,rightW-36,18,t.ink,900);
  ctx.save();
  ctx.strokeStyle=t.cardDivider;ctx.lineWidth=1.2;
  ctx.beginPath();ctx.moveTo(rightX+16,mainY+48);ctx.lineTo(rightX+rightW-16,mainY+48);ctx.stroke();
  ctx.restore();

  // 7 Slot Rows
  const rowX=rightX+16,rowW=rightW-32,rowH=62,rowGap=8,rowsStartY=mainY+58;
  SLOTS.forEach((slot,idx)=>{
   const ry=rowsStartY+idx*(rowH+rowGap);
   const part=partMap.get(slot.key);
   const itemId=o[slot.key];
   const itemName=part?.name||('#'+itemId);

   // Row card shell
   ctx.save();
   ctx.fillStyle=isDark?'rgba(255,255,255,0.06)':isMystery?'rgba(255,250,232,0.88)':'rgba(255,255,255,0.58)';
   shareCanvasRound(ctx,rowX,ry,rowW,rowH,12);ctx.fill();
   ctx.strokeStyle=t.cardDivider;ctx.lineWidth=1;ctx.stroke();
   // Left slot color bar
   ctx.fillStyle=slot.accent;
   shareCanvasRound(ctx,rowX,ry,5,rowH,3);ctx.fill();
   ctx.restore();

   // Mini icon (46x46)
   const ix=rowX+13,iy=ry+8,iSize=46;
   ctx.save();
   ctx.fillStyle=isDark?'rgba(15,23,42,0.75)':'rgba(255,255,255,0.78)';
   shareCanvasRound(ctx,ix,iy,iSize,iSize,9);ctx.fill();
   ctx.strokeStyle=t.cardBorder;ctx.lineWidth=1;ctx.stroke();
   const ic=icons[slot.key];
   if(ic&&ic.naturalWidth>0){
    shareCanvasRound(ctx,ix+1,iy+1,iSize-2,iSize-2,8);ctx.clip();
    const scale=Math.min((iSize-4)/ic.naturalWidth,(iSize-4)/ic.naturalHeight);
    const dw=ic.naturalWidth*scale,dh=ic.naturalHeight*scale;
    ctx.drawImage(ic,ix+(iSize-dw)/2,iy+(iSize-dh)/2,dw,dh);
   }else{
    ctx.textAlign='center';ctx.textBaseline='middle';
    shareCanvasText(ctx,slot.en,ix+iSize/2,iy+iSize/2,iSize-6,11,slot.accent,900);
   }
   ctx.restore();

   // Slot badge + ID + Item Name
   const tx=ix+iSize+12,tw=rowX+rowW-tx-12;
   shareCanvasPill108(ctx,slot.label+' · '+slot.en,tx,ry+7,{size:11,weight:900,height:20,padX:8,radius:6,bg:isDark?'rgba(255,255,255,0.10)':t.pillBg,border:slot.accent,color:isDark?'#f8fafc':slot.accent});
   ctx.save();
   ctx.textAlign='right';
   shareCanvasText(ctx,'#'+itemId,rowX+rowW-12,ry+21,92,11.5,t.inkMuted,700);
   ctx.restore();
   shareCanvasText(ctx,itemName,tx,ry+49,tw,16.5,t.ink,800);
  });

  // Footer
  const footY=H-48;
  ctx.save();
  ctx.fillStyle=t.pillBg;shareCanvasRound(ctx,pad,footY,W-pad*2,30,9);ctx.fill();
  ctx.strokeStyle=t.pillBorder;ctx.lineWidth=1.1;ctx.stroke();
  shareCanvasText(ctx,'DeepChuni · 随机企鹅换装（支持加主题如「随机企鹅 mate」/「随机企鹅 神秘」）',pad+14,footY+20,680,13.5,t.footerInk,800);
  ctx.textAlign='right';
  shareCanvasText(ctx,t.name+'  ·  DEEPCHUNI.XYZ',W-pad-14,footY+20,240,13.5,t.sectionAccent,900);
  ctx.restore();
  if(isMystery&&typeof mysteryDrawPiercingEyeOverlay242==='function')mysteryDrawPiercingEyeOverlay242(ctx);
 }finally{
  qq150ReleaseCanvas(pCv);
 }
 return {canvas,label:'随机企鹅换装'};
}

// ============================================================================
// QQ Bot Challenge Board (课题排行榜)：顶栏、玻璃卡片和分数配色与 B50 / OP 图一致
// ============================================================================
async function qqBrowserChallengeBoard(spec,resolvedTheme,boards){
 if(!boards.length)throw Error('课题已经结束，请重新发送「课题榜」');
 const themeKey=QQ151_VALID_THEMES.includes(resolvedTheme)?resolvedTheme:'xvx';
 const t=shareExportThemeSpec108(themeKey),isMystery=themeKey==='mystery',isMate=themeKey==='mate';
 // The lean render shell bundles the trophy artwork; the website page loads it on demand.
 if(typeof window.drawSiteTrophyCanvas!=='function')await window.ensureActivityHubChunk198?.();

 const colW=600,gap=20,pad=32,inner=18,rowH=84,rowGap=9,tileGap=10;
 const wide=Boolean(spec.detail)&&boards[0].rows.length>10;
 const cols=wide?2:spec.detail?1:Math.min(2,boards.length);
 const width=pad*2+cols*colW+(cols-1)*gap,scale=1.5;
 const headW=wide?width-pad*2:colW;

 const urls=new Map();
 // Jackets first: slow avatars must not hold every connection while the songs wait.
 for(const b of boards)for(const s of b.songs)urls.set('jacket:'+s.id,'/jacket/'+s.id+'?v=103');
 for(const b of boards){
  for(const r of [...b.rows,...(b.own?[b.own]:[])]){
   urls.set(r.avatar,r.avatar);
   if(r.frame)urls.set(r.frame,r.frame);
  }
 }
 const [themeArt,fallbackAvatar,...loaded]=await Promise.all([
  shareExportLoadAssets({kind:'help',theme:themeKey,qqImage:true}),
  shareExportImage('/theme/avatar-blue-whale-reference?head=1',4000),
  ...[...urls].map(async([key,url])=>[key,await shareExportImage(url,6000)])
 ]);
 const images=new Map(loaded);

 const canvas=document.createElement('canvas');
 const ctx=canvas.getContext('2d');
 if(!ctx)throw Error('当前设备无法生成图片，请刷新重试');
 // This picture is mostly Chinese: simplified glyphs first, Japanese ones only for text that contains kana.
 // The canvas language decides too: without it Noto CJK draws Japanese forms whichever family is named.
 const useFont=(value,size,weight)=>{
  const kana=/[\u3040-\u30ff]/.test(value);
  ctx.lang=kana?'ja':'zh-CN';
  ctx.font=`${weight} ${size}px Hind,${kana?'"Noto Sans CJK JP","Noto Sans JP",':''}"Noto Sans CJK SC","Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif`;
 };
 const fit=(value,maxW)=>{
  if(ctx.measureText(value).width<=maxW)return value;
  const chars=Array.from(value);
  while(chars.length&&ctx.measureText(chars.join('')+'…').width>maxW)chars.pop();
  return chars.join('').trimEnd()+'…';
 };
 // Returns the width of what was drawn.
 const text=(value,x,y,size,color,{weight=800,maxW=Infinity,align='left'}={})=>{
  value=String(value??'');ctx.save();
  useFont(value,size,weight);ctx.fillStyle=color;ctx.textAlign=align;
  const shown=fit(value,maxW),w=ctx.measureText(shown).width;
  ctx.fillText(shown,x,y);ctx.restore();
  return w;
 };
 const pill=(value,x,y,{size=15.5,height=32,padX=13,radius=height/2,align='left',bg=t.pillBg,border=t.pillBorder,color=t.inkSub,weight=800,minW=0,maxW=300}={})=>{
  value=String(value??'');ctx.save();
  useFont(value,size,weight);
  // Centre the visible ink: full-width brackets carry blank space, and the font's own middle line sits too high.
  const shown=fit(value,maxW),ink=ctx.measureText(shown),inkW=ink.actualBoundingBoxLeft+ink.actualBoundingBoxRight;
  const line=ctx.measureText(/[\u2e80-\uffef]/.test(shown)?'国':'H');
  const w=Math.max(minW,Math.ceil(inkW+padX*2)),left=align==='right'?x-w:x;
  ctx.fillStyle=bg;shareCanvasRound(ctx,left,y,w,height,radius);ctx.fill();
  if(border){ctx.strokeStyle=border;ctx.lineWidth=1.5;ctx.stroke();}
  ctx.fillStyle=color;
  ctx.fillText(shown,left+(w-inkW)/2+ink.actualBoundingBoxLeft,y+(height+line.actualBoundingBoxAscent-line.actualBoundingBoxDescent)/2);ctx.restore();
  return {x:left,w};
 };
 const titleLines=(value,maxW)=>{
  useFont(value,26,900);
  if(ctx.measureText(value).width<=maxW)return [value];
  const chars=Array.from(value);let n=chars.length;
  while(n>1&&ctx.measureText(chars.slice(0,n).join('')).width>maxW)n--;
  // Keep a Latin word together when there is a space to break at.
  if(/[A-Za-z0-9]/.test(chars[n-1])&&/[A-Za-z0-9]/.test(chars[n]||'')){const space=chars.lastIndexOf(' ',n-1);if(space>n/2)n=space+1;}
  return [chars.slice(0,n).join('').trimEnd(),fit(chars.slice(n).join('').trimStart(),maxW)];
 };

 // Measure first: the title may need two lines.
 const panels=boards.map(board=>{
  const n=board.songs.length,perRow=n<=3?3:n<=4?4:n<=10?5:8;
  const tileW=Math.floor((colW-inner*2-tileGap*(perRow-1))/perRow),tileH=tileW+40;
  const songsW=wide?Math.min(n,perRow)*(tileW+tileGap)-tileGap:0;
  const songsH=Math.ceil(n/perRow)*(tileH+tileGap)-tileGap;
  const title=titleLines(board.title,headW-inner*2-54-(wide?songsW+24:0));
  const textH=title.length*34+10+32;
  const headH=inner*2+(wide?Math.max(songsH,textH):textH+14+songsH);
  const lines=wide?Math.ceil(board.rows.length/2):board.rows.length;
  const more=board.total>board.rows.length;
  const listH=board.rows.length?lines*(rowH+rowGap)-rowGap:rowH;
  return {board,perRow,tileW,tileH,songsW,title,textH,headH,lines,more,h:headH+12+listH+(board.own?30+rowH:0)+(more?46:0)};
 });
 const brandY=isMate?36:28,top=brandY+92,footerH=36;
 const bands=[];
 for(let i=0;i<panels.length;i+=wide?1:cols)bands.push(panels.slice(i,i+(wide?1:cols)));
 const height=Math.max(isMystery?760:620,top+bands.reduce((sum,band)=>sum+Math.max(...band.map(p=>p.h))+gap,0)+footerH+(isMate?34:24));
 canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale);
 ctx.scale(scale,scale);
 shareCanvasThemeBackdrop108(ctx,themeKey,themeArt,width,height);

 // Brand strip, as on the B50 and OP pictures: logo and title directly on the theme artwork.
 const logo=themeArt.get('logo');
 let titleX=pad;
 if(logo?.naturalWidth){
  const logoW=cols>1?210:172;
  ctx.save();
  if(isMate){
   const halo=ctx.createRadialGradient(pad+92,brandY+36,12,pad+92,brandY+36,122);
   halo.addColorStop(0,'rgba(255,255,255,0.92)');halo.addColorStop(0.65,'rgba(255,252,236,0.55)');halo.addColorStop(1,'rgba(255,255,255,0)');
   ctx.fillStyle=halo;ctx.fillRect(pad-28,brandY-20,248,116);
  }
  ctx.shadowColor=t.isDark?'rgba(0,0,0,0.48)':'rgba(48,30,96,0.24)';ctx.shadowBlur=12;ctx.shadowOffsetY=3;
  const placed=shareCanvasImageContain108(ctx,logo,pad,brandY-4,logoW,80,0,0.5);
  ctx.restore();
  titleX=pad+Math.ceil(placed.w)+22;
  ctx.fillStyle=t.pillBorder;shareCanvasRound(ctx,titleX-12,brandY+12,2.5,48,2);ctx.fill();
 }
 const now=new Date(Date.now()+8*3600000).toISOString().slice(0,16).replace('T',' ');
 let titleEnd=width-pad;
 if(cols>1){
  const time=pill(now,titleEnd,brandY+20,{align:'right',size:15,height:34});
  titleEnd=pill(t.name,time.x-9,brandY+20,{align:'right',size:15,height:34,weight:900,border:t.sectionAccent,color:t.sectionAccent}).x-16;
 }
 text('课题排行榜',titleX,brandY+36,33,t.headerInk||t.ink,{weight:900,maxW:titleEnd-titleX});
 text(`DeepChuni  ·  ${spec.running} 个进行中${!spec.detail&&spec.running>boards.length?`，列出 ${boards.length} 个`:''}${cols>1?'':'  ·  '+now}`,titleX,brandY+64,15.5,t.headerSub||t.inkSub,{maxW:titleEnd-titleX});

 const boardFill=(board,x,y,w,h)=>{
  if(!SHARE_BOARD_STYLES108[board]||board==='none')return t.cardBorder;
  const stops=SHARE_BOARD_STYLES108[board].stops,g=ctx.createLinearGradient(x,y,x+w,y+h);
  stops.forEach((c,i)=>g.addColorStop(i/(stops.length-1),c));
  return g;
 };
 // A row is a glass card of the theme, like a B50 entry; the player's board colours its edge and the avatar ring.
 const drawRow=(row,average,x,y)=>{
  ctx.save();
  ctx.shadowColor=t.cardShadow;ctx.shadowBlur=10;ctx.shadowOffsetY=3;
  const glass=ctx.createLinearGradient(x,y,x,y+rowH);glass.addColorStop(0,t.cardBgTop);glass.addColorStop(1,t.cardBg);
  ctx.fillStyle=glass;shareCanvasRound(ctx,x,y,colW,rowH,14);ctx.fill();
  ctx.shadowColor='transparent';
  ctx.save();ctx.clip();ctx.fillStyle=boardFill(row.board,x,y,7,rowH);ctx.fillRect(x,y,7,rowH);ctx.restore();
  ctx.strokeStyle=row.isMe?t.sectionAccent:t.cardBorder;ctx.lineWidth=row.isMe?3.5:1.5;
  shareCanvasRound(ctx,x,y,colW,rowH,14);ctx.stroke();
  const medal=[['#fff5c2','#f59e0b','#5c2800'],['#ffffff','#b9c6d8','#1e293b'],['#ffe3c7','#ea7a2c','#431407']][row.rank-1];
  if(medal){const g=ctx.createLinearGradient(x+20,y+24,x+66,y+60);g.addColorStop(0,medal[0]);g.addColorStop(1,medal[1]);ctx.fillStyle=g;}
  else ctx.fillStyle=t.rankChipBg;
  shareCanvasRound(ctx,x+20,y+24,46,36,10);ctx.fill();
  ctx.restore();
  text(row.rank,x+43,y+49.5,21,medal?medal[2]:'#ffffff',{weight:900,align:'center'});
  const ax=x+80,ay=y+12,size=60;
  ctx.fillStyle=boardFill(row.board,ax,ay,size,size);shareCanvasRound(ctx,ax-3.5,ay-3.5,size+7,size+7,15);ctx.fill();
  shareCanvasImage(ctx,images.get(row.avatar)||fallbackAvatar,ax,ay,size,size,true,12);
  const frame=row.frame&&images.get(row.frame);
  if(frame)ctx.drawImage(frame,ax,ay,size,size);

  const right=x+colW-18,textX=x+156,textW=colW-156-178,meW=row.isMe?40:0;
  const nameW=text(row.name,textX,y+32,23,t.ink,{weight:900,maxW:textW-meW});
  if(row.isMe)pill('我',textX+nameW+8,y+12,{size:14.5,height:25,padX:8,radius:7,weight:900,border:t.sectionAccent,color:t.sectionAccent});
  const trophy=row.trophy&&window.drawSiteTrophyCanvas?.(row.trophy);
  if(trophy){shareCanvasImageContain108(ctx,trophy,textX-3,y+40,textW,32,0,0.5);qq150ReleaseCanvas(trophy);}
  if(row.score==null)text('人工认证',right,y+34,22,t.ink,{weight:900,align:'right'});
  else{
   const score=Number(row.score).toLocaleString('en-US');
   useFont(score,31,900);
   const w=ctx.measureText(score).width;
   text(score,right,y+37,31,shareCanvasScoreColor108(ctx,row.score/average,right-w,y,w,t),{weight:900,align:'right'});
  }
  pill(row.tier,right,y+47,{align:'right',size:14.5,height:25,padX:9,radius:7,weight:900,maxW:140,color:t.pillText});
 };

 const day=ms=>new Date(ms+8*3600000).toISOString().slice(5,16).replace('T',' ');
 let y=top;
 for(const band of bands){
  band.forEach((p,i)=>{
   const {board}=p,x=pad+i*(colW+gap);
   if(isMystery)mysteryDrawEnamelCard232(ctx,x,y,headW,p.headH,18,themeArt,{corners:true});
   else{
    ctx.save();
    ctx.shadowColor=t.cardShadow;ctx.shadowBlur=14;ctx.shadowOffsetY=4;
    ctx.fillStyle=t.sectionBg;shareCanvasRound(ctx,x,y,headW,p.headH,18);ctx.fill();
    ctx.shadowColor='transparent';ctx.strokeStyle=t.sectionBorder;ctx.lineWidth=1.5;ctx.stroke();
    ctx.restore();
   }
   const headY=y+inner,textX=x+inner+(wide?p.songsW+24:0),textY=headY+(wide?Math.max(0,(p.headH-inner*2-p.textH)/2):0);
   pill(board.no,textX,textY,{minW:40,height:34,size:21,padX:10,radius:10,weight:900,bg:t.sectionAccent,border:'',color:t.isDark?'#10161f':'#ffffff'});
   p.title.forEach((line,n)=>text(line,textX+54,textY+26+n*34,26,t.ink,{weight:900}));
   const pillY=textY+p.title.length*34+10;
   let px=textX;
   const tag=(value,strong=false)=>{const r=pill(value,px,pillY,strong?{weight:900,border:t.sectionAccent,color:t.sectionAccent}:{});px=r.x+r.w+8;};
   tag(`${board.total>=100?'100+':board.total} 人通关`,true);
   if(board.pickCount<board.songs.length)tag(`任选 ${board.pickCount} 首`);
   if(board.endsAt)tag(day(board.endsAt)+' 截止');
   else if(board.startsAt)tag(day(board.startsAt).slice(0,5)+' 开始');

   const tilesY=wide?headY:headY+p.textH+14;
   ctx.lang='ja';
   board.songs.forEach((song,n)=>drawConstTableTile126(ctx,{id:song.id,level_index:song.difficulty,level:song.level,title:song.title,constant:song.constant},
    x+inner+(n%p.perRow)*(p.tileW+tileGap),tilesY+Math.floor(n/p.perRow)*(p.tileH+tileGap),p.tileW,p.tileH,images.get('jacket:'+song.id),t,true));

   const average=Math.max(1,board.pickCount||board.songs.length);
   let ry=y+p.headH+12;
   if(!board.rows.length){
    ctx.fillStyle=t.cardBg;shareCanvasRound(ctx,x,ry,headW,rowH,14);ctx.fill();
    ctx.strokeStyle=t.cardBorder;ctx.lineWidth=1.5;ctx.stroke();
    text('还没有人通关',x+headW/2,ry+51,23,t.inkSub,{align:'center'});ry+=rowH;
   }else{
    board.rows.forEach((row,n)=>drawRow(row,average,x+(wide?Math.floor(n/p.lines)*(colW+gap):0),ry+(n%p.lines)*(rowH+rowGap)));
    ry+=p.lines*(rowH+rowGap)-rowGap;
   }
   if(board.own){
    for(const dx of [-12,0,12]){ctx.fillStyle=t.headerInk||t.ink;ctx.beginPath();ctx.arc(x+colW/2+dx,ry+15,3,0,Math.PI*2);ctx.fill();}
    drawRow(board.own,average,x,ry+30);ry+=30+rowH;
   }
   if(p.more){
    const note=spec.detail?`只列出前 ${board.rows.length} 名`:`发「课题榜 ${board.no}」看后面的名次`;
    useFont(note,15.5,800);
    pill(note,x+(headW-ctx.measureText(note).width-26)/2,ry+12,{maxW:500});
   }
  });
  y+=Math.max(...band.map(p=>p.h))+gap;
 }

 const footY=height-footerH-(isMate?34:24),footer='在 deepchuni.xyz「活动与商店」查看规则和奖励';
 if(isMystery)mysteryDrawFooter232(ctx,width,height,pad,'','');
 ctx.save();
 if(!isMystery){ctx.fillStyle=t.pillBg;shareCanvasRound(ctx,pad,footY,width-pad*2,footerH,11);ctx.fill();ctx.strokeStyle=t.pillBorder;ctx.lineWidth=1.2;ctx.stroke();}
 ctx.restore();
 const footTextY=isMystery?height-29:footY+24;
 text(footer,pad+18,footTextY,15.5,isMystery?'#fff8d6':t.footerInk,{maxW:width-pad*2-200});
 text(isMystery?'DEEPCHUNI.XYZ':t.name,width-pad-18,footTextY,15.5,isMystery?'#ffe875':t.sectionAccent,{weight:900,align:'right'});
 const total=boards.reduce((sum,b)=>sum+b.total,0);
 return {canvas,total,label:boards.length===1?'课题排行榜 · '+boards[0].title:'课题排行榜'};
}

if(typeof globalThis!=='undefined'){
 if(typeof qq150BrowserRender==='function')globalThis.qq150BrowserRender=qq150BrowserRender;
 if(typeof qq150BrowserOpReport==='function')globalThis.qq150BrowserOpReport=qq150BrowserOpReport;
 globalThis.__qq232RenderLoaded=true;
}
