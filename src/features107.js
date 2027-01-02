// DeepChuni v107: Deleted Songs (【削除曲】 in JP & JP+Deleted), Custom B50 Filter & Simulation (自定义分表), and Map Rewards & Task Songs Explorer.
(function(){
'use strict';

let deletedSongsCache107=null;
let deletedRowsCacheKey107='';
let deletedRowsCache107=[];
let mapsCache107=null;
let mapsLoading107=false;
let mapVerFilter107='all';
let mapCatFilter107='all';
let mapTaskFilter107='all';
let mapSearch107='';
let mapPage107=1;
let deletedPlayedOnly107=false;

const VER_LABELS107={
 10000:'ORIGIN',10500:'PLUS',11000:'AIR',11500:'AIR PLUS',
 12000:'STAR',12500:'STAR PLUS',13000:'AMAZON',13500:'AMAZON PLUS',
 14000:'CRYSTAL',14500:'CRYSTAL PLUS',15000:'PARADISE',15500:'PARADISE LOST',
 20000:'NEW',20500:'NEW PLUS',21000:'SUN',21500:'SUN PLUS',
 22000:'LUMINOUS',22500:'LUMINOUS PLUS',23000:'VERSE',24000:'X-VERSE',
 24500:'X-VERSE-X',25000:'MATE',25500:'MATE PLUS'
};

// PART 1: Deleted Songs (【削除曲】) — JP (excluded from OP/B50) & JP+Deleted (included in OP/B50)
function rawDeletedSongs107(){
 if(isEarlyHistoricalConstant(constantVersion))return queryCatalog?.meta?.version===constantVersion?queryCatalog.deletedSongs||[]:[];
 if(typeof queryCatalog==='object'&&Array.isArray(queryCatalog?.deletedSongs)){
  deletedSongsCache107=queryCatalog.deletedSongs;
  return deletedSongsCache107;
 }
 const base=typeof parseLibraryRegion164==='function'?parseLibraryRegion164(libraryRegion).base:'cn';
 if(base==='jp'&&typeof DELETED_SONGS_JP==='object'&&Array.isArray(DELETED_SONGS_JP?.songs)){
  deletedSongsCache107=DELETED_SONGS_JP.songs;
  return deletedSongsCache107;
 }
 return [];
}

function getDeletedRows107(){
 if(typeof libraryRegion==='undefined')return [];
 const regInfo=typeof parseLibraryRegion164==='function'?parseLibraryRegion164(libraryRegion):{base:libraryRegion==='cn'?'cn':'jp',includeDeleted:libraryRegion==='jp_all'};
 if(regInfo.includeDeleted){
  return (typeof rows!=='undefined'?rows:[]).filter(r=>r.deleted);
 }
 const delSongs=rawDeletedSongs107();
 if(!delSongs.length)return [];
 const eff=typeof effectiveScores==='function'?effectiveScores():(current?.scores||[]);
 const stamp=libraryRegion+':'+(current?.key||'')+':'+(current?.time||0)+':'+(current?.scoreRevision||0)+':'+eff.length+':'+delSongs.length+':'+constantVersion+':'+(window.effectiveScoresStamp105?.()||'');
 if(deletedRowsCacheKey107===stamp&&deletedRowsCache107.length)return deletedRowsCache107;
 const scoreMap=new Map(eff.map(r=>[`${r.id}:${r.level_index}`,r]));
 const out=[];
 for(const s of delSongs){
  const ver=s.version||10000;
  const lastVer=s.lastVersion||ver;
  for(const d of s.difficulties||[]){
   if(d.difficulty<0||d.difficulty>=5)continue;
   const k=`${s.id}:${d.difficulty}`;
   const r=scoreMap.get(k);
   const score=r&&Number.isFinite(r.score)?r.score:null;
   const c=Number.isFinite(d.level_value)?d.level_value:null;
   out.push({
    id:s.id,
    title:s.title,
    artist:s.artist||'',
    genre:s.genre||'POPS & ANIME',
    songVersion:ver,
    chartVersion:d.version||ver,
    version:d.version||ver,
    lastVersion:lastVer,
    releaseVersion:s.releaseVersion||'',
    bpm:s.bpm||0,
    notes:d.notes||null,
    note_designer:d.note_designer||'',
    aliases:[],
    level_index:d.difficulty,
    level:d.level||'?',
    constant:c,
    maxOp:null,
    op:null,
    opLocked:true,
    deleted:true,
    jacket:d.origin_id||s.id,
    score,
    played:!!r,
    full_combo:score===1010000?'alljusticecritical':(r&&['fullcombo','alljustice','alljusticecritical'].includes(r.full_combo)?r.full_combo:null),
    full_chain:r&&isFullChain(r.full_chain)?r.full_chain:null,
    rank:score!==null?(RANKS.find(x=>score>=x[1])?.[0]||'d'):(r?.rank||''),
    rating:(c!==null&&score!==null)?rating(c,score,typeof constantVersion!=='undefined'?constantVersion:24500):null
   });
  }
 }
 deletedRowsCacheKey107=stamp;
 deletedRowsCache107=out;
 return out;
}

function filterDeletedRows107(){
 const allDel=getDeletedRows107();
 if(!allDel.length)return [];
 const f=typeof filterState==='function'?filterState():{diff:[],level:[],version:[],genre:[],status:'all'};
 const minC=$('#minConstant')?.value,maxC=$('#maxConstant')?.value;
 const matched=allDel.filter(r=>{
  if(deletedPlayedOnly107&&!r.played)return false;
  if(f.diff.length&&!f.diff.includes(String(r.level_index)))return false;
  if(f.level.length&&!f.level.includes(r.level))return false;
  if(f.version.length&&!f.version.includes(String(r.songVersion??r.version))&&!f.version.includes(String(r.lastVersion)))return false;
  if(f.genre.length&&!(typeof matchesGenreFilter108==='function'?matchesGenreFilter108(r.genre,f.genre):f.genre.includes(r.genre)))return false;
  if(f.status!=='all'&&(f.status==='played'?!r.played:r.played))return false;
  if((minC||maxC)&&!Number.isFinite(r.constant))return false;
  if(minC&&r.constant<Number(minC))return false;
  if(maxC&&r.constant>Number(maxC))return false;
  return typeof listFilter==='function'?listFilter(r):true;
 });
 const sort=$('#sortSelect')?.value||'rating';
 const effSort=(libraryRegion==='jp'&&(sort==='op'||sort==='op_value'))?'constant':sort;
 const cmp=(a,b)=>compareScoreRows(a,b,effSort,scoreSortDirection);
 if(typeof sortRowsWithSearch104==='function')sortRowsWithSearch104(matched,$('#searchInput')?.value,cmp);
 else matched.sort(cmp);
 return matched;
}

// PART 2: Custom B50 Filter & Simulation (自定义分表 · B50 View Only)
const COMBO_GENRES107=[
 {id:'ORIGINAL',match:['原创','original'],label:'中二 / 原创',aliases:['中二','原创','original']},
 {id:'イロドリミドリ',match:['彩绿','イロドリミドリ'],label:'彩绿',aliases:['彩绿','イロドリミドリ','irodorimidori']},
 {id:'niconico',match:['niconico','vocaloid'],label:'V家 / 术力口',aliases:['vocaloid','v家','术力口','ボカロ','niconico']},
 {id:'東方Project',match:['东方project','東方project','东方','東方'],label:'东方 / 车万',aliases:['东方','车万','東方','東方project','东方project','touhou']},
 {id:'POPS & ANIME',match:['流行 & 动漫','pops & anime','pops&anime'],label:'流行 / 动漫',aliases:['流行','动漫','二次元','pops','anime','pops&anime']},
 {id:'ゲキマイ',match:['音击舞萌','ゲキマイ'],label:'音击舞萌',aliases:['音击舞萌','音击','舞萌','ゲキマイ','gekimai']},
 {id:'VARIETY',match:['其他游戏','variety'],label:'其他游戏 / Variety',aliases:['其他游戏','variety']}
];
function matchComboGenre107(r,genreId){
 if(!genreId)return true;
 const gObj=COMBO_GENRES107.find(g=>g.id===genreId);
 const rg=String(r.genre||'').toLowerCase().trim();
 if(!gObj)return rg===String(genreId).toLowerCase().trim();
 return gObj.match.some(m=>rg===m||rg.includes(m));
}

const COMBO_VERSIONS107=CONSTANT_VERSIONS.filter(v=>!v.baseVersion).map(v=>({version:v.version,label:v.label,aliases:v.aliases}));

const COMBO_ACH_LIST107=[
 {id:'',label:'不限成绩'},
 {id:'cun',label:'寸 (差≤250分跨档)'},
 {id:'suo',label:'名刀 / 锁血 (刚过线≤250分)'},
 {id:'ajc',label:'理论 / AJC (1,010,000)'},
 {id:'one_justice',label:'1JUSTICE (仅 AJ 反推 1 小)'},
 {id:'op_inversion',label:'低难度 OP 更高 (OP 倒挂)'},
 {id:'sssp',label:'鸟加 / SSS+ (≥1,009,000)'},
 {id:'sss',label:'鸟 / SSS 及以上 (≥1,007,500)'},
 {id:'only_sss',label:'仅 SSS / 纯鸟 (1,007,500~1,008,999)'},
 {id:'aj',label:'AJ 及以上'},
 {id:'fc',label:'全连 / FC 及以上'},
 {id:'fullchain',label:'FULL CHAIN'},
 {id:'ssp',label:'SS+ 及以上 (≥1,005,000)'},
 {id:'only_ssp',label:'仅 SS+ / 纯SS+ (1,005,000~1,007,499)'},
 {id:'ss',label:'SS 及以上 (≥1,000,000)'},
 {id:'only_ss',label:'仅 SS / 纯SS (1,000,000~1,004,999)'},
 {id:'sp',label:'S+ 及以上 (≥990,000)'},
 {id:'only_sp',label:'仅 S+ / 纯S+ (990,000~999,999)'},
 {id:'s',label:'S 及以上 (≥975,000)'},
 {id:'only_s',label:'仅 S / 纯S (975,000~989,999)'},
 {id:'aaa',label:'AAA 及以上 (≥950,000)'},
 {id:'only_aaa',label:'仅 AAA / 纯AAA (950,000~974,999)'},
 {id:'clear',label:'通关 / Clear (≥900,000)'}
];

const EXTRA_DESIGNER_ALIASES107={
 '323':['ミニミライト','ミニミ','minimi','twinrook','323','三二三'],
 '柠檬':['じゃこレモン','lem nemesis','lemon','レモン','monster','柠檬','檸檬','jakolemon'],
 '企鹅':['ロシェ','ペンギン','チュウニペンギン','企鹅','企鵝'],
 '桃子猫':['ぴちネコ','ぴちねこ','桃子猫','桃子貓'],
 '谱面-100号':['譜面-100号','谱面-100号','100号','-100号','负100号'],
 '哈皮':['はっぴー','happy','哈皮'],
 '小鸟游':['小鳥遊','小鸟游'],
 '红牛':['tj.hangneil','天津红牛','红牛'],
 'sskr':['sasakure.uk','sskr','ささくれ']
};

// 「更多条件」 open or closed: the player's choice once made, before that open where there is room.
let comboMoreOpen=null;
let comboState107={
 open:false,
 command:'',
 genre:'',
 version:'',
 diff:'',
 level:'',
 constant:'',
 designer:'',
 ach:'',
 exactScore:'',
 fittedMode:'',
 poolMode:'all50',
 limit:50,
 sortAsc:false,
 song50Key:''
};

function comboLimit107(){
 const n=Number(comboState107.limit);
 return Number.isInteger(n)&&n>=1&&n<=200?n:50;
}

function isComboActive107(){
 const s=comboState107;
 return Boolean(s.genre||s.version||s.diff!==''||s.level||s.constant||s.designer||s.ach||s.exactScore||s.fittedMode||s.song50Key||s.sortAsc||comboLimit107()!==50);
}

function resetComboState107(keepLimit=false){
 const nextLimit=keepLimit?comboLimit107():50;
 comboState107={
  open:comboState107.open,
  command:'',
  genre:'',
  version:'',
  diff:'',
  level:'',
  constant:'',
  designer:'',
  ach:'',
  exactScore:'',
  fittedMode:'',
  poolMode:'all50',
  limit:nextLimit,
  sortAsc:false,
  song50Key:''
 };
}

function comboSummaryLabel107(){
 const s=comboState107,cnt=comboLimit107(),parts=[];
 if(s.song50Key){
  const [sid,di]=s.song50Key.split(':').map(Number);
  const r=rows.find(x=>x.id===sid&&x.level_index===di)||rows.find(x=>x.id===sid);
  parts.push(`单曲×${cnt}：${r?.title||('#'+sid)} (${DIFF[di]||'MAS'})`);
 }
 if(s.fittedMode){
  const fmLabel=typeof fittedModeLabel188==='function'?fittedModeLabel188(s.fittedMode,true):s.fittedMode;
  const pureFitted=!s.song50Key&&!s.genre&&!s.version&&s.diff===''&&!s.level&&!s.constant&&!s.designer&&!s.ach&&!s.exactScore&&!s.sortAsc;
  if(pureFitted)return s.poolMode==='withNew'?`拟合 B${cnt} (${fmLabel}·含NEW)`:`拟合 B${cnt} (${fmLabel})`;
  parts.push(`拟合(${fmLabel})`);
 }
 if(s.genre)parts.push(COMBO_GENRES107.find(g=>g.id===s.genre)?.label||s.genre);
 if(s.version)parts.push(COMBO_VERSIONS107.find(v=>String(v.version)===String(s.version))?.label||s.version);
 if(s.diff.includes('+'))parts.push(s.diff.split('+').map(d=>['BAS','ADV','EXP','MAS','ULT','WE'][d]).join('+'));
 else if(s.diff!=='')parts.push(['绿谱 BAS','黄谱 ADV','红谱 EXP','紫谱 MAS','黑谱 ULT','WE'][Number(s.diff)]||'');
 if(s.level)parts.push('LV '+s.level);
 if(s.constant)parts.push((s.fittedMode?'拟合定数 ':'定数 ')+s.constant);
 if(s.designer)parts.push('谱师/曲师: '+s.designer);
 if(s.ach)parts.push(COMBO_ACH_LIST107.find(a=>a.id===s.ach)?.label.replace(/^[^\s]+\s/,'')||s.ach);
 if(s.exactScore)parts.push('精确分 '+Number(s.exactScore).toLocaleString());
 if(s.sortAsc)parts.push('升序');
 if(!parts.length&&!s.song50Key&&isComboActive107())return s.poolMode==='withNew'?`自定义 B${cnt} (含NEW)`:`全曲 B${cnt}`;
 if(!s.song50Key&&isComboActive107())parts.push(s.poolMode==='withNew'?`含NEW分池 (${cnt}首)`:`完整 ${cnt} 首`);
 return parts.join(' · ')||`官方标准 B${cnt}`;
}

function parseComboCommand107(raw,qqDifficulties=null){
 const text=String(raw||'').trim().replace(/^\/+\s*/,'');
 resetComboState107(false);
 comboState107.command=text;
 if(!text)return;
 let cmd=text.normalize('NFKC').toLowerCase();

 // 1. Check 单曲×N / 歌50 / 单曲30
 const singleMatch=cmd.match(/(?:单曲|歌)\s*(\d{1,3})?/);
 if(singleMatch&&cmd.startsWith(singleMatch[0].trim())){
  const customN=Number(singleMatch[1]);
  if(Number.isInteger(customN)&&customN>=1&&customN<=200)comboState107.limit=customN;
  let rest=cmd.slice(singleMatch.index+singleMatch[0].length).trim();
  let wantDiff=3;
  for(const [k,d] of [['黑',4],['ult',4],['紫',3],['mas',3],['红',2],['exp',2],['黄',1],['adv',1],['绿',0],['bas',0]]){
   if(rest.startsWith(k)){wantDiff=d;rest=rest.slice(k.length).trim();break;}
  }
  const idMatch=rest.match(/^(?:id)?(\d{1,5})$/);
  let found=null;
  if(idMatch){
   const sid=Number(idMatch[1]);
   found=rows.find(r=>r.id===sid&&r.level_index===wantDiff)||rows.find(r=>r.id===sid)||{id:sid,level_index:wantDiff};
  }else if(rest){
   if(typeof rankMusicSearch104==='function'){
    found=rankMusicSearch104(rows.filter(r=>r.level_index===wantDiff),rest,{limit:1})[0]||rankMusicSearch104(rows,rest,{limit:1})[0]||null;
   }else{
    found=rows.find(r=>r.level_index===wantDiff&&searchMatch(r,rest))||rows.find(r=>searchMatch(r,rest));
   }
  }
  if(found)comboState107.song50Key=`${found.id}:${found.level_index}`;
  return;
 }

 // 1b. v188: Fitted constant mode (拟合 / 拟合站内 / 拟合站外 / 拟合混合 / nhb / fit:site / fit:ext)
 const fitRules188=[
  [/(?:拟合定数|拟合|nhb|nh|fit)\s*[:：=]?\s*(?:仅?站内|站内统计|local|site)/gi,'site'],
  [/(?:仅?站内|站内统计)\s*(?:拟合定数|拟合)/gi,'site'],
  [/(?:拟合定数|拟合|nhb|nh|fit)\s*[:：=]?\s*(?:仅?站外|站外统计|外部|external|ext|cs)/gi,'ext'],
  [/(?:仅?站外|站外统计|外部)\s*(?:拟合定数|拟合)/gi,'ext'],
  [/(?:拟合定数|拟合|nhb|nh|fit)\s*[:：=]?\s*(?:混合统计|混合|合并统计|合并|hybrid|hyb|merged)/gi,'hyb'],
  [/(?:混合统计|混合|合并统计|合并)\s*(?:拟合定数|拟合)/gi,'hyb'],
  [/(?:拟合定数|拟合|nhb|fit)(?=$|\s|\d|b\d|[\u4e00-\u9fff])/gi,'hyb']
 ];
 for(const [re,mode] of fitRules188){
  if(re.test(cmd)){
   if(!comboState107.fittedMode)comboState107.fittedMode=mode;
   cmd=cmd.replace(re,' ');
  }
 }
 if(comboState107.fittedMode){
  // Also absorb trailing standalone edition words like "拟合 b50 站内" / "拟合50 站外"
  if(/(?:^|\s)(?:仅?站内|站内统计|local|site)(?=$|\s)/i.test(cmd)){comboState107.fittedMode='site';cmd=cmd.replace(/(?:^|\s)(?:仅?站内|站内统计|local|site)(?=$|\s)/gi,' ');}
  else if(/(?:^|\s)(?:仅?站外|站外统计|外部|external|ext|cs)(?=$|\s)/i.test(cmd)){comboState107.fittedMode='ext';cmd=cmd.replace(/(?:^|\s)(?:仅?站外|站外统计|外部|external|ext|cs)(?=$|\s)/gi,' ');}
  else if(/(?:^|\s)(?:混合统计|混合|合并统计|合并|hybrid|hyb|merged)(?=$|\s)/i.test(cmd)){comboState107.fittedMode='hyb';cmd=cmd.replace(/(?:^|\s)(?:混合统计|混合|合并统计|合并|hybrid|hyb|merged)(?=$|\s)/gi,' ');}
 }

 // 2. Pool modifiers
 if(/含\s*new|带\s*new|包含\s*new|包括\s*new/.test(cmd)){
  comboState107.poolMode='withNew';
  cmd=cmd.replace(/含\s*new|带\s*new|包含\s*new|包括\s*new/g,' ');
 }
 if(/完整|全/.test(cmd)){
  comboState107.poolMode='all50';
  cmd=cmd.replace(/完整/g,' ');
 }

 // 2b. Sort direction modifiers (MUST strip before count/designer so e.g. "小鳥遊さん20 升序" keeps full pen-name search & extracts 20!)
 const ascRe=/(?:升序|正序|从低到高|由低到高|倒数|底分)|(?:^|[\s\u4e00-\u9fff])(?:ascending|asc)(?=$|[\s\u4e00-\u9fff\d])/gi;
 const descRe=/(?:降序|从高到低|由高到低)|(?:^|[\s\u4e00-\u9fff])(?:descending|desc)(?=$|[\s\u4e00-\u9fff\d])/gi;
 if(ascRe.test(cmd)){
  comboState107.sortAsc=true;
  cmd=cmd.replace(ascRe,m=>/^[a-z]/i.test(m)||/^(?:升序|正序|从低到高|由低到高|倒数|底分)$/.test(m)?' ':m[0]+' ');
 }else if(descRe.test(cmd)){
  comboState107.sortAsc=false;
  cmd=cmd.replace(descRe,m=>/^[a-z]/i.test(m)||/^(?:降序|从高到低|由高到低)$/.test(m)?' ':m[0]+' ');
 }

 // 3. Exact 6~7 digit score (900000..1010000)
 const scoreMatch=cmd.match(/(?<!\d)(9\d{5}|100\d{4}|1010000)(?!\d)/);
 if(scoreMatch){
  comboState107.exactScore=scoreMatch[1];
  cmd=cmd.replace(scoreMatch[1],' ');
 }

 // 3b. Split glued numeric creator alias + chart count (e.g. "32320" -> "323 20")
 const numCreatorAliases=new Set(['323',...(typeof getCreatorNumericAliases222==='function'?getCreatorNumericAliases222():[])]);
 {
  const tr=cmd.trim();
  for(const na of numCreatorAliases){
   if(tr.length>na.length&&tr.startsWith(na)&&/^\d{2,3}$/.test(tr.slice(na.length))){
    const tailN=Number(tr.slice(na.length));
    if(Number.isInteger(tailN)&&tailN>=20&&tailN<=200){
     cmd=na+' '+tailN;
     break;
    }
   }
  }
 }

 // 4. Extract chart count (e.g. b20, b30, b 30, b40, b100, b200, 40首, trailing 20..200 such as AJ200 / 寸40) before constant/level
 let explicitCount108=false;
 const bTokenMatch=cmd.match(/(?:^|[\s\u4e00-\u9fff])b\s*(\d{1,3})(?=$|\s)/i)||cmd.match(/(?<=\S)b(\d{1,3})(?=$|\s)/i);
 if(bTokenMatch){
  const parsedB=Number(bTokenMatch[1]);
  if(Number.isInteger(parsedB)&&parsedB>=1&&parsedB<=200){
   comboState107.limit=parsedB;explicitCount108=true;
   cmd=cmd.replace(bTokenMatch[0],bTokenMatch[0].startsWith('b')?' ':bTokenMatch[0][0]+' ');
  }
 }
 if(!explicitCount108){
  const shouMatch=cmd.match(/(\d{1,3})\s*首(?=$|\s)/);
  if(shouMatch){
   const parsedS=Number(shouMatch[1]);
   if(Number.isInteger(parsedS)&&parsedS>=1&&parsedS<=200){
    comboState107.limit=parsedS;explicitCount108=true;
    cmd=cmd.replace(shouMatch[0],' ');
   }
  }
 }
 if(!explicitCount108){
  const tailNumMatch=cmd.match(/(?<![\d.])(\d{2,3})\s*$/);
  if(tailNumMatch){
   const parsedT=Number(tailNumMatch[1]);
   const isSoleNumericCreator=cmd.trim()===tailNumMatch[1]&&numCreatorAliases.has(tailNumMatch[1]);
   if(!isSoleNumericCreator&&Number.isInteger(parsedT)&&parsedT>=20&&parsedT<=200){
    comboState107.limit=parsedT;explicitCount108=true;
    cmd=cmd.slice(0,tailNumMatch.index)+' ';
   }
  }
 }
 cmd=cmd.replace(/(?:分数列表|定数表)\s*$/g,' ');

 // 5. Exact constant (e.g. 14.5, c14.8, ds13.9, 15.4, 16.0)
 const constMatch=cmd.match(/(?:^|[\s])(?:(?:c|ds)\s*)?((?:1[0-6]|[1-9])\.[0-9])(?!\d)/i)||cmd.match(/(?<!\d)((?:1[0-6]|[1-9])\.[0-9])(?!\d)/);
 if(constMatch){
  comboState107.constant=constMatch[1];
  cmd=cmd.replace(constMatch[0],' ');
 }

 // 6. Level (e.g. lv14+, 16, 15+, 15, 14+, 14, 13+, 13, 12+, 12, 11+, 11, 10+, 10)
 const lvMatch=cmd.match(/(?:lv\s*)?(?<!\d)(1[0-6]\+?|[1-9]\+?级)(?!\d)/i);
 if(lvMatch){
  comboState107.level=lvMatch[1].replace('级','');
  cmd=cmd.replace(lvMatch[0],' ');
 }

 // 6b. Protect active creator aliases/pen-names (static + live admin audit overrides) from single-char ach/diff/ver traps (e.g. 小鸟游/红牛/黑魔/紫罗兰/绿化/323/admin-added aliases)!
 const protectedCreators=[];
 {
  const reservedComboWords=new Set([
   '1justice','一justice','1正义','1小','1j','低难度op更高','低难度更高','op倒挂','倒挂','紫超黑','红超紫','inv',
   '纯sss','仅sss','纯鸟','仅鸟','纯ss+','仅ss+','纯ssp','仅ssp','纯ss','仅ss','纯s+','仅s+','纯sp','仅sp',
   '纯s','仅s','纯aaa','仅aaa','鸟加','sss+','sssp','理论','ajc','fullchain','锁血','名刀','血压','通关','clear','全连','fc','aj','ap','sss','ss+','ssp','ss','s+','sp','aaa',
   '黑谱','紫谱','红谱','黄谱','绿谱','ultima','ult','master','mas','expert','exp','advanced','adv','basic','bas','we',"world's end",'worlds end'
  ]);
  for(const g of COMBO_GENRES107)for(const a of g.aliases)reservedComboWords.add(a.toLowerCase());
  for(const v of COMBO_VERSIONS107)for(const a of v.aliases)reservedComboWords.add(a.toLowerCase());
  const candSet=new Set();
  for(const [k,list] of Object.entries(EXTRA_DESIGNER_ALIASES107)){
   if(k.length>=2)candSet.add(k.toLowerCase());
   for(const a of list){const n=String(a||'').normalize('NFKC').trim().toLowerCase();if(n.length>=2)candSet.add(n);}
  }
  if(typeof getCreatorProtectTerms222==='function'){
   for(const t of getCreatorProtectTerms222())candSet.add(t);
  }
  const candidates=[...candSet].filter(t=>t.length>=2&&!reservedComboWords.has(t)).sort((a,b)=>b.length-a.length);
  for(const term of candidates){
   if(!cmd.includes(term))continue;
   const isAscii=/^[a-z0-9_+.-]+$/i.test(term);
   const idx=cmd.indexOf(term);
   if(idx<0)continue;
   if(isAscii){
    const before=idx>0?cmd[idx-1]:'';
    const after=idx+term.length<cmd.length?cmd[idx+term.length]:'';
    if(/[a-z0-9]/i.test(before)||/[a-z]/i.test(after))continue;
   }
   const ph='\x01c'+protectedCreators.length+'\x01';
   protectedCreators.push(cmd.slice(idx,idx+term.length));
   cmd=cmd.slice(0,idx)+ph+cmd.slice(idx+term.length);
  }
 }

 // 7. Achievement keywords
 const achRules=[
  [['1justice','一justice','1正义','1小','1j'],'one_justice'],
  [['低难度op更高','低难度更高','op倒挂','倒挂','紫超黑','红超紫','inv'],'op_inversion'],
  [['纯sss','仅sss','纯鸟','仅鸟'],'only_sss'],
  [['纯ss+','仅ss+','纯ssp','仅ssp'],'only_ssp'],
  [['纯ss','仅ss'],'only_ss'],
  [['纯s+','仅s+','纯sp','仅sp'],'only_sp'],
  [['纯s','仅s'],'only_s'],
  [['纯aaa','仅aaa'],'only_aaa'],
  [['鸟加','sss+','sssp'],'sssp'],
  [['理论','ajc'],'ajc'],
  [['fullchain'],'fullchain'],
  [['锁血','名刀','血压','锁'],'suo'],
  [['通关','clear'],'clear'],
  [['全连','fc'],'fc'],
  [['aj','ap'],'aj'],
  [['鸟','sss'],'sss'],
  [['ss+','ssp'],'ssp'],
  [['ss'],'ss'],
  [['s+','sp'],'sp'],
  [['aaa'],'aaa'],
  [['寸'],'cun'],
  [['s'],'s']
 ];
 const matchAchWord167=(src,w)=>{
  if(/^[a-z0-9+]+$/i.test(w)){
   const escW=w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
   const re=new RegExp('(?:^|[\\s\\u4e00-\\u9fff\\x01])('+escW+')(?=$|[\\s\\u4e00-\\u9fff\\d\\x01])','i');
   const m=src.match(re);
   return m?{matched:m[0],lead:m[0].slice(0,m[0].length-m[1].length)}:null;
  }
  return src.includes(w)?{matched:w,lead:''}:null;
 };
 const matchTokenBoundary222=(src,w)=>{
  if(/^[a-z0-9+&'\s-]+$/i.test(w)&&/[a-z]/i.test(w)){
   const escW=w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
   const re=new RegExp('(?<![a-z])('+escW+')(?![a-z])','i');
   const m=src.match(re);
   return m?m[0]:null;
  }
  return src.includes(w)?w:null;
 };
 for(const [words,achId] of achRules){
  let hitObj=null;
  for(const w of words){hitObj=matchAchWord167(cmd,w);if(hitObj)break;}
  if(hitObj){
   comboState107.ach=achId;
   if(achId==='one_justice'&&!explicitCount108)comboState107.limit=30;
   cmd=cmd.replace(hitObj.matched,hitObj.lead+' ');
   break;
  }
 }

 // 8. Genre keywords
 for(const g of COMBO_GENRES107){
  let hit=null;
  for(const a of g.aliases){hit=matchTokenBoundary222(cmd,a);if(hit)break;}
  if(hit){
   comboState107.genre=g.id;
   cmd=cmd.replace(hit,' ');
   break;
  }
 }

 // 9. Version keywords
 const sortedVers=[...COMBO_VERSIONS107].sort((a,b)=>b.label.length-a.label.length);
 for(const v of sortedVers){
  let hit=null;
  for(const a of v.aliases){hit=matchTokenBoundary222(cmd,a);if(hit)break;}
  if(hit){
   comboState107.version=String(v.version);
   cmd=cmd.replace(hit,' ');
   break;
  }
 }

 // 10. Difficulty keywords
 for(const [words,dIdx] of [
  [['world\'s end','worlds end','we'],'5'],
  [['黑谱','黑','ultima','ult'],'4'],
  [['紫谱','紫','master','mas'],'3'],
  [['红谱','红','expert','exp'],'2'],
  [['黄谱','黄','advanced','adv'],'1'],
  [['绿谱','绿','basic','bas'],'0']
 ]){
  let hit=null;
  for(const w of words){
   if(w==='we'){if(/(?:^|\s)we(?=$|\s|\d)/i.test(cmd)){hit='we';break;}}
   else{const m=matchTokenBoundary222(cmd,w);if(m){hit=m;break;}}
  }
  if(hit){
   comboState107.diff=dIdx;
   cmd=hit==='we'?cmd.replace(/(?:^|\s)we(?=$|\s|\d)/i,' '):cmd.replace(hit,' ');
   break;
  }
 }

 // QQ already parsed complete difficulty tokens, including MAS+ULT and 紫黑.
 if(comboState107.fittedMode&&Array.isArray(qqDifficulties)&&qqDifficulties.length){
  comboState107.diff=qqDifficulties.join('+');
 }

 // Restore protected creator spans before post-strip count extraction & designer assignment
 if(protectedCreators.length){
  cmd=cmd.replace(/\x01c(\d+)\x01/g,(_,i)=>protectedCreators[Number(i)]||'');
 }

 // 10b. Trailing chart count uncovered after stripping diff/version/genre/ach (e.g. "sskr30 紫", "100号30 mas", "小鸟游20 紫")
 if(!explicitCount108){
  const postTailMatch=cmd.trim().match(/(?<![\d.])(\d{2,3})\s*$/);
  if(postTailMatch){
   const parsedPT=Number(postTailMatch[1]);
   const isSoleNumericCreator=cmd.trim()===postTailMatch[1]&&numCreatorAliases.has(postTailMatch[1]);
   if(!isSoleNumericCreator&&Number.isInteger(parsedPT)&&parsedPT>=20&&parsedPT<=200){
    comboState107.limit=parsedPT;explicitCount108=true;
    const trimmed=cmd.trim();
    cmd=trimmed.slice(0,postTailMatch.index)+' ';
   }
  }
 }

 // 11. Remaining token -> Designer / Artist query
 const rem=cmd.replace(/\b(?:全|50|30|b\d{1,3})\b/g,'').trim();
 if(rem){
  comboState107.designer=rem;
 }
}

function matchDesigner107(r,query){
 const q=normalizedAliasText(query);
 if(!q)return true;
 const nd=normalizedAliasText(r.note_designer||'');
 const art=normalizedAliasText(r.artist||'');
 if(nd.includes(q)||art.includes(q))return true;
 for(const [key,aliases] of Object.entries(EXTRA_DESIGNER_ALIASES107)){
  if(aliases.some(a=>normalizedAliasText(a)===q)){
   if(aliases.some(a=>nd.includes(normalizedAliasText(a))||art.includes(normalizedAliasText(a))))return true;
  }
 }
 if(typeof creatorSearchMatch103==='function'&&creatorSearchMatch103(r,query))return true;
 return false;
}

// Reverse-deduce exact 1-JUSTICE AJ score from total note count (only among AJ charts, never AJC/FC).
// Exact CHUNITHM formula: score(k) = floor((1010000*N - 10000*k)/N) = 1010000 - ceil(10000*k/N).
// Note: N >= 20000 causes 1J and 2J to collide at 1,009,999, so strictly guard 0 < N < 20000.
function isOneJusticeAJ108(r){
 if(!r||!r.played||r.full_combo!=='alljustice')return false;
 const s=r.score;
 if(!Number.isInteger(s)||s<1000000||s>=1010000)return false;
 const rawNotes=typeof r.notes==='number'?r.notes:r.notes?.total;
 const n=Number(rawNotes);
 if(!Number.isSafeInteger(n)||n<=0||n>=20000)return false;
 const oneJLoss=Math.floor((10000+n-1)/n);
 return s===1010000-oneJLoss;
}

function matchComboAch107(r,ach,exactScore,allPool){
 if(!r.played||!Number.isInteger(r.score))return false;
 const s=r.score;
 if(exactScore!==''&&Number.isInteger(Number(exactScore))){
  if(s!==Number(exactScore))return false;
 }
 if(!ach)return true;
 switch(ach){
  case 'cun':
   return (s>=1004750&&s<=1004999)||(s>=1007250&&s<=1007499)||(s>=1008750&&s<=1008999);
  case 'suo':
   return (s>=1005000&&s<=1005250)||(s>=1007500&&s<=1007750)||(s>=1009000&&s<=1009250);
  case 'ajc':
   return s===1010000||r.full_combo==='alljusticecritical';
  case 'one_justice':
   return isOneJusticeAJ108(r);
  case 'op_inversion':{
   const inv=typeof lowerDiffHigherOPInfo146==='function'?lowerDiffHigherOPInfo146(r,allPool||rows):null;
   return Boolean(inv&&r.level_index===inv.lowChart.level_index);
  }
  case 'sssp':
   return s>=1009000;
  case 'sss':
   return s>=1007500;
  case 'only_sss':
   return s>=1007500&&s<1009000;
  case 'ssp':
   return s>=1005000;
  case 'only_ssp':
   return s>=1005000&&s<1007500;
  case 'ss':
   return s>=1000000;
  case 'only_ss':
   return s>=1000000&&s<1005000;
  case 'sp':
   return s>=990000;
  case 'only_sp':
   return s>=990000&&s<1000000;
  case 's':
   return s>=975000;
  case 'only_s':
   return s>=975000&&s<990000;
  case 'aaa':
   return s>=950000;
  case 'only_aaa':
   return s>=950000&&s<975000;
  case 'clear':
   return s>=900000;
  case 'fc':
   return fc(r);
  case 'aj':
   return aj(r);
  case 'fullchain':
   return isFullChain(r.full_chain);
  default:
   return true;
 }
}

// Keep selection, the version filter and both official comparisons on the same cutoff.
function comboScope107(base,version){
 const scope=typeof ratingScope==='function'?ratingScope(base==='cn'?'cn':'jp',version):{version};
 if(!comboState107.fittedMode||base==='cn')return scope;
 const jpVer=typeof defaultConstantVersion==='function'?Number(defaultConstantVersion('jp'))||25500:25500;
 return {...scope,version:Math.max(jpVer,Number(scope.version||version))};
}
function computeComboB50Rows107(sourcePool,opts={}){
 const s=comboState107,targetLimit=comboLimit107();
 const effRegion=opts?.region||libraryRegion;
 const effVersion=Number(opts?.version||constantVersion)||24500;
 const regInfo189=typeof parseLibraryRegion164==='function'?parseLibraryRegion164(effRegion):{base:effRegion==='cn'?'cn':'jp',includeDeleted:effRegion==='jp_all'||effRegion==='cn_all'||effRegion==='intl_all'};
 const allowDeleted=Boolean(regInfo189.includeDeleted||s.fittedMode);
 const activeScope=comboScope107(regInfo189.base,effVersion);
 const versionCutoff=Number(activeScope.version||effVersion);
 const selectedDiffs=s.diff===''?null:s.diff.split('+').map(Number);
 const allowWE=Boolean(s.fittedMode&&(!selectedDiffs||selectedDiffs.includes(5)));
 const rawPool206=(sourcePool||rows||[]).slice();
 if(s.fittedMode&&typeof getDeletedRows107==='function'){
  const seenKeys206=new Set(rawPool206.map(r=>String(r.id)+':'+String(r.level_index)));
  for(const dr of getDeletedRows107()){
   const dk=String(dr.id)+':'+String(dr.level_index);
   if(!seenKeys206.has(dk)){seenKeys206.add(dk);rawPool206.push(dr);}
  }
 }
 const base=rawPool206.filter(r=>(allowDeleted||!r.deleted)&&!r.unmatched&&((r.level_index>=0&&r.level_index<5&&(r.deleted||(r.chartVersion??r.version)<=versionCutoff))||(allowWE&&r.level_index===5)));
 const applyFitted188=r=>{
  if(!s.fittedMode||typeof fittedConstantValue188!=='function')return r;
  const origC=Number.isFinite(r.origConstant)?r.origConstant:r.constant;
  // Lower charts without three comparable samples have no published entry.
  const cFit=fittedConstantValue188(r.id,r.level_index,s.fittedMode,r)??(s.fittedMode==='site'&&r.level_index<5?origC:null);
  if(!Number.isFinite(cFit))return null;
  const fitRt=Number.isInteger(r.score)&&typeof rating==='function'?rating(cFit,r.score):null;
  return {
   ...r,
   constant:cFit,
   origConstant:Number.isFinite(origC)?origC:null,
   fittedDelta:r.level_index<5&&!r.deleted&&Number.isFinite(origC)?Number((cFit-origC).toFixed(2)):null,
   fittedMode:s.fittedMode,
   rating:fitRt
  };
 };
 // 1. 单曲×N simulation
 if(s.song50Key){
  const [sid,di]=s.song50Key.split(':').map(Number);
  const rawTarget=base.find(r=>r.id===sid&&r.level_index===di)||base.find(r=>r.id===sid);
  const target=rawTarget?applyFitted188(rawTarget):null;
  if(!target)return [];
  return Array.from({length:targetLimit},(_,i)=>({...target,song50Slot107:i+1}));
 }
 // 2. Filter by Music & Record conditions (and remap constant + rating when fittedMode is active!)
 const pool=[];
 for(const rawR of base){
  if(!rawR.played||!Number.isInteger(rawR.score))continue;
  if(selectedDiffs&&!selectedDiffs.includes(Number(rawR.level_index)))continue;
  if(!s.fittedMode&&!Number.isFinite(rawR.constant))continue;
  const r=applyFitted188(rawR);
  if(!r||!Number.isFinite(r.constant))continue;
  if(s.genre&&!matchComboGenre107(r,s.genre))continue;
  if(s.version&&String(r.songVersion??r.version)!==String(s.version))continue;
  if(s.level&&String(r.level)!==String(s.level))continue;
  if(s.constant&&Number.isFinite(Number(s.constant))){
   const qC=Number(s.constant);
   const cmpC=s.fittedMode?Number(r.constant.toFixed(1)):r.constant;
   if(Math.abs(cmpC-qC)>1e-5&&Math.abs(r.constant-qC)>1e-5)continue;
  }
  if(s.designer&&!matchDesigner107(r,s.designer))continue;
  if(!matchComboAch107(r,s.ach,s.exactScore,base))continue;
  pool.push(r);
 }
 const floorU=v=>typeof ratingUnits==='function'?ratingUnits(v):Math.floor(Math.max(0,v||0)*100+1e-7);

 // 3. Sort custom tables by single-chart Rating (descending by default, ascending when 升序/asc requested)
 if(s.sortAsc){
  pool.sort((a,b)=>floorU(a.rating)-floorU(b.rating)||(a.rating||0)-(b.rating||0)||(a.score||0)-(b.score||0));
 }else{
  pool.sort((a,b)=>floorU(b.rating)-floorU(a.rating)||(b.rating||0)-(a.rating||0)||(b.score||0)-(a.score||0));
 }

 // 4. Apply pool limit (全 N 首 vs 含 NEW 分池)
 if(s.poolMode==='withNew'){
  const newVers=activeScope.newVersions||[constantVersion];
  const isNew=r=>newVers.includes(typeof ratingPoolVersion127==='function'?ratingPoolVersion127(r):(r.chartVersion??r.version));
  const oldMax=targetLimit===50?30:Math.round(targetLimit*0.6);
  const newMax=Math.max(0,targetLimit-oldMax);
  const oldPart=pool.filter(r=>!isNew(r)).slice(0,oldMax);
  const newPart=pool.filter(isNew).slice(0,newMax);
  return [...oldPart,...newPart];
 }
 return pool.slice(0,targetLimit);
}

// Only show Custom B50 Filter Panel when user is on B50 view!
function renderComboQueryPanel107(){
 const tools=$('#recordsTools');
 const showInView=tab==='records'&&recordsView==='b50'&&rankingMode!=='selection';
 if(!tools||!showInView){
  const old=$('#comboQueryPanel107');
  if(old)old.hidden=true;
  return;
 }
 let panel=$('#comboQueryPanel107');
 if(!panel){
  panel=document.createElement('section');
  panel.id='comboQueryPanel107';
  panel.className='combo-panel107';
  tools.after(panel);
 }
 panel.hidden=false;

 const s=comboState107,cnt=comboLimit107();
 if(s.fittedMode&&!FITTED_CONSTANTS_LIVE188&&!panel.dataset.fitPending){
  panel.dataset.fitPending='1';
  ensureLiveFittedConstantsClient188().then(ok=>{
   delete panel.dataset.fitPending;
   if(ok&&s.fittedMode&&panel.isConnected&&!panel.hidden)render();
  });
 }
 const active=isComboActive107();
 const quickPresets=[
  {id:'fit_hyb',label:`拟合${cnt}(混合)`,apply:()=>{resetComboState107(true);comboState107.fittedMode='hyb';}},
  {id:'fit_site',label:`拟合${cnt}(站内)`,apply:()=>{resetComboState107(true);comboState107.fittedMode='site';}},
  {id:'fit_ext',label:`拟合${cnt}(站外)`,apply:()=>{resetComboState107(true);comboState107.fittedMode='ext';}},
  {id:'cun',label:`寸${cnt}`,apply:()=>{resetComboState107(true);comboState107.ach='cun';}},
  {id:'suo',label:`名刀${cnt}`,apply:()=>{resetComboState107(true);comboState107.ach='suo';}},
  {id:'only_sss',label:`纯鸟${cnt}`,apply:()=>{resetComboState107(true);comboState107.ach='only_sss';}},
  {id:'one_justice30',label:'1JUSTICE30',apply:()=>{resetComboState107(false);comboState107.ach='one_justice';comboState107.limit=30;}},
  {id:'op_inversion',label:'低难度OP更高',apply:()=>{resetComboState107(true);comboState107.ach='op_inversion';}},
  {id:'aj',label:`AJ${cnt}`,apply:()=>{resetComboState107(true);comboState107.ach='aj';}},
  {id:'ajc',label:`理论${cnt}`,apply:()=>{resetComboState107(true);comboState107.ach='ajc';}},
  {id:'touhou',label:`东方${cnt}`,apply:()=>{resetComboState107(true);comboState107.genre='東方Project';}},
  {id:'vocaloid',label:`V家${cnt}`,apply:()=>{resetComboState107(true);comboState107.genre='niconico';}},
  {id:'lemon',label:`柠檬${cnt}`,apply:()=>{resetComboState107(true);comboState107.designer='柠檬';}}
 ];
 const isPresetActive=pid=>{
  if(pid==='fit_hyb')return s.fittedMode==='hyb'&&!s.ach&&!s.genre&&!s.designer&&s.diff==='';
  if(pid==='fit_site')return s.fittedMode==='site'&&!s.ach&&!s.genre&&!s.designer&&s.diff==='';
  if(pid==='fit_ext')return s.fittedMode==='ext'&&!s.ach&&!s.genre&&!s.designer&&s.diff==='';
  if(pid==='cun')return s.ach==='cun'&&!s.genre&&!s.designer&&!s.fittedMode;
  if(pid==='suo')return s.ach==='suo'&&!s.genre&&!s.designer&&!s.fittedMode;
  if(pid==='only_sss')return s.ach==='only_sss'&&!s.genre&&!s.fittedMode;
  if(pid==='one_justice30')return s.ach==='one_justice'&&!s.genre&&!s.designer&&!s.fittedMode;
  if(pid==='op_inversion')return s.ach==='op_inversion'&&!s.genre&&!s.designer&&!s.fittedMode;
  if(pid==='aj')return s.ach==='aj'&&!s.genre&&!s.designer&&!s.fittedMode;
  if(pid==='ajc')return s.ach==='ajc'&&!s.genre&&!s.fittedMode;
  if(pid==='touhou')return s.genre==='東方Project'&&!s.ach&&!s.fittedMode;
  if(pid==='vocaloid')return s.genre==='niconico'&&!s.ach&&!s.fittedMode;
  if(pid==='lemon')return s.designer==='柠檬'&&!s.ach&&!s.fittedMode;
  return false;
 };

 const moreCount=[s.fittedMode,s.genre,s.version,s.diff,s.level,s.constant,s.designer,s.ach,s.exactScore,s.song50Key,s.poolMode==='withNew',![30,50].includes(cnt)].filter(Boolean).length;
 const availLevels=['16','15+','15','14+','14','13+','13','12+','12','11+','11','10+','10'];
 const regInfo164=typeof parseLibraryRegion164==='function'?parseLibraryRegion164(libraryRegion):{base:'cn',includeDeleted:libraryRegion==='jp_all'};
 const activeCutoff114=Number(comboScope107(regInfo164.base,constantVersion).version||constantVersion);
 const allowedComboVers114=COMBO_VERSIONS107.filter(v=>v.version<=activeCutoff114);
 const playedSongs=(rows||[]).filter(r=>(regInfo164.includeDeleted||!r.deleted)&&(r.chartVersion??r.version)<=activeCutoff114&&r.played&&Number.isInteger(r.score)&&Number.isFinite(r.constant)).sort((a,b)=>(b.rating||0)-(a.rating||0)).slice(0,80);

 const missingNotes1J127=s.ach==='one_justice'?(rows||[]).filter(r=>r.played&&r.full_combo==='alljustice'&&Number.isInteger(r.score)&&r.score>=1000000&&r.score<1010000&&!(Number.isSafeInteger(Number(typeof r.notes==='number'?r.notes:r.notes?.total))&&Number(typeof r.notes==='number'?r.notes:r.notes?.total)>0&&Number(typeof r.notes==='number'?r.notes:r.notes?.total)<20000)).length:0;
 panel.classList.toggle('is-open114',Boolean(s.open));
 panel.classList.toggle('is-active114',Boolean(active));
 panel.innerHTML=`
  <div class="combo-head107">
   <div class="combo-head-left107">
    <span class="combo-title107">自定义分表</span>
    ${active?`<span class="combo-active-pill114">${esc(comboSummaryLabel107())}</span>`:`<span class="combo-hint114">拟合B50 / 寸 / 名刀 / 1JUSTICE30 / 多维筛选</span>`}
    ${missingNotes1J127>0?`<span class="combo-hint114" title="缺少有效总物量（1–19,999）的 AJ 谱面不参与 1J 精确反推">${missingNotes1J127} 张 AJ 缺物量已跳过</span>`:''}
   </div>
   <div class="combo-head-actions114">
    <label class="checkbox-row combo-del-toggle313" title="快速切换当前分表是否包含所选区服删除曲（与全局默认含删除曲偏好同步）"><input type="checkbox" id="comboIncludeDeletedToggle313"${regInfo164.includeDeleted?' checked':''}><span>含删除曲</span></label>
    <button type="button" class="btn small" id="comboCmdGuideBtn151" title="查看自定义分表与 QQ 机器人精简指令示范">指令示范</button>
    ${active?`<button type="button" class="btn small" id="comboResetTop107">重置</button>`:''}
    <button type="button" class="btn small ${s.open?'gold':''}" id="comboToggleBtn107" aria-expanded="${s.open}">${s.open?'收起组合筛选':'展开组合筛选'}</button>
   </div>
  </div>
  ${s.open?`<div class="combo-body107">
   <div class="combo-presets-block114">
    <div class="combo-presets-head114">
     <span class="combo-presets-label114">快捷预设</span>
     <div class="combo-limit-quick107" role="group" aria-label="分表曲目数快捷切换">
      <button type="button" class="btn small ${cnt===30?'gold':''}" data-combo-limit="30">30首</button>
      <button type="button" class="btn small ${cnt===50?'gold':''}" data-combo-limit="50">50首</button>
     </div>
    </div>
    <div class="combo-quick-strip107" role="group" aria-label="自定义分表快捷预设">
     ${quickPresets.map(p=>`<button type="button" class="btn small combo-pill107 ${isPresetActive(p.id)?'is-active':''}" data-combo-preset="${p.id}">${esc(p.label)}</button>`).join('')}
    </div>
   </div>
   <form class="combo-cmd-row107" id="comboCmdForm107">
    <input type="search" id="comboCmdInput107" value="${esc(s.command)}" placeholder="如 东方紫寸50、AJ30" aria-label="自定义分表快捷指令">
    <button type="submit" class="btn gold small">应用</button>
    <button type="button" class="btn small" id="comboClearBtn107">清空</button>
   </form>
   <details class="combo-more" id="comboMore"${comboMoreOpen??matchMedia('(min-width:761px)').matches?' open':''}>
   <summary>更多条件${moreCount?` <b>已选 ${moreCount} 项</b>`:''}</summary>
   <div class="combo-grid107">
    <label class="combo-field107">使用定数
     <select id="comboFitted188">
      <option value="" ${s.fittedMode===''?'selected':''}>官方定数（默认）</option>
      <option value="hyb" ${s.fittedMode==='hyb'?'selected':''}>拟合定数 · 混合统计（站内+站外）</option>
      <option value="site" ${s.fittedMode==='site'?'selected':''}>拟合定数 · 站内统计</option>
      <option value="ext" ${s.fittedMode==='ext'?'selected':''}>拟合定数 · 站外统计（CS+chunirec）</option>
     </select>
    </label>
    <label class="combo-field107">乐曲分类
     <select id="comboGenre107">
      <option value="">全部分类</option>
      ${COMBO_GENRES107.map(g=>`<option value="${esc(g.id)}" ${s.genre===g.id?'selected':''}>${esc(g.label)}</option>`).join('')}
     </select>
    </label>
    <label class="combo-field107">收录版本
     <select id="comboVer107">
      <option value="">全部版本（截至当前定数）</option>
      ${allowedComboVers114.map(v=>`<option value="${v.version}" ${String(s.version)===String(v.version)?'selected':''}>${esc(v.label)}</option>`).join('')}
     </select>
    </label>
    <label class="combo-field107">谱面难度
     <select id="comboDiff107">
      <option value="">全部常规难度</option>
      <option value="3" ${s.diff==='3'?'selected':''}>紫 MASTER</option>
      <option value="4" ${s.diff==='4'?'selected':''}>黑 ULTIMA</option>
      <option value="2" ${s.diff==='2'?'selected':''}>红 EXPERT</option>
      <option value="1" ${s.diff==='1'?'selected':''}>黄 ADVANCED</option>
      <option value="0" ${s.diff==='0'?'selected':''}>绿 BASIC</option>
      ${s.fittedMode?`<option value="5" ${s.diff==='5'?'selected':''}>WE (等效拟合定数)</option>`:''}
     </select>
    </label>
    <label class="combo-field107">等级
     <select id="comboLevel107">
      <option value="">全部等级</option>
      ${availLevels.map(lv=>`<option value="${lv}" ${s.level===lv?'selected':''}>LV ${lv}</option>`).join('')}
     </select>
    </label>
    <label class="combo-field107">指定定数
     <input type="number" id="comboConst107" min="1" max="17" step="0.1" value="${esc(s.constant)}" placeholder="如 14.5">
    </label>
    <label class="combo-field107">谱师 / 曲师
     <input type="search" id="comboDesigner107" value="${esc(s.designer)}" placeholder="如：柠檬 / 企鹅 / 桃子猫">
    </label>
    <label class="combo-field107">成绩条件
     <select id="comboAch107">
      ${COMBO_ACH_LIST107.map(a=>`<option value="${a.id}" ${s.ach===a.id?'selected':''}>${esc(a.label)}</option>`).join('')}
     </select>
    </label>
    <label class="combo-field107">指定分数
     <input type="number" id="comboExactScore107" min="0" max="1010000" step="1" value="${esc(s.exactScore)}" placeholder="如 1007499">
    </label>
    <label class="combo-field107">分表曲目数（1～200）
     <input type="number" id="comboLimitInput107" min="1" max="200" step="1" value="${cnt}">
    </label>
    <label class="combo-field107">分池策略
     <select id="comboPoolMode107">
      <option value="all50" ${s.poolMode==='all50'?'selected':''}>完整填满 (按 Rating 降序取前 ${cnt} 首)</option>
      <option value="withNew" ${s.poolMode==='withNew'?'selected':''}>含 NEW 分池 (按旧曲 + 新曲比例)</option>
     </select>
    </label>
    <label class="combo-field107">单曲×${cnt} 模拟
     <select id="comboSong50Sel107">
      <option value="">不启用单曲重复</option>
      ${playedSongs.map(r=>`<option value="${r.id}:${r.level_index}"${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(r.title):''} ${s.song50Key===`${r.id}:${r.level_index}`?'selected':''}>${esc(r.title)} (${DIFF[r.level_index]} · ${r.score.toLocaleString()})</option>`).join('')}
     </select>
    </label>
   </div>
   </details>
   <div class="combo-summary-bar107">
    <span>当前分表条件：<b>${esc(comboSummaryLabel107())}</b></span>
    <div style="display:flex;gap:6px">
     <button type="button" class="btn gold small" id="comboExportPngBtn107">导出当前分表 PNG</button>
    </div>
   </div>
  </div>`:''}
 `;

 const more=panel.querySelector('#comboMore>summary');
 if(more)more.onclick=()=>{comboMoreOpen=!more.parentElement.open;};
 panel.querySelectorAll('[data-combo-preset]').forEach(btn=>{
  btn.onclick=()=>{
   const pid=btn.dataset.comboPreset;
   if(isPresetActive(pid)){
    resetComboState107(true);
   }else{
    const preset=quickPresets.find(p=>p.id===pid);
    if(preset)preset.apply();
   }
   page=1;render();
  };
 });
 panel.querySelectorAll('[data-combo-limit]').forEach(btn=>{
  btn.onclick=()=>{
   comboState107.limit=Number(btn.dataset.comboLimit)||50;
   page=1;render();
  };
 });
 const comboDelChk313=$('#comboIncludeDeletedToggle313');
 if(comboDelChk313){
  comboDelChk313.onchange=e=>{
   const on=Boolean(e.target.checked);
   if(typeof window.setDefaultIncludeDeleted313==='function'){
    window.setDefaultIncludeDeleted313(on,{notify:false});
   }else{
    const curBase=typeof parseLibraryRegion164==='function'?parseLibraryRegion164(libraryRegion).base:'cn';
    libraryRegion=typeof composeLibraryRegion164==='function'?composeLibraryRegion164(curBase,on):(on?curBase+'_all':curBase);
    if(typeof changeQueryCatalog==='function')changeQueryCatalog();
    else render();
   }
  };
 }
 if($('#comboCmdGuideBtn151')){
  $('#comboCmdGuideBtn151').onclick=()=>{
   if(typeof window.DeepChuniArcade151?.openCommandGuide==='function')window.DeepChuniArcade151.openCommandGuide('combo');
  };
 }
 if($('#comboResetTop107')){
  $('#comboResetTop107').onclick=()=>{resetComboState107(false);page=1;render();};
 }
 $('#comboToggleBtn107').onclick=()=>{
  comboState107.open=!comboState107.open;
  if(comboState107.open&&typeof creatorSearchMatch103!=='function'&&typeof window.ensureChunk198==='function'){
   window.ensureChunk198('creator-search').then(()=>{if(comboState107.command)parseComboCommand107(comboState107.command);if(comboState107.designer)render();}).catch(()=>{});
  }
  renderComboQueryPanel107();
 };
 const headLeft=panel.querySelector('.combo-head-left107');
 if(headLeft){
  headLeft.style.cursor='pointer';
  headLeft.onclick=()=>{
   comboState107.open=!comboState107.open;
   if(comboState107.open&&typeof creatorSearchMatch103!=='function'&&typeof window.ensureChunk198==='function'){
    window.ensureChunk198('creator-search').then(()=>{if(comboState107.command)parseComboCommand107(comboState107.command);if(comboState107.designer)render();}).catch(()=>{});
   }
   renderComboQueryPanel107();
  };
 }
 if(s.open){
  $('#comboCmdForm107').onsubmit=e=>{
   e.preventDefault();
   const rawCmd=$('#comboCmdInput107').value;
   if(typeof creatorSearchMatch103!=='function'&&typeof window.ensureChunk198==='function'){
    window.ensureChunk198('creator-search').then(()=>{parseComboCommand107(rawCmd);page=1;render();}).catch(()=>{parseComboCommand107(rawCmd);page=1;render();});
    return;
   }
   parseComboCommand107(rawCmd);
   page=1;render();
  };
  $('#comboClearBtn107').onclick=()=>{resetComboState107(false);page=1;render();};
  const syncFromInputs=()=>{
   comboState107.fittedMode=$('#comboFitted188')?.value||'';
   if(!comboState107.fittedMode&&comboState107.diff==='5')comboState107.diff='';
   comboState107.genre=$('#comboGenre107').value;
   comboState107.version=$('#comboVer107').value;
   comboState107.diff=$('#comboDiff107').value;
   comboState107.level=$('#comboLevel107').value;
   comboState107.constant=$('#comboConst107').value.trim();
   comboState107.designer=$('#comboDesigner107').value.trim();
   comboState107.ach=$('#comboAch107').value;
   comboState107.exactScore=$('#comboExactScore107').value.trim();
   comboState107.poolMode=$('#comboPoolMode107').value;
   comboState107.song50Key=$('#comboSong50Sel107').value;
   const rawLim=Number($('#comboLimitInput107')?.value);
   if(Number.isInteger(rawLim)&&rawLim>=1&&rawLim<=200)comboState107.limit=rawLim;
   page=1;render();
  };
  for(const id of ['comboFitted188','comboGenre107','comboVer107','comboDiff107','comboLevel107','comboConst107','comboDesigner107','comboAch107','comboExactScore107','comboPoolMode107','comboSong50Sel107','comboLimitInput107']){
   const el=$('#'+id);
   if(el)el.onchange=syncFromInputs;
  }
  if($('#comboExportPngBtn107')){
   $('#comboExportPngBtn107').onclick=()=>openShareExport('b50');
  }
 }
}

// PART 3: Hook Record Tools, Ranking List, Cards, Detail & Share Export
let deletedFilterMode223='exclude';
let lastSyncedRegionDel313=null;

function renderDeletedFilterControl108(){
 const panel=$('#filterPanel');
 if(!panel)return;
 $('#quickDeletedScoresBtn107')?.remove();
 const allDel=getDeletedRows107();
 const hasDeleted=allDel.length>0;
 const regInfo=typeof parseLibraryRegion164==='function'?parseLibraryRegion164(libraryRegion):{base:'jp',includeDeleted:libraryRegion==='jp_all'};
 let group=$('#deletedFilterGroup108');
 if(!hasDeleted){
  if(group)group.hidden=true;
  return;
 }
 if(!group){
  group=document.createElement('div');
  group.id='deletedFilterGroup108';
  group.className='filtergroup deleted-filter-group108';
  group.innerHTML='<div class="filterlabel">删除曲 <small id="deletedCount223"></small></div><div class="statechoices del-seg223" id="deletedModeFilters223"><label><input name="deletedFilterMode223" type="radio" value="exclude" checked><span>不含</span></label><label><input name="deletedFilterMode223" type="radio" value="include"><span>含删曲</span></label><label><input name="deletedFilterMode223" type="radio" value="only"><span>仅删曲</span></label></div>';
  const playGroup=$('#playFilters')?.closest('.filtergroup');
  if(playGroup)playGroup.after(group);
  else panel.append(group);
 }
 group.hidden=false;
 const playedCount=allDel.filter(r=>r.played&&Number.isInteger(r.score)).length;
 const cntEl=$('#deletedCount223');
 if(cntEl)cntEl.textContent=playedCount>0?`(${playedCount})`:`(${allDel.length})`;
 // Sync active mode with recordsView & global region includeDeleted flag
 if(tab==='records'&&recordsView==='deleted'){
  deletedFilterMode223='only';
 }else if(deletedFilterMode223==='only'||lastSyncedRegionDel313!==Boolean(regInfo.includeDeleted)){
  deletedFilterMode223=regInfo.includeDeleted?'include':'exclude';
 }
 lastSyncedRegionDel313=Boolean(regInfo.includeDeleted);
 const radios=[...group.querySelectorAll('input[name="deletedFilterMode223"]')];
 radios.forEach(rad=>{
  rad.checked=rad.value===deletedFilterMode223;
  if(!rad.dataset.bound223){
   rad.dataset.bound223='1';
   rad.addEventListener('change',()=>{
    if(!rad.checked)return;
    deletedFilterMode223=rad.value;
    if(deletedFilterMode223==='only'){
     tab='records';
     recordsView='deleted';
     deletedPlayedOnly107=false;
    }else{
     if(recordsView==='deleted')recordsView='all';
     deletedPlayedOnly107=false;
    }
    goalKeys=null;
    page=1;
    render();
   });
  }
 });
 const resetBtn=$('#resetBtn');
 if(resetBtn&&!resetBtn.dataset.delReset108){
  resetBtn.dataset.delReset108='1';
  resetBtn.addEventListener('click',()=>{
   deletedFilterMode223='exclude';
   deletedPlayedOnly107=false;
   if(recordsView==='deleted')recordsView='all';
  },true);
 }
}

if(typeof renderRecordTools==='function'){
 const renderRecordToolsBase107=renderRecordTools;
 renderRecordTools=function(){
  const hasDel164=getDeletedRows107().length>0;
  if(!hasDel164&&recordsView==='deleted')recordsView='all';
  renderRecordToolsBase107();
  $('#quickDeletedScoresBtn107')?.remove();
  const seg=$('#recordsTools .record-segments');
  if(seg){
   let delBtn=seg.querySelector('[data-record-view="deleted"]');
   const recBtn=seg.querySelector('[data-record-view="recents"]');
   if(hasDel164){
    if(!delBtn){
     delBtn=document.createElement('button');
     delBtn.className='btn';
     delBtn.dataset.recordView='deleted';
     delBtn.textContent='删除曲';
     delBtn.onclick=()=>{recordsView='deleted';deletedPlayedOnly107=false;goalKeys=null;page=1;render();};
     if(recBtn)seg.insertBefore(delBtn,recBtn);
     else seg.append(delBtn);
    }else if(recBtn&&delBtn.nextElementSibling!==recBtn){
     seg.insertBefore(delBtn,recBtn);
    }
    const active=recordsView==='deleted'&&!deletedPlayedOnly107;
    delBtn.classList.toggle('gold',active);
    delBtn.setAttribute('aria-pressed',String(active));
   }else if(delBtn){
    delBtn.remove();
   }
  }
  renderDeletedFilterControl108();
 };
}

if(typeof renderRankingList==='function'){
 const renderRankingListBase107=renderRankingList;
 renderRankingList=function(){
  if(tab==='records'&&recordsView==='deleted'&&getDeletedRows107().length>0){
   const allDel=getDeletedRows107();
   const playedDelCount=allDel.filter(r=>r.played&&Number.isInteger(r.score)).length;
   list=filterDeletedRows107();
   const regInfo=typeof parseLibraryRegion164==='function'?parseLibraryRegion164(libraryRegion):{base:'jp',includeDeleted:libraryRegion==='jp_all',label:'日服'};
   const baseLabel=regInfo.base==='cn'?'国服':regInfo.base==='intl'?'国际服':'日服';
   const inAll=Boolean(regInfo.includeDeleted);
   $('#listTitle').innerHTML=`${deletedPlayedOnly107?'删除曲成绩':'删除曲'} <small>${list.length} 条 · ${inAll?baseLabel+'（含删除曲 · 计入 OP 与分表）':baseLabel+'删除曲（未勾选含删除曲 · 不计入 OP 与分表）'}</small>`;
   const vn=$('#viewNote');
   vn.innerHTML=`<div class="b50-stat-summary" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px">
    <span>${inAll?`当前已勾选「含删除曲」：${baseLabel}删除曲正常参与 OP 与 B50 计算`:`当前未勾选「含删除曲」：${baseLabel}曾收录过的删除曲严格排除于 OP 与 B50 之外（勾选上方「含删除曲」可计入）`}</span>
    <span style="display:inline-flex;gap:6px">
     <button type="button" class="btn small ${deletedPlayedOnly107?'gold':''}" id="delFilterPlayedBtn107">仅看已有成绩 (${playedDelCount})</button>
     <button type="button" class="btn small ${!deletedPlayedOnly107?'gold':''}" id="delFilterAllBtn107">全部删除曲 (${allDel.length})</button>
    </span>
   </div>`;
   vn.hidden=false;
   const pBtn=$('#delFilterPlayedBtn107'),aBtn=$('#delFilterAllBtn107');
   if(pBtn)pBtn.onclick=()=>{deletedPlayedOnly107=true;page=1;render();};
   if(aBtn)aBtn.onclick=()=>{deletedPlayedOnly107=false;page=1;render();};
   if($('#achievementConsole'))$('#achievementConsole').hidden=!inAll;
   for(const id of ['listHeader','searchRow','selectedFilters','cards','pagination'])$('#'+id).hidden=false;
   renderCards();
   return;
  }
  if(tab==='records'&&recordsView==='b50'&&rankingMode!=='selection'&&isComboActive107()){
   const comboRows=computeComboB50Rows107(b50Filtered?structural().filter(listFilter):rows);
   const floorU=v=>typeof ratingUnits==='function'?ratingUnits(v):Math.floor(Math.max(0,v||0)*100+1e-7);
   const targetLimit=comboLimit107();
   list=comboRows;
   const denom=Math.max(1,list.length);
   const meanTarget=list.length?opFixed(list.reduce((s,r)=>s+floorU(r.rating),0)/(targetLimit*100),4):'—';
   const meanActual=list.length?opFixed(list.reduce((s,r)=>s+floorU(r.rating),0)/(denom*100),4):'—';
   const label=comboSummaryLabel107();
   const verMeta=typeof CONSTANT_VERSIONS!=='undefined'?CONSTANT_VERSIONS.find(v=>v.version===Number(constantVersion)):null;
   const verTag=verMeta&&typeof versionLabel==='function'?versionLabel(verMeta):'';
   const latestVer=typeof defaultConstantVersion==='function'?defaultConstantVersion(libraryRegion):(libraryRegion==='cn'?24500:25500);
   const cutoffSuffix=Number(constantVersion)<latestVer&&verTag?` · 截至 ${verTag} 定数`:'';
   $('#listTitle').innerHTML=`自定义分表 <small>${list.length} / ${targetLimit} 条 · ${esc(label)}${esc(cutoffSuffix)}</small>`;
   const vn=$('#viewNote');
   let fqHtml189='';
   if(comboState107.fittedMode&&typeof fittedB50QualityStats189==='function'){
    const regInfoQ=typeof parseLibraryRegion164==='function'?parseLibraryRegion164(libraryRegion):{base:libraryRegion==='cn'?'cn':'jp',includeDeleted:libraryRegion==='jp_all'};
    const offCutoff=comboScope107(regInfoQ.base,constantVersion).version;
    const offPool=(b50Filtered?structural().filter(listFilter):rows).filter(r=>(regInfoQ.includeDeleted||!r.deleted));
    const q=fittedB50QualityStats189(list,offPool,targetLimit,offCutoff);
    const ndTxt=Number.isFinite(q.netDiff)?((q.netDiff>0.0004?'+':q.netDiff<-0.0004?'':'±')+(Math.abs(q.netDiff)<=0.0004?'0.00':q.netDiff.toFixed(2))):'';
    const ndCls=Number.isFinite(q.netDiff)?(q.netDiff>=0.02?'is-up':q.netDiff<=-0.02?'is-water':'is-eq'):'is-eq';
    fqHtml189=`<div class="fitted-quality-panel189">`+
     `<div class="fq-head189">`+
      `<span class="fq-chip189 is-dry">干货 <b>${q.dryPct}%</b> (${q.dry})</span>`+
      `<span class="fq-chip189 is-firm">偏硬 <b>${q.firmPct||0}%</b> (${q.firm||0})</span>`+
      `<span class="fq-chip189 is-std">标准 <b>${q.stdPct}%</b> (${q.std})</span>`+
      `<span class="fq-chip189 is-soft">偏水 <b>${q.softPct||0}%</b> (${q.soft||0})</span>`+
      `<span class="fq-chip189 is-water">水分 <b>${q.waterPct}%</b> (${q.water})</span>`+
      ((q.we||0)>0?`<span class="fq-chip189 is-we205">终末 <b>${q.wePct||0}%</b> (${q.we})</span>`:'')+
      ((q.del||0)>0?`<span class="fq-chip189 is-del206">删曲 <b>${q.delPct||0}%</b> (${q.del})</span>`:'')+
      (ndTxt?`<span class="fq-net189 ${ndCls}">较官方混合B${targetLimit} <b>${ndTxt}</b></span>`:'')+
     `</div>`+
     `<div class="fq-bar189" role="img" aria-label="干货 ${q.dryPct}%、偏硬 ${q.firmPct||0}%、标准 ${q.stdPct}%、偏水 ${q.softPct||0}%、水分 ${q.waterPct}%${(q.we||0)>0?`、终末 ${q.wePct||0}%`:''}${(q.del||0)>0?`、删曲 ${q.delPct||0}%`:''}">`+
      (q.dryPct>0?`<i class="is-dry" style="width:${q.dryPct}%"></i>`:'')+
      ((q.firmPct||0)>0?`<i class="is-firm" style="width:${q.firmPct}%"></i>`:'')+
      (q.stdPct>0?`<i class="is-std" style="width:${q.stdPct}%"></i>`:'')+
      ((q.softPct||0)>0?`<i class="is-soft" style="width:${q.softPct}%"></i>`:'')+
      (q.waterPct>0?`<i class="is-water" style="width:${q.waterPct}%"></i>`:'')+
      ((q.wePct||0)>0?`<i class="is-we205" style="width:${q.wePct}%"></i>`:'')+
      ((q.delPct||0)>0?`<i class="is-del206" style="width:${q.delPct}%"></i>`:'')+
     `</div>`+
    `</div>`;
   }
   vn.innerHTML=`<div class="b50-stat-summary">自定义分表【${esc(label)}】· 按 ${targetLimit} 首折算：<b>${meanTarget}</b>（当前 ${list.length} 首均值：${meanActual}）${esc(cutoffSuffix)}</div>${fqHtml189}`;
   vn.hidden=false;
   for(const id of ['listHeader','searchRow','selectedFilters','cards','pagination'])$('#'+id).hidden=false;
   renderCards();
   return;
  }
  renderRankingListBase107();
  // v223: Honor 3-state Deleted Song filter (exclude / include / only) across CN & JP catalogs
  const regInfo164=typeof parseLibraryRegion164==='function'?parseLibraryRegion164(libraryRegion):{base:'jp',includeDeleted:libraryRegion==='jp_all',label:'日服'};
  if(tab==='records'&&recordsView==='all'&&!goalKeys&&getDeletedRows107().length>0){
   if(deletedFilterMode223==='exclude'){
    const beforeLen=list.length;
    if(beforeLen&&list.some(r=>r.deleted)){
     list=list.filter(r=>!r.deleted);
     if(list.length!==beforeLen){
      $('#listTitle').innerHTML=`全部乐曲成绩 <small>${list.length} 条</small>`;
      renderCards();
     }
    }
   }else if(deletedFilterMode223==='include'){
    const delList=filterDeletedRows107();
    if(delList.length){
     const seen=new Set(list.map(r=>typeof key==='function'?key(r):`${r.id}:${r.level_index}`));
     const merged=[...list];
     let added=0;
     for(const dr of delList){
      const k=typeof key==='function'?key(dr):`${dr.id}:${dr.level_index}`;
      if(!seen.has(k)){seen.add(k);merged.push(dr);added++;}
     }
     if(added>0||merged.some(r=>r.deleted)){
      const sort=$('#sortSelect')?.value||'rating';
      const cmp=(a,b)=>compareScoreRows(a,b,sort,scoreSortDirection);
      if(typeof sortRowsWithSearch104==='function')sortRowsWithSearch104(merged,$('#searchInput')?.value,cmp);
      else merged.sort(cmp);
      list=merged;
      const totalDelInList=list.filter(r=>r.deleted).length;
      $('#listTitle').innerHTML=`全部乐曲成绩 <small>${list.length} 条（含 ${totalDelInList} 条删除曲）</small>`;
      const fhc223=$('#filterHeadCount223');
      if(fhc223)fhc223.textContent=`${list.length.toLocaleString()} 谱`;
      renderCards();
     }
    }
   }
  }
 };
}

if(typeof renderCards==='function'){
 const renderCardsBase107=renderCards;
 renderCards=function(){
  renderCardsBase107();
  const cardsRoot=$('#cards');
  if(!cardsRoot)return;
  $$('#cards .scorecard').forEach(el=>{
   const k=el.dataset.key,idx=Number(el.dataset.rowIndex);
   const r=(Number.isInteger(idx)&&cardsRoot.__sliceRows?.[idx])||cardsRoot.__rowMap85?.get(k)||(typeof list!=='undefined'&&list.find(x=>key(x)===k));
   if(!r)return;
   if(r.deleted){
    const regInfo164=typeof parseLibraryRegion164==='function'?parseLibraryRegion164(libraryRegion):{includeDeleted:libraryRegion==='jp_all'};
    const excludedInStdJp=!regInfo164.includeDeleted;
    if(excludedInStdJp){
     el.classList.add('is-deleted-song107');
     el.classList.remove('op-not-counted');
    }
    let row=el.querySelector('.scorecard-badge-row');
    if(!row){
     el.classList.add('has-badge-row');
     el.insertAdjacentHTML('afterbegin','<div class="scorecard-badge-row"></div>');
     row=el.querySelector('.scorecard-badge-row');
    }
    if(excludedInStdJp)row.querySelector('.op-not-counted-tag')?.remove();
    if(!row.querySelector('.deleted-song-tag107')){
     row.insertAdjacentHTML('beforeend',`<span class="deleted-song-tag107" title="收录版本：${esc(VER_LABELS107[r.songVersion||r.version]||r.version)}">删除曲</span>`);
    }
    if(excludedInStdJp){
     const bottomSpan=el.querySelector('.cardbottom>span');
     if(bottomSpan){
      bottomSpan.innerHTML=`<span>${esc(VER_LABELS107[r.songVersion||r.version]||'历史')} · ${r.rating!=null?'参考 RT '+ratingMarkup(r.rating):'不计入 OP'}</span>`;
     }
    }
   }
  });
 };
}

function detailDeletedBanner107(r){
  const box=$('#detailBody');
  if(!box||!r)return;
  if(r.deleted&&!box.querySelector('.deleted-detail-banner107')){
   const verTxt=VER_LABELS107[r.songVersion||r.version]||r.version||'历史版本';
   const regInfo164=typeof parseLibraryRegion164==='function'?parseLibraryRegion164(libraryRegion):{base:'jp',includeDeleted:libraryRegion==='jp_all',label:'日服'};
   const baseLbl164=regInfo164.base==='cn'?'国服':regInfo164.base==='intl'?'国际服':'日服';
   const modeNote=regInfo164.includeDeleted?`当前已勾选「含删除曲」，${baseLbl164}删除曲已正常计入 OP 与 B50 分表。`:`当前未勾选「含删除曲」，${baseLbl164}删除曲不计入 OP 与 B50 分表（勾选「含删除曲」可计入）。`;
   box.insertAdjacentHTML('afterbegin',`<div class="deleted-detail-banner107">删除曲 · 收录版本：<b>${esc(verTxt)}</b> · ${esc(modeNote)}</div>`);
  }
}

// shareExportSelection 在网页端随导出懒加载块到达，块末尾调用 __dcHookExport107 再挂上组合筛选；
// 渲染包里该函数已先定义，这里直接挂上。
function installComboShareSelection107(){
 if(typeof shareExportSelection!=='function'||shareExportSelection.__combo107)return;
 const shareExportSelectionBase107=shareExportSelection;
 shareExportSelection=function(all,opts={}){
  // 临时套用指令，不改页面分表状态
  if(opts?.comboCommand){
   const saved=comboState107;
   try{
    resetComboState107();
    parseComboCommand107(opts.comboCommand);
    return shareExportSelection(all,{...opts,comboCommand:'',ignoreCombo:false});
   }finally{
    comboState107=saved;
   }
  }
  if(!opts?.ignoreCombo&&isComboActive107()&&opts?.mode!=='level'){
   const targetLimit=comboLimit107();
   const effRegion=opts?.region||libraryRegion;
   const effVersion=Number(opts?.version||constantVersion)||24500;
   const comboRows=computeComboB50Rows107(all,{region:effRegion,version:effVersion});
   const s=comboState107;
   const pureCount=!s.genre&&!s.version&&s.diff===''&&!s.level&&!s.constant&&!s.designer&&!s.ach&&!s.exactScore&&!s.fittedMode&&!s.song50Key&&!s.sortAsc;
   const pureFitted=Boolean(s.fittedMode)&&!s.genre&&!s.version&&s.diff===''&&!s.level&&!s.constant&&!s.designer&&!s.ach&&!s.exactScore&&!s.song50Key&&!s.sortAsc;
   const label=pureCount?(s.poolMode==='withNew'?('自定义 B'+targetLimit+' (含NEW)'):('全曲 B'+targetLimit)):pureFitted?comboSummaryLabel107():('自定义分表 · '+comboSummaryLabel107());
   const groupLabel=pureCount?(s.poolMode==='withNew'?('CUSTOM B'+targetLimit+' (OLD + NEW)'):('BEST '+targetLimit)):label;
   const regInfoExp=typeof parseLibraryRegion164==='function'?parseLibraryRegion164(effRegion):{base:effRegion==='cn'?'cn':'jp',includeDeleted:effRegion==='jp_all'||effRegion==='cn_all'||effRegion==='intl_all'};
   const slicedRows=comboRows.slice(0,targetLimit);
   const fittedQuality=s.fittedMode&&typeof fittedB50QualityStats189==='function'
    ?fittedB50QualityStats189(slicedRows,(all||[]).filter(r=>regInfoExp.includeDeleted||!r.deleted),targetLimit,comboScope107(regInfoExp.base,effVersion).version)
    :null;
   return {
    custom:true,
    combo:true,
    fittedMode:s.fittedMode||'',
    fittedQuality,
    targetLimit,
    label,
    groups:[{label:groupLabel,rows:slicedRows}]
   };
  }
  return shareExportSelectionBase107(all,opts);
 };
 shareExportSelection.__combo107=true;
}
installComboShareSelection107();
window.__dcHookExport107=installComboShareSelection107;

// PART 4: Map Rewards & Task Songs Explorer in Toolbox (地图奖励与课题曲预览)
async function loadMaps107(){
 if(mapsCache107)return mapsCache107;
 if(mapsLoading107)return null;
 mapsLoading107=true;
 try{
  const rev=typeof buildRev105==='function'?buildRev105():(typeof BUILD_INFO==='object'&&BUILD_INFO?.appRevision?BUILD_INFO.appRevision:'139');
  mapsCache107=await api('/api/maps?rev='+encodeURIComponent(rev));
 }catch{
  mapsCache107=null;
 }finally{
  mapsLoading107=false;
 }
 return mapsCache107;
}

const MAP_VERSIONS107=[
 ['all','全部版本'],
 ['mate','MATE'],
 ['verse','VERSE / X-VERSE / X-VERSE-X'],
 ['luminous','LUMINOUS / PLUS'],
 ['sun','SUN / PLUS'],
 ['new','NEW / PLUS'],
 ['paradise','PARADISE / LOST'],
 ['crystal','CRYSTAL / PLUS'],
 ['amazon','AMAZON / PLUS'],
 ['star','STAR / PLUS'],
 ['air','AIR / PLUS'],
 ['origin','ORIGIN / PLUS']
];

// One list render looks up hundreds of task songs, so the charts are indexed once and the index is dropped when that render ends.
let taskSongIndex=null;
function indexTaskSongs(){
 if(taskSongIndex)return taskSongIndex;
 const all=[...(typeof rows!=='undefined'?rows:[]),...getDeletedRows107()],group=key=>{const m=new Map();for(const r of all){const k=key(r);if(m.has(k))m.get(k).push(r);else m.set(k,[r]);}return m;};
 let titles;
 taskSongIndex={byId:group(r=>Number(r.id)),get byTitle(){return titles??=group(r=>normalizedAliasText(r.title));}};
 queueMicrotask(()=>{taskSongIndex=null;});
 return taskSongIndex;
}
function findRowForTaskSong107(taskSong){
 if(!taskSong)return null;
 const index=indexTaskSongs(),byId=taskSong.id!=null&&index.byId.get(Number(taskSong.id));
 if(byId)return byId.find(r=>r.level_index===3)||byId[byId.length-1];
 const byTitle=taskSong.title&&index.byTitle.get(normalizedAliasText(taskSong.title));
 return byTitle?byTitle.find(r=>r.level_index===3)||byTitle[0]:null;
}

// Maps the player has unfolded stay open while filtering, paging and adding to 待打.
const openMaps=new Set();
const mapRow=(image,main,action='')=>`<article class="course-row"><img class="course-track-jacket107" src="${esc(image)}" width="38" height="38" loading="lazy" decoding="async" alt=""><div class="course-row-main">${main}</div>${action}</article>`;
const mapSongImage=(song,r=findRowForTaskSong107(song))=>{const id=r?.jacket??r?.id??song.id;return id!=null?'/jacket/'+id:'/theme/xvx-logo';};
const mapCharacterImage=ch=>ch.id?themeHeadURL(ch.id):ch.gameId!=null?'/game-art/character/'+ch.gameId:'/asset/penguin';
// The folded row shows what a map gives, so one can be found by its pictures. Two lines at most.
function mapPictures(areas){
 const all=[...areas.filter(a=>a.taskSong).map(a=>[mapSongImage(a.taskSong),a.taskSong.title]),...areas.filter(a=>a.character).map(a=>[mapCharacterImage(a.character),a.character.name])],shown=all.length>20?all.slice(0,19):all;
 return all.length?`<span class="map-pictures">${shown.map(([src,name])=>`<img src="${esc(src)}" width="32" height="32" loading="lazy" decoding="async" alt="" title="${esc(name)}">`).join('')}${all.length>shown.length?`<small>+${all.length-shown.length}</small>`:''}</span>`:'';
}
function mapSongRow(song){
 if(!song)return '';
 const r=findRowForTaskSong107(song),k=r&&`${r.id}:${r.level_index}`,title=esc(r?.title||song.title),added=Boolean(r&&window.DeepChuni105?.isInTodo?.(r.id,r.level_index));
 const chart=r?`${DIFF[r.level_index]} ${r.level}${r.constant!=null?' · '+r.constant.toFixed(1):''}`:song.masLevel?`MASTER ${song.masLevel}${song.masConst!=null?' · '+Number(song.masConst).toFixed(1):''}`:'';
 const notes=[r?.played&&r.score!=null?r.score.toLocaleString()+(r.full_combo?' '+(HOME_LAMP_LABEL[r.full_combo]||r.full_combo.toUpperCase()):''):'未打过',song.unlockUltima?'解禁 ULTIMA':'',r?.deleted||song.deleted?'删除曲':''].filter(Boolean).join(' · ');
 return mapRow(mapSongImage(song,r),`<b>${r?`<button type="button" class="course-row-open" data-map-detail="${k}"${songTitleLangAttr200(r.title)}>${title}</button>`:`<span>${title}</span>`}</b><small>${chart?`<span class="course-diff-pill107 diff-${r?.level_index??3}">${esc(chart)}</span>`:''}<span>${esc(notes)}</span></small>`,
  r?`<button type="button" class="btn small todo-btn105 course-row-todo${added?' is-added':''}" data-map-todo="${k}" data-quick-todo105="${k}" aria-pressed="${added}">${added?'已待打':'+ 待打'}</button>`:'');
}
function mapCharacterRow(ch){
 if(!ch)return '';
 return mapRow(mapCharacterImage(ch),`<b>${ch.id?`<button type="button" class="course-row-open" data-map-chara="${esc(ch.id)}" data-map-chara-name="${esc(ch.name)}">${esc(ch.name)}</button>`:`<span>${esc(ch.name)}</span>`}</b><small>解禁角色</small>`);
}
function mapRewardRow({reward,taskSong,character,namePlateId}){
 if(!reward||(taskSong&&reward.includes('ULTIMA'))||(character&&reward.includes('メイト')))return '';
 if(namePlateId){
  const plate=mapsCache107.namePlates?.find(p=>p.id===namePlateId);
  if(plate)return mapArtLink(plate,'plate');
 }
 return `<p class="map-reward">奖励：${esc(reward)}</p>`;
}

function mapArtLink(item,kind){
 const url='/game-art/'+kind+'/'+encodeURIComponent(item.id);
 return `<a class="map-art-link" href="${url}" target="_blank" rel="noopener" title="查看原图"><img src="${url}" width="${Number(item.width)||576}" height="${Number(item.height)||228}" loading="lazy" decoding="async" alt=""><span>${esc(item.name)}${kind==='plate'?` · #${Number(item.id)}`:''}</span></a>`;
}

function mapArtGallery({namePlates,interfaceArt}){
 const groups=[['plate','姓名框',namePlates],['mate-plus','界面图集',interfaceArt]].filter(([, ,items])=>items?.length);
 if(!groups.length)return '';
 return `<details class="map-art-gallery"><summary><span><b>MATE PLUS 收藏图鉴</b><small>${groups.map(([,label,items])=>label+' '+items.length).join(' · ')}</small></span></summary>${groups.map(([kind,label,items])=>`<h5>${label}</h5><div class="map-art-grid">${items.map(item=>mapArtLink(item,kind)).join('')}</div>`).join('')}</details>`;
}

function renderMapExplorerInto107(container,opts={}){
 if(!container)return;
 const inDialog=opts.inDialog??Boolean(container.closest('#mapExplorerDialog107'));
 if(!mapsCache107?.maps){
  container.innerHTML='<p class="empty">地图与课题曲数据暂不可用，请稍后重试。</p>';
  return;
 }
 const allMaps=mapsCache107.maps;
 const q=mapSearch107.trim().toLowerCase();
 const filtered=allMaps.filter(m=>{
  if(mapVerFilter107!=='all'&&m.version!==mapVerFilter107)return false;
  if(mapCatFilter107!=='all'&&m.category!==mapCatFilter107)return false;
  const taskAreas=m.areas.filter(a=>a.taskSong);
  if(mapTaskFilter107==='has_task'&&!taskAreas.length)return false;
  if(mapTaskFilter107==='unplayed'){
   const hasUnplayed=taskAreas.some(a=>{const r=findRowForTaskSong107(a.taskSong);return !r||!r.played;});
   if(!hasUnplayed)return false;
  }
  if(mapTaskFilter107==='un_sss'){
   const hasUnSSS=taskAreas.some(a=>{const r=findRowForTaskSong107(a.taskSong);return !r||!r.played||(r.score||0)<1007500;});
   if(!hasUnSSS)return false;
  }
  if(q){
   const blob=[m.name,m.versionLabel,...m.areas.flatMap(a=>[a.taskSong?.title||'',a.taskSong?.artist||'',a.character?.name||'',a.reward||''])].join(' ').toLowerCase();
   if(!blob.includes(q))return false;
  }
  return true;
 });

 const pageSize=20;
 const totalPages=Math.max(1,Math.ceil(filtered.length/pageSize));
 mapPage107=Math.min(Math.max(1,mapPage107),totalPages);
 const shown=filtered.slice((mapPage107-1)*pageSize,mapPage107*pageSize);
 const totalTaskCount=filtered.reduce((n,m)=>n+m.areas.filter(a=>a.taskSong).length,0);
 const totalCharaCount=filtered.reduce((n,m)=>n+m.areas.filter(a=>a.character).length,0);
 const idAttr=id=>inDialog?` id="${id}"`:'';

 if(!container.querySelector('[data-map-toolbar]')){
  container.innerHTML=`
   <div class="v105-toolbar map-toolbar107"${idAttr('mapExplorerToolbar107')} data-map-toolbar>
    <div class="map-filter-row107">
     <select${idAttr('mapVerSel107')} data-map-ver aria-label="地图版本筛选">${MAP_VERSIONS107.map(([k,l])=>`<option value="${k}" ${mapVerFilter107===k?'selected':''}>${esc(l)}</option>`).join('')}</select>
     <select${idAttr('mapCatSel107')} data-map-cat aria-label="地图类型筛选">
      <option value="all" ${mapCatFilter107==='all'?'selected':''}>全部类型</option>
      <option value="main" ${mapCatFilter107==='main'?'selected':''}>主线</option>
      <option value="collab" ${mapCatFilter107==='collab'?'selected':''}>联动</option>
      <option value="special" ${mapCatFilter107==='special'?'selected':''}>特殊</option>
     </select>
     <select${idAttr('mapTaskSel107')} data-map-task aria-label="课题曲状态筛选">
      <option value="all" ${mapTaskFilter107==='all'?'selected':''}>全部状态</option>
      <option value="has_task" ${mapTaskFilter107==='has_task'?'selected':''}>有课题曲</option>
      <option value="unplayed" ${mapTaskFilter107==='unplayed'?'selected':''}>课题曲未打过</option>
      <option value="un_sss" ${mapTaskFilter107==='un_sss'?'selected':''}>课题曲没到 SSS</option>
     </select>
    </div>
    <input type="search"${idAttr('mapSearchInput107')} data-map-search value="${esc(mapSearch107)}" placeholder="搜索地图、课题曲或角色" aria-label="搜索地图或课题曲">
   </div>

   ${mapArtGallery(mapsCache107)}
   <div class="map-grid107"${idAttr('mapExplorerGrid107')} data-map-grid></div>
   <div class="group-pagination"${idAttr('mapExplorerPager107')} data-map-pager></div>
  `;
  container.querySelector('[data-map-ver]').onchange=e=>{mapVerFilter107=e.target.value;mapPage107=1;renderMapExplorerInto107(container,{inDialog});};
  container.querySelector('[data-map-cat]').onchange=e=>{mapCatFilter107=e.target.value;mapPage107=1;renderMapExplorerInto107(container,{inDialog});};
  container.querySelector('[data-map-task]').onchange=e=>{mapTaskFilter107=e.target.value;mapPage107=1;renderMapExplorerInto107(container,{inDialog});};
  let timer;
  container.querySelector('[data-map-search]').oninput=e=>{
   mapSearch107=e.target.value;mapPage107=1;
   clearTimeout(timer);timer=setTimeout(()=>renderMapExplorerInto107(container,{inDialog}),120);
  };
 }else{
  const verSel=container.querySelector('[data-map-ver]');if(verSel&&verSel.value!==mapVerFilter107)verSel.value=mapVerFilter107;
  const catSel=container.querySelector('[data-map-cat]');if(catSel&&catSel.value!==mapCatFilter107)catSel.value=mapCatFilter107;
  const taskSel=container.querySelector('[data-map-task]');if(taskSel&&taskSel.value!==mapTaskFilter107)taskSel.value=mapTaskFilter107;
 }

 const sumEl=container.querySelector('[data-map-summary]');
 if(sumEl){
  sumEl.remove();
 }

 const gridEl=container.querySelector('[data-map-grid]');
 const searching=Boolean(q)&&shown.length<=3;
 gridEl.innerHTML=shown.map(m=>{
  const areas=m.areas.filter(a=>a.taskSong||a.character||a.reward),listed=areas.length?areas:m.areas.slice(0,4),omitted=m.areas.length-listed.length;
  const songs=m.areas.filter(a=>a.taskSong).map(a=>findRowForTaskSong107(a.taskSong)),unplayed=songs.filter(r=>!r?.played).length;
  const category={main:'主线',collab:'联动'}[m.category]||'特殊';
  return `<details class="map-item" data-map-id="${esc(m.id)}"${openMaps.has(m.id)||searching?' open':''}>
   <summary><span><b>${esc(m.name)}</b><small>${esc(m.versionLabel.replace(/^CHUNITHM /,''))} · ${category} · ${m.areaCount} 区${m.totalSteps?` · 共 ${m.totalSteps.toLocaleString()} 格`:''}</small></span>${songs.length?`<small class="map-item-songs">课题曲 ${songs.length} 首<br>${unplayed?unplayed+' 首未打过':'全部打过'}</small>`:''}${mapPictures(m.areas)}</summary>
   ${listed.map(a=>`<h5>第 ${a.area} 区<small>${a.steps?`${a.steps} 格${a.totalSteps&&a.totalSteps!==a.steps?`，累计 ${a.totalSteps.toLocaleString()} 格`:''}`:'特殊条件'}</small></h5><div class="course-rows">${mapSongRow(a.taskSong)}${mapCharacterRow(a.character)}${mapRewardRow(a)}</div>`).join('')}
   ${omitted>0?`<p class="note">另有 ${omitted} 个区只给游戏内货币或道具，没有列出。</p>`:''}
  </details>`;
 }).join('')||'<p class="empty">没有符合条件的地图。</p>';
 gridEl.querySelectorAll('.map-item').forEach(el=>{el.ontoggle=()=>openMaps[el.open?'add':'delete'](el.dataset.mapId);});

 const pagerEl=container.querySelector('[data-map-pager]');
 if(pagerEl){
  pagerEl.innerHTML=`
   <button type="button" class="btn small"${idAttr('mapPrevBtn107')} data-map-prev ${mapPage107<=1?'disabled':''}>上一页</button>
   <span>${mapPage107} / ${totalPages} · ${filtered.length} 张地图</span>
   <button type="button" class="btn small"${idAttr('mapNextBtn107')} data-map-next ${mapPage107>=totalPages?'disabled':''}>下一页</button>
  `;
  pagerEl.querySelector('[data-map-prev]').onclick=()=>{mapPage107--;renderMapExplorerInto107(container,{inDialog});};
  pagerEl.querySelector('[data-map-next]').onclick=()=>{mapPage107++;renderMapExplorerInto107(container,{inDialog});};
 }

 gridEl.querySelectorAll('[data-map-detail]').forEach(btn=>{
  btn.onclick=()=>{
   const [sid,di]=btn.dataset.mapDetail.split(':').map(Number);
   const r=[...(rows||[]),...getDeletedRows107()].find(x=>Number(x.id)===sid&&Number(x.level_index)===di);
   if(r){
    detail(r);
   }
  };
 });
 gridEl.querySelectorAll('[data-map-todo]').forEach(btn=>{
  btn.onclick=async()=>{
   const [sid,di]=btn.dataset.mapTodo.split(':').map(Number);
   const r=(rows||[]).find(x=>Number(x.id)===sid&&Number(x.level_index)===di);
   if(r&&window.DeepChuni105?.toggleTodo){
    await window.DeepChuni105.toggleTodo(r);
   }else if(r&&window.DeepChuni105?.addTodo){
    await window.DeepChuni105.addTodo(r);
    btn.textContent='已待打';
   }
  };
 });
 gridEl.querySelectorAll('[data-map-chara]').forEach(btn=>{
  btn.onclick=()=>{
   const aid=btn.dataset.mapChara,cname=btn.dataset.mapCharaName;
   const d=insightDialog('mapCharaPreviewDialog107',cname||'角色立绘预览');
   d.querySelector('.insight-body').innerHTML=`<div style="text-align:center;padding:12px"><img src="${esc(themeURL(aid))}" alt="${esc(cname)}" style="max-width:100%;max-height:62vh;border-radius:14px;object-fit:contain"><p class="note" style="margin-top:10px">${esc(cname)}</p></div>`;
  };
 });
}

async function renderMapSection125(container){
 if(!container)return;
 if(!mapsCache107?.maps){
  container.innerHTML='<p class="note">正在加载历代地图奖励与课题曲数据…</p>';
  await loadMaps107();
 }
 if(!container.isConnected)return;
 renderMapExplorerInto107(container,{inDialog:false});
}

async function openMapExplorerDialog107(){
 const d=insightDialog('mapExplorerDialog107','地图与课题曲');
 d.classList.add('v105-dialog');
 d.style.maxWidth='1040px';
 const body=d.querySelector('.insight-body');
 body.innerHTML='<p class="note">正在加载历代地图奖励与课题曲数据…</p>';
 await loadMaps107();
 if(!d.open)return;
 renderMapExplorerInto107(body,{inDialog:true});
}

// Register into HOME_TOOL_LIST (Toolbox & Homepage Shortcuts)
if(typeof HOME_TOOL_LIST!=='undefined'&&Array.isArray(HOME_TOOL_LIST)){
 if(!HOME_TOOL_LIST.some(x=>x.id==='maps')){
  HOME_TOOL_LIST.splice(7,0,{
   id:'maps',
   homeId:'homeMaps107',
   shortLabel:'地图课题',
   label:'地图与课题曲',
   icon:'',
   desc:'查询 ORIGIN 至 MATE 历代主线地图、解禁角色与课题曲成绩',
   run:openMapExplorerDialog107
  });
 }
}

const lbTabCache139=new Map();
let lbLastOwnerKey108=null,lbPageActive109=false;
function lbOwnerKey108(){
 const uid=(typeof siteUser==='object'&&siteUser?.id)?String(siteUser.id):'guest';
 const src=uid==='guest'?'none':String((typeof current==='object'&&current?.sourceId)||(typeof session79==='object'&&session79?.activeSourceId)||'none');
 const syncTs=uid==='guest'?'0':String((typeof current==='object'&&current?.time)||'0');
 return `${uid}@${src}@${syncTs}`;
}
if(typeof render==='function'){
 const renderBase107=render;
 render=function(){
  const curOwner=lbOwnerKey108();
  const ownerChanged=lbLastOwnerKey108!==null&&lbLastOwnerKey108!==curOwner;
  lbLastOwnerKey108=curOwner;
  if(ownerChanged){
   lbTabCache139.clear();
   lbChallengeCache107.clear();
   lbState107.data=null;
   lbState107.error='';
   lbState107.reqTicket++;
   lbState107.pendingKey='';
   lbState107.controller?.abort();
   lbState107.challengesAt=0;
   lbState107.challengeData=null;
   lbState107.challengeError='';
   lbState107.challengeTicket++;
   lbState107.challengePendingKey='';
   lbState107.challengeController?.abort();
   lbPageActive109=false;
  }else if(lbPageActive109&&tab!=='leaderboard'){
   lbPageActive109=false;
  }
  const res=renderBase107();
  renderComboQueryPanel107();
  renderDeletedFilterControl108();
  return res;
 };
}

// PART 5: Full-Site Leaderboards (当期课题 / OP / Rating / 单曲 / 角色等级 · Top 100)
const lbChallengeCache107=new Map();
let lbState107={
 type:'op',
 sort:'op',
 songId:2652,
 difficulty:3,
 searchQuery:'',
 loading:false,
 data:null,
 error:'',
 reqTicket:0,
 pendingKey:'',
 controller:null,
 challengesLoaded:false,
 challengesLoading:false,
 challengesAt:0,
 challengesPromise:null,
 openChallenges:[],
 challengeId:'',
 challengeData:null,
 challengeLoading:false,
 challengeError:'',
 challengeTicket:0,
 challengePendingKey:'',
 challengeController:null
};

async function saveLeaderboardSettings(patch){
 const owner=siteUser?.id;
 if(!owner)throw Error('请先登录账号');
 const data=await api('/api/leaderboard/preferences',{method:'PATCH',body:JSON.stringify(patch)});
 if(siteUser?.id!==owner)throw Error('账号已切换，请重新打开设置');
 siteUser.preferences={...siteUser.preferences,leaderboard:data.leaderboard};
 lbTabCache139.clear();
 lbChallengeCache107.clear();
 lbState107.reqTicket++;
 lbState107.pendingKey='';
 lbState107.data=null;
 lbState107.challengeTicket++;
 lbState107.challengePendingKey='';
 lbState107.challengeData=null;
 if(tab==='leaderboard')fetchAndRenderLeaderboard107(true);
}

function lbRankBadgeMarkup107(rank,tied){
 const cls=rank===1?'rank-1':rank===2?'rank-2':rank===3?'rank-3':'rank-n';
 return `<div class="lb-rank-box107 ${cls}"><span class="lb-rank-num107">#${rank}</span>${tied?'<small class="lb-tied-tag107">并列</small>':''}</div>`;
}

let lbFullCatalog107=null,lbFullCatalogPromise107=null;
function ensureLeaderboardSongCatalog107(){
 if(lbFullCatalog107||lbFullCatalogPromise107||typeof fetchQueryCatalog!=='function')return lbFullCatalogPromise107;
 const v=typeof defaultConstantVersion==='function'?defaultConstantVersion('jp'):25500;
 lbFullCatalogPromise107=fetchQueryCatalog('jp_all',v).catch(()=>fetchQueryCatalog('jp',v)).then(d=>{lbFullCatalog107=d;const i=$('#lbSongSearchInput107');if(i?.value.trim()&&i._refreshLbDropdown107)i._refreshLbDropdown107();}).catch(()=>{lbFullCatalogPromise107=null;});
 return lbFullCatalogPromise107;
}
function lbSongMaxConst107(s){
 let m=-1;for(const d of s?.difficulties||[])if(d.difficulty>=0&&d.difficulty<5){const c=Number(d.level_value??d.constant);if(Number.isFinite(c)&&c>m)m=c;}return m;
}
function getAllSearchableSongs107(){
 const map=new Map();
 const addList=list=>{
  for(const s of list||[]){
   if(!s||!Number.isSafeInteger(s.id)||s.id<0)continue;
   if(!map.has(s.id))map.set(s.id,s);
  }
 };
 if(typeof queryCatalog==='object'&&queryCatalog?.songs)addList(queryCatalog.songs);
 if(typeof baseCatalog==='object'&&baseCatalog?.songs)addList(baseCatalog.songs);
 if(typeof catalog==='object'&&catalog?.songs)addList(catalog.songs);
 if(lbFullCatalog107?.songs)addList(lbFullCatalog107.songs);
 addList(rawDeletedSongs107());
 return [...map.values()];
}

function isLbDataCoherent108(data,ownerKey){
 if(!data||!Array.isArray(data.rows)||!data.myStatus?.status)return false;
 const guest=ownerKey.startsWith('guest@');
 return guest?data.myStatus.status==='guest'&&!data.rows.some(row=>row.isMe):data.myStatus.status!=='guest';
}

try{
 for(let i=sessionStorage.length-1;i>=0;i--){
  const key=sessionStorage.key(i);
  if(/^chuni_lb_v\d+_/.test(key))sessionStorage.removeItem(key);
 }
}catch{}

function isChallengeOpenNow107(ch,now=Date.now()){
 if(!ch)return false;
 if(ch.status&&ch.status!=='active')return false;
 if(ch.startsAt&&Number(ch.startsAt)>now)return false;
 if(ch.endsAt&&Number(ch.endsAt)<now)return false;
 return true;
}

function activeOpenChallenges107(now=Date.now()){
 if(typeof activityEconomyOn==='function'&&!activityEconomyOn())return [];
 return (lbState107.openChallenges||[]).filter(ch=>isChallengeOpenNow107(ch,now));
}

function challengeLeaderboardEnabled107(){
 return typeof activityEconomyOn!=='function'||activityEconomyOn();
}

function showChallengeLeaderboardTab107(){
 if(!challengeLeaderboardEnabled107())return false;
 // Paint the fifth tab immediately; hide it only after we know there is no open challenge.
 if(!lbState107.challengesLoaded)return true;
 return activeOpenChallenges107().length>0;
}

function fetchOpenChallenges107(forceNetwork=false){
 if(typeof activityEconomyOn==='function'&&!activityEconomyOn()){
  const hadOpen=(lbState107.openChallenges||[]).length>0;
  lbState107.openChallenges=[];
  lbState107.challengesLoaded=true;
  lbState107.challengesLoading=false;
  lbState107.challengesAt=Date.now();
  lbState107.challengeId='';
  lbState107.challengeData=null;
  if(lbState107.type==='challenge'){
   lbState107.type='op';
   if(tab==='leaderboard')fetchAndRenderLeaderboard107(true);
  }else if(hadOpen&&tab==='leaderboard'){
   paintLeaderboardDOM107();
  }
  return Promise.resolve([]);
 }
 if(!forceNetwork&&lbState107.challengesLoaded&&Date.now()-lbState107.challengesAt<30000){
  return Promise.resolve(activeOpenChallenges107());
 }
 if(!forceNetwork&&lbState107.challengesPromise)return lbState107.challengesPromise;
 lbState107.challengesLoading=true;
 const p=api('/api/challenges',{cache:'no-store'}).then(data=>{
  const open=(data?.challenges||[]).filter(ch=>isChallengeOpenNow107(ch));
  lbState107.openChallenges=open;
  lbState107.challengesLoaded=true;
  lbState107.challengesAt=Date.now();
  if(!open.length){
   lbState107.challengeId='';
   lbState107.challengeData=null;
   if(lbState107.type==='challenge'){
    lbState107.type='op';
    if(tab==='leaderboard')fetchAndRenderLeaderboard107(true);
    return open;
   }
  }else if(!lbState107.challengeId||!open.some(c=>c.id===lbState107.challengeId)){
   lbState107.challengeId=open[0].id;
  }
  if(tab==='leaderboard'&&lbState107.type!=='challenge')paintLeaderboardDOM107();
  return open;
 }).catch(()=>{
  lbState107.openChallenges=[];
  lbState107.challengesLoaded=true;
  lbState107.challengesAt=Date.now();
  lbState107.challengeId='';
  lbState107.challengeData=null;
  if(lbState107.type==='challenge'){
   lbState107.type='op';
   if(tab==='leaderboard')fetchAndRenderLeaderboard107(true);
  }else if(tab==='leaderboard'){
   paintLeaderboardDOM107();
  }
  return [];
 }).finally(()=>{
  lbState107.challengesLoading=false;
  if(lbState107.challengesPromise===p)lbState107.challengesPromise=null;
 });
 lbState107.challengesPromise=p;
 return p;
}

async function fetchChallengeLeaderboard107(forceNetwork=false){
 if(!$('#leaderboardPage')||tab!=='leaderboard')return;
 if(!lbState107.challengesLoaded){
  lbState107.challengesLoading=true;
  paintLeaderboardDOM107();
 }
 const open=await fetchOpenChallenges107(forceNetwork);
 if(lbState107.type!=='challenge')return;
 if(!open.length){
  lbState107.type='op';
  fetchAndRenderLeaderboard107(true);
  return;
 }
 if(!lbState107.challengeId||!open.some(c=>c.id===lbState107.challengeId)){
  lbState107.challengeId=open[0].id;
 }
 const chId=lbState107.challengeId;
 const ownerKey=lbOwnerKey108();
 const requestKey=ownerKey+':ch:'+chId;
 if(!forceNetwork){
  const cachedHit=lbChallengeCache107.get(requestKey);
  if(cachedHit&&Date.now()-cachedHit.at<30000){
   lbState107.challengeLoading=false;
   lbState107.challengeError='';
   lbState107.challengeData=cachedHit.data;
   paintLeaderboardDOM107();
   return;
  }
 }
 if(lbState107.challengePendingKey===requestKey)return;
 lbState107.challengeController?.abort();
 const controller=new AbortController();
 lbState107.challengeController=controller;
 const ticket=++lbState107.challengeTicket;
 lbState107.challengePendingKey=requestKey;
 lbState107.challengeLoading=true;
 lbState107.challengeError='';
 lbState107.challengeData=null;
 paintLeaderboardDOM107();
 try{
  const data=await api('/api/challenges/'+encodeURIComponent(chId)+'/clear-wall',{cache:'no-store',signal:controller.signal});
  if(ticket!==lbState107.challengeTicket||lbOwnerKey108()!==ownerKey)return;
  const payload={challengeId:chId,entries:Array.isArray(data?.entries)?data.entries:[]};
  lbState107.challengeData=payload;
  if(lbChallengeCache107.size>24)lbChallengeCache107.clear();
  lbChallengeCache107.set(requestKey,{at:Date.now(),data:payload});
 }catch(error){
  if(ticket===lbState107.challengeTicket&&error.name!=='AbortError')lbState107.challengeError=error?.message||'读取当期课题排行失败，请稍后重试';
 }finally{
  if(ticket===lbState107.challengeTicket){
   lbState107.challengePendingKey='';
   lbState107.challengeController=null;
   lbState107.challengeLoading=false;
   if(tab==='leaderboard')paintLeaderboardDOM107();
  }
 }
}

async function fetchAndRenderLeaderboard107(forceNetwork=false){
 if(!$('#leaderboardPage')||tab!=='leaderboard')return;
 const devSiteOn=typeof isDevSite==='function'&&isDevSite();
 if(lbState107.type==='team'){
  if(!devSiteOn){lbState107.type='op';}
  else{
   lbState107.controller?.abort();
   lbState107.controller=null;
   lbState107.pendingKey='';
   lbState107.loading=false;
   lbState107.error='';
   paintLeaderboardDOM107();
   if(typeof window.ensureTeamsChunk==='function'){
    window.ensureTeamsChunk().then(()=>{
     const host=$('#lbTeamHost');
     if(host&&tab==='leaderboard'&&lbState107.type==='team')window.DeepChuniTeams?.mountLeaderboardView(host);
    }).catch(()=>{
     const host=$('#lbTeamHost');
     if(host&&tab==='leaderboard'&&lbState107.type==='team')host.innerHTML='<div class="lb-empty107">Team 排行榜模块加载失败，请刷新重试</div>';
    });
   }
   return;
  }
 }
 if(lbState107.type==='challenge'){
  return fetchChallengeLeaderboard107(forceNetwork);
 }
 fetchOpenChallenges107(forceNetwork);
 const ownerKey=lbOwnerKey108(),qs=new URLSearchParams({type:lbState107.type});
 if(lbState107.type==='op'&&lbState107.sort==='pct')qs.set('sort','pct');
 if(lbState107.type==='song'){
  qs.set('songId',String(lbState107.songId));
  qs.set('difficulty',String(lbState107.difficulty));
 }
 if(lbState107.localOnly)qs.set('localOnly','1');
 const requestKey=ownerKey+'?'+qs.toString();
 if(!forceNetwork){
  const cachedHit=lbTabCache139.get(requestKey);
  if(cachedHit&&Date.now()-cachedHit.at<60000&&isLbDataCoherent108(cachedHit.data,ownerKey)){
   lbState107.loading=false;
   lbState107.error='';
   lbState107.data=cachedHit.data;
   paintLeaderboardDOM107();
   return;
  }
 }
 if(lbState107.pendingKey===requestKey)return;
 lbState107.controller?.abort();
 const controller=new AbortController();
 lbState107.controller=controller;
 const ticket=++lbState107.reqTicket;
 lbState107.pendingKey=requestKey;
 lbState107.loading=true;
 lbState107.error='';
 lbState107.data=null;
 paintLeaderboardDOM107();
 try{
  const data=await api('/api/leaderboard?'+qs.toString(),{cache:'no-store',signal:controller.signal});
  if(ticket!==lbState107.reqTicket||lbOwnerKey108()!==ownerKey)return;
  if(!isLbDataCoherent108(data,ownerKey))throw Error('登录状态已变化，请重试');
  lbState107.data=data;
  if(lbTabCache139.size>24)lbTabCache139.clear();
  lbTabCache139.set(requestKey,{at:Date.now(),data});
  if(data.type==='song'&&data.song){
   lbState107.songId=data.song.id;
   lbState107.difficulty=data.difficulty;
   lbTabCache139.set(`${ownerKey}?type=song&songId=${data.song.id}&difficulty=${data.difficulty}${lbState107.localOnly?'&localOnly=1':''}`,{at:Date.now(),data});
  }
 }catch(error){
  if(ticket===lbState107.reqTicket&&error.name!=='AbortError')lbState107.error=error?.message||'读取排行榜失败，请稍后重试';
 }finally{
  if(ticket===lbState107.reqTicket){
   lbState107.pendingKey='';
   lbState107.controller=null;
   lbState107.loading=false;
   if(tab==='leaderboard')paintLeaderboardDOM107();
  }
 }
}

document.addEventListener('visibilitychange',()=>{
 if(document.visibilityState==='visible'&&tab==='leaderboard')fetchAndRenderLeaderboard107();
});
window.addEventListener('pageshow',event=>{
 if(event.persisted&&tab==='leaderboard')fetchAndRenderLeaderboard107();
});

let lbFxObserver108=null,lbFxFrame108=0,lbMotionWatch108=null,lbScrollBound108=false,lbScrollTimer108=0;
function clearLeaderboardFx108(){
 if(lbFxFrame108){cancelAnimationFrame(lbFxFrame108);lbFxFrame108=0;}
 lbFxObserver108?.disconnect();
 document.querySelectorAll('.lb-fx-visible108').forEach(el=>el.classList.remove('lb-fx-visible108'));
}
function bindLeaderboardScrollGuard108(){
 if(lbScrollBound108||typeof window==='undefined')return;
 lbScrollBound108=true;
 window.addEventListener('scroll',()=>{
  if(tab!=='leaderboard')return;
  const pageEl=$('#leaderboardPage');
  if(!pageEl)return;
  if(!pageEl.classList.contains('lb-scrolling108'))pageEl.classList.add('lb-scrolling108');
  if(lbScrollTimer108)clearTimeout(lbScrollTimer108);
  lbScrollTimer108=setTimeout(()=>{
   lbScrollTimer108=0;
   pageEl.classList.remove('lb-scrolling108');
  },130);
 },{passive:true});
}
function observeLeaderboardFx108(root){
 bindLeaderboardScrollGuard108();
 const low=document.body.classList.contains('lowmotion')||(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion:reduce)').matches);
 if(low){clearLeaderboardFx108();return;}
 const host=root||$('#leaderboardPage');
 if(!host)return;
 if(lbFxFrame108){cancelAnimationFrame(lbFxFrame108);lbFxFrame108=0;}
 lbFxFrame108=requestAnimationFrame(()=>{
  lbFxFrame108=0;
  if(document.body.classList.contains('lowmotion')||(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion:reduce)').matches)){clearLeaderboardFx108();return;}
  if(typeof IntersectionObserver!=='function'){
   host.querySelectorAll('.lb-row107, .lb-my-banner107.is-ranked').forEach(el=>el.classList.add('lb-fx-visible108'));
   updateTrophyMarquee108(host);
   return;
  }
  if(!lbFxObserver108){
   const pendingLbMarqueeRows=new Set();
   if(typeof window!=='undefined'&&!window.__lbMarqueeScrollHooked){
    window.__lbMarqueeScrollHooked=true;
    const prevSettled=window.__onScrollSettled227;
    window.__onScrollSettled227=()=>{
     if(typeof prevSettled==='function')prevSettled();
     if(pendingLbMarqueeRows.size){
      const batch=[...pendingLbMarqueeRows];
      pendingLbMarqueeRows.clear();
      updateTrophyMarquee108(batch);
     }
    };
   }
   lbFxObserver108=new IntersectionObserver(entries=>{
    const paused=document.body.classList.contains('lowmotion')||(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion:reduce)').matches);
    const entered=[];
    for(const entry of entries){
     const on=!paused&&entry.isIntersecting&&entry.intersectionRect.width>0&&entry.intersectionRect.height>0;
     if(on&&!entry.target.classList.contains('lb-fx-visible108'))entered.push(entry.target);
     entry.target.classList.toggle('lb-fx-visible108',on);
    }
    if(entered.length){
     if(document.body.classList.contains('is-scrolling227'))for(const el of entered)pendingLbMarqueeRows.add(el);
     else updateTrophyMarquee108(entered);
    }
   },{root:null,rootMargin:'40px 0px',threshold:0});
  }
  lbFxObserver108.disconnect();
  host.querySelectorAll('.lb-row107, .lb-my-banner107.is-ranked').forEach(el=>{
   el.classList.remove('lb-fx-visible108');
   lbFxObserver108.observe(el);
  });
 });
 if(!lbMotionWatch108&&typeof MutationObserver==='function'&&document.body){
  let lastLow=document.body.classList.contains('lowmotion');
  lbMotionWatch108=new MutationObserver(()=>{
   const nowLow=document.body.classList.contains('lowmotion');
   if(nowLow===lastLow)return;
   lastLow=nowLow;
   if(nowLow)clearLeaderboardFx108();
   else if(tab==='leaderboard')observeLeaderboardFx108($('#leaderboardPage'));
  });
  lbMotionWatch108.observe(document.body,{attributes:true,attributeFilter:['class']});
 }
}

function leaderboardMetric(row,type,mine){
 const box=mine?'lb-my-metric107':'lb-row-metric107',valueClass=mine?'lb-my-val107':'lb-main-val107',metaCls=mine?'lb-my-meta107':'';
 if(type==='character'){
  const tier=typeof characterRankTier137==='function'?characterRankTier137(row.characterLevel):'normal';
  return `<div class="${box} lb-character-rank130" data-char-tier="${tier}"><strong class="${valueClass} lb-char-lv-val137">${Number(row.characterLevel)}</strong><small class="${metaCls}">RANK</small></div>`;
 }
 if(type==='song'){
  const sc=Number(row.score)||0;
  const tone=sc===1010000?'tone-ajc':sc>=1009000?'tone-sssp':sc>=1007500?'tone-sss':'';
  const gradeTxt=sc===1010000?'MAX · SSS+':sc>=1009000?'SSS+':sc>=1007500?'SSS':sc>=1005000?'SS+':sc>=1000000?'SS':sc>=990000?'S+':sc>=975000?'S':'SCORE';
  return `<div class="${box}"><strong class="${valueClass} scorevalue ${tone}">${sc.toLocaleString()}</strong><small class="${metaCls}${tone?' lb-grade-pill139 '+tone:''}">${gradeTxt}</small></div>`;
 }
 if(type==='rating'){
  const ratingText=row.rating!=null?opFixed(row.rating,2):'—';
  return `<div class="${box}"><strong class="${valueClass} rating-tone rating-${ratingTier(row.rating,24500).id}">${ratingText}</strong><small class="${metaCls}">RATING</small></div>`;
 }
 const opText=row.op!=null?opFixed(row.op,2):'—';
 const percentValue=row.rankOpPct??row.opPct;
 const percent=percentValue!=null?opFixed(percentValue,2)+'%':'—';
 const pctSynced=row.rankOpPct!=null&&row.rankOpPctSource==='synced';
 const opTitle=row.rankOpPct!=null
  ?(pctSynced?' title="NET / 落雪同步的「显示超越之力」OP%；排名按该百分比"':' title="无同步 OP% 时按本站计算的 OP% 排名"')
  :row.opSource==='synced'?' title="按 NET / 落雪同步总 OP 排名"':' title="按本站计算的总 OP 排名"';
 const secondary=row.rankOpPct!=null?(pctSynced?'同步 OP%':'计算 OP%'):`${opText}<span class="lb-unit-op108"> OP</span>`;
 return `<div class="${box}"${opTitle}><strong class="${valueClass}">${percent}</strong><small class="${metaCls}">${secondary}</small></div>`;
}

function leaderboardCharacterAvatar131(row,size,extra=''){
 const wrapCls='lb-avatar-wrap138 lb-char-wrap138 '+extra;
 const cls='lb-avatar107 lb-char-avatar137 avatar-head138 '+extra;
 const tier=typeof characterRankTier137==='function'?characterRankTier137(row.characterLevel):'normal';
 if(!row.characterAvatar)return `<span class="lb-avatar107 lb-char-avatar137 lb-character-avatar-placeholder131 ${extra}" aria-hidden="true"></span>`;
 const headSrc=typeof headAvatarSrc138==='function'?headAvatarSrc138(row.characterAvatar):row.characterAvatar;
 const srcsetAttr=headSrc&&headSrc!==row.characterAvatar?` srcset="${esc(headSrc)} 1x"`:'';
 return `<span class="${wrapCls}" data-char-tier="${tier}"><span class="avatar-clip138"><img class="${cls}" src="${esc(row.characterAvatar)}"${srcsetAttr} width="${size}" height="${size}" loading="lazy" decoding="async" alt=""></span></span>`;
}

function leaderboardPlayerAvatar138(url,size,extra='',eq=null){
 const src=eq?.avatar?.assetUrl||url;
 const headSrc=eq?.avatar?.assetUrl?src:(typeof headAvatarSrc138==='function'?headAvatarSrc138(src):src);
 const inner=`<span class="lb-avatar-wrap138 ${extra}"><span class="avatar-clip138"><img class="lb-avatar107 avatar-head138 ${extra}" src="${esc(headSrc)}" width="${size}" height="${size}" loading="lazy" decoding="async" alt=""></span></span>`;
 return eq?.avatar_frame&&typeof window.renderAvatarFrameHtml==='function'?window.renderAvatarFrameHtml(inner,eq.avatar_frame,{size:'sm',dense:true}):inner;
}

function lbSourceBadgeMarkup(origin,row){
 const provider=String(origin||'').trim().toLowerCase();
 return SOURCE_NAMES[provider]||['csv','json','chusan'].includes(provider)?sourceMarkHTML({provider,file:row.sourceFile,server:row.sourceServer},'lb-prov-pill107'):'';
}

function formatLbDateTime107(ts){
 const n=Number(ts);
 if(!Number.isFinite(n)||n<=0)return '—';
 return new Date(n+8*3600000).toISOString().slice(0,16).replace('T',' ').replaceAll('-','/');
}

function ensureLbCollectiblesReady107(eq){
 if(!eq||!(eq.site_trophy||eq.avatar_frame||eq.profile_badge))return;
 const cssP=window.ensureCollectiblesFxCss198?.();
 if(!window.renderSiteTrophyHtml&&!window.__dcLbEqWarm){
  window.__dcLbEqWarm=1;
  Promise.allSettled([cssP,window.ensureActivityHubChunk198?.()]).then(()=>{
   if(!window.renderSiteTrophyHtml)window.__dcLbEqWarm=0;
   if(tab==='leaderboard')paintLeaderboardDOM107();
  }).catch(()=>{window.__dcLbEqWarm=0;});
 }
}

function lbPlayerInfoMarkup(row,name,badgeHtml,pill,siteTrophy){
 const level=playerLevelMarkup({level:row.level,reborn_count:row.rebornCount},'lb-lv-tag107');
 const resolvedColor=typeof resolveTrophyColor108==='function'?resolveTrophyColor108({name:row.trophy,color:row.trophyColor}):(row.trophyColor||'normal');
 const verTier=typeof versionTrophyTier108==='function'?versionTrophyTier108(row.trophy):'';
 const verCls=verTier?` ver-fx-${verTier}`:'';
 const legendSparks=verTier==='legend'?'<i class="lb-vfx-star108 s1" aria-hidden="true"></i><i class="lb-vfx-star108 s2" aria-hidden="true"></i>':'';
 const trophyTxt=siteTrophy||(row.trophy?`<span class="lb-trophy-tag107 color-${esc(resolvedColor)}${verCls}" title="${esc(row.trophy)}"><span class="lb-trophy-text108"><span class="net-title-track108"${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(row.trophy):''}>${esc(row.trophy)}</span></span>${legendSparks}</span>`:'');
 return `<div class="lb-player-info107">
   <div class="lb-player-name-row107">
    <b title="${esc(name)}">${esc(name)}</b>
    ${badgeHtml}
    ${row.isMe?'<span class="lb-me-pill107">我</span>':''}
    ${pill}
    ${level}
   </div>
   ${trophyTxt?`<div class="lb-player-sub-row107">${trophyTxt}</div>`:''}
  </div>`;
}

function renderChallengeLbRow107(row){
 const eq=row.equipped||null;
 ensureLbCollectiblesReady107(eq);
 const siteTrophy=eq?.site_trophy&&typeof window.renderSiteTrophyHtml==='function'
  ?window.renderSiteTrophyHtml(eq.site_trophy,{compact:true,dense:true}):'';
 const badgeHtml=eq?.profile_badge&&typeof window.renderProfileBadgeHtml==='function'
  ?window.renderProfileBadgeHtml(eq.profile_badge,{dense:true}):'';
 const tierPill=row.highestTierName
  ?`<span class="lb-ch-tier-pill" title="最高达成档位 · ${esc(row.highestTierName)}">${esc(row.highestTierName)}</span>`:'';
 const hasScore=row.bestScore!=null&&Number.isFinite(Number(row.bestScore));
 const scoreHtml=hasScore
  ?`<strong class="lb-main-val107 scorevalue">${Number(row.bestScore).toLocaleString('en-US')}</strong>`
  :`<strong class="lb-main-val107 is-manual">人工认证</strong>`;
 const clearTime=formatLbDateTime107(row.firstClearAt||row.bestUpdatedAt);
 const board=['none','silver','gold','platina','rainbow','kiwami'].includes(row.board)?row.board:'none';
 return `<article class="lb-row107 lb-challenge-row board-${board} ${row.isMe?'is-me107':''}">
  ${lbRankBadgeMarkup107(Number(row.rank)||1,false)}
  ${leaderboardPlayerAvatar138(row.avatarUrl,38,'',eq)}
  ${lbPlayerInfoMarkup(row,row.displayName||'玩家',badgeHtml,tierPill,siteTrophy)}
  <div class="lb-row-metric107 lb-ch-metric">
   ${scoreHtml}
   <small class="lb-ch-clear-time" title="首次通关时间"><span>${esc(clearTime)}</span></small>
  </div>
 </article>`;
}

function renderLbMyBanner107(d){
 const ms=d?.myStatus;
 if(!ms)return '';
 if(ms.status==='ranked'&&ms.entry){
  const e=ms.entry;
  const eq=e.equippedCollectibles||null;
  ensureLbCollectiblesReady107(eq);
  const charTierAttr=d.type==='character'&&typeof characterRankTier137==='function'?` data-char-tier="${characterRankTier137(e.characterLevel)}"`:'';
  const sourcePill=lbSourceBadgeMarkup(e.sourceOrigin,e);
  return `<section class="lb-my-banner107 is-ranked board-${esc(e.board||'none')}"${charTierAttr} aria-label="我的排名">
   <div class="lb-my-head107">
    <div class="lb-my-rank-pill107">
     <span class="lb-my-tag107">我的</span>
     <strong class="lb-my-rank-num107">#${ms.rank}${ms.tied?'<i>并列</i>':''}</strong>
    </div>
    ${d.type==='character'?leaderboardCharacterAvatar131(e,38,'lb-my-avatar107'):leaderboardPlayerAvatar138(e.avatar,38,'lb-my-avatar107',eq)}
    <div class="lb-my-ident107">
     <div class="lb-my-name-line107">
      <b title="${esc(e.name)}">${esc(e.name)}</b>
      ${sourcePill}
     </div>
     ${d.type==='character'?`<div class="lb-player-sub-row107"><small class="lb-character-name131" title="${esc(e.characterName)}">${esc(e.characterName)}</small></div>`:''}
     <small class="lb-my-sub107">共 ${ms.totalEligible} 人${ms.inTop100?' · 前 100':' · 百名外'}</small>
    </div>
   </div>
   ${leaderboardMetric(e,d.type,true)}
  </section>`;
 }
 return `<section class="lb-my-banner107 is-notice" aria-label="我的排名状态">
  <div class="lb-my-notice-body107">
   <span class="lb-my-tag107">我的排名</span>
   <p>${esc(ms.message||'暂未上榜')}</p>
  </div>
  ${ms.status==='ineligible_provider'?`<button type="button" class="btn small gold" id="lbSwitchToSongBtn107">单曲榜</button>`:(!siteUser?`<button type="button" class="btn small gold" id="lbGoLoginBtn107">登录 / 注册</button>`:'')}
 </section>`;
}

function renderLbRow107(row,type){
 const sourcePill=lbSourceBadgeMarkup(row.sourceOrigin,row);
 const eq=row.equippedCollectibles||null;
 ensureLbCollectiblesReady107(eq);
 const siteTrophy=eq?.site_trophy&&typeof window.renderSiteTrophyHtml==='function'?window.renderSiteTrophyHtml(eq.site_trophy,{compact:true,dense:true}):'';
 const badgeHtml=eq?.profile_badge&&typeof window.renderProfileBadgeHtml==='function'?window.renderProfileBadgeHtml(eq.profile_badge,{dense:true}):'';
 if(type==='character'){
  const charTier=typeof characterRankTier137==='function'?characterRankTier137(row.characterLevel):'normal';
  return `<article class="lb-row107 lb-character-row130 board-${esc(row.board||'none')} ${row.isMe?'is-me107':''}" data-char-tier="${charTier}">
   ${lbRankBadgeMarkup107(row.rank,row.tied)}
   ${leaderboardCharacterAvatar131(row,44)}
   <div class="lb-player-info107">
    <div class="lb-player-name-row107"><b title="${esc(row.name)}">${esc(row.name)}</b>${badgeHtml}${row.isMe?'<span class="lb-me-pill107">我</span>':''}${sourcePill}</div>
    <div class="lb-player-sub-row107"><small class="lb-character-name131" title="${esc(row.characterName)}">${esc(row.characterName)}</small>${siteTrophy}</div>
   </div>
   ${leaderboardMetric(row,type,false)}
  </article>`;
 }
 return `<article class="lb-row107 board-${esc(row.board||'none')} ${row.isMe?'is-me107':''}">
  ${lbRankBadgeMarkup107(row.rank,row.tied)}
  ${leaderboardPlayerAvatar138(row.avatar,38,'',eq)}
  ${lbPlayerInfoMarkup(row,row.name,badgeHtml,sourcePill,siteTrophy)}
  ${leaderboardMetric(row,type,false)}
 </article>`;
}

function paintLeaderboardDOM107(){
 const root=$('#leaderboardPage');
 if(!root)return;
 const openChallenges=activeOpenChallenges107();
 const showChallengeTab=showChallengeLeaderboardTab107();
 if(lbState107.type==='challenge'&&!showChallengeTab&&lbState107.challengesLoaded){
  lbState107.type='op';
  queueMicrotask(()=>{if(tab==='leaderboard')fetchAndRenderLeaderboard107(true);});
 }
 const t=lbState107.type,d=lbState107.data;
 const selectedCh=openChallenges.length?(openChallenges.find(c=>c.id===lbState107.challengeId)||openChallenges[0]):null;
 if(selectedCh&&lbState107.challengeId!==selectedCh.id)lbState107.challengeId=selectedCh.id;
 const songMeta=d?.song||getAllSearchableSongs107().find(s=>s.id===lbState107.songId)||{id:lbState107.songId,title:'曲目 #'+lbState107.songId,artist:'',difficulties:[{difficulty:3,level:'15+',constant:15.7}]};
 const diffs=songMeta.difficulties||[{difficulty:3,level:'?',constant:null}];

 const challengeSubmenuHTML=t==='challenge'&&showChallengeTab?`<div class="lb-challenge-submenu" role="tablist" aria-label="当期开放课题">
  ${openChallenges.map(ch=>{
   const active=ch.id===selectedCh.id;
   const count=Number(ch.clearCount??ch.clearedCount??0);
   return `<button type="button" class="lb-ch-chip${active?' is-active':''}" data-lb-challenge-id="${esc(ch.id)}" role="tab" aria-selected="${active}" title="${esc(ch.title)}"><span class="lb-ch-chip-title">${esc(ch.title)}</span>${count>0?`<span class="lb-ch-chip-count">${count}</span>`:''}</button>`;
  }).join('')}
 </div>`:'';

 const songPickerHTML=t==='song'?`<div class="lb-song-panel107">
  <div class="lb-song-search-row107">
   <div class="lb-song-search-wrap107">
    <input type="search" id="lbSongSearchInput107" value="${esc(lbState107.searchQuery)}" placeholder="搜索曲名、别名、曲师、谱师、拼音或曲目 ID 切换单曲榜单…" autocomplete="off">
    <div id="lbSongDropdown107" class="lb-song-dropdown107" hidden></div>
   </div>
  </div>
  <div class="lb-selected-song-card107">
   <img class="jacket" src="/jacket/${songMeta.id}?v=90" width="64" height="64" alt="">
   <div class="lb-selected-song-info107">
    <h4>${esc(songMeta.title)} ${songMeta.deleted?'<span class="deleted-song-tag107">删除曲</span>':''}</h4>
    <p>${esc(songMeta.artist||'—')} · ID #${songMeta.id}</p>
   </div>
   <div class="lb-diff-tabs107" role="tablist" aria-label="切换谱面难度">
    ${diffs.map(df=>{
     const shortDiff=['BAS','ADV','EXP','MAS','ULT'][df.difficulty]||DIFF[df.difficulty];
     return `<button type="button" class="btn small lb-diff-btn107 diff-${df.difficulty} ${lbState107.difficulty===df.difficulty?'active':''}" data-lb-diff="${df.difficulty}"><span class="lb-diff-name107"><i class="lb-diff-full107">${DIFF[df.difficulty]}</i><i class="lb-diff-short107">${shortDiff}</i></span><b class="lb-diff-lv107">${esc(df.level)}${df.constant!=null?`<small class="lb-diff-const107">${df.constant.toFixed(1)}</small>`:''}</b></button>`;
    }).join('')}
   </div>
  </div>
 </div>`:'';

 const snapshotTime=d?.refreshedAt?new Date(Number(d.refreshedAt)+8*3600000).toISOString().slice(0,16).replace('T',' ').replaceAll('-','/'):'';
 const refreshLabel=d?.refreshCadence==='hourly'?'每小时整点刷新':`每日 ${d?.refreshTime||'00:00'} 刷新`;
 const snapshotLabel=snapshotTime?` · 更新于 ${snapshotTime}`:d?.dayKey?` · ${d.dayKey}`:'';
 const isPctSort=lbState107.sort==='pct';
 const opToolbar=t==='op'?`<div class="lb-op-toolbar281">
  <span class="lb-refresh-tag108" title="${esc('每小时整点刷新'+snapshotLabel)}">整点刷新${snapshotTime?` · ${esc(snapshotTime.slice(5))}`:''}</span>
  <div class="lb-op-switch" role="group" aria-label="切换 OP 榜排序">
   <button type="button" class="lb-op-seg${!isPctSort?' is-active':''}" data-lb-op-sort="op" aria-pressed="${!isPctSort}">总 OP</button>
   <button type="button" class="lb-op-seg${isPctSort?' is-active':''}" data-lb-op-sort="pct" aria-pressed="${isPctSort}">OP%</button>
  </div>
  <select id="lbOpSort276" class="lb-op-sort276" aria-label="OP 榜排序" tabindex="-1"><option value="op"${!isPctSort?' selected':''}>总 OP</option><option value="pct"${isPctSort?' selected':''}>OP%</option></select>
 </div>`:'';

 const devSiteOn=typeof isDevSite==='function'&&isDevSite();
 let bodyHTML='';
 if(t==='team'&&devSiteOn){
  bodyHTML='<div id="lbTeamHost"><div class="lb-loading107">正在读取 Team 活跃度排行榜…</div></div>';
 }else if(t==='challenge'){
  const cd=lbState107.challengeData&&selectedCh&&lbState107.challengeData.challengeId===selectedCh.id?lbState107.challengeData:null;
  const entries=cd?.entries||[];
  bodyHTML=lbState107.challengeLoading||lbState107.challengesLoading||!lbState107.challengesLoaded
   ?`<div class="lb-loading107">正在读取课题排行数据…</div>`
   :lbState107.challengeError
   ?`<div class="lb-empty107"><p class="err">${esc(lbState107.challengeError)}</p><button type="button" class="btn small" id="lbRetryBtn107">重试</button></div>`
   :selectedCh?`<div class="lb-list-head107">
     <span><b>${esc(selectedCh.title)}</b> · 共 <b>${entries.length.toLocaleString()}</b> 名通关玩家${selectedCh.endsAt?` · 截止 ${esc(formatLbDateTime107(selectedCh.endsAt))}`:''}</span>
     <span class="lb-refresh-tag108">实时统计 · 按最佳总分与首通时间排序</span>
    </div>
    <div class="lb-list107">
     ${entries.length?entries.map(r=>renderChallengeLbRow107(r)).join(''):'<div class="lb-empty107">当前课题暂无通关记录</div>'}
    </div>`:'';
 }else{
  bodyHTML=lbState107.loading
   ?`<div class="lb-loading107">正在读取排行榜数据…</div>`
   :lbState107.error
   ?`<div class="lb-empty107"><p class="err">${esc(lbState107.error)}</p><button type="button" class="btn small" id="lbRetryBtn107">重试</button></div>`
   :d?`${renderLbMyBanner107(d)}
    <div class="lb-list-head107">
     <span>共 <b>${Number(d.totalEligible||0).toLocaleString()}</b> 人，显示前 100 名</span>
     ${opToolbar||`<span class="lb-refresh-tag108">${esc(refreshLabel+snapshotLabel)}</span>`}
    </div>
    <div class="lb-list107">
     ${(d.rows&&d.rows.length)?d.rows.map(r=>renderLbRow107(r,d.type)).join(''):'<div class="lb-empty107">还没有玩家上榜</div>'}
    </div>`:'';
 }

 const searching=document.activeElement?.id==='lbSongSearchInput107';
 root.innerHTML=`
  <div class="lb-container107 panel">
   <div class="lb-header107">
    <div class="leaderboard-heading">
     <small class="eyebrow">DEEPCHUNI LEADERBOARD · TOP 100</small>
     <h2>全站排行榜</h2>
    </div>
    ${siteUser?'<button type="button" class="btn small leaderboard-settings-button" id="openLeaderboardSettings">上榜设置</button>':''}
    <div class="lb-tabs107${showChallengeTab?' has-challenge-tab':''}${devSiteOn?' has-team-tab':''}" role="tablist" aria-label="排行榜类型">
     ${showChallengeTab?`<button type="button" class="btn ${t==='challenge'?'gold':''}" data-lb-type="challenge" role="tab" aria-label="当期课题排行榜" aria-selected="${t==='challenge'}">当期课题</button>`:''}
     <button type="button" class="btn ${t==='op'?'gold':''}" data-lb-type="op" role="tab" aria-label="OP 排行榜" aria-selected="${t==='op'}">OP</button>
     <button type="button" class="btn ${t==='rating'?'gold':''}" data-lb-type="rating" role="tab" aria-label="Rating 排行榜" aria-selected="${t==='rating'}">Rating</button>
     <button type="button" class="btn ${t==='song'?'gold':''}" data-lb-type="song" role="tab" aria-label="单曲排行榜" aria-selected="${t==='song'}">单曲</button>
     <button type="button" class="btn ${t==='character'?'gold':''}" data-lb-type="character" role="tab" aria-label="角色等级排行榜" aria-selected="${t==='character'}">角色等级</button>
     ${devSiteOn?`<button type="button" class="btn ${t==='team'?'gold':''}" data-lb-type="team" role="tab" aria-label="Team 活跃度排行榜" aria-selected="${t==='team'}">Team 排行</button>`:''}
    </div>
   </div>
   ${session79?.devSite&&t!=='challenge'&&t!=='team'?`<button type="button" class="btn small" id="devBoardScope">${lbState107.localOnly?'查看正式站公开榜':'查看测试站本地榜'}</button><p class="note">${d?.mirrorSource==='prod-public'?'正式站公示 · 我的排名仅按测试站计算':lbState107.loading?'读取中…':'测试站本地榜'}</p>`:''}
   ${challengeSubmenuHTML}
   ${songPickerHTML}
   ${t!=='challenge'&&t!=='team'&&!d?opToolbar:''}
   ${bodyHTML}
  </div>
 `;

 root.querySelector('#devBoardScope')?.addEventListener('click',()=>{
  lbState107.localOnly=!lbState107.localOnly;
  fetchAndRenderLeaderboard107(true);
 });
 root.querySelectorAll('[data-lb-type]').forEach(btn=>{
  btn.onclick=()=>{
   const nextType=btn.dataset.lbType;
   if(nextType==='challenge'){
    if(lbState107.type==='challenge'&&lbState107.challengeData)return;
    lbState107.type='challenge';
    paintLeaderboardDOM107();
    fetchChallengeLeaderboard107();
    return;
   }
   if(nextType==='team'){
    if(lbState107.type==='team')return;
    lbState107.type='team';
    fetchAndRenderLeaderboard107();
    return;
   }
   if(lbState107.type===nextType&&lbState107.data)return;
   lbState107.type=nextType;
   fetchAndRenderLeaderboard107();
  };
 });
 root.querySelectorAll('[data-lb-challenge-id]').forEach(btn=>{
  btn.onclick=()=>{
   const nextId=btn.dataset.lbChallengeId;
   if(!nextId||(lbState107.challengeId===nextId&&lbState107.challengeData?.challengeId===nextId))return;
   lbState107.challengeId=nextId;
   fetchChallengeLeaderboard107();
  };
 });
 root.querySelectorAll('[data-lb-diff]').forEach(btn=>{
  btn.onclick=()=>{
   const nextDiff=Number(btn.dataset.lbDiff);
   if(lbState107.difficulty===nextDiff&&lbState107.data)return;
   lbState107.difficulty=nextDiff;
   fetchAndRenderLeaderboard107();
  };
 });
 if($('#lbRetryBtn107'))$('#lbRetryBtn107').onclick=()=>lbState107.type==='challenge'?fetchChallengeLeaderboard107(true):fetchAndRenderLeaderboard107();
 const applyLbOpSort=nextSort=>{
  const norm=nextSort==='pct'?'pct':'op';
  if(lbState107.sort===norm&&lbState107.data)return;
  lbState107.sort=norm;
  const sel=$('#lbOpSort276');if(sel)sel.value=norm;
  root.querySelectorAll('[data-lb-op-sort]').forEach(btn=>{
   const on=btn.dataset.lbOpSort===norm;
   btn.classList.toggle('is-active',on);
   btn.setAttribute('aria-pressed',String(on));
  });
  fetchAndRenderLeaderboard107();
 };
 if($('#lbOpSort276'))$('#lbOpSort276').onchange=e=>applyLbOpSort(e.target.value);
 root.querySelectorAll('[data-lb-op-sort]').forEach(btn=>{btn.onclick=()=>applyLbOpSort(btn.dataset.lbOpSort);});
 if($('#openLeaderboardSettings'))$('#openLeaderboardSettings').onclick=()=>ensureChunk198('lb-settings').then(()=>window.openLeaderboardSettings()).catch(()=>toast('上榜设置加载失败，请重试'));
 if($('#lbSwitchToSongBtn107'))$('#lbSwitchToSongBtn107').onclick=()=>{lbState107.type='song';fetchAndRenderLeaderboard107();};
 if($('#lbGoLoginBtn107'))$('#lbGoLoginBtn107').onclick=()=>$('#siteAccountBtn')?.click();

 const searchInp=$('#lbSongSearchInput107'),drop=$('#lbSongDropdown107');
 if(searchInp&&drop){
  ensureLeaderboardSongCatalog107();
  let lastMatches=[];
  const pickSong=sid=>{lbState107.songId=Number(sid);lbState107.searchQuery='';drop.hidden=true;searchInp.blur();fetchAndRenderLeaderboard107();};
  const updateDropdown=()=>{
   const q=searchInp.value.trim();lbState107.searchQuery=q;
   if(!q){lastMatches=[];drop.hidden=true;drop.innerHTML='';return;}
   const allSongs=getAllSearchableSongs107();
   const ranked=typeof rankMusicSearch104==='function'?rankMusicSearch104(allSongs,q,{limit:20,withMeta:true,tieBreak:(a,b)=>lbSongMaxConst107(b)-lbSongMaxConst107(a)||a.id-b.id}):allSongs.filter(s=>String(s.id)===q||searchMatch(s,q)).slice(0,20).map(item=>({item,hit:{via:''}}));
   lastMatches=ranked;
   if(!ranked.length){drop.innerHTML='<div class="lb-drop-empty107">没有找到匹配的曲目</div>';drop.hidden=false;return;}
   drop.innerHTML=ranked.map(({item:s,hit})=>{
    const vh=hit.via==='alias'&&hit.detail?` · 别名：${esc(hit.detail)}`:hit.via==='artist'?' · 曲师命中':hit.via==='designer'?' · 谱师命中':'';
    return `<button type="button" class="lb-drop-item107" data-lb-pick-song="${s.id}"><img src="/jacket/${s.id}?v=90" width="36" height="36" alt=""><div><b${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(s.title):''}>${esc(s.title)}</b><small><span${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(s.artist):''}>${esc(s.artist||'')}</span> · #${s.id}${vh}</small></div></button>`;
   }).join('');
   drop.hidden=false;
   drop.querySelectorAll('[data-lb-pick-song]').forEach(it=>{it.onclick=()=>pickSong(it.dataset.lbPickSong);});
  };
  searchInp._refreshLbDropdown107=updateDropdown;
  searchInp.oninput=updateDropdown;
  searchInp.onfocus=()=>{ensureLeaderboardSongCatalog107();if(searchInp.value.trim())updateDropdown();};
  searchInp.onkeydown=e=>{if(e.key==='Enter'){if(!lastMatches.length&&searchInp.value.trim())updateDropdown();if(lastMatches.length){e.preventDefault();pickSong(lastMatches[0].item.id);}}else if(e.key==='Escape'&&!drop.hidden){e.stopPropagation();drop.hidden=true;}};
  // The list arrived while the search box was in use: the search goes on where it was, typed in or not.
  if(searching){searchInp.focus({preventScroll:true});searchInp.setSelectionRange(searchInp.value.length,searchInp.value.length);}
 }
 observeLeaderboardFx108(root);
 if(typeof frameAvatarHead138==='function')root.querySelectorAll('.avatar-head138').forEach(frameAvatarHead138);
 window.hydrateSiteTrophies?.(root);
}

function renderLeaderboardPage107(){
 if(lbPageActive109)return;
 lbPageActive109=true;
 fetchAndRenderLeaderboard107();
}

function openSongLeaderboard107(songId,difficulty=3){
 lbState107.type='song';
 lbState107.songId=Number(songId)||2652;
 lbState107.difficulty=Number.isInteger(Number(difficulty))?Number(difficulty):3;
 lbPageActive109=false;
 tab='leaderboard';
 goalKeys=null;
 page=1;
 document.body.classList.remove('filter-open');
 render();
 $('#leaderboardPage')?.scrollIntoView({behavior:'smooth'});
}

// PART 6: CHUNITHM-NET Style "My Characters" (我的角色) in Collection Progress
const DEMO_CHARACTERS_ROSTER137=[
 {id:480,themeId:'character-480',name:'明坂 芹菜',seriesName:'イロドリミドリ',level:200,fav:true},
 {id:14420,themeId:'character-14420',name:'ミァン・テルスウラス',seriesName:'CHUNITHM LUMINOUS',level:145,fav:true},
 {id:11780,themeId:'character-11780',name:'ミィム・ミクラー',seriesName:'CHUNITHM SUN',level:108},
 {id:490,themeId:'character-490',name:'御形 アリシアナ',seriesName:'イロドリミドリ',level:86,fav:true},
 {id:14380,themeId:'character-14380',name:'リリア・イグニート',seriesName:'CHUNITHM LUMINOUS',level:65},
 {id:11460,themeId:'character-11460',name:'スピカ',seriesName:'CHUNITHM NEW',level:50},
 {id:500,themeId:'character-500',name:'天王洲 なずな',seriesName:'イロドリミドリ',level:42},
 {id:7750,themeId:'character-7750',name:'美嶋 はるな／サマー',seriesName:'CHUNITHM PARADISE',level:31},
 {id:11790,themeId:'character-11790',name:'芒崎 奏',seriesName:'イロドリミドリ',level:25},
 {id:520,themeId:'character-520',name:'小仏 凪',seriesName:'イロドリミドリ',level:22},
 {id:3280,themeId:'character-3280',name:'月鈴 白奈',seriesName:'イロドリミドリ',level:18},
 {id:510,themeId:'character-510',name:'箱部 なる',seriesName:'イロドリミドリ',level:15},
 {id:2410,themeId:'character-2410',name:'月鈴 那知',seriesName:'イロドリミドリ',level:13},
 {id:11660,themeId:'mascot-11660',name:'チュウニペンギン／PARADISE',seriesName:'CHUNITHM',level:11},
 {id:10300,themeId:'mascot-10300',name:'チュウニペンギン／CRYSTAL',seriesName:'CHUNITHM',level:10},
 {id:7760,themeId:'mascot-7760',name:'チュウニペンギン／AMAZON',seriesName:'CHUNITHM',level:8},
 {id:4600,themeId:'mascot-4600',name:'チュウニペンギン／STAR',seriesName:'CHUNITHM',level:6},
 {id:2370,themeId:'mascot-2370',name:'チュウニペンギン／AIR',seriesName:'CHUNITHM',level:5},
 {id:4590,themeId:'mascot-4590',name:'ショウニペンギン',seriesName:'CHUNITHM',level:4},
 {id:0,themeId:'mascot-0',name:'チュウニペンギン',seriesName:'CHUNITHM',level:1}
];

const myCharaState137={
 tier:'all',
 sort:'level_desc',
 search:'',
 page:1,
 syncing:false,
 selectedAvatarId:'',
 selectedOwnerKey:'',
 cache:new Map(),
 reqSeq:0
};

function enrichClientCharacters137(rawList,player){
 const avList=typeof AVATARS!=='undefined'&&Array.isArray(AVATARS)?AVATARS:[];
 const byGameId=new Map(avList.filter(a=>Number.isInteger(a.gameId)).map(a=>[a.gameId,a]));
 const normKey344=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[\s\u3000・･•‧\-_=/／【】「」『』()（）♡♥☆♪!！?？]+/g,'');
 const byName344=new Map(),byBase344=new Map();
 for(const a of avList){
  const k=normKey344(a.name);if(k&&(!byName344.has(k)||a.kind==='sega'))byName344.set(k,a);
  for(const al of (a.aliases||[])){const ak=normKey344(al);if(ak&&!byName344.has(ak))byName344.set(ak,a);}
  const bk=normKey344(String(a.name||'').split(/[／/]/)[0]);if(bk&&(!byBase344.has(bk)||a.kind==='sega'))byBase344.set(bk,a);
 }
 const findByName344=nm=>{const s=String(nm||'').trim();if(!s)return null;const k=normKey344(s);if(k&&byName344.has(k))return byName344.get(k);if(/[／/]/.test(s)){const bk=normKey344(s.split(/[／/]/)[0]);if(bk&&byBase344.has(bk))return byBase344.get(bk);}return null;};
 const norm=typeof normalizeOwnedCharacters137==='function'?normalizeOwnedCharacters137(rawList,player):[];
 return norm.map(item=>{
  const cat=byGameId.get(item.id)||findByName344(item.name);
  let fullCat=cat;
  if(cat&&cat.kind!=='sega'&&Number.isInteger(item.id)){
   const baseCand=byGameId.get(Math.floor(item.id/10)*10);
   const p1=String(cat.name||'').split(/[／/【]/)[0].replace(/\s+/g,'');
   const p2=String(baseCand?.name||'').split(/[／/【]/)[0].replace(/\s+/g,'');
   if(baseCand?.kind==='sega'&&p1&&p2&&(p1.includes(p2)||p2.includes(p1)))fullCat=baseCand;
  }
  const tierMeta=typeof characterRankTierMeta137==='function'?characterRankTierMeta137(item.level):{id:'normal',label:'普通',frame:'profile-character-normal'};
  const fullUrl=id=>typeof themeURL==='function'?themeURL(id):('/theme/'+encodeURIComponent(id));
  return {
   id:item.id,
   avatarId:fullCat?.id||cat?.id||item.themeId||'',
   name:cat?.name||item.name||('角色 #'+item.id),
   level:item.level,
   tier:tierMeta.id,
   tierLabel:tierMeta.label,
   frame:'/theme/'+tierMeta.frame,
   avatar:item.themeId?fullUrl(item.themeId):(fullCat?fullUrl(fullCat.id):('/game-art/character/'+item.id)),
   fallbackAvatar:cat&&fullCat!==cat?fullUrl(cat.id):('/game-art/character/'+item.id),
   seriesName:item.seriesName||fullCat?.seriesName||cat?.seriesName||'',
   label:fullCat?.label||cat?.label||'',
   artist:fullCat?.artist||cat?.artist||'',
   equipped:Boolean(item.equipped),
   fav:Boolean(item.fav)
  };
 });
}

function buildDemoCharacters137(){
 const eqId=Number(current?.player?.character?.id);
 const eqLv=typeof equippedCharacterLevel==='function'?equippedCharacterLevel(current?.player):null;
 const isTheory=typeof isTheoreticalDemo==='function'&&isTheoreticalDemo(current);
 const scale=isTheory?1:(current?.demoId==='sample-gold'?0.45:current?.demoId==='sample-silver'?0.28:1);
 const fullUrl=id=>typeof themeURL==='function'?themeURL(id):('/theme/'+encodeURIComponent(id));
 const list=DEMO_CHARACTERS_ROSTER137.map((c,idx)=>{
  const lv=isTheory?200:Math.max(1,Math.min(200,Math.round(c.level*scale)));
  const isEq=(Number.isInteger(eqId)&&c.id===eqId)||(!Number.isInteger(eqId)&&idx===0);
  const finalLv=isEq&&eqLv?eqLv:lv;
  const tierMeta=characterRankTierMeta137(finalLv);
  return {
   id:c.id,
   name:c.name,
   level:finalLv,
   tier:tierMeta.id,
   tierLabel:tierMeta.label,
   frame:'/theme/'+tierMeta.frame,
   avatar:fullUrl(c.themeId),
   fallbackAvatar:'/theme/mascot-0',
   seriesName:c.seriesName,
   label:'',
   artist:'',
   equipped:isEq,
   fav:Boolean(c.fav)
  };
 });
 return list.sort((a,b)=>(Number(b.equipped)-Number(a.equipped))||(b.level-a.level)||(a.id-b.id));
}

function openCharacterCalcFor137(chara){
 const lv=Math.max(1,Math.min(200,Number(chara?.level)||1));
 const nextMilestone=lv<5?5:lv<10?10:lv<15?15:lv<25?25:lv<50?50:lv<100?100:200;
 goto('calculator');
 const apply=()=>{
  const panel=$('#characterRankCalc112');
  if(!panel)return;
  const form=panel.querySelector('form');
  if(!form)return;
  const mode=form.querySelector('[name="mode"]'),rank=form.querySelector('[name="rank"]'),target=form.querySelector('[name="target"]'),prog=form.querySelector('[name="progress"]'),syncNote=panel.querySelector('[data-rank-sync]');
  if(mode&&mode.value!=='target'){mode.value='target';mode.onchange?.();}
  if(rank){rank.value=String(lv);rank.dataset.synced='manual-pick:'+chara.id+':'+lv;}
  if(prog)prog.value='0';
  if(target)target.value=String(nextMilestone);
  if(syncNote)syncNote.textContent=`已选角色：${chara.name}（当前 RANK ${lv}）`;
  if(lv<200&&typeof form.requestSubmit==='function')form.requestSubmit();
  panel.scrollIntoView({behavior:'smooth',block:'start'});
 };
 if(typeof requestAnimationFrame==='function')requestAnimationFrame(apply);
 else setTimeout(apply,0);
}

async function renderMyCharactersSection137(targetPanel=null,forceSync=false){
 const host=targetPanel||$('#versionCharacterHost137');
 if(!host)return;
 const seq=++myCharaState137.reqSeq;
 const sourceId=current?.sourceId||null;
 const uid=siteUser?.id||'';
 const cacheKey=sourceId?`${sourceId}:${current?.time||''}:${current?.player?.character?.id??''}:${current?.player?.character?.level??''}:${cloudSources?.length||0}`:(uid?`u:${uid}`:(current?.key||'guest'));

 let payloadData=null;
 if(typeof isDemo==='function'&&isDemo(current)){
  payloadData={characters:buildDemoCharacters137(),status:'demo',syncable:false,provider:'demo'};
 }else if(!sourceId&&!uid){
  const localChars=enrichClientCharacters137(current?.characters||[],current?.player);
  payloadData={characters:localChars,status:localChars.length?'local':'empty',syncable:false,provider:current?.meta?.provider||'local'};
  if(localChars.length&&typeof ensureAvatarCatalogue==='function'&&(!avatarCatalogue)){
   ensureAvatarCatalogue().then(()=>{
    if(seq===myCharaState137.reqSeq&&host.isConnected)renderMyCharactersSection137(host,false);
   }).catch(()=>{});
  }
 }else{
  if(!forceSync&&myCharaState137.cache.has(cacheKey)){
   payloadData=myCharaState137.cache.get(cacheKey);
  }else{
   if(!host.querySelector('.net-chara-console137')){
    host.innerHTML=`<div class="net-chara-loading137"><p class="note">${forceSync?'正在从落雪查分器同步角色列表与等级…':'正在读取我的角色与 CHUNITHM-NET 等级框…'}</p></div>`;
   }
   try{
    myCharaState137.syncing=Boolean(forceSync);
    const res=await api(sourceId?('/api/sources/'+encodeURIComponent(sourceId)+'/characters'):'/api/account/characters',forceSync&&sourceId?{method:'POST',body:'{}'}:{cache:'no-store'});
    if(seq!==myCharaState137.reqSeq||!host.isConnected)return;
    payloadData=res;
    myCharaState137.cache.set(cacheKey,res);
    if(Array.isArray(res?.characters)&&current&&current.sourceId===sourceId){
     current.characters=res.characters.map(c=>({id:c.id,level:c.level,name:c.name,...(c.fav?{fav:1}:{})}));
    }
    if(forceSync)toast(res.crawlHint?'已连接落雪，但当前未开启角色爬取设置':`已同步 ${res.characters?.length||0} 名角色`);
   }catch(err){
    if(seq!==myCharaState137.reqSeq||!host.isConnected)return;
    if(forceSync)toast(err?.message||'同步角色失败');
    const fallback=enrichClientCharacters137(current?.characters||[],current?.player);
    payloadData={characters:fallback,status:'error',warning:err?.message||'角色数据读取失败',syncable:true,provider:'lxns'};
   }finally{
    myCharaState137.syncing=false;
   }
  }
 }

 paintMyCharactersDOM137(host,payloadData,cacheKey);
}

function buildSelectedPreviewChara139(avId,allChars){
 if(!avId)return null;
 if(avId==='custom-penguin-244'){
  const pUrl=(typeof window.getPenguinPreviewDataUrl244==='function'&&window.getPenguinPreviewDataUrl244())||(typeof themeURL==='function'?themeURL('mascot-0'):'/theme/mascot-0');
  const summary=(typeof window.getPenguinOutfitSummary244==='function'&&window.getPenguinOutfitSummary244())||'默认企鹅装扮';
  const tierMeta=typeof characterRankTierMeta137==='function'?characterRankTierMeta137(100):{id:'holographic',label:'企鹅装扮',frame:'profile-character-holographic'};
  return {
   id:0,
   avatarId:'custom-penguin-244',
   name:'我的企鹅',
   level:0,
   tier:tierMeta.id,
   tierLabel:'企鹅装扮',
   frame:'/theme/'+tierMeta.frame,
   avatar:pUrl,
   fallbackAvatar:'/theme/mascot-0',
   seriesName:'CHUNITHM-NET 企鹅装扮',
   label:'7 部位自由搭配',
   artist:'SEGA',
   obtain:summary,
   equipped:preferences?.().avatar==='custom-penguin-244',
   fav:false,
   previewOnly:true,
   previewed:true,
   isCustomPenguin:true
  };
 }
 const cat=(typeof AVATARS!=='undefined'&&Array.isArray(AVATARS)?AVATARS:[]).find(a=>a.id===avId)||null;
 const gid=Number.isInteger(cat?.gameId)?cat.gameId:(/^(?:character|mascot)-(\d+)$/.test(avId)?Number(avId.split('-')[1]):null);
 const normCharaName224=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[\s\u3000・･\-/／]+/g,'');
 const owned=allChars.find(c=>(gid!=null&&Number(c.id)===gid)||c.avatarId===avId||(cat?.name&&c.name&&normCharaName224(c.name)===normCharaName224(cat.name)))||null;
 if(owned)return {...owned,avatarId:avId,obtain:cat?.obtain||owned.obtain||'',previewed:true};
 let fullCat=cat;
 if(cat&&cat.kind!=='sega'&&gid!=null&&cat.r2V244!==1){
  const baseCand=(typeof AVATARS!=='undefined'&&Array.isArray(AVATARS)?AVATARS:[]).find(a=>a.gameId===Math.floor(gid/10)*10&&a.kind==='sega');
  const p1=String(cat.name||'').split(/[／/【]/)[0].replace(/\s+/g,'');
  const p2=String(baseCand?.name||'').split(/[／/【]/)[0].replace(/\s+/g,'');
  if(baseCand&&p1&&p2&&(p1.includes(p2)||p2.includes(p1)))fullCat=baseCand;
 }
 const lv=1;
 const tierMeta=typeof characterRankTierMeta137==='function'?characterRankTierMeta137(lv):{id:'normal',label:'普通',frame:'profile-character-normal'};
 const fullUrl=id=>typeof themeURL==='function'?themeURL(id):('/theme/'+encodeURIComponent(id));
 return {
  id:gid,
  avatarId:avId,
  name:cat?.name||avId,
  level:lv,
  tier:tierMeta.id,
  tierLabel:tierMeta.label,
  frame:'/theme/'+tierMeta.frame,
  avatar:fullUrl(fullCat?.id||avId),
  fallbackAvatar:cat&&fullCat!==cat?fullUrl(cat.id):'/theme/mascot-0',
  seriesName:fullCat?.seriesName||cat?.seriesName||'CHUNITHM',
  label:fullCat?.label||cat?.label||'',
  artist:fullCat?.artist||cat?.artist||'',
  obtain:cat?.obtain||fullCat?.obtain||'',
  equipped:false,
  fav:false,
  previewOnly:true,
  previewed:true
 };
}

async function renderMyCharaLorePreview139(box,chara){
 if(!box||!chara)return;
 if(chara.isCustomPenguin){
  const outfitLines=typeof window.getPenguinOutfitLines244==='function'?window.getPenguinOutfitLines244():[];
  box.innerHTML=`
   <div class="net-chara-lore-card139">
    <div class="net-chara-lore-body139">
     <div class="net-chara-lore-tags139">
      <span class="net-chara-lore-tag139">CHUNITHM-NET 企鹅装扮</span>
      <span class="net-chara-lore-chap139">7 部位自由搭配</span>
     </div>
     <h4>我的企鹅</h4>
     <p class="net-chara-lore-desc139">${outfitLines.length?outfitLines.map(x=>esc(x)).join(' · '):esc(chara.obtain||'可在企鹅装扮中自由搭配服装、头饰、脸部、肤色、手持、前景与背景。')}</p>
    </div>
    <div class="net-chara-lore-actions139">
     <button type="button" class="btn small gold" id="myCharaEquipPenguinBtn244">设为主页看板/头像</button>
     <button type="button" class="btn small gold" id="myCharaEditPenguinBtn244">修改企鹅装扮</button>
    </div>
   </div>
  `;
  const editBtn=box.querySelector('#myCharaEditPenguinBtn244');
  if(editBtn)editBtn.onclick=()=>window.openPenguinDressup244?.();
  const eqBtn=box.querySelector('#myCharaEquipPenguinBtn244');
  if(eqBtn)eqBtn.onclick=async()=>{
   eqBtn.disabled=true;
   try{await window.equipCustomPenguinAsAvatar244?.(false);}
   finally{eqBtn.disabled=false;}
  };
  return;
 }
 if(typeof window.ensureStoryIndex139!=='function')return;
 const catMatch=(typeof AVATARS!=='undefined'&&Array.isArray(AVATARS)?AVATARS:[]).find(a=>a.id===chara.avatarId||(chara.id!=null&&a.gameId===Number(chara.id)))||null;
 const obtainNote=chara.obtain||catMatch?.obtain||'';
 try{
  const idx=await window.ensureStoryIndex139();
  if(!box.isConnected)return;
  const resolved=window.resolveCharacterLoreSync139(chara,idx);
  if(!resolved){
   box.innerHTML=`
    <div class="net-chara-lore-card139">
     <div class="net-chara-lore-body139">
      <span class="net-chara-lore-tag139">CHUNITHM CHARACTER ARCHIVE</span>
      <h4>${esc(chara.name)}</h4>
      <p class="net-chara-lore-desc139">${esc(chara.seriesName||'联动与特别收录角色')}${chara.artist?' · 担当画师：'+esc(chara.artist):''}</p>
      ${obtainNote?`<p class="net-chara-lore-desc139"><b>获取方式：</b>${esc(obtainNote)}</p>`:''}
     </div>
     <div class="net-chara-lore-actions139">
      <button type="button" class="btn small gold" data-open-lore-archive="all">打开世界观与故事典藏</button>
     </div>
    </div>
   `;
  }else if(resolved.isSiteOriginal&&resolved.siteOriginal){
   const so=resolved.siteOriginal,sm=resolved.storyMeta;
   const quote=sm?.leadQuote||(so.quotes?.[0]||'');
   box.innerHTML=`
    <div class="net-chara-lore-card139">
     <div class="net-chara-lore-body139">
      <div class="net-chara-lore-tags139">
       <span class="net-chara-lore-tag139">DeepChuni 站点原创虚构角色</span>
       <span class="net-chara-lore-chap139">非 CHUNITHM 官方角色</span>
       ${sm?`<span class="net-chara-lore-ep139">收录 ${sm.epCount} 章原创故事</span>`:''}
      </div>
      <h4>${esc(so.titleCn)}${so.nameEn?` <small>${esc(so.nameEn)}</small>`:''}</h4>
      ${quote?`<blockquote class="net-chara-lore-quote139">${esc(quote.replace(/^[「『]|[」』]$/g,'').replace(/\[\[rt:[^\]]+\]\]/g,''))}</blockquote>`:''}
      <div class="net-chara-lore-meta139">
       <span>故事作者：<b>${esc(so.author||'DeepChuni')}</b></span>
       <span>角色性质：<b>站点虚构吉祥物（独立于 CHUNITHM 官方世界观）</b></span>
      </div>
     </div>
     <div class="net-chara-lore-actions139">
      <button type="button" class="btn gold" data-open-lore-target="1">阅读原创故事</button>
     </div>
    </div>
   `;
  }else{
   const wv=resolved.worldview,ch=resolved.character,sm=resolved.storyMeta;
   const quote=(ch?.quotes?.length?ch.quotes.join(' '):'')||sm?.leadQuote||'';
   const displayTitle=ch?.nameCn||ch?.nameJp||sm?.titleCn||chara.name;
   const linkedSong=ch?(ch.song||''):(sm?.song||'');
   box.innerHTML=`
    <div class="net-chara-lore-card139">
     <div class="net-chara-lore-body139">
      <div class="net-chara-lore-tags139">
       <span class="net-chara-lore-tag139">${esc(wv.nameCn)}</span>
       ${(sm?.chapter||ch?.chapter)?`<span class="net-chara-lore-chap139">${esc(sm?.chapter||ch?.chapter)}</span>`:''}
       ${sm?`<span class="net-chara-lore-ep139">收录 ${sm.epCount} 话剧情</span>`:''}
      </div>
      <h4>${esc(displayTitle)}${displayTitle!==chara.name?` <small>${esc(chara.name)}</small>`:''}</h4>
      ${quote?`<blockquote class="net-chara-lore-quote139">「${esc(quote.replace(/\[\[rt:[^\]]+\]\]/g,''))}」</blockquote>`:`<p class="net-chara-lore-desc139">${esc(wv.summary)}</p>`}
      <div class="net-chara-lore-meta139">
       ${linkedSong?`<span>关联乐曲：<b>${esc(linkedSong)}</b></span>`:''}
       ${ch?.artist?`<span>画师：<b>${esc(ch.artist)}</b></span>`:''}
       ${ch?.ctgName?`<span>初出：<b>${esc(ch.ctgName)}</b></span>`:''}
       ${obtainNote?`<span>获取方式：<b>${esc(obtainNote)}</b></span>`:''}
      </div>
     </div>
     <div class="net-chara-lore-actions139">
      <button type="button" class="btn gold" data-open-lore-target="1">${sm?'阅读角色故事':'查看角色档案与世界观'}</button>
     </div>
    </div>
   `;
  }
  const tBtn=box.querySelector('[data-open-lore-target]');
  if(tBtn)tBtn.onclick=()=>window.openStoryArchive139?.(chara);
  const aBtn=box.querySelector('[data-open-lore-archive]');
  if(aBtn)aBtn.onclick=()=>window.openStoryArchive139?.();
 }catch{}
}

