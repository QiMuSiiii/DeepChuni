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
  let all=[],anchor,only=false,rev=-1,chart,first=-1,last=-1,selection,current=-1,prevTime=-1;
  let viewport=0,top=0,focusIndex=-1;
  function node(tag,name='',text=''){
    const v=document.createElement(tag);v.className=name;v.textContent=text;return v;
  }
  function makeRow(){
    const b=node('button','event');b.tabIndex=-1;
    b.append(node('time'),node('span','note-kind'),node('b'),node('span','event-action'),
      node('span','digits'),node('span','note-state'));
    return b;
  }
  function fill(b,i,n){
    const v=describeNote(n),passive=passiveLabel(n),shared=sharedNote(s,n),checked=verified(n);
    const [time,badge,side,action,digits,status]=b.children;
    b.dataset.id=n.eventIndex;b.style.top=(i*height)+'px';
    b.title='#'+n.noteId+' · '+v.time+' · 第 '+(n.l+1)+'–'+(n.r+1)+' 道 · '+(passive??v.hand+'手'+v.action+' '+v.digits);
    if(shared)b.title+=' · 共享手法，我未核验';
    time.textContent=v.time.slice(0,-1);
    badge.textContent=v.kind;badge.dataset.k=n.isEx?'ex':n.kind;
    side.className=passive?'':n.hand;side.textContent=v.hand;
    action.textContent=passive??shortAction[n.subPrimitive]??v.action;digits.textContent=v.digits;
    status.classList.toggle('shared',shared);
    status.textContent=checked?'✓':n.ambiguous?'?':shared?'●':'';
    status.setAttribute('aria-label',checked?'已核验':n.ambiguous?'待定':shared?'共享手法，我未核验':'未核验');
  }
  function render(changed=false,moved=false,playing=false){
    if(!viewport||!chart)return;
    const start=Math.min(all.length,Math.max(0,Math.floor(top/height)-4));
    const end=Math.min(all.length,start+Math.ceil(viewport/height)+10);
    if(start===first&&end===last&&!changed&&!moved&&!playing)return;
    if(!all.length){
      if(last!==0)layer.replaceChildren(node('span','complete','没有待核验音符'));
      first=last=0;return;
    }
    if(last===0)layer.replaceChildren();
    // Scroll by moving only rows that left the overscan window. Keep the
    // buttons in reading order, including when backing up from the last row.
    if(first>=0&&start>first&&start<last)for(let i=first;i<start;i++)layer.append(layer.firstChild);
    if(start<first&&end>first)for(let i=0;i<first-start;i++)layer.prepend(i<last-end?layer.lastChild:makeRow());
    first=start;last=end;
    while(layer.childElementCount>end-start)layer.lastChild.remove();
    for(let i=start;i<end;i++){
      const id=all[i],n=chart.notes[id];
      let b=layer.children[i-start];
      if(!b){b=makeRow();layer.append(b)}
      const fresh=changed||b.dataset.id!==String(id);
      if(fresh)fill(b,i,n);
      if(fresh||playing)b.classList.toggle('playing',n.ms===current);
      if(fresh||moved)b.setAttribute('aria-pressed',s.selected.has(id));
    }
  }
  // Neither the clock nor the playhead needs a layout read each frame.
  el.onscroll=()=>{top=el.scrollTop;render()};
  new ResizeObserver(([entry])=>{
    const wasHidden=!viewport;
    viewport=entry.contentRect.height;
    if(!viewport)return;
    top=el.scrollTop;
    if(wasHidden)reveal(focusIndex);
    render(wasHidden);
  }).observe(el);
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
  function reveal(index){
    focusIndex=index;
    if(!viewport)return;
    const y=index*height;
    const target=index>=0&&(y<top||y+height>top+viewport)?
      y-Math.floor(viewport/height*.34)*height:top;
    const next=Math.max(0,Math.min(target,height*all.length-viewport));
    if(next!==top)el.scrollTop=top=next;
  }
  function refresh(version,reset=false){
    if(!s.doc)return;
    const switched=chart!==s.doc;
    const changed=switched||reset||rev!==version,moved=switched||reset||selection!==s.selected;
    if(!changed&&!moved&&prevTime===s.now)return;
    if(switched){chart=s.doc;anchor=undefined}
    if(changed&&(switched||reset||only)){
      all=chart.notes.filter(n=>!only||(!verified(n)&&!n.ambiguous)).map(n=>n.eventIndex);
      layer.style.height=(height*all.length)+'px';
    }
    rev=version;prevTime=s.now;
    let l=0,r=all.length;
    while(l<r){const mid=(l+r)>>1;if(chart.notes[all[mid]].ms<s.now-1)l=mid+1;else r=mid}
    const index=Math.min(l,all.length-1),at=index>=0?chart.notes[all[index]].ms:-1;
    const playing=current!==at;current=at;
    if(moved){
      selection=s.selected;
      const id=[...selection].at(-1);
      if(!selection.has(anchor)||selection.size===1)anchor=id;
      const selected=only?all.indexOf(id):id??-1;
      reveal(selected<0&&(reset||switched)?index:selected);
    }else if(playing||changed&&only)reveal(index);
    if(changed||moved||playing)render(changed,moved,playing);
  }
  pending.onclick=()=>{
    only=!only;pending.setAttribute('aria-pressed',only);
    refresh(rev,true);
  };
  return {refresh};
}
