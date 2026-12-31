// All V3 gesture paths finish here. Work in measured cm on a 120 Hz clock.
// Limits are a common engineering envelope, not human population estimates.
// No note, grade, judge window, sensor or chart index is read by the limiter.
import {IR} from '../../air-physics/air-sensor-refined.mjs';
import {U_ROOT,V_ROOT,ABD_CAP,solveRigidDigitChain} from './digit-ik.mjs';
const P=IR.pitch,Z=IR.zScale,D=IR.depth,F=120;
export const limits=Object.freeze({x:290,y:109,up:IR.up,down:IR.down,arm:343,
 armDxChange:87,tip:396,relative:209,relX:157,relY:164,relZ:156,body:16.2});
const clip=(x,l,r)=>Math.min(r,Math.max(l,x));
const mix=(a,b,t)=>a+t*(b-a);
const smooth=x=>{x=clip(x,0,1);return x*x*(3-2*x)};
const lo=limits,unit=F*P;
const ALT=1.82;
function solve(i,hand,input){
 // Translational invariance: solve at a fixed elevated origin. The real
 // wrist translation is applied only to the final rigid local geometry.
 const mcp={x:hand*U_ROOT[i],deckV:(3.12+V_ROOT[i])/3,z:ALT+(i?.33:.28),p:-.075};
 return solveRigidDigitChain(i,mcp,{x:input.x,v:input.v,pressure:input.a,
   overhang:true,isAir:false,rebound:-input.d},.24,ALT,0);
}
function write(buffer,o,a){
 buffer[o]=a.x;buffer[o+1]=a.deckV;buffer[o+2]=a.z-ALT;
}
const J=['pip','dip','tip'];
const EPS=1e-6;
const B=Object.fromEntries(
  Object.entries(limits).map(([k,v])=>[k,v-EPS])
);

function validChain(prev,b,V,z){
  for(const j of J){
    const q=b[j];
    if(!Number.isFinite(q.x+q.deckV+q.z) ||
       q.z+z<ALT-1e-7)return false;
    if(!prev)continue;
    const a=prev[j];
    const x=(q.x-a.x)*P*F;
    const y=(q.deckV-a.deckV)*D*F;
    const h=(q.z-a.z)*Z*F;
    if(Math.abs(x)>B.relX ||
       Math.abs(y)>B.relY ||
       Math.abs(h)>B.relZ ||
       x*x+y*y+h*h>B.relative**2 ||
       (x+V.x)**2+(y+V.y)**2+
       (h+V.z)**2>B.tip**2)return false;
  }
  return true;
}

function blendInput(a,b,u){
  return {
    x:mix(a.x,b.x,u),
    v:mix(a.v,b.v,u),
    a:mix(a.a,b.a,u),
    d:mix(a.d,b.d,u)
  };
}


function reachBand(dist,h){
  let l=-Infinity,r=Infinity;
  for(let m=0;m<=h;m++){
    const extra=B.armDxChange*m*(m+1)/2+
                (h-m)*B.x;
    l=Math.max(l,(dist-extra)/(m+1));
    r=Math.min(r,(dist+extra)/(m+1));
  }
  return [l,r];
}


const CRUISE19 = 238;
const NORMAL19 = CRUISE19 - 1e-5;

