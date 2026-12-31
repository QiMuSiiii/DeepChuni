// One optional, geometry-only intervention. No metadata, external labels,
// replay results or scoring code are dependencies of the planner.
const axis=n=>(n.l+n.r+1)*.5;
const head=n=>n.kind==='tap'||n.kind==='flick';
const near=(p,q)=>Math.max(q.l-p.r-1,p.l-q.r-1)<=1;
export function railSweepPlan(jobs,enabled,spanAt,info) {
  const groups=[];
  let rails=[];
  for(const j of jobs){
    const n=j.n;
    if(n.r<0||n.l>=16||Math.min(n.r+1,16)<=Math.max(0,n.l))continue;
    rails=rails.filter(q=>q.n.endMs>j.t);
    if(!groups.length||j.t-groups.at(-1).t>2)groups.push({t:j.t,heads:[]});
    if(!head(n)){
      if(n.endMs>j.t)rails.push(j);
      continue;
    }
    const hold=rails.filter(q=>q.t<j.t);
    if(hold.length)groups.at(-1).heads.push({j,n,hold});
  }
  const eligible=new Set(),applied=new Set();
  const intersects=(rail,n,cut)=>{
    const [l,r]=spanAt(rail.n,n.ms,cut);
    return Math.min(n.r+1,r)-Math.max(n.l,l)>.3;
  };
  for(let i=2;i<groups.length;i++){
    const a=groups[i-2],b=groups[i-1],c=groups[i];
    if(Math.min(b.t-a.t,c.t-b.t)<8||Math.max(b.t-a.t,c.t-b.t)>100)continue;
    for(const p of a.heads)for(const q of b.heads){
      if(!near(p.n,q.n))continue;
      const dir=Math.sign(axis(q.n)-axis(p.n));
      if(!dir)continue;
      for(const r of c.heads){
        if(!near(q.n,r.n)||dir*(axis(r.n)-axis(q.n))<=0||r.j.t>p.j.cut)continue;
        const rail=p.hold.find(h=>q.hold.includes(h)&&r.hold.includes(h)&&
          [p.n,q.n,r.n].every(n=>intersects(h,n,p.j.cut)));
        if(!rail)continue;
        const abc=[p.j,q.j,r.j];
        for(const j of abc)eligible.add(j);
        if(!enabled)continue;
        // A turn, a repeated key, a different rail or an ambiguous chord
        // ends the linked movement. Never change an earlier strike on
        // account of a later continuation past its available read horizon.
        if(q.j.rail||p.j.rail){
          const last=q.j.rail;
          if(!last||p.j.rail!==last||last.dir!==dir||last.anchor!==rail||
          last.tail!==q.j||r.j.rail||r.j.t>last.cut)continue;
          q.j.follow=r.j;
          last.tail=r.j;
          r.j.rail=last;applied.add(r.j);
        }else if(!r.j.rail){
          const stroke={dir,anchor:rail,first:p.n.id,tail:r.j,cut:p.j.cut};
          p.j.follow=q.j;q.j.follow=r.j;
          for(const j of abc){applied.add(j);j.rail=stroke}
        }
      }
    }
  }
  const times=a=>Array.from(a,j=>j.t).sort((a,b)=>a-b);
  info.railTimes=times(eligible);info.railHeads=eligible.size;
  info.railApplied=times(applied);info.railSweeps=applied.size;
  for(const j of applied){
    if(j.n.kind!=='tap')continue;
    j.role=j.entry.role='TAP_SLIDE';
    j.entry.gestureId='rail-'+j.rail.anchor.n.id+'-'+j.rail.first;
  }
}
