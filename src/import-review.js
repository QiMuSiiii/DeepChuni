// Shared production import review. The raw 50 MB export stays on this device.
let lastFileImport=null;
function isFileSource(value){return !!value&&(value.meta?.fileImport===true||['CSV 导入','JSON 导入'].includes(value.meta?.provider)||['csv','json'].includes(value.provider));}
function compactFileImportPlayer(player={}){
 const value={};
 for(const k of ['name','rating','level','reborn_count','friend_code','class_emblem','over_power','over_power_progress','total_play_count','last_play_date','trophy_id','trophy_sub1_id','trophy_sub2_id','trophy','trophySub1','trophySub2']){
  if(player[k]!=null)value[k]=player[k];
 }
 if(player.character&&typeof player.character==='object')value.character=player.character;
 return value;
}
function compactFileImportCharacters137(list){if(!Array.isArray(list)||!list.length)return undefined;return list.slice(0,4000).map(c=>({id:c.id,level:c.level,...(c.name?{name:c.name}:{}),...(c.fav?{fav:1}:{})}));}
function compactFileImportRecents305(list){
 if(!Array.isArray(list)||!list.length)return undefined;
 const fields=['id','level_index','score','full_combo','full_chain','clear','song_name','user_play_date','play_time','is_new_record','track'];
 return list.slice(0,5000).map(r=>Object.fromEntries(fields.filter(k=>Object.hasOwn(r,k)&&r[k]!=null).map(k=>[k,r[k]])));
}
// `entered` keeps scores typed in by hand off every leaderboard, also after they went through a file.
function compactFileImportScores(scores){const fields=['id','level_index','score','full_combo','full_chain','song_name','level','kanji','star','is_locked','unlocked','isLock','native_full_chain'];return scores.map(r=>Object.fromEntries(fields.filter(k=>Object.hasOwn(r,k)).map(k=>[k,r[k]]).concat(r.manual||r.entered?[['entered',true]]:[])));}
// Above the page content. The clean themes keep the tabs in a side bar, so it cannot simply follow them.
function importReceipt(){
 let root=$('#fileImportReceipt');
 if(!root){
  const shell=$('.tabs-shell'),main=$('.layout > section');
  root=document.createElement('div');root.id='fileImportReceipt';root.className='file-import-receipt';
  shell.parentElement===main?shell.after(root):main.prepend(root);
 }
 return root;
}
function fileImportPayload(prepared,name){
 const characters=compactFileImportCharacters137(prepared.characters),recents=prepared.history?null:compactFileImportRecents305(prepared.recents);
 const trophyIds=(prepared.trophyIds||[]).slice(0,12000).filter(x=>Number.isInteger(x)&&x>0),outfit=prepared.penguinOutfit;
 return {format:prepared.format,name,region:prepared.region,scores:compactFileImportScores(prepared.scores),player:compactFileImportPlayer(prepared.player),
  ...(characters?{characters}:{}),...(recents?{recents}:{}),...(trophyIds.length?{trophyIds}:{}),...(outfit&&Object.keys(outfit).length?{penguinOutfit:outfit}:{})};
}
async function reviewFileImport(prepared){
 if(!siteUser)throw Error('请先登录账号');
 if(prepared.history?.stats.plays||prepared.history?.stats.marks)return reviewPlayImport(prepared);
 const owner=siteUser.id;
 let dialog=$('#importReviewDialog');if(!dialog){dialog=document.createElement('dialog');dialog.id='importReviewDialog';dialog.className='import-review-dialog';document.body.append(dialog);}
 if(dialog.open)throw Error('请先完成或关闭当前导入预览');
 const sources=(cloudSources||[]).filter(isFileSource),existing=isFileSource(current)?current.sourceId:null;
 const jpVer=typeof defaultConstantVersion==='function'?defaultConstantVersion('jp'):25500;
 const jpVerLabel=(typeof CONSTANT_VERSIONS!=='undefined'&&CONSTANT_VERSIONS.find(v=>v.version===jpVer)?.label)||'MATE PLUS';
 const targetCat=(queryCatalog?.meta?.libraryRegion===prepared.region?queryCatalog:null)
  ||(typeof queryCatalogCache!=='undefined'?(queryCatalogCache.get(prepared.region+':'+(String(prepared.region||'').startsWith('jp')?jpVer:24500))||queryCatalogCache.get('jp:'+jpVer)):null)
  ||baseCatalog||catalog;
 const keySet=new Set((typeof chartsForCatalog==='function'?chartsForCatalog(targetCat):charts).map(key));
 const archived=prepared.scores.filter(r=>r.level_index>=5||!keySet.has(key(r))).length;
 const unmatched=prepared.unmatched?.length||0;
 const delScoreCount=prepared.deletedCount??prepared.scores.filter(r=>new Set((targetCat?.deletedSongs||queryCatalog?.deletedSongs||[]).map(s=>Number(s.id))).has(Number(r.id))).length;
 const formatLabel=prepared.format==='chunilib-csv'?'CHUNILIB (chuni-tools) CSV':prepared.format==='chunilib-json'?'CHUNILIB JSON':prepared.format==='json'?'JSON':prepared.format==='fish-csv'?'水鱼 CSV':'CSV';
 const isJsonFmt=prepared.format==='json'||prepared.format==='chunilib-json';
 const regionScopeLabel=prepared.region==='jp_all'?('日服+删除曲 · '+jpVerLabel):prepared.region==='jp'?('日服曲库 · '+jpVerLabel):'国服曲库 · X-VERSE-X';
 dialog.innerHTML=`<form method="dialog" class="dialoghead"><h2>确认导入成绩</h2><button class="textbtn">关闭</button></form><p class="import-file-name">${esc(prepared.fileName||prepared.name)}</p><div class="import-preview-counts"><span><b>${prepared.scores.length.toLocaleString()}</b>保存谱面</span><span><b>${prepared.merged||0}</b>合并重复</span><span><b>${(prepared.skipped||0)+unmatched}</b>跳过记录</span></div><p>${formatLabel} · ${regionScopeLabel}${delScoreCount?' · 含 '+delScoreCount+' 张删除曲成绩':''}${archived&&!isJsonFmt?' · '+archived+' 张暂不计入当前统计':''}</p><label for="importDisplayName">玩家名称</label><input id="importDisplayName" maxlength="64" value="${esc(prepared.player?.name||prepared.name||'文件导入成绩')}"><label for="importTarget">保存位置</label><select id="importTarget"><option value="">新建文件档案</option>${sources.map(s=>`<option value="${esc(s.id)}" ${s.id===existing?'selected':''}>更新：${esc(s.player?.name||'文件档案')}</option>`).join('')}</select><p class="note">更新时保留已有最高分与最佳达成标记；新文件不会降低已有成绩。原始文件不会上传。</p><p id="importReviewStatus" role="status"></p><div class="import-review-actions"><button type="button" class="btn gold" id="confirmFileImport">保存到账号</button><button type="button" class="btn" id="cancelFileImport">取消</button></div>`;
 const untimed=prepared.history?.stats.dropped.time;
 if(untimed)dialog.querySelector('.import-preview-counts').insertAdjacentHTML('afterend',`<p class="note">有 ${untimed.toLocaleString()} 条的时间读不出，这次只导入成绩，不补历史。</p>`);
 if(typeof DialogStack!=='undefined')DialogStack.open(dialog);else dialog.showModal();
 const confirm=$('#confirmFileImport'),status=$('#importReviewStatus');let targetSnapshot=null,targetRequest=0;
 const loadTarget=async()=>{const selected=$('#importTarget').value,request=++targetRequest;targetSnapshot=null;confirm.disabled=true;status.textContent=selected?'正在读取已有档案…':'';try{const value=selected?await api('/api/sources/'+selected):null;if(request!==targetRequest||siteUser?.id!==owner)return;targetSnapshot=value;status.textContent=value?'已有 '+value.scores.length+' 张谱面，将合并更新。':'';confirm.disabled=false;}catch(error){if(request===targetRequest)status.textContent=error.message;}};
 $('#importTarget').onchange=loadTarget;loadTarget();
 $('#cancelFileImport').onclick=()=>dialog.close();
 confirm.onclick=async()=>{
  if(siteUser?.id!==owner){status.textContent='账号已切换，请重新导入';confirm.disabled=true;return;}
  confirm.disabled=true;status.textContent='正在保存…';
  try{
   const sourceId=$('#importTarget').value,name=$('#importDisplayName').value.trim();if(!name)throw Error('请输入玩家名称');
   const previous=sourceId?targetSnapshot:null;if(sourceId&&previous?.sourceId!==sourceId)throw Error('请等待档案读取完成');
   if(siteUser?.id!==owner)throw Error('账号已切换，请重新导入');
   const selected=sources.find(s=>s.id===sourceId),payload={...fileImportPayload(prepared,name),...(sourceId?{sourceId,expectedRevision:previous.meta?.importRevision||selected.syncedAt}:{})};
   const body=JSON.stringify(payload);if(new TextEncoder().encode(body).byteLength>2200000)throw Error('整理后的成绩数据超过 2.2 MB，请拆分文件后导入');
   const data=await api('/api/import/file',{method:'POST',body});
   if(siteUser?.id!==owner){dialog.close();return;}
   await refreshSession();
   if(siteUser?.id!==owner){dialog.close();return;}
   activate({...data,key:'cloud-'+data.sourceId,time:Date.now()});goto('records');
   lastFileImport={ownerId:owner,sourceId:data.sourceId,revision:data.meta.importRevision};
   dialog.close();$('#bindDialog')?.close();showFileImportReceipt(data,prepared);
  }catch(error){status.textContent=error.message;}
  finally{confirm.disabled=false;}
 };
}
function showFileImportReceipt(data,prepared){
 const root=importReceipt();
 root.innerHTML=`<span>已保存 ${data.scores.length.toLocaleString()} 张谱面${prepared.merged?' · 合并 '+prepared.merged+' 条重复':''}</span><button class="btn small" id="undoFileImport">撤销本次导入</button><button class="textbtn" id="dismissFileImport" aria-label="关闭导入结果">关闭</button>`;
 $('#dismissFileImport').onclick=()=>root.remove();$('#undoFileImport').onclick=undoLastFileImport;
}
async function undoLastFileImport(){
 const pending=lastFileImport,status=$('#fileImportReceipt');if(!pending||siteUser?.id!==pending.ownerId)return;
 const button=$('#undoFileImport');if(button)button.disabled=true;
 try{
  const result=await api('/api/import/file/'+pending.sourceId+'/undo',{method:'POST',body:JSON.stringify({revision:pending.revision})});
  if(siteUser?.id!==pending.ownerId)return;
  lastFileImport=null;await refreshSession();if(siteUser?.id!==pending.ownerId)return;
  if(result.deleted){accounts=accounts.filter(a=>a.sourceId!==pending.sourceId);await selectSessionPlayer();}
  else activate({...result,key:'cloud-'+result.sourceId,time:Date.now()});
  status?.remove();toast('已撤销本次导入');
 }catch(error){if(status){let p=status.querySelector('[role="status"]');if(!p){p=document.createElement('p');p.setAttribute('role','status');status.append(p);}p.textContent=error.message;}}
 finally{if(button)button.disabled=false;}
}
function saveLocalFileToAccount(){
 if(!siteUser||!current||current.ownerId!==siteUser.id||current.sourceId||!String(current.key).startsWith('import-'))return;
 return reviewFileImport({format:'json',name:profilePlayerName(),player:current.player,scores:effectiveScores(),merged:0,skipped:0,region:current.jsonCatalog||'cn',fileName:'当前设备的 JSON 档案'});
}
