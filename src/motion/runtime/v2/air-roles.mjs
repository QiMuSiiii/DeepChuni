// Bimanual roles for anchored patterns and periodic crossing chords.
// Read only the visible note geometry and previous commitments. The actual
// sensor, declared AIR requirements and mine map are independent of this pass.
import {spanAt} from './group-planner.mjs';
const {abs,max,min}=Math;
const clamp=(x,a,b)=>min(b,max(a,x));
const frame=t=>Math.floor(t*.12+1e-6);
const other=h=>h==='L'?'R':'L',side=x=>x<8?'L':'R';
const tap=j=>j?.n.kind==='tap',flick=j=>j?.n.kind==='flick',bar=j=>j?.n.kind==='slide'||j?.n.kind==='hold';
const w=j=>j.n.r+1-j.n.l;
const direction=v=>v.n.airDir?.endsWith('left')?-1:v.n.airDir?.endsWith('right')?1:0;
const dir=h=>h==='L'?1:-1;
const up=v=>v.n.airDir?.startsWith('up'),down=v=>v.n.airDir?.startsWith('down');
const band=js=>[min(...js.map(j=>j.n.l)),max(...js.map(j=>j.n.r+1))];
const centre=js=>{const [l,r]=band(js);return (l+r)*.5};
const same=(a,b)=>a.n.l===b.n.l&&a.n.r===b.n.r;
const add=(q,k)=>q[k]=(q[k]??0)+1;
const simple=(js,r)=>js.length&&js.length<=3&&!r.rubbingHand&&
 js.every((a,i)=>tap(a)&&!a.fixed&&(!i||a.n.l-js[i-1].n.r<=1.35))&&
 (js.length<3||js[2].n.l-js[0].n.r<4.6)&&band(js)[1]-band(js)[0]<=9;
