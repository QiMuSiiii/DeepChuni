import {clamp} from './interp.mjs';
import {spanAt} from '../../runtime/v2/group-planner.mjs';

export const MEASURES_PER_COL_OPTIONS = [2, 4, 6, 8];
export const DEFAULT_MEASURES_PER_COL = 4;
export const LAYOUT_CONST = {
  TICKS_PER_MEASURE:384, BASE_TRACK_W:68, MIN_TRACK_W:36, BASE_MEASURE_H:120,
  GUTTER_W:26, COL_GAP:10, PAD_LEFT:10, PAD_RIGHT:16, PAD_TOP:16, PAD_BOTTOM:28,
  MIN_ZOOM:.5, MAX_ZOOM:4, FIT_MAX_ZOOM:2.5
};
const {TICKS_PER_MEASURE,BASE_TRACK_W,MIN_TRACK_W,BASE_MEASURE_H,GUTTER_W,COL_GAP,
  PAD_LEFT,PAD_RIGHT,PAD_TOP,PAD_BOTTOM,MIN_ZOOM,MAX_ZOOM,FIT_MAX_ZOOM}=LAYOUT_CONST;

// Eliminate floating point noise at exact measure boundaries after a BPM conversion.
const snap=t=>Math.abs(t-Math.round(t))<1e-8?Math.round(t):t;

export function buildColumns(pc,measuresPerCol=DEFAULT_MEASURES_PER_COL,durationMs=0){
  if(!MEASURES_PER_COL_OPTIONS.includes(measuresPerCol))measuresPerCol=DEFAULT_MEASURES_PER_COL;
  const source=pc.measures?.length?pc.measures:[{index:0,startMs:0,endMs:durationMs||1000,num:4}];
  const useTicks=typeof pc.msToTick==='function'&&typeof pc.tickToMs==='function'&&
    source.every(m=>Number.isFinite(m.startTick)&&Number.isFinite(m.endTick)&&m.endTick>m.startTick);
  const unit=TICKS_PER_MEASURE/Math.max(1,source[0].endMs-source[0].startMs);
  const toTick=useTicks?ms=>snap(pc.msToTick(ms)):ms=>ms*unit;
  const toMs=useTicks?t=>pc.tickToMs(t):t=>t/unit;
  const measures=useTicks?source:source.map((m,index)=>({...m,index,startTick:toTick(m.startMs),
    endTick:toTick(m.endMs),lengthTicks:toTick(m.endMs-m.startMs)}));
  const columns=[];
  let maxColTicks=measuresPerCol*TICKS_PER_MEASURE;
  for(let i=0;i<measures.length;i+=measuresPerCol){
    const group=measures.slice(i,i+measuresPerCol),first=group[0],last=group.at(-1);
    const endMs=i+group.length===measures.length?Math.max(last.endMs,durationMs):last.endMs;
    const endTick=endMs>last.endMs?Math.max(last.endTick,toTick(endMs)):last.endTick;
    const totalTicks=endTick-first.startTick;
    columns.push({colIndex:columns.length,startMeasure:i,endMeasure:i+group.length-1,measures:group,
      startTick:first.startTick,endTick,totalTicks,startMs:first.startMs,endMs});
    maxColTicks=Math.max(maxColTicks,totalTicks);
  }
  // Long meters still scroll in full, but shouldn't shrink every other column.
  const fitColTicks=Math.min(maxColTicks,Math.round(measuresPerCol*TICKS_PER_MEASURE*1.25));
  return {columns,measuresPerCol,useTicks,maxColTicks,fitColTicks,toTick,toMs};
}

