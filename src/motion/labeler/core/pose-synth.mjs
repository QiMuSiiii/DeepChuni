import {IR,ease,flightTime,sampleHand,onDeck,dt,HZ} from '../../air-physics/air-sensor-refined.mjs';
import {solveRigidDigitChain,U_ROOT,V_ROOT,STRIKE_ROW,REST_OFF,ABD_CAP} from '../../runtime/v2/digit-ik.mjs';
import {spanAt,mid} from '../../runtime/v2/group-planner.mjs';
import {limits} from '../../runtime/v2/motion-limits.mjs';
import {clamp,mix,wristCurve,cosine,pchip} from './interp.mjs';
import {sides,airborne,gestures,sustained,groundLong,flickStroke} from './schema.mjs';
import {palmHolds} from './palm-hold.mjs';
import {connectDeck} from './deck-strokes.mjs';
import {groundStacks,sameStack} from './ground-stacks.mjs';
import {placedSlide,slideX} from './slide-position.mjs';
import {airTailPlan,groundTailFlights,headDown,tailMotion} from './air-tails.mjs';
import {relayContacts} from './relays.mjs';
import {readSensors,spanMask,lanes,adjacent} from './arcade-sensors.mjs';
import {mineRadiusMs} from './arcade-spec.mjs';
import {airStrikePlan,shapeAirStrikes} from './air-strikes.mjs';

const floor=.30*IR.zScale;
export {floor as deckHeightCm};
const POSTURES={
  rest:{flat:.22,off:REST_OFF,upperV:STRIKE_ROW,lowerV:[.77,.68,.68,.68,.68],liftCm:0},
  press:{flat:.24,off:REST_OFF,upperV:[.77,.36,.36,.36,.36],lowerV:[.77,.68,.68,.68,.68],liftCm:0},
  // 并指: 4 main fingers tightly joined, slightly arched/cupped, shallow vertical lift.
  join:{flat:.38,off:[-1.24,-.54,-.18,.18,.54],upperV:[.74,.44,.39,.46,.64],lowerV:[.78,.66,.64,.67,.72],liftCm:.62},
  // 普通掌拍 (span <= 4): 4 main fingers naturally open (~1-2 cm gap), flatter than join, higher lift.
  palm:{flat:.75,off:[-1.78,-1.05,-.35,.35,1.05],upperV:[.66,.33,.25,.35,.56],lowerV:[.76,.58,.54,.60,.66],liftCm:1.45},
  // 张大巴掌拍 (span > 4): all 5 fingers including thumb splayed wide, maximally flat/straight.
  wide_palm:{flat:.98,off:[-2.38,-1.56,-.52,.52,1.56],upperV:[.56,.23,.16,.24,.42],lowerV:[.72,.54,.52,.56,.62],liftCm:1.70}
};
const SHAPE_RANK={press:1,join:2,palm:3,wide_palm:4};
const classifyShape=(s,spanWidth)=>s.primitive==='INDEP_PRESS'?'press':s.subPrimitive==='palm'?(spanWidth>4+1e-6?'wide_palm':'palm'):'join';
const pickShape=(a,b)=>!a?b:!b?a:(SHAPE_RANK[b]>=SHAPE_RANK[a]?b:a);
const rowDepth=(shape,row,i)=>{
  if(shape==='press')return row==='upper'?.36:row==='lower'?.68:STRIKE_ROW[i];
  const p=POSTURES[shape];
  return row==='lower'?p.lowerV[i]:p.upperV[i];
};
const IDLE_TIMEOUT_MS=450;
const TAIL_MS=2000;
const IDLE_TIMEOUT=Math.round(IDLE_TIMEOUT_MS/dt);
const IDLE_HOLD=Math.round(420/dt);
const RELAX_FRAMES=Math.round(200/dt);
const PREP_FRAMES=Math.round(150/dt);
const RELEASE_FRAMES=16;
const RESTRIKE_FRAMES=Math.ceil(100/dt);
const isDip=n=>n.subPrimitive==='air_dip'||['dip','air_dip'].includes(n.airAction?.motion);
// Per-call motion ownership. This never changes the verification/training mask.
const proposal=Symbol('hybrid preview');
const isEdited=n=>!!(n&&(n.verified||n.source==='human_edited'||n[proposal]||placedSlide(n)));
const flightFrames=peak=>{
  const {rise,fall}=flightTime(floor,peak,floor);
  // Rounding down can put the cruise portion above the IR speed limit.
  return {up:Math.max(1,Math.ceil(rise/dt)),down:Math.max(1,Math.ceil(fall/dt))};
};
const sign=h=>h==='L'?-1:1;
const frame=t=>Math.round(t/dt);
const laneStep=limits.x/(IR.pitch*HZ);
const flickChainMs=250;
const flickFrames=5;
const wideFlick=(s,width,digits)=>s.subPrimitive!=='sweep'&&
  (s.subPrimitive==='palm_flick'||s.subPrimitive==='palm'||width>=6||digits>=4);
