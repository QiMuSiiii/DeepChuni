import {clamp} from '../core/interp.mjs';
import {saveViewState} from './view-state.mjs';

export function stepAudioClock({currentMs,durationMs},{elapsedMs,rate=1,offsetMs=0,hasSource,muted,audio}){
  const elapsed=Math.max(0,elapsedMs),predicted=currentMs+elapsed*rate;
  let next=predicted;
  if(hasSource&&!muted&&!audio.paused&&!audio.seeking&&audio.readyState>=2&&Number.isFinite(audio.currentTime)&&
     currentMs+offsetMs>=0&&(!Number.isFinite(audio.duration)||currentMs+offsetMs<audio.duration*1000)){
    const measured=audio.currentTime*1000-offsetMs,error=predicted-measured;
    const smoothed=measured+clamp(error*Math.exp(-elapsed/48),-12,12);
    next=Math.abs(error)>45||measured<currentMs-12?measured:Math.max(currentMs,smoothed);
  }
  return clamp(next,0,durationMs);
}

export function fallbackSfxAnchor({ms=0,rate=1,offsetMs=0,playing=false,muted=false,audio=null,context=null}={}){
  const outputLatency=(context?.outputLatency??0)+(context?.baseLatency??0);
  const media=Number.isFinite(audio?.currentTime)?audio.currentTime:null;
  const seconds=media!=null?(media-offsetMs/1000):ms/1000;
  return {seconds,rate,offsetMs,playing:!!playing&&!muted,muted:!!muted,
    audioTime:media,outputLatency,currentMs:seconds*1000};
}

export function anchorFromClock(clock,fallback){
  try{
    const anchor=clock?.sfxAnchor?.();
    if(anchor&&Number.isFinite(anchor.seconds))return anchor;
  }catch{/* A missing 4399 clock falls back to the local chart time. */}
  return fallback;
}

export async function loadStudioAudioSync(fetchImpl=globalThis.fetch){
  try{
    const manifest=await (await fetchImpl('/api/studio/lxns/manifest')).json();
    const url=manifest?.modules?.audioSync?.url;
    if(!manifest?.available||!url)return null;
    return await import(url);
  }catch{return null}
}

function clockMs(clock){
  const value=clock?.currentMs;
  return Number.isFinite(value)?value:null;
}

