const PROFILE_CARD_BANNER_SIZE={width:1600,height:360};
const PROFILE_CARD_POSTER_SIZE={width:1280,height:720};
const PROFILE_CARD_SIZE=PROFILE_CARD_BANNER_SIZE;
const PROFILE_CARD_LIMIT=Infinity;
const PROFILE_CARD_THEME_IDS=['xvx','mate','luminous','sun','new','paradiselost','crystal','amazon','star','air','origin','mystery'];
const PROFILE_CARD_COLORS=[
 ['','默认'],['#171827','黑'],['#ffffff','白'],['#d42444','红'],
 ['#efb624','黄'],['#2970d5','蓝'],['#18a172','绿']
];
const PROFILE_CARD_SWATCHES=['#5551a8','#1e2a4a','#0f766e','#2563eb','#be185d','#d97706','#141923','#f4f6fb'];
const PROFILE_CARD_BACKGROUNDS=[['board','沿用底板'],['theme','主题原画'],['solid','纯色'],['grid','方格'],['stripe','斜纹'],['halo','光晕'],['split','双色']];
const PROFILE_CARD_APPLY_TARGETS236=[
 ['b50','分表 / B50','网页分表 & QQ b50 / fb'],
 ['level','分数列表','网页分数列表 & QQ fs'],
 ['op','我的 OP','总览 / 分类 OP & QQ op'],
 ['versionTrophy','版本称号进度','版本称号导图 & QQ 称号'],
 ['attendance','出勤战报','成长记录 / 打卡战报海报']
];
function cardCanvasSize236(layout){
 return layout==='poster'?PROFILE_CARD_POSTER_SIZE:PROFILE_CARD_BANNER_SIZE;
}

// Strictly official SEGA assets from https://chunithm.sega.jp/profile-maker/card/
const PROFILE_CARD_PART_ASSETS={
 notes:{
  'TAP':{ids:['pm-note-01'],size:[204,60]},
  'EX TAP':{ids:['pm-note-02'],size:[204,80]},
  'EX TAP 闪光':{ids:['pm-note-03'],size:[210,161]},
  'HOLD':{ids:['pm-note-04'],size:[176,170]},
  'SLIDE':{ids:['pm-note-05'],size:[176,168]},
  'SLIDE 宽':{ids:['pm-note-06'],size:[220,128]},
  'FLICK':{ids:['pm-note-13'],size:[204,58]},
  'AIR':{ids:['pm-note-07'],size:[132,146]},
  'AIR ↓':{ids:['pm-note-08'],size:[132,146]},
  'AIR-HOLD 直':{ids:['pm-note-09'],size:[86,188]},
  'AIR-HOLD 斜':{ids:['pm-note-10'],size:[132,172]},
  'AIR-ACTION':{ids:['pm-note-11'],size:[148,155]},
  'AIR 连打':{ids:['pm-note-12'],size:[166,150]},
  'DAMAGE':{ids:['pm-note-14'],size:[216,91]}
 },
 battle:{
  'D1':{ids:['pm-battle-d1'],size:[196,93]},
  'D2':{ids:['pm-battle-d2'],size:[196,93]},
  'D3':{ids:['pm-battle-d3'],size:[196,93]},
  'C1':{ids:['pm-battle-c1'],size:[196,93]},
  'C2':{ids:['pm-battle-c2'],size:[196,93]},
  'C3':{ids:['pm-battle-c3'],size:[196,93]},
  'B1':{ids:['pm-battle-b1'],size:[196,93]},
  'B2':{ids:['pm-battle-b2'],size:[196,93]},
  'B3':{ids:['pm-battle-b3'],size:[196,93]},
  'A1':{ids:['pm-battle-a1'],size:[196,93]},
  'A2':{ids:['pm-battle-a2'],size:[196,93]},
  'A3':{ids:['pm-battle-a3'],size:[196,93]},
  'S1':{ids:['pm-battle-s1'],size:[196,93]},
  'S2':{ids:['pm-battle-s2'],size:[196,93]},
  'S3':{ids:['pm-battle-s3'],size:[196,93]},
  'SS1':{ids:['pm-battle-ss1'],size:[196,93]},
  'SS2':{ids:['pm-battle-ss2'],size:[196,93]},
  'SS3':{ids:['pm-battle-ss3'],size:[196,93]},
  '燦1':{ids:['pm-battle-sun1'],size:[196,92]},
  '燦2':{ids:['pm-battle-sun2'],size:[196,92]},
  '燦3':{ids:['pm-battle-sun3'],size:[196,92]},
  '煌1':{ids:['pm-battle-luminous1'],size:[196,92]},
  '煌2':{ids:['pm-battle-luminous2'],size:[196,92]},
  '煌3':{ids:['pm-battle-luminous3'],size:[196,92]},
  '想1':{ids:['pm-battle-verse1'],size:[198,95]},
  '想2':{ids:['pm-battle-verse2'],size:[198,95]},
  '想3':{ids:['pm-battle-verse3'],size:[198,95]},
  '魂 NEW':{ids:['pm-battle-elite_new'],size:[214,128]},
  '魂 SUN':{ids:['pm-battle-elite_sun'],size:[214,128]},
  '魂 LUMINOUS':{ids:['pm-battle-elite_luminous'],size:[214,124]},
  '魂 VERSE':{ids:['pm-battle-elite_verse'],size:[220,128]}
 },
 class:{
  'Ⅰ':{ids:['pm-class-base-1','pm-class-medal-1'],size:[220,108],compositeClass:true},
  'Ⅱ':{ids:['pm-class-base-2','pm-class-medal-2'],size:[220,108],compositeClass:true},
  'Ⅲ':{ids:['pm-class-base-3','pm-class-medal-3'],size:[220,108],compositeClass:true},
  'Ⅳ':{ids:['pm-class-base-4','pm-class-medal-4'],size:[220,108],compositeClass:true},
  'Ⅴ':{ids:['pm-class-base-5','pm-class-medal-5'],size:[220,108],compositeClass:true},
  '∞':{ids:['pm-class-base-6','pm-class-medal-6'],size:[220,108],compositeClass:true},
  '缎带 Ⅰ':{ids:['pm-class-base-1'],size:[220,62]},
  '缎带 Ⅱ':{ids:['pm-class-base-2'],size:[220,62]},
  '缎带 Ⅲ':{ids:['pm-class-base-3'],size:[220,62]},
  '缎带 Ⅳ':{ids:['pm-class-base-4'],size:[220,62]},
  '缎带 Ⅴ':{ids:['pm-class-base-5'],size:[220,62]},
  '缎带 ∞':{ids:['pm-class-base-6'],size:[220,62]},
  '徽章 Ⅰ':{ids:['pm-class-medal-1'],size:[112,132]},
  '徽章 Ⅱ':{ids:['pm-class-medal-2'],size:[128,128]},
  '徽章 Ⅲ':{ids:['pm-class-medal-3'],size:[116,133]},
  '徽章 Ⅳ':{ids:['pm-class-medal-4'],size:[142,128]},
  '徽章 Ⅴ':{ids:['pm-class-medal-5'],size:[156,112]},
  '徽章 ∞':{ids:['pm-class-medal-6'],size:[160,122]}
 },
 balloon:{
  '圆角':{ids:['pm-balloon-011-balloon01'],size:[260,99]},
  '椭圆':{ids:['pm-balloon-001-balloon-normal-toleft'],size:[240,178]},
  '椭圆→':{ids:['pm-balloon-002-balloon-normal-toright'],size:[240,178]},
  '长椭圆←':{ids:['pm-balloon-003-balloon-normal-long-toleft'],size:[290,118]},
  '长椭圆→':{ids:['pm-balloon-004-balloon-normal-long-toright'],size:[290,118]},
  '星芒':{ids:['pm-balloon-005-balloon-giza'],size:[248,174]},
  '锯齿←':{ids:['pm-balloon-006-balloon-giza2-toleft'],size:[256,146]},
  '锯齿→':{ids:['pm-balloon-007-balloon-giza2-toright'],size:[256,146]},
  '方框←':{ids:['pm-balloon-008-balloon-block-toleft'],size:[254,120]},
  '方框→':{ids:['pm-balloon-009-balloon-block-toright'],size:[254,120]},
  '思考':{ids:['pm-balloon-010-balloon-cloud-toleft'],size:[238,184]},
  '思考→':{ids:['pm-balloon-009-balloon-cloud-toright'],size:[238,184]},
  '尖刺':{ids:['pm-balloon-012-balloon02'],size:[248,174]},
  '竖椭圆':{ids:['pm-balloon-013-balloon03'],size:[164,224]},
  '消息栏':{ids:['pm-balloon-014-message-window'],size:[312,80]},
  '选择条':{ids:['pm-balloon-015-select-bg'],size:[290,38]},
  '白竖框':{ids:['pm-balloon-016-white-window'],size:[136,226]},
  '黑框宽':{ids:['pm-balloon-017-window-black01'],size:[340,46]},
  '黑框小':{ids:['pm-balloon-018-window-black02'],size:[220,127]},
  '黑框中':{ids:['pm-balloon-019-window-black03'],size:[300,85]}
 }
};
const PROFILE_CARD_PARTS={
 battle:{label:'对战段位',size:[196,93],values:Object.keys(PROFILE_CARD_PART_ASSETS.battle)},
 class:{label:'段位徽标',size:[220,108],values:Object.keys(PROFILE_CARD_PART_ASSETS.class)},
 notes:{label:'音符贴纸',size:[186,120],values:Object.keys(PROFILE_CARD_PART_ASSETS.notes)},
 balloon:{label:'对话气泡',size:[252,150],values:Object.keys(PROFILE_CARD_PART_ASSETS.balloon)}
};
const LEGACY_BATTLE_ALIASES126={SSS1:'想1',SSS2:'想2',SSS3:'想3'};

