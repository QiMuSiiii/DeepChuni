// DeepChuni v216 · In-memory O(1) chart constant history index across all 22 versions (ORIGIN ~ MATE).
// Zero D1 queries, zero external dependencies, Web Streams compatible (Cloudflare Workers + Node).

const CONSTANT_HISTORY_OLD_ERA143=[
 {version:10000,code:'ORI',label:'ORIGIN',year:2015,accent:'#d97706'},
 {version:10500,code:'ORI+',label:'CHUNITHM PLUS',year:2016,accent:'#ea580c'},
 {version:11000,code:'AIR',label:'AIR',year:2016,accent:'#0ea5e9'},
 {version:11500,code:'AIR+',label:'AIR PLUS',year:2017,accent:'#0284c7'},
 {version:12000,code:'STAR',label:'STAR',year:2017,accent:'#e11d48'},
 {version:12500,code:'STAR+',label:'STAR PLUS',year:2018,accent:'#dc2626'},
 {version:13000,code:'AMZ',label:'AMAZON',year:2018,accent:'#10b981'},
 {version:13500,code:'AMZ+',label:'AMAZON PLUS',year:2019,accent:'#059669'},
 {version:14000,code:'CRYS',label:'CRYSTAL',year:2019,accent:'#06b6d4'},
 {version:14500,code:'CRYS+',label:'CRYSTAL PLUS',year:2020,accent:'#0284c7'},
 {version:15000,code:'PARA',label:'PARADISE',year:2021,accent:'#8b5cf6'},
 {version:15500,code:'PL',label:'PARADISE LOST',year:2021,accent:'#7c3aed'}
];

const CONSTANT_HISTORY_NEW_ERA143=[
 {version:20000,code:'NEW',label:'NEW',year:2021,accent:'#00a8ce'},
 {version:20500,code:'NEW+',label:'NEW PLUS',year:2022,accent:'#06b6d4'},
 {version:21000,code:'SUN',label:'SUN',year:2022,accent:'#f97316'},
 {version:21500,code:'SUN+',label:'SUN PLUS',year:2023,accent:'#ea580c'},
 {version:22000,code:'LMN',label:'LUMINOUS',year:2023,accent:'#ec4899'},
 {version:22500,code:'LMN+',label:'LUMINOUS PLUS',year:2024,accent:'#db2777'},
 {version:23000,code:'VERSE',label:'VERSE',year:2024,accent:'#0284c7'},
 {version:24000,code:'XV',label:'X-VERSE',year:2025,accent:'#4f46e5'},
 {version:24500,code:'XVX',label:'X-VERSE-X',year:2025,accent:'#6366f1'},
 {version:25000,code:'MATE',label:'MATE',year:2026,accent:'#d97706'},
 {version:25500,code:'MATE+',label:'MATE PLUS',year:2026,accent:'#ec4899'}
];

const CONSTANT_HISTORY_ALL_VERSIONS143=[
 ...CONSTANT_HISTORY_OLD_ERA143,
 ...CONSTANT_HISTORY_NEW_ERA143
];

const CONSTANT_HISTORY_CN_CURRENT_META143={
 version:24500,
 code:'XVX',
 label:'X-VERSE-X'
};

let constantHistoryIndexCache143=null;
let constantHistoryIndexPromise143=null;

function ch143JsonResponse(data,status=200,headers={}){
 if(typeof json==='function')return json(data,status,headers);
 return new Response(JSON.stringify(data),{
  status,
  headers:{
   'Content-Type':'application/json; charset=utf-8',
   'Cache-Control':'no-store',
   'X-Content-Type-Options':'nosniff',
   'Referrer-Policy':'no-referrer',
   ...headers
  }
 });
}

async function unpackConstantHistorySnapshot143(version,saved){
 if(!saved)return null;
 if(Array.isArray(saved.songs))return saved;
 if(typeof unpackHistorySnapshot==='function'){
  const unpacked=await unpackHistorySnapshot(version,saved);
  if(unpacked&&Array.isArray(unpacked.songs))return unpacked;
 }
 if(typeof saved.gzip!=='string'||!saved.gzip)return null;
 const binary=atob(saved.gzip);
 const bytes=new Uint8Array(binary.length);
 for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
 return await new Response(stream).json();
}

