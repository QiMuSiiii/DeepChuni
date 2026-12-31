import {entryHint} from './entry-hint.mjs';
// Observe the visible score once. All decisions are geometric. In particular a
// player's identity, chart ID, rated level, score or judge objects are unavailable.
import {detectAnchor} from './anchored-scrub.mjs';
import {planPhrases,finishScrubs} from './phrase-flow.mjs';
import {mid} from './group-planner.mjs';
const clamp=(x,l,r)=>Math.max(l,Math.min(r,x));
const width=n=>Math.min(16,n.r+1)-Math.max(0,n.l);
const left=n=>Math.max(n.l,0),right=n=>Math.min(n.r+1,16);
const side=x=>x<8?'L':'R',other=h=>h==='L'?'R':'L';
const isHead=n=>n.kind==='tap'||n.kind==='flick';
const reg=(a,b)=>Math.min(right(a),right(b))-Math.max(left(a),left(b));
const centre=q=>mid(q.n);
const sign=h=>h==='L'?-1:1;
const fixed=(j,h)=>{
  j.h=j.fixed=j.entry.hand=h;j.catch=false;j.run=null;
};
const lift=(a,h)=>{a.h=a.fixed=a.entry.hand=h;a.spring=null};
function sequence(js,h,mode,info){
  const m={h,mode,origin:js[0].t,id:js[0].n.id+1};
  // Keep the front of a joined contact on the pulse. A narrow-to-wide
  // transition is the most sensitive to aiming only at the new centre.
  if(info.followFlow&&(mode==='stair'||mode==='return')&&js.length>=4&&js.every((j,i)=>j.n.kind==='tap'&&
    (!i||j.t-js[i-1].t>=31&&Math.abs(Math.abs(j.x-js[i-1].x)-(width(j.n)+width(js[i-1].n))*.5)<.21)))
    m.blade=js.map((j,i)=>Math.sign(i?j.x-js[i-1].x:js[1].x-j.x));
  const sweep={dir:Math.sign(js[1].x-js[0].x),h,owner:h,notes:js.map(j=>j.n),first:m.origin,wide:false};
  for(let i=0;i<js.length;i++){
    const j=js[i];fixed(j,h);
    j.stroke=m;j.step=i;j.sweep=sweep;j.coast=null;j.rail=null;
    j.role=j.entry.role=mode==='rub'?'RUB':'TAP_SLIDE';
    j.entry.gestureId='h'+m.id;
    if(i){js[i-1].follow=j;j.interval=j.t-js[i-1].t}
  }
  info[mode]=(info[mode]||0)+1;
  return m;
}
function tagBeat(b,h,kind='beat'){
  for(const j of b.js){fixed(j,h);j.beat=kind;j.sweep=null;j.coast=null}
  for(const a of b.as)lift(a,h);
}
function canTouch(g){return g.js.length===1&&isHead(g.js[0].n)&&!g.js[0].fixed}
function nearHold(r,n){return r.held.some(q=>q.n.endMs>r.t+5&&
 (q.n.kind==='slide'||reg(q.n,n)>.25))}
