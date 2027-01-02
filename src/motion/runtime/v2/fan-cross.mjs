// A fan of narrow rails traverses the board during the reset of the
// free arm. A visible fresh head at the departed edge cues the crossover.
// Reversing the rail does not imply reversing the hand. No support for
// ordinary parallel translation, an isolated excursion, or crossing art.
const frame=ms=>Math.floor(ms*.12+1e-6);
const mid=n=>(n.l+n.r+1)*.5;
const clip=x=>Math.max(0,Math.min(1,x));
const smooth=x=>clip(x)**2*(3-2*clip(x));
function band(t,k,x,z){
  t.ribbon??=new Array(t.n);
  t.ribbon[k]={x,z};
  t.center[k]=0;
}
function actual(n,t){
 let i=n.nodes.length-1;
 while(i>0&&n.nodes[i].ms>t)i--;
 const a=n.nodes[i],b=n.nodes[i+1]||a,u=b===a?0:clip((t-a.ms)/Math.max(.005,b.ms-a.ms));
 return [a.l+(b.l-a.l)*u,a.r+1+(b.r-a.r)*u];
}
function stage(start,end,rails,lead,high,info) {
 const first=frame(start),last=frame(end),s=lead.s;
 const pivot=first+6,dist=last-first,stays=[],world=x=>s<0?x:16-x;
 // Inspect only the committed leg. A blocked path never displaces a
 // separate TAP, another ground job, a hazard detour or an AIR lock.
 for(let k=first;k<last;k++){
    if([lead,high].some(t=>t.reserved[k]||t.holdArm[k]||t.ribbon?.[k]||
       t.slots[k].some(c=>c.hazard||(!rails.includes(c.j)&&!(k<pivot&&t===high)))))return false;
    const ms=k/.12,u=clip((ms-start)/(end-start)),p=Math.max(2.25,Math.min(13.75,2+12*u));
    const dots=[2,1.02,0,-1.02,-2].map(d=>world(p+d));
    const sheet={mode:'spread',ds:[0,1,2,3,4],dots,rock:0,rigid:true};
    const slots=[];
    for(const j of rails){
      if(k>j.stop)continue;
      const [l,r]=actual(j.n,ms);
      if(!dots.some(q=>q>=l+.04&&q<=r-.04))return false;
      slots.push({j,x:(l+r)/2,l:l+.14,r:r-.14,kind:'slide',on:false,bar:true,
           flick:false,sheet,role:j.role,crossBand:true});
    }
    stays.push({x:world(p)+s*.26,slots});
 }
 for(let k=first;k<last;k++){
    const {x,slots}=stays[k-first];
    band(lead,k,x,slots.length?0:.145);
    lead.slots[k]=slots;lead.ground[k]=+!!slots.length;
    if(k<pivot)continue;
    const u=(k-pivot)/(last-pivot);
    // Rise above the travelling palm, then approach the entry edge
    // from above. The terminal target is a wrist, not a sensor centre.
    const p=13.25+(1.38-13.25)*(.38*u+.62*smooth(u));
    const lift=1.96*Math.min(smooth((k-pivot+1)/8),smooth((last-k)/9));
    band(high,k,world(p),lift);
    high.slots[k]=[];high.ground[k]=0;
 }
 info.fanCrosses=(info.fanCrosses??0)+1;
 info.guidedRails+=rails.length;
 info.guidedLegs++;info.guidedCrosses++;
 return true;
}
export function fanCross(tracks,jobs,airs,info) {
 // A trailing narrow head is known before the plan starts. Its later
 // stroke membership, predicted hand and future score are not read.
 const bars=new Map();
 for(const j of jobs)if(j.n.kind==='slide'&&j.n.nodes?.length>=4){
   const k=frame(j.n.endMs);
   if(!bars.has(k))bars.set(k,[]);
   bars.get(k).push(j);
 }
 if(!bars.size)return;
 for(let i=1;i<jobs.length;i++){
   const target=jobs[i],t=target.t,n=target.n;
   if(n.kind!=='tap'||Math.abs(mid(n)-8)<6.25||n.r-n.l>2||t-jobs[i-1].t<244)continue;
   const rails=bars.get(target.k);
   if(!rails||rails.length<2||rails.length>6)continue;
   const side=mid(n)<8?'L':'R',lead=tracks[side],high=tracks[side==='L'?'R':'L'];
   const s=lead.s,start=jobs[i-1].t,delta=t-start;
   if(delta>390||Math.min(target.read,...rails.map(j=>j.read))<delta+18||
      rails.some(j=>Math.abs(j.n.endMs-t)>2||j.t>start-110||
         Math.abs(j.t-rails[0].t)>1||s*(mid(j.n.nodes.at(-1))-8)>-4.9))continue;
   if(airs.some(a=>a.t<=t&&Math.max(a.t+150,a.sustain?a.n.endMs+35:0)>=start))continue;
   let b=i-1;while(b>0&&jobs[b-1].t===start)b--;
   const accents=jobs.slice(b,i);
   if(accents.some(j=>s*(mid(j.n)-8)>-1.4||!['flick','tap'].includes(j.n.kind))||
      !accents.some(j=>j.n.kind==='flick'))continue;
   if(rails.some(j=>{const a=actual(j.n,start);return s*((a[0]+a[1])*.5-8)<4.9}))continue;
   stage(start,t,rails,lead,high,info);
 }
}
