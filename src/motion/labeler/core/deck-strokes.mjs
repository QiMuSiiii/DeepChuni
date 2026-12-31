import {dt} from '../../air-physics/air-sensor-refined.mjs';
import {clamp,cosine,mix} from './interp.mjs';
import {groundLong} from './schema.mjs';

const sliding=c=>c.s.primitive==='SWEEP_BLADE'||c.s.primitive==='LOCKED_RUB';
const sameStrip=(a,b)=>a.n.l===b.n.l&&a.n.r===b.n.r;
const sameTap=(a,b)=>a.n.kind==='tap'&&b.n.kind==='tap'&&!a.flick&&!b.flick&&sameStrip(a,b);

// Join hand-specific ground contacts after resolving overlapping claims. A
// gesture id alone does not justify dragging back across the other hand's
// intervening phrase. Use actual endpoints, including the tail of a SLIDE.
export function connectDeck({claims,tips,shapes,mask,air,heldWrist,mines,isEdited,dir}){
  let previous,repeat=0;
  for(let k=0;k<claims.length;k++){
    if(!claims[k].length)continue;
    const heads=claims[k].filter(c=>c.start===k);
    if(!heads.length)continue;
    const b=heads[0],a=previous;
    previous=heads.length===1&&sliding(b)&&b.ids.length?b:null;
    if(!a||!previous){repeat=0;continue}
    const digits=b.ids.filter(id=>a.ids.includes(id));
    // Preserve a preceding FLICK's follow-through where it overlaps the
    // first TAP. Start the bridge at the first independent grounded sample.
    let start=groundLong(a.n)||a.flick?a.stop:a.start;
    while(start<a.stop&&claims[start].some(c=>c!==a&&c.flick&&c.start<a.start))start++;
    if(!digits.length||!connect(a,b,digits,start)){repeat=0;continue}
    const span=k-start;
    const brace=claims[start].some(c=>c!==a);
    const rock=sameTap(a,b)&&a.n.contactX==null&&b.n.contactX==null&&
      digits.length===a.ids.length&&digits.length===b.ids.length;
    if(!rock)repeat=0;
    const w=b.n.r+1-b.n.l;
    const middle=(b.n.l+b.n.r+1)/2+(b.s.hand==='BOTH'?dir*Math.min(1.4,w/4):0);
    const pivot=brace?Math.round(b.ids.reduce((sum,id)=>sum+tips[id].x[k],0)/b.ids.length):Math.round(middle);
    const single=w===1;
    const towards=dir*(repeat%2?-1:1);
    const last=rock?Math.min(b.stop,k+Math.floor(span/2)):k-1;
    for(const id of digits){
      const p=tips[id],x0=p.x[start],x1=p.x[k],v0=p.v[start],v1=p.v[k];
      const offset=dir*(b.ids.indexOf(id)-(b.ids.length-1)/2)*.36;
      for(let q=start+(rock&&!repeat?0:1);q<=last;q++){
        if(q>k&&claims[q].some(c=>c!==b&&!(brace&&groundLong(c.n))))break;
        const u=(q-start)/span;
        if(rock){
          // Cross one boundary per beat. A one-lane repeat can switch
          // depth instead. Never inject an edge or change a judgment.
          const side=towards*Math.sin(Math.PI*(u+.5/span));
          const depth=(single||brace||digits.length>2)&&b.s.row==='auto';
          // With the outside fingers bracing a ribbon, keep the pair
          // close to the brace and rock fore/aft in the adjacent cell.
          p.x[q]=depth?(brace?pivot+dir*.42:middle)+offset+.12*side:pivot+offset+.72*side;
          p.v[q]=depth?.5+.1*side:v1;
        }else{
          const move=groundLong(a.n)||a.flick?cosine(u):u;
          p.x[q]=mix(x0,x1,move);p.v[q]=mix(v0,v1,move);
          // Use the other sensor row on the return to an occupied lane.
          // Preserve both the outgoing tail and the incoming landing.
          if((groundLong(a.n)||groundLong(b.n))&&a.s.row==='auto'&&
             Math.floor(x0)===Math.floor(x1)&&span>=4)
            p.v[q]=mix(v0,v0<.5?.61:.39,Math.sin(Math.PI*clamp(1-(k-q)/4,0,1))**2);
        }
        p.x[q]=clamp(p.x[q],.04,15.96);
        p.note[q]=q<k&&q<=a.stop?a.n:b.n;
        shapes[q]??='join';
      }
    }
    if(rock)repeat++;
    if(isEdited(a.n)||isEdited(b.n))mask.fill(1,start,k+1);
  }

  function connect(a,b,digits,from){
    const gap=b.start-from;
    if(gap<=0||a.n===b.n||a.s.hand!==b.s.hand||a.s.row!==b.s.row)return false;
    if(a.flick&&b.flick)return false; // already planned by the FLICK path
    const grouped=a.n.gestureGroupId&&a.n.gestureGroupId===b.n.gestureGroupId;
    // Selection groups describe edits. Two adjacent groups can still be
    // played in one continuous motion if no other stroke interrupts them.
    if(gap*dt>(grouped?310:180))return false;
    if(mines.some(m=>m.ms>=from*dt&&m.ms<=b.start*dt&&
      m.r>=Math.min(a.n.l,b.n.l)&&m.l<=Math.max(a.n.r,b.n.r)))return false;
    const support=claims[from].filter(c=>c!==a);
    // A held ribbon may already have its own support fingers. Keep its
    // wrist and those pads fixed and rock only the free labelled pair.
    const braced=support.length===1&&groundLong(support[0].n)&&sameTap(a,b)&&
      digits.length===2&&a.ids.length===2&&b.ids.length===2&&a.n.contactX==null&&b.n.contactX==null;
    for(let q=from;q<=b.start;q++){
      if(air[q]&&q!==b.start)return false;
      if(braced){
        if(claims[q].some(c=>c!==a&&c!==b&&c!==support[0]))return false;
        if(!claims[q].includes(support[0])||heldWrist[q]!=null&&
           (a.ids.some(id=>tips[id].note[q])||!tips.some(p=>p.note[q]===support[0].n)))return false;
      }else if(heldWrist[q]!=null||claims[q].some(c=>c!==a&&c!==b))return false;
      if(q===from||q===b.start){
        const owner=q===from?a.n:b.n;
        if(digits.some(id=>tips[id].note[q]!==owner))return false;
      }
    }
    return true;
  }
}
