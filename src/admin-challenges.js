'use strict';
// DeepChuni Dev-Only Admin Console · Challenge Publisher & Manual Proof Review UI.
// Zero inline scripts or event handlers (strict CSP: script-src 'self'; style-src 'self').

const chAdminState={
 subTab:'list',
 subStatus:'pending',
 challenges:[],
 summary:{totalChallenges:0,activeChallenges:0,totalCompletions:0,pendingReviews:0},
 submissions:[],
 subCounts:{all:0,pending:0,approved:0,rejected:0},
 editorId:null,
 locked:false,
 currencyName:'企鹅币',
 vaultItems:[],
 searchRequest:0,
 editorSongs:[],
 editorTiers:[],
 searchTimer:null,
 reReviewId:null
};

const CH_ADMIN_DIFFS=['BASIC','ADVANCED','EXPERT','MASTER','ULTIMA',"WORLD'S END"];
const CH_ADMIN_LAMPS={'':'不限',fullcombo:'FC',alljustice:'AJ',alljusticecritical:'AJC'};
const CH_ADMIN_STATUS_LABELS={active:'进行中',paused:'已暂停',archived:'已归档'};
const CH_SUB_STATUS_LABELS={pending:'待审核',approved:'已通过',rejected:'已驳回'};

function updateNavChallengesBadge(n){
 const el=$('#navChallengesBadge');
 if(!el)return;
 const v=Math.max(0,Number(n)||0);
 el.textContent=String(v);
 el.hidden=v<=0;
}

function chChartKey(song){
 return song.id+':'+song.difficulty;
}

function chAdminSongReqBadgesHtml(s){
 const badges=[];
 if(s?.minScore!=null&&s.minScore!==''&&Number.isFinite(Number(s.minScore))){
  badges.push(`<span class="ch-song-req is-score">≥ ${Number(s.minScore).toLocaleString('en-US')}</span>`);
 }
 const lamp=s?.minLamp?String(s.minLamp).trim().toLowerCase():'';
 if(lamp){
  const lampCls=lamp==='fullcombo'?' is-fc':lamp==='alljustice'?' is-aj':lamp==='alljusticecritical'?' is-ajc':'';
  badges.push(`<span class="ch-song-req is-lamp${lampCls}">${esc(CH_ADMIN_LAMPS[lamp]||lamp)}</span>`);
 }
 return badges.join('');
}

function chFormatTierCondition(t,songs=[]){
 const parts=[];
 if(t.minTotalScore!=null&&t.minTotalScore!=='')parts.push('总分 ≥ '+Number(t.minTotalScore).toLocaleString('en-US'));
 if(t.minPerSongScore!=null&&t.minPerSongScore!=='')parts.push('单曲 ≥ '+Number(t.minPerSongScore).toLocaleString('en-US'));
 if(t.minLamp)parts.push('全曲 '+(CH_ADMIN_LAMPS[t.minLamp]||t.minLamp));
 const lamps=Object.keys(CH_ADMIN_LAMPS);
 for(const song of songs){
  const rule=t.songRules?.[chChartKey(song)];
  const hasRule=Boolean(rule&&((rule.minScore!=null&&rule.minScore!=='')||rule.minLamp));
  const hasSongReq=Boolean((song.minScore!=null&&song.minScore!=='')||song.minLamp);
  if(!hasRule&&!hasSongReq)continue;
  const score=Math.max(song.minScore||0,t.minPerSongScore||0,rule?.minScore||0);
  const lamp=lamps[Math.max(0,...[song.minLamp,t.minLamp,rule?.minLamp].map(l=>lamps.indexOf(l)))];
  if(score||lamp)parts.push([song.title,CH_ADMIN_DIFFS[song.difficulty],score?'≥ '+score.toLocaleString('en-US'):'',lamp?CH_ADMIN_LAMPS[lamp]:''].filter(Boolean).join(' '));
 }
 return parts.length?parts.join(' · '):'连续完成指定曲目';
}

function chLocked(ch){
 return !!(ch?.locked || Number(ch?.clearCount)>0);
}

function chRewards(t){
 const ids=t.collectibleIds||t.collectibles?.map(i=>i.id)||[];
 const names=ids.map(id=>(t.collectibles||[]).find(i=>i.id===id)?.name||chAdminState.vaultItems.find(i=>i.id===id)?.name||id);
 return [...names,t.currencyAmount?chAdminState.currencyName+' × '+t.currencyAmount:'',t.reward].filter(Boolean).join(' · ');
}

function chLampOptions(value){
 return Object.entries(CH_ADMIN_LAMPS).map(([k,label])=>`<option value="${k}" ${k===(value||'')?'selected':''}>${label}</option>`).join('');
}

async function cloneChallenge(id,btn,dlg){
 btn.disabled=true;
 try{
  const result=await api('/api/admin/console/challenges/'+encodeURIComponent(id)+'/clone','POST',{});
  dlg?.close();
  status('已复制为新课题');
  await challengesView(state.request,true);
  const copy=chAdminState.challenges.find(c=>c.id===result.challenge?.id);
  if(copy)openChallengeEditor(copy);
 }catch(err){
  if(dlg?.open)$('#chEditorError').textContent=err.message;
  else status(err.message,true);
 }finally{btn.disabled=false;}
}

