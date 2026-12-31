import {dt} from '../../air-physics/air-sensor-refined.mjs';
import {arcadeJudgments,attachedToGroundTail,windows} from './arcade-spec.mjs';
import {airborne,sides} from './schema.mjs';

// Older labels used the AIR action itself for a downward swing.
export function tailMotion(n){
  const a=n.airAction;
  if(a?.tailMotion==='hold')return 'hold';
  return a?.motion==='lower'||a?.tailMotion==='lower'?'lower':'auto';
}
// A gesture or quick edit may change the pose, but must not reverse
// the direction of an attached arrow. A held AIR has a separate tail.
export const headDown=n=>n?.kind==='air'&&n.airDir&&n.parentId!=null?
  n.airDir.startsWith('down'):n?.kind!=='airhold'&&n?.airAction?.motion==='lower';

// A DOWN on a ground tail normally starts its round trip before the arrow.
// Reserve the head strike and one JC contact for the last surviving tick
// on the releasing hand. The other hand can already be in flight.
export function groundTailFlights(pc,labels){
  const notes=new Map(pc.notes.map(p=>[p.id,p])),release=new Map();
  let throughMs=0;
  for(const a of pc.notes){
    const p=notes.get(a.parentId);
    if(!attachedToGroundTail(a,p))continue;
    if(a.kind==='air'||a.kind==='airhold'){
      const head=Math.round(p.ms/dt);
      release.set(p.id,{earliest:head,last:head});
    }
    // Keep the sensor stream open for a final wave or ACTION, without
    // moving the chart's end or any judgment.
    const window=a.airDir?.startsWith('down')?windows.airDown:windows.airUp;
    throughMs=Math.max(throughMs,a.ms+window.at(-1)[1]);
    if(a.kind!=='air')throughMs=Math.max(throughMs,a.endMs+windows.action.at(-1)[1]);
  }
  const handPlan=()=>({earliest:new Map(),lastContact:new Map(),restrikes:new Set(),headOnly:new Set()});
  const tails={L:handPlan(),R:handPlan()};
  if(release.size){
    for(const j of arcadeJudgments(pc,notes)){
      if(j.role!=='tick'||!release.has(j.noteId))continue;
      const grip=release.get(j.noteId);
      grip.hasTick=true;
      grip.earliest=Math.max(grip.earliest,Math.ceil((j.ms+windows.groundBody[0][0])/dt-1e-9));
      grip.last=Math.max(grip.last,Math.floor(j.ms/dt+1e-9));
    }
    // A simultaneous strike needs a fresh pad edge, even on the same
    // strip. Match exact chart times and the hands actually at the cut.
    const strikes={L:new Set(),R:new Set()},parents=new Map();
    for(const n of labels){
      if(release.has(n.noteId))parents.set(n.noteId,n);
      if(['tap','extap','flick'].includes(n.kind))for(const h of sides(n.hand))strikes[h].add(n.ms);
    }
    for(const a of labels){
      const p=parents.get(a.parentId);
      if(!p||p.slideRelays?.at(-1)?.ignoreMotion||a.slideRelays?.[0]?.ignoreMotion||a.ms!==p.endMs||!['air','airhold'].includes(a.kind))continue;
      const grip=release.get(p.noteId);
      for(const h of sides(p.slideRelays?.at(-1)?.hand??p.hand)){
        const plan=tails[h];
        // Only the other hand takes this AIR. There is no scored ground
        // contact at the short connector's destination.
        if(p.kind==='slide'&&p.endMs-p.ms<dt&&!grip.hasTick&&
           !sides(a.slideRelays[0]?.hand??a.hand).includes(h))plan.headOnly.add(p.noteId);
        // A strike still needs a fresh edge when the opposite hand takes
        // the AIR. Release only the unscored part of the outgoing grip.
        if(strikes[h].has(a.ms)){
          plan.restrikes.add(a.ms);
          plan.lastContact.set(p.noteId,grip.last);
          plan.earliest.set(p.noteId,headDown(a)?grip.earliest:Math.round(a.ms/dt));
        }else if(sides(a.slideRelays[0]?.hand??a.hand).includes(h))plan.earliest.set(p.noteId,grip.earliest);
      }
    }
  }
  return {tails,throughMs};
}

// Chart order lets the overlay, pose planner and replay resolve the same
// landing without rescanning the chart for every visible tail.
export function airTailPlan(n,notes){
  const motion=tailMotion(n),hands=[],ground=[];
  if(n.kind!=='airhold'||n.ignoreAirMotion||n.slideRelays?.at(-1)?.ignoreMotion||motion==='hold')return {hands,ground};
  const owners=sides(n.slideRelays?.at(-1)?.hand??n.hand);
  if(motion==='lower')hands.push(...owners);
  let lo=0,hi=notes.length;
  while(lo<hi){
    const i=(lo+hi)>>>1;
    if(notes[i].ms<n.endMs-20)lo=i+1;else hi=i;
  }
  for(let i=lo;i<notes.length&&notes[i].ms<=n.endMs+20;i++){
    const o=notes[i],pad=['tap','hold','slide','flick'].includes(o.kind);
    if(o.ignoreAirMotion||o.ignoreHoldBody||o.slideRelays?.[0]?.ignoreMotion)continue;
    if(!pad&&!(airborne(o)&&headDown(o)&&Math.round(o.ms/dt)===Math.round(n.endMs/dt)))continue;
    const shared=owners.filter(h=>sides(o.hand).includes(h));
    if(pad&&shared.length)ground.push(o);
    for(const h of shared)if(!hands.includes(h))hands.push(h);
  }
  return {hands,ground};
}
