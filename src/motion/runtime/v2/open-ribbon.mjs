// Follow a previously completed *visible* stroke, or open two spare fingers.
// Never access the hidden continuation. No new judgement head, no sensor mask.
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const origin=a=>(a.l+a.r+1)*.5;
export function rememberRails(jobs,info) {
  info.recallRails=0;info.brace=0;info.support=0;
  const prior=new Map(),pending=[];
  // Remember an *observed* HOLD starting under the same ribbon.
  // Its end may be used only at a subsequent, already visible release.
  if(info.openCatch){
    let at,group=[];
    const mark=()=>{
      if(group.length<2)return;
      for(const j of group)if(j.n.kind==='slide'&&j.n.r-j.n.l>=3&&
         (j.n.l<=.5||j.n.r>=14.5)){
        const p=group.find(b=>b.n.kind==='hold'&&b.n.l===j.n.l&&b.n.r===j.n.r);
        if(p)j.twinHold=p;
      }
    };
    for(const j of jobs){
      if(j.t!==at){mark();group=[];at=j.t}
      group.push(j);
    }
    mark();
  }
  for(const j of jobs){
    if(!Number.isFinite(j.read)||j.n.kind!=='slide')continue;
    const n=j.n;
    for(let i=0;i<pending.length;){
      const q=pending[i];
      // At the current onset only past, completed strokes may be recalled.
      if(q.endMs>j.t+.00001){i++;continue}
      pending.splice(i,1);
      const key=q.l+':'+q.r;
      prior.set(key,q);
    }
    const ref=prior.get(n.l+':'+n.r);
    if(ref && j.t-ref.endMs<4600 && ref.nodes?.length===2){
      const a=ref.nodes[0],b=ref.nodes[1],dur=b.ms-a.ms;
      if(dur>j.read && dur<3000 && Math.abs(origin(b)-origin(a))>2.7){
        j.example={dx:origin(b)-origin(a),dt:dur};
      }
    }
    pending.push(n);
  }
}

// A cluster that oscillated together before entering an unknown segment
// may still be moving. Use only completed bends, independent of tail length.
function exitPace(nodes,i){
  if(i<4)return 0;
  let d=0,duration=0,last=0,cycles=0,travel=0;
  for(let p=i;p>0&&nodes[i].ms-nodes[p-1].ms<815;p--){
    const dt=nodes[p].ms-nodes[p-1].ms;
    if(dt<=0||dt>184)break;
    const dx=origin(nodes[p])-origin(nodes[p-1]);
    duration+=dt;
    if(Math.abs(dx)<.28)continue;
    if(Math.abs(dx)>2.25)break;
    travel+=Math.abs(dx);
    if(!last)d=Math.sign(dx);
    else if(last*dx<0)cycles++;
    last=dx;
  }
  if(cycles<3||travel<3||duration<200)return 0;
  return d*clamp(.24*travel/duration,.0012,.00285);
}
export function openRibbon(j,ms,cut,info) {
  if(!Number.isFinite(cut)||j.n.endMs<=cut)return;
  const a=j.n.nodes;
  if(!a?.length)return;
  let i=j.prevNode??0;
  while(i+1<a.length&&a[i+1].ms<=ms)i++;
  j.prevNode=i;
  if(i+1<a.length&&a[i+1].ms<=cut)return;
  const age=ms-a[i].ms;
  if(age<30)return;
  const r=j.example;
  if(!i&&r&&age<r.dt){
    if(!j.recalled){info.recallRails++;j.recalled=true}
    return {age,dx:r.dx*age/r.dt};
  }
  if(j.lastExit!==i){j.pace=exitPace(a,i);j.lastExit=i}
  return {age,dx:0,pace:j.pace};
}

