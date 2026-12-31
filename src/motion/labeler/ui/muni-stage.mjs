import {saveViewState} from './view-state.mjs';

// DeepChuni publishes a single immutable preview SDK. Never resolve player
// code from a chart title, an imported module, or an arbitrary remote URL.
export async function previewVersion(){
  try{
    const r=await fetch('/api/motion-labels/preview',{cache:'no-store',signal:AbortSignal.timeout(6000)});
    if(!r.ok)return null;
    const {ok,version}=await r.json();
    return ok&&typeof version==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(version)?version:null;
  }catch{return null}
}
export async function openPublishedChart(charts,base,chart,signal,onSong){
  const id=chart.songId;
  if(!Number.isInteger(id)||id<=0||id>9999)throw Error('未收录该曲');
  const song=await charts.loadSong(base,id,signal);
  const row=song.charts.find(c=>c.difficulty===chart.diff);
  const revision=row?.revisions.at(-1)?.revision;
  // ChartViewer normally chooses the closest difficulty when a song is
  // missing a chart. A label editor must never replay a neighbouring chart.
  if(+song.id!==id||!revision)throw Error('该难度未发布');
  onSong?.(song,row);
  const data=await charts.loadChart({baseUrl:base+'/charts',getKey:charts.keyFrom('/api/chart-key')},row.id,revision,signal);
  const music=typeof song.music==='string'&&/^\d{4}$/.test(song.music)?'/chart-kit/music/'+song.music+'.mp3':null;
  return {data,music,revision};
}

const playOptions=speed=>({speed,inputRateHz:120,mirror:false,trackSkip:'OFF',fieldWallLevel:0,
  showJusticeHeaven:false,judgeDisplayMode:'ALL',fastLateMode:'ALL',
  guideSeVolume:5,tapSeVolume:5,exTapSeVolume:5,slideHoldSeVolume:5,airSeVolume:5,flickSeVolume:5});

