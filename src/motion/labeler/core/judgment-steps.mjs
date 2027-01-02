// Use the same time as the score counter, including late AIR and MISS events.
// Chords that resolve on one frame share a single stop and selection.
export function judgmentSteps(events){
  const byTime=new Map();
  for(const row of events){
    const ms=row.resolvedMs??row.ms;
    if(!Number.isFinite(ms)||ms<0)continue;
    if(!byTime.has(ms))byTime.set(ms,new Set());
    if(row.noteId!=null)byTime.get(ms).add(row.noteId);
  }
  return Array.from(byTime,([ms,ids])=>({ms,noteIds:[...ids]})).sort((a,b)=>a.ms-b.ms);
}
export function neighbors(steps,now){
  let lo=0,hi=steps.length;
  while(lo<hi){
    const mid=(lo+hi)>>>1;
    if(steps[mid].ms<=now+1e-6)lo=mid+1;else hi=mid;
  }
  const at=lo>0&&Math.abs(steps[lo-1].ms-now)<=1e-6;
  return {prev:steps[lo-(at?2:1)],next:steps[lo],index:lo};
}
