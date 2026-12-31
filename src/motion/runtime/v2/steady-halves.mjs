// Complementary wide rails with no physical change of side. A palm can
// straddle the gap to the centre, or brace one edge while the other half
// of the hand taps. Work only with the raw visible bands and actual heads.
const mid=n=>(n.l+n.r+1)*.5;
const touch=(c,x)=>x>=c.l+.015&&x<=c.r-.015;
function three(cells,L,R,k,info) {
 if(cells.length!==3||cells.some(c=>c.kind!=='slide'||c.r-c.l<2.4||c.open?.dx))return false;
 const [left,core,right]=[...cells].sort((a,b)=>a.l+a.r-b.l-b.r);
 if(left.on||right.on||core.j.t-Math.max(left.j.t,right.j.t)<90||
    left.l>1.18||right.r<14.82||left.r>6.45||right.l<9.55||
    !touch(core,7.42)||!touch(core,8.58)||core.r-core.l>6.52)return false;
 const span=[.57,1.96,2.72,3.65,4.78],poses=[];
 for(const [tr,edge] of [[L,left],[R,right]]){
   const dots=span.map(x=>8+tr.s*x);
   if(!touch(edge,dots[4]))return false;
   const ds=[0,1,2,3,4],rock=info.palmRock?.084*Math.sin((k-core.j.k)*.052):0;
   const sheet={mode:info.palmRock?'sustainRub':'spread',ds,dots,rock,rigid:true,folio:core,edge};
   poses.push({tr,edge,sheet});
 }
 // There is one real centre head. Its opposite thumb is supporting
 // coverage only, never an additional strike or a change of ownership.
 const owner=core.j.owner??core.j.h;
 for(const {tr,edge,sheet}of poses){
    const c=tr.h===owner?core:{...core,on:false,support:true};
    c.sheet=edge.sheet=sheet;
    tr.slots[k]=tr===L?[edge,c]:[c,edge];
 }
 info.folioFrames=(info.folioFrames??0)+1;
 return true;
}
function pulse(j,s,k){
 // Recognise recurring pulses to full width alternating with a narrow
 // flank, not simply an opposed pair of moving strips crossing the board.
 const nodes=j.n.nodes,now=k/.12;
 if(!nodes?.length||j.read<100)return false;
 let i=j.pulseStart??0;
 while(i<nodes.length&&nodes[i].ms<now-188)i++;
 j.pulseStart=i;
 let broad=0,edge=0,lastWide=false,at=-Infinity;
 let restore=false;
 for(;i<nodes.length;i++){
   const q=nodes[i];if(q.ms>Math.min(now+147,now+j.read))break;
   if(q.l===0&&q.r===15){
      if(!lastWide&&q.ms-at>30){at=q.ms;broad++}
      lastWide=true;
   }else if((q.l===0&&q.r===11)||(q.l===4&&q.r===15)){
      // A single outer attack can briefly erase the same quarter from
      // both strips, even from the strip originally on that quarter.
      restore=true;
      lastWide=false;
   }else if((s<0?q.l===0:q.r===15)&&q.r-q.l<=7){
      if(q.r-q.l<=4)edge++;
      lastWide=false;
   }else if(s*(mid(q)-8)<-1.2)return false;
 }
 return broad>=2&&(edge>=1||restore);
}
function pair(cells,L,R,k,info) {
 if(cells.length>4)return false;
 const slides=cells.filter(c=>c.kind==='slide');
 if(slides.length!==2||slides.some(c=>c.on||Math.abs(c.j.t-slides[0].j.t)>1||c.j.thumbRole))return false;
 const [a,b]=slides.sort((u,v)=>mid(u.j.n)-mid(v.j.n));
 if(mid(a.j.n)>6.6||mid(b.j.n)<9.4||Math.abs(mid(a.j.n)+mid(b.j.n)-16)>1||
    !pulse(a.j,-1,k)||!pulse(b.j,1,k))return false;
 const taps=cells.filter(c=>c.kind!=='slide');
 if(taps.some(c=>c.kind!=='tap'||c.j.sweep||c.j.coast||c.j.n.r-c.j.n.l!==3||
     ![0,4,8,12].includes(c.j.n.l)))return false;
 // One firm support plus a coupled pair, two independent onset schedules
 // only when an incoming ground strike really has to coexist with a bar.
 const poses=[];
 for(const [tr,c]of [[L,a],[R,b]]){
    const s=tr.s,local=taps.filter(v=>s*(mid(v.j.n)-8)>0);
    if(local.length>1)return false;
    const beat=local[0],outer=beat&&Math.abs(mid(beat.j.n)-8)>4;
    const twin=info.outerRest;
    const ds=twin?[0,4]:[0],dots=twin?[1.57,5.56]:[1.57];
    if(beat){
       const edge=outer?(twin?[4.32,4.82]:[4.42,5.16]):[2.44,3.03];
       dots.push(...edge);ds.push(...(outer?(twin?[2,3]:[3,4]):[1,2]));
       if(!edge.every(v=>touch(beat,8+s*v)))return false;
    }
    const pos=dots.map(v=>8+s*v);
    const sheet={mode:'anchor',rigid:true,ds,dots:pos,edgeBrace:c,tap:beat,rests:twin?2:1};
    poses.push({tr,c,beat,sheet});
 }
 for(const {tr,c,beat,sheet}of poses){
    c.sheet=sheet;
    if(beat)beat.sheet=sheet;
    tr.slots[k]=beat?[c,beat]:[c];
    // A fast contraction is sampled as a single steady contact, not
    // sixty independent left/right transfers of the full-width sheets.
    c.x=sheet.dots[0];c.l=Math.min(...sheet.dots)-.04;c.r=Math.max(...sheet.dots)+.04;
 }
 info.sidePulse=(info.sidePulse??0)+1;
 return true;
}
// A missing long SLIDE tail cannot be extrapolated from its hidden
// endpoint. When a coincident edge HOLD actually *ends* and a matching
// opposite HOLD starts, open that new palm inward. The old hand remains
// on its side for genuine new attacks. No diagonal is assumed in advance.
function opening(cells,L,R,k,info){
 const bar=cells.find(c=>c.kind==='slide'&&c.j.twinHold);
 if(!bar)return false;
 const held=cells.find(c=>c.kind==='hold'&&c.j.n.r-c.j.n.l>=3&&
    (c.j.n.l===0||c.j.n.r===15)&&Math.abs(c.j.t-bar.j.twinHold.n.endMs)<2);
 if(!held||bar.on||!bar.open||Math.abs(bar.open.dx)>.08||bar.open.age<405)return false;
 const previous=bar.j.twinHold;
 if(Math.abs(held.j.t-previous.n.endMs)>2||held.j.t-bar.j.t<620||
    Math.abs(mid(held.j.n)+mid(bar.j.n)-16)>.6||
    Math.abs(mid(held.j.n)-mid(bar.j.n))<10||held.j.n.r-held.j.n.l>4)return false;
 const s=mid(held.j.n)<8?-1:1,low=s<0?L:R,other=s<0?R:L;
 const spare=cells.filter(c=>c!==bar&&c!==held);
 if(spare.length>1||spare.some(c=>!['hold','tap'].includes(c.kind)||s*(mid(c.j.n)-8)>-1.6))return false;
 const ds=[0,1,2,3,4],dots=[1.35,2.69,3.53,4.41,5.51].map(d=>8+s*d);
 if(!touch(held,dots[4]))return false;
 // Coverage under an independently maintained HOLD is one relaxed
 // hand. Only the actual held head can be annotated at this landing.
 const sheet={mode:'sustainRub',ds,dots,rock:.064*Math.sin((k-held.j.k)*.045),rigid:true,
    folio:bar,edge:held,arrival:true};
 held.sheet=sheet;
 const cue={...bar,on:false,support:true,x:dots[0],l:dots[0]-.11,r:dots[0]+.11,sheet};
 low.slots[k]=low===L?[held,cue]:[cue,held];
 other.slots[k]=[bar,...spare].sort((a,b)=>a.x-b.x);
 info.openCaught=(info.openCaught??0)+1;
 return true;
}
export function steadyHalves(cells,L,R,k,info){
 if(cells.length<2||cells.length>4||L.reserved[k]||R.reserved[k]||L.holdArm[k]||R.holdArm[k]||
    L.soft[k]||R.soft[k]||cells.some(c=>c.flick||c.support||c.hazard||c.j.fixed||c.j.rail||c.j.stroke))return false;
 return (info.openCatch&&opening(cells,L,R,k,info))||(info.threeSheets&&three(cells,L,R,k,info))||(info.pulsePair&&pair(cells,L,R,k,info));
}
