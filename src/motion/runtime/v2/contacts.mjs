import {motionNotes} from './air-obligations.mjs';
import {capMotion,chainAt} from './motion-limits.mjs';
import {describeDuet,performDuet} from './duet.mjs';
import {finishDirections} from './air-destinations.mjs';
import {corridors,carryMotion} from './phrase-flow.mjs';
import {couplePalms} from './palm-hold.mjs';
import {makeMineGuard} from './mine-guard.mjs';
import {fanCross} from './fan-cross.mjs';
import {visiblePulse} from './steady-contact.mjs';
import {fitWrists} from './wrist-fit.mjs';
import {primePalms,ornamentalEdge,followEdge} from './palm-streams.mjs';
import {primeAnchor} from './coupled-paths.mjs';
import {crossRibbons,placeRibbons} from './cross-ribbon.mjs';
import {relayBands} from './hand-corridor.mjs';
import {recognize,pathX} from './human-phrases.mjs';
import {forms,fitForms,driveForm,crossingLift} from './hand-form.mjs';
import {palmTransfer} from './palm-transfer.mjs';
import {overlaps,separateHeads,openSwipeSpace} from './separate.mjs';
import {partition,spanAt,mid} from './group-planner.mjs';
import {U_ROOT,V_ROOT,REST_OFF,STRIKE_ROW,ABD_CAP} from './digit-ik.mjs';
import {allocateFlights,shareGrips,settleFlights} from './grip.mjs';
import {guideFlights} from './air-guidance.mjs';
import {linkFlicks,strokeAt} from './palm-flick.mjs';
import {rememberRails,openRibbon} from './open-ribbon.mjs';
import {ribbonBand} from './ribbon.mjs';
import {railSweepPlan} from './rail-sweep.mjs';
import {motorBudget} from './visibility.mjs';
import {sampleHand,ease,IR,onDeck} from '../../air-physics/air-sensor-refined.mjs';

const HZ=120, dt=1000/HZ;
const msec=k=>k*1000/HZ, frame=t=>Math.floor(t*HZ/1000+1e-6);
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const mix=(a,b,u)=>a+(b-a)*u;
const smooth=t=>{const u=clamp(t,0,1);return u*u*(3-2*u)};
const sign=h=>h==='L'?-1:1, SIDES=['L','R'];
const joint=(x,y,z,p)=>({x,deckV:y/3,z,p});
const digit=(rank,h)=>h==='L'?4-rank:rank;
const life=n=>n.kind==='slide'||n.kind==='hold';

