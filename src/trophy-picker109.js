function trophyOptions109(trophies,selected){
 const groups=new Map(TROPHY_GROUPS109.map(([group])=>[group,[]]));
 for(const trophy of trophies.values())groups.get(trophyGroup109(trophy))?.push(trophy);
 return '<option value="">沿用源站称号 / 不佩戴</option>'+TROPHY_GROUPS109.map(([group,label])=>{
  const titles=groups.get(group);
  return titles.length?`<optgroup label="${esc(label)}">${titles.map(t=>`<option value="${t.id}"${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(t.name):''}${Number(selected)===Number(t.id)?' selected':''}>${esc(t.name)}</option>`).join('')}</optgroup>`:'';
 }).join('');
}

const TROPHY_PICKER_COLORS226=[
 ['all','全部',''],
 ['rainbow','虹','linear-gradient(135deg,#ec4899,#f59e0b,#10b981,#3b82f6)'],
 ['platina','白金','linear-gradient(180deg,#ffffff 0%,#ffffea 48%,#ffe696 55%,#fff3c0 100%)'],
 ['gold','金','linear-gradient(180deg,#fff052 0%,#dc9414 55%,#c97b08 100%)'],
 ['silver','银','#38bdf8'],
 ['copper','铜','#ea580c'],
 ['normal','普通','#cbd5e1'],
 ['ultima','ULTIMA','linear-gradient(135deg,#18141d 0 42%,#ea2b62 42% 68%,#fffef8 68%)'],
 ['image','版本/专框','#7c3aed']
];
const TROPHY_PICKER_COLOR_LABELS226=Object.fromEntries(TROPHY_PICKER_COLORS226.map(([k,l])=>[k,l]));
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
const TROPHY_PICKER_CAT_LABELS226=Object.fromEntries(TROPHY_PICKER_CATS226);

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
 return TROPHY_PICKER_COLOR_LABELS226[raw]?raw:'normal';
}

function classifyTrophyPickerItem226(trophy,guide){
 const norm=s=>String(s||'').normalize('NFKC').toLowerCase().trim();
 const name=String(trophy?.name||'').normalize('NFKC');
 const color=normalizeTrophyPickerColor226(trophy);
 if(color==='image'||(typeof versionTrophyTier108==='function'&&versionTrophyTier108(trophy)))return 'version';
 const gHit=guide&&(guide.byId.get(Number(trophy?.id))||guide.byName.get(norm(name)));
 if(gHit?.c&&TROPHY_PICKER_CAT_LABELS226[gHit.c])return gHit.c;
 const grp=typeof trophyGroup109==='function'?trophyGroup109(trophy):'';
 if(grp==='aj-mas'||grp==='aj-ult'||grp==='aj-exp'||/全正[義义]|ALL[\s_-]*JUSTICE/i.test(name))return 'aj_single';
 if(/CLASS\s*[ⅠⅡⅢⅣⅤⅥI1-6∞]|段位|コース/i.test(name))return 'class';
 if(/RATING|レーティング|虹|レート/i.test(name))return 'rating';
 if(/FULL\s*COMBO|SSS|理论|理論|制覇|制霸|MASTER|ULTIMA|EXPERT/i.test(name))return 'mastery';
 return 'other';
}

