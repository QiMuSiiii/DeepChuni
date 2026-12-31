// Keep genuine re-attack space beside a sustained outer contact.
// A cue can affect only the present frame or later frames; job objects
// are shared across time, so do not write a discovered cue onto a job.
export function visiblePulse(j,jobs,ms,cut){
  const n=j.n,w=n.r+1-n.l;
  if(n.kind!=='hold'||w<3||w>6||n.l<0||n.r>=16||j.sweep||j.fixed||
     j.stroke||j.rail||j.read<90||n.l<8&&n.r>=8)return;
  for(let i=j.cueIndex;i<jobs.length;i++){
    const t=jobs[i],a=t.n;
    if(t.t>Math.min(ms+730,cut,n.endMs<=cut?n.endMs-31:cut))break;
    if(t.t<ms-370||t.t-j.t<140||a.kind!=='tap'||a.l<=n.l||a.r>=n.r||
        a.r-a.l>=3)continue;
    const s=n.r<8?-1:1,x=(a.l+a.r+1)*.5;
    const rim=s<0?n.l+.5:n.r+.5,d=s*(rim-x);
    if(d>=1.45&&d<=2.68)return {s,rim,x};
  }
}

const mid=n=>(n.l+n.r+1)*.5;
export function supportPulse(a,L,R,k,info){
  if(a.length>4)return false;
  const rail=a.find(c=>c.pulse);
  if(!rail||rail.support||rail.flick||a.some(c=>c!==rail&&c.pulse))return false;
  const {s,rim,x}=rail.pulse;
  const tr=s<0?L:R,other=s<0?R:L;
  if(tr.reserved[k]||tr.holdArm[k]||tr.soft[k])return false;
  // Previous bars can still be held across the other half of the board.
  // Keep those on the opposite hand, without exposing a half finished
  // sheet if it has a fresh attack or another unrelated task.
  const held=a.filter(c=>c!==rail&&c.kind==='hold');
  if(held.length>2||a.length>held.length+2||held.length&&(other.soft[k]||
    other.holdArm[k]||other.reserved[k]||held.some(c=>c.on||c.support||c.j.fixed||
      (s>0?c.r>8:c.l<8)||c.r-c.l<2.5||c.j.owner&&c.j.owner!==other.h)))return false;
  if(held.length===2&&Math.abs(held[0].x-held[1].x)>4.5)return false;
  const tap=a.find(c=>c!==rail&&c.kind!=='hold');
  if(tap&&(tap.kind!=='tap'||tap.j.sweep||tap.j.rail||tap.j.stroke||tap.j.fixed||
    tap.j.coast||tap.support||Math.abs(mid(tap.j.n)-x)>.02||
    tap.l>x-.245||tap.r<x+.245))return false;
  const ds=[3,4],dots=[rim-s*.245,rim+s*.245];
  if(tap){ds.unshift(1,2);dots.unshift(x-s*.245,x+s*.245)}
  const sheet={mode:'brace',rigid:true,ds,dots,rim:rail,tap};
  const active=tap?[rail,tap]:[rail];
  for(const c of active)c.sheet=sheet;
  tr.slots[k]=active;other.slots[k]=held.sort((u,v)=>u.x-v.x);
  info.rimFrames=(info.rimFrames??0)+1;
  if(tap?.on)info.rimBeats=(info.rimBeats??0)+1;
  return true;
}

// Staggered symmetric rails start narrow and then flare. Preserve their
// initial coverage as a whole hand while that remains physically possible.
// Never chase a seam that moves faster than an arm, or infer a hidden tail.
export function restingFan(a,L,R,k,info){
  if(a.length!==6||L.reserved[k]||R.reserved[k]||L.soft[k]||R.soft[k]||
     L.holdArm[k]||R.holdArm[k]||a.some(c=>c.kind!=='slide'||c.on||c.support||
       c.j.fixed||c.j.stroke||c.j.rail||c.j.sweep||c.j.coast||k-c.j.k<5))return false;
  const byOrigin=[...a].sort((u,v)=>mid(u.j.n)-mid(v.j.n)||u.x-v.x);
  const left=byOrigin.slice(0,3),right=byOrigin.slice(3).reverse();
  const x=left.map(c=>8-mid(c.j.n)),y=right.map(c=>mid(c.j.n)-8);
  if(x[0]<3.6||x[0]>4.95||x[1]<1.95||x[0]-x[1]<1.44||
      Math.abs(x[2])>.58||Math.abs(y[2])>.58||x.some((p,i)=>Math.abs(p-y[i])>.55)||
      Math.abs(left[2].j.t-right[2].j.t)>1||left[2].j.t-Math.max(left[0].j.t,right[0].j.t)<180)return false;
  const poses=[];
  for(const [tr,cells,q] of [[L,left,x],[R,right,y]]){
    if(cells.some(c=>c.j.n.r-c.j.n.l>1))return false;
    const outer=Math.min(q[0],4.66),inside=Math.max(q[2],.49);
    if(outer-inside>4.17||q[1]-inside>2.35)return false;
    const ds=[0,1,2,3,4],dots=[inside,(inside+q[1])*.5,q[1],(q[1]+outer)*.5,outer].map(v=>8+tr.s*v);
    if(cells.some(c=>!dots.some(p=>p>=c.l-.08&&p<=c.r+.08)))return false;
    poses.push({tr,cells,dots,ds});
  }
  const age=k/.12-left[2].j.t;
  const rock=info.palmRock?.108*Math.min(1,Math.max(0,(age-120)/375))*Math.sin(2*Math.PI*age/880):0;
  for(const {tr,cells,dots,ds}of poses){
    const sheet={mode:info.palmRock?'sustainRub':'spread',dots,ds,rock,rigid:true};
    for(const c of cells)c.sheet=sheet;
    tr.slots[k]=cells;
  }
  info.restFan=(info.restFan??0)+1;
  return true;
}
