// DeepChuni v105: IndexedDB acceleration, cloud preferences, multi-source merging, To-Do queue, B50 sandbox, gap radar, JP 25000 preview, and Course Mode.
(function(){
'use strict';

const MERGE_KEY105='chuni-merge-strategy-105';
const PRIMARY_KEY105='chuni-merge-primary-105';
const PURE_CN_KEY105='chuni-pure-cn-105';
const DEFAULT_INCLUDE_DELETED_KEY313='chuni-default-include-deleted-313';
const GUEST_TODOS_KEY105='chuni-todos-guest-105';

let mergeStrategy105=read(MERGE_KEY105,'single');
if(!['single','best','primary_fill'].includes(mergeStrategy105))mergeStrategy105='single';
let mergePrimaryId105=read(PRIMARY_KEY105,'');
let pureCnOnly105=Boolean(read(PURE_CN_KEY105,false));
let defaultIncludeDeleted313=Boolean(read(DEFAULT_INCLUDE_DELETED_KEY313,false));
if(defaultIncludeDeleted313&&typeof libraryRegion==='string'&&typeof parseLibraryRegion164==='function'&&typeof composeLibraryRegion164==='function'){
 libraryRegion=composeLibraryRegion164(parseLibraryRegion164(libraryRegion).base,true);
}
// 曲目详情的待打按钮：统一轻量描边动作条，已加入时使用主题强调色浅底。
function detailTodoLabel105(added){return added?'已在待打':'加入待打';}
function readDefaultIncludeDeleted313(){
 return Boolean(defaultIncludeDeleted313);
}
function setDefaultIncludeDeleted313(on,{notify=true,syncCloud=true}={}){
 const flag=Boolean(on);
 defaultIncludeDeleted313=flag;
 try{localStorage.setItem(DEFAULT_INCLUDE_DELETED_KEY313,JSON.stringify(flag));}catch{}
 if(siteUser){
  siteUser.preferences={...(siteUser.preferences||{}),defaultIncludeDeleted:flag};
 }
 const curBase=typeof parseLibraryRegion164==='function'?parseLibraryRegion164(libraryRegion).base:'cn';
 const nextRegion=typeof composeLibraryRegion164==='function'?composeLibraryRegion164(curBase,flag):(flag?curBase+'_all':curBase);
 const regionChanged=libraryRegion!==nextRegion;
 libraryRegion=nextRegion;
 if($('#includeDeletedToggle164'))$('#includeDeletedToggle164').checked=flag;
 if($('#comboIncludeDeletedToggle313'))$('#comboIncludeDeletedToggle313').checked=flag;
 if($('#accountDefaultIncludeDeleted313'))$('#accountDefaultIncludeDeleted313').checked=flag;
 if(syncCloud)saveCloudPreferences105({defaultIncludeDeleted:flag,libraryRegion:nextRegion});
 if(regionChanged&&typeof changeQueryCatalog==='function')changeQueryCatalog();
 else if(typeof render==='function')render();
 if(notify&&typeof toast==='function'){
  toast(flag?'已默认包含删除曲（网页与 QQ 机器人同步生效）':'已恢复默认不含删除曲（网页与 QQ 机器人同步生效）');
 }
}
if(typeof window!=='undefined'){
 window.readDefaultIncludeDeleted313=readDefaultIncludeDeleted313;
 window.setDefaultIncludeDeleted313=setDefaultIncludeDeleted313;
}
let todos105=[];
let todosLoadedFor105=null;
let secondarySources105=new Map();
let secondaryFetching105=new Set();
let provenanceMap105=new Map();
let prefSyncTimer105=null;
let lastSyncedUser105=null;
let coursesCache105=null;
let coursesLoading105=false;
let versionSubTab105='trophies';
let courseVersionKey105=typeof libraryRegion==='string'&&libraryRegion==='cn'?'cn':'xverse';
let courseSearch105='';
let courseTierFilter105='all';
let coursePoolPicks105=new Map();
let customCourseTracks105=[];
let radarMode105='weak';
let radarTabView105='local';
let radarDiff105='3';
let radarLevel106='all';
let radarSort106='constant_desc';
let localSample105=null;
let sandboxMods105=[];
let detectedAppRev139='';

function buildRev105(){
 if(detectedAppRev139)return detectedAppRev139;
 try{
  if(typeof BUILD_INFO==='object'&&BUILD_INFO?.appRevision){detectedAppRev139=BUILD_INFO.appRevision;return detectedAppRev139;}
  const sc=typeof document!=='undefined'?document.querySelector('script[src*="/app.js"]'):null;
  const v=sc?new URL(sc.getAttribute('src'),location.origin).searchParams.get('v'):'';
  if(v){detectedAppRev139=v;return v;}
 }catch{}
 if(typeof CLIENT_ASSET_REVS141==='object'&&CLIENT_ASSET_REVS141?.story)return CLIENT_ASSET_REVS141.story;
 return 'v141';
}
if(typeof window!=='undefined')window.buildRev105=buildRev105;
function floorUnits105(v){
 return typeof ratingUnits==='function'?ratingUnits(v):(Number.isFinite(v)?Math.floor(Math.max(0,v)*100+1e-7):0);
}
function fmtRating2(v){return Number.isFinite(v)?(Math.floor(Math.max(0,v)*100+1e-7)/100).toFixed(2):'—';}
function fmtRating4(units){return (Number(units||0)/100).toFixed(2);}
function fmtB50Delta108(sim){
 if(!sim)return '0.0000';
 const denom=sim.scope?.legacy?30:50;
 const val=Number.isFinite(sim.deltaUnits)?Math.abs(sim.deltaUnits)/(denom*100):Math.abs(Number(sim.deltaRating)||0);
 return typeof opFixed==='function'?opFixed(val,4):val.toFixed(4);
}

// 2. IndexedDB static & source cache + sync auto-todo checkoff interception
if(typeof api==='function'){
 const apiBase105=api;
 const STATIC_PATHS105=new Set(['/api/catalog?fast=1','/api/catalog/base','/api/trophies','/api/profile-trophies','/api/pinyin','/api/courses','/api/maps','/api/deleted-songs','/api/avatars','/api/community/chunirec']);
 const isStaticPath=p=>STATIC_PATHS105.has(p)||/^\/api\/(?:catalog\/query|courses|maps|avatars|community\/chunirec(?:\?|$)|community\/chunisupport\?band=)/.test(p)||/^\/asset\/(?:chunithm-stor|sdvxin-charts151|chartle-slices151)/.test(p);
 const sourceMatch=p=>/^\/api\/sources\/([^/?#]+)$/.exec(p);

 api=async function(path,options={}){
  const method=String(options?.method||'GET').toUpperCase();
  const forceFresh=Boolean(options?._fresh);
  const fetchOpts=forceFresh?Object.fromEntries(Object.entries(options).filter(([k])=>k!=='_fresh')):options;
  if(method==='GET'&&window.idbCache105){
   if(isStaticPath(path)){
    const schedEpoch180=path.startsWith('/api/catalog')?releaseEpoch('cn'):'';
    const cacheKey=`static:${buildRev105()}${schedEpoch180?':'+schedEpoch180:''}:${path}`;
    if(!forceFresh){
     const hit=await window.idbCache105.get(cacheKey);
     if(hit?.data)return hit.data;
    }
    const fresh=await apiBase105(path,fetchOpts);
    window.idbCache105.set(cacheKey,{at:Date.now(),data:fresh});
    return fresh;
   }
   if(!forceFresh){
    const sm=sourceMatch(path);
    if(sm){
     const sid=decodeURIComponent(sm[1]);
     const meta=(typeof cloudSources!=='undefined'?cloudSources:[]).find(s=>String(s.id)===sid);
     if(meta){
      return window.idbCache105.cachedSource(meta,()=>apiBase105(path,fetchOpts));
     }
    }
   }
  }
  const result=await apiBase105(path,fetchOpts);
  if(method!=='GET'){
   if(/^\/api\/(?:sources|import\/file|account\/active-source)/.test(path))localSample105=null;
   if(window.idbCache105){
    const mutSource=/^\/api\/sources\/([^/?#]+)/.exec(path);
    if(mutSource)await window.idbCache105.invalidateSource(decodeURIComponent(mutSource[1]));
    if(path.startsWith('/api/manual-scores')&&current?.sourceId)await window.idbCache105.invalidateSource(current.sourceId);
   }
  }
  if(result&&Array.isArray(result.completedTodos)&&result.completedTodos.length){
   notifyCompletedTodos105(result.completedTodos);
   loadTodos105(true);
  }
  if(result&&Array.isArray(result.completedChallenges)&&result.completedChallenges.length){
   const desc=result.completedChallenges.slice(0,2).map(c=>`${c.title}（${c.tierName} · ${c.reward}）`).join('；');
   if(typeof toast==='function')toast('挑战课题已自动达成：'+desc+(result.completedChallenges.length>2?' 等':''));
   if(typeof renderHomeChallengeEntry==='function')renderHomeChallengeEntry(true);
  }
  if(result&&((Array.isArray(result.autoUnlockedSongs)&&result.autoUnlockedSongs.length)||(Array.isArray(result.autoUnlockedCharts)&&result.autoUnlockedCharts.length))){
   const songIds=result.autoUnlockedSongs||[],chartKeys=result.autoUnlockedCharts||[];
   const names=songIds.slice(0,3).map(id=>(typeof catalog==='object'&&catalog?.songs?.find(s=>Number(s.id)===Number(id))?.title)||('#'+id));
   const label=songIds.length?`已自动解禁 ${songIds.length} 首曲目（${names.join('、')}${songIds.length>3?' 等':''}）`:`已自动解禁 ${chartKeys.length} 张谱面`;
   if(typeof toast==='function')toast(label);
  }
  return result;
 };
}

function notifyCompletedTodos105(items){
 if(!items?.length)return;
 const names=items.slice(0,3).map(t=>chartTitle105(t.songId,t.difficulty)).join('、');
 const more=items.length>3?` 等 ${items.length} 项目标`:'';
 let box=$('#todoCelebrateToast105');
 if(box)box.remove();
 box=document.createElement('aside');
 box.id='todoCelebrateToast105';
 box.className='todo-celebrate105';
 box.setAttribute('role','status');
 box.innerHTML=`<strong>待打目标自动完成 ${items.length} 项</strong><span>${esc(names+more)}</span><button type="button">知道了</button>`;
 box.querySelector('button').onclick=()=>box.remove();
 document.body.append(box);
 setTimeout(()=>{if(box.isConnected)box.remove();},9000);
}

// 3. Cloud preferences roaming
const CLOUD_PREF_TS_KEY105='chuni-prefs-ts-105';
function collectCloudPrefs105(){
 const p=typeof preferences==='function'?preferences():{};
 return {
  shortcuts:read('chuni-home-shortcuts',null),
  cardMetric:typeof cardMetric==='string'?cardMetric:read('chuni-card-metric','rating'),
  sort:$('#sortSelect')?.value||read('chuni-score-sort','rating'),
  sortDirection:typeof scoreSortDirection==='string'?scoreSortDirection:read('chuni-score-direction','desc'),
  hideFriendCode:p.hideFriendCode!==false,
  artTheme:typeof readArtThemePreference==='function'?readArtThemePreference():'auto',
  lowMotion:read('chuni-low-motion',null),
  libraryRegion:typeof libraryRegion==='string'?libraryRegion:'cn',
  defaultIncludeDeleted:Boolean(defaultIncludeDeleted313||(typeof parseLibraryRegion164==='function'&&parseLibraryRegion164(libraryRegion).includeDeleted)),
  constantVersion:Number(typeof constantVersion!=='undefined'?constantVersion:24527)||24527,
  mergeStrategy:mergeStrategy105,
  mergePrimaryId:mergePrimaryId105||'',
  pureCnOnly:Boolean(pureCnOnly105),
  updatedAt:Date.now()
 };
}
function touchLocalPrefs105(){try{localStorage.setItem(CLOUD_PREF_TS_KEY105,String(Date.now()));}catch{} }
function saveCloudPreferences105(extra={}){
 touchLocalPrefs105();
 if(!siteUser)return;
 clearTimeout(prefSyncTimer105);
 const payload={...collectCloudPrefs105(),...extra};
 prefSyncTimer105=setTimeout(()=>{
  try{
   fetch('/api/account/preferences',{method:'PUT',credentials:'same-origin',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}).catch(()=>{});
  }catch{}
 },30);
}
function applyCloudPreferences105(prefs){
 if(!prefs||typeof prefs!=='object')return;
 const localTs=Number(localStorage.getItem(CLOUD_PREF_TS_KEY105)||0);
 const remoteTs=Number(prefs.updatedAt||0);
 if(localTs>0&&(!remoteTs||localTs>=remoteTs))return;
 try{
  if(Array.isArray(prefs.shortcuts)&&prefs.shortcuts.length){
   localStorage.setItem('chuni-home-shortcuts',JSON.stringify(prefs.shortcuts));
  }
  if(typeof prefs.cardMetric==='string'){
   cardMetric=prefs.cardMetric;
   localStorage.setItem('chuni-card-metric',JSON.stringify(prefs.cardMetric));
   if($('#cardMetric'))$('#cardMetric').value=prefs.cardMetric;
  }
  if(typeof prefs.sortDirection==='string'&&['asc','desc'].includes(prefs.sortDirection)){
   scoreSortDirection=prefs.sortDirection;
   localStorage.setItem('chuni-score-direction',JSON.stringify(scoreSortDirection));
  }
  if(typeof prefs.artTheme==='string'&&['auto','xvx','mate','luminous','sun','new','paradiselost','crystal','amazon','star','air','origin'].includes(prefs.artTheme)){
   localStorage.setItem('chuni-art-theme',prefs.artTheme);
   if(typeof applyVisualTheme==='function')applyVisualTheme();
  }
  if(Number.isInteger(prefs.constantVersion)&&prefs.constantVersion>0){
   localStorage.setItem('chuni-constant-version',String(prefs.constantVersion));
  }
  if(['single','best','primary_fill'].includes(prefs.mergeStrategy)){
   mergeStrategy105=prefs.mergeStrategy;
   localStorage.setItem(MERGE_KEY105,JSON.stringify(mergeStrategy105));
  }
  if(typeof prefs.mergePrimaryId==='string'){
   mergePrimaryId105=prefs.mergePrimaryId;
   localStorage.setItem(PRIMARY_KEY105,JSON.stringify(mergePrimaryId105));
  }
  if(typeof prefs.pureCnOnly==='boolean'){
   pureCnOnly105=prefs.pureCnOnly;
   localStorage.setItem(PURE_CN_KEY105,JSON.stringify(pureCnOnly105));
  }
  const hasRemoteDel313=typeof prefs.defaultIncludeDeleted==='boolean'||(typeof prefs.libraryRegion==='string'&&typeof parseLibraryRegion164==='function');
  if(hasRemoteDel313){
   const remoteDel=typeof prefs.defaultIncludeDeleted==='boolean'
    ?prefs.defaultIncludeDeleted
    :Boolean(parseLibraryRegion164(prefs.libraryRegion).includeDeleted);
   defaultIncludeDeleted313=remoteDel;
   localStorage.setItem(DEFAULT_INCLUDE_DELETED_KEY313,JSON.stringify(remoteDel));
   if(typeof parseLibraryRegion164==='function'&&typeof composeLibraryRegion164==='function'){
    const baseReg=parseLibraryRegion164(libraryRegion).base;
    const nextReg=composeLibraryRegion164(baseReg,remoteDel);
    if(nextReg!==libraryRegion){
     libraryRegion=nextReg;
     if(typeof changeQueryCatalog==='function')changeQueryCatalog();
    }
   }
  }
  if(prefs.hideFriendCode!==undefined&&typeof preferences==='function'&&current&&!current.empty){
   const curPref=preferences();
   if((curPref.hideFriendCode!==false)!==Boolean(prefs.hideFriendCode)){
    localStorage.setItem('chuni-pref-'+(current.key||'default'),JSON.stringify({...curPref,hideFriendCode:Boolean(prefs.hideFriendCode)}));
   }
  }
  if(remoteTs)localStorage.setItem(CLOUD_PREF_TS_KEY105,String(remoteTs));
 }catch{}
}

// 4. Multi-source score merge + provenance tracking
function sourceDisplayShort(s){
 if(!s)return '数据源';
 if(s.provider==='lxns')return '落雪';
 if(s.provider==='fish')return '水鱼';
 if(s.provider==='direct')return '直连';
 if(s.provider==='rinnet')return 'RinNET';
 if(s.provider==='shironet')return 'ShiroNet';
 if(s.provider==='munet')return 'MuNET';
 return s.provider==='json'?'JSON':s.provider==='csv'?'CSV':'数据源';
}
function isCnProberSource164(s){
 if(!s)return false;
 const prov=String(s.provider||'').toLowerCase();
 if(prov==='lxns'||prov==='fish')return true;
 if(prov==='direct'){
  const jc=String(s.jsonCatalog||s?.meta?.jsonCatalog||'').toLowerCase();
  return s.sourceTag!=='other'&&jc!=='jp'&&jc!=='jp_all'&&jc!=='intl'&&jc!=='intl_all';
 }
 return false;
}
function effectiveScoresStamp105(){
 const secParts=[];
 for(const [k,v] of secondarySources105.entries()){
  secParts.push(k+':'+(Array.isArray(v?.scores)?v.scores.length:0)+':'+(v?.scoreRevision??0));
 }
 secParts.sort();
 return [mergeStrategy105,mergePrimaryId105||'',pureCnOnly105?1:0,secParts.join(',')].join('~');
}
function syncPureCnForActivatedSource105(meta){
 if(!pureCnOnly105||!meta)return;
 if(!isCnProberSource164(meta)){
  pureCnOnly105=false;
  try{localStorage.setItem(PURE_CN_KEY105,'false');}catch{}
  saveCloudPreferences105({pureCnOnly:false});
 }
}
if(typeof window!=='undefined'){
 window.effectiveScoresStamp105=effectiveScoresStamp105;
 window.syncPureCnForActivatedSource105=syncPureCnForActivatedSource105;
}
function ensureSecondarySourcesLoaded(forceProbers=false){
 if(!siteUser||!Array.isArray(cloudSources)||!cloudSources.length)return;
 if(!forceProbers&&mergeStrategy105==='single'&&!pureCnOnly105)return;
 for(const s of cloudSources){
  if(current?.sourceId&&String(s.id)===String(current.sourceId))continue;
  if(pureCnOnly105&&!isCnProberSource164(s))continue;
  if(secondarySources105.has(String(s.id))||secondaryFetching105.has(String(s.id)))continue;
  secondaryFetching105.add(String(s.id));
  api('/api/sources/'+encodeURIComponent(s.id)).then(data=>{
   secondarySources105.set(String(s.id),data);
   if(typeof setRows==='function'){setRows();if(typeof render==='function')render();}
  }).catch(()=>{}).finally(()=>secondaryFetching105.delete(String(s.id)));
 }
}
if(typeof effectiveScores==='function'&&typeof mergeMultiSourceScores==='function'){
 const effectiveBase105=effectiveScores;
 effectiveScores=function(baseScores=current?.scores||[],account=current){
  provenanceMap105=new Map();
  const metaFor=id=>(Array.isArray(cloudSources)?cloudSources:[]).find(s=>String(s.id)===String(id));
  const curMeta=account?.sourceId?metaFor(account.sourceId):null;
  // Pure CN Prober mode (仅落雪/水鱼): strictly uses lxns &/or fish prober scores, excluding CSV/JSON & manual edits!
  if(pureCnOnly105&&siteUser&&Array.isArray(cloudSources)&&cloudSources.length){
   ensureSecondarySourcesLoaded(true);
   const proberEntries=[];
   if(curMeta&&isCnProberSource164(curMeta)){
    proberEntries.push({
     sourceId:String(curMeta.id),
     sourceName:sourceDisplayShort(curMeta),
     sourceTag:curMeta.sourceTag||'cn_arcade',
     scores:Array.isArray(account?.scores)?account.scores:(Array.isArray(baseScores)?baseScores:[])
    });
   }
   for(const s of cloudSources){
    if(!isCnProberSource164(s))continue;
    if(curMeta&&String(s.id)===String(curMeta.id))continue;
    if(proberEntries.length&&mergeStrategy105==='single')continue;
    const cached=secondarySources105.get(String(s.id));
    if(cached?.scores){
     proberEntries.push({
      sourceId:String(s.id),
      sourceName:sourceDisplayShort(s),
      sourceTag:s.sourceTag||'cn_arcade',
      scores:cached.scores
     });
    }
   }
   if(!proberEntries.length){
    return Array.isArray(account?.scores)?account.scores:(Array.isArray(baseScores)?baseScores:[]);
   }
   if(proberEntries.length===1)return proberEntries[0].scores;
   const activeId=String(mergePrimaryId105||proberEntries[0].sourceId);
   proberEntries.sort((a,b)=>(a.sourceId===activeId?-1:b.sourceId===activeId?1:0));
   const merged=mergeMultiSourceScores(proberEntries[0],proberEntries.slice(1),mergeStrategy105==='primary_fill'?'primary_fill':'best');
   for(const r of merged){
    if(r.mergedFromSecondary||r.mergedLampFrom){
     provenanceMap105.set(r.id+':'+r.level_index,{name:r.mergedSourceName,tag:r.mergedSourceTag,lampFrom:r.mergedLampFrom});
    }
   }
   return merged;
  }
  if(!siteUser||!account?.sourceId||mergeStrategy105==='single'||!Array.isArray(cloudSources)||cloudSources.length<2){
   return effectiveBase105(baseScores,account);
  }
  const activeId=String(mergePrimaryId105||account.sourceId);
  ensureSecondarySourcesLoaded();
  const buildPrepared=(scoresArr,srcObj,meta)=>{
   const withOv=typeof applyScoreOverrides==='function'&&srcObj?applyScoreOverrides(scoresArr,srcObj.scoreOverrides||{}):scoresArr;
   return {
    sourceId:String(meta?.id||srcObj?.sourceId||''),
    sourceName:sourceDisplayShort(meta||srcObj?.meta),
    sourceTag:meta?.sourceTag||'cn_arcade',
    scores:withOv
   };
  };
  const allEntries=[];
  allEntries.push(buildPrepared(account.scores||baseScores,account,curMeta));
  for(const s of cloudSources){
   if(String(s.id)===String(account.sourceId))continue;
   const cached=secondarySources105.get(String(s.id));
   if(cached?.scores)allEntries.push(buildPrepared(cached.scores,cached,s));
  }
  if(allEntries.length<2)return effectiveBase105(baseScores,account);
  allEntries.sort((a,b)=>(a.sourceId===activeId?-1:b.sourceId===activeId?1:0));
  const merged=mergeMultiSourceScores(allEntries[0],allEntries.slice(1),mergeStrategy105==='primary_fill'?'primary_fill':'best');
  for(const r of merged){
   if(r.mergedFromSecondary||r.mergedLampFrom){
    provenanceMap105.set(r.id+':'+r.level_index,{name:r.mergedSourceName,tag:r.mergedSourceTag,lampFrom:r.mergedLampFrom});
   }
  }
  const withManual=typeof manualScores!=='undefined'&&manualScores?.length?mergeManualScores(merged,manualScores):merged;
  return typeof applyScoreOverrides==='function'?applyScoreOverrides(withManual,typeof scoreOverridesFor==='function'?scoreOverridesFor(account):{}):withManual;
 };
}

function syncPureCnOff114(){
 // v164: Score source filter (仅落雪/水鱼 vs 含导入/手动) stays independent of region & constant version.
}
window.syncPureCnOff114=syncPureCnOff114;

function applyMergeStrategy105(nextVal){
 if(!['single','best','primary_fill'].includes(nextVal))return;
 mergeStrategy105=nextVal;
 try{localStorage.setItem(MERGE_KEY105,JSON.stringify(mergeStrategy105));}catch{}
 if(mergeStrategy105!=='single')ensureSecondarySourcesLoaded();
 saveCloudPreferences105();
 const s1=$('#mergeStrategy105');if(s1&&s1.value!==mergeStrategy105)s1.value=mergeStrategy105;
 document.querySelectorAll('#accountMergeStrategy351 [data-merge-opt351]').forEach(btn=>{
  const on=btn.dataset.mergeOpt351===mergeStrategy105;
  btn.classList.toggle('is-active',on);
  btn.setAttribute('aria-checked',String(on));
 });
 if(typeof setRows==='function')setRows();
 if(typeof render==='function')render();
}
function renderConstantTools105(){
 const tools=$('#constantTools');if(!tools)return;
 let bar=$('#v105ScopeBar');
 if(!bar){
  bar=document.createElement('div');
  bar.id='v105ScopeBar';
  bar.className='scope-bar105';
  tools.append(bar);
 }else if(bar.parentElement!==tools){
  tools.append(bar);
 }
 const showScopeForTab=typeof tab==='string'?['profile','records','op'].includes(tab):!tools.hidden;
 bar.hidden=Boolean(tools.hidden)||!showScopeForTab;
 const showMerge=Boolean(siteUser&&Array.isArray(cloudSources)&&cloudSources.length>=2);
 bar.classList.toggle('has-merge105',showMerge);
 bar.classList.toggle('is-single-source114',!showMerge);

 const regInfo164=typeof parseLibraryRegion164==='function'?parseLibraryRegion164(libraryRegion):{base:'cn',includeDeleted:false};
 let delWrap=$('#includeDeletedWrap164');
 if(!delWrap){
  delWrap=document.createElement('label');
  delWrap.id='includeDeletedWrap164';
  delWrap.className='checkbox-row include-deleted-toggle164';
  delWrap.title='勾选后把当前所选区服历史已删除曲目纳入统计（仅含该服实际曾收录过的删除曲）';
  delWrap.innerHTML='<input id="includeDeletedToggle164" type="checkbox"><span>含删除曲</span>';
  delWrap.querySelector('input').onchange=e=>{
   setDefaultIncludeDeleted313(Boolean(e.target.checked),{notify:true,syncCloud:true});
  };
 }
 const verLabel=tools.querySelector('#constantVersion')?.closest('label');
 if(verLabel){
  if(delWrap.previousElementSibling!==verLabel)verLabel.after(delWrap);
 }else if(delWrap.parentElement!==tools){
  tools.prepend(delWrap);
 }
 const delChk=delWrap.querySelector('input');
 if(delChk)delChk.checked=Boolean(regInfo164.includeDeleted);

 let scopeWrap=$('#scoreScopeWrap164');
 if(!scopeWrap){
  scopeWrap=document.createElement('div');
  scopeWrap.id='scoreScopeWrap164';
  scopeWrap.className='score-scope-switch164';
  scopeWrap.setAttribute('role','radiogroup');
  scopeWrap.setAttribute('aria-label','成绩来源筛选');
  scopeWrap.innerHTML=`
   <button type="button" class="score-scope-btn164" id="allScoresModeBtn164" role="radio" aria-checked="true" title="显示全部成绩（包含官方同步、私服卡号、CSV/JSON 本地导入及手动编辑记录）">含导入/手动</button>
   <button type="button" class="score-scope-btn164" id="pureCnToggle105" role="radio" aria-checked="false" title="仅统计来自国服官方同步（落雪 / 水鱼 / DeepChuni 直连）的成绩，不含私服、CSV/JSON 与手动编辑">仅落雪/水鱼</button>
  `;
  const applyScoreScope=nextPure=>{
   if(nextPure&&siteUser&&Array.isArray(cloudSources)&&!cloudSources.some(isCnProberSource164)){
    toast('当前账号尚未绑定落雪、水鱼或国服直连数据源');
    return;
   }
   pureCnOnly105=Boolean(nextPure);
   try{localStorage.setItem(PURE_CN_KEY105,JSON.stringify(pureCnOnly105));}catch{}
   if(pureCnOnly105)ensureSecondarySourcesLoaded(true);
   saveCloudPreferences105();
   if(typeof setRows==='function')setRows();
   if(typeof render==='function')render();
  };
  scopeWrap.querySelector('#allScoresModeBtn164').onclick=()=>applyScoreScope(false);
  scopeWrap.querySelector('#pureCnToggle105').onclick=()=>applyScoreScope(true);
 }
 // 成绩来源与多源合并属于数据源选项：主页放进数据源栏（管理数据源左侧），其余页面留在曲库面板。
 const homeSlot=tab==='profile'&&siteUser&&cloudSources.length?$('#homeSourceBar226 .hsb-actions226'):null;
 if(homeSlot){
  if(scopeWrap.parentElement!==homeSlot||homeSlot.firstElementChild!==scopeWrap)homeSlot.prepend(scopeWrap);
 }else if(scopeWrap.parentElement!==bar||bar.firstElementChild!==scopeWrap)bar.prepend(scopeWrap);
 // 只有成绩里可能混入导入、手动或其他数据源时，这个切换才会改变结果；已开启时保留以便关闭。
 const scopeRelevant=pureCnOnly105||(regInfo164.base==='cn'&&Boolean(siteUser)&&(
  cloudSources.some(s=>!isCnProberSource164(s))||
  manualScores.length>0||
  (typeof scoreOverridesFor==='function'&&Object.keys(scoreOverridesFor(current)||{}).length>0)));
 scopeWrap.hidden=!scopeRelevant;
 const allBtn=scopeWrap.querySelector('#allScoresModeBtn164');
 const pureBtn=scopeWrap.querySelector('#pureCnToggle105');
 if(allBtn){
  allBtn.setAttribute('aria-checked',String(!pureCnOnly105));
 }
 if(pureBtn){
  pureBtn.setAttribute('aria-checked',String(pureCnOnly105));
 }

 let mergeWrap=$('#mergeControlWrap105');
 if(!mergeWrap){
  mergeWrap=document.createElement('label');
  mergeWrap.id='mergeControlWrap105';
  mergeWrap.className='merge-control105';
  mergeWrap.innerHTML='<select id="mergeStrategy105" aria-label="多数据源合并策略"><option value="single">单源</option><option value="best">最优</option><option value="primary_fill">补全</option></select>';
  mergeWrap.querySelector('#mergeStrategy105').onchange=e=>applyMergeStrategy105(e.target.value);
 }
 // v351: 主页不再直接显示「单源/最优/补全」（统一收入「管理数据源」弹窗）；仅在乐曲成绩 / 分类 OP 等曲库面板保留快捷切换。
 if(mergeWrap.parentElement!==bar){
  if(scopeWrap.parentElement===bar)scopeWrap.after(mergeWrap);
  else bar.append(mergeWrap);
 }
 mergeWrap.hidden=!showMerge||tab==='profile';
 $('#mergeStrategy105').value=mergeStrategy105;
}

// 5. To-Do Queue (/api/todos + guest fallback)
function chartTitle105(songId,diff){
 const all=[...(catalog?.songs||[]),...(baseCatalog?.songs||[]),...(queryCatalog?.songs||[])];
 const song=all.find(s=>Number(s.id)===Number(songId));
 return (song?.title||('曲目 #'+songId))+(diff!=null&&typeof DIFF!=='undefined'?' · '+(DIFF[diff]||'WE'):'');
}
let rowsByKeyCacheRef166=null,rowsByKeyMap166=new Map();
function rowByKey105(songId,diff){
 const list=typeof rows!=='undefined'&&Array.isArray(rows)?rows:null;
 if(!list)return null;
 if(rowsByKeyCacheRef166!==list){
  rowsByKeyCacheRef166=list;
  rowsByKeyMap166=new Map();
  for(const r of list)rowsByKeyMap166.set(Number(r.id)+':'+Number(r.level_index),r);
 }
 return rowsByKeyMap166.get(Number(songId)+':'+Number(diff))||null;
}
function isInTodo105(songId,diff){
 return todos105.some(t=>t.status==='pending'&&Number(t.songId)===Number(songId)&&Number(t.levelIndex??t.difficulty)===Number(diff));
}
function findPendingTodo105(songId,diff){
 return todos105.find(t=>t.status==='pending'&&Number(t.songId)===Number(songId)&&Number(t.levelIndex??t.difficulty)===Number(diff))||null;
}
function syncTodoButtons105(songId,diff,added){
 const key=`${Number(songId)}:${Number(diff)}`;
 for(const attr of ['quick-todo105','cr-todo','radar-todo','c-todo','map-todo']){
  document.querySelectorAll(`[data-${attr}="${key}"]`).forEach(btn=>{
   btn.textContent=added?'已待打':'+ 待打';
   btn.classList.toggle('is-added',added);
   btn.setAttribute('aria-pressed',String(added));
   btn.title=added?'再次点击可取消待打标记':'加入待打清单';
  });
 }
 const detBtn=$('#detailTodoBtn105');
 if(detBtn&&detBtn.dataset.todoKey===key){
  detBtn.textContent=detailTodoLabel105(added);
  detBtn.title=added?'再次点击可取消待打标记':'加入待打清单';
  detBtn.classList.toggle('is-added',added);
  detBtn.classList.remove('gold');
  detBtn.setAttribute('aria-pressed',String(added));
 }
}
let todoMutationEpoch171=0;
let todoWriteChain171=Promise.resolve();
const todoIdMap171=new Map();
let todoActiveRerender171=null;
function resolveTodoServerId171(id){
 let cur=String(id||''),guard=0;
 while(todoIdMap171.has(cur)&&guard++<8)cur=todoIdMap171.get(cur);
 return cur;
}
function sortTodosLocal171(){
 todos105.sort((a,b)=>{
  const sa=a.status==='pending'?0:1,sb=b.status==='pending'?0:1;
  if(sa!==sb)return sa-sb;
  return (Number(b.updatedAt??b.createdAt)||0)-(Number(a.updatedAt??a.createdAt)||0);
 });
}
function enqueueTodoWrite171(taskFn){
 const next=todoWriteChain171.then(()=>taskFn());
 todoWriteChain171=next.catch(()=>{});
 return next;
}
function notifyTodoRerender171(){
 try{if(typeof todoActiveRerender171==='function')todoActiveRerender171();}catch{}
}
async function toggleTodoItem105(row,customTarget=null,note=''){
 const owner=siteUser?.id||'guest';
 if(todosLoadedFor105!==owner)await loadTodos105();
 const songId=Number(row.id),difficulty=Number(row.level_index??row.difficulty??3);
 const existing=findPendingTodo105(songId,difficulty);
 if(existing){
  deleteTodoItem105(existing.id);
  syncTodoButtons105(songId,difficulty,false);
  toast('已取消待打标记：'+chartTitle105(songId,difficulty));
  return false;
 }
 addTodoItem105(row,customTarget,note);
 syncTodoButtons105(songId,difficulty,true);
 return true;
}
async function loadTodos105(force=false){
 const owner=siteUser?.id||'guest';
 if(!force&&todosLoadedFor105===owner)return todos105;
 if(!siteUser){
  todos105=read(GUEST_TODOS_KEY105,[]);
  todosLoadedFor105='guest';
  return todos105;
 }
 const startEpoch=todoMutationEpoch171;
 try{
  const res=await fetch('/api/todos',{credentials:'same-origin'});
  const data=res.ok?await res.json():null;
  // Never let a stale background GET overwrite newer optimistic mutations!
  if(startEpoch!==todoMutationEpoch171)return todos105;
  todos105=Array.isArray(data?.todos)?data.todos:[];
  todosLoadedFor105=owner;
 }catch{if(todosLoadedFor105!==owner)todos105=[];}
 return todos105;
}
function defaultTodoTarget105(r){
 if(!r||!r.played||!Number.isInteger(r.score))return {targetType:'score',targetValue:1007500};
 if(r.score<1000000)return {targetType:'score',targetValue:1005000};
 if(r.score<1007500)return {targetType:'score',targetValue:1007500};
 if(r.score<1009000)return {targetType:'score',targetValue:1009000};
 if(!['alljustice','alljusticecritical'].includes(r.full_combo))return {targetType:'aj',targetValue:1000000};
 return {targetType:'ajc',targetValue:1010000};
}
function addTodoItem105(row,customTarget=null,note=''){
 const songId=Number(row.id),difficulty=Number(row.level_index??row.difficulty??3);
 const def=customTarget||defaultTodoTarget105(row);
 const now=Date.now();
 const baseScore=Number.isInteger(row.score)?row.score:null;
 const baseCombo=row.full_combo||null;
 if(!siteUser){
  const idx=todos105.findIndex(t=>Number(t.songId)===songId&&Number(t.difficulty)===difficulty);
  const item={id:idx>=0?todos105[idx].id:('g-'+now+'-'+songId+'-'+difficulty),songId,difficulty,targetType:def.targetType,targetValue:def.targetValue,note:note||'',status:'pending',baselineScore:baseScore,baselineCombo:baseCombo,resolvedScore:null,resolvedAt:null,createdAt:idx>=0?(todos105[idx].createdAt||now):now,updatedAt:now};
  if(idx>=0)todos105[idx]=item;else todos105.unshift(item);
  sortTodosLocal171();
  try{localStorage.setItem(GUEST_TODOS_KEY105,JSON.stringify(todos105));}catch{}
  syncTodoButtons105(songId,difficulty,true);
  toast('已加入待打清单：'+chartTitle105(songId,difficulty));
  return item;
 }
 // Optimistic 0ms local update + ordered background single-RTT sync (zero redundant GET!)
 todoMutationEpoch171++;
 const snapshot=todos105.map(x=>({...x}));
 const existIdx=todos105.findIndex(t=>Number(t.songId)===songId&&Number(t.difficulty)===difficulty);
 const tempId=existIdx>=0?String(todos105[existIdx].id):('tmp-'+now+'-'+Math.random().toString(36).slice(2,8));
 const optimistic={id:tempId,songId,difficulty,targetType:def.targetType,targetValue:def.targetValue,note:note||'',status:'pending',baselineScore:baseScore,baselineCombo:baseCombo,resolvedScore:null,resolvedAt:null,createdAt:existIdx>=0?(todos105[existIdx].createdAt||now):now,updatedAt:now};
 if(existIdx>=0)todos105[existIdx]=optimistic;else todos105.unshift(optimistic);
 sortTodosLocal171();
 todosLoadedFor105=siteUser.id;
 syncTodoButtons105(songId,difficulty,true);
 toast('已加入待打清单：'+chartTitle105(songId,difficulty));
 enqueueTodoWrite171(async()=>{
  try{
   const res=await api('/api/todos',{method:'POST',body:JSON.stringify({songId,difficulty,targetType:def.targetType,targetValue:def.targetValue,note:note||'',baselineScore:baseScore,baselineCombo:baseCombo})});
   if(res?.id&&String(res.id)!==tempId){
    todoIdMap171.set(tempId,String(res.id));
    const cur=todos105.find(x=>String(x.id)===tempId);
    if(cur)cur.id=String(res.id);
    // Sync all data-todo-* attributes in place if card is currently rendered (zero full re-render flicker)
    const nextId=String(res.id),escOld=CSS.escape(tempId);
    for(const [attr,prop] of [
     ['todo-target-sel','todoTargetSel'],['todo-toggle','todoToggle'],['todo-del','todoDel'],
     ['todo-custom-num','todoCustomNum'],['todo-custom-save','todoCustomSave'],['todo-custom-cancel','todoCustomCancel'],
     ['todo-pin','todoPin'],['todo-edit-note','todoEditNote'],['todo-note-inp','todoNoteInp'],
     ['todo-note-save','todoNoteSave'],['todo-note-cancel','todoNoteCancel'],['todo-sel-id','todoSelId'],
     ['todo-upgrade','todoUpgrade'],['todo-custom-rt','todoCustomRt'],['todo-rt-save','todoRtSave'],['todo-rt-preview','todoRtPreview']
    ]){
     document.querySelectorAll(`[data-${attr}="${escOld}"]`).forEach(el=>{el.dataset[prop]=nextId;});
    }
   }
  }catch(err){
   todos105=snapshot;
   syncTodoButtons105(songId,difficulty,snapshot.some(x=>Number(x.songId)===songId&&Number(x.difficulty)===difficulty&&x.status==='pending'));
   notifyTodoRerender171();
   toast(err?.message||'同步待打项失败，已回滚');
  }
 });
 return optimistic;
}
function addTodoBatch171(entries){
 if(!Array.isArray(entries)||!entries.length)return [];
 if(!siteUser){
  const now=Date.now(),out=[];
  for(let i=0;i<entries.length;i++){
   const {row,target,note=''}=entries[i];
   if(!row)continue;
   const songId=Number(row.id),difficulty=Number(row.level_index??row.difficulty??3);
   const def=target||defaultTodoTarget105(row);
   const baseScore=Number.isInteger(row.score)?row.score:null,baseCombo=row.full_combo||null;
   const idx=todos105.findIndex(t=>Number(t.songId)===songId&&Number(t.difficulty)===difficulty);
   const item={id:idx>=0?todos105[idx].id:('g-'+(now+i)+'-'+songId+'-'+difficulty),songId,difficulty,targetType:def.targetType,targetValue:def.targetValue,note:note||'',status:'pending',baselineScore:baseScore,baselineCombo:baseCombo,resolvedScore:null,resolvedAt:null,createdAt:idx>=0?(todos105[idx].createdAt||now+i):(now+i),updatedAt:now+i};
   if(idx>=0)todos105[idx]=item;else todos105.unshift(item);
   syncTodoButtons105(songId,difficulty,true);
   out.push(item);
  }
  sortTodosLocal171();
  try{localStorage.setItem(GUEST_TODOS_KEY105,JSON.stringify(todos105));}catch{}
  todosLoadedFor105='guest';
  if(out.length)toast(`已一键加入 ${out.length} 首曲目至待打清单`);
  return out;
 }
 todoMutationEpoch171++;
 const snapshot=todos105.map(x=>({...x}));
 const now=Date.now(),payloadItems=[],tempBindings=[];
 for(let i=0;i<entries.length;i++){
  const {row,target,note=''}=entries[i];
  const songId=Number(row.id),difficulty=Number(row.level_index??row.difficulty??3);
  const def=target||defaultTodoTarget105(row);
  const baseScore=Number.isInteger(row.score)?row.score:null,baseCombo=row.full_combo||null;
  const existIdx=todos105.findIndex(t=>Number(t.songId)===songId&&Number(t.difficulty)===difficulty);
  const tempId=existIdx>=0?String(todos105[existIdx].id):('tmp-'+now+'-'+i+'-'+Math.random().toString(36).slice(2,7));
  const optimistic={id:tempId,songId,difficulty,targetType:def.targetType,targetValue:def.targetValue,note:note||'',status:'pending',baselineScore:baseScore,baselineCombo:baseCombo,resolvedScore:null,resolvedAt:null,createdAt:now+i,updatedAt:now+i};
  if(existIdx>=0)todos105[existIdx]=optimistic;else todos105.unshift(optimistic);
  syncTodoButtons105(songId,difficulty,true);
  payloadItems.push({songId,difficulty,targetType:def.targetType,targetValue:def.targetValue,note:note||'',baselineScore:baseScore,baselineCombo:baseCombo});
  tempBindings.push({tempId,songId,difficulty});
 }
 sortTodosLocal171();
 todosLoadedFor105=siteUser.id;
 toast(`已一键加入 ${entries.length} 首曲目至待打清单`);
 enqueueTodoWrite171(async()=>{
  try{
   for(let off=0;off<payloadItems.length;off+=30){
    const chunk=payloadItems.slice(off,off+30);
    const res=await api('/api/todos',{method:'POST',body:JSON.stringify({items:chunk})});
    if(Array.isArray(res?.todos)){
     for(const srv of res.todos){
      const match=tempBindings.find(b=>b.songId===Number(srv.songId)&&b.difficulty===Number(srv.difficulty));
      if(match&&String(srv.id)!==match.tempId){
       todoIdMap171.set(match.tempId,String(srv.id));
       const cur=todos105.find(x=>String(x.id)===match.tempId);
       if(cur)cur.id=String(srv.id);
      }
     }
    }
   }
   notifyTodoRerender171();
  }catch(err){
   todos105=snapshot;
   notifyTodoRerender171();
   toast(err?.message||'批量加入待打清单失败，已回滚');
  }
 });
 return tempBindings;
}
function updateTodoStatus105(id,status,resolvedScore=null){
 const now=Date.now(),idStr=String(id);
 const cleanScore=status==='done'&&Number.isInteger(resolvedScore)&&resolvedScore>=0&&resolvedScore<=1010000?resolvedScore:null;
 if(!siteUser){
  const t=todos105.find(x=>String(x.id)===idStr);
  if(t){
   t.status=status;t.updatedAt=now;t.resolvedAt=status==='done'?now:null;t.resolvedScore=status==='done'?(cleanScore??t.resolvedScore??null):null;
   sortTodosLocal171();
   try{localStorage.setItem(GUEST_TODOS_KEY105,JSON.stringify(todos105));}catch{}
   syncTodoButtons105(t.songId,t.difficulty,status==='pending');
  }
  return;
 }
 todoMutationEpoch171++;
 const snapshot=todos105.map(x=>({...x}));
 const t=todos105.find(x=>String(x.id)===idStr||String(x.id)===resolveTodoServerId171(idStr));
 if(t){
  t.status=status;t.updatedAt=now;t.resolvedAt=status==='done'?now:null;t.resolvedScore=status==='done'?(cleanScore??t.resolvedScore??null):null;
  sortTodosLocal171();
  syncTodoButtons105(t.songId,t.difficulty,status==='pending');
 }
 enqueueTodoWrite171(async()=>{
  try{
   const realId=resolveTodoServerId171(idStr);
   const bodyPayload=cleanScore!=null?{status,resolvedScore:cleanScore}:{status};
   await api('/api/todos/'+encodeURIComponent(realId),{method:'PATCH',body:JSON.stringify(bodyPayload)});
  }catch(err){
   todos105=snapshot;
   notifyTodoRerender171();
   toast(err?.message||'更新待打状态失败，已回滚');
  }
 });
}
const TODO_SORT_KEY264='chuni-todo-sort-264';
const TODO_QUICK_TAGS264=['推分','补OP','补寸','出勤','课题','刷灯'];
function parseTodoMeta264(note){
 const raw=String(note||'').trim();
 if(!raw)return {pinned:false,tags:[],sourceTag:'',text:'',raw:''};
 let rest=raw;
 let pinned=false;
 if(/^\[!\]\s*/.test(rest)){pinned=true;rest=rest.replace(/^\[!\]\s*/,'');}
 const tags=[],seen=new Set();
 const cleaned=rest.replace(/(^|\s)#([^\s#]{1,14})/g,(m,sp,tag)=>{
  const t=String(tag||'').trim();
  if(t&&!seen.has(t)){seen.add(t);tags.push(t);}
  return sp||'';
 }).replace(/\s+/g,' ').trim();
 let sourceTag='';
 if(!tags.length){
  if(/^宾果[:：]/.test(cleaned))sourceTag='宾果';
  else if(/^劲敌复仇/.test(cleaned))sourceTag='劲敌';
  else if(/B50\s*沙盒/.test(cleaned))sourceTag='沙盒';
 }
 return {pinned,tags,sourceTag,text:cleaned,raw};
}
function serializeTodoMeta264({pinned=false,tags=[],text=''}={}){
 const parts=[];
 if(pinned)parts.push('[!]');
 const seen=new Set();
 for(const rawTag of (Array.isArray(tags)?tags:[])){
  const t=String(rawTag||'').replace(/^#+/,'').replace(/\s+/g,'').slice(0,14);
  if(t&&!seen.has(t)){seen.add(t);parts.push('#'+t);}
 }
 const cleanText=String(text||'').replace(/\s+/g,' ').trim();
 if(cleanText)parts.push(cleanText);
 return parts.join(' ').trim().slice(0,120);
}
function isTodoMetByRow264(todo,row){
 if(!todo||!row||!row.played)return false;
 if(todo.targetType==='fc')return ['fullcombo','alljustice','alljusticecritical'].includes(row.full_combo);
 if(todo.targetType==='aj')return ['alljustice','alljusticecritical'].includes(row.full_combo);
 if(todo.targetType==='ajc')return row.score===1010000||row.full_combo==='alljusticecritical';
 return Number.isInteger(row.score)&&row.score>=Number(todo.targetValue||1007500);
}
function updateTodoNote264(id,note){
 const clean=String(note||'').trim().slice(0,120);
 const now=Date.now(),idStr=String(id);
 if(!siteUser){
  const t=todos105.find(x=>String(x.id)===idStr);
  if(t){t.note=clean;t.updatedAt=now;try{localStorage.setItem(GUEST_TODOS_KEY105,JSON.stringify(todos105));}catch{}}
  return true;
 }
 todoMutationEpoch171++;
 const snapshot=todos105.map(x=>({...x}));
 const t=todos105.find(x=>String(x.id)===idStr||String(x.id)===resolveTodoServerId171(idStr));
 if(t){t.note=clean;t.updatedAt=now;}
 enqueueTodoWrite171(async()=>{
  try{
   const realId=resolveTodoServerId171(idStr);
   await api('/api/todos/'+encodeURIComponent(realId),{method:'PATCH',body:JSON.stringify({note:clean})});
  }catch(err){
   todos105=snapshot;
   notifyTodoRerender171();
   toast(err?.message||'保存待打备注失败，已回滚');
  }
 });
 return true;
}
// Next rung of the push ladder after a cleared target: SSS → SSS+ → AJ → AJC (null when nothing is left).
function nextTodoTargetAfter264(score,combo){
 const sc=Number.isInteger(score)?score:0,lamp=String(combo||'');
 if(sc<1007500)return {targetType:'score',targetValue:1007500,label:'SSS'};
 if(sc<1009000)return {targetType:'score',targetValue:1009000,label:'SSS+'};
 if(!['alljustice','alljusticecritical'].includes(lamp)&&sc<1010000)return {targetType:'aj',targetValue:1000000,label:'AJ'};
 if(sc<1010000&&lamp!=='alljusticecritical')return {targetType:'ajc',targetValue:1010000,label:'AJC'};
 return null;
}
// Reopen a finished item with a harder target in one write, rebasing the baseline to the score it was cleared with.
function upgradeTodo264(id,spec,baselineScore){
 const tt=String(spec?.targetType||'score'),tv=Number(spec?.targetValue??1007500);
 if(!['score','fc','aj','ajc'].includes(tt)||!Number.isInteger(tv)||tv<0||tv>1010000)return false;
 const base=Number.isInteger(baselineScore)&&baselineScore>=0&&baselineScore<=1010000?baselineScore:null;
 const now=Date.now(),idStr=String(id);
 const apply=t=>{t.targetType=tt;t.targetValue=tv;t.status='pending';t.resolvedAt=null;t.resolvedScore=null;if(base!=null)t.baselineScore=base;t.updatedAt=now;};
 if(!siteUser){
  const t=todos105.find(x=>String(x.id)===idStr);
  if(t){apply(t);sortTodosLocal171();try{localStorage.setItem(GUEST_TODOS_KEY105,JSON.stringify(todos105));}catch{}syncTodoButtons105(t.songId,t.difficulty,true);}
  return true;
 }
 todoMutationEpoch171++;
 const snapshot=todos105.map(x=>({...x}));
 const t=todos105.find(x=>String(x.id)===idStr||String(x.id)===resolveTodoServerId171(idStr));
 if(t){apply(t);sortTodosLocal171();syncTodoButtons105(t.songId,t.difficulty,true);}
 enqueueTodoWrite171(async()=>{
  try{
   const realId=resolveTodoServerId171(idStr);
   const payload={status:'pending',targetType:tt,targetValue:tv};
   if(base!=null)payload.baselineScore=base;
   await api('/api/todos/'+encodeURIComponent(realId),{method:'PATCH',body:JSON.stringify(payload)});
  }catch(err){
   todos105=snapshot;
   notifyTodoRerender171();
   toast(err?.message||'升级待打目标失败，已回滚');
  }
 });
 return true;
}
// Restore removed items (undo). Pending items come back as-is; finished ones are re-marked done with their result.
function restoreTodoItems264(items){
 const list=(Array.isArray(items)?items:[]).filter(t=>t&&Number.isSafeInteger(Number(t.songId)));
 if(!list.length)return;
 const entries=list.map(t=>{
  const base=rowByKey105(t.songId,t.difficulty)||{};
  return {row:{...base,id:Number(t.songId),level_index:Number(t.difficulty),score:Number.isInteger(t.baselineScore)?t.baselineScore:null,full_combo:t.baselineCombo||null},target:{targetType:t.targetType||'score',targetValue:Number(t.targetValue??1007500)},note:t.note||''};
 });
 const added=addTodoBatch171(entries)||[];
 const doneIds=[],scores={};
 list.forEach((t,i)=>{
  if(t.status!=='done')return;
  const ref=added[i];
  const newId=String(ref?.tempId??ref?.id??'');
  if(!newId)return;
  doneIds.push(newId);
  if(Number.isInteger(t.resolvedScore))scores[newId]=t.resolvedScore;
 });
 if(doneIds.length)bulkTodoAction264({action:'status',status:'done',ids:doneIds,resolvedScores:scores});
}
function bulkTodoAction264(payload){
 const action=String(payload?.action||'');
 const now=Date.now();
 const idList=Array.isArray(payload?.ids)?payload.ids.map(x=>String(x)):[];
 const idSet=new Set(idList);
 const snapshot=todos105.map(x=>({...x}));
 const affected=[];
 if(action==='clearDone'){
  for(const t of todos105){if(t.status==='done')affected.push(t);}
  todos105=todos105.filter(t=>t.status!=='done');
 }else if(action==='delete'){
  const resolvedSet=new Set([...idList,...idList.map(resolveTodoServerId171)]);
  for(const t of todos105){if(resolvedSet.has(String(t.id)))affected.push(t);}
  todos105=todos105.filter(t=>!resolvedSet.has(String(t.id)));
  for(const t of affected)syncTodoButtons105(t.songId,t.difficulty,false);
 }else if(action==='status'){
  const st=payload.status==='done'?'done':'pending';
  const scores=payload.resolvedScores||{};
  const resolvedSet=new Set([...idList,...idList.map(resolveTodoServerId171)]);
  for(const t of todos105){
   if(!resolvedSet.has(String(t.id)))continue;
   t.status=st;t.updatedAt=now;
   if(st==='done'){
    t.resolvedAt=now;
    const rs=scores[String(t.id)];
    if(Number.isInteger(rs))t.resolvedScore=rs;
   }else{
    t.resolvedAt=null;t.resolvedScore=null;
   }
   affected.push(t);
   syncTodoButtons105(t.songId,t.difficulty,st==='pending');
  }
  sortTodosLocal171();
 }else if(action==='target'){
  const tt=String(payload.targetType||'score'),tv=Number(payload.targetValue??1007500);
  if(!['score','fc','aj','ajc'].includes(tt)||!Number.isInteger(tv)||tv<0||tv>1010000)return false;
  const resolvedSet=new Set([...idList,...idList.map(resolveTodoServerId171)]);
  for(const t of todos105){
   if(!resolvedSet.has(String(t.id)))continue;
   t.targetType=tt;t.targetValue=tv;t.updatedAt=now;
   affected.push(t);
  }
 }else if(action==='note'){
  const updates=Array.isArray(payload.updates)?payload.updates:[];
  const noteMap=new Map(updates.map(u=>[String(u.id),String(u.note||'').trim().slice(0,120)]));
  for(const t of todos105){
   const k=String(t.id);
   if(noteMap.has(k)){t.note=noteMap.get(k);t.updatedAt=now;affected.push(t);}
  }
 }else{return false;}

 if(!siteUser){
  try{localStorage.setItem(GUEST_TODOS_KEY105,JSON.stringify(todos105));}catch{}
  return true;
 }
 todoMutationEpoch171++;
 enqueueTodoWrite171(async()=>{
  try{
   const bodyObj={action};
   if(action==='delete'||action==='status'||action==='target'){
    bodyObj.ids=[...new Set(idList.map(resolveTodoServerId171))];
   }
   if(action==='status'){
    bodyObj.status=payload.status;
    if(payload.resolvedScores){
     const rs={};
     for(const [k,v] of Object.entries(payload.resolvedScores))rs[resolveTodoServerId171(k)]=v;
     bodyObj.resolvedScores=rs;
    }
   }
   if(action==='target'){bodyObj.targetType=payload.targetType;bodyObj.targetValue=payload.targetValue;}
   if(action==='note'){
    bodyObj.updates=(payload.updates||[]).map(u=>({id:resolveTodoServerId171(u.id),note:String(u.note||'').trim().slice(0,120)}));
   }
   await api('/api/todos/bulk',{method:'POST',body:JSON.stringify(bodyObj)});
  }catch(err){
   todos105=snapshot;
   for(const t of affected)syncTodoButtons105(t.songId,t.difficulty,snapshot.some(x=>Number(x.songId)===Number(t.songId)&&Number(x.difficulty)===Number(t.difficulty)&&x.status==='pending'));
   notifyTodoRerender171();
   toast(err?.message||'批量操作同步失败，已回滚');
  }
 });
 return true;
}
function buildSongBestOpMap264(allRows){
 const map=new Map();
 if(typeof selectPlayerOPCharts==='function'){
  try{
   const {earned}=selectPlayerOPCharts(allRows);
   for(const [sid,win] of earned){
    map.set(Number(sid),Number.isFinite(win?.op)?win.op:0);
   }
   return map;
  }catch{}
 }
 for(const r of allRows){
  if(r.opLocked||r.level_index<0||r.level_index>4)continue;
  const sid=Number(r.id),op=Number.isFinite(r.op)?r.op:0;
  if(op>(map.get(sid)||0))map.set(sid,op);
 }
 return map;
}
function computeSmartTodoPool264(mode,allRows,fastB50,songBestOpMap){
 const inPending=new Set(todos105.filter(t=>t.status==='pending').map(t=>Number(t.songId)+':'+Number(t.difficulty)));
 const out=[];
 if(mode==='rating'){
  const recs=typeof ratingSongAdvice==='function'?ratingSongAdvice(allRows,{region:libraryRegion,version:constantVersion,lazyStats:true,onlyB50Eligible:true,perChart:true}):[];
  for(const item of recs){
   if(!item||!Number.isInteger(item.id)||item.level_index<0||item.level_index>4)continue;
   if(inPending.has(item.id+':'+item.level_index))continue;
   const targetScore=item.targetScore||1007500;
   const sim=fastB50?fastB50.deltaForChart(item,targetScore):null;
   const b50Units=sim?.deltaUnits||Math.round((item.gain||0)*10000);
   if(b50Units<=0)continue;
   out.push({
    row:item,
    target:{targetType:targetScore===1010000?'ajc':'score',targetValue:targetScore},
    tag:'推分',
    badge:`B50 +${sim?fmtB50Delta108(sim):(item.gain||0).toFixed(4)}`,
    reason:`${item.group||'B30'} · 目标 ${targetScore.toLocaleString()}`,
    scoreGap:Math.max(0,targetScore-(item.played&&Number.isInteger(item.score)?item.score:0))
   });
   if(out.length>=24)break;
  }
  return out;
 }
 if(mode==='op'){
  const recs=typeof recommendOP==='function'?recommendOP(allRows,{limit:28,lazyStats:true}):[];
  for(const item of recs){
   if(!item||!Number.isInteger(item.id)||item.level_index<0||item.level_index>4)continue;
   if(inPending.has(item.id+':'+item.level_index))continue;
   const targetType=item.targetLamp==='alljusticecritical'?'ajc':item.targetLamp==='alljustice'&&item.type==='lamp'?'aj':item.targetLamp==='fullcombo'&&item.type==='lamp'?'fc':'score';
   const targetValue=targetType==='ajc'?1010000:targetType==='aj'?1000000:targetType==='fc'?975000:(item.targetScore||1009000);
   out.push({
    row:item,
    target:{targetType,targetValue},
    tag:'补OP',
    badge:`净 OP +${opFixed(item.gain||0,2)}`,
    reason:item.label||`目标 ${targetValue.toLocaleString()}`,
    scoreGap:Number.isFinite(item.scoreGap)?item.scoreGap:0
   });
   if(out.length>=24)break;
  }
  return out;
 }
 if(mode==='choke'){
  for(const r of allRows){
   if(r.opLocked||r.level_index<0||r.level_index>4||!r.played||!Number.isInteger(r.score)||!Number.isFinite(r.constant))continue;
   if(inPending.has(r.id+':'+r.level_index))continue;
   const sc=r.score,lamp=r.full_combo||'';
   let spec=null,gap=0,reason='';
   if(sc>=1005000&&sc<1007500){
    gap=1007500-sc;spec={targetType:'score',targetValue:1007500};reason=`差 ${gap.toLocaleString()} 分冲 SSS`;
   }else if(sc>=1007500&&sc<1009000){
    gap=1009000-sc;spec={targetType:'score',targetValue:1009000};reason=`差 ${gap.toLocaleString()} 分冲 SSS+`;
   }else if(sc>=1009200&&!['alljustice','alljusticecritical'].includes(lamp)){
    gap=Math.max(100,1010000-sc);spec={targetType:'aj',targetValue:1000000};reason='高分未 AJ · 补红灯';
   }
   if(!spec)continue;
   const targetOp=typeof power==='function'?power(r.constant,spec.targetType==='aj'?Math.max(sc,1009000):spec.targetValue,spec.targetType==='aj'?'alljustice':r.full_combo):0;
   const netOp=Math.max(0,targetOp-(songBestOpMap.get(Number(r.id))||0));
   const sim=fastB50?fastB50.deltaForChart(r,spec.targetType==='aj'?Math.max(sc,1009000):spec.targetValue):null;
   const badge=sim&&sim.deltaUnits>0?`B50 +${fmtB50Delta108(sim)}`:(netOp>0.01?`OP +${opFixed(netOp,2)}`:`差 ${gap.toLocaleString()}`);
   const priority=(gap/1000)-(r.constant*0.14)-(sim&&sim.deltaUnits>0?0.6:0);
   out.push({row:r,target:spec,tag:'补寸',badge,reason,scoreGap:gap,priority});
  }
  out.sort((a,b)=>a.priority-b.priority||a.scoreGap-b.scoreGap||(b.row.constant||0)-(a.row.constant||0));
  return out.slice(0,24);
 }
 if(mode==='lamp'){
  // 差点点灯: high scores still missing FULL COMBO; FC adds lamp OP on the representative chart.
  for(const r of allRows){
   if(r.opLocked||r.level_index<0||r.level_index>4||!r.played||!Number.isInteger(r.score)||!Number.isFinite(r.constant))continue;
   if(inPending.has(r.id+':'+r.level_index))continue;
   if(r.score<1003000||['fullcombo','alljustice','alljusticecritical'].includes(r.full_combo))continue;
   const targetOp=typeof power==='function'?power(r.constant,r.score,'fullcombo'):0;
   const netOp=Math.max(0,targetOp-(songBestOpMap.get(Number(r.id))||0));
   out.push({row:r,target:{targetType:'fc',targetValue:975000},tag:'刷灯',badge:netOp>0.004?`净 OP +${opFixed(netOp,2)}`:'补 FC',reason:`${r.score.toLocaleString()} 未 FC`,scoreGap:0,netOp});
  }
  out.sort((a,b)=>b.netOp-a.netOp||(b.row.constant||0)-(a.row.constant||0)||b.row.score-a.row.score);
  return out.slice(0,24);
 }
 if(mode==='n20'){
  const scope=typeof ratingScope==='function'?ratingScope(libraryRegion,constantVersion):null;
  const freshSet=new Set(scope?.newVersions||[]);
  if(!freshSet.size)return [];
  const capScore=typeof ratingCapScore120==='function'?ratingCapScore120(scope.version):1009000;
  const n20Floor=fastB50?.n20FloorUnits?(fastB50.n20FloorUnits/100):0;
  for(const r of allRows){
   if(r.opLocked||r.level_index<0||r.level_index>4||!Number.isFinite(r.constant))continue;
   if(inPending.has(r.id+':'+r.level_index))continue;
   const poolVer=typeof ratingPoolVersion127==='function'?ratingPoolVersion127(r):(r.chartVersion??r.version);
   if(!freshSet.has(poolVer))continue;
   const curScore=r.played&&Number.isInteger(r.score)?r.score:0;
   if(curScore>=capScore)continue;
   const targetScore=curScore<1007500?1007500:capScore;
   const sim=fastB50?fastB50.deltaForChart(r,targetScore):null;
   const targetRt=rating(r.constant,targetScore,constantVersion);
   if((!sim||sim.deltaUnits<=0)&&targetRt<=n20Floor)continue;
   out.push({
    row:r,
    target:{targetType:'score',targetValue:targetScore},
    tag:'N20',
    badge:sim&&sim.deltaUnits>0?`B50 +${fmtB50Delta108(sim)}`:`单曲 ${fmtRating2(targetRt)}`,
    reason:`${r.played?'当前 '+curScore.toLocaleString():'未游玩'} → ${targetScore===1007500?'SSS':'SSS+'}`,
    scoreGap:Math.max(0,targetScore-curScore),
    gainUnits:sim?.deltaUnits||Math.round(Math.max(0,targetRt-n20Floor)*100)
   });
  }
  out.sort((a,b)=>b.gainUnits-a.gainUnits||(b.row.constant||0)-(a.row.constant||0)||a.scoreGap-b.scoreGap);
  return out.slice(0,24);
 }
 return [];
}
async function exportTodoPosterPng264(entries,meta){
 if(!entries.length){toast('当前视图暂无可导出的待打曲目');return;}
 toast('正在生成出勤打卡清单图…');
 const maxCards=24;
 const list=entries.slice(0,maxCards);
 const overflow=Math.max(0,entries.length-list.length);
 const W=960,padX=28,headerH=146,rowH=86,gapY=10,footerH=overflow?58:42;
 const totalH=headerH+list.length*rowH+Math.max(0,list.length-1)*gapY+footerH+24;
 const dpr=totalH*W*4<=14500000?2:1;
 const cv=document.createElement('canvas');
 cv.width=W*dpr;cv.height=totalH*dpr;
 const ctx=cv.getContext('2d');
 ctx.scale(dpr,dpr);
 const diffColors=['#10b981','#f59e0b','#ef4444','#8b5cf6','#ff2e63'];
 const diffNames=['BAS','ADV','EXP','MAS','ULT'];
 const isDark=document.body.matches('[data-art-theme="paradiselost"],[data-art-theme="origin"],[data-art-theme="star"]')||document.documentElement.getAttribute('data-clean-scheme')==='dark';

 const rr=(x,y,w,h,r)=>{
  ctx.beginPath();
  ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);
  ctx.closePath();
 };

 // Background
 const bg=ctx.createLinearGradient(0,0,W,totalH);
 if(isDark){bg.addColorStop(0,'#0f1424');bg.addColorStop(0.5,'#151b30');bg.addColorStop(1,'#121629');}
 else{bg.addColorStop(0,'#eef6ff');bg.addColorStop(0.5,'#f7f3ff');bg.addColorStop(1,'#f1f8ff');}
 ctx.fillStyle=bg;ctx.fillRect(0,0,W,totalH);

 // Header card
 rr(padX,20,W-padX*2,110,16);
 const hg=ctx.createLinearGradient(padX,20,W-padX,130);
 if(isDark){hg.addColorStop(0,'#1b2542');hg.addColorStop(1,'#271e46');}
 else{hg.addColorStop(0,'#ffffff');hg.addColorStop(1,'#f5f0ff');}
 ctx.fillStyle=hg;ctx.fill();
 ctx.strokeStyle=isDark?'rgba(148,163,184,0.26)':'rgba(124,58,237,0.22)';
 ctx.lineWidth=1.5;ctx.stroke();

 // Header top accent strip
 ctx.save();rr(padX,20,W-padX*2,110,16);ctx.clip();
 const acc=ctx.createLinearGradient(padX,20,W-padX,20);
 acc.addColorStop(0,'#0ea5e9');acc.addColorStop(0.5,'#8b5cf6');acc.addColorStop(1,'#ec4899');
 ctx.fillStyle=acc;ctx.fillRect(padX,20,W-padX*2,5);
 ctx.restore();

 const fnt=(w,s)=>`${w} ${s}px "Segoe UI","PingFang SC","Microsoft YaHei",sans-serif`;
 const playerName=current?.player?.name||current?.name||'CHUNITHM 玩家';
 const dateStr=new Date().toISOString().slice(0,10);
 ctx.fillStyle=isDark?'#f8fafc':'#1e1b4b';
 ctx.font=fnt(800,24);
 ctx.fillText(`待打清单 · ${meta.scopeLabel||'出勤计划'}`,padX+20,58);
 ctx.fillStyle=isDark?'#94a3b8':'#64748b';
 ctx.font=fnt(600,13);
 ctx.fillText(`${playerName}  ·  ${dateStr}  ·  DeepChuni`,padX+20,82);

 ctx.textAlign='right';
 ctx.fillStyle=isDark?'#34d399':'#059669';
 ctx.font=fnt(800,18);
 ctx.fillText(`B50 ${meta.aggB50Str}   ·   净 OP ${meta.aggOpStr}`,W-padX-20,60);
 ctx.fillStyle=isDark?'#cbd5e1':'#475569';
 ctx.font=fnt(700,13);
 ctx.fillText(`待打 ${meta.pendingCount} 首 · 已达成 ${meta.doneCount} 首 · 导出 ${list.length} 首`,W-padX-20,84);
 ctx.textAlign='left';

 ctx.fillStyle=isDark?'#a5b4fc':'#5b21b6';
 ctx.font=fnt(700,12);
 ctx.fillText(`排序：${meta.sortLabel||'默认'}   ${meta.filterSummary?`·   筛选：${meta.filterSummary}`:''}`,padX+20,112);

 // Preload jackets safely in parallel
 const loadImg=src=>new Promise(resolve=>{
  const img=new Image();
  img.crossOrigin='anonymous';
  const timer=setTimeout(()=>resolve(null),1800);
  img.onload=()=>{clearTimeout(timer);resolve(img);};
  img.onerror=()=>{clearTimeout(timer);resolve(null);};
  img.src=src;
 });
 const imgs=await Promise.all(list.map(e=>loadImg(`/jacket/${e.r?.jacket??e.t.songId}?v=90`)));

 // Draw rows
 list.forEach((e,idx)=>{
  const y=headerH+idx*(rowH+gapY);
  const dIdx=e.dIdx>=0&&e.dIdx<=4?e.dIdx:3;
  const dc=diffColors[dIdx]||'#8b5cf6';
  rr(padX,y,W-padX*2,rowH,12);
  ctx.fillStyle=e.t.status==='done'?(isDark?'rgba(20,40,34,0.75)':'rgba(236,253,245,0.88)'):(isDark?'rgba(24,33,56,0.92)':'rgba(255,255,255,0.94)');
  ctx.fill();
  ctx.strokeStyle=e.meta.pinned?'#f59e0b':(isDark?'rgba(148,163,184,0.22)':'rgba(148,163,184,0.28)');
  ctx.lineWidth=e.meta.pinned?2:1;ctx.stroke();

  // Left color accent bar
  ctx.save();rr(padX,y,W-padX*2,rowH,12);ctx.clip();
  ctx.fillStyle=e.meta.pinned?'#f59e0b':dc;
  ctx.fillRect(padX,y,5,rowH);
  ctx.restore();

  // Jacket
  const jx=padX+15,jy=y+13,js=60;
  ctx.save();rr(jx,jy,js,js,9);ctx.clip();
  if(imgs[idx])ctx.drawImage(imgs[idx],jx,jy,js,js);
  else{ctx.fillStyle=isDark?'#334155':'#e2e8f0';ctx.fillRect(jx,jy,js,js);}
  ctx.restore();

  // Diff pill + Title
  const tx=jx+js+14;
  const pillText=`${diffNames[dIdx]||'MAS'} ${e.r?.constant!=null?e.r.constant.toFixed(1):(e.r?.level||'')}`;
  ctx.font='800 11.5px "Segoe UI","PingFang SC",sans-serif';
  const pw=Math.max(66,ctx.measureText(pillText).width+14);
  rr(tx,y+12,pw,20,6);ctx.fillStyle=dc;ctx.fill();
  ctx.fillStyle='#ffffff';ctx.fillText(pillText,tx+7,y+26);

  let titleX=tx+pw+8;
  const rawTitle=(e.meta.pinned?'★ ':'')+(e.r?.title||('曲目 #'+e.t.songId));
  ctx.fillStyle=isDark?'#f8fafc':'#0f172a';
  ctx.font=fnt(800,16);
  const maxTitleW=W-padX-215-titleX;
  let dispTitle=rawTitle;
  while(dispTitle.length>4&&ctx.measureText(dispTitle).width>maxTitleW)dispTitle=dispTitle.slice(0,-2)+'…';
  ctx.fillText(dispTitle,titleX,y+28);

  const targetStr=formatTodoTarget105(e.t);
  ctx.textAlign='right';
  ctx.fillStyle=e.t.status==='done'?(isDark?'#34d399':'#059669'):(isDark?'#fbbf24':'#b45309');
  ctx.font=fnt(800,13.5);
  ctx.fillText(e.t.status==='done'?`✓ ${targetStr}`:targetStr,W-padX-16,y+27);
  ctx.textAlign='left';

  const curTxt=e.curScore!=null?e.curScore.toLocaleString():'未游玩';
  const gapTxt=e.gapLabel||(e.t.status==='done'?'已达成':(e.scoreGap>0?`差 +${e.scoreGap.toLocaleString()}`:'已达目标'));
  const gainParts=[];
  if(e.b50Gain)gainParts.push(`B50 ${e.b50Gain}`);
  if(e.netOpGain>0.004)gainParts.push(`OP +${opFixed(e.netOpGain,2)}`);
  ctx.fillStyle=isDark?'#cbd5e1':'#475569';
  ctx.font=fnt(600,12.5);
  ctx.fillText(`当前 ${curTxt}${e.rkTxt?` (${e.rkTxt}${e.fcTxt?'·'+e.fcTxt:''})`:''}   ·   ${gapTxt}${gainParts.length?'   ·   '+gainParts.join('  '):''}`,tx,y+52);

  const tagNote=[...e.meta.tags.map(t=>'#'+t),e.meta.text].filter(Boolean).join(' ');
  if(tagNote){
   ctx.textAlign='right';
   ctx.fillStyle=isDark?'#93c5fd':'#0369a1';
   ctx.font=fnt(600,11.5);
   let sn=tagNote;
   while(sn.length>4&&ctx.measureText(sn).width>240)sn=sn.slice(0,-2)+'…';
   ctx.fillText(sn,W-padX-16,y+52);
   ctx.textAlign='left';
  }

  // Progress bar
  const barX=tx,barY=y+66,barW=W-padX-16-barX,barH=6;
  rr(barX,barY,barW,barH,3);
  ctx.fillStyle=isDark?'rgba(148,163,184,0.2)':'rgba(148,163,184,0.22)';ctx.fill();
  const fillW=Math.max(4,Math.round(barW*(e.t.status==='done'?100:e.pct)/100));
  rr(barX,barY,fillW,barH,3);
  const pg=ctx.createLinearGradient(barX,barY,barX+barW,barY);
  pg.addColorStop(0,'#3b82f6');pg.addColorStop(0.55,'#8b5cf6');pg.addColorStop(1,'#10b981');
  ctx.fillStyle=pg;ctx.fill();
 });

 // Footer
 ctx.fillStyle=isDark?'#94a3b8':'#64748b';
 ctx.font='600 12px "Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
 ctx.textAlign='center';
 ctx.fillText(overflow?`还有 ${overflow} 首待打曲目未展开 · DeepChuni CHUNITHM Overpower Console`:'DeepChuni CHUNITHM Overpower Console · 祝出勤推分顺利',W/2,totalH-16);
 ctx.textAlign='left';

 const fname=`DeepChuni_Todo_${dateStr}.png`;
 if(window.DeepChuniArcade151?.downloadCanvasPng){
  window.DeepChuniArcade151.downloadCanvasPng(cv,fname);
 }else{
  cv.toBlob(blob=>{
   if(!blob){toast('导出图片失败');return;}
   const url=URL.createObjectURL(blob),a=document.createElement('a');
   a.href=url;a.download=fname;document.body.append(a);a.click();a.remove();
   setTimeout(()=>URL.revokeObjectURL(url),4000);
   toast('已导出图片：'+fname);
  },'image/png');
 }
}
function updateTodoTarget164(id,spec){
 const targetType=String(spec?.targetType||'score');
 const targetValue=Number(spec?.targetValue??1007500);
 if(!['score','fc','aj','ajc'].includes(targetType)||!Number.isInteger(targetValue)||targetValue<0||targetValue>1010000){
  toast('请输入 0 ～ 1,010,000 之间的有效目标分数');
  return false;
 }
 const now=Date.now(),idStr=String(id);
 if(!siteUser){
  const t=todos105.find(x=>String(x.id)===idStr);
  if(t){t.targetType=targetType;t.targetValue=targetValue;t.updatedAt=now;localStorage.setItem(GUEST_TODOS_KEY105,JSON.stringify(todos105));}
  return true;
 }
 todoMutationEpoch171++;
 const snapshot=todos105.map(x=>({...x}));
 const t=todos105.find(x=>String(x.id)===idStr||String(x.id)===resolveTodoServerId171(idStr));
 if(t){t.targetType=targetType;t.targetValue=targetValue;t.updatedAt=now;}
 enqueueTodoWrite171(async()=>{
  try{
   const realId=resolveTodoServerId171(idStr);
   await api('/api/todos/'+encodeURIComponent(realId),{method:'PATCH',body:JSON.stringify({targetType,targetValue})});
  }catch(err){
   todos105=snapshot;
   notifyTodoRerender171();
   toast(err?.message||'更新待打目标失败，已回滚');
  }
 });
 return true;
}
function ensureDetailReturnHook164(){
 const dlg=document.getElementById('detailDialog');
 if(!dlg||dlg.dataset.returnHook164)return;
 dlg.dataset.returnHook164='1';
 dlg.addEventListener('close',()=>{
  if(typeof DialogStack!=='undefined'&&DialogStack.isPromoting(dlg))return;
  if(window.__detailSuppressReturn164){window.__detailSuppressReturn164=false;return;}
  const ret=window.__detailReturnTo164;
  window.__detailReturnTo164=null;
  if(ret&&typeof ret.reopen==='function'){
   setTimeout(()=>{try{ret.reopen();}catch{}},0);
  }
 });
}
function deleteTodoItem105(id){
 const idStr=String(id);
 const removed=todos105.find(x=>String(x.id)===idStr||String(x.id)===resolveTodoServerId171(idStr));
 if(!siteUser){
  todos105=todos105.filter(x=>String(x.id)!==idStr);
  localStorage.setItem(GUEST_TODOS_KEY105,JSON.stringify(todos105));
  if(removed)syncTodoButtons105(removed.songId,removed.difficulty,false);
  return;
 }
 todoMutationEpoch171++;
 const snapshot=todos105.map(x=>({...x}));
 const targetIds=new Set([idStr,resolveTodoServerId171(idStr)]);
 todos105=todos105.filter(x=>!targetIds.has(String(x.id)));
 if(removed)syncTodoButtons105(removed.songId,removed.difficulty,false);
 enqueueTodoWrite171(async()=>{
  try{
   const realId=resolveTodoServerId171(idStr);
   await api('/api/todos/'+encodeURIComponent(realId),{method:'DELETE'});
  }catch(err){
   todos105=snapshot;
   if(removed)syncTodoButtons105(removed.songId,removed.difficulty,removed.status==='pending');
   notifyTodoRerender171();
   toast(err?.message||'移除待打项失败，已回滚');
  }
 });
}
function formatTodoTarget105(t){
 if(t.targetType==='fc')return '目标 FULL COMBO';
 if(t.targetType==='aj')return '目标 ALL JUSTICE';
 if(t.targetType==='ajc')return '目标 AJC (1,010,000)';
 return '目标 '+(Number(t.targetValue||1007500)).toLocaleString();
}
function todoTargetKey164(t){
 if(t.targetType==='fc')return 'fc:975000';
 if(t.targetType==='aj')return 'aj:1000000';
 if(t.targetType==='ajc')return 'ajc:1010000';
 return 'score:'+Number(t.targetValue||1007500);
}
function parseTodoTargetKey164(val){
 const [type,raw]=String(val||'score:1007500').split(':');
 const num=Number(raw);
 if(type==='fc')return {targetType:'fc',targetValue:975000};
 if(type==='aj')return {targetType:'aj',targetValue:1000000};
 if(type==='ajc')return {targetType:'ajc',targetValue:1010000};
 return {targetType:'score',targetValue:Number.isInteger(num)&&num>=0&&num<=1010000?num:1007500};
}
const TODO_TARGET_PRESETS164=[
 ['score:1007500','SSS (1,007,500)'],
 ['score:1009000','SSS+ (1,009,000)'],
 ['score:1009500','1,009,500'],
 ['score:1009800','1,009,800'],
 ['aj:1000000','ALL JUSTICE'],
 ['fc:975000','FULL COMBO'],
 ['ajc:1010000','AJC (1,010,000)']
];
const TODO_RT_PRESETS231=[
 ['rt:17.00','单曲 RT 17.00（虹极线）'],
 ['rt:16.50','单曲 RT 16.50'],
 ['rt:16.00','单曲 RT 16.00（虹分线）'],
 ['rt:15.25','单曲 RT 15.25（白金线）']
];
function resolveTodoRatingSpec231(chart,rawRt,ver){
 const c=Number(chart?.constant);
 const rt=Number(rawRt);
 if(!Number.isFinite(c)||c<=0)return {ok:false,msg:'当前谱面缺少定数，无法按单曲 Rating 推算'};
 if(!Number.isFinite(rt)||rt<=0||rt>20)return {ok:false,msg:'请输入有效的单曲 Rating（如 16.00 / 17.00）'};
 const res=typeof minScoreForTargetRating231==='function'?minScoreForTargetRating231(c,rt,ver):{ok:false,reason:'invalid',maxRt:0,minScore:null};
 if(!res.ok){
  return {ok:false,maxRt:res.maxRt,msg:`该谱面定数 ${c.toFixed(1)} 当前上限单曲 RT ${Number(res.maxRt||0).toFixed(2)}，无法达到 ${rt.toFixed(2)}`};
 }
 const rk=typeof RANKS!=='undefined'?(RANKS.find(x=>res.minScore>=x[1])?.[2]||''):'';
 const already=chart?.played&&Number.isInteger(chart.score)&&chart.score>=res.minScore;
 return {
  ok:true,
  minScore:res.minScore,
  achievedRt:res.achievedRt,
  spec:{targetType:res.minScore===1010000?'ajc':'score',targetValue:res.minScore},
  msg:`定数 ${c.toFixed(1)} · 单曲 RT ${res.achievedRt.toFixed(2)} 需至少 ${res.minScore.toLocaleString()} 分${rk?`（${rk}）`:''}${already?` · 当前 ${chart.score.toLocaleString()} 已达标`:''}`
 };
}
function todoSongTitleMatches164(song,rawQuery){
 const raw=String(rawQuery||'').trim();
 if(!raw)return 1;
 const normFn=typeof searchNorm173==='function'?searchNorm173:normalizedAliasText;
 const q=normFn(raw);
 if(!q)return 1;
 if(String(song.id)===raw)return 1000;
 let best=0;
 const tNorm=normFn(song.title||'');
 if(tNorm===q)best=950;
 else if(tNorm.startsWith(q))best=830;
 else if(tNorm.includes(q))best=710;
 const aliases=typeof aliasIndex!=='undefined'&&aliasIndex instanceof Map?(aliasIndex.get(song.id)||[]):[];
 for(const a of aliases){
  const an=normFn(a);
  if(an===q){best=Math.max(best,920);break;}
  if(an.startsWith(q))best=Math.max(best,790);
  else if(an.includes(q))best=Math.max(best,660);
 }
 const py=typeof pinyinData==='object'&&pinyinData?(pinyinData[song.id]||[]):[];
 for(const p of py){
  const pn=normFn(p);
  if(pn===q){best=Math.max(best,750);break;}
  if(pn.startsWith(q))best=Math.max(best,620);
  else if(pn.includes(q))best=Math.max(best,520);
 }
 return best;
}
let todoSongCatalogCache166=null;
function getTodoSongCatalog166(allRows){
 const aliasCount=typeof aliasIndex!=='undefined'&&aliasIndex?aliasIndex.size:0;
 const aVer=typeof aliasVersion173==='number'?aliasVersion173:0;
 if(todoSongCatalogCache166&&todoSongCatalogCache166.rows===allRows&&todoSongCatalogCache166.aliasCount===aliasCount&&todoSongCatalogCache166.aVer===aVer){
  return todoSongCatalogCache166;
 }
 const songMap=new Map(),chartMap=new Map();
 for(const r of allRows){
  if(r.opLocked||r.level_index<0||r.level_index>4)continue;
  const sid=Number(r.id);
  chartMap.set(sid+':'+Number(r.level_index),r);
  let s=songMap.get(sid);
  if(!s){
   const gLbl=r.genre?(typeof genreDisplayLabel108==='function'?genreDisplayLabel108(r.genre):r.genre):'';
   s={id:sid,title:String(r.title||''),artist:String(r.artist||''),genre:r.genre||'',genreLabel:gLbl,jacket:r.jacket??sid,maxConst:-1,charts:[],_norm:null};
   songMap.set(sid,s);
  }
  s.charts.push(r);
  if(Number.isFinite(r.constant)&&r.constant>s.maxConst)s.maxConst=r.constant;
 }
 const allUniqueSongs=[...songMap.values()];
 for(const s of allUniqueSongs)s.charts.sort((a,b)=>a.level_index-b.level_index);
 allUniqueSongs.sort((a,b)=>b.maxConst-a.maxConst||a.title.localeCompare(b.title,'ja'));
 todoSongCatalogCache166={rows:allRows,aliasCount,aVer,songMap,chartMap,allUniqueSongs};
 return todoSongCatalogCache166;
}
function todoSongTitleFastMatch166(song,q,rawQuery=''){
 if(!q)return 1;
 const normFn=typeof searchNorm173==='function'?searchNorm173:normalizedAliasText;
 if(rawQuery&&String(song.id)===String(rawQuery).trim())return 1000;
 if(!song._norm){
  const tNorm=normFn(song.title||'');
  const aNorm=normFn(song.artist||'');
  const aliases=typeof aliasIndex!=='undefined'&&aliasIndex?(aliasIndex.get(song.id)||[]):[];
  const aliasNorms=[];
  for(const a of aliases){const an=normFn(a);if(an)aliasNorms.push(an);}
  const py=typeof pinyinData==='object'&&pinyinData?(pinyinData[song.id]||[]):[];
  const pyNorms=[];
  for(const p of py){const pn=normFn(p);if(pn)pyNorms.push(pn);}
  const hay=[tNorm,aNorm,...aliasNorms,...pyNorms].join(' ');
  song._norm={tNorm,aNorm,aliases,py,aliasNorms,pyNorms,hay};
 }
 const {tNorm,aNorm,aliasNorms,pyNorms,hay}=song._norm;
 let best=0;
 if(tNorm===q)best=950;
 else if(tNorm.startsWith(q))best=850;
 else if(tNorm.includes(q))best=710;
 for(const an of aliasNorms){
  if(an===q){best=Math.max(best,920);break;}
  if(an.startsWith(q))best=Math.max(best,790);
  else if(an.includes(q))best=Math.max(best,660);
 }
 for(const pn of pyNorms){
  if(pn===q){best=Math.max(best,750);break;}
  if(pn.startsWith(q))best=Math.max(best,620);
  else if(pn.includes(q))best=Math.max(best,520);
 }
 if(best<500&&aNorm&&aNorm.includes(q))best=500;
 if(best<480&&rawQuery){
  const tokens=typeof searchTokens173==='function'?searchTokens173(rawQuery):[q];
  if(tokens.length>1&&tokens.every(tok=>hay.includes(tok)))best=Math.max(best,480);
 }
 return best;
}
let todoFastB50Cache171=null;
function getTodoFastB50171(allRows,region,ver){
 if(todoFastB50Cache171&&todoFastB50Cache171.rows===allRows&&todoFastB50Cache171.region===region&&todoFastB50Cache171.ver===ver){
  return todoFastB50Cache171.engine;
 }
 const engine=typeof prepareFastB50Delta166==='function'?prepareFastB50Delta166(allRows,region,ver):null;
 todoFastB50Cache171={rows:allRows,region,ver,engine};
 return engine;
}
async function openTodoQueue105(opts={}){
 const owner=siteUser?.id||'guest';
 const hadCachedTodos=todosLoadedFor105===owner;
 if(!siteUser&&!hadCachedTodos){
  todos105=read(GUEST_TODOS_KEY105,[]);
  todosLoadedFor105='guest';
 }
 let coldLoading=Boolean(siteUser&&!hadCachedTodos);
 ensureDetailReturnHook164();
 const d=insightDialog('todoQueueDialog105','待打清单');
 d.classList.add('v105-dialog');
 const body=d.querySelector('.insight-body');
 let filterStatus=(opts&&['pending','done','all'].includes(opts.filterStatus))?opts.filterStatus:'pending';
 let listSearch=String(opts?.listSearch||'');
 // Difficulty filter is multi-select: empty set = all difficulties.
 const diffSet=new Set((Array.isArray(opts?.diffFilter)?opts.diffFilter:(opts?.diffFilter!=null&&opts.diffFilter!=='all'?[opts.diffFilter]:[])).map(Number).filter(n=>Number.isInteger(n)&&n>=0&&n<=4));
 let tagFilter=String(opts?.tagFilter||'all');
 let sortMode=String(opts?.sortMode||read(TODO_SORT_KEY264,'default')||'default');
 if(!['default','b50','op','gap','const_desc','const_asc','progress'].includes(sortMode))sortMode='default';
 let batchMode=false;
 const selectedIds=new Set();
 let batchTagDraft='';
 let toolsOpen=false;
 let smartDrawerOpen=false;
 let smartMode='choke';
 let smartOffset=0;
 let creditDrawerOpen=false;
 let creditIds=[];
 let pickerQuery='';
 let pickedSongId=null;
 let pickedDiff=3;
 let addTargetVal='score:1007500';
 let addCustomScore='';
 let addCustomRt='17.00';
 let addNoteDraft='';
 let addPinnedDraft=false;
 let addNoteOpen=false;
 // Add panel stays a single search row until a song is chosen (frees the first screen for the list itself).
 let pickerExpanded=false;
 let editingTargetId=null;
 let editingTargetMode='score';
 let editingCustomRt='';
 let editingNoteId=null;
 let editingNoteDraft='';
 const diffShortNames=['BAS','ADV','EXP','MAS','ULT'];

 const regionKey=libraryRegion==='cn'?'cn':(libraryRegion==='jp_all'?'jp_all':'mate');
 const baseCourseRows=courseRowsForVersion105(regionKey);
 const allRows=(typeof rows!=='undefined'&&Array.isArray(rows)&&rows.length&&libraryRegion==='intl')?rows:baseCourseRows;
 const {songMap,chartMap,allUniqueSongs}=getTodoSongCatalog166(allRows);
 const songBestOpMap=buildSongBestOpMap264(allRows);
 const fastLookup=(sid,di)=>chartMap.get(Number(sid)+':'+Number(di))||rowByKey105(sid,di);
 const firstSong=allUniqueSongs[0]||null;
 if(firstSong){
  pickedSongId=firstSong.id;
  const mas=firstSong.charts.find(c=>c.level_index===3)||firstSong.charts[firstSong.charts.length-1];
  pickedDiff=mas?mas.level_index:3;
 }

 const sortLabels={
  default:'置顶优先 · 最近更新',
  b50:'B50 收益最高',
  op:'净 OP 收益最高',
  gap:'距目标最近（差寸优先）',
  const_desc:'定数从高到低',
  const_asc:'定数从低到高',
  progress:'当前进度最高'
 };

 // Static outer shell: picker & list update independently so clicking songs/diffs never rebuilds the list or recalculates B50!
 body.innerHTML=`
  <div id="todoSummaryHost166"></div>
  <div id="todoReconcileHost264"></div>
  <div id="todoToolsHost264"></div>
  <div id="todoSmartDrawerHost264"></div>
  <div id="todoCreditHost264"></div>
  <div id="todoTabsHost166"></div>
  <div class="todo-add-bar107 todo-add-v164">
   <div class="todo-song-search-wrap164">
    <input id="todoSearchInput105" type="search" value="" placeholder="搜索歌名、别名或拼音添加至清单（下方独立选难度）…" aria-label="搜索歌名" autocomplete="off">
    <div id="todoSearchResults164" class="todo-search-results164" role="listbox" hidden></div>
   </div>
   <div id="todoPickerHost166"></div>
  </div>
  <div id="todoFilterHost264"></div>
  <div id="todoListHost166"></div>
  <div id="todoUndoHost264" class="todo-undo-host264" aria-live="polite"></div>
  <input id="todoJsonImportFile264" type="file" accept="application/json,.json" hidden>`;

 const summaryHost=$('#todoSummaryHost166');
 const reconcileHost=$('#todoReconcileHost264');
 const toolsHost=$('#todoToolsHost264');
 const smartDrawerHost=$('#todoSmartDrawerHost264');
 const creditHost=$('#todoCreditHost264');
 const tabsHost=$('#todoTabsHost166');
 const pickerHost=$('#todoPickerHost166');
 const filterHost=$('#todoFilterHost264');
 const listHost=$('#todoListHost166');
 const searchInp=$('#todoSearchInput105');
 const resultsBox=$('#todoSearchResults164');
 const jsonFileInp=$('#todoJsonImportFile264');

 const getActiveSong=()=>{
  if(pickedSongId==null||!songMap.has(pickedSongId)){
   const s=allUniqueSongs[0]||null;
   pickedSongId=s?s.id:null;
  }
  const active=pickedSongId!=null?songMap.get(pickedSongId)||null:null;
  if(active&&!active.charts.some(c=>c.level_index===pickedDiff)){
   const mas=active.charts.find(c=>c.level_index===3)||active.charts[active.charts.length-1];
   pickedDiff=mas?mas.level_index:3;
  }
  return active;
 };

 const undoHost=$('#todoUndoHost264');
 let undoTimer=null;
 const showUndo=(items,label)=>{
  if(!undoHost||!items.length)return;
  clearTimeout(undoTimer);
  undoHost.innerHTML=`<div class="todo-undo-bar264" role="status"><span>${esc(label)}</span><button type="button" class="btn small gold" id="todoUndoBtn264">撤销</button></div>`;
  $('#todoUndoBtn264').onclick=()=>{
   clearTimeout(undoTimer);
   undoHost.innerHTML='';
   restoreTodoItems264(items);
   toast(`已撤销，恢复 ${items.length} 首待打曲目`);
   renderCardsOnly();
  };
  undoTimer=setTimeout(()=>{undoHost.innerHTML='';},6000);
 };

 // Esc peels one layer at a time (inline editor → search results → add panel → drawers → tools → batch)
 // and only closes the list itself once nothing inside it is open.
 d.oncancel=e=>{
  const layer=()=>{
   if(editingNoteId!=null){editingNoteId=null;renderCardsOnly();return true;}
   if(editingTargetId!=null){editingTargetId=null;renderCardsOnly();return true;}
   if(resultsBox&&!resultsBox.hidden){resultsBox.hidden=true;return true;}
   if(pickerExpanded){pickerExpanded=false;addNoteOpen=false;renderPickerOnly();return true;}
   if(smartDrawerOpen){$('#todoSmartClose264')?.click();return true;}
   if(creditDrawerOpen){$('#todoCreditClose264')?.click();return true;}
   if(toolsOpen){toolsOpen=false;renderCardsOnly();return true;}
   if(batchMode){batchMode=false;selectedIds.clear();renderCardsOnly();return true;}
   return false;
  };
  if(layer())e.preventDefault();
 };

 const renderPickerOnly=()=>{
  const activeSong=getActiveSong();
  const activeChart=activeSong?fastLookup(activeSong.id,pickedDiff):null;
  const isAddRtPreset=addTargetVal.startsWith('rt:')&&addTargetVal!=='rt:custom';
  const isAddRtCustom=addTargetVal==='rt:custom';
  const addRtEval=isAddRtPreset?resolveTodoRatingSpec231(activeChart,addTargetVal.slice(3),constantVersion):isAddRtCustom?resolveTodoRatingSpec231(activeChart,addCustomRt,constantVersion):null;
  const addDisabled=!activeSong||(addRtEval&&!addRtEval.ok);
  const curSc=activeChart?.played&&Number.isInteger(activeChart.score)?activeChart.score:null;
  const curRk=curSc!=null?(RANKS.find(x=>curSc>=x[1])?.[2]||''):'';
  const curFc=activeChart?.full_combo==='alljusticecritical'?'AJC':activeChart?.full_combo==='alljustice'?'AJ':activeChart?.full_combo==='fullcombo'?'FC':'';
  const alreadyPending=activeChart?isInTodo105(activeChart.id,activeChart.level_index):false;
  pickerHost.innerHTML=`
   ${activeSong?`
   <div class="todo-picked-song-bar164" id="todoSelectedSong164">
    <img class="todo-picked-jacket164" src="/jacket/${activeSong.jacket}?v=90" width="40" height="40" loading="lazy" decoding="async" alt="">
    <div class="todo-picked-meta164">
     <b>${esc(activeSong.title)}</b>
     <small>${activeSong.genreLabel?`<span class="todo-genre-pill164">${esc(activeSong.genreLabel)}</span> `:''}${esc(activeSong.artist||'')}</small>
    </div>
    <div class="todo-picked-live264">
     <span>${curSc!=null?`<b>${curSc.toLocaleString()}</b>${curRk?` <em>${curRk}${curFc?'·'+curFc:''}</em>`:''}`:'<em>未游玩</em>'}</span>
     ${alreadyPending?'<small class="todo-inlist-tag264">已在清单</small>':''}
    </div>
    <button type="button" class="todo-picker-close264" id="todoPickerClose264" title="收起添加面板" aria-label="收起添加面板">✕</button>
   </div>
   <div class="todo-diff-bar164" id="todoDiffPick164" role="group" aria-label="选择谱面难度">
    ${activeSong.charts.map(c=>`<button type="button" class="todo-diff-btn164 diff-${c.level_index}${c.level_index===pickedDiff?' is-active':''}" data-todo-pick-diff="${c.level_index}" aria-pressed="${c.level_index===pickedDiff}"><b>${diffShortNames[c.level_index]||DIFF[c.level_index]}</b><small>${c.constant!=null?c.constant.toFixed(1):esc(c.level||'')}</small></button>`).join('')}
   </div>`:''}
   <div class="todo-add-row2-107 todo-add-target-row164">
    <select id="todoTargetSelect105" aria-label="设定目标">
     <optgroup label="按分数 / 点灯目标">
      ${TODO_TARGET_PRESETS164.map(([val,lbl])=>`<option value="${val}"${addTargetVal===val?' selected':''}>目标 ${lbl}</option>`).join('')}
      <option value="custom"${addTargetVal==='custom'?' selected':''}>自定义目标分…</option>
     </optgroup>
     <optgroup label="按单曲 Rating 反推目标分">
      ${TODO_RT_PRESETS231.map(([val,lbl])=>`<option value="${val}"${addTargetVal===val?' selected':''}>${lbl}</option>`).join('')}
      <option value="rt:custom"${isAddRtCustom?' selected':''}>自定义单曲 Rating…</option>
     </optgroup>
    </select>
    ${addTargetVal==='custom'?`<input id="todoCustomTargetInput164" type="number" inputmode="numeric" min="0" max="1010000" step="100" value="${esc(addCustomScore)}" placeholder="输入目标分 (如 1008500)" aria-label="自定义目标分数">`:''}
    ${isAddRtCustom?`<input id="todoCustomRtInput231" type="number" inputmode="decimal" min="1" max="18.5" step="0.01" value="${esc(addCustomRt)}" placeholder="目标单曲 RT (如 17.00)" aria-label="自定义单曲 Rating">`:''}
    <button type="button" class="btn small todo-add-note-toggle264${addNoteOpen||addNoteDraft||addPinnedDraft?' is-active':''}" id="todoAddNoteToggle264" title="添加备注、标签或置顶">${addPinnedDraft?'★ ':''}备注${addNoteDraft?'✓':''}</button>
    <button type="button" class="btn gold small" id="todoQuickAddBtn105"${addDisabled?' disabled':''}>${alreadyPending?'更新目标':'＋ 加入清单'}</button>
   </div>
   ${addNoteOpen?`
   <div class="todo-add-note-row264">
    <input id="todoAddNoteInput264" type="text" maxlength="110" value="${esc(addNoteDraft)}" placeholder="可选备注或 #标签（如：#推分 尾杀注意换手）" aria-label="添加备注或标签">
    <label class="todo-pin-check264"><input id="todoAddPinCheck264" type="checkbox"${addPinnedDraft?' checked':''}><span>置顶</span></label>
    <div class="todo-quick-tag-strip264">${TODO_QUICK_TAGS264.map(tg=>`<button type="button" class="todo-tag-chip264" data-add-quick-tag="${esc(tg)}">#${esc(tg)}</button>`).join('')}</div>
   </div>`:''}
   ${addRtEval?`<div class="todo-rt-preview231${addRtEval.ok?'':' is-err'}" id="todoAddRtPreview231" role="status">${esc(addRtEval.msg)}</div>`:''}`;

  pickerHost.querySelectorAll('[data-todo-pick-diff]').forEach(btn=>{
   btn.onclick=()=>{pickedDiff=Number(btn.dataset.todoPickDiff);renderPickerOnly();};
  });
  const addTargetSel=$('#todoTargetSelect105');
  if(addTargetSel){
   addTargetSel.onchange=()=>{
    addTargetVal=addTargetSel.value;
    renderPickerOnly();
    if(addTargetVal==='custom')$('#todoCustomTargetInput164')?.focus();
    else if(addTargetVal==='rt:custom')$('#todoCustomRtInput231')?.focus();
   };
  }
  const addCustomInp=$('#todoCustomTargetInput164');
  if(addCustomInp)addCustomInp.oninput=()=>{addCustomScore=addCustomInp.value;};
  const addRtInp=$('#todoCustomRtInput231');
  if(addRtInp)addRtInp.oninput=()=>{
   addCustomRt=addRtInp.value;
   const ev=resolveTodoRatingSpec231(activeChart,addCustomRt,constantVersion);
   const pv=$('#todoAddRtPreview231'),btn=$('#todoQuickAddBtn105');
   if(pv){pv.textContent=ev.msg;pv.classList.toggle('is-err',!ev.ok);}
   if(btn)btn.disabled=!activeSong||!ev.ok;
  };
  pickerHost.hidden=!pickerExpanded;
  pickerHost.classList.toggle('is-open264',pickerExpanded);
  const pickerClose=$('#todoPickerClose264');
  if(pickerClose)pickerClose.onclick=()=>{pickerExpanded=false;addNoteOpen=false;renderPickerOnly();};
  const noteToggle=$('#todoAddNoteToggle264');
  if(noteToggle)noteToggle.onclick=()=>{addNoteOpen=!addNoteOpen;renderPickerOnly();if(addNoteOpen)$('#todoAddNoteInput264')?.focus();};
  const addNoteInp=$('#todoAddNoteInput264');
  if(addNoteInp)addNoteInp.oninput=()=>{addNoteDraft=addNoteInp.value;};
  const addPinChk=$('#todoAddPinCheck264');
  if(addPinChk)addPinChk.onchange=()=>{addPinnedDraft=addPinChk.checked;renderPickerOnly();};
  pickerHost.querySelectorAll('[data-add-quick-tag]').forEach(btn=>{
   btn.onclick=()=>{
    const tg='#'+btn.dataset.addQuickTag;
    if(!addNoteDraft.includes(tg))addNoteDraft=(addNoteDraft.trim()?addNoteDraft.trim()+' ':'')+tg;
    renderPickerOnly();
   };
  });
  $('#todoQuickAddBtn105').onclick=()=>{
   const cur=getActiveSong();if(!cur)return;
   const r=fastLookup(cur.id,pickedDiff);if(!r)return;
   let spec;
   if(addTargetVal==='custom'){
    const num=Math.round(Number($('#todoCustomTargetInput164')?.value));
    if(!Number.isInteger(num)||num<0||num>1010000){toast('请输入 0 ～ 1,010,000 之间的目标分数');return;}
    spec={targetType:num===1010000?'ajc':'score',targetValue:num};
   }else if(addTargetVal.startsWith('rt:')){
    const rawRt=addTargetVal==='rt:custom'?$('#todoCustomRtInput231')?.value:addTargetVal.slice(3);
    const ev=resolveTodoRatingSpec231(r,rawRt,constantVersion);
    if(!ev.ok){toast(ev.msg);return;}
    spec=ev.spec;
   }else{
    spec=parseTodoTargetKey164(addTargetVal);
   }
   const parsedDraft=parseTodoMeta264(addNoteDraft);
   const noteStr=serializeTodoMeta264({pinned:addPinnedDraft||parsedDraft.pinned,tags:parsedDraft.tags,text:parsedDraft.text});
   addTodoItem105(r,spec,noteStr);
   addNoteDraft='';addPinnedDraft=false;addNoteOpen=false;pickerExpanded=false;
   renderPickerOnly();
   renderCardsOnly();
  };
 };

 // Precompute & cache baseline B50 across dialog opens (O(1) delta per card, 0ms reopen!)
 const fastB50=getTodoFastB50171(allRows,libraryRegion,constantVersion);

 let lastRenderedEntries=[];
 let lastMetaSnapshot={pendingCount:0,doneCount:0,aggB50Str:'+0.0000',aggOpStr:'+0.00'};

 const buildEnrichedEntry=(t)=>{
  const r=fastLookup(t.songId,t.difficulty);
  const dIdx=r?.level_index??t.difficulty??3;
  const estScore=t.targetType==='score'?Number(t.targetValue):t.targetType==='ajc'?1010000:t.targetType==='aj'?Math.max(1008000,r?.score||0):1007500;
  const targetScore=Math.max(estScore,r?.score||0);
  const targetCombo=t.targetType==='ajc'||targetScore===1010000?'alljusticecritical':t.targetType==='aj'?'alljustice':t.targetType==='fc'?'fullcombo':r?.full_combo;
  const sim=r&&Number.isFinite(r.constant)?(fastB50?fastB50.deltaForChart(r,targetScore):(typeof simulateB50WhatIf==='function'?simulateB50WhatIf(allRows,[{id:r.id,level_index:r.level_index,score:targetScore}],libraryRegion,constantVersion):null)):null;
  const curScore=r?.played&&Number.isInteger(r.score)?r.score:null;
  const metNow=t.status==='pending'&&isTodoMetByRow264(t,r);
  const scoreGap=metNow?0:(curScore!=null?Math.max(0,estScore-curScore):estScore);
  const curRt=curScore!=null&&Number.isFinite(r?.constant)?rating(r.constant,curScore,constantVersion):null;
  const nextRt=Number.isFinite(r?.constant)?rating(r.constant,targetScore,constantVersion):null;
  const curOp=Number.isFinite(r?.op)?r.op:0;
  const nextOp=Number.isFinite(r?.constant)&&typeof power==='function'?power(r.constant,targetScore,targetCombo):null;
  const songCurBestOp=songBestOpMap.get(Number(t.songId))||0;
  const netOpGain=(nextOp!=null&&nextOp>songCurBestOp)?(nextOp-songCurBestOp):0;
  const chartOpGain=(nextOp!=null&&nextOp>curOp)?(nextOp-curOp):0;
  const b50Units=sim&&sim.deltaUnits>0?sim.deltaUnits:0;
  const b50Gain=b50Units>0?`+${fmtB50Delta108(sim)}`:'';
  const fcTxt=r?.full_combo==='alljusticecritical'?'AJC':r?.full_combo==='alljustice'?'AJ':r?.full_combo==='fullcombo'?'FC':'';
  const rkTxt=curScore!=null?(RANKS.find(x=>curScore>=x[1])?.[2]||''):'';
  const denom=Math.max(1,estScore-950000);
  const pct=metNow?100:(curScore!=null?Math.min(100,Math.max(6,Math.round((curScore-950000)/denom*100))):0);
  const baseScore=Number.isInteger(t.baselineScore)?t.baselineScore:null;
  const basePct=(baseScore!=null&&curScore!=null&&curScore>baseScore)?Math.min(pct,Math.max(0,Math.round((baseScore-950000)/denom*100))):0;
  const pushedDelta=(baseScore!=null&&curScore!=null&&curScore>baseScore)?(curScore-baseScore):0;
  const genreTxt=r?.genre?(typeof genreDisplayLabel108==='function'?genreDisplayLabel108(r.genre):r.genre):'';
  const meta=parseTodoMeta264(t.note);
  const allTags=meta.tags.length?meta.tags:(meta.sourceTag?[meta.sourceTag]:[]);
  const isChoke=t.status==='pending'&&!metNow&&curScore!=null&&scoreGap>0&&scoreGap<=1500;
  // FC/AJ/AJC targets need the lamp, not just the score: a 1,008,500 without AJ is still "还差 AJ".
  const lampName=t.targetType==='fc'?'FC':t.targetType==='aj'?'AJ':t.targetType==='ajc'?'AJC':'';
  const lampMissing=t.status==='pending'&&!metNow&&!!lampName&&curScore!=null&&scoreGap===0;
  const shownPct=lampMissing?Math.min(pct,92):pct;
  const gapLabel=t.status==='done'?'已达成':metNow?'已达目标':lampMissing?`还差 ${lampName} 点灯`:curScore==null?`目标 ${lampName||estScore.toLocaleString()}`:`还差 +${scoreGap.toLocaleString()} 分${lampName?' · '+lampName:''}`;
  const resolvedScore=Number.isInteger(t.resolvedScore)?t.resolvedScore:(t.status==='done'?curScore:null);
  const doneDelta=t.status==='done'&&baseScore!=null&&resolvedScore!=null&&resolvedScore>baseScore?resolvedScore-baseScore:0;
  const doneDate=t.status==='done'&&t.resolvedAt?new Date(Number(t.resolvedAt)):null;
  const nextUp=t.status==='done'?nextTodoTargetAfter264(Math.max(resolvedScore??0,curScore??0),r?.full_combo):null;
  return {t,r,dIdx,estScore,targetScore,targetCombo,sim,curScore,metNow,scoreGap,curRt,nextRt,curOp,nextOp,netOpGain,chartOpGain,b50Units,b50Gain,fcTxt,rkTxt,pct:shownPct,basePct,pushedDelta,genreTxt,meta,allTags,isChoke,lampMissing,gapLabel,baseScore,resolvedScore,doneDelta,doneDate,nextUp};
 };

 const renderSmartDrawer=()=>{
  if(!smartDrawerOpen){smartDrawerHost.innerHTML='';return;}
  const pool=computeSmartTodoPool264(smartMode,allRows,fastB50,songBestOpMap);
  const pageItems=pool.slice(smartOffset,smartOffset+6);
  if(!pageItems.length&&smartOffset>0){smartOffset=0;}
  const visible=pool.slice(smartOffset,smartOffset+6);
  const modeTabs=[
   ['choke','补寸攻坚'],
   ['rating','推 Rating'],
   ['op','补 OP'],
   ['lamp','差点点灯'],
   ['n20','N20 新曲']
  ];
  smartDrawerHost.innerHTML=`
  <section class="todo-drawer264 todo-smart-drawer264" aria-label="智能荐曲">
   <div class="todo-drawer-head264">
    <div class="todo-mode-pills264" role="tablist">
     ${modeTabs.map(([k,lbl])=>`<button type="button" class="todo-mode-pill264${smartMode===k?' is-active':''}" data-smart-mode="${k}" role="tab" aria-selected="${smartMode===k}">${lbl}</button>`).join('')}
    </div>
    <div class="todo-drawer-actions264">
     ${pool.length>6?`<button type="button" class="btn small" id="todoSmartReroll264">换一批</button>`:''}
     ${visible.length?`<button type="button" class="btn gold small" id="todoSmartAddBatch264">一键加前 ${Math.min(5,visible.length)} 首</button>`:''}
     <button type="button" class="btn small" id="todoSmartClose264">收起</button>
    </div>
   </div>
   <div class="todo-smart-grid264">
    ${visible.length?visible.map((c,i)=>`
     <div class="todo-smart-card264">
      <img src="/jacket/${c.row.jacket??c.row.id}?v=90" width="38" height="38" loading="lazy" decoding="async" alt="">
      <div class="todo-smart-copy264">
       <div class="todo-smart-title264">
        <span class="course-diff-pill107 diff-${c.row.level_index}">${diffShortNames[c.row.level_index]||DIFF[c.row.level_index]} ${c.row.constant!=null?c.row.constant.toFixed(1):''}</span>
        <b>${esc(c.row.title)}</b>
       </div>
       <small><span>${esc(c.reason)}</span><em class="todo-gain-pill107${smartMode==='op'?' is-op':''}">${esc(c.badge)}</em></small>
      </div>
      <button type="button" class="btn small gold" data-smart-add-idx="${i}">+ 加入</button>
     </div>`).join(''):`<p class="todo-drawer-empty264">当前场景暂无更多未加入的推荐谱面（或请先同步成绩）。</p>`}
   </div>
  </section>`;

  smartDrawerHost.querySelectorAll('[data-smart-mode]').forEach(btn=>{
   btn.onclick=()=>{smartMode=btn.dataset.smartMode;smartOffset=0;renderSmartDrawer();};
  });
  const reroll=$('#todoSmartReroll264');
  if(reroll)reroll.onclick=()=>{smartOffset=(smartOffset+6)%Math.max(1,pool.length);renderSmartDrawer();};
  const closeBtn=$('#todoSmartClose264');
  if(closeBtn)closeBtn.onclick=()=>{smartDrawerOpen=false;renderSmartDrawer();renderCardsOnly();};
  const addBatch=$('#todoSmartAddBatch264');
  if(addBatch)addBatch.onclick=()=>{
   const pick=visible.slice(0,5);
   if(!pick.length)return;
   addTodoBatch171(pick.map(c=>({row:c.row,target:c.target,note:`#${c.tag}`})));
   renderSmartDrawer();
   renderCardsOnly();
  };
  smartDrawerHost.querySelectorAll('[data-smart-add-idx]').forEach(btn=>{
   btn.onclick=()=>{
    const c=visible[Number(btn.dataset.smartAddIdx)];
    if(!c)return;
    addTodoItem105(c.row,c.target,`#${c.tag}`);
    renderSmartDrawer();
    renderCardsOnly();
   };
  });
 };

 const drawCreditPool=(entries)=>{
  const pendingPool=entries.filter(e=>e.t.status==='pending');
  const pool=pendingPool.length?pendingPool:todos105.filter(t=>t.status==='pending').map(buildEnrichedEntry);
  if(!pool.length){creditIds=[];return;}
  const shuffled=[...pool];
  for(let i=shuffled.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));
   [shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];
  }
  creditIds=shuffled.slice(0,3).map(e=>String(e.t.id));
 };

 const renderCreditDrawer=(allEnriched)=>{
  if(!creditDrawerOpen){creditHost.innerHTML='';return;}
  const byId=new Map(allEnriched.map(e=>[String(e.t.id),e]));
  const picked=creditIds.map(id=>byId.get(id)).filter(e=>e&&e.t.status==='pending');
  creditHost.innerHTML=`
  <section class="todo-drawer264 todo-credit-drawer264" aria-label="1币3曲随机出勤抽签">
   <div class="todo-drawer-head264">
    <div class="todo-credit-heading264"><b>1 币 3 曲 · 本局推荐选曲</b><small>从待打列表随机抽取，免去机台前选择困难</small></div>
    <div class="todo-drawer-actions264">
     <button type="button" class="btn small gold" id="todoCreditReroll264">重抽 1 币</button>
     <button type="button" class="btn small" id="todoCreditClose264">收起</button>
    </div>
   </div>
   <div class="todo-credit-grid264">
    ${picked.length?picked.map((e,idx)=>`
     <div class="todo-credit-card264">
      <span class="todo-credit-slot264">TRACK ${idx+1}</span>
      <div class="todo-credit-main264">
       <img src="/jacket/${e.r?.jacket??e.t.songId}?v=90" width="42" height="42" loading="lazy" decoding="async" alt="">
       <div class="todo-credit-copy264">
        <b>${esc(e.r?.title||('曲目 #'+e.t.songId))}</b>
        <small><span class="course-diff-pill107 diff-${e.dIdx}">${diffShortNames[e.dIdx]||DIFF[e.dIdx]} ${e.r?.constant!=null?e.r.constant.toFixed(1):''}</span> ${esc(formatTodoTarget105(e.t))}</small>
        <small class="todo-credit-gap264">${esc(e.gapLabel)}${e.b50Gain?` · B50 ${e.b50Gain}`:''}</small>
       </div>
      </div>
      <div class="todo-credit-btns264">
       <button type="button" class="btn small" data-credit-swap="${idx}">换一首</button>
       ${e.r?`<button type="button" class="btn small" data-credit-chart="${e.t.songId}:${e.t.difficulty}">看谱</button>`:''}
       <button type="button" class="btn small gold" data-credit-done="${esc(e.t.id)}">已达成</button>
      </div>
     </div>`).join(''):`<p class="todo-drawer-empty264">待打列表中暂无未完成谱面，先添加或推荐几首吧。</p>`}
   </div>
  </section>`;

  const reroll=$('#todoCreditReroll264');
  if(reroll)reroll.onclick=()=>{drawCreditPool(lastRenderedEntries);renderCreditDrawer(allEnriched);};
  const closeBtn=$('#todoCreditClose264');
  if(closeBtn)closeBtn.onclick=()=>{creditDrawerOpen=false;renderCreditDrawer(allEnriched);renderCardsOnly();};
  creditHost.querySelectorAll('[data-credit-swap]').forEach(btn=>{
   btn.onclick=()=>{
    const slot=Number(btn.dataset.creditSwap);
    const used=new Set(creditIds);
    const pool=allEnriched.filter(e=>e.t.status==='pending'&&!used.has(String(e.t.id)));
    if(!pool.length){toast('待打列表中没有更多可替换曲目');return;}
    const pick=pool[Math.floor(Math.random()*pool.length)];
    creditIds[slot]=String(pick.t.id);
    renderCreditDrawer(allEnriched);
   };
  });
  creditHost.querySelectorAll('[data-credit-chart]').forEach(btn=>{
   btn.onclick=()=>{
    const [sid,di]=btn.dataset.creditChart.split(':').map(Number),r=fastLookup(sid,di);
    if(r&&window.DeepChuniArcade151?.openChartViewerForRow){
     window.DeepChuniArcade151.openChartViewerForRow(r);
    }
   };
  });
  creditHost.querySelectorAll('[data-credit-done]').forEach(btn=>{
   btn.onclick=()=>{
    const id=btn.dataset.creditDone;
    const ent=byId.get(id);
    updateTodoStatus105(id,'done',ent?.curScore??null);
    creditIds=creditIds.filter(x=>x!==id);
    renderCardsOnly();
   };
  });
 };

 const renderCardsOnly=()=>{
  const allEnriched=todos105.map(buildEnrichedEntry);
  const pendingEntries=allEnriched.filter(e=>e.t.status==='pending');
  const doneEntries=allEnriched.filter(e=>e.t.status==='done');
  const pendingCount=pendingEntries.length;
  const doneCount=doneEntries.length;
  const totalCount=allEnriched.length;
  const completionPct=totalCount?Math.round(doneCount/totalCount*100):0;
  const sevenDaysAgo=Date.now()-7*86400000;
  const doneRecent7d=doneEntries.filter(e=>Number(e.t.resolvedAt||0)>=sevenDaysAgo).length;

  // Accurate aggregate gains: deduplicate same-song OP gain under CHUNITHM highest-chart-per-song rule!
  const pendingMods=[];
  const bestTargetOpBySong=new Map();
  for(const e of pendingEntries){
   if(!e.r||!Number.isFinite(e.r.constant))continue;
   pendingMods.push({id:e.r.id,level_index:e.r.level_index,score:e.targetScore});
   if(Number.isFinite(e.nextOp)){
    const sid=Number(e.t.songId);
    if(e.nextOp>(bestTargetOpBySong.get(sid)||0))bestTargetOpBySong.set(sid,e.nextOp);
   }
  }
  let totalNetOpGain=0;
  for(const [sid,maxTargetOp] of bestTargetOpBySong){
   const curBest=songBestOpMap.get(sid)||0;
   if(maxTargetOp>curBest)totalNetOpGain+=(maxTargetOp-curBest);
  }
  const aggSim=pendingMods.length?(fastB50?fastB50.deltaForMods(pendingMods,fastLookup):(typeof simulateB50WhatIf==='function'?simulateB50WhatIf(allRows,pendingMods,libraryRegion,constantVersion):null)):null;
  const aggB50Str=aggSim&&aggSim.deltaUnits>0?`+${fmtB50Delta108(aggSim)}`:'+0.0000';
  const aggOpStr=`+${opFixed(totalNetOpGain,2)}`;
  lastMetaSnapshot={pendingCount,doneCount,aggB50Str,aggOpStr};

  // Detect met-but-still-pending items
  const metPending=pendingEntries.filter(e=>e.metNow);
  if(metPending.length){
   reconcileHost.innerHTML=`
   <div class="todo-reconcile-bar264" role="status">
    <span>检测到 <b>${metPending.length}</b> 首待打谱面当前成绩已达目标（${esc(metPending.slice(0,2).map(e=>e.r?.title||('#'+e.t.songId)).join('、'))}${metPending.length>2?' 等':''}）</span>
    <button type="button" class="btn small gold" id="todoAutoReconcileBtn264">一键全部标为已完成</button>
   </div>`;
   $('#todoAutoReconcileBtn264').onclick=()=>{
    const scores={};
    for(const e of metPending){if(Number.isInteger(e.curScore))scores[String(e.t.id)]=e.curScore;}
    bulkTodoAction264({action:'status',status:'done',ids:metPending.map(e=>String(e.t.id)),resolvedScores:scores});
    toast(`已将 ${metPending.length} 首达标曲目标记为已完成`);
    renderCardsOnly();
   };
  }else{
   reconcileHost.innerHTML='';
  }

  // Summary head (preserves #todoSmartRtBtn107 & #todoSmartOpBtn107 exact IDs!)
  summaryHost.innerHTML=`
  <div class="todo-summary-head107">
   <div class="todo-kpi-strip107">
    <span>待打 <b>${pendingCount}</b> · 已完成 <b>${doneCount}</b>${totalCount?` <em class="todo-rate-pill264">${completionPct}%</em>`:''}${doneRecent7d?` · 近7天 <b>+${doneRecent7d}</b>`:''}</span>
    <span>全部达标预计：B50 <b class="is-up">${aggB50Str}</b> · 净 OP <b class="is-up">${aggOpStr}</b></span>
   </div>
   <div class="todo-smart-btns107">
    <button type="button" class="btn small" id="todoSmartRtBtn107" title="自动将当前推 Rating 收益最高的前 3 首曲目加入清单">+ 推分<span class="todo-btn-suffix264">推荐</span></button>
    <button type="button" class="btn small" id="todoSmartOpBtn107" title="自动将当前补 OP 空间最大的前 3 首曲目加入清单">+ 补OP<span class="todo-btn-suffix264">推荐</span></button>
    <button type="button" class="btn small${smartDrawerOpen?' gold':''}" id="todoSmartPanelToggle264" title="按补寸/推分/补OP/N20 预览候选曲目">荐曲</button>
    <button type="button" class="btn small${creditDrawerOpen?' gold':''}" id="todoCreditDrawBtn264" title="随机抽取 1 币 3 首待打曲目">抽 1 币</button>
    <button type="button" class="btn small${toolsOpen?' gold':''}" id="todoToolsToggle264" title="沙盒联动、打卡图导出、JSON备份与整理">工具</button>
   </div>
  </div>`;

  // Collapsible tools utility strip
  if(toolsOpen){
   toolsHost.innerHTML=`
   <div class="todo-tools-strip264">
    <button type="button" class="btn small" id="todoSendSandbox264" title="将前 5 首高 B50 收益待打谱面送入 B50 模拟沙盒">送入 B50 沙盒</button>
    <button type="button" class="btn small" id="todoExportPng264" title="生成便携高清待打打卡清单 PNG">导出打卡图</button>
    <button type="button" class="btn small" id="todoCopyText264" title="复制纯文本待打清单">复制文本</button>
    <button type="button" class="btn small" id="todoExportJson264" title="导出 JSON 备份文件">导出 JSON</button>
    <button type="button" class="btn small" id="todoImportJson264" title="从 JSON 备份导入待打曲目">导入 JSON</button>
    ${doneCount?`<button type="button" class="btn small todo-danger-btn264" id="todoClearDone264">清理已完成 (${doneCount})</button>`:''}
   </div>`;
  }else{
   toolsHost.innerHTML='';
  }

  // Status tabs
  tabsHost.innerHTML=`
  <div class="v105-subtabs todo-tabs107" role="group" aria-label="待打清单状态筛选">
   <button type="button" class="btn small ${filterStatus==='pending'?'gold':''}" data-todo-tab="pending" aria-pressed="${filterStatus==='pending'}">待打 (${pendingCount})</button>
   <button type="button" class="btn small ${filterStatus==='done'?'gold':''}" data-todo-tab="done" aria-pressed="${filterStatus==='done'}">已完成 (${doneCount})</button>
   <button type="button" class="btn small ${filterStatus==='all'?'gold':''}" data-todo-tab="all" aria-pressed="${filterStatus==='all'}">全部 (${totalCount})</button>
  </div>`;

  // Collect dynamic tag counts across current status slice
  const statusSlice=allEnriched.filter(e=>filterStatus==='all'||e.t.status===filterStatus);
  const tagCounts=new Map();
  let pinnedInSlice=0,chokeInSlice=0;
  for(const e of statusSlice){
   if(e.meta.pinned)pinnedInSlice++;
   if(e.isChoke)chokeInSlice++;
   for(const tg of e.allTags)tagCounts.set(tg,(tagCounts.get(tg)||0)+1);
  }
  if(tagFilter!=='all'&&tagFilter!=='__pinned__'&&tagFilter!=='__choke__'&&!tagCounts.has(tagFilter))tagFilter='all';

  // Apply list filters
  const normFn=typeof searchNorm173==='function'?searchNorm173:normalizedAliasText;
  const lq=normFn(listSearch.trim());
  const filtered=statusSlice.filter(e=>{
   if(diffSet.size&&!diffSet.has(Number(e.dIdx)))return false;
   if(tagFilter==='__pinned__'&&!e.meta.pinned)return false;
   else if(tagFilter==='__choke__'&&!e.isChoke)return false;
   else if(tagFilter!=='all'&&tagFilter!=='__pinned__'&&tagFilter!=='__choke__'&&!e.allTags.includes(tagFilter))return false;
   if(lq){
    const noteMatch=normFn(e.t.note||'').includes(lq);
    const titleMatch=e.r?todoSongTitleMatches164(e.r,listSearch)>0:String(e.t.songId).includes(listSearch.trim());
    if(!noteMatch&&!titleMatch)return false;
   }
   return true;
  });

  // Apply sort (pinned items float to top in default mode; in metric modes, pure metric order with pinned tie-break)
  filtered.sort((a,b)=>{
   if(sortMode==='default'){
    const sa=a.t.status==='pending'?0:1,sb=b.t.status==='pending'?0:1;
    if(sa!==sb)return sa-sb;
    if(a.meta.pinned!==b.meta.pinned)return a.meta.pinned?-1:1;
    return (Number(b.t.updatedAt??b.t.createdAt)||0)-(Number(a.t.updatedAt??a.t.createdAt)||0);
   }
   if(sortMode==='b50'){
    return (b.b50Units-a.b50Units)||((b.r?.constant||0)-(a.r?.constant||0))||(a.scoreGap-b.scoreGap);
   }
   if(sortMode==='op'){
    return (b.netOpGain-a.netOpGain)||(b.chartOpGain-a.chartOpGain)||((b.r?.constant||0)-(a.r?.constant||0));
   }
   if(sortMode==='gap'){
    const ga=a.t.status==='done'?9e9:(a.curScore==null?5e8+a.scoreGap:a.scoreGap);
    const gb=b.t.status==='done'?9e9:(b.curScore==null?5e8+b.scoreGap:b.scoreGap);
    return (ga-gb)||((b.r?.constant||0)-(a.r?.constant||0));
   }
   if(sortMode==='const_desc'){
    return ((b.r?.constant??-1)-(a.r?.constant??-1))||(b.dIdx-a.dIdx);
   }
   if(sortMode==='const_asc'){
    return ((a.r?.constant??99)-(b.r?.constant??99))||(a.dIdx-b.dIdx);
   }
   if(sortMode==='progress'){
    return (b.pct-a.pct)||(a.scoreGap-b.scoreGap);
   }
   return 0;
  });

  lastRenderedEntries=filtered;
  const visibleIdSet=new Set(filtered.map(e=>String(e.t.id)));
  for(const sid of [...selectedIds]){if(!visibleIdSet.has(sid))selectedIds.delete(sid);}

  // Filter & sort bar (NOTE: uses type="text" intentionally so #todoSearchInput105 remains first input[type="search"]!)
  const hasTagChips=pinnedInSlice>0||chokeInSlice>0||tagCounts.size>0;
  const diffCounts=[0,0,0,0,0];
  for(const e of statusSlice){const di=Number(e.dIdx);if(di>=0&&di<=4)diffCounts[di]++;}
  filterHost.innerHTML=`
  <div class="todo-filter-bar264">
   <input id="todoListFilterInput264" type="text" value="${esc(listSearch)}" placeholder="筛选清单歌名 / 备注 / #标签…" aria-label="筛选清单">
   <div class="todo-diff-chips264" role="group" aria-label="按难度筛选（可多选，全不选为全部难度）">
    ${diffShortNames.map((n,i)=>{const c=diffCounts[i]||0,on=diffSet.has(i);return `<button type="button" class="todo-diff-chip264 d${i}${on?' is-on':''}" data-todo-diff="${i}" aria-pressed="${on}" title="${n} · ${c} 张"${c||on?'':' disabled'}>${n}</button>`;}).join('')}
   </div>
   <select id="todoSortSelect264" aria-label="排序方式">
    ${Object.entries(sortLabels).map(([k,lbl])=>`<option value="${k}"${sortMode===k?' selected':''}>${lbl}</option>`).join('')}
   </select>
   <button type="button" class="btn small${batchMode?' gold':''}" id="todoBatchToggle264">${batchMode?'退出批量':'批量管理'}</button>
  </div>
  ${hasTagChips?`
  <div class="todo-tag-filter-row264" role="group" aria-label="标签快捷筛选">
   <button type="button" class="todo-tag-pill264${tagFilter==='all'?' is-active':''}" data-todo-tag-filter="all">全部 (${statusSlice.length})</button>
   ${pinnedInSlice?`<button type="button" class="todo-tag-pill264 is-pin${tagFilter==='__pinned__'?' is-active':''}" data-todo-tag-filter="__pinned__">★ 置顶 (${pinnedInSlice})</button>`:''}
   ${chokeInSlice?`<button type="button" class="todo-tag-pill264 is-choke${tagFilter==='__choke__'?' is-active':''}" data-todo-tag-filter="__choke__">差寸 (${chokeInSlice})</button>`:''}
   ${[...tagCounts.entries()].sort((a,b)=>b[1]-a[1]).slice(0,10).map(([tg,cnt])=>`<button type="button" class="todo-tag-pill264${tagFilter===tg?' is-active':''}" data-todo-tag-filter="${esc(tg)}">#${esc(tg)} (${cnt})</button>`).join('')}
  </div>`:''}
  ${batchMode?`
  <div class="todo-batch-bar264">
   <span class="todo-batch-count264">已选 <b>${selectedIds.size}</b> / ${filtered.length}</span>
   <button type="button" class="btn small" id="todoBatchAll264">${selectedIds.size===filtered.length&&filtered.length?'取消全选':'全选当前'}</button>
   <select id="todoBatchTargetSel264" aria-label="批量修改目标"${selectedIds.size?'':' disabled'}>
    <option value="">批量改目标…</option>
    ${TODO_TARGET_PRESETS164.map(([v,l])=>`<option value="${v}">设为 ${l}</option>`).join('')}
   </select>
   <input id="todoBatchTagInp264" type="text" maxlength="16" value="${esc(batchTagDraft)}" placeholder="#标签" aria-label="批量添加标签"${selectedIds.size?'':' disabled'}>
   <button type="button" class="btn small" id="todoBatchTagApply264"${selectedIds.size?'':' disabled'}>打标签</button>
   <button type="button" class="btn small gold" id="todoBatchDone264"${selectedIds.size?'':' disabled'}>标已完成</button>
   <button type="button" class="btn small todo-danger-btn264" id="todoBatchDel264"${selectedIds.size?'':' disabled'}>删除</button>
  </div>`:''}`;

  // Cards list
  listHost.innerHTML=`<div class="v105-list todo-list107">${filtered.map(e=>{
   const {t,r,dIdx,curScore,curRt,nextRt,netOpGain,chartOpGain,b50Gain,fcTxt,rkTxt,pct,basePct,pushedDelta,genreTxt,meta,allTags,isChoke,metNow,lampMissing,gapLabel,baseScore,resolvedScore,doneDelta,doneDate,nextUp}=e;
   const curTargetKey=todoTargetKey164(t);
   const hasPreset=TODO_TARGET_PRESETS164.some(([v])=>v===curTargetKey);
   const isEditingCustom=String(editingTargetId)===String(t.id);
   const isEditingRt=isEditingCustom&&editingTargetMode==='rt';
   const isEditingNote=String(editingNoteId)===String(t.id);
   const editRtEval=isEditingRt?resolveTodoRatingSpec231(r,editingCustomRt,constantVersion):null;
   const checked=selectedIds.has(String(t.id));
   return `<article class="v105-row todo-card107 ${t.status==='done'?'is-done':''} ${meta.pinned?'is-pinned264':''} ${checked?'is-selected264':''}">
    ${batchMode?`<label class="todo-batch-chk264"><input type="checkbox" data-todo-sel-id="${esc(t.id)}"${checked?' checked':''} aria-label="选择此曲目"></label>`:''}
    <div class="todo-jacket-wrap264 diff-${dIdx}">
     <img class="todo-jacket107" src="/jacket/${r?.jacket??t.songId}?v=90" alt="" width="48" height="48" loading="lazy" decoding="async">
    </div>
    <div class="v105-row-meta todo-meta107">
     <div class="todo-title-line107">
      <span class="course-diff-pill107 diff-${dIdx}">${DIFF[dIdx]||'WE'} ${esc(r?.level||'')}${r?.constant!=null?' · '+r.constant.toFixed(1):''}</span>
      ${genreTxt?`<span class="todo-genre-pill164" title="乐曲分类">${esc(genreTxt)}</span>`:''}
      ${meta.pinned?'<span class="todo-pin-badge264" title="置顶优先">★</span>':''}
      <b${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(r?.title):''}>${esc(r?.title||('曲目 #'+t.songId))}</b>
      ${metNow?'<span class="todo-met-badge264">已达标</span>':(isChoke?'<span class="todo-choke-badge264">差寸</span>':'')}
     </div>
     <div class="todo-target-line164">
      <label class="todo-inline-target-wrap164" aria-label="快速更改目标">
       <select class="todo-inline-target164 ${t.status==='done'?'is-done':''}" data-todo-target-sel="${esc(t.id)}">
        <optgroup label="按分数 / 点灯目标">
         ${!hasPreset&&!isEditingCustom?`<option value="${esc(curTargetKey)}" selected>${esc(formatTodoTarget105(t))}</option>`:''}
         ${TODO_TARGET_PRESETS164.map(([val,lbl])=>`<option value="${val}"${!isEditingCustom&&curTargetKey===val?' selected':''}>目标 ${lbl}</option>`).join('')}
         <option value="custom"${isEditingCustom&&!isEditingRt?' selected':''}>自定义分数…</option>
        </optgroup>
        <optgroup label="按单曲 Rating 反推目标分">
         ${TODO_RT_PRESETS231.map(([val,lbl])=>`<option value="${val}">${lbl}</option>`).join('')}
         <option value="rt:custom"${isEditingRt?' selected':''}>自定义单曲 Rating…</option>
        </optgroup>
       </select>
      </label>
      ${isEditingCustom&&!isEditingRt?`<span class="todo-custom-edit164"><input type="number" inputmode="numeric" class="todo-custom-num164" data-todo-custom-num="${esc(t.id)}" min="0" max="1010000" step="100" value="${Number(t.targetValue||1007500)}" aria-label="自定义目标分"><button type="button" class="btn small gold" data-todo-custom-save="${esc(t.id)}">保存</button><button type="button" class="btn small" data-todo-custom-cancel="${esc(t.id)}">取消</button></span>`:''}
      ${isEditingRt?`<span class="todo-custom-edit164"><input type="number" inputmode="decimal" class="todo-custom-num164 todo-custom-rt231" data-todo-custom-rt="${esc(t.id)}" min="1" max="18.5" step="0.01" value="${esc(editingCustomRt)}" placeholder="如 17.00" aria-label="自定义单曲 Rating"><button type="button" class="btn small gold" data-todo-rt-save="${esc(t.id)}"${editRtEval&&!editRtEval.ok?' disabled':''}>保存</button><button type="button" class="btn small" data-todo-custom-cancel="${esc(t.id)}">取消</button></span>`:''}
      ${!isEditingCustom&&allTags.length?allTags.map(tg=>`<button type="button" class="todo-card-tag264" data-todo-tag-click="${esc(tg)}" title="按此标签筛选">#${esc(tg)}</button>`).join(''):''}
      ${!isEditingCustom&&!isEditingNote&&meta.text?`<span class="todo-note-text264" data-todo-edit-note="${esc(t.id)}" title="点击编辑备注">${esc(meta.text)}</span>`:''}
     </div>
     ${editRtEval?`<div class="todo-rt-preview231${editRtEval.ok?'':' is-err'}" data-todo-rt-preview="${esc(t.id)}" role="status">${esc(editRtEval.msg)}</div>`:''}
     ${isEditingNote?`
     <div class="todo-note-editor264">
      <input type="text" maxlength="120" class="todo-note-input264" data-todo-note-inp="${esc(t.id)}" value="${esc(editingNoteDraft)}" placeholder="输入备注或 #标签（如：#推分 注意结尾交互）" aria-label="编辑备注">
      <div class="todo-note-editor-bar264">
       <div class="todo-quick-tag-strip264">${TODO_QUICK_TAGS264.map(tg=>`<button type="button" class="todo-tag-chip264" data-edit-quick-tag="${esc(tg)}">#${esc(tg)}</button>`).join('')}</div>
       <div class="todo-note-editor-btns264">
        <button type="button" class="btn small gold" data-todo-note-save="${esc(t.id)}">保存</button>
        <button type="button" class="btn small" data-todo-note-cancel="${esc(t.id)}">取消</button>
       </div>
      </div>
     </div>`:''}
     <div class="todo-metrics-line107">
      <span>当前 <b>${curScore!=null?curScore.toLocaleString():'未游玩'}</b>${rkTxt?` (${rkTxt}${fcTxt?'·'+fcTxt:''})`:''}</span>
      ${t.status==='done'?`<span class="todo-done-replay264" title="达成战果">✓ ${doneDate?`${String(doneDate.getMonth()+1).padStart(2,'0')}-${String(doneDate.getDate()).padStart(2,'0')} `:''}达成${baseScore!=null&&resolvedScore!=null?` · ${baseScore.toLocaleString()} → <b>${resolvedScore.toLocaleString()}</b>${doneDelta>0?` <em>(+${doneDelta.toLocaleString()})</em>`:''}`:(resolvedScore!=null?` · <b>${resolvedScore.toLocaleString()}</b>`:'')}</span>`:`<span class="${lampMissing?'todo-lamp-gap264':''}">${esc(gapLabel)}</span>`}
      ${pushedDelta>0&&t.status==='pending'?`<span class="todo-pushed-pill264" title="加入清单后已提升">已推 +${pushedDelta.toLocaleString()}</span>`:''}
      ${nextRt!=null?`<span>RT ${curRt!=null?fixed(curRt):'0.00'} → <b>${fixed(nextRt)}</b></span>`:''}
      ${b50Gain?`<span class="todo-gain-pill107">B50 ${b50Gain}</span>`:''}
      ${netOpGain>0.004?`<span class="todo-gain-pill107 is-op">净OP +${opFixed(netOpGain,2)}</span>`:(chartOpGain>0.004?`<span class="todo-gain-pill107 is-op-sub" title="同曲其他难度实际 OP 更高，单谱提升但不增加全曲 OP">单谱 +${opFixed(chartOpGain,2)}</span>`:'')}
     </div>
     <div class="todo-prog-track107" title="目标进度 ${t.status==='done'?100:pct}%">${basePct>0&&t.status==='pending'?`<b class="todo-prog-base264" style="width:${basePct}%"></b>`:''}<i style="width:${t.status==='done'?100:pct}%"></i></div>
    </div>
    <div class="v105-row-actions todo-actions107">
     <button type="button" class="btn small todo-icon-btn264${meta.pinned?' is-pinned':''}" data-todo-pin="${esc(t.id)}" title="${meta.pinned?'取消置顶':'置顶优先'}" aria-label="${meta.pinned?'取消置顶':'置顶优先'}">${meta.pinned?'★':'☆'}</button>
     <button type="button" class="btn small todo-icon-btn264${isEditingNote||meta.text||meta.tags.length?' is-has-note':''}" data-todo-edit-note="${esc(t.id)}" title="编辑备注 / 标签" aria-label="编辑备注">✎</button>
     ${r?`<button type="button" class="btn small" data-todo-chart="${t.songId}:${t.difficulty}" title="查看高清本地谱面">看谱</button>`:''}
     ${r?`<button type="button" class="btn small" data-todo-detail="${t.songId}:${t.difficulty}">详情</button>`:''}
     ${nextUp?`<button type="button" class="btn small gold" data-todo-upgrade="${esc(t.id)}" title="以达成分为新基线，把目标升级为 ${nextUp.label} 并移回待打">升级 ${nextUp.label}</button>`:''}
     <button type="button" class="btn small ${t.status==='done'?'':'gold'}" data-todo-toggle="${t.id}" data-next="${t.status==='done'?'pending':'done'}">${t.status==='done'?'重开':'达成'}</button>
     <button type="button" class="btn small todo-del-btn107" data-todo-del="${t.id}" title="从清单移除">✕</button>
    </div>
   </article>`;
  }).join('')||(coldLoading?'<p class="empty">正在同步云端待打清单…</p>':(statusSlice.length?'<p class="empty">当前筛选条件下没有匹配的待打曲目，可清空筛选词或切换标签。</p>':'<p class="empty">当前分类暂无待打曲目，可点上方「+ 推分推荐 / + 补OP推荐 / 荐曲」一键导入，或在谱面点击「+ 待打」。</p>'))}</div>`;

  // Bind summary actions (preserve exact #todoSmartRtBtn107 & #todoSmartOpBtn107 instant behavior!)
  if($('#todoSmartRtBtn107'))$('#todoSmartRtBtn107').onclick=()=>{
   const recs=typeof ratingSongAdvice==='function'?ratingSongAdvice(allRows,{region:libraryRegion,version:constantVersion,lazyStats:true}):[];
   const fresh=recs.filter(x=>x&&Number.isInteger(x.id)&&!isInTodo105(x.id,x.level_index)).slice(0,3);
   if(!fresh.length){toast('前排推分推荐曲目已在待打清单中');return;}
   addTodoBatch171(fresh.map(item=>({row:item,target:{targetType:'score',targetValue:item.targetScore||1007500},note:'#推分'})));
   renderCardsOnly();
  };
  if($('#todoSmartOpBtn107'))$('#todoSmartOpBtn107').onclick=()=>{
   const recs=typeof recommendOP==='function'?recommendOP(allRows,{limit:12,lazyStats:true}):[];
   const fresh=recs.filter(x=>x&&Number.isInteger(x.id)&&!isInTodo105(x.id,x.level_index)).slice(0,3);
   if(!fresh.length){toast('前排补 OP 推荐曲目已在待打清单中');return;}
   addTodoBatch171(fresh.map(item=>({row:item,target:{targetType:'score',targetValue:item.targetScore||1009000},note:'#补OP'})));
   renderCardsOnly();
  };
  if($('#todoSmartPanelToggle264'))$('#todoSmartPanelToggle264').onclick=()=>{
   smartDrawerOpen=!smartDrawerOpen;
   if(smartDrawerOpen)creditDrawerOpen=false;
   renderSmartDrawer();
   renderCreditDrawer(allEnriched);
   renderCardsOnly();
  };
  if($('#todoCreditDrawBtn264'))$('#todoCreditDrawBtn264').onclick=()=>{
   creditDrawerOpen=!creditDrawerOpen;
   if(creditDrawerOpen){smartDrawerOpen=false;drawCreditPool(filtered);}
   renderSmartDrawer();
   renderCreditDrawer(allEnriched);
   renderCardsOnly();
  };
  if($('#todoToolsToggle264'))$('#todoToolsToggle264').onclick=()=>{
   toolsOpen=!toolsOpen;
   renderCardsOnly();
  };

  // Tools strip bindings
  if($('#todoSendSandbox264'))$('#todoSendSandbox264').onclick=()=>{
   const sourceList=(batchMode&&selectedIds.size)?filtered.filter(e=>selectedIds.has(String(e.t.id))):pendingEntries.slice().sort((a,b)=>b.b50Units-a.b50Units);
   const top5=sourceList.filter(e=>e.r&&Number.isFinite(e.r.constant)).slice(0,5);
   if(!top5.length){toast('没有可送入 B50 沙盒的待打谱面');return;}
   sandboxMods105=top5.map(e=>({id:Number(e.r.id),level_index:Number(e.r.level_index),score:e.targetScore}));
   openB50Sandbox105();
   toast(`已将 ${top5.length} 首待打曲目导入 B50 模拟沙盒`);
  };
  if($('#todoExportPng264'))$('#todoExportPng264').onclick=()=>{
   const filterParts=[];
   if(filterStatus!=='pending')filterParts.push(filterStatus==='done'?'已完成':'全部');
   if(diffSet.size)filterParts.push([...diffSet].sort((a,b)=>a-b).map(i=>diffShortNames[i]).join('+'));
   if(tagFilter==='__pinned__')filterParts.push('置顶');
   else if(tagFilter==='__choke__')filterParts.push('差寸');
   else if(tagFilter!=='all')filterParts.push('#'+tagFilter);
   exportTodoPosterPng264(filtered,{
    ...lastMetaSnapshot,
    scopeLabel:libraryRegion==='cn'?'国服曲库':libraryRegion==='intl'?'国际服曲库':'日服曲库',
    sortLabel:sortLabels[sortMode]||'默认',
    filterSummary:filterParts.join(' · ')
   });
  };
  if($('#todoCopyText264'))$('#todoCopyText264').onclick=async()=>{
   if(!filtered.length){toast('当前列表为空');return;}
   const lines=[
    `【DeepChuni 待打清单】待打 ${pendingCount} · 已完成 ${doneCount} · 预计 B50 ${aggB50Str} / 净OP ${aggOpStr}`,
    ...filtered.map((e,idx)=>{
     const mark=e.t.status==='done'?'[✓]':(e.meta.pinned?'[★]':'[ ]');
     const title=e.r?.title||('曲目 #'+e.t.songId);
     const dStr=`${diffShortNames[e.dIdx]||DIFF[e.dIdx]}${e.r?.constant!=null?' '+e.r.constant.toFixed(1):''}`;
     const cur=e.curScore!=null?e.curScore.toLocaleString():'未游玩';
     const noteTxt=e.t.note?` | ${e.t.note}`:'';
     return `${idx+1}. ${mark} ${title} [${dStr}] ${cur} -> ${formatTodoTarget105(e.t).replace(/^目标\s*/,'')}${e.b50Gain?` (B50 ${e.b50Gain})`:''}${noteTxt}`;
    })
   ];
   try{
    await navigator.clipboard.writeText(lines.join('\n'));
    toast(`已复制 ${filtered.length} 条待打清单文本`);
   }catch{
    toast('浏览器阻止了剪贴板访问，请使用导出 JSON');
   }
  };
  if($('#todoExportJson264'))$('#todoExportJson264').onclick=()=>{
   const payload={
    schema:'deepchuni.todo.v1',
    exportedAt:new Date().toISOString(),
    count:todos105.length,
    todos:todos105.map(t=>({songId:t.songId,difficulty:t.difficulty,targetType:t.targetType,targetValue:t.targetValue,note:t.note||'',status:t.status}))
   };
   const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json;charset=utf-8'});
   const url=URL.createObjectURL(blob),a=document.createElement('a');
   a.href=url;a.download=`DeepChuni_Todos_${new Date().toISOString().slice(0,10)}.json`;
   document.body.append(a);a.click();a.remove();
   setTimeout(()=>URL.revokeObjectURL(url),4000);
   toast(`已导出 ${todos105.length} 条待打清单 JSON`);
  };
  if($('#todoImportJson264'))$('#todoImportJson264').onclick=()=>{jsonFileInp?.click();};
  if($('#todoClearDone264'))$('#todoClearDone264').onclick=()=>{
   if(!doneCount)return;
   bulkTodoAction264({action:'clearDone'});
   toast(`已清理 ${doneCount} 条已完成待打项`);
   renderCardsOnly();
  };

  // Tabs & Filters bindings
  tabsHost.querySelectorAll('[data-todo-tab]').forEach(b=>b.onclick=()=>{filterStatus=b.dataset.todoTab;editingTargetId=null;editingNoteId=null;renderCardsOnly();});
  const listFilterInp=$('#todoListFilterInput264');
  if(listFilterInp){
   let filterTimer=null;
   listFilterInp.oninput=()=>{
    listSearch=listFilterInp.value;
    clearTimeout(filterTimer);
    filterTimer=setTimeout(()=>{
     const pos=listFilterInp.selectionStart;
     renderCardsOnly();
     const nextInp=$('#todoListFilterInput264');
     if(nextInp){nextInp.focus();if(pos!=null)try{nextInp.setSelectionRange(pos,pos);}catch{}}
    },90);
   };
  }
  filterHost.querySelectorAll('[data-todo-diff]').forEach(btn=>btn.onclick=()=>{
   const di=Number(btn.dataset.todoDiff);
   if(diffSet.has(di))diffSet.delete(di);else diffSet.add(di);
   renderCardsOnly();
  });
  const sortSel=$('#todoSortSelect264');
  if(sortSel)sortSel.onchange=()=>{
   sortMode=sortSel.value;
   try{localStorage.setItem(TODO_SORT_KEY264,JSON.stringify(sortMode));}catch{}
   renderCardsOnly();
  };
  const batchBtn=$('#todoBatchToggle264');
  if(batchBtn)batchBtn.onclick=()=>{batchMode=!batchMode;if(!batchMode)selectedIds.clear();renderCardsOnly();};
  filterHost.querySelectorAll('[data-todo-tag-filter]').forEach(b=>b.onclick=()=>{tagFilter=b.dataset.todoTagFilter;renderCardsOnly();});

  // Batch bar bindings
  if(batchMode){
   const allBtn=$('#todoBatchAll264');
   if(allBtn)allBtn.onclick=()=>{
    if(selectedIds.size===filtered.length&&filtered.length)selectedIds.clear();
    else for(const e of filtered)selectedIds.add(String(e.t.id));
    renderCardsOnly();
   };
   const bTarget=$('#todoBatchTargetSel264');
   if(bTarget)bTarget.onchange=()=>{
    if(!bTarget.value||!selectedIds.size)return;
    const spec=parseTodoTargetKey164(bTarget.value);
    bulkTodoAction264({action:'target',ids:[...selectedIds],targetType:spec.targetType,targetValue:spec.targetValue});
    toast(`已批量更新 ${selectedIds.size} 首待打目标`);
    renderCardsOnly();
   };
   const bTagInp=$('#todoBatchTagInp264');
   if(bTagInp)bTagInp.oninput=()=>{batchTagDraft=bTagInp.value;};
   const bTagApply=$('#todoBatchTagApply264');
   if(bTagApply)bTagApply.onclick=()=>{
    const cleanTag=String(batchTagDraft||'').replace(/^#+/,'').replace(/\s+/g,'').slice(0,14);
    if(!cleanTag){toast('请先输入标签名称（如 推分 / 出勤）');bTagInp?.focus();return;}
    const updates=[];
    for(const e of filtered){
     if(!selectedIds.has(String(e.t.id)))continue;
     const nextTags=e.meta.tags.includes(cleanTag)?e.meta.tags:[...e.meta.tags,cleanTag];
     updates.push({id:String(e.t.id),note:serializeTodoMeta264({pinned:e.meta.pinned,tags:nextTags,text:e.meta.text})});
    }
    if(updates.length){
     bulkTodoAction264({action:'note',updates});
     batchTagDraft='';
     toast(`已为 ${updates.length} 首曲目添加 #${cleanTag}`);
     renderCardsOnly();
    }
   };
   const bDone=$('#todoBatchDone264');
   if(bDone)bDone.onclick=()=>{
    const ids=[...selectedIds];if(!ids.length)return;
    const scores={};
    for(const e of filtered){if(selectedIds.has(String(e.t.id))&&Number.isInteger(e.curScore))scores[String(e.t.id)]=e.curScore;}
    bulkTodoAction264({action:'status',status:'done',ids,resolvedScores:scores});
    selectedIds.clear();
    toast(`已批量标记 ${ids.length} 首为已完成`);
    renderCardsOnly();
   };
   const bDel=$('#todoBatchDel264');
   if(bDel)bDel.onclick=()=>{
    const ids=[...selectedIds];if(!ids.length)return;
    const idSet=new Set([...ids,...ids.map(resolveTodoServerId171)]);
    const removed=todos105.filter(x=>idSet.has(String(x.id))).map(x=>({...x}));
    bulkTodoAction264({action:'delete',ids});
    selectedIds.clear();
    showUndo(removed,`已批量移除 ${ids.length} 首待打项`);
    renderCardsOnly();
   };
  }

  // Card-level interactions
  listHost.querySelectorAll('[data-todo-sel-id]').forEach(chk=>{
   chk.onchange=()=>{
    const id=resolveTodoServerId171(chk.dataset.todoSelId);
    if(chk.checked)selectedIds.add(id);else selectedIds.delete(id);
    renderCardsOnly();
   };
  });
  listHost.querySelectorAll('[data-todo-tag-click]').forEach(btn=>{
   btn.onclick=()=>{tagFilter=tagFilter===btn.dataset.todoTagClick?'all':btn.dataset.todoTagClick;renderCardsOnly();};
  });
  listHost.querySelectorAll('[data-todo-pin]').forEach(btn=>{
   btn.onclick=()=>{
    const id=resolveTodoServerId171(btn.dataset.todoPin);
    const item=todos105.find(x=>String(x.id)===String(id));
    if(!item)return;
    const m=parseTodoMeta264(item.note);
    const nextNote=serializeTodoMeta264({pinned:!m.pinned,tags:m.tags,text:m.text});
    updateTodoNote264(id,nextNote);
    toast(!m.pinned?'已置顶该待打曲目':'已取消置顶');
    renderCardsOnly();
   };
  });
  listHost.querySelectorAll('[data-todo-edit-note]').forEach(btn=>{
   btn.onclick=()=>{
    const id=resolveTodoServerId171(btn.dataset.todoEditNote);
    if(String(editingNoteId)===String(id)){editingNoteId=null;renderCardsOnly();return;}
    const item=todos105.find(x=>String(x.id)===String(id));
    if(!item)return;
    const m=parseTodoMeta264(item.note);
    editingNoteId=id;
    editingNoteDraft=serializeTodoMeta264({pinned:false,tags:m.tags,text:m.text});
    renderCardsOnly();
    const inp=listHost.querySelector(`[data-todo-note-inp="${CSS.escape(id)}"]`);
    if(inp){inp.focus();inp.setSelectionRange(inp.value.length,inp.value.length);}
   };
  });
  listHost.querySelectorAll('[data-todo-note-inp]').forEach(inp=>{
   const id=inp.dataset.todoNoteInp;
   inp.oninput=()=>{editingNoteDraft=inp.value;};
   inp.onkeydown=e=>{
    if(e.key==='Enter'){e.preventDefault();listHost.querySelector(`[data-todo-note-save="${CSS.escape(id)}"]`)?.click();}
    else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();editingNoteId=null;renderCardsOnly();}
   };
  });
  listHost.querySelectorAll('[data-edit-quick-tag]').forEach(btn=>{
   btn.onclick=()=>{
    const tg='#'+btn.dataset.editQuickTag;
    if(!editingNoteDraft.includes(tg))editingNoteDraft=(editingNoteDraft.trim()?editingNoteDraft.trim()+' ':'')+tg;
    const inp=listHost.querySelector(`[data-todo-note-inp="${CSS.escape(String(editingNoteId))}"]`);
    if(inp){inp.value=editingNoteDraft;inp.focus();}
   };
  });
  listHost.querySelectorAll('[data-todo-note-save]').forEach(btn=>{
   btn.onclick=()=>{
    const id=resolveTodoServerId171(btn.dataset.todoNoteSave);
    const item=todos105.find(x=>String(x.id)===String(id));
    if(!item)return;
    const oldMeta=parseTodoMeta264(item.note);
    const parsed=parseTodoMeta264(editingNoteDraft);
    const nextNote=serializeTodoMeta264({pinned:oldMeta.pinned||parsed.pinned,tags:parsed.tags,text:parsed.text});
    updateTodoNote264(id,nextNote);
    editingNoteId=null;
    toast('已保存备注与标签');
    renderCardsOnly();
   };
  });
  listHost.querySelectorAll('[data-todo-note-cancel]').forEach(btn=>{
   btn.onclick=()=>{editingNoteId=null;renderCardsOnly();};
  });
  listHost.querySelectorAll('[data-todo-target-sel]').forEach(sel=>{
   sel.onchange=()=>{
    const id=resolveTodoServerId171(sel.dataset.todoTargetSel);
    const item=todos105.find(x=>String(x.id)===String(id));
    const chart=item?fastLookup(item.songId,item.difficulty):null;
    if(sel.value==='custom'){
     editingTargetId=id;
     editingTargetMode='score';
     renderCardsOnly();
     const inp=listHost.querySelector(`[data-todo-custom-num="${CSS.escape(id)}"]`);
     if(inp){inp.focus();inp.select();}
     return;
    }
    if(sel.value==='rt:custom'){
     editingTargetId=id;
     editingTargetMode='rt';
     const defRt=chart&&Number.isFinite(chart.constant)?Math.min(chart.constant+(isParadiseLostRating120(constantVersion)?2:2.15),17.00).toFixed(2):'17.00';
     editingCustomRt=defRt;
     renderCardsOnly();
     const inp=listHost.querySelector(`[data-todo-custom-rt="${CSS.escape(id)}"]`);
     if(inp){inp.focus();inp.select();}
     return;
    }
    if(sel.value.startsWith('rt:')){
     editingTargetId=null;
     const ev=resolveTodoRatingSpec231(chart,sel.value.slice(3),constantVersion);
     if(!ev.ok){toast(ev.msg);renderCardsOnly();return;}
     const ok=updateTodoTarget164(id,ev.spec);
     if(ok){toast(`已按单曲 RT ${fmtRating2(ev.achievedRt)} 推算目标分：${ev.minScore.toLocaleString()}`);renderCardsOnly();}
     return;
    }
    editingTargetId=null;
    const ok=updateTodoTarget164(id,parseTodoTargetKey164(sel.value));
    if(ok){toast('已更新待打目标');renderCardsOnly();}
   };
  });
  listHost.querySelectorAll('[data-todo-custom-save]').forEach(btn=>{
   btn.onclick=()=>{
    const rawId=btn.dataset.todoCustomSave,id=resolveTodoServerId171(rawId);
    const inp=listHost.querySelector(`[data-todo-custom-num="${CSS.escape(rawId)}"]`)||listHost.querySelector(`[data-todo-custom-num="${CSS.escape(id)}"]`);
    const val=Math.round(Number(inp?.value));
    if(!Number.isInteger(val)||val<0||val>1010000){toast('请输入 0 ～ 1,010,000 之间的目标分数');return;}
    const spec={targetType:val===1010000?'ajc':'score',targetValue:val};
    const ok=updateTodoTarget164(id,spec);
    if(ok){editingTargetId=null;toast('已更新目标分数：'+val.toLocaleString());renderCardsOnly();}
   };
  });
  listHost.querySelectorAll('[data-todo-custom-rt]').forEach(inp=>{
   const rawId=inp.dataset.todoCustomRt,id=resolveTodoServerId171(rawId);
   const item=todos105.find(x=>String(x.id)===String(id));
   const chart=item?fastLookup(item.songId,item.difficulty):null;
   inp.oninput=()=>{
    editingCustomRt=inp.value;
    const ev=resolveTodoRatingSpec231(chart,editingCustomRt,constantVersion);
    const pv=listHost.querySelector(`[data-todo-rt-preview="${CSS.escape(rawId)}"]`)||listHost.querySelector(`[data-todo-rt-preview="${CSS.escape(id)}"]`);
    const saveBtn=listHost.querySelector(`[data-todo-rt-save="${CSS.escape(rawId)}"]`)||listHost.querySelector(`[data-todo-rt-save="${CSS.escape(id)}"]`);
    if(pv){pv.textContent=ev.msg;pv.classList.toggle('is-err',!ev.ok);}
    if(saveBtn)saveBtn.disabled=!ev.ok;
   };
   inp.onkeydown=e=>{
    if(e.key==='Enter'){e.preventDefault();(listHost.querySelector(`[data-todo-rt-save="${CSS.escape(rawId)}"]`)||listHost.querySelector(`[data-todo-rt-save="${CSS.escape(id)}"]`))?.click();}
    else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();editingTargetId=null;renderCardsOnly();}
   };
  });
  listHost.querySelectorAll('[data-todo-rt-save]').forEach(btn=>{
   btn.onclick=()=>{
    const rawId=btn.dataset.todoRtSave,id=resolveTodoServerId171(rawId);
    const item=todos105.find(x=>String(x.id)===String(id));
    const chart=item?fastLookup(item.songId,item.difficulty):null;
    const inp=listHost.querySelector(`[data-todo-custom-rt="${CSS.escape(rawId)}"]`)||listHost.querySelector(`[data-todo-custom-rt="${CSS.escape(id)}"]`);
    const ev=resolveTodoRatingSpec231(chart,inp?.value,constantVersion);
    if(!ev.ok){toast(ev.msg);return;}
    const ok=updateTodoTarget164(id,ev.spec);
    if(ok){editingTargetId=null;toast(`已按单曲 RT ${fmtRating2(ev.achievedRt)} 更新目标分：${ev.minScore.toLocaleString()}`);renderCardsOnly();}
   };
  });
  listHost.querySelectorAll('[data-todo-custom-cancel]').forEach(btn=>{
   btn.onclick=()=>{editingTargetId=null;renderCardsOnly();};
  });
  listHost.querySelectorAll('[data-todo-custom-num]').forEach(inp=>{
   inp.onkeydown=e=>{
    if(e.key==='Enter'){e.preventDefault();listHost.querySelector(`[data-todo-custom-save="${CSS.escape(inp.dataset.todoCustomNum)}"]`)?.click();}
    else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();editingTargetId=null;renderCardsOnly();}
   };
  });
  listHost.querySelectorAll('[data-todo-toggle]').forEach(b=>b.onclick=()=>{
   const id=resolveTodoServerId171(b.dataset.todoToggle),nextSt=b.dataset.next;
   const ent=allEnriched.find(x=>String(x.t.id)===String(id));
   updateTodoStatus105(id,nextSt,nextSt==='done'?(ent?.curScore??null):null);
   renderCardsOnly();
  });
  listHost.querySelectorAll('[data-todo-del]').forEach(b=>b.onclick=()=>{
   const rawId=String(b.dataset.todoDel),id=resolveTodoServerId171(rawId);
   const removed=todos105.find(x=>String(x.id)===rawId||String(x.id)===id);
   deleteTodoItem105(id);
   selectedIds.delete(rawId);selectedIds.delete(id);
   if(removed)showUndo([{...removed}],`已移除「${chartTitle105(removed.songId,removed.difficulty)}」`);
   renderCardsOnly();
  });
  listHost.querySelectorAll('[data-todo-upgrade]').forEach(b=>b.onclick=()=>{
   const id=resolveTodoServerId171(String(b.dataset.todoUpgrade));
   const ent=allEnriched.find(x=>String(x.t.id)===String(id));
   if(!ent?.nextUp)return;
   const base=Math.max(ent.resolvedScore??0,ent.curScore??0)||null;
   upgradeTodo264(id,ent.nextUp,base);
   toast(`已升级目标为 ${ent.nextUp.label}，移回待打`);
   renderCardsOnly();
  });
  listHost.querySelectorAll('[data-todo-chart]').forEach(b=>b.onclick=()=>{
   const [sid,di]=b.dataset.todoChart.split(':').map(Number),r=fastLookup(sid,di);
   if(r&&window.DeepChuniArcade151?.openChartViewerForRow){
    window.DeepChuniArcade151.openChartViewerForRow(r);
   }else{
    toast('当前谱面查看器尚未就绪');
   }
  });
  listHost.querySelectorAll('[data-todo-detail]').forEach(b=>b.onclick=()=>{
   const [sid,di]=b.dataset.todoDetail.split(':').map(Number),r=fastLookup(sid,di);
   if(r){
    // Stack the detail dialog on top: closing it reveals this list unchanged.
    window.__detailReturnTo164=null;
    detail(r);
   }
  });

  if(smartDrawerOpen)renderSmartDrawer();
  if(creditDrawerOpen)renderCreditDrawer(allEnriched);
 };

 // JSON import handler
 if(jsonFileInp){
  jsonFileInp.onchange=async()=>{
   const file=jsonFileInp.files?.[0];
   jsonFileInp.value='';
   if(!file)return;
   try{
    const text=await file.text();
    const parsed=JSON.parse(text);
    const rawArr=Array.isArray(parsed)?parsed:(Array.isArray(parsed?.todos)?parsed.todos:[]);
    if(!rawArr.length){toast('JSON 文件中没有有效的待打曲目');return;}
    const entries=[];
    for(const it of rawArr){
     const sid=Number(it?.songId??it?.song_id),di=Number(it?.difficulty??it?.level_index??3);
     if(!Number.isSafeInteger(sid)||sid<1||!Number.isInteger(di)||di<0||di>4)continue;
     const r=fastLookup(sid,di)||{id:sid,level_index:di,score:null,full_combo:null};
     const tt=['score','fc','aj','ajc'].includes(it?.targetType)?it.targetType:'score';
     const tv=Number.isInteger(Number(it?.targetValue))?Math.max(0,Math.min(1010000,Number(it.targetValue))):1007500;
     entries.push({row:r,target:{targetType:tt,targetValue:tv},note:String(it?.note||'').trim().slice(0,120)});
     if(entries.length>=60)break;
    }
    if(!entries.length){toast('未解析到合法谱面条目');return;}
    addTodoBatch171(entries);
    renderCardsOnly();
   }catch{
    toast('导入失败：JSON 格式无效');
   }
  };
 }

 const renderSearchResults=(openDropdown=true)=>{
  if(!resultsBox)return;
  const raw=searchInp?.value||'';
  pickerQuery=raw;
  const normFn=typeof searchNorm173==='function'?searchNorm173:normalizedAliasText;
  const q=normFn(raw);
  if(!q){
   resultsBox.hidden=true;
   resultsBox.innerHTML='';
   return;
  }
  const hits=[];
  for(const s of allUniqueSongs){
   const sc=todoSongTitleFastMatch166(s,q,raw);
   if(sc>0)hits.push({s,sc});
  }
  hits.sort((a,b)=>b.sc-a.sc||b.s.maxConst-a.s.maxConst||a.s.title.localeCompare(b.s.title,'ja'));
  const top=hits.slice(0,14).map(x=>x.s);
  if(!top.length){
   resultsBox.innerHTML='<div class="todo-search-empty164">未找到匹配歌名（支持曲名、别名、拼音与曲师）</div>';
   resultsBox.hidden=!openDropdown;
   return;
  }
  resultsBox.innerHTML=top.map(s=>{
   const aliases=s._norm?.aliases||(typeof aliasIndex!=='undefined'&&aliasIndex instanceof Map?(aliasIndex.get(s.id)||[]):[]);
   const py=s._norm?.py||(typeof pinyinData==='object'&&pinyinData?(pinyinData[s.id]||[]):[]);
   const chip=typeof bestMatchedAlias173==='function'?bestMatchedAlias173(aliases,raw,py):(aliases[0]||'');
   return `<button type="button" class="todo-search-item164${s.id===pickedSongId?' is-selected':''}" data-todo-pick-song="${s.id}" role="option">
   <img class="todo-search-jacket164" src="/jacket/${s.jacket}?v=90" width="40" height="40" loading="lazy" decoding="async" alt="">
   <span class="todo-search-copy164">
    <b${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(s.title):''}>${esc(s.title)}</b>
    <small>${s.genreLabel?`<em class="todo-genre-pill164">${esc(s.genreLabel)}</em> `:''}<span${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(s.artist):''}>${esc(s.artist||'')}</span></small>
   </span>
   ${chip?`<em class="todo-alias-pill173">${esc(chip)}</em>`:''}
  </button>`;
  }).join('');
  resultsBox.hidden=!openDropdown;
  resultsBox.querySelectorAll('[data-todo-pick-song]').forEach(btn=>{
   btn.onmousedown=e=>{e.preventDefault();};
   btn.onclick=()=>{
    const sid=Number(btn.dataset.todoPickSong);
    const s=songMap.get(sid);
    if(!s)return;
    pickedSongId=sid;
    const mas=s.charts.find(c=>c.level_index===3)||s.charts[s.charts.length-1];
    pickedDiff=mas?mas.level_index:3;
    pickerExpanded=true;
    pickerQuery='';
    if(searchInp)searchInp.value='';
    resultsBox.hidden=true;
    resultsBox.innerHTML='';
    renderPickerOnly();
   };
  });
 };
 if(searchInp){
  let searchTimer166=null;
  searchInp.oninput=()=>{
   clearTimeout(searchTimer166);
   if(!searchInp.value.trim()){renderSearchResults(false);return;}
   searchTimer166=setTimeout(()=>renderSearchResults(true),55);
  };
  searchInp.onfocus=()=>{if(searchInp.value.trim())renderSearchResults(true);};
  searchInp.onkeydown=e=>{
   if(e.key==='Escape'&&resultsBox&&!resultsBox.hidden){e.preventDefault();e.stopPropagation();resultsBox.hidden=true;}
   else if(e.key==='Enter'&&resultsBox&&!resultsBox.hidden){
    const first=resultsBox.querySelector('[data-todo-pick-song]');
    if(first){e.preventDefault();first.click();}
   }
  };
 }

 todoActiveRerender171=()=>{if(d.open)renderCardsOnly();};
 renderPickerOnly();
 renderCardsOnly();
 if(opts&&Number.isFinite(opts.scrollTop)&&opts.scrollTop>0){
  requestAnimationFrame(()=>{body.scrollTop=opts.scrollTop;});
 }
 // Non-blocking background hydration/sync (0ms dialog open! Epoch-guarded so it never overwrites optimistic edits)
 if(siteUser){
  const prevSig=JSON.stringify(todos105.map(t=>`${t.id}:${t.status}:${t.targetType}:${t.targetValue}:${t.note||''}:${t.updatedAt||0}`));
  const startEpoch=todoMutationEpoch171;
  loadTodos105(true).then(()=>{
   coldLoading=false;
   if(!d.open||startEpoch!==todoMutationEpoch171)return;
   const nextSig=JSON.stringify(todos105.map(t=>`${t.id}:${t.status}:${t.targetType}:${t.targetValue}:${t.note||''}:${t.updatedAt||0}`));
   if(!hadCachedTodos||nextSig!==prevSig)renderCardsOnly();
  }).catch(()=>{coldLoading=false;if(d.open&&!hadCachedTodos)renderCardsOnly();});
 }
}