function cardClamp(value,fallback,min,max){
 return Math.min(max,Math.max(min,Number.isFinite(value)?value:fallback));
}

function normalizeCardLayer(raw,layout='banner'){
 if(!raw||!['text','character','part'].includes(raw.kind))return null;
 const kind=raw.kind;
 let value=typeof raw.value==='string'?raw.value.trim().slice(0,160):'';
 const variant=kind==='part'?raw.variant:raw.variant==='portrait'?'portrait':'full';
 if(kind==='part'&&variant==='battle'&&Object.hasOwn(LEGACY_BATTLE_ALIASES126,value))value=LEGACY_BATTLE_ALIASES126[value];
 if(!value||kind==='character'&&!/^[\w-]{1,100}$/.test(value))return null;
 if(kind==='part'&&!Object.hasOwn(PROFILE_CARD_PARTS,variant))return null;
 if(kind==='part'&&!PROFILE_CARD_PARTS[variant].values.includes(value))return null;
 const size=cardCanvasSize236(layout);
 return {
  kind,value,variant,font:raw.font==='serif'?'serif':'sans',
  color:PROFILE_CARD_COLORS.some(([hex])=>hex===raw.color)?raw.color:'',
  x:cardClamp(raw.x,size.width/2,-size.width,2*size.width),y:cardClamp(raw.y,size.height/2,-size.height,2*size.height),
  scale:cardClamp(raw.scale,1,.25,4),angle:cardClamp(raw.angle,0,-180,180),
  depth:raw.depth==='back'?'back':'front'
 };
}

function readCardDesign(saved,theme){
 const legacy=[];
 if(typeof saved?.signature==='string'&&saved.signature.trim()){
  const pos=saved.positions?.signature;
  legacy.push({kind:'text',value:saved.signature,x:(pos?.x??92)+323,y:(pos?.y??481)+66});
 }
 if(saved?.character){
  const pos=saved.positions?.character;
  legacy.push({kind:'character',value:saved.character,x:(pos?.x??922)+120,y:(pos?.y??426)+120});
 }
 const rawLayers=Array.isArray(saved?.layers)?saved.layers:legacy;
 const hasLegacyPoster=Boolean(saved&&!saved.layout&&rawLayers.length);
 const layout=saved?.layout==='poster'?'poster':saved?.layout==='banner'?'banner':(hasLegacyPoster?'poster':'banner');
 const rawApply=saved?.applyTo&&typeof saved.applyTo==='object'?saved.applyTo:{};
 const defaultBg=layout==='poster'?'theme':'board';
 return {
  v:236,
  layout,
  theme:PROFILE_CARD_THEME_IDS.includes(saved?.theme)?saved.theme:theme,
  background:PROFILE_CARD_BACKGROUNDS.some(([id])=>id===saved?.background)?saved.background:defaultBg,
  tint:/^#[a-f0-9]{6}$/i.test(saved?.tint||'')?saved.tint:'#5551a8',
  name:typeof saved?.name==='string'?saved.name.slice(0,36):'',
  nameFont:saved?.nameFont==='serif'?'serif':'sans',
  nameColor:PROFILE_CARD_COLORS.some(([hex])=>hex===saved?.nameColor)?saved.nameColor:'',
  rating:saved?.rating!=null&&saved?.rating!==''&&Number.isFinite(Number(saved.rating))?cardClamp(Number(saved.rating),0,0,99.99):null,
  details:saved?.details!==false,
  applyTo:{
   b50:Boolean(rawApply.b50),
   level:Boolean(rawApply.level),
   op:Boolean(rawApply.op),
   versionTrophy:Boolean(rawApply.versionTrophy),
   attendance:Boolean(rawApply.attendance)
  },
  layers:rawLayers.map(l=>normalizeCardLayer(l,layout)).filter(Boolean),
  updatedAt:Number(saved?.updatedAt)||0
 };
}

function cardTintIsDark236(hex){
 const m=/^#([a-f0-9]{2})([a-f0-9]{2})([a-f0-9]{2})$/i.exec(String(hex||''));
 if(!m)return true;
 const r=parseInt(m[1],16),g=parseInt(m[2],16),b=parseInt(m[3],16);
 return (0.299*r+0.587*g+0.114*b)<156;
}

function cardGetActiveSavedDesign236(){
 const fallbackTheme=typeof document!=='undefined'&&document.body?.dataset?.artTheme?shareExportThemeSpec108(document.body.dataset.artTheme).id:'xvx';
 if(typeof current==='object'&&current?.profileCard&&typeof current.profileCard==='object'){
  return readCardDesign(current.profileCard,fallbackTheme);
 }
 if(typeof window!=='undefined'&&window.__dcCloudProfileCard236&&typeof window.__dcCloudProfileCard236==='object'){
  return readCardDesign(window.__dcCloudProfileCard236,fallbackTheme);
 }
 if(typeof read==='function'&&typeof current==='object'&&current?.key){
  const uid=typeof siteUser==='object'&&siteUser?.id?siteUser.id:'guest';
  const local=read('chuni-profile-card:'+uid+':'+current.key,null);
  if(local&&typeof local==='object')return readCardDesign(local,fallbackTheme);
 }
 return null;
}

function resolveExportCustomCard236(targetKind,explicitOption){
 if(explicitOption===null||explicitOption===false)return null;
 const fallbackTheme=typeof document!=='undefined'&&document.body?.dataset?.artTheme?shareExportThemeSpec108(document.body.dataset.artTheme).id:'xvx';
 if(explicitOption&&typeof explicitOption==='object')return readCardDesign(explicitOption,fallbackTheme);
 const saved=cardGetActiveSavedDesign236();
 if(!saved)return null;
 if(!targetKind)return saved;
 return saved.applyTo?.[targetKind]===true?saved:null;
}

