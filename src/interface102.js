// Keep the original filter button and its handlers; restore it before old toolbars
// are replaced, then place it in an ordinary layout row instead of over the page.
const mobileFilter102=document.getElementById('mobileFilterBtn');
const filterMedia102=matchMedia('(max-width:760px)');
function unwrapOpTopControls108(){
 const wrap=document.getElementById('opTopControls108');
 if(!wrap)return;
 const settings=document.getElementById('recordsOptions88');
 if(settings&&wrap.contains(settings))wrap.before(settings);
 const panel=document.getElementById('filterPanel');
 if(panel&&mobileFilter102&&wrap.contains(mobileFilter102))panel.before(mobileFilter102);
 // Other code can move controls into the wrap (e.g. #constantTools); keep them in the page.
 wrap.before(...wrap.childNodes);
 wrap.remove();
}
function restoreFilter102(){
 const opBar=document.getElementById('opTopControls108');
 if(filterMedia102.matches&&(tab==='op'||tab==='records')&&opBar&&mobileFilter102?.parentElement===opBar&&!mobileFilter102.hidden){
  return;
 }
 unwrapOpTopControls108();
 const panel=document.getElementById('filterPanel');if(panel&&mobileFilter102)panel.before(mobileFilter102);
 document.getElementById('opFilterToolbar102')?.remove();
}
function arrangeFilter102(){
 if(!mobileFilter102||!filterMedia102.matches||mobileFilter102.hidden){
  document.body.classList.remove('filter-open');
  mobileFilter102?.setAttribute('aria-expanded','false');
  unwrapOpTopControls108();
  return;
 }
 if(tab==='op'||tab==='records'){
  document.getElementById('opFilterToolbar102')?.remove();
  const settings=document.getElementById('recordsOptions88');
  const query=document.getElementById('constantTools');
  const anchor=settings||document.getElementById('v105ScopeBar')||query;
  if(!anchor)return;
  let wrap=document.getElementById('opTopControls108');
  if(!wrap){
   wrap=document.createElement('div');
   wrap.id='opTopControls108';
   wrap.className='op-top-controls108';
   anchor.before(wrap);
  }
  if(settings){
   if(settings.parentElement!==wrap)wrap.prepend(settings);
   if(!settings.dataset.opToggle108){
    settings.dataset.opToggle108='1';
    settings.addEventListener('toggle',()=>{
     const host=document.getElementById('opTopControls108');
     if(host)host.classList.toggle('is-options-open108',settings.open);
    });
   }
   wrap.classList.toggle('is-options-open108',settings.open);
  }
  if(mobileFilter102.parentElement!==wrap)wrap.append(mobileFilter102);
  else if(settings&&mobileFilter102.previousElementSibling!==settings)wrap.append(mobileFilter102);
 }else{
  unwrapOpTopControls108();
 }
}
const renderBefore102=render;
render=function(){restoreFilter102();const result=renderBefore102.apply(this,arguments);arrangeFilter102();return result;};
filterMedia102.addEventListener('change',()=>{restoreFilter102();arrangeFilter102();});
function openLevelScoreList102(level){return openShareExport('level',{level:String(level),lockLevel:true});}
arrangeFilter102();