export function computeLayout(model,viewport,view={}){
  const {columns,maxColTicks,fitColTicks,toTick,toMs}=model,{width,height}=viewport;
  const fitZoom=clamp(Math.max(80,height-PAD_TOP-PAD_BOTTOM)/(fitColTicks/TICKS_PER_MEASURE*BASE_MEASURE_H),MIN_ZOOM,FIT_MAX_ZOOM);
  const effectiveZoom=view.fitMode?fitZoom:clamp(view.zoom??1,MIN_ZOOM,MAX_ZOOM);
  const trackW=Math.max(MIN_TRACK_W,BASE_TRACK_W*effectiveZoom),laneW=trackW/16;
  const colStride=GUTTER_W+trackW+COL_GAP,pxPerTick=BASE_MEASURE_H/TICKS_PER_MEASURE*effectiveZoom;
  const contentW=PAD_LEFT+columns.length*colStride-COL_GAP+PAD_RIGHT;
  const maxColH=maxColTicks*pxPerTick,contentH=PAD_TOP+maxColH+PAD_BOTTOM;
  const maxScrollX=Math.max(0,contentW-width),maxScrollY=Math.max(0,contentH-height);
  const scrollX=clamp(view.scrollX??0,0,maxScrollX);
  const scrollY=maxScrollY>0?clamp(view.scrollY??maxScrollY,0,maxScrollY):0;
  const baselineY=Math.max(height,contentH)-PAD_BOTTOM-scrollY;
  const last=columns.length-1;
  const firstCol=clamp(Math.floor((scrollX-PAD_LEFT)/colStride),0,last);
  const lastCol=clamp(Math.ceil((scrollX+width-PAD_LEFT)/colStride),0,last);
  const colLeft=c=>PAD_LEFT+c*colStride-scrollX;
  const trackLeft=c=>colLeft(c)+GUTTER_W,trackRight=c=>trackLeft(c)+trackW;
  const laneToX=(c,lane)=>trackLeft(c)+lane*laneW;
  const colTop=c=>baselineY-columns[c].totalTicks*pxPerTick;
  const tickToY=(c,t)=>baselineY-(t-columns[c].startTick)*pxPerTick;
  const yToTick=(c,y)=>columns[c].startTick+(baselineY-y)/pxPerTick;
  function tickToCol(t){
    let lo=0,hi=columns.length;
    while(lo+1<hi){
      const mid=(lo+hi)>>>1;
      if(columns[mid].startTick<=t)lo=mid;else hi=mid;
    }
    return lo;
  }
  function msToPoint(ms,lane=0){
    const tick=toTick(ms),colIndex=tickToCol(tick);
    return {colIndex,tick,x:laneToX(colIndex,lane),y:tickToY(colIndex,tick)};
  }
  function pointToTime(x,y,{clampCol=null}={}){
    const c=clamp(Math.floor((x+scrollX-PAD_LEFT+COL_GAP/2)/colStride),...(clampCol??[0,last]));
    const col=columns[c],rawTick=yToTick(c,y),tick=clamp(snap(rawTick),col.startTick,col.endTick);
    return {colIndex:c,tick,rawTick,ms:toMs(tick),lane:(x-trackLeft(c))/laneW,
      inGutter:x>=colLeft(c)&&x<trackLeft(c),inTrack:x>=trackLeft(c)-2&&x<=trackRight(c)+2,
      inColumnY:y>=colTop(c)-10&&y<=baselineY+10};
  }
  return {...model,viewport,fitZoom,effectiveZoom,trackW,laneW,colStride,pxPerTick,contentW,contentH,maxColH,
    maxScrollX,maxScrollY,scrollX,scrollY,baselineY,firstCol,lastCol,colLeft,trackLeft,trackRight,
    colTop,laneToX,tickToY,yToTick,tickToCol,msToPoint,pointToTime};
}

export function columnRange(note,L){
  const start=L.toTick(note.ms??note.startMs),end=L.toTick(note.endMs);
  return [L.tickToCol(start),L.tickToCol(Math.max(start,end-1e-6))];
}

export function clipSustainedToColumns(note,L){
  const [c0,c1]=columnRange(note,L),parts=[];
  const a=L.toTick(note.ms??note.startMs),b=L.toTick(note.endMs);
  for(let c=Math.max(c0,L.firstCol);c<=Math.min(c1,L.lastCol);c++){
    const col=L.columns[c],start=Math.max(a,col.startTick),end=Math.min(b,col.endTick);
    if(end<=start)continue;
    parts.push({colIndex:c,segStartTick:start,segEndTick:end,segStartMs:L.toMs(start),segEndMs:L.toMs(end),
      continuedFromPrev:c>c0,continuesToNext:c<c1});
  }
  return parts;
}

export function computeLod({trackW}){
  return trackW<84?0:trackW<140?1:2;
}

export function headBounds(L,i,p,lod){
  const l=clamp(p.l,0,16),r=clamp(p.r+1,0,16);
  const left=L.trackLeft(i),edge=L.trackRight(i);
  let x,right;
  if(r>l){
    const inset=Math.min(.45,(r-l)*L.laneW/4);
    x=clamp(L.laneToX(i,l)+inset,left,edge);
    right=clamp(L.laneToX(i,r)-inset,left,edge);
  }else{
    if(p.kind==='mine')return null;
    // Keep off-stage events inspectable at the nearest edge of their own track.
    const w=Math.min(3,L.trackW);
    x=p.r<0?left:edge-w;
    right=p.r<0?left+w:edge;
  }
  const h=lod===2?14:lod===1?10:clamp(Math.round(L.laneW*1.4),5,7);
  const y=L.tickToY(i,L.toTick(p.ms)),top=y-h/2-(p.kind.startsWith('air')?h+1:0);
  return {x,r:right,top,bottom:top+h,colIndex:i};
}

export function cutAt(cuts,x,y){
  return cuts.findLast(q=>Math.abs(y-q.y)<=6&&x>=q.x-6&&x<=q.r+6);
}

function hitsHead(q,x,y,padded){
  const pad=padded?Math.max(2,(12-(q.bottom-q.top))/2):0;
  return x>=q.x&&x<=q.r&&y>=q.top-pad&&y<=q.bottom+pad;
}

function hitsSpan(p,L,c,ms,x){
  const [l,r]=spanAt(p,ms);
  return x>=L.laneToX(c,l)-2&&x<=L.laneToX(c,r)+2;
}

