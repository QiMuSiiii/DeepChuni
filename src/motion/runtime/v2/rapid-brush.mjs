// A movement is planned per connected stroke, not per electrode. Work
// with the visible stream only. No metadata, note outcomes or sensor writes.
const {abs,min,max}=Math;
const other=h=>h==='L'?'R':'L',home=x=>x<8?'L':'R';
const flick=j=>j?.n.kind==='flick',tap=j=>j?.n.kind==='tap';
const hold=j=>j?.n.kind==='hold';
const w=j=>j.n.r+1-j.n.l;
const frame=t=>Math.floor(t*.12+1e-6);
const mid=(a,b)=>(a+b)*.5;
const clamp=(x,a,b)=>max(a,min(b,x));
const single=r=>r?.js.length===1?r.js[0]:null;
const up=v=>v.n.airDir?.startsWith('up');
const down=v=>v.n.airDir?.startsWith('down');
const gap=(a,b)=>abs(b.x-a.x)-(w(a)+w(b))*.5;
const clean=r=>r&&!r.held.length&&!r.rubbingHand;
const open=j=>j&&!j.fixed&&!j.precision&&!j.n.mine;
const adjacent=(a,b)=>abs(gap(a,b))<.28&&abs(a.x-b.x)>.55;
const alpha=(j,x,margin=.44)=>clamp(x,j.n.l+min(margin,w(j)/2),j.n.r+1-min(margin,w(j)/2));
const unit=(a,b)=>Math.sign(b.x-a.x);
const compatible=(j,h)=>!j.fixed||j.fixed===h;
const ordinary=j=>tap(j)||flick(j);
const header=r=>r?.js.filter(tap).sort((a,b)=>a.x-b.x);
const eventGap=(gap,dt)=>abs(gap-dt)<=max(1.45,dt*.095);
const dial=(q,k)=>q[k]=(q[k]??0)+1;
function curve(path,m,last=null){
 // Two passes of bounded corner smoothing. Never drift out of a note's
 // actual width or discard the far end of a turn.
 const nodes=last?path.concat(last):path;
 let a=nodes.map(j=>j.x);
 for(let it=0;it<2;it++)a=a.map((x,i)=>{
   const p=a[i-1],n=a[i+1],j=nodes[i];
   if(p==null||n==null)return alpha(j,x+.22*((n??p)-x));
   const bend=(p-x)*(n-x)>0;
   return alpha(j,x+(p+n-2*x)*(bend?.049:.15));
 });
 m.nodes=a;m.coupled=true;m.endAt=last?.t;
 const n=path.length;
 if(!last&&flick(path.at(-1))){
    const dir=Math.sign(a[n-1]-a[n-2]);
    a[n-1]=alpha(path.at(-1),a[n-1]-dir*.34);
    m.roll=dir;
 }
}
// Two simultaneous gate notes flank a flight. A line of neighbouring
// flicks connects one head to the far gate. A second line may take over
// there. Keep the free arm outside, then bring it back OVER the slider.
function gates(rows,q,seq,stroke,fix,air){
 for(let i=0;i+3<rows.length;i++){
   const g=rows[i],z=rows[i+1],first=single(z);
   if(!clean(g)||!flick(first)||!open(first)||!clean(z)||!g.js.length||g.js.length>2||
      !g.js.every(tap)||!g.js.some(j=>j.n.isEx)&&!g.as.length||g.as.some(v=>v.spring||v.sustain))continue;
   const dt=z.t-g.t,cut=g.t+min(372,first.read);
   if(dt<16||dt>81||z.t>cut)continue;
   const line=[];
   let p=z,j=i+1;
   while(p&&p.t<=cut&&clean(p)&&!p.as.length&&flick(single(p))&&open(single(p))&&
      eventGap(p.t-rows[j-1].t,dt)&&line.length<14){
     const u=single(p);
     if(line.length&&(!adjacent(line.at(-1),u)||abs(u.x-line.at(-1).x)>5.8))break;
     line.push(u);p=rows[++j];
   }
   if(line.length<2||!p||p.t>cut||!eventGap(p.t-line.at(-1).t,dt)||!clean(p))continue;
   const dir=unit(line[0],line[1]),end=line.at(-1);
   const starts=g.js.filter(a=>open(a)&&((adjacent(a,first)&&unit(a,first)===dir)||
       w(a)>=13&&g.js.length===1&&abs(first.x-8)>1.3));
   if(starts.length!==1)continue;
   const a=starts[0],mate=g.js.find(b=>b!==a);
   if(mate&&(abs(a.x-mate.x)<5.6||!mate.n.isEx&&!g.as.length||a.n.l<=mate.n.r&&mate.n.l<=a.n.r))continue;
   const side=dir===1?'L':'R';
   const turns=line.slice(1).reduce((n,b,k)=>n+ +(unit(line[k],b)!==dir),0);
   const through=!turns&&dir*(end.x-8)>1.2&&dir*(a.x-8)<-2.4;
   const exits=p.js.filter(b=>(tap(b)||b.n.kind==='slide')&&
      ((!turns?dir:-dir)*(b.x-end.x)>.4&&gap(b,end)<=.31||w(b)>=12||through&&w(b)>=6&&(b.x-8)*dir>=3&&gap(b,end)<0));
   const exit=exits.length===1?exits[0]:null;
   if(!exit||through&&(!mate||!p.js.some(b=>tap(b)&&b!==exit&&abs(b.x-exit.x)>=5.4))||
      !through&&(!turns||abs(end.x-first.x)>2.7||abs(exit.x-a.x)>3.65&&w(exit)<12))continue;
   const prior=single(rows[i-1]),before=single(rows[i-2]);
   const relay=through&&!g.as.length&&flick(prior)&&flick(before)&&
     unit(before,prior)===dir&&dir*(prior.x-a.x)>6&&a.t-prior.t<82;
   const h=a.fromGate??(relay?other(side):side),b=other(h);
   if(!compatible(exit,h)||mate&&!compatible(mate,b)||g.as.some(v=>!compatible(v,down(v)&&through?h:b)))continue;
   if(through&&g.as.some(v=>up(v)&&abs(v.x-mate.x)>w(mate)*.5+1||down(v)&&abs(v.x-a.x)>w(a)*.5+1))continue;
   const path=[a,...line],nxt=rows[j+1];
   const answer=nxt?.t<=cut&&flick(single(nxt))&&adjacent(exit,single(nxt))&&
      unit(exit,single(nxt))===-dir&&eventGap(nxt.t-p.t,dt);
   if(through){
     const left=p.js.find(u=>u!==exit&&tap(u));
     if(!left||!compatible(left,b)||p.js.length!==2)continue;
     left.fromGate=b;
     if(answer)exit.fromGate=h;else path.push(exit);
   }
   const m=stroke(path,h,through?'flyAcross':'edgeReturn',seq,q);
   curve(path,m,through&&!answer?null:exit);
   if(!through||answer)end.releaseAt=exit.t;
   else {
     exit.gateEnd=true;
     const dir=unit(a,first),right=exit.x;
     m.nodes[m.nodes.length-1]=alpha(exit,end.x+dir*min((w(end)+w(exit))/2,3.35));
     if((m.nodes.at(-1)-m.nodes[0])*dir<7.6)m.nodes[m.nodes.length-1]=right;
   }
   for(const v of g.as)air(v,down(v)&&through?h:b);
   if(!through&&w(a)>=12)m.nodes[0]=alpha(a,first.x-dir*2.12);
   if(!through&&w(exit)>=12)m.nodes[m.nodes.length-1]=alpha(exit,end.x-dir*2.12);
   if(mate&&!mate.fixed){fix(mate,b,'bridgeBeat');mate.beat='join';mate.palmAt=mate.x}
   if(through){
     // On the return reach the idle wrist comes over the attacking one.
     // This annotation only steers unloaded horizontal travel.
     const next=p.js.find(z=>z!==exit);
     next.airLaunch={k:frame(g.t),x:next.x,dir:-dir};
     for(const v of p.as)if(!v.sustain&&abs(v.x-next.x)<w(next)*.5+.35)air(v,b);
   }
   i=j-1;
 }
 // Assign a gate even when no new visible line follows. Keep both
 // hands independent on that final two-pad chord.
 for(const r of rows)for(const j of r.js)if(j.fromGate&&!j.fixed){
   fix(j,j.fromGate,'bridgeBeat');j.beat='join';j.palmAt=j.x;
 }
}

