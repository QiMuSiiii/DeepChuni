import {linkedArc} from './orbit-path.mjs';
import {pressureSections,crossFeeds} from './pressure-sections.mjs';
import {splitFlicks,sideOf} from './split-flicks.mjs';
// Bimanual gestures. Recognition uses onset time, extents and visible
// neighbours only. Playback replaces motor targets before physical limits.
import {spanAt} from './group-planner.mjs';
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(x,y,u)=>x+u*(y-x);
const smooth=u=>{u=clamp(u,0,1);return u*u*(3-2*u)};
const time=k=>k*1000/120,frame=t=>Math.floor(t*.12+.000001),other=h=>h==='L'?'R':'L';
const hands=['L','R'],sign=h=>h==='L'?-1:1,center=n=>(n.l+n.r+1)/2,width=j=>j.n.r+1-j.n.l;
const life=j=>j.n.kind==='slide'||j.n.kind==='hold';
const style={fixedBrace:'守',press:'指压',counter:'对切',join:'并',palm:'掌',spread:'掌',rub:'搓',glide:'随',brush:'折',red:'滑',flick:'滑'};
const assigned=(j,h,kind,rank,row,unit=j.n.id+1)=>{
 if(!j.duet)j.duet={kind,rank,row,unit};
 j.h=j.entry.hand=j.owner=j.fixed=h;
};
function label(j,h,mode,ds,row,unit=j.duet?.unit??j.n.id+1){
 const e=j.entry,ids=ds.map(i=>h+(i+1)),tag=h+style[mode];
 Object.assign(e,{hand:h,primaryFinger:ids[0],fingers:ids,strikes:ids,
  isMultiFinger:ds.length>1,coordinated:true,control:mode,badgeText:tag,shortBadge:tag,
  actionId:unit,actionType:mode==='rub'?4:mode==='palm'||mode==='spread'?2:mode==='brush'||mode==='red'?3:1,
  gestureId:'g'+unit,gestures:[{id:'g'+unit,role:e.role,hand:h,control:mode}]});
 j.row=row;j.control=mode;j.digit=ds[0];j.owner=j.h=h;
}
function clear(tr,k){
 for(let i=0;i<5;i++)tr.pads[i][k]=undefined;
 tr.ground[k]=0;
}
function motor(tr,k,j,mode,x,row=0,shape=null){
 // A pad group has one motor command and one row. MCP separation is
 // maintained while neighbouring pads travel in the same direction.
 const z=tr.s,unit=j.duet?.unit??j.n.id+1;
 if(j.n.kind==='flick'){
   j.finalStroke20??={first:k,last:k,h:tr.h};
   j.finalStroke20.first=Math.min(j.finalStroke20.first,k);
   j.finalStroke20.last=Math.max(j.finalStroke20.last,k);
 }
 const grip=shape??{ds:[1,2],xs:[x-z*.245,x+z*.245]};
 const {ds,xs}=grip;
 clear(tr,k);
 tr.rock??=new Float32Array(tr.n);
 tr.rock[k]=grip.rock??(row?.117:-.018);
 tr.x[k]=clamp(grip.wrist??x+z*.68,.44,15.56);
 tr.z[k]=0;tr.ground[k]=1;
 for(let p=0;p<ds.length;p++){
   const d=ds[p],v=grip.vs?.[p]??(row?.638:d===0?.67:d===4?.456:.375);
   tr.pads[d][k]={j:grip.jobs?.[p]??j,x:xs[p],v,row:+(v>.5),control:mode,unit};
 }
 tr.forms[k]={mode,unit,ds,dots:xs,rigid:true,deck:row?.638:.375};
}
function prepareAir(a,rows,stats){
 const tracks=[];
 // Each sustained air window may contain sparse taps which borrow the
 // flying hand for one contact while the support stays on the ribbon.
 for(const air of a.airs){
  if(!air.sustain||!['airslide','airhold'].includes(air.n.kind)||air.read<190)continue;
  const list=[];
  let owner=air.h;
  for(const row of rows){
   if(row.t<air.t+180)continue;
   if(row.t>air.n.endMs-153)break;
   if(row.g.length!==1||row.g[0].n.kind!=='tap'||row.g[0].n.isEx||row.g[0].duet)continue;
   if(row.before<166||row.after<166||row.rails.length<1||row.rails.length>2)continue;
   const j=row.g[0],l=j.n.l,r=j.n.r+1,t=row.t;
   if(width(j)>4||row.rails.some(q=>q.n.endMs<t+106))continue;
   const strips=row.rails.map(q=>({j:q,span:spanAt(q.n,t,t+j.read)})).sort((u,v)=>u.span[0]-v.span[0]);
   if(strips.length===2){
    if(Math.abs(strips[0].span[1]-l)>.4||Math.abs(strips[1].span[0]-r)>.4||r-l>3.6)continue;
    if(!list.length&&t-air.t+166<=air.read)air.h=air.entry.hand=air.fixed=owner=air.x<=8?'L':'R';
   }else{
    const [u,v]=strips[0].span;
    if(r>u+.05&&l<v-.05)continue;
    if(Math.abs(j.x-air.x)>5.6||Math.min(Math.abs(r-u),Math.abs(l-v))<.1)continue;
    if(!list.length&&t-air.t+166<=air.read)air.h=air.entry.hand=air.fixed=owner=j.x<(u+v)*.5?'L':'R';
   }
   if(a.airs.some(q=>q!==air&&Math.abs(q.t-t)<123))continue;
   assigned(j,owner,'airDip',list.length,0);
   list.push({j,strips,air});
   stats.dips++;
  }
  if(list.length)tracks.push({air,list});
 }
 return tracks;
}
function enactAir(group,tr,stats,lead){
 const {air,list}=group,arm=tr[air.h],base=tr[other(air.h)];
 for(const [idx,dip] of list.entries()){
  const {j,strips}=dip;
  const k0=frame(j.t),start=Math.max(k0-Math.min(lead,18),0),end=Math.min(k0+17,arm.n-1);
  const x=clamp(j.x+.68*arm.s,.57,15.43);
  label(j,arm.h,'join',[1,2],0);
  const lo=k0-9,hi=k0+11;
  for(let k=start;k<=end;k++){
    const dt=k-k0;
    const w=dt< -3?smooth((k-start)/(k0-3-start)):dt>4?smooth((end-k)/(end-k0-4)):1;
    arm.x[k]=mix(arm.x[k],x,w);
    if(k<lo||k>hi)continue;
    if(dt>=0&&dt<2){motor(arm,k,j,'join',j.x);continue}
    clear(arm,k);
    const u=dt<0?-dt/9:(dt-1)/10;
    arm.z[k]=Math.min(arm.z[k]+2.5,Math.min(4.32,Math.max(0,u*4.55)));
    arm.dir[k]=dt<0?'down':'up';
  }
  if(strips.length===2){
    // Two wide sheets leave a temporary hole for a tap. Keep the tips on
    // opposite sides of the hole, including during the early judge window.
    const [a,b]=strips,h=base.h,z=base.s;
    const from=Math.max(k0-Math.min(lead,18),idx?Math.floor((k0+frame(list[idx-1].j.t))*.5):0);
    const next=list[idx+1]?.j;
    const until=Math.min(end,next&&next.t-j.t<=j.read?Math.floor((k0+frame(next.t))*.5)-1:end);
    for(let k=from;k<=until;k++){
      const t=time(k),left=spanAt(a.j.n,t,t+j.read),right=spanAt(b.j.n,t,t+j.read);
      const L=Math.min(j.n.l-.28,left[1]-.24),R=Math.max(j.n.r+1+.28,right[0]+.24);
      const mid=(L+R)/2,w=Math.min(2.255,(R-L)/2);
      const ds=[0,4],xs=[mid-z*w,mid+z*w],jobs=z>0?[a.j,b.j]:[b.j,a.j];
      motor(base,k,a.j,'spread',mid,1,{ds,xs,jobs,wrist:mid+z*.42,rock:.05,vs:[.78,.64]});
    }
  }else{
   const hold=strips[0].j;
   for(let k=start;k<=end;k++){
    const t=time(k),[l,r]=spanAt(hold.n,t,t+j.read);
    motor(base,k,hold,'glide',clamp(base.x[k]-base.s*.68,l+.45,r-.45),1);
   }
  }
 }
}
export function describeDuet(a,info){
 const stats=info.duet={dips:0,inverted:0,weaveTurns:0},rows=[],rails=[];
 let row;
 for(const j of a.jobs){
  if(!row||Math.abs(j.t-row.t)>.01){
   for(let i=rails.length-1;i>=0;i--)if(rails[i].n.endMs<=j.t+.01)rails.splice(i,1);
   const before=row?j.t-row.t:Infinity;
   if(row)row.after=before;
   row={t:j.t,g:[],rails:[...rails],before,after:Infinity,read:j.read,index:rows.length};
   rows.push(row);
  }
  row.g.push(j);if(life(j))rails.push(j);
 }
 const airAt=new Set(a.airs.map(j=>frame(j.t)));
 let ix=0,lock=-1;
 for(const r of rows){
   while(ix<a.airs.length&&a.airs[ix].t<=r.t+.1){const u=a.airs[ix++];if(u.sustain)lock=Math.max(lock,u.n.endMs)}
   r.air=airAt.has(frame(r.t))||lock>r.t+.01;
 }
 const returns20=returnStroke20(a,rows,stats);
 const railRuns20=railArc20(a,rows,stats);
 const splits20=pairedRub20(rows,stats),repeat20=doubleFlick20(a,rows,stats);
 repeat20.push(...airReturns20(a,rows,stats));
 const pairs20=motorPairs20(a,rows,stats);
 const palms19=prescore(rows,stats,a.pressureBook);

 const feeds=bridge19(a,rows,stats);
 const loops=turns19(a,rows,stats);
 const gold=diagonals19(a,rows,stats);
 const close19=posts19(a,rows,stats);
 const cloth19=wrap19(a,rows,stats);
 const twins=twinFlicks(a,rows,stats);
 const sheets=broadSheets(rows,a.airs,stats);
 const sky=prepareAir(a,rows,stats);
 const sweeps=traversals(rows,a.airs,stats);
 const rub=scrubs(rows,stats);
 const rush=rushing(rows,stats);
 const relay19=rallies19(a,rows,rush,stats);
 const strikes=pulses(rows,stats);
 strikes.push(...bothAvailable(rows,stats));strikes.sort((a,b)=>a.k-b.k);
 return {returns20,railRuns20,splits20,repeat20,pairs20,sky,rows,stats,sweeps,rub,strikes,rush,sheets,twins,palms19,feeds,loops,gold,close19,cloth19,relay19};
}
export function performDuet(d,tr,a,lead){
 if(!d)return;
 drawBeats(d.strikes,tr,lead);
 for(const s of d.rush){driveRush(s,tr,lead);prepareRush(s,tr,lead,a.jobs,d.stats)}
 for(const p of d.rub)drawScrub(p,tr,lead);
 for(const v of d.sweeps)drawTraverse(v,tr,lead);
 coupleFlicks(tr,a.jobs,lead,d.stats);
 for(const v of d.sheets)driveSheets(v,tr,lead);
 for(const v of d.twins)driveTwin(v,tr,lead);
 for(const v of d.sky)enactAir(v,tr,d.stats,lead);
 for(const p of connectPress20(d.palms19,tr,d.stats))fingerPulse(p,tr,lead);

 for(const v of d.feeds)drawBridge19(v,tr,lead);
 for(const p of d.loops)drawTurn19(p,tr,lead);
 for(const p of d.gold)goldDraw19(p,tr,lead);
 for(const v of d.close19)drawPosts19(v,tr,lead);
 for(const v of d.relay19)drawRally19(v,tr,lead);
 for(const v of d.cloth19)paintWrap19(v,tr,lead,d.stats);
 drawPairs20(d.pairs20,tr,lead);
 for(const p of d.splits20)pressRub20(p,tr,lead);
 for(const p of d.repeat20)drawDouble20(p,tr,lead);
 for(const v of d.railRuns20)drawArc20(v,tr,lead);
 for(const p of d.returns20)drawReturn20(p,tr,lead);
 const orbits=makeCircles20(a);
 for(const env of orbits)if(env.prev)env.prev.next=env;
 for(const env of orbits)circlePad20(env,tr,lead);
 d.stats.orbitArcs=orbits.filter(x=>x.arc).length;
 d.stats.orbits=orbits.filter(x=>x.done).length;
 finishFlicks20(tr,a.jobs,d.stats);
 keepRiseEnds(a,tr);
 reassignSingles20(a,tr,lead,d.stats);
}

// One hand owns the curving sustain. The free hand reaches around it,
// and can return via a directional AIR while the owner flicks back.
function traversals(rows,airs,stats){
 const moves=[];
 for(const [i,row]of rows.entries()){
  if(row.rails.length||row.g.length>2||row.read<175)continue;
  const j=row.g.find(t=>!t.duet&&t.n.kind==='slide'&&width(t)<=6.01);
  if(!j||row.g.some(t=>t!==j&&(!tap(t)||t.duet)))continue;
  const n=j.n,span=Math.min(n.endMs-row.t,row.read),dir=Math.sign(8-j.x);
  if(span<138||span>2500||!dir||Math.abs(j.x-8)<1.85)continue;
  const cut=row.t+row.read;
  const tests=(n.nodes??[]).filter(q=>q.ms<=cut);
  if(!tests.some(q=>(center(q)-j.x)*dir>=5.5&&dir*(center(q)-8)>=1.3))continue;
  const h=dir===1?'L':'R',free=other(h),side=[],exit=[];
  let valid=true,cross=false,back=false;
  for(let x=i;rows[x]&&rows[x].t<=n.endMs+.1;x++){
   const r=rows[x],t=r.t;
   const [l,u]=spanAt(n,t,cut),w=(l+u)*.5;
   if(t>cut)break;
   for(const v of r.g){
    if(v===j)continue;
    if(v.duet){valid=false;break}
    if(v.n.kind==='flick'&&Math.abs(t-n.endMs)<1.8&&v.n.r+1>=l-1&&v.n.l<=u+1){
      exit.push(v);back=true;continue;
    }
    if(!tap(v)||Math.abs(v.x-w)<2.85){valid=false;break}
    if((w-v.x)*dir>2.8)cross=true;
    side.push(v);
   }
  }
  if(!valid||!cross||side.length<1||exit.length>1)continue;
  if(side.some((u,i)=>i&&u.t-side[i-1].t<103))continue;
  const at=airs.filter(q=>q.t<=cut&&Math.abs(q.t-n.endMs)<1.2&&
   side.some(v=>v.n.id===q.n.parentId||Math.abs(q.x-v.x)<1.2&&Math.abs(v.t-q.t)<1.2));
  if(at.length&&at.some(q=>q.n.airDir?.startsWith('up')&&((dir>0&&q.n.airDir.endsWith('left'))||(dir<0&&q.n.airDir.endsWith('right')))))continue;
  assigned(j,h,'traverse',0,0);
  for(const [r,v] of side.entries())lockShot(v,free,'assist',r,1,v.n.id+1);
  for(const q of at)q.fixed=q.entry.hand=q.h=free;
  if(exit.length){
   const z=exit[0];assigned(z,h,'return',0,0);
   z.slash=-dir;z.precision=false;
  }
  stats.traverse=(stats.traverse??0)+1;stats.returns=(stats.returns??0)+ +back;
  moves.push({j,h,dir,side,exit,at,cut});
 }
 return moves;
}
// Reconsider a late independent head only at the last in-strip sample.
// Keep the original hand and the existing free-hand landing. The same
// constant-width path test distinguishes a return from a level takeoff.
function thinEnd(j,arm,free,k,rise=null){
 const n=j.n,cut=time(k)+j.read,w=width(j);
 if(j.read<175||k<1||k>=arm.n||k!==frame(n.endMs)||n.endMs>cut||j.h!==arm.h||
    j.fork||w<1||w>6.01||!n.nodes?.length)return false;
 if(arm.ground[k]||arm.forms[k]||arm.soft?.[k]||!freeGap19(arm,k,k+1,new Set())||
    free.soft?.[k]||free.reserved?.[k]||free.holdArm?.[k]||free.returnArc?.[k])return false;
 // Leave the normal two-frame lift before another independent attack.
 for(let b=k+1;b<=k+2&&b<arm.n;b++){
   if(arm.slots[b].some(c=>c.on&&c.j!==j)||arm.pads.some(p=>p[b]&&p[b].j!==j))return false;
 }
 const slot=free.slots[k][0],q=slot?.j;
 if(free.slots[k].length!==1||!slot.on||slot.merged?.length||!tap(q)||q.duet||
    q.h!==free.h||q.t>cut||!same(q.t,n.endMs)||q.group?.g?.length!==1||
    q.sweep||q.stroke||q.run||q.follow||q.coast||q.rail)return false;
 const [l,r]=spanAt(n,time(k),cut),end=n.nodes.at(-1);
 if(end.ms>cut||!same(end.ms,n.endMs))return false;
 // Adjacent half-open intervals are fine. Overlap is not an independent key.
 const separate=free.s>0?q.n.l>=Math.max(r,end.r+1):q.n.r+1<=Math.min(l,end.l);
 if(!separate||Math.abs(q.x-(l+r)/2)<2.85)return false;
 if(arm.pads.some(p=>p[k-1]&&p[k-1].x>=q.n.l&&p[k-1].x<q.n.r+1))return false;
 if(free.pads.some(p=>p[k-1]||p[k]&&p[k].j!==q)||
    !free.pads.some(p=>p[k]?.j===q&&p[k].x>=q.n.l&&p[k].x<q.n.r+1))return false;
 let x=center(n),d=0,turns=0,reach=0;
 for(const p of n.nodes){
   if(p.ms>cut||p.r+1-p.l!==w)return false;
   const dx=Math.sign(center(p)-x);
   if(dx&&d&&dx!==d)turns++;
   if(dx)d=dx;
   x=center(p);
   reach=Math.max(reach,(center(n)-x)*arm.s);
 }
 if(reach<5.5||!arm.pads.some(p=>p[k-1]?.j===j&&p[k-1].x>=l&&p[k-1].x<r))return false;
 const air=q.group.a??[];
 if(!rise)return !air.length&&turns===1&&d===arm.s&&Math.abs(x-center(n))<w;
 const before=n.nodes.at(-2);
 return before&&before.ms<=time(k-1)&&before.l===end.l&&before.r===end.r&&
   air.length===1&&air[0]===rise.n&&rise.h===arm.h&&turns===0&&
   d===-arm.s&&same(l,end.l)&&same(r,end.r+1);
}

// A plateau into its own vertical AIR needs no new stroke. Retain the
// already seated finger on an otherwise empty final frame, then release.
function keepRiseEnds(a,tr){
 const rises=new Map();
 for(const u of a.airs)if(u.n.kind==='air'&&u.n.airDir==='up'&&!u.sustain)
   rises.set(u.n.parentId,u);
 if(!rises.size)return;
 for(const j of a.jobs){
   if(j.n.kind!=='slide'||j.duet||j.rail||j.coast||j.sweep||j.stroke||j.releaseAt||j.runOut||j.gateEnd)continue;
   const rise=rises.get(j.n.id),k=frame(j.n.endMs);
   if(!rise||j.stop!==k-1||!same(rise.t,j.n.endMs))continue;
   const arm=tr[j.h];
   if(!thinEnd(j,arm,tr[other(j.h)],k,rise))continue;
   const [l,r]=spanAt(j.n,time(k),time(k)+j.read);
   for(const p of arm.pads){
     const prev=p[k-1];
     if(prev?.j!==j||prev.x<l||prev.x>=r)continue;
     p[k]={...prev,head:null};
   }
   arm.ground[k]=1;
   arm.z[k]=0;
 }
}
function drawTraverse(v,tr,lead){
 const {j,h,dir,side,at,exit,cut}=v,arm=tr[h],free=tr[other(h)],n=j.n,start=frame(j.t);
 const stop=Math.min(frame(n.endMs),arm.n-1);
 label(j,h,'glide',[1,2],0);
 const wx=j.x+dir*Math.min(1.85,width(j)*.32)+arm.s*.62;
 let first=start;
 while(first>0&&first>start-Math.min(lead,23)&&!arm.ground[first-1])first--;
 for(let p=first;p<start;p++)arm.x[p]=mix(arm.x[p],wx,smooth((p-first+1)/(start-first+1)));
 // Only sample the rest of the strip when a separate figure has not
 // appeared in the visible part. Keep any other hold on its real hand.
 const toward=k=>spanAt(n,time(k),time(k)+j.read);
 const endx=exit[0]?.x??0;
 for(let k=start;k<=stop;k++){
   if(time(k)>cut&&tr.L.slots[k].concat(tr.R.slots[k]).some(c=>c.j!==j&&c.j.duet?.kind!=='assist')){
     if(exit.length||!thinEnd(j,arm,free,k))break;
   }
   const [l,r]=toward(k),x0=(l+r)*.5;
   let x=x0;
   if(k<=start+9&&r-l>3.7)x+=dir*Math.min(1.85,(r-l)*.32)*(1-(k-start)/10);
   if(exit.length&&k>=stop-7)x=clamp(mix(x,endx+dir*1.01,smooth(1-(stop-k)/8)),l+.28,r-.28);
   motor(arm,k,j,'glide',x,0,{ds:[1,2],xs:[x-arm.s*.24,x+arm.s*.24],wrist:x+arm.s*.62,rock:-.105,vs:[.342,.342]});
   if(k>start+2&&k<stop-1&&!free.pads.some(p=>p[k]&&p[k].j!==j))clear(free,k);
 }
 const events=side.map((job,i)=>({r:{g:[job],rails:[],t:job.t,before:job.t-j.t||175,index:i},rank:i,kind:'assist',row:1,palm:false,h:free.h,x:job.x,k:frame(job.t)}));
 drawBeats(events,tr,lead);
 if(exit.length){
   const f=exit[0],k0=frame(f.t),sx=f.x+dir*.96;
   label(f,h,'flick',[1,2],0);
   const count=Math.min(7,arm.n-k0-1);
   for(let m=0;m<=count;m++)motor(arm,k0+m,f,'flick',sx-dir*m*.327,0);
   if(at.length){
    const dx=clamp((dir>0?11.2:4.8)-free.x[k0+2],-7.3,7.3);
    const origin=free.x[k0+2];
    for(let b=3;b<=23&&k0+b<arm.n;b++){
      const k=k0+b;
      if(free.pads.some(p=>p[k]&&p[k].j!==f&&p[k].j!==j))break;
      clear(free,k);
      free.dir[k]=at[0].n.airDir;
      free.x[k]=origin+dx*smooth((b-2)/21);
      free.z[k]=Math.max(free.z[k],4.45*Math.sin(Math.PI*(b-2)/22));
    }
   }
 }
}


