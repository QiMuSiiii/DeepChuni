import {destinations} from './air-destinations.mjs';
import {planAirRoles,airSeats,blindFans,parallelSide} from './air-roles.mjs';
import {planRapidBrushes,finishBrushes} from './rapid-brush.mjs';
// Plan motor units from visible rows. Do not use catalogue, grades or replay results.
import {spanAt} from './group-planner.mjs';
const opposite=h=>h==='L'?'R':'L';
const home=x=>x<8?'L':'R';
const abs=Math.abs;
const width=j=>j.n.r+1-j.n.l;
const at=(r,cut)=>r&&r.t<=cut;
const single=r=>r?.js.length===1?r.js[0]:null;
const tap=j=>j?.n.kind==='tap';
const step=(j,dir)=>(j.x-8)*dir;
const add=(q,k)=>{q[k]=(q[k]??0)+1};
const fix=(j,h,kind)=>{
 j.fixed=j.h=j.entry.hand=h;j.catch=false;j.flow=kind;j.run=null;
 if(j.n.kind==='tap'||j.n.kind==='flick'){
   j.rail=j.coast=j.sweep=j.follow=null;
 }
};
const air=(a,h)=>{a.h=a.fixed=a.entry.hand=h;a.spring=null};
function stroke(list,h,kind,seq,q,mode='brush'){
 for(const j of list)fix(j,h,kind);
 const m=seq(list,h,mode,q);
 m.flow=kind;m.dir=Math.sign(list.at(-1).x-list[0].x);
 add(q,kind);
 return m;
}
// Identify an adjacent monotone run and its far-edge reset. A new run is
// committed independently. Never use the number of unseen repetitions.
function ladder(rows,i,limit,a=single(rows[i])){
 const row=rows[i];
 if(!tap(a)||a.fixed||a.read<85||width(a)>4||row.as.length||row.held.length)return;
 const cut=Math.min(limit,row.t+Math.min(a.read,260)),run=[a];
 let dir=0,dt=0;
 for(let u=i+1;u<rows.length&&run.length<23;u++){
   const r=rows[u],b=single(r),p=run.at(-1);
   if(!at(r,cut)||!(tap(b)||a.n.isEx&&b?.n.kind==='flick')||b.fixed||width(b)>4||r.as.length||r.held.length)break;
   const gap=r.t-p.t,dx=b.x-p.x;
   if(gap<8||gap>42||dt&&abs(gap-dt)>Math.max(1.4,.14*dt)||abs(dx)<.6||abs(dx)>4.2||
      dir&&dx*dir<=0||abs(dx)>(width(p)+width(b))/2+1.05)break;
   dt=gap;dir=Math.sign(dx);run.push(b);
 }
 if(run.length<4||abs(run.at(-1).x-a.x)<7.1||step(a,dir)>-1.8||step(run.at(-1),dir)<1.8)return;
 return {run,dir,dt,tail:run.at(-1),next:i+run.length,cut};
}
function cascades(rows,q,seq){
 let prev=null;
 for(let i=0;i<rows.length;i++){
   const r=rows[i],a=single(r)??(r.js.length===2?r.js.find(j=>tap(j)&&j.n.isEx&&
     r.js.some(o=>tap(o)&&!o.n.isEx&&!o.fixed&&abs(o.x-j.x)>=8)):null);
   if(!tap(a)||abs(a.x-8)<1.8||a.fixed)continue;
   const p=ladder(rows,i,Infinity,a);
   if(!p)continue;
   const {dir,dt,run,next,tail}=p;
   const links=(r,j)=>r&&r.dir===dir&&abs(dt-r.dt)<=2&&
     (r.tail.x-j.x)*dir>=6.6&&j.t-r.tail.t<dt*2.05;
   const cont=links(prev,a);
   if(!cont){
     const b=single(rows[next]);
     if(!at(rows[next],p.cut)||!tap(b)||!links(p,b))continue;
     const f=ladder(rows,next,p.cut);
     if(!f||f.dir!==dir||abs(f.dt-dt)>2)continue;
   }
   const h=cont?opposite(prev.hand):home(a.x);
   const m=stroke(run,h,'cascade',seq,q,run.some(j=>j.n.kind==='flick')?'brush':'stair');
   for(const j of r.js)if(j!==a){fix(j,opposite(h),'accentBeat');j.beat='beat'}
   m.originX=a.x;m.lastX=tail.x;m.duration=tail.t-a.t;m.period=dt;
   if(run.every(j=>tap(j)&&width(j)>=3)&&m.duration<110){
     // Use the inner edges to begin the fastest very wide rolls. Continue
     // through the last pad after its leading edge is reached.
     m.start=Math.floor(a.t*.12+1e-6);
     m.steps=Math.floor(tail.t*.12+1e-6)-m.start+1;
     const trim=Math.max(0,(abs(tail.x-a.x)-m.steps*.974-1.32)/2);
     m.originX+=dir*Math.min(width(a)/2-.36,trim);
     m.lastX-=dir*Math.min(width(tail)/2-.36,trim);
   }
   m.paired=cont?prev.m.id:null;
   prev={...p,hand:h,m};i=next-1;
 }
}
// A large EX starts an inward stroke through a neighbour FLICK. The next
// outer accent has its own wrist. A bar at the centre still has to be held.
function accents(rows,q,seq){
 for(let i=0;i+2<rows.length;i++){
   const a=single(rows[i]);
   if(!tap(a)||a.fixed||!a.n.isEx||abs(a.x-8)<4.5||width(a)<2)continue;
   const d=a.x<8?1:-1,cut=a.t+Math.min(a.read,162);
   const f=single(rows[i+1]),c=single(rows[i+2]);
   if(!at(rows[i+2],cut)||f?.n.kind!=='flick'||!c||!['hold','slide'].includes(c.n.kind)||
       f.fixed||c.fixed||abs(c.x-8)>1.3||width(c)<3.8||rows[i].as.length||rows[i+1].as.length||
       (f.x-a.x)*d<1.4||step(f,d)>-.6||abs(f.x-a.x)>(width(a)+width(f))*.5+.5)continue;
   const dt=f.t-a.t;
   if(dt<13||dt>36||abs(c.t-f.t-dt)>2.5)continue;
   const before=single(rows[i-3]),after=single(rows[i+3]);
   const mate=v=>tap(v)&&v.n.isEx&&step(v,d)>4&&abs(abs(a.t-v.t)-dt*3)<4;
   if(!(mate(before)||at(rows[i+3],cut)&&mate(after)))continue;
   const h=home(a.x),m=stroke([a,f],h,'accent',seq,q);
   m.originX=a.x+d*Math.max(0,width(a)/2-.86);m.lastX=f.x+d*.62;
   m.period=dt;m.duration=dt*1.5;f.releaseAt=c.t;
   // The leading wrist owns the central ribbon until the next wrist
   // arrives. Without recording this phase, grip allocation may give the
   // next free hand both the support and the opposing swipe.
   c.entryHand=h;c.entryUnit=m.id;c.entryUntil=c.t+Math.min(c.read,225);
   c.h=c.entry.hand=h;
   m.rest=c;m.flow='accent';
   const bars=[c,...rows[i+2].held.filter(j=>j.entryHand)];
   const intersection=bars.map(j=>spanAt(j.n,c.t,cut));
   const l=Math.max(...intersection.map(v=>v[0])),r=Math.min(...intersection.map(v=>v[1]));
   const target=h==='L'?l-.102:r+.102;
   const first=Math.floor(a.t*.12+1e-6),to=Math.floor(c.t*.12+1e-6);
   m.steps=Math.max(1,to-first);m.start=first;
   m.originX=h==='L'?a.n.r+1-.424:a.n.l+.424;
   // Guarantee the trajectory still enters the intervening FLICK
   // during its contact frame, including asymmetric frame rounding.
   const pos=Math.floor(f.t*.12+1e-6)-first;
   const projected=m.originX+(target-m.originX)*pos/m.steps;
   const edge=d>0?f.n.r+1:f.n.l;
   const outside=d*(projected-edge);
   if(outside>.19)m.originX-=d*(outside-.19)/Math.max(.15,1-pos/m.steps);
   m.lastX=target;
 }
}
// Lower-deck support beneath a moving blade. Each AIR-SLIDE is a real
// return arc to the next downward AIR, never a second ground contact.
function circles(rows,q,seq){
 for(let i=1;i<rows.length;i++){
   const r=rows[i],first=single(r);
   if(!tap(first)||first.fixed||!first.n.isEx||abs(first.x-8)<3.7||r.held.length<1||
      !r.as.some(a=>a.n.airDir?.startsWith('down')))continue;
   const prev=rows[i-1],back=prev.as.find(a=>a.n.kind==='airslide'&&abs(a.n.endMs-r.t)<3);
   if(!back||first.read<94)continue;
   const dir=first.x<8?1:-1,rails=r.held;
   if(!rails.every(j=>j.n.kind==='slide'&&abs(j.x-8)<=2.7&&width(j)>=2&&
        (!j.fixed||j.flow==='post')&&abs(j.t-rails[0].t)<3))continue;
   const path=[first],cut=r.t+Math.min(120,first.read);let end=null;
   for(let u=i+1;u<rows.length&&at(rows[u],cut)&&path.length<10;u++){
    const b=rows[u],k=single(b),last=path.at(-1);
    if(!k||k.fixed||!['tap','flick'].includes(k.n.kind)||b.t-last.t>27||
         (k.x-last.x)*dir<.55||(k.x-last.x)*dir>4.3)break;
    path.push(k);
    if(b.as.length){end=b;break}
   }
   if(!end||path.length<4||step(path.at(-1),dir)<3.6||
      !path.some(k=>k.n.kind==='flick'&&abs(k.x-8)<2.6)||
      !end.as.some(a=>a.n.kind==='airslide'||a.n.airDir?.startsWith('up')))continue;
   const h=dir>0?'R':'L',support=opposite(h);
   // If a trailing bar started outside the first observation, its
   // former contact cannot be changed retrospectively.
   if(!rails.every(j=>j.flow==='post'||end.t<=j.t+j.read))continue;
   for(const j of rails)fix(j,support,'post');
   if(!back.flow){
     for(const a of prev.as)air(a,h);
     for(const j of prev.js)if(tap(j)&&step(j,dir)>3.1&&!j.stroke){fix(j,h,'release');j.beat='beat'}
   }
   for(const a of [...r.as,...end.as]){air(a,h);a.flow='circle'}
   const m=stroke(path,h,'circle',seq,q);
   // Reach the inside edge of each outer key with the leading edge of
   // the joined pair. Reserve the end of the contact for follow-through.
   const last=path.at(-1);
   m.originX=first.x+dir*(width(first)/2-.12);
   m.lastX=last.x-dir*(width(last)/2-.12);
   m.start=Math.floor(r.t*.12+1e-6);
   const steps=Math.floor(end.t*.12+1e-6)-m.start;
   const travel=abs(m.lastX-m.originX);
   m.steps=Math.max(steps,Math.min(steps+2,Math.ceil((travel-1.38)/.978)));
   first.arcFrom=prev.t;
 }
}

