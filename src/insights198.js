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
function isInAppWebView198(){
 return /MicroMessenger|QQ\/|MQQBrowser/i.test(navigator.userAgent||'');
}
function getScopedRows198(){
 const ready=typeof queryCatalog==='object'&&queryCatalog?.meta?.queryKey===`${libraryRegion}:${constantVersion}`;
 if(ready&&typeof analysisRows==='function'){
  try{return analysisRows(queryCatalog);}catch{}
 }
 return Array.isArray(rows)?rows:[];
}
function loadImage198(src,timeoutMs=4500){
 if(!src)return Promise.resolve(null);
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
 if(img&&img.naturalWidth&&img.naturalHeight){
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
function buildAttendanceFromSnapshot198(allRows,snapshot,previous,changes,total=null,version=constantVersion){
 const rowMap=new Map((Array.isArray(allRows)?allRows:[]).map(r=>[chartKey(r),r]));
 const lampRank=fc=>fc==='alljusticecritical'?3:fc==='alljustice'?2:fc==='fullcombo'?1:0;
 const items=[];
 let pbCount=0,newPlayCount=0,newFC=0,newAJ=0,newAJC=0;
 for(const ch of Array.isArray(changes)?changes:[]){
  if(!ch||ch.kind==='removed'||!Number.isInteger(ch.after))continue;
  const r=rowMap.get(ch.id+':'+ch.level_index);
  const constant=Number.isFinite(r?.constant)?r.constant:null;
  const before=Number.isInteger(ch.before)?ch.before:null,after=ch.after;
  const oldRating=constant!=null&&before!=null?rating(constant,before,version):0;
  const newRating=constant!=null?rating(constant,after,version):0;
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
   title:r?.title||(queryCatalog?.songs||baseCatalog?.songs||catalog?.songs||[]).find(x=>x.id===ch.id)?.title||'曲目 #'+ch.id,
   level_index:ch.level_index,
   level:r?.level||'',
   constant,
   oldScore:before,newScore:after,scoreDelta,
   oldLamp:ch.beforeMark||'',newLamp:ch.afterMark||'',
   // A first play has nothing to compare with: its whole Rating is no gain.
   oldRating,newRating,ratingDelta:isNewPlay?0:Math.max(0,newRating-oldRating),
   oldOp,newOp,opDelta:Math.max(0,newOp-oldOp),
   isNewPlay,lampUp
  });
 }
 const beforeRating=Number.isFinite(previous?.rating)?previous.rating:null;
 const afterRating=Number.isFinite(snapshot?.rating)?snapshot.rating:null;
 const beforeOp=Number.isFinite(previous?.op)?previous.op:null;
 const afterOp=Number.isFinite(snapshot?.op)?snapshot.op:null;
 return {
  playerName:typeof profilePlayerName==='function'?profilePlayerName():'CHUNITHM Player',
  provider:current?.meta?.provider||'云端同步',
  sourceProvider:snapshot?.provider||'',
  region:snapshot?.region||libraryRegion,
  constantVersion:Number(version)||24527,
  capturedAt:Number(snapshot?.time)||Date.now(),
  firstTime:Number(snapshot?.firstTime)||null,
  syncCount:Math.max(1,Number(snapshot?.syncCount)||1),
  beforeRating,afterRating,
  // Between the figures as shown.
  ratingDelta:window.DeepChuniGrowth.gap(afterRating,beforeRating,fixed198)||0,
  beforeOp,afterOp,
  opMax:Number.isFinite(snapshot?.max)?snapshot.max:null,
  opDelta:snapshot?.partial||previous?.partial?0:window.DeepChuniGrowth.gap(afterOp,beforeOp,opFixed198)||0,
  pbCount,newPlayCount,
  lampCounts:{fc:newFC,aj:newAJ,ajc:newAJC},
  mvp:pickAttendanceMvp198(items),
  items,
  baseline:Boolean(snapshot?.baseline),
  partial:Boolean(snapshot?.partial)
 };
}
// One sync, a run of syncs (`from`–`to`), the latest one, or a `record` put together before.
async function loadAttendanceModel198(opts){
 if(opts.record){
  // Counted by the game version of its day and the region of its line, which the home page may not show.
  const {snapshot,previous,changes}=opts.record,{region,version}=snapshot;
  const own=parseLibraryRegion164(libraryRegion).base===region?libraryRegion:region,same=own===libraryRegion&&Number(version)===Number(constantVersion),catalog=same?null:await fetchQueryCatalog(own,version);
  return buildAttendanceFromSnapshot198(catalog?rowsForCharts(chartsForCatalog(catalog),[],{},catalog.meta.version,catalog):getScopedRows198(),snapshot,previous,changes,null,version);
 }
 const sid=opts.sourceId||current?.sourceId;if(!sid)return null;
 const query=opts.from&&opts.to?`kind=report&from=${Number(opts.from)}&to=${Number(opts.to)}`:opts.snapshotId?`kind=report&snapshot=${Number(opts.snapshotId)}`:'kind=latest';
 const rec=await api(`/api/sources/${encodeURIComponent(sid)}/growth?${query}`);
 return rec.snapshot?buildAttendanceFromSnapshot198(getScopedRows198(),rec.snapshot,rec.previous,rec.changes):null;
}
const ATT_SORTS={newRating:'单曲 Rating',ratingDelta:'Rating 提升',opDelta:'OP 提升',scoreDelta:'分数提升',newScore:'分数',constant:'定数'};
const ATT_FILTERS={all:['全部谱面',()=>true],better:['分数提升',it=>!it.isNewPlay&&it.scoreDelta>0],lamp:['新点灯',it=>it.lampUp],first:['首次游玩',it=>it.isNewPlay]};
const attSorted=(items,filter,sort)=>items.filter(ATT_FILTERS[filter][1]).sort((a,b)=>(b[sort]||0)-(a[sort]||0)||(b.newRating||0)-(a.newRating||0)||a.id-b.id);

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

