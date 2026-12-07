(()=>{
 const tabs=[...document.querySelectorAll('[data-ds-tab]')];
 const panels=[...document.querySelectorAll('[data-ds-panel]')];
 const statusEl=document.getElementById('dsCopyStatus231');

 function selectTab(name,focus=false){
  if(!tabs.length)return;
  const hit=tabs.find(t=>t.dataset.dsTab===name)||tabs[0];
  const active=hit.dataset.dsTab;
  for(const t of tabs){
   const on=t.dataset.dsTab===active;
   t.setAttribute('aria-selected',on?'true':'false');
   t.tabIndex=on?0:-1;
   t.classList.toggle('is-active',on);
  }
  for(const p of panels){
   p.hidden=p.dataset.dsPanel!==active;
  }
  if(focus)hit.focus();
 }

 for(const t of tabs){
  t.addEventListener('click',()=>selectTab(t.dataset.dsTab));
  t.addEventListener('keydown',e=>{
   const idx=tabs.indexOf(t);
   if(e.key==='ArrowRight'){e.preventDefault();selectTab(tabs[(idx+1)%tabs.length].dataset.dsTab,true);}
   else if(e.key==='ArrowLeft'){e.preventDefault();selectTab(tabs[(idx-1+tabs.length)%tabs.length].dataset.dsTab,true);}
   else if(e.key==='Home'){e.preventDefault();selectTab(tabs[0].dataset.dsTab,true);}
   else if(e.key==='End'){e.preventDefault();selectTab(tabs[tabs.length-1].dataset.dsTab,true);}
  });
 }

 const ua=navigator.userAgent||'';
 if(/iPhone|iPad|iPod/i.test(ua))selectTab('ios');
 else if(/Android/i.test(ua))selectTab('android');
 else if(/Windows|Macintosh/i.test(ua))selectTab('clash');
 else selectTab('clash');

 let statusTimer=0;
 document.querySelectorAll('[data-ds-copy]').forEach(btn=>{
  btn.addEventListener('click',async()=>{
   const text=btn.dataset.dsCopy||'';
   if(!text)return;
   const orig=btn.dataset.origLabel||btn.textContent;
   btn.dataset.origLabel=orig;
   try{
    await navigator.clipboard.writeText(text);
    btn.textContent='已复制';
    if(statusEl)statusEl.textContent='已复制：'+text;
   }catch{
    const ta=document.createElement('textarea');
    ta.value=text;ta.style.position='fixed';ta.style.opacity='0';
    document.body.appendChild(ta);ta.select();
    try{document.execCommand('copy');btn.textContent='已复制';if(statusEl)statusEl.textContent='已复制：'+text;}
    catch{btn.textContent='请手动复制';if(statusEl)statusEl.textContent='复制失败，请手动选中复制';}
    ta.remove();
   }
   clearTimeout(statusTimer);
   statusTimer=setTimeout(()=>{btn.textContent=orig;},1800);
  });
 });
})();
