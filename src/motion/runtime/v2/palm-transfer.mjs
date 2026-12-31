// Keep the pad targets already chosen for each hand. When an index or
// thumb can still abduct, use that spare reach to let the wrist start a
// transfer earlier. Nothing here observes hits, judges, or sensor states.
import {U_ROOT,ABD_CAP} from './digit-ik.mjs';
const clamp=(x,l,r)=>Math.max(l,Math.min(x,r));

function corridor(tr){
  const {s,n,x,pads}=tr;
  const lo=new Float64Array(n),hi=new Float64Array(n);
  for(let k=0;k<n;k++){
    if(tr.center[k]){
      lo[k]=hi[k]=x[k];continue;
    }
    let lower=Math.max(.66,x[k]-1.45),upper=Math.min(15.34,x[k]+1.45);
    // Intersect the reach limits of all occupied fingers. Preserve the
    // original extent if a contact already touches a lateral limit.
    for(let i=0;i<5;i++){
      const pad=pads[i][k];
      if(!pad)continue;
      const c=pad.x-s*U_ROOT[i];
      lower=Math.max(lower,c-ABD_CAP[i]+.012,x[k]-.68);
      upper=Math.min(upper,c+ABD_CAP[i]-.012,x[k]+.68);
    }
    lo[k]=Math.min(lower,x[k]);hi[k]=Math.max(upper,x[k]);
  }
  return {x,lo,hi,base:x.slice()};
}

// Projected relaxation of adjacent wrist samples after the two air arcs
// have been accounted for. Each forward pass reads one more visible frame.
// Updating the current sample against both neighbours reduces the local
// squared velocity while respecting the spread of every occupied finger.
export function palmTransfer(tracks,radius,info){
  if(!radius)return;
  const a=corridor(tracks.L),b=corridor(tracks.R);
  const move=(q,k)=>clamp(.45*(q.x[k-1]+q.x[k+1])+.10*q.base[k],q.lo[k],q.hi[k]);
  let count=0,peak=0;
  for(let j=0;j<radius;j++)for(let k=1;k<a.x.length-1;k++){
    let x=move(a,k),y=move(b,k);
    const sep=b.base[k]-a.base[k];
    // An explicit high crossing retains its own trajectory. Never create
    // new wrist crossings by bringing together two different passages.
    const gap=Math.min(2.96,sep)-(y-x);
    if(sep<0)continue;
    if(gap>0){
      const dl=clamp(gap*.5,Math.max(0,gap-(b.hi[k]-y)),x-a.lo[k]);
      x-=dl;y+=gap-dl;
      if(y<x)continue;
    }
    if(j===radius-1){
      const shift=Math.max(Math.abs(x-a.base[k]),Math.abs(y-b.base[k]));
      if(shift>.025)count++;
      peak=Math.max(peak,shift);
    }
    a.x[k]=x;b.x[k]=y;
  }
  info.palmTransfers=count;
  info.palmDelta=+peak.toFixed(4);
}

// Intersect per-digit anatomical corridors with a bounded backward reach
// cone. Free wrists can anticipate a crossing instead of snapping back to
// the side at the last sample. A later pad is never moved or dropped.
export function armContinuity(tracks,radius,info){
  if(!radius)return;
  const arms=[tracks.L,tracks.R];
  const a=arms.map(tr=>{
    const low=new Float64Array(tr.n),high=low.slice(),base=tr.x.slice();
    for(let k=0;k<tr.n;k++){
      let lo=.55,hi=15.45;
      for(let i=0;i<5;i++){
        const pad=tr.pads[i][k];if(!pad)continue;
        const x=pad.x-tr.s*U_ROOT[i],r=ABD_CAP[i]-.002;
        lo=Math.max(lo,x-r);hi=Math.min(hi,x+r);
      }
      if(lo>hi)lo=hi=tr.x[k];
      low[k]=lo;high[k]=hi;
    }
    return {low,high,base,tr,dx:0};
  });
  info.palmTransfers=0;info.palmDelta=0;
  // Use a comfortable transfer speed for idle time and ordinary keys.
  // A sustained sweep has real travel; permit the stroke to follow its
  // reachable corridor rather than pausing on every late approach.
  const max=.56;
  for(let k=1;k<arms[0].n;k++){
    for(const b of a){
      const {low,high,tr,base}=b;
      let l=low[k],r=high[k],target=base[k]*3,weight=3;
      for(let d=1;d<=radius&&k+d<tr.n;d++){
        const lo=low[k+d]-max*d,hi=high[k+d]+max*d;
        if(lo<=r&&hi>=l){l=Math.max(l,lo);r=Math.min(r,hi)}
        const w=(1-d/(radius+1))*(tr.ground[k+d]?1.6:.58);
        target+=base[k+d]*w;weight+=w;
      }
      const prev=tr.x[k-1],speed=tr.ground[k]?.42:.32;
      const goal=clamp((target/weight-prev)*speed,-.61,.61);
      let x=prev+.45*b.dx+.55*goal;
      const active=tr.forms?.[k];
      if(active&&['return','stair','rub','red'].includes(active.mode)){
        // Carry the wrist itself through a reversal. It is not enough for
        // individual digits to fan out around an immobile palm.
        x=.35*x+.65*base[k];
      }
      b.l=l;b.r=r;
      b.x=clamp(clamp(x,prev-max,prev+max),l,r);
    }
    const [L,R]=a,d=Math.min(2.85,Math.max(.1,R.base[k]-L.base[k]))-(R.x-L.x);
    if(d>0){
      const left=Math.max(0,L.x-Math.max(L.l,L.tr.x[k-1]-max));
      const right=Math.max(0,Math.min(R.r,R.tr.x[k-1]+max)-R.x);
      const f=L.tr.ground[k]&&!R.tr.ground[k]?0:R.tr.ground[k]&&!L.tr.ground[k]?1:.5;
      const push=Math.min(left,Math.max(0,d-right,d*f));
      L.x-=push;R.x+=Math.min(right,d-push);
    }
    for(const b of a){
      b.dx=clamp(b.x-b.tr.x[k-1],-max,max);b.tr.x[k]=b.x;
      const delta=Math.abs(b.base[k]-b.x);
      info.palmTransfers+=+(delta>.025);
      info.palmDelta=Math.max(info.palmDelta,delta);
    }
  }
  info.palmDelta=+info.palmDelta.toFixed(4);
}