function detectSweep(rows,i,info,prev,onlyRed=false){
  const a=rows[i],first=a.js[0];
  if(!canTouch(a)||a.as.length||first.n.kind!=='tap'||width(first.n)>6.2||a.held.length)return;
  const run=[first],cut=a.t+Math.min(first.read,510);
  let direction=0,back=-1,minX=first.x,maxX=first.x,len=0;
  for(let p=i+1;p<rows.length&&run.length<28;p++){
    const r=rows[p],q=run.at(-1);
    if(r.t>cut||!canTouch(r)||r.t-q.t>48||r.t-q.t<12||r.held.length)break;
    const j=r.js[0],dx=j.x-q.x,d=Math.abs(dx);
    if(d<.54||d>4.65||width(j.n)>5||reg(q.n,j.n)>.66)break;
    if(direction*dx<0){
      if(back>=0||run.length<4)break;
      back=run.length-1;
    }
    direction=Math.sign(dx);maxX=Math.max(maxX,j.x);minX=Math.min(minX,j.x);
    len+=d;run.push(j);if(r.as.length)break;
  }
  if(run.length<4||maxX-minX<4.3)return;
  const end=run.at(-1),dir=Math.sign(run[1].x-first.x);
  const last=rows[i+run.length-1],next=rows[i+run.length];
  const dt=(end.t-a.t)/(run.length-1);
  const even=run.every((j,k)=>Math.abs(j.t-first.t-dt*k)<Math.max(1.9,.08*dt));
  const tapRun=run.every(j=>j.n.kind==='tap');
  if(back<0&&tapRun&&even&&run.length>=5&&len>=7&&
     (dir>0?right(end.n)>=15.75:left(end.n)<=.25)&&next?.t<=cut&&
     Math.abs(next.t-end.t-dt)<.23*dt&&next.js.length>=1&&next.js.length<=2&&
     next.js.every(j=>(j.n.kind==='tap'||j.n.kind==='slide')&&width(j.n)>=2.5&&dir*(j.x-8)<-.45)){
    const linked=(aa,bb)=>aa.length===bb.length&&aa.every(l=>
     (l.n.airDir?.startsWith('up')||l.n.kind==='airhold')&&bb.some(j=>reg(j.n,l.n)>=width(j.n)-.2));
    const touch=next.js.filter(j=>j.n.kind==='tap');
    const tail=touch.length===1&&next.js.every(j=>reg(j.n,touch[0].n)>2)&&linked(last.as,[end])&&!next.as.length;
    const split=!last.as.length&&touch.length===2&&linked(next.as,next.js);
    if(tail||split){
      // The first visible bill of six notes suffices. Preserve roles across
      // alternating travel directions using only previous commitments.
      const cont=prev&&prev.dir===-dir&&tail===prev.tail&&a.t-prev.stamp>=dt*2.5&&a.t-prev.stamp<=dt*9.2;
      const pick=tail&&info.followFlow?entryHint(rows,i,run,next,cont,dir>0?'L':'R'):null;
      // Repeated phrases with the same spacing and shape keep a dedicated
      // tapping arm even when the whole run starts on the other side.
      const familiar=pick&&prev?.tail&&prev.size===run.length&&Math.abs(prev.dt-dt)<=1.8&&
         a.t-prev.stamp>=dt*9.2&&a.t-prev.stamp<=dt*60&&a.t-rows[i-1].t>=210;
      const h=cont||familiar?prev.h:pick??((tail?dir>0:dir<0)?'R':'L');
      if(pick)info.sweepEntry=(info.sweepEntry||0)+1;
      const m=sequence(run,h,'red',info);
      m.group=cont?prev.group:m.id;m.tail=tail;
      if(info.followFlow){
        for(const v of run)v.flow='red';
        for(const v of next.js)v.flow='redBeat';
      }
      for(const b of last.as)lift(b,h);
      tagBeat(next,other(h),tail?'beat':'palm');
      for(const j of next.js)j.redPartner=m;
      return {tail,dir,h,group:m.group,stamp:next.t,size:run.length,dt};
    }
  }
  if(onlyRed)return;
  if(back>=0){
    if(back<3||run.length-1-back<3||!even||dt>42||len<10||
       Math.min(Math.abs(first.x-run[back].x),Math.abs(end.x-run[back].x))<4.2)return;
    const h=side(first.x);
    sequence(run,h,'return',info);
    if(info.followFlow&&tapRun)for(const j of run)j.flow='bend';
    for(const b of last.as)lift(b,h);
    return;
  }
  if(!even||dt>(info.followFlow?47:40)||len<5.3||last.as.length||run.length<4)return;
  // A single monotone stream can traverse both halves. Do not bisect it
  // at x=8. Separate streams with simultaneous endpoints remain independent.
  let h=Math.abs(first.x-8)>=4.75?side(first.x):side((first.x+end.x)/2+dir*.06);
  // A second fast fan starts across the deck before the previous arm
  // could recover. The free hand takes it whole, including the first tap.
  const past=rows[i-1],tail=past?.js?.[0];
  if(tail&&past.js.length===1&&a.t-past.t<55&&Math.abs(tail.x-first.x)>8&&
      (tail.n.kind==='flick'||tail.sweep)){
    h=other(tail.h);
  }
  // When a long, straight fan is immediately followed by a reset to
  // the far edge, passing its middle to the other palm frees the first
  // for the next onset. No split inside a turn, red stroke or rub.
  if((!info.followFlow||!tapRun)&&next&&next.t<=cut&&next.t-end.t<=52&&len>=7&&
     (!info.followFlow||next.js.length>=2||next.as.length>0||past&&first.t-past.t<65)&&
     next.js.some(b=>dir*(end.x-b.x)>7.6)&&run.length>=4){
    const split=run.findIndex(b=>dir*(b.x-8)>=0);
    if(split>=2&&split<=run.length-2){
      sequence(run.slice(0,split),side(first.x),'stair',info);
      sequence(run.slice(split),side(end.x),'stair',info);
      info.stairRelay=(info.stairRelay??0)+1;
      return;
    }
  }
  if(info.followFlow&&next?.t<=cut&&next.t-end.t<=60&&len>=7&&
    next.js.length===1&&dir*(end.x-next.js[0].x)>7.6&&(!past||a.t-past.t>=65))
    h=side(end.x);
  const m=sequence(run,h,'stair',info);
  if(info.followFlow&&!tapRun&&end.n.kind==='flick'&&run.length>=4&&
     run.every((j,i)=>!i||j.n.kind==='flick')&&width(end.n)>=1.9){
    m.roll=dir;m.flow='through';m.nodes=run.map(j=>j.x);
    m.nodes[m.nodes.length-1]-=dir*.52;
    if(next&&next.t<=cut&&next.t-end.t<26)end.releaseAt=next.t;
    for(const j of run)j.flow='through';
  }
  if(info.followFlow&&tapRun){
    for(const j of run)j.flow='straight';
    const speed=(end.x-first.x)/(end.t-first.t);
    if(run.every(j=>Math.abs(j.x-first.x-speed*(j.t-first.t))<.16)){
      m.linear=true;m.velocity=speed;m.originX=first.x;
    }
  }
}
// Lateral FLICK returns. Pair the returning side with the next edge,
 // even when the other hand has a coincident accent at either end.
