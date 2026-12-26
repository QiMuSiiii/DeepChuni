// R01–R17: focused views built on the existing score and account modules.
let manualScores=[],libraryRegion='cn',constantVersion=24527,queryBusy=false,queryError='',activeQueryKey='',queryRequestId=0;const queryCatalogCache=new Map();
let baseCatalog=null,queryCatalog=null,recordsView='all',rankingMode='official',groupPage=1,syncBusy=false,syncMessage='',settingsDraft=null,editorImage=null,mascotLine=0,mascotTimer,trophyDetailId=null,trophyDifficulty='3',trophyPage=1;
let trophyOpenOnly=false,trophySortDirection='desc',categorySortDirection='desc';
const BOARD_NAMES={none:'无底板',silver:'银 · 蓝色',gold:'金',platina:'白金',rainbow:'虹',kiwami:'虹(極)'};
const BOARD_LABELS={none:'无底板',silver:'银底',gold:'金底',platina:'白金底',rainbow:'虹底',kiwami:'虹极底'};
const PROFILE_VISIBILITY_ICON='<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/><path class="eye-slash" d="m4 4 16 16"/></svg>';
function playerLevelMarkup(player,placement='profile-level'){
 const level=Number(player.level),reborn=Number(player.reborn_count);
 if(player.level==null||!Number.isInteger(level)||level<0)return '';
 const knownStars=player.reborn_count!=null&&Number.isInteger(reborn)&&reborn>=0;
 const total=level+(knownStars?reborn*100:0);
 const title=knownStars?'玩家等级 '+total:'源站未提供星级';
 const stars=knownStars&&reborn>0?`<span class="player-level-stars${reborn>99?' is-long':''}"><i></i><span class="player-level-star-count">${reborn}</span></span>`:'';
 return `<span class="${placement} player-level-badge" role="img" aria-label="${knownStars?title:'本级 '+level+'，星数未知'}" title="${title}"><small class="player-level-prefix">Lv.</small>${stars}<strong class="player-level-number">${level}</strong></span>`;
}
function syncPartnerFromProfile(p){
 const metaChip=$('#partnerMetaChip');
 if(p.avatar==='custom-penguin-244'){
  const pFull=(typeof window.getPenguinPreviewDataUrl244==='function'&&window.getPenguinPreviewDataUrl244())||p.avatarData||themeURL('mascot-0');
  $('#partnerArt').src=pFull;
  $('#partnerArt').alt='我的企鹅';
  $('#partnerName').textContent='我的企鹅';
  if(metaChip){metaChip.textContent='';metaChip.hidden=true;}
  $$('[data-partner]').forEach(b=>b.classList.toggle('active',false));
  return;
 }
 const partner=AVATARS.find(x=>x.id===p.avatar)||{name:p.avatar?.startsWith('character-')?'角色 #'+p.avatar.slice(10):p.avatar?.startsWith('mascot-')?'角色 #'+p.avatar.slice(7):'已选角色'};if(!AVATARS.some(x=>x.id===p.avatar)&&typeof ensureAvatarCatalogue==='function')ensureAvatarCatalogue().catch(()=>{});$('#partnerArt').src=avatarURL(p);$('#partnerArt').alt=p.avatarData?'自定义头像':partner.name;$('#partnerName').textContent=p.avatarData?'自定义头像':partner.name;$$('[data-partner]').forEach(b=>b.classList.toggle('active',!p.avatarData&&b.dataset.partner===partner.id));
 if(metaChip){
  const gid=!p.avatarData&&Number.isInteger(partner.gameId)?partner.gameId:null;
  const normN=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[\s\u3000・･•‧\-_=/／]+/g,'');
  const pNorm=!p.avatarData&&partner.name?normN(partner.name):'';
  const ch=Array.isArray(current?.characters)?current.characters.find(c=>(gid!=null&&Number(c.id)===gid)||(pNorm&&c.name&&(normN(c.name)===pNorm||normN(String(c.name).split(/[／/]/)[0])===pNorm))):null;
  const eqLv=ch&&Number.isInteger(Number(ch.level))?Number(ch.level):null;
  metaChip.textContent=eqLv?`RANK ${eqLv}`:'';
  metaChip.hidden=!eqLv;
 }
}
function updateSidebarQuickStats(){
 const ssspEl=$('#sqStatSssp'),ajEl=$('#sqStatAj'),playedEl=$('#sqStatPlayed');
 if(!ssspEl&&!ajEl&&!playedEl)return;
 const counted=current&&!current.empty&&(profileScopedRows()||(libraryRegion==='cn'?rows:null));
 if(!counted?.length){
  if(ssspEl)ssspEl.textContent='—';
  if(ajEl)ajEl.textContent='—';
  if(playedEl)playedEl.textContent='—';
  return;
 }
 let sssp=0,aj=0,played=0;
 for(const r of counted){
  if(r.unmatched||r.level_index<0||r.level_index>=5||!r.played)continue;
  played++;
  if(Number.isFinite(r.score)&&r.score>=1009000)sssp++;
  if(r.full_combo==='alljustice'||r.full_combo==='alljusticecritical'||r.score===1010000)aj++;
 }
 if(ssspEl)ssspEl.textContent=sssp.toLocaleString('en-US');
 if(ajEl)ajEl.textContent=aj.toLocaleString('en-US');
 if(playedEl)playedEl.textContent=played.toLocaleString('en-US');
}
const dataRows=typeof setRowsBase==='function'?setRowsBase:setRows;
setRows=function(){const original=current;try{if(current)current={...current,scores:effectiveScores()};dataRows();}finally{current=original;}const scope=ratingScope(libraryRegion,constantVersion),catVer=catalog?.meta?.version,sameRatingCurve=!(Number(catVer)<21000);rows=rows.filter(r=>!r.unmatched).map(r=>{if(r.level_index===5)return {...r,constant:null,maxOp:null,rating:null,op:null,opLocked:false,isWE:true};const c=Number.isFinite(r.constant)?r.constant:null,s=r.score!==null?r.score:null;if(sameRatingCurve&&r.constant===c)return r;return {...r,constant:c,rating:(c!==null&&s!==null)?rating(c,s):null,op:(c!==null&&s!==null)?power(c,s,s===1010000?'alljusticecritical':r.full_combo):(r.played?null:0)};});b50Selection=bestSelection(rows,null,scope.version,scope.newVersions);bestKeys=new Map();for(const[k,l]of [['bests','B30'],['new_bests','N20']])for(const r of (b50Selection?.[k]||[]))bestKeys.set(key(r),l);officialBests=null;};
function isDemo(a=current){return !!a&&(a.key==='demo'||a.key.startsWith('demo-'))}
// For tools that need the player's scores: without any, says so and opens the place to add them.
function requireScores(){
 if(!current?.empty)return true;
 if(current.loadFailed)toast('成绩还没有打开，请到个人主页点「重试」');
 else{toast('先绑定数据源，再用这个工具');updateAuthModeUI();show('bindDialog');}
 return false;
}
function emptyAccount(){return {key:'empty-'+siteUser.id,ownerId:siteUser.id,empty:true,player:{name:siteUser.display_name,rating:null,rating_possession:'normal'},scores:[],recents:[],time:Date.now(),meta:{provider:'尚未绑定数据源',version:baseCatalog?.meta.version||catalog?.meta.version||24000,warnings:[]}};}
function applyAccessUI(){$('#demoBtn').hidden=!!siteUser;$('#bindBtn').textContent='绑定数据源';if(typeof renderDemoControls==='function')renderDemoControls();if($('#bindDialog').open&&!siteUser)$('#bindDialog').close();}
const SOURCE_CATALOG_PREFS_KEY='chuni-source-catalog-prefs';
function readLocalSourceCatalogPref(k){
 if(!k)return null;
 const e=read(SOURCE_CATALOG_PREFS_KEY,{})?.[String(k)];
 if(!e||typeof e!=='object')return null;
 const r=normalizeSavedLibraryRegion(e.libraryRegion),v=normalizeSavedConstantVersion(e.constantVersion);
 return r||v?{libraryRegion:r,constantVersion:v}:null;
}
function writeLocalSourceCatalogPref(k,reg,ver){
 const r=normalizeSavedLibraryRegion(reg),v=normalizeSavedConstantVersion(ver);
 if(!k||(!r&&!v))return;
 try{const p=read(SOURCE_CATALOG_PREFS_KEY,{});localStorage.setItem(SOURCE_CATALOG_PREFS_KEY,JSON.stringify({...(p&&typeof p==='object'?p:{}),[String(k)]:{...(r?{libraryRegion:r}:{}),...(v?{constantVersion:v}:{})}}));}catch{}
}
function resolveSourceCatalogPreference(a){
 if(!a)return null;
 const wantDel=Boolean(typeof window!=='undefined'&&window.readDefaultIncludeDeleted313?.());
 if(a.sourceId){
  const cs=Array.isArray(cloudSources)?cloudSources.find(s=>String(s.id)===String(a.sourceId)):null;
  const def=defaultCatalogForSourceProvider(a.provider||cs?.provider||'',a,wantDel);
  const pR=normalizeSavedLibraryRegion(a.preferences?.libraryRegion),pV=normalizeSavedConstantVersion(a.preferences?.constantVersion);
  const cR=normalizeSavedLibraryRegion(cs?.libraryRegion),cV=normalizeSavedConstantVersion(cs?.constantVersion);
  const lP=!pR&&!cR&&!pV&&!cV?readLocalSourceCatalogPref(a.key):null;
  const reg=pR||cR||lP?.libraryRegion||def.libraryRegion,base=parseLibraryRegion164(reg).base;
  return {libraryRegion:reg,constantVersion:pV||cV||lP?.constantVersion||defaultConstantVersion(base),saved:Boolean(pR||cR||pV||cV||lP)};
 }
 if(a.empty&&siteUser){
  const pR=normalizeSavedLibraryRegion(siteUser.preferences?.libraryRegion),pV=normalizeSavedConstantVersion(siteUser.preferences?.constantVersion);
  const reg=pR||composeLibraryRegion164('cn',wantDel);
  return {libraryRegion:reg,constantVersion:pV||defaultConstantVersion(parseLibraryRegion164(reg).base),saved:Boolean(pR||pV)};
 }
 const nextJc=a.jsonCatalog||a.meta?.jsonCatalog||null,prevJc=current?.jsonCatalog||current?.meta?.jsonCatalog||null;
 if(nextJc||prevJc){
  const lP=nextJc?readLocalSourceCatalogPref(a.key):null;
  if(lP?.libraryRegion){
   const base=parseLibraryRegion164(lP.libraryRegion).base;
   return {libraryRegion:lP.libraryRegion,constantVersion:lP.constantVersion||defaultConstantVersion(base),saved:true};
  }
  const p=parseLibraryRegion164(nextJc||'cn');
  return {libraryRegion:composeLibraryRegion164(p.base,Boolean(p.includeDeleted||wantDel)),constantVersion:defaultConstantVersion(p.base),saved:false};
 }
 return null;
}
let sourceCatalogSaveChain=Promise.resolve();
function persistActiveSourceCatalogPref(){
 const reg=normalizeSavedLibraryRegion(libraryRegion),ver=normalizeSavedConstantVersion(constantVersion);
 if(!reg||!ver)return;
 if(current?.sourceId){
  const sid=current.sourceId,acctRef=current;
  writeLocalSourceCatalogPref(acctRef.key,reg,ver);
  acctRef.preferences={...(acctRef.preferences||{}),libraryRegion:reg,constantVersion:ver};
  const cs=Array.isArray(cloudSources)?cloudSources.find(s=>String(s.id)===String(sid)):null;
  if(cs){cs.libraryRegion=reg;cs.constantVersion=ver;}
  const body=JSON.stringify({libraryRegion:reg,constantVersion:ver});
  sourceCatalogSaveChain=sourceCatalogSaveChain.then(async()=>{
   try{
    const res=await fetch('/api/sources/'+encodeURIComponent(sid)+'/preferences',{method:'PATCH',credentials:'same-origin',keepalive:true,headers:{'Content-Type':'application/json'},body});
    if(res?.ok){
     const d=await res.json().catch(()=>null);
     if(d?.prefSig){if(acctRef.sourceId===sid)acctRef.prefSig=d.prefSig;const c=Array.isArray(cloudSources)?cloudSources.find(s=>String(s.id)===String(sid)):null;if(c)c.prefSig=d.prefSig;}
     if(window.idbCache105?.invalidateSource)await window.idbCache105.invalidateSource(sid).catch(()=>{});
    }
   }catch{}
  });
  if(typeof saveCloudPreferences105==='function')saveCloudPreferences105({libraryRegion:reg,constantVersion:ver,defaultIncludeDeleted:parseLibraryRegion164(reg).includeDeleted});
 }else if(siteUser&&current?.empty){
  siteUser.preferences={...(siteUser.preferences||{}),libraryRegion:reg,constantVersion:ver};
  if(typeof saveCloudPreferences105==='function')saveCloudPreferences105({libraryRegion:reg,constantVersion:ver});
 }else if(current?.key&&!isDemo(current)&&!previewIdentity197(current)){
  writeLocalSourceCatalogPref(current.key,reg,ver);
 }
}
function handleSignedOut(){if(typeof lastFileImport!=='undefined')lastFileImport=null;$('#fileImportReceipt')?.remove();if(window.idbCache105?.clearAllSources)window.idbCache105.clearAllSources().catch(()=>{});manualScores=[];siteUser=null;window.__dcCloudProfileCard236=null;cloudSources=[];quickSyncSourceId=null;accounts=accounts.filter(a=>!a.sourceId);libraryRegion=composeLibraryRegion164('cn',Boolean(typeof window!=='undefined'&&window.readDefaultIncludeDeleted313?.()));constantVersion=defaultConstantVersion('cn');try{localStorage.setItem('chuni-constant-version',String(constantVersion));}catch{}queryCatalog=queryCatalogCache.get(libraryRegion+':'+constantVersion)||null;activeQueryKey='';queryBusy=false;queryError='';queryRequestId++;setAccountBtnLabel('登录 / 注册');$('#tokenInput').value='';syncMessage='';if(catalog)activate(demoAccount());applyAccessUI();renderAccountCenter();}
// `linked`: the source was just bound, which also makes it the chosen one.
// Why the saved scores did not open, in the player's terms: what went wrong, then what to do. They are read from this site, not from LXNS or Diving-Fish.
function sourceLoadHelp(e){
 const kept='绑定和成绩都还在，不用重新绑定。';
 if(e?.code==='NETWORK'||(typeof navigator!=='undefined'&&navigator.onLine===false))return {title:'网络没有连上',advice:'请检查手机或电脑的网络，再点「重试」。',detail:kept};
 if(e?.status===404)return {title:'找不到这份成绩',advice:'它可能已在别的设备上被删除。请点「管理数据源」换一份，或重新绑定。',detail:''};
 if(e?.status===401)return {title:'登录已过期',advice:'请重新登录，成绩会自动回来。',detail:kept};
 if(e?.status===429)return {title:'操作太频繁',advice:'请等一分钟，再点「重试」。',detail:kept};
 return {title:e?.code==='UPSTREAM_TIMEOUT'?'本站响应太慢':'本站暂时出错',advice:'这不是你的账号、落雪或水鱼的问题。请过几分钟再点「重试」；一直不行，可以把下面的错误代码发到交流群。',detail:kept+'错误代码：'+(e?.code||e?.status||'未知')};
}
async function selectSessionPlayer(preferred,linked=false){const shown=current;if(!siteUser){const demoId=typeof preferred==='string'&&preferred.startsWith('demo-')?preferred.slice(5):'sample-rainbow';activate(demoAccount(demoId));return}const local=accounts.find(a=>a.key===preferred&&!a.sourceId&&!a.empty&&canViewAccount(a,siteUser,cloudSources));if(local){activate(local);return}const own=cloudSources.find(s=>'cloud-'+s.id===preferred),source=linked&&own||cloudSources.find(s=>s.id===siteUser.preferences?.viewSource)||own||(quickSyncSourceId&&cloudSources.find(s=>s.id===quickSyncSourceId))||cloudSources[0];if(source){try{await loadCloud(source.id,linked);return}catch(e){if(current!==shown){toast(siteUser?'另一份成绩没有打开：'+sourceLoadHelp(e).title:e.message);return}if(siteUser){activate({...emptyAccount(),loadFailed:{label:sourceProviderLabel(source),...sourceLoadHelp(e),retry:()=>selectSessionPlayer(preferred,linked)}});return}}}activate(siteUser?emptyAccount():demoAccount());}
function profilePlayerName(a=current){
 const demoLabel=demoIdentity(a)?DEMO_HOME_LABELS[a.demoId]:null;
 return a?.preferences?.displayName||(demoLabel?'演示数据 · '+demoLabel:a?.player?.name)||'玩家';
}
let boardVerifyCache108={key:'',value:'none'};
let opLocksClientResetDone=false;
function ensureOpLocksResetOnce(){
 if(opLocksClientResetDone||typeof localStorage==='undefined')return;
 opLocksClientResetDone=true;
 try{
  const epochStr=String(typeof OP_LOCKS_RESET_EPOCH==='number'?OP_LOCKS_RESET_EPOCH:287);
  if(localStorage.getItem('chuni-oplocks-epoch')===epochStr)return;
  for(let i=0;i<localStorage.length;i++){
   const k=localStorage.key(i);
   if(!k||!k.startsWith('chuni-profile:'))continue;
   const raw=localStorage.getItem(k);if(!raw)continue;
   try{
    const obj=JSON.parse(raw);
    if(obj&&typeof obj==='object'&&(obj.opExcludedSongs?.length||obj.opExcludedCharts?.length||obj.opUnlockedSongs?.length||obj.opUnlockedCharts?.length)){
     delete obj.opExcludedSongs;delete obj.opExcludedCharts;delete obj.opUnlockedSongs;delete obj.opUnlockedCharts;
     localStorage.setItem(k,JSON.stringify(obj));
    }
   }catch{}
  }
  if(typeof window!=='undefined'&&window.idbCache105?.clearAllSources)window.idbCache105.clearAllSources().catch(()=>{});
  localStorage.setItem('chuni-oplocks-epoch',epochStr);
 }catch{}
}
function effectiveUnlockedBoard108(account=current){
 const upstream=unlockedBoard(account?.player);
 if(!account||account.empty||isDemo(account))return upstream;
 const syncedBoard=typeof syncedAccountBoard==='function'?syncedAccountBoard(account):null;
 const useQ=libraryRegion!=='cn'&&queryCatalog?.meta?.queryKey===libraryRegion+':'+constantVersion;
 if((libraryRegion!=='cn'&&!useQ)||typeof computeEarnedPossessionBoard108!=='function'||(!useQ&&(!Array.isArray(rows)||!rows.length)))return syncedBoard||upstream;
 const pref=account.preferences||{};
 const cacheKey=[account.key,libraryRegion,constantVersion,account.time,account.scores?.length,account.scoreRevision,manualScores?.length||0,useQ?(queryCatalog.songs?.length||0):(baseCatalog||catalog)?.songs?.length||0,
  account.boardVerified259||'',syncedBoard||'',typeof effectiveScoresStamp105==='function'?effectiveScoresStamp105():'',
  JSON.stringify(pref.opExcludedSongs||[]),JSON.stringify(pref.opExcludedCharts||[]),
  JSON.stringify(pref.opUnlockedSongs||[]),JSON.stringify(pref.opUnlockedCharts||[])].join('|');
 if(boardVerifyCache108.key===cacheKey)return boardVerifyCache108.value;
 // The CN board is about the current game: older constants picked for browsing do not change it.
 const cnRows=()=>catalog===(baseCatalog||catalog)?rows:rowsForCharts(chartsForCatalog(baseCatalog),effectiveScores(account.scores||[],account),pref,baseCatalog.meta?.version,baseCatalog);
 const boardRows=useQ?rowsForCharts(chartsForCatalog(queryCatalog),effectiveScores(account.scores||[],account),{},queryCatalog?.meta?.version,queryCatalog):cnRows();
 if(!Array.isArray(boardRows)||!boardRows.length)return syncedBoard||upstream;
 const scope=ratingScope(libraryRegion,useQ?constantVersion:defaultConstantVersion('cn')),op=calculateOP(boardRows,true),rt=profileRating(boardRows,scope.version,scope.newVersions)?.value;
 const earned=computeEarnedPossessionBoard108(boardRows,op?.pct,rt,libraryRegion);
 const result=syncedBoard
  ?(POSSESSION_BOARD_ORDER127[Math.max(POSSESSION_BOARD_ORDER127.indexOf(syncedBoard),POSSESSION_BOARD_ORDER127.indexOf(earned))]||syncedBoard)
  :resolveDisplayedBoard(upstream,earned,{partial:!!account.partial,verified:account.boardVerified259});
 boardVerifyCache108={key:cacheKey,value:result};
 return result;
}
// Re-verify the persisted board on login so the leaderboard row stops advertising a
// stale board after a catalog/season update (server recomputes from the raw payload).
function verifyEarnedBoard259(account=current){
 try{
  if(!account||account.empty||isDemo(account)||!account.sourceId||account.partial)return;
  const key='chuni-board-verify262:'+account.sourceId;
  const last=Number(localStorage.getItem(key)||0);
  if(Date.now()-last<18*60*1000)return;
  localStorage.setItem(key,String(Date.now()));
  fetch('/api/sources/'+encodeURIComponent(account.sourceId)+'/verify-board',{method:'POST',credentials:'same-origin'})
   .then(res=>res.ok?res.json():null).then(res=>{
    if(!res||!res.ok)return;
    account.boardVerified259=res.board;
    boardVerifyCache108={key:'',value:'none'};
    if(typeof tab!=='undefined'&&tab==='profile'&&typeof renderHome==='function')renderHome();
   }).catch(()=>{});
 }catch{}
}
function preferences(){ensureOpLocksResetOnce();const cached=current.preferences||read('chuni-profile:'+current.key,{}),p=isDemo(current)?demoBoardPreferences(current,cached):cached,unlocked=effectiveUnlockedBoard108(current),preset=isDemo(current)?DEMO_PRESETS.find(d=>d.id===current.demoId):null,charaId=current?.player?.character?.id??current?.player?.character_id??current?.player?.chara_id,matchedAvatar=!p.avatar&&Number.isInteger(Number(charaId))?AVATARS.find(a=>a.gameId===Number(charaId))?.id:null,parseTid=v=>{const n=v!=null&&v!==''?Number(v):NaN;return Number.isFinite(n)?n:null;},rawTid=parseTid(p.trophyId),rawSub1=parseTid(p.trophySub1Id),rawSub2=parseTid(p.trophySub2Id);const syncedBoard=!isDemo(current)&&typeof syncedAccountBoard==='function'?syncedAccountBoard(current):null;const manualBoard=isDemo(current)?p.demoBoardManual===true:(p.boardManual===true||(!current?.sourceId&&p.board!=null));const resolvedBoard=manualBoard?validBoardChoice(p.board??unlocked,unlocked):(syncedBoard?unlocked:validBoardChoice(p.board??unlocked,unlocked));return {...p,board:resolvedBoard,avatar:p.avatar==='uni-chibi'?'uni-character':['avatar-blue-whale','avatar-starlight'].includes(p.avatar)?'avatar-blue-whale-reference':p.avatar||matchedAvatar||preset?.avatar||'avatar-blue-whale-reference',trophyId:rawTid,trophySub1Id:rawSub1,trophySub2Id:rawSub2,hideFriendCode:p.hideFriendCode!==false,autoSyncAvatar:p.autoSyncAvatar!==false,autoSyncTrophy:p.autoSyncTrophy!==false,showHomePenguin:p.showHomePenguin!==false};}
function avatarURL(p){if(p?.avatar==='custom-penguin-244'){const full=typeof window.getPenguinPreviewDataUrl244==='function'&&window.getPenguinPreviewDataUrl244();if(full)return full;}return p?.avatarData||themeURL(p?.avatar==='uni-chibi'?'uni-character':(p?.avatar==='custom-penguin-244'?'mascot-0':(p?.avatar||'penguin-regeneration')))}
function avatarHeadURL(p){if(p?.avatarData)return p.avatarData;if(p?.avatar==='custom-penguin-244'){const sq=typeof window!=='undefined'&&typeof window.getPenguinAvatarHeadDataUrl304==='function'&&window.getPenguinAvatarHeadDataUrl304();if(sq)return sq;}return themeHeadURL(p?.avatar==='uni-chibi'?'uni-character':(p?.avatar==='custom-penguin-244'?'mascot-0':(p?.avatar||'penguin-regeneration')))}
function localPreferences(p){current.preferences=p;if(!current.previewOnly){localStorage.setItem('chuni-profile:'+current.key,JSON.stringify(p));save();}}
function sidebarFriendCodeText(a,prefObj=null){
 if(!a)return '';
 if(a.previewOnly)return '免注册只读预览';
 if(demo)return '演示档案';
 if(a.empty)return a.loadFailed?'成绩未读取':'未绑定数据源';
 const pr=prefObj||preferences();
 return pr?.hideFriendCode!==false?'好友码 ••••••':'好友码 '+(a.player?.friend_code||'未提供');
}
async function persistPreferences(p){const account=current;if(account.sourceId){const response=await api('/api/sources/'+account.sourceId+'/preferences',{method:'PATCH',body:JSON.stringify(p)});p=response.preferences;if(response.prefSig)account.prefSig=response.prefSig;const cs=Array.isArray(cloudSources)?cloudSources.find(s=>String(s.id)===String(account.sourceId)):null;if(cs){if(response.prefSig)cs.prefSig=response.prefSig;cs.trophyId=p.trophyId??null;cs.board=p.board||cs.board;cs.avatar=p.avatar||cs.avatar;cs.displayName=p.displayName||null;}if(window.idbCache105)await window.idbCache105.invalidateSource(account.sourceId);}if(current!==account)throw Error('玩家档案已切换，请重新打开编辑');localPreferences(p);$('#playerName').textContent=profilePlayerName();$('#playerCode').textContent=sidebarFriendCodeText(current,p);renderHome();$('#avatar').src=avatarHeadURL(p);syncPartnerFromProfile(p);}
function demoChoice(id){if(siteUser||!personalDemoPresets().some(d=>d.id===id))return;activate(demoAccount(id));toast('演示档案：'+resolvePersonalDemoPreset(id).name);}
function renderDemoControls(){let root=$('#guestDemoTools');if(!root){$('.tabs')?.insertAdjacentHTML('afterend','<div id="guestDemoTools" class="guest-demo-tools" hidden></div>');root=$('#guestDemoTools')}if(!root)return;root.hidden=!!siteUser;if(siteUser)return;const selected=resolvePersonalDemoPreset(current?.demoId);
 const control=$('#guestDemoPreset');
 if(control&&root.selectedDemoId===selected.id){if(control.value!==selected.id)control.value=selected.id;return;}
 root.selectedDemoId=selected.id;root.innerHTML=`<label for="guestDemoPreset">演示玩家<select id="guestDemoPreset">${personalDemoPresets().map(d=>`<option value="${d.id}" ${selected.id===d.id?'selected':''}>${esc(demoPresetLabel(d))}</option>`).join('')}</select></label><span>演示档案 · 非真实玩家<br>${esc(selected.description)}</span>`;$('#guestDemoPreset').onchange=e=>demoChoice(e.target.value);}
