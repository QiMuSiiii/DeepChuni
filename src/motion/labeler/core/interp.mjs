export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const mix=(a,b,u)=>a+(b-a)*u;
export const cosine=u=>.5-.5*Math.cos(Math.PI*clamp(u,0,1));

function endpoint(h,g,d,e){
  const m=((2*h+g)*d-h*e)/(h+g);
  return m*d<=0?0:Math.sign(m)*Math.min(Math.abs(m),3*Math.abs(d));
}
// Shape-preserving endpoint slopes and weighted harmonic interior slopes.
export function pchip(points,key='x'){
  const n=points.length,h=[],d=[],m=[];
  if(!n)throw Error('缺少插值点');
  for(let i=0;i<n-1;i++){
    h[i]=points[i+1].ms-points[i].ms;
    if(h[i]<=0)throw Error('锚点时间必须递增');
    d[i]=(points[i+1][key]-points[i][key])/h[i];
  }
  m[0]=m[n-1]=d[0]??0;
  if(n>2){
    m[0]=endpoint(h[0],h[1],d[0],d[1]);
    m[n-1]=endpoint(h.at(-1),h.at(-2),d.at(-1),d.at(-2));
    for(let i=1;i<n-1;i++){
      const a=2*h[i]+h[i-1],b=h[i]+2*h[i-1];
      m[i]=d[i-1]*d[i]<=0?0:(a+b)/(a/d[i-1]+b/d[i]);
    }
  }
  return ms=>{
    if(ms<=points[0].ms)return points[0][key];
    if(ms>=points[n-1].ms)return points[n-1][key];
    let i=0,r=n-1;
    while(r-i>1){const j=(i+r)>>1;if(points[j].ms<=ms)i=j;else r=j}
    const p=points[i],q=points[i+1],u=(ms-p.ms)/h[i],v=1-u;
    if(p.interp==='hold')return p[key];
    if(p.interp==='linear')return mix(p[key],q[key],u);
    return mix(p[key],q[key],u*u*(3-2*u))+h[i]*u*v*(v*m[i]-u*m[i+1]);
  };
}
export function wristCurve(anchors,blendMs=120){
  const groups=[];
  for(const a of [...anchors].sort((a,b)=>a.ms-b.ms)){
    const g=groups.at(-1),p=g?.at(-1);
    if(p&&a.ms===p.ms)throw Error('同一只手的锚点时间重复');
    if(p&&p.groupId===a.groupId&&(a.groupId||a.ms-p.ms<=800))g.push(a);
    else groups.push([a]);
  }
  const curves=groups.map(g=>({start:g[0].ms,end:g.at(-1).ms,
    x:pchip(g),zCm:pchip(g,'zCm'),deckV:pchip(g,'deckV')}));
  return (ms,base)=>{
    let l=0,r=curves.length;
    while(l<r){const j=(l+r)>>1;if(curves[j].end<ms)l=j+1;else r=j}
    const prev=curves[l-1],next=curves[l];
    const a=prev?cosine(1-(ms-prev.end)/blendMs):0,b=next?cosine(1-(next.start-ms)/blendMs):0;
    if(!a&&!b)return base;
    // Overlapping fades meet continuously, preserving both group endpoints.
    const u=a===1?0:b===1?1:b*(1-a)/(a*(1-b)+b*(1-a));
    const weight=1-(1-a)*(1-b);
    const value=k=>mix(base[k],mix(prev?.[k](ms)??0,next?.[k](ms)??0,u),weight);
    return {x:value('x'),zCm:value('zCm'),deckV:value('deckV'),anchored:true};
  };
}