// A DOWN delayed by a simultaneous strike also starts on the deck.
const isTakeoff=c=>c.items.some(item=>item.start===c.begin);
const airLike=n=>airborne(n)||n.primitive==='CLOTH_AIR';
function airWindow(n,segment=n,earliest=-Infinity,landing=false){
  let peak=n.airAction?.peakCm??IR.peak;
  let {up,down}=flightFrames(peak);
  const start=frame(segment.startMs??n.ms),end=frame(segment.endMs);
  const motion=n.subPrimitive==='air_dip'?'dip':n.airAction?.motion??'raise';
  const dip=motion==='dip'||motion==='air_dip',lower=headDown(n);
  // When a DOWN lands on a new strike, use the available unscored
  // tail for the arc. A short gap limits the height, never the order
  // of the landing and strike or the arm's vertical velocity.
  if(lower&&landing&&start-earliest<up+down){
    const room=Math.max(0,start-earliest);
    up=Math.round(room*IR.down/(IR.up+IR.down));down=room-up;
    peak=Math.min(peak,floor+Math.min(up*IR.up,down*IR.down)*.998/(1.25*HZ));
    up=Math.max(1,up);down=Math.max(1,down);
    return {n,peak,up,down,start,end,motion,dip,lower,begin:start-room,tail:start-down,land:start};
  }
  // A relay's incoming hand must already be airborne at the handoff.
  // Shift the whole DOWN arc when the parent still needs contact. Keep
  // both flight durations intact, even for a one-step HOLD or SLIDE.
  const begin=dip||lower?Math.max(earliest,start-down-up):start>frame(n.ms)?start-up:start;
  const tail=lower?begin+up:Math.max(end,start+up+2);
  return {n,peak,up,down,start,end,motion,dip,lower,begin,tail,land:tail+down};
}
// Coalesce identical active grips before planning any flight, transfer or
// wrist stroke. Never mutate the saved cuts or bridge a borrowed interval.
function motionSpans(n){
  if(!n.slideRelays.length)return n;
  const spans=[];
  const same=(a,b)=>a.hand===b.hand&&a.row===b.row&&a.subPrimitive===b.subPrimitive&&
    a.primitive===b.primitive&&a.fingers.join()===b.fingers.join();
  for(const part of n.slideRelays){
    const prev=spans.at(-1);
    if(prev&&!prev.ignoreMotion&&!part.ignoreMotion&&part.handoffMode==='overlap_relay'&&
       prev.endMs===part.startMs&&same(prev,part))
      spans[spans.length-1]={...prev,endMs:part.endMs};
    else spans.push(part);
  }
  if(spans.length===1&&!spans[0].ignoreMotion&&same(n,spans[0]))return {...n,slideRelays:[]};
  return spans.length===n.slideRelays.length?n:{...n,slideRelays:spans};
}
function clusterAir(notes,h,contacts,earliest,restrikes){
  const items=[];
  for(const n of notes){
    if(!airLike(n)||isDip(n))continue;
    const parts=n.slideRelays.length?n.slideRelays:[n];
    for(const part of parts)if(!part.ignoreMotion&&sides(part.hand).includes(h))
      items.push(airWindow(n,part,earliest.get(n.parentId),restrikes.has(n.ms)));
  }
  items.sort((a,b)=>a.begin-b.begin||a.start-b.start);
  // A terminal DOWN timestamps the landing, not the start of the fall.
  // Trim before clustering so a following flight can start on the deck.
  const landings=new Set(items.filter(i=>i.lower).map(i=>i.start));
  for(const item of items){
    if(item.end<=item.start)continue;
    if(item.end!==frame(item.n.endMs)&&item.n.slideRelays.some(s=>s.ignoreMotion&&frame(s.startMs)===item.end))continue;
    if(item.n.kind==='airhold'){
      if(item.end!==frame(item.n.endMs))continue;
      const {hands,ground}=airTailPlan(item.n,notes);
      if(!hands.includes(h))continue;
      for(const o of ground)if(sides(o.hand).includes(h))contacts.set(o,item.end);
    }else if(!landings.has(item.end))continue;
    item.landing=true;
    item.land=item.end;
    item.tail=item.land-item.down;
  }
  const clusters=[];
  for(const item of items){
    const last=clusters.at(-1);
    if(last&&item.begin<last.land){
      last.items.push(item);
      last.begin=Math.min(last.begin,item.begin);
      last.land=Math.max(last.land,item.land);
      last.peak=Math.max(last.peak,item.peak);
      last.up=Math.max(last.up,item.up);
      last.down=Math.max(last.down,item.down);
      last.tail=last.land-last.down;
    }else clusters.push({items:[item],begin:item.begin,tail:item.tail,land:item.land,peak:item.peak,up:item.up,down:item.down});
  }
  return clusters;
}
// Continuous FLICK sweeps travel through successive key centres. Only turn
// at a reversal in the chart. Non-overlapping strips need a new entry, so
// keep the follow-through inside the last strip before lifting.
const sweepFlick=hit=>hit.n.kind==='flick'&&hit.s.subPrimitive==='sweep';
// Centre-to-centre motion can be too fast even when the strips are
// adjacent. Use the entry edge and the last key's interior, reserving
// two samples for acceleration and braking on the way across.
function runningSweep(chain,points){
  const first=points[0],last=points.at(-1),dir=Math.sign(last.x-first.x);
  const start=chain[0].start,frames=chain.at(-1).start+flickFrames-start;
  const edge=chain[0].n;
  const entry=dir>0?edge.l+.7:edge.r+1-.7,b=last.x-dir*.5;
  const reach=laneStep*.99*(frames-2);
  const a=b-dir*Math.min(reach,Math.abs(b-entry));
  // Leave enough of the first strip for a second cell transition.
  if(dir*(a-first.x)>.25)return null;
  const pos=k=>travel(a,b,frames,k-start);
  for(let i=0;i<chain.length;i++){
    const {n,s,start}=chain[i];
    // Mixed widths have different usable exits. Keep their local
    // strokes rather than applying the uniform four-lane spacing.
    if(n.r-n.l!==3||s.fingers.length>2)return null;
    if(i&&(dir>0?chain[i-1].n.r+1!==n.l:chain[i-1].n.l!==n.r+1))return null;
    // Each key must be crossed during its own part of the stroke.
    const u=pos(start),v=pos(start+flickFrames);
    if(Math.min(u,v)>=n.r+1||Math.max(u,v)<n.l)return null;
  }
  return {path:ms=>pos(frame(ms)),strips:chain};
}
// A stair of touching, variable-width strips can be faster than one
// separate wrist stroke per head. Use a single bounded traverse only
// if it can cross two cells of every strip in that strip's own window.
function rapidTraverse(chain){
  if(chain.length<3)return;
  const first=chain[0],last=chain.at(-1),dir=Math.sign(mid(last.n)-mid(first.n));
  const frames=last.start-first.start+flickFrames;
  const b=mid(last.n),a=b-dir*Math.min(Math.abs(b-mid(first.n)),laneStep*.99*(frames-2));
  const path=ms=>travel(a,b,frames,clamp(frame(ms)-first.start,0,frames));
  for(const {n,start} of chain){
    const x=path(start*dt),y=path((start+flickFrames)*dt);
    if(Math.min(n.r,Math.floor(Math.max(x,y)))<=Math.max(n.l,Math.floor(Math.min(x,y))))return;
  }
  return {path,strips:chain,traverse:true};
}
function sweepCurve(chain,h){
  const first=chain[0],points=[];
  if(chain.length<2||!sweepFlick(first))return null;
  for(const {n,s,chord,start} of chain){
    if(chord.length!==1||s.hand!==h||s.fingers.join()!==first.s.fingers.join()||
       s.row!==first.s.row||n.l<0||n.r>15||n.contactX!=null||start!==frame(n.ms))return null;
    const x=(n.l+n.r+1)/2,prev=points.at(-1);
    if(prev&&x===prev.x)return null;
    points.push({ms:n.ms,x});
  }
  if(points.some((p,i)=>i&&Math.abs(p.x-points[i-1].x)>laneStep*.95*(p.ms-points[i-1].ms)/dt))
    return runningSweep(chain,points);
  const last=points.at(-1),dir=Math.sign(last.x-points.at(-2).x);
  const width=chain.at(-1).n.r-chain.at(-1).n.l+1;
  const reach=Math.min(2,Math.max(.8,width/2-.3));
  points.push({ms:last.ms+flickFrames*dt,x:clamp(last.x+dir*reach,.25,15.75)});
  return {path:pchip(points)};
}
// A FLICK over an inward bend uses the motion of the SLIDE itself.
// A sustained grip must recover control after the swipe, even when the
// following FLICK would normally belong to the same chain.
function ribbonFor(hit,sustains,active,h){
  const {n,s,start}=hit;
  if(n.kind!=='flick'||hit.chord.length!==1||s.hand!==h||n.contactX!=null||
     !['palm_flick','flick'].includes(s.subPrimitive))return;
  const dir=sign(h),center=mid(n);
  for(const a of sustains){
    if(a.start>start)break;
    if(a.n.kind!=='slide'||a.end<=start+flickFrames||a.s.hand!==h||a.s.row!==s.row||
       !['press','palm','join'].includes(a.s.subPrimitive)||
       a.n.holdBodyPosture||a.n.contactX!=null||placedSlide(a.n))continue;
    const p=active[a.n.eventIndex],before=midSpan(spanAt(p,n.ms));
    const after=midSpan(spanAt(p,n.ms+flickFrames*dt));
    if(dir*(before-center)>0&&dir*(after-center)<0&&dir*(before-after)>1)return a.n;
  }
}
function planFlicks(h,notes,contacts,clusters,restrikes,mines,active){
  const found=[],otherGround=new Set(),sustains=[];
  for(const n of notes){
    if(!n.slideRelays[0]?.ignoreMotion&&n.kind!=='flick'&&!airLike(n)&&sides(n.hand).includes(h))otherGround.add(n.ms);
    if(groundLong(n))for(const segment of n.slideRelays.length?n.slideRelays:[n])
      if(!segment.ignoreMotion&&sides(segment.hand).includes(h))sustains.push({
        n,s:segment,start:frame(segment.startMs??n.ms),end:frame(segment.endMs)+Number(n.kind==='slide')
      });
    if(n.slideRelays.length){
      n.slideRelays.forEach((s,j)=>{
        if(s.ignoreMotion||!flickStroke(s)||!sides(s.hand).includes(h))return;
        found.push({n,s,start:(!j?contacts.get(n):null)??frame(s.startMs),center:n.contactX??null});
      });
    }else if(flickStroke(n)&&sides(n.hand).includes(h)){
      found.push({n,s:n,start:contacts.get(n)??frame(n.ms),center:n.contactX??null});
    }
  }
  found.sort((a,b)=>a.start-b.start||a.n.eventIndex-b.n.eventIndex);
  // A hand still following a ribbon has less lateral freedom. An ordinary
  // HOLD can flow into a stroke on its final sample, unlike a moving tail.
  sustains.sort((a,b)=>a.start-b.start);
  let nextSustain=0,occupiedUntil=-Infinity;
  // One reversal per stroke, not one per labelled pad. In particular a
  // TAP labelled Flick and its simultaneous FLICK share a direction.
  const strokes=[];
  for(const hit of found){
    while(nextSustain<sustains.length&&sustains[nextSustain].start<=hit.start)
      occupiedUntil=Math.max(occupiedUntil,sustains[nextSustain++].end);
    if(hit.start<occupiedUntil)otherGround.add(hit.n.ms);
    const prev=strokes.at(-1);
    if(prev&&prev.start===hit.start&&prev.n.ms===hit.n.ms)prev.chord.push(hit.s);
    else strokes.push({...hit,chord:[hit.s]});
  }
  for(let i=0;i<strokes.length;i++){
    const hit=strokes[i];
    if([strokes[i-1],strokes[i+1]].some(b=>b&&b.n.kind==='flick'&&
       Math.abs(hit.start-b.start)<=frame(flickChainMs)&&Math.abs(hit.start-b.start)>2*flickFrames))
      hit.ribbon=ribbonFor(hit,sustains,active,h);
  }
  const plans=new Map();
  // A takeoff breaks continuous slider contact even when the next
  // FLICK is close enough to belong to an alternating ground chain.
  const flights=new Set(clusters.filter(isTakeoff).map(c=>c.begin));
  // Do not join dissimilar short runs blindly. An unplayable traverse,
  // a mine or any competing stroke keeps the normal per-note planner.
  const traversals=new Map();
  for(let i=0;i<strokes.length;){
    const a=strokes[i],digits=a.s.fingers.join();
    const eligible=c=>c.chord.length===1&&c.n.kind==='flick'&&c.s.hand===h&&
      c.s.row===a.s.row&&['sweep','flick'].includes(c.s.subPrimitive)&&
      c.s.fingers.join()===digits&&c.n.contactX==null&&c.start===frame(c.n.ms)&&
      c.n.l>=0&&c.n.r<16&&c.n.r>c.n.l&&!otherGround.has(c.n.ms);
    if(!eligible(a)||a.s.fingers.length>2){i++;continue;}
    let j=i+1,dir=0,fast=false;
    for(;j<strokes.length;j++){
      const prev=strokes[j-1],c=strokes[j],gap=c.start-prev.start;
      const d=prev.n.r+1===c.n.l?1:c.n.r+1===prev.n.l?-1:0;
      if(!eligible(c)||!d||(dir&&d!==dir)||gap<3||gap>5||flights.has(prev.start)||restrikes.has(c.n.ms))break;
      dir=d;fast||=gap===3;
    }
    const last=strokes[j-1],stop=last.start+flickFrames;
    if(fast&&j-i>=3&&last.n.ms-a.n.ms>=dt*6&&
       (!i||strokes[i-1].start+flickFrames<a.start)&&(!strokes[j]||strokes[j].start>stop)&&
       !clusters.some(c=>c.begin<=stop&&c.land>a.start&&!(c.begin===last.start&&isTakeoff(c)))&&
       ![...otherGround].some(t=>frame(t)>=a.start&&frame(t)<=stop)&&
       !mines.some(m=>m.ms>=a.start*dt-mineRadiusMs-1e-7&&m.ms<=stop*dt+mineRadiusMs+1e-7&&
         m.l<=Math.max(a.n.r,last.n.r)&&m.r>=Math.min(a.n.l,last.n.l))){
      const curve=rapidTraverse(strokes.slice(i,j));
      if(curve)traversals.set(i,curve);
    }
    i=j;
  }
  function connected(a,b){
    const gap=b.start-a.start;
    if((a.ribbon||b.ribbon)&&gap>2*flickFrames)return false;
    if(!sweepFlick(a)&&!sweepFlick(b)){
      if(a.s.primitive==='LOCKED_RUB'||b.s.primitive==='LOCKED_RUB')
        for(const t of otherGround)if(t>a.n.ms&&t<b.n.ms)return false;
      return gap<=frame(flickChainMs);
    }
    if(!sweepFlick(a)||!sweepFlick(b)||gap>frame(150))return false;
    // A near-four-frame interval can round to three at a sample boundary.
    if(gap<4&&(frame(b.n.ms-a.n.ms)<4||a.n.r-a.n.l!==3||b.n.r-b.n.l!==3||Math.abs(a.n.l-b.n.l)!==4))return false;
    if(a.s.hand!==b.s.hand||a.s.row!==b.s.row||a.s.fingers.join()!==b.s.fingers.join())return false;
    // Editing groups do not interrupt a physically continuous sweep.
    for(const t of otherGround)if(t>=a.n.ms&&t<=b.n.ms)return false;
    if(clusters.some(c=>c.begin<b.start&&c.land>a.start))return false;
    return !mines.some(m=>m.ms>=a.n.ms&&m.ms<=b.n.ms&&
      m.r>=Math.min(a.n.l,b.n.l)&&m.l<=Math.max(a.n.r,b.n.r));
  }
  for(let i=0;i<strokes.length;){
    const traverse=traversals.get(i);
    let j=i+(traverse?.strips.length??1);
    // A tail re-strike also breaks contact *before* the new swipe.
    // Otherwise the preceding flick stays planted across the transfer.
    while(!traverse&&j<strokes.length&&!traversals.has(j)&&!flights.has(strokes[j-1].start)&&!restrikes.has(strokes[j].n.ms)&&
      (strokes[j].n.kind==='flick')===(strokes[j-1].n.kind==='flick')&&
      connected(strokes[j-1],strokes[j]))j++;
    const chain=strokes.slice(i,j),chained=chain.length>1;
    // A broad, repeated rub uses the labelled fingers as the
    // leading pads. Let the neighbouring fingers ride on the deck too,
    // only when the entire run leaves room for both spreads to reverse.
    const first=chain[0],last=chain.at(-1),both=first.s.hand==='BOTH';
    const clear=pad=>!airLike(pad)&&pad.kind!=='flick'&&pad.ms<=last.n.ms+125&&
      (pad.endMs??pad.ms)>=first.n.ms-85&&pad.l<=first.n.r&&pad.r>=first.n.l;
    const fan=chained&&chain.every(({n,s,chord})=>n.kind==='flick'&&chord.length===1&&
      s.hand===first.s.hand&&s.subPrimitive==='rub_protect'&&n.contactX==null&&
      n.l===first.n.l&&n.r===first.n.r&&n.l>=0&&n.r<16&&n.r-n.l+1>=(both?14:7)&&!otherGround.has(n.ms)&&
      s.fingers.some(f=>f[0]===h)&&!s.fingers.includes(h+'1'))&&
      !notes.some(clear)&&!mines.some(clear);
    const pivot=fan?null:rubPivot(chain,h);
    const sweep=traverse??(pivot?null:sweepCurve(chain,h));
    // A visually extra-wide key can hang off the left or right bezel.
    // Work inside its playable portion, rather than pinning every contact
    // to the outermost cell when the nominal centre is outside the deck.
    const edge=chained&&(first.n.l<0||first.n.r>15)&&chain.every(({n,s,chord})=>
      n.kind==='flick'&&chord.length===1&&n.l===first.n.l&&n.r===first.n.r&&
      s.hand===h&&s.fingers.length===2&&n.contactX==null&&!otherGround.has(n.ms));
    // Keep a common turning radius through the run. Shortening the time
    // between reversals increases acceleration with the inverse square.
    const period=fan?chain.reduce((min,c,i)=>i?Math.min(min,c.start-chain[i-1].start):min,7):0;
    const radius=fan?1.1*(period/6)**2:0;
    let prevDir=sign(h);
    for(let c=0;c<chain.length;c++){
      const cur=chain[c],next=chain[c+1],gap=next?Math.max(1,next.start-cur.start):flickFrames;
      const frames=Math.min(flickFrames,gap);
      const single=!chained&&cur.chord.length===1&&cur.n.kind==='flick'&&!otherGround.has(cur.n.ms);
      const x=cur.center??(cur.n.l+cur.n.r+1)/2;
      // With no attached flight, flick inwards at the bezel rather than
      // running out of deck after a fraction of the intended wrist throw.
      const inward=single&&cur.s.hand===h&&!flights.has(cur.start)&&
        (h==='L'?x:16-x)<2.6;
      const dir=c===0?(inward?-sign(h):sign(h)):-prevDir;
      // A chained flick reverses across ~2 amplitudes, so cap travel by limits.x.
      const travel=c===0?1:2;
      // Leave space for the spread index fingers to pass one another.
      const half=Math.min(fan?3.5:3.4,(cur.n.r-cur.n.l+1)/4);
      const maxAmp=fan?radius:2;
      const amp=chained?Math.min(maxAmp,Math.max(.35,laneStep*frames*.88/travel)):single?2.6:2;
      const stop=next?Math.max(cur.start,next.start-1):cur.start+frames;
      const plan={dir,amp,half,frames,stop,chain:chained,fan,index:c,prev:c?plans.get(chain[c-1].s):null,cur};
      if(cur.ribbon&&!chained)plan.ribbon=cur.ribbon;
      if(sweep)plan.sweep=sweep;
      else if(edge){
        const l=Math.max(0,cur.n.l),r=Math.min(16,cur.n.r+1);
        if(r-l>=3)plan.edge={center:(l+r)/2,radius:Math.min((r-l)/2-.45,1.6)};
      }else if(pivot){
        plan.rock={x:pivot.x-dir*pivot.travel/2,travel:pivot.travel,next:next?.start};
      }
      // Alternating across different keys also travels between their
      // centres. Use spare time after the preceding swipe to wind up.
      const prev=plan.prev;
      if(prev&&!plan.rock&&!plan.sweep&&cur.center==null&&prev.cur.center==null){
        const end=p=>(p.cur.n.l+p.cur.n.r+1)/2+p.dir*p.amp;
        const need=Math.ceil(Math.abs(end(plan)-end(prev))/(laneStep*.92));
        plan.lead=clamp(need-frames,0,Math.max(0,cur.start-prev.cur.start-prev.frames-1));
      }
      for(const part of cur.chord)plans.set(part,plan);
      prevDir=dir;
    }
    i=j;
  }
  return plans;
}
// Rapid overlapping FLICKs can be rubbed with the same joined fingers.
// Rock inside the shared strip. Wide keys need more room to reverse.
// Following each wide key's centre plus a full two-lane throw instead
// produces extra edges in the following key's early window.
function rubPivot(chain,h){
  if(chain.length<2)return null;
  const digits=chain[0].s.fingers.join();
  let l=0,r=16,gap=flickFrames,wide=false;
  for(const [i,{n,s,chord,start}] of chain.entries()){
    if(n.kind!=='flick'||chord.length!==1||n.contactX!=null||s.hand!==h||
       s.fingers.length!==2||s.fingers.join()!==digits||s.row!==chain[0].s.row||
       s.subPrimitive==='palm_flick'||s.subPrimitive==='palm'||
       (i&&(start-chain[i-1].start>11||start-chain[i-1].start<4)))return null;
    if(i)gap=Math.min(gap,start-chain[i-1].start);
    if(n.r-n.l+1>=8)wide=true;
    l=Math.max(l,n.l);r=Math.min(r,n.r+1);
  }
  if(r-l<3)return null;
  const travel=Math.min(wide?2.5:1.35,r-l-1,laneStep*gap*.6);
  return {x:wide?(l+r)/2:Math.floor((l+r)/2)+.5,travel};
}
function follow(prev,raw,snap=.12,gain=.42){
  if(!Number.isFinite(prev))return raw;
  return Math.abs(raw-prev)<=snap?raw:mix(prev,raw,gain);
}
function approach(prev,raw,maxStep=laneStep*.9){
  if(!Number.isFinite(prev))return raw;
  const delta=raw-prev;
  return Math.abs(delta)<=maxStep?raw:prev+Math.sign(delta)*maxStep;
}
// Adjacent ribbons that start together may share a joined pair. Keep
// one pad on each side of the seam when one ribbon is edited. The second
// ribbon may end earlier, at which point both pads can follow the survivor.
function pairedRibbons(list,k,active,dir,tips,shapes){
  if(list.length!==2||!list.some(c=>isEdited(c.n)))return;
  const [a,b]=list;
  if(a.start!==b.start||a.n.ms!==b.n.ms||a.s.hand!==b.s.hand||
     a.s.hand==='BOTH'||a.ids.length!==2||b.ids.length!==2||a.ids.some((id,i)=>id!==b.ids[i])||
     list.some(c=>c.n.kind!=='slide'||c.s.subPrimitive!=='join'||c.n.contactX!=null||
       c.n.holdBodyPosture||c.n.slideRelays.length))return;
  const pair=list.map(c=>({c,span:spanAt(active[c.n.eventIndex],k*dt)})).sort((x,y)=>x.span[0]-y.span[0]);
  if(Math.abs(pair[0].span[1]-pair[1].span[0])>.001)return;
  let lo=0,hi=16,total=0;
  for(const [j,p] of pair.entries()){
    const [l,r]=p.span;
    p.i=a.ids[dir>0?j:1-j];
    p.x=placedSlide(p.c.n)?slideX(p.c.n,l,r):(j?l+.18:r-.18);
    const center=p.x-dir*U_ROOT[p.i];
    total+=center;
    lo=Math.max(lo,center-ABD_CAP[p.i]+.03);
    hi=Math.min(hi,center+ABD_CAP[p.i]-.03);
  }
  if(lo>hi)return;
  for(const {c,i,x} of pair){
    const tip=tips[i];
    tip.note[k]=c.n;tip.x[k]=x;tip.v[k]=rowDepth('join',c.s.row,i);
  }
  shapes[k]='join';
  return clamp(total/2,lo,hi);
}
// If a single wrist offset cannot serve the whole ribbon, approach the
// next tap before the strike and release the reach gradually afterwards.
// The local reach intervals and the final travel limits stay authoritative.
function anticipateGrip(frames,rest){
  const rate=5/HZ; // five lanes/s of adjustment relative to the moving strip
  for(const p of frames)p.dx=clamp(rest,p.lo,p.hi);
  for(const d of [1,-1]){
    let last;
    for(let i=d===1?0:frames.length-1;i>=0&&i<frames.length;i+=d){
      const p=frames[i];
      if(last){
        const step=Math.abs(p.k-last.k)*rate;
        p.dx=clamp(clamp(p.dx,last.dx-step,last.dx+step),p.lo,p.hi);
      }
      last=p;
    }
  }
}
function planHeldChords(claims,active,dir,tips,shapes){
  const plans=new Map(),wrist=[];
  // A single-pad join on a held segment is an explicit grip. A thumb
  // anchoring a ribbon must stay there while an outer finger strikes.
  // Never reinterpret the pair as a palm at their average position.
  const independent=c=>c.s.primitive==='INDEP_PRESS'||
    (groundLong(c.n)&&c.s.subPrimitive==='join'&&c.ids.length===1);
  const span=(c,k)=>c.n.kind==='slide'&&c.n.endMs-c.n.ms<dt&&k===c.start?
    [c.n.l,c.n.r+1]:spanAt(active[c.n.eventIndex],k*dt);
  for(let k=0;k<claims.length;k++){
    const list=claims[k];
    if(list.length<2||list.some(c=>c.n.holdBodyPosture))continue;
    const paired=pairedRibbons(list,k,active,dir,tips,shapes);
    if(paired!=null){wrist[k]=paired;continue}
    const grip=list.find(c=>groundLong(c.n)&&c.s.subPrimitive==='join')??
      list.find(c=>groundLong(c.n)&&independent(c));
    if(!grip)continue;
    // A joined, isolated flick can travel with the moving ribbon. Keep the
    // chain planner's direction for repeated swipes or an incoming chord.
    const hit=list.length===2&&list.find(c=>c.flick&&c.start===k);
    if(hit&&hit.plan&&!hit.plan.chain&&hit.n.kind==='flick'&&hit.s.subPrimitive==='flick'&&hit.n.contactX==null&&
       grip.n.kind==='slide'&&grip.start<k&&grip.stop>hit.stop&&
       !placedSlide(grip.n)&&grip.n.contactX==null&&grip.s.hand===hit.s.hand&&
       grip.s.hand!=='BOTH'&&grip.s.subPrimitive==='join'&&
       claims.slice(k,hit.stop+1).every(row=>row.length===2&&row.includes(grip)&&row.includes(hit))){
      const [l,r]=span(grip,k),[a,b]=span(hit,k);
      const next=midSpan(span(grip,hit.stop+1));
      if(Math.max(l,a)<Math.min(r,b)&&dir*(next-(a+b)/2)<0&&dir*(next-(l+r)/2)<-1){
        hit.plan.dir=-dir;
        // Let the intended fingers take over before the swipe when the
        // inner taps have finished. Leave their original contacts intact.
        const plan=plans.get(grip);
        if(plan&&hit.ids.length===grip.ids.length&&hit.ids.every((id,i)=>id===grip.ids[i]))
          plan.release??=Math.max(plan.lastBusy+1,k-flickFrames);
      }
    }
    // A TAP stacked on the next long head can use the very same press.
    // Keep both judgment rows, but reserve the pad only once for the head.
    // During a same-hand transfer, the outgoing pad still owns the hold
    // while the incoming finger strikes its own tap. Only suppress the
    // duplicate reservation on the overlap frames occupied by that tap.
    const incomingTap=c=>c.n===grip.n&&c.start>grip.start&&c.s.handoffMode==='overlap_relay'&&
      c.s.hand===grip.s.hand&&grip.s.hand!=='BOTH'&&c.ids.length===1&&
      !grip.ids.includes(c.ids[0])&&list.some(t=>t.n.kind==='tap'&&independent(t)&&
        t.s.hand===c.s.hand&&t.ids.length===1&&t.ids[0]===c.ids[0]);
    const others=list.filter(c=>c!==grip&&!incomingTap(c)&&!(c.n.kind==='tap'&&list.some(b=>
      (b!==grip||list.length>2)&&groundLong(b.n)&&sameStack(c.n,b.n)&&b.s.hand===c.s.hand&&
      b.start===c.start&&b.s.row===c.s.row&&b.n.contactX===c.n.contactX&&
      b.ids.length===c.ids.length&&b.ids.every((id,i)=>id===c.ids[i]))));
    if(!others.length||!others.every(independent))continue;
    const busy=others.flatMap(c=>c.ids);
    if(new Set(busy).size!==busy.length)continue;
    const join=!independent(grip);
    if(join){
      const center=midSpan(span(grip,k));
      if(busy.some(i=>i>1)||others.some(c=>dir*(center-midSpan(span(c,k)))<=0))continue;
    }else if(busy.some(i=>grip.ids.includes(i)))continue;
    const plan=plans.get(grip)??{ids:grip.ids,other:new Map()};
    // A later independent press still needs those pads reserved.
    plan.lastBusy=k;
    delete plan.release;
    if(join&&(!placedSlide(grip.n)||busy.some(i=>grip.ids.includes(i))))
      plan.ids=busy.includes(1)||plan.ids.includes(4)?[3,4]:[2,3];
    plan.other.set(k,others);
    plans.set(grip,plan);
  }
  for(const [grip,{ids,other,release}] of plans){
    // Intersect wrist intervals in coordinates relative to the moving
    // ribbon. Use key width before stretching a finger past its root cap.
    const avg=xs=>xs.reduce((a,b)=>a+b,0)/xs.length;
    const rest=-dir*avg(ids.map(i=>U_ROOT[i]));
    let low=-Infinity,high=Infinity;
    const frames=[];
    for(let k=Math.max(0,grip.start);k<=grip.stop&&k<(release??Infinity);k++){
      const list=claims[k];
      if(list.length!==1&&!other.has(k))continue;
      const ribbon=span(grip,k);
      const origin=placedSlide(grip.n)?slideX(grip.n,...ribbon,.18*(ids.length-1)):midSpan(ribbon),pads=[];
      let lo=-origin,hi=16-origin;
      for(const c of [grip,...(other.get(k)??[])]){
        const [l,r]=span(c,k),digits=c===grip?ids:c.ids;
        const spacing=Math.min(.36,(r-l)/digits.length);
        const center=placedSlide(c.n)?slideX(c.n,l,r,spacing*(digits.length-1)/2):
          midSpan([l,r])+(c.n.contactX==null?0:c.n.contactX-mid(active[c.n.eventIndex]));
        digits.forEach((i,j)=>{
          const x=center+dir*(j-(digits.length-1)/2)*spacing;
          const root=origin+dir*U_ROOT[i],reach=ABD_CAP[i]-.03;
          const fixed=c.n.contactX!=null||placedSlide(c.n);
          lo=Math.max(lo,(fixed?x:l+.12)-root-reach);
          hi=Math.min(hi,(fixed?x:r-.12)-root+reach);
          pads.push({c,i,j,x,reach});
        });
      }
      if(lo>hi)continue; // leave impossible assignments to normal conflict diagnostics
      low=Math.max(low,lo);high=Math.min(high,hi);
      frames.push({k,origin,lo,hi,pads});
    }
    if(low>high)anticipateGrip(frames,rest);
    for(const {k,origin,dx,pads} of frames){
      const x=wrist[k]=origin+(low<=high?clamp(rest,low,high):dx);
      for(const tip of tips)tip.note[k]=null;
      shapes[k]=independent(grip)?'press':'join';
      for(const pad of pads){
        const {c,i,j,reach}=pad,tip=tips[i],root=x+dir*U_ROOT[i];
        const row=c.s.row==='both'?(j%2?'lower':'upper'):c.s.row;
        tip.note[k]=c.n;tip.x[k]=clamp(pad.x,root-reach,root+reach);
        tip.v[k]=rowDepth(independent(c)?'press':'join',row,i);
      }
    }
  }
  return wrist;
}
// Stay in the common reach interval until a key forces travel. Start at
// the nearest edge in that case, then project each step onto the next key.
function pressPath(phrase){
  let {lo,hi}=phrase[0];
  for(const p of phrase){
    if(p.lo>hi){lo=hi;break}
    if(p.hi<lo){hi=lo;break}
    lo=Math.max(lo,p.lo);hi=Math.min(hi,p.hi);
  }
  let x=(lo+hi)/2;
  for(const p of phrase)p.x=x=clamp(x,p.lo,p.hi);
  // Anticipate distant keys, then smooth forward. Moving toward the
  // line between neighbours cannot increase total wrist travel.
  function smooth(i){
    const a=phrase[i-1],p=phrase[i],b=phrase[i+1];
    p.x=clamp(mix(a.x,b.x,(p.start-a.start)/(b.start-a.start)),p.lo,p.hi);
  }
  for(let i=phrase.length-2;i>0;i--)smooth(i);
  for(let i=1;i<phrase.length-1;i++)smooth(i);
}
function planPressPhrases(h,{claims,x,air,tips,sharedTaps,suppressed,mask,markRange}){
  const dir=sign(h),starts=new Set(),ends=new Set();
  let phrase=[];
  function finish(){
    if(phrase.length<2){phrase.length=0;return}
    const first=phrase[0],last=phrase.at(-1);
    pressPath(phrase);
    starts.add(first.start);
    ends.add(last.stop);
    for(const p of phrase)for(let k=p.start;k<=p.stop;k++){
      x[k]=p.x;
      for(const i of p.ids){
        const root=p.x+dir*U_ROOT[i];
        tips[i].x[k]=clamp(p.center,root-ABD_CAP[i],root+ABD_CAP[i]);
      }
    }
    // An unedited tap inside an edited phrase belongs to the same motion.
    // Bridge to adjacent owned strokes, without taking over a raw stroke.
    if(markRange&&phrase.some(p=>isEdited(p.n))){
      let a=first.start-1,b=last.stop+1;
      while(a>=0&&!Number.isFinite(x[a]))a--;
      while(b<x.length&&!Number.isFinite(x[b]))b++;
      markRange(h,first.start,last.stop,first.start-a,b-last.stop);
      if(mask[a]===1)mask.fill(1,a,first.start);
      if(mask[b]===1)mask.fill(1,last.stop,b);
    }
    phrase=[];
  }
  for(let k=0;k<x.length;k++){
    if(!Number.isFinite(x[k]))continue;
    const list=claims[k],c=list[0];
    // Require exclusive ownership throughout the touch. Holds, stacks,
    // shared keys, sweeps and AIR transitions keep their own plans.
    if(list.length!==1||c.start!==k||c.n.kind!=='tap'||c.s.primitive!=='INDEP_PRESS'||
       c.n.hand==='BOTH'||sharedTaps.has(c.n)||air[k]||air[c.stop]||suppressed[k]||suppressed[c.stop]||
       claims[c.stop].length!==1||claims[c.stop][0]!==c){
      finish();continue;
    }
    const {n,ids,start,stop}=c;
    const margin=Math.min(.12,(n.r+1-n.l)/4),center=n.contactX??(n.l+n.r+1)/2;
    const left=n.contactX??n.l+margin,right=n.contactX??n.r+1-margin;
    let lo=0,hi=16;
    for(const i of ids){
      lo=Math.max(lo,left-dir*U_ROOT[i]-ABD_CAP[i]);
      hi=Math.min(hi,right-dir*U_ROOT[i]+ABD_CAP[i]);
    }
    if(lo>hi){finish();continue}
    if(phrase.length&&n.ms-phrase.at(-1).n.ms>IDLE_TIMEOUT_MS+1e-6)finish();
    phrase.push({n,ids,start,stop,center,lo,hi});
    k=stop;
  }
  finish();
  return {starts,ends};
}
// Move a joined grip towards the next strike while still on the deck.
// Borrow only uncontested frames of this ribbon, never another strike.
function sweepExits(exits,claims,tips,x,z){
  for(const [k,n] of exits){
    const hit=claims[k]?.[0];
    if(!hit||hit.start!==k||z[k]>floor+.01||n.contactX!=null||n.holdBodyPosture)continue;
    let last=k-1;
    while(last>=0&&!claims[last].length&&!Number.isFinite(x[last]))last--;
    if(claims[last]?.length!==1||claims[last][0].n!==n||z[last]>floor+.01)continue;
    // Use the inside edge of an open key to shorten the reach.
    if(claims[k].length===1&&hit.n.kind==='tap'&&hit.n.contactX==null&&hit.s.primitive==='PALM_JOIN'){
      const room=(hit.n.r-hit.n.l)/2,shift=clamp(x[last]-x[k],-room,room);
      for(let f=k;f<=hit.stop&&claims[f].length===1&&z[f]<=floor+.01;f++){
        x[f]+=shift;
        for(const tip of tips)if(tip.note[f])tip.x[f]+=shift;
      }
    }
    const frames=Math.max(10,Math.ceil(Math.abs(x[k]-x[last])/(laneStep*.75)));
    let a=last;
    while(a>0&&k-a<frames&&claims[a-1].length===1&&claims[a-1][0].n===n&&z[a-1]<=floor+.01)a--;
    for(let f=a+1;f<=last;f++){
      const dx=travel(x[a],x[k],k-a,f-a)-x[f];
      x[f]+=dx;
      for(const tip of tips)if(tip.note[f]===n){
        tip.x[f]+=dx;
        tip.note[f]=hit.n;
      }
    }
  }
}
// Splay the thumb and little finger, leaving space for the moving pads
// to enter neighbouring cells on either side of the chord. A solid palm
// mask would hide lateral motion, especially at the ends of the slider.
function flickOffsets(ids,width){
  // Roll the outside fingers in on narrower chords and leave the thumb
  // free when only the four main fingers were selected.
  if(ids.length===5)return width<=5?[-1.86,-.42,.08,.78,1.42]:[-2.12,-.74,-.08,.82,1.90];
  if(ids.length===4&&!ids.includes(0))return [0,-1.34,-.43,-.02,1.79];
  return POSTURES.wide_palm.off;
}
function planPalmFlicks(claims,tips,shapes,dir){
  const palms=[];
  for(let start=0;start<claims.length;start++){
    const chord=claims[start];
    if(!chord.length)continue;
    const hit=chord.find(c=>c.start===start&&c.flick&&c.n.kind==='flick')??
      chord.find(c=>c.start===start&&c.s.subPrimitive==='palm_flick');
    if(!hit||hit.s.subPrimitive==='sweep'||chord.some(c=>c.start!==start||c.n.ms!==hit.n.ms||!['tap','flick'].includes(c.n.kind)||
      airLike(c.n)||c.n.contactX!=null||c.n.hand==='BOTH'||c.n.kind==='flick'&&!c.flick))continue;
    const {plan,stop}=hit;
    if((plan.chain&&chord.length===1)||claims.slice(start,stop+1).some(list=>list.some(c=>!chord.includes(c))))continue;
    const l=Math.min(...chord.map(c=>c.n.l)),r=Math.max(...chord.map(c=>c.n.r+1));
    if(chord.length===1&&!wideFlick(hit.s,r-l,hit.ids.length))continue;
    // Keep explicitly chosen pads for a solo stroke. Chords can have
    // duplicate labels on every key, so allocate the spread only once.
    const explicit=hit.n.source!=='solver_prefill'||hit.n.verified;
    const ids=chord.length===1&&explicit?hit.ids:[0,1,2,3,4];
    const off=flickOffsets(ids,r-l);
    const mean=ids.reduce((sum,i)=>sum+off[i],0)/ids.length;
    const center=ids.length===4?clamp((l+r)/2,2,14):(l+r)/2;
    const grip={...hit,ids};
    for(let k=start;k<=stop;k++){
      claims[k]=[grip];
      palms[k]=hit.n;
      shapes[k]='wide_palm';
    }
    for(const i of ids){
      const x=center+dir*(off[i]-mean);
      const owner=chord.find(c=>x>=c.n.l&&x<c.n.r+1)??hit;
      const tip=tips[i],row=owner.s.row==='both'?(i%2?'lower':'upper'):owner.s.row;
      for(let k=start;k<=stop;k++){
        tip.x[k]=clamp(x+plan.dir*plan.amp*Math.min(1,(k-start)/plan.frames),.04,15.96);
        tip.v[k]=rowDepth('wide_palm',row,i);
        tip.note[k]=owner.n;
      }
    }
  }
  return palms;
}
// A very fast staircase can still have several active FLICK contacts at
// takeoff. Use one stroke through the strips instead of launching from
// their average. Leave the individual judgment rows and labels untouched.
function sameSlideGrip(prev,hit){
  return prev?.n.kind==='slide'&&prev.n.contactX==null&&!placedSlide(prev.n)&&
    !prev.n.holdBodyPosture&&prev.ids.join()===hit.ids.join()&&
    prev.s.hand===hit.s.hand&&prev.s.row===hit.s.row&&prev.s.subPrimitive==='join';
}
function takeoffSweep(claims,flight,arrival,rawFlick,mines){
  const hits=claims[flight.begin];
  if(!hits||hits.length<2)return;
  const first=hits[0],last=hits.at(-1),{start}=first;
  const dx=mid(last.n)-mid(first.n);
  const exit=mid(last.n)+Math.sign(dx)*Math.min(.4,(last.n.r-last.n.l)*.4);
  // Include room to accelerate and brake even if two heads quantize to
  // one sample. Keep the available AIR ascent and any following hit free.
  const stop=Math.max(last.stop+1,start+2+Math.ceil(Math.abs(exit-mid(first.n))/laneStep));
  if(last.start!==flight.begin||stop<=flight.begin||stop>=flight.tail||
     (arrival&&arrival.land>start))return;
  if(!dx||stop-flight.begin>8||!first.ids.length)return;
  for(const [i,c] of hits.entries()){
    if(!c.flick||c.n.kind!=='flick'||c.s.subPrimitive!=='sweep'||c.s.hand==='BOTH'||
       c.s.hand!==first.s.hand||c.s.row!==first.s.row||c.ids.join()!==first.ids.join()||
       c.n.contactX!=null||c.n.l<0||c.n.r>15||c.plan?.chain||rawFlick(c.n,c.start))return;
    if(i){
      const prev=hits[i-1];
      if(c.n.ms<=prev.n.ms||dx*(mid(c.n)-mid(prev.n))<=0||
         Math.max(c.n.l,prev.n.l)>Math.min(c.n.r,prev.n.r)+1)return;
    }
  }
  for(let k=start;k<=stop;k++)for(const c of claims[k]){
    if(hits.includes(c))continue;
    // A strictly earlier SLIDE tail can round onto the same sample.
    if(k===start&&c.stop===start&&c.n.endMs<first.n.ms&&sameSlideGrip(c,first))continue;
    return;
  }
  if(mines.some(m=>m.ms>=start*dt&&m.ms<=stop*dt&&
      m.l<=Math.max(first.n.r,last.n.r)&&m.r>=Math.min(first.n.l,last.n.l)))return;
  const grip={...first,stop,plan:{...first.plan,frames:stop-start},sweepHits:hits,exit};
  for(let k=start;k<=stop;k++)claims[k]=[grip];
  return grip;
}
// A coalesced palm stroke owns all its pads through release. This applies
// to AIR and AIR-HOLD alike, including a new segment at a prior landing.
// Skip arcs already in flight when the swipe starts.
function planFlickTakeoffs(clusters,claims,tips,rawFlick,mines,active,shapes){
  for(const [i,flight] of clusters.entries()){
    if(!isTakeoff(flight))continue;
    const sweep=takeoffSweep(claims,flight,clusters[i-1],rawFlick,mines);
    const start=sweep?.start??flight.begin;
    const hit=sweep??claims[start]?.find(c=>c.flick&&c.start===start);
    if(!hit||hit.stop-start!==hit.plan?.frames||rawFlick(hit.n,start))continue;
    if(claims.slice(start,hit.stop+1).some(list=>list.length!==1||list[0]!==hit))continue;
    const arrival=clusters[i-1],landing=arrival?.land===start;
    // Give the incoming fall one more frame to clear the beam before
    // the rebound, without moving its landing or the next hold's end.
    if(landing){
      arrival.down++;
      arrival.tail--;
    }
    // A full traverse already brakes at the last strip. Starting a new
    // acceleration ramp here can leave it short of the final sensor.
    if(hit.plan.sweep?.traverse){
      flight.roll=landing?2:1;
      flight.begin=hit.stop;
      flight.flick=hit;
      continue;
    }
    // Accelerate and brake before takeoff. A constant velocity limited to
    // one frame of acceleration barely moves a single lane over five frames.
    const step=.95*limits.armDxChange/(IR.pitch*HZ);
    // Accelerate along the last few samples of a preceding ribbon when
    // the very same fingers own it. Never cross its edge before release.
    let from=start;
    const prev=claims[start-1]?.[0];
    if(sweep&&sameSlideGrip(prev,hit)&&prev.stop<=start&&
       prev.start<=start-3&&claims.slice(start-3,start).every(list=>list.length===1&&list[0]===prev))
      from=start-3;
    const frames=hit.stop-from;
    const speed=Array.from({length:frames},(_,j)=>Math.min(laneStep,step*Math.min(j+1,frames-j)));
    const reach=speed.reduce((a,b)=>a+b,0);
    const mean=sweep?hit.ids.reduce((sum,id)=>sum+tips[id].x[start],0)/hit.ids.length:0;
    for(const id of hit.ids){
      const path=tips[id].x;
      const target=sweep?sweep.exit+path[start]-mean:path[hit.stop];
      if(sweep&&from===start){
        path[start]=mid(hit.n)+path[start]-mean;
        tips[id].note[start]=hit.n;
      }
      const scale=clamp((target-path[from])/reach,-1,1);
      for(let k=from+1;k<=hit.stop;k++){
        path[k]=path[k-1]+scale*speed[k-from-1];
        if(k<start){
          const [l,r]=spanAt(active[prev.n.eventIndex],k*dt);
          path[k]=clamp(path[k],l+.04,r-.04);
          continue;
        }
        if(sweep){
          shapes[k]='join';
          tips[id].v[k]=tips[id].v[start];
          const owner=sweep.sweepHits.find(c=>c.n.l<=path[k]&&path[k]<c.n.r+1);
          tips[id].note[k]=owner?.n??tips[id].note[k-1];
        }
      }
    }
    flight.roll=landing?2:1;
    flight.begin=hit.stop;
    flight.flick=hit;
  }
}
// A TAP and one or more identical slide heads can be a single joined
// strike. A sub-frame connector to the other hand's AIR must not steer
// that strike towards its endpoint. Preserve the compatible TAP target,
// or reuse the last contact when the chart leaves the whole grip free.
function sharedEntries(claims,headOnly,tips,active,air,clusters){
  const entry=new Map();
  if(!headOnly.size)return entry;
  // Cluster heights are rasterized later. Do not reuse a contact from
  // before a flight, or extend a landing through the next takeoff.
  const raised=k=>air[k]||clusters.some(c=>c.begin<k&&k<c.land);
  const samePads=(a,b)=>a.ids.length===b.ids.length&&a.ids.every((id,i)=>id===b.ids[i]);
  for(let k=0;k<claims.length;k++){
    const list=claims[k];
    if(list.length<2||!list.some(c=>c.start===k&&headOnly.has(c.n.noteId)))continue;
    const tap=list.find(c=>c.n.kind==='tap'||c.n.kind==='extap');
    if(!tap||!tap.ids.length||list.some(c=>c.start!==k||c.s.hand==='BOTH'||c.s.subPrimitive!=='join'||
      c.s.row!==tap.s.row||c.n.holdBodyPosture||!samePads(c,tap)||!sameStack(c.n,tap.n)))continue;
    const long=list.filter(c=>c!==tap&&!headOnly.has(c.n.noteId));
    if(long.length>1||long.some(c=>c.n.kind!=='slide'||c.n.endMs-c.n.ms<dt))continue;
    const body=long[0],ids=tap.ids,off=POSTURES.join.off;
    const avg=ids.reduce((sum,id)=>sum+off[id],0)/ids.length;
    const radius=Math.max(...ids.map(id=>Math.abs(off[id]-avg)))+.1;
    const fixed=list.map(c=>c.n.contactX).filter(Number.isFinite);
    if(fixed.some(v=>v!==fixed[0]))continue;
    let x=fixed[0];
    if(x==null){
      for(let j=k-1;j>=Math.max(0,k-IDLE_TIMEOUT);j--){
        if(raised(j))break;
        const prev=claims[j];
        if(!prev.length)continue;
        if(prev.length===1&&samePads(prev[0],tap)&&prev[0].s.subPrimitive==='join')
          x=ids.reduce((sum,id)=>sum+tips[id].x[j],0)/ids.length;
        break;
      }
    }
    if(x==null||x<tap.n.l+radius||x>tap.n.r+1-radius)continue;
    const headEnd=Math.max(...list.filter(c=>c!==body).map(c=>c.stop));
    const blend=Math.round(.16*HZ);
    const end=body?Math.min(body.stop,headEnd+blend):headEnd;
    for(let j=k;j<=end;j++){
      if(raised(j)||claims[j].some(c=>!list.includes(c)))break;
      const owner=body??tap;
      let center=x;
      if(body&&j>k){
        const [l,r]=spanAt(active[body.n.eventIndex],j*dt);
        const target=ids.reduce((sum,id)=>sum+tips[id].x[j],0)/ids.length;
        const inset=Math.min(radius,(r-l)/2);
        center=clamp(mix(x,target,cosine((j-headEnd)/blend)),l+inset,r-inset);
      }
      entry.set(j,{center,owner,avg,notes:j<=headEnd?list:[owner]});
    }
  }
  return entry;
}
// A departing SLIDE and an incoming AIR chord can compete for the same
// finger. Use the near edge of the ribbon for the final body sample,
// then move the free hand to the chord before starting the rise.
function approachAirChord(h,claims,tips,active,contacts,notes,shapes,mines){
  const released=new Map();
  const takeoffs=new Set(notes.filter(n=>airborne(n)&&!headDown(n)&&!n.slideRelays[0]?.ignoreMotion&&
    n.hand===h).map(n=>n.parentId));
  for(let k=12;k<claims.length-5;k++){
    const row=claims[k];
    if(row.length!==3)continue;
    const grip=row.find(c=>c.n.kind==='slide'&&c.stop===k&&c.start<=k-12);
    if(!grip||grip.n.contactX!=null||placedSlide(grip.n)||grip.n.hand!==h||grip.n.slideRelays.length>1||
       !grip.ids.length||grip.ids.length>2||grip.s.row!=='auto'||grip.n.holdBodyPosture||
       grip.n.slideRelays.some(r=>r.ignoreMotion)||frame(grip.n.endMs)!==k)continue;
    const taps=row.filter(c=>c.n.kind==='tap'&&c.start===k&&c.n.hand===h&&c.ids.length===1&&c.s.row==='auto'&&
      c.s.subPrimitive==='press'&&c.n.contactX==null&&takeoffs.has(c.n.noteId)).sort((a,b)=>a.n.l-b.n.l);
    if(taps.length!==2||taps[0].n.r+1!==taps[1].n.l||
       sign(h)*(taps[1].ids[0]-taps[0].ids[0])<=0||!taps.some(c=>grip.ids.includes(c.ids[0])))continue;
    const p=active[grip.n.eventIndex],seam=taps[1].n.l,[l,r]=spanAt(p,k*dt);
    if(r>taps[0].n.l&&l<=taps[1].n.r)continue;
    if(claims.slice(k-12,k+5).some(list=>list.some(c=>!row.includes(c)))||
       mines.some(n=>n.ms>=(k-17)*dt&&n.ms<=(k+10)*dt))continue;
    const release=k-5,landing=k+3;
    const edge=j=>{
      const [lo,hi]=spanAt(p,j*dt);
      return clamp(seam,lo+.38,hi-.38);
    };
    if(Math.abs(edge(release)-seam)>laneStep*.99*(landing-release))continue;
    for(let j=k-12;j<=release;j++){
      const centre=grip.ids.reduce((s,i)=>s+tips[i].x[j],0)/grip.ids.length;
      const shift=(edge(j)-centre)*cosine((j-k+12)/7);
      for(const i of grip.ids)tips[i].x[j]+=shift;
    }
    grip.stop=release;
    for(const c of taps)released.set(c.n.noteId,grip.n.noteId);
    for(let j=release+1;j<=k+2;j++){
      claims[j]=[];
      for(const t of tips)t.note[j]=null;
      shapes[j]=null;
    }
    for(const [i,c] of taps.entries()){
      const t=tips[c.ids[0]];
      t.v[landing]=t.v[k];
      t.x[landing]=seam+(i?1:-1)*.65;
      t.note[landing]=c.n;
      contacts.set(c.n,landing);
      c.start=c.stop=landing;
      claims[landing].push(c);
    }
    shapes[landing]='press';
  }
  return released;
}
// A shared IR edge can grade several arrows. It cannot replace the
// assigned hand's ground contact. Reserve that contact inside a merged
// flight, then let it rise again (including a new hold at a DOWN).
function orderAirContacts(h,notes,x,z,contacts,markRange,deck){
  const {claims,tips,air,mines}=deck;
  const byId=new Map(notes.map(n=>[n.noteId,n]));
  const windows=new Map(),strikes=[];
  const reserve=(start,end,arrow)=>{
    if(!windows.has(start)||end>windows.get(start).end)windows.set(start,{end,arrow});
  };
  for(const arrow of notes){
    if(!['air','airhold','airslide'].includes(arrow.kind)||arrow.slideRelays[0]?.ignoreMotion)continue;
    const pad=byId.get(arrow.parentId);
    if(!pad||airborne(pad))continue;
    const tail=groundLong(pad)&&pad.endMs===arrow.ms;
    if(tail?pad.slideRelays.at(-1)?.ignoreMotion:pad.slideRelays[0]?.ignoreMotion)continue;
    const k=tail?frame(arrow.ms):contacts.get(pad)??frame(pad.ms);
    if(k!==frame(arrow.ms)&&!contacts.has(pad))continue;
    const list=claims[k];
    if(!list?.length)continue;
    // A DOWN on a long tail can have a fresh key at the same instant.
    // Without one, the scored body has already ended before the arc.
    if(tail&&headDown(arrow)&&!list.some(c=>c.start===k&&c.n!==pad))continue;
    if(!list.some(c=>c.n===pad||c.start===k&&c.n.ms===arrow.ms))continue;
    if(pad.kind==='tap'&&list.some(c=>c.n===pad))strikes.push({pad,k,list});
    let end=k;
    for(const c of list)if(c.flick&&c.start===k)end=Math.max(end,Math.min(k+flickFrames,c.stop));
    reserve(Math.min(k,frame(arrow.ms)),end,arrow);
    // The wind-up of a DOWN must not consume an earlier ground strike.
    // If there is too little time to reach the beam, keep the contact
    // and let the real IR samples determine whether the arrow was hit.
    if(headDown(arrow)&&sides(arrow.hand).includes(h)){
      const {up,down}=flightFrames(arrow.airAction?.peakCm??IR.peak);
      for(let q=Math.max(0,k-up-down);q<k;q++)for(const c of claims[q])
        if(c.start===q&&!airborne(c.n))reserve(q,c.flick?Math.min(k-1,c.stop):q,arrow);
    }
  }
  // Keep touching through a continuous marked TAP sweep or rub. The
  // nearby AIR heads share one release after the last connected pad.
  let prev;
  const linkFrames=flightFrames(IR.peak).up,links=[];
  for(let k=0;k<claims.length;k++){
    if(!claims[k].length)continue;
    const heads=claims[k].filter(c=>c.start===k);
    if(!heads.length)continue;
    const a=prev,b=heads[0];
    prev=heads.length===1&&b.n.kind==='tap'&&
      (b.s.subPrimitive==='sweep'||b.s.primitive==='LOCKED_RUB')?b:null;
    if(!prev||!a||k-a.start>linkFrames||a.s.row!==b.s.row||
       a.s.hand!==b.s.hand||a.ids.join()!==b.ids.join()||!a.ids.length||
       !windows.has(k)&&!windows.has(a.start))continue;
    if(mines.some(m=>m.ms>=a.n.ms-mineRadiusMs&&m.ms<=b.n.ms+mineRadiusMs&&
      m.r>=Math.min(a.n.l,b.n.l)&&m.l<=Math.max(a.n.r,b.n.r)))continue;
    if(claims.slice(a.start,k+1).some(list=>list.some(c=>c!==a&&c!==b)))continue;
    for(let j=a.start;j<k;j++)air[j]=null;
    const ref=windows.get(k)??windows.get(a.start);
    reserve(a.start,k,ref.arrow);
    reserve(k,k,ref.arrow);
    links.push([a,b]);
  }
  // A wide TAP is complete as soon as the sweep crosses into a fresh
  // cell of the last strip. Avoid waiting there for its centre. Keep the
  // explicitly placed contacts and repeated (rub) gestures unchanged.
  connectDeck(deck);
  for(const [a,b] of links){
    const end=b.start,last=windows.get(end);
    if(last.end!==end||last.arrow.parentId!==b.n.noteId||headDown(last.arrow)||
       b.s.subPrimitive!=='sweep'||a.s.subPrimitive!=='sweep'||b.n.contactX!=null||
       a.n.contactX!=null||b.n.r-b.n.l<2||!air[end]||z[end]<=floor+.01)continue;
    const dir=Math.sign(mid(b.n)-mid(a.n));
    if(!dir)continue;
    const inside=x=>x>=b.n.l&&x<b.n.r+1;
    for(let k=Math.max(a.start+1,end-3);k<end;k++){
      // Check the actual moving fingers. A stationary pad covered by
      // both notes cannot be reused as a new strike.
      if(!b.ids.some(i=>{
        const t=tips[i];
        if(!t.note[k]||!inside(t.x[k])||dir*(t.x[k]-t.x[k-1])<=0)return false;
        const cell=Math.floor(t.x[k]);
        return b.ids.every(j=>Math.floor(tips[j].x[k-1])!==cell);
      }))continue;
      windows.get(a.start).end=k;
      windows.delete(end);
      break;
    }
  }
  for(const [start,{end,arrow}] of windows){
    let blocked=false;
    for(let k=start;k<=end;k++)if(z[k]>floor+.01)blocked=true;
    if(!blocked)continue;
    const peak=Math.max(IR.peak,arrow.airAction?.peakCm??0);
    const {up,down}=flightFrames(peak);
    for(let k=Math.max(0,start-down);k<=Math.min(z.length-1,end+up);k++){
      const distance=k<start?(start-k)/down:(k-end)/up;
      const cap=mix(floor,peak,ease(distance));
      if(z[k]<=cap)continue;
      z[k]=cap;
      const contact=k<start?start:end;
      if(Number.isFinite(x[k])&&Number.isFinite(x[contact]))
        x[k]=mix(x[contact],x[k],ease(distance));
    }
    if(markRange&&isEdited(arrow))markRange(h,start-down,end+up);
  }
  // Move along a held strip to meet an adjacent TAP at the shared
  // boundary. Never pull a pinned contact or a competing grip along.
  for(const {pad,k,list} of strikes){
    const grip=list.find(c=>c.n.kind==='hold'&&c.start<=k-12&&c.stop>k);
    if(!grip||grip.ids.length!==2||pad.hand!==h||pad.subPrimitive!=='join'||
       list.some(c=>c.n.contactX!=null||c.n.holdBodyPosture||c.s.subPrimitive!=='join'||
         c.ids.join()!==grip.ids.join()||c.s.row!==grip.s.row||c!==grip&&
         (c.start!==k||c.n.l!==pad.l||c.n.r!==pad.r))||
       claims.slice(k-12,k).some(a=>a.length!==1||a[0]!==grip)||
       mines.some(m=>m.ms>=(k-17)*dt&&m.ms<=(k+5)*dt))continue;
    const dir=grip.n.r+1===pad.l?1:pad.r+1===grip.n.l?-1:0;
    if(!dir)continue;
    const seam=dir>0?pad.l:pad.r+1;
    const [a,b]=grip.ids.map(i=>tips[i]),start=(a.x[k-12]+b.x[k-12])/2;
    if(Math.abs(start-seam)>laneStep*7)continue;
    for(let j=k-11;j<=k;j++){
      const centre=mix(start,seam-dir*.22,cosine((j-k+12)/12));
      a.x[j]=(j===k?seam:centre)-deck.dir*.18;
      b.x[j]=(j===k?seam:centre)+deck.dir*.18;
    }
  }
  return strikes;
}
function targets(h,count,notes,active,mask,markRange,slideTails,relays,rawFlick,{earliest,lastContact,restrikes,headOnly},mines){
  const array=()=>new Float32Array(count);
  const x=array().fill(NaN),z=array().fill(floor),v=array().fill(.62);
  const tips=Array.from({length:5},()=>({x:array(),v:array(),note:new Array(count)}));
  const frameShape=new Array(count);
  const air=[],dips=[],pendingDips=[],lastPress=Array(5).fill(-100);
  let lastWristFlick;
  const claims=Array.from({length:count},()=>[]);
  const exits=new Map();
  const suppressed=new Uint8Array(count);
  const direction=sign(h);
  const contacts=new Map(),clusters=clusterAir(notes,h,contacts,earliest,restrikes);
  for(const c of clusters)c.restrike=c.items.some(i=>i.start===c.begin&&restrikes.has(i.n.ms));
  const clustered=new Set(clusters.flatMap(c=>c.items.map(i=>i.n)));
  const flickPlans=planFlicks(h,notes,contacts,clusters,restrikes,mines,active);
  // Simultaneous same-hand palms share one span, grouped or not.
  const chords=new Map();
  // An opposite-hand Tap stacked on a long head can use its half of
  // the key without moving the grip (or the incoming AIR trajectory).
  const sharedTaps=new Set();
  for(const stack of groundStacks(notes))for(const n of stack)
    if(n.kind==='tap'&&stack.some(o=>o.hand!==n.hand&&groundLong(o)&&!o.slideRelays[0]?.ignoreMotion))sharedTaps.add(n);
  const chordKey=n=>frame(n.ms);
  for(const n of notes){
    if(!sides(n.hand).includes(h))continue;
    if(n.subPrimitive==='palm'&&!airborne(n)&&!n.slideRelays[0]?.ignoreMotion){
      const key=chordKey(n),span=chords.get(key)??[16,0];
      span[0]=Math.min(span[0],n.l);span[1]=Math.max(span[1],n.r+1);chords.set(key,span);
    }
  }
  function stroke(n,s,start,end,landing=false){
    if(s.ignoreMotion||!sides(s.hand).includes(h))return;
    if(contacts.has(n)&&start===frame(n.ms))start=contacts.get(n);
    const a=airLike(n)||s.primitive==='CLOTH_AIR';
    const ids=s.fingers.filter(f=>f[0]===h).map(f=>+f[1]-1);
    const p=active[n.eventIndex],center=n.contactX??mid(p);
    const action=n.airAction,peak=action?.peakCm??IR.peak;
    if(a){
      if(clustered.has(n)){
        if(airborne(n)&&!isDip(n))return;
        end=start;
      }else if(isDip(n)||s.subPrimitive==='air_dip'){
        pendingDips.push({n,s,start,end});
        end=start;
      }else{
        const motion=action?.motion??'raise',lower=headDown(n);
        const {up,down}=flightFrames(peak);
        const begin=lower?start-down-up:start;
        const tail=lower?start-down:Math.max(end,start+up+2);
        for(let k=Math.max(0,begin);k<=Math.min(count-1,tail+down);k++){
          const u=ease(Math.min((k-begin)/up,1-(k-tail)/down));
          const height=mix(floor,peak,u);
          if(z[k]>height+1e-6)continue;
          z[k]=Math.max(z[k],height);
          air[k]=n;
          const span=chords.get(start);
          const [l,r]=span??spanAt(p,k*dt);
          const dx=span?0:(action?.targetX??center)-mid(p);
          const dir=action?.dir??'';
          x[k]=(l+r)/2+dx+(motion==='wave'?Math.sin(Math.PI*u)*2:u)*(dir.includes('left')?-1:dir.includes('right')?1:0);
        }
        if(airborne(n))return;
        end=start;
      }
    }
    const flick=flickStroke(s);
    // In a grouped wrist-flick chain a TAP can be the final contact
    // immediately before takeoff. Bring the wrist there before it rises.
    const wristFlick=s.subPrimitive==='flick'&&n.gestureGroupId&&!groundLong(n);
    const prior=wristFlick&&lastWristFlick?.n.gestureGroupId===n.gestureGroupId&&
      start>lastWristFlick.end&&start-lastWristFlick.end<=frame(flickChainMs)?lastWristFlick:null;
    lastWristFlick=wristFlick?{end,x:center,n}:null;
    const palm=s.subPrimitive==='palm',press=s.primitive==='INDEP_PRESS';
    const chord=palm&&n.ms===n.endMs?chords.get(chordKey(n)):null;
    const plan=flick?flickPlans.get(s):null;
    if(plan?.fan)ids.splice(0,ids.length,1,2,3,4);
    let stop=Math.min(count-1,plan?plan.stop:n.slideRelays.length?end:Math.max(end,start+(flick?flickFrames:press?1:2)));
    if(plan&&n.slideRelays.some(r=>r.ignoreMotion))stop=Math.min(stop,end);
    // Reserve up to 100 ms of unscored tail for release and travel.
    // End the grip before building claims so it cannot merge with the
    // new strike or prevent a flick from owning the deck through its swipe.
    if(lastContact.has(n.noteId)&&s===(n.slideRelays.at(-1)??n)){
      stop=Math.max(start,lastContact.get(n.noteId),end-RESTRIKE_FRAMES);
    }
    const claim={n,s,ids,flick:!!flick,plan,start,stop,landing};
    const [l0,r0]=chord??spanAt(p,start*dt);
    // A sub-frame slide into AIR is a single strike. Aim at the overlap
    // of the head and tail instead of chasing the ribbon after takeoff.
    const instant=n.kind==='slide'&&n.endMs-n.ms<dt&&n.contactX==null&&!placedSlide(n);
    const [lastL,lastR]=instant?spanAt(p,n.endMs):[l0,r0];
    const overlapL=Math.max(l0,lastL),overlapR=Math.min(r0,lastR);
    // Start an attached flick in the shared strip instead of jumping
    // straight to the middle of a wider key on the Hold's last frame.
    const tail=flick&&!plan?.chain&&n.contactX==null&&claims[start]?.find(c=>
      c.n.kind==='hold'&&c.stop===start&&c.n.contactX==null&&c.n.l<r0&&c.n.r+1>l0);
    const flickX=tail?(Math.max(l0,tail.n.l)+Math.min(r0,tail.n.r+1))/2:null;
    // Width on a lone key is freedom of placement. Reserve a full fan
    // for an explicit five-pad strike or a chord (merged below).
    const relaxed=palm&&n.kind==='tap'&&!ids.includes(0);
    const strokeShape=plan?.rock||plan?.edge||plan?.sweep?.traverse?'join':relaxed?'palm':flick&&plan?.chain&&wideFlick(s,r0-l0,ids.length)?'wide_palm':classifyShape(s,r0-l0);
    const baseOff=POSTURES[strokeShape].off;
    let meanOff=0;
    if(ids.length){
      for(const i of ids)meanOff+=baseOff[i];
      meanOff/=ids.length;
    }
    for(let j=0;j<ids.length;j++){
      // Mirrored swipes in the same row have a stationary combined centre.
      // Stagger the hands in depth for the entire rub, keeping authored rows.
      const stagger=flick&&s.hand==='BOTH'&&s.row==='auto';
      const i=ids[j],tip=tips[i],row=stagger?(h==='L'?'upper':'lower'):s.row==='both'?(j%2?'lower':'upper'):s.row;
      if(press){
        for(let k=Math.max(lastPress[i],start-2,0);k<start;k++)
          if(tip.note[k]?.primitive==='INDEP_PRESS'&&!groundLong(tip.note[k]))tip.note[k]=null;
        lastPress[i]=start+1;
      }
      const from=plan?.rock?start:plan?.lead?start-plan.lead:prior?prior.end+1:start;
      for(let k=Math.max(0,from);k<=stop;k++){
        const [l,r]=chord??spanAt(p,k*dt);
        const shape=palm&&!relaxed?classifyShape(s,r-l):strokeShape;
        const off=POSTURES[shape].off;
        let curMean=meanOff;
        if(shape!==strokeShape&&ids.length){
          curMean=0;for(const id of ids)curMean+=off[id];curMean/=ids.length;
        }
        const depth=rowDepth(shape,row,i);
        let tx=n.contactX==null?(l+r)/2:n.contactX+(l+r)/2-mid(p);
        if(instant&&overlapL<overlapR)tx=(overlapL+overlapR)/2;
        // Divide a shared key into two contact zones. Keep explicit contact
        // overrides exact so a forced overlap is still diagnosable.
        if(placedSlide(n)){
          const radius=press ? .18*(ids.length-1) : Math.max(...ids.map(id=>Math.abs(off[id]-curMean)));
          tx=slideX(n,l,r,radius);
        }else if((s.hand==='BOTH'||sharedTaps.has(n))&&n.contactX==null)
          tx+=direction*(plan&&s.hand==='BOTH'?plan.half:Math.min(1.4,(r-l)/4));
        if(k<start&&!plan?.lead){
          tx=mix(prior.x,center,(k-prior.end)/(start-prior.end));
          if(isEdited(n)||isEdited(prior.n))mask[k]=1;
        }
        // Exactly one lane per pad keeps all four contacts contiguous
        // even as the hand crosses a lane boundary.
        const spread=plan?.fan?direction*(i-2.5):ids.length>1?direction*(off[i]-curMean):0;
        if(!press)tx+=spread;
        if(press&&groundLong(n)&&ids.length>1)
          tx+=direction*(j-(ids.length-1)/2)*Math.min(.36,(r-l)/ids.length);
        if(flick){
          if(flickX!=null){
            const delta=flickX-(l0+r0)/2;
            // Enter a wider stroke along the previous HOLD, continuing the
            // wrist motion of the merged last sample instead of reversing it.
            tx+=delta+(delta*plan.dir<0&&r0-l0>=8?plan.dir*Math.min(laneStep*.9,Math.abs(delta)):0);
          }
          const lead=plan?.lead??0;
          const u=clamp((k-start+lead)/((plan?.frames??flickFrames)+lead),0,1);
          if(plan?.sweep){
            tx=plan.sweep.path(k*dt)+spread;
          }else if(plan?.edge){
            const span=Math.min(8,plan.stop-start+1);
            const amplitude=Math.min(plan.edge.radius,plan.amp);
            tx=plan.edge.center+plan.dir*amplitude*(2*cosine((k-start+.5)/span)-1)+direction*(j-.5)*.62;
          }else if(plan?.fan){
            // The first new pad starts a FLICK. Centre the four moving
            // contacts halfway between consecutive integer centroids so
            // that at least two more pad edges follow on a broad turn.
            const middle=(l+r)/2;
            if(s.hand!=='BOTH'&&Number.isInteger(middle)&&plan.amp>=1)tx+=middle<8?.5:-.5;
            if(s.hand==='BOTH'&&!Number.isInteger(middle))tx+=8-middle;
            // Run through the turn, without stopping for a frame and then
            // abruptly resuming in the opposite direction.
            const span=Math.min(7,plan.stop-start+1);
            tx+=plan.dir*plan.amp*(2*cosine((k-start+.5)/span)-1);
          }else if(plan?.rock){
            const {x,next,travel}=plan.rock;
            const progress=next==null?u:clamp(1-(next-k)/Math.min(7,next-start),0,1);
            tx=x+plan.dir*travel*cosine(progress)+direction*(j-.5)*.62;
          }else if(plan?.chain&&plan.prev){
            const prevPlan=plan.prev,prevNote=prevPlan.cur.n,prevP=active[prevNote.eventIndex];
            const previousHalf=prevPlan.cur.s.hand==='BOTH'?direction*prevPlan.half:0;
            const prevCenter=prevNote.contactX??mid(prevP)+previousHalf;
            const prevU=clamp((start-1-prevPlan.cur.start)/prevPlan.frames,0,1);
            const fromX=prevCenter+spread+prevPlan.dir*prevPlan.amp*prevU;
            const toX=tx+plan.dir*plan.amp;
            tx=mix(fromX,toX,u);
          }else tx+=(plan?.dir??direction)*(plan?.amp??2)*u;
        }
        if(isEdited(tip.note[k])&&!isEdited(n))continue;
        // On a continuous pass a pad may already be on the next strip
        // or still finishing the previous one at the nominal note time.
        const owner=plan?.sweep?.strips?.find(c=>c.n.l<=tx&&tx<c.n.r+1);
        tip.x[k]=clamp(tx,.04,15.96);tip.v[k]=depth;tip.note[k]=owner?.n??n;
        frameShape[k]=pickShape(frameShape[k],shape);
      }
    }
    if(ids.length)for(let k=Math.max(0,start);k<=stop;k++)claims[k].push(claim);
  }
  for(const n of notes){
    const a=n.slideRelays;
    if(!a.length){stroke(n,n,frame(n.ms),frame(n.endMs));continue;}
    // Bound even multi-frame handoff overlap by the entire active run.
    // Tiny cuts next to a borrowed range can be shorter than the overlap.
    let from=frame(n.ms),nextGap=0,until=Infinity;
    for(let j=0;j<a.length;j++){
      if(a[j].ignoreMotion){from=frame(a[j].endMs);continue;}
      if(j>=nextGap){
        nextGap=j+1;
        while(nextGap<a.length&&!a[nextGap].ignoreMotion)nextGap++;
        until=nextGap<a.length?frame(a[nextGap].startMs)-1:Infinity;
      }
      const overlap=t=>t?.ignoreMotion?0:t?.handoffMode==='overlap_relay'?2:t?.handoffMode==='both_hold'?5:0;
      const cuts=relays.get(n),enter=cuts?.[j],s=a[j],leave=cuts?.[j+1];
      const start=Math.max(from,enter?.landing?frame(enter.ms):frame(s.startMs)-overlap(s));
      let end=Math.min(until,frame(leave?.ms??s.endMs)+(j+1<a.length?(overlap(a[j+1])||-1):0));
      if(leave?.outgoing&&leave.from===h){
        const k=frame(leave.outgoing.ms);
        end=Math.min(end,k-1);
        exits.set(k,n);
      }
      if(end>=start)stroke(n,s,start,end,!!enter?.landing);
    }
  }
  // Reach forward with the whole wrist so even the short pinky remains
  // in the upper row. Approach and withdraw only across unoccupied frames.
  if(h==='L')for(let k=0;k<count;k++){
    const c=claims[k][0];
    if(!c?.plan?.fan||c.s.row!=='auto'||c.plan.index||c.start!==k)continue;
    let end=c.stop;
    while(claims[end+1]?.[0]?.plan?.fan&&claims[end+1][0].s.row==='auto')end=claims[end+1][0].stop;
    let a=k,b=end;
    while(a>0&&k-a<6&&!claims[a-1].length)a--;
    while(b<count-1&&b-end<6&&!claims[b+1].length)b++;
    if(k-a>=3&&b-end>=3)for(let j=a;j<=b;j++)
      v[j]=.62-.12*cosine(Math.min(1,(j-a)/(k-a),(b-j)/(b-end)));
    k=end;
  }
  const released=approachAirChord(h,claims,tips,active,contacts,notes,frameShape,mines);
  const bends=[],palmFlicks=planPalmFlicks(claims,tips,frameShape,direction);
  planFlickTakeoffs(clusters,claims,tips,rawFlick,mines,active,frameShape);
  // In hybrid mode an unedited palm can still replace a solver stroke.
  // Own the ascent too, so the blend cannot lift the pads prematurely.
  if(markRange)for(let k=0;k<count;k++){
    const n=palmFlicks[k];
    if(!n||isEdited(n)||claims[k][0].start!==k||mask[k]===1||rawFlick(n,k))continue;
    const hit=claims[k][0],flight=clusters.find(c=>c.flick===hit);
    const end=flight?.land??hit.stop;
    // Keep a raw DOWN, relay or neighbouring strike intact through the fade.
    if(clusters.some(c=>c!==flight&&c.begin<=end+16&&c.land>=k-16)||
      claims.slice(Math.max(0,k-16),end+17).some(list=>list.some(c=>c!==hit)))continue;
    markRange(h,k,end);
  }
  const heldWrist=planHeldChords(claims,active,direction,tips,frameShape);
  const entries=sharedEntries(claims,headOnly,tips,active,air,clusters);
  // A solver grip may start releasing before the last Hold or Slide sample. Use
  // the displayed prefill for self-contained grips, leaving dense transfers,
  // relays and conflicting flights in the original solver's control.
  if(markRange)for(let k=0;k<count;k++)for(const c of claims[k]){
    const {n,start,stop}=c;
    if(k!==start||isEdited(n)||!groundLong(n))continue;
    const slide=n.kind==='slide';
    // If both ends of overlapping ribbons already belong to a single grip,
    // keep it down. Blending back to other solver fingers between them would
    // lift all tips in the middle of a continuous hold.
    const group=claims[k];
    if(slide&&group.length>1&&group[0]===c&&mask[start]===1&&mask[stop]===1&&
       group.every(o=>o.n.kind==='slide'&&o.start===start&&o.stop===stop&&
         o.n.hand===h&&!o.n.slideRelays.length&&o.ids.join()===c.ids.join()&&o.s.row===c.s.row)){
      let j=start;
      for(;j<=stop;j++){
        if(air[j]||claims[j].length!==group.length)break;
        const spans=group.map(o=>spanAt(active[o.n.eventIndex],j*dt));
        if(Math.max(...spans.map(p=>p[0]))>=Math.min(...spans.map(p=>p[1])))break;
      }
      if(j>stop){mask.fill(1,start,stop+1);continue}
    }
    if(slide||c.s.primitive!=='INDEP_PRESS'&&!n.holdBodyPosture){
      if(n.hand==='BOTH'||n.slideRelays.length)continue;
      let conflict=clusters.some(a=>a.begin<=stop&&a.land>=start);
      for(let j=Math.max(0,start-16);!conflict&&j<=Math.min(count-1,stop+16);j++){
        if(slide){conflict=claims[j].some(o=>o!==c);continue}
        if(heldWrist[j]!=null&&claims[j].includes(c))continue;
        conflict=claims[j].length>2||claims[j].some(o=>o!==c&&
          !(o.start===stop&&(o.flick||o.s.primitive==='INDEP_PRESS')&&!groundLong(o.n)));
      }
      if(conflict)continue;
      if(slide){slideTails.push(c);continue}
    }
    markRange(h,start,stop);
  }
  // A grip may also be acquired late, after a real unheld interval.
  // Pair only the landing strokes with the ribbon, never a later chord.
  function takeoverGrip(list){
    const grip=list.find(c=>relays.get(c.n)?.length);
    if(!grip)return;
    const hit=list.find(c=>c!==grip);
    if(!hit||!(grip.landing&&hit.start===grip.start||contacts.has(hit.n)))return;
    if(list.every(c=>c===grip||c.start===hit.start&&!groundLong(c.n)))return grip;
  }
  // Verified/human-edited ground notes take ownership of their hand over stale
  // solver_prefill notes so an unedited sibling cannot yank the hand off a slide.
  for(let k=0;k<count;k++){
    const list=claims[k];
    if(entries.has(k)||heldWrist[k]!=null||list.length<2||!list.some(c=>isEdited(c.n))||list.every(c=>isEdited(c.n)))continue;
    // A matching prefilled flick is part of the edited takeover.
    if(takeoverGrip(list))continue;
    const kept=list.filter(c=>isEdited(c.n));
    claims[k]=kept;
    suppressed[k]=1;
    for(let i=0;i<5;i++)if(tips[i].note[k]&&!isEdited(tips[i].note[k]))tips[i].note[k]=null;
    let sh=null;
    for(const c of kept){
      const [nl,nr]=spanAt(active[c.n.eventIndex],k*dt);
      sh=pickShape(sh,classifyShape(c.s,nr-nl));
    }
    frameShape[k]=sh;
  }
  const riseStep=IR.up*.995/HZ;
  for(const cluster of clusters){
    const {up,down,peak,begin,tail}=cluster;
    let prevX=NaN;
    for(let k=Math.max(0,begin);k<=Math.min(count-1,cluster.land);k++){
      const u=ease(Math.min((k-begin)/up,1-(k-tail)/down));
      const height=cluster.flick&&k>begin?
        floor+Math.min((k-begin+cluster.roll)*riseStep,(peak-floor)*ease(1-(k-tail)/down)):
        mix(floor,peak,u);
      if(z[k]>height+1e-6)continue;
      z[k]=Math.max(z[k],height);
      const covering=cluster.items.filter(item=>{
        if(item.end>item.start)return k>=item.start&&k<=item.end;
        return k>=item.start&&k<=cluster.tail;
      });
      const started=cluster.items.filter(item=>item.start<=k);
      const use=covering.length?covering:started.length?started:cluster.items;
      let l=16,r=0,dx=0,dirOff=0,lead=use[0].n;
      for(const item of use){
        const n=item.n,p=active[n.eventIndex],[nl,nr]=spanAt(p,k*dt);
        l=Math.min(l,nl);r=Math.max(r,nr);
        const center=n.contactX??mid(p);
        dx+=(n.airAction?.targetX??center)-mid(p);
        const dir=n.airAction?.dir??'';
        dirOff+=(item.motion==='wave'?Math.sin(Math.PI*u)*2:u)*(dir.includes('left')?-1:dir.includes('right')?1:0);
        if(n.ms>=lead.ms)lead=n;
      }
      dx/=use.length;dirOff/=use.length;
      const raw=(l+r)/2+dx+dirOff;
      const next=follow(prevX,raw);
      x[k]=next;prevX=next;air[k]=lead;
    }
  }
  for(const {n,start,end} of pendingDips){
    const p=active[n.eventIndex],center=n.contactX??mid(p);
    const action=n.airAction,peak=action?.peakCm??IR.peak;
    const {up,down}=flightFrames(peak);
    const begin=start-down-up,tail=Math.max(end,start+up+2);
    dips.push({n,start,up,down});
    for(let k=Math.max(0,begin);k<=Math.min(count-1,tail+down);k++){
      const u=ease(Math.min((k-begin)/up,1-(k-tail)/down));
      const height=mix(floor,peak,u);
      if(z[k]>height+1e-6)continue;
      z[k]=Math.max(z[k],height);
      if(air[k])continue;
      air[k]=n;
      const [l,r]=spanAt(p,k*dt);
      x[k]=(l+r)/2+(action?.targetX??center)-mid(p);
    }
  }
  const holds=notes.some(n=>n.holdBodyPosture)?palmHolds(claims,active,direction,tips,frameShape,POSTURES):[];
  // Combine overlapping same-hand ground notes so later slides/holds/flicks
  // cannot clobber earlier contacts and snap the wrist into a square wave.
  for(let k=0;k<count;k++){
    const list=claims[k];
    const entry=entries.get(k);
    if(entry){
      const {owner,center,avg}=entry;
      frameShape[k]='join';
      for(const i of owner.ids){
        const tip=tips[i];
        tip.x[k]=center+direction*(POSTURES.join.off[i]-avg);
        tip.v[k]=rowDepth('join',owner.s.row,i);
        tip.note[k]=owner.n;
      }
      continue;
    }
    if(list.length<2||holds[k]||heldWrist[k]!=null)continue;
    const swipe=list.length===2&&list.find(c=>c.plan?.ribbon&&list.some(g=>g.n===c.plan.ribbon));
    if(swipe){
      const grip=list.find(c=>c!==swipe);
      const ids=[...new Set([...grip.ids,...swipe.ids])];
      const shape=swipe.s.subPrimitive==='palm_flick'?'palm':'join';
      const u=(k-swipe.start)/swipe.plan.frames;
      const offset=swipe.plan.offset??=clamp(
        direction*(midSpan(spanAt(active[grip.n.eventIndex],k*dt))-mid(swipe.n))/2,.25,1);
      const center=mid(swipe.n)+direction*mix(offset,-.84,u);
      const off=POSTURES[shape].off;
      const origin=center-direction*ids.reduce((sum,i)=>sum+off[i],0)/ids.length;
      frameShape[k]=shape;
      heldWrist[k]=origin;
      bends[k]=grip.n;
      for(const i of ids){
        const tip=tips[i];
        tip.x[k]=origin+direction*off[i];
        tip.v[k]=rowDepth(shape,swipe.s.row,i);
        tip.note[k]=swipe.ids.includes(i)?swipe.n:grip.n;
      }
      continue;
    }
    const uniq=[],seen=new Set();
    for(const c of list)if(!seen.has(c.n.noteId+'@'+c.start)){seen.add(c.n.noteId+'@'+c.start);uniq.push(c)}
    if(uniq.length<2)continue;
    const fingers=new Set(uniq.flatMap(c=>c.ids));
    const overlap=[...fingers].some(i=>uniq.filter(c=>c.ids.includes(i)).length>1);
    const held=uniq.some(c=>sustained(c.n)||c.flick||c.n.kind==='slide'||c.n.kind==='hold');
    const presses=uniq.every(c=>c.s.primitive==='INDEP_PRESS');
    if(presses&&!overlap)continue;
    if(!overlap&&!held)continue;
    const spans=uniq.map(c=>{
      const p=active[c.n.eventIndex];
      // A sub-frame connector can already have left the controller
      // at the rounded sample. Its scored attack still uses the head.
      const instant=c.n.kind==='slide'&&p.endMs-p.ms<dt&&c.start===k;
      const [nl,nr]=spanAt(p,instant?p.ms:k*dt);
      return {c,p,nl,nr};
    });
    const allIds=[...new Set(uniq.flatMap(c=>c.ids))].sort((a,b)=>a-b);
    const anyPalm=uniq.some(c=>c.s.subPrimitive==='palm');
    const fullL=Math.min(...spans.map(s=>s.nl)),fullR=Math.max(...spans.map(s=>s.nr));
    const fullShape=anyPalm?(fullR-fullL>4?'wide_palm':'palm'):'join';
    const gap=Math.max(...spans.map(s=>s.nl))-Math.min(...spans.map(s=>s.nr));
    // Open the four selected fingers before dropping an outer pad of a
    // wide palm chord. Bound each joint by its existing lateral reach.
    let fullOff=POSTURES[fullShape].off;
    const stretch=gap>fullOff[4]-fullOff[1]+.5&&allIds.join()==='1,2,3,4'&&
      uniq.every(c=>c.n.kind==='tap'&&c.s.subPrimitive==='palm'&&c.s.hand===h&&
        c.n.ms===uniq[0].n.ms&&c.n.contactX==null&&c.ids.length===4);
    if(stretch)fullOff=fullOff.map((x,i)=>clamp(x*1.16,U_ROOT[i]-ABD_CAP[i]+.04,U_ROOT[i]+ABD_CAP[i]-.04));
    const spread=allIds.length>1?Math.max(...allIds.map(i=>fullOff[i]))-Math.min(...allIds.map(i=>fullOff[i])):0;
    let use=spans;
    if(gap>spread+.5){
      const primary=[...spans].sort((a,b)=>{
        const sa=sustained(a.c.n)||a.c.n.kind==='slide'||a.c.n.kind==='hold'?1:0;
        const sb=sustained(b.c.n)||b.c.n.kind==='slide'||b.c.n.kind==='hold'?1:0;
        return sb-sa||a.c.start-b.c.start;
      })[0];
      use=spans.filter(s=>Math.max(s.nl,primary.nl)-Math.min(s.nr,primary.nr)<=spread+.5);
      suppressed[k]=1;
    }
    const useClaims=use.map(s=>s.c);
    let l=16,r=0,lead=useClaims[0].n,flickPlan=null,flickStart=0;
    const ids=[...new Set(useClaims.flatMap(c=>c.ids))].sort((a,b)=>a-b);
    for(const {c,nl,nr} of use){
      l=Math.min(l,nl);r=Math.max(r,nr);
      if(c.n.ms>=lead.ms)lead=c.n;
      if(c.flick){flickPlan=c.plan;flickStart=c.start}
    }
    const palm=useClaims.some(c=>c.s.subPrimitive==='palm');
    const shape=useClaims.length===1?classifyShape(useClaims[0].s,r-l):palm?(r-l>4?'wide_palm':'palm'):'join';
    const off=stretch&&use===spans?fullOff:POSTURES[shape].off;
    let meanOff=0;
    for(const i of ids)meanOff+=off[i];
    meanOff/=ids.length;
    frameShape[k]=shape;
    const singleOffset=use.length===1&&placedSlide(use[0].c.n)?slideX(use[0].c.n,l,r,spread/2)-(l+r)/2:
      use.length===1&&use[0].c.n.contactX!=null?use[0].c.n.contactX-mid(use[0].p):0;
    // A landing or adjacent sweep strikes the common strip, not the
    // midpoint of the union (which can miss the narrower key).
    const takeover=takeoverGrip(useClaims);
    const sweep=useClaims.every(c=>c.s.subPrimitive==='sweep'&&c.start===useClaims[0].start);
    const palmHead=palm&&!flickPlan&&use.some(s=>s.c.n.kind==='hold')&&use.some(s=>s.c.n.kind==='tap')&&
      use.every(s=>s.c.start===use[0].c.start)&&gap<0;
    const shared=(takeover||sweep||palmHead)&&use.length>1&&gap<=spread&&use.every(s=>s.c.n.contactX==null);
    let center=(l+r)/2+singleOffset;
    // Stacked TAP + SLIDE heads can describe the same two adjacent strips
    // four times. Keep each claim and judge tick, but place one palm across
    // the seam. Follow it as the ribbons move, until either hand relays.
    const split=Math.max(...use.map(({c})=>c.n.l));
    const first=use[0].c;
    const pairedGrip=use.length===uniq.length&&use.length>=2&&ids.length>=2&&
      split>Math.min(...use.map(({c})=>c.n.l))&&use.every(({c})=>
        (c.n.l===split||c.n.r+1===split)&&['tap','slide','hold'].includes(c.n.kind)&&
        c.n.ms===lead.ms&&c.start===first.start&&c.start===frame(c.n.ms)&&
        c.s.primitive==='PALM_JOIN'&&c.s.hand===h&&c.n.contactX==null&&!placedSlide(c.n)&&
        !c.n.holdBodyPosture&&c.s.row===first.s.row&&c.ids.length===ids.length);
    if(pairedGrip){
      const covers=x=>use.every(({nl,nr})=>ids.some(i=>{
        const pad=x+direction*(off[i]-meanOff);
        return pad>=nl+.08&&pad<=nr-.08;
      }));
      const seam=(Math.max(...use.map(s=>s.nl))+Math.min(...use.map(s=>s.nr)))/2;
      if((!covers(center)||use.some(({c})=>groundLong(c.n)))&&covers(seam))center=seam;
    }
    // The tap stacked on a very short slide must use the same strip
    // as the tail, even when it wins ownership of the merged stroke.
    for(const {c,p} of use)if(c.n.kind==='slide'&&c.n.endMs-c.n.ms<dt&&c.n.contactX==null){
      const [a,b]=spanAt(p,c.n.endMs);
      const lo=Math.max(a,...use.map(s=>s.nl)),hi=Math.min(b,...use.map(s=>s.nr));
      if(lo<hi)center=(lo+hi)/2;
    }
    if(shared){
      const lo=Math.max(...use.map(s=>s.nl)),hi=Math.min(...use.map(s=>s.nr));
      center=(lo+hi)/2;
      if(takeover){
        takeover.catchX??=center;
        center=takeover.catchX;
        if(flickPlan)lead=flickPlan.cur.n;
      }
    }
    for(let j=0;j<ids.length;j++){
      const i=ids[j],tip=tips[i];
      let tx=center;
      if(ids.length>1)tx+=direction*(off[i]-meanOff);
      if(flickPlan){
        const u=clamp((k-flickStart)/flickPlan.frames,0,1);
        tx+=flickPlan.dir*(shared&&takeover?Math.min(1.2,flickPlan.amp):flickPlan.amp)*u;
      }
      const row=useClaims.find(c=>c.ids.includes(i))?.s.row;
      const vDepth=rowDepth(shape,row,i);
      // A chord is one grip, but each pad belongs to the key under it.
      // Giving every digit the last head forces the far side of the palm
      // to reach across the wrist in the diagnostic pass.
      const assigned=(palmHead||pairedGrip)&&use.find(s=>s.c.ids.includes(i)&&tx>=s.nl&&tx<s.nr);
      const owner=assigned||(palm&&!flickPlan?use.reduce((a,b)=>
        Math.max(a.nl-tx,tx-a.nr)<=Math.max(b.nl-tx,tx-b.nr)?a:b):null);
      tip.x[k]=clamp(tx,.04,15.96);tip.v[k]=vDepth;tip.note[k]=owner?.c.n??lead;
    }
    for(let i=0;i<5;i++)if(!ids.includes(i)&&uniq.some(c=>c.ids.includes(i)))tips[i].note[k]=null;
  }
  const refOffAt=(k,i)=>{
    const sh=frameShape[k];
    return !sh||sh==='press'?U_ROOT[i]:POSTURES[sh].off[i];
  };
  // Cut the touch into the completed envelope, including any overlapping
  // hold. A higher surrounding flight needs longer ramps on its own side.
  for(const {n,start,up,down} of dips){
    const before=z[Math.max(0,start-down)],after=z[Math.min(count-1,start+up)];
    const fall=flightFrames(before).down,rise=flightFrames(after).up;
    let sum=0,num=0;
    for(let i=0;i<5;i++)if(tips[i].note[start]){
      sum+=tips[i].x[start]-direction*refOffAt(start,i);num++;
    }
    const touchX=num?clamp(sum/num,0,16):x[start];
    for(let k=Math.max(0,start-fall);k<=Math.min(count-1,start+rise);k++){
      const u=ease(k<start?(start-k)/fall:(k-start)/rise);
      z[k]=Math.min(z[k],mix(floor,k<start?before:after,u));
      x[k]=mix(touchX,x[k],u);
      air[k]=n;
    }
  }
  const attachedTaps=orderAirContacts(h,notes,x,z,contacts,markRange,
    {claims,tips,shapes:frameShape,mask,air,heldWrist,mines,isEdited,dir:direction});
  const retimedSlides=new Set();
  let prevGround=NaN,catchUp=0;
  for(let k=0;k<count;k++){
    let sum=0,num=0;
    for(let i=0;i<5;i++)if(tips[i].note[k]){sum+=tips[i].x[k]-direction*refOffAt(k,i);num++}
    if(num&&z[k]<=floor+.01){
      const raw=holds[k]?.wrist??heldWrist[k]??clamp(sum/num,0,16);
      const merged=claims[k].length>1||(k>0&&!!suppressed[k-1]&&!suppressed[k]);
      if(merged)catchUp=12;
      // Smooth merged-span handoffs and the frames just after a merge ends.
      // Isolated flicks still travel at their planned wrist speed.
      const grip=claims[k][0];
      const returning=claims[k].length===1&&grip.catchX!=null&&grip.start>frame(grip.n.ms);
      x[k]=catchUp&&!exits.has(k)&&Number.isFinite(prevGround)&&!claims[k].some(c=>c.plan?.ribbon)?
        approach(prevGround,raw,returning?laneStep*.22:undefined):raw;
      // Never let catch-up lag drag a joined grip off a fast ribbon.
      // Leave enough room for the pads, then fit the approach in time.
      if(catchUp&&grip?.n.kind==='slide'&&claims[k].every(c=>c.n===grip.n)&&grip.n.contactX==null&&
         grip.s.primitive==='PALM_JOIN'&&!holds[k]&&heldWrist[k]==null){
        const [l,r]=spanAt(active[grip.n.eventIndex],k*dt);
        let lo=-Infinity,hi=Infinity;
        for(const p of tips)if(p.note[k]===grip.n){
          lo=Math.max(lo,l+.1-p.x[k]);hi=Math.min(hi,r-.1-p.x[k]);
        }
        if(lo<=hi)x[k]=raw+clamp(x[k]-raw,lo,hi);
      }
      // Don't snap to the centre when the return timer expires.
      if(catchUp===1&&Math.abs(x[k]-raw)>laneStep*.9)catchUp++;
      if(catchUp)catchUp--;
      prevGround=x[k];
      // Keep fingertips consistent with the smoothed palm so a merged span
      // cannot yank IK back to an overwritten slide center.
      const shift=x[k]-raw;
      if(heldWrist[k]==null&&Math.abs(shift)>1e-4)for(let i=0;i<5;i++)
        if(tips[i].note[k]&&!placedSlide(tips[i].note[k]))tips[i].x[k]=clamp(tips[i].x[k]+shift,.04,15.96);
    }else{prevGround=NaN;catchUp=0}
  }
  for(const {pad,k,list} of attachedTaps){
    // Re-strike an already occupied pad on the free sensor row. The
    // hand stays planted, and the user can still pin a specific row.
    if(pad.row==='auto'&&k>0&&z[k-1]<=floor+.01&&
       list.some(c=>groundLong(c.n)&&c.start<k&&c.s.row==='auto')&&
       list.every(c=>c.s.row==='auto'&&!c.flick)){
      const fingers=tips.filter(t=>t.note[k]&&t.x[k]>=pad.l&&t.x[k]<pad.r+1);
      const used=(t,lower)=>tips.some(p=>p.note[k-1]&&Math.floor(p.x[k-1])===Math.floor(t.x[k])&&
        (p.v[k-1]>=.5)===lower);
      if(fingers.length&&fingers.every(t=>used(t,t.v[k]>=.5))){
        const free=fingers.find(t=>!used(t,t.v[k]<.5));
        if(free)free.v[k]=free.v[k]<.5?.68:.36;
      }
    }
  }
  sweepExits(exits,claims,tips,x,z);
  const phrases=planPressPhrases(h,{claims,x,air,tips,sharedTaps,suppressed,mask,markRange});
  // Takeoff must continue from the grounded palm/wrist x. AIR centers alone
  // would snap sideways on the first airborne frame.
  const mergedRaises=new Map();
  for(const c of clusters)if(c.items.length>1&&!c.flick&&!c.restrike&&
    c.items.every(i=>i.n.kind==='air'&&!i.lower&&i.start===c.begin))
    mergedRaises.set(c.begin+1,c.up);
  for(let k=1;k<count;k++){
    if(!(z[k-1]<=floor+.01&&z[k]>floor+.01)||!Number.isFinite(x[k-1])||!Number.isFinite(x[k]))continue;
    const shift=x[k-1]-x[k];
    if(Math.abs(shift)<1e-4)continue;
    // The takeoff correction belongs to the ground contact. When several
    // raised keys share one swing, let the wrist reach their shared centre
    // in flight instead of pinning it to the first tap for the whole arc.
    const rise=mergedRaises.get(k);
    for(let j=k;j<count&&z[j]>floor+.01;j++)if(Number.isFinite(x[j]))
      x[j]+=shift*(rise?1-cosine((j-k)/rise):1);
  }
  // Carry the swipe into takeoff, then ease out its lateral offset so
  // the next landing still approaches the intended lane.
  for(const c of clusters)if(c.flick||c.restrike){
    const {begin,land,flick}=c;
    // A connected sweep ends at the AIR lane itself. Compensating its
    // entire travel would pull the wrist back to the inner strip.
    if(flick&&!flick.sweepHits){
      const dx=x[begin]-x[flick.start];
      for(let k=begin+1;k<=land&&z[k]>floor+.01;k++)
        x[k]-=dx*cosine((k-begin)/(c.up+2));
    }
    // A free landing has no pad to aim for. Keep the compensated wrist
    // position instead of snapping back to the AIR's unshifted center.
    if(land<count&&!claims[land].length&&z[land]<=floor+.01)x[land]=x[land-1];
  }
  const flightStep=Math.min(limits.x,Math.sqrt(limits.arm**2-Math.max(IR.up,IR.down)**2))/(IR.pitch*HZ);
  // An upward AIR can be the approach to a far SLIDE. Waiting until
  // the hand is back down leaves too few frames to reach the head.
  // Use the free flight without moving the takeoff or any IR samples.
  for(const c of clusters){
    const {items,begin,land}=c;
    if(c.flick||c.restrike||items.length!==1||begin<0||land>=count)continue;
    const {n,lower}=items[0];
    if(n.kind!=='air'||lower||n.contactX!=null||n.airAction?.motion==='wave')continue;
    const target=n.airAction?.targetX;
    if(target!=null&&Math.abs(target-mid(active[n.eventIndex]))>.01)continue;
    let k=land;
    while(k<count&&k-land<=PREP_FRAMES&&!claims[k].length&&(k===land||!Number.isFinite(x[k])))k++;
    if(k>=count||k-land>PREP_FRAMES||claims[k].length!==1)continue;
    const head=claims[k][0].n;
    if(head.kind!=='slide'||frame(head.ms)!==k||head.hand!==h||z[k]>floor+.01)continue;
    const dx=x[k]-x[begin],dir=n.airAction?.dir??'';
    if(dir.includes('left')&&dx>0||dir.includes('right')&&dx<0)continue;
    if(Math.abs(dx)<=Math.max(1,k-land)*flightStep)continue;
    // A tap can have a short release envelope at takeoff. Any new
    // stroke or sustained grip on the same hand blocks the shortcut.
    if(claims.slice(begin+1,k).some(list=>list.some(o=>o.start>begin||groundLong(o.n))))continue;
    // The first sample may already be several pads into the turn.
    // Aim for the overlap of the head and that first ribbon sample.
    if(head.contactX==null&&!placedSlide(head)&&head.endMs-head.ms>=dt){
      const [l,r]=spanAt(active[head.eventIndex],k*dt);
      const lo=Math.max(head.l,l),hi=Math.min(head.r+1,r);
      if(lo<hi){
        retimedSlides.add(head);
        const shift=(lo+hi-l-r)/2;
        x[k]+=shift;
        for(const p of tips)if(p.note[k]===head)p.x[k]+=shift;
      }
    }
    const required=Math.abs(x[k]-x[begin])/flightStep;
    for(let j=begin+1;j<=land&&j<k;j++)x[j]=travel(x[begin],x[k],k-begin,j-begin,required);
  }
  // If a one-finger ribbon accelerates into an overlapping FLICK,
  // ease toward its leading edge before opening the other fingers.
  for(let k=2*flickFrames;k<count;k++){
    if(claims[k].length!==2)continue;
    const hit=claims[k].find(c=>c.n.kind==='flick'&&c.start===k&&c.s.subPrimitive==='flick');
    if(!hit?.plan||hit.n.contactX!=null||hit.plan.chain||hit.s.hand!==h)continue;
    const grip=claims[k].find(c=>c.n.kind==='slide'&&c.stop===k&&c.s.primitive==='INDEP_PRESS');
    if(!grip||grip.ids.length!==1||!hit.ids.includes(grip.ids[0])||grip.s.hand!==h||
       grip.n.contactX!=null||placedSlide(grip.n)||grip.n.holdBodyPosture)continue;
    const p=active[grip.n.eventIndex],[l,r]=spanAt(p,grip.n.endMs);
    const d=Math.sign(mid(hit.n)-(l+r)/2);
    if(d!==hit.plan.dir||hit.n.l>=r||hit.n.r+1<=l||
       d*((l+r)/2-midSpan(spanAt(p,(k-flickFrames)*dt)))<=laneStep*flickFrames)continue;
    const start=k-2*flickFrames;
    if(claims.slice(start,k).some(list=>list.length!==1||list[0]!==grip))continue;
    const tip=tips[grip.ids[0]];
    retimedSlides.add(grip.n);
    for(let j=start;j<k;j++){
      const [a,b]=spanAt(p,j*dt),room=d>0?b-tip.x[j]:tip.x[j]-a;
      const shift=d*Math.max(0,room-.35)*cosine((j-start)/flickFrames);
      tip.x[j]+=shift;x[j]+=shift;
    }
  }
  // A DOWN or a re-strike can land on a different lane. Give a
  // re-strike room to turn around before the next grounded stroke.
  for(const {items,land,begin,down,restrike} of clusters){
    if(!claims[land]?.length||!(restrike||items.some(i=>(i.lower||i.landing)&&i.land===land)))continue;
    const distance=Math.abs(x[land]-x[land-1]);
    if(!(distance>.01))continue;
    const approachFrames=restrike?PREP_FRAMES+down:down;
    const earliest=Math.max(0,begin,land-Math.max(approachFrames,Math.ceil(2*distance/flightStep)));
    let a=land-1;
    while(a>earliest&&z[a]>floor+.01)a--;
    const required=Math.abs(x[land]-x[a])/flightStep;
    for(let j=a+1;j<land;j++)x[j]=travel(x[a],x[land],land-a,j-a,required);
  }
  // On a quick return to the same side, strike nearer the inside edge of
  // a wide key. Translate the entire joined grip and keep it still through
  // the hold. Chords, explicit offsets and moving targets are constrained.
  for(let k=0;k<count;k++){
    const n=claims[k][0]?.n;
    if(!n||k!==frame(n.ms)||n.hand==='BOTH'||n.contactX!=null||n.holdBodyPosture||
       n.subPrimitive!=='join'||!['tap','hold'].includes(n.kind)||n.r-n.l<3)continue;
    const end=Math.max(frame(n.endMs),k+2);
    if(end>=count||claims.slice(k,end+1).some((list,i)=>list.length!==1||list[0].n!==n||air[k+i]))continue;
    let a=k-1,b=end+1;
    while(a>=0&&!Number.isFinite(x[a]))a--;
    while(b<count&&!Number.isFinite(x[b]))b++;
    if(a<0||b===count||(x[a]-x[k])*(x[b]-x[k])<=0)continue;
    const d=Math.sign(x[b]-x[k]);
    const demand=Math.max(Math.abs(x[a]-x[k])/(k-a),Math.abs(x[b]-x[k])/(b-end));
    // Start using spare width at a quarter of the lateral speed budget
    // and use the whole margin at half speed (before easing).
    const bias=clamp(4*demand/laneStep-1,0,1);
    if(!bias)continue;
    let room=Infinity;
    for(const p of tips)if(p.note[k])room=Math.min(room,d>0?n.r+1-p.x[k]:p.x[k]-n.l);
    const shift=d*bias*clamp(room-.5,0,1.2);
    for(let j=k;j<=end;j++){
      x[j]+=shift;
      for(const p of tips)if(p.note[j])p.x[j]+=shift;
    }
  }
  // Build continuous per-frame hand posture tracks so consecutive strikes lock
  // hand spread/flatness and only morph on real posture changes or long idle.
  const flat=array().fill(POSTURES.rest.flat);
  const off=Array.from({length:5},(_,i)=>array().fill(POSTURES.rest.off[i]));
  const rowV=Array.from({length:5},(_,i)=>array().fill(POSTURES.rest.upperV[i]));
  const press=Array.from({length:5},()=>array());
  const segs=[];
  for(let k=0;k<count;k++){
    let activeCount=0,lowerVotes=0;
    for(let i=0;i<5;i++)if(tips[i].note[k]){
      activeCount++;
      if(tips[i].v[k]>=.55&&i>0&&i<4)lowerVotes++;
    }
    if(activeCount&&z[k]<=floor+.01){
      const sh=frameShape[k]??'join',P=POSTURES[sh];
      const lower=lowerVotes*2>activeCount;
      flat[k]=holds[k]?.flat??P.flat;
      for(let i=0;i<5;i++){
        if(tips[i].note[k]){
          off[i][k]=(tips[i].x[k]-x[k])*direction;
          rowV[i][k]=tips[i].v[k];
          press[i][k]=holds[k]?.press[i]??1;
        }else{
          off[i][k]=heldWrist[k]!=null?REST_OFF[i]:P.off[i];
          rowV[i][k]=lower?P.lowerV[i]:P.upperV[i];
          press[i][k]=0;
        }
      }
      const prevSeg=segs.at(-1);
      if(prevSeg&&prevSeg.end===k-1)prevSeg.end=k;
      else segs.push({start:k,end:k});
    }
  }
  // Open the free finger over its next key before striking. Only alter
  // its hover target, never extend the pressure or move a planted pad.
  for(let k=0;k<count;k++){
    if(heldWrist[k]==null)continue;
    for(let i=0;i<5;i++){
      if(!tips[i].note[k])continue;
      for(const d of [-1,1])for(let j=1;j<9;j++){
        const f=k+d*j;
        if(heldWrist[f]==null||tips[i].note[f])break;
        off[i][f]=mix(off[i][f],off[i][k],cosine(1-j/9));
      }
    }
  }
  if(segs.length){
    const first=segs[0].start;
    for(let k=0;k<first;k++){
      const u=first-k>=PREP_FRAMES?0:cosine(1-(first-k)/PREP_FRAMES);
      flat[k]=mix(POSTURES.rest.flat,flat[first],u);
      for(let i=0;i<5;i++){
        off[i][k]=mix(POSTURES.rest.off[i],off[i][first],u);
        rowV[i][k]=mix(POSTURES.rest.upperV[i],rowV[i][first],u);
      }
    }
    const applyRelease=(kA,g1,shapeA,hasAir)=>{
      if(shapeA==='press'||hasAir)return;
      const amp=Math.min(POSTURES[shapeA].liftCm,.85);
      const len=Math.min(RELEASE_FRAMES,g1-kA);
      if(len<=0)return;
      const fade=Math.max(1,Math.min(8,Math.ceil(len/2)));
      for(let d=1;d<=len;d++){
        const k=kA+d;
        if(z[k]>floor+.01)break;
        z[k]=floor+amp*Math.pow(Math.sin(Math.PI*d/(len+1)),.85);
        const pScale=d<=fade?1-cosine(d/fade):0;
        for(let i=0;i<5;i++)press[i][k]=press[i][kA]*pScale;
      }
    };
    for(let s=0;s<segs.length-1;s++){
      const kA=segs[s].end,kB=segs[s+1].start,g0=kA+1,g1=kB-1,G=g1-g0+1;
      if(G<=0)continue;
      const shapeA=frameShape[kA]??'join',shapeB=frameShape[kB]??'join';
      let hasAir=false;
      for(let k=g0;k<=g1;k++)if(z[k]>floor+.01){hasAir=true;break}
      if(G<=IDLE_TIMEOUT){
        const lockedA=shapeA!=='press',lockedB=shapeB!=='press';
        const ampA=POSTURES[shapeA].liftCm,ampB=POSTURES[shapeB].liftCm;
        const liftScale=clamp((G*dt)/160,.18,1);
        for(let k=g0;k<=g1;k++){
          const lin=(k-kA)/(kB-kA),u=cosine(lin);
          flat[k]=mix(flat[kA],flat[kB],u);
          for(let i=0;i<5;i++){
            off[i][k]=mix(off[i][kA],off[i][kB],u);
            rowV[i][k]=mix(rowV[i][kA],rowV[i][kB],u);
          }
          if(lockedA&&lockedB){
            if(!hasAir){
              const amp=mix(ampA,ampB,u)*liftScale;
              z[k]=floor+amp*Math.pow(Math.sin(Math.PI*lin),.85);
              for(let i=0;i<5;i++){
                if(press[i][kA]&&press[i][kB])press[i][k]=1;
                else if(press[i][kA]||press[i][kB])press[i][k]=mix(press[i][kA],press[i][kB],u);
              }
            }
          }else if((lockedA||lockedB)&&!hasAir){
            const amp=mix(ampA,ampB,u)*liftScale;
            if(amp>0)z[k]=floor+amp*Math.pow(Math.sin(Math.PI*lin),.85);
            if(lockedA){
              const pScale=lin<.5?1-cosine(lin*2):0;
              for(let i=0;i<5;i++)press[i][k]=press[i][kA]*pScale;
            }
          }
        }
      }else{
        applyRelease(kA,g1,shapeA,hasAir);
        for(let k=g0;k<=g1;k++){
          const uRest=cosine(clamp((k-(kA+IDLE_HOLD))/RELAX_FRAMES,0,1));
          const uPrep=k<=kB-PREP_FRAMES?0:cosine(1-(kB-k)/PREP_FRAMES);
          const curFlat=mix(flat[kA],POSTURES.rest.flat,uRest);
          flat[k]=mix(curFlat,flat[kB],uPrep);
          for(let i=0;i<5;i++){
            const curOff=mix(off[i][kA],POSTURES.rest.off[i],uRest);
            const curV=mix(rowV[i][kA],POSTURES.rest.upperV[i],uRest);
            off[i][k]=mix(curOff,off[i][kB],uPrep);
            rowV[i][k]=mix(curV,rowV[i][kB],uPrep);
          }
        }
      }
    }
    const kLast=segs.at(-1).end;
    if(kLast<count-1){
      const shapeLast=frameShape[kLast]??'join';
      let hasAir=false;
      for(let k=kLast+1;k<Math.min(count,kLast+RELEASE_FRAMES+1);k++)if(z[k]>floor+.01){hasAir=true;break}
      applyRelease(kLast,count-1,shapeLast,hasAir);
      for(let k=kLast+1;k<count;k++){
        const uRest=cosine(clamp((k-(kLast+IDLE_HOLD))/RELAX_FRAMES,0,1));
        flat[k]=mix(flat[kLast],POSTURES.rest.flat,uRest);
        for(let i=0;i<5;i++){
          off[i][k]=mix(off[i][kLast],POSTURES.rest.off[i],uRest);
          rowV[i][k]=mix(rowV[i][kLast],POSTURES.rest.upperV[i],uRest);
        }
      }
    }
  }
  // The wrist rolls up over the planted fingers for the last one or two
  // samples. Solve the extra reach with rigid IK, then relax the grip
  // during ascent. Waiting to move the wrist until release would require
  // exceeding IR.up to reach the beam after a landing.
  const extension=[];
  for(const {flick,begin,roll,land,up} of clusters)if(flick){
    for(let k=begin-roll+1;k<Math.min(count,land,begin+up);k++){
      const u=Math.max(0,(k-begin)/up);
      const reach=Math.min(k-begin+roll,roll)*riseStep*(1-cosine(u));
      if(k<=begin)z[k]=floor+reach;
      // Relax the splayed hand as the wrist rolls into the curtain.
      if(palmFlicks[begin]&&k>begin)flat[k]=mix(flat[k],POSTURES.join.flat,cosine(Math.min(1,2*u)));
      extension[k]={begin,reach:reach/IR.zScale,pressure:1-u};
    }
  }
  return {x,z,v,tips,air,released,retimedSlides,bends,holds,entries,palmFlicks,flat,off,rowV,press,extension,shape:frameShape,pressStarts:phrases.starts,pressEnds:phrases.ends};
}

