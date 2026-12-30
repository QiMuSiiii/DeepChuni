// 登录后的账号中心：左边是数据源，右边是资料、偏好和账号安全。登录、注册和重置密码在 features.js。
const acText=(title,note='')=>'<span class="ac-text"><b>'+title+'</b>'+(note?'<small>'+note+'</small>':'')+'</span>';
const acRow=(title,note,control,cls='')=>'<div class="ac-row'+(cls?' '+cls:'')+'">'+acText(title,note)+control+'</div>';
const acNav=(id,title,note='')=>'<button type="button" class="ac-row ac-nav" id="'+id+'">'+acText(title,note)+'</button>';
const acFold=(title,note,body,{id='',cls=''}={})=>'<details class="ac-fold'+(cls?' '+cls:'')+'"'+(id?' id="'+id+'"':'')+' data-esc-peel><summary class="ac-row ac-nav">'+acText(title,note)+'</summary><div class="ac-fold-body">'+body+'</div></details>';
const acGroup=(title,rows)=>'<section class="ac-section"><h3>'+title+'</h3><div class="ac-group">'+rows+'</div></section>';
const acPassword=(label,name,id,complete,placeholder,min='')=>'<label>'+label+'<div class="pwd-input-wrap"><input name="'+name+'" id="'+id+'" type="password" autocomplete="'+complete+'" required'+min+' maxlength="128" placeholder="'+placeholder+'"><button type="button" class="pwd-toggle-btn" data-pwd-toggle="'+id+'" title="显示或隐藏密码">显示</button></div></label>';