// An away leg vacates a band. A tap on the vacated band belongs to the
// free arm. Two co-moving rails alone do not establish a crossover.
function escort(rows,q){
 for(let i=0;i<rows.length;i++){
   const row=rows[i],slides=row.js.filter(j=>j.n.kind==='slide'&&j.n.nodes?.length>=2);
   if(!slides.length||slides.length>3||slides.some(j=>j.fixed||j.fork||width(j)<2.5)||
     row.js.length!==slides.length||row.as.length)continue;
   const rail=slides[0],h=home(rail.x),dir=h==='L'?1:-1;
   if(rail.read<152||abs(rail.x-8)<2.35||slides.some(j=>abs(j.x-rail.x)>1.7)||
      row.held.some(j=>j.n.kind!=='hold'||width(j)<7.5))continue;
   const start=row.t,firstCut=start+Math.min(rail.read,391);
   // The spare arm must be available after the first tap. A short rail
   // ending in a chord, an outward launch or a fast tap ladder still
   // needs both hands. Do not force such starts into an isolated return.
   const stacked=slides.length>1||row.held.length;
   const next=rows[i+1],reply=rows[i+2];
   if(!at(next,firstCut))continue;
   if(!stacked){
     if(rail.n.endMs<=firstCut||abs(rail.x-8)<3.45)continue;
     if(at(reply,firstCut)&&(reply.t-next.t<118||!tap(single(reply))||reply.as.length))continue;
     const u=spanAt(rail.n,firstCut,firstCut);
     if(dir*((u[0]+u[1])*.5-8)>3.75&&!at(reply,firstCut))continue;
   }
   let accepted=false,until=0;
   for(let z=i+1;z<rows.length;z++){
     const r=rows[z],t=r.t;
     if(!accepted&&t>firstCut||accepted&&t>until||slides.some(j=>j.n.endMs<=t+6))break;
     const j=single(r);
     if(!tap(j)||j.fixed||r.as.length||width(j)>6.5)break;
     const cut=accepted?t+Math.min(360,j.read):firstCut;
     const band=slides.map(s=>spanAt(s.n,t,cut));
     const low=Math.max(...band.map(e=>e[0])),high=Math.min(...band.map(e=>e[1]));
     if(low>high+1.6||!accepted&&abs(j.x-rail.x)>2.45||dir*((low+high)*.5-j.x)<(accepted?2.8:3.28))break;
     if(!accepted){
       if(t-start<145||dir*((low+high)*.5-rail.x)<4.1)break;
       if(slides.length>1){
         // Diverging ribbons with incompatible bands need independent
         // support. Do not bounce one hand between their extremes.
         let apart=false;
         for(let t0=start+8.3;t0<t;t0+=8.3){
           const pair=slides.map(v=>spanAt(v.n,t0,cut));
           if(Math.max(...pair.map(g=>g[0]))-Math.min(...pair.map(g=>g[1]))>1.48){apart=true;break}
         }
         if(apart)break;
       }
       for(const u of slides){u.flow='carry';u.carryArm=h}
       add(q,'carries');accepted=true;
     }
     // Stay on the returning ribbon. An incompatible task releases the
     // grip on a reachable segment of the path, before the next attack.
     until=t+Math.min(j.read,390);
     const ahead=rows[z+1];
     const conflict=at(ahead,until)&&ahead.t<=rail.n.endMs+4&&
       (ahead.js.length!==1||!tap(single(ahead))||ahead.as.length);
     if(conflict)until=Math.max(t+28,ahead.t-128);
     for(const s of slides)s.carryEnd=Math.floor(until*.12);
     fix(j,opposite(h),'outer');j.beat='beat';j.palmAt=j.x;
     // A paired outer TAP and inner swipe on a rail exit keep both
     // arms in place instead of straining one thumb across the chord.
     if(conflict&&ahead.js.length===2&&abs(ahead.t-rail.n.endMs)<2&&
        ahead.as.length===1&&ahead.js.every(b=>!b.fixed)){
       const swipe=ahead.js.find(b=>b.n.kind==='flick'),beat=ahead.js.find(tap);
       if(swipe&&beat&&dir*(swipe.x-beat.x)>=3.5&&abs(beat.x-j.x)<2.2&&abs(beat.x-ahead.as[0].x)<1){
         fix(swipe,h,'exitBrush');fix(beat,opposite(h),'outer');beat.beat='beat';
         air(ahead.as[0],opposite(h));swipe.groundSwipe=true;
         for(const s of slides)s.carryEnd=Math.floor(ahead.t*.12);
       }
     }
     add(q,'outerTaps');
   }
 }
}
export function planPhrases(rows,q,seq){
 if(!q.followFlow)return;
 planRapidBrushes(rows,q,seq,stroke,fix,air,'phrases');
 diagonalExits(rows,q);
 planAirRoles(rows,q,fix,air);
 destinations(rows,q,fix,air,'opposite');
 crushScrubs(rows,q,seq);
 landingHold(rows,q);
 stepSwipes(rows,q);
 counterSwipes(rows,q,seq);
 brushTurns(rows,q,seq);
 gateRest(rows,q);
 doubleFans(rows,q,seq);
 outwardRuns(rows,q,seq);
 circles(rows,q,seq);
 cascades(rows,q,seq);
 flickFeeds(rows,q,seq);
 accents(rows,q,seq);
 escort(rows,q);
 sustainedReturns(rows,q,seq);
 threadFans(rows,q,seq);
 backedFans(rows,q,seq);
 framedFans(rows,q,seq);
 planRapidBrushes(rows,q,seq,stroke,fix,air,'residual');
 finishBrushes(rows,q,fix,air);
}
// Honour the stance at the end of a moving scrub. A wide support growing
// under the same hand is a natural way back, with the extra tap across it.
// A joined FLICK row may also start under the spare hand on the final pulse.
export function finishScrubs(rows,q,seq){
 if(!q.followFlow)return;
 if(q.scrubCarry)recoverScrubs(rows,q,seq);
 destinations(rows,q,fix,air,'after');
 planRapidBrushes(rows,q,seq,stroke,fix,air,'landing');
}
function recoverScrubs(rows,q,seq){
 for(let i=0;i+1<rows.length;i++){
   const row=rows[i];
   const j=row.js.find(u=>u.flow==='rub'&&!u.follow&&u.stroke.migrated);
   if(!j||j.read<145||j.h===home(j.x)||abs(j.x-8)<3.4||row.held.length)continue;
   const h=j.h,b=opposite(h),next=rows[i+1],dt=next.t-j.t;
   if(dt<27||dt>100)continue;
   const ribbon=next.js.find(u=>!u.fixed&&u.n.kind==='slide'&&width(u)>=4&&abs(u.x-j.x)<1.4);
   const accent=next.js.find(u=>!u.fixed&&tap(u)&&abs(u.x-j.x)>7.4);
   if(ribbon&&accent&&next.js.length===2&&!next.held.length&&next.as.every(a=>!a.sustain&&abs(a.x-accent.x)<1.5)){
     const cut=j.t+j.read;
     const [l,r]=spanAt(ribbon.n,Math.min(cut,next.t+136),cut);
     if(abs((l+r)*.5-8)<abs(j.x-8)||Math.sign(j.x-8)*((l+r)/2-8)<0){
       ribbon.flow='carry';ribbon.carryArm=h;
       ribbon.carryEnd=Math.floor((next.t+Math.min(300,j.read*.72))*.12);
       fix(accent,b,'outer');accent.beat='beat';
       for(const a of next.as)air(a,b);
       add(q,'scrubExit');
     }
   }
   const f=row.js.find(u=>u.n.kind==='flick'&&u.fixed===b&&width(u)>=4);
   if(!f||abs(f.x-j.x)<7.4||row.as.length||dt<45)continue;
   const path=[f];let dir=0;
   for(let u=i+1;u<rows.length&&at(rows[u],f.t+Math.min(f.read,265));u++){
     const k=single(rows[u]),p=path.at(-1);
     if(k?.n.kind!=='flick'||k.fixed||width(k)<3||rows[u].as.length||rows[u].held.length||
       abs(k.t-p.t-dt)>3||abs(k.x-p.x)>6||abs(k.x-p.x)<2.5||dir*(k.x-p.x)<0)break;
     dir=Math.sign(k.x-p.x);path.push(k);
   }
   if(path.length<3||abs(path.at(-1).x-f.x)<7.5)continue;
   const m=stroke(path,b,'finish',seq,q);
   m.originX=f.x-dir*.45;m.lastX=path.at(-1).x+dir*.3;m.duration=path.at(-1).t-f.t;
 }
}
// A diagonal lift leaving the outside of a broad rail points to a landing,
// while a central companion remains pressed. Only commit if a real tap is
// visible on the target side and all active bars fit on the support hand.
function diagonalExits(rows,q){
 for(let i=0;i<rows.length;i++){
   const r=rows[i],a=r.as[0],base=single(r);
   if(!a||!base||base.fixed||!['hold','slide'].includes(base.n.kind)||abs(base.x-8)>1.75||
       width(base)<1.85||width(base)>5||a.read<180||!r.held.length)continue;
   const dir=a.n.airDir==='upleft'?-1:a.n.airDir==='upright'?1:0;
   if(!dir||r.as.some(v=>v.fixed||v.sustain||v.n.airDir!==a.n.airDir||step(v,dir)>-1.9))continue;
   const h=dir<0?'R':'L',support=opposite(h),cut=r.t+Math.min(a.read,448);
   if(r.held.some(j=>j.fixed||j.n.kind!=='slide'||width(j)<5.8))continue;
   const first=rows[i+1],lead=single(first);
   if(!at(first,cut)||!tap(lead)||lead.fixed||step(lead,dir)<3.4||first.as.length||
     first.t-r.t<155||first.t>=base.n.endMs-6)continue;
   const supportBand=(time,view)=>{
     const bands=[base,...r.held].map(s=>spanAt(s.n,time,view));
     return Math.min(...bands.map(p=>p[1]))-Math.max(...bands.map(p=>p[0]))>=1.12;
   };
   if(![r.t,(r.t+first.t)/2,first.t].every(t=>supportBand(t,cut)))continue;
   if(!r.held.some(j=>{
     const c=spanAt(j.n,r.t,cut),e=spanAt(j.n,first.t,cut);
     return (e[0]+e[1]-c[0]-c[1])*dir>5.5;
   }))continue;
   for(const v of r.as)air(v,h);
   fix(base,support,'post');base.coveredRails=r.held;
   add(q,'diagonal');
   for(let z=i+1;z<rows.length;z++){
     const u=rows[z],j=single(u);
     if(!tap(j)||j.fixed||u.t>=base.n.endMs-6||u.as.length||step(j,dir)<2.8||
         abs(j.x-lead.x)>2.8||u.t-rows[z-1].t>448||!supportBand(u.t,u.t+j.read))break;
     fix(j,h,'landing');j.beat='beat';j.palmAt=j.x;
     if(z===i+1)j.airLaunch={k:Math.floor(r.t*.12+1e-6),x:lead.x,dir};
     add(q,'landings');
   }
 }
}