function ensureAdminChallengeDialogs(){
 if(!$('#challengeEditorDialog')){
  const dlg=document.createElement('dialog');
  dlg.id='challengeEditorDialog';
  dlg.innerHTML=`<div class="dialog-heading"><h2 id="chEditorHeading">发布挑战课题</h2><button type="button" data-ch-close="challengeEditorDialog">关闭</button></div>
   <form id="chEditorForm">
    <div class="ch-form-grid">
     <label>课题标题<input id="chTitleInput" required maxlength="64" placeholder="例如：第一期 · 14+ 三连挑战"></label>
     <label>课题状态<select id="chStatusInput"><option value="active">进行中（立即发布）</option><option value="paused">已暂停</option><option value="archived">已归档</option></select></label>
     <label>排序（越小越前）<input id="chSortInput" type="number" min="-999" max="999" step="1" value="0"></label>
    </div>
    <label for="chDescInput">课题说明（可选）</label>
    <textarea id="chDescInput" rows="7" maxlength="600" placeholder="可补充活动规则、奖励兑换方式或截图要求…"></textarea>
    <div class="ch-editor-sec-head">
     <label>开始时间（留空不限）<input id="chStartsAt" type="datetime-local" step="1"></label>
     <label>结束时间（留空不限）<input id="chEndsAt" type="datetime-local" step="1"></label>
     <button type="button" id="chCloneBtn">复制为新课题</button>
    </div>
    <div id="chLockNotice" hidden>🔒 已有玩家通关，曲目/档位/奖励已冻结防追溯错发</div>
    <fieldset id="chStructure">
    <section class="ch-editor-section">
     <div class="ch-editor-sec-head"><strong>1. 曲目池与 N 选 K</strong><small id="chSongsCountNote"></small></div>
     <div class="ch-editor-sec-head">
      <label>连打曲数 K<input id="chPickCount" type="number" min="1" step="1" required></label>
      <label class="ch-check"><input id="chStrictOrder" type="checkbox">要求严格按曲目池顺序完成</label>
     </div>
     <div class="ch-selected-songs" id="chSelectedSongs"></div>
     <div class="ch-search-row">
      <input type="search" id="chSongSearchInput" placeholder="搜索曲名 / 别名 / 拼音 / 曲师 / ID，点击下方难度即可添加" autocomplete="off">
      <button type="button" id="chSongSearchBtn">搜索</button>
     </div>
     <div class="ch-song-results" id="chSongResults"></div>
    </section>
    <section class="ch-editor-section">
     <div class="ch-editor-sec-head"><strong>2. 多档目标与累计奖励</strong><button type="button" id="chAddTierBtn">＋ 添加一档目标</button></div>
     <div class="ch-tier-editor-list" id="chTierList"></div>
    </section>
    </fieldset>
    <p id="chEditorError" class="error" role="alert"></p>
    <div class="action-strip">
     <button type="submit" class="primary" id="chEditorSubmit">保存并发布课题</button>
     <button type="button" data-ch-close="challengeEditorDialog">取消</button>
    </div>
   </form>`;
  document.body.append(dlg);
  dlg.querySelectorAll('[data-ch-close]').forEach(b=>b.addEventListener('click',()=>dlg.close()));
  $('#chCloneBtn').addEventListener('click',e=>cloneChallenge(chAdminState.editorId,e.currentTarget,dlg));
  $('#chAddTierBtn').addEventListener('click',()=>{
   syncChEditorTiersFromDom();
   if(chAdminState.editorTiers.length>=6)return;
   chAdminState.editorTiers.push({id:'',name:'目标 '+(chAdminState.editorTiers.length+1),minTotalScore:'',minPerSongScore:'',minLamp:'',reward:''});
   renderChEditorTiers();
  });
  const runSearch=async()=>{
   clearTimeout(chAdminState.searchTimer);
   const request=++chAdminState.searchRequest;
   if(chAdminState.locked||!dlg.open)return;
   const q=dlg.querySelector('#chSongSearchInput').value.trim();
   const box=dlg.querySelector('#chSongResults');
   box.innerHTML='<p class="note">正在搜索曲库…</p>';
   try{
    const d=await api('/api/admin/console/challenges/songs?q='+encodeURIComponent(q));
    if(request===chAdminState.searchRequest)renderChSongResults(d.songs||[]);
   }catch(err){
    if(request===chAdminState.searchRequest)box.innerHTML='<p class="error">'+esc(err.message)+'</p>';
   }
  };
  $('#chSongSearchBtn').addEventListener('click',runSearch);
  $('#chSongSearchInput').addEventListener('keydown',e=>{
   if(e.key==='Enter'){e.preventDefault();runSearch();}
  });
  $('#chSongSearchInput').addEventListener('input',()=>{
   clearTimeout(chAdminState.searchTimer);
   chAdminState.searchTimer=setTimeout(runSearch,220);
  });
  dlg.addEventListener('close',()=>{
   clearTimeout(chAdminState.searchTimer);
   chAdminState.searchRequest++;
  });
  $('#chEditorForm').addEventListener('submit',async e=>{
   e.preventDefault();
   const errEl=dlg.querySelector('#chEditorError');
   const btn=dlg.querySelector('#chEditorSubmit');
   errEl.textContent='';
   syncChEditorTiersFromDom();
   if(!chAdminState.editorSongs.length){errEl.textContent='请至少添加 1 首课题歌曲';return;}
   if(!chAdminState.editorTiers.length){errEl.textContent='请至少设置 1 个目标档位';return;}
   const payload={
    title:dlg.querySelector('#chTitleInput').value.trim(),
    status:dlg.querySelector('#chStatusInput').value,
    sortOrder:Number(dlg.querySelector('#chSortInput').value)||0,
    description:(window.DeepRichTextEditor?DeepRichTextEditor.fieldValue(dlg.querySelector('#chDescInput')):dlg.querySelector('#chDescInput').value).trim(),
    endsAt:Date.parse($('#chEndsAt').value)||null
   };
   if(!chAdminState.locked){
    payload.startsAt=Date.parse($('#chStartsAt').value)||null;
    payload.pickCount=Number($('#chPickCount').value);
    payload.strictOrder=$('#chStrictOrder').checked;
    payload.songs=chAdminState.editorSongs.map(({id,difficulty,title,level,constant,minScore,minLamp})=>({
     id,difficulty,title,level,constant,minScore:minScore??null,minLamp:minLamp||''
    }));
    payload.tiers=chAdminState.editorTiers.map(t=>({
     id:t.id||undefined,name:t.name.trim(),songRules:t.songRules,
     minTotalScore:t.minTotalScore===''?null:Number(t.minTotalScore),
     minPerSongScore:t.minPerSongScore===''?null:Number(t.minPerSongScore),
     minLamp:t.minLamp,collectibleIds:t.collectibleIds,currencyAmount:t.currencyAmount,reward:t.reward.trim()
    }));
    if(payload.tiers.some(t=>!t.reward&&!t.currencyAmount&&!t.collectibleIds.length)){
     errEl.textContent='每档至少填写一种奖励（收藏品、货币或文字备注）';return;
    }
   }
   btn.disabled=true;
   try{
    if(chAdminState.editorId){
     await api('/api/admin/console/challenges/'+encodeURIComponent(chAdminState.editorId),'PUT',payload);
     status('课题已更新');
    }else{
     await api('/api/admin/console/challenges','POST',payload);
     status('新课题已发布');
    }
    dlg.close();
    await challengesView(state.request,true);
   }catch(err){
    errEl.textContent=err.message;
   }finally{
    btn.disabled=false;
   }
  });
 }
 if(!$('#challengeCompletionsDialog')){
  const dlg=document.createElement('dialog');
  dlg.id='challengeCompletionsDialog';
  dlg.innerHTML=`<div class="dialog-heading"><h2 id="chCompTitle">课题达成名单</h2><button type="button" data-ch-close="challengeCompletionsDialog">关闭</button></div><div id="chCompBody"></div>`;
  document.body.append(dlg);
  dlg.querySelector('[data-ch-close]').addEventListener('click',()=>dlg.close());
 }
 if(!$('#challengeProofZoomDialog')){
  const dlg=document.createElement('dialog');
  dlg.id='challengeProofZoomDialog';
  dlg.innerHTML=`<div class="dialog-heading"><h2>游玩截图大图</h2><button type="button" data-ch-close="challengeProofZoomDialog">关闭</button></div><div class="ch-zoom-img-wrap"><img id="chZoomImg" alt="玩家游玩证明截图"></div>`;
  document.body.append(dlg);
  dlg.querySelector('[data-ch-close]').addEventListener('click',()=>dlg.close());
 }
}

