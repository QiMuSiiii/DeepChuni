// Signed AIR takeoffs and landings. Decide whether an arm can leave
// its support and land, rather than measuring distance from lane 8 alone.
import {spanAt} from './group-planner.mjs';
const {abs,min,max,sign}=Math;
const side=x=>x<8?'L':'R',other=h=>h==='L'?'R':'L';
const frame=t=>Math.floor(t*.12+1e-6);
const clip=(v,a,b)=>max(a,min(b,v));
const dir=e=>e?.n.airDir?.endsWith('left')?-1:e?.n.airDir?.endsWith('right')?1:0;
const tap=j=>j.n.kind==='tap',flick=j=>j.n.kind==='flick';
const rail=j=>j.n.kind==='slide'||j.n.kind==='hold';
const down=v=>v.n.airDir?.startsWith('down'),up=v=>v.n.airDir?.startsWith('up');
const width=j=>j.n.r+1-j.n.l;
const range=(js,t,cut)=>{
 let l=0,r=16;
 for(const j of js){
   const s=spanAt(j.n,t,cut);
   l=max(l,s[0]);r=min(r,s[1]);
 }
 return [l,r,(l+r)/2];
};
const compact=js=>js.length>0&&js.length<=3&&js.every((v,i)=>tap(v)&&(!i||v.n.l-js[i-1].n.r<=1.34))&&
 (js.length<3||js.at(-1).n.l-js[0].n.r<4.7)&&js.at(-1).n.r+1-js[0].n.l<=9.1;
