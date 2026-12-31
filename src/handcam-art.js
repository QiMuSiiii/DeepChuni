// 浏览器本地的名片海报布局。预览和导出共用同一张画布，选框在画布外。
const handcamPresets={arcade:'官方战绩',limit:'极限理论值',portrait:'角色主视觉',jacket:'曲绘特写',live:'实拍手元',quiet:'极简封面'};
const handcamNames={character:'立绘',jacket:'曲绘',title:'曲名',chart:'难度',score:'分数',rank:'评级',lamp:'通关标记',judges:'判定',player:'玩家信息',note:'文字'};
const handcamSensitive=['score','rank','lamp','judges'];
const handcamJudgeLabels={jc:'JC',j:'J',atk:'ATTACK',miss:'MISS',fast:'FAST',late:'LATE'};
const handcamBadges={fullcombo:'FC',alljustice:'AJ',alljusticecritical:'AJC',fullchain2:'金 FULL CHAIN',fullchain:'铂 FULL CHAIN',fullchainrainbow:'虹 FULL CHAIN'};
const handcamSizes={'16:9':cardCanvasSize236('poster'),'4:3':{width:960,height:720},'9:16':{width:720,height:1280}};
const handcamBackgrounds={theme:'主题原画',blur:'曲绘虚化',solid:'纯色',file:'本机图片或视频帧',transparent:'透明'};
const handcamIn=(dict,key)=>Object.hasOwn(dict,key);

function handcamLayout(preset,ratio){
 // [中心横坐标 %, 中心纵坐标 %, 宽度占画布 %, 角度]。竖屏按阅读顺序重新构图。
 const vertical=ratio==='9:16';
 const base=vertical?{
  character:[59,30,101],jacket:[50,27,68],title:[50,57,90],chart:[50,49,55],
  score:[50,68,91],rank:[27,80,36],lamp:[70,80,40],judges:[50,92,89],player:[23,4.6,41],note:[72,10,47,-7]
 }:{
  character:[77,49,52],jacket:[23,50,38,-3],title:[71,33,49],chart:[62,17,31],
  score:[71,52,51],rank:[56,75,19],lamp:[82,75,21],judges:[71,91,46],player:[23,90,32],note:[29,15,32,-8]
 };
 const variants=vertical?{
  limit:{jacket:[50,24,62,4],chart:[50,46,54],title:[50,54,87],score:[50,66,98],rank:[24,80,38],lamp:[71,80,49]},
  portrait:{character:[50,32,126],jacket:[18,49,26,-5],chart:[62,49,54],title:[50,62,91],score:[50,72,90],rank:[27,84,32],lamp:[69,84,37]},
  jacket:{player:[23,4.6,41],jacket:[50,30,91],title:[50,63,90],chart:[50,55,60],score:[50,74,84],rank:[25,86,31],lamp:[71,86,40]},
  live:{player:[29,60,49],jacket:[18,11,26],chart:[64,8,56],title:[64,15,61],score:[50,81,90],rank:[28,92,29],lamp:[70,92,34],judges:[50,72,83]},
  quiet:{jacket:[50,34,71],title:[50,62,88],chart:[50,73,58],score:[50,84,69]}
 }:{
  limit:{jacket:[17,48,26,5],chart:[59,13,33],title:[64,30,56],score:[65,53,67],rank:[48,78,21],lamp:[80,78,27]},
  portrait:{character:[77,50,54],jacket:[13,20,15,-5],chart:[36,22,24],title:[26,43,44],score:[26,60,45],rank:[14,79,17],lamp:[37,79,19],judges:[26,93,43]},
  jacket:{jacket:[28,50,49],chart:[75,19,31],title:[75,34,41],score:[75,52,42],rank:[64,73,17],lamp:[86,73,19],judges:[75,90,42]},
  live:{jacket:[11,18,14],chart:[34,12,26],title:[40,25,38],score:[70,84,49],rank:[13,84,17],lamp:[33,84,18],judges:[69,68,47]},
  quiet:{jacket:[27,50,33],title:[70,44,44],chart:[70,62,29],score:[70,78,32]}
 };
 const placements={...base,...variants[preset]};
 const proportions={character:1.24,jacket:1,title:.238,chart:.19,score:.26,rank:.55,lamp:.52,judges:.155,player:.248,note:.28};
 const {width,height}=handcamSizes[ratio];
 return Object.keys(handcamNames).map(key=>{
  const [x,y,percent,angle=0]=placements[key],w=width*percent/100;
  const on=key==='character'?preset==='portrait':['title','jacket','chart'].includes(key)||(['score','rank','lamp'].includes(key)&&preset!=='quiet');
  return {key,x:x*width/100,y:y*height/100,w,h:w*proportions[key],angle,scale:1,on,opacity:1};
 });
}

