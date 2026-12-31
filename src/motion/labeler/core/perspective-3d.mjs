import {hiSpeedToLookaheadMs} from '../../lookahead/hispeed-physics.mjs';
import {spanAt} from '../../runtime/v2/group-planner.mjs';
import {airborne,segmentIgnored} from './schema.mjs';
import {stackHeads,labelAt} from './ground-stacks.mjs';
import {clamp} from './interp.mjs';

export const HISPEED_MIN=4,HISPEED_MAX=14,HISPEED_DEFAULT=8,HISPEED_PRESETS=[6,8,10];
export const DEFAULT_LXNS_VIEW_PROJECTION=Object.freeze([
  2.298853635787964,0,0,0,
  0,3.9319334030151367,-1.1145637035369873,-175.0793914794922,
  0,-0.27290138602256775,-0.9627354741096497,56.915069580078125,
  0,-0.27271944284439087,-0.9620936512947083,57.87712860107422
]);
export const SPEED_ROWS=Object.freeze([...Array.from({length:57},(_,i)=>(i+4)/5),14,16,18,20,60]);
export const DEPTH_ORIGIN=-65,DEPTH_SCALE=1.5,FRAMES_PER_MS=.06,LANE_CENTRE=8,LANE_SCALE=4;
export const Z_HORIZON=-460,Z_NEAR=-50,AIR_ARROW_Y=8.5,AIR_HOLD_Y=15.723999977111816;
export const HEIGHT_BASE=1,HEIGHT_SCALE=3.8934998512268066,HEIGHT_OFFSET=.14999961853027344;
const depthRate=DEPTH_SCALE*FRAMES_PER_MS;
const speed=h=>clamp(Number.isFinite(h)?h:HISPEED_DEFAULT,HISPEED_MIN,HISPEED_MAX);
export const hiSpeedToSpeedRow=h=>Math.round((speed(h)-1)*4);
export const speedRowToHiSpeed=row=>1+clamp(row,0,56)/4;
export const hiSpeedToInternalSpeed=h=>SPEED_ROWS[hiSpeedToSpeedRow(h)];
export const hiSpeedToApproachMs=h=>hiSpeedToLookaheadMs(speed(h),{clamp:false});
export function heightToWorldY(note,h=note.height??5){
  if(note.kind==='air')return AIR_ARROW_Y;
  if(!airborne(note))return 0;
  return h===5?AIR_HOLD_Y:(h-HEIGHT_BASE)*HEIGHT_SCALE+HEIGHT_OFFSET;
}

// Add overlapping SFL intervals, then integrate each constant-rate piece once.
export function buildScrollModel(timeline={}){
  const changes=new Map(),scroll=(timeline?.scrollEvents??[]).filter(e=>!e.isReset&&(e.ratio??e.value));
  function change(ms,delta){if(Number.isFinite(ms))changes.set(ms,(changes.get(ms)??0)+delta)}
  for(const e of timeline?.speedEvents??[]){
    if(e.isReset||(e.layer??0)!==0)continue;
    const delta=(e.ratio??e.value)-1;
    change(e.startMs,delta);change(e.endMs,-delta);
  }
  const pieces=[];
  let prev=0,sum=0,rate=1;
  for(const [ms,delta] of [...changes].sort(([a],[b])=>a-b)){
    sum+=(ms-prev)*rate;rate+=delta;prev=ms;
    pieces.push({ms,sum,rate});
  }
  function integral(t){
    let lo=0,hi=pieces.length;
    while(lo<hi){
      const i=(lo+hi)>>1;
      if(pieces[i].ms<=t)lo=i+1;else hi=i;
    }
    const p=pieces[lo-1];
    return p?p.sum+(t-p.ms)*p.rate:t;
  }
  const integrateMs=(now,t)=>pieces.length?integral(t)-integral(now):t-now;
  function dcmAt(t){
    const row=scroll.find(e=>e.startMs<=t&&t<(e.endMs??Infinity));
    return row?.ratio??row?.value??1;
  }
  function worldZ(now,t,internalSpeed,multiplier=1){
    const dt=integrateMs(now,t);
    return DEPTH_ORIGIN-depthRate*internalSpeed*multiplier*dt*(dt>0&&scroll.length?dcmAt(now+dt+1):1);
  }
  // At a freeze, multiple chart times have the same depth. Prefer the one nearest NOW.
  function invert(now,dt){
    if(!pieces.length||!dt)return now+dt;
    const target=integral(now)+dt;
    let best,dist=Infinity;
    for(let i=-1;i<pieces.length;i++){
      const p=pieces[i]??{ms:0,sum:0,rate:1},a=i<0?-Infinity:p.ms,b=pieces[i+1]?.ms??Infinity;
      if(!p.rate&&Math.abs(target-p.sum)>1e-8)continue;
      const t=p.rate?p.ms+(target-p.sum)/p.rate:clamp(now,a,b);
      if(t<a-1e-8||t>b+1e-8||(t-now)*dt<0)continue;
      if(Math.abs(now-t)<dist){best=t;dist=Math.abs(now-t)}
    }
    return best??pieces.at(-1).ms;
  }
  const factors=[...new Set([1,...scroll.map(e=>e.ratio??e.value)])];
  function msForWorldZ(now,z,internalSpeed,multiplier=1){
    const delta=(DEPTH_ORIGIN-z)/(depthRate*internalSpeed*multiplier);
    if(delta<=0||!scroll.length)return invert(now,delta);
    let best=Infinity;
    for(const f of factors){
      const dt=delta/f;
      if(dcmAt(now+dt+1)===f)best=Math.min(best,dt);
    }
    return invert(now,Number.isFinite(best)?best:delta);
  }
  return {worldZ,integrateMs,dcmAt,msForWorldZ,pieces,
    horizon:(now,approach)=>invert(now,approach/Math.min(...factors.filter(f=>f>0)))};
}