function resolveCardBoardSpec236(model,design){
 const base=shareBoardSpec108(model?.board,model?.theme);
 if(!design||design.background==='board')return base;
 if(design.background==='theme'){
  const t=shareExportThemeSpec108(design.theme);
  if(t.id==='mystery'){
   return {
    ...base,
    isDark:false,
    border:'#ffd84d',ink:'#240d00',muted:'#662b04',accent:'#b45309',
    frostBg:'rgba(255, 250, 232, 0.86)',kpiBg:'rgba(255, 249, 226, 0.92)',
    pillBg:'rgba(255, 248, 220, 0.94)',strokeColor:'#d99b18',avatarRim:'#ffd84d',
    shadow:'rgba(46, 6, 0, 0.42)'
   };
  }
  if(t.isDark){
   return {
    ...base,
    isDark:true,
    border:t.pillBorder||'rgba(72, 214, 172, 0.56)',
    ink:'#f8fafc',muted:'#cbd5e1',accent:t.sectionAccent||'#38bdf8',
    frostBg:'rgba(10, 16, 30, 0.68)',kpiBg:'rgba(15, 23, 42, 0.84)',
    pillBg:'rgba(15, 23, 42, 0.90)',strokeColor:'rgba(255, 255, 255, 0.24)',
    avatarRim:t.sectionAccent||'rgba(56, 189, 248, 0.72)',shadow:'rgba(0, 0, 0, 0.46)'
   };
  }
  return {
   ...base,
   isDark:false,
   border:t.pillBorder||base.border,
   ink:t.ink||'#1e293b',muted:t.inkSub||'#475569',accent:t.sectionAccent||base.accent,
   frostBg:'rgba(255, 255, 255, 0.72)',kpiBg:'rgba(255, 255, 255, 0.88)',
   pillBg:'rgba(255, 255, 255, 0.94)',strokeColor:'rgba(255, 255, 255, 0.86)',
   avatarRim:'#ffffff',shadow:t.cardShadow||base.shadow
  };
 }
 const isDark=cardTintIsDark236(design.tint);
 if(isDark){
  return {
   ...base,
   isDark:true,
   border:'rgba(255, 255, 255, 0.36)',
   ink:'#f8fafc',muted:'#cbd5e1',accent:'#38bdf8',
   frostBg:'rgba(10, 15, 28, 0.56)',kpiBg:'rgba(15, 23, 42, 0.76)',
   pillBg:'rgba(15, 23, 42, 0.88)',strokeColor:'rgba(255, 255, 255, 0.24)',
   avatarRim:'rgba(255, 255, 255, 0.78)',shadow:'rgba(8, 12, 28, 0.42)'
  };
 }
 return {
  ...base,
  isDark:false,
  border:'rgba(100, 116, 139, 0.34)',
  ink:'#181828',muted:'#475569',accent:'#2563eb',
  frostBg:'rgba(255, 255, 255, 0.70)',kpiBg:'rgba(255, 255, 255, 0.88)',
  pillBg:'rgba(255, 255, 255, 0.94)',strokeColor:'rgba(255, 255, 255, 0.88)',
  avatarRim:'#ffffff',shadow:'rgba(30, 41, 59, 0.18)'
 };
}

function cardRequiredAssetEntries236(design,baseTheme){
 if(!design||typeof design!=='object')return [];
 const entries=[];
 if(design.background==='theme'&&design.theme&&design.theme!==baseTheme){
  const dt=design.theme;
  entries.push(['card:background','/theme/art-'+dt+'-pc']);
  if(dt==='xvx')entries.push(['card:xvxGlobe','/theme/art-xverse-rings']);
  else if(dt==='paradiselost')entries.push(['card:plInk','/theme/art-paradiselost-ink'],['card:plLines','/theme/art-paradiselost-lines']);
  else if(dt==='mate')entries.push(['card:mateFloat','/theme/art-mate-float'],['card:mateBubbles','/theme/art-mate-bubbles']);
  else if(dt==='mystery')entries.push(['card:mysteryBeasts','/theme/art-mystery-duel'],['card:mysteryFourBeasts','/theme/art-mystery-fourbeasts'],['card:mysteryCard','/theme/art-mystery-card']);
  else entries.push(['card:layer1','/theme/art-'+dt+'-layer1'],['card:layer2','/theme/art-'+dt+'-layer2']);
 }
 for(const layer of (design.layers||[])){
  for(const url of cardLayerURLs(layer))entries.push(['cardLayer:'+url,url]);
 }
 return entries;
}

function cardThemeImagesView236(images,design,baseTheme){
 if(!images)return new Map();
 const view=new Map();
 for(const k of ['background','xvxGlobe','plInk','plLines','mateFloat','mateBubbles','mysteryBeasts','mysteryFourBeasts','mysteryCard','layer1','layer2']){
  const v=images.get('card:'+k);
  if(v)view.set(k,v);
 }
 if(view.size)return view;
 if(!design||design.theme===baseTheme)return images;
 return images;
}

function drawCardBackdrop(canvas,draft,images,model=null){
 const ctx=canvas.getContext('2d'),{width,height}=canvas;
 if(draft.background==='board'){
  shareCanvasBoard(ctx,{board:model?.board||'none',theme:draft.theme},0,0,width,height,draft.layout==='poster'?0:24);
  return;
 }
 if(draft.background==='theme'){
  shareCanvasThemeBackdrop108(ctx,draft.theme,images,width,height);
  return;
 }
 ctx.save();
 ctx.fillStyle=draft.tint;
 ctx.fillRect(0,0,width,height);
 const veil=ctx.createLinearGradient(0,0,width,height);
 veil.addColorStop(0,'rgba(255,255,255,0.16)');
 veil.addColorStop(0.45,'rgba(255,255,255,0.02)');
 veil.addColorStop(1,'rgba(8,10,24,0.28)');
 ctx.fillStyle=veil;
 ctx.fillRect(0,0,width,height);

 if(draft.background==='solid'){
  const sheen=ctx.createRadialGradient(width*0.18,height*0.12,20,width*0.18,height*0.12,width*0.65);
  sheen.addColorStop(0,'rgba(255,255,255,0.20)');
  sheen.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=sheen;ctx.fillRect(0,0,width,height);
  ctx.restore();return;
 }

 if(draft.background==='split'){
  ctx.fillStyle='rgba(255,255,255,0.18)';
  ctx.beginPath();ctx.moveTo(width*0.64,0);ctx.lineTo(width,0);ctx.lineTo(width,height);ctx.lineTo(width*0.38,height);ctx.closePath();ctx.fill();
  ctx.fillStyle='rgba(8,10,24,0.16)';
  ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(width*0.24,0);ctx.lineTo(width*0.04,height);ctx.lineTo(0,height);ctx.closePath();ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,0.52)';ctx.lineWidth=3;
  ctx.beginPath();ctx.moveTo(width*0.64,0);ctx.lineTo(width*0.38,height);ctx.stroke();
  ctx.strokeStyle='rgba(255,255,255,0.22)';ctx.lineWidth=1.5;
  ctx.beginPath();ctx.moveTo(width*0.64+14,0);ctx.lineTo(width*0.38+14,height);ctx.stroke();
 }else if(draft.background==='halo'){
  const mainHalo=ctx.createRadialGradient(width*0.74,height*0.58,12,width*0.74,height*0.58,width*0.66);
  mainHalo.addColorStop(0,'rgba(255,255,255,0.56)');
  mainHalo.addColorStop(0.35,'rgba(255,255,255,0.18)');
  mainHalo.addColorStop(1,'rgba(6,8,20,0.34)');
  ctx.fillStyle=mainHalo;ctx.fillRect(0,0,width,height);
  const subHalo=ctx.createRadialGradient(width*0.16,height*0.18,8,width*0.16,height*0.18,width*0.42);
  subHalo.addColorStop(0,'rgba(255,255,255,0.34)');
  subHalo.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=subHalo;ctx.fillRect(0,0,width,height);
  ctx.strokeStyle='rgba(255,255,255,0.18)';ctx.lineWidth=2;
  for(const [cx,cy,r] of [[width*0.78,height*0.62,190],[width*0.78,height*0.62,275],[width*0.18,height*0.22,120]]){
   ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.stroke();
  }
 }else if(draft.background==='grid'){
  const glow=ctx.createRadialGradient(width*0.5,height*0.42,30,width*0.5,height*0.42,width*0.72);
  glow.addColorStop(0,'rgba(255,255,255,0.18)');glow.addColorStop(1,'rgba(6,8,20,0.22)');
  ctx.fillStyle=glow;ctx.fillRect(0,0,width,height);
  ctx.strokeStyle='rgba(255,255,255,0.12)';ctx.lineWidth=1;
  ctx.beginPath();
  for(let x=0;x<width;x+=32){ctx.moveTo(x,0);ctx.lineTo(x,height);}
  for(let y=0;y<height;y+=32){ctx.moveTo(0,y);ctx.lineTo(width,y);}
  ctx.stroke();
  ctx.strokeStyle='rgba(255,255,255,0.24)';ctx.lineWidth=1.5;
  ctx.beginPath();
  for(let x=0;x<width;x+=128){ctx.moveTo(x,0);ctx.lineTo(x,height);}
  for(let y=0;y<height;y+=128){ctx.moveTo(0,y);ctx.lineTo(width,y);}
  ctx.stroke();
  ctx.fillStyle='rgba(255,255,255,0.42)';
  for(let x=128;x<width;x+=128)for(let y=128;y<height;y+=128){ctx.fillRect(x-3,y-1,6,2);ctx.fillRect(x-1,y-3,2,6);}
 }else{
  for(let x=-height,i=0;x<width+height;x+=84,i++){
   const w=i%2?30:12;
   ctx.fillStyle=i%2?'rgba(255,255,255,0.14)':'rgba(255,255,255,0.07)';
   ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+w,0);ctx.lineTo(x-height*0.55+w,height);ctx.lineTo(x-height*0.55,height);ctx.closePath();ctx.fill();
  }
 }
 ctx.restore();
}

