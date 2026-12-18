// Target-score planning uses the selected chart's note count, never its constant.
let calculatorChart91=null;
function calculatorScope91(){return libraryRegion+':'+constantVersion;}
function selectCalculatorChart91(row){
 calculatorChart91={row,scope:calculatorScope91()};
 if($('#targetNoteCount'))$('#targetNoteCount').dataset.chart='';
 syncCalculatorNotes91();
 if($('#targetType')?.value==='score')targetCalculate();
}
function clearCalculatorChart91(){
 calculatorChart91=null;
 if($('#calcSongSelectedInfo'))$('#calcSongSelectedInfo').textContent='';
 const input=$('#targetNoteCount');if(input){input.dataset.chart='';input.value='';}
 syncCalculatorNotes91();
 if($('#targetType')?.value==='score')$('#targetResult').textContent='选择谱面或填写总物量后计算容错。';
}
function syncCalculatorNotes91(){
 const input=$('#targetNoteCount');if(!input)return;
 if(calculatorChart91&&calculatorChart91.scope!==calculatorScope91()){
  const next=analysisRows().find(r=>key(r)===key(calculatorChart91.row));
  calculatorChart91=next?{row:next,scope:calculatorScope91()}:null;
  input.dataset.chart='';input.value='';
 }
 const row=calculatorChart91?.row,total=typeof row?.notes==='number'?row.notes:row?.notes?.total;
 const known=Number.isSafeInteger(total)&&total>0&&total<=10000000,identity=row?calculatorScope91()+':'+key(row):'';
 if(input.dataset.chart!==identity){input.value=known?String(total):'';input.dataset.chart=identity;}
 input.readOnly=known;
 $('#targetNotesHelp').textContent=known?row.title+' · '+DIFF[row.level_index]+' · 已带入 '+total.toLocaleString()+' 物量':row?'该谱面暂缺物量，请手动填写总物量。':'未选择谱面，请填写总物量；也可在上方搜索并选择谱面。';
 $('#targetClearChart').hidden=!row;
 const scoreMode=$('#targetType').value==='score';
 $('#targetNotes91').hidden=!scoreMode;
 $('#targetValue').step=scoreMode?'1':'0.01';
 $('#targetValue').max=scoreMode?'1010000':'';
 $('#targetCalculate').textContent=scoreMode?'计算容错':'计算所需成绩';
}
function targetToleranceMarkup91(notes,target){
 const plan=targetTolerance91(notes,target);
 if(!plan.available)return '<p class="target-error91">'+esc(plan.error)+'</p>';
 return '<div class="calc-tol-meta"><span>总物量 <b>'+notes.toLocaleString()+'</b></span><span>单类判定上限（其余全 JC，三列不可直接相加）</span></div><div class="target-tolerance-wrap91"><table class="target-tolerance91"><thead><tr><th>目标 / 评级</th><th class="is-j">最多赤 J</th><th class="is-atk">最多 Attack</th><th class="is-miss">最多 Miss</th></tr></thead><tbody>'+plan.targets.map(t=>'<tr'+(t.custom?' class="is-target91"':'')+'><th>'+esc(t.label)+'<small>'+t.target.toLocaleString()+' 分</small></th><td>'+t.maxJustice.toLocaleString()+'</td><td>'+t.maxAttack.toLocaleString()+'</td><td>'+t.maxMiss.toLocaleString()+'</td></tr>').join('')+'</tbody></table></div>';
}
const targetCalculateBefore91=targetCalculate;
targetCalculate=function(){
 if($('#targetType')?.value!=='score')return targetCalculateBefore91();
 syncCalculatorNotes91();
 const rawNotes=$('#targetNoteCount').value.trim(),rawTarget=$('#targetValue').value.trim();
 $('#targetResult').innerHTML=targetToleranceMarkup91(rawNotes?Number(rawNotes):NaN,rawTarget?Number(rawTarget):NaN);
};
function installCharacterCalculator112(){
 let panel=$('#characterRankCalc112');
 if(!panel){
  $('#calculatorPage .calculator-grid').insertAdjacentHTML('beforeend',`<section id="characterRankCalc112" class="calcpanel character-rank-calc">
   <div class="calc-card-head"><h3 class="fieldtitle">目标角色等级</h3><small class="calc-sync-badge" data-rank-sync></small></div>
   <form>
    <div class="character-rank-fields">
     <label>计算方式<select name="mode"><option value="target">按目标等级</option><option value="budget">按游玩量</option></select></label>
     <label>当前角色等级<input name="rank" type="number" inputmode="numeric" min="1" max="200" step="1" required placeholder="1–200"></label>
     <label>当前等级经验（%）<input name="progress" type="number" inputmode="decimal" min="0" max="99.99" step="0.01" value="0"></label>
     <label data-rank-input="target">目标等级<input name="target" type="number" inputmode="numeric" min="1" max="200" step="1" required placeholder="1–200"></label>
     <label data-rank-input="budget" hidden>游玩量<input name="amount" type="number" inputmode="numeric" min="0" max="1000000" step="1" disabled></label>
     <label data-rank-input="budget" hidden>单位<select name="unit" disabled><option value="songs">歌曲</option><option value="pc">PC</option></select></label>
     <label>每 PC 歌曲数<input name="songsPerPc" type="number" inputmode="numeric" min="1" max="10" step="1" value="3" required></label>
     <div class="character-rank-actions"><button type="submit" class="btn gold">计算等级进度</button></div>
    </div>
   </form>
   <div class="character-rank-result" aria-live="polite"></div>
  </section>`);
  panel=$('#characterRankCalc112');
  const form=panel.querySelector('form'),fields=form.elements,result=panel.querySelector('.character-rank-result');
  fields.mode.onchange=()=>{
   const mode=fields.mode.value;
   for(const field of panel.querySelectorAll('[data-rank-input]')){
    field.hidden=field.dataset.rankInput!==mode;
    field.firstElementChild.disabled=field.hidden;
   }
   fields.amount.required=mode==='budget';
   result.replaceChildren();
  };
  form.oninput=()=>result.replaceChildren();
  form.onsubmit=event=>{
   event.preventDefault();
   const rank=fields.rank.valueAsNumber,progress=Number(fields.progress.value),songsPerPc=fields.songsPerPc.valueAsNumber;
   const target=fields.target.valueAsNumber,byTarget=fields.mode.value==='target';
   const songs=fields.amount.valueAsNumber*(fields.unit.value==='pc'?songsPerPc:1);
   if(!isCharacterRank(rank)||(byTarget&&!isCharacterRank(target)))return;
   const reachedList=[];
   const rows=CHARACTER_TICKET_MULTIPLIERS.map(multiplier=>{
    const ticket=multiplier===1?'普通 ×1':'经验票 ×'+multiplier;
    if(byTarget){
     const needed=characterSongsToRank(rank,progress,target,multiplier);
     return `<tr><th scope="row">${ticket}</th><td>${needed.toLocaleString()}</td><td>${Math.ceil(needed/songsPerPc).toLocaleString()}</td></tr>`;
    }
    const reached=characterRankAfterSongs(rank,progress,songs,multiplier);
    reachedList.push({multiplier,rank:reached.rank});
    const gauge=reached.progress===null?'已达 RANK 200':reached.progress.toFixed(2)+'%';
    return `<tr><th scope="row">${ticket}</th><td>RANK ${reached.rank}</td><td>${gauge}</td></tr>`;
   });
   let statueHTML='';
   if(typeof characterStatuesToRank120==='function'){
    if(byTarget){
     const st=characterStatuesToRank120(rank,target);
     const capBadge=st.breaks?`上限 RANK ${st.currentCap} → ${st.targetCap}（${st.breaks} 次突破）`:`当前上限 RANK ${st.currentCap} 内无需突破`;
     const rainbowSub=st.rainbow?'含 50 / 100 / 150 级虹限突破':'此区间不涉及虹企鹅突破';
     statueHTML=`<div class="character-statue-summary120" data-statue-normal="${st.normal}" data-statue-rainbow="${st.rainbow}">
      <div class="statue-head120"><strong>突破上限所需企鹅</strong><span class="statue-cap-pill120">${capBadge}</span></div>
      <div class="statue-tiles120">
       <div class="statue-tile120 is-normal"><small>普通企鹅（ペンギンスタチュウ）</small><b>${st.normal.toLocaleString()} <i>只</i></b><span>折合 ${st.mini.toLocaleString()} 小企鹅 · ${st.soul.toLocaleString()} 企鹅魂</span></div>
       <div class="statue-tile120 is-rainbow"><small>虹企鹅（虹限スタチュウ）</small><b>${st.rainbow.toLocaleString()} <i>只</i></b><span>${rainbowSub}</span></div>
      </div>
     </div>`;
    }else if(reachedList.length){
     const r1=reachedList[0].rank,rMax=reachedList[reachedList.length-1].rank,m1=reachedList[0].multiplier,mMax=reachedList[reachedList.length-1].multiplier;
     const st1=characterStatuesToRank120(rank,r1),stMax=characterStatuesToRank120(rank,rMax);
     const normalTxt=st1.normal===stMax.normal?`${st1.normal.toLocaleString()} <i>只</i>`:`${st1.normal.toLocaleString()} ~ ${stMax.normal.toLocaleString()} <i>只</i>`;
     const rainbowTxt=st1.rainbow===stMax.rainbow?`${st1.rainbow.toLocaleString()} <i>只</i>`:`${st1.rainbow.toLocaleString()} ~ ${stMax.rainbow.toLocaleString()} <i>只</i>`;
     const subNormal=st1.normal===stMax.normal?`折合 ${st1.mini.toLocaleString()} 小企鹅 · ${st1.soul.toLocaleString()} 企鹅魂`:`×${m1} 达 RANK ${r1}（${st1.normal} 只）· ×${mMax} 达 RANK ${rMax}（${stMax.normal} 只）`;
     const subRainbow=st1.rainbow===stMax.rainbow?(st1.rainbow?'含 50 / 100 / 150 级虹限突破':'此区间不涉及虹企鹅突破'):`×${m1} 需 ${st1.rainbow} 只 · ×${mMax} 需 ${stMax.rainbow} 只`;
     statueHTML=`<div class="character-statue-summary120" data-statue-normal="${st1.normal}" data-statue-rainbow="${st1.rainbow}">
      <div class="statue-head120"><strong>对应等级上限所需企鹅</strong><span class="statue-cap-pill120">RANK ${r1}${rMax>r1?' ~ '+rMax:''}</span></div>
      <div class="statue-tiles120">
       <div class="statue-tile120 is-normal"><small>普通企鹅（ペンギンスタチュウ）</small><b>${normalTxt}</b><span>${subNormal}</span></div>
       <div class="statue-tile120 is-rainbow"><small>虹企鹅（虹限スタチュウ）</small><b>${rainbowTxt}</b><span>${subRainbow}</span></div>
      </div>
     </div>`;
    }
   }
   const caption=byTarget?`RANK ${rank} → RANK ${target}`:`游玩 ${songs.toLocaleString()} 首后的角色进度`;
   result.innerHTML=`${statueHTML}<table class="target-tolerance91"><caption>${caption}</caption><thead><tr><th>经验倍率</th>${byTarget?'<th>所需歌曲</th><th>所需整 PC</th>':'<th>达到等级</th><th>下一级进度</th>'}</tr></thead><tbody>${rows.join('')}</tbody></table>`;
  };
 }
 const level=equippedCharacterLevel(current?.player);
 const synced=panel.querySelector('[data-rank-sync]');
 const rank=panel.querySelector('[name="rank"]'),target=panel.querySelector('[name="target"]');
 const identity=String(current?.sourceId??current?.key??'')+':'+(current?.player?.character?.id??'')+':'+(level??'');
 if(rank.dataset.synced!==identity){
  rank.dataset.synced=identity;
  rank.value=level??'';
  panel.querySelector('[name="progress"]').value='0';
  panel.querySelector('.character-rank-result').replaceChildren();
  if(level!==null&&!target.value)target.value=Math.min(CHARACTER_RANK_CAP,level+1);
 }
 synced.textContent=level===null?'请填写装备角色的 RANK。':'已读取装备角色 RANK '+level;
}