// A scrub is one continuous wrist action. Re-arming comes from the real
// moving fingers crossing pads. No tick or touch is injected.
function scrubs(rows,stats){
 const out=[];
 const take=(jobs,h,kind,dir)=>{
  const unit=jobs[0].n.id+1;
  for(const [p,j]of jobs.entries())lockShot(j,h,kind,p,0,unit);
  out.push({jobs,h,kind,dir});
  stats[kind]=(stats[kind]??0)+jobs.length;
 };
 // A yellow anchor and expanding red jack on the same flank. The
 // opposite anchor can occur on exactly the final red pulse.
 for(const [i,a]of rows.entries()){
  if(a.rails.length||a.read<163||a.g.length>2)continue;
  const head=a.g.find(j=>!j.duet&&tap(j)&&j.n.isEx&&width(j)<=6);
  if(!head)continue;
  const dir=head.n.l===0?1:head.n.r===15?-1:0;
  if(!dir)continue;
  const part=[head];
  let dt=0;
  for(let m=i+1;m<rows.length;m++){
   const r=rows[m],last=part.at(-1);
   if(!dt)dt=r.before;
   if(r.before<25||r.before>65.9||Math.abs(dt-r.before)>2.5||r.rails.length||r.g.length>2)break;
   const j=r.g.find(u=>!u.duet&&tap(u)&&!u.n.isEx&&(dir>0?u.n.l===0:u.n.r===15));
   if(!j||width(j)<width(last)+.5||width(j)>width(last)+4.5)break;
   if(r.g.length===2&&r.g.some(q=>q!==j&&(!q.n.isEx||dir*(q.x-j.x)<=0)))break;
   part.push(j);
  }
  if(part.length>=4&&part[3].t-a.t<=a.read)take(part,dir===1?'L':'R','rake',dir);
 }
 // Pure EX runs. Accept slow as well as dense pulses when the same
 // usable lane interval remains, and stop at the first non-yellow group.
 const ex=r=>fresh(r)&&!r.air&&r.g.length<=2&&r.g.every(j=>j.n.isEx&&width(j)>=2.9);
 for(let i=0;i<rows.length;i++){
  const r=rows[i];if(!ex(r)||r.read<143)continue;
  const groups={L:[],R:[]};let end=i;
  for(;end<rows.length&&ex(rows[end]);end++){
   const a=rows[end];
   if(end>i&&a.before>160)break;
   const later=a.g.map(j=>j.x<8?'L':'R');
   if(later.length===2&&later[0]===later[1])break;
   const aligned=a.g.every((j,t)=>{
    const prior=groups[later[t]].at(-1);
    if(!prior)return true;
    return j.t-prior.t<=172&&Math.min(prior.n.r,j.n.r)+1-Math.max(prior.n.l,j.n.l)>=2.8&&Math.abs(prior.x-j.x)<=3.25;
   });
   if(!aligned)break;
   for(const [z,j]of a.g.entries())groups[later[z]].push(j);
  }
  if(end<=i)continue;
  for(const h of hands){
   const a=groups[h];if(a.length<4||a[3].t-a[0].t>r.read)continue;
   take(a,h,'exRub',h==='L'?1:-1);
  }
  i=end-1;
 }
 return out;
}
function drawScrub(p,tr,lead){
 const {h,dir,jobs,kind}=p,arm=tr[h],start=frame(jobs[0].t),end=frame(jobs.at(-1).t);
 const isRed=kind==='rake';
 const first=jobs[0],unit=first.n.id+1;
 let idx=0;
 const init=j=>clamp(j.x,j.n.l+1.2,j.n.r+1-1.2);
 for(const j of jobs)label(j,h,'rub',[1,2],0,unit);
 const through=isRed?1:3;
 for(let k=start;k<=Math.min(end+through,arm.n-1);k++){
  if(k>end&&arm.pads.some(v=>v[k]&&v[k].j.t>jobs.at(-1).t+.01))break;
  while(idx+1<jobs.length&&frame(jobs[idx+1].t)<=k)idx++;
  const j=jobs[idx],b=jobs[idx+1],age=k-start;
  const phase=b?clamp((k-frame(j.t))/(frame(b.t)-frame(j.t)),0,1):0;
  // An expanding span can be played with one comfortable glide across
  // the interior. Each new column is crossed near its red pulse.
  let x;
  if(isRed){
    const distance=2.797+idx+phase+(b?0:(k-frame(j.t))*.167);
    x=dir>0?distance:16-distance;
  }else{
    const w=Math.min(1.14,(width(j)-1.1)*.37);
    const cx=mix(init(j),b?init(b):init(j),smooth(phase));
    x=cx-dir*w*Math.cos(Math.PI*(age+1)/8.75);
  }
  motor(arm,k,j,'rub',x,0,{ds:[1,2],xs:[x-arm.s*.236,x+arm.s*.236],wrist:x+arm.s*.68,rock:-.012,vs:[.38,.38]});
 }
 // Withdraw at the boundary. Remaining contacts on this same hand are
 // not extended into the judgement window of the next red head.
 for(let k=end+through+1;k<Math.min(arm.n,end+8);k++){
   if(arm.pads.some(v=>v[k]&&v[k].j.duet?.unit!==unit))break;
   if(arm.pads.some(v=>v[k]))clear(arm,k);
 }
}


const tap=j=>j.n.kind==='tap';
const fresh=(row)=>row&&!row.rails.length&&row.g.length&&row.g.every(j=>!j.duet&&tap(j));
const mainTap=r=>r.g.find(j=>!j.n.isEx)??r.g[0];
const same=(a,b)=>Math.abs(a-b)<.01;
function beat(r){
 if(r.g.length===1)return r.g[0].x;
 const a=r.g[0],b=r.g.at(-1);
 return (a.n.r+1+b.n.l)*.5;
}
function simple(r){
 if(!fresh(r)||r.g.length>3)return false;
 const gap=r.g.at(-1).n.l-r.g[0].n.r-1;
 return gap<=2.85&&r.g.every(j=>width(j)>=1.75);
}
function lockShot(j,h,kind,rank,row,unit){
 assigned(j,h,kind,rank,row,unit);
 j.follow=null;j.sweep=null;j.stroke=null;j.run=null;j.coast=0;j.rail=null;j.step=0;
 j.runIn=j.runOut=j.releaseAt=j.brick=j.slash=0;
 j.role=j.entry.role=kind==='rake'||kind==='exRub'?'TAP_SLIDE':kind==='jack'||kind==='cluster'?'PALM':'TAP';
 j.beat=kind==='jack'||kind==='cluster'?'palm':'join';
}
function pulses(g,stats){
 const out=[];
 const push=(r,h,kind,rank,x,palm,row=+(h==='L'))=>{
  const unit=r.g[0].n.id+1;
  for(const j of r.g)lockShot(j,h,kind,rank,row,unit);
  const item={r,h,kind,rank,x,palm,row,k:frame(r.t)};
  out.push(item);stats[kind]=(stats[kind]??0)+1;
 };
 // A stationary red pulse is the clock. Adjacent yellow decorations can
 // share its open hand. At most one motor stroke per beat.
 for(let i=0;i<g.length;i++){
  const a=g[i];if(!simple(a)||a.air||a.read<163)continue;
  const m=mainTap(a);if(m.n.isEx||width(m)>8)continue;
  const v=r=>simple(r)&&!r.air&&r.g.length<3&&
    r.g.some(j=>!j.n.isEx&&Math.abs(j.x-m.x)<.42)&&
    r.g.every(j=>!j.n.isEx?Math.abs(j.x-m.x)<.42:Math.min(m.n.l-j.n.r-1,j.n.l-m.n.r-1)<1&&Math.abs(m.x-j.x)<6);
  let b=i+1;const gap=g[b]?.t-a.t;
  if(!(gap>=49&&gap<=101&&gap*3<=a.read))continue;
  for(;b<g.length&&Math.abs(g[b].before-gap)<2.7&&v(g[b]);b++);
  if(b-i<4)continue;
  const start=m.x<8?'L':'R';
  for(let t=i;t<b;t++){
   const r=g[t],h=(t-i)%2?other(start):start;
   const y=r.g.find(j=>j.n.isEx),near=m.x>=8?-1:1;
   const x=m.x+(y?Math.sign(y.x-m.x):near)*Math.min(width(m)*.5-.41,1.30);
   push(r,h,'jack',t-i,x,true);
  }
  i=b-1;
 }
 // Constant-tempo alternating trajectories. A pair or compact triple has
 // one centre and one clock. No division at the centre line or an overlap.
 for(let i=0;i+3<g.length;i++){
  const a=g[i];if(!simple(a)||a.air)continue;
  const gap=g[i+1].t-a.t;
  if(!(gap>=46&&gap<=130&&3*gap<=a.read))continue;
  const ok=(q,b=0)=>simple(q)&&!q.air&&(b||Math.abs(q.before-gap)<2.4);
  const pair=r=>r.g.length>1;
  if(!ok(g[i+1])||!ok(g[i+2])||!ok(g[i+3]))continue;
  const anchor=beat(a),reply=beat(g[i+1]);
  const sync=Math.abs(anchor-reply);
  const two=pair(a)!==pair(g[i+1]);
  if(two&&(pair(a)!==pair(g[i+2])||pair(g[i+1])!==pair(g[i+3])))continue;
  const groupType=two?'cluster':'duplex';
  const rowOK=(t)=>{
    const q=g[t],prev=g[t-2];
    if(!ok(q))return false;
    const d=Math.abs(beat(q)-beat(prev));
    const adj=beat(q)-beat(g[t-1]),last=beat(g[t-1])-beat(prev);
    if(two&&pair(prev)!==pair(q))return false;
    if(!two&&pair(prev)!==pair(q)){
      if(q.g.some(j=>!j.n.isEx)||q.g.length>2)return false;
    }
    // Protect a rapid tap sweep or a wide reset into a fresh phrase.
    const crosses=t>=i+3&&(beat(g[t-2])-beat(g[t-3]))*(beat(g[t])-beat(g[t-1]))<=0;
    if(d>Math.max(4.18,gap*.052)||!crosses&&!two&&Math.abs(adj)>1.25&&Math.abs(last)>1.25&&adj*last>0&&d>3.48)return false;
    return true;
  };
  if(!rowOK(i+2)||!rowOK(i+3))continue;
  if(sync<.6&&Math.abs(beat(g[i+2])-beat(g[i+3]))<1&&!two)continue;
  // The phase is selected from geometry, the learned prior and the two
  // most recent strike centres, without looking up an ID or chart level.
  const first=g.slice(i,i+4);
  if(first.every(r=>r.g.every(j=>j.n.isEx)))continue;
  if(gap<67&&!two&&first.some(r=>r.g.some(j=>j.n.kind==='tap'&&j.stroke?.mode==='rub')))continue;
  if(gap>108&&!two&&(i+5>=g.length||5*gap>a.read||!rowOK(i+4)||!rowOK(i+5)))continue;
  let score=(reply-anchor)*.78+(beat(g[i+3])-beat(g[i+2]))*.26;
  for(let z=0;z<4;z++){
   for(const j of first[z].g){
    const prob=j.p?.handProbs?.[1];
    if(z===0&&Number.isFinite(prob))score+=(.5-prob)*1.03/first[z].g.length;
   }
  }
  // An outgoing ribbon can strand its owner on the other side. The
  // assisting hand is free to enter the figure and keep that phase.
  const ending=i?g[i-1].g.concat(g[i-1].rails).find(j=>life(j)&&j.n.endMs<=a.t+.1&&j.n.endMs>a.t-109):null;
  if(ending){
    const [ll,rr]=spanAt(ending.n,ending.n.endMs,a.t);
    const h=ending.h,x=(ll+rr)*.5;
    if(Math.abs(x-anchor)>5.6&&Math.abs(x-reply)+2<Math.abs(x-anchor))score=h==='L'?-5:5;
  }
  const old=g[i-1]?.g[0],past=g[i-2]?.g[0];
  // The single and double voices can cross to the opposite side. When
  // the previous group leaves one palm stranded, preserve the rhythm
  // instead of forcing the same wrist to jump on the next subdivision.
  const split=two&&old?.duet?.kind==='cluster'&&past?.duet?.kind==='cluster'&&
    old.h!==past.h&&Math.abs(a.before-gap)<2.6&&pair(g[i-1])!==pair(a)&&
    pair(g[i-2])===pair(a)&&Math.abs(beat(g[i-1])-anchor)>gap*.104&&
    Math.abs(beat(g[i-2])-anchor)<gap*.211;
  const start=split?past.h:score>=0?'L':'R';
  if(split&&!pair(a)){
    const prev=out.at(-2);
    if(prev&&prev.r===g[i-2]&&!prev.palm)prev.x+=Math.sign(anchor-prev.x)*Math.min(width(past)*.35,1.19);
  }
  let b=i+2;
  while(b<g.length&&rowOK(b))b++;
  if(b-i<4)continue;
  let phase=0;
  for(let t=i;t<b;t++){
   const r=g[t],h=(t-i)%2?other(start):start;
   const x=beat(r)+(split&&t===i&&!pair(a)?Math.sign(beat(g[i-2])-anchor)*Math.min(width(a.g[0])*.36,1.25):0);
   if(t>i){
    const order=(h==='L'?-1:1)*(x-beat(g[t-1]));
    if(order<-1.6)stats.inverted++;
    if(Math.abs(order)>1.6&&phase&&Math.sign(order)!==phase)stats.weaveTurns++;
    if(Math.abs(order)>1.6)phase=Math.sign(order);
   }
   push(r,h,groupType,t-i,x,pair(r));
  }
  i=b-1;
 }
 // Reachable single-arm eighth notes interleaved with a separate edge
 // pulse. Keep the same coupled contact throughout the repeated run.
 for(let i=0;i<g.length;i++){
  const a=g[i];if(!simple(a)||a.air||a.g.length>1||width(a.g[0])<7||a.read<190)continue;
  const m=a.g[0],h=m.n.l>=3?'R':m.n.r<13?'L':null;if(!h)continue;
  const v=g[i+1],b=g[i+2];
  if(!simple(v)||!simple(b)||v.air||b.air||b.t-a.t>143||b.t-a.t<95||b.t-a.t>a.read||
    v.g.length!==1||b.g.length!==1||!inside(m,b.g[0])||inside(m,v.g[0])||width(b.g[0])>6)continue;
  if(v.g[0].n.l<m.n.r+1&&v.g[0].n.r+1>m.n.l)continue;
  const x=b.g[0].x;
  push(a,h,'eighth',0,x,false);
  push(v,other(h),'eighth',0,v.g[0].x,false);
  push(b,h,'eighth',1,x,false);
  i+=2;
 }
 return out.sort((a,b)=>a.k-b.k);
}
function inside(a,b){return b.n.l>=a.n.l&&b.n.r<=a.n.r}
function palmShape(r,h,x,row,wide){
 const z=sign(h),s=r.g.length>1;
 const gap=r.g.at(-1).n.l-r.g[0].n.r-1;
 const d=Math.max(wide?1.25:1.05,s?gap*.5+.29:0);
 const ds=[1,2,3,4],xs=ds.map((_,p)=>x+z*d*(2*p/3-1));
 const jobs=xs.map(v=>r.g.find(j=>v>=j.n.l&&v<=j.n.r+1)??mainTap(r));
 return {ds,xs,wrist:x,jobs,rock:row?.195:-.184,vs:ds.map((_,i)=>row?.70:i===3?.438:.32)};
}
function drawBeats(group,tracks,lead){
 const last={L:null,R:null};
 for(const a of group){
  const {r,h,x,k,palm,row,kind}=a,z=sign(h),arm=tracks[h],j=mainTap(r),mode=palm?'palm':'join';
  let shape=palm?palmShape(r,h,x,row,kind==='jack'):
   {ds:[1,2],xs:[x-z*.256,x+z*.256],wrist:x+z*.6,rock:row?.16:-.138,vs:row?[.676,.676]:[.328,.328]};
  const p=last[h],wx=clamp(shape.wrist,.44,15.56);
  a.stop=Math.min(k+2,arm.n-1);a.wx=wx;a.rock=shape.rock;
  const rooted=p&&p.kind===kind&&a.k-p.k<=Math.min(lead+4,31)&&!r.rails.length&&p.r.index>=r.index-3&&a.rank>p.rank&&freeGap19(arm,p.stop+1,k,new Set([...p.r.g,...r.g]));
  for(const item of r.g)label(item,h,mode,shape.ds,row);
  // Release the whole unit, move the forearm during the empty beat and
  // return with the same motor. The unused hand never snaps back to rest.
  if(rooted){
   for(let b=p.stop+1;b<k;b++){
    const u=(b-p.stop)/(k-p.stop);
    clear(arm,b);arm.x[b]=mix(p.wx,wx,smooth(u));
    arm.rock[b]=mix(p.rock,shape.rock,smooth(u));
    arm.z[b]=(.24+.245*+(kind==='jack'||kind==='cluster'))*Math.sin(Math.PI*u);
   }
  }else{
   const n=Math.min(k,lead,22);
   let start=k-n;for(let b=k-1;b>=k-n;b--)if(arm.ground[b]){start=b+1;break}
   for(let b=k-1;b>=start;b--){
    if(arm.ground[b])break;
    const u=smooth(1-(k-b)/(k-start+1));
    arm.x[b]=mix(arm.x[b],wx,u);
    arm.rock??=new Float32Array(arm.n);arm.rock[b]=mix(arm.rock[b],shape.rock,u);
   }
  }
  for(let b=k;b<=a.stop;b++)motor(arm,b,j,mode,x,row,shape);
  last[h]=a;
 }
}


// Ascending and descending rails of short red notes and FLICKs. Clear a
// stroke once, glide through the far edge, and let the other arm prepare
// the independent chord or the next rail.
function rushing(rows,stats){
 const moves=[];let prev;
 for(let i=0;i<rows.length;i++){
  const a=rows[i],candidate=r=>r&&!r.rails.length&&r.g.length===1&&!r.g[0].duet&&r.g[0].flow!=='circle'&&
   (tap(r.g[0])||r.g[0].n.kind==='flick');
  if(!candidate(a)||a.read<90||!candidate(rows[i+1])||a.after>67.1)continue;
  const j=a.g[0],dir=Math.sign(rows[i+1].g[0].x-j.x);
  if(!dir||Math.abs(rows[i+1].g[0].x-j.x)>4.2)continue;
  const chain=[j];
  for(let z=i+1;z<rows.length;z++){
   const r=rows[z];if(!candidate(r)||r.before<7||r.before>67.2||r.before>a.after*1.57)break;
   const v=r.g[0],p=chain.at(-1),dx=(v.x-p.x)*dir;
   if(dx<.7||dx>4.72||Math.max(v.n.l-p.n.r,p.n.l-v.n.r)>2.02)break;
   if(v.n.isEx&&width(v)>width(p)+3)break;
   if(r.t>j.t+a.read)break;
   chain.push(v);
  }
  if(chain.length<3||chain[2].t-j.t>a.read)continue;
  // Preserve the ownership of a visible full red stream and its companion.
  if(chain.some(v=>v.duet||v.redPartner||v.flow==='red'||v.flow==='redBeat'))continue;
  if(chain.length<=4&&chain.every(v=>tap(v)&&!v.n.isEx)&&a.after>=33)continue;
  if(a.air&&a.g[0].n.kind!=='tap'||a.rails.length)continue;
  const end=chain.at(-1),reach=(end.x-j.x)*dir;
  const flick=chain.some(u=>u.n.kind==='flick');
  if(!flick&&chain.length>=3&&chain.length<=4&&j.stroke?.mode==='red'&&width(j)<2.5)continue;
  if(reach<5.6||!flick&&reach<7.7&&chain.length<5||
    chain.some(j=>j.stroke?.mode==='rub'||j.duet))continue;
  const priorGap=prev?(prev.end.t-prev.j.t)/Math.max(1,prev.chain.length-1):0;
  const restart=chain.length>=6&&j.n.isEx&&end.n.isEx&&a.after<24&&reach>=7&&(priorGap>a.after*1.55||prev?.dir!==dir);
  const past=!restart&&prev&&prev.end.t+219>=j.t?prev:null;
  let h=j.x<8?'L':'R';
  if(past&&Math.abs(past.end.x-j.x)>6.2&&j.t-past.end.t<205)h=other(past.h);
  else if(past&&Math.abs(past.end.x-j.x)<3.3&&past.release)h=past.h;
  else if(!restart&&(j.stroke?.mode==='red'||j.flow==='outward'))h=j.h;
  const next=rows[i+chain.length];
  // Do not cut a physically easy reversal or a simultaneous ribbon.
  if(next&&next.t<=j.t+a.read&&next.t-end.t<61&&next.g.length===1&&Math.abs(next.g[0].x-end.x)<=4.5&&
     (next.g[0].x-end.x)*dir<0&&next.g[0].stroke?.id&&next.g[0].stroke?.id===end.stroke?.id)continue;
  const reset=next&&next.t<=j.t+a.read&&simple(next)&&!next.air&&next.t-end.t>=43&&next.t-end.t<111&&Math.abs(beat(next)-end.x)>6;
  const unit=j.n.id+1;
  for(const [p,u]of chain.entries()){
   lockShot(u,h,'rush',p,+(h==='L'),unit);
   u.entry.role=u.role=u.n.kind==='flick'?'FLICK':'TAP_SLIDE';
   u.beat=false;
  }
  const v={h,j,end,chain,dir,unit,flick};
  if(reset){
   v.release=next;
   const after=rows[next.index+1],n=after?.g[0],gap=after?.t-next.t;
   // The traversing hand is already at the next single's flank.
   // The opposite palm should not leap back off a distant chord.
   if(chain.length>=5&&next.g.length===2&&next.g.every(w=>w.n.isEx)&&
     next.t-j.t<=j.read&&after&&after.t<=j.t+j.read&&after.g.length===1&&
     !after.rails.length&&!after.air&&gap>=52&&gap<=100&&tap(n)&&!n.n.isEx&&
     !n.duet&&width(n)>=2.8&&Math.abs(n.x-end.x)<5.2&&Math.abs(n.x-beat(next))>6.9){
     lockShot(n,h,'receive',1,+(h==='L'),n.n.id+1);
     v.second=after;
   }
   const f=other(h);
   for(const u of next.g)lockShot(u,f,'receive',0,+(f==='L'),next.g[0].n.id+1);
  }
  stats.rush=(stats.rush??0)+1;
  moves.push(v);prev=v;i+=chain.length-1;
 }
 return moves;
}
function driveRush(s,tr,lead){
 const {h,j,end,chain,dir,unit,flick}=s,arm=tr[h],z=arm.s,start=frame(j.t),stop=frame(end.t);
 const deck=+(h==='L'),mode=flick?'flick':'red',y=deck?.647:.347;
 const sens=clamp((end.x-j.x)*dir/(stop-start),.08,.583);
 const reach=(end.x-j.x)*dir;
 const d1=Math.min(1.08,width(j)*.32,Math.max(0,(reach-sens*(stop-start))*.34));
 const first=j.x+dir*d1,ds=[2,3];
 let firstMove=start;
 while(firstMove>0&&start-firstMove<Math.min(lead,22)&&!arm.ground[firstMove-1])firstMove--;
 const approach=firstMove<start?arm.x[firstMove]:first;
 for(let k=firstMove;k<start;k++){
  arm.x[k]=mix(approach,first-dir*.45,smooth((k-firstMove)/(start-firstMove)));
  arm.rock??=new Float32Array(arm.n);arm.rock[k]=mix(arm.rock[k],deck?.137:-.12,smooth((k-firstMove)/(start-firstMove)));
 }
 let idx=0;
 for(const q of chain)label(q,h,q.n.kind==='flick'?'flick':'red',ds,deck,unit);
 const tail=Math.min(6,Math.max(2,Math.ceil((reach-d1-sens*(stop-start)+.4)/sens)));
 for(let k=start;k<=Math.min(stop+tail,arm.n-1);k++){
   while(idx+1<chain.length&&k>=frame(chain[idx+1].t))idx++;
   const q=chain[idx];
   if(k>stop&&arm.pads.some(a=>a[k]&&a[k].j.t>end.t+.1))break;
   const x=clamp(first+dir*Math.min(reach-d1+Math.min(width(end)*.36,.95),sens*(k-start)),.43,15.57);
   motor(arm,k,q,q.n.kind==='flick'?'flick':'red',x,deck,
    {ds,xs:[x-z*.229,x+z*.229],wrist:x,vs:[y,y],rock:deck?.137:-.12});
 }
 if(s.release){
  const r=s.release,b=other(h);
  drawBeats([{r,h:b,kind:'receive',rank:0,row:+(b==='L'),x:beat(r),palm:r.g.length>1,k:frame(r.t)}],tr,lead);
  if(s.second){
    const rr=s.second,p=rr.g[0],x=p.x+Math.sign(beat(r)-p.x)*Math.min(1,width(p)*.24);
    drawBeats([{r:rr,h,kind:'receive',rank:1,row:+(h==='L'),x,palm:false,k:frame(rr.t)}],tr,lead);
  }
 }
}


