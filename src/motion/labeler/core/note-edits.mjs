import {airborne,segmentIgnored,sides,sortFingers,verified} from './schema.mjs';

// Geometry is immutable, but undo replaces label objects. Keep event indices,
// resolving chart note IDs separately (mines can leave gaps in those IDs).
export function airHandLinks(notes,{includeSameTimeHolds=false}={}){
  const parents=new Map(),links=new Map();
  for(const n of notes)if(['tap','flick','hold','slide'].includes(n.kind))parents.set(n.noteId,n.eventIndex);
  for(const n of notes){
    // Only ground parents participate. AIR-HOLD -> AIR-HOLD is a mid-air
    // handoff. Gold also links simultaneous hold heads, never a later relay.
    const i=parents.get(n.parentId);
    if(i==null||n.parentId==null)continue;
    if(n.kind!=='air'&&!(includeSameTimeHolds&&n.kind==='airhold'&&n.ms===notes[i].ms))continue;
    const group=links.get(i)??[i];
    group.push(n.eventIndex);
    links.set(i,group);links.set(n.eventIndex,group);
  }
  return links;
}

export function setHand(n,h){
  const old=n.fingers;
  n.hand=h;
  n.fingers=sortFingers(sides(h).flatMap(side=>{
    const own=old.filter(f=>f[0]===side);
    return own.length?own:old.map(f=>side+f[1]);
  }));
  delete n.primaryFinger;
}
export function syncFirst(n){
  if(n.slideRelays.length)for(const k of ['hand','fingers','row','primitive','subPrimitive'])n.slideRelays[0][k]=structuredClone(n[k]);
}

// A confirmed prefill can keep its original source. An edited AIR can also
// be unverified. Neither is available for passive repair on load or undo.
const canAutoLinkAir=(n,accepted)=>!n.verified&&n.source!=='human_edited'&&n.source!=='human_confirmed'&&!accepted?.has(n.noteId);
// TAP/AIR linking concerns the entry hand only, never a later relay.
const borrowedAirHead=n=>airborne(n)&&segmentIgnored(n,n.slideRelays?.[0]);
export function alignPrefilledAirHands(notes,links,record,acceptedPrefills){
  return normalizeAirHands(notes,links,record,n=>canAutoLinkAir(n,acceptedPrefills));
}

// Directly enabling the link is an explicit command. Passive callers supply
// an eligibility predicate so a saved split between TAP and AIR survives.
export function normalizeAirHands(notes,links=airHandLinks(notes),record,eligible){
  let changed=0;
  for(const [i,group] of links){
    if(i===group[0]||borrowedAirHead(notes[i])||(eligible&&!eligible(notes[i])))continue;
    const hand=notes[group[0]].hand;
    if((hand==='L'||hand==='R')&&notes[i].hand!==hand){
      record?.(i);
      setHand(notes[i],hand);
      // Hand repair must not rewrite a segment's own technique.
      const first=notes[i].slideRelays?.[0];
      if(first)Object.assign(first,{hand,fingers:[...notes[i].fingers]});
      changed++;
    }
  }
  return changed;
}

// History can contain independent edits made before linking was enabled.
// Capture any extra repairs in case the user disables linking before redo.
export function restoreNotes(s,snapshot,inverse){
  const notes=s.doc.notes;
  for(const n of snapshot.notes)notes[n.eventIndex]=n;
  // A review has no hand edits. Do not relink an unrelated unreviewed AIR
  // outside the confirmed range when undoing or redoing it.
  if(snapshot.reviewOnly){
    inverse.reviewOnly=true;
    return 0;
  }
  if(s.view?.tapAirSameHand===false)return 0;
  const included=new Set(snapshot.ids);
  return alignPrefilledAirHands(notes,s.airLinks,i=>{
    if(included.has(i))return;
    inverse.ids.push(i);
    inverse.notes.push(structuredClone(notes[i]));
  },s.acceptedPrefills);
}

export function mark(n){
  Object.assign(n,{verified:true,source:'human_edited',ambiguous:false});
}

export function verificationTarget(s,measure,shortcut=false){
  const selection=s.selected.size>1||s.selected.size===1&&(shortcut||!!s.rangeSelected);
  const ids=selection?[...s.selected]:s.doc.notes.filter(n=>n.measureIndex===measure).map(n=>n.eventIndex);
  const count=ids.filter(i=>verified(s.doc.notes[i])).length;
  return {ids,count,selection};
}

