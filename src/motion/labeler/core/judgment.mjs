import {dt} from '../../air-physics/air-sensor-refined.mjs';
import {spanAt} from '../../runtime/v2/group-planner.mjs';
import {windows,arcadeJudgments,easyDifficulty,heavenMs,mineRadiusMs,tapWindow,tierFor} from './arcade-spec.mjs';
import {adjacent,createSensorStream,lanes,spanMask,warped} from './arcade-sensors.mjs';

export {timingTier} from './arcade-spec.mjs';
export const tiers=['JUSTICE CRITICAL','JUSTICE','ATTACK','MISS'];
const weight=[101,100,50,0],gain=[100,80,10,0];
// HOLD/SLIDE heads count as TAPs, including when the AIR leaves no body.
const gaugeWeight=j=>j.role==='tick'&&isLong(j) ? .5 : 1;

// A replay is immutable for one synth/anchor revision. Keep cumulative rows
// so a backwards seek costs the same as a forward seek and never re-scores.
export function summarize(events){
  const total=events.length,capacity=events.reduce((s,j)=>s+gaugeWeight(j),0);
  const counts=[0,0,0,0],history=[];
  let points=0,combo=0,maxCombo=0,gauge=0;
  function snapshot(progress=0){
    return {score:Math.floor(points*10000/(total||1)),combo,maxCombo,counts:[...counts],
      gauge:Math.min(12000,gauge*120/(capacity||1)),progress};
  }
  const empty=snapshot();
  for(const j of events){
    const i=j.tier;
    counts[i]++;points+=weight[i];gauge+=gain[i]*gaugeWeight(j);
    combo=i===3?0:combo+1;maxCombo=Math.max(combo,maxCombo);
    history.push(snapshot((history.length+1)/total));
  }
  function at(ms){
    let l=0,r=total;
    while(l<r){const m=(l+r)>>>1;if(events[m].ms<=ms)l=m+1;else r=m}
    return history[l-1]??empty;
  }
  return {events,at,final:at(Infinity)};
}

// Use the real time of each sample. Express differences at the table's µs
// precision (e.g. four 120 Hz intervals = 33.333 ms), never snap note times.
const offset=(q,ms)=>Math.round((q*dt-ms)*1000)/1000||0;
const keyMask=j=>spanMask(j.l,j.r+1);
const isTap=n=>n.kind==='tap'||n.kind==='extap';
const isLong=n=>n.kind==='hold'||n.kind==='slide';
const airLong=n=>n.kind==='airhold'||n.kind==='airslide';
const overlaps=(a,b)=>a.l<b.r+1&&b.l<a.r+1;
const miss=sensor=>({sensor,tier:3,hand:null,offsetMs:null,q:null,reason:'no-input'});

function add(map,key,value){
  if(!map.has(key))map.set(key,[]);
  map.get(key).push(value);
}

// Geometry and attachments come from the compiled chart. A hand label can
// change the synth's poses, but it cannot route input to a particular note.
function indexChart(pc){
  const notes=new Map(pc.notes.map(p=>[p.id,p]));
  const taps=new Map();
  for(const p of pc.notes){
    if(isTap(p))add(taps,p.ms,p);
  }
  function exHead(j,p){
    return p.isEx||j.isEx||j.kind==='extap'||(isLong(j)&&taps.get(j.ms)?.some(t=>
      (t.isEx||t.kind==='extap')&&t.l===j.l&&t.r===j.r));
  }
  function waveType(j,p){
    const parent=notes.get(p.parentId);
    const tap=parent?isTap(parent)&&parent.ms===j.ms:taps.get(j.ms)?.some(t=>overlaps(t,j));
    const down=(p.airDir??j.airDir)?.startsWith('down');
    return (down?'airDown':'airUp')+(tap?'Tap':'');
  }
  return {notes,exHead,waveType};
}

// The lexer encodes ACTION as a scored endpoint, not an additional combo.
// A curved AIR-SLIDE knot can coincide with a normal sustain tick.
function isAction(j,p){
  if(j.kind==='airaction'||j.role==='action')return true;
  if(j.role!=='tick')return false;
  if(j.kind==='airhold')return p.endTick!=null&&j.tick===p.endTick;
  return j.kind==='airslide'&&p.nodes?.some(u=>u.tick===j.tick&&(u.joinType??u.join)==='sharp');
}

function source(left,right){
  return left?(right?'BOTH':'L'):right?'R':null;
}

