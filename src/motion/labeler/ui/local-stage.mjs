// Asset-free renderer. Projection, scroll, labels, hit testing and contact
// samples all use the same inputs as the cabinet view.
import {DEPTH_ORIGIN,Z_HORIZON,Z_NEAR} from '../core/perspective-3d.mjs';
import {colors,line,dot} from './chart-canvas.mjs';
import {drawDeck} from './hand-preview.mjs';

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

function hands(canvas,g,s){
  const c=canvas.getContext('2d'),w=canvas.clientWidth,h=canvas.clientHeight;
  if(!c||!w||!h)return;
  // Preserve the native renderer's backing store across asynchronous load,
  // and align the first and last touch cells to the actual judgment line.
  const {left,right}=g.judgeLine(),pose=s.synth.evalPoseAt(s.now);
  const warning=s.issues.some(e=>['HAND_COLLISION','MINE_HIT'].includes(e.code)&&s.now>=e.ms-5&&s.now<=e.endMs+5);
  c.save();c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);c.textBaseline='middle';
  c.fillStyle='#091b31';c.fillRect(0,0,w,h);
  c.save();c.translate(w*left-8,0);
  drawDeck(c,w*(right-left)+16,h,pose,s.mines,s.now,warning);c.restore();
  if(w>370)for(const side of ['L','R']){
    const isLeft=side==='L',q=pose[side],x=w*(isLeft?left/2:1-left/2);
    c.textAlign='center';c.fillStyle=colors[side];
    c.font='bold 14px "Segoe UI","Microsoft YaHei",sans-serif';
    c.fillText(isLeft?'左手':'右手',x,h*.27,w*left-8);
    c.font='600 12px "Segoe UI","Microsoft YaHei",sans-serif';
    c.fillText(q.activeSummaryCn.replace(/^[左右]手/,''),x,h*.50,w*left-12);
    c.fillStyle='#c6dced';c.fillText(q.palmHeightCm.toFixed(1)+' cm',x,h*.73,w*left-8);
  }
  c.restore();
}

export function drawLocalStage(c,scene,s,deck,loading){
  c.save();road(c,scene,s);c.textAlign='center';
  for(const body of scene.bodies)ribbon(c,body);
  for(const q of scene.hazards)head(c,q);
  for(const layer of ['ground','air'])for(const q of scene.heads)if(q.layer===layer)head(c,q);
  c.textAlign='left';c.font='600 12px "Segoe UI","Microsoft YaHei",sans-serif';c.fillStyle='#d2ebff';
  c.fillText(loading?'本地 3D · 舞台载入中':'本地 3D',12,16,scene.g.width*.32);
  c.restore();
  hands(deck,scene.g,s);
}