// Two flattened grips on converging ribbons can have overlapping thumbs
// long before their wrists meet. Draw the thumb in, narrow the fan and
// keep the palms on opposite sides of the shared strip.
function separatePalms(L,R,k,active){
  if(!(L.holds[k]?.blend>=.5&&R.holds[k]?.blend>=.5)||L.x[k]>R.x[k])return;
  if([L,R].some(t=>t.tips.some(p=>p.note[k]?.kind!=='slide'||p.note[k].contactX!=null||placedSlide(p.note[k]))))return;
  const overlap=L.tips[0].x[k]-R.tips[0].x[k]+.48;
  if(overlap<=0)return;
  // Both inner pads must still reach their own ribbon after separation.
  const [left]=spanAt(active[L.tips[0].note[k].eventIndex],k*dt);
  const [,right]=spanAt(active[R.tips[0].note[k].eventIndex],k*dt);
  if(L.tips[0].x[k]-overlap/2<left||R.tips[0].x[k]+overlap/2>=right)return;
  const u=clamp(overlap/2.6,0,1);
  for(const [t,d] of [[L,-1],[R,1]]){
    const old=t.tips[0].x[k],edge=old+d*overlap/2;
    const thumb=mix((t.x[k]-old)*d,1.24,u);
    t.x[k]=edge+d*thumb;
    for(let i=0;i<5;i++){
      const p=t.tips[i],distance=(p.x[k]-old)*d;
      p.x[k]=edge+d*mix(distance,i*.54,u);
    }
  }
}

