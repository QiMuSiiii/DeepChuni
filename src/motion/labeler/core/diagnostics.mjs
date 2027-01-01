import {IR,dt,HZ,flightTime,onDeck} from '../../air-physics/air-sensor-refined.mjs';
import {limits} from '../../runtime/v2/motion-limits.mjs';
import {ABD_CAP,U_ROOT} from '../../runtime/v2/digit-ik.mjs';
import {spanAt,mid} from '../../runtime/v2/group-planner.mjs';
import {validRelays,sides,airborne,flickStroke,segmentAt,segmentIgnored} from './schema.mjs';
import {placedSlide,slideX} from './slide-position.mjs';
import {mineDiagnostics} from './mine-diagnostics.mjs';
import {readSensors,spanMask} from './arcade-sensors.mjs';

// A solved track never changes. Cache only on-deck digits; the remaining fingers
// cannot hit a mine or a finger on the other hand.
const contactCache=new WeakMap();
function contactTable(track){
  if(!track)return null;
  if(contactCache.has(track))return contactCache.get(track);
  // Cache in solver time. Different synths can outlast the same track.
  const count=track.x.length;
  const bits=new Uint8Array(count);
  for(let i=0;i<5;i++){
    const a=track.bones[i];
    for(let k=0,j=6;k<count;k++,j+=9){
      const z=a[j+2]+track.z[k];
      if(z<-.03||z>.012)continue;
      const x=a[j]+track.x[k],v=a[j+1]+track.rock[k];
      if(x>=-.06&&x<16.06&&v>=0&&v<=1)bits[k]|=1<<i;
    }
  }
  contactCache.set(track,bits);
  return bits;
}
const maxSpan=4.35;
function gap([l,r],[a,b]){
  return Math.max(l-b,a-r);
}
// Manual contacts follow the slide. Otherwise the whole key is available.
function contactRange(n,p,ms,track){
  const entry=track?.entries?.get(Math.round(ms/dt));
  if(entry?.notes.some(c=>c.n.noteId===n.noteId))return [entry.center,entry.center];
  // A sub-frame connector's only contact belongs to its head, even
  // when the unscored end is outside the deck at the rounded sample.
  const head=n.kind==='slide'&&n.endMs-n.ms<dt&&Math.round(ms/dt)===Math.round(n.ms/dt);
  const [l,r]=spanAt(p,head?n.ms:ms);
  if(placedSlide(n)){
    const x=slideX(n,l,r);
    return [x,x];
  }
  if(n.contactX==null)return [l,r];
  const x=n.contactX+(l+r)/2-mid(p);
  return [x,x];
}
export const messages={
  OVERSPEED_X:'腕部横移过快',OVERSPEED_ARM:'合速度或抬落速度超限',RAPID_REV:'手腕急加减速或高速折返',
  HAND_COLLISION:'双手低位挤撞',MINE_HIT:'触板命中地雷',MINE_NEAR:'触点接近地雷，未命中',
  FINGER_SPAN_OVERFLOW:'同手跨度或手指外展超限',
  SLIDE_GRIP_ADJUSTED:'条内位置无法兼顾，已按实际触点合并握持',
  SINGLE_FINGER_JACK:'独立指连续高速敲击',AIR_FLIGHT_SHORT:'抬手后回落时间不足',
  AIR_GROUND_BLOCKED:'未触及所连地键，已暂停该次上挥，请检查同手占用',
  SLIDE_RELAY_INVALID:'接力段有空档、重叠或首尾不连续',WRIST_CROSS:'左右腕交叉，请检查出张意图'
};
// The limiter's 87 cm/s is a change *per sample*, not a cruising speed.
// An isolated sub-cell correction need not be a fast turn. Keep abrupt,
// visible jumps, repeated changes and opposing runs of actual fast motion.
const cruise=238,burstFrames=15; // same 125 ms allowance as motion-limits.mjs
const halfCellSpeed=.5*IR.pitch*HZ;
// Differencing two velocities accumulates rounding from three Float32 x samples.
const stepLimit=limits.armDxChange+4*16*2**-24*IR.pitch*HZ;
function wristMonitor(h,add){
  let last=0,prior=0,delta=0,abrupt=0,run=0,lastFast=-Infinity,direction=0,previousMean=0;
  return (k,w,prev)=>{
    const ms=k*dt;
    const vx=(w.x-prev.x)*IR.pitch*HZ,vy=(w.deckV-prev.deckV)*IR.depth*HZ,vz=(w.zCm-prev.zCm)*HZ;
    const speed=Math.abs(vx);
    // Never average a hard violation away. Tolerance only covers double
    // roundoff when subtracting coordinates exactly at a speed limit.
    const eps=1e-9;
    if(speed>limits.x+eps)add('OVERSPEED_X',ms,h);
    if(vx*vx+vy*vy+vz*vz>(limits.arm+eps)**2||vz>IR.up+eps||-vz>IR.down+eps)add('OVERSPEED_ARM',ms,h);
    run=speed>cruise+eps?run+1:0;
    if(run>burstFrames&&speed<=limits.x+eps)
      add('OVERSPEED_X',run===burstFrames+1?(k-burstFrames)*dt:ms,h,[],'warn',ms);

    const dv=vx-last;
    abrupt=Math.abs(dv)>stepLimit?abrupt+1:0;
    // A short stop after a full cell of travel in 25 ms is still visible
    // even when neither individual interval spans half a cell.
    const brake=Math.abs(last)-speed>stepLimit&&Math.abs(previousMean)*3>=IR.pitch*HZ;
    const sudden=abrupt&&(brake||Math.max(speed,Math.abs(last),Math.abs(dv))>=halfCellSpeed||
      abrupt>=2&&dv*delta>0||abrupt>=3);
    // A 25 ms signed mean requires net travel, not just an isolated peak.
    const mean=(vx+last+prior)/3,fast=Math.abs(mean)>cruise+eps;
    if(sudden||fast&&direction*mean<0&&(k-lastFast)*dt<=90)add('RAPID_REV',ms,h,[],'warn');
    if(fast){lastFast=k;direction=Math.sign(mean)}
    prior=last;last=vx;delta=dv;previousMean=mean;
  };
}
export function diagnose(pc,activeNotes,doc,synth){
  const issues=[],recent=new Map(),jack=new Map(),up={},held={L:[],R:[]};
  const byId=new Map(activeNotes.map(p=>[p.id,p]));
  const lastGround=new Map();
  for(const j of pc.judgments??[])if(j.kind==='slide'||j.kind==='hold')
    lastGround.set(j.noteId,Math.max(j.ms,lastGround.get(j.noteId)??0));
  const cooldown=flightTime(1,IR.beams[0].z,1,IR).total;
  function add(code,ms,hand=null,noteIds=[],severity='error',endMs=ms){
    const key=code+hand+severity,prev=recent.get(key);
    if(prev&&ms>=prev.ms&&ms-prev.endMs<=dt+1e-5){
      prev.endMs=Math.max(prev.endMs,endMs);
      for(const id of noteIds)if(!prev.noteIds.includes(id))prev.noteIds.push(id);
      return;
    }
    const item={id:'issue_'+issues.length,severity,code,ms,endMs,hand,noteIds,message:messages[code]};
    recent.set(key,item);issues.push(item);
    return item;
  }
  for(const a of synth.blockedAir??[])add('AIR_GROUND_BLOCKED',a.ms,a.hand,[a.parentId,a.noteId]);
  // Inspect actual contacts only on suspected violations. A grip center
  // or a passing lane is not a separate target for every supporting digit.
  const samples=new Map();
  function sample(k){
    if(!samples.has(k)){
      if(samples.size>=32)samples.clear();
      const pose=synth.evalPoseAt(k*dt);
      samples.set(k,{pose,pads:readSensors(pose)});
    }
    return samples.get(k);
  }
  function touches(h,k,n,digit){
    const {pose,pads}=sample(k);
    const [l,r]=n.kind==='slide'&&n.endMs-n.ms>=dt?spanAt(byId.get(n.noteId),k*dt):[n.l,n.r+1];
    if(!(pads[h].padMask&spanMask(l,r)))return false;
    if(digit==null)return true;
    const f=pose[h].fingers[digit];
    return onDeck(f)&&Math.floor(f.tip.x)>=Math.floor(l)&&Math.floor(f.tip.x)<Math.ceil(r);
  }
  function overextended(h,k,n,i,w){
    if(n.contactX!=null||w.anchored)return true;
    const f=sample(k).pose[h].fingers[i];
    if(Math.abs(f.tip.x-f.mcp.x)>ABD_CAP[i]+.35)return true;
    const grip=segmentAt(n,k*dt)??n;
    const digit=grip.subPrimitive==='press'&&grip.fingers.includes(h+(i+1))?i:null;
    if(touches(h,k,n,digit))return false;
    // During a continuous traversal the clamped physical finger may lead
    // or trail the ribbon. Require actual same-hand contact nearby, without
    // a lift in between. A stationary unreachable key still fails.
    const radius=Math.round((n.kind==='slide'||n.kind==='flick'?50:100/3)/dt);
    for(const dir of [-1,1]){
      for(let j=1;j<=radius;j++){
        const q=k+dir*j;
        if(q<0||q>=synth.count)break;
        const fingers=sample(q).pose[h].fingers;
        if(!(digit==null?fingers.some(onDeck):onDeck(fingers[digit])))break;
        if(touches(h,q,n,digit))return false;
      }
    }
    return true;
  }
  function spanConflict(h,k,ms,a,b){
    if(a.contactX==null&&b.contactX==null&&!synth.sample(h,ms,k).anchored){
      // A finished ribbon may fan out after its last sampled contact.
      // Its last covered pad and the new strike need not be simultaneous.
      const last=lastGround.get(a.noteId);
      if(a.kind==='slide'&&a.ms<b.ms&&Math.abs(a.endMs-b.ms)<1e-5&&last<a.endMs&&
         touches(h,Math.round(last/dt),a)&&touches(h,k,b))return;
      if((placedSlide(a)||placedSlide(b))&&touches(h,k,a)&&touches(h,k,b)&&
         gap(spanAt(byId.get(a.noteId),ms),spanAt(byId.get(b.noteId),ms))<=maxSpan){
        const info=add('SLIDE_GRIP_ADJUSTED',ms,h,[a.noteId,b.noteId],'info');
        if(info){
          const xs=sample(k).pose[h].fingers.filter(onDeck).map(f=>f.tip.x);
          if(xs.length)info.message+=' · 触点中心 X '+((Math.min(...xs)+Math.max(...xs))/2).toFixed(2);
        }
        return;
      }
    }
    add('FINGER_SPAN_OVERFLOW',ms,h,[a.noteId,b.noteId]);
  }
  function solverSpan(state,k,ms,size){
    const {xs,ids,h}=state;
    for(let i=0;i<size;i++)for(let j=0;j<i;j++){
      if(Math.abs(xs[i]-xs[j])<=maxSpan||ids[i]===ids[j])continue;
      const a=byId.get(ids[i]),b=byId.get(ids[j]);
      // A wide grip is optional if the two keys have closer edges.
      if(!a||!b||gap(spanAt(a,ms),spanAt(b,ms))<=maxSpan+1e-6)continue;
      // The last outgoing and first incoming frames bracket a slide relay.
      // Ignore a one-sample crossing only if the other hand takes that slide.
      const other=synth.solver.tracks?.[h==='L'?'R':'L'];
      if(other&&k+1<other.x.length&&gap(spanAt(a,ms-dt),spanAt(b,ms-dt))<=maxSpan+1e-6){
        const bits=contactTable(other)[k+1];
        if([a,b].some(p=>p.kind==='slide'&&other.pads.some((pads,d)=>
          (bits&(1<<d))&&pads[k+1]?.j?.n?.id===p.id)))continue;
      }
      add('FINGER_SPAN_OVERFLOW',ms,h,[a.id,b.id]);
    }
  }
  for(const n of doc.notes){
    if(!validRelays(n))add('SLIDE_RELAY_INVALID',n.ms,n.hand,[n.noteId]);
    if(synth.mode!=='solver_only'&&segmentIgnored(n,n.slideRelays[0])){
      // A passive head has no attack, but a later active grip can
      // still conflict with another note. Track only its real owners.
      if(!airborne(n))for(const seg of n.slideRelays)if(!segmentIgnored(n,seg))
        for(const h of sides(seg.hand))if(!held[h].includes(n))held[h].push(n);
      continue;
    }
    for(const h of sides(n.hand)){
      if(airborne(n)){
        if((n.airAction?.dir??n.airDir)?.startsWith('up')&&n.subPrimitive!=='air_dip')up[h]=n;
        continue;
      }
      const a=up[h];
      // A same-hand AIR attached to this tap, or a still-active AIR-HOLD,
      // belongs to one continuous airborne action rather than a landing.
      const mergedAir=doc.notes.some(o=>sides(o.hand).includes(h)&&airborne(o)&&
        (synth.mode==='solver_only'||!segmentIgnored(o,segmentAt(o,n.ms)))&&o.subPrimitive!=='air_dip'&&
        !['dip','air_dip'].includes(o.airAction?.motion)&&(Math.abs(o.ms-n.ms)<2||
        ((o.kind==='airhold'||o.kind==='airslide')&&o.ms<=n.ms&&n.ms<=o.endMs)));
      if(a&&n.ms>a.ms&&n.ms-a.ms<cooldown&&!mergedAir&&n.subPrimitive!=='air_dip'&&!['dip','air_dip'].includes(n.airAction?.motion))
        add('AIR_FLIGHT_SHORT',n.ms,h,[a.noteId,n.noteId],'warn');
      held[h]=held[h].filter(q=>q.endMs>=n.ms-2);
      for(const q of held[h]){
        const relay=segmentAt(q,n.ms);
        if(synth.mode!=='solver_only'&&segmentIgnored(q,relay))continue;
        if(relay&&!sides(relay.hand).includes(h))continue;
        // Solver ownership comes from the pads, not the prefilled labels.
        const k=Math.round(n.ms/dt);
        if(!(synth.masks?.[h]?.[k]??synth.mask[k])&&synth.solver.tracks?.[h]&&!synth.sample(h,n.ms,k).anchored)continue;
        const track=synth.tracks[h];
        if(track?.released?.get(n.noteId)===q.noteId&&!synth.sample(h,n.ms,k).anchored)continue;
        if(gap(contactRange(q,activeNotes[q.eventIndex],n.ms,track),contactRange(n,activeNotes[n.eventIndex],n.ms,track))>maxSpan)
          spanConflict(h,k,n.ms,q,n);
      }
      held[h].push(n);
      for(const seg of n.slideRelays)for(const other of sides(seg.hand)){
        if(other!==h&&!held[other].includes(n))held[other].push(n);
      }
    }
    for(const f of n.fingers){
      if(n.primitive!=='INDEP_PRESS'){jack.delete(f);continue}
      let run=jack.get(f);
      if(!run||n.ms-run.at(-1).ms>94||n.ms===run.at(-1).ms)run=[];
      run.push(n);jack.set(f,run);
      if(run.length===4){
        const item=add('SINGLE_FINGER_JACK',run[0].ms,f[0],run.map(q=>q.noteId),'warn',n.ms);
        const name=['拇指','食指','中指','无名指','小指'][Number(f[1])-1];
        if(item)item.message=name+'连续四击，平均间隔 '+((n.ms-run[0].ms)/3).toFixed(1)+' ms';
      }
    }
  }
  for(const issue of mineDiagnostics(pc,synth)){
    issues.push({...issue,id:'issue_'+issues.length,message:messages[issue.code]});
  }
  const states=['L','R'].map(h=>({h,bits:contactTable(synth.solver.tracks?.[h]),prev:null,motion:wristMonitor(h,add),
    xs:new Float64Array(5),vs:new Float64Array(5),ids:new Array(5),digits:new Uint8Array(5)}));
  function precise(state,k){
    if(state.exact)return;
    const {h,xs,vs,ids,prev}=state;
    let count=0;
    for(let i=0;i<state.size;i++){
      const f=synth.evalDigit(h,k,state.digits[i],prev);
      if(!onDeck(f))continue;
      xs[count]=f.tip.x;vs[count]=f.tip.deckV;ids[count++]=ids[i];
    }
    state.exact=true;state.size=count;
  }
  for(let k=0;k<synth.count;k++){
    const ms=k*dt;
    let blendedPose;
    for(const state of states){
      const {h,prev,xs,vs,ids}=state,w=synth.sample(h,ms,k),t=synth.tracks[h];
      if(prev)state.motion(k,w,prev);
      state.prev=w;
      let size=0,min=Infinity,max=-Infinity,leftNote,rightNote;
      const weight=synth.masks?.[h]?.[k]??synth.mask[k];
      const mixed=weight>0&&weight<1&&!w.anchored;
      const raw=!weight&&!w.anchored?synth.solver.tracks?.[h]:null;
      const q=raw?Math.min(k,state.bits.length-1):0;
      const bits=raw?state.bits[q]:0;
      for(let i=0;i<5;i++){
        // In a crossfade the synthetic target and the blended wrist
        // belong to different poses. Measure the displayed chain and
        // the actual pads on deck, just as for mine and collision checks.
        if(mixed){
          blendedPose??=synth.evalPoseAt(ms);
          const f=blendedPose[h].fingers[i];
          if(!onDeck(f))continue;
          const {x,deckV}=f.tip;
          xs[size]=x;vs[size]=deckV;ids[size++]=f.noteId;
          min=Math.min(min,x);max=Math.max(max,x);
          if(Math.abs(x-f.mcp.x)>ABD_CAP[i]+.35)
            add('FINGER_SPAN_OVERFLOW',ms,h,[f.noteId]);
          continue;
        }
        if(raw){
          if(!(bits&(1<<i)))continue;
          const a=raw.bones[i],j=q*9+6,x=a[j]+raw.x[q],v=a[j+1]+raw.rock[q];
          xs[size]=x;vs[size]=v;ids[size++]=raw.pads[i][q]?.j?.n?.id;
          min=Math.min(min,x);max=Math.max(max,x);
          continue;
        }
        const tip=t.tips[i],n=tip.note[k];
        if(!n)continue;
        // An AIR can own the wrist while a ground claim is still
        // scheduled. An unpressed, airborne digit is not stretching to it.
        if(!t.press[i][k]&&w.zCm>1.1)continue;
        const root=w.x+(h==='L'?-1:1)*U_ROOT[i];
        // Between grouped strokes the finger is travelling, so the next
        // key's interval is not a constraint yet. A flick also leaves its key.
        // During flattening the extra fingers support the palm. Only their
        // physical targets constrain abduction, not the nearest head's lane.
        const hold=t.holds[k];
        const supporting=hold?.press[i]!=null&&(!hold.caught[i]||hold.blend>=.5);
        const moving=supporting||t.palmFlicks[k]||k<Math.round(n.ms/dt)||(flickStroke(n)&&k>Math.round(n.ms/dt));
        const [l,r]=moving?[tip.x[k],tip.x[k]]:contactRange(n,activeNotes[n.eventIndex],ms,t);
        if(!supporting){
          if(r<min){min=r;leftNote=n}
          if(l>max){max=l;rightNote=n}
        }
        const reach=n.contactX==null?Math.max(l-root,root-r):Math.abs(tip.x[k]-root);
        if(reach>ABD_CAP[i]+.35&&overextended(h,k,n,i,w))add('FINGER_SPAN_OVERFLOW',ms,h,[n.noteId]);
        if(w.zCm<1.1&&(!supporting||t.press[i][k]>=.45)){
          state.digits[size]=i;
          xs[size]=Math.max(root-ABD_CAP[i],Math.min(root+ABD_CAP[i],tip.x[k]));
          vs[size]=tip.v[k]+w.deckV-.62;ids[size++]=n.noteId;
        }
      }
      if(max-min>maxSpan){
        if(raw||mixed)solverSpan(state,k,ms,size);
        else if(leftNote!==rightNote)spanConflict(h,k,ms,leftNote,rightNote);
      }
      state.size=size;state.exact=!!raw||mixed;
    }
    const [l,r]=states,L=l.prev,R=r.prev;
    if(L.x>R.x)add('WRIST_CROSS',ms,null,[],'info');
    if(!l.size||!r.size||Math.max(L.zCm,R.zCm)>=5||Math.abs(L.zCm-R.zCm)>=3.5||Math.abs(L.x-R.x)>6)continue;
    let possible=Math.abs(L.x-R.x)<1.5;
    for(let i=0;!possible&&i<l.size;i++)for(let j=0;j<r.size;j++)
      if(Math.abs(l.xs[i]-r.xs[j])<.352)possible=true;
    if(!possible)continue;
    precise(l,k);precise(r,k);
    if(!l.size||!r.size)continue;
    // Wrists can pass in different sensor rows. Check physical distance
    // in the plane of the slider, then test every actual fingertip below.
    const dx=(L.x-R.x)*IR.pitch,dv=(L.deckV-R.deckV)*IR.depth;
    let collision=Math.hypot(dx,dv)<1.5*IR.pitch;
    for(let i=0;i<l.size;i++)for(let j=0;j<r.size;j++)
      if(Math.abs(l.xs[i]-r.xs[j])<.35&&Math.abs(l.vs[i]-r.vs[j])<.25)collision=true;
    if(collision)add('HAND_COLLISION',ms,null,[...l.ids.slice(0,l.size),...r.ids.slice(0,r.size)].filter(Number.isInteger));
  }
  // Wrist speed belongs to the hand that moved. A simultaneous arrow on
  // the opposite hand may be much closer in score time than the slide head.
  const intervals={L:[],R:[]};
  for(const n of doc.notes)for(const seg of n.slideRelays.length?n.slideRelays:[n]){
    if(synth.mode!=='solver_only'&&segmentIgnored(n,seg))continue;
    for(const side of sides(seg.hand))
      intervals[side].push({id:n.noteId,start:seg.startMs??n.ms,end:seg.endMs??n.endMs});
  }
  function wristOwner(h,ms){
    if(!activeNotes.length)return;
    const k=Math.round(ms/dt),track=synth.tracks[h],mask=synth.masks?.[h]?.[k]??synth.mask[k];
    if(mask===1){
      const air=track.air?.[k];
      if(air&&synth.sample(h,ms,k).zCm>1.1)return air.noteId;
      const tip=track.tips.find((t,i)=>t.note[k]&&track.press[i][k]);
      if(tip)return tip.note[k].noteId;
      if(air)return air.noteId;
    }else{
      const fingers=sample(k).pose[h].fingers;
      const active=fingers.find(f=>Number.isInteger(f.noteId)&&onDeck(f))??
        fingers.find(f=>Number.isInteger(f.noteId));
      if(active)return active.noteId;
    }
    let best,distance=Infinity;
    for(const p of intervals[h]){
      const d=Math.max(0,p.start-ms,ms-p.end);
      if(d<distance){best=p.id;distance=d}
    }
    return best;
  }
  const wristIssue=issue=>issue.code==='RAPID_REV'||issue.code==='OVERSPEED_X'||issue.code==='OVERSPEED_ARM';
  for(const issue of issues)if(wristIssue(issue)){
    const id=wristOwner(issue.hand,issue.ms);
    if(id!=null)issue.noteIds.push(id);
  }
  // Velocities refer to the interval ending at each sample. Backdate only
  // after coalescing, so one legal interval still separates two violations.
  for(const issue of issues)if(issue.code==='OVERSPEED_X'||issue.code==='OVERSPEED_ARM')
    issue.ms=Math.max(0,issue.ms-dt);
  issues.sort((a,b)=>a.ms-b.ms);
  let i=0;
  for(const issue of issues){
    while(i+1<activeNotes.length&&activeNotes[i+1].ms<=issue.ms)i++;
    if(wristIssue(issue))continue;
    if((!issue.noteIds.length||issue.code.startsWith('MINE_')&&issue.noteIds.length===1)&&activeNotes.length){
      const a=activeNotes[i],b=activeNotes[i+1];
      issue.noteIds.push(b&&b.ms-issue.ms<issue.ms-a.ms?b.id:a.id);
    }
  }
  return issues;
}