function track(n,h){
  const array=()=>new Float64Array(n);
  return {h,n,s:sign(h),x:array(),z:array(),weight:array(),lo:array(),hi:array(),target:array(),dir:new Array(n),
    slots:Array.from({length:n},()=>[]),pads:Array.from({length:5},()=>new Array(n)),center:new Uint8Array(n)};
}
function jobWindow(j) {
  const {n,t,sweep}=j;
  j.k=Math.max(0,frame(t)-(j.runIn||0));
  // The last node of a brush can itself open a sustained strip.
  // Retain that hand through the strip, never use a FLICK release for it.
  if(j.gateEnd&&life(n))j.stop=Math.max(j.k+1,Math.floor((n.endMs-12)/dt));
  else if(j.runOut)j.stop=j.k+j.runOut;
  else if(j.releaseAt)j.stop=Math.max(j.k,frame(j.releaseAt)-1);
  else if(j.stroke)j.stop=j.follow?Math.max(j.k,frame(j.follow.t)-1):j.k+(j.stroke.broadFlick?Math.min(8,Math.ceil(j.interval*.12)):j.stroke.leg?3:j.stroke.mode==='rub'||j.stroke.stripe?4:2);
  else if(life(n))j.stop=Math.max(j.k+1,Math.floor((n.endMs-12)/dt));
  else if(n.kind==='flick')j.stop=j.k+(j.blade?.span??5);
  else if(j.coast)j.stop=j.k+4;
  else if(j.follow)j.stop=Math.max(j.k,frame(j.follow.t)-1);
  else if(sweep)j.stop=j.k+2;
  else j.stop=j.k+(j.brick?3:2);
}
// A sliding finger can settle a little ahead of a nearby strike if the
// visible ribbon is wide enough to hold one position through the beat.
// Do not slow down a fast narrow passage or reach for a hidden node.
function seatBeforeStrike(job,ms,cut,l,r,jobs){
  if(cut-ms<130||job.n.kind!=='slide'||job.fork)return;
  let b=job.cueIndex;
  while(b<jobs.length&&jobs[b].t<=ms+1.e-4)b++;
  job.cueIndex=b;
  let t=Infinity,next;
  for(;b<jobs.length&&jobs[b].t<=Math.min(ms+116,cut);b++){
    const n=jobs[b].n;
    if(n.kind==='flick'||n.r+1<l-.45||n.l>r+.45)continue;
    t=jobs[b].t;next=n;break;
  }
  if(!Number.isFinite(t))return;
  const end=job.n.endMs<=cut?Math.min(job.n.endMs-14,t):t;
  if(end<ms)return;
  const u=spanAt(job.n,end,cut),v=spanAt(job.n,(ms+end)/2,cut);
  // If the two shapes only brush edges and are moving apart, release the
  // trailing thumb normally. A wide swipe can reach the opposite half in
  // a single beat. Pinning its old side would leave no hand for the repeat.
  const terminal=job.n.endMs<=cut&&job.n.endMs<=t+15?spanAt(job.n,job.n.endMs,cut):u;
  const overlap=Math.min(terminal[1],next.r+1)-Math.max(terminal[0],next.l);
  if(overlap<.92 && (r-l>=5.75||next.r+1-next.l>=5.75))return;
  // A pair of narrower parallel strips travelling a full half-board is
  // functionally the same movement. Do not brake while leaving the lane.
  if(overlap<.5&&r-l>=3.5&&Math.abs(terminal[0]-job.n.l)>=5.95&&
    job.n.endMs<=cut&&Math.abs(t-job.n.endMs)<=10&&job.n.endMs-job.t<=455&&
    Math.abs(next.l-job.n.l)<.7&&Math.abs(next.r-job.n.r)<.7)return;
  let left=Math.max(l,u[0],v[0])+.23,right=Math.min(r,u[1],v[1])-.23;
  // Hold on the free part of a narrow ribbon while the incoming finger
  // approaches. Do not drag a digit across to a distant free part.
  if(right<=next.r+1+.14&&left<next.l-.58)right=Math.min(right,next.l-.18);
  else if(left>=next.l-.14&&right>next.r+1.58)left=Math.max(left,next.r+1.18);
  if(left+.19>right)return;
  return {left,right};
}
// A sequence of broad one-way strokes can finish on its far half.
// Carry across early enough to free the starting half for the returning
// hand. Check only the endpoint and new head inside the visible region.
function carryAcross(j,c,ms,cut,jobs,info){
  const n=j.n,dt=n.endMs-ms;
  if(n.kind!=='slide'||n.endMs>cut||dt>183||dt<0||j.fork||c.seat||
     n.r+1-n.l<3.75||c.r-c.l<3.28||n.endMs-j.t<216||n.endMs-j.t>(n.r-n.l+1>=7.75?680:455))return;
  const u=spanAt(n,n.endMs,cut);
  const distance=(u[1]+u[0]-n.l-n.r-1)*.5,d=Math.sign(distance);
  if(Math.abs(distance)<6||u[1]-u[0]<3.75||Math.abs(u[1]-u[0]-(n.r-n.l+1))>1)return;
  let b=j.cueIndex;
  while(b<jobs.length&&jobs[b].t<=ms)b++;
  // The free hand can receive a new strike or the start of another
  // ribbon. Check all simultaneous heads, including a parallel passage.
  let key;
  for(;b<jobs.length&&jobs[b].t<=cut&&jobs[b].t<=n.endMs+10;b++){
    const q=jobs[b];
    if(q.t<n.endMs-10)return;
    if(q.n.kind==='flick')continue;
    if(Math.abs(q.n.l-n.l)<=.7&&Math.abs(q.n.r-n.r)<=.7){key=q;break}
  }
  if(!key)return;
  const free=d>0?key.n.r+1:key.n.l;
  const target=clamp(free+d*1.12,u[0]+.54,u[1]-.54);
  if(d*(target-free)<.78)return;
  if(target<u[0]+.23||target>u[1]-.23)return;
  if(n.endMs-j.t>455)info.wideReturn=(info.wideReturn??0)+1;
  const origin=(n.l+n.r+1)/2+d*.6;
  const center=mix(origin,target,smooth((183-dt)/91));
  c.x=clamp(center,c.l,c.r);c.flow=true;
  const freedom=.41+1.75*(1-smooth((183-dt)/42));
  c.l=Math.max(c.l,c.x-freedom);c.r=Math.min(c.r,c.x+freedom);
  info.carriedEnd=(info.carriedEnd??0)+1;
}
// At the reversal of a half-board zigzag, a second ribbon may start on
// the just-vacated half. Complete the stroke early inside the wide blue
// strip, so the approach to the new key is a separate motion. The two
// nodes and new head all have to be visible at the current sample.
function prepareTurn(j,c,ms,cut,jobs,info){
  const n=j.n;
  if(n.kind!=='slide'||!n.nodes||c.r-c.l<7.4||n.r-n.l!==7||
     j.fork||c.seat||c.flow||ms-j.t<55)return;
  let b=j.cueIndex;
  while(b<jobs.length&&jobs[b].t<=ms)b++;
  let q;
  for(;b<jobs.length&&jobs[b].t<=ms+178&&jobs[b].t<=cut;b++){
    const v=jobs[b];
    if(v.n.kind==='slide'&&v.n.r-v.n.l===7&&(v.n.l===0||v.n.l===8)){q=v;break}
  }
  if(!q)return;
  const nodes=n.nodes;
  let lo=1,hi=nodes.length;
  while(lo<hi){const m=(lo+hi)>>1;if(nodes[m].ms<q.t-3)lo=m+1;else hi=m}
  const u=nodes[lo],prev=nodes[lo-1];
  if(!u||u.ms>cut||Math.abs(u.ms-q.t)>3||!prev||prev.l!==q.n.l||
      prev.r!==q.n.r||u.r-u.l!==7||Math.abs(prev.l-u.l)!==8||
      u.ms-prev.ms<220||u.ms-prev.ms>660||u.ms-ms<0)return;
  const dir=u.l>prev.l?1:-1;
  const target=8+dir*1.28, from=8-dir*1.56;
  const center=mix(from,target,smooth((178-(q.t-ms))/87));
  c.x=clamp(center,c.l,c.r);c.flow=true;
  const freedom=.36+1.9*(1-smooth((178-(q.t-ms))/48));
  c.l=Math.max(c.l,c.x-freedom);c.r=Math.min(c.r,c.x+freedom);
  info.turnPrep=(info.turnPrep??0)+1;
}
// Two short ribbons may fan out and close around the same fingertips.
// Preserve the common narrow strip throughout the flare. Expanding the
// grip into the next lane would strike a neighbouring head prematurely.
// Inspect every node only when the complete short shape is visible.
function steadyFlare(j) {
  const n=j.n;
  if(n.kind!=='slide'||j.fork||j.sweep||j.coast||j.rail||
     n.endMs-j.t<85||n.endMs-j.t>230||n.endMs-j.t>j.read-9||
     n.r-n.l>=4||!n.nodes||n.nodes.length<4)return;
  let lo=n.l,hi=n.r+1,maxWidth=hi-lo;
  for (const p of n.nodes){
    if(p.ms>j.t+j.read-9)return;
    lo=Math.max(lo,p.l);hi=Math.min(hi,p.r+1);
    if(hi-lo<1.55)return;
    maxWidth=Math.max(maxWidth,p.r-p.l+1);
  }
  const last=n.nodes.at(-1);
  if(maxWidth<n.r-n.l+3.4||Math.abs(last.l-n.l)>.55||Math.abs(last.r-n.r)>.55)return;
  return (lo+hi)/2;
}
function addJob(tr,j,info,jobs) {
  const {n,k,stop,sweep,role,span}=j;
  const maxK=Math.min(tr.n-1,stop);
  const s=tr.s, width=n.r+1-n.l,x0=j.x;
  const dir=j.rail?.dir??j.slash??sweep?.dir??(x0>12?-1:x0<4?1:Math.abs(j.p?.traj?.[2]??0)>.015?Math.sign(j.p.traj[2]):s);
  const flick=n.kind==='flick',bar=life(n),pin=steadyFlare(j);
  if(pin!==undefined)info.fixedFlares=(info.fixedFlares??0)+1;
  for(let f=k;f<=maxK;f++){
    const ms=msec(f),cut=ms+j.read;
    // Zero-length decorative branches have no rail to chase after
    // impact. Keep the landing pad in place through its release.
    let [l,r]=bar&&f>k&&n.endMs-j.t>1?spanAt(n,ms,cut):[n.l,n.r+1];
    l=clamp(l,0,15.9);r=clamp(r,.1,16);
    if(r<=l) continue;
    let x=(l+r)/2;
    const wave=n.kind==='slide'&&f>k&&n.endMs-j.t>1?ribbonBand(n.nodes,ms,cut):null;
    const open=n.kind==='slide'&&f>k&&!wave&&j.read!==Infinity?openRibbon(j,ms,cut,info):null;
    if(open&&j.read>=95){
      let q=j.cueIndex;
      while(q<jobs.length&&jobs[q].t<=ms)q++;
      j.cueIndex=q;
      open.incoming=q<jobs.length&&jobs[q].t<=ms+92;
      if(info.layPalms&&open.age>340&&Math.abs(x-8)<1){
        const floor=ms-Math.min(4600,open.age);
        let z=q-1;
        if(q<jobs.length&&jobs[q].t<=ms+Math.min(150,j.read))z=q;
        for(;z>=0&&jobs[z].t>=floor;z--){
          const b=jobs[z];
          if((b.n.kind==='tap'||b.n.kind==='hold')&&Math.abs(mid(b.n)-8)>1.7){
            open.freeHalf=mid(b.n)<8?1:-1;break;
          }
        }
      }
    }
    // Reserve a return lane early, while the player can still elect
    // which hand carries the entire stroke. Read note bounds only.
    let home=0,close=false,clearBeat=false,react=0;
    if(info.followFlow&&n.kind==='slide'&&f>k&&j.read>=90){
      let b=j.cueIndex;
      while(b<jobs.length&&jobs[b].t<=ms)b++;
      for(;b<jobs.length&&jobs[b].t<=ms+Math.min(320,j.read);b++){
        const u=jobs[b].n,delay=jobs[b].t-ms;
        if(delay<=144)close=true;
        const side=u.r<7&&u.l<5||u.r<=8&&u.l<3?1:u.l>=9&&u.r>=11||u.l>=7&&u.r>=13?2:0;
        home|=side;
        if(!info.flowGate){if(home===3)break;continue}
        // Preserve velocity as we vacate a wide half. A new articulation
        // at the trailing edge is not a request to stop in its path.
        if(u.kind==='tap'&&delay<=165&&u.r-u.l===7&&n.r-n.l===7&&
           (u.l===0||u.l===8)&&r-l>=7.7&&n.endMs>ms+delay-16){
          const bound=spanAt(n,ms+delay,cut);
          if((u.l===0?bound[0]-l:r-bound[1])>.04&&
             (u.l===0?bound[0]:16-bound[1])>7.45)clearBeat=true;
        }
        if(!side)continue;
        // Judge the return by the span that will actually need to be
        // covered when the next head arrives, with the free tail time
        // available for the trip home. No future hand decisions are read.
        const end=Math.min(ms+delay,n.endMs);
        const [bl,br]=spanAt(n,end,cut);
        const extra=Math.max(0,ms+delay-end);
        const travel=side===1?bl-u.r-1:u.l-br;
        const urgent=u.kind==='flick'||u.kind==='slide'||delay<=65;
        if(travel>2.35+.034*extra||urgent&&travel>.46||u.kind==='slide'&&delay<145)react|=side;
      }
    }
    if(info.flowGate)home=react;
    let soon=0,safeL,safeR,sideBeat=false;
    if(info.layPalms&&n.kind==='slide'&&f>k&&j.read>=125&&ms-j.t>300){
      let b=j.cueIndex;
      while(b<jobs.length&&jobs[b].t<=ms)b++;
      j.cueIndex=b;
      if(info.freeInside){
        // The leading edge of the next *visible* attack is free space,
        // not a place to fan out again as soon as the last beat lifts.
        let i=b;
        while(i>0&&jobs[i-1].t>=ms-172)i--;
        for(;i<jobs.length&&jobs[i].t<=ms+Math.min(162,j.read);i++){
          const a=jobs[i].n;
          if(a.kind!=='tap'||a.l<0||a.r>=16||a.r-a.l>=7)continue;
          if(a.r<8)safeL=Math.min(safeL??8,a.l);
          if(a.l>=8)safeR=Math.max(safeR??8,a.r+1);
          if(a.r<8&&a.l<5||a.l>=8&&a.r>=11)sideBeat=true;
        }
      }
      for(;b<jobs.length&&jobs[b].t<=ms+Math.min(128,j.read);b++){
        const q=jobs[b].n;
        if((q.kind==='tap'||q.kind==='hold')&&q.l>=4&&q.r<12&&
           Math.abs(mid(q)-8)<=2.1)soon=Math.max(soon,8-q.l,q.r+1-8);
      }
    }
    if(open?.dx){
      const w=(r-l)*.5;
      x=clamp(x+open.dx,.45,15.55);
      l=Math.max(0,x-w);r=Math.min(16,x+w);
    }
    if(wave) {
      x=clamp(wave.x,.7,15.3);
      const half=clamp(.25*wave.w,.63,1.28);
      l=x-half;r=x+half;
    }
    if(r-l>=6 && !j.catch && !sweep&&!flick)x=clamp(s<0?5.35:10.65,l+1.35,r-1.35);
    if(j.stroke){
      if(j.gateEnd&&bar&&f>k){
        const shoulder=Math.min(.56,(r-l)*.44);
        const u=smooth((f-k)/10);
        x=clamp(mix(pathX(j,k),x,u),l+shoulder,r-shoulder);
      }else x=pathX(j,f);
      l=x-.26;r=x+.26;
    }else if(flick||j.coast) {
      x=strokeAt(j,f-k,dir,x);
      const margin=flick?.185:.305;
      l=x-margin;r=x+margin;
    } else if(j.rail) {
      // Sweep with a separate finger in the other row. Leave the rail
      // pressed. Keep enough span to accommodate a handover at either end.
      if(j.follow&&f>k){
        const u=clamp((ms-j.t)/(j.follow.t-j.t),0,1);
        x=mix(x,mid(j.follow.n),u);
      }
      l=x-.48;r=x+.48;
    } else if(sweep) {
      const ix=sweep.notes.indexOf(n);
      const next=sweep.notes[ix+1];
      if(next&&ms>j.t)x=mix(x,mid(next),clamp((ms-j.t)/(next.ms-j.t),0,1));
      if(f>k && next && f>=frame(next.ms))break;
      l=x-.31;r=x+.31;
    }
    if(pin!==undefined&&!wave&&!open){
      x=pin;l=x-.58;r=x+.58;
    }
    if(j.foldHold&&f>k){
      const at=followEdge(j,ms);
      if(at!==undefined){
        x=at;l=j.n.l+.32;r=j.n.r+.68;
        info.foldedFrames=(info.foldedFrames??0)+1;
      }
    }
    const margin=Math.min(.21,(r-l)*.26);
    const c={j,x,wave,open,soon,safeL,safeR,sideBeat,home,close,clearBeat,l:l+margin,r:r-margin,kind:n.kind,on:f===k,bar,flick,role};
    // Very wide sustains under two inward-facing edge attacks have a
    // neutral corridor. Drift into it before impact instead of trying to
    // re-trigger an electrode already underneath the base of a thumb.
    if(info.protectSpace&&n.kind==='hold'&&n.l<=0&&n.r>=15&&f>k&&j.read>=134){
      let b=j.cueIndex;
      while(b<jobs.length&&jobs[b].t<ms-19)b++;
      j.cueIndex=b;
      let lo=0,hi=16,when=null;
      for(;b<jobs.length&&jobs[b].t<=Math.min(cut,ms+130,n.endMs);b++){
        const q=jobs[b],u=q.n;
        if(u.kind!=='tap'||u.l>=0&&u.r<16)continue;
        if(when!==null&&q.t!==when)break;
        when=q.t;
        if(u.l<0)lo=Math.max(lo,u.r+1);
        if(u.r>=16)hi=Math.min(hi,u.l);
      }
      if(lo>3&&hi<13&&hi-lo>=1.2&&hi-lo<6){
        const goal=(lo+hi)*.5,e=smooth((130-(when-ms))/88);
        c.x=mix(c.x,goal,e);
        c.l=mix(c.l,goal-.34,e);c.r=mix(c.r,goal+.34,e);
        c.flow=true;info.openGate=(info.openGate??0)+1;
      }
    }
    if(bar&&pin===undefined&&f>k&&!wave&&!open&&!sweep&&!j.coast){
      c.seat=seatBeforeStrike(j,ms,cut,l,r,jobs);
      if(c.seat)info.settle++;
      else if(j.read>=190){
        carryAcross(j,c,ms,cut,jobs,info);
        if(!c.flow)prepareTurn(j,c,ms,cut,jobs,info);
      }
      // Moving strips with a long overlap can be held by a relaxed pad
      // in the interior. Do not keep trailing the very outer edge of
      // the artwork for several seconds. Leave room for incoming taps.
      if(n.kind==='slide'&&ms-j.t>92&&j.read>=130&&!c.seat&&!c.flow){
        let b=j.cueIndex;
        while(b<jobs.length&&jobs[b].t<=ms)b++;
        j.cueIndex=b;
        if(b===jobs.length||jobs[b].t>ms+127){
          const old=spanAt(n,ms-82,cut);
          const travel=Math.max(Math.abs(l-old[0]),Math.abs(r-old[1]));
          c.relax=travel>=.008&&travel<1.65;
        }
      }
    }
    // Keep a static press on its current sensor up to a fast sweep.
    // Dragging a held fingertip towards the start can steal an inner
    // head several beats before the sweep arrives.
    if(info.followFlow&&n.kind==='hold'&&width>=3&&width<=6&&n.endMs-ms<=108&&j.read>=120){
      for(let z=j.cueIndex;z<jobs.length&&jobs[z].t<=Math.min(cut,n.endMs+5);z++){
        const a=jobs[z];
        if(Math.abs(a.t-n.endMs)>3||a.n.kind!=='tap'||Math.abs(a.x-x)<3.5)continue;
        const b=jobs[z+1];
        if(!b||b.t>cut||b.t-a.t>27||b.t<=a.t||b.n.kind!=='tap'||(b.x-a.x)*(x-a.x)<=0)continue;
        const centre=Math.floor(x)+(x>a.x?.39:-.39);
        c.l=Math.max(c.l,centre-.22);c.r=Math.min(c.r,centre+.22);
        c.x=clamp(centre,c.l,c.r);break;
      }
    }
    if(info.rimPulse&&n.kind==='hold')c.pulse=visiblePulse(j,jobs,ms,cut);
    tr.slots[f].push(c);
    if(j.catch)tr.center[f]=1;
  }
}
function prepareBody(tr,preview,info) {
  const {n,x,target,weight,lo,hi,slots,s}=tr;
  let last=8+s*3.4;
  for(let k=0;k<n;k++) {
    const a=slots[k];
    lo[k]=.68;hi[k]=15.32;
    if(!a.length)continue;
    let l=16,r=0,delta=0,hard=0;
    for(const c of a){
      const j=c.j;
      l=Math.min(l,c.x);r=Math.max(r,c.x);
      lo[k]=Math.max(lo[k],c.l-(s<0?2.74:1.90));
      hi[k]=Math.min(hi[k],c.r+(s<0?1.90:2.74));
      if(j.p?.traj){
        const d=j.p.traj;
        const shift=clamp((d[0]-d[1]+.3*d[2])*16,-.95,.95);
        delta+=shift;
      }
      hard+=c.on||c.flick;
    }
    const form=tr.forms?.[k];
    if(form?.rigid){
      const span=form.mode==='rub'?.32:['red','return','stair'].includes(form.mode)?.22:.72;
      lo[k]=Math.max(form.l,form.x-span);hi[k]=Math.min(form.r,form.x+span);
      target[k]=last=form.x;weight[k]=hard?4:2;continue;
    }
    if(tr.center[k]&&lo[k]<=8&&hi[k]>=8)lo[k]=hi[k]=8;
    const mean=(l+r)/2;
    const bias=tr.center[k]?8:mean+s*.37+.36*delta/a.length;
    if(lo[k]>hi[k]){info.overSpan++;lo[k]=hi[k]=clamp((lo[k]+hi[k])*.5,.65,15.35)}
    last=target[k]=clamp(bias,lo[k],hi[k]);
    weight[k]=hard?3:1;
  }
}
// Intersect the two reach corridors before wrist motion is integrated.
// A free hand starts moving out of the other hand's way ahead of the hit.
function easeWrist(tr,preview) {
  const {n,x,target,weight,lo,hi,s}=tr;
  // Predict the feasible corridor of each due strike. Start a transfer
  // on quiet frames, keeping the palm still for reachable fast zigzags.
  let past=8+s*3.4,velocity=0;
  const m=Math.min(12,Math.floor(preview*.46));
  for(let k=0;k<n;k++){
    let t=0,w=0,L=lo[k],U=hi[k];
    for(let b=Math.max(0,k-11);b<=Math.min(n-1,k+m);b++){
      const lag=Math.abs(b-k);
      if(weight[b]){
        const u=(1-lag/18)*weight[b]*(b>=k?1:.67);
        t+=u*target[b];w+=u;
      }
      if(b>k){
        const a=lo[b]-.48*lag,d=hi[b]+.48*lag;
        if(a<=U&&d>=L){L=Math.max(L,a);U=Math.min(U,d)}
      }
    }
    const wanted=w?t/w:mix(past,8+s*3.6,.04);
    const diff=wanted-past;
    const ideal=Math.abs(diff)<.17&&w?0:clamp((w?.15:.18)*diff,-.48,.48);
    const dx=clamp(mix(velocity,ideal,.55),-.72,.72);
    x[k]=clamp(past+dx,L,U);
    velocity=clamp(x[k]-past,-.48,.48);
    past=x[k];
  }
}
function channel(tracks,preview,info) {
  const {L:a,R:b}=tracks;
  for(const tr of [a,b])prepareBody(tr,preview,info);
  for(let k=0;k<a.n;k++){
    if(a.freePass?.[k]||a.forms?.[k]?.rigid&&!b.weight[k]||b.forms?.[k]?.rigid&&!a.weight[k])continue;
    const d=Math.min(2.96,b.hi[k]-a.lo[k]);
    if(d<=0)continue;
    a.hi[k]=Math.min(a.hi[k],b.hi[k]-d);
    b.lo[k]=Math.max(b.lo[k],a.lo[k]+d);
  }
  for(const tr of [a,b]){
    easeWrist(tr,preview);
    // Inertial smoothing inside the anatomical corridor. Bound the
    // additional lookahead independently of the individual finger lead.
    const rad=Math.min(4,Math.floor(preview*.16));
    if(!rad)continue;
    const raw=tr.x.slice();
    for(let k=0;k<tr.n;k++){
      let sum=0,weight=0;
      for(let j=Math.max(0,k-rad);j<=Math.min(tr.n-1,k+rad);j++){
        const w=rad+1-Math.abs(j-k);
        sum+=w*raw[j];weight+=w;
      }
      tr.x[k]=clamp(sum/weight,tr.lo[k],tr.hi[k]);
    }
  }
  for(let k=0;k<a.n;k++) {
    const alpha=2.96;
    if(k){
      // Retain a part of the preceding separation correction. Otherwise
      // the first unconstrained frame jumps back to a neutral wrist.
      for(const tr of [a,b])tr.x[k]=clamp(tr.x[k],Math.max(tr.lo[k],tr.x[k-1]-.7),Math.min(tr.hi[k],tr.x[k-1]+.7));
      for(const tr of [a,b])tr.x[k]=clamp(tr.x[k],tr.lo[k],tr.hi[k]);
    }
    if(a.freePass?.[k]||a.forms?.[k]?.rigid&&!b.weight[k]||b.forms?.[k]?.rigid&&!a.weight[k])continue;
    const gap=alpha-b.x[k]+a.x[k];
    if(gap<=0)continue;
    const left=a.x[k]-a.lo[k],right=b.hi[k]-b.x[k];
    const w=a.weight[k]&&!b.weight[k]?0:!a.weight[k]&&b.weight[k]?1:.5;
    const dl=Math.min(left,Math.max(0,gap-right,gap*w));
    a.x[k]-=dl;
    b.x[k]+=Math.min(right,Math.max(0,gap-dl));
  }
}
// Match ordered contacts to an ordered subset of the five flesh-and-bone
// digits. Choose a reachable point *inside* each span before inverse IK.
const choices=Array.from({length:6},()=>[]);
for(let mask=1;mask<32;mask++){
  const a=[];
  for(let i=0;i<5;i++)if(mask&(1<<i))a.push(i);
  choices[a.length].push(a);
}
function bindDigits(tr,info,preview) {
  const {n,h,s,x,pads}=tr;
  // A sustain may transfer. Its late left finger must never influence
  // an earlier right finger (or its annotation), regardless of pass order.
  const fingers=new Map(),strokes=new Map();
  const lastDown=new Int32Array(5).fill(-999);
  for(let k=0;k<n;k++) {
    const raw=tr.slots[k];
    if(!raw.length)continue;
    if(driveForm(tr,k,info)){
      for(let i=0;i<5;i++)if(pads[i][k])lastDown[i]=k;
      continue;
    }
    const list=[];
    if(raw.length===1&&raw[0].wave?.w>3.1&&!raw[0].on){
      // Two relaxed contact points, only when both can remain inside the
      // reachable fan of a single hand. Never add another head or reattack.
      const c=raw[0],a=clamp(c.x,x[k]-(s<0?1.0:1.8),x[k]+(s<0?1.8:1.0));
      const r=clamp(.22*c.wave.w,.63,1.12);
      if(Math.abs(c.x-a)<.58){
        const point=u=>({...c,x:u,l:u-.32,r:u+.32});
        raw.splice(0,1,point(a-r),point(a+r));
      }
    }
    raw.sort((a,b)=>a.x-b.x||+b.on-+a.on);
    for(const a of raw){
      const p=list.at(-1);
      if(p && p.on===a.on && !p.j.fork&&!a.j.fork && Math.min(p.r,a.r)-Math.max(p.l,a.l)>=-.0001 &&
         (Math.abs(p.x-a.x)<1.05||(!p.on&&!a.on)||p.on&&a.on&&p.bar&&a.bar)) {
        p.l=Math.max(p.l,a.l);p.r=Math.min(p.r,a.r);p.x=clamp((p.x+a.x)*.5,p.l,p.r);
        p.merged??=[];p.merged.push(a.j);
        if(a.on)p.on=true;
        continue;
      }
      list.push(a);
    }
    while(list.length>5) {
      let i=list.findIndex(v=>!v.on&&!v.bar);
      if(i===-1)i=list.findIndex(v=>!v.on);
      list.splice(Math.max(0,i),1);
      info.overload++;
    }
    const count=list.length;
    if(!count)continue;
    let best=Infinity,order;
    for(const choice of choices[count]){
      let cost=0;
      for(let j=0;j<count;j++){
        const c=list[j],a=c.j,i=digit(choice[j],h);
        const root=x[k]+s*U_ROOT[i],tgt=clamp(c.x,c.l,c.r);
        const min=Math.max(0,c.l-root-ABD_CAP[i],root-ABD_CAP[i]-c.r);
        const rest=x[k]+s*REST_OFF[i],dx=Math.abs(tgt-rest);
        const prev=pads[i][k-1];
        cost+=120*min*min+.36*dx+ (i===0?.41:i===4?.45:0);
        if(a.coast&&c.on){
          if(a.coast.leader&&i===0)cost+=1.35;
          if(!a.coast.leader&&(i===4||i===0))cost+=.16;
        }
        if(a.run&&a.run.digit===i)cost-=.9;
        if(a.p?.finger===i+1)cost-=.23;
        if(prev&&prev.j===a)cost-=3.1;
        else if(prev&&c.on)cost+=1.3;
        if(c.on)cost+=Math.max(0,10-(k-lastDown[i]))*.07;
        if(c.flick&&c.on){
          if(i===0||i===4)cost+=.36;
          if(prev?.j?.n?.kind==='flick')cost+=.65;
        }
        if(c.on&&a.sweep&&strokes.get(a.sweep)===i)cost-=.6;
        if(a.rail){
          if(fingers.get(a.rail.anchor)===i)cost+=6;
          if(strokes.get(a.rail)===i)cost-=1.2;
          if(i===0||i===4)cost+=.75;
        }
        if(!c.on&&fingers.has(a)&&fingers.get(a)!==i)cost+=.8;
      }
      if(cost<best){best=cost;order=choice}
    }
    for(let j=0;j<count;j++){
      const c=list[j],a=c.j,i=digit(order[j],h);
      const root=x[k]+s*U_ROOT[i],prev=pads[i][k-1];
      const natural=x[k]+s*REST_OFF[i];
      const lo=Math.max(c.l,root-ABD_CAP[i]),hi=Math.min(c.r,root+ABD_CAP[i]);
      let want=c.x;
      if(c.flow)want=c.x;
      else if(c.bar&&prev?.j===a)want=clamp(prev.x+(c.gliding??0),c.l,c.r);
      else if(a.rail)want=c.x;
      else if(!c.on&&prev?.j===a&&!c.flick&&!a.sweep&&!a.coast)want=prev.x;
      else if(!a.sweep&&!c.flick&&!a.coast)want=mix(want,natural,.35);
      let x0=lo>hi?clamp(want,root-ABD_CAP[i],root+ABD_CAP[i]):clamp(want,lo,hi);
      if(c.relax&&c.bar&&!c.support&&prev?.j===a&&hi>=lo&&!c.open){
        const margin=Math.min(.65,(c.r-c.l)*.42);
        const inside=clamp(prev.x,c.l+margin,c.r-margin);
        x0=clamp(clamp(inside,x0-.19,x0+.19),lo,hi);
      }
      if(c.seat&&c.bar&&!c.on){
        const l=Math.max(lo,c.seat.left),r=Math.min(hi,c.seat.right);
        if(l<=r){
          const v=clamp(x0,l,r);
          x0=prev?.j===a?clamp(v,x0-.35,x0+.35):v;
        }
      }
      if(lo>hi+.28&&c.on)info.reachMiss++;
      let row=i===0||i===4?1:(a.p?.row??0);
      if(c.on&&i>0&&i<4){
        if(a.coast)row=a.coast.leader?1:0;
        else if(c.flick&&a.chord)row=+(h==='R');
      }
      if(!c.on&&prev?.j===a)row=prev.row;
      if(c.on){
        // Move to a free reachable part of a held ribbon. Thumb and
        // little finger cannot stretch freely into the far row.
        let blocked=false;
        for(const track of pads){
          const q=track[k-1];if(overlaps(q,Math.floor(x0)))blocked=true;
        }
        if(c.flick&&i>0&&i<4){
          for(const track of pads){
            const q=track[k-1];
            if(q&&Math.abs(q.x-x0)<4){row=1-q.row;break}
          }
        }
        if(blocked&&!c.flick&&!a.sweep&&hi>=lo){
          let min=Infinity,tgt=x0,depth=row;
          for(let col=Math.floor(lo);col<=Math.floor(hi);col++){
            const point=clamp(col+.5,lo,hi);
            for(let d=i===0||i===4?1:0;d<=1;d++){
              let cost=Math.abs(point-x0)+.12*+(d!==row);
              for(const track of pads){
                const old=track[k-1],now=track[k];
                if(overlaps(old,col))cost+=old.row===d?8:.22;
                if(overlaps(now,col))cost+=now.row===d?5:.08;
              }
              if(cost<min){min=cost;tgt=point;depth=d}
            }
          }
          x0=tgt;row=depth;
        }
        lastDown[i]=k;
        if(a.sweep)strokes.set(a.sweep,i);
        if(a.rail)strokes.set(a.rail,i);
      }
      if(a.rail&&i!==0&&i!==4){
        const anchor=fingers.get(a.rail.anchor);
        const pin=anchor!=null?(pads[anchor][k]??pads[anchor][k-1]):null;
        row=pin?.j===a.rail.anchor?1-pin.row:0;
      }
      const v=row?(i===0?.77:.656):(i===0?.452:i===4?.421:STRIKE_ROW[i]);
      pads[i][k]={j:a,x:x0,row,v,head:c.on&&!c.flick&&!a.sweep&&!a.coast&&!a.rail&&!a.fork?c:null};
      const describe=j=>{
        fingers.set(j,i);
        if(j.k!==k||j.h!==h)return;
        j.digit=i;j.row=row;
        const id=h+(i+1);
        Object.assign(j.entry,{primaryFinger:id,fingers:[id],strikes:[id],badgeText:id,shortBadge:id});
      };
      if(c.support)continue;
      describe(a);if(c.merged)for(const j of c.merged)describe(j);
    }
  }
  // Isolate re-attacks. A finger must actually leave the board, including
  // when two consecutive notes were assigned to the same key and row.
  for(let i=0;i<5;i++) {
    const a=pads[i];
    for(let k=1;k<n;k++) {
      const u=a[k-1],v=a[k];
      // A support digit must stay down as its neighbours start a protected
      // swipe. A true re-attack still lifts before the new target.
      if(u&&v?.j.arrivalFrom&&v.j.arrivalFrom===u.unit&&u.j.n.kind==='flick')continue;
      if(u&&v?.control==='flick'&&tr.forms[k]?.blade&&tr.forms[k].rail.j===u.j)continue;
      // An inward EX -> FLICK -> ribbon is a continuous glissando.
      // Keep the same coupled pair down up to its actual support contact.
      if(u&&v&&u.j.flow==='accent'&&u.j.n.kind==='flick'&&u.unit===v.unit&&
         u.j.stroke?.rest?.entryUnit===u.unit&&tr.forms[k]?.heldUnit===u.unit)continue;
      if(preview>=1&&u&&v&&u.j!==v.j && v.j.k===k && u.j.k+1<k &&
         !(u.j.sweep&&u.j.sweep===v.j.sweep)&&u.j.follow!==v.j){
        a[k-1]=undefined;
        if(preview>=2&&k>=2&&a[k-2]?.j===u.j&&k-2>u.j.k)a[k-2]=undefined;
      }
    }
  }
}
function airTrajectory(tr,airs,info,preview,plans) {
  const {n,z,dir,ground,holdArm}=tr;
  const prev=new Int32Array(n),next=new Int32Array(n);
  for(let k=0;k<n;k++)prev[k]=ground[k]?k:k?prev[k-1]:-1e6;
  for(let k=n-1;k>=0;k--)next[k]=ground[k]?k:k<n-1?next[k+1]:1e6;
  // Preserve an envelope across adjacent endpoints of an air chain.
  let chain=-1,through=-1,stroke=-1,lastAt=-1000;
  for(const a of airs){
    if(a.h!==tr.h)continue;
    const {n:note,t,p,sustain}=a;
    const k=clamp(frame(t),0,n-1),down=note.airDir?.startsWith('down');
    const stop=clamp(a.flightStop??frame(note.endMs??note.ms),k,n-1);
    const start=down?k-Math.min(19,preview):k;
    const end=sustain?stop+10:down?k+3:k+(a.spring?29:25);
    const side=tr.h==='L'?0:1;
    const pred=p?.crown?.[side]??(Array.isArray(p?.palmZCm?.[0])?Math.max(...p.palmZCm.slice(5,9).map(x=>x[side])):null);
    const target=IR.peak+(!a.spring&&Number.isFinite(pred)?clamp((pred-IR.peak)*.06,-.35,.35):0);
    const peak=target/IR.zScale-.30;
    const repeat=!sustain&&!a.spring&&!down&&k>lastAt&&k-lastAt<=17;
    if(!sustain&&k!==lastAt){
      if(!repeat)stroke=k;
      lastAt=k;
    }
    if(sustain){
      if(k>through+2)chain=k;
      through=Math.max(through,stop);
    }
    plans.push({type:sustain?'hold':'flight',hand:tr.h,start:msec(Math.max(0,start)),stop:msec(end)});
    info.flights++;if(!a.spring&&Number.isFinite(pred))info.guided++;
    for(let b=Math.max(0,start);b<=Math.min(n-1,end);b++){
      if(ground[b]||(!sustain&&holdArm[b]&&!a.spring))continue;
      let height;
      if(sustain){
        // Rock the lifted forearm through the action, without dropping to
        // the slider on every decorative node. No beam is written here.
        const age=b-chain;
        const wave=3.46-1.65*Math.cos((age-2)*Math.PI/10);
        height=Math.min(wave,peak*ease(age/10),peak*ease((end-b)/10));
      }else if(repeat){
        // Consecutive releases form one rocking stroke, not a sequence
        // of full-height reaches that pin the wrist at its apex.
        const phase=(b-stroke-2)*Math.PI/10;
        height=Math.min(3.46-1.65*Math.cos(phase),peak*ease((end-b)/11));
        if(b>=k+2&&b<=lastAt+17){z[b]=height;dir[b]=note.airDir;continue}
      }else if(down){
        height=peak*Math.min(ease((b-start)/9),ease((end-b)/11));
      }else{
        height=peak*Math.min(ease((b-k)/10),ease((end-b)/11));
      }
      if(height>z[b]){z[b]=height;dir[b]=note.airDir??'up'}
    }
  }
  if(tr.returnArc){
    for(let k=0;k<n;k++)if(tr.returnArc[k]&&!ground[k]){
      z[k]=Math.max(z[k],tr.returnArc[k]);
      dir[k]??='up';
    }
  }
  // Reserve real approach and departure distance. Keep the ramp bounded
  // even if two consecutive AIR children are less than a flight apart.
  const rise=IR.up/(HZ*IR.zScale),fall=IR.down/(HZ*IR.zScale);
  const demand=z.slice();
  for(let k=0;k<n;k++){
    const lead=k-prev[k],trail=next[k]-k;
    const idle=Math.min(lead,Math.min(preview,trail));
    let desired=Math.max(demand[k],.23*smooth(idle/6));
    // The envelope also relaxes before a due descent to avoid a vertical snap.
    for(let j=1;j<=Math.min(10,Math.max(0,preview-19),n-1-k);j++){
      if(ground[k+j])break;
      desired=Math.max(desired,demand[k+j]-j*rise);
    }
    if(ground[k])z[k]=0;
    else {
      const cap=trail<=preview?trail*fall:Infinity;
      z[k]=Math.min(cap,clamp(desired,(z[k-1]??0)-fall,(z[k-1]??0)+rise));
    }
  }
}
function shapeFingers(tr,preview) {
  const {n,x,s,pads}=tr;
  tr.fingers=pads.map((pad,i)=>{
    const offset=new Float32Array(n),depth=new Float32Array(n),pressure=new Float32Array(n);
    let prior=-1e6,after=0;
    for(let k=0;k<n;k++){
      if(pad[k]){
        const a=pad[k];offset[k]=a.x-x[k];depth[k]=a.v;pressure[k]=1;prior=k;continue;
      }
      if(after<=k){
        after=k+1;
        while(after<n&&!pad[after])after++;
      }
      const a=k-prior,b=after<n?after-k:1e6;
      const l=a<=9?prior:null,r=b<=Math.min(9,preview)?after:null;
      const rest=s*REST_OFF[i],baseline=STRIKE_ROW[i];
      const d1=l!=null?1-smooth(a/10):0,d2=r!=null?1-smooth(b/10):0;
      const w=Math.max(1,d1+d2);
      offset[k]=rest+((l!=null?d1*(pad[l].x-x[l]-rest):0)+(r!=null?d2*(pad[r].x-x[r]-rest):0))/w;
      depth[k]=baseline+((l!=null?d1*(pad[l].v-baseline):0)+(r!=null?d2*(pad[r].v-baseline):0))/w;
      pressure[k]=Math.max(a<=3?.36*(1-(a-1)/3):0,b<=Math.min(3,preview)?.36*(1-(b-1)/3):0);
    }
    return {offset,depth,pressure};
  });
}