export function projectWorld(m,width,height,x,y,z){
  const w=m[12]*x+m[13]*y+m[14]*z+m[15];
  if(!(w>1e-4))return null;
  const nx=(1+(m[0]*x+m[1]*y+m[2]*z+m[3])/w)/2;
  const ny=(1-(m[4]*x+m[5]*y+m[6]*z+m[7])/w)/2;
  return {x:nx*width,y:ny*height,nx,ny,w,scale:(m[14]*DEPTH_ORIGIN+m[15])/w};
}
export function unprojectScreen(m,width,height,sx,sy,y=0){
  const u=2*sx/width-1,v=1-2*sy/height;
  const a=m[0]-u*m[12],b=m[2]-u*m[14],p=u*(m[13]*y+m[15])-(m[1]*y+m[3]);
  const c=m[4]-v*m[12],d=m[6]-v*m[14],q=v*(m[13]*y+m[15])-(m[5]*y+m[7]);
  const det=a*d-b*c;
  if(Math.abs(det)<1e-10)return null;
  const x=(p*d-q*b)/det,z=(a*q-c*p)/det,lane=x/LANE_SCALE+LANE_CENTRE;
  return {x,z,lane,inHighway:z<=Z_NEAR&&z>=Z_HORIZON-20&&lane>=-.35&&lane<=16.35};
}
export function createLxnsStageGeometry(width,height,m=DEFAULT_LXNS_VIEW_PROJECTION){
  const projectLane=(lane,z,y=0)=>projectWorld(m,width,height,(lane-LANE_CENTRE)*LANE_SCALE,y,z);
  const unprojectPlane=(x,y,h=0)=>unprojectScreen(m,width,height,x,y,h);
  function judgeLine(){
    const l=projectLane(0,DEPTH_ORIGIN),r=projectLane(16,DEPTH_ORIGIN);
    return {left:l.nx,right:r.nx,y:l.ny};
  }
  return {width,height,screenBottomY:height,projectLane,unprojectPlane,judgeLine};
}

