(()=>{
 const S=DeepSocial100,M=SocialMedia100,E=M.escape,oldView=view;let page=1,controllers=[],ticket=0,adminMeCache222=null;
 const adminUser=()=>({id:'admin'});
 function dispose(){for(const c of controllers)c.dispose();controllers=[];}
 async function getAdminMe222(){
  if(adminMeCache222)return adminMeCache222;
  try{adminMeCache222=await M.request('/api/admin/console/social/me');}
  catch{adminMeCache222={id:'admin',username:'admin',displayName:state.adminSession?.displayName||state.adminSession?.username||'管理员',avatar:'avatar-blue-whale-reference'};}
  return adminMeCache222;
 }
 async function compressCustomAvatar222(file){
  const bmp=typeof createImageBitmap==='function'?await createImageBitmap(file):await new Promise((res,rej)=>{const img=new Image();img.onload=()=>res(img);img.onerror=()=>rej(Error('图片解码失败'));img.src=URL.createObjectURL(file);});
  const side=Math.min(bmp.width,bmp.height),sx=Math.floor((bmp.width-side)/2),sy=Math.floor((bmp.height-side)/2);
  const cv=document.createElement('canvas');cv.width=256;cv.height=256;
  const ctx=cv.getContext('2d');ctx.drawImage(bmp,sx,sy,side,side,0,0,256,256);
  if(typeof bmp.close==='function')try{bmp.close();}catch{}
  const tryEncode=mime=>new Promise(resolve=>cv.toBlob(b=>resolve(b),mime,0.9));
  let blob=await tryEncode('image/webp');
  if(!blob||blob.type!=='image/webp')blob=await tryEncode('image/png');
  if(!blob)throw Error('头像编码失败');
  const buf=new Uint8Array(await blob.arrayBuffer());
  let bin='';for(let i=0;i<buf.length;i++)bin+=String.fromCharCode(buf[i]);
  return {data:btoa(bin),mime:blob.type||'image/png'};
 }
 async function editor(item=null){
  const me=await getAdminMe222();
  const dialog=S.makeDialog('announcementEditor100',item?'编辑公告':'发布公告'),body=dialog.querySelector('.insight-body');
  const initMode=item?.customPersona?(String(item.avatar||'').startsWith('ann-avatar:')?'custom':(item.username===me.displayName&&item.avatar===me.avatar?'self':'avatar')):'default';
  const persona={
   mode:initMode,
   name:item?.customPersona?(item.username||me.displayName):(initMode==='self'?me.displayName:'大肥鹅'),
   avatar:item?.customPersona?(item.avatar||'avatar-blue-whale-reference'):(initMode==='self'?me.avatar:'avatar-blue-whale-reference')
  };
  body.innerHTML=`<form class="social-editor100">
   <section class="ann-persona-box222" aria-label="公告发布名义设置">
    <div class="ann-persona-head222"><b>发布名义</b><small>可选择官方大肥鹅、管理员原名、Avatar 仓库或自定义头像与昵称</small></div>
    <div class="ann-persona-modes222" role="group" aria-label="名义模式">
     <button type="button" data-persona-mode="default">大肥鹅（默认）</button>
     <button type="button" data-persona-mode="self">管理员原名</button>
     <button type="button" data-persona-mode="avatar">Avatar 仓库</button>
     <button type="button" data-persona-mode="custom">自定义上传</button>
    </div>
    <div class="ann-persona-preview222">
     <img id="annPersonaPreviewImg222" class="wish-avatar ann-persona-avatar222" src="" width="44" height="44" alt="发布头像预览">
     <div class="ann-persona-preview-meta222">
      <div><b id="annPersonaPreviewName222"></b> <span class="social-admin100">管理员</span> <span class="social-kind-badge107">官方公告</span></div>
      <small id="annPersonaPreviewHint222"></small>
     </div>
    </div>
    <div class="ann-persona-fields222" id="annPersonaCustomRow222">
     <label for="annAuthorName222">发布昵称</label>
     <input type="text" id="annAuthorName222" maxlength="32" placeholder="输入公告显示的发布者昵称">
     <div class="ann-persona-pickers222">
      <button type="button" id="annPickAvatarBtn222">从 Avatar 仓库选头像</button>
      <label class="button ann-avatar-upload-btn222" for="annAvatarFile222">上传自定义头像</label>
      <input type="file" id="annAvatarFile222" class="ann-avatar-file222" accept="image/png,image/jpeg,image/webp">
     </div>
     <p id="annAvatarStatus222" class="note" role="status"></p>
    </div>
   </section>
   <label for="announcementTitle100">公告标题</label>
   <input type="text" id="announcementTitle100" maxlength="100" required>
   <label for="announcementBody100">公告内容</label>
   <textarea id="announcementBody100" maxlength="10000" placeholder="写下更新内容，也可以只发图片"></textarea>
   <label class="social-pin-opt179"><input type="checkbox" id="announcementPinned179"><span>置顶到公告栏置顶位（仅保留 1 条置顶，发布时生效）</span></label>
   <div class="social-announcement-media100"></div>
   <div class="social-editor-actions100"><button type="button" data-save-draft>${item?.isPublic?'撤回为草稿':'保存草稿'}</button><button type="button" data-preview-announcement>预览</button><button type="submit" class="primary">${item?.isPublic?'保存公告':'发布公告'}</button></div>
   <p class="social-error100" role="alert"></p>
  </form>`;

  const nameInput=body.querySelector('#annAuthorName222');
  const customRow=body.querySelector('#annPersonaCustomRow222');
  const previewImg=body.querySelector('#annPersonaPreviewImg222');
  const previewName=body.querySelector('#annPersonaPreviewName222');
  const previewHint=body.querySelector('#annPersonaPreviewHint222');
  const avStatus=body.querySelector('#annAvatarStatus222');

  function syncPersonaUI(){
   body.querySelectorAll('[data-persona-mode]').forEach(btn=>btn.classList.toggle('primary',btn.dataset.personaMode===persona.mode));
   const isFixed=persona.mode==='default'||persona.mode==='self';
   customRow.hidden=isFixed;
   const dispName=persona.mode==='default'?'大肥鹅':persona.mode==='self'?me.displayName:(persona.name||me.displayName);
   const dispAv=persona.mode==='default'?'avatar-blue-whale-reference':persona.mode==='self'?me.avatar:persona.avatar;
   previewImg.src=S.avatar(dispAv);
   previewImg.onerror=()=>{previewImg.onerror=null;previewImg.src=S.avatar('avatar-blue-whale-reference');};
   previewName.textContent=dispName;
   previewHint.textContent=persona.mode==='default'?'以官方吉祥物「大肥鹅」名义发布':persona.mode==='self'?`以当前管理员账号原名（@${me.username}）与个人头像发布`:persona.mode==='avatar'?'使用 Avatar 角色仓库头像与自定义昵称发布':'使用自定义上传头像与自定义昵称发布';
   if(!isFixed&&nameInput.value!==persona.name)nameInput.value=persona.name;
  }

  body.querySelectorAll('[data-persona-mode]').forEach(btn=>btn.onclick=()=>{
   const next=btn.dataset.personaMode;
   persona.mode=next;
   if(next==='default'){persona.name='大肥鹅';persona.avatar='avatar-blue-whale-reference';}
   else if(next==='self'){persona.name=me.displayName;persona.avatar=me.avatar;}
   else if(!persona.name||persona.name==='大肥鹅'){persona.name=me.displayName;}
   syncPersonaUI();
  });
  nameInput.oninput=()=>{persona.name=nameInput.value;previewName.textContent=nameInput.value.trim()||me.displayName;};
  body.querySelector('#annPickAvatarBtn222').onclick=()=>{
   S.chooseAvatar(persona.avatar,chosen=>{
    persona.mode='avatar';
    persona.avatar=chosen;
    if(!persona.name||persona.name==='大肥鹅')persona.name=me.displayName;
    avStatus.textContent='已从 Avatar 仓库选定头像';
    syncPersonaUI();
   });
  };
  body.querySelector('#annAvatarFile222').onchange=async ev=>{
   const file=ev.target.files?.[0];if(!file)return;
   avStatus.textContent='正在裁剪并上传自定义头像…';
   try{
    const encoded=await compressCustomAvatar222(file);
    const res=await M.request('/api/admin/console/social/avatar','POST',encoded,true);
    persona.mode='custom';
    persona.avatar=res.avatarId;
    if(!persona.name||persona.name==='大肥鹅')persona.name=me.displayName;
    avStatus.textContent='自定义头像上传成功，已实时预览';
    syncPersonaUI();
   }catch(err){
    avStatus.textContent='头像上传失败：'+err.message;
   }finally{
    ev.target.value='';
   }
  };
  syncPersonaUI();

  body.querySelector('#announcementTitle100').value=item?.title||'';
  const announcementSeed=item?.content==='[图片]'?'':item?.content||'';
  body.querySelector('#announcementBody100').value=announcementSeed;
  if(window.DeepRichTextEditor)DeepRichTextEditor.mount(body.querySelector('#announcementBody100'),{max:10000,label:'公告内容',value:announcementSeed});
  body.querySelector('#announcementPinned179').checked=!!item?.pinned;
  const uploader=M.composer(body.querySelector('.social-announcement-media100'),{admin:true,announcement:true,existing:item?.images||[]});
  const error=body.querySelector('form > [role=alert]');
  const readDraft=()=>({
   title:body.querySelector('#announcementTitle100').value,
   content:window.DeepRichTextEditor?DeepRichTextEditor.fieldValue(body.querySelector('#announcementBody100')):body.querySelector('#announcementBody100').value,
   pinned:body.querySelector('#announcementPinned179').checked,
   authorMode:persona.mode,
   authorName:persona.mode==='default'?'大肥鹅':persona.mode==='self'?me.displayName:(nameInput.value.trim().replace(/[\p{Cc}]/gu,'')||me.displayName),
   authorAvatar:persona.mode==='default'?'avatar-blue-whale-reference':persona.mode==='self'?me.avatar:persona.avatar
  });
  body.querySelector('[data-preview-announcement]').onclick=()=>{
   const draft=readDraft();
   S.previewPost({...draft,kind:'announcement',username:draft.authorName,avatar:draft.authorAvatar,
    isPublic:true,isAdmin:true,createdAt:item?.createdAt||Date.now(),announcedAt:item?.announcedAt},uploader,error);
  };
  dialog.addEventListener('close',()=>uploader.dispose(),{once:true});
  async function save(published){
   const buttons=[...body.querySelectorAll('.social-editor-actions100 button')];
   if(buttons.some(b=>b.disabled))return;
   buttons.forEach(b=>b.disabled=true);
   error.textContent='';
   const draft=readDraft(),pinned=published&&draft.pinned;
   try{
    const imageIds=await uploader.upload();
    const data={
     ...draft,
     published,pinned,imageIds,
     ...(item?{keepImageIds:uploader.keepImageIds}:{})
    };
    await M.request(item?'/api/admin/console/social/posts/'+item.id:'/api/admin/console/social/announcements',item?'PATCH':'POST',data,true);
    uploader.commit();dialog.close();
    status(published?(pinned?'公告已保存并设为置顶':'公告已保存'):'公告已存为草稿');
    await view('announcements');
   }catch(e){error.textContent=e.message;}finally{buttons.forEach(b=>b.disabled=false);}
  }
  body.querySelector('form').onsubmit=e=>{e.preventDefault();save(true);};
  body.querySelector('[data-save-draft]').onclick=()=>save(false);
 }
 view=async function(name,...rest){dispose();if(!['feedback','announcements'].includes(name))return oldView(name,...rest);state.view=name;const request=++ticket,kind=name==='announcements'?'announcement':'wish';$('#sectionTitle').textContent=kind==='wish'?'许愿箱':'公告管理';document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===name));$('#content').innerHTML='<p class="loading">正在读取…</p>';
  try{const [d,storage]=await Promise.all([M.request('/api/admin/console/social/posts?kind='+kind+'&page='+page),M.request('/api/admin/console/social/storage')]);if(request!==ticket||state.view!==name)return;$('#content').innerHTML='<div class="social-admin-board100"><div class="social-admin-toolbar100"><small>'+(kind==='wish'?'公开与私密心愿 · 展开评论即可回复':'发布后进入所有用户的公告通知 · 支持自选发布名义与置顶位')+'</small>'+(kind==='announcement'?'<button type="button" class="primary" data-create-announcement>＋ 发布公告</button>':'')+'<button type="button" data-social-admin-refresh>刷新</button></div><div class="social-admin-posts100"></div>'+S.pagination(d.page,d.pages,'admin')+'<p class="note">图片存储：'+(storage.configured?'已连接':'未连接')+' · '+(storage.bytes/1024**2).toFixed(2)+' MB / '+(storage.limit/1024**3).toFixed(1)+' GB · '+storage.images+' 张</p><button type="button" data-image-cleanup100>清理过期上传</button></div>';
   const root=$('.social-admin-posts100');root.innerHTML=d.feedbacks.length?d.feedbacks.map(item=>S.postMarkup(item,{admin:true})).join(''):'<p class="social-empty100">'+(kind==='wish'?'还没有心愿':'还没有公告，可以先保存草稿')+'</p>';
   for(const item of d.feedbacks){const article=root.querySelector('[data-wish-id="'+item.id+'"]');article.querySelector('[data-wish-like]').hidden=true;const stSel=article.querySelector('[data-wish-status]');if(stSel)stSel.onchange=async e=>{e.target.disabled=true;try{await M.request('/api/admin/console/social/posts/'+item.id+'/status','PATCH',{status:e.target.value},true);status('心愿状态已更新');}catch(ex){status(ex.message,true);e.target.value=item.status||'pending';}finally{e.target.disabled=false;}};const pinBtn=article.querySelector('[data-social-pin]');if(pinBtn)pinBtn.onclick=async e=>{const btn=e.currentTarget;if(btn.disabled)return;btn.disabled=true;try{const nextPin=!item.pinned;await M.request('/api/admin/console/social/posts/'+item.id+'/pin','PATCH',{pinned:nextPin},true);status(nextPin?'已将该公告设为置顶位':'已取消该公告置顶');page=1;await view('announcements');}catch(ex){status(ex.message,true);btn.disabled=false;}};controllers.push(S.mountPost(article,item,{admin:true,user:adminUser,refresh:()=>view(name),edit:async i=>{try{const data=await M.request('/api/admin/console/social/posts/'+i.id);editor(data.feedback);}catch(e){status(e.message,true);}}}));}S.fallback(root);
   $('#content').querySelector('[data-create-announcement]')?.addEventListener('click',()=>editor());$('#content').querySelector('[data-social-admin-refresh]').onclick=()=>view(name);$('#content').querySelectorAll('[data-social-page]').forEach(b=>b.onclick=()=>{page=Number(b.dataset.socialPage);view(name);});$('#content').querySelector('[data-image-cleanup100]').onclick=async e=>{e.currentTarget.disabled=true;try{const r=await M.request('/api/admin/console/social/storage/cleanup','POST',{},true);await view(name);status('已清理 '+(r.cleaned||0)+' 条过期 R2 图片记录');}catch(ex){status(ex.message,true);}};
  }catch(e){if(request===ticket)$('#content').innerHTML='<p class="error">'+E(e.message)+'</p>';}
 };
})();