function evaluateHand(tr,t,k,q,u,xBody) {
  const {h,s}=tr;
  const get=a=>u===0?a[k]:mix(a[k],a[q],u);
  const x=get(tr.x),lift=get(tr.z),y=3.12+(tr.rock?3*get(tr.rock):0),air=lift>.8,palmZ=lift+.30;
  const palm=joint(x,y+.14,palmZ,-.1),wrist=joint(x,y+1.98,palmZ+.06,-.18);
  const shoulder=joint(xBody+s*2.78,10.35,1.32+.12*lift,-.62);
  const elbow=joint(mix(shoulder.x,x,.46)+s*.96,9.36,.82+.48*lift,-.40);
  const fingers=new Array(5);
  let hits=0,swipe=false,glide=false,technique='IDLE',control=null;
  for(let i=0;i<5;i++){
    const f=tr.fingers[i],pad=tr.pads[i][u<.5?k:q],note=pad?.j?.n;
    const pressure=get(f.pressure);
    const mcp=joint(x+s*U_ROOT[i],y+V_ROOT[i],palmZ+(i?.03:-.02),-.075);
    // A relaxed raised hand lets the digits drape. The fingertips follow
    // a fixed-length chain through the stack while the wrist keeps rising.
    // The FK was solved at the committed physical frame.
    const ik=chainAt(tr,i,k,q,u,x,get(tr.rock),lift,pressure);
    const down=ik.tip.z>=-.03&&ik.tip.z<=.012&&ik.tip.deckV>=0&&ik.tip.deckV<=1&&ik.tip.x>=-.06&&ik.tip.x<16.06;
    const role=down&&pad?pad.j.role:air?'AIR':'IDLE';
    if(down&&pad?.control&&control!=='press'&&control!=='counter')control=pad.control;
    if(down&&pad){hits++;glide||=pad.control==='sustainRub';swipe||=note.kind==='flick';glide||=!!(pad.j.sweep||pad.j.rail);technique=role}
    fingers[i]={id:h+(i+1),num:i+1,nameCn:'拇食中无小'[i],fullCn:(h==='L'?'左':'右')+'拇食中无小'[i],
      mcp,pip:ik.pip,dip:ik.dip,tip:ik.tip,pressed:down,holding:!!(down&&note&&life(note)),
      pressure,role,control:down?pad?.control??null:null,unit:down?pad?.unit??null:null,targetLane:note?ik.tip.x:null,laneSpan:note?[note.l,note.r+1]:null,noteId:note?.id??null};
  }
  const hand={hand:h,palm,wrist,elbow,shoulder,yawRad:0,swipe,glide,technique:air?'COMPOUND_AIR':technique,
    isAir:air,airDir:air?tr.dir[k]??tr.dir[q]??'up':null,explicitCross:false,isCross:false,isMultiFingerActive:hits>1,
    control,activeSummaryCn:(h==='L'?'左手':'右手')+(air?'抬手':forms[control]??(glide?'滑扫':hits>1?'分指':hits?'触板':'悬停')),fingers};
  // The highest possible fingertip joint here is below the lowest
  // candidate IR ray. This skips only the separate physical HUD diagnostic;
  // every LXNS sample still traverses the frozen sampler unchanged.
  if(lift<.9){
    hand.palmHeightCm=palm.z*IR.zScale;
    hand.irMask=0;
    hand.contact=fingers.some(onDeck);
  }else Object.assign(hand,sampleHand(hand));
  const vel=(tr.z[q]-tr.z[k])*IR.zScale*HZ;
  hand.airPhase=hand.contact?'触板':vel>12?'上升':vel< -12?'回落':hand.irMask?'滞空':'悬停';
  return hand;
}
export function buildContactTimeline(pc,notes,plan) {
  const physical=motionNotes(pc,notes);
  const a=partition(physical.list,plan),{jobs,airs,info,map}=a;
  info.crushTrimmed=physical.trimmed;
  const airPlans=[],duration=Math.max(pc.durationMs??0,notes.reduce((t,n)=>Math.max(t,n.endMs??n.ms),0));
  const n=Math.ceil((duration+1500)/dt)+2;
  const tracks={L:track(n,'L'),R:track(n,'R')};
  const preview=plan.mode==='lookahead'?motorBudget(plan.lookaheadMsByEvent?.[0]??plan.lookaheadMs).frames:27;
  const ahead=Math.min(9,Math.max(0,preview-2-Math.min(16,Math.floor(preview*.64))));
  Object.assign(info,{overload:0,overSpan:0,reachMiss:0,planner:'contacts',windows:plan.windows});
  railSweepPlan(jobs,!!plan.railSweep,spanAt,info);
  const human=plan.human!==false;
  info.airLadders=human&&plan.airLadders!==false;
  info.flickRelay=plan.flickRelay!==false;
  info.threeSheets=human&&plan.threeSheets!==false;
  info.pulsePair=human&&plan.pulsePair!==false;
  info.outerRest=human&&plan.outerRest===true;
  info.openCatch=human&&plan.openCatch!==false;
  info.airStack=human&&plan.airStack!==false;
  info.followFlow=human&&plan.followFlow!==false;
  info.flowGate=info.followFlow&&plan.flowGate!==false;
  info.keepOverlap=info.followFlow&&plan.keepOverlap!==false;
  info.protectSpace=human&&plan.protectSpace!==false;
  info.layPalms=human&&plan.layPalms!==false;
  info.outerChord=info.layPalms&&plan.outerChord!==false;
  info.restFanOn=info.layPalms&&plan.restFanOn!==false;
  info.rimPulse=info.layPalms&&plan.rimPulse!==false;
  info.palmRock=info.layPalms&&plan.palmRock!==false;
  info.freeInside=info.layPalms&&plan.freeInside!==false;
  info.edgeBrush=human&&plan.edgeBrush!==false;
  info.ribbonCross=info.followFlow&&plan.ribbonCross!==false;
  if(human)recognize(a,info);
  if(typeof plan.inspectGeometry==='function')a.pressureBook=[];
  const duet=human?describeDuet(a,info):null;
  linkFlicks(jobs,info);
  rememberRails(jobs,info);
  info.pairPaths=info.layPalms&&plan.pairPaths!==false;
  if(info.pairPaths)primeAnchor(jobs);
  info.palmPairsOn=info.layPalms&&plan.palmPairsOn!==false;
  if(info.palmPairsOn)primePalms(jobs);
  if(info.layPalms&&plan.ignoreOrnaments!==false)ornamentalEdge(jobs);
  if(human)shareDuty19(a,duet,preview);
  info.settle=0;
  for(let index=0;index<jobs.length;index++){
    const j=jobs[index];j.cueIndex=index+1;
    jobWindow(j);addJob(tracks[j.h],j,info,jobs);
  }
  const read=plan.mode==='lookahead'?motorBudget(plan.lookaheadMsByEvent?.[0]??plan.lookaheadMs).read:Infinity;
  const guard=human&&plan.avoid!==false?makeMineGuard(pc,read,info):null;
  guard?.prepare(tracks);
  allocateFlights(a.rows,airs,tracks,jobs,info,preview);
  if(info.phrases?.legs)for(const j of jobs){
    if(!j.stroke?.leg||j.step)continue;
    const h=j.h,high=tracks[h==='R'?'L':'R'],lead=tracks[h],a=j.stroke.leg.sky;
    let t=j;while(t.follow)t=t.follow;
    high.returnArc??=new Float32Array(n);
    for(let b=j.k;b<=t.stop;b++){
      // Airborne forearm makes a full return above the moving hand.
      // The normal descent, speed limits and IR geometry still apply.
      high.returnArc[b]=Math.max(high.returnArc[b],4.42+.66*Math.sin((b-j.k)*.23));
      high.reserved[b]=2;high.holdArm[b]=1;
      if(lead.holdArm[b]&&a.h===h){lead.holdArm[b]=0;lead.reserved[b]=0}
    }
  }
  shareGrips(tracks,info);
  if(human)relayBands(tracks,jobs,info);
  if(info.ribbonCross)crossRibbons(tracks,jobs,airs,info);
  if(info.ribbonCross&&plan.fanCross!==false)fanCross(tracks,jobs,airs,info);
  settleFlights(airs,tracks,preview,info);
  if(human)fitForms(tracks,info);
  if(human)corridors(tracks,jobs,info,preview);
  channel(tracks,preview,info);
  if(info.guidedRails)placeRibbons(tracks);
  for(const tr of [tracks.L,tracks.R]){
    bindDigits(tr,info,preview);
    couplePalms(tr);
  }
  separateHeads(tracks,jobs,info);
  openSwipeSpace(tracks,jobs,info);
  for(const tr of [tracks.L,tracks.R])airTrajectory(tr,airs,info,preview,airPlans);
  // Reserve a few frames within the existing motor horizon. Do not
  // extend its reach for either the arm swing or the fingertip approach.
  const radius=Math.min(5,Math.max(0,ahead-3));
  if(plan.guideAir!==false)guideFlights(tracks,airs,spanAt,info,preview-radius);
  if(info.guidedRails)placeRibbons(tracks,true);
  // Only the unconstrained landing interval can be read early. Keep the
  // arch, two boundary frames and the fingertip lead inside the same budget.
  const lead=info.followFlow?Math.min(12,Math.max(0,preview-13-(ahead-radius))):0;
  if(human)fitWrists(tracks,radius,info,lead);
  else palmTransfer(tracks,radius,info);
  if(human)carryMotion(tracks,preview,info);
  if(human&&plan.guideAir!==false)finishDirections(tracks,airs,info,preview-radius);
  if(human)crossingLift(tracks,Math.max(0,ahead-radius),info);
  performDuet(duet,tracks,a,preview);
  guard?.finish(tracks);
  for(const tr of [tracks.L,tracks.R])shapeFingers(tr,ahead-radius);
  capMotion(tracks,Math.min(4,Math.max(0,preview-9)),info);
  if(typeof plan.inspectGeometry==='function')plan.inspectGeometry({tracks,airs,jobs,info,pressureBook:a.pressureBook});
  const {evalPoseAt,evalWristsAt}=contactReader(tracks);
  const noteFingerList=pc.notes.map(n=>map[n.id]??={noteId:n.id,role:'VISUAL_ONLY',hand:null,fingers:[],strikes:[],shortBadge:'',badgeText:''});
  return {mode:plan.mode,lookaheadMs:plan.lookaheadMs,modelVersion:plan.modelVersion,
    noteFingerList,noteFingerMap:map,issues:[],airPlans,layerSweeps:[],f44:info,evalPoseAt,evalWristsAt,
    beforeSmooth:evalPoseAt};
}