// 6. B50 What-If Sandbox
function openB50Sandbox105(){
 const d=insightDialog('b50SandboxDialog105','B50 模拟沙盒');
 d.classList.add('v105-dialog');
 const body=d.querySelector('.insight-body');
 const renderSandbox=()=>{
  const sim=typeof simulateB50WhatIf==='function'?simulateB50WhatIf(rows,sandboxMods105,libraryRegion,constantVersion):null;
  if(!sim){body.innerHTML='<p class="empty">请先载入玩家成绩档案。</p>';return;}
  const deltaStr=sim.deltaUnits>0?`+${fmtB50Delta108(sim)}`:sim.deltaUnits<0?`-${fmtB50Delta108(sim)}`:'±0.0000';
  const sumDeltaStr=sim.deltaUnits>0?`+${fmtRating4(sim.deltaUnits)}`:sim.deltaUnits<0?`-${fmtRating4(-sim.deltaUnits)}`:'±0.00';
  body.innerHTML=`<div class="sb-console139">
   <div class="v105-kpis sb-kpis139">
    <div class="v105-kpi"><small>当前 ${sim.scope?.legacy?'B30':'B50'}</small><b>${fmtRating2(sim.beforeRating)}</b><span>总和 ${(sim.beforeTotalUnits/100).toFixed(2)} · ${esc(sim.scope.label)}</span></div>
    <div class="v105-kpi sb-kpi-target139"><small>模拟后 ${sim.scope?.legacy?'B30':'B50'}</small><b class="${sim.deltaUnits>0?'is-up':sim.deltaUnits<0?'is-down':''}">${fmtRating2(sim.afterRating)}</b><span>净变 ${deltaStr} · 总和 ${sumDeltaStr}</span></div>
    <div class="v105-kpi"><small>B30 #30 门槛</small><b>${(sim.b30FloorUnits/100).toFixed(2)}</b><span>高于此值进入旧曲榜</span></div>
    <div class="v105-kpi"><small>N20 #20 门槛</small><b>${(sim.n20FloorUnits/100).toFixed(2)}</b><span>高于此值进入新曲榜</span></div>
   </div>
   <div class="v105-toolbar sb-toolbar139">
    <input id="sbSearch105" type="search" placeholder="搜索曲名 / 别名 / 拼音…" aria-label="搜索曲名加入模拟">
    <select id="sbPick105" aria-label="选择要模拟的谱面"></select>
    <div class="sb-toolbar-btns139">
     <button type="button" class="btn gold small" id="sbAdd105" ${sandboxMods105.length>=5?'disabled':''}>+ 添加模拟 (${sandboxMods105.length}/5)</button>
     ${sandboxMods105.length?'<button type="button" class="btn small" id="sbTodoAll105">转入待打清单</button><button type="button" class="btn small sb-clear-btn139" id="sbClear105">清空</button>':''}
    </div>
   </div>
   <div class="v105-list sb-list139">${sandboxMods105.map((m,i)=>{
    const r=rowByKey105(m.id,m.level_index);
    const dIdx=r?.level_index??m.level_index??3;
    const beforeSingle=r?.played&&Number.isFinite(r.constant)?floorUnits105(rating(r.constant,r.score||0,constantVersion)):0;
    const afterSingle=r&&Number.isFinite(r.constant)?floorUnits105(rating(r.constant,m.score,constantVersion)):0;
    const gainUnits=afterSingle-beforeSingle;
    const simRank=RANKS.find(x=>m.score>=x[1])?.[2]||'';
    return `<article class="v105-row sb-card139 diff-accent-${dIdx}">
     <img class="sb-jacket139" src="/jacket/${r?.jacket||m.id}" alt="" width="52" height="52" loading="lazy" decoding="async">
     <div class="v105-row-meta sb-meta139">
      <div class="sb-title-row139">
       <span class="course-diff-pill107 diff-${dIdx}">${DIFF[dIdx]||'MAS'} ${esc(r?.level||'')}${r?.constant!=null?' · '+r.constant.toFixed(1):''}</span>
       <b${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(r?.title):''}>${esc(r?.title||('曲目 #'+m.id))}</b>
       ${simRank?`<span class="sb-rank-tag139">${m.score===1010000?'AJC':esc(simRank)}</span>`:''}
      </div>
      <div class="sb-metrics-row139">
       <span>原成绩 <b>${r?.played&&r?.score!=null?r.score.toLocaleString():'未游玩'}</b></span>
       <span>单曲 RT ${(beforeSingle/100).toFixed(2)} → <b>${(afterSingle/100).toFixed(2)}</b></span>
       ${gainUnits>0?`<span class="todo-gain-pill107">+${(gainUnits/100).toFixed(2)}</span>`:''}
      </div>
     </div>
     <div class="v105-row-actions sb-actions139">
      <input type="number" class="sb-score-input139" min="0" max="1010000" step="100" value="${m.score}" data-sb-score="${i}" aria-label="模拟分数">
      <div class="sb-presets139">
       <button type="button" class="btn small ${m.score===1007500?'gold':''}" data-sb-preset="${i}" data-val="1007500">SSS</button>
       <button type="button" class="btn small ${m.score===1009000?'gold':''}" data-sb-preset="${i}" data-val="1009000">SSS+</button>
       <button type="button" class="btn small ${m.score===1010000?'gold':''}" data-sb-preset="${i}" data-val="1010000">AJC</button>
      </div>
      <button type="button" class="btn small sb-del-btn139" data-sb-del="${i}" title="移除该模拟槽">移除</button>
     </div>
    </article>`;
   }).join('')||'<div class="sb-empty139"><b>尚未添加模拟谱面</b><span>在上方搜索并加入 1～5 张谱面，即可实时试算进榜阈值与总分变化。</span></div>'}</div>
   ${(sim.entered.length||sim.displaced.length)?`<div class="sb-displacement139"><b>榜单席位变动</b><span>${sim.entered.length?`新进榜：${sim.entered.map(x=>`${esc(x.title)} (${DIFF[x.level_index]})`).join('、')}`:''}${sim.entered.length&&sim.displaced.length?' · ':''}${sim.displaced.length?`挤出榜外：${sim.displaced.map(x=>`${esc(x.title)} (${DIFF[x.level_index]})`).join('、')}`:''}</span></div>`:''}
  </div>`;

  const fillPick=()=>{
   const raw=($('#sbSearch105')?.value||'').trim();
   const pool=(typeof rows!=='undefined'?rows:[]).filter(r=>!r.opLocked&&Number.isFinite(r.constant)&&(!raw||searchMatch(r,raw))).sort((a,b)=>(raw?todoSongTitleMatches164(b,raw)-todoSongTitleMatches164(a,raw):0)||(b.constant||0)-(a.constant||0)).slice(0,30);
   $('#sbPick105').innerHTML=pool.map(r=>`<option value="${r.id}:${r.level_index}"${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(r.title):''}>${esc(r.title)} (${DIFF[r.level_index]} · ${r.constant.toFixed(1)})</option>`).join('')||'<option value="">无匹配谱面</option>';
  };
  fillPick();
  $('#sbSearch105').oninput=fillPick;
  $('#sbAdd105').onclick=()=>{
   if(sandboxMods105.length>=5)return;
   const v=$('#sbPick105').value;if(!v)return;
   const [id,level_index]=v.split(':').map(Number),r=rowByKey105(id,level_index);if(!r)return;
   if(sandboxMods105.some(x=>x.id===id&&x.level_index===level_index)){toast('该谱面已在模拟槽中');return;}
   const target=r.score&&r.score>=1007500?Math.min(1010000,r.score>=1009000?1010000:1009000):1007500;
   sandboxMods105.push({id,level_index,score:target});renderSandbox();
  };
  if($('#sbClear105'))$('#sbClear105').onclick=()=>{sandboxMods105=[];renderSandbox();};
  if($('#sbTodoAll105'))$('#sbTodoAll105').onclick=async()=>{
   const batchEntries=sandboxMods105.map(m=>{const r=rowByKey105(m.id,m.level_index);return r?{row:r,target:{targetType:'score',targetValue:m.score},note:'来自 B50 沙盒'}:null;}).filter(Boolean);
   if(batchEntries.length)addTodoBatch171(batchEntries);
   toast('已全部加入待打清单');
  };
  body.querySelectorAll('[data-sb-score]').forEach(inp=>inp.onchange=()=>{
   const idx=Number(inp.dataset.sbScore),val=Math.max(0,Math.min(1010000,Math.round(Number(inp.value)||0)));
   sandboxMods105[idx].score=val;renderSandbox();
  });
  body.querySelectorAll('[data-sb-preset]').forEach(b=>b.onclick=()=>{
   sandboxMods105[Number(b.dataset.sbPreset)].score=Number(b.dataset.val);renderSandbox();
  });
  body.querySelectorAll('[data-sb-del]').forEach(b=>b.onclick=()=>{
   sandboxMods105.splice(Number(b.dataset.sbDel),1);renderSandbox();
  });
 };
 renderSandbox();
}