export function createJudgment(pc,synth,doc){
  const {notes,exHead,waveType}=indexChart(pc);
  // Attached AIR replaces ground ticks in (endTick - endSt, endTick] in
  // the lexer. Exclude any such imported rows from combo, score and gauge.
  const judgments=arcadeJudgments(pc,notes);
  const chart=doc?.chart;
  const easy=easyDifficulty(chart?.diff??chart?.diffName??chart?.difficulty??pc.diff??pc.difficulty);
  const {frame,maxFrame}=createSensorStream(synth);
  const first=ms=>Math.max(0,Math.floor(ms/dt));
  const last=ms=>Math.min(maxFrame,Math.ceil(ms/dt));

  // Keep simultaneous heads in the same input group. A later jack must use
  // an edge newer than the previous strike on its lanes, even if the note
  // width, selected hand, or physical row changes.
  const used=new Int32Array(16).fill(-1),group=new Int32Array(16).fill(-1);
  let groupMs;
  function strike(j,ranges){
    if(groupMs!==j.ms){used.set(group);groupMs=j.ms}
    const mask=keyMask(j),[early,late]=ranges.at(-1);
    let hit=miss('slider');
    for(let q=first(j.ms+early);q<=last(j.ms+late);q++){
      const ms=offset(q,j.ms),tier=tierFor(ranges,ms);
      if(tier===3)continue;
      const f=frame(q);
      let fresh=f.pressedMask&mask;
      if(!fresh)continue;
      for(let i=0;i<16;i++)if(used[i]>=q)fresh&=~(3<<(i*2));
      if(!fresh)continue;
      const prev=q?frame(q-1):f;
      const hand=source((f.L.padMask&fresh)&&!warped(prev.L,f.L),(f.R.padMask&fresh)&&!warped(prev.R,f.R));
      if(!hand){hit.reason='warp';continue}
      hit={tier,offsetMs:ms,hand,q,sensor:'slider',pressedMask:fresh>>>0,heaven:Math.abs(ms)<=heavenMs};
      // The initial tap fixes the grade. A later shift cannot retime it.
      break;
    }
    if(hit.q!=null)for(let i=0;i<16;i++)if(mask&(3<<(i*2)))group[i]=Math.max(group[i],hit.q);
    return hit;
  }

  // Follow the cells that registered the tap in both directions. This also
  // admits a sweep into a lane followed by a fresh tap on its other row.
  // A disconnected strike elsewhere, a static chord or just a row change
  // cannot supply lateral motion.
  function slideFrame(j,tap,dir){
    const [early,late]=windows.flickSlide.at(-1);
    let trail=lanes(tap.pressedMask);
    const limit=dir<0?first(j.ms+early):last(j.ms+late);
    for(let q=tap.q;trail&&(dir<0?q>=limit:q<=limit);q+=dir){
      const curr=lanes(frame(q).padMask),prev=q?lanes(frame(q-1).padMask):0;
      const entered=curr&~prev&adjacent(prev);
      if(entered&(dir<0||q===tap.q?trail:adjacent(trail)))return q;
      trail&=dir<0?prev:curr;
    }
    return null;
  }

  function flick(j){
    const tap=strike(j,windows.flickTap);
    if(tap.tier===3)return tap;
    const tapOffsetMs=tap.offsetMs;
    const candidates=[slideFrame(j,tap,1),slideFrame(j,tap,-1)].filter(q=>q!=null);
    const slideQ=candidates.sort((a,b)=>Math.abs(a*dt-j.ms)-Math.abs(b*dt-j.ms))[0];
    const slideOffsetMs=slideQ==null?null:offset(slideQ,j.ms);
    const slideTier=slideQ==null?3:tierFor(windows.flickSlide,slideOffsetMs);
    if(slideTier===3)return {...tap,tapOffsetMs,tier:2,offsetMs:windows.flickSlide.at(-1)[1],
      reason:'late-no-slide',heaven:false};
    // Community-observed early FLICK entry (CHUNITHM wiki, Game System 1,
    // section l90ed1c8). Limit the approximation to a fresh lane entered
    // by a continuous lateral swipe on the same sample. Never rescue a
    // separate early press, a late touch, or a chord with no motion.
    if(tap.tier===1&&tapOffsetMs<0&&slideTier===0&&slideQ===tap.q&&tap.q>0){
      const prior=lanes(frame(tap.q-1).padMask);
      if(lanes(tap.pressedMask)&~prior&adjacent(prior))
        return {...tap,tapOffsetMs,slideOffsetMs,slideQ,tier:0,reason:'early-sweep-entry'};
    }
    return {...tap,tapOffsetMs,slideOffsetMs,slideQ,heaven:tap.heaven&&slideTier===0,
      tier:Math.max(slideTier,tap.tier),offsetMs:slideTier>tap.tier?slideOffsetMs:tapOffsetMs};
  }

  // A curtain event has no lane and no owner. Share the actual result,
  // including the selected frame, across every equal-time/equal-window row.
  const airCache=new Map();
  function impulse(ms,type){
    const key=type+'/'+ms;
    if(airCache.has(key))return airCache.get(key);
    const ranges=windows[type],[early,late]=ranges.at(-1);
    let best=miss('ir');
    for(let q=first(ms+early);q<=last(ms+late);q++){
      const d=offset(q,ms),tier=tierFor(ranges,d);
      if(tier===3||tier>best.tier||tier===best.tier&&Math.abs(d)>=Math.abs(best.offsetMs))continue;
      const f=frame(q);
      if(type==='crush'?!f.irActive:!(f.enterMask||f.leaveMask||f.beamDir))continue;
      if(type!=='crush'&&f.irWarp){
        if(best.q==null)best.reason='warp';
        continue;
      }
      best={tier,q,offsetMs:d,sensor:'ir',hand:null,irMask:f.irMask,enterMask:f.enterMask,leaveMask:f.leaveMask,beamDir:f.beamDir};
    }
    best.variant=type;
    airCache.set(key,best);
    return best;
  }

  // Index successful takeoffs and actions by sustain, including explicit
  // action rows in imported charts. They can shelter nearby body ticks only
  // on that same sustain, and never substitute for the action grade itself.
  const protections=new Map();
  for(const j of judgments){
    const p=notes.get(j.noteId)??j;
    if(isAction(j,p)){
      const a=impulse(j.ms,'action');
      const [early,late]=windows.action[0];
      if(a.tier===0)add(protections,j.kind==='airaction'?p.parentId??j.noteId:j.noteId,
        {from:j.ms+early,to:j.ms+late,reason:'action-grace'});
    }else if(airLong(j)&&j.role==='wave'){
      const wave=impulse(j.ms,waveType(j,p));
      if(wave.tier===0&&wave.offsetMs>0)add(protections,j.noteId,
        {from:j.ms,to:wave.q*dt,reason:'takeoff'});
    }
  }

  function body(j,p){
    const air=airLong(j),ranges=air?windows.airBody:windows.groundBody;
    const end=Math.floor(j.ms/dt+1e-9);
    const start=first(j.ms+ranges.at(-1)[0]);
    let result={...miss(air?'ir':'slider'),dtMs:null,dropMs:(end-start+1)*dt};
    // A tick looks backwards only. A recovered interruption doesn't spoil
    // it, and a future re-press cannot retrospectively repair it.
    for(let q=Math.min(end,maxFrame);q>=start;q--){
      const f=frame(q);
      const mask=air?0:spanMask(...spanAt(p,q*dt));
      if(air?!f.irActive:!(f.padMask&mask))continue;
      const dtMs=offset(q,j.ms);
      result={sensor:air?'ir':'slider',tier:tierFor(ranges,dtMs),q,dtMs,offsetMs:dtMs,
        dropMs:(end-q)*dt,hand:air?null:source(f.L.padMask&mask,f.R.padMask&mask)};
      break;
    }
    if(air&&result.tier){
      const grace=protections.get(j.noteId)?.find(g=>g.from<=j.ms&&j.ms<=g.to);
      if(grace)return {...result,tier:0,reason:grace.reason};
    }
    return result;
  }

  function mine(j){
    const mask=keyMask(j);
    for(let q=first(j.ms-mineRadiusMs);q<=last(j.ms+mineRadiusMs);q++){
      if(Math.abs(q*dt-j.ms)<=mineRadiusMs+1e-7&&(frame(q).padMask&mask))
        return {sensor:'slider',tier:3,q,offsetMs:offset(q,j.ms),reason:'damage'};
    }
    return {sensor:'slider',tier:0,reason:'avoided'};
  }

  return summarize(judgments.map(j=>{
    const p=notes.get(j.noteId)??j;
    let result;
    if(j.kind==='mine'||j.kind==='damage')result=mine(j);
    else if(j.kind==='crush'||j.kind==='aircrush')result=impulse(j.ms,'crush');
    else if(isAction(j,p))result=impulse(j.ms,'action');
    else if(j.role==='tick')result=body(j,p);
    else if(j.kind==='air'||airLong(j))result=impulse(j.ms,waveType(j,p));
    else if(j.kind==='flick')result=flick(j);
    else result=strike(j,tapWindow(exHead(j,p),easy));
    return {...j,...result,judgment:tiers[result.tier]};
  }));
}
