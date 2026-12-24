// DeepChuni v244 · CHUNITHM-NET Faithful Penguin Dress-Up Studio (7 Slots, 14 Official Layers)
(()=>{
 const LS_OUTFIT_KEY='chuni-penguin-outfit244';
 const LS_RENDER_KEY='chuni-penguin-render303';
 const LS_SQ_RENDER_KEY='chuni-penguin-sq304';
 const LS_AVDATA_SIG_KEY='chuni-penguin-avsig304';
 const DEFAULTS={wear:1100001,head:1200001,face:1300001,skin:1400001,item:1500001,front:1600001,back:1700001};
 // All 218 non-default HEAD items either hide default hair or bake their own crest (3200101 silver, 3200201 gold, 2200013 ribbon, 2200017 headphones) directly into tex/<id>.
 const showDefaultPenguinHair301=headId=>!headId||Number(headId)===DEFAULTS.head;
 const SLOTS=[
  {key:'wear',label:'服装',en:'WEAR'},
  {key:'head',label:'头饰',en:'HEAD'},
  {key:'face',label:'脸部',en:'FACE'},
  {key:'skin',label:'鞋套',en:'SKIN'},
  {key:'item',label:'手持',en:'ITEM'},
  {key:'front',label:'前景',en:'FRONT'},
  {key:'back',label:'背景',en:'BACK'}
 ];
 let wardrobeCache=null,wardrobeTask=null;
 let draftOutfit=null,activeSlot='wear',searchQ='',curPage=1;
 const PAGE_SIZE=36;

 function normalizeOutfit(raw){
  const out={...DEFAULTS};
  if(raw&&typeof raw==='object'){
   for(const s of SLOTS){
    const v=Math.floor(Number(raw[s.key]));
    if(Number.isFinite(v)&&v>0)out[s.key]=v;
   }
  }
  return out;
 }

 function loadSavedOutfitMeta245(){
  const cloud=typeof siteUser!=='undefined'&&siteUser?.preferences?.penguinOutfit;
  const curSrcOutfit=typeof current!=='undefined'&&current?.penguin?.outfit&&typeof current.penguin.outfit==='object'?current.penguin.outfit:null;
  const cloudObj=(cloud&&typeof cloud==='object')?cloud:null;
  const curObj=curSrcOutfit?{...curSrcOutfit,source:(current?.meta?.authMethod==='rinnet'||current?.meta?.authMethod==='shironet'||current?.meta?.authMethod==='munet')?current.meta.authMethod:'direct',syncedAt:Number(current?.penguin?.readAt||0)||0,rawNames:current?.penguin?.rawNames||null}:null;
  const cloudAt=Number(cloudObj?.syncedAt||0)||0;
  const curAt=Number(curObj?.syncedAt||0)||0;
  const srcObj=(cloudObj&&curObj)?(curAt>cloudAt?curObj:cloudObj):(cloudObj||curObj);
  if(srcObj){
   const norm=normalizeOutfit(srcObj);
   const sig=SLOTS.map(s=>norm[s.key]).join(',');
   try{
    const prevRaw=localStorage.getItem(LS_OUTFIT_KEY);
    const prevNorm=prevRaw?normalizeOutfit(JSON.parse(prevRaw)):null;
    const prevSig=prevNorm?SLOTS.map(s=>prevNorm[s.key]).join(','):'';
    if(prevSig!==sig){
     localStorage.setItem(LS_OUTFIT_KEY,JSON.stringify(norm));
     localStorage.removeItem(LS_RENDER_KEY);
    }
   }catch{}
   return {
    outfit:norm,
    source:String(srcObj.source||'manual'),
    syncedAt:Number(srcObj.syncedAt||0)||0,
    rawNames:(srcObj.rawNames&&typeof srcObj.rawNames==='object')?srcObj.rawNames:null
   };
  }
  try{
   const raw=localStorage.getItem(LS_OUTFIT_KEY);
   if(raw){
    const parsed=JSON.parse(raw);
    return {outfit:normalizeOutfit(parsed),source:String(parsed?.source||'manual'),syncedAt:Number(parsed?.syncedAt||0)||0,rawNames:null};
   }
  }catch{}
  return {outfit:{...DEFAULTS},source:'default',syncedAt:0,rawNames:null};
 }

 function loadSavedOutfit(){
  return loadSavedOutfitMeta245().outfit;
 }

 function hasCustomPenguinOutfit244(){
  const cur=loadSavedOutfit();
  return SLOTS.some(s=>cur[s.key]!==DEFAULTS[s.key]);
 }

 function getPenguinPreviewDataUrl244(){
  try{
   const cached=localStorage.getItem(LS_RENDER_KEY);
   if(cached&&cached.startsWith('data:image/'))return cached;
  }catch{}
  return '';
 }

 function getPenguinAvatarHeadDataUrl304(){
  try{
   const cached=localStorage.getItem(LS_SQ_RENDER_KEY);
   if(cached&&cached.startsWith('data:image/'))return cached;
  }catch{}
  return getPenguinPreviewDataUrl244();
 }

 function itemNameById(id){
  if(!wardrobeCache?.items)return '#'+id;
  const hit=wardrobeCache.items.find(x=>x.id===Number(id));
  return hit?hit.name:('#'+id);
 }

 function getPenguinOutfitLines244(outfit){
  const o=normalizeOutfit(outfit||loadSavedOutfit());
  return SLOTS.map(s=>{
   const id=o[s.key];
   const nm=wardrobeCache?itemNameById(id):(id===DEFAULTS[s.key]?'默认':'#'+id);
   return `${s.label}：${nm}`;
  });
 }

 function getPenguinOutfitSummary244(outfit){
  const o=normalizeOutfit(outfit||loadSavedOutfit());
  const changed=SLOTS.filter(s=>o[s.key]!==DEFAULTS[s.key]);
  if(!changed.length)return '默认企鹅（点击进入 7 部位换装）';
  if(wardrobeCache?.items){
   return changed.slice(0,3).map(s=>`${s.label}:${itemNameById(o[s.key])}`).join(' · ')+(changed.length>3?` 等${changed.length}件`:'');
  }
  return `已自定义 ${changed.length} 个部位装扮`;
 }

 async function ensurePenguinWardrobe244(){
  if(wardrobeCache)return wardrobeCache;
  if(!wardrobeTask){
   const rev=(typeof CLIENT_ASSET_REVS141!=='undefined'&&CLIENT_ASSET_REVS141?.penguinWardrobe)||'244';
   wardrobeTask=api('/asset/penguin-wardrobe244?v='+encodeURIComponent(rev)).then(d=>{
    if(!d||!Array.isArray(d.items))throw Error('企鹅装扮目录加载失败');
    wardrobeCache=d;
    return d;
   }).finally(()=>{wardrobeTask=null;});
  }
  return wardrobeTask;
 }

 const texUrl=id=>`/penguin-asset/tex/${encodeURIComponent(id)}?v=244`;
 const iconUrl=id=>`/penguin-asset/icon/${encodeURIComponent(id)}?v=244`;
 const baseUrl=name=>`/penguin-asset/base/${encodeURIComponent(name)}?v=303`;

 function loadImageCrossOrigin(url){
  return new Promise(resolve=>{
   const img=new Image();
   img.crossOrigin='anonymous';
   img.onload=()=>resolve(img);
   img.onerror=()=>resolve(null);
   img.src=url;
  });
 }

 // Exact 2x official CHUNITHM-NET 14-layer Canvas compositor (544 x 660)
 async function renderPenguinCanvas244(outfit){
  const o=normalizeOutfit(outfit||loadSavedOutfit());
  const useHair=showDefaultPenguinHair301(o.head);
  const urls={
   hair:useHair?baseUrl('hair'):null,
   face:baseUrl('face'),
   handR:baseUrl('hand_r'),
   handL:baseUrl('hand_l'),
   skin:texUrl(o.skin),
   wear:o.wear?texUrl(o.wear):null,
   head:o.head?texUrl(o.head):null,
   faceCover:o.face!==DEFAULTS.face?texUrl(o.face):null,
   item:o.item!==DEFAULTS.item?texUrl(o.item):null,
   front:o.front!==DEFAULTS.front?texUrl(o.front):null,
   back:o.back!==DEFAULTS.back?texUrl(o.back):null
  };
  const keys=Object.keys(urls);
  const loaded=await Promise.all(keys.map(k=>urls[k]?loadImageCrossOrigin(urls[k]):Promise.resolve(null)));
  const im={};
  keys.forEach((k,i)=>{im[k]=loaded[i];});

  const cv=document.createElement('canvas');
  cv.width=544;cv.height=660;
  const ctx=cv.getContext('2d');
  if(!ctx)throw Error('浏览器不支持 Canvas 合成');

  // z100: back (544x588 at 0,50)
  if(im.back)ctx.drawImage(im.back,0,50,544,588);
  // z101 & z102: skin feet (from 256x512 skin texture: r=(0,408,84,104)->(168,560), l=(84,408,84,104)->(294,560))
  if(im.skin){
   const sw=im.skin.naturalWidth||256,sh=im.skin.naturalHeight||512;
   const fy=Math.round(sh*408/512),fh=sh-fy,fw=Math.round(sw*84/256);
   ctx.drawImage(im.skin,0,fy,fw,fh,168,560,84,104);
   ctx.drawImage(im.skin,fw,fy,fw,fh,294,560,84,104);
  }
  // z103: default hair tuft (92x156 at 220,42)
  if(im.hair)ctx.drawImage(im.hair,220,42,92,156);
  // z104: skin body (256x408 at 144,186)
  if(im.skin){
   const sw=im.skin.naturalWidth||256,sh=im.skin.naturalHeight||512;
   const bh=Math.round(sh*408/512);
   ctx.drawImage(im.skin,0,0,sw,bh,144,186,256,408);
  }
  // z105: wear (516x436 at 14,212)
  if(im.wear)ctx.drawImage(im.wear,14,212,516,436);
  // z106: base eyes + beak (116x128 at 214,200)
  if(im.face)ctx.drawImage(im.face,214,200,116,128);
  // z107: faceCover (232x208 at 156,192)
  if(im.faceCover)ctx.drawImage(im.faceCover,156,192,232,208);
  // z108: head (400x300 at 74,56)
  if(im.head)ctx.drawImage(im.head,74,56,400,300);
  // z109: flippers (72x144 at r:104,356 and l:368,356)
  if(im.handR)ctx.drawImage(im.handR,104,356,72,144);
  if(im.handL)ctx.drawImage(im.handL,368,356,72,144);
  // z109 & z110: item_r (-5deg at 18,100) & item_l (+5deg at 326,100) from 400x544 split in half
  if(im.item){
   const iw=im.item.naturalWidth||400,ih=im.item.naturalHeight||544,half=Math.floor(iw/2);
   ctx.save();
   ctx.translate(18+100,100+272);
   ctx.rotate(-5*Math.PI/180);
   ctx.drawImage(im.item,0,0,half,ih,-100,-272,200,544);
   ctx.restore();
   ctx.save();
   ctx.translate(326+100,100+272);
   ctx.rotate(5*Math.PI/180);
   ctx.drawImage(im.item,half,0,iw-half,ih,-100,-272,200,544);
   ctx.restore();
  }
  // z111: front (544x588 at 0,60 -> exact 2x of official 272x294 at left:0, top:30)
  if(im.front)ctx.drawImage(im.front,0,60,544,588);
  return cv;
 }

 function makeSquarePenguinAvatar304(sourceCanvas){
  const sq=document.createElement('canvas');
  sq.width=256;sq.height=256;
  const sctx=sq.getContext('2d');
  if(sctx){
   const sw=sourceCanvas.width||544,sh=sourceCanvas.height||660;
   // Frame an upper-body bust portrait (hat/crest + face/glasses + collar/chest/hands) so 44-68px avatars stay crisp
   let topY=56;
   try{
    const s2=sourceCanvas.getContext('2d');
    const px=s2?s2.getImageData(0,0,sw,Math.min(sh,340)).data:null;
    if(px){
     let found=-1;
     for(let y=0;y<Math.min(sh,340)&&found<0;y++){
      const ro=y*sw*4;
      for(let x=40;x<sw-40;x++){if(px[ro+x*4+3]>18){found=y;break;}}
     }
     if(found>=0)topY=found;
    }
   }catch{}
   const cy0=Math.max(0,topY-16);
   const cy1=Math.min(sh,Math.max(cy0+360,468));
   const side=Math.min(sw,Math.max(320,cy1-cy0));
   const sx=Math.max(0,Math.min(sw-side,Math.round(sw/2-side/2)));
   const sy=Math.max(0,Math.min(sh-side,cy0));
   const grad=sctx.createRadialGradient(128,108,18,128,128,176);
   grad.addColorStop(0,'#ffffff');
   grad.addColorStop(0.62,'#e8f3ff');
   grad.addColorStop(1,'#d5e6fb');
   sctx.fillStyle=grad;
   sctx.fillRect(0,0,256,256);
   sctx.drawImage(sourceCanvas,sx,sy,side,side,0,0,256,256);
  }
  let sqUrl='';
  try{sqUrl=sq.toDataURL('image/webp',0.88);}catch{}
  // WebKit / iOS Safari returns data:image/png for image/webp; use JPEG fallback (<20KB) so it never exceeds 130KB server cap!
  if(!sqUrl||!sqUrl.startsWith('data:image/webp'))sqUrl=sq.toDataURL('image/jpeg',0.90);
  try{localStorage.setItem(LS_SQ_RENDER_KEY,sqUrl);}catch{}
  return sqUrl;
 }

 async function cacheRenderedPenguin244(outfit){
  const cv=await renderPenguinCanvas244(outfit);
  let dataUrl='';
  try{dataUrl=cv.toDataURL('image/webp',0.88);}catch{}
  if(!dataUrl||!dataUrl.startsWith('data:image/webp'))dataUrl=cv.toDataURL('image/png');
  try{localStorage.setItem(LS_RENDER_KEY,dataUrl);}catch{}
  const sqUrl=makeSquarePenguinAvatar304(cv);
  return {canvas:cv,dataUrl,sqUrl};
 }

 async function savePenguinOutfit244(outfit){
  const clean=normalizeOutfit(outfit);
  const payloadObj={...clean,source:'manual',syncedAt:Date.now()};
  try{localStorage.setItem(LS_OUTFIT_KEY,JSON.stringify(payloadObj));}catch{}
  const rendered=await cacheRenderedPenguin244(clean);
  if(typeof siteUser!=='undefined'&&siteUser){
   const res=await api('/api/account/preferences',{
    method:'PUT',
    body:JSON.stringify({penguinOutfit:payloadObj})
   });
   if(res?.preferences)siteUser.preferences=res.preferences;
   else siteUser.preferences={...(siteUser.preferences||{}),penguinOutfit:payloadObj};
  }
  // If user currently equipped custom penguin as partner, live-refresh sidebar art & square avatarData!
  const isEquippedAvatar=typeof current!=='undefined'&&!!current&&typeof preferences==='function'&&preferences()?.avatar==='custom-penguin-244';
  if(isEquippedAvatar&&typeof current!=='undefined'&&current&&typeof persistPreferences==='function'){
   const sqUrl=rendered.sqUrl||makeSquarePenguinAvatar304(rendered.canvas);
   try{localStorage.setItem(LS_AVDATA_SIG_KEY,SLOTS.map(s=>clean[s.key]).join(','));}catch{}
   await persistPreferences({...preferences(),avatar:'custom-penguin-244',avatarData:sqUrl,autoSyncAvatar:false});
  }
  if(localStorage.getItem('chuni-partner')==='custom-penguin-244'||isEquippedAvatar){
   if(typeof selectPartner==='function')selectPartner('custom-penguin-244');
  }
  const pgHost=document.getElementById('myPenguinStageHost245');
  if(pgHost)renderMyPenguinStage245(pgHost);
  const homeStage=document.querySelector('#homeVirtualAvatar297 .home-penguin-stage297');
  if(homeStage)homeStage.innerHTML=rendered.dataUrl?`<img class="home-penguin-cached389" src="${rendered.dataUrl}" alt="" decoding="async" width="272" height="330">`:buildStageLayersHtml(clean);
  return {outfit:clean,dataUrl:rendered.dataUrl,sqUrl:rendered.sqUrl,canvas:rendered.canvas};
 }

 async function equipCustomPenguinAsAvatar244(isDraft=false){
  const saved=await savePenguinOutfit244(draftOutfit||loadSavedOutfit());
  const sqUrl=saved.sqUrl||makeSquarePenguinAvatar304(saved.canvas);
  try{localStorage.setItem(LS_AVDATA_SIG_KEY,SLOTS.map(s=>saved.outfit[s.key]).join(','));}catch{}
  if(isDraft&&typeof settingsDraft!=='undefined'&&settingsDraft){
   settingsDraft.avatar='custom-penguin-244';
   settingsDraft.avatarData=sqUrl;
   settingsDraft.autoSyncAvatar=false;
   const chk=$('#profileAutoSyncAvatar107');if(chk)chk.checked=false;
   const crop=$('#avatarCrop');if(crop)crop.hidden=true;
   if(typeof editorImage!=='undefined'&&editorImage){try{editorImage.close();}catch{}editorImage=null;}
   const prev=$('#avatarPreview');
   if(prev){prev.src=sqUrl;if(typeof frameAvatarHead138==='function')frameAvatarHead138(prev);}
   toast('已选定企鹅头像，点击“保存资料卡”即可生效');
   return saved;
  }
  if(typeof current!=='undefined'&&current&&typeof persistPreferences==='function'){
   const p={...preferences(),avatar:'custom-penguin-244',avatarData:sqUrl,autoSyncAvatar:false};
   await persistPreferences(p);
  }
  if(typeof selectPartner==='function')selectPartner('custom-penguin-244');
  toast('已将我的企鹅设为玩家头像与主页看板');
  return saved;
 }

 function buildStageLayersHtml(o){
  const useHair=showDefaultPenguinHair301(o.head);
  return `
   <div class="pg244-stage-inner">
    ${o.back!==DEFAULTS.back?`<div class="pg244-layer pg244-back"><img src="${texUrl(o.back)}" decoding="async" alt=""></div>`:''}
    <div class="pg244-layer pg244-foot-r"><img src="${texUrl(o.skin)}" decoding="async" alt=""></div>
    <div class="pg244-layer pg244-foot-l"><img src="${texUrl(o.skin)}" decoding="async" alt=""></div>
    ${useHair?`<div class="pg244-layer pg244-hair"><img src="${baseUrl('hair')}" decoding="async" alt=""></div>`:''}
    <div class="pg244-layer pg244-skin"><img src="${texUrl(o.skin)}" decoding="async" alt=""></div>
    ${o.wear?`<div class="pg244-layer pg244-wear"><img src="${texUrl(o.wear)}" decoding="async" alt=""></div>`:''}
    <div class="pg244-layer pg244-face"><img src="${baseUrl('face')}" decoding="async" alt=""></div>
    ${o.face!==DEFAULTS.face?`<div class="pg244-layer pg244-facecover"><img src="${texUrl(o.face)}" decoding="async" alt=""></div>`:''}
    ${o.head?`<div class="pg244-layer pg244-head"><img src="${texUrl(o.head)}" decoding="async" alt=""></div>`:''}
    <div class="pg244-layer pg244-hand-r"><img src="${baseUrl('hand_r')}" decoding="async" alt=""></div>
    <div class="pg244-layer pg244-hand-l"><img src="${baseUrl('hand_l')}" decoding="async" alt=""></div>
    ${o.item!==DEFAULTS.item?`<div class="pg244-layer pg244-item-r"><img src="${texUrl(o.item)}" decoding="async" alt=""></div><div class="pg244-layer pg244-item-l"><img src="${texUrl(o.item)}" decoding="async" alt=""></div>`:''}
    ${o.front!==DEFAULTS.front?`<div class="pg244-layer pg244-front"><img src="${texUrl(o.front)}" decoding="async" alt=""></div>`:''}
   </div>
  `;
 }

 let homePenguinWarmSig389='';
 function buildHomePenguinStageHtml244(outfit){
  const o=normalizeOutfit(outfit||loadSavedOutfit());
  const cached=getPenguinPreviewDataUrl244();
  if(cached)return `<img class="home-penguin-cached389" src="${cached}" alt="" decoding="async" width="272" height="330">`;
  return buildStageLayersHtml(o);
 }
 function warmHomePenguinCache389(outfit){
  const o=normalizeOutfit(outfit||loadSavedOutfit());
  const sig=SLOTS.map(s=>o[s.key]).join(',');
  if(getPenguinPreviewDataUrl244()||homePenguinWarmSig389===sig)return;
  homePenguinWarmSig389=sig;
  const run=()=>{
   cacheRenderedPenguin244(o).then(res=>{
    if(!res?.dataUrl)return;
    const stage=document.querySelector('#homeVirtualAvatar297 .home-penguin-stage297');
    if(stage&&stage.querySelector('.pg244-stage-inner')){
     stage.innerHTML=`<img class="home-penguin-cached389" src="${res.dataUrl}" alt="" decoding="async" width="272" height="330">`;
    }
   }).catch(()=>{homePenguinWarmSig389='';});
  };
  if(typeof requestIdleCallback==='function')requestIdleCallback(run,{timeout:2500});
  else setTimeout(run,800);
 }

 function getOrCreateDialog(){
  let dlg=document.getElementById('penguinDressDialog244');
  if(!dlg){
   dlg=document.createElement('dialog');
   dlg.id='penguinDressDialog244';
   dlg.className='pg244-dialog';
   document.body.appendChild(dlg);
  }
  return dlg;
 }

 function paintDressupUI(dlg){
  const items=wardrobeCache?.items||[];
  const counts={};
  for(const s of SLOTS)counts[s.key]=0;
  for(const it of items)counts[it.slot]=(counts[it.slot]||0)+1;

  const q=searchQ.trim().normalize('NFKC').toLowerCase();
  const slotItems=items.filter(it=>it.slot===activeSlot&&(!q||it.name.normalize('NFKC').toLowerCase().includes(q)||String(it.id).includes(q)));
  const totalPages=Math.max(1,Math.ceil(slotItems.length/PAGE_SIZE));
  if(curPage>totalPages)curPage=totalPages;
  if(curPage<1)curPage=1;
  const pageItems=slotItems.slice((curPage-1)*PAGE_SIZE,curPage*PAGE_SIZE);
  const curEquippedId=draftOutfit[activeSlot];
  const activeSlotMeta=SLOTS.find(s=>s.key===activeSlot)||SLOTS[0];

  const stageEl=dlg.querySelector('#pg244Stage');
  if(stageEl)stageEl.innerHTML=buildStageLayersHtml(draftOutfit);

  const slotsBar=dlg.querySelector('#pg244EquippedBar');
  if(slotsBar){
   slotsBar.innerHTML=SLOTS.map(s=>{
    const id=draftOutfit[s.key];
    const isDef=id===DEFAULTS[s.key];
    const nm=itemNameById(id);
    return `<button type="button" class="pg244-eq-chip${s.key===activeSlot?' is-active':''}${!isDef?' is-custom':''}" data-pg-slot="${s.key}" title="${esc(s.label)}：${esc(nm)}"><em>${esc(s.label)}</em><span>${esc(isDef?'默认':nm)}</span></button>`;
   }).join('');
  }

  const tabsEl=dlg.querySelector('#pg244Tabs');
  if(tabsEl){
   tabsEl.innerHTML=SLOTS.map(s=>`<button type="button" class="pg244-tab${s.key===activeSlot?' is-active':''}" data-pg-slot="${s.key}" role="tab" aria-selected="${s.key===activeSlot}">${esc(s.label)} <small>${counts[s.key]||0}</small></button>`).join('');
  }

  const gridEl=dlg.querySelector('#pg244Grid');
  if(gridEl){
   gridEl.innerHTML=pageItems.map(it=>{
    const sel=it.id===curEquippedId;
    return `<button type="button" class="pg244-item${sel?' is-selected':''}" data-pg-pick="${it.id}" aria-pressed="${sel}" title="${esc(it.name)} (ID ${it.id})"><span class="pg244-item-icon"><img src="${iconUrl(it.id)}" loading="lazy" decoding="async" width="76" height="76" alt="${esc(it.name)}">${sel?'<i class="pg244-check">✓</i>':''}</span><span class="pg244-item-name">${esc(it.name)}</span></button>`;
   }).join('')||'<p class="empty">没有匹配的装扮部件</p>';
  }

  const metaEl=dlg.querySelector('#pg244SlotMeta');
  if(metaEl){
   metaEl.textContent=`${activeSlotMeta.label} (${activeSlotMeta.en}) · 当前：${itemNameById(curEquippedId)} · 共 ${slotItems.length} 件`;
  }

  const pagerEl=dlg.querySelector('#pg244Pager');
  if(pagerEl){
   pagerEl.innerHTML=`<button type="button" class="btn small" id="pg244Prev" ${curPage<=1?'disabled':''}>上一页</button><span>第 ${curPage} / ${totalPages} 页</span><button type="button" class="btn small" id="pg244Next" ${curPage>=totalPages?'disabled':''}>下一页</button>`;
   const prev=pagerEl.querySelector('#pg244Prev'),next=pagerEl.querySelector('#pg244Next');
   if(prev)prev.onclick=()=>{curPage--;paintDressupUI(dlg);dlg.querySelector('.pg244-wardrobe-scroll')?.scrollTo?.(0,0);};
   if(next)next.onclick=()=>{curPage++;paintDressupUI(dlg);dlg.querySelector('.pg244-wardrobe-scroll')?.scrollTo?.(0,0);};
  }
 }

 async function openPenguinDressup244(initialSlot){
  if(typeof initialSlot==='string'&&SLOTS.some(s=>s.key===initialSlot)){
   activeSlot=initialSlot;curPage=1;searchQ='';
  }
  const dlg=getOrCreateDialog();
  draftOutfit=loadSavedOutfit();
  dlg.innerHTML=`
   <div class="dialoghead pg244-dialoghead">
    <div><h2>企鹅装扮 <small class="pg244-sub">CHUNITHM-NET AVATAR CUSTOMIZE</small></h2></div>
    <button type="button" class="textbtn pg244-close-btn" id="pg244Close">关闭</button>
   </div>
   <div class="pg244-body" id="pg244Body"><p role="status" class="pg244-loading">正在加载企鹅装扮目录…</p></div>
  `;
  dlg.querySelector('#pg244Close').onclick=()=>dlg.close();
  if(typeof DialogStack!=='undefined')DialogStack.open(dlg);else if(!dlg.open)dlg.showModal();
  try{
   await ensurePenguinWardrobe244();
   if(!dlg.open)return;
   const body=dlg.querySelector('#pg244Body');
   body.innerHTML=`
    <div class="pg244-layout">
     <aside class="pg244-preview-col">
      <div class="pg244-stage-box">
       <div class="pg244-stage" id="pg244Stage"></div>
      </div>
      <div class="pg244-eq-bar" id="pg244EquippedBar"></div>
      <div class="pg244-actions">
       <button type="button" class="btn primary small" id="pg244SaveBtn">保存装扮</button>
       <button type="button" class="btn gold small" id="pg244EquipBtn">设为头像与看板</button>
       <button type="button" class="btn small" id="pg244RandomBtn">随机搭配</button>
       <button type="button" class="btn small" id="pg244ResetBtn">还原默认</button>
       <button type="button" class="btn small" id="pg244DownloadBtn">下载 PNG</button>
      </div>
     </aside>
     <section class="pg244-wardrobe-col">
      <div class="pg244-tabs" id="pg244Tabs" role="tablist" aria-label="企鹅装扮部位"></div>
      <div class="pg244-filter-row">
       <input type="search" id="pg244Search" value="${esc(searchQ)}" placeholder="搜索当前部位名称或 ID…" autocomplete="off" aria-label="搜索装扮部件">
       <button type="button" class="btn small" id="pg244ClearSlot">卸下当前部位</button>
      </div>
      <div class="pg244-slot-meta" id="pg244SlotMeta"></div>
      <div class="pg244-wardrobe-scroll">
       <div class="pg244-grid" id="pg244Grid"></div>
      </div>
      <div class="pg244-pager" id="pg244Pager"></div>
     </section>
    </div>
   `;

   body.addEventListener('click',e=>{
    const tabBtn=e.target.closest('[data-pg-slot]');
    if(tabBtn){
     const nextSlot=tabBtn.dataset.pgSlot;
     if(nextSlot&&nextSlot!==activeSlot){activeSlot=nextSlot;curPage=1;searchQ='';const si=body.querySelector('#pg244Search');if(si)si.value='';paintDressupUI(dlg);}
     return;
    }
    const pickBtn=e.target.closest('[data-pg-pick]');
    if(pickBtn){
     const id=Number(pickBtn.dataset.pgPick);
     if(Number.isFinite(id)){
      draftOutfit[activeSlot]=id;
      paintDressupUI(dlg);
     }
    }
   });

   let stimer;
   body.querySelector('#pg244Search').oninput=e=>{
    searchQ=e.target.value;curPage=1;
    clearTimeout(stimer);
    stimer=setTimeout(()=>paintDressupUI(dlg),120);
   };
   body.querySelector('#pg244ClearSlot').onclick=()=>{
    draftOutfit[activeSlot]=DEFAULTS[activeSlot];
    paintDressupUI(dlg);
   };
   body.querySelector('#pg244ResetBtn').onclick=()=>{
    draftOutfit={...DEFAULTS};
    paintDressupUI(dlg);
    toast('已还原默认企鹅造型（点击保存后生效）');
   };
   body.querySelector('#pg244RandomBtn').onclick=()=>{
    const bySlot={};
    for(const it of wardrobeCache.items)(bySlot[it.slot]||=[]).push(it.id);
    for(const s of SLOTS){
     const list=bySlot[s.key]||[DEFAULTS[s.key]];
     draftOutfit[s.key]=list[Math.floor(Math.random()*list.length)];
    }
    paintDressupUI(dlg);
   };
   body.querySelector('#pg244SaveBtn').onclick=async e=>{
    const b=e.currentTarget;b.disabled=true;b.textContent='保存中…';
    try{
     await savePenguinOutfit244(draftOutfit);
     toast('企鹅装扮已保存，可在「我的企鹅」或角色库中选用');
    }catch(err){toast('保存失败：'+(err?.message||err));}
    finally{b.disabled=false;b.textContent='保存装扮';}
   };
   body.querySelector('#pg244EquipBtn').onclick=async e=>{
    const b=e.currentTarget;b.disabled=true;b.textContent='装备中…';
    try{
     await equipCustomPenguinAsAvatar244(false);
     if(window.DeepChuni107?.setMyCharaSubMode)window.DeepChuni107.setMyCharaSubMode('penguin');
     dlg.close();
     const charaHost=document.getElementById('versionCharacterHost137');
     if(charaHost&&window.DeepChuni107?.renderMyCharactersSection)window.DeepChuni107.renderMyCharactersSection(charaHost,false);
    }catch(err){toast('装备失败：'+(err?.message||err));}
    finally{b.disabled=false;b.textContent='设为头像与看板';}
   };
   body.querySelector('#pg244DownloadBtn').onclick=async e=>{
    const b=e.currentTarget;b.disabled=true;
    try{
     const cv=await renderPenguinCanvas244(draftOutfit);
     const url=cv.toDataURL('image/png');
     const a=document.createElement('a');
     a.href=url;a.download='deepchuni-penguin.png';a.click();
     toast('已导出高清企鹅装扮 PNG');
    }catch(err){toast('导出失败：'+(err?.message||err));}
    finally{b.disabled=false;}
   };

   paintDressupUI(dlg);
  }catch(err){
   if(!dlg.open)return;
   dlg.querySelector('#pg244Body').innerHTML=`<p role="alert">${esc(err?.message||'加载失败')}</p><button type="button" class="btn" id="pg244Retry">重试</button>`;
   dlg.querySelector('#pg244Retry').onclick=()=>openPenguinDressup244();
  }
 }

 // Hydrate cached render automatically if user has saved outfit on cloud/localStorage
 window.addEventListener('load',()=>{
  setTimeout(()=>{
   const saved=loadSavedOutfit();
   const sig=SLOTS.map(s=>saved[s.key]).join(',');
   const hasAny=SLOTS.some(s=>saved[s.key]!==DEFAULTS[s.key]);
   // current is still null on a slow load; preferences() reads current.preferences.
   const equippedAv=typeof current!=='undefined'&&!!current&&typeof preferences==='function'&&preferences()?.avatar==='custom-penguin-244';
   const needSqRefresh=equippedAv&&localStorage.getItem(LS_AVDATA_SIG_KEY)!==sig;
   if((hasAny&&!getPenguinPreviewDataUrl244())||needSqRefresh){
    cacheRenderedPenguin244(saved).then(async rendered=>{
     if(localStorage.getItem('chuni-partner')==='custom-penguin-244'&&typeof selectPartner==='function')selectPartner('custom-penguin-244');
     if(needSqRefresh&&rendered?.canvas&&typeof current!=='undefined'&&current&&typeof persistPreferences==='function'){
      const sqUrl=rendered.sqUrl||makeSquarePenguinAvatar304(rendered.canvas);
      try{localStorage.setItem(LS_AVDATA_SIG_KEY,sig);}catch{}
      await persistPreferences({...preferences(),avatar:'custom-penguin-244',avatarData:sqUrl,autoSyncAvatar:false});
     }
    }).catch(()=>{});
   }
  },800);
 });

 // Register into Toolbox (HOME_TOOL_LIST)
 if(typeof HOME_TOOL_LIST!=='undefined'&&Array.isArray(HOME_TOOL_LIST)){
  if(!HOME_TOOL_LIST.some(x=>x.id==='penguinDressup')){
   const cardIdx=HOME_TOOL_LIST.findIndex(x=>x.id==='share');
   const insertAt=cardIdx>=0?cardIdx:HOME_TOOL_LIST.length;
   HOME_TOOL_LIST.splice(insertAt,0,{
    id:'penguinDressup',
    homeId:'homePenguinDressup244',
    shortLabel:'企鹅装扮',
    label:'企鹅装扮',
    icon:'',
    desc:'7 部位企鹅换装，保存后可在角色库装备',
    run:openPenguinDressup244
   });
  }
 }

 async function renderMyPenguinStage245(host){
  if(!host||!host.isConnected)return;
  const meta=loadSavedOutfitMeta245();
  const o=meta.outfit;
  const customizedCount=SLOTS.filter(s=>o[s.key]!==DEFAULTS[s.key]).length;
  const isDirect=meta.source==='direct';
  const syncedTimeTxt=meta.syncedAt?new Date(meta.syncedAt).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}):'';
  const statusPill=isDirect
   ?`直连同步${syncedTimeTxt?' · '+syncedTimeTxt:''}`
   :(customizedCount?`已穿戴 ${customizedCount} 件装扮`:'默认企鹅造型');

  const paintSlots=()=>{
   const cardsHost=host.querySelector('#myPenguinPartsGrid245');
   if(!cardsHost)return;
   cardsHost.innerHTML=SLOTS.map(s=>{
    const id=o[s.key];
    const isDef=id===DEFAULTS[s.key];
    const rawFallback=meta.rawNames?.[s.key]||'';
    const displayName=wardrobeCache?itemNameById(id):(isDef?(rawFallback||'默认'):(rawFallback||'#'+id));
    return `<button type="button" class="pg245-part-card${!isDef?' is-custom':''}" data-pg245-open-slot="${s.key}" title="点击调整 ${esc(s.label)}">
     <span class="pg245-part-icon"><img src="${iconUrl(id)}" loading="lazy" decoding="async" width="54" height="54" alt="${esc(displayName)}"></span>
     <span class="pg245-part-meta"><em>${esc(s.label)} <small>${s.en}</small></em><b>${esc(isDef&&!rawFallback?'默认 (ノーマル)':displayName)}</b></span>
    </button>`;
   }).join('');
  };

  host.innerHTML=`
   <div class="net-chara-console137 pg245-console">
    <div class="net-chara-top137">
     <div class="net-chara-title-block137">
      <small class="net-chara-eyebrow137">CHUNITHM-NET AVATAR STAGE</small>
      <div class="net-chara-kpis137">
       <span class="net-chara-kpi137">我的企鹅 <b>${esc(statusPill)}</b></span>
       <span class="net-chara-kpi137">已换装部位 <b>${customizedCount} / 7</b></span>
      </div>
     </div>
     <div class="net-chara-actions137 pg245-top-actions">
      <button type="button" class="btn small primary" id="myPenguinDressBtn245">去换装</button>
      <button type="button" class="btn small gold" id="myPenguinEquipBtn245">设为头像与看板</button>
      <button type="button" class="btn small" id="myPenguinDownloadBtn245">下载 PNG</button>
     </div>
    </div>
   </div>
   <div class="pg245-showcase">
    <div class="pg245-stage-panel">
     <div class="pg244-stage-box pg245-stage-box">
      <div class="pg244-stage">${buildStageLayersHtml(o)}</div>
     </div>
     ${isDirect?'<p class="pg245-stage-tip">当前企鹅穿搭已通过 DeepChuni 直连从 CHUNITHM-NET 同步，点击任意部位或「去换装」可继续自由搭配。</p>':''}
    </div>
    <div class="pg245-parts-panel">
     <div class="pg245-parts-head"><b>当前穿戴（7 部位）</b><small>点击部位直接换装</small></div>
     <div class="pg245-parts-grid" id="myPenguinPartsGrid245"></div>
    </div>
   </div>
  `;
  paintSlots();

  host.querySelector('#myPenguinDressBtn245')?.addEventListener('click',()=>openPenguinDressup244());
  host.querySelector('#myPenguinEquipBtn245')?.addEventListener('click',async e=>{
   const b=e.currentTarget;b.disabled=true;b.textContent='装备中…';
   try{await equipCustomPenguinAsAvatar244(false);}
   catch(err){toast('装备失败：'+(err?.message||err));}
   finally{b.disabled=false;b.textContent='设为头像与看板';}
  });
  host.querySelector('#myPenguinDownloadBtn245')?.addEventListener('click',async e=>{
   const b=e.currentTarget;b.disabled=true;
   try{
    const cv=await renderPenguinCanvas244(o);
    const a=document.createElement('a');
    a.href=cv.toDataURL('image/png');a.download='deepchuni-my-penguin.png';a.click();
    toast('已导出企鹅装扮 PNG');
   }catch(err){toast('导出失败：'+(err?.message||err));}
   finally{b.disabled=false;}
  });
  host.querySelector('#myPenguinPartsGrid245')?.addEventListener('click',e=>{
   const btn=e.target.closest('[data-pg245-open-slot]');
   if(btn)openPenguinDressup244(btn.dataset.pg245OpenSlot);
  });

  if(!wardrobeCache){
   ensurePenguinWardrobe244().then(()=>{if(host.isConnected)paintSlots();}).catch(()=>{});
  }
 }

 window.openPenguinDressup244=openPenguinDressup244;
 window.hasCustomPenguinOutfit244=hasCustomPenguinOutfit244;
 window.getPenguinPreviewDataUrl244=getPenguinPreviewDataUrl244;
 window.getPenguinAvatarHeadDataUrl304=getPenguinAvatarHeadDataUrl304;
 window.getPenguinOutfitSummary244=getPenguinOutfitSummary244;
 window.getPenguinOutfitLines244=getPenguinOutfitLines244;
 window.equipCustomPenguinAsAvatar244=equipCustomPenguinAsAvatar244;
 window.savePenguinOutfit244=savePenguinOutfit244;
 window.renderMyPenguinStage245=renderMyPenguinStage245;
 window.loadSavedPenguinMeta245=loadSavedOutfitMeta245;
 window.buildPenguinStageHtml244=outfit=>buildStageLayersHtml(normalizeOutfit(outfit||loadSavedOutfit()));
 window.buildHomePenguinStageHtml244=buildHomePenguinStageHtml244;
 window.warmHomePenguinCache389=warmHomePenguinCache389;
})();
