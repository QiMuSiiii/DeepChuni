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
let tierSelectedKey151=null;
let tierEditRows=false; // Tap-to-assign selection for mobile & desktop
let tierJpFetchTask304=null,tierCnFetchTask304=null;
const TIER_LEVEL_ORDER304=['16+','16','15+','15','14+','14','13+','13','12+','12','11+','11','10+','10','9+','9','8+','8','7+','7','6','5','4','3','2','1'];
const TIER_DIFF_OPTIONS304=[
 {val:'3',label:'MASTER'},
 {val:'4',label:'ULTIMA'},
 {val:'3_4',label:'MAS + ULT'},
 {val:'2',label:'EXPERT'},
 {val:'1',label:'ADVANCED'},
 {val:'0',label:'BASIC'},
 {val:'all',label:'全部难度'}
];

function tierLevelSortScore305(lv){
 const m=String(lv||'').trim().match(/^(\d{1,2})(\+)?$/);
 return m?Number(m[1])*10+(m[2]?5:0):-1;
}

function defaultTierImportRegion304(){
 try{
  if(typeof libraryRegion==='string'&&typeof parseLibraryRegion164==='function'){
   return parseLibraryRegion164(libraryRegion).base==='jp'?'jp':'cn';
  }
 }catch{}
 return 'cn';
}

function normalizeTierImportFilters304(raw){
 const reg=raw?.importRegion==='jp'?'jp':(raw?.importRegion==='cn'?'cn':defaultTierImportRegion304());
 const diff=TIER_DIFF_OPTIONS304.some(o=>o.val===String(raw?.importDiff))?String(raw.importDiff):'3';
 const rawLv=String(raw?.importLevel??'');
 const lv=(rawLv==='all'||TIER_LEVEL_ORDER304.includes(rawLv)||/^\d{1,2}\+?$/.test(rawLv))?rawLv:'15';
 return {importRegion:reg,importDiff:diff,importLevel:lv};
}

function tierDiffMatches304(diffIdx,filterVal){
 if(filterVal==='all')return diffIdx>=0&&diffIdx<=4;
 if(filterVal==='3_4')return diffIdx===3||diffIdx===4;
 return diffIdx===Number(filterVal);
}

function getTierImportCatalog304(region,host){
 if(region==='jp'){
  const jpVer=typeof defaultConstantVersion==='function'?defaultConstantVersion('jp'):25500;
  const hit=(typeof queryCatalogCache!=='undefined'&&queryCatalogCache instanceof Map&&queryCatalogCache.get('jp:'+jpVer))
   ||(typeof queryCatalog==='object'&&queryCatalog?.meta?.queryKey===('jp:'+jpVer)?queryCatalog:null);
  if(hit)return {cat:hit,loading:false};
  if(!tierJpFetchTask304&&typeof fetchQueryCatalog==='function'){
   tierJpFetchTask304=fetchQueryCatalog('jp',jpVer).catch(()=>null).finally(()=>{
    tierJpFetchTask304=null;
    if(host&&host.isConnected&&host.querySelector('#tlImportRegion304'))renderTierListTab151(host);
   });
  }
  return {cat:null,loading:Boolean(tierJpFetchTask304)};
 }
 const cnVer=typeof defaultConstantVersion==='function'?defaultConstantVersion('cn'):24527;
 const hit=(typeof queryCatalogCache!=='undefined'&&queryCatalogCache instanceof Map&&queryCatalogCache.get('cn:'+cnVer))
  ||(typeof queryCatalog==='object'&&queryCatalog?.meta?.queryKey===('cn:'+cnVer)?queryCatalog:null);
 if(!hit&&!tierCnFetchTask304&&typeof fetchQueryCatalog==='function'){
  tierCnFetchTask304=fetchQueryCatalog('cn',cnVer).catch(()=>null).finally(()=>{
   tierCnFetchTask304=null;
   if(host&&host.isConnected&&host.querySelector('#tlImportRegion304'))renderTierListTab151(host);
  });
 }
 const fallback=hit||(typeof baseCatalog==='object'&&baseCatalog?.songs?.length?baseCatalog:null)||(typeof catalog==='object'&&catalog?.songs?.length?catalog:null);
 return {cat:fallback,loading:!fallback&&Boolean(tierCnFetchTask304)};
}

function getTierRegionCharts304(cat,region){
 if(!cat||!Array.isArray(cat.songs))return [];
 if(typeof chartsForCatalog==='function'){
  return chartsForCatalog(cat).filter(c=>!c.deleted&&c.level_index>=0&&c.level_index<=4);
 }
 const out=[];
 for(const s of cat.songs){
  if(!s||s.disabled||s.deleted)continue;
  for(const d of (s.difficulties||[])){
   const di=Number(d.difficulty);
   if(di<0||di>4||d.deleted)continue;
   if(region==='cn'&&typeof releaseVisible==='function'&&(!releaseVisible(s.release_date,'cn')||!releaseVisible(d.release_date,'cn')))continue;
   out.push({id:Number(s.id),title:String(s.title||''),jacket:d.origin_id||Number(s.id),level_index:di,level:String(d.level||''),constant:Number.isFinite(d.level_value)?d.level_value:null,deleted:false});
  }
 }
 return out;
}

let tierSongPoolMemo304={cat:null,reg:'',list:[]};
function getTierRegionSongPool304(cat,region){
 if(!cat||!Array.isArray(cat.songs))return [];
 if(tierSongPoolMemo304.cat===cat&&tierSongPoolMemo304.reg===region)return tierSongPoolMemo304.list;
 const charts=getTierRegionCharts304(cat,region);
 const bySong=new Map();
 for(const c of charts){
  let entry=bySong.get(c.id);
  if(!entry){
   const sMeta=cat.songs.find(x=>Number(x.id)===c.id)||{};
   const aliases=typeof aliasIndex!=='undefined'&&aliasIndex instanceof Map?(aliasIndex.get(c.id)||[]):[];
   const py=typeof pinyinData==='object'&&pinyinData?(pinyinData[c.id]||[]):[];
   entry={id:c.id,title:c.title,artist:String(sMeta.artist||''),diffs:{},aliases,pinyin:py,jacket:c.jacket||c.id,masDesigner:''};
   bySong.set(c.id,entry);
  }
  entry.diffs[c.level_index]={difficulty:c.level_index,level:c.level,constant:c.constant};
 }
 const list=[];
 for(const entry of bySong.values()){
  const mas=entry.diffs[3]||entry.diffs[4]||entry.diffs[2]||entry.diffs[1]||entry.diffs[0]||null;
  entry.mas=mas;
  entry.masConst=mas?.constant??null;
  entry.masLevel=mas?.level||'';
  list.push(entry);
 }
 tierSongPoolMemo304={cat,reg:region,list};
 return list;
}

function tierItemKey305(it){
 if(it&&typeof it.key==='string'&&it.key)return it.key;
 if(it&&it.key!=null&&String(it.key))return String(it.key);
 const sid=it?.songId??it?.id;
 const df=it?.diff??3;
 return sid!=null?`${sid}:${df}`:'';
}

function normalizeTierItems305(arr){
 if(!Array.isArray(arr))return [];
 return arr.filter(x=>x&&typeof x==='object').map(x=>{
  const k=tierItemKey305(x);
  return x.key===k?x:{...x,key:k};
 }).filter(x=>Boolean(x.key));
}