function beat(js,h,name,fix){
 for(const j of js){fix(j,h,name);j.beat=js.length>2?'palm':'join';j.palmAt=j.x}
}
// Maintain the side of a metronomic brick. If the other part moves to
// its far side, alternate whole hands through that excursion. Do not
// reinterpret a stationary trill or a parallel shift as a crossing.
function alternating(rows,q,fix){
 const points=rows.map(r=>{
  if(r.as.length||r.held.length||!simple(r.js,r))return null;
  const [l,b]=band(r.js);return {t:r.t,x:(l+b)/2,l,b,js:r.js};
 });
 let live=null;
 const equal=(a,b)=>a&&b&&abs(a.l-b.l)<.42&&abs(a.b-b.b)<.42&&a.js.length===b.js.length;
 for(let i=0;i<rows.length;i++){
   const a=points[i];
   if(!a){live=null;continue}
   if(live&&rows[i+1]?.t-a.t<min(a.js[0].read,live.dt*.71))live=null;
   if(live&&abs((a.t-live.last)-live.dt)<2.1){
     const anchor=((i-live.start)&1)===0;
     if(anchor?equal(a,live.a):abs(a.x-live.a.x)>=2.45&&
       (a.l>=live.a.b-.2||a.b<=live.a.l+.2)){
       const hand=anchor?live.h:other(live.h);
       beat(a.js,hand,'brickRun',fix);live.last=a.t;
       if(!anchor&&dir(hand)*(a.x-live.a.x)>2.45)add(q,'crossBrick');
       continue;
     }
   }
   live=null;
   if(a.js.length<2||abs(a.x-8)<1||abs(a.x-8)>4.4)continue;
   const cut=a.t+min(a.js[0].read,415),b=points[i+1],c=points[i+2],d=points[i+3],e=points[i+4];
   if(!b||!c||!d||!e||e.t>cut||!equal(a,c)||!equal(a,e))continue;
   const dt=b.t-a.t;
   if(dt<48||dt>123||[c,d,e].some((u,k)=>abs(u.t-a.t-(k+2)*dt)>2.2))continue;
   const span=[b,d],f=points[i+5];
   if(f&&f.t<=cut&&abs(f.t-a.t-5*dt)<2)span.push(f);
   if(!span.some(u=>u.b<=a.l+.2&&u.x<a.x-2.45)||!span.some(u=>u.l>=a.b-.2&&u.x>a.x+2.45))continue;
   // Repetition fixes this hand even if the first crossing is only
   // revealed on the third answer. Far, near, far is one alternation.
   if(span.some(u=>u.x<a.x?u.b>a.l+.2:u.l<a.b-.2))continue;
   const h=side(a.x);
   const pre=points[i-1];
   if(pre&&equal(pre,b)&&pre.js.every(j=>!j.fixed)&&abs(a.t-pre.t-dt)<1.75&&e.t-pre.t<=pre.js[0].read&&
      pre.js.length===1&&pre.js[0].n.isEx)beat(pre.js,other(h),'brickRun',fix);
   live={a,h,start:i,last:a.t,dt};beat(a.js,h,'brickRun',fix);add(q,'brickPattern');
 }
}
function seat(s,h,from,until,stage){
 const a=s.airSeat??={owner:h,from:frame(from),to:frame(until),stage};
 a.to=max(a.to,frame(until));
}
function fliers(r,js){
 const [l,b]=band(js);
 return r.as.length&&r.as.every(v=>!v.sustain&&!v.fixed&&!v.spring&&v.x>=l-.45&&v.x<=b+.45)&&
  (r.as.every(up)||r.as.every(down));
}
// One genuine SLIDE with a recurring compact pulse including one or
// more AIR arrows. The slide may cross the other forearm several times.
// Start the reservation only when there is one feasible pad on the rail.
function rhythmRails(rows,q,fix,air){
 for(let i=0;i<rows.length;i++){
   const r=rows[i];
   if(r.rubbingHand||r.held.length)continue;
   const rails=r.js.filter(bar);
   if(rails.length!==1)continue;
   const s=rails[0],t=r.t,cut=t+min(s.read,535);
   if(s.fixed||s.airSeat||s.fork||s.n.endMs-t<155||w(s)<1.6||w(s)>10||s.read<120)continue;
   const first=r.js.filter(j=>j!==s);
   let h=s.x===8?null:side(s.x),start,prevX=0,prev=null,accepted=false;
   if(first.length){
     if(!simple(first,r)||abs(centre(first)-s.x)<2.66||r.as.length&&!fliers(r,first))continue;
     h=centre(first)<s.x?'R':'L';
     if(r.as.length)start={r,js:first,x:centre(first)};
   }else if(r.as.length)continue;
   if(!h)continue;
   const b=other(h),d=dir(b);
   const batch=[];
   let last=t;
   for(let j=i+1;j<rows.length;j++){
     const p=rows[j],u=p.t;
     if(u>=s.n.endMs-3||!accepted&&u>cut||p.held.some(v=>v!==s)||u-last>570)break;
     const js=p.js;
     if(!simple(js,p)||js.some(v=>v.airSeat)||p.as.length&&!fliers(p,js))break;
     const x=centre(js),limit=accepted?u+min(320,js[0].read):cut;
     const [l,v]=spanAt(s.n,u,limit),cover=(l+v)/2;
     const distance=abs(cover-x);
     if(distance<2.15||u-last<101||distance/(u-last)>.106)break;
     const rev=d*(x-cover)>2.2;
     if(!accepted&&!start&&(!p.as.length||!rev||abs(s.x-cover)<2.1))break;
     if(!accepted&&(!start&&first.length||start&&u-t<137))break;
     if(!accepted&&start&&!p.as.length&&(!rev||abs(s.x-cover)<3))break;
     if(!accepted&&start&&p.as.length&&(!rev&&abs(s.x-cover)<2.4)&&u-t<162)break;
     if(!accepted&&p.as.some(down)&&!start)break;
     if(!accepted){
       if(!start&&first.length)break;
       if(start)batch.push(start);
       s.h=s.entry.hand=h;s.flowSupport=true;accepted=true;add(q,'airRails');
     }
     batch.push({r:p,js,x});last=u;
     if(rev)add(q,'railCrossPulses');
     if(!js[0].read||js[0].read<105)break;
   }
   if(!accepted)continue;
   // Keep the whole visible tail. Do not hand back the ribbon in the
   // small no-note gap just before an outgoing chord or FLICK.
   const horizon=last+min(402,batch.at(-1).js[0].read);
   let until=min(s.n.endMs,horizon);
   for(let j=i+1;j<rows.length&&rows[j].t<until-3;j++){
     if(rows[j].t>last+.1){until=max(last+22,rows[j].t-82);break}
   }
   for(const z of batch){
     const {r:p,js,x}=z;
     beat(js,b,'airBeat',fix);
     for(const v of p.as)air(v,b);
     if(prev?.r.as.some(up)&&p.t-prev.r.t<=min(475,prev.js[0].read)&&abs(x-prev.x)>2.5){
        js[0].airLaunch={k:frame(prev.r.t),x,dir:Math.sign(x-prev.x)};
     }
     prev=z;prevX=x;
   }
   seat(s,h,t,until,'rhythm');
   // At a two-note exit the ribbon arm takes the near head. Otherwise
   // an unconstrained group optimizer can reassign BOTH to that arm.
   if(s.n.endMs<=horizon&&until>=s.n.endMs-1){
     for(let j=i+1;j<rows.length&&rows[j].t<=s.n.endMs+2;j++){
       const v=rows[j];
       if(abs(v.t-s.n.endMs)>2||v.js.length!==2||v.as.length||v.js.some(x=>x.fixed||!tap(x)&&!flick(x)))continue;
       const target=midpoint(spanAt(s.n,s.n.endMs,horizon));
       const [near,far]=[...v.js].sort((u,z)=>abs(target-u.x)-abs(target-z.x));
       if(abs(near.x-target)>4.1||abs(near.x-far.x)<4.8||!tap(far))continue;
       beat([far],b,'airBeat',fix);
       fix(near,h,'railExit');
       if(flick(near)){
         const d=Math.sign(near.x-target)||dir(h);
         near.coast={from:clamp(target,near.n.l+.55,near.n.r+.45),dx:d*2.22,leader:true};
         near.exitPair=true;
       }else {near.beat='join';near.palmAt=clamp(target,near.n.l+.82,near.n.r+.18)}
     }
   }
 }
}
// A slanted up arrow and matching far-side down arrow bound a real
// transport. The moving strip between them belongs to the other arm.
function transfers(rows,q,fix,air){
 for(let i=0;i<rows.length-1;i++){
   const r=rows[i],a=r.as[0],p=rows[i+1];
   if(!a||!up(a)||a.fixed||a.spring||r.rubbingHand||!p.as.length)continue;
   const d=direction(a),h=d>0?'L':'R',b=other(h),dt=p.t-r.t;
   if(!d||dt<129||dt>min(554,a.read)||d*(a.x-8)>-1.6||
    r.as.some(v=>v.fixed||v.sustain||v.spring||!up(v)||direction(v)!==d)||
    p.as.some(v=>v.fixed||v.sustain||v.spring||!down(v)||d*(v.x-8)<1.55))continue;
   const s=r.js.find(j=>j.n.kind==='slide'&&abs(j.n.endMs-p.t)<5);
   if(!s||s.airSeat||s.fixed||r.held.length||r.js.some(j=>j.fixed)||p.js.some(j=>j.fixed)||p.held.some(j=>j!==s))continue;
   const before=r.js.filter(j=>j!==s&&!same(s,j)),after=p.js.filter(j=>!bar(j));
   if(before.length&&(!simple(before,r)||abs(centre(before)-a.x)>2.2)||
      r.js.some(j=>j!==s&&same(j,s)&&!tap(j)))continue;
   if(!after.length||!(simple(after,p)||after.length===1&&flick(after[0]))||
      d*(centre(after)-a.x)<4.25||abs(centre(after)-p.as[0].x)>3.15)continue;
   const end=spanAt(s.n,p.t,p.t+.1);
   if(d*(centre(after)-midpoint(end))<2.35)continue;
   const next=p.js.filter(bar);
   if(next.some(j=>!after.some(v=>same(v,j))))continue;
   seat(s,b,r.t,p.t,'zip');s.h=s.entry.hand=b;
   for(const j of r.js)if(j!==s&&same(j,s)){seat(j,b,r.t,p.t,'zip');fix(j,b,'airJoin')}
   if(before.length)beat(before,h,'airBeat',fix);
   for(const v of [...r.as,...p.as])air(v,h);
   if(flick(after[0])){after[0].fromRelay=h;after[0].flightHand=h}
   else beat(after,h,'airBeat',fix);
   for(const u of next){
     u.h=u.entry.hand=h;seat(u,h,p.t,min(u.n.endMs,p.t+184),'receive');
     for(const v of after)seat(v,h,p.t,p.t+24,'receive')
   }
   after[0].airLaunch={k:frame(r.t),x:centre(after),dir:d};
   add(q,'airTransfers');
 }
}
const midpoint=band=>(band[0]+band[1])/2;
export function planAirRoles(rows,q,fix,air){
 transfers(rows,q,fix,air);rhythmRails(rows,q,fix,air);alternating(rows,q,fix);
}
export function airSeats(cells,L,R,k,info){
 const active=c=>c.j.airSeat&&k>=c.j.airSeat.from&&k<=c.j.airSeat.to;
 const main=cells.filter(active);
 if(!main.length)return false;
 const owner=main[0].j.airSeat.owner;
 const rest=cells.filter(c=>!active(c));
 if(main.some(c=>c.j.airSeat.owner!==owner)){
   if(rest.length)return false;
   const u=main.filter(c=>c.j.airSeat.owner==='L'),v=main.filter(c=>c.j.airSeat.owner==='R');
   if(!u.length||!v.length)return false;
   const a=L.slots[k],b=R.slots[k];
   const okL=airSeats(u,L,R,k,info),left=L.slots[k];
   L.slots[k]=a;R.slots[k]=b;
   const okR=okL&&airSeats(v,L,R,k,info);
   if(okR){L.slots[k]=left;return true}
   for(const c of main){delete c.sheet;delete c.locked}
   L.slots[k]=a;R.slots[k]=b;return false;
 }
 if(rest.some(c=>!c.j.fixed||c.j.fixed===owner))return false;
 const barLive=main.some(c=>c.bar);
 const bounds=main.filter(c=>c.on||c.bar||!barLive).map(c=>spanAt(c.j.n,k/.12,k/.12+c.j.read));
 const lo=max(.15,...bounds.map(a=>a[0])),hi=min(15.85,...bounds.map(a=>a[1]));
 const seam=main.length>=2&&main.some(c=>c.kind==='tap'&&c.on||c.j.airSeat.stage==='closingPair')&&lo-hi<.06;
 if(hi-lo<.66&&!seam)return false;
 // Anticipate visible bends inside a broad ribbon. Project the
 // entire pad through future feasible bands, not the centre polyline.
 let x=midpoint([lo,hi]),s=owner==='L'?-1:1;
 const ref=main.find(c=>c.j.n.kind==='slide')?.j;
 if(ref&&hi-lo>=1.45){
   const t=k/.12,cut=t+ref.read;
   let low=lo+.334,high=hi-.334,mean=x*2,mass=2;
   const back=(owner==='L'?L:R).slots[k-1]?.find(c=>c.j===ref&&c.sheet);
   for(let f=1;f<=11;f++){
     const ms=(k+f)/.12;
     if(ms>cut||ms>ref.n.endMs)break;
     const [l,r]=spanAt(ref.n,ms,cut);
     const weight=(12-f)/17;
     mean+=weight*(l+r)*.5;mass+=weight;
     low=max(low,l+.335-f*.84);
     high=min(high,r-.335+f*.84);
   }
   if(back){
     const a=max(low,back.x-.93),b=min(high,back.x+.93);
     if(a<=b){low=a;high=b}
   }
   x=clamp(low<=high?clamp(.35*x+.65*mean/mass,low,high):midpoint([low,high]),lo+.334,hi-.334);
 }
 if(main[0].j.airSeat.centre!=null){
   const a=main[0].j.airSeat;
   x=a.stage==='ripple'?a.centre:clamp(a.centre,lo+.32,hi-.32);
 }
 const sheet={mode:'glide',ds:[2,3],dots:[x-s*.254,x+s*.254],deck:.67,rigid:true,drive:.155};
 for(const c of main){c.sheet=sheet;c.locked=owner;c.x=x;c.l=x-.26;c.r=x+.26}
 L.slots[k]=owner==='L'?main:rest;R.slots[k]=owner==='R'?main:rest;
 info.seatFrames=(info.seatFrames??0)+1;return true;
}

