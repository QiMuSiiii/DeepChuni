function calcTargetOPGap107(op,max,customPct){
 if(!Number.isFinite(op)||!Number.isFinite(max)||max<=0)return null;
 const pct=(op/max)*100;
 if(pct>=100-1e-7)return {achieved:true,isCustom:false,gap:'0.000',nextPct:'100.00',actualPct:pct};
 const custom=customPct!=null&&customPct!==''?Number(customPct):NaN;
 if(Number.isFinite(custom)&&custom>pct+1e-7&&custom<=100){
  const targetOp=(custom/100)*max,gap=Math.max(0,targetOp-op);
  return {achieved:false,isCustom:true,nextPct:custom.toFixed(2),rawTarget:custom,gap:opFixed(gap,3),actualPct:pct};
 }
 const base=calcNext001Gap(op,max);
 return base?{...base,isCustom:false,actualPct:pct}:null;
}
function nextOPGapMarkup(op,max,scope='profile'){
 const pref=typeof preferences==='function'?preferences():{};
 const field=scope==='category'?'categoryTargetOpPct':'targetOpPct';
 const info=calcTargetOPGap107(op,max,pref?.[field]);if(!info)return '';
 const scopeTitle=scope==='category'?'分类目标 OP 百分比':'目标 OP 百分比';
 if(info.achieved)return `<span class="op-next-goal is-complete" data-edit-target-op="${scope}" role="button" tabindex="0" title="点击设置${scopeTitle}"><span>OVER POWER</span><b class="op-gap-value">已达理论上限</b></span>`;
 const labelPrefix=info.isCustom?'目标':'下一档';
 return `<span class="op-next-goal ${info.isCustom?'is-custom-target107':''}" data-edit-target-op="${scope}" role="button" tabindex="0" title="点击自定义${scopeTitle}（当设定值 ≤ 当前实际 OP% 时自动切换为下一 0.01%）" aria-label="距${labelPrefix} ${info.nextPct}% 还需 ${info.gap} OP"><span class="op-next-label">${labelPrefix} <em>${info.nextPct}%</em> <i class="op-edit-pen107" aria-hidden="true">✎</i></span><span class="op-next-required">还需 <b>${info.gap}</b> <small>OP</small></span></span>`;
}
function bindTargetOPInlineEditor107(container,op,max,scope='profile'){
 if(!container||typeof container.querySelector!=='function'||!Number.isFinite(op)||!Number.isFinite(max)||max<=0)return;
 const field=scope==='category'?'categoryTargetOpPct':'targetOpPct';
 const labelTxt=scope==='category'?'分类目标 OP%':'目标 OP%';
 const bindTrigger=()=>{
  const goalEl=container.querySelector(`[data-edit-target-op="${scope}"]`)||container.querySelector('[data-edit-target-op]');
  if(!goalEl)return;
  const openInline=()=>{
   const curPref=typeof preferences==='function'?preferences():{};
   const curActual=(op/max)*100,defNext=calcNext001Gap(op,max)?.nextPct||'100.00';
   const initVal=(curPref[field]!=null&&Number(curPref[field])>curActual+1e-7)?Number(curPref[field]).toFixed(2):'';
   const ed=document.createElement('div');
   ed.className='op-target-inline-editor107';
   ed.dataset.editorScope=scope;
   ed.innerHTML=`<label class="op-target-inline-label107"><span>${labelTxt}</span><input type="number" class="inline-target-op-input107" min="0.01" max="100" step="0.01" value="${esc(initVal)}" placeholder="${esc(defNext)}"></label><button type="button" class="btn gold small" data-op-inline-save>保存</button><button type="button" class="btn small" data-op-inline-auto title="恢复距离下一 0.01%">下一0.01%</button><button type="button" class="textbtn" data-op-inline-cancel>取消</button>`;
   goalEl.replaceWith(ed);
   const inp=ed.querySelector('.inline-target-op-input107');if(inp){inp.focus();inp.select?.();}
   const restore=()=>{
    const tmp=document.createElement('div');
    tmp.innerHTML=nextOPGapMarkup(op,max,scope);
    const fresh=tmp.firstElementChild;
    if(fresh){ed.replaceWith(fresh);bindTrigger();}else ed.remove();
   };
   const commit=async(valStr)=>{
    const nextDraft={...(typeof preferences==='function'?preferences():{})};
    const num=valStr===''||valStr==null?NaN:Number(valStr);
    if(!Number.isFinite(num)||num<=curActual+1e-7){
     delete nextDraft[field];
     if(valStr!==''&&valStr!=null&&Number.isFinite(num))toast('设定值 ≤ 当前实际 OP%，已自动切换为距下一 0.01%');
     else toast('已恢复为距下一 0.01%');
    }else{
     if(num>100){toast('目标 OP 百分比不能超过 100%');return;}
     nextDraft[field]=Number(num.toFixed(2));
     toast(`已设定${scope==='category'?'分类':''}目标 OP：${nextDraft[field].toFixed(2)}%`);
    }
    try{if(!current?.empty&&typeof persistPreferences==='function')await persistPreferences(nextDraft);}catch(e){toast(e.message);return;}
    render();
   };
   ed.querySelector('[data-op-inline-save]').onclick=()=>commit(inp?.value.trim());
   ed.querySelector('[data-op-inline-auto]').onclick=()=>commit('');
   ed.querySelector('[data-op-inline-cancel]').onclick=restore;
   if(inp)inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();commit(inp.value.trim());}else if(e.key==='Escape'){e.preventDefault();restore();}};
  };
  goalEl.onclick=openInline;
  goalEl.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openInline();}};
 };
 bindTrigger();
}
