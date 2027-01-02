// A wide half-deck SLIDE and an opposite TAP can travel as a pair.
// The same forearm keeps the SLIDE while the other hand arcs over it.
// Each decision uses just one visible leg. The prior leg is never revised.
import {ease} from '../../air-physics/air-sensor-refined.mjs';
const frame=t=>Math.floor(t*.12+1e-6);
const half=n=>n&&n.r-n.l===7&&(n.l===0||n.l===8);
const occupied=(a,t)=>a.t<=t&&Math.max(a.t+158,a.sustain?a.n.endMs+40:0)>=t;
const side=n=>n.l===0?'L':'R';
const opposite=h=>h==='L'?'R':'L';
const position=n=>n.l===0?5.04:10.96;
function touch(tr,k,j,x,isRail){
  const c={j,x,l:x-.69,r:x+.69,kind:j.n.kind,on:k===j.k,bar:isRail,flick:false,
    duet:isRail,role:j.role,crossBand:true};
  tr.ground[k]=1;tr.slots[k]=[c];
  if(c.on){
    j.h=j.entry.hand=tr.h;
    if(!isRail){j.beat='beat';j.palmAt=x}
  }
}
function command(tr,k,x,z){
  tr.ribbon??=new Array(tr.n);
  tr.ribbon[k]={x:x+tr.s*.68,z};
  tr.center[k]=0;tr.slots[k]=[];tr.ground[k]=0;
}
export function crossRibbons(tracks,jobs,airs,info){
  info.guidedRails=info.guidedLegs=info.guidedCrosses=0;
  const candidates=jobs.filter(j=>j.n.kind==='slide'&&half(j.n)&&j.n.nodes?.length&&
     j.read>=278&&!j.fork&&!j.rail&&!j.stroke&&!j.sweep);
  if(!candidates.length)return;
  const beats=new Map();
  for(const j of jobs){
    if(!beats.has(j.k))beats.set(j.k,[]);
    beats.get(j.k).push(j);
  }
  function partner(node,rail){
    if(!half(node))return;
    const group=beats.get(frame(node.ms));
    if(!group)return;
    const others=group.filter(j=>j!==rail);
    if(others.length!==1)return;
    const t=others[0];
    if(t.n.kind==='tap'&&half(t.n)&&side(t.n)!==side(node)&&Math.abs(t.t-node.ms)<3)return t;
  }
  for(const j of candidates){
    const {n}=j;
    const lead=tracks[side(n)],high=tracks[opposite(lead.h)];
    const nodes=n.nodes;
    if(!partner(n,j)||!half(nodes[0])||Math.abs(nodes[0].ms-j.t)>3)continue;
    if([lead,high].some(t=>t.slots[j.k].some(c=>c.j.t<j.t-9)))continue;
    let legs=0;
    for(let v=1;v<nodes.length;v++){
      const a=nodes[v-1],b=nodes[v];
      const limit=a.ms+Math.min(484,j.read-18);
      if(b.ms>limit||b.ms-a.ms<256||!half(b))break;
      const first=frame(a.ms),last=frame(b.ms);
      const start=partner(a,j),end=partner(b,j);
      if(!start||!end)break;
      if(airs.some(e=>e.t<=b.ms+1&&(e.t>=a.ms||occupied(e,a.ms))))break;
      let free=true;
      // Commit only a complete visible leg. A blocked final cell must not
      // strand the lower arm at an arbitrary point in its crossing.
      for(let i=first;i<last;i++){
        if(i>first&&beats.has(i)||[lead,high].some(t=>t.slots[i].some(c=>
          c.hazard||c.j!==j&&c.j!==start))){free=false;break}
      }
      if(!free)break;
      const x=position(a),goal=position(b);
      const moved=x!==goal;
      for(let k=first;k<last;k++){
        const d=k-first,r=last-k;
        const u=ease(d/(last-first)),q=ease((d-3)/(last-first-4));
        const glide=x+(goal-x)*u;
        const beat=16-x-(goal-x)*q;
        const lift=(moved?1.87:.36)*Math.min(ease((d-2)/9),ease(r/10));
        command(lead,k,glide,0);command(high,k,beat,lift);
        if(k<=j.stop)touch(lead,k,j,glide,true);
        if(k<=start.k+2)touch(high,k,start,beat,false);
      }
      legs++;
      if(moved)info.guidedCrosses++;
      if(n.endMs<=b.ms+1&&last+2<lead.n){
        const p=16-goal;
        for(let k=last;k<=last+2;k++){
          if([lead,high].some(t=>t.slots[k].some(c=>c.hazard||c.j!==end)))break;
          command(lead,k,goal,.07*(k-last+1));command(high,k,p,0);
          touch(high,k,end,p,false);
        }
      }
    }
    if(legs){info.guidedRails++;info.guidedLegs+=legs}
  }
}
export function placeRibbons(tracks,vertical=false){
  for(const tr of [tracks.L,tracks.R])if(tr.ribbon){
    for(let k=0;k<tr.n;k++)if(tr.ribbon[k]){
      const target=tr.ribbon[k];
      if(vertical)tr.z[k]=target.z;
      else tr.x[k]=target.x;
    }
  }
}