// Resolve residual FLICK and sustained glissando contacts as coupled
// fingers even when the earlier grip pass had a one-finger fallback.
const root=[-1.52,-1.02,-.34,.34,1.02];
const reach=[1.22,.88,.88,.88,.88];
function coupleFlicks(tracks,jobs,lead,stats){
 const seen=new Set();
 for(const h of hands){
  const tr=tracks[h],z=tr.s,arr=tr.pads;
  tr.rock??=new Float32Array(tr.n);
  for(let k=0;k<tr.n;k++){
   let tag=false;
   for(let p=0;p<5&&!tag;p++)tag=arr[p][k]?.j.n.kind==='flick';
   if(!tag)continue;
   let chosen=[],other=[],ids=[],x=0;
   for(let p=0;p<5;p++){
    const a=arr[p][k];if(!a)continue;
    if(a.j.n.kind!=='flick'){other.push(p);continue}
    if(!ids.includes(a.j))ids.push(a.j);
    x+=a.x;chosen.push(p);
   }
   if(ids.every(j=>['return','rush','fullBlade'].includes(j.duet?.kind)))continue;
   const base=ids[0],a=arr[chosen[0]][k],f=tr.forms[k];
   const current=tr.x[k],wide=ids.length>1&&Math.max(...ids.map(j=>j.x))-Math.min(...ids.map(j=>j.x))>1.42;
   x=clamp(x/chosen.length,.46,15.54);
   // Keep a physically moving coupled blade. Lock it throughout its
   // series, including the touch at each new key.
   const key=base.stroke??base,prior=key.f18;
   let ds,tipXs,wx;
   let unit=prior?.unit??a.unit??base.n.id+1;
   const deck=prior?.deck??+(a.v>.5),row=deck?.632:.38;
   const split=prior?prior.ds.length===4:wide;
   if(split&&![1,2,3,4].some(i=>other.includes(i))){
     const cells=ids.slice().sort((a,b)=>a.x-b.x);
     const l=Math.min(...chosen.map(d=>arr[d][k].x)),r=Math.max(...chosen.map(d=>arr[d][k].x));
     const span=clamp((r-l)*.5,1.02,1.74);ds=[1,2,3,4];
     tipXs=ds.map((d,i)=>x+z*span*(i*2/3-1));wx=x;
   }else{
    let low=Infinity;
    for(const p of [1,2,3]){
     const tail=p+1;
     const rest=(root[p]+root[tail])*.5;
     const wx0=clamp(x-z*rest,.42,15.58);
     if(split||other.includes(p)||other.includes(tail)||prior&&
         (prior.ds[0]!==p||prior.ds.length!==2))continue;
     let conflicts=0;
     if(!prior)for(let u=k+1;u<=Math.min(base.stop,k+lead,k+9);u++)
       for(const d of [p,tail])if(arr[d][u]&&arr[d][u].j.n.kind!=='flick')conflicts++;
     let loss=conflicts*15+Math.abs(current-wx0)+(p===3?.18:0)-
       (chosen.includes(p)?1:0)-(chosen.includes(tail)?1:0);
     if(loss<low){low=loss;ds=[p,tail];wx=wx0}
    }
    if(!ds){
      // A bar or a different incoming action owns the old pair. Decline
      // the infeasible contact instead of overwriting or rotating fingers.
      for(const i of chosen)arr[i][k]=undefined;
      tr.forms[k]=undefined;
      tr.ground[k]=Number(other.length>0);
      stats.busyFlickFrames=(stats.busyFlickFrames??0)+1;
      continue;
    }
    tipXs=[x-z*.245,x+z*.245];
   }
   // Reserve the other sustain when it can reach from this wrist.
   let l=.42,r=15.58;
   for(const i of other){
    const u=arr[i][k].x-z*root[i];
    l=Math.max(l,u-reach[i]);r=Math.min(r,u+reach[i]);
   }
   if(l<=r)wx=clamp(wx,l,r);
   if(other.length&&l>r)wx=mix(current,wx,.39);
   if(!prior){
    const n=Math.min(k,lead,8);
    for(let q=k-1;q>=k-n;q--){
     if(tr.ground[q])break;
     tr.x[q]=mix(tr.x[q],wx,smooth(1-(k-q)/(n+1)));
    }
   }
   for(const p of chosen)arr[p][k]=undefined;
   for(const [idx,i]of ds.entries()){
     const m=tipXs[idx],j=ids.reduce((a,b)=>Math.abs(a.x-m)<=Math.abs(b.x-m)?a:b);
     arr[i][k]={j,x:m,v:i===4&&!deck?.455:row,row:deck,control:split?'palm':'flick',unit};
   }
   if(!other.length)tr.rock[k]=deck?.093:-.04;
   tr.x[k]=wx;tr.ground[k]=1;
   tr.forms[k]={mode:split?'palm':'flick',unit,ds,dots:tipXs,rigid:true,deck:row};
   for(const j of ids){
    if(!seen.has(j)){
     label(j,h,split?'palm':'flick',ds,deck,unit);seen.add(j);
    }
    j.precision=false;
   }
   key.f18={ds,unit,deck};
   stats.flickFrames=(stats.flickFrames??0)+1;
  }
 }
 stats.flicks=seen.size;
}


// A long series of broad flicks drawn across a pair of sustained ribbons
// is played by the moving ribbon grips. There is no additional strike.
function broadSheets(rows,airs,stats){
 const out=[];
 for(let i=0;i<rows.length;i++){
   const a=rows[i],start=a.g.filter(j=>j.n.kind==='slide'&&width(j)>=6);
   if(start.length!==2||a.rails.length||a.read<170||a.g.some(j=>j.duet||j.n.kind!=='slide'&&!j.n.isEx))continue;
   const [l,r]=start,end=Math.min(l.n.endMs,r.n.endMs);
   if(end-a.t<180)continue;
   const bands=[],sides=[];
   for(let m=i+1;m<rows.length;m++){
    const u=rows[m];if(u.t>end+.01)break;
    if(u.g.some(j=>j.duet||width(j)<10||!(j.n.kind==='flick'||tap(j)&&j.n.isEx)))break;
    if(u.g.length!==1)break;
    const j=u.g[0];bands.push(j);
    if(j.n.kind==='flick')sides.push(j);
   }
   if(sides.length<3||sides[2].t-sides[0].t>261)continue;
   const startAt=Math.max(a.t,sides[2].t-Math.min(540,a.read)+8);
   const close=bands.at(-1).t;
   if((end-close>180&&end<=a.t+a.read)||width(sides[0])<12)continue;
   const finish=Math.min(end,close+60);
   const at=airs.filter(q=>Math.abs(q.t-end)<1&&q.n.airDir?.startsWith('up'));
   const lead=spanAt(l.n,startAt+Math.min(181,a.read),startAt+a.read);
   const leadR=spanAt(r.n,startAt+Math.min(181,a.read),startAt+a.read);
   const support=lead[0]+lead[1]<=leadR[0]+leadR[1]?[l,r]:[r,l];
   const pair=support.map(q=>1+q.n.id);
   for(const [z,j]of bands.entries()){
     const h=z%2?'L':'R',id=+(h==='R');
     assigned(j,h,'sheets',z,id,pair[id]);
     j.precision=false;
   }
   if(startAt===a.t)for(const [idx,u]of support.entries())assigned(u,hands[idx],'sheetsBase',0,idx,pair[idx]);
   for(const q of at)q.h=q.entry.hand=q.fixed=q.x<8?'L':'R';
   out.push({a,startAt,finish,bands,support,pair,at});
   stats.sheetFlicks=(stats.sheetFlicks??0)+sides.length;
 }
 return out;
}
function driveSheets(v,tr,lead){
 const {a,startAt,finish,bands,support,pair,at}=v;
 const start=frame(startAt),end=frame(finish),ds=[1,2];
 const ctrl='rub';
 for(const j of bands)label(j,j.h,ctrl,ds,+(j.h==='R'));
 for(const [i,j] of support.entries())if(startAt===a.t)label(j,hands[i],ctrl,ds,i,pair[i]);
 for(const h of hands){
   const arm=tr[h],s=arm.s,d=+(h==='R'),base=support[d],unit=pair[d];
   let ptr=-1;
   for(let k=start;k<=end;k++){
    const t=time(k),cut=t+a.read;
    const bands0=spanAt(support[0].n,t,cut),bands1=spanAt(support[1].n,t,cut);
    const low=bands0[0]+bands0[1]<=bands1[0]+bands1[1];
    const [left,right]=(low!==!!d)?bands0:bands1;
    const width=right-left;
    const spread=clamp((width-.95)/2,.22,1.14);
    const cx=clamp(8+s*5.32,left+spread+.37,right-spread-.37);
    const age=k-start;
    const x=clamp(cx+spread*Math.sin(age*Math.PI/8.6+d*Math.PI*.5),left+.30,right-.30);
    while(ptr+1<bands.length&&frame(bands[ptr+1].t)<=k)ptr++;
    const now=ptr>=0&&bands[ptr].h===h?bands[ptr]:base;
    motor(arm,k,now,ctrl,x,d,{ds,xs:[x-s*.248,x+s*.248],wrist:x+s*.57,rock:d?.082:-.036,vs:d?[.637,.637]:[.38,.38]});
    for(const i of ds)arm.pads[i][k].unit=unit;
    if(k===start)for(let p=1;p<Math.min(lead,14)&&p<=k;p++){
     if(arm.ground[k-p])break;
     arm.x[k-p]=mix(arm.x[k-p],arm.x[k],smooth(1-p/14));
    }
   }
   if(at.length&&end+21<arm.n)for(let b=1;b<=21;b++){
    const k=end+b;if(arm.ground[k]&&arm.pads.some(p=>p[k]&&p[k].j.t>finish+.1))break;
    clear(arm,k);
    arm.dir[k]=s<0?'upleft':'upright';
    arm.x[k]=clamp(arm.x[end]+s*1.8*smooth(b/16),.62,15.38);
    arm.z[k]=Math.max(arm.z[k],4.55*Math.sin(Math.PI*b/22));
   }
 }
}
// A pair of outgoing sheets may collapse at the opposite end of the
// next rush. Bring down the free airborne hand before the last support
// tick and let the striking arm travel towards the new head in the air.
function prepareRush(s,tr,lead,all,stats){
 const {j,h}=s,arm=tr[h],base=tr[other(h)],k=frame(j.t);
 if(k<30||lead<22||j.read<165||!s.flick||width(j)>5)return;
 const bars=all.filter(v=>v.n.kind==='slide'&&v.t<j.t-160&&Math.abs(v.n.endMs-j.t)<2);
 if(!bars.length||bars.length>2)return;
 if(!bars.some(b=>Math.abs(b.n.ms-j.t)>500))return;
 const x=j.x;
 if(bars.some(b=>{
  const [l,r]=spanAt(b.n,j.t,j.t+1);return Math.abs((l+r)*.5-x)<5}))return;
 if(all.some(q=>q!==j&&(q.t<j.t&&q.t>j.t-163||q.t<j.t&&life(q)&&!bars.includes(q)&&q.n.endMs>j.t-141)))return;
 stats.sweepPreparation=(stats.sweepPreparation??0)+1;
 const start=k-18,from=arm.x[start],target=clamp(j.x-.14*s.dir,.6,15.4);
 for(let b=start;b<k;b++){
   const u=b-start,t=time(b);
   const spans=bars.map(o=>({j:o,p:spanAt(o.n,t,t+j.read)})).sort((a,b)=>a.p[0]-b.p[0]);
   const lo=spans[0],hi=spans.at(-1),join=(lo.p[1]+hi.p[0])*.5;
   let left=clamp(join-.44,lo.p[0]+.32,lo.p[1]-.32),right=clamp(join+.44,hi.p[0]+.32,hi.p[1]-.32);
   if(left>right)[left,right]=[right,left];
   const cx=(left+right)*.5;
   const shape={ds:[1,2],xs:base.s>0?[left,right]:[right,left],jobs:base.s>0?[lo.j,hi.j]:[hi.j,lo.j],wrist:cx+base.s*.65,vs:[.42,.42]};
   motor(base,b,lo.j,'glide',cx,0,shape);
   clear(arm,b);
   arm.x[b]=mix(from,target,smooth(u/15));
   arm.z[b]=Math.max(0,4.05*Math.sin(Math.PI*u/18));arm.dir[b]=arm.s<0?'upleft':'upright';
 }
}


function twinFlicks(a,rows,stats){
 const byId=new Map(a.jobs.map(j=>[j.n.id,j])),hits=[];
 for(const run of splitFlicks(a.rows.flatMap(r=>r.g.concat(r.a)))){
   const list=run.map(n=>byId.get(n.id));
   if(list[0].read<run[3].ms-run[0].ms||list.some(j=>!j||j.duet))continue;
   const group={};
   for(const h of hands){
    const z=list.filter(j=>sideOf(j.n)===h),unit=z[0].n.id+1;
    for(const [idx,j]of z.entries()){
      lockShot(j,h,'twin',idx,+(h==='R'),unit);
      j.role=j.entry.role='FLICK';j.precision=false;
    }
    group[h]=z;
   }
   hits.push(group);stats.twinFlicks=(stats.twinFlicks??0)+list.length;
 }
 return hits;
}
function driveTwin(pair,tr,lead){
 for(const h of hands){
  const jobs=pair[h],a=tr[h],j=jobs[0],unit=j.duet.unit;
  const start=frame(j.t),end=frame(jobs.at(-1).t),ds=[1,2],row=+(h==='R'),s=a.s;
  const half=clamp((jobs[1].t-j.t)*.12,9.6,15.2);
  let pos=0;
  for(const q of jobs)label(q,h,'rub',ds,row,unit);
  for(let k=start;k<=Math.min(a.n-1,end+4);k++){
    if(k>end&&a.pads.some(p=>p[k]?.j.t>jobs.at(-1).t+.1))break;
    while(pos+1<jobs.length&&frame(jobs[pos+1].t)<=k)pos++;
    const q=jobs[pos],nx=jobs[pos+1];
    const mid=nx?mix(q.x,nx.x,smooth((k-frame(q.t))/(frame(nx.t)-frame(q.t)))):q.x;
    const radius=Math.min(1.32,(width(q)-1.07)*.40);
    const x=clamp(mid+s*radius*Math.sin((k-start)*Math.PI/half-.72),q.n.l+.36,q.n.r+.64);
    motor(a,k,q,'rub',x,row,{ds,xs:[x-s*.248,x+s*.248],wrist:x+s*.57,rock:row?.073:-.052,vs:row?[.637,.637]:[.37,.37]});
    if(k===start){
      const n=Math.min(k,lead,14),target=a.x[k]-s*.38;
      for(let u=1;u<=n&&!a.ground[k-u];u++)a.x[k-u]=mix(a.x[k-u],target,smooth(1-u/(n+1)));
    }
  }
 }
}


// Repeated wide brick rows need two hands. Keep adjacent pairs together
// and move each whole contact with its arm. Never reassign a held strip.
function bothAvailable(g,stats){
 const out=[];
 for(let i=0;i<g.length;i++){
   const a=g[i];if(!fresh(a)||a.air||a.g.length<2||a.g.length>4||a.read<145)continue;
   const x=a.g[0].n.l,y=a.g.at(-1).n.r+1;
   if(y-x<8.5||a.g.some(q=>width(q)<1.95))continue;
   if(a.g.length===2&&a.g[1].n.l-a.g[0].n.r-1<2.5)continue;
   const v=r=>r&&r.g.length>=2&&r.g.length<=4&&r.g.every(j=>tap(j))&&!r.air&&!r.rails.length;
   if(!((a.before<=183&&v(g[i-1]))||(a.after<=Math.min(183,a.read)&&v(g[i+1]))))continue;
   let cost=1e3,L,R;
   for(let m=1;m<a.g.length;m++){
    const b=a.g.slice(0,m),c=a.g.slice(m);
    if([b,c].some(p=>p.length>3||p.at(-1).n.l-p[0].n.r-1>2.8))continue;
    const u=beat({g:b}),w=beat({g:c});
    if(w-u<2.7)continue;
    const s=Math.abs((u+w)*.5-8)+.12*(Math.abs(u-4)+Math.abs(w-12))+.048*(c.length-b.length)**2;
    if(s<cost){cost=s;L=b;R=c}
   }
   if(!L)continue;
   for(const [id,p] of [L,R].entries()){
     const h=hands[id],unit=p[0].n.id+1,r={...a,g:p};
     for(const j of p)lockShot(j,h,'balanced',i,id,unit);
     out.push({r,h,kind:'balanced',rank:i,x:beat(r),palm:p.length>1,row:id,k:frame(r.t)});
   }
   stats.balanced=(stats.balanced??0)+1;
 }
 return out;
}


// A separate motor action for every struck column. The two active
// digits alternate in time, never issue a simultaneous spread command.
function prescore(rows,stats,book){
 const plan=[];
 const selected=pressureSections(rows);
 // Distinct columns returning to the same four-key stations. Yellow
 // outriggers need fresh strikes too if the next reds do not overlap.
 // Keep this observation out of the red-only reference and its labels.
 const used=new Set();
 for(const f of selected)for(let i=f.start;i<=f.end;i++)used.add(i);
 for(let i=0;i+4<rows.length;i++){
   const r=rows[i],gap=r.after;
   if(r.g.length!==2||!r.g.every(q=>q.n.isEx)||gap<52||gap>91||gap*4>r.read)continue;
   const ok=(v,index)=>{
     if(!v||v.air||used.has(v.index)||v.rails.length||v.g.length!==2||
       (index&&Math.abs(v.before-gap)>1.8))return false;
     const x=index%2?6:2;
     return v.g.every((q,z)=>!q.duet&&tap(q)&&!!q.n.isEx===(index%2===0)&&
       Math.abs(width(q)-4)<.51&&Math.abs(q.x-(z?16-x:x))<.65);
   };
   if(!rows.slice(i,i+5).every(ok))continue;
   let end=i+4;while(ok(rows[end+1],end+1-i))end++;
   selected.push({start:i,end,kind:'counter',dt:gap,wings:true});
   for(let j=i;j<=end;j++)used.add(j);
   i=end;
 }
 selected.sort((a,b)=>a.start-b.start);
 for(const f of selected){
  const seq=rows.slice(f.start,f.end+1);
  const L=f.kind==='four'?f.g.slice(0,2):seq.map(x=>x.g[0]);
  const R=f.kind==='four'?f.g.slice(2):seq.map(x=>x.g[1]);
  const pair={kind:f.kind,a:f.start,b:f.end,d:f.dir,dt:f.dt,mixed:!!f.mixed};
  let ok=true;
  for(const [slot,js] of [L,R].entries()){
   const h=hands[slot],z=sign(h),pts=[];
   for(let i=0;i<js.length;i++){
    const j=js[i],alt=i?js[i-1]:js[1],lo=j.x<alt.x?j:alt,hi=j.x<alt.x?alt:j;
    const l=Math.min(lo.n.r+1,hi.n.l),r=Math.max(lo.n.r+1,hi.n.l);
    const seam=(l+r)/2;
    const out=(j.x-alt.x)*z>0,digit=out?3:1;
    const aim=clamp((j===lo?Math.min(l-.47,seam-.98):Math.max(r+.47,seam+.98)),j.n.l+.32,j.n.r+.68);
    const base=seam+.34*z,rad=digit===1?-1.02:.34;
    const wx=clamp(base,aim-z*rad-.815,aim-z*rad+.815);
    if(wx<.2||wx>15.8||i&&digit===pts.at(-1).digit){ok=false;break}
    pts.push({j,k:frame(j.t),aim,wx,digit});
   }
   pair[h]=pts.sort((a,b)=>a.k-b.k);
  }
  const second=plan.at(-1)?.mixed&&plan.at(-1).b+1===f.start&&f.kind==='four';
  if(book&&!f.wings){
    const ids=seq.flatMap(r=>r.g.map(j=>j.n.id));
    if(second&&book.at(-1)?.kind===7){
      book.at(-1).ids.push(...ids);book.at(-1).planned&&=ok;
    }else book.push({kind:f.mixed?7:f.kind==='four'?1:2,planned:ok,ids});
  }
  if(!ok)continue;
  for(const h of hands){
   for(const [idx,p] of pair[h].entries()){
    const j=p.j;
    lockShot(j,h,f.kind,idx,0,j.n.id+1);
    if(f.mixed||second)j.pressIntro=true;
    j.beat=null;j.redPartner=null;j.flow='keyPress';j.fixed=h;
    j.role=j.entry.role='TAP';j.digit=p.digit;
    j.gateEnd=false;j.swoop=null;
   }
  }
  plan.push(pair);stats[f.kind]=(stats[f.kind]||0)+1;
 }
 return plan;
}
// Two consecutive independent stairs can share stable neutral wrists.
// Require both hands to be physically available over the entire join.
function connectPress20(list,tr,stats){
 const out=[];
 for(const v of list){
   const u=out.at(-1);
   if(u?.kind!=='four'||v.kind!=='four'||u.b+1!==v.a||u.d!==v.d||
      u.L.length!==2||Math.abs(v.dt-u.dt)>Math.max(3,.09*u.dt)){out.push(v);continue}
   const z={kind:'four',L:[...u.L,...v.L],R:[...u.R,...v.R],a:u.a,b:v.b,d:u.d,dt:u.dt};
   const total=z.L.concat(z.R).sort((a,b)=>a.k-b.k);
   const head=total[0].j,tail=total.at(-1).j;
   if(tail.t>head.t+head.read||Math.abs(total[4].j.t-total[3].j.t-u.dt)>Math.max(3,u.dt*.13)){
      out.push(v);continue;
   }
   const owned=new Set(total.map(p=>p.j));
   let ok=true;
   const wrists={};
   for(const h of hands){
     const arm=tr[h],s=sign(h),seq=z[h];
     let lo=.44,hi=15.56;
     for(const {aim,digit}of seq){
       const center=aim-s*(digit===1?-1.02:.34);
       lo=Math.max(lo,center-.815);hi=Math.min(hi,center+.815);
     }
     if(lo>hi){ok=false;break}
     wrists[h]=(lo+hi)/2;
     for(let k=seq[0].k;k<=seq.at(-1).k;k++)if(arm.reserved?.[k]||arm.holdArm?.[k]||
        arm.pads.some(p=>p[k]&&!owned.has(p[k].j))||arm.slots[k].some(p=>!owned.has(p.j))){ok=false;break}
   }
   if(!ok){out.push(v);continue}
   for(const h of hands)for(const p of z[h])p.wx=wrists[h];
   out[out.length-1]=z;
   stats.joinedPress=(stats.joinedPress||0)+1;
 }
 return out;
}
function fingerPulse(pair,tr,lead){
 for(const h of hands){
  const hand=tr[h],steps=pair[h],first=steps[0],last=steps.at(-1);
  hand.rock??=new Float32Array(hand.n);
  const labelMode=pair.kind==='counter'?'counter':'press';
  const allowed=k=>hand.pads.every(p=>!p[k]||p[k].j.duet?.kind===pair.kind);
  let b=first.k;
  while(b>0&&first.k-b<Math.min(lead,19)&&!hand.ground[b-1]&&!hand.reserved?.[b-1]&&allowed(b-1))b--;
  const start=hand.x[b],startY=hand.rock[b];
  const depth=-.041;
  for(let i=b;i<first.k;i++){
    const u=smooth((i-b+1)/Math.max(1,first.k-b));
    hand.x[i]=mix(start,first.wx,u);
    hand.rock[i]=mix(startY,depth,u);
    if(i>=first.k-3)hand.z[i]=Math.min(hand.z[i],(first.k-i)*.18);
  }
  for(const [i,p]of steps.entries()){
    const {j,wx,k,aim,digit}=p,previous=steps[i-1];
    if(previous){
     for(let d=previous.end+1;d<k;d++){
      const u=(d-previous.end)/(k-previous.end);
      clear(hand,d);hand.x[d]=mix(previous.wx,wx,smooth(u));hand.rock[d]=depth;
      hand.z[d]=.047*Math.sin(Math.PI*u);
      hand.forms[d]=undefined;
     }
    }
    const ds=[digit];label(j,h,labelMode,ds,0,j.n.id+1);
    const e=j.entry;
    e.isMultiFinger=false;e.coordinated=false;e.actionType=0;e.assistFinger=null;
    e.badgeText=e.shortBadge=h+(digit+1);
    p.end=Math.min(k+2,(steps[i+1]?.k??hand.n)-2);
    for(let d=k;d<=p.end;d++){
     motor(hand,d,j,labelMode,aim,0,{ds,xs:[aim],vs:[digit===1?.362:.396],wrist:wx,rock:depth});
    }
  }
  // Release through the fingertips. Keep a small palm arc near a repeated figure.
  for(let k=last.end+1;k<=Math.min(last.end+3,hand.n-1)&&!hand.ground[k];k++){
   const u=(k-last.end)/4;
   hand.x[k]=mix(last.wx,hand.x[k],smooth(u));
   hand.rock[k]=mix(depth,hand.rock[k],u);
  }
 }
}


