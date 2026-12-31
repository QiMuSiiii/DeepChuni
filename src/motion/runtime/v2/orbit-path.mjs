// 独立候选。只接收已可见、同手同向、无其他占用的 circlePad20 几何。
// 不改轨道。调用方仍须保留原 ownership、lead、AIR、IK 和 capMotion。
// 一圈从触板到下次触板。history 是同腕真实 cm/s，连续传递，空数组只表示静止起步。
import {limits as L} from './motion-limits.mjs';
import {IR,HZ} from '../../air-physics/air-sensor-refined.mjs';
import {U_ROOT,ABD_CAP} from './digit-ik.mjs';

const X=IR.pitch*HZ,Y=IR.depth*HZ,Z=IR.zScale*HZ;
const cruise=238, A=L.armDxChange-1e-6, budget=207*cruise;
const speed=v=>Math.hypot(v.x,v.y,v.z);
export function velocities(points){
  return points.slice(1).map((p,i)=>({
    x:(p.x-points[i].x)*X,y:(p.rock-points[i].rock)*Y,z:(p.z-points[i].z)*Z
  }));
}

// 按原 radius 的保守项预留后续 X 制动，即使当前速度主要来自抬臂。
function reserve(s){
  let q=Math.min(s,cruise);
  for(let x=Math.min(s,L.x-1e-6)-A;x>0;x-=A)q+=Math.min(x,cruise);
  return q;
}
export function check(history,vs){
  const past=history.slice(-239);
  let last=history.findLast(v=>Math.abs(v.x)>.015*X)?.x??0;
  let vx=past.at(-1)?.x??0,run=0;
  for(let i=past.length-1;i>=0&&speed(past[i])>cruise;i--)run++;
  const stats={arm:0,dx:0,run:0,hot:0,duty:0,margin:Infinity};
  for(const [i,v] of vs.entries()){
    const s=speed(v),dx=Math.abs(v.x-vx);
    const fail=why=>({ok:false,why,i});
    if(!Number.isFinite(s+dx)||Math.abs(v.x)>L.x||Math.abs(v.y)>L.y||
       v.z>L.up||-v.z>L.down||s>L.arm||dx>L.armDxChange)return fail('axis/arm');
    if(last>.109*X&&v.x<-.095*X||last<-.109*X&&v.x>.095*X)return fail('reverse');
    // 不依赖空中临时放宽到 290 的分支。
    const fast=past.slice(-30).filter(p=>Math.abs(p.x)>218.001).length;
    if(Math.abs(v.x)>(fast>=16?218:247))return fail('fast');
    const hot=past.slice(-119).filter(p=>speed(p)>cruise).length+Number(s>cruise);
    run=s>cruise?run+1:0;
    if(run>15||hot>51)return fail('hot');
    const used=past.reduce((q,p)=>q+Math.min(cruise,speed(p)),0);
    const margin=budget-used-reserve(s)-.0001;
    if(!(margin>=0))return fail('duty/brake');
    stats.arm=Math.max(stats.arm,s);stats.dx=Math.max(stats.dx,dx);
    stats.run=Math.max(stats.run,run);stats.hot=Math.max(stats.hot,hot);
    stats.duty=Math.max(stats.duty,(used+Math.min(cruise,s))/cruise);
    stats.margin=Math.min(stats.margin,margin);
    if(Math.abs(v.x)>.015*X)last=v.x;
    vx=v.x;past.push(v);if(past.length>239)past.shift();
  }
  return {ok:true,...stats};
}

// 离散速度面积闭合。两端同时施加制动包络，回程中央速度高，两侧低。
function profile(n,total,edge,peak,air){
  const curve=Array.from({length:n},(_,i)=>{
    const j=Math.min(i,n-1-i);
    const ramp=air && edge < -.109*X && j>0 ? Math.min(edge+82*j,32+82*(j-1)) : edge+82*j;
    return {cap:Math.min(peak,ramp),w:air ? .58+.42*Math.sin(Math.PI*(i+.5)/n) : 1};
  });
  const values=v=>curve.map(({cap,w},i)=>i===0||i===n-1?edge:Math.min(cap,w*v));
  const sum=v=>values(v).reduce((a,b)=>a+b,0);
  let lo=0,hi=2*peak;
  if(sum(lo)>total||sum(hi)<total)return null;
  for(let k=0;k<40;k++){
    const mid=(lo+hi)/2;
    if(sum(mid)<total)lo=mid;else hi=mid;
  }
  const a=values(hi);
  if(a.some((v,i)=>i&&Math.abs(v-a[i-1])>83))return null;
  return a;
}

// 每半圈先按三轴巡航球分配升降，缺高度时只给收益最大的帧分配短爆发。
// 靠近顶点减小竖直分量，保持原要求的峰高，不够即拒绝。
function lift(vx,vy,height,up){
  const z=height*Z,cap=(up?L.up:L.down)-.5;
  const slots=vx.map((x,i)=>{
    const bound=r=>Math.min(cap,Math.sqrt(Math.max(0,r*r-x*x-vy[i]**2)));
    const max=bound(L.arm-1),base=bound(237);
    return {i,max,b:base,gain:max-base};
  });
  let room=slots.reduce((a,b)=>a+b.b,0);
  for(const p of [...slots].sort((a,b)=>b.gain-a.gain)){
    if(room>=z)break;
    room+=p.gain;p.b=p.max;
  }
  if(room<z)return null;
  let lo=0,hi=cap*4;
  const values=t=>slots.map(({i,b})=>Math.min(b,t*Math.min(1,(slots.length-i)*.38)));
  for(let k=0;k<36;k++){
    const mid=(lo+hi)/2;
    if(values(mid).reduce((a,b)=>a+b,0)<z)lo=mid;else hi=mid;
  }
  return values(hi).map(v=>up?v:-v);
}