// Register To-Do, B50 Sandbox, Course Mode, and Course Random Pool into HOME_TOOL_LIST if available
if(typeof HOME_TOOL_LIST!=='undefined'&&Array.isArray(HOME_TOOL_LIST)){
 if(!HOME_TOOL_LIST.some(x=>x.id==='todo')){
  HOME_TOOL_LIST.splice(3,0,{id:'todo',homeId:'homeTodo105',shortLabel:'待打清单',label:'待打清单',icon:'',desc:'记录推分目标，同步成绩后自动完成',run:openTodoQueue105});
 }
 if(!HOME_TOOL_LIST.some(x=>x.id==='sandbox')){
  HOME_TOOL_LIST.splice(4,0,{id:'sandbox',homeId:'homeSandbox105',shortLabel:'B50 沙盒',label:'B50 模拟沙盒',icon:'',desc:'实时试算 1～5 首目标分与进榜门槛',run:openB50Sandbox105});
 }
 if(!HOME_TOOL_LIST.some(x=>x.id==='courses')){
  HOME_TOOL_LIST.splice(5,0,{id:'courses',homeId:'homeCourses105',shortLabel:'段位认定',label:'段位认定',icon:'',desc:'浏览官方段位曲池与个人课题曲成绩',run:()=>openCourseDialog105()});
 }
 if(!HOME_TOOL_LIST.some(x=>x.id==='courseRandom')){
  HOME_TOOL_LIST.splice(6,0,{id:'courseRandom',homeId:'homeCourseRandom105',shortLabel:'段位随机',label:'段位随机曲目',icon:'',desc:'按官方段位随机曲池抽曲挑战',run:()=>openCourseRandomDialog105()});
 }
}

