import {hiSpeedToLookaheadMs} from '../../lookahead/hispeed-physics.mjs';

// Common to ONNX and the browser-side command stream. Never interpolate
// towards an unseen SLIDE node. A live rail continues flat to the horizon.
export function visibleNote(n, until) {
  if (n.ms > until) return null;
  if (!(n.endMs > until) && !n.nodes?.some(v => v.ms > until)) return n;
  const nodes = n.nodes?.filter(v => v.ms <= until);
  return {...n, endMs: Math.min(n.endMs ?? n.ms, until), nodes,
    endTick: nodes?.at(-1)?.tick ?? n.tick};
}

export function horizon({mode='full',lookaheadMs,hiSpeed=null}={}) {
  if (!['full','lookahead'].includes(mode)) throw RangeError('Invalid mode');
  if (mode==='full') return null;
  lookaheadMs??=hiSpeed==null?650:hiSpeedToLookaheadMs(hiSpeed);
  if (!Number.isFinite(lookaheadMs) || lookaheadMs<0) throw RangeError('Invalid lookaheadMs');
  return lookaheadMs;
}

// A stable 136-row stride leaves 60 context rows per side in a 256-row
// window. Neither the chosen origin nor the padding shape depends on a
// suffix past the current query. The last block is never centred on EOF.
export function nativeBlock(i,capacity=256) {
  const stride=Math.max(1,Math.floor(capacity*17/32));
  const left=Math.floor((capacity-stride)/2);
  const start=Math.max(0,Math.floor((i-left)/stride)*stride);
  return {start,until:start+stride+left};
}
export function rightBound(notes,cut,lo=0) {
  let hi=notes.length;
  while (lo<hi) {
    const mid=(lo+hi)>>>1;
    if (notes[mid].ms<=cut) lo=mid+1; else hi=mid;
  }
  return lo;
}
const f32=new Float32Array(1),u32=new Uint32Array(f32.buffer);
function above(x) {
  f32[0]=x;
  if (f32[0]<=x) u32[0]++;
  return f32[0];
}
function belowOrEqual(x) {
  f32[0]=x;
  if(f32[0]>x) u32[0]--;
  return f32[0];
}
// Only the order and comparison with t+h use event_ms in the audited
// graph. Preserve ties, and round an out-of-view event strictly UP past
// every earlier deadline. Times are rebased to reduce rounding at long
// chart durations. If a tiny representable interval is exhausted, err on
// the side of withholding a boundary key. Never round hidden notes in.
export function localClock(notes,start,end,capacity,h) {
  const times=new Float32Array(capacity), span=Math.fround(h);
  if (!Number.isFinite(span)) throw RangeError('Invalid FP32 horizon');
  let first=0;
  for(let j=1;j<end-start;j++){
    const t=notes[start+j].ms;
    if(t===notes[start+j-1].ms){ times[j]=times[j-1];continue; }
    while(first<j && notes[start+first].ms+h<t) first++;
    const floor=above(Math.max(times[j-1],first>0?times[first-1]+span:0));
    const ceil=first<j?belowOrEqual(times[first]+span):Infinity;
    times[j]=Math.max(floor,Math.min(ceil,Math.fround(t-notes[start].ms)));
  }
  return times;
}

// Divide a fixed sight horizon between perception and motor preparation.
// 34 ms pays for interpolation, strike quantization and releasing tails.
// Flight preparation, palm lookahead and finger release must fit together.
export function motorBudget(h){
  if(h===Infinity||h==null)return {frames:27,read:Infinity};
  if(!Number.isFinite(h)||h<0)throw RangeError('Invalid horizon');
  const frames=Math.min(27,Math.max(0,Math.floor((h-34)*.060)));
  return {frames,read:Math.max(0,h-34-Math.ceil((frames+Math.min(4,Math.max(0,frames-9)))*1000/120))};
}