function loadTierState151(){
 if(tierState151)return tierState151;
 try{
  const saved=JSON.parse(localStorage.getItem(TIER_STORE_KEY151)||'null');
  if(saved&&Array.isArray(saved.tiers)&&saved.tiers.length){
   const normTiers=saved.tiers.map(t=>({...t,items:normalizeTierItems305(t?.items)}));
   tierState151={title:saved.title||'我的 CHUNITHM 梯度表',tiers:normTiers,dock:normalizeTierItems305(saved.dock),showConst:saved.showConst!==false,showScore:Boolean(saved.showScore),showTitle:saved.showTitle!==false,...normalizeTierImportFilters304(saved)};
   return tierState151;
  }
 }catch{}
 tierState151={
  title:TIER_PRESETS151.classic.title,
  tiers:TIER_PRESETS151.classic.tiers.map(t=>({...t,items:[]})),
  dock:[],
  showConst:true,
  showScore:false,
  showTitle:true,
  ...normalizeTierImportFilters304(null)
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
 for(const t of st.tiers)for(const it of t.items)set.add(tierItemKey305(it));
 for(const it of st.dock)set.add(tierItemKey305(it));
 return set;
}

function moveTierItem151(st,itemKey,targetTierId){
 const targetKey=String(itemKey??'');
 if(!targetKey)return;
 if(targetTierId==='__remove__'){
  let removed=false;
  for(const t of st.tiers){
   const before=t.items.length;
   t.items=t.items.filter(x=>tierItemKey305(x)!==targetKey);
   if(t.items.length!==before)removed=true;
  }
  const beforeDock=st.dock.length;
  st.dock=st.dock.filter(x=>tierItemKey305(x)!==targetKey);
  if(st.dock.length!==beforeDock)removed=true;
  if(removed)saveTierState151();
  return;
 }
 let found=null;
 for(const t of st.tiers){
  const idx=t.items.findIndex(x=>tierItemKey305(x)===targetKey);
  if(idx>=0){found=t.items.splice(idx,1)[0];break;}
 }
 if(!found){
  const idx=st.dock.findIndex(x=>tierItemKey305(x)===targetKey);
  if(idx>=0)found=st.dock.splice(idx,1)[0];
 }
 if(!found)return;
 if(targetTierId==='dock'){st.dock.push(found);}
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
   const live=rowLookup.get(it.key)||(st.showScore&&typeof core.resolvePlayerChartScore==='function'?core.resolvePlayerChartScore(it.songId,it.diff):null);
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
 Object.assign(st,normalizeTierImportFilters304(st));
 const {cat:impCat,loading:impLoading}=getTierImportCatalog304(st.importRegion,host);
 const regionCharts=getTierRegionCharts304(impCat,st.importRegion);
 const diffCharts=regionCharts.filter(c=>tierDiffMatches304(c.level_index,st.importDiff));
 const regionLvCounts306=new Map();
 const regionLvDiffs306=new Map();
 for(const c of regionCharts){
  if(!c.level)continue;
  regionLvCounts306.set(c.level,(regionLvCounts306.get(c.level)||0)+1);
  if(!regionLvDiffs306.has(c.level))regionLvDiffs306.set(c.level,new Set());
  regionLvDiffs306.get(c.level).add(c.level_index);
 }
 const lvCounts=new Map();
 for(const c of diffCharts){
  if(c.level)lvCounts.set(c.level,(lvCounts.get(c.level)||0)+1);
 }
 const orderedLevels305=[...new Set([...TIER_LEVEL_ORDER304,...regionLvCounts306.keys(),...lvCounts.keys()])]
  .sort((a,b)=>tierLevelSortScore305(b)-tierLevelSortScore305(a));
 if(st.importLevel!=='all'&&diffCharts.length>0&&!lvCounts.get(st.importLevel)){
  const firstAvail=orderedLevels305.find(lv=>lvCounts.get(lv)>0);
  if(firstAvail){st.importLevel=firstAvail;saveTierState151();}
 }
 const matchedImportCharts=st.importLevel==='all'?diffCharts:diffCharts.filter(c=>c.level===st.importLevel);
 const rowLookup=new Map((Array.isArray(rows)?rows:[]).map(r=>[`${r.id}:${r.level_index}`,r]));

 const tileHtml=(it,inDock)=>{
  const itKey=tierItemKey305(it);
  const live=rowLookup.get(itKey)||(st.showScore&&typeof core.resolvePlayerChartScore==='function'?core.resolvePlayerChartScore(it.songId,it.diff):null);
  const scoreTxt=st.showScore&&live?.played&&Number.isInteger(live.score)?live.score.toLocaleString():'';
  const dCol=(typeof COLORS!=='undefined'&&COLORS[it.diff])||'#a855f7';
  const sel=tierSelectedKey151===itKey;
  return `<div class="tl151-tile${sel?' is-selected':''}" draggable="true" data-tl-item="${esc(itKey)}" style="--dc:${dCol}" title="${esc(it.title)} (${core.DIFF_SHORT[it.diff]||'MAS'} ${it.constant!=null?Number(it.constant).toFixed(1):''})">
   <img src="/jacket/${Number(it.jacket||it.songId)}?v=90" width="66" height="66" loading="lazy" decoding="async" draggable="false" alt="">
   ${st.showConst&&it.constant!=null?`<span class="tl151-const">${Number(it.constant).toFixed(1)}</span>`:''}
   ${st.showTitle?`<span class="tl151-name">${esc(it.title)}</span>`:''}
   ${scoreTxt?`<span class="tl151-score">${esc(scoreTxt)}</span>`:''}
   <button type="button" class="tl151-del" draggable="false" data-tl-rm="${esc(itKey)}" aria-label="移除 ${esc(it.title)}">×</button>
  </div>`;
 };

 const selected=[...st.tiers.flatMap(t=>t.items),...st.dock].find(it=>tierItemKey305(it)===tierSelectedKey151);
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
     <button type="button" class="btn small" id="tlEditRows" aria-pressed="${tierEditRows}">${tierEditRows?'完成':'编辑行'}</button>
     <button type="button" class="btn gold small" id="tlExportPng151">导出图片</button>
    </div>
   </div>

   ${tierEditRows?`<div class="tl-edit">
    ${st.tiers.map((t,idx)=>`<div class="tl-edit-row">
     <input type="color" data-tl-color="${esc(t.id)}" value="${esc(t.color)}" aria-label="${esc(t.name)}的颜色">
     <input type="text" data-tl-rename="${esc(t.id)}" value="${esc(t.name)}" maxlength="12" aria-label="这一行的名称">
     <button type="button" class="btn small" data-tl-up="${idx}" aria-label="上移"${idx===0?' disabled':''}>↑</button>
     <button type="button" class="btn small" data-tl-dn="${idx}" aria-label="下移"${idx===st.tiers.length-1?' disabled':''}>↓</button>
     <button type="button" class="btn small" data-tl-delrow="${esc(t.id)}"${st.tiers.length<=1?' disabled':''}>删除</button>
    </div>`).join('')}
    <div class="tl-edit-acts">
     <button type="button" class="btn small" id="tlAddRow151">新增一行</button>
     <button type="button" class="btn small" id="tlExportJson151">复制备份</button>
     <button type="button" class="btn small" id="tlImportJson151">粘贴备份</button>
    </div>
    <p>删除一行时，里面的谱面会回到候补池。</p>
   </div>`:`<div class="tl151-options-bar">
    <label><input type="checkbox" id="tlShowConst151"${st.showConst?' checked':''}>定数</label>
    <label><input type="checkbox" id="tlShowScore151"${st.showScore?' checked':''}>我的成绩</label>
    <label><input type="checkbox" id="tlShowTitle151"${st.showTitle?' checked':''}>曲名</label>
    <span class="tl151-tip">点一张谱面，再选放到哪一行；电脑上也可以直接拖</span>
   </div>

   <div class="tl151-board" id="tlBoard151">
    ${st.tiers.map(t=>`
     <div class="tl151-row${tierSelectedKey151?' is-drop-ready':''}" data-tl-tier="${esc(t.id)}">
      <div class="tl151-row-head" style="background:${esc(t.color)}"><b class="tl-row-name">${esc(t.name)}</b></div>
      <div class="tl151-dropzone" data-tl-drop="${esc(t.id)}">
       ${t.items.map(it=>tileHtml(it,false)).join('')||'<span class="tl151-empty-slot">还没有谱面</span>'}
      </div>
     </div>`).join('')}
   </div>`}

   <section class="tl151-dock-panel">
    <div class="tl151-dock-head">
     <div class="tl305-dock-title">
      <strong>候补曲池</strong>
      <span class="tl305-dock-badge">${st.dock.length} 张</span>
     </div>
     <div class="tl305-dock-actions">
      <button type="button" class="btn small tl305-ctrl-btn" id="tlImportB50_151">导入我的 B50</button>
      <button type="button" class="btn small tl305-ctrl-btn is-muted-danger" id="tlClearDock151"${st.dock.length?'':' disabled'}>清空候补池</button>
     </div>
    </div>
    <div class="tl151-batch-btns tl304-import-bar" role="group" aria-label="快捷导入歌曲筛选">
     <select id="tlImportRegion304" class="tl305-select" aria-label="曲库区服">
      <option value="cn"${st.importRegion==='cn'?' selected':''}>国服曲库</option>
      <option value="jp"${st.importRegion==='jp'?' selected':''}>日服曲库</option>
     </select>
     <select id="tlImportDiff304" class="tl305-select" aria-label="按难度筛选">
      ${TIER_DIFF_OPTIONS304.map(o=>`<option value="${o.val}"${st.importDiff===o.val?' selected':''}>难度 · ${esc(o.label)}</option>`).join('')}
     </select>
     <select id="tlImportLvSel151" class="tl305-select" aria-label="按等级筛选"${impLoading?' disabled':''}>
      ${impLoading?'<option value="">读取曲库中…</option>':[
       ...orderedLevels305.filter(lv=>lvCounts.has(lv)||regionLvCounts306.has(lv)||lv===st.importLevel).map(lv=>{
        const curCnt=lvCounts.get(lv)||0;
        const regCnt=regionLvCounts306.get(lv)||0;
        let suffix=`(${curCnt})`;
        if(!curCnt&&regCnt>0){
         const ds=[...(regionLvDiffs306.get(lv)||[])].sort((a,b)=>b-a).map(d=>core.DIFF_SHORT[d]||d).join('/');
         suffix=`(${ds?ds+' · ':''}${regCnt})`;
        }
        return `<option value="${lv}"${st.importLevel===lv?' selected':''}>等级 · ${lv} ${suffix}</option>`;
       }),
       `<option value="all"${st.importLevel==='all'?' selected':''}>全部等级 (${diffCharts.length})</option>`
      ].join('')}
     </select>
     <button type="button" class="btn gold small tl305-import-cta" id="tlImportBatchBtn304"${impLoading||!matchedImportCharts.length?' disabled':''}>${impLoading?'读取曲库…':`＋ 快捷导入 (${matchedImportCharts.length})`}</button>
    </div>
    <div class="tl151-add-row">
     <div class="cl151-ac-wrap">
      <input type="search" id="tlSearchInput151" placeholder="在${st.importRegion==='jp'?'日服':'国服'}曲库搜索曲名 / 别名 / 拼音 添加到候补池…" autocomplete="off">
      <div class="ac151-list" id="tlSearchList151" hidden role="listbox"></div>
     </div>
     <select id="tlAddDiffSel151" class="tl305-select" aria-label="单曲添加难度">
      <option value="3">MAS</option><option value="4">ULT</option><option value="2">EXP</option><option value="1">ADV</option><option value="0">BAS</option>
     </select>
    </div>
    <div class="tl151-dropzone is-dock" data-tl-drop="dock">
     ${st.dock.map(it=>tileHtml(it,true)).join('')||'<span class="tl151-empty-slot">从上方搜索曲目，或一键导入 B50 / 按等级批量导入</span>'}
    </div>
   </section>
   ${selected&&!tierEditRows?`<div class="tl-assign" role="group" aria-label="把${esc(selected.title)}放到">
    <span><b>${esc(selected.title)}</b>放到</span>
    <div>
     ${st.tiers.filter(t=>!t.items.includes(selected)).map(t=>`<button type="button" class="tl-assign-tier" data-tl-assign="${esc(t.id)}" style="--tier:${esc(t.color)}">${esc(t.name)}</button>`).join('')}
     ${st.dock.includes(selected)?'':'<button type="button" class="btn small" data-tl-assign="dock">候补池</button>'}
     <button type="button" class="btn small" data-tl-assign="">取消</button>
    </div>
   </div>`:''}
  </div>`;

 // Bind header controls
 host.querySelector('#tlTitleInput151').oninput=e=>{st.title=e.target.value;saveTierState151();};
 if(!tierEditRows)host.querySelector('#tlShowConst151').onchange=e=>{st.showConst=e.target.checked;saveTierState151();renderTierListTab151(host);};
 if(!tierEditRows)host.querySelector('#tlShowScore151').onchange=e=>{st.showScore=e.target.checked;saveTierState151();renderTierListTab151(host);};
 if(!tierEditRows)host.querySelector('#tlShowTitle151').onchange=e=>{st.showTitle=e.target.checked;saveTierState151();renderTierListTab151(host);};

 host.querySelector('#tlPresetSel151').onchange=e=>{
  const p=TIER_PRESETS151[e.target.value];if(!p)return;
  const keepItems=st.tiers.flatMap(t=>t.items);
  st.title=p.title;
  st.tiers=p.tiers.map(t=>({...t,items:[]}));
  st.dock=[...keepItems,...st.dock];
  saveTierState151();renderTierListTab151(host);
 };
 host.querySelector('#tlEditRows').onclick=()=>{tierEditRows=!tierEditRows;tierSelectedKey151=null;renderTierListTab151(host);host.querySelector('#tlEditRows').focus({preventScroll:true});};
 host.querySelectorAll('[data-tl-assign]').forEach(b=>b.onclick=()=>{
  if(b.dataset.tlAssign)moveTierItem151(st,tierSelectedKey151,b.dataset.tlAssign);
  tierSelectedKey151=null;renderTierListTab151(host);
 });
 if(tierEditRows)host.querySelector('#tlAddRow151').onclick=()=>{
  st.tiers.push({id:'t'+Date.now(),name:'新梯度',color:'#6366f1',items:[]});
  saveTierState151();renderTierListTab151(host);
 };
 host.querySelectorAll('[data-tl-rename]').forEach(inp=>{
  inp.oninput=()=>{const row=st.tiers.find(t=>t.id===inp.dataset.tlRename);if(row){row.name=inp.value;saveTierState151();}};
 });
 host.querySelectorAll('[data-tl-color]').forEach(inp=>{
  inp.oninput=()=>{const row=st.tiers.find(t=>t.id===inp.dataset.tlColor);if(row){row.color=inp.value;saveTierState151();}};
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

 // Search & batch import (scoped to selected CN / JP catalog)
 core.createSongAutocomplete(host.querySelector('#tlSearchInput151'),host.querySelector('#tlSearchList151'),{
  getPool:()=>impCat?getTierRegionSongPool304(impCat,st.importRegion):core.getSongDirectory(),
  onPick:song=>{
   const prefDiff=Number(host.querySelector('#tlAddDiffSel151')?.value??3);
   const diff=song.diffs?.[prefDiff]?prefDiff:[3,4,2,1,0].find(d=>song.diffs?.[d])??3;
   const item=makeTierItem151(song,diff);
   if(!tierAllKeys151(st).has(item.key)){st.dock.unshift(item);saveTierState151();renderTierListTab151(host);}
   else if(typeof toast==='function')toast('该谱面已在梯度表或候补池中');
  }
 });

 host.querySelector('#tlImportRegion304').onchange=e=>{
  st.importRegion=e.target.value==='jp'?'jp':'cn';
  saveTierState151();
  renderTierListTab151(host);
 };
 host.querySelector('#tlImportDiff304').onchange=e=>{
  st.importDiff=e.target.value;
  saveTierState151();
  renderTierListTab151(host);
 };
 host.querySelector('#tlImportLvSel151').onchange=e=>{
  const nextLv=e.target.value;
  if(!nextLv)return;
  if(nextLv!=='all'&&!(lvCounts.get(nextLv)>0)&&(regionLvCounts306.get(nextLv)>0)){
   const ds=regionLvDiffs306.get(nextLv)||new Set();
   if(ds.size===1)st.importDiff=String([...ds][0]);
   else if(ds.size===2&&ds.has(3)&&ds.has(4))st.importDiff='3_4';
   else st.importDiff='all';
  }
  st.importLevel=nextLv;
  saveTierState151();
  renderTierListTab151(host);
 };
 host.querySelector('#tlImportBatchBtn304').onclick=()=>{
  if(impLoading||!matchedImportCharts.length)return;
  const MAX_SINGLE_IMPORT=450;
  const sorted=[...matchedImportCharts].sort((a,b)=>(b.constant??-1)-(a.constant??-1)||a.id-b.id||b.level_index-a.level_index);
  const existing=tierAllKeys151(st);
  let added=0,skippedDup=0,capped=false;
  for(const c of sorted){
   const k=`${c.id}:${c.level_index}`;
   if(existing.has(k)){skippedDup++;continue;}
   if(added>=MAX_SINGLE_IMPORT){capped=true;break;}
   existing.add(k);
   st.dock.push({key:k,songId:c.id,diff:c.level_index,title:c.title,jacket:c.jacket||c.id,level:c.level,constant:c.constant});
   added++;
  }
  saveTierState151();
  renderTierListTab151(host);
  if(typeof toast==='function'){
   const regName=st.importRegion==='jp'?'日服':'国服';
   const diffName=TIER_DIFF_OPTIONS304.find(o=>o.val===st.importDiff)?.label||st.importDiff;
   const lvName=st.importLevel==='all'?'全部等级':('LV '+st.importLevel);
   if(!added&&skippedDup>0)toast(`所选 ${regName} ${diffName} ${lvName} 的 ${skippedDup} 张谱面均已在梯度表或候补池中`);
   else toast(`已从${regName}导入 ${added} 张 ${diffName} · ${lvName} 谱面${capped?`（单次上限 ${MAX_SINGLE_IMPORT} 张，建议按具体等级分批导入）`:''}`);
  }
 };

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

 host.querySelector('#tlClearDock151').onclick=()=>{st.dock=[];tierSelectedKey151=null;saveTierState151();renderTierListTab151(host);};
 host.querySelector('#tlExportPng151').onclick=()=>exportTierListPng151();
 if(tierEditRows)host.querySelector('#tlExportJson151').onclick=()=>core.copyText(JSON.stringify(st),'已复制，找个地方存好；要恢复时点「粘贴备份」');
 if(tierEditRows)host.querySelector('#tlImportJson151').onclick=()=>{
  const raw=prompt('粘贴之前复制的备份：');
  if(!raw)return;
  try{
   const parsed=JSON.parse(raw);
   if(!Array.isArray(parsed.tiers)||!parsed.tiers.length)throw Error('invalid');
   tierState151={title:parsed.title||'导入的梯度表',tiers:parsed.tiers.map(t=>({...t,items:normalizeTierItems305(t?.items)})),dock:normalizeTierItems305(parsed.dock),showConst:parsed.showConst!==false,showScore:Boolean(parsed.showScore),showTitle:parsed.showTitle!==false,...normalizeTierImportFilters304(parsed)};
   saveTierState151();renderTierListTab151(host);
   if(typeof toast==='function')toast('梯度表已恢复');
  }catch{if(typeof toast==='function')toast('这不是梯度表的备份');}
 };

 // Drag-and-drop + universal tap-to-assign bindings
 host.querySelectorAll('[data-tl-rm]').forEach(b=>{
  const restoreTileDrag=()=>{
   const tile=b.closest('.tl151-tile');
   if(tile)tile.draggable=true;
  };
  b.addEventListener('pointerdown',e=>{
   e.stopPropagation();
   const tile=b.closest('.tl151-tile');
   if(tile)tile.draggable=false;
  });
  b.addEventListener('mousedown',e=>{
   e.stopPropagation();
   const tile=b.closest('.tl151-tile');
   if(tile)tile.draggable=false;
  });
  b.addEventListener('pointerup',restoreTileDrag);
  b.addEventListener('pointercancel',restoreTileDrag);
  b.addEventListener('mouseleave',restoreTileDrag);
  b.onclick=e=>{
   e.preventDefault();
   e.stopPropagation();
   const k=b.dataset.tlRm;
   if(tierSelectedKey151===k)tierSelectedKey151=null;
   moveTierItem151(st,k,'__remove__');
   renderTierListTab151(host);
  };
 });
 host.querySelectorAll('[data-tl-item]').forEach(el=>{
  el.addEventListener('dragstart',e=>{
   if(e.target?.closest?.('.tl151-del')){
    e.preventDefault();
    return;
   }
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
// PART B: SMART CHUNI BINGO STUDIO (Rich Presets, Filters, Blacklist, OP/SSS/AJ/RT Modes & Responsive UX)
// ============================================================================
const BINGO_SLOTS_KEY257='chuni-bingo-slots257';
const BINGO_BLACKLIST_KEY257='chuni-bingo-blacklist257';
const BINGO_UI_KEY257='chuni-bingo-ui257';

const BINGO_PRESETS257=[
 {id:'smart',label:'智能综合',short:'智能',desc:'消倒挂 · 补寸 · 推 AJ · 推 Rating · 新曲开荒'},
 {id:'sss',label:'推鸟专图 (SSS)',short:'推鸟',desc:'目标 SSS (1,007,500)，优先鸟寸与潜力谱面'},
 {id:'sssp',label:'推鸟加专图 (SSS+)',short:'推鸟加',desc:'目标 SSS+ (1,009,000)，优先已鸟未鸟加与鸟加寸'},
 {id:'aj',label:'推 AJ 专图',short:'推AJ',desc:'目标 ALL JUSTICE，优先已 FC 或高分未 AJ 谱面'},
 {id:'ajc',label:'推理论值专图 (AJC)',short:'推理论',desc:'目标 1,010,000 理论值，优先高精度 AJ 冲刺'},
 {id:'op',label:'推 OP 值专图',short:'推OP',desc:'按同曲净增 OP 自动定阶梯目标，支持消倒挂/开荒/尾差'},
 {id:'rating',label:'推 Rating / B50 专图',short:'推RT',desc:'按当前定数版本挑选可入榜或抬升 B30 / N20 谱面'},
 {id:'cun',label:'补寸攻坚专图',short:'补寸',desc:'专抓鸟寸 (100.7w+) / 鸟加寸 (100.85w+) 跨档遗憾'},
 {id:'mid',label:'13+～14 进阶突破',short:'13+~14',desc:'定数 13.5–14.4 进阶冲鸟加'},
 {id:'boss',label:'14+～15+ 魔王攻坚',short:'魔王',desc:'定数 14.5+ 高难魔王攻坚推鸟'},
 {id:'fun',label:'趣味整活出勤',short:'整活',desc:'趣味出勤打卡任务（可纯手动勾选）'},
 {id:'blank',label:'空白自定义',short:'自定义',desc:'空白棋盘，自由逐格绑定谱面或文字目标'}
];

const BINGO_OP_FOCUS257=[
 {id:'balanced',label:'综合净增'},
 {id:'unplayed',label:'开荒 & 消倒挂'},
 {id:'tail',label:'高分尾差 & AJ'},
 {id:'inversion',label:'专消 OP 倒挂'}
];

const BINGO_DIFF_META257=[
 {idx:0,short:'BAS',cn:'绿',color:'#39ab6d'},
 {idx:1,short:'ADV',cn:'黄',color:'#e9a82d'},
 {idx:2,short:'EXP',cn:'红',color:'#e65a67'},
 {idx:3,short:'MAS',cn:'紫',color:'#9b50cd'},
 {idx:4,short:'ULT',cn:'黑',color:'#272530'},
 {idx:5,short:'WE',cn:'',color:'#0ea5e9'}
];

const BINGO_CONST_QUICK257=[
 {label:'不限',min:'',max:''},
 {label:'12–13+',min:'12.0',max:'13.9'},
 {label:'13+–14',min:'13.5',max:'14.4'},
 {label:'14–14+',min:'14.0',max:'14.9'},
 {label:'14+–15+',min:'14.5',max:'16.0'}
];

const BINGO_FUN_PROMPTS257=[
 '单日出勤不打重复曲','随机抽曲一发入魂 SSS','玩一首 WORLD\'S END','换上新称号出勤',
 '打一首东方 Project 紫谱','打一首 V 家曲目达成 FC','挑战一首未游玩 14 级','用镜像选项试打一首老歌',
 '补一个低难度 OP 倒挂','单曲压线名刀过档','AJ 一首 12+ 以上曲目','挑战 BPM ≥ 220 高速曲',
 '打一首彩绿系列曲目','打一首音击舞萌联动曲','尝试一把 13+ 红谱','补齐 1 个鸟寸/鸟加寸遗憾',
 '打一首新曲池 (N20) 曲目','联机/拼机达成 FULL CHAIN','练习 1 首纵连/交互配置曲','打一首 1500+ 物量耐力曲',
 '重温入坑最爱的歌','收一首 11+ 以上理论值','刷新任意 1 张 B50 分数','单日连续 3 曲无 Miss',
 '打一首早期经典老歌','尝试 1 首没打过的黑谱 (ULT)','一发入魂 13+ 全连','录一段出勤手元或成绩留念'
];

function defaultBingoConfig257(){
 return {
  diffs:[2,3,4],
  minConst:'',
  maxConst:'',
  playStatus:'all',
  genres:[],
  genreMode:'include',
  version:'all',
  excludeCleared:true,
  uniqueSongs:true,
  excludeLocked:true,
  includeDeleted:false,
  keepLockedOnReroll:true,
  centerMode:'ace',
  opFocus:'balanced'
 };
}

function normalizeBingoConfig257(raw){
 const def=defaultBingoConfig257();
 if(!raw||typeof raw!=='object')return def;
 const diffs=Array.isArray(raw.diffs)?[...new Set(raw.diffs.map(Number).filter(d=>Number.isInteger(d)&&d>=0&&d<=5))].sort((a,b)=>a-b):def.diffs;
 const numStr=v=>{if(v===''||v==null)return '';const n=Number(v);return Number.isFinite(n)&&n>=1&&n<=17?String(Math.round(n*10)/10):'';};
 return {
  diffs:diffs.length?diffs:def.diffs,
  minConst:numStr(raw.minConst),
  maxConst:numStr(raw.maxConst),
  playStatus:['all','played','unplayed','below_sss','sss_not_sssp','fc_not_aj'].includes(raw.playStatus)?raw.playStatus:'all',
  genres:Array.isArray(raw.genres)?[...new Set(raw.genres.map(String).filter(Boolean))]:[],
  genreMode:raw.genreMode==='exclude'?'exclude':'include',
  version:raw.version?String(raw.version):'all',
  excludeCleared:raw.excludeCleared!==false,
  uniqueSongs:raw.uniqueSongs!==false,
  excludeLocked:raw.excludeLocked!==false,
  includeDeleted:Boolean(raw.includeDeleted),
  keepLockedOnReroll:raw.keepLockedOnReroll!==false,
  centerMode:['ace','free','normal'].includes(raw.centerMode)?raw.centerMode:'ace',
  opFocus:['balanced','unplayed','tail','inversion'].includes(raw.opFocus)?raw.opFocus:'balanced'
 };
}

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
let bingoBlacklist257=null;
let bingoSlots257=null;
let bingoSelectedIdx257=null;
let bingoEditingIdx151=null;
let bingoUi257={filtersOpen:false,expanded:false,showBlacklist:false,showSlots:false};

function loadBingoUi257(){
 try{
  const saved=JSON.parse(localStorage.getItem(BINGO_UI_KEY257)||'null');
  if(saved&&typeof saved==='object')bingoUi257={...bingoUi257,...saved};
 }catch{}
}
function saveBingoUi257(){
 try{localStorage.setItem(BINGO_UI_KEY257,JSON.stringify(bingoUi257));}catch{}
}
loadBingoUi257();

function loadBingoBlacklist257(){
 if(bingoBlacklist257)return bingoBlacklist257;
 try{
  const saved=JSON.parse(localStorage.getItem(BINGO_BLACKLIST_KEY257)||'[]');
  if(Array.isArray(saved)){
   bingoBlacklist257=saved.filter(x=>x&&Number.isInteger(Number(x.songId))).map(x=>({
    key:x.diff!=null?`${Number(x.songId)}:${Number(x.diff)}`:`song:${Number(x.songId)}`,
    songId:Number(x.songId),
    diff:x.diff==null?null:Number(x.diff),
    title:String(x.title||`#${x.songId}`),
    level:x.level||'',
    constant:Number.isFinite(Number(x.constant))?Number(x.constant):null
   }));
   return bingoBlacklist257;
  }
 }catch{}
 bingoBlacklist257=[];
 return bingoBlacklist257;
}
function saveBingoBlacklist257(){
 try{localStorage.setItem(BINGO_BLACKLIST_KEY257,JSON.stringify(loadBingoBlacklist257()));}catch{}
}
function isRowBlacklisted257(r,bl){
 if(!r||!bl||!bl.length)return false;
 const sid=Number(r.id),di=Number(r.level_index);
 return bl.some(x=>x.songId===sid&&(x.diff===null||x.diff===di));
}
function addBingoBlacklist257(entry){
 const list=loadBingoBlacklist257();
 const sid=Number(entry.songId),di=entry.diff==null?null:Number(entry.diff);
 if(!Number.isInteger(sid))return false;
 const key=di!=null?`${sid}:${di}`:`song:${sid}`;
 if(list.some(x=>x.key===key||(x.songId===sid&&x.diff===null)))return false;
 list.unshift({key,songId:sid,diff:di,title:String(entry.title||`#${sid}`),level:entry.level||'',constant:Number.isFinite(Number(entry.constant))?Number(entry.constant):null});
 if(list.length>200)list.length=200;
 saveBingoBlacklist257();
 return true;
}
function removeBingoBlacklist257(key){
 const list=loadBingoBlacklist257();
 const idx=list.findIndex(x=>x.key===key);
 if(idx>=0){list.splice(idx,1);saveBingoBlacklist257();return true;}
 return false;
}

