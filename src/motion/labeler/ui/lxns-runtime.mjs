import {judgmentEngine} from './lxns-judgment.mjs';
import {hiSpeedToSpeedRow} from '../core/perspective-3d.mjs';
import {siteMedia,mediaVersion} from './site-media.mjs';

const online=typeof location!=='undefined'&&location.pathname.startsWith('/motion/');
let loading,generation;
async function loadRuntime(){
  if(online){
    if(!siteMedia?.core)return {ok:false,reason:'可在设置中导入 4401 素材'};
    const {modules,base,stages,localFetch}=siteMedia;
    return startEngine(modules.lxnsEngine,modules.lxnsPreview,modules.lxnsStage,modules.handRenderer,
      modules.audioSync,base,{stagesAvailable:stages},localFetch);
  }
  // Older running servers serve new static files immediately but lack the LXNS routes.
  const health=await fetch('/api/health');
  if(!health.headers.get('content-security-policy')?.includes('worker-src'))
    return {ok:false,reason:'当前打标台服务尚未加载落雪代理，请使用新版服务'};
  const manifest=await (await fetch('/api/studio/lxns/manifest')).json();
  if(!manifest.available)return {ok:false,reason:manifest.reason};
  const {modules}=manifest,base=new URL(manifest.assetsBase,location.href).href;
  const [core,preview,stage,hands,audioSync]=await Promise.all([
    import(modules.lxnsEngine.url),import(modules.lxnsPreview.url),
    import(modules.lxnsStage.url),import(modules.handRenderer.url),
    modules.audioSync?.url?import(modules.audioSync.url).catch(()=>null):null
  ]);
  return startEngine(core,preview,stage,hands,audioSync,base,manifest,window.fetch.bind(window));
}
async function startEngine(core,preview,stage,hands,audioSync,base,manifest,fetchImpl){
  const engine=core.createEngine({fetch:fetchImpl,createWorker(){
    try{return core.createWorker()}catch{return core.createInlineWorker()}
  }});
  const [pack,stagesIndex]=await Promise.all([engine.readNotePack(base),
    manifest.stagesAvailable?fetchImpl(base+'stages/stages.json').then(r=>r.ok?r.json():null).catch(()=>null):null]);
  const evaluateCamera=engine.createFieldCamera(engine.readFieldPack(pack));
  return {ok:true,preview,engine,api:{...stage,...hands},fetchImpl,base,stagesIndex,evaluateCamera,manifest,audioSync};
}
export function ensureLxnsRuntime(){
  if(generation!==mediaVersion){loading=null;generation=mediaVersion}
  return loading??=loadRuntime().catch(error=>({ok:false,reason:error.message})).then(runtime=>{
    if(!runtime.ok)loading=null;
    return runtime;
  });
}
const oneLine=v=>String(v??'').replace(/[\r\n]/g,' ');
export function buildLxchuContainer(doc,input,stagesIndex){
  const {diff,songId=999999,title,lv}=doc.chart,id=songId??999999;
  const stage=input?.stage??stagesIndex?.music?.[id]??1;
  const lines=['&format=lxchu/1','&id='+id,'&title='+oneLine(title),'&artist='+oneLine(input?.artist),'&stage='+stage];
  if(input?.weOrigin)lines.push('&we_origin='+input.weOrigin);
  lines.push('&lv_'+diff+'='+oneLine(lv||'14'),'&chart_'+diff+'=',doc.chartText||input.chartText);
  return lines.join('\n')+'\n';
}
async function jacket(id,signal){
  if(!Number.isInteger(id)||id===999999)return null;
  if(online)return siteMedia?.jacket(id)??null;
  try{
    const info=await (await fetch('/api/studio/music-info/'+id,{signal})).json();
    return info.jacketAvailable?info.jacketUrl:null;
  }catch{return null}
}