const normal=buildScrollModel();
function section(g,z,worldY,l,r){
  const q=g.projectLane(l,z,worldY),right=g.projectLane(r,z,worldY);
  if(!q||!right)return null;
  return {...q,xL:q.x,xR:right.x,z,worldY,groundY:g.projectLane(l,z).y};
}
function windowAt(now,approach,scroll){
  const speed=(DEPTH_ORIGIN-Z_HORIZON)/(depthRate*approach);
  return {start:scroll.msForWorldZ(now,Z_NEAR,speed),end:scroll.horizon(now,approach),speed};
}
export function sampleRibbon3D(g,note,now,approach,scroll=normal,relays=[],range=windowAt(now,approach,scroll)){
  const start=Math.max(note.ms,range.start),end=Math.min(note.endMs,range.end);
  if(end<=start)return [];
  const stops=new Set([start,end]);
  for(const {ms} of [...(note.nodes??[]),...scroll.pieces])if(ms>start&&ms<end)stops.add(ms);
  for(const {startMs:t} of relays)if(t>start&&t<end)stops.add(t);
  const points=[];
  function sample(ms){
    const depth=scroll.worldZ(now,ms,range.speed);
    if(depth<Z_HORIZON-1e-7||depth>Z_NEAR+1e-7)return;
    let h=note.height;
    if(airborne(note)&&note.nodes?.length){
      const j=note.nodes.findIndex(n=>n.ms>=ms);
      if(j>0){
        const a=note.nodes[j-1],b=note.nodes[j];
        h=a.h+(b.h-a.h)*(ms-a.ms)/(b.ms-a.ms);
      }
    }
    const q=section(g,depth,heightToWorldY(note,h),...spanAt(note,ms));
    if(q)points.push({...q,ms});
  }
  let prev=start;
  for(const t of [...stops].sort((a,b)=>a-b)){
    const count=Math.ceil(Math.abs(scroll.integrateMs(prev,t))/(.04*approach));
    for(let j=1;j<count;j++)sample(prev+(t-prev)*j/count);
    sample(t);prev=t;
  }
  return points;
}

export function cutLabel(n,j,arrow='→'){
  const name=p=>segmentIgnored(n,p)?(airborne(n)?'借挥':'借按'):p.hand;
  return name(n.slideRelays[j-1])+arrow+name(n.slideRelays[j]);
}

const farFirst=(a,b)=>a.z-b.z||a.i-b.i;
export function stageScene(g,nowMs,approachMs,activeNotes,labels,mines=[],scroll=normal){
  const heads=[],bodies=[],tails=[],cuts=[],hazards=[];
  const range=windowAt(nowMs,approachMs,scroll);
  const zAt=ms=>scroll.worldZ(nowMs,ms,range.speed);
  function unproject(x,y,worldY=0){
    const p=g.unprojectPlane(x,y,worldY);
    if(!p)return null;
    return {...p,ms:scroll.msForWorldZ(nowMs,clamp(p.z,Z_HORIZON,Z_NEAR),range.speed)};
  }
  function collect(p,i){
    if(p.ms>range.end||(p.endMs??p.ms)<range.start)return;
    const n=labels[i],worldY=heightToWorldY(p),layer=airborne(p)?'air':'ground';
    const item={p,n,i,worldY,layer};
    if(n&&p.endMs>p.ms){
      const points=sampleRibbon3D(g,p,nowMs,approachMs,scroll,n.slideRelays,range);
      if(points.length)bodies.push({...item,points,z:points[0].z});
      // The head can already be behind the camera. Only the true end,
      // never the clipped horizon of a ribbon, is an editable tail.
      if(p.kind==='airhold'&&p.endMs>=range.start&&p.endMs<=range.end){
        const q=points.at(-1)??section(g,zAt(p.endMs),worldY,...spanAt(p,p.endMs));
        if(q&&q.y>=-7&&q.y<=g.height+7)tails.push({...item,...q,ms:p.endMs,tail:true});
      }
      for(const [j,part] of n.slideRelays.entries()){
        if(!j)continue;
        const q=points.find(v=>v.ms===part.startMs);
        if(q&&q.y>=0&&q.y<=g.height)cuts.push({...item,...q,j,text:cutLabel(n,j)});
      }
    }
    const z=zAt(p.ms);
    if(z<Z_HORIZON||z>Z_NEAR)return;
    const q=section(g,z,worldY,p.l,p.r+1);
    if(!q)return;
    const h=clamp(22*q.scale,6,26),top=q.y-h/2,bottom=q.y+h/2;
    if(top>g.height||bottom<0)return;
    (n?heads:hazards).push({...item,...q,top,bottom});
  }
  activeNotes.forEach(collect);
  for(const p of mines)collect(p,-1);
  for(const list of [heads,bodies,tails,cuts,hazards])list.sort(farFirst);
  return {g,nowMs,approachMs,heads,stacks:stackHeads(heads),bodies,tails,cuts,hazards,unproject,zAt};
}
export function cutAt3D(scene,x,y){
  if(y<0||y>scene.g.height)return;
  const badge=labelAt(scene.cuts,x,y);
  if(badge)return badge;
  // Only the padding may overlap adjacent handles. Prefer the closest
  // painted segment, retaining foreground priority on an exact tie.
  let hit,best=Infinity;
  for(const q of scene.cuts){
    const dx=Math.max(q.xL-x,0,x-q.xR),dy=Math.abs(y-q.y);
    if(dx>8||dy>8)continue;
    const distance=dx*dx+dy*dy;
    if(distance<=best){hit=q;best=distance}
  }
  return hit;
}
const inStage=(scene,x,y)=>x>=0&&x<=scene.g.width&&y>=0&&y<=scene.g.height;
const eventOf=q=>q.n?.eventIndex??q.i;
const directHit=(scene,x,y)=>cutAt3D(scene,x,y)??labelAt(scene.heads,x,y)??labelAt(scene.tails,x,y);

