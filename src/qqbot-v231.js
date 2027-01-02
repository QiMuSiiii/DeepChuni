// DeepChuni v231 · QQ Bot `cg` Chart-Trait Reverse Lookup + `传分 / update` Local Score Upload + Stale Override Pruning

const QQ231_GENRE_ALIASES=[
 ['ORIGINAL',['原创','原創','orig','original','本家','中二原创','中二原創']],
 ['東方Project',['东方','東方','touhou','th','车万','車萬','东方project','東方project']],
 ['POPS & ANIME',['p&a','pa','pops','anime','流行','动漫','動漫','流行动漫','流行&动漫','流行&動漫','动画','動畫','二次元','pops&anime']],
 ['niconico',['nico','niconico','术','術','术力口','術力口','v家','vocaloid','术曲','術曲','n站','ボカロ']],
 ['VARIETY',['variety','综艺','綜藝','其他游戏','其他遊戲','游戏','遊戲','其他','杂项','雜項','综合','綜合','other','game']],
 ['イロドリミドリ',['彩绿','彩綠','彩绿团','彩綠團','irodori','irodorimidori','イロドリミドリ','いろどり','杂技','雜技']],
 ['ゲキマイ',['音击','音擊','舞萌','音击舞萌','音擊舞萌','击舞','擊舞','音舞','ゲキマイ','gekimai','街机','街機','激唱','maimai','ongeki','オンゲキ']]
];

const QQ231_GENRE_LOOKUP=(()=>{
 const m=new Map();
 for(const [canon,aliases] of QQ231_GENRE_ALIASES){
  m.set(canon.toLowerCase(),canon);
  for(const a of aliases)m.set(String(a).toLowerCase(),canon);
 }
 return m;
})();

const QQ231_GENRE_DISPLAY={
 'ORIGINAL':'原创',
 '東方Project':'东方',
 'POPS & ANIME':'P&A',
 'niconico':'niconico',
 'VARIETY':'其他游戏',
 'イロドリミドリ':'彩绿',
 'ゲキマイ':'音击舞萌'
};

const QQ231_DIFF_ALIAS={
 '绿':0,'綠':0,'bas':0,'basic':0,'基础':0,'基礎':0,
 '黄':1,'黃':1,'橙':1,'adv':1,'advanced':1,'进阶':1,'進階':1,
 '红':2,'紅':2,'exp':2,'expert':2,'高级':2,'高級':2,
 '紫':3,'mas':3,'master':3,'大师':3,'大師':3,
 '黑':4,'ult':4,'ultima':4,'终极':4,'終極':4,
 '彩':5,'we':5,'worldsend':5,'终末':5,'終末':5
};

const QQ231_DIFF_SHORT=['绿/BAS','黄/ADV','红/EXP','紫/MAS','黑/ULT','彩/WE'];

function qq231CanonicalGenre(raw){
 const s=String(raw||'').trim();
 if(!s)return '';
 const low=s.toLowerCase().replace(/\s+/g,'');
 if(QQ231_GENRE_LOOKUP.has(low))return QQ231_GENRE_LOOKUP.get(low);
 const lowSp=s.toLowerCase().replace(/\s+/g,' ');
 if(QQ231_GENRE_LOOKUP.has(lowSp))return QQ231_GENRE_LOOKUP.get(lowSp);
 if(/原创|原創|original/i.test(s))return 'ORIGINAL';
 if(/东方|東方|touhou/i.test(s))return '東方Project';
 if(/pops|anime|流行|动漫|動漫/i.test(s))return 'POPS & ANIME';
 if(/nico|ボカロ|vocaloid/i.test(s))return 'niconico';
 if(/variety|其他|综艺|綜藝/i.test(s))return 'VARIETY';
 if(/イロドリ|彩绿|彩綠|irodori/i.test(s))return 'イロドリミドリ';
 if(/ゲキマイ|音击|音擊|舞萌|gekimai/i.test(s))return 'ゲキマイ';
 return s;
}

function qq231ChartNotes(chart){
 if(!chart)return null;
 if(Number.isFinite(Number(chart.notes))&&Number(chart.notes)>0)return Math.round(Number(chart.notes));
 if(chart.notes&&typeof chart.notes==='object'){
  const t=Number(chart.notes.total);
  if(Number.isFinite(t)&&t>0)return Math.round(t);
  const sum=['tap','hold','slide','air','flick'].reduce((acc,k)=>acc+(Number(chart.notes[k])||0),0);
  if(sum>0)return Math.round(sum);
 }
 return null;
}

