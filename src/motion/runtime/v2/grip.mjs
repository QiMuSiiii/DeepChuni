import {fanGuard,riseFromHold} from './fan-guard.mjs';
import {coupledGrip} from './phrase-flow.mjs';
import {steadyHalves} from './steady-halves.mjs';
import {stackCue,stackPalm} from './air-stack.mjs';
import {layeredGrip,spreadSisters} from './layered-grip.mjs';
import {groupedPalms} from './palm-streams.mjs';
import {supportPulse,restingFan} from './steady-contact.mjs';
import {pairedPaths} from './coupled-paths.mjs';
import {laidHands} from './palm-hold.mjs';
import {openGrip} from './open-ribbon.mjs';
// Turn visible intervals into two reachable grasps. The split is selected
// before IK from geometry, continuity and neural priors only. No judging.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const frame=t=>Math.floor(t*.12+1e-6);
const sides=['L','R'];
const mid=n=>(n.l+n.r+1)*.5;
const bearing=c=>c.x+((c.on&&c.j.exitX!==undefined)?(c.j.exitX-c.x)*.055:0);

// Dense ground figures under a long air path use a single airborne arm.
// An ordinary arrow instead reserves just its release and flight corridor.
export function allocateFlights(rows,airs,tracks,jobs,info,preview){
  const n=tracks.L.n;
  for(const h of sides) {
    const tr=tracks[h];
    tr.reserved=new Uint8Array(n);
    tr.holdArm=new Uint8Array(n);
    tr.ground=new Uint8Array(n);
    tr.soft=new Uint8Array(n);
    tr.gather=new Uint8Array(n);
    tr.returnLimit=new Float32Array(n).fill(18);
    tr.receive=new Uint8Array(n);
  }
  // When a wide traversal ends and the next attack is on the other
  // edge, the receiving hand should already be carrying the moving tail.
  // Use only the interval of the visible edge head. Do not consult its
  // future hand assignment. Both hands still obey normal grip constraints.
  for(const j of jobs){
    if(j.n.kind==='flick'&&Math.abs(j.x-8)>=4.6&&!j.stroke){
      const tr=j.x<8?tracks.L:tracks.R;
      const m=Math.min(14,j.k,Math.floor((j.read-9)*.12));
      for(let b=j.k-m;b<j.k;b++)tr.receive[b]=1;
    }
    if(j.n.kind==='flick'||j.n.kind==='hold')continue;
    const left=j.n.r<4;
    if(!left&&j.n.l<12)continue;
    const tr=left?tracks.L:tracks.R;
    const extent=left?j.n.r+1:16-j.n.l;
    for(let i=1;i<=Math.min(18,j.k,Math.floor((j.read-9)*.12));i++){
      const b=j.k-i;
      tr.returnLimit[b]=Math.min(tr.returnLimit[b],extent+1.75+.39*i);
    }
  }
  const aGroup=[];
  for(const a of airs){
    const tail=aGroup.at(-1);
    if(!tail||a.t-tail.t>1e-4)aGroup.push({t:a.t,entries:[a]});else tail.entries.push(a);
  }
  const byId=new Map(jobs.map(j=>[j.n.id,j]));
  let lock=null;
  info.armRelays=0;info.airShared=0;info.palmRelays=0;
  for(const g of aGroup){
    const k=frame(g.t);
    if(lock&&lock.end<g.t-.01)lock=null;
    const ar=g.entries;
    const hasLong=ar.some(a=>a.sustain);
    let owner=lock?.h;
    const first=ar[0];
    // With both hands at the same onset the air detector responds to
    // either. Prefer leaving the anchored rail on its original side.
    const til=Math.min(200,first.read??Infinity);
    const left=Math.min(preview,18);
    // Future grip ownership may use later logits. Read only raw geometry
    // up to the present decision boundary when estimating arm workload.
    const near=[];
    let lo=0,hi=rows.length;
    while(lo<hi){const m=(lo+hi)>>1;if(rows[m].t<=g.t+.01)lo=m+1;else hi=m}
    for(let i=lo;i<rows.length&&rows[i].t<=g.t+til;i++)near.push(...rows[i].g);
    // Parallel holds may overlap by a lane and release in two waves.
    // The *remaining* ribbons, not the tips which just ended, determine
    // which palm can take both inner edges. Stay within the visible lead.
    let carry=null;
    if(!owner&&!hasLong&&!first.spring&&ar.every(a=>a.n.airDir?.startsWith('up'))){
      const later=Math.min(72,til);
      const leftOver=[...tracks.L.slots[k],...tracks.R.slots[k]].filter(c=>c.bar&&c.j.t<g.t&&c.j.n.endMs>g.t+later);
      if(leftOver.length>=2&&leftOver.length<=5&&leftOver.every(c=>c.kind==='hold')){
        const l=Math.min(...leftOver.map(c=>c.r)),r=Math.max(...leftOver.map(c=>c.l));
        if(r-l<=4.13&&r-l>.15)carry={l,r,centre:(l+r)*.5};
      }
    }
    const pref=h=>{
      const tr=tracks[h];
      let cost=0;
      for(const a of ar){
        const old=a.h;
        const parent=byId.get(a.n.parentId);
        if((parent?.h??old)!==h)cost+=.84;
        if(a.p)cost+=.38*(1-a.p.handProbs[h==='L'?0:1]);
        if(!a.sustain&&a.n.airDir?.startsWith('down')){
          for(let d=2;d<=left;d++)if(tr.slots[k-d]?.length)cost+=.38;
        }
      }
      for(const c of tr.slots[k]??[]){
        if(c.bar)cost+=Math.min(6,Math.max(0,Math.min(til,c.j.n.endMs-g.t))/20);
        if(c.flick)cost+=.8;
      }
      for(const q of near){
        const d=q.ms-g.t,dx=(mid(q)-8)*(h==='R'?1:-1);
        const local=clamp(.6+dx*.25,0,1);
        cost+=(1.4+Math.max(0,1.6-d*.009))*local;
      }
      if(carry) {
        const leftHandStays=h==='R';
        const x=clamp(leftHandStays?5:11,carry.r-(leftHandStays?2.74:1.9),carry.l+(leftHandStays?1.90:2.74));
        const reach=leftHandStays?x-5:11-x;
        cost+=2.1*Math.max(0,reach)+6*Math.max(0,leftHandStays?carry.centre-8:8-carry.centre);
      }
      return cost;
    };
    if(hasLong&&(!lock||lock.end<=g.t+.01)&&!first.spring){
      // Hand over at a fresh air boundary. Look at visible ground bands
      // only, never at a future route choice or a hidden rail node.
      const hold=ar.find(a=>a.sustain);
      const limit=Math.min(hold.n.endMs,g.t+Math.min(405,hold.read));
      let b=lo;
      while(rows[b]?.t<=limit&&!rows[b].g.length)b++;
      const p=rows[b],r=rows[b+1];
      if(p?.t<=limit&&p.g.length===1&&p.g[0].kind==='hold'&&
         Math.abs(mid(p.g[0])-8)>4&&hold.n.kind==='airhold'&&
         Math.abs(hold.x-8)>4&&(hold.x-8)*(mid(p.g[0])-8)<0){
          owner=hold.x>8?'R':'L';
          if(lock)lock.h=owner;
      }
      const now=rows[lo-1];
      if(info.airLadders&&hold.n.kind==='airslide'&&Math.abs(hold.x-8)>4&&now&&Math.abs(now.t-g.t)<.1&&
          now.g.length===1&&now.g[0].kind==='tap'&&(hold.x-8)*(mid(now.g[0])-8)<-12&&
          p?.t<=limit&&r?.t<=limit&&r.t-p.t<=84&&[p,r].every(v=>v.g.length===1&&v.g[0].kind==='flick')){
          owner=hold.x<8?'L':'R';
          if(lock)lock.h=owner;
      }
      else if(p?.t<=limit&&r?.t<=limit&&r.t-p.t<=72&&
        p.g.length===1&&r.g.length===1&&[p.g[0],r.g[0]].every(j=>j.kind==='flick')&&
        Math.abs(mid(p.g[0])-8)>=3.25&&Math.abs(mid(p.g[0])-mid(r.g[0]))<=3.6){
          owner=mid(p.g[0])<8?'R':'L';
          if(lock)lock.h=owner;
      }
    }
    if(info.airStack)owner=stackCue(g,tracks,k,lock,info)??owner;
    if(info.followFlow&&!hasLong&&!lock&&ar.length===1&&!first.spring&&!first.fixed&&
       !near.some(n=>n.ms-g.t<166&&n.kind==='hold')){
      const own=riseFromHold(first,tracks,k,byId.get(first.n.parentId));
      if(own){owner=own;first.heldRise=own;info.heldRises=(info.heldRises||0)+1}
    }
    if(first.fixed)owner=first.fixed;
    else if(first.spring)owner=first.spring;
    if(!owner) owner=pref('L')<=pref('R')?'L':'R';
    if(carry){
      // Free the other hand for one bounded release. Any new ground heads
      // keep their own reach calculation; no hold, sensor or timing is edited.
      const tr=tracks[owner];
      for(let b=k+1;b<=k+17&&b<n;b++)tr.gather[b]=1;
      info.palmRelays++;
    }
    if(hasLong&&!lock)lock={h:owner,end:g.t,slides:true,pieces:[]};
    let firstAction=true;
    for(const a of ar){
      if(a.sustain)lock.end=Math.max(lock.end,a.n.endMs);
      const doubleTap=ar.length>1&&!carry&&!lock&&!hasLong&&Math.max(...ar.map(q=>q.x))-Math.min(...ar.map(q=>q.x))>=7;
      const h=a.fixed?a.fixed:a.spring?a.h:doubleTap&&a.h!==owner&&pref(a.h)<3?a.h:owner;
      if(a.h!==h)info.armRelays++;
      a.h=a.entry.hand=h;
      a.entry.strikes=[];a.entry.fingers=[];a.entry.primaryFinger=null;
      a.entry.shortBadge=a.entry.badgeText=h+'↑';
      const tr=tracks[h],down=a.n.airDir?.startsWith('down');
      if(a.spring&&h===a.spring)for(let b=k+4;b<=k+20&&b<n;b++)tr.reserved[b]=2;
      if(a.sustain){
        lock.slides&&=a.n.kind==='airslide'&&!a.fixed&&!a.spring;
        lock.pieces.push(a);
        const end=Math.min(n-1,a.flightStop??frame(a.n.endMs));
        for(let b=k;b<=end;b++){
          tr.holdArm[b]=1;
          if(b>k+2)tr.reserved[b]=2;
        }
      }else if(!down){
        for(let b=k+2;b<k+21&&b<n;b++)tr.soft[b]=1;
      }else if(!a.spring&&!Number.isFinite(a.read)){
        for(let b=Math.max(0,k-Math.min(13,preview));b<k-1;b++)tr.soft[b]=1;
      }
      if(!firstAction)info.airShared++;
      firstAction=false;
    }
  }
}

