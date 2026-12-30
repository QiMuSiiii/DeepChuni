// Import dialog for files that carry the time of every play, and the list of what was imported or kept.
const importDay=ms=>new Date(ms+8*3600000).toISOString().slice(0,10);
function importMoment(ms){
 const d=new Date(ms+8*3600000),year=d.getUTCFullYear();
 return (year===new Date().getFullYear()?'':year+'年')+(d.getUTCMonth()+1)+'月'+d.getUTCDate()+'日 '+d.toISOString().slice(11,16);
}
async function importBody(value){
 const text=JSON.stringify(value);
 if(typeof CompressionStream==='undefined')return {body:text};
 const body=await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).blob();
 return {body,headers:{'Content-Type':'application/gzip'}};
}
function importPlayError(error){
 if(error.code==='IMPORT_CAPACITY')return '文件里的记录太多，一次放不下。请在查分器里分段导出，再分别导入。';
 return error.message;
}

async function reviewPlayImport(prepared){
 const owner=siteUser.id,{history}=prepared,{stats}=history,fmt=n=>Number(n).toLocaleString();
 let card=prepared.card||null;
 prepared.card=null;
 if($('#playImportDialog')?.open)throw Error('请先完成或关闭当前导入预览');
 const {dialog,body}=source79Dialog('导入成绩文件','playImportDialog');
 dialog.classList.add('play-import-dialog');
 dialog.addEventListener('close',()=>{card=null;},{once:true});
 const files=cloudSources.filter(isFileSource),guess=history.server;
 const option=(value,text,on)=>`<option value="${esc(value)}"${on?' selected':''}>${esc(text)}</option>`;
 body.innerHTML=`
 <p class="import-file-name">${esc(prepared.fileName||prepared.name)}</p>
 <label class="play-import-field">导入到<select data-target>${guess?'':option('','请选择服务器',true)}${GAME_SERVERS.map(id=>option('server:'+id,SERVER_NAMES[id],id===guess)).join('')}<optgroup label="独立档案">${option('new','另存为独立档案')}${files.map(s=>option('file:'+s.id,'更新：'+(s.player?.name||'文件档案'))).join('')}</optgroup></select></label>
 <label class="play-import-field" data-name hidden>玩家名称<input maxlength="64" value="${esc(prepared.player?.name||prepared.name||'')}"></label>
 <dl class="play-import-counts" data-counts></dl>
 <p class="play-import-last" data-last hidden></p>
 <ul class="play-import-notes" data-notes></ul>
 <p class="note" data-status role="status"></p>
 <div class="play-import-actions"><button type="button" class="btn" data-cancel>取消</button><button type="button" class="btn gold" data-confirm disabled>导入</button></div>`;
 // Closing ends it: the same dialog may hold another file by the time an answer arrives.
 let open=true;
 dialog.addEventListener('close',()=>{open=false;},{once:true});
 const at=name=>dialog.querySelector('[data-'+name+']'),target=at('target'),confirm=at('confirm'),status=at('status');
 let shift=null,preview=null,asked=0;
 const plan=()=>{
  const [kind,id]=target.value.split(':');
  if(kind!=='server')return kind?{mode:'archive',server:guess,sourceId:id}:null;
  const own=cloudSources.filter(s=>s.server===id);
  return own.some(s=>!isFileSource(s))?{mode:'history',server:id}:{mode:'profile',server:id,sourceId:own.find(isFileSource)?.id};
 };
 let held=null;
 const send=async(chosen,extra)=>{
  const {stats:_,...doc}=history;
  if(chosen.mode!=='history'){
   const archive=fileImportPayload(prepared,at('name').querySelector('input').value.trim()||prepared.name);
   if(chosen.sourceId){
    if(held?.sourceId!==chosen.sourceId)held=await api('/api/sources/'+chosen.sourceId);
    Object.assign(archive,{sourceId:chosen.sourceId,expectedRevision:held.meta?.importRevision||cloudSources.find(s=>s.id===chosen.sourceId)?.syncedAt});
   }
   extra={...extra,archive};
  }
  return api('/api/import/history',{method:'POST',...await importBody({history:{...doc,server:chosen.server},mode:chosen.mode,fileName:prepared.fileName||'',...(shift===null?{}:{shift}),...extra})});
 };
 const draw=()=>{
  const p=preview,chosen=plan();
  at('name').hidden=!chosen||chosen.mode==='history';
  const lost=stats.dropped.time+stats.dropped.chart+stats.dropped.score;
  const rows=[['游玩记录',fmt(p?.plays??stats.plays)],['成绩进步',fmt(p?.marks??stats.marks)],['重复，已合并',fmt(stats.merged)],['暂未识别',p?fmt(p.unknown):'…']];
  if(lost)rows.push(['读不出，已跳过',fmt(lost)]);
  const first=p?.first??history.plays.t[0]??history.marks.t[0],last=p?.last??history.plays.t.at(-1)??history.marks.t.at(-1);
  rows.push(['时间范围',importDay(first)+' – '+importDay(last)]);
  at('counts').innerHTML=rows.map(([name,value])=>`<div><dt>${name}</dt><dd>${value}</dd></div>`).join('');
  const notes=[];
  if(p&&chosen){
   if(chosen.mode==='history')notes.push('只补上历史，不改现在的成绩。'+(p.higher?`文件里有 ${fmt(p.higher)} 张谱面的分数更高，不会采用。`:''));
   else if(chosen.mode==='profile')notes.push(`同时使用文件里的成绩，共 ${fmt(prepared.scores.length)} 张谱面。`);
   else notes.push('成绩和历史只放在这份档案里。');
   const missed=(prepared.skipped||0)+(p.skipped||0);
   if(chosen.mode!=='history'&&missed)notes.push(`有 ${fmt(missed)} 条没有分数或认不出，不计入成绩。`);
   if(p.same)notes.push('这份文件已经导入过，再次导入不会重复。');
   else if(p.known)notes.push(`有 ${fmt(p.known)} 条游玩记录已经有了，不会重复计算。`);
   if(p.replaced)notes.push(`有 ${fmt(p.replaced)} 条估算时间的记录，改用文件里的准确时间。`);
   if(p.uncertain)notes.push(`有 ${fmt(p.uncertain)} 张谱面的记录不全，可能与已有记录重复。`);
   if(p.unknown)notes.push('暂未识别的会保留，曲库更新后自动识别。');
  }
  at('notes').innerHTML=notes.map(text=>'<li>'+esc(text)+'</li>').join('');
  const line=at('last');
  line.hidden=!(history.zone==='utc'&&p&&stats.plays&&(!p.shiftMatched||shift!==null));
  if(!line.hidden){
   line.innerHTML=`最近一次游玩：${importMoment(history.plays.t.at(-1)+p.shift*3600000)} <button type="button" class="textbtn" data-shift>时间不对？</button>`;
   // The file is read as UTC. The other reading takes its clock as Beijing time.
   line.querySelector('button').onclick=()=>{shift=p.shift?0:-8;load();};
  }
 };
 const load=async()=>{
  const chosen=plan(),request=++asked;
  preview=null;confirm.disabled=true;draw();
  if(!chosen){status.textContent='先选择这份文件来自哪个服务器。';return;}
  status.textContent='正在核对已有记录…';
  try{
   const result=await send(chosen,{dryRun:true});
   if(request!==asked||!open)return;
   preview=result;status.textContent='';confirm.disabled=false;draw();
  }catch(error){if(open&&request===asked)status.textContent=importPlayError(error);}
 };
 target.onchange=load;
 at('cancel').onclick=()=>dialog.close();
 load();
 confirm.onclick=async()=>{
  const chosen=plan(),name=at('name').querySelector('input').value.trim();
  if(siteUser?.id!==owner){status.textContent='账号已切换，请重新导入';confirm.disabled=true;return;}
  if(chosen.mode!=='history'&&!name){status.textContent='请输入玩家名称';return;}
  confirm.disabled=target.disabled=true;status.textContent='正在导入…';
  try{
   const result=await send(chosen,{});
   const same=()=>siteUser?.id===owner||open&&dialog.close();
   if(!same())return;
   const others=cloudSources.some(s=>s.id!==result.source?.sourceId);
   await refreshSession();
   if(!same())return;
   playHistoryChanged();
   // Another profile stays the one that is shown. The receipt leads to the new one.
   if(result.source&&(!others||result.source.sourceId===current?.sourceId)){activate({...result.source,key:'cloud-'+result.source.sourceId,time:Date.now()});goto('records');}
   else if(current?.server===chosen.server||cloudSources.find(s=>s.id===current?.sourceId)?.server===chosen.server){goto('records');recordsView='recents';render();}
   $('#bindDialog')?.close();
   showPlayReceipt(result,chosen,owner);
   if(!open)return;
   if(card&&history.format==='rinnet'&&!cloudSources.some(s=>s.provider==='rinnet')){offerCardBinding(dialog,()=>card);return;}
   dialog.close();
  }catch(error){if(open){status.textContent=importPlayError(error);confirm.disabled=false;}}
  finally{if(open)target.disabled=false;}
 };
}

