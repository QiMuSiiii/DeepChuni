import {ABD_CAP,U_ROOT} from './digit-ik.mjs';

// Planning envelopes in ms, not judge settings. Allow one extra 120 Hz
// sample around audit's ±38 ms. Both rows share the entire mined column.
const HARD=47, SOFT=72, LEAD=172, TAIL=172;
const RADIUS=.06, ROOM=RADIUS+.20, EDGE=RADIUS+.00001;
const clamp=(x,l,r)=>Math.max(l,Math.min(r,x));
const ms=k=>k*1000/120;

// Read geometry only on admission. Each mine contributes to a bounded
// number of samples; coincident mines collapse to three 16-bit unions.
function* windows(mines,read,n){
  const pending=new Map();
  let i=0;
  for(let k=0;k<n;k++){
    const cut=ms(k)+Math.min(read,LEAD);
    while(i<mines.length&&mines[i].ms<=cut){
      const m=mines[i++];
      if(m.ms+TAIL<ms(k))continue;
      const l=Math.max(0,m.l),r=Math.min(15,m.r);
      if(l>r)continue;
      const mask=(2**(r+1)-2**l);
      for(let b=k;b<n&&ms(b)<=m.ms+TAIL;b++){
        let w=pending.get(b);
        if(!w)pending.set(b,w={hard:0,soft:0,lead:0});
        const d=m.ms-ms(b);
        if(Math.abs(d)<=HARD)w.hard|=mask;
        if(Math.abs(d)<=SOFT)w.soft|=mask;
        if(d>=-SOFT)w.lead|=mask;
      }
    }
    if(pending.has(k)){
      yield [k,pending.get(k)];
      pending.delete(k);
    }
  }
}

// Subtract open forbidden intervals in *translation* space. A single
// displacement must work for every tip, even across disjoint safe islands.
function project(mask,gap,xs,l,r,want){
  if(l>r)return null;
  const cuts=[];
  for(let a=0;a<16;){
    if(!(mask&(1<<a))){a++;continue}
    let b=a+1;
    while(mask&(1<<b))b++;
    for(const x of xs)cuts.push([a-gap-x,b+gap-x]);
    a=b;
  }
  cuts.sort((a,b)=>a[0]-b[0]);
  let best=null;
  function offer(end){
    if(end<l)return;
    const x=clamp(want,l,end);
    if(!best||Math.abs(x-want)<Math.abs(best.x-want))best={x,l,r:end};
  }
  for(const [a,b] of cuts){
    if(a>r)break;
    offer(a);
    l=Math.max(l,b);
  }
  offer(r);
  return best;
}

// Prefer generous clearance. Yield the soft window before giving up a
// sustain. Ease towards a visible threat, then unwind the added motion.
function route(w,xs,l,r,prev){
  const rest=prev-clamp(prev*.5,-.24,.24);
  const want=Math.abs(rest)<.005?0:rest;
  // Stay on the same side of an active mine when another comes into view.
  const hard=project(w.hard,EDGE,xs,l,r,prev);
  if(!hard)return null;
  const choose=(mask,gap)=>project(mask,gap,xs,hard.l,hard.r,prev);
  const safe=choose(w.soft,ROOM)??choose(w.soft,EDGE)??choose(w.hard,ROOM)??hard;
  safe.x=clamp(want,safe.l,safe.r);
  if(w.lead!==w.soft){
    const early=project(w.lead,ROOM,xs,safe.l,safe.r,want);
    if(early)safe.x=clamp(prev+clamp((early.x-prev)*.55,-.24,.24),safe.l,safe.r);
  }
  return safe;
}

function wall(mask,x,y){
  for(let c=Math.ceil(x);c<=Math.floor(y)-1;c++)if(mask&(1<<c))return true;
  return false;
}

function groups(tr,k){
  const units=new Map();
  for(const [i,f] of tr.pads.entries()){
    const p=f[k];
    if(!p)continue;
    // unit is local to one hand and one frame. control is descriptive.
    const key=Number.isInteger(p.unit)&&p.unit>0?p.unit:f;
    if(!units.has(key))units.set(key,[]);
    units.get(key).push({i,f,p});
  }
  return units.values();
}

function bounds(tr,other,k,group,original){
  let l=-Infinity,r=Infinity;
  const actual=[];
  for(const {i,p} of group){
    const {x,j}=p;
    const root=tr.x[k]+tr.s*U_ROOT[i],cap=ABD_CAP[i];
    actual.push(clamp(x,root-cap,root+cap));
    // The live slot includes moving ribbons, merged bars and flick strokes.
    const slots=tr.slots[k];
    const live=p.head??slots.find(q=>q.j===j||q.merged?.includes(j));
    const old=original?.get(live);
    const c=old&&!live.merged?.length&&live.l===old.left&&live.r===old.right?old:live;
    const a=c?.l??j.n.l??x,b=c?.r??(j.n.r==null?x:j.n.r+1);
    l=Math.max(l,Math.max(EDGE,root-cap,Math.min(x,a))-x);
    r=Math.min(r,Math.min(16-EDGE,root+cap,Math.max(x,b))-x);
    // Keep the existing order and up to .28 lanes of same-row separation.
    for(const hand of [tr,other])for(const f of hand.pads){
      const q=f[k];
      if(!q||q.row!==p.row||group.some(v=>v.p===q))continue;
      const d=q.x-x;
      if(d>0)r=Math.min(r,Math.max(0,d-.28));
      if(d<0)l=Math.max(l,Math.min(0,d+.28));
    }
  }
  return {l,r,actual};
}

