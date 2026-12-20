// Account presentation shares the same pearl panels as the rest of the console.
function accountBrand93(title,subtitle='DeepChuni | 深度查分'){return '<div class="account-brand93"><img class="account-mark93" src="'+themeURL('avatar-blue-whale-reference')+'" alt="大肥鹅" width="47" height="47" decoding="async"><div class="account-brand-text93"><small>'+subtitle+'</small><h3>'+title+'</h3></div></div>';}
const renderAccountBefore93=renderAccountCenter;
renderAccountCenter=function(){
 renderAccountBefore93();const root=$('#siteAccountBody'),dialog=$('#siteAccountDialog');if(!root||!dialog)return;
 dialog.dataset.accountState=siteUser?'member':authMode;
 const title=siteUser?esc(siteUser.display_name):authMode==='register'?'创建账号':authMode==='reset'?'重置密码':'欢迎回来';
 root.insertAdjacentHTML('afterbegin',siteUser?accountBrand93(title,'@'+esc(siteUser.username)):accountBrand93(title));
 if(siteUser){const brand=root.querySelector('.account-brand93'),actions=document.createElement('div'),logout=root.querySelector('#logoutAccount');actions.className='account-head-actions93';if(logout)actions.append(logout);brand.append(actions);}
 if(!siteUser){
  const copy=root.querySelector(':scope>p');if(copy&&authMode!=='reset')copy.remove();
  const oauth=root.querySelector('.source79-auth');if(oauth){oauth.classList.add('account-oauth93');oauth.insertAdjacentHTML('afterend','<div class="account-divider93">或使用本站账号</div>');}
 }
};

// Same-origin JSON startup keeps failures inside the card and prevents duplicate clicks.
document.addEventListener('submit',async event=>{
 const form=event.target;if(!(form instanceof HTMLFormElement)||!form.classList.contains('source79-auth')||new URL(form.action).pathname!=='/api/oauth/lxns/start')return;
 event.preventDefault();if(form.dataset.busy93==='1')return;
 const button=form.querySelector('button'),label=button.textContent;form.dataset.busy93='1';button.disabled=true;button.setAttribute('aria-busy','true');button.textContent='正在连接落雪…';
 let status=form.querySelector('.oauth-status93');if(!status){status=document.createElement('p');status.className='oauth-status93';status.setAttribute('role','status');form.append(status);}status.textContent='';
 try{
  const intent=form.querySelector('[name=intent]')?.value==='login'?'login':'link';
  const result=await api('/api/oauth/lxns/start',{method:'POST',headers:{Accept:'application/json'},body:JSON.stringify({intent}),signal:AbortSignal.timeout(10000)});
  const target=new URL(result.authorizationUrl);if(target.origin!=='https://maimai.lxns.net'||target.pathname!=='/oauth/authorize'||target.username||target.password)throw Error('授权地址暂不可用，请重试');
  location.assign(target.href);
 }catch(error){
  status.textContent=error?.name==='TimeoutError'||error?.name==='AbortError'?'连接超时，请点一次按钮重试。':error instanceof TypeError?'连接暂不稳定，请重试。':error.message;
  button.disabled=false;button.removeAttribute('aria-busy');button.textContent=label;delete form.dataset.busy93;
 }
});

function resumeLXNSLogin93(url){
 if(url.searchParams.get('signedIn')!=='lxns')return false;
 const sourceId=url.searchParams.get('source'),owner=siteUser?.id,baseline=cloudSources.find(s=>s.id===sourceId)?.syncedAt||0;
 const syncing=url.searchParams.get('syncing')==='1';toast(syncing?'落雪一键登录成功，正在后台更新成绩':'落雪一键登录成功');
 if(!syncing||!sourceId||!owner)return true;
 let attempts=0;
 const check=async()=>{
  if(siteUser?.id!==owner||++attempts>8)return;
  try{
   const status=await api('/api/sources/'+encodeURIComponent(sourceId)+'/sync-status');
   if(siteUser?.id!==owner)return;
   if(status.syncedAt>baseline){
    const stillCurrent=current?.sourceId===sourceId;await refreshSession();
    if(stillCurrent&&siteUser?.id===owner&&current?.sourceId===sourceId){await loadCloud(sourceId);toast('成绩已更新');}
    return;
   }
   if(['error','reauthorize'].includes(status.status)){toast('已登录，成绩暂未更新，可稍后同步');return;}
  }catch{return;}
  setTimeout(check,2500);
 };
 setTimeout(check,1800);return true;
}