const SOUND_MODES=new Set(['all','judgments','guides','']);
export function cabinetController({canvas,deck,status,s,poseAt,draw,rate}){
  let key,seq=0,life,cabinet,runtime,lastJudgment,lastMs,frame,lost=false,failed=false;
  let audioCtx,sfxGain,sfxPlayer,sfxLibrary,sfxBytes,soundPromise=null;
  const sim={};
  const soundMode=()=>{
    if(s.view.muted)return '';
    const mode=s.view.sound??'all';
    return SOUND_MODES.has(mode)?mode:'all';
  };
  function context(){
    const shared=s.audio?.context?.()??s.audioContext;
    if(shared)return audioCtx=shared;
    const Ctor=globalThis.AudioContext||globalThis.webkitAudioContext;
    if(!Ctor)return null;
    return audioCtx??=s.audioContext=new Ctor({latencyHint:'interactive'});
  }
  async function ensureSound(){
    if(sfxPlayer||soundPromise||s.cabinetSound||online&&!siteMedia?.effects)return soundPromise;
    const ctx=context();
    if(!ctx||!cabinet)return;
    const current=cabinet,version=seq;
    soundPromise=(async()=>{
      try{
        if(ctx.state==='suspended')await ctx.resume().catch(()=>{});
        if(seq!==version)return;
        sfxGain??=s.sfxGain=ctx.createGain();
        sfxGain.gain.value=s.view.muted?0:s.view.volume;
        try{sfxGain.connect(ctx.destination)}catch{/* Already connected. */}
        const hostReady=await current.host?.ensureSound?.();
        if(seq!==version)return;
        if(hostReady){s.cabinetSound=true;return}
        const engine=runtime?.engine;
        if(!engine?.createSfxPlayer||!engine?.loadSfxLibrary)return;
        const bytes=sfxBytes??await (await runtime.fetchImpl(new URL('chunithm-sfx.bin',runtime.base))).arrayBuffer();
        const library=sfxLibrary??await engine.loadSfxLibrary(ctx,bytes);
        if(seq!==version)return;
        sfxBytes=bytes;sfxLibrary=library;
        const timeline=current.host?.timeline??current.timeline;
        if(timeline&&!sfxPlayer){
          sfxPlayer=engine.createSfxPlayer({context:ctx,destination:sfxGain,library,timeline});
          s.cabinetSound=true;
        }
      }catch{/* Preview host playback still runs when the local SFX graph is unavailable. */}
      finally{if(seq===version)soundPromise=null;}
    })();
    return soundPromise;
  }
  function syncSfx(anchor){
    if(sfxGain)sfxGain.gain.value=s.view.muted?0:s.view.volume;
    if(!sfxPlayer||!anchor)return;
    const mode=soundMode();
    const group=mode==='guides'?'guides':mode==='judgments'?'judgments':undefined;
    try{
      sfxPlayer.update({
        phase:s.playing&&mode?'playing':'paused',
        bufferSeconds:anchor.seconds,outputTime:(audioCtx?.currentTime??0)+(anchor.outputLatency??0),
        playbackRate:anchor.rate??rate()
      },mode==='all'?undefined:group);
    }catch{/* Host scheduling remains authoritative when the local player rejects a jump. */}
  }
  const visible=()=>s.view.viewMode==='stage3d';
  function show(text){
    // The fallback canvas remains fully interactive. Leave the loader/error
    // description available to assistive technology without covering notes.
    status.hidden=true;status.textContent=text;
    if(text)canvas.setAttribute('aria-describedby',status.id);
    else canvas.removeAttribute('aria-describedby');
  }
  function dispose(){
    seq++;life?.abort();life=null;
    s.cabinetSound=false;
    if(online&&!siteMedia?.core){runtime=null;sfxLibrary=null;sfxBytes=null}
    if(canvas.closest?.('#lxnsWrap'))canvas.closest('#lxnsWrap').dataset.renderer='local';
    cabinet?.dispose();cabinet=null;key=null;s.extraResults=null;lastJudgment=null;lastMs=undefined;
    sfxPlayer?.dispose?.();sfxPlayer=null;soundPromise=null;
    cancelAnimationFrame(frame);frame=null;
  }
  function failure(reason){
    dispose();failed=true;
    show('本地 3D · '+reason);
    invalidate();
  }
  function invalidate(){
    if(!frame&&visible())frame=requestAnimationFrame(()=>{frame=null;if(visible())draw()});
  }
  const identity=()=>s.doc.chart.chartKey+':'+s.doc.chart.chartTextSha256+':'+mediaVersion;
  function onChartChanged(){
    failed=false;
    if(key&&key!==identity())dispose();
  }
  async function mount(){
    key=identity();
    const id=++seq,{signal}=life=new AbortController(),{doc,input}=s;
    show('正在载入落雪 3D 舞台与双手…');
    try{
      const [rt,jacketUrl]=await Promise.all([ensureLxnsRuntime(),jacket(input?.weOrigin??doc.chart.songId,signal)]);
      if(id!==seq)return;
      if(!rt.ok){
        const messages={disabled:'Studio 代理已关闭且没有缓存',offline:'4399 未连接且没有缓存',missing_modules:'未找到完整的落雪模块'};
        return failure(messages[rt.reason]??rt.reason??'请使用新版打标台服务');
      }
      if(runtime!==rt){sfxLibrary=null;sfxBytes=null}
      runtime=rt;
      const {preview,api,engine,base,fetchImpl,manifest,stagesIndex}=rt;
      const next=await preview.mountCabinet({canvas,deck,api,engine:judgmentEngine(engine,s),base,fetchImpl,poseAt,signal,invalidate,
        raw:buildLxchuContainer(doc,input,stagesIndex),difficulty:doc.chart.diff,musicId:doc.chart.songId??999999,
        fallbackMeta:doc.chart,jacketUrl,durationSeconds:doc.chart.durationMs/1000,speedRow:hiSpeedToSpeedRow(s.view.hiSpeed),
        enableStages:!!manifest.stagesAvailable,forceSoftwareStage:true,maxUnits:120,stageTimeoutMs:12000});
      if(id!==seq){next.dispose();return}
      cabinet=next;
      if(canvas.closest?.('#lxnsWrap'))canvas.closest('#lxnsWrap').dataset.renderer='lxns';
      void ensureSound();
      show('');
      if(visible())draw();
    }catch(error){if(id===seq)failure(error.message)}
  }
  function render(dragging){
    if(lost||failed)return null;
    if(!key)void mount();
    if(!cabinet)return null;
    try{
      const row=hiSpeedToSpeedRow(s.view.hiSpeed);
      const force=lastJudgment!==s.judgment||!!s.anchor||row!==cabinet.host.speedRow;
      if(row!==cabinet.host.speedRow)cabinet.host.setSpeed(row);
      const anchor=s.audio?.sfxAnchor?.()??null;
      if(!sfxPlayer)void ensureSound();
      syncSfx(anchor);
      cabinet.render(sim,s.now,{playing:s.playing,dragging,rate:rate(),force,
        scrubbed:!s.playing&&lastMs!==undefined&&lastMs!==s.now,sound:soundMode(),
        anchor,sfxAnchor:anchor,opacity:.92,showFingerLabels:true});
      lastJudgment=s.judgment;lastMs=s.now;
      return runtime.evaluateCamera(canvas.width,canvas.height).viewProjection;
    }catch(error){failure(error.message);return null}
  }
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();lost=true;dispose();show('本地 3D · 等待 WebGL2 恢复');invalidate();
  });
  canvas.addEventListener('webglcontextrestored',()=>{lost=failed=false;invalidate()});
  window.addEventListener('pagehide',dispose);
  window.addEventListener('pageshow',e=>{if(e.persisted)invalidate()});
  return {render,onChartChanged,get loading(){return !failed&&!lost&&!cabinet},retry(){failed=false},
    silence(){sfxPlayer?.pause?.();cabinet?.host?.stop?.()}};
}