function qq231ParseTraitQuery(rawInput){
 const raw=String(rawInput||'').normalize('NFKC').trim();
 if(!raw)return null;
 // Split by whitespace or explicit '+' between trait tokens (preserve '14+' and 'p&a')
 const rawTokens=raw.split(/\s+/).filter(Boolean);
 if(!rawTokens.length)return null;
 const tokens=[];
 for(const tok of rawTokens){
  // Handle combined Chinese/symbol separators like "2000+原创+紫14" while keeping "14+" intact!
  if(/\+/.test(tok)&&!/^\d{1,2}\+$/.test(tok)&&!/^(?:绿|綠|黄|黃|橙|红|紅|紫|黑|bas|adv|exp|mas|ult)\d{1,2}\+$/i.test(tok)){
   const parts=tok.split('+').filter(Boolean);
   if(parts.length>1){tokens.push(...parts);continue;}
  }
  tokens.push(tok);
 }

 const trait={
  notesMin:null,notesMax:null,notesExact:null,
  genre:null,
  diff:null,
  level:null,
  weStar:null,
  constMin:null,constMax:null,
  bpmMin:null,bpmMax:null,
  region:null,
  page:1,
  featureCount:0
 };
 const bareInts=[];
 const unknown=[];

 for(let i=0;i<tokens.length;i++){
  const t=tokens[i];
  const low=t.toLowerCase();

  // Page token (p2 / page2 / 第2页 / 2页)
  const pm=t.match(/^(?:p|page)(\d{1,3})$/i)||t.match(/^第?(\d{1,3})页$/);
  if(pm){trait.page=Math.max(1,Number(pm[1])||1);continue;}

  // Region flags
  if(/^(?:国服|国库|cn)$/i.test(t)){trait.region='cn';continue;}
  if(/^(?:日服|日库|jp)$/i.test(t)){trait.region='jp';continue;}
  if(/^(?:日服全曲|日服含删除曲|jp_all)$/i.test(t)){trait.region='jp_all';continue;}
  if(/^(?:国服含删除曲|cn_all)$/i.test(t)){trait.region='cn_all';continue;}

  // Explicit BPM: "bpm 200", "bpm200", "200bpm", "bpm 190-210"
  if(low==='bpm'&&tokens[i+1]){
   const bm=tokens[i+1].match(/^(\d{2,3})(?:[-~～](\d{2,3}))?$/);
   if(bm){
    trait.bpmMin=Number(bm[1]);trait.bpmMax=Number(bm[2]||bm[1]);
    trait.featureCount++;i++;continue;
   }
  }
  const bpmInline=t.match(/^bpm[:：=]?(\d{2,3})(?:[-~～](\d{2,3}))?$/i)||t.match(/^(\d{2,3})(?:[-~～](\d{2,3}))?bpm$/i);
  if(bpmInline){
   trait.bpmMin=Number(bpmInline[1]);trait.bpmMax=Number(bpmInline[2]||bpmInline[1]);
   trait.featureCount++;continue;
  }

  // Explicit notes: "物量 2000", "物量2000", "2000物量", "2000键", "2000n", "1950-2050", "2000±20"
  if(/^(?:物量|键数|鍵數|notes?)$/i.test(t)&&tokens[i+1]){
   const nm=tokens[i+1].match(/^(\d{2,4})(?:([-~～])(\d{2,4})|[±](\d{1,3}))?$/);
   if(nm){
    const a=Number(nm[1]);
    if(nm[3]){trait.notesMin=Math.min(a,Number(nm[3]));trait.notesMax=Math.max(a,Number(nm[3]));}
    else if(nm[4]){const d=Number(nm[4]);trait.notesMin=Math.max(1,a-d);trait.notesMax=a+d;}
    else{trait.notesMin=a;trait.notesMax=a;trait.notesExact=a;}
    trait.featureCount++;i++;continue;
   }
  }
  const notesInline=t.match(/^(?:物量|键数|鍵數|notes?)[:：=]?(\d{2,4})(?:([-~～])(\d{2,4})|[±](\d{1,3}))?$/i)
   ||t.match(/^(\d{2,4})(?:([-~～])(\d{2,4})|[±](\d{1,3}))?(?:物量|键|鍵|notes?|n)$/i)
   ||t.match(/^(\d{2,4})[±](\d{1,3})$/);
  if(notesInline){
   const a=Number(notesInline[1]);
   if(notesInline[3]){trait.notesMin=Math.min(a,Number(notesInline[3]));trait.notesMax=Math.max(a,Number(notesInline[3]));}
   else if(notesInline[4]){const d=Number(notesInline[4]);trait.notesMin=Math.max(1,a-d);trait.notesMax=a+d;}
   else if(notesInline[2]&&/^\d+$/.test(notesInline[2])){const d=Number(notesInline[2]);trait.notesMin=Math.max(1,a-d);trait.notesMax=a+d;}
   else{trait.notesMin=a;trait.notesMax=a;trait.notesExact=a;}
   trait.featureCount++;continue;
  }
  const notesRange=t.match(/^(\d{3,4})[-~～](\d{3,4})$/);
  if(notesRange){
   const a=Number(notesRange[1]),b=Number(notesRange[2]);
   if(a>=50&&b>=50&&a<=9999&&b<=9999){
    trait.notesMin=Math.min(a,b);trait.notesMax=Math.max(a,b);
    trait.featureCount++;continue;
   }
  }

  // Decimal constant: "14.8", "定数14.8", "14.5-14.9"
  const constM=t.match(/^(?:定数|ds)?[:：=]?([1-9]\.\d|1[0-6]\.\d)(?:[-~～]([1-9]\.\d|1[0-6]\.\d))?$/i);
  if(constM){
   const a=Number(constM[1]),b=Number(constM[2]||constM[1]);
   if(a>=1&&a<=16.5&&b>=1&&b<=16.5){
    trait.constMin=Math.min(a,b);trait.constMax=Math.max(a,b);
    trait.featureCount++;continue;
   }
  }

  // Genre alias
  const gCanon=QQ231_GENRE_LOOKUP.get(low);
  if(gCanon){
   trait.genre=gCanon;
   trait.featureCount++;continue;
  }

  // Fused diff + level/star: "绿3", "紫14+", "黑15", "mas14+", "彩4星", "we5"
  const fusedM=t.match(/^(绿|綠|黄|黃|橙|红|紅|紫|黑|彩|bas|basic|adv|advanced|exp|expert|mas|master|ult|ultima|we|worldsend|终末|終末)(\d{1,2}\+|[1-9]|1[0-6]|[1-5]星)$/i);
  if(fusedM){
   const dIdx=QQ231_DIFF_ALIAS[fusedM[1].toLowerCase()];
   if(dIdx!=null){
    trait.diff=dIdx;
    const lvRaw=fusedM[2];
    if(dIdx===5){
     const st=Number(lvRaw.replace(/星$/,''));
     if(st>=1&&st<=5)trait.weStar=st;
    }else if(/^(?:[1-9]|1[0-6])\+?$|^7\+$/.test(lvRaw)){
     trait.level=lvRaw;
    }
    trait.featureCount+=2;continue;
   }
  }

  // Standalone difficulty token
  if(Object.prototype.hasOwnProperty.call(QQ231_DIFF_ALIAS,low)){
   trait.diff=QQ231_DIFF_ALIAS[low];
   trait.featureCount++;continue;
  }

  // Explicit level token: "14+", "lv14", "lv14+", "等级14+"
  const lvExplicit=t.match(/^(?:lv\.?|level|等级|等級)?((?:[7-9]|1[0-6])\+)$/i)||t.match(/^(?:lv\.?|level|等级|等級)([1-9]|1[0-6])$/i);
  if(lvExplicit){
   trait.level=lvExplicit[1];
   trait.featureCount++;continue;
  }

  // Bare integer: disambiguate after loop!
  if(/^\d{1,4}$/.test(t)){
   bareInts.push(Number(t));
   continue;
  }

  unknown.push(t);
 }

 // Strict anti-collision rule: ZERO unrecognized words allowed!
 if(unknown.length>0)return null;

 // Resolve bare integers carefully
 for(const n of bareInts){
  if(n>=50&&n<=9999&&trait.notesMin===null){
   trait.notesMin=n;trait.notesMax=n;trait.notesExact=n;
   trait.featureCount++;
  }else if(n>=1&&n<=16&&trait.level===null&&trait.diff!==5){
   trait.level=String(n);
   trait.featureCount++;
  }else if(n>=1&&n<=5&&trait.diff===5&&trait.weStar===null){
   trait.weStar=n;
   trait.featureCount++;
  }else{
   return null;
  }
 }

 // Gate: must have meaningful narrowing traits (never trigger on single bare integer like "1045" or single bare diff like "mas")
 const hasNotes=trait.notesMin!==null;
 const hasBpm=trait.bpmMin!==null;
 const hasConst=trait.constMin!==null;
 const hasGenre=trait.genre!==null;
 const hasLevel=trait.level!==null||trait.weStar!==null;
 const hasDiff=trait.diff!==null;

 // Reject single bare integer (e.g. "cg 1045" -> songId) unless explicit keyword was used (handled by tokens check)
 if(rawTokens.length===1&&bareInts.length===1)return null;
 // Reject single bare difficulty (e.g. "cg mas") or single bare genre without other trait (unless paired)
 const dimCount=[hasNotes,hasBpm,hasConst,hasGenre,hasLevel,hasDiff].filter(Boolean).length;
 if(dimCount===0)return null;
 if(dimCount===1&&(hasDiff||hasGenre||hasLevel)&&!hasNotes&&!hasBpm&&!hasConst)return null;

 return trait;
}