// Parallel short HOLD heads may overlap in time. Detect only a compact
// contiguous fan with short tails. End marker and attached AIR stay with
// the striking wrist, with any simultaneous cut assigned to the spare.
function shortFans(rows,q,seq,stroke,fix,air){
 const short=j=>hold(j)&&open(j)&&j.n.endMs-j.t<=94&&w(j)<=4;
 for(let i=0;i+2<rows.length;i++){
   const r=rows[i],a=r.js.find(short);
   if(!a||r.js.length>2||r.held.some(j=>j.n.endMs>r.t+10&&!j.stroke?.shortFan)||r.rubbingHand)continue;
   const cut=a.t+min(a.read,260),path=[a],skies=[],extras=r.js.filter(z=>z!==a);
   let d=0,dt=0,tail=null;
   for(let j=i+1;j<rows.length;j++){
     const p=path.at(-1),b=rows[j],g=b.t-p.t;
     if(b.t>cut||g>46||b.rubbingHand||b.held.some(k=>!path.includes(k)&&!k.stroke?.shortFan))break;
     if(!b.js.length){skies.push(...b.as);continue}
     if(g<10||dt&&!eventGap(g,dt))break;
     const cand=b.js.filter(v=>(short(v)||tap(v)&&open(v))&&adjacent(p,v)&&(!d||unit(p,v)===d));
     if(cand.length!==1)break;
     const u=cand[0];
     if(!hold(u)&&(!u.n.isEx||w(u)>w(p)+.01))break;
     if(b.js.length>1&&!tap(u))break;
     dt=g;d=unit(p,u);skies.push(...b.as);
     if(tap(u)){tail=u;path.push(u);break}
     path.push(u);
     if(d*(u.x-8)+w(u)/2>=7.95||path.length>=10)break;
   }
   if(path.length- +!!tail<3||!d||abs(path.at(-1).x-a.x)<4||
      path.some(j=>hold(j)&&j.n.endMs-j.t>2.1*dt+.1)||
      skies.filter(v=>v.n.kind==='air'&&path.some(j=>abs(j.x-v.x)<1.2&&abs(j.t-v.t)<55)).some(v=>v.fixed||v.spring||v.sustain||!up(v)||v.n.airDir==='upleft'&&d>0||
        v.n.airDir==='upright'&&d<0||!path.some(j=>abs(j.x-v.x)<1.2))||
      extras.some(j=>!tap(j)||open(j)&&abs(j.x-a.x)<3.6))continue;
   const h=home(mid(a.x,path.at(-1).x)),b=other(h);
   if(extras.some(j=>j.fixed&&j.fixed!==b))continue;
   const m=stroke(path,h,'shortFan',seq,q);curve(path,m);m.shortFan=true;
   // Start in the approaching half of the head and roll the pad
   // across it. Do not reach the next lane before leaving the last one.
   for(const [z,j]of path.entries())if(hold(j))m.nodes[z]=alpha(j,j.x-d*.39);
   for(const v of skies)if(v.n.kind==='air'&&path.some(j=>abs(j.x-v.x)<1.2&&abs(j.t-v.t)<55))air(v,h);
   for(const v of extras)if(!v.fixed){fix(v,b,'counterBeat');v.beat='join'}
 }
}
// A repeated EX at one side starts each new lateral pass. A player can
// recover the free wrist while the other moves; do not steal the last FLICK.
function relays(rows,q,seq,stroke,fix,air){
 let prev;
 for(let i=0;i+3<rows.length;i++){
   const g=rows[i],b=rows[i+1],u=single(b);
   if(!clean(g)||!clean(b)||!open(u)||!flick(u)||g.js.length>2||g.as.length||b.as.length)continue;
   const a=g.js.find(z=>tap(z)&&z.n.isEx&&open(z)&&adjacent(z,u));
   if(!a||w(a)>5.2)continue;
   const dt=u.t-a.t,d=unit(a,u),cut=a.t+min(a.read,356);
   if(dt<19||dt>72||b.t>cut||d*(a.x-8)>-1.7)continue;
   const heads=[a,u];let anchor=null;
   for(let j=i+2;j<rows.length&&heads.length<12;j++){
     const r=rows[j],p=heads.at(-1);
     if(r.t>cut||!clean(r)||r.as.length||!eventGap(r.t-p.t,dt))break;
     const f=r.js.find(v=>flick(v)&&open(v)&&adjacent(p,v)&&unit(p,v)===d);
     if(!f)break;
     heads.push(f);
     if(r.js.length>1){
       if(r.js.length===2)anchor=r.js.find(v=>tap(v)&&v.n.isEx&&open(v)&&d*(f.x-v.x)>4.5);
       break;
     }
   }
   const partner=g.js.find(v=>v!==a);
   if(!anchor&&a.fromRelay&&heads.length>=3){
      const p=rows[i+heads.length],tail=heads.at(-1);
      const exit=p?.t<=cut&&eventGap(p.t-tail.t,dt)&&p.js.find(j=>tap(j)&&compatible(j,a.fromRelay)&&adjacent(tail,j)&&unit(tail,j)===d);
      if(exit){
        const m=stroke(heads,a.fromRelay,'relay',seq,q);
        curve(heads,m,exit);tail.releaseAt=exit.t;
      }
      continue;
   }
   if(!anchor||heads.length<4||abs(anchor.x-a.x)>3.1||d*(heads.at(-1).x-8)<1||
     partner&&!(partner.fixed&&partner.flow==='relay')&&(!tap(partner)||partner.fixed||abs(a.x-partner.x)<6.5))continue;
   const lead=prev?.next===a?other(prev.h):home(a.x);
   const m=stroke(heads,lead,'relay',seq,q);curve(heads,m);
   if(partner&&!partner.fixed){fix(partner,other(lead),'counterBeat');partner.beat='join'}
   anchor.fromRelay=other(lead);prev={next:anchor,h:lead};
 }
}
// When the outer tap releases an arm, the opposite tap must include
// every FLICK in its sweep. If the elevated hand comes down on the
// starting side it can take the next full stroke from there.
function liftedPass(rows,q,seq,stroke,fix,air){
 for(let i=0;i+3<rows.length;i++){
   const r=rows[i],ar=r.as[0],f=single(rows[i+1]);
   if(!clean(r)||!ar||!open(f)||!flick(f)||r.js.length>4||!r.js.length||
     !r.js.every(j=>tap(j)&&open(j))||r.as.some(v=>v.spring||v.fixed||v.sustain||up(v)!==up(ar)))continue;
   const start=r.js.find(j=>adjacent(j,f)&&abs(j.x-8)>=3.1);
   if(!start||w(start)>6.2||r.js.some(j=>j.n.l<0||j.n.r>=16))continue;
   const mates=r.js.filter(j=>j!==start),mate=mates[0],d=unit(start,f),dt=f.t-r.t;
   if(mates.length>1&&(mates.some((j,i)=>i&&j.n.l-mates[i-1].n.r>1)||
      mates.at(-1).n.r+1-mate.n.l>8||mates.some(j=>d*(j.x-start.x)<3.2)))continue;
   if(d*(start.x-8)>-2.1||dt<14||dt>53||
      (mate?!mates.some(z=>abs(z.x-ar.x)<=w(z)*.5+.21):!down(ar)||abs(start.x-ar.x)>w(start)*.5+.3))continue;
   const path=[start],cut=r.t+min(start.read,303);
   for(let u=i+1;u<rows.length;u++){
     const b=rows[u],j=single(b),p=path.at(-1);
     if(!clean(b)||b.t>cut||b.as.length||!flick(j)||!open(j)||unit(p,j)!==d||
       !adjacent(p,j)||!eventGap(j.t-p.t,dt))break;
     path.push(j);
   }
   const end=path.at(-1);
   if(path.length<4||abs(end.x-start.x)<7||d*(end.x-8)<1.4)continue;
   const h=start.fromGate??sideOf(start),otherH=other(h);
   const m=stroke(path,h,'liftPass',seq,q);
   curve(path,m);m.start=frame(start.t);m.steps=frame(end.t)-m.start+2;m.roll=d;
   m.originX=alpha(start,start.x+d*(w(start)*.5-.62));
   m.lastX=alpha(end,m.originX+d*m.steps*.965);
   end.runOut=4;
   for(const u of mates){fix(u,otherH,'liftBeat');u.beat=mates.length>2?'palm':'join'}
   for(const v of r.as)air(v,mate?otherH:h);
   const next=rows[i+path.length],a=single(next);
   if(mate&&next?.t<=cut&&tap(a)&&open(a)&&next.as.length&&next.as.every(v=>down(v)&&!v.sustain)&&
      abs(a.x-start.x)<2.25&&next.t-end.t>=65){
     a.fromGate=otherH;a.airLaunch={k:frame(r.t),x:a.x,dir:-d};
   }
 }
}
function sideOf(a){return home(a.x)}
// Alternate intact lanes when a new full-width TAP sweep follows a
// centre-to-edge flick pass. Assign only a free, single-handed answer.
function finishLane(rows,i,path,h){
 const last=path.at(-1),next=rows[i+path.length],a=single(next);
 if(!a?.stroke||a.flow!=='arc'||a.h!==h||a.t-last.t>63||abs(a.x-last.x)<6.3||
    a.stroke.origin!==a.t||next.as.length||next.held.length)return;
 // No other head may require the answering hand on these rows.
 const chain=[];let j=a;
 while(j){
   const r=rows[i+path.length+chain.length];
   if(!clean(r)||r.js.length!==1||r.js[0]!==j||r.as.length)return;
   chain.push(j);j=j.follow;
 }
 if(chain.length<4)return;
 const b=other(h);a.stroke.h=b;
 for(const k of chain){k.fixed=k.h=k.entry.hand=b;k.sweep.h=k.sweep.owner=b}
}
// Unbroken neighbouring FLICK groups including changes of direction.
// Width can grow at a bend. A spatial or temporal discontinuity ends a
// segment, as do two simultaneous independent sweeps.
function sweeps(rows,q,seq,stroke,fix,air){
 for(let i=0;i+2<rows.length;i++){
   const r=rows[i];
   if(!clean(r)||r.js.length>2||r.js.length<1||r.as.some(v=>v.spring||v.sustain))continue;
   const candidates=r.js.filter(j=>flick(j)&&open(j)&&w(j)<=8);
   const second=single(rows[i+1]);
   const a=candidates.length===2&&flick(second)?candidates.find(j=>adjacent(j,second)):candidates[0];
   if(a&&r.js.some(z=>flick(z)&&z!==a&&z.fixed&&z.flow!=='vortex'))continue;
   if(!a)continue;
   const priorRow=rows[i-1];
   if(priorRow&&a.t-priorRow.t<=85&&priorRow.as.some(v=>v.sustain&&v.n.kind==='airslide')&&priorRow.js.some(flick))continue;
   const path=[a],phys=[r],cut=a.t+min(a.read,340);
   let dt=0,dx=0,turns=0,dist=0;
   for(let j=i+1;j<rows.length&&path.length<18;j++){
     const u=rows[j],p=path.at(-1),g=u.t-p.t;
     if(!clean(u)||u.t>cut||u.js.length>2||u.as.some(v=>v.spring||v.sustain)||g<14||g>82||dt&&!eventGap(g,dt))break;
     const f=u.js.filter(b=>flick(b)&&open(b)&&abs(p.x-b.x)>=.92&&gap(p,b)<.29&&w(b)<=8&&
      (gap(p,b)>-.3||w(p)>=4&&w(b)>=4&&abs(p.x-b.x)>1.7||path.length>=3&&w(p)>4));
     if(f.length!==1)break;
     const y=f[0],v=y.x-p.x;
     if(v*dx<0)turns++;dist+=abs(v);dx=v;dt=g;
     path.push(y);phys.push(u);
     if(u.js.some(z=>z!==y&&flick(z)))break;
   }
   if(path.length<3||dist<3.9||path.length<4&&(!turns&&dt>53))continue;
   // Wide, overlapping stationary bands are rubbed in place. Do not
   // consume their small centre changes as a travelling row.
   if(path.some((f,k)=>k&&gap(f,path[k-1])<-.44)&&
      (turns||dt>56||path.some(f=>w(f)>6)))continue;
   if(!turns&&dt>76&&!path.every((f,i)=>!i||adjacent(f,path[i-1])))continue;
   const extra=phys.flatMap((r,k)=>r.js.filter(j=>j!==path[k]));
   const skies=phys.flatMap(r=>r.as),p=path.at(-1);
   if(extra.some(j=>!tap(j)&&!flick(j)||j.fixed&&j.flow!=='cascade'&&j.flow!=='vortex'))continue;
   if(phys.some((v,k)=>v.js.some(t=>t!==path[k]&&abs(t.x-path[k].x)<4.9&&
      !(k===0&&tap(t)&&adjacent(t,path[k])&&unit(t,path[k])===unit(a,path[1])))))continue;
   const before=priorRow,prior=single(before);
   let h=path[0].fromRelay??home(mid(min(...path.map(b=>b.x)),max(...path.map(b=>b.x))));
   if(!a.fromRelay&&abs(mid(min(...path.map(b=>b.x)),max(...path.map(b=>b.x)))-8)<1.6)h=home(a.x);
   if(extra[0]?.fixed)h=other(extra[0].fixed);
   else if(extra.length&&extra[0].t===a.t&&abs(extra[0].x-a.x)>=3.1)h=sideOf(a);
   else if(!extra.length&&before?.as.length&&!skies.length&&before.t+dt*1.34>=a.t){
     const v=before.as.find(v=>v.sustain&&v.n.kind==='airslide');
     if(v)h=other(home(v.x));
   }
   if(a.flightHand)h=a.flightHand;
   if(!extra.length&&!skies.length&&!a.flightHand&&prior?.fixed&&prior.stroke&&a.t-prior.t<67&&abs(prior.x-a.x)>4.3)
      h=other(prior.fixed);
   // A far reset can also take a full beat at low BPM. A nearby
   // reverse stroke following a spare-arm TAP uses the previous wrist.
   const pen=single(rows[i-2]);
   if(!a.flightHand&&!a.fromRelay&&!extra.length&&!skies.length){
     if(prior?.flow==='vortex'&&prior.fixed&&abs(prior.x-a.x)>max(6.5,(a.t-prior.t)*.11)&&a.t-prior.t<=94)
       h=other(prior.fixed);
     if(prior&&tap(prior)&&open(prior)&&before.as.length&&before.as.every(v=>up(v)&&!v.sustain&&!v.spring&&compatible(v,other(pen?.fixed)))&&
        pen?.flow==='vortex'&&pen.fixed&&abs(pen.x-a.x)<2.55&&abs(prior.x-a.x)>=7.8&&
        a.t-pen.t<=165&&a.t-prior.t<=80&&prior.t-pen.t<=80&&clean(before)){
       h=pen.fixed;
       fix(prior,other(h),'answerBeat');prior.beat='join';prior.palmAt=prior.x;
       for(const v of before.as)air(v,other(h));
     }
   }
   if(extra.some(j=>j.fixed===h))continue;
   if(!a.flightHand&&!a.fromRelay&&!extra.length&&skies.length){
     const far=skies.find(v=>v.t===a.t&&abs(v.x-a.x)>4.5);
     if(far)h=other(home(far.x));
     if(skies.some(v=>v.n.kind!=='air'||v.t>a.t+1&&v.t<p.t-1))continue;
   }
   const b=other(h);
   if(skies.some(v=>v.fixed&&v.fixed!==((v.t===a.t&&a.flightHand)?h:b)||!extra.some(j=>abs(j.x-v.x)<1.3)&&v.t>a.t+1&&v.t<p.t-1))continue;
   if(!skies.length&&!extra.length&&before&&before.as.some(v=>v.sustain&&v.n.kind==='airslide')&&dt>=53)continue;
   const m=stroke(path,h,'vortex',seq,q);curve(path,m);
   const distance=abs(p.x-a.x),dur=frame(p.t)-frame(a.t),d=unit(a,p);
   if(!turns&&distance>dur*.86&&dur>=4){
     const n=dur+2,start=alpha(a,a.x+d*(w(a)*.5-.58));
     const end=alpha(p,start+d*n*.96);
     const speed=(end-start)/n;
     if(path.every(j=>[0,1,2].some(z=>abs(j.x-start-speed*min(n,frame(j.t)-frame(a.t)+z))<=w(j)*.5+.14))){
       m.start=frame(a.t);m.steps=n;m.originX=start;m.lastX=end;
     }
   }
   for(const j of extra)if(!j.fixed&&!flick(j)){fix(j,b,'counterBeat');j.beat='join';j.palmAt=j.x}
   for(const v of skies){
     const blade=path.find(j=>j.t===v.t),touch=blade&&v.x>=blade.n.l&&v.x<=blade.n.r+1;
     air(v,extra.some(j=>abs(j.x-v.x)<1.3&&j.t===v.t)||!touch?b:h)
   }
   for(const z of extra)if(flick(z)&&!z.fixed)z.fromRelay=b;
   const n=rows[i+path.length];
   if(n?.t<=cut&&n.t-p.t<=78&&n.t-p.t>=27&&clean(n)&&n.as.every(down)&&
     n.as.length&&tap(single(n))&&open(single(n))&&abs(p.x-single(n).x)>6.6&&
     n.as.every(q=>!q.sustain&&!q.fixed&&abs(q.x-single(n).x)<=w(single(n))*.5+.25)){
       const k=single(n);fix(k,b,'counterBeat');k.beat='join';
       for(const v of n.as)air(v,b);
   }
   if(!extra.length&&!skies.length&&!turns&&n?.t<=cut&&phys.every(r=>r.js.length===1))finishLane(rows,i,path,h);
   if(n?.t<=cut&&n.t-p.t<28)p.releaseAt=n.t;
   else if(!skies.some(v=>v.t===p.t&&v.h===h&&up(v))&&(!n||n.t>cut||n.t-p.t>=44)&&p.read>=63&&w(p)>=2){
     p.runOut=!n||n.t>cut||n.t-p.t>52?4:3;
     if(!turns){
       m.roll=d;
       if(!m.steps)m.nodes[m.nodes.length-1]=alpha(p,p.x-d*.65);
       const pen=path.at(-2);
       if(!m.steps&&w(pen)>=w(p)+1.6&&w(p)>=2&&gap(pen,p)<=-w(p)+.25){
         // A narrower last FLICK needs travel inside its own band.
         // Let the preceding, wider note use its free inner shoulder.
         const i=m.nodes.length-1;
         m.nodes[i-1]=alpha(pen,p.x-d*(w(p)/2+.78));
         m.nodes[i]=alpha(p,p.x-d*(w(p)/2-.42));
         m.fastEnd=true;
       }
     }
   }
 }
}
export function planRapidBrushes(rows,q,seq,stroke,fix,air,stage){
 if(stage==='landing')return launchBrushes(rows,q,seq,stroke,fix,air,true);
 if(stage==='phrases'){
   shortFans(rows,q,seq,stroke,fix,air);
   gates(rows,q,seq,stroke,fix,air);
   liftedPass(rows,q,seq,stroke,fix,air);
   relays(rows,q,seq,stroke,fix,air);
 }else{
   seamBrushes(rows,q,seq,stroke);
   launchBrushes(rows,q,seq,stroke,fix,air);
   sweeps(rows,q,seq,stroke,fix,air);
   receiveBrush(rows,q,fix,air);
 }
}

