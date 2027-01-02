// A CRUSH line may be drawn for seconds after its last scored particle.
// Keep every real event and its original input index. Only the physical
// arm reservation is shortened. Never alter the chart or neural features.
export function motionNotes(pc,notes){
 const last=new Map();
 let trimmed=0;
 if(notes.some(n=>n.kind==='crush')){
   for(const v of pc.judgments??[])if(v.kind==='crush'&&v.role==='particle')
     last.set(v.noteId,Math.max(v.ms,last.get(v.noteId)??-Infinity));
 }
 const list=notes.map(n=>{
   if(n.kind!=='crush'||!(n.endMs>n.ms))return n;
   const t=last.get(n.id)??(n.comboCount===1||n.every>0&&n.endTick-n.tick<n.every?n.ms:null);
   if(!Number.isFinite(t)||t<n.ms||t>=n.endMs-.01)return n;
   trimmed++;
   return {...n,endMs:t,endTick:n.every&&n.comboCount?n.tick+(n.comboCount-1)*n.every:n.endTick,
     nodes:n.nodes?.filter(p=>p.ms<=t+.001)};
 });
 return {list,trimmed};
}