function cardFont(font,size){
 return font==='serif'?('800 '+size+'px "Noto Serif CJK SC","Songti SC",SimSun,Georgia,serif'):shareCanvasFont108(size,800);
}

function cardLabel(ctx,text,x,y,maxWidth,color,font,size=36){
 ctx.save();
 ctx.font=cardFont(font,size);
 ctx.fillStyle=color;
 ctx.fillText(text,x,y,maxWidth);
 ctx.restore();
}

function drawCardProfile(ctx,model,images,draft){
 const theme=shareExportThemeSpec108(draft.theme),board=shareBoardSpec108(model.board,draft.theme);
 const name=draft.name.trim()||model.name,rating=draft.rating??model.rating;
 const adjusted=!!draft.name.trim()||draft.rating!==null;
 const badge=model.demo?(adjusted?'演示 · 自定义':'演示档案'):(adjusted?'自定义展示':'玩家名片');
 const lvText=model.rebornCount>0&&model.rawLevel!=null?('Lv. ★'+model.rebornCount+' '+model.rawLevel):model.totalLevel!=null?('Lv. '+model.totalLevel):'';

 ctx.save();
 ctx.shadowColor='rgba(12,16,32,0.18)';ctx.shadowBlur=16;ctx.shadowOffsetY=5;
 ctx.fillStyle=theme.pillBg;
 shareCanvasRound(ctx,44,24,1192,72,18);ctx.fill();
 ctx.restore();
 ctx.strokeStyle=theme.pillBorder;ctx.lineWidth=1.5;
 shareCanvasRound(ctx,44,24,1192,72,18);ctx.stroke();

 const logo=images.get('logo');
 if(logo)shareCanvasImageContain108(ctx,logo,60,29,144,62,0);
 shareCanvasText(ctx,'DeepChuni',logo?220:68,69,360,29,theme.ink,900);
 shareCanvasPill108(ctx,badge,1214,44,{align:'right',height:32,size:15,weight:900,padX:16,radius:15,bg:theme.pillBg,border:theme.pillBorder,color:theme.pillText});

 if(draft.details){
  ctx.save();
  ctx.shadowColor='rgba(10,14,32,0.22)';ctx.shadowBlur=24;ctx.shadowOffsetY=8;
  shareCanvasBoard(ctx,{...model,theme:draft.theme},44,116,1192,272,24);
  ctx.restore();

  ctx.fillStyle=board.frostBg;
  shareCanvasRound(ctx,60,132,1160,240,18);ctx.fill();
  ctx.strokeStyle=board.isDark?'rgba(255,255,255,0.16)':'rgba(255,255,255,0.72)';ctx.lineWidth=1.5;
  shareCanvasRound(ctx,60,132,1160,240,18);ctx.stroke();
  if(draft.theme==='mystery'&&draft.background==='theme')mysteryDrawHeroInlay232(ctx,images,60,132,1160,240,0.63);

  const cleanAvatar=cardTransparentCharacterCanvas(images.get('avatar'));
  if(cleanAvatar){
   ctx.save();
   ctx.shadowColor='rgba(12,16,32,0.22)';ctx.shadowBlur=14;ctx.shadowOffsetY=5;
   shareCanvasImageContain108(ctx,cleanAvatar,82,158,188,188,0.5,0.5);
   ctx.restore();
  }

  cardLabel(ctx,name,292,202,540,draft.nameColor||board.ink,draft.nameFont,42);
  const meta=[shareExportRegionLabel108(model.region),model.versionName];
  if(lvText)meta.push(lvText);
  shareCanvasText(ctx,meta.join('  ·  '),293,234,530,19,board.muted,700);
  shareCanvasTrophyPlate108(ctx,model,images,292,250,520,50,'left');

  const opStr=(model.op.missing?'≥ ':'')+shareExportNumber(model.op.op)+' / '+shareExportNumber(model.op.max);
  const pctStr=(model.op.missing?'≥ ':'')+shareExportNumber(model.op.pct)+'%';
  ctx.fillStyle=board.isDark?'rgba(255,255,255,0.08)':'rgba(255,255,255,0.58)';
  shareCanvasRound(ctx,292,312,520,44,12);ctx.fill();
  ctx.strokeStyle=board.isDark?'rgba(255,255,255,0.12)':'rgba(255,255,255,0.78)';ctx.lineWidth=1;
  shareCanvasRound(ctx,292,312,520,44,12);ctx.stroke();
  shareCanvasText(ctx,'OP  '+opStr,308,340,340,19.5,board.ink,800);
  ctx.save();ctx.textAlign='right';
  shareCanvasText(ctx,pctStr,796,341,150,23,board.accent||board.ink,900);
  ctx.restore();

  const divX=846;
  const divGrad=ctx.createLinearGradient(divX,150,divX,352);
  const divCol=board.isDark?'rgba(255,255,255,0.20)':'rgba(64,52,96,0.18)';
  divGrad.addColorStop(0,'rgba(255,255,255,0)');
  divGrad.addColorStop(0.25,divCol);
  divGrad.addColorStop(0.75,divCol);
  divGrad.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=divGrad;
  ctx.fillRect(divX,150,1.5,202);

  const cx=1032;
  ctx.save();ctx.textAlign='center';
  shareCanvasText(ctx,'【'+ratingLabel(rating,model.version)+'】',cx,176,300,21,board.muted,800);
  shareCanvasText(ctx,Number.isFinite(rating)?fixed(rating):'—',cx,256,310,78,shareCanvasRatingColor(ctx,rating,cx-115,200,230,board.isDark,model.version),900);
  const ceBase=images.get('ceBase'),ceMedal=images.get('ceMedal');
  if(ceBase||ceMedal){
   const ceW=120,ceH=Math.round(ceW*46/94);
   ctx.save();
   ctx.shadowColor='rgba(12,16,32,0.28)';ctx.shadowBlur=8;ctx.shadowOffsetY=3;
   if(ceBase)ctx.drawImage(ceBase,cx-ceW/2,266,ceW,ceH);
   if(ceMedal)ctx.drawImage(ceMedal,cx-ceW/2,266,ceW,ceH);
   ctx.restore();
  }
  shareCanvasPill108(ctx,board.label,cx,330,{align:'center',height:26,size:13.5,weight:800,padX:14,radius:13,bg:board.pillBg,border:board.border,color:board.muted});
  ctx.restore();
 }else{
  ctx.save();
  ctx.shadowColor='rgba(10,14,32,0.20)';ctx.shadowBlur=18;ctx.shadowOffsetY=6;
  ctx.fillStyle=theme.pillBg;
  shareCanvasRound(ctx,44,116,560,136,20);ctx.fill();
  ctx.restore();
  ctx.strokeStyle=theme.pillBorder;ctx.lineWidth=1.5;
  shareCanvasRound(ctx,44,116,560,136,20);ctx.stroke();
  const barGrad=ctx.createLinearGradient(58,132,58,236);
  theme.accentBar.forEach((c,i)=>barGrad.addColorStop(i/(theme.accentBar.length-1),c));
  ctx.fillStyle=barGrad;
  shareCanvasRound(ctx,58,132,7,104,4);ctx.fill();
  cardLabel(ctx,name,80,174,500,draft.nameColor||theme.ink,draft.nameFont,36);
  shareCanvasText(ctx,'RATING  【'+ratingLabel(rating,model.version)+'】',80,205,260,15,theme.inkSub||theme.pillText,800);
  shareCanvasText(ctx,Number.isFinite(rating)?fixed(rating):'—',80,240,180,34,shareCanvasRatingColor(ctx,rating,80,204,160,theme.isDark,model.version),900);
  const ceBase=images.get('ceBase'),ceMedal=images.get('ceMedal');
  if(ceBase||ceMedal){
   const ceW=96,ceH=Math.round(ceW*46/94);
   ctx.save();
   ctx.shadowColor='rgba(12,16,32,0.24)';ctx.shadowBlur=7;ctx.shadowOffsetY=2;
   if(ceBase)ctx.drawImage(ceBase,488,192,ceW,ceH);
   if(ceMedal)ctx.drawImage(ceMedal,488,192,ceW,ceH);
   ctx.restore();
  }
 }

 const stripe=ctx.createLinearGradient(44,670,1236,670);
 theme.accentBar.forEach((c,i)=>stripe.addColorStop(i/(theme.accentBar.length-1),c));
 ctx.fillStyle=stripe;
 shareCanvasRound(ctx,44,670,1192,4,2);ctx.fill();
 ctx.fillStyle=theme.pillBg;
 shareCanvasRound(ctx,44,680,1192,28,10);ctx.fill();
 shareCanvasText(ctx,theme.name,60,699,460,15,theme.ink,900);
 ctx.save();ctx.textAlign='right';
 shareCanvasText(ctx,'DEEPCHUNI.XYZ',1220,699,340,15,theme.ink,900);
 ctx.restore();
}