// An outward row of narrow contiguous heads, often under a fan of AIR.
// A coincident cut on the inside belongs to the spare arm from the very
// first beat. A raised return is not a series of finger substitutions.
function outwardRuns(rows,q,seq){
 for(let i=0;i<rows.length;i++){
   const r=rows[i];
   if(r.held.length||r.rubbingHand||!r.js.length||r.js.length>2)continue;
   for(const a of r.js){
     if(!tap(a)||a.fixed||width(a)>2.55||a.read<64)continue;
     const cut=r.t+Math.min(196,a.read),path=[a],beats=r.js.filter(j=>j!==a),up=[...r.as];
     let dir=0,dt=0,failed=false;
     for(let u=i+1;u<rows.length&&path.length<18;u++){
       const t=rows[u],p=path.at(-1),gap=t.t-p.t;
       if(!at(t,cut)||gap<8||gap>26||dt&&abs(dt-gap)>Math.max(1.5,.12*dt)||t.held.length||t.rubbingHand)break;
       const next=t.js.filter(j=>tap(j)&&!j.fixed&&width(j)<=2.55&&
         (!dir||dir*(j.x-p.x)>0)&&abs(abs(j.x-p.x)-(width(j)+width(p))/2)<.2);
       if(next.length!==1)break;
       const b=next[0];dir=Math.sign(b.x-p.x);dt=gap;
       if(t.js.length>2){failed=true;break}
       path.push(b);up.push(...t.as);beats.push(...t.js.filter(j=>j!==b));
       if(step(b,dir)+width(b)/2>=7.9)break;
     }
     const end=path.at(-1);
     if(failed||path.length<5||step(end,dir)<4.8||abs(end.x-a.x)<4.75||step(a,dir)<-3||
        !up.length&&r.js.length===1||beats.some(j=>!tap(j)||j.fixed||step(j,dir)>-1||width(j)<1.6)||
        up.some(v=>v.fixed||v.spring||v.n.kind!=='airhold'&&!v.n.airDir?.startsWith('up')||
          !path.some(b=>b.t===v.t&&abs(v.x-b.x)<Math.max(.7,width(b)/2))))continue;
     if(hasPrefix(rows[i-1],a,dt,dir))continue;
     const h=dir>0?'R':'L',other=opposite(h),m=stroke(path,h,'outward',seq,q);
     m.start=Math.floor(a.t*.12+1e-6);
     const n=Math.floor(end.t*.12+1e-6)-m.start;
     m.steps=Math.min(n+1,Math.max(n,Math.ceil((abs(end.x-a.x)-.3)/.985)));
     m.originX=a.x+dir*Math.max(0,(width(a)-1)*.48);
     m.lastX=end.x-dir*.08;m.duration=end.t-a.t;
     for(const b of beats){fix(b,other,'cut');b.beat='beat';b.palmAt=b.x}
     for(const v of up){air(v,h);v.flow='outward'}
     // Stay with the inner rhythm when it continues through the return.
     // Stop at the first ambiguous row, even when a later fan is visible.
     for(let u=i+path.length;u<rows.length&&beats.length;u++){
       const t=rows[u],b=single(t);
       if(!at(t,cut)||t.held.length||t.as.length||t.t-end.t>214||!tap(b)||b.fixed||
          width(b)<2.5||step(b,dir)>-.9||t.t-rows[u-1].t<30)break;
       fix(b,other,'cut');b.beat='beat';b.palmAt=b.x;
     }
     i+=path.length-1;break;
   }
 }
}

