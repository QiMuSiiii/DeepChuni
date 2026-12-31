// One in-memory session per open chart. No storage, messages or requests
// outside this editor. The page owns the labels and all persisted revisions.
import {prefill} from './core/prefill.mjs';
import {createPoseSynth} from './core/pose-synth.mjs';
import {diagnose} from './core/diagnostics.mjs';
import {createJudgment} from './core/judgment.mjs';
import {buildMuniReplay} from './core/muni-replay.mjs';

let data,doc,synth,chart,Simulation;
const commands={
  async prepare({source,mode,options}){
    data=await prefill(source,mode,options);
    // Send interpolation inputs only. Avoid cloning the planner's graph
    // of jobs, measures, constraints and every intermediate sweep.
    const tracks={};
    for(const h of ['L','R']){
      const {s,x,z,rock,bones,fingers,guide,ribbon,pads,dir}=data.timeline.tracks[h];
      tracks[h]={h,s,x,z,rock,bones,dir,guide:guide?.map(Boolean),ribbon:ribbon?.map(Boolean),
        fingers:fingers.map(({pressure})=>({pressure})),
        pads:pads.map(row=>row.map(p=>p&&({control:p.control,unit:p.unit,
          j:{role:p.j.role,n:p.j.n,sweep:!!p.j.sweep,rail:!!p.j.rail}})))};
    }
    return {tracks,doc:data.doc,airLinks:data.airLinks};
  },
  pose({document,mode}){
    doc=document;
    synth=createPoseSynth(data.pc,data.activeNotes,data.timeline,doc,mode);
    const {ignoreProvenance,count,mask,masks,tracks,bridges,solverLast}=synth;
    return {mode,ignoreProvenance,count,mask,masks,tracks,bridges,solverLast};
  },
  async replay({base,options,engine}){
    if(base){
      // The two reviewed SDKs ship the exact same simulator module.
      if(!/^\/chart-kit\/d5fabac-20261231-dev-0eb2eb46\/sdk\/(?:preview-01e1c70ec2c2c673\/)?chunks\/engine-hLlUEXjW\.js$/.test(engine))throw Error('未知的回放引擎');
      Simulation=(await import(engine)).S;
      chart=base;
    }
    const player={getBaseChart:()=>chart,getSimulationEngine:()=>({constructor:Simulation}),getPlayOptions:()=>options};
    const {replay,judgment}=buildMuniReplay(player,{pc:data.pc,synth});
    const {events,history,empty,final,endMs}=judgment;
    return {replay,events,history,empty,final,endMs};
  },
  builtin(){return createJudgment(data.pc,synth,doc).events},
  diagnose(){return diagnose(data.pc,data.activeNotes,doc,synth)}
};
self.onmessage=async({data:{id,task,payload}})=>{
  try{self.postMessage({id,value:await commands[task](payload)})}
  catch(e){self.postMessage({id,error:e.message||'手元处理失败'})}
};
