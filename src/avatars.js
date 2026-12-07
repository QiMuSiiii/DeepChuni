let avatarCatalogueTask=null,avatarCatalogue=null,avatarLibrarySession=0,avatarLibraryMode='live',avatarLibraryOwner=null;
let avatarLibraryIdentityChoice=null,avatarLibraryIdentitySelected='';
let avatarLibraryState={search:'',series:'',label:'',favoritesOnly:false,sort:'recent',page:1,pageSize:Number(read('chuni-avatar-pagesize',24))||24};
const storedAvatarFavorites=read('chuni-avatar-favorites',[]);
const avatarFavoriteIds=new Set((Array.isArray(storedAvatarFavorites)?storedAvatarFavorites:[]).filter(id=>typeof id==='string'));
async function ensureAvatarCatalogue(){
 if(avatarCatalogue)return avatarCatalogue;
 if(!avatarCatalogueTask)avatarCatalogueTask=api('/api/avatars?v=216').then(data=>{
  if(!Array.isArray(data.avatars)||!data.avatars.length)throw Error('角色目录暂时不可用');
  avatarCatalogue=data;AVATARS.splice(0,AVATARS.length,...data.avatars);
  if(current)syncPartnerFromProfile(preferences());return data;
 }).finally(()=>avatarCatalogueTask=null);
 return avatarCatalogueTask;
}
function avatarLibraryName(id){return AVATARS.find(a=>a.id===id)?.name||(id?.startsWith('character-')?'角色 #'+id.slice(10):'已选角色');}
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
 const intro=avatarLibraryMode==='card'?'选择要摆在自制名片上的角色。':avatarLibraryMode==='mychara'?'选择任意角色查看完整全身立绘、所属世界观与角色故事。':avatarLibraryMode==='mp192'?'选择要在多人联机房间中使用的 Avatar 虚拟形象。':avatarLibraryMode==='leaderboard'?'选择匿名上榜时使用的角色。':avatarLibraryMode==='wish'?'选择用于匿名心愿和评论的虚拟角色，选好后返回许愿箱。':avatarLibraryMode==='draft'?'选好后点击下方“保存资料卡”就会生效。':'点击即可将左侧头像与看板 Avatar 一并更换为对应角色。';
 $('#avatarLibraryContent').innerHTML=`<div class="avatar-library-controls av238-controls"><div class="av238-row1"><input id="avatarLibrarySearch" type="search" placeholder="搜索名称 / 别名 / ID / 画师" aria-label="搜索角色" autocomplete="off"><button type="button" class="btn small" id="avatarLibraryFavorites" aria-pressed="false">☆ 收藏</button><button type="button" class="btn small" id="avatarLibraryReset">重置</button></div><div class="av238-row2"><select id="avatarLibrarySeries" aria-label="系列"><option value="">全部系列</option>${[...options].map(([value,name])=>`<option value="${esc(value)}">${esc(name)}</option>`).join('')}</select><select id="avatarLibraryLabel" aria-label="篇章"><option value="">全部篇章</option></select><select id="avatarLibrarySort" aria-label="排序"><option value="recent">最新发布</option><option value="name">名称</option><option value="id">角色 ID</option></select></div></div><div class="av238-meta-bar"><span id="avatarLibrarySummary" class="avatar-library-summary" role="status"></span><span class="av238-hint">${esc(intro)}</span></div><div class="avatar-library-grid" id="mascotGalleryGrid"></div><div id="avatarLibraryPagination" class="av238-pager"></div><details class="avatar-library-sources"><summary>角色来源</summary><p>角色目录更新于 ${esc(avatarCatalogue.meta.retrievedAt)}，共收录 ${avatarCatalogue.avatars.length} 个形象（含全版本 CHUNITHM 原创、日服限定与绝版联动角色，全库 100% 配备高清全身立绘与官方大头头像）；大肥鹅为 DeepChuni 站点原创形象。若同步数据时源站返回的角色 ID 在库中存在，也会自动匹配切换。收藏记录保存在当前设备，不代表游戏内持有状态。</p><p><a href="https://chunithm.sega.jp/character/" target="_blank" rel="noopener">SEGA 角色目录</a> · <a href="https://chunithm.sega.jp/irodorimidori/character/" target="_blank" rel="noopener">彩绿角色</a> · 游戏素材 © SEGA</p></details>`;
 $('#avatarLibrarySearch').value=avatarLibraryState.search;
 for(const [id,key]of [['avatarLibrarySeries','series'],['avatarLibrarySort','sort']]){
  $('#'+id).value=avatarLibraryState[key];$('#'+id).onchange=e=>{avatarLibraryState[key]=e.target.value;avatarLibraryState.page=1;updateAvatarLibraryLabels();renderAvatarLibrary();};
 }
 let timer;$('#avatarLibrarySearch').oninput=e=>{avatarLibraryState.search=e.target.value;avatarLibraryState.page=1;clearTimeout(timer);timer=setTimeout(()=>{if($('#avatarLibrarySummary'))renderAvatarLibrary();},160);};
 $('#avatarLibraryLabel').onchange=e=>{avatarLibraryState.label=e.target.value;avatarLibraryState.page=1;renderAvatarLibrary();};
 $('#avatarLibraryFavorites').onclick=()=>{avatarLibraryState.favoritesOnly=!avatarLibraryState.favoritesOnly;avatarLibraryState.page=1;renderAvatarLibrary();};
 $('#avatarLibraryReset').onclick=()=>{avatarLibraryState={search:'',series:'',label:'',favoritesOnly:false,sort:'recent',page:1,pageSize:avatarLibraryState.pageSize||24};setupAvatarLibrary();};
 updateAvatarLibraryLabels();renderAvatarLibrary();
}
function updateAvatarLibraryLabels(){
 const labels=[...new Set(avatarCatalogue.avatars.filter(a=>(!avatarLibraryState.series||a.series===avatarLibraryState.series)).map(a=>a.label).filter(Boolean))];
 if(!labels.includes(avatarLibraryState.label))avatarLibraryState.label='';
 $('#avatarLibraryLabel').innerHTML='<option value="">全部篇章</option>'+labels.map(l=>`<option>${esc(l)}</option>`).join('');$('#avatarLibraryLabel').value=avatarLibraryState.label;
}
function renderAvatarLibrary(){
 if(!avatarCatalogue||!$('#avatarLibrarySummary'))return;
 const pageSize=[12,24,48,96].includes(Number(avatarLibraryState.pageSize))?Number(avatarLibraryState.pageSize):24;
 avatarLibraryState.pageSize=pageSize;
 const result=avatarLibraryPage(filterAvatarLibrary(avatarCatalogue.avatars,avatarLibraryState,avatarFavoriteIds),avatarLibraryState.page,pageSize);avatarLibraryState.page=result.page;
 const selected=avatarLibrarySelectionMode(avatarLibraryMode)?avatarLibraryIdentitySelected:avatarLibraryMode==='draft'?settingsDraft?.avatar:preferences().avatar;
 $('#avatarLibrarySummary').textContent=`${result.total}/${avatarCatalogue.avatars.length} 项 · ${result.page}/${result.pages} 页`;
 $('#avatarLibraryFavorites').textContent=avatarLibraryState.favoritesOnly?'★ 收藏':'☆ 收藏';$('#avatarLibraryFavorites').setAttribute('aria-pressed',String(avatarLibraryState.favoritesOnly));
 $('#mascotGalleryGrid').innerHTML=result.items.map(a=>`<article class="avatar-library-card ${selected===a.id?'selected':''}"><button type="button" class="avatar-library-choose" data-choose-avatar="${esc(a.id)}" aria-pressed="${selected===a.id}" aria-label="选择 ${esc(a.name)}"><span class="avatar-library-picture"><img class="avatar-library-art" src="${themeURL(a.id)}" loading="lazy" decoding="async" width="180" height="200" alt="${esc(a.name)}"><span class="avatar-image-error" hidden>图片暂不可用</span></span><b>${esc(a.name)}</b><small>${esc(a.seriesName)}${a.gameId!=null?' · #'+a.gameId:''}</small><small>${esc(a.label||a.detail||'')}${a.artist?' · '+esc(a.artist):''}</small></button><div class="avatar-library-card-actions"><button type="button" class="textbtn" data-favorite-avatar="${esc(a.id)}" aria-pressed="${avatarFavoriteIds.has(a.id)}" aria-label="${avatarFavoriteIds.has(a.id)?'取消收藏':'收藏'} ${esc(a.name)}">${avatarFavoriteIds.has(a.id)?'★ 已收藏':'☆ 收藏'}</button><button type="button" class="textbtn avatar-retry" data-retry-avatar="${esc(a.id)}" hidden>重试图片</button><a href="${themeURL(a.id)}&download=1" download>下载</a></div></article>`).join('')||'<p class="empty">没有符合条件的角色，试试清除筛选。</p>';
 $('#avatarLibraryPagination').innerHTML=`<div class="av238-pager-nav"><button type="button" class="btn small" id="avatarLibraryPrev" ${result.page<=1?'disabled':''}>‹ 上页</button><label class="av238-jump"><span>第</span><input type="number" id="avatarLibraryJump" min="1" max="${result.pages}" value="${result.page}" inputmode="numeric" aria-label="跳转页码"><span>/${result.pages}页</span></label><button type="button" class="btn small" id="avatarLibraryNext" ${result.page>=result.pages?'disabled':''}>下页 ›</button></div><select class="av238-size-sel" id="avatarLibraryPageSize" aria-label="每页显示个数">${[12,24,48,96].map(n=>`<option value="${n}"${n===pageSize?' selected':''}>${n}/页</option>`).join('')}</select>`;
 const jumpTo=p=>{const target=Math.max(1,Math.min(result.pages,Math.floor(Number(p))||1));if(target!==avatarLibraryState.page){avatarLibraryState.page=target;renderAvatarLibrary();$('#mascotGallery')?.scrollTo?.({top:0,behavior:'smooth'});}};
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
 $$('#mascotGalleryGrid [data-choose-avatar]').forEach(b=>b.onclick=()=>chooseLibraryAvatar(b.dataset.chooseAvatar,b));
 $$('#mascotGalleryGrid [data-favorite-avatar]').forEach(b=>b.onclick=()=>{
  const id=b.dataset.favoriteAvatar;if(avatarFavoriteIds.has(id))avatarFavoriteIds.delete(id);else avatarFavoriteIds.add(id);
  try{localStorage.setItem('chuni-avatar-favorites',JSON.stringify([...avatarFavoriteIds]));}catch{toast('我的收藏保存失败，请检查浏览器存储空间');}renderAvatarLibrary();
 });
 $$('#mascotGalleryGrid .avatar-library-art').forEach(img=>{if(typeof window.alignFullBodyCharacter140==='function')window.alignFullBodyCharacter140(img);img.onerror=()=>{img.hidden=true;img.parentElement.querySelector('.avatar-image-error').hidden=false;img.closest('article').querySelector('.avatar-retry').hidden=false;};});
 $$('#mascotGalleryGrid [data-retry-avatar]').forEach(b=>b.onclick=()=>{const img=b.closest('article').querySelector('img');img.hidden=false;img.parentElement.querySelector('.avatar-image-error').hidden=true;b.hidden=true;img.src=themeURL(b.dataset.retryAvatar)+'&retry='+Date.now();});
}
async function chooseLibraryAvatar(id,button){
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
