import {ABD_CAP,U_ROOT} from './digit-ik.mjs';

const clip=(x,l,r)=>Math.max(l,Math.min(r,x));

function arm(tr,radius){
  const buf=()=>new Float64Array(radius+3);
  return {tr,anticipated:0,infeasible:0,l:buf(),r:buf(),x:buf(),speed:buf(),low:0,high:0,next:0};
}

function reach(b,k,j){
  const {tr,l,r}=b;
  let a=-Infinity,c=Infinity;
  for(let d=0;d<5;d++){
    const p=tr.pads[d][k];
    if(!p)continue;
    const root=p.x-tr.s*U_ROOT[d];
    a=Math.max(a,root-ABD_CAP[d]);
    c=Math.min(c,root+ABD_CAP[d]);
  }
  // Opposing limits can coincide to within floating point roundoff.
  if(a>c+1e-12){
    if(j===2)b.infeasible++;
    l[j]=r[j]=tr.x[k];return;
  }
  if(a>c)a=c=(a+c)/2;
  const left=Math.max(.56,a),right=Math.min(15.44,c);
  if(left<=right){a=left;c=right}
  if(tr.ribbon?.[k]){l[j]=r[j]=clip(tr.ribbon[k].x,a,c);return}
  // A joined swipe travels with the knuckles. Translating both fingertip
  // targets while the wrist barely moves is anatomically a finger flick.
  // Constrain only the independent hand with its full, unmodified grip.
  const f=tr.forms?.[k];
  if(f?.drive&&f.ds.every(d=>tr.pads[d][k]?.unit===f.unit)){
    const x=clip(f.x,a,c);
    a=Math.max(a,x-f.drive);c=Math.min(c,x+f.drive);
  }
  const margin=Math.min(.005,(c-a)*.25);
  l[j]=a+margin;r[j]=c-margin;
}

