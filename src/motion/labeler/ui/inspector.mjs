import {gestures,primitives,sides,sortFingers,airborne,sustained,fields,verified,groundLong,fingerCatch,
  mergeSegment,segmentAt,segmentIgnored,setSegmentIgnored,setAllSegmentsIgnored} from '../core/schema.mjs';
import {airDefaults} from '../core/prefill.mjs';
import {sameStack,overlappingLongIndices} from '../core/ground-stacks.mjs';
import {tailMotion} from '../core/air-tails.mjs';
import {moveRelay,relayCandidates,takeOver,takeoverNotes} from '../core/relays.mjs';
import {setHand,reviewNotes} from '../core/note-edits.mjs';
import {sharedNote} from './site.mjs';
export {setHand,syncFirst} from '../core/note-edits.mjs';

export function flip(n){
  n.hand=n.hand==='BOTH'?'BOTH':n.hand==='L'?'R':'L';
  n.fingers=sortFingers(n.fingers.map(f=>(f[0]==='L'?'R':'L')+f[1]));
  if(n.crossIntent?.includes('over'))n.crossIntent=n.crossIntent==='L_over_R'?'R_over_L':'L_over_R';
  delete n.primaryFinger;
  n.slideRelays?.forEach(flip);
}
function finger(n,f,multiple){
  let a=multiple?[...n.fingers]:[];
  if(a.includes(f))a=a.filter(x=>x!==f);else a.push(f);
  if(!a.length)return;
  n.fingers=sortFingers(a);
  n.hand=new Set(a.map(x=>x[0])).size===2?'BOTH':a[0][0];
  delete n.primaryFinger;
}
export function chooseTechnique(n,key){
  const sub=({j:'join',p:'palm',s:sustained(n)?'glide':'sweep',
    r:n.isEx?'rub_ex':'rub_protect',f:'press',a:airborne(n)?n.kind==='air'?'air_wave':'air_hold':'cloth'})[key]??key;
  n.primitive=primitives.find(k=>Object.hasOwn(gestures[k],sub));n.subPrimitive=sub;
  if(!fingerCatch(n))delete n.holdBodyPosture;
  const ids=({join:'23',palm:'2345',beat:'234',flick:'23',palm_flick:'12345',glide:'23',sweep:'23',brush:'23',
    rub_ex:'23',rub_protect:'23',rub_sustain:'2345',cloth:'2345'})[sub];
  if(ids)n.fingers=sides(n.hand).flatMap(h=>[...ids].map(i=>h+i));
  if(sub==='press')n.fingers=sides(n.hand).map(h=>n.fingers.find(f=>f[0]===h)??h+'2');
  delete n.primaryFinger;
  if(n.primitive==='CLOTH_AIR'){
    n.airAction??=airDefaults(n);
    n.airAction.motion=({air_wave:n.airDir?.startsWith('down')?'lower':'raise',air_hold:'hold',air_dip:'dip',cloth:'raise'})[sub];
  }else if(!airborne(n))n.airAction=null;
}
export function syncStackHand(api,source,stack){
  const ids=stack.filter(n=>sameStack(source,n)&&n.hand!==source.hand).map(n=>n.eventIndex);
  // edit() records one undo entry and syncs the first relay, leaving
  // later handoffs and each sibling's own technique intact.
  if(ids.length)api.edit(n=>setHand(n,source.hand),true,ids);
}
export function setTailMotion(api,notes,value){
  api.edit(n=>{
    const a=n.airAction??=airDefaults(n);
    if(a.motion==='lower'){
      a.motion='hold';
      if(n.primitive==='CLOTH_AIR')n.subPrimitive='air_hold';
    }
    if(value==='auto')delete a.tailMotion;
    else a.tailMotion=value;
  },true,notes.map(n=>n.eventIndex));
}
const allIgnored=n=>segmentIgnored(n)||
  (n.slideRelays.length>0&&n.slideRelays.every(p=>p.ignoreMotion));