const FULLBODY_ALIGN_STORAGE_KEY140='chuni-fullbody-align140';
const FULLBODY_ALIGN_MAX140=320;
const fullBodyAlignCache140=new Map();
try{
 const saved=JSON.parse(sessionStorage.getItem(FULLBODY_ALIGN_STORAGE_KEY140)||'{}');
 if(saved&&typeof saved==='object'){
  for(const [k,v] of Object.entries(saved)){
   if(v&&typeof v.dxPct==='number'&&Number.isFinite(v.dxPct)){
    fullBodyAlignCache140.set(k,{dxPct:v.dxPct});
    if(fullBodyAlignCache140.size>=FULLBODY_ALIGN_MAX140)break;
   }
  }
 }
}catch{}

function normalizeFullBodyKey140(rawSrc){
 if(!rawSrc)return '';
 if(rawSrc.startsWith('data:')||rawSrc.startsWith('blob:'))return rawSrc.slice(0,160);
 try{
  const base=(typeof location==='object'&&location?.origin&&location.origin!=='null')?location.origin:'https://deepchuni.local';
  const u=new URL(rawSrc,base);
  return u.pathname+(u.search||'');
 }catch{
  return rawSrc.replace(/^https?:\/\/[^/]+/i,'');
 }
}

function saveFullBodyAlignCache140(key,dxPct){
 const entry={dxPct};
 if(fullBodyAlignCache140.has(key))fullBodyAlignCache140.delete(key);
 while(fullBodyAlignCache140.size>=FULLBODY_ALIGN_MAX140){
  const oldest=fullBodyAlignCache140.keys().next().value;
  if(oldest===undefined)break;
  fullBodyAlignCache140.delete(oldest);
 }
 fullBodyAlignCache140.set(key,entry);
 try{
  sessionStorage.setItem(FULLBODY_ALIGN_STORAGE_KEY140,JSON.stringify(Object.fromEntries(fullBodyAlignCache140)));
 }catch{}
 return entry;
}

