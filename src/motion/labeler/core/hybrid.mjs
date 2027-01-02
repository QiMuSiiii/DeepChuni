// Decode only a pristine 4401 Full prefill. Never import or merge an annotation.
import {gestures,primitives,sides,airborne,groundLong,segmentAt,segmentIgnored,splitRelay,validateLabelDocument} from './schema.mjs';
import {normalizeAirHands,setHand,syncFirst} from './note-edits.mjs';
import {spanAt} from '../../runtime/v2/group-planner.mjs';
import {dt} from '../../air-physics/air-sensor-refined.mjs';

export const HYBRID='v4_r1_hybrid';
function assert(ok){if(!ok)throw Error('Hybrid 预填数据与谱面不匹配')}

// Solver relays describe its original grips. A predicted head can have a
// different owner and different fingers, so the old cuts are timing hints,
// never evidence that an idle hand should take the ribbon.
const reach=4.35; // same maximum gap between contacts as diagnostics
const lead=60; // same landing neighbourhood as relayContacts, in ms
const handBit=h=>h==='L'?1:h==='R'?2:3;
function restoreRelays(notes,active,hints){
  if(!hints.size)return;
  const held=new Set();
  for(const [i,n] of notes.entries()){
    for(const o of held)if(o.endMs<=n.ms)held.delete(o);
    if(n.endMs>n.ms)held.add(n);
    if(!hints.has(n)||n.endMs-n.ms<=2*lead)continue;
    const strip=active[i],start=Math.round(n.ms/dt);
    // Project every overlapping sustain onto one clock. In particular an AIR
    // that started earlier still occupies that hand when a new TAP arrives.
    const busy=new Uint8Array(Math.round(n.endMs/dt)-start+1);
    const reserve=(o,k,ms)=>{
      const part=segmentAt(o,ms);
      if(segmentIgnored(o,part))return;
      const hand=part?.hand??o.hand;
      if(!airborne(o)){
        const [a,b]=spanAt(strip,ms),[l,r]=spanAt(active[o.eventIndex],ms);
        const gap=Math.max(l-b,a-r);
        // Two independent contacts separated by a full sensor cannot be
        // held by the same digit. A neighbouring key can share its edge.
        const grip=part??o;
        const sameDigit=n.subPrimitive==='press'&&grip.subPrimitive==='press'&&
          n.fingers.length===1&&grip.fingers.length===1&&n.fingers[0][1]===grip.fingers[0][1];
        if(gap<=reach&&!(gap>=1&&sameDigit))return;
        // Two ribbons fanning out from the same hand must not both yield
        // their inside branch. Keep the left path on L and the right on R.
        if(o.ms===n.ms&&hints.has(o)&&hand===n.hand&&(hand==='L'?a<l:b>r))return;
      }
      busy[k]|=handBit(hand);
    };
    function consider(o){
      if(o===n||o.parentId===n.noteId||o.kind==='mine'||o.subPrimitive==='air_dip')return;
      const first=Math.max(0,Math.round(o.ms/dt)-start);
      const last=Math.min(busy.length-1,Math.round(o.endMs/dt)-start);
      for(let k=first;k<=last;k++)reserve(o,k,Math.max(o.ms,Math.min(o.endMs,(start+k)*dt)));
    }
    for(const o of held)consider(o);
    for(let j=i+1;j<notes.length&&notes[j].ms<n.endMs;j++)consider(notes[j]);
    // Reserve the entry and exit, and only split when the current hand
    // cannot reach a concurrent event but the incoming hand can stay.
    let owner=handBit(n.hand),last=n.ms;
    for(let k=0;k<busy.length;k++){
      if(!busy[k])continue;
      const t=(start+k)*dt,next=3-owner;
      if(busy[k]&next){last=t;continue}
      if(t-last<lead||n.endMs-t<lead)continue;
      // A hand needed again in the landing window cannot accept this cut.
      if(busy.subarray(k,k+1+Math.ceil(lead/dt)).some(mask=>mask&next))continue;
      const earliest=last+lead;
      const hint=hints.get(n).findLast(ms=>ms>=earliest&&ms<=t);
      const cut=hint??Math.max(earliest,t-lead);
      if(splitRelay(n,cut)){owner=next;last=t}
    }
  }
}

export function propose(base,parsed,rows,{tapAirSameHand=true}={}){
  assert(base.notes.length===rows.length);
  assert(base.prefill.mode==='full');
  assert(!base.wristAnchors.L.length&&!base.wristAnchors.R.length);
  assert(base.notes.every(n=>n.verified===false&&n.source==='solver_prefill'&&!n.ambiguous));
  const doc=structuredClone(base),prev={},hints=new Map();
  for(const [i,n] of doc.notes.entries()){
    const [hand,subPrimitive,digits,keep,confidence]=rows[i];
    assert((rows[i].length===4&&typeof keep==='boolean')||
      (Number.isFinite(keep)&&keep>=0&&keep<=1&&Number.isFinite(confidence)));
    if(keep>=.5){
      if(!airborne(n))prev[n.hand]=n;
      continue;
    }
    const primitive=primitives.find(k=>Object.hasOwn(gestures[k],subPrimitive));
    assert(primitive&&['L','R','BOTH'].includes(hand)&&/^[1-5]+$/.test(digits));
    if(hand==='BOTH')assert(digits==='2323');
    const fingers=sides(hand).flatMap(h=>[...(hand==='BOTH'?'23':digits)].map(d=>h+d));
    const prior=n.hand;
    if(groundLong(n)&&!n.ignoreHoldBody&&!n.slideRelays.some(s=>s.ignoreMotion)){
      if(hand!=='BOTH')hints.set(n,prior==='BOTH'?[]:n.slideRelays.slice(1).map(s=>s.startMs));
      n.slideRelays=[];
    }else if(prior!==hand&&n.slideRelays.length){
      if([prior,hand].includes('BOTH'))n.slideRelays=[];
      else for(const seg of n.slideRelays)if(seg.hand!=='BOTH')setHand(seg,seg.hand==='L'?'R':'L');
    }
    Object.assign(n,{hand,subPrimitive,primitive,fingers,source:'model_prefill',gestureGroupId:null});
    syncFirst(n);
    if(airborne(n))continue;
    const p=prev[hand];
    if(subPrimitive==='sweep'){
      n.gestureGroupId=p?.subPrimitive==='sweep'&&p.gestureGroupId&&n.ms>p.ms&&n.ms-p.ms<=85?
        p.gestureGroupId:'proposal-'+i;
    }
    prev[hand]=n;
  }
  // Use exactly the same instantaneous AIR link policy as the editor.
  const links=tapAirSameHand?normalizeAirHands(doc.notes,undefined,i=>{doc.notes[i].source='model_prefill'}):0;
  restoreRelays(doc.notes,parsed.activeNotes,hints);
  validateLabelDocument(doc,parsed);
  return {doc,links};
}


export function applyHybrid(base,parsed,packet,options){
  assert(packet.model===HYBRID&&/^[a-f0-9]{64}$/.test(packet.weights));
  assert(packet.chartKey===base.chart.chartKey&&packet.geometrySha256===parsed.geometrySha256&&
    packet.chartTextSha256===parsed.chartTextSha256);
  const {doc,links}=propose(base,parsed,packet.rows,options);
  doc.prefill={...base.prefill,solverVersion:base.prefill.modelVersion,solverHash:base.prefill.modelHash,
    modelVersion:HYBRID,modelHash:packet.weights,airLinks:links};
  return doc;
}
