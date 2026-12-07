// DeepChuni v164 · DeepChartle (看谱猜歌 · Strictly 100% Real sdvx.in Chart Screenshots + Flexible Hint Strategies)
(function(){
'use strict';

const A=()=>window.DeepChuniArcade151;
const DIFF_NAMES={2:'EXPERT',3:'MASTER',4:'ULTIMA',5:"WORLD'S END"};
const MAX_STAGES151=6;
const MAX_MEASURES164=8;

let chartleState151={
 mode:'daily', // 'daily' | 'archive' | 'endless'
 dateKey:'',
 pool:'boss14p', // 'boss14p' | 'adv13p' | 'all'
 hintMode:'intel', // 'intel' (unlock song intel per miss) | 'expand' (expand +2 measures per miss)
 mirror:false,
 zoom:false,
 stage:1,
 clueLevel:1, // 1..7 unlocked intel items
 visibleMeasures:2, // 2 | 4 | 6 | 8 contiguous authentic sdvx.in measures
 segmentIdx:0, // current 2-measure excerpt index for reroll
 usedSegments:new Set(),
 guesses:[],
 done:false,
 won:false,
 target:null,
 songIntel:null, // lazily loaded bilingual intel from song-intel158.json (title-redacted)
 sheetMedia:null, // {img, segments:Array<[x,y,w,h]>, geom:[W,H,colOff,colStride,colW], ready, loading, error}
 endlessSeed:1,
 audioPlaying:false,
 audioRate:1.0
};

let audioCtx151=null,audioTimers151=[];

function stopChartleAudio151(){
 for(const id of audioTimers151)clearTimeout(id);
 audioTimers151=[];
 chartleState151.audioPlaying=false;
 const btn=document.getElementById('clPlayAudioBtn151');
 if(btn){btn.classList.remove('gold');btn.textContent='▶ BPM 节拍';}
}

function playNoteBeep151(ctx,type,when){
 const osc=ctx.createOscillator();
 const gain=ctx.createGain();
 const freq=type===2?1046:587;
 osc.type=type===2?'triangle':'square';
 osc.frequency.setValueAtTime(freq,when);
 gain.gain.setValueAtTime(0.0001,when);
 gain.gain.linearRampToValueAtTime(type===2?0.11:0.07,when+0.006);
 gain.gain.exponentialRampToValueAtTime(0.0001,when+0.085);
 osc.connect(gain);gain.connect(ctx.destination);
 osc.start(when);osc.stop(when+0.095);
}

function toggleChartleAudio151(){
 if(chartleState151.audioPlaying){stopChartleAudio151();return;}
 const t=chartleState151.target;
 if(!t)return;
 const AC=window.AudioContext||window.webkitAudioContext;
 if(!AC){if(typeof toast==='function')toast('当前浏览器不支持 Web Audio');return;}
 if(!audioCtx151)audioCtx151=new AC();
 if(audioCtx151.state==='suspended')audioCtx151.resume().catch(()=>{});
 chartleState151.audioPlaying=true;
 const btn=document.getElementById('clPlayAudioBtn151');
 if(btn){btn.classList.add('gold');btn.textContent='■ 停止节拍';}
 const bpm=Math.max(70,Math.min(320,Number(t.song?.bpm)||170))*chartleState151.audioRate;
 const beatSec=60/bpm;
 const now=audioCtx151.currentTime+0.06;
 let maxDelay=0;
 const beats=Math.min(16,(chartleState151.visibleMeasures||2)*4);
 for(let b=0;b<beats;b++){
  const dt=b*beatSec;
  playNoteBeep151(audioCtx151,b%4===0?2:1,now+dt);
  maxDelay=dt;
 }
 audioTimers151.push(setTimeout(()=>stopChartleAudio151(),Math.round((maxDelay+0.35)*1000)));
}

function chartleStats151(){
 const raw=typeof read==='function'?read('chuni-chartle-stats151',null):null;
 return raw&&typeof raw==='object'?raw:{played:0,won:0,streak:0,bestStreak:0,dist:[0,0,0,0,0,0]};
}

function buildChartleEmojiGrid197(guesses){
 const rows=(guesses||[]).map(g=>{
  if(g.skip)return '⬜⬜⬜⬜';
  if(g.cues?.exact)return '🟩🟩🟩🟩';
  return [g.cues?.const,g.cues?.bpm,g.cues?.ver,g.cues?.genre].map(c=>c?.st==='exact'?'🟩':c?.st==='close'?'🟨':'⬛').join('');
 });
 return rows.join('\n')||'⬜⬜⬜⬜';
}

function saveChartleDailyResult151(dateKey,won,stageUsed,guessesCount){
 try{
  const grid=buildChartleEmojiGrid197(chartleState151.guesses);
  A()?.recordDailyResult?.('chartle',dateKey,{won,tries:guessesCount,max:MAX_STAGES151,grid});
  const key='chuni-chartle-daily-'+dateKey;
  if(localStorage.getItem(key))return;
  localStorage.setItem(key,JSON.stringify({done:true,won,stage:stageUsed,guesses:guessesCount,grid,at:Date.now()}));
  const st=chartleStats151();
  st.played=(st.played||0)+1;
  if(won){
   st.won=(st.won||0)+1;
   st.streak=(st.streak||0)+1;
   st.bestStreak=Math.max(st.bestStreak||0,st.streak);
   const idx=Math.max(0,Math.min(5,(stageUsed||1)-1));
   st.dist[idx]=(st.dist[idx]||0)+1;
  }else{
   st.streak=0;
  }
  localStorage.setItem('chuni-chartle-stats151',JSON.stringify(st));
 }catch{}
}

let chartleFilterCtx152=null;

function readCropList164(cropEntry){
 if(!cropEntry||typeof cropEntry!=='object')return [];
 const arr=Array.isArray(cropEntry.c)?cropEntry.c:Array.isArray(cropEntry.crops)?cropEntry.crops:[];
 return arr.filter(r=>Array.isArray(r)&&r.length>=4&&r[2]>=80&&r[3]>=200);
}

function pickChartleTarget152(songs,sdvxIndex,cropsIndex,excludeIds=null){
 const core=A();
 const cropsMap=cropsIndex?.charts||{};
 const mappedAll=songs.filter(s=>{
  if(excludeIds&&excludeIds.has(s.id))return false;
  const e=sdvxIndex?.bySong?.[String(s.id)];
  return Boolean(e&&(e[1]&2));
 });
 const fActive=Boolean(chartleFilterCtx152?.isFilterActive?.());
 const filteredMapped=fActive?chartleFilterCtx152.applyFilter(mappedAll):mappedAll;
 const mappedSongs=filteredMapped.length?filteredMapped:mappedAll;
 const fKey=chartleFilterCtx152?.filterKey?.()||'';

 const dateKey=chartleState151.dateKey||core.todayKeyUTC8();
 const seedStr=chartleState151.mode==='endless'
  ?`endless164:${chartleState151.pool}:${chartleState151.endlessSeed}:${fKey}`
  :`daily164:${dateKey}:${fKey}`;
 const rng=core.mulberry32(core.hashSeed(seedStr));

 const hasVerifiedSdvxCrop=s=>{
  const e=sdvxIndex?.bySong?.[String(s.id)];
  if(!e)return false;
  const sid=e[0],folder=sid.slice(0,2);
  return readCropList164(cropsMap[`${folder}/${sid}_mst`]).length>0;
 };

 let candidates=[];
 if(fActive){
  candidates=mappedSongs;
 }else if(chartleState151.mode==='daily'||chartleState151.mode==='archive'){
  candidates=mappedSongs.filter(s=>(s.masConst??0)>=13.5);
 }else if(chartleState151.pool==='boss14p'){
  candidates=mappedSongs.filter(s=>(s.masConst??0)>=14.5);
 }else if(chartleState151.pool==='adv13p'){
  candidates=mappedSongs.filter(s=>(s.masConst??0)>=13.5&&(s.masConst??0)<14.5);
 }else{
  candidates=mappedSongs.filter(s=>(s.masConst??0)>=12.0);
 }
 // Strictly prefer charts verified in chartle-crops151.json (pre-mirrored authentic sdvx.in sheets!)
 const verifiedLocal=candidates.filter(hasVerifiedSdvxCrop);
 if(verifiedLocal.length>=1)candidates=verifiedLocal;
 else{
  const fallbackVerified=mappedSongs.filter(hasVerifiedSdvxCrop);
  candidates=fallbackVerified.length?fallbackVerified:mappedSongs;
 }
 if(!candidates.length)return null;

 const chosen=candidates[Math.floor(rng()*candidates.length)];
 const entry=sdvxIndex?.bySong?.[String(chosen.id)];
 const sid=entry?entry[0]:null;
 const folder=sid?sid.slice(0,2):null;
 const cropEntry=sid?cropsMap[`${folder}/${sid}_mst`]||null:null;
 return {
  song:chosen,
  diff:3,
  sdvxFolder:folder,
  sdvxId:sid,
  diffKey:'mst',
  cropEntry
 };
}

function loadImagePromise151(url,timeoutMs=18000){
 return new Promise((resolve,reject)=>{
  const img=new Image();
  let settled=false;
  const timer=setTimeout(()=>{if(!settled){settled=true;reject(new Error('timeout'));}},timeoutMs);
  img.crossOrigin='anonymous';
  img.onload=()=>{
   if(settled)return;
   settled=true;clearTimeout(timer);
   if(!(img.naturalWidth>0&&img.naturalHeight>0)){reject(new Error('empty image'));return;}
   resolve(img);
  };
  img.onerror=()=>{if(!settled){settled=true;clearTimeout(timer);reject(new Error('load failed'));}};
  img.src=url;
 });
}

// Build complete deduplicated list of authentic 2-measure sdvx.in segments + exact column geometry [W,H,colOff,colStride,colW]
function buildAuthenticSegments164(img,cropEntry,seedNum){
 const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;
 if(!w||!h)return null;
 const rawGeom=Array.isArray(cropEntry?.g)&&cropEntry.g.length>=5?cropEntry.g:[w,h,50,200,150];
 const colOff=Number(rawGeom[2])||50;
 const colStride=Number(rawGeom[3])||200;
 const colW=Number(rawGeom[4])||150;
 const geom=[w,h,colOff,colStride,colW];

 const segments=[];
 const seenKeys=new Set();
 const pushSeg=rect=>{
  if(!Array.isArray(rect)||rect.length<4)return;
  const x0=Math.max(colOff,Math.min(w-colW,Math.round(rect[0])));
  const cw=Math.min(colW,w-x0);
  const ch=Math.min(h-16,Math.max(200,Math.round(rect[3])));
  const y0=Math.max(4,Math.min(h-ch-4,Math.round(rect[1])));
  if(cw<80||ch<200)return;
  const colIdx=Math.max(0,Math.round((x0-colOff)/colStride));
  const halfTag=y0<h*0.25?'top':y0>h*0.42?'bot':'mid';
  const k=`${colIdx}:${halfTag}`;
  if(seenKeys.has(k))return;
  seenKeys.add(k);
  segments.push([colOff+colIdx*colStride,y0,cw,ch]);
 };

 // 1. Precomputed pixel-verified sdvx.in 2-measure crops from chartle-crops151.json (`c`)
 const pre=readCropList164(cropEntry);
 if(pre.length){
  const start=Math.abs(seedNum)%pre.length;
  for(let i=0;i<pre.length;i++)pushSeg(pre[(start+i)%pre.length]);
 }

 // 2. Scan remaining authentic sdvx.in columns for additional high-density 2-measure reroll candidates
 const cols=Math.max(1,Math.floor((w-colOff+20)/colStride));
 const twoMeasureH=Math.min(h-16,Math.max(240,Math.round(h*0.49)));
 const yCandidates=[
  Math.max(8,h-twoMeasureH-12),
  Math.max(8,Math.round((h-twoMeasureH)/2)),
  Math.max(8,Math.round(h*0.03))
 ];
 try{
  const sw=Math.min(640,w),sh=Math.min(480,h);
  const sxScale=sw/w,syScale=sh/h;
  const cv=document.createElement('canvas');cv.width=sw;cv.height=sh;
  const cx=cv.getContext('2d',{willReadFrequently:true});
  cx.drawImage(img,0,0,sw,sh);
  const data=cx.getImageData(0,0,sw,sh).data;
  const startCol=cols>3?1:0,endCol=cols>3?cols-1:cols;
  const cands=[];
  for(let ci=startCol;ci<endCol;ci++){
   const x0=colOff+ci*colStride;
   if(x0+colW>w)continue;
   const xs0=Math.floor(x0*sxScale),xs1=Math.min(sw,Math.ceil((x0+colW)*sxScale));
   for(const y0 of yCandidates){
    const ys0=Math.floor(y0*syScale),ys1=Math.min(sh,Math.ceil((y0+twoMeasureH)*syScale));
    let colorful=0;
    for(let y=ys0;y<ys1;y+=2){
     for(let x=xs0;x<xs1;x+=2){
      const i=(y*sw+x)*4;
      const r=data[i],g=data[i+1],b=data[i+2];
      const mx=Math.max(r,g,b),mn=Math.min(r,g,b);
      if(mx>85&&(mx-mn>35||mx>160))colorful++;
     }
    }
    if(colorful>25)cands.push({rect:[x0,y0,colW,twoMeasureH],score:colorful});
   }
  }
  cands.sort((a,b)=>b.score-a.score);
  for(const c of cands){
   pushSeg(c.rect);
   if(segments.length>=8)break;
  }
 }catch{}

 if(!segments.length){
  const midCol=Math.min(Math.max(0,Math.floor(cols/2)),Math.max(0,cols-1));
  pushSeg([colOff+midCol*colStride,Math.round((h-twoMeasureH)/2),colW,twoMeasureH]);
 }
 return {segments,geom};
}

// Compute contiguous real sdvx.in strips for 2 / 4 / 6 / 8 visible measures (always clipping out 50px measure-number gutters!)
function computeDisplayStrips164(media,segmentIdx,visibleMeasures){
 const segs=media?.segments||[];
 if(!segs.length)return [];
 const base=segs[Math.abs(segmentIdx)%segs.length];
 const [W,H,colOff,colStride,colW]=media.geom;
 const [bx,by,bw,bh]=base;
 const colIdx=Math.max(0,Math.round((bx-colOff)/colStride));
 const maxCol=Math.max(0,Math.floor((W-colOff-colW)/colStride));
 const fullY=8,fullH=Math.max(240,H-16);
 const twoH=Math.min(fullH,Math.max(240,Math.round(H*0.49)));

 if(visibleMeasures<=2){
  return [{rect:[bx,by,bw,bh],subLabel:'2 小节'}];
 }
 if(visibleMeasures<=4){
  return [{rect:[colOff+colIdx*colStride,fullY,colW,fullH],subLabel:'4 小节'}];
 }
 // 6 or 8 measures: pair current column with next adjacent column (or previous column if already at last column)
 const pairCol=colIdx<maxCol?(colIdx+1):Math.max(0,colIdx-1);
 const firstCol=Math.min(colIdx,pairCol);
 const secondCol=Math.max(colIdx,pairCol);
 if(firstCol===secondCol){
  return [{rect:[colOff+firstCol*colStride,fullY,colW,fullH],subLabel:'4 小节'}];
 }
 if(visibleMeasures<=6){
  // In sdvx.in CHUNITHM layout, notes read bottom-to-top in each column, left-to-right across columns
  const secondRect=[colOff+secondCol*colStride,Math.max(fullY,H-twoH-8),colW,twoH];
  return [
   {rect:[colOff+firstCol*colStride,fullY,colW,fullH],subLabel:'前 4 小节'},
   {rect:secondRect,subLabel:'续 2 小节',alignBottom:true}
  ];
 }
 return [
  {rect:[colOff+firstCol*colStride,fullY,colW,fullH],subLabel:'前 4 小节'},
  {rect:[colOff+secondCol*colStride,fullY,colW,fullH],subLabel:'后 4 小节'}
 ];
}

// Draw 100% authentic sdvx.in real chart screenshot with STRICT 1:1 aspect ratio (ZERO vertical note squishing!)
function drawAuthenticChartleScreenshot164(canvas,media,segmentIdx,visibleMeasures,mirror,zoom){
 const ctx=canvas.getContext('2d');
 if(!ctx||!media?.ready)return;
 const strips=computeDisplayStrips164(media,segmentIdx,visibleMeasures);
 if(!strips.length)return;
 const dpr=Math.min(2,window.devicePixelRatio||1);
 const isTwoCol=strips.length>=2;
 const colGap=10;
 const singleW=isTwoCol?(zoom?196:158):(zoom?260:204);
 const stripHeights=strips.map(st=>Math.max(200,Math.round(singleW*(st.rect[3]/Math.max(1,st.rect[2])))));
 const targetW=isTwoCol?(singleW*2+colGap):singleW;
 const targetH=Math.max(320,...stripHeights);

 canvas.width=Math.round(targetW*dpr);
 canvas.height=Math.round(targetH*dpr);
 canvas.style.width='100%';
 canvas.style.maxWidth=targetW+'px';
 canvas.style.height='auto';
 ctx.scale(dpr,dpr);

 ctx.fillStyle='#080c16';
 ctx.fillRect(0,0,targetW,targetH);

 ctx.imageSmoothingEnabled=true;
 ctx.imageSmoothingQuality='high';

 strips.forEach((st,idx)=>{
  const [sx,sy,sw,sh]=st.rect;
  const dx=idx*(singleW+colGap);
  // Preserve EXACT 1:1 source aspect ratio (never compress vertical height!)
  const drawH=stripHeights[idx];
  const dy=st.alignBottom?(targetH-drawH):0;
  if(st.alignBottom&&dy>0){
   ctx.fillStyle='rgba(15,23,42,0.75)';
   ctx.fillRect(dx,0,singleW,dy);
   ctx.fillStyle='rgba(148,163,184,0.65)';
   ctx.font='700 11px system-ui,sans-serif';
   ctx.textAlign='center';
   ctx.fillText('后续小节已隐藏',dx+singleW/2,dy/2);
   ctx.textAlign='left';
  }
  ctx.save();
  if(mirror){
   ctx.translate(dx+singleW,dy);
   ctx.scale(-1,1);
   ctx.drawImage(media.img,sx,sy,sw,sh,0,0,singleW,drawH);
  }else{
   ctx.drawImage(media.img,sx,sy,sw,sh,dx,dy,singleW,drawH);
  }
  ctx.restore();
 });

 const scrollBox=canvas.closest?.('.cl151-canvas-scroll');
 const frame=canvas.closest?.('.chartle-scroll-frame194');
 const guideBar=frame?.parentElement?.querySelector?.('.chartle-scroll-guidebar194')||null;
 if(frame&&typeof attachChartleScrollGuide194==='function'){
  attachChartleScrollGuide194(frame,guideBar,{measureLabel:`${visibleMeasures} 小节`,resetToBottom:true});
 }else if(scrollBox){
  requestAnimationFrame(()=>{if(scrollBox.scrollHeight>scrollBox.clientHeight+6)scrollBox.scrollTop=scrollBox.scrollHeight;});
 }

 if(isTwoCol){
  ctx.fillStyle='rgba(56,189,248,0.38)';
  ctx.fillRect(singleW+Math.floor(colGap/2)-1,0,2,targetH);
 }

 ctx.strokeStyle='rgba(56,189,248,0.55)';
 ctx.lineWidth=2;
 ctx.strokeRect(1,1,targetW-2,targetH-2);

 const tag=`${visibleMeasures} 小节 sdvx.in 实谱${mirror?' · 镜像':''}`;
 ctx.font='800 11px system-ui,sans-serif';
 const tw=ctx.measureText(tag).width+14;
 ctx.fillStyle='rgba(8,12,24,0.84)';
 ctx.fillRect(targetW-tw-8,8,tw,22);
 ctx.strokeStyle='rgba(56,189,248,0.45)';ctx.lineWidth=1;
 ctx.strokeRect(targetW-tw-8,8,tw,22);
 ctx.fillStyle='#e0f2fe';
 ctx.fillText(tag,targetW-tw-1,23);
}

function redactSongIntel164(rawText,song){
 let text=String(rawText||'').trim();
 if(!text)return '';
 const terms=[song.title,...(song.aliases||[])].filter(x=>typeof x==='string'&&x.trim().length>=2).sort((a,b)=>b.length-a.length);
 for(const term of terms){
  const escaped=term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  try{text=text.replace(new RegExp(escaped,'gi'),'「■■■」');}catch{}
 }
 return text.length>95?text.slice(0,95)+'…':text;
}

function compareGuess151(guessSong,targetSong){
 const cG=guessSong.masConst,cT=targetSong.masConst;
 const bG=guessSong.bpm,bT=targetSong.bpm;
 const vG=guessSong.version,vT=targetSong.version;
 return {
  exact:guessSong.id===targetSong.id,
  ver:vG===vT?'exact':(Math.abs(vG-vT)<=1000?(vG<vT?'close-up':'close-down'):(vG<vT?'up':'down')),
  const:cG==null||cT==null?'none':Math.abs(cG-cT)<0.05?'exact':Math.abs(cG-cT)<=0.35?(cG<cT?'close-up':'close-down'):(cG<cT?'up':'down'),
  bpm:bG===bT?'exact':Math.abs(bG-bT)<=15?(bG<bT?'close-up':'close-down'):(bG<bT?'up':'down'),
  genre:guessSong.genreLabel===targetSong.genreLabel?'exact':'miss'
 };
}

async function loadChartleSdvxSheet164(target,seedNum){
 const core=A();
 const tok=core.encodeChartleToken(target.sdvxFolder,target.sdvxId,target.diffKey);
 const q=l=>`/api/games/chartle/layer?t=${encodeURIComponent(tok)}&l=${l}`;
 // 1. Try local R2-mirrored authentic sdvx.in sheet first (fast, zero hotlink failures)
 let sheetImg=await loadImagePromise151(q('sheet'),18000).catch(()=>null);
 if(!sheetImg){
  // 2. Fallback to same-origin edge-cached authentic sdvx.in 3-layer proxy (bg + obj + bar)
  const [bg,obj,bar]=await Promise.all([
   loadImagePromise151(q('bg'),18000).catch(()=>null),
   loadImagePromise151(q('obj'),20000),
   loadImagePromise151(q('bar'),18000).catch(()=>null)
  ]);
  const comp=document.createElement('canvas');
  comp.width=obj.naturalWidth;comp.height=obj.naturalHeight;
  const cctx=comp.getContext('2d');
  cctx.fillStyle='#080c16';cctx.fillRect(0,0,comp.width,comp.height);
  if(bg)cctx.drawImage(bg,0,0,comp.width,comp.height);
  cctx.drawImage(obj,0,0,comp.width,comp.height);
  if(bar)cctx.drawImage(bar,0,0,comp.width,comp.height);
  sheetImg=comp;
 }
 const built=buildAuthenticSegments164(sheetImg,target.cropEntry,seedNum);
 if(!built||!built.segments.length)throw new Error('sdvx.in 谱面尺寸异常');
 return {img:sheetImg,segments:built.segments,geom:built.geom,ready:true,loading:false,error:false};
}

async function initChartleRound152(host,sdvxIndex,cropsIndex,excludeIds=null){
 stopChartleAudio151();
 const core=A();
 const songs=core.getSongDirectory();
 const target=pickChartleTarget152(songs,sdvxIndex,cropsIndex,excludeIds);
 if(!target){
  host.innerHTML='<div class="arcade-empty151"><b>暂无可用的 sdvx.in 实谱题库</b><p>请放宽筛选条件后重试。</p></div>';
  return;
 }
 chartleState151.target=target;
 chartleState151.stage=1;
 chartleState151.clueLevel=1;
 chartleState151.visibleMeasures=2;
 chartleState151.segmentIdx=0;
 chartleState151.usedSegments=new Set([0]);
 chartleState151.guesses=[];
 chartleState151.done=false;
 chartleState151.won=false;
 chartleState151.songIntel=null;
 chartleState151.sheetMedia={img:null,segments:[],geom:null,ready:false,loading:true,error:false};

 // Lazily fetch bilingual song intel in background for the "揭露歌曲情报" hint option
 if(typeof window.fetchSongIntelById158==='function'){
  window.fetchSongIntelById158(target.song.id).then(entry=>{
   if(chartleState151.target===target&&entry){
    chartleState151.songIntel=entry;
   }
  }).catch(()=>{});
 }

 paintChartle151(host,sdvxIndex,cropsIndex);

 const seedNum=core.hashSeed(String(target.song.id)+':'+(chartleState151.dateKey||chartleState151.endlessSeed));
 try{
  const media=await loadChartleSdvxSheet164(target,seedNum);
  if(chartleState151.target!==target)return;
  chartleState151.sheetMedia=media;
  redrawChartleCanvas151(host);
  updateChartleHintButtons164(host);
 }catch{
  if(chartleState151.target!==target)return;
  chartleState151.sheetMedia={img:null,segments:[],geom:null,ready:false,loading:false,error:true};
  paintChartle151(host,sdvxIndex,cropsIndex);
 }
}

function attachChartleScrollGuide194(frameEl,guideBarEl,opts={}){
 if(!frameEl)return null;
 const scroller=frameEl.querySelector('.chartle-scroller194');
 if(!scroller)return null;
 const topCue=frameEl.querySelector('.chartle-edge-cue194.is-top');
 const botCue=frameEl.querySelector('.chartle-edge-cue194.is-bottom');
 const progBar=frameEl.querySelector('.chartle-scroll-progress-bar194');
 const guideTxt=guideBarEl?.querySelector('[data-chartle-guide-text]')||null;
 const topBtn=guideBarEl?.querySelector('[data-chartle-jump="top"]')||null;
 const botBtn=guideBarEl?.querySelector('[data-chartle-jump="bottom"]')||null;
 const supportsTimeline=typeof CSS!=='undefined'&&typeof CSS.supports==='function'&&CSS.supports('animation-timeline','scroll()');
 const reducedMotion=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 const scrollBehavior=reducedMotion?'auto':'smooth';

 let ctrl=frameEl.__chartleGuide194;
 const isFresh=!ctrl;
 if(!ctrl){
  ctrl={
   measureLabel:opts.measureLabel||'2 小节',
   explored:false,
   sync(){
    if(!scroller.isConnected)return;
    const maxScroll=Math.max(0,scroller.scrollHeight-scroller.clientHeight);
    const scrollable=maxScroll>8;
    frameEl.classList.toggle('is-scrollable194',scrollable);
    if(!scrollable){
     scroller.classList.remove('is-more-top194','is-more-bottom194');
     if(topCue){topCue.hidden=true;topCue.classList.remove('is-nudge194');}
     if(botCue)botCue.hidden=true;
     if(guideBarEl)guideBarEl.hidden=true;
     return;
    }
    const st=scroller.scrollTop;
    const canUp=st>6;
    const canDown=(maxScroll-st)>6;
    if(maxScroll-st>24)ctrl.explored=true;
    scroller.classList.toggle('is-more-top194',canUp);
    scroller.classList.toggle('is-more-bottom194',canDown);
    if(progBar&&(!supportsTimeline||reducedMotion)){
     const frac=maxScroll>0?(0.08+0.92*(st/maxScroll)):1;
     progBar.style.transform=`scaleY(${frac.toFixed(3)})`;
    }
    if(topCue){
     topCue.hidden=!canUp;
     topCue.classList.toggle('is-nudge194',canUp&&!ctrl.explored);
     topCue.textContent=ctrl.explored?'↑ 继续向上滑看剩余谱面':`↑ 向上滑动看完整 ${ctrl.measureLabel}`;
    }
    if(botCue){
     botCue.hidden=!canDown;
     botCue.textContent='↓ 向下滑回起手处';
    }
    if(guideBarEl){
     guideBarEl.hidden=false;
     if(guideTxt){
      const pctUp=Math.min(100,Math.max(0,Math.round(((maxScroll-st)/maxScroll)*100)));
      if(!canDown){
       guideTxt.textContent=`↕ 上下滑动查看完整 ${ctrl.measureLabel}（当前在起手处 · 请向上滑）`;
       guideTxt.classList.remove('is-complete194');
      }else if(!canUp){
       guideTxt.textContent=`✓ 已滑至顶部结尾（完整 ${ctrl.measureLabel}）· 可向下滑回起手`;
       guideTxt.classList.add('is-complete194');
      }else{
       guideTxt.textContent=`↕ 正在浏览 ${ctrl.measureLabel}（已向上滑 ${pctUp}% · 可继续上下滑）`;
       guideTxt.classList.remove('is-complete194');
      }
     }
     if(topBtn)topBtn.disabled=!canUp;
     if(botBtn)botBtn.disabled=!canDown;
    }
   }
  };
  let rafId=0;
  const scheduleSync=()=>{
   if(rafId)return;
   rafId=requestAnimationFrame(()=>{rafId=0;ctrl.sync();});
  };
  scroller.addEventListener('scroll',scheduleSync,{passive:true});
  if(topCue){
   topCue.addEventListener('click',()=>{
    const step=Math.max(140,Math.round(scroller.clientHeight*0.72));
    scroller.scrollBy({top:-step,behavior:scrollBehavior});
   });
  }
  if(botCue){
   botCue.addEventListener('click',()=>{
    const step=Math.max(140,Math.round(scroller.clientHeight*0.72));
    scroller.scrollBy({top:step,behavior:scrollBehavior});
   });
  }
  if(topBtn){
   topBtn.addEventListener('click',()=>{scroller.scrollTo({top:0,behavior:scrollBehavior});});
  }
  if(botBtn){
   botBtn.addEventListener('click',()=>{scroller.scrollTo({top:scroller.scrollHeight,behavior:scrollBehavior});});
  }
  if(typeof ResizeObserver==='function'){
   const ro=new ResizeObserver(scheduleSync);
   ro.observe(scroller);
   const cv=scroller.querySelector('canvas');
   if(cv)ro.observe(cv);
   ctrl.ro=ro;
  }
  frameEl.__chartleGuide194=ctrl;
 }
 const prevLabel=ctrl.measureLabel;
 if(opts.measureLabel)ctrl.measureLabel=opts.measureLabel;
 const shouldResetBottom=Boolean(opts.resetToBottom)&&(isFresh||prevLabel!==ctrl.measureLabel||opts.forceResetToBottom);
 if(shouldResetBottom){
  ctrl.explored=false;
  requestAnimationFrame(()=>{
   if(scroller.scrollHeight>scroller.clientHeight+6){
    scroller.scrollTop=scroller.scrollHeight;
   }
   ctrl.sync();
   requestAnimationFrame(()=>ctrl.sync());
  });
 }else{
  requestAnimationFrame(()=>ctrl.sync());
 }
 return ctrl;
}

function redrawChartleCanvas151(host){
 const cv=host.querySelector('#clCanvas151');
 const status=host.querySelector('#clCanvasStatus151');
 const pill=host.querySelector('#clMeasurePill164');
 const s=chartleState151;
 if(!s.target)return;
 if(pill)pill.textContent=`当前可见 ${s.visibleMeasures} 小节 · sdvx.in 原色实谱`;
 if(s.sheetMedia?.ready&&cv){
  drawAuthenticChartleScreenshot164(cv,s.sheetMedia,s.segmentIdx,s.visibleMeasures,s.mirror,s.zoom);
  if(status)status.textContent=`sdvx.in 高清实谱截图（防剧透通道 · 隐藏小节号）· ${s.mirror?'镜像 ON':'标准谱面'}`;
 }else if(s.sheetMedia?.loading){
  if(status)status.textContent='正在加载 sdvx.in 高清实谱截图…';
 }else if(s.sheetMedia?.error){
  if(status)status.textContent='sdvx.in 实谱暂未加载成功（已禁用非实谱模拟）';
 }
}

function updateChartleHintButtons164(host){
 const s=chartleState151;
 const expandBtn=host.querySelector('#clHintExpandBtn164');
 if(expandBtn)expandBtn.disabled=s.done||!s.sheetMedia?.ready||s.visibleMeasures>=MAX_MEASURES164;
 const rerollBtn=host.querySelector('#clHintRerollBtn164');
 if(rerollBtn){
  const totalSegs=s.sheetMedia?.segments?.length||0;
  rerollBtn.disabled=s.done||!s.sheetMedia?.ready||totalSegs<=1;
 }
}

function buildSongIntelText164(s){
 const intel=s.songIntel,song=s.target?.song;
 if(!song)return '';
 const parts=[];
 if(intel?.meta?.chara)parts.push('关联角色：'+intel.meta.chara);
 if(intel?.meta?.map)parts.push('地图/课题：'+intel.meta.map);
 if(intel?.meta?.unlock)parts.push('解禁：'+intel.meta.unlock);
 const zhLine=(Array.isArray(intel?.zh)?intel.zh.find(x=>String(x||'').trim().length>=8):'')||'';
 if(zhLine)parts.push(redactSongIntel164(zhLine,song));
 if(!parts.length&&song.masNotes)parts.push(`MASTER 总物量 ${song.masNotes.toLocaleString()}`);
 return parts.slice(0,2).join(' · ');
}

function buildClueChips151(s){
 const t=s.target;if(!t)return '';
 const lv=s.done?7:s.clueLevel;
 const song=t.song;
 const intelText=buildSongIntelText164(s);
 const clues=[];
 clues.push(`<span class="cl151-clue is-unlocked">实谱 <b>MASTER · ${s.visibleMeasures} 小节 (sdvx.in)</b></span>`);
 clues.push(lv>=2?`<span class="cl151-clue is-unlocked">BPM <b>${song.bpm||'—'}</b></span>`:'<span class="cl151-clue">未揭露 BPM</span>');
 clues.push(lv>=3?`<span class="cl151-clue is-unlocked">等级 <b>LV ${A().esc(song.masLevel||'—')}</b></span>`:'<span class="cl151-clue">未揭露等级</span>');
 clues.push(lv>=4?`<span class="cl151-clue is-unlocked">乐曲种类/版本 <b>${A().esc(song.genreLabel)} · ${A().esc(song.versionName)}</b></span>`:'<span class="cl151-clue">未揭露乐曲种类/版本</span>');
 clues.push(lv>=5?`<span class="cl151-clue is-unlocked">细定数 <b>${song.masConst!=null?song.masConst.toFixed(1):'—'}</b></span>`:'<span class="cl151-clue">未揭露细定数</span>');
 clues.push(lv>=6?`<span class="cl151-clue is-unlocked">谱师/曲师 <b>${A().esc(song.masDesigner||song.artist)}</b></span>`:'<span class="cl151-clue">未揭露谱师/曲师</span>');
 if(lv>=7&&intelText){
  clues.push(`<span class="cl151-clue is-unlocked cl164-intel-clue">乐曲情报 <b>${A().esc(intelText)}</b></span>`);
 }else{
  clues.push('<span class="cl151-clue">未揭露乐曲情报</span>');
 }
 return clues.join('');
}

function applyMissProgression164(s){
 if(s.hintMode==='expand'){
  if(s.visibleMeasures<MAX_MEASURES164){
   s.visibleMeasures=Math.min(MAX_MEASURES164,s.visibleMeasures+2);
  }else{
   s.clueLevel=Math.min(7,s.clueLevel+1);
  }
 }else{
  s.clueLevel=Math.min(7,s.clueLevel+1);
 }
}

function paintChartle151(host,sdvxIndex,cropsIndex){
 const core=A(),esc=core.esc,s=chartleState151,t=s.target;
 const stats=chartleStats151();
 const today=core.todayKeyUTC8();
 const past14=Array.from({length:14},(_,i)=>new Date(Date.now()+8*3600000-i*86400000).toISOString().slice(0,10));

 const cueChip=(label,val,state)=>{
  const arrow=state==='up'||state==='close-up'?'↑':state==='down'||state==='close-down'?'↓':'';
  const cls=state==='exact'?'is-exact':state.startsWith('close')?'is-close':'is-miss';
  return `<span class="cl151-cue ${cls}">${esc(label)} ${esc(val)}${arrow?`<b class="wd151-ar">${arrow}</b>`:''}</span>`;
 };

 const guessLogHtml=s.guesses.map((g,i)=>{
  if(g.actionNote)return `<div class="cl151-guess-row is-skip"><b>#${i+1}</b><span>${esc(g.actionNote)}</span></div>`;
  return `<div class="cl151-guess-row${g.cues.exact?' is-win':''}">
   <b>#${i+1}</b>
   <img src="/jacket/${Number(g.song.jacket||g.song.id)}?v=90" width="32" height="32" alt="">
   <span class="cl151-guess-title">${esc(g.song.title)}</span>
   <div class="cl151-guess-cues">
    ${cueChip('定数',g.song.masConst!=null?g.song.masConst.toFixed(1):'—',g.cues.const)}
    ${cueChip('BPM',g.song.bpm||'—',g.cues.bpm)}
    ${cueChip('版本',g.song.versionName||'—',g.cues.ver)}
    ${cueChip('乐曲种类',g.song.genreLabel||'—',g.cues.genre)}
   </div>
  </div>`;
 }).join('');

 let revealHtml='';
 if(s.done&&t){
  const stored=typeof core.resolvePlayerChartScore==='function'?core.resolvePlayerChartScore(t.song.id,t.diff):null;
  const fallbackRow=t.song.diffs?.[t.diff]?.row||t.song.mas?.row||null;
  const bestRec=stored||(fallbackRow?.played&&Number.isInteger(fallbackRow.score)?fallbackRow:null);
  const myScoreTxt=bestRec&&Number.isInteger(bestRec.score)
   ?`你的个人最佳：<b>${bestRec.score.toLocaleString()}</b>${bestRec.full_combo?' · '+({fullcombo:'FC',alljustice:'AJ',alljusticecritical:'AJC'}[bestRec.full_combo]||''):''}${bestRec.sourceName?` <small>(${esc(bestRec.sourceName)})</small>`:''}`
   :'你当前档案尚未游玩此谱面';
   const dailyShareTxt197=s.mode==='daily'&&typeof core.buildDailyShareText==='function'?core.buildDailyShareText('chartle',s.dateKey||today):'';
   revealHtml=`
    <div class="cl151-reveal is-stacked202${s.won?' is-won':' is-lost'}">
     <div class="gs151-reveal-head202">
      <img class="cl151-reveal-jacket" src="/jacket/${Number(t.song.jacket||t.song.id)}?v=90" width="74" height="74" alt="">
      <div class="cl151-reveal-info gs151-reveal-meta202">
       <div class="cl151-reveal-badge">${s.won?`✦ 凭 ${s.visibleMeasures} 小节 sdvx.in 实谱 · 第 ${s.guesses.length} 次命中！`:'本局揭晓'}</div>
       <h3>${esc(t.song.title)}</h3>
       <p>${esc(t.song.artist)} · ${DIFF_NAMES[t.diff]||'MASTER'} ${esc(t.song.masLevel)} (${t.song.masConst!=null?t.song.masConst.toFixed(1):'—'}) · BPM ${t.song.bpm||'—'} · ${esc(t.song.versionName)}</p>
       <p class="cl151-reveal-myscore">${myScoreTxt}</p>
      </div>
     </div>
     ${dailyShareTxt197?`<pre class="daily197-share-grid" id="clDailySharePre197">${esc(dailyShareTxt197)}</pre>`:''}
     <div class="cl151-reveal-actions">
      ${dailyShareTxt197&&typeof core.renderCopyButton==='function'?core.renderCopyButton('clDailySharePre197','复制无剧透战绩','gold'):''}
      <button type="button" class="btn small" id="clViewFullChart151">查看完整谱面</button>
      <button type="button" class="btn gold small" id="clNextRound151">${s.mode==='endless'?'下一题 →':'切无尽练习 →'}</button>
     </div>
    </div>`;
 }

 const totalSegs=s.sheetMedia?.segments?.length||0;
 const stageContentHtml=s.sheetMedia?.error
  ?`<div class="cl164-error-box">
     <b>sdvx.in 实谱加载失败</b>
     <p>已严格关闭离线模拟绘图，确保每道题均为 sdvx.in 真实谱面截图。</p>
     <div class="cl164-error-btns">
      <button type="button" class="btn gold small" id="clRetrySheet164">重试加载实谱</button>
      <button type="button" class="btn small" id="clSwitchSong164">换一首实谱题</button>
     </div>
    </div>`
  :`<canvas id="clCanvas151" width="250" height="580" data-measures="${s.visibleMeasures}" data-source="sdvx.in"></canvas>`;

 host.innerHTML=`
  <div class="cl151-shell">
   <div class="cl151-topbar">
    <div class="cl151-modes" role="group" aria-label="看谱猜歌模式">
     <button type="button" class="btn small${s.mode==='daily'?' gold':''}" data-cl-mode="daily">每日挑战</button>
     <button type="button" class="btn small${s.mode==='archive'?' gold':''}" data-cl-mode="archive">历史题库</button>
     <button type="button" class="btn small${s.mode==='endless'?' gold':''}" data-cl-mode="endless">无尽练习</button>
    </div>
    <div class="cl151-top-extra">
     ${s.mode==='archive'?`<select id="clArchiveDate151" aria-label="选择历史日期">${past14.map(d=>`<option value="${d}"${(s.dateKey||today)===d?' selected':''}>${d}</option>`).join('')}</select>`:''}
     ${s.mode==='endless'?`<select id="clPoolSel151" aria-label="选题曲池">
      <option value="boss14p"${s.pool==='boss14p'?' selected':''}>14+ 魔王池 (≥14.5)</option>
      <option value="adv13p"${s.pool==='adv13p'?' selected':''}>13+ 进阶池 (13.5–14.4)</option>
      <option value="all"${s.pool==='all'?' selected':''}>全曲综合池 (≥12.0)</option>
     </select>`:''}
     <span class="cl151-stat-pill">连胜 <b>${stats.streak}</b> · 胜率 <b>${stats.played?Math.round(stats.won/stats.played*100):0}%</b></span>
    </div>
   </div>

   <div class="cl164-hint-pref-bar" role="group" aria-label="猜错时自动提示方式">
    <span class="cl164-hint-pref-lbl">猜错默认</span>
    <button type="button" class="btn small${s.hintMode==='intel'?' gold':''}" data-cl-hint-mode="intel" aria-pressed="${s.hintMode==='intel'}">揭露情报</button>
    <button type="button" class="btn small${s.hintMode==='expand'?' gold':''}" data-cl-hint-mode="expand" aria-pressed="${s.hintMode==='expand'}">扩展谱面 +2</button>
   </div>

   <div class="cl151-grid">
    <div class="cl151-stage-col">
     <div class="cl151-canvas-wrap">
      <div class="cl151-canvas-status" id="clCanvasStatus151">准备 sdvx.in 实谱画布…</div>
      <div class="chartle-scroll-frame194" id="clScrollFrame194" data-measures="${s.visibleMeasures}">
       <div class="chartle-scroll-progress194" aria-hidden="true"><span class="chartle-scroll-progress-bar194"></span></div>
       <button type="button" class="chartle-edge-cue194 is-top" data-chartle-scroll="up" hidden>↑ 向上滑动看完整 ${s.visibleMeasures} 小节</button>
       <div class="cl151-canvas-scroll chartle-scroller194">${stageContentHtml}</div>
       <button type="button" class="chartle-edge-cue194 is-bottom" data-chartle-scroll="down" hidden>↓ 向下滑回起手处</button>
      </div>
      <div class="chartle-scroll-guidebar194" id="clScrollGuideBar194" hidden>
       <span class="chartle-scroll-guide-text194" data-chartle-guide-text>↕ 上下滑动查看完整 ${s.visibleMeasures} 小节（从下往上读谱）</span>
       <div class="chartle-scroll-guide-btns194">
        <button type="button" class="chartle-jump-btn194" data-chartle-jump="top" title="滑到谱段顶部（后半段）">↑ 顶部</button>
        <button type="button" class="chartle-jump-btn194" data-chartle-jump="bottom" title="滑回谱段底部（起手处）">↓ 起手</button>
       </div>
      </div>
     </div>
     <div class="cl151-stage-tools">
      <span class="cl151-measure-pill" id="clMeasurePill164">当前可见 ${s.visibleMeasures} 小节 · sdvx.in 原色实谱</span>
      <div class="cl151-ctrl-btns">
       <button type="button" class="btn small${s.mirror?' gold':''}" id="clMirrorBtn151">⇄ 镜像</button>
       <button type="button" class="btn small${s.zoom?' gold':''}" id="clZoomBtn151">${s.zoom?'缩小':'放大'}</button>
       <button type="button" class="btn small" id="clPlayAudioBtn151" title="按曲目真实 BPM 播放节拍">▶ BPM 节拍</button>
      </div>
     </div>
    </div>

    <div class="cl151-play-col">
     <div class="cl151-clues-box">
      <div class="cl151-clues-title">已解锁线索（第 ${s.done?MAX_STAGES151:s.stage}/${MAX_STAGES151} 轮 · 可见 ${s.visibleMeasures} 小节）</div>
      <div class="cl151-clues-grid">${buildClueChips151(s)}</div>
     </div>
     ${!s.done?`
     <div class="cl151-input-box">
      <div class="cl151-ac-wrap">
       <input type="search" id="clGuessInput151" placeholder="输入曲名 / 别名 / 拼音 / 曲师（支持 974+ 外号）" autocomplete="off" aria-label="猜歌输入">
       <div class="ac151-list" id="clGuessList151" hidden role="listbox"></div>
      </div>
      <div class="cl151-input-actions cl164-hint-actions">
       <button type="button" class="btn small" id="clHintExpandBtn164"${!s.sheetMedia?.ready||s.visibleMeasures>=MAX_MEASURES164?' disabled':''} title="消耗 1 轮，将当前实谱向后扩展 2 个小节">扩展谱面 (+2小节)</button>
       <button type="button" class="btn small" id="clHintIntelBtn164"${s.clueLevel>=7?' disabled':''} title="消耗 1 轮，揭露下一条歌曲情报">揭露歌曲情报</button>
       <button type="button" class="btn small" id="clHintRerollBtn164"${!s.sheetMedia?.ready||totalSegs<=1?' disabled':''} title="跳过一次情报提示，重新抽取该曲另一段 2 小节实谱">换一段 2 小节</button>
       <button type="button" class="btn small" id="clGiveUpBtn151">放弃揭晓</button>
      </div>
     </div>`:''}
     ${revealHtml}
     <div class="cl151-guess-log">${guessLogHtml||'<p class="cl151-log-empty">观察左侧 sdvx.in 真实谱面截图进行猜测！你可以选择每轮扩展可见谱面范围、揭露歌曲情报，或跳过提示重新抽取另一段 2 小节。</p>'}</div>
    </div>
   </div>
  </div>`;

 redrawChartleCanvas151(host);

 host.querySelectorAll('[data-cl-mode]').forEach(btn=>{
  btn.onclick=()=>{
   s.mode=btn.dataset.clMode;
   if(s.mode==='daily')s.dateKey=today;
   else if(s.mode==='archive'&&!s.dateKey)s.dateKey=past14[1]||today;
   else if(s.mode==='endless')s.endlessSeed=Date.now()%1000000;
   initChartleRound152(host,sdvxIndex,cropsIndex);
  };
 });
 host.querySelectorAll('[data-cl-hint-mode]').forEach(btn=>{
  btn.onclick=()=>{
   s.hintMode=btn.dataset.clHintMode==='expand'?'expand':'intel';
   paintChartle151(host,sdvxIndex,cropsIndex);
  };
 });
 const archSel=host.querySelector('#clArchiveDate151');
 if(archSel)archSel.onchange=()=>{s.dateKey=archSel.value;initChartleRound152(host,sdvxIndex,cropsIndex);};
 const poolSel=host.querySelector('#clPoolSel151');
 if(poolSel)poolSel.onchange=()=>{s.pool=poolSel.value;s.endlessSeed=Date.now()%1000000;initChartleRound152(host,sdvxIndex,cropsIndex);};
 host.querySelector('#clMirrorBtn151').onclick=()=>{s.mirror=!s.mirror;host.querySelector('#clMirrorBtn151').classList.toggle('gold',s.mirror);redrawChartleCanvas151(host);};
 host.querySelector('#clZoomBtn151').onclick=()=>{s.zoom=!s.zoom;host.querySelector('#clZoomBtn151').classList.toggle('gold',s.zoom);host.querySelector('#clZoomBtn151').textContent=s.zoom?'缩小':'放大';redrawChartleCanvas151(host);};
 host.querySelector('#clPlayAudioBtn151').onclick=toggleChartleAudio151;

 host.querySelector('#clRetrySheet164')?.addEventListener('click',async()=>{
  if(!t)return;
  s.sheetMedia={img:null,segments:[],geom:null,ready:false,loading:true,error:false};
  paintChartle151(host,sdvxIndex,cropsIndex);
  const seedNum=core.hashSeed(String(t.song.id)+':'+(s.dateKey||s.endlessSeed));
  try{
   const media=await loadChartleSdvxSheet164(t,seedNum);
   if(chartleState151.target!==t)return;
   s.sheetMedia=media;
   paintChartle151(host,sdvxIndex,cropsIndex);
  }catch{
   if(chartleState151.target!==t)return;
   s.sheetMedia={img:null,segments:[],geom:null,ready:false,loading:false,error:true};
   paintChartle151(host,sdvxIndex,cropsIndex);
  }
 });
 host.querySelector('#clSwitchSong164')?.addEventListener('click',()=>{
  s.mode='endless';
  s.endlessSeed=(s.endlessSeed||1)+17+Math.floor(Math.random()*9999);
  initChartleRound152(host,sdvxIndex,cropsIndex,t?new Set([t.song.id]):null);
 });

 const consumeTurn=actionNote=>{
  s.guesses.push({skip:true,actionNote,cues:{exact:false}});
  if(s.guesses.length>=MAX_STAGES151){
   s.done=true;s.won=false;
   if(s.mode==='daily')saveChartleDailyResult151(s.dateKey||today,false,MAX_STAGES151,s.guesses.length);
   else window.recordAnnualGame238?.({kind:'chartle',mode:'endless',won:false});
  }else{
   s.stage=Math.min(MAX_STAGES151,s.guesses.length+1);
  }
  paintChartle151(host,sdvxIndex,cropsIndex);
 };

 if(!s.done){
  const guessedIds=new Set(s.guesses.filter(g=>g.song).map(g=>g.song.id));
  core.createSongAutocomplete(host.querySelector('#clGuessInput151'),host.querySelector('#clGuessList151'),{
   getExcludeIds:()=>guessedIds,
   onPick:song=>{
    const cues=compareGuess151(song,t.song);
    s.guesses.push({song,cues,skip:false});
    if(cues.exact){
     s.done=true;s.won=true;
     if(s.mode==='daily')saveChartleDailyResult151(s.dateKey||today,true,s.guesses.length,s.guesses.length);
     else window.recordAnnualGame238?.({kind:'chartle',mode:'endless',won:true});
    }else if(s.guesses.length>=MAX_STAGES151){
     s.done=true;s.won=false;
     if(s.mode==='daily')saveChartleDailyResult151(s.dateKey||today,false,MAX_STAGES151,s.guesses.length);
     else window.recordAnnualGame238?.({kind:'chartle',mode:'endless',won:false});
    }else{
     s.stage=Math.min(MAX_STAGES151,s.guesses.length+1);
     applyMissProgression164(s);
    }
    paintChartle151(host,sdvxIndex,cropsIndex);
   }
  });
  host.querySelector('#clHintExpandBtn164')?.addEventListener('click',()=>{
   if(!s.sheetMedia?.ready||s.visibleMeasures>=MAX_MEASURES164)return;
   s.visibleMeasures=Math.min(MAX_MEASURES164,s.visibleMeasures+2);
   consumeTurn(`扩展可见谱面范围至 ${s.visibleMeasures} 小节`);
  });
  host.querySelector('#clHintIntelBtn164')?.addEventListener('click',()=>{
   if(s.clueLevel>=7)return;
   s.clueLevel=Math.min(7,s.clueLevel+1);
   const names=['','实谱','BPM','等级','乐曲种类/版本','细定数','谱师/曲师','乐曲背景情报'];
   consumeTurn(`揭露歌曲情报：${names[s.clueLevel]||'新线索'}`);
  });
  host.querySelector('#clHintRerollBtn164')?.addEventListener('click',()=>{
   const segs=s.sheetMedia?.segments||[];
   if(!s.sheetMedia?.ready||segs.length<=1)return;
   let nextIdx=(s.segmentIdx+1)%segs.length;
   for(let step=1;step<segs.length;step++){
    const cand=(s.segmentIdx+step)%segs.length;
    if(!s.usedSegments.has(cand)){nextIdx=cand;break;}
   }
   s.segmentIdx=nextIdx;
   s.usedSegments.add(nextIdx);
   s.visibleMeasures=2;
   consumeTurn(`跳过情报提示 · 重抽第 ${nextIdx+1} 段 2 小节实谱`);
  });
  host.querySelector('#clGiveUpBtn151')?.addEventListener('click',()=>{
   s.done=true;s.won=false;
   if(s.mode==='daily')saveChartleDailyResult151(s.dateKey||today,false,MAX_STAGES151,s.guesses.length);
   else window.recordAnnualGame238?.({kind:'chartle',mode:'endless',won:false});
   paintChartle151(host,sdvxIndex,cropsIndex);
  });
 }else{
  host.querySelector('#clViewFullChart151')?.addEventListener('click',()=>{
   (core.openChartViewer||((p)=>core.openArcadeHub('chart',p)))({songId:t.song.id,diff:t.diff});
  });
  host.querySelector('#clNextRound151')?.addEventListener('click',()=>{
   s.mode='endless';s.endlessSeed=(s.endlessSeed||1)+1+Math.floor(Math.random()*9999);
   initChartleRound152(host,sdvxIndex,cropsIndex);
  });
 }
}

function renderChartleTab151(host,filterCtx=null){
 const core=A();if(!core)return;
 if(filterCtx)chartleFilterCtx152=filterCtx;
 host.innerHTML='<div class="arcade-loading151">正在准备 sdvx.in 实谱看谱猜歌题库…</div>';
 Promise.all([
  core.loadSdvxInIndex(),
  typeof core.loadChartleCrops==='function'?core.loadChartleCrops().catch(()=>({charts:{}})):Promise.resolve({charts:{}})
 ]).then(([sdvxIndex,cropsIndex])=>{
  if(!chartleState151.target){
   chartleState151.dateKey=core.todayKeyUTC8();
   initChartleRound152(host,sdvxIndex,cropsIndex);
  }else{
   paintChartle151(host,sdvxIndex,cropsIndex);
  }
 }).catch(err=>{
  host.innerHTML=`<div class="arcade-empty151"><b>看谱猜歌加载失败</b><p>${core.esc(err?.message||'请稍后重试')}</p></div>`;
 });
}

if(window.DeepChuniArcade151){
 window.DeepChuniArcade151.renderChartleSubGame=renderChartleTab151;
 window.DeepChuniArcade151.resetChartleTarget=()=>{chartleState151.target=null;};
 window.DeepChuniArcade151.forceDailyChartle=()=>{
  const today=A()?.todayKeyUTC8?.()||'';
  if(chartleState151.mode!=='daily'||chartleState151.dateKey!==today){
   chartleState151.mode='daily';
   chartleState151.dateKey=today;
   chartleState151.target=null;
  }
 };
 window.DeepChuniArcade151.stopChartleAudio=stopChartleAudio151;
 window.DeepChuniArcade151.attachChartleScrollGuide194=attachChartleScrollGuide194;
}
})();