// The outgoing flick, its landing on a rail and the return run share
// one moving hand. The opposite airborne hand traverses above it.
const lay19=(a,j,h,kind,u,idx=0)=>{
 lockShot(j,h,kind,idx,+(h==='L'),u??j.n.id+1);
 j.beat=false;j.redPartner=null;j.gateEnd=false;j.duet.kind=kind;
 j.role=j.entry.role=life(j)?j.n.kind.toUpperCase():j.n.kind==='flick'?'FLICK':'TAP';
 for(const e of a.airs)if(e.n.parentId===j.n.id){
   e.h=e.fixed=e.entry.hand=h;e.preferred=h;
 }
};
function skyLock19(j,h){
 j.h=j.fixed=j.entry.hand=h;j.preferred=h;
}
function bridge19(a,rows,stats){
 const groups=[];
 for(const v of crossFeeds(rows,a.airs)){
   const {r,b,seq,rail:bar,owner:h,partner:y,s,hint,clap}=v;
   const support=[],back=[],tail=[],stop=bar.n.endMs,sight=bar.read;
   for(let i=b+1;i<rows.length;i++){
    const p=rows[i];if(p.t>Math.min(stop+180,Math.max(bar.t+sight,stop+Math.min(sight,165)))||p.g.length!==1)break;
    if(p.t<stop-.1&&p.t>r.t+r.read)break;
    const j=p.g[0];if(!tap(j)||j.duet)break;
    if(p.t<stop-4){
     if((j.x-8)*s>=.1||p.rails.some(x=>x!==bar))break;
     support.push(j);
    }else if(!back.length?Math.abs(p.t-stop)<=18:
       p.t-back.at(-1).t<75&&(back.at(-1).x-j.x)*s>.45){
     if(!j.n.isEx)break;back.push(j);
    }else break;
   }
   if(!support.length||support.length>2)continue;
   if(bar.t+bar.read>=stop&&back.length<3)back.length=0;
   const u=seq[0].n.id+1;
   for(const [d,j]of seq.entries())lay19(a,j,h,'feed',u,d);
   lay19(a,clap,y,'loft');skyLock19(hint,y);lay19(a,bar,h,'land',u);
   for(const [d,j]of support.entries())lay19(a,j,y,'reach',null,d);
   for(const [d,j]of back.entries())lay19(a,j,h,'unwind',u,d);
   groups.push({...v,support,back,tail});
 }
 stats.crossFeeds=groups.length;return groups;
}
function aim19(hand,k,j,type,x,low=false,shift=0,width=.265){
 const d=hand.s,y=low?.67:.344,ds=[2,3];
 x=clamp(x,.34,15.66);
 motor(hand,k,j,type,x,+low,{ds,xs:[x-d*width,x+d*width],wrist:clamp(x+shift,.28,15.72),vs:[y,y],rock:low?.132:-.081});
}
function approach19(arm,k,wx,lead,depth=0){
 let b=k;
 while(b>0&&k-b<Math.min(lead,21)&&!arm.ground[b-1])b--;
 if(b===k)return;
 const origin=arm.x[b];arm.rock??=new Float64Array(arm.n);
 const v=arm.rock[b];
 for(let j=b;j<k;j++){
  const u=smooth((j-b+1)/(k-b+1));
  arm.x[j]=mix(origin,wx,u);arm.rock[j]=mix(v,depth,u);
 }
}
function stroke19(arm,chain,{low=false,mode='red',begin=frame(chain[0].t),end=frame(chain.at(-1).t),path=null,span=.258}={}){
 const unit=chain[0].duet.unit;
 for(const j of chain)label(j,arm.h,j.n.kind==='flick'?'flick':mode,[2,3],+low,unit);
 let m=0;
 for(let k=begin;k<=end&&k<arm.n;k++){
  while(m+1<chain.length&&frame(chain[m+1].t)<=k)m++;
  const j=chain[m],next=chain[m+1],p=frame(j.t),q=next?frame(next.t):0;
  const x=path?path(k,j,m):next?mix(j.x,next.x,clamp((k-p)/Math.max(1,q-p),0,1)):j.x;
  aim19(arm,k,j,j.n.kind==='flick'?'flick':mode,x,low,0,span);
 }
}
function solid19(a,j,start,end,low=false){
 const n=j.n;
 label(j,a.h,'glide',[2,3],+low);
 for(let k=start;k<end;k++){
   const [l,r]=spanAt(n,time(k),time(k)+j.read);
   aim19(a,k,j,'glide',(l+r)/2,low);
 }
}
function fly19(arm,start,stop,x1,x2,dir,hold=4.82){
 if(stop-start<3)return;
 for(let k=start+1;k<stop;k++){
   const u=(k-start)/(stop-start);
   clear(arm,k);arm.dir[k]=dir;
   arm.x[k]=mix(x1,x2,smooth(u));
   arm.z[k]=Math.max(0,Math.min((k-start)*.70,(stop-k)*.607,hold));
 }
}
function drawBridge19(v,tr,lead){
 const {seq,rail:j,support,clap,s,back,owner:h,partner:y,hint}=v;
 const first=seq[0],arm=tr[h],free=tr[y];
 const start=frame(first.t),land=frame(j.t),stop=frame(j.n.endMs);
 const a=first.x-s*.40,b=j.x;
 approach19(arm,start,a,lead,-.08);approach19(free,start,clap.x,lead,.135);
 stroke19(arm,seq,{mode:'flick',end:land-1,path:k=>mix(a,b,(k-start)/Math.max(1,land-start))});
 solid19(arm,j,land,stop);
 label(clap,y,'join',[2,3],1);
 for(let k=start;k<start+2;k++)aim19(free,k,clap,'join',clap.x,true);
 let prev=clap;
 for(const q of support){
   const k=frame(q.t);
   fly19(free,frame(prev.t)+1,k,prev.x,q.x,hint.n.airDir);
   label(q,y,'join',[2,3],1);
   for(let d=k;d<k+2;d++)aim19(free,d,q,'join',q.x,true);
   prev=q;
 }
 const rep=frame(prev.t),horizon=prev.t+prev.read;
 let next=rep+29;
 for(let k=rep+3;k<Math.min(free.n,rep+38)&&time(k)<=horizon;k++){
   if(free.pads.some(p=>p[k]&&p[k].j!==prev&&p[k].j!==j&&!back.includes(p[k].j))){next=k;break}
 }
 next=Math.min(next,free.n-1);
 const x=free.ground[next]?free.x[next]:8+5.3*s;
 fly19(free,rep+1,next,prev.x,x,s>0?'upright':'upleft');
 if(back.length>=2){
  const last=back.at(-1),to=frame(last.t);
  stroke19(arm,back,{mode:'red',begin:stop,end:to+1,path:k=>mix(back[0].x+s*.32,last.x-s*.54,(k-stop)/(to-stop+1))});
 }
}


// After a FLICK return, the other hand may carry two SLIDEs across
// the deck. Reserve only the isolated answer at their common release.
function turnExitTap(tail,next,last,landing,arrive,airs,s){
 if(!landing||arrive.length!==2||tail.g.length!==4||tail.rails.length||
    last.n.kind!=='flick'||!next||next.t+75>tail.t+tail.read||
    next.t-tail.t<235||next.g.length!==1||next.rails.length||next.air||next.after<75)return;
 const j=next.g[0],cut=tail.t+tail.read;
 if(!tap(j)||j.n.isEx||width(j)<2||width(j)>5||j.fixed||j.duet||j.flow||j.stroke||
    j.sweep||j.follow||j.rail||j.fork||j.airSeat||j.run||j.coast||j.redPartner||
    j.entry.gestureId||j.entry.gestures?.length||s*(j.x-8)<2||
    Math.abs(j.x-last.x)>(next.t-tail.t-65)*.058)return;
 for(const bar of arrive){
   if(bar.n.kind!=='slide'||Math.abs(bar.n.endMs-next.t)>.1||
      Math.abs(bar.x-landing.x)>1||s*(bar.x-8)<3)return;
   const [l,r]=spanAt(bar.n,next.t,cut);
   if(s>0?r>6||j.n.l-r<4:l<10||l-j.n.r-1<4)return;
 }
 // The station's down arrow is allowed. No borrowing from a live AIR.
 if(airs.some(e=>e.t<=next.t+75&&(e.t>=tail.t-.01||
    e.sustain&&e.n.endMs>tail.t+.01)&&!(Math.abs(e.t-tail.t)<.01&&
    !e.sustain&&!e.spring&&e.n.parentId===landing.n.id&&e.n.airDir?.startsWith('down'))))return;
 return j;
}
// Preserve the side which began a broad out-and-back stroke. A station
// on the other side, or the lift ending in that station, is a separate job.
function turns19(a,rows,stats){
 const result=[];
 for(let i=0;i+5<rows.length;i++){
  const r=rows[i];
  if(r.read<178||!r.g.length||r.rails.length>2||r.g.length>5)continue;
  const first=r.g.find(q=>(!q.duet||q.duet?.kind==='turn')&&(q.n.kind==='flick'||q.n.kind==='tap'&&q.n.isEx)&&Math.abs(q.x-8)>=5.35&&width(q)<=3.6);
  if(!first)continue;
  const s=first.x<8?1:-1,h=s===1?'L':'R',y=other(h);
  const chain=[first],speed=rows[i+1].t-r.t;let turns=0,count=0;
  if(speed<14||speed>57)continue;
  const held=r.rails.concat(r.g.filter(life));
  const paired=r.g.filter(q=>q!==first&&tap(q));
  if(paired.some(q=>q.duet||(q.x-first.x)*s<4)||held.some(q=>q.duet||(q.x-first.x)*s<4))continue;
  for(let b=i+1;b<rows.length&&b<=i+28;b++){
   const row=rows[b],prior=chain.at(-1);
   if(row.t-prior.t>speed*1.29||row.t-prior.t<speed*.72||!turns&&row.t>r.t+r.read||turns&&row.t>chain[turns].t+chain[turns].read)break;
   const options=row.g.filter(v=>!v.duet&&(v.n.kind==='flick'||tap(v))&&width(v)<=4.05);
   const ds=(turns?-s:s);
   const q=options.find(v=>(v.x-prior.x)*ds>.58&&(v.x-prior.x)*ds<4.3);
   if(!q&&turns)break;
   if(!q&&(chain.length<4||s*(prior.x-first.x)<7))break;
   const next=q||options.find(v=>(prior.x-v.x)*s>.57&&(prior.x-v.x)*s<4.3);
   if(!next||row.g.length>1&&(!turns&&!q||(next.x-first.x)*s>2.4))break;
   if(!q){turns=chain.length-1;if(row.t>r.t+r.read)break}
   if(next.n.kind==='flick')count++;
   chain.push(next);
   if(turns&&s*(next.x-first.x)<=.6)break;
  }
  if(!turns||turns<3||count<2||turns+3>chain.length||Math.abs(chain.at(-1).x-first.x)>2.65)continue;
  const bearing=a.airs.filter(e=>Math.abs(e.t-r.t)<1&&e.n.kind!=='crush');
  if(!bearing.length&&!held.length&&!paired.length&&!(first.n.isEx&&chain.filter(q=>q.n.kind==='flick').length>=3))continue;
  if(chain.slice(1).some(q=>q.duet))continue;
  const id=first.n.id+1;
  for(const [n,j]of chain.entries())lay19(a,j,h,'turn',id,n);
  for(const j of paired)lay19(a,j,y,'loft',paired[0].n.id+1);
  for(const e of bearing)skyLock19(e,e.n.parentId===first.n.id?h:y);
  for(const j of held){if(!j.duet)lay19(a,j,y,'station')}
  const tail=rows[i+chain.length-1],arrive=tail.g.filter(q=>life(q)&&Math.abs(q.x-first.x)>6&&q.n.endMs-q.t>80);
  const landing=tail.g.find(q=>q!==chain.at(-1)&&tap(q)&&Math.abs(q.x-first.x)>6);
  if(landing&&arrive.length){lay19(a,landing,y,'station');for(const bar of arrive)lay19(a,bar,y,'station')}
  const answer=turnExitTap(tail,rows[i+chain.length],chain.at(-1),landing,arrive,a.airs,s);
  if(answer){
    assigned(answer,h,'turnExit',0,0);
    const finger=h+'3';
    Object.assign(answer.entry,{primaryFinger:finger,assistFinger:null,fingers:[finger],
      strikes:[finger],shortBadge:finger,badgeText:finger});
    stats.turnExits=(stats.turnExits??0)+1;
  }
  result.push({chain,h,y,s,turns,paired,held,bearing,arrive,landing});
  i+=chain.length-2;
 }
 stats.longTurns=result.length;
 return result;
}
function drawTurn19(p,tr,lead){
 const {chain,h,y,s,turns,paired,held,bearing,arrive,landing}=p,arm=tr[h],side=tr[y];
 const start=frame(chain[0].t),end=frame(chain.at(-1).t),top=frame(chain[turns].t);
 const x0=chain[0].x-s*.5,x1=chain[turns].x+s*.12,x2=chain.at(-1).x-s*.38;
 approach19(arm,start,x0,lead,.13);
 const mode=chain.some(j=>j.n.kind==='flick')?'flick':'red';
 stroke19(arm,chain,{low:true,mode,end:end+1,path:k=>k<=top?mix(x0,x1,(k-start)/(top-start)):mix(x1,x2,clamp((k-top)/(end-top),0,1))});
 if(paired.length){
  const b=paired[0],x=paired.length===1?b.x:beat({g:paired}),st=paired.length===1?'join':'palm';
  const v=palmShape({g:paired},y,x,0,true);
  approach19(side,start,x,lead,-.08);
  for(const j of paired)label(j,y,st,paired.length===1?[2,3]:v.ds,0);
  for(let k=start;k<=start+2;k++)
   if(paired.length===1)aim19(side,k,b,'join',x);
   else motor(side,k,b,'palm',x,0,v);
 }
 if(held.length){
  const bar=held[0];solid19(side,bar,start+(paired.length?3:0),Math.min(end,frame(bar.n.endMs)),false);
 }else if(paired.length&&bearing.some(q=>q.h===y)){
  const fly=bearing.find(q=>q.h===y),n=arrive[0]??landing;
  const x=n?n.x:clamp(8+s*4.1,.4,15.6);
  fly19(side,start+2,end,side.x[start+2],x,fly.n.airDir??'up',5.3);
 }
 if(arrive.length&&landing){
   const first=arrive[0],finish=frame(first.n.endMs);
   for(const j of [landing,...arrive])label(j,y,'glide',[1,2,3,4],0,first.n.id+1);
   for(let k=end;k<finish;k++){
    const spans=arrive.map(z=>({j:z,p:spanAt(z.n,time(k),time(k)+z.read)})).sort((a,b)=>a.p[0]-b.p[0]);
    const lo=spans[0],hi=spans.at(-1),x=(lo.p[0]+lo.p[1]+hi.p[0]+hi.p[1])/4;
    const d=clamp(.5*(hi.p[0]-lo.p[1])+.51,1.05,1.46);
    const ds=[1,2,3,4],xs=ds.map((_,b)=>x+side.s*d*(2*b/3-1)),jobs=xs.map(z=>z<x?lo.j:hi.j);
    motor(side,k,first,'glide',x,0,{ds,xs,jobs,wrist:x,rock:-.108,vs:[.34,.34,.364,.431]});
   }
 }
}
function diagonals19(a,rows,stats){
 const out=[];
 for(const [i,r]of rows.entries()){
  const j=r.g.find(q=>!q.duet&&q.n.kind==='slide'&&q.n.endMs-q.t>=273&&Math.abs(q.x-8)>=3&&width(q)<=6.2);
  if(!j||r.rails.length||r.g.filter(life).length!==1||r.read<220)continue;
  const h=j.x<8?'L':'R',y=other(h),s=h==='L'?1:-1,x=j.x;
  const init=r.g.filter(q=>q!==j);
  if(init.length>2||init.some(q=>q.duet||!tap(q)||!q.n.isEx||(q.x-x)*s<5))continue;
  if(!j.n.nodes?.some(q=>q.ms-j.t<=j.read&&s*(center(q)-j.x)>=7.5))continue;
  const packages=[];
  for(let l=i+1;l<rows.length&&rows[l].t<=j.n.endMs+.25;l++){
   const q=rows[l];if(!q||q.g.length!==1||!tap(q.g[0])||!q.g[0].n.isEx||q.g[0].duet)continue;
   const seq=[q.g[0]];let dir;
   for(let b=l+1;b<rows.length;b++){
    const z=rows[b],n=z.g[0],p=seq.at(-1);if(z.t>j.n.endMs+.8||z.t-p.t>68||z.t>q.t+q.read||z.g.length!==1||!tap(n)||!n.n.isEx||n.duet)break;
    const dx=n.x-p.x;if(Math.abs(dx)<.86||Math.abs(dx)>4.5||dir&&dir*dx<0)break;
    dir=Math.sign(dx);seq.push(n);
   }
   if(seq.length<3||Math.abs(seq.at(-1).x-seq[0].x)<6.3)continue;
   const near=spanAt(j.n,q.t,q.t+q.read);
   if(Math.abs((near[0]+near[1])*.5-seq[0].x)<3.45)continue;
   packages.push(seq);l+=seq.length-1;
  }
  if(!packages.length||packages[0][0].t-j.t>r.read)continue;
  const until=packages.at(-1).at(-1).t;
  if(rows.some(q=>q.t>j.t&&q.t<=until&&q.g.some(z=>!packages.some(p=>p.includes(z)))))continue;
  lay19(a,j,h,'anchorRail');
  for(const q of init)lay19(a,q,y,'partnerPalm',init[0].n.id+1);
  for(const seq of packages)for(const [k,q]of seq.entries())lay19(a,q,y,'goldSweep',seq[0].n.id+1,k);
  out.push({j,h,y,packages,init});
 }
 stats.goldSweeps=out.reduce((a,p)=>a+p.packages.length,0);return out;
}
function goldDraw19(p,tr,lead){
 const {j,h,y,packages,init}=p,arm=tr[h],side=tr[y];
 const a=frame(j.t),b=frame(j.n.endMs);
 approach19(arm,a,j.x,lead,.132);
 solid19(arm,j,a,b+1,true);
 if(init.length){
   const x=beat({g:init}),v=palmShape({g:init},y,x,0,true);
   approach19(side,a,x,lead,-.145);
   for(const n of init)label(n,y,'palm',v.ds,0);
   for(let k=a;k<=a+2;k++)motor(side,k,init[0],'palm',x,0,v);
 }
 let from=a+2;
 for(const seq of packages){
  const q=seq[0],on=frame(q.t),end=frame(seq.at(-1).t),last=seq.at(-1),dx=last.x-q.x;
  for(let k=Math.max(from+1,on-lead);k<on;k++){
   const u=(k-from)/(on-from);
   clear(side,k);side.x[k]=mix(side.x[from],q.x,smooth(u));side.z[k]=.74*Math.sin(Math.PI*u);
  }
  stroke19(side,seq,{end:end+1,path:k=>q.x+dx*(k-on)/(end-on)});
  from=end+1;
 }
}