const constantHistoryByEpoch182=new Map();
const constantHistoryPromises182=new Map();
function buildConstantHistoryIndex143(now=Date.now()){
 const curEpoch=releaseEpoch('cn',now);
 if(constantHistoryByEpoch182.has(curEpoch))return Promise.resolve(constantHistoryByEpoch182.get(curEpoch));
 if(constantHistoryPromises182.has(curEpoch))return constantHistoryPromises182.get(curEpoch);
 const task=(async()=>{
  const charts=new Map();
  const cnCurrent=new Map();
  const snapshots=typeof HISTORY_SNAPSHOTS==='object'&&HISTORY_SNAPSHOTS?HISTORY_SNAPSHOTS:{};

  const unpackedList=await Promise.all(
   CONSTANT_HISTORY_ALL_VERSIONS143.map(async meta=>{
    const saved=snapshots[meta.version]??snapshots[String(meta.version)];
    if(!saved)return {version:meta.version,snapshot:null};
    try{
     const snapshot=await unpackConstantHistorySnapshot143(meta.version,saved);
     return {version:meta.version,snapshot};
    }catch{
     return {version:meta.version,snapshot:null};
    }
   })
  );

  for(const {version,snapshot} of unpackedList){
   if(!snapshot||!Array.isArray(snapshot.songs))continue;
   for(const song of snapshot.songs){
    if(!song||song.id==null||!Array.isArray(song.difficulties))continue;
    const songId=Number(song.id);
    if(!Number.isInteger(songId)||songId<0)continue;
    for(const d of song.difficulties){
     if(!d)continue;
     const diff=Number(d.difficulty);
     if(!Number.isInteger(diff)||diff<0||diff>4)continue;
     const key=songId+':'+diff;
     let versionMap=charts.get(key);
     if(!versionMap){
      versionMap=new Map();
      charts.set(key,versionMap);
     }
     const constant=typeof d.level_value==='number'&&Number.isFinite(d.level_value)
      ?Number(d.level_value.toFixed(1))
      :null;
     const level=typeof d.level==='string'&&d.level.trim()?d.level.trim():null;
     const evidence=typeof d.constantEvidenceType==='string'&&d.constantEvidenceType
      ?d.constantEvidenceType
      :null;
     versionMap.set(version,{constant,level,evidence});
    }
   }
  }

  const snap245=unpackedList.find(x=>x.version===24500)?.snapshot||unpackedList.find(x=>x.version===25000)?.snapshot||null;
  const rawCatalogObj=typeof CATALOG==='object'&&CATALOG?CATALOG:null;
  const catalogObj=rawCatalogObj&&typeof withNationalAvailability==='function'?withNationalAvailability(rawCatalogObj,snap245,now):rawCatalogObj;
  if(catalogObj&&Array.isArray(catalogObj.songs)){
   for(const song of catalogObj.songs){
    if(!song||song.disabled||song.id==null||!Array.isArray(song.difficulties))continue;
    if(!releaseVisible(song.release_date,'cn',now))continue;
    const songId=Number(song.id);
    if(!Number.isInteger(songId)||songId<0)continue;
    for(const d of song.difficulties){
     if(!d||d.disabled)continue;
     if(!releaseVisible(d.release_date,'cn',now))continue;
     const diff=Number(d.difficulty);
     if(!Number.isInteger(diff)||diff<0||diff>4)continue;
     const constant=typeof d.level_value==='number'&&Number.isFinite(d.level_value)
      ?Number(d.level_value.toFixed(1))
      :null;
     if(constant===null)continue;
     const level=typeof d.level==='string'&&d.level.trim()?d.level.trim():null;
     cnCurrent.set(songId+':'+diff,{
      version:CONSTANT_HISTORY_CN_CURRENT_META143.version,
      code:CONSTANT_HISTORY_CN_CURRENT_META143.code,
      label:CONSTANT_HISTORY_CN_CURRENT_META143.label,
      constant,
      level
     });
    }
   }
  }

  const built={charts,cnCurrent};
  constantHistoryByEpoch182.set(curEpoch,built);
  constantHistoryIndexCache143=built;
  return built;
 })().catch(err=>{
  constantHistoryPromises182.delete(curEpoch);
  throw err;
 });
 constantHistoryPromises182.set(curEpoch,task);
 return task;
}

// Lightweight recent-versions-only constant index for QQ song overview cards (unpacks only 3 snapshots instead of all 22!).
const recentConstantIndexCache=new Map();
async function buildRecentConstantIndex143(versions=[24000,24500,25000,25500]){
 const key=versions.join(',');
 const existing=recentConstantIndexCache.get(key);
 if(existing)return existing;
 const charts=new Map();
 const snapshots=typeof HISTORY_SNAPSHOTS==='object'&&HISTORY_SNAPSHOTS?HISTORY_SNAPSHOTS:{};
 const unpacked=await Promise.all(versions.map(async v=>{
  const saved=snapshots[v]??snapshots[String(v)];
  if(!saved)return {version:v,snapshot:null};
  try{return {version:v,snapshot:await unpackConstantHistorySnapshot143(v,saved)};}catch{return {version:v,snapshot:null};}
 }));
 for(const {version,snapshot} of unpacked){
  if(!snapshot||!Array.isArray(snapshot.songs))continue;
  for(const song of snapshot.songs){
   if(!song||song.id==null||!Array.isArray(song.difficulties))continue;
   const sid=Number(song.id);
   if(!Number.isInteger(sid)||sid<0)continue;
   for(const d of song.difficulties){
    if(!d)continue;
    const diff=Number(d.difficulty);
    if(!Number.isInteger(diff)||diff<0||diff>4)continue;
    const ck=sid+':'+diff;
    let vm=charts.get(ck);
    if(!vm){vm=new Map();charts.set(ck,vm);}
    const constant=typeof d.level_value==='number'&&Number.isFinite(d.level_value)?Number(d.level_value.toFixed(1)):null;
    vm.set(version,{constant});
   }
  }
 }
 const built={charts};
 if(recentConstantIndexCache.size>=8)recentConstantIndexCache.clear();
 recentConstantIndexCache.set(key,built);
 return built;
}

