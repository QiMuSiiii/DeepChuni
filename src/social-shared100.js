window.DeepSocial100=(()=>{
 const M=window.SocialMedia100,E=M.escape;let catalogPromise,threadSerial101=0;
 const chevron101='<svg class="social-chevron101" viewBox="0 0 20 20" aria-hidden="true"><path d="m5 7.5 5 5 5-5"/></svg>';
 function commentsButton101(item){return '<button type="button" class="btn small social-comments-toggle101" data-wish-comments aria-expanded="false"><svg class="social-comment-symbol101" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 14.5 2.5 17V5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2Z"/><path d="M6 7h8M6 10.5h5"/></svg><b class="social-comment-label101">评论</b><span class="social-comment-count101">'+item.comments+'</span>'+chevron101+'</button>';}
 const avatar=id=>{const s=String(id||'');if(s.startsWith('ann-avatar:'))return '/api/announcements/avatar/'+encodeURIComponent(s.slice(11));return '/theme/'+encodeURIComponent(s||'avatar-blue-whale-reference')+'?head=1';};
 const date=value=>new Date(typeof value==='string'?value:Number(value)).toLocaleString('zh-CN',{hour12:false});
 const badge=item=>item.isAdmin?'<span class="social-admin100">管理员</span>':'';
 const content=item=>{if(item.content==='[图片]'&&item.images?.length)return '';const RT=window.DeepRichText;return RT?RT.renderHtml(item.content):E(item.content);};
 const richClass=item=>window.DeepRichText?.isRichStored(item.content)?' is-rich rte-body':'';
 const avatarMarkup=item=>'<img class="wish-avatar" src="'+avatar(item.avatar)+'" width="40" height="40" alt="" loading="lazy">';
 function fallback(root){root.querySelectorAll('.wish-avatar').forEach(i=>i.onerror=()=>{i.onerror=null;i.src=avatar();});M.bindGallery(root);window.DeepRichText?.paint(root);}
 function makeDialog(id,title){let d=document.getElementById(id);if(!d){d=document.createElement('dialog');d.id=id;d.className='insight-dialog social-dialog100';d.innerHTML='<div class="dialoghead"><h2></h2><button type="button" class="btn small" data-social-close>关闭</button></div><div class="insight-body"></div>';document.body.append(d);d.querySelector('[data-social-close]').onclick=()=>d.close();}d.querySelector('h2').textContent=title;d.classList.add('social-dialog100');if(typeof DialogStack!=='undefined')DialogStack.open(d);else if(!d.open)d.showModal();return d;}
 function pagination(page,pages,scope='social'){return '<nav class="wish-pagination social-pagination101" aria-label="分页"><button type="button" class="btn small" data-social-page="'+(page-1)+'" data-scope="'+E(scope)+'" '+(page<=1?'disabled':'')+'>上一页</button><span class="social-page-number101" role="img" aria-label="第'+page+'页，共'+pages+'页">'+page+' / '+pages+'</span><button type="button" class="btn small" data-social-page="'+(page+1)+'" data-scope="'+E(scope)+'" '+(page>=pages?'disabled':'')+'>下一页</button></nav>';}
 async function chooseAvatar(selected,onChoose){
  if(typeof openAvatarLibrary==='function'){openAvatarLibrary('wish',{selected,onChoose});return;}
  const dialog=makeDialog('socialAvatarDialog100','选择匿名角色'),body=dialog.querySelector('.insight-body');body.innerHTML='<input type="search" placeholder="搜索全部角色" aria-label="搜索匿名角色"><div class="social-avatar-grid100"></div><div class="social-avatar-pages100"></div>';
  const cat=await (catalogPromise||=(M.request('/api/avatars').catch(e=>{catalogPromise=null;throw e;})));let page=1;
  function paint(){const q=body.querySelector('input').value.trim().toLowerCase(),items=cat.avatars.filter(a=>!q||(a.name+' '+a.id+' '+(a.category||'')).toLowerCase().includes(q)),pages=Math.max(1,Math.ceil(items.length/60));page=Math.min(page,pages);body.querySelector('.social-avatar-grid100').innerHTML=items.slice((page-1)*60,page*60).map(a=>'<button type="button" data-avatar="'+E(a.id)+'" title="'+E(a.name)+'"><img src="'+avatar(a.id)+'" alt="" loading="lazy"><span>'+E(a.name)+'</span></button>').join('');body.querySelector('.social-avatar-pages100').innerHTML=pagination(page,pages);body.querySelectorAll('[data-avatar]').forEach(b=>b.onclick=()=>{onChoose(b.dataset.avatar);dialog.close();});body.querySelectorAll('[data-social-page]').forEach(b=>b.onclick=()=>{page=Number(b.dataset.socialPage);paint();});}body.querySelector('input').oninput=()=>{page=1;paint();};paint();
 }
 function identity(root,{selected='',anonymous=true,owner='admin',onChange=()=>{}}={}){
  root.innerHTML='<label class="ui-switch-row"><span><b>匿名发布</b><small>用游戏角色代替你的名字和头像</small></span><input type="checkbox" role="switch" class="ui-switch wish-comment-anonymous96" '+(anonymous?'checked':'')+'></label><section class="wish-avatar-choice96" data-avatar-id="'+E(selected)+'"><div class="wish-identity-preview96"></div><div class="wish-identity-buttons96"><button type="button" class="btn small" data-wish-avatar>选择角色</button><button type="button" class="btn small" data-wish-random>改回随机</button></div></section>';
  const choice=root.querySelector('.wish-avatar-choice96'),check=root.querySelector('input');function paint(){choice.hidden=!check.checked;choice.dataset.avatarId=selected;choice.querySelector('.wish-identity-preview96').innerHTML=selected?avatarMarkup({avatar:selected})+'<div><b>已选好角色</b><small>用这个角色的头像和名字</small></div>':'<span class="wish-random-icon96" aria-hidden="true">?</span><div><b>随机角色</b><small>发布时随机选一个</small></div>';choice.querySelector('[data-wish-random]').hidden=!selected;fallback(choice);onChange({is_anonymous:check.checked,anon_avatar_id:selected});}
  function select(id){if(!root.isConnected)return;selected=id;try{localStorage.setItem('chuni-wish-avatar96:'+owner,JSON.stringify(id));}catch{}paint();}
  choice.querySelector('[data-wish-avatar]').onclick=()=>chooseAvatar(selected,select);choice.querySelector('[data-wish-random]').onclick=()=>select('');check.onchange=paint;paint();return {get value(){return {is_anonymous:check.checked,anon_avatar_id:selected};}};
 }
 function confirmDialog(messageText,confirmLabel='确认删除'){
  return new Promise(resolve=>{
   let d=document.getElementById('socialConfirmDialog100');
   if(!d){d=document.createElement('dialog');d.id='socialConfirmDialog100';d.className='insight-dialog social-dialog100 social-confirm-dialog';d.innerHTML='<div class="dialoghead"><h2>操作确认</h2><button type="button" class="btn small" data-confirm-cancel>取消</button></div><p class="social-confirm-msg"></p><div class="social-confirm-actions" style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px"><button type="button" class="btn small" data-confirm-cancel>取消</button><button type="button" class="btn gold" data-confirm-ok></button></div>';document.body.append(d);}
   d.querySelector('.social-confirm-msg').textContent=messageText;
   const okBtn=d.querySelector('[data-confirm-ok]');okBtn.textContent=confirmLabel;
   let settled=false;const finish=val=>{if(settled)return;settled=true;if(d.open)d.close();resolve(val);};
   d.querySelectorAll('[data-confirm-cancel]').forEach(b=>b.onclick=()=>finish(false));
   okBtn.onclick=()=>finish(true);
   const onClose=()=>{if(d.open||(typeof DialogStack!=='undefined'&&DialogStack.isPromoting(d))){d.addEventListener('close',onClose,{once:true});return;}finish(false);};
   d.addEventListener('cancel',e=>{e.preventDefault();finish(false);},{once:true});
   d.addEventListener('close',onClose,{once:true});
   if(typeof DialogStack!=='undefined')DialogStack.open(d);else if(!d.open)d.showModal();
  });
 }
 const STATUS_BADGE105={pending:'',planned:'<span class="social-status-badge status-planned">已排期</span>',done:'<span class="social-status-badge status-done">已实现</span>',declined:'<span class="social-status-badge status-declined">暂缓</span>'};
 function postMarkup(item,{admin=false,summary=false,preview=false}={}){
  const statusTag=item.kind==='announcement'?'':(STATUS_BADGE105[item.status]||'');
  const pinBadge=item.kind==='announcement'&&item.pinned?'<span class="social-pin-badge179">置顶</span>':'';
  const kindBadge=item.kind==='announcement'?'<span class="social-kind-badge107">官方公告</span>':'';
  const realUserTag=admin&&item.realUser?` <button type="button" class="textbtn social-realuser-btn" data-user="${E(item.realUser.id)}" title="查看提交账号详情">${item.isAdmin?'投稿账号':'作者: '+E(item.realUser.displayName||item.realUser.username)+' (@'+E(item.realUser.username)+')'}</button>`:'';
  const statusSelect=admin&&item.kind==='wish'?`<label class="social-admin-status-label">状态 <select data-wish-status="${item.id}">${[['pending','待处理'],['planned','已排期'],['done','已完成'],['declined','暂缓/不采纳']].map(([v,l])=>`<option value="${v}" ${(item.status||'pending')===v?'selected':''}>${l}</option>`).join('')}</select></label>`:'';
  const pinBtn=admin&&item.kind==='announcement'?`<button type="button" class="btn small social-pin-btn179${item.pinned?' is-pinned':''}" data-social-pin="${item.id}"${item.isPublic?'':' disabled title="草稿公告需发布后才能置顶"'}>${item.pinned?'取消置顶':'置顶'}</button>`:'';
  const likersMarkup=admin?`<div class="social-admin-likers106"><span>点赞 (${item.likes||0})：</span>${(item.likers?.length?item.likers.map(u=>`<button type="button" class="textbtn social-realuser-btn" data-user="${E(u.id)}" title="查看点赞账号详情">${E(u.displayName||u.username)} (@${E(u.username)})</button>`).join(''):'<small>暂无点赞</small>')}</div>`:'';
  const privateTag=item.kind==='announcement'&&!item.isPublic?'<span class="social-private100">草稿</span>':!item.isPublic?'<span class="social-private100">仅我和管理员可见</span>':'';
  const headRight=privateTag?'<div class="social-post-head-right107">'+privateTag+'</div>':'';
  const actions=preview?'':'<div class="wish-actions social-actions100"><button type="button" class="btn small social-like-btn107" data-wish-like aria-pressed="'+!!item.liked+'"><i class="social-heart-ic107" aria-hidden="true">'+(item.liked?'♥':'♡')+'</i><b>'+(item.liked?'已点赞':'点赞')+'</b> <span>'+item.likes+'</span></button>'+commentsButton101(item)+statusSelect+((item.mine&&item.kind==='wish')||admin?'<button type="button" class="textbtn social-delete100" data-delete-wish>删除</button>':'')+pinBtn+(admin&&item.kind==='announcement'?'<button type="button" class="btn small" data-social-edit>编辑</button>':'')+'</div>'+likersMarkup+'<section class="wish-thread" hidden></section>';
  return '<article class="wish-item social-post100'+(item.kind==='announcement'?' is-announcement-post107':'')+(item.pinned?' is-pinned179':'')+(item.kind!=='announcement'&&item.status&&item.status!=='pending'?' status-card-'+E(item.status):'')+'"'+(preview?'':' data-wish-id="'+item.id+'"')+'><div class="social-post-head100">'+avatarMarkup(item)+'<div class="social-post-author107"><div class="social-post-author-row107"><b>'+E(item.username)+'</b>'+badge(item)+kindBadge+pinBadge+statusTag+realUserTag+'</div><small>'+date(item.announcedAt||item.createdAt)+(item.isAnonymous&&item.kind!=='announcement'?' · 匿名发言':'')+'</small></div>'+headRight+'</div>'+(item.title?'<h3 class="social-post-title107">'+E(item.title)+'</h3>':'')+'<div class="social-text100'+richClass(item)+'">'+content(item)+'</div>'+(!summary?M.gallery(item.images,{announcement:item.kind==='announcement'}):'')+actions+'</article>';
 }
 function previewPost(draft,composer,error){
  const announcement=draft.kind==='announcement',title=draft.title?.trim()||'',text=draft.content.trim();
  if(composer.busy){error.textContent='图片正在处理，请稍候';return;}
  if(announcement&&!title){error.textContent='请填写公告标题';return;}
  if(!text&&!composer.count){error.textContent='先写点内容或选择图片吧';return;}
  error.textContent='';
  const dialog=makeDialog('socialPostPreview282',announcement?'公告预览':'心愿预览');
  dialog.classList.add('social-post-preview282');
  dialog.querySelector('[data-social-close]').textContent='继续编辑';
  const body=dialog.querySelector('.insight-body');
  body.innerHTML=postMarkup({...draft,title,content:text,images:composer.previewImages},{preview:true});
  fallback(body);
  dialog.onclose=()=>{if(!dialog.open&&!(typeof DialogStack!=='undefined'&&DialogStack.isPromoting(dialog)))body.replaceChildren();};
 }
 function mountPost(article,item,{admin=false,user=()=>null,login=()=>{},refresh=()=>{},changed=()=>{},edit=()=>{},target=null,initialThread=null}={}){
  const request=M.request,path=(admin?'/api/admin/console/social/posts/':'/api/feedbacks/')+item.id,root=article.querySelector('.wish-thread');let composer=null,identityControl=null,replyTo=null,replyName='',renderTicket=0,currentPage=1;
  const toggle=article.querySelector('[data-wish-comments]');root.id='social-thread101-'+(++threadSerial101);toggle.setAttribute('aria-controls',root.id);
  function expanded101(open){toggle.setAttribute('aria-expanded',String(open));toggle.querySelector('.social-comment-label101').textContent=open?'收起':'评论';toggle.setAttribute('aria-label',(open?'收起':'展开')+'评论，共'+item.comments+'条');article.classList.toggle('social-comments-open101',open);}
  if(item.readOnlyMirror){
   const like=article.querySelector('[data-wish-like]');
   like.disabled=true;like.querySelector('b').textContent='正式站只读';
  }
  const guard=()=>{if(item.readOnlyMirror)return false;if(admin||user())return true;login();return false;};
  function counts(d){if(d.likes!=null){item.likes=d.likes;article.querySelector('[data-wish-like] span').textContent=d.likes;}if(d.comments!=null){item.comments=d.comments;article.querySelector('[data-wish-comments] span').textContent=d.comments;toggle.setAttribute('aria-label',(root.hidden?'展开':'收起')+'评论，共'+d.comments+'条');}}
  function message(text){let p=article.querySelector('.social-post-error100');if(!p){p=document.createElement('p');p.className='social-error100 social-post-error100';article.append(p);}p.textContent=text;}
  const run=async(button,fn)=>{if(button.disabled)return;button.disabled=true;try{await fn();}catch(e){message(e.message);}finally{button.disabled=false;}};
  article.querySelector('[data-wish-like]').onclick=e=>{if(!guard())return;run(e.currentTarget,async()=>{const d=await request('/api/feedbacks/'+item.id+'/like','PUT',{liked:!item.liked});item.liked=d.liked;counts(d);const b=article.querySelector('[data-wish-like]');b.setAttribute('aria-pressed',String(d.liked));b.querySelector('b').textContent=d.liked?'已点赞':'点赞';const ic=b.querySelector('.social-heart-ic107');if(ic)ic.textContent=d.liked?'♥':'♡';changed();});};
  article.querySelector('[data-delete-wish]')?.addEventListener('click',e=>{const btn=e.currentTarget;if(!guard()||!confirm('删除这条'+(item.kind==='announcement'?'公告':'心愿')+'及其评论和图片？'))return;run(btn,async()=>{await request(path,'DELETE');await refresh();changed();});});
  article.querySelector('[data-social-edit]')?.addEventListener('click',()=>edit(item));
  function dispose(){renderTicket++;composer?.dispose();composer=null;}
  async function comments(page=1,commentTarget=null,prefetched=null){
   const ticket=++renderTicket;composer?.dispose();root.hidden=false;expanded101(true);root.innerHTML='<p class="note" role="status">正在读取评论…</p>';
   try{const d=prefetched||await request(path+'/comments?page='+page+(commentTarget?'&target='+commentTarget:''));if(ticket!==renderTicket||!root.isConnected)return;currentPage=d.page;counts({comments:d.total});root.innerHTML='<div class="social-comment-list100">'+(d.comments.length?d.comments.map(c=>'<article class="social-comment100" data-comment-id="'+c.id+'"><div class="social-post-head100">'+avatarMarkup(c)+'<div><b>'+E(c.username)+'</b>'+badge(c)+(admin&&c.realUser?' <button type="button" class="textbtn social-realuser-btn" data-user="'+E(c.realUser.id)+'" title="查看账号详情">'+(c.isAdmin?'投稿账号':'作者: '+E(c.realUser.displayName||c.realUser.username)+' (@'+E(c.realUser.username)+')')+'</button>':'')+'<small>'+date(c.createdAt)+'</small></div></div>'+(c.replyName?'<small class="social-reply-label100">回复 '+E(c.replyName)+'</small>':'')+'<div class="social-text100'+richClass(c)+'">'+content(c)+'</div>'+M.gallery(c.images)+'<div class="social-actions100"><button type="button" class="btn small" data-comment-like="'+c.id+'" aria-pressed="'+!!c.liked+'">'+(c.liked?'已点赞':'点赞')+' '+c.likes+'</button><button type="button" class="textbtn" data-comment-reply="'+c.id+'">回复</button>'+(c.mine||admin?'<button type="button" class="textbtn social-delete100" data-delete-comment="'+c.id+'">删除</button>':'')+'</div></article>').join(''):'<div class="social-empty-comments101"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 18 3 21V6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3Z"/><path d="M8 8h8M8 12h5"/></svg><span>还没有评论，来聊聊吧</span></div>')+'</div>'+(d.pages>1?pagination(d.page,d.pages,'comments'):'')+((admin||user())?'<form class="wish-comment-form social-comment-form100"><div class="social-comment-compose-title101">留下你的想法</div><p class="social-replying100" hidden></p><textarea aria-label="评论内容" maxlength="500" rows="2" placeholder="写下评论，也可以只发图片"></textarea><div class="social-comment-media100"></div><details class="social-identity-details100"><summary><span>发言身份</span>'+chevron101+'</summary><div class="social-comment-identity100"></div></details>'+(admin?'<small class="note">实名或匿名回复均显示管理员标签</small>':'')+'<div class="social-form-submit100"><button type="submit" class="btn gold">发布评论</button><span class="social-error100" role="alert"></span></div></form>':'<button type="button" class="btn" data-social-login>登录 / 注册后参与评论</button>');
    fallback(root);root.querySelector('[data-social-login]')?.addEventListener('click',login);root.querySelectorAll('[data-social-page]').forEach(b=>b.onclick=()=>comments(Number(b.dataset.socialPage)));
    for(const c of d.comments){const el=root.querySelector('[data-comment-id="'+c.id+'"]');el.querySelector('[data-comment-like]').onclick=e=>{if(!guard())return;run(e.currentTarget,async()=>{const r=await request('/api/feedbacks/'+item.id+'/comments/'+c.id+'/like','PUT',{liked:!c.liked});c.liked=r.liked;e.target.textContent=(r.liked?'已点赞':'点赞')+' '+r.likes;e.target.setAttribute('aria-pressed',String(r.liked));changed();});};
     el.querySelector('[data-comment-reply]').onclick=()=>{if(!guard())return;replyTo=c.id;replyName=c.username;paintReply();(root.querySelector('.rte-surface')||root.querySelector('textarea'))?.focus();};el.querySelector('[data-delete-comment]')?.addEventListener('click',e=>{const btn=e.currentTarget;if(!confirm('删除这条评论及其图片？'))return;run(btn,async()=>{const r=await request(path+'/comments/'+c.id,'DELETE');counts(r);if(replyTo===c.id)replyTo=null;await comments(currentPage);changed();});});
    }
    if(item.readOnlyMirror){
     root.querySelectorAll('form,[data-social-login],[data-comment-like],[data-comment-reply],[data-delete-comment]').forEach(el=>el.remove());
    }
    const form=root.querySelector('form');if(form){let selected='';try{selected=JSON.parse(localStorage.getItem('chuni-wish-avatar96:'+(user()?.id||'admin'))||'""');}catch{}identityControl=identity(form.querySelector('.social-comment-identity100'),{selected,owner:user()?.id||'admin'});composer=M.composer(form.querySelector('.social-comment-media100'),{admin,canUpload:guard});paintReply();form.onsubmit=async e=>{e.preventDefault();if(!guard())return;const button=form.querySelector('[type=submit]'),error=form.querySelector('[role=alert]');if(button.disabled)return;button.disabled=true;error.textContent='';try{const imageIds=await composer.upload(),value=identityControl.value,r=await request(path+'/comments'+(!admin&&value.is_anonymous?'/anonymous':''),'POST',{content:(window.DeepRichTextEditor?DeepRichTextEditor.fieldValue(form.querySelector('.rte-surface')||form.querySelector('textarea')):form.querySelector('textarea').value),imageIds,...value,replyTo});composer.commit();replyTo=null;counts(r);await comments(1,r.id);changed();}catch(ex){error.textContent=ex.message;}finally{button.disabled=false;}};richField(form.querySelector('textarea'),{simple:true,max:500,label:'评论内容'});}
    if(commentTarget){const el=root.querySelector('[data-comment-id="'+commentTarget+'"]');if(el){el.classList.add('social-target100');el.scrollIntoView({block:'nearest',behavior:'instant'});}}
   }catch(e){if(ticket===renderTicket)root.innerHTML='<p class="social-error100">'+E(e.message)+'</p><button type="button" class="btn" data-retry-comments>重试</button>';root.querySelector('[data-retry-comments]')?.addEventListener('click',()=>comments(page,commentTarget));}
  }
  function paintReply(){const p=root.querySelector('.social-replying100');if(!p)return;p.hidden=!replyTo;p.innerHTML=replyTo?'回复 '+E(replyName)+' <button type="button" class="textbtn">取消</button>':'';p.querySelector('button')?.addEventListener('click',()=>{replyTo=null;paintReply();});}
  article.querySelector('[data-wish-comments]').onclick=()=>{if(root.hidden)comments();else{dispose();root.hidden=true;root.innerHTML='';expanded101(false);}};
  fallback(article);if(target)comments(1,target,initialThread);return {dispose,comments};
 }
 // The rich text editor loads on demand. Whatever was typed into the plain field meanwhile stays,
 // the caret too, and a word still being composed (拼音, かな) is finished first.
 async function richField(field,opts){
  let composing=false,composed=null;
  field.addEventListener('compositionstart',()=>{composing=true;});
  field.addEventListener('compositionend',()=>{composing=false;composed?.();});
  if(!window.DeepRichTextEditor){
   try{await ensureChunk198('rich-text-editor');}catch{return;}
   if(composing)await new Promise(done=>{composed=()=>setTimeout(done);});
  }
  const focused=document.activeElement===field,{surface}=DeepRichTextEditor.mount(field,opts);
  if(!focused)return;
  surface.focus();
  const caret=getSelection();caret.selectAllChildren(surface.lastElementChild||surface);caret.collapseToEnd();
 }
 return {avatar,chooseAvatar,richField,date,badge,content,avatarMarkup,makeDialog,pagination,identity,postMarkup,previewPost,mountPost,fallback,confirm:confirmDialog};
})();