const centre=a=>(a[0].n.l+a.at(-1).n.r+1)*.5;
const matches=(e,js)=>js.some(v=>v.n.l<=e.x&&v.n.r+1>=e.x);
const free=js=>js.every(v=>!v.fixed&&!v.stroke&&!v.fork&&!v.airSeat);
const add=(q,k)=>q[k]=(q[k]||0)+1;
function taps(js,h,fix){
 for(const u of js){
   fix(u,h,'touchdown');u.beat=js.length>2?'palm':'join';u.palmAt=u.x;
 }
}
function reserve(s,h,t,end,tag){
 const a=s.airSeat??={owner:h,from:frame(t),to:frame(end),stage:tag};
 if(a.owner!==h)return;
 a.to=max(frame(end),a.to);
 if(t===s.t)s.h=s.entry.hand=h;
}
// The arrow and the sliding rail go in opposite directions. Keep the
// support on the rail even when takeoff is on an ending hold, or the
// new rail is co-located with its EX. Commit when the landing is visible.
function toward(rows,q,fix,air){
 for(let i=0;i+1<rows.length;i++){
   const r=rows[i],a=r.as[0],d=dir(a),t=r.t;
   if(!d||!up(a)||a.read<125||r.rubbingHand||r.as.some(v=>v.fixed||!up(v)||v.sustain||v.spring||dir(v)!==d))continue;
   const start=r.as.reduce((s,v)=>s+v.x,0)/r.as.length;
   if(d*(start-8)>-1.05)continue;
   // A pair of held accents can be struck by the arm that has just
   // crossed. Keep its actual owner on the release, even on the far side.
   const prev=rows[i-1];
   const release=prev?.js.length===2&&prev.js.every(z=>z.airSeat?.stage==='closingPair'&&
     z.airSeat.owner===prev.js[0].airSeat.owner&&abs(t-z.n.endMs)<1.5&&matches(a,prev.js));
   const h=release?prev.js[0].airSeat.owner:(d>0?'L':'R'),b=other(h),cut=t+min(a.read,592);
   const active=[...r.held,...r.js.filter(rail)].filter(j=>j.n.endMs>=t+105);
   if(!active.length||active.length>4||r.held.some(u=>!active.includes(u))||
      active.some(j=>j.fixed||j.fork||j.airSeat&&j.airSeat.owner!==b||j.stroke||j.flow==='carry'))continue;
   const [left,right,x0]=range(active,t,cut);
   if(right-left<1||d*(x0-start)<1.78)continue;
   const parallel=[],head=[];
   for(const z of r.js){
     if(active.includes(z))continue;
     if(!tap(z)){head.push(z);continue}
     if(r.as.some(v=>z.n.l<=v.x&&z.n.r+1>=v.x))head.push(z);
     else parallel.push(z);
   }
   if((head.length&&(!compact(head)||!free(head)))||parallel.some(v=>v.fixed||!tap(v)||v.n.l>x0||v.n.r+1<x0)||
      !head.length&&r.js.length===0&&active.length>1&&right-left>9)continue;
   let target=null,js,extra=[];
   for(let j=i+1;j<rows.length;j++){
     const u=rows[j],gap=u.t-t;
     if(u.t>cut||u.rubbingHand||gap>592)break;
     if(!u.js.length){
       if(u.as.some(v=>!up(v)||dir(v)!==d)||gap>70)break;
       continue;
     }
     if(gap<122||u.as.some(f=>f.spring||f.sustain||f.fixed)||!free(u.js))break;
     js=u.js.filter(v=>!rail(v));extra=u.js.filter(rail);
     if(js.length?(!compact(js)&&!(js.length===1&&flick(js[0]))):extra.length!==1)break;
     if(extra.length>1||js.length&&extra.length&&!js.some(v=>v.n.l===extra[0].n.l&&v.n.r===extra[0].n.r))break;
     if(!js.length){js=extra;extra=[]}
     if(u.as.some(v=>!matches(v,js)))break;
     target=u;break;
   }
   if(!target)continue;
   const end=target.t,dt=end-t,x=centre(js),[lo,hi,y]=range(active,end,cut);
   if(active.some(j=>j.n.endMs<end-3)||d*(x-start)<4.2||d*(x-8)<1||d*(x-y)<2.14||
     abs(x-start)/dt>.079||hi-lo<.91||active.some(j=>j.airSeat&&j.airSeat.owner!==b))continue;
   // Exclude two lines which separate mid-flight. A simultaneous
   // parallel translation cannot produce a reversal of loaded wrists.
   if(active.length>1){
     let pin=true;
     for(let g=t;g<=end;g+=16.65){const [l,r]=range(active,g,cut);if(r-l<.78){pin=false;break}}
     if(!pin)continue;
   }
   if(rail(js[0])&&js[0].n.endMs>cut&&min(...active.map(j=>j.n.endMs))>end+100&&target.as.length)continue;
   if(flick(js[0])&&target.as.some(up))continue;
   let finish=min(cut,end+146,...active.map(j=>j.n.endMs));
   const j=rows.indexOf(target,i+1);
   if(rows[j+1]?.t<=finish)finish=max(end+24,rows[j+1].t-34);
   for(const v of r.as){air(v,h);v.guided=true}
   for(const v of target.as)air(v,h);
   for(const z of [...active,...parallel])reserve(z,b,t,finish,'arrow');
   for(const z of parallel)fix(z,b,'railJoin');
   if(head.length)taps(head,h,fix);
   const lead=js[0];
   if(tap(lead))taps(js,h,fix);
   else if(flick(lead)){lead.flightHand=h;lead.fromRelay=h;lead.h=lead.entry.hand=h}
   else {lead.h=lead.entry.hand=h;reserve(lead,h,end,min(cut,end+108,lead.n.endMs),'landing')}
   if(extra.length){
     for(const z of [...extra,...js])reserve(z,h,end,min(cut,end+108,z.n.endMs>end?z.n.endMs:end+25),'landing');
   }
   lead.airLaunch={k:frame(t),x,dir:d};
   add(q,'guidedLandings');
   // Observe the current exit of the supporting palm before committing
   // to a two-key answer. A pair of grips can stay crossed through the
   // next strike when the old support still occupies the opposite edge.
   const follow=rows[j+1],vis=end+min(328,lead.read);
   if(active.length===1&&compact(js)&&!extra.length&&follow?.t<=vis&&follow.t-end>=112&&
      !follow.as.length&&follow.js.length===2&&free(follow.js)&&
      follow.js[1].n.l===follow.js[0].n.r+1&&active[0].n.endMs>=follow.t-1){
     const k=follow.t,source=active[0],old=range(active,k,vis)[2];
     const held=follow.js.every(z=>z.n.kind==='hold'&&z.n.endMs-k>=96&&abs(z.n.endMs-follow.js[0].n.endMs)<1.4);
     const band=follow.js.find(z=>z.n.kind==='slide'),pad=follow.js.find(tap);
     const seam=follow.js[1].n.l;
     if(held&&abs(source.n.endMs-k)<2&&d*(seam-old)>5.8&&abs(seam-x)<2.2){
       reserve(source,b,k-2,k,'arrow');
       for(const v of follow.js)reserve(v,h,k,min(v.n.endMs,k+min(v.read,436)),'closingPair');
       add(q,'heldExit');
     }else if(band&&pad&&abs(band.n.endMs-source.n.endMs)<2&&band.n.endMs>k+82&&
       d*(band.x-old)>6.5&&abs(seam-x)<2.25&&width(band)>=2&&width(pad)>=2){
       const until=min(band.n.endMs,k+min(430,band.read));
       reserve(source,b,k-2,until,'arrow');
       reserve(band,h,k,until,'returnRail');reserve(pad,h,k,k+25,'returnRail');
       // At a clean two-FLICK exit, the two wrists are already
       // lined up, even when their order is reversed.
       const rim=rows[j+2];
       if(rim&&rim.t<=until+1&&abs(rim.t-band.n.endMs)<1.1&&rim.js.length===2&&
          free(rim.js)&&rim.js.every(flick)&&rim.as.every(v=>!v.fixed&&!v.sustain&&!v.spring&&up(v))){
         const bounds=[source,band].map(z=>range([z],rim.t,until)[2]);
         const near=bounds.map(x=>rim.js.find(u=>abs(u.x-x)<=2.3));
         if(near.every(Boolean)&&near[0]!==near[1]&&abs(bounds[0]-bounds[1])>=5.2){
           for(let a=0;a<2;a++){
             const wrist=a?h:b,u=near[a];
             fix(u,wrist,'railExit');u.groundSwipe=true;
             for(const v of rim.as)if(abs(v.x-u.x)<3.2)air(v,wrist);
           }
         }
       }
       add(q,'railExit');
     }
   }
   // No inference about a new phrase. Only extend on visible,
   // compatible satellite taps while the same hand holds the ribbon.
   let prior=target;
   for(let k=j+1;k<rows.length;k++){
     const g=rows[k];
     if(extra.length||!tap(lead)||target.as.length||g.t>cut||g.t>=min(...active.map(v=>v.n.endMs))-5||
        g.as.length||g.t-prior.t<82||g.t-prior.t>312||!compact(g.js)||!free(g.js))break;
     const [l,v,body]=range(active,g.t,cut),pos=centre(g.js);
     if(v-l<1||abs(pos-x)>2.65||d*(pos-body)<2)break;
     taps(g.js,h,fix);
     for(const z of active)reserve(z,b,t,min(cut,g.t+97,z.n.endMs),'arrow');
     prior=g;add(q,'satellites');
   }
 }
}
// Symmetric, unambiguous opposing AIR cues on separate pads. Require
// both hands to have enough time to rise or approach the next contact.
function pairs(rows,q,fix,air){
 for(let i=0;i<rows.length;i++){
   const r=rows[i],a=r.as[0],p=rows[i+1];
   if(!a||a.read<145||r.as.length<2||r.as.some(v=>v.fixed||v.sustain||v.spring||!dir(v)||down(v)!==down(a))||
      r.held.length||r.js.length<2||r.rubbingHand||!free(r.js))continue;
   if(up(a)&&p?.t<r.t+141||down(a)&&rows[i-1]?.t>r.t-141)continue;
   const l=r.js.filter(j=>j.x<8),b=r.js.filter(j=>j.x>=8);
   if(!compact(l)||!compact(b)||centre(b)-centre(l)<4.25)continue;
   const lx=r.as.filter(v=>matches(v,l)),rx=r.as.filter(v=>matches(v,b));
   if(!lx.length||!rx.length||lx.length+rx.length!==r.as.length||
      lx.some(v=>dir(v)!==dir(lx[0]))||rx.some(v=>dir(v)===dir(lx[0])))continue;
   taps(l,'L',fix);taps(b,'R',fix);
   for(const v of lx)air(v,'L');for(const v of rx)air(v,'R');
   add(q,'airPairs');
 }
}
export function destinations(rows,q,fix,air,stage){
 if(stage==='opposite'){pairs(rows,q,fix,air);clearFlank(rows,q,fix);outerSeat(rows,q,fix);sideSupport(rows,q,fix,air)}
 else toward(rows,q,fix,air);
}