function loadBingoSlots257(){
 if(bingoSlots257)return bingoSlots257;
 try{
  const saved=JSON.parse(localStorage.getItem(BINGO_SLOTS_KEY257)||'[]');
  if(Array.isArray(saved)){bingoSlots257=saved.slice(0,6);return bingoSlots257;}
 }catch{}
 bingoSlots257=[];
 return bingoSlots257;
}
function saveBingoSlots257(){
 try{localStorage.setItem(BINGO_SLOTS_KEY257,JSON.stringify(loadBingoSlots257().slice(0,6)));}catch{}
}

function bingoRankText257(score){return Number.isInteger(score)?gradeLabel(score,''):'';}
function bingoLampShort257(lamp){
 if(lamp==='alljusticecritical')return 'AJC';
 if(lamp==='alljustice')return 'AJ';
 if(lamp==='fullcombo')return 'FC';
 return '';
}
function bingoTargetShort257(cell){
 if(!cell)return '';
 const t=cell.targetType||'score';
 if(t==='free')return '自由打卡';
 if(t==='ajc')return '理论 AJC';
 if(t==='99aj')return '99AJ';
 if(t==='aj')return '达成 AJ';
 if(t==='fc')return '达成 FC';
 if(t==='op'){
  const opStr=Number.isFinite(Number(cell.targetOp))?Number(cell.targetOp).toFixed(2):'';
  return opStr?`OP ${opStr}`:'提升 OP';
 }
 const sc=Number(cell.targetScore||1007500);
 if(sc===1010000)return '理论 AJC';
 if(sc===1009000)return '鸟加 SSS+';
 if(sc===1007500)return '推鸟 SSS';
 if(sc===1005000)return 'SS+ 100.5w';
 if(sc===1000000)return 'SS 100w';
 if(sc===975000)return 'S 97.5w';
 return sc.toLocaleString();
}
function bingoTargetCompact257(cell){
 if(!cell)return '';
 const t=cell.targetType||'score';
 if(t==='free')return 'FREE';
 if(t==='ajc')return 'AJC';
 if(t==='99aj')return '99AJ';
 if(t==='aj')return 'AJ';
 if(t==='fc')return 'FC';
 if(t==='op')return Number.isFinite(Number(cell.targetOp))?`OP ${Number(cell.targetOp).toFixed(1)}`:'OP';
 const sc=Number(cell.targetScore||1007500);
 if(sc===1010000)return 'AJC';
 if(sc===1009000)return 'SSS+';
 if(sc===1007500)return 'SSS';
 if(sc===1005000)return 'SS+';
 if(sc===1000000)return 'SS';
 if(sc===975000)return 'S';
 return `${(sc/10000).toFixed(1)}w`;
}
function bingoTargetText257(type,score,targetOp){
 if(type==='free')return '自由打卡';
 if(type==='ajc')return 'AJC 理论值';
 if(type==='99aj')return '99AJ (1,009,900+)';
 if(type==='aj')return '达成 AJ';
 if(type==='fc')return '达成 FC';
 if(type==='op'){
  const s=Number.isFinite(Number(targetOp))?Number(targetOp).toFixed(2):'';
  return s?`OP ≥ ${s}`:'提升 OP';
 }
 const sc=Number(score||1007500);
 const rk=sc===1009000?'SSS+ (1,009,000)':sc===1007500?'SSS (1,007,500)':sc===1005000?'SS+ (1,005,000)':sc===1000000?'SS (1,000,000)':`达到 ${sc.toLocaleString()}`;
 return rk;
}

function buildSongOpContext257(allRows){
 const bestOpBySong=new Map();
 const maxOpBySong=new Map();
 const list=Array.isArray(allRows)?allRows:[];
 for(const r of list){
  if(!r||r.deleted||r.opLocked||r.level_index<0||r.level_index>4)continue;
  const sid=Number(r.id);
  const cMax=Number.isFinite(r.maxOp)?r.maxOp:(chartMaxOp(r.constant)??0);
  if(cMax>(maxOpBySong.get(sid)||0))maxOpBySong.set(sid,cMax);
  const cur=Number.isFinite(r.op)&&r.op>0?r.op:0;
  if(cur>(bestOpBySong.get(sid)||0))bestOpBySong.set(sid,cur);
 }
 let totalMaxOp=0;
 for(const v of maxOpBySong.values())totalMaxOp+=v;
 return {bestOpBySong,maxOpBySong,totalMaxOp};
}

function projectChartOp257(constant,targetType,targetScore,targetOp,liveRow){
 if(!Number.isFinite(constant)||typeof power!=='function')return null;
 const curScore=liveRow&&liveRow.played&&Number.isInteger(liveRow.score)?liveRow.score:0;
 const curLamp=liveRow?.full_combo||'';
 if(targetType==='op'&&Number.isFinite(Number(targetOp)))return Math.min(chartMaxOp(constant),Number(targetOp));
 if(targetType==='ajc')return power(constant,1010000,'alljusticecritical');
 if(targetType==='99aj')return power(constant,Math.max(curScore,1009900),'alljustice');
 if(targetType==='aj')return power(constant,Math.max(curScore,Number(targetScore)||1007500),'alljustice');
 if(targetType==='fc'){
  const lamp=['alljustice','alljusticecritical'].includes(curLamp)?curLamp:'fullcombo';
  return power(constant,Math.max(curScore,Number(targetScore)||1007500),lamp);
 }
 const sc=Math.max(curScore,Number(targetScore)||1007500);
 const lamp=sc===1010000?'alljusticecritical':curLamp;
 return power(constant,sc,lamp);
}

function evaluateBingoCell151(cell,rowMap,opCtx=null){
 const core=A();
 const live=cell.songId!=null&&cell.diff!=null?(rowMap.get(`${cell.songId}:${cell.diff}`)||(typeof core?.resolvePlayerChartScore==='function'?core.resolvePlayerChartScore(cell.songId,cell.diff):null)):null;
 const played=Boolean(live&&live.played&&Number.isInteger(live.score));
 const curScore=played?live.score:null;
 const curLamp=played?(live.full_combo||''):'';
 const curRank=played?bingoRankText257(curScore):'';
 const curLampShort=played?bingoLampShort257(curLamp):'';
 const cNum=Number.isFinite(live?.constant)?live.constant:(Number.isFinite(Number(cell.constant))?Number(cell.constant):null);
 const curOp=played&&Number.isFinite(live?.op)?live.op:(played&&cNum!=null&&typeof power==='function'?power(cNum,curScore,curLamp):0);
 const t=cell.targetType||(cell.songId!=null?'score':'free');

 let auto=false,autoLabel='',gapText='';
 if(cell.songId!=null&&cell.diff!=null&&played){
  if(t==='ajc'){
   auto=curScore===1010000||curLamp==='alljusticecritical';
   autoLabel='AJC';
   if(!auto)gapText=`差 ${(1010000-curScore).toLocaleString()} 分`;
  }else if(t==='99aj'){
   auto=['alljustice','alljusticecritical'].includes(curLamp)&&curScore>=1009900;
   autoLabel='99AJ';
   if(!auto){
    const parts=[];
    if(!['alljustice','alljusticecritical'].includes(curLamp))parts.push('未 AJ');
    if(curScore<1009900)parts.push(`差 ${(1009900-curScore).toLocaleString()} 分`);
    gapText=parts.join(' · ');
   }
  }else if(t==='aj'){
   auto=['alljustice','alljusticecritical'].includes(curLamp);
   autoLabel='AJ';
   if(!auto)gapText=curLamp==='fullcombo'?'已 FC · 差零 Attack':'差零 Attack & Miss';
  }else if(t==='fc'){
   auto=['fullcombo','alljustice','alljusticecritical'].includes(curLamp);
   autoLabel='FC';
   if(!auto)gapText='差零 Miss';
  }else if(t==='op'){
   const reqOp=Number(cell.targetOp||0);
   auto=reqOp>0&&curOp+1e-6>=reqOp;
   autoLabel='OP 达标';
   if(!auto&&reqOp>0)gapText=`差 ${(reqOp-curOp).toFixed(2)} OP`;
  }else if(t==='score'){
   const minScore=Number(cell.targetScore||1007500);
   auto=curScore>=minScore;
   autoLabel=curScore>=1010000?'AJC':curScore>=1009000?'SSS+':curScore>=1007500?'SSS':bingoRankText257(curScore)||'达标';
   if(!auto)gapText=`差 ${(minScore-curScore).toLocaleString()} 分`;
  }
 }else if(cell.songId!=null&&cell.diff!=null&&!played){
  gapText='未游玩';
 }

 // Compute realistic net OP gain for the song (accounting for per-song highest OP rule)
 let opGain=null;
 if(cell.songId!=null&&cell.diff!=null&&cell.diff>=0&&cell.diff<=4&&cNum!=null&&t!=='free'){
  const projOp=projectChartOp257(cNum,t,cell.targetScore,cell.targetOp,live);
  if(Number.isFinite(projOp)){
   const songBest=opCtx?.bestOpBySong?.get(Number(cell.songId))??curOp;
   opGain=Math.max(0,projOp-songBest);
  }
 }

 const cleared=Boolean(auto||cell.manualDone);
 const label=auto?autoLabel:(cell.manualDone?'已打卡':'');
 return {
  cleared,auto,manual:Boolean(cell.manualDone),label,live,played,
  curScore,curLamp,curLampShort,curRank,curOp,gapText,opGain,
  curScoreText:played?`${curScore.toLocaleString()}${curRank?' '+curRank:''}${curLampShort?' '+curLampShort:''}`:'未游玩'
 };
}

function getBingoCandidatePool257(cfgRaw,preset='smart'){
 const cfg=normalizeBingoConfig257(cfgRaw);
 const bl=loadBingoBlacklist257();
 const rawRows=Array.isArray(rows)?rows:[];
 const diffSet=new Set(cfg.diffs);
 const noWePreset=preset==='op'||preset==='rating';
 let minC=cfg.minConst!==''?Number(cfg.minConst):null;
 let maxC=cfg.maxConst!==''?Number(cfg.maxConst):null;
 if(minC==null&&maxC==null){
  if(preset==='mid'){minC=13.5;maxC=14.4;}
  else if(preset==='boss'){minC=14.5;maxC=16.0;}
 }
 if(minC!=null&&maxC!=null&&minC>maxC)[minC,maxC]=[maxC,minC];

 const genreSet=new Set(cfg.genres);
 let newVerSet=null;
 if(cfg.version==='new20'&&typeof ratingScope==='function'){
  const sc=ratingScope(typeof libraryRegion==='string'?libraryRegion:'cn',typeof constantVersion!=='undefined'?constantVersion:24527);
  newVerSet=new Set(sc.newVersions||[]);
 }
 const exactVer=cfg.version!=='all'&&cfg.version!=='new20'?Number(cfg.version):null;

 const out=[];
 for(const r of rawRows){
  if(!r||r.unmatched)continue;
  if(!cfg.includeDeleted&&r.deleted)continue;
  if(cfg.excludeLocked&&r.opLocked)continue;
  if(!diffSet.has(r.level_index))continue;
  if(noWePreset&&r.level_index===5)continue;
  if(r.level_index<5){
   if(!Number.isFinite(r.constant))continue;
   if(minC!=null&&r.constant<minC-1e-6)continue;
   if(maxC!=null&&r.constant>maxC+1e-6)continue;
  }else if(minC!=null||maxC!=null){
   continue; // WE charts have no standard constant when user specifies a constant range
  }
  if(genreSet.size){
   const gKey=typeof normalizeGenreKey108==='function'?normalizeGenreKey108(r.genre):String(r.genre||'');
   const hit=genreSet.has(gKey);
   if(cfg.genreMode==='include'&&!hit)continue;
   if(cfg.genreMode==='exclude'&&hit)continue;
  }
  if(newVerSet){
   const pv=typeof ratingPoolVersion127==='function'?ratingPoolVersion127(r):(r.chartVersion??r.version);
   if(!newVerSet.has(pv))continue;
  }else if(exactVer!=null&&Number.isFinite(exactVer)){
   const sv=Number(r.songVersion??r.version);
   if(sv!==exactVer)continue;
  }
  const played=Boolean(r.played&&Number.isInteger(r.score));
  if(cfg.playStatus==='played'&&!played)continue;
  if(cfg.playStatus==='unplayed'&&played)continue;
  if(cfg.playStatus==='below_sss'&&played&&r.score>=1007500)continue;
  if(cfg.playStatus==='sss_not_sssp'&&(!played||r.score<1007500||r.score>=1009000))continue;
  if(cfg.playStatus==='fc_not_aj'&&(!played||r.full_combo!=='fullcombo'))continue;
  if(isRowBlacklisted257(r,bl))continue;
  out.push(r);
 }
 return out;
}