function renderChSelectedSongs(){
 const host=$('#chSelectedSongs'),note=$('#chSongsCountNote');
 if(!host)return;
 const songs=chAdminState.editorSongs;
 const k=$('#chPickCount');
 const oldMax=Number(k.max);
 const max=Math.max(1,songs.length);
 if(!k.value||Number(k.value)===oldMax||Number(k.value)>max)k.value=String(max);
 k.max=String(max);
 note.textContent=`已选 ${songs.length} 首`;
 host.innerHTML=songs.map((s,i)=>`<div class="ch-song-rule">
  <span class="ch-song-chip"><img src="/jacket/${encodeURIComponent(s.id)}?v=90" alt="" width="34" height="34">
   <span class="ch-song-chip-meta"><span class="ch-song-chip-title">${i+1}. ${esc(s.title)}</span>
   <span class="ch-diff-tag diff-${Number(s.difficulty)}">${esc(CH_ADMIN_DIFFS[s.difficulty]||'DIFF')} ${esc(s.level)}${s.constant!=null?' · '+Number(s.constant).toFixed(1):''}</span></span></span>
  <label>最低分<input data-min-score type="number" min="0" max="1010000" step="1" placeholder="不限" value="${esc(s.minScore)}"></label>
  <label>达成灯<select data-min-lamp>${chLampOptions(s.minLamp)}</select></label>
  <button type="button" data-ch-rm-song="${i}" aria-label="移除该曲目">×</button>
 </div>`).join('')||'<span class="note">请搜索曲目，按所需顺序点击难度添加。</span>';
 host.querySelectorAll('.ch-song-rule').forEach((row,i)=>{
  row.querySelector('[data-min-score]').addEventListener('input',e=>songs[i].minScore=e.target.value===''?null:Number(e.target.value));
  row.querySelector('[data-min-lamp]').addEventListener('change',e=>songs[i].minLamp=e.target.value);
  row.querySelector('button').addEventListener('click',()=>{
   syncChEditorTiersFromDom();
   songs.splice(i,1);
   renderChSelectedSongs();
   renderChEditorTiers();
  });
 });
}

function renderChSongResults(songs){
 const box=$('#chSongResults');
 if(!box)return;
 if(!songs.length){
  box.innerHTML='<p class="note">未找到匹配曲目，请尝试曲名关键词、别名、拼音或曲目 ID。</p>';
  return;
 }
 box.innerHTML=songs.map(s=>`<div class="ch-song-res-item"><div class="ch-song-res-left"><img src="${esc(s.jacket)}" alt="" width="36" height="36" loading="lazy"><div class="ch-song-res-info"><b>${esc(s.title)}</b><small>#${esc(s.id)}${s.artist?' · '+esc(s.artist):''}</small></div></div><div class="ch-song-res-diffs">${(s.difficulties||[]).map(d=>`<button type="button" class="ch-pick-diff-btn ch-diff-tag diff-${Number(d.difficulty)}" data-ch-add-song="${esc(s.id)}" data-ch-add-diff="${Number(d.difficulty)}" data-ch-add-title="${esc(s.title)}" data-ch-add-level="${esc(d.level||'')}" data-ch-add-const="${esc(d.constant)}">${esc(d.name)} ${esc(d.level||'')}</button>`).join('')}</div></div>`).join('');
 box.querySelectorAll('[data-ch-add-song]').forEach(btn=>{
  btn.addEventListener('click',()=>{
   if(chAdminState.editorSongs.length>=32){$('#chEditorError').textContent='曲目池最多 32 首';return;}
   $('#chEditorError').textContent='';
   syncChEditorTiersFromDom();
   const rawC=btn.dataset.chAddConst;
   chAdminState.editorSongs.push({
    id:Number(btn.dataset.chAddSong),
    difficulty:Number(btn.dataset.chAddDiff),
    title:btn.dataset.chAddTitle,
    level:btn.dataset.chAddLevel,
    constant:rawC!==''?Number(rawC):null
   });
   renderChSelectedSongs();
   renderChEditorTiers();
  });
 });
}

function chTierSongRules(row){
 const rules={};
 for(const field of row.querySelectorAll('[data-chart-key]')){
  const score=field.querySelector('[data-rule-score]').value;
  const minLamp=field.querySelector('[data-rule-lamp]').value;
  if(score!==''||minLamp)rules[field.dataset.chartKey]={minScore:score===''?null:Number(score),minLamp};
 }
 return rules;
}

