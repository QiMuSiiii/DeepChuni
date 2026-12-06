function trophyOptions109(trophies,selected){
 const groups=new Map(TROPHY_GROUPS109.map(([group])=>[group,[]]));
 for(const trophy of trophies.values())groups.get(trophyGroup109(trophy))?.push(trophy);
 return '<option value="">沿用源站称号 / 不佩戴</option>'+TROPHY_GROUPS109.map(([group,label])=>{
  const titles=groups.get(group);
  return titles.length?`<optgroup label="${esc(label)}">${titles.map(t=>`<option value="${t.id}"${Number(selected)===Number(t.id)?' selected':''}>${esc(t.name)}</option>`).join('')}</optgroup>`:'';
 }).join('');
}

function setupTrophyPicker109(initial,account){
 const select=$('#equippedTrophy'),preview=$('#trophyPreview108'),status=$('#trophyListStatus109');
 const available=new Map(initial.map(t=>[Number(t.id),t]));
 const isCurrent=()=>current===account&&$('#equippedTrophy')===select&&$('#profileEditor').open;
 const key=name=>String(name||'').normalize('NFKC').toLowerCase();
 const renderOptions=()=>{
  const query=key($('#trophyFind109')?.value).trim();
  const items=query?new Map([...available].filter(([id,trophy])=>id===settingsDraft.trophyId||key(trophy.name).includes(query))):available;
  select.innerHTML=trophyOptions109(items,settingsDraft.trophyId);
 };
 select.onchange=()=>{
  settingsDraft.trophyId=select.value?Number(select.value):null;
  const choice=available.get(settingsDraft.trophyId)||account.player.trophy;
  preview.innerHTML=renderTrophyPlate(choice,isTheoreticalDemo(account));
  updateTrophyMarquee108(preview);
 };
 const search=$('#trophyFind109');
 if(search)search.oninput=renderOptions;
 if(!account.sourceId)return;
 const url='/api/sources/'+encodeURIComponent(account.sourceId)+'/trophies';
 api(url).then(data=>{
  if(!isCurrent())return;
  for(const trophy of data.trophies)available.set(Number(trophy.id),trophy);
  renderOptions();
  status.textContent=available.size+' 个可佩戴称号';
 }).catch(()=>{if(isCurrent())status.textContent='已拥有清单暂时无法读取';});
}
