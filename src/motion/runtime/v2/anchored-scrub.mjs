const lo=n=>Math.max(0,n.l);
const hi=n=>Math.min(16,n.r+1);
const mid=n=>(lo(n)+hi(n))/2;
const same=(a,b)=>Math.abs(lo(a)-lo(b))<.25&&Math.abs(hi(a)-hi(b))<.25;
const frame=t=>Math.floor(t*.12+1e-6);
const free=j=>!j.fixed&&!j.stroke&&!j.rail&&!j.precision&&!j.follow;

function head(r){
  if(!r||r.as.length||r.js.length!==1||r.held.length!==2)return;
  const j=r.js[0];
  if(j.n.kind==='flick'&&free(j))return j;
}

// Coordinates increase towards the little finger, also on the left hand.
// The first three pads traverse the key; the fourth never leaves the bar.
const offsets=[0,.78,1.56,2.52];
function travel(n,s,l,r){
  const a=s>0?lo(n):-hi(n),b=s>0?hi(n):-lo(n);
  const inner=Math.max(a+.5,(s>0?l:-r)+.04-offsets[3]);
  const outer=Math.min(b-.5-offsets[2],(s>0?r:-l)-.04-offsets[3]);
  const span=Math.min(1.65,outer-inner);
  if(span>=1.05)return {inner,span};
}

function support(r,j){
  const [left,right]=[...r.held].sort((a,b)=>mid(a.n)-mid(b.n));
  if([left,right].some(q=>q.n.kind!=='hold'||q.fork||
      q.rail||q.sweep||q.coast||hi(q.n)-lo(q.n)<3))return;
  if(left.h!=='L'||right.h!=='R'||hi(left.n)>=lo(right.n))return;
  const x=mid(j.n);
  if(x<=hi(left.n)||x>=lo(right.n)||hi(j.n)-lo(j.n)<3.6||
     hi(j.n)-lo(j.n)>5.5)return;
  const dl=x-mid(left.n),dr=mid(right.n)-x;
  if(Math.max(dl,dr)>4.25||Math.min(dl,dr)<2.25)return;
  // Prefer the closer wrist; a symmetric grip uses the right hand.
  for(const s of dr<=dl+.15?[1,-1]:[-1,1]){
    const rail=s>0?right:left;
    const arc=travel(j.n,s,lo(rail.n)+.21,hi(rail.n)-.21);
    if(arc)return {left,right,rail,s,arc,key:j.n};
  }
}

function nextHead(r,last,grip,cut){
  if(!r||!(r.t<=cut&&r.t<=last.t+last.read))return;
  const dt=r.t-last.t;
  if(dt<48||dt>85||grip.period&&Math.abs(dt-grip.period)>5)return;
  const j=head(r);
  if(!j||!same(j.n,grip.key)||!r.held.includes(grip.left)||
     !r.held.includes(grip.right))return;
  return j;
}

export function detectAnchor(rows,i,info,sequence){
  const r=rows[i],last=r.js[0],locked=last?.stroke?.anchor;
  // Called once per row, including committed rows. Only the current frontier
  // can add a successor. Earlier decisions never depend on the final length.
  if(locked){
    if(last.follow)return;
    const j=nextHead(rows[i+1],last,locked,last.t+last.read);
    if(!j)return;
    const h=last.h;
    j.h=j.fixed=j.entry.hand=h;
    j.catch=false;j.run=j.coast=j.rail=null;
    j.stroke=last.stroke;j.step=last.step+1;
    // follow preserves continuous contact without growing the earlier
    // heads' sweep metadata beyond their original visibility horizon.
    j.sweep={...last.sweep,notes:[last.n,j.n]};
    j.role=j.entry.role='RUB';
    j.entry.gestureId='h'+j.stroke.id;
    j.interval=j.t-last.t;
    last.follow=j;
    return;
  }
  const first=head(r),prev=rows[i-1];
  if(!first||!prev||prev.as.length||r.t-prev.t<40||r.t-prev.t>238)return;
  const grip=support(r,first);
  if(!grip)return;
  const taps=prev.js.filter(j=>j!==grip.left&&j!==grip.right);
  if(taps.length!==1||taps[0].n.kind!=='tap'||Math.abs(mid(taps[0].n)-mid(first.n))>.45||lo(taps[0].n)<lo(first.n)||hi(taps[0].n)>hi(first.n))return;
  // Leave the preceding TAP and both sustain heads untouched. The TAP
  // releases normally before the independent, continuous FLICK stroke.
  const cut=r.t+first.read;
  const second=nextHead(rows[i+1],first,grip,cut);
  if(!second)return;
  grip.period=second.t-first.t;
  const third=nextHead(rows[i+2],second,grip,cut);
  if(!third)return;
  const m=sequence([first,second,third],grip.rail.h,'rub',info);
  m.anchor=grip;
  m.broadFlick=true;
  info.anchor=(info.anchor??0)+1;
}

export function anchorForm(cells,s,k){
  if(cells.length!==2)return;
  const blade=cells.find(c=>c.flick&&c.j.stroke?.anchor);
  if(!blade)return;
  const j=blade.j,g=j.stroke.anchor;
  const rail=cells.find(c=>c.j===g.rail);
  if(s!==g.s||!rail||rail.on||rail.wave||rail.open||rail.merged||
     rail.sheet||rail.duet||blade.support||rail.support)return;
  // One smooth reversal per onset. Finish the last motion on the observed
  // cadence; the ordinary job window releases the three moving fingers.
  const frames=j.follow?frame(j.follow.t)-j.k:Math.round(j.interval*.12);
  const u=Math.max(0,Math.min(1,(k-j.k)/Math.max(1,frames)));
  const p=.5-.5*Math.cos(Math.PI*(j.step+u));
  const x=g.arc.inner+g.arc.span*p;
  const dots=offsets.map(d=>s*(x+d));
  if(dots[3]<rail.l||dots[3]>rail.r||
     dots.slice(0,3).some(v=>v<lo(j.n)+.2||v>hi(j.n)-.2))return;
  // driveForm assigns exactly the first three pads to blade and the rest
  // to rail. Its protected-release rule retains the supporting contact.
  return {mode:'rub',ds:[1,2,3,4],dots,rigid:true,blade,rail};
}
