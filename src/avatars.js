let avatarCatalogueTask=null,avatarCatalogue=null,avatarLibrarySession=0,avatarLibraryMode='live',avatarLibraryOwner=null;
let avatarLibraryIdentityChoice=null,avatarLibraryIdentitySelected='';
let avatarLibraryState={search:'',series:'',label:'',favoritesOnly:false,sort:'recent',page:1,pageSize:Number(read('chuni-avatar-pagesize',24))||24};
let avatarSeriesOptionsCache245=null,avatarLabelsBySeries245=null,avatarByIdMap245=null;
const storedAvatarFavorites=read('chuni-avatar-favorites',[]);
const avatarFavoriteIds=new Set((Array.isArray(storedAvatarFavorites)?storedAvatarFavorites:[]).filter(id=>typeof id==='string'));
async function ensureAvatarCatalogue(){
 if(avatarCatalogue)return avatarCatalogue;
 if(!avatarCatalogueTask)avatarCatalogueTask=api('/api/avatars?v=244').then(data=>{
  if(!Array.isArray(data.avatars)||!data.avatars.length)throw Error('角色目录暂时不可用');
  avatarCatalogue=data;avatarSeriesOptionsCache245=null;avatarLabelsBySeries245=null;
  avatarByIdMap245=new Map(data.avatars.map(a=>[a.id,a]));
  AVATARS.splice(0,AVATARS.length,...data.avatars);
  if(current)syncPartnerFromProfile(preferences());return data;
 }).finally(()=>avatarCatalogueTask=null);
 return avatarCatalogueTask;
}
function avatarLibraryName(id){
 if(id==='custom-penguin-244')return '我的换装企鹅';
 return AVATARS.find(a=>a.id===id)?.name||(id?.startsWith('character-')?'角色 #'+id.slice(10):'已选角色');
}
function avatarLibrarySelectionMode(mode){return ['wish','leaderboard','card','mychara','mp192'].includes(mode);}
function avatarLibraryIntroText245(mode){
 return mode==='card'?'选择要摆在自制名片上的角色。':mode==='mychara'?'选择任意角色查看全身立绘、获取方式与故事。':mode==='mp192'?'选择要在多人联机房间中使用的 Avatar 虚拟形象。':mode==='leaderboard'?'选择匿名上榜时使用的角色。':mode==='wish'?'选择用于匿名心愿和评论的虚拟角色，选好后返回许愿箱。':mode==='draft'?'选好后点击下方“保存资料卡”就会生效。':'点击即可将左侧头像与看板 Avatar 一并更换为对应角色。';
}
function getAvatarSeriesOptions245(all){
 if(avatarSeriesOptionsCache245)return avatarSeriesOptionsCache245;
 const map=new Map();
 const labelsBySeries=new Map();
 for(let i=0;i<all.length;i++){
  const a=all[i];
  if(a.series==='deepchuni'&&!map.has('deepchuni'))map.set('deepchuni',a.seriesName);
 }
 for(let i=0;i<all.length;i++){
  const a=all[i];
  if(a.series&&!map.has(a.series))map.set(a.series,a.seriesName);
  if(a.series&&a.label){
   let set=labelsBySeries.get(a.series);
   if(!set){set=new Set();labelsBySeries.set(a.series,set);}
   set.add(a.label);
  }
 }
 avatarSeriesOptionsCache245=[...map.entries()];
 avatarLabelsBySeries245=labelsBySeries;
 return avatarSeriesOptionsCache245;
}
function setAvatarBgAnimPaused245(paused){
 const val=paused?'paused':'';
 for(const sel of ['#partnerArt','.player-home','.xvx-scene','.board-orbital-rim144']){
  const el=document.querySelector(sel);
  if(el)el.style.animationPlayState=val;
 }
 window.__avModalPaused245=Boolean(paused);
}
function closeAvatarObtainCard245(){
 const ov=document.getElementById('avatarObtainOverlay245');
 if(ov)ov.hidden=true;
}
function openAvatarObtainCard245(avatarId){
 const root=$('#mascotGallery');
 if(!root||!root.open)return;
 const a=avatarByIdMap245?.get(avatarId)||avatarCatalogue?.avatars?.find(x=>x.id===avatarId);
 if(!a)return;
 let ov=document.getElementById('avatarObtainOverlay245');
 if(!ov){
  ov=document.createElement('div');
  ov.id='avatarObtainOverlay245';
  ov.className='av245-obtain-overlay';
  ov.setAttribute('role','dialog');
  ov.setAttribute('aria-modal','false');
  ov.setAttribute('aria-label','角色获取方式');
  ov.addEventListener('click',e=>{
   if(e.target===ov||e.target.closest('[data-close-obtain245]')){
    e.preventDefault();
    e.stopPropagation();
    closeAvatarObtainCard245();
   }
  });
  root.appendChild(ov);
 }
 const midFn=typeof themeMidURL==='function'?themeMidURL:themeURL;
 const thumbSrc=(a.r2V244===1)?midFn(a.id):themeURL(a.id);
 const obtainTxt=a.obtain||a.detail||'CHUNITHM 游戏内获取';
 const metaParts=[a.seriesName,a.label,a.gameId!=null?'#'+a.gameId:'',a.artist?'画师：'+a.artist:'',a.release?'收录：'+a.release:''].filter(Boolean);
 ov.innerHTML=`
  <div class="av245-obtain-card">
   <div class="av245-obtain-head">
    <strong>获取方式</strong>
    <button type="button" class="textbtn av245-obtain-close" data-close-obtain245="1">关闭</button>
   </div>
   <div class="av245-obtain-top">
    <img src="${esc(thumbSrc)}" width="72" height="72" alt="${esc(a.name)}">
    <div class="av245-obtain-id">
     <b>${esc(a.name)}</b>
     <small>${esc(metaParts.join(' · '))}</small>
    </div>
   </div>
   <div class="av245-obtain-body">${esc(obtainTxt)}</div>
  </div>
 `;
 ov.hidden=false;
}
function bindAvatarModalPause245(root){
 if(!root||root._modalPauseBound245)return;
 root._modalPauseBound245=true;
 root.addEventListener('close',()=>{
  if(root.open||(typeof DialogStack!=='undefined'&&DialogStack.isPromoting(root)))return;
  closeAvatarObtainCard245();
  setAvatarBgAnimPaused245(false);
 });
 root.addEventListener('cancel',e=>{
  const ov=document.getElementById('avatarObtainOverlay245');
  if(ov&&!ov.hidden){
   // ESC closes only the small obtain card, keeping the avatar library open at current scroll position!
   e.preventDefault();
   closeAvatarObtainCard245();
   return;
  }
  setAvatarBgAnimPaused245(false);
 });
}
async function openAvatarLibrary(mode='live',options={}){
 const session=++avatarLibrarySession,root=$('#mascotGallery'),selection=avatarLibrarySelectionMode(mode);
 if(!root)return;
 bindAvatarModalPause245(root);
 avatarLibraryMode=mode;avatarLibraryOwner=selection&&!['card','mychara'].includes(mode)?(siteUser?.id||'guest'):current?.key;
 avatarLibraryIdentityChoice=selection?options.onChoose:null;avatarLibraryIdentitySelected=selection?options.selected||'':'';
 const title=mode==='card'?'选择名片角色':mode==='mychara'?'选择角色':mode==='mp192'?'选择联机头像角色':selection?'选择匿名角色':'角色库';
 setAvatarBgAnimPaused245(true);

 // Fast path: reuse existing built shell DOM so re-opening is instant with zero white flash or layout jump!
 if(avatarCatalogue&&root.dataset.built245==='1'&&root.querySelector('#mascotGalleryGrid')){
  closeAvatarObtainCard245();
  const h2=root.querySelector('#avatarLibraryTitle245');if(h2)h2.textContent=title;
  const hint=root.querySelector('#avatarLibraryIntro245');if(hint)hint.textContent=avatarLibraryIntroText245(mode);
  const selectedNow=avatarLibrarySelectionMode(avatarLibraryMode)?avatarLibraryIdentitySelected:avatarLibraryMode==='draft'?settingsDraft?.avatar:preferences().avatar;
  const sigNow=`${avatarLibraryMode}|${selectedNow||''}|${avatarLibraryState.search}|${avatarLibraryState.series}|${avatarLibraryState.label}|${avatarLibraryState.favoritesOnly?1:0}|${avatarLibraryState.sort}|${avatarLibraryState.page}|${avatarLibraryState.pageSize}`;
  if(root.dataset.renderSig245!==sigNow){
   renderAvatarLibrary();
   root.dataset.renderSig245=sigNow;
  }
  if(typeof DialogStack!=='undefined')DialogStack.open(root);else if(!root.open)root.showModal();
  // Prevent mobile browser from auto-focusing search input and popping up keyboard
  const closeBtn=root.querySelector('#closeAvatarLibrary');
  if(closeBtn)closeBtn.focus({preventScroll:true});
  const sc=root.querySelector('#avatarLibraryScroll245');if(sc&&sc.scrollTop)sc.scrollTop=0;
  return;
 }

 root.dataset.built245='0';
 root.dataset.renderSig245='';
 root.innerHTML=`<div class="dialoghead"><h2 id="avatarLibraryTitle245">${esc(title)}</h2><button type="button" class="textbtn close" id="closeAvatarLibrary">关闭</button></div><div id="avatarLibraryContent" class="av245-content"><div class="av245-loading-skeleton" role="status"><p>正在读取角色目录…</p><div class="av245-skel-grid">${'<div class="av245-skel-card"></div>'.repeat(8)}</div></div></div>`;
 $('#closeAvatarLibrary').onclick=()=>{setAvatarBgAnimPaused245(false);root.close();};
 if(typeof DialogStack!=='undefined')DialogStack.open(root);else if(!root.open)root.showModal();
 $('#closeAvatarLibrary')?.focus?.({preventScroll:true});
 try{
  await ensureAvatarCatalogue();
  if(session!==avatarLibrarySession||!root.open)return;
  setupAvatarLibrary();
  root.dataset.built245='1';
  $('#closeAvatarLibrary')?.focus?.({preventScroll:true});
 }catch(error){
  if(session!==avatarLibrarySession||!root.open)return;
  $('#avatarLibraryContent').innerHTML=`<p role="alert">${esc(error.message)}</p><button type="button" class="btn" id="retryAvatarCatalogue">重试</button>`;
  $('#retryAvatarCatalogue').onclick=()=>openAvatarLibrary(mode,options);
 }
}
function setupAvatarLibrary(){
 const all=avatarCatalogue.avatars;
 const seriesOpts=getAvatarSeriesOptions245(all);
 const intro=avatarLibraryIntroText245(avatarLibraryMode);
 $('#avatarLibraryContent').innerHTML=`<div class="av245-fixed-top"><div class="avatar-library-controls av238-controls"><div class="av238-row1"><input id="avatarLibrarySearch" type="search" placeholder="搜索名称 / 获取条件 / 别名 / ID / 画师" aria-label="搜索角色" autocomplete="off"><button type="button" class="btn small" id="avatarLibraryFavorites" aria-pressed="false">☆ 收藏</button><button type="button" class="btn small" id="avatarLibraryReset">重置</button></div><div class="av238-row2"><select id="avatarLibrarySeries" aria-label="系列"><option value="">全部系列</option>${seriesOpts.map(([value,name])=>`<option value="${esc(value)}">${esc(name)}</option>`).join('')}</select><select id="avatarLibraryLabel" aria-label="篇章" title="先选择系列后可筛选细分篇章"><option value="">全部篇章</option></select><select id="avatarLibrarySort" aria-label="排序"><option value="recent">最新发布</option><option value="name">名称</option><option value="id">角色 ID</option></select></div></div><div class="av238-meta-bar"><span id="avatarLibrarySummary" class="avatar-library-summary" role="status"></span><span class="av238-hint" id="avatarLibraryIntro245">${esc(intro)}</span></div></div><div class="av245-scroll-body" id="avatarLibraryScroll245"><div class="avatar-library-grid" id="mascotGalleryGrid"></div><details class="avatar-library-sources"><summary>角色来源</summary><p>角色目录更新于 ${esc(avatarCatalogue.meta.retrievedAt)}，共收录 ${avatarCatalogue.avatars.length} 个形象（含全版本 CHUNITHM 原创、2026/10/8 后追加角色与联动角色，全库配备高清全身/半身立绘、官方大头头像及获取方式说明，由 Cloudflare R2 直出缓存）；大肥鹅为 DeepChuni 站点原创形象。收藏记录保存在当前设备，不代表游戏内持有状态。</p><p><a href="https://chunithm.sega.jp/character/" target="_blank" rel="noopener">SEGA 角色目录</a> · <a href="https://chunithm.sega.jp/irodorimidori/character/" target="_blank" rel="noopener">彩绿角色</a> · 游戏素材 © SEGA</p></details></div><div id="avatarLibraryPagination" class="av238-pager av245-fixed-pager"></div>`;
 $('#avatarLibrarySearch').value=avatarLibraryState.search;
 for(const [id,key]of [['avatarLibrarySeries','series'],['avatarLibrarySort','sort']]){
  $('#'+id).value=avatarLibraryState[key];
  $('#'+id).onchange=e=>{
   avatarLibraryState[key]=e.target.value;avatarLibraryState.page=1;
   if(key==='series')updateAvatarLibraryLabels();
   renderAvatarLibrary();
   const sc=$('#avatarLibraryScroll245');if(sc)sc.scrollTop=0;
  };
 }
 let timer;$('#avatarLibrarySearch').oninput=e=>{
  avatarLibraryState.search=e.target.value;avatarLibraryState.page=1;
  clearTimeout(timer);timer=setTimeout(()=>{
   if($('#avatarLibrarySummary')){
    renderAvatarLibrary();
    const sc=$('#avatarLibraryScroll245');if(sc)sc.scrollTop=0;
   }
  },160);
 };
 $('#avatarLibraryLabel').onchange=e=>{
  avatarLibraryState.label=e.target.value;avatarLibraryState.page=1;
  renderAvatarLibrary();
  const sc=$('#avatarLibraryScroll245');if(sc)sc.scrollTop=0;
 };
 $('#avatarLibraryFavorites').onclick=()=>{
  avatarLibraryState.favoritesOnly=!avatarLibraryState.favoritesOnly;avatarLibraryState.page=1;
  renderAvatarLibrary();
  const sc=$('#avatarLibraryScroll245');if(sc)sc.scrollTop=0;
 };
 $('#avatarLibraryReset').onclick=()=>{
  avatarLibraryState={search:'',series:'',label:'',favoritesOnly:false,sort:'recent',page:1,pageSize:avatarLibraryState.pageSize||24};
  $('#avatarLibrarySearch').value='';
  $('#avatarLibrarySeries').value='';
  $('#avatarLibrarySort').value='recent';
  updateAvatarLibraryLabels();
  renderAvatarLibrary();
  const sc=$('#avatarLibraryScroll245');if(sc)sc.scrollTop=0;
 };

 // Single delegated event listener on grid to prevent closure churn and lag on page flips
 const grid=$('#mascotGalleryGrid');
 if(grid&&!grid._delegated244){
  grid._delegated244=true;
  grid.addEventListener('click',e=>{
   const obtainBtn=e.target.closest('[data-show-obtain245]');
   if(obtainBtn){
    e.preventDefault();
    e.stopPropagation();
    openAvatarObtainCard245(obtainBtn.dataset.showObtain245);
    return;
   }
   const dressBtn=e.target.closest('[data-open-penguin-dress244]');
   if(dressBtn){
    if(typeof window.openPenguinDressup244==='function')window.openPenguinDressup244();
    return;
   }
   const chooseBtn=e.target.closest('[data-choose-avatar]');
   if(chooseBtn){chooseLibraryAvatar(chooseBtn.dataset.chooseAvatar,chooseBtn);return;}
   const favBtn=e.target.closest('[data-favorite-avatar]');
   if(favBtn){
    const id=favBtn.dataset.favoriteAvatar;
    if(avatarFavoriteIds.has(id))avatarFavoriteIds.delete(id);else avatarFavoriteIds.add(id);
    try{localStorage.setItem('chuni-avatar-favorites',JSON.stringify([...avatarFavoriteIds]));}catch{toast('我的收藏保存失败，请检查浏览器存储空间');}
    if(avatarLibraryState.favoritesOnly){renderAvatarLibrary();}
    else{
     const on=avatarFavoriteIds.has(id);
     favBtn.textContent=on?'★ 已收藏':'☆ 收藏';
     favBtn.setAttribute('aria-pressed',String(on));
    }
    return;
   }
   const retryBtn=e.target.closest('[data-retry-avatar]');
   if(retryBtn){
    const card=retryBtn.closest('article'),img=card?.querySelector('img');
    if(img){
     img.hidden=false;
     const err=card.querySelector('.avatar-image-error');if(err)err.hidden=true;
     retryBtn.hidden=true;
     const midFn=typeof themeMidURL==='function'?themeMidURL:themeURL;
     img.src=midFn(retryBtn.dataset.retryAvatar)+'&retry='+Date.now();
    }
   }
  });
  grid.addEventListener('error',e=>{
   const img=e.target;
   if(!(img instanceof HTMLImageElement)||!img.classList.contains('avatar-library-art'))return;
   if(img.dataset.fallbackTried!=='1'&&img.dataset.fullFallback){
    img.dataset.fallbackTried='1';
    img.src=img.dataset.fullFallback;
    return;
   }
   img.hidden=true;
   const card=img.closest('article');
   const err=card?.querySelector('.avatar-image-error');if(err)err.hidden=false;
   const ret=card?.querySelector('.avatar-retry');if(ret)ret.hidden=false;
  },true);
 }
 updateAvatarLibraryLabels();renderAvatarLibrary();
}
function updateAvatarLibraryLabels(){
 const sel=$('#avatarLibraryLabel');
 if(!sel)return;
 // Avoid injecting 200+ CJK <option> elements into native <select> on "All Series"
 if(!avatarLibraryState.series){
  avatarLibraryState.label='';
  sel.innerHTML='<option value="">全部篇章</option>';
  sel.value='';
  sel.disabled=true;
  return;
 }
 getAvatarSeriesOptions245(avatarCatalogue.avatars);
 const labels=[...(avatarLabelsBySeries245?.get(avatarLibraryState.series)||[])];
 if(!labels.includes(avatarLibraryState.label))avatarLibraryState.label='';
 sel.disabled=!labels.length;
 sel.innerHTML=(labels.length?'<option value="">全部篇章</option>':'<option value="">无细分篇章</option>')+labels.map(l=>`<option>${esc(l)}</option>`).join('');
 sel.value=avatarLibraryState.label;
}
function buildCustomPenguinCardHtml244(selected){
 if(!['live','mychara','draft'].includes(avatarLibraryMode))return '';
 if(avatarLibraryState.search.trim()||avatarLibraryState.series||avatarLibraryState.label||avatarLibraryState.favoritesOnly||avatarLibraryState.page!==1)return '';
 const hasSaved=typeof window.hasCustomPenguinOutfit244==='function'&&window.hasCustomPenguinOutfit244();
 const previewUrl=(typeof window.getPenguinPreviewDataUrl244==='function'&&window.getPenguinPreviewDataUrl244())||themeURL('mascot-0');
 const isSel=selected==='custom-penguin-244';
 return `<article class="avatar-library-card av244-penguin-card ${isSel?'selected':''}"><button type="button" class="avatar-library-choose" data-choose-avatar="custom-penguin-244" aria-pressed="${isSel}" aria-label="选择 我的换装企鹅"><span class="avatar-library-picture av244-penguin-pic"><img class="avatar-library-art" src="${esc(previewUrl)}" decoding="async" width="180" height="140" alt="我的换装企鹅"><span class="av244-penguin-badge">${hasSaved?'已换装':'自定义'}</span></span><b>我的换装企鹅</b><small>CHUNITHM-NET 企鹅装扮</small></button><div class="av245-obtain-row"><button type="button" class="av245-obtain-btn av244-dress-link" data-open-penguin-dress244="1">去换装 →</button></div><div class="avatar-library-card-actions"><span class="av244-tag-mini">7 部位自由搭配</span><span class="av244-tag-mini">已同步</span></div></article>`;
}
function renderAvatarLibrary(){
 if(!avatarCatalogue||!$('#avatarLibrarySummary'))return;
 const pageSize=[12,24,48,96].includes(Number(avatarLibraryState.pageSize))?Number(avatarLibraryState.pageSize):24;
 avatarLibraryState.pageSize=pageSize;
 const result=avatarLibraryPage(filterAvatarLibrary(avatarCatalogue.avatars,avatarLibraryState,avatarFavoriteIds),avatarLibraryState.page,pageSize);avatarLibraryState.page=result.page;
 const selected=avatarLibrarySelectionMode(avatarLibraryMode)?avatarLibraryIdentitySelected:avatarLibraryMode==='draft'?settingsDraft?.avatar:preferences().avatar;
 $('#avatarLibrarySummary').textContent=`${result.total}/${avatarCatalogue.avatars.length} 项 · ${result.page}/${result.pages} 页`;
 $('#avatarLibraryFavorites').textContent=avatarLibraryState.favoritesOnly?'★ 收藏':'☆ 收藏';$('#avatarLibraryFavorites').setAttribute('aria-pressed',String(avatarLibraryState.favoritesOnly));
 const midFn=typeof themeMidURL==='function'?themeMidURL:themeURL;
 const customPenguinHtml=buildCustomPenguinCardHtml244(selected);
 const cardsHtml=result.items.map((a,idx)=>{
  const thumbSrc=(a.r2V244===1)?midFn(a.id):themeURL(a.id);
  const fullSrc=themeURL(a.id);
  const subMeta=`${a.seriesName}${a.gameId!=null?' · #'+a.gameId:''}${a.artist?' · '+a.artist:''}`;
  const isFav=avatarFavoriteIds.has(a.id);
  const loadAttr=idx<8?'eager':'lazy';
  return `<article class="avatar-library-card ${selected===a.id?'selected':''}"><button type="button" class="avatar-library-choose" data-choose-avatar="${esc(a.id)}" aria-pressed="${selected===a.id}" aria-label="选择 ${esc(a.name)}"><span class="avatar-library-picture"><img class="avatar-library-art" src="${thumbSrc}" data-full-fallback="${fullSrc}" loading="${loadAttr}" decoding="async" width="180" height="140" alt="${esc(a.name)}"><span class="avatar-image-error" hidden>图片暂不可用</span></span><b title="${esc(a.name)}">${esc(a.name)}</b><small title="${esc(subMeta)}">${esc(subMeta)}</small></button><div class="av245-obtain-row"><button type="button" class="av245-obtain-btn" data-show-obtain245="${esc(a.id)}">获取方式</button></div><div class="avatar-library-card-actions"><button type="button" class="textbtn" data-favorite-avatar="${esc(a.id)}" aria-pressed="${isFav}" aria-label="${isFav?'取消收藏':'收藏'} ${esc(a.name)}">${isFav?'★ 已收藏':'☆ 收藏'}</button><button type="button" class="textbtn avatar-retry" data-retry-avatar="${esc(a.id)}" hidden>重试图片</button><a href="${fullSrc}&download=1" download>下载</a></div></article>`;
 }).join('');
 $('#mascotGalleryGrid').innerHTML=(customPenguinHtml+cardsHtml)||'<p class="empty">没有符合条件的角色，试试清除筛选。</p>';
 $('#avatarLibraryPagination').innerHTML=`<div class="av238-pager-nav"><button type="button" class="btn small" id="avatarLibraryPrev" ${result.page<=1?'disabled':''}>‹ 上页</button><label class="av238-jump"><span>第</span><input type="number" id="avatarLibraryJump" min="1" max="${result.pages}" value="${result.page}" inputmode="numeric" aria-label="跳转页码"><span>/${result.pages}页</span></label><button type="button" class="btn small" id="avatarLibraryNext" ${result.page>=result.pages?'disabled':''}>下页 ›</button></div><select class="av238-size-sel" id="avatarLibraryPageSize" aria-label="每页显示个数">${[12,24,48,96].map(n=>`<option value="${n}"${n===pageSize?' selected':''}>${n}/页</option>`).join('')}</select>`;
 const jumpTo=p=>{
  const target=Math.max(1,Math.min(result.pages,Math.floor(Number(p))||1));
  if(target!==avatarLibraryState.page){
   avatarLibraryState.page=target;
   renderAvatarLibrary();
   const sc=$('#avatarLibraryScroll245');if(sc)sc.scrollTop=0;
  }
 };
 $('#avatarLibraryPrev').onclick=()=>jumpTo(result.page-1);
 $('#avatarLibraryNext').onclick=()=>jumpTo(result.page+1);
 const jumpInp=$('#avatarLibraryJump');
 if(jumpInp){
  jumpInp.onchange=()=>jumpTo(jumpInp.value);
  jumpInp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();jumpTo(jumpInp.value);}};
 }
 const sizeSel=$('#avatarLibraryPageSize');
 if(sizeSel)sizeSel.onchange=()=>{
  const nextSz=Number(sizeSel.value)||24;
  avatarLibraryState.pageSize=nextSz;avatarLibraryState.page=1;
  try{localStorage.setItem('chuni-avatar-pagesize',JSON.stringify(nextSz));}catch{}
  renderAvatarLibrary();
  const sc=$('#avatarLibraryScroll245');if(sc)sc.scrollTop=0;
 };
 const dlgRoot=$('#mascotGallery');
 if(dlgRoot)dlgRoot.dataset.renderSig245=`${avatarLibraryMode}|${selected||''}|${avatarLibraryState.search}|${avatarLibraryState.series}|${avatarLibraryState.label}|${avatarLibraryState.favoritesOnly?1:0}|${avatarLibraryState.sort}|${avatarLibraryState.page}|${avatarLibraryState.pageSize}`;
}
async function chooseLibraryAvatar(id,button){
 if(id==='custom-penguin-244'){
  if(avatarLibraryMode==='mychara'){
   const choose=avatarLibraryIdentityChoice;avatarLibraryIdentityChoice=null;avatarLibraryIdentitySelected=id;$('#mascotGallery').close();choose?.(id);return;
  }
  if(typeof window.equipCustomPenguinAsAvatar244==='function'){
   button.disabled=true;
   try{await window.equipCustomPenguinAsAvatar244(avatarLibraryMode==='draft');$('#mascotGallery').close();}
   catch(error){toast('装备失败：'+error.message);}
   finally{button.disabled=false;}
   return;
  }
 }
 if(avatarLibrarySelectionMode(avatarLibraryMode)){
  const owner=['card','mychara'].includes(avatarLibraryMode)?current?.key:(siteUser?.id||'guest');
  if(owner!==avatarLibraryOwner){toast('档案已切换，请重新选择角色');return;}
  if(!avatarCatalogue.avatars.some(a=>a.id===id))return;
  const choose=avatarLibraryIdentityChoice;avatarLibraryIdentityChoice=null;avatarLibraryIdentitySelected=id;$('#mascotGallery').close();choose?.(id);return;
 }
 if(!current||current.key!==avatarLibraryOwner){toast('玩家档案已切换，请重新打开角色库');return;}
 if(!avatarCatalogue.avatars.some(a=>a.id===id))return;
 if(avatarLibraryMode==='draft'){
  settingsDraft.avatar=id;settingsDraft.avatarData=null;$('#avatarPreview').src=avatarHeadURL(settingsDraft);$('#avatarCrop').hidden=true;editorImage?.close();editorImage=null;$('#mascotGallery').close();return;
 }
 button.disabled=true;
 try{const p={...preferences(),avatar:id,avatarData:null};await persistPreferences(p);$('#mascotGallery').close();toast('头像已更新');}catch(error){toast('保存失败：'+error.message);}finally{button.disabled=false;}
}
