import {parseChart,prefill} from '../core/prefill.mjs';
import {contactReader} from '../../runtime/v2/contacts.mjs';
import {createPoseSynth,poseReader} from '../core/pose-synth.mjs';
import {summarize,createJudgment} from '../core/judgment.mjs';
import {diagnose} from '../core/diagnostics.mjs';
import {buildMuniReplay,replayReader} from '../core/muni-replay.mjs';

// Serialized RPC. Do not let a delayed diagnostic run on the next edit or
// hold multiple copies of a large chart after switching songs.
function channel(url){
  const worker=new Worker(url,{type:'module',name:'DeepChuni · 手元'});
  let sequence=0,dead=false;
  const waiting=new Map();
  function close(){
    dead=true;worker.terminate();
    for(const v of waiting.values())v.reject(Error('手元后台已关闭'));
    waiting.clear();
  }
  worker.onerror=worker.onmessageerror=close;
  worker.onmessage=({data:{id,value,error}})=>{
    const job=waiting.get(id);
    if(!job)return;
    waiting.delete(id);
    if(error)job.reject(Error(error));else job.resolve(value);
  };
  function run(task,payload){
    return new Promise((resolve,reject)=>{
      if(dead)throw Error('后台不可用');
      const id=++sequence;
      worker.postMessage({id,task,payload});
      waiting.set(id,{resolve,reject});
    });
  }
  return {run,close};
}

let warm;
export function warmMotion(url){
  try{warm??=channel(url)}catch{/* Unavailable on some embedded browsers. */}
}
export async function prepareMotion(url,source,mode,options){
  let port,ctx,base,doc,synth,preview,solver;
  try{
    port=warm??channel(url);warm=null;
    const [initial,parsed]=await Promise.all([port.run('prepare',{source,mode,options}),parseChart(source.chartText)]);
    if(initial.doc.chart.geometrySha256!==parsed.geometrySha256)throw Error('谱面版本不一致');
    ctx={parsed,pc:parsed.pc,activeNotes:parsed.activeNotes,doc:initial.doc,
      timeline:contactReader(initial.tracks),airLinks:initial.airLinks};
  }catch{
    port?.close();port=null;
    ctx=await prefill(source,mode,options);
    solver=ctx.timeline;
  }
  // Browsers without module workers can still use the same solver and SDK.
  async function local(){
    if(!solver)solver=(await prefill(source,mode,options)).timeline;
    return createPoseSynth(ctx.pc,ctx.activeNotes,solver,doc,preview);
  }
  const stop=()=>{port?.close();port=null};
  return Object.assign(ctx,{motion:{
    stop,
    async pose(document,view){
      doc=document;preview=view;
      if(port)try{
        return synth=poseReader(ctx.timeline,doc,await port.run('pose',{document,mode:view}));
      }catch{stop()}
      return synth=await local();
    },
    async judge(player,engine){
      if(!player){
        if(port)try{return summarize(await port.run('builtin'))}catch{stop()}
        return createJudgment(ctx.pc,synth,doc);
      }
      if(port&&engine)try{
        const next=player.getBaseChart();
        const packet=await port.run('replay',{base:next===base?null:next,options:player.getPlayOptions(),engine});
        base=next;
        return {replay:packet.replay,judgment:replayReader(packet)};
      }catch{base=null}
      return buildMuniReplay(player,{pc:ctx.pc,synth});
    },
    async inspect(){
      if(port)try{return await port.run('diagnose')}catch{stop()}
      if(!solver)synth=await local();
      return diagnose(ctx.pc,ctx.activeNotes,doc,synth);
    }
  }});
}
