// DeepChuni v152 · Locally-Hosted Interactive Chart Viewer with Isolated Pinch-to-Zoom (EXP / MAS / ULT / WE Only)
(function(){
'use strict';

const A=()=>window.DeepChuniArcade151;
const ALLOWED_DIFFS151=[2,3,4,5]; // EXP, MAS, ULT, WE ONLY — never BAS/ADV
const DIFF_SDVX_KEY={2:'exp',3:'mst',4:'ult',5:'end'};
const DIFF_NAMES={2:'EXPERT',3:'MASTER',4:'ULTIMA',5:"WORLD'S END"};
const DIFF_COLORS={2:'#ef4444',3:'#a855f7',4:'#f43f5e',5:'#0ea5e9'};

const STUDY_STORAGE_KEY198='chuni-study198';
const STUDY_TAGS198=['左手','右手','交差','擦键','拆手','反手','常规'];

let viewerState151={
 songId:null,
 diff:3,
 weId:null,
 mirror:false,
 browseFilter:'all', // 'all' | 'exp' | 'mas' | 'ult' | 'we'
 note:'',
 importedStudy:null,
 studyOpen:false
};

let activeZoomCleanup152=null;
let activeZoomCtrl198=null;

function studyChartKey198(songId,diff,weId){
 return weId?`we:${weId}`:`${songId??''}:${diff??3}`;
}
function readAllStudyNotes198(){
 try{
  const raw=JSON.parse(localStorage.getItem(STUDY_STORAGE_KEY198)||'{}');
  return raw&&typeof raw==='object'?raw:{};
 }catch{return {};}
}
function saveChartStudyBookmarks198(chartKeyStr,list){
 try{
  const all=readAllStudyNotes198();
  if(list&&list.length)all[chartKeyStr]=list.slice(0,24);
  else delete all[chartKeyStr];
  localStorage.setItem(STUDY_STORAGE_KEY198,JSON.stringify(all));
  return true;
 }catch{return false;}
}
function getChartStudyBookmarks198(chartKeyStr){
 const all=readAllStudyNotes198();
 return Array.isArray(all[chartKeyStr])?all[chartKeyStr]:[];
}
function encodeStudyHash198(payload){
 const bytes=new TextEncoder().encode(JSON.stringify(payload));
 let bin='';
 for(let i=0;i<bytes.length;i++)bin+=String.fromCharCode(bytes[i]);
 return btoa(bin).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
function decodeStudyHash198(encoded){
 try{
  const norm=String(encoded||'').trim().replace(/-/g,'+').replace(/_/g,'/');
  if(!norm||norm.length>48000)return null;
  const pad=norm.length%4?norm+'='.repeat(4-(norm.length%4)):norm;
  const bin=atob(pad);
  const bytes=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
  const parsed=JSON.parse(new TextDecoder().decode(bytes));
  if(!parsed||![1,2].includes(parsed.v))return null;
  if(parsed.w&&!/^\d{3}$/.test(parsed.w))return null;
  if(!parsed.w&&(parsed.s==null||!/^\d{1,4}$/.test(parsed.s)))return null;
  const rawList=Array.isArray(parsed.b)?parsed.b:[];
  const bookmarks=rawList.slice(0,24).map((item,idx)=>{
   if(Array.isArray(item)){
    return {
     id:`imp-${idx}-${Date.now()}`,
     label:String(item[0]||`书签 #${idx+1}`).slice(0,32),
     tag:STUDY_TAGS198.includes(item[1])?item[1]:'常规',
     note:String(item[2]||'').slice(0,120),
     ...(parsed.v===2&&Number.isFinite(item[6])&&item[6]>=0?{ms:item[6]}:{}),
     rx:Math.max(0,Math.min(1,Number(item[3]??0.5)||0)),
     ry:Math.max(0,Math.min(1,Number(item[4]??0.2)||0)),
     rz:Math.max(0.8,Math.min(4.5,Number(item[5])||1.8))
    };
   }
   return null;
  }).filter(Boolean);
  return {
   songId:parsed.s!=null&&Number.isFinite(Number(parsed.s))?Number(parsed.s):null,
   revision:parsed.v===2&&/^[1-9]\d{0,4}$/.test(parsed.r)?String(parsed.r):undefined,
   diff:[0,1,2,3,4,5].includes(Number(parsed.d))?Number(parsed.d):3,
   weId:parsed.w?String(parsed.w):null,
   mirror:Boolean(parsed.m),
   bookmarks
  };
 }catch{return null;}
}
window.DeepChuniChartStudy198={
 encodeStudyHash:encodeStudyHash198,
 decodeStudyHash:decodeStudyHash198
};

function buildChartUrls152(folder,sid,diffKey,mirror){
 const objPrefix=mirror?'mrr':'data';
 return {
  sheet:`/api/chart-sheet/${folder}/${sid}/${diffKey}.webp`,
  fallbackBg:`/api/chart-layer/${folder}/bg/${sid}bg.webp`,
  fallbackBar:`/api/chart-layer/${folder}/bg/${sid}bar.webp`,
  fallbackObj:`/api/chart-layer/${folder}/obj/${objPrefix}${sid}${diffKey}.webp`,
  sdvxPage:diffKey==='end'
   ?`https://sdvx.in/chunithm/end/${sid}end.htm`
   :`https://sdvx.in/chunithm/_/viewer.php?id=${encodeURIComponent(sid)}&diff=${diffKey}`
 };
}

function getAvailableViewerDiffs151(songId,sdvxIndex){
 const entry=sdvxIndex?.bySong?.[String(songId)];
 const out=[];
 const mask=Number(entry?.[1])||0;
 for(const difficulty of [2,3,4]){
  if(mask&(1<<(difficulty-2)))out.push(difficulty);
 }
 const weMatches=(sdvxIndex?.weList||[]).filter(w=>Number(w[6])===Number(songId)||Number(w[7])===Number(songId));
 if(weMatches.length)out.push(5);
 return {diffs:out,sdvxId:entry?entry[0]:null,weMatches};
}

function loadImg152(url,timeoutMs=10000){
 return new Promise((resolve,reject)=>{
  const img=new Image();
  let settled=false;
  const timer=setTimeout(()=>{if(!settled){settled=true;reject(new Error('timeout'));}},timeoutMs);
  img.decoding='async';
  img.onload=()=>{if(!settled){settled=true;clearTimeout(timer);resolve(img);}};
  img.onerror=()=>{if(!settled){settled=true;clearTimeout(timer);reject(new Error('error'));}};
  img.src=url;
 });
}

// Render mirrored sheet onto full-resolution canvas flipping each 150px lane column in-place (preserving measure numbers & column order)
function buildMirroredSheetCanvas152(img,cropMeta){
 const w=img.naturalWidth,h=img.naturalHeight;
 const cv=document.createElement('canvas');
 cv.width=w;cv.height=h;
 const ctx=cv.getContext('2d');
 ctx.drawImage(img,0,0);
 const colOff=Number(cropMeta?.co)>0?Number(cropMeta.co):50;
 const colStride=Number(cropMeta?.cs)>0?Number(cropMeta.cs):200;
 const colW=Number(cropMeta?.cw)>0?Number(cropMeta.cw):150;
 const cols=Math.max(1,Math.floor((w-colOff+20)/colStride));
 for(let ci=0;ci<cols;ci++){
  const sx=colOff+ci*colStride;
  if(sx+colW>w)break;
  ctx.save();
  ctx.beginPath();
  ctx.rect(sx,0,colW,h);
  ctx.clip();
  ctx.translate(sx+colW,0);
  ctx.scale(-1,1);
  ctx.drawImage(img,sx,0,colW,h,0,0,colW,h);
  ctx.restore();
 }
 return cv;
}

// Isolated Pinch-to-Zoom & Pan Controller (ONLY zooms the chart image inside .cv151-viewport — never zooms the webpage!)
function bindChartPinchZoom152(viewport,transformEl,mediaW,mediaH,ui){
 if(activeZoomCleanup152){try{activeZoomCleanup152();}catch{}activeZoomCleanup152=null;}
 if(!viewport||!transformEl||!mediaW||!mediaH)return;

 let scale=1,tx=0,ty=0,minScale=0.35,maxScale=5.0,fitScale=1;

 function computeFit(){
  const vw=Math.max(240,viewport.clientWidth||600);
  const vh=Math.max(220,viewport.clientHeight||420);
  fitScale=Math.min(1.25,Math.max(0.18,(vw-16)/mediaW));
  minScale=Math.max(0.15,fitScale*0.75);
  maxScale=Math.max(3.5,fitScale*6.5);
  return {vw,vh};
 }

 function clampPan(){
  const vw=viewport.clientWidth||600,vh=viewport.clientHeight||420;
  const sw=mediaW*scale,sh=mediaH*scale;
  if(sw<=vw){
   tx=(vw-sw)/2;
  }else{
   tx=Math.min(12,Math.max(vw-sw-12,tx));
  }
  if(sh<=vh){
   ty=(vh-sh)/2;
  }else{
   ty=Math.min(12,Math.max(vh-sh-12,ty));
  }
 }

 function apply(){
  clampPan();
  transformEl.style.transform=`translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
  viewport.dataset.zoomScale=scale.toFixed(3);
  if(ui.pctEl){
   const rel=Math.round((scale/Math.max(0.01,fitScale))*100);
   ui.pctEl.textContent=`${rel}%`;
  }
 }

 function zoomAt(newScale,cx,cy){
  const clamped=Math.max(minScale,Math.min(maxScale,newScale));
  const ratio=clamped/scale;
  tx=cx-(cx-tx)*ratio;
  ty=cy-(cy-ty)*ratio;
  scale=clamped;
  apply();
 }

 function resetFit(){
  const {vw,vh}=computeFit();
  scale=fitScale;
  tx=(vw-mediaW*scale)/2;
  ty=mediaH*scale<=vh?(vh-mediaH*scale)/2:10;
  apply();
 }

 // Initial fit layout
 resetFit();

 // Touch state: 2-finger focal pinch + 1-finger pan + double-tap zoom
 let pinchActive=false,pinchStartDist=0,pinchStartScale=1;
 let lastMidX=0,lastMidY=0;
 let dragActive=false,dragStartX=0,dragStartY=0,dragOrigTx=0,dragOrigTy=0;
 let lastTapTime=0,lastTapX=0,lastTapY=0;

 const touchDist=(t0,t1)=>Math.hypot(t1.clientX-t0.clientX,t1.clientY-t0.clientY);
 const localPt=(clientX,clientY)=>{
  const r=viewport.getBoundingClientRect();
  return {x:clientX-r.left,y:clientY-r.top};
 };

 function onTouchStart(e){
  if(e.target.closest('.cv151-zoom-hud'))return;
  e.preventDefault();
  if(e.touches.length>=2){
   pinchActive=true;dragActive=false;
   const [t0,t1]=e.touches;
   pinchStartDist=Math.max(10,touchDist(t0,t1));
   pinchStartScale=scale;
   const m=localPt((t0.clientX+t1.clientX)/2,(t0.clientY+t1.clientY)/2);
   lastMidX=m.x;lastMidY=m.y;
  }else if(e.touches.length===1){
   const t=e.touches[0],now=Date.now();
   const pt=localPt(t.clientX,t.clientY);
   if(now-lastTapTime<310&&Math.hypot(pt.x-lastTapX,pt.y-lastTapY)<36){
    lastTapTime=0;
    const isNearFit=scale<=fitScale*1.22;
    zoomAt(isNearFit?Math.min(maxScale,fitScale*2.45):fitScale,pt.x,pt.y);
    return;
   }
   lastTapTime=now;lastTapX=pt.x;lastTapY=pt.y;
   dragActive=true;pinchActive=false;
   dragStartX=t.clientX;dragStartY=t.clientY;
   dragOrigTx=tx;dragOrigTy=ty;
  }
 }

 function onTouchMove(e){
  if(e.target.closest('.cv151-zoom-hud'))return;
  if(pinchActive&&e.touches.length>=2){
   e.preventDefault();
   const [t0,t1]=e.touches;
   const dist=Math.max(10,touchDist(t0,t1));
   const m=localPt((t0.clientX+t1.clientX)/2,(t0.clientY+t1.clientY)/2);
   // Simultaneous 2-finger pan + focal zoom
   tx+=m.x-lastMidX;
   ty+=m.y-lastMidY;
   lastMidX=m.x;lastMidY=m.y;
   zoomAt(pinchStartScale*(dist/pinchStartDist),m.x,m.y);
  }else if(dragActive&&e.touches.length===1){
   e.preventDefault();
   const t=e.touches[0];
   tx=dragOrigTx+(t.clientX-dragStartX);
   ty=dragOrigTy+(t.clientY-dragStartY);
   apply();
  }
 }

 function onTouchEnd(e){
  if(e.touches.length<2)pinchActive=false;
  if(e.touches.length===1){
   const t=e.touches[0];
   dragActive=true;
   dragStartX=t.clientX;dragStartY=t.clientY;
   dragOrigTx=tx;dragOrigTy=ty;
  }else if(e.touches.length===0){
   dragActive=false;
  }
 }

 // Desktop mouse drag & Ctrl+Wheel / trackpad pinch zoom
 let mouseDown=false,mStartX=0,mStartY=0,mOrigTx=0,mOrigTy=0;
 function onMouseDown(e){
  if(e.button!==0||e.target.closest('.cv151-zoom-hud'))return;
  e.preventDefault();
  mouseDown=true;
  mStartX=e.clientX;mStartY=e.clientY;
  mOrigTx=tx;mOrigTy=ty;
  viewport.classList.add('is-dragging');
 }
 function onMouseMove(e){
  if(!mouseDown)return;
  tx=mOrigTx+(e.clientX-mStartX);
  ty=mOrigTy+(e.clientY-mStartY);
  apply();
 }
 function onMouseUp(){
  if(!mouseDown)return;
  mouseDown=false;
  viewport.classList.remove('is-dragging');
 }
 function onDblClick(e){
  if(e.target.closest('.cv151-zoom-hud'))return;
  const pt=localPt(e.clientX,e.clientY);
  const isNearFit=scale<=fitScale*1.22;
  zoomAt(isNearFit?Math.min(maxScale,fitScale*2.4):fitScale,pt.x,pt.y);
 }
 function onWheel(e){
  if(e.target.closest('.cv151-zoom-hud'))return;
  e.preventDefault();
  const pt=localPt(e.clientX,e.clientY);
  if(e.ctrlKey||e.metaKey||Math.abs(e.deltaY)<60){
   // Trackpad pinch (ctrlKey=true) or smooth zoom
   const factor=Math.exp(-e.deltaY*(e.ctrlKey?0.012:0.0045));
   zoomAt(scale*factor,pt.x,pt.y);
  }else{
   // Regular mouse wheel zooms smoothly too for effortless inspection
   const factor=e.deltaY<0?1.16:0.86;
   zoomAt(scale*factor,pt.x,pt.y);
  }
 }

 viewport.addEventListener('touchstart',onTouchStart,{passive:false});
 viewport.addEventListener('touchmove',onTouchMove,{passive:false});
 viewport.addEventListener('touchend',onTouchEnd,{passive:true});
 viewport.addEventListener('touchcancel',onTouchEnd,{passive:true});
 viewport.addEventListener('mousedown',onMouseDown);
 window.addEventListener('mousemove',onMouseMove);
 window.addEventListener('mouseup',onMouseUp);
 viewport.addEventListener('dblclick',onDblClick);
 viewport.addEventListener('wheel',onWheel,{passive:false});

 const centerPt=()=>({x:(viewport.clientWidth||600)/2,y:(viewport.clientHeight||420)/2});
 if(ui.zoomInBtn)ui.zoomInBtn.onclick=()=>{const c=centerPt();zoomAt(scale*1.3,c.x,c.y);};
 if(ui.zoomOutBtn)ui.zoomOutBtn.onclick=()=>{const c=centerPt();zoomAt(scale/1.3,c.x,c.y);};
 if(ui.fitBtn)ui.fitBtn.onclick=()=>resetFit();
 if(ui.oneToOneBtn)ui.oneToOneBtn.onclick=()=>{const c=centerPt();zoomAt(1.0,c.x,c.y);};
 if(ui.twoXBtn)ui.twoXBtn.onclick=()=>{const c=centerPt();zoomAt(Math.min(maxScale,fitScale*2.5),c.x,c.y);};

 const onResize=()=>{computeFit();apply();};
 window.addEventListener('resize',onResize);

 const clamp01=v=>Math.max(0,Math.min(1,Number(v)||0));
 const ctrl={
  getViewState(){
   const vw=viewport.clientWidth||600,vh=viewport.clientHeight||420;
   const imgX=(vw/2-tx)/Math.max(0.01,scale);
   const imgY=(vh/2-ty)/Math.max(0.01,scale);
   return {
    rx:Number(clamp01(imgX/mediaW).toFixed(3)),
    ry:Number(clamp01(imgY/mediaH).toFixed(3)),
    rz:Number(Math.max(0.8,Math.min(4.5,scale/Math.max(0.01,fitScale))).toFixed(2))
   };
  },
  focusNormalized(rx,ry,relZoom=1.8){
   const {vw,vh}=computeFit();
   const targetRel=Math.max(0.8,Math.min(4.5,Number(relZoom)||1.8));
   scale=Math.max(minScale,Math.min(maxScale,fitScale*targetRel));
   tx=vw/2-clamp01(rx)*mediaW*scale;
   ty=vh/2-clamp01(ry)*mediaH*scale;
   apply();
   viewport.classList.remove('is-study-jump198');
   void viewport.offsetWidth;
   viewport.classList.add('is-study-jump198');
   setTimeout(()=>viewport.classList.remove('is-study-jump198'),700);
  }
 };
 activeZoomCtrl198=ctrl;

 activeZoomCleanup152=()=>{
  viewport.removeEventListener('touchstart',onTouchStart);
  viewport.removeEventListener('touchmove',onTouchMove);
  viewport.removeEventListener('touchend',onTouchEnd);
  viewport.removeEventListener('touchcancel',onTouchEnd);
  viewport.removeEventListener('mousedown',onMouseDown);
  window.removeEventListener('mousemove',onMouseMove);
  window.removeEventListener('mouseup',onMouseUp);
  viewport.removeEventListener('dblclick',onDblClick);
  viewport.removeEventListener('wheel',onWheel);
  window.removeEventListener('resize',onResize);
  if(activeZoomCtrl198===ctrl)activeZoomCtrl198=null;
 };
 return ctrl;
}

function viewerScore(personalRow,sid,kit=false){
 const esc=A().esc;
 let scoreStripHtml='';
 if(personalRow&&personalRow.played&&Number.isInteger(personalRow.score)){
  const lamp=personalRow.full_combo==='alljusticecritical'?'AJC':personalRow.full_combo==='alljustice'?'AJ':personalRow.full_combo==='fullcombo'?'FC':'';
  const nextGoal=personalRow.score<1007500?`差 SSS ${(1007500-personalRow.score).toLocaleString()}`:personalRow.score<1009000?`差 SSS+ ${(1009000-personalRow.score).toLocaleString()}`:personalRow.score<1010000?`差理论值 ${(1010000-personalRow.score).toLocaleString()}`:'理论值';
  scoreStripHtml=`<div class="cv151-myscore"><span>我的成绩 <b>${personalRow.score.toLocaleString()}</b>${lamp?` <em>${lamp}</em>`:''}</span>${kit?'<span>'+esc(nextGoal)+'</span>':'<small>'+esc(nextGoal)+'</small>'}</div>`;
 }else if(sid){
  scoreStripHtml='<div class="cv151-myscore is-empty">还没打过</div>';
 }
 return scoreStripHtml;
}
function viewerStory(titleLine,activeSong){
 if(titleLine&&activeSong&&typeof window.resolveSongStoryEntries157==='function'&&window.isOriginalSong157?.(activeSong)){
  const storySongKey=String(activeSong.id||activeSong.title||'');
  titleLine.dataset.cvStoryKey157=storySongKey;
  window.resolveSongStoryEntries157(activeSong).then(entries=>{
   if(!titleLine.isConnected||titleLine.dataset.cvStoryKey157!==storySongKey||!entries?.length)return;
   if(titleLine.querySelector('#cvToStoryBtn157'))return;
   const main=entries[0];
   const btn=document.createElement('button');
   btn.type='button';
   btn.id='cvToStoryBtn157';
   btn.className='cv157-story-pill';
   btn.textContent=(main.hasStory?'角色故事':'角色档案');
   btn.title=`跳转至 ${main.charName} 的角色故事`;
   btn.onclick=()=>{
    window.openStoryArchive139?.(main.target);
   };
   titleLine.append(btn);
  }).catch(()=>{});
 }

}
function renderChartViewerTab151(host,payload=null){
 return openKitViewer(host,payload,session79?.chartKit,viewerScore,viewerStory,renderLegacyViewer,{
  key:studyChartKey198,get:getChartStudyBookmarks198,save:saveChartStudyBookmarks198,tags:STUDY_TAGS198,
  encode:encodeStudyHash198,decode:decodeStudyHash198
 });
}
function renderLegacyViewer(host,payload){
 const core=A();if(!core)return;
 const esc=core.esc;
 if(payload){
  if(payload.studyHash){
   const decoded=decodeStudyHash198(payload.studyHash);
   if(decoded){
    viewerState151.songId=decoded.songId;
    viewerState151.weId=decoded.weId;
    viewerState151.diff=decoded.weId?5:Math.max(2,decoded.diff);
    viewerState151.mirror=decoded.mirror;
    viewerState151.importedStudy={
     key:studyChartKey198(decoded.songId,decoded.weId?5:decoded.diff,decoded.weId),
     bookmarks:decoded.bookmarks
    };
    viewerState151.studyOpen=true;
    viewerState151.note=`已通过座学分享链接载入${decoded.mirror?'（镜像模式）':''}，共 ${decoded.bookmarks.length} 条书签笔记`;
   }
  }else if(payload.weId){
   viewerState151.weId=String(payload.weId);
   viewerState151.diff=5;
   viewerState151.songId=payload.songId!=null?Number(payload.songId):null;
   viewerState151.importedStudy=null;
   viewerState151.note=payload.note||'';
  }else if(payload.songId!=null){
   viewerState151.songId=Number(payload.songId);
   viewerState151.weId=null;
   viewerState151.diff=ALLOWED_DIFFS151.includes(Number(payload.diff))?Number(payload.diff):3;
   viewerState151.importedStudy=null;
   viewerState151.note=payload.note||'';
  }else{
   viewerState151.note=payload.note||'';
  }
 }
 host.innerHTML='<div class="arcade-loading151">正在加载 CHUNITHM 本地高清谱面库（EXP / MAS / ULT / WE）…</div>';
 const loading=host.firstElementChild;
 Promise.all([
  core.loadSdvxInIndex(),
  typeof core.loadChartleCrops==='function'?core.loadChartleCrops().catch(()=>({charts:{}})):Promise.resolve({charts:{}})
 ]).then(([sdvxIndex,cropsIndex])=>{
  if(host.firstElementChild===loading)paintViewer151(host,sdvxIndex,cropsIndex);
 }).catch(err=>{
  if(host.firstElementChild!==loading)return;
  host.innerHTML=`<div class="arcade-empty151"><b>谱面索引读取失败</b><p>${esc(err?.message||'请稍后重试')}</p></div>`;
 });
}

function paintViewer151(host,sdvxIndex,cropsIndex){
 const core=A(),esc=core.esc;
 const allSongs=core.getSongDirectory();
 const songById=new Map(allSongs.map(s=>[s.id,s]));
 const weList=Array.isArray(sdvxIndex?.weList)?sdvxIndex.weList:[];

 let activeSong=viewerState151.songId!=null?songById.get(viewerState151.songId):null;
 let activeWe=null;

 if(viewerState151.diff===5&&!viewerState151.weId&&viewerState151.songId!=null){
  const directWeId=sdvxIndex?.weBySong?.[String(viewerState151.songId)];
  if(directWeId)viewerState151.weId=directWeId;
  else{
   const byBase=weList.find(w=>Number(w[7])===viewerState151.songId||Number(w[6])===viewerState151.songId);
   if(byBase)viewerState151.weId=byBase[0];
  }
 }
 if(viewerState151.weId){
  activeWe=weList.find(w=>w[0]===viewerState151.weId)||null;
  if(!activeSong&&activeWe&&activeWe[7])activeSong=songById.get(Number(activeWe[7]))||null;
 }

 if(!activeSong&&!activeWe){
  const popular=[2339,1086,618,464,201,180,258,21];
  const pick=popular.map(id=>songById.get(id)).find(s=>s&&sdvxIndex?.bySong?.[String(s.id)])||allSongs.find(s=>sdvxIndex?.bySong?.[String(s.id)]);
  if(pick){
   viewerState151.songId=pick.id;
   viewerState151.diff=3;
   activeSong=pick;
  }
 }

 const avail=activeSong?getAvailableViewerDiffs151(activeSong.id,sdvxIndex):{diffs:activeWe?[5]:[],sdvxId:null,weMatches:activeWe?[activeWe]:[]};
 if(!avail.diffs.includes(viewerState151.diff)){
  viewerState151.diff=avail.diffs.includes(3)?3:(avail.diffs[0]??(activeWe?5:3));
 }
 if(viewerState151.diff===5&&!activeWe&&avail.weMatches.length){
  activeWe=avail.weMatches[0];
  viewerState151.weId=activeWe[0];
 }

 const buildSearchPool=()=>{
  const mode=viewerState151.browseFilter;
  const out=[];
  if(mode!=='we'){
   for(const s of allSongs){
    const e=sdvxIndex?.bySong?.[String(s.id)];
    if(!e)continue;
    const m=Number(e[1])||0;
    if(mode==='exp'&&!(m&1))continue;
    if(mode==='mas'&&!(m&2))continue;
    if(mode==='ult'&&!(m&4))continue;
    out.push({...s,_kind:'norm'});
   }
  }
  if(mode==='all'||mode==='we'){
   for(const w of weList){
    const base=w[7]?songById.get(Number(w[7])):null;
    out.push({
     id:-(parseInt(w[0],10)||1)-100000,
     _kind:'we',
     weId:w[0],
     baseSongId:w[7]||null,
     title:`【${w[3]||'WE'}】${w[1]}`,
     artist:w[2]||'',
     masLevel:w[3]||'WE',
     masConst:null,
     masDesigner:w[5]||'',
     aliases:base?.aliases||[],
     pinyin:base?.pinyin||[],
     jacket:w[7]||w[6]||0
    });
   }
  }
  return out;
 };

 let folder='',sid='',diffKey='',title='',artist='',designer='',bpm='',levelTxt='',constTxt='',notesObj=null,personalRow=null;
 if(viewerState151.diff===5&&activeWe){
  folder='end';sid=activeWe[0];diffKey='end';
  title=activeWe[1];artist=activeWe[2]||'';designer=activeWe[5]||'';bpm=activeWe[4]||'';
  levelTxt=activeWe[3]||'WE';
  const weLabel=()=>{
   const fit=fittedConstantEntry188(Number(activeWe[6])>=8000?Number(activeWe[6]):(Number(activeWe[7])||0),5,{title,kanji:levelTxt,level:levelTxt,origin_id:activeWe[7],star:levelTxt});
   return fit?`WORLD'S END · 拟合 ${fit.hyb.toFixed(2)}`:"WORLD'S END · 不计定数";
  };
  constTxt=weLabel();
  // Only update this chart's label. Repainting the whole viewer resets zoom and study controls.
  ensureLiveFittedConstantsClient188().then(ok=>{
   if(ok&&host.isConnected&&viewerState151.diff===5&&viewerState151.weId===sid){
    const label=host.querySelector('.cv151-sub-line span');
    if(label)label.textContent=weLabel();
   }
  });
  if(activeWe[6]){
   personalRow=(Array.isArray(rows)?rows:[]).find(r=>Number(r.id)===Number(activeWe[6])&&r.level_index===5)||null;
  }
 }else if(activeSong&&avail.sdvxId){
  sid=avail.sdvxId;folder=sid.slice(0,2);diffKey=DIFF_SDVX_KEY[viewerState151.diff]||'mst';
  const dObj=activeSong.diffs[viewerState151.diff];
  title=activeSong.title;artist=activeSong.artist;
  designer=dObj?.note_designer||'—';bpm=activeSong.bpm||'—';
  levelTxt=`${DIFF_NAMES[viewerState151.diff]} ${dObj?.level||''}`.trim();
  constTxt=dObj?.constant!=null?`定数 ${dObj.constant.toFixed(1)}`:'定数未知';
  notesObj=dObj?.notes||null;
  personalRow=dObj?.row||null;
 }

 const urls=sid?buildChartUrls152(folder,sid,diffKey,viewerState151.mirror):null;
 const cropMeta=sid&&cropsIndex?.charts?cropsIndex.charts[`${folder}/${sid}_${diffKey}`]:null;

 const notes=Number(typeof notesObj==='object'?notesObj?.total:notesObj);

 const scoreStripHtml=viewerScore(personalRow,sid);

 const weVariantSelect=viewerState151.diff===5&&avail.weMatches.length>1
  ?`<label class="cv151-sel-inline">WE 版本<select id="cvWeVariant151">${avail.weMatches.map(w=>`<option value="${esc(w[0])}"${w[0]===viewerState151.weId?' selected':''}>${esc(w[3]||'WE')} · ${esc(w[5]||w[0])}</option>`).join('')}</select></label>`:'';

 host.innerHTML=`
  <div class="cv151-shell">
   <div class="cv151-top">
    <div class="cv151-search-box">
     <input type="search" id="cvSearchInput151" placeholder="搜索曲名、别名或拼音" autocomplete="off" aria-label="搜索谱面">
     <div class="ac151-list" id="cvSearchList151" hidden role="listbox"></div>
    </div>
    <select id="cvFilterSelect152" class="cv152-filter-sel" aria-label="按谱面难度筛选检索范围">
     ${[['all','全部难度'],['exp','EXPERT'],['mas','MASTER'],['ult','ULTIMA'],['we',"WORLD'S END"]].map(([k,lb])=>`<option value="${k}"${viewerState151.browseFilter===k?' selected':''}>${lb}</option>`).join('')}
    </select>
   </div>
   ${viewerState151.note?`<div class="cv151-notice">${esc(viewerState151.note)}</div>`:''}
   ${sid?`
   <div class="cv151-header-card">
    <img class="cv151-jacket" src="/jacket/${Number(activeSong?.jacket||activeWe?.[7]||activeWe?.[6]||0)}?v=90" width="48" height="48" alt="">
    <div class="cv151-meta">
     <div class="cv151-title-line">
      <h3>${esc(title)}</h3>
      <span class="cv151-diff-badge" style="--dc:${DIFF_COLORS[viewerState151.diff]||'#a855f7'}">${esc(levelTxt)}</span>
     </div>
     <div class="cv151-sub-line">
      <span>${esc(constTxt)}</span>
      <span>BPM <b>${esc(bpm||'—')}</b></span>
      ${notes?`<span>物量 <b>${notes.toLocaleString()}</b></span>`:''}
      <span>谱师 <b>${esc(designer||'—')}</b></span>
     </div>
     ${scoreStripHtml}
    </div>
   </div>
   <div class="cv151-toolbar">
    <div class="cv151-diff-tabs" role="group" aria-label="切换谱面难度（仅 EXP / MAS / ULT / WE）">
     ${avail.diffs.map(di=>`<button type="button" class="cv151-diff-btn is-d${di}${viewerState151.diff===di?' is-active':''}" data-cv-diff="${di}">${DIFF_NAMES[di]}</button>`).join('')}
     ${weVariantSelect}
    </div>
    <div class="cv151-controls">
     <button type="button" class="btn small${viewerState151.mirror?' gold':''}" id="cvMirrorBtn151" aria-pressed="${viewerState151.mirror}">⇄ 镜像</button>
     <button type="button" class="btn small" id="cvStudyJumpBtn198">座学工坊</button>
     ${personalRow&&viewerState151.diff!==5?`<button type="button" class="btn small" id="cvToCalcBtn151">计算器</button>`:''}
     <a class="btn small" href="${esc(urls.sdvxPage)}" target="_blank" rel="noopener">原页</a>
     <a class="btn small" href="${esc('https://search.bilibili.com/all?keyword='+encodeURIComponent('CHUNITHM '+title+' '+DIFF_NAMES[viewerState151.diff]))}" target="_blank" rel="noopener">手元</a>
    </div>
   </div>
   <div class="cv151-stage-wrap">
    <div class="cv151-stage-status" id="cvStageStatus151" role="status">正在载入谱面…</div>
    <div class="cv151-viewport" id="cvViewport152" role="group" aria-label="独立缩放谱面视口（支持双指缩放与拖拽）">
     <div class="cv151-transform" id="cvTransform152"></div>
     <div class="cv151-zoom-hud" role="toolbar" aria-label="谱面独立缩放控制">
      <button type="button" id="cvZoomOut152" title="缩小谱面">−</button>
      <span id="cvZoomPct152">100%</span>
      <button type="button" id="cvZoomIn152" title="放大谱面">+</button>
      <button type="button" id="cvZoomFit152" title="适应宽度">适应</button>
      <button type="button" id="cvZoomOne152" title="1:1 原图">1:1</button>
      <button type="button" id="cvZoomTwo152" title="放大细看">2.5×</button>
     </div>
    </div>
   </div>
   <details class="cv198-study-panel" id="cvStudyPanel198">
    <summary class="cv198-study-summary">
     <span><b>座学工坊</b> 给小节加书签、记拆手，可以分享</span>
     <em id="cvStudyCount198">0 条书签</em>
    </summary>
    <div class="cv198-study-body" id="cvStudyBody198"></div>
   </details>`:`<div class="arcade-empty151"><b>没有收录这张谱面</b><p>搜索别的曲目。这里只有 EXPERT 以上和 WORLD'S END。</p></div>`}
  </div>`;

 core.createSongAutocomplete(host.querySelector('#cvSearchInput151'),host.querySelector('#cvSearchList151'),{
  getPool:buildSearchPool,
  onPick:item=>{
   viewerState151.note='';
   if(item._kind==='we'){
    viewerState151.weId=item.weId;
    viewerState151.songId=item.baseSongId||null;
    viewerState151.diff=5;
   }else{
    viewerState151.songId=item.id;
    viewerState151.weId=null;
    const pref=viewerState151.browseFilter==='exp'?2:viewerState151.browseFilter==='ult'?4:3;
    const av=getAvailableViewerDiffs151(item.id,sdvxIndex);
    viewerState151.diff=av.diffs.includes(pref)?pref:(av.diffs.includes(3)?3:(av.diffs[0]??3));
   }
   paintViewer151(host,sdvxIndex,cropsIndex);
  }
 });

 const filterSel=host.querySelector('#cvFilterSelect152');
 if(filterSel)filterSel.onchange=()=>{
  viewerState151.browseFilter=filterSel.value;
  const inp=host.querySelector('#cvSearchInput151');
  if(inp&&inp.value.trim())inp.dispatchEvent(new Event('input'));
 };
 host.querySelectorAll('[data-cv-diff]').forEach(btn=>{
  btn.onclick=()=>{
   viewerState151.diff=Number(btn.dataset.cvDiff);
   viewerState151.note='';
   if(viewerState151.diff!==5)viewerState151.weId=null;
   paintViewer151(host,sdvxIndex,cropsIndex);
  };
 });
 const weSel=host.querySelector('#cvWeVariant151');
 if(weSel)weSel.onchange=()=>{viewerState151.weId=weSel.value;paintViewer151(host,sdvxIndex,cropsIndex);};
 const mirrorBtn=host.querySelector('#cvMirrorBtn151');
 if(mirrorBtn)mirrorBtn.onclick=()=>{viewerState151.mirror=!viewerState151.mirror;paintViewer151(host,sdvxIndex,cropsIndex);};
 const calcBtn=host.querySelector('#cvToCalcBtn151');
 if(calcBtn&&personalRow)calcBtn.onclick=()=>{
  document.getElementById('chartViewerDialog152')?.close();
  document.getElementById('arcadeHubDialog151')?.close();
  if(typeof gotoCalculatorWithChart==='function')gotoCalculatorWithChart(personalRow);
 };
 const titleLine=host.querySelector('.cv151-title-line');
 viewerStory(titleLine,activeSong);
 // Load locally stored composited WebP sheet first; fallback to same-origin edge-cached 3-layer proxy
 const viewport=host.querySelector('#cvViewport152');
 const transformEl=host.querySelector('#cvTransform152');
 const statusEl=host.querySelector('#cvStageStatus151');
 const zoomUi={
  zoomInBtn:host.querySelector('#cvZoomIn152'),
  zoomOutBtn:host.querySelector('#cvZoomOut152'),
  fitBtn:host.querySelector('#cvZoomFit152'),
  oneToOneBtn:host.querySelector('#cvZoomOne152'),
  twoXBtn:host.querySelector('#cvZoomTwo152'),
  pctEl:host.querySelector('#cvZoomPct152')
 };

 if(sid&&viewport&&transformEl&&statusEl){
  const loadToken=`${folder}/${sid}/${diffKey}/${viewerState151.mirror}`;
  viewport.dataset.loadToken=loadToken;

  loadImg152(urls.sheet,8000).then(img=>{
   if(viewport.dataset.loadToken!==loadToken)return;
   transformEl.innerHTML='';
   if(viewerState151.mirror){
    const mirrored=buildMirroredSheetCanvas152(img,cropMeta);
    mirrored.className='cv151-sheet-media';
    mirrored.setAttribute('aria-label',`${title} ${levelTxt} 镜像谱面`);
    transformEl.appendChild(mirrored);
   }else{
    img.className='cv151-sheet-media';
    img.alt=`${title} ${levelTxt} 谱面`;
    img.draggable=false;
    transformEl.appendChild(img);
   }
   statusEl.textContent='谱面已载入，双指或滚轮放大';
   statusEl.classList.add('is-ready');
   const ctrl=bindChartPinchZoom152(viewport,transformEl,img.naturalWidth,img.naturalHeight,zoomUi);
   if(viewerState151.importedStudy?.bookmarks?.length&&ctrl){
    const first=viewerState151.importedStudy.bookmarks[0];
    ctrl.focusNormalized(first.rx,first.ry,first.rz);
   }
  }).catch(()=>{
   if(viewport.dataset.loadToken!==loadToken)return;
   statusEl.textContent='换一条线路重新加载谱面…';
   Promise.all([
    loadImg152(urls.fallbackBg,10000).catch(()=>null),
    loadImg152(urls.fallbackObj,10000),
    loadImg152(urls.fallbackBar,10000).catch(()=>null)
   ]).then(([bg,obj,bar])=>{
    if(viewport.dataset.loadToken!==loadToken)return;
    const w=obj.naturalWidth,h=obj.naturalHeight;
    const cv=document.createElement('canvas');
    cv.width=w;cv.height=h;
    const ctx=cv.getContext('2d');
    ctx.fillStyle='#080c16';ctx.fillRect(0,0,w,h);
    if(bg)ctx.drawImage(bg,0,0,w,h);
    ctx.drawImage(obj,0,0,w,h);
    if(bar)ctx.drawImage(bar,0,0,w,h);
    cv.className='cv151-sheet-media';
    transformEl.innerHTML='';
    transformEl.appendChild(cv);
    statusEl.textContent='谱面已载入，双指或滚轮放大';
    statusEl.classList.add('is-ready');
    const ctrl=bindChartPinchZoom152(viewport,transformEl,w,h,zoomUi);
    if(viewerState151.importedStudy?.bookmarks?.length&&ctrl){
     const first=viewerState151.importedStudy.bookmarks[0];
     ctrl.focusNormalized(first.rx,first.ry,first.rz);
    }
   }).catch(()=>{
    if(viewport.dataset.loadToken!==loadToken)return;
    statusEl.textContent='谱面没载入，稍后再试，或点「原页」去 sdvx.in 看';
    statusEl.classList.add('is-error');
   });
  });

  // Mount Study Workshop panel (Bookmarks + Fingering Notes + #study URL Hash Share)
  const studyKey=studyChartKey198(viewerState151.songId,viewerState151.diff,viewerState151.weId);
  const studyPanel=host.querySelector('#cvStudyPanel198');
  const studyBody=host.querySelector('#cvStudyBody198');
  const studyCount=host.querySelector('#cvStudyCount198');
  const studyJumpBtn=host.querySelector('#cvStudyJumpBtn198');
  if(studyJumpBtn&&studyPanel){
   studyJumpBtn.onclick=()=>{
    studyPanel.open=true;
    viewerState151.studyOpen=true;
    studyPanel.scrollIntoView({behavior:'smooth',block:'nearest'});
   };
  }
  function paintStudyWorkshop198(){
   if(!studyBody||!studyPanel)return;
   const localList=getChartStudyBookmarks198(studyKey);
   const imported=(viewerState151.importedStudy&&viewerState151.importedStudy.key===studyKey)?viewerState151.importedStudy.bookmarks:null;
   const activeList=imported&&imported.length?imported:localList;
   if(studyCount)studyCount.textContent=`${activeList.length} 条书签${imported?'（分享导入）':''}`;
   if(viewerState151.studyOpen||activeList.length>0)studyPanel.open=true;

   const origin=typeof location==='object'&&location.origin&&!location.origin.startsWith('file')?location.origin:'https://deepchuni.xyz';
   const shareHash=encodeStudyHash198({
    v:activeList.some(b=>Number.isFinite(b.ms))?2:1,
    s:viewerState151.songId,
    d:viewerState151.diff,
    w:viewerState151.weId||'',
    m:viewerState151.mirror?1:0,
    b:activeList.slice(0,24).map(x=>[x.label,x.tag,x.note,x.rx,x.ry,x.rz,x.ms])
   });
   const shareUrl=`${origin}/#study=${shareHash}`;

   studyBody.innerHTML=`
    ${imported?`<div class="cv198-import-bar">
     <span>当前展示来自好友分享的 <b>${imported.length}</b> 条座学书签（只读预览）</span>
     <div class="cv198-import-actions">
      <button type="button" class="btn gold small" id="cvSaveImported198">保存到我的本地笔记</button>
      <button type="button" class="btn small" id="cvDismissImported198">切回本地笔记</button>
     </div>
    </div>`:''}
    <form class="cv198-add-form" id="cvStudyAddForm198">
     <input type="text" id="cvStudyLabel198" maxlength="32" placeholder="位置标签（如 48小节纵连 / 尾杀）" aria-label="小节或位置标签">
     <select id="cvStudyTag198" aria-label="拆手与手法标记">
      ${STUDY_TAGS198.map(t=>`<option value="${t}">${t}</option>`).join('')}
     </select>
     <input type="text" id="cvStudyNote198" maxlength="120" placeholder="拆手批注（可选，如 右手跨左接蓝条）" aria-label="拆手批注">
     <button type="submit" class="btn gold small">＋ 标记当前位置</button>
    </form>
    <div class="cv198-bm-list" id="cvStudyList198">
     ${activeList.length?activeList.map((bm,idx)=>`
      <div class="cv198-bm-item">
       <button type="button" class="cv198-bm-jump" data-bm-idx="${idx}" title="点击定位到该谱面位置">
        <span class="cv198-bm-tag is-t${STUDY_TAGS198.indexOf(bm.tag)}">${esc(bm.tag||'常规')}</span>
        <span class="cv198-bm-copy">
         <b>${esc(bm.label||`书签 #${idx+1}`)}</b>
         ${bm.note?`<small>${esc(bm.note)}</small>`:''}
        </span>
        <span class="cv198-bm-pos">${Math.round((bm.ry||0)*100)}% · ${(bm.rz||1.8).toFixed(1)}×</span>
       </button>
       ${imported?'':`<button type="button" class="textbtn cv198-bm-del" data-bm-del="${esc(bm.id)}" aria-label="删除书签">删除</button>`}
      </div>`).join(''):'<p class="cv198-bm-empty">缩放/拖拽到难点小节后，点击上方「＋ 标记当前位置」即可记录书签与左右手拆手批注。</p>'}
    </div>
    <div class="cv198-share-row">
     <pre class="sr-only197" id="cvStudyShareUrl198">${esc(shareUrl)}</pre>
     <span class="cv198-share-hint">分享包含当前曲目、镜像开关与全部书签的 <code>#study=</code> 直达链接：</span>
     ${typeof core.renderCopyButton==='function'?core.renderCopyButton('cvStudyShareUrl198','复制座学分享链接','gold'):`<button type="button" class="btn small gold" id="cvStudyCopyFallback198">复制座学分享链接</button>`}
    </div>`;

   studyBody.querySelector('#cvSaveImported198')?.addEventListener('click',()=>{
    const merged=[...localList];
    for(const item of imported){
     merged.push({...item,id:'bm-'+Date.now()+'-'+Math.random().toString(36).slice(2,6)});
    }
    saveChartStudyBookmarks198(studyKey,merged);
    viewerState151.importedStudy=null;
    if(typeof toast==='function')toast('已保存分享的座学笔记到本地');
    paintStudyWorkshop198();
   });
   studyBody.querySelector('#cvDismissImported198')?.addEventListener('click',()=>{
    viewerState151.importedStudy=null;
    paintStudyWorkshop198();
   });
   studyBody.querySelector('#cvStudyAddForm198')?.addEventListener('submit',e=>{
    e.preventDefault();
    const pos=activeZoomCtrl198?activeZoomCtrl198.getViewState():{rx:0.5,ry:0.25,rz:1.8};
    const labelEl=studyBody.querySelector('#cvStudyLabel198');
    const tagEl=studyBody.querySelector('#cvStudyTag198');
    const noteEl=studyBody.querySelector('#cvStudyNote198');
    const nextList=imported?[...imported]:[...localList];
    const label=String(labelEl?.value||'').trim()||`位置 #${nextList.length+1}`;
    const tag=STUDY_TAGS198.includes(tagEl?.value)?tagEl.value:'常规';
    const note=String(noteEl?.value||'').trim();
    nextList.push({id:'bm-'+Date.now()+'-'+Math.random().toString(36).slice(2,6),label,tag,note,rx:pos.rx,ry:pos.ry,rz:pos.rz});
    saveChartStudyBookmarks198(studyKey,nextList);
    viewerState151.importedStudy=null;
    viewerState151.studyOpen=true;
    if(typeof toast==='function')toast(`已添加座学书签「${label}」`);
    paintStudyWorkshop198();
   });
   studyBody.querySelectorAll('[data-bm-idx]').forEach(btn=>{
    btn.onclick=()=>{
     const bm=activeList[Number(btn.dataset.bmIdx)];
     if(bm&&activeZoomCtrl198){
      activeZoomCtrl198.focusNormalized(bm.rx,bm.ry,bm.rz);
      viewport.scrollIntoView({behavior:'smooth',block:'nearest'});
     }
    };
   });
   studyBody.querySelectorAll('[data-bm-del]').forEach(btn=>{
    btn.onclick=()=>{
     const id=btn.dataset.bmDel;
     const next=localList.filter(x=>x.id!==id);
     saveChartStudyBookmarks198(studyKey,next);
     paintStudyWorkshop198();
    };
   });
   studyBody.querySelector('#cvStudyCopyFallback198')?.addEventListener('click',()=>core.copyText?.(shareUrl,'已复制座学分享链接'));
  }
  paintStudyWorkshop198();
 }
}

if(window.DeepChuniArcade151?.registerTabRenderer){
 window.DeepChuniArcade151.registerTabRenderer('chart',renderChartViewerTab151);
}
})();