// A free wide FLICK can start off-centre beside a grip that has not
// lifted yet. Translate the whole stroke, never just the colliding frame:
// the distance and direction of the swipe must survive the handoff.
function separateSwipes(t,other,d,active){
  const tips=t.tips;
  for(let k=0;k<t.x.length;k++){
    const n=tips.find(p=>p.note[k]?.kind==='flick')?.note[k];
    if(!n||n.hand==='BOTH'||n.r-n.l+1<8||n.contactX!=null||n.crossIntent!=='auto')continue;
    let end=k,room=Infinity,offset=0;
    while(end<t.x.length&&tips.some(p=>p.note[end]===n)){
      const pressed=tips.filter(p=>p.note[end]);
      if(t.holds[end]||pressed.some(p=>p.note[end]!==n)){room=0;break}
      for(const p of pressed)room=Math.min(room,d<0?p.x[end]-n.l:n.r+1-p.x[end]);
      const adjacent=other.tips.filter(p=>p.note[end]&&groundLong(p.note[end]));
      if(adjacent.length&&other.z[end]<=floor+.01&&t.z[end]<=floor+.01){
        const wrist=d*(t.x[end]-other.x[end]);
        if(wrist>=-.5){
          offset=Math.max(offset,1.9-wrist);
          for(const p of pressed)for(const q of adjacent){
            const gap=d*(p.x[end]-q.x[end]);
            if(Math.abs(gap)<1.6)offset=Math.max(offset,.6-gap);
          }
        }
      }
      end++;
    }
    const move=Math.min(offset,room-.15);
    if(move>.001){
      // Blend into the approach and the returning grip. A ribbon that
      // follows the flick may be narrower, so stay within its free width.
      for(const step of [-1,1]){
        for(let j=step<0?k-1:k;j>=0&&j<t.x.length;j+=step){
          const dist=Math.max(0,k-j,j-end+1);
          if(dist>=12||!Number.isFinite(t.x[j])||t.holds[j])break;
          let delta=move*cosine(1-dist/12);
          if(dist)for(const p of tips){
            const q=p.note[j];
            if(!q)continue;
            if(q.kind!=='slide'||q.contactX!=null||placedSlide(q)){delta=0;break}
            const [l,r]=spanAt(active[q.eventIndex],j*dt);
            delta=Math.min(delta,(d<0?p.x[j]-l:r-p.x[j])-.1);
          }
          if(delta<=0)break;
          t.x[j]+=d*delta;
          for(const p of tips)if(p.note[j])p.x[j]+=d*delta;
        }
      }
    }
    k=Math.max(k,end-1);
  }
}