// Measure indices are zero-based. A note belongs to its head's measure,
// including a long note with relays. The current selection is irrelevant.
export function reviewThroughTarget(notes,end){
  if(!Number.isInteger(end)||end<0)throw RangeError('请选择要核验到的小节');
  const ids=[],measures=new Set();
  let reviewed=0,ambiguous=0,edited=0;
  for(const n of notes){
    if(n.measureIndex>end)continue;
    if(n.ambiguous){ambiguous++;continue}
    if(verified(n)){reviewed++;continue}
    ids.push(n.eventIndex);
    measures.add(n.measureIndex+1);
    if(n.source==='human_edited')edited++;
  }
  return {ids,measures,reviewed,ambiguous,edited};
}

export function confirmReviewThrough(s,api,end){
  const {ids}=reviewThroughTarget(s.doc.notes,end);
  if(!ids.length)return 0;
  const before=api.snapshot(ids);
  before.reviewOnly=true;
  for(const i of ids){
    const n=s.doc.notes[i];
    n.verified=true;
    if(n.source!=='human_edited')n.source='human_confirmed';
  }
  api.commit(before);
  return ids.length;
}

// A review changes no gestures, relay segments, solver baseline or provenance.
export function reviewNotes(s,api,ids,value){
  value??=!ids.every(i=>verified(s.doc.notes[i]));
  const changed=ids.filter(i=>verified(s.doc.notes[i])!==value);
  if(!changed.length)return;
  const before=api.snapshot(changed);
  for(const i of changed){
    const n=s.doc.notes[i];
    n.verified=value;
    if(value)n.ambiguous=false;
  }
  api.commit(before);
}

// A brush stroke can visit a linked note again as a direct target. Snapshot
// it only once, but still allow the full preset to be applied on that visit.
export function noteTransaction(s,api){
  const notes=s.doc.notes,recorded=new Set();
  const links=s.view?.tapAirSameHand===false?null:s.airLinks??airHandLinks(notes);
  let before;
  function record(i){
    if(recorded.has(i))return;
    recorded.add(i);
    if(!before)before=api.snapshot([i]);
    else{before.ids.push(i);before.notes.push(structuredClone(notes[i]))}
  }
  return {
    apply(fn,auto=true,ids=[...s.selected],{assignHand=false}={}){
      const changes=new Map(),bothTargets=new Set();
      for(const i of ids){
        const n=notes[i],old=n.hand,oldX=n.contactX;
        record(i);
        if(fn(n)===false)continue;
        // A slide follows either a fraction of its current width or an
        // absolute contact offset. The field just edited takes precedence.
        if(n.slidePosition!=null){
          if(n.kind!=='slide'||(n.contactX!=null&&n.contactX!==oldX))delete n.slidePosition;
          else n.contactX=null;
        }
        if(auto)api.mark(n);
        syncFirst(n);
        // A borrowed AIR keeps its stored hand for later restoration. It
        // neither drives the ground hand nor follows a linked hand change.
        const group=borrowedAirHead(n)?null:links?.get(i);
        if(group&&n.hand==='BOTH'&&(assignHand||old!==n.hand))bothTargets.add(n);
        // Only an explicit hand assignment may drive the parent from AIR.
        if(group&&(assignHand||old!==n.hand)&&['L','R'].includes(n.hand)){
          // Defer propagation so a multi-selection flip runs only once.
          if(i===group[0]||!changes.has(group))changes.set(group,n.hand);
        }
      }
      for(const [group,hand] of changes){
        if(notes[group[0]].hand==='BOTH')continue;
        for(const i of group){
          const n=notes[i];
          if(borrowedAirHead(n)||n.hand===hand)continue;
          record(i);setHand(n,hand);syncFirst(n);api.mark(n);
        }
      }
      // BOTH on an attached AIR cannot override a single-hand parent.
      // Passive repairs keep their verification state, even during a stroke.
      if(links)normalizeAirHands(notes,links,record,n=>canAutoLinkAir(n,s.acceptedPrefills)||bothTargets.has(n));
    },
    finish(){
      if(before){api.commit(before);before=null}
    }
  };
}
