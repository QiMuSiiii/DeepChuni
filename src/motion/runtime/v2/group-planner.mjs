import {motorBudget} from './visibility.mjs';
// Geometry-only motion compiler. A strike is a physical action, not a sensor mask.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const mid=n=>(clamp(n.l,0,16)+clamp(n.r+1,0,16))*.5;
export const ground=n=>n.kind==='tap'||n.kind==='flick'||n.kind==='slide'||n.kind==='hold';

const side=x=>x<=8?'L':'R';

export function spanAt(n,ms,cut=Infinity) {
  if(!n.nodes?.length || n.kind==='hold')return [n.l,n.r+1];
  const a=n.nodes;
  let j=0,hi=a.length;
  while(j+1<hi){const m=(j+hi)>>>1;if(a[m].ms<=ms&&a[m].ms<=cut)j=m;else hi=m}
  const p=a[j],q=a[j+1];
  if(!q||q.ms>cut||p.ms>=ms)return [p.l,p.r+1];
  const u=clamp((ms-p.ms)/(q.ms-p.ms),0,1);
  return [p.l+(q.l-p.l)*u,1+p.r+(q.r-p.r)*u];
}
function families(rows,readMs) {
  // Keep a complete stroke. Once the direction is established, all later
  // points extend its hand path without revisiting the first strike.
  const g=rows.filter(a=>a.g.length);
  const rub=new Map(),roll=new Map();
  for(let i=0;i<g.length;i++){
    const r=g[i],cut=r.t+readMs(r);
    if(r.g.length!==1 || r.g[0].kind!=='tap'||rub.has(r)||roll.has(r))continue;
    const single=q=>q&&q.g.length===1&&q.g[0].kind==='tap';
    // Adjacent two-finger rolls migrate as a pair. Check both directions.
    const four=g.slice(i,i+4);
    if(four.length===4&&four[3].t<=cut&&four.every((q,j)=>single(q)&&(!j||q.t-four[j-1].t<=47))){
      const [a,b,c,d]=four.map(q=>mid(q.g[0])),s=Math.sign(b-a);
      if(s*(c-a)>=5&&s*(b-a)>1&&s*(d-c)<-1&&s*(d-a)>1&&s*(c-b)>1&&
         Math.max(Math.abs(b-a),Math.abs(d-c))<=4.6&&Math.abs(b-d)<=3.5) {
        for(let j=0;j<4;j++)roll.set(four[j],{h:(j<2)===(s>0)?'L':'R',digit:j%2===0?3:1});
        continue;
      }
    }
    let j=i+1,s=0;
    while(j<g.length && g[j].t<=cut&&g[j].t-g[j-1].t<=39&&
          g[j].g.length===1&&['tap','flick'].includes(g[j].g[0].kind)){
      const dx=mid(g[j].g[0])-mid(g[j-1].g[0]);
      if(Math.abs(dx)<.55||Math.abs(dx)>4.6||s&&s*dx<0)break;
      s=Math.sign(dx);j++;
    }
    if(j-i<3)continue;
    const first=mid(r.g[0]),last=mid(g[j-1].g[0]);
    const h=side((first+last)*.5);
    if(Math.abs(last-first)<2.7)continue;
    const stroke={first:r.t,last:g[j-1].t,dir:s,h,notes:[],wide:Math.abs(last-first)>6};
    for(let m=i;m<j;m++){
      const row=g[m];rub.set(row,stroke);stroke.notes.push(row.g[0]);
    }
  }
  return {rub,roll};
}
function entry(n,h,role,stroke) {
  const finger=h+'3';
  return {noteId:n.id,noteKind:n.kind,ms:n.ms,hand:h,role,fingers:[finger],strikes:[finger],
    primaryFinger:finger,assistFinger:null,isMultiFinger:false,attackMs:n.ms,offsetMs:0,
    gestureId:stroke?'s'+stroke.notes[0].id:null,gestures:[],badgeText:finger,shortBadge:finger};
}
export function partition(notes,plan) {
  const rows=[],idx=new Map();
  for(const [i,n] of notes.entries()){
    idx.set(n.id,i);
    let r=rows.at(-1);
    if(!r||n.ms-r.t>1e-5)rows.push(r={t:n.ms,tick:n.tick,g:[],a:[],i});
    if(ground(n))r.g.push(n);
    else if(n.kind!=='mine')r.a.push(n);
  }
  const limited=plan.mode==='lookahead';
  const span=r=>limited?(plan.lookaheadMsByEvent?.[r.i]??plan.lookaheadMs):Infinity;
  const readMs=r=>limited?motorBudget(span(r)).read:Infinity;
  const {rub,roll}=families(rows,readMs);
  const through=plan.human!==false&&plan.followFlow!==false;
  const info={windows:0,committed:0,cooling:0,bricks:0,sweeps:new Set(rub.values()).size,rolls:roll.size,locks:0,flights:0,
    guided:0,neuralGroups:0,changedByPrior:0,split:0,rail:0};
  const map={},jobs=[],airs=[],last={L:{t:-1e6,x:4},R:{t:-1e6,x:12}},up={L:-1e6,R:-1e6},prevTick={};
  const rails=[];let lock=null;
  const pred=n=>plan.predictions?.[idx.get(n.id)];
  for(const r of rows) {
    const {t,g,a}=r,cut=t+readMs(r);
    for(let j=rails.length-1;j>=0;j--)if(rails[j].n.endMs<=t+1)rails.splice(j,1);
    if(lock?.end<=t+.01)lock=null;
    const sweep=rub.get(r),run=roll.get(r);
    const endX=n=>{
      if(n.kind!=='slide')return mid(n);
      const v=spanAt(n,t+Math.min(readMs(r),180),cut);
      return (v[0]+v[1])/2;
    };
    if(g.length>1)g.sort((x,y)=>mid(x)-mid(y)||endX(x)-endX(y)||x.id-y.id);
    const splitFan=g.length>1&&g.some((n,i)=>n.kind==='slide'&&g.some((q,b)=>i!==b&&q.kind==='slide'&&Math.abs(mid(q)-mid(n))<1.5&&Math.abs(endX(n)-endX(q))>=3.8));
    const cooling=h=>t>up[h]&&((r.tick-prevTick[h]===48&&t-up[h]<230)||t-up[h]<=162);
    const brick=g.length>=3&&!splitFan&&g.every(q=>q.kind==='tap'||q.kind==='hold')&&mid(g[0])<5&&mid(g.at(-1))>11;
    const sc=g.map(n=>mid(n)),center=g.length?sc.reduce((x,y)=>x+y)/g.length:8;
    const inReach=g.length<2||g[1].l-g[0].r-1<=3.65;
    const catchable=g.length>0&&g.length<=2&&inReach&&Math.abs(center-8)<=3.2&&g.every(n=>n.kind==='tap');
    const ups=a.filter(n=>n.airDir?.startsWith('up'));
    const liftSet=new Set(ups.map(n=>side(mid(n))));
    const spring=liftSet.size===1&&g.length>=2&&g.every(n=>n.kind==='tap')&&a.some(n=>n.airDir?.startsWith('down'))?
      [...liftSet][0]:null;
    const catchH=catchable&&cooling('L')!==cooling('R')?cooling('L')?'R':'L':null;
    const held={L:[],R:[]};
    for(const j of rails){
      const [l,h]=spanAt(j.n,t,cut);
      held[j.h].push((l+h)*.5);
    }
    const choose=w=>{
      let best=Infinity,split=0;
      for(let i=0;i<=g.length;i++){
        let cost=0;
        for(const h of ['L','R']){
          const end=h==='L'?i:g.length,start=h==='L'?0:i;
          if(start===end)continue;
          const x=(sc[start]+sc[end-1])/2;
          const reach=Math.max(0,g[end-1].l-g[start].r-1);
          const side=Math.max(0,h==='L'?x-8:8-x);
          const gap=t-last[h].t,dx=Math.abs(x-last[h].x);
          cost+=.14+side*.67+.09*dx*Math.max(0,1-gap/800)+Math.max(0,dx-1.7)*Math.max(0,1-gap/250)*.78;
          cost+=.35*Math.max(0,sc[end-1]-sc[start]-2.3)+24*Math.max(0,reach-4.25)**2;
          if(reach>2 && start===0 && end===g.length && g.length===2&&!catchH)cost+=3.8;
          for(const centre of held[h])cost+=.97*Math.max(0,Math.abs(centre-x)-3.5);
          if(lock?.h===h && t<lock.end)cost+=55;
          if(cooling(h))cost+=3.6;
          if(catchH&&h!==catchH)cost+=7.5;
          if(sweep&&h!==(sweep.wide?(through?sweep.owner??(mid(sweep.notes[0])<=8?'L':'R'):(x<=8?'L':'R')):sweep.h))cost+=sweep.first===t?4:8;
          if(run&&h!==run.h)cost+=24;
          if(sweep?.owner && h!==sweep.owner)cost+=sweep.wide?(through&&!rails.length&&!lock?18:0):120;
          for(let j=start;j<end;j++){
            if(splitFan&&((endX(g[j])<8)!==(h==='L')))cost+=50;
            if(brick&&((sc[j]<8)!==(h==='L'))) cost+=50;
            const p=pred(g[j]);
            if(w&&p){
              const prob=p.handProbs[h==='L'?0:1];
              cost+=w*(1-prob);
            }
          }
        }
        if(cost<best){best=cost;split=i}
      }
      return split;
    };
    const split=choose(1.8);
    if(g.length){
      info.neuralGroups++;
      if(split!==choose(0)) info.changedByPrior++;
      if(brick)info.bricks++;
      if(split>0&&split<g.length)info.split++;
      if(catchH&&((split===0&&catchH==='R')||(split===g.length&&catchH==='L')))info.cooling++;
    }
    for(const [index,n] of g.entries()){
      const h=index<split?'L':'R',x=sc[index];
      if(sweep)sweep.owner=h;
      const role=n.kind==='flick'?'FLICK':sweep?'TAP_SLIDE':run?'ROLL':n.kind!=='tap'?n.kind.toUpperCase():
        brick?'PALM':g.length>1?'SPLIT':'TAP';
      const j={n,t,h,p:pred(n),x,role,sweep,run,brick,catch:catchH===h&&g.length===2,
        group:r,cut,span:span(r),read:readMs(r),fork:splitFan,exitX:splitFan?endX(n):undefined,entry:map[n.id]=entry(n,h,role,sweep)};
      jobs.push(j);
      if(n.kind==='hold'||n.kind==='slide'){rails.push(j);info.rail++}
      last[h]={x,t};
    }
    for(const n of a){
      const x=mid(n),p=pred(n);
      const parent=map[n.parentId];
      const nearest=g.reduce((b,n)=>!b||Math.abs(mid(n)-x)<Math.abs(mid(b)-x)?n:b,null);
      const sustain=(n.kind==='airslide'||n.kind==='airhold'||n.kind==='crush')&&n.endMs-t>=Math.min(60,readMs(r));
      let h=lock?.h??parent?.hand??(nearest?map[nearest.id]?.hand:null)??(p?.hand||side(x));
      if(a.length>=2&&g.length>=2&&Math.abs(x-8)>3.5&&Math.abs(mid(nearest)-x)<2.2&&!lock)h=map[nearest.id].hand;
      if(spring)h=n.airDir?.startsWith('down')?(spring==='L'?'R':'L'):spring;
      if(sustain&&!lock){
        lock={h,end:n.endMs};info.locks++;
      }
      if(lock&&sustain)lock.end=Math.max(lock.end,n.endMs);
      if(n.airDir?.startsWith('up')){up[h]=t;prevTick[h]=n.tick}
      const q={n,t,h,x,p,sustain,spring,span:span(r),read:readMs(r),entry:map[n.id]=entry(n,h,'AIR')};
      airs.push(q);
    }

  }
  for(const n of notes)if(!map[n.id])map[n.id]={noteId:n.id,hand:null,role:'MINE',fingers:[],strikes:[],badgeText:'',shortBadge:''};
  info.committed=notes.length;
  return {map,jobs,airs,info,rows};
}