// A TAP fan can have a simultaneous accent at either end, a short AIR fan
// above the final heads, or a second fan moving in parallel. Follow rows,
// never catalogue identities. A turn belongs to its incoming movement.
function hasPrefix(prev,a,dt,dir){
 if(!prev||abs(a.t-prev.t-dt)>Math.max(1.5,.12*dt))return false;
 return prev.js.some(v=>freeTap(v)&&!v.fixed&&dir*(a.x-v.x)>0&&aligned(v,a));
}
// The last key can extend beyond the deck. Its contact interval is the
// intersection with the physical 16 lanes, even for an off-axis fan.
const contactWidth=j=>Math.min(j.n.r+1,16)-Math.max(j.n.l,0);
const freeTap=j=>tap(j)&&(!j.fixed||j.flow==='boundary')&&contactWidth(j)>=.95&&contactWidth(j)<=4.1;
const aligned=(a,b)=>abs(abs(b.x-a.x)-(contactWidth(a)+contactWidth(b))*.5)<.21;
function followAir(r,path){
 for(const a of r.as){
   if(a.fixed||a.spring||a.n.airDir?.startsWith('down'))continue;
   const b=path.find(j=>j.fixed&&a.x>=j.n.l&&a.x<j.n.r+1);
   if(b)air(a,b.fixed);
 }
}
function arc(path,h,seq,q,name,stop){
 const turn=path.some((j,i)=>i>1&&(j.x-path[i-1].x)*(path[1].x-path[0].x)<0);
 const m=stroke(path,h,name,seq,q,turn?'return':'stair');
 // Interpolate through the head centres. Settle the wrist on a wider
 // endpoint on the inside so adjoining narrow heads keep their spacing.
 const first=path[0],last=path.at(-1),frame=j=>Math.floor(j.t*.12+1e-6);
 const a=path[1],b=path.at(-2),begin=first.x+Math.sign(a.x-first.x)*Math.max(0,(contactWidth(first)-contactWidth(a))*.45);
 const end=last.x+Math.sign(b.x-last.x)*Math.max(0,(contactWidth(last)-contactWidth(b))*.45);
 const steps=frame(last)-frame(first);
 m.nodes=path.map(j=>j.x);m.nodes[0]=begin;m.nodes[path.length-1]=end;
 if(!turn){
   const shift=Math.max(0,(abs(begin-end)-.975*steps)/2);
   const p=begin+m.dir*Math.min(shift,Math.max(0,contactWidth(first)*.5-.38-abs(begin-first.x)));
   const t=end-m.dir*Math.min(shift,Math.max(0,contactWidth(last)*.5-.38-abs(end-last.x)));
   if(path.every((j,i)=>abs(p+(t-p)*i/(path.length-1)-j.x)<=width(j)*.5-.11)){
     m.steps=steps;m.start=frame(first);m.originX=p;m.lastX=t;
   }
 }
 if(stop&&stop.t-last.t<25)last.releaseAt=stop.t;
}
function doubleFans(rows,q,seq){
 for(let i=0;i<rows.length;i++){
   const r=rows[i],two=v=>v?.js.length===2&&!v.held.length&&!v.rubbingHand&&v.js.every(freeTap);
   if(!two(r)||!two(rows[i+1]))continue;
   const cut=r.t+Math.min(368,r.js[0].read),path=r.js.map(j=>[j]);
   const dt=rows[i+1].t-r.t;
   if(dt<8||dt>48.1)continue;
   for(let u=i+1;u<rows.length&&path[0].length<18;u++){
     const v=rows[u];
     if(!at(v,cut)||!two(v)||abs(v.t-rows[u-1].t-dt)>Math.max(1.4,dt*.12)||
       path.some((list,h)=>!aligned(list.at(-1),v.js[h])||
       list.length>1&&(list[1].x-list[0].x)*(v.js[h].x-list.at(-1).x)<0))break;
     v.js.forEach((j,k)=>path[k].push(j));
   }
   const n=path[0].length;
   if(n<4||path.some(p=>abs(p[0].x-p.at(-1).x)<3.9)||
      path[0].some((j,b)=>path[1][b].x-j.x<1.75))continue;
   path.forEach((list,b)=>arc(list,b?'R':'L',seq,q,'parallel',at(rows[i+n],cut)?rows[i+n]:null));
   for(let u=i;u<i+n;u++)followAir(rows[u],rows[u].js);
   i+=n-1;
 }
}
function framedFans(rows,q,seq){
 for(let i=0;i<rows.length-3;i++){
   const r=rows[i];
   if(!r.js.length||r.js.length>3||r.held.length||r.rubbingHand)continue;
   for(const a of r.js){
     if(!freeTap(a)||a.read<70)continue;
     const cut=r.t+Math.min(a.read,500),dt=rows[i+1].t-r.t,run=[a];
     if(dt<8||dt>54)continue;
     let dir=0,back=-1;
     for(let p=i+1;p<rows.length&&run.length<26;p++){
       const v=rows[p],prev=run.at(-1);
       if(!at(v,cut)||!v.js.length||v.js.length>3||v.held.length||v.rubbingHand||
          abs(v.t-prev.t-dt)>Math.max(1.45,dt*.12))break;
       const next=v.js.filter(j=>freeTap(j)&&aligned(prev,j));
       if(next.length!==1)break;
       const b=next[0],d=Math.sign(b.x-prev.x);
       if(dir&&d!==dir){if(back>=0||run.length<4)break;back=run.length-1}
       dir=d;run.push(b);
       // An accent at the bend does not end the stroke. Never take
       // the other end of the row as the first tap of the return.
       if(v.js.length>1){
         const u=rows[p+1];
         if(back>=0||run.length<4||!at(u,cut)||u.js.length!==1||!freeTap(single(u))||
           !aligned(b,single(u))||d*(single(u).x-b.x)>0||abs(u.t-v.t-dt)>1.5)break;
       }
     }
     const n=run.length;
     if(n<4||back>0&&n-1-back<3||hasPrefix(rows[i-1],a,dt,Math.sign(run[1].x-a.x)))continue;
     const last=run.at(-1),end=rows[i+n-1],next=at(rows[i+n],cut)?rows[i+n]:null;
     const xs=run.map(j=>j.x),span=Math.max(...xs)-Math.min(...xs);
     if(span<3.9)continue;
     const extras=run.flatMap((j,z)=>rows[i+z].js.filter(b=>b!==j));
     const flights=run.flatMap((j,z)=>rows[i+z].as);
     if(flights.some(v=>v.spring||v.n.airDir?.startsWith('down')||v.n.kind==='airslide'&&v.t!==last.t))continue;
     if(extras.some(j=>!tap(j)&&j.n.kind!=='flick'&&
        !(j.t===last.t&&['slide','hold'].includes(j.n.kind))||j.fixed&&j.flow!=='boundary'&&!j.stroke))continue;
     if(extras.some(v=>extras.some(b=>b.t===v.t&&abs(b.x-v.x)>5)))continue;
     const lead=extras.find(j=>j.t===a.t),exit=extras.find(j=>j.t===last.t);
     // Include the connected lead-in to an accelerating reset. Committing
     // its terminal accent also gives the next sweep its correct arm.
     if(dt>48.1&&!(exit&&tap(exit)&&exit.n.isEx&&dir*(last.x-exit.x)>6&&
       next&&next.t-last.t<dt&&single(next)&&aligned(exit,single(next))))continue;
     const prior=rows[i-1],p=prior&&single(prior),reset=p?.stroke&&a.t-p.t<55&&abs(p.x-a.x)>6;
     const repeat=next&&next.t-last.t<56&&next.js.some(j=>abs(j.x-last.x)>6);
     const start=a.fixed??(lead?.fixed?opposite(lead.fixed):lead?(a.x<lead.x?'L':'R'):null);
     const close=exit?.fixed?opposite(exit.fixed):exit?(last.x<exit.x?'L':'R'):null;
     const after=at(rows[i+n+1],cut)?rows[i+n+1]:null;
     // A solitary answering chord needs its own hand. A staircase
     // following at the same pulse is a relay and keeps its natural lead.
     const answer=repeat&&next.js.length<=2&&next.js.every(j=>tap(j)&&width(j)>=1.9&&
       dir*(last.x-j.x)>4.2)&&!next.as.length&&(!after||after.t-next.t>=65);
     const needReturn=answer&&!a.fixed&&back<0&&span>=7&&
       (!prior||r.t-prior.t>=62)&&!extras.length&&!flights.length;
     // Opposing swipes separated by a short rest can launch from the
     // previous terminal contact. No swap or return to a neutral pose.
     const wait=p?.stroke&&p.flow==='arc'&&r.t-p.t>=60&&r.t-p.t<=206&&
       abs(p.x-a.x)<.8&&p.stroke.dir===-dir&&!extras.length&&!flights.length&&
       !prior.as.length&&!repeat&&back<0&&span>=8&&p.stroke.origin!==p.t;
     const preceding=dt>48.1?home(a.x):null;
     const post=r.as.find(v=>v.sustain&&!v.spring&&v.n.endMs>last.t-20&&
         Math.abs(v.x-a.x)<3.5&&r.as.every(b=>!b.spring));
     const airExit=end.as.find(v=>v.n.kind==='airslide'&&abs(v.x-last.x)<2.1);
     const h=start||preceding||(post?opposite(home(post.x)):null)||(reset?opposite(p.h):wait?p.h:airExit||needReturn?home(last.x):!repeat&&close?close:
       abs(a.x-8)>=3?home(a.x):home((a.x+last.x)*.5));
     if(extras.some(j=>j.fixed===h))continue;
     arc(run,h,seq,q,'arc',next);
     const flush=dt<=14&&flights.length===n&&run.every((j,b)=>j.n.isEx&&rows[i+b].as.length===1&&
       rows[i+b].as[0].n.airDir?.startsWith('up')&&!rows[i+b].as[0].sustain);
     if(back<0&&!extras.length&&(flush||!flights.length||flights.every(v=>v.t===last.t))&&
        (!prior||r.t-prior.t>=55)&&(!next||next.t-last.t>=55)&&cut>last.t+56)
       coastFan(run,flush?3:2);
     if(post)for(const task of r.as)if(!task.fixed&&task.sustain)air(task,opposite(h));
     for(const j of extras)if(!j.fixed){
       // Keep a sustain free beyond the arrival at the sweep tail.
       if(['slide','hold'].includes(j.n.kind)&&j.n.endMs-j.t>150){
         j.h=j.entry.hand=opposite(h);continue;
       }
       fix(j,opposite(h),'boundary');
       if(tap(j)){
         j.beat=extras.some(o=>o!==j&&o.t===j.t)?'palm':'beat';j.palmAt=j.x;
       }
     }
     if(airExit)air(airExit,h);
     if(!extras.length&&flights.length>=3&&last.t-a.t>99&&flights.every(v=>!v.sustain)){
       for(const v of flights)if(v.t-a.t<60&&!v.fixed)air(v,opposite(h));
     }
     for(let z=i;z<i+n;z++)followAir(rows[z],rows[z].js);
     i+=n-2;break;
   }
 }
}
// Two paths at different depths. A parallel FLICK line may disappear
// at the middle of a crossover. Its wrist still travels to the other side.
function counterSwipes(rows,q,seq){
 for(let i=0;i+4<rows.length;i++){
   const start=rows[i],a=start.js.find(tap),f=start.js.find(j=>j.n.kind==='flick');
   if(start.js.length!==2||!a||!f||abs(a.x-f.x)<8||!freeTap(a)||f.fixed)continue;
   const dir=Math.sign(f.x-a.x),path=[],swipes=[],cut=start.t+Math.min(a.read,355);
   const dt=rows[i+1].t-start.t;
   if(dt<16||dt>44)continue;
   for(let b=i;b<rows.length&&path.length<16;b++){
     const r=rows[b],v=r.js.find(freeTap),s=r.js.find(j=>j.n.kind==='flick'&&!j.fixed);
     if(!at(r,cut)||!v||r.held.length||r.rubbingHand||r.js.length!==(s?2:1)||
       path.length&&(abs(r.t-path.at(-1).t-dt)>1.5||!aligned(path.at(-1),v)||dir*(v.x-path.at(-1).x)<=0))break;
     if(s&&swipes.length&&dir*(s.x-swipes.at(-1).x)>=0)break;
     path.push(v);if(s)swipes.push(s);
     if(r.as.length)break;
   }
   const n=path.length,b=path.at(-1),g=swipes.at(-1);
   if(n<5||swipes.length<4||g.t!==b.t||abs(b.x-a.x)<9||dir*(b.x-g.x)<7||
      swipes.some(s=>abs(s.x+path.find(j=>j.t===s.t).x-16)>2.7))continue;
   const h=home(a.x);
   arc(path,h,seq,q,'crossFan',null);
   path[0].stroke.deck=.671;
   const m=stroke(swipes,opposite(h),'crossBrush',seq,q);
   m.nodes=swipes.map(s=>s.x);m.nodes[m.nodes.length-1]-=m.dir*.55;
   m.roll=m.dir;
   for(let z=i;z<i+n;z++)followAir(rows[z],rows[z].js);
   i+=n-1;
 }
}
// A ribbon of flicks with a TAP as pivot. One wrist goes in and back
// while the other hand keeps the two outside pulses.
function brushTurns(rows,q,seq){
 for(let i=0;i+6<rows.length;i++){
   const r=rows[i],b=single(rows[i+1]);
   if(!b||b.n.kind!=='flick'||r.held.length||r.js.length!==2||r.js.some(j=>j.fixed||!tap(j)))continue;
   const j=r.js.find(v=>aligned(v,b)&&abs(v.x-8)>4.5);
   if(!j)continue;
   const base=r.js.find(t=>t!==j),dir=Math.sign(b.x-j.x);
   if(abs(j.x-base.x)<8||dir*(j.x-8)>0)continue;
   const cut=r.t+Math.min(j.read,430),dt=b.t-r.t,path=[j];
   if(dt<14||dt>44)continue;
   let turn=0;
   for(let z=i+1;z<rows.length;z++){
     const v=rows[z],p=path.at(-1);
     if(!at(v,cut)||v.held.length||v.rubbingHand||v.js.length>2||abs(v.t-p.t-dt)>1.5)break;
     const u=v.js.find(t=>!t.fixed&&aligned(p,t)&&(t.n.kind==='flick'||tap(t)&&t.n.isEx));
     if(!u||width(u)>4)break;
     if((u.x-p.x)*dir<0){if(!turn)turn=path.length-1}else if(turn)break;
     path.push(u);
     if(v.js.length===2||v.as.length)break;
   }
   const e=path.at(-1),last=rows[i+path.length-1],pulse=last.js.find(u=>u!==e);
   if(turn<3||path.length-turn<4||abs(j.x-e.x)>1.5||!tap(pulse)||pulse.fixed||
     abs(pulse.x-base.x)>2.2||!tap(path[turn])||path.filter(tap).length>3)continue;
   const h=home(j.x),m=stroke(path,h,'brushTurn',seq,q,'return');
   m.nodes=path.map(t=>t.x);m.roll=-dir;m.nodes[m.nodes.length-1]+=dir*.6;
   for(const t of [base,pulse]){fix(t,opposite(h),'outside');t.beat='beat'}
   followAir(r,r.js);followAir(last,last.js);
   i+=path.length-1;
 }
}