function widthCost(list,l,r,h,last,k,tr){
  if(r===l)return 0;
  const left=h==='L',a=left?1.90:2.74,b=left?2.74:1.90;
  let lo=.48,hi=15.52,target=0,prior=0,hard=0,sustain=0,riding=0;
  for(let i=l;i<r;i++){
    const c=list[i],j=c.j;
    lo=Math.max(lo,c.l-b);hi=Math.min(hi,c.r+a);
    target+=c.x;
    if(c.ride&&j.owner){
      if(j.owner===h)riding++;
      else prior+=c.ride===2?7.9:2.4;
    }
    if(j.owner&&j.owner!==h&&c.bar&&!c.on&&k-j.lastRelay<=16&&!c.home&&!c.flow&&!c.seat){
      prior+=2.55*(17-(k-j.lastRelay))/16;
    }
    if(j.rail&&j.rail.owner&&j.rail.owner!==h)prior+=1.5;
    if(h!==j.h)prior+=c.on?2.25:c.bar?.48:.94;
    if(j.owner&&h!==j.owner)prior+=c.on?.3:c.bar?(j.n.kind==='slide'?2.1:3.2):7.5;
    if(c.on&&(j.brick||j.catch||j.run)&&j.h!==h)prior+=21;
    if(c.on&&j.sweep?.owner&&j.sweep.owner!==h)prior+=j.sweep.wide?(c.ride?17:.8):17;
    if(j.exitX!=null&&c.on&&j.fork)prior+=((j.exitX<mid(j.n))!==left)?8:0;
    if(h!==j.h&&j.p&&c.on)prior+=1.35*(1-j.p.handProbs[left?0:1]);
    if(c.on||c.flick)hard++;
    if(c.bar)sustain++;
  }
  const cnt=r-l,centre=target/cnt;
  const reach=Math.max(0,lo-hi),space=Math.max(0,cnt-5);
  const aim=clamp(last.x,Math.min(lo,hi),Math.max(lo,hi));
  const gap=Math.min(k-last.k,100);
  const dx=Math.abs(aim-last.x);
  const away=Math.max(0,left?centre-8:8-centre);
  // The median is not a release. Preserve the moving hand when it
  // can finish the stroke. Keep the full cost of a real span conflict,
  // an airborne arm, or a return to the starting edge.
  const travel=riding===cnt;
  let cost=prior+.21+away*(travel?.046:sustain?.96:.48)+180*reach*reach+space*space*190;
  cost+=Math.max(0,dx-.34*gap)**2*10.2+Math.abs(centre-last.x)*Math.max(0,1-gap/53)*.12;
  // Reaching past the far quarter with the opposite hand is expensive.
  // A soft air preference may yield, sustained roles remain protected.
  cost+=Math.max(0,away-(travel?6.1:2.8))**2*(travel?.15:1.45);
  // Move a cross-centre support to the spare arm before its former
  // hand is needed for a distant FLICK. Neither arm releases a note.
  if(!hard&&sustain===1&&tr.receive[k]&&away>1.5)cost+=24;
  if(sustain&&tr.returnLimit[k]<12){
    // Only a transfer from the far half can earn this extra cost.
    // Leave the strict reservation of an airborne arm intact.
    const edge=left?lo:16-hi;
    const late=Math.max(0,edge-Math.max(7.75,tr.returnLimit[k]));
    cost+=Math.min(42,late*late*5.6);
  }
  if(tr.gather[k]&&sustain&&!hard)cost+=38;
  if(tr.reserved[k])cost+=85+10*hard;
  else if(tr.soft[k]){
    // If two ribbons can actually fit under one palm, let that palm
    // hold both inner edges throughout the opposite arm's flight.
    cost+=.44+(hard>0?2.38:0)+(sustain?10.8:0);
  }
  return cost;
}
function combine(a,b,keep) {
  // Merge the reachable interval, not the identity of the motor currently
  // pressing it. Right-edge order alone oscillates as strips weave.
  const sustain=keep&&!a.on&&!b.on&&a.bar&&b.bar&&!a.open&&!b.open&&!a.wave&&!b.wave;
  const follows=sustain&&((a.j.lead??0)>(b.j.lead??0)||
    (a.j.lead??0)===(b.j.lead??0)&&a.j.t<b.j.t);
  const v=a.on&&!b.on||a.flick&&!b.flick||follows?a:b,o=v===a?b:a;
  const l=Math.max(o.l,v.l),r=Math.min(o.r,v.r);
  v.x=clamp(v.x,l,r);
  v.l=l;v.r=r;
  v.merged??=[];v.merged.push(o.j,...(o.merged??[]));
  v.on||=o.on;v.bar||=o.bar;
  v.mixed=!!(o.mixed||v.mixed||!v.open||!o.open||v.open.pace*o.open.pace<=0);
  if(!v.open&&o.open)v.open=o.open;
  if(!v.wave&&o.wave)v.wave=o.wave;
  if(o.relax)v.relax=true;
  return v;
}
function reduce(cells,keep){
  if(cells.length<2)return cells;
  cells.sort((a,b)=>a.r-b.r||a.l-b.l);
  const list=[];
  for(const c of cells){
    let idx=-1;
    for(let i=list.length-1;i>=0;i--){
      const p=list[i];
      if(c.j.fixed||p.j.fixed)continue;
      if(p.r<c.l)continue;
      if(c.r<p.l)continue;
      // One hand can cover in-phase, overlapping ribbons. A head placed
      // over an existing sustain still needs its own new fingertip.
      if(p.flick||c.flick){
        if(p.flick!==c.flick||Math.abs(c.x-p.x)>.05)continue;
      }
      if(c.on!==p.on && (c.on||p.on))continue;
      if(c.j.fork&&p.j.fork&&Math.abs(c.j.exitX-p.j.exitX)>3.8&&Math.abs(c.x-p.x)<.1)continue;
      if(!c.on&&!(p.bar&&c.bar)&&c.j!==p.j)continue;
      if(c.on&&c.j.t!==p.j.t)continue;
      idx=i;break;
    }
    if(idx===-1)list.push(c);else list[idx]=combine(c,list[idx],keep);
  }
  return list.sort((a,b)=>bearing(a)-bearing(b)||+b.on-+a.on||a.j.n.id-b.j.n.id);
}
function badge(j,h){
  if(h===j.h)return;
  j.h=j.entry.hand=h;
  const id=h+'3';
  j.entry.fingers=j.entry.strikes=[id];
  j.entry.primaryFinger=id;j.entry.shortBadge=j.entry.badgeText=id;
}
export function shareGrips(tracks,info) {
  const {L,R}=tracks;
  const guarding={};
  const last={L:{k:-1e4,x:4.6},R:{k:-1e4,x:11.4}};
  info.flowFrames=0;info.flowRelays=0;
  info.shared=0;info.relay=0;info.rebalance=0;info.openAir=0;
  for(let k=0;k<L.n;k++) {
    if(!L.slots[k].length&&!R.slots[k].length)continue;
    L.center[k]=R.center[k]=0;
    const a=L.slots[k].concat(R.slots[k]);
    const directed=info.followFlow&&(fanGuard(a,L,R,k,guarding,info)||coupledGrip(a,L,R,k,info));
    if(!directed&&(L.holdArm[k]||R.holdArm[k]))spreadSisters(a,info);
    if(!directed)layeredGrip(a,k,info);
    const laid=directed||((info.threeSheets||info.pulsePair||info.openCatch)&&steadyHalves(a,L,R,k,info))||(info.airStack&&stackPalm(a,L,R,k,info))||(info.rimPulse&&supportPulse(a,L,R,k,info))||
      (info.restFanOn&&restingFan(a,L,R,k,info))||
      (info.palmPairsOn&&groupedPalms(a,L,R,k,info))||pairedPaths(a,L,R,k,info)||laidHands(a,L,R,k,info);
    const cells=laid?a:reduce(a,info.keepOverlap);info.shared+=a.length-cells.length;
    if(!laid&&info.followFlow)for(const c of cells){
      const j=c.j;
      if(j.sweep?.wide&&!j.fixed&&!j.rail){c.ride=2;continue}
      if(!c.bar||c.on||j.n.kind!=='slide'||c.support||j.fork||c.merged||c.mixed||c.open||c.wave)continue;
      const centre=(c.l+c.r)*.5;
      const travel=Math.abs(centre-mid(j.n));
      const dx=centre-(j.lastMid??mid(j.n));
      j.lastMid=centre;
      if(Math.abs(dx)>.005&&Math.abs(dx)<1.2)j.rolling=k;
      if(!j.owner||!(travel>.54||k-j.rolling<=12))continue;
      if(c.flow||c.seat)continue;
      if(c.clearBeat&&cells.length===1&&Math.abs(dx)<.53&&k-j.rolling<=10)c.gliding=dx;
      if(c.home&(j.owner==='L'?1:2))continue;
      if(cells.length===1){
        c.ride=2;info.flowFrames++;
        if(!c.close&&Math.abs(dx)<.53&&k-j.rolling<=10)c.gliding=dx;
      }else if(!c.home&&!cells.some(b=>b!==c&&(b.on||b.flick||b.j.fixed)))c.ride=1;
    }
    let split=0,low=Infinity;
    if(!laid)for(let i=0;i<=cells.length;i++){
      let cost=widthCost(cells,0,i,'L',last.L,k,L)+widthCost(cells,i,cells.length,'R',last.R,k,R);
      // Both hands occupy real space even while one is resting. Penalise
      // impossible simultaneous spans and urgent displacement of a free arm.
      let l=.68,r=15.32;
      for(let c=0;c<i;c++)l=Math.max(l,cells[c].l-2.74);
      for(let c=i;c<cells.length;c++)r=Math.min(r,cells[c].r+2.74);
      const overlap=Math.max(0,2.96+l-r);
      const pushL=Math.max(0,last.L.x-(r-2.96)-.34*(k-last.L.k));
      const pushR=Math.max(0,l+2.96-last.R.x-.34*(k-last.R.k));
      cost+=160*overlap*overlap+5*(pushL*pushL+pushR*pushR);
      if(cost<low){split=i;low=cost}
    }
    if(laid){
      // Both occupied sheets have already been assigned from left to right.
    }else if(cells.some(c=>c.j.fixed)){
      L.slots[k]=[];R.slots[k]=[];
      for(const [i,c] of cells.entries())tracks[c.j.fixed??(i<split?'L':'R')].slots[k].push(c);
    }else{
      L.slots[k]=cells.slice(0,split);R.slots[k]=cells.slice(split);
    }
    if(!laid&&cells.some(c=>c.open))openGrip(L,R,k,info);
    for(const h of sides){
      const tr=tracks[h],list=tr.slots[k];
      if(!list.length)continue;
      tr.ground[k]=1;
      tr.center[k]=+list.some(c=>c.j.catch&&(c.on||k-c.j.k<=2)&&c.j.h===h);
      if(tr.reserved[k])info.openAir++;
      const xl=Math.max(...list.map(c=>c.l))-(h==='L'?2.74:1.90);
      const xh=Math.min(...list.map(c=>c.r))+(h==='L'?1.90:2.74);
      const z=last[h],anchor=(list[0].x+list.at(-1).x)*.5;
      z.x=xl>xh?(xl+xh)/2:clamp(z.x*.86+anchor*.14,xl,xh);
      z.k=k;
      for(const c of list){
        if(c.support)continue;
        if(info.keepOverlap&&c.bar)c.j.lead=k;
        const assign=j=>{
          if(j.owner&&j.owner!==h){if(info.keepOverlap)j.lastRelay=k;info.relay++;if(c.ride===2)info.flowRelays++}
          if(j.k===k){
            if(j.h!==h)info.rebalance++;
            badge(j,h);
            if(j.sweep)j.sweep.owner=h;
            if(j.rail)j.rail.owner=h;
          }
          j.owner=h;
        };
        assign(c.j);
        if(c.merged)for(const j of c.merged)assign(j);
      }
    }
    const d=2.96-last.R.x+last.L.x;
    if(d>0&&!directed){
      const w=!L.ground[k]?1:!R.ground[k]?0:.5;
      last.L.x=clamp(last.L.x-d*w,.68,15.32-2.96);
      last.R.x=last.L.x+2.96;
      last.L.k=last.R.k=k;
    }
  }
}

