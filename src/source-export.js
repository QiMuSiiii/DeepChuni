// On-demand score export helpers (loaded inside /chunks/import.js when exporting a data source).
const EXPORT_DIFF_NAMES=['BASIC','ADVANCED','EXPERT','MASTER','ULTIMA',"WORLD'S END"];
const EXPORT_RANK_THRESHOLDS=[['sssp',1009000],['sss',1007500],['ssp',1005000],['ss',1000000],['sp',990000],['s',975000],['aaa',950000],['aa',925000],['a',900000],['bbb',800000],['bb',700000],['b',600000],['c',500000],['d',0]];
const EXPORT_COMBO_ORDER=['fullcombo','alljustice','alljusticecritical'];

function scoreRankKey(score){
 if(!Number.isInteger(score)||score<0)return '';
 for(const [rk,min] of EXPORT_RANK_THRESHOLDS)if(score>=min)return rk;
 return 'd';
}
function formatSourceExportFilename(provider,playerName,ext,dateObj=new Date()){
 const prov=String(provider||'source').toLowerCase().replace(/[^a-z0-9_-]+/g,'')||'source';
 const safeName=String(playerName||'').replace(/[\\/:*?"<>|\p{Cc}]+/gu,' ').trim().replace(/\s+/g,'_').slice(0,40)||'player';
 const d=dateObj instanceof Date&&!Number.isNaN(dateObj.getTime())?dateObj:new Date();
 const ymd=d.toISOString().slice(0,10);
 const suffix=String(ext||'json').toLowerCase()==='csv'?'csv':'json';
 return `deepchuni-${prov}-${safeName}-${ymd}.${suffix}`;
}
function extractSourceOverrides(sourcePayload){
 const prefOvs=sourcePayload?.preferences?._scoreOverrides;
 const topOvs=sourcePayload?.scoreOverrides;
 const hasPref=prefOvs&&typeof prefOvs==='object'&&Object.keys(prefOvs).length>0;
 const hasTop=topOvs&&typeof topOvs==='object'&&Object.keys(topOvs).length>0;
 if(hasPref&&hasTop)return {...prefOvs,...topOvs};
 return hasTop?topOvs:(hasPref?prefOvs:null);
}
function normalizeExportScoreRows(rawScores,overrides=null){
 const list=Array.isArray(rawScores)?rawScores:[];
 const effective=overrides&&Object.keys(overrides).length&&typeof applyScoreOverrides==='function'?applyScoreOverrides(list,overrides):list;
 const out=[];
 for(const r of effective){
  const id=Number(r?.id),li=Number(r?.level_index),sc=Number(r?.score);
  if(!Number.isSafeInteger(id)||id<0||!Number.isInteger(li)||li<0||li>5||!Number.isInteger(sc)||sc<0||sc>1010000)continue;
  const fcVal=sc===1010000?'alljusticecritical':(EXPORT_COMBO_ORDER.includes(r.full_combo)?r.full_combo:null);
  const fchVal=(typeof isFullChain==='function'?isFullChain(r.full_chain):['fullchain','fullchain2','fullchainrainbow'].includes(r.full_chain))?r.full_chain:null;
  out.push({...r,id,level_index:li,score:sc,full_combo:fcVal,full_chain:fchVal});
 }
 return out;
}
function inferExportSourceRegion(sourcePayload,meta={}){
 const provider=String(meta.provider||sourcePayload?.provider||sourcePayload?.meta?.importFormat||'source').toLowerCase();
 return String(meta.region||sourcePayload?.jsonCatalog||sourcePayload?.meta?.jsonCatalog||(['rinnet','shironet','munet'].includes(provider)?'jp':'cn'));
}
function describeCloudSourceForExport(metaRec,payload=null){
 const provLabel=metaRec?(typeof sourceProviderLabel==='function'?sourceProviderLabel(metaRec):metaRec.provider):(payload?.meta?.provider||payload?.provider||'数据源');
 const name=payload?.player?.name||metaRec?.displayName||metaRec?.player?.name||metaRec?.label||metaRec?.friend_code||'';
 return name?`${provLabel} · ${name}`:String(provLabel||'数据源');
}
function buildSourceExportDataset(sourcePayload,catalogList,meta={}){
 const catalogs=Array.isArray(catalogList)?catalogList:(catalogList?[catalogList]:[]);
 const songMap=new Map(),chartMap=new Map();
 const addSong=s=>{
  if(!s||!Number.isSafeInteger(Number(s.id)))return;
  const sid=Number(s.id);
  if(!songMap.has(sid))songMap.set(sid,s);
  for(const d of s.difficulties||[]){
   const di=Number(d.difficulty??d.level_index);
   if(!Number.isInteger(di)||di<0||di>5)continue;
   const k=sid+':'+di;
   if(!chartMap.has(k))chartMap.set(k,{song:s,diff:d});
  }
 };
 for(const c of catalogs){
  if(!c)continue;
  for(const s of c.songs||[])addSong(s);
  for(const s of c.deletedSongs||[])addSong(s);
  for(const s of c.worldsEndSongs||[])addSong(s);
 }
 const effective=normalizeExportScoreRows(sourcePayload?.scores,extractSourceOverrides(sourcePayload));
 const dedup=new Map();
 for(const r of effective){
  const id=r.id,li=r.level_index,sc=r.score,fcVal=r.full_combo,fchVal=r.full_chain;
  const k=id+':'+li,prev=dedup.get(k);
  if(!prev){
   dedup.set(k,{...r,id,level_index:li,score:sc,full_combo:fcVal,full_chain:fchVal});
  }else{
   const best=sc>prev.score?r:prev;
   const mergedFc=EXPORT_COMBO_ORDER[Math.max(EXPORT_COMBO_ORDER.indexOf(prev.full_combo),EXPORT_COMBO_ORDER.indexOf(fcVal))]||null;
   const chainOrder=typeof FULL_CHAIN_ORDER!=='undefined'?FULL_CHAIN_ORDER:['fullchain2','fullchain','fullchainrainbow'];
   const mergedFch=chainOrder[Math.max(chainOrder.indexOf(prev.full_chain),chainOrder.indexOf(fchVal))]||null;
   dedup.set(k,{...best,id,level_index:li,score:Math.max(sc,prev.score),full_combo:Math.max(sc,prev.score)===1010000?'alljusticecritical':mergedFc,full_chain:mergedFch,song_name:best.song_name||prev.song_name||r.song_name,level:best.level||prev.level||r.level,kanji:best.kanji||prev.kanji||r.kanji,star:best.star??prev.star??r.star});
  }
 }
 const sorted=[...dedup.values()].sort((a,b)=>(a.id-b.id)||(a.level_index-b.level_index));
 const scores=sorted.map(r=>{
  const info=chartMap.get(r.id+':'+r.level_index),song=info?.song||songMap.get(r.id),diff=info?.diff;
  const isWE=r.level_index===5;
  const song_name=String(song?.title||r.song_name||'');
  const difficulty=EXPORT_DIFF_NAMES[r.level_index]||"WORLD'S END";
  const rank=scoreRankKey(r.score);
  const extra={clear:r.clear||null,upload_time:r.upload_time||null,play_time:r.play_time||null,...(r.manual||r.corrected||r.entered?{manual:true}:{})};
  if(isWE){
   const weMeta=parseWELevelMeta142(r.level||diff?.level||'',r.kanji??diff?.kanji??null,r.star??diff?.star??null);
   return {id:r.id,song_name,level_index:5,difficulty,level:weMeta.level||'WE',constant:null,score:r.score,rank,full_combo:r.full_combo,full_chain:r.full_chain,rating:null,over_power:null,over_power_pct:null,kanji:weMeta.kanji||null,star:weMeta.star??null,...extra};
  }
  const cRaw=diff?.level_value??diff?.constant;
  const constant=Number.isFinite(Number(cRaw))&&Number(cRaw)>0?Number(cRaw):null;
  const level=String(diff?.level||r.level||'');
  // What the source noted is by the version its server runs now, so it does not stand for another one.
  const storedOk=!r.manual&&!r.corrected&&(meta.asNow!==false||constant===null);
  const storedRating=storedOk&&r.rating!=null&&r.rating!==''?Number(r.rating):NaN,storedOp=storedOk&&r.over_power!=null&&r.over_power!==''?Number(r.over_power):NaN;
  const rtVal=Number.isFinite(storedRating)?storedRating:(constant!==null&&typeof rating==='function'?rating(constant,r.score,meta.version):null);
  const opVal=Number.isFinite(storedOp)?storedOp:(constant!==null&&typeof power==='function'?power(constant,r.score,r.full_combo):null);
  const maxOp=constant!==null&&typeof chartMaxOp==='function'?chartMaxOp(constant):null;
  const opPct=opVal!==null&&Number.isFinite(maxOp)&&maxOp>0?Number((opVal/maxOp*100).toFixed(2)):null;
  return {
   id:r.id,song_name,level_index:r.level_index,difficulty,level,constant,score:r.score,rank,
   full_combo:r.full_combo,full_chain:r.full_chain,
   rating:Number.isFinite(rtVal)?rtVal:null,
   over_power:Number.isFinite(opVal)?opVal:null,
   over_power_pct:opPct,kanji:null,star:null,...extra
  };
 });
 const p=sourcePayload?.player||{};
 const player={
  name:String(p.name||meta.playerName||'玩家档案'),
  ...(Number.isFinite(Number(p.rating))?{rating:Number(p.rating)}:{}),
  ...(Number.isInteger(Number(p.level))?{level:Number(p.level)}:{}),
  ...(Number.isInteger(Number(p.reborn_count))?{reborn_count:Number(p.reborn_count)}:{}),
  ...(p.friend_code!=null&&String(p.friend_code).trim()?{friend_code:String(p.friend_code).trim()}:{}),
  ...(p.upload_time?{upload_time:String(p.upload_time)}:{})
 };
 const provider=String(meta.provider||sourcePayload?.provider||sourcePayload?.meta?.importFormat||'source').toLowerCase();
 const region=inferExportSourceRegion(sourcePayload,{...meta,provider});
 return {
  schemaVersion:1,
  generator:'DeepChuni',
  exportedAt:meta.exportedAt||new Date().toISOString(),
  source:{
   provider,
   label:String(meta.label||sourcePayload?.meta?.provider||provider),
   ...(meta.friendCode!=null&&String(meta.friendCode).trim()?{friendCode:String(meta.friendCode).trim()}:(player.friend_code?{friendCode:player.friend_code}:{})),
   region
  },
  player,
  scores
 };
}
function buildMergedSourceExportDataset(sourceItems,catalogList,meta={}){
 const items=(Array.isArray(sourceItems)?sourceItems:[]).map((item,idx)=>{
  const payload=item?.payload&&typeof item.payload==='object'?item.payload:item;
  const metaRec=item?.meta||item||{};
  const provider=String(metaRec.provider||payload?.provider||payload?.meta?.importFormat||'source').toLowerCase();
  const label=String(metaRec.label||(metaRec.provider&&typeof sourceProviderLabel==='function'?sourceProviderLabel(metaRec):null)||payload?.meta?.provider||provider);
  const id=metaRec.id??payload?.sourceId??String(idx+1);
  const friendCode=metaRec.friendCode||metaRec.friend_code||payload?.player?.friend_code||'';
  const playerName=String(payload?.player?.name||metaRec.playerName||metaRec.displayName||metaRec.player?.name||'').trim();
  const sourceTag=metaRec.sourceTag||payload?.sourceTag||'cn_arcade';
  const region=inferExportSourceRegion(payload,{provider,region:metaRec.region});
  const effectiveScores=normalizeExportScoreRows(payload?.scores,extractSourceOverrides(payload));
  return {id:String(id),provider,label,friendCode:String(friendCode||'').trim(),playerName,sourceTag,region,payload,effectiveScores};
 });
 if(!items.length)throw Error('没有可合并的数据源');
 const metaFallback=new Map();
 for(const item of items){
  for(const r of item.effectiveScores){
   const k=r.id+':'+r.level_index,prev=metaFallback.get(k);
   if(!prev){
    metaFallback.set(k,{song_name:r.song_name||'',level:r.level||'',kanji:r.kanji||null,star:r.star??null,clear:r.clear||null,play_time:r.play_time||null,upload_time:r.upload_time||null});
   }else{
    if(!prev.song_name&&r.song_name)prev.song_name=r.song_name;
    if(!prev.level&&r.level)prev.level=r.level;
    if(!prev.kanji&&r.kanji)prev.kanji=r.kanji;
    if(prev.star==null&&r.star!=null)prev.star=r.star;
    if(!prev.clear&&r.clear)prev.clear=r.clear;
    if(!prev.play_time&&r.play_time)prev.play_time=r.play_time;
    if(!prev.upload_time&&r.upload_time)prev.upload_time=r.upload_time;
   }
  }
 }
 const entries=items.map(item=>({sourceId:item.id,sourceName:item.label,sourceTag:item.sourceTag,scores:item.effectiveScores}));
 const rawMerged=typeof mergeMultiSourceScores==='function'
  ?mergeMultiSourceScores(entries[0],entries.slice(1),'best')
  :entries.flatMap(e=>e.scores);
 const mergedScores=rawMerged.map(r=>{
  const fb=metaFallback.get(r.id+':'+r.level_index);
  return {
   ...r,
   ...(r.song_name||!fb?.song_name?{}:{song_name:fb.song_name}),
   ...(r.level||!fb?.level?{}:{level:fb.level}),
   ...(r.kanji||!fb?.kanji?{}:{kanji:fb.kanji}),
   ...(r.star!=null||fb?.star==null?{}:{star:fb.star}),
   ...(r.clear||!fb?.clear?{}:{clear:fb.clear}),
   ...(r.play_time||!fb?.play_time?{}:{play_time:fb.play_time}),
   ...(r.upload_time||!fb?.upload_time?{}:{upload_time:fb.upload_time})
  };
 });
 const primary=items[0];
 const regions=new Set(items.map(x=>x.region).filter(Boolean));
 const mergedRegion=meta.region||(regions.size===1?[...regions][0]:'mixed');
 const playerName=meta.playerName||primary.playerName||items.find(x=>x.playerName)?.playerName||'玩家档案';
 const primaryPlayer={...(primary.payload?.player||{}),name:playerName};
 const dataset=buildSourceExportDataset({player:primaryPlayer,scores:mergedScores},catalogList,{version:meta.version,asNow:meta.asNow,
  provider:'merged-best',
  label:meta.label||`多数据源合并最优（${items.length} 个数据源）`,
  friendCode:primary.friendCode,
  region:mergedRegion,
  playerName,
  exportedAt:meta.exportedAt
 });
 dataset.source={
  ...dataset.source,
  strategy:'best',
  sourceCount:items.length,
  sources:items.map(x=>({
   id:x.id,
   provider:x.provider,
   label:x.label,
   ...(x.playerName?{playerName:x.playerName}:{}),
   ...(x.friendCode?{friendCode:x.friendCode}:{}),
   region:x.region,
   scoreCount:x.effectiveScores.length
  }))
 };
 return dataset;
}
function serializeSourceExportJSON(dataset){
 return JSON.stringify(dataset,null,2);
}
function serializeSourceExportCSV(dataset){
 const fallbackUpload=dataset?.player?.upload_time||'';
 const rows=(dataset?.scores||[]).map(r=>({...r,upload_time:r.upload_time||fallbackUpload}));
 return typeof serializeLxnsScoreCSV==='function'?serializeLxnsScoreCSV(rows):'';
}
function collectExportCatalogs(){
 const list=[];
 if(typeof queryCatalog==='object'&&queryCatalog)list.push(queryCatalog);
 if(typeof baseCatalog==='object'&&baseCatalog)list.push(baseCatalog);
 if(typeof catalog==='object'&&catalog)list.push(catalog);
 if(typeof lbFullCatalog107==='object'&&lbFullCatalog107)list.push(lbFullCatalog107);
 if(typeof rawDeletedSongs107==='function'){
  const del=rawDeletedSongs107();
  if(Array.isArray(del)&&del.length)list.push({deletedSongs:del});
 }
 return list;
}
function downloadExportDataset(dataset,format,toastMessage=''){
 const fmt=String(format||'json').toLowerCase()==='csv'?'csv':'json';
 const content=fmt==='csv'?serializeSourceExportCSV(dataset):serializeSourceExportJSON(dataset);
 const mime=fmt==='csv'?'text/csv;charset=utf-8':'application/json;charset=utf-8';
 const filename=formatSourceExportFilename(dataset.source.provider,dataset.player?.name,fmt);
 const url=URL.createObjectURL(new Blob([content],{type:mime})),a=document.createElement('a');
 a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),4000);
 toast(toastMessage||`已导出 ${dataset.scores.length} 条成绩（${fmt.toUpperCase()}）`);
 return {dataset,filename};
}
const ratedAsNow=(region,version)=>canonicalConstantVersion151(version)===canonicalConstantVersion151(defaultConstantVersion(parseLibraryRegion164(region).base));
// A source goes by its own region and constants, whatever the home page shows.
async function triggerSourceFileDownload(payload,meta,format){
 const own=cloudSources.find(s=>s.id===meta.sourceId),{libraryRegion:region,constantVersion:version}=own?sourceScope(own,payload):{libraryRegion,constantVersion};
 const dataset=buildSourceExportDataset(payload,[await fetchQueryCatalog(region,version),...collectExportCatalogs()],{...meta,region,version,asNow:ratedAsNow(region,version)});
 return downloadExportDataset(dataset,format);
}
async function runMergedCloudExport(format,triggerBtn){
 const menu=triggerBtn?.closest?.('.source-export-menu');
 if(menu?.dataset?.exportBusy==='1')return null;
 const btns=menu?[...menu.querySelectorAll('.source-export-opt')]:(triggerBtn?[triggerBtn]:[]);
 const toggle=menu?.querySelector?.('.source-export-toggle')||null;
 const origToggleText=toggle?toggle.textContent:'';
 if(menu)menu.dataset.exportBusy='1';
 btns.forEach(b=>b.disabled=true);
 try{
  const rawList=Array.isArray(cloudSources)?cloudSources:[];
  const seenIds=new Set(),uniqueList=[];
  for(const s of rawList){
   if(!s||s.id==null)continue;
   const key=String(s.id);
   if(seenIds.has(key))continue;
   seenIds.add(key);
   uniqueList.push(s);
  }
  if(!uniqueList.length)throw Error('没有已绑定的数据源可导出');
  const activeId=current?.sourceId!=null?String(current.sourceId):null;
  const activeMeta=activeId?uniqueList.find(s=>String(s.id)===activeId):null;
  const ordered=activeMeta?[activeMeta,...uniqueList.filter(s=>s!==activeMeta)]:uniqueList;
  const total=ordered.length;
  const ownerId=typeof siteUser==='object'&&siteUser?siteUser.id:null;
  let done=0;
  if(toggle)toggle.textContent=`正在读取 0/${total}…`;
  if(ordered.some(s=>!(activeId&&String(s.id)===activeId&&Array.isArray(current?.scores)))){
   toast(`正在读取全部 ${total} 个数据源并合并最优成绩…`);
  }
  const fetched=await Promise.all(ordered.map(async s=>{
   const isCurrent=activeId!==null&&String(s.id)===activeId&&Array.isArray(current?.scores);
   let payload;
   try{
    payload=isCurrent?current:await api('/api/sources/'+encodeURIComponent(s.id));
   }catch(err){
    throw Error(`读取数据源「${describeCloudSourceForExport(s)}」失败（${err?.message||'网络异常'}），已中止导出`);
   }
   if(!payload||!Array.isArray(payload.scores)){
    throw Error(`数据源「${describeCloudSourceForExport(s)}」返回成绩数据无效，已中止导出`);
   }
   done++;
   if(toggle)toggle.textContent=`正在读取 ${done}/${total}…`;
   return {meta:s,payload};
  }));
  if(ownerId!==null&&(typeof siteUser!=='object'||siteUser?.id!==ownerId)){
   throw Error('账号已切换，已中止导出');
  }
  if(toggle)toggle.textContent='正在合并导出…';
  const fmt=String(format||'json').toLowerCase()==='csv'?'csv':'json';
  const primary=fetched[0];
  const playerName=primary.payload?.player?.name||primary.meta?.displayName||primary.meta?.player?.name||(typeof siteUser==='object'&&siteUser?.display_name)||'';
  const dataset=buildMergedSourceExportDataset(fetched,collectExportCatalogs(),{playerName,version:constantVersion,asNow:ratedAsNow(libraryRegion,constantVersion)});
  const res=downloadExportDataset(dataset,fmt,`已导出合并最优成绩：${dataset.scores.length} 条（${fetched.length} 个数据源 · ${fmt.toUpperCase()}）`);
  if(menu)menu.open=false;
  return res;
 }catch(err){
  toast('导出失败：'+(err?.message||'请重试'));
  return null;
 }finally{
  if(menu)delete menu.dataset.exportBusy;
  if(toggle)toggle.textContent=origToggleText;
  btns.forEach(b=>b.disabled=false);
 }
}
async function runCloudSourceExport(sid,format,triggerBtn){
 const menu=triggerBtn?.closest?.('.source-export-menu');
 const btns=menu?[...menu.querySelectorAll('.source-export-opt')]:(triggerBtn?[triggerBtn]:[]);
 btns.forEach(b=>b.disabled=true);
 try{
  const metaRec=(Array.isArray(cloudSources)?cloudSources:[]).find(x=>String(x.id)===String(sid))||null;
  const isCurrent=String(current?.sourceId||'')===String(sid)&&Array.isArray(current?.scores);
  const payload=isCurrent?current:await api('/api/sources/'+encodeURIComponent(sid));
  const provider=metaRec?.provider||payload?.provider||payload?.meta?.importFormat||'source';
  const label=metaRec?(typeof sourceProviderLabel==='function'?sourceProviderLabel(metaRec):metaRec.provider):(payload?.meta?.provider||provider);
  const meta={sourceId:metaRec?.id,provider,label,friendCode:metaRec?.friend_code||payload?.player?.friend_code||'',playerName:payload?.player?.name||metaRec?.displayName||metaRec?.player?.name||''};
  await triggerSourceFileDownload(payload,meta,format);
  if(menu)menu.open=false;
 }catch(err){
  toast('导出失败：'+(err?.message||'请重试'));
 }finally{
  btns.forEach(b=>b.disabled=false);
 }
}
function runLocalAccountExport(accountKey,format,triggerBtn){
 const menu=triggerBtn?.closest?.('.source-export-menu');
 try{
  const acc=(Array.isArray(accounts)?accounts:[]).find(a=>String(a.key)===String(accountKey));
  if(!acc)throw Error('未找到该本机档案');
  const provider=acc.provider||acc.meta?.importFormat||'json';
  const label=acc.meta?.provider||'本机导入档案';
  triggerSourceFileDownload(acc,{provider,label,friendCode:acc.player?.friend_code||'',playerName:acc.player?.name||''},format);
  if(menu)menu.open=false;
 }catch(err){
  toast('导出失败：'+(err?.message||'请重试'));
 }
}
window.__dcExportCloudSource=runCloudSourceExport;
window.__dcExportLocalAccount=runLocalAccountExport;
window.__dcExportMergedCloudScores=runMergedCloudExport;