function changeMotion(api,notes,apply){
  if(!notes.length)return;
  api.pause?.();
  const before=api.snapshot(notes.map(n=>n.eventIndex));
  // A motion switch must not realign a linked AIR or its parent, even on undo.
  before.reviewOnly=true;
  for(const n of notes){apply(n);api.mark(n)}
  api.commit(before);
}
function borrowControl(row,list,kind,run){
  const air=kind==='AIR',hold=kind==='HOLD',verb=air?'借挥':'借按';
  const count=list.filter(allIgnored).length,all=count===list.length;
  const partial=list.some(n=>!allIgnored(n)&&n.slideRelays.some(p=>p.ignoreMotion));
  const status=all?'已'+verb:partial?'部分忽略':count?'已'+verb+' '+count+'/'+list.length:verb;
  const r=row();r.classList.add(air?'air-borrow':'hold-borrow');
  const key=air?'ignoreAirMotion':hold?'ignoreHoldBody':'ignoreSlideMotion';
  const b=button(r,'忽略 '+kind+' 动作',()=>run(key),all);
  b.title=(all?'恢复':'忽略')+'所选 '+kind+' 的全部动作，保留原标注和判定';
  b.setAttribute?.('aria-pressed',all?'true':count||partial?'mixed':'false');
  const hint=node('small',r,status+' · 保留判定，复用其他'+(air?'挥击':'触点')+
    (hold&&list.some(n=>allIgnored(n)&&n.holdBodyPosture)?'。恢复后转掌生效。':''));
  hint.id=air?'airBorrowHint':hold?'borrowHint':'slideBorrowHint';
  b.setAttribute?.('aria-describedby',hint.id);
}
export function command(s,api,key,shift=false){
  const list=[...s.selected].map(i=>s.doc.notes[i]);
  if(!list.length)return;
  if(key==='palm_flick'){
    const ids=list.filter(palmFlickTarget).map(n=>n.eventIndex);
    if(ids.length)return api.edit(n=>chooseTechnique(n,key),true,ids);
    return;
  }
  if(['ignoreAirMotion','ignoreHoldBody','ignoreSlideMotion'].includes(key)){
    const targets=list.filter(n=>key==='ignoreAirMotion'?airborne(n):
      key==='ignoreHoldBody'?n.kind==='hold':n.kind==='slide'&&sustained(n));
    const ignore=!targets.every(allIgnored);
    return changeMotion(api,targets.filter(n=>!ignore||!allIgnored(n)),n=>setAllSegmentsIgnored(n,ignore));
  }
  if(key==='t'||key==='wide_palm'){
    const targets=list.filter(n=>groundLong(n)&&!allIgnored(n));
    if(!targets.length)return;
    const wide=key==='wide_palm';
    const remove=targets.every(n=>wide?n.holdBodyPosture==='wide_palm':!!n.holdBodyPosture);
    return api.edit(n=>{
      if(remove){delete n.holdBodyPosture;return}
      if(!fingerCatch(n)){
        n.subPrimitive=n.fingers.length>sides(n.hand).length?'join':'press';
        n.primitive=n.subPrimitive==='join'?'PALM_JOIN':'INDEP_PRESS';
        n.airAction=null;
      }
      n.holdBodyPosture=wide?'wide_palm':'palm';
    },true,targets.map(n=>n.eventIndex));
  }
  if(key==='v')return reviewNotes(s,api,[...s.selected]);
  const amb=list.every(n=>n.ambiguous),group=shift?null:'g_'+crypto.randomUUID();
  api.edit(n=>{
    if(key==='reset'){
      for(const k of fields)n[k]=structuredClone(n.solverBaseline[k]??(k==='slideRelays'?[]:null));
      if(n.kind!=='hold'||n.solverBaseline.ignoreHoldBody!==true)delete n.ignoreHoldBody;
      if(!airborne(n)||n.solverBaseline.ignoreAirMotion!==true)delete n.ignoreAirMotion;
      Object.assign(n,{verified:false,ambiguous:false,source:'solver_prefill',comment:''});delete n.primaryFinger;
    }else if(key==='m'){n.ambiguous=!amb;if(n.ambiguous)n.verified=false}
    else if(key==='g')n.gestureGroupId=group;
    else if(key==='x')flip(n);
    else if(['q','w','b'].includes(key)){
      const h=({q:'L',w:'R',b:'BOTH'})[key];setHand(n,h);
      for(const seg of n.slideRelays)setHand(seg,h);
    }else if(['u','d'].includes(key)){
      const row=key==='u'?'upper':'lower';n.row=n.row===row?'auto':row;
      n.slideRelays.forEach(a=>a.row=n.row);
    }else if(/^[1-5]$/.test(key)){
      const h=n.hand==='R'?'R':'L';
      if(!shift&&n.hand==='BOTH'){n.fingers=['L'+key,'R'+key];delete n.primaryFinger}
      else finger(n,h+key,shift);
    }else{
      chooseTechnique(n,key);
      for(const a of n.slideRelays){
        const temp={...n,hand:a.hand,fingers:a.fingers,airAction:null};
        chooseTechnique(temp,n.subPrimitive);
        Object.assign(a,{primitive:n.primitive,subPrimitive:n.subPrimitive,fingers:temp.fingers});
      }
    }
  },!['m','reset'].includes(key),undefined,{assignHand:['q','w','reset'].includes(key)});
}
const palmFlickTarget=n=>n.kind==='tap'||n.kind==='flick';
function node(tag,parent,text,cls){
  const n=document.createElement(tag);if(cls)n.className=cls;
  if(text!=null)n.textContent=text;parent.append(n);return n;
}
function button(parent,text,fn,active=false,cls=''){
  const b=node('button',parent,text,cls);b.classList.toggle('active',active);b.onclick=fn;return b;
}
function pickedDigits(n,h,digits,add){
  const keep=add?n.fingers:n.hand==='BOTH'?n.fingers.filter(f=>f[0]!==h):[];
  return sortFingers([...keep,...digits]);
}
// Keep the existing click and keyboard behavior. A pointer drag only previews
// its range until release, then submits one transaction for the entire row.
function digitRange(row,buttons,h,apply,scope=''){
  const digits=buttons.map((_,i)=>h+(i+1));
  const label=scope+(h==='L'?'左手':'右手')+'全选五指';
  const all=button(row,'全选',()=>apply(digits,false),false,h+' digit-all');
  all.title=label;all.setAttribute?.('aria-label',label);
  let drag=null,suppressClick=false;
  const preview=(last=-1)=>{
    buttons.forEach((b,i)=>b.classList.toggle('digit-preview',last>=0&&
      i>=Math.min(drag.first,last)&&i<=Math.max(drag.first,last)));
  };
  function track(e){
    if(!drag||drag.id!==e.pointerId)return;
    const {bounds,first}=drag;
    const inside=e.clientY>=bounds[first].top&&e.clientY<=bounds[first].bottom&&
      e.clientX>=bounds[0].left&&e.clientX<=bounds.at(-1).right;
    const last=inside?bounds.findIndex((r,i)=>i===bounds.length-1||e.clientX<=(r.right+bounds[i+1].left)/2):-1;
    if(last===first&&!drag.moved)return;
    drag.moved=true;
    if(last===drag.last)return;
    drag.last=last;
    preview(last);
  }
  function finish(e,cancel,click){
    if(!drag||drag.id!==e.pointerId)return;
    if(!cancel)track(e);
    const {first,last,moved,add}=drag;
    preview();
    drag=null;
    // Touch browsers can suppress the click immediately following a swipe.
    // Commit on release and consume any compatibility click once.
    suppressClick=cancel||moved||e.pointerType==='touch';
    if(cancel||last<0||row.isConnected===false)return;
    if(moved)apply(digits.slice(Math.min(first,last),Math.max(first,last)+1),add);
    else if(e.pointerType==='touch')click(e);
  }
  buttons.forEach((b,first)=>{
    const click=b.onclick;
    b.onclick=e=>{
      if(suppressClick&&e?.detail!==0){suppressClick=false;return}
      click(e);
    };
    b.onpointerdown=e=>{
      if(drag||e.button!==0||e.isPrimary===false)return;
      suppressClick=false;
      drag={id:e.pointerId,first,last:first,add:e.shiftKey,moved:false,
        bounds:buttons.map(button=>button.getBoundingClientRect())};
      b.setPointerCapture?.(e.pointerId);
    };
    b.onpointermove=track;
    b.onpointerup=e=>finish(e,false,click);
    b.onpointercancel=b.onlostpointercapture=e=>finish(e,true);
  });
  all.onpointerup=e=>{
    if(e.pointerType!=='touch'||e.isPrimary===false)return;
    const {left,right,top,bottom}=all.getBoundingClientRect();
    if(e.clientX>=left&&e.clientX<=right&&e.clientY>=top&&e.clientY<=bottom)apply(digits,false);
  };
}
function select(parent,options,value,fn,title){
  const el=node('select',parent);
  for(const [v,label] of Object.entries(options))el.add(new Option(label,v));
  el.value=value;el.title=title;el.onchange=()=>{fn(el.value);el.blur()};return el;
}
function input(parent,title,value,fn,lo,hi,step=.01){
  const el=node('input',parent);el.title=el.placeholder=title;
  el.type=lo==null?'text':'number';
  if(lo!=null){el.min=lo;el.max=hi;el.step=step}
  el.value=value??'';
  el.onchange=()=>{
    if(lo==null)fn(el.value);
    else if(!el.value)fn(null);
    else fn(Math.max(lo,Math.min(hi,Number(el.value))));
  };
  return el;
}
// Relative to each ribbon's width, including all of its relay intervals.
// Do not mix a relative grip with the legacy chart-lane offset at the head.
function slidePositionPicker(el,slides,api){
  const first=slides[0],position=first.slidePosition??null;
  const mixed=slides.some(n=>(n.slidePosition??null)!==position||n.contactX!==first.contactX);
  const group=node('div',el,null,'slide-position');
  const heading=node('div',group,null,'slide-position-heading');
  node('strong',heading,'SLIDE 持条位置');
  node('small',heading,slides.length===1?'整条生效':slides.length+' 条滑条');
  const output=node('output',heading);
  const track=node('div',group,null,'slide-position-track');
  node('span',track,'左沿');
  const slider=node('input',track);
  slider.type='range';slider.min='0';slider.max='1';slider.step='0.01';
  slider.value=String(mixed ? 0.5 : position??0.5);
  slider.title='相对滑条左沿，随条宽变化';
  slider.setAttribute?.('aria-label','SLIDE 持条位置');
  node('span',track,'右沿');
  const presets=node('div',group,null,'slide-presets');
  function commit(value){
    const ids=slides.filter(n=>n.contactX!=null||(n.slidePosition??null)!==value||!verified(n))
      .map(n=>n.eventIndex);
    if(!ids.length)return;
    api.edit(n=>{
      n.contactX=null;
      if(value==null)delete n.slidePosition;
      else n.slidePosition=value;
    },true,ids);
  }
  const choices=[['自动',null],['偏左',.25],['居中',.5],['偏右',.75]].map(([title,value])=>{
    const b=button(presets,title,()=>commit(value));
    b.title=value==null?'清除条内位置和绝对落点':'距左沿 '+value*100+'%';
    return {b,value};
  });
  function show(value,label){
    output.textContent=label??(value==null?'自动':'左起 '+Math.round(value*100)+'%');
    slider.setAttribute?.('aria-valuetext',output.textContent);
    for(const c of choices){
      const active=!label&&c.value===value;
      c.b.classList.toggle('active',active);
      c.b.setAttribute?.('aria-pressed',String(active));
    }
  }
  show(position,mixed?'多种位置':first.contactX!=null?'起点 X '+Number(first.contactX.toFixed(2)):null);
  // Dragging updates the readout without remounting the slider. Commit on
  // release to preserve one history entry and one motion rebuild per gesture.
  slider.oninput=()=>show(Number(slider.value));
  slider.onchange=()=>{
    const keyboard=slider.matches?.(':focus-visible');
    commit(Number(slider.value));
    if(keyboard)el.querySelector('.slide-position input')?.focus({preventScroll:true});
  };
}
function relayLabel({note,hand,tail}){
  const type=tail?'粉尾':({tap:'拍',hold:'长',slide:'滑',flick:'拨'})[note.kind]??'AIR';
  return (note.kind==='flick'?'↔':'')+(hand==='BOTH'?'双':hand)+type;
}
function splitTools(row,s,n,api){
  const actions=row('分段');
  button(actions,'在此分段',()=>api.split(s.now,true)).title='按播放头切分，保留当前手法与手别 · Shift+H';
  button(actions,'＋ 当前时刻切分换手 H',()=>api.split(s.now)).title='换手时吸附附近音符（±60 ms）';
  if(!n)return;
  const track=node('div',actions,null,'segment-track');
  node('small',track,'拖动定位');
  const slider=node('input',track),time=node('output',track);
  slider.type='range';slider.min=n.ms;slider.max=n.endMs;slider.step='any';
  slider.setAttribute?.('aria-label','长条分段位置');
  slider.oninput=()=>api.seek(Number(slider.value));
  let last;
  const update=()=>{
    const ms=Math.min(n.endMs,Math.max(n.ms,s.now??n.ms));
    if(ms===last)return;
    last=ms;
    slider.value=ms;
    time.textContent=(ms/1000).toFixed(3)+' s';
    slider.setAttribute?.('aria-valuetext',time.textContent);
  };
  update();
  return update;
}
// A relay can change fingers without changing hands. Identify the exact
// interval, never a hand name or the nearest note at the same timestamp.
function relayFingerPicker(el,s,n,api){
  const box=node('div',el,null,'relay-pick');
  const header=node('div',box,null,'relay-heading');
  node('strong',header,'分段改指');
  node('small',header,'忽略动作仍保留判定');
  if(n.holdBodyPosture)node('small',box,'已启用指接转掌，持续用指请先关闭转掌。');
  const time=ms=>(ms/1000).toFixed(3);
  const cards=n.slideRelays.map((part,j)=>{
    const card=node('div',box,null,'relay-card');
    const seek=()=>api.seek(part.startMs+Math.min(80,(part.endMs-part.startMs)/2));
    const bar=node('div',card,null,'segment-bar');
    const jump=button(bar,'第 '+(j+1)+' 段',seek,false,'relay-locate');
    jump.title='定位到第 '+(j+1)+' 段 · '+part.fingers.join(' ');
    node('span',jump,time(part.startMs)+' – '+time(part.endMs)+' s');
    node('b',jump,part.fingers.join(' '),part.hand);
    const ignored=segmentIgnored(n,part);
    const toggle=button(bar,ignored?'恢复本段':'忽略本段',()=>{
      if(s.selected.size!==1||!s.selected.has(n.eventIndex)||s.doc.notes[n.eventIndex]!==n||n.slideRelays[j]!==part)return;
      changeMotion(api,[n],note=>setSegmentIgnored(note,j,!ignored));
    },ignored,'segment-motion');
    toggle.title='第 '+(j+1)+' 段 · '+(ignored?'恢复':'忽略')+'动作，保留判定与指法';
    toggle.setAttribute?.('aria-label','第 '+(j+1)+' 段 · '+toggle.textContent);
    toggle.setAttribute?.('aria-pressed',String(ignored));
    for(const h of sides(part.hand)){
      const line=node('div',card,null,'relay-digits');
      const own=part.fingers.filter(f=>f[0]===h),buttons=[];
      const apply=(digits,add)=>{
        if(s.selected.size!==1||!s.selected.has(n.eventIndex)||s.doc.notes[n.eventIndex]!==n||n.slideRelays[j]!==part)return;
        if(s.now<part.startMs||s.now>=part.endMs)seek();else api.pause();
        const fingers=pickedDigits(part,h,digits,add);
        if(fingers.join()===part.fingers.join())return;
        api.edit(note=>{
          const seg=note.slideRelays[j];
          seg.fingers=fingers;
          // syncFirst copies the head back onto segment zero on commit.
          if(!j){note.fingers=[...seg.fingers];delete note.primaryFinger}
        },true,[n.eventIndex]);
      };
      for(let i=1;i<=5;i++){
        const f=h+i,name='拇食中无小'[i-1];
        const b=button(line,f+' '+name,()=>apply([f],false),own.includes(f),h);
        buttons.push(b);
        b.title='第 '+(j+1)+' 段 · '+(h==='L'?'左':'右')+'手只用'+(i===4?'无名':name)+'指';
        b.setAttribute?.('aria-label',b.title);
        b.setAttribute?.('aria-pressed',String(own.includes(f)));
      }
      digitRange(line,buttons,h,apply,'第 '+(j+1)+' 段 · ');
    }
    return {card,jump};
  });
  let previous=-1;
  const update=()=>{
    const index=n.slideRelays.indexOf(segmentAt(n,s.now));
    if(index===previous)return;
    cards[previous]?.card.classList.toggle('current',false);
    cards[previous]?.jump.removeAttribute?.('aria-current');
    cards[index]?.card.classList.toggle('current',true);
    cards[index]?.jump.setAttribute?.('aria-current','step');
    previous=index;
  };
  update();
  return update;
}
function relayEditor(row,n,notes,api){
  const list=relayCandidates(n,notes),candidates=takeoverNotes(n,list);
  if(candidates.length){
    const r=row();
    node('small',r,'由附近音符接手','takeover');
    for(const c of candidates){
      const active=n.slideRelays.some(s=>s.startMs===c.ms&&s.hand===c.hand);
      const text=(c.ms/1000).toFixed(3)+' '+relayLabel(c)+' → '+c.hand+(c.hand===n.hand?' 接回':' 接手');
      const b=button(r,text,()=>api.edit(a=>takeOver(a,list,c)),active,c.hand);
      b.title='#'+c.note.noteId+' · '+c.ms.toFixed(3)+' ms';
      b.disabled=active;
    }
  }
  n.slideRelays.forEach((seg,j,a)=>{
    const r=row();r.classList.add('fine');
    if(j){
      const lo=a[j-1].startMs,hi=seg.endMs;
      const setTime=ms=>{
        if(!(ms>lo&&ms<hi)||ms===seg.startMs)return api.inspect();
        api.edit(note=>moveRelay(note,j,ms));
      };
      const line=node('div',r,null,'relay-time');
      const prev=list.findLast(c=>lo<c.ms&&c.ms<seg.startMs);
      const next=list.find(c=>seg.startMs<c.ms&&c.ms<hi);
      const at=list.find(c=>c.ms===seg.startMs&&c.hand===seg.hand)??list.find(c=>c.ms===seg.startMs);
      const nudge=(arrow,c,title)=>{
        const b=button(line,arrow,()=>setTime(c.ms));
        b.disabled=!c;b.title=title+(c?' · '+(c.ms/1000).toFixed(3)+' '+relayLabel(c):'');
      };
      nudge('◀',prev,'上一个音符');
      input(line,'接力时间 ms',+seg.startMs.toFixed(3),setTime,lo,hi,'any');
      node('small',line,'ms');
      nudge('▶',next,'下一个音符');
      node('small',line,at?relayLabel(at)+' #'+at.note.noteId:'自由位置',at?.hand);
    }else node('small',r,'首段 · '+Math.round(seg.startMs)+' ms');
    const change=fn=>api.edit(note=>{
      const parts=note.slideRelays;
      fn(parts[j],parts);
      note.hand=parts[0].hand;note.fingers=[...parts[0].fingers];delete note.primaryFinger;
    });
    select(r,{L:'L',R:'R',BOTH:'双'},seg.hand,h=>change(q=>setHand(q,h)),'接力手');
    input(r,'指号 L2 L3',seg.fingers.join(' '),v=>{
      const f=sortFingers(v.toUpperCase().match(/[LR][1-5]/g)??[]);
      if(!f.length)return api.inspect();
      change(q=>{q.fingers=f;q.hand=new Set(f.map(x=>x[0])).size===2?'BOTH':f[0][0]});
    });
    if(j)select(r,{overlap_relay:'重叠',jump_relay:'跳换',both_hold:'双按'},seg.handoffMode,v=>change(q=>q.handoffMode=v),'交接方式');
    if(a.length>1)button(r,'×',()=>api.edit(note=>mergeSegment(note,j))).title=j?'并入前段，沿用前段动作':'并入下一段，沿用下一段动作';
  });
}
// Staggered AIR HOLD fans finish together. Bound each group by the first
// head, not the previous one, so a chain of nearby heads cannot grow forever.
export function airGroupIndices(notes,list){
  const air=list.filter(airborne);
  const focus=air.length?air:list;
  if(!focus.length)return [];
  const first=focus[0];
  if(first.kind!=='airhold'||!focus.every(n=>n.kind==='airhold')){
    if(!focus.every(n=>n.ms===first.ms))return [];
    return notes.filter(n=>airborne(n)&&n.ms===first.ms).map(n=>n.eventIndex);
  }
  const group=new Set();
  let start=-Infinity;
  for(const n of notes){
    if(n.kind!=='airhold'||n.endMs!==first.endMs)continue;
    if(n.ms-start>25+1e-7){
      if(group.has(first.eventIndex))break;
      start=n.ms;group.clear();
    }
    group.add(n.eventIndex);
  }
  return focus.every(n=>group.has(n.eventIndex))?[...group]:[];
}

