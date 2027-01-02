// CSV import accepts both chart bests and play-history exports.
const CSV_COMBOS=['fullcombo','alljustice','alljusticecritical'];
// LXNS names: fullchain2 is gold; fullchain is the stronger platinum chain (see FULL_CHAIN_ORDER).
const CSV_CHAINS=FULL_CHAIN_ORDER;
const MAX_SCORE_CSV_BYTES=12_000_000;

function mergeImportedRecord(previous,item){
 const best=item.score>previous.score?item:previous;
 const full_combo=CSV_COMBOS[Math.max(CSV_COMBOS.indexOf(previous.full_combo),CSV_COMBOS.indexOf(item.full_combo))]||null;
 const full_chain=CSV_CHAINS[Math.max(CSV_CHAINS.indexOf(previous.full_chain),CSV_CHAINS.indexOf(item.full_chain))]||null;
 const song_name=best.song_name||previous.song_name||item.song_name;
 const level=best.level||previous.level||item.level;
 const kanji=best.kanji||previous.kanji||item.kanji;
 const star=best.star??previous.star??item.star;
 return {...best,full_combo,full_chain,...song_name?{song_name}:{},...level?{level}:{},...kanji?{kanji}:{},...(star!=null?{star}:{})};
}

function readScoreCSV(text){
 if(typeof text!=='string'||text.length>MAX_SCORE_CSV_BYTES)throw Error('CSV 文件不能超过 12 MB');
 text=text.replace(/^\uFEFF/,'');
 const table=[];
 let row=[],cell='',quoted=false,after=false,line=1,rowLine=1;
 const pushRow=()=>{row.push(cell);if(row.some(v=>v.trim()))table.push({line:rowLine,cells:row});row=[];cell='';after=false;};
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(quoted){
   if(c==='"'){
    if(text[i+1]==='"'){cell+='"';i++;}else{quoted=false;after=true;}
   }else if(c==='\r'||c==='\n'){
    if(c==='\r'&&text[i+1]==='\n')i++;
    cell+='\n';line++;
   }else cell+=c;
   continue;
  }
  if(after&&c!==','&&c!=='\r'&&c!=='\n'&&!/\s/.test(c))throw Error('第 '+line+' 行 CSV 引号格式有误');
  if(c==='"'&&!cell.trim()&&!after){cell='';quoted=true;}
  else if(c===','){row.push(cell);cell='';after=false;}
  else if(c==='\n'||c==='\r'){
   if(c==='\r'&&text[i+1]==='\n')i++;
   pushRow();rowLine=++line;
  }else if(!after)cell+=c;
 }
 if(quoted)throw Error('第 '+rowLine+' 行 CSV 引号未闭合');
 if(cell||row.length)pushRow();
 if(table.length<2)throw Error('CSV 没有成绩记录');
 const headers=table.shift().cells.map(x=>x.trim().toLowerCase().replace(/\s+/g,'_'));
 return {headers,table};
}