export function muniStage(version,s,{draw,pause,rate,refreshReplay}){
  const base='/chart-kit/'+version;
  const native=version==='d5fabac-20261231-dev-0eb2eb46'||version==='d5fabac-local';
  const sdkRoot=base+(native?'/sdk/preview-01e1c70ec2c2c673':'/sdk');
  const el=id=>document.getElementById(id);
  const wrap=el('lxnsWrap'),canvas=el('official-screen'),output=el('audioStatus');
  const hud=el('stageHudCanvas'),toggle=el('stageHud');
  canvas.setAttribute('aria-label','MuniPlay 谱面预览');
  el('openMedia').textContent='播放设置';
  el('openMedia').title='音量、配乐和偏移';
  el('openMedia').onclick=()=>el('settings').showModal();
  el('mediaPanel').hidden=true;
  let player,boot,life,doc,ready=false,speed,offset=0,sound=false,loading=false;
  let sdk,plain,visual,stageId,staged,prepared,sceneTask,sceneRequest=0,scored=false,musicSeq=0;
  const stage=el('stageScene'),sceneLabel=el('stageSceneLabel');
  const active=()=>ready&&scored&&s.doc===doc;
  const available=()=>ready&&s.doc===doc;
  const showHud=()=>toggle.checked&&(!native||!!visual?.hudLayout);
  const repaintHud=()=>{
    player?.setArcadeHudVisible(showHud());
    hud.hidden=!active()||!showHud();
  };
  stage.checked=s.view.stageScene!==false;
  stage.onchange=()=>{
    s.view.stageScene=stage.checked;saveViewState(s.view);void enhance();
  };
  toggle.checked=s.view.stageHud!==false;
  toggle.onchange=()=>{
    s.view.stageHud=toggle.checked;saveViewState(s.view);
    repaintHud();draw();
    if(native&&toggle.checked&&!visual?.hudLayout)void enhance();
  };
  function status(text,detail=text){
    el('stageHudLabel').hidden=!active();
    hud.hidden=!active()||!showHud();
    sceneLabel.hidden=!active()||!native||!stageId;
    output.textContent=text;output.title=detail;
    el('loadAudio').disabled=loading;
    el('loadAudio').title='替换当前配乐';
    output.dataset.state=active()?'ready':loading?'loading':'none';
    wrap.dataset.renderer=active()?'muni':s.synth?'builtin':'loading';
  }
  function modules(){
    return sdk??=Promise.all([import(sdkRoot+'/chart.js'),import(sdkRoot+'/player.js')])
      .catch(error=>{sdk=null;throw error});
  }
  // Start the immutable chart request alongside the local solver. Loading a
  // second song cancels only that warm-up, never the current live player.
  function prepare(songId,diff){
    if(!Number.isInteger(songId))return;
    const key=songId+'-'+diff;
    if(prepared?.key===key)return;
    prepared?.controller.abort();
    const controller=new AbortController(),chart={songId,diff},item={key,controller};
    item.task=modules().then(([charts])=>openPublishedChart(charts,base,chart,controller.signal,(song,row)=>{
      item.stageId=charts.songStage?.(song,diff)?.id??null;
      item.artist=song.artist;item.level=row.level;
    })).catch(error=>({error}));
    prepared=item;
    void bootPlayer().catch(()=>{});
  }
  function bootPlayer(){
    return boot??=initialize().catch(error=>{boot=null;throw error});
  }
  async function initialize(){
    const [,{MuniPlayer,loadGameAssetPack}]=await modules();
    const assets=base+'/assets';
    const pack=plain=await loadGameAssetPack(assets,{streamWebGL:true});
    const instance=new MuniPlayer(canvas,{
      mode:'play',enableCanvasPointer:false,enableKeyboard:false,autoResult:false,
      songIntro:false,hudCanvas:hud,arcadeHudVisible:showHud(),
      aspectMode:'locked-16-9',locale:'zh-CN',
      playOptions:playOptions(s.view.hiSpeed),fieldInfoMode:'COMBO',fieldWallId:'0001'
    });
    try{
      if(pack)instance.setAssetPack(pack);
      instance.setArcadeHudVisible(showHud());
      instance.setAutoResult(false);
      if(pack?.manifest.seManifest){
        Promise.resolve(instance.loadSePackManifest(assets+'/'+pack.manifest.seManifest))
          .then(ok=>{if(instance===player)sound=!!ok}).catch(()=>{});
      }
      instance.on('ended',()=>{if(active()&&s.playing)pause()});
      player=instance;
      return instance;
    }catch(error){instance.destroy();throw error}
  }
  function installPack(pack,id){
    // WebGL retains the previous scene until the replacement finishes.
    // A pack with no stage never supplies a replacement scene.
    if(!id&&staged)player.getRenderer().setAssetPack?.(null);
    player.setAssetPack(pack);
    player.setStageId(id);
    staged=id;
    visual=pack===plain?null:pack;
  }
  // The native scene and arcade UI are optional, large visual assets. They
  // cannot block the score, transport, soundtrack, touch labels or saving.
  async function enhance(){
    if(!native||!available()||!plain)return;
    const request=++sceneRequest,current=life,id=stage.checked?stageId:null;
    const valid=()=>request===sceneRequest&&life===current&&!current.signal.aborted&&available();
    const label=el('stageHudLabel');
    const wantHud=toggle.checked;
    const reset=()=>{
      installPack(plain,null);repaintHud();
    };
    sceneTask?.abort();sceneTask=new AbortController();
    sceneLabel.dataset.load=label.dataset.load='loading';
    try{
      if(!id&&!wantHud){reset();return}
      if(visual&&staged===id&&(!wantHud||visual.hudLayout)){repaintHud();return}
      const [,{previewPack}]=await modules();
      if(!valid())return;
      const signal=sceneTask.signal;
      const load=(stage,hud)=>previewPack(plain,'arcade-5a5d60d68c8fd54b',stage,hud,signal);
      let pack=await load(id,wantHud).catch(()=>null);
      if(!valid())return;
      if(!pack&&id&&wantHud)pack=await load(null,true);
      if(!valid())return;
      if(!pack)throw Error('未载入原生舞台');
      const actual=pack.stageScenes?.[id]?id:null;
      installPack(pack,actual);
      await player.getRenderer().whenStageReady?.();
      if(valid()){repaintHud();draw()}
    }catch{if(valid())reset()}
    finally{
      if(valid()){
        sceneLabel.dataset.load=id&&staged!==id?'error':'ready';
        label.dataset.load=wantHud&&!showHud()?'error':'ready';
        sceneLabel.title=id&&staged!==id?'舞台未载入，重新勾选可重试':'显示本曲的 MuniPlay 舞台';
        label.title=wantHud&&!showHud()?'HUD 未载入，重新勾选可重试':'显示曲目、实时判定、分数和连击';
      }
    }
  }
  function fail(message){
    player?.pause();
    loading=ready=false;
    status('内置预览',message+'，使用内置判定和手元');
    refreshReplay();draw();
  }
  function controls(){
    if(!active())return;
    const audio=player.getAudioEngine(),gain=s.view.muted?0:s.view.volume;
    audio.setBgmVolume(gain);audio.setMasterSeVolume(gain);
    audio.setMusicOffsetMs(offset+s.view.audioOffsetMs);
    if(audio.getPlaybackRate()!==rate())player.setPlaybackRate(rate());
  }
  function updateSpeed(){
    if(active()&&speed!==s.view.hiSpeed){
      speed=s.view.hiSpeed;
      player.setPresentationOptions({speed});
    }
  }
  async function adjudicate(valid){
    if(!available())return null;
    const current=life;
    try{
      const engine=native&&version!=='d5fabac-local'?sdkRoot+'/chunks/engine-hLlUEXjW.js':null;
      const {replay,judgment}=await s.motion.judge(player,engine);
      if(!valid()||life!==current||!available())return null;
      const first=!scored;
      player.setMode('replay',replay);
      scored=true;speed=null;updateSpeed();controls();
      // setMode seeks a paused or playing replay to its current time.
      // Re-seeking the same frame would replay the entire intro twice.
      if(first||!['playing','paused'].includes(player.getState())||
          Math.abs(player.getAudioEngine().getMediaMs()-s.now)>.5)player.seek(s.now);
      if(first){
        loading=false;
        status(output.textContent,output.title);
        void enhance();
        if(s.playing)play();
      }
      return judgment;
    }catch(error){
      if(valid()&&life===current){
        player.pause();ready=loading=false;
        status('内置预览',error.message+'，使用内置判定');
      }
      return null;
    }
  }
  function play(){
    if(!active())return;
    const current=life;
    player.play().catch(()=>{if(life===current&&active())fail('播放器启动失败')});
  }
  function seek(ms){
    if(!active())return;
    controls();player.seek(ms);
    if(s.playing&&player.getState()!=='playing')play();
  }
  async function open(){
    life?.abort();sceneTask?.abort();player?.pause();scored=false;
    const current=life=new AbortController(),signal=current.signal;
    const chart=(doc=s.doc).chart;
    loading=true;ready=false;
    status('载入预览…');
    const timeout=setTimeout(()=>{
      if(life!==current)return;
      current.abort();fail('站内预览加载超时');
    },30000);
    try{
      if(!Number.isInteger(chart.songId))throw Error('未收录该曲');
      prepare(chart.songId,chart.diff);
      const item=prepared;prepared=null;
      signal.addEventListener('abort',()=>item.controller.abort(),{once:true});
      const [,packet]=await Promise.all([bootPlayer(),item.task]);
      signal.throwIfAborted();
      if(packet.error)throw packet.error;
      const {data,music}=packet;
      if(!matchesGeometry(data,s))throw Error('预览与标记谱面版本不同');
      stageId=item.stageId;
      if(visual&&staged!==(stage.checked?stageId:null)){
        installPack(plain,null);repaintHud();
      }
      await player.load(data,null,signal);
      signal.throwIfAborted();
      offset=data.header.waveOffsetMs??0;
      if(player.setHudSongInfo){
        const lv=String(chart.lv||item.level||'');
        const level=parseInt(lv,10)||Math.floor(data.header.level??0);
        player.setHudSongInfo({title:chart.title,artist:chart.artist||item.artist||data.header.artist||'',
          difficultyId:chart.diff,difficultyName:['EXPERT','MASTER','ULTIMA'][chart.diff-2],
          level,levelDisplay:lv,levelDecimal:lv.includes('+')?50:0});
        const jacket=new Image();
        jacket.onload=()=>{if(life===current&&available())player.setHudSongInfo({jacketImage:jacket})};
        jacket.src='/jacket/'+chart.songId;
      }
      ready=true;speed=null;
      status(music?'载入配乐…':'仅音效');
      refreshReplay();
      if(music){
        const seq=++musicSeq;
        const local=!location.pathname.startsWith('/motion/');
        player.getAudioEngine().loadBgm(music,signal).then(()=>{
          if(life!==current||signal.aborted||seq!==musicSeq||!available())return;
          status(local?'本机配乐':'站内试听',local?'MuniPlay · 本机配乐':'MuniPlay · 谱面查看同源配乐');
          if(active()){player.pause();seek(s.now)}
        }).catch(()=>{if(life===current&&seq===musicSeq&&available())status('仅音效','当前版本没有可用的试听配乐')});
      }
    }catch(e){
      if(life===current&&!signal.aborted)fail(e.message);
    }finally{clearTimeout(timeout)}
  }
  async function setLocalAudio(file){
    if(!active())return;
    const current=life;
    musicSeq++;pause();
    try{
      await player.getAudioEngine().loadBgm(file,current.signal);
      if(current!==life)return;
      controls();seek(s.now);status(file.name);
    }catch{if(current===life)status('仅音效','音频不可用')}
  }
  function position(){
    const ms=player.getAudioEngine().getMediaMs();
    return Number.isFinite(ms)?Math.min(s.playbackEndMs,Math.max(0,ms)):s.now;
  }
  function projection(){
    updateSpeed();
    const vp=player.getRenderer().camera?.viewProj;
    if(vp?.length===16)return Array.from({length:16},(_,i)=>vp[(i%4)*4+(i>>2)]);
    return undefined;
  }
  window.addEventListener('pagehide',e=>{
    if(e.persisted){player?.pause();return}
    prepared?.controller.abort();sceneTask?.abort();life?.abort();player?.destroy();player=null;ready=false;
  });
  return {prepare,open,active,available,adjudicate,controls,seek,position,projection,setLocalAudio,
    get hudVisible(){return active()&&showHud()},
    get loading(){return loading},get sound(){return active()&&sound},pause(){player?.pause()}};
}

// Attached AIRs and long-note ticks are represented differently. Compare
// ground heads by their actual lanes and nominal times rather than array IDs.
export function matchesGeometry(data,s){
  const ref=new Map();
  for(const p of s.activeNotes){
    if(!['tap','hold','slide','flick'].includes(p.kind))continue;
    const key=p.kind+'/'+p.l+'/'+(p.r-p.l+1);
    if(!ref.has(key))ref.set(key,[]);
    ref.get(key).push(p.ms);
  }
  const expected=[...ref.values()].reduce((sum,times)=>sum+times.length,0);
  let total=0,hits=0;
  for(const n of data.notes){
    if(!['TAP','EXTAP','HOLD','SLIDE','FLICK'].includes(n.kind))continue;
    total++;
    const kind=n.kind==='EXTAP'?'tap':n.kind.toLowerCase();
    const times=ref.get(kind+'/'+n.lane+'/'+n.width);
    const index=times?.findIndex(t=>Math.abs(t-n.msec)<3)??-1;
    if(index>=0){times.splice(index,1);hits++}
  }
  return hits>0&&hits===total&&hits===expected;
}