// Anchor the direction to the signed movement of the *fitted* wrist.
// Guide the free portion only. Never move a loaded pad or alter height,
// sensor state, mine logic or a rail. Different hands may fly oppositely.
export function finishDirections(tracks,airs,info,preview){
 if(preview<14)return;
 const cues=new Map();
 for(const v of airs){
   const d=dir(v);
   if(!d||v.n.kind!=='air'||v.spring||!v.h)continue;
   const k=frame(v.t),fall=down(v),key=(k*2+Number(fall))*2+Number(v.h==='L');
   const existing=cues.get(key);
   if(existing){if(existing.d!==d)existing.d=0;continue}
   cues.set(key,{k,d,fall,h:v.h});
 }
 const smooth=x=>{const t=clip(x,0,1);return t*t*(3-2*t)};
 for(const h of ['L','R']){
   const tr=tracks[h],otherArm=tracks[other(h)],n=tr.n,x=tr.x;
   const delta=new Float32Array(n);
   for(const c of cues.values()){
     if(c.h!==h||!c.d)continue;
     const {k,d,fall}=c,s=fall?-1:1,mid=k+s*12;
     if(mid<2||mid+2>=n||tr.ground[mid]||tr.ribbon?.[mid])continue;
     const distance=s*d*(x[mid]-x[k]);
     if(distance>=.89||distance< -4.6)continue;
     // Reserve a crest over a loaded opposite hand. A short re-attack
     // without vertical clearance remains an unfulfilled cue in the audit.
     const maxLen=min(21,fall?preview:22);
     let last=0;
     for(let j=3;j<=maxLen;j++){
       const f=k+s*j;
       if(f<1||f>=n-1||tr.ground[f]||tr.ribbon?.[f])break;
       last=j;
     }
     if(last<12)continue;
     const effort=min(4.1,.99-distance);
     for(let j=1;j<=last;j++){
       const i=k+s*j;
       if(tr.ground[i]||tr.ribbon?.[i])continue;
       const arm=smooth((tr.z[i]-.06)/.85);
       const w=smooth(j/11)*(j<=12?1:smooth((last+1-j)/max(1,last-11)));
       let adjust=d*s*effort*arm*w;
       const cross=tr.s*(x[i]+adjust-otherArm.x[i]);
       if(cross<.68&&abs(tr.z[i]-otherArm.z[i])<1.05&&adjust*tr.s<0)
         adjust*=smooth(abs(tr.z[i]-otherArm.z[i])/1.1);
       if(abs(adjust)>abs(delta[i]))delta[i]=adjust;
     }
     add(info,'directedArcs');
   }
   // Limit the added velocity in both directions through true zeroes.
   // Never ease through ground contact or add a one-frame jump.
   for(let k=1;k<n;k++)if(delta[k]){
     const a=sign(delta[k]),last=a*delta[k-1];
     delta[k]=a*min(abs(delta[k]),max(0,last)+.235);
   }
   for(let k=n-2;k>=0;k--)if(delta[k]){
     const a=sign(delta[k]),next=a*delta[k+1];
     delta[k]=a*min(abs(delta[k]),max(0,next)+.235);
   }
   for(let k=0;k<n;k++)if(delta[k]&&!tr.ground[k]&&!tr.ribbon?.[k])
     x[k]=clip(x[k]+delta[k],.55,15.45);
 }
}

