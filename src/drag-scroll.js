// Rows of buttons that swipe sideways on a phone can be dragged with the mouse too (a narrow window on a computer).
(()=>{
 if(typeof document==='undefined'||!document.addEventListener)return;
 const STRIPS='nav.tabs,.toolbox-cats,.lb-challenge-submenu,.story-roster-list139,.story-ep-tabs139,.hsb-list226,.calc-preset-strip,.ah-subtabs,.ah-course-nav,.ah-chips,.version-scroll,.bg257-preset-pills,.card-maker-themes>div,.todo-tag-filter-row264';
 let drag=null,dragged=false;
 const end=()=>{drag?.strip.style.removeProperty('scroll-snap-type');drag=null;};
 document.addEventListener('pointerdown',e=>{
  dragged=false;end();
  if(e.pointerType!=='mouse'||e.button!==0)return;
  const strip=e.target.closest?.(STRIPS);
  if(strip&&strip.scrollWidth>strip.clientWidth+2)drag={strip,x:e.clientX,left:strip.scrollLeft};
 });
 document.addEventListener('pointermove',e=>{
  if(!drag)return;
  if(!(e.buttons&1)){end();return;}
  const dx=e.clientX-drag.x;
  // A click with an unsteady hand still counts as a click.
  if(!dragged&&Math.abs(dx)<6)return;
  // Snapping would make the row jump from button to button; it settles again after the drag.
  if(!dragged){getSelection()?.removeAllRanges();drag.strip.style.scrollSnapType='none';}
  dragged=true;e.preventDefault();
  drag.strip.scrollTo({left:drag.left-dx,behavior:'instant'});
 });
 document.addEventListener('pointerup',end);
 document.addEventListener('pointercancel',end);
 // Letting go over a button is the end of the drag, not a press.
 // A drag that ended outside the window leaves no click behind, so a key press or a script's click must not be taken for it.
 document.addEventListener('keydown',()=>{dragged=false;},true);
 document.addEventListener('click',e=>{if(!dragged||!e.isTrusted)return;dragged=false;e.preventDefault();e.stopPropagation();},true);
 document.addEventListener('dragstart',e=>{if(drag)e.preventDefault();});
})();