function chTierRuleFields(tier){
 const charts=new Map(chAdminState.editorSongs.map(song=>[chChartKey(song),song]));
 if(!charts.size)return '';
 return `<details class="ch-reward-note"><summary>本档单曲要求（与曲池及全曲要求取较高值）</summary>
  ${[...charts].map(([key,song])=>{
   const rule=tier.songRules?.[key];
   return `<div class="ch-song-rule" data-chart-key="${esc(key)}">
    <span>${esc(song.title)} · ${esc(CH_ADMIN_DIFFS[song.difficulty])}</span>
    <label>最低分<input type="number" data-rule-score min="0" max="1010000" step="1" placeholder="不限" value="${esc(rule?.minScore??'')}"></label>
    <label>达成灯<select data-rule-lamp>${chLampOptions(rule?.minLamp)}</select></label>
   </div>`;
  }).join('')}</details>`;
}

function syncChEditorTiersFromDom(){
 const rows=document.querySelectorAll('#chTierList .ch-tier-editor-row');
 if(!rows.length)return;
 chAdminState.editorTiers=[...rows].map((row,idx)=>({
  ...chAdminState.editorTiers[idx],
  songRules:chTierSongRules(row),
  collectibleIds:chAdminState.editorTiers[idx].collectibleIds||[],
  currencyAmount:Number(row.querySelector('[data-tf="currencyAmount"]').value),
  name:row.querySelector('[data-tf="name"]')?.value||'',
  minTotalScore:row.querySelector('[data-tf="minTotalScore"]')?.value||'',
  minPerSongScore:row.querySelector('[data-tf="minPerSongScore"]')?.value||'',
  minLamp:row.querySelector('[data-tf="minLamp"]')?.value||'',
  reward:row.querySelector('[data-tf="reward"]')?.value||''
 }));
}

function renderChEditorTiers(){
 const host=$('#chTierList');
 if(!host)return;
 host.innerHTML=chAdminState.editorTiers.map((t,i)=>`<div class="ch-tier-editor-row" data-tier-idx="${i}">
  <label>档位名称<input data-tf="name" required maxlength="32" value="${esc(t.name)}" placeholder="如：基础 / 进阶 / 金档"></label>
  <label>总分要求<input data-tf="minTotalScore" type="number" min="0" step="1" value="${esc(t.minTotalScore??'')}" placeholder="如：3000000"></label>
  <label>单曲最低分(选填)<input data-tf="minPerSongScore" type="number" min="0" max="1010000" step="1" value="${esc(t.minPerSongScore??'')}" placeholder="留空不限"></label>
  <label>达成灯<select data-tf="minLamp">${chLampOptions(t.minLamp)}</select></label>
  <label>${esc(chAdminState.currencyName)}奖励<input type="number" min="0" step="1" required data-tf="currencyAmount" value="${esc(t.currencyAmount??0)}"></label>
  <label class="ch-reward-note">文字备注<input data-tf="reward" maxlength="80" value="${esc(t.reward)}" placeholder="已有收藏品或货币时可选"></label>
  ${chTierRuleFields(t)}
  <div class="ch-picked">
   ${(t.collectibleIds||[]).map((id,index)=>{
    const item=t.collectibles?.find(v=>v.id===id)||chAdminState.vaultItems.find(v=>v.id===id)||{name:id};
    return `<span class="ch-item-pill">${adminVault.thumb(item)}${esc(item.name)}<button type="button" data-unpick="${index}" aria-label="移除 ${esc(item.name)}">×</button></span>`;
   }).join('')}
   <button type="button" data-pick>从收藏品库选择</button>
  </div>
  <div class="ch-tier-row-ops">
   <button type="button" data-tier-move="up" data-idx="${i}" ${i===0?'disabled':''} aria-label="上移">↑</button>
   <button type="button" data-tier-move="down" data-idx="${i}" ${i===chAdminState.editorTiers.length-1?'disabled':''} aria-label="下移">↓</button>
   <button type="button" class="danger" data-tier-del="${i}" ${chAdminState.editorTiers.length<=1?'disabled':''} aria-label="删除档位">×</button>
  </div>
 </div>`).join('');
 host.querySelectorAll('[data-tier-idx]').forEach((row,i)=>{
  row.querySelector('[data-pick]').addEventListener('click',()=>{
   syncChEditorTiersFromDom();
   const tier=chAdminState.editorTiers[i];
   window.openVaultPickerDialog({selectedIds:tier.collectibleIds,onConfirm:(ids,items=[])=>{
    tier.collectibleIds=ids;
    tier.collectibles=items;
    renderChEditorTiers();
   }});
  });
  row.querySelectorAll('[data-unpick]').forEach(button=>button.addEventListener('click',()=>{
   syncChEditorTiersFromDom();
   chAdminState.editorTiers[i].collectibleIds.splice(Number(button.dataset.unpick),1);
   renderChEditorTiers();
  }));
 });
 host.querySelectorAll('[data-tier-move]').forEach(btn=>{
  btn.addEventListener('click',()=>{
   syncChEditorTiersFromDom();
   const idx=Number(btn.dataset.idx),dir=btn.dataset.tierMove==='up'?-1:1,swap=idx+dir;
   if(swap<0||swap>=chAdminState.editorTiers.length)return;
   const tmp=chAdminState.editorTiers[idx];
   chAdminState.editorTiers[idx]=chAdminState.editorTiers[swap];
   chAdminState.editorTiers[swap]=tmp;
   renderChEditorTiers();
  });
 });
 host.querySelectorAll('[data-tier-del]').forEach(btn=>{
  btn.addEventListener('click',()=>{
   if(chAdminState.editorTiers.length<=1)return;
   syncChEditorTiersFromDom();
   chAdminState.editorTiers.splice(Number(btn.dataset.tierDel),1);
   renderChEditorTiers();
  });
 });
 window.hydrateSiteTrophies?.(host,true);
 if(typeof requestAnimationFrame==='function'){
  requestAnimationFrame(()=>{if(host.isConnected)window.hydrateSiteTrophies?.(host,true);});
 }
}

