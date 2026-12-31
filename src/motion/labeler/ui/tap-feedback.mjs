import {HZ} from '../../air-physics/air-sensor-refined.mjs';

// Short, original noise transients. No sample files, media element, worker or
// network request. Duration and the attack envelope stay fixed at slow speeds.
// Seconds, attack, noise bandwidth, grit, impact weight, rebound delay.
const shapes={
  guide:[.017,.0004,.95,.25,.12,0],tap:[.046,.0008,.63,.53,.75,.006],
  extap:[.059,.0005,.92,.60,.69,.011],hold:[.064,.0014,.42,.49,.83,.008],
  flick:[.082,.009,.92,.41,.51,0],air:[.096,.015,.38,.46,.24,0],
  rub:[.052,.005,.42,.13,.05,0],release:[.061,.003,.62,.18,.19,.009],
  drop:[.054,.002,.18,.19,.23,0],
  attack:[.043,.001,.28,.62,.51,0],miss:[.065,.002,.14,.64,.54,0]
};
const priority={miss:9,attack:8,flick:7,air:6,extap:5,hold:4,tap:3,drop:2,release:1,rub:0};
// Bipolar mechanical impact with zero net displacement, no oscillator.
const impact=u=>u<0||u>16?0:u*(2-u)*Math.exp(-u);
function transient(ctx,type){
  const [length,attack,color,level,weight,rebound]=shapes[type],rate=ctx.sampleRate;
  const buffer=ctx.createBuffer(1,Math.ceil(length*rate),rate),samples=buffer.getChannelData(0);
  const sweep=type==='flick'||type==='air'||type==='rub';
  const width=type==='extap'?.00058:type==='hold'?.0015:.001;
  let seed=94871+samples.length,low=0,base=0;
  const alpha=1-(1-color)**(48000/rate);
  for(let i=0;i<samples.length-1;i++){
    const t=i/rate,progress=t/length;
    const band=sweep?alpha*(.22+.78*(type==='air'?progress:1-progress)):alpha;
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    low+=band*(seed/2147483648-1-low);
    base+=band*.33*(low-base);
    const envelope=t<attack?t/attack:((samples.length-1-i)/(samples.length-1-attack*rate))**(sweep?1.6:3);
    const bounce=rebound?.34*impact((t-rebound)/(width*.6)):0;
    const snap=weight*(impact(t/width)+bounce);
    samples[i]=Math.tanh(snap+(low-base)*level*envelope);
  }
  return buffer;
}

function cues(events){
  const ticks=new Map(),hits=new Map(),tails=new Map(),holds=new Map();
  for(const e of events)if(e.role==='tick'&&Number.isInteger(e.noteId))tails.set(e.noteId,e);
  function hit(time,type){
    const frame=Math.round(time*HZ);
    if(!hits.has(frame)||priority[type]>priority[hits.get(frame).type])hits.set(frame,{time,type});
  }
  for(const e of events){
    if(!Number.isFinite(e.ms))continue;
    const target=e.ms/1000;
    if(e.role==='tick'&&e.variant!=='action'){
      // One quiet contact for a continuing grip, never another head strike.
      // A drop is audible once until the player recovers that same ribbon.
      const held=holds.get(e.noteId);
      if(!held)continue;
      const lost=e.tier===3;
      if(lost&&held.down)hit(target,'drop');
      else if(!lost&&tails.get(e.noteId)===e)hit(target,'release');
      else if(!lost&&target-held.last>=.10){hit(target,'rub');held.last=target}
      held.down=!lost;
      continue;
    }
    const mine=e.kind==='mine'||e.kind==='damage';
    if(mine&&e.tier!==3)continue;
    const long=e.kind==='hold'||e.kind==='slide';
    if(long&&tails.has(e.noteId))holds.set(e.noteId,{down:e.tier!==3,last:target});
    // The guide is on the chart grid, while a judged strike follows the
    // actual contact frame. A stacked head only sounds once per layer.
    if(!mine)ticks.set(target,{time:target,type:'guide'});
    const time=Number.isFinite(e.q)?e.q/HZ:target;
    const type=e.tier===3?'miss':e.tier===2?'attack':e.kind==='flick'?'flick':
      e.sensor==='ir'||e.kind?.startsWith('air')?'air':e.isEx||e.kind==='extap'?'extap':long?'hold':'tap';
    hit(time,type);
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
  let ctx,bus,limiter,events,doc,list=[],cursor=0,last=null,unlocking=false,disposed=false;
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
    cancel();bus?.disconnect();limiter?.disconnect();buffers.clear();
    ctx=next;bus=limiter=null;unlocking=false;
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
        // Memoryless soft knee keeps simultaneous sounds under full scale
        // without compressor lookahead or any delay to the judgment clock.
        if(ctx.createWaveShaper){
          limiter=ctx.createWaveShaper();
          limiter.curve=Float32Array.from({length:1025},(_,i)=>{
            const v=i/512-1,over=Math.max(0,Math.abs(v)-.55);
            return over?Math.sign(v)*(.55+.32*Math.tanh(over/.32)):v;
          });
          limiter.connect(ctx.destination);
        }
        bus.connect(limiter??ctx.destination);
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
