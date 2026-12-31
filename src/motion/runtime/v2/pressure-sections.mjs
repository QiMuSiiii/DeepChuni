// Geometry-only roster. No identity or previous score enters any selector.
const width=j=>j.n.r+1-j.n.l;
const hit=(r,minWidth=1.94)=>r&&!r.air&&!r.rails.length&&r.g.length>0&&r.g.every(j=>j.n.kind==='tap'&&width(j)>=minWidth&&!j.duet);
const red=(r,arity)=>hit(r,1.5)&&r.g.length===arity&&r.g.every(j=>!j.n.isEx);
const near=(a,b,d)=>Math.abs(a-b)<=d;
const side=(j,k)=>j.n.l>=k?'R':'L';
const crosses=(a,b,c)=>Math.sign(a-b)===-Math.sign(b-c);
export function makeRows(a){
 const out=[],held=[];let r;
 for(const j of a.jobs){
  if(!r||j.t>r.t+.01){
   for(let k=held.length-1;k>=0;k--)if(held[k].n.endMs<=j.t+.01)held.splice(k,1);
   r={t:j.t,g:[],air:false,rails:held.slice(),read:j.read,index:out.length};out.push(r);
  }
  r.g.push(j);if(j.n.kind==='slide'||j.n.kind==='hold')held.push(j);
 }
 let i=0,high=-1;
 for(const r of out){
  while(i<a.airs.length&&a.airs[i].t<=r.t+.1){
    const j=a.airs[i++];if(j.sustain)high=Math.max(high,j.n.endMs);
    if(Math.abs(j.t-r.t)<.1&&j.n.kind!=='crush')r.air=true;
  }
  if(high>r.t+.1)r.air=true;
 }
 return out;
}
// Equal clock alone does not license a swipe. Require a full home for
// each wrist, with a usable separation for the two fingers on either hand.
export function fourColumns(rows,i,entrance=false){
 const a=rows[i];
 if(entrance?!(hit(a,2.74)&&a.g.length===1&&a.g[0].n.isEx):!red(a,1))return;
 const b=rows[i+1],c=rows[i+2],d=rows[i+3];
 if(!b||!c||!d||d.t>a.t+a.read||!red(b,1)||!red(c,1)||!red(d,1))return;
 const dt=(d.t-a.t)/3;
 if(dt<31.5||dt>130||!near(c.t-b.t,dt,Math.max(3,dt*.13))||!near(b.t-a.t,dt,Math.max(3,dt*.10))||!near(d.t-c.t,dt,Math.max(3,dt*.10)))return;
 const all=[a,b,c,d].map(r=>r.g[0]),dir=Math.sign(all[1].x-all[0].x);
 if(!dir)return;
 const g=dir>0?all:all.slice().reverse();
 if(g.some(j=>width(j)>5.1)||g[1].x>8.85||g[2].x<7.15||g[3].x-g[0].x<5.9)return;
 for(let m=1;m<4;m++){
   const step=g[m].x-g[m-1].x;
   if(step<1.58||step>5.72||m!==2&&g[m].n.l-g[m-1].n.r-1>2)return;
 }
 const span=g[3].n.r+1-g[0].n.l;
 // Reject interior pieces of a longer staircase, an uninterrupted
 // turnaround or a yellow-capped edge slide. Visible prefix only.
 const continues=(r,j,s,at)=>{
  if(!r||r.t>a.t+a.read||r.g.length!==1||r.rails.length||!near(Math.abs(r.t-at),dt,Math.max(2.9,dt*.118)))return false;
  const q=r.g[0];if(!['tap','flick'].includes(q.n.kind))return false;
  const move=s*(q.x-j.x);
  return move>0&&move<4.25 || (q.n.isEx||q.n.kind==='flick'||width(q)<=2.2)&&Math.abs(move)<4.4&&dt<48;
 };
 if(continues(rows[i-1],all[0],-dir,a.t)||continues(rows[i+4],all[3],dir,d.t))return;
 // A genuine return continues toward both preceding columns. A single
 // extra tap at a new rhythm is not enough to revoke an easy staircase.
 const sameFig=(u,v,p,q)=>red(u,1)&&red(v,1)&&u.t<=a.t+a.read&&v.t<=a.t+a.read&&
   near(u.g[0].x,p.x,.85)&&near(v.g[0].x,q.x,.85)&&near(Math.abs(u.t-v.t),dt,Math.max(4,dt*.15));
 if(dt<60&&g.every(x=>width(x)<2.6)&&(
   (sameFig(rows[i+4],rows[i+5],all[2],all[1])&&near(rows[i+4].t-d.t,dt,4))||
   (sameFig(rows[i-1],rows[i-2],all[1],all[2])&&near(a.t-rows[i-1].t,dt,4))))return;
 const regular=span>=13.5&&g.every(j=>width(j)>=2.75)&&g[1].x<=7.5&&g[2].x>=8.5;
 if(!regular&&(dt<39||Math.max(...g.map(width))-Math.min(...g.map(width))>1.2))return;
 return {start:i,end:i+3,all,g,dir,dt,regular};
}
// Two simultaneous red columns that exchange lanes and return. Each
// side must be independently serviceable, even when the pair converges.
export function twinColumns(rows,i){
 const a=rows[i],b=rows[i+1],c=rows[i+2];
 if(!c||!red(a,2)||!red(b,2)||!red(c,2)||c.t>a.t+a.read)return;
 const dt=b.t-a.t;if(dt<45||dt>136||!near(c.t-b.t,dt,4))return;
 const safe=r=>r.g[1].n.l>=r.g[0].n.r+1&&r.g[0].x<=8.65&&r.g[1].x>=7.35&&r.g.every(j=>width(j)<=5.1);
 if(!safe(a)||!safe(b)||!safe(c))return;
 function trial(u,v,w){
  for(let m=0;m<2;m++){
   const p=u.g[m],q=v.g[m],z=w.g[m];
   if(!crosses(p.x,q.x,z.x)||Math.abs(z.x-p.x)>1.55)return false;
   for(const f of [p,z]){
    const move=Math.abs(q.x-f.x);
    if(move<1.42||move>5.65||move-(width(q)+width(f))/2>2.25)return false;
   }
  }
  return true;
 }
 if(!trial(a,b,c))return;
 let end=i+2;
 for(let h=i+3;h<rows.length;h++){
  const r=rows[h];if(r.t>rows[h-2].t+rows[h-2].read||!red(r,2)||!safe(r)||!near(r.t-rows[h-1].t,dt,4)||!trial(rows[h-2],rows[h-1],r))break;
  end=h;
 }
 const symmetric=(b.g[0].x-a.g[0].x)*(b.g[1].x-a.g[1].x)<0;
 if(!symmetric&&end-i<3)return;
 if(end===i+2&&symmetric){
   // Exclude the middle three rows of a simultaneous convergence.
   const l=rows[i-1],r=rows[i+3];
   if(red(l,2)&&red(r,2)&&r.t<=a.t+a.read&&near(a.t-l.t,dt,4)&&near(r.t-c.t,dt,4)&&
      l.g.every((j,m)=>Math.abs(j.x-r.g[m].x)<1.1&&
      (a.g[m].x-j.x)*(b.g[m].x-a.g[m].x)>1.4))return;
 }
 return {start:i,end,dt,symmetric};
}
export function pressureSections(rows){
 const out=[];
 for(let i=0;i<rows.length;i++){
  if(!rows[i].g.length)continue;
  let f=rows[i].g.length===1?fourColumns(rows,i):twinColumns(rows,i);
  // A yellow pickup and three reds can form the first of two separate
  // four-column gestures. Do not generalize this to yellow-capped runs.
  if(!f&&rows[i].g.length===1&&rows[i].g[0].n.isEx&&rows[i+7]&&rows[i+7].t<=rows[i].t+rows[i].read){
    const u=fourColumns(rows,i,true),v=u?.regular&&fourColumns(rows,i+4);
    if(v?.regular&&u.dir===v.dir&&Math.abs(u.dt-v.dt)<Math.max(2,.07*u.dt)&&
       near(rows[i+4].t-rows[i+3].t,u.dt,Math.max(3,u.dt*.1))&&
       Math.abs(v.all[0].x-u.all[3].x)>10&&u.all.every(j=>
         !j.redPartner&&!['red','bend','circle'].includes(j.flow)&&!['rub','return'].includes(j.stroke?.mode))&&
       u.all.every((j,k)=>Math.abs(j.x-v.all[k].x)<=1.65)){
      f={...u,mixed:true};
    }
  }
  if(f){f.kind=f.all?'four':'counter';out.push(f);i=f.end}
 }
 return out;
}
// Link FLICKs by direction from the opposite airborne chord all the
// way to the next sustain. Include two-flick variants and mirror cases.
export function crossFeeds(rows,airs){
 const out=[];
 for(let i=0;i+2<rows.length;i++){
  const r=rows[i];if(r.rails.length||!r.air||r.g.length!==2||r.read<165)continue;
  const y=r.g.find(j=>j.n.kind==='tap'&&j.n.isEx&&width(j)>=3&&Math.abs(j.x-8)>2.45);
  if(!y)continue;
  const compass=airs.filter(j=>Math.abs(j.t-r.t)<.1&&j.n.kind==='air'&&j.n.airDir?.startsWith('up'));
  for(const hint of compass){
   const clap=r.g.find(j=>j.n.kind==='tap'&&Math.abs(j.x-hint.x)<1);
   if(!clap)continue;
   const shot=r.g.find(j=>j!==clap),s=clap.x>8?1:-1;
   if((clap.x-shot.x)*s<5||!['tap','flick'].includes(shot.n.kind))continue;
   if(hint.n.airDir!==(s>0?'upleft':'upright'))continue;
   const seq=[shot];let b=i+1,rail;
   for(;b<rows.length;b++){
     const step=rows[b],q=step.g[0],last=seq.at(-1);
     if(step.t>r.t+r.read||step.g.length!==1||step.t-last.t>107||step.rails.length||q.duet)break;
     if(q.n.kind==='slide'&&q.n.endMs-q.t>=135&&s*(q.x-8)>=1.9&&Math.abs(q.x-last.x)<=5.3){rail=q;break}
     if(q.n.kind!=='flick'||s*(q.x-last.x)<.55||s*(q.x-last.x)>5.25)break;
     seq.push(q);
   }
   if(!rail||seq.filter(j=>j.n.kind==='flick').length<2||seq.some(j=>j.duet)||clap.duet)continue;
   const owner=s>0?'L':'R',partner=s>0?'R':'L';
   out.push({r,b,rail,clap,seq,owner,partner,s,hint});i=b;break;
  }
 }
 return out;
}