// The card number is only sent when the player presses 「绑定」. Closing the dialog forgets it.
function offerCardBinding(dialog,cardOf){
 const digits=cardOf().slice(-4);
 dialog.querySelector('.dialoghead h2').textContent='绑定这张卡';
 dialog.querySelector('.insight-body').innerHTML=`<p>文件已导入。绑定这张卡，以后可直接同步。</p>
 <p class="play-import-card">RinNET 卡号末四位 <b>${esc(digits)}</b></p>
 <p class="note">点「绑定」后，卡号会加密保存在你的账号里，解绑时删除。</p>
 <p class="note" data-status role="status"></p>
 <div class="play-import-actions"><button type="button" class="btn" data-cancel>暂不</button><button type="button" class="btn gold" data-bind>绑定</button></div>`;
 const button=dialog.querySelector('[data-bind]'),status=dialog.querySelector('[data-status]');
 dialog.querySelector('[data-cancel]').onclick=()=>dialog.close();
 button.focus();
 button.onclick=async()=>{
  const token=cardOf();if(!token)return;
  button.disabled=true;status.textContent='正在从 RinNET 读取成绩…';
  try{
   const data=await api('/api/sources',{method:'POST',body:JSON.stringify({mode:'rinnet',token,lookup:'friend',friend:''})});
   await refreshSession();playHistoryChanged();
   activate({...data,key:'cloud-'+data.sourceId,time:Date.now()});
   dialog.close();goto('profile');toast('已绑定 RinNET，以后点「同步成绩」就能更新');
  }catch(error){status.textContent='没有绑定成功：'+error.message.replace(/[。.]$/,'')+'。刚才导入的记录不受影响。';button.disabled=false;}
 };
}

