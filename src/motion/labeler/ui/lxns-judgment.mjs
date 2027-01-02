// LXNS effectSweep emits parallel instance columns and an effect timeline.
// One record can own both ground and AIR judgments. Match using the engine's
// result kind, 120 Hz step and world X, never by record or array index alone.
const TEXT=2,KEEP=3;
function family(kind){
  if(kind<=1)return 'head';
  if(kind<=3)return 'hold';
  if(kind===4)return 'slide';
  if(kind===7||kind===8)return 'air';
  if(kind===9)return 'airslide-wave';
  if(kind>=11&&kind<=13)return 'airslide';
  if(kind===14||kind===15)return 'flick';
  if(kind===17)return 'mine';
  if(kind===18)return 'crush';
}
const category=j=>j.role==='head'&&j.kind!=='flick'?'head':
  j.kind==='airslide'&&j.role==='wave'?'airslide-wave':j.kind;

export function bindEffects(chart,events){
  const a=chart.effects.instances,records=chart.timeline.column('effect','note');
  const buckets=new Map(),used=new Set(),links=new Int32Array(a.created.length).fill(-1);
  events.forEach((j,i)=>{
    const k=Math.round(j.ms*.12);
    if(!buckets.has(k))buckets.set(k,[]);
    buckets.get(k).push(i);
  });
  function closest(k,x,type,unique){
    let best=-1,cost=Infinity;
    for(let f=k-3;f<=k+3;f++)for(const i of buckets.get(f)??[]){
      const j=events[i];
      if(unique&&used.has(i)||category(j)!==type)continue;
      const distance=Math.abs((j.l+j.r+1)*2-32-x)+Math.abs(j.ms*.12-k)*4;
      if(distance<cost){cost=distance;best=i}
    }
    return best;
  }
  let last=-1;
  for(let i=0;i<a.created.length;i++){
    const group=a.group[i],k=a.created[i],type=family(a.kind[i]);
    if(group===KEEP)continue;
    if(group===TEXT){
      links[i]=closest(k,a.posX[i],type,true);
      if(links[i]>=0)used.add(links[i]);
      last=i;
    }else if(last>=0&&a.created[last]===k&&records[i]===records[last]&&
        (a.kind[i]===a.kind[last]||group>=6||group>=4&&family(a.kind[last])==='airslide')){
      links[i]=links[last];
    }else links[i]=closest(k,a.posX[i],group===4||group===5?'airhold':type,false);
  }
  return {links,missing:events.map((_,i)=>i).filter(i=>!used.has(i))};
}

export function judgedEffects(source,links,events){
  const a=source.instances,displayState=a.displayState.slice(),end=a.end.slice();
  for(let i=0;i<links.length;i++){
    if(a.group[i]===KEEP)continue;
    const j=events[links[i]];
    // An unknown autoplay instance must never claim a successful hit.
    if(!j||(j.tier===3&&a.group[i]!==TEXT))end[i]=a.created[i];
    else if(a.group[i]===TEXT){
      // Native result atlas: JC, J (plain/fast/late), A (plain/fast/late), M.
      const timing=!j.offsetMs?0:j.offsetMs<0?1:2;
      displayState[i]=[0,1+timing,4+timing,7][j.tier];
    }
  }
  // A fresh sequence invalidates the native scheduler even on a paused edit.
  return {...source,sequence:{},instances:{...a,displayState,end}};
}

// Per-cabinet facade. The WebGL scene, camera, asset packs, effect scheduler,
// HUD renderer and deck all remain owned by the original preview.
export function judgmentEngine(engine,state){
  const read=(step,out)=>{
    const v=state.judgment.at(state.now??step*1000/120);
    return Object.assign(out,{score:v.score,combo:v.maxCombo,gauge:v.gauge,counts:[...v.counts]});
  };
  return {...engine,
    createHudValueReader:()=>read,
    createHudHost(input){
      const hud=engine.createHudHost(input);
      hud.readValuesFrom(read);
      return hud;
    },
    async createNoteHost(input){
      const chart=await input.first;
      const {links,missing}=bindEffects(chart,state.judgment.events);
      let previous,effects;
      return engine.createNoteHost({...input,liveEffects(){
        if(previous!==state.judgment){
          previous=state.judgment;
          effects=judgedEffects(chart.effects,links,previous.events);
          state.extraResults=missing.map(i=>previous.events[i]);
        }
        return effects;
      }});
    }
  };
}
