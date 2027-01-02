// Geometry cues are evaluated at the contact horizon. No result or hidden
// node is available to the shared-palm and parallel-stroke rules.
const centre=c=>(c.l+c.r)*.5;
const middle=n=>(n.l+n.r+1)*.5;
const clamp=(v,l,r)=>Math.max(l,Math.min(v,r));
const blend=v=>{v=clamp(v,0,1);return v*v*(3-2*v)};

// Save only the cue at the head. Two aligned central ribbons plus a
// chord on their outside, followed by a step through the inside, leave
// one thumb as a common support. Mirror which inside tap is first.
export function primeAnchor(jobs){
  for(let i=0;i<jobs.length;){
    const a=jobs[i];
    let stop=i+1;
    while(stop<jobs.length&&jobs[stop].t-a.t<.5)stop++;
    if(stop-i===2){
      const b=jobs[i+1],v=a.n.nodes?.[1],w=b.n.nodes?.[1];
      const reach=Math.min(390,a.read,b.read);
      if(a.n.kind==='slide'&&b.n.kind==='slide'&&v&&w&&v.ms<=a.t+reach&&w.ms<=a.t+reach&&
         v.ms>=a.t+84&&Math.abs(w.ms-v.ms)<5&&Math.abs(middle(a.n)-middle(b.n))>=3.08&&
         (!jobs[stop]||jobs[stop].t>a.t+reach)){
         const x=middle(v)-middle(a.n),y=middle(w)-middle(b.n);
         if(x*y>0&&Math.abs(x-y)<.62&&Math.abs(x)>1&&Math.max(Math.abs(x),Math.abs(y))<=.024*(v.ms-a.t)){
            a.dualLead=b.dualLead=true;
         }
      }
    }
    if(stop-i===4){
      const row=jobs.slice(i,stop);
      const arms=row.filter(j=>j.n.kind==='slide'&&Math.abs(middle(j.n)-8)<.6&&j.n.r-j.n.l===3);
      const sides=row.filter(j=>j.n.kind==='tap'&&Math.abs(middle(j.n)-8)>4.9&&j.n.r-j.n.l>=2);
      const q=jobs[stop];
      if(arms.length===2&&sides.length===2&&arms[0].n.l===arms[1].n.l&&
         (middle(sides[0].n)-8)*(middle(sides[1].n)-8)<0&&
         q&&q.t-a.t>=84&&q.t-a.t<=Math.min(272,arms[0].read,arms[1].read)&&
         q.n.kind==='tap'&&q.n.r-q.n.l>=2&&Math.abs(Math.abs(middle(q.n)-8)-2)<.7){
         const role={s:middle(q.n)<8?1:-1,last:q.t};
         for(const j of arms)j.thumbRole=role;
      }
    }
    i=stop;
  }
}
function central(slides,other,L,R,k,info) {
  const role=slides[0].j.thumbRole;
  if(!role||role!==slides[1].j.thumbRole||slides.some(c=>c.wave||c.j.fixed||c.j.rail||c.j.stroke))return false;
  const now=k*1000/120,s=role.s,x=8+s*.98;
  if(now-role.last>950||slides.some(c=>c.l>x||c.r<x||Math.abs(centre(c)-8)>.55))return false;
  const arm=s>0?R:L,spare=s>0?L:R;
  const held=[],free=[];
  for(const c of other){
    if(c.kind!=='tap'||c.j.fixed||c.j.stroke||c.j.rail||c.j.sweep||c.r-c.l<2.35)return false;
    const edge=s*(centre(c)-8);
    if(Math.abs(edge)<1.2)return false;
    (edge>0?held:free).push(c);
  }
  if(held.length>1||free.length>1)return false;
  // Two coupled fingertips move together. The thumb stays down under the
  // same palm and never shares the new attack's action identifier.
  const sheet={mode:'glide',rigid:true,ds:[0],dots:[x],anchor:slides[0]};
  const beat=held[0];
  if(beat){
    const outside=s*(centre(beat)-8)>4;
    const a=outside?4.30:2.13;
    const dots=[8+s*a,8+s*(a+.595)];
    if(dots.some(d=>d<beat.l||d>beat.r))return false;
    sheet.ds.push(...(outside?[3,4]:[1,2]));
    sheet.dots.push(...dots);sheet.tap=beat;
  }
  for(const c of [...held,...free])if(c.on)role.last=Math.max(role.last,c.j.t);
  for(const c of slides){c.x=x;c.l=x-.10;c.r=x+.10;c.sheet=sheet}
  if(beat)beat.sheet=sheet;
  if(free.length)free[0].duet=true;
  arm.slots[k]=slides.concat(held).sort((a,b)=>a.x-b.x);
  spare.slots[k]=free;
  info.thumbAnchor=(info.thumbAnchor??0)+1;
  return true;
}