// Give a very fast free sweep a short run-in and follow-through. Move
// the wrist through the inside of wide endpoints while preserving every
// real contact and the original note times.
function coastFan(path,maxPad=2){
 const first=path[0],last=path.at(-1),m=first.stroke;
 if(m.blade||width(first)<2||width(last)<2||first.read<160||first.t<25)return;
 const start=Math.floor(first.t*.12+1e-6),end=Math.floor(last.t*.12+1e-6),n=end-start;
 const d=Math.sign(last.x-first.x),dx=abs(last.x-first.x);
 if(dx<n*1.04||n<2||path.some(a=>!tap(a)))return;
 const pad=Math.min(maxPad,Math.ceil((dx/.958-n)*.5));
 const trim=Math.max(0,(dx-(n+pad*2)*.963)*.5);
 const p=first.x+d*Math.min(trim,width(first)/2-.56);
 const t=last.x-d*Math.min(trim,width(last)/2-.56);
 if(path.some((j,i)=>abs(p+(t-p)*i/(path.length-1)-j.x)>width(j)*.5-.13))return;
 m.start=start-pad;m.steps=n+pad*2;m.originX=p;m.lastX=t;
 first.runIn=pad;last.runOut=pad;
}
// A held band occupies one hand even if the other palm passes it.
// The supporting hand is chosen from the original landing. Never go
// back and assign earlier frames using information seen at the new TAP.
function backedFans(rows,q,seq){
 for(let i=0;i+3<rows.length;i++){
   const r=rows[i];
   if(!r.js.length||r.js.length>4||r.rubbingHand)continue;
   const support=[...r.held,...r.js.filter(z=>z.n.kind==='hold'||z.n.kind==='slide')];
   if(!support.length||support.length>4||support.some(z=>z.fixed||z.fork||z.flow||width(z)<1.75))continue;
   const a=r.js.find(freeTap);
   if(!a||a.fixed||a.read<115)continue;
   const extra=r.js.filter(j=>j!==a&&!support.includes(j));
   if(extra.length>1||extra.some(u=>!freeTap(u)||u.fixed||!support.some(s=>s.t===r.t&&abs(s.x-u.x)<1.1)))continue;
   const cut=r.t+Math.min(a.read,510),dt=rows[i+1].t-r.t;
   if(dt<10||dt>48.1)continue;
   const path=[a];let dir=0,turn=-1;
   for(let z=i+1;z<rows.length&&path.length<24;z++){
     const v=rows[z],b=single(v),p=path.at(-1);
     if(!at(v,cut)||!freeTap(b)||b.fixed||v.rubbingHand||v.held.some(j=>!support.includes(j))||
        abs(v.t-p.t-dt)>Math.max(1.5,dt*.12)||!aligned(p,b))break;
     const d=Math.sign(b.x-p.x);
     if(dir&&dir!==d){if(turn>=0||path.length<4)break;turn=path.length-1}
     dir=d;path.push(b);
     if(v.as.length)break;
   }
   const last=path.at(-1),n=path.length,edge=path[turn>0?turn:n-1];
   if(n<4||turn>=0&&n-1-turn<3||abs(edge.x-a.x)<3.9||hasPrefix(rows[i-1],a,dt,Math.sign(path[1].x-a.x)))continue;
   const band=t=>support.filter(s=>s.n.endMs>=t-1).map(j=>spanAt(j.n,t,cut));
   const seat=t=>{
     const bands=band(t);
     return [Math.max(0,...bands.map(v=>v[0])),Math.min(16,...bands.map(v=>v[1]))];
   };
   // Two distant rails cannot be held by a single palm. Ornamental
   // oscillations have a separate envelope solver.
   if(path.some(b=>{const [lo,hi]=seat(b.t);return hi-lo<.77}))continue;
   const [l,u]=seat(a.t),centre=(l+u)*.5;
   if(u-l>=9&&abs(centre-8)<2&&support.some(j=>j.n.kind==='slide'&&j.n.nodes?.length>8))continue;
   const broad=support.length===1&&u-l>=8.5&&extra.length===0;
   const prev=rows[i-1],p=prev&&single(prev);
   const relay=broad&&p?.stroke&&a.t-p.t<75&&abs(a.x-p.x)>5.2;
   const s=relay?p.h:!broad&&abs(centre-8)>1.9?home(centre):opposite(home(a.x)),h=opposite(s);
   if(abs(a.x-centre)<1.55&&u-l<4||extra.some(j=>j.x<l-1||j.x>u+1))continue;
   const airList=path.flatMap((_,z)=>rows[i+z].as);
   if(airList.some(v=>v.spring||v.fixed||v.t!==last.t||v.n.airDir?.startsWith('down')))continue;
   const next=at(rows[i+n],cut)?rows[i+n]:null;
   arc(path,h,seq,q,'backed',next);
   const m=a.stroke;m.bands=support.concat(extra);m.partner=s;m.fold=broad;
   if(broad&&p?.n.kind==='flick'&&a.t-p.t<=42&&abs(a.x-p.x)>6)
     p.releaseAt=a.t;
   for(const j of extra)fix(j,s,'sustainBeat');
   for(const v of airList)air(v,h);
   i+=path.length-1;
 }
}