function buildOpTargetSpec257(r,opCtx,invMap){
 const sid=Number(r.id);
 const songBest=opCtx.bestOpBySong.get(sid)||0;
 const chartMax=Number.isFinite(r.maxOp)?r.maxOp:(chartMaxOp(r.constant)??0);
 if(!Number.isFinite(r.constant)||chartMax<=songBest+0.005)return null;
 const played=Boolean(r.played&&Number.isInteger(r.score));
 const sc=played?r.score:0;
 const lamp=played?(r.full_combo||''):'';
 const inv=invMap?.get(sid);

 if(inv&&inv.highChart&&inv.highChart.level_index===r.level_index&&inv.lowOP>0){
  let reqScore=typeof scoreToReach==='function'?scoreToReach(r.constant,inv.lowOP+0.05,'op',lamp):null;
  if(reqScore!=null&&reqScore<=1009000){
   const niceScore=reqScore<=1005000?1005000:reqScore<=1007500?1007500:reqScore<=1009000?1009000:Math.min(1009500,Math.ceil(reqScore/500)*500);
   const proj=projectChartOp257(r.constant,'score',niceScore,null,r);
   if(Number.isFinite(proj)&&proj>songBest+0.005){
    return {type:'score',score:niceScore,tag:'消倒挂 +OP',opGain:proj-songBest,bucket:'inversion'};
   }
  }
  const ajProj=projectChartOp257(r.constant,'aj',1007500,null,r);
  if(Number.isFinite(ajProj)&&ajProj>songBest+0.005&&!['alljustice','alljusticecritical'].includes(lamp)){
   return {type:'aj',score:1007500,tag:'消倒挂 AJ',opGain:ajProj-songBest,bucket:'inversion'};
  }
 }

 if(!played||sc<1007500){
  const tgtScore=(!played&&r.constant>=15.0)?1005000:1007500;
  let proj=projectChartOp257(r.constant,'score',tgtScore,null,r);
  let useScore=tgtScore;
  if(Number.isFinite(proj)&&proj<=songBest+0.005){
   useScore=1009000;
   proj=projectChartOp257(r.constant,'score',useScore,null,r);
  }
  if(Number.isFinite(proj)&&proj>songBest+0.005){
   return {type:'score',score:useScore,tag:played?'补鸟 +OP':'开荒 +OP',opGain:proj-songBest,bucket:'unplayed'};
  }
 }
 if(sc<1009000){
  const proj=projectChartOp257(r.constant,'score',1009000,null,r);
  if(Number.isFinite(proj)&&proj>songBest+0.005){
   return {type:'score',score:1009000,tag:'鸟加 +OP',opGain:proj-songBest,bucket:'tail'};
  }
 }
 if(!['alljustice','alljusticecritical'].includes(lamp)){
  const proj=projectChartOp257(r.constant,'aj',Math.max(sc,1007500),null,r);
  if(Number.isFinite(proj)&&proj>songBest+0.005){
   return {type:'aj',score:Math.max(sc,1007500),tag:'AJ +OP',opGain:proj-songBest,bucket:'tail'};
  }
 }
 if(sc<1009900){
  const proj=projectChartOp257(r.constant,'99aj',1009900,null,r);
  if(Number.isFinite(proj)&&proj>songBest+0.005){
   return {type:'99aj',score:1009900,tag:'99AJ +OP',opGain:proj-songBest,bucket:'tail'};
  }
 }
 if(sc<1010000){
  const proj=projectChartOp257(r.constant,'ajc',1010000,null,r);
  if(Number.isFinite(proj)&&proj>songBest+0.005){
   return {type:'ajc',score:1010000,tag:'理论 +OP',opGain:proj-songBest,bucket:'tail'};
  }
 }
 return null;
}

function generateSmartBingo151(preset='smart',size=5,opts={}){
 const n=normalizeBingoSize151(size);
 const total=n*n;
 const centerIdx=bingoCenterIdx151(n);
 const cfg=normalizeBingoConfig257(opts.config);
 const excludeKeys=opts.excludeKeys instanceof Set?opts.excludeKeys:new Set();
 const preserveMap=opts.preserveMap instanceof Map?opts.preserveMap:new Map();

 const presetMeta=BINGO_PRESETS257.find(p=>p.id===preset)||BINGO_PRESETS257[0];
 const defaultTitle=`${presetMeta.label} ${n}×${n}`;

 if(preset==='blank'){
  const cells=Array.from({length:total},(_,i)=>{
   if(preserveMap.has(i))return {...preserveMap.get(i)};
   return {songId:null,diff:null,title:i===centerIdx&&cfg.centerMode==='free'?'★ 自由中心格':'点击编辑目标',targetType:'free',targetScore:1007500,tag:i===centerIdx?'中心格':'自定义',text:'自由打卡',manualDone:i===centerIdx&&cfg.centerMode==='free',locked:false};
  });
  return {title:opts.keepTitle||`我的出勤宾果 ${n}×${n}`,preset,size:n,config:cfg,cells};
 }

 if(preset==='fun'){
  const picked=shuffleArr151(BINGO_FUN_PROMPTS257);
  let pi=0;
  const cells=Array.from({length:total},(_,i)=>{
   if(preserveMap.has(i))return {...preserveMap.get(i)};
   if(i===centerIdx&&cfg.centerMode==='free'){
    return {songId:null,diff:null,title:'★ 今日出勤打卡成功 ★',targetType:'free',targetScore:1007500,tag:'FREE',text:'中心自由格',manualDone:true,locked:false};
   }
   const txt=picked[pi++]||`趣味任务 #${i+1}`;
   return {songId:null,diff:null,title:txt,targetType:'free',targetScore:1007500,tag:'出勤任务',text:'点击打卡',manualDone:false,locked:false};
  });
  return {title:opts.keepTitle||`趣味出勤宾果 ${n}×${n}`,preset,size:n,config:cfg,cells};
 }

 const all=getBingoCandidatePool257(cfg,preset);
 const opCtx=buildSongOpContext257(rows);
 const invMap=typeof lowerDiffHigherOPIndex146==='function'?lowerDiffHigherOPIndex146(rows):new Map();

 const usedKeys=new Set();
 const usedSongs=new Set();
 for(const c of preserveMap.values()){
  if(c.songId!=null&&c.diff!=null)usedKeys.add(`${c.songId}:${c.diff}`);
  if(c.songId!=null)usedSongs.add(Number(c.songId));
 }
 const reserveFreeCenter=centerIdx>=0&&cfg.centerMode==='free'&&!preserveMap.has(centerIdx);
 const needCount=total-preserveMap.size-(reserveFreeCenter?1:0);
 const generated=[];

 const makeCell=(r,spec)=>{
  const t=spec.type||'score';
  const sc=Number(spec.score||1007500);
  const tOp=spec.targetOp!=null?Number(spec.targetOp):null;
  let txt=spec.text||bingoTargetText257(t,sc,tOp);
  if(spec.rtGain!=null&&spec.rtGain>=0.01)txt=`${sc.toLocaleString()} (+${spec.rtGain.toFixed(2)} RT)`;
  return {
   songId:r.id,diff:r.level_index,title:r.title,jacket:r.jacket||r.id,
   level:r.level||'',constant:Number.isFinite(r.constant)?r.constant:null,
   targetType:t,targetScore:sc,targetOp:tOp,
   tag:spec.tag||'目标',text:txt,manualDone:false,locked:false
  };
 };

 const canUse=(r,allowDupSong=false)=>{
  if(!r||generated.length>=needCount)return false;
  const k=`${r.id}:${r.level_index}`;
  if(usedKeys.has(k))return false;
  if(cfg.uniqueSongs&&!allowDupSong&&usedSongs.has(Number(r.id)))return false;
  return true;
 };
 const commitCell=(r,spec,allowDupSong=false)=>{
  if(!canUse(r,allowDupSong))return false;
  usedKeys.add(`${r.id}:${r.level_index}`);
  usedSongs.add(Number(r.id));
  generated.push(makeCell(r,spec));
  return true;
 };

 // Pick from bucket preferring songs NOT in the previous batch
 const pickBucket=(pool,quota,builder,allowDupSong=false)=>{
  if(!pool.length||quota<=0||generated.length>=needCount)return 0;
  const fresh=shuffleArr151(pool.filter(r=>!excludeKeys.has(`${r.id}:${r.level_index}`)));
  const fallback=shuffleArr151(pool.filter(r=>excludeKeys.has(`${r.id}:${r.level_index}`)));
  let added=0;
  for(const r of [...fresh,...fallback]){
   if(added>=quota||generated.length>=needCount)break;
   if(!canUse(r,allowDupSong))continue;
   const spec=builder(r);
   if(spec&&commitCell(r,spec,allowDupSong))added++;
  }
  return added;
 };

 const isPlayed=r=>Boolean(r.played&&Number.isInteger(r.score));
 const isAj=r=>isPlayed(r)&&['alljustice','alljusticecritical'].includes(r.full_combo);
 const isAjc=r=>isPlayed(r)&&(r.score===1010000||r.full_combo==='alljusticecritical');

 if(preset==='sss'){
  const base=cfg.excludeCleared?all.filter(r=>!(isPlayed(r)&&r.score>=1007500)):all;
  const b1=base.filter(r=>isPlayed(r)&&r.score>=1006000&&r.score<1007500);
  const b2=base.filter(r=>isPlayed(r)&&r.score>=1000000&&r.score<1006000);
  const b3=base.filter(r=>!isPlayed(r)||r.score<1000000);
  pickBucket(b1,Math.ceil(needCount*0.45),()=>({type:'score',score:1007500,tag:'鸟寸冲刺'}));
  pickBucket(b2,Math.ceil(needCount*0.35),()=>({type:'score',score:1007500,tag:'冲鸟 SSS'}));
  pickBucket(b3,needCount-generated.length,r=>({type:'score',score:1007500,tag:isPlayed(r)?'推鸟 SSS':'新曲冲鸟'}));
  pickBucket(base,needCount-generated.length,()=>({type:'score',score:1007500,tag:'推鸟 SSS'}));
 }else if(preset==='sssp'){
  const base=cfg.excludeCleared?all.filter(r=>!(isPlayed(r)&&r.score>=1009000)):all;
  const b1=base.filter(r=>isPlayed(r)&&r.score>=1008200&&r.score<1009000);
  const b2=base.filter(r=>isPlayed(r)&&r.score>=1007500&&r.score<1008200);
  const b3=base.filter(r=>isPlayed(r)&&r.score>=1005000&&r.score<1007500);
  pickBucket(b1,Math.ceil(needCount*0.45),()=>({type:'score',score:1009000,tag:'鸟加寸'}));
  pickBucket(b2,Math.ceil(needCount*0.35),()=>({type:'score',score:1009000,tag:'冲鸟加'}));
  pickBucket(b3,needCount-generated.length,()=>({type:'score',score:1009000,tag:'跨档鸟加'}));
  pickBucket(base,needCount-generated.length,()=>({type:'score',score:1009000,tag:'推 SSS+'}));
 }else if(preset==='aj'){
  const base=cfg.excludeCleared?all.filter(r=>!isAj(r)):all;
  const b1=base.filter(r=>isPlayed(r)&&r.full_combo==='fullcombo'&&r.score>=1007500);
  const b2=base.filter(r=>isPlayed(r)&&r.score>=1009000&&!isAj(r));
  const b3=base.filter(r=>isPlayed(r)&&(r.full_combo==='fullcombo'||r.score>=1007500));
  pickBucket(b1,Math.ceil(needCount*0.45),()=>({type:'aj',score:1007500,tag:'FC → AJ'}));
  pickBucket(b2,Math.ceil(needCount*0.35),()=>({type:'aj',score:1009000,tag:'鸟加冲 AJ'}));
  pickBucket(b3,needCount-generated.length,()=>({type:'aj',score:1007500,tag:'冲刺 AJ'}));
  pickBucket(base,needCount-generated.length,()=>({type:'aj',score:1007500,tag:'推 AJ'}));
 }else if(preset==='ajc'){
  const base=cfg.excludeCleared?all.filter(r=>!isAjc(r)):all;
  const b1=base.filter(r=>isAj(r)&&r.score>=1009800&&!isAjc(r));
  const b2=base.filter(r=>isAj(r)&&!isAjc(r));
  const b3=base.filter(r=>isPlayed(r)&&r.score>=1009000&&!isAjc(r));
  pickBucket(b1,Math.ceil(needCount*0.45),()=>({type:'ajc',score:1010000,tag:'收理论值'}));
  pickBucket(b2,Math.ceil(needCount*0.35),()=>({type:'ajc',score:1010000,tag:'AJ → AJC'}));
  pickBucket(b3,needCount-generated.length,()=>({type:'ajc',score:1010000,tag:'冲理论值'}));
  pickBucket(base,needCount-generated.length,()=>({type:'ajc',score:1010000,tag:'理论挑战'}));
 }else if(preset==='op'){
  const scored=[];
  for(const r of all){
   const spec=buildOpTargetSpec257(r,opCtx,invMap);
   if(spec&&spec.opGain>=0.01)scored.push({r,spec});
  }
  const byGain=(a,b)=>b.spec.opGain-a.spec.opGain;
  const invs=scored.filter(x=>x.spec.bucket==='inversion').sort(byGain);
  const unps=scored.filter(x=>x.spec.bucket==='unplayed').sort(byGain);
  const tails=scored.filter(x=>x.spec.bucket==='tail').sort(byGain);
  const topSlice=(arr,mult=3)=>arr.slice(0,Math.max(needCount*mult,36)).map(x=>x.r);
  const specMap=new Map(scored.map(x=>[`${x.r.id}:${x.r.level_index}`,x.spec]));
  const getSpec=r=>specMap.get(`${r.id}:${r.level_index}`);

  if(cfg.opFocus==='inversion'){
   pickBucket(invs.map(x=>x.r),needCount,getSpec);
   pickBucket(topSlice(unps,2),needCount-generated.length,getSpec);
   pickBucket(topSlice(tails,2),needCount-generated.length,getSpec);
  }else if(cfg.opFocus==='unplayed'){
   pickBucket(invs.map(x=>x.r),Math.ceil(needCount*0.25),getSpec);
   pickBucket(topSlice(unps,3),needCount-generated.length,getSpec);
   pickBucket(topSlice(tails,2),needCount-generated.length,getSpec);
  }else if(cfg.opFocus==='tail'){
   pickBucket(topSlice(tails,3),needCount,getSpec);
   pickBucket(invs.map(x=>x.r),needCount-generated.length,getSpec);
   pickBucket(topSlice(unps,2),needCount-generated.length,getSpec);
  }else{
   // Balanced: mix inversions + unplayed/low-score + high-score tail/AJ/AJC
   pickBucket(invs.map(x=>x.r),Math.max(1,Math.round(needCount*0.20)),getSpec);
   pickBucket(topSlice(unps,3),Math.max(2,Math.round(needCount*0.35)),getSpec);
   pickBucket(topSlice(tails,3),Math.max(2,Math.round(needCount*0.45)),getSpec);
   pickBucket(topSlice(scored.sort(byGain),3),needCount-generated.length,getSpec);
  }
 }else if(preset==='rating'){
  const recs=typeof recommendRating==='function'?recommendRating(all,{region:typeof libraryRegion==='string'?libraryRegion:'cn',version:typeof constantVersion!=='undefined'?constantVersion:24527,limit:Math.max(48,needCount*3)}):[];
  pickBucket(recs,needCount,r=>({
   type:'score',score:r.targetScore||1007500,
   tag:r.group==='N20'?'N20 +RT':'B30 +RT',
   rtGain:Number.isFinite(r.singleGain)?r.singleGain:null
  }));
  // Graceful fallback if player has no scores yet
  if(generated.length<needCount){
   const fb=all.filter(r=>!(cfg.excludeCleared&&isPlayed(r)&&r.score>=1009000));
   pickBucket(fb,needCount-generated.length,r=>({type:'score',score:isPlayed(r)&&r.score>=1007500?1009000:1007500,tag:'推 Rating'}));
  }
 }else if(preset==='cun'){
  const tight=all.filter(r=>isPlayed(r)&&((r.score>=1008500&&r.score<1009000)||(r.score>=1007000&&r.score<1007500)||(r.score>=1004500&&r.score<1005000)));
  const near=all.filter(r=>isPlayed(r)&&((r.score>=1008000&&r.score<1008500)||(r.score>=1006500&&r.score<1007000)||(r.score>=999000&&r.score<1000000)));
  const cunSpec=r=>{
   if(r.score>=1008000&&r.score<1009000)return {type:'score',score:1009000,tag:'补鸟加寸'};
   if(r.score>=1006500&&r.score<1007500)return {type:'score',score:1007500,tag:'补鸟寸'};
   if(r.score>=1004000&&r.score<1005000)return {type:'score',score:1005000,tag:'补 SS+ 寸'};
   return {type:'score',score:1000000,tag:'补 SS 寸'};
  };
  pickBucket(tight,needCount,cunSpec);
  pickBucket(near,needCount-generated.length,cunSpec);
  const rest=all.filter(r=>isPlayed(r)&&r.score<1009000);
  pickBucket(rest,needCount-generated.length,r=>({type:'score',score:r.score>=1007500?1009000:1007500,tag:'冲刺跨档'}));
 }else if(preset==='mid'||preset==='boss'){
  const tgt=preset==='boss'?1007500:1009000;
  const base=cfg.excludeCleared?all.filter(r=>!(isPlayed(r)&&r.score>=tgt)):all;
  pickBucket(base,needCount,()=>({type:'score',score:tgt,tag:preset==='boss'?'魔王攻坚':'进阶突破'}));
 }else{
  // smart综合适配
  const qInv=Math.max(1,Math.round(needCount*0.16));
  const qCun=Math.max(2,Math.round(needCount*0.22));
  const qAj=Math.max(1,Math.round(needCount*0.20));
  const qRec=Math.max(2,Math.round(needCount*0.24));
  const poolKeys=new Set(all.map(r=>`${r.id}:${r.level_index}`));
  const invList=[...invMap.values()].map(info=>info.highChart).filter(h=>h&&poolKeys.has(`${h.id}:${h.level_index}`));
  pickBucket(invList,qInv,h=>({type:'score',score:Math.min(1009000,Math.max(1007500,(h.score||1005000)+1500)),tag:'消 OP 倒挂'}));
  const cuns=all.filter(r=>isPlayed(r)&&((r.score>=1008500&&r.score<1009000)||(r.score>=1007000&&r.score<1007500)));
  pickBucket(cuns,qCun,r=>({type:'score',score:r.score>=1008500?1009000:1007500,tag:'补寸跨档'}));
  const fcOnly=all.filter(r=>isPlayed(r)&&r.full_combo==='fullcombo'&&r.score>=1007500);
  pickBucket(fcOnly,qAj,()=>({type:'aj',score:1007500,tag:'FC → AJ'}));
  const recs=typeof recommendRating==='function'?recommendRating(all,{region:typeof libraryRegion==='string'?libraryRegion:'cn',version:typeof constantVersion!=='undefined'?constantVersion:24527,limit:36}):[];
  pickBucket(recs,qRec,r=>({type:'score',score:r.targetScore||1007500,tag:'推 Rating',rtGain:Number.isFinite(r.singleGain)?r.singleGain:null}));
  const rest=all.filter(r=>!isPlayed(r)||r.score<1009000);
  pickBucket(rest,needCount-generated.length,r=>({type:'score',score:isPlayed(r)&&r.score>=1007500?1009000:1007500,tag:isPlayed(r)?'冲刺高分':'新曲开荒'}));
  pickBucket(all,needCount-generated.length,()=>({type:'score',score:1007500,tag:'曲库挑战'}));
 }

 // Respect uniqueSongs and excludeCleared strictly; any unfilled slots become editable free cells.
 if(generated.length<needCount&&!cfg.uniqueSongs&&!cfg.excludeCleared&&all.length){
  const tgt=preset==='sssp'||preset==='mid'?1009000:1007500;
  const tType=preset==='aj'?'aj':preset==='ajc'?'ajc':'score';
  pickBucket(all,needCount-generated.length,()=>({type:tType,score:tgt,tag:presetMeta.short}),true);
 }

 const shuffledGen=shuffleArr151(generated);
 const finalCells=new Array(total);
 let gi=0;
 for(let i=0;i<total;i++){
  if(preserveMap.has(i)){
   finalCells[i]={...preserveMap.get(i)};
  }else if(i===centerIdx&&reserveFreeCenter){
   finalCells[i]={songId:null,diff:null,title:'★ FREE 自由中心格',targetType:'free',targetScore:1007500,tag:'FREE',text:'出勤即送',manualDone:true,locked:false};
  }else if(gi<shuffledGen.length){
   finalCells[i]=shuffledGen[gi++];
  }else{
   finalCells[i]={songId:null,diff:null,title:'自由目标 #'+(i+1),targetType:'free',targetScore:1007500,tag:'自由格',text:'点击编辑/打卡',manualDone:false,locked:false};
  }
 }

 if(centerIdx>=0&&cfg.centerMode==='ace'&&!preserveMap.has(centerIdx)&&finalCells[centerIdx]){
  let bestI=centerIdx,bestMetric=-1;
  finalCells.forEach((c,i)=>{
   if(preserveMap.has(i))return;
   const m=Number.isFinite(c.constant)?c.constant:-1;
   if(m>bestMetric){bestMetric=m;bestI=i;}
  });
  if(bestI!==centerIdx)[finalCells[centerIdx],finalCells[bestI]]=[finalCells[bestI],finalCells[centerIdx]];
  if(finalCells[centerIdx].songId!=null)finalCells[centerIdx].tag='★ 中心王牌';
 }

 return {
  title:opts.keepTitle||defaultTitle,
  preset,
  size:n,
  config:cfg,
  cells:finalCells
 };
}