function cardPartSpec(variant,value){
 return PROFILE_CARD_PART_ASSETS[variant]?.[value]||null;
}

function cardLayerSize(layer){
 if(layer.kind==='character')return [244,244];
 if(layer.kind==='text')return [380,156];
 return cardPartSpec(layer.variant,layer.value)?.size||PROFILE_CARD_PARTS[layer.variant].size;
}

// Moving, scaling and turning stickers by hand, for the card and the annual report.
// A sticker may hang over the edge or be larger than the picture. Some of it always stays inside, whatever its angle, so it can be taken hold of again.
function stickerWithin(x,y,w,h,angle,W,H){
 const a=angle*Math.PI/180,cos=Math.cos(a),sin=Math.sin(a),hw=w/2,hh=h/2,keep=Math.min(Math.min(W,H)*.08,hw,hh),clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
 const corners=[[-1,-1],[1,-1],[1,1],[-1,1]],turn=(u,v)=>[u*cos-v*sin,u*sin+v*cos],back=(dx,dy)=>[dx*cos+dy*sin,dy*cos-dx*sin];
 // Corners of the sticker on the picture, and corners of the area well inside the picture as seen from the sticker.
 const own=corners.map(([i,j])=>{const [dx,dy]=turn(i*hw,j*hh);return [x+dx,y+dy];}),area=corners.map(([i,j])=>back((i<0?keep:W-keep)-x,(j<0?keep:H-keep)-y));
 const beside=(list,k,min,max)=>list.every(p=>p[k]<min)||list.every(p=>p[k]>max);
 let shift=[0,0];
 // When the two do not touch, the shortest way back starts at one of these corners.
 if(beside(own,0,keep,W-keep)||beside(own,1,keep,H-keep)||beside(area,0,-hw,hw)||beside(area,1,-hh,hh))
  shift=[...own.map(([px,py])=>[clamp(px,keep,W-keep)-px,clamp(py,keep,H-keep)-py]),...area.map(([u,v])=>turn(u-clamp(u,-hw,hw),v-clamp(v,-hh,hh)))].sort((a,b)=>Math.hypot(...a)-Math.hypot(...b))[0];
 return [x+shift[0],y+shift[1]];
}
// Whole degrees within ±180 that snap to a quarter turn when they come close to one.
function stickerAngle(angle){
 const quarter=Math.round(angle/90)*90;if(Math.abs(angle-quarter)<4)angle=quarter;
 return Math.round(((angle+180)%360+360)%360-180);
}
// Where the two grips go, in screen pixels: just outside the right corners of the sticker, at most `edge` from the edge of the picture and never on each other.
function stickerGrips(x,y,w,h,angle,W,H,edge){
 const a=angle*Math.PI/180,cos=Math.cos(a),sin=Math.sin(a),hw=Math.max(18,w/2)+8,hh=Math.max(18,h/2)+8,clamp=(v,max)=>Math.min(max-edge,Math.max(edge,v));
 const at=v=>[clamp(x+hw*cos-v*sin,W),clamp(y+hw*sin+v*cos,H)],turn=at(hh),remove=at(-hh);
 if(Math.hypot(turn[0]-remove[0],turn[1]-remove[1])<30)remove[1]=turn[1]+(turn[1]>H/2?-30:30);
 return {turn,remove};
}
// What the pointers did since they went down. With `centre` the one pointer holds the grip; two pointers scale and turn as well as move.
function stickerGesture(was,now,centre){
 const pair=centre?[[centre,was[0]],[centre,now[0]]]:now.length>1?[was,now]:null,shift=k=>centre?0:now.reduce((sum,p,i)=>sum+p[k]-was[i][k],0)/now.length;
 const [a,b]=(pair||[]).map(([p,q])=>({size:Math.hypot(q.x-p.x,q.y-p.y)||1,angle:Math.atan2(q.y-p.y,q.x-p.x)}));
 return {dx:shift('x'),dy:shift('y'),scale:pair?b.size/a.size:1,angle:pair?(b.angle-a.angle)*180/Math.PI:0,turned:Boolean(pair)};
}

function cardLayerURLs(layer){
 if(layer.kind==='character')return [themeURL(layer.value)];
 if(layer.kind!=='part')return [];
 const spec=cardPartSpec(layer.variant,layer.value);
 return spec?spec.ids.map(id=>'/theme/'+id):[];
}

