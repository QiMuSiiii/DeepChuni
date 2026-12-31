const paths={
  undo:'M9 4 3 10l6 6M3 10h11a7 7 0 0 1 7 7v2',
  redo:'m15 4 6 6-6 6m6-6H10a7 7 0 0 0-7 7v2',
  keyboard:'M3 5h18q1 0 1 1v12q0 1-1 1H3q-1 0-1-1V6q0-1 1-1M6 9h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M6 12h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M9 15.5h6',
  tune:'M3 7h3m4 0h11M3 17h10m4 0h4M6 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0m7 10a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  stage:'M8 4h8l6 16H2L8 4Zm4 3v2m0 4v3',
  single:'M6 3h12v18H6ZM6 9h12M9 15h6',multi:'M3 4h18v16H3ZM9 4v16m6-16v16',
  list:'M3 6h1m4 0h13M3 12h1m4 0h13M3 18h1m4 0h13',
  wave:'M2 13h5l3-9 4 16 3-10 2 3h3',
  expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',shrink:'M9 4v5H4m16 0h-5V4M4 15h5v5m6 0v-5h5',
  edit:'m4 16 12-12q1-1 2 0l2 2q1 1 0 2L8 20l-5 1ZM14 6l4 4',
  hand:'M6.5 13V5a1.6 1.6 0 0 1 3.2 0v6-8a1.6 1.6 0 0 1 3.2 0v8-6a1.6 1.6 0 0 1 3.2 0v7-4a1.6 1.6 0 0 1 3.2 0v7c0 7-9 10-13 4l-4-6c-.9-2 1-3 2.6-1l2 2',
  prev:'M5 5v14M19 5l-10 7 10 7Z',next:'M19 5v14M5 5l10 7-10 7Z',
  left:'m14 6-6 6 6 6',right:'m10 6 6 6-6 6',
  repeat:'m15 2 4 4-4 4m4-4H8a5 5 0 0 0-5 5m6 11-4-4 4-4m-4 4h11a5 5 0 0 0 5-5'
};
function icon(key){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  const path=document.createElementNS(svg.namespaceURI,'path');
  path.setAttribute('d',paths[key]);svg.append(path);
  return svg;
}
export function workbench(s,draw){
  const $=id=>document.getElementById(id);
  for(const b of document.querySelectorAll('[data-i]'))b.prepend(icon(b.dataset.i));
  function switchPane(name){
    for(const el of document.querySelectorAll('aside .pane'))el.hidden=el.id!==name;
    for(const b of document.querySelectorAll('[data-pane]')){
      b.classList.toggle('active',b.dataset.pane===name);
      b.setAttribute('aria-pressed',b.dataset.pane===name);
    }
    requestAnimationFrame(draw);
  }
  for(const b of document.querySelectorAll('[data-pane]'))b.onclick=()=>switchPane(b.dataset.pane);
  $('totals').addEventListener('click',()=>switchPane('diagnosis'));
  if(innerWidth>=890&&innerWidth<=1070){
    document.querySelector('.chart-layout').classList.add('hide-notes');
    $('toggleNotes').setAttribute('aria-pressed',false);
  }
  $('toggleNotes').onclick=()=>{
    const off=document.querySelector('.chart-layout').classList.toggle('hide-notes');
    $('toggleNotes').setAttribute('aria-pressed',!off);
  };
  $('settingsButton').onclick=()=>$('settings').showModal();
  for(const id of ['go','reload','quickUpload'])$(id).addEventListener('click',()=>$('settings').close(),true);
  const focus=$('focusStage');
  focus.onclick=()=>{
    const full=document.body.classList.toggle('focus-stage');
    focus.setAttribute('aria-pressed',full);
    focus.setAttribute('aria-label',full?'退出放大':'放大谱面');
    focus.title=full?'退出放大 Esc':'放大谱面';
    focus.replaceChildren(icon(full?'shrink':'expand'));
  };
  return {switchPane};
}
