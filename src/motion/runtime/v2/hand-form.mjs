// One force envelope per grasp. The fingertips have separate bone chains, but
// there is no independent scheduling or finger choice inside a coupled shot.
import {compactFit} from './compact-fit.mjs';
import {anchorForm} from './anchored-scrub.mjs';
import {protectedSwipe} from './hand-corridor.mjs';
import {U_ROOT,ABD_CAP} from './digit-ik.mjs';
const clamp=(x,l,r)=>Math.max(l,Math.min(r,x));
const modes={spread:2,sustainRub:2,brace:1,anchor:1,join:1,glide:1,flick:1,beat:1,palm:2,red:3,brush:3,return:3,stair:3,rub:4,precision:5};
export const forms={fixedBrace:'定掌守条',press:'独立指压',counter:'双手对切',brace:'并指守外沿',anchor:'拇指守条',sustainRub:'整掌贴板慢搓',spread:'整掌守条',join:'并指拍',glide:'并指随条',flick:'并指滑',beat:'接拍',palm:'整掌拍',
  brush:'并指折返滑',red:'并指红滑',return:'并指折返',stair:'并指扫',rub:'锁手搓',precision:'精度拨',split:'分指'};
const names={spread:'掌',sustainRub:'贴',brace:'沿',anchor:'守',join:'并',glide:'随',flick:'滑',beat:'拍',palm:'掌',brush:'折滑',red:'红滑',return:'折返',stair:'扫',rub:'搓',precision:'拨',split:'分'};
function mark(j,h,id,mode,ds,primary){
 const main=h+(primary+1),ids=ds.map(i=>h+(i+1)),e=j.entry;
 const badge=h+names[mode];
 Object.assign(e,{hand:h,fingers:ids,strikes:ids,primaryFinger:main,isMultiFinger:ds.length>1,
   arch:!!j.arch,gestureId:'g'+id,actionId:id,actionType:modes[mode]??0,control:mode,coordinated:true,
   badgeText:badge,shortBadge:badge,gestures:[{id:'g'+id,role:e.role,hand:h,control:mode}]});
 j.digit=primary;j.control=mode;
}
function grasp(cells,s){
 const first=cells[0],j=first.j;
 // Do not turn an obligatory independent sustain into a released chord.
 if(cells.some(c=>c.bar||c.flick||c.j.sweep||c.j.rail||c.j.coast||c.j.t!==j.t))return;
 const last=cells.at(-1);
 const single=cells.length===1;
 const gap=last.l-first.r;
 if(single&&(!j.beat||j.beat==='beat'&&first.r-first.l<1.1))return;
 if(cells.length>4||gap>4.25)return;
 const mode=cells.length>2||j.beat==='palm'||gap>.95?'palm':j.beat==='beat'?'beat':'join';
 let x=single?j.palmAt??(first.l+first.r)/2:(first.r+last.l)/2;
 if(single)x=clamp(x,first.l+.39,first.r-.39);
 // A palm strike has a natural fan, with no individual rhythm or recoil.
 let ds,dots;
 if(mode==='palm'){
   const large=gap>3.12;
   ds=large?[0,1,2,3,4]:[1,2,3,4];
   const d=Math.max(1.12,gap/2+.05);
   dots=ds.map((_,i)=>x+s*(2*i/(ds.length-1)-1)*d);
   // Where an intervening key is imminent, a flat palm would strike it
   // early. Keep one synchronous shot with the middle of the hand raised.
   if(j.arch&&cells.length===2&&gap>=1.3&&d<2.0){
     ds=[0,1,4];dots=[x-s*(d+.37),x-s*d,x+s*d];
   }
 }else{
   ds=[1,2];const d=clamp(gap*.5+.075,.265,.6);
   dots=[x-s*d,x+s*d];
 }
 if(cells.some(c=>!dots.some(p=>p>=c.l-.09&&p<=c.r+.09)))return;
 return {mode,ds,dots,rigid:true};
}
function shape(cells,s,k){
 const c=cells[0],j=c.j;
 if(c.sheet&&cells.every(q=>q.sheet===c.sheet))return c.sheet;
 if(j.exitPair&&cells.length===1){
   const x=clamp(c.x,.58,15.42);
   return {mode:'flick',ds:[2,3],dots:[x-s*.255,x+s*.255],deck:.67,rigid:true,drive:.12};
 }
 if(c.duet&&cells.length===1)return {mode:c.kind==='tap'?'join':'glide',ds:[1,2],dots:[c.x-s*.275,c.x+s*.275],rigid:true};
 const slide=anchorForm(cells,s,k)??protectedSwipe(cells,s,k);
 if(slide)return slide;
 if(j.stroke&&cells.length===1){
   const mode=j.stroke.mode;
   if(j.stroke.coupled){
     const x=clamp(c.x,.565,15.435),d=j.stroke.shortFan?.354:.252;
     return {mode,ds:[2,3],dots:[x-s*d,x+s*d],rigid:true,drive:.082,deck:s<0?.382:.614};
   }
   if(mode==='red'||mode==='rub'||mode==='brush'){
     const x=clamp(c.x,.565,15.435),d=mode==='red'?.242:.28;
     return {mode,ds:[1,2],dots:[x-s*d,x+s*d],rigid:true,drive:j.flow==='outward'?.065:j.flow==='accent'&&j.step===0&&j.n.r-j.n.l>=2?.39:undefined};
   }
   // Joined fingers share the pressure, row and lateral velocity.
   // The middle/ring pair stays centred at both physical edges.
   const x=clamp(c.x,.58,15.42),d=.21;
   return {mode,ds:[2,3],dots:[x-s*d,x+s*d],deck:j.stroke.deck,rigid:true};
 }
 if(cells.length===1&&c.flick&&!j.sweep&&!j.coast&&!j.rail){
   j.precision=false;
   // A compact pair moves across the sensor as a single blade.
   const x=clamp(c.x,.59,15.41);
   const ds=j.compactPair??=(s*(x-8)>3.6?[2,3]:[1,2]);
   return {mode:'flick',ds,dots:[x-s*.245,x+s*.245],rigid:true};
 }
 if(cells.length===1&&j.n.kind==='slide'&&j.n.r-j.n.l>=3&&!j.fork&&!j.rail&&!j.sweep&&
    !c.seat&&!c.wave&&!c.open&&!c.mixed&&!c.merged&&!c.flow&&c.r-c.l>=2.5){
   return {mode:'glide',ds:[1,2],flex:true};
 }
 return grasp(cells,s);
}
function corridor(form,s){
 let l=.55,r=15.45,mean=0;
 for(let i=0;i<form.ds.length;i++){
   const d=form.ds[i],root=form.dots[i]-s*U_ROOT[d];
   l=Math.max(l,root-ABD_CAP[d]+.03);
   r=Math.min(r,root+ABD_CAP[d]-.03);
   mean+=root;
 }
 if(r<l)return null;
 const x=clamp(mean/form.ds.length,l,r);
 return {l,r,x};
}
export function fitForms(tracks,info) {
 info.forms={};info.formDrop=0;
 for(const tr of [tracks.L,tracks.R]){
   const arr=tr.forms=new Array(tr.n);
   for(let k=0;k<tr.n;k++){
     const cells=tr.slots[k];
     if(!cells.length)continue;
     if(cells.length===2&&cells[1].l-cells[0].r>1.3&&cells[0].on){
       const u=cells[0].j;
       for(let i=Math.ceil(cells[0].r);i<Math.floor(cells[1].l);i++)if(cells[0].hazard&(1<<i))u.arch=true;
       const reach=Math.min(11,Math.floor(.12*u.read));
       for(let f=k+1;f<=Math.min(k+reach,tr.n-1);f++){
         if(tr.slots[f].some(c=>c.on&&c.x>cells[0].r&&c.x<cells[1].l)){u.arch=true;break}
       }
     }
     const v=shape(cells,tr.s,k);
     if(!v)continue;
     const j=cells[0].j;
     v.unit=v.heldUnit??(v.blade?(v.blade.j.stroke?.id??v.blade.j.n.id+1):j.stroke?.id??(Math.min(...cells.map(c=>c.j.n.id))+1));
     if(!v.flex){
       const bound=corridor(v,tr.s);
       if(!bound){info.formDrop++;continue}
       Object.assign(v,bound);
     }
     arr[k]=v;
   }
   compactFit(tr);
   // Limit the rigid drive to uninterrupted movements. Do not pull the
   // knuckles away from a chord while its outer key is still held.
   if(info.followFlow)for(let k=0;k<arr.length;k++){
     const f=arr[k];if(f?.mode!=='flick'||f.blade)continue;
     const j=tr.slots[k][0].j;
     if(k!==j.k||j.read<130||j.stop>k+7||j.stop<=k||j.precision)continue;
     let clean=true;
     for(let u=Math.max(0,k-6);u<=Math.min(tr.n-1,j.stop+6);u++){
       if(u>=k&&u<=j.stop){
         if(arr[u]?.mode!=='flick'||arr[u]?.unit!==f.unit||tr.slots[u].length!==1){clean=false;break}
       }else if(tr.slots[u].length){clean=false;break}
     }
     if(clean)for(let u=k;u<=j.stop;u++)arr[u].drive=.052;
   }
 }
}
export function driveForm(tr,k,info){
 const f=tr.forms?.[k];
 if(!f)return false;
 const {h,s,pads}=tr,cells=tr.slots[k],j=cells[0].j,mode=f.mode;
 if(f.flex){
   // A wide ribbon accepts a relaxed pair only if both fit in the available
   // strip and neither has to stretch. Avoid opening a second motor.
   const c=cells[0],last=pads[1][k-1];
   const low=Math.max(c.l+.31,tr.x[k]-s*.68-.7);
   const high=Math.min(c.r-.31,tr.x[k]-s*.68+.7);
   if(low>high)return false;
   const x=last?.j===j&&last.control==='glide'?clamp(last.x+s*.265+(c.gliding??0),low,high):
     clamp(tr.x[k]-s*.68,low,high);
   f.dots=[x-s*.265,x+s*.265];
 }
 if(f.rim){
   const rail=f.rim.j;
   // The two pads of each contact share a motor command. The outer pair
   // stays down during the entire local beat, even after the inner pair lifts.
   for(let q=0;q<f.ds.length;q++){
     const d=f.ds[q],press=d<3,act=press?f.tap.j:rail;
     const v=[0,.424,.384,.473,.652][d];
     pads[d][k]={j:act,x:f.dots[q],v,row:+(v>.5),head:null,
         control:press?'join':'brace',unit:act.n.id+1};
   }
   if(f.rim.on){mark(rail,h,rail.n.id+1,'brace',[3,4],3);rail.row=0}
   if(f.tap?.on){
     const act=f.tap.j;
     mark(act,h,act.n.id+1,'join',[1,2],1);act.row=0;
   }
   info.forms.brace=(info.forms.brace??0)+ +(tr.forms[k-1]?.mode!=='brace');
   return true;
 }
 if(f.edgeBrace){
   const anchor=f.edgeBrace.j;
   for(let q=0;q<f.ds.length;q++){
     const i=f.ds[q],hold=q<f.rests,b=hold?anchor:f.tap.j;
     const v=i===0?.77:hold?.66:i===4?.58:.376;
     pads[i][k]={j:b,x:f.dots[q],v,row:+(v>.5),head:null,control:hold?'anchor':'join',unit:b.n.id+1};
   }
   if(f.tap?.on){
     const job=f.tap.j;
     mark(job,h,job.n.id+1,'join',f.ds.slice(f.rests),f.ds[f.rests]);job.row=0;
   }
   info.forms.anchor=(info.forms.anchor??0)+ +(!tr.forms[k-1]?.edgeBrace);
   return true;
 }
 if(f.anchor){
   const anchor=f.anchor.j,unit=anchor.n.id+1;
   pads[0][k]={j:anchor,x:f.dots[0],row:1,v:.757,head:null,control:'anchor',unit};
   for(const c of cells)if(c.kind==='slide'&&c.on){
     mark(c.j,h,unit,'anchor',[0],0);c.j.row=1;
   }
   if(f.tap){
     const a=f.tap.j,key=a.n.id+1;
     for(let q=1;q<f.ds.length;q++){
       const i=f.ds[q];
       pads[i][k]={j:a,x:f.dots[q],row:0,v:.409,head:null,control:'join',unit:key};
     }
     if(f.tap.on){mark(a,h,key,'join',f.ds.slice(1),f.ds[1]);a.row=0}
   }
   return true;
 }
 if(f.rock!=null){
   tr.rock??=new Float32Array(tr.n);
   tr.rock[k]=f.rock;
   const rails=cells.filter(c=>c.kind==='slide');
   const anchor=rails[0].j,unit=anchor.n.id+1;
   const depth=[.766,.467,.416,.495,.682];
   for(let a=0;a<f.ds.length;a++){
     const i=f.ds[a],x=f.dots[a];
     if(f.folio){
       const b=i===0?f.folio.j:f.edge.j,v=depth[i]+f.rock;
       pads[i][k]={j:b,x,row:+(v>.5),v,head:null,control:mode,unit:f.edge.j.n.id+1};
       if(i===0&&f.arrival&&f.edge.on){
          mark(f.edge.j,h,f.edge.j.n.id+1,'palm',f.ds,4);f.edge.j.row=1;
       }
       if(i===0&&f.folio.on&&tr.slots[k].some(c=>c===f.folio&&c.on)){
          mark(b,h,b.n.id+1,'palm',f.ds,0);b.row=1;
       }
       continue;
     }
     if(f.bridge){
       const b=i===0?f.bridge.j:anchor,v=depth[i]+f.rock;
       pads[i][k]={j:b,x,row:+(v>.5),v,head:null,control:mode,unit};
       if(i===0&&f.strip.on){
         mark(anchor,h,unit,mode,f.ds,3);anchor.row=0;
         if(f.extra?.on){mark(f.extra.j,h,unit,'palm',f.ds,3);f.extra.j.row=0}
       }
       continue;
     }
     if(f.seam&&i<2){
       const c=f.seam[i],key=f.seam[0].j.n.id+1,v=i?.453:.726;
       pads[i][k]={j:c.j,x,row:1-i,v,head:null,control:'palm',unit:key};
       if(c.on){mark(c.j,h,key,'palm',[0,1],i);c.j.row=1-i}
       continue;
     }
     const beat=i===0&&f.beat;
     const b=beat?.j??anchor;
     const v=(beat?.742:depth[i])+f.rock;
     pads[i][k]={j:b,x,row:+(v>.5),v,head:null,control:beat?null:mode,unit:beat?b.n.id+1:unit};
     if(beat?.on){
       const id=h+'1';
       b.digit=0;b.row=1;
       Object.assign(b.entry,{primaryFinger:id,fingers:[id],strikes:[id],badgeText:id,shortBadge:id});
     }
   }
   info.forms[mode]=(info.forms[mode]??0)+ +(tr.forms[k-1]?.mode!==mode);
   return true;
 }
 if(f.fanDrift!=null){
   tr.rock??=new Float32Array(tr.n);
   tr.rock[k]=f.fanDrift;
 }
 const next=f.ds.length;
 for(let a=0;a<next;a++){
   const i=f.ds[a],x=f.dots[a];
   let best=cells[0],loss=1e8;
   for(const c of cells){
     const l=Math.max(0,c.l-x,x-c.r)+.005*Math.abs(c.x-x);
     if(l<loss){loss=l;best=c}
   }
   if(f.blade)best=a<3?f.blade:f.rail;
   const v=f.fanDrift!=null?[.71,.46,.427,.51,.64][i]+f.fanDrift:
      f.deck??(best.j.flow==='circle'?.333:i===0?.76:i===4?.625:mode==='rub'?.406:i===2?.378:.41);
   pads[i][k]={j:best.j,x,row:+(v>.5),v,head:null,control:mode,unit:f.unit};
 }
 for(const c of cells){
   if(!c.on||c.support)continue;
   const a=c.j;
   let d=0;for(let z=1;z<next;z++)if(Math.abs(f.dots[z]-c.x)<Math.abs(f.dots[d]-c.x))d=z;
   if(a.stroke)d=0;
   if(j.arch)a.arch=true;
   mark(a,h,f.unit,mode,f.ds,f.ds[d]);
   a.row=+(f.deck>.5);
   info.forms[mode]=(info.forms[mode]??0)+1;
 }
 return true;
}
// During a physical crossover the lifted hand travels above the moving
// wrist. No new AIR event is created and the unmodified IR sampler applies.
export function crossingLift(tracks,limit,info) {
 const {L,R}=tracks;
 info.crossPass=0;
 // Limit the small clearance lift near contact, independent of the AIR
 // envelope. Height is in lane units. At 120 Hz the old last step of
 // .74 lanes demanded 262 cm/s. Never change the sensor or grade windows.
 const clearance={L:new Float32Array(L.n),R:new Float32Array(R.n)};
 for(let k=0;k<L.n;k++){
   if(R.x[k]-L.x[k]>=2.5||L.ribbon?.[k]||R.ribbon?.[k])continue;
   if(L.ground[k]&&R.ground[k])continue;
   const arm=L.ground[k]?R:R.ground[k]?L:L.z[k]>R.z[k]?L:R;
   const height=.74*clamp((2.5-R.x[k]+L.x[k])/1.18,0,1);
   for(let b=k;b>=Math.max(0,k-Math.min(limit,6));b--){
     if(arm.ground[b]||arm.ribbon?.[b])break;
     clearance[arm.h][b]=Math.max(clearance[arm.h][b],height*(1-(k-b)/7));
   }
   for(let b=k+1;b<=Math.min(arm.n-1,k+6);b++){
     if(arm.ground[b]||arm.ribbon?.[b])break;
     clearance[arm.h][b]=Math.max(clearance[arm.h][b],height*(1-(b-k)/7));
   }
   if(Math.max(arm.z[k],height)>.45)info.crossPass++;
 }
 // Only the original contact schedule is consulted for the ramp. Use
 // the residual preview once, without looking into future eased poses.
 for(const arm of [L,R]){
   const overlay=clearance[arm.h],length=Math.min(3,limit);
   for(let k=0;k<arm.n;k++){
     if(!overlay[k]||arm.ground[k]||arm.ribbon?.[k])continue;
     let span=length||1;
     for(let j=1;j<=length;j++)if(arm.ground[k-j]||arm.ground[k+j]||
         arm.ribbon?.[k-j]||arm.ribbon?.[k+j]){span=j;break}
     const u=span/3,cap=.74*u*u*(3-2*u);
     arm.z[k]=Math.max(arm.z[k],Math.min(overlay[k],cap));
   }
 }
}