async function openChallengeEditor(existing=null){
 ensureAdminChallengeDialogs();
 const dlg=$('#challengeEditorDialog');
 chAdminState.editorId=existing?.id||null;
 chAdminState.editorSongs=existing?existing.songs.map(s=>({...s})):[];
 chAdminState.editorTiers=existing?existing.tiers.map(t=>({...t,collectibleIds:[...(t.collectibleIds||t.collectibles?.map(i=>i.id)||[])],minTotalScore:t.minTotalScore??'',minPerSongScore:t.minPerSongScore??''})):[
  {id:'tier_1',name:'基础达标',minTotalScore:'',minPerSongScore:'',minLamp:'',reward:''}
 ];
 chAdminState.locked=chLocked(existing);
 $('#chStructure').disabled=chAdminState.locked;
 $('#chLockNotice').hidden=!chAdminState.locked;
 $('#chCloneBtn').hidden=!existing;
 $('#chStartsAt').disabled=chAdminState.locked;
 $('#chStartsAt').value=adminVault.localTime(existing?.startsAt);
 $('#chEndsAt').value=adminVault.localTime(existing?.endsAt);
 $('#chPickCount').max=String(Math.max(1,chAdminState.editorSongs.length));
 $('#chPickCount').value=String(existing?.pickCount||chAdminState.editorSongs.length||1);
 $('#chStrictOrder').checked=!!existing?.strictOrder;
 $('#chSongResults').replaceChildren();
 $('#chEditorHeading').textContent=existing?'编辑挑战课题':'发布新挑战课题';
 $('#chEditorSubmit').textContent=existing?'保存修改':'发布课题';
 $('#chTitleInput').value=existing?.title||'';
 $('#chStatusInput').value=existing?.status||'active';
 $('#chSortInput').value=String(existing?.sortOrder??0);
 $('#chDescInput').value=existing?.description||'';
 if(window.DeepRichTextEditor){
  const desc=$('#chDescInput');
  if(desc&&!desc.classList.contains('rte-surface'))DeepRichTextEditor.mount(desc,{max:600,label:'课题说明',value:existing?.description||''});
  else if(desc)DeepRichTextEditor.setFieldValue(desc,existing?.description||'');
 }
 $('#chSongSearchInput').value='';
 $('#chEditorError').textContent='';
 renderChSelectedSongs();
 renderChEditorTiers();
 dlg.showModal();
 window.hydrateSiteTrophies?.(dlg,true);
 if(typeof requestAnimationFrame==='function'){
  requestAnimationFrame(()=>{if(dlg.open)window.hydrateSiteTrophies?.(dlg,true);});
 }
 if(!chAdminState.locked)$('#chSongSearchBtn').click();
}

async function openChallengeCompletions(ch){
 ensureAdminChallengeDialogs();
 const dlg=$('#challengeCompletionsDialog');
 $('#chCompTitle').textContent='达成名单 · '+ch.title;
 $('#chCompBody').innerHTML='<p class="note">正在读取达成记录…</p>';
 dlg.showModal();
 try{
  const d=await api('/api/admin/console/challenges/'+encodeURIComponent(ch.id)+'/completions');
  const rows=d.completions||[];
  if(!rows.length){
   $('#chCompBody').innerHTML='<p class="empty">暂时还没有玩家达成该课题</p>';
   return;
  }
  $('#chCompBody').innerHTML=table(
   ['玩家','达成档位','奖励','核验方式','连打总分','达成时间'],
   rows.map(r=>`<tr><td><b>${esc(r.displayName)}</b><small>@${esc(r.username)}</small></td><td><span class="badge">${esc(r.tierName)}</span></td><td>${esc(r.reward)}</td><td><span class="ch-pill ${r.verifiedBy==='manual_admin'?'is-paused':'is-active'}">${r.verifiedBy==='manual_admin'?'人工审核':'Recent 自动'}</span></td><td class="number">${r.totalScore!=null?Number(r.totalScore).toLocaleString('en-US'):'—'}</td><td>${esc(date(r.updatedAt||r.achievedAt))}</td></tr>`),
   '课题达成名单'
  );
 }catch(err){
  $('#chCompBody').innerHTML='<p class="error">'+esc(err.message)+'</p>';
 }
}