function qq231TraitSummary(trait){
 const parts=[];
 if(trait.notesMin!==null){
  parts.push(trait.notesMin===trait.notesMax?`物量 ${trait.notesMin}`:`物量 ${trait.notesMin}-${trait.notesMax}`);
 }
 if(trait.genre)parts.push(QQ231_GENRE_DISPLAY[trait.genre]||trait.genre);
 if(trait.diff!==null&&trait.level)parts.push(`${QQ231_DIFF_SHORT[trait.diff].split('/')[0]}${trait.level}`);
 else if(trait.diff!==null&&trait.weStar)parts.push(`WE ${trait.weStar}星`);
 else if(trait.diff!==null)parts.push(QQ231_DIFF_SHORT[trait.diff]);
 else if(trait.level)parts.push(`Lv.${trait.level}`);
 if(trait.constMin!==null)parts.push(trait.constMin===trait.constMax?`定数 ${trait.constMin.toFixed(1)}`:`定数 ${trait.constMin.toFixed(1)}-${trait.constMax.toFixed(1)}`);
 if(trait.bpmMin!==null)parts.push(trait.bpmMin===trait.bpmMax?`BPM ${trait.bpmMin}`:`BPM ${trait.bpmMin}-${trait.bpmMax}`);
 return parts.join(' · ');
}

function qq231FindChartsByTraits(songs,trait,notesTolerance=0){
 const hits=[];
 for(const song of songs||[]){
  if(!song||song.disabled)continue;
  if(trait.genre){
   const sg=qq231CanonicalGenre(song.genre);
   if(sg!==trait.genre)continue;
  }
  if(trait.bpmMin!==null){
   const bpm=Number(song.bpm);
   if(!Number.isFinite(bpm)||bpm<trait.bpmMin||bpm>trait.bpmMax)continue;
  }
  const diffs=Array.isArray(song.difficulties)?song.difficulties:[];
  for(const c of diffs){
   const dIdx=Number(c.difficulty??c.level_index);
   if(!Number.isInteger(dIdx)||dIdx<0||dIdx>5)continue;
   if(trait.diff!==null&&dIdx!==trait.diff)continue;
   if(trait.level!==null&&String(c.level||'')!==trait.level)continue;
   if(trait.weStar!==null){
    const starM=String(c.level||'').match(/([1-5])/);
    if(!starM||Number(starM[1])!==trait.weStar)continue;
   }
   const cv=Number(c.level_value??c.constant);
   if(trait.constMin!==null){
    if(!Number.isFinite(cv)||cv+1e-6<trait.constMin||cv-1e-6>trait.constMax)continue;
   }
   const nc=qq231ChartNotes(c);
   if(trait.notesMin!==null){
    if(nc===null)continue;
    if(nc<trait.notesMin-notesTolerance||nc>trait.notesMax+notesTolerance)continue;
   }
   hits.push({
    song,
    songId:Number(song.id),
    title:String(song.title||''),
    genre:QQ231_GENRE_DISPLAY[qq231CanonicalGenre(song.genre)]||String(song.genre||''),
    diff:dIdx,
    level:String(c.level||''),
    constant:Number.isFinite(cv)?cv:0,
    notes:nc,
    bpm:Number(song.bpm)||null
   });
  }
 }
 hits.sort((a,b)=>b.constant-a.constant||(b.notes||0)-(a.notes||0)||a.songId-b.songId||b.diff-a.diff);
 return hits;
}

