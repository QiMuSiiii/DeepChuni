import {IR,HZ,dt,onDeck,sampleHand} from '../../air-physics/air-sensor-refined.mjs';
import {limits} from '../../runtime/v2/motion-limits.mjs';

// Geometry is [left,right) in lane units. A fractional SLIDE span can cover
// part of a cell. Clamp before shifting so off-deck mines never wrap to bit 0.
export function spanMask(left,right){
  const lo=Math.max(0,Math.floor(left)),hi=Math.min(16,Math.ceil(right));
  if(lo>=hi||left>=right)return 0;
  return ((0xffffffff>>>((16-hi)*2))&(0xffffffff<<(lo*2)))>>>0;
}

function pads(hand){
  let mask=0,min=Infinity,max=-Infinity,count=0;
  for(const f of hand?.fingers??[]){
    if(!onDeck(f))continue;
    const {x,deckV,y}=f.tip;
    const lane=Math.min(15,Math.max(0,Math.floor(x)));
    mask|=1<<(lane*2+Number((deckV??y/3)>=.5));
    min=Math.min(min,x);max=Math.max(max,x);count++;
  }
  // A flattened palm covers both rows. Solver poses may only expose the
  // outer on-deck digits of the palm instead of an explicit contact span.
  const palm=hand?.palmSpan??(hand?.control==='palm'&&count>=3?[min-.3,max+.3]:null);
  if(palm){
    // Only fill the assigned row for a grip explicitly separated in depth.
    // Retain actual finger bits on either row, even if a digit strays.
    const rows=hand.splitRow===-1?0x55555555:hand.splitRow===1?0xaaaaaaaa:0xffffffff;
    mask|=spanMask(...palm)&rows;
  }
  return mask>>>0;
}

function beams(hand){
  if(!hand)return 0;
  // A measured zero is meaningful even when the palm is above the first ray.
  if(hand.irMask!=null)return hand.irMask&63;
  if(Number.isFinite(hand.palm?.z)&&Number.isFinite(hand.palm.deckV??hand.palm.y))
    return sampleHand(hand).irMask;
  // Height-only poses lack the geometry for a capsule/ray intersection.
  const z=hand.palmHeightCm??hand.palm?.z*IR.zScale;
  const i=IR.beams.findLastIndex(ray=>z>=ray.z);
  return i<0?0:1<<i;
}

function readHand(hand){
  return {padMask:pads(hand),irMask:beams(hand),x:hand?.wrist?.x,
    z:hand?.palmHeightCm??hand?.palm?.z*IR.zScale,tracked:!!(hand?.wrist&&hand.palm)};
}
export function readSensors(pose){
  const L=readHand(pose.L),R=readHand(pose.R);
  const irMask=pose.L?.irMask==null&&pose.R?.irMask==null&&pose.irMask!=null
    ?pose.irMask&63:L.irMask|R.irMask;
  return {L,R,padMask:(L.padMask|R.padMask)>>>0,irMask};
}

// Duplicate each occupied lane into both bits for lateral comparisons.
// Changing rows alone is a new press, but never a lateral slide.
export function lanes(mask){
  const low=(mask|(mask>>>1))&0x55555555;
  return (low|(low<<1))>>>0;
}
export const adjacent=mask=>((mask<<2)|(mask>>>2))>>>0;

function centroid(mask){
  let count=0,total=0;
  for(let i=0;i<6;i++)if(mask&(1<<i)){count++;total+=i}
  return total/count;
}

export function sensorFrame(previous,current){
  const {padMask,irMask}=current;
  const pressedMask=(padMask&~(previous?.padMask??0))>>>0;
  // There is no evidence of an IR crossing before the initial sample.
  const prevIr=previous?.irMask??irMask;
  const beamDir=prevIr&&irMask&&prevIr!==irMask?Math.sign(centroid(irMask)-centroid(prevIr)):0;
  const enterMask=irMask&~prevIr,leaveMask=prevIr&~irMask;
  // Reject an impossible vertical teleport only if it is the sole evidence
  // for a shared edge. Mask-only captures have no kinematics to check.
  // Neither horizontal speed nor the chart's assignments enter this test.
  let valid=false,invalid=false;
  if(enterMask||leaveMask)for(const h of ['L','R']){
    const a=previous[h],b=current[h];
    if(!((enterMask&b.irMask)|(leaveMask&a.irMask)))continue;
    const dz=(b.z-a.z)*HZ;
    if(a.tracked&&b.tracked&&(dz>2*IR.up||-dz>2*IR.down))invalid=true;
    else valid=true;
  }
  return {...current,pressedMask,enterMask,leaveMask,beamDir,irActive:irMask!==0,irWarp:invalid&&!valid};
}

// A pose that teleports onto a key isn't a physically possible strike.
// Evaluate only contributors to that press, never the annotation's owner.
export function warped(a,b){
  const dx=Math.abs(a.x-b.x)*IR.pitch*HZ,dz=(b.z-a.z)*HZ;
  return dx>2*limits.x||Math.hypot(dx,dz)>2*limits.arm||dz>2*IR.up||-dz>2*IR.down;
}

// Keep the unanchored pose cache across edits, but recompute edges on each
// revision. An anchor may change a frame's predecessor without changing it.
const baseSamples=new WeakMap();
export function createSensorStream(synth){
  const maxFrame=(synth.count??Infinity)-1,cache=new Map();
  let base=baseSamples.get(synth);
  if(!base&&synth.sample&&synth.anchorRevision!=null&&maxFrame<=45000){
    base=new Array(maxFrame+1);
    baseSamples.set(synth,base);
  }
  function read(k){
    const cached=cache.get(k);
    if(cached)return cached;
    const ms=k*dt;
    let a=base?.[k];
    if(!a||synth.sample('L',ms,k).anchored||synth.sample('R',ms,k).anchored){
      const p=synth.evalPoseAt(ms);
      a=readSensors(p);
      if(base&&!p.L?.anchored&&!p.R?.anchored)base[k]=a;
    }
    cache.set(k,a);
    if(cache.size>512)cache.delete(cache.keys().next().value);
    return a;
  }
  function frame(k){
    const curr=read(k);
    if(curr.pressedMask!=null)return curr;
    const f=sensorFrame(k>0?read(k-1):null,curr);
    cache.set(k,f);
    return f;
  }
  return {frame,maxFrame};
}