function showPlayReceipt(result,chosen,owner){
 const root=importReceipt();
 const parts=[result.plays?result.plays.toLocaleString()+' 条游玩记录':'',result.marks?result.marks.toLocaleString()+' 条成绩进步':''].filter(Boolean).join('、');
 root.innerHTML=`<p>${result.duplicate?'这份文件之前导入过，没有重复添加':'已导入 '+parts+(chosen.mode==='archive'?'':'，归到'+SERVER_NAMES[chosen.server])}</p>${result.source&&result.source.sourceId!==current?.sourceId?'<button class="btn small" data-view>查看这份成绩</button>':''}${result.duplicate?'':'<button class="btn small" data-undo>撤销本次导入</button>'}<button class="textbtn" data-dismiss aria-label="关闭导入结果">关闭</button>`;
 root.querySelector('[data-dismiss]').onclick=()=>root.remove();
 root.querySelector('[data-view]')?.addEventListener('click',async e=>{
  e.target.disabled=true;
  try{if(await chooseServerView(serverOfSource(result.source.sourceId)))e.target.remove();}
  catch(error){toast(error.message);}
  e.target.disabled=false;
 });
 const undo=root.querySelector('[data-undo]');
 if(undo)undo.onclick=async e=>{
  if(siteUser?.id!==owner)return;
  e.target.disabled=true;
  try{await removePlayImport(result.importId);root.remove();toast('已撤销本次导入');}
  catch(error){e.target.disabled=false;toast(error.message);}
 };
}

// Views that hold a page of plays read it again.
function playHistoryChanged(){
 recArc.k='';
 document.dispatchEvent(new CustomEvent('chuni:play-history'));
}
async function removePlayImport(id){
 const result=await api('/api/import/history/'+encodeURIComponent(id),{method:'DELETE'});
 const shown=current?.sourceId;
 await refreshSession();playHistoryChanged();
 if(result.sourceDeleted){
  accounts=accounts.filter(a=>!a.sourceId||cloudSources.some(s=>s.id===a.sourceId));
  if(!cloudSources.some(s=>s.id===shown))await selectSessionPlayer();
 }else if(result.source&&result.source.sourceId===shown)activate({...result.source,key:'cloud-'+shown,time:Date.now()});
 else render();
 return result;
}

