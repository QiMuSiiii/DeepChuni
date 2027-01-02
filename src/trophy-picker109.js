function trophyOptions109(trophies,selected){
 const groups=new Map(TROPHY_GROUPS109.map(([group])=>[group,[]]));
 for(const trophy of trophies.values())groups.get(trophyGroup109(trophy))?.push(trophy);
 return '<option value="">沿用源站称号 / 不佩戴</option>'+TROPHY_GROUPS109.map(([group,label])=>{
  const titles=groups.get(group);
  return titles.length?`<optgroup label="${esc(label)}">${titles.map(t=>`<option value="${t.id}"${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(t.name):''}${Number(selected)===Number(t.id)?' selected':''}>${esc(t.name)}</option>`).join('')}</optgroup>`:'';
 }).join('');
}

const pickerColors226={all:'全部',site:'站内称号',rainbow:'虹',platina:'白金',gold:'金',silver:'银',copper:'铜',normal:'普通',ultima:'ULTIMA',image:'版本/专框'};
const TROPHY_PICKER_CATS226=[
 ['all','全部分类'],
 ['version','版本制霸'],
 ['aj_single','单曲全正义 (AJ)'],
 ['song_play','曲目游玩与彩蛋'],
 ['mastery','制霸与理论'],
 ['class','段位认定'],
 ['rating','Rating'],
 ['map_unlock','地图与课题'],
 ['chara','角色培养'],
 ['match_team','联机与对战'],
 ['progress','账号进度'],
 ['collab','联动活动'],
 ['discontinued','绝版与赛事'],
 ['other','其他称号']
];
const pickerCats226=Object.fromEntries(TROPHY_PICKER_CATS226);

let trophyPickerGuideCache226=null;
let trophyPickerGuideTask226=null;
function ensureTrophyPickerGuide226(){
 if(trophyPickerGuideCache226)return Promise.resolve(trophyPickerGuideCache226);
 if(!trophyPickerGuideTask226){
  const rev=(typeof CLIENT_ASSET_REVS141==='object'&&CLIENT_ASSET_REVS141?.trophyGuide)?CLIENT_ASSET_REVS141.trophyGuide:'v226';
  trophyPickerGuideTask226=api('/asset/trophy-guide158?v='+encodeURIComponent(rev)).then(data=>{
   const byId=new Map(),byName=new Map();
   const norm=s=>String(s||'').normalize('NFKC').toLowerCase().trim();
   for(const it of (Array.isArray(data?.items)?data.items:[])){
    if(it.id!=null&&Number.isFinite(Number(it.id)))byId.set(Number(it.id),it);
    if(it.n)byName.set(norm(it.n),it);
   }
   trophyPickerGuideCache226={byId,byName};
   return trophyPickerGuideCache226;
  }).catch(()=>null).finally(()=>{trophyPickerGuideTask226=null;});
 }
 return trophyPickerGuideTask226;
}

function normalizeTrophyPickerColor226(trophy){
 if(!trophy)return 'normal';
 if((typeof versionTrophyTier108==='function'&&versionTrophyTier108(trophy))||trophy.art||trophy.color==='image')return 'image';
 const raw=typeof resolveTrophyColor108==='function'?resolveTrophyColor108(trophy):String(trophy.color||'normal').toLowerCase();
 if(raw==='platinum')return 'platina';
 if(raw==='bronze')return 'copper';
 return pickerColors226[raw]?raw:'normal';
}

function classifyTrophyPickerItem226(trophy,guide){
 const norm=s=>String(s||'').normalize('NFKC').toLowerCase().trim();
 const name=String(trophy?.name||'').normalize('NFKC');
 const color=normalizeTrophyPickerColor226(trophy);
 if(color==='image'||(typeof versionTrophyTier108==='function'&&versionTrophyTier108(trophy)))return 'version';
 const gHit=guide&&(guide.byId.get(Number(trophy?.id))||guide.byName.get(norm(name)));
 if(gHit?.c&&pickerCats226[gHit.c])return gHit.c;
 const grp=typeof trophyGroup109==='function'?trophyGroup109(trophy):'';
 if(grp==='aj-mas'||grp==='aj-ult'||grp==='aj-exp'||/全正[義义]|ALL[\s_-]*JUSTICE/i.test(name))return 'aj_single';
 if(/CLASS\s*[ⅠⅡⅢⅣⅤⅥI1-6∞]|段位|コース/i.test(name))return 'class';
 if(/RATING|レーティング|虹|レート/i.test(name))return 'rating';
 if(/FULL\s*COMBO|SSS|理论|理論|制覇|制霸|MASTER|ULTIMA|EXPERT/i.test(name))return 'mastery';
 return 'other';
}