// A screen pixel can lie on different chart times on the ground and in
// the air. Test the actual projected strip, including folds in a changing
// AIR height or scroll direction, instead of using a single ground time.
function ribbonHit(body,x,y){
  const {points}=body;
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],dy=b.y-a.y;
    if(!dy){
      if(Math.abs(y-a.y)<=1&&x>=Math.min(a.xL,b.xL)&&x<=Math.max(a.xR,b.xR))
        return {...body,worldY:a.worldY};
      continue;
    }
    const t=(y-a.y)/dy;
    if(t<0||t>1)continue;
    const left=a.xL+(b.xL-a.xL)*t,right=a.xR+(b.xR-a.xR)*t;
    if(x<left-1||x>right+1)continue;
    // The cursor time readout unprojects in world space.
    const u=t*a.w/((1-t)*b.w+t*a.w);
    return {...body,worldY:a.worldY+(b.worldY-a.worldY)*u};
  }
}
function* layerHits(scene,x,y){
  for(let i=scene.tails.length-1;i>=0;i--){
    const q=scene.tails[i];
    if(x>=q.xL-2&&x<=q.xR+2&&Math.abs(y-q.y)<=7)yield q;
  }
  for(const layer of ['air','ground']){
    for(let i=scene.heads.length-1;i>=0;i--){
      const q=scene.heads[i];
      if(q.layer===layer&&x>=q.xL-2&&x<=q.xR+2&&Math.abs(y-q.y)<=Math.max(8,(q.bottom-q.top)/2+3))yield q;
    }
  }
  for(const layer of ['air','ground']){
    for(let i=scene.bodies.length-1;i>=0;i--){
      const body=scene.bodies[i];
      if(body.layer!==layer)continue;
      const hit=ribbonHit(body,x,y);
      if(hit)yield hit;
    }
  }
}
export function hitLayers3D(scene,x,y){
  if(!inStage(scene,x,y))return [];
  const direct=directHit(scene,x,y),ids=new Set();
  if(direct)ids.add(eventOf(direct));
  for(const q of layerHits(scene,x,y))ids.add(eventOf(q));
  return [...ids];
}
export function hitTest3D(scene,x,y,after){
  if(!inStage(scene,x,y))return;
  const direct=directHit(scene,x,y);
  if(direct)return direct;
  const seen=new Set();
  let first,advance=false;
  for(const q of layerHits(scene,x,y)){
    const id=eventOf(q);
    if(seen.has(id))continue;
    if(after==null||advance)return q;
    seen.add(id);
    first??=q;
    advance=id===after;
  }
  return first;
}
export function selectInMarquee3D(scene,{x,y,u,v,keep=[]}){
  const ids=new Set(keep);
  if(y<=scene.g.height&&Math.hypot(x-u,y-v)>=3){
    for(const q of scene.heads)if(q.xR>=Math.min(x,u)&&q.xL<=Math.max(x,u)&&
      q.bottom>=Math.min(y,v)&&q.top<=Math.max(y,v))ids.add(q.i);
  }
  return [...ids].sort((a,b)=>a-b);
}
