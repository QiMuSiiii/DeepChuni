import {IR,dt} from '../../air-physics/air-sensor-refined.mjs';
import {deckHeightCm} from '../core/pose-synth.mjs';
import {clamp} from '../core/interp.mjs';
import {sides} from '../core/schema.mjs';
import {surface,colors,line,dot} from './chart-canvas.mjs';

export function wristCanvas(el,s,api){
  const side=document.querySelector('#side'),windowSize=document.querySelector('#window');
  let points=[],axes,drag,cache=new Map(),last;
  function draw(){
    if(!s.synth)return;
    const {L,R}=s.doc.wristAnchors;
    const count=document.querySelector('#anchorCount'),label='锚点 L'+L.length+'/R'+R.length;
    if(count.textContent!==label)count.textContent=label;
    const {c,w,h}=surface(el),span=+windowSize.value,start=s.now-span/2,end=start+span;
    if(!h)return;
    const X=t=>40+(t-start)/span*(w-50),T=x=>clamp(start+span*(x-40)/(w-50),0,s.doc.chart.durationMs);
    const half=(h-56)/2,Y=(a,z)=>z?2*half+6-clamp(a,0,40)*half/40:half+2-a*half/16;
    axes={start,end,T,half,value(y,z){
      if(!z)return clamp((half+2-y)*16/half,0,16);
      const cm=clamp((2*half+6-y)*40/half,0,40);
      return cm<=1.5?deckHeightCm:cm;
    }};
    if(last!==s.synth||cache.size>1800||drag){cache.clear();last=s.synth}
    for(const issue of s.issues){
      if(issue.severity==='info'||issue.endMs<start||issue.ms>end)continue;
      c.fillStyle=issue.severity==='error'?'#ff546629':'#ffc76c18';
      c.fillRect(X(issue.ms),0,Math.max(3,X(issue.endMs)-X(issue.ms)),h-14);
    }
    for(let i=-4;i<=4;i++){
      const x=X(s.now+span*i/8);line(c,x,0,x,h-14,'#223454');
      c.fillStyle='#879fbc';c.textAlign='center';c.fillText(i===0?'NOW':(i>0?'+':'')+span*i/8000+'s',clamp(x,23,w-23),h-7);
    }
    c.textAlign='left';
    for(const [a,z] of [[16,0],[8,0],[0,0],[40,1],[20,1],[0,1]]){
      const y=Y(a,z);line(c,38,y,w-8,y,'#304561');c.fillStyle='#98aac5';
      if(a||z)c.fillText(a+(z?'cm':'格'),3,clamp(y,9,h-10));
    }
    for(const b of IR.beams)line(c,40,Y(b.z,true),w-8,Y(b.z,true),'#a587584f');
    points=[];
    const k0=Math.max(0,Math.floor(start/dt)),k1=Math.min(s.synth.count-1,Math.ceil(end/dt));
    for(const [j,hand] of ['L','R'].entries()){
      const color=colors[hand],base=s.timeline.tracks[hand];
      for(const z of [false,true])for(const reference of [true,false]){
        c.beginPath();
        const last=reference?Math.min(k1,base.x.length-1):k1;
        for(let k=k0;k<=last;k++){
          const t=k*dt,p=reference?null:s.synth.sample(hand,t,k);
          const val=reference?(z?(base.z[k]+.3)*IR.zScale:base.x[k]):z?p.zCm:p.x;
          c.lineTo(X(t),Y(val,z));
        }
        c.setLineDash(reference?[4,4]:[]);c.strokeStyle=color+(reference?'88':'');c.lineWidth=reference?1.3:2;c.stroke();
      }
      const y=h-39+j*14;
      c.fillStyle=color;c.fillText(hand+' IR',4,y+3);
      for(let k=k0;k<=k1;k++){
        if(!cache.has(k)){
          const t=k*dt;
          // Low poses cannot intersect the lowest beam even with a fully folded finger.
          if(s.synth.sample('L',t,k).zCm<5&&s.synth.sample('R',t,k).zCm<5)cache.set(k,[0,0]);
          else{
            const p=s.synth.evalPoseAt(t);
            cache.set(k,[p.L.irMask,p.R.irMask]);
          }
        }
        const mask=cache.get(k)[j];
        for(let i=0;i<6;i++)if(mask&(1<<i))c.fillRect(X(k*dt),y+5-i,(w-50)*dt/span+1,1);
      }
      for(const a of s.doc.wristAnchors[hand]){
        if(a.ms<start||a.ms>end)continue;
        for(const z of [false,true]){
          const x=X(a.ms),y=Y(z?a.zCm:a.x,z);
          dot(c,x,y,s.anchor===a.id?7:5,'#fff');dot(c,x,y,4,color);dot(c,x,y,2,'#10233a');
          points.push({x,y,z,a,hand});
        }
      }
    }
    line(c,X(s.now),0,X(s.now),h-14,'#e6f7ffaf',1.5);
  }
  function insert(t,z,value){
    const ms=clamp(t,0,s.doc.chart.durationMs);
    for(const h of sides(side.value)){
      const list=s.doc.wristAnchors[h],w=s.synth.sample(h,ms);
      let a=list.find(p=>Math.abs(p.ms-ms)<.01);
      if(!a){
        a={id:'wa_'+h+'_'+crypto.randomUUID(),ms:Math.min(ms,s.doc.chart.durationMs),x:clamp(w.x,0,16),
          zCm:clamp(w.zCm,0,40),deckV:clamp(w.deckV,0,1),interp:'pchip',groupId:null,verified:true,comment:''};
        list.push(a);
      }
      if(value!==undefined)a[z?'zCm':'x']=value;
      s.anchor=a.id;list.sort((a,b)=>a.ms-b.ms);
    }
  }
  const add=()=>api.editAnchors(()=>insert(s.now));
  function remove(id=s.anchor){
    if(!id)return;
    api.editAnchors(()=>{
      for(const h of ['L','R'])s.doc.wristAnchors[h]=s.doc.wristAnchors[h].filter(a=>a.id!==id);
      s.anchor=null;
    });
  }
  const find=e=>points.findLast(p=>Math.hypot(p.x-e.offsetX,p.y-e.offsetY)<9);
  el.ondblclick=e=>{
    if(!axes||find(e))return;
    const z=e.offsetY>axes.half+4;
    api.editAnchors(()=>insert(axes.T(e.offsetX),z,axes.value(e.offsetY,z)));
  };
  el.onpointerdown=e=>{
    if(e.button||!axes)return;
    const p=find(e);if(!p)return;
    api.pause();el.setPointerCapture(e.pointerId);s.anchor=p.a.id;
    drag={...p,before:api.snapshot([]),original:{...p.a}};api.inspect();draw();
  };
  el.onpointermove=e=>{
    el.style.cursor=drag?'grabbing':find(e)?'grab':'crosshair';
    if(!drag)return;
    const {z,a,hand,original}=drag,key=z?'zCm':'x';
    const ms=e.shiftKey?original.ms:axes.T(e.offsetX);
    if(!s.doc.wristAnchors[hand].some(b=>a!==b&&Math.abs(b.ms-ms)<.01))a.ms=ms;
    a[key]=e.altKey?original[key]:axes.value(e.offsetY,z);a.verified=true;
    s.synth.updateAnchors();api.draw();
  };
  el.onpointerup=el.onpointercancel=()=>{
    if(!drag)return;
    const {before,hand}=drag;drag=null;
    s.doc.wristAnchors[hand].sort((a,b)=>a.ms-b.ms);api.commit(before);
  };
  el.oncontextmenu=e=>{e.preventDefault();const p=find(e);if(p)remove(p.a.id)};
  windowSize.onchange=draw;
  document.querySelector('#anchor').onclick=add;
  document.querySelector('#sample').onclick=()=>api.editAnchors(()=>{
    for(let t=Math.max(0,axes.start);t<=Math.min(axes.end,s.doc.chart.durationMs);t+=100)insert(t);
    s.anchor=null;
  });
  document.querySelector('#clear').onclick=()=>api.editAnchors(()=>{
    for(const h of sides(side.value))s.doc.wristAnchors[h]=s.doc.wristAnchors[h].filter(a=>a.ms<axes.start||a.ms>axes.end);
    s.anchor=null;
  });
  return {draw,add,remove};
}
