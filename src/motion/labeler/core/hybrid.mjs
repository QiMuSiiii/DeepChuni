// Decode only a pristine 4401 Full prefill. Never import or merge an annotation.
import {gestures,primitives,sides,airborne,validateLabelDocument} from './schema.mjs';
import {normalizeAirHands,setHand,syncFirst} from './note-edits.mjs';

export const HYBRID='v4_r1_hybrid';
function assert(ok){if(!ok)throw Error('Hybrid 预填数据与谱面不匹配')}

export function propose(base,parsed,rows,{tapAirSameHand=true}={}){
  assert(base.notes.length===rows.length);
  assert(base.prefill.mode==='full');
  assert(!base.wristAnchors.L.length&&!base.wristAnchors.R.length);
  assert(base.notes.every(n=>n.verified===false&&n.source==='solver_prefill'&&!n.ambiguous));
  const doc=structuredClone(base),prev={};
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
    if(prior!==hand&&n.slideRelays.length){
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