// Use the free width of each ribbon to make room for the arriving hand
// without lifting either contact. Keep the approach order at a tie.
function separateGrips({L,R},active){
  const n=L.x.length,offset=new Float32Array(n);
  const grip=(t,k)=>t.tips.find(p=>p.note[k]&&groundLong(p.note[k]))?.note[k];
  for(let k=0;k<n;k++){
    separatePalms(L,R,k,active);
    if(!Number.isFinite(L.x[k]+R.x[k]))continue;
    const a=grip(L,k),b=grip(R,k);
    if(!a||!b||L.holds[k]||R.holds[k]||a.kind!=='slide'&&b.kind!=='slide')continue;
    const left=spanAt(active[a.eventIndex],k*dt),right=spanAt(active[b.eventIndex],k*dt);
    // Keep a held chord stationary. A fast single-finger slide can
    // lag behind the ribbon after its stacked head. Bring the digit
    // inside the strip first, then use its spare width for clearance.
    if(a.kind==='hold'&&b.subPrimitive==='press'||b.kind==='hold'&&a.subPrimitive==='press'){
      const d=a.kind==='hold'?1:-1,slide=d>0?R:L,pads=slide.tips.filter(p=>p.note[k]);
      if(pads.length!==1)continue;
      const p=pads[0],note=p.note[k];
      if(note.contactX!=null||placedSlide(note))continue;
      const [l,r]=d>0?right:left;
      const lag=clamp(p.x[k],l+.1,r-.1)-p.x[k];
      if(lag)slide.retimedSlides.add(note);
      const room=d>0?r-p.x[k]:p.x[k]-l;
      const overlap=left[0]<=right[1]&&right[0]<=left[1];
      const free=overlap&&note.crossIntent==='auto'&&Math.abs(L.x[k]-R.x[k])<2.4;
      const dx=lag||(free?d*Math.max(0,Math.min(room-.35,2.4-(R.x[k]-L.x[k]))):0);
      slide.x[k]+=dx;p.x[k]+=dx;
      continue;
    }
    if(Math.abs(L.x[k]-R.x[k])>=2.4||left[0]>right[1]||right[0]>left[1])continue;
    const order=Math.sign(midSpan(right)-midSpan(left))||Math.sign(offset[k])||1;
    const shift=order*(2.4-order*(R.x[k]-L.x[k]))/2;
    for(let j=Math.max(0,k-10);j<=Math.min(n-1,k+10);j++){
      const value=shift*cosine(1-Math.abs(k-j)/10);
      if(Math.abs(value)>Math.abs(offset[j]))offset[j]=value;
    }
  }
  for(const [t,d] of [[L,-1],[R,1]])for(let k=0;k<n;k++){
    if(!offset[k]||!Number.isFinite(t.x[k])||t.z[k]>floor+.01||t.holds[k])continue;
    let shift=d*offset[k];
    for(const p of t.tips){
      const note=p.note[k];
      if(!note)continue;
      if(!groundLong(note)||note.contactX!=null||placedSlide(note)){shift=0;break}
      const [l,r]=spanAt(active[note.eventIndex],k*dt);
      const room=shift<0?p.x[k]-l:r-p.x[k];
      shift=Math.sign(shift)*Math.min(Math.abs(shift),Math.max(0,room-.1));
    }
    t.x[k]+=shift;
    for(const p of t.tips)if(p.note[k])p.x[k]+=shift;
    // Continue the space between the hands through takeoff. Otherwise
    // smoothing over the first airborne samples pulls the wrists back
    // together on the final contact of converging slides.
    if(shift&&t.air[k]&&t.z[k]<=floor+.01)for(let j=k+1;j<n&&j<k+10&&t.z[j]>floor+.01;j++)
      t.x[j]+=shift*cosine(1-(j-k)/10);
  }
}
const midSpan=([l,r])=>(l+r)/2;