// Keep the spring and the sustained air arm fixed. Resolve an isolated
// release only after the actual grips are known. Downstrokes depend on the
// available approach, upstrokes on the bounded visible departure corridor.
export function settleFlights(airs,tracks,preview,info){
  info.freeReleases=0;
  for(const a of airs){
    if(a.fixed||a.spring||a.sustain)continue;
    // Only preserve the rise if an independent guard actually took over.
    if(a.heldRise&&a.h===a.heldRise){
       const rail=tracks[a.h==='L'?'R':'L'],pos=frame(a.t);
       if(rail.slots[pos]?.some(c=>c.uncertain)&&!tracks[a.h].ground[pos+6])continue;
    }
    const k=frame(a.t),down=a.n.airDir?.startsWith('down');
    const count=down?18:Math.min(17,preview);
    if(count<6)continue;
    const busy=h=>{
      const t=tracks[h];
      let load=0;
      for(let i=3;i<=count;i++){
        const j=k+(down?-i:i);
        if(t.holdArm[j])load+=1.7;
        if(t.ground[j])load+=i>=6&&i<=13?1.4:.55;
      }
      return load;
    };
    const alt=a.h==='L'?'R':'L';
    if(busy(a.h)<=busy(alt)+1.7)continue;
    a.entry.hand=a.h=alt;
    a.entry.shortBadge=a.entry.badgeText=alt+(down?'↓':'↑');
    info.freeReleases++;
  }
}