async function openCourseRandomDialog105(presetVer=null,presetCourseId=null){
 const d=insightDialog('courseRandomDialog105','段位随机曲目抽选');
 d.classList.add('v105-dialog');
 const body=d.querySelector('.insight-body');
 body.innerHTML='<p class="note">正在加载官方段位曲池…</p>';
 await loadCourses105();
 if(!d.open)return;
 if(!coursesCache105?.versions){body.innerHTML='<p class="empty">段位数据暂不可用，请稍后重试。</p>';return;}
 const verList=[['cn','国服现行'],['mate','MATE'],['xverse','X-VERSE-X'],['verse','VERSE'],['luminous','LUMINOUS']];
 const defaultVer=typeof libraryRegion==='string'&&libraryRegion==='cn'?'cn':'mate';
 let verKey=presetVer&&coursesCache105.versions[presetVer]?presetVer:(coursesCache105.versions[defaultVer]?defaultVer:courseVersionKey105);
 const jpDefVer105=typeof defaultConstantVersion==='function'?defaultConstantVersion('jp'):25500;
 if(verKey!=='cn'||libraryRegion!=='cn'){
  await fetchQueryCatalog(libraryRegion==='jp_all'?'jp_all':'jp',jpDefVer105).catch(()=>{});
 }
 const getPoolCourses=vk=>{
  const vo=coursesCache105.versions[vk];
  const list=Array.isArray(vo)?vo:(vo?.courses||[]);
  return list.filter(c=>Array.isArray(c.tracks)&&c.tracks.some(t=>t.random));
 };
 let poolCourses=getPoolCourses(verKey);
 let selectedId=presetCourseId&&poolCourses.some(c=>c.id===presetCourseId)?presetCourseId:(poolCourses[0]?.id||'');
 const rollAndDraw=()=>{
  const allRows=courseRowsForVersion105(verKey);
  const rowMap=new Map(allRows.map(r=>[r.id+':'+r.level_index,r]));
  poolCourses=getPoolCourses(verKey);
  if(!poolCourses.some(c=>c.id===selectedId))selectedId=poolCourses[0]?.id||'';
  const course=poolCourses.find(c=>c.id===selectedId);
  if(!course){body.innerHTML='<p class="empty">该版本暂无随机曲池段位。</p>';return;}
  const picks=typeof drawCoursePoolTracks==='function'?drawCoursePoolTracks(course,allRows):{};
  const ev=courseResults(course,rowMap,picks,allRows);
  const firstRandomPool=course.tracks.find(t=>t.random)?(typeof resolveCourseTrackPool==='function'?resolveCourseTrackPool(course,course.tracks.find(t=>t.random),allRows):[]):[];
  const tierTxt=course.classTier||course.tier||'COURSE';
  const tierCls=courseTierClass107(tierTxt);
  const avgTxt=ev.avgScore!=null?` · 均分 ${ev.avgScore.toLocaleString()}${ev.minScore!=null?' · 最低 '+ev.minScore.toLocaleString():''}`:'';
  const baseTitleMap=courseBaseTitleMap142(allRows);
  body.innerHTML=`<div class="v105-toolbar course-toolbar107">
   <div class="v105-subtabs course-ver-tabs107" role="group" aria-label="段位版本">${verList.map(([k,n])=>`<button type="button" class="btn small ${verKey===k?'gold':''}" data-cr-ver="${k}" aria-pressed="${verKey===k}">${esc(n)}</button>`).join('')}</div>
   <div class="cr-filter-row107">
    <select id="crCourse105" aria-label="选择随机段位曲池">${poolCourses.map(c=>`<option value="${esc(c.id)}" ${c.id===selectedId?'selected':''}>${esc(c.classTier)} · ${esc(c.name)}</option>`).join('')}</select>
    <button type="button" class="btn gold small" id="crRollBtn105">曲池内重抽</button>
   </div>
  </div>
  <div class="course-summary-bar107">
   <span>候选曲池 <b>${firstRandomPool.length}</b> 首</span>
   <span>LIFE <b>${course.ruleInfo?.life??'—'}</b> (${esc(course.ruleInfo?.condition||'MISS')})</span>
   <span class="course-summary-tip107">点击重抽可继续模拟随机组合</span>
  </div>
  <article class="course-card105 ${tierCls}">
   <div class="course-head105">
    <div class="course-title-wrap107">
     <div class="course-title-line107">
      <span class="course-tier-badge107 ${tierCls}">${esc(tierTxt)}</span>
      <h4>${esc(course.name)}</h4>
      ${course.hasWE?'<span class="we-badge105">WORLD\'S END</span>':''}
      ${coursePassChip142(ev)}
     </div>
     <small class="course-rule-line107">LIFE ${course.ruleInfo?.life??'—'} (${esc(course.ruleInfo?.condition||'MISS')})${esc(avgTxt)}</small>
    </div>
   </div>
   <div class="course-tracks105 v105-list">${ev.resolved.map((item,idx)=>{
    const r=item.row,tr=item.track,isWE=(r?.level_index??tr.difficulty)===5;
    const dIdx=r?.level_index??tr.difficulty??3;
    const weLabel=isWE?`WORLD'S END${tr.level&&tr.level!=='-'?' '+tr.level:(r?.level&&r.level!=='0'&&r.level!=='WE'?' '+r.level:(r?.kanji?' '+r.kanji+'☆'+(r.star||''):''))}`:'';
    const constTxt=r?.constant!=null?` (${r.constant.toFixed(1)})`:'';
    const diffLabel=isWE?`<span class="we-badge105">${esc(weLabel)}</span>`:`<span class="course-diff-pill107 diff-${dIdx}">${esc(DIFF[dIdx]||'MASTER')}${r?.level||tr.level?' '+esc(r?.level||tr.level):''}${esc(constTxt)}</span>`;
    const isWeak=ev.weakestIndex===idx;
    const jacketSrc=courseJacketSrc142(tr,r,baseTitleMap);
    return `<div class="course-track105 v105-row${isWeak?' is-weak':''}">
     <img class="course-track-jacket107" src="${esc(jacketSrc)}" alt="" width="40" height="40" loading="lazy" decoding="async">
     <div class="course-track105-title v105-row-meta">
      <b><span class="course-track-idx107">TRACK ${idx+1}</span><span${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(r?.title||tr.title):''}>${esc(r?.title||tr.title)}</span>${isWeak?' <span class="v105-chip warn course-weak-tag142">弱项</span>':''}</b>
      <small>${diffLabel} <span class="course-score-meta107">${courseTrackScoreHTML142(item,isWE)}</span></small>
     </div>
     <div class="course-track-actions105 v105-row-actions">
      ${r?`<button type="button" class="btn small todo-btn105 ${isInTodo105(r.id,r.level_index)?'is-added':''}" data-cr-todo="${r.id}:${r.level_index}">${isInTodo105(r.id,r.level_index)?'已待打':'+ 待打'}</button><button type="button" class="btn small" data-cr-detail="${r.id}:${r.level_index}">详情</button>`:''}
     </div>
    </div>`;
   }).join('')||'<p class="empty">当前曲库暂无匹配该随机曲池的谱面。</p>'}</div>
  </article>`;
  body.querySelectorAll('[data-cr-ver]').forEach(b=>b.onclick=async()=>{
   verKey=b.dataset.crVer;selectedId='';
   if(verKey!=='cn')await fetchQueryCatalog(libraryRegion==='jp_all'?'jp_all':'jp',jpDefVer105).catch(()=>{});
   rollAndDraw();
  });
  $('#crCourse105').onchange=e=>{selectedId=e.target.value;rollAndDraw();};
  $('#crRollBtn105').onclick=rollAndDraw;
  body.querySelectorAll('[data-cr-detail]').forEach(b=>b.onclick=()=>{const [sid,di]=b.dataset.crDetail.split(':').map(Number),r=rowMap.get(sid+':'+di)||rowByKey105(sid,di);if(r)detail(r);});
  body.querySelectorAll('[data-cr-todo]').forEach(b=>b.onclick=async()=>{const [sid,di]=b.dataset.crTodo.split(':').map(Number),r=rowMap.get(sid+':'+di)||rowByKey105(sid,di);if(r)await toggleTodoItem105(r);});
 };
 rollAndDraw();
}

// 7. Same-Rating Gap Radar inside #communityPage
function radarSortItems106(list,sortBy,priorityKey){
 if(typeof compareGapRadarItems==='function')return list.sort((a,b)=>compareGapRadarItems(a,b,sortBy,priorityKey));
 return list.sort((a,b)=>sortBy==='gap_desc'?(b[priorityKey]-a[priorityKey]||(b.constant??-1)-(a.constant??-1)):sortBy==='constant_asc'?((a.constant??99)-(b.constant??99)||b[priorityKey]-a[priorityKey]):((b.constant??-1)-(a.constant??-1)||b[priorityKey]-a[priorityKey]));
}
function resolveChunirecBestBand108(ratingValue){
 const bands=typeof chunirecData==='object'&&chunirecData?.bestStats?.bands;
 if(!bands||typeof bands!=='object')return null;
 const avail=Object.keys(bands).filter(k=>Array.isArray(bands[k])&&bands[k].length>0).sort((a,b)=>Number(a)-Number(b));
 if(!avail.length)return null;
 const r=Number(ratingValue);
 if(!Number.isFinite(r))return avail.includes('16.5')?'16.5':avail[Math.floor(avail.length/2)];
 const floorKey=(Math.floor(Math.max(0,r)*10+1e-7)/10).toFixed(1);
 if(Array.isArray(bands[floorKey])&&bands[floorKey].length)return floorKey;
 if(r<Number(avail[0]))return avail[0];
 if(r>Number(avail[avail.length-1]))return avail[avail.length-1];
 let best=avail[0],bestDiff=Infinity;
 for(const k of avail){const d=Math.abs(Number(k)-r);if(d<bestDiff){bestDiff=d;best=k;}}
 return best;
}
function resolveSupportBandKey126(ratingValue){
 const r=Number(ratingValue);
 if(!Number.isFinite(r))return '16.5';
 return (Math.floor(Math.max(15,Math.min(17.7,r))*10+1e-7)/10).toFixed(1);
}
function chunisupportDistStats138(sample){
 const players=Math.max(1,Number(sample?.players)||0);
 const s=Number(sample?.s)||0,sp=Number(sample?.sp)||0,ss=Number(sample?.ss)||0,ssp=Number(sample?.ssp)||0;
 const sss=Number(sample?.sss)||0,sssp=Number(sample?.sssp)||0,max=Number(sample?.max)||0;
 const avg=Math.round(Number(sample?.avg)||0);
 const median=Number.isFinite(Number(sample?.median))&&Number(sample.median)>0?Math.round(Number(sample.median)):avg;
 const hasMidBuckets=(s+sp+ss+ssp)>0||Number.isFinite(Number(sample?.aaal));
 const knownAbove=s+sp+ss+ssp+sss+sssp+max;
 const aaal=Number.isFinite(Number(sample?.aaal))?Math.max(0,Number(sample.aaal)):(hasMidBuckets?Math.max(0,players-knownAbove):0);
 const buckets=[
  {lo:940000,hi:975000,n:aaal},
  {lo:975000,hi:990000,n:s},
  {lo:990000,hi:1000000,n:sp},
  {lo:1000000,hi:1005000,n:ss},
  {lo:1005000,hi:1007500,n:ssp},
  {lo:1007500,hi:1009000,n:sss},
  {lo:1009000,hi:1010000,n:sssp},
  {lo:1010000,hi:1010000,n:max}
 ];
 const total=buckets.reduce((a,b)=>a+b.n,0)||players;
 const quantile=q=>{
  const tgt=total*q;
  let acc=0;
  for(const b of buckets){
   if(b.n>0&&acc+b.n>=tgt){
    if(b.lo===b.hi)return b.hi;
    return Math.round(b.lo+(b.hi-b.lo)*((tgt-acc)/b.n));
   }
   acc+=b.n;
  }
  return 1010000;
 };
 const p25=hasMidBuckets?quantile(0.25):Math.max(940000,median-2000);
 const p75=hasMidBuckets?quantile(0.75):Math.min(1010000,median+1200);
 const iqr=Math.max(200,p75-p25);
 const pctOf=score=>{
  let p;
  if(!hasMidBuckets){
   const z=(score-median)/Math.max(400,iqr*0.7413);
   p=1/(1+Math.exp(-1.5*z));
  }else{
   let below=0;p=0;
   for(const b of buckets){
    if(score>=b.hi){
     if(b.lo===b.hi){p=(below+b.n*0.5)/total;break;}
     below+=b.n;
     p=below/total;
    }else if(score>b.lo){
     p=(below+b.n*((score-b.lo)/(b.hi-b.lo)))/total;
     break;
    }else{
     p=below/total;
     break;
    }
   }
  }
  // Enforce mathematical median consistency: score < median <= 0.49, score > median >= 0.51
  if(score<median&&p>0.49)p=0.49*Math.exp((score-median)/Math.max(500,iqr));
  if(score>median&&p<0.51)p=1-0.49*Math.exp((median-score)/Math.max(500,iqr));
  return Math.max(0.005,Math.min(0.995,p));
 };
 return {avg,median,p25,p75,iqr,pctOf};
}
function computeChunirecGapRadar105(allRows,diffFilter,mode,opts={}){
 const levelFilter=opts.levelFilter??'all';
 const sortBy=opts.sortBy||'constant_desc';
 const limit=opts.limit||50;
 const normFn=t=>typeof normChunirecTitle==='function'?normChunirecTitle(t):String(t||'').trim();
 const targetKind=mode==='strong'?'strong':'weak';
 const byIdDiff=new Map(),byTitleDiff=new Map();
 for(const r of allRows||[]){
  if(r.opLocked||!Number.isFinite(r.constant)||!r.played||!Number.isInteger(r.score))continue;
  if(targetKind==='weak'&&r.score<GAP_RADAR_MIN_WEAK_SCORE)continue;
  if(diffFilter!=='all'&&String(r.level_index)!==diffFilter)continue;
  if(levelFilter!=='all'&&String(r.level)!==String(levelFilter))continue;
  byIdDiff.set(chartKey(r),r);
  if(r.id<8000&&r.level_index<5){
   const titleKey=normFn(r.title)+':'+r.level_index;
   if(!byTitleDiff.has(titleKey))byTitleDiff.set(titleKey,r);
  }
 }
 const peers=new Map();
 const bandKey=opts.bandKey??resolveChunirecBestBand108(opts.playerRating);
 const bandEntries=bandKey&&Array.isArray(chunirecData?.bestStats?.bands?.[bandKey])?chunirecData.bestStats.bands[bandKey]:[];
 for(const entry of bandEntries){
  const row=byTitleDiff.get(normFn(entry.title)+':'+entry.difficulty);
  if(!row||!Number.isFinite(entry.avgScore)||entry.avgScore<=0||entry.avgScore>1010000)continue;
  peers.set(chartKey(row),{row,peerRef:Math.round(entry.avgScore),peerAvg:Math.round(entry.avgScore),peerMedian:null,peerSource:'rec',peerBand:bandKey,bestRank:entry.rank});
 }
 // ChuniSupport publishes exact median, mean, and 8-tier achievement counts for the same Rating band.
 // Use median as the robust center (eliminating <950k sightread/fail left-tail drag) and IQR + percentile for significance.
 const supportPcts=[];
 for(const sample of opts.supportCharts||[]){
  if(!sample||!Number.isFinite(sample.avg)||sample.avg<=0||sample.avg>1010000||!(sample.players>=5))continue;
  const row=byIdDiff.get(sample.id+':'+sample.difficulty);
  if(!row)continue;
  const dist=chunisupportDistStats138(sample);
  const sssp=(sample.sssp||0)+(sample.max||0);
  const peerPct=dist.pctOf(row.score);
  supportPcts.push(peerPct);
  peers.set(chartKey(row),{
   row,
   peerRef:dist.median,
   peerMedian:dist.median,
   peerAvg:dist.avg,
   peerIqr:dist.iqr,
   peerPct,
   peerSource:'support',
   peerBand:opts.supportBandKey,
   players:sample.players,
   sssRate:(sssp+(sample.sss||0))/sample.players,
   ssspRate:sssp/sample.players
  });
 }
 supportPcts.sort((a,b)=>a-b);
 const overallMedPct=supportPcts.length?supportPcts[Math.floor(supportPcts.length/2)]:0.5;
 const refCenter=supportPcts.length>=12?Math.max(0.40,Math.min(0.64,overallMedPct)):0.50;
 const pRating=Number(opts.playerRating)||16.5;
 const minStrongScore=pRating>=16.8?1007500:(pRating>=16.3?1005000:(pRating>=16.0?1000000:990000));
 const out=[],relWeakCandidates=[];
 for(const {row,...peer} of peers.values()){
  const scoreDelta=row.score-peer.peerRef;
  const rankBonus=peer.bestRank?(61-peer.bestRank)*1.6:0;
  const sampleBonus=peer.players?Math.min(40,Math.log10(peer.players+1)*18):0;
  if(peer.peerSource==='support'){
   const iqr=peer.peerIqr||400;
   const pct=peer.peerPct??0.5;
   const stdScale=Math.max(300,iqr*0.7413);
   const normZ=Math.abs(scoreDelta)/stdScale;
   const weakCut=Math.max(150,Math.round(iqr*0.12));
   const strongCut=Math.max(220,Math.round(iqr*0.22));
   if(targetKind==='weak'){
    const isAbsWeak=scoreDelta<=-weakCut&&pct<=Math.min(0.48,refCenter-0.03);
    if(isAbsWeak){
     const radarBadge='低于中位数 −'+Math.abs(scoreDelta).toLocaleString();
     const gapScore=200+sampleBonus+Math.min(140,normZ*48)+Math.max(0,(0.5-pct)*120)+(peer.ssspRate||0)*35;
     out.push({...row,...peer,scoreDelta,radarKind:'weak',radarBadge,gapScore,isRelativeWeak:false});
    }else if(supportPcts.length>=12&&overallMedPct>=0.62){
     const relDrop=overallMedPct>=0.82?0.08:0.14;
     if(scoreDelta<0||pct<=overallMedPct-relDrop){
      const topPct=Math.max(1,Math.min(99,Math.round((1-pct)*100)));
      const radarBadge=scoreDelta<0?('低于中位数 −'+Math.abs(scoreDelta).toLocaleString()):('相对偏弱 · 同段前 '+topPct+'%');
      const gapScore=120+sampleBonus+Math.max(0,(overallMedPct-pct)*220)+(scoreDelta<0?Math.min(60,normZ*24):0);
      relWeakCandidates.push({...row,...peer,scoreDelta,radarKind:'weak',radarBadge,gapScore,isRelativeWeak:true});
     }
    }
   }else{
    const strongPctFloor=Math.max(0.58,Math.min(0.82,refCenter+0.10));
    const baseStrong=row.score>=minStrongScore&&scoreDelta>0&&((scoreDelta>=strongCut&&pct>=strongPctFloor)||(peer.peerMedian>=1008800&&row.score>=1009300&&pct>=Math.max(0.68,refCenter+0.06)));
    const ultraSelective=supportPcts.length>=20&&overallMedPct>=0.78;
    const passStrong=baseStrong&&(!ultraSelective||pct>=Math.max(0.70,Math.min(0.92,overallMedPct+0.02))||(row.score>=1009500&&(peer.ssspRate||0)<=0.18));
    if(passStrong){
     const radarBadge='高于中位数 +'+scoreDelta.toLocaleString();
     const gapScore=200+sampleBonus+Math.min(140,normZ*46)+Math.max(0,(pct-0.5)*130)+(row.constant>=14.8?14:0)+((1-(peer.ssspRate||0))*18);
     out.push({...row,...peer,scoreDelta,radarKind:'strong',radarBadge,gapScore});
    }
   }
  }else{
   // chunirec BEST fallback (only for charts outside ChuniSupport coverage)
   const isWeak=scoreDelta<=-150;
   if(targetKind==='weak'&&!isWeak)continue;
   if(targetKind==='strong'&&(row.score<minStrongScore||scoreDelta<200))continue;
   const radarBadge=(isWeak?'低于 BEST 均分 −':'高于 BEST 均分 +')+Math.abs(scoreDelta).toLocaleString();
   const gapScore=isWeak
    ?180+rankBonus*1.5+Math.min(95,-scoreDelta/180)
    :180+Math.max(10,scoreDelta/18+rankBonus+(row.constant>=14.8?12:0));
   out.push({...row,...peer,scoreDelta,radarKind:targetKind,radarBadge,gapScore});
  }
 }
 if(targetKind==='weak'&&out.length<10&&relWeakCandidates.length){
  relWeakCandidates.sort((a,b)=>b.gapScore-a.gapScore);
  const need=Math.min(relWeakCandidates.length,Math.max(12,limit-out.length));
  out.push(...relWeakCandidates.slice(0,need));
 }
 radarSortItems106(out,sortBy,'gapScore');
 return out.slice(0,limit);
}
function effectiveRadarRating106(scopedCat=null,slotLimit=50){
 const poolRows=scopedCat&&typeof analysisRows==='function'?analysisRows(scopedCat):(typeof analysisRows==='function'?analysisRows():rows);
 if(Array.isArray(poolRows)&&poolRows.length){
  const played=poolRows.filter(r=>!r.deleted&&!r.unmatched&&r.level_index>=0&&r.level_index<5&&r.played&&Number.isInteger(r.score)&&Number.isFinite(r.rating));
  if(played.length){
   const picked=played.slice().sort((a,b)=>floorUnits105(b.rating)-floorUnits105(a.rating)||(b.rating||0)-(a.rating||0)||(b.score||0)-(a.score||0)).slice(0,slotLimit);
   const totalUnits=picked.reduce((s,r)=>s+floorUnits105(r.rating),0);
   return Math.floor(totalUnits/picked.length+1e-7)/100;
  }
 }
 return Number.isFinite(Number(current?.player?.rating))?Number(current.player.rating):16.5;
}
function radarBandSpec106(r,radiusUnits=5){
 const centerUnits=Math.max(0,Math.min(3000,floorUnits105(Number(r)||0)));
 const loUnits=Math.max(0,centerUnits-radiusUnits);
 const hiUnits=Math.min(3000,centerUnits+radiusUnits);
 const fmt=u=>(u/100).toFixed(2);
 return {
  centerLabel:fmt(centerUnits),
  radiusLabel:(radiusUnits/100).toFixed(2),
  ratingMin:Number(fmt(loUnits)),
  ratingMax:Number(fmt(hiUnits)),
  label:`${fmt(loUnits)}～${fmt(hiUnits)}`,
  widened:radiusUnits>5
 };
}
let radarRenderReq126=0;
async function radarTargetCatalog108(){
 const jc=current?.jsonCatalog||current?.meta?.jsonCatalog;
 const isJpSource=jc==='jp'||jc==='jp_all'||(!current?.sourceId&&(libraryRegion==='jp'||libraryRegion==='jp_all'));
 const jpDefVer108=typeof defaultConstantVersion==='function'?defaultConstantVersion('jp'):25500;
 const targetRegion=isJpSource?'jp':'cn',targetVersion=isJpSource?jpDefVer108:24500,targetKey=targetRegion+':'+targetVersion;
 let scopedCat=(typeof queryCatalogCache!=='undefined'&&queryCatalogCache.get(targetKey))||null;
 if(!scopedCat&&typeof fetchQueryCatalog==='function'){
  try{scopedCat=await fetchQueryCatalog(targetRegion,targetVersion);}catch{}
 }
 return {targetRegion,targetVersion,targetKey,scopedCat};
}
async function radarCnCatalog108(){
 const cnKey='cn:24500';
 let cnCat=(typeof queryCatalogCache!=='undefined'&&queryCatalogCache.get(cnKey))||null;
 if(!cnCat&&typeof fetchQueryCatalog==='function'){
  try{cnCat=await fetchQueryCatalog('cn',24500);}catch{}
 }
 return cnCat||(typeof baseCatalog!=='undefined'&&baseCatalog)||catalog||null;
}
async function loadGapRadarLocal106(){
 const v=catalog?.meta?.version||current?.meta?.version||24000;
 const {targetRegion,targetVersion,targetKey,scopedCat}=await radarTargetCatalog108();
 const scopedRows=scopedCat&&typeof analysisRows==='function'?analysisRows(scopedCat):null;
 // Fair cross-region local same-tier: ALWAYS evaluate player band on CN XVX (24500) catalog & CN constants Mixed B30.
 const cnCat=targetKey==='cn:24500'&&scopedCat?scopedCat:await radarCnCatalog108();
 const r=effectiveRadarRating106(cnCat,30);
 const strictSpec=radarBandSpec106(r,5);
 const key=`${v}:${targetKey}:cn-mixed30:${strictSpec.centerLabel}:${current?.key||''}`;
 if(localSample105&&localSample105._radarKey106===key)return localSample105;
 const unpackCompact139=raw=>{
  if(raw&&Array.isArray(raw.columns)&&Array.isArray(raw.charts)){
   const cols=raw.columns;
   return {...raw,charts:raw.charts.map(t=>{const o={};for(let i=0;i<cols.length;i++)o[cols[i]]=t[i];o.average=o.score_total/o.played;return o;})};
  }
  return raw;
 };
 let data=unpackCompact139(await api(`/api/community?version=${v}&ratingMin=${strictSpec.ratingMin}&ratingMax=${strictSpec.ratingMax}&format=compact`));
 const exactCount=Number(data?.sampleCount||0);
 if(exactCount<3){
  for(const radiusUnits of [15,50]){
   const spec=radarBandSpec106(r,radiusUnits);
   const wide=unpackCompact139(await api(`/api/community?version=${v}&ratingMin=${spec.ratingMin}&ratingMax=${spec.ratingMax}&format=compact`).catch(()=>null));
   if(wide&&Number(wide.sampleCount||0)>=3){data=wide;break;}
  }
 }
 if(data){
  data={...data,_radarKey106:key,_scopedRows108:scopedRows,_radarRating108:r,_targetRegion126:targetRegion,_targetVersion126:targetVersion,_scopedCat126:scopedCat};
 }
 return data;
}
function radarLevelOptions106(sourceRows=rows){
 const order=lv=>{const s=String(lv||'');const m=/^(\d+)(\+)?$/.exec(s);return m?Number(m[1])*2+(m[2]?1:0):-1;};
 const uniq=[...new Set((sourceRows||[]).filter(r=>r.level_index!==5).map(r=>r.level).filter(Boolean))].sort((a,b)=>order(b)-order(a));
 return '<option value="all">LV: 全部</option>'+uniq.map(lv=>`<option value="${esc(lv)}">LV ${esc(lv)}</option>`).join('');
}
async function renderGapRadarPanel105(){
 const root=$('#communityPage');if(!root)return;
 let panel=$('#gapRadarPanel105');
 if(!panel){panel=document.createElement('section');panel.id='gapRadarPanel105';root.append(panel);}
 panel.hidden=communityMode!=='radar';
 if(communityMode!=='radar')return;
 const reqId=++radarRenderReq126;
 panel.innerHTML='<p class="note">正在生成同分段数据对比…</p>';
 let extSupData=null;
 let extTargetRating=16.6;
 let extBandKey='16.6';
 try{
  const {scopedCat}=await radarTargetCatalog108();
  // Plan A: external ChuniSupport/chunirec alignment keeps Mixed B50 + 0.10 unchanged.
  const fittedVal=effectiveRadarRating106(scopedCat,50);
  extTargetRating=Number(((Number.isFinite(fittedVal)?fittedVal:16.5)+0.1).toFixed(2));
  extBandKey=resolveSupportBandKey126(extTargetRating);
  const recPromise=chunirecData?Promise.resolve(chunirecData):(typeof ensureChunirec108==='function'?ensureChunirec108():api('/api/community/chunirec').then(d=>chunirecData=d));
  const localPromise=loadGapRadarLocal106().catch(()=>null);
  const supPromise=(typeof ensureSupportBand108==='function'?ensureSupportBand108(extBandKey):api('/api/community/chunisupport?band='+encodeURIComponent(extBandKey))).catch(()=>null);
  const [recRes,localRes,supRes]=await Promise.all([recPromise.catch(()=>null),localPromise,supPromise]);
  if(reqId!==radarRenderReq126||communityMode!=='radar'||!panel.isConnected)return;
  if(recRes)chunirecData=recRes;
  localSample105=localRes;
  extSupData=supRes;
 }catch{}
 if(reqId!==radarRenderReq126||communityMode!=='radar'||!panel.isConnected)return;
 const radarRows=Array.isArray(localSample105?._scopedRows108)&&localSample105._scopedRows108.length?localSample105._scopedRows108:(typeof analysisRows==='function'?analysisRows():rows);
 const hasLocal=Boolean(localSample105&&Number(localSample105.sampleCount)>=3);
 const localItems=hasLocal&&typeof findGapRadarCharts==='function'?findGapRadarCharts(radarRows,localSample105,50,radarMode105,{diffFilter:radarDiff105,levelFilter:radarLevel106,sortBy:radarSort106}):[];
 const extSupportCharts=Array.isArray(extSupData?.charts)?extSupData.charts:[];
 const netItems=(chunirecData?.bestStats||extSupportCharts.length)?computeChunirecGapRadar105(radarRows,radarDiff105,radarMode105,{levelFilter:radarLevel106,sortBy:radarSort106,limit:50,playerRating:extTargetRating,bandKey:resolveChunirecBestBand108(extTargetRating),supportCharts:extSupportCharts,supportBandKey:extBandKey}):[];
 const usingLocal=radarTabView105==='local'&&hasLocal;
 const items=usingLocal?localItems:netItems;
 const itemMap=new Map(items.map(r=>[`${r.id}:${r.level_index}`,r]));
 const localBandTip=hasLocal?`本站同分段样本（国服 B30，共 ${localSample105?.sampleCount||0} 人）`:'本站同分段样本满 3 人后自动解锁';
 const renderRadarCard108=r=>{
  const kind=r.radarKind||(radarMode105==='strong'?'strong':'weak');
  const badge=r.radarBadge||r.advantageReason||(kind==='strong'?'同段优势谱面':'同段待补强');
  const deltaTone=r.scoreDelta==null?'is-weak':(r.scoreDelta>=0?'is-strong':'is-weak');
  const deltaText=r.scoreDelta==null?'未游玩':((r.scoreDelta>=0?'+':'')+r.scoreDelta.toLocaleString());
  const bestOnly=r.peerSource==='rec';
  const formatRate=rate=>Number.isFinite(rate)?(rate*100).toFixed(1).replace(/\.0$/,'')+'%':'—';
  const pctVal=Number.isFinite(r.peerPct)?Math.max(1,Math.min(99,Math.round(r.peerPct*100))):null;
  const pctLabel=pctVal==null?'—':(pctVal>=50?`超过 ${pctVal}%`:`落后 ${100-pctVal}%`);
  const pctTone=pctVal==null?'':(pctVal>=55?'is-strong':(pctVal<=45?'is-weak':''));
  const refVal=Number.isFinite(r.peerRef)?r.peerRef:Number(r.peerAvg||0);
  const metrics=usingLocal
   ?[
    ['同段均分',Number(r.peerAvg||0).toLocaleString(),''],
    ['与均分差',deltaText,deltaTone],
    ['入 B50 占比',`${Math.round((r.peerBestRate||0)*100)}%`,''],
    ['同段 SSS 率',`${Math.round((r.peerSSSRate||0)*100)}%`,'']
   ]
   :(bestOnly
    ?[
     ['BEST 入选均分',refVal.toLocaleString(),''],
     ['与 BEST 均分差',deltaText,deltaTone],
     ['同段 SSS+ 率','—',''],
     ['同段 SSS 率','—','']
    ]
    :[
     ['同段中位数',refVal.toLocaleString(),''],
     ['与中位数差',deltaText,deltaTone],
     ['同段排位',pctLabel,pctTone],
     ['SSS+ / SSS 率',`${formatRate(r.ssspRate)} / ${formatRate(r.sssRate)}`,'']
    ]);
  const srcChip=usingLocal?'':`<small>${bestOnly?'chunirec BEST':'ChuniSupport'}${r.players?' · '+r.players.toLocaleString()+' 人':''}</small>`;
  const added=isInTodo105(r.id,r.level_index);
  return `<article class="v105-row radar-card108 is-${kind}">
   <img class="jacket" src="/jacket/${r.jacket||r.id}?v=90" alt="" width="48" height="48" loading="lazy" decoding="async">
   <div class="v105-row-meta radar-meta108">
    <div class="radar-title-row108">
     <b${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(r.title):''} title="${esc(r.title)}">${esc(r.title)}</b>
     <span class="radar-badge108 is-${kind}">${esc(badge)}</span>
    </div>
    <div class="radar-sub-row108">
     <span class="radar-diff-pill108 diff-${r.level_index}">${DIFF[r.level_index]||'WE'} ${esc(r.level||'')}</span>
     <span class="radar-const108">定数 ${r.constant?.toFixed(1)??'—'}</span>
     <span class="radar-myscore108">我的 <b>${r.score!=null?r.score.toLocaleString():'未游玩'}</b></span>
     ${srcChip}
    </div>
    <div class="radar-metrics108">${metrics.map(([lbl,val,cls])=>`<div class="radar-metric108"><small>${esc(lbl)}</small><b class="${cls}">${esc(val)}</b></div>`).join('')}</div>
   </div>
   <div class="v105-row-actions radar-actions108">
    <button type="button" class="btn small todo-btn105 ${added?'is-added':''}" data-radar-todo="${r.id}:${r.level_index}">${added?'已待打':'+ 待打'}</button>
    <button type="button" class="btn small" data-radar-detail="${r.id}:${r.level_index}">详情</button>
   </div>
  </article>`;
 };
 const emptyTip=radarMode105==='weak'?'当前筛选暂无明显偏弱谱面（仅统计 ≥ 975,000 分谱面，可切换难度或等级）。':'当前筛选暂无明显优势谱面，可切换难度或等级。';
 panel.innerHTML=`<div class="v105-toolbar radar-toolbar105">
  <div class="v105-subtabs radar-src-row105" role="group" aria-label="雷达口径">
   <button type="button" class="btn small ${usingLocal?'gold':''}" data-radar-src="local" aria-pressed="${usingLocal}" ${hasLocal?`title="${esc(localBandTip)}"`:'disabled title="本站同分段样本满 3 人后自动解锁"'}>本站同分段 (${localSample105?.sampleCount||0} 人)</button>
   <button type="button" class="btn small ${!usingLocal?'gold':''}" data-radar-src="net" aria-pressed="${!usingLocal}">外部数据同分段对比</button>
  </div>
  <div class="v105-subtabs radar-mode-row106" role="group" aria-label="强弱视角">
   <button type="button" class="btn small ${radarMode105==='weak'?'gold':''}" data-radar-mode="weak" aria-pressed="${radarMode105==='weak'}">同段待补强</button>
   <button type="button" class="btn small ${radarMode105==='strong'?'gold':''}" data-radar-mode="strong" aria-pressed="${radarMode105==='strong'}">我的优势曲目</button>
  </div>
  <div class="radar-filter-row105" role="group" aria-label="难度、等级与排序筛选">
   <select id="radarDiffSel105" aria-label="谱面难度筛选"><option value="all">难度: 全部</option><option value="3">MASTER</option><option value="4">ULTIMA</option><option value="2">EXPERT</option><option value="1">ADVANCED</option><option value="0">BASIC</option></select>
   <select id="radarLevelSel106" aria-label="LV 难度筛选">${radarLevelOptions106(radarRows)}</select>
   <select id="radarSortSel106" aria-label="雷达排序方式"><option value="constant_desc">按定数降序</option><option value="gap_desc">按差距程度</option><option value="constant_asc">按定数升序</option></select>
  </div>
 </div>
 <div class="v105-list radar-list105">${items.map(renderRadarCard108).join('')||'<p class="empty">'+emptyTip+'</p>'}</div>`;

 if($('#radarDiffSel105')){$('#radarDiffSel105').value=radarDiff105;$('#radarDiffSel105').onchange=e=>{radarDiff105=e.target.value;renderGapRadarPanel105();};}
 if($('#radarLevelSel106')){$('#radarLevelSel106').value=radarLevel106;if($('#radarLevelSel106').value!==radarLevel106){radarLevel106='all';$('#radarLevelSel106').value='all';}$('#radarLevelSel106').onchange=e=>{radarLevel106=e.target.value;renderGapRadarPanel105();};}
 if($('#radarSortSel106')){$('#radarSortSel106').value=radarSort106;$('#radarSortSel106').onchange=e=>{radarSort106=e.target.value;renderGapRadarPanel105();};}
 panel.querySelectorAll('[data-radar-src]').forEach(b=>b.onclick=()=>{if(!b.disabled){radarTabView105=b.dataset.radarSrc;renderGapRadarPanel105();}});
 panel.querySelectorAll('[data-radar-mode]').forEach(b=>b.onclick=()=>{radarMode105=b.dataset.radarMode;renderGapRadarPanel105();});
 panel.querySelectorAll('[data-radar-detail]').forEach(b=>b.onclick=()=>{const [sid,di]=b.dataset.radarDetail.split(':').map(Number),r=itemMap.get(b.dataset.radarDetail)||rowByKey105(sid,di);if(r)detail(r);});
 panel.querySelectorAll('[data-radar-todo]').forEach(b=>b.onclick=async()=>{const [sid,di]=b.dataset.radarTodo.split(':').map(Number),r=itemMap.get(b.dataset.radarTodo)||rowByKey105(sid,di);if(r)await toggleTodoItem105(r);});
}
function wrapCommunityPage105(){
 const base=typeof window!=='undefined'?window.renderCommunityPage:(typeof renderCommunityPage==='function'?renderCommunityPage:null);
 if(typeof base!=='function'||base.__dcWrapped105||base.__dcLazyStub198)return;
 const wrapped=function(){
  const wantRadar=communityMode==='radar';
  base();
  const tabs=$('#communityPage .community-tabs');
  if(tabs&&!tabs.querySelector('[data-community-mode="radar"]')){
   tabs.insertAdjacentHTML('beforeend','<button class="btn" data-community-mode="radar">同分段数据对比</button>');
  }
  if(wantRadar){
   communityMode='radar';
   if($('#chunirecPanel'))$('#chunirecPanel').hidden=true;
   if($('#localCommunityPanel'))$('#localCommunityPanel').hidden=true;
  }
  $('#communityPage')?.querySelectorAll('[data-community-mode]').forEach(b=>{
   b.classList.toggle('gold',b.dataset.communityMode===communityMode);
   b.setAttribute('aria-pressed',String(b.dataset.communityMode===communityMode));
   b.onclick=()=>{communityMode=b.dataset.communityMode;render();};
  });
  renderGapRadarPanel105();
 };
 wrapped.__dcWrapped105=true;
 if(typeof window!=='undefined')window.renderCommunityPage=wrapped;
}
if(typeof window!=='undefined')window.__dcHookCommunity105=wrapCommunityPage105;
wrapCommunityPage105();

// 8. Course Mode inside Toolbox Dialog (#courseModeDialog105)
function indexCourseWETracks142(data){
 if(!data?.versions||typeof window==='undefined')return;
 const map=new Map();
 for(const vo of Object.values(data.versions)){
  const list=Array.isArray(vo)?vo:(vo?.courses||[]);
  for(const c of list)for(const tr of c.tracks||[]){
   if(tr.difficulty===5&&!tr.random&&tr.id!=null&&!map.has(Number(tr.id))){
    const meta=typeof parseWELevelMeta142==='function'?parseWELevelMeta142(tr.level):{kanji:null,star:null,level:tr.level||'WE'};
    map.set(Number(tr.id),{title:tr.title||'',level:meta.level,kanji:meta.kanji,star:meta.star});
   }
  }
 }
 window.__coursesWeById142=map;
}
async function loadCourses105(){
 if(coursesCache105?.versions?.cn&&coursesCache105?.versions?.mate){indexCourseWETracks142(coursesCache105);return coursesCache105;}
 if(coursesLoading105)return null;
 coursesLoading105=true;
 try{
  const rev=typeof buildRev105==='function'?buildRev105():'139';
  coursesCache105=await api('/api/courses?rev='+encodeURIComponent(rev));
  indexCourseWETracks142(coursesCache105);
  if(typeof setRows==='function'&&Array.isArray(rows)&&rows.some(r=>r.level_index===5&&/^WORLD'S END #/.test(r.title||'')))setRows();
 }catch{coursesCache105=null;}
 finally{coursesLoading105=false;}
 return coursesCache105;
}
function courseBaseTitleMap142(allRows){
 const map=new Map();
 for(const r of allRows||[]){
  if(!r||r.level_index>=5||!r.title)continue;
  const k=typeof normCourseText105==='function'?normCourseText105(r.title):String(r.title).toLowerCase().trim();
  if(k&&!map.has(k))map.set(k,r);
 }
 return map;
}
function courseJacketSrc142(tr,r,baseTitleMap){
 if(r?.jacket!=null)return `/jacket/${r.jacket}`;
 if(r?.origin_id!=null)return `/jacket/${r.origin_id}`;
 if((tr?.difficulty===5||r?.level_index===5)&&baseTitleMap){
  const tk=typeof normCourseText105==='function'?normCourseText105(r?.title||tr?.title):String(r?.title||tr?.title||'').toLowerCase().trim();
  const base=tk?baseTitleMap.get(tk):null;
  if(base?.id!=null)return `/jacket/${base.jacket??base.id}`;
 }
 if(r?.id!=null)return `/jacket/${r.id}`;
 if(tr?.id!=null&&tr.difficulty!==5)return `/jacket/${tr.id}`;
 return '/theme/xvx-logo';
}
function coursePassChip142(ev){
 if(!ev||!ev.allPlayed)return '';
 if(ev.allAJ)return '<span class="v105-chip ok">全曲 AJ</span>';
 if(ev.allFC)return '<span class="v105-chip ok">全曲 FC</span>';
 if(ev.allSSSP)return '<span class="v105-chip ok">全曲 SSS+</span>';
 if(ev.allSSS)return '<span class="v105-chip ok">全曲 SSS</span>';
 if(ev.minScore!=null&&ev.minScore>=1005000)return '<span class="v105-chip ok">通关稳健</span>';
 if(ev.minScore!=null&&ev.minScore>=995000)return '<span class="v105-chip">有望通关</span>';
 return '<span class="v105-chip warn">需补弱项</span>';
}
function courseTrackScoreHTML142(item,isWE){
 if(item?.score!=null){
  const rk=typeof rankOf==='function'?rankOf({score:item.score}):'';
  const rkLabel=typeof RANKS!=='undefined'?(RANKS.find(x=>x[0]===rk)?.[2]||''):'';
  const fcTxt=item.full_combo==='alljusticecritical'?'AJC':item.full_combo==='alljustice'?'AJ':item.full_combo==='fullcombo'?'FC':'';
  const rankImg=rk?`<img class="course-rank-icon142" src="/asset/music_rank_${encodeURIComponent(rk)}" alt="${esc(rkLabel||rk)}" width="58" height="12" style="width:58px;height:12px;object-fit:fill;vertical-align:-2px;margin-left:5px;flex:0 0 auto" decoding="async" loading="lazy">`:'';
  const lampImg=item.full_combo?`<img class="course-lamp-icon142" src="/asset/music_icon_${encodeURIComponent(item.full_combo)}" alt="${esc(fcTxt)}" width="58" height="12" style="width:58px;height:12px;object-fit:fill;vertical-align:-2px;margin-left:4px;flex:0 0 auto" decoding="async" loading="lazy">`:'';
  return `<strong class="course-score-num142">${esc(item.score.toLocaleString())}</strong>${rankImg}${lampImg}`;
 }
 if(isWE)return '未游玩 / 暂无 WE 成绩';
 return esc(item?.track?.jpOnly&&!item?.row?'日服/限时未收录':'未游玩');
}
let courseRowsCache171=null;
function courseRowsForVersion105(vk){
 const isJpCourse=Boolean(vk&&vk!=='cn');
 const isJpRegion=typeof libraryRegion==='string'&&(libraryRegion==='jp'||libraryRegion==='jp_all');
 const curEff=typeof effectiveScores==='function'?effectiveScores():(current?.scores||[]);
 const jpReg=libraryRegion==='jp_all'?'jp_all':'jp';
 const jpDefVerC=typeof defaultConstantVersion==='function'?defaultConstantVersion('jp'):25500;
 const jpCat=(isJpCourse||isJpRegion)?(queryCatalogCache.get(jpReg+':'+jpDefVerC)||queryCatalogCache.get('jp:'+jpDefVerC)||(queryCatalog?.meta?.libraryRegion&&queryCatalog.meta.libraryRegion!=='cn'?queryCatalog:null)):null;
 const cacheKey=`${vk||''}|${libraryRegion||''}|${constantVersion||''}|${current?.key||''}|${curEff?.length||0}`;
 if(courseRowsCache171&&courseRowsCache171.key===cacheKey&&courseRowsCache171.rows===rows&&courseRowsCache171.jpCat===jpCat&&courseRowsCache171.queryCatalog===queryCatalog){
  return courseRowsCache171.list;
 }
 let list;
 if(isJpCourse||isJpRegion){
  if(jpCat&&typeof analysisRows==='function'){
   list=analysisRows(jpCat).filter(r=>r.level_index===5||libraryRegion==='jp_all'||!r.deleted);
  }
 }
 if(!list){
  const base=(typeof analysisRows==='function'?analysisRows():rows)||[];
  const isCnScope=vk==='cn'||(typeof libraryRegion==='string'&&libraryRegion==='cn');
  const cnIds=(isCnScope&&typeof baseCatalog==='object'&&Array.isArray(baseCatalog?.songs))?new Set(baseCatalog.songs.map(s=>Number(s.id))):null;
  list=base.filter(r=>r.level_index===5||(!r.deleted&&(!cnIds||cnIds.has(Number(r.id)))));
 }
 // Always guarantee all player WE scores are present in Course Mode even under early historical constants.
 const eff=curEff;
 const weScores=(eff||[]).filter(s=>s&&Number(s.level_index)===5);
 if(weScores.length){
  const existingKeys=new Set(list.filter(r=>r.level_index===5).map(r=>r.id+':5'));
  const missing=weScores.filter(s=>!existingKeys.has(s.id+':5'));
  if(missing.length){
   const extra=typeof buildWERows142==='function'
    ?buildWERows142(list,missing,false)
    :missing.map(r=>{
      const score=Number.isFinite(r.score)?r.score:null;
      const wm209=typeof fittedWeMeta209==='function'?fittedWeMeta209(r.id):null;
      const meta=typeof parseWELevelMeta142==='function'?parseWELevelMeta142((r.level&&r.level!=='0'&&r.level!=='WE')?r.level:(wm209?.level||''),r.kanji??r.we_kanji??wm209?.kanji,r.star??r.we_star??wm209?.star):{kanji:r.kanji||wm209?.kanji||null,star:r.star??wm209?.star??null,level:r.level||wm209?.level||'WE'};
      const cm=typeof window!=='undefined'?window.__coursesWeById142?.get(Number(r.id)):null;
      const origId=r.origin_id??wm209?.origin_id??null;
      return {id:Number(r.id),level_index:5,title:r.song_name||r.title||cm?.title||wm209?.title||("WORLD'S END #"+r.id),level:meta.level,kanji:meta.kanji,star:meta.star,origin_id:origId,jacket:origId||Number(r.id),constant:null,maxOp:null,op:null,rating:null,opLocked:false,isWE:true,played:true,score,full_combo:score===1010000?'alljusticecritical':(['fullcombo','alljustice','alljusticecritical'].includes(r.full_combo)?r.full_combo:null),full_chain:isFullChain(r.full_chain)?r.full_chain:null};
     });
   if(extra.length)list=[...list,...extra];
  }
 }
 courseRowsCache171={key:cacheKey,rows,jpCat,queryCatalog,list};
 return list;
}
async function openCourseDialog105(){
 courseVersionKey105=typeof libraryRegion==='string'&&libraryRegion==='cn'?'cn':'mate';
 const d=insightDialog('courseModeDialog105','段位认定');
 d.classList.add('v105-dialog');
 d.style.maxWidth='1040px';
 const body=d.querySelector('.insight-body');
 body.innerHTML='<section id="courseModePanel105"><p class="note">正在加载官方段位认定数据…</p></section>';
 await renderCourseSection105(body.querySelector('#courseModePanel105'));
}
const COURSE_TIERS_DESC=[[6,'∞'],[5,'Ⅴ'],[4,'Ⅳ'],[3,'Ⅲ'],[2,'Ⅱ'],[1,'Ⅰ']];

async function renderCourseSection105(targetPanel=null,options={}){
 let coursePanel=targetPanel||$('#courseModePanel105');
 if(!coursePanel)return;
 coursePanel.hidden=false;
 if(options.showMastery!==undefined)coursePanel.dataset.showMastery=options.showMastery?'1':'0';
 if(!coursesCache105?.versions?.mate){
  coursePanel.innerHTML='<p class="note">正在加载官方段位认定数据…</p>';
  await loadCourses105();
 }
 if(!coursePanel.isConnected)return;
 if(!coursesCache105?.versions){coursePanel.innerHTML='<p class="empty">段位认定数据暂时无法读取，请稍后重试。</p>';return;}
 if(!coursesCache105.versions[courseVersionKey105])courseVersionKey105=coursesCache105.versions.cn?'cn':'mate';
 const jpDefVerS=typeof defaultConstantVersion==='function'?defaultConstantVersion('jp'):25500;
 if((courseVersionKey105!=='cn'||libraryRegion!=='cn')&&!queryCatalogCache.has((libraryRegion==='jp_all'?'jp_all':'jp')+':'+jpDefVerS)){
  fetchQueryCatalog(libraryRegion==='jp_all'?'jp_all':'jp',jpDefVerS).then(()=>{if(coursePanel.isConnected)renderCourseCards105(coursePanel);}).catch(()=>{});
 }
 const verList=[['cn','国服现行'],['mate','MATE'],['xverse','X-VERSE-X'],['verse','VERSE'],['luminous','LUMINOUS']];
 const tiers=[['all','全部段位'],...COURSE_TIERS_DESC.map(([,symbol])=>[symbol,'CLASS '+symbol]),['EXTRA','EXTRA'],['RANDOM','含随机池']];
 const inDialog=coursePanel.id==='courseModePanel105';
 if(!coursePanel.querySelector('[data-course-toolbar]')){
  coursePanel.innerHTML=`<div class="v105-toolbar course-toolbar107" data-course-toolbar ${inDialog?'id="courseToolbar105"':''}>
   <div class="v105-subtabs course-ver-tabs107" role="group" aria-label="段位版本">${verList.map(([k,n])=>`<button type="button" class="btn small ${courseVersionKey105===k?'gold':''}" data-c-ver="${k}" aria-pressed="${courseVersionKey105===k}">${esc(n)}</button>`).join('')}</div>
   <div class="course-filter-row107">
    <select data-course-tier ${inDialog?'id="courseTierSel105"':''} aria-label="段位档位筛选">${tiers.map(([t,l])=>`<option value="${t}" ${courseTierFilter105===t?'selected':''}>${esc(l)}</option>`).join('')}</select>
    <input data-course-search ${inDialog?'id="courseSearch105"':''} type="search" value="${esc(courseSearch105)}" placeholder="搜索段位或曲目名…" aria-label="搜索段位或曲目名">
    <button type="button" class="btn small" data-course-custom ${inDialog?'id="customCourseBtn105"':''}>3曲模拟</button>
   </div>
  </div>
  <div class="course-mastery-strip120" data-course-mastery></div>
  <div class="course-grid105" data-course-grid ${inDialog?'id="courseGrid105"':''}></div>`;
  coursePanel.querySelectorAll('[data-c-ver]').forEach(b=>b.onclick=()=>{courseVersionKey105=b.dataset.cVer;renderCourseSection105(coursePanel);});
  coursePanel.querySelector('[data-course-tier]').onchange=e=>{courseTierFilter105=e.target.value;renderCourseSection105(coursePanel);};
  coursePanel.querySelector('[data-course-search]').oninput=e=>{courseSearch105=e.target.value;renderCourseCards105(coursePanel);};
  coursePanel.querySelector('[data-course-custom]').onclick=openCustomCourse105;
 }else{
  coursePanel.querySelectorAll('[data-c-ver]').forEach(b=>{const on=b.dataset.cVer===courseVersionKey105;b.classList.toggle('gold',on);b.setAttribute('aria-pressed',String(on));});
  const tierSel=coursePanel.querySelector('[data-course-tier]');if(tierSel)tierSel.value=courseTierFilter105;
  const searchInp=coursePanel.querySelector('[data-course-search]');if(searchInp&&document.activeElement!==searchInp)searchInp.value=courseSearch105;
 }
 renderCourseCards105(coursePanel);
}

function courseTierClass107(tierStr){
 const s=String(tierStr||'').toUpperCase();
 if(s.includes('∞'))return 'tier-inf';
 if(s.includes('EXTRA'))return 'tier-extra';
 if(s.includes('Ⅴ')||s.includes('V'))return 'tier-5';
 if(s.includes('Ⅳ')||s.includes('IV'))return 'tier-4';
 if(s.includes('Ⅲ')||s.includes('III'))return 'tier-3';
 if(s.includes('Ⅱ')||s.includes('II'))return 'tier-2';
 return 'tier-1';
}

function courseTierIndex120(tierStr){
 const s=String(tierStr||'').toUpperCase();
 if(s.includes('∞'))return 6;
 if(s.includes('EXTRA'))return 0;
 if(s.includes('Ⅴ')||s.includes('V'))return 5;
 if(s.includes('Ⅳ')||s.includes('IV'))return 4;
 if(s.includes('Ⅲ')||s.includes('III'))return 3;
 if(s.includes('Ⅱ')||s.includes('II'))return 2;
 if(s.includes('Ⅰ')||s.includes('I'))return 1;
 return 0;
}

function renderCourseCards105(targetPanel=null){
 const coursePanel=targetPanel||$('#versionCourseHost120')||$('#courseModePanel105');
 if(!coursePanel||!coursesCache105?.versions)return;
 const grid=coursePanel.querySelector('[data-course-grid]'),masteryEl=coursePanel.querySelector('[data-course-mastery]');
 if(!grid)return;
 const verObj=coursesCache105.versions[courseVersionKey105];
 const courses=Array.isArray(verObj)?verObj:(verObj?.courses||[]);
 const allRows=courseRowsForVersion105(courseVersionKey105);
 const rowMap=new Map(allRows.map(r=>[r.id+':'+r.level_index,r]));
 const evaluatedAll=courses.map(c=>{
  const picks=coursePoolPicks105.get(c.id)||{};
  const ev=courseResults(c,rowMap,picks,allRows);
  return {c,picks,ev,tierIdx:courseTierIndex120(c.classTier||c.tier||c.name)};
 }).sort((a,b)=>b.tierIdx-a.tierIdx);
 if(masteryEl){
  if(coursePanel.dataset.showMastery!=='1'){
   masteryEl.hidden=true;
   masteryEl.innerHTML='';
  }else{
   masteryEl.hidden=false;
   const equippedEmblem=typeof playerClassEmblem120==='function'&&current?.player?playerClassEmblem120(current.player,typeof preferences==='function'?preferences():{}):{base:0,medal:0};
   const cardsHTML=COURSE_TIERS_DESC.map(([idx,sym])=>{
    const label='CLASS '+sym;
    const isSelected=courseTierFilter105===sym;
    const isCurrent=equippedEmblem.medal===idx;
    const iconHTML=typeof classEmblemMarkup120==='function'?classEmblemMarkup120({base:idx,medal:idx},'mastery-emblem120'):'';
    return `<button type="button" class="course-mastery-card120${isSelected?' is-selected':''}${isCurrent?' is-current':''}" data-mastery-tier="${sym}" aria-pressed="${isSelected}" title="${esc(label)}">
     ${iconHTML}
     <strong class="mastery-tier-name120">${esc(label)}</strong>
    </button>`;
   }).join('');
   masteryEl.innerHTML=`<div class="course-mastery-grid120" role="group" aria-label="段位进度总览">${cardsHTML}</div>`;
   masteryEl.querySelectorAll('[data-mastery-tier]').forEach(btn=>btn.onclick=()=>{
    const sym=btn.dataset.masteryTier;
    courseTierFilter105=courseTierFilter105===sym?'all':sym;
    const tierSel=coursePanel.querySelector('[data-course-tier]');
    if(tierSel)tierSel.value=courseTierFilter105;
    renderCourseCards105(coursePanel);
   });
  }
 }
 const q=courseSearch105.trim().toLowerCase();
 const evaluatedList=evaluatedAll.filter(({c})=>{
  if(courseTierFilter105==='RANDOM'&&!c.tracks.some(t=>t.random))return false;
  const tierVal=String(c.classTier||c.tier||c.name||'').toUpperCase();
  if(courseTierFilter105!=='all'&&courseTierFilter105!=='RANDOM'&&!tierVal.includes(courseTierFilter105))return false;
  if(q){const blob=(c.name+' '+c.tracks.map(t=>t.title||'').join(' ')).toLowerCase();if(!blob.includes(q))return false;}
  return true;
 });
 const baseTitleMap=courseBaseTitleMap142(allRows);
 grid.innerHTML=evaluatedList.map(({c,picks,ev,tierIdx})=>{
  const hasRandom=Array.isArray(c.tracks)&&c.tracks.some(t=>t.random);
  const hasAnyPick=hasRandom&&Object.keys(picks).length>0;
  const tierTxt=c.classTier||c.tier||'COURSE';
  const tierCls=courseTierClass107(tierTxt);
  const tierBadgeHTML=tierIdx>=1&&tierIdx<=6&&typeof classEmblemMarkup120==='function'?classEmblemMarkup120({base:tierIdx,medal:tierIdx},'course-card-emblem120'):`<span class="course-tier-badge107 ${tierCls}">${esc(tierTxt)}</span>`;
  const avgTxt=ev.avgScore!=null?` · 均分 ${ev.avgScore.toLocaleString()}${ev.minScore!=null?' · 最低 '+ev.minScore.toLocaleString():''}`:'';
  return `<article class="course-card105 ${tierCls}">
   <div class="course-head105">
    <div class="course-title-wrap107">
     <div class="course-title-line107">
      ${tierBadgeHTML}
      <h4${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(c.name):''}>${esc(c.name)}</h4>
      ${c.hasWE?'<span class="we-badge105">WORLD\'S END</span>':''}
      ${coursePassChip142(ev)}
     </div>
     <small class="course-rule-line107">LIFE ${c.ruleInfo?.life??'—'} (${esc(c.ruleInfo?.condition||'MISS')})${esc(avgTxt)}</small>
    </div>
    ${hasRandom?`<div class="course-head-right105"><button type="button" class="btn small gold course-roll-btn105" data-course-roll="${esc(c.id)}">${hasAnyPick?'换一批':'曲池抽曲'}</button></div>`:''}
   </div>
   <div class="course-tracks105">${ev.resolved.map((item,idx)=>{
    const tr=item.track,r=item.row;
    const pool=tr.random?(Array.isArray(c.pools?.[idx])?c.pools[idx]:(typeof resolveCourseTrackPool==='function'?resolveCourseTrackPool(c,tr,allRows):[])):null;
    const isWE=tr.difficulty===5||r?.level_index===5;
    const dIdx=r?.level_index??tr.difficulty??3;
    const weLabel=isWE?`WORLD'S END${tr.level&&tr.level!=='-'?' '+tr.level:(r?.level&&r.level!=='0'&&r.level!=='WE'?' '+r.level:(r?.kanji?' '+r.kanji+'☆'+(r.star||''):''))}`:'';
    const constTxt=r?.constant!=null?` (${r.constant.toFixed(1)})`:'';
    const diffLabel=isWE?`<span class="we-badge105">${esc(weLabel)}</span>`:`<span class="course-diff-pill107 diff-${dIdx}">${esc(DIFF[dIdx]||'MASTER')}${tr.level||r?.level?' '+esc(tr.level||r?.level):''}${esc(constTxt)}</span>`;
    const isWeak=ev.weakestIndex===idx;
    const jacketSrc=courseJacketSrc142(tr,r,baseTitleMap);
    return `<div class="course-track105${isWeak?' is-weak':''}">
     <img class="course-track-jacket107" src="${esc(jacketSrc)}" alt="" width="38" height="38" loading="lazy" decoding="async">
     <div class="course-track105-title">
      <b><span class="course-track-idx107">#${idx+1}</span>${tr.random?`[随机${tr.slotIndex!=null&&ev.resolved.length>1?'#'+(tr.slotIndex+1):'池'}] `:''}<span${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(r?.title||tr.title):''}>${esc(r?.title||tr.title||('Track '+(idx+1)))}</span>${isWeak?' <span class="v105-chip warn course-weak-tag142">弱项</span>':''}</b>
      <small>${diffLabel} <span class="course-score-meta107">${courseTrackScoreHTML142(item,isWE)}</span></small>
      ${pool&&pool.length?`<select class="course-pool-select105" data-pool-cid="${esc(c.id)}" data-pool-idx="${idx}"><option value="">从曲池选曲 (${pool.length} 首)</option>${pool.slice(0,120).map(p=>`<option value="${p.id}:${p.level_index??p.difficulty??3}" ${picks[idx]?.id===p.id?'selected':''}>${esc(p.title)} (${DIFF[p.level_index??p.difficulty??3]||'WE'}${p.score!=null?' · '+p.score.toLocaleString():''})</option>`).join('')}</select>`:''}
     </div>
     ${r?`<div class="course-track-actions105">
      <button type="button" class="btn small todo-btn105 ${isInTodo105(r.id,r.level_index)?'is-added':''}" data-c-todo="${r.id}:${r.level_index}">${isInTodo105(r.id,r.level_index)?'已待打':'+ 待打'}</button>
      <button type="button" class="btn small" data-c-detail="${r.id}:${r.level_index}">详情</button>
     </div>`:''}
    </div>`;
   }).join('')}</div>
  </article>`;
 }).join('')||'<p class="empty">没有匹配的段位。</p>';

 grid.querySelectorAll('[data-course-roll]').forEach(btn=>btn.onclick=()=>{
  const cid=btn.dataset.courseRoll,course=courses.find(x=>x.id===cid);
  if(!course||typeof drawCoursePoolTracks!=='function')return;
  const rolled=drawCoursePoolTracks(course,allRows);
  coursePoolPicks105.set(cid,rolled);
  renderCourseCards105(coursePanel);
 });
 grid.querySelectorAll('[data-pool-cid]').forEach(sel=>sel.onchange=()=>{
  const cid=sel.dataset.poolCid,idx=Number(sel.dataset.poolIdx),cur={...(coursePoolPicks105.get(cid)||{})};
  if(!sel.value)delete cur[idx];
  else{const [id,level_index]=sel.value.split(':').map(Number);cur[idx]={id,level_index};}
  coursePoolPicks105.set(cid,cur);renderCourseCards105(coursePanel);
 });
 grid.querySelectorAll('[data-c-todo]').forEach(b=>b.onclick=async()=>{
  const [sid,di]=b.dataset.cTodo.split(':').map(Number),r=rowMap.get(sid+':'+di)||rowByKey105(sid,di);
  if(r)await toggleTodoItem105(r);
 });
 grid.querySelectorAll('[data-c-detail]').forEach(b=>b.onclick=()=>{
  const [sid,di]=b.dataset.cDetail.split(':').map(Number),r=rowMap.get(sid+':'+di)||rowByKey105(sid,di);
  if(r)detail(r);
 });
}
function openCustomCourse105(){
 const d=insightDialog('customCourseDialog105','自定义 3 曲模拟段位');
 d.classList.add('v105-dialog');
 const body=d.querySelector('.insight-body');
 const allRows=courseRowsForVersion105(courseVersionKey105);
 const rowMap=new Map(allRows.map(r=>[r.id+':'+r.level_index,r]));
 if(!customCourseTracks105.length){
  const bests=allRows.filter(r=>r.played&&r.level_index===3).slice(0,3);
  customCourseTracks105=bests.map(r=>({id:r.id,difficulty:r.level_index,title:r.title}));
 }
 const draw=()=>{
  const fake={id:'custom',name:'自定义三曲挑战',ruleInfo:{life:50,condition:'MISS'},tracks:customCourseTracks105};
  const ev=courseResults(fake,rowMap);
  const avgTxt=ev.avgScore!=null?` · 均分 ${ev.avgScore.toLocaleString()} · 最低 ${ev.minScore.toLocaleString()}`:'';
  body.innerHTML=`<div class="v105-toolbar course-toolbar107">
   <input id="ccSearch105" type="search" placeholder="搜索曲名、曲师或别名添加到段位…" aria-label="搜索曲目">
   <div class="cr-filter-row107">
    <select id="ccPick105" aria-label="选择要添加的谱面"></select>
    <button type="button" class="btn gold small" id="ccAddBtn105" ${customCourseTracks105.length>=3?'disabled':''}>＋ 添加轨道 (${customCourseTracks105.length}/3)</button>
   </div>
  </div>
  <article class="course-card105 tier-extra">
   <div class="course-head105">
    <div class="course-title-wrap107">
     <div class="course-title-line107">
      <span class="course-tier-badge107 tier-extra">CUSTOM</span>
      <h4>自定义三曲挑战</h4>
     </div>
     <small class="course-rule-line107">LIFE 50 (MISS)${esc(avgTxt)}</small>
    </div>
   </div>
   <div class="course-tracks105">${customCourseTracks105.map((t,i)=>{
    const r=rowMap.get(t.id+':'+t.difficulty);
    const dIdx=r?.level_index??t.difficulty??3;
    const constTxt=r?.constant!=null?` (${r.constant.toFixed(1)})`:'';
    const diffLabel=`<span class="course-diff-pill107 diff-${dIdx}">${esc(DIFF[dIdx]||'MASTER')}${r?.level?' '+esc(r.level):''}${esc(constTxt)}</span>`;
    const scoreTxt=r?.score!=null?r.score.toLocaleString():'未游玩';
    const fcTxt=r?.full_combo==='alljusticecritical'?'AJC':r?.full_combo==='alljustice'?'AJ':r?.full_combo==='fullcombo'?'FC':'';
    const jacketSrc=r?.id!=null?`/jacket/${r.jacket??r.id}`:(t.id!=null?`/jacket/${t.id}`:'/theme/xvx-logo');
    return `<div class="course-track105">
     <img class="course-track-jacket107" src="${esc(jacketSrc)}" alt="" width="40" height="40" loading="lazy" decoding="async">
     <div class="course-track105-title">
      <b><span class="course-track-idx107">TRACK ${i+1}</span><span${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(r?.title||t.title):''}>${esc(r?.title||t.title)}</span></b>
      <small>${diffLabel} <span class="course-score-meta107">${esc(scoreTxt)}${fcTxt?` · <em>${fcTxt}</em>`:''}</span></small>
     </div>
     <div class="course-track-actions105">
      <button type="button" class="btn small" data-cc-del="${i}">移除</button>
     </div>
    </div>`;
   }).join('')||'<p class="empty">还没有添加轨道，请在上方搜索并添加 3 首谱面。</p>'}</div>
  </article>`;
  const fill=()=>{
   const raw=($('#ccSearch105')?.value||'').trim();
   const pool=allRows.filter(r=>!r.opLocked&&(!raw||searchMatch(r,raw))).sort((a,b)=>(raw?todoSongTitleMatches164(b,raw)-todoSongTitleMatches164(a,raw):0)||(b.constant||0)-(a.constant||0)).slice(0,40);
   $('#ccPick105').innerHTML=pool.map(r=>`<option value="${r.id}:${r.level_index}"${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(r.title):''}>${esc(r.title)} (${DIFF[r.level_index]} ${r.level||''}${r.constant!=null?' · '+r.constant.toFixed(1):''})</option>`).join('');
  };
  fill();
  $('#ccSearch105').oninput=fill;
  $('#ccAddBtn105').onclick=()=>{const v=$('#ccPick105').value;if(!v||customCourseTracks105.length>=3)return;const [id,difficulty]=v.split(':').map(Number),r=rowMap.get(v);customCourseTracks105.push({id,difficulty,title:r?.title||''});draw();};
  body.querySelectorAll('[data-cc-del]').forEach(b=>b.onclick=()=>{customCourseTracks105.splice(Number(b.dataset.ccDel),1);draw();});
 };
 draw();
}
// Course Mode is now opened via Toolbox (openCourseDialog105) rather than inside #versionPage.

// 9. Cross-Region JP latest constant preview inside openVersionImpact
if(typeof openVersionImpact==='function'){
 const openImpactBase105=openVersionImpact;
 openVersionImpact=async function(){
  await openImpactBase105();
  const dlg=$('#versionImpactDialog')||[...document.querySelectorAll('dialog')].at(-1);
  const body=dlg?.querySelector('.insight-body');
  if(!body||$('#jp25000PreviewBtn105'))return;
  const jpVer=typeof defaultConstantVersion==='function'?defaultConstantVersion('jp'):25500;
  const jpLbl=typeof gameVersionLabel==='function'?gameVersionLabel(jpVer,'MATE PLUS'):'MATE PLUS';
  body.insertAdjacentHTML('afterbegin',`<div class="jp25000-preview-box105"><button type="button" class="btn small gold" id="jp25000PreviewBtn105">预演套用日服现行定数 (JP ${esc(jpLbl)} ${jpVer})</button><div id="jp25000PreviewOut105"></div></div>`);
  $('#jp25000PreviewBtn105').onclick=async()=>{
   const btn=$('#jp25000PreviewBtn105'),out=$('#jp25000PreviewOut105');
   btn.disabled=true;out.innerHTML=`<p class="note">正在拉取日服 ${esc(jpLbl)} ${jpVer} 定数…</p>`;
   try{
    const jpCat=await api(`/api/catalog/query?region=jp&constantVersion=${jpVer}`);
    const jpCharts=typeof chartsForCatalog==='function'?chartsForCatalog(jpCat):[];
    const jpRows=typeof rowsForCharts==='function'?rowsForCharts(jpCharts,effectiveScores(),preferences(),jpVer):[];
    const cnProf=typeof profileRating==='function'?profileRating(rows,ratingScope(libraryRegion,constantVersion).version,ratingScope(libraryRegion,constantVersion).newVersions):null;
    const jpScope=ratingScope('jp',jpVer);
    const jpProf=typeof profileRating==='function'?profileRating(jpRows,jpScope.version,jpScope.newVersions):null;
    const jpOp=typeof calculateOP==='function'?calculateOP(jpRows,true):null;
    const cnMap=new Map(rows.map(r=>[r.id+':'+r.level_index,r]));
    const diffs=[];
    for(const jr of jpRows){
     const cr=cnMap.get(jr.id+':'+jr.level_index);
     if(cr&&cr.played&&Number.isFinite(cr.constant)&&Number.isFinite(jr.constant)){
      const d=Math.round((jr.constant-cr.constant)*10)/10;
      if(d!==0)diffs.push({title:jr.title,diff:jr.level_index,from:cr.constant,to:jr.constant,delta:d});
     }
    }
    diffs.sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta));
    out.innerHTML=`<p class="note"><b>日服 ${esc(jpLbl)} ${jpVer} 预演：</b>B50 ${fmtRating2(cnProf?.value)} → <b>${fmtRating2(jpProf?.value)}</b> · 玩家 OP ${jpOp?opFixed(jpOp.pct)+'%':'—'}</p><p class="note">已游玩曲目定数变化 ${diffs.length} 张：${diffs.slice(0,8).map(x=>`${esc(x.title)}(${DIFF[x.diff]}) ${x.from.toFixed(1)}→<b>${x.to.toFixed(1)}</b>(${x.delta>0?'+':''}${x.delta.toFixed(1)})`).join(' · ')||'暂无变动'}</p>`;
   }catch(err){out.textContent='预演失败：'+err.message;}finally{btn.disabled=false;}
  };
 };
}

// 10. Inject "+ 待打" into detail(), openRecommendations(), openRandomSet() + provenance badges on cards
function detailTodoSection105(r){
  const box=$('#detailBody');if(!box||!r)return;
  if(r.level_index===5){
   const extraSpans=box.querySelectorAll('.detail-extra span');
   if(extraSpans.length){
    const last=extraSpans[extraSpans.length-1];
    if(last&&/其他难度/.test(last.textContent||''))last.textContent="WORLD'S END · 不计入 OP / Rating";
   }
   for(const id of ['detailToCalcBtn','detailToLbBtn107','useInCalculator']){
    const btn=box.querySelector('#'+id);if(btn)btn.hidden=true;
   }
  }
  if(!$('#detailTodoBtn105')){
   const added=isInTodo105(r.id,r.level_index);
   box.insertAdjacentHTML('beforeend',`<div class="v105-toolbar" style="margin-top:8px"><button type="button" class="btn small todo-btn105${added?' is-added':''}" id="detailTodoBtn105" data-todo-key="${r.id}:${r.level_index}" aria-pressed="${added}" title="${added?'再次点击可取消待打标记':'加入待打清单'}">${detailTodoLabel105(added)}</button></div>`);
   $('#detailTodoBtn105').onclick=async()=>{
    await toggleTodoItem105(r);
   };
  }
}

function attachQuickTodoButtons(container){
 if(!container)return;
 container.querySelectorAll('.insight-result, article').forEach(card=>{
  if(card.querySelector('[data-quick-todo105]')||card.nextElementSibling?.dataset?.quickTodo105)return;
  const openBtn=card.querySelector('[data-insight-chart],[data-chart],[data-open-chart]')||(card.matches?.('[data-insight-chart]')?card:null);
  const ref=openBtn?.dataset.insightChart||openBtn?.dataset.chart||openBtn?.dataset.openChart;
  if(!ref)return;
  const [sid,di]=ref.split(':').map(Number),r=rowByKey105(sid,di);if(!r)return;
  const btn=document.createElement('button');
  btn.type='button';
  const added=isInTodo105(sid,di);
  btn.className='btn small todo-btn105'+(added?' is-added':'');
  btn.dataset.quickTodo105=ref;
  btn.setAttribute('aria-pressed',String(added));
  btn.title=added?'再次点击可取消待打标记':'加入待打清单';
  btn.textContent=added?'已待打':'+ 待打';
  btn.onclick=async e=>{e.stopPropagation();e.preventDefault();await toggleTodoItem105(r);};
  if(openBtn===card&&card.tagName==='BUTTON'){
   card.insertAdjacentElement('afterend',btn);
  }else if(openBtn&&openBtn!==card){
   const wrap=document.createElement('div');
   wrap.className='v105-advice-actions';
   openBtn.before(wrap);
   wrap.append(openBtn,btn);
  }else{
   card.append(btn);
  }
 });
}
function observeQuickTodo105(selector){
 const el=$(selector);
 if(!el||el.dataset.todoObserved105)return;
 el.dataset.todoObserved105='1';
 attachQuickTodoButtons(el);
 const obs=new MutationObserver(()=>attachQuickTodoButtons(el));
 obs.observe(el,{childList:true});
}
function wrapTools105(){
 const recBase=typeof window!=='undefined'?window.openRecommendations:(typeof openRecommendations==='function'?openRecommendations:null);
 if(typeof recBase==='function'&&!recBase.__dcWrapped105&&!recBase.__dcLazyStub198){
  const wrappedRec=async function(kind){
   const res=await recBase(kind);
   observeQuickTodo105('#adviceResults');
   observeQuickTodo105('#insightResults');
   return res;
  };
  wrappedRec.__dcWrapped105=true;
  if(typeof window!=='undefined')window.openRecommendations=wrappedRec;
 }
 const rndBase=typeof window!=='undefined'?window.openRandomSet:(typeof openRandomSet==='function'?openRandomSet:null);
 if(typeof rndBase==='function'&&!rndBase.__dcWrapped105&&!rndBase.__dcLazyStub198){
  const wrappedRnd=function(n){
   const res=rndBase(n);
   observeQuickTodo105('#randomSetResults');
   const dlg=$('#randomSetDialog');
   const controls=dlg?.querySelector('.random-primary-controls');
   if(controls&&!$('#rndCoursePoolJump105')){
    const btn=document.createElement('button');
    btn.type='button';
    btn.id='rndCoursePoolJump105';
    btn.className='btn small';
    btn.textContent='段位随机曲目';
    btn.onclick=()=>{openCourseRandomDialog105();};
    controls.append(btn);
   }
   return res;
  };
  wrappedRnd.__dcWrapped105=true;
  if(typeof window!=='undefined')window.openRandomSet=wrappedRnd;
 }
}
if(typeof window!=='undefined')window.__dcHookTools105=wrapTools105;
wrapTools105();

if(typeof renderCards==='function'){
 const renderCardsBase105=renderCards;
 renderCards=function(){
  renderCardsBase105();
  const cardsRoot=$('#cards'),rowMap=cardsRoot?.__rowMap85,sliceRows=cardsRoot?.__sliceRows;
  $$('#cards .scorecard').forEach(el=>{
   const k=el.dataset.key,idx=Number(el.dataset.rowIndex);
   const r=(Number.isInteger(idx)&&sliceRows?.[idx])||(rowMap&&rowMap.get(k))||(typeof list!=='undefined'&&list.find(x=>key(x)===k))||(typeof rows!=='undefined'&&rows.find(x=>key(x)===k));
   if(r&&r.level_index===5){
    el.classList.add('is-we-card142');
    el.classList.remove('op-not-counted');
    el.querySelector('.op-not-counted-tag')?.remove();
    const cell=el.querySelector('.cardbottom>span');
    if(cell){
     cell.innerHTML=`<span class="we-card-meta142">WORLD'S END · 不计 OP</span>`;
    }
   }
   const p=provenanceMap105.get(k);
   if(!p||el.querySelector('.provenance-badge105'))return;
   let row=el.querySelector('.scorecard-badge-row');
   if(!row){el.classList.add('has-badge-row');el.insertAdjacentHTML('afterbegin','<div class="scorecard-badge-row"></div>');row=el.querySelector('.scorecard-badge-row');}
   row.insertAdjacentHTML('beforeend',`<span class="provenance-badge105 ${p.lampFrom?'is-split':''}" title="合并来源：${esc(p.name)}">${esc(p.name)}${p.lampFrom?'+他源灯':''}</span>`);
  });
 };
}