export function audioController(s,request,deps={}){
  const AudioCtor=deps.Audio??globalThis.Audio;
  const AudioCtx=deps.AudioContext??globalThis.AudioContext??globalThis.webkitAudioContext;
  const fetchImpl=deps.fetch??globalThis.fetch;
  const loadSync=deps.loadStudioAudioSync??(()=>loadStudioAudioSync(fetchImpl));
  const $=deps.$??(id=>document.getElementById(id));
  const audio=new AudioCtor(),view=s.view;
  let generation=0,blob,hasSource=false,rate=1,blocked=false,sourceUrl=null;
  let audioSync=null,clock=null,clockPromise=null,audioCtx=null,decoded=null;
  function status(key,text){
    $('audioStatus').dataset.state=key;
    $('audioStatus').textContent=$('audioStatus').title=text;
    $('loadAudio').title=text+' · 选择本地音频';
  }
  function context(){
    if(!AudioCtx)return null;
    if(!audioCtx||audioCtx.state==='closed')audioCtx=new AudioCtx({latencyHint:'interactive'});
    s.audioContext=audioCtx;
    return audioCtx;
  }
  function hasClockBuffer(){
    return Boolean(decoded||clock?.getSyncDiagnostics?.()?.hasAudioBuffer);
  }
  function pauseHtmlAudio(){
    if(!audio.paused)audio.pause();
  }
  function syncClock(ms,force){
    if(!clock)return;
    const target=Number.isFinite(ms)?ms:s.now;
    if(force)clock.seek?.(target);
    if(s.playing){
      context()?.resume?.().catch(()=>{});
      if(!clock.isPlaying)clock.play?.();
    }else{
      clock.pause?.();
    }
    if(hasClockBuffer())pauseHtmlAudio();
  }
  async function ensureClock(){
    if(clock)return clock;
    if(clockPromise)return clockPromise;
    clockPromise=(async()=>{
      try{
        audioSync??=await loadSync();
        if(!audioSync?.createAudioMasterClock)return null;
        const created=audioSync.createAudioMasterClock({offsetMs:view.audioOffsetMs,sampleRate:48000});
        pauseHtmlAudio();
        created.attachAudioElement?.(audio);
        created.setOffsetMs?.(view.audioOffsetMs);
        created.setPlaybackRate?.(rate);
        created.setVolume?.(view.volume,view.muted);
        created.seek?.(s.now);
        clock=created;
        s.audioClock=clock;
        if(s.playing){
          context()?.resume?.().catch(()=>{});
          clock.play?.();
        }
        return clock;
      }finally{
        clockPromise=null;
      }
    })();
    return clockPromise;
  }
  async function attachDecoded(url,token){
    const ctx=context(),master=await ensureClock();
    if(!ctx||!master?.attachAudioBuffer||!url||token!==generation)return;
    try{
      if(ctx.state==='suspended')await ctx.resume().catch(()=>{});
      const bytes=await (await fetchImpl(url)).arrayBuffer();
      if(token!==generation)return;
      const nextDecoded=await ctx.decodeAudioData(bytes.slice(0));
      if(token!==generation)return;
      decoded=nextDecoded;
      pauseHtmlAudio();
      master.attachAudioBuffer(ctx,decoded);
      master.setOffsetMs?.(view.audioOffsetMs);
      master.setPlaybackRate?.(rate);
      master.setVolume?.(view.volume,view.muted);
      pauseHtmlAudio();
    }catch{
      if(token===generation)decoded=null;
    }
  }
  function clear(){
    generation++;hasSource=blocked=false;sourceUrl=null;decoded=null;
    clock?.pause?.();clock?.detachAudioBuffer?.();
    audio.pause();audio.removeAttribute('src');audio.load();
    if(blob)URL.revokeObjectURL(blob);
    blob=null;status('none',deps.localMedia?'未配乐':'无音频');
  }
  function setRate(){
    rate=parseFloat($('rate').value);
    s.muni?.controls();
    audio.preservesPitch=true;
    if('webkitPreservesPitch' in audio)audio.webkitPreservesPitch=true;
    audio.playbackRate=rate;
    clock?.setPlaybackRate?.(rate);
  }
  function alignFallback(ms,force){
    if(clock)return syncClock(ms,force);
    if(!hasSource||audio.readyState===0||!Number.isFinite(audio.duration))return;
    const t=(ms+view.audioOffsetMs)/1000;
    const play=s.playing&&!view.muted&&t>=0&&t<audio.duration-.05;
    if(!play&&!audio.paused)audio.pause();
    const resume=play&&audio.paused&&!audio.seeking&&!blocked;
    if(force||resume)audio.currentTime=clamp(t,0,audio.duration);
    if(resume){
      const token=generation;
      context()?.resume?.().catch(()=>{});
      audio.play().catch(e=>{
        if(token===generation&&e.name!=='AbortError')blocked=true;
      });
    }
  }
  const seek=ms=>{
    if(s.muni?.active())return s.muni.seek(ms);
    blocked=false;if(clock)syncClock(ms,true);else alignFallback(ms,true);
  };
  audio.onloadedmetadata=()=>{
    setRate();
    if(clock){
      if(!hasClockBuffer())syncClock(s.now,true);
      else pauseHtmlAudio();
    }else{
      seek(s.now);
    }
  };
  audio.onerror=()=>{if(hasSource&&audio.error)clear()};
  function use(url,key,text){
    hasSource=true;sourceUrl=url;decoded=null;
    clock?.pause?.();clock?.detachAudioBuffer?.();
    pauseHtmlAudio();
    audio.preload='auto';audio.src=url;audio.load();setRate();status(key,text);
    const token=generation;
    void ensureClock().then(()=>attachDecoded(url,token));
  }
  async function load(origin,songId){
    clear();
    if(deps.localMedia){
      for(const id of [origin,songId]){
        const file=deps.localMedia(id);
        if(file){blob=URL.createObjectURL(file);return use(blob,'local',file.name)}
      }
      return;
    }
    const token=generation;
    for(const id of new Set([origin,songId])){
      if(!Number.isInteger(id)||id<1||id>999999)continue;
      status('loading','探测音频…');
      const info=await request('/api/studio/music-info/'+id).catch(()=>null);
      if(token!==generation)return;
      if(info?.available)return use(info.url,'ready',info.source==='lxns'?'落雪音频':'4399 音频');
    }
    status('none','无音频');
  }
  $('loadAudio').onclick=()=>$('audioFile').click();
  $('audioFile').onchange=e=>{
    const file=e.target.files[0];if(!file)return;
    if(s.muni?.active()){e.target.value='';return s.muni.setLocalAudio(file)}
    clear();blob=URL.createObjectURL(file);use(blob,'local',file.name);e.target.value='';
  };
  function controls(){
    s.muni?.controls();
    $('volume').value=view.volume;
    $('audioOffset').value=view.audioOffsetMs;
    if(clock){
      clock.setVolume?.(view.volume,view.muted);
      clock.setOffsetMs?.(view.audioOffsetMs);
    }else{
      audio.volume=view.volume;
      audio.muted=view.muted;
    }
    if(s.sfxGain)s.sfxGain.gain.value=view.muted?0:view.volume;
    $('mute').textContent=view.muted?'🔇':'🔊';
    $('mute').setAttribute('aria-pressed',view.muted);
  }
  controls();setRate();status('none','无音频');
  void ensureClock();
  $('mute').onclick=()=>{view.muted=!view.muted;controls();seek(s.now);saveViewState(view)};
  $('volume').oninput=e=>{view.volume=+e.target.value;controls();saveViewState(view,true)};
  $('audioOffset').onchange=e=>{
    view.audioOffsetMs=clamp(Math.round(+e.target.value/5)*5,-500,500);
    controls();seek(s.now);saveViewState(view);e.target.blur();
  };
  $('rate').onchange=setRate;
  function sfxAnchor(){
    return anchorFromClock(clock,fallbackSfxAnchor({
      ms:s.now,rate,offsetMs:view.audioOffsetMs,playing:s.playing,muted:view.muted,audio:hasSource?audio:null,context:audioCtx
    }));
  }
  s.audio={sfxAnchor,clock:()=>clock,context,sourceUrl:()=>sourceUrl};
  return {load,seek,sfxAnchor,resetSync(){
    clear();clock=null;s.audioClock=null;audioSync=null;void ensureClock();
  },pause(){s.muni?.pause();clock?.pause?.();pauseHtmlAudio()},step(elapsedMs){
    if(s.muni?.active())return s.muni.position();
    if(clock){
      if(s.playing&&!clock.isPlaying){
        context()?.resume?.().catch(()=>{});
        clock.play?.();
      }
      const tick=clock.tick??clock.step;
      let next=null;
      try{
        const stepped=typeof tick==='function'?tick.call(clock,elapsedMs,s.now):null;
        next=Number.isFinite(stepped)?stepped:clockMs(clock);
      }catch{next=clockMs(clock)}
      if(hasClockBuffer())pauseHtmlAudio();
      if(Number.isFinite(next)){
        return clamp(next,0,s.doc.chart.durationMs);
      }
    }
    const next=stepAudioClock({currentMs:s.now,durationMs:s.doc.chart.durationMs},
      {audio,hasSource,muted:view.muted,offsetMs:view.audioOffsetMs,rate,elapsedMs});
    alignFallback(next,false);
    return next;
  }};
}