function effortBudget19() {
  // 决策前保存过去119段、239段，当前段另计
  const fast = new Uint8Array(119);
  const load = new Float64Array(239);

  let index = 0, run = 0, hot = 0, used = 0;

  // 假设下一帧开始立即沿X最大减速。
  // Y、Z现有模型没有额外加速度下限。
  function reserve(speed) {
    let q = Math.min(speed, CRUISE19);
    let x = Math.min(speed, B.x);

    while (x > B.armDxChange) {
      x -= B.armDxChange;
      q += Math.min(x, CRUISE19);
    }
    return q;
  }

  function radius(brake) {
    let l = Math.abs(brake);
    let h = run >= 15 || hot >= 51
      ? NORMAL19 : B.arm;

    const available = 207 * CRUISE19 - used - 1e-4;

    if (l > h + 1e-7 ||
        reserve(l) > available + 1e-6)
      throw Error('H19 exhausted brake reserve');

    if (reserve(h) <= available) return h;

    for (let i = 0; i < 28; i++) {
      const m = (l + h) * .5;
      if (reserve(m) <= available) l = m;
      else h = m;
    }
    return l;
  }

  function commit(V) {
    const speed = Math.hypot(V.x, V.y, V.z);
    const f = +(speed > CRUISE19);
    const q = Math.min(speed, CRUISE19);

    if (!Number.isFinite(speed) ||
        speed > limits.arm + 1e-7 ||
        run * f + f > 15 ||
        hot + f > 51 ||
        used + q > 207 * CRUISE19 + 1e-6)
      throw Error('H19 effort invariant');

    run = f ? run + 1 : 0;

    const a = index % fast.length;
    const b = index % load.length;

    hot += f - fast[a];
    used += q - load[b];

    fast[a] = f;
    load[b] = q;
    index++;
  }

  return {radius, commit};
}

function wristStep(t,k,raw,lead,v,last,budget,fast){
  const p=k-1,x=t.x[p],z=t.z[p],r=t.rock[p];
  const ground=!!t.ground[k];
  let want=raw.x[k],height=raw.z[k];
  let depth=raw.r[k];

  if(!ground&&lead&&k+1<t.n){
    want=.2*raw.x[p]+.6*want+.2*raw.x[k+1];
  }

  const stop=Math.min(t.n-1,k+lead);
  for(let j=k+1;j<=stop;j++){
    if(!t.ground[j])continue;
    height=Math.min(height,(j-k)*B.down/(F*Z));
    if(!ground&&j-k<=4)
      depth=mix(depth,raw.r[j],.22);
  }

  const A=B.armDxChange;
  // The extra travel budget is for a short stroke, not a sustained pace.
  // A brief transfer off the deck is allowed to outrun a normal
  // swipe. Reserve a brake and enforce the rolling count also used
  // by the independent final-pose audit.
  // A brief travelling pair may approach the existing free-flight
  // speed. The acceleration, braking, one- and two-second budgets,
  // finger-relative limits and the independent observer are unchanged.
  let peak=fast>=16?218:247;
  const extra=ground?!!t.waveFlight?.[k]:Math.abs(want-x)>.65;
  // All excursions, including elevated ground swipes, spend the same
  // impulse budget. Starting a third pulse is not a valid acceleration.
  if(extra && fast<16){
    let impulses=0,lastSign=0;
    for(let b=Math.max(1,k-16);b<k;b++){
      const step=t.x[b]-t.x[b-1],sign=Math.abs(step)>.7?Math.sign(step):0;
      if(sign&&lastSign!==sign)impulses++;
      lastSign=sign;
    }
    if(impulses<2||(lastSign!==0&&lastSign===Math.sign(want-x)))
      peak=ground?Math.min(277,B.x):B.x;
  }
  let L=Math.max(-peak,v-A);
  let H=Math.min(peak,v+A);

  const end=A*(t.n-k);
  L=Math.max(L,-end);
  H=Math.min(H,end);

  if(last>.109*unit)L=Math.max(L,-.095*unit);
  if(last<-.109*unit)H=Math.min(H,.095*unit);


const brake = clip(0,L,H);
const R = budget.radius(brake);

const maxY = Math.sqrt(Math.max(
  0, R*R - brake*brake
));

const yCap = Math.min(B.y,maxY);
const vy = clip((depth-r)*D*F,-yCap,yCap);

const maxZ = Math.sqrt(Math.max(
  0, R*R - vy*vy - brake*brake
));

const vz = clip(
  (height-z)*Z*F,
  -Math.min(B.down,maxZ),
   Math.min(B.up,maxZ)
);

const maxX = Math.sqrt(Math.max(
  brake*brake,
  R*R - vy*vy - vz*vz
));

L = Math.max(L,-maxX);
H = Math.min(H,maxX);
  if(L>H+1e-8)throw Error('H18 wrist interval');
  if(L>H)H=L;

  let l=L,h=H,active=false;
  for(let i=0;i<5;i++){
    const pad=t.pads[i][k];
    if(!pad)continue;
    active=true;
    const c=pad.x-t.s*U_ROOT[i]-x;
    l=Math.max(l,(c-ABD_CAP[i])*unit);
    h=Math.min(h,(c+ABD_CAP[i])*unit);
  }
  if(l<=h){L=l;H=h}else if(active){L=H=clip((l+h)*.5,L,H)}

  if(H>L+.01){
    for(let j=k+1;j<=stop;j++){
      if(!t.ground[j])continue;
      const [a,b]=reachBand(
        (raw.x[j]-x)*unit,j-k);
      if(a<=H&&b>=L){
        L=Math.max(L,a);H=Math.min(H,b);
      }else if(!ground&&!active){
        L=H=clip((a+b)*.5,L,H);break;
      }
    }
  }

  // Reserve a stop before reversing; do not spend tomorrow's brake
  // interval completing an unnecessary approach to today's centre.
  const now=clip((want-x)*unit,L,H);
  let vx=now;
  if(k<stop&&Math.abs(now)>A*.5&&(!active||L<H)){
   const target=(raw.x[k+1]-x)*unit;
   if(Math.sign(now)*(target-now)<Math.abs(now)-A)
    vx=clip((target+Math.sign(now)*A)*.5,L,H);
  }
  return {
    x:x+vx/unit,
    r:r+vy/(D*F),
    z:Math.max(0,z+vz/(Z*F))
  };
}

