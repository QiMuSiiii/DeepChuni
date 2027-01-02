import {compileChart} from '../../web/lexer.mjs';
import {applyHybrid} from './hybrid.mjs';
import {extractNoteFeatures} from '../../runtime/feature-extractor.mjs';
import {buildContactTimeline} from '../../runtime/v2/contacts.mjs';
import {IR} from '../../air-physics/air-sensor-refined.mjs';
import {mid} from '../../runtime/v2/group-planner.mjs';
import {airHandLinks,normalizeAirHands,alignPrefilledAirHands} from './note-edits.mjs';
import {VERSION,gestures,primitives,sortFingers,sides,airborne,sustained,groundLong,sections,statistics,segment,validateLabelDocument,importJSONL} from './schema.mjs';

async function digest(...parts){
  const buf=await new Blob(parts).arrayBuffer();
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buf)),v=>v.toString(16).padStart(2,'0')).join('');
}
export async function parseChart(chartText){
  const pc=compileChart(chartText,{blindId:'LABELER'}),x=extractNoteFeatures(pc);
  const durationMs=x.notes.reduce((t,n)=>Math.max(t,n.endMs??n.ms),pc.durationMs??0);
  if(!x.count||x.count>99999||!(durationMs>0&&durationMs<3600000))throw Error('无有效音符或时间轴异常');
  const [geometrySha256,chartTextSha256]=await Promise.all([digest(x.eventMs.buffer,x.feats.buffer),digest(chartText)]);
  const notes=x.notes.map(({id,kind,isEx,tick,ms,endTick,endMs,l,r,airDir,parentId},eventIndex)=>({
    eventIndex,noteId:id,kind,isEx:!!isEx,tick,ms,endTick:endTick??tick,endMs:endMs??ms,l,r,
    airDir:airDir??null,parentId:parentId??null,measureIndex:pc.tickToMeasure(tick).measureIndex
  }));
  return {pc,activeNotes:x.notes,notes,durationMs,geometrySha256,chartTextSha256};
}
export function technique(n,e){
  const c=e.control;
  if(e.airDip||c==='airDip')return 'air_dip';
  if(airborne(n))return n.kind==='air'?'air_wave':'air_hold';
  if(groundLong(n)||n.kind==='hold'||n.kind==='slide')return 'join';
  if(n.kind==='flick'||c==='precision'||c==='flick')return 'flick';
  if(c==='rub'||(!c&&e.role==='RUB'))return n.isEx?'rub_ex':'rub_protect';
  const sub={join:'join',palm:'palm',spread:'palm',beat:'beat',red:'sweep',stair:'sweep',glide:'glide',
    brush:'brush',return:'brush',sustainRub:'rub_sustain',press:'press',split:'press',counter:'counter',
    fixedBrace:'fixed_brace',brace:'fixed_brace',anchor:'fixed_brace'}[c];
  return sub??(e.role==='PALM'?'palm':e.role==='TAP_SLIDE'?'sweep':sustained(n)?'glide':'press');
}
export function airDefaults(n){
  return {motion:n.endMs>n.ms?'hold':n.airDir?.startsWith('down')?'lower':'raise',
    dir:n.airDir??'up',peakCm:IR.peak,targetX:mid(n)};
}
function relays(n,timeline){
  if(!sustained(n)||n.endMs-n.ms<40)return [];
  const list=[segment(n)];
  let candidate=null,count=0;
  for(let ms=n.ms;ms<n.endMs;ms+=25){
    const p=timeline.evalPoseAt(ms),last=list.at(-1);
    const holding=h=>p[h].fingers.filter(f=>f.noteId===n.noteId&&(f.pressed||f.holding||p[h].isAir));
    const current=['L','R'].filter(h=>holding(h).length);
    const hand=current.length===1?current[0]:null;
    if(!hand||last.hand===hand){candidate=null;count=0;continue}
    if(hand!==candidate){candidate=hand;count=0}
    if(++count<3)continue;
    const startMs=Math.max(ms-50,last.startMs+1);
    if(startMs>=n.endMs)break;
    last.endMs=startMs;
    const relayFingers=groundLong(n)?sortFingers(sides(hand).flatMap(h=>[h+'2',h+'3'])):sortFingers(holding(hand).map(f=>f.id));
    list.push({...segment(n),startMs,hand,fingers:relayFingers,handoffMode:'overlap_relay'});
    candidate=null;count=0;
  }
  return list.length>1?list:[];
}
export function solve(input,parsed,mode='full'){
  const {pc,activeNotes}=parsed;
  if(!input.predictions)mode='full';
  const modelVersion=(input.hybridPrefill?input.solverVersion:input.modelVersion)??'neutral-raw',modelHash=input.modelHashes?.[mode]??null;
  let tracks;
  const timeline=buildContactTimeline(pc,activeNotes,{predictions:input.predictions?.[mode]??[],mode,
    lookaheadMs:mode==='full'?null:650,modelVersion,modelReady:!!input.predictions,sha256:modelHash,
    count:activeNotes.length,windows:0,inspectGeometry:g=>{tracks=g.tracks}});
  // Read-only 120 Hz solved bones for the fast diagnostic pass.
  timeline.tracks=tracks;
  return {timeline,prefill:{modelVersion,mode,modelHash,generatedAt:new Date().toISOString()}};
}
export async function prefill(input,mode='full',{tapAirSameHand=true,useHybrid=true}={}){
  const parsed=await parseChart(input.chartText);
  const {pc,activeNotes,geometrySha256,chartTextSha256,durationMs}=parsed;
  if(input.geometrySha256&&input.geometrySha256!==geometrySha256)throw Error('geometrySha256 与预测不匹配');
  const {timeline,prefill}=solve(input,parsed,mode);
  const notes=parsed.notes.map(base=>{
    const e=timeline.noteFingerMap[base.noteId]??{};
    const subPrimitive=technique(base,e),primitive=primitives.find(k=>Object.hasOwn(gestures[k],subPrimitive));
    const hand=['BOTH','LR','RL','L+R'].includes(e.hand)?'BOTH':['L','R'].includes(e.hand)?e.hand:mid(base)<8?'L':'R';
    const fingers=groundLong(base)||base.kind==='hold'||base.kind==='slide'
      ?sortFingers(sides(hand).flatMap(h=>[h+'2',h+'3']))
      :sortFingers(sides(hand).flatMap(h=>{
        const a=e.fingers?.filter(f=>f[0]===h);
        return a?.length?a:[h+'3'];
      }));
    const n={...base,hand,primitive,subPrimitive,fingers,row:'auto',contactX:null,crossIntent:'auto',
      gestureGroupId:e.gestureId==null?null:String(e.gestureId),airAction:airborne(base)?airDefaults(base):null,
      verified:false,source:'solver_prefill',ambiguous:false,comment:''};
    n.slideRelays=relays(n,timeline);
    return n;
  });
  const airLinks=airHandLinks(notes);
  if(tapAirSameHand)normalizeAirHands(notes,airLinks);
  for(const n of notes){
    const e=timeline.noteFingerMap[n.noteId]??{};
    const {eventIndex,noteId,kind,isEx,tick,ms,endTick,endMs,l,r,airDir,parentId,measureIndex,...label}=n;
    n.solverBaseline=Object.freeze({...structuredClone(label),control:e.control??null,role:e.role??null,gestureId:e.gestureId??null});
  }
  const diff=input.d??input.diff??3,songId=input.id??input.songId??null;
  const chart={chartKey:input.chartKey??(songId==null?'raw-'+geometrySha256.slice(0,16):songId+'-'+diff),
    songId,diff,diffName:['EXP','MAS','ULT'][diff-2],title:input.title??'自定义谱面',lv:input.lv??'',
    totalCombo:pc.totalCombo,activeNoteCount:notes.length,durationMs,geometrySha256,chartTextSha256,
    sourceKind:input.predictions?'catalog_dcm1':input.sourceKind??'raw'};
  const doc={schemaVersion:VERSION,updatedAt:prefill.generatedAt,chart,prefill,sections:sections(pc,notes),
    notes,wristAnchors:{L:[],R:[]}};
  if(!input.predictions)doc.chartText=input.chartText;
  doc.stats=statistics(doc);
  const activeDoc=useHybrid&&mode==='full'&&input.hybridPrefill?
    applyHybrid(doc,parsed,input.hybridPrefill,{tapAirSameHand}):doc;
  return {pc,activeNotes,timeline,doc:activeDoc,parsed,airLinks};
}

// Resolve sparse rows first. A verified parent can change the hand of a
// masked AIR without turning that AIR into a verified training example.
export function loadLabelDocument(data,document,{tapAirSameHand=true}={}){
  const doc=typeof document==='string'?importJSONL(document,data.doc):document;
  validateLabelDocument(doc,data.parsed);
  if(doc.chart.chartKey!==data.doc.chart.chartKey||doc.chart.durationMs!==data.doc.chart.durationMs)throw Error('工程与谱面不匹配');
  data.doc=doc;
  return tapAirSameHand?alignPrefilledAirHands(doc.notes,data.airLinks):0;
}