function brush(rows,i,q){
  const a=rows[i];
  if(!a.js.length||a.js.length>2||a.held.length)return;
  const eligible=j=>j&&j.n.kind==='flick'&&(!j.fixed||j.openTurn&&!j.stroke)&&!j.rail&&!j.precision&&width(j.n)>=1.9;
  for(const first of a.js){
    if(!eligible(first)||Math.abs(first.x-8)<4)continue;
    const h=side(first.x),cut=a.t+Math.min(405,first.read);
    const relay=a.as.some(v=>v.sustain)&&a.js.length===2;
    const path=[first];let phase=1,dist=0,beat=0;
    for(let p=i+1;p<rows.length;p++){
      const r=rows[p],prev=path.at(-1),dt=r.t-prev.t;
      if(r.t>cut||dt<28||dt>72||beat&&Math.abs(dt-beat)>4||r.held.length||!r.js.length||r.js.length>2)break;
      const b=r.js.find(j=>eligible(j)&&Math.abs(j.x-prev.x)<=(relay?4.1:3.5));
      if(!b||sign(h)*(b.x-8)<(relay?-6.1:-2.1)||Math.abs(b.x-prev.x)<1.35)break;
      const d=(prev.x-b.x)*sign(h);
      if(d<0)phase=-1;
      else if(phase<0)break;
      if(phase===1)dist+=d;
      path.push(b);beat=dt;
      if(r.js.length>1||r.as.length||phase<0&&Math.abs(b.x-first.x)<1)break;
    }
    if(path.length<5||phase>0||dist<4.25||Math.abs(path.at(-1).x-first.x)>1.25)continue;
    const z=rows[i+path.length-1];
    if([a,z].some((r,e)=>r.js.some(j=>j!==path[e?path.length-1:0]&&(j.fixed&&!(r===a&&j.stroke?.mode==='brush'&&j.h===other(h))||!isHead(j.n)||sign(h)*(j.x-8)>-3))))continue;
    // A sustained air arm can be on the far side. A ground figure
    // cannot silently inherit the opposite arm halfway through a turn.
    const m=sequence(path,h,'brush',q);
    m.originX=first.x;
    // Two opposite edge heads meet at a boundary. The finishing
    // wrist rises with the central AIR-HOLD. The landing wrist takes
    // the following out-and-back stroke all the way to its own edge.
    if(relay){
      for(const v of a.as)lift(v,v.n.airDir?.startsWith('down')?h:other(h));
      q.flightBrush=(q.flightBrush??0)+1;
    }
    for(const r of [a,z]){
      for(const j of r.js)if(!j.fixed){
        fixed(j,other(h));
        if(r===z&&j.n.kind==='flick')j.openTurn=true;
      }
    }
    break;
  }
}
function mayRub(j){
  return !j.fixed&&isHead(j.n)&&width(j.n)>=2.6;
}
function detectRub(rows,i,first,info) {
  const a=rows[i];
  if(!mayRub(first)||nearHold(a,first.n))return;
  const path=[first],extras=[],events=[],source=first.n;
  const cut=a.t+first.read;
  let h=null,last=first,alternations=0,maxdt=0,tempo=0,confirmed=false;
  let origin=first.x,drift=0,slides=0;
  const shape=n=>width(n)>=2.6&&reg(last.n,n)>=.75*Math.min(width(n),width(last.n))&&
    (Math.abs(mid(n)-last.x)<=.68||n.r-n.l>=10&&last.n.r-last.n.l>=10&&Math.abs(mid(n)-last.x)<=1.65);
  for(let k=i;k<rows.length;k++){
    const r=rows[k];
    if(k>i&&(r.t>last.t+98.5||r.t>(confirmed?last.t+last.read:cut)))break;
    let j=k===i?first:r.js.find(v=>mayRub(v)&&shape(v.n));
    let move=false;
    // A visible bridge of wide, overlapping attacks on the established
    // pulse can move a scrub to the opposite half. Keep the motor phase.
    if(k>i&&confirmed&&info.followFlow&&tempo>=41&&tempo<=70&&
       Math.abs(r.t-last.t-tempo)<tempo*.105&&last.n.kind==='tap'&&width(last.n)>=5.8){
      const viable=r.js.filter(v=>mayRub(v)&&v.n.kind==='tap'&&width(v.n)>=5.8&&
        Math.abs(v.x-last.x)<=4.67&&reg(v.n,last.n)>=Math.min(width(v.n),width(last.n))*.388);
      if(viable.length===1&&(!j||j===viable[0])){
        const b=viable[0],dx=b.x-last.x;
        if(Math.abs(dx)>.68&&(!drift||drift===Math.sign(dx))&&slides<3){
          j=b;move=true;
        }
      }
    }
    if(k>i&&j&&nearHold(r,j.n))break;
    const n=j?.n??last.n;
    if(r.js.some(v=>v!==j&&(v.fixed||reg(v.n,n)>.1||!isHead(v.n))))break;
    if(r.as.some(v=>v.sustain&&v.n.kind!=='crush'&&reg(v.n,n)>.01))break;
    if(!j){
      if(r.js.length>2)break;
      extras.push(...r.js);events.push(...r.as);continue;
    }
    if(k>i){
      const dt=j.t-last.t;
      if(dt<21||dt>81&&j.n.kind===last.n.kind||tempo&&dt<tempo*.52||tempo&&dt>tempo*1.64)break;
      if(!confirmed&&dt>78&&j.n.kind===last.n.kind)break;
      if(j.n.kind!==last.n.kind)alternations++;
      if(j.n.kind==='flick'&&last.n.kind==='flick'&&
          (dt>66||width(j.n)<4||width(j.n)!==width(first.n)||Math.abs(j.x-first.x)>.3))break;
      if(!move&&Math.abs(j.x-origin)>1.3&&!(alternations>=2&&j.n.r-j.n.l>=10))break;
      if(confirmed&&j.n.isEx&&j.n.kind==='tap'&&dt>80)break;
      if(move){
        drift=Math.sign(j.x-last.x);slides++;origin=j.x;
        j.shifted=true;info.scrubCarry=(info.scrubCarry??0)+1;
      }else if(drift&&Math.abs(j.x-last.x)<=.68){
        drift=0;slides=0;origin=j.x;
      }
      path.push(j);last=j;tempo=dt;maxdt=Math.max(maxdt,dt);
    }
    if(k===i||!confirmed){extras.push(...r.js.filter(v=>v!==j));events.push(...r.as)}
    if(!confirmed){
      if(path.length>=4&&alternations>=3||path.length>=6&&maxdt<=76){
        const x=path.reduce((s,v)=>s+v.x,0)/path.length;
        const wall=path.every(j=>j.n.kind==='flick'&&width(j.n)>=12);
        if(!wall&&Math.abs(x-8)<1.2&&extras.length===0)break;
        h=wall?(a.rubbingHand??first.h):extras.length?other(side(extras[0].x)):side(x);
        if(extras.some(v=>sign(h)*(v.x-x)>0))break;
        confirmed=true;
      }
    }else{
      extras.push(...r.js.filter(v=>v!==j));events.push(...r.as);
    }
  }
  if(!confirmed)return;
  const m=sequence(path,h,'rub',info);
  m.migrated=path.some(j=>j.shifted);
  m.mixed=path[1].n.kind!==first.n.kind;
  if(info.followFlow)for(const j of path)j.flow='rub';
  m.broadFlick=first.n.kind==='flick'&&path[1].n.kind==='flick';
  // Keep all non-chain heads on the spare hand. An AIR attached to
  // a different departing rail also stays clear of the scrubbing hand.
  for(const q of extras)if(q.t<=last.t){
    fixed(q,other(h));q.sweep=null;
    if(info.followFlow&&q.n.kind==='tap'){q.flow='sideBeat';q.beat='beat'}
  }
  for(const q of events)if(q.t<=last.t)lift(q,other(h));
}
// Contiguous FLICK ladders under a travelling AIR. Each monotone leg
// needs a single joined pad. The raised hand can recover during that leg
// and land at the start of the next one, not part way through a sweep.
function airLadders(rows,info,q){
 let prior=null,sky=null;
 for(let i=0;i<rows.length;i++){
   const row=rows[i],first=row.js[0];
   if(sky&&sky.n.endMs<=row.t)sky=null;
   for(const a of row.as)if(a.sustain&&(!sky||a.n.endMs>sky.n.endMs))sky=a;
   if(!sky||sky.n.kind!=='airslide'||sky.spring||row.js.length!==1||
      first.n.kind!=='flick'||first.fixed||Math.abs(first.x-8)<1.8||first.read<170)continue;
   const step=width(first.n);
   if(step<2||step>4)continue;
   const path=[],cut=Math.min(first.t+Math.min(341,first.read-10),sky.n.endMs);
   let beat=0,d=0;
   for(let p=i;p<rows.length&&path.length<6;p++){
     const r=rows[p];
     if(r.t>cut||r.js.length!==1||r.held.length||r.as.some(e=>e.sustain||e.spring||e.fixed))break;
     const j=r.js[0];
     if(j.fixed||j.stroke||j.sweep||j.rail||j.coast||j.n.kind!=='flick'||width(j.n)!==step)break;
     if(path.length){
       const dx=j.x-path.at(-1).x,dt=j.t-path.at(-1).t;
       if(Math.abs(dx)!==step||d&&Math.sign(dx)!==d||dt<51||dt>84||beat&&Math.abs(beat-dt)>3)break;
       d=Math.sign(dx);beat=dt;
     }
     path.push(j);
   }
   const last=path.at(-1);
   if(path.length<4||Math.abs(first.x-last.x)<7.6||d*(first.x-8)>-1.8||d*(last.x-8)<1.8)continue;
   const hasReturn=prior&&prior.sky===sky&&prior.d===d&&first.t-prior.t<106;
   const h=hasReturn&&info.flickRelay?other(prior.h):side(first.x);
   const m=sequence(path,h,'brush',q);
   const v=(last.x-first.x)/(last.t-first.t);
   m.leg={d,v,x:first.x-d*.96,sky};
   prior={h,d,t:last.t,sky};
   for(let b=0;b<path.length;b++){
     const j=path[b];j.role=j.entry.role='FLICK';
     for(const a of rows[i+b].as)if(!a.sustain)lift(a,other(h));
   }
   q.legs=(q.legs??0)+1;
   i+=path.length-1;
 }
}
// A repeated full-deck saw starts again on the far edge while the
// previous one finishes. Its two outside heads are simultaneous. Take
// two adjacent stripes per arm and let each arm recover over the other
// half of the cycle. Reserve the full turns and rubs identified earlier.
function stripePairs(rows,info){
  let block=-Infinity;
  const single=r=>r&&r.js.length===1&&r.js[0].n.kind==='flick'&&width(r.js[0].n)===4;
  const boundary=r=>r&&r.js.length===2&&r.js.every(b=>b.n.kind==='flick'&&width(b.n)===4&&Math.abs(b.x-8)===6);
  const free=r=>!r.held.length&&r.js.every(j=>j.stroke?.stripe||!j.fixed&&!j.rail&&!j.stroke&&!j.precision);
  for(let i=0;i<rows.length;i++){
    const r=rows[i],b=rows[i+1];
    if(r.as.some(v=>v.sustain))block=Math.max(block,...r.as.filter(v=>v.sustain).map(v=>v.n.endMs));
    if(r.t<block-.1||!b||r.t>=b.t||!free(r)||!free(b))continue;
    if(!single(r)&&!boundary(r)||!single(b)&&!boundary(b))continue;
    const dt=b.t-r.t;
    if(dt<46||dt>70||dt>r.js[0].read)continue;
    const p=rows[i-1],c=rows[i+2],d=rows[i+3],cut=r.t+r.js[0].read;
    const edge=boundary(r)||boundary(b)||boundary(p)&&r.t-p.t<72||
      c?.t<=cut&&boundary(c)&&c.t-b.t<72||d?.t<=cut&&boundary(d)&&single(c)&&d.t-b.t<143;
    if(!edge)continue;
    for(const j of r.js){
      const v=b.js.find(v=>side(v.x)===side(j.x)&&Math.abs(v.x-j.x)===4);
      if(!v||j.fixed||v.fixed)continue;
      const h=side(j.x),dir=Math.sign(v.x-j.x);
      if(![2,6,10,14].includes(j.x)||![2,6,10,14].includes(v.x))continue;
      const m=sequence([j,v],h,'brush',info);
      m.stripe=dir;
      info.stripes=(info.stripes??0)+1;
    }
  }
}
// A moving blade beside short stacked HOLDs starts on a TAP and slides
// towards the outside AIR. Starting an unrelated inward FLICK would
// retrigger the next pair of holds on the way back.
function edgeStroke(rows,i,q){
  const a=rows[i];
  if(!a||a.js.length<2||a.as.length)return;
  const m=a.js.filter(j=>j.n.kind==='tap'),bars=a.js.filter(j=>j.n.kind==='hold');
  if(m.length!==1||m.length+bars.length!==a.js.length||!bars.length)return;
  const tap=m[0];
  if(tap.fixed||tap.stroke||tap.rail||width(tap.n)>5||tap.read<125)return;
  const dom=side(bars[0].x-tap.x+8),h=other(dom),s=sign(h);
  if(bars.some(j=>j.fixed||j.stroke||(j.x-tap.x)*s>-2.95||j.n.endMs-a.t<56||
       width(j.n)<1.9)||a.held.some(j=>j.n.kind==='slide'))return;
  const path=[tap],cut=a.t+Math.min(201,tap.read);
  for(let b=i+1;b<rows.length&&path.length<=4;b++){
    const r=rows[b],j=r.js[0],z=path.at(-1);
    if(r.t>cut||r.js.length!==1||j.n.kind!=='flick'||j.fixed||j.rail||
       j.stroke||j.precision||r.t-z.t>59||r.t-z.t<24||s*(j.x-z.x)<1.11||
       s*(j.x-z.x)>4.5||width(j.n)<1.85)return;
    path.push(j);
    if(!r.as.length)continue;
    if(path.length<3||r.as.length!==1||r.as[0].sustain||r.as[0].fixed||
       !r.as[0].n.airDir?.startsWith('up')||s*(j.x-8)<5.65)return;
    const swing=sequence(path,h,'brush',q);swing.outbound=true;
    for(const v of bars)fixed(v,dom);
    lift(r.as[0],h);
    // Keep the striking arm clear for a natural follow-through.
    const turn=rows[b+1];
    if(turn&&turn.t<=cut&&turn.t-r.t<110&&turn.js.length&&
       !turn.as.length&&turn.js.every(v=>v.n.kind==='hold'&&!v.fixed&&
       Math.abs(v.x-tap.x)<.8&&Math.abs(v.x-bars[0].x)<6.15)){
      for(const v of turn.js)fixed(v,dom);
    }
    q.outbound=(q.outbound??0)+1;
    return;
  }
}
export function recognize(a,info) {
  const rows=[],map=new Map();
  function group(j){
    if(!map.has(j.t))map.set(j.t,{t:j.t,js:[],as:[]});
    return map.get(j.t);
  }
  for(const j of a.jobs)group(j).js.push(j);
  for(const j of a.airs)group(j).as.push(j);
  rows.push(...map.values());rows.sort((l,r)=>l.t-r.t);
  let held=[],rubLock=null;
  for(const [i,row] of rows.entries()){
    if(rubLock&&rubLock.end<row.t-.01)rubLock=null;
    const sustained=row.as.filter(a=>a.sustain);
    // On a full-width fast run a hand can stay off the deck through
    // multiple stacked AIR-HOLDs. Commit both roles together using the
    // first two visible FLICKs, never a later allocation or grade.
    if(sustained.length){
      const wall=v=>v?.js.length===1&&v.js[0].n.kind==='flick'&&width(v.js[0].n)>=12;
      const p=wall(row)?i:i+1,b=rows[p],c=rows[p+1],cut=row.t+Math.min(135,sustained[0].read);
      if(!rubLock&&b?.t<=cut&&c?.t<=cut&&c.t-b.t<=66&&wall(b)&&wall(c)&&
          !sustained.some(a=>a.spring||a.fixed)&&row.js.every(j=>isHead(j.n)&&width(j.n)>=11)){
        const airborne=side(sustained.reduce((x,q)=>x+q.x,0)/sustained.length-.01);
        rubLock={airborne,end:row.t};
      }
      if(rubLock){
        for(const v of row.as)lift(v,rubLock.airborne);
        rubLock.end=Math.max(rubLock.end,...sustained.map(a=>a.n.endMs));
      }
    }
    if(rubLock)row.rubbingHand=other(rubLock.airborne);
    row.held=held=held.filter(j=>j.n.endMs>row.t+1);
    held=held.concat(row.js.filter(j=>['slide','hold'].includes(j.n.kind)));
  }
  const q=info.phrases={red:0,return:0,rub:0,stair:0,bricks:0,precision:0};
  q.followFlow=info.followFlow;
  if(info.airLadders)airLadders(rows,info,q);
  if(q.followFlow){
    let priorRed;
    for(let i=0;i<rows.length;i++){
      const group=detectSweep(rows,i,q,priorRed,true);
      if(group)priorRed=group;
    }
  }
  planPhrases(rows,q,sequence);
  let prev;
  for(const [i,r] of rows.entries()){
    detectAnchor(rows,i,q,sequence);
    brush(rows,i,q);
    const p=detectSweep(rows,i,q,prev);if(p)prev=p;
    for(const j of r.js)if(!j.fixed)detectRub(rows,i,j,q);
  }
  finishScrubs(rows,q,sequence);
  stripePairs(rows,q);
  if(info.edgeBrush)for(let i=0;i<rows.length;i++)edgeStroke(rows,i,q);
  const prior={L:null,R:null};
  let airEnd=-1;
  for(let i=0;i<rows.length;i++){
    const r=rows[i],js=r.js;
    for(const v of r.as)if(v.sustain)airEnd=Math.max(airEnd,v.n.endMs);
    if(!js.length)continue;
    // Widely separated accents with opposite short AIR are two
    // independent arms. Do not move a moving blade to the hand that
    // is lifting off the accent (or invent two contacts on one arm).
    if(js.length===2&&!r.held.length&&airEnd<r.t&&js.every(j=>!j.fixed&&!j.sweep&&!j.rail)){
      const u=js.find(j=>j.n.kind==='tap'),v=js.find(j=>j.n.kind==='flick');
      if(u&&v&&Math.abs(u.x-v.x)>=6.5&&side(u.x)!==side(v.x)&&width(u.n)>=2&&width(v.n)>=2&&
        r.as.length===1&&reg(u.n,r.as[0].n)>=1.5){
        fixed(u,side(u.x));fixed(v,side(v.x));lift(r.as[0],u.h);
        v.groundSwipe=true;
      }
    }
    if(!r.held.length&&r.t>airEnd&&js.length<=3&&js.every(j=>isHead(j.n))){
      for(const j of js)if(j.n.kind==='flick'&&!j.sweep&&!j.rail&&width(j.n)>=3&&
        js.every(z=>j===z||reg(j.n,z.n)<=0&&Math.abs(z.x-j.x)>=5.5))
        j.freeSwipe=true;
    }
    const allTaps=js.every(j=>j.n.kind==='tap'&&!j.fixed);
    // Accented wide key between repeated local chords belongs to the
    // hand keeping time. Detect either side, including the mirrored phrase.
    if(allTaps&&js.length===1&&width(js[0].n)>=8&&!r.held.length){
      const j=js[0],q=rows[i+1],hand=['L','R'].find(h=>{
        const last=prior[h];
        if(!last||r.t-last.t>214||!last.dense||last.t===prior[other(h)]?.t)return false;
        return last.x>left(j.n)&&last.x<right(j.n)&&q?.t<=r.t+Math.min(219,j.read)&&
          q.js.filter(v=>side(v.x)===h&&v.n.kind==='tap'&&Math.abs(v.x-last.x)<=3.5).length>=2;
      });
      if(hand){fixed(j,hand);j.beat='palm';j.palmAt=prior[hand].x}
    }
    if(allTaps&&js.length>=2&&js.length<=6&&!r.held.length&&r.as.every(v=>!v.sustain)){
      const local=js.every(j=>sign(side(js[0].x))*(j.x-8)>.49);
      const l=js.filter(v=>v.x<8),b=js.filter(v=>v.x>=8);
      const clusters=[l,b].filter(x=>x.length);
      const good=clusters.every(c=>c.length<=3&&left(c.at(-1).n)-right(c[0].n)<=3.4);
      if(good&&(local||js.length>=4&&b.length>=1&&l.length>=1)){
        for(const g of clusters){
          if(g.length<2)continue;
          const h=side(g[0].x);
          for(const j of g){fixed(j,h);j.beat=g.length>2||left(g.at(-1).n)-right(g[0].n)>.45?'palm':'join'}
          for(const v of r.as)if(g.some(j=>Math.abs(j.x-v.x)<1.1))lift(v,h);
          q.bricks++;
        }
      }
    }
    if(js.length===2&&js.every(j=>!j.fixed&&j.n.kind==='flick')&&js[0].x<7.1&&js[1].x>8.9){
      // Precision is optional only for rapid alternating bilateral bands
      // with no simultaneous supporting rail. Judge still requires travel.
      const like=v=>v&&v.js.length===2&&v.js.every((u,k)=>u.n.kind==='flick'&&
        Math.abs(u.x-js[k].x)>=1.65&&reg(u.n,js[k].n)>.3);
      const p=rows[i-1],n=rows[i+1];
      if(!r.held.length&&(p&&r.t-p.t<=97&&like(p)||n&&n.t-r.t<=Math.min(js[0].read,97)&&like(n))){
        for(const j of js)j.precision=true;
        q.precision+=2;
      }
    }
    for(const h of ['L','R']){
      const c=js.filter(j=>side(j.x)===h);
      if(c.length)prior[h]={t:r.t,dense:c.length>=2&&c.every(j=>j.n.kind==='tap'),x:(c[0].x+c.at(-1).x)/2};
    }
  }
}
// Targets are defined on the 120 Hz grid. Direction and a hand lock are
// invariant across a stroke. Only the next *visible* node is interpolated.
export function pathX(j,k) {
 const m=j.stroke,n=j.n,next=j.follow,kk=next?Math.floor(next.t*.12+1e-6):j.k+3;
 // Follow through the last beat with the measured cadence. A stop on
 // the turn would leave exactly the same sensor cells depressed.
 const u=next?clamp((k-j.k)/Math.max(1,kk-j.k),0,1):
   m.mode==='rub'?clamp((k-j.k)/Math.max(3,j.interval*.12),0,.85):0;
 if(m.blade){
   const d=m.blade[j.step+1]??m.blade[j.step],offset=.265;
   const p=j.x-m.blade[j.step]*offset;
   if(!next)return clamp(p+d*offset*clamp((k-j.k)/2,0,1),.58,15.42);
   const f=clamp((k/.12-j.t+1.8)/(next.t-j.t),0,1);
   // Interpolate the shared boundary as well as the two heads. The
   // harmonic tangent keeps both speeds continuous when widths differ.
   const a=width(n),b=width(next.n),edge=d>0?right(n):left(n);
   const v=2*a*b/(a+b),g=f<.5?2*f:2*f-1;
   const mid=edge-d*offset,span=f<.5?a:b;
   const delta=f<.5?g*g*(g-1)*(v-a):g*(g-1)*(g-1)*(v-b);
   return clamp((f<.5?p:mid)+d*.5*(g*span+delta)+(f<.5?g*offset*(m.blade[j.step]-d):0),.58,15.42);
 }
 if(m.flow){
   const g=k/.12-m.origin;
   if(m.steps){
     const u=clamp((k-m.start)/m.steps,0,1);
     const tail=m.flow==='cascade'||m.coupled&&m.roll?Math.max(0,k-m.start-m.steps)*(m.roll||m.dir)*(m.coupled?.72:.43):0;
     return m.originX+(m.lastX-m.originX)*u+tail;
   }
   if(m.nodes){
     const x=m.nodes[j.step],y=m.nodes[j.step+1]??x;
     const p=next||!m.endAt?u:clamp((k-j.k)/Math.max(1,Math.floor(m.endAt*.12+1e-6)-j.k),0,1);
     const tail=!next&&m.roll?m.roll*(k-j.k)*(m.fastEnd?.75:m.coupled?.43:.61):0;
     return clamp(x+(y-x)*p+tail,.62,15.38);
   }
   if(m.flow==='accent'){
     const e=clamp((g+3.35)/m.duration,0,1);
     return m.originX+(m.lastX-m.originX)*e;
   }
   const e=clamp((g+3.85)/m.duration,0,1);
   let aim=m.originX+(m.lastX-m.originX)*e;
   if(!next&&j.n.kind==='flick')aim+=m.dir*.41*(k-j.k);
   if(k===j.k)aim=clamp(aim,left(n)+.13,right(n)-.13);
   return clamp(aim,.64,15.36);
 }
 if(m.mode==='rub'){
   const a=left(n),b=right(n);
   const ln=next?left(next.n):a,rn=next?right(next.n):b;
   const l=a+(ln-a)*u,r=b+(rn-b)*u;
   if(m.broadFlick){
     // Turn at an onset and carry the final flick past the last head.
     // Intermediate phases straddling a reversal can otherwise stall.
     const amp=Math.min(2.04,(r-l)*.5-.35),bias=r-l>=12?sign(m.h)*2.45:0;
     const phase=next?u:clamp((k-j.k)/Math.max(3,j.interval*.12),0,1);
     return clamp((l+r)*.5+bias+sign(m.h)*amp*Math.sin((j.step+phase)*Math.PI/2),l+.33,r-.33);
   }
   const centre=clamp((l+r)/2+(r-l>5&&m.mixed?sign(m.h)*Math.min(2.6,.24*(r-l-5)):0),l+.9,r-.9);
   // A wrist cycle spans several attacks. Continuous travel, including
   // through the reversal, generates real changes of contact cells.
   // Slowdown into the last accented tap calls for finishing the
   // return stroke, not braking in the middle of the final flick.
   const close=m.mixed&&j.step>1&&(next?next.interval>=76&&!next.follow:j.interval>=76);
   const shift=close?(n.kind==='flick'?u*1.24:next?0:1.24):0;
   const phase=(j.step+u+(m.mixed?.36:.08)+shift)*Math.PI/2;
   const amp=Math.min(m.mixed?1.67:1.42,(r-l)*.5-.34);
   return clamp(centre+sign(m.h)*amp*Math.asin(.84*Math.sin(phase))/Math.asin(.84),l+.2,r-.2);
 }
 if(m.mode==='brush'){
   if(m.leg){
     const {v,x}=m.leg;
     return clamp(x+v*(k/.12-m.origin+3.95),.56,15.44);
   }
   if(m.stripe){
     const a=j.x-.58*m.stripe;
     return clamp(a+m.stripe*(next?4*u:Math.min(1.82,(k-j.k)*.465)),.56,15.44);
   }
   const c=clamp(j.x,.85,15.15);
   if(next)return c+(clamp(next.x,.85,15.15)-c)*u;
   return clamp(c+sign(m.h)*Math.min(1,(k-j.k)*.38),.55,15.45);
 }
 if(m.linear&&next){
   // Interpolate in continuous time. Integer head boundaries can be 2 or
   // 3 frames apart even in an exactly isochronous sweep.
   const xf=m.originX+(k*1000/120-m.origin+3.6)*m.velocity;
   return clamp(xf,.67,15.33);
 }
 const x=m.mode==='red'&&j.step===0&&next?clamp(next.x-2*Math.sign(next.x-j.x),left(n)+.48,right(n)-.48):clamp(j.x,.67,15.33);
 return next?x+(clamp(next.x,.67,15.33)-x)*u:x;
}