async function qq231TryTraitSearch(rawInput,songs,env,lookupSpec,defaultRegion,defaultVersion){
 const trait=qq231ParseTraitQuery(rawInput);
 if(!trait)return null;

 let pool=songs;
 let scopeLabel=lookupSpec.note||'国服';
 const jpDefVer=typeof defaultConstantVersion==='function'?defaultConstantVersion('jp'):25500;
 const jpDefLbl=typeof gameVersionLabel==='function'?gameVersionLabel(jpDefVer,'MATE PLUS'):'MATE PLUS';
 if(trait.region&&trait.region!==defaultRegion){
  const ver=trait.region.startsWith('jp')?jpDefVer:defaultVersion;
  const cat=await queryCatalogFor(trait.region,ver,env);
  const allowDel=trait.region.endsWith('_all');
  pool=(cat.songs||[]).filter(s=>!s.disabled&&(allowDel||!s.deleted)&&releaseVisible(s.release_date,'cn'));
  scopeLabel=(trait.region.startsWith('jp')?'日服':'国服')+(allowDel?'(含删曲)':'');
 }

 let hits=qq231FindChartsByTraits(pool,trait,0);
 // If CN has 0 hits and region wasn't explicitly locked to CN, try JP automatically
 if(!hits.length&&!trait.region&&defaultRegion==='cn'){
  const jpCat=await queryCatalogFor('jp',jpDefVer,env);
  const jpPool=(jpCat.songs||[]).filter(s=>!s.disabled&&!s.deleted&&releaseVisible(s.release_date,'jp'));
  const jpHits=qq231FindChartsByTraits(jpPool,trait,0);
  if(jpHits.length){
   hits=jpHits;
   pool=jpPool;
   scopeLabel='日服 · '+jpDefLbl;
   lookupSpec={...lookupSpec,region:'jp',version:jpDefVer,note:'日服 · '+jpDefLbl};
  }
 }

 const label=qq231TraitSummary(trait);
 if(!hits.length){
  if(trait.notesExact!==null){
   const near=qq231FindChartsByTraits(pool,trait,15)
    .sort((a,b)=>Math.abs((a.notes||0)-trait.notesExact)-Math.abs((b.notes||0)-trait.notesExact)||b.constant-a.constant)
    .slice(0,3);
   if(near.length){
    return [
     `未找到精确匹配「${label}」的谱面（${scopeLabel}），以下为物量最接近的参考：`,
     ...near.map((h,i)=>`${i+1}. #${h.songId} ${h.title} [${QQ231_DIFF_SHORT[h.diff].split('/')[0]} ${h.level}${h.constant?'/'+h.constant.toFixed(1):''} · 物量${h.notes} · ${h.genre}]`),
     '发送「cg 编号」或「cg 歌名」查看完整谱面卡。'
    ].join('\n');
   }
  }
  return `未找到匹配「${label}」的谱面（${scopeLabel}）。可放宽条件或加「日服」重试。`;
 }

 // Single unique song match -> render full cg card directly!
 const uniqSongIds=[...new Set(hits.map(h=>h.songId))];
 if(uniqSongIds.length===1){
  const only=hits[0];
  return {single:true,song:only.song,difficulty:hits.length===1&&trait.diff!==null?only.diff:null,lookupSpec};
 }

 // Multi-match paginated compact text list (12 per page)
 const pageSize=12;
 const totalPages=Math.max(1,Math.ceil(hits.length/pageSize));
 const pg=Math.min(totalPages,Math.max(1,trait.page||1));
 const slice=hits.slice((pg-1)*pageSize,pg*pageSize);
 const cleanQ=String(rawInput||'').replace(/\s*(?:p\d+|page\d+|第?\d+页)\s*$/i,'').trim();
 const lines=slice.map((h,i)=>{
  const idx=(pg-1)*pageSize+i+1;
  const dStr=QQ231_DIFF_SHORT[h.diff].split('/')[0];
  const cStr=h.constant>0?`/${h.constant.toFixed(1)}`:'';
  const nStr=h.notes?` · ${h.notes}物量`:'';
  return `${idx}. #${h.songId} ${h.title} [${dStr}${h.level}${cStr}${nStr} · ${h.genre}]`;
 });
 return [
  `🔍 特征反查「${label}」（${scopeLabel} · 共 ${hits.length} 张谱面）`,
  ...lines,
  totalPages>1
   ?`第 ${pg}/${totalPages} 页 · 发送「cg ${cleanQ} p${pg<totalPages?pg+1:1}」翻页，或「cg 编号」看详情`
   :'发送「cg 编号」或「cg 歌名」查看完整谱面总览卡'
 ].join('\n');
}