// 11. Inject quick tools, sourceTag & sample withdrawal controls in #sourceHub79 inside Account Center + wire render()
if(typeof renderAccountCenter==='function'){
 const renderAcctBase105=renderAccountCenter;
 renderAccountCenter=function(){
  renderAcctBase105();
  const body=$('#siteAccountBody');
  if(body&&!$('#accountToolsRow106')){
   const toolsHost=body.querySelector('.account-head-actions93');
   (toolsHost||body).insertAdjacentHTML(toolsHost?'afterbegin':'beforeend','<div id="accountToolsRow106"><button type="button" class="btn small" id="accountAvatarLibraryBtn106">角色收藏</button><button type="button" class="btn small" id="accountAppearanceBtn106">外观设置</button></div>');
   $('#accountAvatarLibraryBtn106').onclick=()=>{if(typeof openAvatarLibrary==='function')openAvatarLibrary();};
   $('#accountAppearanceBtn106').onclick=()=>{$('#appearanceBtn')?.click();};
  }
  const hub=$('#sourceHub79');if(!hub||!siteUser)return;
  if(Array.isArray(cloudSources)&&cloudSources.length>=2&&!hub.querySelector('#accountMergeSection351')){
   const qsCard=hub.querySelector('.account-quick-sync95');
   const mergeCard=document.createElement('div');
   mergeCard.id='accountMergeSection351';
   mergeCard.className='account-merge-row351';
   mergeCard.innerHTML=`
    <div class="account-merge-head351">
     <span class="account-merge-label351">多源合并策略</span>
     <div class="score-scope-switch164 account-merge-switch351" id="accountMergeStrategy351" role="radiogroup" aria-label="多数据源合并策略">
      <button type="button" class="score-scope-btn164${mergeStrategy105==='single'?' is-active':''}" data-merge-opt351="single" role="radio" aria-checked="${mergeStrategy105==='single'}" title="仅统计当前选中的单个数据源">单源</button>
      <button type="button" class="score-scope-btn164${mergeStrategy105==='best'?' is-active':''}" data-merge-opt351="best" role="radio" aria-checked="${mergeStrategy105==='best'}" title="跨已绑定数据源按每张谱面取最高分与最高达成灯">最优</button>
      <button type="button" class="score-scope-btn164${mergeStrategy105==='primary_fill'?' is-active':''}" data-merge-opt351="primary_fill" role="radio" aria-checked="${mergeStrategy105==='primary_fill'}" title="以当前数据源为主，仅用其他数据源补全主源未游玩的谱面">补全</button>
     </div>
    </div>
    <small class="account-merge-hint351">单源仅统计当前档案；最优跨源取最高分与灯；补全仅填充当前源未游玩的谱面。</small>`;
   if(qsCard)qsCard.append(mergeCard);
   else hub.prepend(mergeCard);
   mergeCard.querySelectorAll('[data-merge-opt351]').forEach(btn=>{
    btn.onclick=()=>applyMergeStrategy105(btn.dataset.mergeOpt351);
   });
  }
  const activeId=(typeof session79!=='undefined'&&session79?.activeSourceId)||current?.sourceId||quickSyncSourceId||cloudSources[0]?.id;
  hub.querySelectorAll('.source79-card').forEach(card=>{
   const sid=card.querySelector('[data-cloud-view]')?.dataset.cloudView;
   const s=cloudSources.find(x=>String(x.id)===String(sid));
   if(!sid||!s||card.querySelector('.source105-tag-row'))return;
   const tag=s.sourceTag||'cn_arcade';
   const eligible=s.sampleEligible!==false&&!['csv','manual'].includes(s.provider)&&s.mode!=='csv'&&s.mode!=='manual';
   const optedOut=Boolean(s.sampleOptedOut);
   const isActive=String(sid)===String(activeId);
   let flagCls='is-off',flagText='不计入站内统计',actionHtml='';
   if(eligible){
    if(optedOut){
     flagText='已撤回样本';
     actionHtml=`<button type="button" class="btn small source105-sample-btn is-restore" data-sample-restore106="${esc(sid)}">重新纳入样本</button>`;
    }else if(isActive){
     flagCls='is-ok';
     flagText='已纳入站内统计';
     actionHtml=`<button type="button" class="textbtn source105-sample-btn is-withdraw" data-sample-withdraw106="${esc(sid)}">撤回样本</button>`;
    }else{
     flagText='备用源（切换后计入）';
     actionHtml=`<button type="button" class="textbtn source105-sample-btn is-withdraw" data-sample-withdraw106="${esc(sid)}">撤回样本</button>`;
    }
   }
   const row=document.createElement('div');
   row.className='source105-tag-row';
   const tagEditor=['json','csv'].includes(s.provider)?`<label>档案归属 <select data-source-tag105="${esc(sid)}"><option value="cn_arcade" ${tag==='cn_arcade'?'selected':''}>国服 / 默认</option><option value="hand" ${tag==='hand'?'selected':''}>手台 / 跨区来源</option><option value="other" ${tag==='other'?'selected':''}>其他归档</option></select></label>`:'';
   row.innerHTML=`${tagEditor}<span class="source105-sample-flag ${flagCls}">${flagText}</span>${actionHtml}`;
   const acts=card.querySelector('.source79-actions');
   if(acts)acts.before(row);else card.append(row);
   const tagSelect=row.querySelector('select');
   if(tagSelect)tagSelect.onchange=async e=>{
    const nextTag=e.target.value;e.target.disabled=true;
    try{
     const res=await api('/api/sources/'+encodeURIComponent(sid)+'/tag',{method:'PATCH',body:JSON.stringify({sourceTag:nextTag})});
     s.sourceTag=nextTag;s.sampleEligible=Boolean(res.sampleEligible);
     if(window.idbCache105)window.idbCache105.invalidateSource(sid);
     await refreshSession();renderAccountCenter();if(typeof updateCommunitySourceStatus==='function')updateCommunitySourceStatus();if(typeof setRows==='function')setRows();if(typeof render==='function')render();
     toast('已更新数据源归属标签');
    }catch(err){toast('修改失败：'+err.message);renderAccountCenter();}
   };
   const withdrawBtn=row.querySelector('[data-sample-withdraw106]');
   if(withdrawBtn)withdrawBtn.onclick=async()=>{
    withdrawBtn.disabled=true;
    try{
     await api('/api/sources/'+encodeURIComponent(sid)+'/sample',{method:'DELETE'});
     s.sampleOptedOut=true;
     if(window.idbCache105)window.idbCache105.invalidateSource(sid);
     await refreshSession();renderAccountCenter();if(typeof updateCommunitySourceStatus==='function')updateCommunitySourceStatus();if($('#localCommunityPanel')?.dataset.ready&&typeof loadCommunity==='function')loadCommunity(true);
     toast('已撤回该数据源的站内样本，后续更新不会再自动纳入');
    }catch(err){toast('撤回失败：'+err.message);withdrawBtn.disabled=false;}
   };
   const restoreBtn=row.querySelector('[data-sample-restore106]');
   if(restoreBtn)restoreBtn.onclick=async()=>{
    restoreBtn.disabled=true;
    try{
     await api('/api/sources/'+encodeURIComponent(sid)+'/sample',{method:'POST',body:'{}'});
     s.sampleOptedOut=false;
     if(window.idbCache105)window.idbCache105.invalidateSource(sid);
     await refreshSession();renderAccountCenter();if(typeof updateCommunitySourceStatus==='function')updateCommunitySourceStatus();if($('#localCommunityPanel')?.dataset.ready&&typeof loadCommunity==='function')loadCommunity(true);
     toast('已恢复纳入站内统计');
    }catch(err){toast('恢复失败：'+err.message);restoreBtn.disabled=false;}
   };
  });
 };
}

