// A file from before servers came in, or one that was kept apart, joins the server it is from. The change of Rating and
// OP is shown before anything is saved.
async function serverFigures(sources,view){
 // What is chosen now stays, as the server keeps it too. A source that joins takes part.
 const prefs={...personalPrefs(),serverView:{...serverState(),sig:personalSourceSig(personalPrefs())}};
 const choice=personalSourceChoice(prefs,sources,current?.sourceId,view),entered=manualScoresOf(choice,manualScores),parts=choice.sourceIds.filter(id=>id!=='manual'||entered.length),ids=parts.length?parts:[choice.sourceId],data=new Map();
 for(const id of new Set([choice.sourceId,...ids]))if(id!=='manual')data.set(id,id===current?.sourceId?current:await api('/api/sources/'+encodeURIComponent(id)));
 const {libraryRegion:region,constantVersion:version}=sourceScope(sources.find(s=>s.id===choice.sourceId),data.get(choice.sourceId),sources),catalog=await fetchQueryCatalog(region,version);
 const entries=ids.map(id=>({sourceId:id,scores:id==='manual'?entered:data.get(id).scores||[]}));
 const scores=entries.length>1?mergeMultiSourceScores(entries[0],entries.slice(1),choice.mode==='primary_fill'?'ordered_fill':'best'):entries[0].scores;
 const scope=ratingScope(region,version),rows=rowsForCharts(chartsForCatalog(catalog),scores,choice.sourceId===current?.sourceId?preferences():data.get(choice.sourceId).preferences||{},catalog.meta.version,catalog).filter(r=>r.level_index<5);
 return {rating:profileRating(rows,scope.version,scope.newVersions).value,op:calculateOP(rows,true).op,scores:new Map(scores.map(r=>[key(r),[r.score,r.full_combo||'',r.full_chain||''].join()]))};
}
function openServerAssign(id){
 const file=cloudSources.find(s=>s.id===id),owner=siteUser.id;if(!file)return;
 const {dialog,body}=source79Dialog('归到哪个服务器','serverAssignDialog'),name=file.displayName||file.player?.name||'文件档案';
 let open=true,asked=0;dialog.addEventListener('close',()=>{open=false;},{once:true});
 body.innerHTML=`<p class="import-file-name">${esc(name)}</p>
 <label class="play-import-field">服务器<select data-target>${file.server?'':'<option value="" selected>请选择服务器</option>'}${GAME_SERVERS.map(s=>`<option value="${s}"${s===file.server?' selected':''}>${SERVER_NAMES[s]}</option>`).join('')}${file.server?'<option value="apart">不归到服务器</option>':''}</select></label>
 <dl class="play-import-counts" data-figures></dl>
 <p class="note" data-status role="status"></p>
 <div class="play-import-actions"><button type="button" class="btn" data-cancel>取消</button><button type="button" class="btn gold" data-confirm disabled>确定</button></div>`;
 const at=part=>body.querySelector('[data-'+part+']'),target=at('target'),confirm=at('confirm'),status=at('status'),figures=at('figures');
 const show=async()=>{
  const request=++asked,server=target.value;confirm.disabled=true;figures.innerHTML='';
  if(!server||server===file.server){status.textContent=server?'':'选好后，这里会先显示数字怎么变。';return;}
  status.textContent='正在计算…';
  try{
   const apart=server==='apart',view=apart?file.server:server,after=cloudSources.map(s=>s.id===id?{...s,server:apart?null:server}:s),left=after.some(s=>s.server===view),had=cloudSources.some(s=>s.server===view);
   const [a,b]=[had?await serverFigures(cloudSources,view):null,left?await serverFigures(after,view):null];
   if(!open||request!==asked)return;
   const cell=(title,value)=>`<div><dt>${title}</dt><dd>${a?value(a):'—'} → ${b?value(b):'—'}</dd></div>`,label=SERVER_NAMES[view];
   figures.innerHTML=cell(label+' Rating',v=>fixed(v.rating))+cell(label+' OP',v=>opFixed(v.op));
   const changed=a&&b?[...new Set([...a.scores.keys(),...b.scores.keys()])].filter(k=>a.scores.get(k)!==b.scores.get(k)).length:0;
   status.textContent=!a?`${label}还没有其他数据源，会直接使用这份档案的成绩。`:!b?`${label}没有其他数据源了，这份档案会重新单独显示。`:changed?`${changed.toLocaleString()} 张谱面的成绩会变化。`:'没有谱面的成绩会变化。';
   confirm.disabled=false;
  }catch(error){if(open&&request===asked)status.textContent='没有算出来：'+error.message;}
 };
 target.onchange=show;show();
 at('cancel').onclick=()=>dialog.close();
 confirm.onclick=async()=>{
  const server=target.value==='apart'?null:target.value;
  if(siteUser?.id!==owner){dialog.close();return;}
  confirm.disabled=target.disabled=true;status.textContent='正在保存…';
  try{
   await api('/api/sources/'+encodeURIComponent(id)+'/server',{method:'PATCH',body:JSON.stringify({server})});
   await refreshSession();playHistoryChanged();
   if(siteUser?.id!==owner)return;
   await chooseServerView(server||'source:'+id);
   if($('#siteAccountDialog')?.open)renderAccountCenter();
   toast(server?'已归到'+SERVER_NAMES[server]:'已单独显示');
   if(open)dialog.close();
  }catch(error){if(open){status.textContent=error.message;confirm.disabled=target.disabled=false;}}
 };
}