// ============================================================================
// QQ Bot `传分 / update` & `撤销传分 / undo` (Local _scoreOverrides, Zero Pollution)
// ============================================================================
const QQ231_LAMP_MAP={
 ajc:'alljusticecritical','理论':'alljusticecritical','理论值':'alljusticecritical','理論':'alljusticecritical','理論值':'alljusticecritical',
 aj:'alljustice','全完美':'alljustice','全正义':'alljustice',
 fc:'fullcombo','全连':'fullcombo','全連':'fullcombo',
 clear:null,'通关':null,'通關':null,'无灯':null,'無燈':null,'无':null,nolamp:null
};
// FULL CHAIN words: 金 → fullchain2 (gold), 白金/铂金 → fullchain (platinum). A bare "fch" claims only
// the lowest (gold) tier; raw LXNS ids map to themselves. 虹 FULL CHAIN exists only on JP Mate PLUS
// (not CN / International), so it is not accepted here.
const QQ231_FCH_MAP={
 '白金fch':'fullchain','铂金fch':'fullchain','鉑金fch':'fullchain','白金chain':'fullchain','铂金chain':'fullchain','白金fc':'fullchain','铂金fc':'fullchain',
 '白金':'fullchain','铂金':'fullchain','鉑金':'fullchain',fch2:'fullchain',fc2:'fullchain',fullchain:'fullchain',
 '金fch':'fullchain2','黄金fch':'fullchain2','黃金fch':'fullchain2','金chain':'fullchain2','金fc':'fullchain2',
 fch:'fullchain2',fch1:'fullchain2',fullchain2:'fullchain2',
 '无fch':null,'無fch':null,nofch:null
};
const QQ231_FORCE_SET=new Set(['覆盖','覆蓋','强制','強制','force','-f']);
const QQ231_LAMP_RANK={'':0,fullcombo:1,alljustice:2,alljusticecritical:3};
const QQ231_FCH_RANK={'':0,...Object.fromEntries(FULL_CHAIN_ORDER.map(v=>[v,chainRank(v)]))};
const QQ231_UPLOAD_RL=new Map();

function qq231CheckUploadRate(userId){
 const now=Date.now(),win=3600_000;
 const arr=(QQ231_UPLOAD_RL.get(userId)||[]).filter(t=>now-t<win);
 if(arr.length>=30)return false;
 arr.push(now);
 QQ231_UPLOAD_RL.set(userId,arr);
 if(QQ231_UPLOAD_RL.size>400){
  for(const [k,v] of QQ231_UPLOAD_RL){if(!v.some(t=>now-t<win))QQ231_UPLOAD_RL.delete(k);}
 }
 return true;
}

function qq231ParseUploadInput(rawInput,isUndo=false){
 const raw=String(rawInput||'').normalize('NFKC').trim();
 if(!raw)return {ok:false,error:isUndo?'用法：撤销传分 <歌名/编号> [难度]\n示例：撤销传分 祈 mas':'用法：传分 <歌名/编号> [难度] <分数> [fc/aj/ajc] [金fch/白金fch] [覆盖]\n示例：传分 祈 mas 1010000 ajc 白金fch ｜ update 混沌 mas 1000000 fc'};
 const toks=raw.split(/\s+/).filter(Boolean);
 let force=false,hasLamp=false,lamp=null,hasFch=false,fch=null,score=null,diff=null;
 let end=toks.length;

 // Parse right-to-left so numeric song titles on the left stay untouched
 while(end>1){
  const tok=toks[end-1];
  const low=tok.toLowerCase();
  if(!isUndo&&QQ231_FORCE_SET.has(low)){force=true;end--;continue;}
  if(!isUndo&&Object.prototype.hasOwnProperty.call(QQ231_FCH_MAP,low)){
   hasFch=true;fch=QQ231_FCH_MAP[low];end--;continue;
  }
  if(!isUndo&&Object.prototype.hasOwnProperty.call(QQ231_LAMP_MAP,low)){
   hasLamp=true;lamp=QQ231_LAMP_MAP[low];end--;continue;
  }
  if(!isUndo&&score===null&&/^[\d,]+$/.test(tok)){
   const num=Number(tok.replace(/,/g,''));
   if(Number.isInteger(num)&&num>=0&&num<=1010000){score=num;end--;continue;}
   if(Number.isFinite(num)&&num>1010000)return {ok:false,error:'分数不能超过 1,010,000，请核对输入。'};
  }
  if(diff===null&&Object.prototype.hasOwnProperty.call(QQ231_DIFF_ALIAS,low)){
   diff=QQ231_DIFF_ALIAS[low];end--;continue;
  }
  break;
 }

 const songQuery=toks.slice(0,end).join(' ').trim();
 if(!songQuery)return {ok:false,error:'请填写曲名或曲目编号。'};

 if(isUndo)return {ok:true,songQuery,diff};

 if(score===null){
  if(hasLamp&&lamp==='alljusticecritical'){score=1010000;}
  else return {ok:false,error:'请填写整数分数（0–1,010,000），例如：传分 祈 mas 1009500 aj'};
 }
 if(score===1010000){lamp='alljusticecritical';hasLamp=true;}
 else if(lamp==='alljusticecritical'){return {ok:false,error:'AJC（理论值）分数必须为 1,010,000。'};}
 if(lamp==='alljustice'&&score<1000000)return {ok:false,error:'AJ 分数不能低于 1,000,000。'};
 if(lamp==='fullcombo'&&score<500000)return {ok:false,error:'FC 分数不能低于 500,000。'};

 return {ok:true,songQuery,diff,score,hasLamp,lamp,hasFch,fch,force};
}

function qq231FmtLampFch(score,lamp,fch){
 const rk=typeof RANKS!=='undefined'?(RANKS.find(x=>score>=x[1])?.[2]||''):'';
 const tags=[];
 if(rk)tags.push(rk);
 if(lamp==='alljusticecritical')tags.push('AJC');
 else if(lamp==='alljustice')tags.push('AJ');
 else if(lamp==='fullcombo')tags.push('FC');
 if(fch==='fullchain')tags.push('白金FCH');
 else if(fch==='fullchain2')tags.push('金FCH');
 return tags.length?`(${tags.join(' · ')})`:'';
}

