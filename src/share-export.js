// User-triggered PNG exports (v107.12 Studio Redesign).
// Strict 5 songs/row layout, bespoke X-VERSE-X & MATE poster themes, official SEGA artwork & badges.
// All artwork stays same-origin; unavailable images gracefully degrade to clean vector placeholders.
let shareExportRun=0;
let shareExportObjectURL=null;
let shareExportAbort103=null,shareExportManifest103=null;

const SHARE_EXPORT_THEMES108={
 xvx:{
  id:'xvx',
  name:'X-VERSE-X',
  badge:'X-VERSE-X',
  bgStops:['#cbf5ff','#dcf0ff','#e7e1ff','#f4dcf6','#d6f3ff'],
  glowA:'rgba(56, 189, 248, 0.24)',
  glowB:'rgba(168, 85, 247, 0.20)',
  glowC:'rgba(45, 212, 191, 0.18)',
  gridColor:'rgba(255, 255, 255, 0.36)',
  stripeColor:'rgba(255, 255, 255, 0.40)',
  accentBar:['#22d3ee','#6366f1','#c084fc','#f472b6','#34d399'],
  ink:'#231a3a',
  inkSub:'#584b78',
  inkMuted:'#7a6b9a',
  pillBg:'rgba(240, 243, 253, 0.86)',
  pillBorder:'rgba(148, 128, 206, 0.44)',
  pillText:'#382863',
  cardBg:'rgba(227, 232, 248, 0.87)',
  cardBgTop:'rgba(239, 242, 252, 0.91)',
  cardBorder:'rgba(146, 130, 206, 0.44)',
  cardShadow:'rgba(36, 26, 74, 0.11)',
  cardDivider:'rgba(142, 126, 198, 0.28)',
  sectionBg:'rgba(238, 241, 252, 0.86)',
  sectionBorder:'rgba(148, 126, 208, 0.44)',
  sectionAccent:'#7c3aed',
  sectionAccentAlt:'#06b6d4',
  sectionIcon:'✦',
  rankChipBg:'rgba(30, 22, 54, 0.84)',
  kpiBg:'rgba(238, 241, 252, 0.84)',
  kpiBorder:'rgba(152, 132, 210, 0.36)',
  watermark:'X',
  scoreNormal:'#2c2147',
  footerInk:'#554873'
 },
 mate:{
  id:'mate',
  name:'MATE',
  badge:'MATE',
  bgStops:['#fff1a0','#fff9d2','#ffebd2','#fff1aa','#ffe4c2'],
  glowA:'rgba(255, 198, 36, 0.26)',
  glowB:'rgba(255, 114, 148, 0.20)',
  glowC:'rgba(255, 162, 56, 0.18)',
  gridColor:'rgba(255, 190, 56, 0.20)',
  stripeColor:'rgba(255, 255, 255, 0.48)',
  accentBar:['#ff5e7e','#ff8c38','#ffd426','#ff8c38','#ff5e7e'],
  ink:'#3c2309',
  inkSub:'#784d1a',
  inkMuted:'#946326',
  pillBg:'rgba(250, 244, 224, 0.89)',
  pillBorder:'rgba(222, 158, 46, 0.48)',
  pillText:'#683804',
  cardBg:'rgba(244, 233, 204, 0.88)',
  cardBgTop:'rgba(250, 243, 222, 0.92)',
  cardBorder:'rgba(220, 158, 52, 0.46)',
  cardShadow:'rgba(154, 88, 10, 0.13)',
  cardDivider:'rgba(210, 152, 52, 0.28)',
  sectionBg:'rgba(249, 241, 218, 0.88)',
  sectionBorder:'rgba(224, 156, 44, 0.48)',
  sectionAccent:'#ea580c',
  sectionAccentAlt:'#f59e0b',
  sectionIcon:'✦',
  rankChipBg:'rgba(76, 40, 6, 0.86)',
  kpiBg:'rgba(249, 242, 220, 0.86)',
  kpiBorder:'rgba(220, 158, 48, 0.40)',
  watermark:'M',
  scoreNormal:'#4a2a0b',
  footerInk:'#744914'
 },
 luminous:{
  id:'luminous',
  name:'LUMINOUS',
  badge:'LUMINOUS',
  bgStops:['#d4f4ff','#eef8ff','#fdf2fb','#ffd9ef','#fff3d6'],
  glowA:'rgba(6, 182, 212, 0.24)',
  glowB:'rgba(236, 72, 153, 0.22)',
  glowC:'rgba(245, 158, 11, 0.18)',
  gridColor:'rgba(255, 255, 255, 0.42)',
  stripeColor:'rgba(255, 255, 255, 0.50)',
  accentBar:['#06b6d4','#38bdf8','#ec4899','#f59e0b','#06b6d4'],
  ink:'#171633',
  inkSub:'#382f5c',
  inkMuted:'#5b4e7d',
  pillBg:'rgba(246, 239, 249, 0.88)',
  pillBorder:'rgba(224, 82, 152, 0.40)',
  pillText:'#9d174d',
  cardBg:'rgba(236, 228, 244, 0.87)',
  cardBgTop:'rgba(245, 238, 249, 0.91)',
  cardBorder:'rgba(218, 92, 156, 0.36)',
  cardShadow:'rgba(23, 22, 51, 0.11)',
  cardDivider:'rgba(214, 92, 156, 0.24)',
  sectionBg:'rgba(244, 237, 248, 0.87)',
  sectionBorder:'rgba(222, 86, 154, 0.38)',
  sectionAccent:'#db2777',
  sectionAccentAlt:'#06b6d4',
  sectionIcon:'✦',
  rankChipBg:'rgba(23, 22, 51, 0.88)',
  kpiBg:'rgba(244, 238, 248, 0.86)',
  kpiBorder:'rgba(6, 182, 212, 0.34)',
  watermark:'LMN',
  scoreNormal:'#171633',
  footerInk:'#46396b',
  isDark:false
 },
 sun:{
  id:'sun',
  name:'SUN',
  badge:'SUN',
  bgStops:['#1b6bd8','#38bdf8','#bae6fd','#f0f9ff','#fef9c3'],
  glowA:'rgba(14, 165, 233, 0.28)',
  glowB:'rgba(251, 191, 36, 0.26)',
  glowC:'rgba(249, 115, 22, 0.20)',
  gridColor:'rgba(56, 189, 248, 0.16)',
  stripeColor:'rgba(255, 255, 255, 0.50)',
  accentBar:['#0284c7','#38bdf8','#fde047','#f59e0b','#f97316'],
  ink:'#0b2240',
  inkSub:'#24456b',
  inkMuted:'#4b6e94',
  headerInk:'#ffffff',
  headerSub:'#e0f2fe',
  pillBg:'rgba(237, 246, 253, 0.89)',
  pillBorder:'rgba(56, 189, 248, 0.46)',
  pillText:'#0369a1',
  cardBg:'rgba(222, 237, 250, 0.88)',
  cardBgTop:'rgba(236, 245, 253, 0.92)',
  cardBorder:'rgba(56, 176, 236, 0.42)',
  cardShadow:'rgba(7, 46, 108, 0.13)',
  cardDivider:'rgba(56, 172, 232, 0.26)',
  sectionBg:'rgba(235, 244, 252, 0.88)',
  sectionBorder:'rgba(56, 182, 242, 0.44)',
  sectionAccent:'#0284c7',
  sectionAccentAlt:'#f59e0b',
  sectionIcon:'✦',
  rankChipBg:'rgba(11, 34, 64, 0.88)',
  kpiBg:'rgba(234, 244, 252, 0.87)',
  kpiBorder:'rgba(56, 182, 242, 0.38)',
  watermark:'SUN',
  scoreNormal:'#0b2240',
  footerInk:'#24456b',
  isDark:false
 },
 new:{
  id:'new',
  name:'NEW',
  badge:'NEW',
  bgStops:['#daf7ff','#f1fcff','#fafdff','#f4ffea','#daf6ff'],
  glowA:'rgba(0, 180, 216, 0.26)',
  glowB:'rgba(183, 230, 0, 0.24)',
  glowC:'rgba(250, 204, 21, 0.22)',
  gridColor:'rgba(0, 168, 212, 0.14)',
  stripeColor:'rgba(255, 255, 255, 0.54)',
  accentBar:['#00b4d8','#02d3ff','#b7e600','#facc15','#00b4d8'],
  ink:'#0c2238',
  inkSub:'#2b4a66',
  inkMuted:'#52708a',
  pillBg:'rgba(236, 247, 250, 0.89)',
  pillBorder:'rgba(0, 174, 210, 0.44)',
  pillText:'#0c2238',
  cardBg:'rgba(222, 241, 246, 0.88)',
  cardBgTop:'rgba(236, 248, 250, 0.92)',
  cardBorder:'rgba(0, 168, 206, 0.42)',
  cardShadow:'rgba(12, 34, 56, 0.11)',
  cardDivider:'rgba(0, 162, 198, 0.26)',
  sectionBg:'rgba(235, 247, 250, 0.88)',
  sectionBorder:'rgba(0, 174, 210, 0.44)',
  sectionAccent:'#0092b3',
  sectionAccentAlt:'#92c400',
  sectionIcon:'✦',
  rankChipBg:'rgba(12, 34, 56, 0.88)',
  kpiBg:'rgba(234, 246, 249, 0.87)',
  kpiBorder:'rgba(0, 168, 206, 0.38)',
  watermark:'NEW',
  scoreNormal:'#0c2238',
  footerInk:'#2b4a66',
  isDark:false
 },
 paradiselost:{
  id:'paradiselost',
  name:'PARADISE LOST',
  badge:'PARADISE LOST',
  bgStops:['#141923','#1d2330','#181e2a','#221f32','#131822'],
  glowA:'rgba(52, 245, 181, 0.22)',
  glowB:'rgba(181, 124, 255, 0.24)',
  glowC:'rgba(14, 165, 233, 0.18)',
  gridColor:'rgba(52, 245, 181, 0.14)',
  stripeColor:'rgba(181, 124, 255, 0.16)',
  accentBar:['#34f5b5','#0ea5e9','#b57cff','#e6f028','#34f5b5'],
  ink:'#f1faf9',
  inkSub:'#b0cbd2',
  inkMuted:'#86a5b2',
  headerInk:'#f4fbfa',
  headerSub:'#6efcd0',
  pillBg:'rgba(18, 25, 36, 0.92)',
  pillBorder:'rgba(72, 214, 172, 0.48)',
  pillText:'#e6f7f4',
  cardBg:'rgba(17, 23, 34, 0.92)',
  cardBgTop:'rgba(26, 35, 50, 0.96)',
  cardBorder:'rgba(72, 214, 172, 0.42)',
  cardShadow:'rgba(0, 0, 0, 0.48)',
  cardDivider:'rgba(114, 160, 182, 0.24)',
  sectionBg:'rgba(18, 25, 37, 0.92)',
  sectionBorder:'rgba(72, 214, 172, 0.46)',
  sectionAccent:'#34f5b5',
  sectionAccentAlt:'#b57cff',
  sectionIcon:'◆',
  rankChipBg:'rgba(11, 16, 25, 0.94)',
  kpiBg:'rgba(18, 25, 37, 0.92)',
  kpiBorder:'rgba(72, 214, 172, 0.40)',
  watermark:'PL',
  scoreNormal:'#eef8f7',
  footerInk:'#d2ece8',
  isDark:true
 },
 crystal:{
  id:'crystal',
  name:'CRYSTAL',
  badge:'CRYSTAL',
  bgStops:['#b7e9ff','#d6f4ff','#eef9ff','#e5e4ff','#cef7f3'],
  glowA:'rgba(56, 189, 248, 0.28)',
  glowB:'rgba(45, 212, 191, 0.24)',
  glowC:'rgba(167, 139, 250, 0.20)',
  gridColor:'rgba(255, 255, 255, 0.44)',
  stripeColor:'rgba(255, 255, 255, 0.48)',
  accentBar:['#2dd4bf','#38bdf8','#818cf8','#a78bfa','#2dd4bf'],
  ink:'#102340',
  inkSub:'#2a4a73',
  inkMuted:'#4d6e96',
  pillBg:'rgba(236, 245, 252, 0.88)',
  pillBorder:'rgba(56, 182, 242, 0.46)',
  pillText:'#0b4f78',
  cardBg:'rgba(221, 236, 249, 0.87)',
  cardBgTop:'rgba(235, 244, 252, 0.91)',
  cardBorder:'rgba(56, 178, 238, 0.44)',
  cardShadow:'rgba(16, 35, 64, 0.11)',
  cardDivider:'rgba(56, 176, 234, 0.27)',
  sectionBg:'rgba(234, 244, 252, 0.87)',
  sectionBorder:'rgba(45, 204, 184, 0.44)',
  sectionAccent:'#0284c7',
  sectionAccentAlt:'#14b8a6',
  sectionIcon:'❖',
  rankChipBg:'rgba(16, 35, 64, 0.86)',
  kpiBg:'rgba(233, 243, 251, 0.86)',
  kpiBorder:'rgba(56, 180, 240, 0.38)',
  watermark:'CRYS',
  scoreNormal:'#102340',
  footerInk:'#2a4a73',
  isDark:false
 },
 amazon:{
  id:'amazon',
  name:'AMAZON',
  badge:'AMAZON',
  bgStops:['#e6fdf3','#c8f6e2','#a2eccb','#e8fae8','#f6f9d2'],
  glowA:'rgba(16, 185, 129, 0.24)',
  glowB:'rgba(250, 204, 21, 0.24)',
  glowC:'rgba(20, 184, 166, 0.20)',
  gridColor:'rgba(16, 185, 129, 0.16)',
  stripeColor:'rgba(255, 255, 255, 0.44)',
  accentBar:['#10b981','#14b8a6','#84cc16','#facc15','#059669'],
  ink:'#0e2b20',
  inkSub:'#2b5443',
  inkMuted:'#4b7362',
  headerInk:'#0b241b',
  headerSub:'#047857',
  pillBg:'rgba(236, 247, 241, 0.88)',
  pillBorder:'rgba(16, 176, 124, 0.44)',
  pillText:'#065f46',
  cardBg:'rgba(220, 240, 230, 0.88)',
  cardBgTop:'rgba(235, 247, 240, 0.92)',
  cardBorder:'rgba(16, 174, 122, 0.42)',
  cardShadow:'rgba(10, 62, 42, 0.12)',
  cardDivider:'rgba(16, 170, 120, 0.26)',
  sectionBg:'rgba(234, 246, 239, 0.87)',
  sectionBorder:'rgba(16, 176, 124, 0.44)',
  sectionAccent:'#059669',
  sectionAccentAlt:'#eab308',
  sectionIcon:'✦',
  rankChipBg:'rgba(14, 43, 32, 0.86)',
  kpiBg:'rgba(233, 245, 238, 0.86)',
  kpiBorder:'rgba(16, 176, 124, 0.38)',
  watermark:'AMZ',
  scoreNormal:'#0e2b20',
  footerInk:'#2b5443',
  isDark:false
 },
 star:{
  id:'star',
  name:'STAR',
  badge:'STAR',
  bgStops:['#1c0b14','#140d20','#120f24','#240e1c','#0d0916'],
  glowA:'rgba(251, 191, 36, 0.24)',
  glowB:'rgba(225, 29, 72, 0.24)',
  glowC:'rgba(56, 189, 248, 0.18)',
  gridColor:'rgba(251, 191, 36, 0.14)',
  stripeColor:'rgba(244, 63, 94, 0.16)',
  accentBar:['#e11d48','#fbbf24','#fde047','#38bdf8','#fbbf24'],
  ink:'#fff8ec',
  inkSub:'#e6d8c5',
  inkMuted:'#b8a9be',
  headerInk:'#fff8ec',
  headerSub:'#fbbf24',
  pillBg:'rgba(28, 11, 20, 0.92)',
  pillBorder:'rgba(251, 191, 36, 0.50)',
  pillText:'#fef3c7',
  cardBg:'rgba(22, 13, 28, 0.92)',
  cardBgTop:'rgba(34, 17, 34, 0.96)',
  cardBorder:'rgba(251, 191, 36, 0.44)',
  cardShadow:'rgba(0, 0, 0, 0.54)',
  cardDivider:'rgba(251, 191, 36, 0.24)',
  sectionBg:'rgba(26, 12, 24, 0.92)',
  sectionBorder:'rgba(251, 191, 36, 0.48)',
  sectionAccent:'#fbbf24',
  sectionAccentAlt:'#f43f5e',
  sectionIcon:'★',
  rankChipBg:'rgba(18, 9, 18, 0.94)',
  kpiBg:'rgba(26, 14, 28, 0.92)',
  kpiBorder:'rgba(251, 191, 36, 0.42)',
  watermark:'STAR',
  scoreNormal:'#fff8ec',
  footerInk:'#f3e2c6',
  isDark:true
 },
 air:{
  id:'air',
  name:'AIR',
  badge:'AIR',
  bgStops:['#d8f3ff','#eefaff','#ffffff','#fdf2f8','#e0f5ff'],
  glowA:'rgba(56, 189, 248, 0.26)',
  glowB:'rgba(236, 72, 153, 0.20)',
  glowC:'rgba(250, 204, 21, 0.20)',
  gridColor:'rgba(56, 189, 248, 0.16)',
  stripeColor:'rgba(255, 255, 255, 0.52)',
  accentBar:['#0ea5e9','#38bdf8','#f472b6','#facc15','#0ea5e9'],
  ink:'#0d2642',
  inkSub:'#2b4e73',
  inkMuted:'#567799',
  pillBg:'rgba(238, 246, 252, 0.89)',
  pillBorder:'rgba(56, 182, 240, 0.44)',
  pillText:'#0369a1',
  cardBg:'rgba(224, 237, 248, 0.88)',
  cardBgTop:'rgba(237, 245, 252, 0.92)',
  cardBorder:'rgba(56, 178, 236, 0.40)',
  cardShadow:'rgba(13, 38, 66, 0.11)',
  cardDivider:'rgba(56, 174, 232, 0.24)',
  sectionBg:'rgba(236, 245, 252, 0.88)',
  sectionBorder:'rgba(56, 180, 238, 0.44)',
  sectionAccent:'#0284c7',
  sectionAccentAlt:'#ec4899',
  sectionIcon:'✦',
  rankChipBg:'rgba(13, 38, 66, 0.88)',
  kpiBg:'rgba(235, 244, 251, 0.87)',
  kpiBorder:'rgba(56, 180, 238, 0.36)',
  watermark:'AIR',
  scoreNormal:'#0d2642',
  footerInk:'#2b4e73',
  isDark:false
 },
 origin:{
  id:'origin',
  name:'ORIGIN',
  badge:'ORIGIN',
  bgStops:['#1f1708','#2a0d16','#220a1c','#160a14','#120810'],
  glowA:'rgba(250, 204, 21, 0.26)',
  glowB:'rgba(244, 63, 142, 0.24)',
  glowC:'rgba(225, 29, 116, 0.20)',
  gridColor:'rgba(250, 204, 21, 0.14)',
  stripeColor:'rgba(244, 63, 142, 0.16)',
  accentBar:['#facc15','#fbbf24','#f43f8e','#e11d74','#facc15'],
  ink:'#fffaf0',
  inkSub:'#e8d9c8',
  inkMuted:'#bda9be',
  headerInk:'#fffaf0',
  headerSub:'#facc15',
  pillBg:'rgba(30, 12, 24, 0.92)',
  pillBorder:'rgba(250, 204, 21, 0.50)',
  pillText:'#fef9c3',
  cardBg:'rgba(24, 11, 22, 0.92)',
  cardBgTop:'rgba(36, 15, 30, 0.96)',
  cardBorder:'rgba(250, 204, 21, 0.44)',
  cardShadow:'rgba(0, 0, 0, 0.54)',
  cardDivider:'rgba(250, 204, 21, 0.24)',
  sectionBg:'rgba(28, 12, 24, 0.92)',
  sectionBorder:'rgba(250, 204, 21, 0.48)',
  sectionAccent:'#facc15',
  sectionAccentAlt:'#f43f8e',
  sectionIcon:'♪',
  rankChipBg:'rgba(20, 9, 18, 0.94)',
  kpiBg:'rgba(28, 13, 24, 0.92)',
  kpiBorder:'rgba(250, 204, 21, 0.42)',
  watermark:'ORI',
  scoreNormal:'#fffaf0',
  footerInk:'#f5e4c8',
  isDark:true
 },
 mystery:{
  id:'mystery',
  name:'神秘',
  badge:'神秘金榜',
  bgStops:['#4a0406','#7b0e0a','#5c0708','#3d0405','#2b0204'],
  glowA:'rgba(255, 208, 64, 0.34)',
  glowB:'rgba(255, 110, 30, 0.28)',
  glowC:'rgba(255, 232, 130, 0.24)',
  gridColor:'rgba(255, 214, 88, 0.14)',
  stripeColor:'rgba(255, 236, 150, 0.16)',
  accentBar:['#fff5b8','#ffd23f','#d97706','#fff099','#b45309'],
  ink:'#240d00',
  inkSub:'#5c2805',
  inkMuted:'#7d4214',
  headerInk:'#fff8dc',
  headerSub:'#ffd966',
  pillBg:'rgba(255, 249, 226, 0.95)',
  pillBorder:'#d49415',
  pillText:'#4a1c00',
  cardBg:'rgba(255, 242, 202, 0.97)',
  cardBgTop:'rgba(255, 253, 242, 0.99)',
  cardBgBot:'rgba(252, 234, 184, 0.97)',
  cardBorder:'#d99b18',
  cardShadow:'rgba(46, 8, 0, 0.42)',
  cardDivider:'rgba(184, 112, 12, 0.28)',
  sectionBg:'rgba(255, 249, 228, 0.96)',
  sectionBorder:'#d99b18',
  sectionAccent:'#b45309',
  sectionAccentAlt:'#dc2626',
  sectionIcon:'龍',
  rankChipBg:'rgba(88, 16, 8, 0.92)',
  kpiBg:'rgba(255, 250, 230, 0.96)',
  kpiBorder:'#d99b18',
  watermark:'金榜',
  scoreNormal:'#240d00',
  footerInk:'#4a1c00',
  isDark:false,
  isMystery:true
 }
};
const SHARE_EXPORT_THEME_ORDER142=['xvx','mate','luminous','sun','new','paradiselost','crystal','amazon','star','air','origin','mystery'];