function loadBingoState151(){
 if(bingoState151)return bingoState151;
 try{
  const saved=JSON.parse(localStorage.getItem(BINGO_STORE_KEY151)||'null');
  const sz=saved&&Array.isArray(saved.cells)?Math.round(Math.sqrt(saved.cells.length)):0;
  if(saved&&[3,4,5].includes(sz)&&saved.cells.length===sz*sz){
   saved.size=sz;
   if(!saved.preset)saved.preset='smart';
   saved.config=normalizeBingoConfig257(saved.config);
   saved.cells=saved.cells.map(c=>({...c,locked:Boolean(c.locked),manualDone:Boolean(c.manualDone)}));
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

function countActiveBingoFilters257(cfg){
 const c=normalizeBingoConfig257(cfg);
 let cnt=0;
 if(c.diffs.join(',')!=='2,3,4')cnt++;
 if(c.minConst!==''||c.maxConst!=='')cnt++;
 if(c.playStatus!=='all')cnt++;
 if(c.genres.length)cnt++;
 if(c.version!=='all')cnt++;
 if(!c.excludeCleared)cnt++;
 if(!c.uniqueSongs)cnt++;
 if(!c.excludeLocked)cnt++;
 if(c.includeDeleted)cnt++;
 if(c.centerMode!=='ace')cnt++;
 if(loadBingoBlacklist257().length)cnt++;
 return cnt;
}

function bingoRoundRect257(ctx,x,y,w,h,r){
 const rad=Math.min(r,w/2,h/2);
 ctx.beginPath();
 ctx.moveTo(x+rad,y);
 ctx.arcTo(x+w,y,x+w,y+h,rad);
 ctx.arcTo(x+w,y+h,x,y+h,rad);
 ctx.arcTo(x,y+h,x,y,rad);
 ctx.arcTo(x,y,x+w,y,rad);
 ctx.closePath();
}

function bingoWrapLines257(ctx,text,maxW,maxLines=2){
 const s=String(text||'');
 if(!s)return [''];
 const lines=[];
 let cur='';
 for(const ch of s){
  const next=cur+ch;
  if(ctx.measureText(next).width>maxW&&cur){
   lines.push(cur);
   if(lines.length>=maxLines){
    let last=lines[maxLines-1];
    while(last.length>1&&ctx.measureText(last+'…').width>maxW)last=last.slice(0,-1);
    lines[maxLines-1]=last+'…';
    return lines;
   }
   cur=ch;
  }else cur=next;
 }
 if(cur)lines.push(cur);
 return lines;
}

async function exportBingoPng151(){
 const core=A(),st=loadBingoState151();
 const n=normalizeBingoSize151(st.size||Math.round(Math.sqrt(st.cells.length)));
 const total=n*n,centerIdx=bingoCenterIdx151(n);
 const linesDef=getBingoLines151(n);
 const rowMap=new Map((Array.isArray(rows)?rows:[]).map(r=>[`${r.id}:${r.level_index}`,r]));
 const opCtx=buildSongOpContext257(rows);
 const evals=st.cells.map(c=>evaluateBingoCell151(c,rowMap,opCtx));
 const clearedCount=evals.filter(e=>e.cleared).length;
 const bingoLines=linesDef.filter(line=>line.every(i=>evals[i]?.cleared));
 const inBingoLine=new Set(bingoLines.flat());
 const remainOpGain=evals.reduce((sum,ev)=>sum+(!ev.cleared&&Number.isFinite(ev.opGain)?ev.opGain:0),0);

 const W=1600,pad=48,gap=n===3?22:n===4?18:15,headH=186,footH=74;
 const cellS=(W-pad*2-gap*(n-1))/n;
 const H=Math.round(headH+n*cellS+(n-1)*gap+footH);
 const cv=document.createElement('canvas');cv.width=W;cv.height=H;
 const ctx=cv.getContext('2d');
 const themeId=document.body?.dataset?.artTheme||'xvx';
 const tSpec=typeof shareExportThemeSpec108==='function'?shareExportThemeSpec108(themeId):null;

 // Background
 const bg=ctx.createLinearGradient(0,0,W,H);
 (tSpec?.bgStops||['#0f172a','#1e1b4b']).forEach((c,i,arr)=>bg.addColorStop(i/Math.max(1,arr.length-1),c));
 ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);

 // Subtle decorative top glow
 const glow=ctx.createRadialGradient(W*0.85,60,10,W*0.85,60,520);
 glow.addColorStop(0,'rgba(56,189,248,0.16)');
 glow.addColorStop(1,'rgba(56,189,248,0)');
 ctx.fillStyle=glow;ctx.fillRect(0,0,W,headH+200);

 // Load jackets
 const imgMap=new Map();
 await Promise.all([...new Set(st.cells.filter(c=>c.songId).map(c=>c.jacket||c.songId))].map(async id=>{
  const im=await loadImgClean151(`/jacket/${Number(id)}?v=90`);
  if(im)imgMap.set(id,im);
 }));

 // Header
 const pName=typeof profilePlayerName==='function'?profilePlayerName():'DeepChuni Player';
 const presetMeta=BINGO_PRESETS257.find(p=>p.id===st.preset);
 ctx.fillStyle=tSpec?.ink||'#f8fafc';
 ctx.font='900 46px "Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
 ctx.fillText(st.title||`CHUNITHM 出勤宾果 ${n}×${n}`,pad,76,W-pad*2-320);

 // Top-right KPI pill
 const pillW=310,pillH=84,pillX=W-pad-pillW,pillY=34;
 ctx.fillStyle=tSpec?.isDark?'rgba(15,23,42,0.72)':'rgba(255,255,255,0.82)';
 bingoRoundRect257(ctx,pillX,pillY,pillW,pillH,16);ctx.fill();
 ctx.strokeStyle=bingoLines.length?'#facc15':(tSpec?.sectionBorder||'rgba(148,163,184,0.45)');
 ctx.lineWidth=2;ctx.stroke();
 ctx.fillStyle=tSpec?.ink||'#0f172a';
 ctx.font='900 28px ui-monospace,Consolas,"PingFang SC",sans-serif';
 ctx.textAlign='center';
 ctx.fillText(`${clearedCount} / ${total} 格 · ${bingoLines.length} BINGO`,pillX+pillW/2,pillY+40);
 ctx.fillStyle=tSpec?.inkSub||'#64748b';
 ctx.font='700 16px "Segoe UI","PingFang SC",sans-serif';
 ctx.fillText(remainOpGain>=0.01?`剩余全清预计 +${remainOpGain.toFixed(2)} OP`:`${presetMeta?.short||'宾果'} · ${new Date().toLocaleDateString('zh-CN')}`,pillX+pillW/2,pillY+68);
 ctx.textAlign='left';

 // Subtitle strip
 ctx.fillStyle=tSpec?.inkSub||'#94a3b8';
 ctx.font='700 21px "Segoe UI","PingFang SC",sans-serif';
 const subParts=[pName,presetMeta?.label||'',`进度 ${Math.round(clearedCount/total*100)}%`,new Date().toLocaleDateString('zh-CN')].filter(Boolean);
 ctx.fillText(subParts.join('  ·  '),pad,122,W-pad*2-340);

 // Progress bar under header
 const barY=144,barW=W-pad*2,barH=12;
 ctx.fillStyle=tSpec?.isDark?'rgba(255,255,255,0.12)':'rgba(15,23,42,0.10)';
 bingoRoundRect257(ctx,pad,barY,barW,barH,6);ctx.fill();
 if(clearedCount>0){
  const progG=ctx.createLinearGradient(pad,0,pad+barW,0);
  progG.addColorStop(0,'#0ea5e9');progG.addColorStop(0.55,'#10b981');progG.addColorStop(1,'#facc15');
  ctx.fillStyle=progG;
  bingoRoundRect257(ctx,pad,barY,Math.max(12,barW*(clearedCount/total)),barH,6);ctx.fill();
 }

 // Draw cells
 const titleFont=n===3?26:n===4?21:18;
 const subFont=n===3?20:n===4?17:15;
 const metaFont=n===3?16:n===4?14:13;
 const centers=[];

 st.cells.forEach((cell,idx)=>{
  const col=idx%n,row=Math.floor(idx/n);
  const cx=pad+col*(cellS+gap),cy=headH+row*(cellS+gap);
  centers[idx]={x:cx+cellS/2,y:cy+cellS/2};
  const ev=evals[idx],isLine=inBingoLine.has(idx);
  const dCol=cell.diff!=null?((typeof COLORS!=='undefined'&&COLORS[cell.diff])||'#a855f7'):'#0ea5e9';
  const radius=n===3?20:16;

  ctx.save();
  bingoRoundRect257(ctx,cx,cy,cellS,cellS,radius);
  ctx.clip();

  ctx.fillStyle='#0f172a';
  ctx.fillRect(cx,cy,cellS,cellS);

  const im=cell.songId?imgMap.get(cell.jacket||cell.songId):null;
  if(im){
   ctx.save();ctx.globalAlpha=ev.cleared?0.40:0.86;
   ctx.drawImage(im,cx,cy,cellS,cellS);
   ctx.restore();
  }

  // Top difficulty strip
  ctx.fillStyle=dCol;
  ctx.fillRect(cx,cy,cellS,n===3?10:8);

  // Readability gradient
  const mask=ctx.createLinearGradient(0,cy+cellS*0.28,0,cy+cellS);
  mask.addColorStop(0,'rgba(8,12,24,0.18)');
  mask.addColorStop(0.55,'rgba(8,12,24,0.58)');
  mask.addColorStop(1,'rgba(8,12,24,0.95)');
  ctx.fillStyle=mask;ctx.fillRect(cx,cy,cellS,cellS);

  // Top-left tag pill
  const tagTxt=String(cell.tag||'目标').slice(0,9);
  ctx.font=`800 ${metaFont}px "Segoe UI","PingFang SC",sans-serif`;
  const tagW=Math.min(cellS*0.58,ctx.measureText(tagTxt).width+18);
  ctx.fillStyle=idx===centerIdx&&st.config?.centerMode!=='normal'?'#db2777':'rgba(15,23,42,0.86)';
  bingoRoundRect257(ctx,cx+10,cy+15,tagW,metaFont+12,7);ctx.fill();
  ctx.fillStyle='#fde047';
  ctx.fillText(tagTxt,cx+19,cy+15+metaFont+2,tagW-14);

  // Top-right diff+const badge
  if(cell.diff!=null){
   const dLbl=`${core.DIFF_SHORT[cell.diff]||''}${cell.constant!=null?' '+Number(cell.constant).toFixed(1):(cell.level?' '+cell.level:'')}`;
   ctx.font=`800 ${metaFont}px ui-monospace,Consolas,sans-serif`;
   const dw=ctx.measureText(dLbl).width+14;
   ctx.fillStyle=dCol;
   bingoRoundRect257(ctx,cx+cellS-dw-10,cy+15,dw,metaFont+12,7);ctx.fill();
   ctx.fillStyle='#ffffff';
   ctx.fillText(dLbl,cx+cellS-dw-3,cy+15+metaFont+2);
  }

  // Bottom text block: 2-line title + target + current score/OP
  const footPad=12;
  const hasFootInfo=Boolean(ev.played||Number.isFinite(ev.opGain)&&ev.opGain>=0.01);
  const footY=cy+cellS-footPad;
  const targetY=hasFootInfo?footY-(metaFont+7):footY;
  const titleLines=bingoWrapLines257(ctx,cell.title||'',cellS-24,2);
  ctx.font=`800 ${titleFont}px "Segoe UI","PingFang SC","Microsoft YaHei",sans-serif`;
  const lineH=titleFont+4;
  const titleBaseY=targetY-subFont-8-(titleLines.length-1)*lineH;

  ctx.fillStyle='#ffffff';
  titleLines.forEach((ln,li)=>{
   ctx.fillText(ln,cx+12,titleBaseY+li*lineH,cellS-24);
  });

  ctx.fillStyle='#7dd3fc';
  ctx.font=`800 ${subFont}px "Segoe UI","PingFang SC",sans-serif`;
  ctx.fillText(bingoTargetShort257(cell),cx+12,targetY,cellS-24);

  if(hasFootInfo){
   const extraParts=[];
   if(ev.played)extraParts.push(`${ev.curScore.toLocaleString()}${ev.curLampShort?' '+ev.curLampShort:''}`);
   if(!ev.cleared&&Number.isFinite(ev.opGain)&&ev.opGain>=0.01)extraParts.push(`+${ev.opGain.toFixed(2)} OP`);
   ctx.fillStyle='#cbd5e1';
   ctx.font=`700 ${metaFont}px ui-monospace,Consolas,"PingFang SC",sans-serif`;
   ctx.fillText(extraParts.join(' · '),cx+12,footY,cellS-24);
  }

  if(ev.cleared){
   ctx.save();
   ctx.translate(cx+cellS/2,cy+cellS*0.44);
   ctx.rotate(-0.20);
   const sw=n===3?186:n===4?162:144,sh=n===3?56:46;
   ctx.fillStyle=ev.auto?'rgba(6,78,59,0.92)':'rgba(12,74,110,0.92)';
   ctx.strokeStyle=ev.auto?'#34d399':'#38bdf8';
   ctx.lineWidth=4;
   bingoRoundRect257(ctx,-sw/2,-sh/2,sw,sh,10);ctx.fill();ctx.stroke();
   ctx.fillStyle=ev.auto?'#a7f3d0':'#bae6fd';
   ctx.font=`900 ${n===3?26:21}px ui-monospace,Consolas,"PingFang SC",sans-serif`;
   ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.fillText(ev.label||'CLEARED',0,1);
   ctx.restore();
  }
  ctx.restore();

  // Outer border
  bingoRoundRect257(ctx,cx,cy,cellS,cellS,radius);
  ctx.strokeStyle=isLine?'#facc15':ev.cleared?'#10b981':(idx===centerIdx&&st.config?.centerMode!=='normal'?'#ec4899':'rgba(148,163,184,0.45)');
  ctx.lineWidth=isLine?5.5:ev.cleared?3.5:2;
  ctx.stroke();
 });

 // Draw golden BINGO line connectors on top
 if(bingoLines.length){
  ctx.save();
  ctx.lineCap='round';
  for(const line of bingoLines){
   const a=centers[line[0]],b=centers[line[line.length-1]];
   if(!a||!b)continue;
   ctx.strokeStyle='rgba(250,204,21,0.34)';
   ctx.lineWidth=14;
   ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
   ctx.strokeStyle='rgba(254,240,138,0.88)';
   ctx.lineWidth=4;
   ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
  }
  ctx.restore();
 }

 // Footer
 ctx.fillStyle=tSpec?.inkSub||'#94a3b8';
 ctx.font='700 18px "Segoe UI","PingFang SC",sans-serif';
 ctx.fillText(`DeepChuni 出勤宾果 ${n}×${n}  ·  deepchuni.xyz`,pad,H-26);
 core.downloadCanvasPng(cv,`DeepChuni_Bingo_${n}x${n}_${new Date().toISOString().slice(0,10)}.png`);
}

function renderBingoTab151(host){
 const core=A(),esc=core.esc,st=loadBingoState151();
 const cfg=st.config=normalizeBingoConfig257(st.config);
 const n=normalizeBingoSize151(st.size||Math.round(Math.sqrt(st.cells.length)));
 const total=n*n,centerIdx=bingoCenterIdx151(n);
 const linesDef=getBingoLines151(n);
 const rowMap=new Map((Array.isArray(rows)?rows:[]).map(r=>[`${r.id}:${r.level_index}`,r]));
 const opCtx=buildSongOpContext257(rows);
 const evals=st.cells.map(c=>evaluateBingoCell151(c,rowMap,opCtx));
 const clearedCount=evals.filter(e=>e.cleared).length;
 const bingoLines=linesDef.filter(line=>line.every(i=>evals[i]?.cleared));
 const tenpaiLines=linesDef.filter(line=>line.filter(i=>evals[i]?.cleared).length===n-1);
 const inBingoLine=new Set(bingoLines.flat());
 const lockedCount=st.cells.filter(c=>c.locked).length;
 const remainOpGain=evals.reduce((sum,ev)=>sum+(!ev.cleared&&Number.isFinite(ev.opGain)?ev.opGain:0),0);
 const remainOpPct=opCtx.totalMaxOp>0?(remainOpGain/opCtx.totalMaxOp)*100:0;

 const rawPool=getBingoCandidatePool257(cfg,st.preset||'smart');
 const isPlayedFn=r=>Boolean(r.played&&Number.isInteger(r.score));
 const pool=(()=>{
  if(!cfg.excludeCleared)return rawPool;
  if(st.preset==='sss'||st.preset==='boss')return rawPool.filter(r=>!(isPlayedFn(r)&&r.score>=1007500));
  if(st.preset==='sssp'||st.preset==='mid')return rawPool.filter(r=>!(isPlayedFn(r)&&r.score>=1009000));
  if(st.preset==='aj')return rawPool.filter(r=>!(isPlayedFn(r)&&['alljustice','alljusticecritical'].includes(r.full_combo)));
  if(st.preset==='ajc')return rawPool.filter(r=>!(isPlayedFn(r)&&(r.score===1010000||r.full_combo==='alljusticecritical')));
  return rawPool;
 })();
 const uniquePoolSongs=new Set(pool.map(r=>r.id)).size;
 const activeFilterCount=countActiveBingoFilters257(cfg);
 const blacklist=loadBingoBlacklist257();
 const slots=loadBingoSlots257();
 const presetMeta=BINGO_PRESETS257.find(p=>p.id===st.preset)||BINGO_PRESETS257[0];
 const isChartMode=st.preset!=='fun'&&st.preset!=='blank';

 // Sync wide/expanded class on parent dialog
 const parentDlg=host.closest('dialog.arcade-dialog151');
 if(parentDlg)parentDlg.classList.toggle('is-bingo-expanded257',Boolean(bingoUi257.expanded));

 const genres=typeof CANONICAL_GENRES108!=='undefined'?CANONICAL_GENRES108:[];
 const reg=typeof genreFilterRegion108==='function'?genreFilterRegion108():'cn';
 const versions=Array.isArray(catalog?.versions)?catalog.versions:[];

 const renderFiltersBody=()=>{
  if(!isChartMode){
   return `<div class="bg257-filter-note">当前为「${esc(presetMeta.label)}」模式。${n%2===1?`<label class="bg257-toggle"><input type="checkbox" id="bgFreeCenter257"${cfg.centerMode==='free'?' checked':''}><span>中心格设为 FREE 自由打卡</span></label>`:''}</div>`;
  }
  const poolLow=cfg.uniqueSongs?uniquePoolSongs<total:pool.length<total;
  const allClearedAlready=pool.length===0&&rawPool.length>0&&cfg.excludeCleared;
  return `
   <div class="bg257-pool-strip${poolLow?' is-warn':''}">
    <span>符合条件：<b>${pool.length}</b> 张谱面（${uniquePoolSongs} 曲）</span>
    ${allClearedAlready?`<small>当前筛选下全部 ${rawPool.length} 张谱面均已达标！取消勾选「排除已达成目标」可生成成就验收图</small>`:poolLow?`<small>不足 ${total} 格，剩余空位将自动补为自由打卡格，可放宽筛选或取消排除已达成</small>`:`<small>${esc(presetMeta.desc)}</small>`}
   </div>

   ${st.preset==='op'?`
   <div class="bg257-field">
    <div class="bg257-field-head"><span>推 OP 侧重方向</span><small>遵循同曲最高 OP 规则</small></div>
    <div class="bg257-chip-row">
     ${BINGO_OP_FOCUS257.map(f=>`<button type="button" class="bg257-chip${cfg.opFocus===f.id?' is-on':''}" data-bg-opfocus="${f.id}">${esc(f.label)}</button>`).join('')}
    </div>
   </div>`:''}

   <div class="bg257-field">
    <div class="bg257-field-head">
     <span>难度选择 / 排除</span>
     <div class="bg257-quick-links">
      <button type="button" data-bg-diff-q="3">仅紫</button>
      <button type="button" data-bg-diff-q="3,4">紫+黑</button>
      <button type="button" data-bg-diff-q="2,3,4">红紫黑</button>
      <button type="button" data-bg-diff-q="0,1,2,3,4">全普通</button>
     </div>
    </div>
    <div class="bg257-chip-row">
     ${BINGO_DIFF_META257.map(d=>{
      const on=cfg.diffs.includes(d.idx);
      const disabled=(st.preset==='op'||st.preset==='rating')&&d.idx===5;
      return `<button type="button" class="bg257-chip bg257-diff-chip${on&&!disabled?' is-on':''}${disabled?' is-disabled':''}" style="--dc:${d.color}" data-bg-diff="${d.idx}"${disabled?' disabled title="OP/Rating 不计入 WE"':''}>${d.short}${d.cn?`<em>${d.cn}</em>`:''}</button>`;
     }).join('')}
    </div>
   </div>

   <div class="bg257-field">
    <div class="bg257-field-head">
     <span>定数区间</span>
     <div class="bg257-quick-links">
      ${BINGO_CONST_QUICK257.map(q=>`<button type="button" data-bg-const-q="${q.min}|${q.max}">${q.label}</button>`).join('')}
     </div>
    </div>
    <div class="bg257-const-row">
     <input type="number" id="bgMinConst257" min="1" max="16" step="0.1" value="${esc(cfg.minConst)}" placeholder="${st.preset==='mid'?'13.5':st.preset==='boss'?'14.5':'最低定数'}">
     <span>～</span>
     <input type="number" id="bgMaxConst257" min="1" max="16" step="0.1" value="${esc(cfg.maxConst)}" placeholder="${st.preset==='mid'?'14.4':st.preset==='boss'?'16.0':'最高定数'}">
    </div>
   </div>

   <div class="bg257-two-col">
    <div class="bg257-field">
     <div class="bg257-field-head"><span>游玩状态</span></div>
     <select id="bgPlayStatus257" aria-label="游玩状态筛选">
      <option value="all"${cfg.playStatus==='all'?' selected':''}>全部谱面</option>
      <option value="played"${cfg.playStatus==='played'?' selected':''}>仅已游玩</option>
      <option value="unplayed"${cfg.playStatus==='unplayed'?' selected':''}>仅未游玩（开荒）</option>
      <option value="below_sss"${cfg.playStatus==='below_sss'?' selected':''}>未出鸟 (&lt; SSS)</option>
      <option value="sss_not_sssp"${cfg.playStatus==='sss_not_sssp'?' selected':''}>已鸟未鸟加</option>
      <option value="fc_not_aj"${cfg.playStatus==='fc_not_aj'?' selected':''}>已 FC 未 AJ</option>
     </select>
    </div>
    <div class="bg257-field">
     <div class="bg257-field-head"><span>版本范围</span></div>
     <select id="bgVersion257" aria-label="版本范围筛选">
      <option value="all"${cfg.version==='all'?' selected':''}>全部版本</option>
      <option value="new20"${cfg.version==='new20'?' selected':''}>仅新曲池 (N20)</option>
      ${versions.slice().reverse().map(v=>`<option value="${v.version}"${cfg.version===String(v.version)?' selected':''}>${esc(typeof versionLabel==='function'?versionLabel(v):v.title||v.version)}</option>`).join('')}
     </select>
    </div>
   </div>

   ${genres.length?`
   <div class="bg257-field">
    <div class="bg257-field-head">
     <span>乐曲分类</span>
     <div class="bg257-seg-mini">
      <button type="button" class="${cfg.genreMode==='include'?'is-on':''}" data-bg-gmode="include">仅含</button>
      <button type="button" class="${cfg.genreMode==='exclude'?'is-on':''}" data-bg-gmode="exclude">排除</button>
      ${cfg.genres.length?`<button type="button" id="bgClearGenres257">清空</button>`:''}
     </div>
    </div>
    <div class="bg257-chip-row">
     ${genres.map(g=>{
      const on=cfg.genres.includes(g.id);
      return `<button type="button" class="bg257-chip${on?(cfg.genreMode==='exclude'?' is-excl':' is-on'):''}" data-bg-genre="${esc(g.id)}">${esc(reg==='cn'?g.cn:g.jp)}</button>`;
     }).join('')}
    </div>
   </div>`:''}

   <div class="bg257-field">
    <div class="bg257-field-head"><span>排重与规则开关</span></div>
    <div class="bg257-toggles">
     <label class="bg257-toggle"><input type="checkbox" id="bgExclCleared257"${cfg.excludeCleared?' checked':''}><span>排除已达成目标</span></label>
     <label class="bg257-toggle"><input type="checkbox" id="bgUniqueSongs257"${cfg.uniqueSongs?' checked':''}><span>同曲不重复</span></label>
     <label class="bg257-toggle"><input type="checkbox" id="bgExclLocked257"${cfg.excludeLocked?' checked':''}><span>排除未解禁/锁定</span></label>
     <label class="bg257-toggle"><input type="checkbox" id="bgInclDeleted257"${cfg.includeDeleted?' checked':''}><span>包含删除曲</span></label>
     <label class="bg257-toggle"><input type="checkbox" id="bgKeepLocked257"${cfg.keepLockedOnReroll?' checked':''}><span>换一批保留锁定/打卡格</span></label>
    </div>
    ${n%2===1?`
    <div class="bg257-center-row">
     <span>中心格：</span>
     <button type="button" class="bg257-chip${cfg.centerMode==='ace'?' is-on':''}" data-bg-center="ace">★ 中心王牌</button>
     <button type="button" class="bg257-chip${cfg.centerMode==='free'?' is-on':''}" data-bg-center="free">FREE 自由格</button>
     <button type="button" class="bg257-chip${cfg.centerMode==='normal'?' is-on':''}" data-bg-center="normal">普通格</button>
    </div>`:''}
   </div>

   <div class="bg257-field bg257-bl-box">
    <div class="bg257-field-head">
     <span>排除曲目黑名单（${blacklist.length}）</span>
     <div class="bg257-quick-links">
      <button type="button" id="bgToggleBl257">${bingoUi257.showBlacklist?'收起':'添加/管理'}</button>
      ${blacklist.length?`<button type="button" id="bgClearBl257">清空</button>`:''}
     </div>
    </div>
    ${bingoUi257.showBlacklist?`
     <div class="cl151-ac-wrap bg257-bl-search">
      <input type="search" id="bgBlSearch257" placeholder="搜索曲名 / 别名 / 拼音 加入排除黑名单…" autocomplete="off">
      <div class="ac151-list" id="bgBlSearchList257" hidden role="listbox"></div>
     </div>
     <div class="bg257-bl-tags">
      ${blacklist.length?blacklist.map(b=>`<span class="bg257-bl-tag">${esc(b.title)}${b.diff!=null?` (${core.DIFF_SHORT[b.diff]})`:''}<button type="button" data-bg-bl-rm="${esc(b.key)}" aria-label="移除排除">×</button></span>`).join(''):'<small class="bg257-muted">暂无排除曲目，可在上方搜索添加或在格子详情中一键拉黑</small>'}
     </div>
    `:''}
   </div>

   <div class="bg257-filter-actions">
    <button type="button" class="btn gold small" id="bgApplyGen257">按当前条件生成新盘</button>
    <button type="button" class="btn small" id="bgResetCfg257">恢复默认筛选</button>
   </div>`;
 };

 // Cell Inspector & Editor (renders when user taps/clicks a cell)
 let inspectorHtml='';
 if(bingoSelectedIdx257!=null&&st.cells[bingoSelectedIdx257]){
  const idx=bingoSelectedIdx257;
  const c=st.cells[idx];
  const ev=evals[idx];
  const isEditing=bingoEditingIdx151===idx;
  const dCol=c.diff!=null?((typeof COLORS!=='undefined'&&COLORS[c.diff])||'#a855f7'):'#0ea5e9';
  const liveRow=ev.live;
  const songObj=c.songId!=null?core.getSongDirectory().find(s=>Number(s.id)===Number(c.songId)):null;
  const availDiffs=songObj?Object.keys(songObj.diffs||{}).map(Number).sort((a,b)=>a-b):[0,1,2,3,4,5];
  const curType=c.targetType||(c.songId!=null?'score':'free');

  inspectorHtml=`
   <section class="bg257-inspector" id="bgInspector257" aria-label="第 ${idx+1} 格详情与操作">
    <div class="bg257-insp-head">
     <div class="bg257-insp-info">
      ${c.songId?`<img class="bg257-insp-jacket" src="/jacket/${Number(c.jacket||c.songId)}?v=90" alt="">`:'<div class="bg257-insp-jacket is-empty">★</div>'}
      <div class="bg257-insp-meta">
       <div class="bg257-insp-badges">
        <span class="bg257-idx-badge">#${idx+1}</span>
        ${c.diff!=null?`<span class="bg257-diff-pill" style="background:${dCol}">${core.DIFF_SHORT[c.diff]} ${esc(c.level||'')}${c.constant!=null?` · ${Number(c.constant).toFixed(1)}`:''}</span>`:''}
        <span class="bg257-tag-pill">${esc(c.tag||'目标')}</span>
        ${c.locked?'<span class="bg257-lock-pill">已锁定</span>':''}
        ${ev.cleared?`<span class="bg257-done-pill${ev.auto?' is-auto':''}">${ev.auto?'成绩已达标':'已手动打卡'}</span>`:''}
       </div>
       <strong class="bg257-insp-title">${esc(c.title||'未命名目标')}</strong>
       <div class="bg257-insp-stats">
        <span>目标：<b>${esc(c.text||bingoTargetShort257(c))}</b></span>
        ${c.songId!=null?`<span>当前：<b>${esc(ev.curScoreText)}</b></span>`:''}
        ${ev.gapText&&!ev.cleared?`<span class="bg257-gap">${esc(ev.gapText)}</span>`:''}
        ${Number.isFinite(ev.opGain)&&ev.opGain>=0.01&&!ev.cleared?`<span class="bg257-op-gain">预计 +${ev.opGain.toFixed(2)} OP</span>`:''}
       </div>
      </div>
     </div>
     <button type="button" class="btn small bg257-insp-close" id="bgCloseInsp257" aria-label="收起详情">×</button>
    </div>

    <div class="bg257-insp-actions">
     <button type="button" class="btn small${c.manualDone?' gold':''}" id="bgToggleDone257">${c.manualDone?'取消打卡':'手动打卡'}</button>
     <button type="button" class="btn small${c.locked?' gold':''}" id="bgToggleLock257">${c.locked?'解锁':'锁定'}</button>
     <button type="button" class="btn small" id="bgSwapCell151" title="按当前筛选条件换一首新曲">换一首</button>
     ${c.songId!=null?`<button type="button" class="btn small" id="bgBanSwap257" title="拉黑此曲不再抽到，并立即换一首">排除此曲</button>`:''}
     <button type="button" class="btn small${isEditing?' gold':''}" id="bgToggleEdit257">${isEditing?'收起编辑':'编辑目标'}</button>
     ${c.songId!=null&&liveRow&&typeof addTodoItem105==='function'?`<button type="button" class="btn small" id="bgAddTodo257">＋ 加待打</button>`:''}
     ${c.songId!=null&&liveRow&&typeof core.openChartViewerForRow==='function'?`<button type="button" class="btn small" id="bgViewChart257">看谱</button>`:''}
     ${c.songId!=null&&liveRow&&typeof detail==='function'?`<button type="button" class="btn small" id="bgViewDetail257">详情</button>`:''}
    </div>

    ${isEditing?`
    <div class="bg151-editor bg257-inline-editor">
     <div class="bg151-editor-grid">
      <div class="cl151-ac-wrap">
       <input type="search" id="bgEditSong151" value="${esc(c.title||'')}" placeholder="搜索绑定曲目（留空或直填自由文字）" autocomplete="off">
       <div class="ac151-list" id="bgEditSongList151" hidden role="listbox"></div>
      </div>
      <select id="bgEditDiff151" aria-label="目标难度">
       ${BINGO_DIFF_META257.map(d=>`<option value="${d.idx}"${(c.diff??3)===d.idx?' selected':''}${availDiffs.includes(d.idx)?'':' disabled'}>${d.short} (${d.cn})</option>`).join('')}
      </select>
      <select id="bgEditType151" aria-label="目标条件">
       <option value="score"${curType==='score'?' selected':''}>分数达标</option>
       <option value="fc"${curType==='fc'?' selected':''}>达成 FC</option>
       <option value="aj"${curType==='aj'?' selected':''}>达成 AJ</option>
       <option value="99aj"${curType==='99aj'?' selected':''}>达成 99AJ</option>
       <option value="ajc"${curType==='ajc'?' selected':''}>达成 AJC 理论值</option>
       <option value="op"${curType==='op'?' selected':''}>单曲 OP 达标</option>
       <option value="free"${curType==='free'?' selected':''}>自由打卡（纯文字）</option>
      </select>
      <input type="number" id="bgEditScore151" min="500000" max="1010000" step="500" value="${Number(c.targetScore||1007500)}" placeholder="目标分数"${curType==='score'?'':' hidden'}>
      <input type="number" id="bgEditOp257" min="1" max="100" step="0.05" value="${Number.isFinite(Number(c.targetOp))?Number(c.targetOp).toFixed(2):(c.constant!=null?((c.constant+2)*5).toFixed(2):'80.00')}" placeholder="目标 OP"${curType==='op'?'':' hidden'}>
      <input type="text" id="bgEditTag151" maxlength="12" value="${esc(c.tag||'')}" placeholder="角标（如 推鸟）">
      <button type="button" class="btn gold small" id="bgSaveCell151">保存该格</button>
     </div>
     <div class="bg257-score-presets" id="bgScorePresets257"${curType==='score'?'':' hidden'}>
      <span>快捷分线：</span>
      <button type="button" data-bg-sc-q="975000">S (97.5w)</button>
      <button type="button" data-bg-sc-q="1000000">SS (100w)</button>
      <button type="button" data-bg-sc-q="1005000">SS+ (100.5w)</button>
      <button type="button" data-bg-sc-q="1007500">鸟 SSS</button>
      <button type="button" data-bg-sc-q="1009000">鸟加 SSS+</button>
      <button type="button" data-bg-sc-q="1009900">99线</button>
     </div>
    </div>`:''}
   </section>`;
 }

 host.innerHTML=`
  <div class="bg151-shell bg257-studio">
   <aside class="bg257-sidebar">
    <div class="bg257-brand-row">
     <input type="text" id="bgTitleInp151" class="tl151-title-inp" value="${esc(st.title)}" maxlength="40" aria-label="宾果标题">
     <button type="button" class="btn small bg257-expand-btn" id="bgExpandBtn257" title="${bingoUi257.expanded?'退出宽屏视图':'宽屏放大视图'}">${bingoUi257.expanded?'收窄':'宽屏'}</button>
    </div>

    <div class="bg257-primary-controls">
     <select id="bgSizeSel151" aria-label="宾果谱面数量">
      <option value="3"${n===3?' selected':''}>3×3（9 格）</option>
      <option value="4"${n===4?' selected':''}>4×4（16 格）</option>
      <option value="5"${n===5?' selected':''}>5×5（25 格）</option>
     </select>
     <select id="bgPresetSel151" aria-label="宾果模板模式">
      ${BINGO_PRESETS257.map(p=>`<option value="${p.id}"${st.preset===p.id?' selected':''}>${esc(p.label)}</option>`).join('')}
     </select>
     <button type="button" class="btn gold small" id="bgRerollBtn151" title="按当前模板与筛选重新刷新一批目标">换一批</button>
     <button type="button" class="btn small bg257-filter-toggle${bingoUi257.filtersOpen?' is-open':''}" id="bgToggleFilters257" aria-expanded="${bingoUi257.filtersOpen?'true':'false'}">筛选条件${activeFilterCount?` <em>${activeFilterCount}</em>`:''}</button>
    </div>

    <div class="bg257-preset-pills" role="group" aria-label="快捷专图切换">
     ${['smart','sss','sssp','aj','ajc','op','rating','cun'].map(pid=>{
      const pm=BINGO_PRESETS257.find(x=>x.id===pid);
      return `<button type="button" class="bg257-preset-pill${st.preset===pid?' is-active':''}" data-bg-preset="${pid}">${esc(pm.short)}</button>`;
     }).join('')}
    </div>

    <div class="bg257-filters-panel${bingoUi257.filtersOpen?' is-open':''}" id="bgFiltersPanel257">
     ${renderFiltersBody()}
    </div>
   </aside>

   <div class="bg257-dock">
    <div class="bg257-tools-bar">
     <button type="button" class="btn gold small" id="bgExportPng151">导出高清海报 PNG</button>
     <button type="button" class="btn small" id="bgToggleSlots257">盘位 (${slots.length}/6)</button>
     ${typeof addTodoBatch171==='function'?`<button type="button" class="btn small" id="bgBatchTodo257" title="将盘内未达成谱面全部加入待打清单">＋ 加待打</button>`:''}
     <button type="button" class="btn small" id="bgResetDone257" title="清空所有手动打卡标记">重置打卡</button>
     <button type="button" class="btn small" id="bgExportJson151">导出 JSON</button>
     <button type="button" class="btn small" id="bgImportJson257">导入 JSON</button>
    </div>

    ${bingoUi257.showSlots?`
    <div class="bg257-slots-panel">
     <div class="bg257-slots-head">
      <strong>本地宾果盘位（最多 6 套）</strong>
      <button type="button" class="btn small" id="bgSaveSlot257">＋ 保存当前棋盘</button>
     </div>
     <div class="bg257-slots-list">
      ${slots.length?slots.map(s=>`<div class="bg257-slot-item"><button type="button" class="bg257-slot-load" data-bg-slot-load="${esc(s.id)}"><b>${esc(s.title||'未命名')}</b><small>${s.size}×${s.size} · ${new Date(s.updatedAt||Date.now()).toLocaleDateString('zh-CN')}</small></button><button type="button" class="bg257-slot-del" data-bg-slot-del="${esc(s.id)}" aria-label="删除盘位">×</button></div>`).join(''):'<small class="bg257-muted">点击「保存当前棋盘」即可同时保留多套不同专图（如推鸟盘、推 OP 盘）</small>'}
     </div>
    </div>`:''}
   </div>

   <main class="bg257-stage${inspectorHtml?' has-inspector257':''}">
    <div class="bg151-kpi-bar bg257-kpi-bar">
     <div class="bg257-kpi-nums">
      <span>完成 <b>${clearedCount} / ${total}</b></span>
      <span class="${bingoLines.length?'is-bingo':''}">BINGO <b>${bingoLines.length} / ${linesDef.length}</b></span>
      ${tenpaiLines.length?`<span class="bg257-tenpai">听牌 <b>${tenpaiLines.length}</b> 线</span>`:''}
      ${lockedCount?`<span>锁定 <b>${lockedCount}</b></span>`:''}
      ${remainOpGain>=0.01?`<span class="bg257-kpi-op">剩余可获 <b>+${remainOpGain.toFixed(2)} OP</b>${remainOpPct>=0.01?` (+${remainOpPct.toFixed(2)}%)`:''}</span>`:''}
     </div>
     <div class="bg257-kpi-prog"><i style="width:${Math.round(clearedCount/total*100)}%"></i></div>
    </div>

    <div class="bg257-board-wrap">
     <div class="bg151-grid bg257-grid is-size-${n}" id="bgGrid151" style="--bg-cols:${n}">
      ${st.cells.map((cell,idx)=>{
       const ev=evals[idx],isLine=inBingoLine.has(idx),isSel=bingoSelectedIdx257===idx;
       const dCol=cell.diff!=null?((typeof COLORS!=='undefined'&&COLORS[cell.diff])||'#a855f7'):'#0ea5e9';
       const level=cell.constant!=null?Number(cell.constant).toFixed(1):cell.level||'',diffTag=cell.diff!=null?`<i>${core.DIFF_SHORT[cell.diff]} </i>${esc(level)}`:esc(cell.tag||'目标');
       const opBadge=!ev.cleared&&Number.isFinite(ev.opGain)&&ev.opGain>=0.01&&(st.preset==='op'||cell.targetType==='op')?`+${ev.opGain.toFixed(2)}`:'';
       const compact=bingoTargetCompact257(cell),subLine=opBadge?`${esc(compact)} ${opBadge}<i>OP</i>`:esc(/w$/.test(compact)?Number(cell.targetScore).toLocaleString():compact);
       return `<div class="bg151-cell bg257-cell${ev.cleared?' is-cleared':''}${ev.auto?' is-auto':''}${isLine?' is-line':''}${idx===centerIdx&&cfg.centerMode!=='normal'?' is-center':''}${cell.locked?' is-locked':''}${isSel?' is-selected':''}" data-bg-cell="${idx}" style="--dc:${dCol}" tabindex="0" role="button" aria-label="第 ${idx+1} 格 ${esc(cell.title)}">
        ${cell.songId?`<img class="bg151-bg" src="/jacket/${Number(cell.jacket||cell.songId)}?v=90" loading="lazy" decoding="async" alt="">`:''}
        <div class="bg257-diff-bar"></div>
        <div class="bg151-cell-top">
         <span class="bg151-tag">${diffTag}</span>
         <div class="bg257-cell-icons">
          ${cell.locked?'<span class="bg257-mini-lock" title="已锁定">🔒</span>':''}
          <button type="button" class="bg257-hover-btn" data-bg-qdone="${idx}" title="${cell.manualDone?'取消打卡':'快速打卡'}" aria-label="快速打卡">${cell.manualDone?'↺':'✓'}</button>
          <button type="button" class="bg257-hover-btn" data-bg-qlock="${idx}" title="${cell.locked?'解锁':'锁定此格'}" aria-label="锁定此格">${cell.locked?'🔓':'🔒'}</button>
         </div>
        </div>
        <div class="bg151-cell-body">
         <b title="${esc(cell.title)}">${esc(cell.title)}</b>
         <small title="${esc(cell.text||compact)}">${subLine}</small>
        </div>
        ${ev.cleared?`<span class="bg151-stamp${ev.auto?' is-auto':''}">${esc(ev.label||'CLEARED')}</span>`:''}
       </div>`;
      }).join('')}
     </div>
    </div>

    ${inspectorHtml||`<div class="bg257-stage-hint">点格子看曲名和分差，可以打卡、锁定、换曲或加待打</div>`}
   </main>
  </div>`;

 // Helper: regenerate board honoring locked/checked preservation
 const regen=(nextPreset,nextSize,options={})=>{
  const nextSz=normalizeBingoSize151(nextSize);
  const sameSize=nextSz===n&&!options.ignorePreserve;
  const preserveMap=new Map();
  if(sameSize&&cfg.keepLockedOnReroll&&nextPreset!=='blank'&&nextPreset!=='fun'){
   st.cells.forEach((c,i)=>{if(c.locked||c.manualDone)preserveMap.set(i,c);});
  }
  const prevKeys=new Set((st.cells||[]).filter(c=>c.songId!=null&&c.diff!=null).map(c=>`${c.songId}:${c.diff}`));
  bingoState151=generateSmartBingo151(nextPreset,nextSz,{
   config:cfg,
   excludeKeys:prevKeys,
   preserveMap,
   keepTitle:options.keepTitle||''
  });
  if(bingoSelectedIdx257!=null&&bingoSelectedIdx257>=nextSz*nextSz)bingoSelectedIdx257=null;
  bingoEditingIdx151=null;
  saveBingoState151();
  renderBingoTab151(host);
 };

 // Swap a single cell using current filters & preset
 const swapSingleCell=idx=>{
  const curKeys=new Set(st.cells.filter((c,i)=>i!==idx&&c.songId!=null&&c.diff!=null).map(c=>`${c.songId}:${c.diff}`));
  const curCell=st.cells[idx];
  if(curCell?.songId!=null&&curCell?.diff!=null)curKeys.add(`${curCell.songId}:${curCell.diff}`);
  const genPreset=st.preset==='blank'||st.preset==='fun'?'smart':(st.preset||'smart');
  const freshBoard=generateSmartBingo151(genPreset,3,{config:{...cfg,centerMode:'normal'},excludeKeys:curKeys});
  const usedSongIds=new Set(st.cells.filter((c,i)=>i!==idx&&c.songId!=null).map(c=>Number(c.songId)));
  const replacement=freshBoard.cells.find(c=>c.songId!=null&&!curKeys.has(`${c.songId}:${c.diff}`)&&(!cfg.uniqueSongs||!usedSongIds.has(Number(c.songId))))
   ||freshBoard.cells.find(c=>c.songId!=null&&!curKeys.has(`${c.songId}:${c.diff}`))
   ||freshBoard.cells.find(c=>c.songId!=null);
  if(replacement){
   st.cells[idx]={...replacement,tag:idx===centerIdx&&cfg.centerMode==='ace'?'★ 中心王牌':replacement.tag,locked:false};
   saveBingoState151();
   renderBingoTab151(host);
   if(typeof toast==='function')toast('已替换为：'+replacement.title);
  }else if(typeof toast==='function'){
   toast('当前筛选条件下没有更多可替换谱面，可放宽筛选条件');
  }
 };

 // Sidebar controls
 host.querySelector('#bgTitleInp151').oninput=e=>{st.title=e.target.value;saveBingoState151();};
 host.querySelector('#bgExpandBtn257').onclick=()=>{
  bingoUi257.expanded=!bingoUi257.expanded;
  saveBingoUi257();
  renderBingoTab151(host);
 };
 host.querySelector('#bgSizeSel151').onchange=e=>{
  const nextSz=normalizeBingoSize151(e.target.value);
  regen(st.preset||'smart',nextSz,{ignorePreserve:true});
  if(typeof toast==='function')toast(`已切换为 ${nextSz}×${nextSz}（${nextSz*nextSz} 格）宾果棋盘`);
 };
 host.querySelector('#bgPresetSel151').onchange=e=>{
  const nextP=e.target.value||'smart';
  regen(nextP,n,{ignorePreserve:true});
 };
 host.querySelectorAll('[data-bg-preset]').forEach(btn=>{
  btn.onclick=()=>{
   const nextP=btn.dataset.bgPreset;
   if(nextP===st.preset)return;
   regen(nextP,n,{ignorePreserve:true});
  };
 });
 host.querySelector('#bgRerollBtn151').onclick=()=>{
  regen(st.preset||'smart',n,{keepTitle:st.title});
  if(typeof toast==='function'){
   const kept=cfg.keepLockedOnReroll?st.cells.filter(c=>c.locked||c.manualDone).length:0;
   toast(kept?`已刷新宾果目标（保留 ${kept} 格已锁定/打卡）`:'已按当前设定刷新一批新目标！');
  }
 };
 host.querySelector('#bgToggleFilters257').onclick=()=>{
  bingoUi257.filtersOpen=!bingoUi257.filtersOpen;
  saveBingoUi257();
  renderBingoTab151(host);
 };

 // Filter panel bindings
 const updateCfg=(patch,rerender=true)=>{
  st.config=normalizeBingoConfig257({...cfg,...patch});
  saveBingoState151();
  if(rerender)renderBingoTab151(host);
 };
 host.querySelectorAll('[data-bg-opfocus]').forEach(btn=>btn.onclick=()=>updateCfg({opFocus:btn.dataset.bgOpfocus}));
 host.querySelectorAll('[data-bg-diff]').forEach(btn=>btn.onclick=()=>{
  const d=Number(btn.dataset.bgDiff);
  const next=cfg.diffs.includes(d)?cfg.diffs.filter(x=>x!==d):[...cfg.diffs,d];
  if(!next.length){if(typeof toast==='function')toast('至少保留一个难度');return;}
  updateCfg({diffs:next});
 });
 host.querySelectorAll('[data-bg-diff-q]').forEach(btn=>btn.onclick=()=>{
  updateCfg({diffs:btn.dataset.bgDiffQ.split(',').map(Number)});
 });
 host.querySelectorAll('[data-bg-const-q]').forEach(btn=>btn.onclick=()=>{
  const [mn,mx]=btn.dataset.bgConstQ.split('|');
  updateCfg({minConst:mn,maxConst:mx});
 });
 const minInp=host.querySelector('#bgMinConst257'),maxInp=host.querySelector('#bgMaxConst257');
 if(minInp)minInp.onchange=()=>updateCfg({minConst:minInp.value.trim()});
 if(maxInp)maxInp.onchange=()=>updateCfg({maxConst:maxInp.value.trim()});
 const psSel=host.querySelector('#bgPlayStatus257');
 if(psSel)psSel.onchange=()=>updateCfg({playStatus:psSel.value});
 const verSel=host.querySelector('#bgVersion257');
 if(verSel)verSel.onchange=()=>updateCfg({version:verSel.value});
 host.querySelectorAll('[data-bg-gmode]').forEach(btn=>btn.onclick=()=>updateCfg({genreMode:btn.dataset.bgGmode}));
 host.querySelector('#bgClearGenres257')?.addEventListener('click',()=>updateCfg({genres:[]}));
 host.querySelectorAll('[data-bg-genre]').forEach(btn=>btn.onclick=()=>{
  const g=btn.dataset.bgGenre;
  const next=cfg.genres.includes(g)?cfg.genres.filter(x=>x!==g):[...cfg.genres,g];
  updateCfg({genres:next});
 });
 const bindChk=(sel,key)=>{const el=host.querySelector(sel);if(el)el.onchange=()=>updateCfg({[key]:el.checked});};
 bindChk('#bgExclCleared257','excludeCleared');
 bindChk('#bgUniqueSongs257','uniqueSongs');
 bindChk('#bgExclLocked257','excludeLocked');
 bindChk('#bgInclDeleted257','includeDeleted');
 bindChk('#bgKeepLocked257','keepLockedOnReroll');
 const freeCenterChk=host.querySelector('#bgFreeCenter257');
 if(freeCenterChk)freeCenterChk.onchange=()=>updateCfg({centerMode:freeCenterChk.checked?'free':'normal'});
 host.querySelectorAll('[data-bg-center]').forEach(btn=>btn.onclick=()=>updateCfg({centerMode:btn.dataset.bgCenter}));

 host.querySelector('#bgToggleBl257')?.addEventListener('click',()=>{
  bingoUi257.showBlacklist=!bingoUi257.showBlacklist;
  saveBingoUi257();
  renderBingoTab151(host);
 });
 host.querySelector('#bgClearBl257')?.addEventListener('click',()=>{
  bingoBlacklist257=[];
  saveBingoBlacklist257();
  renderBingoTab151(host);
  if(typeof toast==='function')toast('已清空排除曲目黑名单');
 });
 host.querySelectorAll('[data-bg-bl-rm]').forEach(btn=>btn.onclick=()=>{
  removeBingoBlacklist257(btn.dataset.bgBlRm);
  renderBingoTab151(host);
 });
 if(bingoUi257.showBlacklist){
  const blInp=host.querySelector('#bgBlSearch257'),blList=host.querySelector('#bgBlSearchList257');
  if(blInp&&blList){
   core.createSongAutocomplete(blInp,blList,{
    onPick:song=>{
     if(addBingoBlacklist257({songId:song.id,diff:null,title:song.title})){
      if(typeof toast==='function')toast('已排除曲目：'+song.title);
      renderBingoTab151(host);
     }else if(typeof toast==='function')toast('该曲目已在排除黑名单中');
    }
   });
  }
 }
 host.querySelector('#bgApplyGen257')?.addEventListener('click',()=>{
  if(window.innerWidth<960&&bingoUi257.filtersOpen){
   bingoUi257.filtersOpen=false;
   saveBingoUi257();
  }
  regen(st.preset||'smart',n,{ignorePreserve:false});
  if(typeof toast==='function')toast('已按当前筛选条件生成新棋盘！');
 });
 host.querySelector('#bgResetCfg257')?.addEventListener('click',()=>{
  st.config=defaultBingoConfig257();
  saveBingoState151();
  renderBingoTab151(host);
  if(typeof toast==='function')toast('已恢复默认筛选条件');
 });

 // Tools & Slots
 host.querySelector('#bgExportPng151').onclick=()=>exportBingoPng151();
 host.querySelector('#bgExportJson151').onclick=()=>core.copyText(JSON.stringify(st),'已复制宾果棋盘 JSON（含全部设定）');
 host.querySelector('#bgImportJson257').onclick=()=>{
  const raw=prompt('粘贴之前导出的宾果棋盘 JSON：');
  if(!raw)return;
  try{
   const parsed=JSON.parse(raw);
   const sz=Array.isArray(parsed?.cells)?Math.round(Math.sqrt(parsed.cells.length)):0;
   if(![3,4,5].includes(sz)||parsed.cells.length!==sz*sz)throw Error('invalid');
   bingoState151={
    title:String(parsed.title||`导入宾果 ${sz}×${sz}`).slice(0,40),
    preset:BINGO_PRESETS257.some(p=>p.id===parsed.preset)?parsed.preset:'smart',
    size:sz,
    config:normalizeBingoConfig257(parsed.config),
    cells:parsed.cells.map(c=>({...c,locked:Boolean(c.locked),manualDone:Boolean(c.manualDone)}))
   };
   bingoSelectedIdx257=null;bingoEditingIdx151=null;
   saveBingoState151();renderBingoTab151(host);
   if(typeof toast==='function')toast('已导入宾果棋盘！');
  }catch{if(typeof toast==='function')toast('宾果 JSON 格式无效');}
 };
 host.querySelector('#bgResetDone257').onclick=()=>{
  let cnt=0;
  st.cells.forEach(c=>{if(c.manualDone){c.manualDone=false;cnt++;}});
  saveBingoState151();renderBingoTab151(host);
  if(typeof toast==='function')toast(cnt?`已重置 ${cnt} 格手动打卡标记`:'当前没有手动打卡格');
 };
 host.querySelector('#bgBatchTodo257')?.addEventListener('click',()=>{
  if(typeof addTodoBatch171!=='function')return;
  const entries=[];
  st.cells.forEach((c,i)=>{
   const ev=evals[i];
   if(ev.cleared||c.songId==null||c.diff==null)return;
   const r=rowMap.get(`${c.songId}:${c.diff}`);
   if(!r)return;
   const t=c.targetType||'score';
   const target=t==='ajc'?{targetType:'ajc',targetValue:1010000}
    :t==='aj'||t==='99aj'?{targetType:'aj',targetValue:t==='99aj'?1009900:1007500}
    :t==='fc'?{targetType:'fc',targetValue:1000000}
    :{targetType:'score',targetValue:Number(c.targetScore||1007500)};
   entries.push({row:r,target,note:`宾果:${st.title||'出勤宾果'}`});
  });
  if(!entries.length){if(typeof toast==='function')toast('当前没有可加入待打的未完成谱面');return;}
  addTodoBatch171(entries);
  if(typeof toast==='function')toast(`已批量加入 ${entries.length} 张未完成谱面至待打清单`);
 });

 host.querySelector('#bgToggleSlots257').onclick=()=>{
  bingoUi257.showSlots=!bingoUi257.showSlots;
  saveBingoUi257();
  renderBingoTab151(host);
 };
 host.querySelector('#bgSaveSlot257')?.addEventListener('click',()=>{
  const list=loadBingoSlots257();
  const id='slot-'+Date.now();
  const snap=JSON.parse(JSON.stringify(st));
  list.unshift({id,title:st.title||`宾果 ${n}×${n}`,size:n,updatedAt:Date.now(),state:snap});
  if(list.length>6)list.length=6;
  saveBingoSlots257();
  renderBingoTab151(host);
  if(typeof toast==='function')toast('已保存到本地盘位：'+snap.title);
 });
 host.querySelectorAll('[data-bg-slot-load]').forEach(btn=>btn.onclick=()=>{
  const found=loadBingoSlots257().find(s=>s.id===btn.dataset.bgSlotLoad);
  if(!found?.state)return;
  bingoState151=JSON.parse(JSON.stringify(found.state));
  bingoState151.config=normalizeBingoConfig257(bingoState151.config);
  bingoSelectedIdx257=null;bingoEditingIdx151=null;
  saveBingoState151();renderBingoTab151(host);
  if(typeof toast==='function')toast('已载入盘位：'+found.title);
 });
 host.querySelectorAll('[data-bg-slot-del]').forEach(btn=>btn.onclick=()=>{
  const list=loadBingoSlots257();
  const i=list.findIndex(s=>s.id===btn.dataset.bgSlotDel);
  if(i>=0){list.splice(i,1);saveBingoSlots257();renderBingoTab151(host);}
 });

 // Grid cell interactions: tap selects & opens inspector; desktop corner quick icons toggle done/lock
 host.querySelectorAll('[data-bg-qdone]').forEach(btn=>btn.onclick=e=>{
  e.stopPropagation();
  const idx=Number(btn.dataset.bgQdone);
  st.cells[idx].manualDone=!st.cells[idx].manualDone;
  saveBingoState151();renderBingoTab151(host);
 });
 host.querySelectorAll('[data-bg-qlock]').forEach(btn=>btn.onclick=e=>{
  e.stopPropagation();
  const idx=Number(btn.dataset.bgQlock);
  st.cells[idx].locked=!st.cells[idx].locked;
  saveBingoState151();renderBingoTab151(host);
 });
 host.querySelectorAll('[data-bg-cell]').forEach(el=>{
  const openCell=()=>{
   const idx=Number(el.dataset.bgCell);
   if(bingoSelectedIdx257===idx){bingoSelectedIdx257=null;bingoEditingIdx151=null;}
   else{bingoSelectedIdx257=idx;bingoEditingIdx151=null;}
   renderBingoTab151(host);
   if(window.innerWidth<960){
    const insp=host.querySelector('#bgInspector257');
    if(insp)insp.scrollIntoView({behavior:'smooth',block:'nearest'});
   }
  };
  el.onclick=e=>{if(e.target.closest('button'))return;openCell();};
  el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openCell();}};
 });

 // Inspector bindings
 if(bingoSelectedIdx257!=null&&st.cells[bingoSelectedIdx257]){
  const idx=bingoSelectedIdx257;
  const cell=st.cells[idx];
  const ev=evals[idx];
  host.querySelector('#bgCloseInsp257')?.addEventListener('click',()=>{bingoSelectedIdx257=null;bingoEditingIdx151=null;renderBingoTab151(host);});
  host.querySelector('#bgToggleDone257')?.addEventListener('click',()=>{cell.manualDone=!cell.manualDone;saveBingoState151();renderBingoTab151(host);});
  host.querySelector('#bgToggleLock257')?.addEventListener('click',()=>{cell.locked=!cell.locked;saveBingoState151();renderBingoTab151(host);});
  host.querySelector('#bgSwapCell151')?.addEventListener('click',()=>swapSingleCell(idx));
  host.querySelector('#bgBanSwap257')?.addEventListener('click',()=>{
   if(cell.songId!=null){
    addBingoBlacklist257({songId:cell.songId,diff:null,title:cell.title});
    if(typeof toast==='function')toast(`已将「${cell.title}」加入排除黑名单并换新曲`);
    swapSingleCell(idx);
   }
  });
  host.querySelector('#bgToggleEdit257')?.addEventListener('click',()=>{
   bingoEditingIdx151=bingoEditingIdx151===idx?null:idx;
   renderBingoTab151(host);
  });
  host.querySelector('#bgAddTodo257')?.addEventListener('click',()=>{
   if(!ev.live||typeof addTodoItem105!=='function')return;
   const t=cell.targetType||'score';
   const target=t==='ajc'?{targetType:'ajc',targetValue:1010000}:t==='aj'||t==='99aj'?{targetType:'aj',targetValue:t==='99aj'?1009900:1007500}:t==='fc'?{targetType:'fc',targetValue:1000000}:{targetType:'score',targetValue:Number(cell.targetScore||1007500)};
   addTodoItem105(ev.live,target,`宾果:${st.title||'出勤宾果'}`);
  });
  host.querySelector('#bgViewChart257')?.addEventListener('click',()=>{
   if(ev.live&&typeof core.openChartViewerForRow==='function')core.openChartViewerForRow(ev.live);
  });
  host.querySelector('#bgViewDetail257')?.addEventListener('click',()=>{
   if(ev.live&&typeof detail==='function'){
    detail(ev.live);
   }
  });
  if(parentDlg&&typeof DialogStack!=='undefined'){
   DialogStack.registerLayer(parentDlg,()=>{
    if(!host.isConnected)return false;
    if(bingoEditingIdx151!=null){bingoEditingIdx151=null;renderBingoTab151(host);return true;}
    if(bingoSelectedIdx257!=null){bingoSelectedIdx257=null;bingoEditingIdx151=null;renderBingoTab151(host);return true;}
    if(bingoUi257.showBlacklist){bingoUi257.showBlacklist=false;saveBingoUi257();renderBingoTab151(host);return true;}
    return false;
   });
  }

  if(bingoEditingIdx151===idx){
   let pickedSong=null;
   const diffSel=host.querySelector('#bgEditDiff151');
   const typeSel=host.querySelector('#bgEditType151');
   const scoreInp=host.querySelector('#bgEditScore151');
   const opInp=host.querySelector('#bgEditOp257');
   const presetRow=host.querySelector('#bgScorePresets257');

   core.createSongAutocomplete(host.querySelector('#bgEditSong151'),host.querySelector('#bgEditSongList151'),{
    clearOnPick:false,
    onPick:song=>{
     pickedSong=song;
     if(diffSel&&song?.diffs){
      const keys=Object.keys(song.diffs).map(Number);
      [...diffSel.options].forEach(o=>{o.disabled=!keys.includes(Number(o.value));});
      if(!keys.includes(Number(diffSel.value))){
       diffSel.value=String(keys.includes(3)?3:(keys.includes(4)?4:keys[keys.length-1]??3));
      }
     }
    }
   });
   if(typeSel){
    typeSel.onchange=()=>{
     const tv=typeSel.value;
     if(scoreInp)scoreInp.hidden=tv!=='score';
     if(presetRow)presetRow.hidden=tv!=='score';
     if(opInp)opInp.hidden=tv!=='op';
    };
   }
   host.querySelectorAll('[data-bg-sc-q]').forEach(b=>b.onclick=()=>{
    if(scoreInp)scoreInp.value=b.dataset.bgScQ;
   });
   host.querySelector('#bgSaveCell151').onclick=()=>{
    const titleVal=host.querySelector('#bgEditSong151').value.trim();
    const diffVal=Number(diffSel?.value??3);
    const typeVal=typeSel?.value||'score';
    const scoreVal=Math.min(1010000,Math.max(500000,Number(scoreInp?.value||1007500)));
    const opVal=Number(opInp?.value||80);
    const tagVal=host.querySelector('#bgEditTag151').value.trim()||'自定义';
    if(pickedSong){
     const dObj=pickedSong.diffs?.[diffVal]||pickedSong.mas||{};
     cell.songId=pickedSong.id;cell.diff=diffVal;cell.title=pickedSong.title;
     cell.jacket=pickedSong.jacket||pickedSong.id;cell.level=dObj.level||pickedSong.masLevel||'';
     cell.constant=dObj.constant??pickedSong.masConst??null;
    }else if(typeVal==='free'||(titleVal&&titleVal!==cell.title)){
     cell.songId=null;cell.diff=null;cell.title=titleVal||'自由目标';cell.jacket=null;cell.level='';cell.constant=null;
    }else if(cell.songId!=null&&diffVal!==cell.diff){
     const sObj=core.getSongDirectory().find(s=>Number(s.id)===Number(cell.songId));
     const dObj=sObj?.diffs?.[diffVal];
     if(dObj){cell.diff=diffVal;cell.level=dObj.level||'';cell.constant=dObj.constant??null;}
    }
    cell.targetType=typeVal;
    cell.targetScore=scoreVal;
    cell.targetOp=typeVal==='op'&&Number.isFinite(opVal)?opVal:null;
    cell.tag=tagVal;
    cell.text=bingoTargetText257(typeVal,scoreVal,cell.targetOp);
    bingoEditingIdx151=null;
    saveBingoState151();renderBingoTab151(host);
   };
  }
 }
}

if(window.DeepChuniArcade151?.registerTabRenderer){
 window.DeepChuniArcade151.registerTabRenderer('tierlist',renderTierListTab151);
 window.DeepChuniArcade151.registerTabRenderer('bingo',renderBingoTab151);
}
})();