function pruneStaleScoreOverrides231(preferencesJson,incomingScores){
 let pref={};
 try{pref=typeof preferencesJson==='string'?JSON.parse(preferencesJson||'{}'):(preferencesJson||{});}catch{return null;}
 pref=normalizeStoredOpLocks(pref);
 const ovs=pref._scoreOverrides;
 if(!ovs||typeof ovs!=='object'||!Object.keys(ovs).length)return null;
 const byKey=new Map();
 for(const s of incomingScores||[]){
  if(!s)continue;
  const k=`${Number(s.id)}:${Number(s.level_index)}`;
  const prev=byKey.get(k);
  if(!prev||Number(s.score||0)>Number(prev.score||0))byKey.set(k,s);
 }
 let changed=false;
 const nextOvs={...ovs};
 for(const [k,ov] of Object.entries(ovs)){
  if(!ov||ov.deleted)continue;
  const up=byKey.get(k);
  if(!up)continue;
  const upScore=Number(up.score||0),ovScore=Number(ov.score||0);
  const upLamp=QQ231_LAMP_RANK[up.full_combo||'']||0,ovLamp=QQ231_LAMP_RANK[ov.full_combo||'']||0;
  const upFch=QQ231_FCH_RANK[up.full_chain||'']||0,ovFch=QQ231_FCH_RANK[ov.full_chain||'']||0;
  // Website corrections carry `base` (synced score at edit time): only prune once upstream moved past it.
  const upstreamMoved=ov.base==null||upScore>Number(ov.base);
  if(upstreamMoved&&(upScore>ovScore||(upScore===ovScore&&upLamp>=ovLamp&&upFch>=ovFch))){
   delete nextOvs[k];
   changed=true;
  }
 }
 if(!changed)return null;
 return JSON.stringify({...pref,_scoreOverrides:nextOvs,_scoreRevision:(Number(pref._scoreRevision)||0)+1});
}

