// Several independently exposed slide starts may converge at one edge.
// When the continuation is still unknown, the free palm can guard a
// widening band instead of committing both arms to the last visible knot.
// Open fingers are a proposal only. No success is inferred from this prior.
const value=(x,a,b)=>Math.max(a,Math.min(b,x));
const valid=c=>c.kind==='slide'&&c.open&&!c.open.dx&&c.open.age>175&&!c.on&&
 c.j.read>=160&&!c.guardWindow&&!c.hazard&&!c.support&&!c.j.duet&&!c.j.stroke&&!c.j.fixed&&!c.j.fork;
function shared(a){
 if(a.length<4||a.length>10||!a.every(valid))return false;
 const time=a.map(q=>q.j.t),origin=a.map(q=>q.j.x);
 if(Math.max(...time)-Math.min(...time)>99.9||Math.max(...origin)-Math.min(...origin)<7.4)return false;
 const l=Math.max(...a.map(c=>c.l)),r=Math.min(...a.map(c=>c.r));
 if(r-l<.55||Math.abs((l+r)*.5-8)<4.7)return false;
 return {x:(l+r)*.5,l,r,age:Math.min(...a.map(c=>c.open.age))};
}
// The parent and its upward arrow have both arrived at this point.
export function riseFromHold(arrow,tracks,k,parent){
 if(!parent||parent.fixed&&parent.fixed!==(parent.x<8?'L':'R')||parent.duet||parent.n.kind!=='hold'||Math.abs(parent.x-8)<1.97||
    Math.abs(parent.n.endMs-arrow.t)>.1||arrow.t-parent.t<140||arrow.n.airDir!=='up')return;
 const list=tracks.L.slots[k].concat(tracks.R.slots[k]);
 if(!shared(list.filter(c=>c.j!==parent)))return;
 return parent.x<8?'L':'R';
}
export function fanGuard(raw,L,R,k,state,info){
 if(raw.length<4)return false;
 const holds=raw.filter(c=>c.kind==='hold');
 if(holds.length>1||holds.some(c=>c.hazard||c.j.duet||c.j.fixed||Math.abs(c.x-8)<1.97))return false;
 const slides=holds.length?raw.filter(c=>c.kind!=='hold'):raw;
 const gate=shared(slides);if(!gate)return false;
 const s=gate.x>8?1:-1,now=k/.12,cell=holds[0];
 const marker=Math.round((now-gate.age)*10);
 const hand=cell?(cell.x<8?'L':'R'):state?.hand;
 if(!hand||!cell&&(!state||now-state.seen>530||marker!==state.marker||state.origin!==slides[0].j.t))return false;
 const base=hand==='L'?L:R,rail=hand==='L'?R:L;
 if(rail.reserved[k]||rail.holdArm[k]||rail.soft[k]||cell&&(base.reserved[k]||base.holdArm[k]))return false;
 const towards=Math.max(0,gate.age-130);
 const entry=gate.x-s*value(gate.x*s-8*s-4.8,0,.64);
 const drift=value(towards*.00215,0,9.1);
 const width=value(1.06+towards*.0014,1.06,2.04);
 const center=value(entry-s*drift,2.45,13.55);
 const targets=slides.map((a,i)=>{const x=value(center+width*(2*i/(slides.length-1)-1),.33,15.67);
    return {...a,x,l:x-.26,r:x+.26,open:null,flow:true,uncertain:true};
 });
 // A new HOLD must keep its own contact and AIR. Keep the guard away
 // from an exposed risk edge; do not stretch over a disjoint hold.
 if(cell&&(targets.some(c=>c.x>cell.l-.42&&c.x<cell.r+.42)||
      (hand==='L'?center-cell.x:cell.x-center)<2.96))return false;
 // Visit the palm from the same anatomical edge in mirrored layouts.
 if(s<0)targets.reverse();
 const list=[];
 for(const t of targets){
   const p=list.at(-1);
   if(p&&Math.abs(p.x-t.x)<.92){
      (p.merged??=[]).push(t.j);
   }else list.push(t);
 }
 if(list.length>5||list.length<2)return false;
 list.sort((a,b)=>a.x-b.x);
 base.slots[k]=cell?[cell]:[];
 rail.slots[k]=list;
 if(cell){state.hand=hand;state.seen=now;state.origin=slides[0].j.t;state.marker=marker}
 info.fanGuards=(info.fanGuards??0)+1;
 return true;
}