// Convert any opaque white-backed character image into a clean transparent cutout (border-seeded BFS flood-fill)
const cardTransparentCharCache126=new WeakMap();
function cardTransparentCharacterCanvas(image){
 if(!image||!image.naturalWidth||!image.naturalHeight)return image;
 if(cardTransparentCharCache126.has(image))return cardTransparentCharCache126.get(image);
 try{
  const w=image.naturalWidth,h=image.naturalHeight;
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const g=c.getContext('2d',{willReadFrequently:true});
  g.drawImage(image,0,0);
  const imgData=g.getImageData(0,0,w,h),d=imgData.data;
  const isNearWhite=idx=>{
   const a=d[idx+3];if(a<20)return true;
   const r=d[idx],gr=d[idx+1],b=d[idx+2],mx=Math.max(r,gr,b),mn=Math.min(r,gr,b);
   return mn>=224&&(mx-mn)<=28;
  };
  let borderTotal=0,borderTrans=0,borderWhite=0;
  const inspect=(x,y)=>{
   const i=(y*w+x)*4;borderTotal++;
   if(d[i+3]<25)borderTrans++;
   else if(isNearWhite(i))borderWhite++;
  };
  for(let x=0;x<w;x++){inspect(x,0);inspect(x,h-1);}
  for(let y=1;y<h-1;y++){inspect(0,y);inspect(w-1,y);}
  // Already transparent character art -> keep untouched at 100% native quality
  if(borderTrans/borderTotal>=0.20||borderWhite/borderTotal<0.35){
   cardTransparentCharCache126.set(image,image);
   return image;
  }
  const visited=new Uint8Array(w*h);
  const queue=new Int32Array(w*h);
  let head=0,tail=0;
  const seed=(x,y)=>{
   const p=y*w+x;
   if(visited[p])return;
   if(isNearWhite(p*4)){visited[p]=1;queue[tail++]=p;}
  };
  for(let x=0;x<w;x++){seed(x,0);seed(x,h-1);}
  for(let y=1;y<h-1;y++){seed(0,y);seed(w-1,y);}
  while(head<tail){
   const p=queue[head++],x=p%w,y=(p-x)/w;
   d[p*4+3]=0;
   if(x>0){const np=p-1;if(!visited[np]&&isNearWhite(np*4)){visited[np]=1;queue[tail++]=np;}}
   if(x+1<w){const np=p+1;if(!visited[np]&&isNearWhite(np*4)){visited[np]=1;queue[tail++]=np;}}
   if(y>0){const np=p-w;if(!visited[np]&&isNearWhite(np*4)){visited[np]=1;queue[tail++]=np;}}
   if(y+1<h){const np=p+w;if(!visited[np]&&isNearWhite(np*4)){visited[np]=1;queue[tail++]=np;}}
  }
  // 1px soft anti-alias edge feathering on boundary pixels touching cleared background
  for(let y=1;y<h-1;y++){
   for(let x=1;x<w-1;x++){
    const p=y*w+x;if(visited[p])continue;
    if(visited[p-1]||visited[p+1]||visited[p-w]||visited[p+w]){
     const i=p*4,r=d[i],gr=d[i+1],b=d[i+2],lum=(r+gr+b)/3,spread=Math.max(r,gr,b)-Math.min(r,gr,b);
     if(lum>205&&spread<36){
      const factor=Math.max(0,Math.min(1,(242-lum)/42));
      d[i+3]=Math.round(d[i+3]*factor);
     }
    }
   }
  }
  g.putImageData(imgData,0,0);
  cardTransparentCharCache126.set(image,c);
  return c;
 }catch{
  cardTransparentCharCache126.set(image,image);
  return image;
 }
}

function drawCardTextLayer(ctx,layer,width,height,theme){
 ctx.font=cardFont(layer.font,30);
 const fill=layer.color||theme.ink;
 const isLightFill=fill==='#ffffff'||(!layer.color&&theme.isDark);
 const stroke=isLightFill?'rgba(14,18,34,0.92)':'rgba(255,255,255,0.94)';
 ctx.lineJoin='round';ctx.lineCap='round';ctx.lineWidth=6;
 const lines=[];
 for(const paragraph of layer.value.split('\n')){
  let line='';
  for(const char of paragraph){
   if(line&&ctx.measureText(line+char).width>width-22){lines.push(line);line='';}
   line+=char;
  }
  lines.push(line);
 }
 const visible=lines.slice(0,4);
 if(lines.length>4)visible[3]=visible[3].slice(0,-1)+'…';
 const start=-(visible.length-1)*36/2;
 ctx.textAlign='center';ctx.textBaseline='middle';
 visible.forEach((line,i)=>{
  const y=start+i*36;
  ctx.save();
  ctx.shadowColor='rgba(10,14,28,0.28)';ctx.shadowBlur=8;ctx.shadowOffsetY=3;
  ctx.strokeStyle=stroke;ctx.strokeText(line,0,y,width-10);
  ctx.restore();
  ctx.fillStyle=fill;ctx.fillText(line,0,y,width-10);
 });
}

function drawCardLayer(ctx,layer,images,theme){
 const [w,h]=cardLayerSize(layer);
 ctx.save();
 ctx.translate(layer.x,layer.y);ctx.rotate(layer.angle*Math.PI/180);ctx.scale(layer.scale,layer.scale);
 if(layer.kind==='text'){
  drawCardTextLayer(ctx,layer,w,h,theme);
 }else if(layer.kind==='character'){
  const src=cardTransparentCharacterCanvas(images[0]);
  if(src){
   const sw=src.naturalWidth||src.width,sh=src.naturalHeight||src.height;
   ctx.save();
   ctx.shadowColor='rgba(12,16,32,0.24)';ctx.shadowBlur=14;ctx.shadowOffsetY=5;
   if(layer.variant==='portrait'){
    // Pure transparent bust crop — ZERO white box or opaque frame
    const side=Math.min(sw,sh);
    shareCanvasRound(ctx,-w/2,-h/2,w,h,34);ctx.clip();
    ctx.drawImage(src,(sw-side)/2,0,side,side,-w/2,-h/2,w,h);
   }else{
    shareCanvasImageContain108(ctx,src,-w/2,-h/2,w,h);
   }
   ctx.restore();
  }
 }else if(layer.kind==='part'){
  const spec=cardPartSpec(layer.variant,layer.value);
  if(spec?.compositeClass&&images[0]&&images[1]){
   // Official SEGA HD Class Emblem: Ribbon centered vertically, Medal layered proportionally on top
   ctx.save();
   ctx.shadowColor='rgba(12,16,32,0.28)';ctx.shadowBlur=8;ctx.shadowOffsetY=3;
   const rw=w,rh=rw*(images[0].naturalHeight/images[0].naturalWidth);
   ctx.drawImage(images[0],-rw/2,-rh/2,rw,rh);
   const mh=h*0.92,mw=mh*(images[1].naturalWidth/images[1].naturalHeight);
   ctx.drawImage(images[1],-mw/2,-mh/2,mw,mh);
   ctx.restore();
  }else{
   ctx.save();
   ctx.shadowColor='rgba(12,16,32,0.22)';ctx.shadowBlur=8;ctx.shadowOffsetY=3;
   for(const image of images)if(image)shareCanvasImageContain108(ctx,image,-w/2,-h/2,w,h);
   ctx.restore();
  }
 }
 ctx.restore();
}