// 仅显式允许整掌且周围无独立键时可用 palm。并指保持原 .319 和 .815。
// 整掌外侧两指沿同一首尾边界滑过，手腕少跑一段，四指同时平移。
export function arc({start,end,nextStart,m,n,d=1,hand=1,palm=false,
                     height=4.55,rock=-.081,nextRock=rock},history){
  if(![start,end,nextStart,height,rock,nextRock].every(Number.isFinite)||
     ![1,-1].includes(d)||![1,-1].includes(hand)||height<=0||
     !Number.isInteger(m)||!Number.isInteger(n)||m<5||n<5||m+n>78)return null;
  const ds=palm?[1,2,3,4]:[2,3],half=palm?1.02:.319,shift=palm ? .74 : .815;
  const grip=half-.319+shift;
  const a=start+d*grip,b=end-d*grip,c=nextStart+d*grip;
  const gap=(end-start)*d;
  if(gap<4.4||gap>10.6||d*(b-c)<=0)return null;
  const ground=(x,t,r)=>({x,z:0,rock:r,pads:ds.map(i=>({
    i,x:x+hand*(palm?U_ROOT[i]:Math.sign(U_ROOT[i])*half)+d*(2*t-1)*shift,v:.344
  }))});
  const vy=Array.from({length:n},(_,i)=>(nextRock-rock)*Y*
    (Math.cos(Math.PI*i/n)-Math.cos(Math.PI*(i+1)/n))/2);
  if(vy.some(v=>Math.abs(v)>=L.y))return null;
  let best=null;
  for(const edge of [74,96,108,115,120,124]){
    const stroke=profile(m,(b-a)*d*X,edge,246,false);
    if(!stroke)continue;
    // 端点保留扫向小正速，下一帧换向不跨越 last 门限。
    const back=profile(n,(b-c)*d*X,Math.min(-9,82-edge),217,true);
    if(!back)continue;
    for(const k of new Set([Math.floor(n/2),Math.ceil(n/2),Math.floor(n/2)-1])){
      const up=lift(back.slice(0,k),vy.slice(0,k),height,true);
      const down=lift(back.slice(k).reverse(),vy.slice(k).reverse(),height,false);
      if(!up||!down)continue;
      const vz=up.concat(down.reverse()),points=[ground(a,0,rock)];
      let x=a,z=0,r=rock;
      for(let j=0;j<m;j++){
        x+=d*stroke[j]/X;
        points.push(ground(j===m-1?b:x,(j+1)/m,rock));
      }
      x=b;
      for(let j=0;j<n-1;j++){
        x-=d*back[j]/X;z+=vz[j]/Z;r+=vy[j]/Y;
        points.push({x,z,rock:r,pads:[]});
      }
      points.push(ground(c,0,nextRock));
      if(points.some(p=>p.x<.44||p.x>15.56||p.z<0||p.pads.some(q=>
        q.x<.04||q.x>15.96||Math.abs(q.x-p.x-hand*U_ROOT[q.i])>ABD_CAP[q.i])))continue;
      const vs=velocities(points),stats=check(history,vs);
      if(!stats.ok)continue;
      const cost=vs.reduce((q,v)=>q+Math.min(speed(v),238)+80*(speed(v)>238),0);
      if(!best||cost<best.cost)best={points,vs,stats,cost};
    }
  }
  if(best){
    // 末五帧无压预摆。只提供 offset，不写接触或压力。
    const p=best.points,landing=p.at(-1);
    for(let j=1;j<=5;j++){
      const off=[];
      for(const q of landing.pads){
        const root=hand*U_ROOT[q.i];
        off[q.i]=root+(q.x-landing.x-root)*(6-j)/5;
      }
      p[p.length-1-j].offset=off;
    }
  }
  return best;
}

// 相邻的已识别回圈。第一圈进场必须由上游安排同样的落点和预摆。
// compact 将起点中心内移，后侧指尖仍距首键内缘 .159 格。
// 调用方对整段保持相同握法，并在原 capMotion 后用 check 复核实际轨迹。
// 不得把这里的预估速度替代已执行历史。
export function linkedArc(g,next,lead,history,{compact=false,palm=false}={}){
  if(!g||!next||next.prev!==g||g.h!==next.h||g.d!==next.d||
     !['L','R'].includes(g.h)||!Number.isFinite(lead)||next.k0-g.k1>lead||
     next.j.t-g.j.t>g.j.read||compact&&palm)return null;
  const bias=compact ? .54*g.d : 0;
  return arc({start:g.start+bias,end:g.end,nextStart:next.start+bias,
    d:g.d,hand:g.h==='R'?1:-1,m:g.k1-g.k0,n:next.k0-g.k1,palm},history);
}
