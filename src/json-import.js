const MAX_SCORE_JSON_BYTES=50_000_000;

// Read the score list without retaining unrelated parts of a full player export.
function readScoreJSON(text){
 if(typeof text!=='string'||text.length>MAX_SCORE_JSON_BYTES)throw Error('JSON 文件不能超过 50 MB');
 const input=text.replace(/^\uFEFF/,'').trim();
 let data;
 try{data=JSON.parse(input);}
 catch{
  // A record copied out of an array can still have its separating comma.
  if(!input.endsWith(','))throw Error('JSON 格式有误，请检查文件中的括号和逗号');
  try{data=JSON.parse(input.slice(0,-1));}
  catch{throw Error('JSON 格式有误，请检查文件中的括号和逗号');}
 }
 const records=[];
 let chunilibDetected=false;
 const parseDiffStr=raw=>{
  if(Number.isInteger(raw))return raw;
  const s=String(raw??'').trim().toLowerCase(),a=s.replace(/[\s'’_-]/g,'');
  if(/^[0-5]$/.test(s))return Number(s);
  const m={basic:0,bas:0,advanced:1,adv:1,expert:2,exp:2,master:3,mas:3,ultima:4,ult:4,worldsend:5,we:5};
  return Object.hasOwn(m,a)?m[a]:undefined;
 };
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
  const [id,level_index,score]=native?[node.musicId??musicId,node.level,node.scoreMax]:[node.id,node.level_index,node.score];
  records.push({id,level_index,score,node,native});
 };
 visit(data);
 if(!records.length)throw Error('JSON 文件没有可导入的成绩');
 const userData=data.userData??data.data?.userData;
 const rawPlayer=data.player??data.data?.player??data.playerStats??data.profile;
 const player=rawPlayer?{...rawPlayer}:userData&&Object.fromEntries(['level','reborn_count','friend_code'].filter(k=>userData[k]!=null).map(k=>[k,userData[k]]))||{};
 if(player.reborn_count==null&&Number.isInteger(userData?.reincarnationNum)&&userData.reincarnationNum>=0)player.reborn_count=userData.reincarnationNum;
 const rawChara=rawPlayer?.character?.id??rawPlayer?.character_id??rawPlayer?.chara_id??userData?.characterId??data.characterId??data.character?.id;
 const charaList=Array.isArray(data.userCharacterList)?data.userCharacterList:Array.isArray(data.data?.userCharacterList)?data.data.userCharacterList:Array.isArray(data.characters)?data.characters:Array.isArray(data.data?.characters)?data.data.characters:null;
 if(rawChara!==null&&rawChara!==undefined&&rawChara!==''&&Number.isInteger(Number(rawChara))&&Number(rawChara)>=0){
  const charaId=Number(rawChara);
  const matchedChara=charaList?.find(c=>c&&Number(c.characterId??c.id)===charaId);
  const level=(typeof equippedCharacterLevel==='function'?equippedCharacterLevel(rawPlayer):null)??(typeof equippedCharacterLevel==='function'&&matchedChara?equippedCharacterLevel({character:{level:matchedChara.level}}):null);
  player.character=level===null?{id:charaId}:{id:charaId,level};
 }
 const characters=charaList&&typeof normalizeOwnedCharacters137==='function'?normalizeOwnedCharacters137(charaList,player):undefined;
 const rawCeBase=rawPlayer?.class_emblem?.base??rawPlayer?.classEmblemBase??userData?.classEmblemBase;
 const rawCeMedal=rawPlayer?.class_emblem?.medal??rawPlayer?.classEmblemMedal??userData?.classEmblemMedal;
 const ceBase=Number.isInteger(Number(rawCeBase))&&Number(rawCeBase)>=1&&Number(rawCeBase)<=6?Number(rawCeBase):0;
 const ceMedal=Number.isInteger(Number(rawCeMedal))&&Number(rawCeMedal)>=1&&Number(rawCeMedal)<=6?Number(rawCeMedal):0;
 if(ceBase||ceMedal)player.class_emblem={base:ceBase,medal:ceMedal};
 const name=[player?.name,player?.playerName,data.userData?.userName,data.data?.userData?.userName].find(s=>typeof s==='string'&&s.trim());
 return {records,chunilib:chunilibDetected,player:name?{...player,name}:Object.keys(player).length?player:undefined,...(characters?.length?{characters}:{})};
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

function normalizeScoreJSON({records,player,characters},chartKeys){
 const scores=new Map();
 let skipped=0,merged=0;
 for(const [index,{id,level_index,score,node,native,chunilib}] of records.entries()){
  if(chunilib&&(score<0||!Number.isFinite(score))){skipped++;continue;}
  if(!Number.isSafeInteger(id)||id<0){skipped++;continue;}
  if(native&&score===0&&(node.playCount===0||(node.playCount==null&&!node.isSuccess&&!node.isFullCombo&&!node.isAllJustice&&!node.fullChain))){skipped++;continue;}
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
  const combo=native?(node.isAllJustice===true?'alljustice':node.isFullCombo===true?'fullcombo':null):(chunilib?clCombo:node.full_combo);
  const nativeChain=native&&Number.isInteger(node.fullChain)?(node.fullChain===2?'fullchain2':node.fullChain===1?'fullchain':null):null;
  const item={id,level_index,score,full_combo:score===1010000?'alljusticecritical':CSV_COMBOS.includes(combo)?combo:null,full_chain:CSV_CHAINS.includes(node.full_chain)?node.full_chain:nativeChain};
  if(rawName)item.song_name=rawName;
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
  if(native&&Number.isInteger(node.fullChain))item.native_full_chain=node.fullChain;
  if(node.is_locked===true||node.unlocked===false)item.is_locked=true;
  else if(node.is_locked===false||node.unlocked===true){item.is_locked=false;item.unlocked=true;}
  const previous=scores.get(k);
  if(previous){
   merged++;
   scores.set(k,{...mergeImportedRecord(previous,item),...(previous.is_locked||item.is_locked?{is_locked:true}:{})});
  }else scores.set(k,item);
 }
 return {scores:[...scores.values()],merged,skipped,player,...(characters?.length?{characters}:{})};
}

function jsonCatalogIndex(data){
 const charts=new Set();
 for(const song of [...(data.songs||[]),...(data.deletedSongs||[])]){
  if(song.disabled||!eligible(song.release_date))continue;
  for(const d of song.difficulties){
   if(d.difficulty<0||d.difficulty>5||!eligible(d.release_date))continue;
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
 const cnCatalog=await fetchQueryCatalog('cn',24500);
 const cn=jsonCatalogIndex(cnCatalog);
 let jpCatalog=null;
 if(parsed.chunilib&&parsed.records.some(r=>r.chunilib&&!Number.isSafeInteger(r.id))){
  jpCatalog=await fetchQueryCatalog('jp',25000).catch(()=>null);
  const allSongs=[...(jpCatalog?.songs||[]),...(jpCatalog?.deletedSongs||[]),...(cnCatalog?.songs||[])];
  parsed.records=resolveChunilibJsonRecords152(parsed.records,allSongs);
 }
 const candidates=parsed.records.filter(r=>Number.isSafeInteger(r.id)&&r.id>=0&&Number.isInteger(r.level_index)&&r.level_index>=0&&r.level_index<5&&!cn.has(key(r)));
 let region='cn',target=cn,jpDelIds=new Set();
 if(candidates.length){
  if(!jpCatalog)jpCatalog=await fetchQueryCatalog('jp',25000);
  const jp=jsonCatalogIndex(jpCatalog);
  jpDelIds=new Set((jpCatalog?.deletedSongs||[]).map(s=>Number(s.id)));
  if(candidates.some(r=>jp.has(key(r)))){region=typeof libraryRegion==='string'&&libraryRegion==='jp_all'?'jp_all':'jp';target=jp;}
 }
 if(siteUser?.id!==ownerId)throw Error('账号已切换，请重新选择文件');
 const {scores,merged,skipped,player,characters}=normalizeScoreJSON(parsed,target);
 const deletedCount=scores.filter(r=>jpDelIds.has(Number(r.id))).length;
 if(deletedCount>0&&region==='jp'){region='jp_all';await fetchQueryCatalog('jp_all',25000).catch(()=>{});}
 if(!scores.length){toast('没有可导入的成绩 · 已跳过 '+skipped+' 条曲库未收录记录');return;}
 const format=parsed.chunilib?'chunilib-json':'json';
 const name=typeof player?.name==='string'&&player.name.trim()||file.name.replace(/\.json$/i,'').trim()||(parsed.chunilib?'CHUNILIB 成绩':'JSON 成绩');
 if(typeof reviewFileImport==='function')return reviewFileImport({format,name:name.slice(0,64),player,scores,characters,merged,skipped,deletedCount,region,fileName:file.name});
 const now=Date.now(),a={key:'import-'+now,ownerId,player:{...player,name:name.slice(0,64)},scores,...(characters?.length?{characters}:{}),time:now,jsonCatalog:region};
 accounts.push(a);
 activate(a);
 $('#bindDialog').close();
 goto('records');
 const details=[region==='jp_all'?'日服+删除曲 · MATE':region==='jp'?'日服曲库 · MATE':'',merged?'合并 '+merged+' 条重复记录':'',skipped?'已跳过 '+skipped+' 条曲库未收录记录':''].filter(Boolean);
 toast('已导入 '+scores.length+' 张谱面'+(details.length?' · '+details.join(' · '):''));
}

// Parse large unrelated export sections away from the UI thread when available.
async function parseScoreJSONAsync(text){
 if(typeof Worker==='undefined'||typeof URL==='undefined'||typeof Blob==='undefined'||text.length<500000)return readScoreJSON(text);
 let worker,url;
 try{
  const levelHelper=typeof equippedCharacterLevel==='function'?equippedCharacterLevel.toString():'function equippedCharacterLevel(player){const level=player?.character?.level;return Number.isSafeInteger(level)&&level>=1&&level<=200?level:null;}';
  const charaHelper=typeof normalizeOwnedCharacters137==='function'?normalizeOwnedCharacters137.toString():'';
  url=URL.createObjectURL(new Blob(['const MAX_SCORE_JSON_BYTES=50000000;\n'+levelHelper+'\n'+charaHelper+'\n'+readScoreJSON.toString()+'\nself.onmessage=e=>{try{self.postMessage({value:readScoreJSON(e.data)})}catch(err){self.postMessage({error:err.message})}}'],{type:'text/javascript'}));
  worker=new Worker(url);
  return await new Promise((resolve,reject)=>{worker.onmessage=e=>e.data.error?reject(Error(e.data.error)):resolve(e.data.value);worker.onerror=()=>reject(Error('JSON 解析失败，请检查文件内容'));worker.postMessage(text)});
 }catch(e){if(!worker)return readScoreJSON(text);throw e;}finally{worker?.terminate();if(url)URL.revokeObjectURL(url);}
}