function shareDuty19(a,d,preview){
  if(!d)return;

  const stat=a.info.duty19={
    early:0,forced:0,protected:0,
    support:0,occupied:0,far:0,
    saturated:0
  };

  const state=h=>({
    hits:[],seen:new Set(),
    x:h==='L'?4.6:11.4,
    end:-1,held:-1,air:-1
  });

  const S={L:state('L'),R:state('R')};
  const incoming=new WeakSet();
  let ai=0;

  function prune(s,k){
    while(s.hits.length&&s.hits[0]<=k-240)
      s.hits.shift();
  }

  function count(s,j,k){
    const key=j.duet?.unit??
      j.sweep??j.stroke??j.run??j;

    if(s.seen.has(key))return;
    s.seen.add(key);

    if(s.hits.at(-1)!==k)s.hits.push(k);
  }

  function plain(j,r){
    return r.g.length===1 &&
      j.n.kind==='tap' &&
      j.role==='TAP' &&
      !j.n.isEx &&
      j.n.r+1-j.n.l<6 &&
      !j.duet &&
      !j.stroke&&!j.sweep&&!j.run &&
      !j.rail&&!j.follow&&!incoming.has(j) &&
      !j.coast&&!j.brick&&!j.catch &&
      !j.fork&&!j.flow&&!j.redPartner &&
      !j.gateEnd&&!j.arrivalFrom &&
      !j.runIn&&!j.runOut&&!j.releaseAt &&
      !j.swoop&&!j.blade&&!j.foldHold &&
      !j.entry.gestureId &&
      !j.entry.gestures?.length;
  }

  // 以巡航速度、静止起步和结束估算横向行程。
  function capacity(n){
    let cm=0;
    for(let i=1;i<=n;i++)
      cm+=Math.min(218,87*i,87*(n+1-i))/HZ;
    return cm;
  }

  function move(j,h){
    const id=h+'3';
    j.h=j.owner=j.fixed=h;
    j.duty19=true;
    Object.assign(j.entry,{
      hand:h,primaryFinger:id,
      fingers:[id],strikes:[id],
      assistFinger:null,
      badgeText:id,shortBadge:id
    });
  }

  for(const r of d.rows){
    const k=frame(r.t);

    while(ai<a.airs.length&&a.airs[ai].t<=r.t+.01){
      const q=a.airs[ai++],s=S[q.h];
      const on=frame(q.t);
      const down=q.n.airDir?.startsWith('down');

      s.air=Math.max(s.air,q.sustain
        ?frame(q.n.endMs)+10
        :on+(down?3:q.spring?29:25));

      count(s,q,on);
    }

    for(const h of SIDES)prune(S[h],k);

    const j=r.g[0];
    const h=j.h,y=h==='L'?'R':'L';
    const src=S[h],dst=S[y];

    const hard=src.hits.length>=15 && src.hits.length>dst.hits.length*1.6;
    const streak=src.hits.length>=6&&k-src.hits.at(-6)<76&&dst.end<k-57;
    const early=src.hits.length>=12 &&
                dst.hits.length<=4;

    if(hard||early||streak){
      if(!plain(j,r)){
        stat.protected++;
      }else if(dst.hits.length>=16){
        stat.saturated++;
      }else if(r.rails.length){
        stat.support++;
      }else{
        let busy=r.air ||
          src.air>=k || dst.air>=k ||
          dst.held>=k || dst.end>=k-1 ||
          r.before<48 ||
          (j.read>=48&&r.after<48);

        const cut=r.t+j.read;
        const horizon=msec(k+24);

        if(cut<horizon)busy=true;

        for(let b=ai;b<a.airs.length;b++){
          const q=a.airs[b];
          if(q.t>Math.min(cut,horizon))break;
          busy=true;
          break;
        }

        const free=Math.max(0,
          Math.min(preview,k-dst.end-1)-3
        );

        const wx=clamp(j.x+sign(y)*.37,.68,15.32);
        const travel=Math.abs(wx-dst.x)*IR.pitch;
        let safe=free>=3&&travel<=capacity(free);

        // 接收后仍要给下一行留出回程。
        // 只读取可见谱面几何，不读取未来最终手别。
        for(let b=r.index+1;b<d.rows.length;b++){
          const q=d.rows[b];
          if(q.t>Math.min(cut,horizon))break;

          const gap=frame(q.t)-k-3;
          const nearest=Math.min(...q.g.map(v=>
            Math.abs(v.x-wx)*IR.pitch
          ));

          if(gap<2||nearest>capacity(gap))
            safe=false;
          break;
        }

        if(busy)stat.occupied++;
        else if(!safe)stat.far++;
        else{
          move(j,y);
          if(hard)stat.forced++;
          else stat.early++;
        }
      }
    }

    for(const q of r.g){
      if(q.follow)incoming.add(q.follow);

      jobWindow(q);
      const s=S[q.h];

      const stop=life(q.n)
        ?Math.max(q.stop,frame(q.n.endMs))
        :q.stop;

      if(life(q.n))s.held=Math.max(s.held,stop);

      count(s,q,k);

      if(stop>=s.end){
        s.end=stop;
        s.x=clamp(q.x+sign(q.h)*.37,.68,15.32);
      }
    }
  }
}