function shareExportThemeSpec108(themeId){
 return SHARE_EXPORT_THEMES108[themeId]||SHARE_EXPORT_THEMES108.xvx;
}
// Opaque variant for standalone images (bot replies, print): keeps the palette
// but removes the translucent "glass" panels so nothing bleeds through.
function shareExportSolidColor108(value){
 const match=String(value||'').match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*[\d.]+\s*)?\)$/i);
 if(!match)return value;
 return 'rgb('+Math.round(Number(match[1]))+','+Math.round(Number(match[2]))+','+Math.round(Number(match[3]))+')';
}
function shareExportSolidTheme108(themeId){
 const base=shareExportThemeSpec108(themeId),solid={...base};
 for(const key of ['sectionBg','pillBg'])if(typeof solid[key]==='string')solid[key]=shareExportSolidColor108(solid[key]);
 return solid;
}
function shareExportRegionLabel108(region){
 return typeof regionDisplayLabel164==='function'?regionDisplayLabel164(region):(region==='cn'?'国服':region==='jp_all'?'日服（含删除曲）':region==='intl'?'国际服':'日服');
}
function shareExportNumber(value,digits=2){
 return Number.isFinite(value)?opFixed(value,digits):'—';
}
function shareExportMean108(rows,divisor){
 if(!rows||!rows.length)return null;
 const denom=Math.max(1,Number(divisor)||rows.length);
 const floorU=v=>typeof ratingUnits==='function'?ratingUnits(v):Math.floor(Math.max(0,Number(v)||0)*100+1e-7);
 const units=rows.reduce((sum,r)=>sum+floorU(r.rating),0);
 return units/(denom*100);
}
function shareExportSafeFilename(value){
 const cleaned=String(value||'player').normalize('NFKC').replace(/[<>:"/\\|?*\u0000-\u001f]/g,'-').trim().slice(0,64);
 return cleaned||'player';
}
function shareExportSelection(all,{active=false,mode='official',activeList=[],selection=null,version=24527,region='jp',customLimit=null}={}){
 const lookup=new Map(all.filter(r=>!r.unmatched).map(r=>[chartKey(r),r]));
 const hydrate=items=>[...new Map((items||[]).map(r=>[chartKey(r),lookup.get(chartKey(r))]).filter(([,r])=>r)).values()];
 const scope=ratingScope(region,version),calculated=selection||bestSelection(all,null,scope.version,scope.newVersions);
 if(mode==='mixed30'||mode==='mixed50'||(Number.isInteger(customLimit)&&customLimit>=1&&customLimit<=200&&mode!=='old30'&&mode!=='official')){const limit=Number.isInteger(customLimit)&&customLimit>=1&&customLimit<=200?customLimit:(mode==='mixed30'?30:50);const lbl=mode==='mixed30'?'全曲混合 B30':mode==='mixed50'?'全曲混合 B50':'全曲 B'+limit;return {custom:true,targetLimit:limit,label:lbl,groups:[{label:lbl,rows:hydrate(active?activeList:customBest(all,limit,scope.version)).slice(0,limit)}]};}
 const old=hydrate(calculated.bests).slice(0,30),fresh=Number(version)<23000?[]:hydrate(calculated.new_bests).slice(0,20);
 const allowed=active?new Set(activeList.map(chartKey)):null;
 const filter=items=>allowed?items.filter(r=>allowed.has(chartKey(r))):items;
 const oldOnly=mode==='old30';
 return {custom:oldOnly&&!active,targetLimit:oldOnly?30:undefined,label:Number(version)<23000?'旧版 B30 参考':oldOnly?'OLD B30':'B30 + N20',
  groups:[{label:'OLD BEST 30',rows:filter(old)},...((Number(version)<23000||oldOnly)?[]:[{label:'NEW BEST 20',rows:filter(fresh)}])]};
}
function shareExportModel(kind,hideCode=true,options={}){
 const isConstTable=kind==='const-table';
 if(!isConstTable&&(!current||current.empty))throw Error('请先选择有成绩的玩家档案');
 const region=options.region||libraryRegion;
 const version=Number(options.version||constantVersion),source=options.catalog||queryCatalog,mode=options.mode||rankingMode;
 if(!source||source.meta?.queryKey!==region+':'+version)throw Error('所选定数尚未就绪，请重新生成');
 const pref={...(typeof preferences==='function'?preferences():{})},merged=current&&!current.empty?effectiveScores():[],all=rowsForCharts(chartsForCatalog(source),merged,pref,version);
 const active=!options.independent&&typeof bestRecordsView==='function'&&bestRecordsView()&&tab==='records';
 const fittedMode209=typeof fittedModeNormalize209==='function'?fittedModeNormalize209(options.fittedMode):'';
 const levelExportOpts143=kind==='level'?{playedOnly:Boolean(options.playedOnly),difficulties:Array.isArray(options.difficulties)?options.difficulties:null,constRange:options.constRange||null,fittedMode:fittedMode209,opContribOnly:Boolean(options.opContribOnly),genres:Array.isArray(options.genres)?options.genres:null,songVersions:Array.isArray(options.songVersions)?options.songVersions:null,grouping:options.grouping,ascending:Boolean(options.ascending)}:null;
 const selected=isConstTable?constTableSelection126(all,options.level,{grouping:options.grouping,constRange:options.constRange||null,fittedMode:fittedMode209,genres:Array.isArray(options.genres)?options.genres:null,songVersions:Array.isArray(options.songVersions)?options.songVersions:null}):kind==='level'?levelExportSelection99(all,options.level,levelExportOpts143):shareExportSelection(all,{active,mode,activeList:active?list:[],version,region,customLimit:options.customLimit??null,ignoreCombo:!!options.ignoreCombo,comboCommand:options.comboCommand||''});
 const scope=ratingScope(region,version),computed=profileRating(all,scope.version,scope.newVersions),metrics={rating:computed},op=calculateOP(all,true),value=computed.value;
 const totalSelected=selected.groups.flatMap(g=>g.rows);
 const meanDenom=selected.custom?(selected.targetLimit||Math.max(1,totalSelected.length)):(version<23000||(active&&mode==='old30')?30:50);
 const rawMean=shareExportMean108(totalSelected,meanDenom);
 const actualMean=totalSelected.length?shareExportMean108(totalSelected,totalSelected.length):null;
 const isCustomB50=kind==='b50'&&Boolean(selected.custom);
 const displayRating=isCustomB50?rawMean:value;
 const tier=ratingTier(displayRating,version);
 const displayRatingLabel=Number.isFinite(displayRating)?ratingLabel(displayRating,version):'未定';
 const displayProfileRatingLabel=isCustomB50
  ?(selected.fittedMode?('拟合分表 RATING ('+(typeof fittedModeLabel188==='function'?fittedModeLabel188(selected.fittedMode,true):selected.fittedMode)+')'):selected.combo?'自定义分表 RATING':'混合分表 RATING')
  :(shareExportRegionLabel108(region)+'主页 RATING');
 const oldGroup=selected.groups.find(g=>g.label.startsWith('OLD'));
 const newGroup=selected.groups.find(g=>g.label.startsWith('NEW'));
 const oldMean=oldGroup&&oldGroup.rows.length?shareExportMean108(oldGroup.rows,oldGroup.rows.length):null;
 const newMean=newGroup&&newGroup.rows.length?shareExportMean108(newGroup.rows,newGroup.rows.length):null;
 const hideLevel=leaderboardPreferences(siteUser?.preferences).hideLevel;
 const level=!hideLevel&&current?.player?.level!=null?Number(current.player.level):NaN;
 const stars=!hideLevel&&current?.player?.reborn_count!=null?Number(current.player.reborn_count):NaN;
 const trophy=current&&!current.empty?selectedTrophy109(typeof trophyData!=='undefined'?trophyData:[],pref,current.player):null;
 const chosenTheme=SHARE_EXPORT_THEME_ORDER142.includes(options.theme)?options.theme:(SHARE_EXPORT_THEME_ORDER142.includes(document.body.dataset.artTheme)?document.body.dataset.artTheme:'xvx');
 const playedRows=all.filter(r=>r.played&&Number.isInteger(r.score));
 const achievements={
  total:all.length,
  played:playedRows.length,
  ajc:playedRows.filter(r=>r.score===1010000||r.full_combo==='alljusticecritical').length,
  aj:playedRows.filter(r=>r.score===1010000||['alljustice','alljusticecritical'].includes(r.full_combo)).length,
  fc:playedRows.filter(r=>r.score===1010000||['fullcombo','alljustice','alljusticecritical'].includes(r.full_combo)).length,
  sssp:playedRows.filter(r=>r.score>=1009000).length,
  sss:playedRows.filter(r=>r.score>=1007500).length
 };
 return {
  played:all.filter(r=>r.played).length,
  kind:isConstTable?'const-table':kind==='profile'?'profile':kind==='level'?'level':'b50',
  customCard:(isConstTable||kind==='profile')?(options.customCard&&typeof options.customCard==='object'&&typeof resolveExportCustomCard236==='function'?resolveExportCustomCard236('',options.customCard):null):(typeof resolveExportCustomCard236==='function'?resolveExportCustomCard236(kind==='level'?'level':kind==='op'?'op':'b50',options.customCard):null),
  ownerKey:current?.key||'guest',
  name:current&&!current.empty?profilePlayerName():'DeepChuni',
  hideCode,
  friendCode:hideCode||!current?.player?'':String(current.player.friend_code||''),
  avatar:current&&!current.empty?avatarHeadURL(pref):themeHeadURL('avatar-blue-whale-reference'),
  board:pref.board||'none',
  rating:displayRating,
  profileRating:value,
  ratingLabel:displayRatingLabel,
  ratingTier:tier.id,
  classEmblem:current?.player&&typeof playerClassEmblem120==='function'?playerClassEmblem120(current.player,pref):null,
  ratingLegacy:!!metrics?.rating?.legacy,
  selectionLegacy:version<23000,
  profileRatingLabel:displayProfileRatingLabel,
  op,
  achievements,
  region,
  version,
  versionName:versionLabel(CONSTANT_VERSIONS.find(v=>v.version===version)),
  theme:chosenTheme,
  demo:typeof isDemo==='function'&&current?isDemo(current):false,
  rawLevel:Number.isInteger(level)&&level>=0?level:null,
  rebornCount:Number.isInteger(stars)&&stars>=0?stars:null,
  totalLevel:Number.isInteger(level)&&level>=0?(Number.isInteger(stars)&&stars>=0?stars*100:0)+level:null,
  trophyName:trophy?.name||'',
  trophyColor:typeof trophyColor==='function'?trophyColor(trophy):(trophy?.color||'normal'),
  trophyArt:trophy?.art?themeURL(trophy.art):trophy?.id&&(trophy.color==='image'||/^(?:Spirit|Tribute|Legend) of /i.test(trophy.name||''))?'/game-art/trophy/'+Number(trophy.id):null,
  ...selected,
  oldMean,
  newMean,
  selectedMean:rawMean,
  selectedActualMean:actualMean,
  selectedCount:totalSelected.length,
  filtered:!!(active&&b50Filtered),
  date:new Date().toLocaleDateString('zh-CN')
 };
}
function shareExportAssetURL(input){
 if(typeof input!=='string'||!input)return null;
 if(/^data:image\/(?:png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/i.test(input))return input;
 try{const u=new URL(input,location.href);return u.origin===location.origin&&u.protocol===location.protocol?u.href:null;}catch{return null;}
}
async function shareExportImage(input,timeout=8000,signal){
 const url=shareExportAssetURL(input);if(!url)return null;
 return new Promise(resolve=>{const image=new Image();let done=false;
  const abort=()=>finish(null);
  const finish=value=>{if(done)return;done=true;clearTimeout(timer);signal?.removeEventListener('abort',abort);image.onload=null;image.onerror=null;if(!value)image.src='';resolve(value);};
  const timer=setTimeout(()=>finish(null),Math.max(10,timeout));
  if(signal?.aborted){finish(null);return;}signal?.addEventListener('abort',abort,{once:true});
  image.decoding='async';image.onload=()=>{if(!image.naturalWidth||!image.naturalHeight){finish(null);return;}if(typeof image.decode==='function')image.decode().then(()=>finish(image),()=>finish(null));else finish(image);};image.onerror=()=>finish(null);image.src=url;
 });
}
async function shareExportJackets103(){
 if(typeof fetch!=='function')return {};
 if(!shareExportManifest103)shareExportManifest103=(async()=>{
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),5000);
  try{const response=await fetch('/api/jackets/manifest?v=103',{cache:'force-cache',signal:controller.signal});if(!response.ok)throw Error('manifest unavailable');const data=await response.json();return Object.fromEntries(Object.entries(data.files||{}).filter(([,url])=>/^\/_jackets\/[a-f0-9]{64}\.webp$/.test(url)));}
  finally{clearTimeout(timer);}
 })().catch(()=>{shareExportManifest103=null;return {};});
 return shareExportManifest103;
}
async function shareExportLoadAssets(model,onProgress=()=>{},signal){
 const manifest=model.kind==='b50'||model.kind==='level'||model.kind==='const-table'?await shareExportJackets103():{};
 const mysteryLogoUrl232=Number(model.version)>=25000?'/theme/art-mate-logo':'/theme/art-xvx-logo';
 const urls=[
  ['background','/theme/art-'+model.theme+'-pc'],
  ['logo',model.theme==='mystery'?mysteryLogoUrl232:('/theme/art-'+model.theme+'-logo')],
  ...(model.kind==='const-table'?[]:[['avatar',model.avatar]])
 ];
 if(model.theme==='xvx'){
  urls.push(['xvxGlobe','/theme/art-xverse-rings']);
 }else if(model.theme==='paradiselost'){
  urls.push(['plInk','/theme/art-paradiselost-ink'],['plLines','/theme/art-paradiselost-lines']);
 }else if(model.theme==='mate'){
  urls.push(['mateFloat','/theme/art-mate-float'],['mateBubbles','/theme/art-mate-bubbles']);
 }else if(model.theme==='mystery'){
  urls.push(['mysteryBeasts','/theme/art-mystery-duel'],['mysteryFourBeasts','/theme/art-mystery-fourbeasts'],['mysteryCard','/theme/art-mystery-card']);
 }else{
  urls.push(['layer1','/theme/art-'+model.theme+'-layer1'],['layer2','/theme/art-'+model.theme+'-layer2']);
 }
 if(model.kind!=='const-table'){
  if(model.trophyArt)urls.push(['trophy',model.trophyArt]);
  if(model.classEmblem?.base)urls.push(['ceBase','/theme/class-emblem-base-'+model.classEmblem.base]);
  if(model.classEmblem?.medal)urls.push(['ceMedal','/theme/class-emblem-medal-'+model.classEmblem.medal]);
  if(model.customCard&&typeof cardRequiredAssetEntries236==='function'){
   for(const entry of cardRequiredAssetEntries236(model.customCard,model.theme))urls.push(entry);
  }
 }
 if(model.kind==='b50'){
  const allRows=model.groups.flatMap(g=>g.rows);
  const rankSet=new Set(),lampSet=new Set();
  for(const r of allRows){
   const id=r.jacket||r.id,fallback='/jacket/'+id+'?v=103';
   urls.push(['jacket:'+chartKey(r),manifest[id]||fallback,fallback]);
   const rk=typeof rankOf==='function'?rankOf(r):'';
   if(rk)rankSet.add(rk);
   const fcKey=r.score===1010000?'alljusticecritical':r.full_combo;
   if(fcKey&&['fullcombo','alljustice','alljusticecritical'].includes(fcKey))lampSet.add(fcKey);
  }
  for(const rk of rankSet)urls.push(['rank:'+rk,'/asset/music_rank_'+encodeURIComponent(rk)]);
  for(const lp of lampSet)urls.push(['lamp:'+lp,'/asset/music_icon_'+encodeURIComponent(lp)]);
 }else if(model.kind==='level'||model.kind==='const-table'){
  const rankSet=new Set(),lampSet=new Set();
  for(const r of model.groups.flatMap(g=>g.rows)){
   const id=r.jacket||r.id,fallback='/jacket/'+id+'?v=103';
   urls.push(['jacket:'+chartKey(r),manifest[id]||fallback,fallback]);
   if(model.kind!=='level')continue;
   if(r.played===false||!Number.isInteger(r.score))continue;
   const rk=typeof rankOf==='function'?rankOf(r):'';
   if(rk)rankSet.add(rk);
   const fcKey=r.score===1010000?'alljusticecritical':r.full_combo;
   if(fcKey&&['fullcombo','alljustice','alljusticecritical'].includes(fcKey))lampSet.add(fcKey);
  }
  for(const rk of rankSet)urls.push(['rank:'+rk,'/asset/music_rank_'+encodeURIComponent(rk)]);
  for(const lp of lampSet)urls.push(['lamp:'+lp,'/asset/music_icon_'+encodeURIComponent(lp)]);
 }else if(model.kind==='profile'){
  urls.push(
   ['rank:sssp','/asset/music_rank_sssp'],
   ['lamp:alljusticecritical','/asset/music_icon_alljusticecritical'],
   ['lamp:alljustice','/asset/music_icon_alljustice'],
   ['lamp:fullcombo','/asset/music_icon_fullcombo']
  );
 }
 const byURL=new Map();for(const [key,url,fallback]of urls){if(!url)continue;if(!byURL.has(url))byURL.set(url,{keys:[],fallback});byURL.get(url).keys.push(key);}
 const unique=[...byURL],images=new Map();let cursor=0,completed=0;
 const deadline=model.qqImage?Date.now()+(unique.length>80?15000:10500):Infinity;
 const imageFor=(url,timeout)=>{
  const remaining=deadline-Date.now();
  return remaining>0?shareExportImage(url,Math.min(timeout,remaining),signal):null;
 };
 const check=()=>{if(signal?.aborted)throw new DOMException('已取消图片生成','AbortError');};
 const worker=async()=>{while(cursor<unique.length){check();const [url,{keys,fallback}]=unique[cursor++];let image=await imageFor(url,model.qqImage?2400:8000);check();
  if(!image){const retry=fallback&&fallback!==url?fallback:url.startsWith('/')?url+(url.includes('?')?'&':'?')+'exportRetry103=1':url;image=await imageFor(retry,model.qqImage?2000:12000);check();}
  for(const key of keys)images.set(key,image);onProgress(++completed,unique.length);
 }};
 const fonts=document.fonts?.ready;
 const concurrency=model.qqImage?(typeof window!=='undefined'&&window.__dcLeanRenderShell?24:18):6;
 await Promise.all([Promise.all(Array.from({length:Math.min(concurrency,unique.length)},worker)),fonts?Promise.race([fonts,new Promise(resolve=>setTimeout(resolve,2000))]):Promise.resolve()]);check();
 images.missingJackets103=[...images].filter(([key,value])=>key.startsWith('jacket:')&&!value).map(([key])=>key);
 return images;
}
function shareCanvasRound(ctx,x,y,w,h,r=18){
 ctx.beginPath();if(typeof ctx.roundRect==='function')ctx.roundRect(x,y,w,h,r);else{const k=Math.min(r,w/2,h/2);ctx.moveTo(x+k,y);ctx.arcTo(x+w,y,x+w,y+h,k);ctx.arcTo(x+w,y+h,x,y+h,k);ctx.arcTo(x,y+h,x,y,k);ctx.arcTo(x,y,x+w,y,k);ctx.closePath();}
}
function shareCanvasFont108(size=24,weight=600){
 return weight+' '+size+'px Hind,"Noto Sans JP","Noto Sans CJK JP","Hiragino Sans","PingFang SC","Microsoft YaHei",sans-serif';
}
function shareCanvasText(ctx,value,x,y,maxWidth,size=24,color='#302b47',weight=600){
 ctx.font=shareCanvasFont108(size,weight);ctx.fillStyle=color;
 let s=String(value??'');if(Number.isFinite(maxWidth)&&ctx.measureText(s).width>maxWidth){while(s.length&&ctx.measureText(s+'…').width>maxWidth)s=s.slice(0,-1);s+='…';}
 ctx.fillText(s,x,y);
}
function shareCanvasWrappedText108(ctx,value,x,y,maxWidth,lineHeight,maxLines=2,size=16,color='#231a3a',weight=800){
 ctx.font=shareCanvasFont108(size,weight);ctx.fillStyle=color;
 const raw=String(value??'').trim();
 if(!raw)return 0;
 const isLatin=ch=>/[A-Za-z0-9''-]/.test(ch);
 const lines=[];let pos=0;
 while(pos<raw.length&&lines.length<maxLines){
  const isLast=lines.length+1>=maxLines;
  let line='';let end=pos;
  while(end<raw.length){
   const test=line+raw[end];
   if(ctx.measureText(test).width>maxWidth&&line.length){break;}
   line=test;end++;
  }
  if(end<raw.length){
   if(isLast){
    while(line.length&&ctx.measureText(line.trimEnd()+'…').width>maxWidth)line=line.slice(0,-1);
    lines.push(line.trimEnd()+'…');
    break;
   }
   // If splitting inside an English/Latin word, back up to the nearest space or hyphen in the second half of the line
   if(isLatin(raw[end-1])&&isLatin(raw[end])){
    const cutIdx=Math.max(line.lastIndexOf(' '),line.lastIndexOf('-'));
    if(cutIdx>Math.floor(line.length*0.42)){
     const keepHyphen=line[cutIdx]==='-';
     const nextEnd=pos+cutIdx+(keepHyphen?1:0);
     line=line.slice(0,cutIdx+(keepHyphen?1:0)).trimEnd();
     end=nextEnd;
    }
   }
   lines.push(line.trimEnd());
   while(end<raw.length&&raw[end]===' ')end++;
   pos=end;
  }else{
   lines.push(line.trimEnd());
   pos=end;
  }
 }
 lines.forEach((txt,idx)=>ctx.fillText(txt,x,y+idx*lineHeight));
 return lines.length;
}
const SHARE_CANVAS_MAX_PIXELS197=14800000;
const SHARE_CANVAS_MAX_DIM197=15600;
function releaseCanvasVram197(canvas){
 if(!canvas)return;
 try{
  const w=canvas.width,h=canvas.height;
  if(w>0&&h>0){const c=canvas.getContext('2d');if(c)c.clearRect(0,0,w,h);}
  canvas.width=0;canvas.height=0;
 }catch{}
}
function fitCanvasPixels197(logicalW,logicalH,requestedW=logicalW,maxArea=SHARE_CANVAS_MAX_PIXELS197,maxDim=SHARE_CANVAS_MAX_DIM197){
 const lw=Math.max(1,Number(logicalW)||1),lh=Math.max(1,Number(logicalH)||1);
 const reqScale=Math.min(1,(Number(requestedW)||lw)/lw);
 let scale=Math.min(reqScale,maxDim/lw,maxDim/lh,Math.sqrt(maxArea/(lw*lh)));
 let w=Math.max(1,Math.floor(lw*scale));
 let h=Math.max(1,Math.floor(lh*scale));
 while(w*h>15000000&&(w>1||h>1)){
  scale*=0.985;
  w=Math.max(1,Math.floor(lw*scale));
  h=Math.max(1,Math.floor(lh*scale));
 }
 return {width:w,height:h,scale:w/lw};
}
function canvasToInAppDataUrl197(canvas){
 try{
  const jpg=canvas.toDataURL('image/jpeg',0.92);
  if(jpg&&jpg.startsWith('data:image/jpeg'))return jpg;
 }catch{}
 return canvas.toDataURL('image/png');
}
function shareCanvasImage(ctx,img,x,y,w,h,cover=true,radius=12){
 ctx.save();shareCanvasRound(ctx,x,y,w,h,radius);ctx.clip();
 if(img&&img.naturalWidth&&img.naturalHeight){
  const scale=cover?Math.max(w/img.naturalWidth,h/img.naturalHeight):Math.min(w/img.naturalWidth,h/img.naturalHeight),iw=img.naturalWidth*scale,ih=img.naturalHeight*scale;
  ctx.drawImage(img,x+(w-iw)/2,y+(h-ih)/2,iw,ih);
 }else{
  ctx.fillStyle='#2b2438';ctx.fillRect(x,y,w,h);ctx.fillStyle='#3d344d';ctx.beginPath();ctx.arc(x+w/2,y+h/2,w*0.38,0,Math.PI*2);ctx.fill();ctx.fillStyle='#7e6b99';ctx.beginPath();ctx.arc(x+w/2,y+h/2,w*0.14,0,Math.PI*2);ctx.fill();ctx.fillStyle='#2b2438';ctx.beginPath();ctx.arc(x+w/2,y+h/2,w*0.05,0,Math.PI*2);ctx.fill();
 }
 ctx.restore();
}
function shareCanvasImageContain108(ctx,img,x,y,maxW,maxH,alignX=0.5,alignY=0.5){
 const iw=img?.naturalWidth||img?.width||0,ih=img?.naturalHeight||img?.height||0;
 if(!img||!iw||!ih)return {w:0,h:0,x,y};
 const scale=Math.min(maxW/iw,maxH/ih);
 const dw=iw*scale,dh=ih*scale;
 const dx=x+(maxW-dw)*alignX,dy=y+(maxH-dh)*alignY;
 ctx.drawImage(img,dx,dy,dw,dh);
 return {w:dw,h:dh,x:dx,y:dy};
}
function shareCanvasPill108(ctx,text,x,y,opts={}){
 const size=opts.size||16,weight=opts.weight||800,padX=opts.padX||14,h=opts.height||32,r=opts.radius??(h/2);
 ctx.save();
 ctx.font=shareCanvasFont108(size,weight);
 const tw=Math.min(opts.maxWidth||600,ctx.measureText(String(text)).width);
 const w=Math.max(opts.minWidth||0,Math.ceil(tw+padX*2));
 const drawX=opts.align==='right'?x-w:opts.align==='center'?x-w/2:x;
 if(opts.shadow){ctx.shadowColor=opts.shadow;ctx.shadowBlur=10;ctx.shadowOffsetY=3;}
 ctx.fillStyle=opts.bg||'rgba(255,255,255,0.88)';
 shareCanvasRound(ctx,drawX,y,w,h,r);ctx.fill();
 ctx.shadowColor='transparent';
 if(opts.border){ctx.strokeStyle=opts.border;ctx.lineWidth=opts.borderWidth||1.5;ctx.stroke();}
 ctx.textAlign='center';ctx.textBaseline='middle';
 shareCanvasText(ctx,text,drawX+w/2,y+h/2+1,w-padX*1.4,size,opts.color||'#302b47',weight);
 ctx.restore();
 return {x:drawX,y,w,h};
}
function shareCanvasRatingColor(ctx,value,x,y,width,dark=false,version=null){
 const v=Number(value),ver=Number(version);
 const isPL=Number.isFinite(ver)&&ver>0&&ver<20000;
 let colors;
 if(isPL){
  colors=dark
   ?(v>=15?['#ff5ca8','#ffe055','#34f5b5','#47d7ff','#c28bff']:v>=14.5?['#ffe89a','#fff7d4','#e5b84b']:v>=14?['#fbbf24','#fef08a','#f59e0b']:v>=13?['#cbd5e1','#f8fafc','#94a3b8']:v>=12?['#fdba74','#fed7aa','#ea580c']:v>=10?['#d8b4fe','#c084fc']:v>=7?['#fca5a5','#f87171']:v>=4?['#fdba74','#fb923c']:['#6ee7b7','#34d399'])
   :(v>=15?['#d6287d','#d48a0c','#119874','#1880c8','#7a3ec4']:v>=14.5?['#94742a','#d9b65c','#7e6020']:v>=14?['#b88212','#e5b738','#9e6d0a']:v>=13?['#64748b','#94a3b8','#475569']:v>=12?['#b45309','#d97706','#92400e']:v>=10?['#7e22ce','#a855f7']:v>=7?['#dc2626','#ef4444']:v>=4?['#ea580c','#f97316']:['#16a34a','#22c55e']);
 }else{
  colors=dark
   ?(v>=17?['#ff5ca8','#ffe055','#34f5b5','#47d7ff','#c28bff']:v>=16?['#f0a4d8','#ffe082','#7ef2d4','#8fd8ff','#cbb4ff']:v>=15.25?['#ffe082','#fff4ba','#eab308']:v>=14.5?['#fbbf24','#fef08a','#f59e0b']:v>=13.25?['#cbd5e1','#f8fafc','#94a3b8']:v>=12?['#fdba74','#fed7aa','#ea580c']:v>=10?['#d8b4fe','#c084fc']:v>=7?['#fca5a5','#f87171']:v>=4?['#fdba74','#fb923c']:['#6ee7b7','#34d399'])
   :(v>=17?['#d42e80','#c98810','#129674','#1f82c4','#7a43be']:v>=16?['#ba7ea6','#b89b54','#6aa899','#7b9dc4','#9b84bf']:v>=15.25?['#8c6f28','#d4b45c','#7a6020']:v>=14.5?['#b88212','#e5b738','#9e6d0a']:v>=13.25?['#64748b','#94a3b8','#475569']:v>=12?['#b45309','#d97706','#92400e']:v>=10?['#7e22ce','#a855f7']:v>=7?['#dc2626','#ef4444']:v>=4?['#ea580c','#f97316']:['#16a34a','#22c55e']);
 }
 const g=ctx.createLinearGradient(x,y,x+width,y);colors.forEach((c,i)=>g.addColorStop(i/Math.max(1,colors.length-1),c));return g;
}
function shareCanvasScoreColor108(ctx,score,x,y,width,theme){
 if(!Number.isFinite(score))return theme.inkMuted;
 const dark=!!theme?.isDark;
 if(score===1010000){
  const g=ctx.createLinearGradient(x,y,x+width,y);
  (dark?['#ff5ca8','#ffe45e','#34f5b5','#47d7ff','#c28bff']:['#e11d74','#f59e0b','#10b981','#0284c7','#7c3aed']).forEach((c,i)=>g.addColorStop(i/4,c));
  return g;
 }
 if(score>=1009000){
  const g=ctx.createLinearGradient(x,y,x+width,y);
  (dark?['#f472b6','#fde047','#34f5b5','#38bdf8','#c084fc']:['#c026d3','#d97706','#0ea5e9','#7c3aed']).forEach((c,i,a)=>g.addColorStop(i/(a.length-1),c));
  return g;
 }
 if(score>=1007500){
  const g=ctx.createLinearGradient(x,y,x+width,y);
  (dark?['#fbbf24','#fff29c','#f59e0b']:['#9a5b08','#d99b18','#a8690c']).forEach((c,i)=>g.addColorStop(i/2,c));
  return g;
 }
 return theme.scoreNormal;
}
function mysteryGoldGradient232(ctx,x1,y1,x2,y2){
 const g=ctx.createLinearGradient(x1,y1,x2,y2);
 g.addColorStop(0,'#ffffdf');
 g.addColorStop(0.16,'#ffe142');
 g.addColorStop(0.34,'#c26500');
 g.addColorStop(0.52,'#fff7b8');
 g.addColorStop(0.70,'#8f3d00');
 g.addColorStop(0.86,'#ffda36');
 g.addColorStop(1,'#ffffd4');
 return g;
}
function mysteryDrawStarSpark232(ctx,cx,cy,r=18,alpha=0.95){
 ctx.save();
 ctx.globalAlpha=alpha;
 const halo=ctx.createRadialGradient(cx,cy,0,cx,cy,r*1.05);
 halo.addColorStop(0,'rgba(255,255,250,0.98)');
 halo.addColorStop(0.28,'rgba(255,230,96,0.78)');
 halo.addColorStop(0.65,'rgba(255,130,16,0.28)');
 halo.addColorStop(1,'rgba(255,110,0,0)');
 ctx.fillStyle=halo;
 ctx.beginPath();ctx.arc(cx,cy,r*1.05,0,Math.PI*2);ctx.fill();
 const drawArm=(len,wid,rot)=>{
  ctx.save();ctx.translate(cx,cy);ctx.rotate(rot);
  ctx.beginPath();
  ctx.moveTo(0,-len);ctx.quadraticCurveTo(wid,0,0,len);
  ctx.quadraticCurveTo(-wid,0,0,-len);
  ctx.fillStyle='rgba(255,255,244,0.98)';ctx.fill();
  ctx.restore();
 };
 drawArm(r,Math.max(1.5,r*0.105),0);
 drawArm(r,Math.max(1.5,r*0.105),Math.PI/2);
 drawArm(r*0.58,Math.max(1.1,r*0.065),Math.PI/4);
 drawArm(r*0.58,Math.max(1.1,r*0.065),-Math.PI/4);
 ctx.restore();
}
// v242: Four Sacred Beasts (青龙 / 白虎 / 朱雀 / 玄武) 2x2 High-Detail Atlas Renderer (ZERO text labels!)
function mysteryHash242(a,b,c=0){
 let h=((Math.round(a)*73856093)^(Math.round(b)*19349663)^(Math.round(c)*83492791))>>>0;
 h=Math.imul(h^(h>>>16),0x45d9f3b)>>>0;
 return (h^(h>>>16))>>>0;
}
function mysteryDrawFourBeast242(ctx,images,beastIdx,x,y,size,opacity=0.62){
 const atlas=images?.get?.('mysteryFourBeasts');
 if(!atlas?.naturalWidth||!atlas.naturalHeight)return false;
 const idx=((beastIdx%4)+4)%4;
 const halfW=Math.floor(atlas.naturalWidth/2),halfH=Math.floor(atlas.naturalHeight/2);
 const sx=(idx%2)*halfW,sy=Math.floor(idx/2)*halfH;
 const auraColors=['rgba(0,220,255,0.42)','rgba(180,225,255,0.44)','rgba(255,70,0,0.44)','rgba(0,110,255,0.44)'];
 ctx.save();
 // Soft elemental halo behind the beast so it glows grandly on the gold-enamel card
 const cx=x+size*0.5,cy=y+size*0.5;
 const aura=ctx.createRadialGradient(cx,cy,size*0.08,cx,cy,size*0.56);
 aura.addColorStop(0,auraColors[idx]);
 aura.addColorStop(1,'rgba(0,0,0,0)');
 ctx.fillStyle=aura;
 ctx.beginPath();ctx.arc(cx,cy,size*0.56,0,Math.PI*2);ctx.fill();
 ctx.globalAlpha*=opacity;
 ctx.drawImage(atlas,sx,sy,halfW,halfH,x,y,size,size);
 ctx.restore();
 return true;
}
// v242: Translucent Additive Piercing Eye-Laser Pass (slices cleanly across the ENTIRE poster over cards!)
function mysteryDrawPiercingEyeOverlay242(ctx){
 const lasers=ctx?._mysteryEyeLasers242;
 if(!Array.isArray(lasers)||!lasers.length)return;
 ctx._mysteryEyeLasers242=null;
 ctx.save();
 for(const ray of lasers){
  const dx=ray.x1-ray.x0,dy=ray.y1-ray.y0,len=Math.hypot(dx,dy);
  if(len<20)continue;
  const ang=Math.atan2(dy,dx),r=ray.r||11;
  const [cDeep,cMid,cBright,cCore]=ray.palette;
  ctx.save();
  ctx.translate(ray.x0,ray.y0);
  ctx.rotate(ang);
  ctx.globalCompositeOperation='lighter';
  // Wide atmospheric neon laser cone slicing across the entire image (sleek so score text stays 100% clear!)
  ctx.globalAlpha=0.10;
  const gOuter=ctx.createLinearGradient(0,-r*2.6,0,r*2.6);
  gOuter.addColorStop(0,'rgba(0,0,0,0)');
  gOuter.addColorStop(0.5,cMid);
  gOuter.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=gOuter;
  ctx.fillRect(0,-r*2.6,len,r*5.2);
  // Crisp saturated laser beam body
  ctx.globalAlpha=0.23;
  const gMid=ctx.createLinearGradient(0,-r*0.88,0,r*0.88);
  gMid.addColorStop(0,'rgba(0,0,0,0)');
  gMid.addColorStop(0.28,cMid);
  gMid.addColorStop(0.5,cBright);
  gMid.addColorStop(0.72,cMid);
  gMid.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=gMid;
  ctx.fillRect(0,-r*0.88,len,r*1.76);
  // Razor-sharp incandescent optical core (thin so underlying digits are never obscured!)
  ctx.globalAlpha=0.38;
  const gCore=ctx.createLinearGradient(0,-r*0.20,0,r*0.20);
  gCore.addColorStop(0,'rgba(255,255,255,0)');
  gCore.addColorStop(0.5,cCore);
  gCore.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=gCore;
  ctx.fillRect(0,-r*0.20,len,r*0.40);
  // Crisp pinpoint eyeball laser flare (tight so Dragon & Tiger eyes/faces stay 100% visible!)
  ctx.globalAlpha=0.88;
  const flare=ctx.createRadialGradient(0,0,0,0,0,r*1.65);
  flare.addColorStop(0,'#ffffff');
  flare.addColorStop(0.35,cBright);
  flare.addColorStop(0.72,cDeep);
  flare.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=flare;
  ctx.beginPath();ctx.arc(0,0,r*1.65,0,Math.PI*2);ctx.fill();
  // Sleek horizontal anamorphic eye flare glint
  ctx.globalAlpha=0.58;
  const streak=ctx.createLinearGradient(-r*3.4,0,r*3.4,0);
  streak.addColorStop(0,'rgba(255,255,255,0)');
  streak.addColorStop(0.5,'#ffffff');
  streak.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=streak;
  ctx.fillRect(-r*3.4,-r*0.14,r*6.8,r*0.28);
  ctx.restore();
 }
 ctx.restore();
}
// v242: Iconic Flaming +15 Dragon-Slayer Saber (屠龙宝刀)
function mysteryDrawSword242(ctx,cx,cy,len=220,angle=-0.65,alpha=0.92){
 ctx.save();
 ctx.translate(cx,cy);
 ctx.rotate(angle);
 ctx.globalAlpha*=alpha;
 const half=len*0.5;
 // Outer +15 fiery neon aura around the blade
 ctx.save();
 ctx.shadowColor='#ff6600';ctx.shadowBlur=len*0.14;
 ctx.fillStyle='rgba(255,140,0,0.42)';
 ctx.beginPath();
 ctx.moveTo(-half*0.45,-len*0.03);
 ctx.lineTo(half*0.72,-len*0.09);
 ctx.quadraticCurveTo(half*1.04,-len*0.04,half,len*0.06);
 ctx.quadraticCurveTo(half*0.52,len*0.14,-half*0.45,len*0.05);
 ctx.closePath();ctx.fill();
 ctx.restore();
 // Heavy broad cleaver blade (classic 屠龙刀 curved back + notch!)
 const bladeGrad=ctx.createLinearGradient(-half*0.4,-len*0.09,half,len*0.11);
 bladeGrad.addColorStop(0,'#522400');
 bladeGrad.addColorStop(0.28,'#ffcf33');
 bladeGrad.addColorStop(0.54,'#ffffff');
 bladeGrad.addColorStop(0.76,'#ff8c00');
 bladeGrad.addColorStop(1,'#fff29c');
 ctx.beginPath();
 ctx.moveTo(-half*0.45,-len*0.025);
 ctx.lineTo(half*0.36,-len*0.055);
 ctx.lineTo(half*0.44,-len*0.025); // iconic dorsal notch!
 ctx.lineTo(half*0.52,-len*0.072);
 ctx.quadraticCurveTo(half*0.92,-len*0.095,half,0);
 ctx.quadraticCurveTo(half*0.94,len*0.095,half*0.52,len*0.105);
 ctx.quadraticCurveTo(half*0.04,len*0.11,-half*0.45,len*0.045);
 ctx.closePath();
 ctx.fillStyle=bladeGrad;ctx.fill();
 ctx.lineWidth=Math.max(2,len*0.013);ctx.strokeStyle='#4a1400';ctx.stroke();
 // Glowing crimson-gold dragon rune spine down the blade
 ctx.beginPath();
 ctx.moveTo(-half*0.32,len*0.012);
 ctx.quadraticCurveTo(half*0.32,len*0.018,half*0.82,-len*0.008);
 ctx.strokeStyle='#ff2a00';ctx.lineWidth=Math.max(2.2,len*0.022);
 ctx.shadowColor='#ff4400';ctx.shadowBlur=10;ctx.stroke();ctx.shadowBlur=0;
 // Ornate golden dragon crossguard + handle + ruby pommel
 ctx.fillStyle=mysteryGoldGradient232(ctx,-half*0.52,-len*0.12,-half*0.36,len*0.12);
 ctx.beginPath();
 ctx.moveTo(-half*0.46,-len*0.115);ctx.lineTo(-half*0.36,-len*0.05);
 ctx.lineTo(-half*0.36,len*0.065);ctx.lineTo(-half*0.46,len*0.125);
 ctx.lineTo(-half*0.55,len*0.04);ctx.lineTo(-half*0.55,-len*0.04);ctx.closePath();
 ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#4a1500';ctx.stroke();
 // Grip
 ctx.fillStyle='#780a08';
 ctx.fillRect(-half*0.92,-len*0.024,half*0.40,len*0.048);
 ctx.strokeStyle='#ffda47';ctx.lineWidth=1.6;
 ctx.strokeRect(-half*0.92,-len*0.024,half*0.40,len*0.048);
 // Pommel ruby
 mysteryDrawRubyGem232(ctx,-half*0.95,0,Math.max(5,len*0.036));
 mysteryDrawStarSpark232(ctx,half*0.86,-len*0.03,Math.max(14,len*0.12),0.95);
 ctx.restore();
}
// v242: 3D Golden Yuanbao Ingot (大金元宝 — authentic pay-to-win sparkle!)
function mysteryDrawIngot242(ctx,cx,cy,size=34,angle=0){
 ctx.save();
 ctx.translate(cx,cy);
 ctx.rotate(angle);
 const w=size,h=size*0.56;
 ctx.shadowColor='rgba(70,12,0,0.55)';ctx.shadowBlur=8;ctx.shadowOffsetY=3;
 // Center golden dome
 const dome=ctx.createRadialGradient(-w*0.08,-h*0.42,1,0,-h*0.2,w*0.34);
 dome.addColorStop(0,'#ffffff');dome.addColorStop(0.35,'#ffe854');dome.addColorStop(0.85,'#d47a00');dome.addColorStop(1,'#7a3300');
 ctx.fillStyle=dome;
 ctx.beginPath();ctx.ellipse(0,-h*0.20,w*0.26,h*0.38,0,Math.PI,0,false);ctx.closePath();ctx.fill();
 ctx.strokeStyle='#6e2b00';ctx.lineWidth=1.5;ctx.stroke();
 // Boat body
 const body=ctx.createLinearGradient(-w*0.5,-h*0.25,w*0.5,h*0.48);
 body.addColorStop(0,'#fff5a8');body.addColorStop(0.28,'#ffd429');body.addColorStop(0.55,'#b85d00');body.addColorStop(0.82,'#ffe45e');body.addColorStop(1,'#8a3a00');
 ctx.fillStyle=body;
 ctx.beginPath();
 ctx.moveTo(-w*0.54,-h*0.26);
 ctx.quadraticCurveTo(0,h*0.08,w*0.54,-h*0.26);
 ctx.quadraticCurveTo(w*0.46,h*0.46,w*0.24,h*0.50);
 ctx.lineTo(-w*0.24,h*0.50);
 ctx.quadraticCurveTo(-w*0.46,h*0.46,-w*0.54,-h*0.26);
 ctx.closePath();ctx.fill();
 ctx.shadowBlur=0;
 ctx.strokeStyle='#5c2000';ctx.lineWidth=1.6;ctx.stroke();
 // Top golden lip rim
 ctx.strokeStyle='#ffffcc';ctx.lineWidth=1.5;
 ctx.beginPath();ctx.moveTo(-w*0.46,-h*0.20);ctx.quadraticCurveTo(0,h*0.06,w*0.46,-h*0.20);ctx.stroke();
 mysteryDrawStarSpark232(ctx,-w*0.18,-h*0.36,size*0.34,0.92);
 ctx.restore();
}
// v242: Vertical Legendary Loot-Drop Light Pillar (满屏冲天掉宝光柱!)
function mysteryDrawLootPillar242(ctx,x,yTop,yBot,w,color,alpha=0.52){
 ctx.save();
 ctx.globalCompositeOperation='screen';
 ctx.globalAlpha=alpha;
 const h=Math.max(40,yBot-yTop);
 const g=ctx.createLinearGradient(x-w/2,0,x+w/2,0);
 g.addColorStop(0,'rgba(0,0,0,0)');
 g.addColorStop(0.26,color);
 g.addColorStop(0.5,'#ffffff');
 g.addColorStop(0.74,color);
 g.addColorStop(1,'rgba(0,0,0,0)');
 ctx.fillStyle=g;
 ctx.fillRect(x-w/2,yTop,w,h);
 // Ground drop burst ellipse at base
 const ring=ctx.createRadialGradient(x,yBot,2,x,yBot,w*1.1);
 ring.addColorStop(0,'#ffffff');ring.addColorStop(0.35,color);ring.addColorStop(1,'rgba(0,0,0,0)');
 ctx.fillStyle=ring;
 ctx.beginPath();ctx.ellipse(x,yBot,w*1.1,w*0.32,0,0,Math.PI*2);ctx.fill();
 ctx.restore();
}
// v242: Blazing Webgame Sunburst God Rays (贪玩蓝月同款放射圣光!)
function mysteryDrawSunburst242(ctx,cx,cy,radius,rays=22,alpha=0.22){
 ctx.save();
 ctx.translate(cx,cy);
 ctx.globalCompositeOperation='screen';
 const g=ctx.createRadialGradient(0,0,10,0,0,radius);
 g.addColorStop(0,`rgba(255,244,150,${alpha*1.65})`);
 g.addColorStop(0.42,`rgba(255,172,28,${alpha})`);
 g.addColorStop(1,'rgba(255,60,0,0)');
 ctx.fillStyle=g;
 const step=(Math.PI*2)/rays;
 for(let i=0;i<rays;i++){
  ctx.beginPath();
  ctx.moveTo(0,0);
  ctx.arc(0,0,radius,i*step,i*step+step*0.44);
  ctx.closePath();
  ctx.fill();
 }
 ctx.restore();
}
// v242: Roaring Bottom / Edge Fire Wall (熊熊烈焰火海)
function mysteryDrawFlames242(ctx,x,y,w,h,alpha=0.72){
 ctx.save();
 ctx.globalCompositeOperation='screen';
 ctx.globalAlpha=alpha;
 const layers=[
  {c0:'#ff1e00',c1:'rgba(255,30,0,0)',amp:h*0.95,freq:0.022,phase:0},
  {c0:'#ff8800',c1:'rgba(255,136,0,0)',amp:h*0.72,freq:0.036,phase:1.7},
  {c0:'#fff066',c1:'rgba(255,240,102,0)',amp:h*0.42,freq:0.055,phase:3.1}
 ];
 for(const ly of layers){
  const fg=ctx.createLinearGradient(0,y+h,0,y+h-ly.amp);
  fg.addColorStop(0,ly.c0);fg.addColorStop(1,ly.c1);
  ctx.fillStyle=fg;
  ctx.beginPath();
  ctx.moveTo(x,y+h);
  const steps=Math.max(24,Math.round(w/28));
  for(let i=0;i<=steps;i++){
   const px=x+(w*i)/steps;
   const wave=Math.sin(i*ly.freq*26+ly.phase)*0.34+Math.cos(i*ly.freq*51+ly.phase*1.9)*0.24;
   const py=y+h-ly.amp*(0.58+wave);
   ctx.lineTo(px,py);
  }
  ctx.lineTo(x+w,y+h);
  ctx.closePath();ctx.fill();
 }
 ctx.restore();
}
function mysteryDrawBlueGem242(ctx,cx,cy,r=11){
 ctx.save();
 ctx.shadowColor='rgba(0,40,255,0.85)';ctx.shadowBlur=12;ctx.shadowOffsetY=2;
 ctx.fillStyle=mysteryGoldGradient232(ctx,cx-r*1.5,cy-r*1.5,cx+r*1.5,cy+r*1.5);
 ctx.beginPath();ctx.arc(cx,cy,r*1.44,0,Math.PI*2);ctx.fill();
 ctx.shadowColor='transparent';
 ctx.strokeStyle='#001a66';ctx.lineWidth=1.4;ctx.stroke();
 const rg=ctx.createRadialGradient(cx-r*0.32,cy-r*0.34,r*0.08,cx,cy,r);
 rg.addColorStop(0,'#d4ffff');
 rg.addColorStop(0.28,'#00d4ff');
 rg.addColorStop(0.68,'#0038ff');
 rg.addColorStop(1,'#000b5c');
 ctx.fillStyle=rg;
 ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fill();
 ctx.strokeStyle='rgba(200,255,255,0.92)';ctx.lineWidth=1.1;ctx.stroke();
 ctx.fillStyle='rgba(255,255,255,0.92)';
 ctx.beginPath();ctx.ellipse(cx-r*0.32,cy-r*0.34,r*0.34,r*0.20,-0.55,0,Math.PI*2);ctx.fill();
 ctx.restore();
 mysteryDrawStarSpark232(ctx,cx-r*0.42,cy-r*0.44,r*1.75,0.96);
}
function mysteryDrawRubyGem232(ctx,cx,cy,r=11){
 ctx.save();
 ctx.shadowColor='rgba(255,0,30,0.85)';ctx.shadowBlur=12;ctx.shadowOffsetY=2;
 ctx.fillStyle=mysteryGoldGradient232(ctx,cx-r*1.5,cy-r*1.5,cx+r*1.5,cy+r*1.5);
 ctx.beginPath();ctx.arc(cx,cy,r*1.44,0,Math.PI*2);ctx.fill();
 ctx.shadowColor='transparent';
 ctx.strokeStyle='#520000';ctx.lineWidth=1.4;ctx.stroke();
 const rg=ctx.createRadialGradient(cx-r*0.32,cy-r*0.34,r*0.08,cx,cy,r);
 rg.addColorStop(0,'#ffd4e0');
 rg.addColorStop(0.28,'#ff002b');
 rg.addColorStop(0.70,'#b80000');
 rg.addColorStop(1,'#450000');
 ctx.fillStyle=rg;
 ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fill();
 ctx.strokeStyle='rgba(255,244,196,0.9)';ctx.lineWidth=1.1;ctx.stroke();
 ctx.fillStyle='rgba(255,255,255,0.92)';
 ctx.beginPath();ctx.ellipse(cx-r*0.32,cy-r*0.34,r*0.34,r*0.20,-0.55,0,Math.PI*2);ctx.fill();
 ctx.restore();
 mysteryDrawStarSpark232(ctx,cx-r*0.42,cy-r*0.44,r*1.75,0.96);
}
function mysteryDrawGoldFrame232(ctx,x,y,w,h,r=14,opts={}){
 const lw=opts.lineWidth||4.2;
 ctx.save();
 // Outer dark iron-crimson border
 ctx.strokeStyle='rgba(72, 14, 0, 0.92)';
 ctx.lineWidth=lw+3.0;
 shareCanvasRound(ctx,x,y,w,h,r);ctx.stroke();
 // Heavy 24K bling gold bevel
 ctx.strokeStyle=mysteryGoldGradient232(ctx,x,y,x+w,y+h);
 ctx.lineWidth=lw;
 shareCanvasRound(ctx,x,y,w,h,r);ctx.stroke();
 // Inner blazing white-gold trim
 ctx.strokeStyle='#fff7b2';
 ctx.lineWidth=1.2;
 shareCanvasRound(ctx,x+lw*0.72,y+lw*0.72,w-lw*1.44,h-lw*1.44,Math.max(4,r-2));ctx.stroke();
 // Gaudy golden marquee studs along big frames
 if(opts.studs&&w>=300){
  const step=Math.max(42,Math.min(72,w/18));
  for(let sx=x+r+18;sx<x+w-r-14;sx+=step){
   ctx.fillStyle='#fff6a8';ctx.beginPath();ctx.arc(sx,y,2.8,0,Math.PI*2);ctx.fill();
   ctx.beginPath();ctx.arc(sx,y+h,2.8,0,Math.PI*2);ctx.fill();
  }
 }
 // Ornate corner dragon brackets + rivets
 if(opts.corners){
  const cl=Math.min(20,w*0.09,h*0.22);
  ctx.strokeStyle='#ffea70';ctx.lineWidth=2.5;
  const pts=[[x+5,y+5,1,1],[x+w-5,y+5,-1,1],[x+5,y+h-5,1,-1],[x+w-5,y+h-5,-1,-1]];
  for(const [px,py,dx,dy] of pts){
   ctx.beginPath();ctx.moveTo(px,py+dy*cl);ctx.lineTo(px,py);ctx.lineTo(px+dx*cl,py);ctx.stroke();
   ctx.fillStyle='#ff2a00';ctx.beginPath();ctx.arc(px+dx*3,py+dy*3,2.6,0,Math.PI*2);ctx.fill();
  }
 }
 ctx.restore();
 if(opts.rubies){
  const rr=opts.rubyRadius||8.5;
  mysteryDrawRubyGem232(ctx,x+3,y+3,rr);
  mysteryDrawBlueGem242(ctx,x+w-3,y+3,rr);
  mysteryDrawBlueGem242(ctx,x+3,y+h-3,rr);
  mysteryDrawRubyGem232(ctx,x+w-3,y+h-3,rr);
 }
 if(opts.sparks){
  mysteryDrawStarSpark232(ctx,x+w*0.16,y+1,opts.sparkSize||19,0.98);
  mysteryDrawStarSpark232(ctx,x+w*0.86,y+h-1,opts.sparkSize||18,0.95);
 }
}
function mysteryDrawEnamelCard232(ctx,x,y,w,h,r=14,images=null,opts={}){
 const hash=mysteryHash242(x,y,w*3+h);
 const seed=hash%1000;
 const isCompactCard=w<460&&h<240;
 const blueSide=hash%2===1;
 ctx.save();
 ctx.shadowColor=blueSide?'rgba(0, 60, 255, 0.52)':'rgba(255, 20, 0, 0.56)';
 ctx.shadowBlur=opts.shadowBlur||18;ctx.shadowOffsetY=4;
 // Loud, high-saturation Red-Gold vs Electric-Blue-Gold clash cards (keeping bright center for 100% readable black text!)
 const fill=ctx.createLinearGradient(x,y,x+w,y+h);
 if(blueSide){
  fill.addColorStop(0,'#00b4ff');
  fill.addColorStop(0.11,'#fff9cc');
  fill.addColorStop(0.55,'#ffe866');
  fill.addColorStop(0.88,'#a8e8ff');
  fill.addColorStop(1,'#0066ff');
 }else{
  fill.addColorStop(0,'#ff2600');
  fill.addColorStop(0.11,'#fff9cc');
  fill.addColorStop(0.55,'#ffe45e');
  fill.addColorStop(0.88,'#ffb84d');
  fill.addColorStop(1,'#ff1100');
 }
 ctx.fillStyle=fill;
 shareCanvasRound(ctx,x,y,w,h,r);ctx.fill();
 ctx.restore();

 // Clipped loud clash-color webgame invasion + Random Four Sacred Beasts (青龙/白虎/朱雀/玄武) inside cards!
 ctx.save();
 shareCanvasRound(ctx,x,y,w,h,r);ctx.clip();
 const tex=images?.get?.('mysteryCard');
 if(tex&&tex.naturalWidth&&tex.naturalHeight){
  ctx.globalAlpha=0.22;
  ctx.drawImage(tex,x,y,w,h);
  ctx.globalAlpha=1;
 }
 // Loud vertical neon loot beam sweeping inside card (kept light so score digits stay razor-sharp!)
 const beamColors=['#ff0026','#0066ff','#ff00ee','#00ff55','#ffbb00'];
 mysteryDrawLootPillar242(ctx,x+w*(0.72+(seed%3)*0.07),y,y+h,Math.max(32,w*0.16),beamColors[seed%beamColors.length],0.22);
 // Fiery red or electric blue energy edge invading bottom of card
 if(blueSide){
  const bglow=ctx.createLinearGradient(0,y+h,0,y+h*0.72);
  bglow.addColorStop(0,'rgba(0,110,255,0.36)');bglow.addColorStop(1,'rgba(0,180,255,0)');
  ctx.fillStyle=bglow;ctx.fillRect(x,y+h*0.72,w,h*0.28);
 }else{
  mysteryDrawFlames242(ctx,x,y+h*0.66,w,h*0.38,0.34);
 }
 // Randomly stamp majestic Four Sacred Beasts (青龙 / 白虎 / 朱雀 / 玄武) on score/OP/level/const cards — subtle & clean so score text stays 100% readable!
 const hasFourAtlas=Boolean(images?.get?.('mysteryFourBeasts')?.naturalWidth);
 const allowFour=opts.fourBeast!==false&&hasFourAtlas&&h>=78&&w>=120;
 const showFour=allowFour&&(opts.beast||(hash%5!==4));
 if(showFour){
  const beastIdx=typeof opts.fourBeastIdx==='number'?opts.fourBeastIdx:((hash>>>2)%4);
  if(w>780){
   // Wide banner row (e.g. Const Table group): majestic beast on far right
   const sz=Math.min(h*1.08,220);
   mysteryDrawFourBeast242(ctx,images,beastIdx,x+w-sz*1.02,y+(h-sz)*0.5,sz,opts.beastOpacity??0.44);
  }else if(w>=h*1.45){
   // Horizontal score/OP card (B50 / OP report / Vertical B50): clean beast watermark tucked cleanly on bottom-right!
   const sz=Math.min(w*0.42,h*0.92);
   mysteryDrawFourBeast242(ctx,images,beastIdx,x+w-sz*0.84,y+h-sz*0.90,sz,opts.beastOpacity??0.28);
  }else{
   // Compact square/tall card (Level List 156x198): clean beast emblem behind bottom-right score zone
   const sz=Math.min(w*0.72,h*0.50);
   mysteryDrawFourBeast242(ctx,images,beastIdx,x+w-sz*0.86,y+h-sz*0.88,sz,opts.beastOpacity??0.26);
  }
 }else if(opts.beast){
  const size=Math.min(w*0.54,h*1.65);
  mysteryDrawBeast232(ctx,images,opts.beast,x+w*0.64-size*0.42,y-h*0.24,size,opts.beastOpacity??0.32);
 }else if(isCompactCard&&(seed%3===0)){
  mysteryDrawSword242(ctx,x+w*0.82,y+h*0.62,Math.min(w*0.40,h*0.82),-0.55,0.22);
 }
 mysteryDrawGoldTrail232(ctx,x-w*0.08,y+h*0.05,w*1.18,h*0.64,0.42);
 // Diagonal mirror-foil bling flash
 ctx.fillStyle='rgba(255, 255, 255, 0.42)';
 ctx.beginPath();
 ctx.moveTo(x+w*0.06,y);ctx.lineTo(x+w*0.26,y);
 ctx.lineTo(x+w*0.09,y+h);ctx.lineTo(x-w*0.09,y+h);
 ctx.closePath();ctx.fill();
 const topGlint=ctx.createLinearGradient(x,y,x,y+Math.min(30,h*0.28));
 topGlint.addColorStop(0,'rgba(255,255,245,0.72)');topGlint.addColorStop(1,'rgba(255,255,255,0)');
 ctx.fillStyle=topGlint;ctx.fillRect(x,y,w,Math.min(30,h*0.28));
 ctx.restore();

 // Double-clash outer neon rim + 24K gold frame!
 ctx.save();
 ctx.strokeStyle=blueSide?'#0044ff':'#ff001e';
 ctx.lineWidth=(opts.lineWidth||3.6)+3.4;
 shareCanvasRound(ctx,x,y,w,h,r);ctx.stroke();
 ctx.restore();
 mysteryDrawGoldFrame232(ctx,x,y,w,h,r,{
  lineWidth:opts.lineWidth||3.4,
  corners:opts.corners!==false,
  rubies:Boolean(opts.rubies)||(opts.sparks&&w>=420&&h>=100),
  rubyRadius:w>=420?7:5.5,
  sparks:Boolean(opts.sparks)||(seed%2===0),
  sparkSize:opts.sparkSize||15
 });
 if(!isCompactCard&&w>=500&&h>=95&&h<=220&&(seed%2===0)){
  mysteryDrawIngot242(ctx,x+w-24,y+h-6,26,-0.16);
 }
}
function mysteryDrawSectionPlaque232(ctx,x,y,w,h,r=14,images=null,beast='dragon'){
 ctx.save();
 ctx.shadowColor='rgba(0,30,255,0.58)';ctx.shadowBlur=22;ctx.shadowOffsetY=4;
 // Loud RED vs YELLOW vs ELECTRIC BLUE webgame banner!
 const g=ctx.createLinearGradient(x,y,x+w,y);
 g.addColorStop(0,'#b80000');
 g.addColorStop(0.28,'#ff1500');
 g.addColorStop(0.48,'#ff8800');
 g.addColorStop(0.56,'#9900ff');
 g.addColorStop(0.74,'#003cff');
 g.addColorStop(1,'#001199');
 ctx.fillStyle=g;
 shareCanvasRound(ctx,x,y,w,h,r);ctx.fill();
 ctx.restore();
 ctx.save();
 shareCanvasRound(ctx,x,y,w,h,r);ctx.clip();
 mysteryDrawSunburst242(ctx,x+w*0.58,y+h*0.5,w*0.42,18,0.42);
 mysteryDrawFlames242(ctx,x,y+h*0.15,w*0.52,h*0.9,0.62);
 const sheen=ctx.createLinearGradient(x,y,x,y+h*0.52);
 sheen.addColorStop(0,'rgba(255,255,200,0.42)');sheen.addColorStop(1,'rgba(255,255,200,0)');
 ctx.fillStyle=sheen;ctx.fillRect(x,y,w,h*0.52);
 mysteryDrawGoldTrail232(ctx,x+w*0.06,y,w*0.88,h,0.95);
 ctx.restore();
 mysteryDrawGoldFrame232(ctx,x,y,w,h,r,{lineWidth:4.4,corners:false,rubies:true,rubyRadius:7,studs:w>=700,sparks:true,sparkSize:20});
 if(images){
  mysteryDrawSword242(ctx,x+w*0.60,y+h*0.42,h*2.25,-0.48,0.96);
  mysteryDrawSword242(ctx,x+w*0.65,y+h*0.42,h*2.25,-2.66,0.96);
  mysteryDrawBeast232(ctx,images,beast,x+w*0.56,y-h*0.74,h*2.48,1);
  mysteryDrawIngot242(ctx,x+w*0.54,y+h*0.84,h*0.72,-0.25);
  mysteryDrawStarSpark232(ctx,x+w*0.56+h*1.95,y+h*0.12,h*0.52);
 }
}
function mysteryDrawBeast232(ctx,images,beast,x,y,size,opacity=1){
 const atlas=images?.get('mysteryBeasts');
 if(!atlas?.naturalWidth||!atlas.naturalHeight)return;
 const split=Math.floor(atlas.naturalWidth/2);
 const left=beast==='dragon';
 const sx=left?0:split,sw=left?split:atlas.naturalWidth-split;
 ctx.save();
 ctx.globalAlpha*=opacity;
 ctx.drawImage(atlas,sx,0,sw,atlas.naturalHeight,x,y,size,size*atlas.naturalHeight/sw);
 ctx.restore();
}

function mysteryDrawGoldTrail232(ctx,x,y,w,h,alpha=1){
 ctx.save();
 ctx.globalAlpha*=alpha;
 const fire=ctx.createLinearGradient(x,y,x+w,y);
 fire.addColorStop(0,'#ff931000');
 fire.addColorStop(0.24,'#ff8c00');
 fire.addColorStop(0.52,'#ffffd9');
 fire.addColorStop(0.76,'#ffbe18');
 fire.addColorStop(1,'#ff300000');
 ctx.beginPath();
 ctx.moveTo(x,y+h*0.84);
 ctx.bezierCurveTo(x+w*0.42,y+h*1.16,x+w*0.38,y-h*0.22,x+w,y+h*0.20);
 ctx.strokeStyle=fire;
 ctx.lineWidth=Math.max(3.6,h*0.14);
 ctx.shadowColor='#ff4800';
 ctx.shadowBlur=18;
 ctx.stroke();
 ctx.shadowBlur=0;
 ctx.lineWidth=Math.max(1.4,h*0.04);
 ctx.stroke();
 ctx.restore();
}

function mysteryDrawCoin232(ctx,x,y,r,stamp='',angle=0){
 ctx.save();
 ctx.translate(x,y);
 ctx.rotate(angle);
 ctx.scale(stamp?1:0.66,1);
 ctx.fillStyle='#6e2500';
 ctx.beginPath();
 ctx.arc(0,2.2,r+2.4,0,Math.PI*2);
 ctx.fill();
 ctx.fillStyle=mysteryGoldGradient232(ctx,-r,-r,r,r);
 ctx.beginPath();
 ctx.arc(0,0,r,0,Math.PI*2);
 ctx.fill();
 ctx.strokeStyle='#ffffb8';
 ctx.lineWidth=1.6;
 ctx.stroke();
 ctx.fillStyle=stamp?'#b80500':'#9b4a09';
 ctx.beginPath();
 if(stamp)ctx.arc(0,0,r*0.78,0,Math.PI*2);
 else ctx.rect(-r*0.30,-r*0.30,r*0.60,r*0.60);
 ctx.fill();
 ctx.strokeStyle='#ffe898';
 ctx.stroke();
 if(stamp){
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.font=shareCanvasFont108(r*1.28,900);
  ctx.lineWidth=2.8;
  ctx.strokeStyle='#4d0e00';
  ctx.strokeText(stamp,0,1);
  ctx.fillStyle=mysteryGoldGradient232(ctx,0,-r,0,r);
  ctx.fillText(stamp,0,1);
 }
 ctx.restore();
}

function mysteryDrawLaser232(ctx,x,y,hitX,hitY,r,palette,opts={}){
 ctx.save();
 ctx.translate(x,y);
 const length=Math.hypot(hitX-x,hitY-y);
 if(length<2){ctx.restore();return;}
 ctx.rotate(Math.atan2(hitY-y,hitX-x));
 const [outer,hot,flare,white]=palette;
 const slender=Boolean(opts.slender);
 const noHelix=Boolean(opts.noHelix);

 // 1. Tapered plasma beam silhouette (pinpoint start right at open jaws/eye so ZERO splash backward onto the face!)
 const drawTaperBeam=(yHalfStart,yHalfEnd,fill,alpha=1,op='source-over')=>{
  ctx.save();
  ctx.globalCompositeOperation=op;
  ctx.globalAlpha=alpha;
  ctx.fillStyle=fill;
  ctx.beginPath();
  ctx.moveTo(0,-yHalfStart);
  ctx.bezierCurveTo(length*0.26,-yHalfStart*1.08,length*0.72,-yHalfEnd*1.04,length,-yHalfEnd);
  ctx.lineTo(length,yHalfEnd);
  ctx.bezierCurveTo(length*0.72,yHalfEnd*1.04,length*0.26,yHalfStart*1.08,0,yHalfStart);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
 };

 // Feathered outer atmospheric plasma bloom (slender mode stays tight & long-beam sharp!)
 const bloomM=slender?2.15:3.5;
 const outerBloom=ctx.createLinearGradient(0,-r*bloomM,0,r*bloomM);
 outerBloom.addColorStop(0,'rgba(0,0,0,0)');
 outerBloom.addColorStop(0.24,outer);
 outerBloom.addColorStop(0.5,hot);
 outerBloom.addColorStop(0.76,outer);
 outerBloom.addColorStop(1,'rgba(0,0,0,0)');
 drawTaperBeam(r*(slender?0.65:1.85),r*bloomM,outerBloom,slender?0.66:0.72,'source-over');

 // Ultra-saturated dense laser plasma sheath
 const sheathM=slender?1.24:1.72;
 const bodyGrad=ctx.createLinearGradient(0,-r*sheathM,0,r*sheathM);
 bodyGrad.addColorStop(0,'rgba(0,0,0,0)');
 bodyGrad.addColorStop(0.14,outer);
 bodyGrad.addColorStop(0.32,hot);
 bodyGrad.addColorStop(0.5,flare);
 bodyGrad.addColorStop(0.68,hot);
 bodyGrad.addColorStop(0.86,outer);
 bodyGrad.addColorStop(1,'rgba(0,0,0,0)');
 drawTaperBeam(r*(slender?0.36:0.95),r*sheathM,bodyGrad,1,'source-over');

 // Blazing white-hot optical laser core (razor-sharp luminous center!)
 const coreGrad=ctx.createLinearGradient(0,-r*0.52,0,r*0.52);
 coreGrad.addColorStop(0,'rgba(255,255,255,0)');
 coreGrad.addColorStop(0.24,flare);
 coreGrad.addColorStop(0.42,white);
 coreGrad.addColorStop(0.58,white);
 coreGrad.addColorStop(0.76,flare);
 coreGrad.addColorStop(1,'rgba(255,255,255,0)');
 drawTaperBeam(r*(slender?0.18:0.32),r*(slender?0.46:0.56),coreGrad,1,'lighter');
 drawTaperBeam(r*(slender?0.09:0.14),r*(slender?0.20:0.24),'#ffffff',0.96,'lighter');

 // 2. Twin glowing helical plasma energy ribbons coiling tightly along the beam!
 ctx.save();
 ctx.globalCompositeOperation='lighter';
 ctx.lineCap='round';
 const hCount=noHelix?0:2;
 for(let helix=0;helix<hCount;helix++){
  const phase=helix*Math.PI;
  ctx.beginPath();
  const steps=44;
  for(let i=0;i<=steps;i++){
   const t=i/steps;
   const env=Math.min(1,t*5.5); // starts at 0 at the muzzle so ZERO splash onto the beast's snout!
   const amp=r*(slender?(0.26+t*0.76):(0.45+t*1.25))*env;
   const px=t*length;
   const py=Math.sin(t*Math.PI*(slender?6.5:5.5)+phase)*amp;
   if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
  }
  ctx.shadowColor=hot;ctx.shadowBlur=r*(slender?0.9:1.4);
  ctx.strokeStyle=flare;ctx.lineWidth=Math.max(1.8,r*(slender?0.20:0.24));ctx.stroke();
  ctx.shadowBlur=0;
  ctx.strokeStyle='#ffffff';ctx.lineWidth=Math.max(0.9,r*0.085);ctx.stroke();
 }

 // 3. Thin high-frequency fractal lightning filaments hugging the beam!
 const bCount=noHelix?1:3;
 for(let f=0;f<bCount;f++){
  const dir=f%2===0?1:-1;
  ctx.beginPath();
  const segs=22;
  for(let i=0;i<=segs;i++){
   const t=i/segs;
   const env=Math.sin(t*Math.PI)*Math.min(1,t*5.5);
   const jitter=Math.sin(i*7.3+f*4.1)*0.65+Math.cos(i*13.7+f*2.3)*0.45;
   const px=t*length;
   const py=dir*r*(slender?(0.30+t*0.86):(0.45+t*1.45))*env+jitter*r*(slender?0.52:0.95)*env;
   if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
  }
  ctx.shadowColor=flare;ctx.shadowBlur=r*(slender?0.8:1.1);
  ctx.strokeStyle=flare;ctx.lineWidth=Math.max(1.3,r*0.13);ctx.stroke();
  ctx.shadowBlur=0;
  ctx.strokeStyle='#ffffff';ctx.lineWidth=Math.max(0.8,r*0.055);ctx.stroke();
 }

 // 4. Glowing Mach-disk / plasma charge rings pulsing along the beam!
 if(!noHelix){
  for(const frac of [0.16,0.38,0.62,0.84]){
   const rx=r*(0.24+frac*0.20),ry=r*(slender?(0.55+frac*0.85):(0.85+frac*1.35));
   ctx.strokeStyle=flare;ctx.lineWidth=Math.max(1.6,r*0.14);ctx.globalAlpha=0.70;
   ctx.beginPath();ctx.ellipse(length*frac,0,rx,ry,0,0,Math.PI*2);ctx.stroke();
   ctx.strokeStyle='#ffffff';ctx.lineWidth=Math.max(0.8,r*0.055);ctx.globalAlpha=0.86;
   ctx.beginPath();ctx.ellipse(length*frac,0,rx*0.86,ry*0.88,0,0,Math.PI*2);ctx.stroke();
  }
 }

 // 5. High-speed plasma spark streaks flying along the beam trajectory!
 const sCount=noHelix?6:14;
 for(let s=0;s<sCount;s++){
  const t=0.10+(s*0.173+0.07)%0.82;
  const side=s%2===0?1:-1;
  const sy=side*r*(0.42+(s%5)*0.30)*(0.45+t*0.75);
  const sx=t*length;
  const sl=r*(0.8+(s%3)*0.55);
  ctx.globalAlpha=0.82;
  ctx.strokeStyle=s%3===0?'#ffffff':flare;
  ctx.lineWidth=Math.max(1.1,r*0.08);
  ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(sx+sl,sy+side*r*0.14);ctx.stroke();
 }

 // 6. Compact pinpoint muzzle ignition flare (tight forward bias so ZERO splash over Dragon/Tiger nose or eyes!)
 ctx.globalAlpha=0.95;
 const fR=r*(slender?0.95:1.65);
 const muzzle=ctx.createRadialGradient(fR*0.22,0,0,fR*0.22,0,fR);
 muzzle.addColorStop(0,'#ffffff');
 muzzle.addColorStop(0.28,flare);
 muzzle.addColorStop(0.62,hot);
 muzzle.addColorStop(1,'rgba(0,0,0,0)');
 ctx.fillStyle=muzzle;
 ctx.beginPath();ctx.arc(fR*0.22,0,fR,0,Math.PI*2);ctx.fill();
 ctx.restore();

 ctx.restore();
}

function mysteryDrawImpact232(ctx,x,y,r){
 ctx.save();
 ctx.translate(x,y);
 ctx.globalCompositeOperation='lighter';

 // 1. Blinding red-vs-blue colliding supernova atmospheric halo!
 const redHalf=ctx.createRadialGradient(-r*0.35,0,2,-r*0.2,0,r*1.65);
 redHalf.addColorStop(0,'rgba(255,255,255,0.95)');
 redHalf.addColorStop(0.28,'rgba(255,40,0,0.85)');
 redHalf.addColorStop(0.68,'rgba(255,0,40,0.28)');
 redHalf.addColorStop(1,'rgba(0,0,0,0)');
 ctx.fillStyle=redHalf;
 ctx.fillRect(-r*2,-r*1.8,r*4,r*3.6);

 const blueHalf=ctx.createRadialGradient(r*0.25,0,2,r*0.12,0,r*1.35);
 blueHalf.addColorStop(0,'rgba(255,255,255,0.92)');
 blueHalf.addColorStop(0.28,'rgba(0,120,255,0.88)');
 blueHalf.addColorStop(0.68,'rgba(0,30,255,0.32)');
 blueHalf.addColorStop(1,'rgba(0,0,0,0)');
 ctx.fillStyle=blueHalf;
 ctx.fillRect(-r*2,-r*1.8,r*4,r*3.6);

 // 2. Massive Cinema Anamorphic Horizontal + Diagonal Laser Lens Flares!
 const drawNeedle=(len,thick,rot,col)=>{
  ctx.save();ctx.rotate(rot);
  const ng=ctx.createLinearGradient(-len,0,len,0);
  ng.addColorStop(0,'rgba(0,0,0,0)');
  ng.addColorStop(0.35,col);
  ng.addColorStop(0.5,'#ffffff');
  ng.addColorStop(0.65,col);
  ng.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=ng;
  ctx.beginPath();
  ctx.moveTo(-len,0);ctx.quadraticCurveTo(0,-thick,len,0);ctx.quadraticCurveTo(0,thick,-len,0);
  ctx.fill();
  ctx.restore();
 };
 drawNeedle(r*3.4,r*0.18,0,'#00e5ff');
 drawNeedle(r*2.4,r*0.26,Math.PI/2,'#ffaa00');
 drawNeedle(r*2.1,r*0.15,0.58,'#ff3300');
 drawNeedle(r*2.1,r*0.15,-0.58,'#0088ff');
 drawNeedle(r*1.6,r*0.12,1.12,'#ff00ff');
 drawNeedle(r*1.6,r*0.12,-1.12,'#ffee00');

 // 3. Triple Tilted Plasma Shockwave Rings + Radial Lightning Sparks!
 const rings=[[r*0.95,r*0.42,0.18,'#ffea55'],[r*1.28,r*0.46,-0.22,'#00f0ff'],[r*1.52,r*0.32,0.48,'#ff3300']];
 for(const [rx,ry,rot,col] of rings){
  ctx.strokeStyle=col;ctx.lineWidth=3.2;ctx.shadowColor=col;ctx.shadowBlur=12;
  ctx.beginPath();ctx.ellipse(0,0,rx,ry,rot,0,Math.PI*2);ctx.stroke();
  ctx.strokeStyle='#ffffff';ctx.lineWidth=1.2;ctx.shadowBlur=0;ctx.stroke();
 }

 // Radial electric spark needles exploding outward
 for(let i=0;i<24;i++){
  const a=i*(Math.PI*2/24)+(i%2?0.05:-0.05);
  const r0=r*0.28,r1=r*(0.92+(i%4)*0.32);
  ctx.strokeStyle=i%2===0?'#ff6600':'#00eeff';
  ctx.lineWidth=i%3===0?2.4:1.4;
  ctx.beginPath();ctx.moveTo(Math.cos(a)*r0,Math.sin(a)*r0);ctx.lineTo(Math.cos(a)*r1,Math.sin(a)*r1);ctx.stroke();
 }

 // Blinding white-hot center singularity
 const core=ctx.createRadialGradient(0,0,0,0,0,r*0.72);
 core.addColorStop(0,'#ffffff');
 core.addColorStop(0.45,'rgba(255,255,230,0.92)');
 core.addColorStop(1,'rgba(255,200,0,0)');
 ctx.fillStyle=core;
 ctx.beginPath();ctx.arc(0,0,r*0.72,0,Math.PI*2);ctx.fill();
 ctx.restore();

 mysteryDrawStarSpark232(ctx,x-r*1.22,y-r*0.36,r*0.44);
 mysteryDrawStarSpark232(ctx,x+r*1.18,y+r*0.38,r*0.46);
}

function mysteryDrawHeroInlay232(ctx,images,x,y,w,h,center=0.55){
 const mid=x+w*center;
 const span=Math.min(w*0.185,h*1.54,252);
 // Wide open dueling corridor between Dragon & Tiger roaring mouths so mouth breaths are LONG & SLENDER!
 const fireHalf=Math.min(w*0.184,w*(1-center)*0.50);

 // 1. Massive Sunburst + Twin Crossed +15 Dragon-Slayer Swords bursting behind the duel!
 mysteryDrawSunburst242(ctx,mid,y+h*0.22,Math.min(w*0.50,450),24,0.30);
 mysteryDrawSword242(ctx,mid-fireHalf*0.56,y+h*0.26,span*1.04,-0.58,0.82);
 mysteryDrawSword242(ctx,mid+fireHalf*0.56,y+h*0.26,span*1.04,-2.56,0.82);
 mysteryDrawGoldTrail232(ctx,x+w*0.04,y-22,w*0.94,h+46,0.85);

 const atlas=images?.get('mysteryBeasts');
 if(atlas?.naturalWidth&&atlas.naturalHeight){
  const mouthY=y+h*0.215;
  const dFireX=mid-fireHalf;
  const tFireX=mid+fireHalf;
  const split=Math.floor(atlas.naturalWidth/2);
  const dW=span*1.02,dH=dW*atlas.naturalHeight/split;
  const tW=span*1.02,tH=tW*atlas.naturalHeight/(atlas.naturalWidth-split);
  // Anchor by exact OUTER lip/fangs (u=0.865 for Dragon, u=0.040 for Tiger) so BOTH roaring faces sit 100% UNOBSTRUCTED outside the breath beams!
  const dX=dFireX-dW*0.865,dY=mouthY-dH*0.415;
  const tX=tFireX-tW*0.040,tY=mouthY-tH*0.455;

  // Draw crisp, full-opacity unobstructed Dragon & Tiger (only feathering very bottom claws so trophy plate stays readable)
  const left=Math.floor(Math.min(dX,tX)-24);
  const top=Math.floor(Math.min(dY,tY)-24);
  const right=Math.ceil(Math.max(dX+dW,tX+tW)+24);
  const bottom=Math.ceil(Math.max(y+h*0.92,Math.max(dY+dH,tY+tH)));
  const layer=document.createElement('canvas');
  layer.width=Math.max(4,right-left);
  layer.height=Math.max(4,bottom-top);
  try{
   const art=layer.getContext('2d');
   art.translate(-left,-top);
   art.shadowColor='#ff4400';art.shadowBlur=16;
   mysteryDrawBeast232(art,images,'dragon',dX,dY,dW,1);
   art.shadowColor='#00aaff';art.shadowBlur=16;
   mysteryDrawBeast232(art,images,'tiger',tX,tY,tW,1);
   art.shadowBlur=0;
   art.resetTransform();
   art.globalCompositeOperation='destination-in';
   const lowerEdge=art.createLinearGradient(0,y-top+h*0.58,0,layer.height);
   lowerEdge.addColorStop(0,'black');
   lowerEdge.addColorStop(0.72,'rgba(0,0,0,0.45)');
   lowerEdge.addColorStop(1,'transparent');
   art.fillStyle=lowerEdge;
   art.fillRect(0,0,layer.width,layer.height);
   ctx.drawImage(layer,left,top);
  }finally{releaseCanvasVram197(layer);}

  // 2. LONG, SLENDER, UNMISTAKABLE ROARING MOUTH BREATH DUEL (erupts cleanly OUTSIDE fangs — ZERO face occlusion!)
  const beam=Math.max(9.5,span*0.046);
  mysteryDrawLaser232(ctx,dFireX,mouthY,mid,mouthY,beam,['#c80000','#ff0000','#ff5500','#ffffff'],{slender:true});
  mysteryDrawLaser232(ctx,tFireX,mouthY,mid,mouthY,beam,['#0014d9','#0038ff','#1488ff','#e6ffff'],{slender:true});
  mysteryDrawImpact232(ctx,mid,mouthY,span*0.145);

  // 3. DUAL SLEEK PIERCING LASER EYES — shooting cleanly from exact Dragon & Tiger eyeballs straight across the ENTIRE image!
  const tr=typeof ctx.getTransform==='function'?ctx.getTransform():{a:1,d:1};
  const scaleX=Math.max(0.5,Math.abs(tr.a)||1),scaleY=Math.max(0.5,Math.abs(tr.d)||1);
  const logW=(ctx.canvas?.width||w+x*2)/scaleX;
  const logH=(ctx.canvas?.height||h*4)/scaleY;
  const dEye1={x:dX+dW*0.635,y:dY+dH*0.252};
  const dEye2={x:dX+dW*0.775,y:dY+dH*0.258};
  const tEye1={x:tX+tW*0.205,y:tY+tH*0.268};
  const tEye2={x:tX+tW*0.132,y:tY+tH*0.255};
  const redPal=['#cc0000','#ff001e','#ff7700','#ffffff'];
  const bluePal=['#0014e6','#0048ff','#00e5ff','#ffffff'];
  const eyeR=Math.max(4.4,beam*0.42);
  const eyeLasers=[
   {x0:dEye1.x,y0:dEye1.y,x1:logW*0.80,y1:logH+60,r:eyeR,palette:redPal},
   {x0:dEye2.x,y0:dEye2.y,x1:logW*0.92,y1:logH+60,r:eyeR*0.90,palette:redPal},
   {x0:tEye1.x,y0:tEye1.y,x1:logW*0.20,y1:logH+60,r:eyeR,palette:bluePal},
   {x0:tEye2.x,y0:tEye2.y,x1:logW*0.08,y1:logH+60,r:eyeR*0.90,palette:bluePal}
  ];
  // Pass 1: Sleek razor-sharp full-length laser eyes shooting straight from eyeballs to bottom edge (noHelix keeps faces 100% crisp!)
  for(const ray of eyeLasers){
   mysteryDrawLaser232(ctx,ray.x0,ray.y0,ray.x1,ray.y1,ray.r,ray.palette,{slender:true,noHelix:true});
  }
  ctx._mysteryEyeLasers242=eyeLasers;
 }

 // Raining 3D Golden Yuanbao Ingots & Star Sparks (ZERO useless text stickers!)
 const stamp=Math.max(20,Math.min(h*0.19,34));
 mysteryDrawIngot242(ctx,Math.max(mid-span*0.44,x+w*0.48),y+h*0.88,stamp*1.32,-0.22);
 mysteryDrawIngot242(ctx,mid+span*0.48,y+h*0.88,stamp*1.30,0.24);
 mysteryDrawStarSpark232(ctx,mid-stamp*0.84,y-stamp*0.32,stamp*0.60);
 mysteryDrawStarSpark232(ctx,mid+span*0.84,y+h*0.76,stamp*0.58);
}

function mysteryDrawFooter232(ctx,width,height,pad,leftText,rightText){
 const y=height-53,w=width-2*pad;
 mysteryDrawSectionPlaque232(ctx,pad,y,w,37,11);
 shareCanvasText(ctx,leftText,pad+17,y+24,w*0.50,13.5,'#fff8d6',800);
 ctx.save();
 ctx.textAlign='right';
 shareCanvasText(ctx,rightText,width-pad-17,y+24,w*0.34,13.5,'#ffe875',850);
 ctx.restore();
 if(w>=720){
  mysteryDrawIngot242(ctx,pad+w*0.54,y+19,26,-0.16);
  mysteryDrawCoin232(ctx,pad+w*0.61,y+18,16,'',0.16);
 }
 // Pass 2: Piercing eye lasers visibly slice all the way over the score cards to the bottom edge!
 mysteryDrawPiercingEyeOverlay242(ctx);
}

function mysteryDrawImperialBackdrop232(ctx,images,width,height){
 // 1. MAXIMUM CLASHING RED-VS-BLUE LEGENDARY WEBGAME ICE-AND-FIRE ARENA!
 const bg=ctx.createLinearGradient(0,0,width,height*0.22);
 bg.addColorStop(0,'#cc0000');
 bg.addColorStop(0.26,'#ff1500');
 bg.addColorStop(0.46,'#8800cc');
 bg.addColorStop(0.56,'#0033ff');
 bg.addColorStop(0.78,'#0055ff');
 bg.addColorStop(1,'#001299');
 ctx.fillStyle=bg;
 ctx.fillRect(0,0,width,height);

 // Deep fiery red / electric blue vertical drama wash
 const vWash=ctx.createLinearGradient(0,0,0,height);
 vWash.addColorStop(0,'rgba(255,220,0,0.22)');
 vWash.addColorStop(0.35,'rgba(0,0,0,0.18)');
 vWash.addColorStop(0.75,'rgba(0,0,0,0.26)');
 vWash.addColorStop(1,'rgba(255,30,0,0.28)');
 ctx.fillStyle=vWash;
 ctx.fillRect(0,0,width,height);

 // 2. Massive 32-ray golden Sunburst God Rays blasting from top center across the entire poster!
 mysteryDrawSunburst242(ctx,width*0.5,Math.min(260,height*0.18),Math.max(width,height)*0.98,32,0.38);

 // 3. Loud Fluorescent Legendary Loot-Drop Light Pillars shooting vertically across the entire poster!
 const pillarSpecs=[
  [0.06,'#ff001e',0.62],[0.19,'#ffee00',0.54],[0.34,'#ff00ee',0.48],
  [0.50,'#00ff44',0.38],[0.66,'#00ffff',0.52],[0.81,'#0044ff',0.62],[0.94,'#ff0033',0.62]
 ];
 for(const [fx,col,al] of pillarSpecs){
  mysteryDrawLootPillar242(ctx,width*fx,0,height,Math.max(64,width*0.056),col,al);
 }

 const band=Math.min(width*0.39,460);
 const banner=images.get('background')||images.get('bg');
 if(banner?.naturalWidth){
  ctx.save();
  ctx.globalCompositeOperation='screen';
  ctx.globalAlpha=0.40;
  ctx.drawImage(banner,0,0,banner.naturalWidth,banner.naturalHeight*0.24,0,0,width,band*0.58);
  ctx.restore();
 }

 // 4. Grand imperial red/blue radial drama + crossed Dragon-Slayer swords + Yuanbao & Gold Coins (ZERO text watermarks!)
 ctx.save();
 for(let y=-band*0.16,i=0;y<height;y+=band*0.64,i++){
  const flipped=i%2===1;
  const x=width*(flipped?0.84:0.16);
  const glow=ctx.createRadialGradient(x,y+band*0.48,0,x,y+band*0.48,band*1.12);
  if(flipped){
   glow.addColorStop(0,'rgba(0,220,255,0.58)');
   glow.addColorStop(0.50,'rgba(0,68,255,0.28)');
   glow.addColorStop(1,'rgba(0,20,180,0)');
  }else{
   glow.addColorStop(0,'rgba(255,210,0,0.62)');
   glow.addColorStop(0.50,'rgba(255,20,0,0.32)');
   glow.addColorStop(1,'rgba(180,0,0,0)');
  }
  ctx.fillStyle=glow;
  ctx.fillRect(0,y,width,band*1.52);
  mysteryDrawGoldTrail232(ctx,-width*0.1,y,width*1.2,band*0.85,0.55);
  mysteryDrawSword242(ctx,width*(flipped?0.96:0.04),y+band*0.42,band*0.62,flipped?-2.3:-0.8,0.56);
  mysteryDrawIngot242(ctx,width*(flipped?0.88:0.12),y+band*0.28,38+i%3*8,(flipped?1:-1)*0.28);
  mysteryDrawCoin232(ctx,width*(flipped?0.06:0.94),y+band*0.64,15+i%3*4,'',i*0.6);
  mysteryDrawStarSpark232(ctx,width*(flipped?0.34:0.66),y+band*0.58,22+i%3*6,0.96);
  mysteryDrawStarSpark232(ctx,width*(flipped?0.97:0.03),y+band*0.82,30,0.98);
 }
 // Roaring fire wall across the bottom!
 mysteryDrawFlames242(ctx,0,height-Math.min(240,height*0.18),width,Math.min(240,height*0.18),0.78);
 ctx.restore();

 // 6. Heavy studded 24K outer frame with massive RED & BLUE corner jewels!
 ctx.save();
 mysteryDrawGoldFrame232(ctx,5,5,width-10,height-10,16,{lineWidth:5.2,rubies:true,rubyRadius:12,studs:true,sparks:true,sparkSize:26});
 ctx.restore();
}

function shareCanvasThemeBackdrop108(ctx,themeId,images,width,height,opaque=false){
 if(themeId==='mystery'){
  mysteryDrawImperialBackdrop232(ctx,images,width,height);
  return;
 }
 const t=shareExportThemeSpec108(themeId);
 // 1. Rich multi-stop diagonal theme base gradient
 const bg=ctx.createLinearGradient(0,0,width*0.72,height);
 t.bgStops.forEach((c,i)=>bg.addColorStop(i/(t.bgStops.length-1),c));
 ctx.fillStyle=bg;ctx.fillRect(0,0,width,height);

 // 2. Atmospheric ambient radial glows down the poster body
 const drawGlow=(cx,cy,rad,color)=>{
  const rg=ctx.createRadialGradient(cx,cy,10,cx,cy,rad);
  rg.addColorStop(0,color);rg.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=rg;ctx.fillRect(cx-rad,cy-rad,rad*2,rad*2);
 };
 drawGlow(width*0.14,height*0.16,width*0.42,t.glowA);
 drawGlow(width*0.88,height*0.48,width*0.46,t.glowB);
 drawGlow(width*0.20,height*0.82,width*0.44,t.glowC);

 // 3. Official SEGA theme backdrop at top with silky alpha-masked fade (zero hard seam!)
 const artwork=images.get('background');
 if(artwork&&artwork.naturalWidth&&artwork.naturalHeight){
  const topH=Math.min(height,Math.round(width*(artwork.naturalHeight/artwork.naturalWidth)));
  const alpha=opaque?1:(themeId==='mate'?0.76:0.80);
  if(height>topH){
   const tmp=document.createElement('canvas');tmp.width=width;tmp.height=topH;
   const tctx=tmp.getContext('2d');
   try{
    if(tctx){
     tctx.drawImage(artwork,0,0,width,topH);
     tctx.globalCompositeOperation='destination-in';
     const mask=tctx.createLinearGradient(0,0,0,topH);
     mask.addColorStop(0,'rgba(0,0,0,1)');
     mask.addColorStop(0.62,'rgba(0,0,0,0.92)');
     mask.addColorStop(1,'rgba(0,0,0,0)');
     tctx.fillStyle=mask;tctx.fillRect(0,0,width,topH);
     ctx.save();ctx.globalAlpha=alpha;ctx.drawImage(tmp,0,0,width,topH);ctx.restore();
    }else{
     ctx.save();ctx.globalAlpha=alpha;ctx.drawImage(artwork,0,0,width,topH);ctx.restore();
    }
   }finally{releaseCanvasVram197(tmp);}
  }else{
   ctx.save();ctx.globalAlpha=alpha;ctx.drawImage(artwork,0,0,width,topH);ctx.restore();
  }
 }

 if(themeId==='xvx'){
  // Crystalline coordinate grid + prismatic diagonal light rays
  ctx.save();
  ctx.strokeStyle=t.gridColor;ctx.lineWidth=1;
  for(let gx=0;gx<=width;gx+=64){ctx.beginPath();ctx.moveTo(gx,0);ctx.lineTo(gx,height);ctx.stroke();}
  for(let gy=0;gy<=height;gy+=64){ctx.beginPath();ctx.moveTo(0,gy);ctx.lineTo(width,gy);ctx.stroke();}
  ctx.strokeStyle=t.stripeColor;ctx.lineWidth=2;
  for(let i=-2;i<12;i++){
   const sx=i*220-160;
   ctx.beginPath();ctx.moveTo(sx,0);ctx.lineTo(sx+height*0.26,height);ctx.stroke();
  }
  ctx.restore();

  // Official X-VERSE-X prismatic corner laser beams (top-right, exact aspect ratio)
  const corner=images.get('xvxCorner');
  if(corner&&corner.naturalWidth&&corner.naturalHeight){
   const cw=Math.min(width*0.64,corner.naturalWidth);
   const ch=cw*(corner.naturalHeight/corner.naturalWidth);
   ctx.save();ctx.globalAlpha=0.88;
   ctx.drawImage(corner,width-cw,0,cw,ch);
   ctx.restore();
  }

  // Official X-VERSE-X glowing crystal globe accents (bottom-left & mid-right echo)
  const globe=images.get('xvxGlobe');
  if(globe&&globe.naturalWidth&&globe.naturalHeight){
   ctx.save();ctx.globalAlpha=0.44;
   const g1=Math.round(width*0.31);
   ctx.drawImage(globe,-g1*0.24,height-g1*0.76,g1,g1);
   if(height>1450){
    ctx.globalAlpha=0.28;
    const g2=Math.round(width*0.25);
    ctx.drawImage(globe,width-g2*0.66,Math.round(height*0.44),g2,g2);
   }
   ctx.restore();
  }

  // Top & bottom prismatic hairline trim
  const drawPrismTrim=(ty,th)=>{
   const pg=ctx.createLinearGradient(0,ty,width,ty);
   t.accentBar.forEach((c,i)=>pg.addColorStop(i/(t.accentBar.length-1),c));
   ctx.fillStyle=pg;ctx.fillRect(0,ty,width,th);
  };
  drawPrismTrim(0,7);
  drawPrismTrim(height-7,7);
 }else if(themeId==='paradiselost'){
  // PARADISE LOST Cyber-Glitch Backdrop: extend tiled backdrop vertically + official ink & spray-paint lines
  if(artwork&&artwork.naturalWidth&&artwork.naturalHeight){
   const tileH=Math.round(width*(artwork.naturalHeight/artwork.naturalWidth));
   if(height>tileH){
    ctx.save();ctx.globalAlpha=0.58;
    for(let ty=tileH-140;ty<height;ty+=Math.max(400,tileH-180)){
     ctx.drawImage(artwork,0,ty,width,tileH);
    }
    ctx.restore();
   }
  }
  const plInk=images.get('plInk');
  if(plInk&&plInk.naturalWidth&&plInk.naturalHeight){
   const ih=Math.round(width*(plInk.naturalHeight/plInk.naturalWidth));
   ctx.save();ctx.globalAlpha=0.72;
   ctx.drawImage(plInk,0,0,width,ih);
   if(height>1450){
    ctx.globalAlpha=0.52;
    ctx.drawImage(plInk,0,Math.max(ih*0.55,height-ih),width,ih);
   }
   ctx.restore();
  }
  const plLines=images.get('plLines');
  if(plLines&&plLines.naturalWidth&&plLines.naturalHeight){
   const lh=Math.round(width*(plLines.naturalHeight/plLines.naturalWidth));
   ctx.save();ctx.globalAlpha=0.76;
   ctx.drawImage(plLines,0,24,width,lh);
   if(height>1450){
    ctx.globalAlpha=0.55;
    ctx.drawImage(plLines,0,Math.max(lh*0.65,height-lh-32),width,lh);
   }
   ctx.restore();
  }
  // Top & bottom PARADISE LOST neon trim
  const drawPlTrim=(ty,th)=>{
   const pg=ctx.createLinearGradient(0,ty,width,ty);
   t.accentBar.forEach((c,i)=>pg.addColorStop(i/(t.accentBar.length-1),c));
   ctx.fillStyle=pg;ctx.fillRect(0,ty,width,th);
  };
  drawPlTrim(0,8);
  drawPlTrim(height-8,8);
 }else if(themeId==='mate'){
  // MATE Pop-Art ambient diagonal sunlit bands + subtle halftone pop texture
  ctx.save();
  ctx.strokeStyle='rgba(255, 198, 60, 0.16)';ctx.lineWidth=26;
  for(let i=-4;i<22;i++){
   const sx=i*180;
   ctx.beginPath();ctx.moveTo(sx,0);ctx.lineTo(sx-height*0.28,height);ctx.stroke();
  }
  ctx.restore();

  // Official MATE floating neon ribbons & pop clouds — top crop + bottom hazard stripe crop (natural aspect!)
  const floatImg=images.get('mateFloat');
  if(floatImg&&floatImg.naturalWidth&&floatImg.naturalHeight){
   const nw=floatImg.naturalWidth,nh=floatImg.naturalHeight;
   const scale=width/nw;
   // Top ribbon crop (top 38% of art-mate-float, tucked sleekly along top edge so MATE logo pops crisply!)
   const topSrcH=Math.round(nh*0.38);
   const topDstH=Math.round(topSrcH*scale);
   ctx.save();ctx.globalAlpha=0.88;
   ctx.drawImage(floatImg,0,0,nw,topSrcH,0,-Math.round(62*scale),width,topDstH);
   ctx.restore();
   // Bottom hazard stripe & clouds crop (bottom 34% anchored flush to bottom)
   const botSrcY=Math.round(nh*0.66);
   const botSrcH=nh-botSrcY;
   const botDstH=Math.round(botSrcH*scale);
   ctx.save();ctx.globalAlpha=0.92;
   ctx.drawImage(floatImg,0,botSrcY,nw,botSrcH,0,height-botDstH,width,botDstH);
   ctx.restore();
  }

  // Official MATE 3D lightning bolts, stars & pop bubbles along outer margins
  const bubbles=images.get('mateBubbles');
  if(bubbles&&bubbles.naturalWidth&&bubbles.naturalHeight){
   const bh=Math.round(width*(bubbles.naturalHeight/bubbles.naturalWidth));
   ctx.save();ctx.globalAlpha=0.76;
   ctx.drawImage(bubbles,0,36,width,bh);
   if(height>1450){
    ctx.globalAlpha=0.58;
    ctx.drawImage(bubbles,0,Math.max(bh*0.65,height-bh-50),width,bh);
   }
   ctx.restore();
  }
 }else{
  // Official legacy / new theme backdrop: luminous fine grid + diagonal shimmer + dual official art layers
  if(t.isDark&&artwork&&artwork.naturalWidth&&artwork.naturalHeight){
   const tileH=Math.round(width*(artwork.naturalHeight/artwork.naturalWidth));
   if(height>tileH){
    ctx.save();ctx.globalAlpha=0.46;
    for(let ty=tileH-140;ty<height;ty+=Math.max(400,tileH-180)){
     ctx.drawImage(artwork,0,ty,width,tileH);
    }
    ctx.restore();
   }
  }
  ctx.save();
  ctx.strokeStyle=t.gridColor;ctx.lineWidth=1;
  for(let gx=0;gx<=width;gx+=72){ctx.beginPath();ctx.moveTo(gx,0);ctx.lineTo(gx,height);ctx.stroke();}
  for(let gy=0;gy<=height;gy+=72){ctx.beginPath();ctx.moveTo(0,gy);ctx.lineTo(width,gy);ctx.stroke();}
  ctx.strokeStyle=t.stripeColor;ctx.lineWidth=1.8;
  for(let i=-2;i<12;i++){
   const sx=i*230-140;
   ctx.beginPath();ctx.moveTo(sx,0);ctx.lineTo(sx+height*0.24,height);ctx.stroke();
  }
  ctx.restore();

  const l1=images.get('layer1');
  if(l1&&l1.naturalWidth&&l1.naturalHeight){
   const l1h=Math.round(width*(l1.naturalHeight/l1.naturalWidth));
   ctx.save();ctx.globalAlpha=t.isDark?0.58:0.42;
   ctx.drawImage(l1,0,0,width,l1h);
   if(height>1450){
    ctx.globalAlpha=t.isDark?0.42:0.30;
    ctx.drawImage(l1,0,Math.max(l1h*0.55,height-l1h),width,l1h);
   }
   ctx.restore();
  }
  const l2=images.get('layer2');
  if(l2&&l2.naturalWidth&&l2.naturalHeight){
   const l2h=Math.round(width*(l2.naturalHeight/l2.naturalWidth));
   ctx.save();ctx.globalAlpha=t.isDark?0.64:0.48;
   ctx.drawImage(l2,0,18,width,l2h);
   if(height>1450){
    ctx.globalAlpha=t.isDark?0.46:0.34;
    ctx.drawImage(l2,0,Math.max(l2h*0.62,height-l2h-24),width,l2h);
   }
   ctx.restore();
  }

  const drawAccentTrim=(ty,th)=>{
   const pg=ctx.createLinearGradient(0,ty,width,ty);
   t.accentBar.forEach((c,i)=>pg.addColorStop(i/(t.accentBar.length-1),c));
   ctx.fillStyle=pg;ctx.fillRect(0,ty,width,th);
  };
  drawAccentTrim(0,7);
  drawAccentTrim(height-7,7);
 }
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
 const ts=shareExportThemeSpec108(theme);
 if((!board||board==='none')&&ts?.id==='mystery'){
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
 if((!board||board==='none')&&ts?.isDark){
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
 return SHARE_BOARD_STYLES108[board]||SHARE_BOARD_STYLES108.none;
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
function shareCanvasTrophyPlate108(ctx,model,images,x,y,maxW,h,align='left'){
 const trophyImg=images.get('trophy');
 if(trophyImg&&trophyImg.naturalWidth&&trophyImg.naturalHeight){
  ctx.save();
  ctx.shadowColor='rgba(20, 14, 38, 0.26)';ctx.shadowBlur=10;ctx.shadowOffsetY=3;
  const alignX=align==='center'?0.5:align==='right'?1:0;
  const boxX=align==='center'?x-maxW/2:align==='right'?x-maxW:x;
  shareCanvasImageContain108(ctx,trophyImg,boxX,y,maxW,h,alignX,0.5);
  ctx.restore();
  return;
 }
 const text=model.trophyName||'未佩戴称号';
 const tc=String(model.trophyColor||'normal').toLowerCase();
 const styles={
  rainbow:{stops:['#ff55ab','#ffab4c','#fff066','#3ef4b8','#3fc8ff','#a56bff','#ff6ec7'],border:'#9333ea',ink:'#1b0b3a',glow:'rgba(168, 85, 247, 0.44)',inner:'rgba(255,255,255,0.92)'},
  platina:{stops:['#ffffff','#fffff4','#ffffe2','#ffeaa0','#ffe08a','#fff3c0'],border:'#d4b970',ink:'#2c2108',glow:'rgba(196, 166, 92, 0.32)',inner:'rgba(255,255,255,0.98)'},
  gold:{stops:['#fff98a','#fff052','#ffde26','#dc9414','#c97b08','#e5a324'],border:'#9c5900',ink:'#2b1200',glow:'rgba(186, 106, 0, 0.46)',inner:'rgba(255,255,210,0.94)'},
  silver:{stops:['#ffffff','#9fe3ff','#f0faff','#5ec3f8','#dcf4ff','#ffffff'],border:'#0284c7',ink:'#0c2640',glow:'rgba(14, 165, 233, 0.36)',inner:'rgba(255,255,255,0.94)'},
  copper:{stops:['#ffe2c8','#fb823b','#ffd2a8','#d44f15','#f79e5e','#ffe7cf'],border:'#9a3412',ink:'#ffffff',glow:'rgba(194, 65, 12, 0.40)',inner:'rgba(255,244,230,0.82)'},
  ultima:{stops:['#ffffff','#fffef8','#f7eac0','#ead492'],border:'#2b242e',ink:'#111116',glow:'rgba(24, 18, 28, 0.28)',inner:'rgba(255,255,255,0.72)'},
  normal:{stops:['#ffffff','#ffffff'],border:'#cbd5e1',ink:'#18181b',glow:'rgba(15, 23, 42, 0.12)',inner:'rgba(255,255,255,0.96)'}
 };
 const st=styles[tc]||styles.normal;
 const plateH=Math.min(h,54),fontSize=23;
 ctx.save();
 ctx.font=shareCanvasFont108(fontSize,900);
 const label=text;
 const isUlt=tc==='ultima';
 const isNorm=!styles[tc]||tc==='normal';
 const extraPad=isUlt?116:56;
 const tw=Math.min(maxW-(isUlt?112:48),ctx.measureText(label).width);
 const pw=Math.max(isUlt?380:340,Math.min(maxW,Math.ceil(tw+extraPad)));
 const px=align==='center'?x-pw/2:align==='right'?x-pw:x;
 const py=y+(h-plateH)/2;
 ctx.shadowColor=st.glow;ctx.shadowBlur=isNorm?10:16;ctx.shadowOffsetY=isNorm?3:4;
 if(isUlt){
  const centerG=ctx.createLinearGradient(px,py,px,py+plateH);
  centerG.addColorStop(0,'#ffffff');centerG.addColorStop(0.58,'#fffef8');centerG.addColorStop(0.84,'#f7eac0');centerG.addColorStop(1,'#ead492');
  ctx.fillStyle=centerG;
 }else if(isNorm){
  ctx.fillStyle='#ffffff';
 }else{
  const g=ctx.createLinearGradient(px,py,px+pw,py+plateH);
  st.stops.forEach((c,i)=>g.addColorStop(i/(st.stops.length-1),c));
  ctx.fillStyle=g;
 }
 shareCanvasRound(ctx,px,py,pw,plateH,11);ctx.fill();
 ctx.shadowColor='transparent';
 ctx.save();shareCanvasRound(ctx,px,py,pw,plateH,11);ctx.clip();
 if(isUlt){
  // Official CHUNITHM-NET ULTIMA plaque: diagonal crimson-rose ribbons + charcoal black corner tips!
  const slant=plateH*0.66;
  const wingTop=Math.round(plateH*1.12);
  const blackTop=Math.round(plateH*0.36);
  const blackSide=Math.round(plateH*0.54);
  const drawCrimsonGrad=(x0,y0,x1,y1)=>{
   const cg=ctx.createLinearGradient(x0,y0,x1,y1);
   cg.addColorStop(0,'#b61646');cg.addColorStop(0.24,'#ea2b62');cg.addColorStop(0.50,'#ff7aa2');
   cg.addColorStop(0.72,'#cd1a4f');cg.addColorStop(0.92,'#f2386c');cg.addColorStop(1,'#ff9ab8');
   return cg;
  };
  // Left crimson diagonal wing
  ctx.fillStyle=drawCrimsonGrad(px,py,px+wingTop,py+plateH*0.6);
  ctx.beginPath();
  ctx.moveTo(px,py);ctx.lineTo(px+wingTop,py);ctx.lineTo(px+wingTop-slant,py+plateH);ctx.lineTo(px,py+plateH);
  ctx.closePath();ctx.fill();
  // Left charcoal corner tip
  const lb=ctx.createLinearGradient(px,py,px+blackTop,py+blackSide);
  lb.addColorStop(0,'#18141d');lb.addColorStop(0.65,'#352b3b');lb.addColorStop(1,'#151119');
  ctx.fillStyle=lb;
  ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+blackTop,py);ctx.lineTo(px,py+blackSide);ctx.closePath();ctx.fill();
  // Right crimson diagonal wing (180° rotational mirror)
  ctx.fillStyle=drawCrimsonGrad(px+pw,py+plateH,px+pw-wingTop,py+plateH*0.4);
  ctx.beginPath();
  ctx.moveTo(px+pw-wingTop+slant,py);ctx.lineTo(px+pw,py);ctx.lineTo(px+pw,py+plateH);ctx.lineTo(px+pw-wingTop,py+plateH);
  ctx.closePath();ctx.fill();
  // Right charcoal corner tip
  const rb=ctx.createLinearGradient(px+pw,py+plateH,px+pw-blackTop,py+plateH-blackSide);
  rb.addColorStop(0,'#18141d');rb.addColorStop(0.65,'#352b3b');rb.addColorStop(1,'#151119');
  ctx.fillStyle=rb;
  ctx.beginPath();ctx.moveTo(px+pw,py+plateH);ctx.lineTo(px+pw-blackTop,py+plateH);ctx.lineTo(px+pw,py+plateH-blackSide);ctx.closePath();ctx.fill();
  // Delicate top glass gloss
  const topG=ctx.createLinearGradient(px,py,px,py+plateH*0.48);
  topG.addColorStop(0,'rgba(255,255,255,0.28)');topG.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=topG;ctx.fillRect(px,py,pw,plateH*0.48);
 }else if(!isNorm){
  // Luminous top gloss + angled prism specular glint clipped inside metallic/rainbow plaques
  const topG=ctx.createLinearGradient(px,py,px,py+plateH*0.52);
  topG.addColorStop(0,'rgba(255,255,255,0.58)');topG.addColorStop(1,'rgba(255,255,255,0.06)');
  ctx.fillStyle=topG;ctx.fillRect(px,py,pw,plateH*0.52);
  ctx.fillStyle='rgba(255,255,255,0.28)';
  ctx.beginPath();ctx.moveTo(px+pw*0.18,py);ctx.lineTo(px+pw*0.28,py);ctx.lineTo(px+pw*0.20,py+plateH);ctx.lineTo(px+pw*0.10,py+plateH);ctx.fill();
  ctx.fillStyle='rgba(255,255,255,0.22)';
  ctx.beginPath();ctx.moveTo(px+pw*0.76,py);ctx.lineTo(px+pw*0.82,py);ctx.lineTo(px+pw*0.74,py+plateH);ctx.lineTo(px+pw*0.68,py+plateH);ctx.fill();
 }
 ctx.restore();
 ctx.strokeStyle=st.border;ctx.lineWidth=isUlt?2.8:(isNorm?2:2.5);shareCanvasRound(ctx,px,py,pw,plateH,11);ctx.stroke();
 ctx.strokeStyle=st.inner;ctx.lineWidth=1.3;shareCanvasRound(ctx,px+2.5,py+2.5,pw-5,plateH-5,8.5);ctx.stroke();
 ctx.textAlign='center';ctx.textBaseline='middle';
 if(tc==='copper'){ctx.shadowColor='rgba(0,0,0,0.55)';ctx.shadowBlur=6;ctx.shadowOffsetY=1;}
 else if(!isNorm){ctx.shadowColor='rgba(255,255,255,0.92)';ctx.shadowBlur=6;ctx.shadowOffsetY=1;}
 shareCanvasText(ctx,label,px+pw/2,py+plateH/2+1,pw-(isUlt?108:36),fontSize,st.ink,900);
 ctx.restore();
}
function shareCanvasHeader(ctx,model,images,width,padOverride=null){
 const t=shareExportThemeSpec108(model.theme);
 const cc=model.customCard||null;
 const bs=cc&&typeof resolveCardBoardSpec236==='function'?resolveCardBoardSpec236(model,cc):shareBoardSpec108(model.board,model.theme);
 const bsStroke=bs.isDark?(bs.strokeColor||'rgba(72, 214, 172, 0.34)'):'rgba(255, 255, 255, 0.84)';
 const pad=Number.isFinite(padOverride)?padOverride:(model.kind==='b50'?28:48),innerW=width-pad*2;
 const topShift=model.theme==='mate'?18:8;
 const brandY=22+topShift;

 // Top Brand Strip: Official Theme Logo (full opacity!) + Site Brand + Info Pills
 const logo=images.get('logo');
 let titleX=pad;
 if(logo&&logo.naturalWidth&&logo.naturalHeight){
  if(model.theme==='mate'){
   // Soft luminous cream halo behind MATE logo so bright yellow lettering stays razor-sharp!
   ctx.save();
   const halo=ctx.createRadialGradient(pad+100,brandY+38,14,pad+100,brandY+38,132);
   halo.addColorStop(0,'rgba(255, 255, 255, 0.92)');
   halo.addColorStop(0.65,'rgba(255, 252, 236, 0.58)');
   halo.addColorStop(1,'rgba(255, 255, 255, 0)');
   ctx.fillStyle=halo;ctx.fillRect(pad-32,brandY-24,264,124);
   ctx.restore();
  }
  ctx.save();
  ctx.shadowColor=model.theme==='mate'?'rgba(148, 74, 6, 0.34)':t.isDark?'rgba(0, 0, 0, 0.48)':'rgba(48, 30, 96, 0.24)';
  ctx.shadowBlur=12;ctx.shadowOffsetY=3;
  const placed=shareCanvasImageContain108(ctx,logo,pad,brandY-4,210,84,0,0.5);
  ctx.restore();
  titleX=pad+Math.ceil(placed.w)+22;
  ctx.save();
  ctx.fillStyle=t.pillBorder;
  shareCanvasRound(ctx,titleX-12,brandY+14,2.5,48,2);ctx.fill();
  ctx.restore();
 }
 shareCanvasText(ctx,'DeepChuni  |  深度查分',titleX,brandY+40,620,30,t.headerInk||t.ink,900);
 const subBadge=model.demo?'DEMO ARCHIVE · STUDIO EDITION':model.kind==='profile'?'PLAYER PASSPORT · STUDIO':model.combo&&model.targetLimit?('CUSTOM B'+model.targetLimit+' · STUDIO'):model.combo||model.custom?'CUSTOM SCORE SHEET · STUDIO':'BEST 50 · OFFICIAL RATING SHEET';
 shareCanvasText(ctx,subBadge,titleX,brandY+66,680,15.5,t.headerSub||t.inkSub,800);

 // Right-side status pills
 let pillCursor=width-pad;
 const pDate=shareCanvasPill108(ctx,model.date,pillCursor,brandY+22,{align:'right',size:15,weight:800,height:34,padX:14,bg:t.pillBg,border:t.pillBorder,color:t.inkSub});
 pillCursor=pDate.x-10;
 const pVer=shareCanvasPill108(ctx,shareExportRegionLabel108(model.region)+' · '+model.versionName,pillCursor,brandY+22,{align:'right',size:15.5,weight:800,height:34,padX:15,bg:t.pillBg,border:t.pillBorder,color:t.pillText});
 pillCursor=pVer.x-10;
 const isDarkTheme=!!shareExportThemeSpec108(model.theme)?.isDark;
 shareCanvasPill108(ctx,t.name,pillCursor,brandY+22,{align:'right',size:15.5,weight:900,height:34,padX:15,bg:isDarkTheme?(model.theme==='paradiselost'?'rgba(18,26,36,0.94)':t.pillBg):model.theme==='mate'?'rgba(255,244,194,0.95)':model.theme==='xvx'?'rgba(241,234,255,0.95)':t.pillBg,border:model.theme==='paradiselost'?'#3df5b3':t.sectionAccent,color:model.theme==='paradiselost'?'#3df5b3':t.sectionAccent});

 // Player Passport Hero Card — FULL Equipped Possession Board or Custom Profile Card!
 const heroY=brandY+96;
 const heroH=model.kind==='profile'?732:340;
 if(cc&&typeof drawCardCustomBackdrop236==='function'){
  drawCardCustomBackdrop236(ctx,cc,images,pad,heroY,innerW,heroH,26,model);
  if(typeof drawCardCustomLayers236==='function')drawCardCustomLayers236(ctx,cc,images,pad,heroY,innerW,heroH,26,'back');
 }else{
  shareCanvasBoard(ctx,model,pad,heroY,innerW,heroH,26);
 }

 // Subtle oversized watermark inside hero board
 ctx.save();shareCanvasRound(ctx,pad,heroY,innerW,heroH,26);ctx.clip();
 ctx.globalAlpha=model.board==='none'?0.16:0.20;
 ctx.textAlign='right';
 shareCanvasText(ctx,t.watermark,pad+innerW-16,heroY+heroH+18,460,Math.round(heroH*0.95),'#ffffff',900);
 ctx.restore();

 // Top Row inside Equipped Board: Equipped Possession Board Status Badge | Level & Played Pills
 shareCanvasPill108(ctx,bs.badge,pad+22,heroY+14,{size:15.5,weight:900,height:34,padX:16,bg:bs.pillBg,border:bs.border,color:bs.ink,shadow:'rgba(20, 14, 38, 0.10)'});
 let topRightX=pad+innerW-22;
 const lvText=model.rebornCount>0&&model.rawLevel!=null?('Lv. ★'+model.rebornCount+' '+model.rawLevel):model.totalLevel!=null?('Lv. '+model.totalLevel):'';
 if(lvText){
  const pLv=shareCanvasPill108(ctx,lvText,topRightX,heroY+14,{align:'right',size:15.5,weight:900,height:34,padX:14,bg:bs.pillBg,border:bs.border,color:bs.ink});
  topRightX=pLv.x-10;
 }
 shareCanvasPill108(ctx,'已游玩 '+(model.played||0).toLocaleString('en-US')+' 谱面',topRightX,heroY+14,{align:'right',size:14.5,weight:800,height:34,padX:14,bg:bs.pillBg,border:bs.border,color:bs.muted});

 // Main Translucent Player Nameplate Zone (Equipped Possession Board shines directly through!)
 const panelX=pad+22,panelY=heroY+58,panelW=innerW-44,panelH=186;
 ctx.save();
 ctx.fillStyle=bs.frostBg;
 shareCanvasRound(ctx,panelX,panelY,panelW,panelH,20);ctx.fill();
 ctx.strokeStyle=bsStroke;ctx.lineWidth=1.8;ctx.stroke();
 ctx.restore();
 if(model.theme==='mystery')mysteryDrawHeroInlay232(ctx,images,panelX,panelY,panelW,panelH);

 // Avatar with crisp luminous frame
 const ax=panelX+20,ay=panelY+21,aSize=144;
 ctx.save();
 ctx.shadowColor='rgba(30, 20, 56, 0.20)';ctx.shadowBlur=14;ctx.shadowOffsetY=4;
 ctx.fillStyle=bs.isDark?(bs.avatarRim||'rgba(52, 245, 181, 0.56)'):'#ffffff';shareCanvasRound(ctx,ax-4,ay-4,aSize+8,aSize+8,22);ctx.fill();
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

 // Player Name + Meta + LARGE ENLARGED TROPHY RIGHT INSIDE THE NAMEPLATE!
 const nx=ax+aSize+26;
 const ratingBlockW=350;
 const nameWidth=panelW-(nx-panelX)-ratingBlockW-32;
 const headerDisplayName236=(cc?.name?.trim())||model.name;
 if(cc&&typeof drawCardNameStyled236==='function')drawCardNameStyled236(ctx,headerDisplayName236,nx,ay+37,nameWidth,46,bs.ink,cc);
 else shareCanvasText(ctx,headerDisplayName236,nx,ay+37,nameWidth,46,bs.ink,900);
 const codeLabel=model.demo?'演示档案 · 非真实玩家':model.hideCode?'好友码已隐藏':model.friendCode?'好友码 '+model.friendCode:'好友码未提供';
 const metaParts=[codeLabel];
 if(model.totalLevel!=null)metaParts.push('总等级 Lv.'+model.totalLevel);
 metaParts.push(model.kind==='profile'?((model.op.opSongs||0)+' 曲 · '+shareExportRegionLabel108(model.region)+' '+model.versionName):(model.label+(model.filtered?' · 已筛选':'')+' · '+shareExportRegionLabel108(model.region)+' '+model.versionName));
 shareCanvasText(ctx,metaParts.join('  ·  '),nx,ay+67,nameWidth,16.5,bs.muted,800);

 // Enlarged Official Trophy / CHUNITHM-NET Plate right inside the Nameplate (68px tall, up to 780px wide!)
 shareCanvasTrophyPlate108(ctx,model,images,nx,ay+86,Math.min(780,nameWidth),66,'left');

 // Right Rating Showcase Block (with crisp outline halo for high contrast on ALL boards!)
 const rx=panelX+panelW-26;
 ctx.save();
 ctx.textAlign='right';
 shareCanvasText(ctx,model.profileRatingLabel+'  【'+model.ratingLabel+'】',rx,ay+24,ratingBlockW,16.5,bs.ink,800);
 const ratingText=Number.isFinite(model.rating)?fixed(model.rating):'—';
 ctx.font=shareCanvasFont108(80,900);
 ctx.lineJoin='round';ctx.lineWidth=6;ctx.strokeStyle=bs.isDark?'rgba(10, 14, 24, 0.86)':'rgba(255, 255, 255, 0.86)';
 ctx.strokeText(ratingText,rx,ay+100);
 ctx.fillStyle=shareCanvasRatingColor(ctx,model.rating,rx-215,ay+30,215,!!bs.isDark,model.version);
 ctx.fillText(ratingText,rx,ay+100);
 ctx.restore();
 // Official Equipped Board Seal + Official SEGA Class Emblem Icons right beneath Rating
 const boardSeal=shareCanvasPill108(ctx,(model.board&&model.board!=='none'?'✦ ':'◈ ')+bs.en,rx,ay+114,{align:'right',size:13,weight:900,height:28,padX:13,bg:bs.pillBg,border:bs.border,color:bs.accent});
 const ceBaseImg=images.get('ceBase'),ceMedalImg=images.get('ceMedal');
 if(ceBaseImg||ceMedalImg){
  const ceH=34,ceW=Math.round(ceH*(94/46));
  const ceX=boardSeal.x-ceW-10,ceY=ay+110;
  ctx.save();
  ctx.shadowColor='rgba(12, 16, 28, 0.28)';ctx.shadowBlur=6;ctx.shadowOffsetY=2;
  if(ceBaseImg)ctx.drawImage(ceBaseImg,ceX,ceY,ceW,ceH);
  if(ceMedalImg)ctx.drawImage(ceMedalImg,ceX,ceY,ceW,ceH);
  ctx.restore();
 }

 if(model.kind==='b50'){
  // Bottom 4-Pill KPI Summary Strip inside Hero (semi-translucent so equipped board gleams softly around it)
  const kpiY=panelY+panelH+14,kpiH=66,kpiGap=14;
  const kpiW=(panelW-kpiGap*3)/4;
  const hasOldNew=!model.custom&&model.oldMean!=null&&model.newMean!=null;
  const kpis=[
   {
    label:'PLAYER OVER POWER',
    val:(model.op.missing?'≥ ':'')+shareExportNumber(model.op.op)+'  ('+shareExportNumber(model.op.pct)+'%)',
    pct:model.op.pct||0,
    accent:true
   },
   hasOldNew
    ?{label:'OLD BEST 30 均值',val:shareExportNumber(model.oldMean,4),sub:'旧曲池 30 谱面均分'}
    :{label:'分表口径',val:model.label,sub:model.combo?'自定义分表导出':model.custom?'混合/专题榜单':'旧版 B30 参考'},
   hasOldNew
    ?{label:'NEW BEST 20 均值',val:shareExportNumber(model.newMean,4),sub:'新曲池 20 谱面均分'}
    :{label:'当前榜单均值'+(model.combo&&model.targetLimit&&model.selectedCount<model.targetLimit?' ('+model.selectedCount+'/'+model.targetLimit+')':''),val:model.combo&&model.targetLimit&&model.selectedCount<model.targetLimit?(shareExportNumber(model.selectedActualMean,4)+' · 折算 '+shareExportNumber(model.selectedMean,4)):shareExportNumber(model.selectedMean,4),sub:'共 '+model.selectedCount+' 张谱面计入'},
   hasOldNew
    ?{label:'B30 + N20 综合均值',val:shareExportNumber(model.selectedMean,4),sub:'合计 '+model.selectedCount+' 张 · 5 曲 / 行'}
    :model.fittedMode&&model.fittedQuality
     ?(()=>{
      const q=model.fittedQuality;
      const nd=Number.isFinite(q.netDiff)?((q.netDiff>0.0004?'+':q.netDiff<-0.0004?'':'±')+(Math.abs(q.netDiff)<=0.0004?'0.00':q.netDiff.toFixed(2))):'';
      const hasWe=(q.we||0)>0;
      const hasDel=(q.del||0)>0;
      const extraLbl=(hasWe?'/终末':'')+(hasDel?'/删曲':'');
      return {
       label:'干货/偏硬/偏水/水分'+extraLbl+(nd?(' · 较官方混合 '+nd):''),
       val:`干${q.dryPct}% 硬${q.firmPct||0}% 偏水${q.softPct||0}% 水${q.waterPct}%`+(hasWe?` 终${q.wePct||0}%`:'')+(hasDel?` 删${q.delPct||0}%`:''),
       fittedQuality:q
      };
     })()
     :{label:'定数与曲库',val:model.fittedMode?('拟合·'+fittedModeLabel188(model.fittedMode,true)):model.versionName,sub:shareExportRegionLabel108(model.region)+'曲库 · 5 曲 / 行'}
  ];
  kpis.forEach((item,idx)=>{
   const kx=panelX+idx*(kpiW+kpiGap);
   ctx.save();
   ctx.fillStyle=bs.kpiBg;
   shareCanvasRound(ctx,kx,kpiY,kpiW,kpiH,14);ctx.fill();
   ctx.strokeStyle=bsStroke;ctx.lineWidth=1.5;ctx.stroke();
   shareCanvasText(ctx,item.label,kx+16,kpiY+21,kpiW-32,item.fittedQuality?11.5:12.5,bs.muted,800);
   const valFill=item.accent&&model.board==='rainbow'?shareCanvasRatingColor(ctx,17,kx+16,kpiY+26,Math.min(kpiW-32,260),!!bs.isDark):(item.accent?bs.accent:bs.ink);
   shareCanvasText(ctx,item.val,kx+16,kpiY+46,kpiW-32,item.fittedQuality?15.5:21,valFill,900);
   if(item.accent){
    // Sleek mini OP progress rail along bottom of pill 1
    const rx0=kx+16,rw=kpiW-32,ry0=kpiY+kpiH-8;
    ctx.fillStyle=bs.isDark?'rgba(255,255,255,0.12)':'rgba(128,120,160,0.18)';shareCanvasRound(ctx,rx0,ry0,rw,4.5,3);ctx.fill();
    ctx.fillStyle=shareCanvasRatingColor(ctx,17,rx0,ry0,rw,!!bs.isDark);
    shareCanvasRound(ctx,rx0,ry0,Math.max(4,Math.min(rw,rw*(item.pct/100))),4.5,3);ctx.fill();
   }else if(item.fittedQuality){
    // Proportional Bar: 干货 (Red) | 偏硬 (Yellow) | 标准 (Slate) | 偏水 (Green) | 水分 (Aqua Blue) | 终末 WE (Violet)
    const q=item.fittedQuality,rx0=kx+16,rw=kpiW-32,ry0=kpiY+kpiH-10,rh=6.5;
    ctx.save();
    shareCanvasRound(ctx,rx0,ry0,rw,rh,3.5);ctx.clip();
    ctx.fillStyle=bs.isDark?'rgba(148,163,184,0.34)':'rgba(148,163,184,0.40)';
    ctx.fillRect(rx0,ry0,rw,rh);
    let curX=rx0;
    const segs=[
     [q.dryPct||0,'#dc2626'],
     [q.firmPct||0,'#eab308'],
     [q.stdPct||0,bs.isDark?'rgba(148,163,184,0.36)':'rgba(148,163,184,0.44)'],
     [q.softPct||0,'#22c55e'],
     [q.waterPct||0,'#0284c7'],
     [q.wePct||0,'#a855f7'],
     [q.delPct||0,'#475569']
    ];
    for(const [pct,col] of segs){
     if(pct<=0)continue;
     const sw=rw*(pct/100);
     ctx.fillStyle=col;
     ctx.fillRect(curX,ry0,sw+0.5,rh);
     curX+=sw;
    }
    ctx.restore();
   }
   ctx.restore();
  });
 }else if(model.kind==='profile'){
  // Spacious Widescreen Profile Card OVER POWER + Official Achievement Showcase
  const opBoxY=panelY+panelH+18,opBoxH=244;
  ctx.save();
  ctx.fillStyle=bs.kpiBg;
  shareCanvasRound(ctx,panelX,opBoxY,panelW,opBoxH,20);ctx.fill();
  ctx.strokeStyle=bsStroke;ctx.lineWidth=2;ctx.stroke();
  ctx.restore();

  const ox=panelX+28,oy=opBoxY+44;
  shareCanvasText(ctx,'OVER POWER PROGRESS',ox,oy,420,18,bs.accent,900);
  shareCanvasText(ctx,(model.op.missing?'≥ ':'')+shareExportNumber(model.op.op),ox,oy+68,680,58,bs.ink,900);
  shareCanvasText(ctx,'/  '+shareExportNumber(model.op.max)+'  MAX OP',ox,oy+104,680,21,bs.muted,700);
  ctx.save();ctx.textAlign='right';
  shareCanvasText(ctx,shareExportNumber(model.op.pct)+'%',panelX+panelW-28,oy+78,420,82,shareCanvasRatingColor(ctx,17,panelX+panelW-420,oy,400,!!bs.isDark),900);
  ctx.restore();

  const gx=ox,gy=oy+128,gw=panelW-56;
  ctx.save();
  ctx.fillStyle=bs.isDark?'rgba(255,255,255,0.12)':model.theme==='mate'?'rgba(232,164,48,0.18)':'rgba(124,96,192,0.16)';
  shareCanvasRound(ctx,gx,gy,gw,22,11);ctx.fill();
  ctx.fillStyle=shareCanvasRatingColor(ctx,17,gx,gy,gw,!!bs.isDark);
  shareCanvasRound(ctx,gx,gy,Math.max(12,Math.min(gw,gw*(model.op.pct||0)/100)),22,11);ctx.fill();
  ctx.restore();
  shareCanvasText(ctx,(model.op.opSongs||0)+' 曲有效计入  ·  '+(model.played||0)+' / '+(model.achievements?.total||0)+' 谱面已游玩',gx,gy+54,gw,18,bs.muted,700);

  // 4-Tile Official SEGA Achievement Showcase Row
  const achY=opBoxY+opBoxH+16,achH=184,achGap=16;
  const achW=(panelW-achGap*3)/4;
  const ach=model.achievements||{};
  const tiles=[
   {key:'lamp:alljusticecritical',fallback:'AJC',label:'ALL JUSTICE CRITICAL',count:ach.ajc||0,accent:'#d946ef'},
   {key:'lamp:alljustice',fallback:'AJ',label:'ALL JUSTICE (含 AJC)',count:ach.aj||0,accent:'#f59e0b'},
   {key:'lamp:fullcombo',fallback:'FC',label:'FULL COMBO (含 AJ)',count:ach.fc||0,accent:'#10b981'},
   {key:'rank:sssp',fallback:'SSS+',label:'RANK SSS+ 谱面',count:ach.sssp||0,accent:'#6366f1'}
  ];
  tiles.forEach((tile,i)=>{
   const tx0=panelX+i*(achW+achGap);
   ctx.save();
   ctx.fillStyle=bs.kpiBg;
   shareCanvasRound(ctx,tx0,achY,achW,achH,18);ctx.fill();
   ctx.strokeStyle=bsStroke;ctx.lineWidth=1.5;ctx.stroke();
   const iconImg=images.get(tile.key);
   if(iconImg){
    shareCanvasImageContain108(ctx,iconImg,tx0+20,achY+20,achW-40,28,0,0.5);
   }else{
    shareCanvasText(ctx,tile.fallback,tx0+22,achY+42,achW-44,24,tile.accent,900);
   }
   shareCanvasText(ctx,String(tile.count),tx0+22,achY+116,achW-44,54,bs.ink,900);
   shareCanvasText(ctx,tile.label,tx0+22,achY+152,achW-44,14.5,bs.muted,800);
   ctx.restore();
  });
 }

 if(cc&&typeof drawCardCustomLayers236==='function'){
  drawCardCustomLayers236(ctx,cc,images,pad,heroY,innerW,heroH,26,'front');
 }
 return heroY+heroH+(model.kind==='b50'?16:28);
}
function shareCanvasSectionBar108(ctx,group,x,y,w,theme,board='none',images=null){
 const h=44;
 const bs=shareBoardSpec108(board,theme.id);
 const hasBoard=board&&board!=='none';
 const isMystery232=theme.id==='mystery';
 if(isMystery232){
  mysteryDrawSectionPlaque232(ctx,x,y,w,h,14,images,group.label.startsWith('NEW')?'tiger':'dragon');
 }else{
  ctx.save();
  ctx.shadowColor=theme.cardShadow;ctx.shadowBlur=12;ctx.shadowOffsetY=4;
  ctx.fillStyle=theme.sectionBg;
  shareCanvasRound(ctx,x,y,w,h,14);ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle=theme.sectionBorder;ctx.lineWidth=1.4;
  shareCanvasRound(ctx,x,y,w,h,14);ctx.stroke();
  // Accent left bar matching equipped possession board or active theme
  shareCanvasRound(ctx,x,y,w,h,14);ctx.clip();
  const barG=ctx.createLinearGradient(x,y,x,y+h);
  if(board==='rainbow'){barG.addColorStop(0,'#ec4899');barG.addColorStop(0.5,'#38bdf8');barG.addColorStop(1,'#34d399');}
  else if(board==='platina'){barG.addColorStop(0,'#e8c47a');barG.addColorStop(0.5,'#fff5d6');barG.addColorStop(1,'#c99c4e');}
  else if(board==='gold'){barG.addColorStop(0,'#f59e0b');barG.addColorStop(0.5,'#fde047');barG.addColorStop(1,'#d97706');}
  else if(board==='silver'){barG.addColorStop(0,'#38bdf8');barG.addColorStop(0.5,'#bae6fd');barG.addColorStop(1,'#0284c7');}
  else{barG.addColorStop(0,theme.accentBar[0]);barG.addColorStop(0.5,theme.accentBar[2]||theme.accentBar[1]);barG.addColorStop(1,theme.accentBar[theme.accentBar.length-1]);}
  ctx.fillStyle=barG;ctx.fillRect(x,y,8,h);
  ctx.restore();
 }

 // Left Title
 shareCanvasText(ctx,theme.sectionIcon+'  '+group.label,x+22,y+29,w*0.54,21,isMystery232?'#fff6d1':theme.ink,900);

 // Right Telemetry Pills (Count | Mean | Max / Min)
 const validRatings=group.rows.map(r=>r.rating).filter(Number.isFinite);
 const mean=shareExportMean108(group.rows,group.rows.length);
 const maxRt=validRatings.length?Math.max(...validRatings):null;
 const minRt=validRatings.length?Math.min(...validRatings):null;
 let rx=x+w-12;
 if(maxRt!=null&&minRt!=null){
  const rangeP=shareCanvasPill108(ctx,'最高 '+fixed(maxRt)+'  /  底线 '+fixed(minRt),rx,y+7,{align:'right',size:14,weight:800,height:30,padX:12,bg:theme.pillBg,border:theme.pillBorder,color:theme.inkSub});
  rx=rangeP.x-8;
 }
 if(mean!=null){
  const isDarkTheme=!!shareExportThemeSpec108(theme.id)?.isDark;
  const meanP=shareCanvasPill108(ctx,'组均 '+shareExportNumber(mean,4),rx,y+7,{align:'right',size:14.5,weight:900,height:30,padX:12,bg:isDarkTheme?theme.pillBg:theme.id==='mate'?'rgba(255,244,196,0.94)':theme.id==='xvx'?'rgba(238,230,255,0.92)':theme.pillBg,border:hasBoard?bs.border:theme.sectionAccent,color:isDarkTheme?(theme.headerSub||theme.sectionAccent):theme.sectionAccent});
  rx=meanP.x-8;
 }
 shareCanvasPill108(ctx,group.rows.length+' 张',rx,y+7,{align:'right',size:14,weight:800,height:30,padX:11,bg:theme.pillBg,border:theme.pillBorder,color:theme.ink});
 return y+h+9;
}
function shareCanvasCard(ctx,row,index,groupLabel,x,y,w,h,image,images,theme,version=null){
 const t=theme||shareExportThemeSpec108('xvx');
 const dc=COLORS[row.level_index]||'#66597a';
 const shortDiff=['BAS','ADV','EXP','MAS','ULT'][row.level_index]||'—';

 // 1. Crisp Frosted Card Shell (or 24K Mirror-Gold Glossy Champagne Enamel for 'mystery')
 if(t.id==='mystery'){
  mysteryDrawEnamelCard232(ctx,x,y,w,h,14,images,{corners:true,sparks:index%5===1});
 }else{
  ctx.save();
  ctx.shadowColor=t.cardShadow;ctx.shadowBlur=12;ctx.shadowOffsetY=4;
  const cardFill=ctx.createLinearGradient(x,y,x,y+h);
  cardFill.addColorStop(0,t.cardBgTop);cardFill.addColorStop(1,t.cardBg);
  ctx.fillStyle=cardFill;
  shareCanvasRound(ctx,x,y,w,h,14);ctx.fill();
  ctx.restore();
 }

 // 2. Left Difficulty Accent Rail + Subtle Frosted Depth clipped cleanly to card radius
 ctx.save();
 shareCanvasRound(ctx,x,y,w,h,14);ctx.clip();
 if(!t.isDark&&t.id!=='mystery'){
  const tintG=ctx.createLinearGradient(x,y,x+w*0.54,y+h*0.35);
  tintG.addColorStop(0,dc);tintG.addColorStop(1,'rgba(255,255,255,0)');
  ctx.globalAlpha=0.055;
  ctx.fillStyle=tintG;
  ctx.fillRect(x,y,w,h);
  ctx.globalAlpha=1;
  // Soft top satin highlight hairline (keeps crisp glass feel without stark white glare)
  ctx.fillStyle='rgba(255, 255, 255, 0.42)';
  ctx.fillRect(x,y,w,1.5);
 }
 ctx.fillStyle=dc;ctx.fillRect(x,y,6,h);
 if(row.level_index===4){
  const ug=ctx.createLinearGradient(x,y,x,y+h);
  ug.addColorStop(0,'#ff2e63');ug.addColorStop(0.5,'#23202e');ug.addColorStop(1,'#ff2e63');
  ctx.fillStyle=ug;ctx.fillRect(x,y,6,h);
 }
 ctx.restore();

 // Crisp outer hairline
 if(t.id!=='mystery'){
  ctx.save();
  ctx.strokeStyle=t.cardBorder;ctx.lineWidth=1.25;
  shareCanvasRound(ctx,x,y,w,h,14);ctx.stroke();
  ctx.restore();
 }

 // 3. Left Column: 138x138 Rounded Jacket + Rank Corner Badge + Difficulty/Constant Bar
 const jSize=138,jx=x+11,jy=y+8;
 ctx.save();
 ctx.shadowColor='rgba(15, 23, 42, 0.20)';ctx.shadowBlur=7;ctx.shadowOffsetY=2;
 ctx.fillStyle=t.isDark?(t.cardBorder||'rgba(72, 214, 172, 0.36)'):'rgba(246, 249, 255, 0.72)';shareCanvasRound(ctx,jx-1.5,jy-1.5,jSize+3,jSize+3,11);ctx.fill();
 ctx.restore();
 shareCanvasImage(ctx,image,jx,jy,jSize,jSize,true,10);

 // Rank Corner Badge (#01 Gold / #02 Silver / #03 Bronze / #04+ Dark Glass)
 const rankLabel='#'+String(index).padStart(2,'0');
 ctx.save();
 ctx.beginPath();
 if(typeof ctx.roundRect==='function')ctx.roundRect(jx,jy,48,24,[10,0,10,0]);
 else shareCanvasRound(ctx,jx,jy,48,24,7);
 if(index===1){
  const rg=ctx.createLinearGradient(jx,jy,jx+48,jy+24);rg.addColorStop(0,'#fef08a');rg.addColorStop(1,'#eab308');
  ctx.fillStyle=rg;
 }else if(index===2){
  const rg=ctx.createLinearGradient(jx,jy,jx+48,jy+24);rg.addColorStop(0,'#f8fafc');rg.addColorStop(1,'#94a3b8');
  ctx.fillStyle=rg;
 }else if(index===3){
  const rg=ctx.createLinearGradient(jx,jy,jx+48,jy+24);rg.addColorStop(0,'#fed7aa');rg.addColorStop(1,'#d97706');
  ctx.fillStyle=rg;
 }else{
  ctx.fillStyle=t.rankChipBg;
 }
 ctx.fill();
 ctx.textAlign='center';ctx.textBaseline='middle';
 const rankInk=index===1?'#4a2500':index===2?'#1e293b':index===3?'#431407':'#ffffff';
 shareCanvasText(ctx,rankLabel,jx+24,jy+13,44,13.5,rankInk,900);
 ctx.restore();

 // Top-Right 「终末」(WE) OR 4-Tier 「干货 / 偏硬 / 偏水 / 水分」 Vivid Badge on Jacket
 if(row.fittedMode&&row.level_index===5){
  const weTag205='终末 '+(row.level&&row.level!=='WE'?String(row.level):'WE');
  const bw205=Math.min(jSize-40,76),bh205=24;
  ctx.save();
  ctx.shadowColor='rgba(10,14,28,0.42)';ctx.shadowBlur=6;ctx.shadowOffsetY=2;
  ctx.beginPath();
  if(typeof ctx.roundRect==='function')ctx.roundRect(jx+jSize-bw205,jy,bw205,bh205,[0,10,0,9]);
  else shareCanvasRound(ctx,jx+jSize-bw205,jy,bw205,bh205,6);
  const wg205=ctx.createLinearGradient(jx+jSize-bw205,jy,jx+jSize,jy+bh205);
  wg205.addColorStop(0,'#9333ea');wg205.addColorStop(1,'#db2777');
  ctx.fillStyle=wg205;
  ctx.fill();
  ctx.shadowColor='transparent';
  ctx.strokeStyle='rgba(255,255,255,0.88)';ctx.lineWidth=1.4;ctx.stroke();
  ctx.textAlign='center';ctx.textBaseline='middle';
  shareCanvasText(ctx,weTag205,jx+jSize-bw205/2,jy+bh205/2+0.5,bw205-6,12,'#ffffff',900);
  ctx.restore();
 }else if(row.fittedMode&&row.deleted){
  const bw206=44,bh206=24;
  ctx.save();
  ctx.shadowColor='rgba(10,14,28,0.42)';ctx.shadowBlur=6;ctx.shadowOffsetY=2;
  ctx.beginPath();
  if(typeof ctx.roundRect==='function')ctx.roundRect(jx+jSize-bw206,jy,bw206,bh206,[0,10,0,9]);
  else shareCanvasRound(ctx,jx+jSize-bw206,jy,bw206,bh206,6);
  const dg206=ctx.createLinearGradient(jx+jSize-bw206,jy,jx+jSize,jy+bh206);
  dg206.addColorStop(0,'#475569');dg206.addColorStop(1,'#334155');
  ctx.fillStyle=dg206;
  ctx.fill();
  ctx.shadowColor='transparent';
  ctx.strokeStyle='rgba(251,191,36,0.72)';ctx.lineWidth=1.4;ctx.stroke();
  ctx.textAlign='center';ctx.textBaseline='middle';
  shareCanvasText(ctx,'删曲',jx+jSize-bw206/2,jy+bh206/2+0.5,bw206-6,12,'#fde68a',900);
  ctx.restore();
 }else{
  const fitTier204=row.fittedMode&&Number.isFinite(row.fittedDelta)
   ?(typeof fittedDeltaTier189==='function'?fittedDeltaTier189(row.fittedDelta):(row.fittedDelta>=0.10-1e-6?'dry':row.fittedDelta>=0.05-1e-6?'firm':row.fittedDelta<=-0.10+1e-6?'water':row.fittedDelta<=-0.05+1e-6?'soft':'std'))
   :'std';
  if(fitTier204!=='std'){
   const fd=row.fittedDelta;
   const spec204={
    dry:{lbl:'干货',bg:'#dc2626',fg:'#ffffff',rim:'rgba(255,255,255,0.88)'},
    firm:{lbl:'偏硬',bg:'#facc15',fg:'#1f1200',rim:'rgba(161,98,7,0.88)'},
    soft:{lbl:'偏水',bg:'#22c55e',fg:'#ffffff',rim:'rgba(255,255,255,0.88)'},
    water:{lbl:'水分',bg:'#0284c7',fg:'#ffffff',rim:'rgba(255,255,255,0.88)'}
   }[fitTier204];
   const fdTxt=spec204.lbl+(fd>0?' +':' ')+fd.toFixed(2);
   const bw189=Math.min(jSize-40,76),bh189=24;
   ctx.save();
   ctx.shadowColor='rgba(10,14,28,0.42)';ctx.shadowBlur=6;ctx.shadowOffsetY=2;
   ctx.beginPath();
   if(typeof ctx.roundRect==='function')ctx.roundRect(jx+jSize-bw189,jy,bw189,bh189,[0,10,0,9]);
   else shareCanvasRound(ctx,jx+jSize-bw189,jy,bw189,bh189,6);
   ctx.fillStyle=spec204.bg;
   ctx.fill();
   ctx.shadowColor='transparent';
   ctx.strokeStyle=spec204.rim;ctx.lineWidth=1.4;ctx.stroke();
   ctx.textAlign='center';ctx.textBaseline='middle';
   shareCanvasText(ctx,fdTxt,jx+jSize-bw189/2,jy+bh189/2+0.5,bw189-6,12,spec204.fg,900);
   ctx.restore();
  }
 }

 // Difficulty + Constant Bar cleanly aligned below Jacket
 const dpY=jy+jSize+4,dpH=24;
 ctx.save();
 ctx.fillStyle=row.level_index===5?'#0284c7':dc;
 shareCanvasRound(ctx,jx,dpY,jSize,dpH,7);ctx.fill();
 if(row.level_index===4){
  ctx.strokeStyle='#ff4370';ctx.lineWidth=1.5;ctx.stroke();
 }
 ctx.textAlign='center';ctx.textBaseline='middle';
 const constStr=Number.isFinite(row.constant)?(row.fittedMode?row.constant.toFixed(2):row.constant.toFixed(1)):(row.level||'?');
 const dTag188=row.level_index===5?'WE':shortDiff;
 shareCanvasText(ctx,dTag188+'  '+constStr,jx+jSize/2,dpY+dpH/2+0.5,jSize-8,row.fittedMode?13.5:14,'#ffffff',900);
 ctx.restore();

 // 4. Right Column: 2-Line Title, Hero Score, Native 1:1 SEGA Badges, Hero Rating
 const tx=jx+jSize+9,tw=x+w-tx-9;

 // Row 1: Word-aware 2-line wrapped song title
 shareCanvasWrappedText108(ctx,row.title,tx,y+21,tw,16.5,2,14,t.ink,800);

 // Row 2: Hero Score (crisp cream halo on mystery cards so score digits stay 100% readable over Four Beasts!)
 const scoreStr=Number.isFinite(row.score)?row.score.toLocaleString('en-US'):'分数未知';
 if(t.id==='mystery'){
  ctx.save();
  ctx.font=shareCanvasFont108(34,900);
  ctx.lineJoin='round';ctx.lineWidth=4.6;ctx.strokeStyle='rgba(255,252,232,0.92)';
  ctx.strokeText(scoreStr,tx,y+72,tw);
  ctx.restore();
 }
 shareCanvasText(ctx,scoreStr,tx,y+72,tw,34,shareCanvasScoreColor108(ctx,row.score,tx,y+44,tw,t),900);

 // Row 3 & 4: Native 1:1 SEGA Rank & Lamp Badges + Level/Status micro-tags
 const rk=typeof rankOf==='function'?rankOf(row):'';
 const fcKey=row.score===1010000?'alljusticecritical':row.full_combo;
 const rankImg=rk?images?.get('rank:'+rk):null;
 const lampImg=fcKey?images?.get('lamp:'+fcKey):null;
 const badgeWMax=Math.min(134,tw-52);
 const drawNativeBadge=(img,bx,by,maxW,targetH)=>{
  if(!img||!img.naturalWidth||!img.naturalHeight)return 0;
  let bh=targetH,bw=img.naturalWidth*(bh/img.naturalHeight);
  if(bw>maxW){bw=maxW;bh=img.naturalHeight*(bw/img.naturalWidth);}
  ctx.drawImage(img,bx,by+(targetH-bh)/2,bw,bh);
  return bw;
 };
 const rankRowY=y+80,lampRowY=y+107;
 if(rankImg){
  drawNativeBadge(rankImg,tx,rankRowY,badgeWMax,23);
 }else{
  const fallbackRank=(RANKS.find(item=>item[0]===rk)?.[2])||'';
  if(fallbackRank)shareCanvasText(ctx,fallbackRank,tx,rankRowY+17,badgeWMax,17,t.sectionAccent,900);
 }
 const lvStr='LV '+(row.level||'?');
 shareCanvasPill108(ctx,lvStr,tx+tw,rankRowY+1,{align:'right',size:12,weight:800,height:22,padX:7,radius:6,bg:t.pillBg,border:t.pillBorder,color:t.inkSub});

 if(lampImg){
  drawNativeBadge(lampImg,tx,lampRowY,badgeWMax,23);
 }else{
  const fallbackLamp={fullcombo:'FC',alljustice:'AJ',alljusticecritical:'AJC'}[fcKey]||'';
  if(fallbackLamp)shareCanvasText(ctx,fallbackLamp,tx,lampRowY+17,badgeWMax,15.5,t.sectionAccent,900);
 }
 const is1J=typeof window!=='undefined'&&typeof window.DeepChuni107?.isOneJusticeAJ==='function'?window.DeepChuni107.isOneJusticeAJ(row):(typeof isOneJusticeAJ108==='function'&&isOneJusticeAJ108(row));
 let tagRightX=tx+tw;
 if(row.deleted){
  const p=shareCanvasPill108(ctx,'削除',tagRightX,lampRowY+1,{align:'right',size:10.5,weight:900,height:22,padX:6,radius:6,bg:t.isDark?'rgba(64,16,32,0.92)':'#ffe4e6',border:'#fb7185',color:t.isDark?'#fda4af':'#be123c'});
  tagRightX=p.x-4;
 }
 if(is1J){
  const p=shareCanvasPill108(ctx,'1J',tagRightX,lampRowY+1,{align:'right',size:11,weight:900,height:22,padX:7,radius:6,bg:t.isDark?'rgba(14,48,68,0.92)':'#e0f2fe',border:'#38bdf8',color:t.isDark?'#7dd3fc':'#0369a1'});
  tagRightX=p.x-4;
 }else if(row.full_chain){
  shareCanvasPill108(ctx,'FCn',tagRightX,lampRowY+1,{align:'right',size:10.5,weight:900,height:22,padX:6,radius:6,bg:t.isDark?'rgba(56,38,12,0.92)':'#fef3c7',border:'#f59e0b',color:t.isDark?'#fde68a':'#92400e'});
 }

 // Hairline Divider
 ctx.save();
 ctx.strokeStyle=t.cardDivider;ctx.lineWidth=1.2;
 ctx.beginPath();ctx.moveTo(tx,y+136);ctx.lineTo(tx+tw,y+136);ctx.stroke();
 ctx.restore();

 // Row 5: RATING Label + Hero Single-Chart Rating
 const rt=Number.isFinite(row.rating)?fixed(row.rating):'—';
 shareCanvasText(ctx,'RATING',tx,y+166,70,13,t.inkMuted,800);
 ctx.save();
 ctx.textAlign='right';
 if(t.id==='mystery'){
  ctx.font=shareCanvasFont108(35,900);
  ctx.lineJoin='round';ctx.lineWidth=4.4;ctx.strokeStyle='rgba(255,252,232,0.92)';
  ctx.strokeText(rt,tx+tw,y+171,140);
 }
 shareCanvasText(ctx,rt,tx+tw,y+171,140,35,shareCanvasRatingColor(ctx,row.rating,tx+tw-92,y+139,92,!!t.isDark,version),900);
 ctx.restore();
}
async function shareExportRenderSocialVertical199(model,t,onProgress,signal){
 // v199 Anti-Compression Social Vertical B50 (1080px wide, 2 wide oversized cards per row)
 const isMysteryV232=model.theme==='mystery';
 const logicalWidth=1080,pad=28,gap=14,columns=2;
 const cardW=(logicalWidth-pad*2-gap*(columns-1))/columns;
 const cardH=140;
 const groups=model.groups.filter(g=>g.rows.length);
 const heroTop=22,heroH=258;
 const headerBottom=heroTop+heroH+18;
 const contentH=groups.length?groups.reduce((sum,g)=>sum+52+Math.ceil(g.rows.length/columns)*(cardH+gap)+12,0):112;
 const footerBand=78;
 const logicalHeight=Math.max(960,headerBottom+contentH+footerBand);

 const fit197=fitCanvasPixels197(logicalWidth,logicalHeight,logicalWidth);
 const canvas=document.createElement('canvas');
 canvas.width=fit197.width;
 canvas.height=fit197.height;
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('当前浏览器不能生成图片');
 const images=await shareExportLoadAssets(model,onProgress,signal);
 canvas.exportMissing103=images.missingJackets103;
 ctx.scale(canvas.width/logicalWidth,canvas.height/logicalHeight);

 shareCanvasThemeBackdrop108(ctx,model.theme,images,logicalWidth,logicalHeight);

 // Compact 1080px Player Hero Card
 const innerW=logicalWidth-pad*2;
 const ccV=model.customCard||null;
 const bsV=ccV&&typeof resolveCardBoardSpec236==='function'?resolveCardBoardSpec236(model,ccV):shareBoardSpec108(model.board,model.theme);
 if(ccV&&typeof drawCardCustomBackdrop236==='function'){
  drawCardCustomBackdrop236(ctx,ccV,images,pad,heroTop,innerW,heroH,24,model);
  if(typeof drawCardCustomLayers236==='function')drawCardCustomLayers236(ctx,ccV,images,pad,heroTop,innerW,heroH,24,'back');
 }else{
  shareCanvasBoard(ctx,model,pad,heroTop,innerW,heroH,24);
 }
 ctx.save();
 shareCanvasRound(ctx,pad+18,heroTop+18,innerW-36,heroH-36,18);
 ctx.fillStyle=ccV?bsV.frostBg:(t.isDark?'rgba(10,16,32,0.80)':'rgba(255,255,255,0.88)');
 ctx.fill();
 ctx.strokeStyle=ccV?(bsV.strokeColor||bsV.border):t.pillBorder;ctx.lineWidth=1.4;ctx.stroke();
 ctx.restore();
 if(isMysteryV232&&!ccV)mysteryDrawHeroInlay232(ctx,images,pad+18,heroTop+34,innerW-36,145,0.57);

 // Avatar or geometric emblem
 const avX=pad+34,avY=heroTop+36,avS=108;
 const avImg=images.get('avatar');
 ctx.save();
 if(avImg&&avImg.naturalWidth){
  shareCanvasImage(ctx,avImg,avX,avY,avS,avS,true,18);
 }else{
  const gAv=ctx.createLinearGradient(avX,avY,avX+avS,avY+avS);
  gAv.addColorStop(0,t.sectionAccent||'#0284c7');gAv.addColorStop(1,'#6366f1');
  ctx.fillStyle=gAv;shareCanvasRound(ctx,avX,avY,avS,avS,18);ctx.fill();
  ctx.textAlign='center';
  shareCanvasText(ctx,String(model.name||'D').slice(0,1).toUpperCase(),avX+avS/2,avY+70,avS-16,44,'#ffffff',900);
 }
 ctx.strokeStyle=t.sectionAccent||'#0284c7';ctx.lineWidth=2.4;
 shareCanvasRound(ctx,avX,avY,avS,avS,18);ctx.stroke();
 ctx.restore();

 const tx=avX+avS+18;
 shareCanvasPill108(ctx,'DEEPCHUNI · 竖版抗压缩社交 B50',tx,heroTop+36,{size:13,weight:900,height:26,padX:11,radius:8,bg:t.pillBg,border:t.pillBorder,color:t.sectionAccent});
 const vName236=(ccV?.name?.trim())||model.name||'DeepChuni';
 if(ccV&&typeof drawCardNameStyled236==='function')drawCardNameStyled236(ctx,vName236,tx,heroTop+102,430,36,bsV.ink,ccV);
 else shareCanvasText(ctx,vName236,tx,heroTop+102,430,36,t.ink,900);
 shareCanvasText(ctx,shareExportRegionLabel108(model.region)+' · '+model.versionName+' · '+model.date,tx,heroTop+134,460,16,ccV?bsV.muted:t.inkSub,800);

 // Oversized Right Rating
 const rtStr=Number.isFinite(model.rating)?fixed(model.rating,2):'—';
 ctx.save();
 ctx.textAlign='right';
 shareCanvasText(ctx,'RATING',pad+innerW-36,heroTop+54,180,14,t.inkSub,900);
 shareCanvasText(ctx,rtStr,pad+innerW-36,heroTop+116,250,56,shareCanvasRatingColor(ctx,model.rating,pad+innerW-220,heroTop+66,184,!!t.isDark,model.version),900);
 shareCanvasText(ctx,model.label||'',pad+innerW-36,heroTop+142,260,14,t.sectionAccent,850);
 ctx.restore();

 // Bottom 3-pill KPI strip inside Hero
 const kpiY=heroTop+166,kpiH=56,kpiGap=12,kpiW=(innerW-72-kpiGap*2)/3;
 const hasOldNew=!model.custom&&model.oldMean!=null&&model.newMean!=null;
 const vKpis=[
  ['PLAYER OP',(model.op.missing?'≥ ':'')+shareExportNumber(model.op.op)+' ('+shareExportNumber(model.op.pct)+'%)'],
  [hasOldNew?'OLD B30 均值':'榜单均值',hasOldNew?shareExportNumber(model.oldMean,4):shareExportNumber(model.selectedMean,4)],
  [hasOldNew?'NEW N20 均值':'计入谱面',hasOldNew?shareExportNumber(model.newMean,4):(model.selectedCount+' 谱 · 2 曲/行')]
 ];
 vKpis.forEach(([lb,val],i)=>{
  const kx=pad+36+i*(kpiW+kpiGap);
  ctx.save();
  ctx.fillStyle=t.isDark?'rgba(30,41,59,0.82)':'rgba(241,245,249,0.92)';
  shareCanvasRound(ctx,kx,kpiY,kpiW,kpiH,12);ctx.fill();
  ctx.strokeStyle=t.pillBorder;ctx.lineWidth=1.1;ctx.stroke();
  shareCanvasText(ctx,lb,kx+14,kpiY+20,kpiW-24,12.5,t.inkSub,850);
  shareCanvasText(ctx,val,kx+14,kpiY+45,kpiW-24,18.5,t.ink,900);
  ctx.restore();
 });
 if(ccV&&typeof drawCardCustomLayers236==='function'){
  drawCardCustomLayers236(ctx,ccV,images,pad,heroTop,innerW,heroH,24,'front');
 }

 let y=headerBottom;
 const diffShort=['BAS','ADV','EXP','MAS','ULT'];
 const diffCols=['#22c55e','#f59e0b','#ef4444','#9333ea','#1e293b'];
 const lampText=fc=>fc==='alljusticecritical'?'AJC':fc==='alljustice'?'AJ':fc==='fullcombo'?'FC':'';

 if(!groups.length){
  ctx.save();
  ctx.fillStyle=t.sectionBg;shareCanvasRound(ctx,pad,y,innerW,96,16);ctx.fill();
  ctx.textAlign='center';
  shareCanvasText(ctx,'当前曲库 / 筛选条件下暂无可导出的成绩',logicalWidth/2,y+56,innerW-40,22,t.inkSub,800);
  ctx.restore();
 }else{
  for(const group of groups){
   y=shareCanvasSectionBar108(ctx,group,pad,y,innerW,t,model.board,images);
   group.rows.forEach((row,i)=>{
    const cx=pad+(i%columns)*(cardW+gap);
    const cy=y+Math.floor(i/columns)*(cardH+gap);
    const dc=diffCols[row.level_index]||'#9333ea';
    const dShort=diffShort[row.level_index]||'MAS';
    if(isMysteryV232){
     mysteryDrawEnamelCard232(ctx,cx,cy,cardW,cardH,16,images,{lineWidth:2.2,corners:true,sparks:i<2,sparkSize:12});
     ctx.save();
     ctx.fillStyle=dc;shareCanvasRound(ctx,cx,cy,7,cardH,4);ctx.fill();
     ctx.restore();
    }else{
     ctx.save();
     ctx.shadowColor=t.isDark?'rgba(0,0,0,0.42)':(t.cardShadow||'rgba(30,41,59,0.11)');
     ctx.shadowBlur=14;ctx.shadowOffsetY=4;
     if(t.isDark){
      ctx.fillStyle='rgba(15,23,42,0.92)';
     }else{
      const vg=ctx.createLinearGradient(cx,cy,cx,cy+cardH);
      vg.addColorStop(0,t.cardBgTop||'rgba(239,242,252,0.91)');
      vg.addColorStop(1,t.cardBg||'rgba(227,232,248,0.87)');
      ctx.fillStyle=vg;
     }
     shareCanvasRound(ctx,cx,cy,cardW,cardH,16);ctx.fill();
     ctx.shadowColor='transparent';
     ctx.strokeStyle=t.isDark?'rgba(148,163,184,0.26)':(t.cardBorder||'rgba(100,116,139,0.24)');
     ctx.lineWidth=1.4;ctx.stroke();
     // Crisp left difficulty accent bar
     ctx.fillStyle=dc;
     shareCanvasRound(ctx,cx,cy,7,cardH,4);ctx.fill();
     ctx.restore();
    }

    // Jacket (106x106)
    const jx=cx+16,jy=cy+17,js=106;
    const jImg=images.get('jacket:'+chartKey(row));
    ctx.save();
    if(jImg&&jImg.naturalWidth){
     shareCanvasImage(ctx,jImg,jx,jy,js,js,true,12);
    }else{
     ctx.fillStyle=t.isDark?'rgba(30,41,59,0.95)':'rgba(226,232,240,0.95)';
     shareCanvasRound(ctx,jx,jy,js,js,12);ctx.fill();
     ctx.fillStyle=dc;shareCanvasRound(ctx,jx+12,jy+js-24,js-24,10,5);ctx.fill();
     ctx.textAlign='center';
     shareCanvasText(ctx,dShort,jx+js/2,jy+56,js-12,24,t.ink,900);
    }
    // Rank pill top-left over jacket
    ctx.fillStyle='rgba(15,23,42,0.88)';
    shareCanvasRound(ctx,jx+4,jy+4,46,24,7);ctx.fill();
    ctx.textAlign='center';
    shareCanvasText(ctx,'#'+(i+1),jx+27,jy+21,42,14,'#fde68a',900);
    ctx.restore();

    // Right column (oversized crisp anti-compression typography)
    const rx=jx+js+14,rw=cardW-(rx-cx)-14;
    shareCanvasText(ctx,row.title||'Unknown',rx,cy+37,rw,21.5,t.ink,900);

    // Score + Rank + Lamp
    const scoreStr=Number.isInteger(row.score)?row.score.toLocaleString('en-US'):'—';
    const rk=gradeLabel(row.score);
    const lamp=lampText(row.full_combo);
    shareCanvasText(ctx,scoreStr,rx,cy+84,215,32,t.ink,900);
    let badgeX=rx+rw;
    if(lamp){
     const lp=shareCanvasPill108(ctx,lamp,badgeX,cy+59,{align:'right',size:13,weight:900,height:26,padX:9,radius:7,bg:lamp==='AJC'?'#facc15':lamp==='AJ'?'#f59e0b':'#38bdf8',color:'#0f172a'});
     badgeX=lp.x-6;
    }
    shareCanvasPill108(ctx,rk,badgeX,cy+59,{align:'right',size:13.5,weight:900,height:26,padX:9,radius:7,bg:t.isDark?'rgba(248,250,252,0.14)':'rgba(15,23,42,0.08)',color:rk==='SSS+'?'#db2777':rk==='SSS'?'#d97706':t.ink});

    // Bottom row: Difficulty + Constant pill on left, oversized Single Rating on right
    const constStr=Number.isFinite(row.constant)?row.constant.toFixed(1):String(row.level||'—');
    shareCanvasPill108(ctx,dShort+' '+constStr,rx,cy+100,{size:14,weight:900,height:26,padX:10,radius:7,bg:dc,color:'#ffffff'});
    const rtVal=Number.isFinite(row.rating)?fixed(row.rating,2):'—';
    ctx.save();
    ctx.textAlign='right';
    shareCanvasText(ctx,'RT '+rtVal,rx+rw,cy+122,160,24,shareCanvasRatingColor(ctx,row.rating,rx+rw-120,cy+98,120,!!t.isDark,model.version),900);
    ctx.restore();
   });
   y+=Math.ceil(group.rows.length/columns)*(cardH+gap)+12;
  }
 }

 // Footer
 if(isMysteryV232){
  mysteryDrawFooter232(ctx,logicalWidth,logicalHeight,pad,'DeepChuni · 竖版 B50 · SEGA',t.badge+' · '+model.date);
 }else{
  const footY=logicalHeight-56;
  ctx.save();
  ctx.fillStyle=t.pillBg;
  shareCanvasRound(ctx,pad,footY,innerW,38,11);ctx.fill();
  ctx.strokeStyle=t.pillBorder;ctx.lineWidth=1.2;ctx.stroke();
  shareCanvasText(ctx,'DeepChuni · 竖版抗压缩社交 B50 · 非官方工具，素材版权归 SEGA 所有',pad+16,footY+24,innerW-220,14,t.footerInk,800);
  ctx.textAlign='right';
  shareCanvasText(ctx,t.name+' · '+model.date,logicalWidth-pad-16,footY+24,210,14.5,t.sectionAccent,900);
  ctx.restore();
 }
 return canvas;
}

async function shareExportRender(model,layout='hd',onProgress,signal){
 if(model.kind==='const-table')return constTableExportRender126(model,'hd',onProgress,signal);
 if(model.kind==='level')return levelExportRender99(model,'hd',onProgress,signal);
 const t=shareExportThemeSpec108(model.theme);
 if(model.kind==='b50'&&layout==='social-vertical')return shareExportRenderSocialVertical199(model,t,onProgress,signal);
 const isProfile=model.kind==='profile';
 // Strictly 5 songs per row on 1920px studio canvas
 const isMystery232=model.theme==='mystery';
 const logicalWidth=isProfile?1600:1920;
 const pad=isProfile?48:28,gap=9,columns=5;
 const cardW=(logicalWidth-pad*2-gap*(columns-1))/columns;
 const cardH=182;
 const groups=model.groups.filter(g=>g.rows.length);
 const topShift=model.theme==='mate'?18:8;
 const headerBottom=(22+topShift)+96+(isProfile?732:340)+(isProfile?28:16);
 const contentH=isProfile?0:(groups.length?groups.reduce((sum,g)=>sum+53+Math.ceil(g.rows.length/columns)*(cardH+gap)+12,0):112);
 const footerBand=model.theme==='mate'?108:80;
 const logicalHeight=isProfile?Math.max(920,headerBottom+footerBand):Math.max(920,headerBottom+contentH+footerBand);

 // Conservative iOS WebKit 16.78M pixel ceiling guard (strict <= 15M px, full 1920px for normal B50!)
 const fit197=fitCanvasPixels197(logicalWidth,logicalHeight,logicalWidth);
 const canvas=document.createElement('canvas');
 canvas.width=fit197.width;
 canvas.height=fit197.height;
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('当前浏览器不能生成图片');
 const images=await shareExportLoadAssets(model,onProgress,signal);
 canvas.exportMissing103=images.missingJackets103;
 ctx.scale(canvas.width/logicalWidth,canvas.height/logicalHeight);

 // Multi-layer themed backdrop (XVX, MATE or PARADISE LOST)
 shareCanvasThemeBackdrop108(ctx,model.theme,images,logicalWidth,logicalHeight);

 // Brand Bar & Player Passport Hero
 let y=shareCanvasHeader(ctx,model,images,logicalWidth,pad);

 if(!isProfile){
  if(!groups.length){
   ctx.save();
   ctx.fillStyle=t.sectionBg;shareCanvasRound(ctx,pad,y,logicalWidth-pad*2,96,18);ctx.fill();
   ctx.strokeStyle=t.sectionBorder;ctx.lineWidth=1.5;ctx.stroke();
   ctx.textAlign='center';
   shareCanvasText(ctx,'当前曲库 / 筛选条件下暂无可导出的成绩',logicalWidth/2,y+56,logicalWidth-pad*2-40,24,t.inkSub,800);
   ctx.restore();
   y+=112;
  }
  for(const group of groups){
   y=shareCanvasSectionBar108(ctx,group,pad,y,logicalWidth-pad*2,t,model.board,images);
   const shortGroup=group.label.startsWith('OLD')?'OLD':group.label.startsWith('NEW')?'NEW':'CUS';
   group.rows.forEach((row,i)=>{
    const cx=pad+(i%columns)*(cardW+gap);
    const cy=y+Math.floor(i/columns)*(cardH+gap);
    shareCanvasCard(ctx,row,i+1,shortGroup,cx,cy,cardW,cardH,images.get('jacket:'+chartKey(row)),images,t,model.version);
   });
   y+=Math.ceil(group.rows.length/columns)*(cardH+gap)+12;
  }
 }

 // Crisp Footer Pill Bar (or Twin Gilded Lion-Flank Ribbons for 'mystery')
 const footNote=isProfile
  ?(model.ratingLegacy?'旧版 B30 参考':'官方定数重算')
  :(model.selectionLegacy?'旧版 B30 参考':model.custom?'自定义分表':'官方定数重算');
 if(isMystery232){
  mysteryDrawFooter232(ctx,logicalWidth,logicalHeight,pad,'DeepChuni · '+footNote+' · SEGA',t.badge+' · '+model.date);
 }else{
  const footY=logicalHeight-(model.theme==='mate'?68:54);
  ctx.save();
  ctx.fillStyle=t.pillBg;
  shareCanvasRound(ctx,pad,footY,logicalWidth-pad*2,40,12);ctx.fill();
  ctx.strokeStyle=t.pillBorder;ctx.lineWidth=1.2;ctx.stroke();
  shareCanvasText(ctx,'DeepChuni  ·  '+footNote+'  ·  非官方工具，素材版权归 SEGA 所有',pad+18,footY+26,logicalWidth-pad*2-340,15,t.footerInk,800);
  ctx.textAlign='right';
  shareCanvasText(ctx,t.name+'  ·  '+model.date,logicalWidth-pad-18,footY+26,300,15.5,t.sectionAccent,900);
  ctx.restore();
 }

 return canvas;
}
const SHARE_EXPORT_FAMILIES=[['b50','成绩分表'],['table','定数表'],['op-report','OP 图']];
async function openShareExport(kind='b50',preset={}){
 // 'table' 是定数表入口：有成绩档案时叠加我的成绩（level），否则为纯定数表（const-table）。
 if(kind==='table')kind=current&&!current.empty?'level':'const-table';
 const isConstTable=kind==='const-table';
 const isOpReport=kind==='op-report'||kind==='op'||kind==='category-op';
 const requestedLevel102=(kind==='level'||isConstTable)&&preset.level!=null?String(preset.level):null;
 if(requestedLevel102&&!/^\d{1,2}\+?$/.test(requestedLevel102))throw Error('请选择有效的乐曲等级');
 shareExportAbort103?.abort();const run=++shareExportRun;
 let dialog=document.querySelector('#shareExportDialog');
 if(!dialog){dialog=document.createElement('dialog');dialog.id='shareExportDialog';dialog.className='share-export-dialog';document.body.append(dialog);
  dialog.addEventListener('close',()=>{if(dialog.open||(typeof DialogStack!=='undefined'&&DialogStack.isPromoting(dialog)))return;shareExportRun++;shareExportAbort103?.abort();if(shareExportObjectURL&&shareExportObjectURL.startsWith('blob:')){URL.revokeObjectURL(shareExportObjectURL);}shareExportObjectURL=null;const image=dialog.querySelector('.share-export-preview img');if(image)image.removeAttribute('src');const oldCv=dialog.querySelector('.share-export-preview canvas');if(oldCv)releaseCanvasVram197(oldCv);});
 }
 const levels=(kind==='level'||isConstTable)?levelExportLevels99(analysisRows()):[];
 if(requestedLevel102&&!levels.includes(requestedLevel102))levels.push(requestedLevel102);
 const activeLevels=(kind==='level'||isConstTable)?[...new Set((list||[]).map(r=>String(r.level)))]:[];
 const chosenLevel=requestedLevel102||(activeLevels.length===1&&levels.includes(activeLevels[0])?activeLevels[0]:levels.includes('14+')&&isConstTable?'14+':levels.includes('15')?'15':levels.at(-1));
 const comboActive=kind==='b50'&&(typeof window.DeepChuni107?.isComboActive==='function'?window.DeepChuni107.isComboActive():(typeof isComboActive107==='function'&&isComboActive107()));
 const comboTitle=comboActive?(typeof window.DeepChuni107?.comboSummaryLabel==='function'?window.DeepChuni107.comboSummaryLabel():(typeof comboSummaryLabel107==='function'?comboSummaryLabel107():'自定义分表')):'自定义分表';
 let selectedTheme=SHARE_EXPORT_THEME_ORDER142.includes(preset.theme)?preset.theme:(SHARE_EXPORT_THEME_ORDER142.includes(document.body.dataset.artTheme)?document.body.dataset.artTheme:'xvx');
 dialog.dataset.exportTheme108=selectedTheme;
 delete dialog.dataset.exportResult;

 const initialRegion=['cn','cn_all','jp','jp_all','intl','intl_all'].includes(preset.region)?preset.region:libraryRegion;
 const initialVersion=CONSTANT_VERSIONS_DESC.some(v=>v.version===preset.version)?preset.version:constantVersion;
 const validOpModes151=['overview','cat-level','cat-const','cat-genre','cat-version','level-const','const-range'];
 const initialOpMode151=isOpReport&&validOpModes151.includes(preset.opMode)&&preset.opMode!=='cat-level'?preset.opMode:'overview';
 const initialOpLevel151=isOpReport&&preset.level&&/^\d{1,2}\+?$/.test(String(preset.level))?String(preset.level):'14+';
 const initialOpScope151=isOpReport&&preset.full?'full':'player';
 const opLevelsForCatalog151=(cat,reg)=>{
  const raw=levelExportLevels99(chartsForCatalog(cat||queryCatalog));
  const maxRank=reg==='cn'?15.5:16.5;
  const rk=lv=>{const m=String(lv||'').match(/^(\d{1,2})(\+)?$/);return m?Number(m[1])+(m[2]?0.5:0):-1;};
  const ranged=raw.filter(lv=>{const r=rk(lv);return r>=10&&r<=maxRank;}).reverse();
  return ranged.length?ranged:['15+','15','14+','14','13+','13','12+','12','11+','11','10+','10'];
 };
 const initialPlayedOnly143=kind==='level'&&Boolean(preset.playedOnly);
 const hasDiffChips=kind==='level'||isOpReport;
 const initialDiffs143=isOpReport&&!Array.isArray(preset.difficulties)&&/^[0-4]$/.test(String(preset.difficulty??''))
  ?[Number(preset.difficulty)]
  :hasDiffChips
  ?(Array.isArray(preset.difficulties)
    ?[...new Set(preset.difficulties.map(v=>typeof v==='number'?(Number.isInteger(v)&&v>=0&&v<=4?v:-1):(typeof v==='string'&&/^[0-4]$/.test(v.trim())?Number(v.trim()):-1)).filter(n=>n>=0))].sort((a,b)=>a-b)
    :[0,1,2,3,4])
  :[0,1,2,3,4];
 const initialDiffSet143=new Set(initialDiffs143);
 const diffSpecs143=[
  {idx:0,short:'BAS',name:'BASIC',cls:'is-bas'},
  {idx:1,short:'ADV',name:'ADVANCED',cls:'is-adv'},
  {idx:2,short:'EXP',name:'EXPERT',cls:'is-exp'},
  {idx:3,short:'MAS',name:'MASTER',cls:'is-mas'},
  {idx:4,short:'ULT',name:'ULTIMA',cls:'is-ult'}
 ];
 const initRegInfo164=typeof parseLibraryRegion164==='function'?parseLibraryRegion164(initialRegion):{base:initialRegion==='cn'?'cn':'jp',includeDeleted:initialRegion==='jp_all'};
 const regionControl=kind!=='profile'?'<div class="export-field108 export-region-field164"><span>曲库</span><div class="export-region-inline164"><select id="shareExportRegion126" aria-label="导出曲库"><option value="cn"'+(initRegInfo164.base==='cn'?' selected':'')+'>国服</option><option value="jp"'+(initRegInfo164.base==='jp'?' selected':'')+'>日服</option><option value="intl"'+(initRegInfo164.base==='intl'?' selected':'')+'>国际服</option></select><label class="export-del-inline164" for="shareExportIncludeDeleted164"><input id="shareExportIncludeDeleted164" type="checkbox"'+(initRegInfo164.includeDeleted?' checked':'')+'><span>含删除曲</span></label></div></div>':'';
 const versionControl=kind==='profile'?'':'<label class="export-field108" id="shareExportVersionField209"><span>定数版本</span><select id="shareExportVersion">'+(typeof constantVersionOptionsHtml216==='function'?constantVersionOptionsHtml216(initialVersion):CONSTANT_VERSIONS_DESC.map(v=>'<option value="'+v.version+'"'+(v.version===initialVersion?' selected':'')+'>'+esc(versionLabel(v))+'</option>').join(''))+'</select></label>';
 const modeOptions=(comboActive?'<option value="combo" selected>当前自定义：'+esc(comboTitle)+'</option>':'')+'<option value="official">官方 B30+N20</option><option value="mixed30">全曲混合 B30</option><option value="mixed50">全曲混合 B50</option><option value="fitted50">拟合定数 B50</option>';
 const selectionLevels=isConstTable?levels.slice().reverse():levels;
 const hasConstRangeControl183=(kind==='level'||isConstTable)&&!preset.lockLevel;
 const allScoreOptions=kind==='level'&&!preset.lockLevel
  ?'<option value="all-score">全部等级</option>':'';
 const levelOptions=labels=>allScoreOptions+labels.map(lv=>'<option value="'+esc(lv)+'">Lv. '+esc(lv)+'</option>').join('');
 const opModeItems214=[
  // 「总览」与「按等级」都按 LV10 起的等级拆分，只保留一个；它的总数取全曲库，与主页 OP 一致。
  ['overview','按等级'],
  ['cat-const','按定数'],
  ['cat-genre','按种类'],
  ['cat-version','按版本'],
  ['level-const','单等级'],
  ['const-range','定数范围']
 ];
 const opSubControls214=isOpReport
  ?'<label class="export-field108 export-op-sub214" id="shareExportOpLevelWrap151"'+(initialOpMode151==='level-const'?'':' hidden')+'><span>指定等级</span><select id="shareExportOpLevel151">'+
    opLevelsForCatalog151(queryCatalog,initialRegion).map(lv=>'<option value="'+esc(lv)+'"'+(lv===initialOpLevel151?' selected':'')+'>LV '+esc(lv)+'</option>').join('')+
   '</select></label>'+
   '<div class="export-field108 export-const-range182 export-op-sub214" id="shareExportOpRangeWrap213"'+(initialOpMode151==='const-range'?'':' hidden')+'><span class="export-const-head183"><b>定数范围</b></span><div class="export-const-inputs182"><input id="shareExportOpMin213" type="number" min="1" max="17" step="0.1" value="'+esc(preset.constMin!=null?String(preset.constMin):'')+'" aria-label="OP 最低定数"><em>–</em><input id="shareExportOpMax213" type="number" min="1" max="17" step="0.1" value="'+esc(preset.constMax!=null?String(preset.constMax):'')+'" aria-label="OP 最高定数"></div></div>'
  :'';
 const opReportControls151=isOpReport
  ?'<div class="export-op-modes214" id="shareExportOpModeBar214" role="radiogroup" aria-label="统计维度">'+
    '<input type="hidden" id="shareExportOpMode151" value="'+esc(initialOpMode151)+'">'+
    opModeItems214.map(([val,lbl])=>'<button type="button" class="export-op-mode-btn214'+(val==='const-range'?' is-range':'')+(initialOpMode151===val?' is-active':'')+'" data-op-mode214="'+val+'" role="radio" aria-checked="'+(initialOpMode151===val)+'">'+lbl+'</button>').join('')+
   '</div>'+
   '<label class="export-field108"><span>统计口径</span><select id="shareExportOpScope151">'+
    '<option value="player"'+(initialOpScope151==='player'?' selected':'')+'>玩家 OP</option>'+
    '<option value="full"'+(initialOpScope151==='full'?' selected':'')+'>全谱面 OP</option>'+
   '</select></label>'
  :'';
 const selectionControl=(kind==='profile'||isOpReport)?'':(kind==='level'||isConstTable)
  ?'<label class="export-field108" id="shareExportLevelField183"><span>乐曲等级</span><select id="shareExportLevel"'+(preset.lockLevel?' disabled data-fixed-level102="true"':'')+'>'+levelOptions(selectionLevels)+'</select></label>'
  :'<label class="export-field108 export-mode-field" id="shareExportModeField"><span>分表方式</span><select id="shareExportMode">'+modeOptions+'</select></label>';
 const hasGenreVersionFilter316=kind==='level'||isConstTable;
 const selectedGenres316=new Set(hasGenreVersionFilter316&&typeof exportNormalizeGenres316==='function'?exportNormalizeGenres316(preset.genres):[]);
 const selectedSongVersions316=new Set(hasGenreVersionFilter316&&typeof exportNormalizeSongVersions316==='function'?exportNormalizeSongVersions316(preset.songVersions):[]);
 const playedInline316=kind==='level'
  ?'<label class="export-inline-select316" id="shareExportPlayedWrap316"><span>谱面</span><select id="shareExportPlayed143" aria-label="分数列表谱面范围"><option value="all"'+(initialPlayedOnly143?'':' selected')+'>全部</option><option value="played"'+(initialPlayedOnly143?' selected':'')+'>已游玩</option></select></label>'
  :'';
 // 排列 = 分组方式（按定数 / 不分组）+ 成绩排序（仅含我的成绩时）。
 // 定数表是否按定数分组（全部等级按分数分页，固定不分组）。
 const groupedControl=hasGenreVersionFilter316
  ?'<label class="export-toggle108 checkbox-row" title="关闭后整表连排，不按定数分段"><input id="shareExportGrouped" type="checkbox"'+(preset.grouping==='none'?'':' checked')+'><span>按定数分组</span></label>'
  :'';
 const pageInline316=allScoreOptions
  ?'<label class="export-inline-select316" id="shareExportPageField" hidden><span>页码</span><select id="shareExportPage" aria-label="分数列表图片页码"></select></label>'
  :'';
 const multiFilterRow316=hasGenreVersionFilter316
  ?'<div class="export-filter-row316 '+(kind==='level'?'is-level316':'')+'" id="shareExportMultiRow316">'+
    '<div class="export-multi-wrap316" id="shareExportGenreWrap316">'+
     '<button type="button" class="export-multi-btn316 is-genre316" id="shareExportGenreBtn316" popovertarget="shareExportGenrePop316" aria-expanded="false">'+
      '<span class="export-multi-k316">分类</span>'+
      '<span class="export-multi-v316" id="shareExportGenreVal316">全部分类</span>'+
      '<span class="export-multi-caret316" aria-hidden="true">▾</span>'+
     '</button>'+
     '<button type="button" class="export-multi-clr316" id="shareExportGenreClr316" aria-label="清空乐曲分类筛选" hidden>×</button>'+
     '<div id="shareExportGenrePop316" popover="auto" class="export-multi-pop316 is-genre316" aria-label="选择乐曲分类（可多选）">'+
      '<div class="export-multi-pop-hd316">'+
       '<strong class="export-multi-pop-title316">乐曲分类 <small id="shareExportGenreCount316">全部</small></strong>'+
       '<div class="export-multi-pop-acts316">'+
        '<button type="button" class="export-multi-act316" data-multi-act316="all" data-multi-target316="genre">全选</button>'+
        '<button type="button" class="export-multi-act316" data-multi-act316="invert" data-multi-target316="genre">反选</button>'+
        '<button type="button" class="export-multi-act316" data-multi-act316="clear" data-multi-target316="genre">清空</button>'+
        '<button type="button" class="export-multi-done316" data-multi-done316="shareExportGenrePop316">完成</button>'+
       '</div>'+
      '</div>'+
      '<div class="export-multi-grid316 is-genre316" id="shareExportGenreList316"></div>'+
     '</div>'+
    '</div>'+
    '<div class="export-multi-wrap316" id="shareExportVerWrap316">'+
     '<button type="button" class="export-multi-btn316 is-ver316" id="shareExportVerBtn316" popovertarget="shareExportVerPop316" aria-expanded="false">'+
      '<span class="export-multi-k316">版本</span>'+
      '<span class="export-multi-v316" id="shareExportVerVal316">全部版本</span>'+
      '<span class="export-multi-caret316" aria-hidden="true">▾</span>'+
     '</button>'+
     '<button type="button" class="export-multi-clr316" id="shareExportVerClr316" aria-label="清空乐曲版本筛选" hidden>×</button>'+
     '<div id="shareExportVerPop316" popover="auto" class="export-multi-pop316 is-ver316" aria-label="选择乐曲版本（可多选）">'+
      '<div class="export-multi-pop-hd316">'+
       '<strong class="export-multi-pop-title316">乐曲版本 <small id="shareExportVerCount316">全部</small></strong>'+
       '<div class="export-multi-pop-acts316">'+
        '<button type="button" class="export-multi-act316" data-multi-act316="all" data-multi-target316="ver">全选</button>'+
        '<button type="button" class="export-multi-act316" data-multi-act316="invert" data-multi-target316="ver">反选</button>'+
        '<button type="button" class="export-multi-act316" data-multi-act316="clear" data-multi-target316="ver">清空</button>'+
        '<button type="button" class="export-multi-done316" data-multi-done316="shareExportVerPop316">完成</button>'+
       '</div>'+
      '</div>'+
      '<div class="export-multi-grid316 is-ver316" id="shareExportVerList316"></div>'+
     '</div>'+
    '</div>'+
    playedInline316+pageInline316+
   '</div>'
  :'';
 const initConstMin183=preset.constMin!=null?String(preset.constMin):'';
 const initConstMax183=preset.constMax!=null?String(preset.constMax):'';
 const initConstActive183=Boolean(initConstMin183.trim()||initConstMax183.trim());
 const constRangeControl183=hasConstRangeControl183
  ?'<div class="export-field108 export-const-range182'+(initConstActive183?' is-active183':'')+'" id="shareExportConstRangeWrap182"><span class="export-const-head183"><b>按定数范围</b><button type="button" class="export-const-clear183" id="shareExportConstClear183"'+(initConstActive183?'':' hidden')+'>清空</button></span><div class="export-const-inputs182"><input id="shareExportConstMin182" type="number" min="1" max="17" step="0.1" value="'+esc(initConstMin183)+'" aria-label="最低定数"><em>–</em><input id="shareExportConstMax182" type="number" min="1" max="17" step="0.1" value="'+esc(initConstMax183)+'" aria-label="最高定数"></div></div>'
  :'';
 const diffFilterControl143=hasDiffChips
  ?'<div class="export-diff-filter143" id="shareExportDiffs143" role="group" aria-label="按难度筛选">'+
    '<div class="export-diff-head143">'+
     '<span class="export-diff-title143">难度</span>'+
     '<div class="export-diff-quick143">'+
      '<button type="button" class="export-diff-quick-btn143'+(initialDiffs143.join(',')==='0,1,2,3,4'?' is-active':'')+'" data-diff-preset143="all">全选</button>'+
      '<button type="button" class="export-diff-quick-btn143'+(initialDiffs143.join(',')==='3,4'?' is-active':'')+'" data-diff-preset143="mas-ult">紫+黑</button>'+
     '</div>'+
    '</div>'+
    '<div class="export-diff-chips143">'+
     diffSpecs143.map(d=>{
      const on=initialDiffSet143.has(d.idx);
      return '<label class="export-diff-chip143 '+d.cls+(on?' is-checked':'')+'" title="'+d.name+'">'+
       '<input type="checkbox" value="'+d.idx+'" data-export-diff143="'+d.idx+'"'+(on?' checked':'')+'>'+
       '<i class="export-diff-dot143" aria-hidden="true"></i>'+
       '<span>'+d.short+'</span>'+
      '</label>';
     }).join('')+
    '</div>'+
   '</div>'
  :'';
 const initFittedMode209=typeof fittedModeNormalize209==='function'?fittedModeNormalize209(preset.fittedMode):'';
 const fittedControl209=(isConstTable||kind==='level')
  ?'<div class="export-fitted-inline209'+(initFittedMode209?' is-on':'')+'" id="shareExportFittedWrap209"><label class="export-toggle108 checkbox-row export-fitted-check209"><input id="shareExportFittedToggle209" type="checkbox"'+(initFittedMode209?' checked':'')+'><span>拟合定数</span></label><select id="shareExportFittedMode209" class="export-fitted-select209" aria-label="拟合定数口径"'+(initFittedMode209?'':' hidden')+'><option value="hyb"'+((initFittedMode209||'hyb')==='hyb'?' selected':'')+'>混合</option><option value="site"'+(initFittedMode209==='site'?' selected':'')+'>站内</option><option value="ext"'+(initFittedMode209==='ext'?' selected':'')+'>站外</option></select></div>'
  :'';
 const opContribControl213=kind==='level'
  ?'<label class="export-toggle108 checkbox-row" title="仅保留当前范围内实际计入玩家 OP 的代表谱面，并在卡片上展示单谱 OP 与范围 OP 达成率"><input id="shareExportOpContrib213" type="checkbox"'+(preset.opContribOnly?' checked':'')+'><span>仅计入 OP</span></label>'
  :'';
 const hideCodeControl=(isConstTable||kind==='level')
  ?(current&&!current.empty?'<label class="export-toggle108 checkbox-row" title="关闭后导出不含个人成绩的纯定数表"><input id="shareExportShowScores" type="checkbox"'+(kind==='level'?' checked':'')+'><span>显示我的成绩</span></label>':'')
  :(kind==='level'||isOpReport||kind==='b50')?'':'<label class="export-toggle108 checkbox-row"><input id="shareExportHideCode" type="checkbox" checked><span>隐藏好友码</span></label>';
 const headTitle=isOpReport?'导出 OP 图':(isConstTable||kind==='level')?(requestedLevel102&&preset.lockLevel?'LV '+requestedLevel102+' 定数表':'导出定数表'):kind==='profile'?'导出个人名片':'导出成绩分表';
 const headPill=isOpReport?'6 档 OP 色阶':isConstTable?'纯定数':kind==='profile'?'个人名片':kind==='level'?'含我的成绩':'';
 const family=kind==='b50'?'b50':(kind==='level'||isConstTable)?'table':isOpReport?'op-report':'';
 const familyTabs=family&&!preset.lockLevel
  ?'<div class="export-kind-tabs" role="tablist" aria-label="图片类型">'+SHARE_EXPORT_FAMILIES.map(([id,label])=>'<button type="button" role="tab" class="export-kind-tab'+(id===family?' is-active':'')+'" data-export-family="'+id+'" aria-selected="'+(id===family)+'">'+label+'</button>').join('')+'</div>'
  :'';
 const comboMoreLink=kind==='b50'?'<button type="button" class="export-more-link" id="shareExportComboMore" title="在 B50 页按分类、谱师、成绩条件等组合筛选后再导出">更多条件…</button>':'';
 const equippedBoardKey=typeof preferences==='function'?(preferences().board||'none'):'none';
 const equippedBoardSpec=shareBoardSpec108(equippedBoardKey);
 const exportCardTarget236=isOpReport?'op':kind==='level'?'level':kind==='b50'?'b50':'';
 const savedCard236=exportCardTarget236&&typeof cardGetActiveSavedDesign236==='function'?cardGetActiveSavedDesign236():null;
 const cardAppliedByDefault236=Boolean(savedCard236&&savedCard236.applyTo?.[exportCardTarget236]);
 const customCardPillHtml236=exportCardTarget236
  ?(savedCard236
    ?'<span class="export-card-inline236"><label class="export-toggle108 checkbox-row" title="在导图上方套用「制作名片」定制横幅"><input type="checkbox" id="shareExportCustomCard236"'+(cardAppliedByDefault236?' checked':'')+'><span>定制名片</span></label><button type="button" class="export-more-link" id="shareExportEditCard236" title="打开制作名片工坊">编辑</button></span>'
    :'<button type="button" class="export-more-link" id="shareExportEditCard236" title="打开制作名片工坊并应用到导图">＋ 定制名片</button>')
  :'';
 const boardPillHtml=isConstTable?'':'<span class="export-board-pill108 is-board-'+esc(equippedBoardSpec.id)+'" title="同步当前主页底板">'+esc(equippedBoardSpec.label)+'</span>';

 const themeSwatchShort142={xvx:'X-VERSE-X',mate:'MATE',luminous:'LUMINOUS',sun:'SUN',new:'NEW',paradiselost:'P.LOST',crystal:'CRYSTAL',amazon:'AMAZON',star:'STAR',air:'AIR',origin:'ORIGIN',mystery:'神秘金榜'};
 const themePickerCards142=SHARE_EXPORT_THEME_ORDER142.map(id=>{
  const spec=SHARE_EXPORT_THEMES108[id];
  const active=selectedTheme===id;
  return '<button type="button" class="export-theme-card108 is-'+id+(active?' is-active':'')+'" data-export-theme="'+id+'" role="radio" aria-checked="'+active+'">'+
   '<span class="export-theme-swatch108 swatch-'+id+'"><em>'+esc(themeSwatchShort142[id]||spec.badge||spec.name)+'</em></span>'+
   '<span class="export-theme-copy108"><strong>'+esc(spec.name)+'</strong></span>'+
  '</button>';
 }).join('');

 dialog.innerHTML=
  '<form method="dialog" class="dialoghead export-dialog-head108">'+
   '<div class="export-head-title108"><h2>'+esc(headTitle)+'</h2><span class="export-spec-pill108"'+(headPill?'':' hidden')+'>'+esc(headPill)+'</span>'+boardPillHtml+'</div>'+
   '<button class="btn small" aria-label="关闭图片导出">关闭</button>'+
  '</form>'+
  '<div class="export-studio-body108">'+
   // 主题收进弹出层，首屏留给预览图。
   '<div class="export-top-row">'+familyTabs+
    '<button type="button" class="export-theme-trigger" id="shareExportThemeBtn" popovertarget="shareExportThemePop" aria-expanded="false" aria-haspopup="dialog"><span class="export-theme-trigger-k">主题</span><b id="shareExportThemeName">'+esc(themeSwatchShort142[selectedTheme]||selectedTheme)+'</b><span class="export-multi-caret316" aria-hidden="true">▾</span></button>'+
    '<div id="shareExportThemePop" popover="auto" class="export-multi-pop316 export-theme-pop" aria-label="选择出图主题">'+
     '<div class="export-theme-picker108" id="shareExportThemeGroup108" role="radiogroup" aria-label="主题风格">'+themePickerCards142+'</div>'+
    '</div>'+
   '</div>'+
   '<div class="share-export-controls export-controls-grid108'+(kind==='profile'?' is-profile':'')+(isOpReport?' is-op-report151':'')+(isConstTable?' is-const-table187':'')+(kind==='level'?' is-level-export209':'')+(kind==='b50'?' is-b50-export':'')+'">'+
    (isOpReport?(opReportControls151.split('</div>')[0]+'</div>'+regionControl+versionControl+opReportControls151.slice(opReportControls151.indexOf('</div>')+6)):(regionControl+versionControl+selectionControl+opReportControls151))+constRangeControl183+
    multiFilterRow316+
    diffFilterControl143+
    ((isConstTable||kind==='level')
     ?'<div class="export-const-footer187"><div class="export-footer-toggles209">'+groupedControl+fittedControl209+opContribControl213+hideCodeControl+customCardPillHtml236+'</div><div class="export-actions-row108"><button type="button" class="btn" id="shareExportGenerate">重新生成</button><button type="button" class="btn gold export-download-btn108" id="shareExportDownload" disabled>保存 PNG</button></div></div>'
     :(isOpReport
      ?'<div class="export-const-footer187"><div class="export-op-foot-left214">'+opSubControls214+customCardPillHtml236+'<span class="export-op-hint213" id="shareExportOpHint214"'+(initialOpMode151==='level-const'||initialOpMode151==='const-range'?' hidden':'')+'>计入 OP 仅统计单曲代表谱面</span></div><div class="export-actions-row108"><button type="button" class="btn" id="shareExportGenerate">重新生成</button><button type="button" class="btn gold export-download-btn108" id="shareExportDownload" disabled>保存 PNG</button></div></div>'
      :('<div class="export-const-footer187"><div class="export-footer-toggles209">'+hideCodeControl+customCardPillHtml236+comboMoreLink+'</div>'+'<div class="export-actions-row108"><button type="button" class="btn" id="shareExportGenerate">重新生成</button><button type="button" class="btn gold export-download-btn108" id="shareExportDownload" disabled>保存 PNG</button></div></div>')))+
   '</div>'+
   '<div class="export-status-bar108">'+
    '<p class="share-export-status" id="shareExportStatus" role="status">'+(isOpReport?'按选定主题与维度生成 1440px 高清 OP 进度长图。':isConstTable?'按定数与版本生成该等级完整定数表。':kind==='level'?'导出该等级全部谱面与我的成绩。':'正在生成分表…')+'</p>'+
    '<div class="export-progress108" id="shareExportProgress108" hidden><i style="width:0%"></i></div>'+
   '</div>'+
   '<div class="share-export-preview export-preview-stage108" id="shareExportPreview"></div>'+
  '</div>';

 if(typeof DialogStack!=='undefined')DialogStack.open(dialog);else if(!dialog.open)dialog.showModal();
 const levelSel=dialog.querySelector('#shareExportLevel'),sheetPageSel=dialog.querySelector('#shareExportPage');
 if(levelSel&&chosenLevel)levelSel.value=chosenLevel;
 if(kind==='b50'&&!comboActive&&dialog.querySelector('#shareExportMode')){
  const desiredMode=['official','mixed30','mixed50'].includes(preset.mode)?preset.mode:(['mixed30','mixed50'].includes(rankingMode)?rankingMode:'');
  if(desiredMode)dialog.querySelector('#shareExportMode').value=desiredMode;
 }
 const generate=dialog.querySelector('#shareExportGenerate'),download=dialog.querySelector('#shareExportDownload'),status=dialog.querySelector('#shareExportStatus'),preview=dialog.querySelector('#shareExportPreview'),progressWrap=dialog.querySelector('#shareExportProgress108'),progressFill=progressWrap?.querySelector('i');
 let currentBlob=null,currentFilename='',generation=0;
 const setProgress=(pct,show=true)=>{
  if(!progressWrap||!progressFill)return;
  progressWrap.hidden=!show;
  progressFill.style.width=Math.max(0,Math.min(100,Math.round(pct)))+'%';
 };
 const getSelectedDiffs143=()=>{
  if(!hasDiffChips)return null;
  return [...dialog.querySelectorAll('#shareExportDiffs143 input[data-export-diff143]')]
   .filter(el=>el.checked)
   .map(el=>Number(el.value))
   .filter(n=>Number.isInteger(n)&&n>=0&&n<=4)
   .sort((a,b)=>a-b);
 };
 const syncDiffUi143=()=>{
  if(!hasDiffChips)return;
  const boxes=[...dialog.querySelectorAll('#shareExportDiffs143 input[data-export-diff143]')];
  const picked=[];
  boxes.forEach(box=>{
   if(box.checked)picked.push(Number(box.value));
   box.closest('.export-diff-chip143')?.classList.toggle('is-checked',box.checked);
  });
  const key=picked.sort((a,b)=>a-b).join(',');
  dialog.querySelectorAll('[data-diff-preset143]').forEach(btn=>{
   const expected=btn.dataset.diffPreset143==='all'?'0,1,2,3,4':btn.dataset.diffPreset143==='mas-ult'?'3,4':'';
   btn.classList.toggle('is-active',Boolean(expected)&&key===expected);
  });
 };
 syncDiffUi143();
 let multiFilterTimer316=null;
 let multiFilterDirty316=false;
 let availableSongVersions316=[];
 let activePickerRegion316=initialRegion;
 const supportsNativePopover316=typeof HTMLElement!=='undefined'&&Object.hasOwn(HTMLElement.prototype,'popover');
 const getCatalogSongVersions316=cat=>{
  const present=new Set();
  for(const s of cat?.songs||[]){
   if(!s||s.disabled)continue;
   const v=Number(s.version);
   if(Number.isFinite(v)&&v>0)present.add(v);
  }
  const ordered=[];
  const defs=typeof CONSTANT_VERSIONS!=='undefined'&&Array.isArray(CONSTANT_VERSIONS)?CONSTANT_VERSIONS.filter(v=>!v.baseVersion):[];
  for(let i=defs.length-1;i>=0;i--){
   const v=Number(defs[i].version);
   if(!present.size||present.has(v))ordered.push(v);
  }
  for(const v of [...present].sort((a,b)=>b-a)){
   if(!ordered.includes(v))ordered.push(v);
  }
  return ordered;
 };
 const syncMultiTriggerLabels316=()=>{
  if(!hasGenreVersionFilter316)return;
  const gWrap=dialog.querySelector('#shareExportGenreWrap316');
  const gVal=dialog.querySelector('#shareExportGenreVal316');
  const gClr=dialog.querySelector('#shareExportGenreClr316');
  const gCnt=dialog.querySelector('#shareExportGenreCount316');
  const allGenres=typeof CANONICAL_GENRES108!=='undefined'&&Array.isArray(CANONICAL_GENRES108)?CANONICAL_GENRES108:[];
  const gArr=allGenres.filter(g=>selectedGenres316.has(g.id)).map(g=>g.id);
  const gActive=gArr.length>0&&gArr.length<allGenres.length;
  if(gVal){
   if(!gActive)gVal.textContent='全部分类';
   else{
    const names=gArr.map(id=>typeof genreDisplayLabel108==='function'?genreDisplayLabel108(id,activePickerRegion316):id);
    gVal.textContent=names.length===1?names[0]:names.length===2?names.join(' + '):`${names[0]} 等${names.length}类`;
   }
  }
  if(gCnt)gCnt.textContent=gActive?`已选 ${gArr.length}/${allGenres.length}`:'全部';
  if(gClr)gClr.hidden=!gActive;
  if(gWrap)gWrap.classList.toggle('is-active316',gActive);

  const vWrap=dialog.querySelector('#shareExportVerWrap316');
  const vVal=dialog.querySelector('#shareExportVerVal316');
  const vClr=dialog.querySelector('#shareExportVerClr316');
  const vCnt=dialog.querySelector('#shareExportVerCount316');
  const vArr=availableSongVersions316.filter(v=>selectedSongVersions316.has(v));
  const vActive=vArr.length>0&&vArr.length<availableSongVersions316.length;
  if(vVal){
   if(!vActive)vVal.textContent='全部版本';
   else{
    const names=vArr.map(v=>typeof exportSongVersionName316==='function'?exportSongVersionName316(v):String(v));
    vVal.textContent=names.length===1?names[0]:names.length===2?names.join(' + '):`${names[0]} 等${names.length}版`;
   }
  }
  if(vCnt)vCnt.textContent=vActive?`已选 ${vArr.length}/${availableSongVersions316.length}`:'全部';
  if(vClr)vClr.hidden=!vActive;
  if(vWrap)vWrap.classList.toggle('is-active316',vActive);
 };
 const scheduleMultiRegenerate316=(immediate=false)=>{
  if(sheetPageSel)sheetPageSel.value='1';
  clearTimeout(multiFilterTimer316);
  if(immediate){
   multiFilterDirty316=false;
   regenerate();
   return;
  }
  multiFilterDirty316=true;
  multiFilterTimer316=setTimeout(()=>{
   if(!dialog.open)return;
   multiFilterDirty316=false;
   regenerate();
  },280);
 };
 const renderMultiPickerLists316=(cat,reg)=>{
  if(!hasGenreVersionFilter316)return;
  activePickerRegion316=reg||initialRegion;
  const gList=dialog.querySelector('#shareExportGenreList316');
  const allGenres=typeof CANONICAL_GENRES108!=='undefined'&&Array.isArray(CANONICAL_GENRES108)?CANONICAL_GENRES108:[];
  const regBase=typeof parseLibraryRegion164==='function'?parseLibraryRegion164(activePickerRegion316).base:(activePickerRegion316==='cn'?'cn':'jp');
  if(gList&&gList.dataset.region316!==regBase){
   gList.dataset.region316=regBase;
   gList.innerHTML=allGenres.map(g=>{
    const on=selectedGenres316.has(g.id);
    const lbl=regBase==='cn'?g.cn:g.jp;
    return '<label class="export-multi-chip316'+(on?' is-checked':'')+'"><input type="checkbox" data-export-genre316="'+esc(g.id)+'" value="'+esc(g.id)+'"'+(on?' checked':'')+'><span>'+esc(lbl)+'</span></label>';
   }).join('');
   gList.querySelectorAll('input[data-export-genre316]').forEach(box=>{
    box.onchange=()=>{
     if(box.checked)selectedGenres316.add(box.value);else selectedGenres316.delete(box.value);
     box.closest('.export-multi-chip316')?.classList.toggle('is-checked',box.checked);
     syncMultiTriggerLabels316();
     scheduleMultiRegenerate316(false);
    };
   });
  }else if(gList){
   gList.querySelectorAll('input[data-export-genre316]').forEach(box=>{
    const on=selectedGenres316.has(box.value);
    box.checked=on;
    box.closest('.export-multi-chip316')?.classList.toggle('is-checked',on);
   });
  }
  const nextVers=getCatalogSongVersions316(cat);
  const nextSig=nextVers.join(',');
  const vList=dialog.querySelector('#shareExportVerList316');
  availableSongVersions316=nextVers;
  for(const v of [...selectedSongVersions316])if(nextVers.length&&!nextVers.includes(v))selectedSongVersions316.delete(v);
  if(vList&&vList.dataset.verSig316!==nextSig){
   vList.dataset.verSig316=nextSig;
   vList.innerHTML=nextVers.map(v=>{
    const on=selectedSongVersions316.has(v);
    const lbl=typeof exportSongVersionName316==='function'?exportSongVersionName316(v):String(v);
    return '<label class="export-multi-chip316'+(on?' is-checked':'')+'"><input type="checkbox" data-export-ver316="'+v+'" value="'+v+'"'+(on?' checked':'')+'><span>'+esc(lbl)+'</span></label>';
   }).join('');
   vList.querySelectorAll('input[data-export-ver316]').forEach(box=>{
    box.onchange=()=>{
     const n=Number(box.value);
     if(box.checked)selectedSongVersions316.add(n);else selectedSongVersions316.delete(n);
     box.closest('.export-multi-chip316')?.classList.toggle('is-checked',box.checked);
     syncMultiTriggerLabels316();
     scheduleMultiRegenerate316(false);
    };
   });
  }else if(vList){
   vList.querySelectorAll('input[data-export-ver316]').forEach(box=>{
    const on=selectedSongVersions316.has(Number(box.value));
    box.checked=on;
    box.closest('.export-multi-chip316')?.classList.toggle('is-checked',on);
   });
  }
  syncMultiTriggerLabels316();
 };
 renderMultiPickerLists316(queryCatalog,initialRegion);
 const regenerate=async()=>{
  delete dialog.dataset.exportResult;
  clearTimeout(multiFilterTimer316);
  multiFilterDirty316=false;
  const selectedDiffs143=getSelectedDiffs143();
  const playedOnly143=kind==='level'&&dialog.querySelector('#shareExportPlayed143')?.value==='played';
  if(hasDiffChips&&Array.isArray(selectedDiffs143)&&selectedDiffs143.length===0){
   shareExportAbort103?.abort();
   ++generation;
   currentBlob=null;
   if(shareExportObjectURL){URL.revokeObjectURL(shareExportObjectURL);shareExportObjectURL=null;}
   preview.replaceChildren();
   preview.dataset.loading='false';
   setProgress(0,false);
   download.disabled=true;
   generate.disabled=false;
   status.textContent='请至少选择 1 个难度';
   return;
  }
  shareExportAbort103?.abort();const controller=new AbortController();shareExportAbort103=controller;
  const generationId=++generation;
  generate.disabled=true;download.disabled=true;currentBlob=null;preview.replaceChildren();
  preview.dataset.loading='true';
  setProgress(8,true);
  if(shareExportObjectURL){URL.revokeObjectURL(shareExportObjectURL);shareExportObjectURL=null;}
  try{
   const exportVersion=Number(dialog.querySelector('#shareExportVersion')?.value||constantVersion);
   const rawMode=dialog.querySelector('#shareExportMode')?.value||'official';
   const fittedSheet=rawMode==='fitted50';
   const exportMode=(rawMode==='combo'||fittedSheet)?'official':rawMode;
   const ignoreCombo=comboActive&&rawMode!=='combo';
   // 拟合分表与 QQ「拟合b50」一致：拟合定数覆盖删除曲，固定按含删除曲的曲库计算。
   const comboCommand=fittedSheet?'拟合混合 b50':'';
   const region=kind!=='profile'
    ?(typeof composeLibraryRegion164==='function'
      ?composeLibraryRegion164(dialog.querySelector('#shareExportRegion126')?.value||initRegInfo164.base,fittedSheet||Boolean(dialog.querySelector('#shareExportIncludeDeleted164')?.checked))
      :(dialog.querySelector('#shareExportRegion126')?.value||initialRegion))
    :initialRegion;
   status.textContent='读取定数…';
   const exportCatalog=await fetchQueryCatalog(region,exportVersion);
   if(run!==shareExportRun||generationId!==generation)return;
   if(isOpReport){
    if(!current||current.empty)throw Error('请先选择有成绩的玩家档案');
    const ownerKey=current?.key||'guest';
    const opModeSel=dialog.querySelector('#shareExportOpMode151');
    const opLevelWrap=dialog.querySelector('#shareExportOpLevelWrap151');
    const opLevelSel=dialog.querySelector('#shareExportOpLevel151');
    const opScopeSel=dialog.querySelector('#shareExportOpScope151');
    const opMode=opModeSel?.value||'overview';
    const opRangeWrap213=dialog.querySelector('#shareExportOpRangeWrap213');
    if(opLevelWrap)opLevelWrap.hidden=opMode!=='level-const';
    if(opRangeWrap213)opRangeWrap213.hidden=opMode!=='const-range';
    if(opLevelSel){
     const catLvs=opLevelsForCatalog151(exportCatalog,region);
     const prevLv=opLevelSel.value||initialOpLevel151;
     const nextLv=catLvs.includes(prevLv)?prevLv:(catLvs.includes('14+')?'14+':catLvs[0]||'14+');
     opLevelSel.innerHTML=catLvs.map(lv=>'<option value="'+esc(lv)+'">LV '+esc(lv)+'</option>').join('');
     opLevelSel.value=nextLv;
    }
    // 全选五个难度等于不限难度。
    const opDiffs=selectedDiffs143&&selectedDiffs143.length<5?selectedDiffs143:null;
    const fullFlag=opScopeSel?.value==='full';
    const groupingMap={'cat-level':'等级','cat-const':'定数','cat-genre':'乐曲种类','cat-version':'版本'};
    let opConstRange213=null;
    if(opMode==='const-range'){
     const rMin=String(dialog.querySelector('#shareExportOpMin213')?.value||'').trim();
     const rMax=String(dialog.querySelector('#shareExportOpMax213')?.value||'').trim();
     if(!rMin&&!rMax){
      Object.assign(dialog.querySelector('.export-spec-pill108'),{textContent:'定数范围 OP',hidden:false});
      preview.dataset.loading='false';
      setProgress(0,false);
      status.textContent='请输入定数范围以生成该区间的 OP 进度长图。';
      return;
     }
     opConstRange213=parseExportConstRange182({min:rMin,max:rMax});
    }
    const ccToggleEl236=dialog.querySelector('#shareExportCustomCard236');
    const opCustomCard236=ccToggleEl236?(ccToggleEl236.checked?(savedCard236||true):null):undefined;
    const opSpec=groupingMap[opMode]
     ?{kind:'category',grouping:groupingMap[opMode],difficulties:opDiffs,full:fullFlag,customCard:opCustomCard236}
     :opMode==='const-range'
      ?{kind:'op',level:null,constRange:opConstRange213,difficulties:opDiffs,full:fullFlag,customCard:opCustomCard236}
      :opMode==='level-const'
       ?{kind:'op',level:opLevelSel?.value||'14+',difficulties:opDiffs,full:fullFlag,customCard:opCustomCard236}
       :{kind:'op',level:null,difficulties:opDiffs,full:fullFlag,customCard:opCustomCard236};
    const pillText=opSpec.kind==='category'?('分类 OP · '+opSpec.grouping+(fullFlag?' · 全谱':'')):opSpec.constRange?('定数 '+opSpec.constRange.tag+' OP'+(fullFlag?' · 全谱':'')):opSpec.level?('LV '+opSpec.level+' 定数'+(fullFlag?' · 全谱':'')):('我的 OP'+(fullFlag?' · 全谱':''));
    Object.assign(dialog.querySelector('.export-spec-pill108'),{textContent:pillText,hidden:false});
    status.textContent='加载主题素材与绘制长图…';
    setProgress(24,true);
    if(typeof window.qq150BrowserOpReport!=='function'&&typeof window.ensureChunk198==='function'){
     await window.ensureChunk198('qqbot-render');
    }
    const opReportFn200=typeof window.qq150BrowserOpReport==='function'?window.qq150BrowserOpReport:(typeof qq150BrowserOpReport==='function'?qq150BrowserOpReport:null);
    if(!opReportFn200)throw Error('OP 进度图渲染模块尚未就绪，请刷新重试');
    const report=await opReportFn200(opSpec,region,exportVersion,selectedTheme,exportCatalog,(done,total)=>{
     if(run===shareExportRun&&generationId===generation){
      setProgress(total?24+Math.round((done/total)*62):82,true);
     }
    },controller.signal);
    if(run!==shareExportRun||generationId!==generation)return;
    if(current?.key!==ownerKey)throw Error('玩家档案已切换，请重新生成');
    const canvas=report.canvas;
    status.textContent='合成 PNG…';
    setProgress(92,true);
    const inAppSaveMode127=typeof isWeChatOrQQBrowser127==='function'&&isWeChatOrQQBrowser127();
    const outW197=canvas.width,outH197=canvas.height;
    currentBlob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    if(!currentBlob){releaseCanvasVram197(canvas);throw Error('图片生成失败，请刷新重试');}
    if(run!==shareExportRun||generationId!==generation){releaseCanvasVram197(canvas);return;}
    if(shareExportObjectURL&&shareExportObjectURL.startsWith('blob:'))URL.revokeObjectURL(shareExportObjectURL);
    shareExportObjectURL=inAppSaveMode127?canvasToInAppDataUrl197(canvas):URL.createObjectURL(currentBlob);
    const playerName=typeof profilePlayerName==='function'?profilePlayerName():'DeepChuni';
    const image=document.createElement('img');
    image.src=shareExportObjectURL;
    image.alt=playerName+' 的 '+report.label;
    image.width=outW197;image.height=outH197;
    preview.append(image);
    let keptCanvas197=false;
    try{await image.decode();}catch{keptCanvas197=true;canvas.style.width='100%';canvas.style.height='auto';preview.replaceChildren(canvas);}
    if(!keptCanvas197)releaseCanvasVram197(canvas);
    if(run!==shareExportRun||generationId!==generation)return;
    const tagMap={overview:'MY_OP','cat-level':'CAT_LEVEL','cat-const':'CAT_CONST','cat-genre':'CAT_GENRE','cat-version':'CAT_VERSION','level-const':'LV_'+(opSpec.level||'14+').replace('+','P'),'const-range':'RANGE_'+(opSpec.constRange?.fileTag||'14.5-15.2')};
    currentFilename='CHUNI_OP_'+(tagMap[opMode]||'REPORT')+(fullFlag?'_FULL':'')+'_'+shareExportSafeFilename(playerName)+'_'+region+'_'+exportVersion+'_'+selectedTheme+'.png';
    const themeLabel=(SHARE_EXPORT_THEMES108[selectedTheme]||SHARE_EXPORT_THEMES108.xvx).name;
    // 生成结果不占界面，只记在 data-export-result；状态栏只留需要用户处理的提示。
    dialog.dataset.exportResult=outW197+'×'+outH197+' PNG · '+themeLabel+' · '+report.label;
    status.textContent=inAppSaveMode127?'长按上方图片保存':'';
    setProgress(100,false);
    preview.dataset.loading='false';
    download.disabled=false;
    download.textContent=inAppSaveMode127?'全屏长按保存 PNG':'下载 PNG';
    return;
   }
   // Refresh available levels when switching constant version/region (e.g. PARADISE LOST caps at 14)
   if(levelSel&&!levelSel.disabled){
    const catLevels=levelExportLevels99(chartsForCatalog(exportCatalog));
    if(catLevels.length){
     const prevLv=levelSel.value;
     const keepLevel=catLevels.includes(prevLv)||(allScoreOptions&&prevLv==='all-score');
     const nextLv=keepLevel?prevLv:(catLevels.includes('14+')&&isConstTable?'14+':catLevels.includes('14')?'14':catLevels.at(-1));
     const orderedLevels=isConstTable?catLevels.slice().reverse():catLevels;
     levelSel.innerHTML=levelOptions(orderedLevels);
     levelSel.value=nextLv;
    }
   }
   if(hasGenreVersionFilter316)renderMultiPickerLists316(exportCatalog,region);
   const minRaw183=String(dialog.querySelector('#shareExportConstMin182')?.value||'').trim();
   const maxRaw183=String(dialog.querySelector('#shareExportConstMax182')?.value||'').trim();
   const useConstRange182=Boolean(hasConstRangeControl183&&(minRaw183!==''||maxRaw183!==''));
   const constRangeWrap182=dialog.querySelector('#shareExportConstRangeWrap182');
   const constClearBtn183=dialog.querySelector('#shareExportConstClear183');
   const levelField183=dialog.querySelector('#shareExportLevelField183');
   if(constRangeWrap182)constRangeWrap182.classList.toggle('is-active183',useConstRange182);
   if(constClearBtn183)constClearBtn183.hidden=!useConstRange182;
   if(levelField183)levelField183.classList.toggle('is-overridden183',useConstRange182);
   const constRange182=useConstRange182?{min:minRaw183,max:maxRaw183}:null;
   const allLevels=!useConstRange182&&levelSel?.value==='all-score';
   const groupedBox=dialog.querySelector('#shareExportGrouped');
   // 全部等级按分数分页出图，只能不分组。
   if(groupedBox){
    groupedBox.disabled=allLevels;
    if(allLevels)groupedBox.checked=false;
   }
   const sortAsc=false;
   const grouping=groupedBox&&!groupedBox.checked?'none':'const';
   const effectiveLevel183=useConstRange182?'const-range':allLevels?'all-score-desc':levelSel?.value;
   const fitToggle209=dialog.querySelector('#shareExportFittedToggle209');
   const fitModeSel209=dialog.querySelector('#shareExportFittedMode209');
   const fitWrap209=dialog.querySelector('#shareExportFittedWrap209');
   const verField209=dialog.querySelector('#shareExportVersionField209');
   const useFitted209=Boolean(fitToggle209?.checked);
   if(fitModeSel209)fitModeSel209.hidden=!useFitted209;
   if(fitWrap209)fitWrap209.classList.toggle('is-on',useFitted209);
   if(verField209)verField209.classList.toggle('is-overridden183',useFitted209);
   const fittedMode209=useFitted209?(fitModeSel209?.value||'hyb'):'';
   const opContribOnly213=Boolean(dialog.querySelector('#shareExportOpContrib213')?.checked);
   const ccToggle236=dialog.querySelector('#shareExportCustomCard236');
   const exportCustomCard236=ccToggle236?(ccToggle236.checked?(savedCard236||true):null):undefined;
   const activeGenres316=hasGenreVersionFilter316?[...selectedGenres316]:null;
   const activeSongVers316=hasGenreVersionFilter316&&selectedSongVersions316.size<availableSongVersions316.length?[...selectedSongVersions316]:null;
   const fullModel=shareExportModel(kind,dialog.querySelector('#shareExportHideCode')?.checked!==false,{region,version:exportVersion,mode:exportMode,level:effectiveLevel183,constRange:constRange182,catalog:exportCatalog,independent:true,theme:selectedTheme,ignoreCombo,comboCommand,grouping,ascending:sortAsc,playedOnly:playedOnly143,difficulties:selectedDiffs143,fittedMode:fittedMode209,opContribOnly:opContribOnly213,genres:activeGenres316,songVersions:activeSongVers316,customCard:exportCustomCard236});
   const model=levelExportImagePage(fullModel,Number(sheetPageSel?.value)||1);
   const pageInfo=model.scoreOrder?'第 '+model.page+' / '+model.pageCount+' 张':'';
   if(sheetPageSel){
    const showMultiPage=Boolean(model.scoreOrder&&model.pageCount>1);
    sheetPageSel.parentElement.hidden=!showMultiPage;
    if(model.scoreOrder){
     sheetPageSel.replaceChildren(...Array.from({length:model.pageCount},(_,i)=>new Option('第 '+(i+1)+' / '+model.pageCount+' 张',String(i+1))));
     sheetPageSel.value=String(model.page);
    }else{
     sheetPageSel.replaceChildren();
    }
   }
   const diffShortNames143=['BAS','ADV','EXP','MAS','ULT'];
   const activeDiffPill143=model.kind==='level'&&Array.isArray(model.difficulties)&&model.difficulties.length>0&&model.difficulties.length<5?model.difficulties.map(i=>diffShortNames143[i]).filter(Boolean).join('+'):'';
   const fitPill209=model.fittedMode?('拟合·'+(typeof fittedModeLabel188==='function'?fittedModeLabel188(model.fittedMode,true):model.fittedMode)):'';
   const opPill213=model.opContribOnly?'计入 OP':'';
   const filterPill316=typeof exportFilterSummary316==='function'?exportFilterSummary316(model.genres,model.songVersions,model.region):'';
   const activeLevelPill143=(model.kind==='level'||isConstTable)&&!model.scoreOrder?[...(opPill213?[opPill213]:[]),...(fitPill209?[fitPill209]:[]),...(activeDiffPill143?[activeDiffPill143]:[]),...(model.playedOnly?['仅已游玩']:[]),...(filterPill316?[filterPill316]:[])].join(' · '):'';
   const exportLayout199='hd';
   const specPill=dialog.querySelector('.export-spec-pill108');
   specPill.textContent=model.scoreOrder?model.label:(activeLevelPill143||headPill);
   specPill.hidden=!specPill.textContent;
   status.textContent='加载素材…';
   setProgress(15,true);
   const canvas=await shareExportRender(model,exportLayout199,(done,total)=>{
    if(run===shareExportRun&&generationId===generation){
     const pct=total?15+Math.round((done/total)*75):85;
     setProgress(pct,true);
     status.textContent='加载曲绘 '+done+' / '+total+'…';
    }
   },controller.signal);
   if(run!==shareExportRun||generationId!==generation)return;
   if(!isConstTable&&current?.key!==model.ownerKey)throw Error('玩家档案已切换，请重新生成');
   status.textContent='合成 PNG…';
   setProgress(94,true);
   const inAppSaveMode127=typeof isWeChatOrQQBrowser127==='function'&&isWeChatOrQQBrowser127();
   const outW197=canvas.width,outH197=canvas.height;
   const missing=canvas.exportMissing103?.length||0;
   currentBlob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
   if(!currentBlob){releaseCanvasVram197(canvas);throw Error('图片生成失败，请刷新重试');}
   if(run!==shareExportRun||generationId!==generation){releaseCanvasVram197(canvas);return;}
   if(shareExportObjectURL&&shareExportObjectURL.startsWith('blob:'))URL.revokeObjectURL(shareExportObjectURL);
   shareExportObjectURL=inAppSaveMode127?canvasToInAppDataUrl197(canvas):URL.createObjectURL(currentBlob);
   const image=document.createElement('img');
   image.src=shareExportObjectURL;
   image.alt=isConstTable?((model.isConstRange?'定数 ':'LV ')+model.level+' 定数表（'+model.versionName+'）'):(model.name+' 的'+(model.kind==='level'?'分数列表':model.kind==='b50'?'成绩分表':'个人名片'));
   image.width=outW197;image.height=outH197;
   preview.append(image);
   let keptCanvas197=false;
   try{await image.decode();}catch{keptCanvas197=true;canvas.style.width='100%';canvas.style.height='auto';preview.replaceChildren(canvas);}
   if(!keptCanvas197)releaseCanvasVram197(canvas);
   if(run!==shareExportRun||generationId!==generation)return;
   if(!isConstTable&&current?.key!==model.ownerKey)throw Error('玩家档案已切换，请重新生成');
   const levelFilterSuffix143=model.kind==='level'
    ?((Array.isArray(model.difficulties)&&model.difficulties.length>0&&model.difficulties.length<5?'_'+model.difficulties.map(i=>diffShortNames143[i]).filter(Boolean).join('-'):'')+(model.playedOnly?'_PLAYED':''))
    :'';
   const fileLevelTag182=model.isConstRange?(model.constRange?.fileTag||String(model.level).replace(/[–—]/g,'-')):('LV'+model.level);
   const multiFileSuffix316=(Array.isArray(model.genres)&&model.genres.length?'_G'+model.genres.length:'')+(Array.isArray(model.songVersions)&&model.songVersions.length?'_V'+model.songVersions.length:'');
   const fitFileSuffix209=(model.opContribOnly?'_OP':'')+(model.fittedMode?('_FIT_'+String(model.fittedMode).toUpperCase()):'')+multiFileSuffix316;
   currentFilename=isConstTable
    ?('CHUNI_CONST_TABLE_'+fileLevelTag182+fitFileSuffix209+'_'+model.region+'_'+model.version+'_'+model.theme+'.png')
    :('CHUNI_'+(model.scoreOrder?'ALL_LEVELS_SCORE_'+model.scoreOrder.toUpperCase()+'_'+String(model.page).padStart(2,'0')+'-of-'+model.pageCount:model.kind==='level'?(model.isConstRange?'CONST_'+fileLevelTag182:'LEVEL_'+model.level):model.kind==='b50'?(exportLayout199==='social-vertical'?'SOCIAL_VERTICAL_1080':'SCORE_SHEET'):'PROFILE')+fitFileSuffix209+levelFilterSuffix143+'_'+shareExportSafeFilename(model.name)+'_'+model.region+'_'+model.version+'_'+model.theme+'.png');
   const themeLabel=(SHARE_EXPORT_THEMES108[model.theme]||SHARE_EXPORT_THEMES108.xvx).name;
   dialog.dataset.exportResult=outW197+'×'+outH197+' PNG · '+themeLabel+((model.kind==='level'||isConstTable)?' · '+model.selectedCount+' 张谱面':'')+(pageInfo?' · '+pageInfo:'');
   status.textContent=[missing?missing+' 张曲绘缺失':'',inAppSaveMode127?'长按上方图片保存':''].filter(Boolean).join(' · ');
   setProgress(100,false);
   preview.dataset.loading='false';
   download.disabled=false;
   download.textContent=inAppSaveMode127?'全屏长按保存 PNG':pageInfo?'下载当前 PNG':'下载 PNG';
  }catch(e){
   if(run===shareExportRun&&generationId===generation){
    setProgress(0,false);
    preview.dataset.loading='false';
    status.textContent=e.message||'图片生成失败，请重试';
   }
  }finally{
   if(run===shareExportRun&&generationId===generation)generate.disabled=false;
  }
 };
 generate.onclick=regenerate;

 const themeBtn=dialog.querySelector('#shareExportThemeBtn'),themePop=dialog.querySelector('#shareExportThemePop');
 const setThemePopOpen=open=>{
  if(supportsNativePopover316){try{if(open)themePop.showPopover();else if(themePop.matches(':popover-open'))themePop.hidePopover();}catch{}}
  else themePop.classList.toggle('is-open-fallback316',open);
  themeBtn.setAttribute('aria-expanded',String(open));
 };
 if(supportsNativePopover316)themePop.addEventListener('toggle',e=>themeBtn.setAttribute('aria-expanded',String(e.newState==='open')));
 else themeBtn.onclick=()=>setThemePopOpen(!themePop.classList.contains('is-open-fallback316'));
 dialog.querySelectorAll('[data-export-theme]').forEach(btn=>{
  btn.onclick=()=>{
   const next=SHARE_EXPORT_THEME_ORDER142.includes(btn.dataset.exportTheme)?btn.dataset.exportTheme:'xvx';
   setThemePopOpen(false);
   if(next===selectedTheme&&currentBlob)return;
   selectedTheme=next;
   dialog.dataset.exportTheme108=selectedTheme;
   dialog.querySelector('#shareExportThemeName').textContent=themeSwatchShort142[selectedTheme]||selectedTheme;
   dialog.querySelectorAll('[data-export-theme]').forEach(b=>{
    const on=b.dataset.exportTheme===selectedTheme;
    b.classList.toggle('is-active',on);
    b.setAttribute('aria-checked',String(on));
   });
   regenerate();
  };
 });

 dialog.querySelectorAll('[data-op-mode214]').forEach(btn=>{
  btn.onclick=()=>{
   const nextMode=btn.dataset.opMode214||'overview';
   const hiddenInp=dialog.querySelector('#shareExportOpMode151');
   if(hiddenInp)hiddenInp.value=nextMode;
   dialog.querySelectorAll('[data-op-mode214]').forEach(b=>{
    const on=b.dataset.opMode214===nextMode;
    b.classList.toggle('is-active',on);
    b.setAttribute('aria-checked',String(on));
   });
   const lvWrap=dialog.querySelector('#shareExportOpLevelWrap151');
   const rgWrap=dialog.querySelector('#shareExportOpRangeWrap213');
   const hintEl=dialog.querySelector('#shareExportOpHint214');
   if(lvWrap)lvWrap.hidden=nextMode!=='level-const';
   if(rgWrap)rgWrap.hidden=nextMode!=='const-range';
   if(hintEl)hintEl.hidden=nextMode==='level-const'||nextMode==='const-range';
   regenerate();
  };
 });
 for(const id of ['shareExportHideCode','shareExportRegion126','shareExportIncludeDeleted164','shareExportVersion','shareExportMode','shareExportLevel','shareExportPlayed143','shareExportGrouped','shareExportFittedToggle209','shareExportFittedMode209','shareExportOpContrib213','shareExportPage','shareExportOpLevel151','shareExportOpScope151','shareExportCustomCard236'].filter(id=>dialog.querySelector('#'+id))){
  dialog.querySelector('#'+id).onchange=()=>{
   if(id==='shareExportLevel'){
    const minEl=dialog.querySelector('#shareExportConstMin182'),maxEl=dialog.querySelector('#shareExportConstMax182');
    if(minEl)minEl.value='';
    if(maxEl)maxEl.value='';
   }
   if(sheetPageSel&&['shareExportRegion126','shareExportIncludeDeleted164','shareExportVersion','shareExportLevel','shareExportPlayed143','shareExportGrouped','shareExportFittedToggle209','shareExportFittedMode209','shareExportOpContrib213'].includes(id))sheetPageSel.value='1';
   regenerate();
  };
 }
 // 切换图片类型或「显示我的成绩」时在同一弹窗内重建，带上曲库、版本、主题；定数表之间还带上等级与筛选。
 const carriedPreset=(withTable=false)=>{
  const regBase=dialog.querySelector('#shareExportRegion126')?.value||initRegInfo164.base;
  const withDel=Boolean(dialog.querySelector('#shareExportIncludeDeleted164')?.checked);
  const next={theme:selectedTheme,region:typeof composeLibraryRegion164==='function'?composeLibraryRegion164(regBase,withDel):(withDel?regBase+'_all':regBase),version:Number(dialog.querySelector('#shareExportVersion')?.value)||undefined};
  if(!withTable)return next;
  const lv=levelSel?.value;
  if(lv&&lv!=='all-score')next.level=lv;
  const min=String(dialog.querySelector('#shareExportConstMin182')?.value||'').trim(),max=String(dialog.querySelector('#shareExportConstMax182')?.value||'').trim();
  if(min)next.constMin=min;
  if(max)next.constMax=max;
  if(dialog.querySelector('#shareExportFittedToggle209')?.checked)next.fittedMode=dialog.querySelector('#shareExportFittedMode209')?.value||'hyb';
  if(dialog.querySelector('#shareExportGrouped')?.checked===false)next.grouping='none';
  if(selectedGenres316.size)next.genres=[...selectedGenres316];
  if(selectedSongVersions316.size&&selectedSongVersions316.size<availableSongVersions316.length)next.songVersions=[...selectedSongVersions316];
  return next;
 };
 const reopenAs=(nextKind,nextPreset)=>openShareExport(nextKind,nextPreset).catch(e=>{status.textContent=e?.message||'暂时无法切换，请重试';});
 dialog.querySelectorAll('[data-export-family]').forEach(btn=>{
  btn.onclick=()=>{
   const target=btn.dataset.exportFamily;
   if(target===family)return;
   if(target==='table')reopenAs('table',carriedPreset());
   else if(target==='op-report')reopenAs('op-report',{...carriedPreset(),opMode:'overview'});
   else reopenAs('b50',carriedPreset());
  };
 });
 const showScoresBox=dialog.querySelector('#shareExportShowScores');
 if(showScoresBox)showScoresBox.onchange=()=>reopenAs(showScoresBox.checked?'level':'const-table',carriedPreset(true));
 const comboMoreBtn=dialog.querySelector('#shareExportComboMore');
 if(comboMoreBtn)comboMoreBtn.onclick=()=>{
  // 组合筛选面板在成绩页上，前往该页即离开当前页面：关闭全部弹窗（含打开导出的工具箱）。
  if(typeof DialogStack!=='undefined')DialogStack.closeAll();else for(const d of document.querySelectorAll('dialog[open]'))d.close();
  if(typeof runHomeTool==='function')runHomeTool('mixed-b50');
  requestAnimationFrame(()=>document.getElementById('comboQueryPanel107')?.scrollIntoView({block:'start',behavior:'smooth'}));
 };
 const editCardBtn236=dialog.querySelector('#shareExportEditCard236');
 if(editCardBtn236){
  editCardBtn236.onclick=()=>{
   if(typeof openProfileCardMaker==='function')openProfileCardMaker({returnExport:{kind,preset:{...preset,theme:selectedTheme}}});
  };
 }
 for(const id of ['shareExportOpMin213','shareExportOpMax213']){
  const inp=dialog.querySelector('#'+id);
  if(!inp)continue;
  inp.oninput=()=>{clearTimeout(constRangeTimer182);constRangeTimer182=setTimeout(()=>regenerate(),260);};
  inp.onchange=()=>{clearTimeout(constRangeTimer182);regenerate();};
 }
 let constRangeTimer182=null;
 const clearConstRangeBtn183=dialog.querySelector('#shareExportConstClear183');
 if(clearConstRangeBtn183){
  clearConstRangeBtn183.onmousedown=e=>e.preventDefault();
  clearConstRangeBtn183.onclick=()=>{
   clearTimeout(constRangeTimer182);
   const minEl=dialog.querySelector('#shareExportConstMin182'),maxEl=dialog.querySelector('#shareExportConstMax182');
   if(minEl)minEl.value='';
   if(maxEl)maxEl.value='';
   regenerate();
  };
 }
 for(const id of ['shareExportConstMin182','shareExportConstMax182']){
  const inp=dialog.querySelector('#'+id);
  if(!inp)continue;
  inp.onchange=()=>{clearTimeout(constRangeTimer182);regenerate();};
  inp.oninput=()=>{clearTimeout(constRangeTimer182);constRangeTimer182=setTimeout(()=>{if(dialog.open)regenerate();},280);};
 }
 if(hasDiffChips){
  dialog.querySelectorAll('#shareExportDiffs143 input[data-export-diff143]').forEach(box=>{
   box.onchange=()=>{
    syncDiffUi143();
    if(sheetPageSel)sheetPageSel.value='1';
    regenerate();
   };
  });
  dialog.querySelectorAll('#shareExportDiffs143 [data-diff-preset143]').forEach(btn=>{
   btn.onclick=()=>{
    const target=btn.dataset.diffPreset143==='mas-ult'?new Set([3,4]):new Set([0,1,2,3,4]);
    dialog.querySelectorAll('#shareExportDiffs143 input[data-export-diff143]').forEach(box=>{
     box.checked=target.has(Number(box.value));
    });
    syncDiffUi143();
    if(sheetPageSel)sheetPageSel.value='1';
    regenerate();
   };
  });
 }
 if(hasGenreVersionFilter316){
  const closePop316=pop=>{
   if(!pop)return;
   if(supportsNativePopover316&&typeof pop.hidePopover==='function'){try{if(pop.matches(':popover-open'))pop.hidePopover();}catch{}}
   else{pop.classList.remove('is-open-fallback316');}
  };
  const wirePop316=(btnId,popId,clrId,onClear)=>{
   const btn=dialog.querySelector('#'+btnId),pop=dialog.querySelector('#'+popId),clr=dialog.querySelector('#'+clrId);
   if(pop&&btn){
    if(supportsNativePopover316){
     pop.addEventListener('toggle',e=>{
      const open=e.newState==='open';
      btn.setAttribute('aria-expanded',String(open));
      btn.classList.toggle('is-open316',open);
      if(!open&&multiFilterDirty316)scheduleMultiRegenerate316(true);
     });
    }else{
     btn.onclick=()=>{
      const next=!pop.classList.contains('is-open-fallback316');
      dialog.querySelectorAll('.export-multi-pop316').forEach(p=>p.classList.remove('is-open-fallback316'));
      pop.classList.toggle('is-open-fallback316',next);
      btn.setAttribute('aria-expanded',String(next));
      btn.classList.toggle('is-open316',next);
      if(!next&&multiFilterDirty316)scheduleMultiRegenerate316(true);
     };
    }
   }
   if(clr){
    clr.onclick=()=>{
     onClear();
     syncMultiTriggerLabels316();
     closePop316(pop);
     scheduleMultiRegenerate316(true);
    };
   }
  };
  wirePop316('shareExportGenreBtn316','shareExportGenrePop316','shareExportGenreClr316',()=>{
   selectedGenres316.clear();
   dialog.querySelectorAll('#shareExportGenreList316 input[data-export-genre316]').forEach(b=>{b.checked=false;b.closest('.export-multi-chip316')?.classList.remove('is-checked');});
  });
  wirePop316('shareExportVerBtn316','shareExportVerPop316','shareExportVerClr316',()=>{
   selectedSongVersions316.clear();
   dialog.querySelectorAll('#shareExportVerList316 input[data-export-ver316]').forEach(b=>{b.checked=false;b.closest('.export-multi-chip316')?.classList.remove('is-checked');});
  });
  dialog.querySelectorAll('[data-multi-act316]').forEach(actBtn=>{
   actBtn.onclick=()=>{
    const kindAct=actBtn.dataset.multiAct316;
    const target=actBtn.dataset.multiTarget316;
    if(target==='genre'){
     const allGenres=typeof CANONICAL_GENRES108!=='undefined'&&Array.isArray(CANONICAL_GENRES108)?CANONICAL_GENRES108:[];
     if(kindAct==='clear')selectedGenres316.clear();
     else if(kindAct==='all'){selectedGenres316.clear();allGenres.forEach(g=>selectedGenres316.add(g.id));}
     else if(kindAct==='invert'){allGenres.forEach(g=>{if(selectedGenres316.has(g.id))selectedGenres316.delete(g.id);else selectedGenres316.add(g.id);});}
     dialog.querySelectorAll('#shareExportGenreList316 input[data-export-genre316]').forEach(b=>{const on=selectedGenres316.has(b.value);b.checked=on;b.closest('.export-multi-chip316')?.classList.toggle('is-checked',on);});
    }else if(target==='ver'){
     if(kindAct==='clear')selectedSongVersions316.clear();
     else if(kindAct==='all'){selectedSongVersions316.clear();availableSongVersions316.forEach(v=>selectedSongVersions316.add(v));}
     else if(kindAct==='invert'){availableSongVersions316.forEach(v=>{if(selectedSongVersions316.has(v))selectedSongVersions316.delete(v);else selectedSongVersions316.add(v);});}
     dialog.querySelectorAll('#shareExportVerList316 input[data-export-ver316]').forEach(b=>{const on=selectedSongVersions316.has(Number(b.value));b.checked=on;b.closest('.export-multi-chip316')?.classList.toggle('is-checked',on);});
    }
    syncMultiTriggerLabels316();
    scheduleMultiRegenerate316(false);
   };
  });
  dialog.querySelectorAll('[data-multi-done316]').forEach(doneBtn=>{
   doneBtn.onclick=()=>{
    const pop=dialog.querySelector('#'+doneBtn.dataset.multiDone316);
    closePop316(pop);
    if(!supportsNativePopover316&&multiFilterDirty316)scheduleMultiRegenerate316(true);
   };
  });
 }
 download.onclick=()=>{
  if(!currentBlob||!shareExportObjectURL)return;
  if(typeof isWeChatOrQQBrowser127==='function'&&isWeChatOrQQBrowser127()){
   openWeChatLongPressOverlay127(shareExportObjectURL,currentFilename);
   return;
  }
  const link=document.createElement('a');link.href=shareExportObjectURL;link.download=currentFilename;document.body.append(link);link.click();link.remove();
 };
 await regenerate();
}
function isWeChatOrQQBrowser127(){
 return typeof navigator!=='undefined'&&/MicroMessenger|QQ\/|MQQBrowser/i.test(navigator.userAgent||'');
}
function openWeChatLongPressOverlay127(src,title='保存图片'){
 const prev=document.getElementById('wechatSaveOverlay127');
 if(prev){try{if(prev.open)prev.close();}catch{}prev.remove();}
 const overlay=document.createElement('dialog');
 overlay.id='wechatSaveOverlay127';
 overlay.className='wechat-save-overlay127';
 overlay.setAttribute('aria-modal','true');
 overlay.setAttribute('aria-label',title||'保存图片');
 overlay.style.cssText='width:100vw;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;';
 overlay.innerHTML='<div class="wechat-save-bar127"><span>微信 / QQ 浏览器请长按下方图片保存到相册</span><button type="button" class="btn small" id="closeWechatSave127">关闭</button></div><div class="wechat-save-stage127"><img alt="'+esc(title)+'"></div>';
 const stage=overlay.querySelector('.wechat-save-stage127');
 overlay.querySelector('img').src=src;
 overlay.querySelector('#closeWechatSave127').onclick=()=>overlay.close();
 overlay.addEventListener('click',e=>{if(e.target===overlay||e.target===stage)overlay.close();});
 overlay.addEventListener('close',()=>{if(!overlay.open&&!(typeof DialogStack!=='undefined'&&DialogStack.isPromoting(overlay)))overlay.remove();});
 document.body.append(overlay);
 if(typeof DialogStack!=='undefined')DialogStack.open(overlay);
 else if(!overlay.open)overlay.showModal();
}
