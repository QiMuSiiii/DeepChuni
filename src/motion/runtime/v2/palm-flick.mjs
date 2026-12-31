// Handcam-observed outward swipe on neighbouring short notes. Contacts are
// proposed before IK. No judgement state is accessed by this module.
const mid=n=>(n.l+n.r+1)*.5;
const size=n=>n.r+1-n.l;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const compact=(j,q)=>!q.fixed&&j.h===q.h&&q.n.kind==='tap'&&!q.sweep&&!q.rail&&!q.run&&
    Math.abs(mid(j.n)-mid(q.n))<=5.05&&size(q.n)>=2&&size(j.n)>=2&&
    (j.n.l===q.n.r+1||j.n.r+1===q.n.l);

export function linkFlicks(jobs,info){
  info.palmSwipes=0;info.swipeChords=0;
  let prev,arcs={L:null,R:null};
  for(let i=0;i<jobs.length;){
    let b=i+1;
    while(b<jobs.length&&jobs[b].t===jobs[i].t)b++;
    if(!jobs.slice(i,b).some(j=>j.n.kind==='flick')){i=b;continue}
    const a=jobs.slice(i,b);
    for(const j of a){
      if(j.stroke||j.n.kind!=='flick')continue;
      const n=j.n,x=mid(n),width=size(n);
      const recent=prev&&j.t>prev.t&&j.t-prev.t<=62&&Math.abs(x-mid(prev.n))<5;
      const heading=recent?Math.sign(x-mid(prev.n)):0;
      const tap=a.find(q=>!q.coast&&compact(j,q));
      const chord=a.some(q=>q!==j&&q.n.kind==='flick'&&Math.abs(mid(q.n)-x)<8);
      const edge=n.l===0||n.r===15;
      const sign=x<8?-1:1;
      const dir=heading||((tap||edge||chord||width>=7)?sign:0);
      if(dir)j.slash=dir;
      if(chord){j.chord=true;info.swipeChords++}
      // The palm opens toward the edge and the neighbouring digit travels
      // with it. Do not drag a hold or change any initial key/strike time.
      if(tap&&!heading&&!j.sweep&&width<=6&&Math.sign(x-mid(tap.n))===sign){
        const outer=clamp(x-sign*Math.min(1.25,.39*(width-1)),n.l+.29,n.r+.71);
        const y=clamp(outer-sign*2.57,tap.n.l+.42,tap.n.r+.58);
        const reach=Math.min(2.86,sign<0?outer-.29:15.71-outer);
        if(reach>=1.57&&Math.abs(outer-y)<=3.38){
          j.coast={from:outer,dx:sign*reach,leader:true};
          tap.coast={from:y,dx:sign*reach,leader:false};
          info.palmSwipes++;
        }
      }
      // A loose pair sweeps across a reachable part of the key,
      // not necessarily its centre. Pick the entrance closer to the
      // previous exit. Keep the stroke moving for its entire duration.
      if(j.freeSwipe&&!j.coast&&!j.precision&&!j.sweep&&n.l>=0&&n.r<16&&j.read>=70){
        const next=jobs[b],dt=next?next.t-j.t:Infinity;
        if(dt>=49&&width>=3){
          const h=x===8?j.h:x<8?'L':'R',s=h==='L'?-1:1;
          const p=arcs[h],reach=p&&j.t-p.t<=186;
          const len=width>=4?2.24:1.90,half=len/2;
          const centre=width>5?clamp(8+s*3.15,n.l+half+.42,n.r+1-half-.42):x;
          let d=dir||s;
          const delta=reach?centre-p.x:0;
          if(reach)d=Math.abs(delta)>.35?Math.sign(delta):-p.d;
          const span=Math.min(7,Math.max(5,Math.floor( .12*Math.min(70,dt))-1));
          j.blade={from:centre-d*half,to:centre+d*half,span};
          arcs[h]={t:j.t,x:j.blade.to,d};
          info.freeSwipes=(info.freeSwipes??0)+1;
        }
      }
      prev=j;
    }
    i=b;
  }
}

export function strokeAt(j,t,dir,x) {
  const n=j.n,width=size(n);
  if(j.blade){
    const b=j.blade,u=clamp(t/b.span,0,1);
    return b.from+(b.to-b.from)*u*(.78+.22*u*(3-2*u));
  }
  if(j.coast){
    const u=clamp(t/5,0,1);
    return j.coast.from+j.coast.dx*(u*u*(3-2*u));
  }
  const u=clamp(t/5,0,1);
  const range=width>=7?2.84:width>=4?2.51:width>=3?2.19:1.62;
  const a=clamp(x-dir*Math.min(1.23,(width-1)*.46),n.l+.26,n.r+.74);
  return clamp(a+dir*range*u*u*(3-2*u),.24,15.76);
}
