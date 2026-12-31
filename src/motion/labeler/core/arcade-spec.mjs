import {comboStepForBpm} from '../../web/lexer.mjs';

// The lexer emits a scored endpoint for ACTION, not an additional combo.
// A curved AIR-SLIDE knot can coincide with a normal sustain tick.
export function isAirAction(j,p){
  if(j.kind==='airaction'||j.role==='action')return true;
  if(j.role!=='tick')return false;
  if(j.kind==='airhold')return p.endTick!=null&&j.tick===p.endTick;
  return j.kind==='airslide'&&p.nodes?.some(u=>u.tick===j.tick&&(u.joinType??u.join)==='sharp');
}

// Milliseconds relative to the *chart* time, negative = FAST, positive = LATE.
// Each row nests inclusive JC, JUSTICE and ATTACK intervals in that order.
// The first containing interval wins. Missing intervals are impossible grades.
const interval=(lo,hi)=>Object.freeze([lo,hi]);
const symmetric=radius=>interval(-radius,radius);
const row=(...ranges)=>Object.freeze(ranges);

export const windows=Object.freeze({
  tap:row(symmetric(33.333),symmetric(66.667),symmetric(83.333)),
  tapEasy:row(symmetric(33.333),symmetric(66.667),symmetric(100)),
  ex:row(symmetric(83.333)),
  exEasy:row(symmetric(100)),
  flickTap:row(symmetric(33.333),symmetric(83.333)),
  flickSlide:row(symmetric(83.333),symmetric(166.67)),
  // Last contact relative to each surviving HOLD/SLIDE tick: JC [-50,0],
  // J [-100,-50), A [-150,-100), MISS below -150 ms or no contact.
  groundBody:row(interval(-50,0),interval(-100,0),interval(-150,0)),
  airUp:row(interval(0,200),interval(-83.333,283.333),interval(-166.667,366.667)),
  airUpTap:row(interval(0,150),interval(-83.333,233.333),interval(-166.667,316.667)),
  airDown:row(interval(-100,150),interval(-183.333,233.333),interval(-266.667,316.667)),
  airDownTap:row(interval(-100,100),interval(-183.333,183.333),interval(-266.667,266.667)),
  airBody:row(interval(-200,0),interval(-400,0),interval(-600,0)),
  action:row(symmetric(100),symmetric(183.333),symmetric(266.667)),
  crush:row(symmetric(266.667))
});

export const heavenMs=16.667;
// The supplied table does not specify a DAMAGE radius. Retain the labeler's
// five samples either side of the target at 120 Hz.
export const mineRadiusMs=5*1000/120;

// Only a direct AIR / AIR-HOLD / AIR-SLIDE child replaces the ground tail.
// Prefer chart ticks to timestamps. A shared lane or IR edge is not a link.
export function attachedToGroundTail(a,p){
  if(!p||a.parentId==null||a.parentId!==p.id||!['hold','slide'].includes(p.kind)||
     !['air','airhold','airslide'].includes(a.kind))return false;
  return a.tick!=null&&p.endTick!=null?a.tick===p.endTick:a.ms==null||a.ms===p.endMs;
}

function tailCutoff(pc,p){
  // As in compileChart, sample just inside the last segment, even when a
  // BPM change falls exactly on the tail. JSON imports can lack bpmAt().
  const relay=p.nodes?.findLast((n,i,nodes)=>i<nodes.length-1&&(n.joinType??n.join)==='sharp');
  const start=relay?.tick??p.tick??p.startTick??p.endTick-1;
  const tick=p.endTick>start?p.endTick-1:start;
  const bpms=pc.bpms??pc.timeline?.bpmEvents;
  const bpm=pc.comboBpmOverride>0?Number(pc.comboBpmOverride):
    pc.bpmAt?.(tick)??pc.timeline?.bpmAt?.(tick)??bpms?.findLast(b=>b.tick<=tick)?.bpm??pc.bpm;
  return p.endTick-comboStepForBpm(bpm);
}

// compileChart accepts a fixed comboBpmOverride but does not expose it in
// ParsedChart. If its complete output conflicts with the playback BPM,
// keep a finer grid only when it reproduces every compiled body ordinal.
function matchesFixedGrid(p,rows,endSt){
  if(rows.length!==p.comboCount-1||rows.at(-1).tick>=p.endTick)return false;
  const knots=p.nodes?.slice(1,-1).filter(n=>(n.joinType??n.join)==='sharp').map(n=>n.tick)??[];
  knots.push(p.endTick);
  // The lexer's finer steps halve at each BPM octave. Sharp knots reset
  // the grid. The first point after the supplied rows must be omitted.
  for(let step=Math.floor(endSt/2);step>0;step=Math.floor(step/2)){
    if(rows.at(-1).tick>p.endTick-step)continue;
    let k=0,t=p.tick;
    function next(){
      t=Math.min(t+step,knots[k]);
      if(t===knots[k])k++;
      return t;
    }
    if(rows.every((j,i)=>j.ordinal===i+1&&j.tick===next())&&next()>p.endTick-step)return true;
  }
  return false;
}

// The lexer already omits (endTick - endSt, endTick] across the entire
// ribbon, including sharp relays. Apply the same rule to unfiltered imports
// before scoring. A ribbon no longer than one step keeps just its TAP head
// and the separate AIR. No surviving tick receives a release bonus.
export function arcadeJudgments(pc,notes=new Map(pc.notes.map(p=>[p.id,p]))){
  const cutoffs=new Map();
  for(const a of pc.notes){
    if(a.parentId==null)continue;
    const p=notes.get(a.parentId);
    if(attachedToGroundTail(a,p)&&p.endTick!=null)cutoffs.set(p.id,tailCutoff(pc,p));
  }
  if(!cutoffs.size)return pc.judgments;
  const omitted=new Set();
  for(const j of pc.judgments){
    if(j.role!=='tick'||!cutoffs.has(j.noteId))continue;
    const p=notes.get(j.noteId),cutoff=cutoffs.get(j.noteId);
    if(j.kind!==p.kind)continue;
    const inTail=j.tick!=null
      ?j.tick>cutoff&&j.tick<=p.endTick
      :j.ms>pc.tickToMs?.(cutoff)&&j.ms<=p.endMs;
    if(inTail)omitted.add(j);
  }
  if(!omitted.size)return pc.judgments;
  if(pc.objects?.groundNotes&&pc.combo?.total===pc.totalCombo&&pc.totalCombo===pc.judgments.length&&!(pc.comboBpmOverride>0)){
    const bodies=new Map();
    for(const j of omitted)bodies.set(j.noteId,[]);
    for(const j of pc.judgments)if(j.role==='tick')bodies.get(j.noteId)?.push(j);
    for(const [id,rows] of bodies){
      const p=notes.get(id);
      if(matchesFixedGrid(p,rows,p.endTick-cutoffs.get(id)))for(const j of rows)omitted.delete(j);
    }
  }
  return omitted.size?pc.judgments.filter(j=>!omitted.has(j)):pc.judgments;
}

export function tierFor(ranges,offsetMs){
  for(let i=0;i<ranges.length;i++){
    const [early,late]=ranges[i];
    if(offsetMs>=early&&offsetMs<=late)return i;
  }
  return 3;
}

export function easyDifficulty(diff){
  return /^(0|1|bas|basic|adv|advanced)$/i.test(String(diff));
}

export function tapWindow(ex,easy){
  if(ex)return easy?windows.exEasy:windows.ex;
  return easy?windows.tapEasy:windows.tap;
}

export function timingTier(offsetMs,ex=false,easy=false){
  return tierFor(tapWindow(ex,easy),offsetMs);
}