function handcamActive(layer,draft,source){
 if(!layer.on||(draft.spoiler&&handcamSensitive.includes(layer.key)))return false;
 switch(layer.key){
  case 'character':return !!draft.character;
  case 'player':return !!draft.hasPlayer;
  case 'score':case 'rank':return Number.isInteger(source.score);
  case 'lamp':return !!(source.full_combo||source.full_chain);
  case 'note':return !!draft.note.trim();
  case 'judges':return Object.values(source.judges).some(Number.isInteger);
  default:return true;
 }
}

function handcamFill(ctx,img,w,h,zoom=1,align=.5,horizontal=.5){
 const iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;
 const factor=Math.max(w/iw,h/ih)*zoom;
 ctx.drawImage(img,(w-iw*factor)*horizontal,(h-ih*factor)*align,iw*factor,ih*factor);
}

function handcamBackdrop(canvas,draft,assets){
 const ctx=canvas.getContext('2d'),{width:w,height:h}=canvas,bg=draft.background;
 ctx.clearRect(0,0,w,h);
 if(bg==='transparent')return;
 if(bg==='file'&&assets.file){
  handcamFill(ctx,assets.file,w,h,draft.zoom,draft.pan,draft.panX);
 }else if(bg==='blur'&&assets.jacket){
  ctx.save();ctx.filter='blur(20px)';handcamFill(ctx,assets.jacket,w,h,1.18);ctx.restore();
 }else{
  drawCardBackdrop(canvas,{layout:'poster',theme:draft.theme,background:bg==='theme'?'theme':'solid',tint:draft.tint},assets.images);
 }
 if(bg==='solid')return;
 const reverse=draft.preset==='portrait',live=draft.preset==='live',vertical=w<h;
 const shade=ctx.createLinearGradient(0,0,vertical||live?0:w,vertical||live?h:0);
 const dark='rgba(9,9,32,.82)',light='rgba(13,11,43,.12)';
 shade.addColorStop(0,live?'rgba(8,9,22,.55)':reverse&&!vertical?dark:light);
 shade.addColorStop(live ? .48 : .36,live?'rgba(12,11,28,0)':reverse&&!vertical?'rgba(14,15,44,.67)':'rgba(12,11,28,.27)');
 shade.addColorStop(1,reverse&&!vertical?light:dark);
 ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
 if(live||bg==='file')return;
 // 斜切的细线随谱面封面转向，给文字保留整块暗面。
 const gradient=ctx.createLinearGradient(0,0,w,h);
 ['#70faff','#f6f4ff','#fc93f2','#ffdf80'].forEach((c,i)=>gradient.addColorStop(i/3,c));
 ctx.save();ctx.fillStyle=gradient;
 if(draft.preset==='limit'){
  // 仅用光带突出分数，成绩和 AJC 始终由实际数据决定。
  ctx.globalAlpha=.28;
  ctx.transform(1,0,-.36,1,w*.16,0);
  for(const [x,width] of [[.04,.15],[.204,.007],[.26,.032],[.79,.003],[.825,.054],[.89,.18]])ctx.fillRect(w*x,0,w*width,h);
  ctx.globalAlpha=.86;
  ctx.fillRect(0,h*.026,w,h*.005);ctx.fillRect(0,h*.965,w,h*.005);
 }
 const dir=reverse&&!vertical?-1:1;
 if(dir<0){ctx.translate(w,0);ctx.scale(-1,1);}
 ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(w*.29,0);ctx.lineTo(w*.27,9);ctx.lineTo(0,9);ctx.fill();
 ctx.beginPath();ctx.moveTo(w,h);ctx.lineTo(w*.61,h);ctx.lineTo(w*.63,h-10);ctx.lineTo(w,h-10);ctx.fill();
 ctx.restore();
}