function airControls(row,s,api,list,run){
  const group=airGroupIndices(s.doc.notes,list);
  const air=list.filter(airborne);
  if(group.length>1){
    const r=row();
    const pick=button(r,'选中同组 AIR（'+group.length+'）',()=>api.select(group,true,s.hitLayers));
    pick.title=air.length&&air.every(n=>n.kind==='airhold')?
      '选择同一尾时、起点相差不超过 25 ms 的 AIR HOLD，不选尾部下挥':'仅选择同一时刻开始的空中音符';
    const taps=group.filter(i=>!sustained(s.doc.notes[i]));
    if(taps.length){
      const chips=row();chips.classList.add('air-chips');
      for(const i of taps){
        const picked=s.selected.has(i);
        const b=button(chips,(picked?'−':'+')+' #'+i,()=>{
          const next=new Set(s.selected);
          if(picked)next.delete(i);else next.add(i);
          api.select([...next],next.size>1,s.hitLayers);
        },picked,s.doc.notes[i].hand);
        b.title=(picked?'移出选区 ':'加入选区 ')+'#'+i+' '+s.doc.notes[i].kind.toUpperCase();
        b.setAttribute?.('aria-label',b.title);
      }
    }
  }
  if(air.length)borrowControl(row,air,'AIR',run);
  return group;
}

