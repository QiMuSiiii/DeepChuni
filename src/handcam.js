// 本地封面只保存样式。成绩、玩家资料、文案和本机媒体不进入模板或服务器。
const handcamButtons=(dict,attr,selected)=>Object.entries(dict).map(([id,name])=>
 '<button type="button" data-hc-'+attr+'="'+esc(id)+'" aria-pressed="'+(id===selected)+'">'+esc(name)+'</button>').join('');
const handcamOptions=(dict,value)=>Object.entries(dict).map(([id,name])=>
 '<option value="'+esc(id)+'"'+(id===value?' selected':'')+'>'+esc(name)+'</option>').join('');

function handcamSongDialog(onSelect){
 const dialog=insightDialog('handcamSongs','选择谱面'),body=dialog.querySelector('.insight-body');
 body.innerHTML='<input type="search" aria-label="搜索曲名或别名" placeholder="搜索曲名或别名" autocomplete="off"><div class="hc-results"></div>';
 const input=body.querySelector('input'),list=body.querySelector('.hc-results');
 let results=[],frame;
 const update=()=>{
  if(!dialog.open)return;
  results=handcamRows(input.value,60);
  list.innerHTML=results.map((r,i)=>'<button type="button" data-song="'+i+'"><img src="'+esc(handcamJacketUrl(handcamSource({row:r})))+'" width="46" height="46" loading="lazy" alt=""><span><strong>'+esc(r.title)+'</strong><small>'+esc(r.artist||'')+'</small></span><b style="--chart:'+COLORS[r.level_index]+'">'+esc(DIFF[r.level_index]+' '+(r.level||''))+'</b></button>').join('')||'<p>没有找到谱面</p>';
  list.scrollTop=0;
 };
 input.oninput=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(update);};
 list.onclick=e=>{
  const button=e.target.closest('[data-song]');
  if(!button)return;
  const row=results[button.dataset.song];
  dialog.close();onSelect(row);
 };
 dialog.addEventListener('close',()=>{cancelAnimationFrame(frame);list.onclick=null;input.oninput=null;},{once:true});
 update();input.focus();searchReady104().then(()=>{if(input.isConnected)update();});
}

function handcamCreateDraft(preset,ratio,theme,character){
 const background={arcade:'theme',limit:'theme',portrait:'theme',jacket:'blur',live:'blur',quiet:'solid'}[preset];
 return {preset,ratio,theme,character,background,layers:handcamLayout(preset,ratio),hasPlayer:!!current&&!current.empty,
  color:'#ffffff',ink:'#ffec7b',tint:'#231d41',format:'auto',outline:5,note:'',spoiler:false,artist:true,
  border:preset==='quiet'?0:7,shadow:preset!=='quiet',mirror:false,crop:1,focus:.1,zoom:1,pan:.5,panX:.5};
}