function installCalculator91(){
 const type=$('#targetType');if(!type)return;
 if(!$('#targetNotes91')){
  ($('#targetCalculate')||$('#targetResult')).insertAdjacentHTML('beforebegin','<div id="targetNotes91"><div class="target-notes-field"><label>总物量<input id="targetNoteCount" type="number" inputmode="numeric" min="1" max="10000000" step="1" placeholder="填写谱面总物量"></label><button id="targetClearChart" type="button" class="btn small" hidden>改用手动物量</button></div><small id="targetNotesHelp"></small></div>');
  $('#targetNoteCount').oninput=()=>{if(type.value==='score')targetCalculate();};
  $('#targetClearChart').onclick=()=>{clearCalculatorChart91();$('#calcSongSearch').value='';$('#targetResult').textContent='填写总物量后计算容错。';$('#targetNoteCount').focus();};
  const prior=type.onchange;type.onchange=e=>{prior?.call(type,e);syncCalculatorNotes91();$('#targetResult').textContent='';if(type.value==='score'&&$('#targetNoteCount').value)targetCalculate();};
  const value=$('#targetValue'),previous=value.oninput;value.oninput=e=>{previous?.call(value,e);if(type.value==='score'&&$('#targetNoteCount').value)targetCalculate();};
  $('#targetCalculate').onclick=targetCalculate;
  $$('#calculatorPage [data-calc-preset]').forEach(btn=>{
   btn.onclick=()=>{
    const sc=btn.dataset.calcPreset||'',lamp=btn.dataset.calcLamp||'';
    if($('#calcScore'))$('#calcScore').value=sc;
    if($('#ratingScore'))$('#ratingScore').value=sc;
    if($('#calcCombo'))$('#calcCombo').value=lamp;
    $$('#calculatorPage [data-calc-preset]').forEach(x=>x.classList.toggle('is-active',x===btn));
    if(typeof calculator==='function')calculator();
    if(typeof ratingCalculator==='function')ratingCalculator();
   };
  });
 }
 const scopePill=$('#calcScopePill');
 if(scopePill){
  const isPL=typeof isParadiseLostRating120==='function'&&isParadiseLostRating120(constantVersion);
  const vObj=typeof CONSTANT_VERSIONS!=='undefined'?CONSTANT_VERSIONS.find(v=>v.version===constantVersion):null;
  const vName=vObj?(typeof versionLabel==='function'?versionLabel(vObj):vObj.title):'当前定数';
  scopePill.textContent=isPL?`${vName} · SSS 封顶 +2.00`:`${vName} · SSS+ 封顶 +2.15`;
 }
 syncCalculatorNotes91();
 installCharacterCalculator112();
}
const renderBefore91=render;
render=function(){const result=renderBefore91();if(tab==='calculator')installCalculator91();return result;};