function demoAccount(id='sample-rainbow'){const src207=baseCatalog||catalog;const a=buildDemo(resolvePersonalDemoPreset(id),chartsForCatalog(src207),Number(src207.meta?.version||24000),{source:src207});a.demoNationalScores=a.scores;if(a.demoId!==id&&!read('chuni-profile:'+a.key,null)){const previous=read('chuni-profile:demo-'+id,null);if(previous)a.preferences={...previous};}return a;}
// `chosen`: by the player, by binding, syncing or importing it, and not by opening the page.
function activate(a,chosen=true){
 if(!canViewAccount(a,siteUser,cloudSources))a=siteUser?emptyAccount():demoAccount();
 if(!baseCatalog)baseCatalog=catalog;if(catalog!==baseCatalog){catalog=baseCatalog;makeCharts();setupFilters();}
 const wantQKey139=libraryRegion+':'+constantVersion;
 if(queryCatalog?.meta?.queryKey!==wantQKey139)queryCatalog=queryCatalogCache.get(wantQKey139)||null;
 const sourceCat=resolveSourceCatalogPreference(a);
 if(sourceCat){
  if(sourceCat.libraryRegion!==libraryRegion||sourceCat.constantVersion!==constantVersion){
   libraryRegion=sourceCat.libraryRegion;constantVersion=sourceCat.constantVersion;
   try{localStorage.setItem('chuni-constant-version',String(constantVersion));}catch{}
   if(typeof applyVisualTheme==='function')applyVisualTheme();
   queryCatalog=queryCatalogCache.get(libraryRegion+':'+constantVersion)||null;
   activeQueryKey='';queryBusy=false;queryError='';queryRequestId++;
  }
  const srcDel=parseLibraryRegion164(libraryRegion).includeDeleted;
  if($('#includeDeletedToggle164'))$('#includeDeletedToggle164').checked=srcDel;
  if($('#comboIncludeDeletedToggle313'))$('#comboIncludeDeletedToggle313').checked=srcDel;
  if(a.sourceId&&sourceCat.saved)writeLocalSourceCatalogPref(a.key,libraryRegion,constantVersion);
 }
 if(chosen&&a.sourceId)rememberSource(a.sourceId);
 const prior=current?.key;current=a;demo=isDemo(a);full=!a.partial;setRows();
 $('#playerName').textContent=profilePlayerName(a);$('#playerCode').textContent=sidebarFriendCodeText(a);$('#playerRating').textContent=a.empty||a.player.rating==null?'—':fixed(a.player.rating);const actRt120=ratingTier(a.player.rating);$('#playerRating').className='rating-tone rating-'+actRt120.id+(actRt120.legacyPL?' rating-pl':'');$('#playerRatingTier').textContent=a.loadFailed?'未读取':a.empty?'尚无玩家成绩':a.player.rating==null?'未提供':'【'+ratingLabel(a.player.rating)+'】';
 const baseMode182=a.previewOnly?'免注册 B50 预览':demo?profilePlayerName(a):a.loadFailed?'数据源读取失败':a.empty?'已登录 · 未绑定':'';
 $('#modeLabel').textContent=baseMode182;$('#syncTime').textContent=a.previewOnly?'只读预览（不入库）':demo?'演示数据':a.loadFailed?'未读取':a.empty?'尚未绑定':safeDate(a.meta?.readAt||new Date(a.time).toISOString());$('#avatar').src=avatarHeadURL(preferences());syncPartnerFromProfile(preferences());applyAccessUI();
 if(prior!==a.key){goalKeys=null;rankingMode='official';syncMessage='';$('#communityPage').innerHTML='';delete $('#communityPage').dataset.ready;communityData=null;}
 const normalized=preferences();if(a.preferences?.board&&POSSESSION_BOARD_ORDER127.indexOf(normalized.board)<POSSESSION_BOARD_ORDER127.indexOf(a.preferences.board))toast('统计范围已变化，请重新选择可用底板');localPreferences(normalized);save();render();
 if(typeof verifyEarnedBoard259==='function')verifyEarnedBoard259(a);
}
// `rows` follows the player's region and constants on every tab: tools opened from any tab read it. The CN default
// is the exception outside the chart lists: the base catalog already matches, so the home page skips a rebuild.
function switchCatalogForView(){const listTab=['all','b50','records','op','versions'].includes(tab),isDefault=libraryRegion==='cn'&&constantVersion===defaultConstantVersion('cn'),desired=listTab||!isDefault?queryCatalog||baseCatalog:baseCatalog;if(desired&&desired!==catalog){const old=filterState();catalog=desired;makeCharts();setupFilters();for(const g of ['diff','level','version','genre'])$$(`[data-group="${g}"]`).forEach(i=>i.checked=old[g].includes(i.value));setRows();}}
function bestRecordsView(){return tab==='b50'||tab==='records'&&recordsView==='b50'}
function syncPrimaryNavTabs201(requested){
 const activeTab=['all','b50','selection','recents'].includes(requested)?'records':requested==='categories'?'op':requested;
 $$('nav.tabs [data-tab]').forEach(b=>{
  const isCur=b.dataset.tab===activeTab;
  b.classList.toggle('active',isCur);
  if(isCur)b.setAttribute('aria-current','page');
  else b.removeAttribute('aria-current');
 });
 if(typeof window.DeepChuniCleanUI174?.syncView==='function')window.DeepChuniCleanUI174.syncView(activeTab);
}
function render(){
 // Still loading: light the tapped tab; init() opens it.
 if(!current||!catalog){if(tab!=='all')syncPrimaryNavTabs201(tab);return;}if(!baseCatalog)baseCatalog=catalog;if(!current.empty)ensureQueryCatalog();if(typeof syncDemoForScope==='function')syncDemoForScope();switchCatalogForView();if(typeof renderGenreFilterChips108==='function')renderGenreFilterChips108(true);if(tab==='studio')tab='profile';const requested=tab,viewChanged=document.body.dataset.view!==requested;if(viewChanged)document.body.dataset.view=requested;
 syncPrimaryNavTabs201(requested);
 const activeNavBtn127=document.querySelector('nav.tabs .tab.active');
 const navBar127=document.querySelector('nav.tabs');
 if(viewChanged&&activeNavBtn127&&navBar127&&navBar127.scrollWidth>navBar127.clientWidth+2){
  const targetLeft=activeNavBtn127.offsetLeft-(navBar127.clientWidth-activeNavBtn127.offsetWidth)/2;
  const maxScroll=Math.max(0,navBar127.scrollWidth-navBar127.clientWidth);
  const clamped=Math.max(0,Math.min(maxScroll,targetLeft));
  if(activeNavBtn127.offsetLeft<navBar127.scrollLeft+8||activeNavBtn127.offsetLeft+activeNavBtn127.offsetWidth>navBar127.scrollLeft+navBar127.clientWidth-8){
   navBar127.scrollLeft=clamped;
  }
  if(typeof updateThemeNavigation==='function')updateThemeNavigation();
 }
 applyAccessUI();
 updateSidebarQuickStats();
 if(current.empty&&!['community','calculator','records','leaderboard','games','activity','team'].includes(requested)){
  for(const id of ['versionPage','communityPage','leaderboardPage','gamesPage','activityPage','teamPage','achievementConsole','stats','scopeNote','filterPanel','mobileFilterBtn','categoryExplorer','recordsTools','constantTools','opTools','viewNote','listHeader','searchRow','selectedFilters','cards','pagination','dataHealth','calculatorPage'])if($('#'+id))$('#'+id).hidden=true;
  $('#profilePage').hidden=false;renderHome();$('#globalSync').textContent=current.loadFailed?'重试':'绑定数据源';$('#globalSync').disabled=false;if($('#quickBindTopBtn226'))$('#quickBindTopBtn226').hidden=true;return;
 }
 const mapped={records:recordsView==='all'?'all':recordsView==='recents'?'recents':recordsView==='selection'?'selection':'b50',versions:'profile',op:'categories'}[requested]||requested;
 if(!['profile','versions','community','calculator','op','leaderboard','games','activity','team'].includes(requested)){tab=mapped;renderBase(true,true,requested==='records'&&recordsView!=='all');tab=requested;syncPrimaryNavTabs201(requested);}
 const waitingForHistorical=isEarlyHistoricalConstant(constantVersion)&&!queryCatalog;
 const standalone=['profile','versions','community','calculator','leaderboard','games','activity','team'].includes(requested),showProgress=!waitingForHistorical&&(requested==='op'||requested==='records'&&recordsView==='all'),bestView=bestRecordsView();
 const isRecentsView=requested==='records'&&recordsView==='recents';
 $('#dataHealth').hidden=true;$('#profilePage').hidden=requested!=='profile';$('#versionPage').hidden=requested!=='versions';$('#communityPage').hidden=requested!=='community';if($('#leaderboardPage'))$('#leaderboardPage').hidden=requested!=='leaderboard';if($('#gamesPage'))$('#gamesPage').hidden=requested!=='games';if($('#activityPage'))$('#activityPage').hidden=requested!=='activity';if($('#teamPage'))$('#teamPage').hidden=requested!=='team';$('#achievementConsole').hidden=!showProgress;$('#stats').hidden=true;$('#scopeNote').hidden=true;$('#filterSummary').hidden=true;$('#calculatorPage').hidden=requested!=='calculator';$('#filterPanel').hidden=standalone||isRecentsView||bestView&&!b50Filtered;$('#mobileFilterBtn').hidden=standalone||isRecentsView||bestView&&!b50Filtered;
 $('#categoryExplorer').hidden=requested!=='op'||waitingForHistorical;$('#recordsTools').hidden=requested!=='records';$('#constantTools').hidden=!['records','profile','op'].includes(requested);$('#opTools').hidden=requested!=='calculator';$('#viewNote').hidden=true;$('#b50Detail')?.remove();
 if(requested==='calculator'){calculator();ratingCalculator();}if(requested==='profile'){renderQueryTools();renderHome();}if(requested==='versions')renderVersionPage();if(requested==='op'){renderQueryTools();if(!waitingForHistorical){renderGroups();renderFilteredProgress();}}if(requested==='community')renderCommunityPage();if(requested==='leaderboard'&&typeof renderLeaderboardPage107==='function')renderLeaderboardPage107();if(requested==='games'&&typeof window.DeepChuniArcade151?.renderGamesTab==='function')window.DeepChuniArcade151.renderGamesTab();if(requested==='activity'&&typeof window.openActivityHub==='function')window.openActivityHub();if(requested==='team'&&typeof window.openTeamPage==='function')window.openTeamPage('my',{skipGoto:true});
 if(requested==='records'){renderRecordTools();renderQueryTools();if(queryCatalog)renderRankingList();$('#searchRow').hidden=bestView&&!b50Filtered;$('#sortSelect').hidden=bestView||recordsView==='recents';$('#sortDirection').hidden=bestView||recordsView==='recents';$('#sortDirection').textContent=scoreSortDirection==='asc'?'↑ 升序':'↓ 降序';$('#selectedFilters').hidden=recordsView==='recents'||(bestView&&!b50Filtered);if(recordsView==='all'&&queryCatalog)renderFilteredProgress();if(queryBusy||!queryCatalog){for(const id of ['achievementConsole','listHeader','searchRow','viewNote','selectedFilters','cards','pagination'])$('#'+id).hidden=true;}}
 if(goalKeys&&requested==='records'&&recordsView==='all'){list=rows.filter(r=>goalKeys.has(key(r))).filter(listFilter);const cmp=(a,b)=>compareScoreRows(a,b,$('#sortSelect').value,scoreSortDirection);if(typeof sortRowsWithSearch104==='function')sortRowsWithSearch104(list,$('#searchInput')?.value,cmp);else list.sort(cmp);$('#listTitle').innerHTML='<b>称号条件谱面</b> <small>'+list.length+' 张</small>';renderCards();}
 const quickTarget=typeof preferredQuickSyncSource==='function'?preferredQuickSyncSource():null;
 const isDirectCurrent237=typeof isCurrentDirectSource237==='function'?isCurrentDirectSource237():(current?.meta?.provider==='DeepChuni 直连'||current?.provider==='direct');
 if(!standalone){renderFilterActions();applyOPModeUI();if(typeof syncOpInversionUI146==='function')syncOpInversionUI146();}renderHealth();$('#globalSync').disabled=syncBusy;$('#globalSync').textContent=syncBusy?'同步中…':siteUser?(isDirectCurrent237?'同步成绩':quickTarget?'同步成绩':(['CSV 导入','JSON 导入'].includes(current.meta?.provider)?'重新导入':'绑定数据源')):'登录后绑定';if($('#quickBindTopBtn226'))$('#quickBindTopBtn226').hidden=!siteUser||$('#globalSync').textContent==='绑定数据源';$('#globalSync').title=syncMessage||(isDirectCurrent237?'当前为直连数据源：点击打开生成微信同步链接引导':quickTarget?`优先同步：${sourceProviderLabel(quickTarget.source)} · ${quickTarget.source.player?.name||quickTarget.source.friend_code}`:'读取数据源已上传的最新成绩');
 for(const id of ['listHeader','searchRow','selectedFilters','cards','pagination'])if(standalone||requested==='op')$('#'+id).hidden=true;
}
function filteredProgressCharts(){
 if(typeof progressPool104!=='undefined'&&progressPool104?.rows===rows)return progressPool104.pool;
 const f=filterState(),allowWE=f.diff.includes('5')||Boolean(goalKeys&&rows.some(r=>r.level_index===5&&goalKeys.has(key(r))));
 const pool=rows.filter(r=>(isPlayerOPChart(r)||(allowWE&&r.level_index===5&&!r.unmatched))&&matchesCategory(r,f)&&(!goalKeys||goalKeys.has(key(r)))&&listFilter(r));
 if(typeof progressPool104!=='undefined'&&progressPool104){progressPool104.rows=rows;progressPool104.pool=pool;}return pool;
}
function filteredProgressRows(){const pool=filteredProgressCharts();if(typeof isWEOnlyFilter142==='function'&&isWEOnlyFilter142(filterState(),pool))return pool.filter(r=>r.level_index===5);const reg=opEligible(pool);return selectedOPScope()?playerOPContributionRows101(reg,rows):reg;}
let lastFilteredProgress=null;
function renderFilteredProgress(){
 const pool=filteredProgressCharts(),personal=selectedOPScope(),pref=current?preferences():{};
 const weOnly=typeof isWEOnlyFilter142==='function'&&isWEOnlyFilter142(filterState(),pool);
 const overview=$('#overview'),scope=overview&&JSON.stringify([labelScope(),pref.targetOpPct,pref.categoryTargetOpPct,weOnly]);
 const previous=lastFilteredProgress;
 if(overview&&previous?.rows===rows&&previous.personal===personal&&previous.scope===scope
    &&previous.pool.length===pool.length&&pool.every((r,i)=>r===previous.pool[i])
    &&previous.overview===$('#overview').lastElementChild&&previous.plates===$('#progress').firstElementChild
    &&!$('#overview .op-target-inline-editor107'))return;
 if(weOnly){
  const weCohort=pool.filter(r=>r.level_index===5),s=calculateProgress(weCohort,false);
  renderOverview(s,{weOnly:true});
  $('#progress').innerHTML=progressPlates(s);
  $('#scopeNote').innerHTML='';
  lastFilteredProgress={rows,pool,scope,personal,overview:overview?.lastElementChild,plates:$('#progress').firstElementChild};
  return;
 }
 const regularPool=opEligible(pool);
 const cohort=personal?playerOPContributionRows101(regularPool,rows):regularPool,s=calculateProgress(cohort,personal);
 renderOverview(s,{weOnly:false});
 // Same scope as the home page: the two lines would repeat the numbers right above.
 if(!compareOPScope(s,rows).same)renderOPScopeComparison(s,cohort);
 $('#progress').innerHTML=progressPlates(s);
 $('#scopeNote').innerHTML='';
 lastFilteredProgress={rows,pool,scope,personal,overview:overview?.lastElementChild,plates:$('#progress').firstElementChild};
}
function renderOPScopeComparison(s,cohort=filteredProgressRows()){
 if(!$('#overview'))return;
 const {full,same}=compareOPScope(s,rows),breakdown=opScopeBreakdown(s,rows,cohort);
 const extra=breakdown?`<section class="op-scope-explanation"><p><b>每首歌只算 OP 最高的一张谱面。</b>其余谱面不计入点灯、评级和进度，排在列表最后。</p><p>当前计入 ${cohort.length} 首${breakdown.omitted.length?'，另有 '+breakdown.omitted.length+' 首不在筛选范围内':''}。</p><ul>${breakdown.changes.slice(0,3).map(({home,selected})=>`<li>${esc(home.title)}：主页 ${DIFF[home.level_index]} ${opFixed(home.op,3)} / ${opFixed(home.maxOp,3)}${selected?' → 当前 '+DIFF[selected.level_index]+' '+opFixed(selected.op,3)+' / '+opFixed(selected.maxOp,3):' → 当前无符合筛选的谱面'}</li>`).join('')}</ul><p>到 <strong>${opFixed(breakdown.targetPct)}%</strong>：主页还差 <strong>${opFixed(breakdown.fullGap,3)} OP</strong>，当前筛选下还差 ${opFixed(breakdown.filteredGap,3)} OP。</p></section>`:'';
 const message=same?'与主页玩家 OP 范围一致':s.personal?'筛选范围与主页不同':'当前为谱面累加，主页为每曲最高 OP';
 const line=(label,value,scope)=>`<div class="op-scope-line"><b>${label}</b><span>${opFixed(value.op,3)} / ${opFixed(value.max)} OP</span>${nextOPGapMarkup(value.op,value.max,scope)}</div>`;
 $('#overview').insertAdjacentHTML('beforeend',`<div class="op-scope-comparison ${same?'is-same':''}" data-matches-home="${same}"><details><summary>${message}${s.personal&&!same?' · '+s.opSongs.toLocaleString()+' / '+full.opSongs.toLocaleString()+' 曲':''}</summary><div class="op-scope-detail">${line('主页 · 全部普通难度',full,'profile')}${line(s.personal?'当前 · 筛选范围':'当前 · 全谱面 OP',s,'category')}${extra}</div></details>${same?'':'<button type="button" class="btn small" id="useHomeOPScope">使用主页范围</button>'}</div>`);
 const button=$('#useHomeOPScope');if(button)button.onclick=()=>{reset(false);$$('[data-group]').forEach(e=>e.checked=false);goalKeys=null;render();};
}
function allPlayerOPRows(){return rows.filter(isPlayerOPChart);}
let profileMetricsCache84=null;
// Every chart in the profile's region, or null while its catalog loads.
function profileScopedRows(){
 if(queryCatalog?.meta.queryKey!==libraryRegion+':'+constantVersion)return null;
 return typeof analysisRows==='function'?analysisRows(queryCatalog):rowsForCharts(chartsForCatalog(queryCatalog),effectiveScores(current?.scores||[]),preferences(),queryCatalog?.meta?.version);
}
function profileScopedMetrics(){
 const scopedRows=profileScopedRows();
 if(!scopedRows&&libraryRegion!=='cn')return null;
 if(scopedRows&&profileMetricsCache84?.rows===scopedRows)return profileMetricsCache84.value;
 const scope=ratingScope(libraryRegion,constantVersion);
 const rating=scopedRows?profileRating(scopedRows,scope.version,scope.newVersions):null;
 const value={op:scopedRows?calculateOP(scopedRows,true):null,opAll:scopedRows?calculateOP(opRowsIgnoringUnlock272(scopedRows),true):null,rating};if(scopedRows)profileMetricsCache84={rows:scopedRows,value};return value;
}
function opLocksEditor(){
 const scope=queryCatalog?.meta.queryKey===libraryRegion+':'+constantVersion?queryCatalog:baseCatalog||catalog;
 const chartList=chartsForCatalog(scope),saved=current?.scores||[],scores=effectiveScores(saved);
 const initial=preferences(),draftCharts=new Set(initial.opExcludedCharts||[]),draftSongs=new Set(initial.opExcludedSongs||[]);
 const draftUnlockedCharts=new Set(initial.opUnlockedCharts||[]),draftUnlockedSongs=new Set(initial.opUnlockedSongs||[]);
 const playedKeys=new Set(scores.filter(s=>Number.isFinite(s.score)).map(s=>key(s)));
 const playedCtx=typeof buildPlayedOPContext180==='function'?buildPlayedOPContext180(scores):{songs:new Set(),charts:new Set()};
 const defaultLockedSongs=new Set(),defaultLockedCharts=new Set(),defaultLockReasonMap=new Map();
 for(const c of chartList){
  if(!c.defaultLocked)continue;
  if(c.defaultLockScope==='chart'){defaultLockedCharts.add(key(c));if(c.defaultLockReason)defaultLockReasonMap.set(key(c),c.defaultLockReason);}
  else{defaultLockedSongs.add(c.id);if(c.defaultLockReason)defaultLockReasonMap.set(c.id,c.defaultLockReason);}
 }
 const verMap=new Map((scope.versions||catalog?.versions||[]).map(v=>[Number(v.version),versionLabel(v)]));
 const groups=new Map();
 for(const r of chartList){if(!groups.has(r.id))groups.set(r.id,[]);groups.get(r.id).push(r);}
 const unavailable=scope.meta?.unavailableCharts||[];
 const baseOP=calculateOP(rowsForCharts(chartList,scores,initial),true);
 const shortDiff=['BAS','ADV','EXP','MAS','ULT'];
 let filterMode='all',showLimit=40;

 let dialog=$('#opLocksDialog');
 if(!dialog){dialog=document.createElement('dialog');dialog.id='opLocksDialog';dialog.className='op-locks-dialog';document.body.append(dialog);}
 dialog.innerHTML=
  `<form method="dialog" class="dialog-title oplock-head108">`+
   `<div class="oplock-head-title108"><h2>未解禁谱面管理</h2><span class="oplock-pill108">OP 理论上限排除</span></div>`+
   `<button class="btn small" aria-label="关闭">关闭</button>`+
  `</form>`+
  `<div class="oplock-body108">`+
   `<div class="oplock-kpi108">`+
    `<div class="oplock-kpi-top108">`+
     `<div class="oplock-kpi-main108"><small>调整后的玩家 OP</small><p id="opLockPreview" role="status"></p></div>`+
     `<div class="oplock-kpi-badges108" id="opLockSummaryBadges108"></div>`+
    `</div>`+
    `<div class="oplock-kpi-rail108"><i id="opLockProgressBar108" style="width:0%"></i></div>`+
    `<p class="oplock-tip108">默认所有歌都已解禁。勾选还没解禁的整首歌或单个难度后，它们不再计入玩家 OP 和理论 OP。排行榜优先用落雪或直连同步来的 OP，没有时才按这里的设置计算。</p>`+
   `</div>`+
   `<div class="oplock-toolbar108">`+
    `<div class="oplock-search-wrap108">`+
     `<input id="opLockSearch" type="search" aria-label="搜索曲名、拼音、别名、曲师、谱师或曲目 ID" placeholder="搜索曲名 / 拼音 / 别名 / 曲师 / 谱师 / ID" autocomplete="off">`+
     `<button type="button" class="oplock-clear-btn108" id="opLockClearSearch108" aria-label="清空搜索" hidden>✕</button>`+
    `</div>`+
    `<div class="oplock-filter-row108">`+
     `<div class="oplock-tabs108" role="tablist">`+
      `<button type="button" class="btn small gold" data-oplock-tab="all" role="tab" aria-selected="true">全部曲目</button>`+
      `<button type="button" class="btn small" data-oplock-tab="locked" role="tab" aria-selected="false">已设未解禁 <em id="opLockLockedCount108">0</em></button>`+
      `<button type="button" class="btn small" data-oplock-tab="unplayed" role="tab" aria-selected="false">含未游玩</button>`+
     `</div>`+
    `</div>`+
    `<div class="oplock-meta-row108"><p id="opLockCount" class="oplock-count108"></p><button type="button" class="textbtn oplock-reset-btn108" id="opLockClearAll108">清空全部未解禁</button></div>`+
   `</div>`+
   `<div id="opLockList" class="op-lock-list oplock-list108"></div>`+
  `</div>`+
  `<div class="oplock-foot108">`+
   `<p id="opLockStatus" class="oplock-status108" role="status"></p>`+
   `<div class="oplock-foot-actions108">`+
    `<button type="button" class="btn" id="cancelOPLocks108">取消</button>`+
    `<button type="button" class="btn gold" id="saveOPLocks">保存未解禁状态</button>`+
   `</div>`+
  `</div>`;

 const draft=()=>({...initial,opExcludedCharts:[...draftCharts],opExcludedSongs:[...draftSongs],opUnlockedCharts:[...draftUnlockedCharts],opUnlockedSongs:[...draftUnlockedSongs]});
 const isSongAutoLocked=id=>defaultLockedSongs.has(id)&&!playedCtx.songs.has(id);
 const isChartAutoLocked=k=>defaultLockedCharts.has(k)&&!playedCtx.charts.has(k);
 const isWholeSongLocked=id=>draftSongs.has(id)||(isSongAutoLocked(id)&&!draftUnlockedSongs.has(id));
 const isChartLocked=r=>{const k=key(r);return isWholeSongLocked(r.id)||draftCharts.has(k)||(isChartAutoLocked(k)&&!draftUnlockedCharts.has(k));};
 const isGroupLocked=group=>isWholeSongLocked(group[0].id)||group.some(isChartLocked);
 const isGroupUnplayed=group=>group.some(r=>!playedKeys.has(key(r)));
 const matchesGroup=(group,rawQuery)=>{
  const trimmed=String(rawQuery||'').trim();
  if(!trimmed)return true;
  if(typeof searchMatch==='function'&&group.some(r=>searchMatch(r,trimmed)))return true;
  const q=normalizedAliasText(trimmed);
  if(!q)return true;
  return group.some(r=>normalizedAliasText([r.title,r.artist,r.note_designer,r.id,...(r.aliases||[])].join(' ')).includes(q));
 };
 const lockedSongTotal=()=>[...groups.values()].filter(isGroupLocked).length;

 const preview=()=>{
  const result=calculateOP(rowsForCharts(chartList,scores,draft()),true);
  const pctDelta=result.max&&baseOP.max?(result.pct-baseOP.pct):0;
  const maxDelta=(result.max||0)-(baseOP.max||0);
  const deltaBadge=Math.abs(pctDelta)>=0.01?` <span class="oplock-delta108 ${pctDelta>=0?'is-up':'is-down'}">${pctDelta>=0?'+':''}${opFixed(pctDelta,2)}%</span>`:'';
  $('#opLockPreview').innerHTML=`<b>${opFixed(result.op)}</b> <span class="oplock-max108">/ ${opFixed(result.max)}</span>${result.max?` · <strong>${opFixed(result.pct)}%</strong>${deltaBadge}`:''}`;
  const bar=$('#opLockProgressBar108');
  if(bar)bar.style.width=Math.max(0,Math.min(100,result.pct||0))+'%';
  const lockedCount=lockedSongTotal();
  const lockCountEl=$('#opLockLockedCount108');
  if(lockCountEl)lockCountEl.textContent=String(lockedCount);
  const effWholeCount=new Set([...draftSongs,...[...defaultLockedSongs].filter(id=>!playedCtx.songs.has(id)&&!draftUnlockedSongs.has(id))]).size;
  const effChartCount=new Set([...draftCharts,...[...defaultLockedCharts].filter(k=>!playedCtx.charts.has(k)&&!draftUnlockedCharts.has(k))]).size;
  const clearAll=$('#opLockClearAll108');
  if(clearAll)clearAll.disabled=effWholeCount===0&&effChartCount===0;
  const badges=$('#opLockSummaryBadges108');
  if(badges){
   badges.innerHTML=`<span class="oplock-stat-chip108">整曲 <b>${effWholeCount}</b></span><span class="oplock-stat-chip108">单谱面 <b>${effChartCount}</b></span>${Math.abs(maxDelta)>=0.01?`<span class="oplock-stat-chip108 is-accent">上限 ${maxDelta>0?'+':''}${opFixed(maxDelta,1)}</span>`:''}`;
  }
 };

 const renderList=()=>{
  const rawQ=$('#opLockSearch').value;
  const clearBtn=$('#opLockClearSearch108');
  if(clearBtn)clearBtn.hidden=!rawQ;
  let matches=[...groups.values()].filter(g=>matchesGroup(g,rawQ));
  if(filterMode==='locked')matches=matches.filter(isGroupLocked);
  else if(filterMode==='unplayed')matches=matches.filter(isGroupUnplayed);
  matches.sort((a,b)=>Number(isGroupLocked(b))-Number(isGroupLocked(a))||a[0].title.localeCompare(b[0].title,'zh-CN'));

  const shown=matches.slice(0,showLimit);
  $('#opLockCount').textContent=`匹配 ${matches.length.toLocaleString('en-US')} 首曲目${matches.length>shown.length?` · 当前展示前 ${shown.length} 首`:''}`;
  const listEl=$('#opLockList');
  if(!shown.length){
   listEl.innerHTML=`<div class="oplock-empty108"><b>${filterMode==='locked'?'暂未标记任何未解禁谱面':'没有找到符合条件的曲目'}</b><span>${filterMode==='locked'?'切换到「全部曲目」即可搜索并勾选未解禁曲目或单个难度。':'可尝试输入曲名、拼音首字母、常见别名、曲师（如 sskr）或谱师（如 桃子猫）。'}</span></div>`;
   return;
  }
  listEl.innerHTML=shown.map(group=>{
   const head=group[0],{id,title,artist}=head,whole=isWholeSongLocked(id);
   const verTxt=verMap.get(Number(head.songVersion||head.version))||'';
   const designers=[...new Set(group.filter(r=>r.level_index>=3&&r.note_designer&&r.note_designer!=='-').map(r=>r.note_designer))];
   const designerTxt=designers.length?` · 谱师 ${designers.slice(0,2).join(' / ')}`:'';
   const autoTag=isSongAutoLocked(id)&&whole
    ?`<span class="oplock-auto-tag180" title="${esc(defaultLockReasonMap.get(id)||'需在游戏内解禁')}">默认未解禁 · &gt;95万自动解禁</span>`
    :(defaultLockedSongs.has(id)&&playedCtx.songs.has(id)&&!whole?`<span class="oplock-auto-tag180 is-unlocked" title="已同步超过 950,000 分成绩，已自动解禁">已自动解禁</span>`:'');
   const regionalLocks=unavailable.filter(r=>r.id===id).map(r=>`<label class="op-lock-row oplock-diff-chip108 is-regional"><input type="checkbox" checked disabled><i class="oplock-diff-dot108" style="background:${COLORS[r.level_index]||'#64748b'}"></i><span>${shortDiff[r.level_index]||DIFF[r.level_index]} · ${esc(r.reason||'区域未实装')}</span></label>`).join('');
   const diffChips=group.slice().sort((a,b)=>b.level_index-a.level_index).map(r=>{
    const k=key(r),checked=isChartLocked(r),unplayed=!playedKeys.has(k);
    const constStr=Number.isFinite(r.constant)?r.constant.toFixed(1):esc(r.level||'?');
    const ndTitle=r.note_designer&&r.note_designer!=='-'?`谱师：${r.note_designer}`:'';
    return `<label class="op-lock-row oplock-diff-chip108${checked?' is-locked':''}${whole?' is-disabled':''}" style="--d:${COLORS[r.level_index]||'#7c3aed'}" title="${esc(ndTitle)}"><input type="checkbox" data-op-lock="${k}" data-op-song-id="${id}" ${checked?'checked':''} ${whole?'disabled':''}><i class="oplock-diff-dot108"></i><span class="oplock-diff-name108">${shortDiff[r.level_index]||DIFF[r.level_index]} <b>${constStr}</b></span>${unplayed?'<em class="oplock-unplayed-dot108" title="未游玩">未游玩</em>':''}</label>`;
   }).join('');
   return `<article class="op-lock-song oplock-card108${isGroupLocked(group)?' is-song-locked':''}">`+
    `<div class="oplock-card-top108">`+
     `<img class="jacket oplock-jacket108" src="/jacket/${Number(head.jacket||id)}?v=90" width="52" height="52" loading="lazy" decoding="async" alt="">`+
     `<div class="oplock-song-meta108">`+
      `<b class="oplock-song-title108"${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(title):''} title="${esc(title)}">${esc(title)}${autoTag}</b>`+
      `<small class="oplock-song-sub108">${esc(artist||'未知曲师')}${verTxt?` · ${esc(verTxt)}`:''}${esc(designerTxt)}</small>`+
     `</div>`+
     `<label class="op-lock-row oplock-whole-toggle108${whole?' is-checked':''}"><input type="checkbox" data-op-lock-song="${id}" ${whole?'checked':''}><span>${whole?'已锁整曲':'整曲未解禁'}</span></label>`+
    `</div>`+
    `<div class="op-lock-difficulties oplock-diffs108">${regionalLocks}${diffChips}</div>`+
   `</article>`;
  }).join('')+(matches.length>shown.length?`<div class="oplock-more-wrap108"><button type="button" class="btn small" id="opLockLoadMore108">加载更多（剩余 ${matches.length-shown.length} 首）</button></div>`:'');

  $$('#opLockList [data-op-lock-song]').forEach(el=>el.onchange=()=>{
   const id=Number(el.dataset.opLockSong);
   if(el.checked){
    draftUnlockedSongs.delete(id);
    if(isSongAutoLocked(id))draftSongs.delete(id);
    else draftSongs.add(id);
   }else{
    draftSongs.delete(id);
    if(isSongAutoLocked(id))draftUnlockedSongs.add(id);
    else draftUnlockedSongs.delete(id);
   }
   const card=el.closest('.oplock-card108');
   const toggle=el.closest('.oplock-whole-toggle108');
   if(toggle){toggle.classList.toggle('is-checked',el.checked);const sp=toggle.querySelector('span');if(sp)sp.textContent=el.checked?'已锁整曲':'整曲未解禁';}
   $$('#opLockList [data-op-song-id="'+id+'"]').forEach(ch=>{
    ch.disabled=el.checked;
    const k=ch.dataset.opLock;
    ch.checked=el.checked||draftCharts.has(k)||(isChartAutoLocked(k)&&!draftUnlockedCharts.has(k));
    const chip=ch.closest('.oplock-diff-chip108');
    if(chip){chip.classList.toggle('is-locked',ch.checked);chip.classList.toggle('is-disabled',el.checked);}
   });
   if(card)card.classList.toggle('is-song-locked',el.checked||[...$$('#opLockList [data-op-song-id="'+id+'"]')].some(c=>c.checked));
   preview();
   if(filterMode==='locked'&&!el.checked)renderList();
  });
  $$('#opLockList [data-op-lock]').forEach(el=>el.onchange=()=>{
   const k=el.dataset.opLock;
   if(el.checked){
    draftUnlockedCharts.delete(k);
    if(isChartAutoLocked(k))draftCharts.delete(k);
    else draftCharts.add(k);
   }else{
    draftCharts.delete(k);
    if(isChartAutoLocked(k))draftUnlockedCharts.add(k);
    else draftUnlockedCharts.delete(k);
   }
   const chip=el.closest('.oplock-diff-chip108');
   if(chip)chip.classList.toggle('is-locked',el.checked);
   const card=el.closest('.oplock-card108');
   const sid=Number(el.dataset.opSongId);
   if(card)card.classList.toggle('is-song-locked',isWholeSongLocked(sid)||[...$$('#opLockList [data-op-song-id="'+sid+'"]')].some(c=>c.checked));
   preview();
   if(filterMode==='locked'&&!el.checked)renderList();
  });
  const moreBtn=$('#opLockLoadMore108');
  if(moreBtn)moreBtn.onclick=()=>{
   const sc=$('#opLockList'),dlgEl=$('#opLocksDialog');
   const prevSc=sc?sc.scrollTop:0,prevDlg=dlgEl?dlgEl.scrollTop:0;
   moreBtn.blur();
   showLimit+=40;
   renderList();
   const restore=()=>{if(sc)sc.scrollTop=prevSc;if(dlgEl)dlgEl.scrollTop=prevDlg;};
   restore();
   requestAnimationFrame(restore);
  };
 };

 let searchTimer108=null;
 $('#opLockSearch').oninput=()=>{
  clearTimeout(searchTimer108);
  searchTimer108=setTimeout(()=>{showLimit=40;renderList();},90);
 };
 $('#opLockClearSearch108').onclick=()=>{$('#opLockSearch').value='';showLimit=40;renderList();$('#opLockSearch').focus();};
 $$('#opLocksDialog [data-oplock-tab]').forEach(btn=>btn.onclick=()=>{
  filterMode=btn.dataset.oplockTab||'all';
  showLimit=40;
  $$('#opLocksDialog [data-oplock-tab]').forEach(b=>{
   const on=b.dataset.oplockTab===filterMode;
   b.classList.toggle('gold',on);
   b.setAttribute('aria-selected',String(on));
  });
  renderList();
 });
 $('#opLockClearAll108').onclick=()=>{
  draftSongs.clear();draftCharts.clear();
  for(const id of defaultLockedSongs){if(!playedCtx.songs.has(id))draftUnlockedSongs.add(id);}
  for(const k of defaultLockedCharts){if(!playedCtx.charts.has(k))draftUnlockedCharts.add(k);}
  preview();renderList();
  $('#opLockStatus').textContent='已清空草稿，点击「保存未解禁状态」生效';
 };
 $('#cancelOPLocks108').onclick=()=>dialog.close();
 $('#saveOPLocks').onclick=async()=>{
  const button=$('#saveOPLocks');button.disabled=true;
  $('#opLockStatus').textContent='正在保存未解禁状态…';
  try{
   await persistPreferences(draft());setRows();render();dialog.close();toast('已按未解禁状态重新计算 OP');
  }catch(e){
   $('#opLockStatus').textContent=e.message||'保存失败，请重试';
  }finally{button.disabled=false;}
 };
 renderList();preview();
 if(typeof DialogStack!=='undefined')DialogStack.open(dialog);else dialog.showModal();$('#opLockSearch').focus();
}

