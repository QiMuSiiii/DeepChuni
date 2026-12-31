// Simultaneous wide neighbours can be struck by one palm. Select this
// only for a sequence of alternating *pairs*. The decision at the chord
// never depends on a later hand choice or on hidden SLIDE continuations.
const mid=n=>(n.l+n.r+1)*.5;
const mean=c=>(c.l+c.r)*.5;
function paired(row){
  if(row.length!==2)return;
  const [a,b]=row;
  if(a.n.kind!==b.n.kind||!['slide','hold'].includes(a.n.kind)||a.fixed||b.fixed)return;
  if(a.n.r-a.n.l!==3||b.n.r-b.n.l!==3||Math.abs(mid(b.n)-mid(a.n))!==4)return;
  const x=(mid(a.n)+mid(b.n))*.5;
  if(Math.abs(x-8)<1.9)return;
  return Math.sign(x-8);
}
export function primePalms(jobs) {
  const chords=[];
  for(const j of jobs){
    if(!chords.length||Math.abs(chords.at(-1)[0].t-j.t)>.5)chords.push([]);
    chords.at(-1).push(j);
  }
  for(let i=0;i<chords.length;i++){
    const a=chords[i],s=paired(a);
    if(!s)continue;
    const at=a[0].t;
    const previous=chords[i-1],next=chords[i+1];
    const prev=Math.min(a[0].read,a[1].read)>10&&previous&&at-previous[0].t>=175&&at-previous[0].t<=398&&
      previous.every(j=>j.n.endMs>=at+10)&&paired(previous)===-s;
    const following=next&&next[0].t-at>=175&&next[0].t-at<=Math.min(398,a[0].read-10,a[1].read-10)&&
      a.every(j=>j.n.endMs>=next[0].t+10)&&paired(next)===-s;
    if(!prev&&!following)continue;
    if(a[0].n.kind==='slide'){
      const ok=a.every(j=>{
        const p=j.n.nodes?.[1];
        return p&&p.ms<=at+Math.min(255,j.read)&&p.ms-at>64&&
           (mid(p)-mid(j.n))*s>=1.35&&(mid(p)-mid(j.n))*s<=2.6;
      });
      if(!ok)continue;
    }else if(!following)continue;
    for(const j of a)j.palmLane=s;
  }
}
export function groupedPalms(raw,L,R,k,info){
  if(raw.length!==2&&raw.length!==4||raw.some(c=>!c.j.palmLane||c.open||c.wave||c.hazard))return false;
  const plans=[];
  for(const tr of [L,R]){
    const s=tr.s,cells=raw.filter(c=>c.j.palmLane===s);
    if(!cells.length)continue;
    if(cells.length!==2||tr.reserved[k]||tr.soft[k]||tr.holdArm[k])return false;
    cells.sort((a,b)=>mean(a)-mean(b));
    const [a,b]=cells;
    const x=.5*(mean(a)+mean(b));
    if(Math.abs(mean(b)-mean(a)-4)>.48||s*(x-8)<1.65)return false;
    // Move one rigid cluster, beginning at the head only once. Keep one
    // real contact inside each neighbouring ribbon throughout its travel.
    const dots=[-1.56,-.77,.02,.78,1.56].map(d=>x+s*d);
    if(cells.some(c=>!dots.some(v=>v>c.l+.12&&v<c.r-.12)))return false;
    plans.push({tr,cells,sheet:{mode:'palm',rigid:true,ds:[0,1,2,3,4],dots}});
  }
  L.slots[k]=[];R.slots[k]=[];
  for(const {tr,cells,sheet}of plans){
    for(const c of cells)c.sheet=sheet;
    tr.slots[k]=cells;
  }
  info.palmPairs=(info.palmPairs??0)+1;
  return true;
}

// A rapidly moving decorative branch repeatedly returns to a concurrent
// edge HOLD. Never chase each short excursion with a new wrist stroke.
export function ornamentalEdge(jobs){
  for(let i=0;i<jobs.length;i++){
    const j=jobs[i],n=j.n;
    if(n.kind!=='slide'||!n.nodes||j.read<108||n.r-n.l!==3||
        !(n.l===0||n.r===15)||j.fixed||j.rail||j.sweep)continue;
    const hold=[jobs[i-1],jobs[i+1]].find(v=>v&&Math.abs(v.t-j.t)<1&&v.n.kind==='hold'&&
        v.n.l===n.l&&v.n.r===n.r&&v.n.endMs>j.t+94);
    if(!hold)continue;
    let prior=j.t,out=false,num=0;
    for(const q of n.nodes){
      if(q.ms>j.t+Math.min(152,j.read))break;
      if(q.ms-prior>42)break;
      if(Math.abs(mid(q)-mid(n))<.36){
        if(out)num++;
        out=false;prior=q.ms;
      }else if(Math.abs(mid(q)-mid(n))>1.65)out=true;
    }
    if(num>=3){j.foldHold=hold;j.foldCursor=0}
  }
}
export function followEdge(j,ms){
  if(!j.foldHold||j.foldHold.n.endMs<ms)return;
  const n=j.n,a=n.nodes;
  while(j.foldCursor+1<a.length&&a[j.foldCursor+1].ms<=ms)j.foldCursor++;
  const base=mid(n);
  for(let i=j.foldCursor;i<a.length;i++){
    if(a[i].ms>ms+Math.min(j.read,35))break;
    if(Math.abs(mid(a[i])-base)<.34&&a[i].ms>=ms-14){
      const s=base<8?-1:1;
      return base-s*.46;
    }
  }
}
