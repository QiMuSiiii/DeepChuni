// ============================================================================
// v192 · EXPERIMENTAL MULTIPLAYER ROOM GAMES CLIENT
// Modes: 你画我猜 (draw), 看谱面猜歌 (chartle_race), 曲绘抢答赛 (lens_race),
//        开字母竞速 (letters_race), 线索连环抢答 (clue_rush)
// Features: Leaderboard-matched default avatar/name, Avatar Library & Upload,
//           Public/Private Checkbox + Anytime Toggle, Host Kick/Transfer/Leave
//           Handoff Modal, Offline Auto-Transfer, Visibility-Aware Polling
// ============================================================================
(function(){
 if(typeof window==='undefined')return;

 const MP_MODES189=[
  {id:'draw',icon:'🎨',name:'你画我猜',desc:'3选1挑曲绘画，实时同步画笔，猜手抢答'},
  {id:'chartle_race',icon:'🎼',name:'看谱面猜歌',desc:'1:1 sdvx.in 实谱切片逐步扩段，先猜中触发冲刺'},
  {id:'lens_race',icon:'🔍',name:'曲绘抢答赛',desc:'定时放大神秘曲绘，首杀触发 12 秒全员冲刺'},
  {id:'letters_race',icon:'🔤',name:'开字母竞速',desc:'3 首隐藏曲名共享面板，开字+10、抢猜+100'},
  {id:'clue_rush',icon:'⚡',name:'线索连环抢答',desc:'每 10 秒掉落版本/定数/曲师/别名/模糊曲绘'}
 ];
 const MP_POOLS189=[
  ['hot14','热门高难 (≥14.0)'],
  ['cn','国服全曲库'],
  ['jp','日服 MATE 全曲'],
  ['orig','原创曲 ORIGINAL'],
  ['touhou','东方 Project'],
  ['nico','niconico / V家']
 ];
 const MP_PACE_PRESETS194=[
  {id:'fast',label:'极速',clueSec:6,sprintSec:8,revealSec:5,turnSec:45},
  {id:'normal',label:'标准',clueSec:12,sprintSec:12,revealSec:8,turnSec:75},
  {id:'chill',label:'慢享',clueSec:20,sprintSec:18,revealSec:10,turnSec:120}
 ];
 function mpRoomClueSec194(r){
  if(r&&r.clueSec!=null&&Number.isFinite(Number(r.clueSec)))return Math.max(4,Math.min(30,Math.round(Number(r.clueSec))));
  return r?.mode==='clue_rush'?10:12;
 }
 function mpRoomSprintSec194(r){
  if(r&&r.sprintSec!=null&&Number.isFinite(Number(r.sprintSec)))return Math.max(5,Math.min(30,Math.round(Number(r.sprintSec))));
  return 12;
 }
 function mpRoomRevealSec194(r){
  if(r&&r.revealSec!=null&&Number.isFinite(Number(r.revealSec)))return Math.max(3,Math.min(15,Math.round(Number(r.revealSec))));
  return 8;
 }
 function mpMatchPacePreset194(cfg){
  const c=mpRoomClueSec194(cfg),s=mpRoomSprintSec194(cfg),v=mpRoomRevealSec194(cfg);
  return MP_PACE_PRESETS194.find(p=>p.clueSec===c&&p.sprintSec===s&&p.revealSec===v)?.id||'custom';
 }
 const MP_DEFAULT_AVA192='/theme/avatar-blue-whale-reference';
 const DRAW_COLORS189=['#111827','#475569','#ef4444','#f97316','#eab308','#10b981','#06b6d4','#2563eb','#7c3aed','#ec4899','#92400e','#ffffff'];
 const DRAW_SIZES189=[3,6,12,22];

 const mpState189={
  hostEl:null,
  publicRooms:[],
  room:null,
  self:null,
  serverOffset:0,
  pollTimer:null,
  tickTimer:null,
  lobbyTimer:null,
  ws:null,
  wsLive:false,
  wsReconnectTimer:null,
  wsPingTimer:null,
  wsRetryCount:0,
  busy:false,
  mobSideTab:'chat',
  guestFallbackNick:'',
  draft:{
   mode:'draw',
   pool:'hot14',
   rounds:6,
   turnSec:75,
   clueSec:12,
   sprintSec:12,
   revealSec:8,
   isPublic:true,
   roomName:''
  },
  drawColor:'#111827',
  drawSize:6,
  eraser:false,
  localStrokes:[],
  pendingStrokes:[],
  drawing:false,
  flushTimer:null,
  renderedChatLen:0,
  renderedPlayerSig:'',
  renderedStageSig:'',
  renderedGuessSig:'',
  renderedVisSig:'',
  chartImgCache:new Map()
 };

 // ---------------------------------------------------------------------------
 // Identity: Default matches Leaderboard (排行榜), with Custom Name / Avatar Library / Upload
 // ---------------------------------------------------------------------------
 function mpSavedIdentity189(){
  try{
   const raw=JSON.parse(localStorage.getItem('chuni-mp189-id')||'null');
   if(raw&&raw.id&&raw.token)return raw;
  }catch{}
  return null;
 }
 function mpSaveIdentity189(self){
  if(!self?.id||!self?.token)return;
  mpState189.self=self;
  try{localStorage.setItem('chuni-mp189-id',JSON.stringify(self));}catch{}
 }
 function mpHasRealProfile192(){
  return typeof current==='object'&&current&&!current.empty&&!current.demoId&&!(typeof isDemo==='function'&&isDemo(current));
 }
 function mpAnonAvatarRealName193(avatarId){
  if(!avatarId)return '';
  const hit=Array.isArray(AVATARS)?AVATARS.find(a=>a&&a.id===avatarId):null;
  if(hit?.name)return String(hit.name).trim().slice(0,36);
  return '';
 }
 function mpEnsureAnonNameHydrated193(){
  if(typeof siteUser!=='object'||!siteUser||typeof leaderboardPreferences!=='function')return;
  const lbPref=leaderboardPreferences(siteUser.preferences);
  if(lbPref?.mode!=='anonymous'||!lbPref.avatarId)return;
  if(mpAnonAvatarRealName193(lbPref.avatarId))return;
  if(typeof ensureAvatarCatalogue!=='function')return;
  ensureAvatarCatalogue().then(()=>{
   const realName=mpAnonAvatarRealName193(lbPref.avatarId);
   if(!realName||mpCustomNick192())return;
   const inp=mpState189.hostEl?.querySelector('#mp189NickInput');
   if(inp&&(!inp.value.trim()||/^角色 #\d+/.test(inp.value.trim())||inp.value.trim().endsWith('【匿名】'))){
    inp.value=realName;
   }
  }).catch(()=>{});
 }
 function mpLeaderboardDefaultName192(){
  if(typeof siteUser==='object'&&siteUser&&typeof leaderboardPreferences==='function'){
   const lbPref=leaderboardPreferences(siteUser.preferences);
   if(lbPref?.mode==='anonymous'){
    const realName=mpAnonAvatarRealName193(lbPref.avatarId);
    if(realName)return realName;
    mpEnsureAnonNameHydrated193();
    return (typeof avatarLibraryName==='function'?avatarLibraryName(lbPref.avatarId):'大肥鹅').slice(0,36);
   }
  }
  if(mpHasRealProfile192()){
   const pref=typeof preferences==='function'?preferences():(current.preferences||{});
   const n=String(pref?.displayName||current.player?.name||'').trim();
   if(n&&n!=='DeepChuni')return n.slice(0,36);
  }
  if(typeof siteUser==='object'&&siteUser){
   const n=String(siteUser.display_name||siteUser.username||'').trim();
   if(n)return n.slice(0,36);
  }
  if(!mpState189.guestFallbackNick){
   mpState189.guestFallbackNick='中二玩家'+Math.floor(100+Math.random()*900);
  }
  return mpState189.guestFallbackNick;
 }
 function mpLeaderboardDefaultAvatar192(){
  if(typeof siteUser==='object'&&siteUser&&typeof leaderboardPreferences==='function'){
   const lbPref=leaderboardPreferences(siteUser.preferences);
   if(lbPref?.mode==='anonymous'&&lbPref.avatarId){
    return '/theme/'+encodeURIComponent(lbPref.avatarId);
   }
  }
  if(mpHasRealProfile192()){
   const pref=typeof preferences==='function'?preferences():(current.preferences||{});
   if(pref?.avatarData){
    if(current.sourceId)return '/api/leaderboard/avatar/'+encodeURIComponent(current.sourceId);
    if(String(pref.avatarData).length<=24000)return String(pref.avatarData);
   }
   const rawId=pref?.avatar==='uni-chibi'?'uni-character':(pref?.avatar||'avatar-blue-whale-reference');
   return '/theme/'+encodeURIComponent(rawId);
  }
  return MP_DEFAULT_AVA192;
 }
 function mpCustomNick192(){
  try{
   const v=String(localStorage.getItem('chuni-mp192-nick-custom')||'').trim().slice(0,36);
   if(/^角色 #\d+/.test(v)||v.endsWith('【匿名】')){localStorage.removeItem('chuni-mp192-nick-custom');return '';}
   return v;
  }catch{return '';}
 }
 function mpSetCustomNick192(name){
  const v=String(name||'').trim().slice(0,36);
  const def=mpLeaderboardDefaultName192();
  try{
   if(!v||v===def||/^角色 #\d+/.test(v)||v.endsWith('【匿名】'))localStorage.removeItem('chuni-mp192-nick-custom');
   else localStorage.setItem('chuni-mp192-nick-custom',v);
  }catch{}
 }
 function mpCustomAvatar192(){
  try{
   const v=String(localStorage.getItem('chuni-mp192-ava-custom')||'').trim();
   return mpIsValidAvatar192(v)?v:'';
  }catch{return '';}
 }
 function mpSetCustomAvatar192(url){
  try{
   if(!url)localStorage.removeItem('chuni-mp192-ava-custom');
   else localStorage.setItem('chuni-mp192-ava-custom',url);
  }catch{}
 }
 function mpEffectiveNick192(){
  return mpCustomNick192()||mpLeaderboardDefaultName192();
 }
 function mpEffectiveAvatar192(){
  return mpCustomAvatar192()||mpLeaderboardDefaultAvatar192();
 }
 function mpIsValidAvatar192(url){
  if(typeof url!=='string'||!url)return false;
  if(/^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/=]{16,24000}$/.test(url))return true;
  if(/^\/api\/leaderboard\/avatar\/[A-Za-z0-9._-]{4,80}$/.test(url))return true;
  if(/^\/(?:theme|game-art)\/[A-Za-z0-9._\-%/?=&]{1,140}$/.test(url))return true;
  return false;
 }
 function mpAvatarImgSrc192(url){
  const safe=mpIsValidAvatar192(url)?url:MP_DEFAULT_AVA192;
  if(typeof headAvatarSrc138==='function')return headAvatarSrc138(safe);
  if(safe.startsWith('/theme/')&&!safe.includes('head=1'))return safe+(safe.includes('?')?'&head=1':'?head=1');
  return safe;
 }
 function mpAvatarIdFromUrl192(url){
  const m=String(url||'').match(/^\/theme\/([^?&]+)/);
  return m?decodeURIComponent(m[1]):'';
 }
 async function mpCompressUploadAvatar192(file){
  if(!file||!/^image\/(png|jpeg|webp|gif)$/i.test(file.type||''))throw new Error('请选择 PNG / JPEG / WebP 图片');
  if(file.size>6*1024*1024)throw new Error('图片过大，请选择 6 MB 以内的图片');
  const bmp=await new Promise((resolve,reject)=>{
   const url=URL.createObjectURL(file);
   const img=new Image();
   img.onload=()=>{URL.revokeObjectURL(url);resolve(img);};
   img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('图片读取失败'));};
   img.src=url;
  });
  const sw=bmp.naturalWidth||bmp.width,sh=bmp.naturalHeight||bmp.height;
  if(!sw||!sh)throw new Error('无效图片');
  const side=Math.min(sw,sh),sx=Math.round((sw-side)/2),sy=Math.round((sh-side)/2);
  const cv=document.createElement('canvas');
  cv.width=96;cv.height=96;
  const ctx=cv.getContext('2d');
  ctx.drawImage(bmp,sx,sy,side,side,0,0,96,96);
  let out=cv.toDataURL('image/webp',0.78);
  if(!out.startsWith('data:image/webp')||out.length>22000)out=cv.toDataURL('image/jpeg',0.76);
  if(out.length>24000)out=cv.toDataURL('image/jpeg',0.58);
  if(out.length>24000)throw new Error('压缩后图片仍偏大，请换一张简洁的图片');
  return out;
 }

 function mpModeMeta189(id){
  return MP_MODES189.find(m=>m.id===id)||MP_MODES189[0];
 }
 function mpPoolLabel189(id){
  return (MP_POOLS189.find(p=>p[0]===id)||MP_POOLS189[0])[1];
 }

 async function mpApi189(url,opts={}){
  const res=await fetch(url,{
   method:opts.method||'GET',
   headers:opts.body?{'Content-Type':'application/json'}:{},
   body:opts.body?JSON.stringify(opts.body):undefined,
   credentials:'same-origin'
  });
  const data=await res.json().catch(()=>({}));
  if(!res.ok){
   const err=new Error(data?.error||('请求失败 ('+res.status+')'));
   err.status=res.status;
   err.kicked=Boolean(data?.kicked);
   throw err;
  }
  return data;
 }

 function mpUpdateWsPill199(){
  const el=mpState189.hostEl?.querySelector('#mp199WsBadge');
  if(!el)return;
  el.textContent=mpState189.wsLive?'实时连接':'标准同步';
  el.className='mp199-ws-badge '+(mpState189.wsLive?'is-live':'is-http');
  el.title=mpState189.wsLive?'已通过 Cloudflare Durable Objects WebSocket Hibernation 建立实时通道':'当前使用 HTTP 自动降级轮询同步';
 }

 function mpCloseRoomWs199(){
  if(mpState189.wsReconnectTimer){clearTimeout(mpState189.wsReconnectTimer);mpState189.wsReconnectTimer=null;}
  if(mpState189.wsPingTimer){clearInterval(mpState189.wsPingTimer);mpState189.wsPingTimer=null;}
  const ws=mpState189.ws;
  mpState189.ws=null;
  mpState189.wsLive=false;
  if(ws){
   ws.onopen=ws.onmessage=ws.onclose=ws.onerror=null;
   try{ws.close(1000,'leave');}catch{}
  }
  mpUpdateWsPill199();
 }

 function mpConnectRoomWs199(){
  mpCloseRoomWs199();
  if(!mpState189.room||!mpState189.self||!mpState189.hostEl?.isConnected||document.hidden)return;
  if(typeof WebSocket!=='function')return;
  const r=mpState189.room,me=mpState189.self;
  const proto=location.protocol==='https:'?'wss:':'ws:';
  const url=`${proto}//${location.host}/api/mp/rooms/${encodeURIComponent(r.code)}/ws?pid=${encodeURIComponent(me.id)}&ptok=${encodeURIComponent(me.token)}`;
  let ws;
  try{ws=new WebSocket(url);}catch{return;}
  mpState189.ws=ws;
  ws.onopen=()=>{
   if(mpState189.ws!==ws)return;
   mpState189.wsLive=true;
   mpState189.wsRetryCount=0;
   mpUpdateWsPill199();
   mpState189.wsPingTimer=setInterval(()=>{
    if(mpState189.ws===ws&&ws.readyState===1){try{ws.send('ping');}catch{}}
   },25000);
  };
  ws.onmessage=ev=>{
   if(mpState189.ws!==ws)return;
   if(ev.data==='pong')return;
   let msg;
   try{msg=JSON.parse(ev.data);}catch{return;}
   if(!msg||typeof msg!=='object')return;
   if(Number.isFinite(msg.serverNow))mpState189.serverOffset=msg.serverNow-Date.now();
   if(msg.type==='stroke_live'&&msg.stroke&&msg.pid!==me.id){
    const cv=mpState189.hostEl?.querySelector('#mp189DrawCanvas');
    if(cv){const ctx=cv.getContext('2d');if(ctx)drawSmoothStroke189(ctx,msg.stroke);}
    return;
   }
   if(msg.type==='room_update'){
    if(msg.deleted){mpExitToLobby192('房间已解散');return;}
    if(!mpState189.room||Number(msg.rev||0)>Number(mpState189.room.rev||0)){
     if(mpState189.pollTimer){clearTimeout(mpState189.pollTimer);mpState189.pollTimer=null;}
     mpPollOnce192();
    }
   }
  };
  ws.onerror=()=>{};
  ws.onclose=()=>{
   if(mpState189.ws!==ws)return;
   mpState189.ws=null;
   mpState189.wsLive=false;
   if(mpState189.wsPingTimer){clearInterval(mpState189.wsPingTimer);mpState189.wsPingTimer=null;}
   mpUpdateWsPill199();
   if(mpState189.room&&mpState189.hostEl?.isConnected&&!document.hidden){
    const delay=Math.min(20000,2000*Math.pow(1.8,Math.min(5,mpState189.wsRetryCount++)));
    mpState189.wsReconnectTimer=setTimeout(()=>mpConnectRoomWs199(),delay);
   }
  };
 }

 function stopMpTimers189(){
  mpCloseRoomWs199();
  if(mpState189.pollTimer){clearTimeout(mpState189.pollTimer);mpState189.pollTimer=null;}
  if(mpState189.tickTimer){clearInterval(mpState189.tickTimer);mpState189.tickTimer=null;}
  if(mpState189.lobbyTimer){clearInterval(mpState189.lobbyTimer);mpState189.lobbyTimer=null;}
  if(mpState189.flushTimer){clearTimeout(mpState189.flushTimer);mpState189.flushTimer=null;}
 }

 function setInRoomClass190(inRoom){
  const active=Boolean(inRoom);
  document.getElementById('gamesPage')?.classList.toggle('is-mp-in-room190',active);
  document.body?.classList.toggle('mp-in-room190',active);
 }

 function syncUrlRoomParam189(code){
  try{
   const u=new URL(location.href);
   if(code)u.searchParams.set('room',code);
   else u.searchParams.delete('room');
   history.replaceState(null,'',u.pathname+u.search+u.hash);
  }catch{}
 }

 function mpCopyText189(txt,okMsg){
  if(navigator.clipboard?.writeText){
   navigator.clipboard.writeText(txt).then(()=>toast(okMsg)).catch(()=>toast('复制失败，请手动复制：'+txt));
  }else{
   toast(txt);
  }
 }

 function mpExitToLobby192(msg){
  if(msg)toast(msg);
  mpState189.room=null;
  setInRoomClass190(false);
  syncUrlRoomParam189(null);
  renderLobbyView189();
 }

 // ---------------------------------------------------------------------------
 // Draw Canvas & Live Vector Stroke Sync (640x420)
 // ---------------------------------------------------------------------------
 function drawSmoothStroke189(ctx,st){
  const pts=st?.pts;
  if(!Array.isArray(pts)||pts.length<2)return;
  ctx.save();
  ctx.lineCap='round';
  ctx.lineJoin='round';
  ctx.strokeStyle=st.c||'#111827';
  ctx.fillStyle=st.c||'#111827';
  ctx.lineWidth=Math.max(1,Math.min(40,Number(st.w)||6));
  if(pts.length===2){
   ctx.beginPath();
   ctx.arc(pts[0],pts[1],ctx.lineWidth/2,0,Math.PI*2);
   ctx.fill();
  }else{
   ctx.beginPath();
   ctx.moveTo(pts[0],pts[1]);
   for(let i=2;i<pts.length-2;i+=2){
    const mx=(pts[i]+pts[i+2])/2,my=(pts[i+1]+pts[i+3])/2;
    ctx.quadraticCurveTo(pts[i],pts[i+1],mx,my);
   }
   ctx.lineTo(pts[pts.length-2],pts[pts.length-1]);
   ctx.stroke();
  }
  ctx.restore();
 }

 function redrawCanvas189(canvas,strokes){
  if(!canvas)return;
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  ctx.fillStyle='#ffffff';
  ctx.fillRect(0,0,640,420);
  for(const st of strokes||[])drawSmoothStroke189(ctx,st);
 }

 async function flushPendingStrokes189(){
  if(mpState189.flushTimer){clearTimeout(mpState189.flushTimer);mpState189.flushTimer=null;}
  if(!mpState189.room||!mpState189.self||!mpState189.pendingStrokes.length)return;
  const batch=mpState189.pendingStrokes.splice(0,mpState189.pendingStrokes.length);
  try{
   const res=await mpApi189('/api/mp/rooms/'+encodeURIComponent(mpState189.room.code)+'/draw',{
    method:'POST',
    body:{pid:mpState189.self.id,ptok:mpState189.self.token,op:'strokes',strokes:batch}
   });
   if(res.room){
    mpState189.room=res.room;
    if(Number.isFinite(res.serverNow))mpState189.serverOffset=res.serverNow-Date.now();
   }
  }catch{}
 }

 function wireDrawCanvas189(canvas,isDrawer){
  if(!canvas||canvas.dataset.mpWired189==='1')return;
  canvas.dataset.mpWired189='1';
  const getPt=e=>{
   const r=canvas.getBoundingClientRect();
   const x=Math.max(0,Math.min(640,Math.round((e.clientX-r.left)*(640/Math.max(1,r.width)))));
   const y=Math.max(0,Math.min(420,Math.round((e.clientY-r.top)*(420/Math.max(1,r.height)))));
   return [x,y];
  };
  let livePts=[],liveTimer=null;
  const commitLiveSegment=endStroke=>{
   if(livePts.length<2)return;
   const c=mpState189.eraser?'#ffffff':mpState189.drawColor;
   const w=mpState189.eraser?Math.max(16,mpState189.drawSize*2):mpState189.drawSize;
   const seg={c,w,pts:livePts.slice()};
   mpState189.localStrokes.push(seg);
   mpState189.pendingStrokes.push(seg);
   if(mpState189.wsLive&&mpState189.ws?.readyState===1){
    try{mpState189.ws.send(JSON.stringify({type:'stroke_live',stroke:seg}));}catch{}
   }
   if(endStroke){
    livePts=[];
    flushPendingStrokes189();
   }else{
    const lx=livePts[livePts.length-2],ly=livePts[livePts.length-1];
    livePts=[lx,ly];
    flushPendingStrokes189();
   }
  };
  canvas.addEventListener('pointerdown',e=>{
   if(!isDrawer||mpState189.room?.status!=='playing')return;
   e.preventDefault();
   canvas.setPointerCapture?.(e.pointerId);
   mpState189.drawing=true;
   const [x,y]=getPt(e);
   livePts=[x,y];
   const ctx=canvas.getContext('2d');
   const c=mpState189.eraser?'#ffffff':mpState189.drawColor;
   const w=mpState189.eraser?Math.max(16,mpState189.drawSize*2):mpState189.drawSize;
   drawSmoothStroke189(ctx,{c,w,pts:[x,y]});
   if(liveTimer)clearInterval(liveTimer);
   liveTimer=setInterval(()=>{
    if(mpState189.drawing&&livePts.length>=6)commitLiveSegment(false);
   },460);
  });
  canvas.addEventListener('pointermove',e=>{
   if(!mpState189.drawing)return;
   e.preventDefault();
   const [x,y]=getPt(e);
   const lx=livePts[livePts.length-2],ly=livePts[livePts.length-1];
   if(Math.hypot(x-lx,y-ly)<3)return;
   livePts.push(x,y);
   const ctx=canvas.getContext('2d');
   const c=mpState189.eraser?'#ffffff':mpState189.drawColor;
   const w=mpState189.eraser?Math.max(16,mpState189.drawSize*2):mpState189.drawSize;
   drawSmoothStroke189(ctx,{c,w,pts:[lx,ly,x,y]});
   if(livePts.length>=160)commitLiveSegment(false);
  });
  const finishPointer=()=>{
   if(!mpState189.drawing)return;
   mpState189.drawing=false;
   if(liveTimer){clearInterval(liveTimer);liveTimer=null;}
   commitLiveSegment(true);
  };
  canvas.addEventListener('pointerup',finishPointer);
  canvas.addEventListener('pointercancel',finishPointer);
 }

 // ---------------------------------------------------------------------------
 // 1:1 Un-Squished Real sdvx.in Chart Renderer for 看谱面猜歌 (chartle_race)
 // ---------------------------------------------------------------------------
 function loadImg190(url){
  return new Promise(resolve=>{
   if(!url){resolve(null);return;}
   const img=new Image();
   img.crossOrigin='anonymous';
   img.decoding='async';
   img.onload=()=>resolve(img.naturalWidth>0?img:null);
   img.onerror=()=>resolve(null);
   img.src=url;
  });
 }
 async function loadChartleSheet190(chartUrl,fb){
  const key=chartUrl||(fb?`${fb.folder}/${fb.sid}/${fb.diff}`:'');
  if(!key)return null;
  if(mpState189.chartImgCache.has(key))return mpState189.chartImgCache.get(key);
  let img=chartUrl?await loadImg190(chartUrl):null;
  if(!img&&fb?.folder&&fb?.sid&&fb?.diff){
   const [bg,obj,bar]=await Promise.all([
    loadImg190(`/api/chart-layer/${fb.folder}/bg/${fb.sid}bg.webp`),
    loadImg190(`/api/chart-layer/${fb.folder}/obj/data${fb.sid}${fb.diff}.webp`),
    loadImg190(`/api/chart-layer/${fb.folder}/bg/${fb.sid}bar.webp`)
   ]);
   if(bg||obj){
    const w=Math.max(bg?.naturalWidth||0,obj?.naturalWidth||0,bar?.naturalWidth||0);
    const h=Math.max(bg?.naturalHeight||0,obj?.naturalHeight||0,bar?.naturalHeight||0);
    if(w>0&&h>0){
     const comp=document.createElement('canvas');comp.width=w;comp.height=h;
     const cctx=comp.getContext('2d');
     if(bg)cctx.drawImage(bg,0,0);
     if(obj)cctx.drawImage(obj,0,0);
     if(bar)cctx.drawImage(bar,0,0);
     img=comp;
    }
   }
  }
  if(img){
   if(mpState189.chartImgCache.size>=12)mpState189.chartImgCache.clear();
   mpState189.chartImgCache.set(key,img);
  }
  return img;
 }
 async function renderChartleCrops190(canvas,round){
  if(!canvas||!round)return;
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  const crops=Array.isArray(round.visibleCrops)&&round.visibleCrops.length?round.visibleCrops:[];
  canvas.width=420;canvas.height=130;
  canvas.style.width='100%';canvas.style.maxWidth='420px';canvas.style.height='auto';
  ctx.fillStyle='#0b1020';ctx.fillRect(0,0,420,130);
  ctx.fillStyle='#94a3b8';ctx.font='bold 13px sans-serif';ctx.textAlign='center';
  ctx.fillText('正在加载 sdvx.in 1:1 实谱切片…',210,70);
  const img=await loadChartleSheet190(round.chartUrl,round.chartFallback);
  if(!canvas.isConnected)return;
  if(!img||!crops.length){
   ctx.fillStyle='#0f172a';ctx.fillRect(0,0,420,130);
   ctx.fillStyle='#cbd5e1';ctx.font='bold 13px sans-serif';ctx.textAlign='center';
   ctx.fillText('谱面切片暂不可用，请结合下方线索抢答！',210,70);
   return;
  }
  const dpr=Math.min(2,window.devicePixelRatio||1);
  const pad=8,gap=8;
  const isNarrow=window.innerWidth<=480;
  const singleW=crops.length>=3?(isNarrow?106:134):(crops.length===2?(isNarrow?144:162):(isNarrow?190:200));
  const drawHList=crops.map(c=>{
   const sw=Math.max(40,Number(c[2])||150),sh=Math.max(80,Number(c[3])||380);
   return Math.max(180,Math.round(singleW*(sh/sw)));
  });
  const targetH=Math.max(...drawHList);
  const totalW=singleW*crops.length+pad*2+gap*(crops.length-1);
  const totalH=targetH+pad*2;
  canvas.width=Math.round(totalW*dpr);
  canvas.height=Math.round(totalH*dpr);
  canvas.style.width=totalW+'px';
  canvas.style.maxWidth='100%';
  canvas.style.height='auto';
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.imageSmoothingEnabled=true;
  ctx.imageSmoothingQuality='high';
  ctx.fillStyle='#0b1020';
  ctx.fillRect(0,0,totalW,totalH);
  let dx=pad;
  crops.forEach((c,i)=>{
   const [sx,sy,sw,sh]=c;
   const dh=drawHList[i];
   const dy=pad+(targetH-dh);
   ctx.drawImage(img,sx,sy,sw,sh,dx,dy,singleW,dh);
   ctx.strokeStyle='rgba(56,189,248,0.45)';
   ctx.lineWidth=1.5;
   ctx.strokeRect(dx+0.5,dy+0.5,singleW-1,dh-1);
   dx+=singleW+gap;
  });
  const scroller=canvas.closest('.mp189-chartle-scroll190');
  const frame=canvas.closest('.chartle-scroll-frame194');
  const guideBar=frame?.parentElement?.querySelector('.chartle-scroll-guidebar194')||null;
  const measureLabel=crops.length>=2?`${crops.length} 段实谱（每段 2 小节）`:'2 小节';
  if(frame&&typeof window.DeepChuniArcade151?.attachChartleScrollGuide194==='function'){
   window.DeepChuniArcade151.attachChartleScrollGuide194(frame,guideBar,{measureLabel,resetToBottom:true});
  }else if(scroller&&scroller.scrollHeight>scroller.clientHeight){
   requestAnimationFrame(()=>{scroller.scrollTop=scroller.scrollHeight;});
  }
 }

 // ---------------------------------------------------------------------------
 // Song Autocomplete Helper
 // ---------------------------------------------------------------------------
 function mpFindAutocomplete189(q){
  const s=String(q||'').trim();
  if(s.length<1)return [];
  const pool=Array.isArray(rows)&&rows.length?rows:[];
  const bySong=new Map();
  for(const r of pool){
   if(!r||r.level_index<2||r.level_index>4)continue;
   const prev=bySong.get(r.id);
   if(!prev||(r.level_index>prev.level_index))bySong.set(r.id,r);
  }
  const unique=[...bySong.values()];
  if(typeof rankMusicSearch104==='function'){
   return rankMusicSearch104(unique,s,{limit:7,tieBreak:(a,b)=>(b.constant||0)-(a.constant||0)||a.id-b.id})
    .map(r=>({id:r.id,title:r.title,artist:r.artist||''}));
  }
  return unique.filter(r=>typeof searchMatch==='function'?searchMatch(r,s):String(r.title||'').toLowerCase().includes(s.toLowerCase()))
   .slice(0,7).map(r=>({id:r.id,title:r.title,artist:r.artist||''}));
 }

 // ---------------------------------------------------------------------------
 // Visibility-Aware Polling & Countdown Ticker
 // ---------------------------------------------------------------------------
 async function mpPollOnce192(){
  if(!mpState189.room||!mpState189.self||!mpState189.hostEl?.isConnected)return;
  if(document.hidden){
   mpState189.pollTimer=null;
   return;
  }
  const r=mpState189.room;
  const baseInterval=r.status==='playing'?(r.mode==='draw'?1300:1800):r.status==='picking'||r.status==='reveal'?1400:2500;
  // When Hibernating WebSocket is live, stretch HTTP fallback heartbeat to 10s (slashing D1 polling reads by >85%)
  const interval=mpState189.wsLive?(r.status==='playing'||r.status==='reveal'?8000:14000):baseInterval;
  try{
   const url=`/api/mp/rooms/${encodeURIComponent(r.code)}?since=${r.rev||0}&pid=${encodeURIComponent(mpState189.self.id)}&ptok=${encodeURIComponent(mpState189.self.token)}`;
   const data=await mpApi189(url);
   if(Number.isFinite(data.serverNow))mpState189.serverOffset=data.serverNow-Date.now();
   if(!data.unchanged&&data.room){
    mpState189.room=data.room;
    updateRoomView189();
   }
  }catch(err){
   if(err.kicked||err.status===403&&/移出/.test(err.message||'')){
    mpExitToLobby192('你已被房主移出该房间');
    return;
   }
   if(err.status===404||/不存在|已过期|404/.test(err.message||'')){
    mpExitToLobby192('房间已解散或超时');
    return;
   }
  }
  if(mpState189.room&&!document.hidden)mpState189.pollTimer=setTimeout(mpPollOnce192,interval);
 }

 function startRoomLoops189(){
  stopMpTimers189();
  mpConnectRoomWs199();
  mpState189.pollTimer=setTimeout(mpPollOnce192,1300);
  mpState189.tickTimer=setInterval(updateCountdownBadge189,500);
 }

 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
   mpCloseRoomWs199();
   if(mpState189.pollTimer){clearTimeout(mpState189.pollTimer);mpState189.pollTimer=null;}
   return;
  }
  if(mpState189.room&&mpState189.hostEl?.isConnected){
   mpConnectRoomWs199();
   if(mpState189.pollTimer){clearTimeout(mpState189.pollTimer);mpState189.pollTimer=null;}
   mpPollOnce192();
  }else if(mpState189.hostEl?.isConnected&&mpState189.hostEl.querySelector('#mp189RoomList')){
   refreshPublicRooms189();
  }
 });

 function updateCountdownBadge189(){
  const el=mpState189.hostEl?.querySelector('#mp189TimerPill');
  const r=mpState189.room;
  if(!el||!r)return;
  const now=Date.now()+mpState189.serverOffset;
  let deadline=null,prefix='⏱ ';
  if(r.status==='picking'&&r.round?.pickEndsAt){deadline=r.round.pickEndsAt;prefix='选曲 ';}
  else if(r.status==='playing'){
   const playEnd=r.round?.playEndsAt||r.round?.endsAt||r.round?.stageEndsAt||null;
   if(r.round?.sprintEndsAt){deadline=playEnd?Math.min(playEnd,r.round.sprintEndsAt):r.round.sprintEndsAt;prefix='冲刺 ';}
   else if(playEnd){deadline=playEnd;prefix=r.round?.stageEndsAt&&!r.round?.playEndsAt?'线索 ':'⏱ ';}
  }else if(r.status==='reveal'&&r.round?.revealEndsAt){deadline=r.round.revealEndsAt;prefix='下轮 ';}
  if(!deadline){el.hidden=true;return;}
  const sec=Math.max(0,Math.ceil((deadline-now)/1000));
  el.hidden=false;
  el.textContent=prefix+sec+'s';
  el.classList.toggle('is-urgent',sec<=10);
 }

 // ---------------------------------------------------------------------------
 // Render Lobby
 // ---------------------------------------------------------------------------
 async function refreshPublicRooms189(){
  if(document.hidden)return;
  try{
   const data=await mpApi189('/api/mp/rooms');
   mpState189.publicRooms=Array.isArray(data.rooms)?data.rooms:[];
   const listEl=mpState189.hostEl?.querySelector('#mp189RoomList');
   if(listEl)renderPublicRoomList189(listEl);
  }catch{}
 }

 function renderPublicRoomList189(listEl){
  const list=mpState189.publicRooms;
  if(!list.length){
   listEl.innerHTML='<p class="note" style="margin:6px 0">当前大厅暂无公开房间，左侧创建一间并复制链接喊群友进来玩吧！</p>';
   return;
  }
  listEl.innerHTML=list.map(rm=>{
   const mm=mpModeMeta189(rm.mode);
   const stTxt=rm.status==='lobby'?'等待开始':rm.status==='finished'?'已结算':`进行中 (${rm.roundIdx}/${rm.rounds})`;
   return `<div class="mp189-room-item">
    <div class="mp189-room-meta">
     <b><span class="mp189-code-pill">${esc(rm.code)}</span>${esc(rm.name||mm.name)}</b>
     <small>${esc(mm.name)} · 房主 ${esc(rm.hostName)} · ${rm.playerCount}/${rm.maxPlayers} 人 · ${stTxt}</small>
    </div>
    <button type="button" class="btn small gold" data-mp-join-code="${esc(rm.code)}">加入</button>
   </div>`;
  }).join('');
  listEl.querySelectorAll('[data-mp-join-code]').forEach(btn=>{
   btn.onclick=()=>joinRoom189(btn.dataset.mpJoinCode);
  });
 }

 async function mpResolveFinalNick193(){
  const inp=mpState189.hostEl?.querySelector('#mp189NickInput');
  let nick=(inp?.value||mpEffectiveNick192()).trim();
  if((!nick||/^角色 #\d+/.test(nick)||nick.endsWith('【匿名】'))&&typeof ensureAvatarCatalogue==='function'){
   try{await ensureAvatarCatalogue();}catch{}
   nick=mpEffectiveNick192();
   if(inp&&nick)inp.value=nick;
  }
  return nick.slice(0,36);
 }

 async function createRoom189(){
  if(mpState189.busy)return;
  const nick=await mpResolveFinalNick193();
  if(!nick){toast('请先填写你的昵称');return;}
  mpSetCustomNick192(nick);
  const customName=(mpState189.hostEl?.querySelector('#mp189RoomNameInput')?.value||'').trim().slice(0,24);
  mpState189.draft.roomName=customName;
  mpState189.busy=true;
  try{
   const d=mpState189.draft;
   const data=await mpApi189('/api/mp/rooms',{
    method:'POST',
    body:{
     nickname:nick,
     avatar:mpEffectiveAvatar192(),
     mode:d.mode,
     pool:d.pool,
     rounds:d.rounds,
     turnSec:d.turnSec,
     clueSec:d.clueSec,
     sprintSec:d.sprintSec,
     revealSec:d.revealSec,
     isPublic:d.isPublic,
     roomName:customName
    }
   });
   mpSaveIdentity189(data.self);
   mpState189.room=data.room;
   if(Number.isFinite(data.serverNow))mpState189.serverOffset=data.serverNow-Date.now();
   syncUrlRoomParam189(data.room.code);
   renderRoomShell189();
   startRoomLoops189();
  }catch(err){
   toast(err.message||'创建房间失败');
  }finally{mpState189.busy=false;}
 }

 async function joinRoom189(rawCode){
  if(mpState189.busy)return;
  const code=String(rawCode||'').trim().toUpperCase();
  if(!/^[A-Z0-9]{4,8}$/.test(code)){toast('请输入正确的 6 位房间码');return;}
  const nick=await mpResolveFinalNick193();
  if(!nick){toast('请先填写你的昵称');return;}
  mpSetCustomNick192(nick);
  const saved=mpSavedIdentity189();
  mpState189.busy=true;
  try{
   const data=await mpApi189('/api/mp/rooms/'+encodeURIComponent(code)+'/join',{
    method:'POST',
    body:{nickname:nick,avatar:mpEffectiveAvatar192(),playerId:saved?.id||'',token:saved?.token||''}
   });
   mpSaveIdentity189(data.self);
   mpState189.room=data.room;
   if(Number.isFinite(data.serverNow))mpState189.serverOffset=data.serverNow-Date.now();
   syncUrlRoomParam189(data.room.code);
   renderRoomShell189();
   startRoomLoops189();
  }catch(err){
   toast(err.message||'加入房间失败');
  }finally{mpState189.busy=false;}
 }

 function renderLobbyView189(prefillCode=''){
  stopMpTimers189();
  setInRoomClass190(false);
  const host=mpState189.hostEl;
  if(!host)return;
  const d=mpState189.draft;
  const nick=mpEffectiveNick192();
  const curAva=mpEffectiveAvatar192();
  const hasCustom=Boolean(mpCustomNick192()||mpCustomAvatar192());

  host.innerHTML=`<div class="mp189-shell">
   <div class="mp189-exp-notice191" role="note">
    <b>实验功能</b><span>多人联机房间处于实验测试阶段，可能存在延迟、偶发断连或其他不稳定问题，欢迎通过许愿箱反馈。</span>
   </div>
   ${prefillCode?`<div class="mp189-card mp189-prompt-bar"><div><b>收到房间邀请：<span class="mp189-code-pill">${esc(prefillCode)}</span></b><br><small>确认下方头像和昵称后，点击「立即进房」即可加入</small></div><button type="button" class="btn gold small" id="mp189InviteJoinBtn">立即进房</button></div>`:''}
   <div class="mp189-card mp189-banner">
    <div class="mp189-identity">
     <div class="mp189-ava-preview192"><img id="mp189MyAvaPreview" src="${esc(mpAvatarImgSrc192(curAva))}" alt=""></div>
     <input class="mp189-input" id="mp189NickInput" maxlength="36" value="${esc(nick)}" placeholder="玩家昵称" aria-label="玩家昵称" style="width:180px;flex:1 1 150px">
     <div class="mp189-ava-actions192">
      <button type="button" class="btn small" id="mp189PickAvatarLibBtn" title="使用站内角色库头像">角色库</button>
      <button type="button" class="btn small" id="mp189UploadAvaBtn" title="上传本地图片作为房间头像">上传头像</button>
      <input type="file" id="mp189UploadAvaInput" accept="image/png,image/jpeg,image/webp" hidden>
      <button type="button" class="btn small" id="mp189ResetIdentBtn" title="恢复为与排行榜一致的默认昵称与头像" ${hasCustom?'':'hidden'}>↻ 默认</button>
     </div>
    </div>
    <form class="mp189-join-inline" id="mp189JoinForm">
     <input class="mp189-input mp189-code-input" id="mp189JoinCodeInput" maxlength="8" value="${esc(prefillCode)}" placeholder="房间码" aria-label="房间码">
     <button type="submit" class="btn gold small">凭码加入</button>
    </form>
   </div>
   <div class="mp189-lobby-grid">
    <div class="mp189-card">
     <div class="mp189-sec-head">
      <h3>创建联机房间</h3>
      <small>实验功能 · 可能不稳定</small>
     </div>
     <div class="mp189-mode-grid" id="mp189ModeGrid">
      ${MP_MODES189.map(m=>`<button type="button" class="mp189-mode-tile ${d.mode===m.id?'is-active':''}" data-mp-mode="${m.id}"><b>${esc(m.name)}</b><span>${esc(m.desc)}</span></button>`).join('')}
     </div>
     <div class="mp189-create-meta">
      <label class="mp189-rname-field">房间名称
       <input class="mp189-input" id="mp189RoomNameInput" maxlength="24" value="${esc(d.roomName)}" aria-label="房间名称">
      </label>
      <label>题库范围
       <select id="mp189PoolSel">${MP_POOLS189.map(([id,lbl])=>`<option value="${id}" ${d.pool===id?'selected':''}>${esc(lbl)}</option>`).join('')}</select>
      </label>
      <label>轮数 (1–20)
       <input type="number" class="mp189-input" id="mp189RoundsSel" min="1" max="20" step="1" value="${d.rounds}" aria-label="总轮数">
      </label>
      <label>单轮时长
       <select id="mp189SecSel">${[30,45,60,75,90,120,150].map(n=>`<option value="${n}" ${d.turnSec===n?'selected':''}>${n} 秒</option>`).join('')}</select>
      </label>
     </div>
     <div class="mp189-pace-box194">
      <div class="mp189-pace-head194">
       <span>⏱ 节奏与线索速度</span>
       <div class="mp189-pace-presets194" role="group" aria-label="节奏预设">
        ${MP_PACE_PRESETS194.map(p=>`<button type="button" class="mp189-pace-pill194 ${mpMatchPacePreset194(d)===p.id?'is-active':''}" data-mp-draft-pace="${p.id}">${p.label}</button>`).join('')}
       </div>
      </div>
      <div class="mp189-pace-inputs194">
       <label>线索间隔 (秒)
        <input type="number" class="mp189-input" id="mp189ClueSecInp" min="4" max="30" step="1" value="${d.clueSec}" aria-label="线索揭露间隔秒数">
       </label>
       <label>首杀冲刺 (秒)
        <input type="number" class="mp189-input" id="mp189SprintSecInp" min="5" max="30" step="1" value="${d.sprintSec}" aria-label="首杀冲刺秒数">
       </label>
       <label>揭晓停留 (秒)
        <input type="number" class="mp189-input" id="mp189RevealSecInp" min="3" max="15" step="1" value="${d.revealSec}" aria-label="揭晓停留秒数">
       </label>
      </div>
     </div>
     <div class="mp189-pub-bar192">
      <label class="mp189-check-pill192">
       <input type="checkbox" id="mp189PublicChk" ${d.isPublic?'checked':''}>
       <span id="mp189PublicChkLbl">${d.isPublic?'公开房间（大厅可见，取消勾选则为私密）':'私密房间（仅凭房间号或分享链接进入）'}</span>
      </label>
     </div>
     <button type="button" class="btn gold" id="mp189CreateBtn" style="width:100%">立即创建房间</button>
    </div>
    <div class="mp189-card">
     <div class="mp189-sec-head">
      <h3>公开房间大厅</h3>
      <button type="button" class="btn small" id="mp189RefreshLobbyBtn">刷新</button>
     </div>
     <div class="mp189-room-list" id="mp189RoomList"><p class="note">正在读取公开房间…</p></div>
    </div>
   </div>
  </div>`;

  const syncResetBtn=()=>{
   const b=host.querySelector('#mp189ResetIdentBtn');
   if(b)b.hidden=!(mpCustomNick192()||mpCustomAvatar192());
  };
  host.querySelector('#mp189NickInput').onchange=e=>{
   mpSetCustomNick192(e.target.value);
   syncResetBtn();
  };
  host.querySelector('#mp189PickAvatarLibBtn').onclick=()=>{
   if(typeof openAvatarLibrary==='function'){
    openAvatarLibrary('mp192',{
     selected:mpAvatarIdFromUrl192(mpEffectiveAvatar192()),
     onChoose:id=>{
      const url='/theme/'+encodeURIComponent(id);
      mpSetCustomAvatar192(url);
      const img=host.querySelector('#mp189MyAvaPreview');
      if(img)img.src=mpAvatarImgSrc192(url);
      syncResetBtn();
      toast('已切换为角色库头像');
     }
    });
   }else{
    toast('角色库模块尚未就绪，请稍后再试');
   }
  };
  const fileInp=host.querySelector('#mp189UploadAvaInput');
  host.querySelector('#mp189UploadAvaBtn').onclick=()=>fileInp.click();
  fileInp.onchange=async e=>{
   const f=e.target.files?.[0];
   fileInp.value='';
   if(!f)return;
   try{
    const dataUrl=await mpCompressUploadAvatar192(f);
    mpSetCustomAvatar192(dataUrl);
    const img=host.querySelector('#mp189MyAvaPreview');
    if(img)img.src=dataUrl;
    syncResetBtn();
    toast('自定义头像已设置');
   }catch(err){toast(err.message||'头像上传失败');}
  };
  host.querySelector('#mp189ResetIdentBtn').onclick=()=>{
   mpSetCustomNick192('');
   mpSetCustomAvatar192('');
   const inp=host.querySelector('#mp189NickInput');
   if(inp)inp.value=mpEffectiveNick192();
   const img=host.querySelector('#mp189MyAvaPreview');
   if(img)img.src=mpAvatarImgSrc192(mpEffectiveAvatar192());
   syncResetBtn();
   toast('已同步为排行榜默认昵称与头像');
  };

  host.querySelectorAll('[data-mp-mode]').forEach(btn=>{
   btn.onclick=()=>{
    mpState189.draft.mode=btn.dataset.mpMode;
    host.querySelectorAll('[data-mp-mode]').forEach(b=>b.classList.toggle('is-active',b.dataset.mpMode===mpState189.draft.mode));
   };
  });
  host.querySelector('#mp189PoolSel').onchange=e=>{mpState189.draft.pool=e.target.value;};
  const syncDraftPacePills=()=>{
   const curId=mpMatchPacePreset194(mpState189.draft);
   host.querySelectorAll('[data-mp-draft-pace]').forEach(b=>b.classList.toggle('is-active',b.dataset.mpDraftPace===curId));
  };
  host.querySelector('#mp189RoundsSel').onchange=e=>{
   const v=Math.max(1,Math.min(20,Math.round(Number(e.target.value)||6)));
   mpState189.draft.rounds=v;e.target.value=String(v);
  };
  host.querySelector('#mp189SecSel').onchange=e=>{mpState189.draft.turnSec=Number(e.target.value)||75;};
  host.querySelector('#mp189ClueSecInp').onchange=e=>{
   const v=Math.max(4,Math.min(30,Math.round(Number(e.target.value)||12)));
   mpState189.draft.clueSec=v;e.target.value=String(v);syncDraftPacePills();
  };
  host.querySelector('#mp189SprintSecInp').onchange=e=>{
   const v=Math.max(5,Math.min(30,Math.round(Number(e.target.value)||12)));
   mpState189.draft.sprintSec=v;e.target.value=String(v);syncDraftPacePills();
  };
  host.querySelector('#mp189RevealSecInp').onchange=e=>{
   const v=Math.max(3,Math.min(15,Math.round(Number(e.target.value)||8)));
   mpState189.draft.revealSec=v;e.target.value=String(v);syncDraftPacePills();
  };
  host.querySelectorAll('[data-mp-draft-pace]').forEach(btn=>{
   btn.onclick=()=>{
    const p=MP_PACE_PRESETS194.find(x=>x.id===btn.dataset.mpDraftPace);
    if(!p)return;
    mpState189.draft.clueSec=p.clueSec;
    mpState189.draft.sprintSec=p.sprintSec;
    mpState189.draft.revealSec=p.revealSec;
    mpState189.draft.turnSec=p.turnSec;
    host.querySelector('#mp189ClueSecInp').value=String(p.clueSec);
    host.querySelector('#mp189SprintSecInp').value=String(p.sprintSec);
    host.querySelector('#mp189RevealSecInp').value=String(p.revealSec);
    host.querySelector('#mp189SecSel').value=String(p.turnSec);
    syncDraftPacePills();
   };
  });
  host.querySelector('#mp189PublicChk').onchange=e=>{
   mpState189.draft.isPublic=Boolean(e.target.checked);
   const lbl=host.querySelector('#mp189PublicChkLbl');
   if(lbl)lbl.textContent=mpState189.draft.isPublic?'公开房间（大厅可见，取消勾选则为私密）':'私密房间（仅凭房间号或分享链接进入）';
  };
  host.querySelector('#mp189CreateBtn').onclick=createRoom189;
  host.querySelector('#mp189RefreshLobbyBtn').onclick=refreshPublicRooms189;
  host.querySelector('#mp189JoinForm').onsubmit=e=>{
   e.preventDefault();
   joinRoom189(host.querySelector('#mp189JoinCodeInput').value);
  };
  host.querySelector('#mp189InviteJoinBtn')?.addEventListener('click',()=>joinRoom189(prefillCode));
  refreshPublicRooms189();
  mpState189.lobbyTimer=setInterval(refreshPublicRooms189,12000);
 }

 // ---------------------------------------------------------------------------
 // Host Actions: Toggle Public/Private Anytime, Kick, Transfer, Leave Handoff Modal
 // ---------------------------------------------------------------------------
 async function mpPushConfig192(patch){
  const r=mpState189.room,me=mpState189.self;
  if(!r||!me)return;
  try{
   const res=await mpApi189('/api/mp/rooms/'+encodeURIComponent(r.code)+'/config',{
    method:'POST',
    body:{pid:me.id,ptok:me.token,...patch}
   });
   if(res.room){
    mpState189.room=res.room;
    if(Number.isFinite(res.serverNow))mpState189.serverOffset=res.serverNow-Date.now();
    updateRoomView189();
   }
  }catch(err){
   toast(err.message||'修改失败');
   updateRoomView189();
  }
 }

 async function mpKickPlayer192(targetPid,targetName){
  const r=mpState189.room,me=mpState189.self;
  if(!r||!me)return;
  try{
   const res=await mpApi189('/api/mp/rooms/'+encodeURIComponent(r.code)+'/kick',{
    method:'POST',
    body:{pid:me.id,ptok:me.token,targetPid}
   });
   if(res.room){
    mpState189.room=res.room;
    if(Number.isFinite(res.serverNow))mpState189.serverOffset=res.serverNow-Date.now();
    updateRoomView189();
    toast('已将 '+targetName+' 移出房间');
   }
  }catch(err){toast(err.message||'踢出失败');}
 }

 async function mpTransferHost192(targetPid,targetName){
  const r=mpState189.room,me=mpState189.self;
  if(!r||!me)return;
  try{
   const res=await mpApi189('/api/mp/rooms/'+encodeURIComponent(r.code)+'/transfer',{
    method:'POST',
    body:{pid:me.id,ptok:me.token,targetPid}
   });
   if(res.room){
    mpState189.room=res.room;
    if(Number.isFinite(res.serverNow))mpState189.serverOffset=res.serverNow-Date.now();
    updateRoomView189();
    toast('已将房主交接给 '+targetName);
   }
  }catch(err){toast(err.message||'交接房主失败');}
 }

 function mpPerformLeave192(nextHostId=''){
  const code=mpState189.room?.code,self=mpState189.self;
  mpExitToLobby192('');
  if(code&&self){
   mpApi189('/api/mp/rooms/'+encodeURIComponent(code)+'/leave',{
    method:'POST',
    body:{pid:self.id,ptok:self.token,...(nextHostId?{nextHostId}:{})}
   }).catch(()=>{});
  }
 }

 function mpOpenHostLeaveDialog192(){
  const r=mpState189.room,me=mpState189.self;
  if(!r||!me)return;
  const others=(r.players||[]).filter(p=>p.id!==me.id);
  if(!others.length){mpPerformLeave192();return;}
  let dlg=document.getElementById('mp189HostLeaveDialog');
  if(!dlg){
   dlg=document.createElement('dialog');
   dlg.id='mp189HostLeaveDialog';
   dlg.className='mp189-dialog192';
   document.body.appendChild(dlg);
  }
  const preferred=others.find(p=>!p.offline)||others[0];
  dlg.innerHTML=`
   <h3 style="margin:0 0 4px;font-size:15px;font-weight:900">退出房间前请交接房主</h3>
   <p class="note" style="margin:0;font-size:12px">你是当前房主，请选择一位玩家接管房主权限后再退出（或直接随机交接）：</p>
   <div class="mp189-handoff-list192">
    ${others.map(p=>`<label class="mp189-handoff-opt192">
     <input type="radio" name="mp192NextHost" value="${esc(p.id)}" ${p.id===preferred.id?'checked':''}>
     <img class="mp189-player-ava" src="${esc(mpAvatarImgSrc192(p.avatar))}" alt="">
     <span style="flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(p.name)}</span>
     ${p.offline?'<span class="mp189-offline-tag192">离线</span>':''}
     <small style="color:var(--ds-accent,#4f46e5);font-weight:900">${p.score||0} 分</small>
    </label>`).join('')}
   </div>
   <div class="mp189-handoff-actions192">
    <button type="button" class="btn small" id="mp192LeaveCancelBtn">取消</button>
    <button type="button" class="btn small" id="mp192LeaveRandomBtn">随机交接退出</button>
    <button type="button" class="btn gold small" id="mp192LeaveTransferBtn">交接并退出</button>
   </div>`;
  dlg.querySelector('#mp192LeaveCancelBtn').onclick=()=>dlg.close();
  dlg.querySelector('#mp192LeaveRandomBtn').onclick=()=>{dlg.close();mpPerformLeave192('');};
  dlg.querySelector('#mp192LeaveTransferBtn').onclick=()=>{
   const sel=dlg.querySelector('input[name="mp192NextHost"]:checked')?.value||preferred.id;
   dlg.close();
   mpPerformLeave192(sel);
  };
  if(typeof DialogStack!=='undefined')DialogStack.open(dlg);else if(!dlg.open)dlg.showModal();
 }

 function mpOpenHostPaceDialog194(){
  const r=mpState189.room,me=mpState189.self;
  if(!r||!me||r.hostId!==me.id)return;
  let dlg=document.getElementById('mp189PaceDialog194');
  if(!dlg){
   dlg=document.createElement('dialog');
   dlg.id='mp189PaceDialog194';
   dlg.className='mp189-dialog192';
   document.body.appendChild(dlg);
  }
  const inMatch=r.status!=='lobby'&&r.status!=='finished';
  const curNo=inMatch?Math.max(1,Number(r.round?.no||(Number(r.roundIdx||0)+1))):1;
  const curClue=mpRoomClueSec194(r);
  const curSprint=mpRoomSprintSec194(r);
  const curReveal=mpRoomRevealSec194(r);
  const curTurn=Math.max(15,Math.min(180,Math.round(Number(r.turnSec)||75)));
  const curRounds=Math.max(curNo,Math.min(20,Math.round(Number(r.rounds)||6)));
  dlg.innerHTML=`
   <h3 style="margin:0 0 4px;font-size:15px;font-weight:900">⏱ 调整房间节奏与轮次</h3>
   <p class="note" style="margin:0 0 10px;font-size:12px">${inMatch?`当前第 ${curNo}/${curRounds} 轮，修改后立即对当前与后续回合生效。`:'自定义总轮次、线索揭露速度、首杀冲刺与揭晓停留时长。'}</p>
   <div class="mp189-pace-presets194" style="margin-bottom:10px" role="group" aria-label="一键节奏预设">
    ${MP_PACE_PRESETS194.map(p=>`<button type="button" class="mp189-pace-pill194 ${mpMatchPacePreset194(r)===p.id?'is-active':''}" data-mp-dlg-pace="${p.id}">${p.label}（线索${p.clueSec}s）</button>`).join('')}
   </div>
   <div class="mp189-pace-dlg-grid194">
    <label>总轮次 (${curNo}–20 轮)
     <input type="number" class="mp189-input" id="mp194DlgRounds" min="${curNo}" max="20" step="1" value="${curRounds}">
    </label>
    <label>线索揭露间隔 (4–30 秒)
     <input type="number" class="mp189-input" id="mp194DlgClue" min="4" max="30" step="1" value="${curClue}">
    </label>
    <label>首杀冲刺时长 (5–30 秒)
     <input type="number" class="mp189-input" id="mp194DlgSprint" min="5" max="30" step="1" value="${curSprint}">
    </label>
    <label>揭晓停留时长 (3–15 秒)
     <input type="number" class="mp189-input" id="mp194DlgReveal" min="3" max="15" step="1" value="${curReveal}">
    </label>
    <label style="grid-column:1 / -1">作画 / 开字母单轮时长 (15–180 秒)
     <input type="number" class="mp189-input" id="mp194DlgTurn" min="15" max="180" step="5" value="${curTurn}">
    </label>
   </div>
   <div class="mp189-handoff-actions192" style="margin-top:12px">
    <button type="button" class="btn small" id="mp194DlgCancel">取消</button>
    <button type="button" class="btn gold small" id="mp194DlgApply">应用节奏</button>
   </div>`;
  const syncDlgPills=()=>{
   const c=Number(dlg.querySelector('#mp194DlgClue').value)||12;
   const s=Number(dlg.querySelector('#mp194DlgSprint').value)||12;
   const v=Number(dlg.querySelector('#mp194DlgReveal').value)||8;
   const pid=mpMatchPacePreset194({clueSec:c,sprintSec:s,revealSec:v});
   dlg.querySelectorAll('[data-mp-dlg-pace]').forEach(b=>b.classList.toggle('is-active',b.dataset.mpDlgPace===pid));
  };
  dlg.querySelectorAll('[data-mp-dlg-pace]').forEach(btn=>{
   btn.onclick=()=>{
    const p=MP_PACE_PRESETS194.find(x=>x.id===btn.dataset.mpDlgPace);
    if(!p)return;
    dlg.querySelector('#mp194DlgClue').value=String(p.clueSec);
    dlg.querySelector('#mp194DlgSprint').value=String(p.sprintSec);
    dlg.querySelector('#mp194DlgReveal').value=String(p.revealSec);
    dlg.querySelector('#mp194DlgTurn').value=String(p.turnSec);
    syncDlgPills();
   };
  });
  ['#mp194DlgClue','#mp194DlgSprint','#mp194DlgReveal'].forEach(sel=>{
   dlg.querySelector(sel).oninput=syncDlgPills;
  });
  dlg.querySelector('#mp194DlgCancel').onclick=()=>dlg.close();
  dlg.querySelector('#mp194DlgApply').onclick=async()=>{
   const rounds=Math.max(curNo,Math.min(20,Math.round(Number(dlg.querySelector('#mp194DlgRounds').value)||curRounds)));
   const clueSec=Math.max(4,Math.min(30,Math.round(Number(dlg.querySelector('#mp194DlgClue').value)||curClue)));
   const sprintSec=Math.max(5,Math.min(30,Math.round(Number(dlg.querySelector('#mp194DlgSprint').value)||curSprint)));
   const revealSec=Math.max(3,Math.min(15,Math.round(Number(dlg.querySelector('#mp194DlgReveal').value)||curReveal)));
   const turnSec=Math.max(15,Math.min(180,Math.round(Number(dlg.querySelector('#mp194DlgTurn').value)||curTurn)));
   dlg.close();
   await mpPushConfig192({rounds,clueSec,sprintSec,revealSec,turnSec});
   toast(`已更新节奏：${rounds} 轮 · 线索 ${clueSec}s · 冲刺 ${sprintSec}s`);
  };
  if(typeof DialogStack!=='undefined')DialogStack.open(dlg);else if(!dlg.open)dlg.showModal();
 }

 // ---------------------------------------------------------------------------
 // Active Room Shell
 // ---------------------------------------------------------------------------
 function renderRoomShell189(){
  const host=mpState189.hostEl,r=mpState189.room;
  if(!host||!r)return;
  setInRoomClass190(true);
  mpState189.renderedStageSig='';
  mpState189.renderedGuessSig='';
  mpState189.renderedVisSig='';
  mpState189.renderedChatLen=-1;
  mpState189.renderedPlayerSig='';
  mpState189.localStrokes=[];
  mpState189.pendingStrokes=[];

  host.innerHTML=`<div class="mp189-shell">
   <div class="mp189-card mp189-room-topbar">
    <div class="mp189-room-head-left">
     <span class="mp189-code-pill" id="mp189RoomCodePill">${esc(r.code)}</span>
     <b class="mp189-room-name190" id="mp189RoomNameHdr" title="${esc(r.name||'')}">${esc(r.name||'联机房间')}</b>
     <span id="mp189VisSlot"></span>
     <span class="mp199-ws-badge is-http" id="mp199WsBadge" title="连接通道状态">标准同步</span>
     <span class="mp189-exp-pill191" title="实验功能，可能存在不稳定或同步问题">实验</span>
     <span style="font-size:12px;font-weight:800;color:var(--ds-ink-2,#475569)" id="mp189RoomModeTitle"></span>
     <span class="mp189-timer-pill" id="mp189TimerPill" hidden></span>
    </div>
    <div class="mp189-room-actions190">
     <button type="button" class="btn small" id="mp189CopyLinkBtn">复制链接</button>
     <button type="button" class="btn small" id="mp189CopyCodeBtn">复制码</button>
     <button type="button" class="btn small" id="mp189PaceBtn194" hidden title="调整总轮次、线索揭露速度、冲刺与揭晓时长">⏱ 节奏/轮次</button>
     <button type="button" class="btn small" id="mp189SwitchModeBtn" hidden>结束/切玩法</button>
     <button type="button" class="btn small" id="mp189LeaveBtn">退出</button>
    </div>
   </div>
   <div class="mp189-room-grid">
    <div class="mp189-stage-col">
     <div class="mp189-card mp189-stage" id="mp189StageBox"></div>
     <div class="mp189-card mp189-guess-card190" id="mp189GuessCard" hidden>
      <div class="mp189-guess-head190">
       <span class="mp189-guess-title190" id="mp189GuessTitle">抢答提交区（支持曲名 / 别名 / 拼音）</span>
       <span class="mp189-guess-feedback190" id="mp189GuessFeedback"></span>
      </div>
      <form class="mp189-guess-form" id="mp189GuessForm" autocomplete="off">
       <div class="mp189-ac-list" id="mp189AcList" hidden></div>
       <input class="mp189-input" id="mp189GuessInput" maxlength="100" placeholder="输入曲名 / 中文别名抢答…">
       <button type="submit" class="btn gold small" id="mp189GuessSubmitBtn">抢答</button>
      </form>
     </div>
    </div>
    <div class="mp189-side" id="mp189SideWrap" data-mob-tab="${mpState189.mobSideTab}">
     <div class="mp189-mob-side-tabs" role="tablist">
      <button type="button" class="mp189-mob-tab ${mpState189.mobSideTab==='chat'?'is-active':''}" data-mp-mobtab="chat">聊天室</button>
      <button type="button" class="mp189-mob-tab ${mpState189.mobSideTab==='rank'?'is-active':''}" data-mp-mobtab="rank" id="mp189MobRankTab">排行</button>
     </div>
     <div class="mp189-card mp189-players-card190">
      <div class="mp189-sec-head" style="margin-bottom:6px">
       <h3>玩家排行</h3>
       <small id="mp189PlayerCountLbl"></small>
      </div>
      <div class="mp189-players" id="mp189PlayersBox"></div>
     </div>
     <div class="mp189-card mp189-chat-box mp189-chat-card190">
      <div class="mp189-sec-head" style="margin-bottom:4px">
       <h3>房间聊天室</h3>
       <small>仅聊天 · 抢答用独立框</small>
      </div>
      <div class="mp189-chat-feed" id="mp189ChatFeed"></div>
      <form class="mp189-guess-form" id="mp189ChatForm" autocomplete="off">
       <input class="mp189-input" id="mp189ChatInput" maxlength="100" placeholder="随便聊聊（自动防剧透）…">
       <button type="submit" class="btn small">发送</button>
      </form>
     </div>
    </div>
   </div>
  </div>`;

  host.querySelector('#mp189CopyLinkBtn').onclick=()=>{
   const u=new URL(location.href);
   u.searchParams.set('room',mpState189.room.code);
   mpCopyText189(u.href,'已复制邀请链接！好友点开即进');
  };
  host.querySelector('#mp189CopyCodeBtn').onclick=()=>mpCopyText189(mpState189.room.code,'已复制房间码：'+mpState189.room.code);
  host.querySelector('#mp189PaceBtn194').onclick=()=>mpOpenHostPaceDialog194();
  host.querySelector('#mp189SwitchModeBtn').onclick=()=>mpHostNext189('lobby');
  host.querySelector('#mp189LeaveBtn').onclick=()=>{
   const cur=mpState189.room,me=mpState189.self;
   if(cur&&me&&cur.hostId===me.id&&(cur.players||[]).length>1){
    mpOpenHostLeaveDialog192();
   }else{
    mpPerformLeave192('');
   }
  };
  host.querySelectorAll('[data-mp-mobtab]').forEach(btn=>{
   btn.onclick=()=>{
    mpState189.mobSideTab=btn.dataset.mpMobtab;
    host.querySelector('#mp189SideWrap').dataset.mobTab=mpState189.mobSideTab;
    host.querySelectorAll('[data-mp-mobtab]').forEach(b=>b.classList.toggle('is-active',b===btn));
   };
  });

  // Dedicated Guess Form
  const gInput=host.querySelector('#mp189GuessInput');
  const acBox=host.querySelector('#mp189AcList');
  const fbEl=host.querySelector('#mp189GuessFeedback');
  let pickedSongId=null;
  const submitGuess=async(textVal,sid=null)=>{
   const txt=String(textVal||'').trim();
   if(!txt||!mpState189.room||!mpState189.self)return;
   gInput.value='';
   pickedSongId=null;
   acBox.hidden=true;
   try{
    const res=await mpApi189('/api/mp/rooms/'+encodeURIComponent(mpState189.room.code)+'/guess',{
     method:'POST',
     body:{pid:mpState189.self.id,ptok:mpState189.self.token,text:txt,...(sid?{songId:sid}:{})}
    });
    if(res.correct){
     fbEl.className='mp189-guess-feedback190 is-ok';
     fbEl.textContent=res.already?'你已经猜中啦！':('猜中！+'+(res.points||0)+' 分');
    }else if(res.wrongGuess){
     fbEl.className='mp189-guess-feedback190 is-err';
     fbEl.textContent='没猜中「'+txt.slice(0,14)+'」，再试试！';
    }
    if(res.room){
     mpState189.room=res.room;
     if(Number.isFinite(res.serverNow))mpState189.serverOffset=res.serverNow-Date.now();
     updateRoomView189();
    }
   }catch(err){
    fbEl.className='mp189-guess-feedback190 is-err';
    fbEl.textContent=err.message||'提交失败';
   }
  };
  host.querySelector('#mp189GuessForm').onsubmit=e=>{e.preventDefault();submitGuess(gInput.value,pickedSongId);};
  gInput.oninput=()=>{
   pickedSongId=null;
   const hits=mpFindAutocomplete189(gInput.value);
   if(!hits.length){acBox.hidden=true;return;}
   acBox.hidden=false;
   acBox.innerHTML=hits.map(h=>`<button type="button" class="mp189-ac-item" data-ac-sid="${h.id}" data-ac-title="${esc(h.title)}"><b>${esc(h.title)}</b><small style="color:var(--ds-ink-2,#64748b)">${esc(h.artist)}</small></button>`).join('');
   acBox.querySelectorAll('[data-ac-sid]').forEach(b=>{
    b.onmousedown=e=>e.preventDefault();
    b.onclick=()=>submitGuess(b.dataset.acTitle,Number(b.dataset.acSid));
   });
  };
  gInput.onblur=()=>setTimeout(()=>{acBox.hidden=true;},120);

  // Independent Chat Form
  const cInput=host.querySelector('#mp189ChatInput');
  host.querySelector('#mp189ChatForm').onsubmit=async e=>{
   e.preventDefault();
   const txt=String(cInput.value||'').trim();
   if(!txt||!mpState189.room||!mpState189.self)return;
   cInput.value='';
   try{
    const res=await mpApi189('/api/mp/rooms/'+encodeURIComponent(mpState189.room.code)+'/chat',{
     method:'POST',
     body:{pid:mpState189.self.id,ptok:mpState189.self.token,text:txt}
    });
    if(res.blocked){toast(res.hint||'检测到曲名关键词，请在「抢答框」提交答案！');return;}
    if(res.room){
     mpState189.room=res.room;
     if(Number.isFinite(res.serverNow))mpState189.serverOffset=res.serverNow-Date.now();
     updateRoomView189();
    }
   }catch(err){toast(err.message||'发送失败');}
  };

  updateRoomView189();
 }

 function updateRoomView189(){
  const host=mpState189.hostEl,r=mpState189.room,me=mpState189.self;
  if(!host||!r||!me)return;
  const mm=mpModeMeta189(r.mode);
  const isHost=r.hostId===me.id;
  const round=r.round;
  const isDrawer=r.mode==='draw'&&round?.drawerId===me.id;
  const solvedIds=new Set((round?.solved||[]).map(x=>typeof x==='string'?x:x?.playerId||x?.pid).filter(Boolean));
  const iSolved=solvedIds.has(me.id);

  const nameHdr=host.querySelector('#mp189RoomNameHdr');
  if(nameHdr)nameHdr.textContent=r.name||'联机房间';

  // Anytime Public/Private Checkbox Toggle for Host (read-only badge for guests)
  const visSig=`${isHost?1:0}:${r.isPublic?1:0}`;
  if(visSig!==mpState189.renderedVisSig){
   mpState189.renderedVisSig=visSig;
   const slot=host.querySelector('#mp189VisSlot');
   if(slot){
    if(isHost){
     slot.innerHTML=`<label class="mp189-vis-toggle192 ${r.isPublic?'is-pub':'is-priv'}" title="勾选公开房间，取消勾选切换私密房间"><input type="checkbox" id="mp189RoomPubToggle" ${r.isPublic?'checked':''}><span>${r.isPublic?'公开':'私密'}</span></label>`;
     slot.querySelector('#mp189RoomPubToggle').onchange=e=>mpPushConfig192({isPublic:Boolean(e.target.checked)});
    }else{
     slot.innerHTML=`<span class="mp189-vis-pill ${r.isPublic?'is-pub':'is-priv'}">${r.isPublic?'公开':'私密'}</span>`;
    }
   }
  }

  const titleEl=host.querySelector('#mp189RoomModeTitle');
  if(titleEl){
   const curNo=round?.no||(Number(r.roundIdx||0)+1);
   const roundTag=r.status==='lobby'?'等待开局':r.status==='finished'?'本局结算':`第 ${curNo}/${r.rounds} 轮`;
   titleEl.textContent=`${mm.name} · ${roundTag}`;
  }
  const paceBtn=host.querySelector('#mp189PaceBtn194');
  if(paceBtn)paceBtn.hidden=!(isHost&&r.status!=='lobby');
  const switchBtn=host.querySelector('#mp189SwitchModeBtn');
  if(switchBtn)switchBtn.hidden=!(isHost&&r.status!=='lobby');
  updateCountdownBadge189();

  // 1. Dedicated Guess Bar
  const guessCard=host.querySelector('#mp189GuessCard');
  if(guessCard){
   const showGuess=r.status==='playing'&&!(r.mode==='draw'&&isDrawer);
   guessCard.hidden=!showGuess;
   const gSig=`${showGuess}:${r.round?.no}:${r.mode}:${iSolved}`;
   if(showGuess&&gSig!==mpState189.renderedGuessSig){
    mpState189.renderedGuessSig=gSig;
    const gInp=host.querySelector('#mp189GuessInput');
    const gBtn=host.querySelector('#mp189GuessSubmitBtn');
    const gTitle=host.querySelector('#mp189GuessTitle');
    const fbEl=host.querySelector('#mp189GuessFeedback');
    const doneAll=iSolved&&r.mode!=='letters_race';
    if(gInp){gInp.disabled=doneAll;gInp.placeholder=doneAll?'本轮已猜中！去聊天室围观吧':'输入曲名 / 中文别名抢答…';}
    if(gBtn)gBtn.disabled=doneAll;
    if(gTitle)gTitle.textContent=doneAll?'本轮已抢答成功！':'抢答提交区（支持曲名 / 别名 / 拼音）';
    if(fbEl&&!doneAll)fbEl.textContent='';
   }
  }

  // 2. Players Scoreboard (with Avatars + Host Kick / Transfer Controls!)
  const sortedPlayers=[...(r.players||[])].sort((a,b)=>(b.score||0)-(a.score||0));
  const playerMap=new Map(sortedPlayers.map(p=>[p.id,p]));
  const pSig=JSON.stringify([isHost,sortedPlayers.map(p=>[p.id,p.name,p.avatar?.slice(0,48),p.score,p.offline,p.id===r.hostId,p.id===round?.drawerId,solvedIds.has(p.id)])]);
  if(pSig!==mpState189.renderedPlayerSig){
   mpState189.renderedPlayerSig=pSig;
   const cntLbl=host.querySelector('#mp189PlayerCountLbl');
   if(cntLbl)cntLbl.textContent=sortedPlayers.length+'/12 人';
   const mobRankTab=host.querySelector('#mp189MobRankTab');
   if(mobRankTab)mobRankTab.textContent=`排行 (${sortedPlayers.length}人)`;
   const pBox=host.querySelector('#mp189PlayersBox');
   if(pBox){
    pBox.innerHTML=sortedPlayers.map((p,i)=>{
     const badges=[];
     if(p.id===r.hostId)badges.push('房主');
     if(r.status==='playing'&&r.mode==='draw'&&p.id===round?.drawerId)badges.push('画手');
     if(solvedIds.has(p.id))badges.push('已猜中');
     const canManage=isHost&&p.id!==me.id;
     return `<div class="mp189-player-row ${p.id===me.id?'is-me':''} ${solvedIds.has(p.id)?'is-solved':''}">
      <div class="mp189-player-name">
       <em>#${i+1}</em>
       <img class="mp189-player-ava" src="${esc(mpAvatarImgSrc192(p.avatar))}" alt="">
       <span>${esc(p.name)}</span>
       ${badges.length?`<small style="color:var(--ds-accent,#4f46e5)">${badges.join(' ')}</small>`:''}
       ${p.offline?'<span class="mp189-offline-tag192">离线</span>':''}
      </div>
      <div class="mp189-player-right192">
       <span class="mp189-score-val">${p.score||0}分</span>
       ${canManage?`<button type="button" class="mp189-mini-act192" data-mp-transfer="${esc(p.id)}" data-mp-pname="${esc(p.name)}" title="交接房主给该玩家">交房主</button><button type="button" class="mp189-mini-act192 is-danger" data-mp-kick="${esc(p.id)}" data-mp-pname="${esc(p.name)}" title="移出房间">踢出</button>`:''}
      </div>
     </div>`;
    }).join('');
    pBox.querySelectorAll('[data-mp-transfer]').forEach(btn=>{
     btn.onclick=()=>mpTransferHost192(btn.dataset.mpTransfer,btn.dataset.mpPname||'玩家');
    });
    pBox.querySelectorAll('[data-mp-kick]').forEach(btn=>{
     btn.onclick=()=>mpKickPlayer192(btn.dataset.mpKick,btn.dataset.mpPname||'玩家');
    });
   }
  }

  // 3. Independent Chat Feed (resolving uploaded data-URL avatars via playerMap!)
  const chat=Array.isArray(r.chat)?r.chat:[];
  const chatKey=chat.length+':'+(chat[chat.length-1]?.id||'');
  if(chatKey!==mpState189.renderedChatLen){
   mpState189.renderedChatLen=chatKey;
   const feed=host.querySelector('#mp189ChatFeed');
   if(feed){
    feed.innerHTML=chat.map(m=>{
     const isSys=Boolean(m.system||m.kind==='sys'||m.kind==='hit'||!m.pid);
     const isHit=m.kind==='hit'||(isSys&&/猜中|抢答成功|猜出了/.test(m.text||''));
     if(isHit)return `<div class="mp189-msg is-hit"><span>${esc(m.text)}</span></div>`;
     if(isSys)return `<div class="mp189-msg is-sys"><span>${esc(m.text)}</span></div>`;
     const rawAva=playerMap.get(m.pid)?.avatar||m.avatar;
     const ava=mpAvatarImgSrc192(rawAva);
     return `<div class="mp189-msg"><img class="mp189-msg-ava" src="${esc(ava)}" alt=""><span><b>${esc(m.name||'玩家')}：</b>${esc(m.text)}</span></div>`;
    }).join('')||'<p class="note" style="margin:6px">房间聊天室（自由交流，抢答请用独立抢答框）</p>';
    feed.scrollTop=feed.scrollHeight;
   }
  }

  // 4. Main Stage
  const stageBox=host.querySelector('#mp189StageBox');
  if(!stageBox)return;
  const drawRoundKey=r.status==='playing'&&r.mode==='draw'?`draw:${round?.no||r.roundIdx}:${round?.drawerId}:${isDrawer?1:0}:${isHost?1:0}`:'';
  const existingCanvas=stageBox.querySelector('#mp189DrawCanvas');
   if(drawRoundKey&&existingCanvas&&mpState189.renderedStageSig===drawRoundKey){
    const hintEl=stageBox.querySelector('#mp189DrawPromptSub');
    if(hintEl&&!isDrawer){
     hintEl.textContent=(round?.hints||[]).join(' · ')||'仔细看画板，在下方「抢答框」输入曲名或别名！';
    }
    const advBtn=stageBox.querySelector('#mp189AdvClueBtn194');
    if(advBtn)advBtn.hidden=(round?.hints||[]).length>=2;
    if(!isDrawer){
     redrawCanvas189(existingCanvas,round?.strokes||[]);
    }else if(!mpState189.drawing&&!mpState189.pendingStrokes.length){
     mpState189.localStrokes=(round?.strokes||[]).slice();
     redrawCanvas189(existingCanvas,mpState189.localStrokes);
    }
    return;
   }

   const clueSec=mpRoomClueSec194(r);
   const sprintSec=mpRoomSprintSec194(r);
   const revealSec=mpRoomRevealSec194(r);

   const nonDrawSig=drawRoundKey||JSON.stringify([
    r.status,r.mode,r.pool,r.rounds,r.turnSec,clueSec,sprintSec,revealSec,r.isPublic,r.name,r.roundIdx,isHost,
    round?.no,round?.stage,round?.drawerId,round?.sprintEndsAt,
    round?.hints,round?.clues,round?.opened,round?.visibleCrops?.length,
    round?.songs?.map(s=>[s.solved,s.masked]),round?.candidates?.length,round?.answer?.id
   ]);
   if(nonDrawSig===mpState189.renderedStageSig)return;
   mpState189.renderedStageSig=nonDrawSig;

   if(r.status==='lobby'){
    stageBox.innerHTML=`
     <div class="mp189-prompt-bar">
      <div><b>等待房主开局 · ${esc(mm.name)}</b><br><small>题库：${esc(mpPoolLabel189(r.pool))} · ${r.rounds} 轮 · 线索 ${clueSec}s · 冲刺 ${sprintSec}s · 时长 ${r.turnSec}s · ${r.isPublic?'公开大厅':'私密(仅凭码/链接)'}</small></div>
      ${isHost?'<button type="button" class="btn gold small" id="mp189StartBtn">开始游戏 ▶</button>':'<span class="mp189-code-pill">等待房主…</span>'}
     </div>
     ${isHost?`<div class="mp189-mode-grid">
       ${MP_MODES189.map(m=>`<button type="button" class="mp189-mode-tile ${r.mode===m.id?'is-active':''}" data-mp-room-mode="${m.id}"><b>${esc(m.name)}</b><span>${esc(m.desc)}</span></button>`).join('')}
      </div>
      <div class="mp189-cfg-row">
       <label>题库<select id="mp189RoomPool">${MP_POOLS189.map(([id,lbl])=>`<option value="${id}" ${r.pool===id?'selected':''}>${esc(lbl)}</option>`).join('')}</select></label>
       <label>轮数 (1–20)<input type="number" class="mp189-input" id="mp189RoomRounds" min="1" max="20" step="1" value="${r.rounds}"></label>
       <label>单轮时长<select id="mp189RoomSec">${[30,45,60,75,90,120,150].map(n=>`<option value="${n}" ${r.turnSec===n?'selected':''}>${n} 秒</option>`).join('')}</select></label>
      </div>
      <div class="mp189-pace-box194">
       <div class="mp189-pace-head194">
        <span>⏱ 房主自定义节奏</span>
        <div class="mp189-pace-presets194" role="group" aria-label="房间节奏预设">
         ${MP_PACE_PRESETS194.map(p=>`<button type="button" class="mp189-pace-pill194 ${mpMatchPacePreset194(r)===p.id?'is-active':''}" data-mp-room-pace="${p.id}">${p.label}</button>`).join('')}
        </div>
       </div>
       <div class="mp189-pace-inputs194">
        <label>线索间隔 (4–30s)<input type="number" class="mp189-input" id="mp189RoomClueSec" min="4" max="30" step="1" value="${clueSec}"></label>
        <label>首杀冲刺 (5–30s)<input type="number" class="mp189-input" id="mp189RoomSprintSec" min="5" max="30" step="1" value="${sprintSec}"></label>
        <label>揭晓停留 (3–15s)<input type="number" class="mp189-input" id="mp189RoomRevealSec" min="3" max="15" step="1" value="${revealSec}"></label>
       </div>
      </div>
      <label class="mp189-check-pill192" style="margin-top:2px">
       <input type="checkbox" id="mp189RoomPubChk" ${r.isPublic?'checked':''}>
       <span>${r.isPublic?'公开房间（在大厅列表展示，随时可取消改为私密）':'私密房间（大厅不可见，仅凭码/链接加入）'}</span>
      </label>`:`<p class="note" style="margin:4px 0">${esc(mm.desc)}。点击上方「复制链接」邀请好友进房！</p>`}`;
    if(isHost){
     stageBox.querySelectorAll('[data-mp-room-mode]').forEach(b=>b.onclick=()=>mpPushConfig192({mode:b.dataset.mpRoomMode}));
     stageBox.querySelector('#mp189RoomPool').onchange=e=>mpPushConfig192({pool:e.target.value});
     stageBox.querySelector('#mp189RoomRounds').onchange=e=>{
      const v=Math.max(1,Math.min(20,Math.round(Number(e.target.value)||r.rounds||6)));
      e.target.value=String(v);mpPushConfig192({rounds:v});
     };
     stageBox.querySelector('#mp189RoomSec').onchange=e=>mpPushConfig192({turnSec:Number(e.target.value)});
     stageBox.querySelector('#mp189RoomClueSec').onchange=e=>{
      const v=Math.max(4,Math.min(30,Math.round(Number(e.target.value)||clueSec)));
      e.target.value=String(v);mpPushConfig192({clueSec:v});
     };
     stageBox.querySelector('#mp189RoomSprintSec').onchange=e=>{
      const v=Math.max(5,Math.min(30,Math.round(Number(e.target.value)||sprintSec)));
      e.target.value=String(v);mpPushConfig192({sprintSec:v});
     };
     stageBox.querySelector('#mp189RoomRevealSec').onchange=e=>{
      const v=Math.max(3,Math.min(15,Math.round(Number(e.target.value)||revealSec)));
      e.target.value=String(v);mpPushConfig192({revealSec:v});
     };
     stageBox.querySelectorAll('[data-mp-room-pace]').forEach(b=>b.onclick=()=>{
      const p=MP_PACE_PRESETS194.find(x=>x.id===b.dataset.mpRoomPace);
      if(p)mpPushConfig192({clueSec:p.clueSec,sprintSec:p.sprintSec,revealSec:p.revealSec,turnSec:p.turnSec});
     });
     stageBox.querySelector('#mp189RoomPubChk').onchange=e=>mpPushConfig192({isPublic:Boolean(e.target.checked)});
     stageBox.querySelector('#mp189StartBtn').onclick=async()=>{
      try{
       const res=await mpApi189('/api/mp/rooms/'+encodeURIComponent(r.code)+'/start',{method:'POST',body:{pid:me.id,ptok:me.token}});
       if(res.room){mpState189.room=res.room;updateRoomView189();}
      }catch(err){toast(err.message||'开局失败');}
     };
    }
    return;
   }

  if(r.status==='picking'){
   const drawerName=playerMap.get(round?.drawerId)?.name||'画手';
   if(isDrawer&&Array.isArray(round?.candidates)&&round.candidates.length){
    stageBox.innerHTML=`
     <div class="mp189-prompt-bar"><div><b>轮到你作画！请选择 1 首曲目</b><br><small>可画曲绘、谐音或中文别名梗，超时自动选第 1 首</small></div></div>
     <div class="mp189-pick-grid">
      ${round.candidates.map(c=>`<button type="button" class="mp189-pick-card" data-mp-pick="${c.id}">
       <img src="/jacket/${c.id}?v=90" alt="">
       <div>
        <b${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(c.title):''}>${esc(c.title)}</b>
        <small>MAS ${c.masConst!=null?c.masConst.toFixed(1):c.masLevel||'?'} · ${esc(c.genre||'')}</small>
        ${c.aliases?.length?`<small style="display:block;color:var(--ds-accent,#4f46e5)">别名：${esc(c.aliases.slice(0,3).join(' / '))}</small>`:''}
       </div>
      </button>`).join('')}
     </div>`;
    stageBox.querySelectorAll('[data-mp-pick]').forEach(btn=>{
     btn.onclick=async()=>{
      try{
       const res=await mpApi189('/api/mp/rooms/'+encodeURIComponent(r.code)+'/pick',{method:'POST',body:{pid:me.id,ptok:me.token,songId:Number(btn.dataset.mpPick)}});
       if(res.room){mpState189.room=res.room;updateRoomView189();}
      }catch(err){toast(err.message);}
     };
    });
   }else{
    stageBox.innerHTML=`<div class="mp189-prompt-bar"><div><b>本轮画手：${esc(drawerName)}</b><br><small>画手正在挑题，马上开画…</small></div></div>`;
   }
   return;
  }

  if(r.status==='playing'&&r.mode==='draw'){
   const drawerName=playerMap.get(round?.drawerId)?.name||'画手';
   const ans=round?.answer;
   stageBox.innerHTML=`
    <div class="mp189-prompt-bar">
     ${isDrawer&&ans
      ?`<div style="display:flex;align-items:center;gap:8px;min-width:0">
         <img src="/jacket/${ans.id}?v=90" width="36" height="36" style="border-radius:6px;object-fit:cover;flex-shrink:0" alt="">
         <div style="min-width:0"><b>请画：《${esc(ans.title)}》</b><br><small>${ans.aliases?.length?'别名：'+esc(ans.aliases.slice(0,3).join(' / ')):esc(ans.artist||'')}</small></div>
        </div>`
      :`<div><b>${esc(drawerName)} 正在作画</b><br><small id="mp189DrawPromptSub">${esc((round?.hints||[]).join(' · ')||'看画板并在下方「抢答框」输入曲名或别名！')}</small></div>`}
     ${isHost?`<div class="mp189-host-stage-btns194"><button type="button" class="btn small" id="mp189AdvClueBtn194"${(round?.hints||[]).length>=2?' hidden':''}>给提示</button><button type="button" class="btn small" id="mp189SkipBtn">揭晓本轮</button></div>`:''}
    </div>
    <div class="mp189-canvas-wrap">
     <canvas id="mp189DrawCanvas" class="mp189-canvas ${isDrawer?'':'is-readonly'}" width="640" height="420"></canvas>
    </div>
    ${isDrawer?`<div class="mp189-draw-tools">
     <div class="mp189-swatches" id="mp189Swatches">
      ${DRAW_COLORS189.map(col=>`<button type="button" class="mp189-swatch ${!mpState189.eraser&&mpState189.drawColor===col?'is-active':''}" data-mp-col="${col}" style="background:${col}" aria-label="颜色 ${col}"></button>`).join('')}
     </div>
     <div class="mp189-brush-group">
      ${DRAW_SIZES189.map(sz=>`<button type="button" class="mp189-size-btn ${mpState189.drawSize===sz?'is-active':''}" data-mp-sz="${sz}">${sz}px</button>`).join('')}
      <button type="button" class="mp189-size-btn ${mpState189.eraser?'is-active':''}" id="mp189EraserBtn">橡皮</button>
      <button type="button" class="mp189-size-btn" id="mp189UndoBtn">撤销</button>
      <button type="button" class="mp189-size-btn" id="mp189ClearBtn">清空</button>
     </div>
    </div>`:''}`;

   const canvas=stageBox.querySelector('#mp189DrawCanvas');
   mpState189.localStrokes=(round?.strokes||[]).slice();
   redrawCanvas189(canvas,mpState189.localStrokes);
   wireDrawCanvas189(canvas,isDrawer);

   if(isDrawer){
    stageBox.querySelectorAll('[data-mp-col]').forEach(b=>b.onclick=()=>{
     mpState189.drawColor=b.dataset.mpCol;
     mpState189.eraser=false;
     stageBox.querySelectorAll('[data-mp-col]').forEach(x=>x.classList.toggle('is-active',x===b));
     stageBox.querySelector('#mp189EraserBtn')?.classList.remove('is-active');
    });
    stageBox.querySelectorAll('[data-mp-sz]').forEach(b=>b.onclick=()=>{
     mpState189.drawSize=Number(b.dataset.mpSz)||6;
     stageBox.querySelectorAll('[data-mp-sz]').forEach(x=>x.classList.toggle('is-active',x===b));
    });
    stageBox.querySelector('#mp189EraserBtn').onclick=e=>{
     mpState189.eraser=!mpState189.eraser;
     e.currentTarget.classList.toggle('is-active',mpState189.eraser);
     if(mpState189.eraser)stageBox.querySelectorAll('[data-mp-col]').forEach(x=>x.classList.remove('is-active'));
    };
    stageBox.querySelector('#mp189UndoBtn').onclick=async()=>{
     mpState189.localStrokes.pop();
     redrawCanvas189(canvas,mpState189.localStrokes);
     try{
      const res=await mpApi189('/api/mp/rooms/'+encodeURIComponent(r.code)+'/draw',{method:'POST',body:{pid:me.id,ptok:me.token,op:'undo'}});
      if(res.room)mpState189.room=res.room;
     }catch{}
    };
    stageBox.querySelector('#mp189ClearBtn').onclick=async()=>{
     mpState189.localStrokes=[];
     mpState189.pendingStrokes=[];
     redrawCanvas189(canvas,[]);
     try{
      const res=await mpApi189('/api/mp/rooms/'+encodeURIComponent(r.code)+'/draw',{method:'POST',body:{pid:me.id,ptok:me.token,op:'clear'}});
      if(res.room)mpState189.room=res.room;
     }catch{}
    };
   }
   stageBox.querySelector('#mp189AdvClueBtn194')?.addEventListener('click',()=>mpHostNext189('advance_clue'));
   stageBox.querySelector('#mp189SkipBtn')?.addEventListener('click',()=>mpHostNext189('skip'));
   return;
  }

  if(r.status==='playing'&&r.mode==='chartle_race'){
   const stg=round?.stage||1;
   const diffLbl=round?.chartDiff==='ult'?'ULTIMA':'MASTER';
   const cropCnt=Math.max(1,(round?.visibleCrops||[]).length);
   const mLbl=cropCnt>=2?`${cropCnt} 段实谱（每段 2 小节）`:'2 小节';
   stageBox.innerHTML=`
    <div class="mp189-prompt-bar">
     <div><b>看谱面猜歌 · ${diffLbl} · 第 ${stg}/5 阶段</b><br><small>${round?.sprintEndsAt?`已有玩家首杀！${sprintSec} 秒全员冲刺！`:`1:1 sdvx.in 实谱切片，每 ${clueSec} 秒自动增加谱段与线索！`}</small></div>
     ${isHost?`<div class="mp189-host-stage-btns194">${stg<5&&!round?.sprintEndsAt?'<button type="button" class="btn small" id="mp189AdvClueBtn194">下条线索</button>':''}<button type="button" class="btn small" id="mp189SkipBtn">揭晓答案</button></div>`:''}
    </div>
    <div class="mp189-chartle-stage190">
     <div class="mp189-chartle-box194">
      <div class="chartle-scroll-frame194 is-mp194" id="mp189ChartleFrame194">
       <div class="chartle-scroll-progress194" aria-hidden="true"><span class="chartle-scroll-progress-bar194"></span></div>
       <button type="button" class="chartle-edge-cue194 is-top" data-chartle-scroll="up" hidden>↑ 向上滑动看完整 ${mLbl}</button>
       <div class="mp189-chartle-scroll190 chartle-scroller194">
        <canvas id="mp189ChartleCanvas" class="mp189-chartle-canvas190" width="220" height="320"></canvas>
       </div>
       <button type="button" class="chartle-edge-cue194 is-bottom" data-chartle-scroll="down" hidden>↓ 向下滑回起手处</button>
      </div>
      <div class="chartle-scroll-guidebar194" id="mp189ChartleGuideBar194" hidden>
       <span class="chartle-scroll-guide-text194" data-chartle-guide-text>↕ 上下滑动查看完整 ${mLbl}（从下往上读谱）</span>
       <div class="chartle-scroll-guide-btns194">
        <button type="button" class="chartle-jump-btn194" data-chartle-jump="top" title="滑到谱段顶部">↑ 顶部</button>
        <button type="button" class="chartle-jump-btn194" data-chartle-jump="bottom" title="滑回谱段底部（起手处）">↓ 起手</button>
       </div>
      </div>
     </div>
     <div class="mp189-clue-list">
      ${(round?.clues||[]).map((c,i)=>`<div class="mp189-clue-row"><i>线索 ${i+1}</i><span>${esc(c)}</span></div>`).join('')}
     </div>
    </div>`;
   renderChartleCrops190(stageBox.querySelector('#mp189ChartleCanvas'),round);
   stageBox.querySelector('#mp189AdvClueBtn194')?.addEventListener('click',()=>mpHostNext189('advance_clue'));
   stageBox.querySelector('#mp189SkipBtn')?.addEventListener('click',()=>mpHostNext189('skip'));
   return;
  }

  if(r.status==='playing'&&r.mode==='lens_race'){
   const stg=round?.stage||1;
   const zoomScale=[3.5,2.5,1.85,1.38,1.08][Math.min(4,Math.max(0,stg-1))];
   const cx=Math.round((round?.crop?.x??0.5)*100),cy=Math.round((round?.crop?.y??0.5)*100);
   const jUrl=round?.jacketUrl||(round?.jacketId?`/jacket/${round.jacketId}?v=90`:'');
   stageBox.innerHTML=`
    <div class="mp189-prompt-bar">
     <div><b>曲绘抢答赛 · 第 ${stg}/5 视野</b><br><small>${round?.sprintEndsAt?`已有玩家首杀！${sprintSec} 秒冲刺！`:`每 ${clueSec} 秒扩大视野，越早猜中得分越高`}</small></div>
     ${isHost?`<div class="mp189-host-stage-btns194">${stg<5&&!round?.sprintEndsAt?'<button type="button" class="btn small" id="mp189AdvClueBtn194">下条线索</button>':''}<button type="button" class="btn small" id="mp189SkipBtn">揭晓答案</button></div>`:''}
    </div>
    <div class="mp189-lens-stage">
     <div class="mp189-lens-frame">${jUrl?`<img src="${esc(jUrl)}" alt="" style="transform-origin:${cx}% ${cy}%;transform:scale(${zoomScale})">`:''}</div>
     <div class="mp189-clue-list">${(round?.clues||[]).map((c,i)=>`<div class="mp189-clue-row"><i>线索 ${i+1}</i><span>${esc(c)}</span></div>`).join('')}</div>
    </div>`;
   stageBox.querySelector('#mp189AdvClueBtn194')?.addEventListener('click',()=>mpHostNext189('advance_clue'));
   stageBox.querySelector('#mp189SkipBtn')?.addEventListener('click',()=>mpHostNext189('skip'));
   return;
  }

  if(r.status==='playing'&&r.mode==='letters_race'){
   const opened=new Set((round?.opened||[]).map(x=>String(x).toLowerCase()));
   const alpha='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'.split('');
   stageBox.innerHTML=`
    <div class="mp189-prompt-bar">
     <div><b>开字母竞速 · 3 首共享题板</b><br><small>开字命中 +10 分/处；在下方抢答框输入曲名 +100 分</small></div>
     ${isHost?'<button type="button" class="btn small" id="mp189SkipBtn">揭晓本轮</button>':''}
    </div>
    <div class="mp189-letters-board">
     ${(round?.songs||[]).map((s,idx)=>`<div class="mp189-letter-song ${s.solved?'is-solved':''}">
      <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:800;color:var(--ds-ink-2,#64748b)">
       <span>第 ${idx+1} 题 · ${esc(s.genre||'')} · MAS ${s.masConst!=null?s.masConst.toFixed(1):'?'}</span>
       <span>${s.solved?('已猜中：'+esc(playerMap.get(s.solvedBy)?.name||s.solvedBy||'已揭晓')):'未猜出'}</span>
      </div>
      <div class="mp189-letter-mask">${esc(s.solved?s.title:s.masked)}</div>
     </div>`).join('')}
    </div>
    <form class="mp189-open-row" id="mp189OpenLetterForm">
     <input class="mp189-input" id="mp189OpenCharInput" maxlength="2" style="width:82px;text-align:center" placeholder="开1字">
     <button type="submit" class="btn small gold">开字符</button>
     <small style="color:var(--ds-ink-2,#64748b)">已开：${esc((round?.opened||[]).join(' ')||'暂无')}</small>
    </form>
    <div class="mp189-alpha-pad">${alpha.map(ch=>`<button type="button" class="mp189-alpha-btn" data-mp-ch="${ch}" ${opened.has(ch.toLowerCase())?'disabled':''}>${ch}</button>`).join('')}</div>`;
   const doOpen=async ch=>{
    const c=String(ch||'').trim().slice(0,1);
    if(!c)return;
    try{
     const res=await mpApi189('/api/mp/rooms/'+encodeURIComponent(r.code)+'/open-letter',{method:'POST',body:{pid:me.id,ptok:me.token,ch:c}});
     if(res.room){mpState189.room=res.room;updateRoomView189();}
    }catch(err){toast(err.message);}
   };
   stageBox.querySelector('#mp189OpenLetterForm').onsubmit=e=>{e.preventDefault();const inp=stageBox.querySelector('#mp189OpenCharInput');doOpen(inp.value);inp.value='';};
   stageBox.querySelectorAll('[data-mp-ch]').forEach(b=>b.onclick=()=>doOpen(b.dataset.mpCh));
   stageBox.querySelector('#mp189SkipBtn')?.addEventListener('click',()=>mpHostNext189('skip'));
   return;
  }

  if(r.status==='playing'&&r.mode==='clue_rush'){
   const stg=round?.stage||1;
   stageBox.innerHTML=`
    <div class="mp189-prompt-bar">
     <div><b>线索连环抢答 · 已掉落 ${stg}/5 条线索</b><br><small>${round?.sprintEndsAt?`已有玩家首杀！${sprintSec} 秒冲刺！`:`每 ${clueSec} 秒掉落新线索，越早猜中分越高`}</small></div>
     ${isHost?`<div class="mp189-host-stage-btns194">${stg<5&&!round?.sprintEndsAt?'<button type="button" class="btn small" id="mp189AdvClueBtn194">下条线索</button>':''}<button type="button" class="btn small" id="mp189SkipBtn">揭晓答案</button></div>`:''}
    </div>
    <div class="mp189-clue-list">${(round?.clues||[]).map((c,i)=>`<div class="mp189-clue-row"><i>线索 ${i+1}</i><span>${esc(c)}</span></div>`).join('')}</div>
    ${stg>=5&&(round?.jacketUrl||round?.jacketId)?`<div class="mp189-lens-stage"><div class="mp189-lens-frame" style="width:170px"><img src="${esc(round.jacketUrl||('/jacket/'+round.jacketId+'?v=90'))}" alt="" style="filter:blur(7px);transform:scale(1.12)"></div></div>`:''}`;
   stageBox.querySelector('#mp189AdvClueBtn194')?.addEventListener('click',()=>mpHostNext189('advance_clue'));
   stageBox.querySelector('#mp189SkipBtn')?.addEventListener('click',()=>mpHostNext189('skip'));
   return;
  }

  if(r.status==='reveal'){
   const ans=round?.answer;
   const songs=Array.isArray(round?.songs)?round.songs:null;
   stageBox.innerHTML=`
    <div class="mp189-prompt-bar">
     <div><b>第 ${round?.no||(Number(r.roundIdx||0)+1)} 轮答案揭晓</b><br><small>${revealSec} 秒后自动进入下一轮</small></div>
     ${isHost?'<button type="button" class="btn gold small" id="mp189NextBtn">立即下一轮 →</button>':''}
    </div>
    ${ans?`<div class="mp189-reveal-card">
     <img src="/jacket/${ans.id}?v=90" alt="">
     <div>
      <h3 style="margin:0 0 4px;font-size:16px"${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(ans.title):''}>${esc(ans.title)}</h3>
      <p style="margin:0 0 4px;font-size:12px;color:var(--ds-ink-2,#475569)"><span${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(ans.artist):''}>${esc(ans.artist||'')}</span> · ${esc(ans.genre||'')} · MAS ${ans.masConst!=null?ans.masConst.toFixed(1):ans.masLevel||'?'}</p>
      ${ans.aliases?.length?`<small style="color:var(--ds-accent,#4f46e5);font-weight:800">常用别名：${esc(ans.aliases.slice(0,5).join(' / '))}</small>`:''}
     </div>
    </div>`:''}
    ${songs?`<div class="mp189-letters-board">${songs.map((s,i)=>`<div class="mp189-letter-song is-solved"><b>第 ${i+1} 题：《<span${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(s.title):''}>${esc(s.title)}</span>》</b><small><span${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(s.artist):''}>${esc(s.artist||'')}</span> · MAS ${s.masConst!=null?s.masConst.toFixed(1):'?'} ${s.solvedBy?('· 猜中：'+esc(playerMap.get(s.solvedBy)?.name||s.solvedBy)):''}</small></div>`).join('')}</div>`:''}
    ${(round?.results||[]).length?`<div class="mp189-clue-list">${round.results.map((sv,i)=>`<div class="mp189-clue-row"><i>#${i+1}</i><span><b>${esc(sv.name||playerMap.get(sv.pid)?.name||'玩家')}</b> 抢答成功 <b>+${sv.points} 分</b></span></div>`).join('')}</div>`:'<p class="note">本轮无人猜中，继续加油！</p>'}`;
   stageBox.querySelector('#mp189NextBtn')?.addEventListener('click',()=>mpHostNext189('next'));
   return;
  }

  if(r.status==='finished'){
   const top3=sortedPlayers.slice(0,3);
   const medals=['冠军','亚军','季军'];
   stageBox.innerHTML=`
    <div class="mp189-prompt-bar">
     <div><b>对局结束 · 最终领奖台</b><br><small>共完成 ${r.rounds} 轮 · ${esc(mm.name)}</small></div>
     ${isHost?'<button type="button" class="btn gold small" id="mp189AgainBtn">返回大厅切玩法</button>':''}
    </div>
    <div class="mp189-podium">
     ${top3.map((p,i)=>`<div class="mp189-podium-slot is-${i+1}"><span>${medals[i]}</span><img class="mp189-podium-ava" src="${esc(mpAvatarImgSrc192(p.avatar))}" alt=""><b>${esc(p.name)}</b><strong>${p.score||0} 分</strong></div>`).join('')}
    </div>`;
   stageBox.querySelector('#mp189AgainBtn')?.addEventListener('click',()=>mpHostNext189('lobby'));
  }
 }

 async function mpHostNext189(action){
  if(!mpState189.room||!mpState189.self)return;
  try{
   const res=await mpApi189('/api/mp/rooms/'+encodeURIComponent(mpState189.room.code)+'/next',{
    method:'POST',
    body:{pid:mpState189.self.id,ptok:mpState189.self.token,action}
   });
   if(res.room){
    mpState189.room=res.room;
    if(Number.isFinite(res.serverNow))mpState189.serverOffset=res.serverNow-Date.now();
    updateRoomView189();
   }
  }catch(err){toast(err.message);}
 }

 function mountMultiplayerLobby189(hostEl,prefillCode=''){
  if(!hostEl)return;
  mpState189.hostEl=hostEl;
  if(mpState189.room){
   renderRoomShell189();
   startRoomLoops189();
  }else{
   renderLobbyView189(prefillCode);
  }
 }

 function unmountMultiplayer189(){
  stopMpTimers189();
  setInRoomClass190(false);
 }

 window.DeepChuniMP189={
  mount:mountMultiplayerLobby189,
  unmount:unmountMultiplayer189,
  hasActiveRoom:()=>Boolean(mpState189.room),
  getRoomCode:()=>mpState189.room?.code||''
 };

 if(typeof isMultiplayerGamesEnabled189==='function'&&isMultiplayerGamesEnabled189()){
  try{
   const urlRoom=new URLSearchParams(location.search).get('room');
   if(urlRoom&&/^[A-Za-z0-9]{4,8}$/.test(urlRoom.trim())){
    window.__mpPendingRoomCode189=urlRoom.trim().toUpperCase();
    window.addEventListener('DOMContentLoaded',()=>{
     setTimeout(()=>{
      const gTab=document.querySelector('nav.tabs .tab[data-tab="games"]');
      if(gTab)gTab.click();
     },350);
    });
   }
  }catch{}
 }
})();
