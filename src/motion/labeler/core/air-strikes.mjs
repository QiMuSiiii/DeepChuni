import {dt,HZ,IR,ease} from '../../air-physics/air-sensor-refined.mjs';
import {sides,segmentAt,segmentIgnored} from './schema.mjs';
import {isAirAction} from './arcade-spec.mjs';

// One physical gesture per hand and timestamp, even for a fan of ribbons.
// The last relay belongs to the hand that reaches the endpoint. A user's
// explicit dip/ground landing already has its own downward trajectory.
export function airStrikePlan(pc,notes){
  const src=new Map(pc.notes.map(p=>[p.id,p]));
  const labels=new Map(notes.map(n=>[n.noteId,n]));
  const plan={L:new Set(),R:new Set(),owners:new Set(),grips:{L:new Set(),R:new Set()}};
  for(const n of notes)if(['flick','slide','hold'].includes(n.kind)){
    if(segmentIgnored(n,n.slideRelays?.at(-1)))continue;
    for(const h of sides(n.slideRelays?.at(-1)?.hand??n.hand))
      plan.grips[h].add(Math.round((n.endMs??n.ms)/dt));
  }
  for(const j of pc.judgments){
    const p=src.get(j.noteId);
    if(!p||!isAirAction(j,p))continue;
    const n=labels.get(j.kind==='airaction'?p.parentId:j.noteId);
    if(!n||!['airhold','airslide'].includes(n.kind)||n.subPrimitive==='air_dip'||
      ['dip','air_dip'].includes(n.airAction?.motion))continue;
    const seg=segmentAt(n,j.ms);
    if(segmentIgnored(n,seg))continue;
    for(const h of sides(seg?.hand??n.hand))plan[h].add(Math.round(j.ms/dt));
    plan.owners.add(n);
  }
  return plan;
}

export function shapeAirStrikes(t,points){
  if(!points.size)return;
  const {z,air}=t,flags=t.airStrike=new Uint8Array(z.length);
  const original=z.slice(),stepUp=.98*IR.up/HZ,stepDown=.98*IR.down/HZ;
  const clearance=IR.beams[0].z-.5;
  // A takeoff can inherit an offset from a held lane. Keep its wrist inside
  // the IR curtain before the regular arm speed/clearance pass, even when
  // a parallel ribbon supplies the position while another carries the hit.
  for(let k=0;k<z.length;k++)if(air[k]&&original[k]>1){
    t.x[k]=Math.max(0,Math.min(16,t.x[k]));
  }
  for(const frame of points){
    // A terminal release starts descending immediately after the beat.
    // Crest just before it. A continuing hold rebounds through the beat.
    const terminal=!(original[frame+4]>=clearance);
    const top=terminal?frame-4:frame+2;
    const start=Math.max(0,top-7),end=Math.min(z.length-1,terminal?frame:top+7);
    for(let k=Math.max(0,frame-6);k<=Math.min(z.length-1,frame+6);k++)
      if(air[k]&&original[k]>=clearance)flags[k]=1;
    if(!(original[top]>=clearance)||!air[top]||start>=end)continue;
    // A wrist stroke over two IR beam spacings. Superpose by maximum to
    // avoid adding impulses at tight spacing. Do not change X, contacts or
    // horizontal tracking, and never force a manually anchored pose.
    const lift=Math.min(IR.beams[2].z-IR.beams[0].z,IR.beams.at(-1).z-original[top]);
    if(lift<=0)continue;
    for(let k=start+1;k<end;k++){
      if(!air[k]||original[k]<clearance)continue;
      const u=k<=top?(k-start)/(top-start):(end-k)/(end-top);
      z[k]=Math.max(z[k],original[k]+lift*ease(u));
    }
  }
  // Project onto the allowed per-frame rise/fall rates while keeping the
  // pre-existing takeoff, landing and all near-board samples untouched.
  for(let k=1;k<z.length;k++)if(z[k]>original[k])z[k]=Math.max(original[k],Math.min(z[k],z[k-1]+stepUp));
  for(let k=z.length-2;k>=0;k--)if(z[k]>original[k])z[k]=Math.max(original[k],Math.min(z[k],z[k+1]+stepDown));
}
