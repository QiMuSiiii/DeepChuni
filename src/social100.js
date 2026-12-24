// Player community UI. Threads and their pictures are fetched only on expansion.
(()=>{
 const S=DeepSocial100,M=SocialMedia100,E=M.escape;
 const noticeCategories=['announcements','mine'],inboxFreshMs=90000,inboxPageLimit=8,NOTICE_STORAGE_PREFIX179='chuni-notice-swr179:';
 const detailCache179=new Map();
 const bellIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>';
 let noticeState=null,inboxView=null,inboxTab='announcements',boardControllers=[],detailTicket=0,detailController=null,guestReadFallback=0;
 const user=()=>siteUser||null;
 const noticeOwner=()=>user()?.id||'guest';
 const currentNoticeState=state=>state===noticeState&&state.owner===noticeOwner();
 function closeSocialDialogs(){
  inboxView=null;
  const preview=document.querySelector('#socialPostPreview282[open]');
  preview?.querySelector('.social-zoom100[open]')?.close();
  preview?.close();
  document.querySelectorAll('#feedbackDialog[open],#notificationsDialog100[open],#socialDetailDialog100[open]').forEach(dialog=>dialog.close());
 }
 function login(){toast('请先登录或注册后再操作');document.getElementById('siteAccountBtn')?.click();}
 function loginMarkup(){return '<div class="social-login100"><p>登录或注册后，即可发布、回复和点赞。</p><button type="button" class="btn gold" data-social-login>登录 / 注册</button></div>';}
 function bindLogin(root){root.querySelectorAll('[data-social-login]').forEach(b=>b.onclick=login);}
 function preferredAvatar(){try{return JSON.parse(localStorage.getItem('chuni-wish-avatar96:'+(user()?.id||'guest'))||'""');}catch{return '';}}
 const GUEST_ANN_KEY107='chuni-guest-ann-read-at107';
 function guestReadAt107(){
  try{return Math.max(guestReadFallback,Number(localStorage.getItem(GUEST_ANN_KEY107))||0);}
  catch{return guestReadFallback;}
 }
 function setGuestReadAt107(at){
  if(at<=guestReadAt107())return false;
  guestReadFallback=at;
  try{localStorage.setItem(GUEST_ANN_KEY107,String(at));}catch{}
  return true;
 }
 function readStoredInbox179(owner){
  try{
   const raw=localStorage.getItem(NOTICE_STORAGE_PREFIX179+owner);
   if(!raw)return null;
   const parsed=JSON.parse(raw);
   return parsed&&typeof parsed==='object'?parsed:null;
  }catch{return null;}
 }
 function saveStoredInbox179(owner,category,data){
  try{
   const cur=readStoredInbox179(owner)||{};
   cur[category]={data,savedAt:Date.now()};
   localStorage.setItem(NOTICE_STORAGE_PREFIX179+owner,JSON.stringify(cur));
  }catch{}
 }
 function getNoticeState(){
  const owner=noticeOwner();
  if(noticeState?.owner===owner)return noticeState;
  const previous=noticeState;
  const pages=new Map();
  const stored=readStoredInbox179(owner);
  if(stored){
   for(const cat of noticeCategories){
    if(stored[cat]?.data&&Date.now()-(Number(stored[cat].savedAt)||0)<86400000){
     // Hydrate as stale-while-revalidate (expires:0) for 0ms instant first paint + silent background refresh
     pages.set(cat+':1',{category:cat,data:stored[cat].data,expires:0});
    }
   }
  }
  noticeState={owner,counts:{announcements:0,mine:0},latestAnnouncementAt:0,pages,flights:new Map(),
   readVersion:{announcements:0,mine:0},statusVersion:0,statusFlight:null,lastStatus:0,prefetched:false};
  if(previous)closeSocialDialogs();
  return noticeState;
 }
 function paintNoticeCounts(state){
  const button=document.getElementById('notificationBell100');
  if(button){
   const dot=button.querySelector('.social-bell-dot100'),n=state.counts.announcements+state.counts.mine;
   dot.hidden=!n;
   dot.textContent=n>9?'9+':n?String(n):'';
   button.classList.toggle('has-unread107',!!n);
   const label=n?'通知，'+n+' 条未读':'通知';
   button.setAttribute('aria-label',label);
   button.title=label;
  }
  if(inboxView?.state!==state||!inboxView.dialog.open)return;
  for(const tag of inboxView.dialog.querySelectorAll('[data-inbox-count]')){
   const count=state.counts[tag.dataset.inboxCount];
   tag.hidden=!count;
   tag.textContent=count>99?'99+':String(count);
   tag.setAttribute('aria-label',count+' 条未读');
  }
 }
 function prefetchInbox179(state,categories=null){
  if(!state||!currentNoticeState(state)||navigator.onLine===false)return;
  const list=categories||(state.owner==='guest'?['announcements']:['announcements','mine']);
  for(const category of list){
   if(category==='mine'&&state.owner==='guest')continue;
   const key=category+':1',cached=state.pages.get(key);
   if((cached&&cached.expires>Date.now())||state.flights.has(key))continue;
   const version=state.readVersion[category],path=category==='announcements'?'/api/announcements?format=summary&page=1':'/api/notifications?page=1';
   const req=M.request(path).then(data=>{
    if(!currentNoticeState(state)||version!==state.readVersion[category])return null;
    state.pages.delete(key);
    state.pages.set(key,{category,data,expires:Date.now()+inboxFreshMs});
    saveStoredInbox179(state.owner,category,data);
    if(state.pages.size>inboxPageLimit)state.pages.delete(state.pages.keys().next().value);
    if(inboxView?.state===state&&inboxView.dialog.open&&inboxView.category===category&&inboxView.page===1)paintInbox(inboxView,data);
    return data;
   }).catch(()=>null).finally(()=>state.flights.delete(key));
   state.flights.set(key,req);
  }
 }
 function bindBellPrefetch179(el){
  if(!el||el.dataset.prefetch179)return;
  el.dataset.prefetch179='1';
  const warm=()=>prefetchInbox179(getNoticeState());
  el.addEventListener('pointerenter',warm,{passive:true});
  el.addEventListener('focus',warm,{passive:true});
  el.addEventListener('touchstart',warm,{passive:true});
 }
 function ensureBell(){
  const header=document.querySelector('.headright');if(!header)return;
  let b=document.getElementById('notificationBell100');
  if(!b){
   b=document.createElement('button');b.id='notificationBell100';b.type='button';b.className='btn small social-bell100';b.setAttribute('aria-label','通知');
   b.innerHTML=bellIcon+'<i class="social-bell-dot100" hidden aria-hidden="true"></i>';
   b.onclick=()=>openNotifications();header.prepend(b);
  }
  bindBellPrefetch179(b);
  bindBellPrefetch179(document.getElementById('cleanTopNotif174'));
  const previous=noticeState,state=getNoticeState();
  paintNoticeCounts(state);
  if(state!==previous)refreshStatus(true);
 }
 function refreshStatus(force=false,announcementsChanged=false){
  if((!force&&document.visibilityState!=='visible')||navigator.onLine===false)return;
  const state=getNoticeState();
  if(state.statusFlight||!force&&Date.now()-state.lastStatus<55000)return state.statusFlight;
  const guest=state.owner==='guest',version=state.statusVersion;
  const url='/api/notifications/status'+(guest?'?after='+guestReadAt107():'');
  state.lastStatus=Date.now();
  state.statusFlight=M.request(url).then(data=>{
   if(!currentNoticeState(state)||version!==state.statusVersion)return;
   if(guest!==!!data.guest){
    state.pages.clear();
    state.counts={announcements:0,mine:0};
    if(!guest)closeSocialDialogs();
    paintNoticeCounts(state);
    return;
   }
   if(data.revision){
    // Another announcement since the last check: refresh the lists even if the unread count is the same.
    if(announcementRevision!==undefined&&data.revision!==announcementRevision)announcementsChanged=true;
    announcementRevision=data.revision;
   }
   const changed=noticeCategories.filter(category=>state.counts[category]!==Number(data[category]||0)||(category==='announcements'&&announcementsChanged));
   if(announcementsChanged)detailCache179.clear();
   for(const [key,entry] of state.pages)if(changed.includes(entry.category))state.pages.set(key,{...entry,expires:0});
   state.counts={announcements:Number(data.announcements)||0,mine:Number(data.mine)||0};
   state.latestAnnouncementAt=Number(data.latestAnnouncementAt)||0;
   paintNoticeCounts(state);
   if(inboxView?.state===state&&inboxView.dialog.open&&changed.includes(inboxView.category))loadInboxView(inboxView);
   if(!state.prefetched){
    state.prefetched=true;
    const warm=()=>{if(currentNoticeState(state))prefetchInbox179(state,['announcements']);};
    if(typeof requestIdleCallback==='function')requestIdleCallback(warm,{timeout:1800});
    else setTimeout(warm,350);
   }
   return true;
  }).catch(()=>{}).finally(()=>{state.statusFlight=null;});
  return state.statusFlight;
 }
 // The status answer and the edge-cached probe can lag behind each other, so each keeps its last revision.
 let announcementRevision,probedRevision,announcementProbeRunning=false,lastAnnouncementProbe=0,announcementSteadyPolls142=0,announcementTimer142=null;
 const ANNOUNCEMENT_WARM_POLL_MS142=12000,ANNOUNCEMENT_STEADY_POLL_MS142=45000,ANNOUNCEMENT_MIN_GAP_MS142=15000;
 function scheduleAnnouncementPoll142(){
  clearTimeout(announcementTimer142);
  const delay=announcementSteadyPolls142<3?ANNOUNCEMENT_WARM_POLL_MS142:ANNOUNCEMENT_STEADY_POLL_MS142;
  announcementTimer142=setTimeout(()=>pollAnnouncements112(false,true),delay);
 }
 async function pollAnnouncements112(force=false,fromTimer=false){
  const minGap=force?1000:(fromTimer&&announcementSteadyPolls142<3?ANNOUNCEMENT_WARM_POLL_MS142-500:ANNOUNCEMENT_MIN_GAP_MS142);
  if(document.visibilityState!=='visible'||navigator.onLine===false||announcementProbeRunning||Date.now()-lastAnnouncementProbe<minGap){
   if(fromTimer)scheduleAnnouncementPoll142();
   return;
  }
  announcementProbeRunning=true;
  lastAnnouncementProbe=Date.now();
  let changed=false;
  try{
   const response=await fetch('/api/announcements/revision',{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout?.(6000)});
   if(!response.ok)return;
   const {revision}=await response.json();
   if(typeof revision!=='string'||revision===probedRevision)return;
   const state=getNoticeState();
   await state.statusFlight;
   if(revision===announcementRevision){probedRevision=revision;return;}
   if(currentNoticeState(state)&&await refreshStatus(true,true)){probedRevision=revision;changed=true;}
  }catch{/* Retry on the next visible poll. */}
  finally{
   announcementProbeRunning=false;
   if(changed)announcementSteadyPolls142=0;
   else if(fromTimer)announcementSteadyPolls142=Math.min(announcementSteadyPolls142+1,3);
   scheduleAnnouncementPoll142();
  }
 }
 function recountAfterRead(state){
  state.statusVersion++;
  Promise.resolve(state.statusFlight).then(()=>{if(currentNoticeState(state))refreshStatus(true);});
 }
 window.refreshSocialNotifications100=()=>refreshStatus(true);
 window.prefetchSocialNotifications179=()=>prefetchInbox179(getNoticeState());
 function mountItems(root,items,opts={}){for(const c of boardControllers)c.dispose();boardControllers=[];root.innerHTML=items.length?items.map(i=>S.postMarkup(i)).join(''):'<div class="social-empty100"><b>'+(opts.mine?'还没有发布过心愿':'还没有公开心愿')+'</b><small>'+(opts.mine?'你在「写个心愿」提交的公开或私密反馈都会集中显示在这里。':'写下第一条心愿或建议，与大家一起讨论吧。')+'</small></div>';for(const item of items)boardControllers.push(S.mountPost(root.querySelector('[data-wish-id="'+item.id+'"]'),item,{user,login,refresh:opts.refresh,changed:()=>refreshStatus(true)}));S.fallback(root);}
 openFeedbackDialog=async function(){
  feedbackActiveTab='board';
  const owner=user()?.id||'guest',dialog=S.makeDialog('feedbackDialog','许愿箱 · 反馈与社区'),body=dialog.querySelector('.insight-body');let ticket=0,composer=null,identity=null,form=null;
  if(wishDraftOwner96!==owner){wishDraftOwner96=owner;wishDraft={content:'',public:false,anonymous:true,avatar:preferredAvatar()};}
  function wishContent(){const el=form.querySelector('#fbContent');return window.DeepRichTextEditor?DeepRichTextEditor.fieldValue(el):el.value;}
  function remember(){if(form)wishDraft={content:wishContent(),public:form.querySelector('#fbIsPublic').checked,anonymous:identity.value.is_anonymous,avatar:identity.value.anon_avatar_id};}
  function dispose(){ticket++;remember();composer?.dispose();for(const c of boardControllers)c.dispose();boardControllers=[];}
  function onFeedbackClose(){if(dialog.open||(typeof DialogStack!=='undefined'&&DialogStack.isPromoting(dialog))){dialog.addEventListener('close',onFeedbackClose,{once:true});return;}dispose();}
  dialog.addEventListener('close',onFeedbackClose,{once:true});
  const active=()=>dialog.open&&(user()?.id||'guest')===owner;
  async function render(){
   remember();for(const c of boardControllers)c.dispose();boardControllers=[];const current=++ticket,tab=feedbackActiveTab;
   body.innerHTML='<div class="social-hero-banner107"><div class="social-hero-copy107"><strong>功能许愿 · 问题反馈 · 玩家交流</strong></div></div><nav class="social-tabs100 feedback-tabs" aria-label="许愿箱栏目">'+[['board','fbTabBoard','大家的心愿'],['submit','fbTabSubmit','写个心愿'],['mine','fbTabMine96','我的心愿']].map(([key,id,label])=>'<button type="button" class="btn" role="tab" aria-selected="'+(tab===key)+'" id="'+id+'">'+label+'</button>').join('')+'</nav><div class="social-board-body100"></div>';
   for(const [id,next]of [['fbTabBoard','board'],['fbTabSubmit','submit'],['fbTabMine96','mine']])body.querySelector('#'+id).onclick=()=>{feedbackActiveTab=next;render();};const panel=body.querySelector('.social-board-body100');
   if((tab==='submit'||tab==='mine')&&!user()){panel.innerHTML=loginMarkup();bindLogin(panel);return;}
   if(tab==='submit'){
    if(!form){form=document.createElement('form');form.id='wishForm';form.className='social-wish-form100';form.innerHTML='<div class="social-form-card107"><label for="fbContent" class="fieldtitle">想让 DeepChuni 增加或改进什么？</label><textarea id="fbContent" rows="5" maxlength="2000" placeholder="写下新功能想法、曲库/定数修正建议或使用中遇到的问题（支持上传截图）…"></textarea><div class="social-wish-media100"></div></div><div class="social-form-settings107"><div class="social-form-setting-block107"><label class="social-form-option100"><input id="fbIsPublic" type="checkbox"><span><b>公开到「大家的心愿」</b></span></label></div><div class="social-wish-identity100"></div></div><div class="social-form-submit100"><p class="social-error100" role="alert"></p><button type="button" id="fbPreviewBtn282" class="btn small">预览</button><button type="submit" id="fbSubmitBtn" class="btn gold">送出心愿</button></div>';form.querySelector('textarea').value=wishDraft.content;form.querySelector('#fbIsPublic').checked=wishDraft.public;}
    panel.append(form);
    if(!window.DeepRichTextEditor&&typeof ensureChunk198==='function')try{await ensureChunk198('rich-text-editor');}catch{}
    if(window.DeepRichTextEditor){const field=form.querySelector('#fbContent');if(field&&!field.classList.contains('rte-surface'))DeepRichTextEditor.mount(field,{max:2000,label:'心愿内容',value:wishDraft.content});else if(field)DeepRichTextEditor.setFieldValue(field,wishDraft.content);}
    if(!identity){
     identity=S.identity(form.querySelector('.social-wish-identity100'),{selected:wishDraft.avatar,anonymous:wishDraft.anonymous,owner});
     form.querySelector('.wish-comment-anonymous96').id='fbIsAnon';
     composer=M.composer(form.querySelector('.social-wish-media100'),{canUpload:()=>!!user()});
     const submit=form.querySelector('#fbSubmitBtn'),preview=form.querySelector('#fbPreviewBtn282');
     const error=form.querySelector('.social-form-submit100 .social-error100');
     preview.onclick=()=>{
      if(!active()||!user()){login();return;}
      remember();
      const avatarId=wishDraft.anonymous?wishDraft.avatar:'';
      const chosen=avatarId&&typeof AVATARS!=='undefined'?AVATARS.find(a=>a.id===avatarId):null;
      const name=wishDraft.anonymous?(chosen?.name||(avatarId?'匿名玩家':'随机角色')):(user().display_name||user().username);
      S.previewPost({kind:'wish',content:wishDraft.content,username:name,avatar:avatarId,
       isPublic:wishDraft.public,isAnonymous:wishDraft.anonymous,isAdmin:user().admin_access,createdAt:Date.now()},composer,error);
     };
     form.onsubmit=async e=>{
      e.preventDefault();
      if(!active()||!user()){login();return;}
      if(submit.disabled)return;
      submit.disabled=preview.disabled=true;
      error.textContent='';
      remember();
      const post={content:wishDraft.content,is_public:wishDraft.public,...identity.value};
      try{
       const imageIds=await composer.upload(),data=await M.request('/api/feedback','POST',{...post,imageIds});
       composer.commit();wishDraft.content='';if(window.DeepRichTextEditor)DeepRichTextEditor.setFieldValue(form.querySelector('#fbContent'),'');else form.querySelector('textarea').value='';
       toast(data.message);feedbackActiveTab='mine';await render();refreshStatus(true);
      }catch(ex){error.textContent=ex.message;}
      finally{submit.disabled=preview.disabled=false;}
     };
    }
    return;
   }
   panel.innerHTML='<p role="status" class="note">正在读取心愿…</p>';try{const mine=tab==='mine',page=mine?wishMinePage96:wishBoardPage,d=await M.request('/api/feedbacks?page='+page+(mine?'&mine=1':''));if(current!==ticket||!active())return;panel.innerHTML='<div id="fbBoardList"></div>'+S.pagination(d.page,d.pages,'wishes');mountItems(panel.querySelector('#fbBoardList'),d.feedbacks,{mine,refresh:render});panel.querySelectorAll('[data-social-page]').forEach(b=>b.onclick=()=>{if(mine)wishMinePage96=Number(b.dataset.socialPage);else wishBoardPage=Number(b.dataset.socialPage);render();});}catch(e){if(current===ticket&&active())panel.innerHTML='<p class="social-error100">'+E(e.message)+'</p>';}
  }
  await render();
 };
 async function openDetail(id,commentId=null){
  const state=getNoticeState(),ticket=++detailTicket;
  const dialog=S.makeDialog('socialDetailDialog100','讨论详情'),body=dialog.querySelector('.insight-body');
  detailController?.dispose();
  detailController=null;
  body.innerHTML='<p class="note" role="status">正在读取详情…</p>';
  const active=()=>dialog.open&&ticket===detailTicket&&currentNoticeState(state);
  dialog.onclose=()=>{
   if(dialog.open||(typeof DialogStack!=='undefined'&&DialogStack.isPromoting(dialog)))return;
   detailTicket++;
   detailController?.dispose();
   detailController=null;
   body.replaceChildren();
  };
  try{
   const cacheKey=!commentId?String(state.owner+':'+id):'';
   const cachedDetail=cacheKey?detailCache179.get(cacheKey):null;
   let data;
   if(cachedDetail&&cachedDetail.expires>Date.now()){
    data=cachedDetail.data;
   }else{
    const path='/api/feedbacks/'+encodeURIComponent(id)+(commentId?'?target='+encodeURIComponent(commentId):'');
    data=await M.request(path);
    if(cacheKey&&data?.feedback?.kind==='announcement'){
     detailCache179.set(cacheKey,{data,expires:Date.now()+90000});
     if(detailCache179.size>24)detailCache179.delete(detailCache179.keys().next().value);
    }
   }
   if(!active())return null;
   const post=data.feedback;
   dialog.querySelector('h2').textContent=post.kind==='announcement'?'站点公告':'心愿讨论';
   body.innerHTML=S.postMarkup(post);
   detailController=S.mountPost(body.querySelector('article'),post,{user,login,refresh:()=>{if(cacheKey)detailCache179.delete(cacheKey);dialog.close();refreshStatus(true);},
    changed:()=>{if(cacheKey)detailCache179.delete(cacheKey);refreshStatus(true);},target:commentId,initialThread:data.thread});
   if(post.kind==='announcement')acknowledgeAnnouncement(state,post);
   return post;
  }catch(error){
   if(active()){
    body.innerHTML='<p class="social-error100" role="alert">'+E(error.message)+'</p><button type="button" class="btn small" data-retry-notice-detail>重试</button>';
    body.querySelector('[data-retry-notice-detail]').onclick=()=>openDetail(id,commentId);
   }
   return null;
  }
 }
 window.openSocialDetail100=openDetail;
 const noticeArrow='<svg class="notice-arrow111" viewBox="0 0 20 20" aria-hidden="true"><path d="m7 4 6 6-6 6"/></svg>';
 const inboxItems=(data,category)=>data?.[category==='announcements'?'feedbacks':'notifications']||[];
 const viewIsCurrent=view=>inboxView===view&&view.dialog.open&&currentNoticeState(view.state);
 function unreadNotice(item,category,state){
  if(category==='mine')return !item.read;
  return state.owner==='guest'?Number(item.announcedAt||1)>guestReadAt107():!!item.unread;
 }
 function noticeCard(item,category,state){
  const announcement=category==='announcements',unread=unreadNotice(item,category,state),pinned=announcement&&!!item.pinned;
  const event={wish_like:'点赞了你的'+(item.kind==='announcement'?'公告':'心愿'),comment_like:'点赞了你的评论',
   comment:'评论了你的'+(item.kind==='announcement'?'公告':'心愿'),reply:'回复了你的评论'}[item.type]||'与你互动';
  const pinBadge=pinned?'<span class="notice-pin-badge179">置顶</span>':'';
  const title=announcement?(pinBadge+E(item.title||'站点公告')):
   '<b>'+E(item.actor)+'</b>'+S.badge(item)+'<span class="notice-event111">'+event+'</span>';
  const meta=announcement?'<b>'+E(item.username)+'</b>':E(item.unavailable?'讨论已移除':item.title||'心愿讨论');
  return `<button type="button" class="notice-row111 social-notification100${pinned?' is-pinned179':''}${unread?' unread':''}" data-notice-open="${item.id}"${pinned?' data-pinned="1"':''}>
   ${S.avatarMarkup(item)}<span class="notice-copy111"><span class="notice-title111">${title}</span>
   <span class="notice-meta111"><span>${meta}</span><span>${S.date(item.announcedAt||item.createdAt)}</span></span></span>
   <span class="notice-side111"><span class="social-unread-label100" ${unread?'':'hidden'}>未读</span>${noticeArrow}</span></button>`;
 }
 function paintReadFlags(view){
  if(!view||!viewIsCurrent(view))return;
  for(const item of inboxItems(view.data,view.category)){
   const row=view.root.querySelector('[data-notice-open="'+item.id+'"]');
   if(!row)continue;
   const unread=unreadNotice(item,view.category,view.state);
   row.classList.toggle('unread',unread);
   row.querySelector('.social-unread-label100').hidden=!unread;
  }
 }
 function recordRead(state,category,id=null,decrement=true){
  if(!currentNoticeState(state))return;
  state.readVersion[category]++;
  const entries=[...state.pages.values()].filter(e=>e.category===category).map(e=>e.data);
  if(inboxView?.state===state&&inboxView.category===category)entries.push(inboxView.data);
  for(const data of entries)for(const item of inboxItems(data,category)){
   if(id!==null&&item.id!==id)continue;
   if(category==='announcements')item.unread=false;
   else item.read=true;
  }
  if(id===null)state.counts[category]=0;
  else if(decrement)state.counts[category]=Math.max(0,state.counts[category]-1);
  paintReadFlags(inboxView);
  paintNoticeCounts(state);
  recountAfterRead(state);
 }
 async function acknowledgeAnnouncement(state,post){
  if(state.owner==='guest'){
   if(setGuestReadAt107(Number(post.announcedAt||1))){
    if(state.latestAnnouncementAt<=guestReadAt107())state.counts.announcements=0;
    paintReadFlags(inboxView);
    paintNoticeCounts(state);
    recountAfterRead(state);
   }
   return;
  }
  const cached=[...state.pages.values()].filter(entry=>entry.category==='announcements')
   .flatMap(entry=>inboxItems(entry.data,'announcements')).find(item=>item.id===post.id&&item.announcedAt===post.announcedAt);
  if(cached&&!cached.unread)return;
  try{
   await M.request('/api/announcements/'+post.id+'/read','POST',{});
   recordRead(state,'announcements',post.id,!!cached?.unread);
  }catch(error){if(currentNoticeState(state))toast(error.message);}
 }
 async function openNoticeItem(view,item,button){
  if(button.disabled)return;
  button.disabled=true;
  try{
   const {category,state}=view,announcement=category==='announcements';
   const post=item.unavailable?null:await openDetail(announcement?item.id:item.postId,announcement?null:item.commentId);
   if(!announcement&&!item.read&&(post||item.unavailable)&&currentNoticeState(state)){
    await M.request('/api/notifications/read','POST',{id:item.id});
    recordRead(state,category,item.id);
   }
  }catch(error){if(currentNoticeState(view.state))toast(error.message);}
  finally{button.disabled=false;}
 }
 function paintInbox(view,data){
  if(!viewIsCurrent(view)||view.data===data)return;
  view.data=data;
  const {category,state,root}=view,items=inboxItems(data,category);
  let html='';
  if(!items.length){
   html='<p class="notice-empty111">'+(category==='announcements'?'暂时没有公告':'暂时没有互动通知')+'</p>';
  }else if(category==='announcements'){
   const pinnedItem=items.find(it=>it.pinned);
   const regularItems=pinnedItem?items.filter(it=>it.id!==pinnedItem.id):items;
   if(pinnedItem){
    html+='<div class="notice-pinned-slot179" role="group" aria-label="置顶公告位">'+noticeCard(pinnedItem,category,state)+'</div>';
   }
   html+=regularItems.map(item=>noticeCard(item,category,state)).join('');
  }else{
   html=items.map(item=>noticeCard(item,category,state)).join('');
  }
  root.innerHTML=html;
  if(data.pages>1)root.insertAdjacentHTML('beforeend',S.pagination(data.page,data.pages,'inbox'));
  const byId=new Map(items.map(item=>[String(item.id),item]));
  root.querySelectorAll('[data-notice-open]').forEach(button=>button.onclick=()=>openNoticeItem(view,byId.get(button.dataset.noticeOpen),button));
  root.querySelectorAll('[data-social-page]').forEach(button=>button.onclick=()=>openNotifications(Number(button.dataset.socialPage)));
  S.fallback(root);
 }
 async function loadInboxView(view){
  if(!viewIsCurrent(view)||view.category==='mine'&&view.state.owner==='guest')return;
  const {state,category,page,root}=view,key=category+':'+page,cached=state.pages.get(key);
  if(cached){
   paintInbox(view,cached.data);
   if(cached.expires>Date.now())return;
  }
  if(!state.flights.has(key)){
   const version=state.readVersion[category],path=category==='announcements'?'/api/announcements?format=summary&page=':'/api/notifications?page=';
   const request=M.request(path+page).then(data=>{
    if(!currentNoticeState(state)||version!==state.readVersion[category])return null;
    state.pages.delete(key);
    state.pages.set(key,{category,data,expires:Date.now()+inboxFreshMs});
    if(page===1)saveStoredInbox179(state.owner,category,data);
    if(state.pages.size>inboxPageLimit)state.pages.delete(state.pages.keys().next().value);
    return data;
   }).finally(()=>state.flights.delete(key));
   state.flights.set(key,request);
  }
  try{
   const data=await state.flights.get(key);
   if(data)paintInbox(view,data);
   else if(viewIsCurrent(view)&&!view.data)loadInboxView(view);
  }catch(error){
   if(!viewIsCurrent(view))return;
   if(error.status===401){state.pages.delete(key);view.data=null;}
   if(view.data)return;
   root.innerHTML='<div class="notice-empty111"><p class="social-error100" role="alert">'+E(error.message)+'</p><button type="button" class="btn small" data-retry-inbox>重试</button></div>';
   root.querySelector('[data-retry-inbox]').onclick=()=>openNotifications(page);
  }
 }
 function openNotifications(page=1){
  const state=getNoticeState(),dialog=S.makeDialog('notificationsDialog100','通知中心'),body=dialog.querySelector('.insight-body');
  if(!body.querySelector('.social-inbox-list100')){
   dialog.setAttribute('aria-label','通知中心');
   body.innerHTML=`<nav class="notice-tabs111" role="tablist" aria-label="通知分类">
    <button type="button" id="noticeAnnouncements111" class="btn" role="tab" data-inbox-tab="announcements" aria-controls="noticePanel111">公告通知<span data-inbox-count="announcements" hidden></span></button>
    <button type="button" id="noticeInteractions111" class="btn" role="tab" data-inbox-tab="mine" aria-controls="noticePanel111">互动通知<span data-inbox-count="mine" hidden></span></button>
   </nav><div class="notice-tools111"><button type="button" class="btn small" data-notice-read-all>全部标为已读</button></div>
   <section class="social-inbox-list100" id="noticePanel111" role="tabpanel"></section>`;
   body.querySelectorAll('[data-inbox-tab]').forEach(button=>button.onclick=()=>{inboxTab=button.dataset.inboxTab;openNotifications();});
   body.querySelector('[data-notice-read-all]').onclick=async event=>{
    const button=event.currentTarget,view=inboxView;
    if(!viewIsCurrent(view)||button.disabled)return;
    button.disabled=true;
    try{
     await M.request('/api/notifications/read-all','POST',{category:view.category});
     recordRead(view.state,view.category);
    }catch(error){if(currentNoticeState(view.state))toast(error.message);}
    finally{button.disabled=false;}
   };
  }
  const root=body.querySelector('.social-inbox-list100');
  const view={state,category:inboxTab,page,dialog,root,data:null};
  inboxView=view;
  for(const tab of body.querySelectorAll('[data-inbox-tab]')){
   const selected=tab.dataset.inboxTab===view.category;
   tab.setAttribute('aria-selected',String(selected));
   if(selected)root.setAttribute('aria-labelledby',tab.id);
  }
  body.querySelector('.notice-tools111').hidden=state.owner==='guest';
  paintNoticeCounts(state);
  if(view.category==='mine'&&state.owner==='guest'){root.innerHTML=loginMarkup();bindLogin(root);return;}
  if(!state.pages.has(view.category+':'+page))root.innerHTML='<p class="notice-empty111" role="status">正在读取通知…</p>';
  loadInboxView(view);
  if(state.owner!=='guest'){
   const otherCat=view.category==='announcements'?'mine':'announcements';
   prefetchInbox179(state,[otherCat]);
  }
 }
 window.openNotifications100=openNotifications;
 const oldRender=render;render=function(...args){const result=oldRender.apply(this,args);ensureBell();return result;};
 if(typeof renderAccountCenter==='function'){const oldAcc=renderAccountCenter;renderAccountCenter=function(...args){const r=oldAcc.apply(this,args);ensureBell();return r;};}
 ensureBell();setTimeout(ensureBell,0);new MutationObserver(ensureBell).observe(document.querySelector('.headright'),{childList:true});
 setInterval(()=>{ensureBell();if(user())refreshStatus();},180000);
 document.addEventListener('visibilitychange',()=>{ensureBell();if(document.visibilityState==='visible'){refreshStatus(true);pollAnnouncements112(true);}});
 window.addEventListener('online',()=>{refreshStatus(true);pollAnnouncements112(true);});
 pollAnnouncements112(true);
})();