function setupTrophyPicker109(initial,account,initialSlot=0){
 const select=$('#equippedTrophy'),preview=$('#trophyPreview108'),status=$('#trophyListStatus109'),slotTabs=$('#trophySlotTabs297');
 const container=select?.closest('.trophy-inventory109');
 const available=new Map(initial.map(t=>[Number(t.id),t]));
 const isCurrent=()=>current===account&&$('#equippedTrophy')===select&&$('#profileEditor').open;
 const norm=s=>String(s||'').normalize('NFKC').toLowerCase();
 const SLOTS=[
  {idx:0,idKey:'trophyId',dispKey:'trophyDisplay',fbKey:'trophy',label:'主称号'},
  {idx:1,idKey:'trophySub1Id',dispKey:'trophySub1Display',fbKey:'trophySub1',label:'副称号 1'},
  {idx:2,idKey:'trophySub2Id',dispKey:'trophySub2Display',fbKey:'trophySub2',label:'副称号 2'}
 ];
 const state={slot:SLOTS[Number(initialSlot)]?Number(initialSlot):0,color:'all',cat:'all',q:'',limit:60,guide:trophyPickerGuideCache226};
 const curSlot=()=>SLOTS[state.slot]||SLOTS[0];
 const resolveSlotChoice=slot=>{
  const id=settingsDraft[slot.idKey];
  if(id===0)return null;
  if(id!=null&&available.has(Number(id)))return available.get(Number(id));
  if(id!=null&&Number(settingsDraft[slot.dispKey]?.id)===Number(id))return settingsDraft[slot.dispKey];
  return account.player?.[slot.fbKey]||null;
 };

 // Build categorized & searchable picker UI inside .trophy-inventory109 while keeping #equippedTrophy synced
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

 const colorBar=ui?.querySelector('#trophyColorBar226');
 const catBar=ui?.querySelector('#trophyCatBar226');
 const listEl=ui?.querySelector('#trophyList226');
 const hitEl=ui?.querySelector('#trophyHitStat226');
 const selHintEl=ui?.querySelector('#trophySelectedHint226');
 const clearBtn=ui?.querySelector('#trophyClearSlot297');
 const resetBtn=ui?.querySelector('#trophyResetDefault226');
 const search=$('#trophyFind109');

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
   const slot=curSlot(),rawId=settingsDraft[slot.idKey],ch=resolved[slot.idx];
   selHintEl.textContent=rawId===0
    ?(`${slot.label}：已清空（不佩戴）`)
    :(rawId!=null&&ch?(`${slot.label}：${ch.name}`):(`${slot.label}：沿用源站${ch?'（'+ch.name+'）':'（无）'}`));
  }
 };

 let availableRev=1,enrichedCache=null,enrichedCacheKey='',lastSelectKey='';
 const enrichedList=()=>{
  const ck=availableRev+'|'+(state.guide?'1':'0');
  if(enrichedCache&&enrichedCacheKey===ck)return enrichedCache;
  const arr=[];
  for(const t of available.values()){
   const color=normalizeTrophyPickerColor226(t);
   const cat=classifyTrophyPickerItem226(t,state.guide);
   const gHit=state.guide&&(state.guide.byId.get(Number(t.id))||state.guide.byName.get(norm(t.name)));
   const hay=norm([t.name,gHit?.cz||'',gHit?.cj||'',...(gHit?.sn||[])].join(' '));
   arr.push({t,color,cat,hay,gHit});
  }
  enrichedCache=arr;
  enrichedCacheKey=ck;
  return arr;
 };

 const syncHiddenSelect300=queryMatches=>{
  const selVal=settingsDraft.trophyId!=null&&settingsDraft.trophyId!==0?String(settingsDraft.trophyId):'';
  const sk=availableRev+'|'+state.q;
  if(lastSelectKey!==sk){
   lastSelectKey=sk;
   const selectMap=new Map(queryMatches.map(x=>[Number(x.t.id),x.t]));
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

 const renderPicker=()=>{
  const slot=curSlot();
  const allItems=enrichedList();
  const terms=norm(state.q).trim().split(/\s+/).filter(Boolean);
  const queryMatches=terms.length?allItems.filter(x=>terms.every(term=>x.hay.includes(term))):allItems;

  // Sync hidden <select> with Slot 0 without rebuilding 1,000+ <option> nodes on every click
  syncHiddenSelect300(queryMatches);

  // 1. Color pills (with counts)
  const colorCounts=new Map([['all',queryMatches.length]]);
  for(const x of queryMatches)colorCounts.set(x.color,(colorCounts.get(x.color)||0)+1);
  if(state.color!=='all'&&!(colorCounts.get(state.color)>0))state.color='all';
  if(colorBar){
   colorBar.innerHTML=TROPHY_PICKER_COLORS226
    .filter(([k])=>k==='all'||(colorCounts.get(k)||0)>0)
    .map(([k,label,dot])=>`<button type="button" class="tp226-chip${state.color===k?' is-active':''}" data-tp-color="${k}">${dot?`<i class="tp226-dot" style="background:${dot}"></i>`:''}<span>${esc(label)}</span><b>${colorCounts.get(k)||0}</b></button>`)
    .join('');
  }

  const byColor=state.color==='all'?queryMatches:queryMatches.filter(x=>x.color===state.color);

  // 2. Category pills (filtered dynamically by selected color)
  const catCounts=new Map([['all',byColor.length]]);
  for(const x of byColor)catCounts.set(x.cat,(catCounts.get(x.cat)||0)+1);
  if(state.cat!=='all'&&!(catCounts.get(state.cat)>0))state.cat='all';
  if(catBar){
   catBar.innerHTML=TROPHY_PICKER_CATS226
    .filter(([k])=>k==='all'||(catCounts.get(k)||0)>0)
    .map(([k,label])=>`<button type="button" class="tp226-chip${state.cat===k?' is-active':''}" data-tp-cat="${k}"><span>${esc(label)}</span><b>${catCounts.get(k)||0}</b></button>`)
    .join('');
  }

  const filtered=(state.cat==='all'?byColor:byColor.filter(x=>x.cat===state.cat)).slice();
  const rawSlotId=settingsDraft[slot.idKey];
  const selId=rawSlotId!=null&&rawSlotId!==0?Number(rawSlotId):null;
  if(selId!=null){
   const hitIdx=filtered.findIndex(x=>Number(x.t.id)===selId);
   if(hitIdx>0){const [picked]=filtered.splice(hitIdx,1);filtered.unshift(picked);}
  }

  if(hitEl)hitEl.textContent=`[${slot.label}] 命中 ${filtered.length.toLocaleString()} / ${allItems.length.toLocaleString()} 个称号`;
  if(clearBtn)clearBtn.classList.toggle('is-active',rawSlotId===0);
  if(resetBtn)resetBtn.classList.toggle('is-active',rawSlotId==null);

  if(listEl){
   if(!filtered.length){
    listEl.innerHTML='<div class="tp226-empty">没有符合当前颜色/分类/关键词的已拥有称号</div>';
   }else{
    const slice=filtered.slice(0,state.limit);
    const itemsHtml=slice.map(x=>{
     const active=selId!=null&&Number(x.t.id)===selId;
     const cLabel=TROPHY_PICKER_CAT_LABELS226[x.cat]||'其他';
     return `<button type="button" role="option" aria-selected="${active?'true':'false'}" class="tp226-row${active?' is-selected':''}" data-tp-pick="${esc(String(x.t.id))}">
      <span class="tp226-swatch tone-${esc(x.color)}" title="${esc(TROPHY_PICKER_COLOR_LABELS226[x.color]||'')}"></span>
      <span class="tp226-name"${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(x.t.name):''}>${esc(x.t.name)}</span>
      <span class="tp226-cat">${esc(cLabel)}</span>
      ${active?'<span class="tp226-check">✓</span>':''}
     </button>`;
    }).join('');
    const moreHtml=filtered.length>state.limit
     ?`<button type="button" class="tp226-more" id="trophyShowMore226">展开更多（剩余 ${(filtered.length-slice.length).toLocaleString()} 个）</button>`
     :'';
    listEl.innerHTML=itemsHtml+moreHtml;
   }
  }
  updatePreview();
 };

 const pickTrophy=tid=>{
  const slot=curSlot();
  if(tid===0){
   settingsDraft[slot.idKey]=0;
   delete settingsDraft[slot.dispKey];
  }else if(tid==null||!Number.isFinite(Number(tid))){
   settingsDraft[slot.idKey]=null;
   delete settingsDraft[slot.dispKey];
  }else{
   const n=Number(tid);
   settingsDraft[slot.idKey]=n;
   const obj=available.get(n);
   if(obj)settingsDraft[slot.dispKey]=obj;
  }
  if(slot.idx===0)select.value=settingsDraft.trophyId!=null&&settingsDraft.trophyId!==0?String(settingsDraft.trophyId):'';
  renderPicker();
 };

 select.onchange=()=>{
  settingsDraft.trophyId=select.value?Number(select.value):null;
  if(settingsDraft.trophyId!=null&&available.has(settingsDraft.trophyId))settingsDraft.trophyDisplay=available.get(settingsDraft.trophyId);
  else delete settingsDraft.trophyDisplay;
  renderPicker();
 };
 if(colorBar)colorBar.onclick=e=>{
  const btn=e.target?.closest?.('[data-tp-color]');
  if(!btn)return;
  state.color=btn.dataset.tpColor||'all';
  state.limit=60;
  renderPicker();
 };
 if(catBar)catBar.onclick=e=>{
  const btn=e.target?.closest?.('[data-tp-cat]');
  if(!btn)return;
  state.cat=btn.dataset.tpCat||'all';
  state.limit=60;
  renderPicker();
 };
 if(listEl)listEl.onclick=e=>{
  if(e.target?.closest?.('#trophyShowMore226')){state.limit+=80;renderPicker();return;}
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

 // Load trophy guide categories in background so owned trophies match Trophy Guide categories 1:1
 ensureTrophyPickerGuide226().then(guide=>{
  if(!guide||!isCurrent())return;
  state.guide=guide;
  renderPicker();
 });

 const ctrl={
  setSlot(idx){
   if(!SLOTS[Number(idx)])return;
   state.slot=Number(idx);
   state.limit=60;
   renderPicker();
  }
 };

 if(!account.sourceId)return ctrl;
 const cacheSig300=[account.sourceId,account.time,account.scoreRevision||0,account.prefSig||''].join(':');
 if(account._ownedTrophiesSig300===cacheSig300&&Array.isArray(account._ownedTrophiesCache300)){
  let added=false;
  for(const trophy of account._ownedTrophiesCache300){
   const k=Number(trophy.id);
   if(!available.has(k)){available.set(k,trophy);added=true;}
  }
  if(added){availableRev++;renderPicker();}
  if(status)status.textContent=available.size.toLocaleString()+' 个可佩戴称号（已按颜色与分类整理）';
  return ctrl;
 }
 const url='/api/sources/'+encodeURIComponent(account.sourceId)+'/trophies';
 api(url).then(data=>{
  const list=Array.isArray(data?.trophies)?data.trophies:[];
  account._ownedTrophiesSig300=cacheSig300;
  account._ownedTrophiesCache300=list;
  if(!isCurrent())return;
  for(const trophy of list)available.set(Number(trophy.id),trophy);
  availableRev++;
  renderPicker();
  if(status)status.textContent=available.size.toLocaleString()+' 个可佩戴称号（已按颜色与分类整理）';
 }).catch(()=>{if(isCurrent()&&status)status.textContent='已拥有清单暂时无法读取';});
 return ctrl;
}