// The last electrode is part of the sweep. Cost the next landing from
// that location. Reaching back across the board in two frames is not an
// option; if the spare wrist can take it, leave the moving wrist at the
// exit. This is a local choice, not a song- or score-based correction.
export function finishBrushes(rows,q,fix,air){
 const safe=r=>r&&r.js.length>=1&&r.js.length<=6&&clean(r)&&
    r.js.every(j=>tap(j)&&!j.flow&&!j.stroke&&!j.airSeat&&!j.rail&&(!j.fixed||j.beat))&&
    r.as.every(v=>v.n.kind==='air'&&!v.spring&&!v.sustain||v.n.kind==='crush'&&!v.sustain);
 const fits=js=>js.length>0&&js.length<=3&&
  (js.length===1||js.at(-1).n.l-js[0].n.r<=4.9)&&
  (js.length===1||js.at(-1).n.r-js[0].n.l+1<=9.5);
 const aim=js=>js.length>1?mid(js[0].n.r+1,js.at(-1).n.l):js[0].x;
 const assign=(u,r,h)=>{
   for(const z of u){fix(z,h,'sweepExit');z.beat=u.length>2?'palm':'join';z.palmAt=z.x}
   for(const v of r.as)if(u.some(z=>v.x>=z.n.l&&v.x<z.n.r+1))air(v,h);
 };
 for(let i=0;i+1<rows.length;i++){
  const r=rows[i],a=r.js.find(j=>j.stroke?.coupled&&!j.follow&&flick(j));
  if(!a||r.js.length>1||r.as.length||!clean(r))continue;
  const p=rows[i+1],delay=p.t-a.t;
  if(delay>min(a.read,131)||!safe(p)||p.rubbingHand)continue;
  const h=a.fixed,b=other(h),x=a.x;
  let first=p.js,second=null,near=1e8;
  // Preserve a genuine chord at the exit. Evaluate every contiguous
  // divide, including a cross, before changing the existing ownership.
  for(let j=0;j<=p.js.length;j++){
    const l=p.js.slice(0,j),z=p.js.slice(j);
    if(l.length&&!fits(l)||z.length&&!fits(z))continue;
    for(const [u,v]of [[l,z],[z,l]]){
      if(!u.length||v.length&&abs(aim(u)-aim(v))<2)continue;
      const reach=v.length?abs(aim(v)-x):0;
      const travel=abs(aim(u)-x);
      if(travel<reach+1.45)continue;
      const cost=reach+.4*abs(aim(u)-(b==='L'?4:12))+(v.length?.3:0)-
        (v.length?0:.7)+.16*(u.filter(j=>j.h!==b).length+v.filter(j=>j.h!==h).length);
      if(cost<near){near=cost;first=u;second=v}
    }
  }
  if(!second||abs(aim(first)-x)<max(3.8,delay*.069))continue;
  if(second.length&&abs(aim(second)-x)>max(4.6,delay*.106))continue;
  const soon=rows[i+2],g=soon&&soon.t-p.t;
  if(g&&g<45&&soon.js.some(z=>z.fixed===b&&abs(z.x-aim(first))>4.4))continue;
  if(!second.length&&p.as.some(up)&&g<119&&soon.js.some(z=>z.fixed===b))continue;
  assign(first,p,b);
  if(second.length){
    assign(second,p,h);
    if(delay<48)a.runOut=min(a.runOut??2,max(1,frame(p.t)-frame(a.t)-1));
    const t=second.find(j=>j.n.l<=x&&j.n.r+1>=x);
    if(t&&second.length===1){
       t.palmAt=alpha(t,x,.81);
       if(delay<43&&t.n.isEx&&w(t)>=2){
         t.arrivalFrom=a.stroke.id;
         t.palmAt=alpha(t,x+Math.sign(x-pathStart(a))*.73,.51);
       }
    }
  }
  addExit(q);
 }
}
const pathStart=a=>a.stroke.originX??a.stroke.nodes?.[0]??a.x;
function addExit(q){q.sweepExits=(q.sweepExits??0)+1}

