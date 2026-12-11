let wishBoardPage=1,wishMinePage96=1,wishRenderTicket=0,wishDraftOwner96=null;
let wishDraft={content:'',public:false,anonymous:true,avatar:''};
function wishAvatarPreference96(){const id=read('chuni-wish-avatar96:'+(siteUser?.id||'guest'),'');return typeof id==='string'?id:'';}
function wishAvatarMarkup(item){return `<img class="wish-avatar" src="${themeHeadURL(item.avatar||'avatar-blue-whale-reference')}" width="42" height="42" alt="" loading="lazy" decoding="async">`;}
function wishPagination(page,pages,scope){return `<div class="wish-pagination"><button type="button" class="btn small" data-wish-page="${page-1}" data-scope="${scope}" ${page<=1?'disabled':''}>上一页</button><span>${page} / ${pages}</span><button type="button" class="btn small" data-wish-page="${page+1}" data-scope="${scope}" ${page>=pages?'disabled':''}>下一页</button></div>`;}
function wishLogin(){const d=$('#feedbackDialog');if(d?.open)d.close();$('#siteAccountBtn').click();}
function wishImageFallback(root){root.querySelectorAll('.wish-avatar').forEach(img=>img.onerror=()=>{img.onerror=null;img.src=themeHeadURL('avatar-blue-whale-reference');});}
function wishIdentityPreview96(id){return `${id?wishAvatarMarkup({avatar:id}):'<span class="wish-random-icon96" aria-hidden="true">RND</span>'}<div><b>${id?esc(avatarLibraryName(id)):'随机 Avatar'}</b><small>${id?'匿名发言固定使用这个角色':'每次发布时从全部 Avatar 随机选择'}</small></div>`;}
function wishAvatarPicker96(id){return `<section class="wish-avatar-choice96" data-avatar-id="${esc(id)}" aria-label="匿名角色"><div class="wish-identity-preview96">${wishIdentityPreview96(id)}</div><div class="wish-identity-buttons96"><button type="button" class="btn small" data-wish-avatar>选择角色</button><button type="button" class="btn small" data-wish-random ${id?'':'hidden'}>恢复随机</button></div></section>`;}
async function openFeedbackDialog(){
 const dialog=insightDialog('feedbackDialog','许愿箱'),body=dialog.querySelector('.insight-body'),owner=siteUser?.id||'guest';
 if(wishDraftOwner96!==owner){wishDraftOwner96=owner;wishDraft={content:'',public:false,anonymous:true,avatar:wishAvatarPreference96()};}
 const active=()=>dialog.open&&body.isConnected&&(siteUser?.id||'guest')===owner;
 function rememberDraft(){if($('#fbContent')&&(siteUser?.id||'guest')===owner)wishDraft={content:$('#fbContent').value,public:$('#fbIsPublic').checked,anonymous:$('#fbIsAnon').checked,avatar:$('#wishForm .wish-avatar-choice96')?.dataset.avatarId||''};}
 dialog.addEventListener('close',rememberDraft,{once:true});
 function tabMarkup(){return `<nav class="feedback-tabs" aria-label="许愿箱栏目"><button type="button" class="btn ${feedbackActiveTab==='board'?'gold':''}" id="fbTabBoard">大家的心愿</button><button type="button" class="btn ${feedbackActiveTab==='submit'?'gold':''}" id="fbTabSubmit">写个心愿</button><button type="button" class="btn ${feedbackActiveTab==='mine'?'gold':''}" id="fbTabMine96">我的心愿</button></nav>`;}
 function bindTabs(){for(const [id,tab]of [['fbTabSubmit','submit'],['fbTabBoard','board'],['fbTabMine96','mine']])$('#'+id).onclick=()=>{rememberDraft();feedbackActiveTab=tab;render();};}
 function updateIdentity96(root,id){root.dataset.avatarId=id;root.querySelector('.wish-identity-preview96').innerHTML=wishIdentityPreview96(id);root.querySelector('[data-wish-random]').hidden=!id;wishImageFallback(root);}
 function bindIdentity96(root){
  const select=id=>{if(!active()||!root.isConnected)return;wishDraft.avatar=id;try{localStorage.setItem('chuni-wish-avatar96:'+owner,JSON.stringify(id));}catch{}body.querySelectorAll('.wish-avatar-choice96').forEach(widget=>updateIdentity96(widget,id));};
  root.querySelector('[data-wish-avatar]').onclick=()=>openAvatarLibrary('wish',{selected:root.dataset.avatarId,onChoose:select});
  root.querySelector('[data-wish-random]').onclick=()=>select('');
  if(root.dataset.avatarId&&!AVATARS.some(a=>a.id===root.dataset.avatarId))ensureAvatarCatalogue().then(()=>{if(active()&&root.isConnected)updateIdentity96(root,root.dataset.avatarId);}).catch(()=>{});
 }
 function counts(article,data){article.querySelector('[data-wish-like] span').textContent=data.likes;article.querySelector('[data-wish-comments] span').textContent=data.comments;const like=article.querySelector('[data-wish-like]');like.setAttribute('aria-pressed',String(!!data.liked));like.querySelector('b').textContent=data.liked?'已点赞':'点赞';}
 async function comments(article,page=1){
  const id=article.dataset.wishId,root=article.querySelector('.wish-thread'),ticket=String(Date.now())+Math.random();root.hidden=false;root.dataset.ticket=ticket;article.querySelector('[data-wish-comments]').setAttribute('aria-expanded','true');root.innerHTML='<p role="status" class="note">正在读取评论…</p>';
  try{
   const d=await api(`/api/feedbacks/${id}/comments?page=${page}`);if(!active()||!root.isConnected||root.dataset.ticket!==ticket)return;
   root.innerHTML=`<div class="wish-comment-list">${d.comments.map(c=>`<article class="wish-comment">${wishAvatarMarkup(c)}<div class="wish-text"><header><strong>${esc(c.username)}</strong><time>${esc(safeDate(c.createdAt))}</time></header><p>${esc(c.content)}</p>${c.mine?`<button type="button" class="textbtn" data-delete-comment="${c.id}">删除我的评论</button>`:''}</div></article>`).join('')||'<p class="note">还没有评论，来聊聊吧。</p>'}</div>${d.pages>1?wishPagination(d.page,d.pages,id):''}${d.canInteract?`<form class="wish-comment-form"><label>写评论<textarea maxlength="1000" rows="2" placeholder="说说你的想法（最多 500 字）" required></textarea></label><section class="wish-comment-identity96"><label><input type="checkbox" class="wish-comment-anonymous96" checked> 匿名评论</label>${wishAvatarPicker96(wishDraft.avatar)}</section><div><small class="wish-comment-privacy96">显示虚拟角色；管理员可核查账号。</small><button class="btn gold" type="submit">发表评论</button></div><p class="wish-form-status" role="status"></p></form>`:'<p class="wish-login-hint"><button type="button" class="textbtn" data-wish-login>登录</button>后就能参与讨论。</p>'}`;
   wishImageFallback(root);root.querySelectorAll('[data-wish-page]').forEach(b=>b.onclick=()=>comments(article,Number(b.dataset.wishPage)));root.querySelector('[data-wish-login]')?.addEventListener('click',wishLogin);
   const form=root.querySelector('form');if(form){
    const picker=form.querySelector('.wish-avatar-choice96'),anonymous=form.querySelector('.wish-comment-anonymous96');bindIdentity96(picker);
    anonymous.onchange=()=>{picker.hidden=!anonymous.checked;form.querySelector('.wish-comment-privacy96').textContent=anonymous.checked?'显示虚拟角色；管理员可核查账号。':'以当前账号昵称公开发表。';};
    form.onsubmit=async e=>{
     e.preventDefault();if(!active())return;const input=form.querySelector('textarea'),button=form.querySelector('button[type=submit]'),status=form.querySelector('[role=status]');if(!input.value.trim())return;button.disabled=true;status.textContent='正在发送…';
     try{const result=await api(`/api/feedbacks/${id}/comments${anonymous.checked?'/anonymous':''}`,{method:'POST',body:JSON.stringify({content:input.value,is_anonymous:anonymous.checked,anon_avatar_id:picker.dataset.avatarId||null})});if(!active()||!article.isConnected)return;counts(article,result);await comments(article,Math.max(1,Math.ceil(result.comments/20)));toast('评论已发布');}catch(error){if(form.isConnected){status.textContent=error.message;button.disabled=false;}}
    };
   }
   root.querySelectorAll('[data-delete-comment]').forEach(b=>b.onclick=async()=>{if(!active())return;b.disabled=true;try{const result=await api(`/api/feedbacks/${id}/comments/${b.dataset.deleteComment}`,{method:'DELETE'});if(!active()||!article.isConnected)return;counts(article,result);await comments(article,d.page);toast('评论已删除');}catch(error){toast(error.message);if(b.isConnected)b.disabled=false;}});
  }catch(error){if(active()&&root.isConnected&&root.dataset.ticket===ticket){root.innerHTML=`<p class="note" role="alert">${esc(error.message)}</p><button type="button" class="btn small">重试</button>`;root.querySelector('button').onclick=()=>comments(article,page);}}
 }
 async function render(){
  const ticket=++wishRenderTicket;if(!active())return;body.innerHTML=tabMarkup();bindTabs();
  if(feedbackActiveTab==='submit'){
   body.insertAdjacentHTML('beforeend',`<form class="feedback-form" id="wishForm"><p class="note">想要新功能，或发现了问题？写下来吧。</p><label class="wish-content-label">你的心愿<textarea id="fbContent" maxlength="4000" rows="5" placeholder="想改进的功能、遇到的问题……最多 2000 字" required>${esc(wishDraft.content)}</textarea></label><div class="wish-options"><label><input type="checkbox" id="fbIsPublic" ${wishDraft.public?'checked':''}> 公开，让大家一起讨论</label><label id="fbAnonRow"><input type="checkbox" id="fbIsAnon" ${wishDraft.anonymous?'checked':''}> 匿名发布</label>${wishAvatarPicker96(wishDraft.avatar)}<small id="wishPrivacyHint"></small></div><div class="wish-form-bottom"><span id="fbNotice" role="status"></span><button class="btn gold" id="fbSubmitBtn">送出心愿</button></div></form>`);
   const picker=$('#wishForm .wish-avatar-choice96');bindIdentity96(picker);
   const visibility=()=>{const pub=$('#fbIsPublic').checked,anon=$('#fbIsAnon').checked;$('#fbIsAnon').disabled=!pub;$('#fbAnonRow').hidden=!pub;picker.hidden=!pub||!anon;$('#wishPrivacyHint').textContent=pub?(anon?'公开显示虚拟角色名和头像；管理员可核查提交账号。':'公开显示你的账号昵称。'):'仅管理员可见，其他玩家看不到。';};$('#fbIsPublic').onchange=visibility;$('#fbIsAnon').onchange=visibility;visibility();
   $('#wishForm').onsubmit=async e=>{
    e.preventDefault();if(!active())return;rememberDraft();const button=$('#fbSubmitBtn'),status=$('#fbNotice');button.disabled=true;status.textContent='正在发送…';
    try{const result=await api('/api/feedback',{method:'POST',body:JSON.stringify({content:wishDraft.content,is_public:wishDraft.public,is_anonymous:wishDraft.anonymous,anon_avatar_id:wishDraft.avatar||null})});if(!active()||ticket!==wishRenderTicket)return;const pub=wishDraft.public;wishDraft={content:'',public:false,anonymous:true,avatar:wishAvatarPreference96()};toast(result.message);if(pub){feedbackActiveTab='board';wishBoardPage=1;render();}else{body.querySelector('#fbContent').value='';dialog.close();}}catch(error){if(active()&&ticket===wishRenderTicket){status.textContent=error.message;button.disabled=false;}}
   };return;
  }
  const mine=feedbackActiveTab==='mine';
  if(mine&&!siteUser){body.insertAdjacentHTML('beforeend','<p class="wish-login-hint"><button type="button" class="textbtn" data-wish-login>登录</button>后可查看和删除自己的心愿。</p>');body.querySelector('[data-wish-login]').onclick=wishLogin;return;}
  body.insertAdjacentHTML('beforeend','<p class="note">'+(mine?'公开和仅管理员可见的心愿都在这里，点击删除可移除。':'给喜欢的心愿点个赞，也欢迎留言交流。')+'</p><p id="fbBoardLoading" role="status">正在读取心愿…</p><div id="fbBoardList" class="wish-board"></div>');
  try{
   const result=await api('/api/feedbacks?page='+(mine?wishMinePage96:wishBoardPage)+(mine?'&mine=1':''));if(!active()||ticket!==wishRenderTicket)return;if(mine)wishMinePage96=result.page;else wishBoardPage=result.page;$('#fbBoardLoading').remove();
   $('#fbBoardList').innerHTML=result.feedbacks.map(item=>`<article class="feedback-item" data-wish-id="${item.id}"><div class="wish-author">${wishAvatarMarkup(item)}<div><strong>${esc(item.username)}</strong>${!item.isPublic?'<small>仅管理员可见</small>':item.isAnonymous?'<small>匿名心愿</small>':''}</div><time>${esc(safeDate(item.createdAt))}</time></div><p class="wish-content">${esc(item.content)}</p><div class="wish-actions">${item.isPublic?`<button type="button" class="btn small" data-wish-like aria-pressed="${!!item.liked}"><b>${item.liked?'已点赞':'点赞'}</b> <span>${item.likes}</span></button><button type="button" class="btn small" data-wish-comments aria-expanded="false">评论 <span>${item.comments}</span></button>`:'<span class="wish-private96">其他玩家看不到这条心愿</span>'}${item.mine?'<button type="button" class="btn small wish-delete96" data-delete-wish>删除我的心愿</button>':''}</div>${item.isPublic?'<section class="wish-thread" aria-label="评论" hidden></section>':''}</article>`).join('')||'<p class="empty">'+(mine?'你还没有发布心愿。':'还没有公开心愿，来写下第一条吧。')+'</p>';
   if(result.pages>1)body.insertAdjacentHTML('beforeend',wishPagination(result.page,result.pages,'board'));
   if(!result.canInteract)body.insertAdjacentHTML('beforeend','<p class="wish-login-hint"><button type="button" class="textbtn" data-wish-login>登录</button>后可点赞和评论。</p>');
   body.querySelector('[data-wish-login]')?.addEventListener('click',wishLogin);body.querySelectorAll('[data-scope=board]').forEach(b=>b.onclick=()=>{if(mine)wishMinePage96=Number(b.dataset.wishPage);else wishBoardPage=Number(b.dataset.wishPage);render();});wishImageFallback(body);
   body.querySelectorAll('[data-wish-id]').forEach(article=>{
    const id=article.dataset.wishId,like=article.querySelector('[data-wish-like]'),toggle=article.querySelector('[data-wish-comments]'),root=article.querySelector('.wish-thread'),remove=article.querySelector('[data-delete-wish]');
    if(like)like.onclick=async()=>{if(!result.canInteract){toast('登录后就能点赞啦');return;}if(!active())return;like.disabled=true;try{const data=await api(`/api/feedbacks/${id}/like`,{method:'PUT',body:JSON.stringify({liked:like.getAttribute('aria-pressed')!=='true'})});if(active()&&article.isConnected)counts(article,data);}catch(error){toast(error.message);}finally{if(like.isConnected)like.disabled=false;}};
    if(toggle)toggle.onclick=()=>{if(!root.hidden){root.hidden=true;root.dataset.ticket='closed';toggle.setAttribute('aria-expanded','false');}else comments(article);};
    if(remove)remove.onclick=async()=>{if(!active())return;const ok=typeof DeepSocial100?.confirm==='function'?await DeepSocial100.confirm('删除这条心愿？相关评论和点赞也会一并删除。','确认删除'):true;if(!ok||!active())return;remove.disabled=true;try{await api(`/api/feedbacks/${id}`,{method:'DELETE'});if(active()){toast('心愿已删除');render();}}catch(error){toast(error.message);if(remove.isConnected)remove.disabled=false;}};
   });
  }catch(error){if(active()&&ticket===wishRenderTicket){$('#fbBoardLoading').textContent=error.message;const retry=document.createElement('button');retry.type='button';retry.className='btn';retry.textContent='重新读取';retry.onclick=render;body.append(retry);}}
 }
 feedbackActiveTab='board';render();
}