function digitStep(t,i,k,w,V,prev){
  const f=t.fingers[i],pad=t.pads[i][k];
  const base=t.s*U_ROOT[i],range=ABD_CAP[i];
  const want={
    x:clip(pad?pad.x-w.x:f.offset[k],
           base-range,base+range),
    v:clip((pad?.v??f.depth[k])-w.r,.148,.946),
    a:clip(f.pressure[k],0,.5),
    d:(i===0?.39:i===4?.55:.74)*
       smooth((w.z-2.3)/3.25)
  };

  const fk=a=>solve(i,t.s,a);
  const ok=b=>validChain(prev?.b,b,V,w.z);
  const goal=fk(want);
  if(ok(goal))return {a:want,b:goal,exact:true};

  if(!prev){
    const a={x:base,v:.5,a:0,d:0};
    const b=fk(a);
    return ok(b)?{a,b}:null;
  }

  const old=prev.a;
  let best=null,cost=Infinity;

  function offer(a,b=fk(a)){
    if(!ok(b))return false;
    const q=b.tip,g=goal.tip;
    const dx=(q.x-g.x)*P;
    const dy=(q.deckV-g.deckV)*D;
    const dz=(q.z-g.z)*Z;

    const c=dx*dx+dy*dy+
        (pad?15:6)*dz*dz+
        (pad&&q.z+w.z>ALT+.012?80:0)+
        (!pad&&q.z+w.z<ALT+.033?120:0)+
        .08*(a.d-want.d)**2+
        .02*(a.a-want.a)**2;
    if(c<cost){cost=c;best={a,b}}
    return true;
  }

  offer(old,prev.b);

  const hold={
    x:clip(prev.b.tip.x-V.x/unit,
           base-range,base+range),
    v:clip(prev.b.tip.deckV-V.y/(D*F),
           .148,.946),
    a:want.a,d:want.d
  };

  function ray(a,b){
    let hit=-1;
    for(let j=4;j>=0;j--){
      const u=j/4;
      if(offer(blendInput(a,b,u))){
        hit=j;break;
      }
    }
    if(hit<0||hit===4)return;
    let l=hit/4,r=(hit+1)/4;
    for(let j=0;j<3;j++){
      const m=(l+r)/2;
      if(offer(blendInput(a,b,m)))l=m;
      else r=m;
    }
  }

  if(!pad&&old.a>.36){
    offer({...old,a:.305,d:0});
    offer({...old,a:.348,d:0});
  }else if(pad&&old.a<.5){
    offer({...old,a:.5,d:0});
    offer(hold);
  }
  ray(old,want);
  ray({...old,a:want.a,d:want.d},want);
  if(pad&&best?.b.tip.z>ALT+.012||!best)ray(hold,want);

  if(old.d>0||!best){
    ray(old,{...old,d:0});
    ray(old,{...old,a:want.a,d:0});
  }
  return best;
}