function handcamRestore(draft,saved){
 if(!saved||saved.preset!==draft.preset||saved.ratio!==draft.ratio)return;
 const number=(v,a,b,def)=>Number.isFinite(v)?Math.min(b,Math.max(a,v)):def;
 const {width,height}=handcamSizes[draft.ratio];
 for(const k of ['color','ink','tint'])if(/^#[\da-f]{6}$/i.test(saved[k]))draft[k]=saved[k];
 for(const k of ['mirror','artist','shadow','spoiler'])if(typeof saved[k]==='boolean')draft[k]=saved[k];
 for(const [k,min,max] of [['outline',0,14],['border',0,22],['crop',1,3],['focus',0,1]])draft[k]=number(saved[k],min,max,draft[k]);
 if(['auto','white','raw'].includes(saved.format))draft.format=saved.format;
 if(handcamIn(handcamBackgrounds,saved.background)&&saved.background!=='file')draft.background=saved.background;
 if(Array.isArray(saved.layers)&&saved.layers.length===draft.layers.length){
  const order=saved.layers.map(v=>v?.key);
  if(new Set(order).size!==order.length||!order.every(k=>handcamIn(handcamNames,k)))return;
  draft.layers.sort((a,b)=>order.indexOf(a.key)-order.indexOf(b.key));
  draft.layers.forEach((l,i)=>{
   const s=saved.layers[i];
   l.on=!!s.on;l.opacity=number(s.opacity,.1,1,1);l.angle=number(s.angle,-180,180,l.angle);l.scale=number(s.scale,.2,3,1);
   [l.x,l.y]=stickerWithin(number(s.x,-width,width*2,l.x),number(s.y,-height,height*2,l.y),l.w*l.scale,l.h*l.scale,l.angle,width,height);
  });
 }
}

window.openHandcamCover=function(options={}){
 const existing=document.getElementById('handcamCover');
 if(existing?.open){DialogStack.open(existing);return;}
 const prefKey='chuni-handcam:'+(siteUser?.id||'guest'),saved=read(prefKey,null);
 const defaultTheme=shareExportThemeSpec108(document.body.dataset.artTheme).id;
 let draft=handcamCreateDraft(handcamIn(handcamPresets,saved?.preset)?saved.preset:'arcade',
  handcamIn(handcamSizes,saved?.ratio)?saved.ratio:'16:9',PROFILE_CARD_THEME_IDS.includes(saved?.theme)?saved.theme:defaultTheme,
  handcamCharacterId(saved?.character)||handcamDefaultCharacter());
 handcamRestore(draft,saved);
 let origin=handcamSource(options),source={...origin,judges:{...origin.judges}};
 const dialog=insightDialog('handcamCover','手元封面'),body=dialog.querySelector('.insight-body');
 const get=s=>body.querySelector(s),lifetime=new AbortController(),{signal}=lifetime;
 const region=libraryRegion,version=constantVersion,owner=current?.key;
 let selected='jacket',tab='layout',frame=0,request=0,drag=null,loading=false,problem='',invalid='',saving=false;
 let assets={images:new Map()},profile=null,themeAssets,themeKey,controller;
 const imageCache=new Map(),pointers=new Map(),background=document.createElement('canvas');
 body.innerHTML=
  '<div class="hc-work">'+
   '<section class="hc-left">'+
    '<div class="hc-row"><div class="hc-seg" data-hc-ratios></div><small data-hc-size></small></div>'+
    '<div class="hc-preview"><div class="hc-stage"><canvas aria-label="手元封面预览"></canvas><span class="hc-outline" hidden></span></div></div>'+
    '<div class="hc-row hc-tools"><label><input type="checkbox" data-hc-spoiler>防剧透</label><button type="button" data-hc-reset>重置</button>'+
    '<button type="button" data-hc-export disabled>下载 PNG</button></div>'+
    '<div class="hc-row hc-state"><small role="status"></small><button type="button" data-hc-retry hidden>重试</button></div>'+
   '</section>'+
   '<section class="hc-right">'+
    '<button type="button" data-hc-song><span><strong></strong><small></small></span><b>换曲 ›</b></button>'+
    '<div class="hc-seg hc-tabs"></div><div class="hc-panel"></div>'+
   '</section></div>';
 const canvas=get('canvas'),ctx=canvas.getContext('2d'),stage=get('.hc-stage'),outline=get('.hc-outline'),panel=get('.hc-panel');
 const layer=key=>draft.layers.find(l=>l.key===key);
 const active=l=>handcamActive(l,draft,source);
 const alive=()=>!signal.aborted&&dialog.open&&current?.key===owner;
 const setStatus=()=>{
  const empty=!draft.layers.some(active)&&draft.background==='transparent';
  const warning=invalid||problem||(empty?'请显示至少一个图层':'');
  get('[data-hc-export]').disabled=loading||saving||!!warning;
  get('[data-hc-retry]').hidden=!problem;
  get('[role=status]').textContent=warning||(loading?'正在载入素材…':draft.spoiler?'已隐藏分数、评级、标记和判定':draft.preset==='live'&&!assets.file?'在「背景」里选择图片或视频取帧':'拖动图层调整位置，双指缩放和旋转');
 };
 function position(){
  const l=layer(selected);
  outline.hidden=tab!=='layers'||!active(l);
  if(outline.hidden)return;
  const {width:w,height:h}=canvas;
  Object.assign(outline.style,{left:100*l.x/w+'%',top:100*l.y/h+'%',width:100*l.w*l.scale/w+'%',height:100*l.h*l.scale/h+'%',transform:'translate(-50%,-50%) rotate('+l.angle+'deg)'});
 }
 function draw(){
  frame=0;
  ctx.clearRect(0,0,canvas.width,canvas.height);
  if(background.width===canvas.width)ctx.drawImage(background,0,0);
  for(const l of draft.layers)if(active(l))handcamDrawLayer(ctx,l,draft,source,assets);
  position();
 }
 function paint(){if(!frame)frame=requestAnimationFrame(draw);}
 function redrawBackground(){
  background.width=canvas.width;background.height=canvas.height;
  handcamBackdrop(background,draft,assets);paint();
 }
 function loadImage(url){
  if(!url)return Promise.resolve(null);
  if(!imageCache.has(url)){
   if(imageCache.size>=25)imageCache.delete(imageCache.keys().next().value);
   imageCache.set(url,shareExportImage(url,8000,signal).then(img=>{if(!img)imageCache.delete(url);return img;}));
  }
  return imageCache.get(url);
 }
 async function refresh(){
  const token=++request;
  controller?.abort();controller=new AbortController();
  const stop=controller.signal;
  loading=true;problem='';setStatus();
  const size=handcamSizes[draft.ratio];
  if(canvas.width!==size.width||canvas.height!==size.height){
   canvas.width=size.width;canvas.height=size.height;
  }
  stage.style.setProperty('--hc-ratio',size.width/size.height);
  get('[data-hc-size]').textContent=size.width+' × '+size.height;
  const visible=key=>active(layer(key)),theme=draft.theme,player=visible('player');
  const next={images:new Map(),file:assets.file},tasks=[];
  const add=(key,p)=>tasks.push(Promise.resolve(p).then(value=>{next[key]=value;}));
  const jacket=visible('jacket')||draft.background==='blur';
  if(jacket)add('jacket',loadImage(handcamJacketUrl(source)));
  if(visible('character'))add('character',assets.characterId===draft.character&&assets.character?assets.character:loadHandcamCharacter(draft.character,stop));
  if(visible('rank'))add('rank',loadImage('/asset/music_rank_'+encodeURIComponent(rankOf(source))));
  if(visible('lamp'))for(const id of [source.full_combo,source.full_chain])if(id)add(id,loadImage('/asset/music_icon_'+encodeURIComponent(id)));
  const loadTheme=async()=>{
   if(player&&!profile){
    const catalog=await fetchQueryCatalog(region,version);
    if(stop.aborted||!alive())return;
    profile=shareExportModel('profile',true,{version,region,catalog,independent:true,theme,customCard:null});
   }
   next.model=player?profile:null;
   if(draft.background!=='theme'&&!player)return;
   const key=theme+'-'+player;
   if(themeKey!==key||!themeAssets){
    const images=await shareExportLoadAssets({...next.model,version,theme,kind:'card-maker',customCard:null},undefined,stop);
    if(stop.aborted)return;
    themeAssets=images;themeKey=key;
   }
   next.images=themeAssets;
  };
  try{
   await Promise.all([...tasks,loadTheme()]);
   if(token!==request||!alive())return;
   next.characterId=draft.character;
   assets=next;
   if(jacket&&!assets.jacket)problem='曲绘读取失败，请重试或换曲';
   else if(visible('character')&&!assets.character)problem='立绘读取失败，请更换或隐藏';
   else if(draft.background==='theme'&&!assets.images.get('background'))problem='主题读取失败，请重试或更换背景';
   redrawBackground();
  }catch(error){
   if(token===request&&alive())problem='素材读取失败，请重试或更换图层';
  }finally{
   if(token===request&&alive()){loading=false;setStatus();if(!problem)previews();}
  }
 }
 const check=(key,label,value,disabled=false)=>'<label><input type="checkbox" data-opt="'+key+'"'+(value?' checked':'')+(disabled?' disabled':'')+'>'+label+'</label>';
 const range=(key,label,min,max,step,value)=>'<label class="hc-range">'+label+'<input type="range" data-range="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"><output>'+value+'</output></label>';
 const color=(key,label)=>'<label class="hc-color">'+label+'<input type="color" data-color="'+key+'" value="'+draft[key]+'"></label>';
 const select=(key,label,dict,value)=>'<label class="hc-field">'+label+'<select data-field="'+key+'">'+handcamOptions(dict,value)+'</select></label>';
 const button=(name,text)=>'<button type="button" data-action="'+name+'">'+text+'</button>';
 const fullCombos={'':'无标记',fullcombo:'FULL COMBO',alljustice:'ALL JUSTICE',alljusticecritical:'AJC'};
 const chains={'':'无',fullchain2:'金',fullchain:'铂',fullchainrainbow:'虹'};
 const sourceName=()=>({recent:'本次游玩',best:'个人最佳',manual:'手动填写',edit:'手动调整'})[source.kind];
 function head(){
  get('[data-hc-ratios]').innerHTML=handcamButtons({'16:9':'16:9','4:3':'4:3','9:16':'9:16'},'ratio',draft.ratio);
  get('[data-hc-song] strong').textContent=source.title||'选择谱面';
  get('[data-hc-song] small').textContent=DIFF[source.level_index]+' '+source.level+' · '+sourceName()+(isDemo(current)&&source.kind!=='manual'?'（演示）':'');
  get('[data-hc-spoiler]').checked=draft.spoiler;
 }
 function resultPanel(){
  const num=(k,title,value)=>'<label>'+title+'<input type="text" inputmode="numeric" autocomplete="off" data-count="'+k+'" maxlength="7" placeholder="—" value="'+(value??'')+'"></label>';
  return '<div class="hc-row hc-score">'+num('score','分数',source.score)+button('original','恢复成绩')+'</div>'+
   '<div class="hc-pair">'+select('full_combo','通关标记',fullCombos,source.full_combo||'')+select('full_chain','FULL CHAIN',chains,source.full_chain||'')+'</div>'+
   '<div class="hc-row">'+check('judges','显示判定',layer('judges').on)+'</div>'+
   '<div class="hc-counts">'+Object.entries(handcamJudgeLabels).map(([k,n])=>num(k,n,source.judges[k])).join('')+'</div>'+
   '<small>'+(origin.kind==='recent'?'只带入本次游玩的数据。':origin.kind==='best'?'个人最佳不合并其他场次的标记。':'未提供成绩，可手动补填。')+'空白判定不出图。</small>';
 }
 function layerPanel(){
  const l=layer(selected),blocked=draft.spoiler&&handcamSensitive.includes(selected);
  const info={lamp:'在「成绩」里选择通关标记',rank:'在「成绩」里填写分数',score:'在「成绩」里填写分数',judges:'在「成绩」里填写判定',player:'请先绑定数据源或导入成绩'};
  let extra='';
  switch(selected){
   case 'jacket':extra=range('border','白边',0,22,1,draft.border)+check('shadow','阴影',draft.shadow);break;
   case 'character':extra='<div class="hc-row">'+button('character','选择立绘')+button('clear','清除')+check('mirror','镜像',draft.mirror)+'</div>'+range('crop','裁切',1,3,.05,draft.crop)+range('focus','焦点',0,1,.01,draft.focus);break;
   case 'note':extra='<div class="hc-row"><input aria-label="自定义文字" data-note maxlength="48" placeholder="初见 / 首 AJ" value="'+esc(draft.note)+'">'+color('ink','颜色')+'</div>';break;
   case 'title':extra='<div class="hc-row">'+check('artist','显示曲师',draft.artist)+color('color','字色')+'</div>'+range('outline','描边',0,14,1,draft.outline);break;
   case 'score':extra=select('format','数字样式',{auto:'评级色',white:'纯白',raw:'无千分位'},draft.format);break;
  }
  return '<div class="hc-layer-list">'+handcamButtons(handcamNames,'layer',selected)+'</div>'+
   '<div class="hc-row">'+check('on','显示',l.on,blocked||selected==='player'&&!draft.hasPlayer)+button('down','下移')+button('up','上移')+button('home','复位')+'</div>'+
   (blocked?'<small>防剧透已隐藏此图层</small>':!active(l)&&info[selected]&&(l.on||selected==='player'&&!draft.hasPlayer)?'<small>'+info[selected]+'</small>':'')+
   extra+range('scale','大小',20,300,1,Math.round(l.scale*100))+range('angle','旋转',-180,180,1,Math.round(l.angle))+range('opacity','不透明度',10,100,1,Math.round(l.opacity*100));
 }
 function backgroundPanel(){
  return select('background','背景',handcamBackgrounds,draft.background)+
   (draft.background==='theme'?select('theme','游戏版本',Object.fromEntries(PROFILE_CARD_THEME_IDS.map(id=>[id,shareExportThemeSpec108(id).name])),draft.theme):'')+
   (draft.background==='solid'?color('tint','背景色'):'')+
   '<div class="hc-row">'+button('file','选择图片或视频取帧')+(assets.file?button('remove','移除'):'')+'</div>'+
   (draft.background==='file'?range('zoom','缩放',1,3,.05,draft.zoom)+range('panX','左右',0,1,.01,draft.panX)+range('pan','上下',0,1,.01,draft.pan):'')+
   '<small>本机图片和视频不会上传。透明背景可叠加到视频上。</small>';
 }
 // 小图使用同一套排版和绘制函数。这里只复用编辑器中的素材，不上传画布。
 let previewCharacter,previewCharacterId;
 async function previews(){
  if(tab!=='layout'||!alive()||loading)return;
  const token=request,id=draft.character||handcamDefaultCharacter();
  const buttons=[...panel.querySelectorAll('[data-hc-preset]')];
  if(!buttons.length)return;
  const jacket=assets.jacket||await loadImage(handcamJacketUrl(source));
  if(previewCharacterId!==id){
   previewCharacterId=id;
   previewCharacter=assets.character||loadImage(avatarURL({avatar:id}));
  }
  const character=await previewCharacter;
  if(token!==request||!buttons[0].isConnected||!alive())return;
  const images={...assets,jacket,character};
  for(const b of buttons){
   const d=handcamCreateDraft(b.dataset.hcPreset,'16:9',draft.theme,id);
   d.spoiler=draft.spoiler;
   if(draft.background==='file'&&assets.file)d.background='file';
   const c=b.querySelector('canvas')||document.createElement('canvas');
   c.setAttribute('aria-hidden','true');c.width=256;c.height=144;
   handcamBackdrop(c,d,images);
   const g=c.getContext('2d');g.scale(.2,.2);
   for(const l of d.layers)if(handcamActive(l,d,source))handcamDrawLayer(g,l,d,source,images);
   if(!c.parentNode)b.prepend(c);
  }
 }
 function showPanel(next=tab){
  tab=next;
  get('.hc-tabs').innerHTML=handcamButtons({layout:'模板',result:'成绩',layers:'图层',background:'背景'},'tab',tab);
  panel.innerHTML=tab==='layout'?'<div class="hc-presets">'+handcamButtons(handcamPresets,'preset',draft.preset)+'</div>'+
   '<div class="hc-row">'+button('remember','记住布局')+button('forget','恢复默认')+'</div><small>换曲沿用当前布局，记住后下次打开也能用。</small>':
   tab==='result'?resultPanel():tab==='layers'?layerPanel():backgroundPanel();
  panel.scrollTop=0;position();
  if(tab==='layout')previews();
  if(tab==='layers')for(const b of panel.querySelectorAll('[data-hc-layer]')){
   const visible=active(layer(b.dataset.hcLayer));
   b.classList.toggle('hc-hidden-layer',!visible);
   b.setAttribute('aria-label',b.textContent+(visible?'，已显示':'，未显示'));
  }
 }

 function resetSource(row){
  if(row)origin=handcamSource({row});
  source={...origin,judges:{...origin.judges}};invalid='';
  head();showPanel();refresh();
 }
 const layouts=new Map();
 function resetLayout(preset,ratio,reset=false,keepFile=false){
  const prev=draft;
  draft=handcamCreateDraft(preset,ratio,prev.theme,prev.character||handcamDefaultCharacter());
  draft.note=prev.note;draft.spoiler=prev.spoiler;
  if(!reset&&preset===prev.preset){
   // 每个比例记住自己的位置和大小，换比例时沿用可见性、顺序和透明度。
   layouts.set(prev.ratio,prev.layers);
   const layers=layouts.get(ratio)||draft.layers;
   draft={...prev,ratio,layers:prev.layers.map(l=>({...layers.find(a=>a.key===l.key),on:l.on,opacity:l.opacity}))};
  }else{
   layouts.clear();
   if(keepFile&&prev.background==='file'&&assets.file)draft.background='file';
   if(Object.values(source.judges).some(Number.isInteger)&&preset==='arcade')layer('judges').on=true;
  }
  head();showPanel();refresh();
 }
 function remember(){
  try{
   const {note,hasPlayer,...style}=draft;
   if(style.background==='file')style.background='blur';
   localStorage.setItem(prefKey,JSON.stringify(style));toast('已记住布局，本机素材需重新选择');
  }catch{toast('无法保存布局，请检查浏览器存储空间');}
 }
 function fit(l){
  [l.x,l.y]=stickerWithin(l.x,l.y,l.w*l.scale,l.h*l.scale,l.angle,canvas.width,canvas.height);
 }
 function chooseFile(){
  pickHandcamBackground(file=>{
   if(!alive())return;
   assets.file=file;draft.background='file';draft.pan=draft.panX=.5;draft.zoom=1;
   showPanel('background');refresh();
  });
 }
 function action(name){
  const l=layer(selected);
  if(name==='remember'){remember();return;}
  if(name==='forget'){
   try{localStorage.removeItem(prefKey);}catch{toast('无法清除已保存的布局');return;}
   resetLayout('arcade','16:9',true);toast('已清除保存的布局');return;
  }
  if(name==='original'){resetSource();return;}
  if(name==='file'){chooseFile();return;}
  if(name==='character'){
   pickHandcamCharacter(draft.character,id=>{
    if(!alive())return;
    draft.character=id;layer('character').on=!!id;showPanel();refresh();
   });return;
  }
  if(name==='remove'){
   assets.file=null;
   if(draft.background==='file')draft.background='theme';
  }else if(name==='clear'){draft.character='';l.on=false;}
  else if(name==='home'){
   const base=handcamLayout(draft.preset,draft.ratio).find(v=>v.key===selected);
   Object.assign(l,base,{on:l.on});
  }else if(name==='up'||name==='down'){
   const layers=draft.layers,i=layers.indexOf(l),step=name==='up'?1:-1;
   let j=i+step;
   while(layers[j]&&!active(layers[j]))j+=step;
   if(!layers[j]){toast(step>0?'已在最上层':'已在最下层');return;}
   layers.splice(i,1);layers.splice(j,0,l);
  }
  showPanel();refresh();
 }
 function updateResult(){
  const input=get('[data-count=score]'),raw=input.value.trim();
  const valid=/^\d{0,7}$/.test(raw)&&Number(raw)<=1010000;
  const score=valid&&raw!==''?Number(raw):null;
  invalid=valid?'':'分数需为 0 至 1,010,000 的整数';
  const combo=get('[data-field=full_combo]'),chain=get('[data-field=full_chain]');
  if(score!==source.score){
   combo.value=handcamCombo(score,null)||'';chain.value='';source.clear=null;
   for(const el of panel.querySelectorAll('[data-count]:not([data-count=score])'))el.value='';
  }
  source.kind='edit';source.score=score;
  source.full_combo=handcamCombo(score,combo.value);
  if(!invalid&&combo.value&&combo.value!==source.full_combo)invalid='标记与分数不符，请检查 AJ、FC 或 AJC';
  if(score===1010000){combo.value='alljusticecritical';invalid='';}
  source.full_chain=chain.value||null;
  for(const el of panel.querySelectorAll('[data-count]:not([data-count=score])')){
   const value=el.value.trim();
   if(!/^\d{0,7}$/.test(value))invalid='判定需为非负整数';
   source.judges[el.dataset.count]=/^\d+$/.test(value)?Number(value):null;
  }
  head();refresh();
 }
 function validatePanel(){
  if(!invalid)return true;
  toast(invalid);return false;
 }
 body.onclick=e=>{
  const b=e.target.closest('button');
  if(!b||!alive())return;
  const data=b.dataset;
  if('hcSong' in data){handcamSongDialog(resetSource);return;}
  if('hcRetry' in data){themeAssets=null;imageCache.clear();refresh();return;}
  if('hcExport' in data){download();return;}
  if(data.action==='original'){resetSource();return;}
  if(!validatePanel())return;
  if(data.hcTab)showPanel(data.hcTab);
  if(data.hcLayer){selected=data.hcLayer;showPanel();}
  if(data.hcPreset)resetLayout(data.hcPreset,draft.ratio,true,true);
  if(data.hcRatio&&draft.ratio!==data.hcRatio)resetLayout(draft.preset,data.hcRatio);
  if('hcReset' in data)resetLayout(draft.preset,draft.ratio,true);
  if(data.action)action(data.action);
 };
 body.oninput=e=>{
  const el=e.target,{count,range:k,color:colorKey}=el.dataset,l=layer(selected);
  if(count){updateResult();return;}
  if(el.hasAttribute('data-note')){
   draft.note=el.value;l.on=!!draft.note.trim();get('[data-opt=on]').checked=l.on;
   const b=get('[data-hc-layer=note]');
   b.classList.toggle('hc-hidden-layer',!l.on);b.setAttribute('aria-label',l.on?'文字，已显示':'文字，未显示');
   paint();setStatus();return;
  }
  if(k){
   const value=Number(el.value);el.nextElementSibling.value=value;
   if(k==='scale'||k==='opacity')l[k]=value/100;
   else if(k==='angle')l.angle=value;
   else draft[k]=value;
   fit(l);
   if(k==='zoom'||k==='pan'||k==='panX')redrawBackground();
   else paint();
  }
  if(colorKey){draft[colorKey]=el.value;if(colorKey==='tint')redrawBackground();else paint();}
 };
 body.onchange=e=>{
  const el=e.target,{opt,field}=el.dataset;
  if(el.hasAttribute('data-hc-spoiler')){draft.spoiler=el.checked;if(tab==='layers')showPanel();refresh();return;}
  if(opt){
   if(opt==='on'){
    const l=layer(selected);l.on=el.checked;
    if(selected==='character'&&l.on&&!draft.character)draft.character=handcamDefaultCharacter();
   }else if(opt==='judges')layer('judges').on=el.checked;
   else draft[opt]=el.checked;
   if(tab==='layers')showPanel();
   refresh();return;
  }
  if(!field)return;
  if(field==='full_combo'||field==='full_chain'){
   if(field==='full_combo'&&source.score===1010000&&el.value!=='alljusticecritical')toast('理论值对应 AJC，可在「图层」中隐藏标记');
   if(el.value)layer('lamp').on=true;
   updateResult();return;
  }
  if(field==='background'&&el.value==='file'&&!assets.file){el.value=draft.background;chooseFile();return;}
  draft[field]=el.value;showPanel();refresh();
 };
 function hit(x,y){
  return [...draft.layers].reverse().find(l=>{
   if(!active(l))return false;
   const r=l.angle*Math.PI/180,dx=x-l.x,dy=y-l.y;
   return Math.abs(dx*Math.cos(r)+dy*Math.sin(r))<=l.w*l.scale/2&&Math.abs(dy*Math.cos(r)-dx*Math.sin(r))<=l.h*l.scale/2;
  });
 }
 function start(){drag={...layer(selected),points:[...pointers.values()]};}
 stage.onpointerdown=e=>{
  if(e.button!==0||pointers.size>=2||!validatePanel())return;
  if(!drag){
   const rect=canvas.getBoundingClientRect(),l=hit((e.clientX-rect.left)*canvas.width/rect.width,(e.clientY-rect.top)*canvas.height/rect.height);
   if(!l)return;
   selected=l.key;showPanel('layers');
  }
  e.preventDefault();stage.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});start();
 };
 stage.onpointermove=e=>{
  if(!drag||!pointers.has(e.pointerId))return;
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  const delta=stickerGesture(drag.points,[...pointers.values()]),k=canvas.width/canvas.getBoundingClientRect().width,l=layer(drag.key);
  l.x=drag.x+delta.dx*k;l.y=drag.y+delta.dy*k;
  if(delta.turned){l.scale=cardClamp(drag.scale*delta.scale,1,.2,3);l.angle=stickerAngle(drag.angle+delta.angle);}
  fit(l);paint();
 };
 stage.onlostpointercapture=e=>{
  if(!pointers.delete(e.pointerId))return;
  if(pointers.size)start();else{drag=null;showPanel();}
 };
 async function download(){
  if(loading||saving||!alive()||get('[data-hc-export]').disabled)return;
  saving=true;setStatus();
  try{
   if(frame)cancelAnimationFrame(frame);
   draw();
   const filename=shareExportSafeFilename((source.title||'DeepChuni')+'_'+DIFF[source.level_index]+'_手元封面')+'.png';
   if(typeof isWeChatOrQQBrowser127==='function'&&isWeChatOrQQBrowser127()){
    openWeChatLongPressOverlay127(canvas.toDataURL('image/png'),filename);return;
   }
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
   if(!alive())return;
   if(!blob)throw Error();
   const link=document.createElement('a'),url=URL.createObjectURL(blob);
   link.href=url;link.download=filename;document.body.append(link);link.click();link.remove();
   setTimeout(()=>URL.revokeObjectURL(url),4000);
  }catch{toast('封面保存失败，请更换素材后重试');}
  finally{saving=false;if(alive())setStatus();}
 }
 const onClose=()=>{
  if(dialog.open||DialogStack.isPromoting(dialog))return;
  dialog.removeEventListener('close',onClose);
  controller?.abort();lifetime.abort();cancelAnimationFrame(frame);imageCache.clear();
  canvas.width=background.width=0;
  body.onclick=body.oninput=body.onchange=null;body.replaceChildren();
 };
 dialog.addEventListener('close',onClose);
 if(!saved&&Object.values(source.judges).some(Number.isInteger))layer('judges').on=true;
 head();showPanel();refresh();
};
