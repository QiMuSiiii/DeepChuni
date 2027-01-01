import {loadLabelDocument} from './core/prefill.mjs';
import {noteList,loopFor} from './ui/note-list.mjs';
import {quickActions} from './ui/quick-actions.mjs';
import {workbench} from './ui/workbench.mjs';
import {mobileWorkbench} from './ui/mobile.mjs';
import {siteMode,siteRequest,siteWorkspace,sharedNote,warmPacket,playbackDocument} from './ui/site.mjs';
import {validateLabelDocument,statistics,sections,verified,sustained,splitRelay,splitSegment} from './core/schema.mjs';
import {clamp} from './core/interp.mjs';
import {nearestRelay,relayCandidates} from './core/relays.mjs';
import {prepareMotion,warmMotion} from './ui/motion-session.mjs';
import {summarize} from './core/judgment.mjs';
import {judgmentSteps,neighbors} from './core/judgment-steps.mjs';
import {dt} from '../air-physics/air-sensor-refined.mjs';
import {catalogModal} from './ui/catalog-modal.mjs';
import {audioController} from './ui/audio-controller.mjs';
import {createTapFeedback} from './ui/tap-feedback.mjs';
import {muniStage,previewVersion} from './ui/muni-stage.mjs';
import {setupMedia,siteMedia} from './ui/site-media.mjs';
import {gestures} from './core/schema.mjs';
import {chartCanvas,copyPreset,presetStroke} from './ui/chart-canvas.mjs';
import {wristCanvas} from './ui/wrist-canvas.mjs';
import {handPreview} from './ui/hand-preview.mjs';
import {inspector,command} from './ui/inspector.mjs';
import {mark,reviewNotes,verificationTarget,reviewThroughTarget,confirmReviewThrough,
  normalizeAirHands,noteTransaction,restoreNotes} from './core/note-edits.mjs';
import {progressPanel,timecode} from './ui/progress-panel.mjs';

import {isEditingText,loadViewState,saveViewState,DEFAULT_VIEW_STATE} from './ui/view-state.mjs';

const view=loadViewState();
// Give the enlarged stage the initial workspace. Keep later editor choices.
try{
  if(!localStorage.getItem('deepchuni-workbench-layout')){
    view.viewMode='stage3d';view.wristCollapsed=true;
    saveViewState(view);localStorage.setItem('deepchuni-workbench-layout','1');
  }
}catch{}
const $=id=>document.getElementById(id);
const s={view,selected:new Set(),now:0,issues:[],anchor:null,playing:false};
const requested=new URLSearchParams(location.search).get('chart');
const catalog=catalogModal(request,openChart);
const firstLibrary=catalog.refresh().catch(error=>({error}));
warmPacket(requested||'3-2');
const kitTask=previewVersion(),workerUrl=new URL('./motion-worker.mjs',import.meta.url);
warmMotion(workerUrl);
const kit=siteMode?null:await kitTask;
s.kitPending=siteMode;
const attachKit=version=>muniStage(version,s,{draw,pause,refreshReplay,rate:()=>parseFloat($('rate').value)});
if(kit)s.muni=attachKit(kit);
const audio=audioController(s,request,siteMode||kit?{
  localMedia:id=>siteMedia?.tracks.get(id),
  loadStudioAudioSync:async()=>siteMedia?.modules.audioSync
}:{}),undo=[],redo=[];
s.audio??=audio;
const feedback=siteMode||kit?createTapFeedback(s):null;
function syncFeedback(seek=false){
  if(!feedback)return;
  if(!s.playing||s.muni?.sound||s.cabinetSound&&view.viewMode==='stage3d')return feedback.update({playing:false});
  feedback.update({...audio.sfxAnchor(),seconds:s.now/1000,playing:true,seek});
}
let clipboard,strokeFrame;
let serial=0,revision=0,saved=0,onDisk=false,timer,notice,tick,busy=false,pendingMotion=0;
function toast(message){
  $('toast').textContent=message;$('toast').hidden=false;clearTimeout(notice);
  notice=setTimeout(()=>$('toast').hidden=true,3500);
}
function report(e){
  if($('library').open)$('loadError').textContent=e.message;
  else toast(e.message);
}
async function request(url,method='GET',data){
  if(siteMode)return siteRequest(url);
  const r=await fetch(url,{method,headers:data?{'Content-Type':'application/json'}:{},body:data?JSON.stringify(data):undefined});
  if(!r.ok)throw Error((await r.json()).error||r.statusText);
  return r.json();
}
function previewStroke(){
  if(strokeFrame)return;
  strokeFrame=requestAnimationFrame(()=>{
    strokeFrame=null;
    // Dragging only needs the changed labels. Score the full stroke on release.
    inspect();chart.draw();
  });
}
const api={rate:()=>parseFloat($('rate').value),previewStroke,select,seek,draw,edit,commit,snapshot,mark,split,verifyRange,pause,gotoIssue,
  inspect:()=>inspect(),remove:()=>wrist.remove(),editAnchors:fn=>{if(!s.doc)return;const before=snapshot([]);fn();commit(before)}};