function setupOPMode(){opAggregation='player';const choices=$$('[name="opAggregation"]');choices.forEach(el=>{el.checked=el.value===opAggregation;el.onchange=()=>{opAggregation=el.value;if(playerOPSelected())setDefaultDifficulties();goalKeys=null;groupPage=1;page=1;render()}});}
function applyOPModeUI(){$$('[data-group="diff"]').forEach(el=>el.disabled=false);const all=$('[data-clear="diff"]');if(all){all.onclick=()=>{$$('[data-group="diff"]').forEach(el=>el.checked=false);goalKeys=null;page=1;render()};}$$('[name="opAggregation"]').forEach(el=>el.checked=el.value===opAggregation);const note=$('#opModeAnnotation');if(note){note.textContent=opAggregation==='player'?'同曲取最高实际 OP，非贡献谱面排在列表末尾。':'逐张累加全部难度谱面，统计全谱面分数与进度。';}}


function trophyColor(t) {
  if(trophyGroup109(t)==='aj-ult')return 'ultima';
  if (typeof resolveTrophyColor108 === 'function') return resolveTrophyColor108(t);
  return 'normal';
}

function profileTrophyRows108(){
 const map=new Map((rows||[]).map(r=>[chartKey(r),r]));
 const eff=typeof effectiveScores==='function'?effectiveScores():(current?.scores||[]);
 for(const r of eff||[]){
  if(!r||r.id==null||r.level_index==null)continue;
  const k=`${r.id}:${r.level_index}`,prev=map.get(k),score=Number.isFinite(r.score)?r.score:(prev?.score??null);
  const fcVal=score===1010000?'alljusticecritical':(['fullcombo','alljustice','alljusticecritical'].includes(r.full_combo)?r.full_combo:(prev?.full_combo||null));
  map.set(k,{...(prev||{}),...r,score,played:true,full_combo:fcVal});
 }
 return [...map.values()];
}
let trophyMarqueeRaf108=0;
function updateTrophyMarquee108(root=document){
 if(typeof document==='undefined'||(!Array.isArray(root)&&!root?.querySelectorAll))return;
 const run=()=>{
  const plates=Array.isArray(root)
   ?root.filter(row=>row.isConnected&&row.classList.contains('lb-fx-visible108')).flatMap(row=>Array.from(row.querySelectorAll('.lb-trophy-tag107')))
   :root.querySelectorAll('.net-title-plate, .lb-fx-visible108 .lb-trophy-tag107');
  if(!plates.length)return;
  const items=[];
  // Pass 1 (Write): clear prior state in one batch
  for(const plate of plates){
   const viewport=plate.querySelector('.net-title-text, .lb-trophy-text108');
   const track=plate.querySelector('.net-title-track108');
   if(!viewport||!track)continue;
   const paused=plate.classList.contains('is-marquee-paused127');
   if(plate.classList.contains('is-scrolling108')){
    plate.classList.remove('is-scrolling108','is-marquee-paused127');
    viewport.style.removeProperty('--trophy-scroll-dist');
    viewport.style.removeProperty('--trophy-scroll-duration');
   }
   const oldPause=plate.querySelector(':scope > .trophy-marquee-pause127');
   if(oldPause)oldPause.remove();
   items.push({plate,viewport,track,paused,viewW:0,trackW:0});
  }
  // Pass 2 (Read): measure all widths in a single layout pass
  for(const it of items){
   it.viewW=it.viewport.clientWidth;
   it.trackW=it.track.scrollWidth;
  }
  // Pass 3 (Write): apply marquee variables only to overflowing pills
  for(const it of items){
   if(it.viewW>0&&it.trackW>it.viewW+1){
    const overflowPx=Math.ceil(it.trackW-it.viewW+12);
    const durationSec=Math.max(4.5,Math.min(14,3.0+overflowPx/22));
    it.viewport.style.setProperty('--trophy-scroll-dist',`-${overflowPx}px`);
    it.viewport.style.setProperty('--trophy-scroll-duration',`${durationSec.toFixed(2)}s`);
    it.plate.classList.add('is-scrolling108');
   }
  }
 };
 if(typeof requestAnimationFrame==='function'){
  if(root===document&&trophyMarqueeRaf108)cancelAnimationFrame(trophyMarqueeRaf108);
  const id=requestAnimationFrame(()=>{if(root===document)trophyMarqueeRaf108=0;run();});
  if(root===document)trophyMarqueeRaf108=id;
 }else run();
}
if(typeof window!=='undefined'){
 let trophyResizeTimer227=0,lastMarqueeWidth227=window.innerWidth||0;
 window.addEventListener('resize',()=>{
  const nextW=window.innerWidth||0;
  // Ignore mobile browser URL-bar height-only resizes while scrolling (prevents marquee rebuild flash & jank)
  if(nextW===lastMarqueeWidth227)return;
  lastMarqueeWidth227=nextW;
  if(trophyResizeTimer227)clearTimeout(trophyResizeTimer227);
  trophyResizeTimer227=setTimeout(()=>{
   trophyResizeTimer227=0;
   updateTrophyMarquee108(document);
  },140);
 },{passive:true});
}
function resolveTitleFx108(t) {
  const explicit = String(t?.fx || t?.titleFx || '').trim().toLowerCase();
  if (['spirit', 'tribute', 'legend', 'holo', 'gold', 'silver'].includes(explicit)) return explicit;
  return typeof versionTrophyTier108 === 'function' ? versionTrophyTier108(t) : '';
}
function wrapVersionTrophyFx108(imgHtml, tier, variant = 'plate', srcUrl = '') {
  const fx = String(tier || '').trim().toLowerCase();
  if (!fx) return imgHtml;
  const maskStyle = srcUrl ? ` style="--ver-mask:url(&quot;${esc(srcUrl)}&quot;)"` : '';
  const fxAttr = ` data-title-fx="${esc(fx)}" data-ver-tier="${esc(fx)}"`;
  const sparks = fx === 'legend'
    ? '<span class="ver-fx-sparks108" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>'
    : fx === 'holo'
      ? '<span class="ver-fx-sparks108" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>'
      : (fx === 'tribute' || fx === 'gold')
        ? '<span class="ver-fx-sparks108" aria-hidden="true"><i></i><i></i><i></i></span>'
        : '';
  const chroma = fx === 'legend' ? `<span class="ver-fx-chroma108" aria-hidden="true"${maskStyle}></span>` : '';
  return `<span class="ver-trophy-fx108 ver-fx-${esc(fx)} ver-fx-${esc(variant)}"${fxAttr}${maskStyle}>` +
    `<span class="ver-fx-aura108" aria-hidden="true"${maskStyle}></span>` +
    chroma +
    `<span class="ver-fx-body108">${imgHtml}<span class="ver-fx-sweep108" aria-hidden="true"${maskStyle}></span></span>` +
    sparks +
    `</span>`;
}
function renderTrophyPlate(t, theoretical) {
  if (theoretical) return '<div class="theory-seal theory-seal-sovereign143" role="img" aria-label="終焉・全譜面理論制覇 OMNIPOTENT 1,010,000"><span class="theory-seal-wings143 is-left" aria-hidden="true">❖</span><span class="theory-seal-core143"><b class="theory-seal-main143">終焉・全譜面理論制覇</b><small class="theory-seal-sub143">OMNIPOTENT 1,010,000 · ALL JUSTICE CRITICAL</small></span><span class="theory-seal-wings143 is-right" aria-hidden="true">❖</span></div>';
  if (!t || !t.name) return '<span class="net-title-plate title-color-normal"><span class="net-title-text"><span class="net-title-track108">未佩戴称号</span></span></span>';
  if (t.kind === 'site_trophy' && t.item) {
    if (typeof window !== 'undefined' && typeof window.renderSiteTrophyHtml === 'function') {
      return window.renderSiteTrophyHtml(t.item, { compact: false });
    }
    if (typeof window !== 'undefined' && !window.__dcSiteTrophyRenderWarm) {
      window.__dcSiteTrophyRenderWarm = 1;
      window.ensureCollectiblesFxCss198?.();
      window.ensureActivityHubChunk198?.().then(() => {
        window.__dcSiteTrophyRenderWarm = 0;
        if (tab === 'profile') renderHome?.();
        if ($('#profileEditor')?.open) window.__dcRefreshTrophyPreview?.();
      }).catch(() => { window.__dcSiteTrophyRenderWarm = 0; });
    }
    const tone = t.item.plateTone || 'rainbow';
    return `<div class="net-title-plate title-color-${esc(tone)}" title="${esc(t.name)}"><span class="net-title-text"><span class="net-title-track108">${esc(t.name)}</span></span></div>`;
  }
  if (t.art || (t.id>0 && (t.color === 'image' || /^(?:Spirit|Tribute|Legend)\s+of\s+/i.test(t.name)))) {
    const srcUrl = t.art ? themeURL(t.art) : '/game-art/trophy/' + Number(t.id);
    const imgHtml = `<img class="trophy-img" src="${srcUrl}" alt="${esc(t.name)}" title="${esc(t.description || t.name)}">`;
    const verTier = resolveTitleFx108(t);
    return wrapVersionTrophyFx108(imgHtml, verTier, 'plate', srcUrl);
  }
  const color = trophyColor(t);
  // Only real ALL JUSTICE (ULTIMA) titles use the dark-red justice plate.
  // Generic ULTIMA-colored titles keep the official champagne/black plate.
  const justiceUlt = trophyGroup109(t)==='aj-ult' && /(?:全正[義义]|ALL[\s_-]*JUSTICE)/i.test(String(t.name||''));
  return `<div class="net-title-plate title-color-${color}${justiceUlt?' title-justice-ult109':''}" title="${esc(t.description || t.name)}"><span class="net-title-text"><span class="net-title-track108"${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(t.name):''}>${esc(t.name)}</span></span></div>`;
}
function renderTrophyStack297(trophies, theoretical, { forPreview = false } = {}) {
  if (theoretical) {
    return `<div class="equipped-trophy top-trophy trophy-stack297 is-count-1" data-trophy-count="1">${renderTrophyPlate(null, true)}</div>`;
  }
  const list = (Array.isArray(trophies) ? trophies : []).filter(item => item && item.name).slice(0, 3);
  if (!list.length) {
    return forPreview ? '<div class="trophy-empty-note297">还没有佩戴称号</div>' : '';
  }
  if (list.length === 1) {
    return forPreview
      ? `<div class="trophy-stack297 is-count-1" data-trophy-count="1">${renderTrophyPlate(list[0], false)}</div>`
      : `<div class="equipped-trophy top-trophy trophy-stack297 is-count-1" data-trophy-count="1">${renderTrophyPlate(list[0], false)}</div>`;
  }
  const inner = list.map((tr, idx) => `<div class="trophy-slot297 ${idx === 0 ? 'is-primary' : 'is-sub'}" data-trophy-slot="${idx}">${renderTrophyPlate(tr, false)}</div>`).join('');
  return forPreview
    ? `<div class="trophy-stack297 is-count-${list.length}" data-trophy-count="${list.length}">${inner}</div>`
    : `<div class="equipped-trophy top-trophy trophy-stack297 is-count-${list.length}" data-trophy-count="${list.length}">${inner}</div>`;
}

