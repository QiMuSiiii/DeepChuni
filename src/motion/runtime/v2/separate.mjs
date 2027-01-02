import {STRIKE_ROW,U_ROOT,ABD_CAP} from './digit-ik.mjs';

// Approximate pad radius in slider lanes, with a little landing margin.
// A neighbouring hold needs space over its full width, not just its centre.
export const overlaps=(a,col)=>a!=null&&a.x>=col-.145&&a.x<col+1.145;
const clamp=(x,l,r)=>Math.max(l,Math.min(r,x));
const rail=q=>q?.j.n.kind==='hold'||q?.j.n.kind==='slide';

// Simultaneous swipes and stationary fingers need separate space in
// depth as well as lateral reach. Keep thumb and little finger in their
// natural row. Only adjust a mobile digit at the start of a stroke,
// leaving its landing time, trajectory and lateral position unchanged.
export function openSwipeSpace(tracks,jobs,info){
  const sides=[tracks.L,tracks.R];
  for(const j of jobs){
    if(j.control||j.n.kind!=='flick'||j.coast||j.sweep)continue;
    const tr=tracks[j.h],k=j.k,i=j.digit;
    if(!(i>0&&i<4))continue;
    const p=tr.pads[i][k];if(p?.j!==j)continue;
    const weight=[0,0],n=j.n;
    for(const other of sides)for(const arr of other.pads){
      const q=arr[k];
      if(!q||q.j===j||q.x<n.l-.9||q.x>n.r+1.9)continue;
      const sep=Math.abs(p.x-q.x);
      if(sep>4.5)continue;
      weight[q.row]+=(q.j.n.kind==='flick'?1.55:1)*(1.12-sep*.125);
    }
    const row=1-p.row;
    if(weight[p.row]-weight[row]<.46)continue;
    j.row=row;
    for(let t=k;t<=j.stop;t++){
      const a=tr.pads[i][t];if(a?.j!==j)break;
      a.row=row;a.v=row?.656:STRIKE_ROW[i];
    }
    info.openSwipes=(info.openSwipes??0)+1;
  }
}

// When a bar crosses the seam between the hands, give a fresh tap a place
// away from the resting fingertip. Only modify the incoming digit. Keep its
// depth for the rest of the same press and stay inside the anatomical fan.
export function separateHeads(tracks,jobs,info) {
  info.separated=0;
  let prior=-1;
  for(const j of jobs){
    const k=j.k;
    if(k===prior||k<1)continue;
    prior=k;
    for(const side of [tracks.L,tracks.R]){
      const other=side===tracks.L?tracks.R:tracks.L;
      for(let i=0;i<5;i++){
        const p=side.pads[i][k],a=p?.j;
        if(!p||a.k!==k||!p.head)continue;
        const col=Math.floor(p.x);
        if(!other.pads.some(f=>rail(f[k-1])&&overlaps(f[k-1],col)&&f[k-1].row===p.row))continue;
        const root=side.x[k]+side.s*U_ROOT[i];
        const l=Math.max(p.head.l,root-ABD_CAP[i]),r=Math.min(p.head.r,root+ABD_CAP[i]);
        if(l>r)continue;
        let best=Infinity,x=p.x,row=p.row;
        for(let b=Math.floor(l);b<=Math.floor(r);b++){
          const u=clamp(b+.5,l,r);
          if(u<b+.12||u>b+.88)continue;
          for(let d=(i===0||i===4)?1:0;d<2;d++){
            let cost=Math.abs(p.x-u)+.26*(p.row!==d);
            for(const t of [side,other])for(const f of t.pads){
              const prev=f[k-1],now=f[k];
              if(overlaps(prev,b))cost+=prev.row===d?7:.19;
              if(now!==p&&overlaps(now,b))cost+=now.row===d?4:.11;
            }
            if(cost<best){best=cost;x=u;row=d}
          }
        }
        if(best>=4)continue;
        if(a.h===side.h)a.row=row;
        let z=k;
        do{
          const q=side.pads[i][z];
          q.row=row;q.v=row?(i===0?.77:.656):STRIKE_ROW[i];
          if(z===k)q.x=x;
          else if(!p.head.bar){
            const rootZ=side.x[z]+side.s*U_ROOT[i];
            q.x=clamp(x,rootZ-ABD_CAP[i],rootZ+ABD_CAP[i]);
          }
          z++;
        }while(side.pads[i][z]?.j===a);
        info.separated++;
      }
    }
  }
}
