function openProfileCardMaker(options={}){
 if(!requireScores())return;
 if($('#profileCardMaker')?.open){if(typeof DialogStack!=='undefined')DialogStack.open($('#profileCardMaker'));return;}
 const owner=current.key,user=siteUser?.id||'guest',version=constantVersion,region=libraryRegion;
 const draftKey='chuni-profile-card:'+user+':'+owner;
 const defaultTheme=shareExportThemeSpec108(document.body.dataset.artTheme).id;
 const localSaved=read(draftKey,null);
 const cloudSaved=siteUser&&window.__dcCloudProfileCard236&&typeof window.__dcCloudProfileCard236==='object'?window.__dcCloudProfileCard236:null;
 const initialSaved=cloudSaved&&(!localSaved||(Number(cloudSaved.updatedAt)||0)>=(Number(localSaved.updatedAt)||0))?cloudSaved:(localSaved||{});
 let draft=readCardDesign(initialSaved,defaultTheme);
 const undo=[],redo=[];
 let committed=JSON.stringify(draft),selected=-1,frame=0,drag=null,assets=null,model=null;
 let themeAbort,themeError='',busyTheme=true,busyOutput=false,busyCloudSave=false;
 const lifetime=new AbortController(),images=new Map();
 const returnExport=options&&typeof options==='object'?options.returnExport||null:null;

 const dialog=insightDialog('profileCardMaker','制作名片'),body=dialog.querySelector('.insight-body');
 dialog.setAttribute('aria-labelledby','profileCardMakerTitle');
 dialog.querySelector('h2').id='profileCardMakerTitle';
 const optHtml=list=>list.map(([key,label])=>'<option value="'+esc(key)+'">'+esc(label)+'</option>').join('');
 const fonts=optHtml([['sans','无衬线'],['serif','衬线']]);
 const colors=optHtml(PROFILE_CARD_COLORS);
 const swatchesHTML=(attr)=>PROFILE_CARD_COLORS.map(([hex,name])=>
  '<button type="button" class="cm-swatch'+(hex===''?' is-auto':'')+'" '+attr+'="'+esc(hex)+'" title="'+esc(name)+'" aria-label="颜色 '+esc(name)+'"'+(hex?' style="--sw:'+hex+'"':'')+'>'+(hex===''?'自动':'')+'</button>'
 ).join('');
 const tintSwatchesHTML=PROFILE_CARD_SWATCHES.map(hex=>
  '<button type="button" class="cm-swatch" data-card-tint-swatch="'+hex+'" title="'+hex+'" aria-label="背景色 '+hex+'" style="--sw:'+hex+'"></button>'
 ).join('');
 const bgPillsHTML=PROFILE_CARD_BACKGROUNDS.map(([key,label])=>
  '<button type="button" class="cm-pill" data-card-bg-pill="'+key+'" aria-pressed="false">'+esc(label)+'</button>'
 ).join('');
 const applyTargetsHTML=PROFILE_CARD_APPLY_TARGETS236.map(([key,title,sub])=>
  '<label class="cm-apply-chip" data-apply-chip="'+esc(key)+'" title="'+esc(sub)+'">'+
   '<input type="checkbox" data-card-apply="'+esc(key)+'">'+
   '<span>'+esc(title)+'</span>'+
  '</label>'
 ).join('');
 const tabs=[
  ['background','背景'],
  ['name','昵称'],
  ['rating','Rating'],
  ['text','文字'],
  ['character','角色'],
  ['parts','配件']
 ];
 const initSize=cardCanvasSize236(draft.layout);

 body.innerHTML=
  '<div class="card-maker-layout" data-card-layout="'+esc(draft.layout)+'">'+
   '<section class="card-maker-preview" aria-label="名片预览">'+
    '<div class="card-maker-preview-head">'+
     '<div class="cm-stage-left">'+
      '<div class="cm-layout-switch" role="group" aria-label="名片画布比例">'+
       '<button type="button" class="cm-layout-btn" data-card-layout-btn="banner" aria-pressed="'+(draft.layout==='banner')+'">横幅</button>'+
       '<button type="button" class="cm-layout-btn" data-card-layout-btn="poster" aria-pressed="'+(draft.layout==='poster')+'">海报</button>'+
      '</div>'+
      '<span class="cm-dim-tag" data-card-dim>'+initSize.width+'×'+initSize.height+'</span>'+
     '</div>'+
     '<div class="cm-stage-right">'+
      '<span class="cm-sync-pill" data-card-sync-badge></span>'+
      '<span class="cm-count-pill" data-card-count hidden></span>'+
     '</div>'+
    '</div>'+
    '<div class="cm-stage-frame">'+
     '<div class="card-maker-stage"><canvas width="'+initSize.width+'" height="'+initSize.height+'" aria-label="名片图片预览"></canvas><div class="card-maker-layers"></div></div>'+
    '</div>'+
    '<div class="card-maker-preview-actions" role="toolbar" aria-label="画布历史与草稿">'+
     '<button type="button" class="btn small cm-tool-btn" data-card-undo title="撤销上一步">↶ 撤销</button>'+
     '<button type="button" class="btn small cm-tool-btn" data-card-redo title="重做下一步">↷ 重做</button>'+
     '<button type="button" class="btn small cm-tool-btn" data-card-reset title="清空自定义图层与修改">↺ 重置</button>'+
     '<button type="button" class="btn small cm-tool-btn" data-card-draft title="保存草稿到本地浏览器">存草稿</button>'+
    '</div>'+
   '</section>'+
   '<section class="card-maker-controls" aria-label="编辑名片">'+
    '<div class="card-maker-tabs" role="tablist" aria-label="素材和属性">'+tabs.map(([key,label])=>
     '<button type="button" class="btn small cm-tab-btn" data-card-tab="'+key+'" aria-pressed="'+(key==='background')+'"><span>'+label+'</span></button>'
    ).join('')+'</div>'+
    '<div class="cm-inspector-scroll">'+
     '<section class="card-maker-panel" data-card-panel="background">'+
      '<div class="cm-subblock">'+
       '<div class="cm-subhead"><span>底板与背景</span><select class="sr-only" data-card-setting="background" aria-label="背景样式">'+optHtml(PROFILE_CARD_BACKGROUNDS)+'</select></div>'+
       '<div class="cm-pill-grid" role="group" aria-label="快捷选择背景样式">'+bgPillsHTML+'</div>'+
      '</div>'+
      '<div class="cm-subblock card-maker-tint">'+
       '<div class="cm-subhead"><span>背景主色</span><label class="cm-color-chip"><input type="color" data-card-setting="tint" aria-label="背景颜色"><span>自选</span></label></div>'+
       '<div class="cm-swatch-row">'+tintSwatchesHTML+'</div>'+
      '</div>'+
      '<fieldset class="card-maker-themes"><legend>主题原画</legend><div>'+
       PROFILE_CARD_THEME_IDS.map(id=>'<button type="button" class="btn card-maker-theme" data-card-theme="'+id+'" aria-pressed="false"><strong>'+shareExportThemeSpec108(id).name+'</strong></button>').join('')+
      '</div></fieldset>'+
      '<label class="card-maker-check"><input type="checkbox" data-card-setting="details"><span><b>显示完整档案</b><small>关掉就是空白画布</small></span></label>'+
     '</section>'+
     '<section class="card-maker-panel" data-card-panel="name" hidden>'+
      '<div class="cm-subhead"><span>自定义昵称</span><button type="button" class="cm-link-btn" data-card-clear-name>恢复档案昵称</button></div>'+
      '<label class="card-maker-field"><span class="sr-only">昵称</span><input type="text" data-card-setting="name" maxlength="36" placeholder="留空则使用当前档案昵称" autocomplete="off"></label>'+
      '<div class="card-maker-fields"><label class="card-maker-field">字体<select data-card-setting="nameFont">'+fonts+'</select></label><label class="card-maker-field">颜色<select data-card-setting="nameColor">'+colors+'</select></label></div>'+
      '<div class="cm-swatch-row" role="group" aria-label="昵称颜色快捷选择">'+swatchesHTML('data-card-name-swatch')+'</div>'+
     '</section>'+
     '<section class="card-maker-panel" data-card-panel="rating" hidden>'+
      '<div class="cm-subhead"><span>自定义 Rating</span><button type="button" class="cm-link-btn" data-card-clear-rating>恢复档案 Rating</button></div>'+
      '<div class="cm-rating-row"><label class="card-maker-field"><span class="sr-only">Rating</span><input type="number" data-card-setting="rating" min="0" max="99.99" step="0.01" placeholder="留空使用档案 Rating"></label><span class="cm-tier-preview" data-card-tier-preview>—</span></div>'+
      '<p class="card-maker-hint">留空自动读取当前档案 Rating；导图仍采用真实成绩计算，仅独立名片显示此处自定义值。</p>'+
     '</section>'+
     '<section class="card-maker-panel" data-card-panel="text" hidden>'+
      '<label class="card-maker-field">文字内容<textarea data-card-signature maxlength="160" rows="2" placeholder="写下签名、推分宣言或机厅坐标（支持换行）"></textarea></label>'+
      '<div class="card-maker-fields"><label class="card-maker-field">字体<select data-card-text-font>'+fonts+'</select></label><label class="card-maker-field">颜色<select data-card-text-color>'+colors+'</select></label></div>'+
      '<div class="cm-swatch-row" role="group" aria-label="文字颜色快捷选择">'+swatchesHTML('data-card-text-swatch')+'</div>'+
      '<div class="card-maker-actions"><button type="button" class="btn gold" data-card-add-text>＋ 添加文字</button><button type="button" class="btn" data-card-edit-text disabled>更新选中文字</button></div>'+
     '</section>'+
     '<section class="card-maker-panel" data-card-panel="character" hidden>'+
      '<div class="cm-subhead"><span>怎么截取角色</span><select data-card-crop hidden><option value="full"></option><option value="portrait"></option></select></div>'+
      '<div class="cm-crop-cards" role="group" aria-label="快捷选择角色构图">'+
       '<button type="button" class="cm-crop-card" data-card-crop-card="full" aria-pressed="true"><b>全身</b><small>完整立绘</small></button>'+
       '<button type="button" class="cm-crop-card" data-card-crop-card="portrait" aria-pressed="false"><b>半身</b><small>只留上半身</small></button>'+
      '</div>'+
      '<button type="button" class="btn gold cm-full-btn" data-card-choose>＋ 从角色库选择并添加</button>'+
     '</section>'+
     '<section class="card-maker-panel" data-card-panel="parts" hidden>'+
      '<div class="card-maker-fields"><label class="card-maker-field">配件类别<select data-card-part-type>'+optHtml(Object.entries(PROFILE_CARD_PARTS).map(([key,p])=>[key,p.label]))+'</select></label>'+
      '<label class="card-maker-field">款式<select data-card-part-value></select></label></div>'+
      '<div class="cm-part-chips" data-card-part-chips role="group" aria-label="快捷款式选择"></div>'+
      '<button type="button" class="btn gold cm-full-btn" data-card-add-part>＋ 添加所选配件</button>'+
     '</section>'+
     '<section class="card-maker-selected" data-card-selected hidden>'+
      '<div class="cm-sel-head">'+
       '<label class="card-maker-field cm-layer-picker"><span>当前图层</span><select data-card-layer-select></select></label>'+
       '<button type="button" class="btn small cm-icon-btn" data-card-deselect title="取消选中" aria-label="取消选中">完成</button>'+
      '</div>'+
      '<div class="cm-depth-row" role="group" aria-label="图层前后位置">'+
       '<span class="cm-depth-label">放在</span>'+
       '<div class="cm-depth-seg">'+
        '<button type="button" class="cm-depth-btn" data-card-depth="front" aria-pressed="true">卡片上面</button>'+
        '<button type="button" class="cm-depth-btn" data-card-depth="back" aria-pressed="false">文字下面</button>'+
       '</div>'+
      '</div>'+
      '<p class="card-maker-hint">在卡片上拖动它；拖右下角的圆点，或用两根手指，缩放和旋转。</p>'+
      '<details class="cm-exact"><summary>精确调整</summary><div class="cm-transform-row">'+
       '<div class="card-maker-nudge" role="group" aria-label="微调位置">'+
        '<button type="button" class="btn small cm-nudge-up" aria-label="向上移动" data-card-x="0" data-card-y="-8">↑</button>'+
        '<button type="button" class="btn small cm-nudge-left" aria-label="向左移动" data-card-x="-8" data-card-y="0">←</button>'+
        '<button type="button" class="btn small cm-nudge-center" aria-label="水平居中" title="画布居中" data-card-center>◎</button>'+
        '<button type="button" class="btn small cm-nudge-right" aria-label="向右移动" data-card-x="8" data-card-y="0">→</button>'+
        '<button type="button" class="btn small cm-nudge-down" aria-label="向下移动" data-card-x="0" data-card-y="8">↓</button>'+
       '</div>'+
       '<div class="cm-sliders">'+
        '<label class="card-maker-field cm-slider-field"><span>缩放</span><output data-card-scale-label>100%</output><input type="range" data-card-scale min="25" max="400" value="100"></label>'+
        '<label class="card-maker-field cm-slider-field"><span>旋转</span><output data-card-angle-label>0°</output><input type="range" data-card-angle min="-180" max="180" value="0"></label>'+
       '</div>'+
      '</div></details>'+
      '<div class="card-maker-actions cm-layer-ops">'+
       '<button type="button" class="btn small" data-card-front title="移至最顶层">置顶</button>'+
       '<button type="button" class="btn small" data-card-up title="上移一层">上移</button>'+
       '<button type="button" class="btn small" data-card-down title="下移一层">下移</button>'+
       '<button type="button" class="btn small" data-card-back title="移至最底层">置底</button>'+
       '<button type="button" class="btn small" data-card-dup title="复制当前元素">复制</button>'+
       '<button type="button" class="btn small" data-card-transform-reset title="复位缩放与旋转">归零</button>'+
       '<button type="button" class="btn small cm-danger-btn" data-card-remove title="删除当前元素">删除</button>'+
      '</div>'+
     '</section>'+
    '</div>'+
   '</section>'+
   '<aside class="card-maker-apply-col" aria-label="应用到成绩导图与导出">'+
    '<section class="card-maker-apply-panel">'+
     '<div class="cm-apply-head">'+
      '<div class="cm-apply-title"><b>套用到导图</b><small>'+(siteUser?'网页和 QQ 出图都会用':'只在这台设备生效')+'</small></div>'+
      '<div class="cm-apply-quick"><button type="button" class="cm-link-btn" data-card-apply-all>全选</button><span aria-hidden="true">·</span><button type="button" class="cm-link-btn" data-card-apply-none>清空</button></div>'+
     '</div>'+
     '<div class="cm-apply-grid">'+applyTargetsHTML+'</div>'+
     '<p class="card-maker-status" role="status"></p>'+
     '<div class="cm-action-primary">'+
      '<button type="button" class="btn gold cm-apply-save-btn" data-card-apply-save>'+(siteUser?'保存并同步':'保存并应用')+'</button>'+
      '<button type="button" class="btn cm-save-btn" data-card-save disabled>下载 PNG</button>'+
     '</div>'+
     '<div class="cm-action-secondary">'+
      '<button type="button" class="btn small" data-card-retry hidden>重试素材</button>'+
      (returnExport?'<button type="button" class="btn small" data-card-apply-return>保存并返回导图</button>':'')+
      '<button type="button" class="btn small" data-card-standard>切换标准名片</button>'+
      '<button type="button" class="btn small" data-card-share aria-expanded="false" aria-controls="profileCardShare" disabled>分享</button>'+
     '</div>'+
     '<div class="card-maker-share" id="profileCardShare" hidden>'+
      '<div class="card-maker-actions"><button type="button" class="btn small" data-card-native>系统分享</button><button type="button" class="btn small" data-card-copy>复制图片</button>'+
       '<a class="btn small" href="https://x.com/intent/post?text=My%20DeepChuni%20card&amp;url=https%3A%2F%2Fdeepchuni.xyz" target="_blank" rel="noopener noreferrer">打开 X</a></div>'+
      '<p class="card-maker-hint">在 X 发帖时粘贴已复制的图片，或附上已保存的 PNG。</p>'+
     '</div>'+
    '</section>'+
   '</aside>'+
  '</div>';

 const get=selector=>body.querySelector(selector),all=selector=>[...body.querySelectorAll(selector)];
 const layoutRoot=get('.card-maker-layout');
 const canvas=get('canvas'),ctx=canvas.getContext('2d'),stage=get('.card-maker-stage'),handleHost=get('.card-maker-layers'),pointers=new Map();
 const backdropCanvas=document.createElement('canvas');
 const overlayCanvas=document.createElement('canvas');
 const status=get('.card-maker-status'),save=get('[data-card-save]'),share=get('[data-card-share]');
 if(!ctx){status.textContent='当前浏览器无法生成名片';return;}
 const syncCanvasDims=()=>{
  const sz=cardCanvasSize236(draft.layout);
  if(canvas.width!==sz.width||canvas.height!==sz.height){
   canvas.width=sz.width;canvas.height=sz.height;
  }
  if(backdropCanvas.width!==sz.width||backdropCanvas.height!==sz.height){
   backdropCanvas.width=sz.width;backdropCanvas.height=sz.height;
  }
  if(overlayCanvas.width!==sz.width||overlayCanvas.height!==sz.height){
   overlayCanvas.width=sz.width;overlayCanvas.height=sz.height;
  }
  layoutRoot.dataset.cardLayout=draft.layout;
  const dimEl=get('[data-card-dim]');
  if(dimEl)dimEl.textContent=sz.width+' × '+sz.height;
 };
 syncCanvasDims();

 const active=()=>dialog.open&&canvas.isConnected&&current?.key===owner&&(siteUser?.id||'guest')===user;
 const themeButtons=all('[data-card-theme]'),settings=all('[data-card-setting]');
 // A sticker may hang over the edge of the card; part of it always stays on the card.
 const place=(layer,x,y)=>{const [w,h]=cardLayerSize(layer);[layer.x,layer.y]=stickerWithin(x,y,w*layer.scale,h*layer.scale,layer.angle,canvas.width,canvas.height).map(v=>Math.round(v*10)/10);};
 const turnTo=(layer,scale,angle)=>{layer.scale=cardClamp(scale,1,.25,4);layer.angle=stickerAngle(angle);};
 const label=layer=>layer.kind==='character'?avatarLibraryName(layer.value):layer.kind==='part'?PROFILE_CARD_PARTS[layer.variant].label+' · '+layer.value:layer.value.replace(/\s+/g,' ').slice(0,28);
 const canAdd=()=>true;
 const store=()=>{
  if(!active())return false;
  draft.updatedAt=Date.now();
  try{localStorage.setItem(draftKey,JSON.stringify(draft));return true;}catch{return false;}
 };
 function updateSyncBadge(){
  const badge=get('[data-card-sync-badge]');
  if(!badge)return;
  const count=PROFILE_CARD_APPLY_TARGETS236.filter(([k])=>Boolean(draft.applyTo?.[k])).length;
  const cloudMatched=Boolean(siteUser&&window.__dcCloudProfileCard236&&Number(window.__dcCloudProfileCard236.updatedAt||0)>0);
  if(count>0){
   badge.textContent=(cloudMatched?'已同步 ':'已选 ')+count+' 项';
   badge.classList.add('is-active');
  }else{
   badge.textContent=siteUser?'未套用':'本地草稿';
   badge.classList.remove('is-active');
  }
 }
 function updateStatus(){
  const needed=draft.layers.flatMap(cardLayerURLs);
  const pending=needed.some(url=>images.get(url)===undefined);
  const failed=needed.some(url=>images.get(url)===null);
  status.textContent=themeError||(busyTheme?'正在加载名片…':pending?'正在加载素材…':failed?'部分素材加载失败，可重试或删除对应元素。':busyCloudSave?'正在同步云端名片…':busyOutput?'正在处理图片…':'');
  get('[data-card-retry]').hidden=!(themeError||failed);
  save.disabled=share.disabled=busyTheme||!assets||pending||failed||!!themeError||busyOutput;
  const applyBtn=get('[data-card-apply-save]');
  if(applyBtn)applyBtn.disabled=busyCloudSave;
  get('[data-card-add-text]').disabled=!canAdd();
  get('[data-card-add-part]').disabled=!canAdd();
  get('[data-card-choose]').disabled=!canAdd();
  const dup=get('[data-card-dup]');if(dup)dup.disabled=!canAdd()||selected<0;
  updateSyncBadge();
 }
 function paint(){
  frame=0;
  if(!assets||!model)return;
  syncCanvasDims();
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(backdropCanvas,0,0);
  const theme=shareExportThemeSpec108(draft.theme);
  const clipRadius=draft.layout==='banner'?24:0;
  const drawDepthGroup=want=>{
   const picked=draft.layers.filter(l=>(l.depth||'front')===want);
   if(!picked.length)return;
   ctx.save();
   if(clipRadius){shareCanvasRound(ctx,0,0,canvas.width,canvas.height,clipRadius);ctx.clip();}
   for(const layer of picked){
    drawCardLayer(ctx,layer,cardLayerURLs(layer).map(url=>images.get(url)),theme);
   }
   ctx.restore();
  };
  drawDepthGroup('back');
  ctx.drawImage(overlayCanvas,0,0);
  drawDepthGroup('front');
  draft.layers.forEach((layer,index)=>{
   const handle=handleHost.children[index];
   if(!handle)return;
   const [width,height]=cardLayerSize(layer);
   handle.style.left=(layer.x/canvas.width*100)+'%';
   handle.style.top=(layer.y/canvas.height*100)+'%';
   handle.style.width=(width*layer.scale/canvas.width*100)+'%';
   handle.style.height=(height*layer.scale/canvas.height*100)+'%';
   handle.style.transform='translate(-50%, -50%) rotate('+layer.angle+'deg)';
   handle.classList.toggle('is-selected',index===selected);
   handle.classList.toggle('is-back',layer.depth==='back');
  });
  const layer=draft.layers[selected],grips=handleHost.querySelectorAll('[data-card-grip]');
  grips.forEach(grip=>{grip.hidden=!layer;});
  if(!layer)return;
  const [width,height]=cardLayerSize(layer),k=handleHost.clientWidth/canvas.width;
  const at=stickerGrips(layer.x*k,layer.y*k,width*layer.scale*k,height*layer.scale*k,layer.angle,canvas.width*k,canvas.height*k,-4);
  grips.forEach(grip=>{const [left,top]=at[grip.dataset.cardGrip];grip.style.left=left+'px';grip.style.top=top+'px';});
 }
 const schedule=()=>{if(!frame)frame=requestAnimationFrame(paint);};
 const flushPaint=()=>{if(frame)cancelAnimationFrame(frame);paint();};
 function updateTierPreview(){
  const preview=get('[data-card-tier-preview]');
  if(!preview)return;
  const r=draft.rating??model?.rating??null;
  preview.textContent=Number.isFinite(r)?(fixed(r)+' · 【'+ratingLabel(r,model?.version??version)+'】'):'未定';
 }
 function refreshBackground(){
  syncCanvasDims();
  updateTierPreview();
  if(assets&&model){
   const bgCtx=backdropCanvas.getContext('2d');
   const ovCtx=overlayCanvas.getContext('2d');
   bgCtx.clearRect(0,0,backdropCanvas.width,backdropCanvas.height);
   ovCtx.clearRect(0,0,overlayCanvas.width,overlayCanvas.height);
   if(draft.layout==='banner'){
    drawCardCustomBackdrop236(bgCtx,draft,assets,0,0,backdropCanvas.width,backdropCanvas.height,24,{...model,theme:draft.theme});
    drawCardBannerDetails236(ovCtx,model,assets,draft);
   }else{
    drawCardBackdrop(backdropCanvas,draft,assets,model);
    drawCardProfile(ovCtx,model,assets,draft);
   }
  }
  schedule();
 }
 function ensureLayers(){
  for(const url of new Set(draft.layers.flatMap(cardLayerURLs))){
   if(images.has(url))continue;
   images.set(url,undefined);
   shareExportImage(url,8000,lifetime.signal).then(image=>{
    if(!active())return;
    images.set(url,image);updateStatus();schedule();
   });
  }
  updateStatus();
 }
 async function loadTheme(){
  themeAbort?.abort();
  const controller=new AbortController();themeAbort=controller;
  const theme=draft.theme;
  busyTheme=true;themeError='';updateStatus();
  try{
   if(!model){
    const cat=await fetchQueryCatalog(region,version);
    if(controller.signal.aborted||!active())return;
    model=shareExportModel('profile',true,{version,catalog:cat,independent:true,theme,customCard:null});
   }
   const loaded=await shareExportLoadAssets({...model,theme,kind:'card-maker',customCard:null},undefined,controller.signal);
   if(controller.signal.aborted||!active())return;
   assets=loaded;refreshBackground();
  }catch(error){
   if(!controller.signal.aborted&&active())themeError=error.message||'名片素材暂时无法读取';
  }finally{
   if(!controller.signal.aborted&&active()){busyTheme=false;updateStatus();}
  }
 }
 function updateHistory(){
  get('[data-card-undo]').disabled=!undo.length;
  get('[data-card-redo]').disabled=!redo.length;
 }
 function commit(){
  const next=JSON.stringify(draft);
  if(next!==committed){undo.push(committed);if(undo.length>30)undo.shift();redo.length=0;committed=next;store();}
  updateHistory();updateSyncBadge();
 }
 function syncVisualControls(){
  all('[data-card-layout-btn]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.cardLayoutBtn===draft.layout)));
  all('[data-card-bg-pill]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.cardBgPill===draft.background)));
  all('[data-card-tint-swatch]').forEach(btn=>btn.classList.toggle('is-active',btn.dataset.cardTintSwatch.toLowerCase()===String(draft.tint).toLowerCase()));
  all('[data-card-name-swatch]').forEach(btn=>btn.classList.toggle('is-active',btn.dataset.cardNameSwatch===draft.nameColor));
  const textCol=get('[data-card-text-color]')?.value??'';
  all('[data-card-text-swatch]').forEach(btn=>btn.classList.toggle('is-active',btn.dataset.cardTextSwatch===textCol));
  const crop=get('[data-card-crop]')?.value||'full';
  all('[data-card-crop-card]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.cardCropCard===crop)));
  all('[data-card-apply]').forEach(inp=>{
   const on=Boolean(draft.applyTo?.[inp.dataset.cardApply]);
   inp.checked=on;
   inp.closest('.cm-apply-chip')?.classList.toggle('is-on',on);
  });
  updateTierPreview();
  updateSyncBadge();
 }
 function refreshSettings(){
  for(const input of settings){
   const value=draft[input.dataset.cardSetting];
   if(input.type==='checkbox')input.checked=value;
   else input.value=value??'';
  }
  themeButtons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.cardTheme===draft.theme)));
  get('.card-maker-tint').hidden=draft.background==='theme'||draft.background==='board';
  syncVisualControls();
 }
 function updateLayerValues(){
  const layer=draft.layers[selected];
  if(!layer)return;
  get('[data-card-scale]').value=Math.round(layer.scale*100);
  get('[data-card-angle]').value=layer.angle;
  get('[data-card-scale-label]').value=Math.round(layer.scale*100)+'%';
  get('[data-card-angle-label]').value=layer.angle+'°';
  const depth=layer.depth==='back'?'back':'front';
  all('[data-card-depth]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.cardDepth===depth)));
 }
 function chooseLayer(index,loadText=false){
  selected=index;
  const layer=draft.layers[index];
  const pane=get('[data-card-selected]');
  pane.hidden=!layer;
  get('[data-card-layer-select]').value=String(index);
  get('[data-card-edit-text]').disabled=layer?.kind!=='text';
  if(layer){
   const atTop=index===draft.layers.length-1,atBottom=index===0;
   get('[data-card-front]').disabled=atTop;
   get('[data-card-up]').disabled=atTop;
   get('[data-card-down]').disabled=atBottom;
   get('[data-card-back]').disabled=atBottom;
   const dup=get('[data-card-dup]');if(dup)dup.disabled=!canAdd();
   if(loadText&&layer.kind==='text'){
    get('[data-card-signature]').value=layer.value;
    get('[data-card-text-font]').value=layer.font;
    get('[data-card-text-color]').value=layer.color;
    syncVisualControls();
   }
  }
  updateLayerValues();schedule();
 }
 function refreshLayers(index=selected){
  const select=get('[data-card-layer-select]');
  select.innerHTML=draft.layers.map((layer,i)=>'<option value="'+i+'">'+(i+1)+' · '+(layer.depth==='back'?'[文字下面] ':'')+esc(label(layer))+'</option>').join('');
  handleHost.innerHTML=draft.layers.map((layer,i)=>'<button type="button" class="card-maker-layer" data-card-index="'+i+'" data-card-layer="'+(layer.kind==='text'?'signature':layer.kind)+'" aria-label="'+esc(label(layer))+'，方向键移动，加减号缩放，方括号旋转，Delete 删除"></button>').join('')+
   '<span class="card-maker-grip" data-card-grip="turn" title="拖动来缩放和旋转" hidden></span><button type="button" class="card-maker-grip" data-card-grip="remove" aria-label="删除选中的图层" title="删除" hidden>×</button>';
  const count=get('[data-card-count]');count.textContent=draft.layers.length+' 个图层';count.hidden=!draft.layers.length;
  chooseLayer(index);
  ensureLayers();
 }
 function restore(history,opposite){
  if(!history.length)return;
  const oldTheme=draft.theme;
  opposite.push(JSON.stringify(draft));
  committed=history.pop();draft=readCardDesign(JSON.parse(committed),defaultTheme);
  syncCanvasDims();
  refreshSettings();refreshLayers(Math.min(selected,draft.layers.length-1));
  if(oldTheme===draft.theme)refreshBackground();else loadTheme();
  store();updateHistory();
 }
 function switchLayout(nextLayout){
  if(nextLayout!==draft.layout&&(nextLayout==='banner'||nextLayout==='poster')){
   const prevSize=cardCanvasSize236(draft.layout);
   const nextSize=cardCanvasSize236(nextLayout);
   draft.layout=nextLayout;
   if(nextLayout==='poster'&&draft.background==='board')draft.background='theme';
   draft.layers=draft.layers.map(l=>({
    ...l,
    x:Math.round((l.x/prevSize.width)*nextSize.width*10)/10,
    y:Math.round((l.y/prevSize.height)*nextSize.height*10)/10
   }));
   syncCanvasDims();
   for(const layer of draft.layers)place(layer,layer.x,layer.y);
   refreshSettings();refreshLayers(selected);refreshBackground();commit();
  }
 }
 function nextSpawnPoint(kind,variant){
  const sameCount=draft.layers.filter(l=>l.kind===kind&&(!variant||l.variant===variant)).length;
  if(draft.layout==='banner'){
   if(kind==='character'){
    const slots=[[1130,175],[520,175],[1460,180],[190,175]];
    const [bx,by]=slots[sameCount%slots.length];
    return {x:bx+(sameCount>=4?(sameCount%4)*22:0),y:by,scale:0.82};
   }
   if(kind==='text'){
    const slots=[[960,178],[960,242],[1120,108],[640,255]];
    const [bx,by]=slots[sameCount%slots.length];
    return {x:bx,y:by+(sameCount>=4?(sameCount%3)*14:0),scale:0.86};
   }
   const slots=[[1020,152],[1120,215],[920,215],[1220,152]];
   const [bx,by]=slots[sameCount%slots.length];
   return {x:bx,y:by,scale:0.85};
  }
  if(kind==='character'){
   const slots=[[1065,515],[865,525],[220,520],[1110,480]];
   const [bx,by]=slots[sameCount%slots.length];
   return {x:bx+(sameCount>=4?(sameCount%5)*18:0),y:by+(sameCount>=4?(sameCount%3)*16:0)};
  }
  if(kind==='text'){
   const slots=[[235,520],[255,595],[640,520],[235,455]];
   const [bx,by]=slots[sameCount%slots.length];
   return {x:bx+(sameCount>=4?(sameCount%5)*22:0),y:by+(sameCount>=4?(sameCount%3)*18:0)};
  }
  const partSlots={
   battle:[[505,468],[505,558],[680,468]],
   notes:[[505,578],[360,578],[680,578]],
   balloon:[[765,515],[440,515],[820,550]],
   class:[[765,468],[765,572],[440,468]]
  };
  const slots=partSlots[variant]||[[645,490],[645,585],[815,500]];
  const [bx,by]=slots[sameCount%slots.length];
  return {x:bx+(sameCount>=slots.length?(sameCount%5)*20:0),y:by+(sameCount>=slots.length?(sameCount%3)*16:0)};
 }
 function add(raw){
  if(!canAdd())return;
  const pt=Number.isFinite(raw.x)&&Number.isFinite(raw.y)?{x:raw.x,y:raw.y,scale:raw.scale}:nextSpawnPoint(raw.kind,raw.variant);
  const layer=normalizeCardLayer({...raw,x:pt.x,y:pt.y,scale:raw.scale??pt.scale??1},draft.layout);
  if(!layer)return;
  draft.layers.push(layer);refreshLayers(draft.layers.length-1);commit();
 }
 function move(dx,dy){
  const layer=draft.layers[selected];
  if(!layer)return;
  place(layer,layer.x+dx,layer.y+dy);
  schedule();commit();
 }

 async function saveAndSyncCloud(shouldReturn=false){
  if(!active()||busyCloudSave)return;
  commit();
  store();
  const enabledCount=PROFILE_CARD_APPLY_TARGETS236.filter(([k])=>Boolean(draft.applyTo?.[k])).length;
  if(siteUser){
   busyCloudSave=true;updateStatus();
   try{
    const res=await api('/api/account/profile-card',{method:'PUT',body:JSON.stringify({profileCard:draft})});
    if(res?.profileCard){
     window.__dcCloudProfileCard236=res.profileCard;
     draft.updatedAt=res.profileCard.updatedAt||Date.now();
     store();
    }
    toast(enabledCount>0?'已同步云端名片（网页导出 & QQ 机器人已生效）':'名片草稿已同步云端（暂未勾选套用导图）');
   }catch(err){
    toast('云端保存失败：'+(err?.message||'请稍后重试'));
    return;
   }finally{
    busyCloudSave=false;
    if(active())updateStatus();
   }
  }else{
   toast(enabledCount>0?'已保存到本机（网页导出立即生效，登录后可同步 QQ 机器人）':'已保存到本机草稿');
  }
  if(shouldReturn&&returnExport&&active()){
   dialog.close();
   if(typeof openShareExport==='function')openShareExport(returnExport.kind,returnExport.preset||{});
  }
 }

 const tabButtons=all('[data-card-tab]'),panels=all('[data-card-panel]');
 tabButtons.forEach(button=>button.onclick=()=>{
  tabButtons.forEach(tab=>tab.setAttribute('aria-pressed',String(tab===button)));
  panels.forEach(panel=>panel.hidden=panel.dataset.cardPanel!==button.dataset.cardTab);
  if(button.dataset.cardTab==='text'&&draft.layers[selected]?.kind==='text')chooseLayer(selected,true);
 });
 all('[data-card-layout-btn]').forEach(btn=>btn.onclick=()=>switchLayout(btn.dataset.cardLayoutBtn));
 for(const button of themeButtons)button.onclick=()=>{
  if(button.dataset.cardTheme===draft.theme&&draft.background==='theme')return;
  draft.background='theme';draft.theme=button.dataset.cardTheme;
  refreshSettings();commit();loadTheme();
 };
 all('[data-card-bg-pill]').forEach(btn=>btn.onclick=()=>{
  draft.background=btn.dataset.cardBgPill;
  refreshSettings();refreshBackground();commit();
 });
 all('[data-card-tint-swatch]').forEach(btn=>btn.onclick=()=>{
  draft.tint=btn.dataset.cardTintSwatch;
  if(draft.background==='theme'||draft.background==='board')draft.background='solid';
  refreshSettings();refreshBackground();commit();
 });
 all('[data-card-name-swatch]').forEach(btn=>btn.onclick=()=>{
  draft.nameColor=btn.dataset.cardNameSwatch;
  refreshSettings();refreshBackground();commit();
 });
 all('[data-card-text-swatch]').forEach(btn=>btn.onclick=()=>{
  get('[data-card-text-color]').value=btn.dataset.cardTextSwatch;
  syncVisualControls();
  const layer=draft.layers[selected];
  if(layer?.kind==='text'){layer.color=btn.dataset.cardTextSwatch;schedule();commit();}
 });
 get('[data-card-text-color]').onchange=syncVisualControls;
 get('[data-card-clear-name]').onclick=()=>{draft.name='';refreshSettings();refreshBackground();commit();};
 get('[data-card-clear-rating]').onclick=()=>{draft.rating=null;refreshSettings();refreshBackground();commit();};
 const applyCropChoice=val=>{
  get('[data-card-crop]').value=val;
  syncVisualControls();
  const layer=draft.layers[selected];
  if(layer?.kind==='character'&&layer.variant!==val){
   layer.variant=val;schedule();commit();
  }
 };
 all('[data-card-crop-card]').forEach(btn=>btn.onclick=()=>applyCropChoice(btn.dataset.cardCropCard));
 get('[data-card-crop]').onchange=e=>applyCropChoice(e.target.value);

 all('[data-card-apply]').forEach(inp=>{
  inp.onchange=()=>{
   draft.applyTo={...(draft.applyTo||{}),[inp.dataset.cardApply]:inp.checked};
   syncVisualControls();commit();
  };
 });
 get('[data-card-apply-all]').onclick=()=>{
  draft.applyTo={b50:true,level:true,op:true,versionTrophy:true,attendance:true};
  syncVisualControls();commit();
 };
 get('[data-card-apply-none]').onclick=()=>{
  draft.applyTo={b50:false,level:false,op:false,versionTrophy:false,attendance:false};
  syncVisualControls();commit();
 };
 get('[data-card-apply-save]').onclick=()=>saveAndSyncCloud(false);
 const retBtn=get('[data-card-apply-return]');
 if(retBtn)retBtn.onclick=()=>saveAndSyncCloud(true);

 for(const input of settings){
  const key=input.dataset.cardSetting;
  input.oninput=()=>{
   draft[key]=input.type==='checkbox'?input.checked:input.type==='number'?(Number.isFinite(input.valueAsNumber)?Math.round(cardClamp(input.valueAsNumber,0,0,99.99)*100)/100:null):input.value;
   if(key==='background')get('.card-maker-tint').hidden=draft.background==='theme'||draft.background==='board';
   syncVisualControls();
   refreshBackground();
  };
  input.onchange=()=>{commit();if(key==='rating')input.value=draft.rating??'';};
 }
 const textFields=()=>({
  value:get('[data-card-signature]').value.trim(),font:get('[data-card-text-font]').value,color:get('[data-card-text-color]').value
 });
 get('[data-card-add-text]').onclick=()=>{const fields=textFields();if(fields.value)add({kind:'text',...fields});else get('[data-card-signature]').focus();};
 get('[data-card-edit-text]').onclick=()=>{
  const layer=draft.layers[selected],fields=textFields();
  if(layer?.kind==='text'&&fields.value){Object.assign(layer,fields);place(layer,layer.x,layer.y);refreshLayers();commit();}
 };
 get('[data-card-choose]').onclick=()=>openAvatarLibrary('card',{onChoose:id=>{
  if(active())add({kind:'character',value:id,variant:get('[data-card-crop]').value});
 }});
 const partType=get('[data-card-part-type]'),partValue=get('[data-card-part-value]'),partChips=get('[data-card-part-chips]');
 const syncPartChips=()=>{
  partChips.querySelectorAll('[data-part-chip]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.partChip===partValue.value)));
 };
 const setPartOptions=()=>{
  const cat=partType.value,vals=PROFILE_CARD_PARTS[cat].values;
  partValue.innerHTML=optHtml(vals.map(value=>[value,value]));
  partChips.innerHTML=vals.map(v=>{
   const spec=typeof cardPartSpec==='function'?cardPartSpec(cat,v):null;
   const thumbs=spec?spec.ids.map((id,idx)=>'<img class="cm-part-img'+(spec.compositeClass?(idx===0?' is-base':' is-medal'):'')+'" src="/theme/'+esc(id)+'" alt="" loading="lazy" decoding="async">').join(''):'';
   return '<button type="button" class="cm-part-chip is-visual" data-part-chip="'+esc(v)+'" aria-pressed="'+(v===partValue.value)+'" title="'+esc(v)+'（双击直接添加）" aria-label="'+esc(v)+'"><span class="cm-part-thumb'+(spec?.compositeClass?' is-composite':'')+'">'+thumbs+'</span></button>';
  }).join('');
  partChips.querySelectorAll('[data-part-chip]').forEach(btn=>{
   btn.onclick=()=>{partValue.value=btn.dataset.partChip;syncPartChips();};
   btn.ondblclick=()=>{partValue.value=btn.dataset.partChip;syncPartChips();add({kind:'part',variant:partType.value,value:partValue.value});};
  });
 };
 partType.onchange=setPartOptions;
 partValue.onchange=syncPartChips;
 setPartOptions();
 get('[data-card-add-part]').onclick=()=>add({kind:'part',variant:partType.value,value:partValue.value});

 all('[data-card-depth]').forEach(btn=>btn.onclick=()=>{
  const layer=draft.layers[selected];
  if(!layer)return;
  layer.depth=btn.dataset.cardDepth==='back'?'back':'front';
  refreshLayers(selected);commit();
 });
 get('[data-card-deselect]').onclick=()=>chooseLayer(-1);
 get('[data-card-remove]').onclick=()=>{
  if(selected<0)return;
  draft.layers.splice(selected,1);refreshLayers(Math.min(selected,draft.layers.length-1));commit();
 };
 const reorder=index=>{
  if(selected<0||selected===index||index<0||index>=draft.layers.length)return;
  const [layer]=draft.layers.splice(selected,1);draft.layers.splice(index,0,layer);refreshLayers(index);commit();
 };
 get('[data-card-front]').onclick=()=>reorder(draft.layers.length-1);
 get('[data-card-up]').onclick=()=>reorder(selected+1);
 get('[data-card-down]').onclick=()=>reorder(selected-1);
 get('[data-card-back]').onclick=()=>reorder(0);
 get('[data-card-dup]').onclick=()=>{
  const layer=draft.layers[selected];
  if(!layer||!canAdd())return;
  const copy={...layer};place(copy,layer.x+28,layer.y+24);add(copy);
 };
 get('[data-card-center]').onclick=()=>{
  const layer=draft.layers[selected];if(!layer)return;
  layer.x=Math.round(canvas.width/2);schedule();commit();
 };
 get('[data-card-transform-reset]').onclick=()=>{
  const layer=draft.layers[selected];if(!layer)return;
  layer.scale=1;layer.angle=0;updateLayerValues();schedule();commit();
 };
 get('[data-card-layer-select]').onchange=e=>chooseLayer(Number(e.target.value),true);
 for(const [selector,key,divisor] of [['[data-card-scale]','scale',100],['[data-card-angle]','angle',1]]){
  const input=get(selector);
  input.oninput=()=>{const layer=draft.layers[selected];if(!layer)return;layer[key]=input.valueAsNumber/divisor;place(layer,layer.x,layer.y);updateLayerValues();schedule();};
  input.onchange=commit;
 }
 all('[data-card-x]').forEach(button=>button.onclick=()=>move(Number(button.dataset.cardX),Number(button.dataset.cardY)));
 // One finger moves a sticker. Its corner grip, or a second finger anywhere on the card, scales and turns it.
 const begin=()=>{const layer=draft.layers[drag.index];drag.from={points:[...pointers.values()],...layer};};
 const track=e=>{pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});stage.setPointerCapture(e.pointerId);begin();};
 stage.onpointerdown=e=>{
  if(drag){if(pointers.size===1&&!drag.turn&&e.pointerType==='touch'){e.preventDefault();track(e);}return;}
  const grip=e.target.closest('[data-card-grip]')?.dataset.cardGrip,handle=e.target.closest('[data-card-index]');
  if(grip==='remove')return;
  if(!handle&&!grip){if(selected>=0)chooseLayer(-1);return;}
  if(e.button!==0)return;
  if(handle)chooseLayer(Number(handle.dataset.cardIndex),true);
  drag={index:selected,turn:grip==='turn'};track(e);
 };
 stage.ondragstart=e=>e.preventDefault();// the browser's own drag and drop would cut the movement short
 stage.onpointermove=e=>{
  if(!drag||!pointers.has(e.pointerId))return;
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  const layer=draft.layers[drag.index],{from}=drag,rect=stage.getBoundingClientRect(),k=canvas.width/rect.width;
  if(!layer)return;
  const by=stickerGesture(from.points,[...pointers.values()],drag.turn?{x:rect.left+from.x/k,y:rect.top+from.y/k}:null);
  if(by.turned)turnTo(layer,from.scale*by.scale,from.angle+by.angle);
  place(layer,from.x+by.dx*k,from.y+by.dy*k);updateLayerValues();schedule();
 };
 stage.onlostpointercapture=e=>{
  if(!pointers.delete(e.pointerId)||!drag)return;
  if(pointers.size)begin();else{drag=null;commit();}
 };
 handleHost.onclick=e=>{if(e.target.closest('[data-card-grip=remove]'))get('[data-card-remove]').click();};
 stage.onkeydown=e=>{
  const handle=e.target.closest('[data-card-index]');
  if(!handle)return;
  if(e.key==='Enter'||e.key===' '){e.preventDefault();chooseLayer(Number(handle.dataset.cardIndex),true);return;}
  if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();chooseLayer(Number(handle.dataset.cardIndex));get('[data-card-remove]').click();return;}
  const steps={ArrowLeft:[-8,0],ArrowRight:[8,0],ArrowUp:[0,-8],ArrowDown:[0,8]};
  const size={'+':1.08,'=':1.08,'-':1/1.08}[e.key],turn={'[':-5,']':5}[e.key];
  if(size||turn){
   e.preventDefault();chooseLayer(Number(handle.dataset.cardIndex));
   const layer=draft.layers[selected];turnTo(layer,layer.scale*(size||1),layer.angle+(turn||0));place(layer,layer.x,layer.y);
   updateLayerValues();schedule();commit();return;
  }
  if(!Object.hasOwn(steps,e.key))return;
  e.preventDefault();chooseLayer(Number(handle.dataset.cardIndex));move(...steps[e.key]);
 };
 get('[data-card-undo]').onclick=()=>restore(undo,redo);
 get('[data-card-redo]').onclick=()=>restore(redo,undo);
 get('[data-card-reset]').onclick=()=>{
  const theme=draft.theme,keepLayout=draft.layout;
  draft=readCardDesign({layout:keepLayout},defaultTheme);
  syncCanvasDims();
  refreshSettings();refreshLayers(-1);commit();
  if(theme===draft.theme)refreshBackground();else loadTheme();
 };
 get('[data-card-draft]').onclick=()=>{commit();toast(store()?'草稿已保存到此浏览器':'浏览器无法保存草稿');};
 get('[data-card-retry]').onclick=()=>{
  for(const [key,image] of images)if(image===null)images.delete(key);
  ensureLayers();if(themeError)loadTheme();
 };
 get('[data-card-standard]').onclick=()=>{commit();openShareExport('profile',{theme:draft.theme});};
 const png=async()=>{
  const dataUrl=canvas.toDataURL('image/png'),idx=dataUrl.indexOf(',');
  if(idx<0)throw Error('无法生成 PNG');
  const raw=atob(dataUrl.slice(idx+1)),bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  return new Blob([bytes],{type:'image/png'});
 };
 const filename=()=>'DeepChuni_'+shareExportSafeFilename(draft.name.trim()||model.name)+'_名片.png';
 const output=async callback=>{
  if(!active()||save.disabled)return;
  busyOutput=true;updateStatus();
  try{flushPaint();await callback();}
  catch(error){if(active()&&error.name!=='AbortError')toast(error.message);}
  finally{busyOutput=false;if(active())updateStatus();}
 };
 save.onclick=()=>output(async()=>{
  if(typeof isWeChatOrQQBrowser127==='function'&&isWeChatOrQQBrowser127()){
   const dataUrl=typeof canvasToInAppDataUrl197==='function'?canvasToInAppDataUrl197(canvas):canvas.toDataURL('image/jpeg',0.92);
   if(!active())return;
   openWeChatLongPressOverlay127(dataUrl,filename());
   toast('请长按图片保存到相册');
   return;
  }
  const blob=await png();if(!active())return;
  const url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download=filename();document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),3000);toast('已保存名片 PNG');
 });
 share.onclick=()=>{
  const panel=get('#profileCardShare');panel.hidden=!panel.hidden;
  share.setAttribute('aria-expanded',String(!panel.hidden));
 };
 if(typeof DialogStack!=='undefined'){
  DialogStack.registerLayer(dialog,()=>{
   const panel=get('#profileCardShare');
   if(panel&&!panel.hidden){
    panel.hidden=true;
    share.setAttribute('aria-expanded','false');
    return true;
   }
   return false;
  });
 }
 const native=get('[data-card-native]'),copy=get('[data-card-copy]');
 native.hidden=typeof navigator.share!=='function';
 copy.hidden=typeof navigator.clipboard?.write!=='function'||typeof ClipboardItem!=='function';
 native.onclick=()=>output(async()=>{
  const file=new File([await png()],filename(),{type:'image/png'});
  if(!active())return;
  if(navigator.canShare&&!navigator.canShare({files:[file]}))throw Error('系统暂不支持分享图片，可复制或下载 PNG。');
  await navigator.share({files:[file],title:'DeepChuni 名片'});
 });
 copy.onclick=()=>output(async()=>{
  await navigator.clipboard.write([new ClipboardItem({'image/png':png()})]);toast('名片图片已复制');
 });
 const onMakerClose=()=>{
  if(dialog.open||(typeof DialogStack!=='undefined'&&DialogStack.isPromoting(dialog))){
   dialog.addEventListener('close',onMakerClose,{once:true});
   return;
  }
  lifetime.abort();themeAbort?.abort();
  if(frame)cancelAnimationFrame(frame);
  if(typeof releaseCanvasVram197==='function'){releaseCanvasVram197(backdropCanvas);releaseCanvasVram197(overlayCanvas);}
  else{backdropCanvas.width=0;backdropCanvas.height=0;overlayCanvas.width=0;overlayCanvas.height=0;}
 };
 dialog.addEventListener('close',onMakerClose,{once:true});
 refreshSettings();refreshLayers(draft.layers.length-1);updateHistory();loadTheme();
}
