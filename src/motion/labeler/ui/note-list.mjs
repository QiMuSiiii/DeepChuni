import {gestures,verified,airborne} from '../core/schema.mjs';
import {timecode} from './progress-panel.mjs';
import {sharedNote} from './site.mjs';

const names={tap:'TAP',hold:'HOLD',slide:'SLIDE',air:'AIR',airhold:'A-HLD',airslide:'A-SLD',airaction:'A-ACT',crush:'CRUSH',flick:'FLICK'};
const hand={L:'左',R:'右',BOTH:'双'};
const passiveLabel=n=>n.ignoreAirMotion?'借挥':n.ignoreHoldBody?'借按':
  !n.slideRelays?.some(p=>p.ignoreMotion)?null:
    n.slideRelays.every(p=>p.ignoreMotion)?(airborne(n)?'借挥':'借按'):'分段忽略';
const shortAction={press:'指压',palm:'掌击',sweep:'滑扫',beat:'接拍',flick:'腕拨',palm_flick:'掌拨',glide:'随条',rub_protect:'保护搓',rub_sustain:'慢搓',counter:'对切',fixed_brace:'定掌',air_dip:'落弹'};
export function describeNote(n){
  const kind=n.isEx&&n.kind==='tap'?'EX':names[n.kind]??n.kind;
  const borrowed=passiveLabel(n);
  if(borrowed)return {kind,action:borrowed,hand:'—',digits:'',time:timecode(n.ms)};
  const action=gestures[n.primitive]?.[n.subPrimitive]??n.subPrimitive;
  const groups=['L','R'].map(h=>n.fingers.filter(f=>f[0]===h).map(f=>f[1]).join('')).filter(Boolean);
  return {kind,action,hand:hand[n.hand],digits:groups.join('/'),time:timecode(n.ms)};
}
export function noteSelection(list,selected,anchor,index,extend,toggle){
  const range=extend&&list.includes(anchor);
  if(range){
    const a=list.indexOf(anchor),b=list.indexOf(index);
    const ids=list.slice(Math.min(a,b),Math.max(a,b)+1);
    return {ids:toggle?[...new Set([...selected,...ids])]:ids,anchor};
  }
  const ids=new Set(toggle?selected:[]);
  if(ids.has(index))ids.delete(index);else ids.add(index);
  return {ids:[...ids],anchor:index};
}
export function loopFor(s,measure){
  let {startMs:start,endMs:end}=s.pc.measures[measure]??{};
  if(s.selected.size>1){
    const events=[...s.selected].map(i=>s.doc.notes[i]);
    start=Math.min(...events.map(n=>n.ms))-350;
    end=Math.max(...events.map(n=>n.endMs))+350;
  }
  start=Math.max(0,start);
  end=Math.min(s.doc.chart.durationMs,end);
  return end>start?{start,end}:null;
}

export function noteList(s,api){
  const el=document.getElementById('eventRows'),layer=el.firstElementChild,pending=document.getElementById('onlyPending');
  const height=40;
  let all=[],anchor,only=false,rev=-1,first=-1,last=-1,selection,current=-1,prevTime=-1;
  function node(tag,name,text){
    const v=document.createElement(tag);v.className=name;v.textContent=text;return v;
  }
  function render(force=false){
    const start=Math.max(0,Math.floor(el.scrollTop/height)-4);
    const end=Math.min(all.length,start+Math.ceil(el.clientHeight/height)+10);
    if(start===first&&end===last&&!force)return;
    first=start;last=end;
    const cells=document.createDocumentFragment();
    if(!all.length)cells.append(node('span','complete','没有待核验音符'));
    for(let i=start;i<end;i++){
      const id=all[i],n=s.doc.notes[id],v=describeNote(n);
      const b=node('button','event','');b.tabIndex=-1;
      b.dataset.id=id;b.style.top=(i*height)+'px';
      b.classList.toggle('playing',n.ms===current);
      b.setAttribute('aria-pressed',s.selected.has(id));
      const passive=passiveLabel(n),shared=sharedNote(s,n);
      b.title='#'+n.noteId+' · '+v.time+' · 第 '+(n.l+1)+'–'+(n.r+1)+' 道 · '+(passive??v.hand+'手'+v.action+' '+v.digits);
      if(shared)b.title+=' · 共享手法，我未核验';
      const status=node('span',shared?'note-state shared':'note-state',verified(n)?'✓':n.ambiguous?'?':shared?'●':'');
      status.setAttribute('aria-label',verified(n)?'已核验':n.ambiguous?'待定':shared?'共享手法，我未核验':'未核验');
      const badge=node('span','note-kind',v.kind);badge.dataset.k=n.isEx?'ex':n.kind;
      b.append(node('time','',v.time.slice(0,-1)),badge,node('b',passive?'':n.hand,v.hand),node('span','event-action',passive??shortAction[n.subPrimitive]??v.action),node('span','digits',v.digits),status);
      cells.append(b);
    }
    layer.replaceChildren(cells);
  }
  el.onscroll=()=>render();
  new ResizeObserver(()=>render()).observe(el);
  el.onclick=e=>{
    const b=e.target.closest('[data-id]');
    if(!b)return;
    el.focus({preventScroll:true});
    const id=+b.dataset.id;
    const result=noteSelection(all,s.selected,anchor,id,e.shiftKey,e.ctrlKey||e.metaKey||s.touch?.multi);
    anchor=result.anchor;
    api.seek(s.doc.notes[id].ms);
    api.select(result.ids,result.ids.length>1);
  };
  function reveal(index,center){
    if(index<0||!el.clientHeight)return;
    const y=index*height;
    if(center||y<el.scrollTop||y+height>el.scrollTop+el.clientHeight)
      el.scrollTop=Math.max(0,y-Math.floor(el.clientHeight/height*.34)*height);
  }
  function refresh(version){
    if(!s.doc)return;
    const changed=rev!==version;
    if(changed){
      rev=version;
      all=s.doc.notes.filter(n=>!only||(!verified(n)&&!n.ambiguous)).map(n=>n.eventIndex);
      layer.style.height=(height*all.length)+'px';
    }
    const moved=selection!==s.selected;
    if(moved){
      selection=s.selected;
      const id=[...selection].at(-1);
      if(!selection.has(anchor)||selection.size===1)anchor=id;
      reveal(all.indexOf(id),false);
    }
    if(prevTime!==s.now||changed||moved){
      prevTime=s.now;
      let l=0,r=all.length;
      while(l<r){const mid=(l+r)>>1;if(s.doc.notes[all[mid]].ms<s.now-1)l=mid+1;else r=mid}
      const at=all.length?s.doc.notes[all[Math.min(l,all.length-1)]].ms:-1;
      if(current!==at&&!moved)reveal(Math.min(l,all.length-1),false);
      if(current!==at&&!moved&&!changed){
        for(const b of layer.querySelectorAll('button'))b.classList.toggle('playing',s.doc.notes[b.dataset.id].ms===at);
      }
      current=at;
    }
    render(changed||moved);
  }
  pending.onclick=()=>{
    only=!only;pending.setAttribute('aria-pressed',only);
    const version=rev;rev=-1;selection=null;refresh(version);
  };
  return {refresh};
}