// The launch of a moving brush can be a TAP. In particular, an arm
// descending across a ribbon can continue back in one fluid motion.
// Accept only an unambiguous row of at least three adjoining FLICKs.
function launchBrushes(rows,q,seq,stroke,fix,air,late=false){
 for(let i=0;i+3<rows.length;i++){
   const r=rows[i],a=single(r),b=single(rows[i+1]);
   if(late&&a?.flow!=='touchdown')continue;
   const rail=r.held.length===1&&r.held[0].n.kind==='slide'?r.held[0]:null;
   const prior=single(rows[i-1]),edge=single(rows[i-2]);
   const response=edge?.stroke?.launch&&edge.fixed&&prior&&(hold(prior)||prior.n.kind==='slide')&&
     abs(edge.x-(a?.x??-99))<2.15&&abs(prior.x-edge.x)>=5.7&&r.t-edge.t<=390&&prior.n.endMs>=r.t-2;
   const free=g=>g&&!g.rubbingHand&&g.held.every(z=>z===rail);
   if(!tap(a)||a.stroke||a.airSeat||a.fork||a.rail||a.precision||w(a)>5||
      !flick(b)||!open(b)||!adjacent(a,b)||!free(r)||r.as.some(z=>z.spring||z.sustain||!down(z)))continue;
   const incoming=a.flow==='touchdown'||a.flow==='airBeat';
   if(a.fixed&&!incoming||!incoming&&(r.as.length||a.fromGate||a.fromRelay))continue;
   if(rail&&(!incoming&&!response||rail.fork||rail.fixed||rail.stroke||
      !response&&rail.airSeat?.owner!==other(a.fixed)||response&&rail!==prior))continue;
   const d=unit(a,b),dt=b.t-a.t;
   if(dt<23||dt>79||d*(a.x-8)>-3.05||!d)continue;
   const path=[a],cut=a.t+min(a.read,349);
   for(let u=i+1;u<rows.length&&path.length<12;u++){
      const g=rows[u],v=single(g),last=path.at(-1);
      if(g.t>cut||!free(g)||g.as.length||!flick(v)||!open(v)||v.airSeat||
         !adjacent(last,v)||unit(last,v)!==d||!eventGap(v.t-last.t,dt)||w(v)>5)break;
      path.push(v);
   }
   const end=path.at(-1),next=rows[i+path.length];
   if(path.length<4||abs(a.x-end.x)<7||d*(end.x-8)<1.5||next?.t<=cut&&flick(single(next))&&
      abs(next.t-end.t-dt)<dt*.3&&gap(end,single(next))<.5)continue;
   let h=a.fixed??(response?edge.fixed:home(a.x));
   if(!incoming&&prior?.fixed&&prior.stroke&&a.t-prior.t<85&&abs(prior.x-a.x)>6)h=other(prior.fixed);
   if(r.as.some(v=>v.fixed&&v.fixed!==h)||b.flightHand&&b.flightHand!==h)continue;
   if(rail){
     if(rail.airSeat&&rail.airSeat.owner!==other(h))continue;
     // The other hand stays on the actual moving strip throughout the
     // return. Leaving the slide to the lifting hand would break the path.
     const stop=frame(min(cut,rail.n.endMs,next&&next.t<=cut?next.t-2:Infinity));
     if(stop<frame(end.t)-2)continue;
     const seat=rail.airSeat??={from:frame(a.t),to:stop,owner:other(h),stage:'backing'};
     seat.to=max(seat.to,stop);
   }
   for(const v of r.as)air(v,h);
   delete a.beat;delete a.palmAt;
   const m=stroke(path,h,'vortex',seq,q);curve(path,m);
   m.launch=true;dial(q,'tapIntoBrush');
   const frames=frame(end.t)-frame(a.t),count=frames+2;
   const blast=dt<27&&w(a)>=3.8&&w(end)>=3.8&&path.length>=4;
   const start=alpha(a,a.x+d*min(blast?1.43:.82,w(a)*(blast?.39:.25)));
   const exit=alpha(end,start+d*min(count*.94,abs(end.x-start)+.86));
   const fits=path.every(j=>[0,1,2].some(z=>abs(j.x-start-(exit-start)*min(1,(frame(j.t)-frame(a.t)+z)/count))<=w(j)*.5+.08));
   if(fits&&frames>=5&&abs(exit-start)<=count*.98){
     m.start=frame(a.t);m.steps=count;m.originX=start;m.lastX=exit;
   }
   end.runOut=next?.t<=cut&&next.t-end.t<46?
     max(1,frame(next.t)-frame(end.t)-(next.js.some(j=>!tap(j)&&!flick(j))?2:1)):blast?5:3;
   i+=path.length-1;
 }
}