// A sudden subdivision change followed by same-way traversals is a
// new phrase. Prepare for it on the preceding turnaround, not on beat one.
function rallies19(a,rows,moves,stats){
 const plans=[];
 const straight=v=>v&&v.chain.length>=6&&v.chain.every(j=>tap(j))&&
  v.j.n.isEx&&v.end.n.isEx&&Math.abs(v.end.x-v.j.x)>6.75&&
  (v.end.t-v.j.t)/(v.chain.length-1)<24.5;
 for(let i=0;i<moves.length;i++){
  const start=moves[i];if(!straight(start))continue;
  const list=[start];
  for(let q=i+1;q<moves.length;q++){
   const b=moves[q],p=list.at(-1);
   if(!straight(b)||b.dir!==start.dir||b.j.t-p.end.t>68||Math.abs(b.j.x-p.j.x)>4.3||b.j.t-p.j.t>p.j.read)break;
   list.push(b);
  }
  if(list.length<2||list[1].end.t>start.j.t+start.j.read)continue;
  const A=start.dir<0?'R':'L',B=other(A);
  for(const [idx,v]of list.entries()){
   const h=idx%2?B:A;
   v.h=h;v.release=null;
   for(const j of v.chain)j.h=j.entry.hand=j.fixed=j.owner=h;
  }
  const before=moves[i-1],prior=moves[i-2];let wind=null;
  if(before&&prior&&prior.j.read>=start.j.t-prior.j.t&&list[1].end.t-prior.j.t<=prior.j.read+Math.min(95,prior.j.read*.28)&&
   start.j.t-before.end.t<45&&before.dir===start.dir&&prior.dir!==before.dir&&
   before.j.t-prior.end.t<=46&&Math.abs(prior.end.x-before.j.x)<5.25&&
   [...prior.chain,...before.chain].every(j=>tap(j))){
    wind=[...prior.chain,...before.chain];
    before.h=prior.h=B;before.release=prior.release=null;
    for(const j of wind){j.h=j.entry.hand=j.fixed=j.owner=B;j.duet.unit=wind[0].n.id+1}
  }
  const tail=list.at(-1),next=rows.findIndex(r=>r.t>tail.end.t+.01);
  const reply=[];
  if(next>=0){
   let expect=other(tail.h);
   for(let b=next;b<rows.length-2;b+=3){
    const r=rows[b],v=rows[b+1],w=rows[b+2];
    if(r.t-(b===next?tail.end.t:rows[b-1].t)>53||w.t-r.t>93||w.t>r.t+r.read||r.g.length!==1||v.g.length!==1||w.g.length!==1)break;
    const [key,fl,post]=[r.g[0],v.g[0],w.g[0]];
    if(!tap(key)||!key.n.isEx||fl.n.kind!=='flick'||!life(post)||Math.abs(post.x-8)>2.4||
      Math.abs(key.x-8)<3.6||Math.sign(key.x-8)!==sign(expect)||Math.abs(fl.x-8)>=Math.abs(key.x-8)||[key,fl,post].some(j=>j.duet))break;
    const list=[key,fl,post];for(const [q,j]of list.entries())lay19(a,j,expect,'relayExit',key.n.id+1,q);
    reply.push({list,h:expect});expect=other(expect);
   }
  }
  plans.push({list,A,B,wind,reply});i+=list.length-1;
 }
 stats.relays=plans.length;return plans;
}
import {IR as rallyIR20} from '../../air-physics/air-sensor-refined.mjs';
import {limits as rallyLimits20} from './motion-limits.mjs';
import {U_ROOT as rallyRoot20, ABD_CAP as rallyAbd20} from './digit-ik.mjs';

const rallyUnit20=120*rallyIR20.pitch;
const rallyAcc20=(rallyLimits20.armDxChange-.2)/rallyUnit20;

// One monotone contact stroke. Brake while the two pads can still move
// relative to the wrist. Use the actual number of intervals, not rounded ms.
function rallyStroke20(a,b,n,peak,enter,leave){
  if(n<1)return null;
  const v=[],d=Math.sign(b-a);
  let room=0;
  for(let i=0;i<n;i++){
    const step=Math.min(peak/rallyUnit20,enter+i*rallyAcc20,leave+(n-1-i)*rallyAcc20);
    room+=step;
    v.push(step);
  }
  if(!d||Math.abs(b-a)>room)return null;
  const w=[a];
  for(const step of v)w.push(w.at(-1)+step*(b-a)/room);
  w[n]=b;
  return w;
}

// Intersect both digit workspaces with each required onset. On wide
// endpoints one real pad may carry the attack. Never reverse inside a run.
function rallyPads20(arm,g,w){
  const {jobs,start,half,turn,dir,exit}=g;
  const n=w.length-1,lo=[],hi=[],minStep=[],maxStep=[],want=[];
  const relative=(rallyLimits20.relX-.5)/rallyUnit20;
  const world=(rallyLimits20.tip-.5)/rallyUnit20;
  let m=0;
  for(let i=0;i<=n;i++){
    const k=start+i;
    lo[i]=.341; hi[i]=15.659;
    if(!(w[i]>=.441&&w[i]<=15.559))return null;
    for(const f of [2,3]){
      const center=w[i]+arm.s*(rallyRoot20[f]-(f===2?-half:half));
      lo[i]=Math.max(lo[i],center-rallyAbd20[f]+.006);
      hi[i]=Math.min(hi[i],center+rallyAbd20[f]-.006);
    }
    while(m+1<jobs.length&&frame(jobs[m+1].t)<=k)m++;
    const j=jobs[m],q=jobs[m+1];
    want[i]=q?mix(j.x,q.x,(k-frame(j.t))/Math.max(1,frame(q.t)-frame(j.t))):j.x;
    if(exit&&m===2){
      const [l,r]=spanAt(j.n,time(k),time(k)+j.read);
      lo[i]=Math.max(lo[i],l+half+.035);
      hi[i]=Math.min(hi[i],r-half-.035);
    }
    if(i){
      const d=turn!=null&&k>turn?-dir:dir;
      const dx=w[i]-w[i-1],flow=exit&&k>frame(jobs[2].t)?0:.024;
      minStep[i]=Math.max(dx-relative,d>0?flow:-world);
      maxStep[i]=Math.min(dx+relative,d<0?-flow:world);
      if(minStep[i]>maxStep[i])return null;
    }
  }
  for(const j of jobs){
    const i=frame(j.t)-start;
    // The union of the two pad intervals is connected for unit-width keys.
    const margin=exit?.08:.045;
    lo[i]=Math.max(lo[i],j.n.l+margin-half);
    hi[i]=Math.min(hi[i],j.n.r+1-margin+half);
    if(exit&&j===jobs[1]){
      lo[i]=Math.max(lo[i],j.n.l+.28);
      hi[i]=Math.min(hi[i],j.n.r+.72);
    }
  }
  for(let i=n;i>=0;i--){
    if(lo[i]>hi[i])return null;
    if(i){
      lo[i-1]=Math.max(lo[i-1],lo[i]-maxStep[i]);
      hi[i-1]=Math.min(hi[i-1],hi[i]-minStep[i]);
    }
  }
  const x=[clamp(want[0],lo[0],hi[0])];
  for(let i=1;i<=n;i++){
    const l=Math.max(lo[i],x[i-1]+minStep[i]),r=Math.min(hi[i],x[i-1]+maxStep[i]);
    if(l>r+1e-8)return null;
    x.push(clamp(want[i],l,r));
  }
  return x;
}

// Candidate positions are derived from live key widths and the shared
// abduction interval. The wind keeps one unit and one short reversal.
function* rallyChoices20(arm,g){
  const {jobs,start,stop,turn,dir,exit,half}=g;
  const first=jobs[0],last=jobs.at(-1),n=stop-start;
  const reach=Math.min(...[2,3].map(i=>rallyAbd20[i]-Math.abs(Math.abs(rallyRoot20[i])-half)))-.012;
  for(const peak of [217.5,237,246.5]){
    for(const inset of (exit?[.52,.36]:[.38,.12,-.10,-half+.052])){
      const offset=exit?Math.min(.79,reach):reach;
      const edge=j=>Math.max(0,width(j)/2-inset)+offset;
      const a=first.x+dir*edge(first);
      let w;
      if(turn!=null){
        const pivot=jobs.find(j=>frame(j.t)===turn);
        const b=pivot.x-dir*edge(pivot),c=last.x+dir*edge(last);
        if(dir*(b-a)<=0||dir*(b-c)<=0)continue;
        const out=rallyStroke20(a,b,turn-start,peak,.148,.09);
        if(!out)continue;
        for(const tail of [.148,.32,.54]){
          const back=rallyStroke20(b,c,stop-turn,peak,.148,tail);
          if(!back)continue;
          w=out.concat(back.slice(1));
          const x=rallyPads20(arm,g,w);
          if(x)yield {w,x};
        }
        continue;
      }
      const b=last.x-dir*edge(last);
      if(dir*(b-a)<=0)continue;
      const count=exit?frame(last.t)-start:n;
      w=rallyStroke20(a,b,count,peak,.148,.148);
      if(!w)continue;
      while(w.length<=n)w.push(b);
      const x=rallyPads20(arm,g,w);
      if(x)yield {w,x};
    }
  }
}

// Signed velocity envelopes keep the unavoidable old-direction travel.
// At a reversal, use a real small step instead of relying on a zero frame
// to reset the limiter's direction memory.
function rallyFlight20(arm,base,g,w,peak,boundary=null){
  const n=g.start-base,origin=boundary?.w.at(-1)??arm.x[base],distance=w[0]-origin;
  if(n<1||!Number.isFinite(distance))return null;
  const before=boundary?origin-boundary.w.at(-2):base?origin-arm.x[base-1]:0,after=w[1]-w[0];
  const d=Math.sign(distance)||1,A=rallyAcc20;
  let last=boundary?before:0;
  for(let k=base;!boundary&&k>0;k--){
    const u=arm.x[k]-arm.x[k-1];
    if(Math.abs(u)>.015){last=u;break}
  }
  const lo=[],hi=[],z=[boundary?0:arm.z[base]],rock=[boundary?.rock??arm.rock?.[base]??0];
  const Z=120*rallyIR20.zScale,Y=120*rallyIR20.depth;
  for(let i=1;i<=n;i++){
    const u=i/n;
    rock.push(mix(rock[0],g.low?.132:-.081,smooth(u)));
    const arch=.94*Math.sin(Math.PI*u);
    z.push(Math.min((n-i)*rallyIR20.down/Z,z[0]+i*rallyIR20.up/Z,
      Math.max(arch,z[0]*(1-u))));
    const vy=(rock[i]-rock[i-1])*Y,vz=(z[i]-z[i-1])*Z;
    if(Math.abs(vy)>rallyLimits20.y||vz>rallyIR20.up+1e-7||vz<-rallyIR20.down-1e-7)return null;
    const r=Math.min(rallyLimits20.arm-.5,peak<=237?237.8:rallyLimits20.arm-.5);
    if(vy*vy+vz*vz>=r*r)return null;
    const v=Math.min(i===n?Math.min(peak,246.5):peak,
      Math.sqrt(r*r-vy*vy-vz*vz))/rallyUnit20;
    let l=Math.max(-v,d*before-i*A,d*after-(n+1-i)*A);
    let h=Math.min(v,d*before+i*A,d*after+(n+1-i)*A);
    if(i===1&&last*d<-.109)h=Math.min(h,.09);
    if(i===n&&after*d<-.095)h=Math.min(h,.09);
    // Do not add a counter-stroke just to use up time.
    if(h>=0)l=Math.max(l,0);
    lo.push(l); hi.push(h);
  }
  for(let i=1;i<n;i++){
    lo[i]=Math.max(lo[i],lo[i-1]-A); hi[i]=Math.min(hi[i],hi[i-1]+A);
  }
  for(let i=n-2;i>=0;i--){
    lo[i]=Math.max(lo[i],lo[i+1]-A); hi[i]=Math.min(hi[i],hi[i+1]+A);
  }
  let lower=0,upper=0;
  for(let i=0;i<n;i++){
    if(lo[i]>hi[i])return null;
    lower+=lo[i];upper+=hi[i];
  }
  const len=Math.abs(distance);
  if(len<lower||len>upper)return null;
  const t=upper>lower?(len-lower)/(upper-lower):0,x=[origin];
  for(let i=0;i<n;i++)x.push(x[i]+d*mix(lo[i],hi[i],t));
  x[n]=w[0];
  // Check both seams with the same memory. Target history is only an
  // estimate until capMotion applies the real rolling and 3D budgets.
  const path=x.concat(w.slice(1));
  let prev=before;
  for(let i=1;i<path.length;i++){
    const v=path[i]-path[i-1];
    if(Math.abs(v-prev)>A+1e-7||last>.109&&v<-.095||last<-.109&&v>.095)return null;
    if(Math.abs(v)>.015)last=v;
    prev=v;
  }
  return {x,z,rock};
}

// Use the pre-limit history only to rank reachable targets. The limiter has
// the authoritative post-IK state and still owns every speed/effort limit.
function rallyCost20(arm,base,flight,w){
  const hot=[],u=rallyUnit20;
  let count=0,run=0,cost=0;
  for(let k=Math.max(1,base-29);k<=base;k++){
    const v=Math.abs(arm.x[k]-arm.x[k-1])*u;
    hot.push(+(v>218));count+=hot.at(-1);
    run=v>238?run+1:0;
  }
  const x=flight.x.concat(w.slice(1));
  for(let i=1;i<x.length;i++){
    const v=Math.abs(x[i]-x[i-1])*u;
    const speed=i<flight.x.length?Math.hypot(v,
      (flight.z[i]-flight.z[i-1])*120*rallyIR20.zScale,
      (flight.rock[i]-flight.rock[i-1])*120*rallyIR20.depth):v;
    run=speed>238?run+1:0;
    if(count>=16&&v>218||run>15)cost+=100;
    cost+=Math.max(0,v-218)*.01+Math.max(0,speed-238)*.03;
    hot.push(+(v>218)); count+=hot.at(-1);
    if(hot.length>30)count-=hot.shift();
  }
  return cost;
}

function drawRally19(p,tr,lead){
  const queues={L:[],R:[]};
  function add(h,jobs,dir,unit,exit=false,turn=null){
    const head=jobs[0],end=jobs.at(-1),start=frame(head.t);
    const stop=frame(end.t)+(exit?2:0);
    const visible=Math.ceil((end.t-head.read)*.12-1e-6);
    queues[h].push({jobs,start,stop,dir,unit,exit,turn,visible,
      low:h==='L',half:exit?.265:.317,owned:new Set(jobs)});
  }
  if(p.wind){
    const jobs=p.wind,d=Math.sign(jobs[1].x-jobs[0].x);
    const apex=jobs.reduce((a,b)=>d*(a.x-b.x)>=0?a:b);
    add(p.B,jobs,d,jobs[0].duet.unit,false,frame(apex.t));
  }
  for(const v of p.list)add(v.h,v.chain,v.dir,v.unit);
  for(const {h,list} of p.reply)add(h,list,-sign(h),list[0].n.id+1,true);

  for(const h of hands){
    const arm=tr[h],queue=queues[h];
    let prior=null,heldUntil=-Infinity;
    const choices=g=>g.options??=Array.from(rallyChoices20(arm,g));
    const usable=g=>g.start>=0&&g.stop>g.start&&g.stop<arm.n&&
      g.visible<=g.start&&freeGap19(arm,g.start,g.stop+1,g.owned);
    // Previous bar jobs are never in this set, even for a later relay exit.
    function gap(prev,g,b){
      const allowed=new Set();
      for(const j of [...(prev?.jobs??[]),...g.jobs])if(!life(j))allowed.add(j);
      return freeGap19(arm,b+1,g.start,allowed);
    }
    for(let q=0;q<queue.length;q++){
      const g=queue[q],prev=prior;
      prior=g;
      const {start,stop,low,jobs,exit}=g;
      const blocked=time(start)<heldUntil;
      if(exit)heldUntil=Math.max(heldUntil,jobs.at(-1).n.endMs);
      if(blocked||!usable(g))continue;
      let base=Math.max(0,start-lead,g.visible,prev?.stop??start-21);
      if(!prev){
        // Keep the nearest independent command as the actual boundary.
        while(base<start&&!gap(null,g,base))base++;
      }
      if(base>=start||!gap(prev,g,base))continue;

      // A visible following group can influence endpoint selection, never
      // ownership. A later group outside the read horizon cannot vote.
      const next=queue[q+1];
      const preview=!exit&&next&&next.visible<=base&&next.start>stop&&
        next.start-stop<=lead&&usable(next)&&gap(g,next,stop);
      let best=null;
      for(const option of choices(g)){
        const {w,x}=option;
        let future=0;
        if(preview){
          future=50;
          const boundary={w,rock:low?.132:-.081};
          for(const peak of [217.5,237,246.5,289]){
            if(choices(next).some(o=>rallyFlight20(arm,stop,next,o.w,peak,boundary))){
              future=(peak-217.5)*.1;break;
            }
          }
        }
        for(const peak of [217.5,237,246.5,289]){
          const flight=rallyFlight20(arm,base,g,w,peak);
          if(!flight)continue;
          const cost=future+rallyCost20(arm,base,flight,w)+
            .1*(Math.abs(x[0]-jobs[0].x)+Math.abs(x.at(-1)-jobs.at(-1).x));
          if(!best||cost<best.cost)best={cost,flight,w,x};
          if(peak<=237)break;
        }
      }
      // Retain the already generated whole movement on conflict or failure.
      if(!best)continue;
      const {flight,w,x}=best;
      arm.rock??=new Float64Array(arm.n);
      for(let k=base+1;k<start;k++){
        const i=k-base;
        clear(arm,k);arm.forms[k]=undefined;
        arm.x[k]=flight.x[i];arm.z[k]=flight.z[i];arm.rock[k]=flight.rock[i];
      }
      const mode=m=>exit?['join','flick','glide'][m]:'red';
      jobs.forEach((j,m)=>label(j,h,mode(m),[2,3],+low,g.unit));
      let m=0;
      for(let k=start;k<=stop;k++){
        while(m+1<jobs.length&&frame(jobs[m+1].t)<=k)m++;
        const i=k-start;
        aim19(arm,k,jobs[m],mode(m),x[i],low,w[i]-x[i],g.half);
      }
      // driveRush may already have drawn an extension. Release just that
      // contiguous residue, never the next job or a continuing support.
      if(!exit){
        let v=w.at(-1)-w.at(-2);
        for(let k=stop+1;k<arm.n&&k<=stop+6;k++){
          if(!arm.pads.some(a=>a[k]&&g.owned.has(a[k].j))||
             !freeGap19(arm,k,k+1,g.owned))break;
          clear(arm,k);arm.forms[k]=undefined;
          v=Math.sign(v)*Math.max(0,Math.abs(v)-rallyAcc20);
          arm.x[k]=arm.x[k-1]+v;
          arm.rock[k]=arm.rock[stop];
          arm.z[k]=Math.min(.6,(k-stop)*.24);
        }
      }
    }
  }
}


// Three separated supports. The central HOLD and outer rails dictate
// stationary wrist anchors. Inner taps are independent index strokes.
function posts19(a,rows,stats){
 const out=[];let prev=-1;
 for(const [i,r]of rows.entries()){
  if(r.t<prev||r.read<154||r.air||r.g.length>2||!r.g.length||
    !r.g.every(j=>tap(j)&&!j.duet))continue;
  const holds=r.rails.filter(j=>j.n.kind==='hold'&&!j.duet&&j.n.endMs>r.t+35);
  if(holds.length<3)continue;
  const l=holds.find(j=>j.n.l<1.5&&j.n.r+1<=5),u=holds.find(j=>j.n.r>=14&&j.n.l>=11);
  const c=holds.find(j=>j.n.l>=4&&j.n.r<=11&&Math.abs(j.x-8)<=1);
  if(!l||!c||!u||width(c)<2.75||l.n.r>=c.n.l||c.n.r>=u.n.l)continue;
  const anchor=[l,u],extra=r.rails.filter(q=>q!==c&&q!==l&&q!==u);
  if(extra.some(q=>q.n.kind!=='slide'||q.duet))continue;
  const stop=Math.min(...[l,c,u].map(j=>j.n.endMs)),pts=[];
  const handsAt=(j,slot)=>slot?j.x>c.x&&j.n.l<u.n.l-.3&&j.n.r>=c.n.r:j.x<c.x&&j.n.r>=l.n.r+.3&&j.n.l<=c.n.l;
  let finish=stop;
  for(let p=i;p<rows.length;p++){
   const row=rows[p];
   if(row.t>=stop-.1)break;
   if(row.air||row.g.length>2||row.g.some(j=>j.duet||!tap(j)||!handsAt(j,+(j.x>c.x)))||
     row.g.length===2&&(row.g[0].x-c.x)*(row.g[1].x-c.x)>=0){finish=row.t;break}
   pts.push(...row.g);
  }
  if(!pts.length||pts[0].t-r.t>r.read||c.t+75>r.t||Math.max(l.t,u.t)+54>r.t)continue;
  // Clearance of each finger from the opposite gap. A single wrist
  // position must allow both fixed contacts and the active inner key.
  const poses=anchor.map((j,index)=>{
    const h=hands[index],z=sign(h);
    const x=index?Math.min(c.n.r+.63,9.65):Math.max(c.n.l+.37,6.35);
    const w=x+z*2.49;
    const edge=clamp(w+z*1.71,j.n.l+.23,j.n.r+.77);
    const indexX=w-z*1.04;
    return {h,z,w,x,edge,indexX};
  });
  if(poses.some(({w,edge,z})=>Math.abs(edge-w-z*1.02)>.85))continue;
  const taps=pts.filter(j=>j.t<finish);
  if(!taps.length||taps.some(j=>{
    const q=poses[+(j.x>c.x)];return q.indexX<j.n.l-.22||q.indexX>j.n.r+1.22;
  }))continue;
  for(const j of taps)lay19(a,j,j.x<c.x?'L':'R','pinTap');
  prev=finish;
  out.push({t:r.t,poses,anchor,c,taps,finish});
 }
 stats.fixedSupports=out.length;return out;
}
function drawPosts19(p,tr,lead){
 const {poses,anchor,c,taps,finish}=p;
 const first=frame(p.t),begin=Math.max(0,frame(Math.max(c.t+75,...anchor.map(j=>j.t+54))),first-Math.min(lead,16)),end=frame(finish);
 for(const [i,{h,z,x,w,edge,indexX}]of poses.entries()){
   const arm=tr[h],part=taps.filter(j=>j.h===h),bar=anchor[i];
   if(!part.length&&end<begin)continue;
   let b=0;
   label(bar,h,'fixedBrace',[4],0);
   for(const j of part)label(j,h,'press',[1],0);
   for(let k=begin;k<end;k++){
    if(k<first&&arm.pads.some(g=>g[k]&&tap(g[k].j)&&g[k].j.t<p.t))continue;
    while(b<part.length&&frame(part[b].t)+2<k)b++;
    const j=part[b],hit=j&&k>=frame(j.t);
    const ds=[0,4],xs=[x,edge],jobs=[c,bar],vs=[.75,.564];
    if(hit){ds.push(1);xs.push(clamp(indexX,j.n.l+.28,j.n.r+.72));jobs.push(j);vs.push(.365)}
    motor(arm,k,bar,'fixedBrace',w,0,{ds,xs,wrist:w,jobs,vs,rock:-.022});
    for(const d of ds){
     const v=arm.pads[d][k];v.unit=v.j.n.id+1;
     if(d===1)v.control='press';
    }
   }
 }
 const q=c.entry;
 q.hand='L';q.primaryFinger='L1';q.assistFinger='R1';q.control='fixedBrace';
 q.fingers=q.strikes=['L1','R1'];q.badgeText=q.shortBadge='双拇指守条';q.isMultiFinger=true;q.coordinated=true;
}