// Integral of a cosine acceleration ramp, cruise, and symmetric braking.
// Long ramps soften turns. Shorten the ramp when the travel needs more
// cruise time, without clipping the endpoint or delaying the strike.
function travel(a,b,frames,i,required=Math.abs(b-a)/(laneStep*.995)){
  const ramp=clamp(1-required/frames,.001,.46);
  const u=Math.min(i,frames-i)/frames;
  const s=(u<ramp?(u-ramp/Math.PI*Math.sin(Math.PI*u/ramp))/2:u-ramp/2)/(1-ramp);
  return mix(a,b,i*2<=frames?s:1-s);
}
function stageHand(t,h){
  const {x,z}=t,n=x.length;
  const neutral=h==='L'?4:12;
  const idle=new Uint8Array(n);
  for(let k=0;k<n;){
    if(Number.isFinite(x[k])){k++;continue}
    const a=k-1;
    while(k<n&&!Number.isFinite(x[k]))k++;
    const b=k,gap=b-a;
    // At a chart boundary there is no obligation to rush from or back to
    // neutral. A short pickup starts ready, a short tail stays in place.
    const from=a>=0?x[a]:gap<=IDLE_TIMEOUT&&b<n?x[b]:neutral;
    const to=b<n?x[b]:gap<=IDLE_TIMEOUT?from:neutral;
    const stage=mix(neutral,(from+to)/2,.45);
    // Settle near neutral during long breaks and start the approach well
    // before the hit. Never spend a whole break drifting across the deck.
    const approach=Math.min(Math.ceil(950/dt),Math.floor(gap*.6));
    const settle=Math.min(Math.ceil(600/dt),gap-approach);
    // Settle ahead of a finger run when there is time to spare. Reserve
    // at least half the gap and enough time for a gentle eased approach.
    const spare=Math.max(0,gap-Math.ceil(4*Math.abs(to-from)/laneStep));
    // Let the last independent finger release before moving the wrist,
    // only when the next approach still has ample travel time.
    const delay=t.pressEnds.has(a)&&!t.pressStarts.has(b)?Math.min(4,spare,gap-1):0;
    const move=t.pressStarts.has(b)?gap-Math.min(PREP_FRAMES,Math.floor(gap/2),spare):gap-delay;
    for(let j=a+1;j<b;j++){
      const d=Math.min(a<0?Infinity:j-a,b===n?Infinity:b-j);
      idle[j]=Math.min(255,d);
      if(gap<=IDLE_TIMEOUT)x[j]=travel(from,to,move,clamp(j-a-delay,0,move));
      else if(j<a+settle)x[j]=travel(from,stage,settle,j-a);
      else if(j>b-approach)x[j]=travel(stage,to,approach,j-b+approach);
      else x[j]=stage;
      const hover=gap>IDLE_TIMEOUT?1.65*cosine(d/12):.35*cosine(d/6);
      z[j]=Math.max(z[j],floor+hover);
    }
  }
  // Round wrist corners over neighbouring samples. Keep the labelled
  // pads fixed, using only a small amount of finger reach at contacts.
  const path=x.slice();
  for(let k=2;k<n-2;k++){
    const mean=(path[k-2]+2*path[k-1]+3*path[k]+2*path[k+1]+path[k+2])/9;
    if(Math.abs(mean-path[k])<.001)continue;
    let target=mean;
    if(!idle[k])for(let i=0;i<5;i++){
      const p=t.tips[i];
      if(!p.note[k])continue;
      const root=p.x[k]-sign(h)*U_ROOT[i];
      // Never move an already extended finger farther out of reach.
      target=clamp(target,Math.min(path[k],root-ABD_CAP[i]),Math.max(path[k],root+ABD_CAP[i]));
    }
    x[k]=target;
  }
  return idle;
}
// Plan depth for whole stretches of slider contact on each hand. The
// opposite hand can enter and leave several times during a single HOLD.
// Reassigning just the intersecting frames would create extra presses.
function contactRuns(t,mask,anchors){
  const runs=[],at=new Array(t.x.length);
  let run;
  for(let k=0;k<at.length;k++){
    if(t.z[k]>floor+.01||!t.tips.some(p=>p.note[k])){run=null;continue}
    if(!run){
      run={start:k,locked:0,side:0,blocked:false,thumb:false};
      runs.push(run);
    }
    at[k]=run;run.end=k;
    if(mask[k]!==1)run.blocked=true;
    if(t.holds[k])run.palm=true;
    if(t.tips[0].note[k])run.thumb=true;
    for(const p of t.tips){
      const n=p.note[k];
      if(!n)continue;
      if(n.primitive==='LOCKED_RUB'||n.primitive==='SWEEP_BLADE'&&n.kind!=='flick'||
         n.contactX!=null)run.blocked=true;
      if(placedSlide(n)||n.hand==='BOTH'||n.subPrimitive==='palm')run.splayed=true;
      const row=n.slideRelays?.find(s=>frame(s.startMs)<=k&&k<=frame(s.endMs))?.row??n.row;
      if(row==='both')run.blocked=true;
      if(row==='upper'||row==='lower'){
        const locked=row==='upper'?-1:1;
        if(run.locked&&run.locked!==locked)run.blocked=true;
        run.locked=locked;
      }
    }
  }
  for(const [i,r] of runs.entries()){
    const a=runs[i-1],b=runs[i+1];
    r.before=a?Math.min(8,r.start-a.end):8;
    r.after=b?Math.min(8,b.start-r.end):8;
    if(Math.min(r.before,r.after)<5||anchors.some(p=>p.ms>=r.start*dt-120&&p.ms<=r.end*dt+120))r.blocked=true;
  }
  return {runs,at};
}

