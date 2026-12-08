let avatarCatalogueTask=null,avatarCatalogue=null,avatarLibrarySession=0,avatarLibraryMode='live',avatarLibraryOwner=null;
let avatarLibraryIdentityChoice=null,avatarLibraryIdentitySelected='';
let avatarLibraryState={search:'',series:'',label:'',favoritesOnly:false,sort:'recent',page:1,pageSize:Number(read('chuni-avatar-pagesize',24))||24};
const storedAvatarFavorites=read('chuni-avatar-favorites',[]);
const avatarFavoriteIds=new Set((Array.isArray(storedAvatarFavorites)?storedAvatarFavorites:[]).filter(id=>typeof id==='string'));
async function ensureAvatarCatalogue(){
 if(avatarCatalogue)return avatarCatalogue;
 if(!avatarCatalogueTask)avatarCatalogueTask=api('/api/avatars?v=244').then(data=>{
  if(!Array.isArray(data.avatars)||!data.avatars.length)throw Error('角色目录暂时不可用');
  avatarCatalogue=data;AVATARS.splice(0,AVATARS.length,...data.avatars);
  if(current)syncPartnerFromProfile(preferences());return data;
 }).finally(()=>avatarCatalogueTask=null);
 return avatarCatalogueTask;
}
function avatarLibraryName(id){
 if(id==='custom-penguin-244')return '我的换装企鹅';
 return AVATARS.find(a=>a.id===id)?.name||(id?.startsWith('character-')?'角色 #'+id.slice(10):'已选角色');
}
function avatarLibrarySelectionMode(mode){return ['wish','leaderboard','card','mychara','mp192'].includes(mode);}
async function openAvatarLibrary(mode='live',options={}){
 const session=++avatarLibrarySession,root=$('#mascotGallery'),selection=avatarLibrarySelectionMode(mode);
 avatarLibraryMode=mode;avatarLibraryOwner=selection&&!['card','mychara'].includes(mode)?(siteUser?.id||'guest'):current?.key;
 avatarLibraryIdentityChoice=selection?options.onChoose:null;avatarLibraryIdentitySelected=selection?options.selected||'':'';
 const title=mode==='card'?'选择名片角色':mode==='mychara'?'选择角色':mode==='mp192'?'选择联机头像角色':selection?'选择匿名角色':'角色库';
 root.innerHTML='<div class="dialoghead"><h2>'+title+'</h2><button type="button" class="textbtn" id="closeAvatarLibrary">关闭</button></div><div id="avatarLibraryContent"><p role="status">正在读取角色目录…</p></div>';
 $('#closeAvatarLibrary').onclick=()=>root.close();if(!root.open)root.showModal();
 try{await ensureAvatarCatalogue();if(session!==avatarLibrarySession||!root.open)return;setupAvatarLibrary();}
 catch(error){if(session!==avatarLibrarySession||!root.open)return;$('#avatarLibraryContent').innerHTML=`<p role="alert">${esc(error.message)}</p><button type="button" class="btn" id="retryAvatarCatalogue">重试</button>`;$('#retryAvatarCatalogue').onclick=()=>openAvatarLibrary(mode,options);}
}
function setupAvatarLibrary(){
 const all=avatarCatalogue.avatars,options=new Map([...all].sort((a,b)=>(a.series==='deepchuni'?-1:0)-(b.series==='deepchuni'?-1:0)).map(a=>[a.series,a.seriesName]));
 const intro=avatarLibraryMode==='card'?'选择要摆在自制名片上的角色。':avatarLibraryMode==='mychara'?'选择任意角色（或自己的换装企鹅）查看全身立绘、获取方式与故事。':avatarLibraryMode==='mp192'?'选择要在多人联机房间中使用的 Avatar 虚拟形象。':avatarLibraryMode==='leaderboard'?'选择匿名上榜时使用的角色。':avatarLibraryMode==='wish'?'选择用于匿名心愿和评论的虚拟角色，选好后返回许愿箱。':avatarLibraryMode==='draft'?'选好后点击下方“保存资料卡”就会生效。':'点击即可将左侧头像与看板 Avatar 一并更换为对应角色。';
 $('#avatarLibraryContent').innerHTML=`<div class="avatar-library-controls av238-controls"><div class="av238-row1"><input id="avatarLibrarySearch" type="search" placeholder="搜索名称 / 获取条件 / 别名 / ID / 画师" aria-label="搜索角色" autocomplete="off"><button type="button" class="btn small" id="avatarLibraryFavorites" aria-pressed="false">☆ 收藏</button><button type="button" class="btn small" id="avatarLibraryReset">重置</button></div><div class="av238-row2"><select id="avatarLibrarySeries" aria-label="系列"><option value="">全部系列</option>${[...options].map(([value,name])=>`<option value="${esc(value)}">${esc(name)}</option>`).join('')}</select><select id="avatarLibraryLabel" aria-label="篇章"><option value="">全部篇章</option></select><select id="avatarLibrarySort" aria-label="排序"><option value="recent">最新发布</option><option value="name">名称</option><option value="id">角色 ID</option></select></div></div><div class="av238-meta-bar"><span id="avatarLibrarySummary" class="avatar-library-summary" role="status"></span><span class="av238-hint">${esc(intro)}</span></div><div class="avatar-library-grid" id="mascotGalleryGrid"></div><div id="avatarLibraryPagination" class="av238-pager"></div><details class="avatar-library-sources"><summary>角色来源</summary><p>角色目录更新于 ${esc(avatarCatalogue.meta.retrievedAt)}，共收录 ${avatarCatalogue.avatars.length} 个形象（含全版本 CHUNITHM 原创、2026/10/8 后追加角色与联动角色，全库配备高清全身/半身立绘、官方大头头像及获取条件说明，由 Cloudflare R2 直出缓存）；大肥鹅为 DeepChuni 站点原创形象。收藏记录保存在当前设备，不代表游戏内持有状态。</p><p><a href="https://chunithm.sega.jp/character/" target="_blank" rel="noopener">SEGA 角色目录</a> · <a href="https://chunithm.sega.jp/irodorimidori/character/" target="_blank" rel="noopener">彩绿角色</a> · 游戏素材 © SEGA</p></details>`;
 $('#avatarLibrarySearch').value=avatarLibraryState.search;
 for(const [id,key]of [['avatarLibrarySeries','series'],['avatarLibrarySort','sort']]){
  $('#'+id).value=avatarLibraryState[key];$('#'+id).onchange=e=>{avatarLibraryState[key]=e.target.value;avatarLibraryState.page=1;updateAvatarLibraryLabels();renderAvatarLibrary();};
 }
 let timer;$('#avatarLibrarySearch').oninput=e=>{avatarLibraryState.search=e.target.value;avatarLibraryState.page=1;clearTimeout(timer);timer=setTimeout(()=>{if($('#avatarLibrarySummary'))renderAvatarLibrary();},160);};
 $('#avatarLibraryLabel').onchange=e=>{avatarLibraryState.label=e.target.value;avatarLibraryState.page=1;renderAvatarLibrary();};
 $('#avatarLibraryFavorites').onclick=()=>{avatarLibraryState.favoritesOnly=!avatarLibraryState.favoritesOnly;avatarLibraryState.page=1;renderAvatarLibrary();};
 $('#avatarLibraryReset').onclick=()=>{avatarLibraryState={search:'',series:'',label:'',favoritesOnly:false,sort:'recent',page:1,pageSize:avatarLibraryState.pageSize||24};setupAvatarLibrary();};

 // Single delegated event listener on grid to prevent closure churn and lag on page flips
 const grid=$('#mascotGalleryGrid');
 if(grid&&!grid._delegated244){
  grid._delegated244=true;
  grid.addEventListener('click',e=>{
   const dressBtn=e.target.closest('[data-open-penguin-dress244]');
   if(dressBtn){
    $('#mascotGallery')?.close?.();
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
 const labels=[...new Set(avatarCatalogue.avatars.filter(a=>(!avatarLibraryState.series||a.series===avatarLibraryState.series)).map(a=>a.label).filter(Boolean))];
 if(!labels.includes(avatarLibraryState.label))avatarLibraryState.label='';
 $('#avatarLibraryLabel').innerHTML='<option value="">全部篇章</option>'+labels.map(l=>`<option>${esc(l)}</option>`).join('');$('#avatarLibraryLabel').value=avatarLibraryState.label;
}
function buildCustomPenguinCardHtml244(selected){
 if(!['live','mychara','draft'].includes(avatarLibraryMode))return '';
 if(avatarLibraryState.search.trim()||avatarLibraryState.series||avatarLibraryState.label||avatarLibraryState.favoritesOnly||avatarLibraryState.page!==1)return '';
 const hasSaved=typeof window.hasCustomPenguinOutfit244==='function'&&window.hasCustomPenguinOutfit244();
 const previewUrl=(typeof window.getPenguinPreviewDataUrl244==='function'&&window.getPenguinPreviewDataUrl244())||themeURL('mascot-0');
 const summary=(typeof window.getPenguinOutfitSummary244==='function'&&window.getPenguinOutfitSummary244())||'CHUNITHM-NET 同款 7 部位自由换装';
 const isSel=selected==='custom-penguin-244';
 return `<article class="avatar-library-card av244-penguin-card ${isSel?'selected':''}"><button type="button" class="avatar-library-choose" data-choose-avatar="custom-penguin-244" aria-pressed="${isSel}" aria-label="选择 我的换装企鹅"><span class="avatar-library-picture av244-penguin-pic"><img class="avatar-library-art" src="${esc(previewUrl)}" decoding="async" width="180" height="200" alt="我的换装企鹅"><span class="av244-penguin-badge">${hasSaved?'已换装':'自定义'}</span></span><b>我的换装企鹅</b><small>CHUNITHM-NET 企鹅装扮</small><small class="av244-obtain" title="${esc(summary)}">${esc(summary)}</small></button><div class="avatar-library-card-actions"><button type="button" class="textbtn av244-dress-link" data-open-penguin-dress244="1">去换装 →</button><span class="av244-tag-mini">7 部位</span></div></article>`;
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
 const cardsHtml=result.items.map(a=>{
  const thumbSrc=(a.r2V244===1)?midFn(a.id):themeURL(a.id);
  const fullSrc=themeURL(a.id);
  const obtainTxt=a.obtain||a.detail||'CHUNITHM 游戏内获取';
  const subMeta=`${a.seriesName}${a.gameId!=null?' · #'+a.gameId:''}${a.artist?' · '+a.artist:''}`;
  const isFav=avatarFavoriteIds.has(a.id);
  return `<article class="avatar-library-card ${selected===a.id?'selected':''}"><button type="button" class="avatar-library-choose" data-choose-avatar="${esc(a.id)}" aria-pressed="${selected===a.id}" aria-label="选择 ${esc(a.name)}"><span class="avatar-library-picture"><img class="avatar-library-art" src="${thumbSrc}" data-full-fallback="${fullSrc}" loading="lazy" decoding="async" width="180" height="160" alt="${esc(a.name)}"><span class="avatar-image-error" hidden>图片暂不可用</span></span><b title="${esc(a.name)}">${esc(a.name)}</b><small title="${esc(subMeta)}">${esc(subMeta)}</small><small class="av244-obtain" title="获取方式：${esc(obtainTxt)}">获取：${esc(obtainTxt)}</small></button><div class="avatar-library-card-actions"><button type="button" class="textbtn" data-favorite-avatar="${esc(a.id)}" aria-pressed="${isFav}" aria-label="${isFav?'取消收藏':'收藏'} ${esc(a.name)}">${isFav?'★ 已收藏':'☆ 收藏'}</button><button type="button" class="textbtn avatar-retry" data-retry-avatar="${esc(a.id)}" hidden>重试图片</button><a href="${fullSrc}&download=1" download>下载</a></div></article>`;
 }).join('');
 $('#mascotGalleryGrid').innerHTML=(customPenguinHtml+cardsHtml)||'<p class="empty">没有符合条件的角色，试试清除筛选。</p>';
 $('#avatarLibraryPagination').innerHTML=`<div class="av238-pager-nav"><button type="button" class="btn small" id="avatarLibraryPrev" ${result.page<=1?'disabled':''}>‹ 上页</button><label class="av238-jump"><span>第</span><input type="number" id="avatarLibraryJump" min="1" max="${result.pages}" value="${result.page}" inputmode="numeric" aria-label="跳转页码"><span>/${result.pages}页</span></label><button type="button" class="btn small" id="avatarLibraryNext" ${result.page>=result.pages?'disabled':''}>下页 ›</button></div><select class="av238-size-sel" id="avatarLibraryPageSize" aria-label="每页显示个数">${[12,24,48,96].map(n=>`<option value="${n}"${n===pageSize?' selected':''}>${n}/页</option>`).join('')}</select>`;
 const jumpTo=p=>{const target=Math.max(1,Math.min(result.pages,Math.floor(Number(p))||1));if(target!==avatarLibraryState.page){avatarLibraryState.page=target;renderAvatarLibrary();const dlg=$('#mascotGallery');if(dlg)dlg.scrollTop=0;}};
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
 };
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
  settingsDraft.avatar=id;delete settingsDraft.avatarData;$('#avatarPreview').src=avatarHeadURL(settingsDraft);$('#avatarCrop').hidden=true;editorImage?.close();editorImage=null;$('#mascotGallery').close();return;
 }
 button.disabled=true;
 try{const p={...preferences(),avatar:id};delete p.avatarData;await persistPreferences(p);$('#mascotGallery').close();toast('头像已更新');}catch(error){toast('保存失败：'+error.message);}finally{button.disabled=false;}
}