function homePrivacyMask(label){
 return `<span class="home-private-mask"><span class="home-private-label">${label}</span><span class="home-private-dots" aria-hidden="true">••••••</span></span>`;
}
function homeSourceBarHTML226(){
 const shortProv=s=>typeof sourceProviderShort226==='function'?sourceProviderShort226(s):(s?.provider==='direct'?'直连':s?.provider==='rinnet'?'RinNET':s?.provider==='shironet'?'ShiroNet':s?.provider==='munet'?'MuNET':s?.provider==='fish'?'水鱼':s?.provider==='lxns'?'落雪':String(s?.provider||'').toUpperCase());
 if(!siteUser){
  return `<div class="home-source-bar226 is-guest226" id="homeSourceBar226"><span class="hsb-label226">演示档案</span><div class="hsb-actions226"><button type="button" class="btn small gold hsb-bind226" id="homeQuickBindBtn226">＋ 绑定我的数据源</button></div></div>`;
 }
 if(!cloudSources.length){
  return `<div class="home-source-bar226 is-guest226" id="homeSourceBar226"><span class="hsb-label226">尚未绑定数据源</span><div class="hsb-actions226"><button type="button" class="btn small gold hsb-bind226" id="homeQuickBindBtn226">＋ 绑定数据源</button></div></div>`;
 }
 const provCounts=new Map();
 for(const s of cloudSources){const p=shortProv(s);provCounts.set(p,(provCounts.get(p)||0)+1);}
 const chips=cloudSources.map(s=>{
  const isAct=String(current?.sourceId)===String(s.id);
  const prov=shortProv(s);
  const nm=String(s.displayName||s.player?.name||'').trim();
  const label=(provCounts.get(prov)||0)>1&&nm?`${prov} · ${nm}`:prov;
  return `<button type="button" class="hsb-chip226${isAct?' is-active':''}" data-home-switch226="${esc(s.id)}" aria-pressed="${isAct}" title="${esc((nm||prov)+' · '+sourceProviderLabel(s)+(isAct?'（当前使用）':'（点击切换）'))}"><span class="hsb-dot226 prov-${esc(s.provider)}" aria-hidden="true"></span><span class="hsb-chip-txt226">${esc(label)}</span>${isAct?'<span class="hsb-chk226" aria-hidden="true">✓</span>':''}</button>`;
 }).join('');
 return `<div class="home-source-bar226" id="homeSourceBar226"><div class="hsb-list226" role="group" aria-label="快捷切换数据源">${chips}</div><div class="hsb-actions226"><button type="button" class="hsb-action-btn226" id="homeQuickManageBtn226" title="切换、绑定或解绑数据源">管理数据源</button></div></div>`;
}
function wireHomeSourceBar226(){
 const bar=$('#homeSourceBar226');
 if(!bar)return;
 const bindB=$('#homeQuickBindBtn226');
 if(bindB)bindB.onclick=()=>show('bindDialog');
 const mgrB=$('#homeQuickManageBtn226');
 if(mgrB)mgrB.onclick=()=>{renderAccountCenter();show('siteAccountDialog');};
 bar.querySelectorAll('[data-home-switch226]').forEach(btn=>{
  btn.onclick=async()=>{
   const sid=btn.dataset.homeSwitch226;
   if(!sid||String(current?.sourceId)===String(sid))return;
   btn.disabled=true;
   try{
    const meta=cloudSources.find(x=>String(x.id)===String(sid));
    if(typeof window!=='undefined'&&typeof window.syncPureCnForActivatedSource105==='function')window.syncPureCnForActivatedSource105(meta);
    if(!await loadCloud(sid)){btn.disabled=false;return;}
    const prov=typeof sourceProviderShort226==='function'?sourceProviderShort226(meta):'数据源';
    toast(`已切换至 ${prov}${meta?.player?.name?' · '+meta.player.name:''}`);
   }catch(err){toast(err?.message||'切换数据源失败');btn.disabled=false;}
  };
 });
}
function renderHome(){if(!current)return;if(current.loadFailed){const {label,title,advice,detail,retry}=current.loadFailed;$('#profilePage').innerHTML=`<article class="account-empty" role="alert"><h2>${esc(siteUser.display_name)}</h2><p><b>「${esc(label)}」的成绩没有打开：${esc(title)}</b></p><p>${esc(advice)}</p>${detail?`<p class="note">${esc(detail)}</p>`:''}<div class="account-empty-actions"><button class="btn gold" id="retrySourceBtn" type="button">重试</button><button class="btn" id="manageSourceBtn" type="button">管理数据源</button></div></article>`;$('#retrySourceBtn').onclick=async e=>{e.target.disabled=true;e.target.textContent='正在读取…';await retry();};$('#manageSourceBtn').onclick=()=>{renderAccountCenter();show('siteAccountDialog');};return;}if(current.empty){$('#profilePage').innerHTML=`<article class="account-empty"><h2>${esc(siteUser.display_name)}</h2><p>已登录，尚未绑定玩家数据源。</p><p>绑定落雪、水鱼，或用直连同步一次，就能看到自己的 Rating、OP 和版本进度。</p><div class="account-empty-actions"><button class="btn gold" id="emptyBind" type="button">＋ 绑定数据源</button><button class="btn" id="emptyToolbox" type="button">工具箱</button></div></article>`;$('#emptyBind').onclick=()=>show('bindDialog');$('#emptyToolbox').onclick=()=>{if(typeof openToolboxDialog==='function')openToolboxDialog(false);};return;}const p=current.player,pref=preferences(),metrics=profileScopedMetrics(),localOP=metrics?.op,recalculated=metrics?.rating,t=selectedTrophy109(trophyData,pref,p),theoretical=isTheoreticalDemo(current);
 const isPreview197=Boolean(current.previewOnly);
 const rawFriendCode=p.friend_code||'';
 const isHidden=pref.hideFriendCode!==false;
 const friendCodeDisplay=theoretical?'全谱面 1,010,000':isPreview197?'免注册只读预览':demo?'演示玩家':(isHidden?homePrivacyMask('好友码'):esc(rawFriendCode||'未提供'));
 const levelBadge=theoretical?'':playerLevelMarkup(p);
 const selectedCharacterLevel224=(acct,pr)=>{
  const list=Array.isArray(acct?.characters)?acct.characters:[];
  const avId=pr?.avatar||'';
  if(list.length&&avId){
   const avObj=(typeof AVATARS!=='undefined'&&Array.isArray(AVATARS)?AVATARS:[]).find(a=>a.id===avId)||null;
   const gid=Number.isInteger(avObj?.gameId)?avObj.gameId:(/^(?:character|mascot)-(\d+)$/.test(avId)?Number(avId.split('-')[1]):null);
   const normN=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[\s\u3000・･\-/／]+/g,'');
   const hit=list.find(c=>(gid!=null&&Number(c.id)===gid)||(avObj?.name&&c.name&&normN(c.name)===normN(avObj.name)));
   if(hit&&Number.isInteger(Number(hit.level))&&Number(hit.level)>=1)return {level:Number(hit.level),label:'当前角色'};
  }
  const eq=equippedCharacterLevel(acct?.player);
  return eq===null?null:{level:eq,label:'装备角色'};
 };
 const charRankInfo224=!theoretical&&pref.showCharacterLevel===true?selectedCharacterLevel224(current,pref):null;
 const characterLevel=charRankInfo224?charRankInfo224.level:null;
 const profileCharacterLevel=charRankInfo224===null?'':`<small class="home-character-rank">${charRankInfo224.label} <b>RANK ${charRankInfo224.level}</b></small>`;
 const hideLevel=leaderboardPreferences(siteUser?.preferences).hideLevel;
 const levelAction=hidden=>hidden?'显示等级':'隐藏等级';
 const levelValue=hidden=>hidden?homePrivacyMask('等级'):levelBadge;
 const profileLevel=theoretical?'<div class="theory-level">ALL JUSTICE CRITICAL</div>':
  siteUser&&!demo&&levelBadge?`<div class="home-level-row"><span id="homeLevelValue">${levelValue(hideLevel)}</span><button type="button" class="btn-code-toggle" id="toggleLevelBtn" aria-label="${levelAction(hideLevel)}" title="${levelAction(hideLevel)}" aria-controls="homeLevelValue" data-revealed="${!hideLevel}">${PROFILE_VISIBILITY_ICON}</button></div>`:
  hideLevel?'':levelBadge;
 const activeClassEmblem120=theoretical?{base:6,medal:6}:(typeof playerClassEmblem120==='function'?playerClassEmblem120(p,pref):{base:0,medal:0});
 const profileClassEmblemHTML120=typeof classEmblemMarkup120==='function'?classEmblemMarkup120(activeClassEmblem120,'home-class-emblem120'):'';
 const profileClassEmblem120=profileClassEmblemHTML120?`<button type="button" class="home-class-emblem-btn120" id="homeClassEmblemBtn120" title="查看段位进度" aria-label="查看段位进度">${profileClassEmblemHTML120}</button>`:'';
 const profileLevelCluster120=profileLevel?`<div class="home-level-cluster120">${profileLevel}</div>`:'';
 const homeGapMarkup=nextOPGapMarkup(localOP?.op,localOP?.max);
 const quickTarget=typeof preferredQuickSyncSource==='function'?preferredQuickSyncSource():null;
 const useDirectReimport=current.meta?.provider==='DeepChuni 直连'&&quickTarget?.mode!=='priority';
 const useFileReimport=['CSV 导入','JSON 导入'].includes(current.meta?.provider)&&quickTarget?.mode!=='priority';
 const homeSyncLabel=syncBusy?'同步中…':useDirectReimport?'同步成绩':useFileReimport?'重新导入':quickTarget?'同步成绩':current.sourceId?'同步成绩':siteUser?'绑定数据源':'登录并绑定';
 const quickSource=quickTarget?.source;
 const syncTitle=quickSource?'同步成绩将优先更新：'+sourceProviderLabel(quickSource)+' · '+(quickSource.player?.name||quickSource.friend_code):'';
 const quickPriorityChip=quickTarget?.mode==='priority'?`<span class="quick-sync-priority-chip" title="${esc(syncTitle)}"><span class="quick-sync-priority-label">优先源：</span><span class="quick-sync-priority-provider">${esc(sourceProviderLabel(quickSource).split(' · ')[0])}</span><span class="quick-sync-priority-account"> · ${esc(quickSource.player?.name||quickSource.friend_code)}</span></span>`:'';
 const homeReadStatus95=syncMessage||(['CSV 导入','JSON 导入'].includes(current.meta?.provider)?csvImportStatus(current.scores,current.meta?.provider==='JSON 导入'?'JSON 成绩':'CSV 成绩'):!demo?'上次读取 '+safeDate(current.meta?.readAt||new Date(current.time).toISOString()):'演示数据按统一公式计算');
 const ratingCount=recalculated?`B30 ${recalculated.oldCount}/30${recalculated.legacy?'':` · N20 ${recalculated.newCount}/20`}`:'';
 const newRatingScope=recalculated&&!recalculated.legacy?ratingScope(libraryRegion,constantVersion).newLabel:'';
 const ratingContext=(recalculated?.legacy?' · 缺少旧版 R10，仅供参考':newRatingScope?`（${newRatingScope}）`:'')+
  (recalculated&&localOP?.unknownConstants?` · ${localOP.unknownConstants} 张谱面缺少定数，未计入 OP`:'');
 const homeActions=`<div class="profile-actions">
  <button class="btn${demo?' demo-quiet-action':''}" id="editProfile">编辑资料卡</button>
  <button class="btn${siteUser?'':' gold'}" id="homeSync" ${syncBusy?'disabled':''} title="${esc(syncTitle)}">${homeSyncLabel}</button>
  <p class="sync-status profile-rating-count95" title="${esc(ratingCount+ratingContext)}">${esc(ratingCount)}${ratingContext?`<span class="profile-rating-context">${esc(ratingContext)}</span>`:''}</p>
  <div class="profile-read-line95${syncMessage?' is-message':''}">${quickPriorityChip}<p class="sync-status profile-read-time95" role="status" title="${esc(homeReadStatus95)}">${esc(homeReadStatus95)}</p></div>
 </div>`;
 const ratingScopeInfo198=ratingScope(libraryRegion,constantVersion);
 const isPlScope198=typeof isParadiseLostRating120==='function'&&isParadiseLostRating120(constantVersion);
 const ratingPopHtml198=`<div id="ratingRulePopover198" class="rule-popover198" popover="auto" role="dialog" aria-label="Rating 怎么算">
  <div class="rule-pop-head198">
   <strong>Rating 怎么算</strong>
   <button type="button" class="textbtn rule-pop-close198" data-close-pop198="ratingRulePopover198" aria-label="关闭说明">关闭</button>
  </div>
  <p class="rule-pop-lead198">${isPlScope198
   ?'按 <b>PARADISE LOST</b> 的旧规则：单曲到 <b>SSS (1,007,500)</b> 封顶，为 <b>定数 + 2.00</b>，取最高 30 首的平均（缺少旧版 R10，仅供参考）。'
   :`<b>旧曲最高 30 张</b>（B30，已有 ${recalculated?recalculated.oldCount:0} 张）和 <b>新曲最高 20 张</b>（N20，已有 ${recalculated?recalculated.newCount:0} 张）的平均。每张先舍去 0.01 以下的部分。${ratingScopeInfo198.newLabel?'新曲指 <b>'+esc(ratingScopeInfo198.newLabel)+'</b>。':''}`}</p>
  <ul class="rule-pop-list198">
   <li><span>S (975,000)</span><b>定数 + 0.00</b></li>
   <li><span>SS (1,000,000)</span><b>定数 + 1.00</b></li>
   <li><span>SS+ (1,005,000)</span><b>定数 + 1.50</b></li>
   <li><span>SSS (1,007,500)</span><b>定数 + 2.00</b></li>
   <li><span>SSS+ (1,009,000)</span><b>${isPlScope198?'定数 + 2.00（已封顶）':'定数 + 2.15（封顶）'}</b></li>
  </ul>
  <details class="rule-pop-details198">
   <summary>为什么与落雪 / 水鱼网页偶有 0.01 差异？</summary>
   <p>常见原因：① 选用的版本定数表不同（如国服 2027 与日服 MATE）；② 本站已同步你录入的手动补分；③ 新曲池按曲目所属版本划分，老曲新增 ULTIMA 仍归属旧曲池。</p>
  </details>
 </div>`;
 const opPopHtml198=`<div id="opRulePopover198" class="rule-popover198" popover="auto" role="dialog" aria-label="玩家 OP 怎么算">
  <div class="rule-pop-head198">
   <strong>玩家 OP 怎么算</strong>
   <button type="button" class="textbtn rule-pop-close198" data-close-pop198="opRulePopover198" aria-label="关闭说明">关闭</button>
  </div>
  <p class="rule-pop-lead198">每首歌只取 BAS–ULT 里 <b>OP 最高的一张谱面</b>，加起来和全部歌的理论 OP 相比（不含 WORLD'S END）。在「未解禁谱面」里勾选的歌不计入。下方「显示超越之力」是落雪或 CHUNITHM-NET 给出的数值，排行榜优先用它。</p>
  <ul class="rule-pop-list198">
   <li><span>当前计入曲目</span><b>${localOP?localOP.opSongs.toLocaleString():'—'} 首</b></li>
   <li><span>缺定数未计入</span><b>${localOP?localOP.unknownConstants:0} 谱面</b></li>
   <li><span>连击额外加分</span><b>FC +0.5 · AJ +1.0 · 理论 +1.25</b></li>
  </ul>
  <details class="rule-pop-details198">
   <summary>单曲 OP 精确换算与分类 OP 区别</summary>
   <p>S (975,000) 起按「定数 × 5 + 分数段插值 + 连击加分」计算，单曲按 0.005 向下取整后累加，百分比只显示两位小数，不进位。「分类 OP」切到「全谱面 OP」时，每张谱面都单独计入。</p>
  </details>
 </div>`;
 // v267: synced state (NET / LXNS / Private Card values as-is) shown under the site-computed 玩家 OP.
 const syncedProvider267=(current?.provider==='lxns'||/落雪|LXNS/i.test(String(current?.meta?.provider||'')))?'lxns':(current?.provider==='direct'||current?.meta?.provider==='DeepChuni 直连')?'direct':(current?.provider==='rinnet'||current?.meta?.authMethod==='rinnet')?'rinnet':(current?.provider==='shironet'||current?.meta?.authMethod==='shironet')?'shironet':(current?.provider==='munet'||current?.meta?.authMethod==='munet')?'munet':(current?.provider==='json'||current?.meta?.provider==='JSON 导入')?'json':null;
 const synced267=syncedProvider267&&!theoretical&&typeof syncedPlayerStats==='function'?syncedPlayerStats(syncedProvider267,current?.player):null;
 const syncedOpHTML267=synced267&&synced267.op!=null?`<span class="player-op-value net-op272" title="${syncedProvider267==='lxns'?'落雪':syncedProvider267==='rinnet'?'RinNET':syncedProvider267==='shironet'?'ShiroNet':syncedProvider267==='munet'?'MuNET':syncedProvider267==='json'?'导出存档':'NET'} 同步：游戏内游玩后才会更新${synced267.at?' · 最终游玩 '+esc(synced267.at):''}"><span class="op-label198">显示超越之力<span class="op-colon198">：</span></span><b>${opFixed(synced267.op)}${synced267.opPct!=null?` (${opFixed(synced267.opPct)}%)`:''}</b></span>`:'';
 const devEq=!demo&&!isPreview197&&!theoretical&&typeof activityEconomyOn==='function'&&activityEconomyOn()?session79?.devEconomy?.equipped:null;
 if(devEq&&Object.values(devEq).some(Boolean)){
  window.ensureCollectiblesFxCss198?.();
  if(!window.renderSiteTrophyHtml&&!window.__dcHomeEqWarm){window.__dcHomeEqWarm=1;window.ensureActivityHubChunk198?.().then(()=>{if(tab==='profile')renderHome();}).catch(()=>{window.__dcHomeEqWarm=0;});}
 }
 const combinedHomeTrophies=theoretical?[]:(typeof resolveCombinedTrophySlots==='function'?resolveCombinedTrophySlots(trophyData,pref,p,devEq).filter(x=>x&&x.name):(typeof selectedTrophies297==='function'?selectedTrophies297(trophyData,pref,p):(t?[t]:[])));
 const homeTrophyMarkup297=renderTrophyStack297(combinedHomeTrophies,theoretical);
 const homeAvInner=`<span class="avatar-clip138"><img class="avatar-head138" src="${esc(devEq?.avatar?.assetUrl||avatarHeadURL(pref))}" alt="玩家头像"></span>`;
 const homeAvMarkup=devEq?.avatar_frame&&window.renderAvatarFrameHtml?window.renderAvatarFrameHtml(homeAvInner,devEq.avatar_frame,{size:'lg'}):homeAvInner;
 const homeBadgeMarkup=devEq?.profile_badge&&window.renderProfileBadgeHtml?window.renderProfileBadgeHtml(devEq.profile_badge):'';
 const devTeamInfo=!demo&&!isPreview197&&!theoretical&&typeof isDevSite==='function'&&isDevSite()?session79?.devTeam:null;
 const homeTeamPlateMarkup=devTeamInfo?(()=>{
  const emId=/^(?:rainbow|gold|silver|purple|red|yellow|green|normal)$/.test(String(devTeamInfo.emblem?.id||''))?devTeamInfo.emblem.id:'normal';
  const accent=/^#[0-9a-f]{6}$/i.test(String(devTeamInfo.themeColor||''))?devTeamInfo.themeColor:'#0ea5e9';
  const rankBadge=devTeamInfo.rank?`<span class="htp-rank">#${Number(devTeamInfo.rank)}</span>`:'';
  const ckBadge=devTeamInfo.checkedInToday
   ?'<span class="htp-ck is-done" title="今日已完成小队打卡">已打卡</span>'
   :'<span class="htp-ck is-todo" title="点击前往小队打卡">打卡</span>';
  return `<button type="button" class="home-team-plate is-emblem-${emId}" id="homeTeamPlate" style="--tm-accent:${accent}" aria-label="进入所属小队 ${esc(devTeamInfo.name)}" title="所属 Team · ${esc(devTeamInfo.name)}（${esc(devTeamInfo.emblem?.label||'灰')}徽章 · 点击进入 Team 主页）"><span class="htp-emblem" aria-hidden="true"><svg viewBox="0 0 20 20" width="14" height="14" fill="none"><path d="M10 1.8 17.2 5.2v5.1c0 4.2-3 7.2-7.2 8.2-4.2-1-7.2-4-7.2-8.2V5.2L10 1.8Z" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M10 5.4 13.4 9.8 10 14.2 6.6 9.8 10 5.4Z" fill="currentColor"/></svg></span><span class="htp-tag">${esc(devTeamInfo.tag)}</span><strong class="htp-name">${esc(devTeamInfo.name)}</strong><span class="htp-right">${rankBadge}${ckBadge}<span class="htp-arrow" aria-hidden="true">→</span></span></button>`;
 })():'';
 const homePenguinMarkup297=(siteUser&&!demo&&!isPreview197&&!theoretical&&pref.showHomePenguin!==false&&typeof window!=='undefined'&&typeof window.buildPenguinStageHtml244==='function')
  ?`<section class="home-penguin-card297" id="homeVirtualAvatar297" aria-label="我的企鹅"><div class="home-penguin-head297"><h3>我的企鹅</h3><span class="home-penguin-jump-hint297">企鹅装扮 →</span></div><button type="button" class="home-penguin-stage-btn297" id="homePenguinJumpBtn297" aria-label="点击前往收藏品进度 - 我的角色 - 我的企鹅"><div class="home-penguin-stage-shell297"><div class="pg244-stage home-penguin-stage297">${typeof window.buildHomePenguinStageHtml244==='function'?window.buildHomePenguinStageHtml244():window.buildPenguinStageHtml244()}</div></div></button></section>`
  :'';
 $('#profilePage').innerHTML=`${homeSourceBarHTML226()}<article class="player-home compact-profile possession-${pref.board}${theoretical?' theoretical-profile':''}${!theoretical&&!combinedHomeTrophies.length?' has-no-trophy297':''}">${theoretical?theoryStormMarkup():'<span class="board-orbital-rim144" aria-hidden="true"></span>'}<div class="profile-top"><span>${theoretical?'全理论值演示':isPreview197?'免注册 B50 预览':demo?'演示档案':'CHUNITHM'}</span><span>${BOARD_LABELS[pref.board]}</span></div>${homeTeamPlateMarkup}${homeTrophyMarkup297}<div class="compact-player"><button class="avatar-edit" id="editAvatar" aria-label="编辑头像">${homeAvMarkup}</button><div class="compact-name"><div class="compact-name-line"><h2>${esc(profilePlayerName())}</h2>${homeBadgeMarkup}</div><div class="friend-code ${isHidden?'is-hidden':''}" id="homeFriendCodeBox"><span id="homeFriendCodeText">${friendCodeDisplay}</span>${!theoretical&&!demo&&!isPreview197&&rawFriendCode?`<button type="button" class="btn-code-toggle" id="toggleFriendCodeBtn" aria-controls="homeFriendCodeText" title="${isHidden?'点击临时查看好友码':'点击隐藏好友码'}" aria-label="切换好友码显隐">${PROFILE_VISIBILITY_ICON}</button>`:''}</div>${profileLevelCluster120}${profileCharacterLevel}</div><div class="profile-rating" role="group" aria-label="Rating">${ratingMarkup(recalculated?.value??null,true)}<button type="button" class="rule-help-btn198 is-rating" id="ratingRuleBtn198" popovertarget="ratingRulePopover198" aria-label="Rating 怎么算" title="查看 Rating 计算口径">?</button>${profileClassEmblem120}</div></div><div class="profile-bottom"><div class="compact-op"><span class="op-lines272"><span class="player-op-value"><span class="op-label198">玩家 OP<button type="button" class="rule-help-btn198 is-inline" id="opRuleBtn198" popovertarget="opRulePopover198" aria-label="玩家 OP 怎么算" title="查看玩家 OP 计算口径">?</button><span class="op-colon198">：</span></span><b>${opFixed(localOP?.op)} / ${opFixed(localOP?.max)}</b></span>${syncedOpHTML267}</span><strong>${localOP?`${localOP.missing?'≥ ':''}${localOP.max?opFixed(localOP.pct):'—'}<small>%</small>`:'—'}</strong></div><div class="profile-op-next">${homeGapMarkup}</div>${homeActions}</div></article>${homePenguinMarkup297}${ratingPopHtml198}${opPopHtml198}`;
 if($('#homeTeamPlate'))$('#homeTeamPlate').onclick=()=>window.openTeamPage?.('my');
 wireHomeSourceBar226();
 const jumpMyPenguin297=()=>{
  if(typeof window!=='undefined'&&window.DeepChuni107?.setMyCharaSubMode)window.DeepChuni107.setMyCharaSubMode('penguin');
  if(typeof window!=='undefined'&&typeof window.openVersionMyCharacters137==='function')window.openVersionMyCharacters137();
  else{versionSubTab120='characters';goto('versions');}
 };
 if($('#homePenguinJumpBtn297'))$('#homePenguinJumpBtn297').onclick=jumpMyPenguin297;
 // Penguin parts come from R2; when the bucket lacks them the server returns a 1×1 placeholder, so show the built-in penguin instead of an empty stage.
 const homePenguinSkin=$('#homeVirtualAvatar297 .pg244-skin img');
 if(homePenguinSkin){const fallbackIfBlank=()=>{const stage=$('#homeVirtualAvatar297 .home-penguin-stage297');if(stage&&homePenguinSkin.naturalWidth<=1)stage.innerHTML='<img class="home-penguin-fallback" src="/asset/penguin" alt="">';else if(homePenguinSkin.naturalWidth>1)window.warmHomePenguinCache389?.();};if(homePenguinSkin.complete)fallbackIfBlank();else homePenguinSkin.addEventListener('load',fallbackIfBlank,{once:true});}
 if($('#homeVirtualAvatar297 .home-penguin-head297'))$('#homeVirtualAvatar297 .home-penguin-head297').onclick=jumpMyPenguin297;
 mountProfileEnhancements198($('#profilePage'),isPreview197,theoretical);
 mountOnboardingAndPreview197($('#profilePage'),isPreview197);
 const shownRating=recalculated?.value??null;
 const shownRt120=ratingTier(shownRating);
 $('#playerRating').textContent=shownRating==null?'—':fixed(shownRating);$('#playerRating').className='rating-tone rating-'+shownRt120.id+(shownRt120.legacyPL?' rating-pl':'');$('#playerRatingTier').textContent=shownRating==null?'未提供':'【'+ratingLabel(shownRating)+'】';
 $('#editProfile').onclick=$('#editAvatar').onclick=profileEditor;
 if($('#homeClassEmblemBtn120'))$('#homeClassEmblemBtn120').onclick=()=>{if(typeof window.openVersionCourseProgress120==='function')window.openVersionCourseProgress120();};
 const nextBox=$('#profilePage .profile-op-next');
 if(nextBox&&localOP?.max>0&&typeof bindTargetOPInlineEditor107==='function'){
  bindTargetOPInlineEditor107(nextBox,localOP.op,localOP.max,'profile');
 }
 $('#homeSync').onclick=()=>{
  if(typeof isCurrentDirectSource237==='function'&&isCurrentDirectSource237())return openDirectSyncGuide237();
  const target=typeof preferredQuickSyncSource==='function'?preferredQuickSyncSource():null;
  if(['CSV 导入','JSON 导入','DeepChuni 直连'].includes(current.meta?.provider)&&target?.mode!=='priority')return show('bindDialog');
  if(target)return syncCloud(target.id);
  return current.sourceId&&!['CSV 导入','JSON 导入'].includes(current.meta?.provider)?syncCloud(current.sourceId):show('bindDialog');
 };
 const codeButton=$('#toggleFriendCodeBtn');
 if(codeButton){
  const info=$('#homeFriendCodeText'),box=$('#homeFriendCodeBox');
  let revealed=!isHidden;
  const syncCodeButton=()=>{
   const label=revealed?'隐藏好友码':'显示好友码';
   codeButton.title=label;
   codeButton.setAttribute('aria-label',label);
   codeButton.setAttribute('aria-pressed',String(revealed));
   codeButton.dataset.revealed=String(revealed);
  };
  syncCodeButton();
  codeButton.onclick=()=>{
   revealed=!revealed;
   if(revealed)info.textContent=String(rawFriendCode);
   else info.innerHTML=homePrivacyMask('好友码');
   info.title=revealed?String(rawFriendCode):'好友码已隐藏';
   box.classList.toggle('is-hidden',!revealed);
   syncCodeButton();
  };
 }
 const levelButton=$('#toggleLevelBtn');
 if(levelButton){
  levelButton.onclick=async()=>{
   levelButton.disabled=true;
   try{
    await window.DeepChuni107.saveLeaderboardSettings({hideLevel:levelButton.dataset.revealed==='true'});
    const hidden=leaderboardPreferences(siteUser.preferences).hideLevel;
    if(levelButton.isConnected){
     $('#homeLevelValue').innerHTML=levelValue(hidden);
     levelButton.dataset.revealed=String(!hidden);
     levelButton.title=levelAction(hidden);
     levelButton.setAttribute('aria-label',levelButton.title);
    }else if(tab==='profile')renderHome();
    toast(hidden?'已隐藏等级':'已显示等级');
   }catch(error){toast(error.message);}
   finally{levelButton.disabled=false;}
  };
 }
 updateTrophyMarquee108($('#profilePage'));
 if(typeof frameAvatarHead138==='function')$('#profilePage')?.querySelectorAll?.('.avatar-head138')?.forEach(frameAvatarHead138);
}

let upstreamFallbackState198=null;
function loadStoredSyncDiff198(accountKey){
 const k=String(accountKey||current?.key||'');
 if(window.__latestSyncDiff198&&(!k||window.__latestSyncDiff198.accountKey===k))return window.__latestSyncDiff198;
 if(!k)return null;
 const saved=read('chuni-sync-diff198:'+k,null);
 if(saved&&typeof saved==='object')return saved;
 return null;
}
function captureSyncDiff198(prevTarget,nextAccount,sourceId){
 try{
  if(!nextAccount||!Array.isArray(nextAccount.scores))return null;
  const cat=(queryCatalog?.meta?.queryKey===libraryRegion+':'+constantVersion)?queryCatalog:(baseCatalog||catalog);
  if(!cat)return null;
  const chartList=chartsForCatalog(cat);
  const pref=preferences();
  const ver=cat?.meta?.version;
  const beforeRows=prevTarget?rowsForCharts(chartList,effectiveScores(prevTarget.scores||[]),pref,ver):[];
  const afterRows=rowsForCharts(chartList,effectiveScores(nextAccount.scores||[]),pref,ver);
  const scope=ratingScope(libraryRegion,constantVersion);
  const beforeRt=prevTarget?profileRating(beforeRows,scope.version,scope.newVersions):null;
  const afterRt=profileRating(afterRows,scope.version,scope.newVersions);
  const beforeOp=prevTarget?calculateOP(beforeRows,true):null;
  const afterOp=calculateOP(afterRows,true);
  const beforeMap=new Map(beforeRows.map(r=>[chartKey(r),r]));
  const lampRank=fc=>fc==='alljusticecritical'?3:fc==='alljustice'?2:fc==='fullcombo'?1:0;
  const items=[];
  let pbCount=0,newPlayCount=0,newFC=0,newAJ=0,newAJC=0;
  for(const after of afterRows){
   if(!after.played||!Number.isInteger(after.score))continue;
   const before=beforeMap.get(chartKey(after));
   const hadScore=Boolean(before&&before.played&&Number.isInteger(before.score));
   const oldScore=hadScore?before.score:null;
   const scoreUp=!hadScore||after.score>oldScore;
   const oldL=lampRank(before?.full_combo||''),newL=lampRank(after.full_combo||'');
   const lampUp=newL>oldL;
   if(!scoreUp&&!lampUp)continue;
   if(scoreUp){pbCount++;if(!hadScore)newPlayCount++;}
   if(lampUp){
    if(newL===3)newAJC++;
    else if(newL===2)newAJ++;
    else if(newL===1)newFC++;
   }
   const oldRating=hadScore&&Number.isFinite(before?.rating)?before.rating:0;
   const newRating=Number.isFinite(after.rating)?after.rating:0;
   const oldOp=hadScore&&Number.isFinite(before?.op)?before.op:0;
   const newOp=Number.isFinite(after.op)?after.op:0;
   items.push({
    id:after.id,title:after.title,level_index:after.level_index,level:after.level||'',
    constant:Number.isFinite(after.constant)?after.constant:null,
    oldScore,newScore:after.score,scoreDelta:hadScore?after.score-oldScore:after.score,
    oldLamp:before?.full_combo||'',newLamp:after.full_combo||'',
    oldRating,newRating,ratingDelta:Math.max(0,newRating-oldRating),
    oldOp,newOp,opDelta:Math.max(0,newOp-oldOp),
    isNewPlay:!hadScore,lampUp
   });
  }
  items.sort((a,b)=>(b.ratingDelta-a.ratingDelta)||(b.opDelta-a.opDelta)||(b.scoreDelta-a.scoreDelta)||((b.constant||0)-(a.constant||0)));
  const mvpItem=items.slice().sort((a,b)=>(Number(b.newRating)||0)-(Number(a.newRating)||0)||(Number(b.constant)||0)-(Number(a.constant)||0)||(Number(b.newScore)||0)-(Number(a.newScore)||0))[0]||null;
  const diff={
   version:1,
   accountKey:nextAccount.key||('cloud-'+sourceId),
   sourceId:String(sourceId||''),
   provider:nextAccount.meta?.provider||'云端同步',
   playerName:nextAccount.player?.name||profilePlayerName(),
   region:libraryRegion,
   constantVersion:Number(constantVersion)||24527,
   capturedAt:Date.now(),
   prevReadAt:prevTarget?.meta?.readAt||null,
   readAt:nextAccount.meta?.readAt||new Date().toISOString(),
   beforeRating:beforeRt?.value??null,
   afterRating:afterRt?.value??null,
   ratingDelta:(beforeRt?.value!=null&&afterRt?.value!=null)?(afterRt.value-beforeRt.value):0,
   beforeOp:beforeOp?.op??null,
   afterOp:afterOp?.op??null,
   opMax:afterOp?.max??null,
   opDelta:(beforeOp?.op!=null&&afterOp?.op!=null)?(afterOp.op-beforeOp.op):0,
   pbCount,newPlayCount,
   lampCounts:{fc:newFC,aj:newAJ,ajc:newAJC},
   autoUnlocked:(nextAccount.autoUnlockedSongs?.length||0)+(nextAccount.autoUnlockedCharts?.length||0),
   mvp:mvpItem,
   items:items.slice(0,30)
  };
  window.__latestSyncDiff198=diff;
  try{localStorage.setItem('chuni-sync-diff198:'+diff.accountKey,JSON.stringify(diff));}catch{}
  return diff;
 }catch{return null;}
}
if(typeof window==="object")window.getLatestSyncDiff198=loadStoredSyncDiff198;

function bindRulePopovers198(profilePage){
 if(!profilePage)return;
 const supportsPopover=typeof HTMLElement!=='undefined'&&Object.hasOwn(HTMLElement.prototype,'popover');
 profilePage.querySelectorAll('[data-close-pop198]').forEach(btn=>{
  btn.onclick=()=>{
   const pop=document.getElementById(btn.dataset.closePop198||'');
   if(!pop)return;
   if(supportsPopover&&typeof pop.hidePopover==='function'){try{pop.hidePopover();}catch{}}
   else pop.classList.remove(':popover-open');
  };
 });
 if(!supportsPopover){
  profilePage.querySelectorAll('[popovertarget]').forEach(btn=>{
   btn.onclick=e=>{
    e.stopPropagation();
    const target=document.getElementById(btn.getAttribute('popovertarget')||'');
    if(!target)return;
    const opening=!target.classList.contains(':popover-open');
    profilePage.querySelectorAll('.rule-popover198').forEach(p=>p.classList.remove(':popover-open'));
    if(opening)target.classList.add(':popover-open');
   };
  });
 }
}

