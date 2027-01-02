// Every entered score with the server it belongs to: to look at, correct and delete.
async function openManualScores(shownServer='',count=50){
 const {dialog,body}=source79Dialog('手动成绩','manualScoresDialog'),owner=siteUser.id;let open=true;
 dialog.classList.add('play-import-dialog');dialog.addEventListener('close',()=>{open=false;},{once:true});
 const names=new Map((queryCatalog?.songs||[]).concat(baseCatalog?.songs||[]).map(s=>[s.id,s]));
 if(manualScores.some(r=>!names.has(r.id))){
  body.innerHTML='<p class="note" role="status">正在读取…</p>';
  try{for(const s of (await fetchQueryCatalog('jp_all',defaultConstantVersion('jp'))).songs)if(!names.has(s.id))names.set(s.id,s);}catch{}
  if(!open||siteUser?.id!==owner)return;
 }
 const label=(server,tabs)=>SERVER_NAMES[server]?SERVER_NAMES[server]+(tabs.includes(server)?'':'（没有绑定，暂不计入）'):'文件';
 const draw=()=>{
  const {tabs}=personalChoice(),{servers,home}=manualServers(),at=r=>r.server||home,all=[...manualScores].sort((a,b)=>(b.updated_at||b.updatedAt||0)-(a.updated_at||a.updatedAt||0));
  const groups=[...new Set(all.map(at))];if(!groups.includes(shownServer))shownServer='';
  const list=shownServer?all.filter(r=>at(r)===shownServer):all,loose=all.filter(r=>!r.server).length;
  body.innerHTML=`<p class="note">提前补录的成绩，和同步来的成绩取较高的。同步追上后会自动改用同步的。不计入排行榜和课题。</p>
  ${loose&&servers.some(s=>s!==home)?`<label class="play-import-field">以前录入的 ${loose.toLocaleString()} 条没有选过服务器，现在算作<select data-home>${(servers.includes(home)||!SERVER_NAMES[home]?servers:[home,...servers]).map(s=>`<option value="${s}"${s===home?' selected':''}>${SERVER_NAMES[s]}</option>`).join('')}</select></label>`:''}
  ${groups.length>1?`<div class="score-scope-switch164 plan-views" role="group" aria-label="服务器">${['',...groups].map(s=>`<button type="button" class="score-scope-btn164${s===shownServer?' is-active':''}" data-group="${esc(s)}" aria-pressed="${s===shownServer}">${s?serverDot(s)+esc(SERVER_NAMES[s]||'文件'):'全部'}</button>`).join('')}</div>`:''}
  ${list.length?`<ul class="play-import-list manual-score-list">${list.slice(0,count).map((r,i)=>{
   const song=names.get(r.id),lamp={fullcombo:'FC',alljustice:'AJ',alljusticecritical:'AJC'}[r.full_combo],chain=r.full_chain?'FULL CHAIN':'';
   return `<li data-i="${i}"><div><strong>${esc(song?.title||'曲目 #'+r.id)}</strong><small>${[DIFF[r.level_index]+' '+(song?.difficulties?.find(d=>d.difficulty===r.level_index)?.level||''),r.score.toLocaleString(),lamp,chain,label(at(r),tabs)].filter(Boolean).map(t=>esc(t.trim())).join(' · ')}</small></div><button type="button" class="btn small" data-edit>编辑</button><button type="button" class="btn small" data-delete>删除</button></li>`;}).join('')}</ul>`:'<p class="note">没有手动成绩。</p>'}
  ${list.length>count?`<button type="button" class="btn" data-more>再显示 ${Math.min(50,list.length-count)} 条</button>`:''}`;
  body.querySelectorAll('[data-group]').forEach(b=>b.onclick=()=>{shownServer=b.dataset.group;count=50;draw();});
  if(body.querySelector('[data-more]'))body.querySelector('[data-more]').onclick=()=>{count+=50;draw();};
  const pick=body.querySelector('[data-home]');
  if(pick)pick.onchange=async()=>{pick.disabled=true;try{if(await saveServerView({...serverState(),manual:pick.value}))toast('已改为'+SERVER_NAMES[pick.value]);}catch(error){toast(error.message);}if(open)draw();};
  body.querySelectorAll('li[data-i]').forEach(li=>{
   const r=list[Number(li.dataset.i)],song=names.get(r.id),chart=song?.difficulties?.find(d=>d.difficulty===r.level_index);
   li.querySelector('[data-edit]').onclick=()=>{
    if(!current||current.empty)return toast('绑定数据源后才能编辑');
    openScoreEditor({...r,title:song?.title||'曲目 #'+r.id,level:chart?.level||'',constant:chart?.level_value},GAME_SERVERS.includes(at(r))?at(r):'',r);
    $('#scoreEditorDialog').addEventListener('close',()=>{if(open)draw();},{once:true});
   };
   li.querySelector('[data-delete]').onclick=async e=>{
    const button=e.currentTarget;if(!button.dataset.sure){button.dataset.sure='1';button.textContent='确认删除';return;}
    button.disabled=true;
    try{await removeManualScore(r);setRows();render();if($('#siteAccountDialog')?.open)renderAccountCenter();toast('已删除手动成绩');if(open)draw();}
    catch(error){button.disabled=false;toast(error.message);}
   };
  });
 };
 draw();
}