export function makeMineGuard(pc,readMs,info){
  const mines=pc.notes.filter(m=>m.kind==='mine'&&!m.visualOnly&&Number.isFinite(m.ms));
  if(!mines.length)return null;
  mines.sort((a,b)=>a.ms-b.ms);
  const original=new WeakMap();
  const stats=info.hazard={mines:mines.length,hardMs:HARD,softMs:SOFT,
    prepared:0,moved:0,lifted:0,liftedBars:0,unitsMoved:0,unitsLifted:0};

  function prepare(tracks){
    const prior=new Map();
    for(const [k,w] of windows(mines,readMs,tracks.L.n)){
      // A wall cutting a chord into two playable clusters takes
      // precedence over the usual single-side chord preference.
      if(w.soft){
        const group=tracks.L.slots[k].concat(tracks.R.slots[k]).sort((a,b)=>a.x-b.x);
        for(const c of group)if(c.kind==='tap')c.hazard=w.soft;
        if(group.length>=2&&group.length<=4&&group.every(c=>c.kind==='tap'&&c.on&&!c.j.stroke&&!c.j.sweep)){
          let best=null;
          for(let i=1;i<group.length;i++){
            const a=group[i-1],b=group[i];
            if(!wall(w.soft,a.x,b.x))continue;
            const dl=i<2?0:a.l-group[0].r;
            const dr=i+1===group.length?0:group.at(-1).l-b.r;
            if(dl>3.6||dr>3.6)continue;
            const step=Math.max(0,dl,dr)+.12*Math.abs(a.x+b.x-16);
            if(!best||step<best.step)best={i,step};
          }
          if(best){
            for(let i=0;i<group.length;i++){
              const j=group[i].j;
              j.h=j.entry.hand=j.fixed=i<best.i?'L':'R';
              if((i<best.i?best.i:group.length-best.i)===1)j.beat=null;
            }
            stats.divisions=(stats.divisions||0)+1;
          }
        }
      }
      for(const tr of [tracks.L,tracks.R])for(const c of tr.slots[k]){
        // An uncertain fan may not extend into even a soft mine detour.
        if(c.kind==='slide'&&(w.soft||w.hard))c.guardWindow=true;
        const old=prior.get(c.j);
        const prev=old?.k===k-1?old.dx:0;
        const q=route(w,[c.x],c.l-c.x,c.r-c.x,prev);
        if(!q)continue; // Grip sharing or another finger may still cover it.
        prior.set(c.j,{k,dx:q.x});
        const l=q.l===c.l-c.x?c.l:Math.max(c.l,c.x+q.l);
        const r=q.r===c.r-c.x?c.r:Math.min(c.r,c.x+q.r);
        if(!q.x&&l===c.l&&r===c.r)continue;
        const span={l:c.l,r:c.r};
        c.l=l;c.r=r;
        c.x=clamp(c.x+q.x,l,r);
        // bindDigits normally leaves a held pad at its previous position.
        if(c.bar&&w.lead!==w.soft&&q.x){
          if(q.x>0)c.l=c.x;else c.r=c.x;
        }
        original.set(c,{...span,left:c.l,right:c.r});
        stats.prepared++;
      }
    }
  }

  function finish(tracks){
    const prior=new Map();
    for(const [k,w] of windows(mines,readMs,tracks.L.n)){
      for(const tr of [tracks.L,tracks.R]){
        const other=tr===tracks.L?tracks.R:tracks.L;
        for(const group of groups(tr,k)){
          const {l,r,actual}=bounds(tr,other,k,group);
          let prev=0,count=0;
          for(const {f,p} of group){
            const old=prior.get(f);
            if(old?.k===k-1&&old.j===p.j){prev+=old.dx;count++}
          }
          const xs=group.map(v=>v.p.x);
          if(!prev&&project(w.lead,ROOM,actual,0,0,0)&&project(w.lead,ROOM,xs,0,0,0))continue;
          const last=count?prev/count:0;
          let q=route(w,xs,l,r,last);
          // Binding may make only the opposite side reachable. Relax our
          // own narrowing, never a subsequent merge or grip constraint.
          if(!q&&w.hard){
            const span=bounds(tr,other,k,group,original);
            q=route(w,xs,span.l,span.r,last);
          }
          if(!q){
            // An already safe IK projection can be outside a narrowed slot.
            if(project(w.hard,EDGE,actual,0,0,0))continue;
            for(const {f,p} of group){
              f[k]=undefined; // shapeFingers releases; airTrajectory can lift.
              stats.lifted++;
              if(['hold','slide'].includes(p.j.n.kind))stats.liftedBars++;
            }
            stats.unitsLifted++;
          }else{
            for(const {f,p} of group){
              prior.set(f,{k,j:p.j,dx:q.x});
              p.x+=q.x;
            }
            if(q.x){stats.moved+=group.length;stats.unitsMoved++}
          }
        }
        tr.ground[k]=+tr.pads.some(f=>f[k]);
      }
    }
  }
  return {prepare,finish};
}