// Use the broad corridor *before* wrist easing or digit placement. Its
// only lead is the short arched-chord check. Reading the solved fingertips
// at this distance would spend the same sight budget twice.
function approach(tr,k,radius,lead,x){
  if(lead<=radius||tr.ground[k]||tr.ribbon?.[k])return 0;
  let f=k+1;
  const last=Math.min(tr.n-1,k+lead);
  while(f<=last&&!tr.weight[f]&&!tr.ground[f])f++;
  if(f<=k+radius||f>last||!tr.weight[f])return 0;
  const n=f-k+1,lo=tr.lo[f],hi=tr.hi[f];
  const delta=clip(x,lo,hi)-x;
  if(Math.abs(delta)<Math.max(3.35,n*.275))return 0;
  const bias=clip(tr.target[f]-x-delta,-.4,.4);
  return clip((delta+bias)/n,-.88,.88);
}
function solve(b,k,radius,lead){
  const {tr,x,l,r,speed}=b;
  const n=2+Math.min(radius,tr.n-1-k);
  reach(b,k,2);
  if(!k){
    b.low=b.high=b.next=clip(tr.x[k],l[2],r[2]);
    return;
  }
  x[0]=tr.x[Math.max(0,k-2)];
  l[1]=r[1]=x[1]=tr.x[k-1];
  const stride=approach(tr,k,radius,lead,x[1]);
  // Each pair of intervals requires their gap in total travel between
  // them. Raise the budget only on edges covered by that requirement.
  for(let j=2;j<=n;j++){
    if(j>2)reach(b,k+j-2,j);
    speed[j]=j===2?Math.max(.48,Math.abs(stride)):.48;
    let required=0;
    for(let i=1;i<j;i++){
      const v=Math.max(l[j]-r[i],l[i]-r[j])/(j-i);
      if(v>required)required=v;
      if(required>.48)speed[i+1]=Math.max(speed[i+1],required);
    }
  }
  // Intersect with every reachable suffix. Hard contacts take priority
  // over inertia, including when a reversal is already unavoidable.
  for(let j=n-1;j>=2;j--){
    l[j]=Math.max(l[j],l[j+1]-speed[j+1]);
    r[j]=Math.min(r[j],r[j+1]+speed[j+1]);
    if(l[j]>r[j])l[j]=r[j]=(l[j]+r[j])/2;
  }
  b.low=Math.max(l[2],x[1]-speed[2]);
  b.high=Math.min(r[2],x[1]+speed[2]);
  if(b.low>b.high)b.low=b.high=clip(x[1],l[2],r[2]);

  if(stride){
    const next=clip(x[1]+stride,b.low,b.high);
    if(stride>0)b.low=next;
    else b.high=next;
    b.anticipated++;
  }
  // Start with the slowest straight motion through the longest compatible
  // prefix. Stop extending the line as soon as it would miss a contact.
  let a=-Infinity,c=Infinity;
  for(let j=2;j<=n;j++){
    const left=(l[j]-x[1])/(j-1),right=(r[j]-x[1])/(j-1);
    if(left>c){a=c;break}
    if(right<a){c=a;break}
    a=Math.max(a,left);c=Math.min(c,right);
  }
  const drift=clip(0,a,c);
  for(let j=2;j<=n;j++){
    const left=Math.max(l[j],x[j-1]-speed[j]);
    const right=Math.min(r[j],x[j-1]+speed[j]);
    x[j]=clip(x[j-1]+drift,left,right);
  }

  // Coordinate descent on tracking, velocity and second differences.
  // Both neighbouring edges stay feasible throughout each sweep.
  for(let pass=0;pass<4;pass++)for(let j=n;j>=2;j--){
    const u=k+j-2,w=tr.ground[u] ? .20 : .12;
    let left=Math.max(l[j],x[j-1]-speed[j]);
    let right=Math.min(r[j],x[j-1]+speed[j]);
    let sum=w*tr.x[u]+1.5*x[j-1]+(2*x[j-1]-x[j-2]),weight=w+2.5;
    if(j<n){
      left=Math.max(left,x[j+1]-speed[j+1]);
      right=Math.min(right,x[j+1]+speed[j+1]);
      sum+=1.5*x[j+1]+2*(x[j-1]+x[j+1]);weight+=5.5;
    }
    if(j+1<n){sum+=2*x[j+1]-x[j+2];weight+=1}
    x[j]=clip(sum/weight,left,right);
  }
  // Soft friction for tiny corrections, stronger against a change of
  // direction. Never suppress travel required by the reachable suffix.
  const delta=x[2]-x[1],reverse=delta*(x[1]-x[0])<0;
  const drag=(reverse ? .095 : .012)/(1+16*delta*delta);
  const step=Math.sign(delta)*Math.max(0,Math.abs(delta)-drag);
  b.next=clip(x[1]+step,b.low,b.high);
}

export function fitWrists(tracks,radius,info,lead=0){
  radius=Math.max(0,Math.min(5,Math.floor(radius)));
  const L=arm(tracks.L,radius),R=arm(tracks.R,radius);
  let moved=0,max=0;
  for(let k=0;k<L.tr.n;k++){
    // Only committed frames are overwritten; future raw targets remain intact.
    const left=L.tr.x[k],right=R.tr.x[k];
    solve(L,k,radius,lead);solve(R,k,radius,lead);
    const distance=right-left;
    const overlap=Math.min(2.8,distance)-(R.next-L.next);
    if(!L.tr.freePass?.[k]&&distance>=0&&overlap>0){
      const l=L.next-L.low,r=R.high-R.next;
      const f=L.tr.ground[k]&&!R.tr.ground[k]?0:!L.tr.ground[k]&&R.tr.ground[k]?1:.5;
      const step=Math.min(l,Math.max(overlap*f,overlap-r));
      L.next-=step;R.next+=Math.min(r,overlap-step);
    }
    L.tr.x[k]=clip(L.next,L.low,L.high);
    R.tr.x[k]=clip(R.next,R.low,R.high);
    const gap=Math.max(Math.abs(left-L.tr.x[k]),Math.abs(right-R.tr.x[k]));
    moved+=+(gap>.025);max=Math.max(max,gap);
  }
  info.approachFrames=L.anticipated+R.anticipated;
  info.infeasibleWrist=L.infeasible+R.infeasible;
  info.palmTransfers=moved;info.palmDelta=+max.toFixed(4);
}
