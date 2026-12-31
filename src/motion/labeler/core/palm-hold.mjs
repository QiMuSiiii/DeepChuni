import {spanAt,mid} from '../../runtime/v2/group-planner.mjs';
import {U_ROOT,ABD_CAP} from '../../runtime/v2/digit-ik.mjs';
import {dt} from '../../air-physics/air-sensor-refined.mjs';
import {clamp,mix,cosine} from './interp.mjs';
import {groundLong} from './schema.mjs';
import {placedSlide,slideX} from './slide-position.mjs';

// Claims already include relay overlap and are local to a single hand. Plan
// connected runs once so a future stagger can delay an earlier flattening.
export function palmHolds(claims,active,dir,tips,shapes,postures){
  const frames=new Array(claims.length),clusters=[];
  let last;
  for(let k=0;k<claims.length;k++){
    const held=claims[k].filter(c=>groundLong(c.n));
    if(!held.some(c=>c.n.holdBodyPosture))continue;
    const head=held.find(c=>c.start===k);
    if(!last||last.end!==k-1||(head&&(k-last.catch)*dt>250&&
        !(head.n.gestureGroupId&&head.n.gestureGroupId===last.group))){
      last={start:k,catch:k,group:head?.n.gestureGroupId};
      clusters.push(last);
    }
    last.end=k;
    if(head)last.catch=k;
    const spans=held.map(c=>{
      const p=active[c.n.eventIndex],[l,r]=spanAt(p,k*dt);
      return {c,l,r,center:placedSlide(c.n)?slideX(c.n,l,r,.18*(c.ids.length-1)):
        (l+r)/2+(c.n.contactX==null?0:c.n.contactX-mid(p))};
    });
    const l=Math.min(...spans.map(s=>s.l)),r=Math.max(...spans.map(s=>s.r));
    const wide=r-l>4||held.some(c=>c.n.holdBodyPosture==='wide_palm');
    frames[k]={l,r,wide,spans,center:spans.length===1&&placedSlide(spans[0].c.n)?spans[0].center:(l+r)/2};
  }
  for(const [index,run] of clusters.entries()){
    const {start,end}=run;
    for(let k=start;k<=end;k++){
      const a=frames[k],prev=frames[k-1],next=clusters[index+1];
      const leave=next?.start===end+1?cosine((end-k)/12):1;
      const u=a.blend=cosine(((k-run.catch)*dt-50)/100)*leave;
      const headShape=a.spans.some(s=>s.c.s.subPrimitive==='join')?'join':'press';
      const bodyShape=a.wide?'wide_palm':'palm';
      shapes[k]=u>=.5?bodyShape:headShape;
      const H=postures[headShape],P=postures[bodyShape];
      // Ease contraction when one sibling releases. Keep the remaining
      // contacts planted while the wrist settles over the smaller span.
      const follow=(key,value)=>prev?mix(prev[key],value,.26):value;
      const shrinking=prev&&(prev.spans.length>a.spans.length||prev.shrink>0);
      a.shrink=shrinking?(prev.spans.length>a.spans.length?12:prev.shrink-1):0;
      a.palmX=a.shrink?mix(prev.palmX,a.center,2/(a.shrink+1)):a.center;
      a.spread=follow('spread',a.wide?1:0);
      // Use the remaining thumb/pinky abduction for a six-lane chord.
      a.extension=follow('extension',clamp(a.r-a.l-5,0,1));
      a.flat=mix(H.flat,mix(postures.palm.flat,postures.wide_palm.flat,a.spread),u);
      const assigned=new Map();
      // Prioritise new heads. A brushed pair can share digit labels. Keep a
      // free neighbour on the old lane instead of overwriting its contact.
      for(const s of [...a.spans].sort((a,b)=>b.c.start-a.c.start)){
        const ids=s.c.ids.filter(i=>!assigned.has(i));
        if(!ids.length){
          const dist=i=>Math.abs(a.center+dir*U_ROOT[i]-s.center);
          const free=[0,1,2,3,4].filter(i=>!assigned.has(i)).sort((i,j)=>dist(i)-dist(j));
          if(free.length)ids.push(free[0]);
        }
        ids.forEach((i,j)=>assigned.set(i,{s,x:s.center+dir*(j-(ids.length-1)/2)*.32}));
      }
      let lo=0,hi=16,sum=0;
      for(const [i,{s,x}] of assigned){
        const root=dir*U_ROOT[i],reach=ABD_CAP[i]-.04;
        lo=Math.max(lo,(s.c.n.contactX==null?s.l+.06:x)-root-reach);
        hi=Math.min(hi,(s.c.n.contactX==null?s.r-.06:x)-root+reach);
        sum+=x-root;
      }
      const catchX=lo<=hi?clamp(sum/assigned.size,lo,hi):(lo+hi)/2;
      a.x=clamp(mix(catchX,a.palmX+dir*.36,u),0,16);
      a.press=[];a.caught=[];
      for(let i=0;i<5;i++){
        const tip=tips[i],pick=assigned.get(i);
        if(tip.note[k]&&!groundLong(tip.note[k]))continue;
        if(!pick&&!u){tip.note[k]=null;continue}
        const extra=i===0?-.30:i===4?.30:0;
        const off=mix(postures.palm.off[i],postures.wide_palm.off[i],a.spread)+extra*a.extension;
        const tx=a.palmX+dir*(off+.36);
        const nearest=a.spans.reduce((b,s)=>Math.abs(s.center-tx)<Math.abs(b.center-tx)?s:b);
        const source=u>=.5||!pick?nearest:pick.s;
        const row=source.c.s.row;
        const depth=row==='lower'||row==='both'&&i%2?'lowerV':'upperV';
        tip.x[k]=clamp(mix(pick?.x??catchX+dir*H.off[i],tx,u),.04,15.96);
        tip.v[k]=mix(H[depth][i],P[depth][i],u);
        tip.note[k]=source.c.n;
        a.press[i]=pick?1:u;
        a.caught[i]=!!pick;
      }
    }
  }
  // Symmetric triangular filter anticipates new contacts and avoids a
  // one-frame reversal when the centre of a chord changes.
  for(let k=0;k<frames.length;k++){
    const a=frames[k];if(!a)continue;
    let weight=0,x=0;
    for(const d of [-1,1])for(let j=d===1?0:1;j<=8&&frames[k+j*d];j++){
      weight+=9-j;x+=(9-j)*frames[k+j*d].x;
    }
    a.wrist=x/weight;
    delete a.spans;
  }
  return frames;
}
