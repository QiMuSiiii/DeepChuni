import {DEPTH_ORIGIN,heightToWorldY,buildScrollModel,createLxnsStageGeometry,stageScene,hiSpeedToApproachMs} from '../core/perspective-3d.mjs';
import {verified,gestures,airborne,segmentAt,segmentIgnored} from '../core/schema.mjs';
import {spanAt} from '../../runtime/v2/group-planner.mjs';
import {surface,handInk,noteInk,borrowedAirInk,line,dot,actionLabel,colors,drawStack,drawAirTail} from './chart-canvas.mjs';
import {drawLocalStage,hands} from './local-stage.mjs';
import {cabinetController} from './lxns-runtime.mjs';

const aliases={sweep:'stair',rub_protect:'rub',fixed_brace:'spread'};
export function adaptPoseForLxnsDeck(pose){
  if(!pose)return pose;
  function adapt(hand){
    return {...hand,control:aliases[hand.control]??hand.control,fingers:hand.fingers.map(f=>({
      ...f,control:aliases[f.control]??f.control,unit:f.unit??f.noteId
    }))};
  }
  return {...pose,L:adapt(pose.L),R:adapt(pose.R)};
}

const gold='#ffdf7c';
function pill(c,x,y,text,ink,w){
  c.beginPath();c.roundRect(x-w/2,y-7,w,14,6);
  c.fillStyle='rgba(7,17,37,.84)';c.fill();c.strokeStyle=ink;c.lineWidth=1;c.stroke();
  c.fillStyle='#fff';c.fillText(text,x,y,w-4);
}
function ribbon(c,q,active,marks){
  if(!marks&&!active)return;
  const {n,points}=q;
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];
    const part=segmentAt(n,a.ms);
    const color=!marks?'#fff':n.ignoreAirMotion||part?.ignoreMotion?borrowedAirInk:n.ignoreHoldBody?'#c3d7ea':handInk(c,part?.hand??n.hand,a.xL,a.xR);
    for(const x of ['xL','xR']){
      if(active&&marks)line(c,a[x],a.y,b[x],b.y,'#fff',4);
      line(c,a[x],a.y,b[x],b.y,color,2.2);
    }
  }
}
function outline(c,q,active,hovered,marks){
  const {xL,xR,y,top,bottom,scale,n}=q,w=xR-xL;
  const ok=verified(n),ink=n.ambiguous?'#abc1dc':noteInk(c,n,xL,xR);
  if(marks){
    if(q.layer==='air'&&(active||hovered)){
      c.setLineDash([3,3]);line(c,xL+w/2,y,xL+w/2,q.groundY,'#a0ffff',1.5);
      c.setLineDash([]);dot(c,xL+w/2,q.groundY,2.5,'#a0ffff');
    }
    if(!ok)c.setLineDash([4,3]);
    c.beginPath();c.roundRect(xL,top,w,bottom-top,3);c.lineWidth=ok?2:1.5;c.strokeStyle=ink;c.stroke();
    c.setLineDash([]);c.globalAlpha=ok?1:.65;line(c,xL,bottom,xR,bottom,ink,ok?3:2);c.globalAlpha=1;
  }
  if(active||hovered&&marks){
    c.save();c.shadowColor='#071728';c.shadowBlur=5;c.strokeStyle=active?'#fff':ink;c.lineWidth=active?2.5:1.8;
    c.beginPath();c.roundRect(xL-3,top-3,w+6,bottom-top+6,5);c.stroke();c.restore();
  }
  if(marks&&(ok||n.ambiguous)){
    const color=ok?'#65ffad':'#cfdae9',compact=scale<.45||w<22;
    dot(c,xR,top,compact?3:6.5,'#071728');
    if(compact)dot(c,xR,top,2,color);
    else{c.fillStyle=color;c.fillText(ok?'✓':'?',xR,top)}
  }
}

const directions={up:'↑',down:'↓',upleft:'↖',upright:'↗',downleft:'↙',downright:'↘'};
const fingerNames=['','拇','食','中','无','小'];
export function noteReadout(n,now){
  const part=segmentAt(n,now)??n.slideRelays?.[0]??n;
  if(segmentIgnored(n,part)){
    const air=airborne(n);
    return {hand:part.hand,type:n.kind.toUpperCase(),side:air?'红外':'条身',
      action:air?'借挥':'借按',fingers:air?'沿用已有挥击':'沿用已有触点'};
  }
  const side=part.hand==='L'?'左手':part.hand==='R'?'右手':'双手';
  const title=gestures[part.primitive]?.[part.subPrimitive]??part.subPrimitive;
  const type=n.kind==='tap'&&n.isEx?'ExTAP':n.kind.toUpperCase();
  const fingers=part.hand==='BOTH'?part.fingers.join(' '):part.fingers.map(f=>f[1]+fingerNames[f[1]]).join(' ');
  return {hand:part.hand,type,side,fingers,action:title+(n.holdBodyPosture?' → 掌':'')};
}