// AIR-hold relays. Resolve the parent of each direction explicitly.
// A side-by-side downbeat and outward flick on one flank describe a
// single hand: return already in motion, touch, wipe and leave again.
// Distant down/up heads swap the two hands instead. The play engine
// receives only the actual finger and wrist trajectory.
const dir19=x=>x<8?-1:1;
const up19=q=>q.n.kind==='air'&&q.n.airDir?.startsWith('up');
const down19=q=>q.n.kind==='air'&&q.n.airDir?.startsWith('down');
function wrap19(a,rows,stats){
 const stamps=new Map(),lane=[],events=[],count={cloth:0,switchCloth:0,windmill:0};
 const stamp=t=>Math.round(t*500);
 for(const q of a.airs){
   const k=stamp(q.t);if(!stamps.has(k))stamps.set(k,[]);stamps.get(k).push(q);
 }
 const at=r=>stamps.get(stamp(r.t))??[];
 const linked=(j,q)=>q.n.parentId===j.n.id||q.n.parentId==null&&Math.abs(j.x-q.x)<.35;
 for(const r of rows){
   if(r.read<155)continue;
   const onset=at(r);
   const up=onset.filter(up19),down=onset.filter(down19);
   const high=r.g.filter(j=>j.n.kind==='flick'&&up.some(q=>linked(j,q)));
   if(high.length!==1||high[0].duet)continue;
   const f=high[0],rise=up.find(q=>linked(f,q));
   const d=r.g.find(j=>tap(j)&&!j.duet&&down.some(q=>linked(j,q)));
   const sink=d&&down.find(q=>linked(d,q));
   if((d&&down.length>2)||up.length>2||onset.some(q=>q.n.kind==='crush'))continue;
   const next=onset.filter(q=>q.sustain&&q.n.kind!=='crush');
   const v={r,f,d,sink,rise,next};
   lane.push(v);
 }
 for(const [idx,v]of lane.entries()){
  const {f,d,r,sink,rise,next}=v;
  if(f.duet||d?.duet||width(f)<1.95)continue;
  const s=d?Math.sign(f.x-d.x):dir19(f.x),h=s<0?'L':'R',y=other(h);
  let type;
  if(d){
   const gap=Math.max(f.n.l-d.n.r-1,d.n.l-f.n.r-1);
   if(gap<-.1||Math.abs(f.x-d.x)<1.8)continue;
   if(gap<=1.05&&Math.abs(f.x-d.x)<=6&&
      (s*(f.x-8)>=1.75||d.n.isEx&&s*(f.x-8)>-.1))type='cloth';
   else if(Math.abs(d.x-f.x)>=6.35&&s*(f.x-8)>1&&s*(d.x-8)<-.7)type='switchCloth';
   else continue;
  }else{
   // Staggered variation: the same side lifts repeatedly, the other
   // side is keeping a separate rhythm; no synthetic down arrow.
   const near=z=>z&&Math.abs(z.f.x-f.x)<=1.2&&Math.abs(z.r.t-r.t)>=180&&Math.abs(z.r.t-r.t)<=535;
   if(Math.abs(f.x-8)<2.3||(!near(lane[idx-1])&&!(lane[idx+1]?.r.t<=r.t+r.read&&near(lane[idx+1])))&&(!next.length||r.g.length>2))continue;
   if(next.length===0&&width(f)<3.5)continue;
   type='windmill';
  }
  if(f.stroke&&f.stroke.mode==='rub'||r.rails.some(j=>s*(j.x-8)>2.1&&j.n.endMs>r.t+10))continue;
  const companion=r.g.filter(j=>j!==f&&j!==d);
  if(companion.some(j=>j.duet||!tap(j)&&!life(j)||s*(j.x-f.x)>-2.5))continue;
  if(type!=='switchCloth'&&companion.some(j=>s*(j.x-8)>1.2))continue;
  // Do not split an existing outward run, cut a long hold, or draw a
  // windmill across a separate rapid sequence of adjacent flicks.
  const nearRow=rows[r.index+1];
  if(r.after<80&&nearRow?.g.some(j=>j.n.kind==='flick'&&s*(j.x-8)>-1))continue;
  if(type==='windmill'&& !d && !next.length && companion.length>1)continue;
  const lo=type==='cloth'?Math.min(f.n.l,d.n.l):f.n.l;
  const hi=type==='cloth'?Math.max(f.n.r,d.n.r)+1:f.n.r+1;
  const er=type==='cloth'?(s>0?f.n.l:f.n.r+1):f.x;
  const x0=type==='cloth'?er-s*.53:clamp(er-s*Math.min(1.32,width(f)*.29),lo+.26,hi-.26);
  const x1=clamp(type==='cloth'?er+s*2.37:er+s*Math.min(1.22,width(f)*.31),lo+.37,hi-.37);
  const unit=f.n.id+1;
  lay19(a,f,h,type,unit);skyLock19(rise,h);
  if(d){
    const keyHand=type==='cloth'?h:y;
    lay19(a,d,keyHand,type,type==='cloth'?unit:undefined);
    skyLock19(sink,keyHand);
  }
  // An AIR-HOLD at this same beat is the new high role. The old high
  // hand may come down to take its own downbeat.
  for(const q of next)if(q.n.kind==='airhold'||Math.abs(q.x-f.x)<4)skyLock19(q,h);
  for(const q of companion){
   if(life(q)){q.h=q.owner=q.fixed=q.entry.hand=y}
   else if(!q.stroke&&!q.sweep){q.h=q.owner=q.fixed=q.entry.hand=y}
  }
  const offs=[];
  let end=next.length?Math.min(...next.map(q=>q.n.endMs)):r.t+172;
  // New ground decisions use their own current contacts. Do not carry
  // the first stroke across an unrelated note.
  const late=Math.min(r.t+Math.min(490,r.read),end-.1);
  for(let b=r.index+1;b<rows.length&&rows[b].t<=late;b++){
    const row=rows[b];
    if(at(row).some(q=>q.n.kind!=='crush'||q.sustain))break;
    if(row.g.some(j=>!tap(j)||j.duet||s*(j.x-8)>1.15||j.stroke||j.sweep)||row.g.length>2||row.rails.length)break;
    if(row.g.length===2&&row.g[1].n.l-row.g[0].n.r-1>1.2)break;
    if(row.t-r.t<83)break;
    for(const j of row.g)lay19(a,j,y,'clothBeat',row.g[0].n.id+1);
    offs.push(row);
  }
  count[type]++;
  events.push({...v,s,h,y,type,x0,x1,companion,offs,end});
 }
 Object.assign(stats,count);return events;
}
function paintWrap19(group,tr,lead,stats){
 const {f,r,d,s,h,y,type,x0,x1,next,end,offs,companion,rise}=group;
 const arm=tr[h],free=tr[y],k=frame(r.t);
 const start=k-(type==='cloth'?1:0),finish=k+5;
 const occupied=(a,j)=>a.pads.some(p=>p[j]&&p[j].j!==f&&p[j].j!==d&&!companion.includes(p[j].j));
 if(start<1||finish>=arm.n||[start,k,k+1,k+2,k+3,k+4,k+5].some(b=>occupied(arm,b))){
   stats.wipeConflicts=(stats.wipeConflicts??0)+1;return;
 }
 label(f,h,'flick',[2,3],0,f.n.id+1);
 if(d&&type==='cloth')label(d,h,'flick',[2,3],0,f.n.id+1);
 for(let b=start-1;b>=Math.max(0,start-Math.min(lead,18));b--){
   if(occupied(arm,b)||arm.ground[b]&&!arm.pads.some(p=>p[b]?.j===f||d&&p[b]?.j===d))break;
   const age=start-b,w=1-smooth(age/18);
   arm.x[b]=mix(arm.x[b],x0-s*Math.min(1,age*.16),w);
   if(type==='cloth'){
    clear(arm,b);arm.z[b]=Math.min(Math.max(arm.z[b],Math.min(age*.59,4.97)*Math.min(1,(18-age)/6)),age*.623);
    arm.dir[b]=d?group.sink.n.airDir:'down';
   }
 }
 // Ensure the motion across the shared edge begins near the TAP and
 // continues far enough inside the FLICK before the hand lifts.
 for(let b=start;b<=finish;b++){
   const n=b-start,u=n/(finish-start);
   const x=mix(x0,x1,.84*u+.16*smooth(u));
   aim19(arm,b,n===0&&type==='cloth'?d:f,'flick',x,false,0,.281);
 }
 if(d&&type==='switchCloth'){
   const overlap=companion.find(q=>life(q)&&q.n.l<=d.x&&q.n.r+1>=d.x);
   approach19(free,k,d.x,lead,.133);
   label(d,y,'join',[2,3],1);
   for(let b=k;b<k+3;b++)aim19(free,b,b===k||!overlap?d:overlap,'join',d.x,true);
 }
 if(companion.length&&companion.length<=2&&companion.every(tap)&&type!=='switchCloth'&&
     !r.rails.length&&companion.every(z=>!z.duet&&Math.abs(z.x-f.x)>4)){
    const x=beat({g:companion});
    const palm=companion.length>1,shape=palm?palmShape({g:companion},y,x,1,true):null;
    for(const j of companion)label(j,y,palm?'palm':'join',shape?.ds??[2,3],1);
    for(let b=k;b<k+3;b++){
     if(palm)motor(free,b,companion[0],'palm',x,1,shape);
     else aim19(free,b,companion[0],'join',x,true);
    }
 }
 for(const row of offs)drawBeats([{r:row,h:y,kind:'clothBeat',row:1,rank:0,x:beat(row),palm:row.g.length>1,k:frame(row.t)}],tr,lead);
 let room=Math.min(arm.n-1,frame(end),finish+Math.min(lead,27));
 for(let b=finish+1;b<=room;b++)if(occupied(arm,b)){room=b;break}
 for(let b=finish+1;b<room;b++){
   const u=b-finish;
   clear(arm,b);
   const guided=next.length?Math.min(5.02,u*.705):Math.min(4.93,u*.705,(room-b)*.62);
   arm.z[b]=Math.min(Math.max(guided,arm.z[b]),u*.708,(room-b)*.625+Math.max(0,arm.z[room]));
   arm.x[b]=mix(x1,arm.x[b],smooth(u/Math.max(2,room-finish)));
   arm.dir[b]=rise.n.airDir;
 }
 stats.clothDrawn=(stats.clothDrawn??0)+1;
}

function freeGap19(arm,begin,end,owned){
  for(let k=begin;k<end;k++){
    if(arm.reserved?.[k] ||
       arm.holdArm?.[k] ||
       arm.returnArc?.[k])return false;

    if(arm.slots[k].some(c=>!owned.has(c.j)))
      return false;

    if(arm.pads.some(p=>
      p[k]&&!owned.has(p[k].j)))
      return false;

    if(arm.ground[k]&&
       !arm.pads.some(p=>p[k]))
      return false;
  }
  return true;
}

// Rows with two distinct contacts may be the END of one sweep and
// the START of its successor. Resolve their clock before local four-key
// decisions. The two contacts keep separate wrists throughout the seam.
function motorPairs20(a,rows,stats){
 const waves=[],stacks=[];
 const rowOk=r=>r&&r.g.length&&!r.air&&!r.rails.length&&r.g.every(j=>!j.duet);
 const one=r=>rowOk(r)&&r.g.length===1;
 const sideSort=(r,d)=>r.g.slice().sort((u,v)=>d*(u.x-v.x));
 const endOf=r=>rowOk(r)&&r.g.length===2&&Math.abs(r.g[0].x-r.g[1].x)>4.8;
 const open=r=>endOf(r)&&r.g.every(tap);
 function extend(i,d){
   const A=rows[i];if(!open(A)||A.read<126)return;
   const start=sideSort(A,d)[0],g=[start];
   let index=i+1;
   while(index<i+14&&one(rows[index])&&tap(rows[index].g[0])&&rows[index].t-A.t<=A.read){
     g.push(rows[index].g[0]);index++;
   }
   const E=rows[index];
   if(g.length<4||!endOf(E)||E.t>A.t+A.read)return;
   const [next,tail]=sideSort(E,d);
   if(!tap(tail)||!tap(next)&&!life(next))return;
   g.push(tail);
   const dur=E.t-A.t,dt=dur/(g.length-1),reach=d*(tail.x-start.x);
   if(dt<13||dt>47||dur<119||dur>300||reach<6.6||reach>16||reach>(frame(E.t)-frame(A.t))*.825+1)return;
   if(g[0].n.isEx!==g.at(-1).n.isEx||g.some(j=>j.n.isEx!==g[0].n.isEx||width(j)>3.2))return;
   let last=start;
   for(const j of g.slice(1)){
     const dx=d*(j.x-last.x);
     if(dx<.68||dx>3.75||Math.abs(j.t-last.t-dt)>Math.max(2,.17*dt))return;
     last=j;
   }
   return {i,index,d,g,dt,dur,next};
 }
 for(let i=0;i<rows.length-1;i++){
   if(!open(rows[i]))continue;
   let parts=[];
   // A red approach can be admitted from the visible first two
   // strokes and the beginning of the next red sequence alone.
   for(const d of [1,-1]){
     const ex=extend(i,d);if(!ex||!ex.g[0].n.isEx||ex.g.length<5||i<3)continue;
     const fourth=sideSort(rows[i],d)[1],rise=rows.slice(i-3,i);
     if(!rise.every(one)||!tap(fourth)||fourth.n.isEx)continue;
     const g=rise.map(r=>r.g[0]);g.push(fourth);
     const t=g[0].t,dur=fourth.t-t,dt=dur/3;
     const next=rows[ex.index+1],second=ex.next;
     if(!one(next)||next.t>t+g[0].read||!tap(second)||second.n.isEx||
       !tap(next.g[0])||next.g[0].n.isEx||next.t-second.t>ex.dt+1.5||
       (next.g[0].x-second.x)*d<.75||Math.abs(second.x-g[0].x)>3.25||
       dt>59||dt<ex.dt+2||Math.abs(dur-ex.dur)>.125*dur||
       g.some((n,b)=>!tap(n)||n.n.isEx||width(n)>2.5||Math.abs(n.t-t-b*dt)>2.2||
       (b&&((n.x-g[b-1].x)*d<.81||(n.x-g[b-1].x)*d>3.18))))continue;
     parts=[{g,i:i-3,index:i,d,dt,dur},ex];break;
   }
   const visibleEntrance=parts.length>0;
   for(const d of [1,-1]){
     if(visibleEntrance)break;
     const first=extend(i,d);if(!first)continue;
     const second=extend(first.index,d);
     if(!second||Math.abs(second.dur-first.dur)>first.dur*.175||
        rows[second.index].t>rows[i].t+rows[i].read||
        (first.g[0].n.isEx===second.g[0].n.isEx&&
           (first.g.length<6||second.g.length<6||first.dt>44||second.dt>44)))continue;
     parts=[first,second];break;
   }
   if(!parts.length)continue;
   const d=parts[0].d, prior=rows[i-1];
   // A leading group of exactly four plain reds is only attached when
   // its last member is simultaneous with the next EX sweep and the
   // next visible group continues the same faster clock.
   if(!visibleEntrance&&one(prior)&&tap(prior.g[0])){
     const g=[sideSort(rows[i],d)[1]];
     for(let k=i-1;k>=Math.max(i-11,0);k--){
       const b=rows[k];
       if(!one(b)||!tap(b.g[0])||b.g[0].n.isEx!==g[0].n.isEx)break;
       const step=d*(g[0].x-b.g[0].x);
       if(step<.8||step>3.22||width(b.g[0])>2.5||g[0].t-b.t>59)break;
       g.unshift(b.g[0]);
     }
     const dur=g.at(-1).t-g[0].t,dt=dur/Math.max(1,g.length-1);
     if(g.length>=4&&Math.abs(dur-parts[0].dur)<.13*dur&&
       (g.length===4&&!g[0].n.isEx&&dt>parts[0].dt||g.length>4&&dt<=55)&&
       parts[1].g.at(-1).t<=g[0].t+g[0].read&&
       g.at(-1).n.isEx!==parts[0].g[0].n.isEx&&parts[0].g.at(-1).t<=g[0].t+g[0].read&&
       g.every((j,k)=>Math.abs(j.t-g[0].t-k*dt)<=3)){
       parts.unshift({g,i:i-g.length+1,index:i,d,dt,dur});
     }
   }
   while(true){
     const prev=parts.at(-1),q=extend(prev.index,d);
     if(!q||Math.abs(prev.dur-q.dur)>prev.dur*.18||(q.g[0].n.isEx===prev.g[0].n.isEx&&(q.g.length<6||q.dt>44))||
       Math.abs(q.g[0].x-prev.g[0].x)>3.2)break;
     parts.push(q);
   }
   // A visible preceding red group establishes the entry phase; later
   // groups may only alternate. A long strip at the exit belongs to the
   // returning wrist, even if the sweep just passed its starting side.
   let h=d===1?'L':'R';
   if(parts[0].g[0].n.isEx)h=other(h);
   for(const v of parts){
     v.h=h;v.u=v.g[0].n.id+1;
     for(const [n,j]of v.g.entries())lay19(a,j,h,'wave',v.u,n);
     h=other(h);
   }
   const tail=parts.at(-1),bar=tail.next;
   if(life(bar)){
     // Existing long-body planning must survive a tied sweep ending.
     // The rendering below only seats the first few frames.
     if(bar.h!==h)bar.h=bar.entry.hand=bar.owner=bar.fixed=h;
     tail.root={bar,h};
   }
   waves.push(parts);i=tail.index;
 }
 // Alternating heads with a pair of short, overlapping HOLDs. A single
 // hand covers the entire common support. The other performs the FLICK
 // chain without lifting or changing its two fingers until the last key.
 function run(k){
    const a=rows[k];
    if(!one(a)||!tap(a.g[0])||!a.g[0].n.isEx||Math.abs(a.g[0].x-8)<2.1)return;
    const g=[a.g[0]],d=Math.sign(8-g[0].x);
    let i=k+1;
    for(;i<=k+8;i++){
      const b=rows[i];
      if(!one(b)||b.g[0].n.kind!=='flick'||b.t-a.t>a.read)break;
      const j=b.g[0],last=g.at(-1),dx=d*(j.x-last.x);
      if(dx<1.1||dx>4.35||j.t-last.t>64||j.t-last.t<26)break;
      g.push(j);
    }
    if(g.length<4||d*(g.at(-1).x-8)<2.15)return;
    const last=g.at(-1),dt=(last.t-g[0].t)/(g.length-1);
    if(g.some((j,u)=>Math.abs(j.t-g[0].t-u*dt)>4.1))return;
    return {k,g,d,end:i,dt};
 }
 for(let k=0;k<rows.length-4;k++){
   const p=run(k);if(!p)continue;
   const v=rows[p.end],s=p.g[0];
   // If the only next job is a HOLD back at the entry edge, give the
   // entire FLICK to the opposite arm. The near arm can now arrive from
   // a preceding ribbon in the full sweep duration rather than one gap.
   if(one(v)&&v.t<=s.t+s.read&&v.g[0].n.kind==='hold'&&Math.abs(v.t-p.g.at(-1).t-p.dt)<4.4&&
       p.d*(v.g[0].x-8)<-2.55&&Math.abs(v.g[0].x-s.x)<=2.65&&
       p.g.length>=5&&Math.abs(p.g.at(-1).x-s.x)>9.5){
      const held=v.g[0],h=p.d>0?'R':'L',support=other(h);
      const prior=rows[k-1],first=p.g[0];
      if(!prior||prior.t>first.t-142||a.airs.some(e=>e.t>first.t-132&&e.t<=v.t+.01||
         e.t<=first.t-132&&e.sustain&&e.n.endMs>first.t-125))continue;
      const blocked=rows.slice(0,k).some(r=>r.g.some(j=>j.h===h&&life(j)&&j.n.endMs>s.t-142));
      if(blocked)continue;
      p.h=h;p.support=support;p.center=held.x;p.single=held;p.prev=null;
      for(const [n,j]of p.g.entries())lay19(a,j,h,'fullBlade',s.n.id+1,n);
      held.h=held.fixed=held.owner=held.entry.hand=support;
      for(let y=p.end+1;y<=p.end+4;y++){
        const t=rows[y];
        if(!t||t.air||t.g.length!==1||t.t>Math.min(v.t+held.read,v.t+250)||t.t>=held.n.endMs-8||
           t.rails.some(z=>z.h===h)||t.g[0].duet||!tap(t.g[0])||
           p.d*(t.g[0].x-held.x)<3.65||t.g[0].flow||t.g[0].stroke)break;
        const j=t.g[0];j.owner=j.h=j.fixed=j.entry.hand=h;j.beat='join';
      }
      stacks.push(p);k=p.end;continue;
   }
   if(!rowOk(v)||v.g.length!==2||v.t>s.t+s.read||
      !v.g.every(j=>j.n.kind==='hold'&&j.n.endMs-j.t>=46&&j.n.endMs-j.t<=156&&j.n.endMs<=s.t+s.read)||
      Math.abs(v.g[0].n.endMs-v.g[1].n.endMs)>.4||
      Math.abs(v.t-p.g.at(-1).t-p.dt)>4.4)continue;
   const a1=v.g[0],b1=v.g[1],l=Math.max(a1.n.l,b1.n.l),r=Math.min(a1.n.r,b1.n.r)+1;
   if(r-l<1.76||Math.abs(a1.x-b1.x)<.65||p.d*((l+r)/2-8)>-2.4||Math.abs((l+r)/2-s.x)>2.1)continue;
   const t0=s.t,after=rows[p.end+1];
   if(!after||!rowOk(after)||Math.abs(after.t-a1.n.endMs)>4.1||
      after.t>t0+s.read||after.g.length!==1||!tap(after.g[0])||!after.g[0].n.isEx||
      p.d*(after.g[0].x-8)<1.45)continue;
   const prev=stacks.at(-1);
   const linked=prev&&!prev.single&&prev.end+1===k&&prev.d===-p.d;
   const h=linked?prev.h:p.d===1?'L':'R', support=other(h);
   p.h=h;p.lock=v.g;p.center=(l+r)/2;p.support=support;
   for(const [n,j]of p.g.entries())lay19(a,j,h,'fullBlade',s.n.id+1,n);
   for(const [n,j]of p.lock.entries())lay19(a,j,support,'catchStack',p.lock[0].n.id+1,n);
   p.prev=linked?prev:null;stacks.push(p);k=p.end;
 }
 // The last sweep may end with a single clap rather than a HOLD pair.
 for(const prev of [...stacks]){
   if(prev.single)continue;
   const cur=run(prev.end+1);if(!cur||cur.d!==-prev.d)continue;
   const post=rows[cur.end];
   if(!post||post.g.length>2||post.g.length===2&&post.g[1].n.l-post.g[0].n.r>2.81||
      post.air&&!a.airs.some(e=>Math.abs(e.t-post.t)<.01&&post.g.some(j=>j.n.id===e.n.parentId)&&e.n.kind==='air')||
      post.t>cur.g[0].t+cur.g[0].read||!post.g.every(j=>tap(j)&&!j.duet)||post.rails.length||
      post.g.some(j=>cur.d*(j.x-8)>-1.1)||post.t-cur.g.at(-1).t>128)continue;
   cur.prev=prev;cur.h=prev.h;
   for(const [n,j]of cur.g.entries())lay19(a,j,cur.h,'fullBlade',cur.g[0].n.id+1,n);
   for(const [n,j]of post.g.entries())lay19(a,j,prev.support,'catchBeat',post.g[0].n.id+1,n);
   cur.support=prev.support;cur.hit=post;cur.center=beat(post);stacks.push(cur);
 }
 stats.overlapSweeps=waves.reduce((s,x)=>s+x.length,0);
 stats.stackedArrivals=stacks.filter(p=>p.lock).length;
 stats.cornerCatch=stacks.filter(p=>p.single).length;
 return {waves,stacks:stacks.sort((a,b)=>a.k-b.k)};
}