function mountProfileEnhancements198(profilePage,isPreview,theoretical){
 if(!profilePage)return;
 bindRulePopovers198(profilePage);
 // 1. Non-blocking upstream degraded fallback notice banner (LXNS / Diving-Fish error -> read-only cache)
 if(upstreamFallbackState198){
  const st=upstreamFallbackState198;
  const banner=document.createElement('section');
  banner.id='upstreamDegradedBanner198';
  banner.className='upstream198-banner';
  banner.setAttribute('role','status');
  banner.setAttribute('aria-live','polite');
  banner.innerHTML=`
   <div class="upstream198-copy">
    <span class="upstream198-tag">显示上次成绩</span>
    <b>${esc(st.provider)}这次没有同步成功，下面是上次的成绩</b>
    <small>${esc(st.message)}</small>
   </div>
   <div class="upstream198-actions">
    ${st.needReauth
     ?'<button type="button" class="btn gold small" id="upstreamReauthBtn198">前往重新授权</button>'
     :'<button type="button" class="btn gold small" id="upstreamRetryBtn198">重试同步</button>'}
    <button type="button" class="btn small" id="upstreamDismissBtn198" aria-label="收起提示">收起</button>
   </div>`;
  profilePage.prepend(banner);
  banner.querySelector('#upstreamRetryBtn198')?.addEventListener('click',()=>{if(st.sourceId)syncCloud(st.sourceId);});
  banner.querySelector('#upstreamReauthBtn198')?.addEventListener('click',()=>{if(typeof renderAccountCenter==='function')renderAccountCenter();show('siteAccountDialog');});
  banner.querySelector('#upstreamDismissBtn198')?.addEventListener('click',()=>{upstreamFallbackState198=null;banner.remove();});
 }
}

let onboardingProvider197='fish';
function openCnUploadGuideDialog197(){
 let dlg=document.getElementById('cnUploadGuideDialog197');
 if(!dlg){
  dlg=document.createElement('dialog');
  dlg.id='cnUploadGuideDialog197';
  dlg.className='onboard197-dialog';
  dlg.setAttribute('aria-labelledby','cnUploadGuideTitle197');
  dlg.innerHTML=`
   <form method="dialog" class="dialoghead">
    <h2 id="cnUploadGuideTitle197">国服首次传分说明</h2>
    <button type="submit" class="textbtn" value="close" aria-label="关闭指引">关闭</button>
   </form>
   <p class="onboard197-dialog-lead">第一次查中二节奏国服成绩，需要先在落雪或水鱼完成一次传分，之后可同步到本站。登录本站后也可在「绑定数据源」中使用 DeepChuni 微信直连，无需第三方查分器。</p>
   <ol class="onboard197-steps">
    <li>
     <b>第 1 步 · 注册国服查分器</b>
     <p>选择 <b>落雪查分器</b>（<code>maimai.lxns.net</code>，支持完整全曲成绩与角色信息）或 <b>水鱼查分器</b>（<code>diving-fish.com</code>），注册并登录账号。</p>
    </li>
    <li>
     <b>第 2 步 · 微信端同步一次机厅成绩</b>
     <p>在查分器教程页开启本地代理或使用小程序/传分脚本，在微信「舞萌｜中二」公众号内进入中二节奏成绩页，等待自动上传完成。</p>
    </li>
    <li>
     <b>第 3 步 · 回到 DeepChuni 查看 B50 与全曲 OP</b>
     <p>传分后，可在主页「预览 B50」输入水鱼用户名或落雪好友码试看；登录本站并授权落雪或水鱼后，可保存成长曲线并使用 QQ 机器人查分。</p>
    </li>
   </ol>
   <div class="onboard197-dialog-actions">
    <button type="button" class="btn gold" id="guideGoLogin197">前往登录 / 一键授权</button>
    <button type="button" class="btn" id="guideGoPreview197">我已传分，预览 B50</button>
   </div>`;
  dlg.addEventListener('close',()=>{dlg.returnValue='';});
  dlg.querySelector('#guideGoLogin197')?.addEventListener('click',()=>{
   if(typeof renderAccountCenter==='function')renderAccountCenter();
   show('siteAccountDialog');
  });
  dlg.querySelector('#guideGoPreview197')?.addEventListener('click',()=>{
   dlg.close('preview');
   try{localStorage.removeItem('chuni-onboard197-dismissed');}catch{}
   if(tab==='profile')renderHome();
   setTimeout(()=>document.getElementById('previewQuery197')?.focus(),40);
  });
  document.body.append(dlg);
 }
 if(typeof DialogStack!=='undefined')DialogStack.open(dlg);else if(!dlg.open)dlg.showModal();
}

