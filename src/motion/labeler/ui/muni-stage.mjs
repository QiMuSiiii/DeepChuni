import {buildMuniReplay} from '../core/muni-replay.mjs';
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
export async function openPublishedChart(charts,base,chart,signal){
  const id=chart.songId;
  if(!Number.isInteger(id)||id<=0||id>9999)throw Error('未收录该曲');
  const song=await charts.loadSong(base,id,signal);
  const row=song.charts.find(c=>c.difficulty===chart.diff);
  const revision=row?.revisions.at(-1)?.revision;
  // ChartViewer normally chooses the closest difficulty when a song is
  // missing a chart. A label editor must never replay a neighbouring chart.
  if(+song.id!==id||!revision)throw Error('该难度未发布');
  const data=await charts.loadChart({baseUrl:base+'/charts',getKey:charts.keyFrom('/api/chart-key')},row.id,revision,signal);
  const music=typeof song.music==='string'&&/^\d{4}$/.test(song.music)?'/chart-kit/music/'+song.music+'.mp3':null;
  return {data,music,revision};
}

const playOptions=speed=>({speed,inputRateHz:120,mirror:false,trackSkip:'OFF',fieldWallLevel:0,
  showJusticeHeaven:false,judgeDisplayMode:'ALL',fastLateMode:'ALL',
  guideSeVolume:5,tapSeVolume:5,exTapSeVolume:5,slideHoldSeVolume:5,airSeVolume:5,flickSeVolume:5});

export function muniStage(version,s,{draw,pause,rate}){
  const base='/chart-kit/'+version;
  const el=id=>document.getElementById(id);
  const wrap=el('lxnsWrap'),canvas=el('official-screen'),output=el('audioStatus');
  const hud=el('stageHudCanvas'),toggle=el('stageHud');
  canvas.setAttribute('aria-label','MuniPlay 谱面预览');
  el('openMedia').textContent='播放设置';
  el('openMedia').title='音量、配乐和偏移';
  el('openMedia').onclick=()=>el('settings').showModal();
  el('mediaPanel').hidden=true;
  let player,boot,life,doc,ready=false,speed,offset=0,sound=false,loading=false;
  const active=()=>ready&&s.doc===doc;
  toggle.checked=s.view.stageHud!==false;
  toggle.onchange=()=>{
    s.view.stageHud=toggle.checked;saveViewState(s.view);
    player?.setArcadeHudVisible(toggle.checked);
    hud.hidden=!active()||!toggle.checked;
  };
  function status(text,detail=text){
    el('stageHudLabel').hidden=!active();
    hud.hidden=!active()||!toggle.checked;
    output.textContent=text;output.title=detail;
    el('loadAudio').disabled=loading;
    el('loadAudio').title='替换当前配乐';
    output.dataset.state=active()?'ready':loading?'loading':'none';
    wrap.dataset.renderer=active()?'muni':'builtin';
  }
  async function initialize(){
    const [charts,{MuniPlayer,loadGameAssetPack}]=await Promise.all([
      import(base+'/sdk/chart.js'),import(base+'/sdk/player.js')
    ]);
    const assets=base+'/assets';
    const pack=await loadGameAssetPack(assets,{streamWebGL:true});
    const instance=new MuniPlayer(canvas,{
      mode:'play',enableCanvasPointer:false,enableKeyboard:false,autoResult:false,
      songIntro:false,hudCanvas:hud,arcadeHudVisible:toggle.checked,hudPlayerProfile:{playerName:'标记回放'},
      aspectMode:'locked-16-9',locale:'zh-CN',
      playOptions:playOptions(s.view.hiSpeed),fieldInfoMode:'COMBO',fieldWallId:'0001'
    });
    try{
      if(pack)instance.setAssetPack(pack);
      instance.setArcadeHudVisible(toggle.checked);
      instance.setAutoResult(false);
      if(pack?.manifest.seManifest){
        try{
          sound=!!await instance.loadSePackManifest(assets+'/'+pack.manifest.seManifest);
        }catch{sound=false}
      }
      instance.on('ended',()=>{if(active()&&s.playing)pause()});
      player=instance;
      return charts;
    }catch(error){instance.destroy();throw error}
  }
  function fail(message){
    player?.pause();
    loading=ready=false;
    status('内置预览',message+'，使用内置判定和手元');
    s.judgedSynth=null;
    draw();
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
  function adjudicate(){
    if(!active())return null;
    try{
      updateSpeed();
      const {replay,judgment}=buildMuniReplay(player,s);
      player.setMode('replay',replay);
      speed=null;updateSpeed();controls();
      player.seek(s.now);
      return judgment;
    }catch(error){
      player.pause();ready=false;
      status('内置预览',error.message+'，使用内置判定');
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
    life?.abort();player?.pause();
    const current=life=new AbortController(),signal=current.signal;
    const chart=(doc=s.doc).chart;
    loading=true;ready=false;
    status('载入预览…');
    const timeout=setTimeout(()=>{
      if(life!==current)return;
      current.abort();fail('站内预览加载超时');
    },30000);
    try{
      const sdk=await (boot??=initialize().catch(error=>{boot=null;throw error}));
      signal.throwIfAborted();
      const {data,music}=await openPublishedChart(sdk,base,chart,signal);
      signal.throwIfAborted();
      if(!matchesGeometry(data,s))throw Error('预览与标记谱面版本不同');
      let hasMusic=!!music;
      try{await player.load(data,music,signal)}
      catch(e){
        if(signal.aborted||!music)throw e;
        hasMusic=false;await player.load(data,null,signal);
      }
      signal.throwIfAborted();
      offset=data.header.waveOffsetMs??0;
      if(player.setHudSongInfo){
        const lv=String(chart.lv??'');
        const level=parseInt(lv,10)||Math.floor(data.header.level??0);
        player.setHudSongInfo({title:chart.title,artist:chart.artist||data.header.artist||'',
          level,levelDisplay:lv,levelDecimal:lv.includes('+')?50:0});
        const jacket=new Image();
        jacket.onload=()=>{if(life===current&&active())player.setHudSongInfo({jacketImage:jacket})};
        jacket.src='/jacket/'+chart.songId;
      }
      loading=false;ready=true;speed=null;
      const local=!location.pathname.startsWith('/motion/');
      status(hasMusic?(local?'本机配乐':'站内试听'):'仅音效',hasMusic?
        (local?'MuniPlay · 本机配乐':'MuniPlay · 谱面查看同源配乐'):'当前版本没有可用的试听配乐');
      s.judgedSynth=null;
      draw();
      if(s.playing)play();
    }catch(e){
      if(life===current&&!signal.aborted)fail(e.message);
    }finally{clearTimeout(timeout)}
  }
  async function setLocalAudio(file){
    if(!active())return;
    const current=life;
    pause();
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
    life?.abort();player?.destroy();player=null;ready=false;
  });
  return {open,active,adjudicate,controls,seek,position,projection,setLocalAudio,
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
