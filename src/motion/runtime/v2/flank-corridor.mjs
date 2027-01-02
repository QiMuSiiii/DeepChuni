// Work in distances from the seam, increasing toward either outer edge.
// safeL / safeR are absolute TAP edges (min n.l / max n.r+1), if visible.
function posture(c,beat,s,edge){
  const near=s*((s<0?c.r:c.l)-8),far=s*((s<0?c.l:c.r)-8);
  // addJob already inset each side by .21 lanes.
  if(!(near>=1.5&&far<=8&&far-near>=1.57&&far-near<=4.01&&
       s*(c.x-8)>=3))return;
  const guard=edge===undefined?0:s*(edge-8)+.45;
  const inner=Math.max(near+.24,guard),outer=inner+.76;
  if(!(outer<=far-.12))return;

  // The support pair is independent of the current thumb depression.
  const ds=[3,4],dots=[8+s*inner,8+s*outer];
  if(beat){
    const n=beat.j.n;
    const lo=Math.max(.45,outer-4.4,s*((s<0?beat.r:beat.l)-8));
    const hi=Math.min(inner-1.15,s*((s<0?beat.l:beat.r)-8));
    if(!(s*((s<0?n.l:n.r+1)-8)<=near && hi-lo>=.12))return;
    ds.unshift(0);
    dots.unshift(8+s*Math.max(lo,Math.min(hi,s*(beat.x-8))));
  }
  return {mode:'spread',rigid:true,rock:0,ds,dots,beat};
}

// Call after laidHands' common guards. Commit only a complete two-hand fit.
export function flank(slides,other,L,R,k,age,info){
  if(slides.length!==2||other.length>2||age<245)return false;
  const [a,b]=slides[0].x<slides[1].x?slides:[slides[1],slides[0]];
  if(slides.some(c=>c.kind!=='slide'||c.on)||a.j===b.j)return false;
  let left=null,right=null;
  for(const c of other){
    if(c.kind!=='tap'||c.r-c.l<.5)return false;
    if(c.x<8&&!left)left=c;
    else if(c.x>8&&!right)right=c;
    else return false;
  }
  if(left&&right&&left.j.n.r+1>right.j.n.l)return false;
  const l=posture(a,left,-1,a.safeL),r=posture(b,right,1,b.safeR);
  if(!l||!r)return false;
  // Keep the support fingers together and move the two knuckles with
  // the hand. The short central thumb attack is a separate onset.
  if(info.palmRock){
    l.rock=r.rock=.075*Math.sin(2*Math.PI*age/850);
    l.mode=r.mode='sustainRub';
  }
  L.slots[k]=left?[a,left]:[a];
  R.slots[k]=right?[right,b]:[b];
  for(const c of L.slots[k])c.sheet=l;
  for(const c of R.slots[k])c.sheet=r;
  return true;
}