function handcamText(ctx,text,x,y,w,size,color,outline=0,italic=false){
 ctx.save();
 ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.font=(italic?'italic ':'')+shareCanvasFont108(Math.round(size),900);
 ctx.lineJoin='round';
 if(outline){ctx.strokeStyle='#13122e';ctx.lineWidth=outline;ctx.strokeText(text,x,y,w);}
 ctx.fillStyle=color;ctx.fillText(text,x,y,w);
 ctx.restore();
}
function handcamDrawLayer(ctx,layer,draft,source,assets){
 const {w,h,key}=layer,mid=w/2;
 const {score,title,artist,level_index:diff,level,constant}=source;
 const white='#fff',mint='#86f6ff';
 ctx.save();ctx.translate(layer.x,layer.y);ctx.rotate(layer.angle*Math.PI/180);
 ctx.scale(layer.scale,layer.scale);ctx.translate(-mid,-h/2);
 ctx.globalAlpha=layer.opacity;
 const plate=(color,r=8)=>{ctx.fillStyle=color;shareCanvasRound(ctx,0,0,w,h,r);ctx.fill();};
 const shadow=()=>{ctx.shadowColor='#0c072986';ctx.shadowOffsetY=6;ctx.shadowBlur=14;};
 switch(key){
  case 'character':
   if(!assets.character)break;
   ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
   if(draft.mirror){ctx.translate(w,0);ctx.scale(-1,1);}
   if(draft.crop===1)shareCanvasImageContain108(ctx,assets.character,0,0,w,h);
   else handcamFill(ctx,assets.character,w,h,draft.crop,draft.focus);
   break;
  case 'jacket':{
   if(draft.shadow)shadow();
   const b=draft.border;
   if(b){ctx.fillStyle='#fcfcff';shareCanvasRound(ctx,-b,-b,w+2*b,h+2*b,b+4);ctx.fill();ctx.shadowColor='transparent';}
   shareCanvasImage(ctx,assets.jacket,0,0,w,h,true,5);
   break;
  }
  case 'chart':{
   // CHUNITHM 难度色以及当前曲库提供的定数。
   const color=COLORS[diff]||COLORS[5],g=ctx.createLinearGradient(0,0,w,h);
   g.addColorStop(0,color);g.addColorStop(1,'#191536');plate(g,h*.13);
   ctx.fillStyle=mint;ctx.fillRect(0,0,w*.015,h);
   const constantLabel=Number.isFinite(constant)?'  /  '+constant.toFixed(1):'';
   handcamText(ctx,DIFF[diff]||'CHUNITHM',w*.30,h*.54,w*.49,h*.48,white,0,true);
   handcamText(ctx,(level??'')+constantLabel,w*.77,h*.54,w*.4,h*.49,'#fff396');
   break;
  }
  case 'title':{
   const showArtist=artist&&draft.artist;
   shadow();
   handcamText(ctx,title,mid,h*(showArtist ? .38 : .53),w,h*.56,draft.color,draft.outline);
   if(showArtist)handcamText(ctx,artist,mid,h*.85,w*.94,h*.206,mint,2);
   break;
  }
  case 'score':{
   const digits=draft.format==='raw'?String(score):score.toLocaleString('en-US');
   const fill=draft.format==='white'?white:shareCanvasScoreColor108(ctx,score,0,0,w,{isDark:true});
   if(draft.preset==='limit'){
    const metal=ctx.createLinearGradient(0,0,0,h);
    ['#74eaff','#ffffff','#707289','#ffffff','#a58eed'].forEach((c,i)=>metal.addColorStop(i/4,c));
    handcamText(ctx,digits,mid,h*.58,w*.97,h*.91,metal,h*.119,true);
   }
   shadow();
   handcamText(ctx,digits,mid,h*.58,w*.97,h*.91,fill,h*.077,true);
   break;
  }
  case 'rank':
   shadow();
   if(assets.rank)shareCanvasImageContain108(ctx,assets.rank,0,0,w,h);
   else handcamText(ctx,gradeLabel(score),mid,h*.52,w,h*.82,'#ffec94',7,true);
   break;
  case 'lamp':{
   const badges=[source.full_combo,source.full_chain].filter(Boolean);
   shadow();
   badges.forEach((id,i)=>{
    const bh=h/badges.length,icon=assets[id];
    if(icon)shareCanvasImageContain108(ctx,icon,0,i*bh,w,bh);
    else handcamText(ctx,handcamBadges[id],mid,(i+.5)*bh,w,bh*.53,'#fff2a4',4,true);
   });
   break;
  }
  case 'judges':{
   const keys=Object.keys(handcamJudgeLabels).filter(k=>Number.isInteger(source.judges[k])),cell=w/keys.length;
   plate('rgba(9,10,35,.86)');
   keys.forEach((k,i)=>{
    handcamText(ctx,handcamJudgeLabels[k],(i+.5)*cell,h*.32,cell*.88,h*.24,k==='miss'||k==='late'?'#ff93a2':mint);
    handcamText(ctx,String(source.judges[k]),(i+.5)*cell,h*.74,cell*.88,h*.42,white);
   });
   break;
  }
  case 'player':{
   const {model,images}=assets;
   if(!model)break;
   shareCanvasBoard(ctx,{board:model.board,theme:draft.theme},0,0,w,h,12);
   shareCanvasImage(ctx,images.get('avatar'),h*.08,h*.08,h*.84,h*.84,true,8);
   // 复用称号绘制的原始尺寸，再缩放到信息栏的安全区。
   ctx.save();ctx.translate(w*.27,h*.09);ctx.scale(w*.68/470,h*.34/54);
   shareCanvasTrophyPlate108(ctx,model,images,0,0,470,54);
   ctx.restore();
   handcamText(ctx,model.name,w*.48,h*.69,w*.4,h*.295,white,4);
   handcamText(ctx,Number.isFinite(model.rating)?fixed(model.rating):'—',w*.83,h*.7,w*.26,h*.30,'#fff498',4,true);
   break;
  }
  case 'note':
   shadow();handcamText(ctx,draft.note,mid,h*.55,w,h*.71,draft.ink,8,true);break;
 }
 ctx.restore();
}
