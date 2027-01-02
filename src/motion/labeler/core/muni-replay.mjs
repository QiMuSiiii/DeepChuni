import {createSensorStream} from './arcade-sensors.mjs';
import {tiers} from './judgment.mjs';
import {HZ,dt} from '../../air-physics/air-sensor-refined.mjs';

// The SDK clock is always 60 frames per second, including half-frame inputs.
const frameMs=1000/60;
function lanes16(mask){
  let lanes=0;
  for(let i=0;i<16;i++)if((mask>>>(2*i))&3)lanes|=1<<i;
  return lanes;
}
function result(v){
  const {jhv,jcr,jus,atk,mis}=v.counts;
  return {score:v.score,combo:v.combo,maxCombo:v.maxCombo,counts:[jhv+jcr,jus,atk,mis],
    heaven:jhv,gauge:Math.min(12000,Math.round(12000*v.gauge)),
    progress:v.judgedCount/(v.totalCount||1)};
}
function family(kind){
  if(kind.startsWith('air')||kind==='crush')return 'air';
  return kind==='extap'?'tap':kind;
}
function geometry(category){
  if(category==='MINE')return 'mine';
  if(category.startsWith('SLIDE'))return 'slide';
  if(category.startsWith('HOLD'))return 'hold';
  if(category==='FLICK')return 'flick';
  if(category.startsWith('AIR'))return 'air';
  return 'tap';
}

// Muni can attach AIR to the ground record while the editor gives it a new
// noteId. Use nominal time and lane geometry and consume each editor row once.
// This lookup never supplies a hand, a timing offset or a score to the SDK.
function indexTicks(s,ticks){
  const buckets=new Map(),used=new Set(),parents=new Map(),links=new Map();
  for(const j of s.pc?.judgments??s.judgment?.events??[]){
    const k=Math.round(j.ms/dt);
    if(!buckets.has(k))buckets.set(k,[]);
    buckets.get(k).push(j);
  }
  for(const t of ticks){
    if(!t.countsInTotal)continue;
    const k=Math.round(t.msec/dt),type=geometry(t.category);
    const role=t.category==='AIR'?'wave':t.category.endsWith('_TICK')||t.category==='AIR_ACTION'?'tick':'head';
    const key=type+'/'+t.noteId;
    let best,nearest=Infinity;
    for(let i=k-1;i<=k+1;i++)for(const j of buckets.get(i)??[]){
      const diff=Math.abs(t.msec-j.ms);
      if(used.has(j)||diff>dt/2||family(j.kind)!==type)continue;
      const distance=Math.abs(j.l-t.lane)+Math.abs(j.r+1-t.lane-t.width);
      const cost=diff+distance+(j.role===role?0:4)+(j.tick===t.resTick?0:1);
      if(cost<nearest){nearest=cost;best=j}
    }
    if(best){used.add(best);parents.set(key,best.noteId)}
    links.set(t.id,{id:best?.id??t.id,noteId:best?.noteId??parents.get(key)??null,
      sdkNoteId:t.noteId,tick:t.resTick,ms:best?.ms??t.msec,kind:best?.kind??type,role:best?.role??role,
      l:best?.l??t.lane,r:best?.r??t.lane+t.width-1,isEx:!!t.isEx,sensor:type==='air'?'ir':'slider'});
  }
  return links;
}

export function buildMuniReplay(player,s){
  const chart=player.getBaseChart(),active=player.getSimulationEngine();
  if(!chart?.judgeTicks||!active||!s.synth||!Number.isFinite(chart.finalMsec))
    throw Error('请先载入谱面和手元');
  const playOptions={...player.getPlayOptions(),inputRateHz:HZ,trackSkip:'OFF'};
  // Isolate the measurement. Never step or reset the user's live player.
  const sim=new active.constructor(chart,{mode:'play',recordReplay:true,playOptions});
  const ticks=sim.getChart().judgeTicks,links=indexTicks(s,ticks);
  const sensors=createSensorStream(s.synth),history=[],events=[];
  const empty=result(sim.getSnapshot());
  const input={frame:0,touch:{groundMask:0,lanesMask:0,pressMask:0},air:{irMask:0}};
  const end=Math.ceil(chart.finalMsec/dt)+Math.ceil(.75*HZ);
  for(let k=0;k<=end;k++){
    const sample=k<=sensors.maxFrame?sensors.frame(k):null;
    input.frame=k*60/HZ;
    input.touch.groundMask=sample?.padMask??0;
    input.touch.lanesMask=lanes16(input.touch.groundMask);
    input.touch.pressMask=lanes16(sample?.pressedMask??0);
    input.air.irMask=(sample?.irMask??0)&63;
    const {snapshot,judgeEvents}=sim.step(input.frame,input);
    // Both arrays and the snapshot are reused on the next SDK sample.
    if(judgeEvents.length)history.push({ms:k*dt,value:result(snapshot)});
    for(const j of judgeEvents){
      const row=links.get(j.tickId);
      if(!row)continue;
      // GUILTY, ATTACK, JUSTICE, CRITICAL, HEAVEN. The editor combines
      // HEAVEN and CRITICAL in the first counter, but keeps the flag.
      const tier=Math.max(0,3-j.grade);
      events.push({...row,resolvedMs:k*dt,tier,heaven:j.grade===4,judgment:tiers[tier],q:Math.round(j.frame*HZ/60),
        offsetMs:j.deltaFrame*frameMs,hand:null,
        reason:row.kind==='mine'?(tier===3?'damage':'avoided'):tier===3?'miss':undefined});
    }
  }
  const snapshot=sim.getSnapshot(),final=result(snapshot);
  if(snapshot.judgedCount!==snapshot.totalCount||events.length!==snapshot.judgedCount)
    throw Error('MuniPlay 判定未完成，请重新载入谱面');
  events.sort((a,b)=>a.ms-b.ms||a.id-b.id);
  // A late AIR or release can resolve after the last chart timestamp.
  // Only extend the transport. Keep the chart, annotations and ticks intact.
  const endMs=Math.ceil((history.at(-1)?.ms??0)+frameMs);
  return {replay:sim.exportReplay(),judgment:replayReader({events,history,empty,final,endMs})};
}

export function replayReader({events,history,empty,final,endMs}){
  function at(ms){
    let l=0,r=history.length;
    while(l<r){
      const m=(l+r)>>>1;
      if(history[m].ms<=ms+1e-6)l=m+1;else r=m;
    }
    return history[l-1]?.value??empty;
  }
  return {events,history,empty,at,final,endMs};
}