function mountOnboardingAndPreview197(profilePage,isPreview){
 if(!profilePage)return;
 if(isPreview){
  const banner=document.createElement('section');
  banner.id='previewBanner197';
  banner.className='preview197-banner';
  banner.setAttribute('aria-label','免注册 B50 预览提示');
  banner.innerHTML=`
   <div class="preview197-copy">
    <span class="preview197-tag">只读预览</span>
    <b>正在预览 ${esc(profilePlayerName())} 的公开成绩</b>
    <small>仅本次页面展示，不保存到云端，也不会计入排行榜或站内统计样本。</small>
   </div>
   <div class="preview197-actions">
    <button type="button" class="btn gold small" id="previewOpenB50Btn197">查看我的 B50 →</button>
    <button type="button" class="btn small" id="previewSaveLoginBtn197">登录保存完整档案</button>
    <button type="button" class="btn small" id="previewExitBtn197">返回演示档案</button>
   </div>`;
  profilePage.prepend(banner);
  banner.querySelector('#previewOpenB50Btn197').onclick=()=>{
   tab='records';
   if(typeof recordsView!=='undefined')recordsView='b50';
   render();
  };
  banner.querySelector('#previewSaveLoginBtn197').onclick=()=>{
   if(typeof renderAccountCenter==='function')renderAccountCenter();
   show('siteAccountDialog');
  };
  banner.querySelector('#previewExitBtn197').onclick=()=>{activate(demoAccount());toast('已切回演示档案');};
 }
 if(siteUser)return;
 const dismissed=read('chuni-onboard197-dismissed',false)===true;
 if(dismissed&&!isPreview){
  const pill=document.createElement('div');
  pill.id='onboardingRestore197';
  pill.className='onboard197-restore';
  pill.innerHTML=`<button type="button" class="textbtn" id="onboardRestoreBtn197">展开新手引导 · 免注册预览 B50</button>`;
  profilePage.append(pill);
  pill.querySelector('#onboardRestoreBtn197').onclick=()=>{
   try{localStorage.removeItem('chuni-onboard197-dismissed');}catch{}
   renderHome();
  };
  return;
 }
 const lxnsReady=Boolean(typeof session79==='object'&&session79?.lxnsLookupReady);
 if(onboardingProvider197==='lxns'&&!lxnsReady)onboardingProvider197='fish';
 const card=document.createElement('section');
 card.id='onboardingCard197';
 card.className='onboard197-card';
 card.setAttribute('aria-label','新手查分引导');
 card.innerHTML=`
  <div class="onboard197-head">
   <div class="onboard197-head-copy">
    <span class="onboard197-kicker">免注册试看</span>
    <h3>输入用户名或好友码预览 B50，或登录同步全部成绩</h3>
   </div>
   <button type="button" class="textbtn onboard197-dismiss" id="onboardDismiss197" aria-label="收起新手引导">收起</button>
  </div>
  <form class="onboard197-preview-form" id="onboardPreviewForm197">
   <div class="onboard197-provider-seg" role="group" aria-label="选择公开预览数据源">
    <button type="button" class="btn small${onboardingProvider197==='fish'?' gold':''}" data-preview-prov="fish">水鱼用户名</button>
    <button type="button" class="btn small${onboardingProvider197==='lxns'?' gold':''}" data-preview-prov="lxns"${lxnsReady?'':' title="落雪好友码预览现在用不了，可以先用水鱼用户名，或直接登录"'}>落雪好友码</button>
   </div>
   <div class="onboard197-input-wrap">
    <input type="text" id="previewQuery197" maxlength="64" autocomplete="off" placeholder="${onboardingProvider197==='lxns'?'输入 5–20 位落雪好友码（只读预览）':'输入水鱼用户名（免注册预览）'}" aria-label="输入水鱼用户名或落雪好友码">
    <button type="submit" class="btn gold small" id="previewSubmit197">预览 B50</button>
   </div>
  </form>
  <p class="onboard197-status" id="previewStatus197" role="status" aria-live="polite" hidden></p>
  <div class="onboard197-foot">
   <button type="button" class="btn small" id="onboardLoginBtn197">登录 / 一键授权落雪与水鱼</button>
   <button type="button" class="btn small" id="onboardGuideBtn197">国服新手传分指引</button>
  </div>`;
 profilePage.append(card);
 const queryInput=card.querySelector('#previewQuery197');
 const statusEl=card.querySelector('#previewStatus197');
 const submitBtn=card.querySelector('#previewSubmit197');
 card.querySelectorAll('[data-preview-prov]').forEach(btn=>{
  btn.onclick=()=>{
   onboardingProvider197=btn.dataset.previewProv==='lxns'?'lxns':'fish';
   card.querySelectorAll('[data-preview-prov]').forEach(b=>b.classList.toggle('gold',b.dataset.previewProv===onboardingProvider197));
   queryInput.placeholder=onboardingProvider197==='lxns'?'输入 5–20 位落雪好友码（只读预览）':'输入水鱼用户名（免注册预览）';
   statusEl.hidden=true;
   queryInput.focus();
  };
 });
 card.querySelector('#onboardPreviewForm197').onsubmit=async e=>{
  e.preventDefault();
  const q=String(queryInput.value||'').trim();
  if(!q){
   statusEl.textContent=onboardingProvider197==='lxns'?'请先输入落雪好友码':'请先输入水鱼用户名';
   statusEl.className='onboard197-status is-err';
   statusEl.hidden=false;
   queryInput.focus();
   return;
  }
  submitBtn.disabled=true;
  submitBtn.textContent='正在读取…';
  statusEl.textContent='正在拉取公开 B50 成绩（只读预览，不写入账号）…';
  statusEl.className='onboard197-status';
  statusEl.hidden=false;
  try{
   const data=await api('/api/public/preview-b50',{
    method:'POST',
    body:JSON.stringify({provider:onboardingProvider197,query:q})
   });
   const acc={...data,key:data.key||('preview197-'+onboardingProvider197+'-'+Date.now()),previewOnly:true,partial:true,time:Date.now()};
   activate(acc);
   toast('已加载 '+(acc.player?.name||q)+' 的只读 B50 预览');
  }catch(err){
   statusEl.textContent=err?.message||'预览读取失败，请检查输入或稍后重试';
   statusEl.className='onboard197-status is-err';
   statusEl.hidden=false;
  }finally{
   submitBtn.disabled=false;
   submitBtn.textContent='预览 B50';
  }
 };
 card.querySelector('#onboardLoginBtn197').onclick=()=>{
  if(typeof renderAccountCenter==='function')renderAccountCenter();
  show('siteAccountDialog');
 };
 card.querySelector('#onboardGuideBtn197').onclick=()=>openCnUploadGuideDialog197();
 card.querySelector('#onboardDismiss197').onclick=()=>{
  try{localStorage.setItem('chuni-onboard197-dismissed','true');}catch{}
  renderHome();
 };
}
function profileBoundSourcesHTML(){
 if(!siteUser){
  return `<section class="profile-bound-section" id="profileBoundInfo"><div class="profile-bound-head"><strong>已绑定数据源与优先同步</strong><small>未登录</small></div><p class="note">当前处于游客 / 演示模式。登录后可以绑定落雪、水鱼、直连或导入文件档案。</p><button type="button" class="btn small gold" id="profileGoBind">登录 / 绑定数据源</button></section>`;
 }
 const shortTime=ts=>{if(!ts)return '尚未同步';const d=new Date(ts);if(Number.isNaN(d.getTime()))return '尚未同步';const pad=n=>String(n).padStart(2,'0');return `${d.getMonth()+1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;};
 const syncable=cloudSources.filter(s=>typeof isSyncableSource==='function'?isSyncableSource(s):!['csv','json'].includes(s.provider));
 const listHTML=cloudSources.length?cloudSources.map(s=>{
  const isAct=String(current?.sourceId)===String(s.id),isPri=String(quickSyncSourceId)===String(s.id);
  const provShort=typeof sourceProviderShort226==='function'?sourceProviderShort226(s):sourceProviderLabel(s);
  const idPart=['csv','json'].includes(s.provider)?'文件快照':esc(s.friend_code||'—');
  return `<button type="button" class="profile-bound-item is-clickable226 ${isAct?'is-active226':''} ${isPri?'is-priority':''}" data-profile-switch-source="${esc(s.id)}" aria-pressed="${isAct}"><div class="pb226-top"><b class="pb226-name">${esc(s.displayName||s.player?.name||'未命名玩家')}</b><span class="source79-prov226 prov-${esc(s.provider)}">${esc(provShort)}</span>${isPri?'<span class="bound-tag is-priority">优先</span>':''}<span class="pb226-state ${isAct?'is-cur':''}">${isAct?'✓ 当前':'切换 →'}</span></div><div class="pb226-sub"><span>${idPart} · ${esc(shortTime(s.syncedAt))}${s.health?.status==='reauthorize'?' · 需重新授权':''}</span></div></button>`;
 }).join(''):'<p class="note">该账号还没有绑定落雪、水鱼、直连或成绩文件。</p>';
 const selectHTML=syncable.length?`<div class="quick-sync-field"><label for="quickSyncSourceSelect">优先同步数据源</label><select id="quickSyncSourceSelect"><option value="">跟随当前查看的在线档案（默认）</option>${syncable.map(s=>`<option value="${esc(s.id)}" ${quickSyncSourceId===s.id?'selected':''}>${esc(sourceProviderLabel(s))} · ${esc(s.displayName||s.player?.name||s.friend_code)}${['csv','json'].includes(s.provider)?'':' ('+esc(s.friend_code)+')'}</option>`).join('')}</select></div>`:'';
 return `<section class="profile-bound-section" id="profileBoundInfo"><div class="profile-bound-head"><strong>已绑定数据源（点击直接切换）</strong><small>${cloudSources.length} 个档案</small></div><div class="profile-bound-list">${listHTML}</div>${selectHTML}<div class="pb226-foot-acts"><button type="button" class="btn small gold" id="profileQuickBindNew226">＋ 绑定新数据源</button><button type="button" class="btn small" id="profileGoBind">管理全部数据源</button></div></section>`;
}
async function downloadUserAvatar107(draftPref){
 const safeBase=String(profilePlayerName()||'avatar').replace(/[\\/:*?"<>|\s]+/g,'_').slice(0,32)||'avatar';
 const extOf=type=>({'image/png':'png','image/webp':'webp','image/jpeg':'jpg'})[type]||'png';
 const trigger=(href,filename)=>{const a=document.createElement('a');a.href=href;a.download=filename;a.rel='noopener';document.body.appendChild(a);a.click();a.remove();};
 try{
  if(draftPref?.avatarData&&/^data:image\/(webp|png|jpeg);base64,/.test(draftPref.avatarData)){
   const m=draftPref.avatarData.match(/^data:(image\/(?:webp|png|jpeg));base64,(.+)$/);
   const bin=atob(m[2]),arr=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)arr[i]=bin.charCodeAt(i);
   const blob=new Blob([arr],{type:m[1]}),url=URL.createObjectURL(blob);
   trigger(url,`DeepChuni_${safeBase}_avatar.${extOf(m[1])}`);
   setTimeout(()=>URL.revokeObjectURL(url),4000);
   toast('头像已开始保存');
   return;
  }
  const src=avatarURL(draftPref||preferences());
  const res=await fetch(src);
  if(!res.ok)throw Error('头像读取失败');
  const blob=await res.blob(),url=URL.createObjectURL(blob);
  const avatarId=String(draftPref?.avatar||'avatar').replace(/[^a-zA-Z0-9_-]/g,'');
  trigger(url,`DeepChuni_${safeBase}_${avatarId}.${extOf(blob.type)}`);
  setTimeout(()=>URL.revokeObjectURL(url),4000);
  toast('头像已开始保存');
 }catch{
  const fallbackId=draftPref?.avatar||'avatar-blue-whale-reference';
  trigger(themeURL(fallbackId)+'&download=1',`${fallbackId}.png`);
  toast('已发起头像下载');
 }
}
let achievedTrophiesCache300={key:'',list:null};
function achievedProfileTrophies300(){
 const ck=[current?.key,current?.time,current?.scoreRevision,current?.scores?.length,trophyData?.length].join('|');
 if(achievedTrophiesCache300.key===ck&&Array.isArray(achievedTrophiesCache300.list))return [...achievedTrophiesCache300.list];
 const tRows=new Map(profileTrophyRows108().map(row=>[chartKey(row),row]));
 const list=trophyData.filter(t=>trophyProgress(t,tRows).achieved);
 achievedTrophiesCache300={key:ck,list};
 return [...list];
}
function profileEditor(){const initDevEq=siteUser&&!isDemo(current)&&typeof activityEconomyOn==='function'&&activityEconomyOn()?session79?.devEconomy?.equipped:null;const initSiteIds=[initDevEq?.site_trophy?.id||null,initDevEq?.site_trophy_sub1?.id||null,initDevEq?.site_trophy_sub2?.id||null];const initSiteDisplays=[initDevEq?.site_trophy||null,initDevEq?.site_trophy_sub1||null,initDevEq?.site_trophy_sub2||null];settingsDraft={...preferences(),siteTrophySlots:[...initSiteIds],siteTrophyDisplays:[...initSiteDisplays]};editorImage=null;const unlocked=effectiveUnlockedBoard108(current),equippedSlots297=typeof resolveCombinedTrophySlots==='function'?resolveCombinedTrophySlots(trophyData,settingsDraft,current.player,initDevEq):(typeof selectedTrophySlots297==='function'?selectedTrophySlots297(trophyData,settingsDraft,current.player):[selectedTrophy109(trophyData,settingsDraft,current.player),null,null]),equipped=equippedSlots297[0],available=achievedProfileTrophies300(),availIds300=new Set(available.map(item=>Number(item.id)));for(const t of normalizeOwnedTrophies109([...(typeof selectedTrophySlots297==='function'?selectedTrophySlots297(trophyData,settingsDraft,current.player):[]),current.player?.trophy,current.player?.trophySub1,current.player?.trophySub2,...titleList109(current.player)],trophyData))if(!availIds300.has(Number(t.id))){availIds300.add(Number(t.id));available.push(t);}const allBoardKeys=['none','silver','gold','platina','rainbow','kiwami'],unlockedList=allowedBoards(unlocked),boardReqs={none:'无底板',silver:'银底',gold:'金底',platina:'白金底',rainbow:'虹底',kiwami:'虹极底'},activeTrophies297=equippedSlots297.filter(item=>item&&item.name);const ceNames120=typeof CLASS_EMBLEM_NAMES120!=='undefined'?CLASS_EMBLEM_NAMES120:['无','CLASS Ⅰ','CLASS Ⅱ','CLASS Ⅲ','CLASS Ⅳ','CLASS Ⅴ','CLASS ∞'];const ceChoiceVal120=f=>{const v=settingsDraft.classEmblem?.[f];return v===undefined||v===null||v===''||v==='auto'?'auto':String(v);};
// What this player owns: from the source in use, or the best of the other bound sources when that one does not say. Unknown locks nothing.
const ceSynced120=playerClassEmblem120(current.player),ceKnown120=ceSynced120.base||ceSynced120.medal?[ceSynced120]:cloudSources.map(s=>playerClassEmblem120(s.player)).filter(e=>e.base||e.medal);
const ceOwned120=ceKnown120.length?{base:Math.max(...ceKnown120.map(e=>e.base)),medal:Math.max(...ceKnown120.map(e=>e.medal))}:null;
const ceButton120=(f,label,v,content,locked=false)=>`<button type="button" class="pe238-ce-choice" data-ce-field="${f}" value="${v}" aria-pressed="${ceChoiceVal120(f)===v}"${/^[1-6]$/.test(v)?` aria-label="${label} ${esc(ceNames120[v])}"`:''}${locked?' disabled':''}>${content}</button>`;
const cePicker120=(f,label)=>`<div class="pe238-ce" role="group" aria-label="${label}"><b>${label}</b>${ceButton120(f,label,'auto','自动')}${ceButton120(f,label,'0','不显示')}<div class="pe238-ce-icons">${[1,2,3,4,5,6].map(n=>ceButton120(f,label,String(n),classEmblemMarkup120({[f]:n})+`<span>${esc(ceNames120[n].replace('CLASS ',''))}</span>`,Boolean(ceOwned120)&&n>ceOwned120[f]&&ceChoiceVal120(f)!==String(n))).join('')}</div></div>`;const cePreview120=()=>typeof classEmblemMarkup120==='function'?(classEmblemMarkup120(playerClassEmblem120(current.player,settingsDraft),'editor-class-emblem120')||'<span class="pe238-muted">未显示</span>'):'';const slotShortName297=tr=>tr?.name?String(tr.name):'未佩戴';$('#profileEditorBody').innerHTML=`<div class="pe238-wrap">
  <section class="pe238-card">
   <div class="pe238-hero">
    <span class="avatar-clip138 pe238-av-box"><img id="avatarPreview" class="avatar-head138" src="${esc(avatarHeadURL(settingsDraft))}" alt="头像预览"></span>
    <div class="pe238-hero-right">
     ${siteUser&&!demo?`<input id="profileDisplayName" class="pe238-name-input" maxlength="64" value="${esc(settingsDraft.displayName||'')}" placeholder="${esc(current.player.name||'显示名称（留空沿用源站）')}" aria-label="显示名称">`:`<div class="pe238-readonly-name">${esc(current.player.name||'玩家')}</div>`}
     <div class="pe238-av-btns">
      <button type="button" class="btn small profile-avatar-library-button" id="profileAvatarLibrary">角色库</button>
      <button type="button" class="btn small gold" id="usePenguinAvatarBtn304">企鹅头像</button>
      <button type="button" class="btn small" id="avatarUploadTrigger238">上传头像</button>
      <button type="button" class="btn small profile-avatar-save-button107" id="saveCurrentAvatarBtn107">下载头像</button>
     </div>
     <input id="avatarUpload" type="file" accept="image/png,image/jpeg,image/webp" hidden aria-label="上传头像">
    </div>
   </div>
   <div id="avatarCrop" class="pe238-crop" hidden><label>缩放<input id="avatarZoom" type="range" min="1" max="3" step=".05" value="1"></label><label>横向<input id="avatarX" type="range" min="0" max="1" step=".01" value=".5"></label><label>纵向<input id="avatarY" type="range" min="0" max="1" step=".01" value=".5"></label></div>
   <label class="pe238-inline-chk"><input type="checkbox" id="profileAutoSyncAvatar107" ${settingsDraft.autoSyncAvatar!==false?'checked':''}><span>同步成绩时，头像也跟着更新</span></label>
  </section>

  <section class="pe238-card">
   <div class="pe238-sec-head"><b>底板样式</b></div>
   <select id="boardSelect" class="sr-only" aria-label="底板样式">${allBoardKeys.map(b=>{const ok=unlockedList.includes(b);return `<option value="${b}" ${settingsDraft.board===b?'selected':''} ${!ok?'disabled':''}>${boardReqs[b]}</option>`;}).join('')}</select>
   <div class="pe238-board-chips" role="group" aria-label="选择底板">${allBoardKeys.map(b=>{const ok=unlockedList.includes(b);return `<button type="button" class="pe238-board-chip is-${b}${settingsDraft.board===b?' is-on':''}" data-board-chip238="${b}" ${ok?'':'disabled'} aria-pressed="${settingsDraft.board===b}">${boardReqs[b]}</button>`;}).join('')}</div>
   <div id="boardPreview" class="board-preview pe238-board-prev possession-${settingsDraft.board}">${boardPreviewMarkup(settingsDraft.board)}</div>
   <div class="pe238-sec-head pe238-subgap"><b>段位标识</b><div class="pe238-ce-inline" id="classEmblemPreview120">${cePreview120()}</div></div>
   ${cePicker120('base','缎带')}
   ${cePicker120('medal','段位')}
  </section>

  <section class="pe238-card">
   <div class="pe238-sec-head"><b>佩戴称号（最多 3 个）</b><button type="button" class="btn small pe238-toggle-btn" id="toggleTrophyPicker238" aria-expanded="false">更换称号 ▾</button></div>
   <div id="trophyPreview108" class="trophy-preview-stage108 pe238-trophy-prev">${renderTrophyStack297(activeTrophies297,isTheoreticalDemo(current),{forPreview:true})}</div>
   <div class="trophy-slot-tabs297" id="trophySlotTabs297" role="tablist" aria-label="称号槽位">
    <button type="button" class="trophy-slot-tab297 is-active" data-trophy-slot-tab="0" role="tab" aria-selected="true"><b>主称号</b><small>${esc(slotShortName297(equippedSlots297[0]))}</small></button>
    <button type="button" class="trophy-slot-tab297" data-trophy-slot-tab="1" role="tab" aria-selected="false"><b>副称号 1</b><small>${esc(slotShortName297(equippedSlots297[1]))}</small></button>
    <button type="button" class="trophy-slot-tab297" data-trophy-slot-tab="2" role="tab" aria-selected="false"><b>副称号 2</b><small>${esc(slotShortName297(equippedSlots297[2]))}</small></button>
   </div>
   <label class="pe238-inline-chk"><input type="checkbox" id="profileAutoSyncTrophy300" ${settingsDraft.autoSyncTrophy!==false?'checked':''}><span>同步成绩时，称号也跟着更新</span></label>
   <div class="trophy-inventory109 pe238-trophy-drawer" id="trophyPickerDrawer238" hidden><input id="trophyFind109" type="search" aria-label="搜索可佩戴称号" placeholder="搜索称号"><select id="equippedTrophy"><option value="">沿用源站称号 / 不佩戴</option>${equipped&&settingsDraft.trophyId!=null&&settingsDraft.trophyId!==0?`<option value="${esc(String(equipped.id))}" selected>${esc(equipped.name)}</option>`:''}</select>${current.sourceId?`<small id="trophyListStatus109" role="status">正在读取可佩戴称号…</small>`:''}</div>
  </section>

  <section class="pe238-card">
   <div class="pe238-sec-head"><b>目标 OP%</b></div>
   <div class="pe238-target-row">
    <input id="profileTargetOpPct107" type="number" min="0.01" max="100" step="0.01" value="${settingsDraft.targetOpPct!=null&&settingsDraft.targetOpPct!==''?esc(settingsDraft.targetOpPct):''}" placeholder="不填就追下一个 0.01%" aria-label="目标 OP%">
    <button type="button" class="btn small" id="clearProfileTargetOp107">清空</button>
   </div>
   <div class="pe238-toggle-pills">
    <b class="pe238-pills-title">主页显示</b>
    <label class="pe238-pill-chk"><input type="checkbox" id="profileShowHomePenguin297" ${settingsDraft.showHomePenguin!==false?'checked':''}><span>显示我的企鹅</span></label>
    <label class="pe238-pill-chk"><input type="checkbox" id="profileHideFriendCode" ${settingsDraft.hideFriendCode?'checked':''}><span>隐藏好友码</span></label>
    ${siteUser?`<label class="pe238-pill-chk"><input type="checkbox" id="profileHideLevel" ${leaderboardPreferences(siteUser.preferences).hideLevel?'checked':''}><span>隐藏等级与星数</span></label>`:''}
    <label class="pe238-pill-chk"><input type="checkbox" id="profileShowCharacterLevel" ${settingsDraft.showCharacterLevel===true?'checked':''}><span>显示角色 RANK</span></label>
   </div>
  </section>

  ${profileBoundSourcesHTML()}
  <p class="err" id="profileSaveError" role="alert"></p>
 </div>
 <div class="pe238-sticky-foot">
  <button type="button" class="btn small" id="editOPLocks">未解禁谱面</button>
  <button type="button" class="btn gold" id="saveProfile">保存资料卡</button>
 </div>`;
 const boardSelect=$('#boardSelect'),boardPreview=$('#boardPreview');
 const syncBoardDraft=()=>{
  settingsDraft.board=boardSelect.value;
  boardPreview.className='board-preview pe238-board-prev possession-'+settingsDraft.board;
  boardPreview.innerHTML=boardPreviewMarkup(settingsDraft.board);
  $('#profileEditorBody')?.querySelectorAll?.('[data-board-chip238]')?.forEach(btn=>{
   const on=btn.dataset.boardChip238===settingsDraft.board;
   btn.classList.toggle('is-on',on);btn.setAttribute('aria-pressed',String(on));
  });
 };
 boardSelect.onchange=syncBoardDraft;
 $('#profileEditorBody')?.querySelectorAll?.('[data-board-chip238]')?.forEach(btn=>{
  btn.onclick=()=>{if(btn.disabled)return;boardSelect.value=btn.dataset.boardChip238;syncBoardDraft();};
 });
 if($('#avatarUploadTrigger238'))$('#avatarUploadTrigger238').onclick=()=>$('#avatarUpload')?.click();
 let trophyPickerCtrl297=null,trophyPickerLoading=false,pendingTrophySlot=0;
 if(typeof setupTrophyPicker109!=='function'&&typeof window.ensureChunk198==='function')window.ensureChunk198('trophy-picker').catch(()=>{});
 const toggleTrophyBtn238=$('#toggleTrophyPicker238'),trophyDrawer238=$('#trophyPickerDrawer238');
 const openTrophyDrawer297=async slotIdx=>{
  if(typeof slotIdx==='number')pendingTrophySlot=slotIdx;
  if(trophyDrawer238&&trophyDrawer238.hidden){
   trophyDrawer238.hidden=false;
   if(toggleTrophyBtn238){toggleTrophyBtn238.setAttribute('aria-expanded','true');toggleTrophyBtn238.textContent='收起称号列表 ▴';}
  }
  if(!trophyPickerCtrl297){
   if(typeof setupTrophyPicker109!=='function'&&typeof window.ensureChunk198==='function'){
    if(trophyPickerLoading)return;
    trophyPickerLoading=true;
    try{await window.ensureChunk198('trophy-picker');}finally{trophyPickerLoading=false;}
    if(!$('#profileEditorBody')||trophyDrawer238?.hidden)return;
   }
   if(typeof setupTrophyPicker109==='function')trophyPickerCtrl297=setupTrophyPicker109(available,current,pendingTrophySlot);
  }else if(typeof slotIdx==='number'&&typeof trophyPickerCtrl297.setSlot==='function'){
   trophyPickerCtrl297.setSlot(slotIdx);
  }
 };
 if(toggleTrophyBtn238&&trophyDrawer238){
  toggleTrophyBtn238.onclick=()=>{
   const willOpen=trophyDrawer238.hidden;
   if(willOpen)openTrophyDrawer297();
   else{
    trophyDrawer238.hidden=true;
    toggleTrophyBtn238.setAttribute('aria-expanded','false');
    toggleTrophyBtn238.textContent='更换称号 ▾';
   }
  };
 }
 $('#trophySlotTabs297')?.querySelectorAll('[data-trophy-slot-tab]')?.forEach(btn=>{
  btn.onclick=()=>openTrophyDrawer297(Number(btn.dataset.trophySlotTab)||0);
 });
 document.querySelectorAll('#profileEditorBody [data-ce-field]').forEach(btn=>{
  btn.onclick=()=>{
   const field=btn.dataset.ceField,next=Object.fromEntries(['base','medal'].map(f=>[f,f===field?btn.value:ceChoiceVal120(f)]).filter(([,v])=>v!=='auto').map(([f,v])=>[f,Number(v)]));
   settingsDraft.classEmblem=Object.keys(next).length?next:null;
   document.querySelectorAll(`#profileEditorBody [data-ce-field="${field}"]`).forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
   $('#classEmblemPreview120').innerHTML=cePreview120();
  };
 });
 if($('#profileQuickBindNew226'))$('#profileQuickBindNew226').onclick=()=>{show('bindDialog');};
 if($('#profileGoBind'))$('#profileGoBind').onclick=()=>{if(siteUser){renderAccountCenter();show('siteAccountDialog');}else show('bindDialog');};
 $('#profileBoundInfo')?.querySelectorAll?.('[data-profile-switch-source]')?.forEach(btn=>{
  btn.onclick=async()=>{
   const sid=btn.dataset.profileSwitchSource;
   if(!sid)return;
   if(String(current?.sourceId)===String(sid)){toast('当前已在使用该数据源');return;}
   btn.disabled=true;
   try{
    const meta=cloudSources.find(x=>String(x.id)===String(sid));
    if(typeof window!=='undefined'&&typeof window.syncPureCnForActivatedSource105==='function')window.syncPureCnForActivatedSource105(meta);
    if(!await loadCloud(sid)){btn.disabled=false;return;}
    const prov=typeof sourceProviderShort226==='function'?sourceProviderShort226(meta):'数据源';
    toast(`已切换数据源：${prov}${meta?.player?.name?' · '+meta.player.name:''}`);
    profileEditor();
   }catch(err){toast(err?.message||'切换数据源失败');btn.disabled=false;}
  };
 });
 $('#profileAvatarLibrary').onclick=()=>openAvatarLibrary('draft');
 if($('#usePenguinAvatarBtn304'))$('#usePenguinAvatarBtn304').onclick=async e=>{
  const b=e.currentTarget;b.disabled=true;
  try{if(typeof window.equipCustomPenguinAsAvatar244==='function')await window.equipCustomPenguinAsAvatar244(true);}
  catch(err){$('#profileSaveError').textContent=err?.message||String(err);}
  finally{b.disabled=false;}
 };
 if($('#saveCurrentAvatarBtn107'))$('#saveCurrentAvatarBtn107').onclick=()=>downloadUserAvatar107(settingsDraft);
 $('#avatarUpload').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>4*1024*1024)throw Error('请选择不超过4 MB的PNG、JPEG或WebP');const bitmap=await createImageBitmap(file);if(bitmap.width>8192||bitmap.height>8192||bitmap.width<16||bitmap.height<16){bitmap.close();throw Error('图片尺寸须在16～8192像素之间')}editorImage?.close();editorImage=bitmap;$('#avatarCrop').hidden=false;$('#avatarZoom').value=1;$('#avatarX').value=$('#avatarY').value=.5;cropAvatar();}catch(err){$('#profileSaveError').textContent=err.message}};
 for(const id of ['avatarZoom','avatarX','avatarY'])$('#'+id).oninput=cropAvatar;
 if($('#clearProfileTargetOp107'))$('#clearProfileTargetOp107').onclick=()=>{if($('#profileTargetOpPct107'))$('#profileTargetOpPct107').value='';delete settingsDraft.targetOpPct;};
 $('#editOPLocks').onclick=()=>{opLocksEditor();};$('#saveProfile').onclick=async()=>{const b=$('#saveProfile');b.disabled=true;try{syncBoardDraft();const demoDefaultBoard=unlocked;const manualBoardChoice=isDemo(current)?settingsDraft.board!==demoDefaultBoard:POSSESSION_BOARD_ORDER127.indexOf(settingsDraft.board)<POSSESSION_BOARD_ORDER127.indexOf(unlocked);if(isDemo(current)){if(manualBoardChoice)settingsDraft.demoBoardManual=true;else delete settingsDraft.demoBoardManual;}else{if(manualBoardChoice)settingsDraft.boardManual=true;else delete settingsDraft.boardManual;}const name=$('#profileDisplayName');if(name){const value=name.value.trim();if(value.length>64||/[\p{Cc}]/u.test(value))throw Error('显示名称须为 64 字以内的单行文字');settingsDraft.displayName=value;}const targetOpInp=$('#profileTargetOpPct107');if(targetOpInp){const rawTarget=targetOpInp.value.trim();if(!rawTarget){delete settingsDraft.targetOpPct;}else{const tNum=Number(rawTarget);if(!Number.isFinite(tNum)||tNum<=0||tNum>100)throw Error('自定义目标 OP 百分比须在 0.01～100 之间');const curMetrics=profileScopedMetrics(),curPct=curMetrics?.op?.max>0?(curMetrics.op.op/curMetrics.op.max*100):0;if(tNum<=curPct+1e-7){delete settingsDraft.targetOpPct;}else{settingsDraft.targetOpPct=Number(tNum.toFixed(2));}}}settingsDraft.autoSyncAvatar=$('#profileAutoSyncAvatar107')?Boolean($('#profileAutoSyncAvatar107').checked):true;settingsDraft.autoSyncTrophy=$('#profileAutoSyncTrophy300')?Boolean($('#profileAutoSyncTrophy300').checked):true;settingsDraft.showHomePenguin=$('#profileShowHomePenguin297')?Boolean($('#profileShowHomePenguin297').checked):true;settingsDraft.hideFriendCode=Boolean($('#profileHideFriendCode')?.checked);settingsDraft.showCharacterLevel=$('#profileShowCharacterLevel').checked;const quickSel=$('#quickSyncSourceSelect'),nextQuickId=quickSel?(quickSel.value||null):undefined;const nextSiteSlots=Array.isArray(settingsDraft.siteTrophySlots)?settingsDraft.siteTrophySlots.slice(0,3):[null,null,null];const siteChanged=Boolean(siteUser&&!isDemo(current)&&typeof activityEconomyOn==='function'&&activityEconomyOn()&&nextSiteSlots.some((v,i)=>v!==initSiteIds[i]));const prefToSave={...settingsDraft};delete prefToSave.siteTrophySlots;delete prefToSave.siteTrophyDisplays;if(!current?.empty)await persistPreferences(prefToSave);if(siteChanged){const eqRes=await api('/api/collectibles/equip-trophies',{method:'POST',body:JSON.stringify({slots:nextSiteSlots})});if(eqRes?.equipped)window.DeepChuniRefreshEquipped?.(eqRes.equipped);}if(siteUser&&quickSel&&nextQuickId!==(quickSyncSourceId||null))await setQuickSyncSource(nextQuickId);const hideLevel=$('#profileHideLevel')?.checked;if(hideLevel!==undefined&&hideLevel!==leaderboardPreferences(siteUser?.preferences).hideLevel)await window.DeepChuni107.saveLeaderboardSettings({hideLevel});editorImage?.close();editorImage=null;$('#profileEditor').close();render();toast(quickSel?'资料卡与优先同步设置已保存':'资料卡已保存')}catch(e){$('#profileSaveError').textContent=e.message}finally{b.disabled=false}};show('profileEditor');updateTrophyMarquee108($('#profileEditor'));
}
function cropAvatar(){if(!editorImage)return;const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const side=Math.min(editorImage.width,editorImage.height)/Number($('#avatarZoom').value),x=(editorImage.width-side)*Number($('#avatarX').value),y=(editorImage.height-side)*Number($('#avatarY').value);canvas.getContext('2d').drawImage(editorImage,x,y,side,side,0,0,256,256);settingsDraft.avatarData=canvas.toDataURL('image/webp',.82);if(settingsDraft.avatarData.length>130000){$('#profileSaveError').textContent='头像压缩后仍过大，请换一张图片';delete settingsDraft.avatarData;return}if(settingsDraft.avatar==='custom-penguin-244')settingsDraft.avatar='avatar-blue-whale-reference';settingsDraft.autoSyncAvatar=false;if($('#profileAutoSyncAvatar107'))$('#profileAutoSyncAvatar107').checked=false;const prevEl=$('#avatarPreview');prevEl.src=settingsDraft.avatarData;if(typeof frameAvatarHead138==='function')frameAvatarHead138(prevEl);}
let versionCatalogPending=null,versionCatalogError='';
function versionProgressSource(){
 const base=plateRegionBase();
 if(base==='cn')return baseCatalog||catalog;
 const cached=key=>queryCatalogCache.get(key)||(queryCatalog?.meta?.queryKey===key?queryCatalog:null);
 return cached(base+':'+defaultConstantVersion(base))||cached(base+':25000');
}
function ensureVersionProgressSource(){
 const base=plateRegionBase(),version=defaultConstantVersion(base);
 if(base==='cn'||queryCatalogCache.has(base+':'+version)||versionCatalogPending||versionCatalogError)return;
 versionCatalogPending=fetchQueryCatalog(base,version).catch(error=>{if(plateRegionBase()===base)versionCatalogError=error.message;}).finally(()=>{
  versionCatalogPending=null;if(tab==='versions')renderVersionPage();
 });
}
let versionTrophyCatalog=null,versionPlayerSnapshot=null;
function activeVersionTrophies(){
 const source=versionProgressSource();
 const verReg=plateRegionBase();
 if(!versionTrophyCatalog||versionTrophyCatalog.source!==source||versionTrophyCatalog.data!==trophyData||versionTrophyCatalog.region!==verReg){
  versionTrophyCatalog={source,data:trophyData,region:verReg,trophies:versionProgressTrophies(trophyData,source,verReg)};
 }
 return versionTrophyCatalog.trophies;
}
function versionProgressRows(){
 const source=versionProgressSource();if(!source||!current)return rows;
 let originalScores;
 if(isDemo(current)){
  const base=plateRegionBase();
  if(base==='cn')originalScores=current.demoNationalScores||current.scores;
  else{
   const jpDefVer=defaultConstantVersion(base);
   const jpCacheKey=current.demoId+':'+base+':'+(source.meta?.version||jpDefVer);
   if(current._jpDemoKey!==jpCacheKey){
    current._jpDemoScores=buildDemo(resolvePersonalDemoPreset(current.demoId),chartsForCatalog(source),source.meta?.version||jpDefVer,{region:base,source}).scores;
    current._jpDemoKey=jpCacheKey;
   }
   originalScores=current._jpDemoScores;
  }
 }else{
  originalScores=current.scores||[];
 }
 const stamp=analysisContextKey(),minute=Math.floor(Date.now()/60000);
 const cached=versionPlayerSnapshot;
 if(cached?.source===source&&cached.owner===current&&cached.scores===originalScores&&cached.stamp===stamp&&cached.minute===minute)return cached.rows;
 const progressRows=rowsForCharts(chartsForCatalog(source),effectiveScores(originalScores),preferences(),source.meta?.version).filter(isPlayerOPChart);
 versionPlayerSnapshot={source,owner:current,scores:originalScores,stamp,minute,rows:progressRows};
 return progressRows;
}
function versionTrophyArt(t,achieved=false){
  if(t.progressOnly&&!t.art)return `<span class="trophy-art-fallback"${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(t.name):''}>${esc(t.name)}</span>`;
  const srcUrl=t.art?themeURL(t.art):'/game-art/trophy/'+Number(t.id);
  const imgHtml=`<img class="trophy-sticker${t.progressOnly?' version-title-crop':''}" src="${srcUrl}" alt="${esc(t.name)} 称号贴图" width="280" height="40" loading="lazy" decoding="async">`;
  if(!achieved)return imgHtml;
  const verTier=resolveTitleFx108(t);
  return wrapVersionTrophyFx108(imgHtml,verTier,'sticker',srcUrl);
}
let versionSubTab120='trophies';
if(typeof window!=='undefined'){
 window.openVersionCourseProgress120=()=>{versionSubTab120='courses';goto('versions');};
 window.openVersionPlateProgress=()=>{versionSubTab120='plates';goto('versions');};
 window.openVersionMapRewards125=()=>{versionSubTab120='maps';goto('versions');};
 window.openVersionMyCharacters137=()=>{versionSubTab120='characters';goto('versions');};
}
function plateRegionBase(){
 const base=typeof parseLibraryRegion164==='function'?parseLibraryRegion164(libraryRegion).base:(libraryRegion==='cn'?'cn':libraryRegion==='intl'?'intl':'jp');
 return base==='intl'?'intl':base==='jp'?'jp':'cn';
}
function mountPlateProgress(host,regionBase,opts){
 if(typeof window.renderPlateProgressSection==='function'){window.renderPlateProgressSection(host,regionBase,opts);return;}
 host.innerHTML='<p class="note" role="status">正在加载底板进度…</p>';
 if(typeof window.ensureChunk198==='function'){
  window.ensureChunk198('plate-progress').then(()=>{
   if(host.isConnected&&versionSubTab120==='plates'&&typeof window.renderPlateProgressSection==='function')window.renderPlateProgressSection(host,regionBase,opts);
  }).catch(err=>{if(host.isConnected)host.innerHTML=`<p class="note" role="status">底板进度加载失败：${esc(err?.message||'请重试')}</p>`;});
 }
}
function renderVersionPage(){
 const isTrophies=versionSubTab120==='trophies',isCourses=versionSubTab120==='courses',isPlates=versionSubTab120==='plates',isMaps=versionSubTab120==='maps',isCharacters=versionSubTab120==='characters';
 const subTabsHTML=`<div class="v105-subtabs version-subtabs120" role="tablist" aria-label="收藏品进度视图">
  <button type="button" class="btn small ${isTrophies?'gold active':''}" data-ver-subtab="trophies" role="tab" aria-selected="${isTrophies}">版本称号</button>
  <button type="button" class="btn small ${isCourses?'gold active':''}" data-ver-subtab="courses" role="tab" aria-selected="${isCourses}">段位进度</button>
  <button type="button" class="btn small ${isPlates?'gold active':''}" data-ver-subtab="plates" role="tab" aria-selected="${isPlates}">底板进度</button>
  <button type="button" class="btn small ${isMaps?'gold active':''}" data-ver-subtab="maps" role="tab" aria-selected="${isMaps}">地图奖励</button>
  <button type="button" class="btn small ${isCharacters?'gold active':''}" data-ver-subtab="characters" role="tab" aria-selected="${isCharacters}">我的角色</button>
 </div>`;
 if(isCharacters){
  $('#versionPage').innerHTML=`<div class="section-title version-heading"><h2>收藏品进度</h2>${subTabsHTML}</div><section id="versionCharacterHost137" class="version-character-host137"><p class="note">正在读取我的角色与等级框数据…</p></section>`;
  $$('#versionPage [data-ver-subtab]').forEach(b=>b.onclick=()=>{versionSubTab120=b.dataset.verSubtab;renderVersionPage();});
  if(window.DeepChuni107?.renderMyCharactersSection)window.DeepChuni107.renderMyCharactersSection($('#versionCharacterHost137'));
  return;
 }
 if(isCourses){
  $('#versionPage').innerHTML=`<div class="section-title version-heading"><h2>收藏品进度</h2>${subTabsHTML}</div><section id="versionCourseHost120" class="version-course-host120"><p class="note">正在加载官方段位进度…</p></section>`;
  $$('#versionPage [data-ver-subtab]').forEach(b=>b.onclick=()=>{versionSubTab120=b.dataset.verSubtab;renderVersionPage();});
  if(window.DeepChuni105?.renderCourseSection)window.DeepChuni105.renderCourseSection($('#versionCourseHost120'));
  return;
 }
 if(isPlates){
  const regBase=plateRegionBase();
  $('#versionPage').innerHTML=`<div class="section-title version-heading"><h2>收藏品进度</h2>${subTabsHTML}<div class="version-trophy-controls120"><label>曲库 <select id="plateRegion" aria-label="底板进度曲库"><option value="cn" ${regBase==='cn'?'selected':''}>国服</option><option value="intl" ${regBase==='intl'?'selected':''}>国际服</option><option value="jp" ${regBase==='jp'?'selected':''}>日服</option></select></label></div></div><section id="versionPlateHost" class="version-plate-host"></section>`;
  $$('#versionPage [data-ver-subtab]').forEach(b=>b.onclick=()=>{versionSubTab120=b.dataset.verSubtab;renderVersionPage();});
  $('#plateRegion').onchange=e=>{const nextBase=e.target.value,curDel=typeof parseLibraryRegion164==='function'?parseLibraryRegion164(libraryRegion).includeDeleted:false;libraryRegion=typeof composeLibraryRegion164==='function'?composeLibraryRegion164(nextBase,curDel):nextBase;constantVersion=defaultConstantVersion(nextBase);changeQueryCatalog();};
  mountPlateProgress($('#versionPlateHost'),regBase);
  return;
 }
 if(isMaps){
  $('#versionPage').innerHTML=`<div class="section-title version-heading"><h2>收藏品进度</h2>${subTabsHTML}</div><section id="versionMapHost125" class="version-map-host125"><p class="note">正在加载历代地图奖励与课题曲数据…</p></section>`;
  $$('#versionPage [data-ver-subtab]').forEach(b=>b.onclick=()=>{versionSubTab120=b.dataset.verSubtab;renderVersionPage();});
  if(window.DeepChuni107?.renderMapSection)window.DeepChuni107.renderMapSection($('#versionMapHost125'));
  return;
 }
 const regBase=plateRegionBase();ensureVersionProgressSource();const names=[...new Set(activeVersionTrophies().map(t=>t.name.replace(/^(Spirit|Tribute|Legend) of /,'')))];if(!names.includes(trophyVersionName))trophyVersionName=names[names.length-1]||'';
 $('#versionPage').innerHTML=`<div class="section-title version-heading"><h2>收藏品进度</h2>${subTabsHTML}<div class="version-trophy-controls120"><label>曲库 <select id="versionRegion" aria-label="收藏品进度曲库">${[['cn','国服'],['intl','国际服'],['jp','日服']].map(([v,n])=>`<option value="${v}" ${v===regBase?'selected':''}>${n}</option>`).join('')}</select></label><label>版本 <select id="trophyVersion" aria-label="称号版本">${names.map(n=>`<option ${n===trophyVersionName?'selected':''}>${esc(n)}</option>`).join('')}</select></label></div></div><div id="trophyProgress" class="trophy-grid title-choices" role="group" aria-label="选择称号档位"></div><section id="trophySongProgress"></section>`;
 $$('#versionPage [data-ver-subtab]').forEach(b=>b.onclick=()=>{versionSubTab120=b.dataset.verSubtab;renderVersionPage();});
 $('#versionRegion').onchange=e=>{const nextBase=e.target.value,curDel=typeof parseLibraryRegion164==='function'?parseLibraryRegion164(libraryRegion).includeDeleted:false;libraryRegion=typeof composeLibraryRegion164==='function'?composeLibraryRegion164(nextBase,curDel):nextBase;constantVersion=defaultConstantVersion(nextBase);trophyDetailId=null;trophyDifficulty='3';trophyPage=1;changeQueryCatalog();};
 if(!versionProgressSource()){$('#trophyProgress').innerHTML=versionCatalogError?`<p role="status">${esc(versionCatalogError)} <button id="retryVersionCatalog" class="btn">重试</button></p>`:`<p role="status">正在读取${regBase==='intl'?'国际服':'日服'}收藏品进度…</p>`;if($('#retryVersionCatalog'))$('#retryVersionCatalog').onclick=()=>{versionCatalogError='';renderVersionPage();};return;}
 if(!names.length){$('#trophyProgress').textContent='称号条件正在读取，暂不判定达成';return}$('#trophyVersion').onchange=e=>{trophyVersionName=e.target.value;trophyDetailId=null;trophyDifficulty='3';trophyPage=1;renderTrophies()};renderTrophies();
}
let versionAchievementCache=null;
function versionAchievement(trophy){
 const progressRows=versionProgressRows();
 // Before the catalog arrives, callers can edit live score rows in place.
 if(progressRows===rows)return titleAchievement(trophy,progressRows);
 if(versionAchievementCache?.rows!==progressRows){
  versionAchievementCache={rows:progressRows,index:new Map(progressRows.map(row=>[chartKey(row),row])),byTrophy:new WeakMap()};
 }
 const {index,byTrophy}=versionAchievementCache;
 if(!byTrophy.has(trophy))byTrophy.set(trophy,titleAchievement(trophy,progressRows,index));
 return byTrophy.get(trophy);
}
function renderTrophies(){
 const trophies=activeVersionTrophies(),visible=['Legend','Tribute','Spirit'].map(tier=>trophies.find(t=>t.name===tier+' of '+trophyVersionName)).filter(Boolean);if(!visible.some(t=>String(t.id)===String(trophyDetailId)))trophyDetailId=visible[0]?.id;
 $('#trophyProgress').innerHTML=visible.map(t=>{const p=versionAchievement(t),status=p.achieved?'achieved':p.confirmed?'confirmed':'locked',name=t.name.split(' of ')[0];return `<button type="button" data-title-state="${status}" class="trophy-card title-${status} ${String(t.id)===String(trophyDetailId)?'selected':''}" data-title-progress="${t.id}" aria-pressed="${String(t.id)===String(trophyDetailId)}" aria-label="${esc(t.name)} · ${p.achieved?'已点亮':p.confirmed?'紫谱确认，尚未点亮':'尚未点亮'} · 查看曲目"><span class="tier-name">${name}<i aria-hidden="true">${p.achieved?'✦':p.confirmed?'✓':''}</i></span>${versionTrophyArt(t,p.achieved)}<span class="tier-count">紫谱 ${p.purpleComplete}/${p.purpleTotal}</span><span class="title-state88">${p.achieved?'已达成':p.confirmed?'紫谱已确认':'未达成'}</span></button>`}).join('');
 $$('[data-title-progress]').forEach(b=>b.onclick=()=>{trophyDetailId=b.dataset.titleProgress;trophyDifficulty='3';trophyPage=1;renderTrophies()});renderTitleSongs();
}
// One chart of a title or plate requirement: a plain row that opens the chart, with what is still missing at the end.
function songGoalRow(r,attr,left){
 return `<article class="course-row${r.achieved?' is-achieved':''}"><img class="course-track-jacket107" src="/jacket/${r.jacket||r.id}?v=90" width="38" height="38" loading="lazy" decoding="async" alt=""><div class="course-row-main"><b><button type="button" class="course-row-open" ${attr}="${chartKey(r)}"${songTitleLangAttr200(r.title)}>${esc(r.title)}</button></b><small><span class="course-diff-pill107 diff-${r.level_index}">${DIFF[r.level_index]} ${esc(r.level||'—')}</span>定数 ${r.constant?.toFixed(1)??'未知'}${Number.isInteger(r.score)&&r.played!==false?' · '+r.score.toLocaleString():''}</small></div><span class="title-row-left">${left}</span></article>`;
}
function titleSongRow(r){
 const need=homeTitleEntryNeed(r);
 return songGoalRow(r,'data-title-song',r.achieved?'✓ 达成':r.score==null?(r.played?'分数未知':'没打过'):need.gap?'差 '+need.gap.toLocaleString():'还差 '+need.lamp);
}
function renderTitleSongs(){
 const t=activeVersionTrophies().find(t=>String(t.id)===String(trophyDetailId)),root=$('#trophySongProgress');if(!t){root.innerHTML='';return}const progress=versionAchievement(t),name=t.name.split(' of ')[0],status=progress.achieved?'achieved':progress.confirmed?'confirmed':'locked';
 const inDifficulty=progress.entries.filter(r=>trophyDifficulty==='all'||String(r.level_index)===trophyDifficulty),entries=sortTitleEntries(trophyOpenOnly?inDifficulty.filter(r=>!r.achieved):inDifficulty,trophySortDirection,trophyDifficulty==='all'),pages=Math.max(1,Math.ceil(entries.length/16));trophyPage=Math.min(trophyPage,pages);
 root.innerHTML=`<div class="selected-title title-${status}" data-title-state="${status}"><div class="selected-title-art"><h3${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(t.name):''}>${esc(t.name)}</h3>${versionTrophyArt(t,progress.achieved)}</div><div class="selected-title-status"><strong class="title-verdict">${progress.achieved?name+' 已达成':'未达成'}</strong>${progress.confirmed&&!progress.achieved?'<span class="title-confirmation88">紫谱已确认</span>':''}<span>紫谱 ${progress.purpleComplete}/${progress.purpleTotal} · 全难度 ${progress.complete}/${progress.total}</span><div class="mini-track" role="img" aria-label="称号全难度进度 ${progress.complete} / ${progress.total}"><i style="width:${progress.total?progress.complete/progress.total*100:0}%"></i></div>${typeof titleGoalButtonHtml==='function'?titleGoalButtonHtml(t):''}</div></div>${t.progressOnly?'<p class="note version-progress-source">按'+(t.region==='intl'?'国际服':'日服')+' '+esc(gameVersionLabel(t.sourceVersion))+' 曲库统计 BASIC–MASTER，不含 ULTIMA。是否已领取以游戏内为准。</p>':''}<div class="title-song-heading"><label>谱面难度<select id="trophyDifficulty">${[['3','MASTER · 紫谱'],['4','ULTIMA · 黑谱'],['2','EXPERT · 红谱'],['1','ADVANCED · 黄谱'],['0','BASIC · 绿谱'],['all','全部难度 · 紫谱优先']].map(([v,n])=>`<option value="${v}" ${v===trophyDifficulty?'selected':''}>${n}</option>`).join('')}</select></label><button type="button" class="btn small sort-direction" id="trophySortDirection" aria-label="切换版本曲目定数排序方向">${trophySortDirection==='asc'?'↑ 升序':'↓ 降序'}</button></div><div class="title-list-summary"><span>要求 ${[...new Set(inDifficulty.map(r=>r.requirement))].map(esc).join('、')||'—'}，已达成 ${inDifficulty.filter(r=>r.achieved).length}/${inDifficulty.length}</span><label><input type="checkbox" id="trophyOpenOnly" ${trophyOpenOnly?'checked':''}>只看没达成的</label></div><div class="course-rows title-rows">${entries.slice((trophyPage-1)*16,trophyPage*16).map(titleSongRow).join('')||`<p class="note">${inDifficulty.length?'都达成了。':'该称号没有此难度的要求谱面。'}</p>`}</div><div class="group-pagination"><button class="btn small" id="titlePrev" ${trophyPage===1?'disabled':''}>上一页</button><span>${trophyPage} / ${pages}</span><button class="btn small" id="titleNext" ${trophyPage===pages?'disabled':''}>下一页</button></div>`;
 if(typeof bindTitleGoalButton==='function')bindTitleGoalButton(root,renderTitleSongs);$('#trophyDifficulty').onchange=e=>{trophyDifficulty=e.target.value;trophyPage=1;renderTitleSongs()};$('#trophyOpenOnly').onchange=e=>{trophyOpenOnly=e.target.checked;trophyPage=1;renderTitleSongs()};$('#trophySortDirection').onclick=()=>{trophySortDirection=trophySortDirection==='asc'?'desc':'asc';trophyPage=1;renderTitleSongs()};$('#titlePrev').onclick=()=>{trophyPage--;renderTitleSongs()};$('#titleNext').onclick=()=>{trophyPage++;renderTitleSongs()};$$('[data-title-song]').forEach(b=>b.onclick=()=>{const r=versionProgressRows().find(r=>chartKey(r)===b.dataset.titleSong);if(r)detail(r);else toast('当前曲库没有匹配到该要求谱面，暂不判定达成')});
}
function syncQueryControls104(){
 const loading=$('#queryLoading'),message=queryBusy?'读取曲库…':queryError;if(loading&&loading.textContent!==message)loading.textContent=message;
 let retry=$('#retryQueryCatalog');if(queryError&&!retry){retry=document.createElement('button');retry.id='retryQueryCatalog';retry.className='btn small';retry.textContent='重试';retry.onclick=()=>{queryError='';ensureQueryCatalog(true);render();};$('#constantTools').append(retry);}else if(!queryError&&retry)retry.remove();
 if($('#rankingMode'))$('#rankingMode').value=rankingMode;if($('#rankingFilter'))$('#rankingFilter').checked=b50Filtered;
}
function renderQueryTools(){
 ensureQueryCatalog();const root=$('#constantTools'),meta=queryCatalog?.meta;
 const stamp=[libraryRegion,constantVersion,bestRecordsView(),!!meta?.introductoryConstants,meta?.cutoffDate,meta?.unknownConstants].join('|');
 if(root.dataset.query104===stamp&&root.querySelector('#libraryRegion')){syncQueryControls104();return;}
 const priorRank=$('#rankingMode');if(priorRank&&!root.contains(priorRank))root.append(priorRank.closest('label'));root.dataset.query104=stamp;
 const options=CONSTANT_VERSIONS_DESC,isLegacyConstant=Number(constantVersion)<=22500,scopeInfo=ratingScope(libraryRegion,constantVersion);
 if(isLegacyConstant&&rankingMode==='new20')rankingMode='official';
 const regInfo164=typeof parseLibraryRegion164==='function'?parseLibraryRegion164(libraryRegion):{base:libraryRegion==='cn'?'cn':'jp',includeDeleted:libraryRegion==='jp_all'};
 const scopeBar=root.querySelector('#v105ScopeBar'),delWrap=root.querySelector('#includeDeletedWrap164');
 $('#constantTools').innerHTML=`<label>曲库 <select id="libraryRegion" aria-label="曲库"><option value="cn" ${regInfo164.base==='cn'?'selected':''}>国服</option><option value="jp" ${regInfo164.base==='jp'?'selected':''}>日服</option><option value="intl" ${regInfo164.base==='intl'?'selected':''}>国际服</option></select></label><label>定数版本 <select id="constantVersion" aria-label="定数版本">${typeof constantVersionOptionsHtml216==='function'?constantVersionOptionsHtml216(constantVersion):options.map(v=>`<option value="${v.version}" ${v.version===constantVersion?'selected':''}>${esc(versionLabel(v))}</option>`).join('')}</select></label>${bestRecordsView()?`<label>分表 <select id="rankingMode"><option value="official">${isLegacyConstant?'官方旧版 B30':'官方 B50（NEW 20 ＋ OLD 30 分隔）'}</option>${!isLegacyConstant?'<option value="new20">仅 NEW 20（新曲 20 首）</option>':''}<option value="old30">${isLegacyConstant?'仅旧版 B30':'仅 OLD 30（旧曲 30 首）'}</option><option value="mixed30">全曲混合 B30 · 自定义</option><option value="mixed50">全曲混合 B50 · 自定义</option><option value="selection">候补曲 · Selection 10</option></select></label><label class="checkbox-row"><input id="rankingFilter" type="checkbox" ${b50Filtered?'checked':''}>应用当前筛选</label>`:''}${!isLegacyConstant&&scopeInfo.newLabel?`<small class="query-scope-note">NEW 20 · ${scopeInfo.newLabel}${queryCatalog?.meta?.introductoryConstants?' · 历史表未收录的新增谱面使用最新定数':''}</small>`:''}<span id="queryLoading" role="status">${queryBusy?'读取曲库…':esc(queryError)}</span>${queryError?'<button class="btn small" id="retryQueryCatalog">重试</button>':''}`;
 if(delWrap){const verLbl=$('#constantVersion')?.closest('label');if(verLbl)verLbl.after(delWrap);else root.append(delWrap);}
 $('#libraryRegion').onchange=e=>{
  const nextBase=e.target.value;
  const curDel=typeof parseLibraryRegion164==='function'?parseLibraryRegion164(libraryRegion).includeDeleted:false;
  libraryRegion=typeof composeLibraryRegion164==='function'?composeLibraryRegion164(nextBase,curDel):nextBase;
  constantVersion=defaultConstantVersion(nextBase);
  changeQueryCatalog();
 };
 $('#constantVersion').onchange=e=>{constantVersion=Number(e.target.value);changeQueryCatalog();};
 if($('#retryQueryCatalog'))$('#retryQueryCatalog').onclick=()=>{queryError='';ensureQueryCatalog(true);render();};
 if($('#rankingMode')){$('#rankingMode').value=rankingMode;$('#rankingMode').onchange=e=>{rankingMode=e.target.value;page=1;render();};$('#rankingFilter').onchange=e=>{b50Filtered=e.target.checked;page=1;render();};}
 if(meta?.cutoffDate){
  const note=document.createElement('small');note.className='query-scope-note';
  note.textContent=`曲目截至 ${meta.cutoffDate}${meta.unknownConstants?' · '+meta.unknownConstants+' 张谱面定数待核实':''}`;
  root.append(note);
 }
 if(scopeBar)root.append(scopeBar);
}