function renderAdminChallengesContent(){
 const sum=chAdminState.summary;
 const kpiHtml=`<div class="stats-grid ch-admin-kpis">
  <article class="stat accent-emerald"><span>进行中课题</span><b>${Number(sum.activeChallenges||0)}</b><small class="stat-sub107">总计 ${Number(sum.totalChallenges||0)} 期课题</small></article>
  <article class="stat accent-cyan"><span>累计达成人数</span><b>${Number(sum.totalCompletions||0)}</b><small class="stat-sub107">含 Recent 自动判定与人工通过</small></article>
  <article class="stat accent-rose"><span>待人工审核截图</span><b>${Number(sum.pendingReviews||0)}</b><small class="stat-sub107">玩家上传的游玩截图待确认</small></article>
 </div>`;
 const barHtml=`<div class="ch-admin-bar">
  <div class="admin-subtabs106">
   <button type="button" class="${chAdminState.subTab==='list'?'active':''}" data-ch-subtab="list">课题管理 (${Number(sum.totalChallenges||0)})</button>
   <button type="button" class="${chAdminState.subTab==='reviews'?'active':''}" data-ch-subtab="reviews">游玩截图审核 (${Number(chAdminState.subCounts.pending||0)} 待审)</button>
  </div>
  <div class="ch-admin-bar-right">
   <button type="button" class="primary" id="chAdminCreateBtn">＋ 发布课题</button>
   <button type="button" data-refresh>刷新</button>
  </div>
 </div>`;

 let bodyHtml='';
 if(chAdminState.subTab==='list'){
  if(!chAdminState.challenges.length){
   bodyHtml='<div class="panel"><p class="empty">暂未发布任何挑战课题，点击右上角「＋ 发布课题」创建第一期课题。</p></div>';
  }else{
   bodyHtml='<div class="ch-admin-list">'+chAdminState.challenges.map(ch=>{
    const songsHtml=ch.songs.map(s=>`<span class="ch-song-chip"><img src="${esc(s.jacket)}" alt="" width="34" height="34" loading="lazy"><span class="ch-song-chip-meta"><span class="ch-song-chip-title">${esc(s.title)}</span><span class="ch-song-chip-tags"><span class="ch-diff-tag diff-${Number(s.difficulty)}">${esc(s.diffName)} ${esc(s.level||'')}${s.constant!=null?' · '+Number(s.constant).toFixed(1):''}</span>${chAdminSongReqBadgesHtml(s)}</span></span></span>`).join('');
    const tiersHtml=ch.tiers.map(t=>`<div class="ch-tier-box"><div class="ch-tier-head"><b>${esc(t.name)}</b></div><span class="ch-tier-cond">${esc(chFormatTierCondition(t,ch.songs))}</span><span class="ch-tier-reward">奖励：${esc(chRewards(t))}</span></div>`).join('');
    const nextStatus=ch.status==='active'?'paused':'active';
    const toggleLabel=ch.status==='active'?'暂停':'启用';
    return `<article class="ch-admin-card" data-ch-card="${esc(ch.id)}">
     <div class="ch-admin-card-head">
      <div class="ch-admin-card-title">
       <span class="ch-pill is-${esc(ch.status)}">${esc(CH_ADMIN_STATUS_LABELS[ch.status]||ch.status)}</span>
       <strong>${esc(ch.title)}</strong>
       <span class="ch-pill is-rule">${ch.songs.length} 选 ${Number(ch.pickCount||ch.songs.length)} · ${ch.strictOrder?'严格顺序':'顺序不限'}</span>
      </div>
      <div class="ch-admin-actions">
       <button type="button" data-ch-edit="${esc(ch.id)}">编辑</button>
       <button type="button" data-ch-clone="${esc(ch.id)}">复制为新课题</button>
       <button type="button" data-ch-toggle="${esc(ch.id)}" data-ch-next="${nextStatus}">${toggleLabel}</button>
       <button type="button" data-ch-comps="${esc(ch.id)}">达成名单 (${Number(ch.clearCount??ch.stats?.completions??0)})</button>
       <button type="button" class="danger" data-ch-del="${esc(ch.id)}">${chLocked(ch)?'归档':'删除'}</button>
      </div>
     </div>
     ${ch.description?`<div class="ch-admin-desc${window.DeepRichText?.isRichStored(ch.description)?' is-rich rte-body':''}">${window.DeepRichText?DeepRichText.renderHtml(ch.description):esc(ch.description)}</div>`:''}
     <div class="ch-songs-strip">${songsHtml}</div>
     <div class="ch-tiers-grid">${tiersHtml}</div>
     <div class="ch-admin-meta">
      <span>Recent 自动通过：<b>${Number(ch.stats?.autoCompletions||0)}</b></span>
      <span>人工通过：<b>${Number(ch.stats?.manualCompletions||0)}</b></span>
      <span>待审截图：<b>${Number(ch.stats?.pendingSubmissions||0)}</b></span>
      <span>更新于 ${esc(date(ch.updatedAt))}</span>
     </div>
    </article>`;
   }).join('')+'</div>';
  }
 }else{
  const c=chAdminState.subCounts;
  const filterTabs=`<div class="admin-subtabs106">
   ${[['pending','待审核',c.pending],['approved','已通过',c.approved],['rejected','已驳回',c.rejected],['all','全部',c.all]].map(([k,lbl,n])=>`<button type="button" class="${chAdminState.subStatus===k?'active':''}" data-ch-subfilter="${k}">${lbl} (${Number(n||0)})</button>`).join('')}
  </div>`;
  const listHtml=!chAdminState.submissions.length
   ?'<div class="panel"><p class="empty">当前筛选下暂无玩家上传的游玩截图记录。</p></div>'
   :'<div class="ch-admin-list">'+chAdminState.submissions.map(sub=>{
    const imgsHtml=(sub.images||[]).map(img=>`<button type="button" class="ch-proof-thumb-btn" data-ch-zoom="${esc(img.url)}" aria-label="查看游玩截图大图"><img src="${esc(img.thumbUrl)}" alt="游玩截图缩略图" loading="lazy"></button>`).join('');
    const maxScore=chReviewMaxScore(sub);
    const scoreField=`<label class="ch-review-score">连打总分<input type="number" data-rev-score min="0" max="${maxScore}" step="1" inputmode="numeric" placeholder="可选，0 ~ ${maxScore.toLocaleString('en-US')}" value="${sub.totalScore!=null?esc(sub.totalScore):''}"></label>`;
    const editing=chAdminState.reReviewId===sub.id;
    const reviewControls=sub.status==='pending'
     ?`<div class="ch-review-bar" data-review-box="${esc(sub.id)}">
       <div class="ch-review-tiers" role="group" aria-label="核定档位">${chReviewTierChecks(sub,false)}</div>
       ${scoreField}
       <input type="text" data-rev-note maxlength="240" placeholder="审核备注（可选；驳回建议写明原因）">
       <button type="button" class="primary" data-rev-decide="approve" data-rev-id="${esc(sub.id)}">通过并发放奖励</button>
       <button type="button" class="danger" data-rev-decide="reject" data-rev-id="${esc(sub.id)}">驳回</button>
      </div>`
     :`${chReviewedMeta(sub)}${editing?`<div class="ch-review-bar ch-rereview-bar" data-review-box="${esc(sub.id)}" data-rereview="1">
       <div class="ch-review-decision" role="radiogroup" aria-label="复核结果">
        <label class="ch-check"><input type="radio" name="ch-re-decision-${esc(sub.id)}" data-rev-decision value="approve" ${sub.status==='approved'?'checked':''}>通过</label>
        <label class="ch-check"><input type="radio" name="ch-re-decision-${esc(sub.id)}" data-rev-decision value="reject" ${sub.status==='rejected'?'checked':''}>驳回</label>
       </div>
       <div class="ch-review-tiers" role="group" aria-label="核定档位">${chReviewTierChecks(sub,true)}</div>
       ${scoreField}
       <input type="text" data-rev-note maxlength="240" placeholder="审核备注（可选；驳回建议写明原因）" value="${esc(sub.reviewNote||'')}">
       <button type="button" class="primary" data-rev-save="${esc(sub.id)}">保存复核</button>
       <button type="button" data-rev-cancel="${esc(sub.id)}">取消</button>
      </div>`:`<div class="ch-rereview-ops"><button type="button" data-rev-edit="${esc(sub.id)}">复核 / 编辑</button></div>`}`;
    return `<article class="ch-sub-card" data-sub-id="${esc(sub.id)}">
     <div class="ch-sub-head">
      <div class="ch-sub-who">
       <span class="ch-pill is-${esc(sub.status)}">${esc(CH_SUB_STATUS_LABELS[sub.status]||sub.status)}</span>
       <b>${esc(sub.displayName)}</b>
       <small>@${esc(sub.username)}</small>
       <span class="badge">${esc(sub.challengeTitle)}</span>
       <span class="ch-pill is-rule">申请档位：${esc(sub.targetTierName)}</span>
      </div>
      <small>${esc(date(sub.createdAt))}</small>
     </div>
     ${sub.note?`<p class="ch-sub-note">玩家备注：${esc(sub.note)}</p>`:''}
     <div class="ch-proof-thumbs">${imgsHtml}</div>
     ${reviewControls}
    </article>`;
   }).join('')+'</div>';
  bodyHtml=filterTabs+listHtml;
 }

 $('#content').innerHTML=kpiHtml+barHtml+bodyHtml;
 window.DeepRichText?.paint($('#content'));
 bindAdminChallengesEvents();
}