// The spare arm can enter a rail or take the far accent while the
// moving arm stays on the exit. Only a fresh, unclaimed grip may move.
function receiveBrush(rows,q,fix,air){
 for(let i=0;i+1<rows.length;i++){
   const r=rows[i],e=single(r),p=rows[i+1];
   if(!e?.stroke?.coupled||e.follow||!flick(e)||e.flow!=='vortex'||!clean(r)||r.as.length||
      !clean(p)||!p.js.length||p.js.length>3||p.t-e.t>min(e.read,101)||p.t-e.t<18||
      p.js.some(z=>z.fixed||z.airSeat&&z.airSeat.stage!=='backing'||z.rail||z.stroke||z.fork||z.flow)||
      p.as.some(v=>v.fixed||v.spring||v.sustain||v.n.kind!=='air'))continue;
   const h=e.fixed,free=other(h),delta=p.t-e.t;
   const strips=p.js.filter(z=>hold(z)||z.n.kind==='slide'),hits=p.js.filter(tap);
   if(strips.length!==1||p.js.length!==1+hits.length)continue;
   const s=strips[0],dur=s.n.endMs-p.t;
   const next=rows[i+2],continuation=single(next);
   const response=e.stroke.launch&&tap(continuation)&&next.t-p.t<=min(324,s.read)&&
     abs(continuation.x-e.x)<2.3&&!next.as.length&&abs(e.x-s.x)>5.4;
   if(dur<50||!response&&dur>min(470,s.read)||w(s)<2||w(s)>8)continue;
   if(!hits.length&&!response&&next?.t<=min(p.t+s.read,s.n.endMs-12))continue;
   if(hits.length&&(hits.some(z=>w(z)<1.8||abs(z.x-s.x)<4.5)||abs(hits[0].x-hits.at(-1).x)>4.21))continue;
   const heading=abs(e.x-s.x)<3.46&&gap(e,s)<.5;
   if(!heading&&abs(e.x-s.x)<max(5.95,delta*.098))continue;
   if(hits.length&&!heading&&hits.every(z=>abs(z.x-e.x)>3.15))continue;
   if(!hits.length&&heading)continue;
   if(p.as.some(v=>!p.js.some(z=>abs(z.x-v.x)<=w(z)/2+.21)))continue;
   const support=heading?h:free;
   if(response&&s.n.kind==='slide'&&s.n.endMs>next.t+1){
     if(s.airSeat&&s.airSeat.owner!==support)continue;
     const a=s.airSeat??={from:frame(s.t),owner:support,stage:'backing',to:frame(next.t)};
     a.from=frame(s.t);
   }else fix(s,support,'afterBrush');
   for(const v of hits){
     fix(v,other(support),'answerBeat');v.beat='join';v.palmAt=v.x;
   }
   for(const v of p.as)air(v,abs(v.x-s.x)<w(s)/2+.22?support:other(support));
   if(heading||hits.length)e.runOut=min(e.runOut??2,max(1,frame(p.t)-frame(e.t)-1));
   dial(q,'afterBrush');
 }
}
// Wide alternating FLICK bands meet at a common seam. Excursion
// across this seam is enough. Crossing both band centres every pulse
// makes the arm jump and is not a feasible human playing strategy.
function seamBrushes(rows,q,seq,stroke){
 let last=null;
 for(let i=0;i+2<rows.length;i++){
   const a=single(rows[i]),b=single(rows[i+1]),r=rows[i];
   if(!flick(a)||!flick(b)||!open(a)||!open(b)||!clean(r)||r.as.length||!adjacent(a,b)||
      w(a)<4||w(b)<4||a.flightHand||a.fromRelay||a.t+a.read<b.t)continue;
   const dt=b.t-a.t;
   if(dt<21||dt>54)continue;
   const d=unit(a,b),centre=a.x+d*w(a)/2;
   const group=[a],until=a.t+min(a.read,354);
   for(let j=i+1;j<rows.length;j++){
     const v=rows[j],z=single(v),prev=group.at(-1),same=(j-i)%2?b:a;
     if(v.t>until||!clean(v)||v.as.length||!flick(z)||!open(z)||z.flightHand||z.fromRelay||
        z.n.l!==same.n.l||z.n.r!==same.n.r||!eventGap(z.t-prev.t,dt))break;
     group.push(z);
   }
   if(group.length<3)continue;
   const bridge=last&&last.edge===centre&&eventGap(a.t-last.t,dt);
   const h=bridge?last.h:home(a.x),m=stroke(group,h,'vortex',seq,q);
   const amp=min(1.65,max(.85,Math.floor(dt*.12)*.407));
   m.coupled=true;m.nodes=group.map((j,k)=>centre+(k%2?d:-d)*amp);
   const z=group.at(-1);m.roll=unit(group.at(-2),z);
   z.runOut=min(2,Math.floor(dt*.12)-1);last={edge:centre,t:z.t,h};
   i+=group.length-1;dial(q,'seamBrush');
 }
}