const chart=chartCanvas($('chart'),s,api),wrist=wristCanvas($('wrist'),s,api);
const hands=handPreview($('hands'),s),inspectFields=inspector($('inspector'),s,api),panel=progressPanel(s,api);
const quick=quickActions($('quickActions'),s,api,{toast,next:()=>step('note')});
$('quickActions').querySelector('.qa-auto').before($('reviewThrough'));
const notes=noteList(s,api),workspace=workbench(s,draw);
const mobile=mobileWorkbench(s,api,{workspace,toast});
const site=siteWorkspace(s,api,{save,isDirty:()=>revision!==saved,toast:msg=>report(Error(msg)),
  retry:()=>openChart({input:s.input})});
function inspect(){inspectFields();quick.render()}
const judgmentFields=[...document.querySelectorAll('#judgment b')];
function draw(){
  if(!s.doc||!s.synth)return;
  inspectFields.updateSegment?.();
  const live=s.judgment.at(s.now);
  if(!$('monitor').hidden){
    const {prev,next,index}=neighbors(s.judgeSteps,s.now);
    $('prevJudgment').disabled=poseNeeded||replayNeeded||!prev;
    $('nextJudgment').disabled=poseNeeded||replayNeeded||!next;
    const rank=index+' / '+s.judgeSteps.length;
    if($('judgeRank').textContent!==rank)$('judgeRank').textContent=rank;
  }
  const values=[...live.counts,live.score,live.combo];
  for(const [i,node] of judgmentFields.entries()){
    const text=String(values[i]);
    if(node.textContent!==text)node.textContent=text;
  }
  $('judgment').title=(s.muni?.active()?'MuniPlay':'内置模拟')+' · 最高连击 '+live.maxCombo+' · 全谱 '+s.judgment.final.score+' 分';
  chart.draw();if(!view.wristCollapsed)wrist.draw();if(!$('monitor').hidden)hands();
  notes.refresh(revision);
  $('clock').textContent=timecode(s.now);$('seek').value=s.now;
  updateReview();
}
let reviewCache;
function updateReview(){
  const m=measure();
  if(reviewCache?.m===m&&reviewCache.revision===revision&&reviewCache.selected===s.selected)return;
  reviewCache={m,revision,selected:s.selected};
  mobile.refresh();
  site?.position(m);
  const {ids,count,selection}=verificationTarget(s,m);
  const button=$('review'),scope=selection?'选区':'本小节';
  $('reviewThrough').disabled=false;
  $('reviewThrough').title='从开头到第 '+(m+1)+' 小节末，先查看范围再确认';
  $('acceptNext').disabled=!s.selected.size;
  $('measure').textContent='M'+(m+1)+(selection?' · 选区':'')+' ✓ '+count+'/'+ids.length;
  button.textContent=(ids.length&&count===ids.length?'取消核验':'核验')+scope;
  button.disabled=!ids.length;
  button.title='切换'+scope+'核验 · V 切换所选音符，无选择时切换本小节 · Shift+V 核验本小节';
}
function measure(){return s.pc.tickToMeasure(s.pc.msToTick(s.now)).measureIndex}
function state(){
  $('undo').disabled=!undo.length;$('redo').disabled=!redo.length;
  $('save').classList.toggle('dirty',revision!==saved||(!site&&!onDisk));
  site?.notify(revision!==saved);
  $('save').textContent=revision!==saved||!onDisk?' 保存':'✓ 已保存';
}
// Coalesce rapid strokes and drop superseded results, never edits. The
// worker retains one solver and one pose for this chart. Score-only changes
// (the SDK becoming ready) reuse the solved pose.
let epoch=0,poseNeeded=false,running=null,diagnostic=null;
function progress(text){
  $('stageStart').lastElementChild.textContent=text;
}
function refreshReplay(){
  if(!s.doc)return;
  if(running||pendingMotion||poseNeeded){replayNeeded=true;return}
  schedule(false,false);
}
let replayNeeded=false;
function schedule(pose,lazy){
  epoch++;poseNeeded||=pose;replayNeeded=true;
  clearTimeout(pendingMotion);clearTimeout(timer);timer=null;
  document.body.classList.add('motion-updating');
  $('prevJudgment').disabled=$('nextJudgment').disabled=true;
  pendingMotion=setTimeout(flushMotion,lazy?45:0);
}
function updateJudgment(result){
  s.judgment=result;
  s.judgeSteps=judgmentSteps(result.events);
  const muni=s.muni?.active();
  $('judgment').dataset.engine=muni?'muni':'builtin';
  $('judgment').dataset.score=result.final.score;
  $('judgeSource').textContent=muni?'MuniPlay':'内置判定';
  s.playbackEndMs=Math.max(s.doc.chart.durationMs,result.endMs??0);
  $('seek').max=s.playbackEndMs;$('duration').textContent='/ '+timecode(s.playbackEndMs);
}
async function computeMotion(){
  const {motion,doc}=s;
  while(motion===s.motion&&replayNeeded){
    const token=epoch,valid=()=>token===epoch&&motion===s.motion;
    if(poseNeeded){
      const pose=await motion.pose(site?.playback(doc)??playbackDocument(doc),$('preview').value);
      if(!valid())continue;
      poseNeeded=false;s.synth=pose;
      $('stageStart').hidden=true;
      if(s.muni&&!s.muni.active())$('lxnsWrap').dataset.renderer='builtin';
      draw();
    }
    replayNeeded=false;
    const result=await s.muni?.adjudicate(valid);
    if(!valid()||replayNeeded)continue;
    const judgment=result??await motion.judge();
    if(!valid()||replayNeeded)continue;
    updateJudgment(judgment);
    document.body.classList.remove('motion-updating');
    draw();
    clearTimeout(timer);
    timer=setTimeout(()=>scan().catch(report),300);
  }
}
async function flushMotion(){
  clearTimeout(pendingMotion);pendingMotion=0;
  if(!running&&replayNeeded){
    const task=computeMotion();
    running=task;
    try{await task}
    catch(e){
      if(task===running){
        document.body.classList.remove('motion-updating');
        replayNeeded=false;progress('手元计算失败，请重新打开谱面');report(e);
      }
    }finally{
      if(task===running){running=null;if(replayNeeded)void flushMotion()}
    }
  }else if(running)await running.catch(()=>{});
}
async function scan(){
  if(diagnostic?.token===epoch&&diagnostic.done)return;
  const token=epoch;
  clearTimeout(timer);timer=null;
  await flushMotion();
  if(token!==epoch||poseNeeded)return;
  clearTimeout(timer);timer=null;
  if(diagnostic?.token!==token)diagnostic={token,task:s.motion.inspect()};
  const issues=await diagnostic.task;
  if(token!==epoch)return;
  diagnostic.done=true;s.issues=issues;
  s.doc.stats=statistics(s.doc,s.issues);panel.render();
}
function rebuild(lazy=false){
  s.doc.stats=statistics(s.doc,s.issues);s.doc.sections=sections(s.pc,s.doc.notes);
  state();inspect();panel.render();
  schedule(true,lazy&&!s.playing);
  notes.refresh(revision);updateReview();
  if(s.synth)chart.draw();
}
function snapshot(ids=[...s.selected]){
  return {ids,revision,selected:[...s.selected],rangeSelected:s.rangeSelected,notes:ids.map(i=>structuredClone(s.doc.notes[i])),wrist:ids.length?null:structuredClone(s.doc.wristAnchors),anchor:s.anchor};
}
function commit(before){
  cancelAnimationFrame(strokeFrame);strokeFrame=null;
  undo.push(before);if(undo.length>150)undo.shift();redo.length=0;revision=++serial;rebuild(true);
}
function restore(from,to){
  if(!from.length)return;
  pause();
  const a=from.pop(),inverse=snapshot([...a.ids]);to.push(inverse);
  let repaired=0;
  if(a.wrist)s.doc.wristAnchors=a.wrist;
  else{repaired=restoreNotes(s,a,inverse);s.selected=new Set(a.selected);s.rangeSelected=a.rangeSelected;s.hitLayers=[]}
  s.anchor=a.anchor;revision=repaired?++serial:a.revision;rebuild();
}
function toggleReview(shortcut=false){
  reviewNotes(s,api,verificationTarget(s,measure(),shortcut).ids);
}
async function reviewThrough(){
  const dialog=$('throughPrompt');
  if(busy||dialog.open)return;
  pause();
  const end=measure(),doc=s.doc,rev=revision;
  const {ids,measures,reviewed,ambiguous,edited}=reviewThroughTarget(doc.notes,end);
  const range=end?'第 1 至 '+(end+1)+' 小节':'第 1 小节';
  $('throughRange').textContent=range+'（含整节），将核验 '+ids.length+' 个音符。';
  const shared=ids.filter(i=>sharedNote(s,doc.notes[i])).length;
  $('throughInfo').textContent='其中 '+(shared?shared+' 个沿用共享手法，':'')+
    (ids.length-edited-shared)+' 个沿用预填，'+edited+' 个保留人工修改。'+
    '跳过已核验 '+reviewed+' 个、存疑 '+ambiguous+' 个。后续小节不变。';
  $('throughSite').hidden=!site;
  if(site)$('throughSite').textContent=site.reviewNotice(measures);
  $('confirmThrough').disabled=!ids.length;
  dialog.returnValue='cancel';
  dialog.showModal();
  await new Promise(resolve=>dialog.addEventListener('close',resolve,{once:true}));
  if(dialog.returnValue!=='confirm'||!ids.length)return;
  if(doc!==s.doc||rev!==revision)return toast('标注已变化，请重新确认范围');
  const count=confirmReviewThrough(s,api,end);
  toast('已核验 '+count+' 个音符 · 可撤销，记得保存');
}
function edit(...args){
  const tx=noteTransaction(s,api);
  tx.apply(...args);
  tx.finish();
}
function select(ids,rangeSelected=false,hitLayers=[]){
  s.hitLayers=hitLayers;
  s.rangeSelected=rangeSelected;s.selected=new Set(ids);updateReview();s.anchor=null;$('inspector').scrollTop=0;inspect();chart.draw();
  notes.refresh(revision);
}
function verifyRange(start,end){
  const ids=s.doc.notes.filter(n=>n.measureIndex>=start&&n.measureIndex<=end).map(n=>n.eventIndex);
  reviewNotes(s,api,ids,true);
}
function split(ms,keepHand=false){
  if(!Number.isFinite(ms))return;
  const cuts=new Map();
  for(const i of s.selected){
    const n=s.doc.notes[i];
    if(!sustained(n)||ms<=n.ms||ms>=n.endMs)continue;
    const time=keepHand?ms:nearestRelay(relayCandidates(n,s.doc.notes),ms)?.ms??ms;
    if(!n.slideRelays.some(a=>a.startMs===time))cuts.set(i,time);
  }
  if(!cuts.size)return toast('请在选中长条内选择尚未切分的位置');
  pause();
  const cut=keepHand?splitSegment:splitRelay;
  edit(n=>cut(n,cuts.get(n.eventIndex)),true,[...cuts.keys()]);
}
let playToken=0,waitingPlay=false;
function pause(){
  playToken++;waitingPlay=false;
  s.playing=false;cancelAnimationFrame(s.raf);audio.pause();$('play').textContent='播放';
  syncFeedback();
  $('play').setAttribute('aria-pressed','false');
}
let loop=null;
function setLoop(range){
  loop=range;
  $('loop').setAttribute('aria-pressed',!!loop);
  $('loopWindow').hidden=!loop;
  if(loop)$('loopWindow').textContent=timecode(loop.start)+' – '+timecode(loop.end);
}
bind('loop',()=>{
  if(loop)return setLoop(null);
  setLoop(loopFor(s,measure()));
  if(loop)seek(loop.start);
});
function animate(t){
  if(!s.playing)return;
  const elapsed=Math.max(0,t-tick);tick=t;
  s.now=audio.step(elapsed);
  const restart=loop&&s.now>=loop.end;
  if(restart){s.now=loop.start;audio.seek(s.now)}
  syncFeedback(!!restart);
  draw();if(s.now>=s.playbackEndMs)pause();else s.raf=requestAnimationFrame(animate);
}
async function play(){
  if(!s.doc)return;
  if(s.playing||waitingPlay)return pause();
  const ticket=++playToken;
  waitingPlay=true;$('play').textContent='取消';
  await flushMotion();
  if(ticket!==playToken)return;
  waitingPlay=false;
  if(!s.synth)return pause();
  if(s.now>=s.playbackEndMs)s.now=0;
  if(loop&&(s.now<loop.start||s.now>=loop.end))s.now=loop.start;
  s.playing=true;tick=performance.now();$('play').textContent='暂停';$('play').setAttribute('aria-pressed','true');
  if(feedback&&!s.muni?.sound&&!view.muted)s.audio.context()?.resume?.().catch(()=>{});
  audio.seek(s.now);syncFeedback(true);s.raf=requestAnimationFrame(animate);
}
function seek(ms,reveal=true){
  if(!s.doc||!Number.isFinite(ms))return;
  pause();s.now=clamp(ms,0,s.playbackEndMs);
  if(loop&&(s.now<loop.start||s.now>loop.end))setLoop(null);
  audio.seek(s.now);if(reveal)chart.revealTime();
  draw();
}
function gotoIssue(i){
  if(!i)return;
  seek(i.ms);select(i.noteIds.map(id=>s.index.get(id)).filter(Number.isInteger));
}
async function step(type,back=false){
  if(!s.doc)return;
  if(type==='issue'){
    if(running||pendingMotion||timer||diagnostic?.token!==epoch)await scan();
    const items=s.issues.filter(i=>i.severity!=='info');
    if(!items.length)return toast('没有符合条件的错误或警告');
    return gotoIssue(back?items.findLast(i=>i.ms<s.now-.01)??items.at(-1):items.find(i=>i.ms>s.now+.01)??items[0]);
  }
  const list=s.doc.notes;
  if(type==='note'){
    const i=[...s.selected].at(-1);
    const start=i!=null&&Math.abs(list[i].ms-s.now)<1?i:back?list.findLastIndex(n=>n.ms<s.now)+1:list.findLastIndex(n=>n.ms<s.now);
    for(let j=1;j<=list.length;j++){
      const n=list[(start+(back?-j:j)+list.length*2)%list.length];
      if(!verified(n)&&!n.ambiguous){seek(n.ms);select([n.eventIndex]);return}
    }
    return toast('没有待核验音符');
  }
  const n=back?list.findLast(n=>n.ms<s.now-2):list.find(n=>n.ms>s.now+2);
  if(n){seek(n.ms);select(list.filter(a=>Math.abs(a.ms-n.ms)<=2).map(a=>a.eventIndex))}
}
function bind(id,fn){$(id).onclick=()=>{if(s.doc)fn()}}
function acceptNext(){
  if(!s.selected.size)return step('note');
  reviewNotes(s,api,[...s.selected],true);
  step('note');
}
bind('acceptNext',acceptNext);
bind('play',play);bind('minus',()=>seek(s.now-dt));bind('plus',()=>seek(s.now+dt));
bind('back',()=>step('group',true));bind('next',()=>step('group'));
for(const dir of ['prev','next'])bind(dir+'Judgment',async()=>{
  if(!s.doc)return;
  await flushMotion();
  const target=neighbors(s.judgeSteps,s.now)[dir];
  if(!target)return;
  seek(target.ms);
  select(target.noteIds.map(id=>s.index.get(id)).filter(Number.isInteger));
});
bind('unverified',()=>step('note'));bind('issue',()=>step('issue'));
bind('go',()=>seek(+$('jump').value));$('jump').onkeydown=e=>{if(e.key==='Enter'){seek(+e.target.value);e.target.blur()}};
// Coalesce input bursts from touch/pointer scrubbing into one SDK seek per frame.
let scrub;
$('seek').oninput=e=>{
  const ms=+e.target.value;
  cancelAnimationFrame(scrub);
  scrub=requestAnimationFrame(()=>{scrub=null;seek(ms)});
};
$('seek').onchange=e=>e.target.blur();
$('preview').onchange=()=>{
  if(!s.doc)return;
  if(site){
    site.update();
    if($('preview').value==='solver_only')toast('原求解器模式不播放标记。切回混合预览可查看手法。');
  }
  rebuild();
};$('overlay').checked=view.overlay;
$('overlay').onchange=e=>{view.overlay=e.target.checked;saveViewState(view);chart.draw()};
$('tapAirSameHand').checked=view.tapAirSameHand;
$('tapAirSameHand').onchange=e=>{
  view.tapAirSameHand=e.target.checked;saveViewState(view);
  if(view.tapAirSameHand&&s.doc&&normalizeAirHands(s.doc.notes,s.airLinks)){
    revision=++serial;rebuild();
  }
};
bind('review',()=>toggleReview());
bind('reviewThrough',()=>reviewThrough().catch(report));
bind('undo',()=>restore(undo,redo));bind('redo',()=>restore(redo,undo));
const left=document.querySelector('.left'),root=document.documentElement;
const asideLimit=()=>Math.min(500,Math.floor(innerWidth*.42));
const wristLimit=()=>Math.min(480,Math.floor(left.getBoundingClientRect().height*.5));
function applyPanels(){
  // Respect the CSS breakpoint for the default width, including after a resize.
  if(view.asideWidth===DEFAULT_VIEW_STATE.asideWidth)root.style.removeProperty('--aside');
  else root.style.setProperty('--aside',clamp(view.asideWidth,310,asideLimit())+'px');
  left.classList.toggle('wrist-collapsed',view.wristCollapsed);
  root.style.setProperty('--wrist-h',clamp(view.wristHeight,150,wristLimit())+'px');
  $('toggleWrist').classList.toggle('active',!view.wristCollapsed);
  $('toggleWrist').setAttribute('aria-expanded',!view.wristCollapsed);
}
$('toggleWrist').onclick=()=>{
  view.wristCollapsed=!view.wristCollapsed;
  applyPanels();saveViewState(view);
};
for(const splitter of [$('splitter'),$('hSplitter')]){
  splitter.onpointerdown=e=>{
    if(e.button)return;
    e.preventDefault();splitter.setPointerCapture(e.pointerId);
  };
  splitter.onpointermove=e=>{
    if(!splitter.hasPointerCapture(e.pointerId))return;
    if(splitter.id==='splitter')view.asideWidth=clamp(Math.round(innerWidth-e.clientX-13),310,asideLimit());
    else view.wristHeight=clamp(Math.round(left.getBoundingClientRect().bottom-e.clientY-4),150,wristLimit());
    applyPanels();
  };
  splitter.onlostpointercapture=()=>saveViewState(view);
}
applyPanels();
window.addEventListener('resize',applyPanels);
window.addEventListener('pagehide',()=>saveViewState(view));
new ResizeObserver(()=>{draw();panel.heat()}).observe($('chart').parentElement);
new ResizeObserver(()=>{if(s.doc&&!$('monitor').hidden)hands()}).observe($('hands'));
window.addEventListener('beforeunload',e=>{if(revision!==saved||site?.saving){e.preventDefault();e.returnValue=''}});
function download(text,name,type){
  const url=URL.createObjectURL(new Blob([text],{type})),a=document.createElement('a');
  a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
async function save(){
  if(!s.doc)return;
  if(busy)throw Error('正在载入谱面，请稍后保存。');
  if(!site){const token=epoch;await scan();if(token!==epoch)throw Error('标记已有变化，请再次保存')}
  s.doc.updatedAt=new Date().toISOString();
  validateLabelDocument(s.doc,s.parsed);
  const rev=revision,doc=s.doc;
  const result=site?await site.persist(doc,{explicit:true}):await request('/api/labels/'+doc.chart.chartKey,'PUT',doc);
  if(doc===s.doc){onDisk=result.saved!==false;saved=rev;state();toast(result.message??'已保存 · '+result.path)}
  return result;
}
bind('save',()=>save().catch(report));
$('export').onchange=async e=>{
  const type=e.target.value;e.target.value='';
  if(!type||!s.doc)return;
  try{
    const key=s.doc.chart.chartKey;
    if(type==='json'){
      await scan();
      s.doc.updatedAt=new Date().toISOString();
      validateLabelDocument(s.doc,s.parsed);
      download(JSON.stringify(s.doc,null,2),key+'.label.json','application/json');return;
    }
    await save();
    if(type==='dataset'){
      const r=await request('/api/labels/export-dataset','POST');
      return toast('已合并 '+r.charts+' 张谱 · '+r.path);
    }
    const url='/api/labels/'+key+'/export-jsonl?verifiedOnly='+(type==='verified'?1:0);
    const r=await request(url,'POST');
    const a=document.createElement('a');a.href=url;a.download=key+'.train.jsonl';a.click();
    toast('已导出 '+r.lines+' 行 · '+r.path);
  }catch(e){report(e)}
};

async function choose(){
  pause();$('loadError').textContent='';$('library').showModal();
  try{
    $('query').focus();await catalog.refresh();
  }catch(e){report(e)}
}
let opening=0;
async function openChart(spec){
  if(busy&&s.doc)return;
  if(site?!(await site.confirmExit()):revision!==saved&&!confirm('当前修改尚未保存，确定放弃并切换谱面？'))return;
  const ticket=++opening;
  busy=true;pause();cancelAnimationFrame(scrub);$('loadError').textContent='正在解析谱面并生成动作…';
  let candidate;
  const prev=$('song').textContent;$('song').textContent='正在载入 / 预填…';
  try{
    let doc=spec.doc,source=spec.input,mode=$('mode').value;
    if(spec.savedKey||spec.restore)doc=await request('/api/labels/'+(spec.savedKey??spec.id+'-'+spec.d));
    if(doc){
      mode=doc.prefill.mode;
      if(doc.chart.sourceKind!=='catalog_dcm1')source={...doc.chart,chartText:doc.chartText};
    }
    if(spec.jsonl){
      const meta=JSON.parse(spec.jsonl.split(/\r?\n/,1)[0]);
      mode=meta.prefill_mode;
      if(meta.geometry_sha256===s.doc?.chart.geometrySha256)source=s.input;
      else if(meta.song_id!=null){spec.id=meta.song_id;spec.d=meta.diff}
      else throw Error('请先打开对应的原始谱面');
    }
    const id=doc?.chart.songId??spec.id,d=doc?.chart.diff??spec.d;
    const item=catalog.find(id,d);
    const plan=site?.prepare(item??source);
    s.muni?.prepare(id,d);
    progress('加载谱面与手法…');
    if(!source){
      const remote=spec.catalogSource==='studio'||(!doc&&spec.jsonl&&item?.catalogSource==='studio');
      source=await request('/api/chart/'+(remote?'studio':'catalog')+'/'+id+'/'+d);
    }
    if(ticket!==opening)return;
    progress('正在生成双手动作…');
    const labels=spec.jsonl||doc;
    const useHybrid=!labels&&!(spec.reset&&onDisk);
    const data=await prepareMotion(workerUrl,source,mode,{tapAirSameHand:view.tapAirSameHand,useHybrid});
    candidate=data.motion;
    if(ticket!==opening){candidate.stop();return}
    const repaired=labels&&loadLabelDocument(data,labels,view);
    const restored=site&&await site.open(data,source,plan,()=>ticket===opening);
    if(ticket!==opening){candidate.stop();return}
    epoch++;running=diagnostic=null;s.motion?.stop();candidate=null;
    Object.assign(s,data,{input:source,synth:null,judgment:summarize([]),judgeSteps:[],now:data.doc.notes[0].ms,selected:new Set([0]),hitLayers:[],rangeSelected:false,anchor:null,issues:[],
      index:new Map(data.activeNotes.map((p,i)=>[p.id,i])),mines:data.pc.notes.filter(n=>n.kind==='mine')});
    $('stageStart').hidden=false;
    $('judgment').dataset.engine='loading';delete $('judgment').dataset.score;
    $('lxnsWrap').dataset.renderer='loading';
    $('seek').max=s.doc.chart.durationMs;$('seek').value=s.now;
    $('clock').textContent=timecode(s.now);$('duration').textContent='/ '+timecode(s.doc.chart.durationMs);
    progress('正在合成手元…');
    chart.onChartChanged();
    undo.length=redo.length=0;revision=++serial;
    onDisk=!!(restored||spec.restore||spec.savedKey);
    saved=!repaired&&(onDisk||!labels&&!spec.reset)?revision:-1;
    const c=s.doc.chart;setLoop(null);
    $('mode').value=s.doc.prefill.mode;
    const v4=s.doc.prefill.modelVersion==='v4_r1_hybrid';
    $('mode').options[0].textContent=v4?'V4-R1 · Full':'Full';
    $('mode').title=v4?'V4-R1 Hybrid 预填 · 实验版，请复核手法与诊断':'求解视野';
    $('song').title=$('song').textContent=c.title;
    $('level').className=c.diffName;$('level').textContent=c.diffName+' '+c.lv;
    if(!site){
      $('origin').textContent=v4?'V4-R1':onDisk?'已存工程':s.doc.prefill.mode==='lookahead'?'650 ms':'原预填';
      $('origin').title=s.doc.prefill.modelVersion;
    }
    $('choose').textContent='曲库 · '+(c.songId??'TXT')+' ▾';$('choose').title='打开曲库 / 上传 .txt / 导入工程';
    s.playbackEndMs=c.durationMs;
    setBrush(null);
    if(catalog.fullApi||siteMode)audio.load(source.weOrigin??item?.weOrigin,c.songId);
    else audio.load(null,null);
    void s.muni?.open();
    if(!spec.initial)$('library').close();
    $('loadError').textContent='';$('inspector').scrollTop=0;
    rebuild();
  }catch(e){
    candidate?.stop();
    if(ticket===opening){$('song').textContent=prev;progress('打开失败，请从曲库重试');report(e)}
  }finally{if(ticket===opening)busy=false}
}
$('choose').onclick=choose;
$('quickUpload').onclick=()=>{choose();$('rawDiff').value=String(s.doc?.chart.diff??3);$('upload').click()};

bind('reload',()=>{
  if(s.doc.stats.verifiedCount&&!confirm('重新预填会替换当前标注，已保存的文件会保留到下一次保存。继续？'))return;
  openChart({input:s.input,reset:true});
});
async function raw(chartText,title,songId){
  const input=await request('/api/chart/parse-raw','POST',{chartText,title,diff:+$('rawDiff').value,songId,sourceKind:songId==null?'raw':'studio'});
  return openChart({input});
}
$('paste').onclick=()=>raw($('raw').value).catch(report);
$('upload').onclick=()=>{$('file').accept='.txt,.lxchu';$('file').click()};
$('import').onclick=()=>{$('file').accept='.json,.jsonl';$('file').click()};
$('file').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  e.target.value='';
  try{
    const text=(await file.text()).trim();
    if(/\.jsonl$/i.test(file.name))await openChart({jsonl:text});
    else if(/\.json$/i.test(file.name))await openChart({doc:JSON.parse(text)});
    else{
      $('raw').value=text;
      const available=[...text.matchAll(/^&chart_([234])=/gm)].map(m=>m[1]);
      if(available.length&&!available.includes($('rawDiff').value))$('rawDiff').value=available[0];
      await raw(text,file.name.replace(/\.[^.]+$/,''));
    }
  }catch(err){report(err)}
};
$('studio').onclick=async()=>{
  const id=$('studioId').value;
  try{
    if(!/^\d{1,6}$/.test(id))throw Error('请输入 1–6 位曲号');
    const r=await fetch('/api/studio/raw/'+id);
    if(!r.ok)throw Error('Studio 不可用或未找到该曲目');
    const text=await r.text(),data=text.trimStart().startsWith('{')?JSON.parse(text):null;
    await raw(data?.raw??data?.chartText??data?.text??data?.body??text,data?.title,+id);
  }catch(e){report(e)}
};
for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>b.closest('dialog').close();
function help(){if($('shortcuts').open)$('shortcuts').close();else $('shortcuts').showModal()}
$('help').onclick=help;
function activePreset(){
  const n=s.doc.notes[[...s.selected].at(-1)];
  if(!n)toast('请先选中一个样本音符');
  return copyPreset(n);
}
const describe=p=>p.ignoreAirMotion?'AIR 借挥':p.ignoreHoldBody?'HOLD 借按':[p.hand,gestures[p.primitive][p.subPrimitive]+(p.holdBodyPosture?'→掌':''),p.fingers.join('')].join(' · ');
function setBrush(p){
  s.brush=p;
  const b=$('brush');
  b.classList.toggle('active',!!p);b.setAttribute('aria-pressed',!!p);
  b.textContent=p?'刷 '+describe(p):'格式刷 C';
  b.title=p?describe(p)+' · Ctrl 点击或拖动刷标，C 关闭':'C 取样并开启格式刷，按住 Ctrl 点击或拖动刷标';
}
function toggleBrush(){
  if(s.brush){setBrush(null);$('toast').hidden=true;return}
  const preset=activePreset();
  if(preset){setBrush(preset);toast('格式刷 · '+describe(preset)+'　按住 Ctrl 点击或拖动')}
}
bind('brush',toggleBrush);
function copy(){
  const p=activePreset();if(!p)return;
  clipboard=p;toast('已复制 · '+describe(p));
}
function paste(){
  if(!clipboard)return toast('标签剪贴板为空，请先按 Ctrl+C');
  if(!s.selected.size)return toast('请先选择要改标的音符');
  const stroke=presetStroke(s,api,clipboard);
  for(const i of s.selected)stroke.touch(i);
  stroke.finish();toast('已应用至 '+s.selected.size+' 个音符 · '+describe(clipboard));
}
for(const [keys,desc] of [
  ['Enter','核验选中音符并定位下一个待核验音符'],
  ['逐音动作','点行跳至音符，Shift 连选，Ctrl 加减选。点 3D 手法标签可定位到音符时刻。'],
  ['左右起交替','选中多拍 TAP，按拍交替分配左右手。Ctrl+Z 撤销整批。'],
  ['循环','选中多个音符后点循环可反复练习选段，单选时循环当前小节。'],
  ['Space · ← → · ⇧← →','播放 / 暂停，逐帧或 50 ms 移动'],['↑ ↓ · [ ]','上一组 / 下一组'],
  ['N / ⇧N · E / ⇧E','前后定位待核验音符或物理问题'],['点击 · Ctrl · Shift','单选、加减选、首尾连选，空白处拖动框选'],
  ['重叠键','点击标签单选，重复点击键身或标签间隙轮换，也可在右侧切换并同步手别'],
  ['Ctrl+C · Ctrl+V','复制当前标签 / 粘贴到所有选中音符，Ctrl+Z 整批撤销'],
  ['C · Ctrl+点击或拖动','取样并开关格式刷，按住 Ctrl 连续刷标，每笔可撤销'],
  ['3D 动画','滚轮翻谱，Ctrl+滚轮调 HiSpeed，单击直标，双击定位，右键长条接力'],
    ['Alt+单击粉尾','3D / 单列切换下落或保持，再点恢复自动。同手接地键时自动提前下落'],
  ['音频','有音乐时自动同步，♪ 音频可载入本地文件，正偏移使音乐提前'],
  ['滚轮 · Ctrl+滚轮','多列横移，放大后纵移，Ctrl 以鼠标位置缩放'],
  ['中键 / Alt+拖动','平移谱面，Shift+滚轮横移，拖动底部滑块快跳'],
  ['多列框选','同列按轨道框选，跨列按时间连续选择，Ctrl 追加'],
  ['小节号 / 双击谱面','定位播放头，拖动金色接力线可跨列换手，按住 Shift 自由拖动'],
  ['单列精修','滚轮移动时间，Ctrl+滚轮调整纵向比例'],['Ctrl+A · Esc','选中可见音符 / 清空选择'],
  ['Q W B X','左手、右手、双手、左右互换'],['J P S R F A','并指、大巴掌、滑扫、搓、独立指压、AIR 或布'],
  ['I / O · Shift+I / O','左拇指 / 左无名指指压，按住 Shift 换成右手。跳过 FLICK 和空中动作。'],
  ['T','Hold / Slide 指接转掌，按最后一个错位头的时间铺掌，再按取消'],
  ['1–5 · Shift+1–5','拇、食、中、无名、小指，按 Shift 增删'],['U D','切换上排、下排，再按恢复自动'],
  ['G / ⇧G','合并或解散动作组'],
  ['H / ⇧H','在悬停处或播放头切分。H 吸附换手，Shift+H 原手分段。可逐段忽略动作，保留判定。'],
  ['K · 双击 · Delete','添加、定位添加、删除腕轨锚点，拖动时 Shift 锁时间、Alt 锁数值'],
  ['V / ⇧V · M','切换所选核验（无选择时为本小节）/ 核验本小节，模糊跳过'],['Alt+Backspace','恢复求解器预填'],
  ['Ctrl+Z · Ctrl+Y / ⇧Ctrl+Z','撤销 / 重做'],['Ctrl+S · ?','保存工程 / 快捷键帮助']
]){
  const k=document.createElement('kbd'),d=document.createElement('span');k.textContent=keys;d.textContent=desc;$('keys').append(k,d);
}
document.addEventListener('keydown',e=>{
  if(e.isComposing)return;
  if(isEditingText(e.target))return;
  if(e.key==='?'&&!$('library').open){e.preventDefault();help();return}
  if(document.querySelector('dialog[open]')||!s.doc||busy)return;
  const key=e.key.toLowerCase(),shift=e.shiftKey;
  if(e.key==='Escape'&&document.body.classList.contains('focus-stage')){
    e.preventDefault();$('focusStage').click();return;
  }
  if(e.key==='Enter'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
    if(e.target.closest('button')&&e.target.matches(':focus-visible')&&!e.target.closest('.event,#acceptNext'))return;
    e.preventDefault();if(!e.repeat)acceptNext();return;
  }
  const run=k=>{
    const before=revision;
    command(s,api,k,shift);
    if(before!==revision&&quick.autoNext&&s.selected.size===1&&['j','p','s','f','r'].includes(k))step('note');
  };
  let action;
  if(e.ctrlKey||e.metaKey)action=({c:copy,v:paste,s:()=>save().catch(report),a:()=>select(chart.visible(),true),
    z:()=>shift?restore(redo,undo):restore(undo,redo),y:()=>restore(redo,undo)})[key];
  else if(e.altKey)action=key==='backspace'?()=>run('reset'):null;
  else if(key==='i'||key==='o')action=()=>{if(!e.repeat)quick.shortcut(key,shift)};
  else if(/^Digit[1-5]$/.test(e.code))action=()=>run(e.code.at(-1));
  else if(/^[qwbxjpsrfaudgm]$/.test(key))action=()=>{if(key!=='t'||!e.repeat)run(key)};
  else action=({
    c:()=>{if(!e.repeat)toggleBrush()},' ':play,arrowleft:()=>seek(s.now-(shift?50:dt)),arrowright:()=>seek(s.now+(shift?50:dt)),
    arrowup:()=>step('group',true),arrowdown:()=>step('group'),'[':()=>step('group',true),']':()=>step('group'),
    n:()=>step('note',shift),e:()=>step('issue',shift),escape:()=>{select([]);$('context').hidden=true},
    h:()=>{if(!e.repeat)split(chart.splitTime(),shift)},k:wrist.add,delete:()=>wrist.remove(),v:()=>{if(!e.repeat)shift?verifyRange(measure(),measure()):toggleReview(true)}
  })[key];
  if(action){e.preventDefault();action()}
});
document.addEventListener('change',e=>{if(e.target.matches('select,input[type=checkbox],input[type=range]'))e.target.blur()});
if(feedback){
  window.addEventListener('pagehide',()=>{pause();feedback.update(null)});
  // A slow preview server must not delay editing, selection or search.
  if(siteMode)void kitTask.then(async version=>{
    if(version){
      s.muni=attachKit(version);
      if(s.doc)void s.muni.open();
      else if(!busy){
        const [id,diff]=(requested||'3-2').split('-').map(Number);
        if([2,3,4].includes(diff))s.muni.prepare(id,diff);
      }
    }else await setupMedia(()=>{
      pause();audio.resetSync();
      if(!s.doc)return;
      audio.load(s.input.weOrigin,s.doc.chart.songId);
      chart.onChartChanged();draw();
    });
    s.kitPending=false;draw();
  }).catch(report);
}
try{
  const library=await firstLibrary;
  if(library.error)throw library.error;
  const first=library.find(t=>t.chartKey===requested)??library.find(t=>t.id===3&&t.d===2)??library[0];
  if(!first)throw Error('曲库暂时为空，请重新打开曲库。');
  // A user selecting another chart can supersede the default before it finishes.
  if(siteMode)$('choose').disabled=false;
  await openChart({...first,savedKey:first.savedChartKey,initial:true});
}catch(e){progress('读取失败，请从曲库重试');report(e)}
finally{
  // Opening the picker refreshes the same catalog and supersedes its current
  // request. Keep both entry points available for retries after a failed boot.
  $('choose').disabled=$('quickUpload').disabled=false;
}
