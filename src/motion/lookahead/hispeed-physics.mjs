// LXNS ground-head centres, chart milliseconds, zero display offset. Source line map in the spec.
// Studio chunithm.bin field/wall/z [0] = -460; SPAWN_CONSTANTS.depthOrigin = -65.
// depth = -65 - 1.5 * (60/1000) * internalSpeed * integratedMs * DCM.
// -550 (allocation window) and -500 (track mesh) are both behind the default wall.
const DISTANCE_MS = (460 - 65) / (1.5 * 0.06);
const positive = (value, name) => {
  if (!(Number.isFinite(value) && value > 0)) throw RangeError(name);
  return value;
};
function finite(v, name) {
  if (!Number.isFinite(v)) throw RangeError(name);
  return v;
}
export function eventTime(n) {
  return finite(typeof n === 'number' ? n : n.event_ms ?? n.ms ?? n.eventMs, 'event_ms');
}

// field/speed-options zipped with SPEED_ROWS (5518). Continuous interpolation for
// inverse queries between selectable rows. 20 denotes SONIC, not 20 internal units.
function internal(h) {
  if (h === 'SONIC') return 60;
  if (!(Number.isFinite(h) && h >= 1 && h <= 20)) throw RangeError('Hi-Speed 1..20');
  return h <= 15 ? 0.8*h : h <= 19 ? 12 + 2*(h-15) : 20 + 40*(h-19);
}
function display(v) {
  if (v < 0.8 - 1e-10 || v > 60 + 1e-10) throw RangeError('No matching Hi-Speed');
  return Math.max(1, Math.min(20, v <= 12 ? v/0.8 : v <= 20 ? 15+(v-12)/2 : 19+(v-20)/40));
}
function limits(o) {
  if (o.clamp === false) return [0, Infinity];
  const lo = finite(o.minMs ?? 100, 'minMs'), hi = positive(o.maxMs ?? 2000, 'maxMs');
  if (lo < 0 || lo > hi) throw RangeError('bounds');
  return [lo, hi];
}
const clamp = (x,[lo,hi]) => Math.max(lo, Math.min(hi,x));

function ranges(rows) {
  return rows.filter(r => !r.isReset).map(r => {
    const start = finite(r.startMs, 'startMs'), end = r.endMs ?? Infinity;
    if (!(end > start)) throw RangeError('endMs');
    return {start, end, value: finite(r.ratio ?? r.value ?? r.multiplier, 'ratio'), layer:r.layer ?? 0};
  }).sort((a,b)=>a.start-b.start);
}
// Use pc.timeline from pipeline/lexer.mjs (already BPM-integrated), never multiply
// layers together. SLA chooses the highest containing area, per assignSla, 3380-3427.
function prepare(o) {
  const t = o.timeline ?? (typeof o.dynamicSoflan === 'object' ? o.dynamicSoflan : null) ?? {};
  const speeds = ranges(o.speedEvents ?? o.segments ?? t.speedEvents ?? (Array.isArray(t) ? t : []));
  const scroll = ranges(o.scrollEvents ?? t.scrollEvents ?? []);
  const areas = o.slaHints ?? t.slaHints ?? [];
  const multiplier = positive(o.speedMultiplier ?? o.hiSpeedMultiplier ?? 1,'speedMultiplier');
  return {speeds, scroll, areas, multiplier};
}
function layersFor(areas) {
  if (!areas.length) return [0];
  // All possible inclusive lane spans, independent of future notes.
  const keys = new Set();
  for (let l=0;l<16;l++) for (let r=l;r<16;r++) {
    let key=0;
    for (const a of areas) if (a.l<=l && a.r>=r) key=Math.max(key,a.flag);
    keys.add(key);
  }
  return [...keys];
}
const active = (r,t) => r.start<=t && t<r.end;
const dcm = (rows,q) => rows.find(r=>r.value!==0 && active(r,q))?.value ?? 1;