function splitRows({L,R},masks,anchors){
  const left=contactRuns(L,masks.L,anchors.L),right=contactRuns(R,masks.R,anchors.R);
  for(let k=0;k<L.x.length;k++){
    const a=left.at[k],b=right.at[k];
    if(!a||!b||a.blocked||b.blocked||a.side&&b.side)continue;
    if((a.palm||b.palm)&&!a.splayed&&!b.splayed)continue;
    const l=a.locked||a.side,r=b.locked||b.side;
    if(l&&r&&l===r)continue;
    if(Math.abs(L.x[k]-R.x[k])>=1.55&&!L.tips.some(p=>p.note[k]&&R.tips.some(q=>
       q.note[k]&&Math.abs(p.x[k]-q.x[k])<.45)))continue;
    // Give a splayed thumb space toward the back of the deck.
    a.side=l||-r||(b.thumb&&!a.thumb?1:-1);
    b.side=-a.side;
  }
  for(const [t,{runs}] of [[L,left],[R,right]]){
    const depth=new Float32Array(t.x.length);
    t.splitRow=new Int8Array(t.x.length);
    for(const {start,end,before,after,side,thumb} of runs){
      if(!side)continue;
      for(let j=Math.max(0,start-before);j<=Math.min(depth.length-1,end+after);j++){
        const u=cosine(1-Math.max((start-j)/before,(j-end)/after));
        // A lowered thumb extends farther back than the other fingers.
        depth[j]+=(side>0&&thumb ? .20 : side*.315)*u;
        if(j<start||j>end)continue;
        t.splitRow[j]=side;
        const rock=t.v[j]+depth[j]-.62;
        for(const p of t.tips)if(p.note[j]){
          const v=p.v[j]+rock;
          p.v[j]=(side<0?clamp(v,.12,.32):clamp(v,.76,.87))-rock;
        }
      }
    }
    for(let k=0;k<depth.length;k++)t.v[k]+=depth[k];
  }
}
// During a sharp turn the next strip can be several lanes away in
// one sample. Prepare along the current ribbon's edge. The inner pad
// keeps the grip while the outer pad of a joined pair leads the turn.
function prepareBends(t,d,active){
  for(let k=1;k<t.bends.length;k++){
    const n=t.bends[k];
    if(!n||t.bends[k-1]||n.contactX!=null||placedSlide(n))continue;
    const ribbon=active[n.eventIndex],[l,r]=spanAt(ribbon,(k-1)*dt);
    if(d*(midSpan(spanAt(ribbon,k*dt))-(l+r)/2)<=r-l)continue;
    const pads=t.tips.filter(p=>p.note[k-1]===n);
    if(!pads.length||pads.length>2||t.tips.some(p=>p.note[k-1]&&p.note[k-1]!==n))continue;
    const edge=d>0?r-.06:l+.06;
    for(let j=k-1;j>=Math.max(0,k-6);j--){
      if(pads.some(p=>p.note[j]!==n)||t.tips.some(p=>p.note[j]&&p.note[j]!==n))break;
      const [a,b]=spanAt(ribbon,j*dt);
      if(edge<a||edge>b)break;
      const u=cosine(1-(k-1-j)/6);
      const dx=(edge-pads[0].x[j])*u;
      t.x[j]+=dx;
      for(const p of pads)p.x[j]+=dx;
      if(pads.length===2)pads[1].x[j]+=d*.55*u;
    }
  }
}
function planClearance(tracks,active){
  const {L,R}=tracks,n=L.x.length;
  separateGrips(tracks,active);
  prepareBends(L,-1,active);
  prepareBends(R,1,active);
  separateSwipes(L,R,-1,active);
  separateSwipes(R,L,1,active);
  const left=stageHand(L,'L'),right=stageHand(R,'R');
  // The hand with more free time passes above the working hand. Spread
  // clearance in time so the lift anticipates the crossing even at speed.
  for(let k=0;k<n;k++){
    if(!left[k]&&!right[k])continue;
    const distance=Math.abs(L.x[k]-R.x[k]);
    if(distance>=4)continue;
    const liftLeft=left[k]>right[k],t=liftLeft?L:R,idle=liftLeft?left:right;
    const height=5.2*cosine((4-distance)/1.8);
    for(let j=Math.max(0,k-10);j<=Math.min(n-1,k+10);j++){
      if(!idle[j])continue;
      const u=Math.min(idle[j]/7,1-Math.abs(k-j)/10);
      t.z[j]=Math.max(t.z[j],floor+height*cosine(u));
    }
  }

  for(const h of ['L','R'])fitTravel(tracks[h],sign(h),active);
}

// Bound the planned path from both directions. The upper and lower
// envelopes coincide wherever the requested motion already fits. Their
// midpoint shares excess travel between the approach and the departure,
// without a late catch-up snap. Leave fixed contacts and anchors literal.
function fitTravel(t,dir,active){
  const {x,z,v,tips}=t,n=x.length;
  const lo=Float64Array.from(x),hi=lo.slice();
  function extend(k,j){
    const vz=(z[k]-z[j])*HZ,vy=(v[k]-v[j])*IR.depth*HZ;
    const step=.99*Math.min(limits.x,Math.sqrt(Math.max(0,limits.arm**2-vz*vz-vy*vy)))/(IR.pitch*HZ);
    lo[k]=Math.min(lo[k],lo[j]+step);
    hi[k]=Math.max(hi[k],hi[j]-step);
  }
  for(let k=1;k<n;k++)extend(k,k-1);
  for(let k=n-2;k>=0;k--)extend(k,k+1);
  // Round the entry and exit of each corrected run. Project an abrupt
  // corner towards its neighbours, leaving steady travel untouched.
  const path=x.slice(),corners=[];
  const turn=.98*limits.armDxChange/(IR.pitch*HZ);
  for(let k=0;k<n;k++)if(lo[k]!==hi[k]||t.bends[k]){
    path[k]=(lo[k]+hi[k])/2;
    // Include the release and braking frames after a fast ribbon exit.
    const radius=tips.some(p=>t.retimedSlides.has(p.note[k]))?2*flickFrames:4;
    for(let j=Math.max(1,k-radius);j<=Math.min(n-2,k+radius);j++)
      if(!corners.length||j>corners.at(-1))corners.push(j);
  }
  for(let pass=0;pass<6;pass++)for(const k of corners){
    const mid=(path[k-1]+path[k+1])/2;
    path[k]=clamp(path[k],mid-turn/2,mid+turn/2);
  }
  for(let k=0;k<n;k++){
    if(path[k]!==x[k]){
      let target=path[k];
      // Do not make an impossible jump seem feasible by pulling a hand
      // off its key. Keep a planted digit within reach of the near edge.
      for(let i=0;i<5;i++){
        const note=tips[i].note[k];
        if(!note)continue;
        if(note.contactX!=null){target=x[k];break}
        if(!t.press[i][k]||frame(note.ms)>k||flickStroke(note)||t.holds[k])continue;
        const [l,r]=spanAt(active[note.eventIndex],k*dt);
        let left=l+.1-dir*U_ROOT[i]-ABD_CAP[i],right=r-.1-dir*U_ROOT[i]+ABD_CAP[i];
        // A joined grip only needs one of its pads inside the ribbon.
        if(note.primitive==='PALM_JOIN')for(let j=0;j<5;j++)if(tips[j].note[k]===note){
          left=Math.min(left,l+.1-dir*U_ROOT[j]-ABD_CAP[j]);
          right=Math.max(right,r-.1-dir*U_ROOT[j]+ABD_CAP[j]);
        }
        target=clamp(target,Math.min(x[k],left),Math.max(x[k],right));
      }
      x[k]=target;
    }
    for(let i=0;i<5;i++){
      const tip=tips[i],note=tip.note[k];
      if(!note||note.contactX!=null)continue;
      const root=x[k]+dir*U_ROOT[i];
      tip.x[k]=clamp(tip.x[k],root-ABD_CAP[i],root+ABD_CAP[i]);
    }
  }
  // Retiming just the wrist would leave the old centre-to-centre jump
  // in the fingers. Share it over adjacent frames of the same joined
  // slide, respecting both fingertip travel and motion relative to MCP.
  const maxStep=limits.tip/(IR.pitch*HZ),relative=limits.relX/(IR.pitch*HZ);
  for(const [digit,p] of tips.entries()){
    for(const d of [1,-1])for(let i=0;i<corners.length;i++){
      const k=corners[d===1?i:corners.length-1-i],j=k-d,note=p.note[k];
      const prev=p.note[j],bend=t.bends[k]??t.bends[j];
      if(!note||!prev||note.contactX!=null||prev.contactX!=null||t.holds[k]||t.holds[j])continue;
      const transfer=bend&&(note===bend||t.bends[k]===bend)&&(prev===bend||t.bends[j]===bend);
      if(!transfer&&(note.kind!=='slide'||prev!==note))continue;
      const retimed=t.retimedSlides.has(note);
      if(!transfer&&!retimed&&note.primitive!=='PALM_JOIN')continue;
      // Include motion across the panel as the hand opens and closes.
      const depth=(p.v[k]+v[k]-p.v[j]-v[j])*IR.depth*HZ;
      const step=transfer?Math.sqrt(Math.max(0,(.98*limits.tip)**2-depth**2))/(IR.pitch*HZ):
        retimed?maxStep*.97:maxStep;
      const dx=x[k]-x[j],root=x[k]+dir*U_ROOT[digit];
      const left=Math.max(root-ABD_CAP[digit],p.x[j]+Math.max(-step,dx-relative));
      const right=Math.min(root+ABD_CAP[digit],p.x[j]+Math.min(step,dx+relative));
      if(left<=right)p.x[k]=clamp(p.x[k],left,right);
    }
  }
}

// Evaluate one chain for collision candidates without building an entire pose.
function digit(dir,i,track,k,x,rock,lift){
  const tip=track.tips[i],n=tip.note[k];
  // Solve at a fixed origin to avoid the IK module's absolute 6-lane height cap.
  const root={x:dir*U_ROOT[i],deckV:1.04+V_ROOT[i]/3,z:1.82+(i ? .33 : .28),p:-.075};
  const p=n?track.press[i][k]:(lift>.014?track.press[i][k]:0);
  const roll=track.extension[k];
  const extension=roll&&tip.note[roll.begin]?Math.min(lift,roll.reach):0;
  const target={x:n?tip.x[k]-x:dir*track.off[i][k],v:n?tip.v[k]:track.rowV[i][k],
    pressure:extension?roll.pressure:p,isAir:!extension&&lift>.8,overhang:true,rebound:-extension};
  const chain=solveRigidDigitChain(i,root,target,track.flat[k],1.82,0);
  for(const name of ['mcp','pip','dip','tip']){
    const q=chain[name];q.x+=x;q.deckV+=rock;q.z+=lift-1.82;
  }
  // Remove sub-ulp IK roundoff at a fully pressed fingertip.
  chain.tip.z=Math.max(0,chain.tip.z);
  return chain;
}
function rigid(h,b,t,k,xBody){
  const dir=sign(h),{x,zCm,deckV}=b,rock=deckV-.62,lift=Math.max(0,zCm/IR.zScale-.30);
  const y=1.04+rock,z=Math.max(.30,zCm/IR.zScale),isAir=lift-(t.extension[k]?.reach??0)>.8;
  const joint=(x,deckV,z,p)=>({x,deckV,z,p});
  const air=t.air[k],hold=t.holds[k],flattened=hold?.blend>=.5&&!isAir;
  let current=air;
  const fingers=t.tips.map((tip,i)=>{
    const n=tip.note[k],pressure=n?t.press[i][k]:0;
    if(n&&!isAir)current=n;
    const chain=digit(dir,i,t,k,x,rock,lift);
    const pressed=onDeck(chain);
    return {...chain,id:h+(i+1),num:i+1,nameCn:'拇食中无小'[i],fullCn:(h==='L'?'左':'右')+'拇食中无小'[i],
      pressure,pressed,holding:!!(pressed&&n?.endMs>n?.ms),role:n?.kind.toUpperCase()??(isAir?'AIR':'IDLE'),
      control:flattened?'palm':n?.subPrimitive??null,unit:null,targetLane:n?tip.x[k]:null,laneSpan:n?[n.l,n.r+1]:null,noteId:n?.noteId??air?.noteId??null};
  });
  const swipe=t.palmFlicks[k];
  if(swipe)current=swipe;
  const name=swipe?gestures.SWEEP_BLADE.palm_flick:flattened?(hold.wide?'宽掌按住':'铺掌按住'):current?gestures[current.primitive][current.subPrimitive]:isAir?'抬手':'悬停';
  const hand={hand:h,palm:joint(x,y+.14/3,z,-.1),wrist:joint(x,y+.66,z+.06,-.18),
    elbow:joint(mix(xBody+dir*2.78,x,.46)+dir*.96,3.12,.82+.48*lift,-.4),
    shoulder:joint(xBody+dir*2.78,3.45,1.32+.12*lift,-.62),deckV,anchored:!!b.anchored,
    yawRad:0,swipe:current?.kind==='flick',glide:current?.primitive==='SWEEP_BLADE',technique:flattened?'PALM_JOIN':current?.primitive??'IDLE',
    isAir,airDir:air?.airAction?.dir??null,control:flattened?'palm':current?.subPrimitive??null,activeSummaryCn:name,
    isMultiFingerActive:fingers.filter(f=>f.pressed).length>1,fingers};
  Object.assign(hand,sampleHand(hand,IR));
  if(t.splitRow?.[k]&&!b.anchored)hand.splitRow=t.splitRow[k];
  if(swipe)Object.assign(hand,{posture:'wide_palm',swipe:true,control:'palm_flick'});
  if(hold){
    hand.palmBlend=hold.blend;
    hand.posture=t.shape[k];
    const down=fingers.filter(f=>f.pressed);
    if(flattened&&down.length>=3&&lift<=.012){
      // Width is bounded by the actual, anchored IK footprint.
      hand.palmSpan=[Math.max(0,Math.min(...down.map(f=>f.tip.x))-.80),
        Math.min(16,Math.max(...down.map(f=>f.tip.x))+.80)];
    }
  }
  hand.airPhase=hand.contact?'触板':hand.irMask?'滞空':isAir?(t.z[k]>t.z[k-1]?'上升':'回落'):'悬停';
  return hand;
}
function blendJoint(a,b,u,floorZ=false){
  const z=mix(a.z,b.z,u);
  return {x:mix(a.x,b.x,u),deckV:mix(a.deckV,b.deckV,u),z:floorZ?Math.max(0,z):z,p:mix(a.p??0,b.p??0,u)};
}
function blendHand(raw,syn,u,t,k,bridge){
  const pick=u>=.5?syn:raw;
  const rawDeckV=raw.deckV??(raw.wrist.deckV-1.08);
  const deckV=bridge?.deckV??mix(rawDeckV,syn.deckV,u);
  const palm=blendJoint(raw.palm,syn.palm,u);
  const wrist=blendJoint(raw.wrist,syn.wrist,u);
  const elbow=blendJoint(raw.elbow,syn.elbow,u);
  const shoulder=blendJoint(raw.shoulder,syn.shoulder,u);
  // Blend articulation in wrist-local coordinates on a retimed transfer.
  const dx=bridge?bridge.x-wrist.x:0,dz=bridge?bridge.zCm/IR.zScale-palm.z:0;
  const dv=deckV-mix(rawDeckV,syn.deckV,u);
  function translate(q){
    q.x+=dx;q.deckV+=dv;q.z=Math.max(0,q.z+dz);
  }
  if(bridge){translate(palm);translate(wrist)}
  const fingers=syn.fingers.map((sf,i)=>{
    const rf=raw.fingers[i],pf=u>=.5?sf:rf;
    const mcp=blendJoint(rf.mcp,sf.mcp,u),pip=blendJoint(rf.pip,sf.pip,u);
    const dip=blendJoint(rf.dip,sf.dip,u),tip=blendJoint(rf.tip,sf.tip,u,true);
    if(bridge){translate(mcp);translate(pip);translate(dip);translate(tip)}
    const pressure=mix(rf.pressure??0,sf.pressure??0,u);
    const f={...pf,mcp,pip,dip,tip,pressure,
      targetLane:rf.targetLane!=null&&sf.targetLane!=null?mix(rf.targetLane,sf.targetLane,u):pf.targetLane};
    f.pressed=onDeck(f);
    f.holding=!!(f.pressed&&pf.holding);
    return f;
  });
  const isAir=palm.z-.30>.8;
  const hand={...pick,palm,wrist,elbow,shoulder,deckV,anchored:false,
    yawRad:mix(raw.yawRad??0,syn.yawRad??0,u),isAir,
    isMultiFingerActive:fingers.filter(f=>f.pressed).length>1,fingers};
  Object.assign(hand,sampleHand(hand,IR));
  hand.airPhase=hand.contact?'触板':hand.irMask?'滞空':isAir?(t.z[k]>t.z[k-1]?'上升':'回落'):'悬停';
  return hand;
}

function bridgeEdits(notes,solver,masks,markRange){
  const edited=new Map(notes.filter(isEdited).map(n=>[n.noteId,n]));
  if(!edited.size)return;
  for(const h of ['L','R']){
    const m=masks[h],barrier=new Uint8Array(m.length),stale=new Set();
    // Source labels may predate the running solver. Check the actual pad
    // owners as well as the saved hand and relay assignment.
    const pads=solver.tracks?.[h]?.pads??[];
    for(const pad of pads)for(let k=0;k<Math.min(m.length,pad.length);k++){
      const n=edited.get(pad[k]?.j?.n?.id);
      if(!n||m[k]===1)continue;
      const owner=n.slideRelays.find(s=>frame(s.startMs)<=k&&k<frame(s.endMs))?.hand??n.hand;
      if(!sides(owner).includes(h)){
        stale.add(n);
        // Pad attack and release may extend beyond the nominal note.
        if(k<frame(n.ms)||k>frame(n.endMs)+5)markRange(h,k,k);
      }
    }
    for(const n of notes){
      const base=n.solverBaseline;
      if(!isEdited(n)){
        for(const s of n.slideRelays.length?n.slideRelays:[n]){
          if(sides(s.hand).includes(h))barrier.fill(1,frame(s.startMs??n.ms),frame(s.endMs)+1);
        }
      }else if(base&&(sides(base.hand).includes(h)||base.slideRelays?.some(s=>sides(s.hand).includes(h)))){
        if(!sides(n.hand).includes(h)||n.slideRelays.length)stale.add(n);
      }
    }
    for(const n of stale)markRange(h,frame(n.ms),frame(n.endMs)+5);
    // A gap between owned strokes is one trajectory. Only return to the
    // solver when an independent unedited stroke actually intervenes.
    let last=-1,initial=true;
    for(let k=0;k<m.length;k++){
      if(m[k]===1){
        if((initial||last>=0)&&k>last+1)m.fill(1,last+1,k);
        last=k;
      }else if(barrier[k]){last=-1;initial=false}
    }
    if(last>=0)m.fill(1,last+1);
  }
}

// A cosine crossfade adds a velocity proportional to the separation of
// the two paths. When that term exceeds the budget, plan the transfer in
// physical space. Preserve ordinary fades and both authored endpoints.
function retimeBlends(mask,at){
  const bridge=new Map();
  function required(a,b){
    const x=(b.x-a.x)*IR.pitch,y=(b.deckV-a.deckV)*IR.depth,z=b.zCm-a.zCm;
    return HZ*Math.max(Math.abs(x)/limits.x,Math.hypot(x,y,z)/limits.arm,z/IR.up,-z/IR.down);
  }
  for(let k=0;k<mask.length;k++){
    if(!mask[k]||mask[k]===1)continue;
    let a=Math.max(0,k-1),unsafe=false,prev=at(a);
    while(k<mask.length&&mask[k]>0&&mask[k]<1){
      const next=at(k++);
      if(required(prev,next)>1)unsafe=true;
      prev=next;
    }
    let b=Math.min(mask.length-1,k);
    if(!unsafe&&required(prev,at(b))<=1)continue;
    // Borrow more time from the raw side for a long reach.
    while(required(at(a),at(b))>.6*(b-a)){
      if(a>0&&!mask[a]&&!mask[a-1])a--;
      else if(b+1<mask.length&&!mask[b]&&!mask[b+1])b++;
      else break;
    }
    const from=at(a),to=at(b),duration=required(from,to)*1.01;
    for(let j=a+1;j<b;j++){
      const u=travel(0,1,b-a,j-a,duration);
      bridge.set(j,{x:mix(from.x,to.x,u),zCm:mix(from.zCm,to.zCm,u),deckV:mix(from.deckV,to.deckV,u)});
      if(mask[a]!==mask[b])mask[j]=mix(mask[a],mask[b],cosine((j-a)/(b-a)));
    }
    k=b;
  }
  return bridge;
}

