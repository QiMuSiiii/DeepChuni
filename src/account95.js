// Account-level priority uses the same persisted setting as the profile editor.
const renderAccountBefore95=renderAccountCenter;
renderAccountCenter=function(){
 renderAccountBefore95();const root=$('#siteAccountBody'),hub=root?.querySelector('#sourceHub79');if(!siteUser||!hub)return;
 const sources=cloudSources.filter(isSyncableSource),owner=siteUser.id;
 hub.querySelector('.source79-identity').insertAdjacentHTML('beforebegin','<section class="account-quick-sync95"><label for="accountQuickSync95">「同步成绩」更新哪个</label>'+(sources.length?'<select id="accountQuickSync95"><option value="">正在使用的</option>'+sources.map(s=>'<option value="'+esc(s.id)+'"'+(quickSyncSourceId===s.id?' selected':'')+'>'+esc(sourceProviderLabel(s)+' · '+(s.displayName||s.player?.name||s.friend_code||'未命名玩家'))+'</option>').join('')+'</select><p id="accountQuickSyncStatus95" role="status"></p>':'<small>绑定落雪或水鱼后，可以在这里指定。</small>')+'</section>');
 const select=root.querySelector('#accountQuickSync95'),status=root.querySelector('#accountQuickSyncStatus95');if(!select)return;
 select.onchange=async()=>{
  const id=select.value;select.disabled=true;status.textContent='正在保存…';
  try{
   await setQuickSyncSource(id||null);if(siteUser?.id!==owner||!select.isConnected)return;
   select.value=quickSyncSourceId||'';status.textContent='已保存';
   root.querySelectorAll('.source79-card').forEach(card=>{card.querySelector('.bound-tag.is-priority')?.remove();if(card.querySelector('[data-cloud-view]')?.dataset.cloudView===quickSyncSourceId)card.firstElementChild.insertAdjacentHTML('beforeend','<span class="bound-tag is-priority">优先同步</span>');});
   render();
  }catch(error){if(siteUser?.id===owner&&select.isConnected){select.value=quickSyncSourceId||'';status.textContent=error.message;}}
  finally{if(select.isConnected)select.disabled=false;}
 };
};
