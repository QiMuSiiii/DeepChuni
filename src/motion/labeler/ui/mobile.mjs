import {verified} from '../core/schema.mjs';
import {describeNote} from './note-list.mjs';

export function sectionAt(s,index){
  const part=s.pc.measures[index];
  if(!part)return null;
  const notes=s.doc.notes.filter(n=>n.measureIndex===index);
  return {index,notes,start:notes[0]?.ms??part.startMs,
    count:notes.reduce((sum,n)=>sum+Number(verified(n)),0)};
}

export function goSection(s,api,index){
  const section=sectionAt(s,index);
  if(!section)return false;
  api.seek(section.start);
  api.select(section.notes.length?[section.notes[0].eventIndex]:[]);
  return true;
}

export function selectSection(s,api,index){
  const section=sectionAt(s,index);
  if(!section?.notes.length)return false;
  api.pause();
  api.select(section.notes.map(n=>n.eventIndex),true);
  return true;
}

// A mobile shell reuses the desktop commands and undo history. The current
// screen width, not top-level window dimensions, matters in an embedded editor.
export function mobileWorkbench(s,api,{workspace,toast}){
  const $=id=>document.getElementById(id);
  const mq=matchMedia('(max-width: 889px), (max-width: 1199px) and (any-pointer: coarse), (max-width: 1120px) and (max-height: 540px)');
  const body=document.body,aside=document.querySelector('main > aside');
  const strip=document.createElement('div');
  strip.className='touch-sections';
  strip.setAttribute('role','group');
  strip.setAttribute('aria-label','小节与选区');
  aside.prepend(strip);
  function button(parent,text,title,fn){
    const b=document.createElement('button');
    b.type='button';b.title=title;b.setAttribute('aria-label',title);b.textContent=text;
    b.addEventListener('click',fn);parent.append(b);
    return b;
  }
  const measure=()=>s.pc.tickToMeasure(s.pc.msToTick(s.now)).measureIndex;
  const go=delta=>{if(s.doc)goSection(s,api,measure()+delta)};
  const prev=button(strip,'‹','上一小节',()=>go(-1));
  const here=button(strip,'—','选中整小节',()=>{
    if(s.doc&&selectSection(s,api,measure()))setMulti(true);
  });
  const next=button(strip,'›','下一小节',()=>go(1));
  const multi=button(strip,'多选','多选音符',()=>{
    setMulti(!s.touch.multi);
    if(!s.touch.multi&&s.selected.size>1)api.select([[...s.selected].at(-1)]);
    if(s.touch.multi)toast('点按增减音符，拖动框选，点小节号全选');
  });
  const verify=button(strip,'核验本节','核验当前整小节',()=>{
    if(!s.doc)return;
    api.pause();
    const m=measure(),part=sectionAt(s,m);
    if(!part?.notes.length||part.count===part.notes.length)return;
    api.verifyRange(m,m);
    toast('已核验第 '+(m+1)+' 小节 · 可撤销');
  });
  const nav=aside.querySelector('.panels'),edit=nav.querySelector('[data-pane=editing]');
  const detail=button(nav,'精调','编辑详细手法',()=>{
    workspace.switchPane('editing');
    body.classList.add('touch-detail');
    edit.setAttribute('aria-pressed','false');
    edit.classList.remove('active');
    detail.setAttribute('aria-pressed','true');
    detail.classList.add('active');
  });
  detail.className='touch-detail-button';edit.after(detail);
  function resetDetail(){
    body.classList.remove('touch-detail');
    detail.setAttribute('aria-pressed','false');detail.classList.remove('active');
  }
  nav.addEventListener('click',e=>{
    if(e.target.closest('[data-pane]'))resetDetail();
  });
  $('totals').addEventListener('click',resetDetail);
  const quickHeading=aside.querySelector('.qa-heading');
  const layout=document.querySelector('.chart-layout');
  $('toggleNotes').addEventListener('click',()=>{
    if(s.touch&&s.doc&&s.anchor==null&&!layout.classList.contains('hide-notes'))
      api.select([...s.selected],s.rangeSelected);
  });
  nav.addEventListener('click',()=>{
    if(s.touch&&s.brush&&!body.classList.contains('touch-detail'))$('brush').click();
  });
  let previousNotes,previousDoc;
  const moved=[];
  function setMulti(enabled){
    if(!s.touch)return;
    s.touch.multi=enabled;
    multi.setAttribute('aria-pressed',String(enabled));
  }
  function refresh(){
    if(!s.touch||!s.doc)return;
    if(previousDoc!==s.doc){
      previousDoc=s.doc;setMulti(false);
    }
    const m=measure(),part=sectionAt(s,m);
    if(!part)return;
    prev.disabled=m===0;next.disabled=m+1>=s.pc.measures.length;
    here.textContent='M'+(m+1)+' · '+part.count+'/'+part.notes.length;
    here.disabled=!part.notes.length;
    here.setAttribute('aria-label','第 '+(m+1)+' 小节，已核验 '+part.count+' / '+part.notes.length+'，点按全选');
    verify.disabled=part.count===part.notes.length;
    verify.textContent=!part.notes.length?'空小节':verify.disabled?'已核验':'核验本节';
    const selection=s.selected;
    body.classList.toggle('touch-group',selection.size>1);
    if(!selection.size)quickHeading.textContent='点按音符开始标注';
    else if(selection.size>1)quickHeading.textContent='已选 '+selection.size+' 个音符';
    else{
      const note=s.doc.notes[selection.values().next().value];
      if(!note)return;
      const v=describeNote(note);
      quickHeading.textContent='#'+note.noteId+' '+v.kind+' · '+v.hand+v.action+' '+v.digits;
    }
  }
  function settingsRow(name,ids){
    const row=document.createElement('div'),label=document.createElement('strong');
    row.className='row mobile-option';label.textContent=name;row.append(label);
    for(const id of ids){
      const el=$(id);
      if(!el)continue;
      const saved=document.createComment('touch '+id);
      el.before(saved);row.append(el);moved.push({saved,el,row});
    }
    $('settings').querySelector('.pad').append(row);
  }
  function activate(){
    if(mq.matches===!!s.touch)return;
    body.classList.toggle('touch-editor',mq.matches);
    if(mq.matches){
      s.touch={multi:false};
      previousNotes=!layout.classList.contains('hide-notes');
      layout.classList.add('hide-notes');$('toggleNotes').setAttribute('aria-pressed','false');
      settingsRow('谱面显示',['hiSpeedBar','overlayLabel','measuresPerCol']);
      settingsRow('音量',['volume','audioStatus']);
      settingsRow('文件',['export']);
      setMulti(false);refresh();
    }else{
      s.touch=null;
      body.classList.remove('touch-group');
      layout.classList.toggle('hide-notes',!previousNotes);
      $('toggleNotes').setAttribute('aria-pressed',previousNotes);
      if(body.classList.contains('touch-detail'))workspace.switchPane('editing');
      resetDetail();
      quickHeading.textContent='快速标注';
      for(const {saved,el,row} of moved.splice(0)){saved.replaceWith(el);row.remove()}
    }
  }
  mq.addEventListener('change',activate);
  activate();
  return {refresh};
}