function parseScoreCSV(text){return parseIdScoreCSV(readScoreCSV(text));}
function parseIdScoreCSV({headers,table}){
 const index=(names)=>headers.findIndex(h=>names.includes(h));
 const id=index(['曲目id','song_id','id','music_id']),title=index(['曲名','song_name','title']),diff=index(['难度','difficulty','level_index']),score=index(['分数','score']),combo=index(['fc/aj','full_combo','combo']),chain=index(['full_chain','chain']),levelCol=index(['等级','level','we等级']),kanjiCol=index(['属性','kanji','we_kanji','汉字']),starCol=index(['星级','star','we_star']);
 if(id<0||diff<0||score<0)throw Error('缺少列：曲目ID、难度、分数（或 id、level_index、score）');
 const diffMap={basic:0,bas:0,advanced:1,adv:1,expert:2,exp:2,master:3,mas:3,ultima:4,ult:4,worldsend:5,we:5,绿:0,黄:1,红:2,紫:3,黑:4};
 const lamps={fc:'fullcombo',fullcombo:'fullcombo',aj:'alljustice',alljustice:'alljustice',ajc:'alljusticecritical',alljusticecritical:'alljusticecritical'};
 const chains={fc:'fullchain',fullchain:'fullchain',fh:'fullchain2',fullchain2:'fullchain2',fullchainrainbow:'fullchainrainbow'};
 const records=new Map(),typed=headers.indexOf('manual');let skipped=0,merged=0;
 for(const {line:rowNum,cells:r} of table){
  if(r.length<=Math.max(id,diff,score))throw Error('第 '+rowNum+' 行缺少曲目ID、难度或分数');
  const raw=(r[score]||'').trim();
  if(!raw||raw==='未游玩'||raw==='未取得分数'){skipped++;continue;}
  const sid=r[id].trim(),difficulty=r[diff].trim().toLowerCase(),alias=difficulty.replace(/[\s'’_-]/g,''),value=raw.replace(/,/g,'');
  const d=/^[0-5]$/.test(difficulty)?Number(difficulty):Object.hasOwn(diffMap,alias)?diffMap[alias]:undefined;
  if(!/^\d+$/.test(sid)||!Number.isSafeInteger(Number(sid))||Number(sid)<0||d===undefined||!/^\d+$|^\d{1,3}(,\d{3})+$/.test(raw)||Number(value)>1010000)throw Error('第 '+rowNum+' 行曲目ID、难度或分数无效');
  const mark=(r[combo]||'').trim().toLowerCase().replace(/[\s_-]/g,''),ch=(r[chain]||'').trim().toLowerCase().replace(/[\s_-]/g,'');
  if(mark&&!Object.hasOwn(lamps,mark))throw Error('第 '+rowNum+' 行 FC/AJ 标记无法识别');
  if(ch&&!Object.hasOwn(chains,ch))throw Error('第 '+rowNum+' 行 FULL CHAIN 标记无法识别');
  const item={id:Number(sid),level_index:d,score:Number(value),full_combo:Number(value)===1010000?'alljusticecritical':lamps[mark]||null,full_chain:chains[ch]||null};
  if(typed>=0&&(r[typed]||'').trim()==='1')item.entered=true;
  const name=(r[title]||'').trim().slice(0,160);
  if(name)item.song_name=name;
  if(d===5){
   const rawLv=levelCol>=0?(r[levelCol]||'').trim().slice(0,24):'',rawKanji=kanjiCol>=0?(r[kanjiCol]||'').trim().slice(0,8):'',rawStar=starCol>=0?(r[starCol]||'').trim():'';
   if(rawLv||rawKanji||rawStar){
    const parsed=typeof parseWELevelMeta142==='function'?parseWELevelMeta142(rawLv,rawKanji,rawStar):{kanji:rawKanji||null,star:Number.isInteger(Number(rawStar))&&Number(rawStar)>=1&&Number(rawStar)<=5?Number(rawStar):null,level:rawLv||(rawKanji?rawKanji:'WE')};
    if(parsed.level)item.level=parsed.level;
    if(parsed.kanji)item.kanji=parsed.kanji;
    if(parsed.star!=null)item.star=parsed.star;
   }
  }
  const k=item.id+':'+d,previous=records.get(k);
  if(previous){
   merged++;
   records.set(k,mergeImportedRecord(previous,item));
  }else records.set(k,item);
  if(records.size>20000)throw Error('合并后的谱面超过 20000 张');
 }
 if(!records.size)throw Error('没有可导入的有效成绩');
 return {scores:[...records.values()],skipped,merged};
}

function isFishScoreCSV({headers}){
 return ['乐曲名','难度','定数','分数'].every(h=>headers.includes(h))&&!['曲目id','song_id','id','music_id'].some(h=>headers.includes(h));
}

function unescapeChunilibHtml152(s){
 return String(s??'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#0*39;/g,"'");
}
function normChunilibTitle152(s){
 return unescapeChunilibHtml152(s).normalize('NFKC').toLowerCase().replace(/[〜～~]/g,'~').replace(/[’‘`]/g,"'").replace(/[”“]/g,'"').replace(/[‐‑‒–—―−]/g,'-').trim().replace(/\s+/g,' ');
}
function looseChunilibTitle152(s){
 return normChunilibTitle152(s).replace(/[\s\-_!?:;.,'"()[\]【】~・/＋+&☆★♡♥♪]+/g,'');
}
function parseChunilibDiff152(raw){
 const s=String(raw??'').trim().toLowerCase(),a=s.replace(/[\s'’_-]/g,'');
 if(/^[0-5]$/.test(s))return Number(s);
 const m={basic:0,bas:0,advanced:1,adv:1,expert:2,exp:2,master:3,mas:3,ultima:4,ult:4,worldsend:5,we:5,绿:0,黄:1,红:2,紫:3,黑:4};
 return Object.hasOwn(m,a)?m[a]:undefined;
}
function parseChunilibCombo152(raw){
 const m=String(raw??'').trim().toLowerCase().replace(/[\s_-]/g,'');
 const lamps={fc:'fullcombo',fullcombo:'fullcombo',aj:'alljustice',alljustice:'alljustice',ajc:'alljusticecritical',alljusticecritical:'alljusticecritical'};
 return Object.hasOwn(lamps,m)?lamps[m]:null;
}
function deduceChunilibComboFromOp152(score,constant,rawOp){
 if(score===1010000)return 'alljusticecritical';
 if(!Number.isInteger(score)||score<975000||!Number.isFinite(constant)||constant<=0)return null;
 const opNum=Number(String(rawOp??'').replace(/,/g,'').trim());
 if(!Number.isFinite(opNum)||opNum<=0)return null;
 // chuni-tools export-csv.js stores integer op = 5 * (o + t) where t = {AJ:2000, FC:1000, "":0} (real OP * 10000).
 // Some exports format op in decimal (e.g. 88.2500 -> * 10000).
 const opInt=opNum<1000?Math.round(opNum*10000):Math.round(opNum);
 const n=Math.floor(constant*10000);
 let rawR;
 if(score>=1007500)rawR=n+20000+3*(score-1007500);
 else if(score>=1005000)rawR=n+15000+2*(score-1005000);
 else if(score>=1000000)rawR=n+10000+(score-1000000);
 else rawR=n+Math.floor(0.4*(score-975000));
 const baseO=10*Math.floor(rawR/10);
 const baseNone=5*baseO;
 if(Math.abs(opInt-(baseNone+10000))<=25)return 'alljustice';
 if(Math.abs(opInt-(baseNone+5000))<=25)return 'fullcombo';
 return null;
}
function isChunilibCSV({headers}){
 const hasTitle=['title','song_name','music_title','song','曲名'].some(h=>headers.includes(h));
 const hasDiff=['difficulty','diff','level_index','难度','難度'].some(h=>headers.includes(h));
 const hasScore=['score','highscore','high_score','分数','分數'].some(h=>headers.includes(h));
 const hasStdId=['曲目id','song_id','id','music_id'].some(h=>headers.includes(h));
 if(headers.includes('曲目id')||(hasStdId&&(headers.includes('fc/aj')||headers.includes('full_chain'))))return false;
 const hasClHint=['const','constant','chart_const','op','overpower','over_power','rating','clear','idx'].some(h=>headers.includes(h));
 return hasTitle&&hasDiff&&hasScore&&(!hasStdId||hasClHint)&&!isFishScoreCSV({headers});
}
function parseChunilibCSV({headers,table},catalogSongs=[]){
 const idxOf=names=>headers.findIndex(h=>names.includes(h));
 const titleCol=idxOf(['title','song_name','music_title','song','曲名']);
 const diffCol=idxOf(['difficulty','diff','level_index','难度','難度']);
 const scoreCol=idxOf(['score','highscore','high_score','分数','分數']);
 const constCol=idxOf(['const','constant','chart_const','ds','定数','定數']);
 const opCol=idxOf(['op','overpower','over_power']);
 const clearCol=idxOf(['clear','lamp','combo','fc','full_combo','fc/aj']);
 const chainCol=idxOf(['full_chain','chain']);
 const idxCol=idxOf(['idx','music_id','song_id','id']);
 if(titleCol<0||diffCol<0||scoreCol<0)throw Error('CHUNILIB CSV 缺少必要列：title、difficulty、score');
 const byId=new Map(),byTitle=new Map(),byLoose=new Map();
 const add=(m,k,v)=>{if(!k)return;if(!m.has(k))m.set(k,[]);m.get(k).push(v);};
 for(const song of catalogSongs){
  const sid=Number(song.id);
  if(!Number.isSafeInteger(sid)||sid<0)continue;
  if(!byId.has(sid))byId.set(sid,song);
  add(byTitle,normChunilibTitle152(song.title),song);
  add(byLoose,looseChunilibTitle152(song.title),song);
 }
 const chains={fc:'fullchain',fullchain:'fullchain',fh:'fullchain2',fullchain2:'fullchain2',fullchainrainbow:'fullchainrainbow','1':'fullchain','2':'fullchain2','3':'fullchainrainbow'};
 const records=new Map(),unmatched=[];
 let skipped=0,merged=0;
 const pickSong=(rawTitle,rawIdx,diff,rowConst)=>{
  const norm=normChunilibTitle152(rawTitle),loose=looseChunilibTitle152(rawTitle);
  if(rawIdx&&/^\d+$/.test(rawIdx)){
   const s=byId.get(Number(rawIdx));
   if(s&&(diff===5||(s.difficulties||[]).some(d=>Number(d.difficulty)===diff)))return s;
  }
  const filterPool=list=>{
   if(!list?.length)return [];
   const withDiff=diff===5?list:list.filter(s=>(s.difficulties||[]).some(d=>Number(d.difficulty)===diff));
   const pool=withDiff.length?withDiff:list;
   if(pool.length===1)return pool;
   if(Number.isFinite(rowConst)&&rowConst>0&&diff<5){
    const exactC=pool.filter(s=>(s.difficulties||[]).some(d=>Number(d.difficulty)===diff&&Number.isFinite(d.level_value)&&Math.abs(d.level_value-rowConst)<0.06));
    if(exactC.length===1)return exactC;
    const nearC=pool.filter(s=>(s.difficulties||[]).some(d=>Number(d.difficulty)===diff&&Number.isFinite(d.level_value)&&Math.abs(d.level_value-rowConst)<=0.55));
    if(nearC.length===1)return nearC;
   }
   return pool;
  };
  let m=filterPool(byTitle.get(norm));
  if(m.length===1)return m[0];
  if(!m.length){
   m=filterPool(byLoose.get(loose));
   if(m.length===1)return m[0];
  }
  return null;
 };
 for(const {line,cells} of table){
  const rawTitle=unescapeChunilibHtml152((cells[titleCol]||'').trim());
  const rawDiff=(cells[diffCol]||'').trim();
  const rawScore=(cells[scoreCol]||'').trim();
  if(!rawScore||rawScore==='-1'||rawScore==='未游玩'||rawScore==='未取得分数'||rawScore==='-'){skipped++;continue;}
  const diff=parseChunilibDiff152(rawDiff);
  const valNum=Number(rawScore.replace(/,/g,''));
  if(!rawTitle||diff===undefined||!Number.isInteger(valNum)||valNum<0||valNum>1010000){
   throw Error('CHUNILIB CSV 第 '+line+' 行的曲名、难度或分数无效');
  }
  const rowConst=constCol>=0?Number(String(cells[constCol]||'').trim()):NaN;
  const rawIdx=idxCol>=0?(cells[idxCol]||'').trim():'';
  const song=pickSong(rawTitle,rawIdx,diff,rowConst);
  if(!song){unmatched.push({line,name:rawTitle.slice(0,160)});continue;}
  let combo=clearCol>=0?parseChunilibCombo152(cells[clearCol]):null;
  if(!combo&&opCol>=0)combo=deduceChunilibComboFromOp152(valNum,rowConst,cells[opCol]);
  if(valNum===1010000)combo='alljusticecritical';
  const chRaw=chainCol>=0?String(cells[chainCol]||'').trim().toLowerCase().replace(/[\s_-]/g,''):'';
  const row={id:Number(song.id),level_index:diff,score:valNum,full_combo:combo||null,full_chain:Object.hasOwn(chains,chRaw)?chains[chRaw]:null,song_name:String(song.title||rawTitle).slice(0,160)};
  const k=row.id+':'+diff;
  if(records.has(k)){merged++;records.set(k,mergeImportedRecord(records.get(k),row));}
  else records.set(k,row);
  if(records.size>20000)throw Error('合并后的谱面超过 20000 张');
 }
 if(!records.size)throw Error('没有可可靠匹配的 CHUNILIB 成绩'+(unmatched.length?'，例如第 '+unmatched[0].line+' 行「'+unmatched[0].name+'」':''));
 return {scores:[...records.values()],unmatched,skipped,merged};
}

function chunilibNameFromFilename152(fileName){
 const stem=String(fileName||'').replace(/\.csv$/i,'').trim();
 // export-friend-csv.js: chunithm_record_<name>_2026-04-01T...
 const m=stem.match(/^chunithm_record_(.+?)_\d{4}-\d{2}-\d{2}/i);
 if(m&&m[1].trim())return m[1].trim().slice(0,64);
 if(/^chunithm_record_\d{4}-\d{2}-\d{2}/i.test(stem))return 'CHUNILIB 成绩';
 return stem.slice(0,64)||'CHUNILIB 成绩';
}

function readFileScoreCSV(text){
 const firstLine=text.replace(/^\uFEFF/,'').split(/\r\n|\n|\r/,1)[0];
 if(firstLine.split(',').map(c=>c.trim().toLowerCase().replace(/^"(.*)"$/,'$1')).join(',')!=='排名,乐曲名,难度,定数,分数,rating')return readScoreCSV(text);
 // This export writes literal commas and quotes in song names. The numeric fields delimit the title.
 const lines=text.split(/\r\n|\n|\r/);
 const table=lines.slice(1).flatMap((row,i)=>{
  if(!row.trim())return [];
  const match=row.match(/^\s*"?([0-9]+)"?,(.*),"?(\d{1,2}\+?)"?,"?(\d+(?:\.\d+)?)"?,("[\d,]+"|[^,"]*),([^,]*)$/);
  if(!match)throw Error('水鱼 CSV 第 '+(i+2)+' 行列格式有误');
  const cells=match.slice(1);
  cells[4]=cells[4].replace(/^"(.*)"$/,'$1');
  return [{line:i+2,cells}];
 });
 if(!table.length)throw Error('CSV 没有成绩记录');
 return {headers:['排名','乐曲名','难度','定数','分数','rating'],table};
}

function parseFishScoreCSV({headers,table},fishSongs,catalogSongs=[],allowLossyTitles=false){
 const columns=['乐曲名','难度','定数','分数'].map(h=>headers.indexOf(h));
 const normalize=s=>s.normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' ');
 const fishTitles=new Map(),knownTitles=new Map(),knownIds=new Map();
 const add=(map,title,chart)=>{if(!map.has(title))map.set(title,[]);map.get(title).push(chart);};
 for(const song of catalogSongs){
  const title=normalize(song.title);
  if(!knownIds.has(song.id))knownIds.set(song.id,new Set());
  knownIds.get(song.id).add(title);
  for(const d of song.difficulties)if(d.difficulty>=0&&d.difficulty<5&&Number.isFinite(d.level_value))add(knownTitles,title,[song.id,d.difficulty,d.level,d.level_value,song.title]);
 }
 for(const [id,title,charts] of fishSongs){
  const normalized=normalize(title);
  if(knownIds.has(id)&&!knownIds.get(id).has(normalized))continue; // Never attach another song's ID.
  for(const [index,level,constant] of charts)add(fishTitles,normalized,[id,index,level,constant,title]);
 }
 const find=(candidates,level,constant,near=false)=>{
  const list=(candidates||[]).filter(x=>x[2]===level&&Math.abs(x[3]-constant)<1e-6);
  if(list.length)return new Map(list.map(x=>[x[0]+':'+x[1],x]));
  if(!near)return new Map();
  const nearMatch=(candidates||[]).filter(x=>x[2]===level&&Math.abs(x[3]-constant)<=0.25);
  return nearMatch.length===1?new Map([[nearMatch[0][0]+':'+nearMatch[0][1],nearMatch[0]]]):new Map();
 };
 const records=new Map(),unmatched=[];
 let skipped=0,merged=0;
 for(const {line,cells} of table){
  const [name,level,ds,raw]=columns.map(i=>(cells[i]||'').trim());
  if(!raw||raw==='未游玩'||raw==='未取得分数'){skipped++;continue;}
  const value=Number(raw.replace(/,/g,'')),constant=Number(ds);
  if(!name||!/^\d{1,2}\+?$/.test(level)||!ds||!Number.isFinite(constant)||constant<=0||!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(raw)||value>1010000)throw Error('水鱼 CSV 第 '+line+' 行的曲名、等级、定数或分数无效');
  const rawTitle=normalize(name),unquotedTitle=normalize(name.replace(/^"(.*)"$/,'$1').replace(/""/g,'"'));
  const exact=(t,near=false)=>{const matched=find(fishTitles.get(t),level,constant,near);return matched.size?matched:find(knownTitles.get(t),level,constant,near);};
  let matches=exact(rawTitle,false);
  if(!matches.size&&unquotedTitle!==rawTitle)matches=exact(unquotedTitle,false);
  const title=unquotedTitle;
  // Some GBK exports replace unencodable characters with literal question marks.
  if(!matches.size&&allowLossyTitles&&title.includes('?')&&title.replace(/\?/g,'').length>=3){
   const mask=new RegExp('^'+Array.from(title,c=>c==='?'?'.':c.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('')+'$','u');
   for(const [candidate,charts] of fishTitles)if(mask.test(candidate))for(const [k,chart] of find(charts,level,constant,false))matches.set(k,chart);
  }
  if(!matches.size){
   matches=exact(rawTitle,true);
   if(!matches.size&&unquotedTitle!==rawTitle)matches=exact(unquotedTitle,true);
  }
  if(matches.size!==1){unmatched.push({line,name:name.slice(0,160)});continue;}
  const [k,[id,index,,,song_name]]=matches.entries().next().value;
  const row={id,level_index:index,score:value,full_combo:value===1010000?'alljusticecritical':null,full_chain:null,song_name};
  if(records.has(k)){merged++;records.set(k,mergeImportedRecord(records.get(k),row));}else records.set(k,row);
  if(records.size>20000)throw Error('合并后的谱面超过 20000 张');
 }
 if(!records.size)throw Error('没有可可靠匹配的水鱼成绩'+(unmatched.length?'，例如第 '+unmatched[0].line+' 行「'+unmatched[0].name+'」':''));
 return {scores:[...records.values()],unmatched,skipped,merged};
}

function csvImportSummary(scores){
 const known=new Set(charts.map(key));
 const worldEnd=scores.filter(r=>r.level_index===5).length;
 const unmatched=scores.filter(r=>r.level_index!==5&&!known.has(key(r))).length;
 return {worldEnd,unmatched,matched:scores.length-worldEnd-unmatched};
}

function csvImportStatus(scores,label='CSV 成绩'){
 const {matched,unmatched,worldEnd}=csvImportSummary(scores),archived=unmatched+worldEnd;
 return label+'：'+matched+' 张计入当前曲库'+(archived?' · '+archived+' 张已保存、未计入统计':'');
}

async function importScoreCSV(file,text,encoding='utf-8'){
 if(!siteUser){show('bindDialog');return;}
 if(!file)return;
 if(file.size>MAX_SCORE_CSV_BYTES)throw Error('CSV 文件不能超过 12 MB');
 const ownerId=siteUser.id,table=readFileScoreCSV(text),fish=isFishScoreCSV(table),chunilib=!fish&&isChunilibCSV(table);
 let parsed,format=fish?'fish-csv':chunilib?'chunilib-csv':'csv',region=typeof libraryRegion==='string'?libraryRegion:'cn',deletedCount=0;
 if(fish){
  parsed=parseFishScoreCSV(table,(await api('/api/catalog/fish-charts')).songs,baseCatalog?.songs||catalog.songs,encoding==='gb18030');
 }else if(chunilib){
  const jpVer=typeof defaultConstantVersion==='function'?defaultConstantVersion('jp'):25500;
  const [jpCatalog,cnCatalog]=await Promise.all([
   fetchQueryCatalog('jp',jpVer).catch(()=>null),
   fetchQueryCatalog('cn',24500).catch(()=>baseCatalog||catalog)
  ]);
  const jpSongs=[...(jpCatalog?.songs||[]),...(jpCatalog?.worldsEndSongs||[]),...(jpCatalog?.deletedSongs||[])];
  const cnSongs=[...(cnCatalog?.songs||[])];
  const mergedCatalog=[];const seenIds=new Set();
  for(const s of [...jpSongs,...cnSongs]){const sid=Number(s.id);if(!seenIds.has(sid)){seenIds.add(sid);mergedCatalog.push(s);}}
  parsed=parseChunilibCSV(table,mergedCatalog);
  const cnKeys=new Set(cnSongs.flatMap(s=>(s.difficulties||[]).map(d=>s.id+':'+d.difficulty)));
  const jpDelIds=new Set((jpCatalog?.deletedSongs||[]).map(s=>Number(s.id)));
  deletedCount=parsed.scores.filter(r=>jpDelIds.has(Number(r.id))).length;
  const hasNonCn=parsed.scores.some(r=>r.level_index<5&&!cnKeys.has(r.id+':'+r.level_index));
  region=deletedCount>0?'jp_all':hasNonCn?'jp':(typeof libraryRegion==='string'&&['jp','jp_all'].includes(libraryRegion)?libraryRegion:'cn');
 }else{
  parsed=parseIdScoreCSV(table);
  parsed.history=playHistoryFromCSV(table);
  if(typeof fetchQueryCatalog==='function'){
   const jpVer=typeof defaultConstantVersion==='function'?defaultConstantVersion('jp'):25500;
   const cnCat=await fetchQueryCatalog('cn',24500).catch(()=>baseCatalog||catalog);
   const cnKeys=new Set((cnCat?.songs||[]).flatMap(s=>(s.difficulties||[]).map(d=>s.id+':'+d.difficulty)));
   if(parsed.scores.some(r=>r.level_index<5&&!cnKeys.has(r.id+':'+r.level_index))){
    const jpCat=await fetchQueryCatalog('jp',jpVer).catch(()=>null);
    const jpKeys=new Set([...(jpCat?.songs||[]),...(jpCat?.deletedSongs||[])].flatMap(s=>(s.difficulties||[]).map(d=>s.id+':'+d.difficulty)));
    const jpDelIds=new Set((jpCat?.deletedSongs||[]).map(s=>Number(s.id)));
    deletedCount=parsed.scores.filter(r=>jpDelIds.has(Number(r.id))).length;
    if(parsed.scores.some(r=>jpKeys.has(r.id+':'+r.level_index))){
     region=deletedCount>0?'jp_all':'jp';
     if(deletedCount>0)await fetchQueryCatalog('jp_all',jpVer).catch(()=>{});
    }
   }
  }
 }
 if(siteUser?.id!==ownerId)throw Error('账号已切换，请重新选择文件');
 const displayName=chunilib?chunilibNameFromFilename152(file.name):file.name.replace(/\.csv$/i,'').slice(0,64);
 if(typeof reviewFileImport==='function')return reviewFileImport({format,name:displayName,scores:parsed.scores,merged:parsed.merged,skipped:parsed.skipped,unmatched:parsed.unmatched||[],deletedCount,region,fileName:file.name,history:parsed.history});
 const data=await api('/api/import/csv',{method:'POST',body:JSON.stringify({name:displayName.slice(0,32),scores:parsed.scores})});
 await refreshSession();
 if(siteUser?.id!==ownerId)return;
 activate({...data,key:'cloud-'+data.sourceId,time:Date.now()});
 $('#bindDialog').close();
 goto('profile');
 const {unmatched,worldEnd}=csvImportSummary(parsed.scores);
 const missing=parsed.unmatched||[];
 const details=[parsed.merged?'合并 '+parsed.merged+' 条重复记录':'',parsed.skipped?'跳过 '+parsed.skipped+' 条未游玩记录':'',missing.length?'跳过 '+missing.length+' 条未匹配记录'+(missing.length<=2?'（'+missing.map(r=>r.name).join('、')+'）':''):'',unmatched+worldEnd?'另有 '+(unmatched+worldEnd)+' 张已保存、未计入统计':''].filter(Boolean);
 toast((fish?'水鱼 CSV · ':chunilib?'CHUNILIB CSV · ':'')+'已保存 '+parsed.scores.length+' 张谱面'+(details.length?' · '+details.join(' · '):''));
}

function decodeScoreFile(bytes){
 try{return {text:new TextDecoder('utf-8',{fatal:true}).decode(bytes),encoding:'utf-8'};}
 catch{
  if(bytes.byteLength>MAX_SCORE_CSV_BYTES)throw Error('CSV 文件不能超过 12 MB；JSON 请使用 UTF-8 编码');
  try{return {text:new TextDecoder('gb18030',{fatal:true}).decode(bytes),encoding:'gb18030'};}
  catch{throw Error('无法识别文件编码，请导出 UTF-8 或 GBK 格式');}
 }
}

async function importScoreFile(file){
 if(!siteUser){show('bindDialog');return;}
 if(!file)return;
 if(file.size>MAX_SCORE_JSON_BYTES)throw Error('文件不能超过 50 MB');
 const ownerId=siteUser.id,{text,encoding}=decodeScoreFile(await file.arrayBuffer());
 if(siteUser?.id!==ownerId)throw Error('账号已切换，请重新选择文件');
 const cleanText=text.replace(/^\uFEFF/,'').trimStart();
 if(/^[{\[]/.test(cleanText))return importScoreJSON(file,text);
 return importScoreCSV(file,text,encoding);
}