function drawCardCustomBackdrop236(ctx,design,images,x,y,w,h,radius=26,fallbackModel=null){
 const model=fallbackModel||{board:'none',theme:design?.theme||'xvx'};
 if(!design||design.background==='board'){
  shareCanvasBoard(ctx,model,x,y,w,h,radius);
  return;
 }
 const bs=resolveCardBoardSpec236(model,design);
 ctx.save();
 ctx.shadowColor=bs.shadow||'rgba(20, 24, 48, 0.24)';
 ctx.shadowBlur=26;ctx.shadowOffsetY=9;
 ctx.fillStyle=design.background==='theme'?(bs.isDark?'#0f172a':'#f8fafc'):(design.tint||'#5551a8');
 shareCanvasRound(ctx,x,y,w,h,radius);ctx.fill();
 ctx.restore();

 ctx.save();
 shareCanvasRound(ctx,x,y,w,h,radius);ctx.clip();
 ctx.translate(x,y);
 if(design.background==='theme'){
  const themeImgs=cardThemeImagesView236(images,design,model.theme);
  shareCanvasThemeBackdrop108(ctx,design.theme,themeImgs,w,h,false);
 }else{
  const tmp=document.createElement('canvas');
  tmp.width=Math.max(1,Math.round(w));tmp.height=Math.max(1,Math.round(h));
  try{
   drawCardBackdrop(tmp,design,images,model);
   ctx.drawImage(tmp,0,0,w,h);
  }finally{
   if(typeof releaseCanvasVram197==='function')releaseCanvasVram197(tmp);
   else{tmp.width=0;tmp.height=0;}
  }
 }
 // Subtle glossy diagonal crystal sheen + top glass rim so custom banners feel arcade-grade
 ctx.fillStyle=bs.isDark?'rgba(255,255,255,0.06)':'rgba(255,255,255,0.22)';
 ctx.beginPath();ctx.moveTo(w*0.28,0);ctx.lineTo(w*0.44,0);ctx.lineTo(w*0.26,h);ctx.lineTo(w*0.10,h);ctx.closePath();ctx.fill();
 const topGloss=ctx.createLinearGradient(0,0,0,Math.min(40,h*0.16));
 topGloss.addColorStop(0,bs.isDark?'rgba(255,255,255,0.16)':'rgba(255,255,255,0.44)');
 topGloss.addColorStop(1,'rgba(255,255,255,0)');
 ctx.fillStyle=topGloss;ctx.fillRect(0,0,w,Math.min(40,h*0.16));
 ctx.restore();

 // Crisp metallic outer border + soft inner rim
 if(model.theme==='mystery'||(design.background==='theme'&&design.theme==='mystery')){
  if(typeof mysteryDrawGoldFrame232==='function'){
   mysteryDrawGoldFrame232(ctx,x,y,w,h,radius,{lineWidth:4.2,corners:true,rubies:true,rubyRadius:8,sparks:true,sparkSize:20});
   return;
  }
 }
 ctx.save();
 ctx.strokeStyle=bs.border;ctx.lineWidth=2.5;
 shareCanvasRound(ctx,x,y,w,h,radius);ctx.stroke();
 ctx.strokeStyle=bs.isDark?'rgba(255,255,255,0.22)':'rgba(255,255,255,0.78)';ctx.lineWidth=1.5;
 shareCanvasRound(ctx,x+2,y+2,w-4,h-4,Math.max(4,radius-2));ctx.stroke();
 ctx.restore();
}

function drawCardCustomLayers236(ctx,design,images,x,y,w,h,radius=26,depthFilter='front'){
 if(!design||!Array.isArray(design.layers)||!design.layers.length)return;
 const want=depthFilter==='back'?'back':'front';
 const picked=design.layers.filter(l=>(l.depth||'front')===want);
 if(!picked.length)return;
 const srcSize=cardCanvasSize236(design.layout);
 const theme=shareExportThemeSpec108(design.theme);
 const unitScale=Math.min(w/srcSize.width,h/srcSize.height)*(design.layout==='poster'?1.12:1);
 ctx.save();
 shareCanvasRound(ctx,x,y,w,h,radius);ctx.clip();
 for(const layer of picked){
  const mapped={
   ...layer,
   x:x+(layer.x/srcSize.width)*w,
   y:y+(layer.y/srcSize.height)*h,
   scale:layer.scale*unitScale
  };
  const imgs=cardLayerURLs(layer).map(url=>images?.get?.('cardLayer:'+url)||images?.get?.(url)||null);
  drawCardLayer(ctx,mapped,imgs,theme);
 }
 ctx.restore();
}

function drawCardNameStyled236(ctx,text,x,y,maxWidth,size,fallbackColor,design){
 const col=design?.nameColor||fallbackColor;
 if(design?.nameFont==='serif'){
  cardLabel(ctx,text,x,y,maxWidth,col,'serif',size);
  return;
 }
 shareCanvasText(ctx,text,x,y,maxWidth,size,col,900);
}

