// On-demand score export helpers (loaded inside /chunks/import.js when exporting a data source).
const EXPORT_DIFF_NAMES=['BASIC','ADVANCED','EXPERT','MASTER','ULTIMA',"WORLD'S END"];
const EXPORT_RANK_THRESHOLDS=[['sssp',1009000],['sss',1007500],['ssp',1005000],['ss',1000000],['sp',990000],['s',975000],['aaa',950000],['aa',925000],['a',900000],['bbb',800000],['bb',700000],['b',600000],['c',500000],['d',0]];
const EXPORT_COMBO_ORDER=['fullcombo','alljustice','alljusticecritical'];

function scoreRankKey(score){
 if(!Number.isInteger(score)||score<0)return '';
 for(const [rk,min] of EXPORT_RANK_THRESHOLDS)if(score>=min)return rk;
 return 'd';
}
function csvEscapeCell(v){
 return '"'+String(v??'').replace(/^[=+@\t\r-]/,"'$&").replace(/"/g,'""')+'"';
}
function formatSourceExportFilename(provider,playerName,ext,dateObj=new Date()){
 const prov=String(provider||'source').toLowerCase().replace(/[^a-z0-9_-]+/g,'')||'source';
 const safeName=String(playerName||'').replace(/[\\/:*?"<>|\p{Cc}]+/gu,' ').trim().replace(/\s+/g,'_').slice(0,40)||'player';
 const d=dateObj instanceof Date&&!Number.isNaN(dateObj.getTime())?dateObj:new Date();
 const ymd=d.toISOString().slice(0,10);
 const suffix=String(ext||'json').toLowerCase()==='csv'?'csv':'json';
 return `deepchuni-${prov}-${safeName}-${ymd}.${suffix}`;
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
 const rawScores=Array.isArray(sourcePayload?.scores)?sourcePayload.scores:[];
 const overrides=sourcePayload?.preferences?._scoreOverrides;
 const effective=overrides&&Object.keys(overrides).length?applyScoreOverrides(rawScores,overrides):rawScores;
 const dedup=new Map();
 for(const r of effective){
  const id=Number(r?.id),li=Number(r?.level_index),sc=Number(r?.score);
  if(!Number.isSafeInteger(id)||id<0||!Number.isInteger(li)||li<0||li>5||!Number.isInteger(sc)||sc<0||sc>1010000)continue;
  const fcVal=sc===1010000?'alljusticecritical':(EXPORT_COMBO_ORDER.includes(r.full_combo)?r.full_combo:null);
  const fchVal=(typeof isFullChain==='function'?isFullChain(r.full_chain):['fullchain','fullchain2','fullchainrainbow'].includes(r.full_chain))?r.full_chain:null;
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
  if(isWE){
   const weMeta=parseWELevelMeta142(r.level||diff?.level||'',r.kanji??diff?.kanji??null,r.star??diff?.star??null);
   return {id:r.id,song_name,level_index:5,difficulty,level:weMeta.level||'WE',constant:null,score:r.score,rank,full_combo:r.full_combo,full_chain:r.full_chain,rating:null,over_power:null,over_power_pct:null,kanji:weMeta.kanji||null,star:weMeta.star??null};
  }
  const cRaw=diff?.level_value??diff?.constant;
  const constant=Number.isFinite(Number(cRaw))&&Number(cRaw)>0?Number(cRaw):null;
  const level=String(diff?.level||r.level||'');
  const rtVal=constant!==null&&typeof rating==='function'?rating(constant,r.score):null;
  const opVal=constant!==null&&typeof power==='function'?power(constant,r.score,r.full_combo):null;
  const maxOp=constant!==null&&typeof chartMaxOp==='function'?chartMaxOp(constant):null;
  const opPct=opVal!==null&&Number.isFinite(maxOp)&&maxOp>0?Number((opVal/maxOp*100).toFixed(2)):null;
  return {
   id:r.id,song_name,level_index:r.level_index,difficulty,level,constant,score:r.score,rank,
   full_combo:r.full_combo,full_chain:r.full_chain,
   rating:Number.isFinite(rtVal)?Number(rtVal.toFixed(2)):null,
   over_power:Number.isFinite(opVal)?Number(opVal.toFixed(3)):null,
   over_power_pct:opPct,kanji:null,star:null
  };
 });
 const p=sourcePayload?.player||{};
 const player={
  name:String(p.name||meta.playerName||'玩家档案'),
  ...(Number.isFinite(Number(p.rating))?{rating:Number(p.rating)}:{}),
  ...(Number.isInteger(Number(p.level))?{level:Number(p.level)}:{}),
  ...(Number.isInteger(Number(p.reborn_count))?{reborn_count:Number(p.reborn_count)}:{}),
  ...(p.friend_code!=null&&String(p.friend_code).trim()?{friend_code:String(p.friend_code).trim()}:{})
 };
 const provider=String(meta.provider||sourcePayload?.provider||sourcePayload?.meta?.importFormat||'source').toLowerCase();
 const region=String(meta.region||sourcePayload?.jsonCatalog||sourcePayload?.meta?.jsonCatalog||(['rinnet','shironet','munet'].includes(provider)?'jp':'cn'));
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
function serializeSourceExportJSON(dataset){
 return JSON.stringify(dataset,null,2);
}
function serializeSourceExportCSV(dataset){
 const fields=['曲目ID','曲名','难度','等级','定数','分数','评级','FC/AJ','FULL CHAIN','Rating','OVER POWER','OP%','属性','星级'];
 const body=(dataset?.scores||[]).map(r=>[
  r.id,r.song_name,r.difficulty,r.level??'',r.constant??'',r.score,r.rank||'',
  r.full_combo||'',r.full_chain||'',
  r.rating==null?'':Number(r.rating).toFixed(2),
  r.over_power==null?'':Number(r.over_power).toFixed(3),
  r.over_power_pct==null?'':Number(r.over_power_pct).toFixed(2),
  r.kanji||'',r.star??''
 ]);
 return '\ufeff'+[fields,...body].map(row=>row.map(csvEscapeCell).join(',')).join('\r\n');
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
function triggerSourceFileDownload(payload,meta,format){
 const fmt=String(format||'json').toLowerCase()==='csv'?'csv':'json';
 const dataset=buildSourceExportDataset(payload,collectExportCatalogs(),meta);
 const content=fmt==='csv'?serializeSourceExportCSV(dataset):serializeSourceExportJSON(dataset);
 const mime=fmt==='csv'?'text/csv;charset=utf-8':'application/json;charset=utf-8';
 const filename=formatSourceExportFilename(dataset.source.provider,dataset.player?.name||meta?.playerName,fmt);
 const url=URL.createObjectURL(new Blob([content],{type:mime})),a=document.createElement('a');
 a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),4000);
 toast(`已导出 ${dataset.scores.length} 条成绩（${fmt.toUpperCase()}）`);
 return {dataset,filename};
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
  const meta={provider,label,friendCode:metaRec?.friend_code||payload?.player?.friend_code||'',playerName:payload?.player?.name||metaRec?.displayName||metaRec?.player?.name||''};
  triggerSourceFileDownload(payload,meta,format);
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
