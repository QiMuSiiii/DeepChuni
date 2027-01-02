// A hand can give a broad ribbon to the other hand by covering both
// sides of the overlap for a few frames. Do not chase the ribbon back
// through a key which the first hand must strike again shortly.
const side=x=>x<8?'L':'R', sat=(x,l,r)=>Math.max(l,Math.min(x,r));
const either=(a,b)=>Math.abs(a-b)<.35;
const half=n=>n.r+1-n.l>=7.6&&n.r+1-n.l<=8.4&&(either(n.l,0)||either(n.r,15));
export function relayBands(tracks,jobs,info){
  info.halfRelay=0;
  for(let i=0;i<jobs.length;i++){
    const j=jobs[i],n=j.n;
    if(n.kind!=='slide'||j.fork||j.read<185||!half(n)||!n.nodes?.length)continue;
    const h=side(j.x);
    let first=i;
    while(first>0&&jobs[first-1].t===j.t)first--;
    let tap,overlay=false;
    for(let b=first;b<jobs.length&&jobs[b].t===j.t;b++){
      const u=jobs[b];
      if(u.n.kind==='tap'&&half(u.n)){
        if(side(u.x)!==h)tap=u;
        else overlay=true;
      }
    }
    let b=first;
    while(b<jobs.length&&jobs[b].t===j.t)b++;
    const next=jobs[b],p=n.nodes.find(v=>v.ms>j.t+.1&&v.ms<=j.t+j.read);
    // The next head on the vacated half is sufficient evidence even
    // when a repeating section starts without a simultaneous partner.
    if(!tap&&b-first!==1&&!(overlay&&b-first===2))continue;
    if(!next||!p||next.t>j.t+j.read||!half(p)||!half(next.n)||next.n.kind!=='tap'||
       Math.abs(next.t-p.ms)>10||next.t-j.t<168||side(next.x)!==h||Math.abs(p.l-n.l)<7.5)continue;
    let last=null,expected=h;
    // Some wide bands have both a simultaneous opposite TAP and an
    // overlay TAP at the head. Let the ordinary grip land the opening
    // chord before the moving ribbon enters its handoff corridor.
    const begin=j.k+(overlay?4:0);
    for(let k=begin;k<=j.stop;k++){
      const A=tracks.L,B=tracks.R,L=A.slots[k],R=B.slots[k];
      const row=L.concat(R),s=row.find(c=>c.j===j);
      if(!s||s.merged?.length||s.open||s.wave||s.r-s.l<7.1||A.holdArm[k]||B.holdArm[k]||
        A.reserved[k]||B.reserved[k]||row.some(c=>c!==s&&(c.kind!=='tap'||!half(c.j.n))))break;
      const target={L:5.15,R:10.85};
      const players=['L','R'].filter(h=>target[h]>s.l+.34&&target[h]<s.r-.34);
      if(!players.length)break;
      const v=row.find(c=>c!==s),hand=v&&side(v.j.x);
      if(v&&(players.includes(hand)||v.j.k===k&&hand===expected))break;
      if(v){v.j.beat='beat';v.j.h=v.j.entry.hand=hand}
      for(const a of ['L','R']){
        const tr=tracks[a],list=tr.slots[k]=[];
        if(players.includes(a)){
          if(last!==null&&last!==a&&players.length===1)info.halfRelay++;
          list.push({...s,x:target[a],l:target[a]-.48,r:target[a]+.48,duet:true,seat:null});
          if(players.length===1)last=expected=a;
        }else if(hand===a)list.push({...v,x:target[a],l:target[a]-.51,r:target[a]+.51});
        tr.ground[k]=+(list.length>0);tr.center[k]=0;
      }
    }
  }
}

// A protected flick may travel along the edge of a ribbon. The whole
// contact patch translates together, with one side staying on the rail.
export function protectedSwipe(cells,s,k){
  if(cells.length!==2)return;
  const a=cells.find(c=>c.flick),b=cells.find(c=>c.kind==='slide');
  if(!a||!b||b.on||a.j.sweep||a.j.rail||a.j.coast||b.wave||b.open||b.merged||b.j.fork)return;
  const n=a.j.n,lo=Math.max(n.l,0),hi=Math.min(n.r+1,16);
  if(hi-lo<2.25||b.r-b.l<2.25||Math.min(b.r,hi)-Math.max(b.l,lo)<.38)return;
  const edge=(b.r+b.l)/2,dir=Math.sign(edge-(hi+lo)/2);
  if(dir!==s||Math.abs(edge-(hi+lo)/2)>3.2)return;
  const span=Math.min(2.04,b.r-b.l-.13);
  const dx=.69,origin=dir>0?b.l+.08:b.r-.08;
  const start=origin-dir*dx*3,end=start+dir*span;
  if(Math.min(start,end)<lo-.32||Math.max(start,end)>hi+.32)return;
  const u=sat((k-a.j.k)/5,0,1);
  const x=start+(end-start)*u*u*(3-2*u);
  const dots=[x,x+s*dx,x+s*2*dx,x+s*3*dx];
  if(dots.some(d=>d<.16||d>15.84))return;
  return {mode:'flick',ds:[1,2,3,4],dots,rigid:true,blade:a,rail:b};
}
