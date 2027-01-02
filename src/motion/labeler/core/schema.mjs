export const VERSION = 'deepchuni-label-v1';
export const gestures = {
  PALM_JOIN: {join:'并指拍', palm:'大巴掌拍砖', beat:'单掌接拍'},
  SWEEP_BLADE: {flick:'整腕 Flick', palm_flick:'大巴掌拨', sweep:'连续扫', glide:'并指随条', brush:'折返滑'},
  LOCKED_RUB: {rub_protect:'保护搓', rub_ex:'黄键搓', rub_sustain:'贴板慢搓'},
  INDEP_PRESS: {press:'独立指压', counter:'对切', fixed_brace:'定掌守条'},
  CLOTH_AIR: {air_wave:'挥击', air_hold:'滞空', cloth:'布配置', air_dip:'短落弹回'}
};
export const primitives = Object.keys(gestures);
export const hands = ['L','R','BOTH'], rows = ['upper','lower','both','auto'];
export const crosses = ['none','L_over_R','R_over_L','auto'];
export const digits = hands.slice(0,2).flatMap(h=>[1,2,3,4,5].map(i=>h+i));
export const sides = h=>h==='BOTH'?['L','R']:[h];
export const sortFingers = a=>digits.filter(f=>a.includes(f));
// Old projects may omit the flag. Explicit false always wins, even after editing.
export const verified = n=>!n.ambiguous && (n.verified===undefined
  ? n.source==='human_edited'||n.source==='human_confirmed' : n.verified===true);
export const sustained = n=>['hold','slide','airhold','airslide'].includes(n.kind) && n.endMs>n.ms;
export const airborne = n=>['air','airhold','airslide','airaction','crush'].includes(n.kind);
export const groundLong = n=>sustained(n)&&(n.kind==='hold'||n.kind==='slide');
export const flickStroke = n=>n.subPrimitive==='flick'||n.subPrimitive==='palm_flick'||
  (n.kind==='flick'&&(n.primitive==='SWEEP_BLADE'||n.subPrimitive==='palm'||n.primitive==='LOCKED_RUB'));
export const fingerCatch = n=>n.primitive==='INDEP_PRESS'||n.subPrimitive==='join';
export const fields = ['hand','primitive','subPrimitive','fingers','row','contactX','slidePosition','crossIntent','gestureGroupId','slideRelays','airAction','holdBodyPosture','ignoreHoldBody','ignoreAirMotion'];
export const labelKeys = ['noteId','kind','isEx','tick','ms','endTick','endMs','l','r','airDir','parentId','measureIndex'];
export const segment = n=>({startMs:n.ms,endMs:n.endMs,hand:n.hand,fingers:[...n.fingers],row:n.row,
  primitive:n.primitive,subPrimitive:n.subPrimitive,handoffMode:null});
// A cut owns its incoming sample. The final segment also owns the tail.
export const segmentAt = (n,ms)=>n.slideRelays?.find((s,i,a)=>
  s.startMs<=ms && (ms<s.endMs || (i===a.length-1 && ms===s.endMs)));
export const segmentIgnored = (n,part)=>
  n.ignoreHoldBody===true || n.ignoreAirMotion===true || part?.ignoreMotion===true;