function playImportName(item){
 return item.kind==='kept'?sourceMark(item).name+(item.label?' · '+item.label:'')+'（已解绑）':item.label||'导入的文件';
}
async function openPlayImports(){
 const {dialog,body}=source79Dialog('游玩历史','playImportsDialog');
 dialog.classList.add('play-import-dialog');
 body.innerHTML='<p class="note" role="status">正在读取…</p>';
 try{
  const {imports}=await api('/api/import/history');
  if(!imports.length){body.innerHTML='<p class="note">还没有导入过游玩记录。导入落雪的 CSV，或 RinNET、MuNET、ShiroNet 的 JSON 后，会列在这里。</p>';return;}
  body.innerHTML='<p class="note">导入的文件和解绑后保留的记录。撤销只影响那一次。</p><ul class="play-import-list">'+imports.map(item=>`<li><div><strong>${esc(playImportName(item))}</strong><small>${[item.server?SERVER_NAMES[item.server]:'独立档案',item.plays?item.plays.toLocaleString()+' 条游玩记录':'',item.marks?item.marks.toLocaleString()+' 条成绩进步':'',item.plays||item.marks?'':'只有成绩',item.first?importDay(item.first)+' – '+importDay(item.last):''].filter(Boolean).join(' · ')}</small></div><button type="button" class="btn small" data-remove="${esc(item.id)}">${item.kind==='kept'?'删除':'撤销'}</button></li>`).join('')+'</ul>';
  body.querySelectorAll('[data-remove]').forEach(button=>button.onclick=async()=>{
   const item=imports.find(i=>i.id===button.dataset.remove);
   // Kept plays exist nowhere else, so removing them asks once more on the same button.
   if(item.kind==='kept'&&!button.dataset.sure){button.dataset.sure='1';button.textContent=`确认删除 ${item.plays.toLocaleString()} 条`;return;}
   button.disabled=true;
   try{await removePlayImport(item.id);toast(item.kind==='kept'?'已删除':'已撤销');openPlayImports();}
   catch(error){button.disabled=false;toast(error.message);}
  });
 }catch(error){body.innerHTML='<p class="note" role="alert">'+esc(error.message)+'</p>';}
}

async function confirmSourceRemoval(id){
 const source=cloudSources.find(s=>s.id===id);if(!source)return;
 const name=sourceMark(source).name,{dialog,body}=source79Dialog('解绑'+name,'sourceRemovalDialog');
 dialog.classList.add('play-import-dialog');
 body.innerHTML='<p class="note" role="status">正在读取…</p>';
 let count=0;
 try{
  const held=await api('/api/import/history');
  count=(held.sources[id]||0)+held.imports.filter(i=>i.sourceId===id).reduce((n,i)=>n+i.plays,0);
 }catch(error){body.innerHTML='<p class="note" role="alert">'+esc(error.message)+'</p>';return;}
 const total=count.toLocaleString();
 const remove=async(button,all)=>{
  body.querySelectorAll('button').forEach(b=>b.disabled=true);button.textContent=all?'正在删除…':'正在解绑…';
  try{
   const result=await api('/api/sources/'+id+(all?'?history=delete':''),{method:'DELETE'});
   const wasCurrent=current.sourceId===id||!!current.loadFailed;
   accounts=accounts.filter(a=>a.sourceId!==id);
   await refreshSession();playHistoryChanged();
   if(wasCurrent)await selectSessionPlayer();else await showPrimary();
   renderAccountCenter();dialog.close();
   toast(all?'已彻底删除':result.kept?`已解绑，保留了 ${result.kept.toLocaleString()} 条游玩历史`:'已解绑');
  }catch(error){draw(all);body.querySelector('[role="status"]').textContent=error.message;}
 };
 const draw=all=>{
  body.innerHTML=(all
   ?`<p>连同 ${total} 条游玩历史一起删除，年度报告里的统计也会删除。删除后不能恢复。</p>`
   :`<p>「${esc(source.displayName||source.player?.name||name)}」的成绩不再参与计算。</p><p>${count?`${total} 条游玩历史会保留，但不再用于课题和排行榜。`:'这个数据源还没有游玩历史。'}${isFileSource(source)?'':'重新绑定同一个账号，会接着原来的记录。'}</p>`)
   +'<p class="note" role="status"></p><div class="play-import-actions">'+(all
   ?'<button type="button" class="btn" data-back>返回</button><button type="button" class="btn danger" data-go>彻底删除</button>'
   :'<button type="button" class="btn" data-all>彻底删除…</button><button type="button" class="btn gold" data-go>解绑</button>')+'</div>';
  body.querySelector('[data-go]').onclick=e=>remove(e.target,all);
  body.querySelector('[data-back],[data-all]').onclick=()=>draw(!all);
 };
 draw(false);
}