function chReviewTiers(sub){
 const ch=chAdminState.challenges.find(c=>c.id===sub.challengeId);
 return ch?.tiers?.length?ch.tiers:sub.challengeTiers||[];
}

function chReviewMaxScore(sub){
 const ch=chAdminState.challenges.find(c=>c.id===sub.challengeId);
 const k=Number(sub.pickCount||ch?.pickCount||sub.challengeSongs?.length||ch?.songs?.length||1);
 return Math.max(1,k)*1010000;
}

function chReviewTierChecks(sub,reReview){
 const granted=new Set(sub.grantedTierIds||[]);
 return chReviewTiers(sub).map(t=>{
  const target=t.id===sub.targetTierId, linked=sub.dominatedTierIds?.includes(t.id), owned=granted.has(t.id);
  const checked=reReview?(sub.status==='approved'?owned||target:target||linked):target||linked;
  const tag=target?' (申请档)':linked?' (低门槛自动联动)':owned?' (已核定)':'';
  return `<label class="ch-check"><input type="checkbox" data-rev-tier value="${esc(t.id)}" ${checked?'checked':''}>
      <span>${esc(t.name)}${tag}<small>${esc(chFormatTierCondition(t,sub.challengeSongs))} · ${esc(chRewards(t))}</small></span></label>`;
 }).join('');
}

function chReviewedMeta(sub){
 const granted=(sub.grantedTiers||[]).map(g=>g.tierName||g.tierId).filter(Boolean);
 return `<div class="ch-admin-meta">
  <span>审核人：<b>${esc(sub.reviewedBy||'管理员')}</b></span>
  <span>时间：${esc(date(sub.reviewedAt))}</span>
  <span>连打总分：<b>${sub.totalScore!=null?Number(sub.totalScore).toLocaleString('en-US'):'—'}</b></span>
  ${granted.length?`<span>核定档位：<b>${esc(granted.join('、'))}</b></span>`:''}
  ${sub.reviewNote?`<span>备注：${esc(sub.reviewNote)}</span>`:''}
 </div>`;
}

function chReadReviewScore(box,sub){
 const raw=box?.querySelector('[data-rev-score]')?.value?.trim()??'';
 if(raw==='')return null;
 if(!/^\d+$/.test(raw))throw new Error('连打总分须为合法非负整数');
 const n=Number(raw),max=chReviewMaxScore(sub);
 if(!Number.isSafeInteger(n)||n<0||n>max)throw new Error(`连打总分须为 0–${max.toLocaleString('en-US')} 的整数`);
 return n;
}

function chReviewToast(text,warn=false){
 status(text,warn);
 const toast=document.createElement('div');
 toast.className='ch-grant-toast'+(warn?' is-warn':'');
 toast.setAttribute('role','status');
 toast.textContent=text;
 document.body.append(toast);
 setTimeout(()=>toast.remove(),6500);
}

function chGrantToast(result,sub,ids){
 const tiers=chReviewTiers(sub);
 const granted=result.grantedTiers||result.grantedTierIds||ids;
 const names=granted.map(t=>t.tierName||t.name||tiers.find(x=>x.id===(t.tierId||t))?.name||t.tierId||t);
 const items=(result.grantedCollectibles||[]).map(i=>i.name||i.id);
 const delta=Number(result.currencyDelta||0);
 const score=result.totalScore!=null?' · 连打总分 '+Number(result.totalScore).toLocaleString('en-US'):'';
 const extra=(result.warnings||[]).length?' · '+result.warnings.join(' '):'';
 chReviewToast(`已通过 · 档位：${names.join('、')||'无新增'} · 收藏品：${items.join('、')||'无新增'} · ${chAdminState.currencyName} ${delta>=0?'+':''}${delta}（含重复返还 ${Number(result.refundedCurrency||0)}）${score}${extra}`,Boolean(extra));
}

