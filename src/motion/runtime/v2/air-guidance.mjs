// Sideways guidance is optional human motion. Never change the vertical
// waveform, move a grounded fingertip or read back a judge/sensor result.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=v=>{let t=clamp(v,0,1);return t*t*(3-2*t)};
const frame=t=>Math.floor(t*.12+1e-6);
const sides=['L','R'];
export function guideFlights(tracks,airs,spanAt,info,preview) {
  info.diagonal=0;info.airFollow=0;info.guidedOver=0;
  for(const h of sides){
    const tr=tracks[h],other=tracks[h==='L'?'R':'L'],s=tr.s,N=tr.n;
    const goal=new Float32Array(N),guide=new Uint8Array(N);
    // Linked arrows have one global arm. Use one unambiguous cue per
    // timestamp. A simultaneous fan with opposite directions stays neutral.
    const cues=new Map();
    for(const e of airs){
      if(e.h!==h||e.spring)continue;
      const a=e.n,k=frame(e.t);
      if(e.sustain&&a.kind==='airslide'&&a.nodes?.length>1){
        const end=Math.min(N-1,e.flightStop??Infinity,frame(a.endMs));
        for(let i=k+1;i<end;i++){
          const ms=i*1000/120;
          const [l,r]=spanAt(a,ms,ms+e.read);
          // Only follow a genuine travelling path. A stationary AIR hold
          // does not require a side switch to follow the green artwork.
          const source=(a.l+a.r+1)/2,centre=(l+r)/2;
          const age=i-k,remaining=Math.min(Math.floor(e.read*.12),end-i);
          const d=centre-source;
          const limit=Math.min(5.6,.30*age,.30*remaining);
          if(Math.abs(d)<.8||limit<=0)continue;
          const dx=clamp(centre-tr.x[i],-limit,limit)*smooth((Math.abs(d)-.8)/1.55);
          if(!guide[i]||Math.abs(dx)>Math.abs(goal[i]))goal[i]=dx;
          guide[i]=2;
        }
        info.airFollow++;
      }
      if(a.kind!=='air'||!a.airDir)continue;
      const dir=a.airDir.endsWith('left')?-1:a.airDir.endsWith('right')?1:0;
      if(!dir)continue;
      const down=a.airDir.startsWith('down');
      const key=k*2+Number(down);
      const same=cues.get(key);
      if(!same)cues.set(key,{dir,k,down,t:e.t});
      else if(dir!==same.dir)same.dir=0;
    }
    for(const {dir,k,down} of cues.values()){
      if(!dir)continue;
      const sign=dir*(down?-1:1);
      const span=down?Math.min(preview,18):25;
      if(span<9)continue;
      const anchored=other.slots[k]?.some(c=>c.bar&&c.l<10&&c.r>6);
      const wide=anchored&&sign===-s&&!down;
      const dist=wide?4.55:1.06;
      // A fast return to the deck takes priority over accenting the
      // direction. Leave room for the full arc and the next landing.
      let room=0;
      for(let j=4;j<=Math.min(21,preview);j++){
        const f=k+(down?-j:j);
        if(f<0||f>=N||tr.ground[f])break;
        room++;
      }
      const available=wide?0:smooth((room-9)/9);
      for(let a=1;a<span;a++){
        const i=k+(down?-a:a);
        if(i<0||i>=N||guide[i]>1)continue;
        // For preparatory downstrokes do not look ahead to that strike's
        // contact allocation. Only the direction of the visible arrow enters.
        // On a rise, compensate some of the wrist's existing drift
        // away from the arrow. Never read the future landing on descent.
        const drift=down||wide?0:sign*(tr.x[i]-tr.x[k]);
        const extra=down?.26:clamp(.29-.88*Math.min(0,drift),.12,1.73);
        const dx=sign*(dist+available*extra)*Math.sin(Math.PI*a/span)**2;
        if(Math.abs(dx)>Math.abs(goal[i])){goal[i]=dx;guide[i]=wide?2:1}
      }
      info.diagonal++;
    }
    tr.guide=guide;
    let d=0;
    const away=new Uint16Array(N);
    for(let k=N-1;k>=0;k--)away[k]=tr.ground[k]?0:Math.min(preview,(away[k+1]??0)+1);
    for(let i=0;i<N;i++){
      if(tr.ground[i]){d=0;continue}
      const high=tr.z[i]-other.z[i],x=tr.x[i],y=other.x[i];
      const grip=other.ground[i]||other.holdArm[i]===0&&other.z[i]<.42;
      const cross=(guide[i]===2||Math.abs(d)>1.5)&&grip&&high>1.3;
      const travel=Math.min(5.5,.26*away[i]);
      let target=goal[i]*smooth((tr.z[i]-.27)/1.38);
      if(!cross&&s*(x+target-y)<1.55)target=s*Math.min(0,1.55-s*(x-y));
      // Limit the velocity of the actual airborne palm. During the last
      // few frames ease back to the original reach corridor for touchdown.
      const speed=.275;
      const a=i?tr.x[i-1]:x;
      const drift=clamp((target-d)*.26,-speed,speed);
      const xf=clamp(x+d+drift,a-speed,a+speed);
      d=clamp(Math.abs(d)+Math.abs(target)>.02?xf-x:0,-travel,travel);
      if(high<1.2&&s*(x+d-y)<.72)d=s*Math.min(0,.72-s*(x-y));
      tr.x[i]=clamp(x+d,.54,15.46);
      if(s*(tr.x[i]-y)<0)info.guidedOver++;
    }
  }
}