// Bind the exact same continuous FK sampler to solved tracks on either side
// of the editor worker. The player never needs to re-run the motion planner.
export function contactReader(tracks){
  const n=tracks.L.x.length;
  const body=new Float64Array(n);
  body[0]=8;
  for(let k=1;k<n;k++)body[k]=body[k-1]+clamp(.015*(clamp((tracks.L.x[k]+tracks.R.x[k])*.5,5.8,10.2)-body[k-1]),-.045,.045);
  function evalPoseAt(t) {
    const at=clamp(t*.12,0,n-1),k=Math.floor(at),q=Math.min(k+1,n-1),u=Math.max(0,at-k);
    const xBody=mix(body[k],body[q],u);
    const L=evaluateHand(tracks.L,t,k,q,u,xBody),R=evaluateHand(tracks.R,t,k,q,u,xBody);
    const wristCrossed=L.wrist.x>R.wrist.x;
    if(wristCrossed){
      L.isCross=R.isCross=true;
      L.explicitCross=!!(tracks.L.guide?.[k]||tracks.L.ribbon?.[k]);
      R.explicitCross=!!(tracks.R.guide?.[k]||tracks.R.ribbon?.[k]);
    }
    return {ms:t,xBody,L,R,wristCrossed,irMask:L.irMask|R.irMask};
  }
  function evalWristsAt(t){
    const at=clamp(t*.12,0,n-1),k=Math.floor(at),q=Math.min(k+1,n-1),u=Math.max(0,at-k);
    const get=a=>u===0?a[k]:mix(a[k],a[q],u);
    const read=tr=>({wrist:{x:get(tr.x),z:get(tr.z)+.30+.06,deckV:(3.12+1.98)/3+get(tr.rock)}});
    const L=read(tracks.L),R=read(tracks.R);
    return {L,R,xBody:mix(body[k],body[q],u),wristCrossed:L.wrist.x>R.wrist.x};
  }
  return {tracks,evalPoseAt,evalWristsAt};
}