async function qq231HandleScoreUpload(env,event,input,isUndo=false,ctx=null){
 const parsed=qq231ParseUploadInput(input,isUndo);
 if(!parsed.ok)return parsed.error;

 // 1. Resolve bound user
 const ids=await qq132Identities(event);
 const link=await qq154LookupLink(env.DB,ids);
 const entry=env.QQ_BOT_LINKS==='1'?qq132Origin(env)+'/qq-bot':'DeepChuni 页脚的「QQ 机器人绑定」';
 if(!link?.user_id)return '你还没有绑定 DeepChuni 账号。打开 '+entry+' 一键复制绑定码并发送「绑定 <8位码>」即可一步绑定。';
 const user=await env.DB.prepare('SELECT id,username,display_name,active_source_id,preferences_json FROM users WHERE id=?').bind(link.user_id).first();
 if(!user)return '未找到对应的 DeepChuni 账号，请重新绑定。';
 if(!qq231CheckUploadRate(user.id))return '⚠️ 传分操作过于频繁（每小时上限 30 次），请稍后再试。';

 // 2. Resolve song across CN -> JP -> Deleted
 const index=await songAliases132(env);
 const cnCat=await queryCatalogFor('cn',24527,env);
 const cnSongs=(cnCat.songs||[]).filter(s=>!s.disabled&&!s.deleted&&releaseVisible(s.release_date,'cn'));
 let found=qq132Search(cnSongs,parsed.songQuery,index);
 let catSongs=cnSongs,verUsed=24527,regionUsed='cn';
 const jpUpVer=typeof defaultConstantVersion==='function'?defaultConstantVersion('jp'):25500;
 if(!found.length||!qq132ExactMatch(found[0],parsed.songQuery,index)){
  const jpCat=await queryCatalogFor('jp',jpUpVer,env);
  const jpSongs=(jpCat.songs||[]).filter(s=>!s.disabled&&!s.deleted&&releaseVisible(s.release_date,'jp'));
  const jpHits=qq132Search(jpSongs,parsed.songQuery,index);
  if(jpHits.length&&(!found.length||qq132ExactMatch(jpHits[0],parsed.songQuery,index))){
   found=jpHits;catSongs=jpSongs;verUsed=jpUpVer;regionUsed='jp';
  }
 }
 if(!found.length){
  const delCat=await queryCatalogFor('jp_all',jpUpVer,env).catch(()=>null);
  const delSongs=[...(delCat?.deletedSongs||[]),...(delCat?.songs||[]).filter(x=>x.deleted)].filter(s=>s&&!s.disabled);
  const delHits=qq132Search(delSongs,parsed.songQuery,index);
  if(delHits.length){found=delHits;catSongs=delSongs;verUsed=jpUpVer;regionUsed='jp_all';}
 }
 if(!found.length)return `找不到曲目「${parsed.songQuery}」，请尝试曲名、别名或曲目编号。`;
 if(found.length>1&&!qq132ExactMatch(found[0],parsed.songQuery,index)){
  return [
   `「${parsed.songQuery}」命中多首曲目，请用更精确的曲名或编号重新传分：`,
   ...found.slice(0,6).map((s,i)=>`${i+1}. #${s.id} ${s.title}`)
  ].join('\n');
 }
 const song=found[0];
 const songDiffs=Array.isArray(song.difficulties)?song.difficulties:[];
 let dIdx=parsed.diff;
 if(dIdx===null){
  const hasMas=songDiffs.some(c=>Number(c.difficulty??c.level_index)===3);
  const hasWe=songDiffs.some(c=>Number(c.difficulty??c.level_index)===5);
  dIdx=hasMas?3:(hasWe?5:Number(songDiffs[songDiffs.length-1]?.difficulty??3));
 }
 const chartObj=songDiffs.find(c=>Number(c.difficulty??c.level_index)===dIdx);
 if(!chartObj)return `「${song.title}」没有 ${QQ132_DIFFS[dIdx]||dIdx} 难度谱面。`;

 // 3. Load active source (or auto-create manual source if none bound)
 const userPrefs=(()=>{try{return JSON.parse(user.preferences_json||'{}');}catch{return {};}})();
 const bound=await qq157ListUserSources(env.DB,user.id,user.active_source_id),prefSrcId=personalSourceChoice(userPrefs,bound,user.active_source_id).sourceId||user.active_source_id||null;
 let source=null;
 if(prefSrcId){
  source=await env.DB.prepare('SELECT id,user_id,provider,mode,friend_code,payload,preferences,credentials,synced_at FROM sources WHERE id=? AND user_id=?').bind(prefSrcId,user.id).first();
 }
 if(!source){
  source=await env.DB.prepare("SELECT id,user_id,provider,mode,friend_code,payload,preferences,credentials,synced_at FROM sources WHERE user_id=? ORDER BY CASE WHEN provider='manual' THEN 1 ELSE 0 END, synced_at DESC LIMIT 1").bind(user.id).first();
 }
 // Without a source the score is kept like one entered on the website, and counts once a server is bound.
 const loose=!source||source.provider==='manual';
 if(loose){
  // Those from before that were held where the website does not look.
  const {results:old}=await env.DB.prepare("SELECT id,provider,preferences FROM sources WHERE user_id=? AND provider='manual' AND json_type(preferences,'$._scoreOverrides')='object'").bind(user.id).all();
  for(const row of old)await env.DB.batch([...await manualScoresOfSource(user,row,env),env.DB.prepare("UPDATE sources SET preferences=json_remove(preferences,'$._scoreOverrides') WHERE id=? AND user_id=? AND preferences=?").bind(row.id,user.id,row.preferences)]);
  source={id:'',provider:'manual',payload:'{}',preferences:'{}'};
 }
 const [chartId,chartLevel]=[Number(song.id),dIdx],enteredHere=async()=>{
  const {results}=await env.DB.prepare("SELECT h.key,h.value FROM sources,json_each(payload,'$.records') h WHERE user_id=? AND provider='manual' AND friend_code='manual'").bind(user.id).all();
  return results.filter(r=>r.key.split(':').slice(0,2).join(':')===chartId+':'+chartLevel).map(({key,value})=>({...JSON.parse(value),key,server:key.split(':')[2]||'',text:value})).filter(r=>!r.deleted);
 };
 // One chart at a time, so that two messages at once do not undo each other.
 const keepScore=async(key,record)=>{
  if(loose){await saveManualScores(user,{[key]:{...record,id:chartId,level_index:chartLevel,manual:true}},env);return true;}
  const at='$._scoreOverrides."'+key+'"',held="COALESCE(NULLIF(preferences,''),'{}')",rev=`'$._scoreRevision',COALESCE(json_extract(${held},'$._scoreRevision'),0)+1`;
  const done=await (record
   ?env.DB.prepare(`UPDATE sources SET preferences=json_set(CASE WHEN json_type(${held},'$._scoreOverrides')='object' THEN preferences ELSE json_set(${held},'$._scoreOverrides',json('{}')) END,?,json(?),${rev}) WHERE id=? AND user_id=?`).bind(at,JSON.stringify(record),source.id,user.id)
   :env.DB.prepare(`UPDATE sources SET preferences=json_set(json_remove(${held},?),${rev}) WHERE id=? AND user_id=?`).bind(at,source.id,user.id)).run();
  return done.meta.changes>0;
 };
 const GONE='⚠️ 数据源刚刚有变化，这次没有生效，请重新发送。';

 const rawPayload=(()=>{try{return JSON.parse(source.payload||'{}');}catch{return {};}})();
 const pref=sourcePreferenceData(source);
 const prevOvs={...(pref._scoreOverrides||{})};
 const key=`${song.id}:${dIdx}`;
 if(loose)for(const r of await manualScoresFor(user,env))if(!r.server)prevOvs[r.id+':'+r.level_index]=r;

 const baseScores=Array.isArray(rawPayload.scores)?rawPayload.scores:[];
 const mergedBefore=applyScoreOverrides(baseScores,prevOvs);
 // What the home page shows, so that the receipt says what it will show next.
 const chartIn=scores=>scores.find(r=>Number(r.id)===Number(song.id)&&Number(r.level_index)===dIdx)||null;
 const before=loose?null:await homeProfile(env,user.id),existing=chartIn(before?before.data.scores:mergedBefore);

 if(isUndo){
  const own=!loose&&Object.hasOwn(prevOvs,key);
  if(own&&!await keepScore(key,null))return GONE;
  // Or it was sent while another source, or none, was bound. Only one is taken back, and only as it was read.
  const server=loose?'':sourceServer({...source,jsonCatalog:rawPayload.jsonCatalog||rawPayload.meta?.jsonCatalog})||'',mine=(await enteredHere()).filter(r=>r.bot).sort((x,y)=>(y.updated_at||0)-(x.updated_at||0));
  const moved=loose?mine[0]:mine.find(r=>r.server===server)||(own?null:mine.find(r=>!r.server));
  if(!own&&!moved)return `「${song.title}」[${QQ132_DIFFS[dIdx]}] 当前没有本地手动传分覆盖记录。`;
  if(moved){
   const at='$.records."'+moved.key+'"',gone=await env.DB.prepare("UPDATE sources SET payload=json_set(payload,?1,json(?2)) WHERE user_id=?3 AND provider='manual' AND friend_code='manual' AND json_extract(payload,?1) IS ?4").bind(at,JSON.stringify({deleted:true,updated_at:moved.updated_at||0}),user.id,moved.text).run();
   if(!own&&!gone.meta.changes)return GONE;
  }
  const left=chartIn(loose?baseScores:(await homeProfile(env,user.id))?.data.scores||[]);
  return left
   ?`↩️ 已撤销「${song.title}」[${QQ132_DIFFS[dIdx]}] 的本地传分，${left.manual||left.entered?'现在是手动成绩':'已还原为同步成绩'}：${Number(left.score).toLocaleString()} ${qq231FmtLampFch(left.score,left.full_combo,left.full_chain)}`
   :`↩️ 已清除「${song.title}」[${QQ132_DIFFS[dIdx]}] 的本地传分记录（原无上游成绩）。`;
 }

 // Validate score & lamp via shared validateScoreCorrection
 const noteCount=qq231ChartNotes(chartObj);
 const nextLamp=parsed.hasLamp?parsed.lamp:(existing&&parsed.score===Number(existing.score)?existing.full_combo:null);
 const nextFch=parsed.hasFch?parsed.fch:(existing&&parsed.score===Number(existing.score)?existing.full_chain:null);
 let validated;
 try{
  validated=validateScoreCorrection({score:parsed.score,full_combo:nextLamp,full_chain:nextFch},noteCount);
 }catch(err){
  return '⚠️ 传分校验未通过：'+(err?.message||'分数或达成标记不合法');
 }

 // Anti-downgrade guard unless `覆盖` / `force`
 if(existing&&!parsed.force){
  const oldSc=Number(existing.score||0);
  const oldL=QQ231_LAMP_RANK[existing.full_combo||'']||0,newL=QQ231_LAMP_RANK[validated.full_combo||'']||0;
  const oldF=QQ231_FCH_RANK[existing.full_chain||'']||0,newF=QQ231_FCH_RANK[validated.full_chain||'']||0;
  if(validated.score<oldSc||(validated.score===oldSc&&newL<oldL)||(validated.score===oldSc&&newL===oldL&&newF<oldF)){
   return `⚠️ 目标分数低于当前记录（当前 ${oldSc.toLocaleString()} ${qq231FmtLampFch(oldSc,existing.full_combo,existing.full_chain)}，本次 ${validated.score.toLocaleString()}）。如需强制覆盖，请在末尾加上「覆盖」。`;
  }
 }

 const server=sourceServer({...source,jsonCatalog:rawPayload.jsonCatalog||rawPayload.meta?.jsonCatalog});
 const nextOvs={...prevOvs,[key]:{...validated,bot:true,...server?{server}:{}}};
 if(!await keepScore(key,nextOvs[key]))return GONE;
 if(!loose)await qqCountEntered(env,user.id,server);

 // By the region and constants of the home page. A song it does not have still has a Rating of its own.
 const after=loose?null:await homeProfile(env,user.id),now=(after?chartIn(after.data.scores):null)||nextOvs[key];
 const oldScore=existing?Number(existing.score||0):0;
 let chartConst=Number(chartObj.level_value??chartObj.constant),b50Line='';
 try{
  const site=after?.site,region=site?.base||(regionUsed==='cn'?'cn':'jp'),version=qqSiteVersion(site,region),scope=ratingScope(region,version);
  const charts=qq132Charts((await queryCatalogFor(region,version,env)).songs||[],false),own=charts.find(c=>c.id===chartId&&c.level_index===chartLevel);
  if(Number.isFinite(own?.constant)){chartConst=own.constant;verUsed=version;}
  const of=player=>qq199ComputePlayerMetrics(qq132PlayerRows(charts,player,scope.version),scope).rating;
  const loosely=scores=>({data:{scores},pref:{},overridesApplied:true}),mOld=of(before||loosely(mergedBefore)),mNew=of(after||loosely(applyScoreOverrides(baseScores,nextOvs))),bd=mNew-mOld;
  if(Number.isFinite(bd))b50Line=` ｜ B50：${fixed(mOld)} → ${fixed(mNew)} (${bd>=0?'+':''}${fixed(bd)})`;
 }catch{}
 const oldRt=Number.isFinite(chartConst)&&existing?rating(chartConst,oldScore,verUsed):0;
 const newRt=Number.isFinite(chartConst)?rating(chartConst,Number(now.score),verUsed):0;
 const rtDiff=Number.isFinite(newRt)&&Number.isFinite(oldRt)?(newRt-oldRt):0;

 // Auto-reconcile pending Todos
 let doneTodos=[];
 try{doneTodos=await reconcileTodosAfterSync(user,[now],env);}catch{}

 // Hook Annual Ledger (non-blocking)
 if(typeof annual231RecordScorePush==='function'){
  const job=annual231RecordScorePush(env,user.id,{
   provider:'manual',songId:song.id,diff:dIdx,oldScore,newScore:validated.score,
   rtDelta100:Math.round(rtDiff*100),todosDone:doneTodos.length
  }).catch(()=>{});
  if(ctx&&typeof ctx.waitUntil==='function')ctx.waitUntil(job);
 }

 const diffTag=`${QQ132_DIFFS[dIdx]||'MAS'}${chartObj.level?' '+chartObj.level:''}${Number.isFinite(chartConst)?' · '+chartConst.toFixed(1):''}`;
 const oldText=existing?`${oldScore.toLocaleString()} ${qq231FmtLampFch(oldScore,existing.full_combo,existing.full_chain)}`.trim():'未游玩';
 const textOf=r=>`${Number(r.score).toLocaleString()} ${qq231FmtLampFch(r.score,r.full_combo,r.full_chain)}`.trim(),newText=textOf(now);
 const kept=['score','full_combo','full_chain'].some(k=>(now[k]||null)!==(validated[k]||null));
 const lines=[
  `✅ 已记录「${song.title}」[${diffTag}]`,
  `分数：${oldText} → ${newText}`
 ];
 if(Number.isFinite(chartConst)){
  lines.push(`单曲 RT：${fixed(oldRt)} → ${fixed(newRt)} (${rtDiff>=0?'+':''}${fixed(rtDiff)})${b50Line}`);
 }
 if(kept)lines.push(after?.choice.sourceIds.includes('manual')?`这次的 ${textOf(validated)} 已保存，首页仍采用更高的成绩`:`这次的 ${textOf(validated)} 已保存，但首页没有计入手动成绩，可以在网站的「合并设置」里勾选`);
 if(doneTodos.length)lines.push(`🎯 已自动完成 ${doneTodos.length} 条待打清单目标`);
 lines.push('ⓘ 已写入 DeepChuni 个人存档（本地覆盖，不计入全站榜/样本；下次同步高于此分自动覆盖，发「撤销传分 歌名 难度」可还原）');
 return lines.join('\n');
}