// A stationary, narrow ribbon sits inside a much wider FLICK. Hold its
// slow envelope with one pad. Slide out through the clear margin with
// the other, instead of fitting both actions above one electrode.
function clearFlank(rows,q,fix){
 for(const r of rows){
   if(r.held.length!==1||r.as.length||r.js.length!==1)continue;
   const a=r.js[0],s=r.held[0],t=a.t;
   if(!flick(a)||a.fixed||a.stroke||width(a)<11||s.n.kind!=='slide'||s.fixed||s.airSeat||
      s.n.endMs-t<87||s.t+90>t||a.read<112||!s.n.nodes?.length)continue;
   const points=s.n.nodes.filter(v=>v.ms>=t-77&&v.ms<=t+88);
   if(points.length<6)continue;
   const l=min(...points.map(p=>p.l)),v=max(...points.map(p=>p.r+1)),x=(l+v)*.5;
   if(abs(x-8)>2.1||v-l>5.75)continue;
   const other=s.h,b=other==='L'?'R':'L',d=b==='L'?-1:1;
   const dist=d<0?l-a.n.l:a.n.r+1-v;
   if(dist<4.25)continue;
   reserve(s,other,t,t+71,'ripple');
   s.airSeat.centre=x;
   fix(a,b,'clearSwipe');a.exitPair=true;
   a.coast={from:x+d*3.48,dx:d*2.68,leader:true};
   add(q,'clearSwipe');
 }
}
// Keep a broad, static base and the moving outer ribbon in one hand
// when a tap stream answers inside it. Use only their shared safe region.
function outerSeat(rows,q,fix){
 for(let i=0;i+2<rows.length;i++){
   const r=rows[i],s=r.js[0],base=r.held[0];
   if(!s||r.js.length!==1||r.held.length!==1||r.as.length||s.n.kind!=='slide'||s.airSeat||s.fixed||
      base.n.kind!=='hold'||width(base)<15.8||base.fixed||base.airSeat||width(s)<3.8||
      abs(s.x-8)<4.2||s.read<148||s.n.endMs-r.t<205)continue;
   const t=s.t,end=min(s.n.endMs,base.n.endMs),d=sign(s.x-8),b=side(s.x);
   const left=rows[i+1],next=rows[i+2],cut=t+min(s.read,352);
   if(next.t>cut||left.t-t>126||next.t-left.t>104||next.t>=end||
      [left,next].some(r=>r.js.length!==1||!tap(r.js[0])||r.js[0].fixed||r.as.length))continue;
   if(d*(s.x-left.js[0].x)<2.85||d*(left.js[0].x-next.js[0].x)<1.25)continue;
   let stop=t;
   for(let y=i+1;y<rows.length;y++){
     const u=rows[y],a=u.js[0];
     if(u.t>end-6||u.t-stop>138||u.js.length!==1||u.as.length||!tap(a)||a.fixed||d*(s.x-a.x)<2.8||
        u.held.length!==2||a.stroke)break;
     const safe=spanAt(s.n,u.t,u.t+a.read);
     if(s.x<safe[0]+.44||s.x>=safe[1]-.44)break;
     taps([a],other(b),fix);stop=u.t;
   }
   if(stop>t){
     for(const z of [base,s]){reserve(z,b,t,min(stop+86,end),'margin');z.airSeat.centre=s.x}
     add(q,'outerLanes');
   }
 }
}

// A broad fan can open on one side while the free arm follows a chain
// of AIR actions on the other. Keep the entire near-side fan grounded.
function sideSupport(rows,q,fix,air){
 for(const r of rows){
   if(r.held.length<3||!r.js.length||r.as.length>5||r.rubbingHand)continue;
   const a=r.held[0];
   if(a.read===Infinity||a.n.kind!=='slide'||width(a)<6.7||abs(a.x-8)<3.2||
     r.held.some(j=>j.n.kind!=='slide'||j.t!==a.t||j.n.l!==a.n.l||j.n.r!==a.n.r)||
     r.js.some(j=>j.stroke||j.fixed||j.airSeat)||r.as.some(v=>v.spring||v.fixed))continue;
   const h=other(side(a.x)),d=h==='L'?-1:1;
   const s=r.js[0];
   if(flick(s)&&width(s)>=11&&r.js.length===1){
      fix(s,h,'clearSwipe');s.exitPair=true;s.coast={from:8+d*2.18,dx:d*2.66,leader:true};
   }else if(compact(r.js)&&d*(centre(r.js)-8)>1.2)taps(r.js,h,fix);
   else continue;
   for(const v of r.as)air(v,h);
   add(q,'sideSupport');
 }
}
