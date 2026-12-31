// Independent geometry diagnostics, in cm and ms. No chart identity, no scoring engine.
export const SIDES = ['L','R'];
export const HZ = 120;
export const dt = 1000 / HZ;
const finite = Number.isFinite;
const clamp = (x,a,b) => Math.max(a,Math.min(x,b));
export function makeProfile({pitch=2.95,depth=9,zScale=pitch,first=14.8,spacing=3.6,
 tilt=20,back=6,beams,up=260,down=230,dwell=12,release=9,peak=17.25}={}) {
 const angle=tilt*Math.PI/180;
 const rays=beams??Array.from({length:6},(_,i)=>({z:first+i*spacing*Math.cos(angle),y:back+i*spacing*Math.sin(angle)}));
 if(rays.length!==6||rays.some(({y,z},i)=>!finite(y)||!finite(z)||z<=0||(i&&z<=rays[i-1].z))
   ||[pitch,depth,zScale,up,down,peak].some(v=>!(finite(v)&&v>0))||![release,dwell].every(v=>finite(v)&&v>=0))throw RangeError('Invalid IR profile');
 return Object.freeze({pitch,depth,zScale,up,down,release,dwell,peak,
  beams:Object.freeze(rays.map(({z,y})=>Object.freeze({z,y})))});
}
export const IR=makeProfile();
// Rounded trapezoidal velocity. Integral of 20% cosine ease, 60% cruise, 20% ease.
export function ease(u) {
 if(u<=0)return 0;if(u>=1)return 1;
 if(u>.5)return 1-ease(1-u);
 return u<.2?(u-.2/Math.PI*Math.sin(Math.PI*u/.2))/.8/2:(u-.1)/.8;
}
export function flightTime(fromCm,peakCm,toCm,profile=IR) {
 const {up,down,release,dwell}=profile;
 const rise=1250*Math.max(0,peakCm-fromCm)/up,fall=1250*Math.max(0,peakCm-toCm)/down;
 return {rise,fall,total:release+rise+dwell+fall};
}
const depthOf=p=>p?.deckV??p?.y/3;
export function onDeck(f){
 const t=f?.tip,v=depthOf(t);
 return t?.z>=-.03&&t.z<=.012&&t.x>=-.06&&t.x<16.06&&v>=0&&v<=1;
}
// A capsule against a finite ray. Minimise squared distance to x in [0,W]
// over the pieces split at x=0,W. Depth grows toward the player.
function occlude(a,b,r,p,mask){
 if(!a||!b)return mask;
 const x=a.x*p.pitch,y=depthOf(a)*p.depth,z=a.z*p.zScale;
 const dx=b.x*p.pitch-x,dy=depthOf(b)*p.depth-y,dz=b.z*p.zScale-z,W=p.pitch*16;
 if(!finite(x+y+z+dx+dy+dz)||Math.max(z,z+dz)+r<p.beams[0].z)return mask;
 for(let i=0;i<6;i++){
  const {z:hz,y:hy}=p.beams[i];
  if(mask&(1<<i)||hz<Math.min(z,z+dz)-r||hz>Math.max(z,z+dz)+r)continue;
  const xx=x,yy=y-hy,zz=z-hz;
  function hit(u){
   const v=clamp(u,0,1),cx=x+dx*v;
   return (cx-clamp(cx,0,W))**2+(yy+dy*v)**2+(zz+dz*v)**2<=r*r;
  }
  const d=dy*dy+dz*dz,dot=yy*dy+zz*dz,e=d+dx*dx;
  if(hit(0)||hit(1)||(d>0&&hit(-dot/d))||(e>0&&(hit(-(dot+xx*dx)/e)||hit(-(dot+(xx-W)*dx)/e)))||
    (dx&&(hit(-x/dx)||hit((W-x)/dx))))mask|=1<<i;
 }
 return mask;
}
export function sampleHand(hand,p=IR) {
 if(!finite(hand?.palm?.z))throw TypeError('Missing palm.z');
 let mask=occlude(hand.wrist,hand.palm,1.3,p,0);
 mask=occlude(hand.palm,hand.palm,1.3,p,mask);
 for(const f of hand.fingers??[]){
  let a=hand.palm;
  for(const b of [f.mcp,f.pip,f.dip,f.tip])if(b){mask=occlude(a,b,.82,p,mask);a=b}
 }
 return {palmHeightCm:hand.palm.z*p.zScale,irMask:mask,contact:!!hand.fingers?.some(onDeck)};
}
export function sampleRefined(pose,p=IR) {
 const L=sampleHand(pose.L,p),R=sampleHand(pose.R,p);
 return {L,R,beams:L.irMask|R.irMask};
}
export function annotate(pose,p=IR){
 const s=sampleRefined(pose,p);
 return {...pose,L:{...pose.L,...s.L},R:{...pose.R,...s.R},irMask:s.beams};
}
export function transition(prev,next,ms){
 if(!(ms>0&&finite(ms)))throw RangeError('Nonpositive interval');
 const velocity=(next.palmHeightCm-prev.palmHeightCm)*1000/ms;
 const centroid=mask=>{
  let count=0,sum=0;
  for(let j=0;j<6;j++)if(mask&(1<<j)){count++;sum+=j}
  return count?sum/count:null;
 };
 const i=centroid(prev.irMask),j=centroid(next.irMask);
 const beamDir=i===null||j===null?0:Math.sign(j-i);
 return {velocity,beamDir,enter:next.irMask&~prev.irMask,leave:prev.irMask&~next.irMask,
  phase:next.contact?'触板':velocity>12?'上升':velocity< -12?'回落':next.irMask?'滞空':'悬停'};
}
const round=x=>+x.toFixed(3);
const isLive=n=>!n.visualOnly&&n.requiresContact!==false&&n.comboCount!==0;
const air=n=>['air','airhold','airslide'].includes(n.kind);
const ground=n=>['tap','hold','slide','flick'].includes(n.kind);
// Feed the exact same 120 Hz poses as LXNS, with no changes to the original masks.
export function createAudit(pc,tl,profile=IR){
 const series={L:[],R:[]}, trace=[];
 function collect(k,t,pose,sample){
  if(k!==trace.length)throw Error('Expected sequential samples starting at k=0');
  const s=sampleRefined(pose,profile);
  for(const h of SIDES){
   const a=series[h],v=s[h],last=a.at(-1)??v;
   a.push({...v,...transition(last,v,dt),x:pose[h].palm.x});
  }
  trace.push({t,mask:s.beams,frozen:sample?.beams});
 }
 function report(){
  const notes=pc.notes.filter(isLive),byId=new Map(notes.map(n=>[n.id,n]));
  const idx=t=>clamp(Math.round(t/dt),0,trace.length-1);
  const events=[],returns=[],contacts={L:[],R:[]},flights=new Set();
  const assigned=n=>SIDES.filter(h=>tl.noteFingerMap[n.id]?.hand?.includes(h));
  for(const n of notes.filter(ground)){
   const m=tl.noteFingerMap[n.id],t=m?.attackMs??n.ms;
   // Count a return only when a matching digit actually reaches the key.
   const pose=tl.evalPoseAt(t);
   for(const h of assigned(n))if(pose[h].fingers.some(f=>onDeck(f)&&f.tip.x>=n.l-.06&&f.tip.x<n.r+1.06))
    contacts[h].push({t,tick:n.tick,id:n.id});
  }
  for(const h of SIDES)contacts[h].sort((a,b)=>a.t-b.t);
  for(const j of pc.judgments){
   const n=byId.get(j.noteId);
   if(!n||!air(n))continue;
   const t=j.ms,down=n.airDir?.startsWith('down'),wave=j.role==='wave';
   const action=!wave&&(n.kind==='airhold'&&j.tick===n.endTick||
    n.kind==='airslide'&&n.nodes?.some(u=>u.tick===j.tick&&u.join==='sharp'));
   const kind=wave?(down?'DOWN':'UP'):action?'ACTION':'HOLD';
   const a=idx(t-(wave&&!down?25:action?95:wave?125:25)),b=idx(t+(wave&&down?25:action?95:wave?125:25));
   let any=false,edge=false,along=false,matched=false,peak=0,occupied=0;
   const owners=assigned(n);
   for(let k=a;k<=b;k++){
    any||=!!trace[k].mask;
    occupied+=+(!!trace[k].mask);
    for(const h of SIDES){
     const q=series[h][k];
     peak=Math.max(peak,q.palmHeightCm);
     if(!(q.enter||q.leave))continue;
     const moving=Math.abs(q.velocity)>=12&&(!q.beamDir||q.beamDir===Math.sign(q.velocity));
     const ok=moving&&(action||(down?q.velocity<0:q.velocity>0));
     edge||=moving;along||=ok;matched||=ok&&owners.includes(h);
    }
   }
   const held=occupied*2>=b-a+1;
   events.push({id:n.id,t:round(t),kind,any,edge,along,matched,held,peak:round(peak)});
   if(kind!=='UP')continue;
   for(const h of owners){
    const key=h+':'+j.tick;
    if(flights.has(key))continue;
    flights.add(key);
    const next=contacts[h].find(u=>u.t-t>30);
    if(!next||next.t-t>400)continue;
    const stop=idx(next.t),start=idx(t),end=idx(Math.min(next.t,t+155));
    const z=series[h],z0=z[start].palmHeightCm,z1=z[stop].palmHeightCm;
    let actual=z0,peakK=start,maxDown=0;
    for(let k=start;k<=end;k++)if(z[k].palmHeightCm>actual){actual=z[k].palmHeightCm;peakK=k}
    for(let k=peakK;k<=stop;k++)maxDown=Math.max(maxDown,-z[k].velocity);
    const gap=next.t-t;
    const required=flightTime(z0,Math.max(profile.beams[0].z,actual),z1,profile).total;
    // Separate a planned physically short return from the observed trajectory.
    const short=gap+dt/2<required,raised=actual-z0>2;
    returns.push({id:n.id,h,t:round(t),nextId:next.id,gap:round(gap),zPeak:round(actual),required:round(required),
      short,raised,next8:next.tick-j.tick===48,fast:gap<190,teleport:raised&&maxDown>profile.down+5});
   }
  }
  const waves=events.filter(e=>e.kind==='UP'||e.kind==='DOWN'),holds=events.filter(e=>e.kind==='HOLD'),actions=events.filter(e=>e.kind==='ACTION');
  // Separate sustained occupancy from ACTION. Trim the take-off and landing,
  // tolerate a short gap between beams, but never convert a static hand to a wave.
  const sustain=[];
  for(const n of notes.filter(n=>['airhold','airslide'].includes(n.kind)&&n.endMs-n.ms>=140)){
   const trim=Math.min(90,(n.endMs-n.ms)/3),a=idx(n.ms+trim),b=idx(n.endMs-trim);
   let hits=0,gap=0,worst=0;
   for(let k=a;k<=b;k++){
    if(trace[k].mask){hits++;gap=0}else worst=Math.max(worst,++gap);
   }
   const ratio=hits/(b-a+1);
   sustain.push({id:n.id,t:round(n.ms),ratio:round(ratio),gapMs:round(worst*dt),pass:ratio>=.7&&worst<=6});
  }
  let maxV=0,overFrames=0,overRuns=0,jerk=0,distance=0,changes=0;
  for(const h of SIDES){
   let prevOver=false;
   const z=series[h];
   for(let k=1;k<z.length;k++){
    const v=z[k].velocity,over=v>profile.up+5||v< -profile.down-5;
    maxV=Math.max(maxV,Math.abs(v));overFrames+=+over;overRuns+=+(over&&!prevOver);prevOver=over;
    if(k>=2)jerk+=Math.abs(v-2*z[k-1].velocity+z[k-2].velocity);
    distance+=Math.abs(v);changes+=+(!!(z[k].enter||z[k].leave));
   }
  }
  const count=(xs,f)=>xs.filter(f).length;
  return {summary:{waves:waves.length,height:count(waves,e=>e.any),direction:count(waves,e=>e.along),
   assignedDirection:count(waves,e=>e.matched),holdTicks:holds.length,held:count(holds,e=>e.held),
   long:sustain.length,longOK:count(sustain,e=>e.pass),
   actions:actions.length,actionOK:count(actions,e=>e.edge),short:count(returns,e=>e.short),
   next8:count(returns,e=>e.short&&e.next8),under190:count(returns,e=>e.fast),teleport:count(returns,e=>e.fast&&e.teleport),
   short190:count(returns,e=>e.fast&&e.short),observed8:count(returns,e=>e.short&&e.next8&&e.raised),
   maxV:round(maxV),overFrames,overRuns,jerkRatio:round(jerk/Math.max(distance,1)),changes},events,returns,sustain};
 }
 return {collect,report,series,trace};
}