// In bounded view, the next vertex of a long fan can be beyond sight.
// Use a stable, symmetric open palm on each side for the already visible
// parallel SLIDE heads. No unobserved endpoint is read. New heads, AIR,
// mines and short supporting bars fall back to the original grip solver.
export function blindFans(cells,L,R,k,info){
 const first=cells[0],t=k/.12;
 if(cells.length<4||first.j.read===Infinity||first.j.read<100||
    L.holdArm[k]||R.holdArm[k]||
    cells.some(c=>c.kind!=='slide'||c.j.stroke||c.j.fixed||c.j.airSeat||c.wave||c.j.flow||
     c.j.t!==first.j.t||c.j.n.r-c.j.n.l<1||c.j.n.r-c.j.n.l>=8))return false;
 const groups=[[],[]];
 const xs=[];
 for(const c of cells){
   const n=c.j.n,h=c.j.x<8?0:1;
   if(t<=c.j.t+80&&n.endMs<c.j.t+min(270,c.j.read))return false;
   const [l,r]=spanAt(n,t,t+c.j.read);
   if(r-l<1.68)return false;
   groups[h].push(c);xs.push([l,r,h]);
 }
 if(groups.some(g=>g.length<2)||groups.some(g=>g.length>6))return false;
 if(cells.length<6&&!groups.every(g=>g.some((c,i)=>g.some((b,j)=>
      j!==i&&b.j.n.l===c.j.n.l&&b.j.n.r===c.j.n.r))))return false;
 const proposed=[];
 for(let h=0;h<2;h++){
   const tr=h?R:L,s=tr.s,list=groups[h],side=xs.filter(a=>a[2]===h);
   // A nearly full span needs the thumb and little finger as the two
   // margins of ONE simultaneous envelope, never independent timings.
   const wide=side.some(([l,r])=>r-l<2.8);
   const a=side.map(([l,r])=>h?[16-r,16-l]:[l,r]);
   const lo=max(...a.map(([l])=>l+.06-2.665)),hi=min(...a.map(([,r])=>r-.06+1.81));
   const age=t-first.j.t;
   const closing=wide&&cells.length>=6&&xs.some(([l,r,j])=>j===0&&l>6.24);
   const spread=3.74+.91*clamp((age-32)/174,0,1);
   const visible=a.reduce((sum,p)=>sum+(p[0]+p[1])*.5,0)/a.length;
   const origin=h?16-list[0].j.x:list[0].j.x;
   const narrow=!wide&&origin>=5.1&&list.every(c=>c.j.n.r-c.j.n.l<=3);
   const fanning=wide&&cells.length>=6&&list.some(c=>{
     let seen=0,overlap=false;
     for(const p of c.j.n.nodes??[]){
       if(p.ms>t+c.j.read)break;
       if(p.ms<=t){seen++;overlap=(p.l+p.r+1)/2===8}
     }
     return seen>1&&overlap;
   });
   const drift=clamp((age-290)/5100,0,1);
   // Move a narrow paired rail out from the middle gradually, keeping
   // the middle fingers together. Do not assume a hidden destination.
   const ease=drift*drift*(3-2*drift);
   const desired=narrow?min(visible-.2,origin-.52-2.88*ease):min(4.05,visible);
   const goal=closing?clamp(fanning?min(spread,hi):spread,3.61,4.65):
      narrow?clamp(desired,2.12,6.12):clamp(desired,lo,hi);
   if(!closing&&hi<lo||goal<2.08||goal>6.32)return false;
   const wrist=h?16-goal:goal;
   const offsets=narrow?[-1.66,-.60,.52,1.57]:[-2.665,-1.56,-.36,.735,1.81];
   const dots=offsets.map(u=>wrist+s*u);
   if(!closing&&!narrow&&side.some(([l,r])=>!dots.some(x=>x>=l&&x<r)))return false;
   const sheet={mode:'spread',ds:narrow?[1,2,3,4]:[0,1,2,3,4],dots,rigid:true,
    fanDrift:.105*clamp((age-150)/230,0,1)*Math.sin(age*.0064),heldUnit:list[0].j.n.id+1};
   proposed.push({sheet,wrist,tr,list});
 }
 for(const {sheet,wrist,tr,list} of proposed){
   tr.slots[k]=list;
   for(const c of list){c.sheet=sheet;c.locked=tr.h;c.x=wrist;c.l=wrist-.46;c.r=wrist+.46}
 }
 add(info,'openFanFrames');return true;
}

