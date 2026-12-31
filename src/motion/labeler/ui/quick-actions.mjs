import {noteTransaction,setHand} from '../core/note-edits.mjs';
import {chooseTechnique} from './inspector.mjs';

// A preset changes only a ground head. syncFirst() in the editor transaction
// updates its first relay, leaving later handoffs and AIR motion intact.
const actions=[
  ['join','并指','食指和中指一起拍，遇到 FLICK 改为整腕拨'],
  ['palm','掌击','一掌覆盖，遇到 FLICK 改为掌拨'],
  ['swipe','滑扫','并指划过所选短键，沿 SLIDE 跟条'],
  ['thumb','拇指','用拇指独立按下，不处理 FLICK'],
  ['press','食指','用食指独立按下，不处理 FLICK'],
  ['ring','无名指','用无名指独立按下，不处理 FLICK'],
  ['rub','搓键','黄键搓、保护搓、连续 Flick 左右搓或长条贴板搓']
];
const sideName={L:'左',R:'右'};
const pressDigit={thumb:'1',press:'2',ring:'4'};
const pressKeys={thumb:'I',ring:'O'};
function technique(n,action){
  if(n.kind==='flick'){
    if(action==='rub')return 'rub_protect';
    if(action==='palm')return 'palm_flick';
    if(action==='swipe'||action==='join')return 'flick';
    return null;
  }
  if(!['tap','hold','slide'].includes(n.kind))return null;
  if(pressDigit[action])return 'press';
  if(action==='swipe')return n.kind==='tap'?'sweep':n.kind==='slide'?'glide':null;
  if(action==='rub')return n.kind==='tap'?(n.isEx?'rub_ex':'rub_protect'):'rub_sustain';
  return action;
}

function tapGroups(list){
  const groups=[];
  for(const n of list){
    if(n.kind!=='tap')continue;
    const group=groups.at(-1);
    if(group&&group[0].tick===n.tick)group.push(n);
    else groups.push([n]);
  }
  return groups;
}
function alternationIssue(groups){
  if(groups.length<2)return '请框选至少两拍 TAP 或黄键';
  for(const group of groups){
    if(group.length<2)continue;
    // The same 4.35-column hard reach as diagnostics, including explicit
    // contact coordinates. Never silently change alternation parity.
    const start=Math.max(...group.map(n=>n.contactX??n.l));
    const end=Math.min(...group.map(n=>n.contactX??n.r+1));
    if(start-end>4.35)return '同拍两键相距太远，缩小选区再交替';
  }
  return '';
}
function sortedSelection(s){
  if(!s.doc||s.anchor!=null)return [];
  return [...s.selected].map(i=>s.doc.notes[i]).filter(Boolean)
    .sort((a,b)=>a.ms-b.ms||a.eventIndex-b.eventIndex);
}

export function applyQuick(s,api,hand,action){
  const list=sortedSelection(s),plan=new Map();
  if(!sideName[hand]||!list.length)return 0;
  if(action==='alternate'){
    const groups=tapGroups(list);
    if(alternationIssue(groups))return 0;
    for(const group of groups){
      const sub=group.length>1?'palm':'join';
      for(const n of group)plan.set(n.eventIndex,{hand,sub});
      hand=hand==='L'?'R':'L';
    }
  }else{
    if(!actions.some(([key])=>key===action))return 0;
    let previous;
    for(const n of list){
      const sub=technique(n,action);
      if(!sub)continue;
      const p={hand,sub};
      if(n.kind==='tap'&&(action==='swipe'||action==='rub')){
        // Do not join disconnected phrases across long gaps in the selection.
        const maxGap=action==='swipe'?85:180;
        const contiguous=previous&&n.ms-previous.ms<=maxGap&&
          s.doc.notes.slice(previous.i+1,n.eventIndex).every(q=>q.kind==='air');
        p.group=contiguous?previous.group:'g_'+crypto.randomUUID();
        previous={ms:n.ms,i:n.eventIndex,group:p.group};
      }else previous=null;
      plan.set(n.eventIndex,p);
    }
  }
  if(!plan.size)return 0;
  api.pause?.();
  const tx=noteTransaction(s,{
    snapshot:api.snapshot,commit:api.commit,
    mark(n){
      if(plan.has(n.eventIndex))api.mark(n);
      else{
        // A linked AIR receives the new hand but the player has not
        // explicitly reviewed its full motion.
        n.source='human_edited';
        n.verified=false;
      }
    }
  });
  tx.apply(n=>{
    const p=plan.get(n.eventIndex);
    setHand(n,p.hand);
    chooseTechnique(n,p.sub);
    if(p.sub==='press')n.fingers=[p.hand+pressDigit[action]];
    n.gestureGroupId=p.group??null;
  },true,[...plan.keys()],{assignHand:true});
  tx.finish();
  return plan.size;
}