// 1:1 B50 Flagship Header Banner overlay for Profile Card Maker (1600 x 360)
function drawCardBannerDetails236(ctx,model,images,draft){
 const W=PROFILE_CARD_BANNER_SIZE.width,H=PROFILE_CARD_BANNER_SIZE.height;
 const t=shareExportThemeSpec108(draft.theme);
 const bs=resolveCardBoardSpec236({...model,theme:draft.theme},draft);
 const bsStroke=bs.isDark?(bs.strokeColor||'rgba(255,255,255,0.24)'):'rgba(255,255,255,0.84)';
 const name=draft.name.trim()||model.name;
 const rating=draft.rating??model.rating;
 const adjusted=!!draft.name.trim()||draft.rating!==null;
 const lvText=model.rebornCount>0&&model.rawLevel!=null?('Lv. ★'+model.rebornCount+' '+model.rawLevel):model.totalLevel!=null?('Lv. '+model.totalLevel):'';

 // Subtle oversized watermark inside banner
 ctx.save();
 shareCanvasRound(ctx,0,0,W,H,24);ctx.clip();
 ctx.globalAlpha=model.board==='none'&&draft.background==='board'?0.14:0.18;
 ctx.textAlign='right';
 shareCanvasText(ctx,t.watermark,W-16,H+18,460,Math.round(H*0.92),'#ffffff',900);
 ctx.restore();

 if(!draft.details){
  // Clean compact corner badge for free-canvas mode
  const pillW=440,pillH=98,px=22,py=20;
  ctx.save();
  ctx.fillStyle=bs.frostBg;
  shareCanvasRound(ctx,px,py,pillW,pillH,18);ctx.fill();
  ctx.strokeStyle=bsStroke;ctx.lineWidth=1.5;ctx.stroke();
  ctx.restore();
  drawCardNameStyled236(ctx,name,px+20,py+44,pillW-170,32,bs.ink,draft);
  shareCanvasText(ctx,shareExportRegionLabel108(model.region)+' · '+model.versionName,px+20,py+76,pillW-170,15,bs.muted,800);
  ctx.save();ctx.textAlign='right';
  shareCanvasText(ctx,Number.isFinite(rating)?fixed(rating):'—',px+pillW-18,py+60,136,40,shareCanvasRatingColor(ctx,rating,px+pillW-150,py+22,132,!!bs.isDark,model.version),900);
  shareCanvasText(ctx,'【'+ratingLabel(rating,model.version)+'】',px+pillW-18,py+82,136,13.5,bs.muted,800);
  ctx.restore();
  return;
 }

 // Top Row inside Banner: Equipped Board Pill | Level & Played Pills (1:1 with B50)
 shareCanvasPill108(ctx,bs.badge,22,14,{size:15,weight:900,height:32,padX:15,bg:bs.pillBg,border:bs.border,color:bs.ink,shadow:'rgba(20,14,38,0.10)'});
 let topRightX=W-22;
 if(adjusted){
  const pAdj=shareCanvasPill108(ctx,'自定义展示',topRightX,14,{align:'right',size:13.5,weight:900,height:32,padX:12,bg:bs.pillBg,border:bs.accent,color:bs.accent});
  topRightX=pAdj.x-8;
 }
 if(lvText){
  const pLv=shareCanvasPill108(ctx,lvText,topRightX,14,{align:'right',size:15,weight:900,height:32,padX:14,bg:bs.pillBg,border:bs.border,color:bs.ink});
  topRightX=pLv.x-8;
 }
 shareCanvasPill108(ctx,'已游玩 '+(model.played||0).toLocaleString('en-US')+' 谱面',topRightX,14,{align:'right',size:14,weight:800,height:32,padX:13,bg:bs.pillBg,border:bs.border,color:bs.muted});

 // Main Translucent Player Nameplate Zone (1:1 with B50!)
 const panelX=22,panelY=56,panelW=W-44,panelH=196;
 ctx.save();
 ctx.fillStyle=bs.frostBg;
 shareCanvasRound(ctx,panelX,panelY,panelW,panelH,20);ctx.fill();
 ctx.strokeStyle=bsStroke;ctx.lineWidth=1.8;ctx.stroke();
 ctx.restore();
 if((draft.background==='board'&&draft.theme==='mystery')||(draft.background==='theme'&&draft.theme==='mystery')){
  if(typeof mysteryDrawHeroInlay232==='function')mysteryDrawHeroInlay232(ctx,images,panelX,panelY,panelW,panelH,0.58);
 }

 // Square Double-Bordered Headshot Avatar
 const ax=panelX+20,ay=panelY+26,aSize=144;
 ctx.save();
 ctx.shadowColor='rgba(30,20,56,0.20)';ctx.shadowBlur=14;ctx.shadowOffsetY=4;
 ctx.fillStyle=bs.isDark?(bs.avatarRim||'rgba(52,245,181,0.56)'):'#ffffff';
 shareCanvasRound(ctx,ax-4,ay-4,aSize+8,aSize+8,22);ctx.fill();
 ctx.restore();
 const avImg=images.get('avatar');
 const avCrop=avImg&&typeof avatarHeadCropRect138==='function'?avatarHeadCropRect138(avImg):null;
 if(avImg&&avCrop){
  ctx.save();shareCanvasRound(ctx,ax,ay,aSize,aSize,18);ctx.clip();
  ctx.drawImage(avImg,avCrop.sx,avCrop.sy,avCrop.sw,avCrop.sh,ax,ay,aSize,aSize);
  ctx.restore();
 }else{
  shareCanvasImage(ctx,avImg,ax,ay,aSize,aSize,true,18);
 }

 // Player Name + Meta + Enlarged Official Trophy Plate
 const nx=ax+aSize+26;
 const ratingBlockW=340;
 const nameWidth=panelW-(nx-panelX)-ratingBlockW-32;
 drawCardNameStyled236(ctx,name,nx,ay+37,nameWidth,45,bs.ink,draft);
 const codeLabel=model.demo?'演示档案 · 非真实玩家':model.hideCode?'好友码已隐藏':model.friendCode?'好友码 '+model.friendCode:'DeepChuni 玩家档案';
 const metaParts=[codeLabel];
 if(model.totalLevel!=null)metaParts.push('总等级 Lv.'+model.totalLevel);
 metaParts.push(shareExportRegionLabel108(model.region)+' '+model.versionName);
 shareCanvasText(ctx,metaParts.join('  ·  '),nx,ay+67,nameWidth,16,bs.muted,800);
 shareCanvasTrophyPlate108(ctx,model,images,nx,ay+86,Math.min(720,nameWidth),64,'left');

 // Right Rating Showcase Block (1:1 with B50)
 const rx=panelX+panelW-26;
 ctx.save();
 ctx.textAlign='right';
 shareCanvasText(ctx,model.profileRatingLabel+'  【'+ratingLabel(rating,model.version)+'】',rx,ay+24,ratingBlockW,16,bs.ink,800);
 const ratingText=Number.isFinite(rating)?fixed(rating):'—';
 ctx.font=shareCanvasFont108(78,900);
 ctx.lineJoin='round';ctx.lineWidth=6;ctx.strokeStyle=bs.isDark?'rgba(10,14,24,0.86)':'rgba(255,255,255,0.86)';
 ctx.strokeText(ratingText,rx,ay+98);
 ctx.fillStyle=shareCanvasRatingColor(ctx,rating,rx-210,ay+28,210,!!bs.isDark,model.version);
 ctx.fillText(ratingText,rx,ay+98);
 ctx.restore();
 const boardSeal=shareCanvasPill108(ctx,(model.board&&model.board!=='none'?'✦ ':'◈ ')+bs.en,rx,ay+112,{align:'right',size:13,weight:900,height:28,padX:13,bg:bs.pillBg,border:bs.border,color:bs.accent});
 const ceBaseImg=images.get('ceBase'),ceMedalImg=images.get('ceMedal');
 if(ceBaseImg||ceMedalImg){
  const ceH=34,ceW=Math.round(ceH*(94/46));
  const ceX=boardSeal.x-ceW-10,ceY=ay+108;
  ctx.save();
  ctx.shadowColor='rgba(12,16,28,0.28)';ctx.shadowBlur=6;ctx.shadowOffsetY=2;
  if(ceBaseImg)ctx.drawImage(ceBaseImg,ceX,ceY,ceW,ceH);
  if(ceMedalImg)ctx.drawImage(ceMedalImg,ceX,ceY,ceW,ceH);
  ctx.restore();
 }

 // Bottom 4-Pill KPI Summary Strip (1:1 with B50!)
 const kpiY=panelY+panelH+14,kpiH=72,kpiGap=14;
 const kpiW=(panelW-kpiGap*3)/4;
 const hasOldNew=!model.custom&&model.oldMean!=null&&model.newMean!=null;
 const kpis=[
  {label:'PLAYER OVER POWER',val:(model.op.missing?'≥ ':'')+shareExportNumber(model.op.op)+'  ('+shareExportNumber(model.op.pct)+'%)',pct:model.op.pct||0,accent:true},
  hasOldNew?{label:'OLD BEST 30 均值',val:shareExportNumber(model.oldMean,4)}:{label:'已游玩谱面',val:String(model.played||0)+' 谱'},
  hasOldNew?{label:'NEW BEST 20 均值',val:shareExportNumber(model.newMean,4)}:{label:'AJ 以上 / AJC',val:(model.achievements?.aj||0)+' / '+(model.achievements?.ajc||0)},
  hasOldNew?{label:'B30 + N20 综合均值',val:shareExportNumber(model.selectedMean,4)}:{label:'SSS+ 谱面数',val:String(model.achievements?.sssp||0)+' 谱'}
 ];
 kpis.forEach((item,idx)=>{
  const kx=panelX+idx*(kpiW+kpiGap);
  ctx.save();
  ctx.fillStyle=bs.kpiBg;
  shareCanvasRound(ctx,kx,kpiY,kpiW,kpiH,14);ctx.fill();
  ctx.strokeStyle=bsStroke;ctx.lineWidth=1.5;ctx.stroke();
  shareCanvasText(ctx,item.label,kx+16,kpiY+22,kpiW-32,12.5,bs.muted,800);
  const valFill=item.accent&&(model.board==='rainbow'||model.board==='kiwami')&&draft.background==='board'?shareCanvasRatingColor(ctx,17,kx+16,kpiY+26,Math.min(kpiW-32,260),!!bs.isDark):(item.accent?bs.accent:bs.ink);
  shareCanvasText(ctx,item.val,kx+16,kpiY+49,kpiW-32,21,valFill,900);
  if(item.accent){
   const rx0=kx+16,rw=kpiW-32,ry0=kpiY+kpiH-9;
   ctx.fillStyle=bs.isDark?'rgba(255,255,255,0.12)':'rgba(128,120,160,0.18)';shareCanvasRound(ctx,rx0,ry0,rw,4.5,3);ctx.fill();
   ctx.fillStyle=shareCanvasRatingColor(ctx,17,rx0,ry0,rw,!!bs.isDark);
   shareCanvasRound(ctx,rx0,ry0,Math.max(4,Math.min(rw,rw*(item.pct/100))),4.5,3);ctx.fill();
  }
  ctx.restore();
 });
}
