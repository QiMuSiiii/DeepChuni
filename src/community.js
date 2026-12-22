// Public source statistics stay separate from the opt-in, version-isolated site sample.
var chunirecData=globalThis.chunirecData??null,communityMode=globalThis.communityMode||'chunirec';
let chunirecLoading=null,chunirecPage=1,chunirecSort='players',chunirecDirection=-1,chunirecSubView108='records',chunirecBestBand108='';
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
 el.innerHTML=`<div class="local-community-filters external-filters108"><div class="external-frow108"><label>统计来源<select id="externalSource108"><option value="merged"${externalSource108==='merged'?' selected':''}>混合统计</option><option value="support"${externalSource108==='support'?' selected':''}>ChuniSupport</option><option value="rec"${externalSource108==='rec'?' selected':''}>chunirec</option></select></label><label>分段<select id="externalBand108"><option value="all"${externalBand108==='all'?' selected':''}>全分段</option>${bands.map(b=>`<option value="${b}"${b===externalBand108?' selected':''}>${b==='17.7'?'17.7+':b}</option>`).join('')}</select></label><label>难度<select id="externalDiff108"><option value="all"${externalDiff108==='all'?' selected':''}>全部难度</option>${['BASIC','ADVANCED','EXPERT','MASTER','ULTIMA'].map((v,i)=>`<option value="${i}"${String(i)===externalDiff108?' selected':''}>${v}</option>`).join('')}</select></label><label>等级<select id="externalLevel108"><option value="">全部等级</option></select></label></div><div class="external-frow108 external-frow-tools108"><label class="external-search108">搜索<input id="externalSearch108" type="search" placeholder="关键词" title="曲名 / 曲师 / 谱师 / 别名 / 拼音" autocomplete="off" value="${esc(externalSearch108)}"></label><label>每页条数<select id="externalPageSize108"><option value="20"${externalPageSize108===20?' selected':''}>20/页</option><option value="25"${externalPageSize108===25?' selected':''}>25/页</option><option value="50"${externalPageSize108===50?' selected':''}>50/页</option><option value="100"${externalPageSize108===100?' selected':''}>100/页</option><option value="all"${externalPageSize108==='all'?' selected':''}>全部</option></select></label><label class="external-sort-field108">排序<select id="externalSort108">${[['players','玩家数'],['avg','平均分'],...EXTERNAL_RATE_SORTS154,['sssp','SSS+ 人数'],['sss','SSS 人数'],['ssp','SS+ 人数'],['ss','SS 人数'],['s','S 人数'],['fc','FC'],['aj','AJ'],['max','MAX 人数'],['level','难度等级'],['title','曲名']].map(([id,label])=>`<option value="${id}"${externalSort108===id?' selected':''}>${label.replace(' 达成率','率').replace('已游玩样本','游玩数')}</option>`).join('')}</select></label><button type="button" class="btn small external-dir108" id="externalDirection108" aria-label="切换排序方向">${dirLabel}</button></div></div><div id="externalTableWrap"><div class="empty">正在读取外部数据…</div></div>`;
 const bind=(id,fn)=>{const el=$('#'+id);if(el)el.onchange=fn;};
 bind('externalSource108',e=>{externalSource108=e.target.value;externalPage108=1;refreshExternalTable108();});
 bind('externalBand108',e=>{externalBand108=e.target.value;externalPage108=1;refreshExternalTable108();});
 bind('externalDiff108',e=>{externalDiff108=e.target.value;externalPage108=1;renderExternalTable108();});
 bind('externalLevel108',e=>{externalLevel108=e.target.value;externalPage108=1;renderExternalTable108();});
 bind('externalPageSize108',e=>{externalPageSize108=e.target.value==='all'?'all':Number(e.target.value);externalPage108=1;renderExternalTable108();});
 bind('externalSort108',e=>{externalSort108=e.target.value;externalPage108=1;renderExternalTable108();});
 const dir=$('#externalDirection108');if(dir)dir.onclick=()=>{externalSortDir108=-externalSortDir108;externalPage108=1;renderExternalTable108();};
 const search=$('#externalSearch108');let timer;if(search)search.oninput=e=>{clearTimeout(timer);$('#externalExport108').disabled=true;timer=setTimeout(()=>{externalSearch108=e.target.value.trim();externalPage108=1;renderExternalTable108();},150);};
 refreshExternalTable108();
}
let externalRecData108=null,externalSupData108=null,externalRequest108=0;
let externalCatalog=null,externalCatalogCache=null,externalSnapshot=null,externalView=null;
async function refreshExternalTable108(){
 const wrap=$('#externalTableWrap');if(!wrap)return;
 const request=++externalRequest108,mode=externalSource108;
 stopCommunityBatches(wrap);
 $('#externalExport108').disabled=true;
 externalRecData108=null;externalSupData108=null;
 wrap.innerHTML='<div class="empty">正在读取外部数据…</div>';
 try{
  const [rec,sup,jp]=await Promise.all([
   mode==='support'?null:ensureChunirec108(),
   mode==='rec'?null:ensureSupportBand108(externalBand108),
   fetchQueryCatalog('jp',defaultConstantVersion('jp'))
  ]);
  if(request!==externalRequest108)return;
  externalRecData108=rec;externalSupData108=sup;externalCatalog=jp;
  renderExternalTable108();
 }catch(error){
  if(request!==externalRequest108)return;
  wrap.innerHTML=`<div class="empty"><b>外部数据暂时无法读取</b>${esc(error?.message||'读取失败')}<button id="externalRetry108" class="btn">重试</button></div>`;
  const btn=$('#externalRetry108');if(btn)btn.onclick=refreshExternalTable108;
 }
}
function externalCatalogIndex108(){
 const charts=chartsForCatalog(externalCatalog);
 if(externalCatalogCache?.charts===charts)return externalCatalogCache;
 const byId=new Map(),byTitle=new Map();
 for(const chart of charts){
  const suffix=':'+chart.level_index;
  byId.set(chart.id+suffix,chart);
  const titleKey=normChunirecTitle(chart.title)+suffix;
  if(!byTitle.has(titleKey))byTitle.set(titleKey,chart);
 }
 return externalCatalogCache={charts,byId,byTitle};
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
 function add(chart){
  const k=key(chart);
  if(!map.has(k))map.set(k,{...chart,key:k,difficulty:chart.level_index});
  return map.get(k);
 }
 for(const c of rec?.charts||[])recCharts.set(normFn(c.title)+':'+c.difficulty,c);
 for(const r of (allBands?(rec?.charts||[]):(rec?.bestStats?.bands?.[band]||[]))){
  const titleKey=normFn(r.title)+':'+r.difficulty;
  let chart=byTitle.get(titleKey);
  if(!chart){
   for(const sid of CHUNIREC_SONG_IDS91[normalizedAliasText(r.title)]||[]){
    chart=byId.get(sid+':'+r.difficulty);
    if(chart)break;
   }
  }
  if(!chart)continue;
  const totals=recCharts.get(titleKey);
  add(chart).rec={...r,players:totals?.players??r.players??null,counts:totals?.counts||null};
 }
 for(const s of sup?.charts||[]){
  const chart=byId.get(s.id+':'+s.difficulty);
  if(chart)add(chart).sup=s;
 }
 const items=[...map.values()];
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
 const searchTiers=new Map();
 if(externalSearch108){
  const q=externalSearch108;
  filtered=filtered.filter(r=>{
   const rowObj=byId.get(r.id+':'+r.difficulty)||{id:r.id,title:r.title,difficulty:r.difficulty,artist:r.artist,note_designer:r.note_designer};
   if(typeof scoreMusicSearch104==='function'){
    const hit=scoreMusicSearch104(rowObj,q);
    if(hit.matched)searchTiers.set(r,hit.tier);
    return hit.matched;
   }
   if(typeof searchMatch==='function')return searchMatch(rowObj,q);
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
  return {r,players,primary,secondary,tier,searchTier:searchTiers.get(r)||0,recRank:r.rec?.rank??999,recPlayers:r.rec?.players??-1,title:String(r.title||'')};
 });
 decorated.sort((a,b)=>{
  if(externalSearch108&&b.searchTier!==a.searchTier)return b.searchTier-a.searchTier;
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
 $('#externalExport108').disabled=!filtered.length;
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
  const chartTitle=`<button type="button" class="external-chart-detail" data-view-chart="${r.key}"${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(r.title):''}>${esc(r.title)}</button>`;
  const ajRate=sampleGradeRate(aj,players),fcRate=sampleGradeRate(fc,players);
  const gridMode=showSp?'9':'8';
  const kpiThirdLabel=median!=null?'中位数':'数据来源';
  const kpiThirdVal=median!=null?Math.round(median).toLocaleString():sourceLabel;
  const constVal=Number.isFinite(r.constant)?r.constant:null;
  const footNote=(!sup&&!allBands)?`${sourceLabel} · 全段参考`:`${sourceLabel}${externalBand108==='all'?' · 全分段':' · '+externalBand108+' 分段'}`;
  return `<tr data-external-chart="${esc(r.key)}" data-diff="${r.difficulty}">
   <td class="sample-song">${chartTitle}</td>
   <td class="sample-chart"><span class="stat-diff stat-diff-${r.difficulty}"><span class="sample-diff-full">${DIFF[r.difficulty]}</span><span class="sample-diff-short" aria-hidden="true">${['BAS','ADV','EXP','MAS','ULT'][r.difficulty]}</span> ${esc(r.level||'')}</span>${constVal!=null?`<small class="external-chart-constant109" title="日服定数">${constVal.toFixed(1)}</small>`:''}</td>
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
 wrap.onclick=event=>{
  const button=event.target.closest('[data-view-chart]');
  const chart=button&&view.snapshot.index.byId.get(button.dataset.viewChart);
  if(chart)detail(rowsForCharts([chart],effectiveScores(),preferences(),externalCatalog.meta.version,externalCatalog)[0]);
 };
 if(externalPageSize108==='all')continueCommunityRows(wrap,filtered,pageItems.length,rowMarkup);
 if($('#externalPrev108'))$('#externalPrev108').onclick=()=>{externalPage108--;renderExternalTable108();};
 if($('#externalNext108'))$('#externalNext108').onclick=()=>{externalPage108++;renderExternalTable108();};
 const sortSel=$('#externalSort108');if(sortSel&&sortSel.value!==externalSort108)sortSel.value=externalSort108;
 const dirBtn=$('#externalDirection108');if(dirBtn)dirBtn.textContent=externalSortDir108===1?'↑ 升序':'↓ 降序';
 $$('[data-external-sort]').forEach(b=>{b.onclick=()=>{const k=b.dataset.externalSort;if(externalSort108===k)externalSortDir108=-externalSortDir108;else{externalSort108=k;externalSortDir108=k==='title'?1:-1;}externalPage108=1;renderExternalTable108();};});
}

function exportExternalCommunity(){
 const {filtered,metricsOf}=externalRows108();
 if(!filtered.length)return;
 const metrics=[...LOCAL_SAMPLE_GRADES,['aj','AJ'],['fc','FC']];
 const header=['曲目ID','曲目','难度','等级','定数','分类','曲库','定数版本','数据来源','分段','玩家数','平均分','中位数',
  ...metrics.flatMap(([,label])=>[label+'累计人数',label+'累计达成率(%)'])];
 const records=filtered.map(r=>{
  const {players,avg,median,counts,sourceLabel}=metricsOf(r);
  const band=externalBand108==='all'?'全分段':(!r.sup?'全段参考':externalBand108==='17.7'?'17.7+':externalBand108);
  return [r.id,r.title,DIFF[r.difficulty],r.level,r.constant,r.genre,'日服',externalCatalog.meta.version,sourceLabel,band,players,
   avg==null?'':Math.round(avg),median==null?'':Math.round(median),
   ...metrics.flatMap(([id])=>[counts[id],sampleGradeRate(counts[id],players)?.toFixed(2)])];
 });
 downloadCommunityCsv(`external-${externalSource108}-${externalBand108}-jp-${externalCatalog.meta.version}.csv`,header,records);
}

function renderCommunityPage(){
 const root=$('#communityPage');if(!['chunirec','local','radar'].includes(communityMode))communityMode='chunirec';
 if(!$('#chunirecPanel'))root.innerHTML='<div class="section-title"><h2>统计数据</h2><button type="button" class="btn small" id="externalExport108" disabled>导出样本 CSV</button><button type="button" class="btn small" id="localSampleExport" disabled hidden>导出样本 CSV</button></div><div class="record-segments community-tabs" role="group" aria-label="统计数据来源"><button class="btn" data-community-mode="chunirec" aria-label="外部公开统计">外部数据</button><button class="btn" data-community-mode="local">站内统计</button></div><section id="chunirecPanel"></section><section id="localCommunityPanel"></section>';
 $('#externalExport108').hidden=communityMode!=='chunirec';
 $('#externalExport108').onclick=exportExternalCommunity;
 $('#localSampleExport').hidden=communityMode!=='local';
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
  return `<tr data-best-chart="${esc(r.id)}:${r.difficulty}"><td class="public-meta"><span class="community-cell-label">顺位</span><b class="community-value">#${r.rank}</b></td><td class="sample-song"><a href="https://db.chunirec.net/music/${encodeURIComponent(r.id)}" target="_blank" rel="noopener noreferrer"${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(r.title):''}>${esc(r.title)}</a></td><td class="public-meta"><span class="community-cell-label">难度</span><span class="stat-diff stat-diff-${r.difficulty}">${['BAS','ADV','EXP','MAS','ULT','WE'][r.difficulty]}</span></td><td class="public-meta"><span class="community-cell-label">等级</span><span class="community-value">${esc(r.level||'—')}</span></td><td class="public-meta"><span class="community-cell-label">定数</span><span class="community-value">${Number.isFinite(r.constant)?r.constant.toFixed(1):'—'}</span></td><td class="public-meta"><span class="community-cell-label">同段均分</span><b class="community-value">${r.avgScore.toLocaleString()}</b></td><td class="public-meta"><span class="community-cell-label">平均评级</span><b class="community-value">${esc(r.avgRank||'—')}</b></td><td class="public-meta"><span class="community-cell-label">单曲 Rating</span><b class="community-value">${Number(r.playRating||0).toFixed(2)}</b></td><td class="public-meta"><span class="community-cell-label">我的成绩</span><b class="community-value">${myScore!=null?myScore.toLocaleString():'—'}</b> ${diffHtml}</td></tr>`;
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
 <div class="table-scroll public-stat-scroll community-stat-scroll" tabindex="0" aria-label="chunirec 全谱面达成率"><table class="record-table public-stat-table community-responsive-table" aria-label="chunirec 公开谱面统计"><thead><tr><th><button data-stat-sort="title">曲目${sortLabel('title')}</button></th><th>难度</th><th>等级</th><th><button data-stat-sort="players">玩家数${sortLabel('players')}</button></th>${CHUNIREC_METRICS.map(([key,label])=>`<th><button data-stat-sort="${key}">${label}${sortLabel(key)}</button></th>`).join('')}</tr></thead><tbody>${all.slice((chunirecPage-1)*size,chunirecPage*size).map(r=>`<tr data-public-chart="${esc(r.id)}:${r.difficulty}"><td class="sample-song"><a href="https://db.chunirec.net/music/${encodeURIComponent(r.id)}" target="_blank" rel="noopener noreferrer"${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(r.title):''}>${esc(r.title)}</a></td><td class="public-meta"><span class="community-cell-label">难度</span><span class="stat-diff stat-diff-${r.difficulty}">${['BAS','ADV','EXP','MAS','ULT','WE'][r.difficulty]}</span></td><td class="public-meta"><span class="community-cell-label">等级</span><span class="community-value">${esc(r.level||'—')}</span></td><td class="public-meta"><span class="community-cell-label">样本人数</span><span class="community-value">${r.players.toLocaleString()}</span></td>${CHUNIREC_METRICS.map(([key,label])=>{const rate=chunirecRate(r,key),count=r.counts[key];return `<td class="public-rate" data-stat="${key}" title="${count.toLocaleString()} / ${r.players.toLocaleString()} 人"><span class="community-cell-label">${label}</span><b class="community-value">${rate==null?'—':rate.toFixed(2)+'%'}</b><small class="community-mobile-copy">${count.toLocaleString()} 人</small><span class="stat-rate-track stat-rate-${key}"><i style="width:${rate??0}%"></i></span></td>`}).join('')}</tr>`).join('')||'<tr><td class="community-empty" colspan="12">没有符合条件的谱面</td></tr>'}</tbody></table></div>`;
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

function showCommunity(){
 const d=communityData,root=$('#communityResult'),filterBox=$('#communityFilterBox');if(!root||!d)return;
 if(d.sampleCount<d.minimum){
  stopCommunityBatches(root);
  communityView112=null;root.sampleRows=null;
  $('#localSampleExport').disabled=true;
  if(filterBox){filterBox.replaceChildren();delete filterBox.dataset.ready;}
  root.innerHTML=`<div class="empty"><b>当前 ${d.sampleCount} 个站内样本</b>达到 ${d.minimum} 人后展示谱面分布。</div>`;
  return;
 }
 if(!localSampleCatalog||$('#localCommunityPanel').dataset.scope!==localCommunityScope())return;
 const baseRows=chartsForCatalog(localSampleCatalog);
 filterBox.hidden=false;
 if(communityView112?.data!==d||communityView112.baseRows!==baseRows){
  const samples=new Map(d.charts.map(c=>[c.id+':'+c.difficulty,c]));
  const fullCohort=[];
  for(const row of baseRows){
   const sample=samples.get(key(row));
   if(!sample)continue;
   const genre=row.genre||row.category||'';
   fullCohort.push({...row,genre,category:genre,sample,gradeTotals:localSampleGradeTotals(sample)});
  }
  const availLevels=[...new Set(fullCohort.map(r=>r.level).filter(Boolean))].sort((a,b)=>(parseFloat(b)+(b.includes('+')?.5:0))-(parseFloat(a)+(a.includes('+')?.5:0)));
  const availGenres=[...new Set(fullCohort.map(r=>r.genre).filter(Boolean))];
  communityView112={data:d,baseRows,fullCohort,availLevels,availGenres};
  if(!availLevels.includes(localSampleLevel))localSampleLevel='';
  if(!availGenres.includes(localSampleGenre))localSampleGenre='';
  delete filterBox.dataset.ready;
 }
 const {fullCohort,availLevels,availGenres}=communityView112;
 if(filterBox&&!filterBox.dataset.ready){
  filterBox.dataset.ready='1';
  filterBox.innerHTML=`
   <div class="external-frow108 local-frow">
   <label>难度<select id="localSampleDiff"><option value="all">全部难度</option><option value="0">BASIC</option><option value="1">ADVANCED</option><option value="2">EXPERT</option><option value="3">MASTER</option><option value="4">ULTIMA</option></select></label>
   <label>等级<select id="localSampleLevel"><option value="">全部等级</option>${availLevels.map(l=>`<option value="${esc(l)}">${esc(l)}</option>`).join('')}</select></label>
   <label>分类<select id="localSampleGenre"><option value="">全部分类</option>${availGenres.map(g=>`<option value="${esc(g)}">${esc(g)}</option>`).join('')}</select></label>
   </div>
   <div class="external-frow108 external-frow-tools108">
   <label class="external-search108">搜索<input id="localSampleSearch" type="search" placeholder="关键词" title="曲名 / 曲师 / 谱师 / 别名 / 拼音" autocomplete="off" value="${esc(localSampleSearch)}"></label>
   <label>每页条数<select id="localSamplePageSize"><option value="20">20/页</option><option value="25">25/页</option><option value="50">50/页</option><option value="100">100/页</option><option value="all">全部</option></select></label>
   <label class="external-sort-field108">排序<select id="localSampleSort86">${[['b30_count','B30采用率'],['average','平均分'],['played','已游玩样本'],...LOCAL_SAMPLE_RATE_SORTS,['aj','AJ以上'],['fc','FC以上'],['high','最高分'],['low','最低分'],['level','难度等级'],['title','曲名']].map(([id,label])=>`<option value="${id}"${localSampleSort===id?' selected':''}>${label.replace(' 达成率','率').replace('已游玩样本','游玩数')}</option>`).join('')}</select></label><button type="button" class="btn small external-dir108" id="localSampleDirection86" aria-label="切换样本排序方向">${localSampleSortDir===1?'↑ 升序':'↓ 降序'}</button>
   </div>`;
  $('#localSampleDiff').value=localSampleDiff;
  $('#localSampleLevel').value=localSampleLevel;
  $('#localSampleGenre').value=localSampleGenre;
  $('#localSamplePageSize').value=String(localSamplePageSize);
  $('#localSampleDiff').onchange=e=>{localSampleDiff=e.target.value;localSamplePage=1;showCommunity();};
  $('#localSampleLevel').onchange=e=>{localSampleLevel=e.target.value;localSamplePage=1;showCommunity();};
  $('#localSampleGenre').onchange=e=>{localSampleGenre=e.target.value;localSamplePage=1;showCommunity();};
  $('#localSamplePageSize').onchange=e=>{localSamplePageSize=e.target.value==='all'?'all':Number(e.target.value);localSamplePage=1;showCommunity();};
  let sTimer;
  $('#localSampleSearch').oninput=e=>{clearTimeout(sTimer);$('#localSampleExport').disabled=true;sTimer=setTimeout(()=>{localSampleSearch=e.target.value.trim().toLowerCase();localSamplePage=1;showCommunity();},150);};
  $('#localSampleExport').onclick=()=>exportLocalCommunity(communityView112.filtered);
 }
 const filterKey=JSON.stringify([localSampleDiff,localSampleLevel,localSampleGenre,localSampleSearch,localSampleSort,localSampleSortDir]);
 let filtered=communityView112.filtered;
 if(localSampleSearch||!filtered||communityView112.filterKey!==filterKey){
  filtered=fullCohort.filter(r=>{
   if(localSampleDiff!=='all'&&String(r.level_index)!==String(localSampleDiff))return false;
   if(localSampleLevel&&r.level!==localSampleLevel)return false;
   if(localSampleGenre&&r.genre!==localSampleGenre&&r.category!==localSampleGenre)return false;
   if(localSampleSearch){
    if(typeof searchMatch==='function'){
     if(!searchMatch(r,localSampleSearch))return false;
    }else{
     const q=localSampleSearch.toLowerCase(),t=String(r.title||'').toLowerCase();
     if(!t.includes(q))return false;
    }
   }
   return true;
  });
  const localCmp=(a,b)=>{
   if(localSampleSort.startsWith('rate_')){
    const grade=localSampleSort.slice(5);
    const ga=Number(a.gradeTotals[grade])||0,gb=Number(b.gradeTotals[grade])||0;
    const pa=Number(a.sample.played)||0,pb=Number(b.sample.played)||0;
    const diff=ga*pb-gb*pa;
    if(diff!==0)return diff*localSampleSortDir;
    if(ga!==gb)return (ga-gb)*localSampleSortDir;
    if(pa!==pb)return pb-pa;
    return (b.sample.average-a.sample.average);
   }
   if(localSampleSort==='title')return (a.title||'').localeCompare(b.title||'', 'zh-CN')*localSampleSortDir;
   if(localSampleSort==='level'){
    if(!Number.isFinite(a.constant)||!Number.isFinite(b.constant))return Number.isFinite(a.constant)?-1:Number.isFinite(b.constant)?1:0;
    return (a.constant-b.constant)*localSampleSortDir;
   }
   if(localSampleSort==='played')return (a.sample.played-b.sample.played)*localSampleSortDir;
   if(localSampleSort==='average')return (a.sample.average-b.sample.average)*localSampleSortDir;
   if(localSampleSort==='high')return (a.sample.high-b.sample.high)*localSampleSortDir;
   if(localSampleSort==='low')return (a.sample.low-b.sample.low)*localSampleSortDir;
   if(localSampleSort==='aj')return ((a.sample.aj_only+a.sample.ajc)-(b.sample.aj_only+b.sample.ajc))*localSampleSortDir;
   if(localSampleSort==='fc')return ((a.sample.fc_only+a.sample.aj_only+a.sample.ajc)-(b.sample.fc_only+b.sample.aj_only+b.sample.ajc))*localSampleSortDir;
   return ((a.sample.b30_count??-1)-(b.sample.b30_count??-1))*localSampleSortDir;
  };
  if(localSampleSearch&&typeof sortRowsWithSearch104==='function')sortRowsWithSearch104(filtered,localSampleSearch,localCmp);
  else filtered.sort(localCmp);
  communityView112.filtered=filtered;
  communityView112.filterKey=filterKey;
 }
 $('#localSampleExport').disabled=!filtered.length||filtered.some(r=>r.sample.b30_count==null);
 $('#localSampleSort86').value=localSampleSort;
 $('#localSampleDirection86').textContent=localSampleSortDir===1?'↑ 升序':'↓ 降序';
 const pageSize=localSamplePageSize==='all'?Math.max(1,filtered.length):localSamplePageSize;
 const totalPages=Math.max(1,Math.ceil(filtered.length/pageSize));
 if(localSamplePage>totalPages)localSamplePage=totalPages;
 if(localSamplePage<1)localSamplePage=1;
 if(root.sampleRows===filtered&&root.samplePage===localSamplePage&&root.sampleSize===localSamplePageSize&&root.querySelector('tbody'))return;
 stopCommunityBatches(root);
 const pageItems=localSamplePageSize==='all'?filtered.slice(0,COMMUNITY_BATCH_SIZE):filtered.slice((localSamplePage-1)*pageSize, localSamplePage*pageSize);
 const sortArrow=key=>localSampleSort===key?(localSampleSortDir===1?' ▲':' ▼'):'';
 const rowMarkup=r=>{
  const s=r.sample;
  const ajCnt=s.aj_only+s.ajc,fcCnt=s.fc_only+s.aj_only+s.ajc;
  const ajRate=sampleGradeRate(ajCnt,s.played),fcRate=sampleGradeRate(fcCnt,s.played);
  return `<tr data-sample-chart="${key(r)}" data-diff="${r.level_index}">
   <td class="sample-song"><button type="button" class="external-chart-detail" data-view-local-chart="${key(r)}"${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(r.title):''}>${esc(r.title)}</button></td>
   <td class="sample-chart"><span class="stat-diff stat-diff-${r.level_index}" aria-label="${DIFF[r.level_index]} ${esc(r.level)}"><span class="sample-diff-full">${DIFF[r.level_index]}</span><span class="sample-diff-short" aria-hidden="true">${['BAS','ADV','EXP','MAS','ULT'][r.level_index]}</span> ${esc(r.level)}</span>${Number.isFinite(r.constant)?`<small class="external-chart-constant109">${r.constant.toFixed(1)}</small>`:''}</td>
   <td class="sample-value" data-stat="played"><span class="community-cell-label">已游玩样本</span><span class="community-value">${s.played}/${d.sampleCount}</span></td>
   <td class="sample-value sample-avg126" data-stat="average"><span class="community-cell-label">平均分</span><b class="community-value is-has-avg126">${Math.round(s.average).toLocaleString()}</b></td>
   <td class="sample-value" data-stat="b30_count"><span class="community-cell-label">B30采用率</span><span class="community-value">${s.b30_count==null?'补算中':fixed(s.b30_count/d.sampleCount*100)+'%'}</span></td>
   <td class="sample-distribution"><div class="sample-rank-grid sample-cumulative-grades" data-grid-mode="9" aria-label="累计评级与点灯达成率">${LOCAL_SAMPLE_GRADES.map(([id,label])=>sampleGradeMarkup(label,r.gradeTotals[id],s.played)).join('')}${sampleGradeMarkup('AJ以上',ajCnt,s.played,'community-mobile-extra','aj')}${sampleGradeMarkup('FC以上',fcCnt,s.played,'community-mobile-extra','fc')}</div><div class="sample-ranks" aria-label="分档评级分布">${[[s.sssp,"#c496d5"],[s.sss,"#e0ce9b"],[s.ssp,"#d6ae57"],[s.ss,"#a9c6da"]].map(([n,c])=>`<i style="width:${s.played?n/s.played*100:0}%;background:${c}"></i>`).join('')}</div></td>
   <td class="sample-range"><span class="community-cell-label">最低～最高</span><span class="community-value">${s.low.toLocaleString()} ～ ${s.high.toLocaleString()}</span></td>
   <td class="sample-lamp-desktop"><b>${ajCnt.toLocaleString()}</b><small>${ajRate===null?'—':fixed(ajRate)+'%'}</small></td>
   <td class="sample-lamp-desktop"><b>${fcCnt.toLocaleString()}</b><small>${fcRate===null?'—':fixed(fcRate)+'%'}</small></td>
  </tr>`;
 };
 root.innerHTML=` <div class="table-scroll community-stat-scroll"><table class="record-table community-responsive-table community-local-table" aria-label="站内统计谱面统计"><thead><tr>
  <th><button class="stat-col-btn" data-sort-local="title">曲目${sortArrow('title')}</button></th>
  <th><button class="stat-col-btn" data-sort-local="level">难度等级${sortArrow('level')}</button></th>
  <th><button class="stat-col-btn" data-sort-local="played">已游玩样本${sortArrow('played')}</button></th>
  <th><button class="stat-col-btn" data-sort-local="average">平均分${sortArrow('average')}</button></th>
  <th><button class="stat-col-btn" data-sort-local="b30_count">B30采用率${sortArrow('b30_count')}</button></th>
  <th><span title="达到该评级及以上的人数 ÷ 该谱面的有效游玩样本数">评级达成率</span><div class="sample-grade-sorts">${LOCAL_SAMPLE_RATE_SORTS.map(([id,label])=>`<button type="button" class="stat-col-btn" data-sort-local="${id}" aria-label="按 ${label} 排序">${label.split(' ')[0]}${sortArrow(id)}</button>`).join('')}</div></th>
  <th><button class="stat-col-btn" data-sort-local="high">最低～最高${sortArrow('high')}</button></th>
  <th><button class="stat-col-btn" data-sort-local="aj">AJ以上${sortArrow('aj')}</button></th>
  <th><button class="stat-col-btn" data-sort-local="fc">FC以上${sortArrow('fc')}</button></th>
 </tr></thead><tbody>${pageItems.map(rowMarkup).join('')||'<tr><td class="community-empty" colspan="9">没有符合筛选条件的样本谱面</td></tr>'}</tbody></table></div>
 ${localSamplePageSize!=='all'&&totalPages>1?`<div class="local-sample-pagination"><button id="localSamplePrev" class="btn small" ${localSamplePage===1?'disabled':''}>上一页</button><span>第 ${localSamplePage} / ${totalPages} 页 · 共 ${filtered.length.toLocaleString()} 张谱面</span><button id="localSampleNext" class="btn small" ${localSamplePage===totalPages?'disabled':''}>下一页</button></div>`:''}`;
 root.sampleRows=filtered;root.samplePage=localSamplePage;root.sampleSize=localSamplePageSize;
 root.onclick=event=>{
  const button=event.target.closest('[data-view-local-chart]');
  if(!button)return;
  const row=communityView112?.fullCohort.find(chart=>key(chart)===button.dataset.viewLocalChart);
  if(row)detail(rowsForCharts([row],effectiveScores(),preferences(),localSampleCatalog.meta.version,localSampleCatalog)[0]);
 };
 if(localSamplePageSize==='all')continueCommunityRows(root,filtered,pageItems.length,rowMarkup);
 if($('#localSamplePrev'))$('#localSamplePrev').onclick=()=>{localSamplePage--;showCommunity();};
 if($('#localSampleNext'))$('#localSampleNext').onclick=()=>{localSamplePage++;showCommunity();};
 $('#localSampleSort86').onchange=e=>{localSampleSort=e.target.value;localSampleSortDir=localSampleSort==='title'?1:-1;localSamplePage=1;showCommunity();};
 $('#localSampleDirection86').onclick=()=>{localSampleSortDir=-localSampleSortDir;localSamplePage=1;showCommunity();};
 $$('[data-sort-local]').forEach(b=>{
  b.onclick=()=>{
   const k=b.dataset.sortLocal;
   if(localSampleSort===k)localSampleSortDir=-localSampleSortDir;
   else{localSampleSort=k;localSampleSortDir=k==='title'?1:-1;}
   localSamplePage=1;
   showCommunity();
  };
 });
}
function exportLocalCommunity(all){
 const headers=['曲目ID','曲目','难度','等级','定数','分类','已游玩样本','总样本数','平均分','最低分','最高分','B30采用数','B30采用率(%)','SSS+','SSS','SS+','SS','AJC','AJ','FC',...LOCAL_SAMPLE_GRADES.map(([,label])=>label+'累计达成率(%)')];
 const d=communityData;
 const rows=all.map(r=>{
  const s=r.sample;
  return [r.id,r.title,DIFF[r.level_index],r.level,r.constant??'',r.genre||r.category||'',s.played,d?.sampleCount||s.played,Math.round(s.average),s.low,s.high,s.b30_count,s.b30_count==null?'':(s.b30_count/d.sampleCount*100).toFixed(2),s.sssp,s.sss,s.ssp,s.ss,s.ajc,s.aj_only+s.ajc,s.fc_only+s.aj_only+s.ajc,...LOCAL_SAMPLE_GRADES.map(([id])=>sampleGradeRate(r.gradeTotals[id],s.played)?.toFixed(2)??'')];
 });
 downloadCommunityCsv('community-sample-stats.csv',headers,rows);
}
function downloadCommunityCsv(filename,headers,rows){
 const cell=v=>{let s=String(v??'');if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};
 const text='\ufeff'+[headers,...rows].map(row=>row.map(cell).join(',')).join('\r\n');
 const url=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');
 a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