export function hitTestMulti(shapes,sustainedList,L,x,y){
  // At overview zoom a ground head's padded hit box can reach the center
  // of the AIR just above it. Prefer painted bounds before padding.
  const head=shapes.findLast(q=>hitsHead(q,x,y,false))??shapes.findLast(q=>hitsHead(q,x,y,true));
  if(head)return head;
  const {colIndex:c,ms,inTrack,rawTick,tick}=L.pointToTime(x,y);
  if(!inTrack||Math.abs(rawTick-tick)>1e-6)return;
  return sustainedList.findLast(({p})=>{
    if(ms<=p.ms||ms>=p.endMs)return false;
    return hitsSpan(p,L,c,ms,x);
  });
}

// Keep the normal pick first. A painted head can obscure several long
// notes, and their heads can be in a different column or above this row.
export function hitLayersMulti(shapes,bodies,L,x,y){
  const ids=new Set();
  for(const padded of [false,true]){
    for(let i=shapes.length-1;i>=0;i--){
      const q=shapes[i];
      if(q.n&&hitsHead(q,x,y,padded))ids.add(q.n.eventIndex);
    }
    if(ids.size)break;
  }
  if(!bodies.length)return [...ids];
  const {colIndex:c,ms,inTrack,rawTick,tick}=L.pointToTime(x,y);
  if(!inTrack||Math.abs(rawTick-tick)>1e-6)return [...ids];
  const edges=[];
  for(let i=bodies.length-1;i>=0;i--){
    const {n,p}=bodies[i];
    if(!n||ms<p.ms-1e-6||ms>p.endMs+1e-6||!hitsSpan(p,L,c,ms,x))continue;
    if(ms>p.ms&&ms<p.endMs)ids.add(n.eventIndex);
    else{
      // Include the displaced AIR head's base and painted end lines, but
      // only on the side of the column break where the strip is visible.
      const [first,last]=columnRange(p,L);
      if(first<=c&&c<=last)edges.push(n.eventIndex);
    }
  }
  for(const id of edges)ids.add(id);
  return [...ids];
}

// Preview and selection use the same ordered endpoints, even for a backwards drag.
export function marquee(L,{x,y,u,v}){
  const left=Math.min(x,u),right=Math.max(x,u),top=Math.min(y,v),bottom=Math.max(y,v);
  const a=L.pointToTime(x,y),b=L.pointToTime(u,v);
  if(a.colIndex===b.colIndex)return {rects:[{left,right,top,bottom}]};
  const [lo,hi]=a.colIndex<b.colIndex?[a,b]:[b,a],rects=[];
  for(let c=lo.colIndex;c<=hi.colIndex;c++){
    rects.push({left:L.trackLeft(c),right:L.trackRight(c),
      top:c===hi.colIndex?L.tickToY(c,hi.tick):L.colTop(c),
      bottom:c===lo.colIndex?L.tickToY(c,lo.tick):L.baselineY});
  }
  return {rects,start:lo.tick,end:hi.tick};
}

export function selectInMarquee(allNotes,shapes,L,box){
  const {x,y,u,v,keep=[]}=box,ids=new Set(keep);
  if(Math.hypot(x-u,y-v)>=3){
    const {rects,start,end}=marquee(L,box);
    if(start!=null){
      for(const n of allNotes){
        const t=L.useTicks&&Number.isFinite(n.tick)?n.tick:L.toTick(n.ms);
        if(t>=start&&t<=end)ids.add(n.eventIndex);
      }
    }else{
      const {left,right,top,bottom}=rects[0];
      for(const q of shapes)if(q.r>=left&&q.x<=right&&q.bottom>=top&&q.top<=bottom)ids.add(q.n.eventIndex);
    }
  }
  return [...ids].sort((a,b)=>a-b);
}

export function computeFollowScroll(L,nowMs,{playing=false,forceReveal=false}={}){
  const {width,height}=L.viewport,{colIndex:c,y}=L.msToPoint(nowMs);
  let {scrollX,scrollY}=L;
  const pad=forceReveal?10:20;
  const outX=L.trackLeft(c)<pad||L.trackRight(c)>width-pad;
  const outY=L.maxScrollY>0&&(y<PAD_TOP+24||y>height-PAD_BOTTOM-24);
  if(playing||forceReveal){
    if(outX||(forceReveal&&outY))scrollX+=L.colLeft(c)-width*(forceReveal ? .30 : .18);
    if(outY||(forceReveal&&outX))scrollY+=y-height*(forceReveal ? .55 : .65);
  }
  return {scrollX:clamp(scrollX,0,L.maxScrollX),scrollY:clamp(scrollY,0,L.maxScrollY)};
}

export function computeZoomAroundPoint(model,viewport,view,nextZoom,x,y){
  const prev=computeLayout(model,viewport,view);
  const {colIndex:c,tick,lane}=prev.pointToTime(x,y);
  const zoom=clamp(nextZoom,MIN_ZOOM,MAX_ZOOM);
  // Measure absolute offsets from the unscrolled origin on both axes.
  const next=computeLayout(model,viewport,{fitMode:false,zoom,scrollY:0});
  return {zoom,fitMode:false,scrollX:clamp(next.laneToX(c,lane)-x,0,next.maxScrollX),
    scrollY:clamp(next.tickToY(c,tick)-y,0,next.maxScrollY)};
}