// Multiple coincident SLIDE heads in a half-deck band can conceal a fan
// beyond the read horizon. Spread one whole hand over the outer rollers
// and leave the inner, free margin for the playing hand.
export function parallelSide(cells,L,R,k,info){
 if(cells.length<3)return false;
 const f=cells.find(c=>c.kind==='slide'&&c.j.read!==Infinity&&c.j.read>=110&&
    c.j.n.r+1-c.j.n.l>=6.7&&abs(c.j.x-8)>=3.2);
 if(!f||f.j.t+min(250,f.j.read)>f.j.n.endMs)return false;
 const layer=cells.filter(c=>c.kind==='slide'&&same(c.j,f.j)&&c.j.t===f.j.t&&!c.j.fixed&&!c.j.airSeat);
 if(layer.length<3||layer.length>8||layer.some(c=>c.wave))return false;
 const h=side(f.j.x),tr=h==='R'?R:L,u=h==='R'?L:R,d=tr.s;
 const rest=cells.filter(c=>!layer.includes(c));
 if(tr.holdArm[k]||rest.some(c=>c.bar||c.j.fixed===h||d*(c.j.x-8)>1.77))return false;
 if(rest.some(c=>c.flick&&!c.j.exitPair&&c.j.n.r-c.j.n.l>11))return false;
 const t=k/.12;
 const spans=layer.map(c=>spanAt(c.j.n,t,t+f.j.read));
 const inner=min(...spans.map(a=>d<0?16-a[1]:a[0])),outer=max(...spans.map(a=>d<0?16-a[0]:a[1]));
 if(inner<6.45||outer<13.15)return false;
 const centre=clamp(outer-1.95,11.48,13.66),px=d<0?16-centre:centre;
 const dots=[-2.43,-1.53,-.64,.37,1.375].map(x=>px+d*x);
 if(spans.some(([l,r])=>!dots.some(x=>x>=l&&x<r)))return false;
 const sheet={mode:'spread',ds:[0,1,2,3,4],dots,rigid:true,fanDrift:.096*Math.sin((t-f.j.t)*.0064)};
 for(const c of layer){c.sheet=sheet;c.locked=h;c.x=px;c.l=px-.75;c.r=px+.75}
 tr.slots[k]=layer;u.slots[k]=rest;
 add(info,'halfDeckFrames');return true;
}
