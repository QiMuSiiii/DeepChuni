// Normalize authenticated Fish records against public catalogues, including archived songs and WORLD'S END.
function fishParseWE142(rawLevel,rawKanji=null,rawStar=null){
 if(typeof parseWELevelMeta142==='function')return parseWELevelMeta142(rawLevel,rawKanji,rawStar);
 let kanji=typeof rawKanji==='string'?rawKanji.trim().slice(0,8):'';
 const rawStarNum=rawStar===null||rawStar===undefined||rawStar===''?NaN:Number(rawStar);
 let star=Number.isInteger(rawStarNum)&&rawStarNum>=1&&rawStarNum<=5?rawStarNum:null;
 const lv=typeof rawLevel==='string'?rawLevel.trim().slice(0,24):'';
 if(lv&&lv!=='0'&&lv!=='-'){
  const mNum=lv.match(/^([^\s☆★*0-9]+)\s*[☆★*]?\s*([1-5])$/);
  if(mNum){if(!kanji)kanji=mNum[1];if(star==null)star=Number(mNum[2]);}
  else{
   const mStars=lv.match(/^([^\s☆★*]+)\s*([☆★*]{1,5})$/);
   if(mStars){if(!kanji)kanji=mStars[1];if(star==null)star=mStars[2].length;}
   else if(!kanji&&lv!=='?'&&!/^\d+\+?$/.test(lv)&&lv.length<=4)kanji=lv;
  }
 }
 const level=kanji?(star?`${kanji}☆${star}`:kanji):(star?`☆${star}`:(lv&&lv!=='0'&&lv!=='-'?lv:'WE'));
 return {kanji:kanji||null,star,level};
}
async function normalizeFishRecords(data,env){
 if(typeof data?.username!=='string'||!data.username||!Array.isArray(data.records?.best))throw new AppError('水鱼成绩格式不完整',502,'FISH_RESPONSE');
 const rawCatalog=await catalogFor(versionOf(env),true);
 const catalog=typeof withNationalAvailabilityAsync180==='function'?await withNationalAvailabilityAsync180(rawCatalog):rawCatalog;
 const norm=x=>String(x||'').normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' '),titles=new Map(),ids=new Map(),fishIds=new Map((FISH_CHART_INDEX.songs||[]).map(s=>[Number(s[0]),s]));
 const weById=new Map(),weByTitle=new Map();
 const addWeCatalog=(entry)=>{
  if(!entry||!Number.isSafeInteger(entry.id))return;
  if(!weById.has(entry.id))weById.set(entry.id,entry);
  const tk=norm(entry.title);
  if(tk){if(!weByTitle.has(tk))weByTitle.set(tk,[]);const list=weByTitle.get(tk);if(!list.some(x=>x.id===entry.id))list.push(entry);}
 };
 const collectWeSongs=(songs)=>{
  for(const song of songs||[]){
   const d=(song.difficulties||[]).find(x=>x.difficulty===5);
   if(!d)continue;
   const meta=fishParseWE142(d.level,d.kanji,d.star);
   const notes=typeof d.notes==='number'?d.notes:d.notes?.total??null;
   addWeCatalog({id:Number(song.id),title:song.title,kanji:meta.kanji,star:meta.star,level:meta.level,origin_id:d.origin_id??null,notes});
  }
 };
 for(const song of catalog.songs){const name=norm(song.title);if(!titles.has(name))titles.set(name,[]);titles.get(name).push(song);ids.set(Number(song.id),song);}
 collectWeSongs(catalog.songs);
 if(typeof CATALOG==='object'&&Array.isArray(CATALOG?.songs))collectWeSongs(CATALOG.songs);
 if(typeof COURSES_DATA==='object'&&COURSES_DATA?.versions){
  for(const vo of Object.values(COURSES_DATA.versions)){
   const list=Array.isArray(vo)?vo:(vo?.courses||[]);
   for(const c of list)for(const tr of c.tracks||[]){
    if(tr.difficulty===5&&!tr.random&&tr.id!=null){
     const meta=fishParseWE142(tr.level,null,null);
     addWeCatalog({id:Number(tr.id),title:tr.title||'',kanji:meta.kanji,star:meta.star,level:meta.level,origin_id:null,notes:null});
    }
   }
  }
 }
 const lampOrder=l=>typeof lampRank108==='function'?lampRank108(l):({fullcombo:1,alljustice:2,alljusticecritical:3}[l]||0);
 const mapped=new Map(),summary={received:data.records.best.length,matched:0,outsideCurrentCatalog:0,unmatched:0,maskedOrInvalidScore:0,excludedWE:0,includedWE:0,invalidDifficulty:0};
 for(const r of data.records.best){
  const diff=Number(r.level_index);if(!Number.isInteger(diff)||diff<0||diff>5){summary.invalidDifficulty++;continue;}
  const score=r.score==null||r.score===''?NaN:Number(r.score);if(!Number.isInteger(score)||score<0||score>1010000){summary.maskedOrInvalidScore++;continue;}
  if(diff===5){
   const rawTitle=String(r.title||r.song_name||'').trim().slice(0,160);
   const prefixMatch=rawTitle.match(/^(?:【([^】]{1,3})】|\[([^\]]{1,3})\])\s*(.+)$/);
   const titleKanji=prefixMatch?(prefixMatch[1]||prefixMatch[2]):null;
   const cleanTitle=prefixMatch?prefixMatch[3].trim():rawTitle;
   const normTitle=norm(cleanTitle),mid=Number(r.mid??r.id);
   const rawMeta=fishParseWE142(r.level,r.kanji??r.we_kanji??titleKanji,r.star??r.we_star);
   let weEntry=weById.get(mid);
   if(weEntry&&normTitle&&norm(weEntry.title)!==normTitle)weEntry=null;
   if(!weEntry&&normTitle){
    let cands=weByTitle.get(normTitle)||[];
    if(rawMeta.kanji)cands=cands.filter(c=>!c.kanji||c.kanji===rawMeta.kanji);
    if(cands.length===1&&(!(mid>=8000)||(rawMeta.kanji&&cands[0].kanji===rawMeta.kanji)))weEntry=cands[0];
   }
   const weId=weEntry?weEntry.id:(Number.isSafeInteger(mid)&&mid>=0?mid:null);
   if(weId==null||(!weEntry&&!rawTitle)){summary.unmatched++;continue;}
   const finalMeta=fishParseWE142(r.level&&r.level!=='0'?r.level:(weEntry?.level||''),rawMeta.kanji||weEntry?.kanji,rawMeta.star??weEntry?.star);
   const combo=String(r.fc||'').toLowerCase(),rawLamp=score===1010000?'alljusticecritical':['fullcombo','alljustice','alljusticecritical'].includes(combo)?combo:({fc:'fullcombo',aj:'alljustice',ajc:'alljusticecritical'}[combo]||null),chain=['fullchain','fullchain2'].includes(combo)?combo:null;
   const clean=typeof sanitizeScoreRecord127==='function'?sanitizeScoreRecord127({id:weId,level_index:5,score,full_combo:rawLamp,full_chain:chain},weEntry?.notes??null):{id:weId,level_index:5,score,full_combo:rawLamp,full_chain:chain};
   if(!clean){summary.maskedOrInvalidScore++;continue;}
   const songName=weEntry?.title||cleanTitle||rawTitle;
   const row={...clean,...(songName?{song_name:songName}:{}),level:finalMeta.level,...(finalMeta.kanji?{kanji:finalMeta.kanji}:{}),...(finalMeta.star!=null?{star:finalMeta.star}:{}),...(weEntry?.origin_id!=null?{origin_id:weEntry.origin_id}:{}),...(typeof r.play_time==='string'&&r.play_time?{play_time:r.play_time}:{})};
   const key=row.id+':5',old=mapped.get(key);
   if(!old||row.score>old.score||(row.score===old.score&&lampOrder(row.full_combo)>lampOrder(old.full_combo)))mapped.set(key,row);
   continue;
  }
  const name=norm(r.title),mid=Number(r.mid),candidates=(titles.get(name)||[]).filter(s=>s.difficulties.some(d=>d.difficulty===diff));
  let song=candidates.length===1?candidates[0]:candidates.find(s=>Number(s.id)===mid),outside=false;
  if(!song){
   const fish=fishIds.get(mid),known=ids.get(mid);
   // A public source ID and full title must agree, with no conflicting current ID.
   if(fish&&norm(fish[1])===name&&fish[2].some(c=>Number(c[0])===diff)&&(!known||norm(known.title)===name)){
    if(known&&known.difficulties.some(d=>d.difficulty===diff))song=known;
    else if(!known){song={id:mid,title:fish[1]};outside=true;}
   }
  }
  if(!song){summary.unmatched++;continue;}
  const combo=String(r.fc||'').toLowerCase(),rawLamp=score===1010000?'alljusticecritical':['fullcombo','alljustice','alljusticecritical'].includes(combo)?combo:({fc:'fullcombo',aj:'alljustice',ajc:'alljusticecritical'}[combo]||null),chain=['fullchain','fullchain2'].includes(combo)?combo:null;
  const chartDef=song.difficulties?.find(d=>d.difficulty===diff),chartNotes=typeof chartDef?.notes==='number'?chartDef.notes:chartDef?.notes?.total;
  const clean=typeof sanitizeScoreRecord127==='function'?sanitizeScoreRecord127({id:Number(song.id),level_index:diff,score,full_combo:rawLamp,full_chain:chain},chartNotes??null):{id:Number(song.id),level_index:diff,score,full_combo:rawLamp,full_chain:chain};
  if(!clean){summary.maskedOrInvalidScore++;continue;}
  const row={...clean,...outside?{song_name:song.title,outsideCurrentCatalog:true}:{}},key=row.id+':'+diff,old=mapped.get(key);
  if(!old||row.score>old.score||(row.score===old.score&&lampOrder(row.full_combo)>lampOrder(old.full_combo)))mapped.set(key,row);
 }
 if(data.records.best.length&&!mapped.size&&(summary.unmatched||summary.maskedOrInvalidScore||summary.invalidDifficulty))throw new AppError('水鱼成绩暂时无法可靠识别，已保留上次记录',422,'FISH_MATCH');
 const scores=[...mapped.values()];summary.matched=scores.length;summary.includedWE=scores.filter(s=>s.level_index===5).length;summary.outsideCurrentCatalog=scores.filter(s=>s.outsideCurrentCatalog).length;
 const warnings=[];
 if(summary.unmatched)warnings.push(summary.unmatched+' 条记录无法可靠匹配曲目，未计入统计。');
 if(summary.maskedOrInvalidScore)warnings.push(summary.maskedOrInvalidScore+' 条记录的分数被遮罩或无效，未猜测分数。');
 if(summary.invalidDifficulty)warnings.push(summary.invalidDifficulty+' 条记录的难度格式不明，未计入统计。');
 if(summary.outsideCurrentCatalog)warnings.push(summary.outsideCurrentCatalog+' 条已核实的历史成绩已保留，不计入当前曲库进度。');
 const rawChara=data.character?.id??data.character_id??data.chara_id??(Number.isInteger(data.character)?data.character:null);
 const charaId=rawChara!==null&&rawChara!==''&&Number.isInteger(Number(rawChara))&&Number(rawChara)>=0?Number(rawChara):null;
 warnings.push('水鱼暂未提供个人 OP 底板与游戏称号，本站将根据已读取成绩为您计算展示。');
 let computedBoard='normal';
 try{
  if(typeof computeCnStandardMetrics107==='function'){
   const m=await computeCnStandardMetrics107(scores,{},env);
   if(m?.earnedBoard&&m.earnedBoard!=='none')computedBoard=m.earnedBoard;
  }
 }catch{}
 return {player:{name:String(data.nickname||data.username).slice(0,80),rating:data.rating!=null&&Number.isFinite(Number(data.rating))?Number(data.rating):null,rating_possession:computedBoard,...(charaId!=null?{character:{id:charaId}}:{})},scores,bests:null,recents:[],partial:summary.unmatched+summary.maskedOrInvalidScore+summary.invalidDifficulty>0,meta:{provider:'水鱼',fishUser:String(data.username),region:'国服',version:versionOf(env),readAt:new Date().toISOString(),recentsStatus:'unavailable',fishMatching:summary,warnings}};
}
