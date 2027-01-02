// Asset-free renderer. Projection, scroll, labels, hit testing and contact
// samples all use the same inputs as the cabinet view.
import {DEPTH_ORIGIN,Z_HORIZON,Z_NEAR} from '../core/perspective-3d.mjs';
import {colors,line,dot} from './chart-canvas.mjs';
import {renderRealisticHandsOverlay} from './articulated-hands.mjs';
import {readSensors} from '../core/arcade-sensors.mjs';
import {onDeck,dt} from '../../air-physics/air-sensor-refined.mjs';

const inks={tap:'#ff7788',ex:'#ffcf57',hold:'#ffac58',slide:'#55d0ff',flick:'#85f1ff',
  air:'#88ffa8',airhold:'#c49bff',airslide:'#c49bff',airaction:'#dcbaff',crush:'#ffadf0',mine:'#ff5770'};
const ink=p=>inks[p.kind==='tap'&&p.isEx?'ex':p.kind]??'#c8defb';

function lane(c,g,a,b,color){
  c.beginPath();
  for(const [x,z] of [[a,Z_HORIZON],[b,Z_HORIZON],[b,Z_NEAR],[a,Z_NEAR]]){
    const p=g.projectLane(x,z);c.lineTo(p.x,p.y);
  }
  c.closePath();c.fillStyle=color;c.fill();
}

function road(c,{g,zAt},s){
  const {width:w,height:h}=g;
  const bg=c.createLinearGradient(0,0,0,h);
  bg.addColorStop(0,'#1e3858');bg.addColorStop(.55,'#0d2038');bg.addColorStop(1,'#081425');
  c.fillStyle=bg;c.fillRect(0,0,w,h);
  for(let i=0;i<16;i+=4)lane(c,g,i,i+4,i%8?'#192d49':'#13253e');
  for(let i=0;i<=16;i++){
    const a=g.projectLane(i,Z_HORIZON),b=g.projectLane(i,Z_NEAR);
    const edge=i===0||i===16;
    line(c,a.x,a.y,b.x,b.y,edge?'#8fb8d8':i%4?'#2a4562':'#547694',edge?2:1);
  }
  c.font='600 11px "Segoe UI",sans-serif';c.textAlign='right';
  for(const m of s.pc.measures){
    const z=zAt(m.startMs);
    if(z<Z_HORIZON||z>Z_NEAR||m.barlineHidden)continue;
    const a=g.projectLane(0,z),b=g.projectLane(16,z);
    line(c,a.x,a.y,b.x,b.y,'#a8c7e865',1.4);
    c.fillStyle='#c7dff3';c.fillText('M'+(m.index+1),a.x-7,a.y);
  }
  const l=g.projectLane(0,DEPTH_ORIGIN),r=g.projectLane(16,DEPTH_ORIGIN);
  line(c,l.x,l.y,r.x,r.y,'#ffd36b55',9);
  line(c,l.x,l.y,r.x,r.y,'#ffdc77',3);
}

function ribbon(c,{p,points}){
  if(points.length<2)return;
  c.beginPath();
  for(const a of points)c.lineTo(a.xL,a.y);
  for(let i=points.length-1;i>=0;i--)c.lineTo(points[i].xR,points[i].y);
  c.closePath();c.fillStyle=ink(p)+'6b';c.fill();
  c.strokeStyle=ink(p);c.lineWidth=1.6;c.stroke();
  c.beginPath();
  for(const a of points)c.lineTo((a.xL+a.xR)/2,a.y);
  c.strokeStyle=ink(p);c.lineWidth=2.4;c.stroke();
}

function head(c,q){
  const {p,xL,xR,y,top,bottom}=q,w=xR-xL,h=bottom-top;
  const color=ink(p),x=(xL+xR)/2,air=q.layer==='air';
  if(air){
    c.setLineDash([3,4]);line(c,x,y,x,q.groundY,color+'a0',1.4);c.setLineDash([]);
    dot(c,x,q.groundY,2,color);
  }
  const inset=Math.min(w*.1,1.8);
  c.beginPath();c.roundRect(xL+inset,top,w-2*inset,h,Math.min(5,h*.3));
  c.fillStyle=p.kind==='mine'?'#381325':color;c.fill();
  c.lineWidth=1;c.strokeStyle='#091729';c.stroke();
  if(p.kind==='mine'){
    line(c,xL,top,xR,bottom,color,2);line(c,xR,top,xL,bottom,color,2);return;
  }
  const symbol=air?({up:'↑',down:'↓',upright:'↗',upleft:'↖',downleft:'↙',downright:'↘'}[p.airDir]??'↑'):
    p.kind==='flick'?'↔':p.kind==='slide'?'◇':p.kind==='hold'?'▬':'';
  if(symbol){
    c.fillStyle='#06213c';c.font='bold '+Math.max(9,Math.round(h*.85))+'px "Segoe UI",sans-serif';
    c.fillText(symbol,x,y,Math.max(5,w-3));
  }
}

