import {stage3DCanvas} from './stage3d-canvas.mjs';
import {cutLabel,hitTest3D,hitLayers3D,cutAt3D,selectInMarquee3D,HISPEED_PRESETS,HISPEED_MAX,HISPEED_MIN} from '../core/perspective-3d.mjs';
import {setTailMotion} from './inspector.mjs';
import {noteTransaction} from '../core/note-edits.mjs';
import {airTailPlan,tailMotion} from '../core/air-tails.mjs';
import {moveRelay,nearestRelay,relayCandidates} from '../core/relays.mjs';
import {stackHeads,nextHead,labelAt} from '../core/ground-stacks.mjs';
import {buildColumns, computeLayout, columnRange, clipSustainedToColumns, computeLod, headBounds,
  computeFollowScroll, computeZoomAroundPoint, cutAt, hitTestMulti, hitLayersMulti, marquee, selectInMarquee} from '../core/multicolumn-layout.mjs';
import {DEFAULT_VIEW_STATE, rememberScroll, saveViewState} from './view-state.mjs';

import {spanAt} from '../../runtime/v2/group-planner.mjs';
import {clamp} from '../core/interp.mjs';
import {sustained,verified,groundLong,airborne,segmentIgnored} from '../core/schema.mjs';

export const colors={L:'#53e3ed',R:'#ff9b88',BOTH:'#fff'};
export const borrowedAirInk='#9bf7c2';
export function surface(canvas){
  const w=canvas.clientWidth,h=canvas.clientHeight,d=window.devicePixelRatio||1;
  if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
    canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
  }
  const c=canvas.getContext('2d');c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);
  c.font='11px "Segoe UI","Microsoft YaHei",sans-serif';c.textBaseline='middle';
  return {c,w,h};
}
export function line(c,x,y,u,v,color,width=1){
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
export function dot(c,x,y,r,color){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();
}
const palette={tap:'#ff7285',ex:'#ffd15b',flick:'#5cdafa',hold:'#ffb447',slide:'#46adff',air:'#85fa93',
  airhold:'#c490ff',airslide:'#b383ff',crush:'#f4a5f2',mine:'#ba394e'};
export function badge(n){
  if(segmentIgnored(n,n.slideRelays?.[0]))return airborne(n)?'借挥':'借按';
  const h=n.hand==='BOTH'?'双':n.hand;
  if(n.holdBodyPosture)return h+(n.subPrimitive==='join'?'并':'指')+'→'+(n.holdBodyPosture==='wide_palm'?'宽掌':'掌');
  return h+({join:'并',palm:'掌',beat:'拍',sweep:'扫',flick:'拨',palm_flick:'掌拨',glide:'滑',brush:'返',cloth:'布',
    counter:'切',fixed_brace:'守',press:n.fingers.map(f=>f[1]).join(''),air_wave:'挥',air_hold:'持',air_dip:'弹'}[n.subPrimitive]??'搓');
}

// Use the full articulation only when the lane has room. Numbering is always
// anatomical (1 = thumb), including on the mirrored hand.
export function actionLabel(n,width){
  const short=badge(n);
  if(segmentIgnored(n,n.slideRelays?.[0])||n.hand==='BOTH'||n.holdBodyPosture||airborne(n))return short;
  const digits=n.fingers.map(d=>d[1]).join('');
  if(n.subPrimitive==='press')return width>=40+digits.length*7?n.hand+'指 '+digits:short;
  return digits&&width>=32+digits.length*8+8*(short.length-2)?short+' '+digits:short;
}

export function drawAirTail(c,q,s,single=false){
  const {xL,xR,y,n}=q,selected=s.selected.has(n.eventIndex);
  const passive=segmentIgnored(n,n.slideRelays?.at(-1));
  const ink=passive?borrowedAirInk:'#ff99d4',x=(xL+xR)/2,cy=single?y-15:y;
  const hands=passive?[]:airTailPlan(n,s.doc.notes).hands;
  const text=passive?'借挥':hands.length?(hands.length===2?'双':hands[0])+'↓':'';
  const w=text?28:14;
  line(c,xL,y,xR,y,selected?'#fff':ink,selected?3:2);
  c.save();c.beginPath();c.roundRect(x-w/2,cy-7,w,14,6);
  c.fillStyle=passive?'#10362c':text?'#321832':ink;c.fill();c.lineWidth=selected?2:1;
  c.strokeStyle=selected?'#fff':ink;c.stroke();
  if(text){
    c.textAlign='center';c.font='bold 11px "Segoe UI","Microsoft YaHei"';
    c.fillStyle='#fff';c.fillText(text,x,cy,w-4);
  }
  c.restore();
  q.badgeBox={left:x-w/2,right:x+w/2,top:cy-7,bottom:cy+7};
  return {x,y:cy,w};
}

// Keep the note's full lane span for marquee/body hits. Each visible badge
// is a direct edit/brush target, with a gap for cycling the underlying head.
export function drawStack(c,stack,selected,left,right,y,height=14){
  const gap=4,mid=(left+right)/2;
  const width=Math.min(52,(right-left-gap*(stack.length-1))/stack.length);
  const compact=width<22,items=compact?[stack.find(q=>selected.has(q.n.eventIndex))??stack.at(-1)]:stack;
  const w=compact?Math.max(12,right-left):width;
  c.save();c.textAlign='center';c.font='bold '+Math.min(12,height-2)+'px "Segoe UI","Microsoft YaHei"';
  for(const [j,q] of items.entries()){
    const x=mid+(j-(items.length-1)/2)*(w+gap),l=x-w/2,r=x+w/2,top=y-height/2;
    const active=selected.has(q.n.eventIndex),ink=noteInk(c,q.n,l,r);
    // Stacked arrows often have identical hands and directions. Match the
    // Inspector's event numbers so either badge can be picked directly.
    const type=({tap:'点',hold:'长',slide:'滑',flick:'拨'})[q.p.kind]??'#'+q.n.eventIndex;
    const text=compact?(w>=29?badge(q.n):'')+'×'+stack.length:(w>=34?type+' ':'')+badge(q.n);
    c.fillStyle=active?'#eefaff':'#08152e';c.strokeStyle=ink;c.lineWidth=active?2:1;
    c.beginPath();c.roundRect(l,top,w,height,3);c.fill();c.stroke();
    c.fillStyle=active?'#091428':ink;c.fillText(text,x,y,w-3);
    if(!compact)q.badgeBox={left:l,right:r,top,bottom:top+height};
  }
  c.restore();
  return {x:mid,y,w:items.length*(w+gap)-gap,h:height};
}
function drawGrid(c,L,i,lod){
  const left=L.trackLeft(i),right=L.trackRight(i),top=L.colTop(i),base=L.baselineY;
  for(let lane=0;lane<=16;lane++){
    const x=L.laneToX(i,lane);
    if(lane%4===0&&lane<16){
      c.fillStyle=lane%8?'#0d1b33':'#0a1529';
      c.fillRect(x,top,L.laneW*4,base-top);
    }
    if(lane%4===0||L.laneW>=3.5)line(c,x,top,x,base,lane%4?'#162742':'#314866');
  }
  c.textAlign='right';c.font='10px Consolas,"Segoe UI",monospace';
  let lastY=Infinity;
  for(const m of L.columns[i].measures){
    const y=L.tickToY(i,m.startTick),beat=m.lengthTicks*L.pxPerTick/m.num;
    if(m.num>1&&beat>=10)for(let j=1;j<m.num;j++)line(c,left,y-j*beat,right,y-j*beat,'#1c2f4a');
    if(m.barlineHidden)c.setLineDash([3,3]);
    line(c,left-2,y,right,y,m.barlineHidden?'#283d58':'#405c7d');
    c.setLineDash([]);
    if(lastY-y>=11){
      c.fillStyle='#abc1dc';c.fillText(String(m.index+1).padStart(2,'0'),left-9,y);
      lastY=y;
    }
  }
  line(c,left,top,right,top,'#405c7d');
  if(lod===2){
    c.textAlign='center';c.fillStyle='#93aecf';
    for(let j=0;j<16;j+=L.laneW>=12?1:4)c.fillText(j+1,L.laneToX(i,j+.5),top-8);
  }
  c.textAlign='left';
}

function drawNow(c,L,ms,shapes){
  const {colIndex:i,y,x}=L.msToPoint(ms);
  if(i<L.firstCol||i>L.lastCol)return;
  c.fillStyle='#8dece430';c.fillRect(x-4,y-3,L.trackW+6,6);
  let start=x-4;
  for(const q of shapes.filter(q=>q.colIndex===i&&q.top<=y+1&&q.bottom>=y-1).sort((a,b)=>a.x-b.x)){
    if(q.x>start)line(c,start,y,q.x,y,'#8dece4',2);
    start=Math.max(start,q.r);
  }
  line(c,start,y,L.trackRight(i)+2,y,'#8dece4',2);
  c.fillStyle='#8dece4';c.beginPath();c.moveTo(x-7,y-4);c.lineTo(x,y);c.lineTo(x-7,y+4);c.fill();
}

export function handInk(c,hand,x,r){
  if(hand!=='BOTH')return colors[hand];
  const ink=c.createLinearGradient(x,0,r,0);
  ink.addColorStop(0,colors.L);ink.addColorStop(1,colors.R);
  return ink;
}
export function noteInk(c,n,x,r){
  return n.ignoreAirMotion||n.slideRelays?.[0]?.ignoreMotion?borrowedAirInk:handInk(c,n.hand,x,r);
}

function drawHead(c,q,lod,showText){
  const {p,n,x,r,top,bottom,active,color}=q,w=r-x,h=bottom-top;
  if(!n){
    c.fillStyle='#651e31';c.fillRect(x,top,w,h);
    c.save();c.beginPath();c.rect(x,top,w,h);c.clip();
    for(let a=x-h;a<r;a+=5)line(c,a,bottom,a+h,top,'#f05a70',1.6);
    c.restore();return;
  }
  const ok=verified(n),ink=noteInk(c,n,x,r),mark=ok||n.ambiguous;
  c.beginPath();c.roundRect(x,top,w,h,Math.min(lod+1,w/2));
  c.fillStyle=n.ambiguous?'#54647b':color;
  c.globalAlpha=ok?(lod ? .94 : .92):(lod ? .60 : .52);c.fill();c.globalAlpha=1;
  c.lineWidth=active?2:1.2;c.strokeStyle=active?'#fff':!lod&&!ok?'#233654':ink;
  if(!ok&&!active)c.setLineDash([3,2]);
  c.stroke();c.setLineDash([]);
  line(c,x,bottom-1.1,r,bottom-1.1,ink,2+lod*.5);
  const air=p.kind.startsWith('air')&&!n.ignoreAirMotion;
  const arrow=air?({up:'↑',down:'↓',upright:'↗',upleft:'↖',downleft:'↙',downright:'↘'}[p.airDir]??'↑'):p.kind==='flick'?'↔':'';
  const showMark=mark&&showText&&(lod===2||w>=26);
  if(lod&&showText&&w>=(lod===2?16:20)){
    const text=(lod===2?arrow:'')+actionLabel(n,w-(showMark?11:4)-(arrow?10:0));
    c.font='bold '+(lod===2?Math.min(12,h-1):9.5)+'px "Segoe UI","Microsoft YaHei",sans-serif';
    c.fillStyle=ok?'#051226':'#fff';
    c.fillText(text,x+2,top+h/2-1,w-(showMark?(w>=26?11:8):4));
  }else if(air){
    const down=p.airDir?.startsWith('down'),dx=p.airDir?.endsWith('left')?-1:p.airDir?.endsWith('right')?1:0;
    const mid=(x+r)/2,d=Math.min(3,w/2);
    c.fillStyle='#95ff9f';c.beginPath();c.moveTo(mid-d,top);c.lineTo(mid+d,top);
    c.lineTo(mid+dx*d,top+(down?3:-3));c.fill();
  }
  if(mark){
    const tint=ok?'#58e7a2':'#c6cfda';
    if(showMark){
      const radius=w>=26?4.5:3.5;
      dot(c,r-radius,top+radius,radius,'#10253c');
      c.font='bold '+(radius*2)+'px "Segoe UI"';c.fillStyle=tint;c.textAlign='center';
      c.fillText(ok?'✓':'?',r-radius,top+radius);c.textAlign='left';
    }else dot(c,r-Math.min(2.5,w/2),top+1,Math.min(2.5,w/2),tint);
  }
}

// Add tempo changes as vertices too: spanAt interpolates in ms, the staff in ticks.
function pathPoints(p,L,seg){
  const {colIndex:i,segStartMs:a,segEndMs:b}=seg;
  const times=[a,b];
  for(const node of p.nodes??[])if(node.ms>a&&node.ms<b)times.push(node.ms);
  for(const t of L.tempoChanges)if(t>a&&t<b)times.push(t);
  return times.sort((x,y)=>x-y).map(t=>{
    const [l,r]=spanAt(p,t);
    return [L.laneToX(i,l),L.laneToX(i,r),L.tickToY(i,L.toTick(t))];
  });
}

function beginTrack(c,L,i){
  c.save();c.beginPath();
  c.rect(L.trackLeft(i)-1,0,L.trackW+2,L.viewport.height);c.clip();
}

function drawBody(c,L,q,cuts){
  const {n,p,active,color}=q;
  for(const seg of clipSustainedToColumns(p,L)){
    const points=pathPoints(p,L,seg);
    beginTrack(c,L,seg.colIndex);
    c.beginPath();
    for(const [l,,y] of points)c.lineTo(l,y);
    for(let k=points.length-1;k>=0;k--)c.lineTo(points[k][1],points[k][2]);
    c.closePath();c.fillStyle=color+(active?'73':'42');c.fill();
    c.strokeStyle=active?'#fff':color;c.lineWidth=active?1.7:1;
    if(p.kind==='crush')c.setLineDash([3,4]);
    c.stroke();c.setLineDash([]);
    const [l,r,y]=points.at(-1);
    if(seg.continuedFromPrev){
      const [x,u,v]=points[0];line(c,x,v,u,v,'#c6e6ff',2);
    }
    if(seg.continuesToNext){
      c.setLineDash([3,2]);line(c,l,y,r,y,'#e3f4ff',2);c.setLineDash([]);
      const m=(l+r)/2;
      line(c,m-3,y-1,m,y-4,'#e3f4ff');line(c,m,y-4,m+3,y-1,'#e3f4ff');
    }else{
      line(c,l,y,r,y,color,2);dot(c,(l+r)/2,y,2,color);
    }
    c.restore();
  }
  if(n.ignoreHoldBody||n.ignoreAirMotion)return;
  for(const [j,part] of n.slideRelays.entries()){
    for(const seg of clipSustainedToColumns(part,L)){
      const points=pathPoints(p,L,seg);
      beginTrack(c,L,seg.colIndex);
      c.beginPath();
      for(const [x,,y] of points)c.lineTo(x+1,y);
      c.strokeStyle=part.ignoreMotion?borrowedAirInk:colors[part.hand];c.lineWidth=2.4;c.stroke();c.restore();
    }
    if(!j)continue;
    const {colIndex:i,y}=L.msToPoint(part.startMs);
    if(i<L.firstCol||i>L.lastCol||y< -6||y>L.viewport.height+6)continue;
    const [l,r]=spanAt(p,part.startMs);
    const left=L.trackLeft(i),right=L.trackRight(i);
    cuts.push({i:n.eventIndex,j,colIndex:i,active:Boolean(active),y,
      x:clamp(L.laneToX(i,l),left,right),r:clamp(L.laneToX(i,r),left,right),
      text:cutLabel(n,j)});
  }
}

function drawCuts(c,L,cuts,shapes,lod){
  const occupied=[];
  c.font='bold 10px "Segoe UI"';
  for(const q of cuts){
    const {x,y,r,colIndex:i}=q;
    beginTrack(c,L,i);
    line(c,x,y,r,y,'#ffdf7c',lod?2.5:1.8);dot(c,x,y,lod?3.5:2.5,'#ffdf7c');
    c.restore();
    if(lod!==2&&!q.active)continue;
    const w=Math.min(L.trackW,Math.max(26,q.text.length*6+5));
    const left=clamp(x,L.trackLeft(i),L.trackRight(i)-w);
    const top=[y-14,y+2].find(a=>a>=0&&a+12<=L.viewport.height&&(lod!==2||a>=L.colTop(i))&&
      !occupied.some(b=>b.i===i&&Math.abs(b.a-a)<12)&&
      !shapes.some(b=>b.x<left+w&&b.r>left&&b.top<a+12&&b.bottom>a));
    if(top===undefined)continue;
    occupied.push({i,a:top});
    c.fillStyle='#ffdf7c';c.fillRect(left,top,w,12);c.fillStyle='#142033';c.fillText(q.text,left+2,top+6,w-4);
  }
}

// A preset describes an action, never a chart position, group or verification history.
export function copyPreset(n){
  if(!n)return null;
  const {hand,primitive,subPrimitive,fingers,row,contactX,crossIntent,airAction,primaryFinger}=n;
  return structuredClone({hand,primitive,subPrimitive,fingers,row,contactX,crossIntent,airAction,primaryFinger,
    holdBodyPosture:n.holdBodyPosture??null,slidePosition:n.slidePosition??null,
    ...(n.ignoreHoldBody===true?{ignoreHoldBody:true}:{}),
    ...(airborne(n)&&n.ignoreAirMotion===true?{ignoreAirMotion:true}:{})});
}
export function presetStroke(s,api,preset){
  const touched=new Set(),tx=noteTransaction(s,api);
  return {
    touch(i){
      if(!preset||i==null||touched.has(i))return false;
      // A borrowed wave is a motion override, not a pose to paste onto
      // the FLICK below it or another AIR's stored hand, arc and relays.
      if(preset.ignoreAirMotion&&!airborne(s.doc.notes[i]))return false;
      touched.add(i);
      tx.apply(n=>{
        if(preset.ignoreAirMotion){n.ignoreAirMotion=true;return}
        Object.assign(n,structuredClone(preset));
        if(n.kind!=='airhold'&&n.airAction)delete n.airAction.tailMotion;
        if(!groundLong(n)||!preset.holdBodyPosture)delete n.holdBodyPosture;
        if(n.kind!=='hold'||preset.ignoreHoldBody!==true)delete n.ignoreHoldBody;
        delete n.ignoreAirMotion;
        if(n.kind!=='slide'||preset.slidePosition==null)delete n.slidePosition;
        if(!n.primaryFinger)delete n.primaryFinger;
      },true,[i],{assignHand:true});
      return true;
    },
    finish:tx.finish
  };
}
export function chartCanvas(el,s,api){
  let scene,shapes=[],cuts=[],bodies=[],tails=[],area,drag,hover,anchor=null;
  let model,source,L,scroll={scrollX:0},reveal=false,cache;
  const view=s.view??{...DEFAULT_VIEW_STATE,scrollByChart:{}};
  const $=id=>document.querySelector('#'+id);
  const context=$('context'),bar=$('chartScroll'),mpc=$('measuresPerCol');
  const stage=()=>view.viewMode==='stage3d';
  const cabinet=stage3DCanvas(el,s,view,draw,api.rate);
  cabinet.show(stage());
  $('stageMarks').checked=view.stageMarks;
  $('stageMarks').onchange=e=>{view.stageMarks=e.target.checked;draw();save()};
  const multi=()=>view.viewMode==='multi';
  const state=()=>({...view,...scroll});
  const save=debounce=>{if(s.view)saveViewState(view,debounce)};
  function speed(value){
    view.hiSpeed=clamp(value,HISPEED_MIN,HISPEED_MAX);
    hover=null;syncControls();draw();save();
  }
  $('hiSpeed').oninput=e=>speed(+e.target.value);
  for(const v of HISPEED_PRESETS)$('speed'+v).onclick=()=>speed(v);
  function syncControls(){
    $('hiSpeedBar').hidden=!stage();$('overlayLabel').hidden=stage();
    $('hiSpeed').value=view.hiSpeed;$('hiSpeedVal').textContent=view.hiSpeed.toFixed(view.hiSpeed*2%1?2:1);
    for(const v of HISPEED_PRESETS)$('speed'+v).classList?.toggle('active',v===view.hiSpeed);
    for(const id of ['single','multi','stage3d']){
      const active=view.viewMode===id;
      $(id).classList?.toggle('active',active);$(id).setAttribute?.('aria-pressed',active);
    }
    mpc.hidden=$('zoomBar').hidden=!multi();mpc.value=String(view.measuresPerCol);
    bar.hidden=!multi()||!L?.maxScrollX;
    if(!multi()||!L)return;
    if(!bar.hidden){
      const w=bar.clientWidth,thumb=Math.max(20,w*L.viewport.width/L.contentW);
      bar.setAttribute?.('aria-valuemax',L.maxScrollX);
      bar.setAttribute?.('aria-valuenow',L.scrollX);
      bar.style?.setProperty('--thumb',thumb+'px');
      bar.style?.setProperty('--offset',(w-thumb)*L.scrollX/L.maxScrollX+'px');
    }
    $('zoomPct').textContent=Math.round(L.effectiveZoom*100)+'%';
    for(const [id,z] of [['fit',0],['actual',1],['detail',2.5]]){
      $(id).classList?.toggle('active',z?!view.fitMode&&view.zoom===z:view.fitMode);
    }
  }
  function setMode(mode){
    if(mode===view.viewMode)return;
    if(drag)finishDrag();
    scene=null;context.hidden=true;el.style.cursor='crosshair';
    view.viewMode=mode;hover=drag=area=null;cache=null;
    cabinet.show(stage());reveal=multi();syncControls();draw();save();
  }
  $('stage3d').onclick=()=>setMode('stage3d');
  $('single').onclick=()=>setMode('single');$('multi').onclick=()=>setMode('multi');
  mpc.onchange=()=>{view.measuresPerCol=+mpc.value;reveal=true;scroll={scrollX:0};draw();save()};
  bar.onkeydown=e=>{
    const target={Home:0,End:L.maxScrollX,ArrowLeft:L.scrollX-L.colStride,ArrowRight:L.scrollX+L.colStride}[e.key];
    if(target==null)return;
    e.preventDefault();e.stopPropagation();api.pause();scroll.scrollX=target;draw();
  };
  let thumbOffset=0;
  function dragScroll(e){
    const rail=bar.getBoundingClientRect();
    const thumb=parseFloat(bar.style.getPropertyValue('--thumb'));
    const travel=Math.max(1,rail.width-thumb);
    const x=e.clientX-rail.left;
    if(e.type==='pointerdown'){
      const offset=x-travel*L.scrollX/L.maxScrollX;
      thumbOffset=offset>=0&&offset<=thumb?offset:thumb/2;
    }
    scroll.scrollX=(x-thumbOffset)*L.maxScrollX/travel;
    draw();
  }
  bar.onpointerdown=e=>{
    if(e.button||!L?.maxScrollX)return;
    e.preventDefault();api.pause();bar.setPointerCapture(e.pointerId);dragScroll(e);
  };
  bar.onpointermove=e=>{if(bar.hasPointerCapture(e.pointerId))dragScroll(e)};
  bar.onlostpointercapture=()=>save();
  function zoom(z,x,y,debounce=false){
    if(!L)return;
    const {width,height}=L.viewport,now=L.msToPoint(s.now,8);
    const preset=x==null;
    if(preset){
      const visible=now.x>=0&&now.x<=width&&now.y>=0&&now.y<=height;
      x=visible?now.x:width/2;y=visible?now.y:height/2;
    }
    const next=computeZoomAroundPoint(model,L.viewport,state(),z??L.fitZoom,x,y);
    if(preset&&L.trackLeft(now.colIndex)>=0&&L.trackRight(now.colIndex)<=width){
      const target=computeLayout(model,L.viewport,next);
      const left=target.colLeft(now.colIndex),right=target.trackRight(now.colIndex);
      next.scrollX=clamp(next.scrollX+Math.min(0,left-10)+Math.max(0,right-width+10),0,target.maxScrollX);
    }
    view.fitMode=z==null;view.zoom=next.zoom;
    scroll={scrollX:next.scrollX,scrollY:view.fitMode?undefined:next.scrollY};
    hover=null;draw();save(debounce);
  }
  $('zoomOut').onclick=()=>{if(L)zoom(L.effectiveZoom/1.2)};
  $('zoomIn').onclick=()=>{if(L)zoom(L.effectiveZoom*1.2)};
  $('fit').onclick=()=>zoom(null);$('actual').onclick=()=>zoom(1);$('detail').onclick=()=>zoom(2.5);
  syncControls();

  function prepare(){
    if(source!==s.pc){
      source=s.pc;model=L=cache=area=drag=hover=anchor=null;
      const saved=view.scrollByChart[s.doc.chart.chartKey];
      scroll=saved?{...saved}:{scrollX:0};
      reveal=!saved;
    }
    if(!multi()||model?.measuresPerCol===view.measuresPerCol)return;
    model=buildColumns(s.pc,view.measuresPerCol,s.doc.chart.durationMs);
    model.tempoChanges=(s.pc.bpms??[]).slice(1).map(b=>b.ms);
    // Store geometry only. Undo replaces label objects, so resolve labels at draw time.
    for(const col of model.columns)col.events=[];
    const lookup=computeLayout(model,{width:0,height:0});
    for(const p of s.pc.notes){
      const index=s.index.get(p.id);
      if(index==null&&p.kind!=='mine')continue;
      const [first,last]=columnRange(p,lookup);
      const event={p,index,first};
      for(let i=first;i<=last;i++)model.columns[i].events.push(event);
    }
  }
  function pan(x,y){
    scroll={scrollX:x,scrollY:y};
  }
  function draw(){
    if(!s.doc||s.synth===null||!(stage()?cabinet.overlay:el).clientHeight)return;
    prepare();
    if(stage()){
      scene=cabinet.render(hover,drag);shapes=scene?.heads??[];return;
    }
    if(!multi())return drawSingle();
    const {c,w:width,h:height}=surface(el),viewport={width,height},prev=L;
    // Keep the baseline pinned across wrist panel resizes if it was at the bottom.
    if(prev&&prev.viewport.height!==height&&prev.scrollY===prev.maxScrollY)scroll.scrollY=undefined;
    L=computeLayout(model,viewport,state());
    if(s.playing||reveal){
      const next=computeFollowScroll(L,s.now,{playing:s.playing,forceReveal:reveal});
      // Opening a chart or regrouping measures reveals NOW horizontally only.
      if(scroll.scrollY==null)next.scrollY=L.scrollY;
      reveal=false;
      if(next.scrollX!==L.scrollX||next.scrollY!==L.scrollY){
        pan(next.scrollX,next.scrollY);L=computeLayout(model,viewport,state());
      }
    }
    scroll={scrollX:L.scrollX,scrollY:L.scrollY};
    const pos=view.scrollByChart[s.doc.chart.chartKey];
    if(!prev||pos?.scrollX!==scroll.scrollX||pos?.scrollY!==scroll.scrollY){
      rememberScroll(view,s.doc.chart.chartKey,scroll);save(true);
    }
    const changed=!prev||prev.viewport.width!==width||prev.viewport.height!==height||
      prev.scrollX!==L.scrollX||prev.scrollY!==L.scrollY||prev.effectiveZoom!==L.effectiveZoom||
      prev.columns!==L.columns;
    if(changed||!s.playing)syncControls();
    // During playback only the playhead changes between turns of the page.
    if(!s.playing||changed||cache?.synth!==s.synth||cache?.selected!==s.selected||
        cache?.overlay!==view.overlay||cache?.width!==el.width||cache?.height!==el.height)cache=null;
    if(s.playing&&!cache&&typeof OffscreenCanvas!=='undefined'){
      const layer=new OffscreenCanvas(el.width,el.height),ctx=layer.getContext('2d');
      ctx.setTransform(c.getTransform());ctx.textBaseline='middle';
      drawMulti(ctx);
      cache={layer,synth:s.synth,selected:s.selected,overlay:view.overlay,width:el.width,height:el.height};
    }
    if(cache)c.drawImage(cache.layer,0,0,width,height);
    else drawMulti(c);
    drawNow(c,L,s.now,shapes);
    if(drag?.box)for(const {left,right,top,bottom} of marquee(L,drag).rects){
      c.fillStyle='#53e3d43b';c.fillRect(left,top,right-left,bottom-top);
      c.strokeStyle=colors.L;c.lineWidth=1.4;c.strokeRect(left,top,right-left,bottom-top);
    }
  }
  function drawMulti(c){
    const {width,height}=L.viewport,lod=computeLod(L);
    shapes=[];cuts=[];bodies=[];
    const headGroups=[];
    for(let i=L.firstCol;i<=L.lastCol;i++){
      if(L.trackLeft(i)>width+26)continue;
      drawGrid(c,L,i,lod);
      const heads=[];
      headGroups.push({i,heads});
      let total=0,done=0;
      for(const {p,index,first} of L.columns[i].events){
        const n=s.doc.notes[index],active=n&&s.selected.has(index);
        const color=n?.ignoreAirMotion?borrowedAirInk:palette[p.kind==='tap'&&p.isEx?'ex':p.kind]??palette.tap;
        if(n&&p.endMs>p.ms&&i===Math.max(first,L.firstCol))bodies.push({p,n,active,color});
        if(first!==i)continue;
        if(n){total++;if(verified(n))done++}
        const bounds=headBounds(L,i,p,lod);
        if(!bounds||bounds.bottom<0||bounds.top>height||bounds.r<0||bounds.x>width)continue;
        const q={p,n,active,color,...bounds};
        heads.push(q);if(n)shapes.push(q);
      }
      c.fillStyle=!total?'#1a2840':!done?'#273a57':total===done?'#58e7a2':'#4faee8';
      c.fillRect(L.trackLeft(i),L.baselineY+3,L.trackW,3);
    }
    for(const body of bodies)drawBody(c,L,body,cuts);
    for(const {i,heads} of headGroups){
      beginTrack(c,L,i);
      if(view.overlay)for(const hand of ['L','R']){
        c.beginPath();
        for(let y=Math.max(0,L.colTop(i));y<=Math.min(height,L.baselineY);y+=3){
          const ms=L.toMs(L.yToTick(i,y));
          c.lineTo(L.laneToX(i,s.synth.sample(hand,ms).x),y);
        }
        c.strokeStyle=colors[hand];c.lineWidth=1.4;c.stroke();
      }
      const stacks=stackHeads(heads),labels=[];
      for(const q of heads){
        const free=q.n&&!q.stack&&lod&&q.r-q.x>=(lod===2?16:20)&&!labels.some(a=>
          a.r>q.x&&a.x<q.r&&a.bottom>q.top&&a.top<q.bottom);
        if(free)labels.push(q);
        drawHead(c,q,lod,free);
      }
      for(const stack of stacks){
        const q=stack[0];
        drawStack(c,stack,s.selected,q.x,q.r,(q.top+q.bottom)/2,Math.max(8,q.bottom-q.top));
      }
      c.restore();
    }
    if(hover&&!drag&&!s.playing){
      const {colIndex:i,y}=L.msToPoint(hover.ms);
      const [a,b]=spanAt(s.activeNotes[hover.i],hover.ms);
      beginTrack(c,L,i);
      c.setLineDash([3,2]);line(c,L.laneToX(i,a),y,L.laneToX(i,b),y,'#fff',1.6);
      c.restore();
    }
    drawCuts(c,L,cuts,shapes,lod);
  }
  function drawSingle(){
    const scale=view.singleScale;
    const {c,w,h}=surface(el);if(!s.doc||!h)return;
    c.textAlign='left';
    const lane=(w-68)/16,X=x=>49+x*lane,now=h*.82,Y=t=>now-(t-s.now)*scale;
    const start=s.now-(h-now+15)/scale,end=s.now+(now+15)/scale;
    area={X,Y,T:y=>s.now+(now-y)/scale};
    shapes=[];cuts=[];tails=[];
    for(let i=0;i<=16;i++){
      if(i%8===0&&i<16){c.fillStyle='#0e1d35';c.fillRect(X(i),0,lane*4,h)}
      line(c,X(i),0,X(i),h,i%4?'#1a2d46':'#39516c',i%4?1:1.5);
    }
    for(const m of s.pc.measures){
      if(m.endMs<start||m.startMs>end)continue;
      for(let i=1;i<m.num;i++){
        const y=Y(s.pc.tickToMs(m.startTick+m.lengthTicks*i/m.num));
        line(c,X(0),y,X(16),y,'#233853');
      }
      const y=Y(m.startMs);line(c,39,y,X(16),y,'#45617c');
      if(Math.abs(y-now)>=12){c.fillStyle='#96b1ce';c.fillText('M'+(m.index+1),7,y)}
    }
    c.fillStyle='#53e3d414';c.fillRect(X(0),now-5,16*lane,10);
    line(c,42,now,w-8,now,'#8dece4',2);c.fillStyle='#53e3d4';c.fillText('NOW',6,now);
    const heads=[];
    for(const p of s.pc.notes){
      if(p.ms>end||p.endMs<start)continue;
      const n=s.doc.notes[s.index.get(p.id)],mine=p.kind==='mine';
      if(!n&&!mine)continue;
      const color=n?.ignoreAirMotion?borrowedAirInk:palette[p.kind==='tap'&&p.isEx?'ex':p.kind]??palette.tap;
      const active=n&&s.selected.has(n.eventIndex);
      const y=Y(p.ms),x=X(p.l)+1,r=X(p.r+1)-1;
      const item={n,p,x,r,y,active,mine,color};
      if(n)shapes.push(item);
      if(p.endMs>p.ms){
        const times=[p.ms,...(p.nodes??[]).map(q=>q.ms).filter(t=>t>p.ms&&t<p.endMs),p.endMs];
        const points=times.map(t=>[...spanAt(p,t).map(X),Y(t)]);
        if(p.kind==='airhold'){
          const [xL,xR,y]=points.at(-1);
          tails.push({n,p,xL,xR,y,tail:true,ms:p.endMs});
        }
        c.beginPath();for(const [l,,y] of points)c.lineTo(l+2,y);
        for(const [,r,y] of [...points].reverse())c.lineTo(r-2,y);
        c.closePath();c.fillStyle=color+(active?'77':'3f');c.fill();
        c.strokeStyle=active?'#fff':color;c.lineWidth=active?2:1.4;
        if(p.kind==='crush')c.setLineDash([3,5]);c.stroke();c.setLineDash([]);
        for(const [l,r,y] of points.slice(1)){
          line(c,l,y,r,y,color,2);dot(c,(l+r)/2,y,3,p.kind.startsWith('air')?'#91ff96':color);
        }
        if(p.kind==='crush')for(let y=Math.max(0,Y(p.endMs));y<Math.min(h,Y(p.ms));y+=9){
          const [a,b]=spanAt(p,area.T(y));dot(c,X((a+b)/2),y,2,color);
        }
        if(!n.ignoreHoldBody&&!n.ignoreAirMotion)for(const [j,seg] of n.slideRelays.entries()){
          const a=seg.startMs,b=seg.endMs;
          line(c,X(spanAt(p,a)[0])+5,Y(a),X(spanAt(p,b)[0])+5,Y(b),seg.ignoreMotion?borrowedAirInk:colors[seg.hand],3);
          if(!j)continue;
          const [l,r]=spanAt(p,a).map(X);
          cuts.push({i:n.eventIndex,j,x:l,r,y:Y(a),text:cutLabel(n,j,' → ')});
        }
      }
      heads.push(item);
    }
    if(document.querySelector('#overlay').checked){
      for(const hand of ['L','R']){
        c.beginPath();for(let y=0;y<h;y+=3)c.lineTo(X(s.synth.sample(hand,area.T(y)).x),y);
        c.strokeStyle=colors[hand];c.lineWidth=2;c.stroke();
      }
    }
    const stacks=stackHeads(shapes);
    for(const item of heads){
      const {p,n,x,r,y,active,mine,color}=item;
      const air=p.kind.startsWith('air'),top=y-(air?21:8),width=r-x;
      item.top=top;
      c.save();c.globalAlpha=y>now+9?.48:1;
      if(mine){
        c.fillStyle='#48192c';c.fillRect(x,top,width,14);
        for(let a=x;a<r-7;a+=8)line(c,a,top+13,a+7,top+1,color,3);
        c.restore();continue;
      }
      const ink=noteInk(c,n,x,r);
      const ok=verified(n);
      c.fillStyle=active?'#f1f6ff':n.ambiguous?'#50627a':color+(ok?'ed':'99');
      c.beginPath();c.roundRect(x,top,width,15,3);c.fill();
      c.lineWidth=active?2.5:1.3;c.strokeStyle=active?'#fff':ink;
      if(!ok)c.setLineDash([4,3]);c.stroke();c.setLineDash([]);
      line(c,x+1,top+14,r-1,top+14,ink,3);
      const arrow=air&&!segmentIgnored(n,n.slideRelays?.[0])?({up:'↑',down:'↓',upright:'↗',upleft:'↖',downleft:'↙',downright:'↘'}[p.airDir]??'↑'):p.kind==='flick'?'↔':'';
      c.fillStyle=active||ok?'#051226':'#fff';c.font='bold 12px "Segoe UI","Microsoft YaHei"';
      const freeWidth=Math.max(9,width-(ok||n.ambiguous?17:8));
      if(!item.stack)c.fillText(arrow+actionLabel(n,freeWidth-(arrow?10:0)),x+4,top+7,freeWidth);
      if(ok||n.ambiguous){dot(c,r-5,top+3,6,'#10253c');c.fillStyle=ok?'#5affae':'#c6cfda';c.fillText(ok?'✓':'?',r-9,top+3)}
      c.restore();
    }
    for(const q of tails)drawAirTail(c,q,s,true);
    for(const stack of stacks){
      const q=stack[0];
      drawStack(c,stack,s.selected,q.x,q.r,q.top+7);
    }
    if(hover&&!drag){
      const y=Y(hover.ms),[a,b]=spanAt(s.activeNotes[hover.i],hover.ms).map(X);
      c.setLineDash([4,3]);line(c,a,y,b,y,'#fff',2);c.setLineDash([]);
    }
    for(const q of cuts){
      line(c,q.x,q.y,q.r,q.y,'#ffdf7c',3);dot(c,q.x,q.y,5,'#ffdf7c');
      c.fillStyle='#ffdf7c';c.fillRect(q.x,q.y-16,48,15);c.fillStyle='#142033';c.fillText(q.text,q.x+4,q.y-8);
    }
    if(drag?.box){const {x,y,u,v}=drag;c.fillStyle='#53e3d42c';c.fillRect(x,y,u-x,v-y);c.strokeStyle=colors.L;c.strokeRect(x,y,u-x,v-y)}
    c.fillStyle='#091428ee';c.fillRect(0,0,w,17);c.fillStyle='#9eb4d3';c.textAlign='center';
    for(let i=0;i<16;i++)c.fillText(i+1,X(i+.5),9);
    c.textAlign='left';
  }
  // Capture the hit list before a touch seek changes the projection.
  // These are selection candidates only. Editing still uses s.selected.
  function layersAt(x,y,q){
    const ids=new Set([q.n.eventIndex]);
    if(stage()||multi()){
      const layers=stage()?hitLayers3D(scene,x,y):hitLayersMulti(shapes,bodies,L,x,y);
      for(const i of layers)ids.add(i);
    }else{
      const ms=area.T(y);
      for(const item of shapes){
        const {p,n}=item;
        if(!n||!sustained(n))continue;
        const head=x>=item.x&&x<=item.r&&y>=item.top-2&&y<=item.top+17;
        if(!head&&(ms<p.ms||ms>p.endMs))continue;
        const [l,r]=spanAt(p,clamp(ms,p.ms,p.endMs)).map(area.X);
        if(head||(x>=l-2&&x<=r+2))ids.add(n.eventIndex);
      }
    }
    return [...ids].filter(i=>s.doc.notes[i]&&sustained(s.doc.notes[i]));
  }
  function hit(x,y,after){
    if(stage())return hitTest3D(scene,x,y,after);
    const label=labelAt(shapes,x,y);
    if(label)return label;
    if(multi())return nextHead(hitTestMulti(shapes,bodies,L,x,y),after);
    const head=shapes.findLast(q=>x>=q.x&&x<=q.r&&y>=q.top-2&&y<=q.top+17);
    // Keep the ground badge and cycling gap usable on a stacked chord.
    const tail=labelAt(tails,x,y)??tails.findLast(q=>!head?.stack&&x>=q.xL-2&&x<=q.xR+2&&Math.abs(q.y-y)<=(head?2:6));
    if(tail)return tail;
    if(head)return nextHead(head,after);
    const ms=area.T(y);
    return shapes.findLast(q=>{
      if(ms<=q.p.ms||ms>=q.p.endMs)return false;
      const [l,r]=spanAt(q.p,ms).map(area.X);return l<=x&&x<=r;
    });
  }
  const timeAt=(x,y,q)=>q?.tail?q.ms:stage()?(scene.unproject(x,y,q?.worldY)?.ms??s.now):
    multi()?L.pointToTime(x,y).ms:area.T(y);
  const ready=()=>stage()?scene:multi()?L:area;
  const handle=(x,y)=>stage()?cutAt3D(scene,x,y):cutAt(cuts,x,y);
  const touch=e=>s.touch&&(e.pointerType==='touch'||e.pointerType==='pen'||s.touch.multi);
  function touchTap(d){
    const {x,y,add}=d,q=hit(x,y,!add&&s.selected.size===1?[...s.selected][0]:null);
    if(!q){
      if(!add)api.select([]);
      return;
    }
    const ids=new Set(add?s.selected:[]),i=q.n.eventIndex,layers=layersAt(x,y,q);
    if(ids.has(i))ids.delete(i);else ids.add(i);
    // Keep the chart still while accumulating a chord or sweep. A normal
    // tap seeks to the struck note or to the chosen point on a held body.
    if(!add){
      const t=timeAt(x,y,q);
      const head=labelAt(shapes,x,y)||(!stage()&&y>=q.top-2&&y<=q.top+17)||
        (stage()&&q.top!=null);
      api.seek(!head&&sustained(q.n)&&t>q.n.ms&&t<=q.n.endMs?t:q.n.ms);
    }
    anchor=i;api.select(ids,ids.size>1,ids.size?layers:[]);
  }
  function brushTo(x,y){
    // Pointer events may skip narrow far-away heads during a fast stroke.
    const dx=x-drag.x,dy=y-drag.y,steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2));
    let changed=false;
    for(let j=1;j<=steps;j++){
      const u=drag.x+dx*j/steps,v=drag.y+dy*j/steps;
      let q=hit(u,v);
      if(q?.stack&&!labelAt(shapes,u,v))q=q.stack.find(a=>s.selected.has(a.n.eventIndex))??q;
      if(drag.stroke.touch(q?.n.eventIndex))changed=true;
    }
    drag.x=x;drag.y=y;
    if(changed){draw();api.previewStroke?.()}
  }
  function pointerDown(e){
    const target=e.currentTarget??(stage()?cabinet.overlay:el);
    if(!ready()||e.button>1)return;
    if(touch(e)&&e.isPrimary===false)return;
    const x=e.offsetX,y=e.offsetY;
    if(stage()&&y>scene.g.screenBottomY)return;
    if(multi()&&(e.button===1||e.altKey)){
      e.preventDefault();api.pause();target.setPointerCapture(e.pointerId);
      drag={pan:true,x,y,...scroll};el.style.cursor='grabbing';hover=null;return;
    }
    if(e.button)return;
    target.setPointerCapture(e.pointerId);api.pause();
    if(s.brush&&(e.ctrlKey||touch(e))){
      drag={stroke:presetStroke(s,api,s.brush),x,y};hover=null;brushTo(x,y);return;
    }
    const cut=!e.altKey&&!(touch(e)&&s.touch.multi)&&handle(x,y);
    if(cut){
      api.select([cut.i]);
      drag={...cut,before:api.snapshot(),candidates:relayCandidates(s.doc.notes[cut.i],s.doc.notes)};
      return;
    }
    if(touch(e)&&!e.altKey&&!e.ctrlKey&&!e.shiftKey){
      hover=null;
      drag={tap:true,x,y,now:s.now,add:!!s.touch.multi,scrollX:scroll.scrollX??0,scrollY:scroll.scrollY??0};
      return;
    }
    const tail=e.altKey&&stage()&&hitTest3D({...scene,cuts:[]},x,y);
    const q=tail||hit(x,y,s.selected.size===1&&!e.shiftKey?[...s.selected][0]:null);
    if(q){
      const i=q.n.eventIndex;
      if(q.tail&&e.altKey&&!e.ctrlKey&&!e.shiftKey){
        api.select([i]);
        if(segmentIgnored(q.n,q.n.slideRelays?.at(-1)))return;
        const lower=airTailPlan(q.n,s.doc.notes).hands.length;
        setTailMotion(api,[q.n],tailMotion(q.n)==='auto'?(lower?'hold':'lower'):'auto');
        return;
      }
      if(e.shiftKey&&s.selected.size){
        const a=s.selected.has(anchor)?anchor:[...s.selected][0];
        api.select(Array.from({length:Math.abs(i-a)+1},(_,j)=>Math.min(a,i)+j),true);
      }else{
        anchor=i;
        const set=new Set(e.ctrlKey?s.selected:[]);
        if(set.has(i))set.delete(i);else set.add(i);
        const tagHit=stage()&&!e.ctrlKey&&!e.altKey&&!q.stack&&q.badgeBox&&labelAt(shapes,x,y)===q;
        api.select(set,set.size>1,set.size?layersAt(x,y,q):[]);
        if(tagHit){
          // Jump from a raised tag to the real event time, not the tag's
          // projection. Clicking the highway itself still selects in place.
          hover=null;api.seek(q.n.ms);
        }else if(multi()&&!e.ctrlKey){
          const ms=timeAt(x,y);
          hover=sustained(q.n)&&ms>q.n.ms&&ms<q.n.endMs?{ms,i}:null;
          api.seek(q.n.ms,false);
        }
      }
    }else drag={box:true,x,y,u:x,v:y,keep:e.ctrlKey?[...s.selected]:[]};
  }
  function pointerMove(e){
    const target=e.currentTarget??(stage()?cabinet.overlay:el);
    if(!ready())return;
    if(touch(e)&&e.isPrimary===false)return;
    const x=e.offsetX,y=e.offsetY;
    if(drag?.tap){
      if(Math.hypot(x-drag.x,y-drag.y)<8&&!drag.moved)return;
      drag.moved=true;
      if(drag.add){
        drag={box:true,touchBox:true,x:drag.x,y:drag.y,u:x,v:y,keep:[...s.selected]};
        draw();
      }else if(multi()){
        pan(drag.scrollX+drag.x-x,drag.scrollY+drag.y-y);draw();
      }else{
        const scale=stage()?scene.approachMs/Math.max(180,scene.g.height):1/view.singleScale;
        api.seek(drag.now+(y-drag.y)*scale,false);
      }
      return;
    }
    if(drag?.stroke){
      if(e.ctrlKey||touch(e))brushTo(x,y);
      else Object.assign(drag,{x,y});
      return;
    }
    if(drag?.pan){
      pan(drag.scrollX+drag.x-x,drag.scrollY+drag.y-y);draw();return;
    }
    if(drag?.box){Object.assign(drag,{u:x,v:y});draw();return}
    if(drag){
      const n=s.doc.notes[drag.i],a=n.slideRelays,j=drag.j;
      const gap=Math.min(.01,(a[j].endMs-a[j-1].startMs)/3);
      const t=multi()?L.pointToTime(x,y,{clampCol:columnRange(n,L)}).ms:timeAt(x,y,drag);
      const lo=a[j-1].startMs,hi=a[j].endMs;
      const snap=e.shiftKey?null:nearestRelay(drag.candidates,t,lo,hi);
      if(moveRelay(n,j,snap?.ms??clamp(t,lo+gap,hi-gap))){
        drag.moved=true;api.mark(n);draw();api.previewStroke?.();
      }
      return;
    }
    const q=hit(x,y),ms=timeAt(x,y,q),last=hover;
    hover=q&&s.selected.has(q.n.eventIndex)&&sustained(q.n)&&ms>q.n.ms&&ms<q.n.endMs?{ms,i:q.n.eventIndex,worldY:q.worldY}:
      stage()&&q?{i:q.i}:null;
    target.style.cursor=s.brush&&e.ctrlKey?'copy':handle(x,y)?'ns-resize':q?'pointer':'crosshair';
    if((hover||last)&&(hover?.i!==last?.i||hover?.ms!==last?.ms))draw();
  }
  function finishDrag(e){
    if(!drag)return;
    if(e&&touch(e)&&e.isPrimary===false)return;
    if(drag.stroke&&e?.type==='pointerup'&&(e.ctrlKey||touch(e)))brushTo(e.offsetX,e.offsetY);
    const d=drag;drag=null;hover=null;
    if(d.tap){
      if(!d.moved&&e?.type==='pointerup')touchTap(d);
      if(d.moved&&multi())save();
      return;
    }
    if(d.touchBox&&e?.type!=='pointerup'){draw();return}
    if(d.stroke){d.stroke.finish();return}
    if(d.pan){el.style.cursor='crosshair';save();return}
    if(d.box){
      const {x,y,u,v,keep}=d;
      if(stage()){
        const ids=selectInMarquee3D(scene,d);anchor=ids[0]??null;api.select(ids,true);
      }else if(multi()){
        const pt=L.pointToTime(x,y);
        if(Math.hypot(u-x,v-y)<3&&pt.inGutter&&pt.inColumnY){api.seek(pt.ms);return}
        const ids=selectInMarquee(s.doc.notes,shapes,L,d);
        anchor=ids[0]??null;api.select(ids,true);
      }else{
        const ids=shapes.filter(q=>q.r>=Math.min(x,u)&&q.x<=Math.max(x,u)&&q.top+15>=Math.min(y,v)&&q.top<=Math.max(y,v)).map(q=>q.n.eventIndex);
        anchor=ids[0]??null;api.select([...keep,...ids],true);
      }
    }else if(d.moved)api.commit(d.before);
    draw();
  }
  function doubleClick(e){
    if(s.touch?.multi||e.ctrlKey&&s.brush)return;
    const {offsetX:x,offsetY:y}=e;
    if(stage()&&scene&&y<=scene.g.screenBottomY){
      const q=hit(x,y);
      api.seek(q?.tail?q.p.endMs:q?.p.ms??timeAt(x,y));
    }
    else if(multi()&&L)api.seek(timeAt(x,y));
  }
  function contextMenu(e){
    e.preventDefault();if(!ready())return;
    const q=hit(e.offsetX,e.offsetY),ms=timeAt(e.offsetX,e.offsetY,q);
    if(!q||!sustained(q.n)||ms<=q.n.ms||ms>=q.n.endMs)return;
    api.select([q.n.eventIndex]);context.hidden=false;context.style.left=Math.min(innerWidth-174,e.clientX)+'px';context.style.top=e.clientY+'px';
    context.onclick=()=>{api.split(ms);context.hidden=true};
  }
  function wheel(e){
    e.preventDefault();if(!ready())return;
    hover=null;
    if(stage()){
      if(e.ctrlKey)speed(view.hiSpeed-Math.sign(e.deltaY)*.5);
      else api.seek(s.now+e.deltaY*scene.approachMs/900);
      return;
    }
    const factor=Math.exp(-e.deltaY*.0015);
    if(!multi()){
      if(e.ctrlKey){view.singleScale=clamp(view.singleScale*factor,.045,1.5);draw();save(true)}
      else api.seek(s.now+e.deltaY*.52/view.singleScale);
      return;
    }
    if(e.ctrlKey)return zoom(L.effectiveZoom*factor,e.offsetX,e.offsetY,true);
    const dx=e.deltaX,dy=e.deltaY;
    if(dx||e.shiftKey||!L.maxScrollY)pan(L.scrollX+(dx||dy),L.scrollY);
    else{
      const y=clamp(L.scrollY+dy,0,L.maxScrollY);
      pan(L.scrollX+(dy-(y-L.scrollY)),y);
    }
    draw();
  }
  for(const canvas of new Set([el,cabinet.overlay])){
    canvas.onpointerdown=pointerDown;
    canvas.onpointermove=pointerMove;
    canvas.onpointerleave=()=>{if(hover){hover=null;draw()}};
    canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=finishDrag;
    canvas.ondblclick=doubleClick;
    canvas.oncontextmenu=contextMenu;
    canvas.addEventListener('wheel',wheel,{passive:false});
  }
  document.addEventListener('pointerdown',e=>{if(e.target!==context)context.hidden=true});
  function visible(){
    if(!stage())return shapes.map(q=>q.n.eventIndex);
    return scene?[...new Set([...scene.heads,...scene.bodies].map(q=>q.i))].sort((a,b)=>a-b):[];
  }
  return {draw,setMode,visible,onChartChanged(){scene=null;cabinet.onChartChanged()},revealTime:()=>{reveal=true;hover=null},
    splitTime:()=>hover?.ms!=null&&s.selected.has(hover.i)?hover.ms:s.now};
}
