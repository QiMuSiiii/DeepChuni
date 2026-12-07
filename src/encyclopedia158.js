// DeepChuni v158: Compact #detailDialog, Bilingual Song Intel, Toolbox Trophy Guide & Song Intel Explorer
(function(){
'use strict';

let trophyGuideCache158=null;
let trophyGuideTask158=null;
let songIntelIndexCache158=null;
let songIntelIndexTask158=null;
const songIntelChunkCache158=new Map();
const songIntelChunkTasks158=new Map();

function assetRev158(key){
 if(typeof CLIENT_ASSET_REVS141==='object'&&CLIENT_ASSET_REVS141?.[key])return CLIENT_ASSET_REVS141[key];
 if(typeof window!=='undefined'&&typeof window.buildRev105==='function')return window.buildRev105();
 return 'v158';
}

function wireDialogLightDismiss158(dlg){
 if(!dlg||dlg.dataset.lightDismiss158)return;
 dlg.dataset.lightDismiss158='1';
 try{dlg.setAttribute('closedby','any');}catch{}
 if(!('closedBy' in HTMLDialogElement.prototype)){
  const outside=(e)=>{
   const r=dlg.getBoundingClientRect();
   return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom;
  };
  let pressedOutside=false;
  dlg.addEventListener('pointerdown',e=>{pressedOutside=outside(e);});
  dlg.addEventListener('pointerup',e=>{if(pressedOutside&&outside(e)&&dlg.open)dlg.close();pressedOutside=false;});
 }
}

function quoteOrigLine158(line){
 const s=String(line||'').replace(/^[・•·･\-\*]+\s*/,'').trim();
 if(!s)return '';
 if((s.startsWith('「')&&s.endsWith('」'))||(s.startsWith('“')&&s.endsWith('”')))return s;
 return '「'+s+'」';
}

function srcLabel158(code){
 return ({w:'CHUNITHM Wiki',wikiwiki:'CHUNITHM Wiki',r:'RemyWiki',remywiki:'RemyWiki',f:'Fandom',fandom:'Fandom',m:'地图/曲库',maps:'地图/曲库',sega:'SEGA',v:'ULTIMA 实机'})[code]||String(code||'Wiki');
}

function normalizeSearch158(s){
 return String(s||'').normalize('NFKC').toLowerCase().trim();
}

function allCatalogSongsMap158(){
 const map=new Map();
 const addList=arr=>{
  if(!Array.isArray(arr))return;
  for(const s of arr){
   if(!s||s.id==null)continue;
   const id=Number(s.id);
   if(!map.has(id))map.set(id,s);
  }
 };
 if(typeof queryCatalog==='object'&&queryCatalog?.songs)addList(queryCatalog.songs);
 if(typeof queryCatalog==='object'&&queryCatalog?.deletedSongs)addList(queryCatalog.deletedSongs);
 if(typeof baseCatalog==='object'&&baseCatalog?.songs)addList(baseCatalog.songs);
 if(typeof catalog==='object'&&catalog?.songs)addList(catalog.songs);
 return map;
}

function openSongDetailById158(songId,fromDialog){
 const sid=Number(songId);
 if(!Number.isFinite(sid))return false;
 const pool=(typeof analysisRows==='function'?analysisRows():null)||(typeof rows!=='undefined'?rows:[]);
 const charts=(pool||[]).filter(x=>Number(x.id)===sid);
 let pick=charts.find(x=>x.level_index===3)||charts.find(x=>x.level_index===4)||charts.find(x=>x.level_index===2)||charts[0];
 if(!pick){
  const sm=allCatalogSongsMap158().get(sid);
  if(sm){
   const d=(sm.difficulties||[]).find(x=>x.difficulty===3)||(sm.difficulties||[])[0];
   if(d){
    pick={
     id:sid,title:sm.title,artist:sm.artist,genre:sm.genre,version:sm.version,bpm:sm.bpm,
     level_index:d.difficulty,level:d.level,constant:d.level_value,note_designer:d.note_designer,notes:d.notes,
     score:null,played:false,rating:null,op:null,maxOp:Number.isFinite(d.level_value)?(d.level_value+3)*5:null,full_combo:null,full_chain:null
    };
   }
  }
 }
 if(!pick){
  if(typeof toast==='function')toast('当前曲库范围内暂未找到该曲目谱面（可切换至日服曲库查看）');
  return false;
 }
 if(fromDialog?.open)fromDialog.close();
 if(typeof detail==='function')detail(pick);
 return true;
}

// ============================================================================
// 1. Song Intel Data Loaders (1 Index + 20 Shards, Lazy On-Demand)
// ============================================================================
async function ensureSongIntelIndex158(){
 if(songIntelIndexCache158)return songIntelIndexCache158;
 if(!songIntelIndexTask158){
  const url='/asset/song-intel-index158?v='+encodeURIComponent(assetRev158('songIntel'));
  songIntelIndexTask158=api(url).then(data=>{
   if(!data||!Array.isArray(data.items))throw Error('乐曲情报索引暂不可用');
   songIntelIndexCache158=data;
   return data;
  }).finally(()=>{songIntelIndexTask158=null;});
 }
 return songIntelIndexTask158;
}

async function ensureSongIntelChunk158(bucket){
 const b=Number(bucket);
 if(!Number.isInteger(b)||b<0||b>19)return {};
 if(songIntelChunkCache158.has(b))return songIntelChunkCache158.get(b);
 if(!songIntelChunkTasks158.has(b)){
  const url='/asset/song-intel-chunk158-'+b+'?v='+encodeURIComponent(assetRev158('songIntel'));
  const task=api(url).then(data=>{
   const obj=data&&typeof data==='object'?data:{};
   songIntelChunkCache158.set(b,obj);
   return obj;
  }).finally(()=>{songIntelChunkTasks158.delete(b);});
  songIntelChunkTasks158.set(b,task);
 }
 return songIntelChunkTasks158.get(b);
}

async function fetchSongIntelById158(songId){
 const sid=Number(songId);
 if(!Number.isInteger(sid)||sid<0)return null;
 const chunk=await ensureSongIntelChunk158(sid%20);
 return chunk?.[String(sid)]||null;
}

function renderIntelContentHtml158(entry,opts={}){
 if(!entry||(!(entry.zh?.length)&&!(entry.ja?.length)&&!(entry.orig?.length))){
  return '<p class="intel-empty158">暂无收录该曲目的详细背景情报。</p>';
 }
 const metaChips=[];
 if(entry.meta?.added)metaChips.push((entry.meta.region||'')+'收录 '+entry.meta.added);
 if(entry.meta?.unlock)metaChips.push('解禁：'+entry.meta.unlock);
 if(entry.meta?.map)metaChips.push('课题/地图：'+entry.meta.map);
 if(entry.meta?.chara)metaChips.push('对应角色：'+entry.meta.chara);
 const metaHtml=metaChips.length
  ?`<div class="intel-meta-chips158">${metaChips.map(x=>`<span class="intel-meta-chip158">${esc(x)}</span>`).join('')}</div>`
  :'';
 const zhLines=Array.isArray(entry.zh)?entry.zh.filter(Boolean):[];
 const origLines=Array.isArray(entry.ja)&&entry.ja.length?entry.ja:(Array.isArray(entry.orig)?entry.orig.filter(Boolean):[]);
 const isJa=Boolean(Array.isArray(entry.ja)&&entry.ja.length);
 const zhHtml=zhLines.length
  ?`<div class="intel-zh158">${zhLines.map(l=>`<p>${esc(l)}</p>`).join('')}</div>`
  :'';
 const origHtml=origLines.length
  ?`<div class="intel-orig158"${isJa?' lang="ja"':''}>${origLines.map(l=>`<p>${esc(quoteOrigLine158(l))}</p>`).join('')}</div>`
  :'';
 return metaHtml+zhHtml+origHtml+renderRelatedTrophies160(entry);
}

let encycTrophyArtLookup167=null;
function resolveTrophyPlateArt167(it){
 if(!it)return null;
 if(!encycTrophyArtLookup167&&typeof trophyData!=='undefined'&&Array.isArray(trophyData)&&trophyData.length){
  const byId=new Map(),byName=new Map();
  for(const t of trophyData){
   if(!t)continue;
   if(t.id>0)byId.set(Number(t.id),t);
   if(t.name)byName.set(normalizeSearch158(t.name),t);
  }
  encycTrophyArtLookup167={byId,byName};
 }
 const ref=(it.id>0&&encycTrophyArtLookup167?.byId.get(Number(it.id)))||(it.n&&encycTrophyArtLookup167?.byName.get(normalizeSearch158(it.n)))||null;
 if(ref?.art&&typeof themeURL==='function')return themeURL(ref.art);
 const tid=Number(ref?.id||it.id||0);
 const isImg=Boolean(ref?.art||it.r==='image'||ref?.color==='image'||/^(?:Spirit|Tribute|Legend)\s+of\s+/i.test(String(it.n||'')));
 if(tid>0&&isImg)return '/game-art/trophy/'+tid;
 return null;
}

function renderEncycTrophyPlate167(it){
 const raw=String(it?.r||'normal').toLowerCase();
 const tone=raw==='platinum'?'platina':(['rainbow','platina','gold','silver','copper','bronze','normal','ultima','special','image'].includes(raw)?raw:'normal');
 const name=String(it?.n||'');
 const imgUrl=resolveTrophyPlateArt167(it);
 const fallbackPlate=`<div class="net-title-plate encyc-title-plate167 title-color-${esc(tone)}" title="${esc(name)}"><span class="net-title-text"><strong class="trophy-name158">${esc(name)}</strong></span></div>`;
 if(imgUrl){
  return `<div class="encyc-trophy-img-wrap167" title="${esc(name)}"><img class="encyc-trophy-img167" src="${esc(imgUrl)}" alt="${esc(name)}" height="44" decoding="async"><div class="net-title-plate encyc-title-plate167 title-color-${esc(tone)}" hidden><span class="net-title-text"><strong class="trophy-name158">${esc(name)}</strong></span></div></div>`;
 }
 return fallbackPlate;
}

const RELATED_TROPHY_RARITY_RANK170={
 normal:0,copper:1,bronze:1,silver:2,gold:3,platina:4,platinum:4,rainbow:5,ultima:6,special:7,image:8
};
function relatedTrophyRarityRank170(it){
 const raw=String(it?.r||'normal').toLowerCase();
 return Object.prototype.hasOwnProperty.call(RELATED_TROPHY_RARITY_RANK170,raw)?RELATED_TROPHY_RARITY_RANK170[raw]:0;
}
function renderRelatedTrophies160(entry){
 const rawItems=Array.isArray(entry?.trophies)?entry.trophies:[];
 if(!rawItems.length)return '';
 const items=rawItems.map((it,idx)=>({it,idx,rank:relatedTrophyRarityRank170(it)}))
  .sort((a,b)=>a.rank-b.rank||a.idx-b.idx)
  .map(x=>x.it);
 return `<section class="intel-related-trophies160" aria-label="相关称号">
  <h3 class="intel-title158">相关称号（${items.length}）</h3>
  <div class="trophy-grid158">${items.map(it=>`<article class="trophy-item158 is-home-plate167" data-rarity="${esc(it.r||'normal')}">
   <div class="trophy-item-top158 is-plate-top167">
    ${renderEncycTrophyPlate167(it)}
    ${it.st==='disc'?'<span class="trophy-tags158"><span class="trophy-tag158 is-disc">绝版</span></span>':''}
   </div>
   <div class="trophy-cond-zh158">${esc(it.cz||it.cj)}${it.nt?' · '+esc(it.nt):''}</div>
   ${it.cj&&normalizeSearch158(it.cj)!==normalizeSearch158(it.cz)?`<div class="trophy-cond-ja158" lang="ja">${esc(it.cj)}</div>`:''}
  </article>`).join('')}</div>
 </section>`;
}

function renderIntelSourcesHtml158(entry){
 const srcs=Array.isArray(entry?.s)?entry.s:[];
 const urls=entry?.u||{};
 return srcs.map(code=>{
  const label=srcLabel158(code);
  const href=urls[code]||urls[label.toLowerCase()]||'';
  if(href&&/^https?:\/\//.test(href)){
   return `<a class="intel-src-tag158" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
  }
  return `<span class="intel-src-tag158">${esc(label)}</span>`;
 }).join('');
}

// ============================================================================
// 2. Compact #detailDialog Layout Pass + Bottom-Most Bilingual Song Intel
// ============================================================================
let detailIntelReqSeq158=0;

function compactDetailDialog158(box,r){
 if(!box||!r)return;
 const dlg=document.getElementById('detailDialog');
 if(dlg)wireDialogLightDismiss158(dlg);

 // 2.1 Apply official CHUNITHM rank color class & move lamps inline into .detail-chart-head91
 const headWrap=box.querySelector('.detail-chart-head91');
 const headP=headWrap?.querySelector(':scope > p');
 const grid=box.querySelector('.detailgrid');

 // 2.1b v188: Compact 3-Edition Fitted Constants Bar (routes into .dt223-fitted-slot when v223 tabbed layout is active)
 box.querySelector('.detail-fitted-strip188')?.remove();
 const fittedSlot223=box.querySelector('.dt223-fitted-slot');
 if((fittedSlot223||headWrap)&&typeof fittedConstantEntry188==='function'){
  const fc=fittedConstantEntry188(r.id,r.level_index,r);
  if(fc){
   const isWE=Number(r.level_index)===5;
   const isDel=Boolean(r.deleted);
   const baseC=Number.isFinite(r.origConstant)?r.origConstant:r.constant;
   const delta=!isWE&&!isDel&&Number.isFinite(baseC)?Number((fc.hyb-baseC).toFixed(2)):null;
   const dCls=delta===null?'':delta>=0.15?' is-up':delta<=-0.15?' is-dn':' is-eq';
   const dTxt=delta===null?'':(delta>0.004?'+':delta<-0.004?'':'±')+(Math.abs(delta)<=0.004?'0.00':delta.toFixed(2));
   const strip=document.createElement('div');
   strip.className='detail-fitted-strip188';
   strip.innerHTML=`<span class="df-tag188">${isWE?'WE 等效拟合':isDel?'删曲拟合':'拟合定数'}</span>`+
    `<b class="df-main188">${fittedSourceLabel188(fc,true)} ${fc.hyb.toFixed(2)}</b>`+
    (dTxt?`<span class="df-delta188${dCls}">${dTxt}</span>`:'')+
    (fc.extOnly
     ?(isDel?'<span class="df-sub188">删除曲 · 现代标尺拟合</span>':'<span class="df-sub188">仅日服 · 站外统计</span>')
     :fc.hasSite&&fc.isOfficialFallback
      ?'<span class="df-sub188">站内实测 · 站外官方兜底</span>'
      :fc.hasSite&&fc.hasExt
       ?`<span class="df-sub188">站内 <b>${fc.site.toFixed(2)}</b> · 站外 <b>${fc.ext.toFixed(2)}</b></span>`
       :'<span class="df-sub188">官方兜底</span>');
   if(fittedSlot223){fittedSlot223.innerHTML='';fittedSlot223.append(strip);}
   else headWrap.after(strip);
  }
 }
 if(box.querySelector('.dt223-shell')){
  // v223 tabbed layout already styled lamps, diff pills, actions & aligned target gaps
 }else{
 if(grid){
  if(r.level_index===5)grid.classList.add('is-we-grid158');
  const rankCellB=grid.children?.[1]?.querySelector('b');
  if(rankCellB){
   const rk=r.played&&typeof rankOf==='function'?String(rankOf(r)||'').toLowerCase():'';
   rankCellB.classList.add('rank-tone158',rk?'rank-'+rk:'rank-none');
  }
 }
 if(grid&&grid.nextElementSibling&&grid.nextElementSibling.tagName==='P'){
  const lampP=grid.nextElementSibling;
  const imgs=[...lampP.querySelectorAll('img.markimg')];
  if(imgs.length&&headP){
   let wrap=headP.querySelector('.detail-lamps-inline158');
   if(!wrap){wrap=document.createElement('span');wrap.className='detail-lamps-inline158';headP.append(document.createElement('br'),wrap);}
   imgs.forEach(img=>wrap.append(img));
  }
  if(!lampP.textContent.trim()&&!lampP.querySelector('img'))lampP.classList.add('detail-empty-p158');
 }

 // Compact verbose combo labels & tag difficulty count for balanced 2+2 / 2+3 (ULT) grid
 const diffWrap=box.querySelector('.difficulty-records');
 if(diffWrap){
  const diffBtns=[...diffWrap.querySelectorAll(':scope > .btn')];
  diffWrap.dataset.diffCount=String(diffBtns.length);
  diffBtns.forEach(btn=>{
   const txt=btn.innerHTML;
   if(/alljustice|fullcombo/i.test(txt)){
    btn.innerHTML=txt
     .replace(/\balljusticecritical\b/gi,'AJC')
     .replace(/\balljustice\b/gi,'AJ')
     .replace(/\bfullcombo\b/gi,'FC');
   }
  });
 }

 // Hide empty legacy note paragraphs
 box.querySelectorAll(':scope > p.note').forEach(p=>{
  if(!p.textContent.trim())p.classList.add('detail-empty-p158');
 });

 // Tighten #detailToLbBtn107 label slightly so 3 buttons fit 1 compact row on 390px
 const lbBtn=box.querySelector('#detailToLbBtn107');
 if(lbBtn&&lbBtn.textContent.includes('查看该谱面排行榜'))lbBtn.textContent='谱面排行榜';

 // 2.2 Group secondary action buttons (#editManualChart, #detailTodoBtn105, #chartHistory79) into 1 tight row
 const extraBar=box.querySelector('.detail-extra');
 const editBtn=box.querySelector('#editManualChart');
 const todoBtn=box.querySelector('#detailTodoBtn105');
 const todoWrap=todoBtn?.closest?.('.v105-toolbar');
 const histBtn=box.querySelector('#chartHistory79');
 const subButtons=[editBtn,todoBtn,histBtn].filter(Boolean);
 if(subButtons.length){
  let subRow=box.querySelector('.detail-subactions158');
  if(!subRow){
   subRow=document.createElement('div');
   subRow.className='detail-subactions158';
   if(extraBar)extraBar.after(subRow);
   else box.append(subRow);
  }
  subButtons.forEach(b=>subRow.append(b));
  if(todoWrap&&!todoWrap.children.length)todoWrap.remove();
 }

 // 2.3 Upgrade plain-text target gaps paragraph into crisp 4-pill strip
 const headings=[...box.querySelectorAll(':scope > h3')];
 const gapHeading=headings.find(h=>h.textContent.trim()==='目标分差');
 if(gapHeading&&gapHeading.nextElementSibling&&gapHeading.nextElementSibling.tagName==='P'&&!gapHeading.nextElementSibling.classList.contains('detail-gaps158')){
  const gapP=gapHeading.nextElementSibling;
  const targets=[['SS',1000000],['SS+',1005000],['SSS',1007500],['SSS+',1009000]];
  const pills=document.createElement('div');
  pills.className='detail-gaps158';
  pills.innerHTML=targets.map(([label,val])=>{
   const hit=r.score!==null&&r.score>=val;
   const txt=r.score===null?'未游玩':hit?'已达成':'-'+((val-r.score).toLocaleString());
   return `<div class="detail-gap-pill158${hit?' is-hit':''}"><b>${label}</b><span>${txt}</span></div>`;
  }).join('');
  gapP.replaceWith(pills);
 }
 }

 // 2.4 Mount #detailSongIntel158 inside .dt223-intel-slot (v223) or at bottom of #detailBody
 box.querySelector('#detailSongIntel158')?.remove();
 const intelHost223=box.querySelector('.dt223-intel-slot')||box;
 const sec=document.createElement('section');
 sec.id='detailSongIntel158';
 sec.className='detail-intel158';
 sec.setAttribute('aria-label','乐曲情报');
 sec.innerHTML=`
  <div class="intel-head158">
   <h3 class="intel-title158">乐曲情报</h3>
   <div class="intel-sources158" id="detailIntelSources158">
    <button type="button" class="btn small intel-more-link158" id="detailOpenIntelExplorer158">情报库</button>
   </div>
  </div>
  <div id="detailIntelContent158"><p class="intel-empty158">正在读取该曲目情报…</p></div>
 `;
 intelHost223.append(sec);
 const openAllBtn=sec.querySelector('#detailOpenIntelExplorer158');
 if(openAllBtn){
  openAllBtn.onclick=()=>{
   if(dlg?.open)dlg.close();
   openSongIntelExplorer158(r.id);
  };
 }

 const reqId=String(++detailIntelReqSeq158);
 sec.dataset.intelReq158=reqId;
 fetchSongIntelById158(r.id).then(entry=>{
  if(!sec.isConnected||sec.dataset.intelReq158!==reqId)return;
  const hostNow=box.querySelector('.dt223-intel-slot')||box;
  if(sec.parentElement!==hostNow||hostNow.lastElementChild!==sec)hostNow.append(sec);
  const contentEl=sec.querySelector('#detailIntelContent158');
  const srcEl=sec.querySelector('#detailIntelSources158');
  if(contentEl)contentEl.innerHTML=renderIntelContentHtml158(entry);
  if(srcEl){
   const srcTags=renderIntelSourcesHtml158(entry);
   const btn=srcEl.querySelector('#detailOpenIntelExplorer158');
   srcEl.innerHTML=srcTags;
   if(btn)srcEl.append(btn);
  }
 }).catch(()=>{
  if(!sec.isConnected||sec.dataset.intelReq158!==reqId)return;
  const contentEl=sec.querySelector('#detailIntelContent158');
  if(contentEl)contentEl.innerHTML='<p class="intel-empty158">乐曲情报暂时无法读取，请稍后重试。</p>';
 });
}

window.compactDetailDialog158=compactDetailDialog158;
if(typeof detail==='function'&&!window.__detailLazyManaged198){
 const detailBefore158=detail;
 detail=function(r){
  const res=detailBefore158.apply(this,arguments);
  try{
   const box=document.getElementById('detailBody');
   if(box&&r)compactDetailDialog158(box,r);
  }catch{}
  return res;
 };
}

// Also apply light-dismiss / non-wrap guarantee on existing #detailDialog immediately
if(typeof document!=='undefined'){
 const d=document.getElementById('detailDialog');
 if(d)wireDialogLightDismiss158(d);
}

// ============================================================================
// 3. Toolbox: 【称号查询】 Trophy Condition Explorer (Excludes Single EXP/MAS/ULT AJ)
// ============================================================================
const TROPHY_RARITIES158=[
 ['all','全部稀有度',''],
 ['normal','普通','#94a3b8'],
 ['silver','银','#64748b'],
 ['gold','金','linear-gradient(180deg,#fff052 0%,#dc9414 55%,#c97b08 100%)'],
 ['platina','白金','linear-gradient(180deg,#ffffff 0%,#ffffea 48%,#ffe696 55%,#fff3c0 100%)'],
 ['rainbow','虹','linear-gradient(135deg,#ec4899,#f59e0b,#10b981,#3b82f6)'],
 ['special','特殊','#1e293b'],
 ['image','版本/专框','#7c3aed']
];
const TROPHY_RARITY_LABELS158={
 normal:'普通',copper:'铜/普通',silver:'银',gold:'金',platina:'白金',platinum:'白金',rainbow:'虹',special:'特殊',image:'版本/专框'
};
const TROPHY_CATS158=[
 ['all','全部分类'],
 ['song_play','曲目游玩与彩蛋'],
 ['mastery','制霸与理论'],
 ['class','段位认定'],
 ['rating','Rating'],
 ['map_unlock','地图与课题'],
 ['chara','角色培养'],
 ['match_team','联机与对战'],
 ['progress','账号进度'],
 ['collab','联动活动'],
 ['discontinued','绝版与赛事']
];
const TROPHY_CAT_MAP158=Object.fromEntries(TROPHY_CATS158);

async function ensureTrophyGuide158(){
 if(trophyGuideCache158)return trophyGuideCache158;
 if(!trophyGuideTask158){
  const url='/asset/trophy-guide158?v='+encodeURIComponent(assetRev158('trophyGuide'));
  trophyGuideTask158=api(url).then(data=>{
   if(!data||!Array.isArray(data.items))throw Error('称号目录暂不可用');
   trophyGuideCache158=data;
   return data;
  }).finally(()=>{trophyGuideTask158=null;});
 }
 return trophyGuideTask158;
}

const cloudOwnedTrophyCache168=new Map();
async function ensureCloudOwnedTrophies168(){
 const sid=typeof siteUser!=='undefined'&&siteUser&&typeof current==='object'&&current?.sourceId?String(current.sourceId):'';
 if(!sid)return null;
 if(cloudOwnedTrophyCache168.has(sid))return cloudOwnedTrophyCache168.get(sid);
 try{
  const res=await api('/api/sources/'+encodeURIComponent(sid)+'/trophies');
  const list=Array.isArray(res?.trophies)?res.trophies:[];
  cloudOwnedTrophyCache168.set(sid,list);
  return list;
 }catch{
  return null;
 }
}
function ownedTrophySets158(extraCloudList=null){
 const ids=new Set(),names=new Set();
 const addOne=t=>{
  if(t==null)return;
  if(typeof t==='number'){if(Number.isFinite(t))ids.add(t);return;}
  if(Number.isFinite(Number(t.id)))ids.add(Number(t.id));
  if(t.name)names.add(normalizeSearch158(t.name));
 };
 const rawList=(typeof current==='object'&&current)?(current.ownedTrophies||current.trophies||current.player?.ownedTrophies||[]):[];
 if(Array.isArray(rawList))for(const t of rawList)addOne(t);
 if(Array.isArray(extraCloudList))for(const t of extraCloudList)addOne(t);
 const equipped=typeof current==='object'&&current?.player?.trophy?current.player.trophy:null;
 const countBeforeEquipped=ids.size+names.size;
 if(equipped)addOne(equipped);
 // Only mark unowned when we actually have a multi-trophy inventory (LXNS only returns the single equipped player.trophy).
 const hasFullInventory=countBeforeEquipped>1||(Array.isArray(extraCloudList)&&extraCloudList.length>1)||(Array.isArray(rawList)&&rawList.length>1);
 return {ids,names,hasFullInventory,hasAny:ids.size>0||names.size>0};
}

function buildSongAliasMap158(){
 const map=new Map();
 const add=(id,arr)=>{
  const sid=Number(id);
  if(!Number.isFinite(sid)||!Array.isArray(arr)||!arr.length)return;
  const prev=map.get(sid)||'';
  const extra=arr.map(a=>normalizeSearch158(a)+(typeof searchNorm173==='function'?' '+searchNorm173(a):'')).filter(Boolean).join(' ');
  if(extra)map.set(sid,prev?prev+' '+extra:extra);
 };
 if(typeof aliasIndex!=='undefined'&&aliasIndex instanceof Map){
  for(const [id,arr] of aliasIndex)add(id,arr);
 }
 if(typeof pinyinData==='object'&&pinyinData){
  for(const [id,arr] of Object.entries(pinyinData))add(id,arr);
 }
 const src=(typeof songAliases==='object'&&songAliases)?songAliases:(typeof BUILTIN_ALIASES==='object'&&BUILTIN_ALIASES?BUILTIN_ALIASES:null);
 const list=Array.isArray(src?.aliases)?src.aliases:Array.isArray(src)?src:[];
 for(const item of list){
  if(item&&item.id!=null&&Array.isArray(item.aliases))add(item.id,item.aliases);
 }
 return map;
}

async function openTrophyGuide158(){
 let dlg=document.getElementById('trophyGuideDialog158');
 if(!dlg){
  dlg=document.createElement('dialog');
  dlg.id='trophyGuideDialog158';
  dlg.className='encyc-dialog158';
  dlg.setAttribute('aria-labelledby','trophyGuideTitle158');
  document.body.append(dlg);
  wireDialogLightDismiss158(dlg);
 }
 dlg.innerHTML=`
  <form method="dialog" class="dialoghead">
   <h2 id="trophyGuideTitle158">称号查询</h2>
   <button class="btn small">关闭</button>
  </form>
  <div class="encyc-body158" id="trophyGuideBody158">
   <div class="trophy-scroll158"><p class="intel-empty158">正在加载 CHUNITHM 称号条件图鉴…</p></div>
  </div>
 `;
 if(!dlg.open)dlg.showModal();

 let data,cloudOwned=null;
 try{[data,cloudOwned]=await Promise.all([ensureTrophyGuide158(),ensureCloudOwnedTrophies168()]);}
 catch(err){
  dlg.querySelector('#trophyGuideBody158').innerHTML=`<div class="trophy-scroll158"><p class="intel-empty158">${esc(err?.message||'称号图鉴加载失败，请稍后重试。')}</p></div>`;
  return;
 }
 if(!dlg.isConnected||!dlg.open)return;

 const owned=ownedTrophySets158(cloudOwned);
 const hasOwnedData=owned.hasAny;
 const hasFullInventory=owned.hasFullInventory;
 const aliasMap=buildSongAliasMap158();
 const songsMap=allCatalogSongsMap158();
 const items=data.items||[];

 // Precompute fast normalized search haystack once (re-index if aliasVersion173 updates)
 const aVer173=(typeof aliasVersion173==='number'?aliasVersion173:0)+':'+(typeof aliasIndex!=='undefined'&&aliasIndex?aliasIndex.size:0);
 if(data._indexed158!==aVer173){
  for(const it of items){
   const songAliasesStr=(it.sids||[]).map(sid=>aliasMap.get(Number(sid))||'').filter(Boolean).join(' ');
   const songTitlesStr=(it.sn||[]).join(' ');
   const rawAll=[it.n,it.cz,it.cj,songTitlesStr,songAliasesStr,it.nt||''].join(' ');
   it._hay158=normalizeSearch158(rawAll)+(typeof searchNorm173==='function'?' '+searchNorm173(rawAll):'');
  }
  data._indexed158=aVer173;
 }

 const state={q:'',rarity:'all',cat:'all',hideDisc:false,cnOnly:false,ownFilter:'all',limit:80};
 const isOwnedItem=it=>(it.id!=null&&owned.ids.has(Number(it.id)))||owned.names.has(normalizeSearch158(it.n));
 const ownedInGuideCount=hasOwnedData?items.reduce((n,it)=>n+(isOwnedItem(it)?1:0),0):0;
 const unownedInGuideCount=items.length-ownedInGuideCount;
 const totalCloudOwnedCount=Array.isArray(cloudOwned)?cloudOwned.length:owned.ids.size;
 const canQuickEquip=Boolean(typeof siteUser!=='undefined'&&siteUser&&typeof current==='object'&&current?.sourceId&&hasOwnedData);
 const cloudByName224=new Map();
 for(const ct of (Array.isArray(cloudOwned)?cloudOwned:[])){
  if(ct?.name)cloudByName224.set(normalizeSearch158(ct.name),ct);
 }
 const body=dlg.querySelector('#trophyGuideBody158');
 body.innerHTML=`
  <div class="encyc-toolbar158">
   <div class="encyc-search-row158">
    <input type="search" id="trophySearch158" placeholder="搜索称号、曲名或角色" autocomplete="off" aria-label="搜索称号">
    <label class="encyc-toggle158"><input type="checkbox" id="trophyHideDisc158"><span>隐藏绝版</span></label>
    <label class="encyc-toggle158"><input type="checkbox" id="trophyCnOnly158"><span>仅国服可拿</span></label>
   </div>
   ${hasFullInventory?`<div class="trophy-own-seg224" id="trophyOwnSeg224" role="group" aria-label="已拥有与未拥有对比筛选">
    <button type="button" class="encyc-chip158 is-active" data-tr-own="all">全部 (${items.length.toLocaleString()})</button>
    <button type="button" class="encyc-chip158" data-tr-own="owned">✓ 已拥有 (${ownedInGuideCount.toLocaleString()})</button>
    <button type="button" class="encyc-chip158" data-tr-own="unowned">未拥有 (${unownedInGuideCount.toLocaleString()})</button>
   </div>`:''}
   <div class="encyc-pills158" id="trophyRarityBar158" role="group" aria-label="按稀有度筛选">
    ${TROPHY_RARITIES158.filter(([id])=>id!=='special'||items.some(it=>it.r==='special')).map(([id,label,dot])=>`<button type="button" class="encyc-chip158${id==='all'?' is-active':''}" data-tr-rarity="${id}">${dot?`<i class="r-dot158" style="background:${dot}"></i>`:''}${esc(label)}</button>`).join('')}
   </div>
   <div class="encyc-pills158 is-scroll158" id="trophyCatBar158" role="group" aria-label="按分类筛选">
    ${TROPHY_CATS158.map(([id,label])=>`<button type="button" class="encyc-chip158${id==='all'?' is-active':''}" data-tr-cat="${id}">${esc(label)}</button>`).join('')}
   </div>
   <div class="encyc-stats-line158">
    <span id="trophyHitCount158"></span>
    <span>${hasFullInventory?`图鉴已拥有 ${ownedInGuideCount} / ${items.length}（账户共持有 ${totalCloudOwnedCount} 个称号，支持直接装备）`:'落雪仅提供当前佩戴称号，使用 DeepChuni 直连同步后即可全量对比已拥有/未拥有并一键装备'}</span>
   </div>
  </div>
  <div class="trophy-scroll158" id="trophyScroll158">
   <div class="trophy-grid158" id="trophyGrid158"></div>
   <div id="trophyMoreWrap158"></div>
  </div>
 `;

 let filtered=[];
 let renderedCount=0;

 const renderTrophyCardHtml=it=>{
  const rNorm=it.r==='copper'?'normal':it.r==='platinum'?'platina':(it.r||'normal');
  const cLabel=TROPHY_CAT_MAP158[it.c]||'其他';
  const ownedHit=hasOwnedData&&isOwnedItem(it);
  const showJa=Boolean(it.cj&&normalizeSearch158(it.cj)!==normalizeSearch158(it.cz));
  const songChips=(it.sids||[]).slice(0,4).map((sid,idx)=>{
   const sObj=songsMap.get(Number(sid));
   const label=sObj?.title||it.sn?.[idx]||('#'+sid);
   return `<button type="button" class="trophy-song-btn158" data-tr-song="${Number(sid)}" title="查看 ${esc(label)} 详情">♪ ${esc(label)}</button>`;
  }).join('');
  return `<article class="trophy-item158 is-home-plate167" data-rarity="${esc(rNorm)}">
   <div class="trophy-item-top158 is-plate-top167">
    ${renderEncycTrophyPlate167(it)}
    <span class="trophy-tags158">
     <span class="trophy-tag158">${esc(cLabel)}</span>
     ${it.st==='disc'?'<span class="trophy-tag158 is-disc">绝版</span>':''}
     ${it.cn===false?'<span class="trophy-tag158">JP</span>':''}
     ${ownedHit?'<span class="trophy-tag158 is-owned">✓ 已拥有</span>':(hasFullInventory?'<span class="trophy-tag158 is-unowned">未拥有</span>':'')}
     ${ownedHit&&canQuickEquip?`<button type="button" class="trophy-equip-btn224" data-tr-equip="${esc(String(cloudByName224.get(normalizeSearch158(it.n))?.id??it.id??''))}" data-tr-equip-name="${esc(it.n)}">装备</button>`:''}
    </span>
   </div>
   <div class="trophy-cond-zh158">${esc(it.cz||it.cj||'条件见官方说明')}${it.nt?' · '+esc(it.nt):''}${it.guide?' · <a href="https://info-chunithm.sega.jp/8226/" target="_blank" rel="noopener noreferrer">官方适用范围</a>':''}</div>
   ${showJa?`<div class="trophy-cond-ja158" lang="ja">${esc(it.cj)}</div>`:''}
   ${songChips?`<div class="trophy-songs158">${songChips}</div>`:''}
  </article>`;
 };

 const renderList=()=>{
  const terms=normalizeSearch158(state.q).split(/\s+/).filter(Boolean);
  const normTerms=terms.map(t=>typeof searchNorm173==='function'?searchNorm173(t):t);
  filtered=items.filter(it=>{
   if(state.rarity!=='all'){
    const r=it.r==='copper'?'normal':it.r==='platinum'?'platina':it.r;
    if(r!==state.rarity)return false;
   }
   if(state.cat!=='all'&&it.c!==state.cat)return false;
   if(state.hideDisc&&it.st==='disc')return false;
   if(state.cnOnly&&it.cn===false)return false;
   if(state.ownFilter==='owned'&&!isOwnedItem(it))return false;
   if(state.ownFilter==='unowned'&&isOwnedItem(it))return false;
   if(terms.length&&!terms.every((t,i)=>it._hay158.includes(t)||(normTerms[i]&&it._hay158.includes(normTerms[i]))))return false;
   return true;
  });
  const hitEl=body.querySelector('#trophyHitCount158');
  if(hitEl)hitEl.innerHTML=`共收录 <b>${items.length.toLocaleString()}</b> 个称号 · 当前命中 <b>${filtered.length.toLocaleString()}</b> 个`;
  const rule=data.characterRule;
  if(rule&&state.rarity==='platina'&&(state.cat==='all'||state.cat==='chara')&&state.ownFilter!=='owned'){
   const text=normalizeSearch158([rule.n,rule.cz,rule.nt].join(' '));
   const ranks=Object.entries(rule.eligible);
   const nameTerms=terms.filter(term=>!text.includes(term));
   const matches=nameTerms.length?[...new Set(ranks.flatMap(([,names])=>names))].filter(name=>nameTerms.every(t=>normalizeSearch158(name).includes(t))):[];
   if(!nameTerms.length||matches.length){
    const examples=matches.slice(0,5).map(name=>name+'（'+ranks.filter(([,names])=>names.includes(name)).map(([rank])=>rank==='150'?'150 级白金':'200 级虹').join('、')+'）');
    const nt=examples.length?examples.join('；')+(matches.length>examples.length?' 等 '+matches.length+' 个匹配角色':''):rule.nt;
    filtered.unshift({...rule,nt});
   }
  }
  renderedCount=0;
  paintSlice(false);
  const sc=body.querySelector('#trophyScroll158');
  if(sc)sc.scrollTop=0;
 };

 const syncTrophyMoreBtn=()=>{
  const moreEl=body.querySelector('#trophyMoreWrap158');
  if(!moreEl)return;
  if(filtered.length>renderedCount){
   let btn=moreEl.querySelector('#trophyLoadMore158');
   if(!btn){
    moreEl.innerHTML=`<button type="button" class="btn encyc-loadmore158" id="trophyLoadMore158"></button>`;
    btn=moreEl.querySelector('#trophyLoadMore158');
    btn.onclick=()=>{
     const sc=body.querySelector('#trophyScroll158');
     const gridEl=body.querySelector('#trophyGrid158');
     let anchorEl=null,beforeTop=0;
     if(sc&&gridEl){
      const scTop=sc.getBoundingClientRect().top;
      for(const ch of gridEl.children){
       const r=ch.getBoundingClientRect();
       if(r.bottom>scTop+1){anchorEl=ch;beforeTop=r.top;break;}
      }
     }
     const prevScTop=sc?sc.scrollTop:0;
     state.limit+=100;
     paintSlice(true);
     if(sc){
      if(anchorEl&&anchorEl.isConnected){
       const delta=anchorEl.getBoundingClientRect().top-beforeTop;
       if(Math.abs(delta)>1)sc.scrollTop+=delta;
      }else if(Math.abs(sc.scrollTop-prevScTop)>1){
       sc.scrollTop=prevScTop;
      }
     }
    };
   }
   btn.textContent=`加载更多（已显示 ${renderedCount} / ${filtered.length}）`;
  }else{
   moreEl.innerHTML='';
  }
 };

 const paintSlice=(append=false)=>{
  const gridEl=body.querySelector('#trophyGrid158');
  const moreEl=body.querySelector('#trophyMoreWrap158');
  if(!filtered.length){
   renderedCount=0;
   gridEl.innerHTML='<p class="intel-empty158" style="grid-column:1/-1;padding:18px 0;text-align:center">没有找到符合条件的称号，试试减少关键词或切换分类。</p>';
   moreEl.innerHTML='';
   return;
  }
  const nextEnd=Math.min(filtered.length,state.limit);
  if(append&&renderedCount>0){
   const chunk=filtered.slice(renderedCount,nextEnd);
   if(chunk.length){
    gridEl.insertAdjacentHTML('beforeend',chunk.map(renderTrophyCardHtml).join(''));
    renderedCount+=chunk.length;
   }
  }else{
   const slice=filtered.slice(0,nextEnd);
   gridEl.innerHTML=slice.map(renderTrophyCardHtml).join('');
   renderedCount=slice.length;
  }
  syncTrophyMoreBtn();
 };

 body.querySelector('#trophyGrid158').addEventListener('click',async e=>{
  const eqBtn=e.target?.closest?.('[data-tr-equip]');
  if(eqBtn){
   const tid=Number(eqBtn.dataset.trEquip);
   const tname=eqBtn.dataset.trEquipName||'';
   if(!Number.isFinite(tid)||!current?.sourceId)return;
   eqBtn.disabled=true;
   try{
    const curPref=typeof preferences==='function'?preferences():(current.preferences||{});
    const res=await api('/api/sources/'+encodeURIComponent(current.sourceId)+'/preferences',{method:'PATCH',body:JSON.stringify({...curPref,trophyId:tid})});
    if(res?.preferences){current.preferences=res.preferences;if(typeof savePreferences==='function')savePreferences(res.preferences);}
    if(typeof renderHome==='function')renderHome();
    toast('已装备称号「'+tname+'」');
   }catch(err){toast(err?.message||'装备称号失败');}finally{eqBtn.disabled=false;}
   return;
  }
  const btn=e.target?.closest?.('[data-tr-song]');
  if(!btn)return;
  openSongDetailById158(btn.dataset.trSong,dlg);
 });
 let timer=null;
 body.querySelector('#trophySearch158').oninput=e=>{
  clearTimeout(timer);
  timer=setTimeout(()=>{state.q=e.target.value;state.limit=80;renderList();},120);
 };
 body.querySelector('#trophyHideDisc158').onchange=e=>{state.hideDisc=e.target.checked;state.limit=80;renderList();};
 body.querySelector('#trophyCnOnly158').onchange=e=>{state.cnOnly=e.target.checked;state.limit=80;renderList();};
 body.querySelectorAll('[data-tr-own]').forEach(btn=>{
  btn.onclick=()=>{
   state.ownFilter=btn.dataset.trOwn||'all';state.limit=80;
   body.querySelectorAll('[data-tr-own]').forEach(b=>b.classList.toggle('is-active',b===btn));
   renderList();
  };
 });

 body.querySelectorAll('[data-tr-rarity]').forEach(btn=>{
  btn.onclick=()=>{
   state.rarity=btn.dataset.trRarity;state.limit=80;
   body.querySelectorAll('[data-tr-rarity]').forEach(b=>b.classList.toggle('is-active',b===btn));
   renderList();
  };
 });
 body.querySelectorAll('[data-tr-cat]').forEach(btn=>{
  btn.onclick=()=>{
   state.cat=btn.dataset.trCat;state.limit=80;
   body.querySelectorAll('[data-tr-cat]').forEach(b=>b.classList.toggle('is-active',b===btn));
   renderList();
  };
 });
 renderList();
}

// ============================================================================
// 4. Toolbox: 【乐曲情报】 Full-Catalog Song Intel Browser (Master-Detail + Mobile Accordion)
// ============================================================================
const INTEL_FACETS158=[
 ['all','全部情报'],
 ['wikiwiki','CHUNITHM Wiki'],
 ['port','移植 / 联动'],
 ['tenkaichi','天下一 / KOP'],
 ['map_task','地图与课题曲'],
 ['lore','曲名典故 / 彩蛋'],
 ['contest','公募 / 企划'],
 ['special','删曲 / 特殊']
];

async function openSongIntelExplorer158(initialSongId=null){
 let dlg=document.getElementById('songIntelDialog158');
 if(!dlg){
  dlg=document.createElement('dialog');
  dlg.id='songIntelDialog158';
  dlg.className='encyc-dialog158';
  dlg.setAttribute('aria-labelledby','songIntelTitle158');
  document.body.append(dlg);
  wireDialogLightDismiss158(dlg);
 }
 dlg.innerHTML=`
  <form method="dialog" class="dialoghead">
   <h2 id="songIntelTitle158">乐曲情报</h2>
   <button class="btn small">关闭</button>
  </form>
  <div class="encyc-body158" id="songIntelBody158">
   <div class="trophy-scroll158"><p class="intel-empty158">正在加载全曲情报索引…</p></div>
  </div>
 `;
 if(!dlg.open)dlg.showModal();

 let idxData;
 try{idxData=await ensureSongIntelIndex158();}
 catch(err){
  dlg.querySelector('#songIntelBody158').innerHTML=`<div class="trophy-scroll158"><p class="intel-empty158">${esc(err?.message||'乐曲情报索引加载失败，请稍后重试。')}</p></div>`;
  return;
 }
 if(!dlg.isConnected||!dlg.open)return;

 const songsMap=allCatalogSongsMap158();
 const aliasMap=buildSongAliasMap158();
 const items=idxData.items||[];
 const genres=[...new Set(items.map(x=>x.g).filter(Boolean))];
 const aVer173=(typeof aliasVersion173==='number'?aliasVersion173:0)+':'+(typeof aliasIndex!=='undefined'&&aliasIndex?aliasIndex.size:0);
 if(idxData._indexed158!==aVer173){
  for(const it of items){
   const aliasStr=aliasMap.get(Number(it.id))||'';
   const rawAll=[it.ti,it.ar,it.g,it.p,it.q,aliasStr,String(it.id)].join(' ');
   it._hay158=normalizeSearch158(rawAll)+(typeof searchNorm173==='function'?' '+searchNorm173(rawAll):'');
  }
  idxData._indexed158=aVer173;
 }

 const state={q:'',facet:'all',genre:'all',sort:'rich',selectedId:initialSongId!=null?Number(initialSongId):(items[0]?.id??null),limit:60};
 const body=dlg.querySelector('#songIntelBody158');
 body.innerHTML=`
  <div class="encyc-toolbar158">
   <div class="encyc-search-row158">
    <input type="search" id="intelSearch158" placeholder="搜曲名 / 曲师 / 别名 / 移植 / 天下一 / 课题曲 / 曲名典故…" autocomplete="off" aria-label="搜索乐曲情报">
    <select id="intelGenre158" aria-label="按分类筛选">
     <option value="all">全部风格</option>
     ${genres.map(g=>`<option value="${esc(g)}">${esc(g)}</option>`).join('')}
    </select>
    <select id="intelSort158" aria-label="排序方式">
     <option value="rich">按情报完整度</option>
     <option value="date_desc">收录日期最新</option>
     <option value="date_asc">收录日期最早</option>
     <option value="title">按曲名排序</option>
    </select>
   </div>
   <div class="encyc-pills158 is-scroll158" id="intelFacetBar158" role="group" aria-label="按情报主题筛选">
    ${INTEL_FACETS158.map(([id,label])=>`<button type="button" class="encyc-chip158${id==='all'?' is-active':''}" data-intel-facet="${id}">${esc(label)}</button>`).join('')}
   </div>
   <div class="encyc-stats-line158">
    <span id="intelHitCount158"></span>
    <span>资料来源 · CHUNITHM Wiki、RemyWiki</span>
   </div>
  </div>
  <div class="intel-split158">
   <div class="intel-list-pane158" id="intelListPane158"></div>
   <div class="intel-reader-pane158" id="intelReaderPane158"></div>
  </div>
 `;

 let filtered=[];
 let readerReqSeq=0;
 let intelRenderedEnd=0;
 let intelRenderedIds=new Set();

 const renderIntelRowHtml=it=>{
  const sel=it.id===state.selectedId;
  const srcTag=srcLabel158(it.s?.[0]);
  return `<div class="intel-list-item158${sel?' is-selected':''}" role="button" tabindex="0" data-intel-id="${Number(it.id)}">
   <img src="/jacket/${Number(it.id)}?v=90" width="44" height="44" loading="lazy" decoding="async" alt="">
   <div class="intel-item-copy158">
    <div class="intel-item-title158">${esc(it.ti)}</div>
    <div class="intel-item-sub158">${esc(it.ar||'')} · ${esc(it.g||'')} · ${esc(srcTag)}</div>
    <div class="intel-item-prev158">${esc(it.p||'点击查看详情')}</div>
   </div>
   <div class="intel-inline-detail158" data-inline-box="${Number(it.id)}"></div>
  </div>`;
 };

 const renderReader=async(item,inlineContainer=null)=>{
  const pane=body.querySelector('#intelReaderPane158');
  if(!item){
   if(pane)pane.innerHTML='<p class="intel-empty158">从左侧选择一首乐曲查看完整中日双语情报。</p>';
   return;
  }
  const req=++readerReqSeq;
  const loadingHtml='<p class="intel-empty158">正在读取该曲目详细情报…</p>';
  if(inlineContainer)inlineContainer.innerHTML=loadingHtml;
  if(pane){
   pane.innerHTML=`
    <div class="intel-reader-hero158">
     <img src="/jacket/${Number(item.id)}?v=90" width="72" height="72" decoding="async" alt="">
     <div>
      <h3>${esc(item.ti)}</h3>
      <p>${esc(item.ar||'')} · ${esc(item.g||'')}${item.d?' · '+esc(item.d):''}</p>
     </div>
     <button type="button" class="btn small gold" id="intelOpenDetailBtn158">查看成绩详情 →</button>
    </div>
    <div id="intelReaderBody158">${loadingHtml}</div>
   `;
   pane.querySelector('#intelOpenDetailBtn158').onclick=()=>openSongDetailById158(item.id,dlg);
  }
  const entry=await fetchSongIntelById158(item.id).catch(()=>null);
  if(req!==readerReqSeq||!dlg.isConnected)return;
  const fullHtml=`
   <div class="intel-head158" style="margin-bottom:8px">
    <span class="intel-title158">乐曲情报</span>
    <span class="intel-sources158">${renderIntelSourcesHtml158(entry)}</span>
   </div>
   ${renderIntelContentHtml158(entry)}
  `;
  const rb=pane?.querySelector('#intelReaderBody158');
  if(rb)rb.innerHTML=fullHtml;
  if(inlineContainer){
   inlineContainer.innerHTML=fullHtml+`<div style="margin-top:8px"><button type="button" class="btn small gold" data-inline-detail158="${Number(item.id)}" style="width:auto;min-height:30px;height:30px;margin:0">查看歌曲成绩详情 →</button></div>`;
  }
 };

 const renderList=()=>{
  const terms=normalizeSearch158(state.q).split(/\s+/).filter(Boolean);
  const normTerms=terms.map(t=>typeof searchNorm173==='function'?searchNorm173(t):t);
  filtered=items.filter(it=>{
   if(state.genre!=='all'&&it.g!==state.genre)return false;
   if(state.facet==='wikiwiki'){
    if(!(it.s||[]).includes('w'))return false;
   }else if(state.facet!=='all'){
    if(!(it.t||[]).includes(state.facet))return false;
   }
   if(terms.length&&!terms.every((t,i)=>it._hay158.includes(t)||(normTerms[i]&&it._hay158.includes(normTerms[i]))))return false;
   return true;
  });
  filtered.sort((a,b)=>{
   if(state.sort==='date_desc')return String(b.d||'').localeCompare(String(a.d||''))||(b.id-a.id);
   if(state.sort==='date_asc')return String(a.d||'9999').localeCompare(String(b.d||'9999'))||(a.id-b.id);
   if(state.sort==='title')return String(a.ti||'').localeCompare(String(b.ti||''),'ja');
   return ((b.s||[]).includes('w')?2000:0)-( (a.s||[]).includes('w')?2000:0 )||((b.l||0)-(a.l||0))||(b.id-a.id);
  });
  const hitEl=body.querySelector('#intelHitCount158');
  if(hitEl){
   const wikiCnt=items.filter(x=>(x.s||[]).includes('w')).length;
   hitEl.innerHTML=`共收录 <b>${items.length.toLocaleString()}</b> 首乐曲情报（含 <b>${wikiCnt}</b> 首含 CHUNITHM Wiki 情报）· 命中 <b>${filtered.length.toLocaleString()}</b> 首`;
  }
  if(state.selectedId!=null&&!filtered.some(x=>x.id===state.selectedId)){
   state.selectedId=filtered[0]?.id??null;
  }
  intelRenderedEnd=0;
  intelRenderedIds=new Set();
  paintList(false);
  const lp=body.querySelector('#intelListPane158');
  if(lp)lp.scrollTop=0;
  const selItem=filtered.find(x=>x.id===state.selectedId)||filtered[0]||null;
  renderReader(selItem);
 };

 const syncIntelMoreBtn=listEl=>{
  let moreBtn=listEl.querySelector('#intelLoadMore158');
  if(filtered.length>intelRenderedEnd){
   if(!moreBtn){
    listEl.insertAdjacentHTML('beforeend','<button type="button" class="btn encyc-loadmore158" id="intelLoadMore158"></button>');
    moreBtn=listEl.querySelector('#intelLoadMore158');
    moreBtn.onclick=()=>{
     const scTop=listEl.getBoundingClientRect().top;
     let anchorEl=null,beforeTop=0;
     for(const ch of listEl.children){
      if(ch===moreBtn)continue;
      const r=ch.getBoundingClientRect();
      if(r.bottom>scTop+1){anchorEl=ch;beforeTop=r.top;break;}
     }
     const prevListTop=listEl.scrollTop;
     state.limit+=80;
     paintList(true);
     if(anchorEl&&anchorEl.isConnected){
      const delta=anchorEl.getBoundingClientRect().top-beforeTop;
      if(Math.abs(delta)>1)listEl.scrollTop+=delta;
     }else if(Math.abs(listEl.scrollTop-prevListTop)>1){
      listEl.scrollTop=prevListTop;
     }
    };
   }
   moreBtn.textContent=`加载更多（已显示 ${intelRenderedIds.size} / ${filtered.length}）`;
  }else if(moreBtn){
   moreBtn.remove();
  }
 };

 const paintList=(append=false)=>{
  const listEl=body.querySelector('#intelListPane158');
  if(!filtered.length){
   intelRenderedEnd=0;
   intelRenderedIds=new Set();
   listEl.innerHTML='<p class="intel-empty158" style="padding:18px 0;text-align:center">未找到匹配的乐曲情报。</p>';
   return;
  }
  const nextEnd=Math.min(filtered.length,state.limit);
  if(append&&intelRenderedEnd>0){
   const chunk=filtered.slice(intelRenderedEnd,nextEnd).filter(it=>!intelRenderedIds.has(it.id));
   intelRenderedEnd=nextEnd;
   if(chunk.length){
    for(const it of chunk)intelRenderedIds.add(it.id);
    const html=chunk.map(renderIntelRowHtml).join('');
    const moreBtn=listEl.querySelector('#intelLoadMore158');
    if(moreBtn)moreBtn.insertAdjacentHTML('beforebegin',html);
    else listEl.insertAdjacentHTML('beforeend',html);
   }
   syncIntelMoreBtn(listEl);
   return;
  }
  const slice=filtered.slice(0,nextEnd);
  // Make sure selectedId is included if opened via deep link
  if(state.selectedId!=null&&!slice.some(x=>x.id===state.selectedId)){
   const hit=filtered.find(x=>x.id===state.selectedId);
   if(hit)slice.unshift(hit);
  }
  intelRenderedEnd=nextEnd;
  intelRenderedIds=new Set(slice.map(x=>x.id));
  listEl.innerHTML=slice.map(renderIntelRowHtml).join('');
  syncIntelMoreBtn(listEl);
 };

 const listPane=body.querySelector('#intelListPane158');
 listPane.addEventListener('click',e=>{
  const detBtn=e.target?.closest?.('[data-inline-detail158]');
  if(detBtn){
   e.stopPropagation();
   openSongDetailById158(detBtn.dataset.inlineDetail158,dlg);
   return;
  }
  const rowEl=e.target?.closest?.('[data-intel-id]');
  if(!rowEl)return;
  const id=Number(rowEl.dataset.intelId);
  const item=filtered.find(x=>x.id===id)||items.find(x=>x.id===id);
  if(!item)return;
  const isMobile=window.matchMedia('(max-width: 820px)').matches;
  if(isMobile){
   const wasExpanded=rowEl.classList.contains('is-expanded');
   listPane.querySelectorAll('.intel-list-item158.is-expanded').forEach(x=>x.classList.remove('is-expanded'));
   if(!wasExpanded){
    rowEl.classList.add('is-expanded');
    state.selectedId=id;
    renderReader(item,rowEl.querySelector('[data-inline-box]'));
   }
  }else{
   state.selectedId=id;
   listPane.querySelectorAll('.intel-list-item158.is-selected').forEach(x=>x.classList.remove('is-selected'));
   rowEl.classList.add('is-selected');
   renderReader(item);
  }
 });
 listPane.addEventListener('keydown',e=>{
  if(e.key!=='Enter'&&e.key!==' ')return;
  const rowEl=e.target?.closest?.('[data-intel-id]');
  if(rowEl){e.preventDefault();rowEl.click();}
 });

 let timer=null;
 body.querySelector('#intelSearch158').oninput=e=>{
  clearTimeout(timer);
  timer=setTimeout(()=>{state.q=e.target.value;state.limit=60;renderList();},120);
 };
 body.querySelector('#intelGenre158').onchange=e=>{state.genre=e.target.value;state.limit=60;renderList();};
 body.querySelector('#intelSort158').onchange=e=>{state.sort=e.target.value;state.limit=60;renderList();};
 body.querySelectorAll('[data-intel-facet]').forEach(btn=>{
  btn.onclick=()=>{
   state.facet=btn.dataset.intelFacet;state.limit=60;
   body.querySelectorAll('[data-intel-facet]').forEach(b=>b.classList.toggle('is-active',b===btn));
   renderList();
  };
 });
 renderList();
}

// ============================================================================
// 5. Register 【称号查询】 & 【乐曲情报】 in Toolbox (HOME_TOOL_LIST)
// ============================================================================
if(typeof HOME_TOOL_LIST!=='undefined'&&Array.isArray(HOME_TOOL_LIST)){
 const registerTool158=(tool)=>{
  if(HOME_TOOL_LIST.some(x=>x.id===tool.id))return;
  const storyIdx=HOME_TOOL_LIST.findIndex(x=>x.id==='storyArchive');
  const insertAt=storyIdx>=0?storyIdx+1:Math.min(HOME_TOOL_LIST.length,9);
  HOME_TOOL_LIST.splice(insertAt,0,tool);
 };
 registerTool158({
  id:'trophyGuide158',
  homeId:'homeTrophyGuide158',
  shortLabel:'称号查询',
  label:'称号查询',
  icon:'',
  desc:'检索全系列称号获取条件与稀有度（已排除常规红/白/黑 AJ 谱面称号）',
  run:()=>openTrophyGuide158()
 });
 registerTool158({
  id:'songIntel158',
  homeId:'homeSongIntel158',
  shortLabel:'乐曲情报',
  label:'乐曲情报',
  icon:'',
  desc:'查阅全曲 Wiki 情报、收录历史、移植联动与曲名典故（中/日双语）',
  run:()=>openSongIntelExplorer158()
 });
}

window.openTrophyGuide158=openTrophyGuide158;
window.clearOwnedTrophyCache168=()=>cloudOwnedTrophyCache168.clear();
window.openSongIntelExplorer158=openSongIntelExplorer158;
window.fetchSongIntelById158=fetchSongIntelById158;
if(typeof document!=='undefined'){
 document.addEventListener('error',e=>{
  const img=e.target;
  if(img&&img.tagName==='IMG'&&img.classList?.contains('encyc-trophy-img167')){
   img.hidden=true;
   if(img.nextElementSibling)img.nextElementSibling.hidden=false;
  }
 },true);
}
})();