// Bridge above the deck, leaving the contact positions intact. A complete
// sweep has one downstroke. New targets are still projected by capMotion.
function drawPairs20({waves,stacks},tr,lead){
 const join=(arm,previous,k,x,low,owned,held=false)=>{
   const b=previous!=null?Math.max(previous,k-lead-1):null;
   if(b==null){approach19(arm,k,x,lead,low?.132:-.081);return}
   if(k<=b+1)return;
   const z=arm.x[b],dep=arm.rock[b],end=low?.132:-.081;
   for(let i=b+1;i<k;i++){
     if(arm.pads.some(p=>p[i]&&!owned.has(p[i].j)))continue;
     const u=(i-b)/(k-b);
     // Almost constant velocity in the free part, small braking arcs at
     // each seam. Keep the spatial projection continuous before contact.
     const v=.80*u+.20*smooth(u);
     clear(arm,i);arm.forms[i]=undefined;
     arm.x[i]=mix(z,x,v);arm.z[i]=(held?.63:1.28)*Math.sin(u*Math.PI);
     arm.rock[i]=mix(dep,end,v);
   }
 };
 const freeTail=(arm,k,d,owned)=>{
   const anchor=arm.x[k];
   for(let u=1;u<=Math.min(5,lead)&&k+u<arm.n;u++){
     const t=k+u;
     if(arm.reserved?.[t]||arm.pads.some(p=>p[t]&&!owned.has(p[t].j)))break;
     if(arm.pads.some(p=>p[t])){clear(arm,t);arm.forms[t]=undefined}
     if(arm.ground[t])break;
     arm.x[t]=mix(anchor+d*.18,arm.x[t],smooth(u/6));
   }
 };
 for(const group of waves){
   const owned=new Set(group.flatMap(x=>x.g)),prev={};
   for(const [vi,v] of group.entries()){
     const {h,g,d}=v,first=g[0],last=g.at(-1);
     const low=h==='L',arm=tr[h];
     const k0=frame(first.t),k1=frame(last.t);
     const reach=Math.abs(last.x-first.x),span=k1-k0;
     const extra=clamp((reach-.57*span)/2,.17,.78);
     const x0=first.x+d*(first.n.isEx||v.dt<26?Math.min(.35,width(first)*.23):-Math.min(.54,width(first)*.235));
     const x1=last.x-d*Math.min(.27,width(last)*.24);
     // A chained wave is carried by alternate wrists. End the red stroke
     // on its last band when the other hand starts its traversal. Keep
     // the peel and return inside this hand's visible recovery interval.
     const follow=group[vi+1],receive=follow?.next;
     const rapid=reach/span>.56&&g.length>=6&&first.read>=last.t-first.t;
     const returning=rapid&&receive&&receive.t<=first.t+first.read&&
       follow.d===d&&follow.h!==h&&receive.t-last.t<=208&&
       d*(last.x-receive.x)>7&&follow.g[0].t===last.t;
     const extension=returning?0:clamp(Math.ceil((reach-.602*span-.35)/.625),0,5);
     const start=x0+d*extra;
     if(rapid){
       arm.waveFlight??=new Uint8Array(arm.n);
       arm.waveFlight.fill(1,k0,Math.min(arm.n,k1+1));
     }
     join(arm,prev[h],k0,start,low,owned);
     let j=0;
     for(const q of g)label(q,h,'red',[2,3],+low,v.u);
     for(let k=k0;k<=k1;k++){
       while(j+1<g.length&&frame(g[j+1].t)<=k)j++;
       const u=returning?Math.min(1,(k-k0)/(span-1)):(k-k0)/span;
       const x=mix(x0,x1,u);
       aim19(arm,k,g[j],'red',x,low,d*extra*(1-2*u),.30);
     }
     let done=k1;
     for(let k=k1+1;k<=k1+extension&&k<arm.n;k++){
       if(arm.reserved?.[k]||arm.pads.some(p=>p[k]&&!owned.has(p[k].j)))break;
       aim19(arm,k,last,'red',last.x+d*Math.min(.15,width(last)*.12),low,-d*.81,.295);
       done=k;
     }
     prev[h]=done;
     if(returning){
       // Expire the old contact extension, not any later independent input.
       for(let k=k1+1;k<=Math.min(k1+7,arm.n-1);k++){
         if(arm.pads.some(p=>p[k]&&!g.includes(p[k].j)))break;
         if(arm.ground[k]){clear(arm,k);arm.forms[k]=undefined}
       }
     }else freeTail(arm,done,d,owned);
     if(v.root){
       const {bar,h:next}=v.root,otherArm=tr[next],low=next==='L';
       // Do not put down either joined fingertip in the approach
       // lane. Both must have passed the near edge before landing.
       const gap=k1-prev[next],longReturn=gap>5&&gap<26&&
        Math.abs(otherArm.x[prev[next]]-bar.x)>.45*gap;
       const land=k1+(longReturn&&bar.stop>=k1+4?2:0);
       join(otherArm,prev[next],land,bar.x,low,new Set([...owned,bar]));
       if(bar.h===next){
         for(let k=land;k<=Math.min(land+3,bar.stop);k++){
           const w=spanAt(bar.n,time(k),time(k)+bar.read);
           aim19(otherArm,k,bar,'glide',(w[0]+w[1])/2,low);
         }
       }
     }
   }
 }
 for(const p of stacks){
   const {g,h,support,d}=p,arm=tr[h],slow=tr[support],low=h==='L';
   const k0=frame(g[0].t),k1=frame(g.at(-1).t);
   const owned=new Set([...g,...p.lock||[],...p.prev?.lock||[],...p.prev?.g||[]]);
   const x0=g[0].x+d*Math.min(width(g[0])*.21,.81);
   const x1=g.at(-1).x-d*Math.min(width(g.at(-1))*.11,.38);
   join(arm,p.prev?frame(p.prev.g.at(-1).t)+2:null,k0,x0+d*.25,low,owned,true);
   for(const q of g)label(q,h,q.n.kind==='flick'?'flick':'join',[2,3],+low,g[0].n.id+1);
   let j=0;
   for(let k=k0;k<=Math.min(arm.n-1,k1+2);k++){
     while(j+1<g.length&&frame(g[j+1].t)<=k)j++;
     const u=(k-k0)/(k1-k0);
     const x=mix(x0,x1,u);
     aim19(arm,k,g[j],g[j].n.kind==='flick'?'flick':'join',x,low,d*.31*(1-2*u),.292);
   }
   freeTail(arm,k1+2,d,owned);
   if(p.single){
     // The ongoing HOLD keeps its own contact window, tied AIR and release.
     const b=frame(p.single.t),approach=slow.x[b];
     let i=b;
     while(i>k0&&b-i<lead&&!slow.pads.some(v=>v[i-1])&&!slow.reserved?.[i-1])i--;
     if(b-i>5)join(slow,i,b,approach,!low,owned);
     continue;
   }
   const b=frame(p.lock?p.lock[0].t:p.hit.t);
   const prev=p.prev?frame(p.prev.lock[0].n.endMs)-1:null;
   join(slow,prev,b,p.center,!low,owned);
   if(p.lock){
     const ds=[1,2,3,4],z=slow.s;
     const [q,r]=p.lock.slice().sort((u,v)=>z*(u.x-v.x));
     const end=frame(q.n.endMs)-1;
     for(const n of p.lock)label(n,support,'palm',ds,+!low,p.lock[0].n.id+1);
     for(let k=b;k<=end;k++){
       const xs=[-1.32,-.45,.45,1.32].map(e=>p.center+e*z);
       motor(slow,k,p.lock[0],'palm',p.center,+!low,
        {ds,xs,jobs:[q,q,r,r],wrist:p.center,vs:ds.map(()=>low?.352:.663),rock:low?-.081:.132});
     }
   }else{
     drawBeats([{r:p.hit,h:support,kind:'catchBeat',k:b,x:p.center,palm:p.hit.g.length>1,row:+!low,rank:0}],tr,lead);
   }
 }
}

// Supported rotary FLICK. One low wrist maintains the central channels.
// The free wrist descends already moving, sweeps, and rises in one oval.
// No note IDs, optical readings, or timing windows enter the trajectory.
function makeCircles20(a){
 const out=[];
 for(let i=0;i<a.jobs.length;i++){
    const j=a.jobs[i];
    if(j.flow!=='circle'||j.duet||!tap(j)||!j.n.isEx||j.read<140)continue;
    const d=j.x<8?1:-1,seq=[j],h=j.h;
    for(let z=i+1;z<a.jobs.length&&z<i+12;z++){
      const k=a.jobs[z],b=seq.at(-1),dx=(k.x-b.x)*d;
      if(k.flow!=='circle'||k.duet||k.h!==h||k.t<=b.t||k.t-b.t>31||dx<.51||dx>4.3||
         k.t-j.t>Math.min(136,j.read)||!['tap','flick'].includes(k.n.kind))break;
      seq.push(k);
    }
    const tail=seq.at(-1);
    if(seq.length<4||!seq.some(v=>v.n.kind==='flick')||d*(tail.x-j.x)<7||width(tail)<1.5)continue;
    const start=j.x+d*(width(j)*.5-.092);
    const end=tail.x-d*(width(tail)*.5+.185);
    const gap=d*(end-start);if(gap<4.4||gap>10.6)continue;
    const k0=frame(j.t)-1,k1=frame(tail.t),m=Math.max(k1-k0+1,Math.ceil((gap-2.88)/.583));
    if(k0<3||k0+m-k1>8)continue;
    const unit=j.n.id+1;
    const prev=out.at(-1);
    const link=prev&&h===prev.h&&d===prev.d&&j.t-prev.j.t<=prev.j.read&&
      j.t-prev.tail.t>=142&&j.t-prev.tail.t<=315&&i===prev.last+1;
    if(a.jobs[i+seq.length]?.t<time(k0+m+1))continue;
    out.push({j,h,d,seq,start,end,k0,k1:k0+m,tail,unit,last:i+seq.length-1,prev:link?prev:null});
    i+=seq.length-1;
 }
 return out;
}

function circlePad20(group,tr,lead){
 const {j,h,d,seq,start,end,k0,k1,tail,unit,prev}=group;
 const arm=tr[h];
 if(k1+2>=arm.n)return;
 const at=start+1.441*d,finish=end-1.441*d;
 const owned=new Set(seq);
 // No new grip is allowed to erase a sustained note or an independent head.
 for(let k=k0;k<=k1;k++){
   if(arm.pads.some(p=>p[k]&&!owned.has(p[k].j)))return;
 }
 const low=false;
 const next=group.next;
 // The connected flight here is the existing return of this arm.
 // Test the moving boundary of the preceding stroke. The initial entry
 // remains subject to the final whole-chart, three-axis motion budget.
 let arc=null;
 if(next&&k1<next.k0&&next.k0<arm.n&&next.tail.t<=j.t+j.read){
   const paid=new Set([...owned,...next.seq]), k2=next.k0;
   let free=true;
   for(let u=k1+1;u<k2&&free;u++)if(arm.pads.some(p=>p[u]&&!paid.has(p[u].j)))free=false;
   if(free)arc=linkedArc(group,next,lead,prev?.arc?.vs.slice(-15)??[{x:50*d,y:0,z:0}],{palm:true});
 }
 if(prev?.arc){
   for(let k=prev.k1+1;k<k0;k++){
     const point=prev.arc.points[k-prev.k0];
     if(arm.pads.some(v=>v[k]&&!owned.has(v[k].j)&&!prev.seq.includes(v[k].j)))continue;
     clear(arm,k);arm.forms[k]=undefined;
     arm.x[k]=point.x;arm.rock[k]=point.rock;arm.z[k]=point.z;
   }
 }else if(!prev||!prev.done){
   approach19(arm,k0,at-.78*d,lead,-.081);
   for(let k=Math.max(0,k0-3);k<k0;k++){
     if(arm.ground[k])continue;
     arm.x[k]=at-(k0-k)*.42*d;
     arm.z[k]=Math.min(arm.z[k],(k0-k)*.59);
   }
 }else{
   const a=prev.k1,b=k0,N=b-a;
   const x0=prev.finish,x1=at;
   const from=Math.max(a,k0-lead);
   if(N>10&&from===a){
     // The initial and terminal velocity have the ground sweep's sign.
     // Bound the cross-board return independently of vertical lift.
     const ease=Math.min(3,Math.floor(N/5));
     let ramp=0,free=0;
     const blend=[];
     for(let u=1;u<=N;u++){
        const q=Math.max(0,1-Math.min(u-1,N-u)/ease);
        blend.push(q);ramp+=q;free+=1-q;
     }
     const entry=d*.068,back=clamp((x1-x0-ramp*entry)/free,-.68,.68);
     let z=x0;
     for(let k=a+1;k<b;k++){
       const q=k-a;
       z+=entry*blend[q-1]+back*(1-blend[q-1]);
       if(arm.pads.some(v=>v[k]&&!owned.has(v[k].j)&&!prev.seq.includes(v[k].j)))continue;
       clear(arm,k);arm.forms[k]=undefined;
       arm.x[k]=clamp(z,.38,15.62);arm.rock[k]=-.081;
       arm.z[k]=Math.min(4.55,q*.612,(N-q)*.598);
     }
   }
 }
 for(const cmd of seq){
   cmd.duet={kind:'orbit',unit,rank:seq.indexOf(cmd),row:0};
   label(cmd,h,cmd.n.kind==='flick'?'flick':'brush',[1,2,3,4],0,unit);
 }
 let phase=0;
 for(let k=k0;k<=k1;k++){
   while(phase<seq.length-1&&k>=frame(seq[phase+1].t))phase++;
   const f=(k-k0)/(k1-k0);
   const p=arc?.points?.[k-k0];
   const wx=p?.x??mix(at,finish,f),u=seq[phase];
   const xs=p?p.pads.map(v=>v.x):[-1.02,-.34,.34,1.02].map(z=>wx+z*arm.s+d*(2*f-1)*.74);
   const x=(xs[0]+xs[3])*.5;
   motor(arm,k,u,u.n.kind==='flick'?'flick':'brush',x,0,
      {ds:[1,2,3,4],xs,wrist:wx,vs:[.344,.344,.344,.344],rock:-.081});
 }
 group.finish=finish;group.done=true;group.arc=arc;
}

// Erase only superseded pre-solver FLICK tails. This runs before hazard
// avoidance and physical projection. The judge still sees the actual pose.
function finishFlicks20(tr,jobs,stats){
 for(const j of jobs){
   const run=j.finalStroke20;
   if(!run||!j.duet||!tr[run.h])continue;
   const arm=tr[run.h],base=frame(j.t);
   if(run.first>base+2||run.last<base-1||run.last>=j.stop)continue;
   const touched=arm.pads.some(p=>p[run.last]?.j===j);
   if(!touched)continue;
   // When the old continuation is still needed, drive it with exactly
   // the same digits and wrist as the preceding swipe. A different
   // note or an intervening release ends this possibility permanently.
   const ds0=arm.pads.flatMap((a,i)=>a[run.last]?.j===j?[i]:[]);
   let carried=ds0.length>=2&&ds0.every((id,n)=>n===0||id===ds0[n-1]+1);
   for(let k=run.last+1;k<=Math.min(j.stop,arm.n-1);k++){
     const old=arm.pads.map(p=>p[k]).filter(Boolean);
     carried=carried&&old.length>0&&old.every(p=>p.j===j)&&!arm.holdArm?.[k]&&!arm.reserved?.[k];
     if(carried){
       const prev=ds0.map(i=>arm.pads[i][k-1]);
       const dx=arm.x[k-1]-arm.x[k-2];
       const step=clamp(dx*.89,-.51,.51);
       const desired=clamp(arm.x[k-1]+step,.44,15.56),move=desired-arm.x[k-1];
       const xs=prev.map(p=>clamp(p.x+move,.08,15.92));
       if(xs.every((x,i)=>!i||arm.s*(x-xs[i-1])>.25)){
         for(const a of arm.pads)a[k]=undefined;
         for(const [id,d]of ds0.entries())arm.pads[d][k]={...prev[id],x:xs[id]};
         arm.x[k]=desired;arm.rock[k]=arm.rock[k-1];arm.z[k]=0;arm.ground[k]=1;
         arm.forms[k]={...arm.forms[k-1],ds:ds0,dots:xs};
         stats.continuedFlicks=(stats.continuedFlicks||0)+1;
         continue;
       }
       carried=false;
     }
     let drop=0;
     for(const a of arm.pads)if(a[k]?.j===j){a[k]=undefined;drop++}
     if(!drop)continue;
     const ds=[];
     for(let i=0;i<arm.pads.length;i++)if(arm.pads[i][k])ds.push(i);
     arm.ground[k]=Number(ds.length>0);
     const form=arm.forms[k];
     if(form?.ds?.some(i=>!ds.includes(i)))arm.forms[k]=undefined;
     if(!ds.length&&!arm.reserved?.[k]&&!arm.holdArm?.[k]){
       const t=k-run.last;
       arm.x[k]=mix(arm.x[run.last],arm.x[k],smooth(t/5));
       arm.z[k]=Math.max(arm.z[k],Math.min(.26,.08*t));
     }
     stats.endedFlickPads=(stats.endedFlickPads??0)+drop;
   }
 }
}

// Count independent onsets, never fresh sensor edges inside a coupled grip.
// The fourth rapid stroke cannot be paid by the same isolated finger.
// Try the free hand with a planted pair. If neither arm can be prepared,
// leave that attack unplayed and let the unmodified judge score it.
function reassignSingles20(a,tr,lead,stats){
 stats.distributedSingles=stats.declinedSingles=0;
 for(const h of hands){
   const hand=tr[h],y=other(h),arm=tr[y];
   let last=-Infinity,previous=-1,streak=0;
   for(const j of a.jobs){
     if(j.h!==h||j.n.kind!=='tap'||j.n.isEx)continue;
     const k=frame(j.t);
     if(k<1||k+3>=hand.n)continue;
     const owned=[];
     for(let i=0;i<5;i++)if(hand.pads[i][k]?.j===j)owned.push(i);
     if(owned.length!==1||j.sweep||j.stroke||j.follow||j.run||j.rail||j.coast||
        j.duet&&j.duet.kind!=='turnExit'||j.beat||j.entry?.coordinated||
        hand.pads.some(p=>p[k]&&p[k].j!==j)||hand.pads[owned[0]][k-1]){streak=0;continue}
     const id=owned[0];
     if(j.t-last<=.01)continue;
     streak=id===previous&&j.t-last<=94.01?streak+1:1;
     last=j.t;previous=id;
     if(streak<=3)continue;
     const stop=Math.min(hand.n-1,Math.max(k,j.stop));
     const limit=Math.min(18,lead,k);
     let b=k;
     while(k-b<limit&&!arm.ground[b-1]&&!arm.reserved?.[b-1]&&!arm.holdArm?.[b-1])b--;
     let free=lead>=6&&j.read>=90&&k-b>=5&&width(j)>=1.9;
     const wx=clamp(j.x+sign(y)*.63,.65,15.35);
     if(Math.abs(arm.x[b]-wx)>(k-b-2)*.43)free=false;
     for(let d=b;d<Math.min(arm.n,k+8)&&free;d++)
       if(arm.ground[d]||arm.reserved?.[d]||arm.soft?.[d]||arm.holdArm?.[d]||arm.slots[d].length||
          arm.pads.some(p=>p[d]))free=false;
     for(let d=k;d<=stop;d++){
       for(const p of hand.pads)if(p[d]?.j===j)p[d]=undefined;
       hand.ground[d]=Number(hand.pads.some(p=>p[d]));
       if(!hand.ground[d])hand.forms[d]=undefined;
     }
     if(free){
       assigned(j,y,'sharePulse',0,+(y==='L'));
       drawBeats([{r:{g:[j]},h:y,kind:'sharePulse',rank:0,row:+(y==='L'),k,x:j.x,palm:false}],tr,lead);
       streak=0;stats.distributedSingles++;
     }else{
       stats.declinedSingles++;
       j.entry.fingers=j.entry.strikes=[];j.entry.primaryFinger=null;
       j.entry.shortBadge=j.entry.badgeText='恢复';
     }
   }
 }
}

