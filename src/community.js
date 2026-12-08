// Public source statistics stay separate from the opt-in, version-isolated site sample.
let chunirecData=null,chunirecLoading=null,communityMode='chunirec',chunirecPage=1,chunirecSort='players',chunirecDirection=-1,chunirecSubView108='records',chunirecBestBand108='';
let externalSource108='merged',externalBand108='all',externalDiff108='all',externalLevel108='',externalSearch108='',externalPage108=1,externalPageSize108=50,externalSort108='players',externalSortDir108=-1;
const chunisupportBandCache107=new Map();
const CHUNIREC_METRICS=[['s','S'],['ss','SS'],['ssp','SS+'],['sss','SSS'],['sssp','SSS+'],['aj','AJ'],['fc','FC'],['max','MAX']];
function chunirecRate(row,metric){return row.players>0&&Number.isFinite(row.counts?.[metric])?row.counts[metric]/row.players*100:null;}
let chunirecSearchState91=null;
function resetChunirecSearch91(){chunirecSearchState91=null;}
function chunirecSearchMatch91(row,query){
 const normFn=typeof searchNorm173==='function'?searchNorm173:normalizedAliasText;
 const q=normFn(query);if(!q)return true;
 const direct=[row.title,row.reading,...(row.aliases||[])].join(' ');
 if(normFn(direct).includes(q))return true;
 const sources=[typeof baseCatalog==='undefined'?null:baseCatalog,typeof queryCatalog==='undefined'?null:queryCatalog,typeof catalog==='undefined'?null:catalog];
 if(!chunirecSearchState91||sources.some((s,i)=>s!==chunirecSearchState91.sources[i])){
  const titles=new Map(),songs=new Map();
  for(const source of sources)for(const song of source?.songs||[]){const title=normalizedAliasText(song.title);if(!titles.has(title))titles.set(title,new Set());titles.get(title).add(Number(song.id));songs.set(Number(song.id),song);}
  chunirecSearchState91={sources,titles,songs,cache:new Map()};
 }
 const state=chunirecSearchState91,k=String(row.title)+'\0'+String(row.reading||'')+'\0'+String(row.difficulty);let entry=state.cache.get(k);
 if(!entry){
  const title=normalizedAliasText(row.title),ids=new Set([...(state.titles.get(title)||[]),...(typeof CHUNIREC_SONG_IDS91==='object'?CHUNIREC_SONG_IDS91[title]||[]:[])]),terms=[direct];
  for(const id of ids){terms.push(...(aliasIndex.get(id)||[]),...(pinyinData[id]||[]));if(typeof BUILTIN_JP_ALIASES!=='undefined')terms.push(...(BUILTIN_JP_ALIASES.find(s=>s.id===id)?.aliases||[]));}
  const credits=[];
  for(const id of ids){const song=state.songs.get(id);if(!song)continue;const chart=song.difficulties?.find(d=>Number(d.difficulty)===Number(row.difficulty));credits.push({artist:song.artist||'',note_designer:chart?.note_designer||''});}
  const creators=[];
  if(credits.length&&credits.length===ids.size){const common={};for(const field of ['artist','note_designer']){const values=new Set(credits.map(r=>normalizedAliasText(r[field])));common[field]=values.size===1?credits[0][field]:'';}creators.push(common);terms.push(common.artist,common.note_designer);if(typeof creatorSearchTerms103==='function')terms.push(creatorSearchTerms103(common,'all',false));}
  entry={plain:normFn(terms.join(' ')),source:terms.join(' '),roman:null,creators};state.cache.set(k,entry);
 }
 const scoped=typeof creatorQuery103==='function'?creatorQuery103(query):null;
 if(scoped)return entry.creators.some(r=>creatorSearchMatch103(r,scoped.value,scoped.role));
 if(entry.plain.includes(q))return true;
 const tokens=typeof searchTokens173==='function'?searchTokens173(query):[q];
 if(tokens.length>1&&tokens.every(tok=>entry.plain.includes(tok)))return true;
 if(typeof creatorSearchMatch103==='function'&&entry.creators.some(r=>creatorSearchMatch103(r,query)))return true;
 if(!/[a-z]/i.test(q)||!globalThis.pinyinPro?.pinyin)return false;
 if(entry.roman===null)entry.roman=normFn(globalThis.pinyinPro.pinyin(entry.source,{toneType:'none'})+' '+globalThis.pinyinPro.pinyin(entry.source,{pattern:'first',toneType:'none'}));
 return entry.roman.includes(q);
}
function chunirecFilter(all,{difficulty='3',level='',search=''}={}){return all.filter(r=>(difficulty==='all'||String(r.difficulty)===difficulty)&&(!level||r.level===level)&&(!search.trim()||chunirecSearchMatch91(r,search)));}
function chunirecSorted(all,metric,direction){return [...all].sort((a,b)=>{if(metric==='title')return a.title.localeCompare(b.title,'ja')*direction;const av=metric==='players'?a.players:chunirecRate(a,metric),bv=metric==='players'?b.players:chunirecRate(b,metric);return av==null?bv==null?0:1:bv==null?-1:(av-bv)*direction||a.title.localeCompare(b.title,'ja');});}
function demoChoice(id){if(siteUser||!personalDemoPresets().some(d=>d.id===id))return;activate(demoAccount(id));toast('演示档案：'+resolvePersonalDemoPreset(id).name);}
function renderDemoControls(){let root=$('#guestDemoTools');if(!root){$('.tabs')?.insertAdjacentHTML('afterend','<div id="guestDemoTools" class="guest-demo-tools" hidden></div>');root=$('#guestDemoTools')}if(!root)return;root.hidden=!!siteUser;if(siteUser)return;const selected=resolvePersonalDemoPreset(current?.demoId);
 const control=$('#guestDemoPreset');
 if(control&&root.selectedDemoId===selected.id){if(control.value!==selected.id)control.value=selected.id;return;}
 root.selectedDemoId=selected.id;root.innerHTML=`<label for="guestDemoPreset">演示玩家<select id="guestDemoPreset">${personalDemoPresets().map(d=>`<option value="${d.id}" ${selected.id===d.id?'selected':''}>${esc(demoPresetLabel(d))}</option>`).join('')}</select></label><span>演示档案 · 非真实玩家<br>${esc(selected.description)}</span>`;$('#guestDemoPreset').onchange=e=>demoChoice(e.target.value);}