function readout(c,q,scene,s){
  const {width,height}=scene.g;
  if(width<370||height<186)return;
  const n=q.n,{hand,type,side,fingers,action}=noteReadout(n,s.now);
  const w=Math.min(145,width*.185),x=hand==='R'||s.muni?.hudVisible?width-w-6:6;
  const tall=w>=102,h=tall?90:76,y=Math.round(height*.58-h/2);
  const ink=segmentIgnored(n,segmentAt(n,s.now))?borrowedAirInk:colors[hand];
  c.save();
  c.beginPath();c.roundRect(x,y,w,h,8);c.fillStyle='rgba(7,18,34,.94)';c.fill();
  c.lineWidth=1;c.strokeStyle=ink;c.stroke();
  c.textAlign='left';
  function text(value,cy,font,color){
    c.fillStyle=color;c.font='bold '+font+'px "Segoe UI","Microsoft YaHei",sans-serif';
    c.fillText(value,x+8,y+cy,w-16);
  }
  text('#'+n.eventIndex+'  '+type,13,11,'#c3d7ea');
  text(side+'  '+action,tall?34:30,tall?14:12,ink);
  text(fingers,tall?55:47,tall?14:12,'#fff');
  text((n.ms/1000).toFixed(3)+' s',h-13,11,'#c3d7ea');
  c.restore();
}

function near(a,b){
  return Math.abs(a.x-b.x)<(a.w+b.w)/2+2&&Math.abs(a.y-b.y)<(a.h+(b.h??14))/2+1;
}
// Keep a handle and its label at the same time (y) when dragging. Put the
// label on the free side of adjacent ribbons, or keep just the line.
export function drawRelayTags(c,scene,occupied,selected){
  const {width,height}=scene.g;
  for(const q of scene.cuts){
    delete q.badgeBox;
    if(!selected.has(q.i)&&q.scale<.5)continue;
    const y=q.y;
    if(y<7||y+7>height)continue;
    for(const x of [q.xL-20,q.xR+20]){
      const box={x,y,w:34,h:14},left=x-17,right=x+17;
      if(left<1||right>width-1||occupied.some(o=>near(box,o)))continue;
      if(scene.cuts.some(o=>o!==q&&Math.abs(y-o.y)<=15&&right>=o.xL-8&&left<=o.xR+8))continue;
      if(scene.heads.some(o=>y+7>=o.top&&y-7<=o.bottom&&right>=o.xL&&left<=o.xR))continue;
      pill(c,x,y,q.text,gold,box.w);
      q.badgeBox={left,right,top:y-7,bottom:y+7};
      occupied.push(box);
      break;
    }
  }
}
// A normal badge is also a seek target. Never put one on top of a different
// note, a relay handle or a stacked badge. Hover must not move the targets.
export function drawActionTags(c,scene,occupied){
  const {width,height}=scene.g;
  const headAreas=scene.heads.map(q=>({x:(q.xL+q.xR)/2,y:q.y,w:q.xR-q.xL,h:Math.max(16,q.bottom-q.top)}));
  const cuts=scene.cuts.map(q=>({x:(q.xL+q.xR)/2,y:q.y,w:q.xR-q.xL+16,h:16}));
  for(const q of [...scene.heads].reverse()){
    if(q.stack)continue;
    const span=q.xR-q.xL,large=q.scale>=.56;
    if(q.scale<.29||span<8)continue;
    const arrow=q.layer==='air'&&!segmentIgnored(q.n,q.n.slideRelays?.[0])?directions[q.p.airDir]??'↑':q.p.kind==='flick'?'↔':'';
    const font=large?(width>=740?14:12):11,h=font+6;
    const label=arrow+actionLabel(q.n,large?span-(arrow?10:0):0);
    c.font='bold '+font+'px "Segoe UI","Microsoft YaHei",sans-serif';
    const w=Math.min(105,Math.max(26,Math.ceil(c.measureText(label)?.width??label.length*font)+11));
    const x=Math.max(w/2+2,Math.min(width-w/2-2,(q.xL+q.xR)/2));
    const box={x,w,h,y:q.top-h/2-2};
    if(box.y<h/2||box.y+h/2>height||occupied.some(o=>near(box,o))||cuts.some(o=>near(box,o)))continue;
    if(headAreas.some((o,i)=>scene.heads[i]!==q&&near(box,o)))continue;
    const {y}=box,ink=noteInk(c,q.n,x-w/2,x+w/2);
    c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,5);
    c.fillStyle=large?ink:'#0b1b31';c.fill();
    c.lineWidth=1.2;c.strokeStyle=large?'#091524':ink;c.stroke();
    c.fillStyle=large?'#081529':'#fff';c.fillText(label,x,y,w-6);
    q.badgeBox={left:x-w/2,right:x+w/2,top:y-h/2,bottom:y+h/2};
    occupied.push(box);
  }
}