// Short FLICK ladders immediately before another fan. Crossing the
// touch zone once more after the last onset keeps the wrist in motion.
function flickFeeds(rows,q,seq){
 for(let i=0;i+4<rows.length;i++){
   const r=rows[i],a=r.js.find(j=>j.n.kind==='flick');
   if(!a||a.fixed||contactWidth(a)>4.1||contactWidth(a)<1||r.rubbingHand||a.read<102||r.js.length>2||
     r.held.some(b=>b.n.kind!=='hold'||width(b)<15.8))continue;
   const path=[a],dt=rows[i+1].t-r.t,cut=r.t+Math.min(a.read,416);
   if(dt<12||dt>41)continue;
   let dir=0;
   for(let z=i+1;z<rows.length&&path.length<20;z++){
     const row=rows[z],p=path.at(-1),b=single(row);
     if(!at(row,cut)||!b||b.fixed||b.n.kind!=='flick'||row.as.length||row.rubbingHand||
       abs(row.t-p.t-dt)>1.5||!aligned(p,b)||dir*(b.x-p.x)<0)break;
     path.push(b);dir=Math.sign(b.x-p.x);
   }
   const next=rows[i+path.length],end=path.at(-1);
   if(path.length<5||abs(end.x-a.x)<5||!at(next,cut)||!freeTap(single(next))||
      next.t-end.t>52||dir*(end.x-next.js[0].x)<5.5)continue;
   // A yellow head and the following flicks are one movement. Do not
   // consume its tail separately even when a second yellow head follows.
   const prev=rows[i-1];
   if(prev&&!r.held.length&&abs(a.t-prev.t-dt)<1.3&&prev.js.some(j=>
     (tap(j)||j.n.kind==='flick')&&aligned(j,a)&&dir*(a.x-j.x)>0))continue;
   const other=r.js.find(z=>z!==a);
   if(other&&(!tap(other)||other.fixed||abs(other.x-a.x)<6)||r.as.some(b=>b.fixed||b.spring||b.sustain))continue;
   const h=home(a.x),m=stroke(path,h,'feed',seq,q,'brush');
   m.nodes=path.map(j=>j.x);m.nodes[m.nodes.length-1]-=dir*.43;m.roll=dir;
   end.releaseAt=Math.min(next.t,end.t+25);
   if(other){fix(other,opposite(h),'pulse');other.beat='beat'}
   for(const sky of r.as)air(sky,opposite(h));
   if(r.held.length){m.bands=r.held;m.partner=opposite(h);m.fold=true}
   i+=path.length-1;
 }
}
// A sustained full-deck pad with calls on the outer EX. The unaccented
// side starts a continuous sweep, turns once and finishes back at its
// original edge. The other hand can take the accent and its AIR together.
function sustainedReturns(rows,q,seq){
 for(let i=0;i+6<rows.length;i++){
   const r=rows[i],pad=r.held.concat(r.js.filter(j=>j.n.kind==='hold'));
   if(pad.length!==1||pad[0].n.kind!=='hold'||pad[0].fixed||width(pad[0])<15.9||
      r.as.length!==1||r.as[0].fixed||r.as[0].spring||!r.as[0].n.airDir?.startsWith('up'))continue;
   const pair=r.js.filter(j=>j!==pad[0]);
   if(pair.length!==2||!pair.every(j=>freeTap(j)&&!j.fixed&&j.n.isEx&&abs(j.x-8)>4.5)||
      home(pair[0].x)===home(pair[1].x)||r.rubbingHand)continue;
   const pulse=pair.find(j=>r.as[0].x>=j.n.l&&r.as[0].x<j.n.r+1);
   if(!pulse)continue;
   const a=pair.find(j=>j!==pulse),path=[a],dt=rows[i+1].t-a.t,cut=a.t+Math.min(a.read,460);
   if(dt<18||dt>46||!at(rows[i+6],cut))continue;
   const h=home(a.x),sign=h==='R'?-1:1;
   let turn=-1;
   for(let z=i+1;z<rows.length&&path.length<16;z++){
     const v=rows[z],b=single(v),p=path.at(-1);
     if(!at(v,cut)||!freeTap(b)||b.fixed||!aligned(p,b)||v.as.length||v.rubbingHand||
       v.held.length!==1||v.held[0]!==pad[0]||abs(b.t-p.t-dt)>1.3)break;
     if(sign*(b.x-p.x)<0){
       if(turn<0)turn=path.length-1;
     }else if(turn>=0)break;
     path.push(b);
   }
   const last=path.at(-1),u=rows[i+path.length];
   if(turn<3||path.length-1-turn<3||step(path[turn],sign)<4.7||abs(last.x-a.x)>4.3||
     !at(u,cut)||abs(u.t-last.t-dt)>1.4||!u.js.some(j=>tap(j)&&j.n.isEx&&aligned(last,j)&&home(j.x)===h))continue;
   arc(path,h,seq,q,'padReturn',u);
   const m=a.stroke;m.bands=pad;m.fold=true;m.partner=opposite(h);
   fix(pulse,m.partner,'pulse');pulse.beat='beat';air(r.as[0],m.partner);
   // Stay in contact up to the next accent without pre-hitting its edge.
   last.releaseAt=u.t;
   i+=path.length-1;
 }
}
// Two touching EX holds are one joined rest. When they finish on an
// AIR and a full-width staircase, leave the other wrist free to sweep.
// A second return uses the same arms while they remain in position.
function gateRest(rows,q){
 let prior=null;
 for(let i=0;i+5<rows.length;i++){
   const r=rows[i];
   if(r.held.length||r.js.length!==2||r.as.length||r.rubbingHand||
     !r.js.every(j=>j.n.kind==='hold'&&j.n.isEx&&!j.fixed&&width(j)>=2))continue;
   const [a,b]=r.js.slice().sort((u,v)=>u.x-v.x),u=rows[i+1],c=single(u),cut=a.t+Math.min(a.read,460);
   if(!at(u,cut)||a.n.r+1!==b.n.l||abs(a.n.endMs-u.t)>.2||abs(b.n.endMs-u.t)>.2||
      u.t-r.t<85||u.t-r.t>235||u.as.length!==2||!freeTap(c)||c.fixed||abs(c.x-8)<5.5||
      !u.as.every(v=>v.n.airDir?.startsWith('up')&&!v.sustain&&!v.fixed&&!v.spring))continue;
   const dir=c.x<8?1:-1,span=rows[i+2].t-u.t;
   if(span>34||span<12)continue;
   let last=c,count=1;
   for(let z=i+2;z<rows.length;z++){
     const f=rows[z],p=single(f);
     if(!at(f,cut)||!freeTap(p)||p.fixed||!aligned(last,p)||dir*(p.x-last.x)<0||
       abs(f.t-last.t-span)>1.2||f.held.length||f.as.length)break;
     last=p;count++;
   }
   if(count<5||abs(last.x-c.x)<11.5)continue;
   const relay=prior&&r.t-prior.end<=45&&prior.dir===-dir;
   const h=relay?prior.h:opposite(home(c.x));
   fix(a,h,'rest');fix(b,h,'rest');
   a.restAt=b.restAt=b.n.l;
   fix(c,opposite(h),'boundary');
   for(const v of u.as)air(v,h);
   prior={end:last.t,dir,h};
 }
}

// A short incoming run continues on a moving rail as the outside hand
// starts a counter-sweep. Assign each complete line once. The palm which
// finished a FLICK fan at the outer edge can wait there for the return.
function threadFans(rows,q,seq){
 for(let i=1;i+7<rows.length;i++){
   const r=rows[i],a=single(r),feed=single(rows[i-1]);
   if(!freeTap(a)||a.fixed||!feed||feed.flow!=='feed'||r.t-feed.t>45||r.as.length||
      r.held.some(j=>j.n.kind!=='hold'||width(j)<15.8)||abs(a.x-feed.x)<10)continue;
   const pitch=r.t-feed.t,cut=r.t+Math.min(a.read,480),dir=Math.sign(feed.x-a.x);
   const entry=[a],b0=r.held.slice();
   if(a.read<300||pitch<14)continue;
   let z=i+1;
   for(;z<rows.length;z++){
     const row=rows[z],j=single(row),p=entry.at(-1);
     if(!at(row,cut)||!freeTap(j)||j.fixed||row.as.length||row.rubbingHand||!aligned(p,j)||
        dir*(j.x-p.x)<0||abs(row.t-p.t-pitch)>1.4||row.held.some(v=>!b0.includes(v)))break;
     entry.push(j);
   }
   const pivot=rows[z],p=entry.at(-1);
   if(!at(pivot,cut)||entry.length<3||pivot.js.length!==3||pivot.as.length||pivot.rubbingHand||
      abs(pivot.t-p.t-pitch)>1.4||pivot.js.some(j=>j.fixed))continue;
   const edge=pivot.js.find(j=>freeTap(j)&&j.n.isEx&&abs(j.x-feed.x)<1.5);
   const rail=pivot.js.find(j=>j.n.kind==='slide'&&width(j)<=4&&j.n.endMs<=cut);
   const tap0=pivot.js.find(j=>j!==edge&&freeTap(j)&&rail&&abs(j.x-rail.x)<.2&&aligned(p,j));
   if(!tap0||!edge||!rail||dir*(tap0.x-p.x)<0||rail.n.endMs-pivot.t<pitch*1.7)continue;
   const exit=[edge],sky=[],bands=b0.concat([rail,tap0]);
   for(let w=z+1;w<rows.length;w++){
     const row=rows[w],j=single(row),last=exit.at(-1);
     if(!at(row,cut)||!freeTap(j)||j.fixed||!j.n.isEx||row.rubbingHand||
        row.held.some(v=>!bands.includes(v))||abs(row.t-last.t-pitch)>1.4||
        dir*(last.x-j.x)<=0||!aligned(last,j))break;
     sky.push(...row.as);exit.push(j);
   }
   const end=exit.at(-1),span=spanAt(rail.n,rail.n.endMs,cut);
   if(exit.length<6||abs(end.x-a.x)>1.5||abs((span[0]+span[1])/2-edge.x)>1.5||
      !sky.length||sky.some(v=>v.fixed||v.spring||abs(v.t-rail.n.endMs)>1.2||
        abs(v.x-edge.x)>2.1||v.n.airDir?.startsWith('down')))continue;
   const upper=feed.h,lower=opposite(upper);
   arc(entry,lower,seq,q,'threadIn',pivot);
   const incoming=a.stroke;
   if(b0.length){incoming.bands=b0;incoming.partner=upper;incoming.fold=true}
   p.releaseAt=pivot.t;
   arc(exit,upper,seq,q,'threadOut',at(rows[z+exit.length],cut)?rows[z+exit.length]:null);
   edge.stroke.bands=bands;edge.stroke.partner=lower;edge.stroke.fold=true;
   // During overlap maintain the rail with the other hand. The broad
   // band alone can transfer to the sweeping pair once that rail ends.
   edge.stroke.distinct=rail;
   fix(tap0,lower,'sustainBeat');rail.h=rail.entry.hand=lower;
   for(const v of sky)air(v,lower);
   i=z+exit.length-1;
 }
}