// Recognise a fan by what it has already done: the visible bands converged,
// then spread to three narrow strips on each side. Cover the *set* of
// paths, without switching hands whenever the drawn strips exchange IDs.
function fan(slides,L,R,k,info){
  const now=k*1000/120;
  if(slides.length!==6||slides.some(c=>c.on||c.wave||c.j.fixed||c.j.rail||c.j.stroke||
     Math.abs(c.j.t-slides[0].j.t)>1||c.j.n.r-c.j.n.l!==1))return false;
  const a=slides.slice().sort((v,w)=>middle(v.j.n)-middle(w.j.n));
  const elapsed=now-a[0].j.t;
  if(elapsed<285||elapsed>5200)return false;
  let lo=-Infinity;
  for(let i=0;i<a.length;i++){
    const c=a[i],n=c.j.n;
    if(Math.abs(middle(n)+middle(a[5-i].j.n)-16)>.51)return false;
    if(i!==3&&i&&Math.abs(middle(n)-middle(a[i-1].j.n)-2)>.6)return false;
    if(!c.j.inward){
      for(const p of n.nodes??[]){
        if(p.ms>now)break;
        if(Math.abs(middle(p)-8)<.65){c.j.inward=true;break}
      }
    }
    if(!c.j.inward)return false;
    lo=Math.max(lo,c.open?.age??0);
  }
  if(!(lo>28)||Math.abs(centre(a[0])-1)>1||Math.abs(centre(a[5])-15)>1)return false;
  slides.sort((v,w)=>centre(v)-centre(w));
  const u=blend((lo-155)/1020);
  for(const tr of [L,R]){
    const cells=tr===L?slides.slice(0,3):slides.slice(3);
    const dots=[2.69-.95*u,3.84-.93*u,4.98-.85*u,5.96-.72*u,6.98-.78*u].map(x=>8+tr.s*x);
    const sheet={mode:'sustainRub',rigid:true,ds:[0,1,2,3,4],dots,rock:.11*Math.sin(elapsed*.006)};
    for(const c of cells)c.sheet=sheet;
    tr.slots[k]=cells;
  }
  for(const c of a)c.j.fanFrame=k;
  info.pairFan=(info.pairFan??0)+1;
  return true;
}

// A broadening pair emerging from an observed fan can be caught by one
// open hand. The arm assigned to the simultaneous AIR SLIDEs must lift.
function caught(slides,L,R,k,info){
  if(slides.length!==2||!!L.holdArm[k]===!!R.holdArm[k])return false;
  if(slides.some(c=>!(c.j.fanFrame>=k-8)&&!(c.j.airFan===k-1)))return false;
  const arm=L.holdArm[k]?R:L,high=arm===L?R:L;
  if(arm.reserved[k]||slides.some(c=>c.on||c.wave))return false;
  const s=arm.s;
  const dots=[-1.43,-.21,.64,1.64,2.74].map(d=>8+d*s);
  const sheet={mode:'sustainRub',rigid:true,ds:[0,1,2,3,4],dots,rock:.1*Math.sin(k*.058)};
  slides.sort((a,b)=>centre(a)-centre(b));
  for(let i=0;i<2;i++){
    const c=slides[i];
    c.j.airFan=k;
    c.x=8+s*.68+(i?1.11:-1.11);c.l=c.x-.38;c.r=c.x+.38;c.sheet=sheet;
  }
  arm.slots[k]=slides;high.slots[k]=[];
  info.airFan=(info.airFan??0)+1;
  return true;
}

export function pairedPaths(raw,L,R,k,info){
  if(!info.pairPaths||raw.length<2||raw.length>6||raw.some(c=>c.hazard||c.flick))return false;
  const slides=raw.filter(c=>c.kind==='slide');
  if(slides.length<2)return false;
  if(raw.length===2&&caught(slides,L,R,k,info))return true;
  if(L.reserved[k]||R.reserved[k]||L.soft[k]||R.soft[k]||L.holdArm[k]||R.holdArm[k])return false;
  if(slides.length===2&&slides[0].j.thumbRole&&central(slides,raw.filter(c=>c.kind!=='slide'),L,R,k,info))return true;
  if(slides.length===6&&fan(slides,L,R,k,info))return true;
  if(raw.length!==2||!info.followFlow||slides.some(c=>c.close||c.home||c.j.palmLane||c.open||c.j.fixed||c.j.rail||c.j.stroke||c.wave||c.j.fork))return false;
  const [a,b]=slides.sort((v,w)=>middle(v.j.n)-middle(w.j.n));
  if(Math.abs(a.j.t-b.j.t)>2||middle(b.j.n)-middle(a.j.n)<2.15||centre(b)-centre(a)<2.13)return false;
  const l=centre(a)-middle(a.j.n),r=centre(b)-middle(b.j.n);
  const prepared=a.j.dualLead&&b.j.dualLead&&Math.abs(l-r)<1.28;
  if(!prepared&&(l*r<=0||Math.min(Math.abs(l),Math.abs(r))<.22||Math.abs(l-r)>1.28))return false;
  if(!(prepared&&a.on&&b.on)&&(a.j.owner!=='L'||b.j.owner!=='R'))return false;
  // No hand exchange at the centre. Keep the same relative positions and
  // the same moving pair until another contact actually requires a change.
  L.slots[k]=[a];R.slots[k]=[b];
  for(const c of slides){
    const x=centre(c),prior=c.j.pairedX;
    if(prior!=null&&c.j.pairK===k-1&&Math.abs(x-prior)<.46)c.gliding=x-prior;
    c.j.pairedX=x;c.j.pairK=k;c.x=x;c.ride=2;
    if(prepared&&c.r-c.l>=1.52)c.duet=true;
  }
  info.pairMotion=(info.pairMotion??0)+1;
  return true;
}