// Build affine pieces of depth versus elapsed time. Forward = freeze now and scan
// future hit times. Backward = freeze hitMs and scan earlier display times.
// timelineIntegral (5974-5998) adds (rate-1)*overlap, including overlapping SFL.
// speedAt (5742-5769) samples DCM at now + integratedMs + 1, NOT at raw hitMs.
function* pieces(p, anchor, until, layer, backward) {
  const sign = backward ? -1 : 1;
  const cuts = new Set([0,until]);
  const add = time => {
    const x = (time-anchor)*sign;
    if (x>0 && x<until) cuts.add(x);
  };
  const rows = p.speeds.filter(r=>r.layer===layer);
  for (const r of rows) { add(r.start); add(r.end); }
  const xs = [...cuts].sort((a,b)=>a-b);
  let distance = 0;
  for (let k=1;k<xs.length;k++) {
    const a=xs[k-1], b=xs[k];
    const t=anchor + sign*(Number.isFinite(b) ? (a+b)/2 : a+1);
    let rate=1;
    for (const r of rows) if (active(r,t)) rate+=r.value-1;
    const q=anchor + (backward ? -a : 0) + distance + 1;
    const slope=rate-(backward?1:0);
    const splits=[a,b];
    if (slope) for (const r of p.scroll) for (const edge of [r.start,r.end]) {
      const x=a+(edge-q)/slope;
      if (x>a && x<b) splits.push(x);
    }
    splits.sort((x,y)=>x-y);
    for (let j=1;j<splits.length;j++) {
      const x=splits[j-1], y=splits[j];
      if (y===x) continue;
      const probe=Number.isFinite(y) ? (x+y)/2 : x+1;
      const scale=dcm(p.scroll,q+(probe-a)*slope);
      yield {x,y,d:distance+(x-a)*rate,rate,scale,atEdge:dcm(p.scroll,q+(x-a)*slope)};
    }
    distance+=(b-a)*rate;
  }
}

// For a discontinuous exit, keep the *inclusive* time mask strictly before
// the jump even after adding the chart clock back to the relative duration.
function before(x, now) {
  return Math.max(0,x - Number.EPSILON*Math.max(1,Math.abs(now),Math.abs(now+x))*2);
}
function firstExit(p,anchor,budget,until,layer,backward=false,start=0) {
  if (until===0) return 0;
  let endpoint=0;
  for (const {x,y,d,rate,scale,atEdge} of pieces(p,anchor,until,layer,backward)) {
    if (y<=start) continue;
    const a=Math.max(start,x), v=d+(a-x)*rate;
    const at=v*(a===x ? atEdge : scale);
    if (at<0 || at>budget) return before(a,anchor);
    const z=v*scale, slope=rate*scale;
    if (z<0 || z>budget) return a;
    if (slope>0 && (budget-z)/slope < y-a) return a+(budget-z)/slope;
    if (slope<0 && -z/slope < y-a) return a-z/slope;
    endpoint=d+(y-x)*rate;
  }
  // The right endpoint can be exactly the first millisecond of a DCM jump.
  if (Number.isFinite(until) && p.scroll.length) {
    const z=endpoint*dcm(p.scroll,anchor+(backward?-until:0)+endpoint+1);
    if (z<0 || z>budget) return before(until,anchor);
  }
  return until;
}
function clock(o) {
  if (o.currentMs!=null && o.hitMs!=null) throw RangeError('Choose currentMs or hitMs');
  return [finite(o.hitMs ?? o.currentMs ?? 0,'clock'),o.hitMs!=null];
}
export function hiSpeedToLookaheadMs(hiSpeed, options={}) {
  const p=prepare(options), [anchor,backward]=clock(options);
  const budget=DISTANCE_MS/(internal(hiSpeed)*p.multiplier);
  const ms=firstExit(p,anchor,budget,Infinity,options.layer??0,backward);
  return clamp(ms, limits(options));
}
export function visibleApproachMs(hiSpeed, hitMs, options={}) {
  return hiSpeedToLookaheadMs(hiSpeed,{...options,hitMs,clamp:false});
}
export function lookaheadMsToHiSpeed(ms, options={}) {
  ms=clamp(positive(ms,'ms'),limits(options));
  const p=prepare(options), [anchor,backward]=clock(options), layer=options.layer??0;
  let distance=0,last;
  for (const r of pieces(p,anchor,ms,layer,backward)) {
    last=r;
    distance=r.d+(r.y-r.x)*r.rate;
  }
  const q=anchor+(backward?-ms:0)+distance+1;
  if (!(last.rate>0) || last.scale!==dcm(p.scroll,q))
    throw RangeError('Cannot invert a stop, reversal or scroll jump');
  const travel=positive(distance*dcm(p.scroll,q),'non-invertible scroll');
  const h=display(DISTANCE_MS/(travel*p.multiplier));
  const actual=hiSpeedToLookaheadMs(h,{...options,clamp:false});
  if (Math.abs(actual-ms)>1e-7) throw RangeError('No unique continuous first exit');
  return h;
}