// Use a fixed drawing space for the rig's joint radii. The projection, not a
// second set of margins in CSS, defines all 16 lanes on both canvases.
const sides=['L','R'],W=1152,H=288;
export function createHandDeckGeometry(g){
  const {left,right}=g.judgeLine(),centerX=(left+right)*W/2,colWidth=(right-left)*W/16;
  const top=26,rowH=Math.min(68,colWidth*1.32),sliderMidSeamY=top+rowH;
  function projectDeck(lane,depth,z=0){
    // A contacting fingertip is on the exact pad. Raised joints enlarge
    // slightly toward the viewer, with no extrapolation of lateral movement.
    const lift=Math.max(0,z-.012),scale=1+Math.min(.26,lift*.042);
    const x=centerX+(lane-8)*colWidth*scale;
    const y=top+depth*rowH*2-Math.min(1.2,lift*.26)*rowH;
    return {x,y:Math.max(3,y),laneW:colWidth*scale,scale};
  }
  return {width:W,height:H,left,right,centerX,colWidth,top,rowH,sliderMidSeamY,
    deckTopY:0,botHalfW:8*colWidth,projectDeck};
}

function pads(c,b,sensors,s){
  const {left,right,colWidth:unit,top,rowH}=b;
  c.fillStyle='#09192e';c.fillRect(0,0,W,H);
  c.textAlign='center';c.textBaseline='middle';c.font='600 18px "Segoe UI",sans-serif';
  for(let i=0;i<16;i++){
    const x=left*W+i*unit;
    c.fillStyle=(sensors.padMask>>>(i*2))&3?'#fff':'#a8c3d9';
    c.fillText(i+1,x+unit/2,top/2);
    for(let j=0;j<2;j++){
      const y=top+j*rowH,bit=1<<(i*2+j),both=sensors.L.padMask&sensors.R.padMask&bit;
      c.fillStyle=i%8<4?'#243f5b':'#1a314c';
      c.fillRect(x+1,y+1,unit-2,rowH-2);
      for(const side of sides)if(sensors[side].padMask&bit){
        const width=both?unit/2:unit,xx=both&&side==='R'?x+width:x;
        c.fillStyle=colors[side]+'84';c.fillRect(xx+1,y+1,width-2,rowH-2);
        c.fillStyle=colors[side];c.fillRect(xx+1,j?y+rowH-5:y,width-2,5);
      }
    }
  }
  for(const i of [0,4,8,12,16]){
    const x=left*W+i*unit;line(c,x,top,x,top+rowH*2,i===8?'#ffd776':'#69819c',2);
  }
  for(const x of [left*W-18,right*W+6])for(let i=0;i<6;i++){
    c.fillStyle=sensors.irMask&(1<<i)?'#65f7bf':'#203c50';
    c.fillRect(x,top+(5-i)*rowH/3+2,12,rowH/3-4);
  }
  for(const m of s.mines??[])if(Math.abs(m.ms-s.now)<=72){
    c.fillStyle='#ff4a5a80';c.fillRect(left*W+unit*m.l,top,(m.r-m.l+1)*unit,rowH*2);
  }
}

// Short trails show only continuous, observed swipe contact. Re-sample
// behind the playhead so seeking back never leaves points from a later frame.
function traces(c,b,s,pose){
  const history=[];
  for(const side of sides)for(const f of pose[side].fingers){
    if(!onDeck(f)||!(pose[side].swipe||['FLICK','TAP_SLIDE','JC_SCRUB'].includes(f.role)))continue;
    let p=b.projectDeck(f.tip.x,f.tip.deckV??f.tip.y/3);
    for(let i=1;i<=5&&s.now>=i*dt;i++){
      const past=history[i]??=s.synth.evalPoseAt(s.now-i*dt);
      const prev=past[side].fingers.find(t=>t.num===f.num);
      if(!onDeck(prev)||(prev.unit??prev.noteId)!==(f.unit??f.noteId))break;
      const q=b.projectDeck(prev.tip.x,prev.tip.deckV??prev.tip.y/3);
      line(c,p.x,p.y,q.x,q.y,colors[side]+['dc','bb','94','78','5a'][i-1],10-i);
      p=q;
    }
  }
}