async function renderAttendanceCanvas198(model,themeId,list,limit){
 const th=attResolveTheme222(themeId);
 const isDark=Boolean(th.isDark||['paradiselost','star','origin'].includes(th.id));
 const topItems=list.slice(0,limit);
 const W=1080;
 const hasMvp=Boolean(model.mvp);
 const H=436+(hasMvp?252:0)+Math.max(1,topItems.length)*124+124;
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
 const jacketIds=[...new Set([model.mvp?.id,...topItems.map(x=>x.id)].filter(Boolean))];
 const rankKeys=[...new Set([model.mvp,...topItems].filter(Boolean).map(x=>attRankKey222(x.newScore)))];
 const lampKeys=[...new Set([model.mvp,...topItems].filter(Boolean).map(x=>x.newLamp).filter(x=>['fullcombo','alljustice','alljusticecritical'].includes(x)))];
 // The head crop, as on the other share images; #partnerArt on the page is the full-body art.
 const avatarSrc=current&&!current.empty?avatarHeadURL(preferences()):themeHeadURL('avatar-blue-whale-reference');
 const logoUrl=th.id==='mate'?'/theme/mate-logo':th.id==='xvx'?'/theme/xvx-logo?v=xvx56':'';

 const jacketMap=new Map(),rankMap=new Map(),lampMap=new Map();
 const ccAtt236=typeof resolveExportCustomCard236==='function'?resolveExportCustomCard236('attendance'):null;
 const attBoardKey236=(typeof preferences==='function'?preferences()?.board:'none')||'none';
 const attCardAssets236=ccAtt236&&typeof cardRequiredAssetEntries236==='function'?cardRequiredAssetEntries236(ccAtt236,''):[];
 const cardImgMap236=new Map();
 let avatarImg=null,logoImg=null,mysteryImages=null;
 await Promise.all([
  ...jacketIds.map(async id=>{const img=await loadImage198(`/jacket/${Number(id)}?v=90`);if(img)jacketMap.set(Number(id),img);}),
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
 const merged=model.syncCount>1,period=window.DeepChuniGrowth.periodText(model.firstTime||model.capturedAt,model.capturedAt);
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
 ctx.fillText([period,merged&&`${model.syncCount} 次同步`,model.sourceName].filter(Boolean).join('  ·  '),tx,heroY+136);

 // Right side of Hero: Official Logo or Theme Badge + Scope Pill
 const scopeInfo=typeof ratingScope==='function'?ratingScope(model.region||libraryRegion,model.constantVersion||constantVersion):{newLabel:'XV＋XVX'};
 const badgeTxt=scopeInfo.newLabel?`B30+N20 · ${scopeInfo.newLabel}`:'CHUNITHM';
 if(logoImg&&logoImg.naturalWidth){
  // The logo files have a white ground.
  if(!isDark)ctx.globalCompositeOperation='multiply';
  drawBadgeKeepRatio222(ctx,logoImg,heroX+heroW-26,heroY+24,54,true);
  ctx.globalCompositeOperation='source-over';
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
 const lampBreakdown=[model.lampCounts?.ajc?`AJC×${model.lampCounts.ajc}`:'',model.lampCounts?.aj?`AJ×${model.lampCounts.aj}`:'',model.lampCounts?.fc?`FC×${model.lampCounts.fc}`:''].filter(Boolean).join(' ')||'—';
 const kpis=[
  {label:'RATING',val:model.afterRating!=null?fixed198(model.afterRating,2):'—',sub:rtDeltaStr,accent:th.sectionAccent||'#7c3aed',highlight:model.ratingDelta>0.0005},
  {label:'玩家 OP',val:model.afterOp!=null?opFixed198(model.afterOp,2):'—',sub:model.opMax?`${opDeltaStr} · ${opFixed198((model.afterOp/model.opMax)*100,2)}%`:opDeltaStr,accent:th.sectionAccentAlt||'#06b6d4',highlight:model.opDelta>0.004},
  {label:'更新谱面',val:`${model.items.length} 张`,sub:model.newPlayCount?`首次游玩 ${model.newPlayCount} 张`:`提升 ${model.pbCount} 张`,accent:'#10b981',highlight:model.items.length>0},
  {label:'新点灯',val:`${totalLamps} 盏`,sub:lampBreakdown,accent:'#f59e0b',highlight:totalLamps>0}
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
  ctx.font='900 28px "Segoe UI","PingFang SC",sans-serif';
  ctx.fillText(clipText198(ctx,scoreLine,heroW-260),mx,cursorY+154);

  const gainLine=[
   Number.isFinite(m.newRating)&&m.newRating>0?`单曲 RT ${fixed198(m.newRating,2)}${m.ratingDelta>0.001?` (+${fixed198(m.ratingDelta,2)})`:''}`:'',
   m.opDelta>0.004?`OP +${opFixed198(m.opDelta,2)}`:'',
   m.lampUp&&LAMP_LABEL198[m.newLamp]?`点亮 ${LAMP_LABEL198[m.newLamp]}`:''
  ].filter(Boolean).join('  ·  ');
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
 const listHeading=list.length>topItems.length?`更新谱面  ${topItems.length} / ${list.length} 张`:`更新谱面  ${list.length} 张`;
 ctx.fillText(listHeading,heroX+28,cursorY+29);
 cursorY+=secH+14;

 // 7. Song Progress Cards (with real official SEGA Rank & Lamp badges!)
 if(!topItems.length){
  roundRect198(ctx,heroX,cursorY,heroW,104,20);
  ctx.fillStyle=th.cardBg;ctx.fill();
  ctx.strokeStyle=th.cardBorder;ctx.lineWidth=1.5;ctx.stroke();
  ctx.fillStyle=th.inkSub||'#475569';
  ctx.font='700 22px "Segoe UI","PingFang SC",sans-serif';
  ctx.fillText(model.baseline?'这是第一次记录，之后的进步从这里算起。':'没有符合条件的谱面。',heroX+28,cursorY+60);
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
   if(it.isNewPlay)metaParts.push('首次游玩');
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
   ctx.font='900 28px "Segoe UI","PingFang SC",sans-serif';
   ctx.fillText(Number(it.newScore||0).toLocaleString(),rx,cursorY+44);

   const deltaTxt=it.isNewPlay?'NEW':it.scoreDelta>0?`+${it.scoreDelta.toLocaleString()}`:'—';
   ctx.fillStyle=it.isNewPlay||it.scoreDelta>0?(isDark?'#34d399':'#059669'):(th.inkMuted||'#64748b');
   ctx.font='800 18px "Segoe UI","PingFang SC",sans-serif';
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
 ctx.fillText(`deepchuni.xyz  ·  CHUNITHM 成长战报  ·  ${th.name||'X-VERSE-X'}`,heroX,H-54);

 ctx.fillStyle=mysteryImages?'#ffdd98':th.inkMuted||th.footerInk||'#64748b';
 ctx.font='600 16px "Segoe UI","PingFang SC",sans-serif';
 ctx.fillText('非官方第三方玩家工具 · CHUNITHM 曲绘、角色及评级素材版权归 © SEGA 及原版权方所有',heroX,H-24);

 const out=await canvasToPreviewAndBlob198(cv);
 if(typeof releaseCanvasVram197==='function')releaseCanvasVram197(cv);
 return {...out,width:fit.width,height:fit.height};
}

const ATT_THEMES=[['xvx','X-VERSE-X'],['mate','MATE'],['luminous','LUMINOUS'],['sun','SUN'],['new','NEW'],['paradiselost','PARADISE LOST'],['crystal','CRYSTAL'],['amazon','AMAZON'],['star','STAR'],['air','AIR'],['origin','ORIGIN'],['mystery','神秘']];
let attObjectUrl198=null;
// What changed in one sync or in a run of them, with the report image beside it. The image shows the list as filtered and sorted.
async function openAttendanceReport198(opts={}){
 const dlg=insightDialog('attendanceDialog198','同步明细'),body=dlg.querySelector('.insight-body');
 body.innerHTML='<p class="gr-note">正在读取…</p>';
 dlg.onclose=()=>{
  if(dlg.open||DialogStack.isPromoting(dlg))return;
  if(attObjectUrl198){URL.revokeObjectURL(attObjectUrl198);attObjectUrl198=null;}
 };
 let model;
 try{model=await loadAttendanceModel198(opts);}
 catch(error){
  if(!body.isConnected)return;
  body.innerHTML=`<div class="gr-empty"><b>没有读取成功</b><p>${esc198(error.message)}</p><div><button type="button" class="btn small">重试</button></div></div>`;
  body.querySelector('button').onclick=()=>openAttendanceReport198(opts);
  return;
 }
 if(!body.isConnected)return;
 if(model){model.sourceName=opts.sourceName||'';if(opts.playerName)model.playerName=opts.playerName;}
 if(!model){body.innerHTML='<div class="gr-empty"><b>还没有同步记录</b><p>同步到新成绩后就能生成战报图。</p></div>';return;}
 const {periodText,dayKey,deltaHtml,lampText}=window.DeepChuniGrowth,rowMap=new Map(getScopedRows198().map(r=>[chartKey(r),r]));
 const first=model.firstTime||model.capturedAt,lamps=model.lampCounts,partial=model.partial?'≥':'';
 dlg.querySelector('h2').textContent=periodText(first,model.capturedAt)+(model.syncCount>1?` · ${model.syncCount} 次同步`:'')+(model.sourceName?` · ${model.sourceName}`:'');
 let theme=String(opts.theme||document.body?.dataset?.artTheme||'xvx').toLowerCase(),filter='all',sort='newRating',limit=20,turn=0,drawn='';
 if(!ATT_THEMES.some(([id])=>id===theme))theme='xvx';
 const options=(list,value)=>list.map(([v,t])=>`<option value="${v}"${v===value?' selected':''}>${t}</option>`).join('');
 const filters=Object.entries(ATT_FILTERS).map(([k,[t,f]])=>[k,t,model.items.filter(f).length]).filter(([k,,n])=>k==='all'||n);
 const counts=[10,20,30,40].filter((n,i,all)=>!i||model.items.length>all[i-1]);
 body.innerHTML=`<div class="gr-strip">
   <div><small>Rating</small><b>${model.afterRating!=null?fixed198(model.afterRating):'—'}</b>${deltaHtml(model.beforeRating!=null?model.ratingDelta:null,fixed198)}</div>
   <div><small>玩家 OP</small><b>${model.afterOp!=null?partial+opFixed198(model.afterOp):'—'}</b>${deltaHtml(model.beforeOp!=null&&!partial?model.opDelta:null,opFixed198)}</div>
   <div><small>更新谱面</small><b>${model.items.length}</b><em>${model.newPlayCount?`首次游玩 ${model.newPlayCount}`:'张'}</em></div>
   <div><small>新点灯</small><b>${lamps.fc+lamps.aj+lamps.ajc}</b>${lampText([lamps.fc,lamps.aj,lamps.ajc])}</div>
  </div>
  <div class="ui-seg att-switch" role="group" aria-label="查看内容"><button type="button" data-att-view="list">谱面明细</button><button type="button" data-att-view="poster">战报图</button></div>
  <div class="att-cols">
   <section class="att-list" aria-label="谱面明细">
    <div class="gr-tools"><select class="select" id="attFilter" aria-label="筛选">${options(filters.map(([k,t,n])=>[k,`${t} ${n}`]),filter)}</select><select class="select" id="attSort" aria-label="排序">${options(Object.entries(ATT_SORTS).map(([k,t])=>[k,`按${t}排序`]),sort)}</select></div>
    <div class="att-heads" aria-hidden="true"><span></span><span>谱面</span><span>单曲 RT</span><span class="att-op">OP</span><span>分数</span></div>
    <div class="att198-items"></div>
   </section>
   <section class="att-poster" aria-label="战报图">
    <div class="gr-tools"><select class="select" id="attThemeSelect222" aria-label="战报图主题">${options(ATT_THEMES,theme)}</select>${counts.length>1?`<select class="select" id="attLimit" aria-label="战报图谱面数">${options(counts.map(n=>[n,`最多 ${n} 张`]),limit)}</select>`:''}<button type="button" class="btn gold" id="attDownloadBtn198" disabled>下载 PNG</button></div>
    <div id="attPreviewHost198"><p class="gr-note">正在绘制…</p></div>${isInAppWebView198()?'<p class="gr-note">长按图片保存到相册</p>':''}
   </section>
  </div>`;
 const host=body.querySelector('#attPreviewHost198'),download=body.querySelector('#attDownloadBtn198'),list=()=>attSorted(model.items,filter,sort);
 function paintList(){
  const items=list(),box=body.querySelector('.att198-items'),isMvp=it=>model.mvp&&it.id===model.mvp.id&&it.level_index===model.mvp.level_index;
  box.innerHTML=items.length?items.map(it=>`<button type="button" class="att198-item" data-att-open="${it.id}:${it.level_index}">
    <img src="/jacket/${it.id}" width="40" height="40" loading="lazy" decoding="async" alt="">
    <span class="att198-item-main"><b lang="ja">${isMvp(it)?'★ ':''}${esc198(it.title)}</b><small><span class="course-diff-pill107 diff-${it.level_index}">${DIFF_SHORT198[it.level_index]||''} ${Number.isFinite(it.constant)?it.constant.toFixed(1):esc198(it.level)}</span>${it.newLamp?`<span class="att-lamp${it.lampUp?' is-new':''}">${LAMP_LABEL198[it.newLamp]||''}</span>`:''}</small></span>
    <span class="gr-num"><b>${it.newRating?fixed198(it.newRating):'—'}</b>${deltaHtml(it.isNewPlay?null:it.ratingDelta,fixed198)}</span>
    <span class="gr-num att-op"><b>${it.newOp?opFixed198(it.newOp):'—'}</b>${deltaHtml(it.isNewPlay?null:it.opDelta,opFixed198)}</span>
    <span class="gr-num att198-item-score"><b>${it.newScore.toLocaleString('en-US')}</b>${it.isNewPlay?'<em>首次游玩</em>':deltaHtml(it.scoreDelta,n=>Math.round(n).toLocaleString('en-US'))}</span>
   </button>`).join(''):`<div class="gr-empty"><b>${model.baseline?'这是第一次记录':'没有谱面变化'}</b><p>${model.baseline?'之后的进步从这里算起。':''}</p></div>`;
  box.querySelectorAll('[data-att-open]').forEach(btn=>btn.onclick=()=>{const r=rowMap.get(btn.dataset.attOpen);if(r&&typeof detail==='function')detail(r);});
 }
 async function paintPoster(){
  // On a narrow screen the image is only drawn once it is looked at.
  if(!host.offsetParent)return;
  const key=[theme,filter,sort,limit].join();if(key===drawn)return;drawn=key;
  const mine=++turn;download.disabled=true;host.classList.add('is-busy');
  try{
   const image=await renderAttendanceCanvas198(model,theme,list(),limit);
   if(mine!==turn||!host.isConnected){if(image.isObjectUrl)URL.revokeObjectURL(image.url);return;}
   if(attObjectUrl198)URL.revokeObjectURL(attObjectUrl198);
   attObjectUrl198=image.isObjectUrl?image.url:null;
   host.innerHTML=`<img class="insight198-preview-img" src="${image.url}" width="${image.width}" height="${image.height}" alt="${esc198(model.playerName)}的成长战报">`;
   download.disabled=false;
   const days=[...new Set([first,model.capturedAt].map(dayKey))].join('_');
   download.onclick=()=>downloadBlobOrUrl198(image.blob,image.url,`DeepChuni_Report_${theme}_${days}.png`);
  }catch(error){
   if(mine!==turn)return;drawn='';
   host.innerHTML=`<div class="gr-empty"><b>战报图没有画出来</b><p>${esc198(error?.message||'')}</p><div><button type="button" class="btn small">重试</button></div></div>`;
   host.querySelector('button').onclick=paintPoster;
  }finally{if(mine===turn)host.classList.remove('is-busy');}
 }
 function look(view){body.dataset.view=view;body.querySelectorAll('[data-att-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.attView===view));paintPoster();}
 body.querySelectorAll('[data-att-view]').forEach(b=>b.onclick=()=>look(b.dataset.attView));
 body.querySelector('#attFilter').onchange=e=>{filter=e.target.value;paintList();paintPoster();};
 body.querySelector('#attSort').onchange=e=>{sort=e.target.value;paintList();paintPoster();};
 body.querySelector('#attThemeSelect222').onchange=e=>{theme=e.target.value;paintPoster();};
 body.querySelector('#attLimit')?.addEventListener('change',e=>{limit=Number(e.target.value);paintPoster();});
 new ResizeObserver((_,watch)=>{if(!host.isConnected)watch.disconnect();else paintPoster();}).observe(body);
 paintList();look(opts.view==='poster'?'poster':'list');
}

// ============================================================================
// PART C · 劲敌对比: score by score against a friend who allows it (隐私设置)
// ============================================================================
const RIVAL_LEVELS=['10','10+','11','11+','12','12+','13','13+','14','14+','15','15+'];

// Every shared chart as a dot: above the diagonal the player is ahead, below it the rival is.
function rivalScatterSvg(cmp){
 const W=360,H=320,padL=42,padR=10,padT=10,padB=34,plotW=W-padL-padR,plotH=H-padT-padB;
 // A few very low scores would squeeze the rest into a corner; they are drawn on the edge.
 const scores=cmp.pairs.flatMap(p=>[p.myScore,p.rivalScore]).sort((a,b)=>a-b),lowest=scores[Math.floor(scores.length*0.05)];
 const steps=[[1004000,2000],[998000,4000],[990000,5000],[970000,10000],[900000,30000]],[min,step]=steps.find(([m])=>lowest>=m)||[800000,50000],max=1010000;
 const at=s=>Math.max(0,Math.min(1,(s-min)/(max-min))),x=s=>padL+at(s)*plotW,y=s=>padT+(1-at(s))*plotH;
 const ticks=[];for(let s=min;s<=max;s+=step)ticks.push(s);
 return `<svg class="rival-scatter" viewBox="0 0 ${W} ${H}" role="img" aria-label="共同打过的谱面：${cmp.summary.wins} 张我更高，${cmp.summary.losses} 张对方更高">
  ${ticks.map(s=>`<path class="rival-grid" d="M${x(s).toFixed(1)} ${padT}V${padT+plotH}M${padL} ${y(s).toFixed(1)}H${padL+plotW}"/><text x="${x(s).toFixed(1)}" y="${padT+plotH+14}" text-anchor="middle">${s/1000}k</text><text x="${padL-5}" y="${(y(s)+4).toFixed(1)}" text-anchor="end">${s/1000}k</text>`).join('')}
  <path class="rival-diagonal" d="M${padL} ${padT+plotH}L${padL+plotW} ${padT}"/>
  ${cmp.pairs.map((p,i)=>`<circle class="${p.delta>0?'is-win':p.delta<0?'is-loss':'is-tie'}" cx="${x(p.rivalScore).toFixed(1)}" cy="${y(p.myScore).toFixed(1)}" r="4" data-rival-dot="${i}"/>`).join('')}
  <text x="${padL+plotW/2}" y="${H-4}" text-anchor="middle">对方的分数</text>
  <text x="${padL+6}" y="${padT+14}" class="is-win">我更高</text><text x="${padL+plotW-6}" y="${padT+plotH-8}" text-anchor="end" class="is-loss">对方更高</text>
 </svg>`;
}

async function openRivalCompare199(opts={}){
 const dlg=insightDialog('rivalDialog','劲敌对比'),body=dlg.querySelector('.insight-body');
 if(!siteUser){
  body.innerHTML='<div class="rival-empty"><p>和好友逐首比较成绩，找出差一点就能赢的歌。登录后使用。</p><button type="button" class="btn gold">登录 / 注册</button></div>';
  body.querySelector('button').onclick=()=>document.getElementById('siteAccountBtn')?.click();
  return;
 }
 body.innerHTML='<p class="insight198-loading">正在读取…</p>';
 const scope={region:parseLibraryRegion164(libraryRegion).base,version:constantVersion};
 let rivals=[],selected=opts.rivalUserId||'',level='',view='behind',compare=null,problem='',busy=false,request=0;
 const nameOf=r=>r.alias||r.name;

 async function loadRivals(){
  rivals=(await api('/api/rivals')).rivals||[];
  if(!rivals.some(r=>r.userId===selected))selected=(rivals.find(r=>r.rivalEnabled)||rivals[0])?.userId||'';
 }
 async function loadCompare(){
  const mine=++request;compare=null;problem='';
  if(!selected)return paint();
  busy=true;paint();
  let next=null,failed='';
  try{next=await api(`/api/rivals/${encodeURIComponent(selected)}/compare?${new URLSearchParams({...scope,...(level?{level}:{})})}`);}
  catch(error){failed=error.message;}
  if(mine!==request)return;
  busy=false;compare=next;problem=failed;paint();
 }

 function rowHTML(it,rows){
  const k=`${it.id}:${it.level_index}`,row=rows.get(k),added=Boolean(window.DeepChuni105?.isInTodo(it.id,it.level_index));
  return `<article class="course-row"><img class="course-track-jacket107" src="/jacket/${row?.jacket??it.id}" width="38" height="38" loading="lazy" decoding="async" alt=""><div class="course-row-main"><b>${row?`<button type="button" class="course-row-open" data-rival-open="${k}"${songTitleLangAttr200(it.title)}>${esc198(it.title)}</button>`:`<span>${esc198(it.title)}</span>`}</b><small><span class="course-diff-pill107 diff-${it.level_index}">${DIFF[it.level_index]} ${esc198(it.level)}</span><span class="rival-scores">我 ${it.myScore.toLocaleString()} <em class="${it.delta<0?'is-loss':'is-win'}">${it.delta>0?'+':'−'}${Math.abs(it.delta).toLocaleString()}</em></span></small></div>${it.delta<0?`<button type="button" class="btn small todo-btn105 course-row-todo${added?' is-added':''}" data-rival-todo="${k}" aria-pressed="${added}" title="目标：超过对方的 ${it.rivalScore.toLocaleString()}">${added?'已待打':'+ 待打'}</button>`:''}</article>`;
 }
 function compareHTML(rows){
  if(busy)return '<p class="insight198-loading">正在比较…</p>';
  if(problem)return `<p class="insight198-empty" role="alert">${esc198(problem)}</p>`;
  if(!compare)return '';
  const {me,rival,summary}=compare,line=(label,a,b,format)=>`<div><b class="${a>=b?'is-ahead':''}">${format(a)}</b><span>${label}</span><b class="${b>=a?'is-ahead':''}">${format(b)}</b></div>`;
  const list=view==='behind'?compare.closeLosses:compare.biggestWins;
  return `<section class="rival-board" aria-label="总比分">
    <div class="rival-names"><b>我</b><span>${summary.total} 张共同打过</span><b title="${esc198(rival.name)}">${esc198(rival.alias||rival.name)}</b></div>
    ${line('胜 / 负',summary.wins,summary.losses,n=>n)}
    <div class="rival-bar" aria-hidden="true"><i class="is-win" style="flex:${summary.wins}"></i><i class="is-tie" style="flex:${summary.ties}"></i><i class="is-loss" style="flex:${summary.losses}"></i></div>
    ${line('Rating',me.rating,rival.rating,n=>fixed198(n,2))}
    ${line('玩家 OP',me.op,rival.op,n=>opFixed198(n,2))}
   </section>
   <div class="rival-views"><div class="ui-seg" role="group" aria-label="查看">${[['behind','能反超'],['ahead','我领先'],['all','分布图']].map(([v,label])=>`<button type="button" data-rival-view="${v}" aria-pressed="${v===view}">${label}</button>`).join('')}</div><select id="rivalLevel" aria-label="等级"><option value="">等级</option>${RIVAL_LEVELS.map(v=>`<option${v===level?' selected':''}>${v}</option>`).join('')}</select></div>
   ${view==='all'?(summary.total?`${rivalScatterSvg(compare)}<div class="course-rows" id="rivalDot"><p class="note">点一个圆点，看是哪首歌。${summary.total>compare.pairs.length?`只画出分数最高的 ${compare.pairs.length} 张。`:''}</p></div>`:'<p class="insight198-empty">没有共同打过的谱面。</p>')
    :list.length?`<div class="course-rows">${list.map(it=>rowHTML(it,rows)).join('')}</div>${view==='behind'&&list.length>1?`<button type="button" class="btn small" id="rivalTodoAll">前 ${Math.min(5,list.length)} 首加入待打</button>`:''}`
    :`<p class="insight198-empty">${!summary.total?'没有共同打过的谱面。':view==='behind'?'这里没有输给对方的谱面。':'这里还没有赢过对方的谱面。'}</p>`}`;
 }
 function paint(){
  if(!dlg.open)return;
  const rows=new Map(getScopedRows198().map(r=>[chartKey(r),r])),draft=body.querySelector('#rivalTarget')?.value||'';
  body.innerHTML=`<form class="rival-add"><input id="rivalTarget" aria-label="好友的用户名或展柜短链名" placeholder="好友的用户名" maxlength="40" autocomplete="off" autocapitalize="none" value="${esc198(draft)}"><button type="submit" class="btn${rivals.length?'':' gold'}">添加</button></form>
   ${rivals.length?`<div class="rival-picks" role="group" aria-label="选择劲敌">${rivals.map(r=>`<button type="button" class="rival-pick" data-rival="${esc198(r.userId)}" aria-pressed="${r.userId===selected}">${esc198(nameOf(r))}</button>`).join('')}<button type="button" class="textbtn" id="rivalRemove">移除</button></div>`
    :'<div class="rival-empty"><p>添加一位好友，就能逐首比较成绩，找出差一点就能赢的歌。</p><p class="note">对方要先在「账号中心 → 隐私设置」里打开「允许别人把我加为劲敌」。想让好友加你，也在那里打开。</p><button type="button" class="btn small" id="rivalPrivacy">隐私设置</button></div>'}
   ${compareHTML(rows)}`;
  body.querySelector('.rival-add').onsubmit=async event=>{
   event.preventDefault();
   const input=body.querySelector('#rivalTarget'),target=input.value.trim(),button=event.submitter;
   if(!target){input.focus();return;}
   if(button)button.disabled=true;
   try{
    const {rival}=await api('/api/rivals',{method:'POST',body:JSON.stringify({target})});
    if(input.isConnected)input.value='';
    selected=rival.userId;await loadRivals();toast(`已添加 ${nameOf(rival)}`);await loadCompare();
   }catch(error){toast(error.message);if(button)button.disabled=false;}
  };
  if(body.querySelector('#rivalPrivacy'))body.querySelector('#rivalPrivacy').onclick=()=>window.openPrivacySettings();
  body.querySelectorAll('[data-rival]').forEach(b=>b.onclick=()=>{selected=b.dataset.rival;loadCompare();});
  if(rivals.length)body.querySelector('#rivalRemove').onclick=async()=>{
   const rival=rivals.find(r=>r.userId===selected);
   if(!rival||!confirm(`移除劲敌「${nameOf(rival)}」？`))return;
   try{await api('/api/rivals/'+encodeURIComponent(rival.userId),{method:'DELETE'});selected='';await loadRivals();await loadCompare();}
   catch(error){toast(error.message);}
  };
  if(!compare)return;
  choiceFilters(body.querySelector('.rival-views'));
  body.querySelector('#rivalLevel').onchange=event=>{level=event.target.value;loadCompare();};
  body.querySelectorAll('[data-rival-view]').forEach(b=>b.onclick=()=>{view=b.dataset.rivalView;paint();body.querySelector(`[data-rival-view="${view}"]`).focus();});
  const wireRows=root=>{
   root.querySelectorAll('[data-rival-open]').forEach(b=>b.onclick=()=>detail(rows.get(b.dataset.rivalOpen)));
   root.querySelectorAll('[data-rival-todo]').forEach(b=>b.onclick=()=>{addTodos([compare.pairs.concat(compare.closeLosses).find(it=>`${it.id}:${it.level_index}`===b.dataset.rivalTodo)]);b.textContent='已待打';b.classList.add('is-added');b.setAttribute('aria-pressed','true');});
  };
  const addTodos=items=>window.DeepChuni105.addTodoBatch(items.map(it=>({
   row:rows.get(`${it.id}:${it.level_index}`)||{id:it.id,level_index:it.level_index,title:it.title,score:it.myScore,full_combo:it.myLamp},
   target:{targetType:'score',targetValue:Math.min(1010000,it.rivalScore+1)},
   note:`劲敌复仇·追超 ${compare.rival.name}（差 ${Math.abs(it.delta)}）`
  })));
  wireRows(body);
  const all=body.querySelector('#rivalTodoAll');if(all)all.onclick=()=>{addTodos(compare.closeLosses.slice(0,5));paint();};
  body.querySelectorAll('[data-rival-dot]').forEach(dot=>dot.onclick=()=>{
   body.querySelector('.rival-scatter .is-picked')?.classList.remove('is-picked');dot.classList.add('is-picked');
   const host=body.querySelector('#rivalDot');host.innerHTML=rowHTML(compare.pairs[Number(dot.dataset.rivalDot)],rows);wireRows(host);
  });
 }
 try{await Promise.all([loadRivals(),window.DeepChuni105.loadTodos()]);await loadCompare();}
 catch(error){body.innerHTML=`<p class="insight198-empty" role="alert">${esc198(error.message)}</p>`;}
}

// ============================================================================
// PART D · 个人展柜: what the public page /u/<name> shows. Whether it is public is set in 隐私设置
// ============================================================================
async function openShowcaseSettings199(){
 const dlg=insightDialog('showcaseDialog','个人展柜'),body=dlg.querySelector('.insight-body');
 if(!siteUser){
  body.innerHTML='<div class="rival-empty"><p>登录后可以做一个自己的展柜，把链接发给朋友看。</p><button type="button" class="btn gold">登录 / 注册</button></div>';
  body.querySelector('button').onclick=()=>document.getElementById('siteAccountBtn')?.click();
  return;
 }
 body.innerHTML='<p class="insight198-loading">正在读取…</p>';
 const read=async()=>(await api('/api/showcase/settings')).settings;
 let settings;
 try{settings=await read();}catch(error){body.innerHTML=`<p class="insight198-empty" role="alert">${esc198(error.message)}</p>`;return;}
 if(!dlg.open)return;

 const played=getScopedRows198().filter(r=>r.played&&Number.isInteger(r.score)&&r.level_index<5).sort((a,b)=>(b.rating||0)-(a.rating||0)||b.score-a.score);
 const rows=new Map(played.map(r=>[chartKey(r),r])),keyOf=p=>`${p.id}:${p.level_index}`;
 const pins=settings.pinnedCharts;
 body.innerHTML=`<div class="showcase-state" id="scState"></div>
  <form class="showcase-form">
   <label>展柜链接<span class="showcase-link"><i>${esc198(location.host)}/u/</i><input id="scHandle" value="${esc198(settings.handle)}" maxlength="24" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="${esc198(siteUser.username.toLowerCase())}"></span><small>3–24 位小写字母、数字、下划线或短横线</small></label>
   <label>签名<input id="scBio" value="${esc198(settings.bio)}" maxlength="120" placeholder="写一句话，可不填"></label>
   <h3>代表作 <small id="scPinCount"></small></h3>
   <div class="course-rows" id="scPins"></div>
   <input type="search" id="scSearch" aria-label="搜索打过的歌" placeholder="搜索打过的歌，选为代表作">
   <div class="course-rows" id="scPicker"></div>
   <div class="showcase-save"><button type="submit" class="btn gold">保存</button></div>
  </form>`;
 const $in=selector=>body.querySelector(selector);
 const row=(r,key,action)=>`<article class="course-row"><img class="course-track-jacket107" src="/jacket/${r.jacket??r.id}" width="38" height="38" loading="lazy" decoding="async" alt=""><div class="course-row-main"><b><span${songTitleLangAttr200(r.title)}>${esc198(r.title)}</span></b><small><span class="course-diff-pill107 diff-${r.level_index}">${DIFF[r.level_index]} ${esc198(r.level||'')}</span>${r.score!=null?`<span class="course-score-meta107">${r.score.toLocaleString()}</span>`:''}</small></div>${action}</article>`;

 function paintState(){
  const url=`${location.origin}/u/${encodeURIComponent(settings.handle)}`,on=settings.showcaseEnabled;
  $in('#scState').innerHTML=`<span>${on?'公开中，拿到链接的人都能看到。成绩、区服和版本跟随首页。':'还没有公开，只有你能看到这里的内容。'}</span><div>${on?`<button type="button" class="btn small" data-copy>复制链接</button><a class="btn small" href="${esc198(url)}" target="_blank" rel="noopener">查看</a>`:''}<button type="button" class="btn small" data-privacy-open>${on?'隐私设置':'去公开'}</button></div>`;
  $in('[data-privacy-open]').onclick=async()=>{
   await window.openPrivacySettings({handle:$in('#scHandle').value.trim()});
   document.getElementById('privacyDialog')?.addEventListener('close',async()=>{
    const now=await read().catch(()=>null);if(!now||!dlg.open)return;
    settings={...settings,showcaseEnabled:now.showcaseEnabled,rivalEnabled:now.rivalEnabled,handle:now.handle};
    if(!$in('#scHandle').value)$in('#scHandle').value=now.handle;
    paintState();
   },{once:true});
  };
  if(on)$in('[data-copy]').onclick=async()=>{try{await navigator.clipboard.writeText(url);toast('已复制链接');}catch{toast(url);}};
 }
 function paintPins(){
  $in('#scPinCount').textContent=`${pins.length} / 3`;
  $in('#scPins').innerHTML=pins.map((p,i)=>row(rows.get(keyOf(p))||{id:p.id,level_index:p.level_index,title:'曲目 #'+p.id},keyOf(p),`<button type="button" class="textbtn" data-unpin="${i}">移除</button><input class="showcase-note" data-note="${i}" value="${esc198(p.note||'')}" maxlength="40" aria-label="${esc198(rows.get(keyOf(p))?.title||'')} 的评语" placeholder="评语，可不填">`)).join('')||'<p class="note">在下面选最多 3 首，会放在展柜最上面。</p>';
  $in('#scPins').querySelectorAll('[data-note]').forEach(input=>{input.oninput=()=>{pins[Number(input.dataset.note)].note=input.value;};});
  $in('#scPins').querySelectorAll('[data-unpin]').forEach(b=>{b.onclick=()=>{pins.splice(Number(b.dataset.unpin),1);paintPins();paintPicker();};});
 }
 function paintPicker(){
  const query=$in('#scSearch').value.trim().toLowerCase(),free=played.filter(r=>!pins.some(p=>keyOf(p)===chartKey(r)));
  const found=(query?free.filter(r=>searchMatch(r,query)):free).slice(0,query?8:4),full=pins.length>=3;
  $in('#scSearch').hidden=$in('#scPicker').hidden=full;
  $in('#scPicker').innerHTML=full?'':found.map(r=>row(r,chartKey(r),`<button type="button" class="btn small" data-pin="${chartKey(r)}">选用</button>`)).join('')||`<p class="note">${played.length?'没有找到打过的歌。':'同步成绩后才能选代表作。'}</p>`;
  $in('#scPicker').querySelectorAll('[data-pin]').forEach(b=>{b.onclick=()=>{const r=rows.get(b.dataset.pin);pins.push({id:r.id,level_index:r.level_index,note:''});paintPins();paintPicker();};});
 }
 $in('#scSearch').oninput=paintPicker;
 $in('form').onsubmit=async event=>{
  event.preventDefault();
  const save=$in('.showcase-save .btn');save.disabled=true;
  try{
   // The two switches may have changed in 隐私设置 since this was opened.
   const now=await read();
   settings=(await api('/api/showcase/settings',{method:'PUT',body:JSON.stringify({handle:$in('#scHandle').value.trim().toLowerCase(),showcaseEnabled:now.showcaseEnabled,rivalEnabled:now.rivalEnabled,bio:$in('#scBio').value,pinnedCharts:pins})})).settings;
   $in('#scHandle').value=settings.handle;paintState();toast('展柜已保存');
  }catch(error){toast(error.message);}
  finally{save.disabled=false;}
 };
 paintState();paintPins();paintPicker();
}

window.DeepChuniInsights198={
 openAttendanceReport:openAttendanceReport198,
 openRivalCompare:openRivalCompare199,
 openShowcaseSettings:openShowcaseSettings199,
 renderAttendanceCanvas:renderAttendanceCanvas198
};
})();
