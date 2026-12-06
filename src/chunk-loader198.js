// DeepChuni v198: Per-Theme/Feature CSS Loader & Native ESM import() Lazy Chunk Orchestrator
(function(){
'use strict';
if(typeof window==='undefined'||typeof document==='undefined')return;

const SPLIT_THEME_SET198=new Set(['luminous','sun','new','crystal','amazon','star','air','origin']);
const CHUNK_CSS_MAP198={
 arcade:'arcade',
 mp:'mp',
 encyclopedia:'encyclopedia',
 ch143:'ch143'
};
const cssPromises198=new Map();
const chunkPromises198=new Map();
const loadedChunks198=new Set();

function assetRevs198(){
 return typeof CLIENT_ASSET_REVS141==='object'&&CLIENT_ASSET_REVS141?CLIENT_ASSET_REVS141:{};
}

function cssHref198(name){
 const rev=assetRevs198().themeCss?.[name]||'';
 return '/theme-css/'+encodeURIComponent(name)+'.css'+(rev?'?v='+encodeURIComponent(rev):'');
}

function chunkHref198(name){
 const rev=assetRevs198().chunks?.[name]||'';
 return '/chunks/'+encodeURIComponent(name)+'.js'+(rev?'?v='+encodeURIComponent(rev):'');
}

function ensureCss198(name,domId=''){
 if(!name||!assetRevs198().themeCss?.[name]){
  if(domId==='artThemeCss198'){
   document.getElementById('artThemeCss198')?.remove();
  }
  return Promise.resolve(false);
 }
 const href=cssHref198(name);
 if(domId==='artThemeCss198'){
  const currentLink=document.getElementById('artThemeCss198');
  if(currentLink&&currentLink.getAttribute('href')===href)return Promise.resolve(true);
  const key='theme:'+href;
  if(cssPromises198.has(key))return cssPromises198.get(key);
  const p=new Promise(resolve=>{
   const next=document.createElement('link');
   next.rel='stylesheet';
   next.href=href;
   next.dataset.pendingTheme198=name;
   const finish=()=>{
    document.querySelectorAll('link#artThemeCss198').forEach(el=>{if(el!==next)el.remove();});
    next.id='artThemeCss198';
    delete next.dataset.pendingTheme198;
    resolve(true);
   };
   next.onload=finish;
   next.onerror=()=>{next.remove();cssPromises198.delete(key);resolve(false);};
   if(currentLink&&currentLink.parentNode)currentLink.after(next);
   else document.head.append(next);
  });
  cssPromises198.set(key,p);
  return p;
 }
 const id=domId||('lazyCss198_'+name);
 const existing=document.getElementById(id);
 if(existing&&existing.getAttribute('href')===href)return Promise.resolve(true);
 if(cssPromises198.has(href))return cssPromises198.get(href);
 const p=new Promise(resolve=>{
  const link=document.createElement('link');
  link.id=id;
  link.rel='stylesheet';
  link.href=href;
  link.onload=()=>resolve(true);
  link.onerror=()=>{link.remove();cssPromises198.delete(href);resolve(false);};
  document.head.append(link);
 });
 cssPromises198.set(href,p);
 return p;
}

function ensureThemeCss198(theme){
 if(SPLIT_THEME_SET198.has(theme))return ensureCss198(theme,'artThemeCss198');
 document.getElementById('artThemeCss198')?.remove();
 return Promise.resolve(true);
}

function ensureChunk198(name){
 if(!name||!assetRevs198().chunks?.[name])return Promise.resolve(false);
 if(loadedChunks198.has(name))return Promise.resolve(true);
 if(chunkPromises198.has(name))return chunkPromises198.get(name);
 const cssName=CHUNK_CSS_MAP198[name];
 const cssTask=cssName?ensureCss198(cssName):Promise.resolve(true);
 const jsTask=import(chunkHref198(name)).then(()=>{
  loadedChunks198.add(name);
  return true;
 }).catch(err=>{
  chunkPromises198.delete(name);
  throw err;
 });
 const combined=Promise.all([cssTask,jsTask]).then(()=>true);
 chunkPromises198.set(name,combined);
 return combined;
}

window.ensureCss198=ensureCss198;
window.ensureThemeCss198=ensureThemeCss198;
window.ensureChunk198=ensureChunk198;
window.isChunkLoaded198=name=>loadedChunks198.has(name);
window.__detailLazyManaged198=true;

// Transparent async stubs for qq150BrowserRender & qq150BrowserOpReport (zero race condition on /qq-bot/render or OP export!)
if(typeof window.qq150BrowserRender!=='function'){
 const qqStub198=async function(...args){
  await ensureChunk198('qqbot-render');
  if(typeof window.qq150BrowserRender==='function'&&window.qq150BrowserRender!==qqStub198){
   return window.qq150BrowserRender(...args);
  }
  throw new Error('qq150BrowserRender chunk unavailable');
 };
 window.qq150BrowserRender=qqStub198;
}
if(typeof window.qq150BrowserOpReport!=='function'){
 const qqOpStub200=async function(...args){
  await ensureChunk198('qqbot-render');
  if(typeof window.qq150BrowserOpReport==='function'&&window.qq150BrowserOpReport!==qqOpStub200){
   return window.qq150BrowserOpReport(...args);
  }
  throw new Error('qq150BrowserOpReport chunk unavailable');
 };
 window.qq150BrowserOpReport=qqOpStub200;
}
// Eagerly load qqbot-render ONLY inside headless /qq-bot/render page
if(globalThis.location?.pathname==='/qq-bot/render'){
 ensureChunk198('qqbot-render').catch(err=>console.error('qqbot-render chunk load failed',err));
}

// Wrap Profile Card Maker to pull its stylesheet on demand
if(typeof openProfileCardMaker==='function'){
 const origPcm198=openProfileCardMaker;
 window.openProfileCardMaker=openProfileCardMaker=function(){
  const args=arguments;
  ensureCss198('pcm','pcmCss198').then(()=>origPcm198.apply(this,args));
 };
}

// Lazy pinyin-pro fallback: warm on idle or first search input focus (saves 231 KB on first paint!)
let pinyinWarmStarted198=false;
function warmPinyin198(){
 if(pinyinWarmStarted198||globalThis.pinyinPro?.pinyin)return;
 pinyinWarmStarted198=true;
 ensureChunk198('pinyin').then(()=>{
  if(typeof searchIndex!=='undefined'&&searchIndex instanceof Map)searchIndex.clear();
  if(typeof aliasVersion173==='number')aliasVersion173++;
 }).catch(()=>{pinyinWarmStarted198=false;});
}
window.warmPinyin198=warmPinyin198;
document.addEventListener('focusin',e=>{
 const id=e.target?.id||'';
 if(id==='searchInput'||id==='calcSongSearch'||id==='cvSearchInput151'||id==='wdInput151')warmPinyin198();
},{passive:true});
if(globalThis.location?.pathname!=='/qq-bot/render'){
 const idle=window.requestIdleCallback||(fn=>setTimeout(fn,2800));
 idle(()=>warmPinyin198(),{timeout:4500});
}

// Transparent async stubs for lazily-split modules (replaced in-place once chunk executes)
if(typeof window.openTrophyGuide158!=='function'){
 window.openTrophyGuide158=async function(...args){
  await ensureChunk198('encyclopedia');
  if(typeof window.openTrophyGuide158==='function')return window.openTrophyGuide158(...args);
 };
}
if(typeof window.openSongIntelExplorer158!=='function'){
 window.openSongIntelExplorer158=async function(...args){
  await ensureChunk198('encyclopedia');
  if(typeof window.openSongIntelExplorer158==='function')return window.openSongIntelExplorer158(...args);
 };
}
if(typeof window.fetchSongIntelById158!=='function'){
 window.fetchSongIntelById158=async function(...args){
  await ensureChunk198('encyclopedia');
  if(typeof window.fetchSongIntelById158==='function')return window.fetchSongIntelById158(...args);
  return null;
 };
}
if(typeof window.ensureStoryIndex139!=='function'){
 window.ensureStoryIndex139=async function(...args){
  await ensureChunk198('stories');
  if(typeof window.ensureStoryIndex139==='function')return window.ensureStoryIndex139(...args);
  return null;
 };
}
if(typeof window.openStoryArchive139!=='function'){
 window.openStoryArchive139=async function(...args){
  await ensureChunk198('stories');
  if(typeof window.openStoryArchive139==='function')return window.openStoryArchive139(...args);
 };
}
if(typeof window.resolveSongStoryEntries157!=='function'){
 window.resolveSongStoryEntries157=async function(...args){
  await ensureChunk198('stories');
  if(typeof window.resolveSongStoryEntries157==='function')return window.resolveSongStoryEntries157(...args);
  return [];
 };
}
if(typeof window.isOriginalSong157!=='function'){
 window.isOriginalSong157=function(song){
  if(!song)return false;
  const g=String(song.genre||song.genreLabel||'');
  return /原创|original/i.test(g);
 };
}
if(typeof window.mountConstantHistoryChart143!=='function'){
 window.mountConstantHistoryChart143=async function(container,row){
  await ensureChunk198('ch143');
  if(typeof window.mountConstantHistoryChart143==='function')return window.mountConstantHistoryChart143(container,row);
 };
}
if(!window.DeepChuniMP189){
 const mpStubMount198=function(host,code){
  if(host)host.innerHTML='<p class="arcade-loading151">正在按需加载多人联机房间模块…</p>';
  return ensureChunk198('mp').then(()=>{
   if(host&&host.isConnected&&window.DeepChuniMP189&&window.DeepChuniMP189.mount!==mpStubMount198){
    return window.DeepChuniMP189.mount(host,code);
   }
  }).catch(()=>{
   if(host&&host.isConnected)host.innerHTML='<div class="arcade-empty151"><b>多人房间模块加载失败</b><p>请检查网络后刷新重试。</p></div>';
  });
 };
 window.DeepChuniMP189={
  mount:mpStubMount198,
  unmount(){}
 };
}
window.openAttendanceReport198=async function(...args){
 await ensureChunk198('insights198');
 return window.DeepChuniInsights198?.openAttendanceReport?.(...args);
};
window.openRivalCompare199=async function(...args){
 await ensureChunk198('insights198');
 return window.DeepChuniInsights198?.openRivalCompare?.(...args);
};
window.openShowcaseSettings199=async function(...args){
 await ensureChunk198('insights198');
 return window.DeepChuniInsights198?.openShowcaseSettings?.(...args);
};

// Single detail() wrapper that lazily loads encyclopedia + stories chunks on first song detail view
if(typeof detail==='function'){
 const detailBefore198=detail;
 detail=function(r){
  const res=detailBefore198.apply(this,arguments);
  try{
   if(!r)return res;
   const ticket=String(r.id)+':'+String(r.level_index);
   const dlg=document.getElementById('detailDialog');
   if(dlg)dlg.dataset.detailTicket198=ticket;
   const runEncyc=()=>{
    const box=document.getElementById('detailBody');
    if(box&&dlg?.open&&dlg.dataset.detailTicket198===ticket&&typeof window.compactDetailDialog158==='function'){
     window.compactDetailDialog158(box,r);
    }
   };
   const runStory=()=>{
    const box=document.getElementById('detailBody');
    if(box&&dlg?.open&&dlg.dataset.detailTicket198===ticket&&typeof window.mountDetailSongStory157==='function'){
     window.mountDetailSongStory157(box,r);
    }
   };
   if(typeof window.compactDetailDialog158==='function')runEncyc();
   else ensureChunk198('encyclopedia').then(runEncyc).catch(()=>{});
   if(typeof window.mountDetailSongStory157==='function')runStory();
   else if(window.isOriginalSong157?.(r))ensureChunk198('stories').then(runStory).catch(()=>{});
  }catch{}
  return res;
 };
}

// Pre-register lazy tool entries into Toolbox (HOME_TOOL_LIST) so all buttons appear immediately
if(typeof HOME_TOOL_LIST!=='undefined'&&Array.isArray(HOME_TOOL_LIST)){
 const registerLazyTool198=(tool,beforeId='feedback')=>{
  if(HOME_TOOL_LIST.some(x=>x.id===tool.id))return;
  const idx=HOME_TOOL_LIST.findIndex(x=>x.id===beforeId);
  if(idx>=0)HOME_TOOL_LIST.splice(idx,0,tool);
  else HOME_TOOL_LIST.push(tool);
 };
 // Keep classic familiar Toolbox top order; place newer insight & showcase tools cleanly near the bottom before 许愿箱
 registerLazyTool198({id:'storyArchive',homeId:'homeStoryArchive139',shortLabel:'角色故事',label:'角色故事',icon:'',desc:'官方全系列角色传记与世界观档案',run:()=>{document.getElementById('toolboxDialog')?.close();window.openStoryArchive139();}},'lookup');
 registerLazyTool198({id:'trophyGuide158',homeId:'homeTrophyGuide158',shortLabel:'称号查询',label:'称号查询',icon:'',desc:'3,400+ 全系列称号获取条件与拥有进度',run:()=>{document.getElementById('toolboxDialog')?.close();window.openTrophyGuide158();}},'lookup');
 registerLazyTool198({id:'songIntel158',homeId:'homeSongIntel158',shortLabel:'乐曲情报',label:'乐曲情报',icon:'',desc:'中日双语曲目背景、解禁与相关称号',run:()=>{document.getElementById('toolboxDialog')?.close();window.openSongIntelExplorer158();}},'lookup');
 registerLazyTool198({id:'attendance198',homeId:'homeAttendance198',shortLabel:'出勤战报',label:'今日出勤战报',icon:'',desc:'同步推新对比与竖版手机打卡图',run:()=>{document.getElementById('toolboxDialog')?.close();window.openAttendanceReport198();}},'feedback');
 registerLazyTool198({id:'rivals199',homeId:'homeRivals199',shortLabel:'劲敌踩头',label:'劲敌 1v1 踩头',icon:'',desc:'同谱胜负散点图对比与复仇待打',run:()=>{document.getElementById('toolboxDialog')?.close();window.openRivalCompare199();}},'feedback');
 registerLazyTool198({id:'showcase199',homeId:'homeShowcase199',shortLabel:'个人展柜',label:'公开个人展柜',icon:'',desc:'自定义专属分享主页与 3 首生涯代表作',run:()=>{document.getElementById('toolboxDialog')?.close();window.openShowcaseSettings199();}},'feedback');
}
})();