// Keep a declared phrase intact at the per-frame grip solver. A marked rail
// can share its contact with a broad backing hold only inside both bands.
const clamp=(v,l,r)=>Math.max(l,Math.min(r,v));
export function coupledGrip(cells,L,R,k,info){
 if(cells.some(c=>c.hazard))return false;
 if(cells.some(c=>c.j.airSeat)&&airSeats(cells,L,R,k,info))return true;
 if(cells.length>=4&&blindFans(cells,L,R,k,info))return true;
 if(cells.length>=3&&parallelSide(cells,L,R,k,info))return true;
 const press=cells.find(c=>c.j.entryHand);
 if(press&&inwardGrip(cells,L,R,k,info))return true;
 const step=cells.find(c=>c.j.stepSwipes);
 if(step){
   const move=step.j.stepSwipes.find(v=>k>=v.first&&k<=v.end);
   if(move&&twoRails(cells,move,L,R,k))return true;
 }
 const support=cells.find(c=>c.j.holdSeats);
 if(support){
   const seg=support.j.holdSeats.find(v=>k>=v.first&&k<=v.end);
   if(seg&&seatHold(cells,support,seg,L,R,k))return true;
 }
 if(!cells.some(c=>c.j.flow))return false;
 if(cells.length===2&&cells.every(c=>c.j.flow==='rest'&&c.j.fixed===cells[0].j.fixed)){
   const h=cells[0].j.fixed,s=h==='L'?-1:1,x=cells[0].j.restAt;
   const sheet={mode:'join',ds:[1,2],dots:[x-s*.30,x+s*.30],deck:.68,rigid:true};
   for(const c of cells){c.sheet=sheet;c.locked=h;c.l=x-.3;c.r=x+.3;c.x=x}
   L.slots[k]=h==='L'?cells:[];R.slots[k]=h==='R'?cells:[];
   return true;
 }
 const sweep=cells.find(c=>c.j.stroke?.bands),m=sweep?.j.stroke;
 if(m){
   // A very wide sustain already covers the moving pad. As long as the
   // actual footprint remains inside the strip, pressure transfers with
   // it. No spare palm landing on the centre between successive sweeps.
   const side=cells.filter(c=>c!==sweep&&!c.j.fixed);
   const partner=cells.filter(c=>c!==sweep&&c.j.fixed);
   if(partner.some(c=>c.j.fixed!==m.partner))return false;
   if(m.fold&&(!m.distinct||!cells.some(c=>c.j===m.distinct))&&side.length&&side.every(c=>m.bands.includes(c.j)&&!c.wave&&c.bar&&
     c.l<=sweep.x-.11&&c.r>=sweep.x+.11)){
     sweep.merged=side.map(c=>c.j);
     L.slots[k]=m.h==='L'?[sweep]:partner;R.slots[k]=m.h==='R'?[sweep]:partner;
     return true;
   }
   if(partner.length&&partner.some(c=>!m.bands.includes(c.j)))return false;
   side.push(...partner);
   if(side.some(c=>!m.bands.includes(c.j)||c.wave))return false;
   if(side.length){
     const bands=side.map(c=>spanAt(c.j.n,k/.12,k/.12+c.j.read));
     const low=Math.max(...bands.map(a=>a[0])),high=Math.min(...bands.map(a=>a[1]));
     if(high-low<.72)return false;
     const x=(low+high)/2,d=Math.min(.43,(high-low)/2-.1),s=m.partner==='L'?-1:1;
     const sheet={mode:'glide',ds:[1,2],dots:[x-s*d,x+s*d],deck:.665,rigid:true};
     for(const c of side){c.sheet=sheet;c.locked=m.partner;c.x=x;c.l=x-d;c.r=x+d}
   }
   L.slots[k]=m.h==='L'?[sweep]:side;R.slots[k]=m.h==='R'?[sweep]:side;
   return true;
 }
 const bundle=cells.filter(c=>c.j.flow==='post'||c.j.flow==='carry');
 if(bundle.length){
   const leader=bundle[0].j,owner=leader.carryArm??leader.fixed;
   if(!owner||bundle.some(c=>(c.j.carryArm??c.j.fixed)!==owner||k>c.j.carryEnd))return false;
   if(leader.carryArm&&cells.some(c=>c.j.flow&&!bundle.includes(c)&&c.j.flow!=='outer'))return false;
   const cover=cells.filter(c=>!c.j.flow);
   if(cover.some(c=>c.on||(!leader.coveredRails?.includes(c.j)&&(c.kind!=='hold'||width(c.j)<7.5))))return false;
   const stack=bundle.concat(cover),post=bundle[0].j.flow==='post',s=owner==='L'?-1:1;
   // A visible zigzag can alternate every 10 ms. Track the slow
   // envelope with a pad in the same moving corridor as the other rail.
   const bands=stack.map(c=>c.wave?.w>3?[c.wave.x-1.2,c.wave.x+1.2]:spanAt(c.j.n,k/.12,k/.12+c.j.read));
   const l=Math.max(...bands.map(a=>a[0])),r=Math.min(...bands.map(a=>a[1]));
   if(l-r>1.68)return false;
   const d=clamp((l-r)/2+.22,.42,1.17);
   const x=clamp((l+r)/2,d+.24,15.76-d);
   const ds=d>.71?[1,2,3,4]:[1,2];
   const dots=ds.map((_,i)=>x+s*d*(2*i/(ds.length-1)-1));
   if(bands.some(([l,r])=>!dots.some(v=>v>=l+.08&&v<=r-.08)))return false;
   const sheet={mode:ds.length>2?'spread':'glide',ds,dots,deck:post?.695:.635,rigid:true};
   for(const c of stack){c.sheet=sheet;c.locked=owner;c.x=x;c.l=x-d;c.r=x+d}
 }else if(cells.some(c=>!c.j.fixed))return false;
 L.slots[k]=[];R.slots[k]=[];
 for(const c of cells){
   const h=c.locked||c.j.fixed;
   (h==='L'?L:R).slots[k].push(c);
 }
 return true;
}
// Allow a lower hand to continue past the midpoint and an airborne wrist
// to return above it. A coupled stroke never forces a neighbour to recenter.
export function corridors(tracks,jobs,info,preview){
 const {L,R}=tracks;
 let mask;
 for(const j of jobs){
   if(!j.flow&&!j.airSeat)continue;
   if(!mask)mask=L.freePass=R.freePass=new Uint8Array(L.n);
   const stop=Math.min(j.stop,j.carryEnd??j.airSeat?.to??j.stop);
   mask.fill(1,j.k,Math.min(L.n,stop+1+(j.flow==='red'?33:12)));
 }
 if(mask)info.passage=true;
}
// Move unloaded wrists only. Endpoints are genuine sampled grasp targets.
// Raw targets are approached on the existing preview budget. No sensor or
// judge state is consulted. Red ladders wait on the exit side for the next
// return. A circle has vertical lift from the unmodified flight planner.
export function carryMotion(tracks,preview,info){
 if(!info.passage||preview<9)return;
 for(const tr of [tracks.L,tracks.R]){
   let last=-1000,prev=null;
   for(let k=0;k<tr.n;k++){
     if(!tr.ground[k]){
       // The outgoing hand waits independently of any hidden reply.
       if(prev?.flow==='red'&&!tr.ribbon?.[k]){
         const u=clamp((k-last-18)/19,0,1);
         tr.x[k]=tr.x[last]+(tr.x[k]-tr.x[last])*u*u*(3-2*u);
       }
       continue;
     }
     const cells=tr.slots[k];
     const flow=cells.find(c=>c.j.flow&&!(k>c.j.carryEnd))?.j;
     if(last>=0&&k-last>1&&(flow||prev)&&!tr.ribbon?.[last]&&!tr.ribbon?.[k]){
       const red=prev?.flow==='red'&&flow?.flow==='red';
       const circle=flow?.flow==='circle'&&flow.arcFrom!=null;
       const recover=prev?.flow==='accent'||flow?.flow==='accent'||prev?.stroke?.coupled||flow?.stroke?.coupled||prev?.flow==='cascade'||flow?.flow==='cascade'||circle||flow?.flow==='outward';
       const gap=k-last,allowed=Math.min(preview-2,22);
       const launch=flow?.airLaunch;
       if(launch&&last<=launch.k+2&&last>=launch.k-14&&k>launch.k+4){
         // Start travelling with the actual lift. Its first destination
         // was already visible at take-off. The measured flight height is
         // unchanged. Approach the neutral wrist over the target lane.
         const from=Math.max(last,launch.k),a=tr.x[from];
         const grounded=flow.stroke?.coupled;
         const b=grounded?(flow.stroke.originX??flow.stroke.nodes[0]):launch.x+tr.s*.68;
         const slope=Math.abs(b-a)/(k-from);
         const drive=clamp(2*(.92/Math.max(.01,slope)-1),.04,1);
         for(let i=from+1;i<k;i++){
           if(tr.ribbon?.[i]||tr.ground[i])continue;
           const u=(i-from)/(k-from),v=(1-drive)*u+drive*u*u*(3-2*u);
           const fine=i>=k-3?clamp((i-k+3)/3,0,1):0;
           tr.x[i]=a+(b-a)*v+(tr.x[k]-b)*fine;
         }
         prev=flow;last=k;continue;
       }
       // A hand released a full beat earlier can preload the new landing
       // within the same motor window. It has no need to wait at home.
       if(gap<=Math.max(allowed,red?37:0)||flow||prev?.flow==='landing'){
         const a=tr.x[last],b=tr.x[k],span=Math.abs(a-b);
         const length=Math.min(gap,allowed,red?Math.max(6,Math.ceil(2.5*span)):allowed);
         const from=k-length,origin=tr.x[from];
         for(let i=from+1;i<k;i++){
           if(tr.ribbon?.[i]||tr.ground[i])continue;
           const u=clamp((i-from)/length,0,1);
           const strength=clamp(2*(.965*length/Math.max(.01,Math.abs(b-origin))-1),0,recover?.24:.5);
           const e=(1-strength)*u+strength*u*u*(3-2*u);
           tr.x[i]=origin+(b-origin)*e;
         }
       }
     }
     prev=flow;last=k;
   }
 }
}