function csBandDefault107(){
 const rating=Number(current?.player?.rating);
 if(!Number.isFinite(rating))return '16.0';
 return (Math.floor(Math.max(15,Math.min(17.7,rating))*10+1e-7)/10).toFixed(1);
}
function externalBandKeys108(){
 const out=[];
 for(let b=150;b<=177;b++)out.push((b/10).toFixed(1));
 return out;
}
function externalApiRev251(){return typeof buildRev105==='function'?buildRev105():'';}
function externalSupportCacheTag251(){
 const rev=externalApiRev251();
 const day=new Date(Date.now()+8*3600000).toISOString().slice(0,10);
 return rev?rev+'-'+day:day;
}
async function ensureChunirec108(){
 if(chunirecData)return chunirecData;
 const rev=externalApiRev251();
 const url='/api/community/chunirec'+(rev?'?v='+encodeURIComponent(rev):'');
 if(!chunirecLoading)chunirecLoading=api(url).then(data=>chunirecData=data).finally(()=>chunirecLoading=null);
 return chunirecLoading;
}
async function ensureSupportBand108(band){
 const key=String(band);
 const cached=chunisupportBandCache107.get(key);
 if(cached?.expires>Date.now())return cached.data;
 const tag=externalSupportCacheTag251();
 const data=await api('/api/community/chunisupport?band='+encodeURIComponent(key)+'&v='+encodeURIComponent(tag));
 chunisupportBandCache107.set(key,{data,expires:Date.now()+300000});
 return data;
}
const EXTERNAL_RATE_SORTS154=[['rate_max','MAX 率'],['rate_sssp','SSS+ 达成率'],['rate_sss','SSS 达成率'],['rate_ssp','SS+ 达成率'],['rate_ss','SS 达成率'],['rate_aj','AJ 达成率'],['rate_fc','FC 达成率']];
function setupExternalPanel108(){
 const el=$('#chunirecPanel');if(!el)return;
 if(externalBand108!=='all'&&!externalBandKeys108().includes(externalBand108))externalBand108='all';
 const bands=externalBandKeys108();
 const dirLabel=externalSortDir108===1?'↑ 升序':'↓ 降序';
 el.innerHTML=`<div class="local-community-filters external-filters108"><div class="external-frow108"><label>数据源<select id="externalSource108"><option value="merged"${externalSource108==='merged'?' selected':''}>混合统计</option><option value="support"${externalSource108==='support'?' selected':''}>ChuniSupport</option><option value="rec"${externalSource108==='rec'?' selected':''}>chunirec</option></select></label><label>分段<select id="externalBand108"><option value="all"${externalBand108==='all'?' selected':''}>全分段</option>${bands.map(b=>`<option value="${b}"${b===externalBand108?' selected':''}>${b==='17.7'?'17.7+':b}</option>`).join('')}</select></label><label>难度<select id="externalDiff108"><option value="all"${externalDiff108==='all'?' selected':''}>全部难度</option>${['BASIC','ADVANCED','EXPERT','MASTER','ULTIMA'].map((v,i)=>`<option value="${i}"${String(i)===externalDiff108?' selected':''}>${v}</option>`).join('')}</select></label><label>等级<select id="externalLevel108"><option value="">全部等级</option></select></label></div><div class="external-frow108 external-frow-tools108"><label class="external-search108">搜索<input id="externalSearch108" type="search" placeholder="曲名 / 曲师 / 谱师 / 别名 / 拼音" autocomplete="off" value="${esc(externalSearch108)}"></label><label>每页条数<select id="externalPageSize108"><option value="25"${externalPageSize108===25?' selected':''}>25/页</option><option value="50"${externalPageSize108===50?' selected':''}>50/页</option><option value="100"${externalPageSize108===100?' selected':''}>100/页</option><option value="all"${externalPageSize108==='all'?' selected':''}>全部</option></select></label><label class="external-sort-field108">排序<select id="externalSort108">${[['players','玩家数'],['avg','平均分'],...EXTERNAL_RATE_SORTS154,['sssp','SSS+ 人数'],['sss','SSS 人数'],['ssp','SS+ 人数'],['ss','SS 人数'],['s','S 人数'],['fc','FC'],['aj','AJ'],['max','MAX 人数'],['level','难度等级'],['title','曲名']].map(([id,label])=>`<option value="${id}"${externalSort108===id?' selected':''}>${label}</option>`).join('')}</select></label><button type="button" class="btn small external-dir108" id="externalDirection108" aria-label="切换排序方向">${dirLabel}</button></div></div><div id="externalTableWrap"><div class="empty">正在读取外部数据…</div></div>`;
 const bind=(id,fn)=>{const el=$('#'+id);if(el)el.onchange=fn;};
 bind('externalSource108',e=>{externalSource108=e.target.value;externalPage108=1;refreshExternalTable108();});
 bind('externalBand108',e=>{externalBand108=e.target.value;externalPage108=1;refreshExternalTable108();});
 bind('externalDiff108',e=>{externalDiff108=e.target.value;externalPage108=1;renderExternalTable108();});
 bind('externalLevel108',e=>{externalLevel108=e.target.value;externalPage108=1;renderExternalTable108();});
 bind('externalPageSize108',e=>{externalPageSize108=e.target.value==='all'?'all':Number(e.target.value);externalPage108=1;renderExternalTable108();});
 bind('externalSort108',e=>{externalSort108=e.target.value;externalPage108=1;renderExternalTable108();});
 const dir=$('#externalDirection108');if(dir)dir.onclick=()=>{externalSortDir108=-externalSortDir108;externalPage108=1;renderExternalTable108();};
 const search=$('#externalSearch108');let timer;if(search)search.oninput=e=>{clearTimeout(timer);timer=setTimeout(()=>{externalSearch108=e.target.value.trim();externalPage108=1;renderExternalTable108();},150);};
 refreshExternalTable108();
}
let externalRecData108=null,externalSupData108=null,externalRequest108=0;
let externalCatalogCache=null, externalSnapshot=null, externalView=null;
async function refreshExternalTable108(){
 const wrap=$('#externalTableWrap');if(!wrap)return;
 const request=++externalRequest108,mode=externalSource108;
 stopCommunityBatches(wrap);
 externalRecData108=null;externalSupData108=null;
 wrap.innerHTML='<div class="empty">正在读取外部数据…</div>';
 try{
  const [rec,sup]=await Promise.all([mode==='support'?null:ensureChunirec108(),mode==='rec'?null:ensureSupportBand108(externalBand108)]);
  if(request!==externalRequest108)return;
  externalRecData108=rec;externalSupData108=sup;
  renderExternalTable108();
 }catch(error){
  if(request!==externalRequest108)return;
  wrap.innerHTML=`<div class="empty"><b>外部数据暂时无法读取</b>${esc(error?.message||'读取失败')}<button id="externalRetry108" class="btn">重试</button></div>`;
  const btn=$('#externalRetry108');if(btn)btn.onclick=refreshExternalTable108;
 }
}
function externalCatalogIndex108(){
 const currentRows=typeof rows==='undefined'?null:rows;
 const sources=[typeof catalog==='undefined'?null:catalog,typeof queryCatalog==='undefined'?null:queryCatalog,typeof baseCatalog==='undefined'?null:baseCatalog];
 if(externalCatalogCache?.rows===currentRows&&sources.every((source,i)=>source===externalCatalogCache.sources[i]))return externalCatalogCache;
 const byId=new Map(),byTitle=new Map();
 const normFn=t=>typeof normChunirecTitle==='function'?normChunirecTitle(t):String(t||'').trim();
 const addEntry=(entry,allowOverwrite=false)=>{
  if(!entry||!Number.isInteger(entry.id))return;
  const di=Number(entry.level_index);
  if(!Number.isInteger(di)||di<0||di>5)return;
  const idKey=entry.id+':'+di;
  if(allowOverwrite||!byId.has(idKey))byId.set(idKey,entry);
  if(entry.id<8000&&di<5){
   const tk=normFn(entry.title)+':'+di;
   const prev=byTitle.get(tk);
   if(!prev||(allowOverwrite&&prev.id>=8000))byTitle.set(tk,entry);
  }
 };
 for(const r of currentRows||[])addEntry(r,false);
 for(const src of new Set(sources)){
  for(const song of src?.songs||[]){
   const sid=Number(song.id);if(!Number.isInteger(sid))continue;
   for(const d of song.difficulties||[]){
    const di=Number(d.difficulty);if(!Number.isInteger(di)||di<0||di>5)continue;
    const constant=Number.isFinite(d.level_value)?d.level_value:null;
    addEntry({id:sid,title:song.title||'',level_index:di,level:d.level||'',constant,artist:song.artist||'',note_designer:d.note_designer||'',genre:song.genre,version:d.version||song.version,notes:d.notes,jacket:d.origin_id||sid,maxOp:constant===null?null:(constant+3)*5,deleted:Boolean(song.deleted||d.deleted)},false);
   }
  }
 }
 return externalCatalogCache={rows:currentRows,sources,byId,byTitle};
}
const EXTERNAL_MERGED_GRADES127=[['max','MAX'],['sssp','SSS+'],['sss','SSS'],['ssp','SS+'],['ss','SS'],['s','S']];
function computeExternalRowMetrics127(r,mode=externalSource108,allBands=externalBand108==='all'){
 const sup=mode==='rec'?null:r.sup;
 const rec=mode==='support'?null:r.rec;
 const hasSup=Boolean(sup&&Number.isFinite(sup.players));
 const hasRec=Boolean(rec&&Number.isFinite(rec.players));
 const isMerged=mode==='merged';
 const additiveBoth=isMerged&&allBands&&hasSup&&hasRec;
 const supCum={};
 if(sup){
  let acc=0;
  for(const [id] of LOCAL_SAMPLE_GRADES){
   if(Number.isFinite(sup[id])){acc+=sup[id];supCum[id]=acc;}
  }
 }
 let players=null;
 if(additiveBoth)players=sup.players+rec.players;
 else if(hasSup)players=sup.players;
 else if(hasRec)players=rec.players;
 const avg=isMerged
  ?(Number.isFinite(sup?.avg)?sup.avg:null)
  :(Number.isFinite(sup?.avg)?sup.avg:(Number.isFinite(rec?.avgScore)?rec.avgScore:null));
 const median=Number.isFinite(sup?.median)?sup.median:null;
 const avgTip=sup&&median!=null
  ?`ChuniSupport 均分 · 中位数 ${Math.round(median).toLocaleString()}`
  :(sup?'ChuniSupport 均分':(!isMerged&&avg!=null?'chunirec 同分段 BEST 均分':''));
 // Only pure ChuniSupport mode has authoritative S+ (chunirec has no S+); merged & rec omit S+ and use symmetrical 8-cell 3-row layout.
 const showSp=mode==='support'&&Boolean(sup);
 let dist=[];
 if(additiveBoth){
  dist=EXTERNAL_MERGED_GRADES127.flatMap(([id,label])=>{
   const sVal=Number.isFinite(supCum[id])?supCum[id]:null;
   const rVal=Number.isFinite(rec?.counts?.[id])?rec.counts[id]:null;
   if(sVal===null&&rVal===null)return [];
   return [[label,(sVal||0)+(rVal||0)]];
  });
 }else if(showSp){
  dist=LOCAL_SAMPLE_GRADES.flatMap(([id,label])=>Number.isFinite(supCum[id])?[[label,supCum[id]]]:[]);
 }else if(sup){
  dist=EXTERNAL_MERGED_GRADES127.flatMap(([id,label])=>Number.isFinite(supCum[id])?[[label,supCum[id]]]:[]);
 }else if(rec?.counts){
  dist=EXTERNAL_MERGED_GRADES127.flatMap(([id,label])=>Number.isFinite(rec.counts[id])?[[label,rec.counts[id]]]:[]);
 }
 const supAj=sup?(Number(sup.aj||0)+Number(sup.ajc||0)):null;
 const recAj=Number.isFinite(rec?.counts?.aj)?rec.counts.aj:null;
 let aj=null;
 if(additiveBoth)aj=(supAj!==null||recAj!==null)?((supAj||0)+(recAj||0)):null;
 else if(supAj!==null)aj=supAj;
 else if(recAj!==null)aj=recAj;
 const supFc=sup?(Number(sup.fc||0)+Number(sup.aj||0)+Number(sup.ajc||0)):null;
 const recFc=Number.isFinite(rec?.counts?.fc)?rec.counts.fc:null;
 let fc=null;
 if(additiveBoth)fc=(supFc!==null||recFc!==null)?((supFc||0)+(recFc||0)):null;
 else if(supFc!==null)fc=supFc;
 else if(recFc!==null)fc=recFc;
 const counts={aj,fc};
 for(const [id] of LOCAL_SAMPLE_GRADES){
  const sVal=Number.isFinite(supCum[id])?supCum[id]:null;
  const rVal=Number.isFinite(rec?.counts?.[id])?rec.counts[id]:null;
  if(id==='sp'){
   counts[id]=showSp?sVal:null;
  }else if(additiveBoth){
   counts[id]=(sVal!==null||rVal!==null)?((sVal||0)+(rVal||0)):null;
  }else if(sVal!==null){
   counts[id]=sVal;
  }else if(rVal!==null){
   counts[id]=rVal;
  }else{
   counts[id]=null;
  }
 }
 const cSssp=counts.sssp||0;
 const cSss=Math.max(0,(counts.sss||0)-cSssp);
 const cSsp=Math.max(0,(counts.ssp||0)-(counts.sss||0));
 const cSs=Math.max(0,(counts.ss||0)-(counts.ssp||0));
 const rankSegments=[[cSssp,'#c496d5'],[cSss,'#e0ce9b'],[cSsp,'#d6ae57'],[cSs,'#a9c6da']];
 const sourceLabel=additiveBoth?'ChuniSupport + chunirec':(hasSup?'ChuniSupport':(hasRec?'chunirec':'外部统计'));
 return {players,avg,median,avgTip,dist,aj,fc,counts,hasSup,hasRec,additiveBoth,showSp,rankSegments,sourceLabel};
}
function joinedExternalRows(index){
 const rec=externalRecData108,sup=externalSupData108,band=externalBand108,mode=externalSource108,allBands=band==='all';
 if(externalSnapshot?.index===index&&externalSnapshot.rec===rec&&externalSnapshot.sup===sup&&externalSnapshot.band===band&&externalSnapshot.mode===mode)return externalSnapshot;
 const {byId,byTitle}=index;
 const normFn=t=>typeof normChunirecTitle==='function'?normChunirecTitle(t):String(t||'').trim();
 const map=new Map(),recCharts=new Map();
 for(const c of rec?.charts||[]){
  const t=normFn(c.title);
  recCharts.set(t+':'+c.difficulty,c);
 }
 for(const r of (allBands?(rec?.charts||[]):(rec?.bestStats?.bands?.[band]||[]))){
  const t=normFn(r.title);
  let cat=byTitle.get(t+':'+r.difficulty)||null;
  if(!cat&&typeof CHUNIREC_SONG_IDS91==='object'&&typeof normalizedAliasText==='function'){
   const ids=CHUNIREC_SONG_IDS91[normalizedAliasText(r.title)]||[];
   for(const sid of ids){if(sid<8000&&byId.has(sid+':'+r.difficulty)){cat=byId.get(sid+':'+r.difficulty);break;}}
  }
  const key=cat?cat.id+':'+r.difficulty:'t:'+t+':'+r.difficulty,chart=recCharts.get(t+':'+r.difficulty);
  const item=map.get(key)||{key,id:cat?.id??null,title:cat?.title||r.title,difficulty:r.difficulty,level:cat?.level||r.level,constant:cat?.constant??r.constant,artist:cat?.artist||'',note_designer:cat?.note_designer||''};
  item.rec={...r,players:chart?.players??r.players??null,counts:chart?.counts||null};
  map.set(key,item);
 }
 for(const s of (sup?.charts||[])){
  const cat=byId.get(s.id+':'+s.difficulty),key=s.id+':'+s.difficulty;
  const supTitle=cat?.title||s.title||'';
  let item=map.get(key);
  if(!item&&supTitle){
   const tKey='t:'+normFn(supTitle)+':'+s.difficulty;
   if(map.has(tKey)){item=map.get(tKey);map.delete(tKey);item.key=key;item.id=s.id;}
  }
  if(!item){
   item={key,id:s.id,title:supTitle||('曲目 #'+s.id),difficulty:s.difficulty,level:cat?.level||s.level||'',constant:cat?.constant??null,artist:cat?.artist||s.artist||'',note_designer:cat?.note_designer||s.note_designer||''};
  }else{
   if(!item.title&&supTitle)item.title=supTitle;
   if(!item.level&&(cat?.level||s.level))item.level=cat?.level||s.level;
   if(!item.artist&&(cat?.artist||s.artist))item.artist=cat?.artist||s.artist;
   if(!item.note_designer&&(cat?.note_designer||s.note_designer))item.note_designer=cat?.note_designer||s.note_designer;
  }
  if(Number.isFinite(s.constant)&&s.constant>0){
   item.constant=s.constant;
   item.level=Math.floor(s.constant)+(Math.round(s.constant*10)%10>=5?'+':'');
  }
  item.sup=s;map.set(key,item);
 }
 const items=[...map.values()].filter(row=>mode==='rec'?row.rec:mode==='support'?row.sup:true);
 const metrics=new WeakMap();
 function metricsOf(row){
  if(!metrics.has(row))metrics.set(row,computeExternalRowMetrics127(row,mode,allBands));
  return metrics.get(row);
 }
 return externalSnapshot={index,rec,sup,band,mode,items,metricsOf};
}
function externalRows108(){
 const index=externalCatalogIndex108(),snapshot=joinedExternalRows(index),{byId}=index;
 const stateKey=()=>JSON.stringify([externalDiff108,externalLevel108,externalSearch108,externalSort108,externalSortDir108]);
 // Alias dictionaries can finish loading while a search is open. Re-evaluate live searches.
 if(!externalSearch108&&externalView?.snapshot===snapshot&&externalView.state===stateKey())return externalView;
 let all=snapshot.items;
 if(externalDiff108!=='all')all=all.filter(r=>String(r.difficulty)===externalDiff108);
 const levels=[...new Set(all.map(r=>r.level).filter(Boolean))].sort((a,b)=>(parseFloat(b)+(b.includes('+')?.5:0))-(parseFloat(a)+(a.includes('+')?.5:0)));
 let filtered=all.slice();
 if(externalLevel108&&!levels.includes(externalLevel108))externalLevel108='';
 if(externalLevel108)filtered=filtered.filter(r=>r.level===externalLevel108);
 if(externalSearch108){
  const q=externalSearch108;
  filtered=filtered.filter(r=>{
   if(typeof searchMatch==='function')return searchMatch(byId.get(r.id+':'+r.difficulty)||{id:r.id,title:r.title,difficulty:r.difficulty,artist:r.artist,note_designer:r.note_designer},q);
   return String(r.title).toLowerCase().includes(q.toLowerCase());
  });
 }
 const isMerged=externalSource108==='merged';
 const allBands=externalBand108==='all',metricsOf=snapshot.metricsOf;
 // v166: Precompute sort keys once per row (Schwartzian transform) instead of O(N log N) WeakMap + localeCompare calls
 const sortKey=externalSort108,dir=externalSortDir108;
 const isRateSort=sortKey.startsWith('rate_'),rateGrade=isRateSort?sortKey.slice(5):'';
 const isCountSort=['max','sssp','sss','ssp','ss','s','aj','fc'].includes(sortKey);
 const decorated=filtered.map(r=>{
  const m=metricsOf(r);
  const players=m.players??0;
  let primary=null,secondary=null,tier=0;
  if(sortKey==='title'){primary=String(r.title||'');}
  else if(sortKey==='level'){primary=Number.isFinite(r.constant)?r.constant:-1;}
  else if(sortKey==='avg'){primary=m.avg;}
  else if(isRateSort){
   const c=m.counts?.[rateGrade]??null;
   primary=(c!==null&&players>0)?c/players:null;
   secondary=c;
  }else if(isCountSort){
   const c=m.counts?.[sortKey]??null;
   primary=c;
   secondary=(c!==null&&players>0)?c/players:0;
  }else{
   tier=(isMerged&&!allBands)?(Boolean(r.sup&&Number.isFinite(r.sup.players)&&r.sup.players>0)?0:1):0;
   primary=allBands?m.players:(r.sup?.players??null);
  }
  return {r,players,primary,secondary,tier,recRank:r.rec?.rank??999,recPlayers:r.rec?.players??-1,title:String(r.title||'')};
 });
 decorated.sort((a,b)=>{
  if(sortKey==='title')return a.title.localeCompare(b.title,'ja')*dir||(a.r.difficulty-b.r.difficulty);
  if(sortKey==='level'){
   if(a.primary<0&&b.primary<0)return 0;if(a.primary<0)return 1;if(b.primary<0)return -1;
   if(a.primary!==b.primary)return (a.primary-b.primary)*dir;
   return (b.players-a.players)||a.title.localeCompare(b.title,'ja');
  }
  if(sortKey==='avg'){
   if(a.primary===null&&b.primary===null)return (b.players-a.players)||a.title.localeCompare(b.title,'ja');
   if(a.primary===null)return 1;if(b.primary===null)return -1;
   if(a.primary!==b.primary)return (a.primary-b.primary)*dir;
   return (b.players-a.players);
  }
  if(isRateSort){
   if(a.primary===null&&b.primary===null)return (b.players-a.players)||a.title.localeCompare(b.title,'ja');
   if(a.primary===null)return 1;if(b.primary===null)return -1;
   if(Math.abs(a.primary-b.primary)>1e-9)return (a.primary-b.primary)*dir;
   if(a.secondary!==b.secondary)return (a.secondary-b.secondary)*dir;
   return (b.players-a.players)||a.title.localeCompare(b.title,'ja');
  }
  if(isCountSort){
   if(a.primary===null&&b.primary===null)return (b.players-a.players)||a.title.localeCompare(b.title,'ja');
   if(a.primary===null)return 1;if(b.primary===null)return -1;
   if(a.primary!==b.primary)return (a.primary-b.primary)*dir;
   if(Math.abs(a.secondary-b.secondary)>1e-9)return (a.secondary-b.secondary)*dir;
   return (b.players-a.players)||a.title.localeCompare(b.title,'ja');
  }
  if(a.tier!==b.tier)return a.tier-b.tier;
  if(a.primary===null&&b.primary===null)return (a.recRank-b.recRank)||((b.recPlayers<0?0:b.recPlayers)-(a.recPlayers<0?0:a.recPlayers));
  if(a.primary===null)return 1;if(b.primary===null)return -1;
  if(a.primary!==b.primary)return (a.primary-b.primary)*dir;
  return (b.recPlayers-a.recPlayers)||a.title.localeCompare(b.title,'ja');
 });
 filtered=decorated.map(x=>x.r);
 return externalView={snapshot,state:stateKey(),filtered,levels,metricsOf};
}
function renderExternalTable108(){
 if(!externalRecData108&&!externalSupData108)return;
 const wrap=$('#externalTableWrap');if(!wrap)return;
 const view=externalRows108(),{filtered,levels,metricsOf}=view;
 if(wrap.externalView===view&&wrap.externalPage===externalPage108&&wrap.externalSize===externalPageSize108&&wrap.querySelector('tbody'))return;
 stopCommunityBatches(wrap);
 const allBands=externalBand108==='all';
 const levelSel=$('#externalLevel108');
 if(levelSel){
  const cur=externalLevel108;
  levelSel.innerHTML='<option value="">全部等级</option>'+levels.map(l=>`<option value="${esc(l)}"${l===cur?' selected':''}>${esc(l)}</option>`).join('');
  if(cur&&!levels.includes(cur)){externalLevel108='';levelSel.value='';}
 }
 const pageSize=externalPageSize108==='all'?Math.max(1,filtered.length):externalPageSize108;
 const pages=Math.max(1,Math.ceil(filtered.length/pageSize));
 if(externalPage108>pages)externalPage108=pages;
 if(externalPage108<1)externalPage108=1;
 const pageItems=externalPageSize108==='all'?filtered.slice(0,COMMUNITY_BATCH_SIZE):filtered.slice((externalPage108-1)*pageSize,externalPage108*pageSize);
 const arrow=key=>externalSort108===key?(externalSortDir108===1?' ▲':' ▼'):'';
 const rowMarkup=r=>{
  const sup=r.sup;
  const {players,avg,median,avgTip,dist,aj,fc,showSp,rankSegments,sourceLabel}=metricsOf(r);
  const canView=Number.isInteger(r.id)&&(view.snapshot.index.byId.has(r.id+':'+r.difficulty)||Boolean(r.sup));
  const chartTitle=canView
   ?`<button type="button" class="external-chart-detail" data-view-chart="${r.id}:${r.difficulty}">${esc(r.title)}</button>`
   :`<span title="本站曲库暂无此谱面">${esc(r.title)}</span>`;
  const ajRate=sampleGradeRate(aj,players),fcRate=sampleGradeRate(fc,players);
  const gridMode=showSp?'9':'8';
  const kpiThirdLabel=median!=null?'中位数':'数据来源';
  const kpiThirdVal=median!=null?Math.round(median).toLocaleString():sourceLabel;
  const constVal=sup&&Number.isFinite(sup.constant)?sup.constant:(Number.isFinite(r.constant)?r.constant:null);
  const footNote=(!sup&&!allBands)?`${sourceLabel} · 全段参考`:`${sourceLabel}${externalBand108==='all'?' · 全分段':' · '+externalBand108+' 分段'}`;
  return `<tr data-external-chart="${esc(r.key)}" data-diff="${r.difficulty}">
   <td class="sample-song">${chartTitle}</td>
   <td class="sample-chart"><span class="stat-diff stat-diff-${r.difficulty}"><span class="sample-diff-full">${DIFF[r.difficulty]}</span><span class="sample-diff-short" aria-hidden="true">${['BAS','ADV','EXP','MAS','ULT'][r.difficulty]}</span> ${esc(r.level||'')}</span>${constVal!=null?`<small class="external-chart-constant109" title="${sup?.constantSource==='deepchuni'?'DeepChuni':'ChuniSupport'} 定数">${constVal.toFixed(1)}</small>`:''}</td>
   <td class="sample-value" data-stat="played"><span class="community-cell-label">玩家数</span><b class="community-value">${players!=null?Number(players).toLocaleString()+(!sup&&!allBands?' <small class="muted">全段</small>':''):'—'}</b></td>
   <td class="sample-value sample-avg126" data-stat="average"${avgTip?` title="${esc(avgTip)}"`:''}><span class="community-cell-label">平均分</span><b class="community-value${avg!=null?' is-has-avg126':''}">${avg!=null?Math.round(avg).toLocaleString():'—'}</b></td>
   <td class="sample-value sample-third-kpi239" data-stat="median"><span class="community-cell-label">${kpiThirdLabel}</span><span class="community-value">${esc(kpiThirdVal)}</span></td>
   <td class="sample-distribution">${!sup&&!allBands?'<small class="muted">全段</small>':''}<div class="sample-rank-grid sample-cumulative-grades" data-grid-mode="${gridMode}" aria-label="累计评级与点灯达成率">${dist.length?dist.map(([label,n])=>sampleGradeMarkup(label,n,players)).join(''):'<span class="muted">—</span>'}${sampleGradeMarkup('AJ以上',aj,players,'community-mobile-extra','aj')}${sampleGradeMarkup('FC以上',fc,players,'community-mobile-extra','fc')}</div><div class="sample-ranks" aria-label="分档评级分布">${rankSegments.map(([n,c])=>`<i style="width:${players>0?Math.min(100,n/players*100):0}%;background:${c}"></i>`).join('')}</div></td>
   <td class="sample-range"><span class="community-cell-label">数据口径</span><span class="community-value">${esc(footNote)}</span></td>
   <td class="sample-lamp-desktop"><b>${aj!=null?Number(aj).toLocaleString():'—'}</b><small>${ajRate===null?'—':fixed(ajRate)+'%'}</small></td>
   <td class="sample-lamp-desktop"><b>${fc!=null?Number(fc).toLocaleString():'—'}</b><small>${fcRate===null?'—':fixed(fcRate)+'%'}</small></td>
  </tr>`;
 };
 wrap.innerHTML=`<div class="table-scroll community-stat-scroll"><table class="record-table community-responsive-table community-local-table" aria-label="外部数据谱面统计"><thead><tr><th><button class="stat-col-btn" data-external-sort="title">曲目${arrow('title')}</button></th><th><button class="stat-col-btn" data-external-sort="level">难度等级${arrow('level')}</button></th><th><button class="stat-col-btn" data-external-sort="players">玩家数${arrow('players')}</button></th><th><button class="stat-col-btn" data-external-sort="avg">平均分${arrow('avg')}</button></th><th class="sample-third-kpi239"><span>中位数</span></th><th><span>评级分布</span><div class="sample-grade-sorts">${EXTERNAL_RATE_SORTS154.map(([id,label])=>`<button type="button" class="stat-col-btn" data-external-sort="${id}" aria-label="按 ${label} 排序">${label.split(' ')[0]}${arrow(id)}</button>`).join('')}</div></th><th class="sample-range-th239"><span>口径</span></th><th><button class="stat-col-btn" data-external-sort="aj">AJ以上${arrow('aj')}</button></th><th><button class="stat-col-btn" data-external-sort="fc">FC以上${arrow('fc')}</button></th></tr></thead><tbody>${pageItems.map(rowMarkup).join('')||'<tr><td class="community-empty" colspan="9">没有符合筛选条件的谱面</td></tr>'}</tbody></table></div>${externalPageSize108!=='all'&&pages>1?`<div class="local-sample-pagination"><button id="externalPrev108" class="btn small" ${externalPage108===1?'disabled':''}>上一页</button><span>第 ${externalPage108} / ${pages} 页 · 共 ${filtered.length.toLocaleString()} 首</span><button id="externalNext108" class="btn small" ${externalPage108===pages?'disabled':''}>下一页</button></div>`:''}`;
 wrap.externalView=view;wrap.externalPage=externalPage108;wrap.externalSize=externalPageSize108;
 wrap.onclick=async event=>{
  const button=event.target.closest('[data-view-chart]');
  if(!button)return;
  const k=button.dataset.viewChart;
  const chart=view.snapshot.index.byId.get(k);
  if(chart){detail(rowsForCharts([chart],effectiveScores(),preferences(),constantVersion)[0]);return;}
  if(typeof fetchQueryCatalog==='function'){
   try{
    const [sidStr,diffStr]=String(k||'').split(':'),sid=Number(sidStr),di=Number(diffStr);
    const jpCat=await fetchQueryCatalog('jp',25000);
    const song=jpCat?.songs?.find(s=>Number(s.id)===sid);
    const d=song?.difficulties?.find(x=>Number(x.difficulty)===di);
    if(song&&d){
     const constant=Number.isFinite(d.level_value)?d.level_value:null;
     const jpChart={id:sid,title:song.title||'',level_index:di,level:d.level||'',constant,artist:song.artist||'',note_designer:d.note_designer||'',genre:song.genre,version:d.version||song.version,notes:d.notes,jacket:d.origin_id||sid,maxOp:constant===null?null:(constant+3)*5,deleted:Boolean(song.deleted||d.deleted)};
     detail(rowsForCharts([jpChart],effectiveScores(),preferences(),25000)[0]);
    }
   }catch{}
  }
 };
 if(externalPageSize108==='all')continueCommunityRows(wrap,filtered,pageItems.length,rowMarkup);
 if($('#externalPrev108'))$('#externalPrev108').onclick=()=>{externalPage108--;renderExternalTable108();};
 if($('#externalNext108'))$('#externalNext108').onclick=()=>{externalPage108++;renderExternalTable108();};
 const sortSel=$('#externalSort108');if(sortSel&&sortSel.value!==externalSort108)sortSel.value=externalSort108;
 const dirBtn=$('#externalDirection108');if(dirBtn)dirBtn.textContent=externalSortDir108===1?'↑ 升序':'↓ 降序';
 $$('[data-external-sort]').forEach(b=>{b.onclick=()=>{const k=b.dataset.externalSort;if(externalSort108===k)externalSortDir108=-externalSortDir108;else{externalSort108=k;externalSortDir108=k==='title'?1:-1;}externalPage108=1;renderExternalTable108();};});
}