// A long body can be under a short head or a different long head. Keep the
// original canvas hits when moving between the layers in the inspector.
function layerPicker(el,s,api,list,airGroup){
  const notes=s.doc.notes;
  const ids=new Set([...airGroup,...(s.hitLayers??[]),...overlappingLongIndices(notes,s.selected)]);
  const layers=[...ids].map(i=>notes[i]).filter(n=>n&&sustained(n));
  if(!layers.length||layers.length===1&&!list.some(n=>!sustained(n)))return new Set();
  const pick=indices=>{
    const top=choices.scrollTop,scroll=el.scrollTop;
    api.select(indices,indices.length>1,s.hitLayers);
    const next=el.querySelector?.('.layer-choices');
    if(next){next.scrollTop=top;el.scrollTop=scroll}
  };
  const box=node('div',el,null,'layer-picker');
  const header=node('div',box,null,'layer-heading');
  node('strong',header,'点选图层');
  const ground=layers.filter(groundLong).map(n=>n.eventIndex);
  if(ground.length>=2){
    const all=button(header,'选中叠条（'+ground.length+'）',()=>pick(ground));
    all.title='只选这里的 HOLD 和 SLIDE，保留原手法，可批量编辑';
  }
  const choices=node('div',box,null,'layer-choices');
  for(const n of layers){
    const i=n.eventIndex,selected=s.selected.has(i);
    const line=node('div',choices,null,'layer-entry');
    const kind=({airhold:'AIR HOLD',airslide:'AIR SLIDE'})[n.kind]??n.kind.toUpperCase();
    const label='#'+i+' '+kind+' · '+({L:'左手',R:'右手',BOTH:'双手'})[n.hand];
    const main=button(line,label,()=>pick([i]),selected,'layer-main '+n.hand);
    main.title=label+' · '+n.fingers.join(' ')+' · '+(n.ms/1000).toFixed(3)+' – '+(n.endMs/1000).toFixed(3)+' s';
    main.setAttribute?.('aria-pressed',String(selected));
    node('small',main,allIgnored(n)?(airborne(n)?'借挥':'借按'):'至 '+(n.endMs/1000).toFixed(2)+'s');
    const toggle=button(line,selected?'−':'+',()=>{
      const next=new Set(s.selected);
      if(next.has(i))next.delete(i);else next.add(i);
      pick([...next]);
    },false,'layer-toggle');
    toggle.title=(selected?'移出选区 ':'加入选区 ')+label;
    toggle.setAttribute?.('aria-label',toggle.title);
  }
  return new Set(layers.map(n=>n.eventIndex));
}

