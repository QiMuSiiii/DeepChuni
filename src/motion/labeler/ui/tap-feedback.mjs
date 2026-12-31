import {HZ} from '../../air-physics/air-sensor-refined.mjs';

// Short, original noise transients. No sample files, media element, worker or
// network request. Duration and the attack envelope stay fixed at slow speeds.
const shapes={
  guide:[.017,.0004,.95,.28],tap:[.036,.0009,.63,.68],extap:[.049,.0007,.84,.72],
  flick:[.070,.006,.80,.38],air:[.090,.009,.36,.42],attack:[.043,.001,.28,.76],miss:[.065,.002,.14,.92]
};
const priority={miss:6,attack:5,flick:4,air:3,extap:2,tap:1};
function transient(ctx,type){
  const [length,attack,color,level]=shapes[type],rate=ctx.sampleRate;
  const buffer=ctx.createBuffer(1,Math.ceil(length*rate),rate),samples=buffer.getChannelData(0);
  let seed=94871,low=0,base=0;
  const alpha=1-(1-color)**(48000/rate);
  for(let i=0;i<samples.length-1;i++){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    low+=alpha*(seed/2147483648-1-low);
    base+=alpha*.33*(low-base);
    const t=i/rate;
    const envelope=t<attack?t/attack:((samples.length-1-i)/(samples.length-1-attack*rate))**3;
    samples[i]=(low-base)*level*envelope;
  }
  return buffer;
}

function cues(events){
  const ticks=new Map(),hits=new Map();
  for(const e of events){
    if(!Number.isFinite(e.ms)||e.role==='tick'&&e.variant!=='action')continue;
    const mine=e.kind==='mine'||e.kind==='damage';
    if(mine&&e.tier!==3)continue;
    const target=e.ms/1000;
    // The guide is on the chart grid, while a judged strike follows the
    // actual contact frame. A stacked head only sounds once per layer.
    if(!mine)ticks.set(target,{time:target,type:'guide'});
    const time=Number.isFinite(e.q)?e.q/HZ:target;
    const type=e.tier===3?'miss':e.tier===2?'attack':e.kind==='flick'?'flick':
      e.sensor==='ir'||e.kind?.startsWith('air')?'air':e.isEx||e.kind==='extap'?'extap':'tap';
    const frame=Math.round(time*HZ);
    if(!hits.has(frame)||priority[type]>priority[hits.get(frame).type])hits.set(frame,{time,type});
  }
  return [...ticks.values(),...hits.values()].sort((a,b)=>a.time-b.time);
}
function lowerBound(list,time){
  let lo=0,hi=list.length;
  while(lo<hi){
    const mid=(lo+hi)>>>1;
    if(list[mid].time<time)lo=mid+1;else hi=mid;
  }
  return lo;
}

// Call update synchronously on the play gesture, then after each clock tick.
// Pass seek:true on explicit seeks and loop wraps, even if the jump is small.
export function createTapFeedback(s){
  const buffers=new Map(),sources=new Set();
  let ctx,bus,events,doc,list=[],cursor=0,last=null,unlocking=false,disposed=false;
  function cancel(){
    for(const source of sources){
      source.onended=null;
      try{source.stop()}catch{/* Already stopped. */}
      source.disconnect();
    }
    sources.clear();last=null;
  }
  function bind(next){
    if(ctx===next)return;
    cancel();bus?.disconnect();buffers.clear();
    ctx=next;bus=null;unlocking=false;
  }
  function fire(type,when){
    if(!buffers.has(type))buffers.set(type,transient(ctx,type));
    const source=ctx.createBufferSource();
    source.buffer=buffers.get(type);
    source.connect(bus);
    source.onended=()=>{sources.delete(source);source.disconnect()};
    sources.add(source);
    source.start(when);
  }
  function update(anchor={}){
    if(disposed)return;
    if(!anchor){cancel();unlocking=false;return}
    const view=s.view??{},rows=s.judgment?.events;
    const mode=anchor.sound??view.sound??'all',rate=anchor.rate??1;
    const volume=Math.min(1,Math.max(0,anchor.volume??view.volume??.8));
    // An empty HTMLAudioElement reports currentTime=0 even in silent practice.
    const emptyMedia=anchor.audioTime===0&&s.audio?.sourceUrl?.()===null&&Number.isFinite(s.now);
    const time=emptyMedia?s.now/1000:anchor.seconds??s.now/1000;
    if(!(anchor.playing??s.playing)||view.muted||anchor.muted||!volume||
       !['all','judgments','guides'].includes(mode)||
       !(rate>0)||!Number.isFinite(rate)||!Number.isFinite(time)){
      cancel();unlocking=false;return;
    }
    try{
      bind(s.audio?.context?.()??s.audioContext);
      if(!ctx||ctx.state==='closed'){cancel();return}
      if(ctx.state==='suspended'||ctx.state==='interrupted'){
        cancel();
        if(!unlocking||anchor.seek){
          unlocking=true;
          // Never schedule from a promise. It could resolve after a chart switch.
          ctx.resume()?.catch(()=>{});
        }
        if(ctx.state!=='running')return;
      }
      unlocking=false;
      if(!rows?.length){cancel();return}
      if(!bus){
        bus=ctx.createGain();
        bus.connect(ctx.destination);
      }
      bus.gain.value=volume;
      if(events!==rows||doc!==s.doc){
        cancel();doc=s.doc;events=rows;list=cues(rows);
      }
      const now=ctx.currentTime;
      const latency=Math.min(.25,Math.max(0,anchor.outputLatency??((ctx.outputLatency||0)+(ctx.baseLatency||0))));
      const moved=last&&time-last.time;
      if(last&&(anchor.seek||mode!==last.mode||rate!==last.rate||last.offset!==anchor.offsetMs||
         moved<-.003||Math.abs(moved-(now-last.now)*rate)>.05*rate))cancel();
      if(!last)cursor=lowerBound(list,time-1e-6);
      last={time,now,rate,mode,offset:anchor.offsetMs};
      // Limit queued work to 90 ms and never dump skipped notes after a stall.
      const until=time+rate*(.09+latency);
      while(cursor<list.length&&list[cursor].time<=until){
        const cue=list[cursor++];
        if(cue.time<time-.025*rate)continue;
        if(mode!=='all'&&((mode==='guides')!==(cue.type==='guide')))continue;
        fire(cue.type,now+Math.max(0,(cue.time-time)/rate-latency));
      }
    }catch{
      // The visual editor must still work if the device revokes Web Audio.
      cancel();
    }
  }
  function dispose(){
    disposed=true;
    bind(null);
    events=doc=null;list=[];
  }
  return {update,dispose};
}