function applyFullBodyTransform140(img,dxPct){
 img.style.transform=Math.abs(dxPct)>=0.6?('translateX('+dxPct.toFixed(2)+'%)'):'';
}

function onFullBodyImgLoad140(e){
 alignFullBodyCharacter140(e.currentTarget);
}

function alignFullBodyCharacter140(img){
 if(!img||!img.style)return null;
 const rawHint=String(img.currentSrc||img.src||img.getAttribute?.('src')||'').trim();
 if(rawHint.includes('head=1')){
  img.style.transform='';
  return 0;
 }
 if(!img.complete){
  img.addEventListener('load',onFullBodyImgLoad140,{once:true});
  return null;
 }
 const nw=Number(img.naturalWidth)||0,nh=Number(img.naturalHeight)||0;
 const rawSrc=String(img.currentSrc||img.src||img.getAttribute?.('src')||'').trim();
 if(nw<32||nh<32||!rawSrc||rawSrc.includes('head=1')){
  img.style.transform='';
  return 0;
 }
 const key=normalizeFullBodyKey140(rawSrc);
 if(!key){
  img.style.transform='';
  return 0;
 }
 const cached=fullBodyAlignCache140.get(key);
 if(cached&&typeof cached.dxPct==='number'){
  applyFullBodyTransform140(img,cached.dxPct);
  return cached.dxPct;
 }
 let dxPct=0;
 try{
  const maxDim=Math.max(nw,nh);
  const cw=Math.max(24,Math.round(128*nw/maxDim));
  const ch=Math.max(24,Math.round(128*nh/maxDim));
  const cv=document.createElement('canvas');
  cv.width=cw;
  cv.height=ch;
  const ctx=cv.getContext('2d',{willReadFrequently:true});
  if(!ctx){
   img.style.transform='';
   return 0;
  }
  ctx.clearRect(0,0,cw,ch);
  ctx.drawImage(img,0,0,cw,ch);
  const data=ctx.getImageData(0,0,cw,ch).data;
  const aAt=(x,y)=>data[(y*cw+x)*4+3];
  const cornersOpaque=aAt(0,0)>240&&aAt(cw-1,0)>240&&aAt(0,ch-1)>240&&aAt(cw-1,ch-1)>240;
  let minX=cw,maxX=-1,minY=ch,maxY=-1;
  const colCount=new Uint16Array(cw);
  for(let y=0;y<ch;y++){
   const rowOff=y*cw*4;
   for(let x=0;x<cw;x++){
    if(data[rowOff+x*4+3]>16){
     if(x<minX)minX=x;
     if(x>maxX)maxX=x;
     if(y<minY)minY=y;
     if(y>maxY)maxY=y;
     colCount[x]++;
    }
   }
  }
  if(!cornersOpaque&&maxX>=minX&&maxY>=minY){
   const upperMaxY=Math.min(maxY,Math.floor(minY+0.60*(maxY-minY)));
   let upperW=0,upperWX=0;
   for(let y=minY;y<=upperMaxY;y++){
    const rowOff=y*cw*4;
    for(let x=minX;x<=maxX;x++){
     const a=data[rowOff+x*4+3];
     if(a>16){
      upperW+=a;
      upperWX+=a*(x+0.5);
     }
    }
   }
   const upperAlphaX=upperW>0?(upperWX/(upperW*cw)):((minX+maxX+1)/(2*cw));
   let maxCol=0;
   for(let x=minX;x<=maxX;x++){
    if(colCount[x]>maxCol)maxCol=colCount[x];
   }
   let spineW=0,spineWX=0;
   if(maxCol>0){
    const thresh=0.55*maxCol;
    for(let x=minX;x<=maxX;x++){
     const c=colCount[x];
     if(c>=thresh){
      const w=c*c;
      spineW+=w;
      spineWX+=w*(x+0.5);
     }
    }
   }
   const spineX=spineW>0?(spineWX/(spineW*cw)):upperAlphaX;
   const visualX=0.68*spineX+0.32*upperAlphaX;
   const scaleX=nw<=nh?(nw/nh):1;
   const padX=nw<=nh?((1-scaleX)/2):0;
   const boxVisualX=padX+visualX*scaleX;
   const boxLeftEdge=padX+(minX/cw)*scaleX;
   const boxRightEdge=padX+((maxX+1)/cw)*scaleX;
   const rawDx=0.50-boxVisualX;
   const minSafe=0.025,maxSafe=0.975;
   const minAllowDx=Math.min(0,minSafe-boxLeftEdge);
   const maxAllowDx=Math.max(0,maxSafe-boxRightEdge);
   let clampedDx=Math.max(minAllowDx,Math.min(maxAllowDx,Math.max(-0.095,Math.min(0.095,rawDx))));
   if(Math.abs(clampedDx)<0.008)clampedDx=0;
   dxPct=Math.round(clampedDx*10000)/100;
  }
  saveFullBodyAlignCache140(key,dxPct);
 }catch{
  fullBodyAlignCache140.set(key,{dxPct:0});
  dxPct=0;
 }
 applyFullBodyTransform140(img,dxPct);
 return dxPct;
}

