// A new pair of AIR ribbons may continue an existing global air chain.
// Trade roles at that boundary only when a free palm can actually hold
// the wide central bar AND the outer strip. No hand changes mid-strip.
const frame=t=>Math.floor(t*.12+1e-6);
const mid=n=>(n.l+n.r+1)*.5;
const clamp=(x,l,r)=>Math.max(l,Math.min(x,r));
export function stackCue(g,tracks,k,lock,info){
 if(!lock||!lock.slides||lock.end<=g.t||g.entries.length<2||
    !g.entries.every(a=>a.sustain&&a.n.kind==='airslide'&&!a.spring&&!a.fixed))return;
 const left=g.entries.some(a=>a.x<4),right=g.entries.some(a=>a.x>12);
 if(!left||!right)return;
 const now=tracks.L.slots[k].concat(tracks.R.slots[k]);
 if(now.length<2||now.length>3||now.some(c=>c.j.fixed||c.j.rail||c.j.stroke||c.support||c.hazard))return;
 const wide=now.find(c=>c.kind==='hold'&&!c.on&&c.j.n.l<=5&&c.j.n.r>=10);
 const strip=now.find(c=>c.kind==='slide'&&c.on&&c.j.n.r-c.j.n.l>=2);
 if(!wide||!strip||Math.abs(mid(strip.j.n)-8)<4.6)return;
 const x=mid(strip.j.n),s=x>8?1:-1;
 if(now.some(c=>c!==wide&&c!==strip&&
     !(c.kind==='tap'&&c.on&&Math.abs(c.j.t-strip.j.t)<.1&&Math.abs(mid(c.j.n)-x)<.6)))return;
 const n=wide.j.n,b=strip.j.n;
 if((s>0?b.l-n.r-1:n.l-b.r-1)>.55)return;
 const owner=s>0?'L':'R';
 const free=tracks[s>0?'R':'L'];
 if(owner!==lock.h){
   // Only old AIRSLIDE reservations may be truncated. The chain end
   // survives on the receiving arm even when the new ribbon is shorter.
   const stop=Math.min(free.n-1,frame(lock.end));
   free.holdArm.fill(0,k,stop+1);free.reserved.fill(0,k,stop+1);
   for(const a of lock.pieces)if(a.h===free.h&&(a.flightStop??frame(a.n.endMs))>=k)a.flightStop=k-1;
   g.entries[0].flightStop=Math.max(frame(g.entries[0].n.endMs),stop);
   lock.h=owner;
   info.stackRelays=(info.stackRelays??0)+1;
 }
 strip.j.stackSide=s;
 return owner;
}

export function stackPalm(cells,L,R,k,info){
 if(cells.length<2||cells.length>3)return false;
 const strip=cells.find(c=>c.j.stackSide);
 if(!strip)return false;
 const s=strip.j.stackSide,low=s>0?R:L,up=s>0?L:R;
 if(low.holdArm[k]||!up.holdArm[k]||cells.some(c=>c.hazard||c.support||c.j.fixed))return false;
 const wide=cells.find(c=>c.kind==='hold'&&!c.on);
 if(!wide)return false;
 const extra=cells.find(c=>c!==wide&&c!==strip);
 if(extra&&(extra.kind!=='tap'||Math.abs(extra.j.t-strip.j.t)>.1))return false;
 const seam=s>0?wide.j.n.r+1:wide.j.n.l;
 const centre=clamp(seam+s*.31,strip.l-1.28,strip.r+1.28);
 const dots=[-1.87,-.91,-.17,.55,1.34].map(d=>centre+s*d);
 if(!cells.every(c=>dots.some(p=>p>=c.l+.03&&p<=c.r-.03)))return false;
 if(dots[0]<wide.l||dots[0]>wide.r)return false;
 const sheet={mode:'sustainRub',rigid:true,ds:[0,1,2,3,4],dots,rock:.083*Math.sin((k-strip.j.k)*.047),bridge:wide,strip,extra};
 for(const c of cells)c.sheet=sheet;
 low.slots[k]=cells.sort((a,b)=>a.x-b.x);up.slots[k]=[];
 info.stackFrames=(info.stackFrames??0)+1;
 return true;
}