// A paired AIR action over a long, drifting tapping lane. The lifting
// arm performs the whole AIR. One continuous rubbing hand follows the
// overlap corridor in and back. Commit only after seeing six pulses.
function crushScrubs(rows,q,seq){
 for(let i=0;i+5<rows.length;i++){
   const r=rows[i],airParts=r.as.filter(a=>a.sustain&&a.n.kind==='crush');
   if(!airParts.length||r.js.length!==2||r.held.length||r.rubbingHand||
      r.as.some(a=>a.spring||a.fixed||a.n.airDir?.startsWith('down'))||
      r.js.some(j=>!tap(j)||j.fixed||!j.n.isEx||width(j)<5))continue;
   const centre=airParts.reduce((s,a)=>s+a.x,0)/airParts.length;
   if(abs(centre-8)<1.6)continue;
   const sky=home(centre),h=opposite(sky),a=r.js.find(j=>home(j.x)===h),pulse=r.js.find(j=>j!==a);
   if(!a||home(pulse.x)!==sky||abs(a.x-pulse.x)<6||a.read<288)continue;
   const pitch=rows[i+1].t-a.t,cut=a.t+Math.min(a.read,408);
   if(pitch<36||pitch>68||!at(rows[i+5],cut)||airParts.some(v=>v.n.endMs<rows[i+5].t))continue;
   const run=[a];
   for(let z=i+1;z<rows.length;z++){
     const row=rows[z],j=single(row),p=run.at(-1);
     if(row.t>(run.length<6?cut:p.t+p.read)||!tap(j)||j.fixed||row.as.length||row.held.length||
        abs(row.t-p.t-pitch)>1.6||width(j)<5.5||abs(j.x-p.x)>3.35||
        Math.min(p.n.r+1,j.n.r+1)-Math.max(p.n.l,j.n.l)<3.4)break;
     run.push(j);
   }
   if(run.length<6||abs(run[5].x-centre)>3||abs(run[5].x-a.x)<4)continue;
   fix(pulse,sky,'skyStart');pulse.beat='beat';
   for(const b of r.as)air(b,sky);
   for(const j of run)fix(j,h,'skyRub');
   const m=seq(run,h,'rub',q);m.inAirPair=true;
   add(q,'crushRub');i+=run.length-1;
 }
}
// With a full-width hold underneath a side-to-side slide, keep the far
// hand on the exit. Repeated taps on the original side must be re-struck.
// A second tap extends the rest only after that tap becomes visible.
function landingHold(rows,q){
 for(let i=0;i+1<rows.length;i++){
   const r=rows[i],pad=r.held[0],rail=r.js.find(v=>v.n.kind==='slide');
   if(!pad||r.held.length>4||r.held.some(t=>t.n.kind!=='hold'||width(t)<15.8||t.fixed)||r.js.length>2||
      !rail||rail.fixed||rail.read<195||width(rail)<4||abs(rail.x-8)<3)continue;
   const end=rail.n.endMs,next=rows[i+1],j=single(next),until=r.t+Math.min(rail.read,460);
   if(end>until||!at(next,until)||abs(next.t-end)>1.5||end-r.t<180||
     !tap(j)||j.fixed||width(j)<3||next.as.length||abs(j.x-rail.x)>1.45||r.held.some(t=>t.n.endMs<=end+30))continue;
   const dest=spanAt(rail.n,end,until),x=(dest[0]+dest[1])*.5,hand=home(x);
   if(home(rail.x)===hand||abs(x-rail.x)<7||dest[1]-dest[0]<3.2)continue;
   const seg={first:Math.floor((end-62)*.12),end:Math.floor((end+102)*.12),
     hand,x,rail,notes:[j],pads:r.held.slice()};
   (pad.holdSeats??=[]).push(seg);
   for(let z=i+2;z<rows.length;z++){
     const t=rows[z],b=single(t),p=seg.notes.at(-1);
     if(t.t-p.t>240||t.t-p.t>p.read||t.t>pad.n.endMs-26||t.as.length||t.held.length!==r.held.length||
       t.held.some(v=>!seg.pads.includes(v))||!tap(b)||b.fixed||width(b)<3||abs(b.x-j.x)>2.15)break;
     seg.notes.push(b);seg.end=Math.floor((b.t+86)*.12);
   }
   for(const b of seg.notes){fix(b,opposite(hand),'freePulse');b.beat='beat';b.palmAt=b.x}
   add(q,'exitHold');
 }
}
function seatHold(cells,base,seg,L,R,k){
 if(cells.some(c=>!seg.pads.includes(c.j)&&c.j!==seg.rail&&!seg.notes.includes(c.j)))return false;
 const far=cells.filter(c=>seg.pads.includes(c.j)||c.j===seg.rail),pulse=cells.filter(c=>seg.notes.includes(c.j));
 const rail=far.find(c=>c.j===seg.rail),s=seg.hand==='R'?1:-1;
 let x=seg.x;
 if(rail){
   const v=spanAt(seg.rail.n,k/.12,k/.12+seg.rail.read);
   if(v[1]-v[0]<1.6)return false;
   x=clamp(x,v[0]+.63,v[1]-.63);
 }
 const sheet={mode:'glide',ds:[1,2],dots:[x-s*.30,x+s*.30],deck:.665,rigid:true};
 for(const c of far){c.sheet=sheet;c.locked=seg.hand;c.l=x-.3;c.r=x+.3;c.x=x}
 L.slots[k]=s>0?pulse:far;R.slots[k]=s>0?far:pulse;
 return true;
}

// Parallel rails with an abrupt edge-to-edge displacement. The wrist
// already supporting the inner rail makes the outgoing brush. Keep the
// outside wrist at its edge until the jump, then cover the centre.
function stepSwipes(rows,q){
 for(const r of rows){
   if(r.held.length!==2||r.as.length||r.js.length!==2||r.rubbingHand||
     r.held.some(j=>j.n.kind!=='slide'||j.flow||j.fixed||j.n.endMs<r.t+86))continue;
   const f=r.js.find(j=>j.n.kind==='flick'),b=r.js.find(tap);
   if(!f||!b||f.fixed||b.fixed||f.read<220||!b.n.isEx||abs(b.x-f.x)<5.2||
     width(f)<3.7||width(b)<3.7||home(f.x)===home(b.x))continue;
   const dir=f.x<8?-1:1,t=r.t,span=(j,k)=>spanAt(j.n,k,t+72);
   const coord=(j,k)=>{const a=span(j,k);return (a[0]+a[1])/2};
   const rail=r.held.find(j=>dir*(coord(j,t+12)-coord(j,t))>8);
   if(!rail)continue;
   const mid=r.held.find(j=>j!==rail),pt=coord(mid,t),p=coord(rail,t),end=coord(rail,t+33);
   if(r.held.some(j=>j.t>t-110)||abs(pt-8)>1.3||abs(coord(mid,t-76)-pt)>.2||
     abs(coord(mid,t+65)-pt)>.2||dir*(p-8)>-5||dir*(end-8)<5||
     abs(coord(rail,t-74)-p)>.25||abs(coord(rail,t+65)-end)>.25||
     abs(f.x-pt)>3.5||abs(f.x-end)>3.55||width(mid)<3)continue;
   const k=Math.floor(t*.12+1e-6),h=home(f.x);
   const plan={f,b,h,k,dir,rail,mid,pt,p,endX:end,first:k-9,end:k+8};
   (rail.stepSwipes??=[]).push(plan);
   fix(f,h,'stepBrush');fix(b,opposite(h),'stepBeat');b.beat='beat';
   add(q,'stepSwipes');
 }
}
function twoRails(cells,v,L,R,k){
 const {h,rail,mid,b,f,dir,pt}=v,d=k-v.k;
 if(cells.length<2||cells.some(c=>c.j!==mid&&c.j!==rail&&c.j!==f&&c.j!==b||c.wave))return false;
 if(!cells.some(c=>c.j===rail)||!cells.some(c=>c.j===mid))return false;
 const arm=h==='L'?L:R,aux=h==='L'?R:L;
 const a=cells.filter(c=>c.j===f||c.j===(d<0?mid:rail)),rest=cells.filter(c=>!a.includes(c));
 const toward=clamp((d+1)/6,0,1);
 const x=d<0?pt+dir*1.08:f.x+dir*(toward*3.06-1.52);
 const support=d<0?v.p-dir*.68:pt-dir*clamp(2.5-d*.24,.82,2.5);
 const plate={mode:d>=0&&d<=5?'flick':'glide',ds:[1,2],dots:[x-dir*.255,x+dir*.255],rigid:true,deck:.34,drive:.13};
 const pad=d<0||d>3?{mode:'glide',ds:[1,2],dots:[support+dir*.275,support-dir*.275],rigid:true,deck:.654}:
   {mode:'palm',ds:[1,2,3,4],dots:[1.12,1.97,2.82,4.26].map(g=>pt-dir*g),rigid:true,deck:.676};
 for(const c of a){c.sheet=plate;c.locked=h;c.x=x;c.l=x-.26;c.r=x+.26}
 for(const c of rest){c.sheet=pad;c.locked=opposite(h);c.x=support;c.l=support-.3;c.r=support+.3}
 arm.slots[k]=a;aux.slots[k]=rest;return true;
}

// The latest central landing accepts pressure from the old rails as one
// pad. The next EX and FLICK travel together in the free hand. Handover
// occurs at the common support, never in the middle of an incoming flick.
function inwardGrip(cells,L,R,k,info){
 const t=k/.12,rails=cells.filter(c=>c.j.entryHand);
 const anchor=rails.reduce((best,c)=>best.j.t>c.j.t?best:c).j;
 if(t>anchor.entryUntil||rails.some(c=>!c.bar||c.wave))return false;
 const sweep=cells.filter(c=>!c.j.entryHand),h=anchor.entryHand;
 if(sweep.length>1||sweep.some(c=>c.j.flow!=='accent'||c.j.fixed===h))return false;
 const spans=rails.map(c=>spanAt(c.j.n,t,t+c.j.read));
 const lo=Math.max(0,...spans.map(s=>s[0])),hi=Math.min(16,...spans.map(s=>s[1]));
 if(hi-lo<1.2)return false;
 // Use the near edge of the actual intersection. The two contact points
 // remain on the same row and move as one unit even as the artwork widens.
 const sign=h==='L'?-1:1;
 const x=h==='L'?lo-.102:hi+.102;
 const sheet={mode:'glide',ds:[1,2],dots:[x-sign*.26,x+sign*.26],
   deck:.41,rigid:true,heldUnit:anchor.entryUnit};
 for(const c of rails){c.sheet=sheet;c.locked=h;c.x=x;c.l=x-.26;c.r=x+.26}
 L.slots[k]=h==='L'?rails:sweep;R.slots[k]=h==='R'?rails:sweep;
 info.inwardSupport=(info.inwardSupport??0)+1;
 return true;
}
