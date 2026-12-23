// The five possession boards on a canvas. Shared by the export pictures, the renderer and the annual report.
function shareCanvasRound(ctx,x,y,w,h,r=18){
 ctx.beginPath();if(typeof ctx.roundRect==='function')ctx.roundRect(x,y,w,h,r);else{const k=Math.min(r,w/2,h/2);ctx.moveTo(x+k,y);ctx.arcTo(x+w,y,x+w,y+h,k);ctx.arcTo(x+w,y+h,x,y+h,k);ctx.arcTo(x,y+h,x,y,k);ctx.arcTo(x,y,x+w,y,k);ctx.closePath();}
}
const SHARE_BOARD_STYLES108={
 none:{
  id:'none',label:'无底板',badge:'无底板',en:'STANDARD',
  stops:['#ffffff','#f5f8fd','#ebf1fa'],
  border:'#cbd5e1',ink:'#1e293b',muted:'#52627a',accent:'#0284c7',
  cutDark:'rgba(148, 163, 184, 0.06)',cutBright:'rgba(255, 255, 255, 0.52)',
  frostBg:'rgba(255, 255, 255, 0.62)',kpiBg:'rgba(255, 255, 255, 0.86)',
  shadow:'rgba(30, 41, 59, 0.14)',pillBg:'rgba(255, 255, 255, 0.92)'
 },
 silver:{
  id:'silver',label:'银底',badge:'银底',en:'SILVER',
  stops:['#fafdff','#d2effd','#f4fbff','#a2dcf8','#e4f7ff'],
  border:'#6eb9dc',ink:'#10354b',muted:'#285670',accent:'#0284c7',
  cutDark:'rgba(56, 165, 214, 0.08)',cutBright:'rgba(255, 255, 255, 0.58)',
  frostBg:'rgba(248, 253, 255, 0.42)',kpiBg:'rgba(255, 255, 255, 0.78)',
  shadow:'rgba(56, 165, 214, 0.28)',pillBg:'rgba(248, 253, 255, 0.92)'
 },
 gold:{
  id:'gold',label:'金底',badge:'金底',en:'GOLD',
  stops:['#fffee8','#ffe46e','#fff9c8','#ffd038','#fff4ac'],
  border:'#e4a914',ink:'#4a2d03',muted:'#70490c',accent:'#b45309',
  cutDark:'rgba(217, 152, 12, 0.08)',cutBright:'rgba(255, 255, 255, 0.56)',
  frostBg:'rgba(255, 254, 244, 0.40)',kpiBg:'rgba(255, 254, 246, 0.80)',
  shadow:'rgba(224, 152, 12, 0.28)',pillBg:'rgba(255, 253, 238, 0.92)'
 },
 platina:{
  id:'platina',label:'白金底',badge:'白金底',en:'PLATINA',
  stops:['#ffffff','#fffff7','#fff5d8','#ffe9b0','#fff4d8','#fffdf5'],
  border:'#d4b970',ink:'#382a14',muted:'#665132',accent:'#9a6d18',
  cutDark:'rgba(212, 185, 112, 0.10)',cutBright:'rgba(255, 255, 255, 0.72)',
  frostBg:'rgba(255, 253, 245, 0.46)',kpiBg:'rgba(255, 253, 246, 0.84)',
  shadow:'rgba(212, 185, 112, 0.30)',pillBg:'rgba(255, 252, 242, 0.95)'
 },
 rainbow:{
  id:'rainbow',label:'虹底',badge:'虹底',en:'RAINBOW',
  stops:['#ffdef9','#e0d4ff','#c4f0ff','#befce0','#fff7ba','#ffdce9'],
  border:'#b49ef0',ink:'#241942',muted:'#4b3d70',accent:'#d91c7c',
  cutDark:'rgba(139, 92, 246, 0.07)',cutBright:'rgba(255, 255, 255, 0.62)',
  frostBg:'rgba(255, 255, 255, 0.42)',kpiBg:'rgba(255, 255, 255, 0.80)',
  shadow:'rgba(154, 122, 232, 0.28)',pillBg:'rgba(255, 255, 255, 0.92)'
 }
};
function shareBoardSpec108(board,theme){
 if(board&&board!=='none')return SHARE_BOARD_STYLES108[board]||SHARE_BOARD_STYLES108.none;
 // Only a card without a board depends on the export theme.
 const ts=shareExportThemeSpec108(theme);
 if(ts?.id==='mystery'){
  return {
   id:'none',label:'金榜御赐',badge:'金榜御赐',en:'VIP18 IMPERIAL',isDark:false,
   stops:['#7a1008','#b8480c','#d98e14','#8b160a'],
   border:'#ffd84d',ink:'#240d00',muted:'#662b04',accent:'#b45309',
   cutDark:'rgba(76, 12, 0, 0.22)',cutBright:'rgba(255, 244, 178, 0.34)',
   frostBg:'rgba(255, 250, 232, 0.95)',kpiBg:'rgba(255, 249, 226, 0.96)',
   shadow:'rgba(46, 6, 0, 0.56)',pillBg:'rgba(255, 248, 220, 0.96)',
   strokeColor:'#d99b18',avatarRim:'#ffd84d',
   specA:'rgba(255, 250, 200, 0.48)',specB:'rgba(255, 210, 72, 0.40)',
   topGlint:'rgba(255, 252, 224, 0.52)',innerRim:'rgba(255, 245, 186, 0.72)'
  };
 }
 if(ts?.isDark){
  if(ts.id==='star'){
   return {
    id:'none',label:'无底板',badge:'无底板',en:'STANDARD',isDark:true,
    stops:['#22101d','#160e24','#24101f'],
    border:'rgba(251, 191, 36, 0.56)',ink:'#fff8ec',muted:'#d8c5b4',accent:'#fbbf24',
    cutDark:'rgba(0, 0, 0, 0.30)',cutBright:'rgba(251, 191, 36, 0.14)',
    frostBg:'rgba(18, 9, 18, 0.68)',kpiBg:'rgba(26, 13, 26, 0.90)',
    shadow:'rgba(0, 0, 0, 0.56)',pillBg:'rgba(24, 11, 22, 0.94)',
    strokeColor:'rgba(251, 191, 36, 0.34)',avatarRim:'rgba(251, 191, 36, 0.56)',
    specA:'rgba(251, 191, 36, 0.24)',specB:'rgba(244, 63, 94, 0.22)',
    topGlint:'rgba(251, 191, 36, 0.16)',innerRim:'rgba(251, 191, 36, 0.26)'
   };
  }
  return {
   id:'none',label:'无底板',badge:'无底板',en:'STANDARD',isDark:true,
   stops:['#1a2233','#131a27','#1d2538'],
   border:'rgba(72, 214, 172, 0.52)',ink:'#f1faf9',muted:'#a4c2cb',accent:'#34f5b5',
   cutDark:'rgba(0, 0, 0, 0.28)',cutBright:'rgba(52, 245, 181, 0.12)',
   frostBg:'rgba(13, 18, 28, 0.68)',kpiBg:'rgba(20, 27, 40, 0.90)',
   shadow:'rgba(0, 0, 0, 0.52)',pillBg:'rgba(18, 25, 37, 0.94)',
   strokeColor:'rgba(72, 214, 172, 0.34)',avatarRim:'rgba(52, 245, 181, 0.56)',
   specA:'rgba(52, 245, 181, 0.22)',specB:'rgba(181, 124, 255, 0.20)',
   topGlint:'rgba(52, 245, 181, 0.16)',innerRim:'rgba(72, 214, 172, 0.26)'
  };
 }
 return SHARE_BOARD_STYLES108.none;
}
function shareCanvasBoard(ctx,model,x,y,w,h,radius=26){
 const bs=shareBoardSpec108(model?.board,model?.theme);
 const g=ctx.createLinearGradient(x,y,x+w,y+h*0.85);
 bs.stops.forEach((c,i)=>g.addColorStop(i/(bs.stops.length-1),c));
 ctx.save();
 ctx.shadowColor=bs.shadow;
 ctx.shadowBlur=28;ctx.shadowOffsetY=10;
 ctx.fillStyle=g;shareCanvasRound(ctx,x,y,w,h,radius);ctx.fill();
 ctx.restore();

 // Authentic diagonal crystal cuts & luminous specular beams clipped to board
 ctx.save();shareCanvasRound(ctx,x,y,w,h,radius);ctx.clip();
 if(bs.id==='platina'){
  // Official Platinum: ivory-white crown + pale champagne pearl corners (no silver-blue wash)
  const crown=ctx.createRadialGradient(x+w*0.20,y+h*0.08,10,x+w*0.20,y+h*0.08,w*0.56);
  crown.addColorStop(0,'rgba(255,255,255,0.96)');crown.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=crown;ctx.fillRect(x,y,w,h);
  const pearl=ctx.createRadialGradient(x+w*0.86,y+h*0.18,10,x+w*0.86,y+h*0.18,w*0.48);
  pearl.addColorStop(0,'rgba(255,242,198,0.58)');pearl.addColorStop(1,'rgba(255,242,198,0)');
  ctx.fillStyle=pearl;ctx.fillRect(x,y,w,h);
 }
 // Subtle diagonal crystal shadow cut
 ctx.fillStyle=bs.cutDark;
 ctx.beginPath();ctx.moveTo(x+w*0.26,y);ctx.lineTo(x+w*0.33,y);ctx.lineTo(x+w*0.14,y+h);ctx.lineTo(x+w*0.07,y+h);ctx.fill();
 // Primary glossy diagonal crystal beam
 ctx.fillStyle=bs.cutBright;
 ctx.beginPath();ctx.moveTo(x+w*0.33,y);ctx.lineTo(x+w*0.49,y);ctx.lineTo(x+w*0.30,y+h);ctx.lineTo(x+w*0.14,y+h);ctx.fill();
 // Razor-sharp specular core highlight line
 ctx.fillStyle=bs.isDark?(bs.specA||'rgba(52,245,181,0.22)'):'rgba(255,255,255,0.68)';
 ctx.beginPath();ctx.moveTo(x+w*0.33,y);ctx.lineTo(x+w*0.346,y);ctx.lineTo(x+w*0.156,y+h);ctx.lineTo(x+w*0.14,y+h);ctx.fill();
 // Secondary right prism sheen
 ctx.fillStyle=bs.cutBright;
 ctx.beginPath();ctx.moveTo(x+w*0.72,y);ctx.lineTo(x+w*0.82,y);ctx.lineTo(x+w*0.63,y+h);ctx.lineTo(x+w*0.53,y+h);ctx.fill();
 ctx.fillStyle=bs.isDark?(bs.specB||'rgba(181,124,255,0.20)'):'rgba(255,255,255,0.52)';
 ctx.beginPath();ctx.moveTo(x+w*0.84,y);ctx.lineTo(x+w*0.862,y);ctx.lineTo(x+w*0.672,y+h);ctx.lineTo(x+w*0.65,y+h);ctx.fill();
 // Top glass specular gloss
 const topGlint=ctx.createLinearGradient(x,y,x,y+36);
 topGlint.addColorStop(0,bs.isDark?(bs.topGlint||'rgba(52,245,181,0.16)'):'rgba(255,255,255,0.62)');topGlint.addColorStop(1,'rgba(255,255,255,0)');
 ctx.fillStyle=topGlint;ctx.fillRect(x,y,w,36);
 ctx.restore();

 // Crisp metallic outer border + soft inner rim
 if(model?.theme==='mystery'){
  mysteryDrawGoldFrame232(ctx,x,y,w,h,radius,{lineWidth:4.2,corners:true,rubies:true,rubyRadius:8,sparks:true,sparkSize:20});
 }else{
  ctx.save();
  ctx.strokeStyle=bs.border;ctx.lineWidth=2.5;
  shareCanvasRound(ctx,x,y,w,h,radius);ctx.stroke();
  ctx.strokeStyle=bs.isDark?(bs.innerRim||'rgba(72,214,172,0.26)'):'rgba(255,255,255,0.78)';ctx.lineWidth=1.5;
  shareCanvasRound(ctx,x+2,y+2,w-4,h-4,Math.max(4,radius-2));ctx.stroke();
  ctx.restore();
 }
}