function classifySiteTrophyCat(item){
 if(item?.category&&pickerCats226[item.category]&&item.category!=='all')return item.category;
 const text=String(item?.name||'')+' '+String(item?.description||'');
 if(item?.sourceTag==='challenge_exclusive'||/【课题|课题限定|课题专属/.test(text))return 'map_unlock';
 if(/【隐藏彩蛋|彩蛋/.test(text))return 'song_play';
 if(item?.sourceTag==='general'){
  if(/段位|CLASS\s*[ⅠⅡⅢⅣⅤⅥI1-6∞]/i.test(text))return 'class';
  if(/Rating|虹|レート/i.test(text))return 'rating';
  if(/AJ|FC|理论|理論|全连|全連|OP|制霸|制覇|谱面|譜面/i.test(text))return 'mastery';
  return 'song_play';
 }
 return 'other';
}

function setupTrophyPicker109(initial,account,initialSlot=0){
 const select=$('#equippedTrophy'),preview=$('#trophyPreview108'),status=$('#trophyListStatus109'),slotTabs=$('#trophySlotTabs297');
 const container=select?.closest('.trophy-inventory109');
 const available=new Map(initial.map(t=>[Number(t.id),t]));
 const siteOwned=new Map();
 const isCurrent=()=>current===account&&$('#equippedTrophy')===select&&$('#profileEditor').open;
 const norm=s=>String(s||'').normalize('NFKC').toLowerCase();
 const SLOTS=[
  {idx:0,idKey:'trophyId',dispKey:'trophyDisplay',fbKey:'trophy',label:'主称号'},
  {idx:1,idKey:'trophySub1Id',dispKey:'trophySub1Display',fbKey:'trophySub1',label:'副称号 1'},
  {idx:2,idKey:'trophySub2Id',dispKey:'trophySub2Display',fbKey:'trophySub2',label:'副称号 2'}
 ];
 if(!Array.isArray(settingsDraft.siteTrophySlots))settingsDraft.siteTrophySlots=[null,null,null];
 if(!Array.isArray(settingsDraft.siteTrophyDisplays))settingsDraft.siteTrophyDisplays=[null,null,null];
 const state={slot:SLOTS[Number(initialSlot)]?Number(initialSlot):0,color:'all',cat:'all',q:'',limit:60,guide:trophyPickerGuideCache226};
 const curSlot=()=>SLOTS[state.slot]||SLOTS[0];
 const resolveSlotChoice=slot=>{
  const siteDisp=settingsDraft.siteTrophyDisplays?.[slot.idx];
  const siteId=settingsDraft.siteTrophySlots?.[slot.idx];
  if(siteId&&siteDisp&&siteDisp.name)return {kind:'site_trophy',item:siteDisp,id:siteDisp.id,name:siteDisp.name};
  const id=settingsDraft[slot.idKey];
  if(id===0)return null;
  if(id!=null&&available.has(Number(id)))return available.get(Number(id));
  if(id!=null&&Number(settingsDraft[slot.dispKey]?.id)===Number(id))return settingsDraft[slot.dispKey];
  return account.player?.[slot.fbKey]||null;
 };

 let ui=container?.querySelector('.trophy-picker-box226');
 if(container&&!ui){
  select.classList.add('trophy-select-hidden226');
  ui=document.createElement('div');
  ui.className='trophy-picker-box226';
  ui.innerHTML=`
   <div class="tp226-search-bar">
    <span class="tp226-search-slot"></span>
    <button type="button" class="btn small tp226-reset-btn" id="trophyClearSlot297" title="清空当前称号槽（不佩戴）">清空此槽</button>
    <button type="button" class="btn small tp226-reset-btn" id="trophyResetDefault226" title="恢复沿用源站称号">沿用源站</button>
   </div>
   <div class="tp226-pills" id="trophyColorBar226" role="group" aria-label="按称号颜色筛选"></div>
   <div class="tp226-pills is-cats" id="trophyCatBar226" role="group" aria-label="按称号分类筛选"></div>
   <div class="tp226-meta-row">
    <span id="trophyHitStat226"></span>
    <span id="trophySelectedHint226"></span>
   </div>
   <div class="tp226-list" id="trophyList226" role="listbox" aria-label="可佩戴称号列表"></div>
  `;
  const searchEl=$('#trophyFind109');
  if(searchEl){
   searchEl.placeholder='搜索已拥有称号（名称 / 曲名 / 条件）';
   ui.querySelector('.tp226-search-slot').append(searchEl);
  }
  select.insertAdjacentElement('beforebegin',ui);
 }

 const colorBar=$('#trophyColorBar226'),catBar=$('#trophyCatBar226');
 const listEl=$('#trophyList226'),hitEl=$('#trophyHitStat226'),selHintEl=$('#trophySelectedHint226');
 const clearBtn=$('#trophyClearSlot297'),resetBtn=$('#trophyResetDefault226'),search=$('#trophyFind109');

 const updatePreview=()=>{
  const resolved=SLOTS.map(resolveSlotChoice);
  const nonEmpty=resolved.filter(item=>item&&item.name);
  if(typeof renderTrophyStack297==='function'){
   preview.innerHTML=renderTrophyStack297(nonEmpty,isTheoreticalDemo(account),{forPreview:true});
  }else{
   preview.innerHTML=renderTrophyPlate(resolved[0],isTheoreticalDemo(account));
  }
  updateTrophyMarquee108(preview);
  if(slotTabs){
   slotTabs.querySelectorAll('[data-trophy-slot-tab]').forEach(btn=>{
    const idx=Number(btn.dataset.trophySlotTab)||0;
    const isAct=idx===state.slot;
    btn.classList.toggle('is-active',isAct);
    btn.setAttribute('aria-selected',String(isAct));
    const sm=btn.querySelector('small');
    if(sm)sm.textContent=resolved[idx]?.name||'未佩戴';
   });
  }
  if(selHintEl){
   const slot=curSlot(),rawId=settingsDraft[slot.idKey],siteId=settingsDraft.siteTrophySlots?.[slot.idx],ch=resolved[slot.idx];
   selHintEl.textContent=siteId&&ch
    ?(`${slot.label}：站内 · ${ch.name}`)
    :rawId===0
    ?(`${slot.label}：已清空（不佩戴）`)
    :(rawId!=null&&ch?(`${slot.label}：${ch.name}`):(`${slot.label}：沿用源站${ch?'（'+ch.name+'）':'（无）'}`));
  }
 };
 window.__dcRefreshTrophyPreview=()=>{if(isCurrent())updatePreview();};

 let availableRev=1,enrichedCache=null,enrichedCacheKey='',lastSelectKey='';
 const enrichedList=()=>{
  const ck=availableRev+'|'+(state.guide?'1':'0')+'|'+siteOwned.size;
  if(enrichedCache&&enrichedCacheKey===ck)return enrichedCache;
  const arr=[];
  // Site trophies come first by default when owned (still subject to search/color/category filters)
  for(const item of siteOwned.values()){
   const cat=classifySiteTrophyCat(item);
   const catLabel=pickerCats226[cat]||'其他称号';
   const hay=norm([item.name,item.description||'',catLabel,'站内称号'].join(' '));
   arr.push({kind:'site',item,color:'site',cat,hay});
  }
  for(const t of available.values()){
   const color=normalizeTrophyPickerColor226(t);
   const cat=classifyTrophyPickerItem226(t,state.guide);
   const gHit=state.guide&&(state.guide.byId.get(Number(t.id))||state.guide.byName.get(norm(t.name)));
   const hay=norm([t.name,gHit?.cz||'',gHit?.cj||'',...(gHit?.sn||[])].join(' '));
   arr.push({kind:'game',t,color,cat,hay,gHit});
  }
  enrichedCache=arr;
  enrichedCacheKey=ck;
  return arr;
 };

 const syncHiddenSelect300=queryMatches=>{
  const gameMatches=queryMatches.filter(x=>x.kind==='game');
  const selVal=settingsDraft.trophyId!=null&&settingsDraft.trophyId!==0?String(settingsDraft.trophyId):'';
  const sk=availableRev+'|'+state.q;
  if(lastSelectKey!==sk){
   lastSelectKey=sk;
   const selectMap=new Map(gameMatches.map(x=>[Number(x.t.id),x.t]));
   if(selVal&&available.has(Number(selVal)))selectMap.set(Number(selVal),available.get(Number(selVal)));
   select.innerHTML=trophyOptions109(selectMap,settingsDraft.trophyId);
   return;
  }
  if(selVal&&!Array.from(select.options).some(o=>o.value===selVal)&&available.has(Number(selVal))){
   const opt=document.createElement('option');
   opt.value=selVal;
   opt.textContent=available.get(Number(selVal)).name;
   select.append(opt);
  }
  if(select.value!==selVal)select.value=selVal;
 };

 const filterBar=(bar,items,key,labels)=>{
  const counts=new Map([['all',items.length]]);
  for(const item of items)counts.set(item[key],(counts.get(item[key])||0)+1);
  if(!counts.has(state[key]))state[key]='all';
  bar.innerHTML=Object.entries(labels).filter(([k])=>counts.has(k)).map(([k,label])=>{
   const dot=key==='color'&&k!=='all'?`<i class="tp226-dot tone-${k}"></i>`:'';
   return `<button type="button" class="tp226-chip${state[key]===k?' is-active':''}" data-tp-${key}="${k}">${dot}<span>${label}</span><b>${counts.get(k)}</b></button>`;
  }).join('');
  return state[key]==='all'?items:items.filter(x=>x[key]===state[key]);
 };

 const otherSlotUsingSite=itemId=>{
  for(let i=0;i<SLOTS.length;i++){
   if(i!==state.slot&&settingsDraft.siteTrophySlots?.[i]===itemId)return SLOTS[i];
  }
  return null;
 };
 const otherSlotUsingGame=tid=>{
  for(const s of SLOTS){
   if(s.idx===state.slot)continue;
   if(settingsDraft.siteTrophySlots?.[s.idx])continue;
   const resolved=resolveSlotChoice(s);
   if(resolved&&resolved.kind!=='site_trophy'&&Number(resolved.id)===Number(tid))return s;
  }
  return null;
 };

 const renderPicker=()=>{
  const slot=curSlot(),rawSlotId=settingsDraft[slot.idKey],curSiteId=settingsDraft.siteTrophySlots?.[slot.idx]||null;
  clearBtn.classList.toggle('is-active',!curSiteId&&rawSlotId===0);
  resetBtn.classList.toggle('is-active',!curSiteId&&rawSlotId==null);
  updatePreview();
  const allItems=enrichedList();
  const terms=norm(state.q).trim().split(/\s+/).filter(Boolean);
  const queryMatches=terms.length?allItems.filter(x=>terms.every(term=>x.hay.includes(term))):allItems;
  syncHiddenSelect300(queryMatches);
  const byColor=filterBar(colorBar,queryMatches,'color',pickerColors226);
  const filtered=filterBar(catBar,byColor,'cat',pickerCats226).slice();
  const selGameId=!curSiteId&&rawSlotId!=null&&rawSlotId!==0?Number(rawSlotId):null;
  if(curSiteId){
   const hitIdx=filtered.findIndex(x=>x.kind==='site'&&x.item.id===curSiteId);
   if(hitIdx>0){const [picked]=filtered.splice(hitIdx,1);filtered.unshift(picked);}
  }else if(selGameId!=null){
   const hitIdx=filtered.findIndex(x=>x.kind==='game'&&Number(x.t.id)===selGameId);
   if(hitIdx>0){const [picked]=filtered.splice(hitIdx,1);filtered.unshift(picked);}
  }

  if(hitEl)hitEl.textContent=`[${slot.label}] 命中 ${filtered.length.toLocaleString()} / ${allItems.length.toLocaleString()} 个称号`;
  if(listEl){
   if(!filtered.length){
    listEl.innerHTML='<div class="tp226-empty">没有符合当前颜色/分类/关键词的已拥有称号</div>';
   }else{
    const slice=filtered.slice(0,state.limit);
    const itemsHtml=slice.map(x=>{
     const cLabel=pickerCats226[x.cat]||'其他';
     if(x.kind==='site'){
      const it=x.item;
      const active=curSiteId===it.id;
      const usedBy=active?null:otherSlotUsingSite(it.id);
      const visHtml=typeof window.renderSiteTrophyHtml==='function'
       ?window.renderSiteTrophyHtml(it,{compact:false})
       :`<span class="dc-site-trophy is-plate tone-${esc(it.plateTone||'rainbow')}"><span>${esc(it.name)}</span></span>`;
      const stateHtml=active
       ?'<span class="tp226-check">✓</span>'
       :(usedBy?`<span class="tp226-used-slot">已用于${esc(usedBy.label)}</span>`:'');
      return `<button type="button" role="option" aria-selected="${active?'true':'false'}"${usedBy?' aria-disabled="true"':''} class="tp226-row is-site-trophy${active?' is-selected':''}${usedBy?' is-occupied':''}" data-tp-site-pick="${esc(it.id)}">
       <span class="tp226-site-stage">${visHtml}</span>
       <span class="tp226-site-meta">
        <span class="tp226-site-left"><span class="tp226-site-tag">站内称号</span><span class="tp226-name" title="${esc(it.name)}">${esc(it.name)}</span></span>
        <span class="tp226-site-right"><span class="tp226-cat">${esc(cLabel)}</span>${stateHtml}</span>
       </span>
      </button>`;
     }
     const active=selGameId!=null&&Number(x.t.id)===selGameId;
     const usedBy=active?null:otherSlotUsingGame(x.t.id);
     const stateHtml=active?'<span class="tp226-check">✓</span>':(usedBy?`<span class="tp226-used-slot">已用于${esc(usedBy.label)}</span>`:'');
     return `<button type="button" role="option" aria-selected="${active?'true':'false'}"${usedBy?' aria-disabled="true"':''} class="tp226-row${active?' is-selected':''}${usedBy?' is-occupied':''}" data-tp-pick="${esc(String(x.t.id))}">
      <span class="tp226-swatch tone-${esc(x.color)}" title="${esc(pickerColors226[x.color]||'')}"></span>
      <span class="tp226-name"${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(x.t.name):''}>${esc(x.t.name)}</span>
      <span class="tp226-cat">${esc(cLabel)}</span>
      ${stateHtml}
     </button>`;
    }).join('');
    const moreHtml=filtered.length>state.limit
     ?`<button type="button" class="tp226-more" id="trophyShowMore226">展开更多（剩余 ${(filtered.length-slice.length).toLocaleString()} 个）</button>`
     :'';
    listEl.innerHTML=itemsHtml+moreHtml;
   }
  }
 };

 const pickSiteTrophy=itemId=>{
  const slot=curSlot(),item=siteOwned.get(itemId);
  if(!item)return;
  const dup=otherSlotUsingSite(item.id);
  if(dup){
   typeof toast==='function'&&toast(`该称号已佩戴在${dup.label}，请先从原槽位换下`);
   return;
  }
  settingsDraft.siteTrophySlots[slot.idx]=item.id;
  settingsDraft.siteTrophyDisplays[slot.idx]=item;
  delete settingsDraft[slot.dispKey];
  if(slot.idx===0)select.value='';
  renderPicker();
 };

 const pickTrophy=tid=>{
  const slot=curSlot();
  if(tid===0){
   settingsDraft[slot.idKey]=0;
   delete settingsDraft[slot.dispKey];
   settingsDraft.siteTrophySlots[slot.idx]=null;
   settingsDraft.siteTrophyDisplays[slot.idx]=null;
  }else if(tid==null||!Number.isFinite(Number(tid))){
   settingsDraft[slot.idKey]=null;
   delete settingsDraft[slot.dispKey];
   settingsDraft.siteTrophySlots[slot.idx]=null;
   settingsDraft.siteTrophyDisplays[slot.idx]=null;
  }else{
   const n=Number(tid);
   const dup=otherSlotUsingGame(n);
   if(dup){
    typeof toast==='function'&&toast(`该称号已佩戴在${dup.label}，请先从原槽位换下`);
    return;
   }
   settingsDraft[slot.idKey]=n;
   const obj=available.get(n);
   if(obj)settingsDraft[slot.dispKey]=obj;
   settingsDraft.siteTrophySlots[slot.idx]=null;
   settingsDraft.siteTrophyDisplays[slot.idx]=null;
  }
  if(slot.idx===0)select.value=settingsDraft.trophyId!=null&&settingsDraft.trophyId!==0?String(settingsDraft.trophyId):'';
  renderPicker();
 };

 select.onchange=()=>{
  settingsDraft.trophyId=select.value?Number(select.value):null;
  if(settingsDraft.trophyId!=null&&available.has(settingsDraft.trophyId))settingsDraft.trophyDisplay=available.get(settingsDraft.trophyId);
  else delete settingsDraft.trophyDisplay;
  settingsDraft.siteTrophySlots[0]=null;
  settingsDraft.siteTrophyDisplays[0]=null;
  renderPicker();
 };
 for(const [bar,key,attr] of [[colorBar,'color','tpColor'],[catBar,'cat','tpCat']]){
  bar.onclick=e=>{
   const k=e.target.closest('button')?.dataset[attr];
   if(k){state[key]=k;state.limit=60;renderPicker();}
  };
 }
 if(listEl)listEl.onclick=e=>{
  if(e.target?.closest?.('#trophyShowMore226')){state.limit+=80;renderPicker();return;}
  const siteRow=e.target?.closest?.('[data-tp-site-pick]');
  if(siteRow){pickSiteTrophy(siteRow.dataset.tpSitePick);return;}
  const row=e.target?.closest?.('[data-tp-pick]');
  if(!row)return;
  pickTrophy(Number(row.dataset.tpPick));
 };
 if(clearBtn)clearBtn.onclick=()=>pickTrophy(0);
 if(resetBtn)resetBtn.onclick=()=>pickTrophy(null);
 if(search){
  let timer=null;
  search.oninput=()=>{
   clearTimeout(timer);
   timer=setTimeout(()=>{state.q=search.value;state.limit=60;renderPicker();},90);
  };
  search.onkeydown=e=>{
   if(e.key==='Enter'){
    e.preventDefault();
    if(e.isComposing||e.keyCode===229)return;
    state.q=search.value;state.limit=60;renderPicker();
   }
  };
 }

 renderPicker();

 ensureTrophyPickerGuide226().then(guide=>{
  if(!guide||!isCurrent())return;
  state.guide=guide;
  renderPicker();
 });

 // Logged-in users: load owned site trophies into the unified picker when activity economy is enabled
 if(typeof activityEconomyOn==='function'&&activityEconomyOn()&&typeof siteUser!=='undefined'&&siteUser&&!isDemo(account)){
  window.ensureCollectiblesFxCss198?.();
  Promise.all([
   api('/api/collectibles/me').catch(()=>null),
   typeof window.renderSiteTrophyHtml==='function'?Promise.resolve():window.ensureActivityHubChunk198?.().catch(()=>{})
  ]).then(([vault])=>{
   if(!isCurrent()||!vault)return;
   const owned=(vault.items||[]).filter(it=>it&&it.type==='site_trophy'&&it.status!=='archived');
   let changed=false;
   for(const it of owned){
    if(!siteOwned.has(it.id)){siteOwned.set(it.id,it);changed=true;}
   }
   for(let i=0;i<3;i++){
    const sid=settingsDraft.siteTrophySlots?.[i];
    if(sid&&siteOwned.has(sid))settingsDraft.siteTrophyDisplays[i]=siteOwned.get(sid);
   }
   if(changed){availableRev++;renderPicker();}
   else updatePreview();
  });
 }

 const ctrl={
  setSlot(idx){
   if(!SLOTS[Number(idx)])return;
   state.slot=Number(idx);
   state.limit=60;
   renderPicker();
  }
 };

 const loggedInAccount=typeof siteUser!=='undefined'&&siteUser&&!isDemo(account);
 if(!account.sourceId&&!loggedInAccount)return ctrl;
 const cacheSig300=[loggedInAccount?siteUser.id:account.sourceId,account.sourceId||'',account.time||0,account.scoreRevision||0,account.prefSig||''].join(':');
 if(account._ownedTrophiesSig300===cacheSig300&&Array.isArray(account._ownedTrophiesCache300)){
  let added=false;
  for(const trophy of account._ownedTrophiesCache300){
   const k=Number(trophy.id);
   if(!available.has(k)){available.set(k,trophy);added=true;}
  }
  if(added){availableRev++;renderPicker();}
  if(status)status.textContent=(available.size+siteOwned.size).toLocaleString()+' 个可佩戴称号（全账号打通，切换/删源均保留）';
  return ctrl;
 }
 const url=loggedInAccount?'/api/account/trophies':('/api/sources/'+encodeURIComponent(account.sourceId)+'/trophies');
 api(url).then(data=>{
  const list=Array.isArray(data?.trophies)?data.trophies:[];
  account._ownedTrophiesSig300=cacheSig300;
  account._ownedTrophiesCache300=list;
  if(!isCurrent())return;
  for(const trophy of list)available.set(Number(trophy.id),trophy);
  availableRev++;
  renderPicker();
  if(status)status.textContent=(available.size+siteOwned.size).toLocaleString()+' 个可佩戴称号（全账号打通，切换/删源均保留）';
 }).catch(()=>{if(isCurrent()&&status)status.textContent='已拥有清单暂时无法读取';});
 return ctrl;
}