if(typeof renderLocalCommunityPage==='function'){
 const renderLocalBase105=renderLocalCommunityPage;
 renderLocalCommunityPage=function(){
  renderLocalBase105();
  const guard=$('#sampleGuard105');if(guard)guard.remove();
 };
}

if(typeof render==='function'){
 const renderBase105=render;
 render=function(){
  const res=renderBase105();
  renderConstantTools105();
  if(siteUser?.id&&lastSyncedUser105!==siteUser.id){
   lastSyncedUser105=siteUser.id;
   if(siteUser.preferences)applyCloudPreferences105(siteUser.preferences);
   loadTodos105(true);
  }else if(!siteUser){
   lastSyncedUser105=null;
   loadTodos105(false);
  }
  return res;
 };
}

document.addEventListener('change',e=>{
 const el=e.target;
 if(!el)return;
 if((el.id==='regionSelect'||el.id==='libraryRegion')&&el.value!=='cn'&&pureCnOnly105){
  pureCnOnly105=false;
  try{localStorage.setItem(PURE_CN_KEY105,'false');}catch{}
  renderConstantTools105();
 }
 if(['cardMetric','sortSelect','regionSelect','libraryRegion','constantVersion'].includes(el.id)||el.matches?.('[data-art-theme-control]')){
  saveCloudPreferences105();
 }
});

// Expose hooks cleanly for tests and console inspection
window.DeepChuni105={detailTodoSection:detailTodoSection105,openTodoQueue:openTodoQueue105,openB50Sandbox:openB50Sandbox105,openCourseDialog:openCourseDialog105,openCourseRandom:openCourseRandomDialog105,renderCourseSection:renderCourseSection105,renderGapRadar:renderGapRadarPanel105,addTodo:addTodoItem105,addTodoBatch:addTodoBatch171,toggleTodo:toggleTodoItem105,loadTodos:loadTodos105,isInTodo:isInTodo105,getPendingTodoCount:()=>{const owner=siteUser?.id||'guest';return todosLoadedFor105===owner&&Array.isArray(todos105)?todos105.filter(t=>t&&t.status==='pending').length:null;}};
})();
