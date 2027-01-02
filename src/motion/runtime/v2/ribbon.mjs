// A fast ornamental zigzag may move by a hand's width in under 25 ms.
// Follow the slower centre of its two envelopes with an open palm. This
// module only supplies contact targets to the ordinary anatomical solver.
const x=n=>(n.l+n.r+1)*.5;
const mix=(a,b,u)=>a+(b-a)*u;
const bound=(z,l,r)=>Math.min(r,Math.max(l,z));
export function ribbonBand(nodes,ms,cut) {
  if(!nodes || nodes.length<4)return;
  // Search only the local, already visible slice. Sharp anchors and
  // distinct separated swipes must still get their individual contacts.
  let lo=0,hi=nodes.length;
  while(lo<hi){const m=(lo+hi)>>>1;if(nodes[m].ms<ms-144)lo=m+1;else hi=m}
  let last,dir=0,steps=0,delta=0,prev=null,cur=null,chosen=null;
  for(let i=lo;i<nodes.length;i++){
    const a=nodes[i];
    if(a.ms>cut||a.ms>ms+144)break;
    if(!last){last=a;continue}
    const dt=a.ms-last.ms,dx=x(a)-x(last),sgn=Math.sign(dx);
    const ok=dt>0&&dt<=47&&Math.abs(dx)>=1.65&&a.joinType==='curve';
    if(!ok||dir===sgn ||(steps&&Math.abs(dx)<.45*Math.abs(delta))){
      dir=steps=delta=0;prev=cur=null;
    }
    if(ok) {
      dir=sgn;delta=dx;steps++;
      prev=cur;
      cur={x:(x(last)+x(a))*.5,t:(last.ms+a.ms)*.5,span:Math.abs(dx),start:last.ms,end:a.ms};
      if(steps>=3) {
        // Use the envelope along the visible zigzag only. Fade the very
        // first step in, keep the final sharp anchor in the original lane.
        if(ms>=prev.start-1.5*dt && ms<=cur.end){
          const u=bound((ms-prev.t)/(cur.t-prev.t),0,1);
          const d=Math.abs(prev.t+(cur.t-prev.t)*u-ms);
          if(!chosen||d<chosen.d)chosen={x:mix(prev.x,cur.x,u),w:mix(prev.span,cur.span,u),d};
        }
      }
    }
    last=a;
  }
  return chosen;
}