const prefKey='deepchuni-quick-next-v1';
function element(parent,tag,cls,text){
  const el=document.createElement(tag);
  el.className=cls;
  if(text!=null)el.textContent=text;
  if(tag==='button')el.type='button';
  parent.append(el);
  return el;
}

export function quickActions(root,s,api,{toast=()=>{},next=()=>{}}={}){
  root.classList.add('qa');
  root.setAttribute('role','group');
  root.setAttribute('aria-label','快速标注');
  const header=element(root,'div','qa-head');
  element(header,'strong','qa-heading','快速标注');
  const auto=element(header,'button','qa-auto','改后跳转');
  auto.setAttribute('role','switch');
  auto.title='单选改标后自动定位下一个未核验音符';
  let advance=false;
  try{advance=localStorage.getItem(prefKey)==='1'}catch{}
  auto.setAttribute('aria-checked',String(advance));
  auto.onclick=()=>{
    advance=!advance;
    auto.setAttribute('aria-checked',String(advance));
    try{localStorage.setItem(prefKey,advance?'1':'0')}catch{}
  };
  const buttons=[];
  function add(parent,h,key,label,title){
    const b=element(parent,'button','qa-preset',label);
    const alt=key==='alternate';
    b.dataset.hand=h;
    b.dataset.quick=key;
    const shortcut=pressKeys[key]&&(h==='L'?'':'Shift+')+pressKeys[key];
    b.title=shortcut?title+' · '+shortcut:title;
    if(shortcut)b.setAttribute('aria-keyshortcuts',shortcut);
    b.setAttribute('aria-label',alt?label:sideName[h]+'手'+label);
    b.onclick=()=>{
      const size=s.selected.size;
      const count=applyQuick(s,api,h,key);
      if(!count)return;
      if(size===1&&advance)next();
      else if(size>1)toast('已改 '+count+' 个地键'+(count<size?' · 其他音符保留原动作':'')+' · Ctrl+Z 撤销');
    };
    buttons.push({b,key,h,title,shortcut});
  }
  for(const h of ['L','R']){
    const row=element(root,'div','qa-row');
    row.dataset.hand=h;
    element(row,'span','qa-hand',sideName[h]);
    for(const [key,label,hint] of actions)add(row,h,key,label,sideName[h]+'手'+hint);
  }
  const pair=element(root,'div','qa-pair');
  for(const h of ['L','R'])add(pair,h,'alternate',h==='L'?'左起交替':'右起交替',
    '框选至少两拍 TAP，'+sideName[h]+'手起。单点并指，同拍多键按一掌，保留长条与 FLICK');
  function render(){
    const list=sortedSelection(s);
    const issue=alternationIssue(tapGroups(list));
    for(const {b,key,h,title} of buttons){
      const alt=key==='alternate';
      b.disabled=alt?!!issue:!list.some(n=>technique(n,key));
      if(alt)b.title=issue||title;
      const match=!alt&&!b.disabled&&list.every(n=>n.hand===h&&n.subPrimitive===technique(n,key)&&
        (n.kind!=='flick'||key!=='join')&&
        (!pressDigit[key]||n.fingers.length===1&&n.fingers[0]===h+pressDigit[key]));
      b.classList.toggle('qa-match',match);
      if(!alt)b.setAttribute('aria-pressed',String(match));
    }
  }
  render();
  function shortcut(key,shift){
    const name=(shift?'Shift+':'')+key.toUpperCase();
    const preset=buttons.find(x=>x.shortcut===name);
    if(preset&&!preset.b.disabled)preset.b.onclick();
  }
  return {render,shortcut,get autoNext(){return advance}};
}
