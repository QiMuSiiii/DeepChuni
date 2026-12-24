// 排行榜「上榜设置」弹窗：只在排行榜页点按钮时由 ensureChunk198('lb-settings') 按需加载（不占首屏 /app.js）。
// 保存走 features107 导出的 DeepChuni107.saveLeaderboardSettings；规则见 docs/GAME_RULES.md「排行榜」。
function openLeaderboardSettings(){
 if(!siteUser)return;
 let dialog=$('#leaderboardSettings');
 if(!dialog){
  dialog=document.createElement('dialog');
  dialog.id='leaderboardSettings';
  dialog.setAttribute('aria-labelledby','leaderboardSettingsTitle');
  document.body.append(dialog);
 }
 const draft=leaderboardPreferences(siteUser.preferences);
 draft.boards={...draft.boards};
 const choices=[['public','公开上榜'],['anonymous','匿名上榜'],['off','不参与排名']];
 const modeShort={public:'公开',anonymous:'匿名',off:'不上榜'};
 const boardLabels=[['op','OP 榜'],['rating','Rating 榜'],['song','单曲榜'],['character','角色榜'],['challenge','当期课题']];
 const fieldLabels=[['hideName','名字'],['hideAvatar','头像'],['hideTrophy','称号'],['hideLevel','等级'],['hideBoard','底板']];
 dialog.innerHTML=`<form method="dialog" class="dialoghead"><h2 id="leaderboardSettingsTitle">上榜设置</h2><button class="textbtn leaderboard-settings-close">关闭</button></form>
 <form class="leaderboard-settings-form">
  <fieldset class="leaderboard-mode-options" aria-label="默认上榜方式">
  ${choices.map(([mode,label])=>`<label><input type="radio" name="mode" value="${mode}" ${draft.mode===mode?'checked':''}><span>${label}</span></label>`).join('')}
  </fieldset>
  <fieldset class="lb-board-modes" aria-label="各榜单上榜方式">
   <legend>各榜单单独设置</legend>
  ${boardLabels.map(([type,label])=>`<label><span>${label}</span><select name="board-${type}" aria-label="${label}上榜方式"><option value="">默认</option>${choices.map(([mode])=>`<option value="${mode}" ${draft.boards[type]===mode?'selected':''}>${modeShort[mode]}</option>`).join('')}</select></label>`).join('')}
  </fieldset>
  <fieldset class="lb-show-fields" aria-label="公开上榜时展示的信息">
   <legend>公开展示</legend>
   ${fieldLabels.map(([field,label])=>`<label><input type="checkbox" name="${field}" ${draft[field]?'':'checked'}><span>${label}</span></label>`).join('')}
  </fieldset>
  <label class="lb-best-source"><input type="checkbox" name="bestAcrossSources" ${draft.bestAcrossSources?'checked':''}><span>多源取最高分</span><small>各榜取可用同步源最高值</small></label>
  <div class="leaderboard-anon-settings" hidden>
   <div class="leaderboard-anon-preview"><span class="avatar-clip138 leaderboard-anon-clip138"><img class="avatar-head138" width="40" height="40" alt=""></span><strong></strong></div>
   <div class="leaderboard-anon-actions"><button type="button" data-pick-rank-avatar>选角色</button><button type="button" data-random-rank-avatar>随机</button></div>
  </div>
  <p class="err" role="alert" hidden></p><button type="submit" class="lb-save">保存设置</button>
 </form>`;
 const form=dialog.querySelector('.leaderboard-settings-form'),preview=form.querySelector('.leaderboard-anon-preview'),anon=form.querySelector('.leaderboard-anon-settings'),errorBox=form.querySelector('[role=alert]');
 const showFields=form.querySelector('.lb-show-fields');
 function paint(){
  const effective=boardLabels.map(([type])=>draft.boards[type]||draft.mode);
  // 匿名身份（代号与头像）在任一榜单匿名、或公开时隐藏了名字/头像时用到。
  anon.hidden=!(effective.includes('anonymous')||(effective.includes('public')&&(draft.hideName||draft.hideAvatar)));
  // 展示开关只作用于公开上榜的榜单。
  showFields.disabled=!effective.includes('public');
  const prevImg=preview.querySelector('img');
  prevImg.src=typeof themeHeadURL==='function'?themeHeadURL(draft.avatarId):themeURL(draft.avatarId);
  if(typeof frameAvatarHead138==='function')frameAvatarHead138(prevImg);
  preview.querySelector('strong').textContent=avatarLibraryName(draft.avatarId)+'【匿名】';
 }
 form.onchange=()=>{
  draft.mode=form.elements.mode.value;
  draft.bestAcrossSources=form.elements.bestAcrossSources.checked;
  for(const [type] of boardLabels){const v=form.elements['board-'+type].value;if(v)draft.boards[type]=v;else delete draft.boards[type];}
  for(const [field] of fieldLabels)draft[field]=!form.elements[field].checked;
  paint();
 };
 function setAvatar(id){draft.avatarId=id;paint();}
 function showError(error){errorBox.hidden=false;errorBox.textContent=error.message;}
 form.querySelector('[data-pick-rank-avatar]').onclick=()=>openAvatarLibrary('leaderboard',{selected:draft.avatarId,onChoose:setAvatar});
 const random=form.querySelector('[data-random-rank-avatar]');
 random.onclick=async()=>{
  random.disabled=true;
  try{
   const catalogue=await ensureAvatarCatalogue();
   const choices=catalogue.avatars.filter(avatar=>avatar.id!==draft.avatarId);
   if(dialog.open&&choices.length)setAvatar(choices[Math.floor(Math.random()*choices.length)].id);
  }catch(error){showError(error);}
  finally{random.disabled=false;}
 };
 form.onsubmit=async event=>{
  event.preventDefault();
  const save=form.querySelector('[type=submit]');
  save.disabled=true;errorBox.hidden=true;
  try{
   const boards={};
   for(const [type] of boardLabels)boards[type]=draft.boards[type]||null;
   const fields={};
   for(const [field] of fieldLabels)fields[field]=draft[field];
   await window.DeepChuni107.saveLeaderboardSettings({mode:draft.mode,avatarId:draft.avatarId,bestAcrossSources:draft.bestAcrossSources,boards,...fields});
   dialog.close();
   toast('上榜设置已保存');
  }catch(error){showError(error);}
  finally{save.disabled=false;}
 };
 paint();
 if(typeof DialogStack!=='undefined')DialogStack.open(dialog);else if(!dialog.open)dialog.showModal();
 if(!AVATARS.some(avatar=>avatar.id===draft.avatarId))ensureAvatarCatalogue().then(()=>{if(dialog.open)paint();}).catch(showError);
}
window.openLeaderboardSettings=openLeaderboardSettings;
