// Annual report editor and its Canvas 2D drawing. Loaded on demand.
(function(){
'use strict';
const DRAFT_KEY='chuni-annual-report-draft:v1',SCHEMA=2;
// The report covers one year. 中二节奏2026 ended when the first X-VERSE songs went live in the CN catalog.
const YEAR='2026',CN2026_END=Date.parse('2026-09-10T00:00:00+08:00'),CN2026='中二节奏2026 结算',SITE='deepchuni.xyz';
// Chinese fonts come first: a Japanese font lacks simplified characters, and a line set in two fonts looks uneven.
// Hind has only two faces, 500 and 700, so the picture uses no other weight.
const FONT="'Hind', 'PingFang SC', 'Microsoft YaHei', 'HarmonyOS Sans SC', 'MiSans', 'Noto Sans CJK SC', 'Noto Sans SC', sans-serif";
// "scenic" themes show their key visual almost in full, behind thinner panels.
const THEMES={
 mate:{name:'MATE',mode:'light',bg:'art-mate',art:'art-mate-bubbles',logo:'art-mate-logo',base:['#ffefa2','#fff9d6','#ffebd2','#ffe4bc','#fff1aa'],card:'rgba(255,252,242,0.88)',ink:'#3a2008',muted:'#6e4517',label:'#9a3412',accent:'#ea580c',foil:'#d97706',third:'#e11d48'},
 xvx:{name:'X-VERSE-X',mode:'light',bg:'art-xvx',art:'art-xverse-rings',logo:'art-xvx-logo',base:['#cbf5ff','#e2f1ff','#ece4ff','#f9e2f8','#d6f4ff'],card:'rgba(255,255,255,0.86)',ink:'#1d1538',muted:'#4e4370',label:'#07566e',accent:'#0891b2',foil:'#7c3aed',third:'#ec4899'},
 luminous:{name:'LUMINOUS',mode:'light',bg:'art-luminous',art:'art-luminous-layer1',logo:'art-luminous-logo',base:['#e5f8ff','#f6f0ff','#ffe6f4','#f0ebff','#dcf6ff'],card:'rgba(255,255,255,0.86)',ink:'#171633',muted:'#514268',label:'#9d174d',accent:'#db2777',foil:'#0891b2',third:'#d97706'},
 sun:{name:'SUN',mode:'light',bg:'art-sun',art:'art-sun-layer1',logo:'art-sun-logo',base:['#c8ecff','#eaf8ff','#fff5d4','#ffe2b5','#d4f2ff'],card:'rgba(255,255,255,0.86)',ink:'#132645',muted:'#405370',label:'#075985',accent:'#0284c7',foil:'#ea580c',third:'#eab308'},
 new:{name:'NEW',mode:'light',scenic:true,bg:'art-new',art:'art-new-layer1',logo:'art-new-logo',base:['#daf7ff','#f1fcff','#fafdff','#f4ffea','#daf6ff'],card:'rgba(255,255,255,0.86)',ink:'#0c2238',muted:'#354e64',label:'#005a72',accent:'#0092b3',foil:'#7aa800',third:'#eab308'},
 paradiselost:{name:'PARADISE LOST',mode:'dark',bg:'art-paradiselost',art:'art-paradiselost-lines',logo:'art-paradiselost-logo',base:['#080d18','#10192b','#0d1522'],card:'rgba(15,23,38,0.84)',ink:'#f8fafc',muted:'#c6d2df',label:'#f5c451',accent:'#f5c451',foil:'#34d399',third:'#a4daec'},
 crystal:{name:'CRYSTAL',mode:'light',scenic:true,bg:'art-crystal',art:'art-crystal-layer1',logo:'art-crystal-logo',base:['#b7e9ff','#d6f4ff','#eef9ff','#e5e4ff','#cef7f3'],card:'rgba(255,255,255,0.86)',ink:'#102340',muted:'#254267',label:'#0b4f78',accent:'#0284c7',foil:'#8b5cf6',third:'#d946a6'},
 amazon:{name:'AMAZON',mode:'light',scenic:true,bg:'art-amazon',art:'art-amazon-layer2',logo:'art-amazon-logo',base:['#e6fdf3','#c8f6e2','#a2eccb','#e8fae8','#f6f9d2'],card:'rgba(255,255,253,0.87)',ink:'#0e2b20',muted:'#2d4a3d',label:'#065f46',accent:'#059669',foil:'#ca8a04',third:'#84cc16'},
 star:{name:'STAR',mode:'dark',bg:'art-star',art:'art-star-layer1',logo:'art-star-logo',base:['#0a1026','#151e42','#1d1844','#0c132d'],card:'rgba(16,24,50,0.84)',ink:'#f8fafc',muted:'#c9d3f0',label:'#fbbf24',accent:'#fbbf24',foil:'#38bdf8',third:'#a78bfa'},
 air:{name:'AIR',mode:'light',scenic:true,bg:'art-air',art:'art-air-layer2',logo:'art-air-logo',base:['#d8f3ff','#eefaff','#ffffff','#fdf2f8','#e0f5ff'],card:'rgba(255,255,255,0.86)',ink:'#0d2642',muted:'#2f475f',label:'#075985',accent:'#0284c7',foil:'#0ea5e9',third:'#ec4899'},
 origin:{name:'ORIGIN',mode:'dark',scenic:true,paper:'#1a0a12',bg:'art-origin',art:'art-origin-layer1',logo:'art-origin-logo',base:['#1f1708','#2a0d16','#220a1c','#160a14','#120810'],card:'rgba(24,11,22,0.86)',ink:'#fffaf0',muted:'#e0cfbe',label:'#facc15',accent:'#facc15',foil:'#f43f8e',third:'#f59e0b'}
};
const DIFFICULTIES=['BAS','ADV','EXP','MAS','ULT','WE'];
const DIFF_COLORS={BAS:'#00835b',ADV:'#a34f00',EXP:'#c30f35',MAS:'#7a2ad0',ULT:'#1c0c22',WE:'#5a35a8'};
const PLATES={
 rainbow:['虹','#9333ea','#ffb6d9','#ffe594','#a5f6ce','#9de5ff','#d4bbff','#ffbbde'],
 platina:['白金','#d4b970','#ffffff','#fffff4','#fff8d8','#ffeaa0','#fff3c0'],
 gold:['金','#b4690e','#fff994','#ffe45c','#ffc837','#ffe878','#f5b72e'],
 silver:['银','#0284c7','#ffffff','#bcebff','#f0faff','#8fd7fc','#dcf4ff','#ffffff'],
 copper:['铜','#9a3412','#ffe2c8','#ffb074','#ffd7b2','#f79c5e','#ffdec3'],
 normal:['普','#cbd5e1','#ffffff','#f4f7fb'],
 ultima:['ULTIMA','#2b242e','#ffffff','#fffef8','#f7eac0','#ead492']
};
// Silver to kiwami; a player without a board has nothing to show.
const hasBoard=v=>v!=='none'&&POSSESSION_BOARD_ORDER127.includes(v);
const plateStyle=v=>v==='platinum'?'platina':Object.hasOwn(PLATES,v)?v:'normal';
const SIZES={sheet:[1920,1080],poster:[1080,1920],card:[1080,1350]};
const LAYOUTS=[['sheet','横版','16:9'],['poster','长图','9:16'],['card','竖版','4:5']];
const TABS=[['content','内容'],['info','资料'],['style','外观'],['decor','贴纸']];
const CHARACTERS={'custom-penguin-244':'我的企鹅','mascot-0':'中二企鹅','mascot-4600':'小二企鹅','avatar-verse-x-god':'企鹅神','uni-character':'UNI',navi:'Navi'};
const PICKS=['最喜欢的角色','最喜欢的歌','最喜欢的谱师','明年想推的歌'],MAX_SLOTS=10,MAX_SPARE=20;
// Entries the scores can answer. They follow the profile until the player changes them.
const BEST={rating:'单曲 Rating 最高',sssp:'定数最高的 SSS+',aj:'定数最高的 AJ',ajc:'定数最高的 AJC',plays:'游玩次数最多',gain:'今年涨分最多'};
const TITLES=[...PICKS,'最喜欢的曲师',...Object.values(BEST),'推得最久的歌','最牛逼的分','最遗憾的分','想要 AJC 的歌','想要 AJ 的歌','想要 FC 的歌','想要 SSS+ 的歌','想要 SSS 的歌','最喜欢的谱面','最迷惑的谱面','最迷惑的歌','想要一直','一休尼','年度之最'];
const NOTES=['今年最大的成就','今年最大的遗憾','明年的目标','想说的话'];
const MAX_TILES=4,TILE_LABELS={op:'玩家 OP',sssp:'SSS+',aj:'AJ',ajc:'AJC',sss:'SSS',fc:'FC',played:'已游玩谱面',opGain:'今年 OP 增长',sync:'今年同步',days:'站内活跃',todo:'完成待打',daily:'每日小游戏',qq:'QQ 指令'};
const REGIONS={cn:'国服',jp:'日服',intl:'国际服'};
// A chart shows the profile's score until the player types another one (manual). pinned: the player chose this one of several equal charts.
// onlyIn: the catalog of the home page does not have the chart, only the one of this region.
const slotContent=()=>({caption:'',songId:'',origin:'',level:'',showScore:true,score:'',lamp:'',manual:false,pinned:false,onlyIn:'',avatarId:'',imageData:'',badge:'',note:'',scale:1,angle:0,dx:0,dy:0});
// The first pick follows the profile avatar until the player chooses something else.
const pickDefault=i=>({label:PICKS[i]||'',auto:i===0?'avatar':'',...slotContent()});
const slotFilled=v=>Boolean(v.caption.trim()||v.songId||v.avatarId||v.imageData);
// The line under an entry is the chart's score, or a remark when the entry has no score to show.
const scored=v=>Boolean(v.songId&&v.level);
const visibleSlots=s=>s.picks.filter(slotFilled).map(v=>scored(v)&&v.showScore?v:{...v,badge:v.note,onlyIn:''});
// Words and pictures can be placed freely inside their frame; dx and dy are parts of its width. Jackets always fill it.
const percent=v=>Math.round(v*100)+'%';
const ADJUST={scale:['大小',.3,3,.01,percent],angle:['旋转',-180,180,1,v=>Math.round(v)+'°'],dx:['左右',-1,1,.01,percent],dy:['上下',-1,1,.01,percent]};
const adjustable=v=>slotFilled(v)&&!v.songId;
const placement=v=>Object.fromEntries(Object.keys(ADJUST).map(k=>[k,v[k]]));
const followsScores=v=>Object.hasOwn(BEST,v.auto);
const bestKey=v=>followsScores(v)?v.auto:Object.keys(BEST).find(k=>BEST[k]===v.label.trim())||'';
const MAX_SCORE=1010000;
const scoreValue=v=>{const n=Number(String(v).normalize('NFKC').replace(/[,\s]/g,''));return Number.isInteger(n)&&n>0&&n<=MAX_SCORE?n:0;};
function manualBadge(v){const n=scoreValue(v.score);return [v.badge.split(' · ')[0],[n&&count(n),v.lamp].filter(Boolean).join(' ')].filter(Boolean).join(' · ');}
const tileFilled=v=>Boolean(v.value.trim());
const transform=()=>({x:.5,y:.5,angle:0,scale:1,opacity:1,flipX:false,depth:'front'});
const layerDefault=()=>({...transform(),kind:'character',value:'mascot-0',variant:'full',font:'sans',color:'',imageData:'',aspect:1});
const LAYER_SCALE=[.2,4];
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
const localImage=v=>typeof v==='string'&&/^data:image\/(png|jpeg|webp|gif);base64,/i.test(v)&&v.length<=1600000;
const validId=v=>typeof v==='string'&&/^[\w-]{1,100}$/.test(v);
function restoreLayer(raw){
 if(!raw||!['character','part','text','image'].includes(raw.kind))return null;
 const l=layerDefault();
 for(const k of ['kind','value','variant','font','color'])if(typeof raw[k]==='string')l[k]=raw[k].slice(0,300);
 if(l.kind==='character'&&!validId(l.value))return null;
 if(l.kind==='image'){if(!localImage(raw.imageData))return null;l.imageData=raw.imageData;}
 if(!/^#[0-9a-f]{6}$/i.test(l.color))l.color='';
 for(const [k,min,max] of [['scale',...LAYER_SCALE],['opacity',.2,1],['angle',-180,180],['x',-5,6],['y',-5,6],['aspect',.001,1000]])if(Number.isFinite(raw[k]))l[k]=clamp(raw[k],min,max);
 l.flipX=raw.flipX===true;l.depth=raw.depth==='back'?'back':'front';
 return l;
}
function resolveAnnualTrophyArt(trophy){
 if(!trophy)return '';
 const name=String(trophy.name||'');
 const rawId=Number(trophy.id);
 const list=typeof trophyData!=='undefined'&&Array.isArray(trophyData)?trophyData:[];
 const nk=name.normalize('NFKC').trim().toLowerCase();
 const ref=(Number.isSafeInteger(rawId)&&rawId>0&&list.find(x=>Number(x.id)===rawId))
  ||(nk&&list.find(x=>String(x?.name||'').normalize('NFKC').trim().toLowerCase()===nk))||null;
 if(trophy.art&&typeof themeURL==='function')return themeURL(trophy.art);
 if(ref?.art&&typeof themeURL==='function')return themeURL(ref.art);
 const tid=Number(ref?.id||trophy.id||0);
 const isImg=Boolean(trophy.art||ref?.art||trophy.color==='image'||ref?.color==='image'||/^(?:Spirit|Tribute|Legend)\s+of\s+/i.test(name));
 if(tid>0&&isImg)return '/game-art/trophy/'+tid;
 return '';
}
function defaultPlayerTrophy(){
 const player=playerWith(p=>p.trophy?.name?.trim())||current?.player,selected=current&&selectedTrophy109(trophyData,preferences(),player);
 const trophy=selected?.name?.trim()?selected:player?.trophy;
 if(!trophy?.name?.trim())return {text:'NEW COMER',style:'normal',art:''};
 return {text:trophy.name,style:plateStyle(typeof trophyColor==='function'?trophyColor(trophy):typeof resolveTrophyColor108==='function'?resolveTrophyColor108(trophy):trophy.color),art:resolveAnnualTrophyArt(trophy)};
}
function sanitizeSiteTrophyMeta(it){
 if(!it||typeof it!=='object'||!String(it.name||'').trim())return null;
 return {
  id:String(it.id||'').slice(0,120),
  name:String(it.name||'').trim().slice(0,120),
  description:String(it.description||'').slice(0,300),
  plateTone:it.plateTone?String(it.plateTone).slice(0,32):'',
  fxPreset:it.fxPreset?String(it.fxPreset).slice(0,32):'none',
  rarity:it.rarity?String(it.rarity).slice(0,32):'common',
  sourceTag:it.sourceTag?String(it.sourceTag).slice(0,48):'general',
  fxEnabled:it.fxEnabled!==false
 };
}
function resetTrophy(target){
 const {text,style,art}=defaultPlayerTrophy();
 Object.assign(target,{trophyText:text,trophyStyle:style,trophyArt:art||'',trophySiteItem:null,trophyMode:'owned'});
}
const RATINGS=['ratingNow','ratingStart','rating2026'];
// Whole numbers about the player, with the largest value that fits.
const NUMBERS={level:999,reborn:999,plays:9999999};
const wholeNumber=(key,v)=>{const n=Number(String(v??'').normalize('NFKC').replace(/[,\s]/g,'')||NaN);return Number.isInteger(n)&&n>=(key==='level'?0:1)&&n<=NUMBERS[key]?String(n):'';};
const ratingValue=v=>{const n=Number(String(v??'').normalize('NFKC').replace(',','.').trim());return n>0&&n<20?(Math.floor(n*100+1e-7)/100).toFixed(2):'';};
function defaults(){
 const art=document.body.dataset.artTheme;
 const hidden=typeof leaderboardPreferences==='function'?leaderboardPreferences(siteUser?.preferences):{};
 return {schema:SCHEMA,edited:[],theme:Object.hasOwn(THEMES,art)?art:'xvx',layout:'sheet',title:YEAR+' 中二年度报告',
  bgOpacity:.36,showAvatar:true,showLevel:!hidden.hideLevel,showClass:true,showBoard:!hidden.hideBoard,showRating:true,
  playerName:'',playerMeta:'',level:'',reborn:'',plays:'',emblem:'',board:'',avatarData:'',avatarId:'',avatarUrl:'',
  trophyMode:'owned',trophyText:'',trophyStyle:'normal',trophyArt:'',trophySiteItem:null,
  ratingStart:'',rating2026:'',ratingNow:'',trend:[],monthsOff:[],
  tiles:[],picks:PICKS.map((_,i)=>pickDefault(i)),off:['plays'],spare:[],sourcesOff:[],owner:'',notes:NOTES.map(title=>({title,text:''})),layers:[]};
}
// Drafts saved before schema 2 kept separate fields for each layout. Everything the
// player typed moves into the shared fields; generated values are read again instead.
function migrate(raw){
 const str=k=>typeof raw[k]==='string'?raw[k].trim():'';
 if(str('playerName')==='星野 · 示例玩家'&&str('answer6').startsWith('谢谢每一位给我让位'))return {};
 const list=k=>Array.isArray(raw[k])?raw[k].filter(v=>v&&typeof v==='object').map(v=>Object.fromEntries(Object.entries(v).map(([key,value])=>[key,value??'']))):[];
 const manual=raw.source==='玩家自填',named=str('playerName')&&str('playerName')!=='我的 CHUNITHM'&&raw.source!=='演示档案填充',out={edited:[]};
 for(const k of ['theme','layout','bgOpacity','showAvatar','layers'])if(raw[k]!==undefined)out[k]=raw[k];
 const keep=(k,v)=>{if(v){out[k]=v;out.edited.push(k);}};
 if(!/^\d{4}中二结算报告吧！$/.test(str('title')))keep('title',str('title'));
 if(named&&(manual||str('playerName')!==profilePlayerName()))keep('playerName',str('playerName'));
 keep('avatarData',str('avatarData'));
 if(raw.trophyMode==='custom'){keep('trophyText',str('trophyText'));out.trophyMode='custom';out.trophyStyle=raw.trophyStyle;}
 else if(named&&!['NEW COMER','每一次出勤，都值得被记住',defaultPlayerTrophy().text].includes(str('trophyText'))){
  keep('trophyText',str('trophyText'));out.trophyStyle=raw.trophyStyle;out.trophyArt=str('trophyArt')||resolveAnnualTrophyArt({name:str('trophyText')});
 }
 const keyword=str('keyword')==='我的年度关键词'?'':str('keyword');
 const meta=/当前档案成绩|非真实年度统计/.test(str('playerMeta'))?'':str('playerMeta');
 out.playerMeta=[meta,keyword,str('tags')].filter(Boolean).join(' · ');
 const oldTitles=['今年最大的成就是什么？','今年最大的遗憾是什么？','给明年的自己定个小目标吧！','感谢填表！这里是Free Talk环节！'];
 out.notes=NOTES.map((title,i)=>({title:str('q'+(i+3))&&str('q'+(i+3))!==oldTitles[i]?str('q'+(i+3)):title,text:str('answer'+(i+3))}));
 if(out.notes[0].text.startsWith('档案高光 · '))out.notes[0].text='';
 const append=(i,...lines)=>{out.notes[i].text=[out.notes[i].text,...lines].filter(Boolean).join('\n');};
 append(0,/^(年初|当前|峰值) /.test(str('answer1'))?'':str('answer1'),...list('milestones').filter(m=>m.text).map(m=>[m.date,m.text].filter(Boolean).join(' ')),
  ...list('songs').filter(v=>v.note).map(v=>(v.title?`《${v.title}》`:'')+v.note));
 append(2,str('nextGoal'));
 append(3,str('summaryText')==='写下属于你的这一年。'?'':str('summaryText'),str('thanks')&&'感谢：'+str('thanks'));
 const slots=list('top10').map(v=>({...slotContent(),...v,auto:''})).filter(slotFilled);
 for(const v of slots)if(v.badge==='候选 · 次数待填')v.badge='';
 if(raw.layout!=='sheet')for(const v of list('songs'))if(v.title&&!slots.some(slot=>slot.songId&&slot.songId===v.songId))
  slots.push({...slotContent(),label:String(v.role||''),caption:v.title,songId:String(v.songId||''),badge:[v.levelConst,v.score,v.lamp].filter(Boolean).join(' '),auto:''});
 // A song that carried a score reads it from the profile from now on.
 for(const v of slots){const diff=DIFFICULTIES.indexOf(String(v.badge||'').split(' ')[0]);if(v.songId&&diff>=0)v.level=String(diff);else {v.note=v.badge;v.badge='';}}
 const used=new Set(slots.map(v=>v.label));
 out.picks=[...slots,...PICKS.map((_,i)=>pickDefault(i)).filter(v=>!used.has(v.label))].slice(0,MAX_SLOTS);
 const generated=['玩家 OP','年度活跃','站内活跃','已游玩谱面','高光达成'];
 const tiles=list('tiles').filter(v=>v.value&&v.value!=='—'&&!generated.includes(v.label)).map(v=>({...v,auto:Object.keys(TILE_LABELS).find(k=>TILE_LABELS[k]===v.label)||''}));
 // A draft filled from the profile keeps the numbers that differ from what was filled in. The old year-end field was
 // filled with the Rating of that day, so without that record it is left empty instead of passing for the 2026 result.
 const journey=raw.annualSummary?.ratingJourney||{},differs=(value,filled)=>value&&(manual||value!==ratingValue(Number(filled).toFixed(2)));
 const start=ratingValue(str('ratingStart')),end=ratingValue(str('ratingEnd'));
 if(differs(start,journey.start))keep('ratingStart',start);
 if(manual||journey.current!=null&&differs(end,journey.current))keep('rating2026',end);
 if(tiles.length){out.tiles=tiles;out.edited.push('tiles');}
 return out;
}
function normalize(input){
 const base=defaults();if(!input||typeof input!=='object'||Array.isArray(input))return base;
 const raw=input.schema===SCHEMA?input:migrate(input);
 for(const key of Object.keys(base)){
  if(typeof base[key]==='string'&&typeof raw[key]==='string')base[key]=raw[key].slice(0,/^avatar/.test(key)?1600000:300);
  if(typeof base[key]==='boolean'&&typeof raw[key]==='boolean')base[key]=raw[key];
 }
 if(!Object.hasOwn(THEMES,base.theme))base.theme='xvx';
 if(!Object.hasOwn(SIZES,base.layout))base.layout='sheet';
 if(Array.isArray(raw.edited))base.edited=raw.edited.filter(k=>typeof k==='string').slice(0,40);
 if(Number.isFinite(raw.bgOpacity))base.bgOpacity=clamp(raw.bgOpacity,0,1);
 if(Array.isArray(raw.off))base.off=raw.off.filter(k=>Object.hasOwn(BEST,k));
 if(Array.isArray(raw.monthsOff))base.monthsOff=[...new Set(raw.monthsOff)].filter(m=>Number.isInteger(m)&&m>=0&&m<=12);
 if(Array.isArray(raw.sourcesOff))base.sourcesOff=raw.sourcesOff.filter(id=>typeof id==='string').slice(0,40);
 const records=(list,template,limit)=>(Array.isArray(list)?list:[]).slice(0,limit).map((v,i)=>{
  const item=template(i);
  for(const k of Object.keys(item))if(typeof item[k]==='boolean'){if(typeof v?.[k]==='boolean')item[k]=v[k];}
  else if(typeof item[k]==='number'){if(Number.isFinite(v?.[k]))item[k]=clamp(v[k],ADJUST[k][1],ADJUST[k][2]);}else if(typeof v?.[k]==='string')item[k]=v[k].slice(0,k==='imageData'?1600000:k==='text'?2000:300);
  return item;
 });
 base.tiles=records(raw.tiles,()=>({auto:'',label:'',value:'',caption:''}),MAX_TILES);
 const picks=records(raw.picks,pickDefault,MAX_SLOTS),notes=records(raw.notes,i=>({title:NOTES[i],text:''}),NOTES.length);
 if(Array.isArray(raw.picks))base.picks=picks;
 base.spare=records(raw.spare,()=>({label:'',auto:'',...slotContent()}),MAX_SPARE);
 base.notes=base.notes.map((v,i)=>notes[i]||v);
 for(const slot of [...base.picks,...base.spare]){
  if(!localImage(slot.imageData))slot.imageData='';
  if(!validId(slot.avatarId))slot.avatarId='';
 }
 base.layers=Array.isArray(raw.layers)?raw.layers.map(restoreLayer).filter(Boolean):[];
 base.trophyMode=raw.trophyMode==='custom'?'custom':'owned';
 base.trophyStyle=plateStyle(base.trophyStyle);
 base.trophySiteItem=sanitizeSiteTrophyMeta(raw.trophySiteItem);
 if(!hasBoard(base.board))base.board='';
 // Only local uploads and same-origin assets are allowed, never remote tracking URLs.
 if(!/^\/(theme|game-art\/trophy|api\/collectibles\/asset)\//.test(base.trophyArt))base.trophyArt='';
 if(!localImage(base.avatarData))base.avatarData='';
 if(!validId(base.avatarId))base.avatarId='';
 if(!localImage(base.avatarUrl)&&!/^\/(theme|game-art)\//.test(base.avatarUrl))base.avatarUrl='';
 return base;
}
let draft,dialog,canvas,scene,timer;
let activeTab='content',renderSerial=0,pendingRender=Promise.resolve(),refreshSerial=0;
let selected=-1,slotIndex=-1,moreTitles=false,category='notes',drag=null,summary=null,history=null,growth=null,rises=null,yearPlays=new Map(),found={},profileRating='',profileNumbers={};
const images=new Map(),missing=new Set(),records=new Map(),asked=new Map(),rowSets=new WeakMap(),siteTrophiesByName=new Map();
const copyDraft=source=>({...source,trophySiteItem:source.trophySiteItem?{...source.trophySiteItem}:null,...Object.fromEntries(['tiles','picks','notes','layers'].map(key=>[key,source[key].map(item=>({...item}))]))});
const html=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function status(message){if(dialog)dialog.querySelector('.ar-status').textContent=message;}
let stored=true;
function persist(){try{localStorage.setItem(DRAFT_KEY,JSON.stringify(draft));stored=true;}catch{stored=false;status('浏览器存储已满，修改无法自动保存，请尽快保存图片');}}
const isEdited=key=>draft.edited.includes(key);
const markEdited=key=>{if(!isEdited(key))draft.edited.push(key);};
function valueAt(path){return path.split('.').reduce((a,k)=>a?.[k],draft);}
function setAt(path,value){const keys=path.split('.');const last=keys.pop();keys.reduce((a,k)=>a[k],draft)[last]=value;}

// Profile data. The player and the numbers are counted from the charts and scores the home page uses: the region of the
// profile, its constants, and the sources put together by the chosen strategy. 年度之最 has a range of its own, see bestRows.
function profileRows(){
 const all=typeof profileScopedRows==='function'&&profileScopedRows()||(typeof rows!=='undefined'&&libraryRegion==='cn'?rows:[]);
 if(!rowSets.has(all))rowSets.set(all,all.filter(r=>!r.unmatched));
 return rowSets.get(all);
}
// Every source bound to the account, its own first, whatever the home page merges.
function boundSources(){
 if(!siteUser||!Array.isArray(cloudSources)||!current?.sourceId)return [];
 const own=s=>String(s.id)===String(current?.sourceId);
 return [...cloudSources.filter(own),...cloudSources.filter(s=>!own(s))];
}
// How often each chart was played this year, once a file tells. The server counts what the sources of one server have in
// common once; until it did, the highest count of them is shown. Another server adds to them.
const playsKey=ids=>'plays:'+[...ids].sort();
function yearPlaysOf(chosen,saved){
 const total=new Map(),servers=new Map();
 if(!chosen.some(s=>saved[s.id]?.imported))return total;
 for(const s of chosen){
  const server=s.source.server||s.id;
  (servers.get(server)||servers.set(server,[]).get(server)).push(s.id);
 }
 for(const [server,ids] of servers){
  const most=new Map(),together=saved[playsKey(ids)];
  for(const [id,level,n] of together||ids.flatMap(id=>saved[id]?.plays||[]))most.set(id+':'+level,Math.max(n,most.get(id+':'+level)||0));
  servers.set(server,most);
 }
 for(const most of servers.values())for(const [chart,n] of most)total.set(chart,(total.get(chart)||0)+n);
 return total;
}
function scoreSource(){
 const {strategy,merged,held:copies,failed,fetching,stampOf,nameOf}=window.scoreSources();
 const read=s=>{
  const id=String(s.id),own=id===String(current?.sourceId),held=copies.get(id),data=id==='manual'?{scores:manualScoresIn()}:own?current:held?.data,name=nameOf(s);
  const state=id==='manual'||own||held?.stamp===stampOf(s)?'ready':failed.has(id)&&!fetching.has(id)?'failed':'loading';
  const catalog=s.jsonCatalog||data?.jsonCatalog||data?.meta?.jsonCatalog,twin=cloudSources.filter(v=>v.provider===s.provider).length>1&&s.player?.name;
  return {id,source:s,name:name+(twin?`（${twin}）`:''),provider:s.provider,mode:s.mode,state,player:data?.player,scores:data?.scores,
   region:catalog?parseLibraryRegion164(catalog).base:['rinnet','shironet','munet'].includes(s.provider)?'jp':'cn'};
 },list=merged.map(read),all=boundSources().map(read),on=all.filter(s=>!draft?.sourcesOff.includes(s.id));
 // Ratings, levels and records of another region are on another scale, so only those of the same one fill in.
 // The profile belongs to the first bound source in the order; manual scores can lead the order without owning it.
 // `chosen` are the sources of 年度之最: all of them, except those the player left out.
 const profile=list.find(s=>s.id!=='manual')||list[0];
 return {strategy:list.length>1?strategy:'single',list,same:profile?list.filter(s=>s.region===profile.region):[],all,chosen:on.length?on:all};
}
const STRATEGIES={single:'单源',best:'最优',primary_fill:'补全'};
function sourceLabel(){
 const {strategy,list}=scoreSource(),own=list.find(s=>s.id!=='manual')||list[0],others=own?list.filter(s=>s!==own):[];
 if(!own)return current?.demo||!siteUser?'演示档案':'本地档案';
 return [own.name,STRATEGIES[strategy]+(others.length?`（含${others.map(s=>s.name).join('、')}）`:'')].filter(Boolean).join(' · ');
}
const catalogLabel=()=>regionDisplayLabel164(libraryRegion)+' '+versionLabel(CONSTANT_VERSIONS.find(v=>v.version===Number(constantVersion)));
const rangeLabel=()=>sourceLabel()+' · '+catalogLabel();
// 年度之最 takes the best score of every chart from the chosen sources. Charts the catalog of the home page does not have
// come from the catalog of the region they were played in.
const catalogKey=base=>composeLibraryRegion164(base,parseLibraryRegion164(libraryRegion).includeDeleted);
const catalogOf=base=>base==='jp'?allSongs:queryCatalogCache.get(catalogKey(base)+':'+defaultConstantVersion(base));
const loadCatalogOf=base=>base==='jp'?loadAllSongs():fetchQueryCatalog(catalogKey(base),defaultConstantVersion(base)).catch(()=>{});
const awayRegions=()=>[...new Set(scoreSource().chosen.map(s=>s.region))].filter(base=>base!==parseLibraryRegion164(libraryRegion).base);
const rangeReady=()=>scoreSource().chosen.every(s=>s.state==='ready')&&awayRegions().every(catalogOf);
// The best of the chosen sources for every chart. `at(sourceId,scores)` replaces what each of them holds.
function bestScores(chosen,at){
 const entries=window.scoreSources().entries(chosen.map(s=>s.source),current,current.scores||[],at),merged=entries.length>1?mergeMultiSourceScores(entries[0],entries.slice(1),'best'):entries[0]?.scores||[];
 return merged;
}
let lastBest={key:[]};
const sameKey=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
function bestRows(){
 const home=profileRows(),{chosen}=scoreSource();
 if(!chosen.length||typeof profileScopedRows!=='function'||!profileScopedRows())return home;
 const key=[home,chosen.map(s=>s.id).join(),...chosen.map(s=>s.scores),...awayRegions().map(catalogOf)];
 if(!sameKey(key,lastBest.key))lastBest={key,rows:rangeRows(bestScores(chosen))};
 return lastBest.rows;
}
function rangeRows(scores){
 const rowsIn=(charts,c)=>rowsForCharts(charts,scores,preferences(),c.meta.version,c),keyOf=r=>r.id+':'+r.level_index;
 const all=rowsIn(chartsForCatalog(queryCatalog),queryCatalog).filter(r=>!r.unmatched),known=new Set(all.map(keyOf)),held=new Set(scores.filter(r=>Number.isFinite(r.score)).map(keyOf));
 const {includeDeleted}=parseLibraryRegion164(libraryRegion);
 for(const base of awayRegions()){
  const c=catalogOf(base);if(!c)continue;
  const charts=chartsForCatalog(c).filter(r=>r.level_index<5&&held.has(keyOf(r))&&!known.has(keyOf(r))&&(includeDeleted||!r.deleted));
  for(const r of rowsIn(charts,c))if(r.level_index<5){known.add(keyOf(r));all.push({...r,onlyIn:base});}
 }
 return all;
}
// The player of the current source, or of the first merged one that knows what `has` asks for.
const playerWith=has=>[current?.player,...scoreSource().same.map(s=>s.player)].find(p=>p&&has(p));
function lampFor(row){const fc=String(row?.full_combo||'').toLowerCase();return row?.score===1010000||fc==='alljusticecritical'?'AJC':fc==='alljustice'?'AJ':fc==='fullcombo'?'FC':'';}
const isAj=row=>['AJ','AJC'].includes(lampFor(row));
const count=n=>Number(n).toLocaleString('en-US');
const chartName=row=>[DIFFICULTIES[row.level_index??3]||'MAS',row.constant??row.level].filter(v=>v!=null&&v!=='').join(' ');
const hasScore=row=>row.played!==false&&Number.isFinite(row.score);
function songSlot(row,detail){
 const score=hasScore(row)?[count(row.score),lampFor(row)].filter(Boolean).join(' '):'';
 return {songId:String(row.id??''),origin:String(row.origin??''),level:String(row.level_index??3),caption:row.title||row.name||'',badge:[chartName(row),detail??score].filter(Boolean).join(' · '),
  score:hasScore(row)?String(row.score):'',lamp:hasScore(row)?lampFor(row):'',onlyIn:row.onlyIn||''};
}
const rowOf=v=>v.songId&&v.level?bestRows().find(r=>String(r.id)===v.songId&&String(r.level_index)===v.level):null;
function readScore(v){
 const row=rowOf(v);if(!row)return v;
 const {badge,score,lamp,onlyIn}=songSlot(row);
 return v.manual?{...v,badge:manualBadge({...v,badge}),onlyIn}:{...v,badge,score,lamp,onlyIn};
}
const headURL=pref=>typeof avatarHeadURL==='function'?avatarHeadURL(pref):'';
const avatarURL=s=>s.avatarData||(s.avatarId?headURL({avatar:s.avatarId}):s.avatarUrl);
const characterURL=id=>id==='custom-penguin-244'?(window.getPenguinPreviewDataUrl244?.()||themeURL('mascot-0')):themeURL(id);
const characterName=id=>Object.hasOwn(CHARACTERS,id)?CHARACTERS[id]:avatarLibraryName(id);
const slotURL=v=>v.imageData||(v.avatarId?characterURL(v.avatarId):v.songId&&/^\d+$/.test(v.origin||v.songId)?'/jacket/'+(v.origin||v.songId):'');
// WORLD'S END has no constant and is left out, as on the home page.
const playedRows=(from=profileRows())=>from.filter(r=>r.played&&r.level_index<5&&Number.isFinite(r.score));
const FIRST_DAY=Date.parse(YEAR+'-01-01T00:00:00+08:00');
const dayOf=time=>{const d=new Date(time+288e5);return `${d.getUTCMonth()+1} 月 ${d.getUTCDate()} 日`;};
// Says from when on something was recorded, unless that is the whole year.
const recordedFrom=time=>time>FIRST_DAY?`自 ${dayOf(time)}起`:'今年以来';
function tileFor(key,played=playedRows()){
 const number=(n,unit='')=>Number(n)>0?count(n)+unit:'',s=summary||{};
 const op=key==='op'?profileScopedMetrics()?.op:null;
 const found={
  op:()=>op?.op>0?[op.op.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}),op.pct!=null?op.pct.toFixed(2)+'%':'']:null,
  sssp:()=>[number(played.filter(r=>r.score>=1009000).length),'共 '+count(played.length)+' 张谱面'],
  aj:()=>[number(played.filter(isAj).length),'含 AJC'],
  ajc:()=>[number(played.filter(r=>lampFor(r)==='AJC').length),'理论值'],
  sss:()=>[number(played.filter(r=>r.score>=1007500).length),'含 SSS+'],
  fc:()=>[number(played.filter(lampFor).length),'含 AJ'],
  played:()=>[number(played.length),'累计'],
  opGain:()=>growth?.op>0?['+'+growth.op.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}),recordedFrom(growth.since)]:null,
  sync:()=>[number(s.syncStats?.totalSnapshots,' 次'),s.firstAt?recordedFrom(s.firstAt*1000):''],
  days:()=>[number(s.activeDays,' 天'),s.longestStreak?'最长连续 '+s.longestStreak+' 天':''],
  todo:()=>[number(s.todosCompleted,' 张'),''],
  daily:()=>[number(s.minigames?.dailyPlays,' 次'),'获胜 '+count(s.minigames?.dailyWins||0)+' 次'],
  qq:()=>[number(s.qqTotalCommands,' 次'),'']
 }[key]?.();
 return found?.[0]?{auto:key,label:TILE_LABELS[key],value:found[0],caption:found[1]}:null;
}
function profileCharacter(){
 const pref=preferences(),id=pref.avatar||'mascot-0';
 return localImage(pref.avatarData)&&pref.avatar!=='custom-penguin-244'?{imageData:pref.avatarData,caption:'我的头像'}:{avatarId:id,caption:characterName(id)};
}
// LXNS keeps the Rating of every upload. Only points before the version change count as 中二节奏2026.
function ratingHistory(list=history,until=CN2026_END){
 const points=(list||[]).filter(p=>p.time<until),months=new Map(),first=FIRST_DAY;
 const month=p=>new Date(p.time+288e5).getUTCMonth()+1,inYear=points.filter(p=>p.time>=first);
 for(const p of inYear)months.set(month(p),Math.max(p.value,months.get(month(p))||0));
 const january=inYear.find(p=>month(p)===1);
 return {start:(january||points.filter(p=>p.time<first).at(-1))?.value,end:inYear.at(-1)?.value,months:[...months]};
}
// Cut off after two digits, as in the game.
const cutRating=value=>Math.floor(value*100+1e-7)/100;
// The year out of the records of 成长记录, newest first. Each counts by the version of its day, so an update is no gain.
function yearOf(list){
 const year=list.filter(p=>p.time>=FIRST_DAY).reverse(),charts=new Map();
 for(const p of year)for(const {id,level_index,before,after} of p.changes){const k=id+':'+level_index;charts.set(k,[charts.has(k)?charts.get(k)[0]:before,after]);}
 return {points:list.filter(p=>p.rating>0).map(p=>({time:p.time,value:cutRating(p.rating)})).reverse(),since:Math.max(FIRST_DAY,list.at(-1).time),
  op:year.reduce((n,p)=>p.prev?n+p.op-p.prev.op:n,0),gains:new Map([...charts].flatMap(([k,[from,to]])=>from>0&&to>from?[[k,to-from]]:[]))};
}
// Where 成长记录 works a line out, because of several sources or an imported history, the report shows the same, for the home page and for the range of 年度之最.
async function readLines(saved,chosen,alive){
 await window.ensureChunk198('insights198');
 const Combined=window.DeepChuniGrowthCombined,own=Combined.home();if(!own)return;
 const {points=[],history={}}=await ask('/api/sources/'+encodeURIComponent(own.ids[0])+'/growth?kind=snapshots&limit=200&digest=1&changes=1');
 const list=chosen.map(s=>s.source),ids=list.map(s=>s.id),bound=ids.filter(id=>id!=='manual');
 const range={...own,id:'range',list,enabled:ids,ids:bound,mode:'best'},same=own.enabled.join()===ids.join()&&(own.mode==='best'||ids.length<2);
 const work=async plan=>{const found=bound.length&&(plan.list.length>1||Combined.dated(plan,history))?await Combined.build(points,plan,alive,history):null;return found?.length?yearOf(found):null;};
 const line=await work(own),best=same?line:await work(range);
 if(alive())Object.assign(saved,{line,best});
}
// Rating by month. The curve follows the current source: 落雪 has its own history of 中二节奏2026, which 补全 only uses
// for the months another source did not record. 最优 takes the best of the merged ones.
function monthlyRatings(official,saved){
 const {line,...synced}=saved;
 if(line){
  // Only the latest syncs are kept one by one. What was noted of the months before them still counts, if by the same version.
  const months=ratingHistory(line.points,Infinity).months,first=Math.min(13,...months.map(v=>v[0]));
  const noted=Number(constantVersion)===defaultConstantVersion(parseLibraryRegion164(libraryRegion).base)?monthlyRatings(official,synced):official;
  return [...new Map([...noted.filter(v=>v[0]<first||official.some(o=>o[0]===v[0])),...months])].sort((a,b)=>a[0]-b[0]);
 }
 const {strategy,same}=scoreSource(),recorded=new Map(),best=(m,v)=>recorded.set(m,Math.max(v,recorded.get(m)||0));
 for(const s of strategy==='best'?same:same.slice(0,1)){
  const {record,older}=saved[s.id]||{};
  // An imported file is rated by the 日服 catalog, whatever region it was read for.
  for(const from of [record,older])if(from&&(from.region??s.region)===s.region)for(const [m,v] of Object.entries(from.rating))best(Number(m),v);
 }
 if(strategy==='best')for(const [m,v] of official)best(m,v);
 const history=new Map(official),order=same[0]?.provider==='lxns'&&strategy!=='best'?[recorded,history]:[history,recorded];
 return [...new Map(order.flatMap(v=>[...v]))].sort((a,b)=>a[0]-b[0]);
}
// What changed since the records of this year start: for the profile as the home page puts it together, and for the range
// of 年度之最. Each source has its own start. What it held by then was reached at an unknown time and is not growth, so
// the year is measured in stretches from one start to the next, each with the sources known in it. Plays that reached
// two of them count once, and only charts of the profile or the range can appear.
const lastGrowth={};
const homeGrowth=saved=>yearGrowth('home',scoreSource().list.filter(s=>s.id!=='manual'),typeof profileScopedRows==='function'&&profileScopedRows(),saved,
 at=>rowsForCharts(chartsForCatalog(queryCatalog),effectiveScores(current.scores||[],current,at),preferences(),queryCatalog.meta.version,queryCatalog));
function rangeGrowth(saved){
 const {chosen}=scoreSource();
 return rangeReady()?yearGrowth('range',chosen,typeof profileScopedRows==='function'&&profileScopedRows()&&bestRows(),saved,at=>rangeRows(bestScores(chosen,at))):null;
}
function yearGrowth(name,list,charts,saved,rowsWith){
 const held=list.map(s=>saved[s.id]),key=[charts,...held];
 if(!charts||!list.length||list.some(s=>s.state!=='ready')||held.some(v=>v===undefined))return null;
 if(!sameKey(key,lastGrowth[name]?.key||[]))lastGrowth[name]={key,value:measureGrowth(list,held,rowsWith)};
 return lastGrowth[name].value;
}
function measureGrowth(list,held,rowsWith){
 const older=list.length===1&&held[0].older,known=new Map(list.map((s,i)=>[s.id,held[i].record&&{since:held[i].record.since,scores:new Map(held[i].record.scores.map(c=>[c[0]+':'+c[1],c]))}]));
 const starts=[...new Set(held.flatMap(v=>v.record?[v.record.since]:[]))].sort((a,b)=>a-b),gains=new Map();
 if(!starts.length&&!older)return null;
 // The profile at one moment, from the sources whose record had started by `from`.
 const profileAt=(from,time)=>{
  const at=(source,own)=>{
   const id=String(source);
   // A source without a record was not synced this year and held the same all along.
   const record=known.get(id);if(!record)return own;if(record.since>from)return [];
   const changed=new Map(record.scores),out=[],put=(r,[,,score,mark,steps])=>{const last=steps.findLast(v=>v[0]<=time)||[0,score,mark];if(last[1]!=null)out.push({...r,score:last[1],full_combo:last[2]});};
   for(const r of own){const k=r.id+':'+r.level_index,c=changed.get(k);if(c)put(r,c);else out.push(r);changed.delete(k);}
   for(const c of changed.values())put({id:c[0],level_index:c[1]},c);
   return out;
  };
  return rowsWith(at);
 };
 let op=0;
 starts.forEach((from,i)=>{
  const before=profileAt(from,from),after=profileAt(from,starts[i+1]??Infinity),first=new Map(before.map(r=>[r.id+':'+r.level_index,r.score]));
  op+=calculateOP(after,true).op-calculateOP(before,true).op;
  for(const r of after){const k=r.id+':'+r.level_index,score=first.get(k);if(Number.isFinite(score)&&Number.isFinite(r.score)&&r.score!==score)gains.set(k,(gains.get(k)||0)+r.score-score);}
 });
 if(!older)return {op,since:starts[0],gains};
 // The account's record reaches further back. It kept only its biggest rises, so the later ones above still count.
 const rises=new Map();
 for(const [id,diff,from,to] of older.gains){const k=id+':'+diff,v=rises.get(k)||[from,to];rises.set(k,[Math.min(v[0],from),Math.max(v[1],to)]);}
 for(const [k,[from,to]] of rises)gains.set(k,Math.max(to-from,gains.get(k)||0));
 return {op:older.opGain,since:older.since,gains};
}
function slotsFor(played){
 const charts=played.filter(r=>r.level_index!==5&&Number.isFinite(r.constant)),used=new Set(),out={};
 const byScore=(a,b)=>b.score-a.score;
 const take=(key,list,detail)=>{
  if(!list.length)return;
  // Several charts can qualify. The one the player chose stays; otherwise prefer the one already shown here, then a song that no other entry shows.
  const own=draft.picks.find(v=>v.auto===key),shown=r=>own&&String(r.id)===own.songId&&String(r.level_index)===own.level;
  const fresh=list.filter(r=>!used.has(r.id)),chosen=own?.pinned&&list.find(shown),row=chosen||fresh.find(shown)||fresh[0]||list[0];
  out[key]={repeated:!fresh.length,slot:{...songSlot(row,detail?.(row)),pinned:Boolean(chosen)},options:list.map(r=>songSlot(r,detail?.(r)))};
  if(!draft.off.includes(key))used.add(row.id);
 };
 const best=[...charts].sort((a,b)=>(b.rating||0)-(a.rating||0)||byScore(a,b));
 take('rating',best.filter(r=>r.rating===best[0].rating));
 const hardest=(key,match)=>{
  const list=charts.filter(match),top=Math.max(...list.map(r=>r.constant));
  take(key,list.filter(r=>r.constant===top).sort(byScore));
 };
 hardest('sssp',r=>r.score>=1009000);hardest('aj',isAj);hardest('ajc',r=>lampFor(r)==='AJC');
 const {chosen}=scoreSource(),counts=new Map();
 for(const s of chosen.length?chosen:[current])for(const r of s?.scores||[]){const k=r.id+':'+r.level_index;counts.set(k,Math.max(counts.get(k)||0,Number(r.play_count??r.playCount)||0));}
 const plays=r=>counts.get(r.id+':'+r.level_index)||Number(r.play_count??r.playCount)||0;
 const most=charts.filter(plays).sort((a,b)=>plays(b)-plays(a)||byScore(a,b));
 // An imported history knows this year by itself; the sources only count since the account began.
 const thisYear=r=>yearPlays.get(r.id+':'+r.level_index)||0,often=Math.max(0,...charts.map(thisYear));
 if(often)take('plays',charts.filter(r=>thisYear(r)===often).sort(byScore),()=>'今年 '+often+' 次');
 else take('plays',most.filter(r=>plays(r)===plays(most[0])),r=>'累计 '+plays(r)+' 次');
 const gained=r=>rises?.gains.get(r.id+':'+r.level_index)||0,rise=Math.max(0,...charts.map(gained));
 if(rise)take('gain',charts.filter(r=>gained(r)===rise).sort(byScore),()=>'+'+count(rise)+' 分'+(rises.since>FIRST_DAY?`（${dayOf(rises.since)}起）`:''));
 return out;
}
// While a source or a catalog of the range is missing, what this player had before is not given up.
const waitsForRange=()=>draft.owner===String(siteUser?.id||'')&&!rangeReady();
function readPick(v){
 if(v.auto==='avatar')return {...v,...slotContent(),...placement(v),...profileCharacter()};
 if(followsScores(v))return found[v.auto]&&!(v.songId&&waitsForRange())?{...v,...slotContent(),...found[v.auto].slot,showScore:v.showScore}:v;
 return readScore(v);
}
// The report can be refreshed while it is still being read. One request at a time answers both, since 落雪 refuses a second.
function ask(url){
 if(!asked.has(url))asked.set(url,api(url).finally(()=>asked.delete(url)));
 return asked.get(url);
}
// Reads everything derived from the profile again, leaving alone whatever the player changed.
// settled: everything about this year was read. last: nothing more is on its way.
function applyProfile(settled,last,saved){
 const set=(key,value)=>{if(!isEdited(key))draft[key]=value??'';};
 const player=current?.player||{},metrics=typeof profileScopedMetrics==='function'?profileScopedMetrics():null,played=playedRows();
 const worn=preferences();
 set('playerName',profilePlayerName());draft.avatarUrl=headURL(worn);draft.board=hasBoard(worn.board)?worn.board:'';
 // What the current source does not say comes from the ones merged with it. Stars belong to the level they were read with.
 const levelled=playerWith(p=>p.level!=null)||player,level=levelled.level==null?NaN:Number(levelled.level),reborn=Number(levelled.reborn_count);
 profileNumbers={level:Number.isInteger(level)&&level>=0?String(level):'',reborn:reborn>0?String(reborn):'',plays:wholeNumber('plays',playerWith(p=>p.total_play_count>0)?.total_play_count)};
 for(const key of Object.keys(NUMBERS))set(key,profileNumbers[key]);
 const emblemOf=p=>{const e=typeof playerClassEmblem120==='function'?playerClassEmblem120(p,preferences()):null;return e&&(e.base||e.medal)?e:null;},emblem=emblemOf(playerWith(emblemOf));
 draft.emblem=emblem&&(emblem.base||emblem.medal)?(emblem.base||0)+'-'+(emblem.medal||0):'';
 if(!isEdited('trophyText'))resetTrophy(draft);
 const fixed=v=>v!=null&&Number.isFinite(Number(v))?Number(v).toFixed(2):'',value=metrics?.rating?.value;
 const past=ratingHistory(),line=saved.line;
 if(line){past.start=ratingHistory(line.points,Infinity).start??past.start;if(parseLibraryRegion164(libraryRegion).base==='cn')past.end=ratingHistory(line.points).end??past.end;}
 set('ratingStart',fixed(past.start));set('rating2026',fixed(past.end));
 profileRating=value!=null?cutRating(value).toFixed(2):'';set('ratingNow',profileRating);
 // Whichever reaches further back.
 const longer=(a,b)=>a&&b?a.since<=b.since?a:b:a||b;
 growth=longer(line,homeGrowth(saved));rises=longer(saved.best,rangeGrowth(saved));
 yearPlays=yearPlaysOf(scoreSource().chosen,saved);
 draft.trend=monthlyRatings(past.months,saved);
 if(!isEdited('tiles')){
  const wanted=['op','opGain','sssp','aj','ajc','sss','fc','played'];
  draft.tiles=wanted.map(key=>tileFor(key,played)).filter(Boolean).slice(0,MAX_TILES);
 }else draft.tiles=draft.tiles.map(tile=>tile.auto?tileFor(tile.auto,played)||{auto:tile.auto,label:TILE_LABELS[tile.auto]||'',value:'',caption:''}:tile);
 found=slotsFor(playedRows(bestRows()));
 const waits=waitsForRange();
 // The yearly record arrives later. Entries only leave the list while none of them is being edited.
 const keep=v=>!followsScores(v)||found[v.auto]||waits&&v.songId||v.auto==='gain'&&!(settled&&slotIndex<0);
 draft.picks=draft.picks.filter(keep).map(readPick);
 // Entries are added once the range is complete, because which songs repeat each other depends on all of it.
 if(last||rangeReady())for(const [auto,label] of Object.entries(BEST)){
  if(!found[auto]||found[auto].repeated||draft.off.includes(auto)||draft.picks.length>=MAX_SLOTS)continue;
  if(!draft.picks.some(v=>v.auto===auto||v.label.trim()===label))draft.picks.push({...slotContent(),label,auto,...found[auto].slot});
 }
 if(!waits)draft.owner=String(siteUser?.id||'');
}
async function refresh(again=false){
 const loader=window.scoreSources();if(again)loader.failed.clear();
 loader.load(scoreSource().chosen.map(s=>s.source));
 const say=(message,again=false)=>{if(stored)status(message);dialog.querySelector('[data-ar-action="retry"]').hidden=!again;};
 const serial=++refreshSerial,owner=current?.key,user=siteUser?.id,id=user+':'+owner,saved=records.get(id)||{};records.set(id,saved);
 const live=()=>serial===refreshSerial&&current?.key===owner&&siteUser?.id===user;
 const {list,same,chosen}=scoreSource(),sources=[...new Map([...list,...chosen].map(s=>[s.id,s])).values()],lxns=same.find(s=>s.provider==='lxns'&&!['developer','prod-snapshot'].includes(s.mode)),demo=current?.demo||current?.demoScope||!user;
 const show=(settled,last=settled)=>{summary=saved.summary||null;history=lxns&&saved['history:'+lxns.id]||null;applyProfile(settled,last,saved);persist();syncEditor();schedule();};
 if(typeof ensureQueryCatalog==='function')ensureQueryCatalog();
 // Without the catalog nothing can be counted. The draft stays as it is, with the entries the player arranged.
 if(!profileRows().length){schedule();if(queryBusy)say('正在读取曲库…');else say('曲库读取失败',true);return;}
 const none=!playedRows().length&&!chosen.some(s=>s.state==='loading'||s.scores?.length);
 show(Boolean(demo||none));
 if(demo){say('当前是演示档案，绑定数据源后会换成你的成绩');return;}
 if(none){say('这个档案还没有成绩，同步后会自动填入');return;}
 // Read again each time: a sync since the last time has added to these. What was read before stays on screen meanwhile.
 const failed=[],read=async(key,name,url,pick)=>{
  // What is the same as before keeps its place, so nothing is worked out twice.
  try{const next=pick(await ask(url));if(saved[key]===undefined||JSON.stringify(next)!==JSON.stringify(saved[key]))saved[key]=next;}catch{failed.push(name);return;}
  if(live())show(false);
 };
 const growthURL=(s,query)=>'/api/sources/'+encodeURIComponent(s.id)+'/growth?'+query;
 const jobs=[read('summary',YEAR+' 年记录','/api/annual/summary?year='+YEAR,d=>d?.hasData&&(d.year==null||String(d.year)===YEAR)?d.summary:null),
  ...sources.filter(s=>s.id!=='manual').map(s=>read(s.id,YEAR+' 年记录',growthURL(s,'kind=annual&year='+YEAR),d=>({record:d?.record||null,older:d?.older||null,plays:d?.plays||null,imported:!!d?.imported})))];
 const groups=new Map();for(const s of chosen)if(s.id!=='manual'&&s.source.server)groups.set(s.source.server,[...groups.get(s.source.server)||[],s]);
 for(const own of groups.values())if(own.length>1)jobs.push(read(playsKey(own.map(s=>s.id)),YEAR+' 年记录',growthURL(own[0],'kind=annual-plays&year='+YEAR+'&sources='+own.map(s=>encodeURIComponent(s.id))),d=>d?.plays||null));
 // 中二节奏2026 is over: once its history was read, it does not change any more.
 if(lxns&&!saved['history:'+lxns.id])jobs.push(read('history:'+lxns.id,'落雪的 Rating 历史',growthURL(lxns,'kind=trend&version=23000'),d=>{
  const points=(Array.isArray(d?.data)?d.data:d?.data?.trend||[]).map(p=>({time:Date.parse(p.date),value:Number(p.rating)})).filter(p=>Number.isFinite(p.time)&&p.value>0).sort((a,b)=>a.time-b.time);
  return points.length?points:null;
 }));
 // Not while a source is on its way or failed: the report says so, and is read again when it is there.
 if(sources.every(s=>s.state==='ready'))jobs.push(readLines(saved,chosen,live).then(()=>{if(live())show(false);},()=>{failed.push('成长记录');}));
 for(const base of awayRegions())if(!catalogOf(base))jobs.push(loadCatalogOf(base).then(()=>{if(!catalogOf(base))failed.push(REGIONS[base]+'曲库');else if(live())show(false);}));
 const waiting=sources.filter(s=>s.state==='loading').map(s=>s.name).join('、'),absent=sources.filter(s=>s.state==='failed').map(s=>s.name+'的成绩');
 say(waiting?`正在读取${waiting}的成绩…`:'正在读取 '+YEAR+' 年记录…');
 await Promise.all(jobs);
 if(!live())return;
 failed.unshift(...absent);
 // An entry about this year only leaves the list once it is certain that nothing answers it.
 if(!waiting)show(!failed.length,true);
 if(failed.length)say([...new Set(failed)].join('、')+'读取失败',true);
 else if(!waiting)say(saved.summary||history||growth?'已读取当前档案和 '+YEAR+' 年记录':'已读取当前档案，'+YEAR+' 年没有其他记录');
}
function field(path,label,options={}){
 const val=valueAt(path),id='ar-'+path.replaceAll('.','-');
 const attrs=`id="${id}" data-ar-field="${path}" ${options.placeholder?`placeholder="${html(options.placeholder)}"`:''} ${options.attrs||''}`;
 const input=options.choices?`<select ${attrs}>${options.choices.map(c=>{const [v,t]=Array.isArray(c)?c:[c,c];return `<option value="${html(v)}" ${String(val)===v?'selected':''}>${html(t)}</option>`;}).join('')}</select>`:
 options.textarea?`<textarea ${attrs} rows="${options.rows||3}" maxlength="${options.limit||2000}">${html(val)}</textarea>`:
 `<input ${attrs} type="${options.type||'text'}" ${options.type==='checkbox'?(val?'checked':''):`value="${html(val)}"`} ${options.type==='range'?`min="${options.min??0}" max="${options.max??1}" step="${options.step??.01}"`:options.type==='checkbox'?'':'maxlength="300"'} ${options.numeric?'inputmode="decimal"':options.whole?'inputmode="numeric"':''}>`;
 const caption=`<span class="${options.hidden?'ar-sr':''}">${label}</span>`;
 return `<label class="ar-field ${options.wide?'ar-wide':''} ${options.type==='checkbox'?'ar-check':''}" for="${id}">${options.type==='checkbox'?input+caption:caption+input}</label>`;
}
const actionButton=(key,label)=>`<button type="button" class="btn small" data-ar-action="${key}">${label}</button>`;
const uploadButton=(id,label)=>`<label class="btn small ar-upload"><span>${label}</span><input class="ar-sr" type="file" id="ar-${id}-upload" accept="image/png,image/jpeg,image/webp"></label>`;
const section=(title,body,extra='')=>`<section class="ar-section"><div class="ar-section-head"><h3>${title}</h3>${extra}</div>${body}</section>`;
function styleEditor(){
 return section('版式',`<div class="ar-layouts" role="group" aria-label="版式">${LAYOUTS.map(([key,name,ratio])=>`<button type="button" data-ar-layout="${key}" aria-pressed="${draft.layout===key}"><i class="ar-shape-${key}"></i><span>${name}</span><small>${ratio}</small></button>`).join('')}</div>`)
 +section('主题',`<div class="ar-themes" role="group" aria-label="主题">${Object.entries(THEMES).map(([key,t])=>`<button type="button" data-ar-theme="${key}" aria-pressed="${draft.theme===key}"><i><img src="/theme/${t.bg}-mobile" alt="" loading="lazy" decoding="async"><img src="/theme/${t.logo}" alt="" loading="lazy" decoding="async"></i><span>${t.name}</span></button>`).join('')}</div>${field('bgOpacity','背景图浓度',{type:'range'})}`)
 +section('标题',`${field('title','标题',{hidden:true})}`);
}
// The months on the Rating curve, each of which the player can leave out.
function monthPicker(){
 const months=trendPoints(draft),on=ratingPoints(draft).length>0;
 return !months.length?'':`<small>${on?'曲线上的月份，点击可隐藏':'至少选两个月才会显示曲线'}</small><div class="ar-pills ar-stats" role="group" aria-label="曲线上的月份">${months.map(([m,v])=>`<button type="button" data-ar-month="${m}" aria-pressed="${!draft.monthsOff.includes(m)}">${monthName(m)} <b>${v.toFixed(2)}</b></button>`).join('')}</div>`;
}
// Buttons that stay the same are left in place, because a field left by clicking one of them would swallow that click.
function syncMonths(){const el=dialog.querySelector('.ar-months'),next=monthPicker();if(el&&el.innerHTML!==next)el.innerHTML=next;}
// Says what the player and the numbers are counted from, and where to change it.
const rangeSection=()=>section('统计范围',`<p class="ar-source">${html(rangeLabel())}</p><small>个人信息和成绩数据与主页一致；曲库和定数版本在主页修改</small>`,siteUser?actionButton('sources','管理数据源'):'');
// 年度之最 has its own range, which is chosen right here.
function rangePicker(){
 const {all,chosen}=scoreSource();if(!all.length)return '';
 if(all.length<2)return `<small>统计范围：${html(all[0].name)}</small>`;
 return `<div class="ar-range"><small>统计范围：所选数据源的最高分，含主页曲库没有的歌</small><div class="ar-pills" role="group" aria-label="年度之最的数据源">${all.map(s=>`<button type="button" data-ar-source="${html(s.id)}" aria-pressed="${chosen.includes(s)}">${html(s.name)}</button>`).join('')}</div></div>`;
}
const orderMark=at=>`<span class="ar-order">${at+1}</span>`;
function infoEditor(){
 const avatar=avatarURL(draft),own=draft.avatarData||draft.avatarId;
 const pool=Object.keys(TILE_LABELS).map(key=>draft.tiles.find(t=>t.auto===key)||tileFor(key)).filter(Boolean),full=draft.tiles.length>=MAX_TILES;
 return rangeSection()+section('玩家',`<div class="ar-player"><span class="ar-avatar">${avatar?`<img src="${html(avatar)}" alt="当前头像">`:''}</span><div class="ar-inline">${actionButton('avatar','选择立绘')}${uploadButton('avatar','上传图片')}${own?actionButton('profile-avatar','用档案头像'):''}</div></div>
 <div class="ar-fields">${field('playerName','用户名')}${field('playerMeta','一句话介绍',{placeholder:'可不填'})}</div>
 <div class="ar-fields ar-thirds">${field('level','等级',{whole:true,placeholder:'如 16'})}${field('reborn','★ 星数',{whole:true,placeholder:'没有可不填'})}${field('plays','总游玩次数',{whole:true,placeholder:'可不填'})}</div>
 <div class="ar-inline">${field('showAvatar','头像',{type:'checkbox'})}${field('showLevel','等级',{type:'checkbox'})}${draft.emblem?field('showClass','段位徽标',{type:'checkbox'}):''}${draft.board?field('showBoard','底板',{type:'checkbox'}):''}</div>`)
 +trophyEditor()
 +section('Rating',`<div class="ar-fields ar-thirds">${field('ratingNow','当前',{numeric:true,placeholder:'如 17.00'})}${field('ratingStart','年初',{numeric:true,placeholder:'如 16.05'})}${field('rating2026',CN2026,{numeric:true,placeholder:'如 16.80'})}</div><div class="ar-months">${monthPicker()}</div>${field('showRating','在图片中显示',{type:'checkbox'})}`)
 +section('成绩数据',`<div class="ar-pills ar-stats" role="group" aria-label="选择要展示的数据">${pool.map(tile=>{const at=draft.tiles.indexOf(tile),on=at>=0;return `<button type="button" data-ar-stat="${tile.auto}" aria-pressed="${on}" ${!on&&full?'disabled':''}>${on?orderMark(at):''}${tile.label} <b>${html(tile.value||'暂无')}</b></button>`;}).join('')}<button type="button" data-ar-stat="" ${full?'disabled':''}>＋ 自定义</button></div>
 <div class="ar-tiles">${draft.tiles.map((tile,i)=>tile.auto?'':`<div class="ar-tile">${orderMark(i)}${field(`tiles.${i}.label`,'名称',{hidden:true,placeholder:'如 出勤'})}${field(`tiles.${i}.value`,'内容',{hidden:true,placeholder:'如 68 天'})}${field(`tiles.${i}.caption`,'说明',{hidden:true,placeholder:'说明，可不填'})}<button type="button" class="ar-remove" data-ar-remove-tile="${i}" aria-label="移除这项数据">×</button></div>`).join('')}</div>`,`<small>按点选的先后显示，已选 ${draft.tiles.length} / ${MAX_TILES}</small>`);
}
const slotRow=(v,i)=>slotThumb(v)+orderMark(i);
function slotThumb(v){
 const url=slotURL(v);
 return `<span class="ar-slot-art">${url?`<img class="${v.avatarId?'ar-contain':''}" src="${html(url)}" alt="" loading="lazy">`:slotFilled(v)?html(Array.from(v.caption.trim())[0]||''):'＋'}</span><span class="ar-slot-text"><b>${html(v.label||'未命名')}</b><small>${html(v.caption||'点击填写')}</small></span>`;
}
const slotKind=v=>v.imageData?'image':v.avatarId?'character':'text';
// What the open entry offers below its main input: the score of a chart, or a remark.
function slotExtra(){
 const key='picks.'+slotIndex,v=draft.picks[slotIndex],note=()=>field(key+'.note','备注',{placeholder:'可不填'});
 if(!scored(v))return note()+adjuster();
 // Play counts and gains are shown instead of the score, so there is no score to type.
 const other=['plays','gain'].includes(v.auto),[chart]=v.badge.split(' · ');
 return field(key+'.showScore',`显示难度与成绩（${html(other?v.badge:chart)}）`,{type:'checkbox'})+(!v.showScore?note():other?'':
  `<div class="ar-fields">${field(key+'.score','分数',{placeholder:'如 1009500',attrs:'inputmode="numeric" autocomplete="off"'})}${field(key+'.lamp','FC / AJ',{choices:[['','无'],'FC','AJ','AJC']})}</div>
  <div class="ar-inline ar-restore" ${v.manual&&hasScore(rowOf(v)||{})?'':'hidden'}>${actionButton('profile-score','恢复档案成绩')}</div>`);
}
function adjuster(){
 const v=draft.picks[slotIndex];if(!adjustable(v))return '';
 return `<div class="ar-fields ar-adjust">${Object.entries(ADJUST).map(([k,[name,min,max,step,show]])=>field(`picks.${slotIndex}.${k}`,`${name} <output>${show(v[k])}</output>`,{type:'range',min,max,step})).join('')}</div>
 <div class="ar-inline">${actionButton('reset-place','恢复默认位置')}</div>`;
}
function syncAdjuster(){
 for(const el of dialog.querySelectorAll('.ar-adjust input')){const k=el.dataset.arField.split('.')[2],v=draft.picks[slotIndex][k];el.value=v;el.closest('label').querySelector('output').value=ADJUST[k][4](v);}
}
// Every chart that fits a title such as 定数最高的 SSS+, when there is more than one.
function slotOptions(){
 const v=draft.picks[slotIndex],options=found[bestKey(v)]?.options||[];
 return options.length<2?'':`<div class="ar-options"><small>符合条件的有 ${options.length} 张谱面，可以换一张</small><div class="ar-song-list">${options.map((o,i)=>songButton(o,`data-ar-option="${i}" aria-pressed="${o.songId===v.songId&&o.level===v.level}"`,o.badge)).join('')}</div></div>`;
}
function songButton(song,attrs,detail){
 return `<button type="button" class="ar-song-hit" ${attrs}><img src="${html(slotURL(song))}" width="36" height="36" alt="" loading="lazy"><span><strong>${html(song.caption)}</strong><small>${html([detail,REGIONS[song.onlyIn]].filter(Boolean).join(' · '))}</small></span></button>`;
}
function slotForm(){
 const key='picks.'+slotIndex,v=draft.picks[slotIndex],kind=slotKind(v),last=draft.picks.length-1;
 const main=kind==='text'?field(key+'.caption','歌曲或文字',{placeholder:{designer:'输入谱师名',artist:'输入曲师名'}[creatorRole(v)]||'搜歌名、曲师、谱师，或直接写文字',attrs:'autocomplete="off" enterkeyhint="next"'}):field(key+'.caption','名称',{placeholder:'可不填',attrs:'enterkeyhint="next"'});
 return `<div class="ar-slot-form"><div class="ar-slot-nav"><button type="button" class="btn small" data-ar-step="-1" ${slotIndex?'':'disabled'}>‹ 上一项</button><span>${slotIndex+1} / ${last+1}</span><button type="button" class="btn small" data-ar-step="1" ${slotIndex<last?'':'disabled'}>下一项 ›</button></div>
 ${field(key+'.label','标题',{placeholder:'如 年度最佳搭档'})}
 <div class="ar-kinds" role="group" aria-label="填什么"><button type="button" data-ar-action="slot-text" aria-pressed="${kind==='text'}">歌曲 / 文字</button><button type="button" data-ar-action="library" aria-pressed="${kind==='character'}">立绘</button><label class="ar-upload" data-on="${kind==='image'}"><span>上传图片</span><input class="ar-sr" type="file" id="ar-slot-upload" accept="image/png,image/jpeg,image/webp"></label></div>
 ${main}<div class="ar-song-results ar-song-list" hidden></div>${slotOptions()}<div class="ar-slot-extra">${slotExtra()}</div>
 <div class="ar-inline">${actionButton('clear-slot','清空')}${actionButton('delete-slot','删除这一项')}</div></div>`;
}
// Every title is a button, like the numbers in 成绩数据: the order of choosing is the order on the picture.
function titleButtons(){
 const label=v=>v.label.trim(),used=draft.picks.map(label),full=used.length>=MAX_SLOTS;
 const usual=[...PICKS,...Object.values(BEST)],own=[...draft.picks,...draft.spare].map(label);
 const shown=[...new Set([...TITLES.filter(t=>moreTitles||usual.includes(t)||own.includes(t)),...own.filter(Boolean)])],rest=TITLES.filter(t=>!shown.includes(t)).length;
 const button=(t,at)=>`<button type="button" data-ar-title="${html(t)}" ${at<0?'':`data-ar-pick="${at}"`} aria-pressed="${at>=0}" ${full&&at<0?'disabled':''}>${at<0?'':orderMark(at)}${html(t||'未命名')}</button>`;
 return [...shown.map(t=>button(t,used.indexOf(t))),...used.flatMap((t,i)=>t&&used.indexOf(t)===i?[]:[button(t,i)])].join('')
 +`<button type="button" data-ar-title="" ${full?'disabled':''}>＋ 自定义</button>`+(rest||moreTitles?`<button type="button" class="ar-more" data-ar-action="more-titles" aria-expanded="${moreTitles}">${moreTitles?'收起':`更多标题（${rest}）`}</button>`:'');
}
function slotList(){
 // The open form sits right under the row that owns it, in the two-column list.
 const picks=draft.picks.map((v,i)=>`<button type="button" class="${slotFilled(v)?'':'is-empty'}" data-ar-slot="${i}" aria-expanded="${i===slotIndex}">${slotRow(v,i)}</button>`);
 if(slotIndex>=0)picks.splice((slotIndex|1)+1,0,slotForm());
 return picks.join('');
}
function contentEditor(){
 return section('年度之最',`${rangePicker()}<div class="ar-pills ar-titles" role="group" aria-label="选择项目">${titleButtons()}</div><div class="ar-slots">${slotList()}</div>`,`<small>按点选的先后显示，已选 ${draft.picks.length} / ${MAX_SLOTS}</small>`)
 +section('写几句',draft.notes.map((_,i)=>`<div class="ar-note">${field(`notes.${i}.title`,'标题',{hidden:true})}${field(`notes.${i}.text`,'内容',{hidden:true,textarea:true,rows:2,placeholder:'不填则不显示'})}</div>`).join(''));
}
const artReady=()=>typeof PROFILE_CARD_PARTS!=='undefined'&&typeof drawCardLayer==='function';
async function ensureArt(){
 if(!artReady())await window.ensureChunk198('export');
 if(!artReady())throw Error('贴纸素材加载失败，请重试');
}
function layerName(l){
 return l.kind==='character'?characterName(l.value):l.kind==='image'?'本地贴纸':l.value.slice(0,24)||'文字';
}
function inspector(){
 const l=draft.layers[selected],path='layers.'+selected+'.';
 if(!draft.layers.length)return '';
 const choice=`<label class="ar-field"><span>已添加</span><select id="ar-select-layer"><option value="-1">选择贴纸</option>${draft.layers.map((item,i)=>`<option value="${i}" ${selected===i?'selected':''}>${i+1} · ${html(layerName(item))}</option>`).join('')}</select></label>`;
 if(!l)return section('调整',choice);
 return section('调整',`${choice}<div class="ar-fields">
 ${l.kind==='text'?field(path+'value','文字',{textarea:true,rows:2,limit:300,wide:true})+field(path+'font','字体',{choices:[['sans','黑体'],['serif','宋体']],wide:true})+`<div class="ar-pills ar-wide">${PROFILE_CARD_COLORS.map(([color,name])=>`<button type="button" data-ar-color="${color}" aria-pressed="${l.color===color}"><i style="background:${color||'currentColor'}"></i>${name}</button>`).join('')}</div>`:''}
 ${l.kind==='character'?field(path+'variant','构图',{choices:[['full','全身'],['portrait','半身']],wide:true}):''}
 ${field(path+'opacity',`不透明度 <output>${percent(l.opacity)}</output>`,{type:'range',min:.2,max:1})}${field(path+'depth','位置',{choices:[['front','内容上方'],['back','内容下方']]})}</div>
 <div class="ar-inline">${actionButton('raise','前移')}${actionButton('lower','后移')}${actionButton('flip','翻转')}${actionButton('duplicate','复制')}${actionButton('delete','删除')}</div>`);
}
function decorEditor(){
 if(!artReady()){
  ensureArt().then(()=>{if(activeTab==='decor')editor();}).catch(e=>status(e.message));
  return '<small>正在载入贴纸…</small>';
 }
 return `${inspector()}${section('添加',`<div class="ar-inline">${actionButton('library','角色')}${actionButton('add-text','文字')}${uploadButton('sticker','上传图片')}</div>
 <div class="ar-pills" role="group" aria-label="贴纸分类">${Object.entries(PROFILE_CARD_PARTS).map(([id,spec])=>`<button type="button" data-ar-category="${id}" aria-pressed="${id===category}">${spec.label}</button>`).join('')}</div>
 <div class="ar-parts">${PROFILE_CARD_PARTS[category].values.map(value=>`<button type="button" data-ar-part="${html(value)}"><span>${PROFILE_CARD_PART_ASSETS[category][value].ids.map(id=>`<img src="/theme/${id}" loading="lazy" alt="">`).join('')}</span>${html(value)}</button>`).join('')}</div>`)}`;
}
const trophyRequests=new Map();
function trophyEditor(){
 const owned=draft.trophyMode==='owned';
 const modes=`<div class="ar-pills" role="group" aria-label="称号来源"><button type="button" data-ar-trophy-mode="owned" aria-pressed="${owned}">已有称号</button><button type="button" data-ar-trophy-mode="custom" aria-pressed="${!owned}">自己填写</button></div>`;
 return section('称号',owned?`<label class="ar-field"><input type="search" id="ar-trophy-search" placeholder="搜索已有称号" aria-label="搜索已有称号"></label><div class="ar-trophies" role="group" aria-label="已有称号"></div>`:
 `<div class="ar-fields ar-custom-trophy">${field('trophyStyle','样式',{choices:Object.entries(PLATES).map(([key,[name]])=>[key,name])})}${field('trophyText','称号',{placeholder:'不填则不显示'})}</div>`,modes);
}
function bindOwnedTrophies(){
 const list=dialog.querySelector('.ar-trophies'),search=dialog.querySelector('#ar-trophy-search');
 const player=current?.player,sid=current?.sourceId;
 const slots=current?selectedTrophySlots297(trophyData,preferences(),player):[];
 const achieved=current&&typeof achievedProfileTrophies300==='function'?achievedProfileTrophies300():[];
 const local=[...slots,player?.trophy,player?.trophySub1,player?.trophySub2,...titleList109(player),...achieved];
 const {text,style,art}=defaultPlayerTrophy();
 const choices=new Map([[text,{name:text,style,art:art||''}]]),ids=new Set();
 function add(entries){
  for(const t of normalizeOwnedTrophies109(entries,trophyData)){
   if(t.group==='site'||ids.has(t.id))continue;
   ids.add(t.id);
   const artUrl=resolveAnnualTrophyArt(t);
   const existing=choices.get(t.name);
   if(existing){
    if(!existing.art&&artUrl)existing.art=artUrl;
    continue;
   }
   choices.set(t.name,{name:t.name,style:plateStyle(resolveTrophyColor108(t)||t.color),art:artUrl});
  }
 }
 function trophyFallbackHTML(t){
  const [label,edge,...colors]=PLATES[t.style];
  return `<i data-plate="${t.style}" style="background:linear-gradient(135deg,${colors.join(',')});border-color:${edge}">${label}</i>${html(t.name)}`;
 }
 function render(){
  const query=search.value.trim().toLowerCase();
  list.innerHTML=[...choices.values()].filter(t=>t.name.toLowerCase().includes(query)).map(t=>{
   const active=draft.trophyText===t.name&&(t.art?(draft.trophyArt===t.art||!draft.trophyArt):draft.trophyStyle===t.style&&!draft.trophyArt);
   if(t.siteItem&&typeof window.renderSiteTrophyHtml==='function'){
    return `<button type="button" class="is-art-trophy is-site-trophy" data-ar-trophy="${html(t.name)}" title="${html(t.name)}" aria-label="${html(t.name)}" aria-pressed="${active}">${window.renderSiteTrophyHtml(t.siteItem,{compact:true,dense:true})}</button>`;
   }
   if(t.art){
    return `<button type="button" class="is-art-trophy" data-ar-trophy="${html(t.name)}" data-ar-trophy-art="${html(t.art)}" title="${html(t.name)}" aria-label="${html(t.name)}" aria-pressed="${active}"><img class="ar-trophy-sticker" src="${html(t.art)}" alt="${html(t.name)}" loading="lazy" decoding="async"></button>`;
   }
   return `<button type="button" data-ar-trophy="${html(t.name)}" aria-pressed="${active}">${trophyFallbackHTML(t)}</button>`;
  }).join('')||'<span>未找到称号</span>';
 }
 search.oninput=render;
 list.addEventListener('error',e=>{
  const img=e.target;
  if(!(img instanceof HTMLImageElement)||!img.classList.contains('ar-trophy-sticker'))return;
  const btn=img.closest('[data-ar-trophy]');if(!btn)return;
  const t=choices.get(btn.dataset.arTrophy);if(!t)return;
  btn.classList.remove('is-art-trophy');
  btn.innerHTML=trophyFallbackHTML(t);
 },true);
 list.onclick=e=>{
  const button=e.target.closest('[data-ar-trophy]');if(!button)return;
  const t=choices.get(button.dataset.arTrophy);
  if(button.getAttribute('aria-pressed')==='true'&&draft.trophyArt===(t.art||'')&&Boolean(draft.trophySiteItem)===Boolean(t.siteItem))return;
  draft.trophyText=t.name;draft.trophyStyle=t.style;draft.trophyArt=t.art||'';draft.trophySiteItem=t.siteItem?sanitizeSiteTrophyMeta(t.siteItem):null;markEdited('trophyText');
  list.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed','false');
  button.setAttribute('aria-pressed','true');changed();
 };
 add(local);render();
 if(typeof activityEconomyOn==='function'&&activityEconomyOn()&&siteUser){
  window.ensureCollectiblesFxCss198?.();
  if(typeof window.drawPrismSiteTrophy!=='function'){
   window.ensureActivityHubChunk198?.().then(()=>{if(list.isConnected)render();if(dialog?.open)schedule();}).catch(()=>{});
  }
  api('/api/collectibles/me').then(d=>{
   if(!list.isConnected)return;
   let added=false;
   for(const it of (d?.items||[])){
    if(it.type!=='site_trophy'||!it.name)continue;
    siteTrophiesByName.set(it.name,it);
    if(!choices.has(it.name)){
     choices.set(it.name,{name:it.name,style:plateStyle(it.plateTone||'rainbow'),art:'',siteItem:it});
     added=true;
    }else if(!choices.get(it.name).siteItem){
     choices.get(it.name).siteItem=it;
     added=true;
    }
   }
   if(added){render();if(dialog?.open)schedule();}
  }).catch(()=>{});
 }
 const reqKey=siteUser?.id?('u:'+siteUser.id):sid;
 if(!reqKey)return;
 if(!trophyRequests.has(reqKey)){
  const url=siteUser?.id?'/api/account/trophies':('/api/sources/'+encodeURIComponent(sid)+'/trophies');
  trophyRequests.set(reqKey,api(url).then(titleList109).catch(()=>{trophyRequests.delete(reqKey);return [];}));
 }
 trophyRequests.get(reqKey).then(entries=>{
  if(!list.isConnected||!entries.length)return;
  add(entries);render();
 });
}
function editor(){
 const body=dialog.querySelector('.ar-editor-body');
 body.innerHTML={content:contentEditor,info:infoEditor,style:styleEditor,decor:decorEditor}[activeTab]();
 if(activeTab==='info'&&draft.trophyMode==='owned')bindOwnedTrophies();
 body.setAttribute('aria-labelledby','ar-tab-'+activeTab);dialog.dataset.tab=activeTab;
 handles();
 dialog.querySelectorAll('[data-ar-tab]').forEach(b=>{const on=b.dataset.arTab===activeTab;b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;});
}
// Data can arrive while the player is typing. Then update the values and keep the focused field.
function syncEditor(){
 const body=dialog.querySelector('.ar-editor-body'),active=document.activeElement;
 if(!body.contains(active)||!active.matches('input,textarea,select,.ar-song-results .ar-song-hit')){
  const on=body.contains(active)&&active.getAttributeNames().find(k=>/^data-ar-(source|month|stat|title)$/.test(k)),value=on&&active.getAttribute(on);
  editor();if(on)body.querySelector(`[${on}="${CSS.escape(value)}"]`)?.focus({preventScroll:true});return;
 }
 for(const el of body.querySelectorAll('[data-ar-field]')){
  const value=valueAt(el.dataset.arField);
  if(el!==active&&value!==undefined){if(el.type==='checkbox')el.checked=value;else el.value=value;}
 }
 const slots=body.querySelector('.ar-slots');if(slots&&!slots.contains(active))slots.innerHTML=slotList();
 syncMonths();
 const range=body.querySelector('.ar-source');if(range)range.textContent=rangeLabel();
}
function openTab(name){
 activeTab=name;selected=slotIndex=-1;editor();handles();
 dialog.querySelector('.ar-editor-body').scrollTop=0;
 reveal(name);
}
// Tall layouts scroll inside the preview, so bring the part being edited into view.
function reveal(region){
 const y=scene?.regions[region];
 if(y!==undefined)dialog.querySelector('.ar-preview').scrollTo({top:y/scene.full.height*canvas.clientHeight-8});
}
function schedule(){
 renderSerial++;canvas.dataset.ready='false';clearTimeout(timer);
 timer=setTimeout(()=>{pendingRender=renderPoster().catch(e=>status('绘制失败：'+e.message));},100);
}
function changed(){
 if(!drag)handles();
 persist();schedule();
}
// Once the player changes one of these entries or removes any, the scores add nothing to the list any more.
const stopAdding=()=>{draft.off=Object.keys(BEST).filter(k=>!draft.picks.some(v=>v.auto===k));};
function takeOver(v){const followed=followsScores(v);v.auto='';if(followed)stopAdding();}
function removePick(i){
 draft.picks.splice(i,1);stopAdding();
 if(slotIndex===i)slotIndex=-1;else if(slotIndex>i)slotIndex--;
}
// Taking an entry off the picture keeps what is in it, so choosing its title again puts it back.
function setAside(i){
 const v=draft.picks[i],label=v.label.trim();removePick(i);
 if(label&&slotFilled(v))draft.spare=[v,...draft.spare.filter(p=>p.label.trim()!==label)].slice(0,MAX_SPARE);
}
function setSlot(i,data){takeOver(draft.picks[i]);const {label,note}=draft.picks[i];draft.picks[i]={...slotContent(),label,note,auto:'',...data};}
// Moves between entries. The form stays where it is on the screen, so the same button can be pressed again.
function openSlot(i,focus){
 const body=dialog.querySelector('.ar-editor-body'),top=dialog.querySelector('.ar-slot-form')?.getBoundingClientRect().top;
 slotIndex=i;editor();showOption();reveal('content');void loadAllSongs();
 const form=dialog.querySelector('.ar-slot-form');
 if(top===undefined)showInEditor(form);
 else body.scrollTop+=form.getBoundingClientRect().top-top;
 if(focus)form.querySelector(draft.picks[i].label?'[data-ar-field$=".caption"]':'[data-ar-field$=".label"]').focus({preventScroll:true});
}
// Brings the chosen chart into view inside its own list.
function showOption(){
 const on=dialog.querySelector('.ar-options [aria-pressed="true"]'),list=on?.parentElement;
 if(list)list.scrollTop+=on.getBoundingClientRect().top-list.getBoundingClientRect().top-(list.clientHeight-on.offsetHeight)/2;
}
// Scrolls the editor column only. scrollIntoView would also move the dialog around it.
function showInEditor(el,toTop){
 const body=dialog.querySelector('.ar-editor-body'),view=body.getBoundingClientRect(),box=el.getBoundingClientRect();
 if(toTop||box.top<view.top||box.height>view.height)body.scrollTop+=box.top-view.top-8;
 else if(box.bottom>view.bottom)body.scrollTop+=box.bottom-view.bottom+8;
}
const finePointer=()=>matchMedia('(pointer:fine)').matches;
function chooseCharacter(id,slot){
 if(slot>=0){setSlot(slot,{avatarId:id,caption:characterName(id)});changed();editor();}
 else addLayer({kind:'character',value:id});
}
function addPick(label){
 const kept=label?draft.spare.find(v=>v.label.trim()===label):null;
 if(kept){
  draft.spare=draft.spare.filter(v=>v!==kept);
  if(!followsScores(kept)||found[kept.auto]){draft.picks.push(readPick(kept));draft.off=draft.off.filter(k=>k!==kept.auto);persist();return;}
 }
 // The scores may already know the answer, for example the chart played most often.
 const auto=Object.keys(BEST).find(k=>BEST[k]===label&&found[k])||'';
 draft.picks.push({...slotContent(),label,auto,...found[auto]?.slot});
 if(auto)draft.off=draft.off.filter(k=>k!==auto);
 persist();
}
function addLayer(spec){
 const offset=(draft.layers.length%5)*.04;
 draft.layers.push({...layerDefault(),x:.38+offset,y:.4+offset,...spec});
 selected=draft.layers.length-1;changed();editor();dialog.querySelector('.ar-editor-body').scrollTop=0;
}
function layerGeometry(l,layout){
 const [W,H]=SIZES[layout],{scale}=l;
 const [w,h]=l.kind==='image'?[256*Math.min(1,l.aspect),256*Math.min(1,1/l.aspect)]:cardLayerSize(l);
 const [x,y]=stickerWithin(l.x*W,l.y*H,w*scale,h*scale,l.angle,W,H);
 return {x:x/W,y:y/H,w,h,scale,W,H};
}
function validLayer(l){
 return l.kind!=='part'||(Object.hasOwn(PROFILE_CARD_PARTS,l.variant)&&PROFILE_CARD_PARTS[l.variant].values.includes(l.value));
}
function positionHandle(b,l){
 const {x,y,w,h,scale,W,H}=layerGeometry(l,draft.layout);
 Object.assign(b.style,{left:x*100+'%',top:y*100+'%',width:w*scale/W*100+'%',height:h*scale/H*100+'%',transform:`translate(-50%,-50%) rotate(${l.angle}deg)`});
 if(draft.layers[selected]===l)positionGrips(l);
}
function positionGrips(l){
 const root=dialog.querySelector('.ar-layers'),{x,y,w,h,scale,W,H}=layerGeometry(l,draft.layout);
 const rw=root.clientWidth,rh=root.clientHeight;
 for(const [name,[left,top]] of Object.entries(stickerGrips(x*rw,y*rh,w*scale/W*rw,h*scale/H*rh,l.angle,rw,rh,14))){const grip=root.querySelector(`[data-ar-grip="${name}"]`);if(grip)Object.assign(grip.style,{left:left+'px',top:top+'px'});}
}
// What the player moves on the picture: a sticker, or what is inside the frame of the open entry.
const layerTarget=(l,place)=>({l,place,
 where:()=>layerGeometry(l,draft.layout),move:(x,y)=>moveLayer(l,x,y),turn:(scale,angle)=>turnLayer(l,scale,angle),
 // Only stickers above the content can move without repainting the report itself.
 repaint(){if(l.depth==='front'&&scene?.assets.length===draft.layers.length){drawForeground(scene,draft);showScene();}}});
const slotFrame=()=>activeTab==='content'&&slotIndex>=0&&draft.picks[slotIndex]&&adjustable(draft.picks[slotIndex])?scene?.slots?.find(item=>item.pick===slotIndex&&adjustable(item.v)):null;
function slotTarget(){
 const v=draft.picks[slotIndex],{x,y,side,repaint}=slotFrame(),[W,H]=SIZES[canvas.dataset.layout],near=n=>Math.abs(n)<.025?0:clamp(n,-1,1);
 return {l:v,place:syncAdjuster,
  where:()=>({x:(x+side*(.5+v.dx))/W,y:(y+side*(.5+v.dy))/H,scale:v.scale,W,H}),
  move(px,py){v.dx=near((px*W-x)/side-.5);v.dy=near((py*H-y)/side-.5);},
  turn(scale,angle){const [,min,max]=ADJUST.scale;turnLayer(v,scale,angle,[min,max]);},
  repaint(){repaint(v);drawForeground(scene,draft);showScene();}};
}
function handles(){
 const root=dialog.querySelector('.ar-layers'),active=document.activeElement,adjusting=active?.dataset.arAdjust,focused=root.contains(active)&&!adjusting;root.replaceChildren();
 layerHandles(root,focused);
 const frame=slotFrame();if(!frame)return;
 const [W,H]=SIZES[canvas.dataset.layout],{x,y,side}=frame;
 root.insertAdjacentHTML('beforeend',`<button type="button" data-ar-adjust="move" aria-label="调整${html(draft.picks[slotIndex].label||'这一项')}，方向键移动，加减号缩放，方括号旋转" style="left:${x/W*100}%;top:${y/H*100}%;width:${side/W*100}%;height:${side/H*100}%"></button><span class="ar-grip" data-ar-adjust="turn" title="拖动来缩放和旋转" style="left:${(x+side)/W*100}%;top:${(y+side)/H*100}%"></span>`);
 if(adjusting)root.querySelector('[data-ar-adjust="move"]').focus({preventScroll:true});
}
function layerHandles(root,focused){
 if(!artReady())return;
 for(const depth of ['back','front'])draft.layers.forEach((l,i)=>{
  if(l.depth!==depth||!validLayer(l))return;
  const b=document.createElement('button');b.type='button';b.dataset.arLayer=i;
  b.setAttribute('aria-label',layerName(l)+'，方向键移动，加减号缩放，方括号旋转，Delete 删除');b.setAttribute('aria-pressed',i===selected);
  positionHandle(b,l);root.append(b);
 });
 const l=draft.layers[selected];if(!l||!validLayer(l))return;
 root.insertAdjacentHTML('beforeend','<span class="ar-grip" data-ar-grip="turn" title="拖动来缩放和旋转"></span><button type="button" class="ar-grip" data-ar-grip="remove" aria-label="删除贴纸" title="删除贴纸">×</button>');
 positionGrips(l);
 if(focused)root.querySelector(`[data-ar-layer="${selected}"]`).focus({preventScroll:true});
}
function selectLayer(index){selected=index;if(activeTab==='decor')editor();handles();}
function moveLayer(l,x,y){l.x=x;l.y=y;const g=layerGeometry(l,draft.layout);l.x=g.x;l.y=g.y;}
function turnLayer(l,scale,angle,range=LAYER_SCALE){l.angle=stickerAngle(angle);l.scale=clamp(scale,...range);}
// One finger moves a sticker. Its corner grip, or a second finger anywhere, scales and rotates it.
function bindDrag(root,area){
 const points=new Map(),begin=()=>{drag.from={points:[...points.values()],g:drag.to.where(),angle:drag.to.l.angle};};
 const track=e=>{points.set(e.pointerId,{x:e.clientX,y:e.clientY});root.setPointerCapture(e.pointerId);begin();};
 area.addEventListener('pointerdown',e=>{
  if(drag){if(points.size===1&&!drag.turn&&e.pointerType==='touch'){e.preventDefault();track(e);}return;}
  const own=e.target.dataset.arAdjust,turn=(own||e.target.dataset.arGrip)==='turn',b=own?e.target:turn?root.querySelector(`[data-ar-layer="${selected}"]`):e.target.closest('[data-ar-layer]');
  if(e.button!==0||!b||own&&!slotFrame())return;
  e.preventDefault();const i=own?-1:Number(b.dataset.arLayer),l=draft.layers[i];
  drag={i,to:own?slotTarget():layerTarget(l,()=>positionHandle(b,l)),turn,rect:root.getBoundingClientRect(),moved:false};
  if(!own){if(selected!==i)root.querySelectorAll('.ar-grip').forEach(el=>el.remove());selected=i;}
  track(e);
  if(!own)root.querySelectorAll('[data-ar-layer]').forEach(el=>el.setAttribute('aria-pressed',el===b));
 });
 root.onpointermove=e=>{
  if(!drag||!points.has(e.pointerId))return;
  points.set(e.pointerId,{x:e.clientX,y:e.clientY});
  const {to,rect,turn,from:{points:was,g,angle}}=drag,now=[...points.values()];
  const centre={x:rect.left+g.x*rect.width,y:rect.top+g.y*rect.height};
  const by=stickerGesture(was,now,turn?centre:null);
  if(by.turned)to.turn(g.scale*by.scale,angle+by.angle);
  to.move(g.x+by.dx/rect.width,g.y+by.dy/rect.height);
  to.place();drag.moved=true;
  if(!drag.frame)drag.frame=requestAnimationFrame(()=>{if(!drag)return;drag.frame=0;drag.to.repaint();});
 };
 root.onlostpointercapture=e=>{
  if(!points.delete(e.pointerId)||!drag)return;
  if(points.size){begin();return;}
  const {i,moved,frame}=drag;drag=null;cancelAnimationFrame(frame);
  if(i<0){if(moved)changed();root.querySelector('[data-ar-adjust="move"]')?.focus({preventScroll:true});return;}
  if(moved)changed();else if(activeTab!=='decor')openTab('decor');
  selectLayer(i);root.querySelector(`[data-ar-layer="${i}"]`)?.focus({preventScroll:true});
 };
 root.onclick=e=>{
  if(e.target.dataset.arGrip==='remove')layerAction('delete');
  else if(e.detail===0&&e.target.dataset.arLayer!==undefined)selectLayer(Number(e.target.dataset.arLayer));
 };
 root.onkeydown=e=>{
  const own=e.target.dataset.arAdjust==='move'&&slotFrame(),i=Number(e.target.dataset.arLayer),l=draft.layers[i];if(!own&&!l||e.ctrlKey||e.metaKey||e.altKey)return;
  const dir={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key],size={'+':1.08,'=':1.08,'-':1/1.08}[e.key],turn={'[':-5,']':5}[e.key];
  if(!own&&(e.key==='Delete'||e.key==='Backspace')){e.preventDefault();selected=i;layerAction('delete');return;}
  if(!dir&&!size&&!turn)return;
  e.preventDefault();const to=own?slotTarget():layerTarget(l,()=>positionHandle(e.target,l)),{x,y,W,H,scale}=to.where();
  if(dir)to.move(x+dir[0]*8/W,y+dir[1]*8/H);
  else {to.turn(scale*(size||1),to.l.angle+(turn||0));to.move(x,y);}
  to.place();persist();schedule();
 };
}
function layerAction(action){
 const l=draft.layers[selected];if(!l)return;
 const to={raise:Math.min(draft.layers.length-1,selected+1),lower:Math.max(0,selected-1)}[action];
 if(to!==undefined){draft.layers.splice(selected,1);selected=to;draft.layers.splice(selected,0,l);}
 else if(action==='duplicate')return addLayer({...l,x:l.x+.04,y:l.y+.04});
 else if(action==='flip')l.flipX=!l.flipX;
 else if(action==='delete'){draft.layers.splice(selected,1);selected=-1;}
 else return;
 changed();if(activeTab==='decor')editor();
}
let searchGeneration=0,searchTimer=0;
// 0–4: title and alias, 5: artist, 6: chart designer.
function searchRank(row,query){
 const q=searchNorm173(query),tokens=searchTokens173(query),names=list=>(list||[]).map(searchNorm173).filter(Boolean);
 const title=searchNorm173(row.title),aliases=names([...(row.aliases||[]),...(aliasIndex.get(Number(row.id))||[])]),roman=names(pinyinData[row.id]);
 if(title===q||String(row.id)===query.trim())return 0;
 if(aliases.includes(q)||roman.includes(q))return 1;
 if(title.startsWith(q))return 2;
 if([title,...aliases].some(v=>v.includes(q)))return 3;
 const has=text=>tokens.every(v=>text.includes(v));
 if(has([title,...aliases,...roman].join('\0')))return 4;
 return has(searchNorm173(row.artist))||creditMatch(row,query,'artist')?5:has(searchNorm173(row.note_designer))||creditMatch(row,query,'designer')?6:4;
}
// Knows the aliases of artists and chart designers once the creator-search chunk is there.
const creditMatch=(row,query,role)=>typeof creatorSearchMatch103==='function'&&creatorSearchMatch103(row,query,role);
const CREATORS={designer:['谱师','note_designer','张谱面'],artist:['曲师','artist','首歌']};
const creatorRole=v=>/[谱譜]师|譜師/.test(v.label)?'designer':/曲[师師]|作曲/.test(v.label)?'artist':'';
let creators=null;
function creatorNames(){
 const from=[bestRows(),allSongs];
 if(creators?.from.every((v,i)=>v===from[i]))return creators.list;
 const all=new Map();
 for(const row of songPool())for(const [role,[,key]] of Object.entries(CREATORS)){
  const name=String(row[key]||'').trim(),id=role+':'+searchNorm173(name);if(!name||name==='-')continue;
  // The same name is spelt with full-width and half-width signs; the most frequent spelling is offered.
  const entry=all.get(id)||{role,spelt:new Map(),works:new Set()};all.set(id,entry);
  entry.spelt.set(name,(entry.spelt.get(name)||0)+1);if(!row.gone)entry.works.add(role==='artist'?row.id:row.id+':'+row.level_index);
 }
 const list=[...all.values()].map(v=>({role:v.role,name:[...v.spelt].sort((a,b)=>b[1]-a[1])[0][0],works:v.works.size}));
 creators={from,list};return list;
}
function creatorHits(query,role){
 const q=searchNorm173(query);
 const rank=v=>{const name=searchNorm173(v.name);return name===q?0:name.includes(q)?1:creditMatch({[CREATORS[v.role][1]]:v.name},query,v.role)?2:3;};
 return creatorNames().filter(v=>!role||v.role===role).map(v=>({...v,rank:rank(v)})).filter(v=>v.rank<3)
  .sort((a,b)=>a.rank-b.rank||b.works-a.works).slice(0,role?8:4);
}
function songHits(query){
 const difficulty=r=>Number(r.constant??r.level)||0;
 if(typeof rankMusicSearch104==='function'){
  return rankMusicSearch104(songPool(),query,{limit:24,withMeta:true,tieBreak:(a,b)=>hasScore(b)-hasScore(a)||Boolean(a.gone)-Boolean(b.gone)||difficulty(b)-difficulty(a)})
   .map(({item:r,hit})=>({r,rank:hit.tier>=9?0:hit.via==='artist'?5:hit.via==='designer'?6:1}));
 }
 return songPool().filter(r=>searchMatch(r,query)).map(r=>({r,rank:searchRank(r,query)}))
  .sort((a,b)=>a.rank-b.rank||hasScore(b.r)-hasScore(a.r)||Boolean(a.r.gone)-Boolean(b.r.gone)||difficulty(b.r)-difficulty(a.r)).slice(0,24);
}
// Every song the game has ever had, removed ones included, whatever region the site is set to. Removed ones can only be
// chosen: the numbers on the report, and the number of works beside a name, keep to the songs that are counted without them.
let allSongs=null,allLoad=null;
function loadAllSongs(){
 return allLoad??=fetchQueryCatalog('jp_all',defaultConstantVersion('jp')).then(data=>{allSongs=data;},()=>{allLoad=null;});
}
// The catalogues only have the WORLD'S END charts of today. The fitted constants list the earlier ones as well.
const worldsEnd=()=>fittedConstantsData188()?.wm;
function songPool(){
 const pool=new Map(),artists=new Map(),home=parseLibraryRegion164(libraryRegion).base;
 // Songs the player's own region has keep the constants and scores used there.
 for(const c of [typeof queryCatalog!=='undefined'?queryCatalog:null,typeof catalog!=='undefined'?catalog:null,typeof baseCatalog!=='undefined'?baseCatalog:null,allSongs]){
  const base=c&&catalogBaseRegion(c);
  for(const s of [...(c?.songs||[]),...(c?.worldsEndSongs||[])]){
   artists.set(s.id,s.artist);
   for(const d of Array.isArray(s.difficulties)?s.difficulties:[]){const diff=Number(d.difficulty??d.level_index??3);const key=s.id+':'+diff;if(!pool.has(key))pool.set(key,{...s,...d,id:s.id,title:s.title||s.name||'',level_index:diff,constant:d.level_value??d.constant,gone:c===allSongs&&s.deleted===true,onlyIn:base===home||s.deleted?'':base});}
  }
 }
 for(const id of Object.keys(worldsEnd()||{})){
  const {title,level,origin_id:origin}=fittedWeMeta209(id)||{};
  if(title&&!pool.has(id+':5'))pool.set(id+':5',{id:Number(id),title,artist:artists.get(origin)||'',level,level_index:5,origin,gone:true});
 }
 for(const row of bestRows())pool.set(row.id+':'+row.level_index,row);
 return [...pool.values()];
}
async function searchSongs(query){
 const generation=++searchGeneration,result=dialog.querySelector('.ar-song-results');clearTimeout(searchTimer);
 if(!query.trim()){result.hidden=true;result.replaceChildren();return;}
 await new Promise(resolve=>{searchTimer=setTimeout(resolve,120);});
 try{await Promise.all([typeof ensurePinyinData==='function'?ensurePinyinData():null,typeof window.ensureChunk198==='function'?window.ensureChunk198('pinyin'):null]);}catch{}
 try{if(typeof creatorSearchMatch103!=='function')await window.ensureChunk198('creator-search');}catch{}
 const wanted=()=>generation===searchGeneration&&result.isConnected;
 if(!wanted())return;
 showHits(result,query,!allSongs);
 for(const [ready,load] of [[allSongs,loadAllSongs],[worldsEnd(),ensureLiveFittedConstantsClient188]])if(!ready){await load();if(!wanted())return;showHits(result,query);}
}
function showHits(result,query,loading){
 const role=creatorRole(draft.picks[slotIndex]),songs=songHits(query),names=creatorHits(query,role),nameButton=v=>{
  const [title,,unit]=CREATORS[v.role];
  return `<button type="button" class="ar-song-hit" data-ar-name="${html(v.name)}"><span class="ar-name-mark">${title[0]}</span><span><strong>${html(v.name)}</strong><small>${title}${v.works?` · ${v.works} ${unit}`:''}</small></span></button>`;
 };
 const list=songs.map(({r,rank})=>songButton(songSlot(r),`data-ar-song="${html(r.id)}" data-ar-level="${r.level_index}"`,songSlot(r).badge+(rank===5?' · 曲师 '+(r.artist||''):rank===6?' · 谱师 '+(r.note_designer||''):'')));
 // Names come first where a name is asked for. Elsewhere a full name follows the songs of that very title, the others follow every song found by title.
 const after=rank=>{const at=songs.findIndex(v=>v.rank>rank);return role?0:at<0?list.length:at;},full=names.filter(v=>!v.rank);
 list.splice(after(4),0,...names.filter(v=>v.rank).map(nameButton));list.splice(after(0),0,...full.map(nameButton));
 // The newest songs can join while the player moves through the list with the arrow keys.
 const chosen=result.contains(document.activeElement)&&document.activeElement;
 result.hidden=false;result.scrollTop=0;
 result.innerHTML=list.join('')||`<small>${loading?'正在读取全部曲目…':'没有匹配的歌，图片上会直接写这段文字'}</small>`;
 if(chosen)[...result.querySelectorAll('button')].find(b=>['arSong','arLevel','arName'].every(k=>b.dataset[k]===chosen.dataset[k]))?.focus();
 // Leaves the most room for the results above an on-screen keyboard.
 if(!finePointer())showInEditor(result.previousElementSibling,true);
}
async function readUpload(input){
 const file=input.files?.[0];if(!file)return;
 const kind=input.id.split('-')[1],index=slotIndex;input.value='';
 if(!/^image\/(jpeg|png|webp)$/i.test(file.type)||file.size>20*1024*1024){status('请选择 20 MB 以内的 PNG、JPEG 或 WebP 图片');return;}
 const url=URL.createObjectURL(file);
 try{
  const img=await loadImage(url);if(!img)throw Error('decode');
  const c=document.createElement('canvas'),ctx=c.getContext('2d');
  const factor=Math.min(1,512/Math.max(img.width,img.height));
  c.width=kind==='sticker'?Math.max(1,Math.round(img.width*factor)):400;
  c.height=kind==='sticker'?Math.max(1,Math.round(img.height*factor)):400;
  ctx.imageSmoothingQuality='high';cover(ctx,img,0,0,c.width,c.height);
  const data=c.toDataURL('image/webp',.94);
  if(kind==='sticker'){addLayer({kind:'image',imageData:data,aspect:c.width/c.height});return;}
  if(kind==='avatar')Object.assign(draft,{avatarData:data,avatarId:'',showAvatar:true});else setSlot(index,{imageData:data});
  changed();editor();
 }catch{status('图片读取失败，请换一张 PNG 或 JPEG');}finally{URL.revokeObjectURL(url);images.delete(url);}
}
function onInput(e){
 const el=e.target,path=el.dataset.arField;
 if(!path)return;
 const value=el.type==='checkbox'?el.checked:el.type==='range'?Number(el.value):el.value;
 const [root,index,key]=path.split('.');
 setAt(path,value);
 if(index===undefined)markEdited(path);
 if(path==='ratingStart')syncMonths();
 if(root==='tiles')markEdited('tiles');
 if(root==='picks'){
  const v=draft.picks[index];
  if(!['label','showScore',...Object.keys(ADJUST)].includes(key))takeOver(v);
  if(ADJUST[key])el.closest('label').querySelector('output').value=ADJUST[key][4](value);
  if(key==='label')dialog.querySelector('.ar-titles').innerHTML=titleButtons();
  // Typing over a chosen song turns the entry back into plain text.
  if(key==='caption'&&slotKind(v)==='text'){if(v.songId){Object.assign(v,{songId:'',origin:'',level:'',badge:'',score:'',lamp:'',onlyIn:'',manual:false});dialog.querySelector('.ar-slot-extra').innerHTML=slotExtra();}void searchSongs(value);}
  if(key==='showScore'||key==='caption'&&adjustable(v)!==Boolean(dialog.querySelector('.ar-adjust')))dialog.querySelector('.ar-slot-extra').innerHTML=slotExtra();
  if(key==='score'||key==='lamp'){
   // AJC and 1,010,000 always come together.
   const full=scoreValue(v.score)===MAX_SCORE;
   if(key==='lamp'){if(value==='AJC')v.score=String(MAX_SCORE);else if(full)v.score='';}
   else if(full)v.lamp='AJC';else if(v.lamp==='AJC'&&scoreValue(value))v.lamp='AJ';
   v.manual=true;v.badge=manualBadge(v);
   const other=key==='score'?'lamp':'score';dialog.querySelector(`[data-ar-field="picks.${index}.${other}"]`).value=v[other];
   dialog.querySelector('.ar-restore').hidden=!hasScore(rowOf(v)||{});
  }
  const row=dialog.querySelector(`[data-ar-slot="${index}"]`);row.innerHTML=slotRow(v,Number(index));row.classList.toggle('is-empty',!slotFilled(v));
 }
 if(root==='layers'){
  const out=el.closest('label').querySelector('output');if(out)out.value=percent(value);
  if(key==='value')dialog.querySelector('#ar-select-layer').selectedOptions[0].textContent=(selected+1)+' · '+layerName(draft.layers[selected]);
 }
 changed();
}
async function onClick(e){
 const b=e.target.closest('button');if(!b)return;
 const data=b.dataset;
 if(data.arTab)return openTab(data.arTab);
 if(data.arLayout){draft.layout=data.arLayout;selected=-1;changed();editor();dialog.querySelector('.ar-preview').scrollTop=0;return;}
 if(data.arTheme){draft.theme=data.arTheme;markEdited('theme');changed();editor();return;}
 if(data.arTrophyMode){
  if(draft.trophyMode===data.arTrophyMode)return;
  draft.trophyMode=data.arTrophyMode;draft.trophyArt='';draft.trophySiteItem=null;
  if(draft.trophyMode==='custom')markEdited('trophyText');
  else {draft.edited=draft.edited.filter(k=>k!=='trophyText');resetTrophy(draft);}
  changed();editor();return;
 }
 if(data.arStat!==undefined){
  const at=draft.tiles.findIndex(t=>t.auto===data.arStat);
  if(!data.arStat)draft.tiles.push({auto:'',label:'',value:'',caption:''});
  else if(at>=0)draft.tiles.splice(at,1);else draft.tiles.push(tileFor(data.arStat));
  markEdited('tiles');changed();editor();
  if(!data.arStat)dialog.querySelector('.ar-tile:last-child input').focus();
  return;
 }
 if(data.arSource!==undefined){
  const id=data.arSource,{all,chosen}=scoreSource(),on=chosen.map(s=>s.id);
  if(on.includes(id)&&on.length<2){status('至少保留一个数据源');return;}
  draft.sourcesOff=[...draft.sourcesOff.filter(v=>!all.some(s=>s.id===v)),...all.map(s=>s.id).filter(v=>on.includes(v)===(v===id))];
  changed();await refresh();return;
 }
 if(data.arMonth!==undefined){
  const m=Number(data.arMonth),off=draft.monthsOff;
  draft.monthsOff=off.includes(m)?off.filter(v=>v!==m):[...off,m];
  changed();syncMonths();dialog.querySelector(`[data-ar-month="${m}"]`).focus({preventScroll:true});return;
 }
 if(data.arRemoveTile!==undefined){draft.tiles.splice(Number(data.arRemoveTile),1);markEdited('tiles');changed();editor();return;}
 if(data.arTitle!==undefined){
  if(data.arPick!==undefined)setAside(Number(data.arPick));
  else {addPick(data.arTitle);if(!data.arTitle){openSlot(draft.picks.length-1,true);return;}}
  changed();editor();dialog.querySelector(`[data-ar-title="${CSS.escape(data.arTitle)}"]`)?.focus({preventScroll:true});return;
 }
 if(data.arStep){openSlot(slotIndex+Number(data.arStep),finePointer());return;}
 if(data.arOption){
  const old=draft.picks[slotIndex],auto=bestKey(old),{label,note,showScore}=old;
  draft.picks[slotIndex]={...slotContent(),label,note,showScore,auto,...found[auto].options[data.arOption],pinned:true};draft.off=draft.off.filter(k=>k!==auto);
  changed();editor();showOption();dialog.querySelector('.ar-options [aria-pressed="true"]').focus({preventScroll:true});return;
 }
 if(data.arName||data.arSong){
  const row=songPool().find(v=>String(v.id)===data.arSong&&String(v.level_index)===data.arLevel);
  setSlot(slotIndex,data.arName?{caption:data.arName}:songSlot(row));changed();editor();showInEditor(dialog.querySelector('.ar-slot-form'));
  dialog.querySelector('[data-ar-step="1"]:enabled')?.focus({preventScroll:true});return;
 }
 if(data.arSlot!==undefined){
  const i=Number(data.arSlot);
  if(slotIndex!==i){openSlot(i);dialog.querySelector(`[data-ar-slot="${i}"]`).focus({preventScroll:true});return;}
  slotIndex=-1;editor();dialog.querySelector(`[data-ar-slot="${i}"]`).focus({preventScroll:true});return;
 }
 if(data.arCategory){category=data.arCategory;editor();return;}
 if(data.arPart)return addLayer({kind:'part',variant:category,value:data.arPart});
 if(data.arColor!==undefined){draft.layers[selected].color=data.arColor;changed();editor();return;}
 const action=data.arAction;if(!action)return;
 if(action==='zoom'){if(selected>=0)selectLayer(-1);else zoom();}
 else if(action==='add-text')addLayer({kind:'text',value:'明年见'});
 else if(action==='more-titles'){moreTitles=!moreTitles;editor();dialog.querySelector('[data-ar-action="more-titles"]').focus({preventScroll:true});}
 else if(action==='reset-place'){Object.assign(draft.picks[slotIndex],placement(slotContent()));changed();syncAdjuster();}
 else if(action==='slot-text'){
  if(slotKind(draft.picks[slotIndex])!=='text'){setSlot(slotIndex,{});changed();editor();}
  dialog.querySelector('.ar-slot-form [data-ar-field$=".caption"]').focus({preventScroll:true});
 }
 else if(action==='profile-score'){draft.picks[slotIndex]=readScore({...draft.picks[slotIndex],manual:false});changed();editor();dialog.querySelector('[data-ar-field$=".score"]').focus({preventScroll:true});}
 else if(action==='clear-slot'){setSlot(slotIndex,{note:''});changed();editor();}
 else if(action==='delete-slot'){removePick(slotIndex);changed();editor();}
 else if(action==='profile-avatar'){draft.avatarData=draft.avatarId='';changed();editor();}
 else if(action==='library'||action==='avatar'){
  const slot=activeTab==='content'?slotIndex:-1,head=action==='avatar';
  const choose=id=>{
   if(!head)return chooseCharacter(id,slot);
   Object.assign(draft,{avatarId:id,avatarData:'',showAvatar:true});changed();editor();
  };
  try{await openAvatarLibrary('mychara',{selected:head?draft.avatarId:slot>=0?draft.picks[slot].avatarId:'',onChoose:choose});}catch(err){status(err.message);}
 }
 else if(action==='presets')void openPresets();
 else if(action==='sources'){renderAccountCenter();show('siteAccountDialog');}
 else if(action==='retry'){if(queryError)ensureQueryCatalog(true);void refresh(true);}
 else if(action==='reset'){if(confirmed(b,'确认清空'))replaceDraft(defaults());}
 else if(action==='save'||action==='copy'){b.disabled=true;try{await exportImage(action==='copy');}catch(err){status('导出失败：'+err.message);}finally{b.disabled=false;}}
 else layerAction(action);
}
// What cannot be undone asks once: the first click changes the button into the question, the second one answers it.
let asking=null;
function confirmed(button,question){
 const again=asking?.button===button,calm=()=>{clearTimeout(asking.timer);delete asking.button.dataset.confirm;asking.button.textContent=asking.text;asking=null;};
 if(asking)calm();
 if(again)return true;
 asking={button,text:button.textContent,timer:setTimeout(calm,4000)};button.dataset.confirm='1';button.textContent=question;
 return false;
}
function replaceDraft(next){draft=next;selected=slotIndex=-1;editor();void refresh();}
// Presets hold whole reports with their uploaded pictures, which is more than localStorage has room for.
const PRESETS=[1,2,3];
function presetStore(mode,act){
 return new Promise((resolve,reject)=>{
  const open=indexedDB.open('chuni-annual-report',1);
  open.onupgradeneeded=()=>open.result.createObjectStore('presets',{keyPath:'slot'});
  open.onerror=()=>reject(open.error);
  open.onsuccess=()=>{
   const db=open.result,tx=db.transaction('presets',mode),request=act(tx.objectStore('presets'));
   tx.oncomplete=()=>{db.close();resolve(request.result);};tx.onabort=()=>{db.close();reject(tx.error);};
  };
 });
}
async function openPresets(){
 let d=document.getElementById('ar-presets');
 if(!d){
  d=document.createElement('dialog');d.id='ar-presets';d.className='ar-presets';d.setAttribute('aria-labelledby','ar-presets-title');
  d.innerHTML='<form method="dialog" class="dialoghead"><h2 id="ar-presets-title">预设</h2><button class="btn small">关闭</button></form><div class="ar-preset-list"></div><p class="ar-status" role="status" aria-live="polite"></p>';
  d.addEventListener('click',e=>{const b=e.target.closest('[data-ar-preset]');if(b)void usePreset(d,b);});
  document.body.append(d);
 }
 d.querySelector('.ar-status').textContent='';
 await showPresets(d);DialogStack.open(d);
}
async function showPresets(d){
 let list=[];
 try{list=await presetStore('readonly',store=>store.getAll());}catch{d.querySelector('.ar-status').textContent='当前浏览器不能保存预设';}
 d.presets=new Map(list.map(v=>[v.slot,v]));
 const button=(slot,act,label,style='')=>`<button type="button" class="btn small ${style}" data-ar-preset="${act}" data-slot="${slot}">${label}</button>`;
 d.querySelector('.ar-preset-list').innerHTML=PRESETS.map(slot=>{
  const v=d.presets.get(slot),time=v&&new Date(v.time).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
  return `<section class="ar-preset" aria-label="预设 ${slot}"><div class="ar-preset-picture">${v?`<img src="${html(v.image)}" alt="预设 ${slot} 的图片">`:'空'}</div><div class="ar-preset-text"><b>预设 ${slot}</b><small>${v?html(time):'还没有保存'}</small></div>
  <div class="ar-inline">${v?button(slot,'load','加载','gold')+button(slot,'save','覆盖')+button(slot,'remove','删除'):button(slot,'save','保存当前报告')}</div></section>`;
 }).join('');
}
async function usePreset(d,button){
 const slot=Number(button.dataset.slot),act=button.dataset.arPreset,held=d.presets.get(slot),now=JSON.stringify(draft),say=d.querySelector('.ar-status');
 if(act==='load'){
  // Nothing is lost when the report on screen is itself one of the presets.
  if(![...d.presets.values()].some(v=>v.draft===now)&&!confirmed(button,'确认替换'))return;
  DialogStack.close(d);replaceDraft(normalize(JSON.parse(held.draft)));return;
 }
 if(held&&!confirmed(button,act==='save'?'确认覆盖':'确认删除'))return;
 d.querySelectorAll('[data-ar-preset]').forEach(b=>{b.disabled=true;});
 try{
  if(act==='save'){const image=await smallPicture();await presetStore('readwrite',store=>store.put({slot,time:Date.now(),image,draft:now}));}
  else await presetStore('readwrite',store=>store.delete(slot));
  say.textContent=act==='save'?`已保存到预设 ${slot}`:`已删除预设 ${slot}`;
 }catch{say.textContent='没有保存成功，浏览器的存储空间可能不足';}
 await showPresets(d);d.querySelector(`[data-slot="${slot}"]`).focus({preventScroll:true});
}
async function smallPicture(){
 const {full}=await paint(copyDraft(draft)),factor=480/Math.max(full.width,full.height),c=document.createElement('canvas');
 c.width=Math.round(full.width*factor);c.height=Math.round(full.height*factor);
 const ctx=c.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(full,0,0,c.width,c.height);
 return c.toDataURL('image/jpeg',.85);
}
function makeDialog(){
 const d=document.createElement('dialog');d.id='annualReportDialog';d.className='ar-dialog';d.setAttribute('aria-labelledby','ar-title');
 d.innerHTML=`<form method="dialog" class="dialoghead"><h2 id="ar-title">年度报告</h2><button class="btn small">关闭</button></form>
 <div class="ar-workspace">
  <section class="ar-preview" aria-label="预览"><div class="ar-surface"><canvas id="ar-canvas" role="img" aria-label="年度报告图片"></canvas><button type="button" class="ar-open" data-ar-action="zoom" title="点击放大" aria-label="放大预览"></button><div class="ar-layers"></div></div></section>
  <section class="ar-editor">
   <div class="ar-tabs" role="tablist" aria-label="编辑内容">${TABS.map(([id,label])=>`<button type="button" id="ar-tab-${id}" data-ar-tab="${id}" role="tab" aria-controls="ar-editor-panel">${label}</button>`).join('')}</div>
   <div class="ar-editor-body" id="ar-editor-panel" role="tabpanel"></div>
  </section>
 </div>
 <footer class="ar-actions"><div class="ar-about"><p><span class="ar-status" role="status" aria-live="polite"></span></p><button type="button" class="btn small" data-ar-action="retry" hidden>重试</button></div><div class="ar-buttons">${actionButton('presets','预设')}${actionButton('reset','重新填写')}${actionButton('copy','复制图片')}<button type="button" class="btn gold small" data-ar-action="save">保存图片</button></div></footer>`;
 document.body.append(d);dialog=d;canvas=d.querySelector('canvas');
 bindDrag(d.querySelector('.ar-layers'),d.querySelector('.ar-preview'));
 d.addEventListener('keydown',e=>{
  const path=e.target.dataset?.arField||'',results=d.querySelector('.ar-song-results');
  if(e.key==='Enter'&&!e.isComposing&&/^picks\..*\.(label|caption|note|score)$/.test(path)){
   e.preventDefault();
   if(path.endsWith('.label'))d.querySelector('.ar-slot-form [data-ar-field$=".caption"]').focus();
   else if(slotIndex<draft.picks.length-1)openSlot(slotIndex+1,true);
   return;
  }
  if(['ArrowDown','ArrowUp'].includes(e.key)&&results&&!results.hidden&&(path.endsWith('.caption')||results.contains(e.target))){
   const hits=[...results.querySelectorAll('button')],to=hits.indexOf(e.target)+(e.key==='ArrowDown'?1:-1);
   e.preventDefault();(hits[to]||(to<0?d.querySelector('.ar-slot-form [data-ar-field$=".caption"]'):e.target)).focus();return;
  }
  const tab=e.target.closest('[data-ar-tab]');if(!tab||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  e.preventDefault();const tabs=[...d.querySelectorAll('[data-ar-tab]')];let i=tabs.indexOf(tab);i=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;tabs[i].click();tabs[i].focus();
 });
 d.addEventListener('input',onInput);
 d.addEventListener('change',e=>{
  if(RATINGS.includes(e.target.dataset.arField)){
   const key=e.target.dataset.arField,typed=draft[key].trim(),value=ratingValue(typed);
   if(typed&&!value)status('Rating 请填数字，例如 16.05');
   else {
    // Emptying the current Rating goes back to the one of the profile.
    if(key==='ratingNow'&&!typed)draft.edited=draft.edited.filter(k=>k!==key);
    draft[key]=e.target.value=value||(key==='ratingNow'&&!typed?profileRating:'');syncMonths();changed();
   }
  }
  if(Object.hasOwn(NUMBERS,e.target.dataset.arField||'')){
   const key=e.target.dataset.arField,typed=draft[key].trim(),value=wholeNumber(key,typed);
   if(typed&&!value)status(`请填不超过 ${count(NUMBERS[key])} 的整数`);
   else {
    // An empty level goes back to the one of the profile; stars and plays may stay empty.
    if(key==='level'&&!typed){draft.edited=draft.edited.filter(k=>k!=='level'&&k!=='reborn');Object.assign(draft,{level:profileNumbers.level,reborn:profileNumbers.reborn});dialog.querySelector('#ar-reborn').value=draft.reborn;}
    else draft[key]=value;
    e.target.value=draft[key];changed();
   }
  }
  if(/^picks\..*\.score$/.test(e.target.dataset.arField||'')&&e.target.value.trim()&&!scoreValue(e.target.value))status('分数请填 1 到 1,010,000 之间的整数');
  if(e.target.id==='ar-select-layer')selectLayer(Number(e.target.value));
  else if(e.target.type==='file')void readUpload(e.target);
 });
 d.addEventListener('click',onClick);
 d.addEventListener('focusin',e=>{if(e.target.dataset.arField?.startsWith('notes.'))reveal('notes');});
 // Escape closes the innermost open part first: search results, slot form, selected sticker.
 DialogStack.registerLayer(d,()=>{
  const results=d.querySelector('.ar-song-results');
  if(results&&!results.hidden){results.hidden=true;searchGeneration++;return true;}
  if(slotIndex>=0){slotIndex=-1;editor();return true;}
  if(selected>=0){selectLayer(-1);return true;}
  return false;
 });
 new ResizeObserver(()=>{showScene();if(!drag&&draft)handles();}).observe(d.querySelector('.ar-surface'));
 return d;
}
async function exportBlob(){
 const copy=copyDraft(draft);await pendingRender;
 // Export a private snapshot, so edits made while assets load cannot produce a mismatched image.
 const {full}=await paint(copy);
 return new Promise((resolve,reject)=>full.toBlob(b=>b?resolve(b):reject(Error('图片编码失败')),'image/png'));
}
async function exportImage(copy){
 // The clipboard promise must be created inside the click, before drawing finishes.
 const blob=exportBlob();
 if(copy&&navigator.clipboard?.write&&typeof ClipboardItem!=='undefined'){
  try{await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);status('图片已复制');return;}catch{}
 }
 await saveBlob(await blob);
 if(copy)status('当前浏览器不支持复制，已改为保存图片');
}
async function saveBlob(blob){
 if(/MicroMessenger|QQ\/|MQQBrowser/i.test(navigator.userAgent)){
  if(typeof openWeChatLongPressOverlay127!=='function')await window.ensureChunk198('export');
  const src=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(blob);});await openWeChatLongPressOverlay127(src,'年度报告 · 长按保存');return;
 }
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='DeepChuni_AnnualReport_'+YEAR+'.png';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);status('图片已保存');
}
// Opens synchronously from the finished drawing and pans with native scrolling, so a slow
// device can neither queue several opens nor lose the close button.
function zoom(){
 if(!scene)return;
 let d=document.getElementById('ar-lightbox');
 if(!d){
  d=document.createElement('dialog');d.id='ar-lightbox';d.className='ar-lightbox';d.setAttribute('aria-label','年度报告大图');
  d.innerHTML='<div class="ar-zoom-stage"><canvas></canvas></div><button type="button" class="ar-lb-close">关闭</button>';
  document.body.append(d);
  const stage=d.querySelector('.ar-zoom-stage'),view=d.querySelector('canvas');
  let width=0,fit=0,near=0,pinch=null,pan=null,moved=false;
  const measure=()=>{
   const ratio=view.width/view.height,w=stage.clientWidth,h=stage.clientHeight;
   fit=Math.min(w,h*ratio);near=Math.max(Math.min(Math.max(fit*2,Math.min(view.width,h*ratio)),view.width),fit*1.5);
  };
  // Keep the picture point under (x, y) in place while its size changes.
  const resize=(next,x,y)=>{
   const before=view.getBoundingClientRect(),u=(x-before.left)/before.width,v=(y-before.top)/before.height;
   width=clamp(next,fit,near*2);view.style.width=width+'px';d.dataset.zoom=width>fit+1?'in':'fit';
   const after=view.getBoundingClientRect();
   stage.scrollLeft+=after.left+u*after.width-x;stage.scrollTop+=after.top+v*after.height-y;
  };
  d.fitView=()=>{measure();resize(fit,0,0);};
  d.querySelector('.ar-lb-close').onclick=()=>DialogStack.close(d);
  stage.onclick=e=>{
   if(moved){moved=false;return;}
   if(e.target!==view)DialogStack.close(d);
   else resize(width>fit+1?fit:near,e.clientX,e.clientY);
  };
  stage.onpointerdown=e=>{moved=false;if(e.pointerType==='mouse'&&e.button===0)pan={x:e.clientX,y:e.clientY,left:stage.scrollLeft,top:stage.scrollTop};};
  stage.onpointermove=e=>{
   if(!pan)return;
   if(!e.buttons){pan=null;return;}
   const dx=e.clientX-pan.x,dy=e.clientY-pan.y;if(Math.hypot(dx,dy)>5)moved=true;
   stage.scrollLeft=pan.left-dx;stage.scrollTop=pan.top-dy;
  };
  stage.onpointerup=()=>{pan=null;};
  const touches=e=>{const [a,b]=e.touches;return {size:Math.hypot(b.clientX-a.clientX,b.clientY-a.clientY)||1,x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2};};
  stage.addEventListener('touchstart',e=>{pinch=e.touches.length===2?{...touches(e),width}:null;},{passive:true});
  stage.addEventListener('touchmove',e=>{
   if(!pinch||e.touches.length!==2)return;
   e.preventDefault();const now=touches(e);resize(pinch.width*now.size/pinch.size,now.x,now.y);
  },{passive:false});
  stage.addEventListener('wheel',e=>{if(!e.ctrlKey)return;e.preventDefault();resize(width*Math.exp(-e.deltaY/200),e.clientX,e.clientY);},{passive:false});
  window.addEventListener('resize',()=>{if(d.open)d.fitView();});
  // Release the bitmap as soon as the picture is closed.
  d.addEventListener('close',()=>{if(!d.open&&!DialogStack.isPromoting(d))view.width=view.height=0;});
 }
 const view=d.querySelector('canvas');view.width=scene.full.width;view.height=scene.full.height;view.getContext('2d').drawImage(scene.full,0,0);
 DialogStack.open(d);d.fitView();
}
window.openAnnualReportDialog=function(){
 if(!isAnnualReportVisible())return;
 if(!dialog)makeDialog();
 if(!draft){try{draft=normalize(JSON.parse(localStorage.getItem(DRAFT_KEY)||'null'));}catch{draft=defaults();}}
 if(typeof activityEconomyOn==='function'&&activityEconomyOn()){
  if(typeof window.drawPrismSiteTrophy!=='function'){
   window.ensureActivityHubChunk198?.().then(()=>{if(dialog?.open)schedule();}).catch(()=>{});
  }
  if(siteUser&&!siteTrophiesByName.size){
   api('/api/collectibles/me').then(d=>{
    let loaded=false;
    for(const it of (d?.items||[])){
     if(it.type==='site_trophy'&&it.name){siteTrophiesByName.set(it.name,it);loaded=true;}
    }
    if(loaded&&dialog?.open)schedule();
   }).catch(()=>{});
  }
 }
 // Artwork that failed to load gets another chance each time the report is opened.
 missing.forEach(url=>images.delete(url));missing.clear();
 activeTab='content';selected=slotIndex=-1;editor();dialog.querySelector('.ar-editor-body').scrollTop=0;DialogStack.open(dialog);void refresh();
};
// A merged source or the catalog can arrive while the report is open.
document.addEventListener('chuni:profile-data',()=>{if(dialog?.open)void refresh();});
// The source, or how sources are merged, may have changed in the window opened from the report.
document.addEventListener('close',e=>{if(e.target.id==='siteAccountDialog'&&dialog?.open&&!e.target.open&&!DialogStack.isPromoting(e.target))void refresh();},true);

