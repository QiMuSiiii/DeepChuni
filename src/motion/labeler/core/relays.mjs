import {airborne,groundLong,sides,sortFingers,splitRelay} from './schema.mjs';
import {headDown,tailMotion} from './air-tails.mjs';

const radius=60;
const canLand=c=>c.ground||(c.tail?tailMotion(c.note)!=='hold':headDown(c.note));
// Keep chart precision. Prefer a flick to a stacked tap or AIR marker
// when several events describe the same hand at the same instant.
export function relayCandidates(n,notes){
  const list=[];
  function add(note,ms,hand,tail=false){
    if(ms<=n.ms||ms>=n.endMs)return;
    const ground=!airborne(note);
    const rank=note.kind==='flick'?0:ground?1:tail?2:3;
    list.push({note,ms,hand,tail,ground,rank});
  }
  for(const o of notes){
    if(o===n||o.kind==='mine')continue;
    if(!o.slideRelays?.[0]?.ignoreMotion)add(o,o.ms,o.hand);
    if(o.kind==='airhold'&&!o.slideRelays?.at(-1)?.ignoreMotion)add(o,o.endMs,o.slideRelays?.at(-1)?.hand??o.hand,true);
  }
  return list.sort((a,b)=>a.ms-b.ms||a.rank-b.rank);
}
export function nearestRelay(list,ms,lo=-Infinity,hi=Infinity){
  let best,dist=radius;
  for(const c of list){
    const d=Math.abs(ms-c.ms);
    if(c.ms>lo&&c.ms<hi&&(d<dist||!best&&d===dist)){best=c;dist=d}
  }
  return best;
}
export function moveRelay(n,j,ms){
  const a=n.slideRelays;
  if(!Number.isFinite(ms)||!a[j-1]||!a[j]||ms<=a[j-1].startMs||ms>=a[j].endMs||ms===a[j].startMs)return false;
  a[j-1].endMs=a[j].startMs=ms;
  return true;
}
function takeoverIndex(n,list,ms){
  // Don't steal a neighbouring boundary already snapped to another note.
  let best,dist=Infinity;
  for(const [j,s] of n.slideRelays.entries()){
    if(!j||ms<=n.slideRelays[j-1].startMs||ms>=s.endMs)continue;
    const d=Math.abs(ms-s.startMs);
    if(!d)return j;
    if(d>radius||d>=dist||list.some(c=>c.ms===s.startMs))continue;
    best=j;dist=d;
  }
  return best;
}
export function takeoverNotes(n,list){
  if(!groundLong(n))return [];
  const seen=new Set();
  return list.filter(c=>{
    if(c.hand==='BOTH'||!canLand(c)||seen.has(c.ms))return false;
    const j=takeoverIndex(n,list,c.ms);
    const prev=j?n.slideRelays[j-1]:n.slideRelays.find(s=>s.startMs<c.ms&&c.ms<s.endMs);
    if(c.hand===(prev?.hand??n.hand))return false;
    seen.add(c.ms);
    return true;
  });
}
export function takeOver(n,list,c){
  if(!groundLong(n)||!['L','R'].includes(c.hand)||!list.includes(c))return false;
  const j=takeoverIndex(n,list,c.ms);
  if(j)moveRelay(n,j,c.ms);
  else if(!splitRelay(n,c.ms))return false;
  const seg=n.slideRelays.find(s=>s.startMs===c.ms);
  if(seg.hand!==c.hand){
    seg.hand=c.hand;
    seg.fingers=sortFingers(seg.fingers.map(f=>c.hand+f[1]));
  }
  return true;
}

// The saved cut remains editable. Resolve a nearby landing for replay
// only, without crossing either neighbouring handoff.
export function relayContacts(n,notes){
  if(!groundLong(n)||!n.slideRelays?.length)return [];
  // Solver cuts already include the planner's lead time. An untouched
  // prefill has no authored changeover to align to a neighbouring key.
  const base=n.solverBaseline?.slideRelays;
  if(n.source==='solver_prefill'&&!n.verified&&base?.length===n.slideRelays.length&&
    base.every((s,j)=>s.startMs===n.slideRelays[j].startMs&&s.hand===n.slideRelays[j].hand))return [];
  const list=relayCandidates(n,notes);
  return n.slideRelays.map((s,j,a)=>{
    const prev=a[j-1];
    if(!prev||s.ignoreMotion||prev.ignoreMotion||s.hand===prev.hand||s.hand==='BOTH'||prev.hand==='BOTH')return null;
    const nearby=list.filter(c=>Math.abs(c.ms-s.startMs)<=radius&&
      c.ms>(prev.startMs+s.startMs)/2&&c.ms<(s.startMs+s.endMs)/2);
    const landing=nearestRelay(nearby.filter(c=>sides(c.hand).includes(s.hand)&&canLand(c)),s.startMs);
    const ms=landing?.ms??s.startMs;
    const outgoing=nearestRelay(nearby.filter(c=>c.ground&&sides(c.hand).includes(prev.hand)),ms);
    return landing||outgoing?{ms,landing,outgoing,from:prev.hand,to:s.hand}:null;
  });
}
