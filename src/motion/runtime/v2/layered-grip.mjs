// Parallel sustained rails under a new strike. Use only spans visible in
// the current frame. One hand holds an edge while the other re-articulates.
const clamp=(v,l,r)=>Math.max(l,Math.min(r,v));
function focus(c,x,w) {
  const y=clamp(x,c.l,c.r);
  c.x=y;c.l=Math.max(c.l,y-w);c.r=Math.min(c.r,y+w);
}
// Two strips sharing a head can diverge while the other arm is locked
// in the air. Leave two fingers spread on the *interior* of the strips
// even if their edges still overlap. Only use the two current intervals.
export function spreadSisters(cells,info) {
  if(cells.length!==2)return;
  let [a,b]=cells;
  if(a.kind!=='slide'||b.kind!=='slide'||a.on||b.on||a.open||b.open||
     a.wave||b.wave||a.flow||b.flow||a.seat||b.seat)return;
  if(a.j.t!==b.j.t||a.j.n.l!==b.j.n.l||a.j.n.r!==b.j.n.r)return;
  if(a.x>b.x)[a,b]=[b,a];
  const gap=b.x-a.x;
  if(gap<1.48||b.l-a.r>2.82||Math.min(a.r-a.l,b.r-b.l)<2.2)return;
  const mid=(a.x+b.x)*.5,d=Math.min(1.79,gap*.5);
  const l=clamp(mid-d,a.l+.38,a.r-.38),r=clamp(mid+d,b.l+.38,b.r-.38);
  if(r-l>4.22||r-l<1.25)return;
  focus(a,l,.28);focus(b,r,.28);
  info.spreadFrames=(info.spreadFrames??0)+1;
}
export function layeredGrip(cells,k,info){
  if(cells.length<3)return;
  for(const key of cells){
    if(key.kind!=='tap'||key.j.coast||key.j.sweep||key.j.rail||key.j.brick||key.j.run)continue;
    if(!key.on&&!key.j.openEdge)continue;
    if(key.on){
      const {l,r}=key.j.n;
      const held=cells.filter(v=>v!==key&&v.kind==='hold'&&!v.on&&v.l<r+1&&v.r>l);
      if(held.length<2)continue;
      // Prefer the physically exposed end of the key, on the free side
      // of the adjacent held bars, even when the key midpoint is covered.
      const start=Math.min(...held.map(v=>v.j.n.l)),end=Math.max(...held.map(v=>v.j.n.r+1));
      const freeL=start-l,freeR=r+1-end;
      if(Math.max(freeL,freeR)<1.7||r-l+1<3)continue;
      const x=freeL>freeR?start-Math.min(freeL*.5,1.18):end+Math.min(freeR*.5,1.18);
      key.j.openEdge={x};
      info.edgeTap=(info.edgeTap??0)+1;
    }
    if(key.j.openEdge)focus(key,key.j.openEdge.x,.41);
  }
  for(const c of cells){
    if(!c.flick||c.j.coast||c.j.n.r-c.j.n.l<3)continue;
    const centre=(c.j.n.l+c.j.n.r+1)*.5;
    const left=cells.find(v=>v.kind==='slide'&&!v.on&&Math.abs(v.r-centre)<.52&&v.l<centre-2.4);
    const right=cells.find(v=>v.kind==='slide'&&!v.on&&Math.abs(v.l-centre)<.52&&v.r>centre+2.4);
    if(!left||!right)continue;
    // Leave the middle clear for a moving index or middle finger. A wide
    // overlapping hold can share the corresponding side of the same palm.
    for(const v of cells){
      if(v===left||v.kind==='hold'&&!v.on&&v.l<centre-2.32&&v.r>centre-2.1&&v.r<centre+.3)focus(v,centre-2.19,.14);
      if(v===right||v.kind==='hold'&&!v.on&&v.r>centre+2.32&&v.l<centre+2.1&&v.l>centre-.3)focus(v,centre+2.19,.14);
    }
    if(c.on)info.seamFlick=(info.seamFlick??0)+1;
  }
}
