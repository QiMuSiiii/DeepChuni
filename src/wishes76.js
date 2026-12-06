let wishBoardPage=1,wishRenderTicket=0;
let wishDraft={content:'',public:false,anonymous:true};
function wishAvatarMarkup(item){return `<img class="wish-avatar" src="${themeURL(item.avatar||'avatar-blue-whale-reference')}" width="42" height="42" alt="" loading="lazy" decoding="async">`;}
function wishPagination(page,pages,scope){return `<div class="wish-pagination"><button type="button" class="btn small" data-wish-page="${page-1}" data-scope="${scope}" ${page<=1?'disabled':''}>上一页</button><span>${page} / ${pages}</span><button type="button" class="btn small" data-wish-page="${page+1}" data-scope="${scope}" ${page>=pages?'disabled':''}>下一页</button></div>`;}
function wishLogin(){const d=$('#feedbackDialog');if(d?.open)d.close();$('#siteAccountBtn').click();}
function wishImageFallback(root){root.querySelectorAll('.wish-avatar').forEach(img=>img.onerror=()=>{img.onerror=null;img.src=themeURL('avatar-blue-whale-reference');});}
async function openFeedbackDialog(){
 const dialog=insightDialog('feedbackDialog','许愿箱'),body=dialog.querySelector('.insight-body');
 const active=()=>dialog.open&&body.isConnected;
 function rememberDraft(){if($('#fbContent'))wishDraft={content:$('#fbContent').value,public:$('#fbIsPublic').checked,anonymous:$('#fbIsAnon').checked};}
 function tabMarkup(){return `<nav class="feedback-tabs" aria-label="许愿箱栏目"><button type="button" class="btn ${feedbackActiveTab==='board'?'gold':''}" id="fbTabBoard">大家的心愿</button><button type="button" class="btn ${feedbackActiveTab==='submit'?'gold':''}" id="fbTabSubmit">写个心愿</button></nav>`;}
 function bindTabs(){
  $('#fbTabSubmit').onclick=()=>{feedbackActiveTab='submit';render();};
  $('#fbTabBoard').onclick=()=>{rememberDraft();feedbackActiveTab='board';render();};
 }
 function counts(article,data){article.querySelector('[data-wish-like] span').textContent=data.likes;article.querySelector('[data-wish-comments] span').textContent=data.comments;const like=article.querySelector('[data-wish-like]');like.setAttribute('aria-pressed',String(!!data.liked));like.querySelector('b').textContent=data.liked?'已点赞':'点赞';}
 async function comments(article,page=1){
  const id=article.dataset.wishId,root=article.querySelector('.wish-thread'),ticket=String(Date.now())+Math.random();root.hidden=false;root.dataset.ticket=ticket;article.querySelector('[data-wish-comments]').setAttribute('aria-expanded','true');root.innerHTML='<p role="status" class="note">正在读取评论…</p>';
  try{
   const d=await api(`/api/feedbacks/${id}/comments?page=${page}`);if(!active()||!root.isConnected||root.dataset.ticket!==ticket)return;
   root.innerHTML=`<div class="wish-comment-list">${d.comments.map(c=>`<article class="wish-comment">${wishAvatarMarkup(c)}<div class="wish-text"><header><strong>${esc(c.username)}</strong><time>${esc(safeDate(c.createdAt))}</time></header><p>${esc(c.content)}</p>${c.mine?`<button type="button" class="textbtn" data-delete-comment="${c.id}">删除我的评论</button>`:''}</div></article>`).join('')||'<p class="note">还没有评论，来聊聊吧。</p>'}</div>${d.pages>1?wishPagination(d.page,d.pages,id):''}${d.canInteract?`<form class="wish-comment-form"><label>写评论<textarea maxlength="1000" rows="2" placeholder="说说你的想法（最多 500 字）" required></textarea></label><div><small>以当前账号昵称公开发表</small><button class="btn gold" type="submit">发表评论</button></div><p class="wish-form-status" role="status"></p></form>`:'<p class="wish-login-hint"><button type="button" class="textbtn" data-wish-login>登录</button>后就能参与讨论。</p>'}`;
   wishImageFallback(root);
   root.querySelectorAll('[data-wish-page]').forEach(b=>b.onclick=()=>comments(article,Number(b.dataset.wishPage)));
   root.querySelector('[data-wish-login]')?.addEventListener('click',wishLogin);
   const form=root.querySelector('form');if(form)form.onsubmit=async e=>{
    e.preventDefault();const input=form.querySelector('textarea'),button=form.querySelector('button'),status=form.querySelector('[role=status]');if(!input.value.trim())return;button.disabled=true;status.textContent='正在发送…';
    try{const result=await api(`/api/feedbacks/${id}/comments`,{method:'POST',body:JSON.stringify({content:input.value})});if(!active()||!article.isConnected)return;counts(article,result);await comments(article,Math.max(1,Math.ceil(result.comments/20)));toast('评论已发布');}catch(error){if(form.isConnected){status.textContent=error.message;button.disabled=false;}}
   };
   root.querySelectorAll('[data-delete-comment]').forEach(b=>b.onclick=async()=>{
    b.disabled=true;try{const result=await api(`/api/feedbacks/${id}/comments/${b.dataset.deleteComment}`,{method:'DELETE'});if(!active()||!article.isConnected)return;counts(article,result);await comments(article,d.page);toast('评论已删除');}catch(error){toast(error.message);if(b.isConnected)b.disabled=false;}
   });
  }catch(error){if(active()&&root.isConnected&&root.dataset.ticket===ticket){root.innerHTML=`<p class="note" role="alert">${esc(error.message)}</p><button type="button" class="btn small">重试</button>`;root.querySelector('button').onclick=()=>comments(article,page);}}
 }
 async function render(){
  const ticket=++wishRenderTicket;body.innerHTML=tabMarkup();bindTabs();
  if(feedbackActiveTab==='submit'){
   body.insertAdjacentHTML('beforeend',`<form class="feedback-form" id="wishForm"><p class="note">想要新功能，或发现了问题？写下来吧。</p><label class="wish-content-label">你的心愿<textarea id="fbContent" maxlength="4000" rows="5" placeholder="想改进的功能、遇到的问题……最多 2000 字" required>${esc(wishDraft.content)}</textarea></label><div class="wish-options"><label><input type="checkbox" id="fbIsPublic" ${wishDraft.public?'checked':''}> 公开，让大家一起讨论</label><label id="fbAnonRow"><input type="checkbox" id="fbIsAnon" ${wishDraft.anonymous?'checked':''}> 匿名发布</label><small id="wishPrivacyHint"></small></div><div class="wish-form-bottom"><span id="fbNotice" role="status"></span><button class="btn gold" id="fbSubmitBtn">送出心愿</button></div></form>`);
   const visibility=()=>{const pub=$('#fbIsPublic').checked;$('#fbIsAnon').disabled=!pub;$('#fbAnonRow').hidden=!pub;$('#wishPrivacyHint').textContent=pub?($('#fbIsAnon').checked?'公开显示随机角色名和头像；管理员可核查提交账号。':'公开显示你的账号昵称。'):'仅管理员可见，其他玩家看不到。';};$('#fbIsPublic').onchange=visibility;$('#fbIsAnon').onchange=visibility;visibility();
   $('#wishForm').onsubmit=async e=>{
    e.preventDefault();rememberDraft();const button=$('#fbSubmitBtn'),status=$('#fbNotice');button.disabled=true;status.textContent='正在发送…';
    try{const result=await api('/api/feedback',{method:'POST',body:JSON.stringify({content:wishDraft.content,is_public:wishDraft.public,is_anonymous:wishDraft.anonymous})});if(!active()||ticket!==wishRenderTicket)return;const pub=wishDraft.public;wishDraft={content:'',public:false,anonymous:true};toast(result.message);if(pub){feedbackActiveTab='board';wishBoardPage=1;render();}else dialog.close();}catch(error){if(active()&&ticket===wishRenderTicket){status.textContent=error.message;button.disabled=false;}}
   };return;
  }
  body.insertAdjacentHTML('beforeend','<p class="note">给喜欢的心愿点个赞，也欢迎留言交流。</p><p id="fbBoardLoading" role="status">正在读取心愿…</p><div id="fbBoardList" class="wish-board"></div>');
  try{
   const result=await api('/api/feedbacks?page='+wishBoardPage);if(!active()||ticket!==wishRenderTicket)return;wishBoardPage=result.page;$('#fbBoardLoading').remove();
   $('#fbBoardList').innerHTML=result.feedbacks.map(item=>`<article class="feedback-item" data-wish-id="${item.id}"><div class="wish-author">${wishAvatarMarkup(item)}<div><strong>${esc(item.username)}</strong>${item.isAnonymous?'<small>匿名心愿</small>':''}</div><time>${esc(safeDate(item.createdAt))}</time></div><p class="wish-content">${esc(item.content)}</p><div class="wish-actions"><button type="button" class="btn small" data-wish-like aria-pressed="${!!item.liked}"><b>${item.liked?'已点赞':'点赞'}</b> <span>${item.likes}</span></button><button type="button" class="btn small" data-wish-comments aria-expanded="false">评论 <span>${item.comments}</span></button></div><section class="wish-thread" aria-label="评论" hidden></section></article>`).join('')||'<p class="empty">还没有公开心愿，来写下第一条吧。</p>';
   if(result.pages>1)body.insertAdjacentHTML('beforeend',wishPagination(result.page,result.pages,'board'));
   if(!result.canInteract)body.insertAdjacentHTML('beforeend','<p class="wish-login-hint"><button type="button" class="textbtn" data-wish-login>登录</button>后可点赞和评论。</p>');
   body.querySelector('[data-wish-login]')?.addEventListener('click',wishLogin);
   body.querySelectorAll('[data-scope=board]').forEach(b=>b.onclick=()=>{wishBoardPage=Number(b.dataset.wishPage);render();});wishImageFallback(body);
   body.querySelectorAll('[data-wish-id]').forEach(article=>{
    const id=article.dataset.wishId,like=article.querySelector('[data-wish-like]'),toggle=article.querySelector('[data-wish-comments]'),root=article.querySelector('.wish-thread');
    like.onclick=async()=>{if(!result.canInteract){toast('登录后就能点赞啦');return;}like.disabled=true;try{const data=await api(`/api/feedbacks/${id}/like`,{method:'PUT',body:JSON.stringify({liked:like.getAttribute('aria-pressed')!=='true'})});if(active()&&article.isConnected)counts(article,data);}catch(error){toast(error.message);}finally{if(like.isConnected)like.disabled=false;}};
    toggle.onclick=()=>{if(!root.hidden){root.hidden=true;root.dataset.ticket='closed';toggle.setAttribute('aria-expanded','false');}else comments(article);};
   });
  }catch(error){if(active()&&ticket===wishRenderTicket){$('#fbBoardLoading').textContent=error.message;const retry=document.createElement('button');retry.type='button';retry.className='btn';retry.textContent='重新读取';retry.onclick=render;body.append(retry);}}
 }
 feedbackActiveTab='board';render();
}