export function capMotion(tracks,lead,info){
  const stats=info.guard18={
    wristCorrections:0,liftCorrections:0,
    digitCorrections:0,lateLandings:0,
    descentRetries:0,coMoveFallbacks:0
  };

  for(const t of [tracks.L,tracks.R]){
    const n=t.n;
    if(!n)continue;
    t.rock=Float64Array.from(
      t.rock??new Float64Array(n));
    const raw={
      x:t.x.slice(),z:t.z.slice(),r:t.rock.slice()
    };
    t.bones=t.fingers.map(()=>new Float32Array(9*n));

    let previous=Array(5).fill(null);
    let v=0,last=0,fast=0;const budget=effortBudget19();

    for(let k=0;k<n;k++){
      const p=Math.max(0,k-1);
      const w=k?wristStep(t,k,raw,lead,v,last,budget,fast):{
        x:raw.x[0],r:raw.r[0],z:Math.max(0,raw.z[0])
      };
      if(!Number.isFinite(w.x+w.r+w.z))
        throw Error('H18 nonfinite wrist');

      const velocity=()=>k?{
        x:(w.x-t.x[p])*unit,
        y:(w.r-t.rock[p])*D*F,
        z:(w.z-t.z[p])*Z*F
      }:{x:0,y:0,z:0};

      const attempt=()=>{
        const V=velocity();
        return previous.map((a,i)=>
          digitStep(t,i,k,w,V,a));
      };

      let out=attempt();
      if(out.some(a=>!a)&&k){
        stats.descentRetries++;

        let floor=0;
        for(const a of previous)
          for(const j of J)
            floor=Math.max(floor,ALT-a.b[j].z);

        w.z=Math.min(t.z[p],
          Math.max(w.z,floor+1e-9));
        out=attempt();
      }

      const V=velocity();
      if(k)budget.commit(V);
      for(let i=0;i<5;i++){
        let a=out[i];
        if(!a&&previous[i]&&
           validChain(previous[i].b,
                      previous[i].b,V,w.z)){
          a=out[i]=previous[i];
          stats.coMoveFallbacks++;
        }
        if(!a||!validChain(previous[i]?.b,a.b,V,w.z))
          throw Error('H18 invalid chain '+[t.h,k,i]);

        if(!a.exact)stats.digitCorrections++;
        const f=t.fingers[i],o=k*9;
        J.forEach((j,b)=>write(t.bones[i],o+3*b,a.b[j]));
        f.offset[k]=a.a.x;
        f.depth[k]=a.a.v+w.r;
        f.pressure[k]=a.a.a===.5?1:a.a.a;
      }

      t.x[k]=w.x;t.rock[k]=w.r;t.z[k]=w.z;
      if(Math.abs(w.x-raw.x[k])>.002)
        stats.wristCorrections++;
      if(Math.abs(w.z-raw.z[k])>.002)
        stats.liftCorrections++;
      if(t.ground[k]&&w.z>.012)stats.lateLandings++;

      if(k){
        fast+=+(Math.abs(t.x[k]-t.x[k-1])*unit>218.001);
        if(k>30)fast-=+(Math.abs(t.x[k-30]-t.x[k-31])*unit>218.001);
      }
      v=V.x;
      if(Math.abs(v)>.015*unit)last=v;
      previous=out;
    }
  }
}
export function chainAt(tr,i,k,q,u,x,rock,z,press){
 const data=tr.bones[i],a=k*9,b=q*9;
 const get=o=>u?mix(data[a+o],data[b+o],u):data[a+o];
 const from=(j,p)=>({x:x+get(j),deckV:rock+get(j+1),z:z+get(j+2),p});
 const tp=press>0.47?0:-.025*(1-2*press);
 return {pip:from(0,mix(-.075,tp,.48)),dip:from(3,mix(-.075,tp,.80)),tip:from(6,tp)};
}
