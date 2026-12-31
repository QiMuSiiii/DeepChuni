import {U_ROOT,ABD_CAP} from './digit-ik.mjs';

// Call compactFit(tr) once after filling tr.forms, before channel().
// Only the current contact and past reach intervals are used.
const pairs=[[1,2],[2,3]];
const clamp=(x,l,r)=>Math.max(l,Math.min(x,r));

function pose(f,ds,s){
  let l=.55,r=15.45,x=0;
  for(let i=0;i<2;i++){
    const d=ds[i],a=f.dots[i]-s*U_ROOT[d],w=ABD_CAP[d]-.03;
    l=Math.max(l,a-w);r=Math.min(r,a+w);x+=a*.5;
  }
  return l<=r?{ds,l,r,x:clamp(x,l,r)}:null;
}

export function compactFit(tr){
  const {forms,slots,s}=tr,locked=new WeakMap(),home=8+s*3.4;
  let lo=home,hi=home,last=-Infinity;
  for(let k=0;k<tr.n;k++){
    const f=forms[k],cells=slots[k];
    if(!f?.rigid){
      if(cells.length)last=-Infinity;
      continue;
    }
    const gap=k-last;
    if(f.ds.length===2 && ['flick','join','beat'].includes(f.mode)){
      const j=cells[0].j;
      let ds=locked.get(j);
      if(!ds && cells.every(c=>c.on)){
        let best=Infinity;
        for(const pair of pairs){
          const p=pose(f,pair,s);
          if(!p)continue;
          const reach=Math.max(0,p.l-hi,lo-p.r);
          const excess=Math.max(0,reach-.72*gap);
          const travel=Math.max(0,p.x-hi,lo-p.x);
          const cost=6*excess+travel/gap+.08*Math.abs(p.x-home)
            +.12*(pair[0]!==f.ds[0]);
          if(cost<best){best=cost;ds=pair}
        }
        if(ds)for(const c of cells)locked.set(c.j,ds);
      }
      // Translate the root pair together; the entire fingertip path stays put.
      if(ds && ds[0]!==f.ds[0] && cells.every(c=>locked.get(c.j)===ds)){
        const p=pose(f,ds,s);
        if(p)Object.assign(f,p);
      }
    }
    const span=f.mode==='rub'?.32:['red','return','stair'].includes(f.mode)?.22:.72;
    const l=Math.max(f.l,f.x-span),r=Math.min(f.r,f.x+span);
    lo=clamp(lo-.72*gap,l,r);
    hi=clamp(hi+.72*gap,l,r);
    last=k;
  }
}