function renderCommunityPage(){
 const root=$('#communityPage');if(!['chunirec','local','radar'].includes(communityMode))communityMode='chunirec';
 if(!$('#chunirecPanel'))root.innerHTML='<div class="section-title"><h2>统计数据</h2></div><div class="record-segments community-tabs" role="group" aria-label="统计数据来源"><button class="btn" data-community-mode="chunirec" aria-label="外部公开统计">外部数据</button><button class="btn" data-community-mode="local">站内统计</button></div><section id="chunirecPanel"></section><section id="localCommunityPanel"></section>';
 for(const mode of ['chunirec','local'])$('#'+({chunirec:'chunirec',local:'localCommunity'}[mode])+'Panel').hidden=communityMode!==mode;
 $$('[data-community-mode]').forEach(b=>{b.classList.toggle('gold',b.dataset.communityMode===communityMode);b.setAttribute('aria-pressed',String(b.dataset.communityMode===communityMode));b.onclick=()=>{communityMode=b.dataset.communityMode;render();};});
 if(communityMode==='local'){renderLocalCommunityPage();return;}
 if(communityMode==='radar')return;
 if(!$('#externalTableWrap'))setupExternalPanel108();
 else if(externalRecData108||externalSupData108)renderExternalTable108();
}
function chunirecBestBandKeys108(d=chunirecData){
 const bands=d?.bestStats?.bands;if(!bands||typeof bands!=='object')return [];
 return Object.keys(bands).filter(k=>Array.isArray(bands[k])&&bands[k].length>0).sort((a,b)=>Number(a)-Number(b));
}
function defaultChunirecBestBand108(keys){
 if(!keys.length)return '';
 const r=Number(current?.player?.rating);
 if(Number.isFinite(r)){
  const fk=(Math.floor(Math.max(0,r)*10+1e-7)/10).toFixed(1);
  if(keys.includes(fk))return fk;
  if(r<Number(keys[0]))return keys[0];
  if(r>Number(keys[keys.length-1]))return keys[keys.length-1];
 }
 return keys.includes('16.5')?'16.5':keys[Math.floor(keys.length/2)];
}
function setupChunirec(){
 const d=chunirecData;if(!d||!$('#chunirecPanel'))return;
 const levels=[...new Set(d.charts.map(c=>c.level).filter(Boolean))].sort((a,b)=>(parseFloat(b)+(b.includes('+')?.5:0))-(parseFloat(a)+(a.includes('+')?.5:0)));
 const bestKeys=chunirecBestBandKeys108(d),hasBest=bestKeys.length>0;
 if(!hasBest)chunirecSubView108='records';
 if(!chunirecBestBand108||!bestKeys.includes(chunirecBestBand108))chunirecBestBand108=defaultChunirecBestBand108(bestKeys);
 const isBest=chunirecSubView108==='best'&&hasBest;
 const sourceHref=isBest?`https://chunirec.net/stat/best?rc=${Math.round(Number(chunirecBestBand108)*10)}&region=jp2`:'https://chunirec.net/stat/records/mas';
 $('#chunirecPanel').innerHTML=externalSourceTabs108()+`<div class="public-stat-intro public-stat-compact"><div class="public-stat-head"><div class="public-stat-meta"><span class="source-tag">chunirec · ${esc(d.meta.region)} · 归档</span><b>${isBest?'同分段 BEST 热门统计':'全谱面达成率'}</b><small>${isBest?`${bestKeys[0]}0～${bestKeys.at(-1)}9 · ${Number(d.bestStats?.totalRows||0).toLocaleString()} 条 (${esc(d.bestStats?.updatedAt||'')})`:`${d.charts.length.toLocaleString()} 张 · ${safeDate(d.meta.retrievedAt)}`}</small></div><div class="public-stat-actions"><a class="btn small" href="${sourceHref}" target="_blank" rel="noopener noreferrer">源站</a></div></div>${hasBest?`<div class="v105-subtabs chunirec-subtabs108" role="group" aria-label="chunirec 统计视图"><button type="button" class="btn small ${!isBest?'gold':''}" data-chunirec-view="records" aria-pressed="${!isBest}">全谱面达成率 (${d.charts.length.toLocaleString()})</button><button type="button" class="btn small ${isBest?'gold':''}" data-chunirec-view="best" aria-pressed="${isBest}">同分段 BEST</button></div>`:''}<details class="community-help-fold"><summary>统计口径与更新时间说明</summary><div class="community-help-body"><p>${isBest?'来自 chunirec 公开同分段 BEST 构成统计（MATE 版本）：按 0.1 Rating 区间统计玩家 BEST 榜最常见的前 60 首曲目、平均分数、平均评级及单曲 Rating。':esc(d.meta.scope)+'。分母是该谱面有成绩的玩家数；S～SSS+ 为该评级及以上，AJ 包含 MAX，FC 包含 AJ。零样本显示 —。'}</p><small>${esc(d.meta.updateSchedule)}；各维度分别采集，统计不随演示档案变化。</small></div></details></div><div class="feature-controls public-stat-filters">${isBest?`<label>目标 Rating 分段<select id="chunirecBestBand108">${bestKeys.slice().reverse().map(k=>`<option value="${k}" ${k===chunirecBestBand108?'selected':''}>${k}0 ~ ${k}9 (${d.bestStats.bands[k].length} 首)</option>`).join('')}</select></label>`:''}<label>谱面难度<select id="chunirecDifficulty"><option value="all" ${isBest?'selected':''}>全部难度</option>${['BASIC','ADVANCED','EXPERT','MASTER','ULTIMA',"WORLD’S END"].map((v,i)=>`<option value="${i}" ${!isBest&&i===3?'selected':''}>${v}</option>`).join('')}</select></label><label>等级<select id="chunirecLevel"><option value="">全部等级</option>${levels.map(l=>`<option>${esc(l)}</option>`).join('')}</select></label><label class="stat-search">搜索曲目<input id="chunirecSearch" type="search" placeholder="曲名 / 曲师 / 谱师 / 别名 / 拼音" autocomplete="off"></label><button class="btn" id="chunirecExport">导出筛选结果 CSV</button></div><p id="chunirecSummary" class="note" aria-live="polite"></p><div id="chunirecTable"></div><div id="chunirecPagination" class="group-pagination"></div>`;
 bindExternalSourceTabs108();
 $$('[data-chunirec-view]').forEach(b=>b.onclick=()=>{chunirecSubView108=b.dataset.chunirecView;chunirecPage=1;setupChunirec();});
 if($('#chunirecBestBand108'))$('#chunirecBestBand108').onchange=e=>{chunirecBestBand108=e.target.value;setupChunirec();};
 for(const id of ['chunirecDifficulty','chunirecLevel'])$('#'+id).onchange=()=>{chunirecPage=1;renderChunirec()};
 let searchTimer;$('#chunirecSearch').oninput=()=>{clearTimeout(searchTimer);searchTimer=setTimeout(()=>{chunirecPage=1;renderChunirec()},160)};
 $('#chunirecExport').onclick=exportChunirec;
 renderChunirec();
}
function filteredChunirecBest108(){
 const raw=chunirecData?.bestStats?.bands?.[chunirecBestBand108]||[];
 const diff=$('#chunirecDifficulty')?.value??'all',level=$('#chunirecLevel')?.value??'',search=$('#chunirecSearch')?.value??'';
 return chunirecFilter(raw,{difficulty:diff,level,search});
}
function renderChunirecBest108(){
 const all=filteredChunirecBest108(),band=chunirecBestBand108;
 const playerByTitleDiff=new Map();
 const normFn=t=>typeof normChunirecTitle==='function'?normChunirecTitle(t):String(t||'').trim();
 for(const row of (typeof rows==='object'&&Array.isArray(rows)?rows:[])){
  const k=normFn(row.title)+':'+row.level_index;
  if(!playerByTitleDiff.has(k)||(row.played&&!playerByTitleDiff.get(k).played))playerByTitleDiff.set(k,row);
 }
 $('#chunirecSummary').innerHTML=`chunirec ${band}0 ~ ${band}9 分段热门 BEST 构成 · 共 ${all.length} 首 · 我的差值仅供参考`;
 $('#chunirecTable').innerHTML=`<div class="table-scroll public-stat-scroll community-stat-scroll" tabindex="0" aria-label="chunirec 同分段 BEST 统计"><table class="record-table public-stat-table community-responsive-table" aria-label="chunirec 同分段 BEST 表"><thead><tr><th>#</th><th>曲目</th><th>难度</th><th>等级</th><th>定数</th><th>同段均分</th><th>平均评级</th><th>单曲 Rating</th><th>我的成绩</th></tr></thead><tbody>${all.map(r=>{
  const mine=playerByTitleDiff.get(normFn(r.title)+':'+r.difficulty);
  const myScore=mine?.played&&Number.isInteger(mine.score)?mine.score:null;
  const diff=myScore!=null?myScore-r.avgScore:null;
  const diffHtml=diff==null?'<small class="muted">未游玩</small>':`<small class="${diff>=0?'stat-diff-pos108':'stat-diff-neg108'}">${diff>=0?'+':''}${diff.toLocaleString()}</small>`;
  return `<tr data-best-chart="${esc(r.id)}:${r.difficulty}"><td class="public-meta"><span class="community-cell-label">顺位</span><b class="community-value">#${r.rank}</b></td><td class="sample-song"><a href="https://db.chunirec.net/music/${encodeURIComponent(r.id)}" target="_blank" rel="noopener noreferrer">${esc(r.title)}</a></td><td class="public-meta"><span class="community-cell-label">难度</span><span class="stat-diff stat-diff-${r.difficulty}">${['BAS','ADV','EXP','MAS','ULT','WE'][r.difficulty]}</span></td><td class="public-meta"><span class="community-cell-label">等级</span><span class="community-value">${esc(r.level||'—')}</span></td><td class="public-meta"><span class="community-cell-label">定数</span><span class="community-value">${Number.isFinite(r.constant)?r.constant.toFixed(1):'—'}</span></td><td class="public-meta"><span class="community-cell-label">同段均分</span><b class="community-value">${r.avgScore.toLocaleString()}</b></td><td class="public-meta"><span class="community-cell-label">平均评级</span><b class="community-value">${esc(r.avgRank||'—')}</b></td><td class="public-meta"><span class="community-cell-label">单曲 Rating</span><b class="community-value">${Number(r.playRating||0).toFixed(2)}</b></td><td class="public-meta"><span class="community-cell-label">我的成绩</span><b class="community-value">${myScore!=null?myScore.toLocaleString():'—'}</b> ${diffHtml}</td></tr>`;
 }).join('')||'<tr><td class="community-empty" colspan="9">当前筛选没有匹配曲目</td></tr>'}</tbody></table></div>`;
 $('#chunirecPagination').innerHTML=`<span>共 ${all.length} 首（本分段无翻页）</span>`;
}
function filteredChunirec(){return chunirecSorted(chunirecFilter(chunirecData.charts,{difficulty:$('#chunirecDifficulty').value,level:$('#chunirecLevel').value,search:$('#chunirecSearch').value}),chunirecSort,chunirecDirection);}
function renderChunirec(){
 if(!$('#chunirecTable'))return;
 if(chunirecSubView108==='best'&&chunirecBestBandKeys108().length){renderChunirecBest108();return;}
 const all=filteredChunirec(),size=50,pages=Math.max(1,Math.ceil(all.length/size));chunirecPage=Math.min(chunirecPage,pages);
 const sortLabel=field=>chunirecSort===field?(chunirecDirection===1?' ↑':' ↓'):'';
 $('#chunirecSummary').innerHTML=`筛选 ${all.length.toLocaleString()} 张 / 总计 ${chunirecData.charts.length.toLocaleString()} 张 · <span class="community-desktop-copy">点击列名排序 · 百分比为累计值，悬停查看人数</span><span class="community-mobile-copy">百分比为累计达成率，下方为对应人数</span>`;
 $('#chunirecTable').innerHTML=`<div class="community-mobile-sort"><label>排序<select id="chunirecSort86">${[['players','样本人数'],['title','曲名'],...CHUNIREC_METRICS].map(([id,label])=>`<option value="${id}"${chunirecSort===id?' selected':''}>${esc(label)}</option>`).join('')}</select></label><button type="button" class="btn small" id="chunirecDirection86" aria-label="切换公开统计排序方向">${chunirecDirection===1?'↑ 升序':'↓ 降序'}</button></div>
 <div class="table-scroll public-stat-scroll community-stat-scroll" tabindex="0" aria-label="chunirec 全谱面达成率"><table class="record-table public-stat-table community-responsive-table" aria-label="chunirec 公开谱面统计"><thead><tr><th><button data-stat-sort="title">曲目${sortLabel('title')}</button></th><th>难度</th><th>等级</th><th><button data-stat-sort="players">Players${sortLabel('players')}</button></th>${CHUNIREC_METRICS.map(([key,label])=>`<th><button data-stat-sort="${key}">${label}${sortLabel(key)}</button></th>`).join('')}</tr></thead><tbody>${all.slice((chunirecPage-1)*size,chunirecPage*size).map(r=>`<tr data-public-chart="${esc(r.id)}:${r.difficulty}"><td class="sample-song"><a href="https://db.chunirec.net/music/${encodeURIComponent(r.id)}" target="_blank" rel="noopener noreferrer">${esc(r.title)}</a></td><td class="public-meta"><span class="community-cell-label">难度</span><span class="stat-diff stat-diff-${r.difficulty}">${['BAS','ADV','EXP','MAS','ULT','WE'][r.difficulty]}</span></td><td class="public-meta"><span class="community-cell-label">等级</span><span class="community-value">${esc(r.level||'—')}</span></td><td class="public-meta"><span class="community-cell-label">样本人数</span><span class="community-value">${r.players.toLocaleString()}</span></td>${CHUNIREC_METRICS.map(([key,label])=>{const rate=chunirecRate(r,key),count=r.counts[key];return `<td class="public-rate" data-stat="${key}" title="${count.toLocaleString()} / ${r.players.toLocaleString()} 人"><span class="community-cell-label">${label}</span><b class="community-value">${rate==null?'—':rate.toFixed(2)+'%'}</b><small class="community-mobile-copy">${count.toLocaleString()} 人</small><span class="stat-rate-track stat-rate-${key}"><i style="width:${rate??0}%"></i></span></td>`}).join('')}</tr>`).join('')||'<tr><td class="community-empty" colspan="12">没有符合条件的谱面</td></tr>'}</tbody></table></div>`;
 $('#chunirecPagination').innerHTML=`<button id="chunirecPrev" class="btn small" ${chunirecPage===1?'disabled':''}>上一页</button><span>${chunirecPage} / ${pages} · 每页 ${size} 张</span><button id="chunirecNext" class="btn small" ${chunirecPage===pages?'disabled':''}>下一页</button>`;
 $('#chunirecPrev').onclick=()=>{chunirecPage--;renderChunirec()};$('#chunirecNext').onclick=()=>{chunirecPage++;renderChunirec()};
 $('#chunirecSort86').onchange=e=>{chunirecSort=e.target.value;chunirecPage=1;renderChunirec();};
 $('#chunirecDirection86').onclick=()=>{chunirecDirection=-chunirecDirection;chunirecPage=1;renderChunirec();};
 $$('[data-stat-sort]').forEach(b=>b.onclick=()=>{const key=b.dataset.statSort;chunirecDirection=key===chunirecSort?-chunirecDirection:key==='title'?1:-1;chunirecSort=key;chunirecPage=1;renderChunirec()});
}

function chunirecCSV(all){const cell=value=>{let v=String(value??'');if(/^[=+\-@\t\r]/.test(v))v="'"+v;return '"'+v.replaceAll('"','""')+'"'},headers=['曲目','难度','等级','Players',...CHUNIREC_METRICS.flatMap(([,label])=>[label+'人数',label+'率(%)'])];return '\ufeff'+[headers,...all.map(r=>[r.title,['BAS','ADV','EXP','MAS','ULT','WE'][r.difficulty],r.level,r.players,...CHUNIREC_METRICS.flatMap(([key])=>[r.counts[key],chunirecRate(r,key)?.toFixed(6)??''])])].map(row=>row.map(cell).join(',')).join('\r\n');}
function exportChunirec(){
 const isBest=chunirecSubView108==='best'&&chunirecBestBandKeys108().length>0;
 const cell=value=>{let v=String(value??'');if(/^[=+\-@\t\r]/.test(v))v="'"+v;return '"'+v.replaceAll('"','""')+'"'};
 const csv=isBest
  ?'\ufeff'+[['顺位','曲目','难度','等级','定数','同段均分','平均评级','单曲Rating'],...filteredChunirecBest108().map(r=>[r.rank,r.title,['BAS','ADV','EXP','MAS','ULT','WE'][r.difficulty],r.level,r.constant,r.avgScore,r.avgRank,r.playRating])].map(row=>row.map(cell).join(',')).join('\r\n')
  :chunirecCSV(filteredChunirec());
 const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');
 a.href=url;a.download=isBest?`chunirec-best-${chunirecBestBand108}.csv`:'chunirec-MATE-rates.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