function drawMarks(c,scene,s,marks,hover,drag){
  c.save();c.textAlign='center';c.font='bold 10px "Segoe UI","Microsoft YaHei",sans-serif';
  const active=q=>s.selected.has(q.i),occupied=[];
  if(marks){
    // Keep hit flashes behind the editor's labels, without changing timing.
    c.fillStyle='rgba(4,15,30,.14)';c.fillRect(0,0,scene.g.width,scene.g.height);
  }
  for(const q of scene.bodies)ribbon(c,q,active(q),marks);
  for(const q of scene.heads)outline(c,q,active(q),hover?.i===q.i,marks);
  if(marks){
    for(const q of scene.tails)occupied.push(drawAirTail(c,q,s));
    for(const q of scene.cuts){
      line(c,q.xL,q.y,q.xR,q.y,gold,2.5);dot(c,q.xL,q.y,4,gold);
    }
    for(const stack of scene.stacks){
      const q=stack[0],x=(q.xL+q.xR)/2;
      const half=Math.max((q.xR-q.xL)/2,stack.length*18);
      occupied.push(drawStack(c,stack,s.selected,x-half,x+half,Math.max(10,q.top-10),18));
    }
    drawRelayTags(c,scene,occupied,s.selected);
    drawActionTags(c,scene,occupied);
    if(!s.playing&&!drag){
      const current=hover?.i??(s.selected.size===1?[...s.selected][0]:undefined);
      const focus=current==null?null:scene.heads.find(q=>q.i===current)??scene.bodies.find(q=>q.i===current);
      if(focus)readout(c,focus,scene,s);
    }
    if(hover?.ms!=null&&!drag&&!s.playing){
      const [a,b]=spanAt(s.activeNotes[hover.i],hover.ms),z=scene.zAt(hover.ms);
      const l=scene.g.projectLane(a,z,hover.worldY),r=scene.g.projectLane(b,z,hover.worldY);
      if(l&&r){c.setLineDash([4,3]);line(c,l.x,l.y,r.x,r.y,'#fff',2);c.setLineDash([])}
    }
  }
  // LXNS emits section beams without result text for AIR-HOLD. Only fill
  // gaps in the native text stream, including effects culled by its budget.
  c.font='bold 10px "Segoe UI","Microsoft YaHei",sans-serif';
  for(const j of s.extraResults??[]){
    const age=s.now-j.ms;
    if(age<0)break;
    if(age>280)continue;
    const p=scene.g.projectLane((j.l+j.r+1)/2,DEPTH_ORIGIN,heightToWorldY(j));
    if(!p)continue;
    const y=p.y-16-age*.05,w=j.judgment.length*6+12;
    if(occupied.some(o=>near({x:p.x,y,w,h:14},o)))continue;
    c.globalAlpha=Math.min(1,(280-age)/90);
    pill(c,p.x,y,j.judgment,['#ffdc69','#ffad6c','#81df9e','#ff6172'][j.tier],w);
  }
  c.globalAlpha=1;
  if(drag?.box){
    const {x,y,u,v}=drag;
    c.fillStyle='#53e3d42c';c.fillRect(x,y,u-x,v-y);c.strokeStyle='#53e3d4';c.strokeRect(x,y,u-x,v-y);
  }
  c.restore();
}

export function stage3DCanvas(el,s,view,draw,rate){
  const $=id=>document.querySelector('#'+id);
  // In geometry/interaction tests the supplied canvas is the overlay itself.
  const real=!!$('lxnsOverlay')?.getContext,overlay=real?$('lxnsOverlay'):el;
  let host,source,scroll;
  function render(hover,drag){
    if(real&&!s.muni&&!s.kitPending&&!host)host=cabinetController({canvas:$('official-screen'),deck:$('official-deck'),status:$('lxnsStatus'),
    s,draw,rate,poseAt:(_,ms)=>adaptPoseForLxnsDeck(s.synth.evalPoseAt(ms))});
    const muni=s.muni?.active();
    const m=muni?s.muni.projection():host?.render(!!drag)??undefined;
    const {c,w,h}=surface(overlay);
    if(!w||!h)return null;
    if(source!==s.pc){source=s.pc;scroll=buildScrollModel(source.timeline)}
    const g=createLxnsStageGeometry(w,h,m);
    const scene=stageScene(g,s.now,hiSpeedToApproachMs(view.hiSpeed),s.activeNotes,s.doc.notes,s.mines,scroll);
    if(scene.cuts.length)scene.cuts=scene.cuts.filter(q=>!q.n.ignoreHoldBody&&!q.n.ignoreAirMotion);
    if(real&&muni)hands($('official-deck'),g,s);
    else if(real&&!m)drawLocalStage(c,scene,s,$('official-deck'),host?.loading??s.muni?.loading);
    drawMarks(c,scene,s,view.stageMarks!==false,hover,drag);
    return scene;
  }
  return {overlay,render,onChartChanged:()=>host?.onChartChanged(),show(active){
    if(!real)return;
    el.hidden=active;$('lxnsWrap').hidden=!active;
    if(active)host?.retry();else host?.silence();
  }};
}