function buildConstantEraSeries143(eraDefs,versionMap){
 let lastConstant=null;
 let min=Infinity;
 let max=-Infinity;
 let adjustments=0;
 let count=0;

 const series=eraDefs.map(meta=>{
  const rec=versionMap?versionMap.get(meta.version):null;
  const constant=rec&&typeof rec.constant==='number'&&Number.isFinite(rec.constant)?rec.constant:null;
  const level=rec&&rec.level?rec.level:null;
  const evidence=rec&&rec.evidence?rec.evidence:null;
  let delta=null;
  if(constant!==null){
   count++;
   if(constant<min)min=constant;
   if(constant>max)max=constant;
   if(lastConstant===null){
    delta=0;
   }else{
    const rawDiff=Number((constant-lastConstant).toFixed(1));
    delta=Object.is(rawDiff,-0)?0:rawDiff;
    if(delta!==0)adjustments++;
   }
   lastConstant=constant;
  }
  return {
   version:meta.version,
   code:meta.code,
   label:meta.label,
   year:meta.year,
   accent:meta.accent,
   constant,
   level,
   delta,
   ...(evidence?{evidence}:{})
  };
 });

 return {
  series,
  count,
  range:count?{min,max}:null,
  adjustments
 };
}

async function queryConstantHistory143(songId,difficulty,now=Date.now()){
 const index=await buildConstantHistoryIndex143(now);
 const key=songId+':'+difficulty;
 const versionMap=index.charts.get(key)||null;
 const cnEntry=index.cnCurrent.get(key)||null;

 const allBuilt=buildConstantEraSeries143(CONSTANT_HISTORY_ALL_VERSIONS143,versionMap);
 const oldBuilt=buildConstantEraSeries143(CONSTANT_HISTORY_OLD_ERA143,versionMap);
 const newBuilt=buildConstantEraSeries143(CONSTANT_HISTORY_NEW_ERA143,versionMap);

 let latestJp=null;
 for(let i=allBuilt.series.length-1;i>=0;i--){
  const pt=allBuilt.series[i];
  if(pt.constant!==null){
   latestJp={
    version:pt.version,
    code:pt.code,
    label:pt.label,
    constant:pt.constant,
    level:pt.level,
    isCurrentLatest:pt.version===(typeof defaultConstantVersion==='function'?defaultConstantVersion('jp'):25500)
   };
   break;
  }
 }

 return {
  songId,
  difficulty,
  series:allBuilt.series,
  newEra:newBuilt.series,
  oldEra:oldBuilt.series,
  summary:{
   totalRecords:allBuilt.count,
   range:allBuilt.range,
   adjustments:allBuilt.adjustments,
   hasNewEra:newBuilt.count>0,
   hasOldEra:oldBuilt.count>0,
   newEraRange:newBuilt.range,
   newEraAdjustments:newBuilt.adjustments,
   oldEraRange:oldBuilt.range,
   oldEraAdjustments:oldBuilt.adjustments,
   latestJp,
   latestCn:cnEntry?{...cnEntry}:null
  }
 };
}

async function handleConstantHistory143(request,url,now=Date.now()){
 const parsedUrl=url||new URL(request.url);
 const rawSongId=String(parsedUrl.searchParams.get('songId')??'').trim();
 const rawDiff=String(parsedUrl.searchParams.get('difficulty')??'').trim();
 if(!/^\d{1,7}$/.test(rawSongId)||!/^[0-4]$/.test(rawDiff)){
  return ch143JsonResponse(
   {error:'无效的谱面参数（需要有效 songId 与 0–4 难度）',code:'INVALID_CHART_PARAM'},
   400,
   {'Cache-Control':'no-store'}
  );
 }
 const songId=Number(rawSongId);
 const difficulty=Number(rawDiff);
 const payload=await queryConstantHistory143(songId,difficulty,now);
 return ch143JsonResponse(payload,200,{'Cache-Control':'public, max-age=3600, stale-while-revalidate=86400'});
}