export function inspector(el,s,api){
  const run=(key,shift=false)=>command(s,api,key,shift);
  function render(){
    render.updateSegment=null;
    if(!s.doc)return;
    const scroll=el.scrollTop;el.replaceChildren();
    const row=label=>{const r=node('div',el,null,'row');if(label)node('small',r,label);return r};
    const anchor=[...s.doc.wristAnchors.L,...s.doc.wristAnchors.R].find(a=>a.id===s.anchor);
    if(anchor){
      const h=s.doc.wristAnchors.L.includes(anchor)?'L':'R';
      let r=row();node('strong',r,h+' 手腕锚点 · '+anchor.ms.toFixed(1)+' ms','grow '+h);
      button(r,'删除 Delete',()=>api.remove());button(r,'返回音符',()=>{s.anchor=null;api.inspect()});
      for(const [key,label,limit] of [['ms','时间 ms',s.doc.chart.durationMs],['x','横向 x',16],['zCm','掌高 cm',40],['deckV','深度 V',1]]){
        r=row(label);input(r,label,+anchor[key].toFixed(4),v=>api.editAnchors(()=>{
          if(v!=null&&(key!=='ms'||!s.doc.wristAnchors[h].some(b=>b!==anchor&&b.ms===v)))anchor[key]=v;
          anchor.verified=true;s.doc.wristAnchors[h].sort((a,b)=>a.ms-b.ms);
        }),0,limit);
      }
      r=row('插值');select(r,{pchip:'PCHIP',linear:'线性',hold:'保持'},anchor.interp,v=>api.editAnchors(()=>anchor.interp=v),'插值方式');
      input(r,'路径组 ID',anchor.groupId,v=>api.editAnchors(()=>anchor.groupId=v||null));
      input(row('备注'),'锚点备注',anchor.comment,v=>api.editAnchors(()=>anchor.comment=v));
      button(row(),anchor.verified?'✓ 已核验':'核验锚点',()=>api.editAnchors(()=>anchor.verified=!anchor.verified),anchor.verified);
      node('small',el,'拖动锚点编辑 · Shift 锁时间 · Alt 锁数值 · 右键删除');return;
    }
    const list=[...s.selected].map(i=>s.doc.notes[i]),n=list[0];
    let r=row();
    const title=node('strong',r,!n?'选择谱面上的音符':list.length>1?'批量编辑 · 已选 '+list.length+' 音符':
      n.kind.toUpperCase()+'  #'+n.eventIndex+'  ·  '+n.ms.toFixed(1)+' ms  ·  M'+(n.measureIndex+1),'grow');
    title.title=title.textContent;
    if(!n){node('small',el,'单击选中，Ctrl 加减选，Shift 连选，拖动空白处框选。按 N 定位下个未核验音符。');return}
    const shared=sharedNote(s,n);
    const origin=shared?'共享手法':n.source==='human_edited'?'手改':'预填';
    node('small',r,list.length>1?'已核验 '+list.filter(verified).length+'/'+list.length:
      origin+' · '+(n.ambiguous?'？模糊':verified(n)?'✓ 已核验':shared?'我未核验':'待核验'));
    const airGroup=airControls(row,s,api,list,run);
    const layers=layerPicker(el,s,api,list,airGroup);
    if(list.length===1){
      const stack=s.doc.notes.filter(o=>sameStack(n,o));
      if(stack.length>1){
        r=row('重叠键');
        for(const o of stack)if(!layers.has(o.eventIndex))
          button(r,'#'+o.eventIndex+' '+o.kind.toUpperCase()+' · '+o.fingers.join(' '),
            ()=>api.select([o.eventIndex],false,s.hitLayers),o===n,o.hand);
        const sync=button(r,'同步重叠键手别',()=>syncStackHand(api,n,stack));
        sync.title='将当前手别应用到同层重叠键，保留各自的指法和后续接力。开启同手时同步关联地键与 AIR';
        sync.disabled=stack.every(o=>o.hand===n.hand);
      }
    }
    const slides=list.filter(a=>a.kind==='slide');
    if(slides.length)slidePositionPicker(el,slides,api);
    const longSlides=slides.filter(sustained);
    if(longSlides.length)borrowControl(row,longSlides,'SLIDE',run);
    const holds=list.filter(a=>a.kind==='hold');
    if(holds.length)borrowControl(row,holds,'HOLD',run);
    if(list.some(sustained))render.updateSegment=splitTools(row,s,list.length===1?n:null,api);
    const relay=list.length===1&&n.slideRelays.length>0;
    if(relay){
      const position=render.updateSegment,current=relayFingerPicker(el,s,n,api);
      render.updateSegment=()=>{position?.();current()};
      node('small',el,'下方手别和动作应用于整条，指号和数字键只改首段。','relay-scope');
    }
    const same=k=>list.every(a=>JSON.stringify(a[k])===JSON.stringify(n[k]));
    if(!['hand','subPrimitive','row','fingers','crossIntent','contactX'].every(same))node('span',r,'混合','mixed');
    r=row('手别');
    for(const [h,k,t] of [['L','q','L 左手 Q'],['R','w','R 右手 W'],['BOTH','b','双手 B']])
      button(r,t,()=>run(k),same('hand')&&n.hand===h,h);
    button(r,'互换 X',()=>run('x'));
    const tails=list.filter(a=>a.kind==='airhold'&&!segmentIgnored(a,a.slideRelays.at(-1)));
    if(tails.length){
      r=row('粉尾');
      for(const [v,t] of Object.entries({auto:'自动',lower:'下落 ↓',hold:'保持'}))
        button(r,t,()=>setTailMotion(api,tails,v),tails.every(a=>tailMotion(a)===v))
          .title='自动跟随同手地键 · Alt+单击粉尾切换，重复操作恢复自动';
    }
    r=row('动作');
    ['并指 J','滑扫 S','搓 R','指压 F','AIR 布 A'].forEach((t,i)=>button(r,t,()=>run('jsrfa'[i]),same('primitive')&&n.primitive===primitives[i]));
    r=row('细分');
    for(const [sub,label] of Object.entries(gestures[n.primitive]))if(sub!=='palm_flick')
      button(r,label+(sub==='palm'?' P':''),()=>run(sub),same('subPrimitive')&&n.subPrimitive===sub);
    const pads=list.filter(palmFlickTarget);
    if(pads.length)button(r,gestures.SWEEP_BLADE.palm_flick,()=>run('palm_flick'),pads.every(a=>a.subPrimitive==='palm_flick'))
      .title='同手多押一起张掌横拨，保留手别和 AIR 标注';
    const activeHolds=list.filter(a=>groundLong(a)&&!allIgnored(a));
    if(activeHolds.length){
      r=row('长条');
      button(r,'指接转掌 T',()=>run('t'),activeHolds.every(a=>!!a.holdBodyPosture)).title='保留指压或并指接头，按住后按跨度自动铺掌';
      button(r,'固定宽掌',()=>run('wide_palm'),activeHolds.every(a=>a.holdBodyPosture==='wide_palm'));
    }
    for(const h of ['L','R']){
      r=row(h==='L'?'左指':'右指');r.classList.add('fingers');
      const buttons=[];
      for(let i=1;i<=5;i++){
        const f=h+i,all=list.every(a=>a.fingers.includes(f));
        const b=button(r,f+' '+ '拇食中无小'[i-1],e=>api.edit(a=>{
          if(e.shiftKey||a.primitive!=='INDEP_PRESS'||a.fingers.length>1||a.fingers.includes(f)){
            if(all===a.fingers.includes(f))finger(a,f,true);
          }else finger(a,f,false);
        }),all,h);
        buttons.push(b);
        b.title='横拖选择连续手指 · Shift 追加 · 独立指压点按单选';
        b.setAttribute?.('aria-pressed',String(all));
      }
      digitRange(r,buttons,h,(digits,add)=>{
        const changed=list.filter(a=>pickedDigits(a,h,digits,add).join()!==a.fingers.join());
        if(!changed.length)return;
        api.pause?.();
        api.edit(a=>{
          a.fingers=pickedDigits(a,h,digits,add);
          a.hand=a.fingers.every(f=>f[0]===h)?h:'BOTH';
          delete a.primaryFinger;
        },true,changed.map(a=>a.eventIndex));
      });
    }
    r=row('触板');
    for(const [k,t] of Object.entries({auto:'自动',upper:'上排 U',lower:'下排 D',both:'双排'}))
      button(r,t,()=>api.edit(a=>{a.row=k;a.slideRelays.forEach(q=>q.row=k)}),same('row')&&n.row===k);
    r=row(slides.length?'绝对 X':'落点');
    input(r,'横向 X',same('contactX')?n.contactX:'',v=>api.edit(a=>{
      a.contactX=v;
      if(a.kind==='slide')delete a.slidePosition;
    }),0,16);
    node('small',r,slides.length?'0–16 · 覆盖条内位置':'留空自动 · 0–16');
    r=row('出张');
    for(const [k,t] of Object.entries({auto:'自动',none:'正常',L_over_R:'左压右',R_over_L:'右压左'}))
      button(r,t,()=>api.edit(a=>a.crossIntent=k),same('crossIntent')&&n.crossIntent===k);
    r=row('动作组');button(r,'合并为一笔 G',()=>run('g'));button(r,'解绑 ⇧G',()=>run('g',true));
    node('small',r,same('gestureGroupId')?n.gestureGroupId?.slice(0,10)??'未分组':'混合');
    if(list.length===1&&sustained(n))relayEditor(row,n,s.doc.notes,api);
    if(list.some(a=>a.airAction)){
      const a=list.find(a=>a.airAction).airAction;
      const change=(k,v)=>api.edit(n=>{
        if(!n.airAction)return false;
        const tail=n.kind==='airhold'&&k==='motion'&&v==='lower';
        if(tail)n.airAction.tailMotion='lower';
        const value=tail?'hold':v;
        n.airAction[k]=value;
        if(k==='motion'&&n.primitive==='CLOTH_AIR')n.subPrimitive=value==='dip'?'air_dip':value==='hold'?'air_hold':airborne(n)?'air_wave':'cloth';
      });
      r=row('AIR');
      select(r,{raise:'上抬',hold:'滞空',lower:'下落',wave:'挥击',dip:'短落弹回'},a.motion==='air_dip'?'dip':a.motion,v=>change('motion',v),'动作');
      select(r,{up:'↑',down:'↓',upleft:'↖',upright:'↗',downleft:'↙',downright:'↘'},a.dir,v=>change('dir',v),'方向');
      node('small',r,'峰 cm');input(r,'峰值',a.peakCm,v=>change('peakCm',v??17.25),0,40);
      node('small',r,'目标 X');input(r,'自动',a.targetX,v=>change('targetX',v),0,16);
    }
    r=row();button(r,list.every(verified)?'取消核验 V':'核验 V',()=>run('v'),list.every(verified));
    button(r,'? 模糊跳过 M',()=>run('m'),list.every(a=>a.ambiguous));button(r,'重置为预填',()=>run('reset'));
    r=row();input(r,'备注',same('comment')?n.comment:'',v=>api.edit(a=>a.comment=v));
    const b=n.solverBaseline;node('small',r,(shared?'共享手法 · ':n.source==='model_prefill'?'V4-R1 预填 · ':'')+'原求解器 '+b.hand+' · '+gestures[b.primitive][b.subPrimitive]+' · '+b.fingers.join(' '));
    el.scrollTop=scroll;
  }
  return render;
}