// A palm may fan its fingers only when the other contacts and an incoming
// tap leave room. The joint solver can decline an unreachable contact.
export function openGrip(L,R,k,info){
  const a=L.slots[k],b=R.slots[k];
  if(!a.length&&!b.length)return;
  // An exposed pair can sweep across the board together, or the inner
  // ribbon can continue toward the free hand. Offer a resting transfer
  // with that hand before the old palm would have to split or cross.
  for(const [used,idle] of [[L,R],[R,L]]){
    const pile=used.slots[k];
    if(pile.length!==2||idle.slots[k].length||idle.soft[k]||idle.reserved[k]||idle.holdArm[k])continue;
    if(pile.some(v=>!v.open||v.on||v.open.dx||v.open.age<154||v.open.incoming||
         v.merged?.length||v.j.read<125||v.r-v.l>3.9||v.kind!=='slide'))continue;
    const s=idle.s,inner=pile[s>0?1:0],edge=pile[s>0?0:1];
    const separation=s*(inner.x-edge.x);
    if(separation<2.25||separation>5.5||s*(8-inner.x)<.82||s*(8-inner.x)>4.4||s*(8-edge.x)<4.62)continue;
    if(Math.abs(inner.open.age-edge.open.age)>80)continue;
    const progress=clamp((inner.open.age-154)/290,0,1);
    const add=dx=>{
      const x=inner.x+dx*s;
      idle.slots[k].push({j:inner.j,x,l:x-.27,r:x+.27,bar:true,on:false,kind:'slide',
        role:'SUPPORT',support:true,flow:true});
    };
    add(2.34);add(3.58+progress*.38);
    if(progress>.45)add(5.15+progress*.62);
    idle.slots[k].sort((l,r)=>l.x-r.x);
    info.edgeRelay=(info.edgeRelay??0)+1;
    info.support+=idle.slots[k].length;
    return;
  }
  // Multiple ribbons leaving a common origin. Rest both thumbs by the
  // seam; spread outer fingers only if both hands remain available.
  // Number of visible heads matters, not the eventual direction of travel.
  if(a.length+b.length===1){
    const c=(a[0]??b[0]),copies=(c.merged?.length??0)+1;
    const g=c.open;
    const broad=copies===1&&c.r-c.l>=7.3&&g?.age>=175;
    if((broad||copies>1)&&g&&c.bar&&!c.on&&!g.incoming&&!g.dx&&g.age>=92&&
       !L.reserved[k]&&!R.reserved[k]&&!L.soft[k]&&!R.soft[k]&&
       !L.holdArm[k]&&!R.holdArm[k]&&c.j.read>=125&&
       (broad||c.merged.every(j=>j.n.kind==='slide'&&j.n.l===c.j.n.l&&j.n.r===c.j.n.r&&Math.abs(j.t-c.j.t)<.1))){
      const centre=(c.l+c.r)*.5,width=c.r-c.l;
      if(Math.abs(centre-8)<1.1&&(copies>=3||width>5.5)){
        const left=a.length>0,open=clamp((g.age-85)/(copies>=3?630:910),0,1);
        const core=broad&&g.age>2650&&width>13;
        const span=core?2.62-1.98*clamp((g.age-2650)/1600,0,1):clamp((width-1)*.27,.54,broad?2.62:1.44);
        const base=clamp(centre+(left?-1:1)*span,c.l+.04,c.r-.04);
        c.x=base;c.l=Math.max(c.l,base-.22);c.r=Math.min(c.r,base+.22);
        c.flow=true;
        for(const tr of [L,R]){
          const add=x=>tr.slots[k].push({j:c.j,x,l:x-.23,r:x+.23,bar:true,on:false,
            kind:'slide',role:'SUPPORT',support:true,flow:true});
          const s=tr.s;
          // One central resting point per hand. A wide double holds a little
          // farther out than a narrow cluster of four to six strands.
          if(!tr.slots[k].length)add(centre+s*span);
          const pad=centre+s*(span+1.46+open*.22);
          if(open>.05)add(pad);
          if(open>.35)add(centre+s*(span+2.64+open*1.16));
          tr.slots[k].sort((u,v)=>u.x-v.x);
        }
        info.dualFan=(info.dualFan??0)+1;
        info.support+=a.length+b.length-1;
        return;
      }
    }
  }
  // With two groups under one hand keep a centring grip. Reusing the
  // extreme point of the last reach can otherwise leave a thumb stuck on a
  // widening bar even when there is room to relax it.
  for(const tr of [L,R]){
    const q=tr.slots[k];
    if(q.length!==2||q.some(c=>c.on||!c.bar||c.support||!c.open||c.open.incoming))continue;
    const [l,r]=q;
    if(l.x>=r.x||Math.max(l.open.age,r.open.age)<100)continue;
    if((l.merged?.length??0)+(r.merged?.length??0)<2)continue;
    if(l.open.pace*r.open.pace>0&&l.merged?.length&&r.merged?.length&&
       !l.mixed&&!r.mixed&&Math.abs(l.open.age-r.open.age)<60){
      // Move the entire open palm in phase. When the next bend appears
      // that interval becomes an observed anchor and this prior stops.
      const pace=(l.open.pace+r.open.pace)*.5;
      const dx=clamp(pace*(Math.min(l.open.age,r.open.age)-75),Math.max(-6,.32-l.l),Math.min(6,15.68-r.r));
      for(const c of q){c.x+=dx;c.l+=dx;c.r+=dx;c.flow=true}
      info.carried=(info.carried??0)+1;
    }
    const c0=clamp((l.l+l.r)*.5,l.r-1.65,l.r);
    const c1=clamp((r.l+r.r)*.5,r.l,r.l+1.65);
    if(c1-c0>4.12||c1-c0<1.85)continue;
    l.x=clamp(c0,l.l,l.r);r.x=clamp(c1,r.l,r.r);
    for(const c of q){c.l=Math.max(c.x-.44,c.l);c.r=Math.min(c.x+.44,c.r)}
    info.brace++;
  }
  // An isolated stroke in the other hand need not collapse this fan.
  for(const tr of [L,R]){
    const list=tr.slots[k],other=tr===L?R:L;
    if(list.length!==1)continue;
    const c=list[0],g=c.open;
    if(!g||c.support||c.on||g.age<80||c.j.read<95||g.incoming||tr.reserved[k])continue;
    const x=c.x,h=tr.s,s=x<8?1:-1;
    const copies=(c.merged?.length??0)+1;
    if(Math.abs(x-8)<1.8&&copies<3&&
       !(c.r-c.l<2.6&&g.age>235&&other.slots[k].some(v=>v.bar&&!v.support)))continue;
    if(c.r-c.l>6)continue;
    const step=clamp((g.age-30)/135,.4,1);
    const add=(dst,v)=>{
      if(v<.45||v>15.55||dst.slots[k].some(y=>Math.abs(y.x-v)<.87))return;
      dst.slots[k].push({j:c.j,x:v,l:v-.24,r:v+.24,bar:true,on:false,kind:'slide',
        role:'SUPPORT',support:true});
      info.support++;
    };
    // A known moving pattern is secured either side of its recalled path.
    if(g.dx){
      add(tr,x-1.31);add(tr,x+1.31);
    }else if(copies<3 && x>=2.45 && x<=13.55){
      // Unknown single rails can contract toward the edge as well as
      // travel inward. Keep the initial grip and fan on both sides.
      const r=1.82*step;
      c.l=Math.max(c.l,x-.38);c.r=Math.min(c.r,x+.38);
      add(tr,Math.max(.43,x-r));add(tr,Math.min(15.57,x+r));
    }else{
      const u=clamp(x+s*.5,c.l,c.r);
      c.x=u;
      c.l=Math.max(c.l,u-.36);c.r=Math.min(c.r,u+.36);
      add(tr,u+s*1.56*step);add(tr,u+s*3.24*step);
      const grip=other.slots[k];
      const spare=grip.length===0||(copies>=3&&grip.length===1&&grip[0].bar&&!grip[0].on&&
                    !grip[0].support&&s*(grip[0].x-u)>=5.2&&s*(grip[0].x-u)<10.2);
      if(spare&&!other.soft[k]&&!other.reserved[k]&&!other.holdArm[k]&&
         g.age>(copies>=3?115:360)&&s===-h&&s*(8-u)>4.6){
        // If the opposite hand is already holding, reach with its nearest
        // spare finger. Preserve the original grip and the arm corridor.
        const base=grip.length?grip[0].x:null;
        for(const dist of [5.02,6.74,8.35]){
          const w=u+s*dist;
          if(base==null||Math.abs(w-base)<4.18)add(other,w);
        }
        grip.sort((m,n)=>m.x-n.x);
      }
    }
    list.sort((m,n)=>m.x-n.x);info.brace++;
  }
}