function paintMyCharactersDOM137(host,data,cacheKey){
 if(!host||!host.isConnected)return;
 const ownerKey=current?.key||'guest';
 if(myCharaState137.selectedOwnerKey!==ownerKey){
  myCharaState137.selectedOwnerKey=ownerKey;
  myCharaState137.selectedAvatarId='';
 }
 const allChars=Array.isArray(data?.characters)?data.characters:[];
 const tierDefs=typeof CHARACTER_RANK_TIERS137!=='undefined'?CHARACTER_RANK_TIERS137:[
  {id:'holographic',label:'虹极',range:'100–200'},
  {id:'rainbow',label:'虹',range:'50–99'},
  {id:'platina',label:'白金',range:'25–49'},
  {id:'gold',label:'金',range:'15–24'},
  {id:'silver',label:'银',range:'10–14'},
  {id:'copper',label:'铜',range:'5–9'},
  {id:'normal',label:'普通',range:'1–4'}
 ];
 const counts={all:allChars.length};
 for(const t of tierDefs)counts[t.id]=0;
 let maxRank=0,max200Count=0;
 for(const c of allChars){
  counts[c.tier]=(counts[c.tier]||0)+1;
  if(c.level>maxRank)maxRank=c.level;
  if(c.level>=200)max200Count++;
 }

 const selectedPreview=myCharaState137.selectedAvatarId?buildSelectedPreviewChara139(myCharaState137.selectedAvatarId,allChars):null;
 const isSingleEquipped=Boolean(selectedPreview)||data?.status==='equipped_only'||(allChars.length<=1&&data?.status!=='demo');
 const syncBtnHTML=data?.syncable
  ?`<button type="button" class="btn small net-chara-sync-btn137" id="syncMyCharactersBtn137" ${myCharaState137.syncing?'disabled':''}>${myCharaState137.syncing?'同步中…':'同步角色'}</button>`
  :'';
 const statusBannerHTML=data?.warning
  ?`<div class="net-chara-banner137 is-warn"><span>${esc(data.warning)}</span></div>`
  :'';

  const subMode=myCharaState137.subMode==='penguin'?'penguin':'characters';
  const pgMeta=(typeof window.loadSavedPenguinMeta245==='function')?window.loadSavedPenguinMeta245():null;
  const pgCustomized=typeof window.hasCustomPenguinOutfit244==='function'&&window.hasCustomPenguinOutfit244();
  const pgBadgeTxt=pgMeta?.source==='direct'?'直连同步':(pgCustomized?'已装扮':'换装');
  const dualSwitchHTML=`
   <div class="my-chara-mode-switch245" role="tablist" aria-label="我的角色与我的企鹅切换">
    <button type="button" class="my-chara-mode-btn245${subMode==='characters'?' is-active':''}" id="myCharaTabChars245" data-my-chara-submode="characters" role="tab" aria-selected="${subMode==='characters'}">我的角色 <small>${allChars.length.toLocaleString()}</small></button>
    <button type="button" class="my-chara-mode-btn245${subMode==='penguin'?' is-active':''}" id="myCharaTabPenguin245" data-my-chara-submode="penguin" role="tab" aria-selected="${subMode==='penguin'}">我的企鹅 <small>${esc(pgBadgeTxt)}</small></button>
   </div>
  `;

  if(subMode==='penguin'){
   host.innerHTML=`${dualSwitchHTML}<div id="myPenguinStageHost245"></div>`;
   host.querySelectorAll('[data-my-chara-submode]').forEach(btn=>{
    btn.onclick=()=>{
     const next=btn.dataset.myCharaSubmode==='penguin'?'penguin':'characters';
     if(next!==myCharaState137.subMode){myCharaState137.subMode=next;paintMyCharactersDOM137(host,data,cacheKey);}
    };
   });
   if(typeof window.renderMyPenguinStage245==='function')window.renderMyPenguinStage245(host.querySelector('#myPenguinStageHost245'));
   return;
  }

  host.innerHTML=`
   ${dualSwitchHTML}
   <div class="net-chara-console137">
    <div class="net-chara-top137">
     <div class="net-chara-title-block137">
      <small class="net-chara-eyebrow137">CHUNITHM-NET CHARACTER STAGE</small>
      <div class="net-chara-kpis137">
       <span class="net-chara-kpi137">${selectedPreview?'当前选看角色':(isSingleEquipped?'当前装备角色':'持有角色')} <b>${selectedPreview?esc(selectedPreview.name):allChars.length.toLocaleString()}</b></span>
       <span class="net-chara-kpi137">${isSingleEquipped?'角色等级':'最高等级'} <b>${selectedPreview?(selectedPreview.previewOnly?'图鉴立绘':('RANK '+selectedPreview.level)):(maxRank?('RANK '+maxRank):'—')}</b></span>
       ${!selectedPreview&&max200Count?`<span class="net-chara-kpi137 is-max">满级 200 <b>${max200Count}</b></span>`:''}
      </div>
     </div>
     <div class="net-chara-actions137">
      <button type="button" class="btn small" id="pickMyCharacterBtn139">选择角色</button>
      ${selectedPreview?`<button type="button" class="btn small" id="resetMyCharacterBtn139">${allChars.length>1?'返回列表':'恢复装备'}</button>`:''}
      <button type="button" class="btn small my-chara-calc-cta167" id="jumpMyCharaLevelCalcBtn164" title="跳转到角色等级进度计算器 (快捷键 Alt+L)">升级计算</button>
      <button type="button" class="btn small gold" id="openMyCharaStoryBtn139">角色故事</button>
      ${syncBtnHTML}
     </div>
    </div>
   ${statusBannerHTML}
   ${!isSingleEquipped?`
   <div class="net-chara-tier-pills137" role="group" aria-label="按角色等级框颜色筛选">
    <button type="button" class="net-tier-pill137 tier-pill-all ${myCharaState137.tier==='all'?'is-active':''}" data-chara-tier="all" aria-pressed="${myCharaState137.tier==='all'}"><span>全部</span><b>${counts.all}</b></button>
    ${tierDefs.map(t=>`<button type="button" class="net-tier-pill137 tier-pill-${t.id} ${myCharaState137.tier===t.id?'is-active':''}" data-chara-tier="${t.id}" aria-pressed="${myCharaState137.tier===t.id}" title="RANK ${t.range}"><span class="net-tier-dot137"></span><span>${esc(t.label)} <small>${t.range}</small></span><b>${counts[t.id]||0}</b></button>`).join('')}
   </div>
   <div class="net-chara-filter-row137">
    <input type="search" id="myCharaSearch137" value="${esc(myCharaState137.search)}" placeholder="搜索角色名称、所属系列或角色 ID…" aria-label="搜索我的角色" autocomplete="off">
    <select id="myCharaSort137" aria-label="角色排序方式">
     <option value="level_desc" ${myCharaState137.sort==='level_desc'?'selected':''}>按等级降序 (RANK ↓)</option>
     <option value="level_asc" ${myCharaState137.sort==='level_asc'?'selected':''}>按等级升序 (RANK ↑)</option>
     <option value="id_desc" ${myCharaState137.sort==='id_desc'?'selected':''}>按角色编号 (最新优先)</option>
     <option value="id_asc" ${myCharaState137.sort==='id_asc'?'selected':''}>按角色编号 (初版优先)</option>
     <option value="name_asc" ${myCharaState137.sort==='name_asc'?'selected':''}>按角色名称排序</option>
    </select>
   </div>`:''}
  </div>
  <div id="myCharaGridWrap137"></div>
 `;

 const drawGrid=()=>{
  const wrap=$('#myCharaGridWrap137');
  if(!wrap)return;
  let pageItems=[];
  let totalPages=1;
  let filteredLen=0;
  if(selectedPreview){
   pageItems=[selectedPreview];
   filteredLen=1;
  }else{
   const q=isSingleEquipped?'':myCharaState137.search.trim().normalize('NFKC').toLowerCase();
   const filtered=allChars.filter(c=>{
    if(!isSingleEquipped&&myCharaState137.tier!=='all'&&c.tier!==myCharaState137.tier)return false;
    if(q){
     const blob=(c.name+' '+(c.seriesName||'')+' '+(c.label||'')+' #'+c.id).normalize('NFKC').toLowerCase();
     if(!blob.includes(q))return false;
    }
    return true;
   });
   filtered.sort((a,b)=>{
    if(myCharaState137.sort==='level_asc')return (a.level-b.level)||(Number(b.equipped)-Number(a.equipped))||(a.id-b.id);
    if(myCharaState137.sort==='id_desc')return (b.id-a.id)||(b.level-a.level);
    if(myCharaState137.sort==='id_asc')return (a.id-b.id)||(b.level-a.level);
    if(myCharaState137.sort==='name_asc')return String(a.name||'').localeCompare(String(b.name||''),'ja')||(b.level-a.level);
    return (Number(b.equipped)-Number(a.equipped))||(b.level-a.level)||(a.id-b.id);
   });
   filteredLen=filtered.length;
   const pageSize=36;
   totalPages=Math.max(1,Math.ceil(filtered.length/pageSize));
   if(myCharaState137.page>totalPages)myCharaState137.page=totalPages;
   if(myCharaState137.page<1)myCharaState137.page=1;
   pageItems=filtered.slice((myCharaState137.page-1)*pageSize,myCharaState137.page*pageSize);
  }

  if(!pageItems.length){
   wrap.innerHTML=`<div class="net-chara-empty137"><p>${allChars.length?'没有匹配当前筛选条件的角色，可切换等级档位或清空搜索词。':'当前数据源暂未返回装备角色，可点击上方「选择角色」浏览完整立绘与角色故事。'}</p></div>`;
   return;
  }

  const singleHero=pageItems.length===1?pageItems[0]:null;
  const imgSrcForCard244=c=>{
   const raw=String(c.avatar||'');
   if(!singleHero&&raw.startsWith('/theme/')&&!raw.includes('mid=1')&&!raw.includes('head=1'))return raw+(raw.includes('?')?'&mid=1':'?mid=1');
   return raw;
  };
  wrap.innerHTML=`
   <div class="net-chara-grid137${singleHero?' is-single138':''}" role="list">
    ${pageItems.map(c=>`
     <article class="net-chara-card137 tier-${esc(c.tier)}${c.equipped?' is-equipped':''}${singleHero?' is-hero139':''}" data-chara-id="${c.id}" data-chara-tier="${esc(c.tier)}" role="listitem">
      <div class="net-chara-card-head137">
       <span class="net-chara-tier-tag137">${esc(c.previewOnly?(c.isCustomPenguin?'企鹅装扮':'图鉴展示'):c.tierLabel)}</span>
       <div class="net-chara-badges137">
        ${c.fav?'<span class="net-chara-fav137" title="游戏内已收藏">收藏</span>':''}
        ${c.equipped?'<span class="net-chara-equip-tag137">使用中</span>':(c.previewed?'<span class="net-chara-equip-tag137 is-preview139">已选角色</span>':'')}
       </div>
      </div>
      <div class="net-chara-stage137" style="background-image:url('${esc(c.frame)}')">
       <img class="net-chara-img137" src="${esc(imgSrcForCard244(c))}" data-fallback="${esc(c.fallbackAvatar||'/theme/mascot-0')}" width="${singleHero?360:180}" height="${singleHero?440:220}" loading="${singleHero?'eager':'lazy'}" decoding="async" alt="${esc(c.name)}">
      </div>
      <div class="net-chara-rank-bar137">
       <span class="net-rank-lbl137">${c.isCustomPenguin?'AVATAR':(c.previewOnly?'STAGE':'RANK')}</span>
       <strong class="net-rank-val137">${c.isCustomPenguin?'CUSTOM':(c.previewOnly?'FULL':c.level)}</strong>
       ${!c.previewOnly&&c.level>=200?'<em class="net-rank-max137">MAX</em>':''}
      </div>
      <div class="net-chara-plate137">
       <b class="net-chara-name137"${typeof songTitleLangAttr200==='function'?songTitleLangAttr200(c.name):''} title="${esc(c.name)}">${esc(c.name)}</b>
       <div class="net-chara-foot137">
        <small class="net-chara-sub137" title="${esc(c.obtain||c.seriesName||(c.id!=null?'ID #'+c.id:'DeepChuni'))}">${esc(c.seriesName||(c.id!=null?'ID #'+c.id:'DeepChuni'))}</small>
        <div class="net-chara-card-btns139">
         ${c.isCustomPenguin
          ?'<button type="button" class="net-chara-story-btn139" data-open-penguin-dress244="1">换装</button>'
          :`<button type="button" class="net-chara-story-btn139" data-chara-story="${esc(c.avatarId||(c.id===0?'mascot-0':c.id!=null?'character-'+c.id:''))}" data-chara-story-name="${esc(c.name)}" title="查看角色故事">角色故事</button>${c.id!=null?`<button type="button" class="net-chara-calc-btn137" data-chara-calc="${c.id}" title="在计算器中测算升级所需曲数与企鹅">算升级</button>`:''}`}
        </div>
       </div>
      </div>
     </article>
    `).join('')}
   </div>
   ${singleHero?'<div id="myCharaLoreBox139" class="net-chara-lore-wrap139"></div>':''}
   ${totalPages>1?`<div class="group-pagination net-chara-pager137">
    <button type="button" class="btn small" id="myCharaPrev137" ${myCharaState137.page<=1?'disabled':''}>上一页</button>
    <span>第 ${myCharaState137.page} / ${totalPages} 页 · 共 ${filteredLen.toLocaleString()} 名角色</span>
    <button type="button" class="btn small" id="myCharaNext137" ${myCharaState137.page>=totalPages?'disabled':''}>下一页</button>
   </div>`:''}
  `;
  if(singleHero){
   renderMyCharaLorePreview139($('#myCharaLoreBox139'),singleHero);
  }
  wrap.querySelectorAll('.net-chara-img137').forEach(img=>{
   img.onerror=()=>{
    const fb=img.dataset.fallback;
    if(fb&&img.getAttribute('src')!==fb){
     img.dataset.fallback='/theme/mascot-0';
     img.style.transform='';
     img.src=fb;
     if(singleHero)alignFullBodyCharacter140(img);
    }else if(img.getAttribute('src')!=='/theme/mascot-0'){
     img.style.transform='';
     img.src='/theme/mascot-0';
     if(singleHero)alignFullBodyCharacter140(img);
    }
   };
   if(singleHero&&!singleHero.isCustomPenguin)alignFullBodyCharacter140(img);
  });
  wrap.querySelectorAll('[data-open-penguin-dress244]').forEach(btn=>{
   btn.onclick=()=>window.openPenguinDressup244?.();
  });
  wrap.querySelectorAll('[data-chara-calc]').forEach(btn=>{
   btn.onclick=()=>{
    const target=pageItems.find(x=>String(x.id)===String(btn.dataset.charaCalc))||allChars.find(x=>String(x.id)===String(btn.dataset.charaCalc));
    if(target)openCharacterCalcFor137(target);
   };
  });
  wrap.querySelectorAll('[data-chara-story]').forEach(btn=>{
   btn.onclick=()=>{
    const avId=btn.dataset.charaStory;
    const target=pageItems.find(x=>(x.avatarId||(x.id===0?'mascot-0':'character-'+x.id))===avId)||{avatarId:avId,name:btn.dataset.charaStoryName||''};
    window.openStoryArchive139?.(target);
   };
  });
  const prevBtn=$('#myCharaPrev137'),nextBtn=$('#myCharaNext137');
  if(prevBtn)prevBtn.onclick=()=>{myCharaState137.page--;drawGrid();host.scrollIntoView({behavior:'smooth',block:'start'});};
  if(nextBtn)nextBtn.onclick=()=>{myCharaState137.page++;drawGrid();host.scrollIntoView({behavior:'smooth',block:'start'});};
 };

 drawGrid();

 host.querySelectorAll('[data-chara-tier]').forEach(btn=>{
  btn.onclick=()=>{
   const nextTier=btn.dataset.charaTier||'all';
   myCharaState137.tier=(myCharaState137.tier===nextTier&&nextTier!=='all')?'all':nextTier;
   myCharaState137.page=1;
   host.querySelectorAll('[data-chara-tier]').forEach(b=>{
    const on=b.dataset.charaTier===myCharaState137.tier;
    b.classList.toggle('is-active',on);
    b.setAttribute('aria-pressed',String(on));
   });
   drawGrid();
  };
 });
 host.querySelectorAll('[data-my-chara-submode]').forEach(btn=>{
  btn.onclick=()=>{
   const next=btn.dataset.myCharaSubmode==='penguin'?'penguin':'characters';
   if(next!==myCharaState137.subMode){myCharaState137.subMode=next;paintMyCharactersDOM137(host,data,cacheKey);}
  };
 });
 const pickBtn=$('#pickMyCharacterBtn139'),resetBtn=$('#resetMyCharacterBtn139'),storyTopBtn=$('#openMyCharaStoryBtn139'),levelJumpBtn=$('#jumpMyCharaLevelCalcBtn164');
 if(levelJumpBtn){
  levelJumpBtn.onclick=()=>{
   const hero=selectedPreview||allChars.find(c=>c.equipped)||allChars[0]||{id:0,name:'当前角色',level:1};
   openCharacterCalcFor137(hero);
  };
 }
 if(!window._myCharaLevelKeyBound164){
  window._myCharaLevelKeyBound164=true;
  document.addEventListener('keydown',e=>{
   if(!e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
   if(String(e.key||'').toLowerCase()!=='l')return;
   const ae=document.activeElement;
   if(ae&&(/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)||ae.isContentEditable))return;
   if(typeof tab==='string'&&tab==='versions'&&typeof versionSubTab120==='string'&&versionSubTab120==='characters'){
    const btn=document.getElementById('jumpMyCharaLevelCalcBtn164');
    if(btn){e.preventDefault();btn.click();}
   }
  });
 }
 if(pickBtn){
  pickBtn.onclick=()=>{
   const curSelected=myCharaState137.selectedAvatarId||(allChars[0]?(allChars[0].avatarId||(allChars[0].id===0?'mascot-0':'character-'+allChars[0].id)):'');
   if(typeof openAvatarLibrary==='function'){
    openAvatarLibrary('mychara',{
     selected:curSelected,
     onChoose:async avId=>{
      if(typeof ensureAvatarCatalogue==='function')await ensureAvatarCatalogue().catch(()=>{});
      myCharaState137.selectedAvatarId=avId;
      myCharaState137.selectedOwnerKey=current?.key||'guest';
      paintMyCharactersDOM137(host,data,cacheKey);
     }
    });
   }
  };
 }
 if(resetBtn){
  resetBtn.onclick=()=>{
   myCharaState137.selectedAvatarId='';
   paintMyCharactersDOM137(host,data,cacheKey);
  };
 }
 if(storyTopBtn){
  storyTopBtn.onclick=()=>{
   const hero=selectedPreview||allChars.find(c=>c.equipped)||allChars[0]||null;
   window.openStoryArchive139?.(hero);
  };
 }
 const searchInp=$('#myCharaSearch137'),sortSel=$('#myCharaSort137'),syncBtn=$('#syncMyCharactersBtn137');
 if(searchInp){
  let sTimer=0;
  searchInp.oninput=()=>{
   clearTimeout(sTimer);
   sTimer=setTimeout(()=>{
    myCharaState137.search=searchInp.value;
    myCharaState137.page=1;
    drawGrid();
   },100);
  };
 }
 if(sortSel){
  sortSel.onchange=()=>{
   myCharaState137.sort=sortSel.value;
   myCharaState137.page=1;
   drawGrid();
  };
 }
 if(syncBtn){
  syncBtn.onclick=()=>{
   myCharaState137.cache.delete(cacheKey);
   renderMyCharactersSection137(host,true);
  };
 }
}