// SLA changes which layers can occur at each *target* time. Take the common
// continuous prefix across those layers so a future lane edit cannot change i.
function commonPrefix(p,now,budget,cap,layer) {
  if (!p.areas.length || layer!=null) return firstExit(p,now,budget,cap,layer??0);
  const cuts=new Set([0,cap]);
  for (const a of p.areas) for (const t of [a.startMs,a.endMs])
    if (t>now && t<now+cap) cuts.add(t-now);
  const xs=[...cuts].sort((a,b)=>a-b);
  for (let i=1;i<xs.length;i++) {
    const a=xs[i-1], b=xs[i], t=now+a;
    const keys=layersFor(p.areas.filter(r=>r.startMs<=t && t<r.endMs));
    let end=b;
    for (const key of keys) end=Math.min(end,firstExit(p,now,budget,b,key,false,a));
    if (end<b) return end;
  }
  return cap;
}
export const isAir = n => ['air','airhold','airslide','crush'].includes(n.kind);
export function computeDynamicVisibility(notes, options={}) {
  const {mode=options.hiSpeed!=null?'hispeed':'fixed',lookaheadMs,hiSpeed=8,
    dynamicSoflan=false,airOcclusionPenaltyMs=0}=options;
  if (!['full','fixed','limited','lookahead','hispeed','dynamic'].includes(mode)) throw RangeError('mode');
  const full=mode==='full', speed=mode==='hispeed'||mode==='dynamic'||
    (mode==='lookahead' && options.hiSpeed!=null && lookaheadMs==null);
  const dynamic=!!dynamicSoflan || mode==='dynamic';
  const p=prepare(options), bounds=limits(options);
  const cap=lookaheadMs==null ? (speed ? bounds[1] : 650) : finite(lookaheadMs,'lookaheadMs');
  if (cap<0 || finite(airOcclusionPenaltyMs,'airOcclusionPenaltyMs')<0) throw RangeError('window');
  const budget=speed ? DISTANCE_MS/(internal(hiSpeed)*p.multiplier) : cap;
  const times=Array.from(notes,eventTime), n=times.length;
  for(let i=1;i<n;i++) if(times[i]<times[i-1]) throw RangeError('Sort by event_ms');
  const windows=[], effLookaheadMs=[], jMax=[], airOccluded=[];
  let airUntil=-Infinity;
  for(let i=0;i<n;) {
    const now=times[i];
    let next=i;
    do {
      const note=notes[next++];
      if (isAir(note)) airUntil=Math.max(airUntil,note.endMs??now);
    } while(next<n && times[next]===now);
    const air=airUntil>=now;
    // A hard cap may only shorten the window. Do not promote a sub-100ms
    // physical prefix through the UI minimum during stops, jumps or reversal.
    const max=Math.min(cap,bounds[1]);
    // Without a chart timeline a stream can supply its *current* SFL rate.
    // Hold that sample constant. Never infer changes from future note attributes.
    let local=p;
    if(dynamic && !p.speeds.length) {
      const rate=notes[i].speedMult ?? notes[i].hiSpeedMultiplier ?? 1;
      if(rate!==1) local={...p,speeds:[{start:now,end:Infinity,
        value:finite(rate,'speedMult'),layer:options.layer??0}]};
    }
    const raw=full ? Infinity : dynamic ? commonPrefix(local,now,budget,max,options.layer) : Math.min(budget,max);
    const eff=full ? Infinity : Math.max(0,raw-(air?airOcclusionPenaltyMs:0));
    let lo=next,hi=n;
    while(lo<hi) {
      const m=(lo+hi)>>>1;
      if(times[m]<=now+eff) lo=m+1; else hi=m;
    }
    for(;i<next;i++) {
      jMax.push(lo-1); windows.push([i,lo-1]); effLookaheadMs.push(eff); airOccluded.push(air);
    }
  }
  return {windows,jMax,effLookaheadMs,airOccluded};
}

// Display-only. Never send hidden geometry or counts from the UI to a model.
export function buildVisibilityTimelineForUI(notes,currentMs,lookaheadMs,horizonMs=2000) {
  finite(currentMs,'currentMs'); positive(horizonMs,'horizonMs');
  if (!(lookaheadMs>=0 && typeof lookaheadMs==='number')) throw RangeError('lookaheadMs');
  const visibleMs=Math.min(lookaheadMs,horizonMs);
  const items=[];
  notes.forEach((n,index)=>{
    const ms=eventTime(n), deltaMs=ms-currentMs;
    if(ms<currentMs || ms>currentMs+horizonMs || n.valid===false || n.valid===0) return;
    items.push({index,ms,deltaMs,x:deltaMs/horizonMs,kind:n.kind,l:n.l,r:n.r,visible:ms<=currentMs+visibleMs});
  });
  return {currentMs,horizonMs,visibleMs,boundary:visibleMs/horizonMs,items,
    visible:items.filter(n=>n.visible),hidden:items.filter(n=>!n.visible)};
}
