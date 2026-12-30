'use strict';
// Shared by the challenge tier picker and the dev-only economy console.
const adminVault = (() => {
 const base = '/api/admin/console/';
 const types = {site_trophy:'站内称号', avatar:'头像', avatar_frame:'头像框', profile_badge:'个人徽章', profile_card_bg:'资料卡背景', card_sticker:'卡片贴纸'};
 const tags = {general:'通用', challenge_exclusive:'课题限定', shop:'商店', event:'活动'};
 const rarities = {common:'普通', rare:'稀有', epic:'史诗', legendary:'传说', limited:'限定'};
 const tones = {normal:'普通', copper:'铜', silver:'银', gold:'金', platina:'白金', rainbow:'虹', ultima:'ULTIMA'};
 const xmasToneRe = /^xmas-(prism-snow|rosegold-bell|mithril-pine|crimson-holly|aurora-sleigh)-[1-6]$/;
 const xmasStyles = [
  ['prism-snow','星穹雪晶'],
  ['rosegold-bell','瑰金圣钟'],
  ['mithril-pine','秘银冬松'],
  ['crimson-holly','绯曜碎晶'],
  ['aurora-sleigh','极光圣翼']
 ];
 const xmasTierLabels = ['T1 (S)','T2 (SS)','T3 (SSS)','T4 (SSS+)','T5 (2 AJ)','T6 (全 AJ)'];
 const xmasTones = Object.fromEntries(xmasStyles.flatMap(([id,label]) =>
  xmasTierLabels.map((tier,idx) => [`xmas-${id}-${idx+1}`,`圣诞·${label} ${tier}`])));
 const shopCgNames = [
  '今天也是肥肥的一天','本鹅正在努力','鹅仍未知道那天的定数','打完这把就走','真的是最后一把','机厅已经关门了',
  '罪魁祸首只有一个','1,008,999','1,009,999','一点也是爱','为了那 0.01%','小数点后的世界',
  '今日宜出勤','电子木鱼保佑我','诸神请赐我一次正义','INSERT COIN','CONTINUE？','CREDIT 99',
  '黄昏时分的练习曲','月亮也在听','星河落在指尖','潜入蓝色的彼端','鲸落之处','深度，无法测量',
  '一刀999','是兄弟就来推分','至尊無上·神話再臨','理性消费','我有自己的消费观','这就是我攒钱的意义'
 ];
 const shopGmNames = [
  'AIR 是最好的拉伸','这段用蹭的也能过','物理引擎，启动！','五块钱一双的含金量','手套起球但手感正好','丝滑如冰的触控条',
  '地板守门员','新曲框救我一命','拟合定数说这曲很水','左手不知道右手在干嘛','又是突然变速！','16 分交互永动机',
  '欢迎来到黑谱区','紫谱只是热身',"WORLD'S END 观测者",'血条还剩最后一滴','挑战状，我收下了','CLASS ∞ 突破者',
  '差一格就解禁了','多倍票已就位','看板推到满级为止','从初代一直打到现在','暗夜极光 · 失乐园','苍穹晶界 · 跨世代巡礼',
  '紫谱已确认，低难明天清','版本牌子收集癖','1,010,000 理论值猎手','来一局店内联机吗','看谱猜歌 3 秒出答案','四人同心 · FULL CHAIN'
 ];
 const shopCgTones = Object.fromEntries(shopCgNames.map((n,i) => [`shop-cg-${String(i+1).padStart(2,'0')}`,`典藏A·${String(i+1).padStart(2,'0')} ${n}`]));
 const shopGmTones = Object.fromEntries(shopGmNames.map((n,i) => [`shop-gm-${String(i+1).padStart(2,'0')}`,`典藏B·${String(i+1).padStart(2,'0')} ${n}`]));
 const shopToneRe = /^shop-(?:cg|gm)-(?:0[1-9]|[12][0-9]|30)$/;
 const allTones = {...tones,...xmasTones,...shopCgTones,...shopGmTones};
 const effects = {none:'无', 'foil-sweep':'流光', 'gilded-bevel':'鎏金', 'holo-prism':'棱镜', 'star-glint':'星芒', 'course-crest':'课题纹章'};
 const themes = {xvx:'亮色冰蓝 XVX', luminous:'粉彩 LUMINOUS', lost:'暗夜 PARADISE LOST', star:'鎏金暗夜 STAR', light:'Clean 浅', dark:'Clean 深'};
 const tabs = {collectibles:'收藏品库', shop:'商店货架', currency:'企鹅币管理'};
 const path = (kind,id) => base + kind + (id ? '/'+encodeURIComponent(id) : '');
 const options = (map,value) => Object.entries(map).map(([k,v]) =>
  `<option value="${esc(k)}"${k===value?' selected':''}>${esc(v)}</option>`).join('');
 const select = (label,key,map,value) => `<label>${esc(label)}<select name="${esc(key)}">${options(map,value)}</select></label>`;
 const plateToneSelect = value => `<label>底板<select name="plateTone">${options(tones,value)}<optgroup label="圣夜课题 · 5 风格 × 6 档">${options(xmasTones,value)}</optgroup><optgroup label="典藏纯代码称号 A（30 款）">${options(shopCgTones,value)}</optgroup><optgroup label="典藏纯代码称号 B（30 款）">${options(shopGmTones,value)}</optgroup></select></label>`;
 const field = (label,key,value,attrs='') => `<label>${esc(label)}<input name="${esc(key)}" value="${esc(value)}" ${attrs}></label>`;
 const number = 'type="number" min="0" step="1" required';
 const errorBox = '<p class="error" role="alert"></p>';
 const coinName = data => data.currencyName || '企鹅币';
 const img = (url,cls='') => url ? `<img class="${esc(cls)}" src="${esc(url)}" alt="">` : '';
 function hydrateTrophies(root) {
  if(!root||typeof window.hydrateSiteTrophies!=='function')return;
  window.hydrateSiteTrophies(root,true);
  if(typeof requestAnimationFrame==='function'){
   requestAnimationFrame(()=>{if(root.isConnected)window.hydrateSiteTrophies?.(root,true);});
  }
 }
 function thumb(item) {
  if(item.type==='site_trophy'&&typeof window.renderSiteTrophyHtml==='function'){
   return window.renderSiteTrophyHtml({...item,name:item.name||allTones[item.plateTone]||'称号'},{compact:true,dense:true});
  }
  const url = item.thumbUrl || item.assetUrl;
  return url ? img(url,'vault-thumb') :
   `<span class="dc-site-trophy is-plate is-compact tone-${esc(item.plateTone||'normal')}">${esc(allTones[item.plateTone]||'文')}</span>`;
 }
 function caption(item) {
  return `<div class="vault-caption">${thumb(item)}<div><b>${esc(item.name)}</b>
   <small>${esc(types[item.type])} · ${esc(rarities[item.rarity])} <span class="badge">${esc(tags[item.sourceTag])}</span>${item.status==='archived'?' · 已归档':''}</small></div></div>`;
 }
 function dialog(title,body,drawer=false) {
  const dlg = document.createElement('dialog');
  dlg.className = drawer ? 'vault-dialog vault-drawer' : 'vault-dialog';
  dlg.setAttribute('aria-label',title);
  dlg.setAttribute('closedby','any');
  dlg.innerHTML = `<div class="dialog-heading"><h2>${esc(title)}</h2><button type="button">关闭</button></div>${body}`;
  dlg.querySelector('button').addEventListener('click',()=>dlg.close());
  dlg.addEventListener('close',()=>dlg.remove(),{once:true});
  document.body.append(dlg);
  dlg.showModal();
  return dlg;
 }
 const seriesMap=series=>Object.fromEntries(series.map(s=>[s.id,s.name]));
 function seriesGroups(rows,itemOf=i=>i){
  const groups=new Map();
  for(const row of rows){
   const item=itemOf(row),id=item.seriesId||'';
   if(!groups.has(id))groups.set(id,{id,name:item.seriesName||'未分系列',rows:[]});
   groups.get(id).rows.push(row);
  }
  return [...groups.values()].sort((a,b)=>Number(!a.id)-Number(!b.id));
 }
 function grouped(rows,render,header,itemOf){
  const groups=seriesGroups(rows,itemOf);
  return groups.map(group=>(group.id||groups.length>1?header(esc(group.name),group.rows.length):'')+
   group.rows.map(render).join('')).join('');
 }
 function seriesManager(series,changed){
  const dlg=dialog('管理系列',`<form class="vault-series-manager">
   ${select('系列','id',{'':'＋ 新建系列',...seriesMap(series)})}
   ${field('系列名称','name','','required maxlength="32" placeholder="输入系列名称"')}
   ${errorBox}<div class="action-strip"><button type="submit" class="primary">创建系列</button>
   <button type="button" class="danger" data-delete-series hidden>删除系列</button></div></form>`);
  const form=dlg.querySelector('form'),id=form.elements.namedItem('id'),name=form.elements.namedItem('name');
  const del=form.querySelector('[data-delete-series]');
  id.onchange=()=>{
   name.value=series.find(s=>s.id===id.value)?.name||'';
   del.hidden=!id.value;
   form.querySelector('[type=submit]').textContent=id.value?'保存名称':'创建系列';
  };
  bindSave(form,async()=>{
   const edit=id.value;
   const result=await api(path('collectibles/series',edit),edit?'PUT':'POST',{name:name.value});
   if(edit)Object.assign(series.find(s=>s.id===edit),result.series);
   else series.unshift(result.series);
   changed(edit?'系列已改名':'已创建「'+result.series.name+'」',edit?null:result.series.id);
   dlg.close();
  });
  del.onclick=()=>{
   const row=series.find(s=>s.id===id.value);
   if(!row)return;
   confirmAction('删除系列','仅删除系列，所属藏品移至「未分系列」，不会下架或删除藏品。',row.name,async()=>{
    await api(path('collectibles/series',row.id),'DELETE');
    series.splice(series.indexOf(row),1);
    changed('系列已删除');
    dlg.close();
   });
  };
  name.focus();
 }
 function filters(root,items,render,series) {
  const bar = root.querySelector('.vault-filters');
  bar.innerHTML = select('分类','type',{'':'全部分类',...types}) + select('来源','source',{'':'全部来源',...tags}) +
   (series?select('系列','series',{'':'全部系列',none:'未分系列',...seriesMap(series)}):'')+
   field('搜索','query','','type="search" placeholder="名称、系列、ID" title="搜索名称、说明、系列或 ID"');
  const draw = () => {
   const {type,source,query,series} = bar.elements;
   const q = query.value.trim().toLowerCase();
   render(items.filter(i=>(!type.value || type.value===i.type) && (!source.value || source.value===i.sourceTag)
    && (!series?.value||series.value===(i.seriesId||'none'))
    && [i.name,i.description,i.id,i.seriesName].some(s=>String(s||'').toLowerCase().includes(q))));
  };
  bar.addEventListener('submit',e=>e.preventDefault());
  bar.addEventListener('input',draw);
  draw();
  return draw;
 }
 async function picker({selectedIds=[],onConfirm}) {
  if(!state.adminSession?.activityEconomy)return;
  const chosen = new Set(selectedIds);
  const dlg = dialog('从收藏品库选择',`<form class="vault-filters"></form><div class="vault-options">正在读取…</div>
   <button type="button" class="primary" disabled>确定</button>`);
  const list = dlg.querySelector('.vault-options'), ok = dlg.querySelector('.primary');
  try {
   const {items=[],series} = await api(base+'collectibles','GET',null,{fresh:true});
   if(!dlg.open)return;
   const update = () => { ok.textContent = '确定选择（'+chosen.size+'）'; };
   filters(dlg,items.filter(i=>i.status!=='archived'||chosen.has(i.id)),rows=>{
    list.innerHTML = grouped(rows,i=>`<label class="vault-check"><input type="checkbox" value="${esc(i.id)}" ${chosen.has(i.id)?'checked':''}>${caption(i)}</label>`,seriesHeading) || '没有匹配的收藏品';
    hydrateTrophies(list);
   },series);
   list.addEventListener('change',({target})=>{
    if(target.checked)chosen.add(target.value);
    else chosen.delete(target.value);
    update();
   });
   update();
   ok.disabled=false;
   ok.addEventListener('click',()=>{
    onConfirm([...chosen],items.filter(i=>chosen.has(i.id)));
    dlg.close();
   });
  } catch(err) { list.textContent=err.message; }
 }

 function bindSave(form,save) {
  const btn = form.querySelector('[type="submit"]');
  const error = form.querySelector('.error');
  form.addEventListener('submit',async e=>{
   e.preventDefault();
   if(btn.disabled||form.dataset.saving)return;
   form.dataset.saving='1';
   btn.disabled=true;
   error.textContent='';
   try { await save(form.elements); }
   catch(err) { error.textContent=err.message; }
   finally { delete form.dataset.saving; if(form.isConnected)btn.disabled=false; }
  });
 }

 // Upload progress is available on XMLHttpRequest.upload. Use the console's same-origin JSON contract.
 function upload(file,progress) {
  return new Promise((resolve,reject)=>{
   const fail = () => reject(Error('上传失败，请重新选择图片'));
   const reader = new FileReader();
   reader.addEventListener('error',fail);
   reader.addEventListener('load',()=>{
    const req = new XMLHttpRequest();
    req.upload.addEventListener('progress',e=>{if(e.lengthComputable)progress.value=e.loaded/e.total;});
    req.open('POST',base+'collectibles/asset');
    req.setRequestHeader('Content-Type','application/json');
    req.responseType='json';
    req.timeout=90000;
    req.addEventListener('timeout',fail);
    req.addEventListener('error',fail);
    req.addEventListener('load',()=>{
     if(req.status===401)signedOut();
     if(req.status>=200 && req.status<300 && req.response?.assetId)resolve(req.response);
     else reject(Object.assign(Error(req.response?.error||'上传失败，请检查图片'),{status:req.status,code:req.response?.code}));
    });
    req.send(JSON.stringify({dataUrl:reader.result}));
   });
   reader.readAsDataURL(file);
  });
 }

 function preview(root,item) {
  const fx='dc-fx-'+esc(item.fxPreset);
  const name=esc(item.name||'称号预览');
  const scene=(size,label)=>{
   const compact=size!=='lg';
   const image=img(item.assetUrl);
   const baseAvatar='<span class="vault-avatar">DC</span>';
   let avatar=baseAvatar, decor='', surface='';
   if(item.type==='site_trophy'){
    decor=typeof window.renderSiteTrophyHtml==='function'
     ?window.renderSiteTrophyHtml({...item,name:item.name||'称号预览'},{compact,dense:size==='sm'})
     :`<span class="dc-site-trophy ${item.plateTone?'is-plate tone-'+esc(item.plateTone):'is-image'} ${compact?'is-compact':''} ${fx}">${item.plateTone?name:image}</span>`;
   }else if(item.type==='avatar_frame'){
    avatar=`<span class="dc-avatar-frame-wrap is-${size} ${fx}">${baseAvatar}${img(item.assetUrl,'dc-avatar-frame-img')}</span>`;
   }else if(item.type==='profile_badge'){
    decor=`<span class="dc-profile-badge ${fx}">${img(item.assetUrl,'dc-profile-badge-img')}<span>${name}</span></span>`;
   }else if(item.type==='avatar'){
    avatar=`<span class="vault-avatar ${fx}">${image||'DC'}</span>`;
   }else{
    surface=`<span class="vault-${esc(item.type)} ${fx}">${image}</span>`;
   }
   return `<small>${label}</small><div class="vault-slice is-${size} ${size==='sm'?'dc-fx-dense':''}">${surface}${avatar}
    <div class="vault-identity"><b>PLAYER</b>${decor}</div><strong>${compact?'1,009,800':'16.50'}</strong></div>`;
  };
  root.innerHTML=scene('lg','主页资料卡 · PASSPORT')+scene('md','课题通关墙')+scene('sm','排行榜 · 28 px');
  hydrateTrophies(root);
 }

 async function saveWithExclusiveConfirmation(url,method,payload) {
  try { return await api(url,method,payload); }
  catch(err) {
   if(err.status!==409||err.code!=='EXCLUSIVE_CONFIRM_REQUIRED'||payload.confirmExclusiveOverride)throw err;
   if(!window.confirm(err.message+'\n确认后，课题限定藏品仍可在商店购买。'))throw Error('已取消，修改未保存');
   return api(url,method,{...payload,confirmExclusiveOverride:true});
  }
 }

 function editor(root,item,currency,reload,series) {
  const host=root.querySelector('.vault-edit');
  host.dataset.editing=item.id||'';
  const resolvedTone=(xmasToneRe.test(item.plateTone||'')||shopToneRe.test(item.plateTone||''))?item.plateTone:(xmasToneRe.test(item.id||'')||shopToneRe.test(item.id||''))?item.id:item.plateTone;
  host.innerHTML=`<h3>${item.id?'编辑':'新建'}收藏品</h3><form class="vault-fields">
   ${select('分类','type',types,item.type)}${field('名称','name',item.name,'required maxlength="64"')}
   <label class="vault-wide">说明<textarea name="description" maxlength="600" rows="2">${esc(item.description)}</textarea></label>
   ${select('稀有度','rarity',rarities,item.rarity)}${select('来源','sourceTag',tags,item.sourceTag)}
   ${series?`<div class="vault-wide">${select('系列','seriesId',{...(!item.id?{auto:'自动识别'}:{}),'':'未分系列',...seriesMap(series)},item.seriesId||(!item.id?'auto':''))}</div>`:''}
   ${field('重复返还（'+currency+'）','duplicateRefund',item.duplicateRefund??0,number)}${select('动效','fxPreset',effects,item.fxPreset)}
   ${select('称号样式','mode',{text:'文字底板',image:'上传贴图'},item.assetId?'image':'text')}
   ${plateToneSelect(resolvedTone)}
   <div class="vault-wide vault-upload"><label>上传贴图（PNG / WebP / GIF）<input type="file" name="asset" accept="image/png,image/webp,image/gif"></label>
    <progress max="1" hidden></progress><small role="status">${item.assetId?'已关联贴图':'最大 2.5 MB · 边长 ≤ 1600 px · GIF ≤ 60 帧'}</small></div>
   ${errorBox}<div class="vault-wide action-strip"><button type="submit" class="primary">保存收藏品</button><button type="button">重置</button></div>
  </form>`;
  const form=host.querySelector('form'), f=form.elements;
  const fileBox=form.querySelector('.vault-upload'), progress=fileBox.querySelector('progress'), info=fileBox.querySelector('small');
  const save=form.querySelector('[type="submit"]');
  let asset=item, uploading=false, failed=false;
  const plate=()=>f.type.value==='site_trophy' && f.mode.value==='text';
  function draft() {
   return {
    type:f.type.value,name:f.namedItem('name').value.trim(),description:f.description.value.trim(),
    rarity:f.rarity.value,sourceTag:f.sourceTag.value,duplicateRefund:Number(f.duplicateRefund.value),
    ...(f.seriesId&&f.seriesId.value!=='auto'?{seriesId:f.seriesId.value||null}:{}),
    fxPreset:f.fxPreset.value,plateTone:plate()?f.plateTone.value:null,assetId:plate()?null:asset.assetId||null
   };
  }
  function draw() {
   f.mode.parentElement.hidden=f.type.value!=='site_trophy';
   f.plateTone.parentElement.hidden=!plate();
   fileBox.hidden=plate();
   save.disabled=!!form.dataset.saving||(!plate()&&(uploading||failed));
   const scenes=root.querySelector('.vault-scenes');
   preview(scenes,{...draft(),id:item.id,assetUrl:plate()?null:asset.assetUrl});
  }
  f.asset.addEventListener('change',async()=>{
   const file=f.asset.files[0];
   if(!file)return;
   uploading=true;
   f.asset.disabled=true;
   progress.hidden=false;
   progress.value=0;
   info.textContent='正在上传…';
   draw();
   try{
    if(file.size>2.5*1024*1024 || !['image/png','image/webp','image/gif'].includes(file.type))throw Error('请选择不超过 2.5 MB 的 PNG、WebP 或 GIF');
    asset=await upload(file,progress);
    failed=false;
    info.textContent=asset.width+' × '+asset.height+' px · '+Math.ceil(asset.bytes/1024)+' KB · 上传完成';
   }catch(err){
    failed=true;
    info.textContent=err.message;
    f.asset.value='';
   }finally{
    uploading=false;
    progress.hidden=true;
    f.asset.disabled=false;
    if(form.isConnected)draw();
   }
  });
  form.addEventListener('input',draw);
  form.addEventListener('change',e=>{if(e.target!==f.asset)draw();});
  form.querySelector('button[type="button"]').addEventListener('click',()=>editor(root,{},currency,reload,series));
  draw();
  bindSave(form,async()=>{
   const payload=draft();
   if(!payload.name)throw Error('请填写名称');
   if(!plate()&&payload.type!=='profile_badge'&&!payload.assetId)throw Error('请先上传贴图');
   await saveWithExclusiveConfirmation(path('collectibles',item.id),item.id?'PUT':'POST',payload);
   await reload('收藏品已保存');
  });
 }

 function localTime(time) {
  if(!time)return '';
  const d=new Date(Number(time));
  return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,19);
 }
 function listingDialog(items,row,currency,onSaved,quick=false) {
  const available=items.filter(i=>i.status!=='archived'||i.id===row.itemId);
  if(!available.length){status('请先创建可上架的收藏品',true);return;}
  const names=Object.fromEntries(available.map(i=>[i.id,i.name+' · '+types[i.type]+' · '+tags[i.sourceTag]]));
  const dlg=dialog(row.id?'编辑货架':quick?'一键上架商店':'添加商品',`<form class="vault-fields">
   ${select('收藏品','itemId',names,row.itemId)}
   <div class="vault-hazard vault-wide" hidden><b>⚠️ 该藏品标记为「课题限定」</b>
    <label class="vault-check"><input type="checkbox" name="override">确认解除课题独占并允许复刻上架</label></div>
   ${field('售价（'+currency+'）','price',row.price??0,number)}
   ${field('剩余库存（留空不限）','stock',row.stock>=0?row.stock:'','type="number" min="0" step="1"')}
   ${field('排序','sortOrder',row.sortOrder??0,'type="number" step="1"')}
   ${field('开始时间','startsAt',localTime(row.startsAt),'type="datetime-local" step="1"')}
   ${field('结束时间','endsAt',localTime(row.endsAt),'type="datetime-local" step="1"')}
   <label class="vault-check"><input type="checkbox" name="active" ${row.active??true?'checked':''}>启用上架</label>
   ${errorBox}<button class="primary" type="submit">保存商品</button></form>`,quick);
  const form=dlg.querySelector('form'), f=form.elements, submit=form.querySelector('[type="submit"]');
  if(row.soldCount>0)f.itemId.disabled=true;
  const exclusive=()=>f.active.checked&&available.find(i=>i.id===f.itemId.value)?.sourceTag==='challenge_exclusive';
  const guard=()=>{
   form.querySelector('.vault-hazard').hidden=!exclusive();
   f.override.required=exclusive();
   submit.disabled=exclusive()&&!f.override.checked;
  };
  f.itemId.addEventListener('change',()=>{f.override.checked=false;guard();});
  f.active.addEventListener('change',guard);
  f.override.addEventListener('change',guard);
  guard();
  bindSave(form,async()=>{
   if(exclusive()&&!f.override.checked)throw Error('请确认解除课题独占');
   const startsAt=Date.parse(f.startsAt.value)||null, endsAt=Date.parse(f.endsAt.value)||null;
   if(startsAt && endsAt && endsAt<=startsAt)throw Error('结束时间必须晚于开始时间');
   const result=await saveWithExclusiveConfirmation(path('shop',row.id),row.id?'PUT':'POST',{
    itemId:f.itemId.value,price:Number(f.price.value),
    expectedRevision:row.updatedAt,
    stock:row.id&&f.stock.value===String(row.stock??'')?undefined:f.stock.value===''?null:Number(f.stock.value),
    startsAt,endsAt,sortOrder:Number(f.sortOrder.value),active:f.active.checked,
    confirmExclusiveOverride:exclusive()&&f.override.checked
   });
   dlg.close();
   await onSaved('商品已保存',result.listing);
  });
 }
 function remove(kind,id,name,reload) {
  const vault=kind==='collectibles';
  confirmAction(vault?'归档或删除收藏品':'删除商品',vault?'有关联记录的收藏品将归档，未引用的收藏品和贴图将永久删除。':'将从商店移除此商品。',name,async()=>{
   await api(path(kind,id),'DELETE');
   await reload();
  });
 }
 function batchImportDialog(pack,existingItems,reload,series) {
  const rawList=Array.isArray(pack)?pack:Array.isArray(pack?.items)?pack.items:null;
  if(!rawList||!rawList.length){status('导入包内没有收藏品数据',true);return;}
  const packName=String(pack?.packName||'收藏品导入包');
  const existingKeys=new Set();
  for(const it of existingItems||[]){
   if(it.type==='site_trophy'&&it.plateTone)existingKeys.add('tone:'+it.plateTone);
   existingKeys.add(it.type+':'+String(it.name||'').trim());
  }
  const keyOf=it=>(it.type==='site_trophy'&&it.plateTone)?'tone:'+it.plateTone:it.type+':'+String(it.name||'').trim();
  const counts={site_trophy:0,avatar:0,avatar_frame:0,profile_badge:0,other:0};
  const pending=[],skipped=[],invalid=[];
  const seen=new Set();
  for(const raw of rawList){
   const type=String(raw?.type||'').trim(),name=String(raw?.name||'').trim();
   if(!name||!types[type]){invalid.push(name||'(未命名)');continue;}
   if(type in counts)counts[type]++;else counts.other++;
   const k=keyOf(raw);
   if(existingKeys.has(k)||existingKeys.has(type+':'+name)||seen.has(k)){skipped.push(raw);continue;}
   if(type!=='site_trophy'&&type!=='profile_badge'&&!raw.dataUrl&&!raw.assetId){invalid.push(name+'（缺少图片）');continue;}
   seen.add(k);
   pending.push(raw);
  }
  const dlg=dialog('批量导入藏品包（仅入库，不上架商店）',`<div class="vault-batch">
   <p><b>${esc(packName)}</b> · 共 ${rawList.length} 件（称号 ${counts.site_trophy} · 头像 ${counts.avatar} · 头像框 ${counts.avatar_frame} · 徽章 ${counts.profile_badge}${counts.other?' · 其他 '+counts.other:''}）</p>
   <p class="vault-batch-note">待入库 <b>${pending.length}</b> 件，库内已有自动跳过 <b>${skipped.length}</b> 件${invalid.length?'，无效 '+invalid.length+' 件':''}。全部仅写入收藏品库（启用状态），<b>不会自动上架商店货架</b>。</p>
   ${series?select('导入系列','importSeries',{auto:'自动识别','':'未分系列',...seriesMap(series)},'auto'):''}
   <progress max="${Math.max(1,pending.length)}" value="0" hidden></progress>
   <p class="vault-batch-status" role="status">${pending.length?'点击下方按钮开始上传贴图并批量入库。':'所有条目均已存在于收藏品库，无需重复导入。'}</p>
   <ul class="vault-batch-errors" hidden></ul>
   <div class="action-strip">
    <button type="button" class="primary" data-batch-start ${pending.length?'':'disabled'}>开始入库（${pending.length} 件）</button>
    <button type="button" data-batch-retry hidden>重试失败项</button>
   </div>
  </div>`);
  const bar=dlg.querySelector('progress'),msg=dlg.querySelector('.vault-batch-status'),errUl=dlg.querySelector('.vault-batch-errors');
  const startBtn=dlg.querySelector('[data-batch-start]'),retryBtn=dlg.querySelector('[data-batch-retry]');
  let failedQueue=[];
  const importSeries=dlg.querySelector('[name="importSeries"]');
  async function importOne(raw){
   let assetId=raw.assetId||null;
   if(raw.dataUrl&&raw.type!=='site_trophy'){
    const up=await api(base+'collectibles/asset','POST',{dataUrl:raw.dataUrl});
    if(!up?.assetId)throw Error('图片上传未返回 assetId');
    assetId=up.assetId;
   }
   const payload={
    type:raw.type,
    ...(importSeries&&importSeries.value!=='auto'?{seriesId:importSeries.value||null}:{}),
    name:String(raw.name||'').trim().slice(0,64),
    description:String(raw.description||'').trim().slice(0,600),
    rarity:rarities[raw.rarity]?raw.rarity:'common',
    sourceTag:tags[raw.sourceTag]?raw.sourceTag:'shop',
    duplicateRefund:Number.isSafeInteger(raw.duplicateRefund)&&raw.duplicateRefund>=0?raw.duplicateRefund:0,
    fxPreset:effects[raw.fxPreset]?raw.fxPreset:'none',
    plateTone:raw.type==='site_trophy'?(raw.plateTone||null):null,
    assetId:raw.type==='site_trophy'?null:assetId,
    status:'active'
   };
   await api(base+'collectibles','POST',payload);
  }
  async function runQueue(queue){
   if(importSeries)importSeries.disabled=true;
   startBtn.disabled=true;retryBtn.hidden=true;bar.hidden=false;bar.max=Math.max(1,queue.length);bar.value=0;
   errUl.innerHTML='';errUl.hidden=true;
   let done=0,ok=0;
   const failed=[];
   let cursor=0;
   const worker=async()=>{
    while(cursor<queue.length){
     if(!dlg.open)return;
     const item=queue[cursor++];
     let lastErr=null;
     for(let attempt=0;attempt<2;attempt++){
      try{await importOne(item);lastErr=null;break;}
      catch(e){lastErr=e;if(e.status===400||e.status===401||e.status===403||e.status===413)break;}
     }
     done++;bar.value=done;
     if(lastErr){
      failed.push({item,error:lastErr.message});
      errUl.hidden=false;
      errUl.insertAdjacentHTML('beforeend',`<li>${esc(item.name)}：${esc(lastErr.message)}</li>`);
     }else{ok++;}
     msg.textContent=`正在入库 ${done} / ${queue.length} · 成功 ${ok} · 失败 ${failed.length}（${item.name}）`;
    }
   };
   await Promise.all(Array.from({length:Math.min(3,queue.length)},worker));
   failedQueue=failed.map(f=>f.item);
   msg.textContent=`入库完成：成功 ${ok} 件，跳过已有 ${skipped.length} 件${failed.length?'，失败 '+failed.length+' 件（可点击重试）':''}。`;
   if(failedQueue.length){retryBtn.hidden=false;retryBtn.textContent=`重试失败项（${failedQueue.length} 件）`;}
   if(ok>0)await reload(`已批量入库 ${ok} 件收藏品`);
  }
  startBtn.addEventListener('click',()=>runQueue(pending));
  retryBtn.addEventListener('click',()=>runQueue(failedQueue));
 }
 function seriesHeading(name,count){
  return `<h4 class="vault-series-title">${name} <span>${count} 件</span></h4>`;
 }
 function setupSeriesControls(root,items,series,draw){
  const panel=root.querySelector('.vault-series-bar'),grid=root.querySelector('.vault-grid');
  const chosen=new Set();
  const toggle=root.querySelector('[data-series-batch]');
  const target=panel.querySelector('select'),save=panel.querySelector('[data-apply]');
  const update=()=>{
   save.textContent='归类（'+chosen.size+'）';
   save.disabled=!chosen.size||!target.value;
  };
  function rebuild(msg,created){
   const filter=root.querySelector('.vault-filters [name="series"]');
   const lookup=new Map(series.map(s=>[s.id,s.name]));
   for(const item of items){
    if(!lookup.has(item.seriesId))item.seriesId=null;
    item.seriesName=lookup.get(item.seriesId)||null;
   }
   const oldFilter=filter.value,oldTarget=target.value;
   const opts={'':'未分系列',...seriesMap(series)};
   filter.innerHTML=options({'':'全部系列',none:'未分系列',...seriesMap(series)},oldFilter);
   target.innerHTML=options({'':'选择目标系列',none:'未分系列',...seriesMap(series)},created||oldTarget);
   const editorHost=root.querySelector('.vault-edit'),editorSeries=editorHost.querySelector('[name="seriesId"]');
   const editing=editorHost.dataset.editing;
   const value=editing&&!lookup.has(editorSeries.value)?'':editorSeries.value;
   editorSeries.innerHTML=options(editing?opts:{auto:'自动识别',...opts},value);
   update();draw();status(msg);
  }
  root.querySelector('[data-series-manage]').onclick=()=>seriesManager(series,rebuild);
  toggle.onclick=()=>{
   panel.hidden=!panel.hidden;
   toggle.textContent=panel.hidden?'批量归类':'取消归类';
   chosen.clear();target.value='';update();draw();
  };
  grid.addEventListener('change',e=>{
   if(!e.target.matches('[data-choose]'))return;
   const id=e.target.closest('[data-item]').dataset.item;
   if(e.target.checked)chosen.add(id);else chosen.delete(id);
   update();
  });
  panel.querySelector('[data-all]').onclick=()=>{
   for(const box of grid.querySelectorAll('[data-choose]')){
    box.checked=true;chosen.add(box.closest('[data-item]').dataset.item);
   }
   update();
  };
  panel.querySelector('[data-clear]').onclick=()=>{
   chosen.clear();grid.querySelectorAll('[data-choose]').forEach(el=>el.checked=false);update();
  };
  target.onchange=update;
  save.onclick=async()=>{
   const itemIds=[...chosen],seriesId=target.value==='none'?null:target.value;
   if(!itemIds.length||!target.value||panel.inert)return;
   panel.inert=grid.inert=toggle.disabled=true;
   try{
    const res=await api(base+'collectibles/series/assign','PUT',{itemIds,seriesId});
    if(!root.isConnected)return;
    if(res.count!==itemIds.length)throw Error('部分藏品已变更，请刷新核对');
    const host=root.querySelector('.vault-edit'),editSeries=host.querySelector('[name="seriesId"]');
    for(const item of items)if(chosen.has(item.id)){
     if(item.id===host.dataset.editing&&editSeries.value===(item.seriesId||''))editSeries.value=seriesId||'';
     item.seriesId=seriesId;
    }
    chosen.clear();target.value='';
    rebuild('已归类 '+res.count+' 件藏品');
   }catch(err){status(err.message,true);}
   finally{panel.inert=grid.inert=toggle.disabled=false;}
  };
  update();
  return item=>panel.hidden?'':`<label class="vault-check"><input type="checkbox" data-choose ${chosen.has(item.id)?'checked':''}>选择</label>`;
 }
 function vaultPage(root,data,reload,listings) {
  const {items=[],series}=data,currency=coinName(data);
  root.innerHTML=`<div class="vault-layout"><section class="panel vault-edit"></section>
   <section class="panel vault-preview"><h3>三尺度实时巡检</h3>
    <div class="vault-controls">${select('背景','theme',themes)}<label class="vault-check"><input type="checkbox">动效关</label></div>
    <div class="vault-scenes" data-theme="xvx"></div>
   </section></div>
   <section class="panel"><div class="vault-head-row"><h3>收藏品库（${items.length}）</h3><div class="action-strip">
    ${series?'<button data-series-manage>管理系列</button><button data-series-batch>批量归类</button>':''}
    <button type="button" class="primary" data-batch-import aria-label="批量导入藏品包 (JSON)">批量导入<span>藏品包 (JSON)</span></button><input type="file" accept=".json,application/json" data-batch-file hidden></div></div>
    <form class="vault-filters"></form>
    ${series?`<div class="vault-series-bar" hidden><button data-all>全选当前</button><button data-clear>清空</button>
     <select aria-label="目标系列">${options({'':'选择目标系列',none:'未分系列',...seriesMap(series)})}</select>
     <button class="primary" data-apply>归类</button></div>`:''}
    <div class="vault-grid"></div></section>`;
  const scenes=root.querySelector('.vault-scenes');
  root.querySelector('[name="theme"]').addEventListener('change',e=>scenes.dataset.theme=e.target.value);
  root.querySelector('[type="checkbox"]').addEventListener('change',e=>scenes.classList.toggle('lowmotion',e.target.checked));
  const batchFile=root.querySelector('[data-batch-file]');
  root.querySelector('[data-batch-import]').addEventListener('click',()=>{batchFile.value='';batchFile.click();});
  batchFile.addEventListener('change',async()=>{
   const file=batchFile.files?.[0];
   if(!file)return;
   try{
    const pack=JSON.parse(await file.text());
    batchImportDialog(pack,items,reload,series);
   }catch(err){status('导入包 JSON 解析失败：'+err.message,true);}
  });
  editor(root,{},currency,reload,series);
  const grid=root.querySelector('.vault-grid');
  // A source tag isn't a listing. Multiple time slots may reference the same collectible.
  const shelf=new Map();
  function rememberListing(row){
   if(!row.active)return;
   if(!shelf.has(row.itemId))shelf.set(row.itemId,[]);
   shelf.get(row.itemId).push(row);
  }
  listings?.forEach(rememberListing);
  function listingState(id,now){
   const slots=shelf.get(id)||[];
   if(slots.some(r=>(r.startsAt==null||r.startsAt<=now)&&(r.endsAt==null||r.endsAt>=now)))return '已上架';
   return slots.some(r=>r.startsAt>now)?'待上架':'';
  }
  function setListingButton(btn,now){
   const label=listings?listingState(btn.dataset.list,now):'状态未知';
   btn.disabled=!!label;
   btn.textContent=label||'一键上架商店';
   btn.classList.toggle('is-listed',label==='已上架');
  }
  function listed(msg,listing){
   if(!root.isConnected)return;
   if(!listing){status('商品已保存，请刷新核对货架状态',true);return;}
   rememberListing(listing);
   const btn=grid.querySelector('[data-list="'+CSS.escape(listing.itemId)+'"]');
   if(btn)setListingButton(btn,Date.now());
   status(msg);
  }
  const choose=series?setupSeriesControls(root,items,series,()=>draw()):()=>'';
  const draw=filters(root,items,rows=>{
   grid.innerHTML=grouped(rows,i=>`<article data-item="${esc(i.id)}">${choose(i)}${caption(i)}
    <div class="action-strip"><button data-edit>编辑</button><button data-list="${esc(i.id)}" ${i.status==='archived'?'disabled':''}>一键上架商店</button>
    <button class="danger" data-remove>归档 / 删除</button></div></article>`,seriesHeading)||'暂无匹配的收藏品';
   const now=Date.now();
   grid.querySelectorAll('[data-list]:enabled').forEach(btn=>setListingButton(btn,now));
   hydrateTrophies(grid);
  },series);
  grid.addEventListener('click',e=>{
   const item=items.find(i=>i.id===e.target.closest('[data-item]')?.dataset.item);
   if(!item)return;
   if(e.target.matches('[data-edit]')){
    editor(root,item,currency,reload,series);
    root.querySelector('.vault-edit').scrollIntoView({block:'start'});
   }
   if(e.target.matches('[data-list]:enabled')){
    const now=Date.now();
    listingDialog(items.filter(i=>!listingState(i.id,now)),{itemId:item.id},currency,listed,true);
   }
   if(e.target.matches('[data-remove]'))remove('collectibles',item.id,item.name,reload);
  });
 }
 function shopPage(root,data,items,reload) {
  const currency=coinName(data),rows=data.listings||[];
  const lookup=r=>items.find(i=>i.id===r.itemId)||r.item||{name:r.itemId};
  const groups=seriesGroups(rows,lookup);
  const picker=groups.some(g=>g.id)?select('系列','shelfSeries',{'':'全部系列',...Object.fromEntries(groups.map(g=>[g.id||'none',g.name]))}):'';
  root.innerHTML=`<section class="panel"><div class="vault-head-row"><button class="primary" data-add>＋ 添加商品</button>${picker}</div><div data-shelf></div></section>`;
  const draw=()=>{
   const id=root.querySelector('[name="shelfSeries"]')?.value;
   const filtered=rows.filter(r=>!id||(lookup(r).seriesId||'none')===id);
   root.querySelector('[data-shelf]').innerHTML=filtered.length?table(['商品','售价 · '+currency,'库存','已售','上架时段','状态','操作'],[grouped(filtered,r=>`
   <tr data-listing="${esc(r.id)}"><td>${caption(lookup(r))}</td><td>${esc(r.price)}</td>
    <td>${r.stock==null||r.stock<0?'不限':esc(r.stock)}</td><td>${esc(r.soldCount??0)}</td>
    <td>${r.startsAt?esc(date(r.startsAt)):'即刻'}<small>至 ${r.endsAt?esc(date(r.endsAt)):'长期'}</small></td>
    <td><button data-toggle aria-pressed="${!!r.active}">${r.active?'已启用 · 下架':'已停用 · 上架'}</button></td>
    <td><button data-edit>编辑</button> <button class="danger" data-remove>删除</button></td></tr>`,
    (name,n)=>`<tr><th colspan="7">${name} · ${n} 件</th></tr>`,lookup)],'商店货架'):'<p class="empty">货架暂无商品</p>';
   hydrateTrophies(root);
  };
  root.querySelector('[name="shelfSeries"]')?.addEventListener('change',draw);
  draw();
  root.querySelector('[data-add]').addEventListener('click',()=>listingDialog(items,{},currency,reload));
  root.addEventListener('click',async e=>{
   const btn=e.target.closest('button');
   const row=rows.find(r=>r.id===btn?.closest('tr')?.dataset.listing);
   if(!row)return;
   const item=lookup(row);
   if(btn.matches('[data-edit]'))listingDialog(items,row,currency,reload);
   if(btn.matches('[data-remove]'))remove('shop',row.id,item.name,reload);
   if(btn.matches('[data-toggle]')){
    if(!row.active && item.sourceTag==='challenge_exclusive')return listingDialog(items,{...row,active:true},currency,reload);
    btn.disabled=true;
    try{
     await saveWithExclusiveConfirmation(path('shop',row.id),'PUT',{active:!row.active});
     await reload('货架状态已更新');
    }catch(err){btn.disabled=false;status(err.message,true);}
   }
  });
 }
 function currencyPage(root,data,reload) {
  const currency=coinName(data);
  const who=r=>`<b>${esc(r.displayName||r.username||r.userId)}</b><small>${esc(r.userId)}</small>`;
  const reasonLabels={daily_checkin:'每日签到 (daily_checkin)',daily_streak:'连续签到奖励 (daily_streak)',daily_sync:'每日同步 (daily_sync)',daily_chartle:'每日猜歌 (daily_chartle)',shop:'商店兑换 (shop)',challenge:'挑战课题 (challenge)',duplicate_refund:'重复藏品返还 (duplicate_refund)'};
  const fmtReason=v=>reasonLabels[v]||v||'—';
  const cs=data.checkinStats||{todayDayKey:'',todayCount:0,todayAwarded:0,totalCount:0,uniqueUsers:0,totalAwarded:0,rewardMin:0,rewardMax:0};
  const checkins=data.recentCheckins||[];
  root.innerHTML=`<div class="vault-layout">
   <section class="panel"><h3>货币设置</h3><form>${field('货币名称','currencyName',currency,'required')}
    ${errorBox}<button type="submit" class="primary">保存名称</button></form></section>
   <section class="panel"><h3>手动增减 · ${esc(currency)}</h3><form class="vault-fields">
    ${field('用户 ID','userId','','required')}${field('变动量（正数发放，负数扣除）','delta','','required type="number" step="1"')}
    ${field('原因','reason','','required')}${errorBox}<button type="submit" class="primary">确认调整</button></form></section>
   </div>
   <section class="panel" id="adminCheckinSummaryPanel"><h3>每日签到统计${cs.todayDayKey?' · '+esc(cs.todayDayKey)+' (UTC+8)':''}</h3>
    <div class="stats-grid">
     <article class="stat accent-emerald"><span>今日签到人数</span><b>${esc(cs.todayCount)}</b><small class="stat-sub107">今日发放 +${esc(cs.todayAwarded)} ${esc(currency)}</small></article>
     <article class="stat accent-cyan"><span>累计签到人次</span><b>${esc(cs.totalCount)}</b><small class="stat-sub107">参与用户 ${esc(cs.uniqueUsers)} 人</small></article>
     <article class="stat accent-amber"><span>累计签到发放</span><b>${esc(cs.totalAwarded)}</b><small class="stat-sub107">每次随机 ${esc(cs.rewardMin)}～${esc(cs.rewardMax)} ${esc(currency)}</small></article>
    </div>
    ${checkins.length?table(['流水号','签到日期 (UTC+8)','签到时间','用户','奖励'],checkins.map(r=>
     `<tr><td>${esc(r.id)}</td><td>${esc(r.dayKey||'—')}</td><td>${esc(date(r.createdAt))}</td><td>${who(r)}</td><td>+${esc(r.delta)} ${esc(currency)}</td></tr>`),'最近签到记录'):'<p class="empty">暂无每日签到记录</p>'}
   </section>
   <section class="panel"><h3>余额排行</h3>${table(['用户','余额'],(data.topBalances||[]).map(r=>`<tr><td>${who(r)}</td><td>${esc(r.balance)}</td></tr>`),'余额排行')}</section>
   <section class="panel"><h3>最近流水 · 只读</h3>${table(['流水号','时间','用户','变动','原因','关联 ID'],(data.recentLedger||[]).map(r=>
    `<tr><td>${esc(r.id)}</td><td>${esc(date(r.createdAt))}</td><td>${who(r)}</td><td>${r.delta>0?'+':''}${esc(r.delta)}</td>
     <td>${esc(fmtReason(r.reason||r.kind))}</td><td>${esc(r.refId||'—')}</td></tr>`),'最近流水')}</section>`;
  const [config,grant]=root.querySelectorAll('form');
  bindSave(config,async f=>{
   const currencyName=f.currencyName.value.trim();
   if(!currencyName)throw Error('请填写货币名称');
   await api(base+'currency/config','PUT',{currencyName});
   await reload('货币名称已更新');
  });
  bindSave(grant,async f=>{
   const userId=f.userId.value.trim(),delta=Number(f.delta.value),reason=f.reason.value.trim();
   if(!userId||!reason||!Number.isSafeInteger(delta)||!delta)throw Error('请输入用户 ID、非零整数和原因');
   await api(base+'currency/grant','POST',{userId,delta,reason});
   grant.reset();
   await reload('余额已调整');
  });
 }

 let tab='collectibles';
 async function viewTab(ticket,fresh) {
  if(!state.adminSession?.activityEconomy || ticket!==state.request || state.view!=='collectibles')return;
  const current=tab;
  const host=$('#content');
  host.innerHTML=`<div class="admin-subtabs106">${Object.entries(tabs).map(([k,v])=>
   `<button data-vault-tab="${k}" class="${k===current?'active':''}">${v}</button>`).join('')}<button data-refresh>刷新</button></div>
   <div class="vault-body">正在读取…</div>`;
  const root=host.querySelector('.vault-body');
  const reload=async msg=>{
   if(!root.isConnected)return;
   status(msg||'');
   await viewTab(ticket,true);
  };
  host.querySelectorAll('[data-vault-tab]').forEach(btn=>btn.addEventListener('click',()=>{
   tab=btn.dataset.vaultTab;
   reload();
  }));
  try{
   const get=kind=>api(base+kind,'GET',null,{fresh});
   const [data,vault,shop]=await Promise.all([get(current),current==='shop'?get('collectibles'):null,
    current==='collectibles'?get('shop').catch(()=>null):null]);
   if(ticket!==state.request||!root.isConnected)return;
   if(current==='collectibles'){
    if(!shop?.listings)status('货架读取失败，一键上架暂不可用，请刷新重试',true);
    vaultPage(root,data,reload,shop?.listings);
   }
   if(current==='shop')shopPage(root,data,vault.items||[],reload);
   if(current==='currency')currencyPage(root,data,reload);
  }catch(err){root.textContent='读取失败，请刷新重试。'+err.message;}
 }
 return {viewTab,picker,thumb,localTime};
})();
window.openVaultPickerDialog = adminVault.picker;
async function collectiblesAdminView(ticket,forceFresh=false) {
 await adminVault.viewTab(ticket,forceFresh);
}