window.selectMyCharacterByAvatarId139=async function(avId){
 if(!avId)return;
 if(typeof ensureAvatarCatalogue==='function')await ensureAvatarCatalogue().catch(()=>{});
 myCharaState137.selectedAvatarId=avId;
 myCharaState137.selectedOwnerKey=current?.key||'guest';
 if(typeof versionSubTab120!=='undefined')versionSubTab120='characters';
 goto('versions');
 const btn=document.querySelector('#versionPage [data-ver-subtab="characters"]');
 if(btn&&!btn.classList.contains('gold'))btn.click();
 else renderMyCharactersSection137($('#versionCharacterHost137'),false);
};

window.renderLeaderboardPage107=renderLeaderboardPage107;
window.openSongLeaderboard107=openSongLeaderboard107;
window.alignFullBodyCharacter140=alignFullBodyCharacter140;

window.DeepChuni107={
 detailDeletedBanner:detailDeletedBanner107,
 getDeletedRows:getDeletedRows107,
 parseComboCommand:parseComboCommand107,
 setComboLimit:n=>{const v=Number(n);if(Number.isInteger(v)&&v>=1&&v<=200)comboState107.limit=v;},
 computeComboB50Rows:computeComboB50Rows107,
 isComboActive:isComboActive107,
 comboSummaryLabel:comboSummaryLabel107,
 isOneJusticeAJ:isOneJusticeAJ108,
 resetCombo:resetComboState107,
 openComboPanel:()=>{comboState107.open=true;},
 openMapExplorer:openMapExplorerDialog107,
 renderMapSection:renderMapSection125,
 renderMyCharactersSection:renderMyCharactersSection137,
 setMyCharaSubMode:m=>{myCharaState137.subMode=m==='penguin'?'penguin':'characters';},
 alignFullBodyCharacter:alignFullBodyCharacter140,
 loadMaps:loadMaps107,
 openSongLeaderboard:openSongLeaderboard107,
 saveLeaderboardSettings,
 observeLeaderboardFx:observeLeaderboardFx108
};
})();