// Canvas primitives. Text is measured at its final font, including Chinese and Japanese glyphs.
function font(ctx,size,weight=500){ctx.font=`${weight} ${size}px ${FONT}`;}
function fitFontSize(ctx,text,width,max,min=12,weight=500){let size=max;font(ctx,size,weight);while(size>min&&ctx.measureText(String(text)).width>width){size--;font(ctx,size,weight);}return size;}
function truncateText(ctx,text,width){
 const s=String(text??'');if(ctx.measureText(s).width<=width)return s;
 const chars=Array.from(s);let lo=0,hi=chars.length;
 while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(ctx.measureText(chars.slice(0,mid).join('')+'…').width<=width)lo=mid;else hi=mid-1;}
 return lo?chars.slice(0,lo).join('')+'…':'';
}
function text(ctx,value,x,y,width,size=24,color='#f5f7ff',weight=500,min=12,align='left'){
 ctx.save();ctx.textBaseline='alphabetic';ctx.textAlign=align;
 const str=String(value??'').replace(/[\r\n]+/g,' ');
 const fitted=fitFontSize(ctx,str,width,size,min,weight),shown=truncateText(ctx,str,width);ctx.fillStyle=color;
 ctx.fillText(shown,x+(align==='center'?width/2:align==='right'?width:0),y);
 const used=ctx.measureText(shown).width;ctx.restore();return {width:used,size:fitted};
}
// Latin and katakana words stay whole, and closing punctuation never starts a line.
function wrapLines(ctx,value,width){
 const lines=[],fits=str=>ctx.measureText(str).width<=width;let line=[];
 const flush=()=>{lines.push(line.join('').trimEnd());line=[];};
 for(const token of String(value??'').replace(/\r/g,'').trim().match(/\n|[\w'’.,:%+#&/-]+|[ァ-ヺー]+|\s|./gu)||[]){
  if(token==='\n'){flush();continue;}
  if(fits(line.join('')+token)){line.push(token);continue;}
  const carried=/^[，。、！？；：）」』】》…～ー]$/u.test(token)&&line.length>1?line.pop():'';
  if(line.join('').trim())flush();
  let rest=carried+(/^\s$/.test(token)?'':token);
  // A single word wider than the column is the only thing split in the middle.
  while(!fits(rest)&&rest.length>1){
   const chars=Array.from(rest);let n=chars.length-1;while(n>1&&!fits(chars.slice(0,n).join('')))n--;
   lines.push(chars.slice(0,n).join(''));rest=chars.slice(n).join('');
  }
  line=rest?[rest]:[];
 }
 if(line.join('').trim())flush();
 return lines;
}
function gradient(ctx,x,y,w,h,colors){const g=ctx.createLinearGradient(x,y,x+w,y+h);colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g;}
function round(ctx,x,y,w,h,r=20,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}}
function cover(ctx,img,x,y,w,h){const scale=Math.max(w/img.width,h/img.height);ctx.drawImage(img,x+(w-img.width*scale)/2,y+(h-img.height*scale)/2,img.width*scale,img.height*scale);}
function contain(ctx,img,x,y,w,h){const scale=Math.min(w/img.width,h/img.height);ctx.drawImage(img,x+(w-img.width*scale)/2,y+(h-img.height*scale)/2,img.width*scale,img.height*scale);}
function loadImage(url){
 if(!url)return Promise.resolve(null);if(images.has(url))return images.get(url);
 const p=new Promise(resolve=>{const img=new Image();let done=false;const end=v=>{if(done)return;done=true;clearTimeout(timeout);if(!v)missing.add(url);resolve(v);};const timeout=setTimeout(()=>{img.src='';end(null);},8000);img.onload=()=>end(img.naturalWidth?img:null);img.onerror=()=>end(null);img.src=url;});
 images.set(url,p);if(images.size>60)images.delete(images.keys().next().value);return p;
}
function circle(c,x,y,r,fill,stroke,width=1){
 c.beginPath();c.arc(x,y,r,0,Math.PI*2);
 if(fill){c.fillStyle=fill;c.fill();}
 if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke();}
}
function star(c,x,y,r,fill,stroke){
 c.beginPath();
 for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.62:r;c.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q);}
 c.closePath();c.lineJoin='round';c.fillStyle=fill;c.fill();c.strokeStyle=stroke;c.lineWidth=1.5;c.stroke();
}
function line(c,x,y,u,v,color,width=1){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=color;c.lineWidth=width;c.stroke();}
function diamond(c,x,y,r,fill,stroke){
 c.save();c.translate(x,y);c.rotate(Math.PI/4);const a=r/Math.SQRT2;round(c,-a,-a,2*a,2*a,0,fill,stroke);c.restore();
}
function glow(c,x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
function sparkle(c,x,y,r,color){
 c.beginPath();for(let i=0;i<8;i++){const q=i%2?r*.325:r,a=-Math.PI/2+i*Math.PI/4;c.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q);}
 c.closePath();c.fillStyle=color;c.fill();
}
const onLabel=t=>t.mode==='light'?'#ffffff':'#101429';
function glass(c,x,y,w,h,t){
 const light=t.mode==='light',r=18;
 c.save();c.shadowColor=light?t.foil+'25':'#0009';c.shadowBlur=17;c.shadowOffsetY=6;round(c,x,y,w,h,r,t.card);c.restore();
 round(c,x+.5,y+.5,w-1,h-1,r,null,gradient(c,x,y,w,h,[t.accent+'94','#ffffffcf',t.foil+'70',t.third+'88']));
 c.save();round(c,x+1,y+1,w-2,h-2,r-1);c.clip();
 c.fillStyle=gradient(c,x,y,w*.58,h,[light?'#ffffff91':'#ffffff0d','#ffffff00',t.foil+'06','#ffffff00']);c.fillRect(x,y,w,h);
 c.fillStyle=gradient(c,x,y,w,0,[t.accent+'33','#ffffff',t.third+'44','#ffffff']);c.fillRect(x,y+1,w,1);c.restore();
}
function resolveAnnualSiteTrophyItem(s){
 const label=String(s?.trophyText||'').trim();
 if(!label)return null;
 if(s?.trophySiteItem&&String(s.trophySiteItem.name||'').trim()===label)return s.trophySiteItem;
 if(siteTrophiesByName.has(label))return siteTrophiesByName.get(label);
 const eq=typeof session79!=='undefined'?session79?.devEconomy?.equipped:null;
 if(eq){
  for(const k of ['site_trophy','site_trophy_sub1','site_trophy_sub2']){
   if(eq[k]&&String(eq[k].name||'').trim()===label)return eq[k];
  }
 }
 if(/^\/api\/collectibles\/asset\//.test(String(s?.trophyArt||''))){
  return {name:label,plateTone:s.trophyStyle||'rainbow',assetUrl:s.trophyArt};
 }
 return null;
}
function drawPrismAnnualPlate(c,x,y,w,h,s){
 if(typeof window==='undefined'||typeof window.resolveSiteTrophySpec!=='function')return false;
 const label=String(s?.trophyText||'').trim();
 if(!label)return false;
 const siteItem=resolveAnnualSiteTrophyItem(s);
 const spec=siteItem
  ?window.resolveSiteTrophySpec(siteItem)
  :window.resolveSiteTrophySpec({name:label},{exactOnly:true});
 if(!spec)return false;
 const off=document.createElement('canvas');
 if(spec.theme==='xmas'&&spec.xmasStyle&&typeof window.drawXmasSiteTrophy==='function'){
  window.drawXmasSiteTrophy(off,{style:spec.xmasStyle,tier:spec.xmasTier,text:spec.xmasText,width:600,height:88,dpr:3,manageStyle:false});
 }else if(spec.theme==='prism'&&spec.prismId&&typeof window.drawPrismSiteTrophy==='function'){
  window.drawPrismSiteTrophy(off,spec.prismId,{tier:spec.prismTier,text:spec.prismText,width:608,dpr:3,manageStyle:false});
 }else{
  return false;
 }
 c.save();
 c.shadowColor='rgba(16,8,30,0.22)';c.shadowBlur=8;c.shadowOffsetY=2;
 contain(c,off,x,y,w,h);
 c.restore();
 return true;
}
function plate(c,s,x,y,w,h,trophyImg){
 const isCollectibleAsset=/^\/api\/collectibles\/asset\//.test(String(s?.trophyArt||''));
 if(trophyImg&&trophyImg.naturalWidth&&trophyImg.naturalHeight&&!isCollectibleAsset){
  c.save();c.shadowColor='rgba(20,14,38,0.22)';c.shadowBlur=8;c.shadowOffsetY=2;
  contain(c,trophyImg,x,y,w,h);
  c.restore();
  return;
 }
 if(s.trophyMode!=='custom'&&drawPrismAnnualPlate(c,x,y,w,h,s)){
  return;
 }
 const style=plateStyle(s.trophyStyle),[,edge,...colors]=PLATES[style];
 const isUlt=style==='ultima',isNorm=style==='normal';
 const ink={rainbow:'#1b0b3a',platina:'#2c2108',gold:'#2b1200',silver:'#0c2640',copper:'#240e06',normal:'#18181b',ultima:'#111116'}[style]||'#18181b';
 const glowCol={rainbow:'rgba(168,85,247,0.34)',platina:'rgba(196,166,92,0.28)',gold:'rgba(186,106,0,0.34)',silver:'rgba(14,165,233,0.28)',copper:'rgba(194,65,12,0.28)',normal:'rgba(15,23,42,0.10)',ultima:'rgba(24,18,28,0.24)'}[style];
 const r=Math.min(10,Math.round(h*.26));
 c.save();
 c.shadowColor=glowCol;c.shadowBlur=isNorm?6:10;c.shadowOffsetY=2;
 const bg=isUlt?gradient(c,x,y,0,h,colors):isNorm?'#ffffff':gradient(c,x,y,w,h,colors);
 round(c,x,y,w,h,r,bg);
 c.restore();
 c.save();round(c,x,y,w,h,r);c.clip();
 if(isUlt){
  const slant=h*.62,wingTop=Math.round(h*1.04),blackTop=Math.round(h*.34),blackSide=Math.round(h*.52);
  const wing=(x0,y0,x1,y1)=>{const g=c.createLinearGradient(x0,y0,x1,y1);g.addColorStop(0,'#b61646');g.addColorStop(.28,'#ea2b62');g.addColorStop(.54,'#ff7aa2');g.addColorStop(.78,'#cd1a4f');g.addColorStop(1,'#f2386c');return g;};
  c.fillStyle=wing(x,y,x+wingTop,y+h*.6);
  c.beginPath();c.moveTo(x,y);c.lineTo(x+wingTop,y);c.lineTo(x+wingTop-slant,y+h);c.lineTo(x,y+h);c.closePath();c.fill();
  c.fillStyle='#1d1724';
  c.beginPath();c.moveTo(x,y);c.lineTo(x+blackTop,y);c.lineTo(x,y+blackSide);c.closePath();c.fill();
  c.fillStyle=wing(x+w,y+h,x+w-wingTop,y+h*.4);
  c.beginPath();c.moveTo(x+w-wingTop+slant,y);c.lineTo(x+w,y);c.lineTo(x+w,y+h);c.lineTo(x+w-wingTop,y+h);c.closePath();c.fill();
  c.fillStyle='#1d1724';
  c.beginPath();c.moveTo(x+w,y+h);c.lineTo(x+w-blackTop,y+h);c.lineTo(x+w,y+h-blackSide);c.closePath();c.fill();
  c.fillStyle=gradient(c,x,y,0,h*.48,['rgba(255,255,255,0.26)','rgba(255,255,255,0)']);
  c.fillRect(x,y,w,h*.48);
 }else if(!isNorm){
  c.fillStyle=gradient(c,x,y,0,h*.52,['rgba(255,255,255,0.52)','rgba(255,255,255,0.05)']);
  c.fillRect(x,y,w,h*.52);
  c.fillStyle='rgba(255,255,255,0.26)';
  c.beginPath();c.moveTo(x+w*.18,y);c.lineTo(x+w*.27,y);c.lineTo(x+w*.20,y+h);c.lineTo(x+w*.11,y+h);c.closePath();c.fill();
  c.fillStyle='rgba(255,255,255,0.20)';
  c.beginPath();c.moveTo(x+w*.76,y);c.lineTo(x+w*.82,y);c.lineTo(x+w*.75,y+h);c.lineTo(x+w*.69,y+h);c.closePath();c.fill();
 }
 c.restore();
 c.save();
 c.strokeStyle=edge;c.lineWidth=isUlt?2.2:(isNorm?1.6:2);
 round(c,x+.5,y+.5,w-1,h-1,r,null,edge);
 c.strokeStyle=isUlt?'rgba(255,255,255,0.72)':'rgba(255,255,255,0.92)';c.lineWidth=1;
 round(c,x+2,y+2,w-4,h-4,Math.max(2,r-2),null,c.strokeStyle);
 c.restore();
 const padX=isUlt?Math.round(h*1.12):18;
 const fs=Math.round(h*.50);
 text(c,s.trophyText,x+padX,y+h/2+Math.round(fs*.36),Math.max(40,w-padX*2),fs,ink,700,13,'center');
}
function ratingColors(value,dark){
 const n=Number(value);
 if(n>=17)return dark?['#ffb8df','#ffe5ac','#b8f8df','#ade8ff','#ddc4ff','#ffb8df']:['#9d174d','#854d0e','#166534','#075985','#5b21b6','#9d174d'];
 if(n>=16)return dark?['#f0c4e8','#ffe9b4','#b2f2df','#b1deff','#ddceff']:['#83476d','#71551d','#225b4b','#34547a','#654789'];
 if(n>=15.25)return dark?['#ffe5ac','#fff4d4','#ead4a1']:['#71551d','#6b4b12','#71551d'];
 if(n>=14.5)return dark?['#ffdda0','#fff2c4','#ecc687']:['#854d0e','#713f12','#854d0e'];
 if(n>=13.25)return dark?['#cbd5e1','#ffffff','#b7c4d5']:['#475569','#334155','#475569'];
 if(n>=12)return dark?['#f6c4a8','#ffe4ca','#dfa78d']:['#9a3412','#7c2d12','#9a3412'];
 if(n>=10)return dark?['#e9d5ff','#d8b4fe']:['#6b21a8','#581c87'];
 if(n>=7)return dark?['#fecaca','#fca5a5']:['#991b1b','#9f1239'];
 if(n>=4)return dark?['#fed7aa','#fdba74']:['#9a3412','#7c2d12'];
 return dark?['#a7f3d0','#6ee7b7']:['#166534','#065f46'];
}
// Report sections. Every panel uses the same outer margin, gap and inner padding.
// Soft blooms, prism ribbons and starlight over the edition's artwork. Positions are fixed, so a redraw never flickers.
function backdrop(c,s,t,bg,art){
 const [W,H]=SIZES[s.layout],sheet=s.layout==='sheet',light=t.mode==='light';
 c.fillStyle=gradient(c,0,0,W,H,t.base);c.fillRect(0,0,W,H);
 const shown=t.scenic?s.bgOpacity**.15:s.bgOpacity*(sheet?1:light?.76:.6);
 for(const [img,alpha] of [[bg,shown],[art,t.scenic?0:sheet?.28:light?.1:.16]])if(img){c.save();c.globalAlpha=alpha;cover(c,img,0,0,W,H);c.restore();}
 const vignette=c.createRadialGradient(W*.67,160,40,W/2,H*.45,H*.8);
 vignette.addColorStop(0,light?'#ffffff55':'#03081800');vignette.addColorStop(1,light?t.base[2]+(t.scenic?'22':'55'):(t.paper||'#020817')+(t.scenic?'55':'99'));c.fillStyle=vignette;c.fillRect(0,0,W,H);
 if(!t.scenic){glow(c,955,230,440,t.accent+'35');glow(c,72,H*.65,380,t.foil+'35');}
 for(let i=0;i<(sheet?10:5);i++){
  const x=510+i*180;c.fillStyle=gradient(c,x,0,-720,H,[t.foil+'00',light?'#ffffff42':t.third+'12',t.accent+'00']);
  c.beginPath();c.moveTo(x,0);c.lineTo(x+65,0);c.lineTo(x-720,H);c.lineTo(x-860,H);c.closePath();c.fill();
 }
 for(let i=0;i<9;i++)line(c,W,48,0,340+i*175,(i%2?t.accent:t.foil)+(light?'12':'18'));
 for(let i=0;i<(sheet?85:45);i++)sparkle(c,(i*173+39)%W,(i*271+57)%H,i%5===0?7:2,i%3===0?t.accent+'66':light?'#ffffffcc':'#ffffff60');
 for(let i=0;i<38;i++){
  const x=(i*313+58)%W,y=(i*171+134)%H,r=8+i%6*8;glow(c,x,y,r*2,(i%2?t.foil:t.accent)+'23');circle(c,x,y,r,'#ffffff0d','#ffffff24');
 }
 for(const side of [0,W]){
  c.save();c.translate(side,H*.39);if(side)c.scale(-1,1);
  for(let i=0;i<6;i++){c.beginPath();c.moveTo(-30,i*21-200);c.lineTo(166,i*21);c.lineTo(-30,i*21+200);c.strokeStyle=(i%2?t.accent:t.foil)+'30';c.lineWidth=i%3===0?9:2;c.stroke();}
  c.restore();
 }
}
function collectorFrame(c,t,W,H){
 const gleam=t.mode==='light'?'#ffffff':t.accent,metal=gradient(c,0,0,W,H,[t.accent,t.foil,gleam,t.third,t.accent]);
 round(c,18.5,18.5,W-37,H-37,0,null,metal);round(c,26.5,26.5,W-53,H-53,0,null,t.label+'66');
 for(const [x,y,sx,sy] of [[0,0,1,1],[W,0,-1,1],[0,H,1,-1],[W,H,-1,-1]]){
  c.save();c.translate(x,y);c.scale(sx,sy);
  for(const vert of [false,true]){
   c.save();if(vert)c.transform(0,1,1,0,0,0);
   line(c,32,36.5,79,36.5,t.accent);line(c,79,36.5,89,26.5,t.accent);line(c,93,22,144,22,t.foil,2);diamond(c,85,36,3,t.third);c.restore();
  }
  diamond(c,26,26,17,t.base[0],t.accent);diamond(c,26,26,11,metal,gleam);sparkle(c,26,26,8,'#ffffff');c.restore();
 }
 for(const x of [22,W-22]){
  for(let y=168;y<H-160;y+=24)line(c,x-2,y+.5,x+2,y+.5,t.accent+'80');
  for(let i=-1;i<=1;i++)diamond(c,x,H/2+i*20,i?4:8,i?t.foil:t.accent,gleam);
 }
}
// The sheet lies on a single sheet of paper framed by prism stripes. Returns the rim colours for its other rules.
function sheetPaper(c,t){
 const light=t.mode==='light',rim=gradient(c,44,44,1832,992,[t.accent,t.foil,t.third,t.accent]);
 for(const edge of [0,1080]){
  c.save();c.translate(0,edge);if(edge)c.scale(1,-1);
  for(let k=0;k<12;k++){
   const x=150+k*148,hue=[t.foil,t.accent,t.third][k%3];c.fillStyle=gradient(c,x,0,111,38,[hue+'00',hue+'56',hue+'00']);
   c.beginPath();c.moveTo(x,0);c.lineTo(x+176,0);c.lineTo(x+110,44);c.lineTo(x-66,44);c.fill();
   line(c,x+8,3,x-45,40,'#ffffffad',2);sparkle(c,x+98,24,k%3?5:11,light?'#ffffff':hue);
  }
  c.restore();
 }
 c.save();c.shadowBlur=24;c.shadowColor=light?t.foil+'55':'#000b';round(c,44,44,1832,992,32,(light?'#ffffff':t.paper||'#0d1429')+(t.scenic?(light?'94':'40'):light?'cb':'db'),rim);c.restore();
 c.save();round(c,44,44,1832,992,32);c.clip();
 c.shadowColor=t.foil+'55';c.shadowBlur=22;c.lineWidth=9;c.strokeStyle=light?'#ffffff99':'#7c91bb33';c.stroke();c.restore();
 round(c,45.5,45.5,1829,989,31,null,'#ffffffbc');
 return rim;
}
const MARGIN=64,GAP=16,PAD=24;
// Section titles: a numbered chip on the sheet, "01 / title" on the tall layouts.
function heading(c,s,n,label,x,y,w,t){
 if(s.layout==='sheet'){
  round(c,x,y,66,38,12,t.label);
  text(c,'#'+n,x+2,y+28,62,26,onLabel(t),700,20,'center');
  text(c,label,x+83,y+29,w-88,28,t.ink,700,17);
  return;
 }
 text(c,String(n).padStart(2,'0')+'  /  '+label,x,y+28,w,25,t.label,700,16);
}
function levelBadge(c,s,x,y,t,draw){
 const reborn=/^\d{1,3}$/.test(s.reborn.trim())&&Number(s.reborn)>0?s.reborn.trim():'';
 font(c,28,700);const numberW=Math.min(120,c.measureText(s.level).width),starW=reborn?44:0;
 const w=Math.ceil(16+34+starW+numberW+16);
 if(draw){
  round(c,x,y,w,44,12,t.accent+'1f',t.accent+'73');
  text(c,'Lv.',x+16,y+31,32,22,t.muted,700);
  if(reborn){star(c,x+70,y+22,20,'#ffd24d','#a86400');text(c,reborn,x+58,y+28,24,reborn.length>2?13:17,'#3a2200',700,11,'center');}
  text(c,s.level,x+50+starW,y+32,120,28,t.ink,700,16);
 }
 return w;
}
// "总游玩 1,234 次", with the number standing out.
function playsLine(c,s,t,x,y,w,size){
 const parts=[['总游玩 ',t.muted,500],[count(s.plays),t.ink,700],[' 次',t.muted,500]];
 for(;;size--){if(size<=14||parts.reduce((sum,[str,,weight])=>{font(c,size,weight);return sum+c.measureText(str).width;},0)<=w)break;}
 for(const [str,color,weight] of parts){font(c,size,weight);const wide=c.measureText(str).width;text(c,str,x,y,wide+1,size,color,weight,12);x+=wide;}
 return x;
}
// The board lies behind the player and brings its own ink, which stays readable on it in every theme.
function nameBoard(c,s,t,x,y,w,h){
 if(!s.showBoard||!s.board)return t;
 shareCanvasBoard(c,{board:s.board},x,y,w,h,16);
 const {ink,muted,accent}=shareBoardSpec108(s.board);
 return {...t,mode:'light',ink,muted,accent};
}
function identity(c,s,t,imgs,x,y,w,h){
 const k=clamp(h/100,.9,1.3);let tx=x;
 if(s.showAvatar&&imgs.avatar){
  const r=h/2-6,cx=x+h/2,cy=y+h/2,rim=gradient(c,x,y,h,h,[t.accent,'#ffffff',t.foil,t.third,t.accent]);
  glow(c,cx,cy,r+20,t.foil+'70');circle(c,cx,cy,r+5,null,rim,2.5);
  c.save();circle(c,cx,cy,r,t.base[0]);c.clip();cover(c,imgs.avatar,cx-r,cy-r,2*r,2*r);c.restore();
  circle(c,cx,cy,r,null,rim,3);sparkle(c,cx+r*.7,cy-r*.76,9,'#ffffff');tx=x+h+20;
 }
 const tw=x+w-tx,plateH=Math.round(38*k),trophy=s.trophyMode==='custom'?null:imgs.trophy;
 const hasPlate=Boolean(s.trophyText.trim()||trophy),meta=s.playerMeta.trim(),plays=s.plays,aside=meta||plays,nameH=Math.round(50*k);
 const pw=!hasPlate?0:trophy?.naturalHeight?Math.min(tw,plateH*trophy.naturalWidth/trophy.naturalHeight):Math.min(aside?tw*.58:tw,Math.round(430*k));
 const below=hasPlate?plateH:aside?26:0,gap=below?Math.round(9*k):0;
 let top=y+(h-nameH-below-gap)/2;
 const level=s.showLevel&&s.level.trim(),levelW=level?levelBadge(c,s,0,0,t,false)+14:0;
 const emblem=s.showClass&&(imgs.classBase||imgs.classMedal),emblemW=emblem?100+12:0;
 const name=text(c,s.playerName||'玩家',tx,top+nameH*.8,tw-levelW-emblemW,Math.round(44*k),t.ink,700,24);
 let cx=tx+name.width+16;const mid=top+nameH/2;
 if(level){levelBadge(c,s,cx,mid-22,t,true);cx+=levelW-2;}
 if(emblem)for(const img of [imgs.classBase,imgs.classMedal])if(img)contain(c,img,cx,mid-25,100,49);
 top+=nameH+gap;
 if(hasPlate)plate(c,s,tx,top,pw,plateH,trophy);
 // The line about the player sits next to the title plate, or takes its place.
 let left=tx+(hasPlate?pw+16:0);const right=tx+tw,base=top+(hasPlate?plateH/2+7:21);
 // Both of them share the height of the plate on two lines, or one line without a plate.
 const two=hasPlate&&meta&&plays,size=two?Math.round(17*k):21;
 if(plays){const end=playsLine(c,s,t,left,two?top+plateH/2-3:base,right-left,size);if(!hasPlate)left=end+18;}
 if(meta)text(c,meta,left,two?top+plateH/2+size:base,right-left,size,t.muted,500,14);
}
function logoArt(c,t,imgs,x,y,w,h){
 if(!imgs.logo){text(c,'CHUNITHM',x,y+h/2+12,w,32,t.ink,700,18,'center');return;}
 c.save();c.shadowBlur=12;c.shadowColor=t.mode==='light'?t.ink+'55':'#000c';contain(c,imgs.logo,x,y,w,h);c.restore();
}
const titleInk=(c,t,x,y,w,h)=>gradient(c,x,y,w,h,t.mode==='light'?[t.label,t.ink,t.ink,t.label]:[t.accent,'#ffffff',t.third]);
// Tall layouts open with the year set large, followed by the rest of the title.
function masthead(c,s,t,imgs,h,compact){
 const light=t.mode==='light',base=h-(compact?30:44),size=compact?112:148,title=s.title.trim();
 c.fillStyle=gradient(c,0,0,1080,0,(t.scenic?['a6','80','00']:['f2','d9','00']).map(alpha=>(light?'#ffffff':t.base[0])+alpha));
 c.fillRect(42,42,996,h-54);
 const logoW=compact?210:252,right=1016-logoW-24;
 logoArt(c,t,imgs,1016-logoW,compact?52:62,logoW,h-(compact?82:106));
 if(!title.startsWith(YEAR)){text(c,title,72,base-(compact?18:26),right-72,compact?58:70,titleInk(c,t,72,base-90,600,80),700,28);return;}
 const year=text(c,YEAR,66,base,340,size,titleInk(c,t,66,base-size,300,size),700,44),x=66+year.width+42,rest=title.slice(YEAR.length).trim();
 c.fillStyle=gradient(c,0,base-size*.7,0,size*.7,[t.accent,t.foil,t.third]);c.fillRect(x-22,base-size*.7,3,size*.7);
 text(c,rest,x,base-size*.22,right-x,compact?50:60,t.ink,700,26);
}
const ratingShown=s=>s.showRating&&Boolean(s.ratingNow||s.rating2026||s.ratingStart);
const monthName=m=>m?m+' 月':'年初';
// Months come from the uploaded history, with 0 for the start of the year when January is missing.
function trendPoints(s){
 const start=Number(ratingValue(s.ratingStart));
 return s.trend.length>2?[...(start&&s.trend[0][0]>1?[[0,start]]:[]),...s.trend]:[];
}
// Without that history, the three known values still make a curve.
function ratingPoints(s){
 const {ratingStart:start,rating2026:last,ratingNow:now}=s,months=trendPoints(s);
 if(months.length){const shown=months.filter(([m])=>!s.monthsOff.includes(m));return shown.length>1?shown.map(([m,v])=>[monthName(m),v]):[];}
 return !s.flat&&start&&last&&now?[['年初',Number(start)],['2026 结算',Number(last)],['当前',Number(now)]]:[];
}
function ratingBlock(c,s,t,x,y,w,h){
 const points=ratingPoints(s),chart=points.length>0,light=t.mode==='light',lw=chart?Math.min(250,w*.3):w;
 const now=s.ratingNow,last=s.rating2026,start=s.ratingStart,shown=now||last||start;
 // The version change resets Rating, so growth is measured inside 中二节奏2026 only.
 const gain=start&&last?Number(last)-Number(start):NaN,signed=Number.isFinite(gain)?`（${gain>=0?'+':''}${gain.toFixed(2)}）`:'';
 const journey=[start&&'年初 '+start,now&&last&&CN2026+' '+last].filter(Boolean).join('  →  ')+(now?signed:'');
 const pill=chart&&journey?40:0,sub=!chart&&now&&(w>420?journey:[start&&'年初 '+start,last&&'2026 结算 '+last].filter(Boolean).join(' → ')),area=h-(pill?pill+12:0);
 const size=clamp(Math.round((area-(sub?54:28))*.96),34,92),top=y+(area-28-size*.8-(sub?30:0))/2,base=top+30+size*.78;
 const named=text(c,[now?last||start?'当前':'':last?CN2026:'年初','Rating'].filter(Boolean).join(' '),x,top+18,lw,21,t.label,700).width;
 font(c,size,700);const wide=Math.min(lw,c.measureText(shown).width);
 c.save();c.shadowColor=light?'#39275833':'#000a';c.shadowOffsetY=3;c.shadowBlur=2;
 text(c,shown,x,base,lw,size,gradient(c,x,base-size,wide,size*.32,ratingColors(shown,!light)),700,24);c.restore();
 if(sub)text(c,sub,x,base+30,lw,20,t.muted,500,14);
 if(pill){round(c,x,y+h-pill,w,pill,13,t.label);text(c,journey,x+16,y+h-pill+28,w-32,22,onLabel(t),700,14,'center');}
 if(!chart)return;
 // The curve starts right after the number, so that every point has room for its Rating and its month.
 const left=x+Math.max(named,wide)+24.5;line(c,left,y+6,left,y+area-4,t.accent+'55');
 const x0=left+33.5,x1=x+w-22,step=(x1-x0)/(points.length-1),values=points.map(p=>p[1]);
 const digits=Math.min(...values.map(v=>fitFontSize(c,v.toFixed(2),step-6,20,13,700))),months=Math.min(...points.map(p=>fitFontSize(c,p[0],step-6,18,13)));
 const y0=y+digits+9,y1=y+area-digits-31;
 const min=Math.min(...values),span=Math.max(.01,Math.max(...values)-min),hues=[t.accent,t.foil,t.third];
 const pins=points.map(([label,v],i)=>({x:x0+step*i,y:y1-(v-min)/span*(y1-y0),label,value:v.toFixed(2),hue:hues[Math.round(i*2/(points.length-1))]}));
 for(let i=0;i<3;i++)line(c,x0-22,y0+(y1-y0)*i/2,x1+22,y0+(y1-y0)*i/2,t.muted+'34');
 const curve=new Path2D();curve.moveTo(pins[0].x,pins[0].y);
 for(let i=1;i<pins.length;i++){const a=pins[i-1],b=pins[i],mid=(a.x+b.x)/2;curve.bezierCurveTo(mid,a.y,mid,b.y,b.x,b.y);}
 const fill=new Path2D(curve);fill.lineTo(x1,y1+8);fill.lineTo(x0,y1+8);fill.closePath();
 c.fillStyle=gradient(c,0,y0,0,y1-y0+8,[t.foil+'55',t.accent+'05']);c.fill(fill);
 c.save();c.strokeStyle=gradient(c,x0,0,x1-x0,0,hues);c.lineWidth=4;c.shadowBlur=10;c.shadowColor=t.foil+'99';c.stroke(curve);c.restore();
 for(const p of pins){glow(c,p.x,p.y,15,p.hue+'88');circle(c,p.x,p.y,6.5,p.hue,light?'#ffffff':'#10182e',2);circle(c,p.x,p.y,2.2,'#ffffff');}
 pins.forEach((p,i)=>{
  // Above the point, or below it where the curve dips, which keeps the number off the line.
  const below=2*p.y-(pins[i-1]??p).y-(pins[i+1]??p).y>12;
  text(c,p.value,p.x-step/2,below?p.y+13+digits*.72:p.y-13,step,digits,t.ink,700,13,'center');
  text(c,p.label,p.x-step/2,y+area-4,step,months,t.muted,500,13,'center');
 });
}
function tilePanel(c,tile,t,x,y,w,h,i,size){
 const hue=[t.accent,t.foil,t.third][i%3],plate=PLAQUE_WIDTH[TILE_LABELS[tile.auto]]?TILE_LABELS[tile.auto]:'',tier=TIERS[plate];
 if(tier)tierFrame(c,plate,x+3,y+3,w-6,h-6,15,3);
 glass(c,x+(tier?3:0),y+(tier?3:0),w-(tier?6:0),h-(tier?6:0),t);
 for(let k=0;k<3;k++)line(c,x+w-40+k*8,y+24,x+w-32+k*8,y+13,hue+(k?'bb':'66'),3);
 const caption=tile.caption.trim(),pad=w<200?16:20,top=y+(h-26-size-(caption?26:0))/2;
 if(plate)plaque(c,plate,x+pad,top-3,25);else text(c,tile.label,x+pad,top+19,w-pad-46,20,t.label,700,13);
 text(c,tile.value,x+pad,top+26+size*.84,w-2*pad,size,tier?gradient(c,x+pad,0,Math.min(w-2*pad,size*2.6),0,tier[t.mode]):t.ink,700,18);
 const used=caption?text(c,caption,x+pad,top+26+size+20,w-2*pad,18,t.muted,500,13).width:0;
 if(tier&&used<w-2*pad-36){sparkle(c,x+w-30,y+h-26,11,tier.glow+'b0');sparkle(c,x+w-17,y+h-42,6,tier.glow+'90');}
}
function dataRow(c,s,tiles,t,x,y,w,h,joined){
 let left=x,room=w;
 if(joined){const rw=tiles.length?Math.max(s.ratingStart&&s.rating2026?300:236,Math.round(w*.22)):w;glass(c,x,y,rw,h,t);ratingBlock(c,s,t,x+20,y+10,rw-40,h-20);left+=rw+GAP;room-=rw+GAP;}
 // Every value in the row uses the size its longest number needs; only free text may go below that.
 const cell=(room-GAP*(tiles.length-1))/tiles.length,most=clamp(Math.round(h*.34),32,44);
 const size=Math.max(25,Math.min(...tiles.map(tile=>fitFontSize(c,tile.value,cell-(cell<200?32:40),most,18,700))));
 tiles.forEach((tile,i)=>tilePanel(c,tile,t,left+i*(cell+GAP),y,cell,h,i,size));
}
// Choose the column count that gives the largest pictures, either above or beside the text.
const SLOT_TEXT=68,SLOT_GAP=18;
function slotGrid(n,w,h){
 let best={score:-Infinity};
 for(let cols=1;cols<=Math.min(n,Math.floor((w+SLOT_GAP)/180));cols++){
  const rows=Math.ceil(n/cols),cw=(w-SLOT_GAP*(cols-1))/cols,waste=(cols*rows-n)/(cols*rows);
  for(const beside of [false,true]){
   // Pictures that are not separated by a line of text need more room between the rows for their frames.
   const gap=beside?32:SLOT_GAP,ch=(h-gap*(rows-1))/rows,plain=Math.min(440,beside?Math.min(ch,cw*.54,cw-190):Math.min(cw-8,ch-SLOT_TEXT));
   // Text grows with the picture: beside it by its size, below it once the picture is large.
   const k=beside?clamp(Math.min(plain/220,(cw-plain-20)/230),1,1.6):plain>330?1.35:plain>230?1.15:1;
   const side=Math.floor(beside||k===1?plain:Math.min(plain,ch-SLOT_TEXT*k)),cell=beside?side:side+SLOT_TEXT*k;
   // One or two columns that leave wide gaps put the text beside the picture instead.
   if(beside?side<124:cols<3&&cw-side>side*.45)continue;
   const filled=Math.min(1,(cell*rows+gap*(rows-1))/h),wide=beside?Math.min(1,(side+350)/cw):1;
   const score=side*(1-waste*1.2)*(.45+.55*filled)*(.5+.5*wide);
   if(score>best.score)best={score,cols,rows,cw,side,beside,cell,k,gap};
  }
 }
 return best;
}
// The plates of the game's result list, redrawn so that they stay sharp at any size:
// a prism for AJC and SSS+, rainbow stripes on cream for AJ and SSS, yellow for FC.
const PLAQUE_WIDTH={'SSS+':2.5,SSS:2.1,AJC:2.2,AJ:1.8,FC:1.8};
function plaque(c,value,x,y,h){
 const w=PLAQUE_WIDTH[value]*h,prism=value==='AJC'||value==='SSS+',yellow=value==='FC';
 round(c,x,y,w,h,h*.2,yellow?'#7a4300':'#2456c4');round(c,x+1,y+1,w-2,h-2,h*.16,'#ffffff');
 c.save();c.beginPath();c.roundRect(x+2.2,y+2.2,w-4.4,h-4.4,h*.1);c.clip();
 const slant=(left,width,color)=>{c.fillStyle=color;c.beginPath();c.moveTo(left+h*.5,y);c.lineTo(left+width+h*.5,y);c.lineTo(left+width-h*.5,y+h);c.lineTo(left-h*.5,y+h);c.fill();};
 c.fillStyle=gradient(c,x,y,w,0,prism?['#8cc8ff','#d9f0ff','#ff9be6','#ffc0a6','#ffe08a','#fffbd0','#a6ee8a']:yellow?['#ffe800','#ffae1a','#ffc400','#ffef00','#ffe600']:['#fff8ec','#f3f1e6','#fdeacf','#f8f1de']);c.fillRect(x,y,w,h);
 if(prism){slant(x+w*.1,h*.16,'#ffffffc0');slant(x+w*.2,h*.07,'#ffffffa0');slant(x+w*.8,h*.2,'#ffffffb0');}
 else if(!yellow)for(const side of [x-h*.2,x+w-h*.72])['#ff8fa8','#ffd95e','#96ee9d','#8bbcff'].forEach((color,i)=>slant(side+i*h*.23,h*.23,color));
 c.fillStyle=gradient(c,0,y,0,h*.5,['#ffffff99','#ffffff10']);c.fillRect(x,y,w,h*.5);c.restore();
 text(c,value,x+2,y+h*.76,w-4,Math.round(h*.74),yellow?'#2a1500':'#0b2468',700,9,'center');
}
// The three results the game celebrates. "ring" colours the frame, "ink" the number on a light or dark panel.
const TIERS={
 AJC:{ring:['#ff4f9a','#ffa53a','#ffe94a','#3fe08f','#3fc4ff','#a07bff','#ff4f9a','#ffa53a','#ffe94a','#3fe08f','#3fc4ff','#a07bff','#ff4f9a'],glow:'#ff5fc8',sheen:['#ff4fa055','#ffd84a4d','#5dffb04d','#4fc3ff55','#b47bff55'],light:['#8f0d4b','#733600','#125726','#0a4a8a','#5a1fb2'],dark:['#ffb8df','#ffe5ac','#b8f8df','#ade8ff','#ddc4ff']},
 AJ:{ring:['#b86800','#ffd94f','#fffbe2','#ffb21a','#fff3b4','#c87800','#ffe58a','#b86800'],glow:'#ffab00',sheen:['#ffc83a4d','#fff6c838','#ff9d0040','#ffe58a4d'],light:['#733600','#663c00','#733600'],dark:['#ffd45c','#fff3b8','#ffc23d']},
 'SSS+':{ring:['#58c8ff','#ffffff','#b194ff','#ff94d2','#ffffff','#8ff0e0','#58c8ff'],glow:'#8a78ff',sheen:['#7fd6ff42','#ffffff2e','#c9b0ff42','#ffb0dc42'],light:['#0a4a8a','#5426aa','#8c1655'],dark:['#a5e6ff','#e3d3ff','#ffc4e6']}
};
function tierRing(c,tier,x,y,w,h){
 if(!c.createConicGradient)return gradient(c,x,y,w,h,tier.ring);
 const g=c.createConicGradient(-Math.PI*.75,x+w/2,y+h/2);tier.ring.forEach((color,i)=>g.addColorStop(i/(tier.ring.length-1),color));return g;
}
// A glowing metal frame. AJC and AJ also get gems on the corners.
function tierFrame(c,name,x,y,w,h,r,edge){
 const tier=TIERS[name],ring=tierRing(c,tier,x,y,w,h);
 c.save();c.shadowColor=tier.glow;for(const blur of [26,10]){c.shadowBlur=blur;round(c,x-edge,y-edge,w+2*edge,h+2*edge,r+edge,ring);}c.restore();
 round(c,x-edge+.5,y-edge+.5,w+2*edge-1,h+2*edge-1,r+edge,null,'#ffffffd9');if(name==='AJC'){c.lineWidth=2;c.strokeStyle=ring;c.globalAlpha=.75;c.beginPath();c.roundRect(x-edge-4,y-edge-4,w+2*edge+8,h+2*edge+8,r+edge+4);c.stroke();c.globalAlpha=1;}round(c,x-1.5,y-1.5,w+3,h+3,r+1.5,'#ffffff');
}
function tierGems(c,name,x,y,w,h,k){
 const tier=TIERS[name],corners=[[x,y],[x+w,y],[x,y+h],[x+w,y+h]];
 if(name!=='SSS+')corners.forEach(([u,v],i)=>{glow(c,u,v,18*k,tier.glow+'aa');diamond(c,u,v,9*k,tier.ring[(i*2+1)%tier.ring.length],'#ffffff');diamond(c,u,v,4.5*k,'#ffffff');});
 const spots=[[.93,.17,15],[.06,.72,11],[.82,.05,7],[.9,.62,8]].slice(0,name==='AJC'?4:3);
 for(const [u,v,size] of spots){glow(c,x+w*u,y+h*v,size*1.7*k,'#ffffffb0');sparkle(c,x+w*u,y+h*v,size*k,'#ffffff');}
}
// Foil over the cover: coloured light first, then two bright streaks.
function tierSheen(c,name,x,y,s){
 c.save();c.globalCompositeOperation='hard-light';c.fillStyle=gradient(c,x,y,s,s,TIERS[name].sheen);c.fillRect(x,y,s,s);
 c.globalCompositeOperation='screen';
 for(const [at,wide,alpha] of [[.3,.13,'66'],[.47,.04,'59'],[.98,.09,'4d']]){
  c.fillStyle=gradient(c,x+s*(at-.2),y,s*wide,s*wide,['#ffffff00','#ffffff'+alpha,'#ffffff00']);
  c.beginPath();c.moveTo(x+s*at,y);c.lineTo(x+s*(at+wide),y);c.lineTo(x+s*(at+wide-.55),y+s);c.lineTo(x+s*(at-.55),y+s);c.fill();
 }
 c.restore();
}
// "MAS 15.7 · 1,009,821 AJ" is stored as one line; the picture shows its parts separately.
function badgeParts(badge){
 const [,chart='',rest]=/^((?:BAS|ADV|EXP|MAS|ULT|WE)(?: [\d.]+\+?)?)?(?: · | |$)?(.*)$/.exec(badge),[,detail,lamp='']=/^(.*?)(?: ?(AJC|AJ|FC))?$/.exec(rest);
 return {chart,detail,lamp};
}
function tierOf({detail,lamp}){
 const score=/^\d,\d{3},\d{3}$/.test(detail)?Number(detail.replaceAll(',','')):0;
 return {rank:score>=1009000?'SSS+':score>=1007500?'SSS':'',tier:lamp==='AJC'||lamp==='AJ'?lamp:score>=1009000?'SSS+':''};
}
// The score followed by its plates. The most valuable one always stays; the other appears when there is room.
function detailLayout(c,parts,w,k){
 const {detail,lamp}=parts,{rank}=tierOf(parts),size=Math.round(18*k),h=Math.round(20*k),gap=7*k;
 font(c,size,700);const wide=c.measureText(detail).width,width=list=>list.reduce((sum,v)=>sum+PLAQUE_WIDTH[v]*h+gap,0);
 const both=lamp==='AJC'?[lamp]:[rank,lamp].filter(Boolean),best=lamp==='AJ'?'AJ':rank==='SSS+'?rank:lamp||rank;
 const plates=both.length>1&&wide+width(both)>w?[best]:both,taken=width(plates)-(detail?0:gap);
 return {size,h,gap,plates,text:Math.min(w-taken,wide),width:Math.min(w-taken,wide)+Math.max(0,taken)};
}
function slotDetail(c,parts,x,y,w,t,k,center){
 const {size,h,gap,plates,text:dw,width}=detailLayout(c,parts,w,k),{tier}=tierOf(parts);let left=center?x+(w-width)/2:x;
 if(parts.detail){text(c,parts.detail,left,y,dw+1,size,tier?gradient(c,left,0,dw,0,TIERS[tier][t.mode]):t.muted,700,12);left+=dw+gap;}
 for(const v of plates){plaque(c,v,left,y-size*.36-h/2,h);left+=PLAQUE_WIDTH[v]*h+gap;}
}
// The inside of one frame. It covers its own background completely, so it can be painted again while the player moves it.
function slotArt(c,v,img,t,px,y,side,beside,hue){
 const light=t.mode==='light',u=side/168,cx=px+side/2,caption=v.caption.trim(),parts=badgeParts(v.badge.trim()),{tier}=tierOf(parts),bar=img&&caption&&!beside?Math.round(clamp(32*u,26,46)):0;
 c.save();round(c,px,y,side,side,15,gradient(c,px,y,side,side,light?['#ffffff',t.base[1],t.base[3]||t.base[2]]:[t.base[1],t.base[2],t.base[0]]));c.clip();
 for(let j=-1;j<5;j++)line(c,px+j*54*u,y,px+(j*54-112)*u,y+side,hue+'20',12*u);
 diamond(c,cx,y+side/2,72*u,null,hue+'48');diamond(c,cx,y+side/2,64*u,hue+'0b',hue+'35');
 sparkle(c,px+26*u,y+34*u,12*u,hue+'96');sparkle(c,px+143*u,y+132*u,10*u,hue+'ae');
 const cy=y+(side-bar)/2,placed=draw=>{c.save();c.translate(cx+v.dx*side,cy+v.dy*side);c.rotate(v.angle*Math.PI/180);c.scale(v.scale,v.scale);c.translate(-cx,-cy);draw();c.restore();};
 if(img){
  placed(()=>{if(v.avatarId)contain(c,img,px+2,y+3,side-4,side-bar-4);else cover(c,img,px,y,side,side);});
  c.fillStyle=gradient(c,px,y,side*.22,side*.52,['#ffffff42','#ffffff00']);c.fillRect(px,y,side,side);
  if(tier)tierSheen(c,tier,px,y,side);
  if(bar){c.fillStyle='#0c1128ed';c.fillRect(px,y+side-bar,side,bar);if(tier){c.fillStyle=gradient(c,px,0,side,0,TIERS[tier].ring);c.fillRect(px,y+side-bar,side,3);}text(c,caption,px+6,y+side-bar*.29,side-12,Math.round(clamp(18*u,15,25)),'#ffffff',700,12,'center');}
 }else{
  // Without a picture the name itself fills the frame, so it is not repeated below.
  const fs=Math.round(clamp(23*u,14,34));font(c,fs,700);
  const lines=wrapLines(c,caption||'—',side-24).slice(0,4);
  placed(()=>lines.forEach((str,j)=>text(c,str,px+12,y+side/2+fs*.36+(j-(lines.length-1)/2)*fs*1.3,side-24,fs,t.ink,700,12,'center')));
 }
 if(parts.chart){
  const size=Math.round(clamp(16*u,13,20)),bh=Math.round(size*1.6);font(c,size,700);const bw=Math.min(side-14,c.measureText(parts.chart).width+18);
  round(c,px+7,y+7,bw,bh,8,'#0c1128ef',DIFF_COLORS[parts.chart.split(' ')[0]]);
  text(c,parts.chart,px+12,y+7+bh*.73,bw-10,size,'#ffffff',700,11,'center');
  const region=REGIONS[v.onlyIn];
  if(region){
   font(c,size,700);const rw=c.measureText(region).width+18,inline=bw+rw+20<=side,rx=px+7+(inline?bw+6:0),ry=y+7+(inline?0:bh+6);
   round(c,rx,ry,rw,bh,8,'#0c1128ef','#ffffff80');text(c,region,rx+5,ry+bh*.73,rw-10,size,'#ffffff',700,11,'center');
  }
 }
 c.restore();
}
function drawSlot(c,item,t,x,y,w,h,{side,beside,k},i){
 const {v,img}=item,light=t.mode==='light',hue=[t.accent,t.foil,t.third][i%3],px=beside?x+4:x+(w-side)/2;
 const caption=v.caption.trim(),parts=badgeParts(v.badge.trim()),{tier}=tierOf(parts),note=parts.detail||parts.lamp;
 c.save();c.shadowColor=light?'#341c6426':'#0009';c.shadowBlur=13;c.shadowOffsetY=5;
 round(c,px-4,y-4,side+8,side+8,18,t.card,hue+'aa');c.restore();if(tier)tierFrame(c,tier,px,y,side,side,15,6);
 slotArt(c,v,img,t,px,y,side,beside,hue);if(tier)tierGems(c,tier,px,y,side,side,clamp(side/168,.8,1.5));
 Object.assign(item,{x:px,y,side,repaint:next=>slotArt(c,next,img,t,px,y,side,beside,hue)});
 if(!beside){
  text(c,v.label,x,y+side+31*k,w,Math.round(20*k),t.ink,700,13,'center');
  if(note)slotDetail(c,parts,x,y+side+58*k,w,t,k,true);
  return;
 }
 const tx=px+side+22,tw=x+w-tx;let size=Math.round(26*k),all=[];
 if(img&&caption)for(;;size--){font(c,size,700);all=wrapLines(c,caption,tw);if(all.length<3||size<=20)break;}
 const names=all.slice(0,2);let top=y+(h-(26+names.length*34+(note?34:0))*k)/2;
 text(c,v.label,tx,top+19*k,tw,Math.round(20*k),t.label,700,13);top+=30*k;
 names.forEach((str,j)=>{text(c,j===1&&all.length>2?str+'…':str,tx,top+24*k,tw,size,t.ink,700,15);top+=34*k;});
 if(note)slotDetail(c,parts,tx,top+22*k,tw,t,k,false);
}
// How wide the text beside a picture really is, so that a short row can be centred.
function slotTextWidth(c,{v,img},room,k){
 const parts=badgeParts(v.badge.trim()),wide=(str,size,weight)=>{font(c,Math.round(size*k),weight);return c.measureText(str).width;};
 return Math.min(room,Math.max(wide(v.label,20,700),img?wide(v.caption.trim(),26,700):0,detailLayout(c,parts,room,k).width)+2);
}
// Returns the height it used: a panel with only a few items ends after them instead of stretching.
function slotsPanel(c,s,n,list,t,x,y,w,h,fit){
 const sheet=s.layout==='sheet',pad=sheet?0:PAD,head=sheet?58:66,iw=w-2*pad,grid=slotGrid(list.length,iw,h-head-pad),{cols,rows,cw,cell,side,beside,k,gap}=grid;
 const snug=head+pad+cell*rows+40*(rows-1);
 if(fit&&snug<h*.72)h=snug;
 if(!sheet)glass(c,x,y,w,h,t.scenic?{...t,card:t.card.replace(/[\d.]+\)$/,'0.62)')}:t);
 heading(c,s,n,'年度之最',x+pad+(sheet?13:0),y+(sheet?2:14),iw-120,t);
 if(sheet)for(let i=0;i<3;i++)diamond(c,x+w-74+i*23,y+21,8,[t.accent,t.foil,t.third][i]);
 else{const lx=x+pad+230;line(c,lx,y+34,x+w-pad-14,y+34,t.accent+'70');diamond(c,x+w-pad-12,y+34,6,t.accent);}
 // Leftover height goes between the rows so the block keeps equal space above and below.
 const top=y+head,ih=h-head-pad,free=ih-cell*rows,step=cell+Math.min(free/Math.max(1,rows-1),Math.max(gap,free/(rows+.5))),offset=(ih-(step*(rows-1)+cell))/2;
 const block=beside?side+26+Math.max(...list.map(slot=>slotTextWidth(c,slot,cw-side-26,k))):cw;
 list.forEach((item,i)=>{
  // A last row that is not full stays centred.
  const row=Math.floor(i/cols),short=cols-Math.min(cols,list.length-row*cols);
  drawSlot(c,item,t,x+pad+(i%cols+short/2)*(cw+SLOT_GAP)+(cw-block)/2,top+offset+row*step,block,cell,grid,i);
 });
 return h;
}
const NOTE_HEAD=66;
const noteHeight=(c,note,w,size)=>{font(c,size);return NOTE_HEAD+wrapLines(c,note.text,w-2*PAD).length*Math.round(size*1.4)+20;};
function noteRows(notes,cols){const out=[];for(let i=0;i<notes.length;i+=cols)out.push(notes.slice(i,i+cols));return out;}
const notesNeed=(c,notes,w,cols)=>noteRows(notes,cols).reduce((sum,row)=>sum+GAP+Math.max(...row.map(n=>noteHeight(c,n,(w-GAP*(row.length-1))/row.length,24))),-GAP);
function notesArea(c,s,first,notes,t,x,y,w,h,cols,cut){
 const rows=noteRows(notes,cols),need=rows.map(row=>Math.max(...row.map(n=>noteHeight(c,n,(w-GAP*(row.length-1))/row.length,24))));
 const room=h-GAP*(rows.length-1),sum=need.reduce((a,b)=>a+b,0),least=Math.min(room/rows.length,146);
 const spare=sum-least*rows.length;
 const heights=need.map(v=>sum<=room?v+(room-sum)/rows.length:spare>0?least+(room-least*rows.length)*Math.max(0,v-least)/need.reduce((a,b)=>a+Math.max(0,b-least),0):room/rows.length);
 // One text size for every note: the largest at which all of them fit, down to a readable minimum.
 let size=25,top=y;
 const lineRoom=height=>height-NOTE_HEAD-16;
 while(size>20&&rows.some((row,r)=>row.some(note=>{font(c,size);return wrapLines(c,note.text,(w-GAP*(row.length-1))/row.length-2*PAD).length*Math.round(size*1.4)>lineRoom(heights[r]);})))size--;
 rows.forEach((row,r)=>{
  const rh=heights[r],cell=(w-GAP*(row.length-1))/row.length;
  row.forEach((note,i)=>{
   const px=x+i*(cell+GAP),iw=cell-2*PAD,height=Math.min(rh,y+h-top),n=r*cols+i,hue=[t.accent,t.foil,t.third][n%3];
   glass(c,px,top,cell,height,t);round(c,px+1,top+20,5,36,3,hue);
   heading(c,s,first+n,note.title,px+PAD,top+16,iw-44,t);
   sparkle(c,px+cell-36,top+36,12,hue);sparkle(c,px+cell-22,top+21,5,t.foil);
   font(c,size);let lines=wrapLines(c,note.text,iw);
   const lh=Math.round(size*1.4),max=Math.max(1,Math.floor(lineRoom(height)/lh));
   if(lines.length>max){cut.push(note.title);lines=lines.slice(0,max);font(c,size);lines[max-1]=truncateText(c,lines[max-1]+' '.repeat(2),iw-size).trimEnd().replace(/…$/,'')+'…';}
   for(let j=0;j<max;j++)line(c,px+PAD-3,top+NOTE_HEAD+(j+1)*lh+1.5,px+cell-PAD+3,top+NOTE_HEAD+(j+1)*lh+1.5,t.muted+'29');
   lines.forEach((str,j)=>text(c,str,px+PAD,top+NOTE_HEAD+(j+1)*lh-lh*.24,iw,size,t.ink,500,12));
  });
  top+=rh+GAP;
 });
}
// An invitation with the address, then the date. Returns the width when it is set in one block on the right.
function footer(c,t,right,y,size,block){
 const date=new Date().toLocaleDateString('zh-CN').replaceAll('/','.'),left=79,gap=28;
 const dated=text(c,date,right-140,y,140,size,t.muted,500,12,'right').width,edge=right-dated-gap;
 font(c,size,700);const site=c.measureText(SITE).width;font(c,size,500);const lead='想要生成自己的年度报告？来 →',wide=c.measureText(lead).width;
 const x=block?edge-site-wide-10:left;
 text(c,lead,x,y,wide+2,size,t.muted,500);text(c,SITE,x+wide+10,y,site+2,size,t.label,700);
 diamond(c,edge+gap/2,y-size*.34,4,t.accent);
 return right-x;
}
function compose(c,s,t,imgs){
 const tiles=s.tiles.filter(tileFilled),rating=ratingShown(s),chart=rating&&ratingPoints(s).length>0,notes=s.notes.filter(n=>n.text.trim());
 const slots=visibleSlots(s).map((v,i)=>({v,img:imgs.slots[i],pick:s.picks.map(slotFilled).reduce((all,on,at)=>on?[...all,at]:all,[])[i]}));
 return {slots,...(s.layout==='sheet'?composeSheet:composeTall)(c,s,t,imgs,{tiles,rating,chart,notes,slots,cut:[]})};
}
function composeSheet(c,s,t,imgs,{tiles,rating,chart,notes,slots,cut}){
 const rim=sheetPaper(c,t),bottom=976,full=1768;
 // Long or numerous notes get their own column on the right; one or two short ones go under the pictures.
 const row=notes.length?notesNeed(c,notes,full,notes.length):0,split=slots.length>0&&(notes.length>2||row>250),w=split?966:full,x=76;
 // Covers stay large next to a column of text: with two rows of them the curve gives way.
 const flat=split&&slots.length>5?{...s,trend:[],flat:true}:s;if(flat!==s)chart=false;
 let y=67,n=0;
 const hh=split?190:150;
 round(c,70,y,w+12,hh,23,gradient(c,70,y,w,hh,[t.accent+'15',t.foil+'09',t.third+'18']));
 if(split){
  text(c,s.title,92,y+58,w-290,52,titleInk(c,t,92,y+10,560,46),700,26);round(c,94,y+72,w-300,4,2,rim);
  const over=nameBoard(c,s,t,80,y+83,w-8,100);
  // The logo ends above the board.
  logoArt(c,t,imgs,x+w-232,y+6,220,over===t?92:72);identity(c,s,over,imgs,92,y+86,w-32,94);
 }else{
  const tw=720;text(c,s.title,92,y+82,tw,64,titleInk(c,t,92,y+26,640,56),700,28);round(c,94,y+102,tw-10,4,2,rim);
  identity(c,s,nameBoard(c,s,t,846,y+13,718,124),imgs,860,y+22,690,106);logoArt(c,t,imgs,x+w-250,y+15,240,120);
 }
 y+=hh+GAP;
 if(rating||tiles.length){
  if(chart&&!split){
   // Full width has room for the curve and the data side by side.
   const rw=tiles.length?860:w,h=200;glass(c,x,y,rw,h,t);ratingBlock(c,s,t,x+PAD,y+14,rw-2*PAD,h-28);
   if(tiles.length)dataRow(c,s,tiles,t,x+rw+GAP,y,w-rw-GAP,h,false);y+=h+GAP;
  }else{
   if(chart){const h=188;glass(c,x,y,w,h,t);ratingBlock(c,s,t,x+PAD,y+12,w-2*PAD,h-24);y+=h+GAP;}
   if(tiles.length||!chart){const h=chart?96:split?116:136;dataRow(c,flat,tiles,t,x,y,w,h,rating&&!chart);y+=h+GAP;}
  }
 }
 const regions={info:0,content:y,notes:y};
 if(split){
  slotsPanel(c,s,++n,slots,t,x,y,w,bottom-y);line(c,1060.5,85,1060.5,bottom+14,t.accent+'55');
  notesArea(c,s,n+1,notes,t,1080,67,764,bottom-67,1,cut);
 }else{
  const nh=!notes.length?0:slots.length?Math.max(150,row):bottom-y;
  if(slots.length)slotsPanel(c,s,++n,slots,t,x,y,w,bottom-y-(nh?nh+GAP:0));
  if(nh)notesArea(c,s,n+1,notes,t,x,bottom-nh,w,nh,slots.length?notes.length:Math.min(2,notes.length),cut);
 }
 const end=1832-footer(c,t,1832,1009,20,true)-66;
 line(c,88,1002,end,1002,rim,2);for(let j=0;j<6;j++)line(c,end+8+j*7,1007,end+15+j*7,997,j%2?t.foil:t.accent,3);
 return {regions,cut};
}
function composeTall(c,s,t,imgs,{tiles,rating,chart,notes,slots,cut}){
 const [,H]=SIZES[s.layout],compact=s.layout==='card',x=MARGIN,w=952,bottom=H-76,head=compact?164:226;
 // On a 4:5 picture with a lot of text the curve gives way to it.
 if(compact&&slots.length&&notes.length>2)chart=false;
 const flat=chart?s:{...s,trend:[],flat:true};let y=head,n=0;
 masthead(c,s,t,imgs,head,compact);
 const [ih,pad,edge]=compact?[100,16,8]:[130,PAD,10],rh=chart?(compact?172:212):0,hero=ih+2*pad+(rh?rh+20:0);
 glass(c,x,y,w,hero,t);const over=nameBoard(c,s,t,x+edge,y+edge,w-2*edge,ih+2*(pad-edge));identity(c,s,over,imgs,x+PAD,y+pad,w-2*PAD,ih);
 if(rh){const ry=y+hero-rh-(compact?14:20);if(over===t)line(c,x+PAD,ry-10,x+w-PAD,ry-10,t.accent+'40');ratingBlock(c,flat,t,x+PAD,ry,w-2*PAD,rh);}
 y+=hero+GAP;
 if(tiles.length||(rating&&!chart)){const h=compact?112:rating&&!chart?144:120;dataRow(c,flat,tiles,t,x,y,w,h,rating&&!chart);y+=h+GAP;}
 const regions={info:0,content:y,notes:y},h=bottom-y,cols=notes.length>1?2:1;
 if(slots.length){
  const nh=notes.length?clamp(notesNeed(c,notes,w,cols),146,h-GAP-Math.max(slots.length>5?470:290,compact?0:h*.5)):0;
  y+=slotsPanel(c,s,++n,slots,t,x,y,w,h-(nh?nh+GAP:0),true)+GAP;regions.notes=y;
  if(nh)notesArea(c,s,n+1,notes,t,x,y,w,nh,cols,cut);
 }else if(notes.length)notesArea(c,s,1,notes,t,x,y,w,Math.min(h,notesNeed(c,notes,w,cols)+120),cols,cut);
 round(c,x,H-66,w,32,6,t.card);footer(c,t,1001,H-43,19,false);
 return {regions,cut};
}
function drawLayers(c,state,s,depth){
 s.layers.forEach((l,i)=>{
  if(l.depth!==depth||!validLayer(l))return;
  const {x,y,w,h,scale,W,H}=layerGeometry(l,s.layout),imgs=state.assets[i];
  c.save();c.translate(x*W,y*H);c.rotate(l.angle*Math.PI/180);c.scale(l.flipX?-scale:scale,scale);c.globalAlpha=l.opacity;
  if(l.kind==='image'){if(imgs[0])c.drawImage(imgs[0],-w/2,-h/2,w,h);}
  else drawCardLayer(c,{...l,x:0,y:0,angle:0,scale:1},imgs,{ink:state.t.ink,isDark:state.t.mode==='dark'});
  c.restore();
 });
}
function drawForeground(state,s){
 const c=state.full.getContext('2d');c.drawImage(state.base,0,0);drawLayers(c,state,s,'front');
}
async function paint(s,serial){
 // Drawing on a canvas does not wait for a web font, so both faces are requested first.
 await Promise.all([500,700].map(weight=>document.fonts?.load(weight+' 20px Hind','0Aa').catch(()=>{})));
 for(const key of RATINGS)s[key]=ratingValue(s[key]);
 for(const key of Object.keys(NUMBERS))s[key]=wholeNumber(key,s[key]);
 const t=THEMES[s.theme],[W,H]=SIZES[s.layout],[emblemBase,emblemMedal]=s.emblem.split('-').map(Number);
 if(s.layers.length)await ensureArt();
 const all=urls=>Promise.all(urls.map(loadImage));
 const [assets,slots,[bg,art,logo,avatar,trophy,classBase,classMedal]]=await Promise.all([
  Promise.all(s.layers.map(l=>all(!validLayer(l)?[]:l.kind==='image'?[l.imageData]:l.kind==='character'?[characterURL(l.value)]:cardLayerURLs(l)))),
  all(visibleSlots(s).map(slotURL)),
  all(['/theme/'+t.bg+(s.layout==='sheet'?'-pc':'-mobile'),'/theme/'+t.art,'/theme/'+t.logo,avatarURL(s),s.trophyMode!=='custom'&&!/^\/api\/collectibles\/asset\//.test(s.trophyArt)?s.trophyArt:'',emblemBase?'/theme/class-emblem-base-'+emblemBase:'',emblemMedal?'/theme/class-emblem-medal-'+emblemMedal:''])
 ]);
 // Skip the expensive drawing when a newer edit has already replaced this one.
 if(serial!==undefined&&serial!==renderSerial)return null;
 const make=()=>{const el=document.createElement('canvas');el.width=W;el.height=H;return el;};
 const state={t,assets,base:make(),full:make()},c=state.base.getContext('2d');c.imageSmoothingQuality='high';
 backdrop(c,s,t,bg,art);drawLayers(c,state,s,'back');collectorFrame(c,t,W,H);
 Object.assign(state,compose(c,s,t,{logo,avatar,trophy,classBase,classMedal,slots}));
 drawForeground(state,s);
 return state;
}
// The preview bitmap matches the screen pixels it covers. Letting CSS shrink the full-size
// canvas instead skips source pixels and makes small text unreadable.
function showScene(){
 if(!scene||!dialog?.open||!canvas.clientWidth)return;
 const {full}=scene,width=Math.min(full.width,Math.round(canvas.clientWidth*(window.devicePixelRatio||1)));
 canvas.width=width;canvas.height=Math.round(width*full.height/full.width);
 const c=canvas.getContext('2d');c.imageSmoothingQuality='high';c.drawImage(full,0,0,canvas.width,canvas.height);
}
async function renderPoster(){
 const serial=renderSerial,s=copyDraft(draft),state=await paint(s,serial);
 if(!state||serial!==renderSerial)return;
 scene=state;canvas.dataset.layout=s.layout;canvas.dataset.theme=s.theme;
 dialog.querySelector('.ar-surface').dataset.layout=s.layout;
 showScene();canvas.dataset.ready='true';
 if(!drag)handles();
 if(state.cut.length)status(`「${state.cut.join('」「')}」文字太长，图片里没有显示完`);
 else if(dialog.querySelector('.ar-status').textContent.endsWith('图片里没有显示完'))status('');
}
})();
