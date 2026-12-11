// DeepChuni v198 · Lazy Insights Chunk: Attendance Sync Diff Report (1080px Vertical Card) & Unchoke Blood-Pressure Board / Ideal B50 Simulator
(function(){
'use strict';

const DIFF_SHORT198=['BAS','ADV','EXP','MAS','ULT','WE'];
const DIFF_COLOR198=['#22c55e','#f59e0b','#ef4444','#a855f7','#f43f5e','#0ea5e9'];
const LAMP_LABEL198={fullcombo:'FC',alljustice:'AJ',alljusticecritical:'AJC'};
const LAMP_COLOR198={fullcombo:'#38bdf8',alljustice:'#f59e0b',alljusticecritical:'#fb7185'};

function esc198(s){
 return typeof esc==='function'?esc(s):String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function fixed198(n,p=2){
 return typeof fixed==='function'?fixed(n,p):(Math.floor((Number(n)||0)*10**p+1e-7)/10**p).toFixed(p);
}
function opFixed198(n,p=2){
 return typeof opFixed==='function'?opFixed(n,p):(Number.isFinite(n)?(Math.trunc(n*10**p+Math.sign(n)*1e-7)/10**p).toFixed(p):'—');
}
function isSafeMode198(){
 return typeof isCopyrightSafe197==='function'?isCopyrightSafe197():(document.documentElement?.dataset?.copyrightSafe==='1');
}
function isInAppWebView198(){
 return /MicroMessenger|QQ\/|MQQBrowser/i.test(navigator.userAgent||'');
}
function bindDialogBackdrop198(dlg){
 if(!dlg||dlg.dataset.backdropBound198)return;
 dlg.dataset.backdropBound198='1';
 dlg.setAttribute('closedby','any');
 dlg.addEventListener('close',()=>{dlg.returnValue='';});
 if(!('closedBy' in HTMLDialogElement.prototype)){
  let downOutside=false;
  const isOutside=ev=>{const r=dlg.getBoundingClientRect();return ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom;};
  dlg.addEventListener('pointerdown',ev=>{downOutside=ev.target===dlg&&isOutside(ev);});
  dlg.addEventListener('pointerup',ev=>{if(downOutside&&ev.target===dlg&&isOutside(ev))dlg.close('dismiss');downOutside=false;});
 }
}
function getScopedRows198(){
 const ready=typeof queryCatalog==='object'&&queryCatalog?.meta?.queryKey===`${libraryRegion}:${constantVersion}`;
 if(ready&&typeof analysisRows==='function'){
  try{return analysisRows(queryCatalog);}catch{}
 }
 return Array.isArray(rows)?rows:[];
}
function formatDateUTC8_198(ts=Date.now()){
 const d=new Date((Number(ts)||Date.now())+8*3600*1000);
 const y=d.getUTCFullYear();
 const m=String(d.getUTCMonth()+1).padStart(2,'0');
 const day=String(d.getUTCDate()).padStart(2,'0');
 const hh=String(d.getUTCHours()).padStart(2,'0');
 const mm=String(d.getUTCMinutes()).padStart(2,'0');
 return `${y}-${m}-${day} ${hh}:${mm}`;
}
function loadImage198(src,timeoutMs=4500){
 if(!src||isSafeMode198())return Promise.resolve(null);
 return new Promise(resolve=>{
  const img=new Image();
  let done=false;
  const finish=val=>{if(!done){done=true;clearTimeout(t);resolve(val);}};
  const t=setTimeout(()=>finish(null),timeoutMs);
  img.crossOrigin='anonymous';
  img.decoding='async';
  img.onload=()=>finish(img.naturalWidth>0?img:null);
  img.onerror=()=>finish(null);
  img.src=src;
 });
}
function roundRect198(ctx,x,y,w,h,r){
 const rad=Math.min(r,w/2,h/2);
 ctx.beginPath();
 ctx.moveTo(x+rad,y);
 ctx.arcTo(x+w,y,x+w,y+h,rad);
 ctx.arcTo(x+w,y+h,x,y+h,rad);
 ctx.arcTo(x,y+h,x,y,rad);
 ctx.arcTo(x,y,x+w,y,rad);
 ctx.closePath();
}
function clipText198(ctx,text,maxW){
 const s=String(text||'');
 if(ctx.measureText(s).width<=maxW)return s;
 let lo=0,hi=s.length;
 while(lo<hi){
  const mid=(lo+hi+1)>>1;
  if(ctx.measureText(s.slice(0,mid)+'…').width<=maxW)lo=mid;
  else hi=mid-1;
 }
 return s.slice(0,Math.max(1,lo))+'…';
}
function drawJacketTile198(ctx,img,x,y,size,r=14,diffColor='#a855f7'){
 ctx.save();
 roundRect198(ctx,x,y,size,size,r);
 ctx.clip();
 if(!isSafeMode198()&&img&&img.naturalWidth&&img.naturalHeight){
  const sc=Math.max(size/img.naturalWidth,size/img.naturalHeight);
  const iw=img.naturalWidth*sc,ih=img.naturalHeight*sc;
  ctx.drawImage(img,x+(size-iw)/2,y+(size-ih)/2,iw,ih);
 }else{
  const g=ctx.createLinearGradient(x,y,x+size,y+size);
  g.addColorStop(0,'#1e293b');
  g.addColorStop(1,'#0f172a');
  ctx.fillStyle=g;
  ctx.fillRect(x,y,size,size);
  ctx.strokeStyle=diffColor;
  ctx.globalAlpha=0.55;
  ctx.lineWidth=3;
  ctx.beginPath();ctx.arc(x+size/2,y+size/2,size*0.33,0,Math.PI*2);ctx.stroke();
  ctx.globalAlpha=0.9;
  ctx.fillStyle=diffColor;
  ctx.beginPath();ctx.arc(x+size/2,y+size/2,size*0.11,0,Math.PI*2);ctx.fill();
 }
 ctx.restore();
 ctx.save();
 roundRect198(ctx,x,y,size,size,r);
 ctx.strokeStyle='rgba(255,255,255,0.18)';
 ctx.lineWidth=2;
 ctx.stroke();
 ctx.restore();
}
function canvasToPreviewAndBlob198(canvas){
 return new Promise(resolve=>{
  const inApp=isInAppWebView198();
  const dataUrl=inApp&&(typeof canvasToInAppDataUrl197==='function')?canvasToInAppDataUrl197(canvas):null;
  canvas.toBlob(blob=>{
   const url=dataUrl||(blob?URL.createObjectURL(blob):canvas.toDataURL('image/png'));
   resolve({blob,url,isObjectUrl:!dataUrl&&Boolean(blob)});
  },'image/png');
 });
}
function downloadBlobOrUrl198(blob,url,filename){
 const a=document.createElement('a');
 const tempUrl=blob?URL.createObjectURL(blob):url;
 a.href=tempUrl;
 a.download=filename;
 document.body.append(a);
 a.click();
 a.remove();
 if(blob)setTimeout(()=>URL.revokeObjectURL(tempUrl),4000);
}

// ============================================================================
// PART A · TODAY'S ATTENDANCE SYNC DIFF REPORT & 1080px VERTICAL CARD
// ============================================================================
function pickAttendanceMvp198(items){
 return (Array.isArray(items)?items:[]).slice().sort((a,b)=>(Number(b.newRating)||0)-(Number(a.newRating)||0)||(Number(b.constant)||0)-(Number(a.constant)||0)||(Number(b.newScore)||0)-(Number(a.newScore)||0))[0]||null;
}
function buildDemoAttendanceDiff198(allRows,simulated=false){
 const metrics=typeof profileScopedMetrics==='function'?profileScopedMetrics():null;
 const curRt=metrics?.rating?.value??null;
 const curOp=metrics?.op?.op??null;
 const opMax=metrics?.op?.max??null;
 const played=allRows.filter(r=>r.played&&Number.isInteger(r.score)&&Number.isFinite(r.constant)&&r.level_index<5)
  .sort((a,b)=>(b.rating||0)-(a.rating||0)||b.score-a.score);
 const picks=played.slice(0,6);
 const items=picks.map((r,idx)=>{
  const jump=simulated?[1420,980,650,410,1850,320][idx%6]:0;
  const oldScore=simulated?Math.max(950000,r.score-jump):r.score;
  const oldRt=simulated&&Number.isFinite(r.constant)?rating(r.constant,oldScore,constantVersion):r.rating;
  const oldOpVal=simulated&&Number.isFinite(r.constant)?power(r.constant,oldScore,''):r.op;
  return {
   id:r.id,title:r.title,level_index:r.level_index,level:r.level||'',
   constant:r.constant,oldScore:simulated?oldScore:null,newScore:r.score,
   scoreDelta:simulated?r.score-oldScore:0,
   oldLamp:simulated?'':(r.full_combo||''),newLamp:r.full_combo||'',
   oldRating:oldRt??0,newRating:r.rating??0,ratingDelta:simulated?Math.max(0,(r.rating??0)-(oldRt??0)):0,
   oldOp:oldOpVal??0,newOp:r.op??0,opDelta:simulated?Math.max(0,(r.op??0)-(oldOpVal??0)):0,
   isNewPlay:false,lampUp:simulated&&Boolean(r.full_combo)
  };
 });
 const simOpGain=simulated?items.reduce((s,it)=>s+it.opDelta,0):0;
 const simRtGain=simulated?Math.min(0.08,items.reduce((s,it)=>s+it.ratingDelta,0)/50):0;
 return {
  mode:simulated?'simulated':'overview',
  playerName:typeof profilePlayerName==='function'?profilePlayerName():'CHUNITHM Player',
  provider:current?.meta?.provider||'当前档案',
  region:libraryRegion,
  constantVersion:Number(constantVersion)||24527,
  capturedAt:Date.now(),
  beforeRating:curRt!=null?Math.max(0,curRt-simRtGain):null,
  afterRating:curRt,
  ratingDelta:simRtGain,
  beforeOp:curOp!=null?Math.max(0,curOp-simOpGain):null,
  afterOp:curOp,
  opMax,
  opDelta:simOpGain,
  pbCount:simulated?items.length:0,
  newPlayCount:0,
  lampCounts:{
   fc:simulated?items.filter(x=>x.newLamp==='fullcombo').length:0,
   aj:simulated?items.filter(x=>x.newLamp==='alljustice').length:0,
   ajc:simulated?items.filter(x=>x.newLamp==='alljusticecritical').length:0
  },
  autoUnlocked:0,
  mvp:pickAttendanceMvp198(items),
  items
 };
}

function buildAttendanceFromSnapshot198(allRows,snapshot,previous,changes,total=null){
 const rowMap=new Map((Array.isArray(allRows)?allRows:[]).map(r=>[chartKey(r),r]));
 const lampRank=fc=>fc==='alljusticecritical'?3:fc==='alljustice'?2:fc==='fullcombo'?1:0;
 const items=[];
 let pbCount=0,newPlayCount=0,newFC=0,newAJ=0,newAJC=0;
 for(const ch of Array.isArray(changes)?changes:[]){
  if(!ch||ch.kind==='removed'||!Number.isInteger(ch.after))continue;
  const r=rowMap.get(ch.id+':'+ch.level_index);
  const constant=Number.isFinite(r?.constant)?r.constant:null;
  const before=Number.isInteger(ch.before)?ch.before:null,after=ch.after;
  const oldRating=constant!=null&&before!=null?rating(constant,before,constantVersion):0;
  const newRating=constant!=null?rating(constant,after,constantVersion):0;
  const oldOp=constant!=null&&before!=null?power(constant,before,ch.beforeMark||''):0;
  const newOp=constant!=null?power(constant,after,ch.afterMark||''):0;
  const scoreDelta=before!=null?after-before:after;
  const isNewPlay=before==null;
  const oldL=lampRank(ch.beforeMark||''),newL=lampRank(ch.afterMark||'');
  const lampUp=newL>oldL;
  if(isNewPlay||scoreDelta>0)pbCount++;
  if(isNewPlay)newPlayCount++;
  if(lampUp){
   if(newL===3)newAJC++;
   else if(newL===2)newAJ++;
   else if(newL===1)newFC++;
  }
  items.push({
   id:ch.id,
   title:r?.title||(typeof source79ChartName==='function'?source79ChartName(ch.id):'曲目 #'+ch.id),
   level_index:ch.level_index,
   level:r?.level||'',
   constant,
   oldScore:before,newScore:after,scoreDelta,
   oldLamp:ch.beforeMark||'',newLamp:ch.afterMark||'',
   oldRating,newRating,ratingDelta:Math.max(0,newRating-oldRating),
   oldOp,newOp,opDelta:Math.max(0,newOp-oldOp),
   isNewPlay,lampUp
  });
 }
 items.sort((a,b)=>(b.ratingDelta-a.ratingDelta)||(b.opDelta-a.opDelta)||(b.scoreDelta-a.scoreDelta)||((b.constant||0)-(a.constant||0)));
 const beforeRating=Number.isFinite(previous?.rating)?previous.rating:null;
 const afterRating=Number.isFinite(snapshot?.rating)?snapshot.rating:null;
 const beforeOp=Number.isFinite(previous?.op)?previous.op:null;
 const afterOp=Number.isFinite(snapshot?.op)?snapshot.op:null;
 return {
  mode:'snapshot',
  playerName:typeof profilePlayerName==='function'?profilePlayerName():'CHUNITHM Player',
  provider:current?.meta?.provider||'云端同步',
  region:libraryRegion,
  constantVersion:Number(constantVersion)||24527,
  capturedAt:Number(snapshot?.time)||Date.now(),
  beforeRating,afterRating,
  ratingDelta:beforeRating!=null&&afterRating!=null?(afterRating-beforeRating):0,
  beforeOp,afterOp,
  opMax:Number.isFinite(snapshot?.max)?snapshot.max:null,
  opDelta:beforeOp!=null&&afterOp!=null?(afterOp-beforeOp):0,
  pbCount,newPlayCount,
  lampCounts:{fc:newFC,aj:newAJ,ajc:newAJC},
  autoUnlocked:0,
  mvp:pickAttendanceMvp198(items),
  items,
  snapshotTotal:items.length,
  baseline:Boolean(snapshot?.baseline),
  partial:Boolean(snapshot?.partial)
 };
}
async function resolveAttendanceModel198(optsOrSim=false){
 const opts=(typeof optsOrSim==='object'&&optsOrSim)?optsOrSim:{simulated:Boolean(optsOrSim)};
 const allRows=getScopedRows198();
 if(opts.simulated)return buildDemoAttendanceDiff198(allRows,true);
 const sid=opts.sourceId||current?.sourceId||null;
 const snapId=Number.isInteger(Number(opts.snapshotId))&&Number(opts.snapshotId)>0?Number(opts.snapshotId):null;
 // Specific historical snapshot OR latest stored "本站同步记录" is authoritative.
 if(sid&&typeof api==='function'){
  let rec=null;
  const endpoint=snapId
   ?`/api/sources/${encodeURIComponent(sid)}/growth?kind=report&snapshot=${snapId}`
   :`/api/sources/${encodeURIComponent(sid)}/growth?kind=latest`;
  try{rec=await api(endpoint);}catch{}
  if(rec){
   if(rec.snapshot){
    const built=buildAttendanceFromSnapshot198(allRows,rec.snapshot,rec.previous,rec.changes,rec.total);
    built.snapshotId=rec.snapshot.id||snapId||null;
    built.isHistorical=Boolean(snapId);
    return built;
   }
   if(!snapId){
    const stored=typeof window.getLatestSyncDiff198==='function'?window.getLatestSyncDiff198(current?.key):null;
    if(stored&&(stored.pbCount>0||(stored.items||[]).length))return {...stored,mode:'live'};
   }
   const base=buildDemoAttendanceDiff198(allRows,false);
   return {...base,mode:'snapshot',noSnapshot:true,items:[],mvp:null,pbCount:0,newPlayCount:0,lampCounts:{fc:0,aj:0,ajc:0},snapshotTotal:0,capturedAt:Date.now(),baseline:false,partial:false};
  }
 }
 const stored=typeof window.getLatestSyncDiff198==='function'?window.getLatestSyncDiff198(current?.key):null;
 if(stored&&(stored.pbCount>0||((stored.lampCounts?.fc||0)+(stored.lampCounts?.aj||0)+(stored.lampCounts?.ajc||0))>0)){
  return {...stored,mode:'live'};
 }
 return buildDemoAttendanceDiff198(allRows,false);
}

function attRankKey222(score){
 const s=Number(score)||0;
 if(s>=1009000)return 'sssp';
 if(s>=1007500)return 'sss';
 if(s>=1005000)return 'ssp';
 if(s>=1000000)return 'ss';
 if(s>=990000)return 'sp';
 if(s>=975000)return 's';
 if(s>=950000)return 'aaa';
 if(s>=925000)return 'aa';
 if(s>=900000)return 'a';
 if(s>=800000)return 'bbb';
 if(s>=700000)return 'bb';
 if(s>=600000)return 'b';
 if(s>=500000)return 'c';
 return 'd';
}

function attResolveTheme222(themeId){
 const raw=String(themeId||document.body?.dataset?.artTheme||document.documentElement?.dataset?.artTheme||'xvx').toLowerCase();
 const map=(typeof SHARE_EXPORT_THEMES108!=='undefined'&&SHARE_EXPORT_THEMES108)?SHARE_EXPORT_THEMES108:{};
 if(map[raw])return map[raw];
 if(map.xvx)return map.xvx;
 return {
  id:'xvx',name:'X-VERSE-X',badge:'X-VERSE-X',
  bgStops:['#cbf5ff','#dcf0ff','#e7e1ff','#f4dcf6','#d6f3ff'],
  glowA:'rgba(56,189,248,0.24)',glowB:'rgba(168,85,247,0.20)',glowC:'rgba(45,212,191,0.18)',
  gridColor:'rgba(255,255,255,0.36)',stripeColor:'rgba(255,255,255,0.40)',
  accentBar:['#22d3ee','#6366f1','#c084fc','#f472b6','#34d399'],
  ink:'#231a3a',inkSub:'#584b78',inkMuted:'#7a6b9a',
  pillBg:'rgba(255,255,255,0.88)',pillBorder:'rgba(148,128,206,0.48)',pillText:'#382863',
  cardBg:'rgba(255,255,255,0.93)',cardBgTop:'rgba(249,252,255,0.98)',cardBorder:'rgba(162,144,214,0.46)',
  cardShadow:'rgba(36,26,74,0.12)',cardDivider:'rgba(154,136,204,0.28)',
  sectionBg:'rgba(255,255,255,0.88)',sectionBorder:'rgba(148,126,208,0.46)',
  sectionAccent:'#7c3aed',sectionAccentAlt:'#06b6d4',
  kpiBg:'rgba(255,255,255,0.88)',kpiBorder:'rgba(152,132,210,0.40)',
  watermark:'X',scoreNormal:'#2c2147',footerInk:'#554873',isDark:false
 };
}

function drawBadgeKeepRatio222(ctx,img,x,y,targetH,alignRight=false){
 if(!img||!img.naturalWidth||!img.naturalHeight)return 0;
 const w=Math.round(targetH*(img.naturalWidth/img.naturalHeight));
 const dx=alignRight?x-w:x;
 ctx.drawImage(img,dx,y,w,targetH);
 return w;
}

async function renderAttendanceCanvas198(model,themeId=null){
 const th=attResolveTheme222(themeId);
 const isDark=Boolean(th.isDark||['paradiselost','star','origin'].includes(th.id));
 const topItems=(model.items||[]).slice(0,20);
 const W=1080;
 const hasMvp=Boolean(model.mvp);
 const H=446+(hasMvp?252:0)+Math.max(1,topItems.length)*124+168;
 const fit=typeof fitCanvasPixels197==='function'?fitCanvasPixels197(W,H,W):{width:W,height:H,scale:1};
 const cv=document.createElement('canvas');
 cv.width=fit.width;
 cv.height=fit.height;
 const ctx=cv.getContext('2d');
 ctx.scale(fit.scale,fit.scale);

 // 1. Official CHUNITHM Theme Multi-Stop Gradient Backdrop
 const bg=ctx.createLinearGradient(0,0,W*0.35,H);
 const stops=Array.isArray(th.bgStops)&&th.bgStops.length>=2?th.bgStops:['#cbf5ff','#e7e1ff','#d6f3ff'];
 stops.forEach((c,idx)=>bg.addColorStop(idx/Math.max(1,stops.length-1),c));
 ctx.fillStyle=bg;
 ctx.fillRect(0,0,W,H);

 // Soft theme radial glows
 const drawGlow=(cx,cy,r,col)=>{
  if(!col)return;
  const g=ctx.createRadialGradient(cx,cy,10,cx,cy,r);
  g.addColorStop(0,col);
  g.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=g;
  ctx.fillRect(cx-r,cy-r,r*2,r*2);
 };
 drawGlow(W*0.86,110,480,th.glowA);
 drawGlow(W*0.14,420,440,th.glowB);
 drawGlow(W*0.80,H-220,460,th.glowC||th.glowA);

 // Subtle arcade diagonal prism bands & micro grid (crisp vector geometry, zero mud)
 ctx.save();
 ctx.strokeStyle=th.gridColor||(isDark?'rgba(255,255,255,0.06)':'rgba(255,255,255,0.34)');
 ctx.lineWidth=1;
 for(let gx=0;gx<W;gx+=48){ctx.beginPath();ctx.moveTo(gx,0);ctx.lineTo(gx,H);ctx.stroke();}
 for(let gy=0;gy<H;gy+=48){ctx.beginPath();ctx.moveTo(0,gy);ctx.lineTo(W,gy);ctx.stroke();}
 ctx.fillStyle=th.stripeColor||(isDark?'rgba(255,255,255,0.04)':'rgba(255,255,255,0.36)');
 ctx.beginPath();ctx.moveTo(W-340,0);ctx.lineTo(W,0);ctx.lineTo(W,360);ctx.lineTo(W-110,360);ctx.closePath();ctx.fill();
 ctx.beginPath();ctx.moveTo(0,H-280);ctx.lineTo(220,H-280);ctx.lineTo(70,H);ctx.lineTo(0,H);ctx.closePath();ctx.fill();
 // Etched official version watermark
 ctx.fillStyle=isDark?'rgba(255,255,255,0.06)':'rgba(255,255,255,0.44)';
 ctx.font='900 320px "Segoe UI","Arial Black",sans-serif';
 ctx.textAlign='right';
 ctx.fillText(th.watermark||'X',W+18,290);
 ctx.textAlign='left';
 ctx.restore();

 // Top rainbow/theme spectrum bar
 const barGrad=ctx.createLinearGradient(0,0,W,0);
 const barCols=Array.isArray(th.accentBar)&&th.accentBar.length>=2?th.accentBar:['#22d3ee','#6366f1','#f472b6'];
 barCols.forEach((c,idx)=>barGrad.addColorStop(idx/Math.max(1,barCols.length-1),c));
 ctx.fillStyle=barGrad;
 ctx.fillRect(0,0,W,10);

 // 2. Preload Official Assets (Jackets, Avatar, SEGA Rank & Lamp Badges, Version Logo)
 const safeMode=isSafeMode198();
 const jacketIds=[...new Set([model.mvp?.id,...topItems.map(x=>x.id)].filter(Boolean))];
 const rankKeys=[...new Set([model.mvp,...topItems].filter(Boolean).map(x=>attRankKey222(x.newScore)))];
 const lampKeys=[...new Set([model.mvp,...topItems].filter(Boolean).map(x=>x.newLamp).filter(x=>['fullcombo','alljustice','alljusticecritical'].includes(x)))];
 const avatarSrc=(()=>{
  if(safeMode)return '';
  const domImg=document.getElementById('partnerArt');
  if(domImg?.src)return domImg.src;
  try{
   const pref=typeof preferences==='function'?preferences():null;
   if(pref?.avatarData)return pref.avatarData;
   if(pref?.avatar&&typeof themeHeadURL==='function')return themeHeadURL(pref.avatar);
  }catch{}
  return '/theme/avatar-blue-whale-reference?head=1';
 })();
 const logoUrl=safeMode?'':(th.id==='mate'?'/theme/mate-logo':th.id==='xvx'?'/theme/xvx-logo?v=xvx56':'');

 const jacketMap=new Map(),rankMap=new Map(),lampMap=new Map();
 const ccAtt236=!safeMode&&typeof resolveExportCustomCard236==='function'?resolveExportCustomCard236('attendance'):null;
 const attBoardKey236=(typeof preferences==='function'?preferences()?.board:'none')||'none';
 const attCardAssets236=ccAtt236&&typeof cardRequiredAssetEntries236==='function'?cardRequiredAssetEntries236(ccAtt236,''):[];
 const cardImgMap236=new Map();
 let avatarImg=null,logoImg=null,mysteryImages=null;
 await Promise.all([
  ...(safeMode?[]:jacketIds.map(async id=>{const img=await loadImage198(`/jacket/${Number(id)}?v=90`);if(img)jacketMap.set(Number(id),img);})),
  ...rankKeys.map(async k=>{const img=await loadImage198(`/asset/music_rank_${k}`);if(img)rankMap.set(k,img);}),
  ...lampKeys.map(async k=>{const img=await loadImage198(`/asset/music_icon_${k}`);if(img)lampMap.set(k,img);}),
  ...attCardAssets236.map(async ([k,url])=>{const img=await loadImage198(url,5000);if(img)cardImgMap236.set(k,img);}),
  avatarSrc?loadImage198(avatarSrc).then(img=>{avatarImg=img;}):Promise.resolve(),
  logoUrl?loadImage198(logoUrl).then(img=>{logoImg=img;}):Promise.resolve(),
  th.isMystery?shareExportLoadAssets({kind:'attendance',theme:th.id,version:model.constantVersion})
   .then(images=>{mysteryImages=images;}):Promise.resolve()
 ]);
 if(mysteryImages){
  mysteryDrawImperialBackdrop232(ctx,mysteryImages,W,H);
  for(const [k,v] of mysteryImages)if(!cardImgMap236.has(k))cardImgMap236.set(k,v);
 }

 // 3. Hero Header Glass Card (or Custom Profile Card)
 const heroX=44,heroY=34,heroW=W-88,heroH=166;
 const attBs236=ccAtt236&&typeof resolveCardBoardSpec236==='function'?resolveCardBoardSpec236({board:attBoardKey236,theme:th.id},ccAtt236):null;
 if(ccAtt236&&typeof drawCardCustomBackdrop236==='function'){
  drawCardCustomBackdrop236(ctx,ccAtt236,cardImgMap236,heroX,heroY,heroW,heroH,26,{board:attBoardKey236,theme:th.id});
  if(typeof drawCardCustomLayers236==='function')drawCardCustomLayers236(ctx,ccAtt236,cardImgMap236,heroX,heroY,heroW,heroH,26,'back');
  ctx.save();
  roundRect198(ctx,heroX+14,heroY+14,heroW-28,heroH-28,18);
  ctx.fillStyle=attBs236?.frostBg||'rgba(255,255,255,0.62)';
  ctx.fill();
  ctx.restore();
 }else{
  ctx.save();
  ctx.shadowColor=th.cardShadow||'rgba(15,23,42,0.14)';
  ctx.shadowBlur=24;ctx.shadowOffsetY=10;
  roundRect198(ctx,heroX,heroY,heroW,heroH,26);
  const heroGrad=ctx.createLinearGradient(heroX,heroY,heroX+heroW,heroY+heroH);
  heroGrad.addColorStop(0,th.cardBgTop||th.cardBg);
  heroGrad.addColorStop(1,th.sectionBg||th.cardBg);
  ctx.fillStyle=heroGrad;ctx.fill();
  ctx.restore();
  roundRect198(ctx,heroX,heroY,heroW,heroH,26);
  ctx.strokeStyle=th.sectionBorder||th.cardBorder;ctx.lineWidth=2;ctx.stroke();
  if(mysteryImages)mysteryDrawHeroInlay232(ctx,mysteryImages,heroX,heroY+10,heroW,heroH-16,0.65);
 }

 // Left vertical theme prism strip inside hero card
 roundRect198(ctx,heroX+14,heroY+18,8,heroH-36,4);
 ctx.fillStyle=barGrad;ctx.fill();

 // Player Avatar (strict aspect ratio cover crop inside circular/squircle metallic frame)
 const avX=heroX+36,avY=heroY+25,avS=116;
 ctx.save();
 roundRect198(ctx,avX,avY,avS,avS,24);
 ctx.fillStyle=isDark?'rgba(255,255,255,0.08)':'rgba(15,23,42,0.06)';
 ctx.fill();
 ctx.clip();
 if(avatarImg&&avatarImg.naturalWidth&&avatarImg.naturalHeight){
  const iw=avatarImg.naturalWidth,ih=avatarImg.naturalHeight;
  const scale=Math.max(avS/iw,avS/ih);
  const dw=iw*scale,dh=ih*scale;
  // Bias slightly upward for character portraits so faces stay centered
  const dx=avX+(avS-dw)/2,dy=avY+Math.min(0,(avS-dh)*0.22);
  ctx.drawImage(avatarImg,dx,dy,dw,dh);
 }else{
  ctx.fillStyle=th.sectionAccent||'#7c3aed';
  ctx.font='900 44px "Segoe UI",sans-serif';
  ctx.textAlign='center';ctx.fillText('DC',avX+avS/2,avY+avS/2+15);ctx.textAlign='left';
 }
 ctx.restore();
 roundRect198(ctx,avX,avY,avS,avS,24);
 ctx.strokeStyle=th.sectionAccent||'#06b6d4';ctx.lineWidth=2.5;ctx.stroke();

 // Header Copy
 const tx=avX+avS+24;
 const modeTag=model.isHistorical?'成长记录 · 历史出勤战报':model.mode==='live'?'本次同步成长战报':model.mode==='snapshot'?'最新同步成长战报':model.mode==='simulated'?'模拟成长战报预览':'当前档案出勤概览';
 ctx.fillStyle=th.sectionAccent||'#7c3aed';
 ctx.font='800 19px "Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
 ctx.fillText(`DEEPCHUNI · ${th.name||th.badge||'CHUNITHM'}`,tx,heroY+44);

 const attName236=(ccAtt236?.name?.trim())||model.playerName||'CHUNITHM Player';
 if(ccAtt236&&typeof drawCardNameStyled236==='function'){
  drawCardNameStyled236(ctx,attName236,tx,heroY+98,540,42,attBs236?.ink||th.ink||'#1e293b',ccAtt236);
 }else{
  ctx.fillStyle=attBs236?.ink||th.ink||'#1e293b';
  ctx.font='900 42px "Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  ctx.fillText(clipText198(ctx,attName236,540),tx,heroY+98);
 }

 ctx.fillStyle=attBs236?.muted||th.inkSub||'#475569';
 ctx.font='700 20px "Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
 ctx.fillText(`${modeTag}  ·  ${formatDateUTC8_198(model.capturedAt)}`,tx,heroY+136);

 // Right side of Hero: Official Logo or Theme Badge + Scope Pill
 const scopeInfo=typeof ratingScope==='function'?ratingScope(model.region||libraryRegion,model.constantVersion||constantVersion):{newLabel:'XV＋XVX'};
 const badgeTxt=scopeInfo.newLabel?`B30+N20 · ${scopeInfo.newLabel}`:'CHUNITHM';
 if(logoImg&&logoImg.naturalWidth){
  drawBadgeKeepRatio222(ctx,logoImg,heroX+heroW-26,heroY+24,54,true);
 }else{
  ctx.font='900 20px "Segoe UI",sans-serif';
  const tw=ctx.measureText(th.badge||'CHUNITHM').width+28;
  roundRect198(ctx,heroX+heroW-26-tw,heroY+28,tw,36,18);
  ctx.fillStyle=th.sectionAccent||'#7c3aed';ctx.fill();
  ctx.fillStyle='#ffffff';
  ctx.fillText(th.badge||'CHUNITHM',heroX+heroW-26-tw+14,heroY+52);
 }
 ctx.font='700 18px "Segoe UI","PingFang SC",sans-serif';
 const bw=ctx.measureText(badgeTxt).width+30;
 roundRect198(ctx,heroX+heroW-26-bw,heroY+104,bw,38,19);
 ctx.fillStyle=th.pillBg;ctx.fill();
 ctx.strokeStyle=th.pillBorder;ctx.lineWidth=1.5;ctx.stroke();
 ctx.fillStyle=th.pillText||th.ink;
 ctx.fillText(badgeTxt,heroX+heroW-26-bw+15,heroY+129);
 if(ccAtt236&&typeof drawCardCustomLayers236==='function'){
  drawCardCustomLayers236(ctx,ccAtt236,cardImgMap236,heroX,heroY,heroW,heroH,26,'front');
 }

 // 4. KPI 4-Column Arcade Strip (clean single-row 4 cards!)
 const kpiY=heroY+heroH+20,kpiGap=16,kpiW=(heroW-kpiGap*3)/4,kpiH=134;
 const rtDeltaStr=model.ratingDelta>0.0005?`+${fixed198(model.ratingDelta,2)}`:(model.ratingDelta<-0.0005?fixed198(model.ratingDelta,2):'持平');
 const opDeltaStr=model.opDelta>0.004?`+${opFixed198(model.opDelta,2)}`:(model.opDelta<-0.004?opFixed198(model.opDelta,2):'持平');
 const totalLamps=(model.lampCounts?.fc||0)+(model.lampCounts?.aj||0)+(model.lampCounts?.ajc||0);
 const lampBreakdown=[model.lampCounts?.ajc?`AJC×${model.lampCounts.ajc}`:'',model.lampCounts?.aj?`AJ×${model.lampCounts.aj}`:'',model.lampCounts?.fc?`FC×${model.lampCounts.fc}`:''].filter(Boolean).join(' ')||'待点亮';
 const kpis=[
  {label:'RATING',val:model.afterRating!=null?fixed198(model.afterRating,2):'—',sub:rtDeltaStr,accent:th.sectionAccent||'#7c3aed',highlight:model.ratingDelta>0.0005},
  {label:'玩家 OP',val:model.afterOp!=null?opFixed198(model.afterOp,2):'—',sub:model.opMax?`${opDeltaStr} · ${opFixed198((model.afterOp/model.opMax)*100,2)}%`:opDeltaStr,accent:th.sectionAccentAlt||'#06b6d4',highlight:model.opDelta>0.004},
  {label:model.mode==='snapshot'?'本次同步':'推新 PB',val:model.mode==='snapshot'?`${model.snapshotTotal||0} 张`:`${model.pbCount||0} 首`,sub:model.newPlayCount?`推新 ${model.pbCount||0} · 初见 ${model.newPlayCount}`:`推新 ${model.pbCount||0} 张`,accent:'#10b981',highlight:(model.snapshotTotal||model.pbCount||0)>0},
  {label:'新亮灯',val:`${totalLamps} 盏`,sub:lampBreakdown,accent:'#f59e0b',highlight:totalLamps>0}
 ];
 for(let i=0;i<kpis.length;i++){
  const k=kpis[i],kx=heroX+i*(kpiW+kpiGap);
  ctx.save();
  ctx.shadowColor=th.cardShadow||'rgba(15,23,42,0.10)';ctx.shadowBlur=14;ctx.shadowOffsetY=6;
  roundRect198(ctx,kx,kpiY,kpiW,kpiH,20);
  ctx.fillStyle=th.kpiBg||th.cardBg;ctx.fill();
  ctx.restore();
  roundRect198(ctx,kx,kpiY,kpiW,kpiH,20);
  ctx.strokeStyle=k.highlight?k.accent:(th.kpiBorder||th.cardBorder);
  ctx.lineWidth=k.highlight?2.2:1.5;ctx.stroke();

  // Top mini color accent bar inside KPI
  roundRect198(ctx,kx+18,kpiY+14,36,5,2.5);
  ctx.fillStyle=k.accent;ctx.fill();

  ctx.fillStyle=th.inkMuted||th.inkSub;
  ctx.font='800 17px "Segoe UI","PingFang SC",sans-serif';
  ctx.fillText(k.label,kx+18,kpiY+42);

  ctx.fillStyle=th.ink||'#0f172a';
  ctx.font='900 36px "Segoe UI","PingFang SC",sans-serif';
  ctx.fillText(clipText198(ctx,k.val,kpiW-32),kx+18,kpiY+86);

  ctx.fillStyle=k.highlight?k.accent:(th.inkSub||'#475569');
  ctx.font='700 17px "Segoe UI","PingFang SC",sans-serif';
  ctx.fillText(clipText198(ctx,k.sub,kpiW-32),kx+18,kpiY+116);
 }

 let cursorY=kpiY+kpiH+24;

 // 5. Featured MVP Spotlight Card
 if(model.mvp){
  const m=model.mvp;
  const dc=DIFF_COLOR198[m.level_index]||'#a855f7';
  const mH=224;
  ctx.save();
  ctx.shadowColor=th.cardShadow||'rgba(15,23,42,0.16)';ctx.shadowBlur=24;ctx.shadowOffsetY=10;
  roundRect198(ctx,heroX,cursorY,heroW,mH,24);
  const mBg=ctx.createLinearGradient(heroX,cursorY,heroX+heroW,cursorY+mH);
  mBg.addColorStop(0,th.cardBgTop||th.cardBg);
  mBg.addColorStop(1,isDark?'rgba(30,41,59,0.92)':(th.sectionBg||th.cardBg));
  ctx.fillStyle=mBg;ctx.fill();
  ctx.restore();
  roundRect198(ctx,heroX,cursorY,heroW,mH,24);
  ctx.strokeStyle=th.sectionAccent||'#f59e0b';ctx.lineWidth=2.5;ctx.stroke();

  // Left foil stripe
  roundRect198(ctx,heroX+12,cursorY+18,8,mH-36,4);
  ctx.fillStyle=dc;ctx.fill();

  drawJacketTile198(ctx,jacketMap.get(Number(m.id)),heroX+36,cursorY+30,164,18,dc);

  const mx=heroX+224;
  // MVP Ribbon + Difficulty Pill
  roundRect198(ctx,mx,cursorY+28,156,34,17);
  ctx.fillStyle=th.sectionAccent||'#f59e0b';ctx.fill();
  ctx.fillStyle='#ffffff';
  ctx.font='900 18px "Segoe UI","PingFang SC",sans-serif';
  ctx.fillText('★ 本次 MVP',mx+22,cursorY+51);

  const diffTxt=`${DIFF_SHORT198[m.level_index]||'MAS'}${Number.isFinite(m.constant)?' '+m.constant.toFixed(1):''}`;
  ctx.font='800 18px "Segoe UI",sans-serif';
  const dw=ctx.measureText(diffTxt).width+28;
  roundRect198(ctx,mx+168,cursorY+28,dw,34,17);
  ctx.fillStyle=dc;ctx.fill();
  ctx.fillStyle='#ffffff';
  ctx.fillText(diffTxt,mx+168+14,cursorY+51);

  // Official SEGA Rank & Lamp badges on right top of MVP card
  const mRankImg=rankMap.get(attRankKey222(m.newScore));
  const mLampImg=m.newLamp?lampMap.get(m.newLamp):null;
  let badgeRight=heroX+heroW-28;
  if(mLampImg){
   const lw=drawBadgeKeepRatio222(ctx,mLampImg,badgeRight,cursorY+30,30,true);
   badgeRight-=lw+10;
  }
  if(mRankImg){
   drawBadgeKeepRatio222(ctx,mRankImg,badgeRight,cursorY+30,30,true);
  }

  ctx.fillStyle=th.ink||'#0f172a';
  ctx.font='900 34px "Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  ctx.fillText(clipText198(ctx,m.title,heroW-260),mx,cursorY+110);

  const scoreLine=m.oldScore!=null&&m.scoreDelta>0
   ?`${m.oldScore.toLocaleString()}  →  ${m.newScore.toLocaleString()}   (+${m.scoreDelta.toLocaleString()})`
   :`${Number(m.newScore||0).toLocaleString()}${m.newLamp&&LAMP_LABEL198[m.newLamp]?' · '+LAMP_LABEL198[m.newLamp]:''}`;
  ctx.fillStyle=th.sectionAccent||'#ea580c';
  ctx.font='900 28px "Segoe UI",monospace,sans-serif';
  ctx.fillText(clipText198(ctx,scoreLine,heroW-260),mx,cursorY+154);

  const gainLine=[
   Number.isFinite(m.newRating)&&m.newRating>0?`单曲 RT ${fixed198(m.newRating,2)}`:'',
   m.ratingDelta>0.001?`(+${fixed198(m.ratingDelta,2)})`:'',
   m.opDelta>0.004?`OP +${opFixed198(m.opDelta,2)}`:'',
   m.newLamp&&LAMP_LABEL198[m.newLamp]?`点亮 ${LAMP_LABEL198[m.newLamp]}`:''
  ].filter(Boolean).join('  ·  ')||'保持手感，继续推分！';
  ctx.fillStyle=th.inkSub||'#475569';
  ctx.font='700 20px "Segoe UI","PingFang SC",sans-serif';
  ctx.fillText(clipText198(ctx,gainLine,heroW-260),mx,cursorY+192);

  cursorY+=mH+28;
 }

 // 6. Section Banner
 const secH=44;
 if(mysteryImages){
  mysteryDrawSectionPlaque232(ctx,heroX,cursorY,heroW,secH,14,mysteryImages,'tiger');
 }else{
  roundRect198(ctx,heroX,cursorY,heroW,secH,14);
  ctx.fillStyle=th.sectionBg||th.cardBg;ctx.fill();
  ctx.strokeStyle=th.sectionBorder||th.cardBorder;ctx.lineWidth=1.5;ctx.stroke();
 }
 roundRect198(ctx,heroX+12,cursorY+11,6,22,3);
 ctx.fillStyle=th.sectionAccent||'#7c3aed';ctx.fill();
 ctx.fillStyle=mysteryImages?'#fff6d6':th.ink||'#0f172a';
 ctx.font='800 20px "Segoe UI","PingFang SC",sans-serif';
 const listHeading=model.mode==='overview'
  ?'TOP HIGHLIGHTS · 当前高光成绩'
  :model.mode==='snapshot'
   ?`成长推分明细${(model.snapshotTotal||0)>topItems.length?`（精选前 ${topItems.length} / 共 ${model.snapshotTotal} 张）`:`（共 ${topItems.length} 张）`}`
   :'PB HIGHLIGHTS · 本次推新清单';
 ctx.fillText(listHeading,heroX+28,cursorY+29);
 cursorY+=secH+14;

 // 7. Song Progress Cards (with real official SEGA Rank & Lamp badges!)
 if(!topItems.length){
  roundRect198(ctx,heroX,cursorY,heroW,104,20);
  ctx.fillStyle=th.cardBg;ctx.fill();
  ctx.strokeStyle=th.cardBorder;ctx.lineWidth=1.5;ctx.stroke();
  ctx.fillStyle=th.inkSub||'#475569';
  ctx.font='700 22px "Segoe UI","PingFang SC",sans-serif';
  ctx.fillText(model.mode==='snapshot'?(model.baseline?'首次基线记录，不计作新增进步。':'本次同步没有新增或变更谱面。'):'暂无推新曲目，去机厅打几首再回来同步吧！',heroX+28,cursorY+60);
  cursorY+=124;
 }else{
  for(const it of topItems){
   const dc=DIFF_COLOR198[it.level_index]||'#a855f7';
   ctx.save();
   ctx.shadowColor=th.cardShadow||'rgba(15,23,42,0.08)';ctx.shadowBlur=12;ctx.shadowOffsetY=4;
   roundRect198(ctx,heroX,cursorY,heroW,110,18);
   ctx.fillStyle=th.cardBg;ctx.fill();
   ctx.restore();
   roundRect198(ctx,heroX,cursorY,heroW,110,18);
   ctx.strokeStyle=th.cardBorder;ctx.lineWidth=1.5;ctx.stroke();

   // Difficulty color stripe
   roundRect198(ctx,heroX+10,cursorY+14,7,82,3.5);
   ctx.fillStyle=dc;ctx.fill();

   drawJacketTile198(ctx,jacketMap.get(Number(it.id)),heroX+28,cursorY+14,82,12,dc);

   // Left song title + constant/diff pill
   const lx=heroX+126;
   ctx.fillStyle=th.ink||'#0f172a';
   ctx.font='800 25px "Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
   ctx.fillText(clipText198(ctx,it.title,470),lx,cursorY+46);

   // Diff badge pill
   const dLbl=`${DIFF_SHORT198[it.level_index]||'MAS'} ${Number.isFinite(it.constant)?it.constant.toFixed(1):(it.level||'')}`;
   ctx.font='800 16px "Segoe UI",sans-serif';
   const dlw=ctx.measureText(dLbl).width+18;
   roundRect198(ctx,lx,cursorY+62,dlw,28,8);
   ctx.fillStyle=dc;ctx.fill();
   ctx.fillStyle='#ffffff';
   ctx.fillText(dLbl,lx+9,cursorY+82);

   // OP / Rating meta next to diff pill
   const metaParts=[];
   if(it.isNewPlay)metaParts.push('初见新谱');
   if(it.opDelta>0.004)metaParts.push(`OP +${opFixed198(it.opDelta,2)}`);
   if(it.ratingDelta>0.001)metaParts.push(`RT +${fixed198(it.ratingDelta,2)}`);
   if(metaParts.length){
    ctx.fillStyle=th.inkSub||'#475569';
    ctx.font='700 17px "Segoe UI","PingFang SC",sans-serif';
    ctx.fillText(metaParts.join(' · '),lx+dlw+12,cursorY+82);
   }

   // Right column: Score + Official SEGA Rank/Lamp badges + Delta
   const rx=heroX+heroW-24;
   ctx.textAlign='right';
   ctx.fillStyle=th.scoreNormal||th.ink||'#0f172a';
   ctx.font='900 28px "Segoe UI",monospace,sans-serif';
   ctx.fillText(Number(it.newScore||0).toLocaleString(),rx,cursorY+44);

   const deltaTxt=it.scoreDelta>0?`+${it.scoreDelta.toLocaleString()}`:(it.isNewPlay?'NEW':'已收录');
   ctx.fillStyle=it.scoreDelta>0?(isDark?'#34d399':'#059669'):(th.inkMuted||'#64748b');
   ctx.font='800 18px "Segoe UI",monospace,sans-serif';
   const deltaW=ctx.measureText(deltaTxt).width;
   ctx.fillText(deltaTxt,rx,cursorY+84);
   ctx.textAlign='left';

   // Official SEGA Rank & Lamp badges aligned neatly to the left of deltaTxt!
   let bx=rx-deltaW-12;
   const lImg=it.newLamp?lampMap.get(it.newLamp):null;
   if(lImg){
    const lw=drawBadgeKeepRatio222(ctx,lImg,bx,cursorY+64,22,true);
    bx-=lw+8;
   }
   const rImg=rankMap.get(attRankKey222(it.newScore));
   if(rImg){
    drawBadgeKeepRatio222(ctx,rImg,bx,cursorY+64,22,true);
   }

   cursorY+=124;
  }
 }

 // 8. Themed Footer + Official Non-Official Notice
 ctx.strokeStyle=th.cardDivider||'rgba(148,163,184,0.28)';
 ctx.lineWidth=1.5;
 ctx.beginPath();ctx.moveTo(heroX,H-92);ctx.lineTo(W-heroX,H-92);ctx.stroke();

 ctx.fillStyle=mysteryImages?'#ffe79b':th.footerInk||th.inkSub||'#475569';
 ctx.font='800 20px "Segoe UI","PingFang SC",sans-serif';
 ctx.fillText(`deepchuni.xyz  ·  CHUNITHM 成长记录与出勤战报  ·  ${th.name||'X-VERSE-X'}`,heroX,H-54);

 ctx.fillStyle=mysteryImages?'#ffdd98':th.inkMuted||th.footerInk||'#64748b';
 ctx.font='600 16px "Segoe UI","PingFang SC",sans-serif';
 ctx.fillText('非官方第三方玩家工具 · CHUNITHM 曲绘、角色及评级素材版权归 © SEGA 及原版权方所有',heroX,H-24);

 const out=await canvasToPreviewAndBlob198(cv);
 if(typeof releaseCanvasVram197==='function')releaseCanvasVram197(cv);
 return {...out,width:fit.width,height:fit.height};
}

let attObjectUrl198=null;
async function openAttendanceReport198(opts={}){
 let dlg=document.getElementById('attendanceDialog198');
 if(!dlg){
  dlg=document.createElement('dialog');
  dlg.id='attendanceDialog198';
  dlg.className='insight198-dialog';
  dlg.setAttribute('aria-labelledby','attTitle198');
  bindDialogBackdrop198(dlg);
  dlg.addEventListener('close',()=>{
   if(attObjectUrl198){URL.revokeObjectURL(attObjectUrl198);attObjectUrl198=null;}
  });
  document.body.append(dlg);
 }
 dlg.innerHTML=`
  <form method="dialog" class="dialoghead">
   <h2 id="attTitle198">成长记录战报 · 游戏主题长图</h2>
   <button type="submit" class="textbtn" value="close" aria-label="关闭">关闭</button>
  </form>
  <div class="insight198-body" id="attBody198"><p class="insight198-loading">正在整理成长战报…</p></div>`;
 if(!dlg.open)dlg.showModal();

 const allThemes=[
  ['xvx','X-VERSE-X'],['mate','MATE'],['luminous','LUMINOUS'],['sun','SUN'],
  ['new','NEW'],['paradiselost','PARADISE LOST'],['crystal','CRYSTAL'],
  ['amazon','AMAZON'],['star','STAR'],['air','AIR'],['origin','ORIGIN'],
  ['mystery','神秘']
 ];
 let activeTheme=String(opts.theme||document.body?.dataset?.artTheme||document.documentElement?.dataset?.artTheme||'xvx').toLowerCase();
 if(!allThemes.some(([id])=>id===activeTheme))activeTheme='xvx';

 async function paint(simulated=false){
  const body=dlg.querySelector('#attBody198');
  if(!body)return;
  const model=await resolveAttendanceModel198({simulated,sourceId:opts.sourceId,snapshotId:opts.snapshotId});
  const allRows=getScopedRows198();
  const rowMap=new Map(allRows.map(r=>[chartKey(r),r]));
  const totalLamps=(model.lampCounts?.fc||0)+(model.lampCounts?.aj||0)+(model.lampCounts?.ajc||0);
  const rtDeltaTxt=model.ratingDelta>0.0005?`+${fixed198(model.ratingDelta,2)}`:(model.ratingDelta<-0.0005?fixed198(model.ratingDelta,2):'持平');
  const opDeltaTxt=model.opDelta>0.004?`+${opFixed198(model.opDelta,2)}`:(model.opDelta<-0.004?opFixed198(model.opDelta,2):'持平');
  const noticeTxt=model.mode==='live'
   ?`已捕获 ${formatDateUTC8_198(model.capturedAt)} 同步变动（${esc198(model.provider)}）`
   :model.mode==='snapshot'
   ?(model.noSnapshot?'暂无本站同步记录，先同步一次成绩':model.baseline?`首次基线记录（${formatDateUTC8_198(model.capturedAt)}）· 不计作新增进步`:`${model.isHistorical?`历史成长记录（Rating ${model.afterRating!=null?fixed198(model.afterRating,2):'—'}）`:'最近一次本站同步记录'}（${formatDateUTC8_198(model.capturedAt)}）· ${model.snapshotTotal||0} 张谱面${model.partial?' · 部分成绩':''}`)
   :model.mode==='simulated'
   ?'模拟成长战报预览：展示 11 套官方游戏主题 1080px 战报长图效果'
   :'当前档案暂无本站同步记录，先同步一次成绩再生成战报';

  body.innerHTML=`
   <div class="att198-notice-bar">
    <span>${noticeTxt}</span>
    <div class="att198-notice-btns">
     <button type="button" class="btn small" id="attBackGrowth222">返回成长记录</button>
     <button type="button" class="btn small${simulated?' gold':''}" id="attToggleSim198">${simulated?'切回真实数据':'预览模拟效果'}</button>
    </div>
   </div>
   <div class="att-theme-bar222">
    <label for="attThemeSelect222">战报游戏主题
     <select id="attThemeSelect222" class="select">${allThemes.map(([id,name])=>`<option value="${id}"${id===activeTheme?' selected':''}>${name}</option>`).join('')}</select>
    </label>
    <span class="note">自动贴合官方主题配色、玩家立绘与 SEGA 评级/点灯印章</span>
   </div>
   <div class="insight198-kpi-grid">
    <div class="insight198-kpi"><small>Rating</small><b>${model.afterRating!=null?fixed198(model.afterRating,2):'—'}</b><em class="${model.ratingDelta>0.0005?'is-up':''}">${rtDeltaTxt}</em></div>
    <div class="insight198-kpi"><small>玩家 OP</small><b>${model.afterOp!=null?opFixed198(model.afterOp,2):'—'}</b><em class="${model.opDelta>0.004?'is-up':''}">${opDeltaTxt}</em></div>
    <div class="insight198-kpi"><small>${model.mode==='snapshot'?'本次同步谱面':'推新曲目 (PB)'}</small><b>${model.mode==='snapshot'?`${model.snapshotTotal||0} 张`:`${model.pbCount||0} 首`}</b><em>${model.mode==='snapshot'?(model.snapshotTotal?`推新 ${model.pbCount||0} 张${model.newPlayCount?` · 初见 ${model.newPlayCount}`:''}`:'本次记录无新增谱面'):(model.newPlayCount?`含初见 ${model.newPlayCount} 首`:'新纪录统计')}</em></div>
    <div class="insight198-kpi"><small>新点亮灯</small><b>${totalLamps} 盏</b><em>FC ${model.lampCounts?.fc||0} · AJ ${model.lampCounts?.aj||0} · 理论 ${model.lampCounts?.ajc||0}</em></div>
   </div>
   <div class="att198-layout">
    <div class="att198-list-col">
     <h3>${model.mode==='overview'?'当前高光曲目':'本次成长谱面明细'}</h3>
     <div class="att198-items">
      ${(model.items||[]).length?(model.items||[]).slice(0,60).map(it=>`
       <button type="button" class="att198-item" data-att-open="${it.id}:${it.level_index}">
        <span class="att198-diff" style="--dc:${DIFF_COLOR198[it.level_index]||'#a855f7'}">${DIFF_SHORT198[it.level_index]||'MAS'}</span>
        <span class="att198-item-main">
         <b>${model.mvp&&it.id===model.mvp.id&&it.level_index===model.mvp.level_index?'★ ':''}${esc198(it.title)}</b>
         <small>${Number.isFinite(it.constant)?'定数 '+it.constant.toFixed(1):''}${it.opDelta>0.004?` · OP +${opFixed198(it.opDelta,2)}`:''}${it.ratingDelta>0.001?` · 单曲 +${fixed198(it.ratingDelta,2)}`:''}</small>
        </span>
        <span class="att198-item-score">
         <b>${Number(it.newScore||0).toLocaleString()}</b>
         <small class="${it.scoreDelta>0?'is-up':''}">${it.scoreDelta>0?`+${it.scoreDelta.toLocaleString()}`:(it.newLamp&&LAMP_LABEL198[it.newLamp]?LAMP_LABEL198[it.newLamp]:'—')}</small>
        </span>
       </button>`).join(''):`<p class="insight198-empty">${model.mode==='snapshot'?(model.noSnapshot?'暂无本站同步记录，先同步一次成绩。':model.baseline?'首次基线记录不计作新增。':'本次同步没有新增或变更谱面。'):'暂无推新记录，同步最新成绩后自动生成。'}</p>`}
     </div>
    </div>
    <div class="att198-preview-col">
     <div class="att198-preview-head">
      <h3>1080px 游戏主题战报图</h3>
      <button type="button" class="btn gold small" id="attDownloadBtn198" disabled>生成中…</button>
     </div>
     <div class="att198-canvas-wrap" id="attPreviewHost198"><p class="insight198-loading">正在绘制游戏主题战报图…</p></div>
     <p class="att198-save-tip">${isInAppWebView198()?'检测到微信 / QQ 内置浏览器：长按上方图片即可直接保存到相册。':'支持一键下载高清 PNG 发群 / 朋友圈，已适配 11 套官方主题与安全显存上限。'}</p>
    </div>
   </div>`;

  body.querySelector('#attToggleSim198').onclick=()=>paint(!simulated);
  body.querySelector('#attBackGrowth222')?.addEventListener('click',()=>{
   dlg.close();
   if(typeof openGrowth79==='function')openGrowth79(opts.sourceId||current?.sourceId);
  });
  body.querySelectorAll('[data-att-open]').forEach(btn=>{
   btn.onclick=()=>{
    const r=rowMap.get(btn.dataset.attOpen);
    if(r&&typeof detail==='function'){dlg.close();detail(r);}
   };
  });

  const renderPoster=async()=>{
   const host=body.querySelector('#attPreviewHost198');
   const dlBtn=body.querySelector('#attDownloadBtn198');
   if(dlBtn){dlBtn.disabled=true;dlBtn.textContent='绘制中…';}
   try{
    const rendered=await renderAttendanceCanvas198(model,activeTheme);
    if(attObjectUrl198){URL.revokeObjectURL(attObjectUrl198);attObjectUrl198=null;}
    if(rendered.isObjectUrl)attObjectUrl198=rendered.url;
    if(host&&host.isConnected){
     host.innerHTML=`<img class="insight198-preview-img" src="${rendered.url}" alt="${esc198(model.playerName)} 成长战报 (${rendered.width}×${rendered.height})">`;
    }
    if(dlBtn&&dlBtn.isConnected){
     dlBtn.disabled=false;
     dlBtn.textContent=`下载 PNG (${rendered.width}×${rendered.height})`;
     dlBtn.onclick=()=>downloadBlobOrUrl198(rendered.blob,rendered.url,`DeepChuni_Report_${activeTheme}_${formatDateUTC8_198(model.capturedAt).slice(0,10)}.png`);
    }
   }catch(err){
    if(host)host.innerHTML=`<p class="insight198-empty">战报图绘制失败：${esc198(err?.message||'请重试')}</p>`;
   }
  };
  body.querySelector('#attThemeSelect222')?.addEventListener('change',e=>{
   activeTheme=e.target.value||'xvx';
   renderPoster();
  });
  await renderPoster();
 }

 await paint(Boolean(opts.simulated));
}

// ============================================================================
// PART C · v199 RIVAL 1v1 HEAD-TO-HEAD COMPARE (SVG DIAGONAL SCATTER + REVENGE)
// ============================================================================
function ensureRivalDialog199(){
 let dlg=document.getElementById('rivalDialog199');
 if(dlg)return dlg;
 dlg=document.createElement('dialog');
 dlg.id='rivalDialog199';
 dlg.className='insight198-dialog rival199-dialog';
 dlg.setAttribute('closedby','any');
 dlg.setAttribute('aria-labelledby','rivalTitle199');
 dlg.innerHTML=`
  <form method="dialog" class="dialoghead insight198-head">
   <div>
    <h2 id="rivalTitle199">劲敌 1v1 踩头对比</h2>
    <p class="insight198-sub" id="rivalSub199">对角散点图一眼定位胜负分布与险败复仇谱面，最多绑定 10 位授权劲敌</p>
   </div>
   <button class="btn small insight198-close" value="close" aria-label="关闭">关闭</button>
  </form>
  <div class="insight198-body" id="rivalBody199"></div>`;
 dlg.addEventListener('close',()=>{dlg.returnValue='';});
 document.body.appendChild(dlg);
 return dlg;
}

function buildDemoRivalCompare199(filterLevel=''){
 const allRows=getScopedRows198().filter(r=>r.played&&Number.isInteger(r.score)&&r.level_index<5);
 const scope=typeof ratingScope==='function'?ratingScope(libraryRegion,constantVersion):{version:24500,newVersions:[24000,24500],legacy:false};
 const myPr=profileRating(allRows,scope.version,scope.newVersions);
 const myOp=calculateOP(allRows,true);
 let wins=0,ties=0,losses=0,deltaSum=0;
 const pairs=[],closeLosses=[],biggestWins=[];
 const pool=allRows.filter(r=>!filterLevel||String(r.level||'')===filterLevel).slice(0,120);
 for(let i=0;i<pool.length;i++){
  const r=pool[i];
  // Deterministic realistic spread around player's score so diagonal scatter & close losses are genuinely informative
  const h=((r.id*2654435761)^(r.level_index*1013904223))>>>0;
  const bucket=h%10;
  let shift=0;
  if(bucket<3)shift=(h%1900)+120;         // close loss (-120..-2020)
  else if(bucket<5)shift=(h%4200)+2100;   // larger loss
  else if(bucket===5)shift=0;             // tie
  else shift=-((h%3600)+180);             // win
  const rvScore=Math.max(965000,Math.min(1010000,r.score+shift));
  const delta=r.score-rvScore;
  deltaSum+=delta;
  const entry={
   id:r.id,title:r.title,level_index:r.level_index,level:r.level,
   constant:Number.isFinite(r.constant)?r.constant:null,
   myScore:r.score,rivalScore:rvScore,delta,
   myLamp:r.full_combo||'',rivalLamp:rvScore===1010000?'alljusticecritical':rvScore>=1008500?'alljustice':''
  };
  pairs.push(entry);
  if(delta>0){wins++;biggestWins.push(entry);}
  else if(delta<0){losses++;closeLosses.push(entry);}
  else ties++;
 }
 closeLosses.sort((a,b)=>Math.abs(a.delta)-Math.abs(b.delta));
 biggestWins.sort((a,b)=>b.delta-a.delta);
 const total=wins+ties+losses;
 const myRt=Number(fixed198(myPr?.value??0,2));
 const rvRt=Number(fixed198(Math.max(0,myRt+0.08),2));
 return {
  isDemo:true,
  scope:{region:libraryRegion||'cn',version:constantVersion||24527,label:'演示劲敌对比',level:filterLevel},
  me:{name:current?.player?.name||'当前玩家',rating:myRt,op:Number(opFixed198(myOp?.op??0,2)),opPct:Number(opFixed198(myOp?.pct??0,2)),playedCount:allRows.length},
  rival:{userId:'demo-rival',alias:'演示劲敌',handle:'demo-rival',showcaseEnabled:false,name:'演示劲敌',rating:rvRt,op:Number(opFixed198((myOp?.op??0)+12.5,2)),opPct:Number(opFixed198(Math.min(100,(myOp?.pct??0)+0.15),2)),playedCount:allRows.length},
  summary:{total,wins,ties,losses,avgDelta:total?Math.round(deltaSum/total):0},
  pairs,
  closeLosses:closeLosses.slice(0,20),
  biggestWins:biggestWins.slice(0,10)
 };
}

function renderRivalScatterSvg199(cmp){
 const W=540,H=360,padL=58,padR=24,padT=20,padB=44;
 const plotW=W-padL-padR,plotH=H-padT-padB;
 const pairs=Array.isArray(cmp.pairs)?cmp.pairs:[];
 let lowest=1010000;
 for(const p of pairs){
  if(p.myScore<lowest)lowest=p.myScore;
  if(p.rivalScore<lowest)lowest=p.rivalScore;
 }
 const maxS=1010000;
 let minS=975000,ticks=[
  {s:975000,lb:'975k'},{s:985000,lb:'985k'},{s:995000,lb:'995k'},{s:1005000,lb:'1005k'},{s:1010000,lb:'1010k'}
 ];
 if(pairs.length&&lowest>=1004500){
  minS=1004000;
  ticks=[{s:1004000,lb:'1004k'},{s:1005500,lb:'1005.5k'},{s:1007500,lb:'SSS'},{s:1009000,lb:'SSS+'},{s:1010000,lb:'1010k'}];
 }else if(pairs.length&&lowest>=998000){
  minS=998000;
  ticks=[{s:998000,lb:'998k'},{s:1001000,lb:'1001k'},{s:1004000,lb:'1004k'},{s:1007500,lb:'SSS'},{s:1010000,lb:'1010k'}];
 }else if(pairs.length&&lowest>=988000){
  minS=988000;
  ticks=[{s:988000,lb:'988k'},{s:994000,lb:'994k'},{s:1000000,lb:'SS'},{s:1005000,lb:'SS+'},{s:1010000,lb:'1010k'}];
 }
 const span=maxS-minS;
 const clampX=s=>padL+Math.max(0,Math.min(1,(s-minS)/span))*plotW;
 const clampY=s=>padT+(1-Math.max(0,Math.min(1,(s-minS)/span)))*plotH;
 const gridLines=ticks.map(t=>{
  const x=clampX(t.s).toFixed(1),y=clampY(t.s).toFixed(1);
  return `
   <line x1="${x}" y1="${padT}" x2="${x}" y2="${padT+plotH}" class="rv199-grid"/>
   <line x1="${padL}" y1="${y}" x2="${padL+plotW}" y2="${y}" class="rv199-grid"/>
   <text x="${x}" y="${padT+plotH+16}" text-anchor="middle" class="rv199-axis-txt">${t.lb}</text>
   <text x="${padL-8}" y="${(Number(y)+4).toFixed(1)}" text-anchor="end" class="rv199-axis-txt">${t.lb}</text>`;
 }).join('');
 const dotOrder=pairs.map((p,idx)=>({p,idx,kind:p.delta>0?'win':p.delta===0?'tie':(Math.abs(p.delta)<=2500?'close':'loss')}))
  .sort((a,b)=>({win:0,tie:1,loss:2,close:3}[a.kind]-{win:0,tie:1,loss:2,close:3}[b.kind]));
 const dots=dotOrder.map(({p,idx,kind})=>{
  const cx=clampX(p.rivalScore).toFixed(1);
  const cy=clampY(p.myScore).toFixed(1);
  const r=kind==='close'?4.8:4.0;
  const label=`${p.title} [${DIFF_SHORT198[p.level_index]||'MAS'}] 我方 ${p.myScore} vs 对手 ${p.rivalScore} (${p.delta>=0?'+':''}${p.delta})`;
  return `<circle cx="${cx}" cy="${cy}" r="${r}" class="rv199-dot is-${kind}" data-rv-idx="${idx}" tabindex="0" aria-label="${esc198(label)}"><title>${esc198(label)}</title></circle>`;
 }).join('');
 return `
  <figure class="rival199-scatter-fig">
   <svg class="rival199-scatter" viewBox="0 0 ${W} ${H}" role="img" aria-label="我方与劲敌 ${esc198(cmp.rival.name)} 同谱成绩对角散点图：对角线左上方共 ${cmp.summary.wins} 谱胜出，右下方共 ${cmp.summary.losses} 谱待复仇">
    <rect x="${padL}" y="${padT}" width="${plotW}" height="${plotH}" rx="8" class="rv199-plot-bg"/>
    ${gridLines}
    <line x1="${padL}" y1="${padT+plotH}" x2="${padL+plotW}" y2="${padT}" class="rv199-diag"/>
    <text x="${padL+10}" y="${padT+18}" class="rv199-zone-win">↖ 我方胜出区 (${cmp.summary.wins})</text>
    <text x="${padL+plotW-10}" y="${padT+plotH-10}" text-anchor="end" class="rv199-zone-loss">对手领先 / 复仇区 (${cmp.summary.losses}) ↘</text>
    ${dots}
    <text x="${padL+plotW/2}" y="${H-6}" text-anchor="middle" class="rv199-axis-title">对手分数 (${esc198(cmp.rival.name)}) →</text>
    <text x="15" y="${padT+plotH/2}" text-anchor="middle" transform="rotate(-90 15 ${padT+plotH/2})" class="rv199-axis-title">我方分数 →</text>
   </svg>
   <figcaption class="rival199-caption">
    <span><i class="rv199-sw is-win"></i>胜出</span>
    <span><i class="rv199-sw is-tie"></i>打平</span>
    <span><i class="rv199-sw is-close"></i>2,500 分内险败（重点复仇）</span>
    <span><i class="rv199-sw is-loss"></i>较大分差</span>
    <span class="rv199-cap-hint">点击或聚焦散点查看曲目详情</span>
   </figcaption>
  </figure>`;
}

async function openRivalCompare199(opts={}){
 const dlg=ensureRivalDialog199();
 const body=dlg.querySelector('#rivalBody199');
 if(!dlg.open)dlg.showModal();
 body.innerHTML='<p class="insight198-loading">正在加载劲敌列表…</p>';

 const state={
  loggedIn:Boolean(typeof siteUser!=='undefined'&&siteUser),
  rivals:[],
  self:{handle:'',rivalEnabled:false,showcaseEnabled:false},
  selectedId:opts.rivalUserId||'',
  demoMode:Boolean(opts.demoMode),
  level:'',
  region:'cn',
  compare:null,
  loading:false,
  err:''
 };

 async function loadList(){
  if(!state.loggedIn){
   state.rivals=[];
   if(!state.demoMode&&getScopedRows198().some(r=>r.played))state.demoMode=true;
   return;
  }
  try{
   const res=await api('/api/rivals');
   state.rivals=Array.isArray(res?.rivals)?res.rivals:[];
   state.self=res?.self||state.self;
   if(!state.selectedId&&state.rivals.length){
    const active=state.rivals.find(r=>r.rivalEnabled)||state.rivals[0];
    state.selectedId=active.userId;
   }
  }catch(e){
   state.err=e?.message||'加载劲敌列表失败';
  }
 }

 async function loadCompare(){
  state.err='';
  if(state.demoMode){
   state.compare=buildDemoRivalCompare199(state.level);
   return;
  }
  if(!state.selectedId){state.compare=null;return;}
  state.loading=true;
  paint();
  try{
   const qs=new URLSearchParams({region:state.region,...(state.level?{level:state.level}:{})});
   state.compare=await api(`/api/rivals/${encodeURIComponent(state.selectedId)}/compare?${qs.toString()}`);
  }catch(e){
   state.compare=null;
   state.err=e?.message||'无法读取对比数据';
  }finally{
   state.loading=false;
  }
 }

 function paint(){
  const rowMap=new Map(getScopedRows198().map(r=>[chartKey(r),r]));
  const cmp=state.compare;
  const levels=['','13','13+','14','14+','15','15+'];
  const rivalTabs=state.rivals.map(r=>`
   <div class="rv199-chip ${!state.demoMode&&state.selectedId===r.userId?'is-active':''}">
    <button type="button" class="rv199-chip-main" data-rv-select="${esc198(r.userId)}">
     <b>${esc198(r.alias||r.name)}</b>
     <small>${esc198(r.handle||r.username)}${r.rivalEnabled?'':' · 已暂停'}</small>
    </button>
    <button type="button" class="rv199-chip-del" data-rv-del="${esc198(r.userId)}" aria-label="移除劲敌 ${esc198(r.name)}">×</button>
   </div>`).join('');

  let mainHtml='';
  if(state.loading){
   mainHtml='<p class="insight198-loading">正在计算 1v1 同谱对角对比…</p>';
  }else if(state.err){
   mainHtml=`<p class="insight198-empty">${esc198(state.err)}</p>`;
  }else if(!cmp){
   mainHtml=`
    <div class="rv199-empty-box">
     <p>${state.loggedIn?'还没有绑定劲敌。输入已开启「劲敌授权」好友的专属短链名或用户名即可添加（最多 10 位）；也可以先点击上方「演示模式」预览对角散点图！':'登录后即可绑定最多 10 位好友进行跨账号 1v1 踩头对比；点击「演示模式」即可用当前成绩体验散点图与一键复仇待打。'}</p>
     <button type="button" class="btn gold small" id="rvEnterDemoBtn199">用当前成绩体验演示劲敌</button>
    </div>`;
  }else{
   const rtDiff=cmp.me.rating-cmp.rival.rating;
   const opDiff=cmp.me.op-cmp.rival.op;
   const top5Revenge=(cmp.closeLosses||[]).slice(0,5);
   const todoKeys=new Set((window.DeepChuni105?.getTodos?.()||[]).filter(t=>t.status==='pending').map(t=>`${t.songId}:${t.difficulty}`));
   mainHtml=`
    <div class="insight198-kpi-grid">
     <div class="insight198-kpi"><small>共同游玩</small><b>${cmp.summary.total} 谱</b><em>${esc198(cmp.scope.label)}${cmp.scope.level?' · LV '+esc198(cmp.scope.level):''}</em></div>
     <div class="insight198-kpi"><small>胜 / 平 / 负</small><b>${cmp.summary.wins} / ${cmp.summary.ties} / ${cmp.summary.losses}</b><em class="${cmp.summary.wins>=cmp.summary.losses?'is-up':''}">均差 ${cmp.summary.avgDelta>=0?'+':''}${cmp.summary.avgDelta.toLocaleString()}</em></div>
     <div class="insight198-kpi"><small>Rating 对比</small><b>${fixed198(cmp.me.rating,2)} vs ${fixed198(cmp.rival.rating,2)}</b><em class="${rtDiff>=0?'is-up':''}">${rtDiff>=0?'+':''}${opFixed198(rtDiff,2)}</em></div>
     <div class="insight198-kpi"><small>玩家 OP 对比</small><b>${opFixed198(cmp.me.op,2)}</b><em class="${opDiff>=0?'is-up':''}">${opDiff>=0?'+':''}${opFixed198(opDiff,2)} OP</em></div>
    </div>
    <div class="rv199-content-grid">
     <div class="rv199-scatter-col">
      ${renderRivalScatterSvg199(cmp)}
      <div class="rv199-inspector" id="rivalInspector199">点击散点图中的任意圆点，可查看该谱面具体分差并加入待打清单。</div>
     </div>
     <div class="rv199-revenge-col">
      <div class="rv199-revenge-head">
       <h3>险败复仇榜单（按最易翻盘排序）</h3>
       ${top5Revenge.length?`<button type="button" class="btn gold small" id="rvBatchTodoBtn199">一键加前 ${top5Revenge.length} 首进待打</button>`:''}
      </div>
      ${(cmp.closeLosses||[]).length?`
       <div class="rv199-table-wrap">
        <table class="rv199-table">
         <caption>与 ${esc198(cmp.rival.name)} 同谱落败且分差最小的谱面（2,500 分内标记为重点复仇）</caption>
         <thead><tr><th scope="col">曲目</th><th scope="col" class="num">我方</th><th scope="col" class="num">对手</th><th scope="col" class="num">分差</th><th scope="col">操作</th></tr></thead>
         <tbody>
          ${cmp.closeLosses.slice(0,12).map(it=>{
           const k=`${it.id}:${it.level_index}`;
           const added=todoKeys.has(k);
           const isClose=Math.abs(it.delta)<=2500;
           return `<tr class="${isClose?'is-close-loss':''}">
            <td><span class="att198-diff" style="--dc:${DIFF_COLOR198[it.level_index]||'#a855f7'}">${DIFF_SHORT198[it.level_index]||'MAS'}</span> <span class="rv199-song-name" title="${esc198(it.title)}">${esc198(it.title)}</span></td>
            <td class="num">${it.myScore.toLocaleString()}</td>
            <td class="num">${it.rivalScore.toLocaleString()}</td>
            <td class="num rv199-neg">${it.delta.toLocaleString()}</td>
            <td><button type="button" class="btn small rv199-todo-btn ${added?'is-added':''}" data-rv-todo="${k}">${added?'已在待打':'+ 待打'}</button></td>
           </tr>`;
          }).join('')}
         </tbody>
        </table>
       </div>`:'<p class="insight198-empty">当前筛选范围内没有落败谱面，全面压制！</p>'}
     </div>
    </div>`;
  }

  body.innerHTML=`
   <div class="rv199-toolbar">
    ${state.loggedIn?`
     <form class="rv199-add-form" id="rvAddForm199">
      <input type="text" id="rvTargetInput199" aria-label="好友专属短链名或用户名" maxlength="40" autocomplete="off">
      <button type="submit" class="btn gold small">+ 添加劲敌 (${state.rivals.length}/10)</button>
      <button type="button" class="btn small" id="rvOpenShowcaseBtn199">我的展柜/授权 (${state.self.rivalEnabled?'已开':'未开'})</button>
     </form>`:''}
    <div class="rv199-filters">
     <select id="rvLevelSel199" aria-label="按等级筛选">
      ${levels.map(lv=>`<option value="${lv}" ${state.level===lv?'selected':''}>${lv?'LV '+lv:'全部等级'}</option>`).join('')}
     </select>
     <button type="button" class="btn small ${state.demoMode?'gold':''}" id="rvToggleDemoBtn199">${state.demoMode?'退出演示':'演示模式'}</button>
    </div>
   </div>
   ${rivalTabs?`<div class="rv199-chips">${rivalTabs}</div>`:''}
   ${mainHtml}`;

  body.querySelector('#rvAddForm199')?.addEventListener('submit',async ev=>{
   ev.preventDefault();
   const input=body.querySelector('#rvTargetInput199');
   const target=String(input?.value||'').trim();
   if(!target){toast('请输入对方的专属短链名或用户名');return;}
   try{
    const res=await api('/api/rivals',{method:'POST',body:JSON.stringify({target})});
    state.demoMode=false;
    await loadList();
    if(res?.rival?.userId)state.selectedId=res.rival.userId;
    await loadCompare();
    paint();
    toast(`已添加劲敌 ${res?.rival?.name||target}`);
   }catch(e){
    toast(e?.message||'添加劲敌失败');
   }
  });
  body.querySelector('#rvOpenShowcaseBtn199')?.addEventListener('click',()=>{
   dlg.close();
   openShowcaseSettings199();
  });
  body.querySelector('#rvLevelSel199')?.addEventListener('change',async ev=>{
   state.level=ev.target.value;
   await loadCompare();
   paint();
  });
  body.querySelector('#rvToggleDemoBtn199')?.addEventListener('click',async()=>{
   state.demoMode=!state.demoMode;
   await loadCompare();
   paint();
  });
  body.querySelector('#rvEnterDemoBtn199')?.addEventListener('click',async()=>{
   state.demoMode=true;
   await loadCompare();
   paint();
  });
  body.querySelectorAll('[data-rv-select]').forEach(btn=>{
   btn.onclick=async()=>{
    state.demoMode=false;
    state.selectedId=btn.dataset.rvSelect;
    await loadCompare();
    paint();
   };
  });
  body.querySelectorAll('[data-rv-del]').forEach(btn=>{
   btn.onclick=async()=>{
    const id=btn.dataset.rvDel;
    try{
     await api('/api/rivals/'+encodeURIComponent(id),{method:'DELETE'});
     if(state.selectedId===id)state.selectedId='';
     await loadList();
     await loadCompare();
     paint();
     toast('已移除劲敌');
    }catch(e){toast(e?.message||'移除失败');}
   };
  });
  if(cmp){
   const insp=body.querySelector('#rivalInspector199');
   const showPoint=idx=>{
    const p=cmp.pairs?.[idx];
    if(!p||!insp)return;
    const sign=p.delta>0?'+':'';
    insp.innerHTML=`
     <div class="rv199-insp-row">
      <span class="att198-diff" style="--dc:${DIFF_COLOR198[p.level_index]||'#a855f7'}">${DIFF_SHORT198[p.level_index]||'MAS'}</span>
      <b>${esc198(p.title)}</b>
      <span>我方 <strong>${p.myScore.toLocaleString()}</strong> vs 对手 <strong>${p.rivalScore.toLocaleString()}</strong> (<em class="${p.delta>=0?'rv199-pos':'rv199-neg'}">${sign}${p.delta.toLocaleString()}</em>)</span>
      ${rowMap.has(`${p.id}:${p.level_index}`)?`<button type="button" class="btn small" data-rv-open-detail="${p.id}:${p.level_index}">看详情</button>`:''}
     </div>`;
    insp.querySelector('[data-rv-open-detail]')?.addEventListener('click',ev=>{
     const r=rowMap.get(ev.currentTarget.dataset.rvOpenDetail);
     if(r&&typeof detail==='function'){dlg.close();detail(r);}
    });
   };
   body.querySelectorAll('[data-rv-idx]').forEach(el=>{
    const idx=Number(el.dataset.rvIdx);
    el.addEventListener('click',()=>showPoint(idx));
    el.addEventListener('focus',()=>showPoint(idx));
   });
   const lossMap=new Map((cmp.closeLosses||[]).map(it=>[`${it.id}:${it.level_index}`,it]));
   body.querySelectorAll('[data-rv-todo]').forEach(btn=>{
    btn.onclick=()=>{
     const it=lossMap.get(btn.dataset.rvTodo);
     if(!it)return;
     const row=rowMap.get(btn.dataset.rvTodo)||{id:it.id,level_index:it.level_index,title:it.title,score:it.myScore,full_combo:it.myLamp};
     const targetScore=Math.min(1010000,it.rivalScore+1);
     if(typeof window.DeepChuni105?.addTodo==='function'){
      window.DeepChuni105.addTodo(row,{targetType:'score',targetValue:targetScore},`劲敌复仇·追超 ${cmp.rival.name}（差 ${Math.abs(it.delta)}）`);
      btn.textContent='已在待打';
      btn.classList.add('is-added');
     }
    };
   });
   body.querySelector('#rvBatchTodoBtn199')?.addEventListener('click',()=>{
    const top5=(cmp.closeLosses||[]).slice(0,5);
    if(!top5.length)return;
    const entries=top5.map(it=>({
     row:rowMap.get(`${it.id}:${it.level_index}`)||{id:it.id,level_index:it.level_index,title:it.title,score:it.myScore,full_combo:it.myLamp},
     target:{targetType:'score',targetValue:Math.min(1010000,it.rivalScore+1)},
     note:`劲敌复仇·追超 ${cmp.rival.name}（差 ${Math.abs(it.delta)}）`
    }));
    if(typeof window.DeepChuni105?.addTodoBatch==='function'){
     window.DeepChuni105.addTodoBatch(entries);
     paint();
    }else if(typeof window.DeepChuni105?.addTodo==='function'){
     for(const e of entries)window.DeepChuni105.addTodo(e.row,e.target,e.note);
     paint();
    }
   });
  }
 }

 await loadList();
 await loadCompare();
 paint();
}

// ============================================================================
// PART D · v199 PUBLIC SHOWCASE (/u/{handle}) & RIVAL OPT-IN SETTINGS DIALOG
// ============================================================================
function ensureShowcaseDialog199(){
 let dlg=document.getElementById('showcaseDialog199');
 if(dlg)return dlg;
 dlg=document.createElement('dialog');
 dlg.id='showcaseDialog199';
 dlg.className='insight198-dialog showcase199-dialog';
 dlg.setAttribute('closedby','any');
 dlg.setAttribute('aria-labelledby','showcaseTitle199');
 dlg.innerHTML=`
  <form method="dialog" class="dialoghead insight198-head">
   <div>
    <h2 id="showcaseTitle199">公开个人展柜 &amp; 劲敌隐私设置</h2>
    <p class="insight198-sub">默认完全隐私关闭；主动开启后可分享专属个人展柜链接，或允许好友进行 1v1 踩头对比</p>
   </div>
   <button class="btn small insight198-close" value="close" aria-label="关闭">关闭</button>
  </form>
  <div class="insight198-body" id="showcaseBody199"></div>`;
 dlg.addEventListener('close',()=>{dlg.returnValue='';});
 document.body.appendChild(dlg);
 return dlg;
}

async function openShowcaseSettings199(){
 const dlg=ensureShowcaseDialog199();
 const body=dlg.querySelector('#showcaseBody199');
 if(!dlg.open)dlg.showModal();
 const loggedIn=Boolean(typeof siteUser!=='undefined'&&siteUser);
 if(!loggedIn){
  body.innerHTML=`
   <div class="rv199-empty-box">
    <p>公开个人展柜与劲敌 1v1 授权需要登录 DeepChuni 云端账号后配置，所有隐私开关默认关闭。</p>
    <button type="button" class="btn gold small" id="scLoginBtn199">去登录 / 注册</button>
   </div>`;
  body.querySelector('#scLoginBtn199')?.addEventListener('click',()=>{
   dlg.close();
   document.getElementById('siteAccountBtn')?.click();
  });
  return;
 }
 body.innerHTML='<p class="insight198-loading">正在读取展柜与隐私配置…</p>';
 let settings={handle:'',showcaseEnabled:false,rivalEnabled:false,bio:'',pinnedCharts:[]};
 try{
  const res=await api('/api/showcase/settings');
  if(res?.settings)settings=res.settings;
 }catch(e){
  body.innerHTML=`<p class="insight198-empty">${esc198(e?.message||'读取失败，请重试')}</p>`;
  return;
 }

 const playedRows=getScopedRows198()
  .filter(r=>r.played&&Number.isInteger(r.score)&&r.level_index<5)
  .sort((a,b)=>(b.rating||0)-(a.rating||0)||(b.score||0)-(a.score||0));
 const rowMap=new Map(playedRows.map(r=>[chartKey(r),r]));
 let pinned=[...(settings.pinnedCharts||[])];
 let query='';

 function paintForm(){
  const origin=window.location.origin;
  const cleanHandle=String(settings.handle||'').trim().toLowerCase();
  const shareUrl=cleanHandle?`${origin}/u/${encodeURIComponent(cleanHandle)}`:'';
  const filtered=query
   ?playedRows.filter(r=>String(r.title||'').toLowerCase().includes(query.toLowerCase())).slice(0,12)
   :playedRows.slice(0,8);

  body.innerHTML=`
   <div class="sc199-privacy-note">🔒 隐私保护原则：公开个人展柜与劲敌 1v1 对比均默认关闭；关闭后外部链接会立即失效，且不允许好友拉取对比成绩。</div>
   <form class="sc199-form" id="scForm199">
    <label class="sc199-toggle">
     <input type="checkbox" id="scShowcaseToggle199" ${settings.showcaseEnabled?'checked':''}>
     <span><b>开启公开个人展柜（只读页）</b><small>允许任何拥有你专属链接的人浏览 Rating、OP、3 首生涯代表作与 B50 前 10 曲</small></span>
    </label>
    <label class="sc199-toggle">
     <input type="checkbox" id="scRivalToggle199" ${settings.rivalEnabled?'checked':''}>
     <span><b>允许好友将我设为劲敌（1v1 踩头对比）</b><small>开启后，好友可凭你的专属短链名或账号用户名绑定你，进行同谱成绩对比</small></span>
    </label>
    <div class="sc199-field-row">
     <label class="sc199-field">
      <span>专属短链名（3–24位小写字母、数字、下划线或短横线）</span>
      <input type="text" id="scHandleInput199" value="${esc198(settings.handle||'')}" maxlength="24" autocomplete="off">
     </label>
     <label class="sc199-field">
      <span>个人展柜签名（选填，120字内）</span>
      <input type="text" id="scBioInput199" value="${esc198(settings.bio||'')}" maxlength="120">
     </label>
    </div>
    ${shareUrl?`
     <div class="sc199-share-bar">
      <code>${esc198(shareUrl)}</code>
      <button type="button" class="btn small" id="scCopyUrl199">复制链接</button>
      ${settings.showcaseEnabled?`<a class="btn small" href="/u/${encodeURIComponent(cleanHandle)}" target="_blank" rel="noopener">预览展柜</a>`:'<span class="sc199-off-tag">当前未公开</span>'}
     </div>`:''}
    <div class="sc199-pins">
     <div class="sc199-pins-head">
      <h3>生涯代表作置顶（${pinned.length} / 3）</h3>
      <input type="search" id="scPinSearch199" value="${esc198(query)}" aria-label="筛选已游玩曲目">
     </div>
     <div class="sc199-pin-selected">
      ${pinned.length?pinned.map((p,idx)=>{
       const r=rowMap.get(`${p.id}:${p.level_index}`);
       return `<div class="sc199-pin-chip">
        <span class="att198-diff" style="--dc:${DIFF_COLOR198[p.level_index]||'#a855f7'}">${DIFF_SHORT198[p.level_index]||'MAS'}</span>
        <b>${esc198(r?.title||('曲目 #'+p.id))}</b>
        <input type="text" class="sc199-pin-note" data-pin-note="${idx}" value="${esc198(p.note||'')}" aria-label="代表作评语" maxlength="40">
        <button type="button" class="btn small" data-pin-rm="${idx}">移除</button>
       </div>`;
      }).join(''):'<p class="insight198-empty">暂未选择代表作，从下方列表点击即可置顶（最多 3 首）。</p>'}
     </div>
     <div class="sc199-pin-picker">
      ${filtered.map(r=>{
       const k=chartKey(r);
       const chosen=pinned.some(p=>`${p.id}:${p.level_index}`===k);
       return `<button type="button" class="sc199-pick-item ${chosen?'is-chosen':''}" data-pin-add="${k}" ${chosen||pinned.length>=3?'disabled':''}>
        <span class="att198-diff" style="--dc:${DIFF_COLOR198[r.level_index]||'#a855f7'}">${DIFF_SHORT198[r.level_index]||'MAS'}</span>
        <span class="sc199-pick-title">${esc198(r.title)}</span>
        <small>${Number(r.score||0).toLocaleString()}</small>
       </button>`;
      }).join('')}
     </div>
    </div>
    <div class="sc199-actions">
     <button type="submit" class="btn gold" id="scSaveBtn199">保存展柜与隐私设置</button>
    </div>
   </form>`;

  const syncDraft=()=>{
   settings.showcaseEnabled=Boolean(body.querySelector('#scShowcaseToggle199')?.checked);
   settings.rivalEnabled=Boolean(body.querySelector('#scRivalToggle199')?.checked);
   settings.handle=String(body.querySelector('#scHandleInput199')?.value||'').trim().toLowerCase();
   settings.bio=String(body.querySelector('#scBioInput199')?.value||'');
   body.querySelectorAll('[data-pin-note]').forEach(inp=>{
    const idx=Number(inp.dataset.pinNote);
    if(pinned[idx])pinned[idx].note=inp.value;
   });
  };
  body.querySelector('#scPinSearch199')?.addEventListener('input',ev=>{
   syncDraft();
   query=ev.target.value;
   paintForm();
   const nextInput=body.querySelector('#scPinSearch199');
   if(nextInput){nextInput.focus();nextInput.setSelectionRange(query.length,query.length);}
  });
  body.querySelectorAll('[data-pin-add]').forEach(btn=>{
   btn.onclick=()=>{
    syncDraft();
    if(pinned.length>=3)return;
    const [idStr,liStr]=btn.dataset.pinAdd.split(':');
    const id=Number(idStr),li=Number(liStr);
    if(!pinned.some(p=>p.id===id&&p.level_index===li))pinned.push({id,level_index:li,note:''});
    paintForm();
   };
  });
  body.querySelectorAll('[data-pin-rm]').forEach(btn=>{
   btn.onclick=()=>{
    syncDraft();
    pinned.splice(Number(btn.dataset.pinRm),1);
    paintForm();
   };
  });
  body.querySelector('#scCopyUrl199')?.addEventListener('click',async()=>{
   try{await navigator.clipboard.writeText(shareUrl);toast('已复制展柜链接');}
   catch{toast(shareUrl);}
  });
  body.querySelector('#scForm199')?.addEventListener('submit',async ev=>{
   ev.preventDefault();
   syncDraft();
   const saveBtn=body.querySelector('#scSaveBtn199');
   if(saveBtn)saveBtn.disabled=true;
   try{
    const res=await api('/api/showcase/settings',{
     method:'PUT',
     body:JSON.stringify({
      handle:settings.handle,
      showcaseEnabled:settings.showcaseEnabled,
      rivalEnabled:settings.rivalEnabled,
      bio:settings.bio,
      pinnedCharts:pinned
     })
    });
    if(res?.settings){settings=res.settings;pinned=[...(settings.pinnedCharts||[])];}
    paintForm();
    toast(settings.showcaseEnabled?'展柜已公开，可点击上方按钮复制分享链接':'已保存展柜与隐私设置');
   }catch(e){
    toast(e?.message||'保存失败');
    if(saveBtn)saveBtn.disabled=false;
   }
  });
 }

 paintForm();
}

window.DeepChuniInsights198={
 openAttendanceReport:openAttendanceReport198,
 openRivalCompare:openRivalCompare199,
 openShowcaseSettings:openShowcaseSettings199,
 renderAttendanceCanvas:renderAttendanceCanvas198
};
})();
