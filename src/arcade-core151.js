// DeepChuni v151 · Unified Arcade Hub Core, Command Format Guide, Song Autocomplete & Entry Points
(function(){
'use strict';

let sdvxinCache151=null,sdvxinTask151=null;
let chartleCache151=null,chartleTask151=null;
let chartleCropsCache151=null,chartleCropsTask151=null;
let songDirCache152={key:'',list:null};
let activeArcadeTab151='guess';
let activeCommandTab151='qq';
let chartViewerOrigin164=null;
let secondaryGuessLoad164={owner:'',promise:null};
const tabRenderers151={};

const DIFF_LABELS151=['BASIC','ADVANCED','EXPERT','MASTER','ULTIMA',"WORLD'S END"];
const DIFF_SHORT151=['BAS','ADV','EXP','MAS','ULT','WE'];
const CHART_VIEWER_DIFFS151=[2,3,4,5]; // Strictly EXP / MAS / ULT / WE only

function esc151(s){
 return typeof esc==='function'?esc(s):String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

const DAILY_TZ197='Asia/Shanghai';
const DAILY_EPOCH_MS197=Date.UTC(2026,11,3); // 2026-12-03 = #1
const DAILY_STORE_KEY197='chuni-daily197';

function shanghaiParts197(nowDate=new Date()){
 try{
  if('Temporal' in globalThis&&globalThis.Temporal?.Now?.zonedDateTimeISO){
   const zdt=globalThis.Temporal.Now.zonedDateTimeISO(DAILY_TZ197);
   const nextMid=zdt.add({days:1}).withPlainTime('00:00:00');
   return {
    dateKey:zdt.toPlainDate().toString(),
    msUntilMidnight:Math.max(1000,nextMid.epochMilliseconds-zdt.epochMilliseconds)
   };
  }
 }catch{}
 try{
  const fmt=new Intl.DateTimeFormat('en-CA',{
   timeZone:DAILY_TZ197,
   year:'numeric',month:'2-digit',day:'2-digit',
   hour:'2-digit',minute:'2-digit',second:'2-digit',
   hourCycle:'h23'
  });
  const parts=Object.fromEntries(fmt.formatToParts(nowDate).map(p=>[p.type,p.value]));
  const h=Number(parts.hour)||0,m=Number(parts.minute)||0,s=Number(parts.second)||0;
  const msLeft=Math.max(1000,(((23-h)*3600+(59-m)*60+(60-s))*1000)-nowDate.getMilliseconds());
  return {dateKey:`${parts.year}-${parts.month}-${parts.day}`,msUntilMidnight:msLeft};
 }catch{
  const shifted=new Date(nowDate.getTime()+8*3600000);
  const dateKey=shifted.toISOString().slice(0,10);
  const secs=shifted.getUTCHours()*3600+shifted.getUTCMinutes()*60+shifted.getUTCSeconds();
  return {dateKey,msUntilMidnight:Math.max(1000,(86400-secs)*1000)};
 }
}

function todayKeyUTC8(){
 return shanghaiParts197().dateKey;
}

function msUntilMidnightUTC8197(){
 return shanghaiParts197().msUntilMidnight;
}

function formatCountdown197(ms){
 const totalSec=Math.max(0,Math.floor(Number(ms||0)/1000));
 const hh=String(Math.floor(totalSec/3600)).padStart(2,'0');
 const mm=String(Math.floor((totalSec%3600)/60)).padStart(2,'0');
 const ss=String(totalSec%60).padStart(2,'0');
 return `${hh}:${mm}:${ss}`;
}

function dailyChallengeNumber197(dateKey=todayKeyUTC8()){
 const m=String(dateKey||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);
 if(!m)return 1;
 const utcMs=Date.UTC(Number(m[1]),Number(m[2])-1,Number(m[3]));
 const diff=Math.floor((utcMs-DAILY_EPOCH_MS197)/86400000)+1;
 return Math.max(1,diff);
}

function shiftDateKey197(dateKey,deltaDays){
 const m=String(dateKey||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);
 if(!m)return dateKey;
 const d=new Date(Date.UTC(Number(m[1]),Number(m[2])-1,Number(m[3])+deltaDays));
 return d.toISOString().slice(0,10);
}

function readDailyStore197(){
 try{
  const raw=JSON.parse(localStorage.getItem(DAILY_STORE_KEY197)||'{}');
  if(raw&&typeof raw==='object'&&raw.days&&typeof raw.days==='object')return raw;
 }catch{}
 return {days:{}};
}

function writeDailyStore197(store){
 try{
  const keys=Object.keys(store.days||{}).sort();
  if(keys.length>60){
   for(const oldKey of keys.slice(0,keys.length-60))delete store.days[oldKey];
  }
  localStorage.setItem(DAILY_STORE_KEY197,JSON.stringify(store));
 }catch{}
}

function hydrateLegacyDaily197(store,dateKey){
 const day=store.days[dateKey]||{};
 let changed=false;
 try{
  if(!day.wordle){
   const lw=JSON.parse(localStorage.getItem('chuni-wordle-daily-'+dateKey)||'null');
   if(lw&&lw.done){day.wordle={won:Boolean(lw.won),tries:Number(lw.tries||lw.guesses||8),max:8,grid:'',at:Number(lw.at||Date.now())};changed=true;}
  }
  if(!day.chartle){
   const lc=JSON.parse(localStorage.getItem('chuni-chartle-daily-'+dateKey)||'null');
   if(lc&&lc.done){day.chartle={won:Boolean(lc.won),tries:Number(lc.guesses||lc.stage||6),max:6,grid:'',at:Number(lc.at||Date.now())};changed=true;}
  }
  if(!day.lens){
   const ll=JSON.parse(localStorage.getItem('chuni-lens-daily-'+dateKey)||'null');
   if(ll&&ll.done){day.lens={won:Boolean(ll.won),tries:Number(ll.tries||ll.guesses||6),max:6,grid:'',at:Number(ll.at||Date.now())};changed=true;}
  }
 }catch{}
 if(changed){store.days[dateKey]=day;writeDailyStore197(store);}
 return day;
}

function recordDailyResult197(kind,dateKey,entry){
 if(!['wordle','chartle','lens'].includes(kind)||!dateKey)return;
 const store=readDailyStore197();
 const day=hydrateLegacyDaily197(store,dateKey);
 if(day[kind]&&day[kind].done&&day[kind].grid)return; // keep first official attempt
 day[kind]={
  done:true,
  won:Boolean(entry?.won),
  tries:Number(entry?.tries||0),
  max:Number(entry?.max||(kind==='wordle'?8:6)),
  grid:String(entry?.grid||''),
  at:Date.now()
 };
 store.days[dateKey]=day;
 writeDailyStore197(store);
 try{window.dispatchEvent(new CustomEvent('deepchuni:daily-updated',{detail:{kind,dateKey}}));}catch{}
 if(typeof window.recordAnnualGame238==='function'){
  window.recordAnnualGame238({kind,mode:'daily',won:Boolean(entry?.won),dateKey});
 }
}

function getDailyState197(dateKey=todayKeyUTC8()){
 const store=readDailyStore197();
 const day=hydrateLegacyDaily197(store,dateKey);
 const wordle=day.wordle||null,chartle=day.chartle||null,lens=day.lens||null;
 const list=[wordle,chartle,lens].filter(Boolean);
 const doneCount=list.length;
 const wonCount=list.filter(x=>x.won).length;
 let streak=0,tripleStreak=0;
 // Count active streak ending today (or yesterday if today hasn't been played yet)
 const hasAnyToday=doneCount>0;
 const startOffset=hasAnyToday?0:-1;
 for(let i=startOffset;i>-60;i--){
  const k=shiftDateKey197(dateKey,i);
  const d=store.days[k];
  const anyWon=Boolean(d&&(d.wordle?.won||d.chartle?.won||d.lens?.won));
  if(anyWon)streak++;
  else break;
 }
 for(let i=startOffset;i>-60;i--){
  const k=shiftDateKey197(dateKey,i);
  const d=store.days[k];
  const allWon=Boolean(d&&d.wordle?.won&&d.chartle?.won&&d.lens?.won);
  if(allWon)tripleStreak++;
  else break;
 }
 const recent7=[];
 for(let i=-6;i<=0;i++){
  const k=shiftDateKey197(dateKey,i);
  const d=store.days[k]||{};
  const dc=[d.wordle,d.chartle,d.lens].filter(Boolean).length;
  const wc=[d.wordle,d.chartle,d.lens].filter(x=>x?.won).length;
  recent7.push({dateKey:k,shortLabel:k.slice(5),doneCount:dc,wonCount:wc,allWon:wc===3,isToday:i===0});
 }
 return {dateKey,number:dailyChallengeNumber197(dateKey),wordle,chartle,lens,doneCount,wonCount,streak,tripleStreak,recent7};
}

function buildDailyShareText197(kind='all',dateKey=todayKeyUTC8()){
 const st=getDailyState197(dateKey);
 const num=st.number;
 const origin=typeof location==='object'&&location.origin&&!location.origin.startsWith('file')?location.origin:'https://deepchuni.xyz';
 if(kind==='wordle'&&st.wordle){
  const scoreTxt=st.wordle.won?`${st.wordle.tries}/${st.wordle.max} ✦`:`X/${st.wordle.max}`;
  return [
   `DeepChuni 每日挑战 #${num} · Wordle (${dateKey})`,
   scoreTxt,
   st.wordle.grid||'🟩🟩🟩🟩🟩🟩🟩',
   `${origin}/?daily=wordle`
  ].filter(Boolean).join('\n');
 }
 if(kind==='chartle'&&st.chartle){
  const scoreTxt=st.chartle.won?`${st.chartle.tries}/${st.chartle.max} ✦`:`X/${st.chartle.max}`;
  return [
   `DeepChuni 每日挑战 #${num} · 看谱猜歌 (${dateKey})`,
   scoreTxt,
   st.chartle.grid||'🟩🟩🟩🟩',
   `${origin}/?daily=chartle`
  ].filter(Boolean).join('\n');
 }
 if(kind==='lens'&&st.lens){
  const scoreTxt=st.lens.won?`${st.lens.tries}/${st.lens.max} ✦`:`X/${st.lens.max}`;
  return [
   `DeepChuni 每日挑战 #${num} · 曲绘显微镜 (${dateKey})`,
   scoreTxt,
   st.lens.grid||'🟩',
   `${origin}/?daily=lens`
  ].filter(Boolean).join('\n');
 }
 const fmtLine=(emoji,label,rec)=>rec?`${emoji} ${label}: ${rec.won?`${rec.tries}/${rec.max} ✦`:`X/${rec.max}`}`:`${emoji} ${label}: 待挑战`;
 return [
  `DeepChuni 每日三联 #${num} (${dateKey}) · ${st.wonCount}/3 通关`,
  fmtLine('📝','Wordle',st.wordle),
  fmtLine('🎼','看谱猜歌',st.chartle),
  fmtLine('🎨','曲绘显微镜',st.lens),
  st.streak>0?`🔥 连续打卡 ${st.streak} 天 · ${origin}/?daily=1`:`${origin}/?daily=1`
 ].join('\n');
}

function legacyCopy197(value){
 const prevFocus=document.activeElement;
 const ta=document.createElement('textarea');
 ta.value=value;
 ta.setAttribute('readonly','');
 ta.style.cssText='position:fixed;inset-block-start:0;width:1px;height:1px;opacity:0;pointer-events:none';
 document.body.append(ta);
 ta.select();
 try{
  return Boolean(document.execCommand('copy'));
 }catch{
  return false;
 }finally{
  ta.remove();
  try{prevFocus?.focus?.({preventScroll:true});}catch{}
 }
}

const copyFeedbackTimers197=new WeakMap();
const copyFeedbackCount197=new WeakMap();

async function performCopyButton197(trigger,target){
 const text=target?(target.value??target.textContent??''):'';
 const value=String(text).trim();
 if(!value)return;
 let ok=false;
 try{
  if(navigator.clipboard?.writeText){
   await navigator.clipboard.writeText(value);
   ok=true;
  }else{
   ok=legacyCopy197(value);
  }
 }catch{
  ok=legacyCopy197(value);
 }
 const wrap=trigger?.closest?.('.copy-wrap197');
 const status=wrap?.querySelector?.('.copy-status197');
 if(status){
  const prevTimer=copyFeedbackTimers197.get(status);
  if(prevTimer)clearTimeout(prevTimer);
  const n=(copyFeedbackCount197.get(status)||0)+1;
  copyFeedbackCount197.set(status,n);
  const suffix=n%2===0?'\u00A0':'';
  status.textContent=(ok?'已复制无剧透战绩':'复制失败，请手动复制')+suffix;
  status.classList.toggle('is-error',!ok);
  status.classList.add('is-visible');
  copyFeedbackTimers197.set(status,setTimeout(()=>{status.classList.remove('is-visible');status.textContent='';},2400));
 }else if(typeof toast==='function'){
  toast(ok?'已复制无剧透战绩':'复制失败，请手动复制');
 }
}

function installCopyButtonDelegation197(){
 if(typeof document==='undefined'||document.documentElement.dataset.copyDelegation197)return;
 document.documentElement.dataset.copyDelegation197='1';
 if('CommandEvent' in window){
  document.addEventListener('command',e=>{
   if(e.command!=='--copy')return;
   const src=e.source;
   const target=e.target;
   if(src&&target)performCopyButton197(src,target);
  },true);
 }else{
  document.addEventListener('click',e=>{
   const btn=e.target?.closest?.('button[command="--copy"][commandfor]');
   if(!btn)return;
   const target=document.getElementById(btn.getAttribute('commandfor')||'');
   if(target)performCopyButton197(btn,target);
  });
 }
}

function renderCopyButton197(targetId,label='复制无剧透战绩',extraCls='gold'){
 return `<span class="copy-wrap197"><button type="button" class="btn small ${extraCls} copy-btn197" command="--copy" commandfor="${esc151(targetId)}">${esc151(label)}</button><span class="copy-status197" role="status" aria-live="polite"></span></span>`;
}

function hashSeed151(str){
 let h=2166136261>>>0;
 const s=String(str||'');
 for(let i=0;i<s.length;i++){
  h^=s.charCodeAt(i);
  h=Math.imul(h,16777619)>>>0;
 }
 return h>>>0;
}

function mulberry32_151(seed){
 let a=seed>>>0;
 return function(){
  a|=0;a=(a+0x6D2B79F5)|0;
  let t=Math.imul(a^(a>>>15),1|a);
  t=(t+Math.imul(t^(t>>>7),61|t))^t;
  return ((t^(t>>>14))>>>0)/4294967296;
 };
}

function encodeChartleToken151(folder,sid,diffKey){
 const raw=JSON.stringify({f:String(folder),i:String(sid),d:String(diffKey)});
 const mask='DC151CHARTLE';
 let xored='';
 for(let i=0;i<raw.length;i++)xored+=String.fromCharCode(raw.charCodeAt(i)^mask.charCodeAt(i%mask.length));
 return btoa(xored).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}

async function loadSdvxInIndex151(){
 if(sdvxinCache151)return sdvxinCache151;
 if(!sdvxinTask151){
  const rev=(typeof CLIENT_ASSET_REVS141==='object'&&CLIENT_ASSET_REVS141?.sdvxin)||'151';
  const url='/asset/sdvxin-charts151?v='+encodeURIComponent(rev);
  sdvxinTask151=(typeof api==='function'?api(url):fetch(url).then(r=>r.json())).then(data=>{
   sdvxinCache151=data||{bySong:{},weBySong:{},weList:[]};
   return sdvxinCache151;
  }).catch(err=>{sdvxinTask151=null;throw err;});
 }
 return sdvxinTask151;
}

async function loadChartleSlices151(){
 if(chartleCache151)return chartleCache151;
 if(!chartleTask151){
  const rev=(typeof CLIENT_ASSET_REVS141==='object'&&CLIENT_ASSET_REVS141?.chartle)||'151';
  const url='/asset/chartle-slices151?v='+encodeURIComponent(rev);
  chartleTask151=(typeof api==='function'?api(url):fetch(url).then(r=>r.json())).then(data=>{
   chartleCache151=data||{slices:[]};
   return chartleCache151;
  }).catch(err=>{chartleTask151=null;throw err;});
 }
 return chartleTask151;
}

async function loadChartleCrops151(){
 if(chartleCropsCache151)return chartleCropsCache151;
 if(!chartleCropsTask151){
  const rev=(typeof CLIENT_ASSET_REVS141==='object'&&CLIENT_ASSET_REVS141?.chartleCrops)||'152';
  const url='/asset/chartle-crops151?v='+encodeURIComponent(rev);
  chartleCropsTask151=(typeof api==='function'?api(url):fetch(url).then(r=>r.json())).then(data=>{
   chartleCropsCache151=data||{charts:{}};
   return chartleCropsCache151;
  }).catch(()=>{chartleCropsTask151=null;return {charts:{}};});
 }
 return chartleCropsTask151;
}

function copyText151(text,msg='已复制到剪贴板'){
 const value=String(text||'');
 if(!value)return Promise.resolve(false);
 if(navigator.clipboard?.writeText){
  return navigator.clipboard.writeText(value).then(()=>{if(typeof toast==='function')toast(msg);return true;}).catch(()=>fallbackCopy151(value,msg));
 }
 return Promise.resolve(fallbackCopy151(value,msg));
}

function fallbackCopy151(value,msg){
 try{
  const ta=document.createElement('textarea');
  ta.value=value;ta.style.cssText='position:fixed;left:-9999px;top:0;opacity:0';
  document.body.append(ta);ta.select();document.execCommand('copy');ta.remove();
  if(typeof toast==='function')toast(msg);
  return true;
 }catch{
  if(typeof toast==='function')toast('复制失败，请手动选中复制');
  return false;
 }
}

function downloadCanvasPng151(canvas,filename){
 if(!canvas)return;
 const name=String(filename||'DeepChuni_export.png');
 try{
  if(typeof isWeChatOrQQBrowser127==='function'&&isWeChatOrQQBrowser127()&&typeof openWeChatLongPressOverlay127==='function'){
   openWeChatLongPressOverlay127(canvas.toDataURL('image/png'),name);
   return;
  }
  canvas.toBlob(blob=>{
   if(!blob){if(typeof toast==='function')toast('图片生成失败');return;}
   const url=URL.createObjectURL(blob);
   const a=document.createElement('a');
   a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
   setTimeout(()=>URL.revokeObjectURL(url),4000);
   if(typeof toast==='function')toast('已导出图片：'+name);
  },'image/png');
 }catch{
  if(typeof toast==='function')toast('图片导出受限，请右键画布保存');
 }
}

// Resolve player's real stored best score for any songId:diff across ALL active/stored sources
// (fixes MATE / JP-only songs showing "未游玩" when active catalog is CN or score lives in a MATE JSON source!)
function resolvePlayerChartScore164(songId,diff){
 const sid=Number(songId),di=Number(diff);
 if(!Number.isInteger(sid)||!Number.isInteger(di))return null;
 const lampRank=l=>({alljusticecritical:3,alljustice:2,fullcombo:1}[l]||0);
 let best=null;
 const consider=(rec,sourceName='')=>{
  if(!rec)return;
  const rid=Number(rec.id??rec.song_id);
  const rdi=Number(rec.level_index??rec.difficulty);
  if(rid!==sid||rdi!==di)return;
  const sc=Number.isInteger(rec.score)?rec.score:(typeof rec.score==='number'&&Number.isFinite(rec.score)?Math.round(rec.score):null);
  const played=rec.played===true||sc!==null;
  if(!played)return;
  const lamp=sc===1010000?'alljusticecritical':(rec.full_combo||null);
  if(!best||(sc??-1)>(best.score??-1)||((sc??-1)===(best.score??-1)&&lampRank(lamp)>lampRank(best.full_combo))){
   best={
    id:sid,
    level_index:di,
    score:sc,
    played:true,
    full_combo:lamp,
    rank:rec.rank||(sc!=null&&typeof RANKS!=='undefined'?(RANKS.find(x=>sc>=x[1])?.[2]||''):''),
    rating:rec.rating??null,
    op:rec.op??null,
    maxOp:rec.maxOp??null,
    sourceName:sourceName||rec.mergedSourceName||''
   };
  }
 };
 try{
  if(typeof analysisRows==='function'){
   for(const r of (analysisRows()||[]))if(Number(r.id)===sid&&Number(r.level_index)===di)consider(r);
  }
 }catch{}
 if(typeof rows!=='undefined'&&Array.isArray(rows)){
  for(const r of rows)if(Number(r.id)===sid&&Number(r.level_index)===di)consider(r);
 }
 try{
  if(typeof effectiveScores==='function'){
   for(const r of (effectiveScores()||[]))consider(r);
  }
 }catch{}
 if(typeof current==='object'&&Array.isArray(current?.scores)){
  for(const r of current.scores)consider(r);
 }
 if(typeof manualScores!=='undefined'&&Array.isArray(manualScores)){
  for(const r of manualScores)consider(r,'手动录入');
 }
 if(typeof secondarySources105!=='undefined'&&secondarySources105 instanceof Map){
  for(const [,srcObj] of secondarySources105){
   if(!Array.isArray(srcObj?.scores))continue;
   const ov=srcObj.scoreOverrides||{};
   const arr=typeof applyScoreOverrides==='function'?applyScoreOverrides(srcObj.scores,ov):srcObj.scores;
   for(const r of arr)consider(r,srcObj.meta?.provider||srcObj.player?.name||'');
  }
 }
 return best;
}

async function ensureAllCloudScoresForGuess164(){
 if(typeof siteUser==='undefined'||!siteUser||typeof cloudSources==='undefined'||!Array.isArray(cloudSources)||cloudSources.length<2)return false;
 if(typeof secondarySources105==='undefined'||!(secondarySources105 instanceof Map))return false;
 const owner=String(siteUser.id||'');
 const activeId=String(current?.sourceId||'');
 const missing=cloudSources.filter(s=>String(s.id)!==activeId&&!secondarySources105.has(String(s.id)));
 if(!missing.length)return false;
 if(secondaryGuessLoad164.owner===owner&&secondaryGuessLoad164.promise)return secondaryGuessLoad164.promise;
 const task=(async()=>{
  let loadedAny=false;
  await Promise.all(missing.map(async s=>{
   try{
    const data=await api('/api/sources/'+encodeURIComponent(s.id));
    if(data&&Array.isArray(data.scores)){
     secondarySources105.set(String(s.id),{...data,sourceId:s.id,sourceTag:s.sourceTag||data.sourceTag||'cn_arcade'});
     loadedAny=true;
    }
   }catch{}
  }));
  if(loadedAny)songDirCache152={key:'',list:null};
  return loadedAny;
 })();
 secondaryGuessLoad164={owner,promise:task};
 try{return await task;}finally{if(secondaryGuessLoad164.promise===task)secondaryGuessLoad164.promise=null;}
}

// Build rich song directory combining active rows, catalog metadata & all stored player scores (memoized for zero UI lag!)
function getSongDirectory151(){
 const sourceCat=(typeof queryCatalog==='object'&&queryCatalog?.songs?.length?queryCatalog:null)||(typeof catalog==='object'&&catalog?.songs?.length?catalog:null)||(typeof baseCatalog==='object'&&baseCatalog?.songs?.length?baseCatalog:null);
 const rowList=Array.isArray(rows)?rows:[];
 const effLen=(typeof current==='object'&&Array.isArray(current?.scores))?current.scores.length:0;
 const secSize=(typeof secondarySources105!=='undefined'&&secondarySources105 instanceof Map)?secondarySources105.size:0;
 const manLen=(typeof manualScores!=='undefined'&&Array.isArray(manualScores))?manualScores.length:0;
 const aVer=typeof aliasVersion173==='number'?aliasVersion173:0;
 const aSize=typeof aliasIndex!=='undefined'&&aliasIndex instanceof Map?aliasIndex.size:0;
 const cacheKey=`${sourceCat?.songs?.length||0}|${sourceCat?.meta?.version||''}|${rowList.length}|${typeof current==='object'&&current?current.key:''}|${current?.scoreRevision||0}|${effLen}|${secSize}|${manLen}|${typeof constantVersion!=='undefined'?constantVersion:''}|${typeof libraryRegion!=='undefined'?libraryRegion:''}|${aVer}|${aSize}`;
 if(songDirCache152&&songDirCache152.list&&songDirCache152.key===cacheKey&&songDirCache152.catRef===sourceCat&&songDirCache152.rowsRef===rowList){
  return songDirCache152.list;
 }
 const rowByChart=new Map();
 for(const r of rowList)rowByChart.set(`${r.id}:${r.level_index}`,r);
 try{
  if(typeof analysisRows==='function'){
   for(const r of (analysisRows()||[])){
    const k=`${r.id}:${r.level_index}`;
    const prev=rowByChart.get(k);
    if(!prev||(r.played&&!prev.played)||((r.score??-1)>(prev.score??-1)))rowByChart.set(k,r);
   }
  }
 }catch{}
 const rawScoreMap=new Map();
 const putRaw=rec=>{
  if(!rec)return;
  const rid=Number(rec.id??rec.song_id),rdi=Number(rec.level_index??rec.difficulty);
  if(!Number.isInteger(rid)||!Number.isInteger(rdi))return;
  const sc=Number.isInteger(rec.score)?rec.score:(typeof rec.score==='number'&&Number.isFinite(rec.score)?Math.round(rec.score):null);
  if(sc===null&&rec.played!==true)return;
  const k=`${rid}:${rdi}`,prev=rawScoreMap.get(k);
  const lamp=sc===1010000?'alljusticecritical':(rec.full_combo||null);
  if(!prev||(sc??-1)>(prev.score??-1))rawScoreMap.set(k,{score:sc,played:true,full_combo:lamp,rank:rec.rank||''});
 };
 try{if(typeof effectiveScores==='function')for(const r of (effectiveScores()||[]))putRaw(r);}catch{}
 if(typeof current==='object'&&Array.isArray(current?.scores))for(const r of current.scores)putRaw(r);
 if(typeof manualScores!=='undefined'&&Array.isArray(manualScores))for(const r of manualScores)putRaw(r);
 if(typeof secondarySources105!=='undefined'&&secondarySources105 instanceof Map){
  for(const [,srcObj] of secondarySources105){
   if(!Array.isArray(srcObj?.scores))continue;
   const arr=typeof applyScoreOverrides==='function'?applyScoreOverrides(srcObj.scores,srcObj.scoreOverrides||{}):srcObj.scores;
   for(const r of arr)putRaw(r);
  }
 }
 const verTitleMap=new Map((sourceCat?.versions||[]).map(v=>[Number(v.version),typeof versionLabel==='function'?versionLabel(v):String(v.title||v.version)]));
 const songs=[];
 const seen=new Set();
 for(const s of (sourceCat?.songs||[])){
  if(s.disabled)continue;
  const sid=Number(s.id);
  if(seen.has(sid))continue;
  seen.add(sid);
  const diffs={};
  for(const d of (s.difficulties||[])){
   const di=Number(d.difficulty);
   if(di<0||di>5)continue;
   const ck=`${sid}:${di}`;
   const liveRow=rowByChart.get(ck);
   const rawSc=rawScoreMap.get(ck);
   const bestScore=Number.isInteger(liveRow?.score)&&Number.isInteger(rawSc?.score)
    ?Math.max(liveRow.score,rawSc.score)
    :(liveRow?.score??rawSc?.score??null);
   const bestPlayed=Boolean(liveRow?.played||rawSc?.played||bestScore!==null);
   const bestLamp=bestScore===1010000?'alljusticecritical':(liveRow?.full_combo||rawSc?.full_combo||null);
   const notesTotal=typeof d.notes==='number'?d.notes:(d.notes?.total??liveRow?.notes?.total??(typeof liveRow?.notes==='number'?liveRow.notes:null));
   diffs[di]={
    difficulty:di,
    level:String(d.level||liveRow?.level||''),
    constant:Number.isFinite(d.level_value)?d.level_value:(Number.isFinite(liveRow?.constant)?liveRow.constant:null),
    notes:d.notes||liveRow?.notes||null,
    notesTotal:Number.isFinite(Number(notesTotal))?Number(notesTotal):null,
    note_designer:String(d.note_designer||liveRow?.note_designer||'').trim(),
    version:Number(d.version||s.version||0),
    score:bestScore,
    played:bestPlayed,
    full_combo:bestLamp,
    rank:liveRow?.rank||rawSc?.rank||'',
    rating:liveRow?.rating??null,
    op:liveRow?.op??null,
    maxOp:liveRow?.maxOp??null,
    row:liveRow||(bestPlayed?{id:sid,title:s.title,level_index:di,score:bestScore,played:true,full_combo:bestLamp}:null)
   };
  }
  const mas=diffs[3]||diffs[4]||diffs[2]||null;
  const aliases=typeof aliasIndex!=='undefined'&&aliasIndex instanceof Map?(aliasIndex.get(sid)||[]):[];
  const py=typeof pinyinData==='object'&&pinyinData?(pinyinData[sid]||[]):[];
  const verNum=Number(s.version||0);
  songs.push({
   id:sid,
   title:String(s.title||''),
   artist:String(s.artist||''),
   genre:String(s.genre||''),
   genreLabel:typeof genreDisplayLabel108==='function'?genreDisplayLabel108(s.genre):String(s.genre||''),
   bpm:Number(s.bpm)||0,
   version:verNum,
   versionName:verTitleMap.get(verNum)||String(verNum||''),
   deleted:Boolean(s.deleted),
   hasUlt:Boolean(diffs[4]),
   hasWe:Boolean(diffs[5]),
   diffs,
   mas,
   masConst:mas?.constant??null,
   masLevel:mas?.level||'',
   masNotes:mas?.notesTotal??null,
   masDesigner:mas?.note_designer||'',
   aliases,
   pinyin:py,
   jacket:sid
  });
 }
 songDirCache152={key:cacheKey,catRef:sourceCat,rowsRef:rowList,list:songs};
 return songs;
}

function scoreSongQuery151(song,rawQuery){
 const raw=String(rawQuery||'').trim();
 if(!raw)return 0;
 const normFn=typeof searchNorm173==='function'?searchNorm173:(typeof normalizedAliasText==='function'?normalizedAliasText:v=>String(v||'').toLowerCase().replace(/\s+/g,''));
 const norm=normFn(raw);
 if(!norm)return 0;
 if(String(song.id)===raw)return 1000;
 if(!song._sNorm173){
  const tNorm=normFn(song.title);
  const aNorm=normFn(song.artist+' '+song.masDesigner);
  const aliasNorms=(song.aliases||[]).map(a=>normFn(a)).filter(Boolean);
  const pyNorms=(song.pinyin||[]).map(p=>normFn(p)).filter(Boolean);
  const hay=[tNorm,aNorm,...aliasNorms,...pyNorms].join(' ');
  song._sNorm173={tNorm,aNorm,aliasNorms,pyNorms,hay};
 }
 const {tNorm,aNorm,aliasNorms,pyNorms,hay}=song._sNorm173;
 let best=0;
 if(tNorm===norm)best=950;
 else if(tNorm.startsWith(norm))best=Math.max(best,830);
 else if(tNorm.includes(norm))best=Math.max(best,710);
 for(const an of aliasNorms){
  if(an===norm){best=Math.max(best,920);break;}
  if(an.startsWith(norm))best=Math.max(best,790);
  else if(an.includes(norm))best=Math.max(best,660);
 }
 for(const pn of pyNorms){
  if(pn===norm){best=Math.max(best,750);break;}
  if(pn.startsWith(norm))best=Math.max(best,620);
  else if(pn.includes(norm))best=Math.max(best,520);
 }
 if(best<430&&aNorm.includes(norm))best=430;
 if(best<480){
  const tokens=typeof searchTokens173==='function'?searchTokens173(raw):[norm];
  if(tokens.length>1&&tokens.every(tok=>hay.includes(tok)))best=Math.max(best,480);
 }
 if(!best&&typeof searchMatch==='function'&&song.mas?.row&&searchMatch(song.mas.row,raw))best=380;
 return best;
}

function searchSongs151(query,pool=null,limit=18){
 const list=Array.isArray(pool)?pool:getSongDirectory151();
 const raw=String(query||'').trim();
 if(!raw)return list.slice(0,limit);
 const hits=[];
 for(const s of list){
  const sc=scoreSongQuery151(s,raw);
  if(sc>0)hits.push({s,sc});
 }
 hits.sort((a,b)=>b.sc-a.sc||(b.s.masConst??-1)-(a.s.masConst??-1)||a.s.title.localeCompare(b.s.title,'ja'));
 return hits.slice(0,limit).map(x=>x.s);
}

// Unified Song Autocomplete Widget (shared across DeepChartle, ChuniWordle, Jacket Lens, Chart Viewer, Tier List & Bingo)
function createSongAutocomplete151(inputEl,listEl,opts={}){
 if(!inputEl||!listEl)return {destroy(){}};
 const getPool=typeof opts.getPool==='function'?opts.getPool:()=>getSongDirectory151();
 const onPick=typeof opts.onPick==='function'?opts.onPick:()=>{};
 const excludeIds=typeof opts.getExcludeIds==='function'?opts.getExcludeIds:()=>new Set();
 const maxItems=opts.maxItems||12;
 let matches=[],focusIdx=-1,timer=0;

 const close=()=>{listEl.innerHTML='';listEl.hidden=true;focusIdx=-1;};
 const renderList=()=>{
  const q=inputEl.value.trim();
  if(!q){close();return;}
  const excl=excludeIds();
  const pool=getPool().filter(s=>!excl.has(s.id));
  matches=searchSongs151(q,pool,maxItems);
  focusIdx=matches.length?0:-1;
  if(!matches.length){
   listEl.innerHTML='<div class="ac151-empty">未找到匹配曲目（支持曲名、别名、拼音、曲师与 ID）</div>';
   listEl.hidden=false;
   return;
  }
  listEl.innerHTML=matches.map((s,idx)=>{
   const diffTxt=s.masConst!=null?`MAS ${s.masLevel} (${s.masConst.toFixed(1)})`:(s.masLevel||'');
   const chipAlias=typeof bestMatchedAlias173==='function'?bestMatchedAlias173(s.aliases,q,s.pinyin):(s.aliases?.[0]||'');
   return `<button type="button" class="ac151-item${idx===0?' is-focus':''}" data-ac-idx="${idx}" role="option">
    <img class="ac151-jacket" src="/jacket/${Number(s.jacket||s.id)}?v=90" width="38" height="38" loading="lazy" decoding="async" alt="">
    <span class="ac151-copy"><b>${esc151(s.title)}</b><small>${esc151(s.artist||'')}${diffTxt?' · '+esc151(diffTxt):''}</small></span>
    ${chipAlias?`<em class="ac151-alias">${esc151(chipAlias)}</em>`:''}
   </button>`;
  }).join('');
  listEl.hidden=false;
  listEl.querySelectorAll('[data-ac-idx]').forEach(btn=>{
   btn.onmousedown=e=>{e.preventDefault();pick(Number(btn.dataset.acIdx));};
   btn.onclick=e=>{e.preventDefault();pick(Number(btn.dataset.acIdx));};
  });
 };
 const updateFocus=()=>{
  listEl.querySelectorAll('[data-ac-idx]').forEach((el,i)=>{
   el.classList.toggle('is-focus',i===focusIdx);
   if(i===focusIdx)el.scrollIntoView({block:'nearest'});
  });
 };
 const pick=idx=>{
  const item=matches[idx];
  if(!item)return;
  close();
  if(opts.clearOnPick!==false)inputEl.value='';
  else inputEl.value=item.title;
  onPick(item);
 };
 const onInput=()=>{clearTimeout(timer);timer=setTimeout(renderList,40);};
 const onKeyDown=e=>{
  if(listEl.hidden||!matches.length)return;
  if(e.key==='ArrowDown'){e.preventDefault();focusIdx=(focusIdx+1)%matches.length;updateFocus();}
  else if(e.key==='ArrowUp'){e.preventDefault();focusIdx=(focusIdx-1+matches.length)%matches.length;updateFocus();}
  else if(e.key==='Enter'){e.preventDefault();pick(focusIdx>=0?focusIdx:0);}
  else if(e.key==='Escape'){e.stopPropagation();close();}
 };
 const onDocClick=e=>{if(!inputEl.contains(e.target)&&!listEl.contains(e.target))close();};
 inputEl.addEventListener('input',onInput);
 inputEl.addEventListener('focus',()=>{if(inputEl.value.trim())renderList();});
 inputEl.addEventListener('keydown',onKeyDown);
 document.addEventListener('click',onDocClick);
 return {
  close,
  destroy(){
   inputEl.removeEventListener('input',onInput);
   inputEl.removeEventListener('keydown',onKeyDown);
   document.removeEventListener('click',onDocClick);
  }
 };
}

// ============================================================================
// COMMAND FORMAT GUIDE DIALOG (#commandGuideDialog151)
// ============================================================================
const QQ_CMD_GROUPS151=[
 {
  title:'公开查谱与排行（无需绑定）',
  items:[
   {short:'ds 14+',full:'定数表 14+',desc:'指定等级完整定数长图，可加版本/曲库后缀',demos:['ds 14+','ds 14+ 2026','ds 13 jp pl']},
   {short:'ds 14.8',full:'定数查歌 14.8',desc:'输入小数自动按细定数查歌',demos:['ds 14.8','ds 15.2 jp mate']},
   {short:'cg 外神 / cg 外神 mas',full:'查歌 外神 / 查歌 外神 MAS',desc:'不带难度回高颜值总览图，带 EXP/MAS/ULT/WE 直出高清谱面',demos:['cg Daphnis','cg 外神 mas','歌 2339 ult']},
   {short:'sj 14 mas',full:'随机 14 MAS',desc:'按等级与难度随机抽曲',demos:['sj 14+','sj 14 mas']},
   {short:'猜歌 / 看谱猜歌 / 小游戏',full:'群内互动猜歌小游戏（5 玩法 · 支持限定范围）',desc:'支持限定等级(14+/14-14+)、定数(14.5-15.4)、乐曲种类(原创/东方/术力口等)、版本(origin~mate)、区服与黑谱；猜中/揭晓统一发查歌乐曲总览卡',demos:['小游戏','猜歌 原创 14+','看谱猜歌 东方 14.0-14.9','开字母 luminous 日服','wordle 术力口','高低擂台 偏难']},
   {short:'sss 15 / sssp 14.9 日服曲库',full:'鸟率 / 鸟加率 / AJ率 / AJC率',desc:'默认国服曲库与国服定数，加「日服 / 日服曲库 / jp」切日服曲库与日服定数（加 cs 切 CS）',demos:['sss 15','sssp 14.9 日服曲库','aj 15.5 jp','ajc 15 cs asc']}
  ]
 },
 {
  title:'个人查分长图（需先「绑定」）',
  items:[
   {short:'b / 混合b50 / 拟合b50',full:'B50 / 混合 B50 / 拟合定数 B50',desc:'b 为官方 B30+N20；混合b50 不分新旧曲；拟合b50 / nhb50 按三版拟合定数算 B50（默认混合，可选 站内/站外）',demos:['b','混合b50 mate','拟合b50','nhb50 站内','nhb30 站外']},
   {short:'数据源 / 合并数据源',full:'切源 / 选源 / 多源合并',desc:'查看或切换默认查分数据源，支持开启/指定多源合并（取最优/补全）及单次 源:水鱼',demos:['数据源','切源 水鱼','合并数据源','合并数据源 1+2','合并数据源 关闭']},
   {short:'fb 拟合 / fb 倒挂',full:'分表 拟合 / 分表 低难度OP更高',desc:'自定义条件分表（拟合定数 / 寸 / 名刀 / 1J / 倒挂 / 流派 / 谱师，最高 200 首）',demos:['fb 拟合','fb 拟合站内','fb AJ50','fb 倒挂','fb 东方紫寸50']},
   {short:'版本称号 origin',full:'称号进度 / legend / tribute / spirit',desc:'按等级分类查版本称号进度；玩家称号换为所查称号（达成点亮 / 未达成灰显）',demos:['版本称号 origin','legend verse','tribute sun+','spirit 失乐园 全难度']},
   {short:'fs 13+ 已游玩',full:'分数列表 13+ 已游玩/全部',desc:'支持「已游玩」或「全部」，可加 asc 升序与国际服 / 含删除曲',demos:['fs 13+ 已游玩','fs 14+ 全部','fs 14 mas asc']},
   {short:'op / op 14+ 细定数',full:'我的OP / 等级细定数 / 分类OP',desc:'默认玩家 OP 构成（LV 10–15+，日服含 16）；全谱面需加「全谱」',demos:['op','op 14+ 细定数','op 等级 主题:mate','op 定数 全谱']},
   {short:'cf daphnis mas',full:'查分 Daphnis MAS',desc:'单曲个人最佳成绩与定数明细',demos:['cf Daphnis MAS','分 外神']}
  ]
 }
];

const COMBO_CMD_DEMOS151=[
 {cmd:'拟合50',title:'拟合 B50（混合）',desc:'按站内+站外混合拟合定数重算 B50（MAS/ULT/EXP≥12）'},
 {cmd:'拟合站内50',title:'拟合 B50（站内）',desc:'按站内统计版拟合定数重算 B50（也支持「拟合站外50」）'},
 {cmd:'倒挂',title:'OP 倒挂',desc:'低难度 OP 反超高难度的谱面'},
 {cmd:'1J30',title:'1-JUSTICE 30',desc:'仅差 1 小判丢理论值的 AJ 谱面'},
 {cmd:'寸30',title:'寸分合集',desc:'差 ≤250 分跨档（如 1,008,750～1,008,999）'},
 {cmd:'名刀50',title:'锁血合集',desc:'1,009,000～1,009,250 压线过档成绩'},
 {cmd:'纯鸟50',title:'纯 SSS',desc:'1,007,500～1,008,999 可冲鸟加曲目'},
 {cmd:'东方紫寸50',title:'多维组合',desc:'流派 + 难度 + 成绩状态 + 曲目数'},
 {cmd:'柠檬14+鸟加',title:'谱师 + 等级',desc:'支持柠檬 / 企鹅 / 323 / 桃子猫等谱师外号'},
 {cmd:'c14.8 30',title:'精确细定数',desc:'仅统计 14.8 单一定数（可直接写 14.8 30）'},
 {cmd:'AJ50 含new',title:'分池拆分',desc:'追加「含new」按 OLD 30 + NEW 20 拆分'},
 {cmd:'单曲50 76',title:'单曲 ×50',desc:'单张谱面填满 50 格模拟理论 B50'}
];

function openCommandGuide151(initialTab='qq'){
 if(typeof window.ensureCss198==='function')window.ensureCss198('arcade');
 activeCommandTab151=['qq','combo','keys'].includes(initialTab)?initialTab:'qq';
 let d=document.getElementById('commandGuideDialog151');
 if(!d){
  d=document.createElement('dialog');
  d.id='commandGuideDialog151';
  d.className='arcade-dialog151 cmd-guide-dialog151';
  document.body.append(d);
 }
 const paint=()=>{
  const tabs=[
   ['qq','QQ 机器人'],
   ['combo','自定义分表'],
   ['keys','版本与快捷键']
  ];
  let bodyHtml='';
  if(activeCommandTab151==='qq'){
   bodyHtml=`
    <div class="cmd-tip-bar151">
     <span>群聊先 <code>@大肥鹅</code>，私聊直发；支持无空格连写（<code>ds14+</code> / <code>fs13+</code> / <code>fb倒挂</code>），兼容旧全称。</span>
     <a class="cmd-bind-link151" href="/qq-bot?theme=${encodeURIComponent(document.body?.dataset?.artTheme||'xvx')}">QQ 绑定</a>
    </div>
    <div class="cmd-params-strip151">
     <span><code>2027</code> 默认</span>
     <span><code>2026</code></span>
     <span><code>mate</code>/<code>xvx</code>/<code>xv</code>/<code>vrs</code>/<code>pl</code></span>
     <span><code>cn</code>/<code>jp</code>/<code>intl</code></span>
     <span><code>含删除曲</code></span>
     <span><code>已游玩</code>/<code>全部</code></span>
     <span><code>asc</code></span>
     <span><code>全谱</code></span>
     <span><code>主题:air/origin/sun</code></span>
    </div>
    ${QQ_CMD_GROUPS151.map(g=>`
     <section class="cmd-section151">
      <h3>${esc151(g.title)}</h3>
      <div class="cmd-card-grid151">
       ${g.items.map(it=>`
        <article class="cmd-card151">
         <div class="cmd-card-head151">
          <code class="cmd-short151">${esc151(it.short)}</code>
          <span class="cmd-full151">原：${esc151(it.full)}</span>
         </div>
         <p class="cmd-desc151">${esc151(it.desc)}</p>
         <div class="cmd-demo-chips151">
          ${it.demos.map(dm=>`<button type="button" class="cmd-demo-btn151" data-copy-cmd="${esc151(dm)}" title="点击复制"><span>${esc151(dm)}</span><em>复制</em></button>`).join('')}
         </div>
        </article>`).join('')}
      </div>
     </section>`).join('')}`;
  }else if(activeCommandTab151==='combo'){
   bodyHtml=`
    <div class="cmd-tip-bar151">
     <span>在「B50 → 自定义分表」拼接 <code>流派 / 版本 / 难度 / 定数 / 谱师 / 条件 / 曲数</code>，点右侧可一键试用。</span>
    </div>
    <div class="cmd-card-grid151 is-combo-list151">
     ${COMBO_CMD_DEMOS151.map(it=>`
      <article class="cmd-card151 is-compact151">
       <div class="cmd-card-head151">
        <div class="cmd-head-main151"><code class="cmd-short151">${esc151(it.cmd)}</code><span class="cmd-full151">${esc151(it.title)}</span></div>
        <div class="cmd-inline-actions151">
         <button type="button" class="cmd-demo-btn151" data-copy-cmd="${esc151(it.cmd)}"><span>复制</span></button>
         <button type="button" class="cmd-demo-btn151 is-try151" data-try-combo="${esc151(it.cmd)}"><span>试用</span></button>
        </div>
       </div>
       <p class="cmd-desc151">${esc151(it.desc)}</p>
      </article>`).join('')}
    </div>`;
  }else{
   bodyHtml=`
    <section class="cmd-section151">
     <h3>定数版本与 NEW 20 划分</h3>
     <div class="cmd-rule-table151">
      <div class="cmd-rule-row151 is-head"><span>版本</span><span>定数表</span><span>NEW 20</span><span>OLD 30</span></div>
      <div class="cmd-rule-row151 is-highlight"><b>中二节奏2027（默认）</b><span>XVX (24500)</span><span>XV ＋ XVX</span><span>其余旧曲</span></div>
      <div class="cmd-rule-row151"><b>中二节奏2026</b><span>VERSE (23000)</span><span>LMNP ＋ VERSE</span><span>其余旧曲</span></div>
      <div class="cmd-rule-row151"><b>MATE</b><span>MATE (25000)</span><span>仅 MATE</span><span>其余旧曲</span></div>
      <div class="cmd-rule-row151"><b>X-VERSE-X</b><span>XVX (24500)</span><span>仅 XVX</span><span>其余旧曲</span></div>
      <div class="cmd-rule-row151"><b>X-VERSE</b><span>XV (24000)</span><span>仅 XV</span><span>其余旧曲</span></div>
      <div class="cmd-rule-row151"><b>VERSE</b><span>VERSE (23000)</span><span>仅 VERSE</span><span>其余旧曲</span></div>
     </div>
    </section>
    <section class="cmd-section151">
     <h3>站内快捷键</h3>
     <div class="cmd-key-grid151">
      <div class="cmd-key-item151"><kbd>Alt + I</kbd><div><b>一键筛查 OP 倒挂</b><small>快速切换「低难度 OP 更高」筛选，再按还原</small></div></div>
      <div class="cmd-key-item151"><kbd>Alt + L</kbd><div><b>角色等级进度速跳</b><small>在「收藏品进度 → 我的角色」一键直达目标角色等级计算器</small></div></div>
      <div class="cmd-key-item151"><kbd>Esc</kbd><div><b>关闭弹窗 / 联想列表</b><small>支持 Esc 或点击空白处快速关闭</small></div></div>
      <div class="cmd-key-item151"><kbd>↑ ↓ Enter</kbd><div><b>曲目联想选择</b><small>猜歌大厅、谱面查看、梯度表与宾果通用</small></div></div>
      <div class="cmd-key-item151"><kbd>别名 / 拼音</kbd><div><b>全站模糊搜索</b><small>支持 974+ 别名与全曲拼音检索</small></div></div>
     </div>
    </section>`;
  }

  d.innerHTML=`
   <form method="dialog" class="dialoghead arcade-head151">
    <div class="arcade-head-title151">
     <h2>指令速查</h2>
    </div>
    <button type="submit" class="btn small arcade-close-btn152" id="cmdGuideCloseBtn152" aria-label="关闭指令速查">关闭</button>
   </form>
   <div class="arcade-tabs151 cmd-seg-tabs151" role="tablist" aria-label="指令分类">
    ${tabs.map(([id,label])=>`<button type="button" class="arcade-tab151${activeCommandTab151===id?' is-active':''}" data-cmd-tab="${id}" role="tab" aria-selected="${activeCommandTab151===id}">${esc151(label)}</button>`).join('')}
   </div>
   <div class="arcade-body151 cmd-guide-body151">${bodyHtml}</div>`;

  d.querySelector('#cmdGuideCloseBtn152')?.addEventListener('click',e=>{e.preventDefault();d.close();});
  if(!d.dataset.backdropBound152){
   d.dataset.backdropBound152='1';
   d.addEventListener('click',e=>{if(e.target===d)d.close();});
  }
  d.querySelectorAll('[data-cmd-tab]').forEach(btn=>{
   btn.onclick=()=>{activeCommandTab151=btn.dataset.cmdTab;paint();};
  });
  d.querySelectorAll('[data-copy-cmd]').forEach(btn=>{
   btn.onclick=()=>copyText151(btn.dataset.copyCmd,'已复制指令：'+btn.dataset.copyCmd);
  });
  d.querySelectorAll('[data-try-combo]').forEach(btn=>{
   btn.onclick=()=>{
    const cmd=btn.dataset.tryCombo;
    d.close();
    tab='records';
    if(typeof recordsView!=='undefined')recordsView='b50';
    if(typeof rankingMode!=='undefined'&&rankingMode==='selection')rankingMode='official';
    if(window.DeepChuni107?.parseComboCommand){
     window.DeepChuni107.parseComboCommand(cmd);
    }
    if(typeof render==='function')render();
    const panel=document.getElementById('comboQueryPanel107');
    if(panel)panel.scrollIntoView({behavior:'smooth',block:'nearest'});
    if(typeof toast==='function')toast('已应用自定义分表指令：'+cmd);
   };
  });
 };
 paint();
 if(!d.open)d.showModal();
}

// ============================================================================
// STANDALONE CHART VIEWER DIALOG (#chartViewerDialog152 — Detached from Hub!)
// ============================================================================
function captureChartViewerOrigin164(payload){
 if(payload?.returnTo&&typeof payload.returnTo.restore==='function')return payload.returnTo;
 const hub=document.getElementById('arcadeHubDialog151');
 if(hub?.open){
  const savedTab=activeArcadeTab151||'guess';
  const savedSub=savedTab==='guess'?(window.__guessActiveSub164||'wordle'):null;
  const subLabels={wordle:'Wordle',chartle:'看谱猜歌',lens:'曲绘',letters:'开字母',hl:'高低擂台'};
  const tabLabels={guess:'猜歌大厅',tierlist:'梯度表',bingo:'出勤宾果'};
  const lbl=savedTab==='guess'?(subLabels[savedSub]||'猜歌大厅'):(tabLabels[savedTab]||'互动工坊');
  return {
   label:'返回'+lbl,
   restore:()=>openArcadeHub151(savedTab,savedSub?{subGame:savedSub,preserveRound:true}:null)
  };
 }
 if(typeof tab==='string'&&tab==='games'){
  const savedSub=window.__guessActiveSub164||'wordle';
  const subLabels={wordle:'Wordle',chartle:'看谱猜歌',lens:'曲绘',letters:'开字母',hl:'高低擂台'};
  return {
   label:'返回'+(subLabels[savedSub]||'小游戏'),
   restore:()=>{if(typeof goto==='function'&&tab!=='games')goto('games');}
  };
 }
 const detailDlg=document.getElementById('detailDialog');
 if(detailDlg?.open||payload?.fromDetail){
  const savedRow=payload?.row||window.__detailCurrentRow164||null;
  const savedRet=window.__detailReturnTo164||null;
  if(savedRow&&typeof detail==='function'){
   return {
    label:'返回谱面详情',
    restore:()=>{
     window.__detailReturnTo164=savedRet;
     detail(savedRow);
    }
   };
  }
 }
 const encycDlg=document.getElementById('encyclopediaDialog158');
 if(encycDlg?.open){
  return {
   label:'返回乐曲情报',
   restore:()=>{if(!encycDlg.open)encycDlg.showModal();}
  };
 }
 const tbDlg=document.getElementById('toolboxDialog');
 if(tbDlg?.open){
  return {
   label:'返回工具箱',
   restore:()=>{if(!tbDlg.open)tbDlg.showModal();}
  };
 }
 return null;
}

function updateChartViewerBackBtn164(d){
 const backBtn=d?.querySelector('#chartViewerBackBtn164');
 if(!backBtn)return;
 if(chartViewerOrigin164&&typeof chartViewerOrigin164.restore==='function'){
  backBtn.hidden=false;
  backBtn.textContent='← '+(chartViewerOrigin164.label||'返回来源');
  backBtn.title='一键回到刚才的页面';
 }else{
  backBtn.hidden=true;
 }
}

function openChartViewerDialog152(payload=null){
 chartViewerOrigin164=captureChartViewerOrigin164(payload);
 const hub=document.getElementById('arcadeHubDialog151');
 if(hub?.open)hub.close();
 const encyc=document.getElementById('encyclopediaDialog158');
 if(encyc?.open)encyc.close();
 const tb=document.getElementById('toolboxDialog');
 if(tb?.open)tb.close();
 let d=document.getElementById('chartViewerDialog152');
 if(!d){
  d=document.createElement('dialog');
  d.id='chartViewerDialog152';
  d.className='arcade-dialog151 chart-viewer-dialog152';
  d.addEventListener('click',e=>{if(e.target===d)d.close();});
  document.body.append(d);
 }
 if(!d.querySelector('#chartViewerBody152')){
  d.innerHTML=`
   <form method="dialog" class="dialoghead arcade-head151">
    <div class="arcade-head-title151">
     <h2>谱面查看</h2>
     <span class="arcade-sub-tag152">EXP – WE</span>
    </div>
    <div class="arcade-head-right151">
     <button type="button" class="btn small gold cv164-back-btn" id="chartViewerBackBtn164" hidden>← 返回来源</button>
     <button type="submit" class="btn small arcade-close-btn152" id="chartViewerCloseBtn152" aria-label="关闭谱面查看">关闭</button>
    </div>
   </form>
   <div class="arcade-body151 cv152-dialog-body" id="chartViewerBody152"></div>`;
  d.querySelector('#chartViewerCloseBtn152')?.addEventListener('click',e=>{e.preventDefault();chartViewerOrigin164=null;d.close();});
  d.querySelector('#chartViewerBackBtn164')?.addEventListener('click',e=>{
   e.preventDefault();
   const origin=chartViewerOrigin164;
   chartViewerOrigin164=null;
   d.close();
   if(origin&&typeof origin.restore==='function'){
    setTimeout(()=>{try{origin.restore();}catch{}},0);
   }
  });
 }
 updateChartViewerBackBtn164(d);
 if(!d.open)d.showModal();
 const host=d.querySelector('#chartViewerBody152');
 if(host){
  const fn=tabRenderers151.chart;
  if(typeof fn==='function')fn(host,payload);
  else{
   host.innerHTML='<p class="arcade-loading151">正在按需加载谱面查看与座学工坊模块…</p>';
   if(typeof window.ensureChunk198==='function'){
    window.ensureChunk198('arcade').then(()=>{
     const fn2=tabRenderers151.chart;
     if(typeof fn2==='function'&&host.isConnected)fn2(host,payload);
    }).catch(()=>{
     if(host.isConnected)host.innerHTML='<div class="arcade-empty151"><b>谱面查看模块加载失败</b><p>请检查网络后重试。</p></div>';
    });
   }
  }
 }
}

// ============================================================================
// UNIFIED ARCADE HUB DIALOG (#arcadeHubDialog151 · 3 Clean Tabs: 猜歌大厅 / 梯度表 / 出勤宾果)
// ============================================================================
const ARCADE_TABS151=[
 {id:'guess',label:'猜歌大厅',badge:'5 合 1'},
 {id:'tierlist',label:'梯度表',badge:'Tier List'},
 {id:'bingo',label:'出勤宾果',badge:'宾果'}
];

function registerTabRenderer151(tabId,fn){
 tabRenderers151[tabId]=fn;
}

function openArcadeHub151(targetTab='guess',payload=null){
 // Route detached Chart Viewer cleanly to standalone dialog
 if(targetTab==='chart')return openChartViewerDialog152(payload);
 // Route legacy 'chartle' calls straight into 猜歌大厅 -> 看谱猜歌 sub-game
 if(targetTab==='chartle'){
  targetTab='guess';
  payload={...(payload||{}),subGame:'chartle'};
 }
 activeArcadeTab151=ARCADE_TABS151.some(t=>t.id===targetTab)?targetTab:'guess';
 let d=document.getElementById('arcadeHubDialog151');
 if(!d){
  d=document.createElement('dialog');
  d.id='arcadeHubDialog151';
  d.className='arcade-dialog151 arcade-hub-dialog151';
  d.addEventListener('close',()=>{
   if(typeof window.DeepChuniArcade151?.stopChartleAudio==='function')window.DeepChuniArcade151.stopChartleAudio();
  });
  d.addEventListener('click',e=>{if(e.target===d)d.close();});
  document.body.append(d);
 }
 if(!d.querySelector('#arcadeTabContent151')){
  d.innerHTML=`
   <form method="dialog" class="dialoghead arcade-head151">
    <div class="arcade-head-title151">
     <h2>互动工坊</h2>
    </div>
    <div class="arcade-head-right151">
     <button type="button" class="btn small" id="arcadeOpenCmdBtn151">指令速查</button>
     <button type="submit" class="btn small arcade-close-btn152" id="arcadeCloseBtn152" aria-label="关闭窗口">关闭</button>
    </div>
   </form>
   <div class="arcade-tabs151 arcade-seg-tabs152" id="arcadeHubTabs151" role="tablist" aria-label="互动工坊功能切换">
    ${ARCADE_TABS151.map(t=>`<button type="button" class="arcade-tab151" data-arcade-tab="${t.id}" role="tab" aria-selected="false"><span>${esc151(t.label)}</span></button>`).join('')}
   </div>
   <div class="arcade-body151" id="arcadeTabContent151"></div>`;
  d.querySelector('#arcadeOpenCmdBtn151').onclick=()=>{d.close();openCommandGuide151('qq');};
  d.querySelector('#arcadeCloseBtn152').onclick=e=>{e.preventDefault();d.close();};
  d.querySelectorAll('[data-arcade-tab]').forEach(btn=>{
   btn.onclick=()=>{
    if(typeof window.DeepChuniArcade151?.stopChartleAudio==='function')window.DeepChuniArcade151.stopChartleAudio();
    activeArcadeTab151=btn.dataset.arcadeTab;
    renderArcadeActiveTab151(null);
   };
  });
 }
 const gamesHost167=document.getElementById('gamesPageHost167');
 if(gamesHost167)gamesHost167.innerHTML='';
 if(!d.open)d.showModal();
 renderArcadeActiveTab151(payload);
}

let gamesSubMode189='solo';
function renderGamesTab167(payload=null){
 const pageEl=document.getElementById('gamesPage');
 if(!pageEl)return;
 if(typeof window.ensureCss198==='function')window.ensureCss198('arcade');
 const hub=document.getElementById('arcadeHubDialog151');
 if(hub){
  if(hub.open)hub.close();
  const hubBody=hub.querySelector('#arcadeTabContent151');
  if(hubBody)hubBody.innerHTML='';
 }
 const mpAllowed=typeof isMultiplayerGamesEnabled189==='function'&&isMultiplayerGamesEnabled189();
 if(mpAllowed&&window.__mpPendingRoomCode189)gamesSubMode189='mp';
 if(!mpAllowed)gamesSubMode189='solo';
 if(!pageEl.querySelector('#gamesPageHost167')){
  pageEl.innerHTML=`
   <div class="section-title games-page-head167">
    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
     <h2>小游戏</h2>
     ${mpAllowed?`<div class="games-mode-switch189" role="tablist" aria-label="小游戏模式切换">
      <button type="button" class="gms-btn189 ${gamesSubMode189==='solo'?'is-active':''}" data-games-submode="solo">单人猜歌</button>
      <button type="button" class="gms-btn189 ${gamesSubMode189==='mp'?'is-active':''}" data-games-submode="mp">多人房间 <span class="gms-beta189">实验</span></button>
     </div>`:''}
    </div>
    <div class="games-page-actions167">
     <button type="button" class="btn small" id="gamesOpenTierBtn167">梯度表</button>
     <button type="button" class="btn small" id="gamesOpenBingoBtn167">出勤宾果</button>
    </div>
   </div>
   <div id="gamesPageHost167" class="games-page-host167"></div>`;
  pageEl.querySelector('#gamesOpenTierBtn167')?.addEventListener('click',()=>openArcadeHub151('tierlist'));
  pageEl.querySelector('#gamesOpenBingoBtn167')?.addEventListener('click',()=>openArcadeHub151('bingo'));
  pageEl.querySelectorAll('[data-games-submode]').forEach(btn=>{
   btn.onclick=()=>{
    const next=btn.dataset.gamesSubmode==='mp'?'mp':'solo';
    if(next===gamesSubMode189)return;
    if(gamesSubMode189==='mp'&&window.DeepChuniMP189?.unmount)window.DeepChuniMP189.unmount();
    gamesSubMode189=next;
    pageEl.querySelectorAll('[data-games-submode]').forEach(b=>b.classList.toggle('is-active',b.dataset.gamesSubmode===gamesSubMode189));
    const h=pageEl.querySelector('#gamesPageHost167');
    if(h)h.innerHTML='';
    renderGamesTab167(null);
   };
  });
 }
 pageEl.querySelectorAll('[data-games-submode]').forEach(b=>b.classList.toggle('is-active',b.dataset.gamesSubmode===gamesSubMode189));
 const host=pageEl.querySelector('#gamesPageHost167');
 if(!host)return;
 if(mpAllowed&&gamesSubMode189==='mp'){
  const code=window.__mpPendingRoomCode189||'';
  window.__mpPendingRoomCode189='';
  if(!code&&host.querySelector('.mp189-shell'))return;
  if(window.DeepChuniMP189?.mount){
   window.DeepChuniMP189.mount(host,code);
  }else{
   host.innerHTML='<p class="arcade-loading151">多人房间模块正在加载中…</p>';
  }
  return;
 }
 if(!payload&&host.querySelector('.gs151-shell'))return;
 const fn=tabRenderers151['guess'];
 if(typeof fn==='function'){
  fn(host,payload);
 }else{
  host.innerHTML='<p class="arcade-loading151">正在按需加载小游戏模块…</p>';
  if(typeof window.ensureChunk198==='function'){
   window.ensureChunk198('arcade').then(()=>{
    const fn2=tabRenderers151['guess'];
    if(typeof fn2==='function'&&host.isConnected&&gamesSubMode189==='solo')fn2(host,payload);
   }).catch(()=>{
    if(host.isConnected)host.innerHTML='<div class="arcade-empty151"><b>小游戏模块加载失败</b><p>请检查网络后重试。</p></div>';
   });
  }
 }
}

function renderArcadeActiveTab151(payload=null){
 const d=document.getElementById('arcadeHubDialog151');
 if(!d)return;
 d.dataset.activeTab=activeArcadeTab151;
 if(activeArcadeTab151!=='bingo')d.classList.remove('is-bingo-expanded257');
 d.querySelectorAll('[data-arcade-tab]').forEach(btn=>{
  const on=btn.dataset.arcadeTab===activeArcadeTab151;
  btn.classList.toggle('is-active',on);
  btn.setAttribute('aria-selected',String(on));
 });
 const host=d.querySelector('#arcadeTabContent151');
 if(!host)return;
 host.scrollTop=0;
 const wantTab=activeArcadeTab151;
 const fn=tabRenderers151[wantTab];
 if(typeof fn==='function'){
  fn(host,payload);
 }else{
  host.innerHTML='<p class="arcade-loading151">正在按需加载模块…</p>';
  if(typeof window.ensureChunk198==='function'){
   window.ensureChunk198('arcade').then(()=>{
    const fn2=tabRenderers151[wantTab];
    if(typeof fn2==='function'&&host.isConnected&&activeArcadeTab151===wantTab)fn2(host,payload);
   }).catch(()=>{
    if(host.isConnected)host.innerHTML='<div class="arcade-empty151"><b>模块加载失败</b><p>请检查网络后重试。</p></div>';
   });
  }
 }
}

function openChartViewerForRow151(r,returnTo=null){
 if(!r)return openChartViewerDialog152(returnTo?{returnTo}:null);
 const di=Number(r.level_index);
 // Strictly EXP (2), MAS (3), ULT (4), WE (5). If BAS/ADV, smoothly jump to EXP/MAS of same song.
 let targetDiff=di;
 let switchedNote='';
 if(di<2){
  const songRows=(Array.isArray(rows)?rows:[]).filter(x=>Number(x.id)===Number(r.id)&&x.level_index>=2&&x.level_index<=4);
  const prefer=songRows.find(x=>x.level_index===3)||songRows.find(x=>x.level_index===2)||songRows[0];
  targetDiff=prefer?prefer.level_index:3;
  switchedNote='谱面查看仅收录 EXP / MAS / ULT / WE，已自动切至 '+DIFF_SHORT151[targetDiff];
 }
 openChartViewerDialog152({songId:Number(r.id),diff:targetDiff,row:r,note:switchedNote,...(returnTo?{returnTo}:{})});
}

// ============================================================================
// TOOLBOX REGISTRATION (Chartle integrated into Guess Hub; Chart Viewer standalone)
// ============================================================================
function registerToolboxEntries151(){
 if(typeof HOME_TOOL_LIST==='undefined'||!Array.isArray(HOME_TOOL_LIST))return;
 const extras=[
  {id:'op-report',homeId:'homeOpReport151',shortLabel:'导出 OP 图',label:'导出 OP 图',icon:'',desc:'我的 OP / 分类 OP 长图',run:()=>typeof openShareExport==='function'&&openShareExport('op-report',{opMode:'overview'})},
  {id:'chart-viewer',homeId:'homeChartViewer151',shortLabel:'谱面查看',label:'谱面查看',icon:'',desc:'EXP–WE 本地高清双指缩放',run:()=>openChartViewerDialog152()},
  {id:'guess-hub',homeId:'homeGuessHub151',shortLabel:'小游戏',label:'小游戏 · 猜歌大厅',icon:'',desc:'Wordle / 看谱 / 曲绘 / 开字母',run:()=>{document.getElementById('toolboxDialog')?.close();if(typeof goto==='function')goto('games');else openArcadeHub151('guess');}},
  {id:'tierlist',homeId:'homeTierList151',shortLabel:'梯度表',label:'梯度表',icon:'',desc:'自建 TierMaker 导图',run:()=>openArcadeHub151('tierlist')},
  {id:'bingo',homeId:'homeBingo151',shortLabel:'出勤宾果',label:'出勤宾果',icon:'',desc:'推鸟/鸟加/AJ/OP专图 · 筛选排除',run:()=>openArcadeHub151('bingo')},
  {id:'cmd-guide',homeId:'homeCmdGuide151',shortLabel:'指令速查',label:'指令速查',icon:'',desc:'QQ 机器人与分表指令',run:()=>openCommandGuide151('qq')}
 ];
 const fbIdx=HOME_TOOL_LIST.findIndex(x=>x.id==='feedback');
 let insertPos=fbIdx>=0?fbIdx:HOME_TOOL_LIST.length;
 for(const item of extras){
  if(!HOME_TOOL_LIST.some(x=>x.id===item.id)){
   HOME_TOOL_LIST.splice(insertPos++,0,item);
  }
 }
}
registerToolboxEntries151();

function mountWorkspaceEntries151(){
 document.getElementById('openArcadeHubBtn151')?.remove();
 document.getElementById('openCommandGuideBtn151')?.remove();
}

function mountHomeArcadeStrip151(){
 document.getElementById('homeArcadeStrip151')?.remove();
}

// Hook #detailDialog to inject "查看谱面" button (strictly EXP/MAS/ULT/WE; BAS/ADV jumps to EXP/MAS)
if(typeof detail==='function'){
 const detailBefore151=detail;
 detail=function(r){
  const res=detailBefore151.apply(this,arguments);
  try{
   if(!r)return res;
   const body=document.getElementById('detailBody');
   if(!body)return res;
   let actions=body.querySelector('.detail-actions');
   if(!actions){
    actions=document.createElement('div');
    actions.className='detail-actions';
    actions.style.cssText='margin:12px 0 6px;display:flex;gap:8px;flex-wrap:wrap';
    body.append(actions);
   }
   if(r.level_index===5){
    // Make action bar visible for WE charts with ONLY the View Chart button (keep Calc/LB hidden for WE)
    actions.hidden=false;
    actions.querySelectorAll('#detailToCalcBtn,#detailToLbBtn107').forEach(b=>{b.hidden=true;});
   }
   let btn=actions.querySelector('#detailViewChartBtn151');
   if(!btn){
    btn=document.createElement('button');
    btn.type='button';
    btn.id='detailViewChartBtn151';
    btn.className='btn detail-chart-btn151';
    btn.style.flex='1';
    actions.append(btn);
   }
   const difficulty=Number(r.level_index);
   const isSupported=difficulty>=2&&difficulty<=5;
   btn.hidden=difficulty===4;
   if(btn.hidden){
    loadSdvxInIndex151().then(index=>{
     if(btn.isConnected)btn.hidden=!(Number(index.bySong?.[r.id]?.[1])&4);
    }).catch(()=>{});
   }
   btn.textContent=isSupported?`查看 ${DIFF_SHORT151[difficulty]} 谱面`:'查看红/紫谱面';
   btn.title=isSupported?'查看 sdvx.in 风格高清谱面（支持镜像与缩放）':'谱面查看仅收录 EXP / MAS / ULT / WE，点击查看同曲高难谱面';
   btn.onclick=()=>{
    const dlg=document.getElementById('detailDialog');
    const savedReturn=window.__detailReturnTo164||null;
    window.__detailSuppressReturn164=true;
    if(dlg?.open)dlg.close();
    openChartViewerForRow151(r,{
     label:'返回谱面详情',
     restore:()=>{window.__detailReturnTo164=savedReturn;detail(r);}
    });
   };
  }catch{}
  return res;
 };
}

// Hook render so workspace & home arcade entry points always stay mounted cleanly
if(typeof render==='function'){
 const renderBefore151=render;
 render=function(){
  const res=renderBefore151.apply(this,arguments);
  try{
   mountWorkspaceEntries151();
   mountHomeArcadeStrip151();
  }catch{}
  return res;
 };
}

// Support direct deep links via URL hash (#letters=..., #study=...) or ?daily=... / ?room=CODE
function checkDeepLink151(){
 try{
  const h=String(location.hash||'');
  if(h.startsWith('#letters=')){
   const encoded=h.slice('#letters='.length);
   if(typeof goto==='function'){goto('games');renderGamesTab167({subGame:'letters',encoded});}
   else openArcadeHub151('guess',{subGame:'letters',encoded});
   return;
  }
  if(h.startsWith('#study=')){
   const encoded=h.slice('#study='.length);
   if(encoded)openChartViewerDialog152({studyHash:encoded});
   return;
  }
  const sp=new URLSearchParams(location.search||'');
  const roomParam=String(sp.get('room')||'').trim().toUpperCase();
  if(/^[A-Z0-9]{4,8}$/.test(roomParam)&&typeof isMultiplayerGamesEnabled189==='function'&&isMultiplayerGamesEnabled189()){
   window.__mpPendingRoomCode189=roomParam;
   if(typeof goto==='function')goto('games');
   else renderGamesTab167(null);
   return;
  }
  const dailyParam=String(sp.get('daily')||'').toLowerCase();
  if(dailyParam){
   const sub=['wordle','chartle','lens'].includes(dailyParam)?dailyParam:'wordle';
   if(typeof goto==='function'){goto('games');renderGamesTab167({subGame:sub,forceDaily:true});}
   else openArcadeHub151('guess',{subGame:sub,forceDaily:true});
  }
 }catch{}
}
if(typeof window!=='undefined'){
 installCopyButtonDelegation197();
 window.addEventListener('hashchange',checkDeepLink151);
 document.addEventListener('DOMContentLoaded',()=>{
  installCopyButtonDelegation197();
  mountWorkspaceEntries151();
  setTimeout(checkDeepLink151,500);
 });
 if(document.readyState!=='loading'){
  mountWorkspaceEntries151();
  setTimeout(checkDeepLink151,500);
 }
}

window.DeepChuniArcade151={
 DIFF_LABELS:DIFF_LABELS151,
 DIFF_SHORT:DIFF_SHORT151,
 CHART_VIEWER_DIFFS:CHART_VIEWER_DIFFS151,
 esc:esc151,
 todayKeyUTC8,
 msUntilMidnightUTC8:msUntilMidnightUTC8197,
 formatCountdown:formatCountdown197,
 dailyChallengeNumber:dailyChallengeNumber197,
 recordDailyResult:recordDailyResult197,
 getDailyState:getDailyState197,
 buildDailyShareText:buildDailyShareText197,
 renderCopyButton:renderCopyButton197,
 hashSeed:hashSeed151,
 mulberry32:mulberry32_151,
 encodeChartleToken:encodeChartleToken151,
 loadSdvxInIndex:loadSdvxInIndex151,
 loadChartleSlices:loadChartleSlices151,
 loadChartleCrops:loadChartleCrops151,
 copyText:copyText151,
 downloadCanvasPng:downloadCanvasPng151,
 getSongDirectory:getSongDirectory151,
 resolvePlayerChartScore:resolvePlayerChartScore164,
 ensureAllCloudScoresForGuess:ensureAllCloudScoresForGuess164,
 searchSongs:searchSongs151,
 createSongAutocomplete:createSongAutocomplete151,
 registerTabRenderer:registerTabRenderer151,
 openArcadeHub:openArcadeHub151,
 renderGamesTab:renderGamesTab167,
 openChartViewer:openChartViewerDialog152,
 openCommandGuide:openCommandGuide151,
 openChartViewerForRow:openChartViewerForRow151,
 refreshHomeStrip:mountHomeArcadeStrip151
};
})();