function cut(n,ms,relay){
  if(!sustained(n)||!Number.isFinite(ms)||ms<=n.ms||ms>=n.endMs)return false;
  const a=n.slideRelays;
  if(!a.length)a.push(segment(n));
  const i=a.findIndex(s=>s.startMs<ms && ms<s.endMs);
  if(i<0)return false;
  const s=a[i],next={...s,startMs:ms,fingers:[...s.fingers],handoffMode:'overlap_relay'};
  if(relay){
    next.hand=s.hand==='L'?'R':'L';
    next.fingers=sortFingers(s.fingers.map(f=>next.hand+f[1]));
    delete next.primaryFinger;
  }
  a.splice(i+1,0,next);
  s.endMs=ms;
  return true;
}
export const splitRelay = (n,ms)=>cut(n,ms,true);
export const splitSegment = (n,ms)=>cut(n,ms,false);
export function mergeSegment(n,index){
  const a=n.slideRelays;
  if(!sustained(n)||!Number.isInteger(index)||!a[index]||a.length===1)return false;
  if(index)a[index-1].endMs=a[index].endMs;
  else{
    const next=a[1];
    next.startMs=n.ms;
    next.handoffMode=null;
    for(const k of ['hand','primitive','subPrimitive','row'])n[k]=next[k];
    n.fingers=[...next.fingers];
    delete n.primaryFinger;
    if(!fingerCatch(n))delete n.holdBodyPosture;
  }
  // Keep the last segment. Its ignore flag has no whole-note SLIDE equivalent.
  a.splice(index,1);
  return true;
}
export function setSegmentIgnored(n,index,ignored){
  if(!sustained(n)||typeof ignored!=='boolean'||!Number.isInteger(index))return false;
  const a=n.slideRelays;
  if(!a[index]&&(a.length||index!==0))return false;
  if(segmentIgnored(n,a[index])===ignored)return false;
  if(!a.length)a.push(segment(n));
  // Only expand a legacy whole-note override when making an exception.
  if(n.ignoreHoldBody||n.ignoreAirMotion){
    for(const part of a)part.ignoreMotion=true;
    delete n.ignoreHoldBody;
    delete n.ignoreAirMotion;
  }
  if(ignored)a[index].ignoreMotion=true;
  else delete a[index].ignoreMotion;
  return true;
}
export function setAllSegmentsIgnored(n,ignored){
  if(typeof ignored!=='boolean')return false;
  const a=n.slideRelays;
  const field=n.kind==='hold'?'ignoreHoldBody':airborne(n)?'ignoreAirMotion':null;
  if(!field&&!(n.kind==='slide'&&sustained(n)))return false;
  if((a.length?a:[null]).every(part=>segmentIgnored(n,part)===ignored))return false;
  if(field&&ignored)n[field]=true;
  else if(field)delete n[field];
  if(!field&&!a.length)a.push(segment(n));
  for(const part of a){
    if(!field&&ignored)part.ignoreMotion=true;
    else delete part.ignoreMotion;
  }
  return true;
}
export function validRelays(n) {
  const a=n.slideRelays;
  return Array.isArray(a) && (!a.length || (sustained(n) && a[0]?.hand===n.hand &&
    JSON.stringify(a[0].fingers)===JSON.stringify(n.fingers) && a.at(-1)?.endMs===n.endMs &&
    a.every((s,i)=>s!=null && s.slidePosition==null && !Object.hasOwn(s,'ignoreHoldBody') && !Object.hasOwn(s,'ignoreAirMotion') &&
      (!Object.hasOwn(s,'ignoreMotion')||typeof s.ignoreMotion==='boolean') &&
      Number.isFinite(s.endMs) && s.endMs>s.startMs && s.startMs===(i?a[i-1].endMs:n.ms)
      && (i?['overlap_relay','jump_relay','both_hold'].includes(s.handoffMode):s.handoffMode===null))));
}
export function statistics(doc,issues) {
  let verifiedCount=0,humanEditedCount=0,humanConfirmedCount=0,ambiguousCount=0;
  for(const n of doc.notes){
    if(n.ambiguous)ambiguousCount++;
    if(n.source==='human_edited')humanEditedCount++;
    if(!verified(n))continue;
    verifiedCount++;
    if(n.source!=='human_edited')humanConfirmedCount++;
  }
  const totalNotes=doc.notes.length;
  return {totalNotes,verifiedCount,humanEditedCount,humanConfirmedCount,
    unverifiedCount:totalNotes-verifiedCount-ambiguousCount,ambiguousCount,verifiedRatio:verifiedCount/(totalNotes||1),
    wristAnchorCount:doc.wristAnchors.L.length+doc.wristAnchors.R.length,
    errorCount:issues?.filter(i=>i.severity==='error').length??doc.stats?.errorCount??0,
    warnCount:issues?.filter(i=>i.severity==='warn').length??doc.stats?.warnCount??0};
}
export function sections(pc,notes,size=8) {
  const list=[];
  for(let i=0;i<pc.measures.length;i+=size){
    const last=pc.measures[Math.min(i+size,pc.measures.length)-1];
    list.push({id:'sec_'+String(list.length).padStart(2,'0'),label:'M'+(i+1)+(size===1?'':'–M'+(last.index+1)),
      startMeasure:i,endMeasure:last.index,startMs:pc.measures[i].startMs,endMs:last.endMs,noteCount:0,verifiedCount:0});
  }
  return updateSections(list,notes);
}
function updateSections(list,notes){
  let i=0;
  for(const s of list)s.noteCount=s.verifiedCount=0;
  // Sections and events are both in chart order. Keep the imported grouping.
  for(const n of notes){
    while(i<list.length&&list[i].endMeasure<n.measureIndex)i++;
    const s=list[i];
    if(s&&n.measureIndex>=s.startMeasure){s.noteCount++;if(verified(n))s.verifiedCount++}
  }
  for(const s of list)s.completed=s.noteCount===s.verifiedCount;
  return list;
}
function check(ok,msg){if(!ok)throw Error(msg)}
const range=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b;
const nullableString=s=>s===null||typeof s==='string';
function checkGesture(n,i){
  check(hands.includes(n.hand)&&rows.includes(n.row)&&primitives.includes(n.primitive)&&
    Object.hasOwn(gestures[n.primitive],n.subPrimitive),'无效手别、排或原语 #'+i);
  check(Array.isArray(n.fingers)&&JSON.stringify(sortFingers(n.fingers))===JSON.stringify(n.fingers)&&
    sides(n.hand).every(h=>n.fingers.some(f=>f[0]===h))&&n.fingers.every(f=>sides(n.hand).includes(f[0])) &&
    (n.primaryFinger==null||n.fingers.includes(n.primaryFinger)),'无效指号 #'+i);
}
// Bind to trusted features calculated from the chart, never to a client-supplied digest alone.
export function validateLabelDocument(doc,expected){
  const c=doc?.chart;
  check(doc?.schemaVersion===VERSION&&typeof c?.chartKey==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(c.chartKey),'无效工程版本或 chartKey');
  check(/^[a-f0-9]{64}$/.test(c.geometrySha256)&&(!expected||c.geometrySha256===(expected.geometrySha256??expected)),'geometrySha256 与谱面不匹配');
  check(/^[a-f0-9]{64}$/.test(c.chartTextSha256)&&(!expected?.chartTextSha256||expected.chartTextSha256===c.chartTextSha256),'chartTextSha256 不匹配');
  check(typeof c.title==='string'&&(c.songId===null||Number.isSafeInteger(c.songId))&&range(c.durationMs,0,3600000)&&[2,3,4].includes(c.diff)&&['catalog_dcm1','raw','studio'].includes(c.sourceKind)&&
    ['full','lookahead'].includes(doc.prefill?.mode)&&typeof doc.prefill.modelVersion==='string'&&
    Number.isFinite(Date.parse(doc.updatedAt))&&Array.isArray(doc.sections),'无效工程元数据');
  check(Array.isArray(doc.notes)&&doc.notes.length>0&&doc.notes.length===c.activeNoteCount&&
    (!expected?.notes||expected.notes.length===doc.notes.length),'音符数量不匹配');
  doc.notes.forEach((n,i)=>{
    if(n.verified===undefined)n.verified=verified(n);
    const ref=expected?.notes?.[i];
    check(n.eventIndex===i&&Number.isFinite(n.ms)&&Number.isFinite(n.endMs)&&n.endMs>=n.ms&&
      (!ref||labelKeys.every(k=>ref[k]===n[k])),'音符几何或索引不匹配 #'+i);
    checkGesture(n,i);checkGesture(n.solverBaseline,i);
    for(const label of [n,n.solverBaseline]){
      check(!Object.hasOwn(label,'ignoreMotion'),'ignoreMotion 只能设置在接力段内 #'+i);
      // Whole-note playback overrides leave the authored motion and relays
      // intact. A TAP with an AIR gesture is still a ground note.
      check(!Object.hasOwn(label,'ignoreHoldBody')||(n.kind==='hold'&&label.ignoreHoldBody===true),
        '借按仅适用于 HOLD，启用值必须为 true #'+i);
      check(!Object.hasOwn(label,'ignoreAirMotion')||(airborne(n)&&label.ignoreAirMotion===true),
        '借挥仅适用于空中音符，启用值必须为 true #'+i);
      check(label.slidePosition==null||(n.kind==='slide'&&label.contactX==null&&range(label.slidePosition,0,1)),
        '条内位置仅限 SLIDE 的 0–1，不能同时指定横向 X #'+i);
      const tail=label.airAction?.tailMotion;
      check(tail==null||(n.kind==='airhold'&&['auto','hold','lower'].includes(tail)),'无效 AIR 尾动作 #'+i);
      check(label.holdBodyPosture==null||(groundLong(n)&&fingerCatch(label)&&
        ['palm','wide_palm'].includes(label.holdBodyPosture)),'无效指接转掌标注 #'+i);
    }
    if(n.solverBaseline.slideRelays){
      check(validRelays({...n,...n.solverBaseline}),'solverBaseline 接力段无效 #'+i);
      n.solverBaseline.slideRelays.forEach(s=>checkGesture(s,i));
    }
    check(validRelays(n),'slideRelays 接力区间不连续或首段未同步 #'+i);
    n.slideRelays.forEach(s=>checkGesture(s,i));
    check(crosses.includes(n.crossIntent)&&(n.contactX===null||range(n.contactX,0,16))&&nullableString(n.gestureGroupId)&&
      typeof n.verified==='boolean'&&typeof n.ambiguous==='boolean'&&typeof n.comment==='string'&&
      ['solver_prefill','model_prefill','human_edited','human_confirmed'].includes(n.source),'无效标注属性 #'+i);
    const a=n.airAction;
    check(a===null||(['raise','hold','lower','wave','dip','air_dip'].includes(a.motion)&&nullableString(a.dir)&&
      range(a.peakCm,0,40)&&(a.targetX===null||range(a.targetX,0,16))),'无效 AIR 参数 #'+i);
  });
  const ids=new Set();
  for(const h of ['L','R']){
    const times=new Set(),list=doc.wristAnchors?.[h];
    check(Array.isArray(list),'缺少腕轨');
    for(const a of list){
      check(typeof a.id==='string'&&a.id&&!ids.has(a.id)&&!times.has(a.ms)&&range(a.ms,0,c.durationMs)&&
        range(a.x,0,16)&&range(a.zCm,0,40)&&range(a.deckV,0,1)&&typeof a.verified==='boolean'&&
        nullableString(a.groupId)&&['pchip','linear','hold'].includes(a.interp),'无效或重复的腕轨锚点 '+a.id);
      times.add(a.ms);ids.add(a.id);
    }
  }
  return doc;
}

