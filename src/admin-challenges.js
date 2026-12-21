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
 editorSongs:[],
 editorTiers:[],
 searchTimer:null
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

function chFormatTierCondition(t){
 const parts=[];
 if(t.minTotalScore!=null)parts.push('总分 ≥ '+Number(t.minTotalScore).toLocaleString('en-US'));
 if(t.minPerSongScore!=null)parts.push('单曲 ≥ '+Number(t.minPerSongScore).toLocaleString('en-US'));
 if(t.minLamp)parts.push('全曲 '+(CH_ADMIN_LAMPS[t.minLamp]||t.minLamp));
 return parts.length?parts.join(' · '):'连续完成指定曲目';
}

function ensureAdminChallengeDialogs(){
 if(!$('#challengeEditorDialog')){
  const dlg=document.createElement('dialog');
  dlg.id='challengeEditorDialog';
  dlg.innerHTML=`<div class="dialog-heading"><h2 id="chEditorHeading">发布挑战课题</h2><button type="button" data-ch-close="challengeEditorDialog">关闭</button></div>
   <form id="chEditorForm">
    <div class="ch-form-grid">
     <label>课题标题<input id="chTitleInput" required maxlength="64" placeholder="例如：测试站第一期 · 14+ 三连挑战"></label>
     <label>课题状态<select id="chStatusInput"><option value="active">进行中（立即发布）</option><option value="paused">已暂停</option><option value="archived">已归档</option></select></label>
     <label>排序（越小越前）<input id="chSortInput" type="number" min="-999" max="999" step="1" value="0"></label>
    </div>
    <label for="chDescInput">课题说明（可选）</label>
    <textarea id="chDescInput" rows="2" maxlength="600" placeholder="可补充活动规则、奖励兑换方式或截图要求…"></textarea>
    <section class="ch-editor-section">
     <div class="ch-editor-sec-head"><strong>1. 指定课题歌曲与难度（1–6 首 · 连续完成、顺序不限）</strong><small id="chSongsCountNote" class="muted">已选 0 首</small></div>
     <div class="ch-selected-songs" id="chSelectedSongs"></div>
     <div class="ch-search-row">
      <input type="search" id="chSongSearchInput" placeholder="搜索曲名 / 别名 / 拼音 / 曲师 / ID，点击下方难度即可添加" autocomplete="off">
      <button type="button" id="chSongSearchBtn">搜索</button>
     </div>
     <div class="ch-song-results" id="chSongResults"></div>
    </section>
    <section class="ch-editor-section">
     <div class="ch-editor-sec-head"><strong>2. 分档目标与对应奖励（从低到高排列，同时满足多档时颁发最高档）</strong><button type="button" id="chAddTierBtn">＋ 添加一档目标</button></div>
     <div class="ch-tier-editor-list" id="chTierList"></div>
    </section>
    <p id="chEditorError" class="error" role="alert"></p>
    <div class="action-strip">
     <button type="submit" class="primary" id="chEditorSubmit">保存并发布课题</button>
     <button type="button" data-ch-close="challengeEditorDialog">取消</button>
    </div>
   </form>`;
  document.body.append(dlg);
  dlg.querySelectorAll('[data-ch-close]').forEach(b=>b.onclick=()=>dlg.close());
  dlg.querySelector('#chAddTierBtn').onclick=()=>{
   if(chAdminState.editorTiers.length>=6)return;
   chAdminState.editorTiers.push({id:'',name:'目标 '+(chAdminState.editorTiers.length+1),minTotalScore:'',minPerSongScore:'',minLamp:'',reward:''});
   renderChEditorTiers();
  };
  const runSearch=async()=>{
   const q=dlg.querySelector('#chSongSearchInput').value.trim();
   const box=dlg.querySelector('#chSongResults');
   box.innerHTML='<p class="note">正在搜索曲库…</p>';
   try{
    const d=await api('/api/admin/console/challenges/songs?q='+encodeURIComponent(q));
    renderChSongResults(d.songs||[]);
   }catch(err){
    box.innerHTML='<p class="error">'+esc(err.message)+'</p>';
   }
  };
  dlg.querySelector('#chSongSearchBtn').onclick=runSearch;
  dlg.querySelector('#chSongSearchInput').oninput=()=>{
   if(chAdminState.searchTimer)clearTimeout(chAdminState.searchTimer);
   chAdminState.searchTimer=setTimeout(runSearch,220);
  };
  dlg.querySelector('#chEditorForm').onsubmit=async e=>{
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
    description:dlg.querySelector('#chDescInput').value.trim(),
    songs:chAdminState.editorSongs.map(s=>({id:s.id,difficulty:s.difficulty,title:s.title,level:s.level,constant:s.constant})),
    tiers:chAdminState.editorTiers.map(t=>({
     id:t.id||undefined,
     name:String(t.name||'').trim(),
     minTotalScore:t.minTotalScore===''||t.minTotalScore==null?null:Number(t.minTotalScore),
     minPerSongScore:t.minPerSongScore===''||t.minPerSongScore==null?null:Number(t.minPerSongScore),
     minLamp:t.minLamp||'',
     reward:String(t.reward||'').trim()
    }))
   };
   btn.disabled=true;
   try{
    if(chAdminState.editorId){
     await api('/api/admin/console/challenges/'+encodeURIComponent(chAdminState.editorId),'PATCH',payload);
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
  };
 }
 if(!$('#challengeCompletionsDialog')){
  const dlg=document.createElement('dialog');
  dlg.id='challengeCompletionsDialog';
  dlg.innerHTML=`<div class="dialog-heading"><h2 id="chCompTitle">课题达成名单</h2><button type="button" data-ch-close="challengeCompletionsDialog">关闭</button></div><div id="chCompBody"></div>`;
  document.body.append(dlg);
  dlg.querySelector('[data-ch-close]').onclick=()=>dlg.close();
 }
 if(!$('#challengeProofZoomDialog')){
  const dlg=document.createElement('dialog');
  dlg.id='challengeProofZoomDialog';
  dlg.innerHTML=`<div class="dialog-heading"><h2>游玩截图大图</h2><button type="button" data-ch-close="challengeProofZoomDialog">关闭</button></div><div class="ch-zoom-img-wrap"><img id="chZoomImg" alt="玩家游玩证明截图"></div>`;
  document.body.append(dlg);
  dlg.querySelector('[data-ch-close]').onclick=()=>dlg.close();
 }
}

function renderChSelectedSongs(){
 const host=$('#chSelectedSongs'),note=$('#chSongsCountNote');
 if(!host)return;
 note.textContent=`已选 ${chAdminState.editorSongs.length} / 6 首`;
 if(!chAdminState.editorSongs.length){
  host.innerHTML='<span class="note">尚未选择曲目，请在下方搜索并点击难度按钮添加。</span>';
  return;
 }
 host.innerHTML=chAdminState.editorSongs.map((s,idx)=>`<span class="ch-song-chip"><img src="/jacket/${s.id}?v=90" alt="" width="34" height="34"><span class="ch-song-chip-meta"><span class="ch-song-chip-title">${esc(s.title)}</span><span class="ch-diff-tag diff-${s.difficulty}">${esc(CH_ADMIN_DIFFS[s.difficulty]||'DIFF')} ${esc(s.level||'')}${s.constant!=null?' · '+Number(s.constant).toFixed(1):''}</span></span><button type="button" data-ch-rm-song="${idx}" aria-label="移除该曲目">×</button></span>`).join('');
 host.querySelectorAll('[data-ch-rm-song]').forEach(btn=>{
  btn.onclick=()=>{
   chAdminState.editorSongs.splice(Number(btn.dataset.chRmSong),1);
   renderChSelectedSongs();
  };
 });
}

function renderChSongResults(songs){
 const box=$('#chSongResults');
 if(!box)return;
 if(!songs.length){
  box.innerHTML='<p class="note">未找到匹配曲目，请尝试曲名关键词、别名、拼音或曲目 ID。</p>';
  return;
 }
 box.innerHTML=songs.map(s=>`<div class="ch-song-res-item"><div class="ch-song-res-left"><img src="${esc(s.jacket)}" alt="" width="36" height="36" loading="lazy"><div class="ch-song-res-info"><b>${esc(s.title)}</b><small>#${s.id}${s.artist?' · '+esc(s.artist):''}</small></div></div><div class="ch-song-res-diffs">${(s.difficulties||[]).map(d=>`<button type="button" class="ch-pick-diff-btn ch-diff-tag diff-${d.difficulty}" data-ch-add-song="${s.id}" data-ch-add-diff="${d.difficulty}" data-ch-add-title="${esc(s.title)}" data-ch-add-level="${esc(d.level||'')}" data-ch-add-const="${d.constant!=null?d.constant:''}">${esc(d.name)} ${esc(d.level||'')}</button>`).join('')}</div></div>`).join('');
 box.querySelectorAll('[data-ch-add-song]').forEach(btn=>{
  btn.onclick=()=>{
   if(chAdminState.editorSongs.length>=6){$('#chEditorError').textContent='单个课题最多 6 首歌曲';return;}
   $('#chEditorError').textContent='';
   const rawC=btn.dataset.chAddConst;
   chAdminState.editorSongs.push({
    id:Number(btn.dataset.chAddSong),
    difficulty:Number(btn.dataset.chAddDiff),
    title:btn.dataset.chAddTitle,
    level:btn.dataset.chAddLevel,
    constant:rawC!==''?Number(rawC):null
   });
   renderChSelectedSongs();
  };
 });
}

function syncChEditorTiersFromDom(){
 const rows=document.querySelectorAll('#chTierList .ch-tier-editor-row');
 if(!rows.length)return;
 chAdminState.editorTiers=[...rows].map((row,idx)=>({
  id:chAdminState.editorTiers[idx]?.id||'',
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
  <label>总分要求<input data-tf="minTotalScore" type="number" min="0" max="6060000" step="1" value="${esc(t.minTotalScore??'')}" placeholder="如：3000000"></label>
  <label>单曲最低分(选填)<input data-tf="minPerSongScore" type="number" min="0" max="1010000" step="1" value="${esc(t.minPerSongScore??'')}" placeholder="留空不限"></label>
  <label>达成灯<select data-tf="minLamp"><option value=""${!t.minLamp?' selected':''}>不限</option><option value="fullcombo"${t.minLamp==='fullcombo'?' selected':''}>FC</option><option value="alljustice"${t.minLamp==='alljustice'?' selected':''}>AJ</option><option value="alljusticecritical"${t.minLamp==='alljusticecritical'?' selected':''}>AJC</option></select></label>
  <label>对应奖励<input data-tf="reward" required maxlength="80" value="${esc(t.reward)}" placeholder="如：限定称号 / 积分 +20"></label>
  <div class="ch-tier-row-ops">
   <button type="button" data-tier-move="up" data-idx="${i}" ${i===0?'disabled':''} aria-label="上移">↑</button>
   <button type="button" data-tier-move="down" data-idx="${i}" ${i===chAdminState.editorTiers.length-1?'disabled':''} aria-label="下移">↓</button>
   <button type="button" class="danger" data-tier-del="${i}" ${chAdminState.editorTiers.length<=1?'disabled':''} aria-label="删除档位">×</button>
  </div>
 </div>`).join('');
 host.querySelectorAll('[data-tier-move]').forEach(btn=>{
  btn.onclick=()=>{
   syncChEditorTiersFromDom();
   const idx=Number(btn.dataset.idx),dir=btn.dataset.tierMove==='up'?-1:1,swap=idx+dir;
   if(swap<0||swap>=chAdminState.editorTiers.length)return;
   const tmp=chAdminState.editorTiers[idx];
   chAdminState.editorTiers[idx]=chAdminState.editorTiers[swap];
   chAdminState.editorTiers[swap]=tmp;
   renderChEditorTiers();
  };
 });
 host.querySelectorAll('[data-tier-del]').forEach(btn=>{
  btn.onclick=()=>{
   if(chAdminState.editorTiers.length<=1)return;
   syncChEditorTiersFromDom();
   chAdminState.editorTiers.splice(Number(btn.dataset.tierDel),1);
   renderChEditorTiers();
  };
 });
}

async function openChallengeEditor(existing=null){
 ensureAdminChallengeDialogs();
 const dlg=$('#challengeEditorDialog');
 chAdminState.editorId=existing?.id||null;
 chAdminState.editorSongs=existing?existing.songs.map(s=>({...s})):[];
 chAdminState.editorTiers=existing?existing.tiers.map(t=>({...t,minTotalScore:t.minTotalScore??'',minPerSongScore:t.minPerSongScore??''})):[
  {id:'tier_1',name:'基础达标',minTotalScore:3000000,minPerSongScore:'',minLamp:'',reward:''},
  {id:'tier_2',name:'高分进阶',minTotalScore:3020000,minPerSongScore:'',minLamp:'',reward:''}
 ];
 $('#chEditorHeading').textContent=existing?'编辑挑战课题':'发布新挑战课题';
 $('#chEditorSubmit').textContent=existing?'保存修改':'发布课题';
 $('#chTitleInput').value=existing?.title||'';
 $('#chStatusInput').value=existing?.status||'active';
 $('#chSortInput').value=String(existing?.sortOrder??0);
 $('#chDescInput').value=existing?.description||'';
 $('#chSongSearchInput').value='';
 $('#chEditorError').textContent='';
 renderChSelectedSongs();
 renderChEditorTiers();
 dlg.showModal();
 try{
  const d=await api('/api/admin/console/challenges/songs');
  renderChSongResults(d.songs||[]);
 }catch{}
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
  <article class="stat accent-emerald"><span>进行中课题</span><b>${sum.activeChallenges}</b><small class="stat-sub107">总计 ${sum.totalChallenges} 期课题（仅测试站可见）</small></article>
  <article class="stat accent-cyan"><span>累计达成人数</span><b>${sum.totalCompletions}</b><small class="stat-sub107">含 Recent 自动判定与人工通过</small></article>
  <article class="stat accent-rose"><span>待人工审核截图</span><b>${sum.pendingReviews}</b><small class="stat-sub107">玩家上传的游玩截图待确认</small></article>
 </div>`;
 const barHtml=`<div class="ch-admin-bar">
  <div class="admin-subtabs106">
   <button type="button" class="${chAdminState.subTab==='list'?'active':''}" data-ch-subtab="list">课题管理 (${sum.totalChallenges})</button>
   <button type="button" class="${chAdminState.subTab==='reviews'?'active':''}" data-ch-subtab="reviews">游玩截图审核 (${chAdminState.subCounts.pending||0} 待审)</button>
  </div>
  <div class="ch-admin-bar-right">
   <button type="button" class="primary" id="chAdminCreateBtn">＋ 发布课题</button>
   <button type="button" data-refresh>刷新</button>
  </div>
 </div>`;

 let bodyHtml='';
 if(chAdminState.subTab==='list'){
  if(!chAdminState.challenges.length){
   bodyHtml='<div class="panel"><p class="empty">测试站暂未发布任何挑战课题，点击右上角「＋ 发布课题」创建第一期课题。</p></div>';
  }else{
   bodyHtml='<div class="ch-admin-list">'+chAdminState.challenges.map(ch=>{
    const songsHtml=ch.songs.map(s=>`<span class="ch-song-chip"><img src="${esc(s.jacket)}" alt="" width="34" height="34" loading="lazy"><span class="ch-song-chip-meta"><span class="ch-song-chip-title">${esc(s.title)}</span><span class="ch-diff-tag diff-${s.difficulty}">${esc(s.diffName)} ${esc(s.level||'')}${s.constant!=null?' · '+Number(s.constant).toFixed(1):''}</span></span></span>`).join('');
    const tiersHtml=ch.tiers.map(t=>`<div class="ch-tier-box"><div class="ch-tier-head"><b>${esc(t.name)}</b></div><span class="ch-tier-cond">${esc(chFormatTierCondition(t))}</span><span class="ch-tier-reward">奖励：${esc(t.reward)}</span></div>`).join('');
    const nextStatus=ch.status==='active'?'paused':'active';
    const toggleLabel=ch.status==='active'?'暂停':'启用';
    return `<article class="ch-admin-card" data-ch-card="${esc(ch.id)}">
     <div class="ch-admin-card-head">
      <div class="ch-admin-card-title">
       <span class="ch-pill is-${esc(ch.status)}">${esc(CH_ADMIN_STATUS_LABELS[ch.status]||ch.status)}</span>
       <strong>${esc(ch.title)}</strong>
       <span class="ch-pill is-rule">连续 ${ch.songs.length} 首 · 顺序不限</span>
      </div>
      <div class="ch-admin-actions">
       <button type="button" data-ch-edit="${esc(ch.id)}">编辑</button>
       <button type="button" data-ch-toggle="${esc(ch.id)}" data-ch-next="${nextStatus}">${toggleLabel}</button>
       <button type="button" data-ch-comps="${esc(ch.id)}">达成名单 (${ch.stats.completions})</button>
       <button type="button" class="danger" data-ch-del="${esc(ch.id)}">删除</button>
      </div>
     </div>
     ${ch.description?`<p class="ch-admin-desc">${esc(ch.description)}</p>`:''}
     <div class="ch-songs-strip">${songsHtml}</div>
     <div class="ch-tiers-grid">${tiersHtml}</div>
     <div class="ch-admin-meta">
      <span>Recent 自动通过：<b>${ch.stats.autoCompletions}</b></span>
      <span>人工通过：<b>${ch.stats.manualCompletions}</b></span>
      <span>待审截图：<b>${ch.stats.pendingSubmissions}</b></span>
      <span>更新于 ${esc(date(ch.updatedAt))}</span>
     </div>
    </article>`;
   }).join('')+'</div>';
  }
 }else{
  const c=chAdminState.subCounts;
  const filterTabs=`<div class="admin-subtabs106">
   ${[['pending','待审核',c.pending],['approved','已通过',c.approved],['rejected','已驳回',c.rejected],['all','全部',c.all]].map(([k,lbl,n])=>`<button type="button" class="${chAdminState.subStatus===k?'active':''}" data-ch-subfilter="${k}">${lbl} (${n||0})</button>`).join('')}
  </div>`;
  const listHtml=!chAdminState.submissions.length
   ?'<div class="panel"><p class="empty">当前筛选下暂无玩家上传的游玩截图记录。</p></div>'
   :'<div class="ch-admin-list">'+chAdminState.submissions.map(sub=>{
    const imgsHtml=(sub.images||[]).map(img=>`<button type="button" class="ch-proof-thumb-btn" data-ch-zoom="${esc(img.url)}" aria-label="查看游玩截图大图"><img src="${esc(img.thumbUrl)}" alt="游玩截图缩略图" loading="lazy"></button>`).join('');
    const tierOpts=(sub.challengeTiers||[]).map(t=>`<option value="${esc(t.id)}"${t.id===sub.targetTierId?' selected':''}>${esc(t.name)}（${esc(t.reward)}）</option>`).join('');
    const reviewControls=sub.status==='pending'
     ?`<div class="ch-review-bar" data-review-box="${esc(sub.id)}">
       <select data-rev-tier aria-label="核定档位">${tierOpts||`<option value="${esc(sub.targetTierId)}">${esc(sub.targetTierName)}</option>`}</select>
       <input type="text" data-rev-note maxlength="240" placeholder="审核备注（可选；驳回建议写明原因）">
       <button type="button" class="primary" data-rev-decide="approved" data-rev-id="${esc(sub.id)}">通过并发放奖励</button>
       <button type="button" class="danger" data-rev-decide="rejected" data-rev-id="${esc(sub.id)}">驳回</button>
      </div>`
     :`<div class="ch-admin-meta"><span>审核人：<b>${esc(sub.reviewedBy||'管理员')}</b></span><span>时间：${esc(date(sub.reviewedAt))}</span>${sub.reviewNote?`<span>备注：${esc(sub.reviewNote)}</span>`:''}</div>`;
    return `<article class="ch-sub-card">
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
 bindAdminChallengesEvents();
}

function bindAdminChallengesEvents(){
 const root=$('#content');
 const createBtn=$('#chAdminCreateBtn');
 if(createBtn)createBtn.onclick=()=>openChallengeEditor(null);
 root.querySelectorAll('[data-ch-subtab]').forEach(btn=>{
  btn.onclick=()=>{
   chAdminState.subTab=btn.dataset.chSubtab;
   challengesView(state.request,true);
  };
 });
 root.querySelectorAll('[data-ch-subfilter]').forEach(btn=>{
  btn.onclick=()=>{
   chAdminState.subStatus=btn.dataset.chSubfilter;
   challengesView(state.request,true);
  };
 });
 root.querySelectorAll('[data-ch-edit]').forEach(btn=>{
  btn.onclick=()=>{
   const ch=chAdminState.challenges.find(c=>c.id===btn.dataset.chEdit);
   if(ch)openChallengeEditor(ch);
  };
 });
 root.querySelectorAll('[data-ch-toggle]').forEach(btn=>{
  btn.onclick=async()=>{
   btn.disabled=true;
   try{
    await api('/api/admin/console/challenges/'+encodeURIComponent(btn.dataset.chToggle),'PATCH',{status:btn.dataset.chNext});
    status('课题状态已更新');
    await challengesView(state.request,true);
   }catch(err){status(err.message,true);btn.disabled=false;}
  };
 });
 root.querySelectorAll('[data-ch-comps]').forEach(btn=>{
  btn.onclick=()=>{
   const ch=chAdminState.challenges.find(c=>c.id===btn.dataset.chComps);
   if(ch)openChallengeCompletions(ch);
  };
 });
 root.querySelectorAll('[data-ch-del]').forEach(btn=>{
  btn.onclick=()=>{
   const ch=chAdminState.challenges.find(c=>c.id===btn.dataset.chDel);
   if(!ch)return;
   confirmAction('删除挑战课题','将删除该课题、关联达成记录以及玩家上传的审核截图，操作不可恢复。',ch.title,async()=>{
    await api('/api/admin/console/challenges/'+encodeURIComponent(ch.id),'DELETE');
    await challengesView(state.request,true);
   });
  };
 });
 root.querySelectorAll('[data-ch-zoom]').forEach(btn=>{
  btn.onclick=()=>{
   ensureAdminChallengeDialogs();
   $('#chZoomImg').src=btn.dataset.chZoom;
   $('#challengeProofZoomDialog').showModal();
  };
 });
 root.querySelectorAll('[data-rev-decide]').forEach(btn=>{
  btn.onclick=async()=>{
   const box=btn.closest('[data-review-box]');
   const id=btn.dataset.revId,decision=btn.dataset.revDecide;
   const tierId=box?.querySelector('[data-rev-tier]')?.value||'';
   const reviewNote=box?.querySelector('[data-rev-note]')?.value?.trim()||'';
   const btns=[...(box?.querySelectorAll('button')||[btn])];
   btns.forEach(b=>b.disabled=true);
   try{
    await api('/api/admin/console/challenges/submissions/'+encodeURIComponent(id)+'/review','POST',{decision,tierId,reviewNote});
    status(decision==='approved'?'已通过人工审核并发放对应档位奖励':'已驳回该条截图审核');
    await challengesView(state.request,true);
   }catch(err){
    status(err.message,true);
    btns.forEach(b=>b.disabled=false);
   }
  };
 });
}

async function challengesView(ticket,forceFresh=false){
 ensureAdminChallengeDialogs();
 const [chData,subData]=await Promise.all([
  api('/api/admin/console/challenges','GET',null,{fresh:forceFresh}),
  api('/api/admin/console/challenges/submissions?status='+encodeURIComponent(chAdminState.subStatus),'GET',null,{fresh:forceFresh})
 ]);
 if(ticket!==state.request)return;
 chAdminState.challenges=chData.challenges||[];
 chAdminState.summary=chData.summary||{totalChallenges:0,activeChallenges:0,totalCompletions:0,pendingReviews:0};
 chAdminState.submissions=subData.submissions||[];
 chAdminState.subCounts=subData.counts||{all:0,pending:0,approved:0,rejected:0};
 updateNavChallengesBadge(chAdminState.summary.pendingReviews);
 renderAdminChallengesContent();
}