// Repeated broad overlapping flanks. Assign by lane family (including
// when the bands approach the middle), not by whichever hand is nearest.
function pairedRub20(rows,stats){
 const out=[];
 const pick=r=>r&&r.g.length===1&&!r.air&&!r.rails.length&&tap(r.g[0])&&
   width(r.g[0])>=5.95&&width(r.g[0])<=10.05&&!r.g[0].duet?r.g[0]:null;
 for(let i=0;i+7<rows.length;i++){
   const a=pick(rows[i]),b=pick(rows[i+1]);if(!a||!b||b.n.isEx===a.n.isEx)continue;
   const dt=b.t-a.t,d=Math.sign(b.x-a.x);
   if(dt<21||dt>38.6||a.read<dt*7||Math.abs(b.x-a.x)<3||!d)continue;
   const pairs=[[a],[b]];
   let k=i+2;
   for(;k<rows.length;k++){
     const n=pick(rows[k]),ix=(k-i)%2,seq=pairs[ix],p=seq.at(-1),side=pairs[1-ix].at(-1);
     if(!n||n.n.isEx!==p.n.isEx||Math.abs(rows[k].before-dt)>2.1||
       Math.abs(n.x-p.x)>2.13||Math.min(n.n.r,p.n.r)+1-Math.max(n.n.l,p.n.l)<4||
       (n.x-side.x)*(ix?d:-d)<-.13)break;
     seq.push(n);
   }
   if(pairs[1].length<4)continue;
   const start=a.t,stop=rows[k-1].t;
   for(const [q,seq]of pairs.entries()){
     const h=(q?d:-d)<0?'L':'R',u=seq[0].n.id+1;
     for(const [z,j]of seq.entries()){
       lockShot(j,h,'pairedRub',z,+(h==='L'),u);j.beat=false;
       j.entry.role=j.role='TAP_SLIDE';
     }
     out.push({h,seq,start,stop});
   }
   i=k-1;
 }
 stats.pairedScrubs=out.length/2;
 return out;
}
function pressRub20({h,seq,start,stop},tr,lead){
 const arm=tr[h],d=arm.s,low=h==='L',a=frame(seq[0].t),b=frame(seq.at(-1).t);
 const ds=[1,2],depth=low?.663:.32;
 const centerAt=q=>clamp(q.x+d*.57,q.n.l+1.47,q.n.r+1-1.47);
 for(const q of seq)label(q,h,'rub',ds,+low);
 approach19(arm,a,centerAt(seq[0])+d*1.53,lead,low?.11:-.08);
 let ix=0;
 for(let k=a;k<=Math.min(b+1,arm.n-1);k++){
   while(ix+1<seq.length&&frame(seq[ix+1].t)<=k)ix++;
   const q=seq[ix],r=seq[ix+1],p=r?(k-frame(q.t))/(frame(r.t)-frame(q.t)):0;
   if(k>b&&arm.pads.some(v=>v[k]&&v[k].j.t>stop+.1))break;
   const u=(k-frame(start))*Math.PI/9.25;
   const home=mix(centerAt(q),centerAt(r??q),smooth(p));
   const x=clamp(home+d*.97*Math.cos(u),q.n.l+.46,q.n.r+.54);
   const v=depth+.121*d*Math.sin(u);
   motor(arm,k,q,'rub',x,+low,{ds,xs:[x-d*.26,x+d*.26],vs:[v,v],
    rock:(low?.11:-.08)+.069*d*Math.sin(u),wrist:x+d*.68});
 }
}
// Two same-way traversals. A return from the far edge is slower than
// lowering the free arm across it. Start the second stroke on its own
// leading edge, even when the associated AIR points down and across.
function doubleFlick20(a,rows,stats){
 const out=[];
 const flick=r=>r&&!r.rails.length&&r.g.length===1&&!r.g[0].duet&&
    r.g[0].n.kind==='flick'?r.g[0]:null;
 function run(i){
    const j=flick(rows[i]);if(!j||Math.abs(j.x-8)<5.18||width(j)>4.1)return;
    const d=j.x<8?1:-1,g=[j],dt=rows[i].after;
    if(dt<16||dt>60||j.read<4*dt)return;
    for(let b=i+1;b<i+12;b++){
      const n=flick(rows[b]),p=g.at(-1);
      if(!n||n.t-j.t>j.read||Math.abs(n.t-p.t-dt)>2.5||
         width(n)>4.51||(n.x-p.x)*d<.8||(n.x-p.x)*d>4.52)break;
      g.push(n);
    }
    if(g.length<4||(g.at(-1).x-j.x)*d<11||g.at(-1).t-j.t<84)return;
    return {g,d,dt};
 }
 for(let i=0;i<rows.length;i++){
   const p=run(i);if(!p)continue;
   const q=run(i+p.g.length);
   if(!q||q.d!==p.d||Math.abs(p.g[0].x-q.g[0].x)>1.85||q.g[0].t-p.g.at(-1).t>85||
     q.g[2].t>p.g[0].t+p.g[0].read||q.dt>p.dt*1.45)continue;
   const t=p.g[0].t;
   const lifts=a.airs.filter(f=>f.sustain&&f.t<t-1&&f.n.endMs>t+69);
   if(lifts.length&&(!a.airs.some(f=>f.n.parentId===q.g[0].n.id&&f.n.airDir===(p.d>0?'downright':'downleft'))||
      lifts.some(f=>Math.abs(f.n.endMs-q.g[0].t)>.35||f.n.kind!=='airhold')))continue;
   p.h=p.d>0?'L':'R';q.h=other(p.h);
   for(const f of lifts)skyLock19(f,q.h);
   for(const v of [p,q]){
     const unit=v.g[0].n.id+1;
     for(const [z,j]of v.g.entries())lay19(a,j,v.h,'fullBlade',unit,z);
   }
   out.push([p,q]);i+=p.g.length+q.g.length-1;
 }
 stats.flickRelays=out.length;
 return out;
}
function drawDouble20(pair,tr,lead){
 const owned=new Set(pair.flatMap(v=>v.g));
 for(const [id,v] of pair.entries()){
   const {g,d,h}=v,arm=tr[h],first=g[0],last=g.at(-1),a=frame(first.t),b=frame(last.t);
   const low=h==='L',x0=first.x+d*(v.cross||v.early?.91:-.07),x1=last.x+d*(v.cross||v.early?-.56:.33);
   const length=Math.max(b-a,Math.ceil(Math.abs(x1-x0)/.805));
   const start=a-(length>b-a+2?1:0),end=Math.min(arm.n-1,start+length);
   const coast=length>b-a+2&&width(last)<2.6?2:0;
   const step=Math.abs(x1-x0)/length,extra=clamp((step-.56)*3.6,0,.76);
   if(id||v.cross){
     let begin=Math.max(0,start-Math.min(lead,25));
     for(let k=start-1;k>begin;k--)if(arm.pads.some(p=>p[k]&&!owned.has(p[k].j))){begin=k;break}
     const src=arm.x[begin],dep=arm.rock[begin];
     for(let k=begin+1;k<start;k++){
       const u=(k-begin)/(start-begin);
       clear(arm,k);arm.forms[k]=undefined;
       arm.x[k]=mix(src,x0+d*extra,.72*u+.28*smooth(u));
       arm.rock[k]=mix(dep,low?.132:-.081,smooth(u));
       arm.z[k]=mix(arm.z[begin],0,Math.min(1,u*1.2))+4.28*Math.sin(Math.PI*u);
       arm.dir[k]=d>0?'downright':'downleft';
     }
   }else approach19(arm,start,x0+d*extra,lead,low?.132:-.081);
   let idx=0;
   for(const j of g)label(j,h,tap(j)?'red':'flick',[2,3],+low);
   arm.waveFlight??=new Uint8Array(arm.n);
   arm.waveFlight.fill(1,start,end+1);
   for(let k=start;k<=end;k++){
     if(k>b&&arm.pads.some(p=>p[k]&&!owned.has(p[k].j)))break;
     while(idx+1<g.length&&frame(g[idx+1].t)<=k)idx++;
     const u=(k-start)/length;
     aim19(arm,k,g[idx],tap(g[idx])?'red':'flick',mix(x0,x1,u),low,d*extra*(1-2*u),.273);
   }
   for(let k=end+1;k<Math.min(end+8,arm.n);k++){
     if(arm.pads.some(p=>p[k]&&!owned.has(p[k].j)))break;
     if(k<=end+coast){aim19(arm,k,last,'flick',x1+d*.34*(k-end),low,-d*.73,.26);continue}
     if(arm.ground[k]){clear(arm,k);arm.forms[k]=undefined}
   }
 }
}

// The rising hand lands on the far side on a directed EX cue.
// Keep the held-side wrist for the incoming red rhythm.
function airReturns20(a,rows,stats){
 const out=[];
 for(let i=0;i+5<rows.length;i++){
   const r=rows[i],q=r.g[0];if(!r.air||r.g.length!==1||r.rails.length||!tap(q)||!q.n.isEx||q.duet||
     Math.abs(q.x-8)<4.5||q.read<155||width(q)<2)continue;
   const d=q.x<8?1:-1,h=d>0?'R':'L';
   const down=a.airs.find(x=>x.n.parentId===q.n.id&&x.n.airDir===(d>0?'downright':'downleft'));
   if(!down)continue;
   const g=[q],dt=r.after;
   if(dt<17||dt>41)continue;
   let b=i+1;
   for(;b<Math.min(rows.length,i+9);b++){
     const z=rows[b],u=z.g[0],p=g.at(-1);
     if(u.duet||z.g.length!==1||z.rails.length||u.n.kind!=='flick'||u.t-q.t>q.read||
        Math.abs(u.t-p.t-dt)>3||(u.x-p.x)*d<.65||(u.x-p.x)*d>4.36)break;
     g.push(u);
   }
   const end=g.at(-1),n=rows[b]?.g[0];
   if(!n||g.length<4||!tap(n)||n.n.isEx||n.t-q.t>q.read||n.t-end.t<42||n.t-end.t>110||
      (end.x-q.x)*d<10.4||Math.abs(n.x-q.x)>2.6)continue;
   let prev=rows[i-1],prior=null;
   // A previous same-direction EX + FLICK can lead the air transfer.
   if(prev&&prev.g.length===1&&prev.g[0].n.kind==='flick'&&i>=4){
     const heads=rows[i-4],initial=heads.g.find(w=>tap(w)&&w.n.isEx&&Math.abs(w.x-q.x)<1.6);
     const blades=rows.slice(i-3,i);
     if(!initial||initial.duet||heads.g.length>3||heads.g.some(w=>w.duet||!tap(w)||!w.n.isEx)||
      !blades.every((rr,b)=>rr.g.length===1&&!rr.g[0].duet&&rr.g[0].n.kind==='flick'&&
        Math.abs(rr.before-dt)<2&&Math.abs(rr.g[0].x-g[b+1].x)<1.1)||
       q.t-heads.t>heads.read||q.t-prev.t<135)continue;
     prior=[initial,...blades.map(rr=>rr.g[0])];prev=heads;
   }
   if(!prev||q.t-prev.t<166||q.t-prev.t>440||prev.rails.length)continue;
   const up=a.airs.filter(x=>Math.abs(x.t-prev.t)<.1&&x.n.airDir===(d>0?'upleft':'upright'));
   if(!up.length||!up.some(x=>(x.x-q.x)*d>5))continue;
   const bases=prev.g.filter(n=>life(n)&&Math.abs(n.n.endMs-q.t)<2.2&&Math.abs(n.x-q.x)<3.1);
   // If the flight originates in a prior sweep the earlier stroke
   // must have released, otherwise it remains a genuine occupation.
   if(bases.length>1||a.airs.some(x=>x.sustain&&x.n.endMs>q.t+2&&x.t<q.t-1))continue;
   for(const u of up)skyLock19(u,h);
   if(prior){
     const side=other(h);
     for(const [z,j]of prior.entries())lay19(a,j,side,'fullBlade',prior[0].n.id+1,z);
     for(const n of prev.g)if(n!==prior[0])lay19(a,n,h,'loft',prev.g[0].n.id+1);
     out.push([{g:prior,h:side,d,dt,early:true}]);
   }
   for(const bar of bases)if(!bar.duet)bar.h=bar.fixed=bar.entry.hand=bar.owner=other(h);
   for(const [z,j]of g.entries())lay19(a,j,h,'fullBlade',q.n.id+1,z);
   skyLock19(down,h);
   out.push([{g,d,h,dt,cross:true}]);i=b-1;
 }
 stats.bladeReturns=out.length;
 return out;
}

// A side support hands off to its own diagonal air while the other
// hand makes an uninterrupted out-and-back sweep. Land each on its
// original flank, including the tied EX and sustain head.
function railArc20(a,rows,stats){
 const all=[];
 for(let i=0;i+7<rows.length;i++){
   const r=rows[i],j=r.g[0];if(!r.air||r.g.length!==1||!tap(j)||j.duet||
      Math.abs(j.x-8)<4.7||r.after<24||r.after>49||r.read<180)continue;
   const d=j.x<8?1:-1,h=d>0?'L':'R',y=other(h),dt=r.after;
   const held=a.airs.find(p=>Math.abs(p.t-j.t)<.1&&p.n.airDir===(d<0?'upleft':'upright')&&
     d*(p.x-j.x)>7.2);
   if(!held)continue;
   const group=[j];let u=i+1,bends=0,dir=d,peak=null;
   for(;u<Math.min(rows.length,i+14);u++){
     const v=rows[u],b=v.g[0],z=group.at(-1);
     if(v.rails.length||v.g.length!==1||b.duet||b.n.kind!=='flick'||
        b.t-j.t>r.read||Math.abs(b.t-z.t-dt)>2.35)break;
     const dx=b.x-z.x;if(Math.abs(dx)<.7||Math.abs(dx)>3.8)break;
     if(dx*dir<0){peak=z;bends++;dir=-dir}
     group.push(b);
   }
   const tail=rows[u];if(group.length<7||!tail||bends!==1||!peak||d*(peak.x-j.x)<9||
    tail.t-j.t>r.read||tail.t-group.at(-1).t>dt*1.38||tail.rails.length||
    tail.g.some(x=>x.duet)||tail.g.length>4)continue;
   const bar=tail.g.find(p=>life(p)&&Math.abs(p.x-held.x)<2.1&&p.n.endMs-p.t>=90);
   const home=tail.g.find(p=>tap(p)&&p.n.isEx&&Math.abs(p.x-j.x)<2.1);
   if(!bar||!home||Math.abs(home.x-group.at(-1).x)>3.7||
      tail.g.some(p=>p!==home&&p!==bar&&(!tap(p)||!p.n.isEx||Math.abs(p.x-bar.x)>1.2)))continue;
   const down=a.airs.find(x=>Math.abs(x.t-tail.t)<.1&&x.n.airDir===(d>0?'downleft':'downright')&&Math.abs(x.x-bar.x)<2.2);
   if(!down)continue;
   skyLock19(held,y);skyLock19(down,y);
   for(const [z,p]of [...group,home].entries())lay19(a,p,h,'fullBlade',j.n.id+1,z);
   for(const p of tail.g)if(p!==home)lay19(a,p,y,'station',bar.n.id+1);
   const nr=rows[u+1],n=nr?.g[0];
   let spare;
   if(nr&&nr.g.length===1&&tap(n)&&!n.duet&&!nr.air&&nr.before>=117&&nr.before<185&&
      n.t<bar.n.endMs-112&&Math.abs(n.x-bar.x)<1.3&&n.t<=home.t+home.read&&nr.rails.length===1){
     const [L,R]=spanAt(bar.n,n.t,n.t+n.read);
     if((L>=n.n.r+3||R<=n.n.l-2)&&width(n)>=2.8){lay19(a,n,h,'reach');spare=n}
   }
   all.push({g:[...group,home],d,h,y,bar,peak,dt,spare});i=u-1;
 }
 stats.edgeRetakes=all.length;return all;
}
function drawArc20(e,tr,lead){
 const {g,d,h,y,bar,peak}=e,arm=tr[h],support=tr[y],low=h==='L';
 const first=g[0],last=g.at(-1),a=frame(first.t),b=frame(last.t),knee=frame(peak.t);
 const x0=first.x+d*.52,x1=peak.x-d*.32,x2=last.x+d*.54;
 approach19(arm,a,x0+d*.65,lead,low?.132:-.081);
 arm.waveFlight??=new Uint8Array(arm.n);arm.waveFlight.fill(1,a,b+1);
 for(const j of g)label(j,h,tap(j)?'red':'flick',[2,3],+low);
 let ix=0;
 for(let k=a;k<=b+1;k++){
   while(ix+1<g.length&&frame(g[ix+1].t)<=k)ix++;
   const p=g[ix],back=k>knee;
   const u=back?Math.min(1,(k-knee)/(b-knee)):(k-a)/(knee-a);
   const t=back?u*.78+.22*u*u:u*1.22-.22*u*u;
   const x=back?mix(x1,x2,t):mix(x0,x1,t);
   aim19(arm,k,p,tap(p)?'red':'flick',x,low,d*.78*(back?2*u-1:1-2*u),.27);
 }
 label(bar,y,'glide',[1,2],+!low);
 for(let k=b;k<=Math.min(b+3,bar.stop);k++)motor(support,k,bar,'glide',bar.x,+!low);
 if(e.spare){
   const n=e.spare,end=frame(n.t),sx=n.x-d*Math.min(1.32,width(n)*.34);
   label(n,h,'join',[2,3],+low);
   const from=b+1,until=frame(bar.n.endMs),at=arm.x[from],back=arm.x[until];
   for(let k=b+2;k<until;k++){
     const [l,r]=spanAt(bar.n,time(k),time(k)+bar.read);
     motor(support,k,bar,'glide',(l+r)/2,+!low);
     if(k===end||k===end+1){aim19(arm,k,n,'join',sx,low);continue}
     const arriving=k<=end,u=arriving?(k-from)/(end-from):(k-end-1)/(until-end-1);
     clear(arm,k);arm.forms[k]=undefined;
     arm.z[k]=.87*Math.sin(Math.PI*u);arm.rock[k]=low?.132:-.081;
     arm.x[k]=mix(arriving?at:sx,arriving?sx:back,u*.9+smooth(u)*.1);
   }
 }
}

// A pair of tied flanks surrounding a continuous red turn. Separate
// the returning EX accents from the hand following the red bands.
function returnStroke20(a,rows,stats){
 const plans=[];
 for(let i=0;i+9<rows.length;i++){
   const r=rows[i],dt=r.after;
   if(r.g.length!==2||r.rails.length||r.air||!r.g.every(v=>tap(v)&&v.n.isEx&&!v.duet)||
      dt<18||dt>33||r.read<dt*10||Math.abs(r.g[1].x-r.g[0].x)<10)continue;
   const mids=[];let z=i+1;
   for(;z<i+18&&rows[z];z++){
     const v=rows[z],j=v.g[0];if(v.rails.length||v.air||v.g.length!==1||j.duet||!tap(j)||Math.abs(v.before-dt)>2.2||v.t>r.t+r.read)break;
     mids.push(j);
   }
   const last=rows[z];if(mids.length<9||!last||last.t>r.t+r.read||last.rails.length||last.air||
      Math.abs(last.before-dt)>2.2||last.g.some(v=>v.duet||(!life(v)&&(!tap(v)||!v.n.isEx))))continue;
   const ys=mids.filter(p=>p.n.isEx),half=mids.indexOf(ys[0]);
   if(ys.length!==1||half<4||mids.length-1<half+4||Math.abs(2*half+1-mids.length)>1)continue;
   const mid=ys[0],d=mid.x>8?-1:1,h=d<0?'R':'L',owner=other(h);
   const sides=r.g.slice().sort((l,u)=>d*(l.x-u.x));
   if(Math.abs(mid.x-sides[0].x)>2.7)continue;
   const tails=sides.map(v=>last.g.find(q=>tap(q)&&Math.abs(q.x-v.x)<1));
   if(!tails.every(Boolean)||last.g.some(v=>!tails.some(p=>Math.abs(p.x-v.x)<1)))continue;
   const first=[sides[0],...mids.slice(0,half)],second=[...mids.slice(half+1),tails[0]];
   const ok=(g,w)=>g.every((j,q)=>width(j)<=4.1&&(!q||((j.x-g[q-1].x)*w>=.9&&(j.x-g[q-1].x)*w<3.75)));
   if(!ok(first,d)||!ok(second,-d)||Math.abs(first.at(-1).x-sides[1].x)>1.6||Math.abs(second[0].x-sides[1].x)>1.6)continue;
   const end=[sides[1],mid,tails[1]];
   for(const [o,v]of [...first,...second].entries())lay19(a,v,h,'turn',first[0].n.id+1,o);
   for(const q of end)lay19(a,q,owner,'station');
   for(const q of last.g)if(life(q))lay19(a,q,Math.abs(tails[0].x-q.x)<1?h:owner,'station');
   plans.push({first,second,h,owner,d,end});i=z;
 }
 stats.reverseRails=plans.length;return plans;
}
function drawReturn20(p,tr,lead){
 const {first,second,h,owner,d,end}=p;
 const arm=tr[h],base=tr[owner],low=h==='L',jobs=[...first,...second];
 const a=frame(first[0].t),b=frame(first.at(-1).t),c=frame(second[0].t),e=frame(second.at(-1).t);
 const start=Math.max(0,a-1),finish=Math.min(arm.n-1,e+1);
 const from=first[0].x+d*.72,turn=first.at(-1).x-d*.47,to=second.at(-1).x+d*.66;
 approach19(arm,start,from+d*.62,lead,low?.132:-.081);
 arm.waveFlight??=new Uint8Array(arm.n);arm.waveFlight.fill(1,start,finish+1);
 for(const j of jobs)label(j,h,'red',[2,3],+low);
 let index=0;
 for(let k=start;k<=finish;k++){
   while(index+1<jobs.length&&k>=frame(jobs[index+1].t))index++;
   const retreat=k>c,between=k>b&&k<=c;
   const u=retreat?(k-c)/(finish-c):Math.min(1,(k-start)/(b-start));
   const x=between?turn+d*.85*Math.sin(Math.PI*(k-b)/(c-b)):retreat?mix(turn,to,u):mix(from,turn,u);
   aim19(arm,k,jobs[index],'red',x,low,d*.74*(retreat?2*u-1:1-2*u),.243);
   for(const i of [2,3])arm.pads[i][k].v=(retreat||between&&k>=(b+c)/2)!==low?.67:.33;
 }
 const periods=end.map(q=>frame(q.t)),xs=end.map((q,i)=>q.x+d*(i?.99:-.83)*(i===2?-1:1));
 let previous;
 for(let m=0;m<end.length;m++){
   const j=end[m],k=periods[m],x=xs[m];
   if(!m)approach19(base,k,x,lead,low?-.081:.132);
   else{
     const before=periods[m-1]+1;
     for(let r=before+1;r<k;r++){
       const u=(r-before)/(k-before);
       clear(base,r);base.forms[r]=undefined;base.z[r]=.93*Math.sin(u*Math.PI);
       base.x[r]=mix(previous,x,.88*u+.12*smooth(u));base.rock[r]=low?-.081:.132;
     }
   }
   label(j,owner,'join',[2,3],+!low);
   for(let y=k;y<=k+1;y++)aim19(base,y,j,'join',x,!low);
   previous=x;
 }
}
