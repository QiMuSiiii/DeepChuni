// A sustained fan is one contact posture per hand. A fresh note in the
// gap may have its own thumb beat, but never its own second palm.
// Input is the set of present continuous contacts, before interval merging.
import {flank} from './flank-corridor.mjs';
const sat=(v,l,h)=>Math.max(l,Math.min(h,v));
const ease=x=>{x=sat(x,0,1);return x*x*(3-2*x)};
const centre=c=>(c.l+c.r)*.5;
const reach=(n,s)=>s<0?8-n.l:n.r+1-8;
function deck(tr,k,cells,dots,ds,age,beat,info) {
  if(!dots.length||dots.some(p=>p<.12||p>15.88))return;
  // One relative path for the entire palm, including joints and wrist.
  // The oscillation is tangential to the deck, never a vertical lift.
  const rock=info.palmRock?.135*ease((age-165)/375)*Math.sin(2*Math.PI*(age-185)/850):0;
  const mode=info.palmRock?'sustainRub':'spread';
  const sheet={mode,dots,ds,rock,beat,rigid:true};
  for(const c of cells)c.sheet=sheet;
  tr.slots[k]=cells;
  return true;
}

export function laidHands(raw,L,R,k,info){
  if(!info.layPalms||raw.length<2||L.reserved[k]||R.reserved[k]||
     L.soft[k]||R.soft[k]||L.holdArm[k]||R.holdArm[k])return false;
  if(!raw.some(c=>c.kind==='slide'))return false;
  const slides=[],other=[];
  for(const c of raw){
    if(c.flick||c.j.sweep||c.j.fixed||c.j.stroke||c.j.coast||c.j.rail||c.wave||c.j.read<125)return false;
    if(c.kind==='slide')slides.push(c);else other.push(c);
  }
  if(slides.length<2||other.length>3||slides.some(c=>c.on))return false;
  slides.sort((a,b)=>centre(a)-centre(b));
  const base=slides[0].j,now=k*1000/120;
  const age=now-Math.max(...slides.map(c=>c.j.t));
  if(age<245)return false;
  const old=slides.every(c=>!!c.open&&!c.open.dx&&c.open.age>=130);
  const startTogether=slides.every(c=>Math.abs(c.j.t-base.t)<1);
  const same=startTogether&&slides.every(c=>c.j.n.l===base.n.l&&c.j.n.r===base.n.r);
  const narrow=same&&Math.abs(base.n.l+base.n.r+1-16)<1.1&&base.n.r-base.n.l<=3;
  const opposite=centre(slides[0])<5.4&&centre(slides.at(-1))>10.6;
  const across=Math.abs(centre(slides[0])+centre(slides.at(-1))-16)<1.34;
  const twin=slides.length===2;
  const latest=old?Math.min(...slides.map(c=>c.open.age)):0;
  // If both half-width sustains have room, keep the same outer two
  // fingertips down, even between beats. Only a thumb articulates.
  if(info.freeInside&&twin&&opposite&&startTogether&&across&&
     slides.every(c=>c.r-c.l>7.25&&!c.wave&&Math.abs(c.j.n.r-c.j.n.l-1)<.01)&&
     other.every(c=>c.kind==='tap'&&c.r-c.l>=2.04&&
       (other.length===3?c.l>=2&&c.r<=14:c.l>=2.95&&c.r<=13.05))){
    if(other.length===3){
      // Three adjacent attacks over two wide sustains. One thumb and
      // forefinger descend together over the seam; the outside pads stay
      // put on the two held halves. Never roll the chord into a trill.
      const row=[...other].sort((a,b)=>a.x-b.x);
      const [u,v,w]=row;
      if(info.outerChord&&Math.abs(centre(v)-8)<.2&&Math.abs(centre(u)+centre(w)-16)<.22&&
         row.every(c=>Math.abs(c.j.t-v.j.t)<.1&&!c.j.sweep&&c.r-c.l>=3.4)&&
         Math.abs(v.l-u.r)<.56&&Math.abs(w.l-v.r)<.56){
        const join=(v.r+w.l)*.5;
        const strike=[join-.32,join+.42];
        if(strike[0]>=v.l&&strike[0]<=v.r&&strike[1]>=w.l&&strike[1]<=w.r&&
           strike[0]>9.58&&strike[0]<10.15&&u.l<5.16&&u.r>5.16){
          const l=[slides[0],u],r=[v,w,slides[1]];
          deck(L,k,l,[5.16,2.54,1.83],[0,3,4],age,u,info);
          deck(R,k,r,[...strike,13.38,13.94],[0,1,3,4],age,null,info);
          r[0].sheet.seam=[v,w];
          info.outerPairs=(info.outerPairs??0)+ +v.on;
          return true;
        }
      }
      return false;
    }
    const occupied=new Map();
    for(const c of other){
      const tr=centre(c)<8?L:R;
      if(occupied.has(tr))return false;
      occupied.set(tr,c);
    }
    const poses=[];
    for(const tr of [L,R]){
      const s=tr.s,a=s<0?slides[0]:slides[1],beat=occupied.get(tr);
      const dots=[8+s*5.46,8+s*6.17],ds=[3,4];
      if(dots.some(x=>x<a.l||x>a.r))return false;
      if(beat){
        const x=sat(8+s*2.85,beat.l+.07,beat.r-.07);
        if(s*(x-8)<1.72||s*(x-8)>4.47)return false;
        dots.unshift(x);ds.unshift(0);
      }
      const cells=beat?[a,beat].sort((u,v)=>centre(u)-centre(v)):[a];
      poses.push([tr,k,cells,dots,ds,age,beat,info]);
    }
    for(const p of poses)deck(...p);
    info.outerSupport=(info.outerSupport??0)+1;
    return true;
  }
  if(other.length>2)return false;
  if(info.freeInside&&twin&&opposite&&slides.some(c=>c.sideBeat)&&
     Math.abs((slides[0].j.n.r-slides[0].j.n.l)-(slides[1].j.n.r-slides[1].j.n.l))<2.01){
    if(!old&&startTogether&&across&&slides.every(c=>!c.open&&!c.flow)&&
       flank(slides,other,L,R,k,age,info)){
      info.flankFrames=(info.flankFrames??0)+1;
      return true;
    }
    // Leave a genuine re-attack corridor even when the wide geometry is
    // outside the reach of the simple anchored form.
    info.heldBack=(info.heldBack??0)+1;
    return false;
  }

  // A fan of four adjacent head strips can travel as a pair of palms.
  // Merging two strips as soon as a tiny overlap appears leaves just
  // one fingertip at their seam. Keep a real patch on either side.
  if(slides.length===4&&startTogether&&!same&&!other.length&&age>260&&
    slides.every(c=>c.j.n.r-c.j.n.l===3)&&
    new Set(slides.map(c=>c.j.n.l)).size===4&&
    slides.every(c=>c.j.n.l>=0&&c.j.n.l%4===0&&c.j.n.l<=12&&!c.seat&&!c.flow)&&
    (old||slides.every(c=>!c.open))){
    const p=[];
    for(const tr of [L,R]){
      const s=tr.s,pair=s<0?slides.slice(0,2):slides.slice(2);
      const avg=(centre(pair[0])+centre(pair[1]))*.5;
      const x=old?avg-s*1.15*ease((latest-130)/900):avg;
      const sep=(centre(slides[2])+centre(slides[3])-centre(slides[0])-centre(slides[1]))*.5;
      const d=old?2.07:sat(Math.abs(centre(pair[1])-centre(pair[0]))*.50,1.36,2.08);
      const u=sat(x+s*Math.max(0,2.9-sep)*.5,d+.35,15.65-d);
      const ds=[0,1,2,3,4],dots=[-1,-.40,.04,.52,1].map(v=>u+s*v*d);
      if(!old&&pair.some(c=>!dots.some(a=>a>=c.l&&a<=c.r)))return false;
      p.push([tr,k,pair,dots,ds,age,null,info]);
    }
    for(const v of p)deck(...v);
    info.sheetFrames=(info.sheetFrames??0)+1;
    return true;
  }
  // Ribbons with different origins can coalesce, then drift into the
  // unoccupied half. Infer that half only from *visible* lateral taps.
  if(slides.length>=3&&!same&&old&&latest>370&&
     slides.every(c=>Math.abs(centre(c)-8)<.9&&Math.abs(c.open.age-latest)<45)){
    const side=slides[0].open.freeHalf;
    if(!side||other.some(c=>side*(centre(c)-8)>-.75))return false;
    const tr=side<0?L:R,free=tr===L?R:L;
    const drift=ease((latest-1450)/8900);
    const inner=-.1+2.6*drift,outer=inner+4.18;
    const dots=[0,.298,.534,.764,1].map(t=>8+side*(inner+(outer-inner)*t));
    if(!deck(tr,k,slides,dots,[0,1,2,3,4],latest,null,info))return false;
    free.slots[k]=other;
    info.driftFrames=(info.driftFrames??0)+1;
    return true;
  }
  if(!startTogether||!across||(!narrow&&!(twin&&opposite))||slides.length%2)return false;
  if(!old&&slides.some(c=>c.open))return false;
  if(!old&&!opposite&&slides.length<=2)return false;
  if(!old&&age<560)return false;
  if(!old&&slides.some(c=>c.j.read!==Infinity&&c.j.n.endMs>now+c.j.read))return false;
  if(slides.some(c=>c.j.read!==Infinity)&&!old&&age<1050)return false;
  if(other.some(c=>!['tap','hold'].includes(c.kind)||Math.abs(centre(c)-8)>2.1||
      c.j.n.l<4||c.j.n.r>=12))return false;
  const left=slides.slice(0,slides.length/2),right=slides.slice(slides.length/2);
  const extra={L:[],R:[]};
  for(const v of other){
    const h=centre(v)<7.97?'L':'R';
    if(extra[h].length)return false;
    extra[h].push(v);
  }
  const hold=other.find(c=>c.kind==='hold');
  const onsetHold=hold&&Math.abs(hold.j.t-base.t)<1;
  if(onsetHold)base.hadCentreHold=true;
  if(!twin&&other.length)return false;
  // Central tap widths are learned online. Keep their inner edge free
  // between beats rather than collapsing every finger back onto the seam.
  for(const c of other)if(!onsetHold)base.middleWidth=Math.max(base.middleWidth??0,
      Math.min(4,Math.max(reach(c.j.n,-1),reach(c.j.n,1))));
  if(!onsetHold&&twin&&(base.hadCentreHold&&base.middleWidth||opposite&&base.n.r-base.n.l>=7))
    base.middleWidth=Math.max(base.middleWidth??0,slides[0].soon??0);
  const mid=base.middleWidth??0;
  const bridge=twin&&(mid>0||base.hadCentreHold&&!onsetHold);
  const specs=[];
  for(const tr of [L,R]){
    const s=tr.s,rails=s<0?left:right,beat=extra[tr.h][0];
    let inner,outer,ds=[0,1,2,3,4];
    if(onsetHold){
      // The centre HOLD and the outer pair do not finish together.
      // Keep both inner contacts on its span until it actually releases.
      inner=.48;
      outer=inner+3.4+.90*ease((age-220)/1500);
    }else if(twin&&bridge){
      // Keep 4 fingers together on the outside ribbon. Reserve the thumb
      // for a real new depression. Both rows regain the gap when it lifts.
      inner=Math.max(1.57,mid+.38);
      outer=Math.min(7.56,inner+3.20,Math.max(6.18,inner+2.32));
      if(!old){
        const c=rails[0],d=s*(centre(c)-8);
        if(d+1.1<inner)return false;
        outer=sat(Math.max(inner+2.23,d+.61),inner+2.12,Math.min(7.57,inner+3.42));
      }
      ds=[1,2,3,4];
    }else if(!old){
      const span=rails.map(c=>s*(centre(c)-8));
      if(twin){
        const d=span[0];
        if(base.n.r-base.n.l>=7&&d>3){
          inner=Math.max(2.43,d-1.44);outer=Math.min(7.6,d+1.53);ds=[1,2,3,4];
        }else{
          inner=Math.max(.56,d-1.68);outer=Math.min(7.6,d+1.52);
        }
      }else{
        const hi=Math.max(...span),lo=Math.min(...span);
        const rim=slides.length>=8?1.82*ease((age-3450)/1300):.45;
        inner=Math.max(.45,rim,lo-.12,(hi+lo-4.27)*.5);outer=Math.min(7.6,inner+4.27,Math.max(inner+2.85,hi+.16));
      }
    }else if(twin&&opposite&&base.n.r-base.n.l>=7){
      // The visible origin was broad. Leave a genuine, empty corridor in
      // the middle for either thumb while tracking the two outer bands.
      inner=2.53;
      outer=6.03;
      ds=[1,2,3,4];
    }else if(twin&&opposite){
      const ageIn=ease((latest-525)/1025),edge=Math.abs(centre(rails[0])-8);
      inner=sat(edge-4.19-ageIn*.91,.83,1.91);
      outer=inner+4.27;
    }else{
      const u=ease((latest-105)/(twin?1680:slides.length>=6?3490:3740));
      inner=.46+(onsetHold?.03:slides.length>=6?.81:.69)*u;
      outer=inner+3.13+1.16*u;
      if(slides.length>=6){
        const end=ease((latest-2950)/1870);
        const fan=slides.length>=8?.61:.35;
        inner+=fan*end;outer+=fan*end;
      }
    }
    const dots=(ds.length===4?[0,.35,.68,1]:[0,.30,.545,.767,1]).map(t=>8+s*(inner+(outer-inner)*t));
    if(beat&&!onsetHold){
      const thumb=sat(8+s*Math.max(.54,mid-.57),beat.l,beat.r);
      if(!bridge||s*(dots[0]-thumb)<.49||Math.abs(dots.at(-1)-thumb)>4.48)return false;
      ds.unshift(0);dots.unshift(thumb);
    }
    if(!old&&rails.some(c=>!dots.some(d=>d>=c.l-.12&&d<=c.r+.12)))return false;
    if(dots.some(p=>p<.12||p>15.88))return false;
    const cells=[...rails,...extra[tr.h]].sort((a,b)=>a.x-b.x);
    specs.push([tr,k,cells,dots,ds,age,onsetHold?null:beat,info]);
  }
  for(const v of specs)deck(...v);
  info.sustainFrames=(info.sustainFrames??0)+1;
  return true;
}

// The forearm moves longitudinally with the hand. Ease the contact into
// the next stroke without moving any newly assigned fingertip target.
export function couplePalms(t){
  if(!t.rock)return;
  let z=0;
  for(let k=0;k<t.n;k++){
    z+=sat(t.rock[k]-z,-.0115,.0115);
    t.rock[k]=z;
  }
}