// 一个来源一行：常用的「同步」放在外面，其余收进「更多」。
function acSource(source,server){
 const s=source,id=esc(s.id),choice=personalChoice(),shown=choice.view==='all'||server===choice.view;
 const counted=shown&&(choice.sourceIds.length?choice.sourceIds.includes(s.id):choice.sourceId===s.id),out=!counted&&(shown?choice:personalChoice(server)).plan.enabled.includes(s.id)===false;
 const file=isFileSource(s),status=s.health?.status||'ready',time=source79ShortTime(s.health?.lastSuccess||s.syncedAt);
 const title=file?'导入文件':['rinnet','shironet','munet'].includes(s.provider)?'卡号':source79Label(s),name=s.player?.name||s.displayName||s.label||s.friend_code||'';
 const tag=(text,cls='')=>'<i class="ac-tag'+(cls?' '+cls:'')+'">'+text+'</i>';
 const tags=(s.quickSyncPriority?tag('优先同步'):'')+(out?tag('没有计入'):'')+(status==='busy'?tag('同步中'):status==='reauthorize'?tag('需重新授权','is-warn'):status==='error'?tag('同步异常','is-warn'):'');
 const note=[esc(name),!s.syncedAt&&!s.health?.lastSuccess?'尚未同步':file?time+' 导入':time+' 同步',!file&&s.partial?'部分成绩':''].filter(Boolean).join(' · ');
 const sync=s.provider==='direct'?'<button type="button" class="btn small" data-direct-rebind226="'+id+'">同步</button>':file?'':'<button type="button" class="btn small" data-cloud-sync="'+id+'">同步</button>';
 const reauth=status==='reauthorize',oauth=s.provider==='lxns'&&oauthReady||s.provider==='fish'&&fishReady;
 const option=(attr,text,cls='')=>'<button type="button" class="source-export-opt'+(cls?' '+cls:'')+'" '+attr+'="'+id+'">'+text+'</button>';
 const more='<details class="source-export-menu ac-more" data-esc-peel><summary class="source-export-toggle" aria-label="更多操作" title="更多操作"></summary><div class="source-export-popover">'
  +option('data-growth79','成长记录')+['json','csv'].map(f=>option('data-export-format="'+f+'" data-source-export','导出 '+f.toUpperCase())).join('')
  +(file&&s.server?option('data-assign-server','改归属'):'')+(oauth&&!reauth?oauth79Form(s.provider,{label:'重新授权',cls:'source-export-opt'}):'')+option('data-source-delete','解绑','is-danger')+'</div></details>';
 return '<article class="ac-row ac-source" data-source-id="'+id+'"'+(counted?' data-counted':'')+'>'+acText(esc(title)+tags,note+(s.health?.error?'<em>'+esc(s.health.error)+'</em>':''))
  +'<div class="ac-acts">'+(file&&!s.server?'<button type="button" class="btn small" data-assign-server="'+id+'">归到服务器</button>':'')+(oauth&&reauth?oauth79Form(s.provider,{label:'重新授权',cls:'btn small'}):sync)+more+'</div></article>';
}
function acServer(server,ids=[]){
 const settable=settableViews().includes(server),filled=session79?.fileTimes?.[server];
 const note=[server.startsWith('source:')?'还没有归到服务器':settable?planSummary(server):'',filled?source79ShortTime(filled)+' 导入文件':''].filter(Boolean).join(' · ');
 return '<section class="ac-group ac-server"'+(server==='all'?' id="serverHeadAll"':'')+'><header class="ac-row">'+acText(serverDot(server)+esc(serverViewName(server)),esc(note))
  +'<div class="ac-acts">'+(settable?'<button type="button" class="textbtn" data-server-plan="'+esc(server)+'">合并设置</button>':'')+(personalChoice().view===server?'<span class="ac-current">正在查看</span>':'<button type="button" class="textbtn" data-server-view="'+esc(server)+'">查看</button>')+'</div></header>'
  +ids.map(id=>acSource(cloudSources.find(s=>s.id===id),server)).join('')+'</section>';
}
function acSources(){
 const tabs=personalChoice().tabs,oauth=(oauthReady?oauth79Form('lxns',{id:'accountLXNSOAuth79',label:'一键绑定落雪',cls:'btn'}):'')+(fishReady?oauth79Form('fish',{id:'accountFishOAuth',label:'一键绑定水鱼',cls:'btn'}):'');
 const list=cloudSources.length?Object.entries(serverGroups(cloudSources)).sort((a,b)=>tabs.indexOf(a[0])-tabs.indexOf(b[0])).map(([server,ids])=>acServer(server,ids)).join('')+(tabs.includes('all')?acServer('all'):'')
  :'<div class="ac-group ac-empty"><p>还没有成绩。可以授权落雪、水鱼，也可以直连或导入文件。</p>'+(oauth?'<div>'+oauth+'</div>':'')+'</div>';
 const syncable=cloudSources.filter(isSyncableSource),option=s=>'<option value="'+esc(s.id)+'"'+(quickSyncSourceId===s.id?' selected':'')+'>'+esc(sourceProviderLabel(s)+' · '+(s.displayName||s.player?.name||s.friend_code||'未命名玩家'))+'</option>';
 const data=(syncable.length?'<label class="ac-row" for="accountQuickSync95">'+acText('「同步成绩」更新','<span id="accountQuickSyncStatus95" role="status"></span>')+'<select id="accountQuickSync95"><option value="">当前服务器的全部数据源</option>'+syncable.map(option).join('')+'</select></label>':'')
  +(manualScores.length?acNav('manualScores79','手动成绩',manualScores.length.toLocaleString()+' 条'):'')
  +acNav('playImports79','游玩历史','导入的和解绑后保留的')
  +(cloudSources.length>=2?acRow('总体成绩','每张谱面取最高',sourceExportMenuMarkup('data-merged-export','best','导出 ▾','合并最优 JSON','合并最优 CSV','source-merged-export-menu'),'source-merged-export-bar'):'');
 return '<section class="ac-section" id="sourceHub79"><h3>数据源<button type="button" class="btn gold" id="accountBind">绑定 / 导入</button></h3>'+list+'</section>'+acGroup('成绩管理',data);
}
function acProfile(){
 const bot=siteUser.qq_bot,qq=(bot?.qqs||[]).join('、')||(bot?.linked?'已绑定':'未绑定');
 const qqAction=qqReady?siteUser.qq_verified?'<button type="button" class="textbtn" id="unlinkQQ">解除关联</button>':'<a class="textbtn" href="/api/oauth/qq/start" target="_top">授权绑定</a>':'<a class="textbtn" href="/qq-bot" target="_blank" rel="noopener">'+(bot?.linked?'管理':'去绑定')+'</a>';
 return acGroup('资料','<form class="ac-row" id="accountSettings"><label for="accountDisplay">显示名</label><input id="accountDisplay" value="'+esc(siteUser.display_name)+'" maxlength="32" required><button class="btn small" type="submit">保存</button><span id="settingsStatus" role="status"></span></form>'
  +acRow('QQ 机器人','<span id="accountQQ">'+esc(qq)+'</span>',qqAction));
}
function acPreferences(){
 const deleted=siteUser.preferences?.defaultIncludeDeleted===true||window.readDefaultIncludeDeleted313?.();
 return acGroup('偏好',acNav('accountAppearanceBtn106','外观设置')+acNav('accountPrivacyBtn','隐私设置')+acNav('accountAvatarLibraryBtn106','角色收藏')
  +'<label class="ac-row">'+acText('默认包含删除曲','网页和 QQ 机器人都生效')+'<input type="checkbox" id="accountDefaultIncludeDeleted313"'+(deleted?' checked':'')+'></label>');
}
function acSecurity(){
 const linked=session79?.lxnsLinked,noPassword=session79?.passwordLoginEnabled===false;
 const lxns=acRow('落雪登录',linked?'已关联，可以用落雪账号登录':'未关联',linked?'<button type="button" class="textbtn" id="unlinkLXNS79">解除关联</button>':oauthReady?oauth79Form('lxns',{label:'关联',cls:'textbtn'}):'','ac-lxns');
 const password=noPassword
  ?acFold('设置本站密码','用户名 '+esc(siteUser.username),'<form id="setPassword79">'+acPassword('密码','password','setPasswordValue79','new-password','至少10位',' minlength="10"')+acPassword('确认密码','confirmPassword','setPasswordConfirm79','new-password','再次输入密码',' minlength="10"')+'<p id="setPasswordError79" class="err" role="alert"></p><button class="btn">保存密码</button></form>')
  :acFold('修改密码','','<form id="passwordForm">'+acPassword('原密码','oldPassword','oldPasswordInput','current-password','当前密码')+acPassword('新密码','password','newPasswordInput','new-password','至少10位',' minlength="10"')+acPassword('确认新密码','confirmPassword','confirmPasswordInput','new-password','再次输入新密码',' minlength="10"')+'<p class="err" id="passwordResetError" role="alert"></p><button class="btn" id="passwordSubmitBtn">修改密码</button><small>修改后，其他设备会退出登录。</small></form>');
 const api='<p id="openApiStatus228">正在读取…</p><div class="openapi-secret-row228" id="openApiSecretRow228" hidden><input type="text" id="openApiSecretInput228" readonly aria-label="新生成的个人 API Key"><button type="button" class="btn small gold" id="openApiCopyBtn228">复制密钥</button></div><label class="openapi-scope-chk228"><input type="checkbox" id="openApiAllowTodoWrite228"><span>允许增删待打清单（<code>todos:write</code>）</span></label><div class="openapi-actions228"><button type="button" class="btn small" id="openApiIssueBtn228">生成个人密钥</button><button type="button" class="btn small" id="openApiRevokeBtn228" hidden>撤销密钥</button><a class="openapi-doc-link228" href="/api-docs" target="_blank" rel="noopener">API 文档</a></div>';
 const remove='<p>永久删除账号、数据源凭据、成绩、排行榜记录和上传的图片，不可恢复。</p><form id="deleteAccountForm127"><label>输入用户名 '+esc(siteUser.username)+' 确认<input id="deleteAccountUser127" required autocomplete="off" placeholder="'+esc(siteUser.username)+'"></label>'+(noPassword?'':'<label>当前密码<input id="deleteAccountPwd127" type="password" required autocomplete="current-password" maxlength="128"></label>')+'<p class="err" id="deleteAccountErr127" role="alert"></p><button class="btn danger" id="deleteAccountBtn127" type="submit">永久注销账号</button></form>';
 return acGroup('登录与安全',lxns+password+acFold('开放 API 密钥','给自己写的程序用',api,{id:'openApiCard228'})+acFold('注销账号','',remove,{cls:'is-danger'}));
}
function renderAccountMember(root){
 const admin=siteUser.admin_access?'<nav class="ac-admin" aria-label="管理员快捷入口"><b>站点管理员</b><a href="/admin">管理后台</a><a href="/admin#users">用户</a><a href="/admin#announcements">公告</a><a href="/admin#qqbot">QQ 机器人</a><a href="/admin#aliases">别名</a></nav>':'';
 const handoff=session79?.devHandoffRefresh?'<div class="dev-handoff-card dev-handoff-compact"><form action="/api/dev-handoff/start" method="post"><button type="submit" class="btn small gold" id="devHandoffRefreshBtn">从正式站刷新成绩快照 ↗</button></form><small class="note">测试站写入完全独立，不影响正式站与上游查分器。</small></div>':'';
 root.innerHTML='<div class="ac-head">'+accountBrand93(esc(siteUser.display_name),'@'+esc(siteUser.username))+'<button type="button" class="textbtn" id="logoutAccount">退出登录</button></div>'+admin+handoff
  +'<div class="ac-cols"><div class="ac-col">'+acSources()+'</div><div class="ac-col">'+acProfile()+acPreferences()+acSecurity()+'</div></div>';
 wireAccountMember(root);wireCloudButtons();wireOpenApiKeyCard228();
}
function wireAccountMember(root){
 const click=(selector,fn)=>root.querySelectorAll(selector).forEach(b=>{b.onclick=()=>fn(b);});
 const attempt=async(run,done)=>{try{await run();await refreshSession();renderAccountCenter();if(done)toast(done);}catch(error){toast(error.message);}};
 click('#accountBind',()=>show('bindDialog'));
 click('[data-server-plan]',b=>openSourcePlan(b.dataset.serverPlan));
 click('[data-assign-server]',b=>openServerAssign(b.dataset.assignServer));
 click('[data-direct-rebind226]',()=>openDirectSyncGuide237());
 click('[data-growth79]',b=>openGrowth79(b.dataset.growth79));
 click('#playImports79',()=>openPlayImports());
 click('#manualScores79',()=>openManualScores());
 click('#accountAppearanceBtn106',()=>$('#appearanceBtn')?.click());
 click('#accountPrivacyBtn',()=>window.openPrivacySettings());
 click('#accountAvatarLibraryBtn106',()=>openAvatarLibrary());
 click('#unlinkQQ',()=>attempt(()=>api('/api/account/qq',{method:'DELETE'})));
 click('#unlinkLXNS79',()=>attempt(()=>api('/api/account/lxns',{method:'DELETE'}),'已解除落雪登录关联，成绩仍保留'));
 click('[data-pwd-toggle]',b=>{const input=$('#'+b.dataset.pwdToggle),hidden=input.type==='password';input.type=hidden?'text':'password';b.textContent=hidden?'隐藏':'显示';});
 // 选过一项就收起菜单。表单自己会离开页面，不用收。
 root.querySelectorAll('.ac-more').forEach(menu=>menu.addEventListener('click',e=>{if(e.target.closest('button[type=button]'))menu.open=false;}));
 click('#logoutAccount',async()=>{await api('/api/auth/logout',{method:'POST',body:'{}'});handleSignedOut();await refreshSession();renderAccountCenter();toast('已退出登录，当前仅展示演示档案');});
 $('#accountDefaultIncludeDeleted313').onchange=e=>window.setDefaultIncludeDeleted313?.(e.target.checked,{notify:true,syncCloud:true});
 $('#accountSettings').onsubmit=async e=>{e.preventDefault();try{const data=await api('/api/account',{method:'PATCH',body:JSON.stringify({displayName:$('#accountDisplay').value})});siteUser=data.user;$('#settingsStatus').textContent='已保存';root.querySelector('.account-brand93 h3').textContent=siteUser.display_name;setAccountBtnLabel(siteUser.display_name);}catch(err){$('#settingsStatus').textContent=err.message;}};
 // 只改这一项，不重画，免得丢掉还没保存的显示名。
 const select=$('#accountQuickSync95'),status=$('#accountQuickSyncStatus95'),owner=siteUser.id;
 if(select)select.onchange=async()=>{
  const here=()=>siteUser?.id===owner&&select.isConnected;select.disabled=true;status.textContent='正在保存…';
  try{
   await setQuickSyncSource(select.value||null);if(!here())return;
   select.value=quickSyncSourceId||'';status.textContent='已保存';
   root.querySelectorAll('.ac-source').forEach(row=>{row.querySelector('.is-priority')?.remove();if(row.dataset.sourceId===quickSyncSourceId)row.querySelector('b').insertAdjacentHTML('beforeend','<i class="ac-tag is-priority">优先同步</i>');});
   render();
  }catch(error){if(here()){select.value=quickSyncSourceId||'';status.textContent=error.message;}}
  finally{if(select.isConnected)select.disabled=false;}
 };
 const form=(id,errorId,run)=>{const f=root.querySelector(id);if(f)f.onsubmit=async e=>{e.preventDefault();const error=$(errorId),button=f.querySelector('.btn'),data=Object.fromEntries(new FormData(f));error.textContent='';button.disabled=true;try{await run(data,f);}catch(err){error.textContent=err.message;}finally{button.disabled=false;}};};
 const same=data=>{if(data.password!==data.confirmPassword)throw Error('两次输入的新密码不一致');};
 form('#passwordForm','#passwordResetError',async(data,f)=>{same(data);const res=await api('/api/account/password',{method:'POST',body:JSON.stringify(data)});f.reset();toast(res.message||'密码已成功修改，其他设备已退出');});
 form('#setPassword79','#setPasswordError79',async data=>{same(data);await api('/api/account/password/set',{method:'POST',body:JSON.stringify(data)});await refreshSession();renderAccountCenter();toast('本站密码已设置');});
 form('#deleteAccountForm127','#deleteAccountErr127',async()=>{const res=await api('/api/account',{method:'DELETE',body:JSON.stringify({confirmUsername:$('#deleteAccountUser127').value.trim(),password:$('#deleteAccountPwd127')?.value||''})});handleSignedOut();await refreshSession();renderAccountCenter();$('#siteAccountDialog')?.close();toast(res.message||'账号及云端数据已永久注销');});
}