// Resolve conflicts using only the planned finger motion. A hand that
// never reached its linked key cannot start that key's independent UP.
// Rebuild once without the blocked launch, retaining the chart, judgment
// stream, other AIRs and any subsequent relay. Never edit the saved label.
export function createPoseSynth(pc,activeNotes,solver,doc,mode='hybrid',options={}){
  const synth=compilePose(pc,activeNotes,solver,doc,mode,options);
  if(mode==='solver_only')return synth;
  const byId=new Map(doc.notes.map(n=>[n.noteId,n])),blocked=new Set();
  for(const a of doc.notes){
    if(!['air','airhold','airslide'].includes(a.kind)||headDown(a)||a.ignoreAirMotion||
       a.slideRelays[0]?.ignoreMotion||a.hand==='BOTH'||isDip(a))continue;
    const p=byId.get(a.parentId),h=a.hand,q=frame(a.ms);
    if(!p||!['tap','flick'].includes(p.kind)||p.hand!==h||p.ms!==a.ms||
       synth.masks[h][q]!==1||synth.sample(h,a.ms,q).anchored)continue;
    // Check the assigned hand, independently of the shared IR and score.
    // Row changes are valid fresh taps but cannot complete a lateral swipe.
    const strip=spanMask(p.l,p.r+1),flick=p.kind==='flick';
    let prior=0,touched=false,slid=false;
    for(let j=Math.max(0,q-flickFrames);j<=Math.min(synth.count-1,q+flickFrames);j++){
      const pads=readSensors(synth.evalPoseAt(j*dt))[h].padMask;
      if(j>=q-4&&pads&strip)touched=true;
      const current=lanes(pads);
      if(current&~prior&adjacent(prior)&(strip|adjacent(strip)))slid=true;
      if(touched&&(!flick||slid))break;
      prior=current;
    }
    if(!touched||flick&&!slid)blocked.add(a);
  }
  if(!blocked.size)return synth;
  const notes=doc.notes.map(a=>!blocked.has(a)?a:a.slideRelays.length>1?
    {...a,slideRelays:a.slideRelays.map((s,i)=>i?s:{...s,ignoreMotion:true})}:{...a,ignoreAirMotion:true});
  const next=compilePose(pc,activeNotes,solver,{...doc,notes},mode,options);
  next.blockedAir=[...blocked];
  return next;
}
function compilePose(pc,activeNotes,solver,doc,mode,{ignoreProvenance=false,previewProposals=false}){
  if(previewProposals){
    if(mode!=='hybrid'||doc.notes.some(n=>n.verified||n.source.startsWith('human_')))
      throw Error('Model preview requires a fresh, unlabeled chart');
  }
  // Keep explicitly saved V4 strokes active even after an adjacent manual edit.
  // Never fetch new predictions or reapply previous proposals when restoring.
  if(previewProposals||(mode==='hybrid'&&doc.prefill?.modelVersion==='v4_r1_hybrid'))
    doc={...doc,notes:doc.notes.map(n=>n.source==='model_prefill'?{...n,[proposal]:true}:n)};
  // Work on a private view so review flags never resolve competing pads
  // during a model evaluation, including nested solo/compound strokes.
  if(ignoreProvenance){
    if(mode!=='annotations_only')throw Error('Neutral evaluation requires annotations_only');
    doc={...doc,notes:doc.notes.map(n=>({...n,source:'model_prefill',verified:false}))};
  }
  // Borrowed contacts and waves have no motion claim. Keep the original
  // geometry, event indices and all sensor judgments (including ACTION).
  // Filter before planning ground releases, merged flights and midair hits.
  const passive=n=>n.ignoreHoldBody||n.ignoreAirMotion||n.slideRelays.length&&n.slideRelays.every(s=>s.ignoreMotion);
  const ignored=[];
  if(mode!=='solver_only'){
    for(const n of doc.notes){
      if(passive(n))ignored.push(n);
      else for(const s of n.slideRelays)if(s.ignoreMotion)
        ignored.push({...n,ms:s.startMs,endMs:s.endMs,hand:s.hand,slideRelays:[s]});
    }
    doc={...doc,notes:doc.notes.filter(n=>!passive(n)).map(motionSpans)};
  }
  const {tails,throughMs}=groundTailFlights(pc,doc.notes);
  // Keep playback duration unchanged. A final TAP can start an UP flight
  // on the very last chart frame, before any beam has been crossed.
  const strikeTimes=new Set([...tails.L.restrikes,...tails.R.restrikes]);
  let noteEnd=0;
  for(const n of doc.notes){
    noteEnd=Math.max(noteEnd,n.endMs??n.ms);
    if(n.kind==='flick')strikeTimes.add(n.ms);
  }
  let endMs=Math.max(doc.chart.durationMs,noteEnd);
  for(const j of pc.judgments)endMs=Math.max(endMs,j.ms);
  let last=Math.ceil(Math.max(throughMs,endMs+TAIL_MS)/dt);
  for(const n of doc.notes)if(strikeTimes.has(n.ms)){
    if(n.kind==='flick')last=Math.max(last,frame(n.ms)+flickFrames);
    if(airborne(n))last=Math.max(last,airWindow(n).land);
  }
  const count=last+1;
  // Both hands share the solver clock. Hold the last solved pose once
  // its shorter idle tail runs out, without extending any pad jobs.
  const solverLast=(solver.tracks?.L?.x.length??solver.tracks?.R?.x.length??solver.count??Infinity)-1;
  const solverMs=ms=>clamp(ms,0,solverLast*dt);
  const masks={L:new Float32Array(count),R:new Float32Array(count)};
  const mask=new Float32Array(count);
  const pure=mode==='annotations_only',original=mode==='solver_only';
  const strikes=original?null:airStrikePlan(pc,doc.notes);
  let markRange;
  if(pure){masks.L.fill(1);masks.R.fill(1)}
  else if(!original){
    markRange=(h,start,end,before=16,after=16)=>{
      const m=masks[h];
      before=Math.min(before,16);after=Math.min(after,16);
      for(let k=Math.max(0,start-before);k<=Math.min(count-1,end+after);k++)
        m[k]=Math.max(m[k],cosine(1-Math.max((start-k)/before,(k-end)/after,0)));
    };
    // Include unedited AIR and use the same sampled frame as the mask, even
    // when two events have slightly different timestamps.
    const airByFrame=new Map();
    const airStroke=n=>airborne(n)||n.airAction||n.primitive==='CLOTH_AIR';
    for(const n of doc.notes)if(airStroke(n)&&!n.slideRelays[0]?.ignoreMotion){
      const k=frame(n.ms);
      if(!airByFrame.has(k))airByFrame.set(k,[]);
      airByFrame.get(k).push(n);
    }
    for(const n of doc.notes){
      if(!isEdited(n)&&!(n.kind==='airhold'&&tailMotion(n)!=='auto'))continue;
      const air=airStroke(n);
      const dip=isDip(n),{up,down}=dip?flightFrames(n.airAction?.peakCm??IR.peak):{};
      if(n.slideRelays.length&&(n.kind==='airhold'||n.kind==='airslide')){
        for(const seg of n.slideRelays){
          const {begin,land}=airWindow(n,seg);
          for(const h of sides(seg.hand))markRange(h,begin,land);
        }
        continue;
      }
      if(n.slideRelays.length&&!air){
        for(const seg of n.slideRelays){
          const start=frame(seg.startMs),end=frame(seg.endMs)+5;
          for(const h of sides(seg.hand))markRange(h,start,end);
        }
        continue;
      }
      const start=frame(n.ms)-(dip?up+down:headDown(n)?24:0);
      let end=frame(n.endMs)+(dip?up+2+down:air?24:5);
      // A verified palm with simultaneous AIR must keep the edited center through
      // takeoff; otherwise hybrid blend snaps back to the unedited solver x.
      if(!air)for(const o of airByFrame.get(frame(n.ms))??[]){
        if(!sides(o.hand).some(side=>sides(n.hand).includes(side)))continue;
        const odip=isDip(o),flight=odip?flightFrames(o.airAction?.peakCm??IR.peak):null;
        end=Math.max(end,frame(o.endMs)+(odip?flight.up+2+flight.down:24));
      }
      for(const h of sides(n.hand))markRange(h,start,end);
    }
    // Take over the old solver motion even when a passive note has no
    // targets. The raw solver may have used a different hand or direction.
    for(const n of ignored){
      if(airborne(n)){
        const raw=solver.noteFingerMap?.[n.noteId]?.hand;
        const owners=new Set(raw?sides(raw):[]);
        let begin=frame(n.ms),land=frame(n.endMs)+24;
        for(const action of [n,n.solverBaseline]){
          if(!action)continue;
          const arc=airWindow({...n,...action});
          begin=Math.min(begin,arc.begin);
          land=Math.max(land,arc.land);
          for(const part of [action,...(action.slideRelays??[])])
            for(const h of sides(part.hand))owners.add(h);
        }
        if(n.airDir?.startsWith('down'))begin=Math.min(begin,frame(n.ms)-24);
        for(const h of owners)markRange(h,begin,land);
        continue;
      }
      const start=frame(n.ms),end=frame(n.endMs)+5;
      for(const h of ['L','R']){
        const base=n.solverBaseline;
        const pads=solver.tracks?.[h]?.pads;
        let owns=sides(n.hand).includes(h)||n.slideRelays.some(r=>sides(r.hand).includes(h))||
          (base&&(sides(base.hand).includes(h)||base.slideRelays?.some(r=>sides(r.hand).includes(h))));
        if(!owns&&pads)for(let k=start;k<=end;k++){
          if(pads.some(p=>p[k]?.j?.n?.id===n.noteId)){owns=true;break}
        }
        if(owns)markRange(h,start,end);
      }
    }
    bridgeEdits(doc.notes,solver,masks,markRange);
    // Keep a raw transfer that already lands on time. If the solver stays
    // aloft or an edit owns the landing, keep the flight and the landing
    // together. Blending partway through can drop below the IR beam.
    for(const n of doc.notes)if(n.kind==='airhold'){
      const k=frame(n.endMs);
      for(const h of airTailPlan(n,doc.notes).hands){
        if(!masks[h][k]&&solver.tracks?.[h]?.z?.[Math.min(k,solverLast)]<=.01)continue;
        markRange(h,frame(n.slideRelays.at(-1)?.startMs??n.ms),k+5);
      }
    }
  }
  const tracks={};
  const slideTails=[],relays=new Map(),mines=pc.notes.filter(p=>p.kind==='mine');
  for(const n of doc.notes)if(n.slideRelays.length)relays.set(n,relayContacts(n,doc.notes));
  for(const h of ['L','R']){
    const other=h==='L'?'R':'L';
    // Don't duplicate a prefilled stroke still played by the raw opposite hand.
    const rawFlick=(n,k)=>!masks[other][k]&&!isEdited(n)&&
      solver.tracks?.[other]?.pads?.some(p=>k<p.length&&p[k]?.j?.n?.id===n.noteId);
    tracks[h]=targets(h,count,doc.notes,activeNotes,masks[h],markRange,slideTails,relays,rawFlick,tails[h],mines);
    // Keep the solver's ground grips independent of the automatic stroke.
    // Blend from a simultaneous slide tail or FLICK after its contact. A
    // simple attached tap, however, launches with the holding hand.
    if(markRange)for(const n of strikes.owners){
      if(isEdited(n))continue;
      for(const part of n.slideRelays.length?n.slideRelays:[n]){
        if(part.ignoreMotion||!sides(part.hand).includes(h))continue;
        const {begin,land,end}=airWindow(n,part);
        const tail=airTailPlan(n,doc.notes).hands.includes(h)?end:land;
        const keep=strikes.grips[h].has(begin)||n.kind==='airslide';
        if(keep){
          const delay=strikes.grips[h].has(begin)?flickFrames:0;
          const blend=Math.min(13,end-begin-delay);
          if(blend>0)markRange(h,begin+delay+blend,end,blend,Math.max(1,tail-end));
        }else markRange(h,begin,tail,6,6);
      }
    }
    if(strikes)shapeAirStrikes(tracks[h],strikes[h]);
    // targets can take over a prefilled grip or swipe after bridgeEdits.
    // Finish its release in rigid IK instead of blending back to raw idle.
    if(markRange&&masks[h][frame(noteEnd)]===1)masks[h].fill(1,frame(noteEnd));
  }
  planClearance(tracks,activeNotes);
  if(original){masks.L.fill(0);masks.R.fill(0)}
  const baseWrist=wristSampler(solver,solverLast,tracks,masks);
  const bridges={};
  for(const h of ['L','R'])bridges[h]=retimeBlends(masks[h],k=>baseWrist(h,k));
  // The solver can release a grip one or two samples early. Continue only
  // that grip, keeping the moving wrist and any existing blends intact.
  function protectSlideTail({n,ids,start}){
    const h=n.hand,end=frame(n.endMs),released=[];
    for(let k=end;k>=start;k--){
      if(masks[h][k])return;
      const pose=solver.evalPoseAt(solverMs(k*dt)),hand=pose[h];
      if(hand.fingers.some(onDeck)){
        if(!released.length||!ids.every(i=>hand.fingers[i].noteId===n.noteId&&onDeck(hand.fingers[i])))return;
        break;
      }
      if(k===start||released.length===2||pose[h==='L'?'R':'L'].fingers.some(f=>f.noteId===n.noteId&&onDeck(f)))return;
      const [l,r]=spanAt(activeNotes[n.eventIndex],k*dt),w=baseWrist(h,k);
      const xs=ids.map(i=>hand.fingers[i].tip.x);
      const shift=clamp(0,l+.04-Math.min(...xs),r-.04-Math.max(...xs));
      if(ids.some((i,j)=>Math.abs(xs[j]+shift-w.x-sign(h)*U_ROOT[i])>ABD_CAP[i]))return;
      released.push({k,w,xs,shift});
    }
    // Leave enough time for the next takeoff.
    if(end+1<count&&(baseWrist(h,end+1).zCm-floor)*HZ>IR.up)return;
    for(const {k,w,xs,shift} of released){
      bridges[h].set(k,{...w,zCm:floor});
      masks[h][k]=1;
      ids.forEach((i,j)=>{tracks[h].tips[i].x[k]=xs[j]+shift});
    }
  }
  for(const c of slideTails)protectSlideTail(c);
  if(!original){
    for(const h of ['L','R'])easeWrist(tracks[h],sign(h),masks[h],k=>baseWrist(h,k),bridges[h]);
    // Approach timing can bring wrists closer than in the initial plan.
    splitRows(tracks,masks,doc.wristAnchors);
  }
  for(let k=0;k<count;k++)mask[k]=Math.max(masks.L[k],masks.R[k]);
  return poseReader(solver,doc,{mode,ignoreProvenance,count,mask,masks,tracks,bridges,solverLast});
}
function wristSampler(solver,solverLast,tracks,masks){
  function baseWrist(h,k){
    const a=tracks[h],u=masks[h][k];
    let x=a.x[k],zCm=a.z[k],deckV=a.v[k];
    if(u<1){
      const t=solver.tracks?.[h];
      const q=Math.min(k,solverLast);
      const w=t?null:solver.evalWristsAt(q*dt)[h].wrist;
      x=mix(t?t.x[q]:w.x,x,u);
      zCm=mix((t?t.z[q]+.3:w.z-.06)*IR.zScale,zCm,u);
      deckV=mix(t ? .62+(t.rock?.[q]??0) : w.deckV-1.08,deckV,u);
    }
    return {x,zCm,deckV};
  }
  return baseWrist;
}

// Smooth the *final* wrist path, including the crossfade between solver and
// authored motion. Adjust only within a short window of a sharp corner.
// Keep planted attacks on their sensor. A moving stroke can flex around
// a sensor boundary, except during a tightly timed bend.
function easeWrist(t,dir,mask,at,bridge){
  const n=mask.length,unit=IR.pitch*HZ;
  const limit=.88*limits.armDxChange/unit,cruise=238/unit;
  const path=new Float64Array(n),step=new Float64Array(n),hot=[];
  let prev,last=0,fast=0,lastFast=-Infinity;
  for(let k=0;k<n;k++){
    const w=bridge.get(k)??at(k);
    path[k]=w.x;
    if(k){
      const dy=(w.deckV-prev.deckV)*IR.depth*HZ,dz=(w.zCm-prev.zCm)*HZ;
      step[k]=.975*Math.min(limits.x,Math.sqrt(Math.max(0,limits.arm**2-dy*dy-dz*dz)))/unit;
      const dx=w.x-prev.x;
      if((mask[k]||mask[k-1]||mask[k-2])&&(Math.abs(dx)>step[k]||Math.abs(dx-last)>limit))hot.push(k);
      if(k>=3){
        const mean=(path[k]-path[k-3])/3;
        if(Math.abs(mean)>cruise){
          if(mean*fast<0&&k-lastFast<=10){
            for(let j=lastFast-2;j<=k;j++)step[j]=Math.min(step[j],cruise*.99);
            hot.push(k);
          }
          fast=mean;lastFast=k;
        }
      }
      last=dx;
    }
    prev=w;
  }
  if(!hot.length)return;
  const lo=new Float64Array(n),hi=new Float64Array(n);
  for(let i=0;i<hot.length;i++){
    const a=Math.max(0,hot[i]-12);
    while(i+1<hot.length&&hot[i+1]<=hot[i]+24)i++;
    const b=Math.min(n-1,hot[i]+12);
    for(let k=a;k<=b;k++){
      const x=path[k];
      lo[k]=x-1.5;hi[k]=x+1.5;
      if(!mask[k]||k===a||k===b){lo[k]=hi[k]=x;continue}
      if(mask[k]!==1)continue;
      for(let j=0;j<5;j++){
        const p=t.tips[j],note=p.note[k];
        if(!note||!t.press[j][k])continue;
        const base=dir*U_ROOT[j],cap=ABD_CAP[j];
        const tip=clamp(p.x[k],x+base-cap,x+base+cap);
        const lane=Math.floor(tip),fixed=note.contactX!=null;
        const slack=t.bends[k]||t.bends[k+1]?0:
          groundLong(note)?(frame(note.ms)===k?0:.55):note.primitive==='SWEEP_BLADE' ? .62 : 0;
        lo[k]=Math.max(lo[k],Math.min(x,(fixed?tip:lane+.02-slack)-base-cap));
        hi[k]=Math.min(hi[k],Math.max(x,(fixed?tip:lane+.98+slack)-base+cap));
      }
    }
    // Project excessive velocity and acceleration onto the available
    // travel on both sides of each corner. Leave infeasible claims visible.
    for(let pass=0;pass<220;pass++){
      let error=0;
      for(let u=a;u<b;u++){
        const k=pass%2?b-u+a:u+1,j=k-1;
        const v=path[k]-path[j];
        if(Math.abs(v)>step[k]&&(lo[j]!==hi[j]||lo[k]!==hi[k])){
          const d=v-clamp(v,-step[k],step[k]);
          const left=d>0?path[j]<hi[j]:path[j]>lo[j],right=d>0?path[k]>lo[k]:path[k]<hi[k];
          const shift=d/(left&&right?2:1);
          path[j]=clamp(path[j]+shift,lo[j],hi[j]);
          path[k]=clamp(path[k]-shift,lo[k],hi[k]);
          error=Math.max(error,Math.abs(d));
        }
        if(k===b)continue;
        const acc=path[j]+path[k+1]-2*path[k];
        if(Math.abs(acc)<=limit)continue;
        const freedom=acc>0?(path[j]>lo[j])+4*(path[k]<hi[k])+(path[k+1]>lo[k+1]):
          (path[j]<hi[j])+4*(path[k]>lo[k])+(path[k+1]<hi[k+1]);
        if(!freedom)continue;
        const d=(acc-clamp(acc,-limit,limit))/freedom;
        path[j]=clamp(path[j]-d,lo[j],hi[j]);
        path[k]=clamp(path[k]+2*d,lo[k],hi[k]);
        path[k+1]=clamp(path[k+1]-d,lo[k+1],hi[k+1]);
        error=Math.max(error,Math.abs(d));
      }
      if(pass<90&&pass%15===0){
        let v=0,last=-Infinity;
        for(let k=a+3;k<=b;k++){
          const q=(path[k]-path[k-3])/3;
          if(Math.abs(q)<=cruise)continue;
          if(q*v<0&&k-last<=10){
            for(let j=last-2;j<=k;j++)step[j]=Math.min(step[j],cruise*.98);
            error=1;
          }
          last=k;v=q;
        }
      }
      if(error<1e-5)break;
    }
    for(let k=a+1;k<b;k++){
      if(!mask[k])continue;
      if(mask[k]===1&&!bridge.has(k)){
        if(t.x[k]===path[k])continue;
        t.x[k]=path[k];
        for(let j=0;j<5;j++){
          const p=t.tips[j];
          if(!p.note[k]||p.note[k].contactX!=null)continue;
          const root=t.x[k]+dir*U_ROOT[j];
          p.x[k]=clamp(p.x[k],root-ABD_CAP[j],root+ABD_CAP[j]);
        }
      }else{
        const w=bridge.get(k)??at(k);
        if(path[k]!==w.x)bridge.set(k,{...w,x:path[k]});
      }
    }
  }
}

// Only the solved frame data crosses the worker boundary. Interpolation and
// anchor dragging stay synchronous, including sub-frame sensor samples.
export function poseReader(solver,doc,{mode,ignoreProvenance,count,mask,masks,tracks,bridges,solverLast}){
  const baseWrist=wristSampler(solver,solverLast,tracks,masks);
  const original=mode==='solver_only',curves={};
  const solverMs=ms=>clamp(ms,0,solverLast*dt);
  const index=ms=>clamp(frame(ms),0,count-1);
  let anchorRevision=0;
  function updateAnchors(){
    anchorRevision++;
    for(const h of ['L','R'])curves[h]=wristCurve(original?[]:doc.wristAnchors[h]);
  }
  updateAnchors();
  function sample(h,ms,k=frame(ms)){
    k=clamp(k,0,count-1);
    const base=bridges[h].get(k)??baseWrist(h,k);
    const w=doc.wristAnchors[h].length&&!original?curves[h](ms,base):base;
    if(w.anchored)w.zCm=Math.max(floor,w.zCm);
    return w;
  }
  function evalPoseAt(ms){
    const k=index(ms),a=sample('L',ms,k),b=sample('R',ms,k);
    const uL=masks.L[k],uR=masks.R[k];
    const needRaw=(!a.anchored&&uL<1)||(!b.anchored&&uR<1);
    const raw=needRaw?solver.evalPoseAt(solverMs(ms)):null;
    if(!uL&&!uR&&!a.anchored&&!b.anchored)return raw.ms===ms?raw:{...raw,ms};
    const synXBody=clamp((a.x+b.x)/2,5.8,10.2);
    const uBody=a.anchored||b.anchored?1:Math.max(uL,uR);
    const xBody=raw?mix(raw.xBody,synXBody,uBody):synXBody;
    const evalSide=(h,w,u)=>{
      if(w.anchored||u>=1)return rigid(h,w,tracks[h],k,xBody);
      if(u<=0)return {...raw[h]};
      const tr=tracks[h],synW={x:tr.x[k],zCm:tr.z[k],deckV:tr.v[k],anchored:false};
      return blendHand(raw[h],rigid(h,synW,tr,k,synXBody),u,tr,k,bridges[h].get(k));
    };
    const L=evalSide('L',a,uL),R=evalSide('R',b,uR);
    // The gesture remains visible while the hand passes between two rays.
    // The judge reads only actual intersections from sampleHand().
    for(const h of ['L','R'])if(tracks[h].airStrike?.[k]){
      const hand=h==='L'?L:R;
      if(!hand.contact&&!hand.anchored&&hand.palmHeightCm>=IR.beams[0].z-.5){
        hand.airStrike=true;hand.activeSummaryCn='滞空挥击';
      }
    }
    const wristCrossed=L.wrist.x>R.wrist.x;
    L.isCross=R.isCross=wristCrossed;
    return {ms,xBody,L,R,wristCrossed,irMask:L.irMask|R.irMask};
  }
  function evalDigit(h,k,i,w){
    return digit(sign(h),i,tracks[h],k,w.x,w.deckV-.62,Math.max(0,w.zCm/IR.zScale-.30));
  }
  return {mode,ignoreProvenance,count,mask,masks,tracks,bridges,solverLast,solver,evalPoseAt,sample,evalDigit,updateAnchors,get anchorRevision(){return anchorRevision}};
}
