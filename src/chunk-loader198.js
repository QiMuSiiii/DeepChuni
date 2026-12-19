// DeepChuni v198: Per-Theme/Feature CSS Loader & Native ESM import() Lazy Chunk Orchestrator
(function(){
'use strict';
if(typeof window==='undefined'||typeof document==='undefined')return;

const SPLIT_THEME_SET198=new Set(['luminous','sun','new','crystal','amazon','star','air','origin']);
const SCRIPT_CHUNKS198=new Set(['export','community','tools','creator-search','import']);
const CHUNK_CSS_MAP198={
 arcade:'arcade',
 mp:'mp',
 encyclopedia:'encyclopedia',
 stories:'stories',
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
    // Only deduplicate in-flight requests. A later theme switch removes this link.
    cssPromises198.delete(key);
    if(document.body?.dataset.artTheme!==name){next.remove();resolve(false);return;}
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

function loadClassicScript198(url){
 return new Promise((resolve,reject)=>{
  const s=document.createElement('script');
  s.src=url;
  s.async=false;
  s.onload=()=>resolve(true);
  s.onerror=()=>{s.remove();reject(new Error('Chunk script load failed: '+url));};
  document.head.appendChild(s);
 });
}

function ensureChunk198(name){
 if(!name||!assetRevs198().chunks?.[name])return Promise.resolve(false);
 if(loadedChunks198.has(name))return Promise.resolve(true);
 if(chunkPromises198.has(name))return chunkPromises198.get(name);
 const cssName=CHUNK_CSS_MAP198[name];
 const cssTask=cssName?ensureCss198(cssName):Promise.resolve(true);
 const depTask=(name==='qqbot-render'||name==='insights198')&&assetRevs198().chunks?.export
  ?ensureChunk198('export')
  :Promise.resolve(true);
 const url=chunkHref198(name);
 const jsTask=depTask.then(()=>{
  const loader=SCRIPT_CHUNKS198.has(name)?loadClassicScript198(url):import(url);
  return loader;
 }).then(()=>{
  loadedChunks198.add(name);
  if(name==='export'&&typeof window.openProfileCardMaker==='function'&&!window.openProfileCardMaker.__dcPcmWrapped){
   const realPcm=window.openProfileCardMaker;
   const wrapped=function(...args){
    const guard=window.__dcLazyToolGuard198||null;
    return ensureCss198('pcm','pcmCss198').then(()=>{
     if(guard?.cancelled)return;
     return realPcm.apply(this,args);
    });
   };
   wrapped.__dcPcmWrapped=true;
   window.openProfileCardMaker=wrapped;
  }
  if(name==='community'&&typeof window.__dcHookCommunity105==='function'){
   window.__dcHookCommunity105();
  }
  if(name==='tools'&&typeof window.__dcHookTools105==='function'){
   window.__dcHookTools105();
  }
  if(name==='creator-search'&&window.__dcPendingCreatorOverrides222&&typeof window.applyCreatorAliasOverrides222==='function'){
   window.applyCreatorAliasOverrides222(window.__dcPendingCreatorOverrides222);
  }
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
// Eagerly load qqbot-render ONLY inside headless /qq-bot/render page when not preloaded by HTML tag
if(globalThis.location?.pathname==='/qq-bot/render'&&!document.querySelector('script[src*="/chunks/qqbot-render.js"]')){
 ensureChunk198('qqbot-render').catch(err=>console.error('qqbot-render chunk load failed',err));
}

// Lazy stubs for Canvas Export & Profile Card Maker (chunks/export.js)
if(typeof window.openShareExport!=='function'){
 const shareExportStub198=async function(...args){
  const guard=window.__dcLazyToolGuard198||null;
  if(typeof window.ensureLiveFittedConstantsClient188==='function')window.ensureLiveFittedConstantsClient188().catch(()=>{});
  await ensureChunk198('export');
  if(guard?.cancelled)return;
  if(typeof window.openShareExport==='function'&&window.openShareExport!==shareExportStub198){
   return window.openShareExport(...args);
  }
 };
 window.openShareExport=shareExportStub198;
}
if(typeof window.isWeChatOrQQBrowser127!=='function'){
 window.isWeChatOrQQBrowser127=function(){
  return /MicroMessenger|QQ\/|MQQBrowser/i.test(String(navigator.userAgent||''));
 };
}
for(const fnName of ['shareExportRender','levelExportRender99','constTableExportRender126']){
 if(typeof window[fnName]!=='function'){
  const renderStub198=async function(...args){
   await ensureChunk198('export');
   if(typeof window[fnName]==='function'&&window[fnName]!==renderStub198){
    return window[fnName](...args);
   }
  };
  window[fnName]=renderStub198;
 }
}
if(typeof window.openWeChatLongPressOverlay127!=='function'){
 const wcOverlayStub198=async function(...args){
  await ensureChunk198('export');
  if(typeof window.openWeChatLongPressOverlay127==='function'&&window.openWeChatLongPressOverlay127!==wcOverlayStub198){
   return window.openWeChatLongPressOverlay127(...args);
  }
 };
 window.openWeChatLongPressOverlay127=wcOverlayStub198;
}
if(typeof window.openProfileCardMaker!=='function'){
 const pcmStub198=async function(...args){
  const guard=window.__dcLazyToolGuard198||null;
  await Promise.all([ensureCss198('pcm','pcmCss198'),ensureChunk198('export')]);
  if(guard?.cancelled)return;
  if(typeof window.openProfileCardMaker==='function'&&window.openProfileCardMaker!==pcmStub198){
   return window.openProfileCardMaker(...args);
  }
 };
 window.openProfileCardMaker=pcmStub198;
}else if(!window.openProfileCardMaker.__dcPcmWrapped){
 const origPcm198=window.openProfileCardMaker;
 const wrappedPcm198=function(){
  const args=arguments;
  const guard=window.__dcLazyToolGuard198||null;
  return ensureCss198('pcm','pcmCss198').then(()=>{
   if(guard?.cancelled)return;
   return origPcm198.apply(this,args);
  });
 };
 wrappedPcm198.__dcPcmWrapped=true;
 window.openProfileCardMaker=wrappedPcm198;
}

// Lazy stubs for Community / External Stats (chunks/community.js)
if(typeof window.ensureChunirec108!=='function'){
 const recStub198=async function(...args){
  await ensureChunk198('community');
  if(typeof window.ensureChunirec108==='function'&&window.ensureChunirec108!==recStub198){
   return window.ensureChunirec108(...args);
  }
 };
 window.ensureChunirec108=recStub198;
}
if(typeof window.ensureSupportBand108!=='function'){
 const supStub198=async function(...args){
  await ensureChunk198('community');
  if(typeof window.ensureSupportBand108==='function'&&window.ensureSupportBand108!==supStub198){
   return window.ensureSupportBand108(...args);
  }
 };
 window.ensureSupportBand108=supStub198;
}
if(typeof window.resetChunirecSearch91!=='function'){
 window.resetChunirecSearch91=function(){};
}
if(typeof window.renderCommunityPage!=='function'){
 const communityStub198=function(){
  if(typeof window.ensureLiveFittedConstantsClient188==='function')window.ensureLiveFittedConstantsClient188().catch(()=>{});
  const panel=document.getElementById('chunirecPanel');
  if(panel&&!panel.innerHTML.trim())panel.innerHTML='<div class="empty">正在加载统计模块…</div>';
  return ensureChunk198('community').then(()=>{
   if(typeof window.renderCommunityPage==='function'&&window.renderCommunityPage!==communityStub198){
    if(typeof tab==='undefined'||tab==='community')return window.renderCommunityPage();
   }
  }).catch(err=>{
   if(panel){
    const msg=typeof window.friendlyErrorMessage==='function'?window.friendlyErrorMessage(err,'统计模块加载失败，请重试'):'统计模块加载失败，请重试';
    panel.innerHTML='<div class="empty" role="alert">'+msg+'</div>';
   }
  });
 };
 communityStub198.__dcLazyStub198=true;
 window.renderCommunityPage=communityStub198;
}

// Lazy stubs for Recommendation / Random Set Dialogs (chunks/tools.js)
for(const fnName of ['openRecommendations','openRandomSet']){
 if(typeof window[fnName]!=='function'){
  const toolStub198=async function(...args){
   const guard=window.__dcLazyToolGuard198||null;
   await ensureChunk198('tools');
   if(guard?.cancelled)return;
   if(typeof window[fnName]==='function'&&window[fnName]!==toolStub198){
    return window[fnName](...args);
   }
  };
  toolStub198.__dcLazyStub198=true;
  window[fnName]=toolStub198;
 }
}

// Lazy stubs for CSV / JSON Score Import & Review (chunks/import.js)
for(const fnName of ['importScoreFile','importScoreCSV','importScoreJSON','reviewFileImport','undoLastFileImport','saveLocalFileToAccount']){
 if(typeof window[fnName]!=='function'){
  const impStub198=async function(...args){
   await ensureChunk198('import');
   if(typeof window[fnName]==='function'&&window[fnName]!==impStub198){
    return window[fnName](...args);
   }
  };
  impStub198.__dcLazyStub198=true;
  window[fnName]=impStub198;
 }
}

// Lazy pinyin-pro, creator-search & /api/pinyin index: load strictly on first search focus/input (zero first-load overhead)
let pinyinWarmStarted198=false;
let creatorSearchWarmStarted198=false;
function warmPinyin198(){
 if(typeof window.ensurePinyinData==='function')window.ensurePinyinData().catch(()=>{});
 if(!creatorSearchWarmStarted198&&typeof window.creatorSearchMatch103!=='function'&&assetRevs198().chunks?.['creator-search']){
  creatorSearchWarmStarted198=true;
  ensureChunk198('creator-search').then(()=>{
   if(typeof searchIndex!=='undefined'&&searchIndex instanceof Map)searchIndex.clear();
   if(typeof musicQueries104!=='undefined'&&musicQueries104 instanceof Map)musicQueries104.clear();
   if(typeof aliasVersion173==='number')aliasVersion173++;
   if(typeof resetChunirecSearch91==='function')resetChunirecSearch91();
   if(typeof $==='function'&&$('#searchInput')?.value?.trim()&&typeof render==='function')render();
  }).catch(()=>{creatorSearchWarmStarted198=false;});
 }
 if(pinyinWarmStarted198||globalThis.pinyinPro?.pinyin)return;
 pinyinWarmStarted198=true;
 ensureChunk198('pinyin').then(()=>{
  if(typeof searchIndex!=='undefined'&&searchIndex instanceof Map)searchIndex.clear();
  if(typeof aliasVersion173==='number')aliasVersion173++;
  if(typeof resetChunirecSearch91==='function')resetChunirecSearch91();
  if(typeof $==='function'&&$('#searchInput')?.value?.trim()&&typeof render==='function')render();
 }).catch(()=>{pinyinWarmStarted198=false;});
}
window.warmPinyin198=warmPinyin198;
const maybeWarmPinyin198=e=>{
 const el=e.target;
 if(!el||el.tagName!=='INPUT')return;
 if(el.type==='search'||el.id==='searchInput'||el.id==='calcSongSearch'||el.id==='cvSearchInput151'||el.id==='wdInput151')warmPinyin198();
};
document.addEventListener('focusin',maybeWarmPinyin198,{passive:true});
document.addEventListener('input',maybeWarmPinyin198,{passive:true});

// Transparent async stubs for lazily-split modules (replaced in-place once chunk executes)
function makeLazyDialogStub198(chunkName,globalKey){
 const stub=async function(...args){
  const guard=window.__dcLazyToolGuard198||null;
  await ensureChunk198(chunkName);
  if(guard?.cancelled)return;
  if(typeof window[globalKey]==='function'&&window[globalKey]!==stub){
   return window[globalKey](...args);
  }
 };
 return stub;
}
if(typeof window.openTrophyGuide158!=='function'){
 window.openTrophyGuide158=makeLazyDialogStub198('encyclopedia','openTrophyGuide158');
}
if(typeof window.openSongIntelExplorer158!=='function'){
 window.openSongIntelExplorer158=makeLazyDialogStub198('encyclopedia','openSongIntelExplorer158');
}
if(typeof window.fetchSongIntelById158!=='function'){
 const fetchIntelStub=async function(...args){
  await ensureChunk198('encyclopedia');
  if(typeof window.fetchSongIntelById158==='function'&&window.fetchSongIntelById158!==fetchIntelStub)return window.fetchSongIntelById158(...args);
  return null;
 };
 window.fetchSongIntelById158=fetchIntelStub;
}
if(typeof window.ensureStoryIndex139!=='function'){
 const ensureStoryStub=async function(...args){
  await ensureChunk198('stories');
  if(typeof window.ensureStoryIndex139==='function'&&window.ensureStoryIndex139!==ensureStoryStub)return window.ensureStoryIndex139(...args);
  return null;
 };
 window.ensureStoryIndex139=ensureStoryStub;
}
if(typeof window.openStoryArchive139!=='function'){
 window.openStoryArchive139=makeLazyDialogStub198('stories','openStoryArchive139');
}
if(typeof window.resolveSongStoryEntries157!=='function'){
 const resolveStoryStub=async function(...args){
  await ensureChunk198('stories');
  if(typeof window.resolveSongStoryEntries157==='function'&&window.resolveSongStoryEntries157!==resolveStoryStub)return window.resolveSongStoryEntries157(...args);
  return [];
 };
 window.resolveSongStoryEntries157=resolveStoryStub;
}
if(typeof window.isOriginalSong157!=='function'){
 window.isOriginalSong157=function(song){
  if(!song)return false;
  const g=String(song.genre||song.genreLabel||'');
  return /原创|original/i.test(g);
 };
}
if(typeof window.mountConstantHistoryChart143!=='function'){
 const mountChStub=async function(container,row){
  await ensureChunk198('ch143');
  if(typeof window.mountConstantHistoryChart143==='function'&&window.mountConstantHistoryChart143!==mountChStub)return window.mountConstantHistoryChart143(container,row);
 };
 window.mountConstantHistoryChart143=mountChStub;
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
 const guard=window.__dcLazyToolGuard198||null;
 await ensureChunk198('insights198');
 if(guard?.cancelled)return;
 return window.DeepChuniInsights198?.openAttendanceReport?.(...args);
};
window.openRivalCompare199=async function(...args){
 const guard=window.__dcLazyToolGuard198||null;
 await ensureChunk198('insights198');
 if(guard?.cancelled)return;
 return window.DeepChuniInsights198?.openRivalCompare?.(...args);
};
window.openShowcaseSettings199=async function(...args){
 const guard=window.__dcLazyToolGuard198||null;
 await ensureChunk198('insights198');
 if(guard?.cancelled)return;
 return window.DeepChuniInsights198?.openShowcaseSettings?.(...args);
};

// DeepChuni v223: Flat 4-Tab Song Detail Organizer (#detailDialog)
// Zero card-in-card nesting, sticky compact Hero + inline Difficulty Switcher + CHUNITHM Note Color Bar + Unified 22-Edition Constant Track
let dt223LastSongId=null;
let dt223ActiveTab='score';

function escDt223(v){
 return String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
}

function organizeDetailDialog223(box,r){
 if(!box||!r)return;
 const dlg=document.getElementById('detailDialog');
 if(dlg)dlg.classList.add('detail-dialog223');

 const isWE=Number(r.level_index)===5;
 const diffIdx=Number(r.level_index);
 const DIFF_NAMES223=['BASIC','ADVANCED','EXPERT','MASTER','ULTIMA',"WORLD'S END"];
 const DIFF_SHORT223=['BAS','ADV','EXP','MAS','ULT','WE'];
 const DIFF_COLORS223=['#16a34a','#ea580c','#e11d48','#9333ea','#1e293b','#0284c7'];
 const diffColor=DIFF_COLORS223[diffIdx]||'#6366f1';
 const diffLabel=DIFF_NAMES223[diffIdx]||"WORLD'S END";
 const officialConst=Number.isFinite(r.origConstant)?r.origConstant:r.constant;
 const verText=(typeof catalog==='object'&&catalog?.versions?.find(v=>v.version===r.version)?.title)||r.version||(isWE?"WORLD'S END":'');
 const genreText=r.genre?(typeof genreDisplayLabel108==='function'?genreDisplayLabel108(r.genre):r.genre):'';

 // Harvest live DOM nodes so every existing event listener & ID stays 100% intact
 const deletedBanner=box.querySelector('.deleted-detail-banner107');
 const headWrap=box.querySelector('.detail-chart-head91');
 const grid=box.querySelector('.detailgrid');
 const lampImgs=[...box.querySelectorAll('img.markimg')];
 const actionsRow=box.querySelector('.detail-actions');
 const diffRecords=box.querySelector('.difficulty-records');
 const editManualBtn=box.querySelector('#editManualChart');
 const detailEditScoreWrap=box.querySelector('.detail-score-editor');
 const detailEditBtn=box.querySelector('#detailEditScore');
 const todoBtn=box.querySelector('#detailTodoBtn105');
 const histBtn=box.querySelector('#chartHistory79');
 const useInCalcBtn=box.querySelector('#useInCalculator');
 const constHistSec=box.querySelector('#constantHistory143');
 const constNote=box.querySelector('.constant-history-note');
 const insightDetails=[...box.querySelectorAll('.insight-detail')];
 const sampleStatsSec=box.querySelector('#detailSampleStats');
 const tolSec=insightDetails.find(el=>el!==sampleStatsSec)||null;
 const notePs=[...box.querySelectorAll(':scope > p.note')].filter(p=>p.textContent.trim());
 const extraSpans=[...box.querySelectorAll('.detail-extra span')].map(s=>s.textContent.trim()).filter(Boolean);
 const opStatusText=extraSpans[3]||'';
 const songAliases=(typeof aliasIndex!=='undefined'&&aliasIndex?.get)?(aliasIndex.get(Number(r.id))||[]):[];

 // Apply official CHUNITHM rank tone to .detailgrid cell 2
 if(grid){
  if(isWE)grid.classList.add('is-we-grid158');
  const rankB=grid.children?.[1]?.querySelector('b');
  if(rankB){
   const rk=r.played&&typeof rankOf==='function'?String(rankOf(r)||'').toLowerCase():'';
   rankB.classList.add('rank-tone158',rk?'rank-'+rk:'rank-none');
  }
 }

 // Tighten primary action button labels
 const lbBtn=actionsRow?.querySelector('#detailToLbBtn107');
 if(lbBtn&&lbBtn.textContent.includes('查看该谱面排行榜'))lbBtn.textContent='谱面排行榜';

 // Compact inline difficulty switcher pills (2-line structured: LV + lamp on line 1, clean score on line 2 — zero truncation!)
 if(diffRecords){
  const diffBtns=[...diffRecords.querySelectorAll(':scope > .btn')];
  diffRecords.dataset.diffCount=String(diffBtns.length);
  diffBtns.forEach(btn=>{
   const keyAttr=btn.dataset.detailKey||'';
   const di=Number(keyAttr.split(':')[1]);
   const shortName=DIFF_SHORT223[di]||'DIFF';
   btn.dataset.diffIdx=String(Number.isFinite(di)?di:3);
   const rawTxt=(btn.innerText||btn.textContent||'').replace(/\r/g,'').trim();
   const lines=rawTxt.split('\n').map(x=>x.trim()).filter(Boolean);
   const headLine=(lines[0]||shortName)
    .replace(/\bBASIC\b/g,'BAS')
    .replace(/\bADVANCED\b/g,'ADV')
    .replace(/\bEXPERT\b/g,'EXP')
    .replace(/\bMASTER\b/g,'MAS')
    .replace(/\bULTIMA\b/g,'ULT')
    .replace(/\bWORLD'S END\b/g,'WE');
   let subLine=(lines[1]||'未游玩')
    .replace(/\balljusticecritical\b/gi,'AJC')
    .replace(/\balljustice\b/gi,'AJ')
    .replace(/\bfullcombo\b/gi,'FC')
    .replace(/未取得分数\s*·\s*—/g,'未游玩')
    .replace(/\s*·\s*—$/g,'');
   let lampTag='';
   const lampMatch=subLine.match(/\s*·\s*(AJC|AJ|FC)\b/i);
   if(lampMatch){
    lampTag=lampMatch[1].toUpperCase();
    subLine=subLine.replace(lampMatch[0],'').trim();
   }
   btn.innerHTML=`<span class="dt223-dp-top"><b class="dt223-dp-lv">${escDt223(headLine)}</b>${lampTag?`<i class="dt223-dp-lamp is-${lampTag.toLowerCase()}">${lampTag}</i>`:''}</span>`
    +`<span class="dt223-dp-sc">${escDt223(subLine||'未游玩')}</span>`;
   btn.setAttribute('aria-label',`${shortName} 难度切换`);
  });
 }

 // Determine active tab (keep active tab across same-song difficulty switches!)
 const availTabs=isWE?['score','chart','intel']:['score','chart','history','intel'];
 if(dt223LastSongId!==r.id){
  dt223LastSongId=r.id;
  dt223ActiveTab='score';
 }else if(!availTabs.includes(dt223ActiveTab)){
  dt223ActiveTab='score';
 }

 const shell=document.createElement('div');
 shell.className='dt223-shell';
 shell.style.setProperty('--dt-diff',diffColor);

 // Capture live theme official scene artwork for subtle opaque-backed atmosphere (respects copyright-safe & Clean UI)
 const safeArt=document.documentElement.dataset.copyrightSafe==='1'||document.body.dataset.uiStyle==='clean';
 let sceneBgImg='none';
 if(!safeArt){
  const sceneEl=document.querySelector('.xvx-scene');
  if(sceneEl){
   try{
    const bg=getComputedStyle(sceneEl).backgroundImage||'';
    if(bg&&bg!=='none')sceneBgImg=bg;
   }catch{}
  }
 }
 const sceneBackdrop=document.createElement('div');
 sceneBackdrop.className='dt223-scene-bg';
 sceneBackdrop.setAttribute('aria-hidden','true');
 if(sceneBgImg!=='none')sceneBackdrop.style.backgroundImage=sceneBgImg;

 // 1. Integrated CHUNITHM Atmospheric Song Stage Hero (merged title + jacket glow + floating close clearance)
 const hero=document.createElement('div');
 hero.className='dt223-hero';
 if(deletedBanner)hero.append(deletedBanner);

 const jacketImg=headWrap?.querySelector('img.jacket')||document.createElement('img');
 const jacketSrc=jacketImg.getAttribute('src')||`/jacket/${Number(r.jacket||r.id)}?v=90`;
 if(!jacketImg.getAttribute('src')){
  jacketImg.className='jacket detail-jacket91';
  jacketImg.src=jacketSrc;
  jacketImg.alt=`${r.title||''} 曲绘`;
 }
 jacketImg.width=76;jacketImg.height=76;

 const heroStage=document.createElement('div');
 heroStage.className='dt223-hero-stage';
 const heroBg=document.createElement('div');
 heroBg.className='dt223-hero-bg';
 heroBg.setAttribute('aria-hidden','true');
 if(!safeArt&&jacketSrc)heroBg.style.backgroundImage=`url("${jacketSrc.replace(/"/g,'%22')}")`;

 const heroTop=document.createElement('div');
 heroTop.className='dt223-hero-top';
 const jacketBox=document.createElement('div');
 jacketBox.className='dt223-jacket-box';
 jacketBox.append(jacketImg);

 const heroMeta=document.createElement('div');
 heroMeta.className='dt223-hero-meta';
 const constBadgeText=isWE
  ?`WE ${r.level||''}`.trim()
  :`${diffLabel} ${r.level||''} · ${Number.isFinite(officialConst)?officialConst.toFixed(1):'未知'}`;
 heroMeta.innerHTML=`<h2 class="dt223-stage-title" id="dt223StageTitle"${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(r.title):''}>${escDt223(r.title||'谱面详情')}</h2>`
  +`<div class="dt223-hero-badges"><span class="dt223-diff-tag is-d${diffIdx}">${escDt223(constBadgeText)}</span><span class="dt223-hero-lamps"></span></div>`
  +`<div class="dt223-hero-artist"${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(r.artist):''}>${escDt223(r.artist||'—')}</div>`
  +`<div class="dt223-hero-sub">${escDt223(verText)}${genreText?' · '+escDt223(genreText):''}</div>`;
 const lampHost=heroMeta.querySelector('.dt223-hero-lamps');
 lampImgs.forEach(img=>lampHost.append(img));
 heroTop.append(jacketBox,heroMeta);
 heroStage.append(heroBg,heroTop);
 hero.append(heroStage);

 if(grid){
  const kpiWrap=document.createElement('div');
  kpiWrap.className='dt223-hero-kpi';
  kpiWrap.append(grid);
  hero.append(kpiWrap);
 }
 if(diffRecords){
  const diffHost=document.createElement('div');
  diffHost.className='dt223-hero-diffs';
  diffHost.append(diffRecords);
  hero.append(diffHost);
 }

 // 2. Theme-Linked Arcade Prism 4-Tab Bar (with crisp 13px vector icons)
 const TAB_ICONS223={
  score:'<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path fill="currentColor" d="M8 1.4l1.95 3.95 4.35.63-3.15 3.07.74 4.33L8 11.33l-3.89 2.05.74-4.33L1.7 5.98l4.35-.63L8 1.4z"/></svg>',
  chart:'<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path fill="currentColor" d="M2 11.5h2.4V14H2zm3.2-4h2.4V14H5.2zm3.2-3.5h2.4V14H8.4zm3.2 2.2H14V14h-2.4z"/></svg>',
  history:'<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M2 11.5l3.5-3.8 3 2.3L14 4.2M10.8 4.2H14v3.2"/></svg>',
  intel:'<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path fill="currentColor" d="M8 1.5a6.5 6.5 0 100 13 6.5 6.5 0 000-13zm0 2.6a1 1 0 110 2 1 1 0 010-2zm1.2 7.6H6.8v-1.2h.6V7.7h-.6V6.5h1.8v4h.6v1.2z"/></svg>'
 };
 const tabDefs=[
  {id:'score',label:'成绩与推分'},
  {id:'chart',label:'谱面与物量'},
  ...(!isWE?[{id:'history',label:'定数变迁'}]:[]),
  {id:'intel',label:'情报与称号'}
 ];
 const tablistWrap=document.createElement('div');
 tablistWrap.className='dt223-tabs-dock';
 const tablist=document.createElement('div');
 tablist.className='dt223-tabs';
 tablist.setAttribute('role','tablist');
 tablist.setAttribute('aria-label','谱面详情分区');
 tablist.innerHTML=tabDefs.map(t=>{
  const on=t.id===dt223ActiveTab;
  return `<button type="button" class="dt223-tab" id="dt223Tab_${t.id}" role="tab" aria-selected="${on?'true':'false'}" tabindex="${on?'0':'-1'}" data-dt223-tab="${t.id}">${TAB_ICONS223[t.id]||''}<span>${t.label}</span></button>`;
 }).join('');
 tablistWrap.append(tablist);

 // 3. Scrollable Tab Panels (padding lives on inner wrapper so hidden="until-found" leaves 0px strip)
 const bodyArea=document.createElement('div');
 bodyArea.className='dt223-body';

 const makePanel=(id)=>{
  const panel=document.createElement('div');
  panel.className='dt223-panel';
  panel.id='dt223Panel_'+id;
  panel.setAttribute('role','tabpanel');
  panel.setAttribute('aria-labelledby','dt223Tab_'+id);
  panel.dataset.dt223Panel=id;
  if(id!==dt223ActiveTab)panel.hidden='until-found';
  const inner=document.createElement('div');
  inner.className='dt223-panel-inner';
  panel.append(inner);
  return {panel,inner};
 };

 // --- Panel 1: 成绩与推分 ---
 const pScore=makePanel('score');
 const fittedSlot=document.createElement('div');
 fittedSlot.className='dt223-fitted-slot';
 pScore.inner.append(fittedSlot);
 notePs.forEach(p=>{p.classList.add('dt223-play-note');pScore.inner.append(p);});

 if(!isWE){
  const targets=[['SS',1000000,'ss'],['SS+',1005000,'ssp'],['SSS',1007500,'sss'],['SSS+',1009000,'sssp']];
  const played=r.score!==null&&Number.isFinite(Number(r.score));
  const sc=played?Number(r.score):0;
  let nextPicked=false;
  const tgtSec=document.createElement('section');
  tgtSec.className='dt223-section dt223-card';
  tgtSec.innerHTML=`<div class="dt223-sec-head"><h3 class="dt223-sec-title">目标分差</h3><span class="dt223-sec-hint">${!played?'未游玩':sc>=1009000?'已达成全评级目标 ✓':'高亮为当前下一冲刺评级'}</span></div>`
   +`<div class="dt223-rank-grid">${targets.map(([lbl,val,rkCls])=>{
    const hit=played&&sc>=val;
    const isNext=played&&!hit&&!nextPicked;
    if(isNext)nextPicked=true;
    const gapTxt=!played?'未游玩':hit?'已达成 ✓':'-'+(val-sc).toLocaleString();
    return `<div class="dt223-rank-tile is-rk-${rkCls}${hit?' is-hit':''}${isNext?' is-next':''}" title="${lbl} 目标线 ${val.toLocaleString()}">`
     +`<span class="dt223-rk-badge">${lbl}</span>`
     +`<b class="dt223-rk-gap">${gapTxt}</b>`
     +`<small class="dt223-rk-line">${val.toLocaleString()}</small>`
     +`</div>`;
   }).join('')}</div>`;
  pScore.inner.append(tgtSec);
 }
 if(tolSec){tolSec.classList.add('dt223-section','dt223-card','dt223-flat-insight');pScore.inner.append(tolSec);}
 if(sampleStatsSec){sampleStatsSec.classList.add('dt223-section','dt223-card','dt223-flat-insight');pScore.inner.append(sampleStatsSec);}
 if(actionsRow){
  actionsRow.classList.add('dt223-actions');
  actionsRow.removeAttribute('style');
  pScore.inner.append(actionsRow);
 }
 const subActRow=document.createElement('div');
 subActRow.className='dt223-subactions';
 if(todoBtn)subActRow.append(todoBtn);
 if(detailEditBtn)subActRow.append(detailEditBtn);
 else if(editManualBtn)subActRow.append(editManualBtn);
 if(histBtn)subActRow.append(histBtn);
 if(subActRow.children.length)pScore.inner.append(subActRow);
 // Keep legacy compat buttons hidden-attached if not already placed so existing ID hooks never break
 const compatHold=document.createElement('div');
 compatHold.hidden=true;
 if(editManualBtn&&!editManualBtn.parentElement?.classList?.contains('dt223-subactions'))compatHold.append(editManualBtn);
 if(useInCalcBtn)compatHold.append(useInCalcBtn);
 if(detailEditScoreWrap&&detailEditBtn&&detailEditScoreWrap.contains(detailEditBtn)===false)detailEditScoreWrap.remove();
 if(compatHold.children.length)pScore.inner.append(compatHold);

 // --- Panel 2: 谱面与物量 ---
 const pChart=makePanel('chart');
 const notesRaw=r.notes;
 const totalNotes=typeof notesRaw==='number'?notesRaw:Number(notesRaw?.total)||0;
 const noteTypes=[
  {key:'tap',label:'TAP',color:'#fb7185',val:Number(notesRaw?.tap)||0},
  {key:'hold',label:'HOLD',color:'#f59e0b',val:Number(notesRaw?.hold)||0},
  {key:'slide',label:'SLIDE',color:'#3b82f6',val:Number(notesRaw?.slide)||0},
  {key:'air',label:'AIR',color:'#22c55e',val:Number(notesRaw?.air)||0},
  {key:'flick',label:'FLICK',color:'#ec4899',val:Number(notesRaw?.flick)||0}
 ];
 const sumBreakdown=noteTypes.reduce((s,x)=>s+x.val,0);
 const noteSec=document.createElement('section');
 noteSec.className='dt223-section dt223-card';
 if(sumBreakdown>0){
  const denom=totalNotes>0?totalNotes:sumBreakdown;
  noteSec.innerHTML=`<div class="dt223-sec-head"><h3 class="dt223-sec-title">物量分布</h3><b class="dt223-total-notes">总物量 ${denom.toLocaleString()}</b></div>`
   +`<div class="dt223-note-bar" aria-label="物量构成比例">${noteTypes.filter(n=>n.val>0).map(n=>`<span style="flex:${n.val} 0 0;background:${n.color}" title="${n.label} ${n.val.toLocaleString()} (${(n.val/denom*100).toFixed(1)}%)"></span>`).join('')}</div>`
   +`<div class="dt223-note-list">${noteTypes.map(n=>{
    const pct=denom>0?(n.val/denom*100).toFixed(1):'0.0';
    return `<div class="dt223-note-item"><span class="dt223-note-dot" style="background:${n.color}"></span><span class="dt223-note-k">${n.label}</span><b class="dt223-note-v">${n.val.toLocaleString()}</b><small class="dt223-note-p">${pct}%</small></div>`;
   }).join('')}</div>`;
 }else{
  noteSec.innerHTML=`<div class="dt223-sec-head"><h3 class="dt223-sec-title">谱面物量</h3><b class="dt223-total-notes">${totalNotes>0?totalNotes.toLocaleString():'未提供'}</b></div>`
   +`<p class="dt223-muted-note">当前曲库仅提供该谱面的总物量统计。</p>`;
 }
 pChart.inner.append(noteSec);

 const chartKv=document.createElement('section');
 chartKv.className='dt223-section dt223-card';
 const chartFacts=[
  ['BPM',r.bpm||'—'],
  ['谱师',r.note_designer||r.designer||'未提供'],
  ['官方定数',isWE?'不计定数':(Number.isFinite(officialConst)?officialConst.toFixed(1):'未知')],
  ...(opStatusText?[['OP 归属',opStatusText]]:[])
 ];
 chartKv.innerHTML=`<h3 class="dt223-sec-title">谱面规格</h3><dl class="dt223-kv">${chartFacts.map(([k,v])=>`<div><dt>${escDt223(k)}</dt><dd>${escDt223(v)}</dd></div>`).join('')}</dl>`;
 if(constNote)chartKv.append(constNote);
 pChart.inner.append(chartKv);

 const viewChartBtn=actionsRow?.querySelector('#detailViewChartBtn151');
 if(viewChartBtn){
  const viewerBox=document.createElement('div');
  viewerBox.className='dt223-viewer-cta';
  const mirrorBtn=document.createElement('button');
  mirrorBtn.type='button';
  mirrorBtn.className='btn gold dt223-open-chart-btn';
  mirrorBtn.textContent=viewChartBtn.textContent||'查看高清谱面';
  mirrorBtn.onclick=()=>viewChartBtn.click();
  viewerBox.append(mirrorBtn);
  pChart.inner.append(viewerBox);
 }

 // --- Panel 3: 定数变迁 (Unified All-22-Edition Track) ---
 let pHistory=null;
 if(!isWE){
  pHistory=makePanel('history');
  pHistory.inner.classList.add('dt223-history-slot');
  if(constHistSec)pHistory.inner.append(constHistSec);
 }

 // --- Panel 4: 情报与称号 (Flat KV + Story + Song Intel / Trophies) ---
 const pIntel=makePanel('intel');
 const metaSec=document.createElement('section');
 metaSec.className='dt223-section dt223-card';
 const metaPairs=[
  ['曲师',r.artist||'—'],
  ['收录版本',verText||'—'],
  ['乐曲分类',genreText||'—'],
  ['BPM',r.bpm||'—'],
  ['谱师',r.note_designer||r.designer||'未提供'],
  ...(songAliases.length?[['常用别名',songAliases.slice(0,12).join(' · ')]]:[])
 ];
 metaSec.innerHTML=`<h3 class="dt223-sec-title">乐曲档案</h3><dl class="dt223-kv">${metaPairs.map(([k,v])=>`<div><dt>${escDt223(k)}</dt><dd>${escDt223(v)}</dd></div>`).join('')}</dl>`;
 pIntel.inner.append(metaSec);

 const storySlot=document.createElement('div');
 storySlot.className='dt223-story-slot';
 const intelSlot=document.createElement('div');
 intelSlot.className='dt223-intel-slot';
 pIntel.inner.append(storySlot,intelSlot);

 bodyArea.append(pScore.panel,pChart.panel,...(pHistory?[pHistory.panel]:[]),pIntel.panel);
 shell.append(sceneBackdrop,hero,tablistWrap,bodyArea);
 box.innerHTML='';
 box.append(shell);

 // Tab selection controller (click + keyboard arrows + beforematch find-in-page sync)
 const tabBtns=[...tablist.querySelectorAll('[role="tab"]')];
 const panels=[...bodyArea.querySelectorAll('[role="tabpanel"]')];
 const selectTab=(nextId,moveFocus=false)=>{
  if(!availTabs.includes(nextId))return;
  dt223ActiveTab=nextId;
  tabBtns.forEach(btn=>{
   const on=btn.dataset.dt223Tab===nextId;
   btn.setAttribute('aria-selected',on?'true':'false');
   btn.tabIndex=on?0:-1;
   if(on&&moveFocus)btn.focus();
   if(on)try{btn.scrollIntoView({block:'nearest',inline:'nearest'});}catch{}
  });
  panels.forEach(p=>{
   const on=p.dataset.dt223Panel===nextId;
   if(on)p.hidden=false;
   else p.hidden='until-found';
  });
  bodyArea.scrollTop=0;
  if(nextId==='history'){
   const chSec=bodyArea.querySelector('#constantHistory143');
   if(chSec&&typeof window.alignConstantHistoryScroll143==='function'){
    window.alignConstantHistoryScroll143(chSec);
   }else if(!chSec&&typeof window.mountConstantHistoryChart143==='function'){
    window.mountConstantHistoryChart143(box,r);
   }
  }
 };

 tabBtns.forEach((btn,idx)=>{
  btn.addEventListener('click',()=>selectTab(btn.dataset.dt223Tab,false));
  btn.addEventListener('keydown',e=>{
   let targetIdx=-1;
   if(e.key==='ArrowRight')targetIdx=(idx+1)%tabBtns.length;
   else if(e.key==='ArrowLeft')targetIdx=(idx-1+tabBtns.length)%tabBtns.length;
   else if(e.key==='Home')targetIdx=0;
   else if(e.key==='End')targetIdx=tabBtns.length-1;
   if(targetIdx>=0){
    e.preventDefault();
    selectTab(tabBtns[targetIdx].dataset.dt223Tab,true);
   }
  });
 });
 panels.forEach(p=>{
  p.addEventListener('beforematch',()=>{
   if(p.dataset.dt223Panel)selectTab(p.dataset.dt223Panel,false);
  });
 });
}
window.organizeDetailDialog223=organizeDetailDialog223;

// Single detail() wrapper that organizes v223 4-tab layout & lazily loads encyclopedia + stories chunks
if(typeof detail==='function'){
 const detailBefore198=detail;
 detail=function(r){
  const res=detailBefore198.apply(this,arguments);
  try{
   if(!r)return res;
   const ticket=String(r.id)+':'+String(r.level_index);
   const dlg=document.getElementById('detailDialog');
   if(dlg)dlg.dataset.detailTicket198=ticket;
   const boxNow=document.getElementById('detailBody');
   if(boxNow)organizeDetailDialog223(boxNow,r);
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
 registerLazyTool198({id:'storyArchive',homeId:'homeStoryArchive139',shortLabel:'角色故事',label:'角色故事',icon:'',desc:'官方全系列角色传记与世界观档案',run:()=>window.openStoryArchive139()},'lookup');
 registerLazyTool198({id:'trophyGuide158',homeId:'homeTrophyGuide158',shortLabel:'称号查询',label:'称号查询',icon:'',desc:'3,400+ 全系列称号获取条件与拥有进度',run:()=>window.openTrophyGuide158()},'lookup');
 registerLazyTool198({id:'songIntel158',homeId:'homeSongIntel158',shortLabel:'乐曲情报',label:'乐曲情报',icon:'',desc:'中日双语曲目背景、解禁与相关称号',run:()=>window.openSongIntelExplorer158()},'lookup');
 // v222: Attendance report is now merged into the unified 成长记录与战报 center (id: 'growth'); openAttendanceReport198 stays exported for per-snapshot report triggers & tests.
 registerLazyTool198({id:'rivals199',homeId:'homeRivals199',shortLabel:'劲敌踩头',label:'劲敌 1v1 踩头',icon:'',desc:'同谱胜负散点图对比与复仇待打',run:()=>window.openRivalCompare199()},'feedback');
 registerLazyTool198({id:'showcase199',homeId:'homeShowcase199',shortLabel:'个人展柜',label:'公开个人展柜',icon:'',desc:'自定义专属分享主页与 3 首生涯代表作',run:()=>window.openShowcaseSettings199()},'feedback');
}
})();
