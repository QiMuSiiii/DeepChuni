// DeepChuni v151 · Custom Tier List Builder (自建梯度表) & Smart Chuni Bingo 5×5 (智能出勤宾果)
(function(){
'use strict';

const A=()=>window.DeepChuniArcade151;
const TIER_STORE_KEY151='chuni-tierlist-draft151';
const BINGO_STORE_KEY151='chuni-bingo-board151';

// ============================================================================
// PART A: PLAYER CUSTOM TIER LIST BUILDER (自建表格 Tier List)
// ============================================================================
const TIER_PRESETS151={
 classic:{
  title:'我的 CHUNITHM 梯度表',
  tiers:[
   {id:'t1',name:'S',color:'#ef4444',items:[]},
   {id:'t2',name:'A',color:'#f97316',items:[]},
   {id:'t3',name:'B',color:'#eab308',items:[]},
   {id:'t4',name:'C',color:'#22c55e',items:[]},
   {id:'t5',name:'D',color:'#3b82f6',items:[]}
  ]
 },
 feel:{
  title:'体感难度梯度表 (T0–T4)',
  tiers:[
   {id:'t1',name:'T0 逆天',color:'#dc2626',items:[]},
   {id:'t2',name:'T1 偏难',color:'#ea580c',items:[]},
   {id:'t3',name:'T2 标准',color:'#ca8a04',items:[]},
   {id:'t4',name:'T3 偏水',color:'#16a34a',items:[]},
   {id:'t5',name:'T4 良心',color:'#0284c7',items:[]}
  ]
 },
 love:{
  title:'本命神曲榜',
  tiers:[
   {id:'t1',name:'神中神',color:'#db2777',items:[]},
   {id:'t2',name:'必打',color:'#9333ea',items:[]},
   {id:'t3',name:'超好听',color:'#0ea5e9',items:[]},
   {id:'t4',name:'不错',color:'#10b981',items:[]}
  ]
 }
};

let tierState151=null;
let tierSelectedKey151=null; // Tap-to-assign selection for mobile & desktop

function loadTierState151(){
 if(tierState151)return tierState151;
 try{
  const saved=JSON.parse(localStorage.getItem(TIER_STORE_KEY151)||'null');
  if(saved&&Array.isArray(saved.tiers)&&saved.tiers.length){
   tierState151={title:saved.title||'我的 CHUNITHM 梯度表',tiers:saved.tiers,dock:Array.isArray(saved.dock)?saved.dock:[],showConst:saved.showConst!==false,showScore:Boolean(saved.showScore),showTitle:saved.showTitle!==false};
   return tierState151;
  }
 }catch{}
 tierState151={
  title:TIER_PRESETS151.classic.title,
  tiers:TIER_PRESETS151.classic.tiers.map(t=>({...t,items:[]})),
  dock:[],
  showConst:true,
  showScore:false,
  showTitle:true
 };
 return tierState151;
}

function saveTierState151(){
 try{localStorage.setItem(TIER_STORE_KEY151,JSON.stringify(tierState151));}catch{}
}

function makeTierItem151(song,diff=3){
 const dObj=song.diffs?.[diff]||song.mas||{};
 return {
  key:`${song.id}:${diff}`,
  songId:song.id,
  diff,
  title:song.title,
  jacket:song.jacket||song.id,
  level:dObj.level||song.masLevel||'',
  constant:dObj.constant??song.masConst??null
 };
}

function tierAllKeys151(st){
 const set=new Set();
 for(const t of st.tiers)for(const it of t.items)set.add(it.key);
 for(const it of st.dock)set.add(it.key);
 return set;
}

function moveTierItem151(st,itemKey,targetTierId){
 let found=null;
 for(const t of st.tiers){
  const idx=t.items.findIndex(x=>x.key===itemKey);
  if(idx>=0){found=t.items.splice(idx,1)[0];break;}
 }
 if(!found){
  const idx=st.dock.findIndex(x=>x.key===itemKey);
  if(idx>=0)found=st.dock.splice(idx,1)[0];
 }
 if(!found)return;
 if(targetTierId==='dock'){st.dock.push(found);}
 else if(targetTierId==='__remove__'){/* removed */}
 else{
  const dest=st.tiers.find(t=>t.id===targetTierId);
  if(dest)dest.items.push(found);
  else st.dock.push(found);
 }
 saveTierState151();
}

function loadImgClean151(src){
 return new Promise(resolve=>{
  const img=new Image();
  img.crossOrigin='anonymous';
  img.onload=()=>resolve(img);
  img.onerror=()=>resolve(null);
  img.src=src;
 });
}

async function exportTierListPng151(){
 const core=A(),st=loadTierState151();
 const W=1600,pad=34,labelW=172,tileS=116,gap=10,cols=Math.floor((W-pad*2-labelW-24+gap)/(tileS+gap));
 const rowHeights=st.tiers.map(t=>Math.max(134,Math.ceil(Math.max(1,t.items.length)/cols)*(tileS+gap)+20));
 const headH=118,footH=56,H=headH+rowHeights.reduce((a,b)=>a+b+10,0)+footH+pad;
 const cv=document.createElement('canvas');cv.width=W;cv.height=Math.min(12000,H);
 const ctx=cv.getContext('2d');
 const themeId=document.body?.dataset?.artTheme||'xvx';
 const tSpec=typeof shareExportThemeSpec108==='function'?shareExportThemeSpec108(themeId):null;
 const bg=ctx.createLinearGradient(0,0,W,cv.height);
 (tSpec?.bgStops||['#0f172a','#1e1b4b']).forEach((c,i,arr)=>bg.addColorStop(i/Math.max(1,arr.length-1),c));
 ctx.fillStyle=bg;ctx.fillRect(0,0,W,cv.height);

 // Load all jackets
 const allItems=st.tiers.flatMap(t=>t.items);
 const imgMap=new Map();
 await Promise.all([...new Set(allItems.map(x=>x.jacket||x.songId))].map(async id=>{
  const im=await loadImgClean151(`/jacket/${Number(id)}?v=90`);
  if(im)imgMap.set(id,im);
 }));
 const rowLookup=new Map((Array.isArray(rows)?rows:[]).map(r=>[`${r.id}:${r.level_index}`,r]));

 // Header
 ctx.fillStyle=tSpec?.ink||'#f8fafc';
 ctx.font='900 36px "Segoe UI","PingFang SC",sans-serif';
 ctx.fillText(st.title||'我的 CHUNITHM 梯度表',pad,62);
 ctx.fillStyle=tSpec?.inkSub||'#94a3b8';
 ctx.font='700 16px "Segoe UI","PingFang SC",sans-serif';
 ctx.fillText(`DeepChuni Tier List  ·  共 ${allItems.length} 张谱面  ·  ${new Date().toLocaleDateString('zh-CN')}`,pad,94);

 // Tier Rows
 let y=headH;
 st.tiers.forEach((tier,ti)=>{
  const rh=rowHeights[ti];
  // Row container
  ctx.fillStyle=tSpec?.isDark?'rgba(15,23,42,0.82)':'rgba(255,255,255,0.86)';
  ctx.fillRect(pad,y,W-pad*2,rh);
  ctx.strokeStyle=tSpec?.sectionBorder||'rgba(148,163,184,0.35)';
  ctx.lineWidth=1.5;ctx.strokeRect(pad,y,W-pad*2,rh);
  // Colored tier header block
  ctx.fillStyle=tier.color||'#6366f1';
  ctx.fillRect(pad,y,labelW,rh);
  ctx.fillStyle='#ffffff';
  ctx.font='900 28px "Segoe UI","PingFang SC",sans-serif';
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(String(tier.name||'').slice(0,10),pad+labelW/2,y+rh/2,labelW-18);
  ctx.textAlign='left';ctx.textBaseline='alphabetic';

  // Items
  tier.items.forEach((it,idx)=>{
   const col=idx%cols,row=Math.floor(idx/cols);
   const ix=pad+labelW+14+col*(tileS+gap),iy=y+10+row*(tileS+gap);
   const im=imgMap.get(it.jacket||it.songId);
   if(im)ctx.drawImage(im,ix,iy,tileS,tileS);
   else{ctx.fillStyle='#1e293b';ctx.fillRect(ix,iy,tileS,tileS);}
   // Difficulty top strip
   const dCol=(typeof COLORS!=='undefined'&&COLORS[it.diff])||'#a855f7';
   ctx.fillStyle=dCol;ctx.fillRect(ix,iy,tileS,5);
   // Constant badge top-right
   if(st.showConst&&it.constant!=null){
    ctx.fillStyle='rgba(15,23,42,0.86)';ctx.fillRect(ix+tileS-40,iy+7,36,18);
    ctx.fillStyle='#fde047';ctx.font='800 12px ui-monospace,Consolas,monospace';
    ctx.fillText(Number(it.constant).toFixed(1),ix+tileS-36,iy+20);
   }
   // Personal score / title bottom overlay
   const live=rowLookup.get(it.key);
   const hasScore=st.showScore&&live?.played&&Number.isInteger(live.score);
   if(st.showTitle||hasScore){
    const barH=hasScore?34:22;
    ctx.fillStyle='rgba(8,12,24,0.84)';ctx.fillRect(ix,iy+tileS-barH,tileS,barH);
    if(st.showTitle){
     ctx.fillStyle='#f8fafc';ctx.font='700 11px "Segoe UI","PingFang SC",sans-serif';
     ctx.fillText(String(it.title||'').slice(0,11),ix+4,iy+tileS-(hasScore?20:7),tileS-8);
    }
    if(hasScore){
     ctx.fillStyle=live.score>=1009000?'#f472b6':live.score>=1007500?'#facc15':'#38bdf8';
     ctx.font='800 11px ui-monospace,Consolas,monospace';
     const lmp=live.full_combo==='alljusticecritical'?' AJC':live.full_combo==='alljustice'?' AJ':live.full_combo==='fullcombo'?' FC':'';
     ctx.fillText(live.score.toLocaleString()+lmp,ix+4,iy+tileS-6,tileS-8);
    }
   }
  });
  y+=rh+10;
 });

 ctx.fillStyle=tSpec?.inkSub||'#94a3b8';
 ctx.font='700 14px "Segoe UI","PingFang SC",sans-serif';
 ctx.fillText('Generated by DeepChuni (deepchuni.xyz)',pad,y+28);
 core.downloadCanvasPng(cv,`DeepChuni_TierList_${new Date().toISOString().slice(0,10)}.png`);
}

function renderTierListTab151(host){
 const core=A(),esc=core.esc,st=loadTierState151();
 const rowLookup=new Map((Array.isArray(rows)?rows:[]).map(r=>[`${r.id}:${r.level_index}`,r]));

 const tileHtml=(it,inDock)=>{
  const live=rowLookup.get(it.key);
  const scoreTxt=st.showScore&&live?.played&&Number.isInteger(live.score)?live.score.toLocaleString():'';
  const dCol=(typeof COLORS!=='undefined'&&COLORS[it.diff])||'#a855f7';
  const sel=tierSelectedKey151===it.key;
  return `<div class="tl151-tile${sel?' is-selected':''}" draggable="true" data-tl-item="${esc(it.key)}" style="--dc:${dCol}" title="${esc(it.title)} (${core.DIFF_SHORT[it.diff]||'MAS'} ${it.constant!=null?it.constant.toFixed(1):''})">
   <img src="/jacket/${Number(it.jacket||it.songId)}?v=90" width="66" height="66" loading="lazy" decoding="async" alt="">
   ${st.showConst&&it.constant!=null?`<span class="tl151-const">${Number(it.constant).toFixed(1)}</span>`:''}
   ${st.showTitle?`<span class="tl151-name">${esc(it.title)}</span>`:''}
   ${scoreTxt?`<span class="tl151-score">${esc(scoreTxt)}</span>`:''}
   <button type="button" class="tl151-del" data-tl-rm="${esc(it.key)}" aria-label="移除 ${esc(it.title)}">×</button>
  </div>`;
 };

 host.innerHTML=`
  <div class="tl151-shell">
   <div class="tl151-topbar">
    <input type="text" id="tlTitleInput151" class="tl151-title-inp" value="${esc(st.title)}" maxlength="40" aria-label="梯度表标题">
    <div class="tl151-top-btns">
     <select id="tlPresetSel151" aria-label="切换梯度模板">
      <option value="">切换模板…</option>
      <option value="classic">S / A / B / C / D 经典</option>
      <option value="feel">T0–T4 体感难度</option>
      <option value="love">本命神曲榜</option>
     </select>
     <button type="button" class="btn small" id="tlAddRow151">＋ 新增行</button>
     <button type="button" class="btn small" id="tlExportJson151">导出 JSON</button>
     <button type="button" class="btn small" id="tlImportJson151">导入 JSON</button>
     <button type="button" class="btn gold small" id="tlExportPng151">导出高清 PNG</button>
    </div>
   </div>

   <div class="tl151-options-bar">
    <label><input type="checkbox" id="tlShowConst151"${st.showConst?' checked':''}>显示定数</label>
    <label><input type="checkbox" id="tlShowScore151"${st.showScore?' checked':''}>叠加个人成绩</label>
    <label><input type="checkbox" id="tlShowTitle151"${st.showTitle?' checked':''}>显示曲名</label>
    <span class="tl151-tip">${tierSelectedKey151?'已选中 1 张谱面：点击任意梯度行即可放入！':'支持桌面拖拽排序，也支持点选曲绘 → 点选梯度行（手机友好）'}</span>
   </div>

   <div class="tl151-board" id="tlBoard151">
    ${st.tiers.map((t,idx)=>`
     <div class="tl151-row${tierSelectedKey151?' is-drop-ready':''}" data-tl-tier="${esc(t.id)}">
      <div class="tl151-row-head" style="background:${esc(t.color)}">
       <input type="text" class="tl151-row-name" data-tl-rename="${esc(t.id)}" value="${esc(t.name)}" maxlength="12" aria-label="梯度名称">
       <div class="tl151-row-tools">
        <input type="color" class="tl151-color" data-tl-color="${esc(t.id)}" value="${esc(t.color)}" title="修改行颜色">
        <button type="button" data-tl-up="${idx}" title="上移"${idx===0?' disabled':''}>↑</button>
        <button type="button" data-tl-dn="${idx}" title="下移"${idx===st.tiers.length-1?' disabled':''}>↓</button>
        <button type="button" data-tl-delrow="${esc(t.id)}" title="删除此行"${st.tiers.length<=1?' disabled':''}>×</button>
       </div>
      </div>
      <div class="tl151-dropzone" data-tl-drop="${esc(t.id)}">
       ${t.items.map(it=>tileHtml(it,false)).join('')||'<span class="tl151-empty-slot">拖拽或点选谱面放到这里</span>'}
      </div>
     </div>`).join('')}
   </div>

   <section class="tl151-dock-panel">
    <div class="tl151-dock-head">
     <strong>候补曲池（${st.dock.length} 张）</strong>
     <div class="tl151-batch-btns">
      <button type="button" class="btn small" id="tlImportB50_151">导入我的 B50</button>
      <select id="tlImportLvSel151" aria-label="按等级批量导入">
       <option value="">按等级批量导入…</option>
       <option value="15+">LV 15+ (MAS/ULT)</option>
       <option value="15">LV 15 (MAS/ULT)</option>
       <option value="14+">LV 14+ (MAS/ULT)</option>
       <option value="14">LV 14 (MAS/ULT)</option>
       <option value="13+">LV 13+ (MAS/ULT)</option>
      </select>
      <button type="button" class="btn small" id="tlClearDock151">清空候补池</button>
     </div>
    </div>
    <div class="tl151-add-row">
     <div class="cl151-ac-wrap">
      <input type="search" id="tlSearchInput151" placeholder="搜索曲名 / 别名 / 拼音 添加到候补池…" autocomplete="off">
      <div class="ac151-list" id="tlSearchList151" hidden role="listbox"></div>
     </div>
     <select id="tlAddDiffSel151" aria-label="添加谱面难度">
      <option value="3">MAS</option><option value="4">ULT</option><option value="2">EXP</option>
     </select>
    </div>
    <div class="tl151-dropzone is-dock" data-tl-drop="dock">
     ${st.dock.map(it=>tileHtml(it,true)).join('')||'<span class="tl151-empty-slot">从上方搜索曲目，或一键导入 B50 / 按等级批量导入</span>'}
    </div>
   </section>
  </div>`;

 // Bind header controls
 host.querySelector('#tlTitleInput151').oninput=e=>{st.title=e.target.value;saveTierState151();};
 host.querySelector('#tlShowConst151').onchange=e=>{st.showConst=e.target.checked;saveTierState151();renderTierListTab151(host);};
 host.querySelector('#tlShowScore151').onchange=e=>{st.showScore=e.target.checked;saveTierState151();renderTierListTab151(host);};
 host.querySelector('#tlShowTitle151').onchange=e=>{st.showTitle=e.target.checked;saveTierState151();renderTierListTab151(host);};

 host.querySelector('#tlPresetSel151').onchange=e=>{
  const p=TIER_PRESETS151[e.target.value];if(!p)return;
  const keepItems=st.tiers.flatMap(t=>t.items);
  st.title=p.title;
  st.tiers=p.tiers.map(t=>({...t,items:[]}));
  st.dock=[...keepItems,...st.dock];
  saveTierState151();renderTierListTab151(host);
 };
 host.querySelector('#tlAddRow151').onclick=()=>{
  st.tiers.push({id:'t'+Date.now(),name:'新梯度',color:'#6366f1',items:[]});
  saveTierState151();renderTierListTab151(host);
 };
 host.querySelectorAll('[data-tl-rename]').forEach(inp=>{
  inp.oninput=()=>{const row=st.tiers.find(t=>t.id===inp.dataset.tlRename);if(row){row.name=inp.value;saveTierState151();}};
 });
 host.querySelectorAll('[data-tl-color]').forEach(inp=>{
  inp.oninput=()=>{const row=st.tiers.find(t=>t.id===inp.dataset.tlColor);if(row){row.color=inp.value;inp.closest('.tl151-row-head').style.background=inp.value;saveTierState151();}};
 });
 host.querySelectorAll('[data-tl-up]').forEach(b=>b.onclick=()=>{
  const i=Number(b.dataset.tlUp);if(i>0){[st.tiers[i-1],st.tiers[i]]=[st.tiers[i],st.tiers[i-1]];saveTierState151();renderTierListTab151(host);}
 });
 host.querySelectorAll('[data-tl-dn]').forEach(b=>b.onclick=()=>{
  const i=Number(b.dataset.tlDn);if(i<st.tiers.length-1){[st.tiers[i+1],st.tiers[i]]=[st.tiers[i],st.tiers[i+1]];saveTierState151();renderTierListTab151(host);}
 });
 host.querySelectorAll('[data-tl-delrow]').forEach(b=>b.onclick=()=>{
  if(st.tiers.length<=1)return;
  const idx=st.tiers.findIndex(t=>t.id===b.dataset.tlDelrow);
  if(idx>=0){st.dock.push(...st.tiers[idx].items);st.tiers.splice(idx,1);saveTierState151();renderTierListTab151(host);}
 });

 // Search & batch import
 core.createSongAutocomplete(host.querySelector('#tlSearchInput151'),host.querySelector('#tlSearchList151'),{
  onPick:song=>{
   const prefDiff=Number(host.querySelector('#tlAddDiffSel151')?.value||3);
   const diff=song.diffs?.[prefDiff]?prefDiff:(song.diffs?.[3]?3:2);
   const item=makeTierItem151(song,diff);
   if(!tierAllKeys151(st).has(item.key)){st.dock.unshift(item);saveTierState151();renderTierListTab151(host);}
   else if(typeof toast==='function')toast('该谱面已在梯度表或候补池中');
  }
 });

 host.querySelector('#tlImportB50_151').onclick=()=>{
  const b50=[...(b50Selection?.bests||[]),...(b50Selection?.new_bests||[])];
  if(!b50.length){if(typeof toast==='function')toast('当前档案暂无 B50 成绩');return;}
  const existing=tierAllKeys151(st);let added=0;
  for(const r of b50){
   const k=`${r.id}:${r.level_index}`;
   if(existing.has(k))continue;
   existing.add(k);
   st.dock.push({key:k,songId:r.id,diff:r.level_index,title:r.title,jacket:r.jacket||r.id,level:r.level,constant:r.constant});
   added++;
  }
  saveTierState151();renderTierListTab151(host);
  if(typeof toast==='function')toast(`已导入 ${added} 张 B50 谱面至候补池`);
 };

 host.querySelector('#tlImportLvSel151').onchange=e=>{
  const lv=e.target.value;if(!lv)return;
  const existing=tierAllKeys151(st);let added=0;
  for(const r of (Array.isArray(rows)?rows:[])){
   if(r.level!==lv||(r.level_index!==3&&r.level_index!==4)||r.deleted)continue;
   const k=`${r.id}:${r.level_index}`;
   if(existing.has(k))continue;
   existing.add(k);
   st.dock.push({key:k,songId:r.id,diff:r.level_index,title:r.title,jacket:r.jacket||r.id,level:r.level,constant:r.constant});
   added++;
   if(added>=60)break;
  }
  saveTierState151();renderTierListTab151(host);
  if(typeof toast==='function')toast(`已导入 ${added} 张 LV ${lv} 谱面至候补池`);
 };

 host.querySelector('#tlClearDock151').onclick=()=>{st.dock=[];tierSelectedKey151=null;saveTierState151();renderTierListTab151(host);};
 host.querySelector('#tlExportPng151').onclick=()=>exportTierListPng151();
 host.querySelector('#tlExportJson151').onclick=()=>core.copyText(JSON.stringify(st),'已复制梯度表 JSON 模板，可随时导入复原');
 host.querySelector('#tlImportJson151').onclick=()=>{
  const raw=prompt('粘贴之前导出的梯度表 JSON：');
  if(!raw)return;
  try{
   const parsed=JSON.parse(raw);
   if(!Array.isArray(parsed.tiers)||!parsed.tiers.length)throw Error('invalid');
   tierState151={title:parsed.title||'导入的梯度表',tiers:parsed.tiers,dock:Array.isArray(parsed.dock)?parsed.dock:[],showConst:parsed.showConst!==false,showScore:Boolean(parsed.showScore),showTitle:parsed.showTitle!==false};
   saveTierState151();renderTierListTab151(host);
   if(typeof toast==='function')toast('梯度表模板已导入');
  }catch{if(typeof toast==='function')toast('JSON 格式无效');}
 };

 // Drag-and-drop + universal tap-to-assign bindings
 host.querySelectorAll('[data-tl-rm]').forEach(b=>b.onclick=e=>{
  e.stopPropagation();
  const k=b.dataset.tlRm;
  if(tierSelectedKey151===k)tierSelectedKey151=null;
  moveTierItem151(st,k,'__remove__');
  renderTierListTab151(host);
 });
 host.querySelectorAll('[data-tl-item]').forEach(el=>{
  el.addEventListener('dragstart',e=>{
   e.dataTransfer.setData('text/plain',el.dataset.tlItem);
   el.classList.add('is-dragging');
  });
  el.addEventListener('dragend',()=>el.classList.remove('is-dragging'));
  el.onclick=e=>{
   if(e.target.closest('.tl151-del'))return;
   e.stopPropagation();
   tierSelectedKey151=tierSelectedKey151===el.dataset.tlItem?null:el.dataset.tlItem;
   renderTierListTab151(host);
  };
 });
 host.querySelectorAll('[data-tl-drop]').forEach(zone=>{
  zone.addEventListener('dragover',e=>{e.preventDefault();zone.classList.add('is-over');});
  zone.addEventListener('dragleave',()=>zone.classList.remove('is-over'));
  zone.addEventListener('drop',e=>{
   e.preventDefault();zone.classList.remove('is-over');
   const k=e.dataTransfer.getData('text/plain');
   if(k){moveTierItem151(st,k,zone.dataset.tlDrop);tierSelectedKey151=null;renderTierListTab151(host);}
  });
  zone.onclick=()=>{
   if(tierSelectedKey151){
    moveTierItem151(st,tierSelectedKey151,zone.dataset.tlDrop);
    tierSelectedKey151=null;
    renderTierListTab151(host);
   }
  };
 });
}

// ============================================================================
// PART B: SMART CHUNI BINGO (Configurable 3×3 / 4×4 / 5×5 + Smart Reroll)
// ============================================================================
function normalizeBingoSize151(raw){
 const n=Number(raw);
 return n===3||n===4||n===5?n:5;
}
function getBingoLines151(size=5){
 const n=normalizeBingoSize151(size),lines=[];
 for(let r=0;r<n;r++)lines.push(Array.from({length:n},(_,c)=>r*n+c));
 for(let c=0;c<n;c++)lines.push(Array.from({length:n},(_,r)=>r*n+c));
 lines.push(Array.from({length:n},(_,i)=>i*n+i));
 lines.push(Array.from({length:n},(_,i)=>i*n+(n-1-i)));
 return lines;
}
function bingoCenterIdx151(size=5){
 const n=normalizeBingoSize151(size);
 return n%2===1?Math.floor((n*n)/2):-1;
}
function shuffleArr151(arr){
 const a=arr.slice();
 for(let i=a.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [a[i],a[j]]=[a[j],a[i]];
 }
 return a;
}

let bingoState151=null;
let bingoEditingIdx151=null;

function evaluateBingoCell151(cell,rowMap){
 if(cell.manualDone)return {cleared:true,auto:false,label:'已打卡'};
 if(!cell.songId||cell.diff==null)return {cleared:false,auto:false,label:''};
 const r=rowMap.get(`${cell.songId}:${cell.diff}`);
 if(!r||!r.played||!Number.isInteger(r.score))return {cleared:false,auto:false,label:''};
 const t=cell.targetType||'score';
 if(t==='ajc')return {cleared:r.score===1010000||r.full_combo==='alljusticecritical',auto:true,label:'AJC'};
 if(t==='aj')return {cleared:['alljustice','alljusticecritical'].includes(r.full_combo),auto:true,label:'AJ'};
 if(t==='fc')return {cleared:['fullcombo','alljustice','alljusticecritical'].includes(r.full_combo),auto:true,label:'FC'};
 const minScore=Number(cell.targetScore||1007500);
 return {cleared:r.score>=minScore,auto:true,label:r.score>=1009000?'SSS+':r.score>=1007500?'SSS':'CLEARED'};
}

function generateSmartBingo151(preset='smart',size=5,opts={}){
 const n=normalizeBingoSize151(size);
 const total=n*n;
 const centerIdx=bingoCenterIdx151(n);
 const excludeKeys=opts.excludeKeys instanceof Set?opts.excludeKeys:new Set();
 const all=(Array.isArray(rows)?rows:[]).filter(r=>!r.deleted&&!r.opLocked&&r.level_index>=2&&r.level_index<=4&&Number.isFinite(r.constant));
 const used=new Set();
 const cells=[];
 const makeCell=(r,targetType,targetScore,tag)=>{
  const tgtTxt=targetType==='ajc'?'AJC 理论值':targetType==='aj'?'达成 AJ':targetType==='fc'?'达成 FC':`达到 ${Number(targetScore).toLocaleString()}`;
  return {
   songId:r.id,diff:r.level_index,title:r.title,jacket:r.jacket||r.id,level:r.level,constant:r.constant,
   targetType,targetScore:Number(targetScore)||1007500,tag,text:tgtTxt,manualDone:false
  };
 };
 const pushCell=(r,targetType,targetScore,tag)=>{
  if(!r||cells.length>=total)return false;
  const k=`${r.id}:${r.level_index}`;
  if(used.has(k))return false;
  used.add(k);
  cells.push(makeCell(r,targetType,targetScore,tag));
  return true;
 };
 // Prefer charts NOT in the immediately previous batch, with graceful fallback if pool is small
 const pickFrom=(pool,quota,builder)=>{
  if(!pool.length||quota<=0||cells.length>=total)return;
  const fresh=shuffleArr151(pool.filter(r=>!excludeKeys.has(`${r.id}:${r.level_index}`)));
  const fallback=shuffleArr151(pool.filter(r=>excludeKeys.has(`${r.id}:${r.level_index}`)));
  let added=0;
  for(const r of [...fresh,...fallback]){
   if(added>=quota||cells.length>=total)break;
   const spec=builder(r);
   if(spec&&pushCell(r,spec.type,spec.score,spec.tag))added++;
  }
 };

 if(preset==='blank'){
  return {title:`我的出勤宾果 ${n}×${n}`,preset,size:n,cells:Array.from({length:total},(_,i)=>({songId:null,diff:null,title:i===centerIdx?'自由中心格 (点击编辑)':'点击编辑目标',tag:'自定义',text:'自由打卡',manualDone:false}))};
 }
 if(preset==='fun'){
  const funPrompts=['单日出勤不打重复曲','随机抽曲一发入魂 SSS','玩一首 WORLD\'S END','换上新称号出勤','打一首东方 Project 紫谱','打一首 V 家曲目达成 FC','挑战一首未游玩 14 级','用镜像选项试打一首老歌','补一个低难度 OP 倒挂','单曲压线名刀过档','AJ 一首 12+ 曲目','挑战 BPM ≥ 220 高速曲','打一首彩绿系列曲目','打一首音击舞萌联动曲','尝试一把 13+ 红谱','补齐 1 个寸分遗憾','打一首 2027 新曲池','联机/双人出勤留念','达成 1 次 FULL CHAIN','练习 1 首纵连配置曲','打一首 1000+ 物量耐力曲','重温入坑最爱的歌','收一首 11+ 理论值','刷新任意 1 张 B50 分数','单日连续 3 曲无 Miss','打一首 10 年前经典老歌','尝试 1 首没打过的黑谱','一发入魂 13+ 全连'];
  const picked=shuffleArr151(funPrompts).slice(0,total);
  if(centerIdx>=0)picked[centerIdx]='★ 今日出勤打卡成功 ★';
  return {title:`趣味出勤宾果 ${n}×${n}`,preset,size:n,cells:picked.map((txt,i)=>({songId:null,diff:null,title:txt,tag:i===centerIdx?'中心格':'出勤任务',text:i===centerIdx?'FREE':'点击打卡',manualDone:i===centerIdx}))};
 }

 if(preset==='smart'&&all.length){
  const qInv=Math.max(1,Math.round(total*0.16));
  const qCun=Math.max(2,Math.round(total*0.22));
  const qAj=Math.max(1,Math.round(total*0.20));
  const qRec=Math.max(2,Math.round(total*0.24));
  // 1. OP Inversion cleanup (shuffled across all inversions, avoiding previous batch)
  if(typeof lowerDiffHigherOPIndex146==='function'){
   const invList=[...lowerDiffHigherOPIndex146(rows).values()].map(info=>info.highChart).filter(Boolean);
   pickFrom(invList,qInv,h=>({type:'score',score:Math.min(1009000,Math.max(1007500,(h.score||1005000)+1500)),tag:'消 OP 倒挂'}));
  }
  // 2. "寸" near rank-up cleanup
  const cuns=all.filter(r=>r.played&&Number.isInteger(r.score)&&((r.score>=1008500&&r.score<1009000)||(r.score>=1007000&&r.score<1007500)));
  pickFrom(cuns,qCun,r=>({type:'score',score:r.score>=1008500?1009000:1007500,tag:'补寸跨档'}));
  // 3. FC -> AJ push
  const fcOnly=all.filter(r=>r.played&&r.full_combo==='fullcombo'&&r.score>=1007500);
  pickFrom(fcOnly,qAj,()=>({type:'aj',score:1007500,tag:'FC → AJ'}));
  // 4. B50 rating push recommendations (wider candidate pool of 30 so rerolls stay fresh!)
  const recs=typeof recommendRating==='function'?recommendRating(all,{region:libraryRegion,version:constantVersion,limit:30}):[];
  pickFrom(recs,qRec,r=>({type:'score',score:r.targetScore||1007500,tag:'推 Rating'}));
  // 5. Fill remaining with unplayed or pushable charts near player's skill tier
  const rest=all.filter(r=>r.constant>=12.5&&(!r.played||r.score<1009000));
  pickFrom(rest,total-cells.length,r=>({type:'score',score:r.score>=1007500?1009000:1007500,tag:r.played?'冲刺高分':'新曲开荒'}));
  if(cells.length<total){
   pickFrom(all,total-cells.length,r=>({type:'score',score:1007500,tag:'曲库挑战'}));
  }
 }else{
  const minC=preset==='boss'?14.5:13.5,maxC=preset==='boss'?16.0:14.4;
  const pool=all.filter(r=>r.constant>=minC&&r.constant<=maxC);
  pickFrom(pool,total,()=>({type:'score',score:preset==='boss'?1007500:1009000,tag:preset==='boss'?'魔王攻坚':'进阶突破'}));
 }

 // Shuffle final order so categories spread naturally across rows/cols/diagonals
 const shuffled=shuffleArr151(cells);
 while(shuffled.length<total){
  shuffled.push({songId:null,diff:null,title:'自由目标 #'+(shuffled.length+1),tag:'自由格',text:'点击编辑/打卡',manualDone:false});
 }
 if(centerIdx>=0&&shuffled[centerIdx]){
  // Move highest-constant chart to center ace slot
  let bestI=centerIdx,bestC=-1;
  shuffled.forEach((c,i)=>{if(Number.isFinite(c.constant)&&c.constant>bestC){bestC=c.constant;bestI=i;}});
  if(bestI!==centerIdx)[shuffled[centerIdx],shuffled[bestI]]=[shuffled[bestI],shuffled[centerIdx]];
  shuffled[centerIdx].tag='★ 中心王牌';
 }
 const titlePrefix=preset==='smart'?'智能定制出勤宾果':preset==='boss'?'14+～15 魔王攻坚宾果':'13+～14 进阶突破宾果';
 return {title:`${titlePrefix} ${n}×${n}`,preset,size:n,cells:shuffled.slice(0,total)};
}

function loadBingoState151(){
 if(bingoState151)return bingoState151;
 try{
  const saved=JSON.parse(localStorage.getItem(BINGO_STORE_KEY151)||'null');
  const sz=saved&&Array.isArray(saved.cells)?Math.round(Math.sqrt(saved.cells.length)):0;
  if(saved&&[3,4,5].includes(sz)&&saved.cells.length===sz*sz){
   saved.size=sz;
   if(!saved.preset)saved.preset='smart';
   bingoState151=saved;
   return bingoState151;
  }
 }catch{}
 bingoState151=generateSmartBingo151('smart',5);
 saveBingoState151();
 return bingoState151;
}

function saveBingoState151(){
 try{localStorage.setItem(BINGO_STORE_KEY151,JSON.stringify(bingoState151));}catch{}
}

async function exportBingoPng151(){
 const core=A(),st=loadBingoState151();
 const n=normalizeBingoSize151(st.size||Math.round(Math.sqrt(st.cells.length)));
 const total=n*n,centerIdx=bingoCenterIdx151(n);
 const linesDef=getBingoLines151(n);
 const rowMap=new Map((Array.isArray(rows)?rows:[]).map(r=>[`${r.id}:${r.level_index}`,r]));
 const evals=st.cells.map(c=>evaluateBingoCell151(c,rowMap));
 const clearedCount=evals.filter(e=>e.cleared).length;
 const bingoLines=linesDef.filter(line=>line.every(i=>evals[i]?.cleared));
 const inBingoLine=new Set(bingoLines.flat());

 const W=1500,pad=46,gap=n===3?22:n===4?18:16,headH=172,cellS=(W-pad*2-gap*(n-1))/n;
 const H=Math.round(headH+n*cellS+(n-1)*gap+82);
 const cv=document.createElement('canvas');cv.width=W;cv.height=H;
 const ctx=cv.getContext('2d');
 const themeId=document.body?.dataset?.artTheme||'xvx';
 const tSpec=typeof shareExportThemeSpec108==='function'?shareExportThemeSpec108(themeId):null;
 const bg=ctx.createLinearGradient(0,0,W,H);
 (tSpec?.bgStops||['#0f172a','#1e1b4b']).forEach((c,i,arr)=>bg.addColorStop(i/Math.max(1,arr.length-1),c));
 ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);

 const imgMap=new Map();
 await Promise.all([...new Set(st.cells.filter(c=>c.songId).map(c=>c.jacket||c.songId))].map(async id=>{
  const im=await loadImgClean151(`/jacket/${Number(id)}?v=90`);
  if(im)imgMap.set(id,im);
 }));

 // Header
 const pName=typeof profilePlayerName==='function'?profilePlayerName():'DeepChuni Player';
 ctx.fillStyle=tSpec?.ink||'#f8fafc';
 ctx.font='900 44px "Segoe UI","PingFang SC",sans-serif';
 ctx.fillText(st.title||`CHUNITHM 出勤宾果 ${n}×${n}`,pad,78);
 ctx.fillStyle=tSpec?.inkSub||'#94a3b8';
 ctx.font='700 22px "Segoe UI","PingFang SC",sans-serif';
 ctx.fillText(`${pName}  ·  已完成 ${clearedCount} / ${total}  ·  BINGO ${bingoLines.length} / ${linesDef.length} 线  ·  ${new Date().toLocaleDateString('zh-CN')}`,pad,124);

 // N×N cells
 const titleFont=n===3?24:n===4?20:18;
 const subFont=n===3?20:n===4?17:16;
 st.cells.forEach((cell,idx)=>{
  const col=idx%n,row=Math.floor(idx/n);
  const cx=pad+col*(cellS+gap),cy=headH+row*(cellS+gap);
  const ev=evals[idx],isLine=inBingoLine.has(idx);
  ctx.fillStyle=tSpec?.isDark?'rgba(15,23,42,0.88)':'rgba(255,255,255,0.92)';
  ctx.fillRect(cx,cy,cellS,cellS);
  const im=cell.songId?imgMap.get(cell.jacket||cell.songId):null;
  if(im){
   ctx.save();ctx.globalAlpha=ev.cleared?0.42:0.86;
   ctx.drawImage(im,cx+8,cy+8,cellS-16,cellS-16);
   ctx.restore();
  }
  const mask=ctx.createLinearGradient(0,cy+cellS*0.42,0,cy+cellS);
  mask.addColorStop(0,'rgba(8,12,24,0.12)');mask.addColorStop(1,'rgba(8,12,24,0.92)');
  ctx.fillStyle=mask;ctx.fillRect(cx,cy,cellS,cellS);

  ctx.strokeStyle=isLine?'#facc15':ev.cleared?'#10b981':(tSpec?.sectionBorder||'rgba(148,163,184,0.45)');
  ctx.lineWidth=isLine?5:ev.cleared?3.5:2;
  ctx.strokeRect(cx,cy,cellS,cellS);

  ctx.fillStyle=idx===centerIdx?'#db2777':'rgba(15,23,42,0.86)';
  ctx.fillRect(cx+10,cy+10,Math.min(cellS-20,136),28);
  ctx.fillStyle='#fde047';ctx.font='800 14px "Segoe UI","PingFang SC",sans-serif';
  ctx.fillText(String(cell.tag||'目标').slice(0,8),cx+16,cy+29);

  ctx.fillStyle='#ffffff';ctx.font=`800 ${titleFont}px "Segoe UI","PingFang SC",sans-serif`;
  ctx.fillText(String(cell.title||'').slice(0,16),cx+12,cy+cellS-46,cellS-24);
  ctx.fillStyle='#7dd3fc';ctx.font=`800 ${subFont}px "Segoe UI","PingFang SC",sans-serif`;
  ctx.fillText(String(cell.text||''),cx+12,cy+cellS-16,cellS-24);

  if(ev.cleared){
   ctx.save();
   ctx.translate(cx+cellS/2,cy+cellS/2-8);
   ctx.rotate(-0.22);
   ctx.strokeStyle='#34d399';ctx.lineWidth=4;
   ctx.fillStyle='rgba(6,78,59,0.88)';
   ctx.fillRect(-86,-26,172,52);ctx.strokeRect(-86,-26,172,52);
   ctx.fillStyle='#a7f3d0';ctx.font='900 24px ui-monospace,Consolas,monospace';
   ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.fillText(ev.label||'CLEARED',0,1);
   ctx.restore();
  }
 });

 ctx.fillStyle=tSpec?.inkSub||'#94a3b8';ctx.font='700 18px "Segoe UI","PingFang SC",sans-serif';
 ctx.fillText(`DeepChuni Smart Chuni Bingo ${n}×${n}  ·  deepchuni.xyz`,pad,H-28);
 core.downloadCanvasPng(cv,`DeepChuni_Bingo_${n}x${n}_${new Date().toISOString().slice(0,10)}.png`);
}

function renderBingoTab151(host){
 const core=A(),esc=core.esc,st=loadBingoState151();
 const n=normalizeBingoSize151(st.size||Math.round(Math.sqrt(st.cells.length)));
 const total=n*n,centerIdx=bingoCenterIdx151(n);
 const linesDef=getBingoLines151(n);
 const rowMap=new Map((Array.isArray(rows)?rows:[]).map(r=>[`${r.id}:${r.level_index}`,r]));
 const evals=st.cells.map(c=>evaluateBingoCell151(c,rowMap));
 const clearedCount=evals.filter(e=>e.cleared).length;
 const bingoLines=linesDef.filter(line=>line.every(i=>evals[i]?.cleared));
 const inBingoLine=new Set(bingoLines.flat());

 let editorHtml='';
 if(bingoEditingIdx151!=null&&st.cells[bingoEditingIdx151]){
  const c=st.cells[bingoEditingIdx151];
  editorHtml=`
   <div class="bg151-editor">
    <div class="bg151-editor-head">
     <strong>编辑第 ${bingoEditingIdx151+1} 格目标</strong>
     <div style="display:flex;gap:6px">
      <button type="button" class="btn small" id="bgSwapCell151" title="智能换一首新曲目到此格">↻ 换一首</button>
      <button type="button" class="btn small" id="bgCloseEdit151">完成</button>
     </div>
    </div>
    <div class="bg151-editor-grid">
     <div class="cl151-ac-wrap">
      <input type="search" id="bgEditSong151" value="${esc(c.title||'')}" placeholder="搜索绑定曲目（留空或直填自由文字）" autocomplete="off">
      <div class="ac151-list" id="bgEditSongList151" hidden role="listbox"></div>
     </div>
     <select id="bgEditDiff151" aria-label="目标难度">
      <option value="3"${c.diff===3?' selected':''}>MASTER</option>
      <option value="4"${c.diff===4?' selected':''}>ULTIMA</option>
      <option value="2"${c.diff===2?' selected':''}>EXPERT</option>
     </select>
     <select id="bgEditType151" aria-label="目标条件">
      <option value="score"${(c.targetType||'score')==='score'?' selected':''}>分数达标</option>
      <option value="fc"${c.targetType==='fc'?' selected':''}>达成 FC</option>
      <option value="aj"${c.targetType==='aj'?' selected':''}>达成 AJ</option>
      <option value="ajc"${c.targetType==='ajc'?' selected':''}>达成 AJC 理论值</option>
     </select>
     <input type="number" id="bgEditScore151" min="500000" max="1010000" step="500" value="${Number(c.targetScore||1007500)}" placeholder="目标分数">
     <input type="text" id="bgEditTag151" maxlength="12" value="${esc(c.tag||'')}" placeholder="角标（如 消倒挂）">
     <button type="button" class="btn gold small" id="bgSaveCell151">保存该格</button>
    </div>
   </div>`;
 }

 host.innerHTML=`
  <div class="bg151-shell">
   <div class="tl151-topbar">
    <input type="text" id="bgTitleInp151" class="tl151-title-inp" value="${esc(st.title)}" maxlength="40" aria-label="宾果标题">
    <div class="tl151-top-btns">
     <select id="bgSizeSel151" aria-label="宾果谱面数量">
      <option value="3"${n===3?' selected':''}>3×3（9 谱面）</option>
      <option value="4"${n===4?' selected':''}>4×4（16 谱面）</option>
      <option value="5"${n===5?' selected':''}>5×5（25 谱面）</option>
     </select>
     <select id="bgPresetSel151" aria-label="宾果模板模式">
      <option value="smart"${st.preset==='smart'?' selected':''}>智能适配</option>
      <option value="mid"${st.preset==='mid'?' selected':''}>13+～14 进阶</option>
      <option value="boss"${st.preset==='boss'?' selected':''}>14+～15 魔王</option>
      <option value="fun"${st.preset==='fun'?' selected':''}>趣味整活</option>
      <option value="blank"${st.preset==='blank'?' selected':''}>空白自定义</option>
     </select>
     <button type="button" class="btn small" id="bgRerollBtn151" title="按当前模板与格数重新刷新一批不重复目标">↻ 换一批</button>
     <button type="button" class="btn small" id="bgExportJson151">导出 JSON</button>
     <button type="button" class="btn gold small" id="bgExportPng151">导出高清海报 PNG</button>
    </div>
   </div>
   <div class="bg151-kpi-bar">
    <span>已完成 <b>${clearedCount} / ${total}</b> 格</span>
    <span class="${bingoLines.length?'is-bingo':''}">BINGO 连线 <b>${bingoLines.length} / ${linesDef.length}</b></span>
    <small>可切换 9 / 16 / 25 格并随时点击「↻ 换一批」刷新智能适配目标；点右上角 ✎ 可单独替换或微调任意格</small>
   </div>
   ${editorHtml}
   <div class="bg151-grid is-size-${n}" id="bgGrid151" style="--bg-cols:${n}">
    ${st.cells.map((cell,idx)=>{
     const ev=evals[idx],isLine=inBingoLine.has(idx);
     const dCol=cell.diff!=null?(COLORS[cell.diff]||'#a855f7'):'#0ea5e9';
     return `<div class="bg151-cell${ev.cleared?' is-cleared':''}${isLine?' is-line':''}${idx===centerIdx?' is-center':''}" data-bg-cell="${idx}" style="--dc:${dCol}">
      ${cell.songId?`<img class="bg151-bg" src="/jacket/${Number(cell.jacket||cell.songId)}?v=90" loading="lazy" decoding="async" alt="">`:''}
      <div class="bg151-cell-top">
       <span class="bg151-tag">${esc(cell.tag||'目标')}</span>
       <button type="button" class="bg151-edit-btn" data-bg-edit="${idx}" title="编辑或换曲" aria-label="编辑第 ${idx+1} 格">✎</button>
      </div>
      <div class="bg151-cell-body">
       <b title="${esc(cell.title)}">${esc(cell.title)}</b>
       <small>${cell.diff!=null?`${core.DIFF_SHORT[cell.diff]} ${esc(cell.level||'')} · `:''}${esc(cell.text||'')}</small>
      </div>
      ${ev.cleared?`<span class="bg151-stamp">${esc(ev.label||'CLEARED')}</span>`:''}
     </div>`;
    }).join('')}
   </div>
  </div>`;

 const regen=(nextPreset,nextSize)=>{
  const prevKeys=new Set((st.cells||[]).filter(c=>c.songId!=null&&c.diff!=null).map(c=>`${c.songId}:${c.diff}`));
  bingoState151=generateSmartBingo151(nextPreset,nextSize,{excludeKeys:prevKeys});
  bingoEditingIdx151=null;
  saveBingoState151();
  renderBingoTab151(host);
 };

 host.querySelector('#bgTitleInp151').oninput=e=>{st.title=e.target.value;saveBingoState151();};
 host.querySelector('#bgSizeSel151').onchange=e=>{
  const nextSz=normalizeBingoSize151(e.target.value);
  regen(st.preset||'smart',nextSz);
  if(typeof toast==='function')toast(`已切换为 ${nextSz}×${nextSz}（${nextSz*nextSz} 谱面）宾果棋盘`);
 };
 host.querySelector('#bgPresetSel151').onchange=e=>{
  regen(e.target.value||'smart',n);
 };
 host.querySelector('#bgRerollBtn151').onclick=()=>{
  regen(st.preset||'smart',n);
  if(typeof toast==='function')toast('已智能刷新换一批宾果目标！');
 };
 host.querySelector('#bgExportJson151').onclick=()=>core.copyText(JSON.stringify(st),'已复制宾果棋盘 JSON');
 host.querySelector('#bgExportPng151').onclick=()=>exportBingoPng151();

 host.querySelectorAll('[data-bg-cell]').forEach(el=>{
  el.onclick=e=>{
   if(e.target.closest('[data-bg-edit]'))return;
   const idx=Number(el.dataset.bgCell);
   st.cells[idx].manualDone=!st.cells[idx].manualDone;
   saveBingoState151();renderBingoTab151(host);
  };
 });
 host.querySelectorAll('[data-bg-edit]').forEach(b=>{
  b.onclick=e=>{
   e.stopPropagation();
   bingoEditingIdx151=Number(b.dataset.bgEdit);
   renderBingoTab151(host);
  };
 });

 if(bingoEditingIdx151!=null){
  const cell=st.cells[bingoEditingIdx151];
  let pickedSong=null;
  core.createSongAutocomplete(host.querySelector('#bgEditSong151'),host.querySelector('#bgEditSongList151'),{
   clearOnPick:false,
   onPick:song=>{pickedSong=song;}
  });
  host.querySelector('#bgSwapCell151').onclick=()=>{
   const curKeys=new Set(st.cells.filter(c=>c.songId!=null&&c.diff!=null).map(c=>`${c.songId}:${c.diff}`));
   const freshBoard=generateSmartBingo151(st.preset==='blank'||st.preset==='fun'?'smart':(st.preset||'smart'),3,{excludeKeys:curKeys});
   const replacement=freshBoard.cells.find(c=>c.songId!=null&&!curKeys.has(`${c.songId}:${c.diff}`))||freshBoard.cells[0];
   if(replacement){
    st.cells[bingoEditingIdx151]={...replacement,tag:bingoEditingIdx151===centerIdx?'★ 中心王牌':replacement.tag};
    saveBingoState151();renderBingoTab151(host);
    if(typeof toast==='function')toast('已为该格替换新曲目：'+replacement.title);
   }
  };
  host.querySelector('#bgCloseEdit151').onclick=()=>{bingoEditingIdx151=null;renderBingoTab151(host);};
  host.querySelector('#bgSaveCell151').onclick=()=>{
   const titleVal=host.querySelector('#bgEditSong151').value.trim();
   const diffVal=Number(host.querySelector('#bgEditDiff151').value||3);
   const typeVal=host.querySelector('#bgEditType151').value||'score';
   const scoreVal=Number(host.querySelector('#bgEditScore151').value||1007500);
   const tagVal=host.querySelector('#bgEditTag151').value.trim()||'自定义';
   if(pickedSong){
    const dObj=pickedSong.diffs?.[diffVal]||pickedSong.mas||{};
    cell.songId=pickedSong.id;cell.diff=diffVal;cell.title=pickedSong.title;
    cell.jacket=pickedSong.jacket||pickedSong.id;cell.level=dObj.level||pickedSong.masLevel||'';
    cell.constant=dObj.constant??pickedSong.masConst??null;
   }else if(titleVal&&titleVal!==cell.title){
    cell.songId=null;cell.diff=null;cell.title=titleVal;cell.jacket=null;
   }
   cell.targetType=typeVal;cell.targetScore=scoreVal;cell.tag=tagVal;
   cell.text=typeVal==='ajc'?'AJC 理论值':typeVal==='aj'?'达成 AJ':typeVal==='fc'?'达成 FC':`达到 ${scoreVal.toLocaleString()}`;
   bingoEditingIdx151=null;
   saveBingoState151();renderBingoTab151(host);
  };
 }
}

if(window.DeepChuniArcade151?.registerTabRenderer){
 window.DeepChuniArcade151.registerTabRenderer('tierlist',renderTierListTab151);
 window.DeepChuniArcade151.registerTabRenderer('bingo',renderBingoTab151);
}
})();