export function exportJSONL(doc,timeline,{verifiedOnly=false}={}){
  const c=doc.chart,s=statistics(doc);
  const common={schema_version:VERSION,chart_key:c.songId!=null?c.songId+':'+c.diff:c.chartKey,geometry_sha256:c.geometrySha256};
  const lines=[];
  const push=(record_type,data)=>lines.push(JSON.stringify({record_type,...common,...data}));
  push('chart_meta',{song_id:c.songId,diff:c.diff,active_note_count:s.totalNotes,verified_count:s.verifiedCount,
    unverified_count:s.unverifiedCount,ambiguous_count:s.ambiguousCount,wrist_anchor_count:s.wristAnchorCount,
    prefill_model:doc.prefill.modelVersion,prefill_mode:doc.prefill.mode});
  for(const n of doc.notes){
    const ok=verified(n);
    if(!ok&&verifiedOnly)continue;
    const pose=timeline.evalPoseAt(n.ms),h=n.hand==='R'?'R':'L';
    const finger=n.primaryFinger?.[0]===h?n.primaryFinger:n.fingers.find(f=>f[0]===h);
    const wrist_at_onset={};
    for(const side of ['L','R']){
      const a=pose[side];
      wrist_at_onset[side]={x:a.wrist.x,z_cm:a.palmHeightCm,deck_v:a.deckV??(a.wrist.deckV-1.08),anchored:!!a.anchored};
    }
    const row=n.row==='auto'?Number(pose[h].fingers[+finger[1]-1].tip.deckV>=.5):rows.indexOf(n.row);
    const parity=n.crossIntent==='auto'?(pose.wristCrossed?(pose.L.palmHeightCm>=pose.R.palmHeightCm?1:2):0):crosses.indexOf(n.crossIntent);
    push('note_label',{event_index:n.eventIndex,note_id:n.noteId,ms:n.ms,end_ms:n.endMs,kind:n.kind,is_ex:n.isEx,l:n.l,r:n.r,
      train_mask:+ok,verified:ok,source:n.source,ambiguous:n.ambiguous,
      hand:ok?n.hand:null,hand_id:ok?hands.indexOf(n.hand):-100,primitive:ok?n.primitive:null,primitive_id:ok?primitives.indexOf(n.primitive):-100,
      sub_primitive:ok?n.subPrimitive:null,fingers:ok?n.fingers:[],finger_mask_10:digits.map(f=>+(ok&&n.fingers.includes(f))),
      primary_finger_id:ok?+finger[1]-1:-100,row:ok?n.row:null,row_id:ok?row:-100,contact_x:ok?n.contactX:null,
      slide_position:ok?n.slidePosition??null:null,
      cross_intent:ok?n.crossIntent:null,parity_id:ok?parity:-100,gesture_group_id:ok?n.gestureGroupId:null,
      slide_relays:ok?n.slideRelays:[],air_action:ok?n.airAction:null,
      hold_body_posture:ok?n.holdBodyPosture??null:null,
      ...(ok&&n.ignoreHoldBody===true?{ignore_hold_body:true}:{}),
      ...(ok&&n.ignoreAirMotion===true?{ignore_air_motion:true}:{}),
      ...(!ok?{prefill_hand:n.solverBaseline.hand,prefill_primitive:n.solverBaseline.primitive}:{}),wrist_at_onset});
  }
  for(const [hand_id,hand] of ['L','R'].entries()){
    for(const a of [...doc.wristAnchors[hand]].sort((a,b)=>a.ms-b.ms)){
      if(verifiedOnly&&!a.verified)continue;
      push('wrist_anchor',{hand,hand_id,id:a.id,ms:a.ms,x:a.x,z_cm:a.zCm,deck_v:a.deckV,interp:a.interp,group_id:a.groupId,train_mask:+a.verified});
    }
  }
  return lines.join('\n')+'\n';
}
// Sparse training files are applied to a fresh prefill. Masked rows cannot restore discarded edits.
export function importJSONL(text,base){
  const doc=structuredClone(base),seen=new Set();
  const [meta,...records]=text.trim().split(/\r?\n/).map(s=>JSON.parse(s));
  check(meta.record_type==='chart_meta'&&meta.geometry_sha256===doc.chart.geometrySha256&&meta.active_note_count===doc.notes.length,'JSONL 谱面不匹配');
  for(const r of records){
    check(r.schema_version===VERSION&&r.geometry_sha256===meta.geometry_sha256&&r.chart_key===meta.chart_key,'请导入单谱 JSONL');
    if(r.record_type==='wrist_anchor'){
      doc.wristAnchors[r.hand].push({id:r.id,ms:r.ms,x:r.x,zCm:r.z_cm,deckV:r.deck_v,interp:r.interp,groupId:r.group_id,verified:r.train_mask===1,comment:''});
    }else{
      const n=doc.notes[r.event_index];
      check(r.record_type==='note_label'&&n&&n.noteId===r.note_id&&!seen.has(n.eventIndex),'JSONL 索引错误');
      seen.add(n.eventIndex);
      if(r.train_mask===1&&!r.ambiguous){
        Object.assign(n,{hand:r.hand,primitive:r.primitive,subPrimitive:r.sub_primitive,fingers:r.fingers,
          primaryFinger:(r.hand==='R'?'R':'L')+(r.primary_finger_id+1),row:r.row,contactX:r.contact_x,crossIntent:r.cross_intent,
          gestureGroupId:r.gesture_group_id,slideRelays:r.slide_relays,airAction:r.air_action,verified:true,source:r.source,
          ...(r.hold_body_posture!=null?{holdBodyPosture:r.hold_body_posture}:{})});
        if(r.slide_position==null)delete n.slidePosition;
        else n.slidePosition=r.slide_position;
        if(Object.hasOwn(r,'ignore_hold_body'))n.ignoreHoldBody=r.ignore_hold_body;
        else delete n.ignoreHoldBody;
        if(Object.hasOwn(r,'ignore_air_motion'))n.ignoreAirMotion=r.ignore_air_motion;
        else delete n.ignoreAirMotion;
      }else n.ambiguous=!!r.ambiguous;
    }
  }
  updateSections(doc.sections,doc.notes);
  doc.stats=statistics(doc);
  return validateLabelDocument(doc,base.chart);
}