function bindAdminChallengesEvents(){
 const root=$('#content');
 const createBtn=$('#chAdminCreateBtn');
 if(createBtn)createBtn.addEventListener('click',()=>openChallengeEditor(null));
 root.querySelectorAll('[data-ch-clone]').forEach(btn=>{
  btn.addEventListener('click',()=>cloneChallenge(btn.dataset.chClone,btn));
 });
 root.querySelectorAll('[data-ch-subtab]').forEach(btn=>{
  btn.addEventListener('click',()=>{
   chAdminState.subTab=btn.dataset.chSubtab;
   chAdminState.reReviewId=null;
   challengesView(state.request,true);
  });
 });
 root.querySelectorAll('[data-ch-subfilter]').forEach(btn=>{
  btn.addEventListener('click',()=>{
   chAdminState.subStatus=btn.dataset.chSubfilter;
   chAdminState.reReviewId=null;
   challengesView(state.request,true);
  });
 });
 root.querySelectorAll('[data-ch-edit]').forEach(btn=>{
  btn.addEventListener('click',()=>{
   const ch=chAdminState.challenges.find(c=>c.id===btn.dataset.chEdit);
   if(ch)openChallengeEditor(ch);
  });
 });
 root.querySelectorAll('[data-ch-toggle]').forEach(btn=>{
  btn.addEventListener('click',async()=>{
   btn.disabled=true;
   try{
    await api('/api/admin/console/challenges/'+encodeURIComponent(btn.dataset.chToggle),'PUT',{status:btn.dataset.chNext});
    status('课题状态已更新');
    await challengesView(state.request,true);
   }catch(err){status(err.message,true);btn.disabled=false;}
  });
 });
 root.querySelectorAll('[data-ch-comps]').forEach(btn=>{
  btn.addEventListener('click',()=>{
   const ch=chAdminState.challenges.find(c=>c.id===btn.dataset.chComps);
   if(ch)openChallengeCompletions(ch);
  });
 });
 root.querySelectorAll('[data-ch-del]').forEach(btn=>{
  btn.addEventListener('click',()=>{
   const ch=chAdminState.challenges.find(c=>c.id===btn.dataset.chDel);
   if(!ch)return;
   confirmAction(chLocked(ch)?'归档挑战课题':'删除挑战课题',chLocked(ch)?'归档后保留已有通关与发奖记录。':'未通关课题将永久删除，已有通关记录时将归档。',ch.title,async()=>{
    await api('/api/admin/console/challenges/'+encodeURIComponent(ch.id),'DELETE');
    await challengesView(state.request,true);
   });
  });
 });
 root.querySelectorAll('[data-ch-zoom]').forEach(btn=>{
  btn.addEventListener('click',()=>{
   ensureAdminChallengeDialogs();
   $('#chZoomImg').src=btn.dataset.chZoom;
   $('#challengeProofZoomDialog').showModal();
  });
 });
 root.querySelectorAll('[data-rev-decide]').forEach(btn=>{
  btn.addEventListener('click',async()=>{
   const box=btn.closest('[data-review-box]');
   const id=btn.dataset.revId,action=btn.dataset.revDecide;
   const sub=chAdminState.submissions.find(s=>s.id===id);
   const tierIds=[...box.querySelectorAll('[data-rev-tier]:checked')].map(input=>input.value);
   if(action==='approve'&&!tierIds.length){status('请至少选择一个核定档位',true);return;}
   const reviewNote=box?.querySelector('[data-rev-note]')?.value?.trim()||'';
   let totalScore=null;
   try{totalScore=chReadReviewScore(box,sub);}catch(err){status(err.message,true);return;}
   const btns=[...(box?.querySelectorAll('button')||[btn])];
   btns.forEach(b=>b.disabled=true);
   try{
    const body=action==='approve'?{action,tierIds,reviewNote,totalScore}:{action,reviewNote,totalScore};
    const result=await api('/api/admin/console/challenges/submissions/'+encodeURIComponent(id)+'/review','POST',body);
    if(action==='approve')chGrantToast(result,sub,tierIds);
    else chReviewToast('已驳回该条截图审核');
    await challengesView(state.request,true);
   }catch(err){
    status(err.message,true);
    btns.forEach(b=>b.disabled=false);
   }
  });
 });
 root.querySelectorAll('[data-rev-edit]').forEach(btn=>{
  btn.addEventListener('click',()=>{
   chAdminState.reReviewId=btn.dataset.revEdit;
   renderAdminChallengesContent();
  });
 });
 root.querySelectorAll('[data-rev-decision]').forEach(input=>{
  input.addEventListener('change',()=>{
   const box=input.closest('[data-review-box]');
   if(!box)return;
   const reject=box.querySelector('[data-rev-decision]:checked')?.value==='reject';
   box.classList.toggle('is-reject',reject);
   box.querySelectorAll('[data-rev-tier]').forEach(tier=>{tier.disabled=reject;});
  });
  input.dispatchEvent(new Event('change'));
 });
 root.querySelectorAll('[data-rev-cancel]').forEach(btn=>{
  btn.addEventListener('click',()=>{
   chAdminState.reReviewId=null;
   renderAdminChallengesContent();
  });
 });
 root.querySelectorAll('[data-rev-save]').forEach(btn=>{
  btn.addEventListener('click',async()=>{
   const box=btn.closest('[data-review-box]');
   const id=btn.dataset.revSave;
   const sub=chAdminState.submissions.find(s=>s.id===id);
   const action=box?.querySelector('[data-rev-decision]:checked')?.value||'';
   const tierIds=[...box.querySelectorAll('[data-rev-tier]:checked')].map(input=>input.value);
   if(action==='approve'&&!tierIds.length){status('请至少选择一个核定档位',true);return;}
   if(!['approve','reject'].includes(action)){status('请选择复核结果',true);return;}
   const reviewNote=box?.querySelector('[data-rev-note]')?.value?.trim()||'';
   let totalScore=null;
   try{totalScore=chReadReviewScore(box,sub);}catch(err){status(err.message,true);return;}
   const btns=[...(box?.querySelectorAll('button')||[btn])];
   btns.forEach(b=>b.disabled=true);
   try{
    const body={reReview:true,action,reviewNote,totalScore,...(action==='approve'?{tierIds}:{})};
    const result=await api('/api/admin/console/challenges/submissions/'+encodeURIComponent(id)+'/review','POST',body);
    chAdminState.reReviewId=null;
    if(action==='approve')chGrantToast(result,sub,tierIds);
    else{
     const extra=(result.warnings||[]).length?' '+result.warnings.join(' '):'';
     chReviewToast((result.completionDeleted?'已驳回并回退本次人工通关记录。':'已驳回该条截图审核。')+(result.rewardsRetained?' 已发放的收藏品与企鹅币不会自动撤回。':'')+extra,Boolean(extra||result.rewardsRetained));
    }
    await challengesView(state.request,true);
   }catch(err){
    status(err.message,true);
    btns.forEach(b=>b.disabled=false);
   }
  });
 });
}

async function challengesView(ticket,forceFresh=false){
 ensureAdminChallengeDialogs();
 const filter=chAdminState.subStatus;
 const chData=await api('/api/admin/console/challenges?status='+encodeURIComponent(filter),'GET',null,{fresh:forceFresh});
 if(ticket!==state.request||state.view!=='challenges'||filter!==chAdminState.subStatus)return;
 chAdminState.vaultItems=chData.vaultItems||[];
 chAdminState.currencyName=chData.currencyName||'企鹅币';
 chAdminState.challenges=chData.challenges||[];
 chAdminState.summary=chData.summary||{totalChallenges:0,activeChallenges:0,totalCompletions:0,pendingReviews:0};
 chAdminState.submissions=chData.submissions||[];
 chAdminState.subCounts=chData.submissionCounts||{all:0,pending:0,approved:0,rejected:0};
 updateNavChallengesBadge(chAdminState.summary.pendingReviews);
 renderAdminChallengesContent();
}