export function hands(canvas,g,s){
  if(!canvas?.clientWidth||!canvas.clientHeight)return;
  const c=canvas.getContext('2d'),w=canvas.clientWidth,h=canvas.clientHeight;
  if(!c)return;
  const b=createHandDeckGeometry(g),pose=s.synth.evalPoseAt(s.now);
  const warning=s.issues?.some(e=>['HAND_COLLISION','MINE_HIT'].includes(e.code)&&s.now>=e.ms-5&&s.now<=(e.endMs??e.ms)+5);
  c.save();
  // Preserve the native renderer's backing store across asynchronous load.
  c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
  pads(c,b,readSensors(pose),s);
  c.lineCap='round';
  traces(c,b,s,pose);
  renderRealisticHandsOverlay(c,b,pose,{opacity:.92});

  // Keep labels and contact dots readable even in a narrow side-by-side
  // editor. Paint all actual contacts last so a crossed wrist cannot hide one.
  c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
  c.textBaseline='middle';c.textAlign='center';
  for(const side of sides){
    const isLeft=side==='L',hand=pose[side],margin=w*(isLeft?b.left:1-b.right);
    const x=isLeft?margin/2:w-margin/2,down=hand.fingers.filter(onDeck);
    c.fillStyle=colors[side];
    c.font='bold '+(w>370?14:11)+'px "Segoe UI","Microsoft YaHei",sans-serif';
    c.fillText(isLeft?'左手':'右手',x,h*.23,Math.max(1,margin-14));
    c.font='600 '+(w>370?12:10)+'px "Segoe UI","Microsoft YaHei",sans-serif';
    const space=Math.max(1,margin-14);
    let action=hand.activeSummaryCn.replace(/^[左右]手/,'');
    if(hand.airStrike){
      action=c.measureText('滞空挥击').width<=space?'滞空挥击':'挥击';
      c.fillStyle='#ffbce8';
    }
    c.fillText(action,x,h*.49,space);
    const info=down.length?'指 '+down.map(f=>f.num).join(' '):hand.palmHeightCm.toFixed(1)+' cm';
    c.fillStyle='#d8ebff';c.fillText(info,x,h*.75,Math.max(1,margin-12));
    for(const f of down){
      const tip=b.projectDeck(f.tip.x,f.tip.deckV??f.tip.y/3);
      const u=tip.x*w/W,v=tip.y*h/H,r=Math.max(3,Math.min(7,b.colWidth*w/W*.20));
      dot(c,u,v,r+1.5,warning?'#ff536b':'#06172c');dot(c,u,v,r,colors[side]);
      if(r>=5){
        c.fillStyle='#06172c';c.font='bold 10px "Segoe UI",sans-serif';c.fillText(f.num,u,v);
      }
    }
  }
  c.restore();
}

// Judgment streams are immutable per synth. Index by the measured hit time
// (the later of tap and lateral movement for a FLICK), not the note's head.
const pulses=new WeakMap();
function feedback(c,g,s){
  const events=s.judgment?.events;
  if(!events?.length)return;
  let list=pulses.get(events);
  if(!list){
    list=events.filter(j=>j.reason!=='avoided'&&(j.role!=='tick'||j.tier>0))
      .map(j=>({j,at:j.q==null?j.ms:Math.max(j.q,j.slideQ??0)*dt}))
      .sort((a,b)=>a.at-b.at);
    pulses.set(events,list);
  }
  // A stepped playhead and q*dt can differ by a fraction of a nanosecond.
  let lo=0,hi=list.length;
  while(lo<hi){const i=(lo+hi)>>>1;if(list[i].at<=s.now+1e-7)lo=i+1;else hi=i}
  const labels=[];
  c.save();c.textBaseline='middle';c.textAlign='center';c.font='bold 11px "Segoe UI",sans-serif';
  for(let i=lo-1;i>=0;i--){
    const {j,at}=list[i],age=(s.now-at)/185;
    if(age>=1)break;
    if(!Number.isFinite(j.l)||!Number.isFinite(j.r))continue;
    const color=['#ffe789','#ffb07f','#82edb1','#ff6172'][j.tier];
    const a=g.projectLane(j.l,DEPTH_ORIGIN),b=g.projectLane(j.r+1,DEPTH_ORIGIN);
    const x=(a.x+b.x)/2,y=a.y;
    c.globalAlpha=Math.min(1,2-2*age);
    line(c,a.x,y,b.x,y,color,3);
    if(j.tier<3){
      c.beginPath();c.ellipse(x,y,Math.max(5,(b.x-a.x)*(.32+age*.22)),3+age*6,0,0,Math.PI*2);
      c.lineWidth=2;c.strokeStyle=color;c.stroke();
    }
    // Keep the body and the editor's action tags unobstructed.
    const label=['JC','J','ATTACK','MISS'][j.tier],half=c.measureText(label).width/2+4;
    if(g.height-y>=15&&!labels.some(r=>Math.abs(r.x-x)<half+r.half)){
      const cy=y+Math.min(14,(g.height-y)/2+1);
      c.fillStyle='#071427';c.fillRect(x-half,cy-7,half*2,14);
      c.fillStyle=color;c.fillText(label,x,cy);
      labels.push({x,half});
    }
  }
  c.restore();
}

export function drawLocalStage(c,scene,s,deck,loading){
  c.save();road(c,scene,s);c.textAlign='center';
  for(const body of scene.bodies)ribbon(c,body);
  for(const q of scene.hazards)head(c,q);
  for(const layer of ['ground','air'])for(const q of scene.heads)if(q.layer===layer)head(c,q);
  feedback(c,scene.g,s);
  c.textAlign='left';c.font='600 12px "Segoe UI","Microsoft YaHei",sans-serif';c.fillStyle='#d2ebff';
  c.fillText(loading?'本地 3D · 舞台载入中':'本地 3D',12,16,scene.g.width*.32);
  c.restore();
  hands(deck,scene.g,s);
}
