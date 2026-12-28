function scoreOverrideStorageKey(account=current){return 'chuni-score-overrides:'+(siteUser?.id||'guest')+':'+account?.key;}
function scoreOverridesFor(account=current){if(!account)return {};return account.sourceId?account.scoreOverrides||{}:read(scoreOverrideStorageKey(account),account.scoreOverrides||{});}
function effectiveScores(baseScores=current?.scores||[],account=current){
 const merged=manualScores?.length?mergeManualScores(baseScores,manualScores):baseScores;
 return applyScoreOverrides(merged,scoreOverridesFor(account));
}
async function commitScoreCorrection(row,action,value){
 const account=current,owner=siteUser?.id||'guest';if(!account||account.empty)throw Error('请先选择玩家档案');
 const key=row.id+':'+row.level_index;let response;
 if(siteUser&&account.sourceId){
  const result=await api(action==='update'?'/api/manual-scores':'/api/manual-scores/'+row.id+'/'+row.level_index,
   action==='update'?{method:'POST',body:JSON.stringify({id:row.id,level_index:row.level_index,...value})}:{method:'DELETE'});
  if(siteUser?.id!==owner)throw Error('账号已切换');
  manualScores=result.scores;
  setRows();render();document.dispatchEvent(new CustomEvent('chuni:score-change'));return result;
 }else{
  const overrides={...scoreOverridesFor(account)};
  if(action==='restore')delete overrides[key];else overrides[key]=action==='delete'?{deleted:true,updatedAt:Date.now()}:{...value,updatedAt:Date.now()};
  response={scoreOverrides:overrides,scoreRevision:(account.scoreRevision||0)+1};localStorage.setItem(scoreOverrideStorageKey(account),JSON.stringify(overrides));
 }
 if(current!==account||(siteUser?.id||'guest')!==owner)throw Error('玩家档案已切换，请重新打开成绩');
 account.scoreOverrides=response.scoreOverrides;account.scoreRevision=response.scoreRevision;account.time=Date.now();
 setRows();save();render();document.dispatchEvent(new CustomEvent('chuni:score-change'));return response;
}
function openScoreEditor(row){
 if(!current||current.empty){toast('请先选择玩家档案');return;}
 let d=$('#scoreEditorDialog');if(!d){d=document.createElement('dialog');d.id='scoreEditorDialog';d.className='insight-dialog score-editor-dialog';document.body.append(d);}
 const cloud=Boolean(siteUser&&current.sourceId),manual=cloud&&manualScores.find(r=>key(r)===key(row));
 const existing=manual||rows.find(r=>key(r)===key(row))||row,hasOverride=!cloud&&Object.hasOwn(scoreOverridesFor(),key(row));
 d.innerHTML=`<form method="dialog" class="dialoghead"><h2>编辑谱面成绩</h2><button class="btn small">关闭</button></form><div class="insight-body"><div class="score-edit-chart"><b>${esc(row.title)}</b><span>${DIFF[row.level_index]} ${esc(row.level||'')} · 定数 ${row.constant?.toFixed(1)??'未知'}</span></div>${cloud?'<p class="note">保存到手动成绩，原始成绩不变。</p>':'<p class="note">修改保存在本机当前玩家档案中。</p>'}<form id="scoreCorrectionForm"><label for="correctionScore">谱面分数<input id="correctionScore" type="number" inputmode="numeric" min="0" max="1010000" step="1" required value="${Number.isInteger(existing.score)?existing.score:''}" placeholder="填写实际分数"></label><div class="score-edit-fields"><label for="correctionCombo">达成标记<select id="correctionCombo">${[['','无 FC'],['fullcombo','FULL COMBO'],['alljustice','ALL JUSTICE'],['alljusticecritical','AJC · 理论值']].map(([v,n])=>`<option value="${v}" ${v===(existing.full_combo||'')?'selected':''}>${n}</option>`).join('')}</select></label><label for="correctionChain">FULL CHAIN<select id="correctionChain">${[['','无'],['fullchain','FULL CHAIN 铂'],['fullchain2','FULL CHAIN 金']].map(([v,n])=>`<option value="${v}" ${v===(existing.full_chain||'')?'selected':''}>${n}</option>`).join('')}</select></label></div><p id="scoreCorrectionError" class="err" role="alert"></p><div class="score-edit-actions"><button class="btn gold" type="submit" id="saveScoreCorrection">保存成绩</button>${hasOverride?'<button class="btn" type="button" id="restoreScoreCorrection">恢复原始记录</button>':''}</div></form><div class="score-delete-area" ${cloud&&!manual?'hidden':''}><button type="button" class="btn danger" id="deleteScoreCorrection">${cloud?'删除手动成绩':'删除本谱面成绩'}</button><div id="scoreDeleteConfirm" hidden><p>${cloud?'仅删除手动记录，保留各数据源原始成绩。':'删除后，此谱面将在本站按未游玩处理；可重新打开并恢复原始记录。'}</p><button class="btn danger" id="confirmDeleteScore">确认删除</button><button class="btn" id="cancelDeleteScore">取消</button></div></div></div>`;
 const run=async(action,value={})=>{const buttons=[...d.querySelectorAll('button')];buttons.forEach(b=>b.disabled=true);try{await commitScoreCorrection(row,action,value);d.close();toast(cloud?(action==='delete'?'已删除手动成绩':'已保存到手动成绩'):action==='delete'?'已删除本站成绩':action==='restore'?'已恢复原始记录':'成绩已更新');}catch(e){$('#scoreCorrectionError').textContent=e.message;}finally{buttons.forEach(b=>b.disabled=false);}};
 $('#correctionCombo').onchange=e=>{if(e.target.value==='alljusticecritical')$('#correctionScore').value='1010000';};
 $('#correctionScore').oninput=e=>{const n=Number(e.target.value);if(n===1010000)$('#correctionCombo').value='alljusticecritical';else if($('#correctionCombo').value==='alljusticecritical')$('#correctionCombo').value=n>=1000000?'alljustice':n>=500000?'fullcombo':'';else if($('#correctionCombo').value==='alljustice'&&n<1000000)$('#correctionCombo').value=n>=500000?'fullcombo':'';else if($('#correctionCombo').value==='fullcombo'&&n<500000)$('#correctionCombo').value='';};
 $('#scoreCorrectionForm').onsubmit=e=>{e.preventDefault();const score=Number($('#correctionScore').value),full_combo=$('#correctionCombo').value||null,full_chain=$('#correctionChain').value||null;if(!Number.isInteger(score)||score<0||score>1010000||full_combo==='fullcombo'&&score<500000||full_combo==='alljustice'&&score<1000000||full_combo==='alljusticecritical'&&score!==1010000){$('#scoreCorrectionError').textContent='请检查分数与标记；FC 至少 500,000，AJ 至少 1,000,000，AJC 为 1,010,000。';return;}run('update',{score,full_combo,full_chain});};
 if($('#restoreScoreCorrection'))$('#restoreScoreCorrection').onclick=()=>run('restore');
 $('#deleteScoreCorrection').onclick=()=>{$('#scoreDeleteConfirm').hidden=false;};$('#cancelDeleteScore').onclick=()=>{$('#scoreDeleteConfirm').hidden=true;};$('#confirmDeleteScore').onclick=()=>run('delete');if(typeof DialogStack!=='undefined'){DialogStack.open(d);DialogStack.registerLayer(d,()=>{const cf=$('#scoreDeleteConfirm');if(cf&&!cf.hidden){cf.hidden=true;return true;}return false;});}else if(!d.open)d.showModal();
}
function detailScoreEditorSection(row){const box=$('#detailBody');if(!box||!current||current.empty)return;const editButton=$('#editManualChart');if(editButton){editButton.textContent=current.sourceId?'编辑手动成绩':'编辑 / 删除成绩';editButton.onclick=()=>openScoreEditor(row);}box.insertAdjacentHTML('beforeend','<div class="detail-score-editor"><button type="button" class="btn" id="detailEditScore" title="编辑成绩与标记">编辑成绩</button><small>'+(current.sourceId?'保存到手动成绩':'支持修改、删除及恢复本站成绩')+'</small></div>');$('#detailEditScore').onclick=()=>openScoreEditor(row);if(row.constantEvidenceType==='historical-op-crosscheck')box.insertAdjacentHTML('beforeend','<p class="constant-history-note">历史参考定数 '+row.constant.toFixed(1)+'：作者实测与同期 OP 记录交叉核对；尚无 X-VERSE 单独确认。</p>');const score=box.querySelector('.detailgrid>div:first-child b');if(score){score.setAttribute('role','button');score.tabIndex=0;score.title='编辑本谱面成绩';score.onclick=()=>openScoreEditor(row);score.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openScoreEditor(row);}};}}
