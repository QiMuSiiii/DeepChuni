const MAX_SCORE_JSON_BYTES=50_000_000;

// Read the score list without retaining unrelated parts of a full player export.
function scoreJSONData(text){
 if(typeof text!=='string'||text.length>MAX_SCORE_JSON_BYTES)throw Error('JSON 文件不能超过 50 MB');
 const input=text.replace(/^\uFEFF/,'').trim();
 try{return JSON.parse(input);}
 catch{
  // A record copied out of an array can still have its separating comma.
  if(!input.endsWith(','))throw Error('JSON 格式有误，请检查文件中的括号和逗号');
  try{return JSON.parse(input.slice(0,-1));}
  catch{throw Error('JSON 格式有误，请检查文件中的括号和逗号');}
 }
}
function readScoreJSON(text,data=scoreJSONData(text)){
 const records=[];
 let chunilibDetected=false;
 const parseDiffStr=raw=>{
  if(Number.isInteger(raw))return raw;
  const s=String(raw??'').trim().toLowerCase(),a=s.replace(/[\s'’_-]/g,'');
  if(/^[0-5]$/.test(s))return Number(s);
  const m={basic:0,bas:0,advanced:1,adv:1,expert:2,exp:2,master:3,mas:3,ultima:4,ult:4,worldsend:5,we:5};
  return Object.hasOwn(m,a)?m[a]:undefined;
 };
 const sdhdBool=v=>{
  if(typeof v==='boolean')return v;
  if(typeof v==='number')return v!==0;
  if(typeof v==='string'){const s=v.trim().toLowerCase();return s==='true'||s==='1';}
  return false;
 };
 const toInt=v=>(typeof v==='number'&&Number.isInteger(v))?v:(typeof v==='string'&&/^-?\d+$/.test(v.trim())?Number(v.trim()):v);
 const visit=(node,depth=0,musicId)=>{
  if(depth>16)throw Error('JSON 成绩的嵌套层级过多');
  if(Array.isArray(node)){
   for(const item of node)visit(item,depth+1,musicId);
   return;
  }
  if(!node||typeof node!=='object')throw Error('第 '+(records.length+1)+' 条不是有效的 JSON 成绩记录');
  for(const field of ['scores','userMusicDetailList','userMusicList','records','bestRecord','playRecord','music','data']){
   if(Object.hasOwn(node,field)){
    if(field==='records'||field==='bestRecord'||field==='playRecord')chunilibDetected=true;
    visit(node[field],depth+1,field==='userMusicDetailList'?node.musicId??musicId:musicId);
    return;
   }
  }
  if(records.length>=20000)throw Error('JSON 文件的成绩不能超过 20000 条');
  const isChunilibItem=(Object.hasOwn(node,'difficulty')&&(Object.hasOwn(node,'title')||Object.hasOwn(node,'idx')))&&!Object.hasOwn(node,'level_index');
  if(isChunilibItem){
   chunilibDetected=true;
   const rawIdx=node.idx??node.musicId??node.id??musicId;
   const id=(rawIdx!==undefined&&rawIdx!==null&&/^\d+$/.test(String(rawIdx).trim()))?Number(String(rawIdx).trim()):null;
   const level_index=parseDiffStr(node.difficulty);
   const rawSc=node.score;
   const score=typeof rawSc==='string'?Number(rawSc.replace(/,/g,'')):Number(rawSc);
   records.push({id,level_index,score,node,native:false,chunilib:true});
   return;
  }
  const native=!Object.hasOwn(node,'level_index')&&!Object.hasOwn(node,'score');
  const [id,level_index,score]=native?[toInt(node.musicId??musicId),toInt(node.level),toInt(node.scoreMax)]:[node.id,node.level_index,node.score];
  records.push({id,level_index,score,node,native});
 };
 visit(data);
 if(!records.length)throw Error('JSON 文件没有可导入的成绩');
 const userData=data.userData??data.data?.userData;
 const rawPlayer=data.player??data.data?.player??data.playerStats??data.profile;
 const player=rawPlayer?{...rawPlayer}:userData&&Object.fromEntries(['level','reborn_count','friend_code'].filter(k=>userData[k]!=null).map(k=>[k,k==='level'||k==='reborn_count'?toInt(userData[k]):userData[k]]))||{};
 if(player.reborn_count==null&&Number.isInteger(toInt(userData?.reincarnationNum))&&toInt(userData.reincarnationNum)>=0)player.reborn_count=toInt(userData.reincarnationNum);
 if(player.rating==null&&userData?.playerRating!=null&&Number.isFinite(Number(userData.playerRating))&&Number(userData.playerRating)>0){
  const pr=Number(userData.playerRating);
  player.rating=pr>40?Number((pr/100).toFixed(2)):Number(pr.toFixed(2));
 }
 if(player.over_power==null&&userData?.overPowerPoint!=null&&Number.isFinite(Number(userData.overPowerPoint))&&Number(userData.overPowerPoint)>0){
  player.over_power=Number((Number(userData.overPowerPoint)/100).toFixed(2));
 }
 if(player.over_power_progress==null&&userData?.overPowerRate!=null&&Number.isFinite(Number(userData.overPowerRate))&&Number(userData.overPowerRate)>0){
  player.over_power_progress=Number((Number(userData.overPowerRate)/100).toFixed(2));
 }
 if(player.total_play_count==null&&Number.isInteger(toInt(userData?.playCount))&&toInt(userData.playCount)>0){
  player.total_play_count=toInt(userData.playCount);
 }
 if(!player.last_play_date&&typeof userData?.lastPlayDate==='string'&&userData.lastPlayDate.trim()){
  player.last_play_date=userData.lastPlayDate.trim().slice(0,40);
 }
 if(!player.trophy&&player.trophy_id==null&&Number.isInteger(toInt(userData?.trophyId))&&toInt(userData.trophyId)>0)player.trophy_id=toInt(userData.trophyId);
 if(!player.trophySub1&&player.trophy_sub1_id==null&&Number.isInteger(toInt(userData?.trophyIdSub1))&&toInt(userData.trophyIdSub1)>0)player.trophy_sub1_id=toInt(userData.trophyIdSub1);
 if(!player.trophySub2&&player.trophy_sub2_id==null&&Number.isInteger(toInt(userData?.trophyIdSub2))&&toInt(userData.trophyIdSub2)>0)player.trophy_sub2_id=toInt(userData.trophyIdSub2);

 const udIllust=toInt(userData?.charaIllustId);
 const udChara=(Number.isInteger(udIllust)&&udIllust>0)?udIllust:userData?.characterId;
 const rawChara=rawPlayer?.character?.id??rawPlayer?.character_id??rawPlayer?.chara_id??udChara??data.characterId??data.character?.id;
 const rawCharaName=String(rawPlayer?.character?.name||rawPlayer?.characterName||rawPlayer?.character_name||userData?.characterName||data?.characterName||data?.character?.name||'').trim();
 const rawCharaList=Array.isArray(data.userCharacterList)?data.userCharacterList:Array.isArray(data.data?.userCharacterList)?data.data.userCharacterList:Array.isArray(data.characters)?data.characters:Array.isArray(data.data?.characters)?data.data.characters:null;
 const charaList=rawCharaList?rawCharaList.map(c=>{
  if(!c||typeof c!=='object')return c;
  const ai=toInt(c.assignIllust);
  return (Number.isInteger(ai)&&ai>0&&c.id==null)?{...c,characterId:ai}:c;
 }):null;
 const hasCharaId=rawChara!==null&&rawChara!==undefined&&rawChara!==''&&Number.isInteger(Number(rawChara))&&Number(rawChara)>=0;
 if(hasCharaId||rawCharaName){
  const charaId=hasCharaId?Number(rawChara):null;
  const matchedChara=charaId!==null?rawCharaList?.find(c=>c&&(Number(c.assignIllust)===charaId||Number(c.characterId??c.id)===charaId)):null;
  const matchedName=String(matchedChara?.characterName||matchedChara?.name||rawCharaName||'').trim();
  const level=(typeof equippedCharacterLevel==='function'?equippedCharacterLevel(rawPlayer):null)??(typeof equippedCharacterLevel==='function'&&matchedChara?equippedCharacterLevel({character:{level:toInt(matchedChara.level)}}):null);
  player.character={...(charaId!==null?{id:charaId}:{}),...(matchedName?{name:matchedName}:{}),...(level!==null?{level}:{})};
 }
 const characters=charaList&&typeof normalizeOwnedCharacters137==='function'?normalizeOwnedCharacters137(charaList,player):undefined;
 const rawCeBase=rawPlayer?.class_emblem?.base??rawPlayer?.classEmblemBase??userData?.classEmblemBase;
 const rawCeMedal=rawPlayer?.class_emblem?.medal??rawPlayer?.classEmblemMedal??userData?.classEmblemMedal;
 const ceBase=Number.isInteger(Number(rawCeBase))&&Number(rawCeBase)>=1&&Number(rawCeBase)<=6?Number(rawCeBase):0;
 const ceMedal=Number.isInteger(Number(rawCeMedal))&&Number(rawCeMedal)>=1&&Number(rawCeMedal)<=6?Number(rawCeMedal):0;
 if(ceBase||ceMedal)player.class_emblem={base:ceBase,medal:ceMedal};

 const penguinOutfit={};
 if(userData&&typeof userData==='object'){
  for(const [slot,k] of [['wear','avatarWear'],['head','avatarHead'],['face','avatarFace'],['skin','avatarSkin'],['item','avatarItem'],['front','avatarFront'],['back','avatarBack']]){
   const v=toInt(userData[k]);
   if(Number.isInteger(v)&&v>0&&v<99999999)penguinOutfit[slot]=v;
  }
 }

 const rawItems=Array.isArray(data.userItemList)?data.userItemList:Array.isArray(data.data?.userItemList)?data.data.userItemList:null;
 const trophyIds=[];
 if(rawItems?.length){
  const seenT=new Set();
  for(const it of rawItems){
   if(!it||typeof it!=='object')continue;
   if(it.itemKind!=null&&toInt(it.itemKind)!==3)continue;
   if(it.isValid!=null&&!sdhdBool(it.isValid))continue;
   const tid=toInt(it.itemId??it.id);
   if(Number.isInteger(tid)&&tid>0&&!seenT.has(tid)){
    seenT.add(tid);
    trophyIds.push(tid);
    if(trophyIds.length>=12000)break;
   }
  }
 }

 const rawLogs=Array.isArray(data.userPlaylogList)?data.userPlaylogList:Array.isArray(data.data?.userPlaylogList)?data.data.userPlaylogList:Array.isArray(data.recents)?data.recents:Array.isArray(data.data?.recents)?data.data.recents:null;
 const recents=[];
 if(rawLogs?.length){
  const indexedLogs=rawLogs.slice(0,5000).map((x,idx)=>{
   const rawD=x?.userPlayDate??x?.playDate??x?.user_play_date??x?.play_time;
   const dStr=typeof rawD==='string'?rawD.trim():'';
   const ts=dStr?Date.parse(dStr):NaN;
   return {x,idx,dStr,ts:Number.isFinite(ts)?ts:null};
  });
  if(indexedLogs.some(e=>e.ts!==null)){
   indexedLogs.sort((a,b)=>(b.ts??-Infinity)-(a.ts??-Infinity)||(a.idx-b.idx));
  }
  for(const {x,dStr} of indexedLogs){
   if(!x||typeof x!=='object')continue;
   const lid=toInt(x.musicId??x.id);
   const llv=toInt(x.level??x.level_index??x.difficultId);
   const lsc=toInt(x.score??x.achievement);
   if(!Number.isSafeInteger(lid)||lid<0||!Number.isInteger(llv)||llv<0||llv>5||!Number.isInteger(lsc)||lsc<0||lsc>1010000)continue;
   const fcKind=toInt(x.fullChainKind??x.fullChain);
   const lChain=(typeof x.full_chain==='string'&&x.full_chain)?x.full_chain:(fcKind===3?'fullchainrainbow':fcKind===2?'fullchain2':fcKind===1?'fullchain':null);
   const lCombo=lsc===1010000?'alljusticecritical':(typeof x.full_combo==='string'&&x.full_combo)?x.full_combo:(sdhdBool(x.isAllJustice)&&lsc>=1000000?'alljustice':sdhdBool(x.isFullCombo)&&lsc>0?'fullcombo':null);
   const lClear=typeof x.clear==='string'&&x.clear?x.clear:(x.isClear!=null?(sdhdBool(x.isClear)?'clear':'failed'):(lsc>=800000?'clear':'failed'));
   const trk=toInt(x.track);
   recents.push({
    id:lid,
    level_index:llv,
    score:lsc,
    full_combo:lCombo,
    full_chain:lChain,
    clear:lClear,
    ...(typeof x.song_name==='string'&&x.song_name.trim()?{song_name:x.song_name.trim().slice(0,160)}:{}),
    ...(dStr?{user_play_date:dStr.slice(0,40),play_time:dStr.slice(0,40)}:{}),
    ...(sdhdBool(x.isNewRecord??x.is_new_record)?{is_new_record:true}:{}),
    ...(Number.isInteger(trk)&&trk>=1&&trk<=10?{track:trk}:{})
   });
  }
 }

 const name=[player?.name,player?.playerName,data.userData?.userName,data.data?.userData?.userName].find(s=>typeof s==='string'&&s.trim());
 return {
  records,
  chunilib:chunilibDetected,
  player:name?{...player,name}:Object.keys(player).length?player:undefined,
  ...(characters?.length?{characters}:{}),
  ...(recents.length?{recents}:{}),
  ...(trophyIds.length?{trophyIds}:{}),
  ...(Object.keys(penguinOutfit).length?{penguinOutfit}:{})
 };
}

function resolveChunilibJsonRecords152(records,catalogSongs){
 if(!records.some(r=>r.chunilib&&(r.id==null||!Number.isSafeInteger(r.id))))return records;
 const byTitle=new Map(),byLoose=new Map();
 const add=(m,k,v)=>{if(!k)return;if(!m.has(k))m.set(k,[]);m.get(k).push(v);};
 const norm=typeof normChunilibTitle152==='function'?normChunilibTitle152:s=>String(s||'').normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' ');
 const loose=typeof looseChunilibTitle152==='function'?looseChunilibTitle152:s=>norm(s).replace(/\W+/g,'');
 for(const s of (catalogSongs||[])){add(byTitle,norm(s.title),s);add(byLoose,loose(s.title),s);}
 return records.map(r=>{
  if(!r.chunilib||Number.isSafeInteger(r.id))return r;
  const t=String(r.node?.title||r.node?.song_name||'').trim();
  const cVal=Number(r.node?.const??r.node?.constant);
  const pick=list=>{
   if(!list?.length)return null;
   const pool=r.level_index===5?list:list.filter(s=>(s.difficulties||[]).some(d=>Number(d.difficulty)===r.level_index));
   const cands=pool.length?pool:list;
   if(cands.length===1)return cands[0];
   if(Number.isFinite(cVal)&&cVal>0&&r.level_index<5){
    const m=cands.filter(s=>(s.difficulties||[]).some(d=>Number(d.difficulty)===r.level_index&&Math.abs((d.level_value??-9)-cVal)<0.06));
    if(m.length===1)return m[0];
   }
   return null;
  };
  const found=pick(byTitle.get(norm(t)))||pick(byLoose.get(loose(t)));
  return found?{...r,id:Number(found.id)}:r;
 });
}

function sdhdJsonBool305(v){
 if(typeof v==='boolean')return v;
 if(typeof v==='number')return v!==0;
 if(typeof v==='string'){const s=v.trim().toLowerCase();return s==='true'||s==='1';}
 return false;
}

function normalizeScoreJSON({records,player,characters,recents,trophyIds,penguinOutfit},chartKeys){
 const scores=new Map();
 let skipped=0,merged=0;
 for(const [index,{id,level_index,score,node,native,chunilib}] of records.entries()){
  if(chunilib&&(score<0||!Number.isFinite(score))){skipped++;continue;}
  if(!Number.isSafeInteger(id)||id<0){skipped++;continue;}
  const nativePlayCnt=(native&&node.playCount!=null&&/^-?\d+$/.test(String(node.playCount).trim()))?Number(String(node.playCount).trim()):null;
  const nativeFcInt=(native&&node.fullChain!=null&&/^-?\d+$/.test(String(node.fullChain).trim()))?Number(String(node.fullChain).trim()):null;
  const nativeSuccInt=(native&&node.isSuccess!=null&&/^-?\d+$/.test(String(node.isSuccess).trim()))?Number(String(node.isSuccess).trim()):0;
  if(native&&score===0&&(nativePlayCnt===0||(nativePlayCnt==null&&!(nativeSuccInt>0)&&!sdhdJsonBool305(node.isFullCombo)&&!sdhdJsonBool305(node.isAllJustice)&&!(nativeFcInt>0)))){skipped++;continue;}
  const rawName=typeof node.song_name==='string'&&node.song_name.trim()?node.song_name.trim().slice(0,160):(typeof node.title==='string'&&node.title.trim()?(typeof unescapeChunilibHtml152==='function'?unescapeChunilibHtml152(node.title):node.title).trim().slice(0,160):'');
  const rawWeKanji=typeof (node.kanji??node.we_kanji)==='string'?String(node.kanji??node.we_kanji).trim().slice(0,8):'';
  const rawWeStar=node.star??node.we_star;
  const isAcceptedWE=level_index===5&&(chartKeys?.has(id+':5')||(id>=8000&&id<99999)||(!native&&Boolean(rawName||rawWeKanji)));
  if(chartKeys&&(!Number.isInteger(level_index)||(!chartKeys.has(id+':'+level_index)&&!isAcceptedWE))){skipped++;continue;}
  const k=id+':'+level_index;
  if(!Number.isInteger(level_index)||level_index<0||level_index>5||!Number.isInteger(score)||score<0||score>1010000){
   throw Error('第 '+(index+1)+' 条的难度或分数无效，支持 musicId / level / scoreMax、id / level_index / score 或 CHUNILIB 格式');
  }
  const clCombo=chunilib?(typeof parseChunilibCombo152==='function'?parseChunilibCombo152(node.clear??node.lamp??node.full_combo):null)||(typeof deduceChunilibComboFromOp152==='function'?deduceChunilibComboFromOp152(score,Number(node.const??node.constant),node.op):null):null;
  const combo=native?(sdhdJsonBool305(node.isAllJustice)&&score>=1000000?'alljustice':sdhdJsonBool305(node.isFullCombo)&&score>0?'fullcombo':null):(chunilib?clCombo:node.full_combo);
  const nativeChain=native&&Number.isInteger(nativeFcInt)?(nativeFcInt===3?'fullchainrainbow':nativeFcInt===2?'fullchain2':nativeFcInt===1?'fullchain':null):null;
  const item={id,level_index,score,full_combo:score===1010000?'alljusticecritical':CSV_COMBOS.includes(combo)?combo:null,full_chain:CSV_CHAINS.includes(node.full_chain)?node.full_chain:nativeChain};
  if(rawName)item.song_name=rawName;
  if(node.manual===true||node.entered===true)item.entered=true;
  if(level_index===5){
   const rawLv=!native&&typeof node.level==='string'?node.level.trim().slice(0,24):'';
   if(rawLv||rawWeKanji||(rawWeStar!==undefined&&rawWeStar!==null&&rawWeStar!=='')){
    const parsed=typeof parseWELevelMeta142==='function'?parseWELevelMeta142(rawLv,rawWeKanji,rawWeStar):{kanji:rawWeKanji||null,star:Number.isInteger(Number(rawWeStar))&&Number(rawWeStar)>=1&&Number(rawWeStar)<=5?Number(rawWeStar):null,level:rawLv||(rawWeKanji?rawWeKanji:'WE')};
    if(parsed.level)item.level=parsed.level;
    if(parsed.kanji)item.kanji=parsed.kanji;
    if(parsed.star!=null)item.star=parsed.star;
   }
  }
  // Only the existing explicit unlock fields establish eligibility for OP.
  // A native export's isLock flag is kept as metadata, without guessing its meaning.
  if(typeof node.isLock==='boolean')item.isLock=node.isLock;
  else if(native&&(node.isLock==='true'||node.isLock==='false'))item.isLock=node.isLock==='true';
  if(native&&Number.isInteger(nativeFcInt))item.native_full_chain=nativeFcInt;
  if(node.is_locked===true||node.unlocked===false)item.is_locked=true;
  else if(node.is_locked===false||node.unlocked===true){item.is_locked=false;item.unlocked=true;}
  const previous=scores.get(k);
  if(previous){
   merged++;
   scores.set(k,{...mergeImportedRecord(previous,item),...(previous.is_locked||item.is_locked?{is_locked:true}:{})});
  }else scores.set(k,item);
 }
 const filteredRecents=Array.isArray(recents)&&recents.length
  ?recents.filter(r=>!chartKeys||chartKeys.has(r.id+':'+r.level_index)||(r.level_index===5&&(chartKeys.has(r.id+':5')||(r.id>=8000&&r.id<99999)))).slice(0,5000)
  :undefined;
 return {
  scores:[...scores.values()],
  merged,
  skipped,
  player,
  ...(characters?.length?{characters}:{}),
  ...(filteredRecents?.length?{recents:filteredRecents}:{}),
  ...(Array.isArray(trophyIds)&&trophyIds.length?{trophyIds}:{}),
  ...(penguinOutfit&&Object.keys(penguinOutfit).length?{penguinOutfit}:{})
 };
}

function jsonCatalogIndex(data){
 const charts=new Set(),reg=typeof catalogBaseRegion==='function'?catalogBaseRegion(data):'cn';
 for(const song of [...(data.songs||[]),...(data.deletedSongs||[]),...(data.worldsEndSongs||[])]){
  if(song.disabled||!eligible(song.release_date,reg))continue;
  for(const d of song.difficulties||[]){
   if(d.difficulty<0||d.difficulty>5||!eligible(d.release_date,reg))continue;
   charts.add(song.id+':'+d.difficulty);
  }
 }
 return charts;
}

async function importScoreJSON(file,text){
 if(!siteUser){show('bindDialog');return;}
 if(!file)return;
 if(file.size>MAX_SCORE_JSON_BYTES)throw Error('JSON 文件不能超过 50 MB');
 const ownerId=siteUser.id;
 const parsed=await parseScoreJSONAsync(text??await file.text());
 if(siteUser?.id!==ownerId)throw Error('账号已切换，请重新选择文件');
 const jpVer=typeof defaultConstantVersion==='function'?defaultConstantVersion('jp'):25500;
 const jpVerLabel=(typeof CONSTANT_VERSIONS!=='undefined'&&CONSTANT_VERSIONS.find(v=>v.version===jpVer)?.label)||'MATE PLUS';
 const cnCatalog=await fetchQueryCatalog('cn',24500);
 const cn=jsonCatalogIndex(cnCatalog);
 let jpCatalog=null;
 if(parsed.chunilib&&parsed.records.some(r=>r.chunilib&&!Number.isSafeInteger(r.id))){
  jpCatalog=await fetchQueryCatalog('jp',jpVer).catch(()=>null);
  const allSongs=[...(jpCatalog?.songs||[]),...(jpCatalog?.deletedSongs||[]),...(jpCatalog?.worldsEndSongs||[]),...(cnCatalog?.songs||[])];
  parsed.records=resolveChunilibJsonRecords152(parsed.records,allSongs);
 }
 const candidates=parsed.records.filter(r=>Number.isSafeInteger(r.id)&&r.id>=0&&Number.isInteger(r.level_index)&&r.level_index>=0&&r.level_index<5&&!cn.has(key(r)));
 let region='cn',target=cn,jpDelIds=new Set();
 if(candidates.length){
  if(!jpCatalog)jpCatalog=await fetchQueryCatalog('jp',jpVer);
  const jp=jsonCatalogIndex(jpCatalog);
  jpDelIds=new Set((jpCatalog?.deletedSongs||[]).map(s=>Number(s.id)));
  if(candidates.some(r=>jp.has(key(r)))){region=typeof libraryRegion==='string'&&libraryRegion==='jp_all'?'jp_all':'jp';target=jp;}
 }
 if(siteUser?.id!==ownerId)throw Error('账号已切换，请重新选择文件');
 const {scores,merged,skipped,player,characters,recents,trophyIds,penguinOutfit}=normalizeScoreJSON(parsed,target);
 const activeCat=region==='cn'?cnCatalog:(jpCatalog||cnCatalog);
 const songTitleMap=new Map([...(activeCat?.songs||[]),...(activeCat?.deletedSongs||[]),...(activeCat?.worldsEndSongs||[])].map(s=>[Number(s.id),String(s.title||'')]));
 for(const r of scores){
  if(r.level_index===5&&!r.song_name){
   const t=songTitleMap.get(Number(r.id));
   if(t)r.song_name=t;
  }
 }
 const deletedCount=scores.filter(r=>jpDelIds.has(Number(r.id))).length;
 if(deletedCount>0&&region==='jp'){region='jp_all';await fetchQueryCatalog('jp_all',jpVer).catch(()=>{});}
 if(!scores.length){toast('没有可导入的成绩 · 已跳过 '+skipped+' 条曲库未收录记录');return;}
 const format=parsed.chunilib?'chunilib-json':'json';
 const name=typeof player?.name==='string'&&player.name.trim()||file.name.replace(/\.json$/i,'').trim()||(parsed.chunilib?'CHUNILIB 成绩':'JSON 成绩');
 if(typeof reviewFileImport==='function')return reviewFileImport({format,name:name.slice(0,64),player,scores,characters,recents,trophyIds,penguinOutfit,merged,skipped,deletedCount,region,fileName:file.name,history:parsed.history,card:parsed.card});
 const now=Date.now(),a={key:'import-'+now,ownerId,player:{...player,name:name.slice(0,64)},scores,...(characters?.length?{characters}:{}),...(recents?.length?{recents}:{}),time:now,jsonCatalog:region};
 accounts.push(a);
 activate(a);
 $('#bindDialog').close();
 goto('records');
 const details=[region==='jp_all'?'日服+删除曲 · '+jpVerLabel:region==='jp'?'日服曲库 · '+jpVerLabel:'',merged?'合并 '+merged+' 条重复记录':'',skipped?'已跳过 '+skipped+' 条曲库未收录记录':''].filter(Boolean);
 toast('已导入 '+scores.length+' 张谱面'+(details.length?' · '+details.join(' · '):''));
}

// Private-server exports also carry every play. The card number stays beside the result and is never part of it.
function readExportJSON(text){
 const data=scoreJSONData(text),shape=playExportShape(data);
 const parsed=readScoreJSON(text,shape?.format==='shironet'?shape.data:data);
 const history=shape&&playHistoryFromExport(shape);
 return history?.stats.plays?{...parsed,history,card:playExportCard(data)}:parsed;
}

// Parse large unrelated export sections away from the UI thread when available.
async function parseScoreJSONAsync(text){
 if(typeof Worker==='undefined'||typeof URL==='undefined'||typeof Blob==='undefined'||text.length<500000)return readExportJSON(text);
 let worker,url;
 try{
  const helpers=[equippedCharacterLevel,normalizeOwnedCharacters137,chainRank,sdhdJsonBool305,playExportCard,playExportShape,playFileClean,playFileInt,playFileTime,playFileColumns,playFileHistory,playFileVersion,risingVersions,playHistoryFromExport,scoreJSONData,readScoreJSON,readExportJSON];
  url=URL.createObjectURL(new Blob(['const MAX_SCORE_JSON_BYTES='+MAX_SCORE_JSON_BYTES+',FULL_CHAIN_ORDER='+JSON.stringify(FULL_CHAIN_ORDER)+',CONSTANT_VERSIONS='+JSON.stringify(CONSTANT_VERSIONS)+';\n'+helpers.join('\n')+'\nself.onmessage=e=>{try{self.postMessage({value:readExportJSON(e.data)})}catch(err){self.postMessage({error:err.message})}}'],{type:'text/javascript'}));
  worker=new Worker(url);
  return await new Promise((resolve,reject)=>{worker.onmessage=e=>e.data.error?reject(Error(e.data.error)):resolve(e.data.value);worker.onerror=()=>reject(Error('JSON 解析失败，请检查文件内容'));worker.postMessage(text)});
 }catch(e){if(!worker)return readExportJSON(text);throw e;}finally{worker?.terminate();if(url)URL.revokeObjectURL(url);}
}