function renderRecordTools(){
 ensureQueryCatalog();if(Number(constantVersion)<=22500&&rankingMode==='new20')rankingMode='official';
 const tools=$('#recordsTools'),signature='always-recents';
 if(tools.dataset.segments104!==signature){
  const filter=$('#mobileFilterBtn');if(filter&&tools.contains(filter))$('#filterPanel').before(filter);
  const rank=$('#rankingMode');if(rank&&tools.contains(rank))$('#constantTools').append(rank.closest('label'));
  const manual=$('#manualScoreButton');if(manual&&tools.contains(manual))manual.remove();
  tools.innerHTML='<div class="record-segments" role="group" aria-label="乐曲成绩类型">'+[['all','全部成绩'],['b50','B50'],['recents','最近游玩']].map(([id,name])=>'<button class="btn" data-record-view="'+id+'">'+name+'</button>').join('')+'</div>';
  tools.dataset.segments104=signature;
  let entry=manual||$('#manualScoreButton');if(!entry){entry=document.createElement('button');entry.id='manualScoreButton';entry.className='btn manual-entry-button';entry.textContent='手动录入成绩';entry.onclick=()=>manualScoreEditor();}if(!entry.isConnected)tools.append(entry);
  tools.querySelectorAll('[data-record-view]').forEach(b=>b.onclick=()=>{recordsView=b.dataset.recordView;if(recordsView==='all')resetAllRecordsSort();goalKeys=null;page=1;render();});
 }
 if(!$('#manualScoreButton')){const entry=document.createElement('button');entry.id='manualScoreButton';entry.className='btn manual-entry-button';entry.textContent='手动录入成绩';entry.onclick=()=>manualScoreEditor();tools.append(entry);}
 tools.querySelectorAll('[data-record-view]').forEach(b=>{const active=recordsView===b.dataset.recordView;b.classList.toggle('gold',active);b.setAttribute('aria-pressed',String(active));});
}
function renderRankingList(){const cohort=b50Filtered?structural().filter(listFilter):rows,meanRating=arr=>arr.length?opFixed(arr.reduce((s,r)=>s+ratingUnits(r.rating),0)/(arr.length*100),4):'—';let note='',title='',cutoffBadge='';if(tab==='records'&&recordsView==='all'){title='全部乐曲成绩';}else if(tab==='records'&&recordsView==='recents'){list=recentRows().slice(0,50).sort((a,b)=>(Date.parse(b.play_time)||0)-(Date.parse(a.play_time)||0)||a.recentIndex-b.recentIndex);title='最近游玩';note=recentStatusNote(current);}else if(tab==='records'&&(recordsView==='selection'||(recordsView==='b50'&&rankingMode==='selection'))){list=selectionRows();title='候补曲';note='Selection 10 · 潜力列表，不计入B50。';}else{const mode=rankingMode,isLegacyConstant=Number(constantVersion)<=22500,activeScope=ratingScope(libraryRegion==='cn'?'cn':'jp',constantVersion),verMeta=CONSTANT_VERSIONS.find(v=>v.version===Number(constantVersion)),verTag=verMeta?versionLabel(verMeta):'',latestVer=typeof defaultConstantVersion==='function'?(typeof canonicalConstantVersion151==='function'?canonicalConstantVersion151(defaultConstantVersion(libraryRegion)):defaultConstantVersion(libraryRegion)):(libraryRegion==='cn'?24500:25500),canonVer=typeof canonicalConstantVersion151==='function'?canonicalConstantVersion151(constantVersion):Number(constantVersion);if(canonVer<latestVer&&verTag)cutoffBadge=`<span class="b50-cutoff-tag114">截至 ${esc(verTag)}</span>`;if(mode==='mixed30'||mode==='mixed50'){list=customBest(cohort,mode==='mixed30'?30:50,activeScope.version);title='全曲混合 '+(mode==='mixed30'?'B30':'B50');note=`均分：${meanRating(list)}`;}else{if(!b50Selection)setRows();let sourceRows=[];if(isLegacyConstant||mode==='old30'){sourceRows=(b50Selection?.bests||[]).slice();}else if(mode==='new20'){sourceRows=(b50Selection?.new_bests||[]).slice();}else{sourceRows=[...(b50Selection?.bests||[]),...(b50Selection?.new_bests||[])].sort((a,b)=>ratingUnits(b.rating)-ratingUnits(a.rating)||b.rating-a.rating||b.score-a.score);}if(b50Filtered){const f=filterState();list=sourceRows.filter(r=>matchesCategory(r,f)&&listFilter(r));}else{list=sourceRows;}title=isLegacyConstant?'旧版 B30':mode==='new20'?'NEW 20 · 新曲最佳':mode==='old30'?'OLD 30 · 旧曲最佳':'官方 B50';if(isLegacyConstant){note=`均分：${meanRating(list)}`;}else{const oldRows=b50Filtered?list.filter(r=>bestKeys.get(key(r))==='B30'):(b50Selection?.bests||[]),newRows=b50Filtered?list.filter(r=>bestKeys.get(key(r))==='N20'):(b50Selection?.new_bests||[]),o30Avg=meanRating(oldRows),n20Avg=meanRating(newRows),listAvg=meanRating(list);if(mode==='new20'){const fullAvg=meanRating([...(b50Selection?.bests||[]),...(b50Selection?.new_bests||[])]);note=`均分：${listAvg}（New 20 · B50 ${fullAvg}：Old ${o30Avg} + New ${n20Avg}）`;}else if(mode==='old30'){const fullAvg=meanRating([...(b50Selection?.bests||[]),...(b50Selection?.new_bests||[])]);note=`均分：${listAvg}（Old 30 · B50 ${fullAvg}：Old ${o30Avg} + New ${n20Avg}）`;}else{note=`均分：${listAvg}（Old ${o30Avg} + New ${n20Avg}）`;}}}}$('#listTitle').innerHTML=esc(title)+`<small>${list.length} 条</small>`;const isMixedView157=bestRecordsView()&&rankingMode!=='selection'&&(rankingMode==='mixed50'||rankingMode==='mixed30');const mixedToggleHtml157=bestRecordsView()&&rankingMode!=='selection'?`<button type="button" class="btn small b50-mixed-toggle157" id="b50MixedToggleBtn157">${isMixedView157?'返回官方 B50':'查全曲混合 B50'}</button>`:'';const vn=$('#viewNote');vn.innerHTML=note?`<div class="b50-stat-summary"><span class="b50-stat-text">${esc(note)}</span>${mixedToggleHtml157}</div>${cutoffBadge}`:'';vn.hidden=!note;const mixBtn157=$('#b50MixedToggleBtn157');if(mixBtn157)mixBtn157.onclick=()=>{if(typeof window.DeepChuni107?.resetCombo==='function')window.DeepChuni107.resetCombo();rankingMode=isMixedView157?'official':'mixed50';if($('#rankingMode'))$('#rankingMode').value=rankingMode;page=1;render();};for(const id of ['listHeader','searchRow','selectedFilters','cards','pagination'])$('#'+id).hidden=false;if(!(tab==='records'&&recordsView==='all'&&String($('#sortSelect')?.value||'').startsWith('sample_')))renderCards();
}
const recentOriginal=recentRows;recentRows=function(){return recentOriginal().map(r=>({...r,rating:(r.level_index!==5&&Number.isFinite(r.score)&&Number.isFinite(r.constant))?rating(r.constant,r.score,typeof constantVersion!=='undefined'?constantVersion:undefined):null,op:(r.level_index!==5&&Number.isFinite(r.score)&&Number.isFinite(r.constant))?power(r.constant,r.score,r.score===1010000?'alljusticecritical':r.full_combo):null}))};
// A chart counts toward player OP when it is its song's representative (playerOPProgressRows).
function isChartCountedInPlayerOP(r,allCharts){
  if(!r||!isPlayerOPChart(r)||r.opLocked)return false;
  if(typeof getRowsDerived104==='function'&&allCharts===rows)return getRowsDerived104(allCharts).countedKeys.has(chartKey(r));
  const chosen=playerOPProgressRows((Array.isArray(allCharts)?allCharts:[]).filter(x=>x?.id===r.id))[0];
  return !!chosen&&chartKey(chosen)===chartKey(r);
}
const lowerDiffHigherOPCache146=new WeakMap();
const OP_INV_DIFF_SHORT146=['绿','黄','红','紫','黑'];
function lowerDiffHigherOPIndex146(allCharts){
  if(!Array.isArray(allCharts)||!allCharts.length)return new Map();
  const cached=lowerDiffHigherOPCache146.get(allCharts);
  if(cached)return cached;
  const bySong=new Map();
  const eligible=typeof isPlayerOPChart==='function'?isPlayerOPChart:(x=>x&&!x.unmatched&&x.level_index>=0&&x.level_index<5);
  for(const x of allCharts){
    if(!eligible(x)||x.opLocked)continue;
    let arr=bySong.get(x.id);
    if(!arr){arr=[];bySong.set(x.id,arr);}
    arr.push(x);
  }
  const result=new Map();
  for(const [songId,charts] of bySong){
    if(charts.length<2)continue;
    let topChart=charts[0],bestEarned=null;
    for(const c of charts){
      if(c.level_index>topChart.level_index)topChart=c;
      if(Number.isFinite(c.op)&&c.op>0){
        if(!bestEarned||c.op>bestEarned.op+1e-7||(Math.abs(c.op-bestEarned.op)<=1e-7&&c.level_index>bestEarned.level_index)){
          bestEarned=c;
        }
      }
    }
    if(!bestEarned||bestEarned.level_index>=topChart.level_index)continue;
    const topOP=(Number.isFinite(topChart.op)&&topChart.op>0)?topChart.op:0;
    if(bestEarned.op<=topOP+1e-7)continue;
    const lowTag=OP_INV_DIFF_SHORT146[bestEarned.level_index]||DIFF[bestEarned.level_index]||'低难';
    const highTag=OP_INV_DIFF_SHORT146[topChart.level_index]||DIFF[topChart.level_index]||'高难';
    const lowStr=opFixed(bestEarned.op,3);
    const highStr=topOP>0?(highTag+' '+opFixed(topOP,3)):(highTag+'未打');
    result.set(songId,{
      songId,
      lowChart:bestEarned,
      highChart:topChart,
      lowOP:bestEarned.op,
      highOP:topOP,
      gap:bestEarned.op-topOP,
      type:`diff${bestEarned.level_index}_over_${topChart.level_index}`,
      label:`${lowTag}超${highTag} · ${lowTag} OP ${lowStr} ＞ ${highStr}`,
      short:`${lowTag}超${highTag} (${lowTag} ${lowStr} ＞ ${highStr})`
    });
  }
  lowerDiffHigherOPCache146.set(allCharts,result);
  return result;
}
function lowerDiffHigherOPInfo146(r,allCharts){
  if(!r||r.level_index===5)return null;
  return lowerDiffHigherOPIndex146(allCharts).get(r.id)||null;
}
if(typeof window!=='undefined'){
  window.lowerDiffHigherOPIndex146=lowerDiffHigherOPIndex146;
  window.lowerDiffHigherOPInfo146=lowerDiffHigherOPInfo146;
}
function detectScoreInversion(r,allCharts){
  const sameSong=allCharts.filter(x=>x.id===r.id&&isPlayerOPChart(x));
  const exp=sameSong.find(x=>x.level_index===2),mas=sameSong.find(x=>x.level_index===3),ult=sameSong.find(x=>x.level_index===4);
  const expOP=(exp&&Number.isFinite(exp.op)&&exp.op>0)?exp.op:0;
  const masOP=(mas&&Number.isFinite(mas.op)&&mas.op>0)?mas.op:0;
  const ultOP=(ult&&Number.isFinite(ult.op)&&ult.op>0)?ult.op:0;
  if(ult&&masOP>0&&masOP>ultOP){
    if(r.level_index===3||r.level_index===4){
      const masStr=opFixed(masOP,3),ultStr=ultOP>0?('黑 '+opFixed(ultOP,3)):'黑未打';
      return {type:'mas_over_ult',label:`紫超黑 · 紫 OP ${masStr} ＞ ${ultStr}`,short:`紫超黑 (紫 ${masStr} ＞ ${ultStr})`};
    }
  }
  if(mas&&expOP>0&&expOP>masOP){
    if(r.level_index===2||r.level_index===3){
      const expStr=opFixed(expOP,3),masStr=masOP>0?('紫 '+opFixed(masOP,3)):'紫未打';
      return {type:'exp_over_mas',label:`红超紫 · 红 OP ${expStr} ＞ ${masStr}`,short:`红超紫 (红 ${expStr} ＞ ${masStr})`};
    }
  }
  const genInv=lowerDiffHigherOPInfo146(r,allCharts);
  if(genInv&&(r.level_index===genInv.lowChart.level_index||r.level_index===genInv.highChart.level_index)){
    return {type:genInv.type,label:genInv.label,short:genInv.short};
  }
  return null;
}
const renderCardsPrevious=renderCards;renderCards=function(){
  renderCardsPrevious();
 const cardsRoot=$('#cards'),isB50=bestRecordsView(),isRecents=tab==='recents'||(tab==='records'&&recordsView==='recents'),isLegacyConstant=Number(constantVersion)<=22500,visibleRows=cardsRoot?.__rowMap85,sliceRows=cardsRoot?.__sliceRows;
  const pageSize=isB50?50:(typeof recordPageSize222!=='undefined'&&recordPageSize222==='all'?Math.max(1,list.length):(Number(typeof recordPageSize222!=='undefined'?recordPageSize222:24)||24));
  const formatRecentTime=ts=>{
    if(!ts)return '游玩时间未知';
    const d=new Date(ts);
    if(Number.isNaN(d.getTime()))return String(ts).slice(0,16);
    const pad=n=>String(n).padStart(2,'0');
    return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };
  $$('#cards .scorecard').forEach((el,i)=>{
    const k=el.dataset.key,idx=Number(el.dataset.rowIndex);
    const r=(Number.isInteger(idx)&&sliceRows?.[idx])||(!isRecents&&visibleRows?.get(k))||list.find(x=>key(x)===k)||rows.find(x=>key(x)===k);
    const badges=[];
    if(['b50','records','recents'].includes(tab)){
      const placeNum=isB50?(i+1):((page-1)*pageSize+i+1);
      badges.push(`<b class="record-place">#${placeNum}</b>`);
      if(isRecents&&r){
        const trLabel=Number.isInteger(Number(r.track))&&Number(r.track)>0?` · T${Number(r.track)}`:'';
        badges.push(`<span class="recent-time-badge" title="游玩时间">${esc(formatRecentTime(r.play_time))}${trLabel}</span>`);
      }
      if(isB50&&(rankingMode==='official'||rankingMode==='old30'||rankingMode==='new20')){
        if(!isLegacyConstant){
          const grp=bestKeys.get(k)||(rankingMode==='new20'?'NEW 20':rankingMode==='old30'?'OLD 30':'');
          const isNew=grp==='NEW 20'||grp==='N20';
          const label=isNew?'NEW 20':'OLD 30';
          const cls=isNew?'group-new':'group-old';
          badges.push(`<span class="b50-group ${cls}">${label}</span>`);
        }
      }
    }
    if(r){
      if(r.level_index===5){
        el.classList.add('is-we-card142');
      }else if(!isRecents){
        const inversion=detectScoreInversion(r,rows);
        if(inversion){
          // Not having played the higher chart is a plain fact; red is for a played one that is worth less.
          const unplayed=inversion.short.match(/[^ ]未打/)?.[0];
          if(!unplayed)el.classList.add('op-score-inversion');
          badges.push(unplayed?`<span class="op-unplayed-tag" title="${esc(inversion.label)}">${unplayed}</span>`:`<span class="op-inversion-badge" title="${esc(inversion.label)} · 推荐推分">★ ${esc(inversion.short)}</span>`);
        }
        if(playerOPSelected()){
          const isCounted=isChartCountedInPlayerOP(r,rows);
          if(!isCounted){
            el.classList.add('op-not-counted');
            badges.push(`<span class="op-not-counted-tag" title="同曲已有更高 OP 的谱面，本谱面不计入玩家 OP">未计入 OP</span>`);
          }
        }
      }
    }
    if(badges.length){
      el.classList.add('has-badge-row');
      el.insertAdjacentHTML('afterbegin',`<div class="scorecard-badge-row">${badges.join('')}</div>`);
    }
  });
};
function groupedCohorts(cohort,dimension){const groups=new Map();for(const r of cohort){const v=String(dimension==='diff'?r.level_index:dimension==='version'?r.version:dimension==='genre'?(typeof normalizeGenreKey108==='function'?normalizeGenreKey108(r.genre):r.genre):dimension==='constant'?(Number.isFinite(r.constant)?r.constant.toFixed(1):'未知定数'):dimension==='completion'?(r.full_combo||'未FC'):dimension==='status'?(r.played?'played':'unplayed'):r.level);if(!groups.has(v))groups.set(v,[]);groups.get(v).push(r)}return [...groups].sort(([a],[b])=>compareCategoryValues(a,b,dimension,categorySortDirection));}
let categoryGroupRender109=null;
function renderGroups(){
 $('#categorySortDirection').textContent=categorySortDirection==='asc'?'↑ 升序':'↓ 降序';
 const host=$('#categoryCards'),dimension=$('#categoryBy').value,pool=filteredProgressCharts(),personal=selectedOPScope(),previous=categoryGroupRender109;
 if(!$('#categoryBy option[value="constant"]'))$('#categoryBy').insertAdjacentHTML('beforeend','<option value="constant">定数</option><option value="completion">FC / AJ状态</option>');
 const samePool=previous?.rows===rows&&previous.pool.length===pool.length&&pool.every((row,index)=>row===previous.pool[index]);
 const sameGrouping=samePool&&previous.dimension===dimension&&previous.direction===categorySortDirection;
 const groups=sameGrouping?previous.groups:groupedCohorts(pool,dimension);
 const pages=Math.max(1,Math.ceil(groups.length/8));
 groupPage=Math.min(groupPage,pages);
 const signature=[dimension,categorySortDirection,groupPage,personal,libraryRegion,constantVersion].join(':');
 if(sameGrouping&&previous.catalog===catalog&&previous.signature===signature&&host.firstElementChild)return;
 categoryGroupRender109={rows,pool,catalog,dimension,direction:categorySortDirection,groups,signature};
 const visibleGroups=groups.slice((groupPage-1)*8,groupPage*8);
 const representatives101=personal?(typeof getRowsDerived104==='function'?getRowsDerived104(rows).repBySong:new Map(playerOPProgressRows(rows).map(r=>[String(r.id),r]))):null;
 host.className='categorycards composite-groups';
 host.innerHTML=visibleGroups.map(([v,g])=>{
  const isWEGroup=(dimension==='diff'&&v==='5')||(g.length>0&&g.every(r=>r.level_index===5));
  const label=dimension==='diff'?DIFF[v]:dimension==='version'?(v==='null'?"WORLD'S END":versionLabel(catalog.versions.find(x=>String(x.version)===v))):dimension==='genre'?(typeof genreDisplayLabel108==='function'?genreDisplayLabel108(v):v):dimension==='status'?(v==='played'?'已游玩':'未游玩'):dimension==='level'?(isWEGroup?v:'LV '+v):dimension==='constant'?'定数 '+v:v;
  if(isWEGroup){
   const weCohort=g.filter(r=>r.level_index===5),s=calculateProgress(weCohort,false);
   return `<article class="composite-folder is-we-no-op142" data-op-tier="we"><div class="folder-head"><h3>${esc(label)}</h3><button class="btn small" data-open-group="${esc(v)}">查看谱面</button></div><div class="folder-op we-folder-meta142"><span class="we-badge105">WORLD'S END</span><span>WORLD'S END · ${s.n} 谱面 · ${s.played} 已游玩 · 不计入 OP</span></div>${progressPlates(s)}</article>`;
  }
  const cohort=personal?playerOPContributionRows101(g,rows,representatives101):opEligible(g),s=calculateProgress(cohort,personal),opTone=typeof opPctTier128==='function'?opPctTier128(s.pct,s.n):'white';
  return `<article class="composite-folder" data-op-tier="${opTone}"><div class="folder-head${dimension==='level'?' has-level-export102':''}"><h3>${esc(label)}</h3>${dimension==='level'?`<button type="button" class="btn small level-score-list102" data-export-level102="${esc(v)}" aria-label="导出 LV ${esc(v)} 分数表"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 3.5h8a2 2 0 0 1 2 2v11H4v-11a2 2 0 0 1 2-2Z"/><path d="M7 7h6M7 10h6M7 13h3"/></svg>导出分数表</button>`:''}<button class="btn small" data-open-group="${esc(v)}">查看谱面</button></div><div class="folder-op"><strong class="op-pct-tone128 op-tone-${opTone}" data-op-tier="${opTone}">${s.missing&&!s.unknownConstants?'≥ ':''}${!s.n||s.unknownConstants&&!s.max?'—':opFixed(s.pct)+'%'}</strong><span>${s.unknownConstants?'仅计已知定数 · ':''}${s.played?`${s.personal?'玩家 OP':'全谱面 OP'} ${opFixed(s.op,4)} / ${opFixed(s.max,4)} · ${s.n} 谱面`:s.n?`理论 OP ${opFixed(s.max,4)} · ${s.n} 谱面未游玩`:'没有计入玩家 OP 的谱面'}</span></div>${s.played?gemBar(gemSegment(s.op,s.max,opVisualClass(s.pct),'OP'),s.pct,'OP '+opFixed(s.pct)+'%')+progressPlates(s):''}</article>`;
 }).join('')||'<p>没有符合条件的分类</p>';
 host.insertAdjacentHTML('beforeend',`<div class="group-pagination"><button class="btn small" id="groupPrev" ${groupPage===1?'disabled':''}>上一页</button><span>${groupPage} / ${pages}</span><button class="btn small" id="groupNext" ${groupPage===pages?'disabled':''}>下一页</button></div>`);
 host.querySelectorAll('[data-export-level102]').forEach(b=>b.onclick=()=>openLevelScoreList102(b.dataset.exportLevel102));
 $('#groupPrev').onclick=()=>{groupPage--;renderGroups()};
 $('#groupNext').onclick=()=>{groupPage++;renderGroups()};
 $('#categoryBy').onchange=()=>{groupPage=1;renderGroups()};
 const byGroup=new Map(visibleGroups);
 host.querySelectorAll('[data-open-group]').forEach(button=>{
  button.onclick=()=>{goalKeys=new Set(byGroup.get(button.dataset.openGroup).map(key));goto('all');};
 });
}
const oldProgressPlates=progressPlates;
progressPlates=function(s,opts){const marks=completionMarks(s),names={fullcombo:['ALL FC','FULL COMBO','gold'],alljustice:['ALL AJ','ALL JUSTICE','platinum'],alljusticecritical:['ALL AJC','ALL JUSTICE CRITICAL','burst'],sssp:['ALL SSS+','PERFECT RANK','rainbow'],sss:['ALL SSS','SUPERIOR RANK','platinum'],ssp:['ALL SS+','SUPER RANK','gold'],ss:['ALL SS','HIGH RANK','silver'],sp:['ALL S+','RANK COMPLETE','plain'],s:['ALL S','RANK COMPLETE','plain']};let index=0;return oldProgressPlates(s,opts).replace(/<strong class="achievement-banner[\s\S]*?<\/strong>/g,()=>{const mark=index++===0&&marks.combo?marks.combo:marks.rank;if(!mark)return '';const [label,caption,effect]=names[mark];return `<strong class="achievement-banner award-plaque award-${effect}" role="group" aria-label="${label}"><i aria-hidden="true">✦</i><span>${label}<small>${caption}</small></span><i aria-hidden="true">✦</i></strong>`});};
const TAB_DIALOGUES={"profile": ["欢迎回来，今天想挑战哪首歌？", "先看看新成绩，再选个小目标吧。", "打歌累了记得休息，喝口水再继续。"], "records": ["点开谱面可以查看详情，也能修改已记录的成绩。", "想找某首歌？曲名、曲师、谱师、别名和拼音都可以搜。"], "op": ["切换等级或难度，看看哪一部分还可以补。", "试试补 OP，找找还没完成的目标。"], "versions": ["选个版本，看看还差哪些谱面。", "版本称号的完成条件可以展开查看。"], "leaderboard": ["看看高手们的成绩分布，也看看自己现在的排位吧。"], "community": ["这里可以参考公开样本的成绩分布。", "有想交流的事，来许愿箱聊聊吧。"], "calculator": ["输入定数和分数，算算单谱收益。", "先选一首歌，也能直接带入定数。"], "games": ["每日 DeepChallenge 已备好，来测测你的中二节奏功底吧！"]};
const ACTIVE_TAB_DIALOGUES=TAB_DIALOGUES;
const ACTIVE_TAP_DIALOGUES=["我在，今天打歌顺利吗？", "要不要试试随机抽曲？", "有想要的功能，可以写进许愿箱。", "别忘了同步刚打出的新成绩。", "大肥鹅 陪你一起记下进步。", "打歌累了，记得放松一下手腕。", "慢慢来，先选个适合今天的小目标。", "先休息一下，等会儿再挑战也来得及。"];
let lastPartnerTapTime=0,partnerTapStreak=0;
function speakPartner(text,duration=3400){const bubble=$('#partnerBubble');if(!bubble)return;bubble.textContent=text;clearTimeout(mascotTimer);const readDuration=Math.max(duration,Math.min(8500,2400+(text?text.length*120:0)));mascotTimer=setTimeout(()=>{if($('#partnerBubble'))$('#partnerBubble').textContent='';},readDuration);}

function setupRefactor(){
 $('#cards').after($('#dataHealth'));setupOPMode();applyOPModeUI();
 if(!siteUser&&!manualScores.length){try{const saved=JSON.parse(sessionStorage.getItem('chuni-guest-manual-scores')||'[]');if(Array.isArray(saved)&&saved.length)manualScores=saved;}catch{}}
 for(const id of ['calcConstant','calcScore'])$('#'+id).addEventListener('input',ratingCalculator);
 $('#sortDirection').onclick=()=>{scoreSortDirection=scoreSortDirection==='asc'?'desc':'asc';localStorage.setItem('chuni-score-direction',JSON.stringify(scoreSortDirection));page=1;render()};
 $('#categorySortDirection').onclick=()=>{categorySortDirection=categorySortDirection==='asc'?'desc':'asc';groupPage=1;renderGroups()};
 const exportCatOpBtn=$('#exportCategoryOpBtn151');
 if(exportCatOpBtn){
  exportCatOpBtn.onclick=()=>{
   const dim=$('#categoryBy')?.value||'level';
   const modeMap={level:'cat-level',constant:'cat-const',genre:'cat-genre',version:'cat-version'};
   const opMode=modeMap[dim]||'cat-level';
   openShareExport('op-report',{opMode,full:typeof playerOPSelected==='function'?!playerOPSelected():false});
  };
 }
 const nav=$$('.tabs [data-tab]');
 nav.forEach(b=>b.onclick=()=>{
  goalKeys=null;page=1;const newTab=b.dataset.tab;tab=newTab;
  if(tab==='records'){recordsView='all';resetAllRecordsSort();}
  if(['records','op'].includes(tab)){if(!['player','total'].includes(opAggregation)){opAggregation='player';try{localStorage.setItem('chuni-op-mode',JSON.stringify('player'));}catch{}}applyOPModeUI();}
  document.body.classList.remove('filter-open');render();
  const pool=TAB_DIALOGUES[newTab];
  if(pool&&pool.length)speakPartner(pool[Math.floor(Math.random()*pool.length)],3600);
 });
 function isCurrentDirectSource237(){
  if(!current||current.empty)return false;
  if(current.meta?.provider==='DeepChuni 直连'||current.provider==='direct')return true;
  if(current.sourceId&&Array.isArray(cloudSources)){
   const matched=cloudSources.find(s=>String(s.id)===String(current.sourceId));
   if(matched?.provider==='direct')return true;
  }
  return false;
 }
 function openDirectSyncGuide237(){
  show('bindDialog');
  const dlg=$('#bindDialog');
  if(!dlg||!dlg.open)return;
  openBindMethod('direct');
  if(typeof refreshDirectSyncUI224==='function')refreshDirectSyncUI224();
  const box=dlg.querySelector('.direct-cloud-box226')||dlg.querySelector('.direct-sync-card224');
  const genBtn=dlg.querySelector('#directGenCloudBtn226');
  requestAnimationFrame(()=>{
   if(box){
    box.scrollIntoView({behavior:'smooth',block:'start'});
    box.classList.remove('is-direct-focus237');
    void box.offsetWidth;
    box.classList.add('is-direct-focus237');
    setTimeout(()=>box.classList.remove('is-direct-focus237'),2400);
   }
   if(genBtn)genBtn.focus({preventScroll:true});
  });
 }
 window.isCurrentDirectSource237=isCurrentDirectSource237;
 window.openDirectSyncGuide237=openDirectSyncGuide237;
 const triggerGlobalSync181=()=>{
  if(current?.loadFailed)return current.loadFailed.retry();
  if(isCurrentDirectSource237())return openDirectSyncGuide237();
  const target=typeof preferredQuickSyncSource==='function'?preferredQuickSyncSource():null;
  if(target)return syncCloud(target.id);
  return current.sourceId&&!['CSV 导入','JSON 导入'].includes(current.meta?.provider)?syncCloud(current.sourceId):show('bindDialog');
 };
 window.triggerGlobalSync181=triggerGlobalSync181;
 $('#globalSync').onclick=triggerGlobalSync181;
 $('#categoryBy').onchange=()=>{groupPage=1;renderGroups()};
 const partner=$('#partnerTalk'),bubbleEl=$('#partnerBubble');
 if(bubbleEl)bubbleEl.onclick=()=>partner?.click();
 if(partner)partner.onclick=()=>{
  const now=Date.now();
  if(now-lastPartnerTapTime<1800)partnerTapStreak++;
  else partnerTapStreak=1;
  lastPartnerTapTime=now;
  const pool=partnerTapStreak>5?['哈哈，我在呢。','手指热身好了，去挑首喜欢的歌吧。']:ACTIVE_TAP_DIALOGUES;
  const line=pool[Math.floor(Math.random()*pool.length)];
  speakPartner(line);
  partner.classList.remove('mascot-tap');void partner.offsetWidth;partner.classList.add('mascot-tap');
 };
}
const installOld=installFeatureControls;
installFeatureControls=function(){installOld();setupRefactor()};
const syncOld=syncCloud;
syncCloud=async function(id){
 if(syncBusy)return;
 syncBusy=true;syncMessage='正在同步数据源最新成绩…';render();
 const sleep181=ms=>new Promise(r=>setTimeout(r,ms));
 try{
  const prevTarget=current?.sourceId===id?current:accounts.find(x=>x.sourceId===id);
  const prevMeta=(cloudSources||[]).find(s=>String(s.id)===String(id));
  const prevSyncedAt=Number(prevMeta?.syncedAt||0);
  const previous=new Map((prevTarget?.scores||[]).map(r=>[key(r),r]));
  let data=null;
  for(let attempt=0;attempt<2;attempt++){
   try{
    data=await api('/api/sources/'+id+'/sync',{method:'POST',body:'{}'});
    break;
   }catch(err){
    const code=String(err?.code||'');
    const isBusy=code==='SOURCE_BUSY'||/正在同步/.test(err?.message||'');
    const isTransient=attempt===0&&(['LXNS_NETWORK','FISH_NETWORK','LXNS_QUEUE','LXNS_TRANSIENT_REFRESH','FISH_TRANSIENT_REFRESH','INVALID_JSON'].includes(code)||[502,503,504].includes(err?.status));
    if(isBusy&&attempt===0){
     syncMessage='后台正在同步，请稍等…';render();
     await sleep181(2400);
     const st=await api('/api/sources/'+encodeURIComponent(id)+'/sync-status').catch(()=>null);
     if(st&&Number(st.syncedAt||0)>prevSyncedAt&&st.status==='ready'){
      data=await api('/api/sources/'+encodeURIComponent(id),{_fresh:true});
      break;
     }
     continue;
    }
    if(isTransient){
     syncMessage='连接不稳定，正在重试…';render();
     await sleep181(1200);
     continue;
    }
    throw err;
   }
  }
  const changes=prevTarget?data.scores.filter(r=>!previous.has(key(r))||JSON.stringify(previous.get(key(r)))!==JSON.stringify(r)).length:data.scores.length;
  const a={...data,key:'cloud-'+id,time:Date.now()};
  accounts=accounts.filter(x=>x.sourceId!==id);accounts.push(a);
  upstreamFallbackState198=null;
  captureSyncDiff198(prevTarget,a,id);
  const syncedAvatar=data.meta?.characterAvatar,charaNote=syncedAvatar?.matched&&prevTarget&&prevTarget.preferences?.avatar!==syncedAvatar.avatarId&&data.preferences?.avatar===syncedAvatar.avatarId?` · 角色头像已切换为「${data.meta.characterAvatar.avatarName}」`:'';
  const unlockCount180=(data.autoUnlockedSongs?.length||0)+(data.autoUnlockedCharts?.length||0);
  const unlockNote180=unlockCount180?` · 已自动解禁 ${unlockCount180} 项`:'';
  syncMessage=`同步完成（${data.meta?.provider||'云端'}）· 更新 ${changes} 条 · ${safeDate(data.meta?.readAt||new Date().toISOString())}${charaNote}${unlockNote180}`;
  activate(a);await refreshSession();
 }catch(e){
  const needReauth=/REAUTHORIZE|ACCESS_EXPIRED|IDENTITY/.test(String(e?.code||''))||/重新授权/.test(e?.message||'');
  const prevMeta=(cloudSources||[]).find(s=>String(s.id)===String(id));
  upstreamFallbackState198={sourceId:id,provider:prevMeta?.provider==='fish'?'水鱼查分器':prevMeta?.provider==='lxns'?'落雪查分器':(current?.meta?.provider||'数据源'),message:e?.message||'连接失败，请过几分钟再试',needReauth,time:Date.now()};
  syncMessage=needReauth?('同步失败：'+e.message+'（请点击右上角账号 → 重新授权）'):('同步失败：'+e.message+'；已保留上次成绩');
  toast(syncMessage);
 }finally{syncBusy=false;render();}
};
init();
// Remote title art degrades to styled net-title-plate; it never leaves a broken badge or bare text.
document.addEventListener('error',event=>{
  const image=event.target;
  // Character art comes from upstream; without it the avatar and partner show the default penguin.
  if(image instanceof HTMLImageElement&&(['avatar','partnerArt'].includes(image.id)||image.classList.contains('avatar-head138'))){
    const fallback=(image.id==='partnerArt'?themeURL:themeHeadURL)('penguin-regeneration');
    if(image.getAttribute('src')!==fallback)image.src=fallback;
    return;
  }
  if(image instanceof HTMLImageElement&&image.getAttribute('src')?.startsWith('/game-art/trophy/')){
    const text=document.createElement('div');
    const name=image.alt||'称号';
    const color=trophyColor({name,color:''});
    text.className='net-title-plate title-color-'+color;
    text.innerHTML=`<span class="net-title-text"><span class="net-title-track108"${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(name):''}>${esc(name)}</span></span>`;
    const banner=image.closest('.home-trophy-banner108');
    const host=(banner||image).parentElement;
    (banner||image).replaceWith(text);
    if(host)updateTrophyMarquee108(host);
  }
},true);

function ratingCalculator(){
 const constant=$('#calcConstant').value.trim(),score=$('#calcScore').value.trim(),c=Number(constant),s=Number(score),root=$('#ratingResult');
 if(!constant||!score||!Number.isFinite(c)||c<1||c>17||!Number.isInteger(s)||s<0||s>1010000){root.textContent='请输入有效定数和分数';return;}
 const isPL=typeof isParadiseLostRating120==='function'&&isParadiseLostRating120(constantVersion);
 const rawVal=isPL&&typeof ratingRawParadiseLost120==='function'?Math.max(0,ratingRawParadiseLost120(c,s)):rating(c,s,constantVersion);
 const floorVal=typeof ratingFloor==='function'?ratingFloor(rating(c,s,constantVersion)):Math.floor(Math.max(0,rawVal)*100+1e-7)/100;
 root.innerHTML=`<strong>${fixed(floorVal,2)}</strong> <span class="calculator-result-detail">${isPL?'PARADISE LOST 规则，SSS 封顶 · ':''}精确到 ${fixed(rawVal,4)}</span>`;
}

function resetAllRecordsSort(){scoreSortDirection='desc';if($('#sortSelect'))$('#sortSelect').value='rating';}
let lastCnScheduleEpoch180=releaseEpoch('cn');
function syncQueryCatalogEpoch180(){
 const cur=releaseEpoch('cn');
 if(cur===lastCnScheduleEpoch180)return cur;
 lastCnScheduleEpoch180=cur;
 for(const k of [...queryCatalogCache.keys()]){if(k.startsWith('cn'))queryCatalogCache.delete(k);}
 if(queryCatalog?.meta?.libraryRegion?.startsWith('cn'))queryCatalog=null;
 if(typeof boardVerifyCache108==='object'&&boardVerifyCache108){boardVerifyCache108={key:'',value:'none'};}
 return cur;
}
function changeQueryCatalog(opts={}){versionCatalogError='';try{localStorage.setItem('chuni-constant-version',String(constantVersion));}catch{}if(opts?.persist!==false&&typeof persistActiveSourceCatalogPref==='function')persistActiveSourceCatalogPref();if(typeof applyVisualTheme==='function')applyVisualTheme();queryCatalog=null;queryBusy=false;queryError='';activeQueryKey='';queryRequestId++;goalKeys=null;page=1;render();}
async function catalogQuery(region,version,extra=''){return unpackCatalog(await api('/api/catalog/query?region='+region+'&constantVersion='+version+extra+'&cols=1'));}
async function chunirecQuery(rev=''){const data=await api('/api/community/chunirec?'+(rev?'v='+encodeURIComponent(rev)+'&':'')+'cols=1');return Array.isArray(data.charts)?data:{...data,charts:unpackRows(data.charts)};}
async function fetchQueryCatalog(region,version){
 const sched180=syncQueryCatalogEpoch180();
 const baseRev=typeof buildRev105==='function'?buildRev105():(typeof BUILD_INFO==='object'&&BUILD_INFO?.appRevision?BUILD_INFO.appRevision:'139');
 const rev=region.startsWith('cn')&&sched180?baseRev+'-'+sched180:baseRev;
 const k=region+':'+version,cached=queryCatalogCache.get(k);
 if(cached)return cached;
 const weParam=region.startsWith('cn')?'&withWe=1':'';
 const data=await catalogQuery(region,version,weParam+'&rev='+encodeURIComponent(rev));
 if(data?.meta?.version!==version||data.meta.libraryRegion!==region||!Array.isArray(data.songs))throw Error('曲库与版本不一致');
 data.meta.queryKey=k;queryCatalogCache.set(k,data);return data;
}
function ensureQueryCatalog(force=false){
 syncQueryCatalogEpoch180();
 const region=libraryRegion,version=constantVersion,k=region+':'+version;if(queryCatalog?.meta.queryKey===k)return;
 if(!force&&queryBusy&&activeQueryKey===k||!force&&queryError&&activeQueryKey===k)return;
 if(queryCatalogCache.has(k)){queryCatalog=queryCatalogCache.get(k);queryBusy=false;queryError='';return;}
 const request=++queryRequestId;activeQueryKey=k;queryBusy=true;queryError='';
 fetchQueryCatalog(region,version).then(data=>{if(request!==queryRequestId)return;queryCatalog=data;queryBusy=false;queryError='';render();}).catch(e=>{if(request!==queryRequestId)return;queryBusy=false;queryError=e.message;queryCatalog=null;render();}).then(()=>document.dispatchEvent?.(new CustomEvent('chuni:profile-data')));
}
async function manualScoreEditor(initial=null){
 const owner=siteUser?.id||'guest';let dialog=$('#manualScoreDialog');if(!dialog){dialog=document.createElement('dialog');dialog.id='manualScoreDialog';dialog.className='manual-score-dialog';dialog.setAttribute('aria-label','手动录入成绩');document.body.append(dialog);}
 dialog.innerHTML='<form method="dialog" class="dialoghead"><h2>手动录入成绩</h2><button class="textbtn">关闭</button></form><p id="manualLoading" role="status">读取日服曲库…</p>';if(typeof DialogStack!=='undefined')DialogStack.open(dialog);else dialog.showModal();
 try{
  const jpVer=typeof defaultConstantVersion==='function'?defaultConstantVersion('jp'):25500;
  const jpKey='jp:'+jpVer,data=queryCatalogCache.get(jpKey)||await catalogQuery('jp',jpVer);data.meta.queryKey=jpKey;queryCatalogCache.set(jpKey,data);
  if(siteUser&&siteUser.id!==owner){dialog.close();return;}
  const cnIds=new Set(baseCatalog.songs.filter(s=>!s.disabled).map(s=>s.id)),allSongs=data.songs;let selected=initial?.id||null;
  const existing=()=>manualScores.find(r=>r.id===Number($('#manualSong').value)&&r.level_index===Number($('#manualDifficulty').value));
  dialog.innerHTML=`<form method="dialog" class="dialoghead"><h2>手动录入成绩</h2><button class="textbtn">关闭</button></form>${!siteUser?'<p class="note" style="color:var(--ds-accent-text);font-weight:700">访客 / 演示模式下，手动成绩保存在这台设备上。登录后可将新记录保存到账号。</p>':''}<label for="manualSearch">搜索曲名 / 曲师 / ID</label><input id="manualSearch" type="search" placeholder="输入日服曲目名称"><label class="checkbox-row"><input id="manualJPOnly" type="checkbox" ${!initial||!cnIds.has(initial.id)?'checked':''}>仅显示国服没有的曲目</label><label for="manualSong">乐曲</label><select id="manualSong" size="5" aria-label="手动录入乐曲"></select><label for="manualDifficulty">谱面难度</label><select id="manualDifficulty"></select><div class="manual-inputs"><label>分数<input id="manualScore" type="number" min="0" max="1010000" step="1" placeholder="0～1010000" required></label><label>达成标记<select id="manualCombo"><option value="">无 FC</option><option value="fullcombo">FC</option><option value="alljustice">AJ</option><option value="alljusticecritical">AJC</option></select></label></div><p id="manualScoreStatus" role="status"></p><div class="manual-actions"><button class="btn gold" id="saveManualScore">保存成绩</button><button class="btn" id="removeManualScore" hidden>移除手动成绩</button></div>`;
  const fillScore=()=>{const saved=existing(),source=current.scores?.find(r=>r.id===Number($('#manualSong').value)&&r.level_index===Number($('#manualDifficulty').value));$('#manualScore').value=saved?.score??source?.score??(initial?.id===Number($('#manualSong').value)&&initial?.level_index===Number($('#manualDifficulty').value)?initial.score:'');$('#manualCombo').value=saved?.full_combo??source?.full_combo??'';$('#removeManualScore').hidden=!saved;};
  const fillDifficulties=()=>{const song=allSongs.find(s=>s.id===Number($('#manualSong').value));$('#manualDifficulty').innerHTML=(song?.difficulties||[]).map(d=>`<option value="${d.difficulty}">${DIFF[d.difficulty]} ${esc(d.level)}</option>`).join('');$('#manualDifficulty').value=String(song?.difficulties.some(d=>d.difficulty===(initial?.level_index??3))?initial?.level_index??3:song?.difficulties[0]?.difficulty??'');fillScore();};
  const search=()=>{const rawQ=$('#manualSearch').value,pool=allSongs.filter(s=>!$('#manualJPOnly').checked||!cnIds.has(s.id));const songs=typeof rankMusicSearch104==='function'?rankMusicSearch104(pool,rawQ,{tieBreak:(a,b)=>a.title.localeCompare(b.title,'ja')}):pool.filter(s=>!normalizedAliasText(rawQ)||searchMatch({...s,note_designer:(s.difficulties||[]).map(d=>d.note_designer||'').join(' ')},rawQ)).sort((a,b)=>a.title.localeCompare(b.title,'ja'));const shown=songs.slice(0,100);if(selected&&!shown.some(s=>s.id===selected)){const found=songs.find(s=>s.id===selected);if(found)shown.unshift(found);}if(!shown.some(s=>s.id===selected))selected=shown[0]?.id||null;$('#manualSong').innerHTML=shown.map(s=>`<option value="${s.id}" ${s.id===selected?'selected':''}>${esc(s.title)}</option>`).join('');$('#saveManualScore').disabled=!shown.length;$('#manualScoreStatus').textContent=songs.length?'找到 '+songs.length+' 首'+(songs.length>100?'，请搜索缩小范围':''):'没有符合条件的曲目';fillDifficulties();};
  $('#manualSearch').oninput=()=>{initial=null;selected=null;search();};$('#manualJPOnly').onchange=()=>{initial=null;selected=null;search();};$('#manualSong').onchange=()=>{selected=Number($('#manualSong').value);initial=null;fillDifficulties();};$('#manualDifficulty').onchange=fillScore;$('#manualCombo').onchange=()=>{if($('#manualCombo').value==='alljusticecritical')$('#manualScore').value=1010000;};search();
  const save=async(remove=false)=>{
   const button=$('#saveManualScore');
   try{
    const raw=$('#manualScore').value.trim(),score=Number(raw),id=Number($('#manualSong').value),level_index=Number($('#manualDifficulty').value);
    const rawCombo=$('#manualCombo').value||null,combo=score===1010000?'alljusticecritical':rawCombo;
    if(!remove&&(!raw||!Number.isInteger(score)||score<0||score>1010000))throw Error('请输入 0～1010000 的整数分数');
    if(!remove&&(combo==='alljusticecritical'&&score!==1010000||combo==='alljustice'&&score<1000000||combo==='fullcombo'&&score<500000))throw Error('分数与达成标记冲突：FC 至少 500,000，AJ 至少 1,000,000，AJC 须为 1,010,000');
    button.disabled=true;
    if(siteUser){
     const result=await api(remove?'/api/manual-scores/'+id+'/'+level_index:'/api/manual-scores',{method:remove?'DELETE':'POST',...remove?{}:{body:JSON.stringify({id,level_index,score,full_combo:combo})}});
     if(siteUser?.id!==owner){dialog.close();return;}
     manualScores=result.scores;
    }else{
     const idx=manualScores.findIndex(r=>r.id===id&&r.level_index===level_index);
     if(remove){if(idx>=0)manualScores.splice(idx,1);}
     else{const item={id,level_index,score,full_combo:combo,manual:true};if(idx>=0)manualScores[idx]=item;else manualScores.push(item);}
     try{sessionStorage.setItem('chuni-guest-manual-scores',JSON.stringify(manualScores));}catch{}
    }
    if(!remove&&!cnIds.has(id)&&libraryRegion==='cn'){libraryRegion='jp';constantVersion=jpVer;queryCatalog=data;queryError='';queryBusy=false;queryRequestId++;if(typeof persistActiveSourceCatalogPref==='function')persistActiveSourceCatalogPref();}
    setRows();render();dialog.close();toast(remove?'已移除手动成绩':'成绩已保存');
   }catch(e){$('#manualScoreStatus').textContent=e.message;}finally{button.disabled=false;}
  };
  $('#saveManualScore').onclick=()=>save();$('#removeManualScore').onclick=()=>save(true);
 }catch(e){$('#manualLoading').textContent='读取失败：'+e.message;}
}
function boardPreviewMarkup(board){return '<span class="board-orbital-rim144" aria-hidden="true"></span><b>'+esc(({none:'无',silver:'银',gold:'金',platina:'白金',rainbow:'虹',kiwami:'虹极'})[board]||'无')+'</b>';}

