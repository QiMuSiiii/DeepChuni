// Private-server read-only score & collection sync (RinNET / ShiroNet / MuNET).
// Keychips and bridge secrets stay strictly in server environment secrets.

const PRIVATE_SERVER_SPECS={
 rinnet:{key:'rinnet',label:'RinNET',providerLabel:'RinNET 私服',regionLabel:'日服 (RinNET)',fcPrefix:'rin-',defaultName:'RinNET 玩家'},
 shironet:{key:'shironet',label:'ShiroNet',providerLabel:'ShiroNet 私服',regionLabel:'日服 (ShiroNet)',fcPrefix:'shiro-',defaultName:'ShiroNet 玩家'},
 munet:{key:'munet',label:'MuNET',providerLabel:'MuNET 私服',regionLabel:'日服 (MuNET)',fcPrefix:'mu-',defaultName:'MuNET 玩家'}
};
function isPrivateCardProvider(provider){
 return provider==='rinnet'||provider==='shironet'||provider==='munet';
}
function privateCardUidFromFriendCode(provider,friendCode){
 const fc=String(friendCode||'');
 if(provider==='rinnet'&&/^rin-(\d+)$/.test(fc))return fc.slice(4);
 if(provider==='shironet'&&/^shiro-(\d+)$/.test(fc))return fc.slice(6);
 if(provider==='munet'&&/^mu-(\d+)$/.test(fc))return fc.slice(3);
 return '';
}

async function rinnetBridgeSignature(secret, ts, accessCode){
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(String(secret)),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const sig=await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(String(ts)+'.'+String(accessCode)));
 return [...new Uint8Array(sig)].map(b=>b.toString(16).padStart(2,'0')).join('');
}

function rinBool305(v){
 if(typeof v==='boolean')return v;
 if(typeof v==='number')return v!==0;
 if(typeof v==='string'){const s=v.trim().toLowerCase();return s==='true'||s==='1';}
 return false;
}

function rinnetClearFromSuccess(v,score){
 const map={0:'failed',1:'clear',2:'hard',3:'brave',4:'absolute',5:'catastrophy',6:'catastrophy'};
 if(Object.hasOwn(map,Number(v)))return map[Number(v)];
 return score>=800000?'clear':'failed';
}

function rinnetFullChain(v){
 const n=Number(v);
 if(n===3)return 'fullchainrainbow';
 if(n===2)return 'fullchain';
 if(n===1)return 'fullchain2';
 return null;
}

function rinnetRankOf(score){
 return [['sssp',1009000],['sss',1007500],['ssp',1005000],['ss',1000000],['sp',990000],['s',975000],['aaa',950000],['aa',925000],['a',900000],['bbb',800000],['bb',700000],['b',600000],['c',500000],['d',0]].find(x=>score>=x[1])?.[0]||'d';
}

function buildRinnetSongMap(jpCat=null){
 const byId=new Map();
 const add=list=>{for(const s of list||[])if(Number.isInteger(Number(s?.id))&&!byId.has(Number(s.id)))byId.set(Number(s.id),s);};
 add(jpCat?.songs);
 add(jpCat?.worldsEndSongs);
 add(CATALOG?.songs);
 add(DELETED_SONGS_JP?.songs);
 return byId;
}

function buildRinnetTrophyMap305(){
 const trophyCat=typeof ownedTrophyCatalog109==='function'?ownedTrophyCatalog109():[];
 const trophyById=new Map();
 for(const t of trophyCat)if(Number.isInteger(Number(t?.id))){
  trophyById.set(Number(t.id),t);
  if(Number.isSafeInteger(t.legacyId))trophyById.set(t.legacyId,t);
 }
 if(typeof PROFILE_TROPHIES!=='undefined'&&Array.isArray(PROFILE_TROPHIES)){
  for(const pt of PROFILE_TROPHIES){
   const tid=Number(pt?.id);
   if(!Number.isInteger(tid)||tid<=0)continue;
   const prev=trophyById.get(tid);
   if(!prev)trophyById.set(tid,{id:tid,name:pt.name,color:pt.color||'image',...(pt.art?{art:pt.art}:{})});
   else if(pt.art&&!prev.art)trophyById.set(tid,{...prev,art:pt.art});
  }
 }
 return trophyById;
}

function resolveTrophyListFromIds305(rawTrophyIds,extraEquipped=[],trophyById=null){
 const map=trophyById||buildRinnetTrophyMap305();
 const ownedTrophies=[],seenTrophies=new Set();
 for(const tidRaw of (Array.isArray(rawTrophyIds)?rawTrophyIds:[]).slice(0,15000)){
  const tid=Number(tidRaw);
  if(!Number.isInteger(tid)||tid<=0||seenTrophies.has(tid))continue;
  const meta=map.get(tid);
  if(!meta)continue;
  seenTrophies.add(tid);
  ownedTrophies.push({id:meta.id,name:meta.name,color:meta.color||'normal',...(meta.group?{group:meta.group}:{}),...(meta.art?{art:meta.art}:{})});
 }
 for(const eqT of extraEquipped){
  if(eqT&&Number.isInteger(eqT.id)&&eqT.id>0&&!seenTrophies.has(eqT.id)){seenTrophies.add(eqT.id);ownedTrophies.push(eqT);}
 }
 return ownedTrophies;
}

function normalizeRinnetPayload(raw,env,serverKey='rinnet',jpCat=null){
 const spec=PRIVATE_SERVER_SPECS[serverKey]||PRIVATE_SERVER_SPECS.rinnet;
 const ud=raw?.userData&&typeof raw.userData==='object'?raw.userData:{};
 const userId=String(raw?.userId||'').replace(/\D+/g,'');
 if(!userId)throw new AppError(`${spec.label} 未返回有效的玩家标识`,502,'RINNET_INCOMPLETE');
 const songById=buildRinnetSongMap(jpCat);
 const avatarLookup=typeof buildAvatarLookup224==='function'?buildAvatarLookup224():{byGameId:new Map()};
 const trophyById=buildRinnetTrophyMap305();

 const rawScores=Array.isArray(raw.scores)?raw.scores:[];
 const scoreMap=new Map();
 const lampRank={fullcombo:1,alljustice:2,alljusticecritical:3};
 for(const item of rawScores.slice(0,25000)){
  const id=Number(item?.musicId??item?.id);
  const lv=Number(item?.level??item?.level_index);
  const sc=Number(item?.scoreMax??item?.score);
  if(!Number.isInteger(id)||!Number.isInteger(lv)||lv<0||lv>5||!Number.isFinite(sc)||sc<0||sc>1010000)continue;
  const score=Math.round(sc);
  const playCnt=Number(item?.playCount);
  const succCnt=Number(item?.isSuccess);
  // Skip unplayed 0-score unlock placeholders returned by ARTEMiS GetUserMusicApi
  if(score===0&&!(Number.isFinite(playCnt)&&playCnt>0)&&!(Number.isFinite(succCnt)&&succCnt>0))continue;
  const song=songById.get(id)||null;
  const diffMeta=(song?.difficulties||[]).find(d=>Number(d.difficulty)===lv)||null;
  const isAJC=score===1010000;
  const isAJ=!isAJC&&rinBool305(item?.isAllJustice)&&score>=1000000;
  const isFC=!isAJC&&!isAJ&&rinBool305(item?.isFullCombo)&&score>0;
  const fullCombo=isAJC?'alljusticecritical':isAJ?'alljustice':isFC?'fullcombo':null;
  const fullChain=rinnetFullChain(item?.fullChain);
  const clear=rinnetClearFromSuccess(item?.isSuccess,score);
  const rec={
   id,
   song_name:song?.title||('曲目 #'+id),
   level:diffMeta?.level||(lv===5?'WE':''),
   level_index:lv,
   score,
   rank:rinnetRankOf(score),
   full_combo:fullCombo,
   full_chain:fullChain,
   clear,
   ...(Number.isInteger(playCnt)&&playCnt>0?{play_count:playCnt}:{}),
   ...(lv===5&&diffMeta?.kanji?{kanji:diffMeta.kanji}:{}),
   ...(lv===5&&diffMeta?.star!=null?{star:diffMeta.star}:{}),
   ...(lv===5&&diffMeta?.origin_id!=null?{origin_id:diffMeta.origin_id}:{})
  };
  const k=id+':'+lv,prev=scoreMap.get(k);
  if(!prev)scoreMap.set(k,rec);
  else scoreMap.set(k,{
   ...prev,
   score:Math.max(prev.score,rec.score),
   rank:rec.score>=prev.score?rec.rank:prev.rank,
   full_combo:(lampRank[rec.full_combo]||0)>(lampRank[prev.full_combo]||0)?rec.full_combo:prev.full_combo,
   full_chain:betterChain(prev.full_chain,rec.full_chain)
  });
 }
 const scores=[...scoreMap.values()];

 const rawRecents=Array.isArray(raw.recents)?raw.recents:[];
 const recents=[],recentsChallengeSeq=[];
 for(const item of rawRecents.slice(0,50)){
  const fields=[item?.musicId??item?.id,item?.level??item?.difficultId??item?.level_index,item?.score];
  const [id,lv,score]=fields.map(Number);
  if(fields.some(v=>typeof v!=='number'&&!(typeof v==='string'&&/^\d+$/.test(v)))||
     ![id,lv,score].every(Number.isSafeInteger)||id<0||lv<0||lv>5||score<0||score>1010000){
   recentsChallengeSeq.push(null);
   continue;
  }
  recentsChallengeSeq.push(recents.length);
  const playTime=item.play_time??item.playTime??item.userPlayDate??item.user_play_date;
  const song=songById.get(id)||null;
  const diffMeta=(song?.difficulties||[]).find(d=>Number(d.difficulty)===lv)||null;
  const rAJC=score===1010000;
  const rAJ=!rAJC&&rinBool305(item?.isAllJustice)&&score>=1000000;
  const rFC=!rAJC&&!rAJ&&rinBool305(item?.isFullCombo)&&score>0;
  recents.push({
   id,
   song_name:song?.title||('曲目 #'+id),
   level:diffMeta?.level||(lv===5?'WE':''),
   level_index:lv,
   score,
   ...(playTime!=null?{play_time:playTime}:{}),
   rank:rinnetRankOf(score),
   full_combo:rAJC?'alljusticecritical':rAJ?'alljustice':rFC?'fullcombo':null,
   full_chain:rinnetFullChain(item?.fullChain??item?.fullChainKind),
   clear:item?.isClear!=null?(rinBool305(item.isClear)?'clear':'failed'):(score>=800000?'clear':'failed')
  });
 }

 const rawChars=Array.isArray(raw.characters)?raw.characters:[];
 const charById=new Map();
 for(const c of rawChars.slice(0,4000)){
  const baseId=Number(c?.id??c?.characterId);
  const assignId=Number(c?.assignIllust);
  const cid=Number.isInteger(assignId)&&assignId>0?assignId:baseId;
  if(!Number.isInteger(cid)||cid<0)continue;
  const lv=Number(c?.level);
  const level=Number.isInteger(lv)&&lv>=1&&lv<=200?lv:1;
  const av=avatarLookup.byGameId.get(cid)||avatarLookup.byGameId.get(baseId)||null;
  const entry=av?{id:cid,level}:{id:cid,name:'角色 #'+cid,level};
  const prev=charById.get(cid);
  if(!prev||entry.level>prev.level)charById.set(cid,entry);
 }
 const characters=[...charById.values()].sort((a,b)=>b.level-a.level||a.id-b.id);

 const hasRawIllust=ud.charaIllustId!==undefined&&ud.charaIllustId!==null&&ud.charaIllustId!=='';
 const hasRawBase=ud.characterId!==undefined&&ud.characterId!==null&&ud.characterId!=='';
 const eqCharaIllust=hasRawIllust?Number(ud.charaIllustId):-1;
 const eqCharaBase=hasRawBase?Number(ud.characterId):-1;
 const eqCharaId=Number.isInteger(eqCharaIllust)&&eqCharaIllust>0?eqCharaIllust:(Number.isInteger(eqCharaBase)&&eqCharaBase>=0?eqCharaBase:(Number.isInteger(eqCharaIllust)&&eqCharaIllust===0?0:-1));
 const rawEqName=typeof ud.characterName==='string'?ud.characterName.trim():'';
 const eqAv=(eqCharaId>=0?(avatarLookup.byGameId.get(eqCharaId)||avatarLookup.byGameId.get(eqCharaBase)):null)||(rawEqName&&typeof matchAvatarByCharacterName==='function'?matchAvatarByCharacterName(rawEqName):null);
 const matchedChar=eqCharaId>=0?(charById.get(eqCharaId)||charById.get(eqCharaBase)||null):null;
 const equippedChar=matchedChar
  ?{id:matchedChar.id,name:eqAv?.name||rawEqName||matchedChar.name||('角色 #'+matchedChar.id),level:matchedChar.level}
  :(eqCharaId>=0?{id:eqCharaId,name:eqAv?.name||rawEqName||('角色 #'+eqCharaId),level:1}:(rawEqName?{name:eqAv?.name||rawEqName,level:1}:null));

 const resolveRinTrophy=rawId=>{
  if(rawId===null||rawId===undefined||rawId==='')return null;
  const tid=Number(rawId);
  if(!Number.isInteger(tid)||tid<=0)return null;
  const meta=trophyById.get(tid);
  if(!meta)return {id:tid,name:'称号 #'+tid,color:'normal'};
  const color=meta.color||'normal';
  return {id:meta.id,name:meta.name,color,...(meta.group?{group:meta.group}:{}),...(meta.art?{art:meta.art}:{})};
 };
 const equippedTrophy=resolveRinTrophy(ud.trophyId);
 const equippedTrophySub1=resolveRinTrophy(ud.trophyIdSub1);
 const equippedTrophySub2=resolveRinTrophy(ud.trophyIdSub2);

 const ownedTrophies=resolveTrophyListFromIds305(raw.trophyIds,[equippedTrophy,equippedTrophySub1,equippedTrophySub2],trophyById);

 const ratingRaw=Number(ud.playerRating);
 const ratingVal=Number.isFinite(ratingRaw)&&ratingRaw>0?Number((ratingRaw/100).toFixed(2)):0;
 const opRaw=Number(ud.overPowerPoint);
 const opVal=Number.isFinite(opRaw)&&opRaw>=0?Number((opRaw/100).toFixed(2)):null;
 const opRateRaw=Number(ud.overPowerRate);
 const opPctVal=Number.isFinite(opRateRaw)&&opRateRaw>=0?Number((opRateRaw/100).toFixed(2)):null;
 const lvNum=Number(ud.level);
 const rebornNum=Number(ud.reincarnationNum);
 const ceBase=Number(ud.classEmblemBase)||0;
 const ceMedal=Number(ud.classEmblemMedal)||0;

 const penguinOutfit={};
 const pgFields=[['wear','avatarWear'],['head','avatarHead'],['face','avatarFace'],['skin','avatarSkin'],['item','avatarItem'],['front','avatarFront'],['back','avatarBack']];
 for(const [slot,key] of pgFields){
  const v=Number(ud[key]);
  if(Number.isInteger(v)&&v>0&&v<99999999)penguinOutfit[slot]=v;
 }

 const nowIso=new Date().toISOString();
 const player={
  name:String(ud.userName||spec.defaultName).replace(/[\p{Cc}]/gu,'').trim().slice(0,48)||spec.defaultName,
  friend_code:spec.fcPrefix+userId,
  rating:ratingVal,
  rating_possession:'normal',
  ...(Number.isInteger(lvNum)&&lvNum>=1&&lvNum<=999?{level:lvNum}:{}),
  ...(Number.isInteger(rebornNum)&&rebornNum>=0&&rebornNum<=99?{reborn_count:rebornNum,reincarnation:rebornNum}:{}),
  ...(opVal!=null?{over_power:opVal}:{}),
  ...(opPctVal!=null?{over_power_progress:opPctVal}:{}),
  ...(Number.isInteger(Number(ud.playCount))&&Number(ud.playCount)>=0?{total_play_count:Number(ud.playCount)}:{}),
  ...(ceBase>0||ceMedal>0?{class_emblem:{base:ceBase,medal:ceMedal}}:{}),
  ...(equippedTrophy?{trophy:equippedTrophy}:{}),
  ...(equippedTrophySub1?{trophySub1:equippedTrophySub1}:{}),
  ...(equippedTrophySub2?{trophySub2:equippedTrophySub2}:{}),
  ...(equippedChar?{character:equippedChar}:{}),
  ...(opVal!=null||ud.lastPlayDate?{net:{board:null,op:opVal,opPct:opPctVal,lastPlay:ud.lastPlayDate||null}}:{})
 };

 return {
  player,
  scores,
  bests:null,
  recents,recentsChallengeSeq,
  characters,
  ...(Object.keys(penguinOutfit).length?{penguin:{outfit:penguinOutfit,source:spec.key,readAt:Date.now()}}:{}),
  _rinnetTrophies:ownedTrophies,
  jsonCatalog:'jp',
  meta:{
   provider:spec.providerLabel,
   authMethod:spec.key,
   sourceCategory:'private_card',
   privateServer:spec.key,
   region:spec.regionLabel,
   jsonCatalog:'jp',
   version:typeof defaultConstantVersion==='function'?defaultConstantVersion('jp'):25500,
   romVersion:ud.lastRomVersion||null,
   dataVersion:ud.lastDataVersion||null,
   readAt:nowIso,
   playerUploadedAt:ud.lastPlayDate||null,
   recentsStatus:recents.length?'ready':'empty',
   recentsReadAt:nowIso,
   charactersStatus:characters.length>1?'ready':(characters.length===1?'equipped_only':'empty'),
   charactersReadAt:nowIso,
   ownedCharacterCount:characters.length,
   ownedTrophyCount:ownedTrophies.length,
   warnings:[`${spec.label} 私服卡号数据可参与单曲排行榜，不计入国服总 OP / Rating 榜，成绩按日服 MATE PLUS 定数纳入站内统计。`]
  }
 };
}

async function persistRinnetExtras(sourceId,user,payload,env){
 if(!env?.DB||!sourceId||!payload)return;
 const trophies=Array.isArray(payload._rinnetTrophies)?payload._rinnetTrophies:[];
 if(trophies.length){
  let existingIds=new Set();
  try{
   const ex=await env.DB.prepare('SELECT trophy_id FROM source_trophies109 WHERE source_id=?').bind(sourceId).all();
   for(const r of (ex?.results||[]))existingIds.add(Number(r.trophy_id));
  }catch{}
  const missing=existingIds.size?trophies.filter(t=>!existingIds.has(Number(t.id))):trophies;
  if(missing.length){
   const batchSize=1000,stmts=[];
   for(let i=0;i<missing.length;i+=batchSize){
    const slice=missing.slice(i,i+batchSize);
    stmts.push(env.DB.prepare(`INSERT INTO source_trophies109(source_id,trophy_id,trophy)
     SELECT ?,json_extract(value,'$.id'),value FROM json_each(?) WHERE 1
     ON CONFLICT(source_id,trophy_id) DO NOTHING`)
     .bind(sourceId,JSON.stringify(slice)));
   }
   if(stmts.length)await env.DB.batch(stmts).catch(()=>{});
  }
 }
 if(user?.id&&typeof syncSourceToUserCollections==='function'){
  const pTag=payload.penguin?.source||payload.meta?.authMethod||'rinnet';
  await syncSourceToUserCollections(env,user.id,{provider:pTag,mode:pTag},payload,{trophies}).catch(()=>{});
 }
 if(payload.penguin?.outfit&&Object.keys(payload.penguin.outfit).length&&user?.id&&user.preferences?.syncPenguinOutfit!==false){
  try{
   const uRow=await env.DB.prepare('SELECT preferences_json FROM users WHERE id=?').bind(user.id).first();
   let uPrefs={};try{uPrefs=JSON.parse(uRow?.preferences_json||'{}')||{};}catch{}
   const srcTag=payload.penguin.source||'rinnet';
   uPrefs.penguinOutfit={...payload.penguin.outfit,source:srcTag,syncedAt:Date.now()};
   await env.DB.prepare('UPDATE users SET preferences_json=? WHERE id=?').bind(JSON.stringify(uPrefs),user.id).run();
  }catch{}
 }
}

function rinnetDecodeChunked(buf){
 const out=[];
 let i=0;
 while(i<buf.length){
  let lineEnd=-1;
  for(let j=i;j<buf.length-1;j++){if(buf[j]===13&&buf[j+1]===10){lineEnd=j;break;}}
  if(lineEnd<0)break;
  const sizeHex=new TextDecoder().decode(buf.subarray(i,lineEnd)).split(';')[0].trim();
  const size=parseInt(sizeHex,16);
  if(!Number.isFinite(size)||size<=0)break;
  const start=lineEnd+2,end=start+size;
  if(end>buf.length)break;
  out.push(buf.subarray(start,end));
  i=end+2;
 }
 const total=out.reduce((s,a)=>s+a.length,0);
 const merged=new Uint8Array(total);
 let off=0;
 for(const a of out){merged.set(a,off);off+=a.length;}
 return merged;
}

const RIN_AIME_KEY_BYTES304=new TextEncoder().encode('Copyright(C)SEGA');
const RIN_ZERO_IV304=new Uint8Array(16);
let rinPowerOnMemo304={key:'',serverURI:'',tcpHost:'',expiresAt:0};

async function rinAesEcbEncrypt304(plain){
 const key=await crypto.subtle.importKey('raw',RIN_AIME_KEY_BYTES304,{name:'AES-CBC'},false,['encrypt']);
 const padLen=plain.length%16===0?0:(16-(plain.length%16));
 const padded=new Uint8Array(plain.length+padLen);
 padded.set(plain);
 const out=new Uint8Array(padded.length);
 for(let i=0;i<padded.length;i+=16){
  const enc=new Uint8Array(await crypto.subtle.encrypt({name:'AES-CBC',iv:RIN_ZERO_IV304},key,padded.subarray(i,i+16)));
  out.set(enc.subarray(0,16),i);
 }
 return out;
}

async function rinAesEcbDecrypt304(cipher){
 if(!cipher.length||cipher.length%16!==0)throw new Error('invalid aes block size');
 const key=await crypto.subtle.importKey('raw',RIN_AIME_KEY_BYTES304,{name:'AES-CBC'},false,['encrypt','decrypt']);
 const out=new Uint8Array(cipher.length);
 const two=new Uint8Array(32);
 const xblk=new Uint8Array(16);
 for(let i=0;i<cipher.length;i+=16){
  const c=cipher.subarray(i,i+16);
  for(let j=0;j<16;j++)xblk[j]=c[j]^16;
  const cPad=new Uint8Array(await crypto.subtle.encrypt({name:'AES-CBC',iv:RIN_ZERO_IV304},key,xblk)).subarray(0,16);
  two.set(c,0);two.set(cPad,16);
  const dec=new Uint8Array(await crypto.subtle.decrypt({name:'AES-CBC',iv:RIN_ZERO_IV304},key,two));
  out.set(dec,i);
 }
 return out;
}

async function rinZlibCompress304(bytes){
 const stream=new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate'));
 return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function rinZlibDecompress304(bytes){
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'));
 return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function rinGzipDecompress304(bytes){
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
 return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function rinResolveDirectServerURI304(rinHost,keychip){
 const cacheKey=rinHost+'|'+keychip;
 if(rinPowerOnMemo304.key===cacheKey&&rinPowerOnMemo304.serverURI&&Date.now()<rinPowerOnMemo304.expiresAt){
  return {serverURI:rinPowerOnMemo304.serverURI,tcpHost:rinPowerOnMemo304.tcpHost};
 }
 const rawBody=new TextEncoder().encode(`game_id=SDHD&ver=2.20&serial=${keychip}`);
 const comp=await rinZlibCompress304(rawBody);
 let bin='';for(let i=0;i<comp.length;i++)bin+=String.fromCharCode(comp[i]);
 const baseUrl=rinHost.includes('://')?rinHost:('http://'+rinHost);
 const res=await fetch(baseUrl.replace(/\/+$/,'')+'/sys/servlet/PowerOn',{
  method:'POST',
  headers:{'Content-Type':'text/plain'},
  body:btoa(bin),
  signal:AbortSignal.timeout(8000)
 });
 if(!res.ok)throw new Error('PowerOn HTTP '+res.status);
 const txt=(await res.text()).trim();
 const params=new URLSearchParams(txt);
 const uriStr=String(params.get('uri')||'').trim();
 const parsed=new URL(uriStr);
 if((parsed.protocol!=='http:'&&parsed.protocol!=='https:')||!parsed.hostname)throw new Error('invalid PowerOn uri');
 const serverURI=uriStr.replace(/\/+$/,'')+'/';
 const tcpHost=parsed.hostname;
 rinPowerOnMemo304={key:cacheKey,serverURI,tcpHost,expiresAt:Date.now()+600000};
 return {serverURI,tcpHost};
}

async function rinDirectLookupUid304(tcpHost,keychip,accessCode){
 const cleanKC=keychip.replace(/-/g,'');
 let kcHex='';
 for(let i=0;i<cleanKC.length;i++)kcHex+=cleanKC.charCodeAt(i).toString(16).padStart(2,'0');
 if(kcHex.length<30)kcHex='0'.repeat(30-kcHex.length)+kcHex;
 const reqHex='3ea1ab150f003000000153444844000005'+kcHex+accessCode+'000000000000';
 const padded=new Uint8Array(48);
 for(let i=0;i<reqHex.length&&i<96;i+=2)padded[i>>1]=parseInt(reqHex.slice(i,i+2),16);
 const enc=await rinAesEcbEncrypt304(padded);
 const sock=globalThis.__dcTcpConnect({hostname:tcpHost,port:22345});
 let timer=null;
 try{
  const ioPromise=(async()=>{
   const writer=sock.writable.getWriter();
   await writer.write(enc);
   writer.releaseLock();
   const reader=sock.readable.getReader();
   const chunks=[];let total=0;
   while(total<48){
    const {value,done}=await reader.read();
    if(done)break;
    if(value&&value.length){chunks.push(value);total+=value.length;if(total>=48)break;}
   }
   if(total<48)throw new Error('short AimeDB response '+total);
   const respBytes=new Uint8Array(Math.floor(total/16)*16);
   let off=0;
   for(const c of chunks){
    const take=Math.min(c.length,respBytes.length-off);
    if(take>0){respBytes.set(c.subarray(0,take),off);off+=take;}
   }
   const dec=await rinAesEcbDecrypt304(respBytes);
   const dv=new DataView(dec.buffer,dec.byteOffset,dec.byteLength);
   const uid32=dv.getUint32(32,true);
   if(uid32===0||uid32===0xffffffff){
    throw new AppError('RinNET 未找到该 20 位卡号，请确认卡号正确且已在 RinNET 游玩过',404,'RINNET_NOT_FOUND');
   }
   return String(uid32);
  })();
  const toPromise=new Promise((_,rej)=>{timer=setTimeout(()=>rej(new Error('AimeDB socket timeout')),8000);});
  return await Promise.race([ioPromise,toPromise]);
 }finally{
  if(timer)clearTimeout(timer);
  try{sock.close();}catch{}
 }
}

async function fetchRemainingPrivateMusicPages355(firstPage,fetchNextPage,maxPages=60){
 const allSongs=Array.isArray(firstPage?.userMusicList)?[...firstPage.userMusicList]:[];
 let nextIdx=String(firstPage?.nextIndex??'').trim();
 const seenNext=new Set(['0']);
 let pageCount=1;
 while(nextIdx&&/^\d+$/.test(nextIdx)&&Number(nextIdx)>0&&!seenNext.has(nextIdx)&&pageCount<maxPages){
  seenNext.add(nextIdx);
  const pageRes=await fetchNextPage(nextIdx);
  const list=Array.isArray(pageRes?.userMusicList)?pageRes.userMusicList:[];
  if(!list.length)break;
  for(const m of list)allSongs.push(m);
  nextIdx=String(pageRes?.nextIndex??'').trim();
  pageCount++;
 }
 return allSongs;
}

async function rinDirectPostServlet304(serverURI,endpoint,payload){
 const res=await fetch(serverURI+'ChuniServlet/'+endpoint,{
  method:'POST',
  headers:{'Content-Type':'application/json','Accept-Encoding':'gzip, deflate'},
  body:JSON.stringify(payload),
  signal:AbortSignal.timeout(12000)
 });
 if(!res.ok)throw new Error(`${endpoint} HTTP ${res.status}`);
 let raw=new Uint8Array(await res.arrayBuffer());
 if(raw.length>=2&&raw[0]===0x1f&&raw[1]===0x8b){
  raw=await rinGzipDecompress304(raw);
 }else if(raw.length>=2&&raw[0]===0x78&&(raw[1]===0x01||raw[1]===0x5e||raw[1]===0x9c||raw[1]===0xda)){
  raw=await rinZlibDecompress304(raw);
 }
 return JSON.parse(new TextDecoder().decode(raw));
}

async function rinDirectRead304(accessCode,env,opts={}){
 const keychip=String(env?.RINNET_KEYCHIP||'').trim();
 const rinHost=String(env?.RINNET_HOST||'ea.naominet.live').trim()||'ea.naominet.live';
 const {serverURI,tcpHost}=await rinResolveDirectServerURI304(rinHost,keychip);
 const knownUid=/^\d+$/.test(String(opts?.knownUserId||''))?String(opts.knownUserId):'';
 let uidStr=knownUid||await rinDirectLookupUid304(tcpHost,keychip,accessCode);
 const deferTrophies=Boolean(knownUid&&opts?.sourceId&&opts?.ctx&&typeof opts.ctx.waitUntil==='function'&&typeof opts.ctx.passThroughOnException==='function');
 let [udRes,musicRes,charRes,trophyRes,recentRes]=await Promise.all([
  rinDirectPostServlet304(serverURI,'GetUserDataApi',{userId:uidStr}),
  rinDirectPostServlet304(serverURI,'GetUserMusicApi',{userId:uidStr,nextIndex:'0',maxCount:'2147483647'}),
  rinDirectPostServlet304(serverURI,'GetUserCharacterApi',{userId:uidStr,nextIndex:'0',maxCount:'2147483647'}).catch(()=>null),
  deferTrophies?Promise.resolve(null):rinDirectPostServlet304(serverURI,'GetUserItemApi',{userId:uidStr,nextIndex:'30000000000',maxCount:'2147483647'}).catch(()=>null),
  rinDirectPostServlet304(serverURI,'GetUserRecentRatingApi',{userId:uidStr}).catch(()=>null)
 ]);
 if(knownUid&&(!udRes?.userData||typeof udRes.userData!=='object')){
  uidStr=await rinDirectLookupUid304(tcpHost,keychip,accessCode);
  [udRes,musicRes,charRes,recentRes]=await Promise.all([
   rinDirectPostServlet304(serverURI,'GetUserDataApi',{userId:uidStr}),
   rinDirectPostServlet304(serverURI,'GetUserMusicApi',{userId:uidStr,nextIndex:'0',maxCount:'2147483647'}),
   rinDirectPostServlet304(serverURI,'GetUserCharacterApi',{userId:uidStr,nextIndex:'0',maxCount:'2147483647'}).catch(()=>null),
   rinDirectPostServlet304(serverURI,'GetUserRecentRatingApi',{userId:uidStr}).catch(()=>null)
  ]);
 }
 const userData=udRes?.userData&&typeof udRes.userData==='object'?{...udRes.userData}:null;
 if(!userData)throw new Error('RinNET 未返回玩家资料');
 delete userData.accessCode;
 const allMusicList=await fetchRemainingPrivateMusicPages355(musicRes,nextIdx=>rinDirectPostServlet304(serverURI,'GetUserMusicApi',{userId:uidStr,nextIndex:nextIdx,maxCount:'2147483647'}));
 const scores=[];
 for(const m of allMusicList){
  for(const d of (Array.isArray(m?.userMusicDetailList)?m.userMusicDetailList:[])){
   const sc=Number(d?.scoreMax);
   if(sc===0&&!(Number(d?.playCount)>0)&&!(Number(d?.isSuccess)>0))continue;
   scores.push(d);
  }
 }
 const characters=Array.isArray(charRes?.userCharacterList)?charRes.userCharacterList.map(c=>({
  id:Number(c?.characterId)||0,
  level:Number(c?.level)||1,
  playCount:Number(c?.playCount)||0,
  assignIllust:Number(c?.assignIllust)||0
 })):[];
 const trophyIds=[];
 if(deferTrophies){
  opts.ctx.waitUntil((async()=>{
   try{
    const bgRes=await rinDirectPostServlet304(serverURI,'GetUserItemApi',{userId:uidStr,nextIndex:'30000000000',maxCount:'2147483647'});
    const bgIds=[];
    for(const it of (Array.isArray(bgRes?.userItemList)?bgRes.userItemList:[])){
     if(it&&rinBool305(it.isValid))bgIds.push(Number(it.itemId)||0);
    }
    if(bgIds.length){
     const bgTrophies=resolveTrophyListFromIds305(bgIds,[]);
     await persistRinnetExtras(opts.sourceId,null,{_rinnetTrophies:bgTrophies},env);
    }
   }catch{}
  })());
 }else{
  for(const it of (Array.isArray(trophyRes?.userItemList)?trophyRes.userItemList:[])){
   if(it&&rinBool305(it.isValid))trophyIds.push(Number(it.itemId)||0);
  }
 }
 const recents=Array.isArray(recentRes?.userRecentRatingList)?recentRes.userRecentRatingList:[];
 return {ok:true,userId:uidStr,userData,scores,characters,trophyIds,recents};
}

async function rinnetPostOverSocketOnce(bridgeUrl,ts,sig,bodyText,timeoutMs=16000){
 const u=new URL(bridgeUrl);
 const hostname=u.hostname;
 const port=Number(u.port||(u.protocol==='https:'?443:80));
 const path=(u.pathname||'/')+(u.search||'');
 const bodyBytes=new TextEncoder().encode(bodyText);
 const reqHead=[
  `POST ${path} HTTP/1.1`,
  'Host: localhost',
  'Content-Type: application/json',
  'Accept-Encoding: gzip',
  `Content-Length: ${bodyBytes.length}`,
  `X-DeepChuni-Timestamp: ${ts}`,
  `X-DeepChuni-Signature: ${sig}`,
  'Connection: close',
  '',
  ''
 ].join('\r\n');
 const reqHeadBytes=new TextEncoder().encode(reqHead);
 const reqAll=new Uint8Array(reqHeadBytes.length+bodyBytes.length);
 reqAll.set(reqHeadBytes,0);
 reqAll.set(bodyBytes,reqHeadBytes.length);

 const sock=globalThis.__dcTcpConnect({hostname,port});
 let timer=null;
 try{
  const readPromise=(async()=>{
   const writer=sock.writable.getWriter();
   await writer.write(reqAll);
   writer.releaseLock();
   const reader=sock.readable.getReader();
   const chunks=[];
   let total=0;
   while(true){
    const {value,done}=await reader.read();
    if(done)break;
    if(value&&value.length){
     total+=value.length;
     if(total>24*1024*1024)throw new Error('response too large');
     chunks.push(value);
    }
   }
   const raw=new Uint8Array(total);
   let off=0;
   for(const c of chunks){raw.set(c,off);off+=c.length;}
   let sep=-1;
   for(let j=0;j<raw.length-3;j++){
    if(raw[j]===13&&raw[j+1]===10&&raw[j+2]===13&&raw[j+3]===10){sep=j;break;}
   }
   if(sep<0)throw new Error('invalid http response');
   const headText=new TextDecoder().decode(raw.subarray(0,sep));
   const statusMatch=headText.match(/^HTTP\/\d\.\d\s+(\d{3})/);
   const status=statusMatch?Number(statusMatch[1]):502;
   let payloadBytes=raw.subarray(sep+4);
   if(/transfer-encoding:\s*chunked/i.test(headText))payloadBytes=rinnetDecodeChunked(payloadBytes);
   if(/content-encoding:\s*gzip/i.test(headText))payloadBytes=await rinGzipDecompress304(payloadBytes);
   const data=JSON.parse(new TextDecoder().decode(payloadBytes));
   return {ok:status>=200&&status<300,status,data};
  })();
  const timeoutPromise=new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('bridge socket timeout')),timeoutMs);});
  return await Promise.race([readPromise,timeoutPromise]);
 }finally{
  if(timer)clearTimeout(timer);
  try{sock.close();}catch{}
 }
}

async function rinnetPostOverSocket(bridgeUrl,bridgeSecret,accessCode,bodyText){
 let lastErr=null;
 for(let attempt=0;attempt<2;attempt++){
  try{
   const ts=String(Date.now());
   const sig=await rinnetBridgeSignature(bridgeSecret,ts,accessCode);
   return await rinnetPostOverSocketOnce(bridgeUrl,ts,sig,bodyText,attempt===0?15000:18000);
  }catch(err){
   lastErr=err;
  }
 }
 throw lastErr||new Error('bridge socket failed');
}

async function syncRinnet(input,env,opts={}){
 const raw=String(input?.token||'').replace(/[-\s]+/g,'');
 if(!/^\d{20}$/.test(raw))throw new AppError('请输入有效的 20 位 RinNET Aime 卡号（纯数字，可含短横线）',400,'RINNET_CARD_INVALID');
 const directKeychip=String(env?.RINNET_KEYCHIP||'').trim();
 const bridgeUrl=String(env?.RINNET_BRIDGE_URL||'').trim();
 const bridgeSecret=String(env?.RINNET_BRIDGE_SECRET||'').trim();
 if(!directKeychip&&(!bridgeUrl||!bridgeSecret))throw new AppError('RinNET 查分中转服务尚未配置，请联系管理员',503,'RINNET_CONFIG');

 const jpVer=typeof defaultConstantVersion==='function'?defaultConstantVersion('jp'):25500;
 const jpCat=typeof archivedCatalog==='function'?await Promise.resolve(archivedCatalog(jpVer)).catch(()=>null):null;
 // Fast overseas direct path (Cloudflare Edge -> ea.naominet.live, ~0.4-0.8s, zero GFW traversal)
 if(directKeychip&&typeof globalThis.__dcTcpConnect==='function'){
  try{
   const directData=await rinDirectRead304(raw,env,opts);
   return normalizeRinnetPayload(directData,env,'rinnet',jpCat);
  }catch(directErr){
   if(directErr instanceof AppError&&directErr.status===404)throw directErr;
   console.warn('rinnet.direct_fallback',String(directErr?.message||directErr));
   if(!bridgeUrl||!bridgeSecret)throw new AppError('连接 RinNET 服务超时或失败，请稍后重试',502,'RINNET_NETWORK');
  }
 }

 const bodyText=JSON.stringify({accessCode:raw});
 let ok=false,status=502,data=null;
 try{
  if(typeof globalThis.__dcTcpConnect==='function'&&bridgeUrl.startsWith('http://')){
   const res=await rinnetPostOverSocket(bridgeUrl,bridgeSecret,raw,bodyText);
   ok=res.ok;status=res.status;data=res.data;
  }else{
   const ts=String(Date.now());
   const sig=await rinnetBridgeSignature(bridgeSecret,ts,raw);
   const response=await fetch(bridgeUrl,{
    method:'POST',
    headers:{
     'Content-Type':'application/json',
     'X-DeepChuni-Timestamp':ts,
     'X-DeepChuni-Signature':sig
    },
    body:bodyText,
    signal:AbortSignal.timeout(25000)
   });
   ok=response.ok;status=response.status;
   data=await response.json();
  }
 }catch(error){
  console.warn('rinnet.bridge_error',String(error?.message||error));
  throw new AppError('连接 RinNET 中转服务超时或失败，请稍后重试',502,'RINNET_NETWORK');
 }
 if(!ok||!data?.ok){
  const msg=data?.error||(status===404?'RinNET 未找到该 20 位卡号，请确认卡号正确且已在 RinNET 游玩过':'RinNET 成绩读取失败，请稍后重试');
  throw new AppError(msg,status===404?404:status===429?429:502,'RINNET_UPSTREAM');
 }
  return normalizeRinnetPayload(data,env,'rinnet',jpCat);
}

// --- ShiroNet (standard ARTEMiS All.Net DFI + AimeDB + deflate ChuniServlet) ---
let shiroPowerOnMemo={key:'',sdhdBaseURI:'',resolvedVer:'255',tcpHost:'',expiresAt:0};

async function privateCardRawHttpPost(urlStr,headersObj,bodyBytes,timeoutMs=12000){
 const u=new URL(urlStr);
 const hostname=u.hostname;
 const port=Number(u.port||(u.protocol==='https:'?443:80));
 const hostHeader=u.port?`${hostname}:${u.port}`:hostname;
 const path=(u.pathname||'/')+(u.search||'');
 const payload=bodyBytes instanceof Uint8Array?bodyBytes:new TextEncoder().encode(String(bodyBytes||''));
 const headLines=[`POST ${path} HTTP/1.1`,`Host: ${hostHeader}`];
 for(const [k,v] of Object.entries(headersObj||{}))headLines.push(`${k}: ${v}`);
 headLines.push(`Content-Length: ${payload.length}`,'Connection: close','','');
 const headBytes=new TextEncoder().encode(headLines.join('\r\n'));
 const reqAll=new Uint8Array(headBytes.length+payload.length);
 reqAll.set(headBytes,0);
 reqAll.set(payload,headBytes.length);

 const sock=globalThis.__dcTcpConnect({hostname,port});
 let timer=null;
 try{
  const readPromise=(async()=>{
   const writer=sock.writable.getWriter();
   await writer.write(reqAll);
   writer.releaseLock();
   const reader=sock.readable.getReader();
   const chunks=[];
   let total=0;
   while(true){
    const {value,done}=await reader.read();
    if(done)break;
    if(value&&value.length){
     total+=value.length;
     if(total>24*1024*1024)throw new Error('response too large');
     chunks.push(value);
    }
   }
   const raw=new Uint8Array(total);
   let off=0;
   for(const c of chunks){raw.set(c,off);off+=c.length;}
   let sep=-1;
   for(let j=0;j<raw.length-3;j++){
    if(raw[j]===13&&raw[j+1]===10&&raw[j+2]===13&&raw[j+3]===10){sep=j;break;}
   }
   if(sep<0)throw new Error('invalid http response');
   const headText=new TextDecoder().decode(raw.subarray(0,sep));
   const lines=headText.split('\r\n');
   const statusMatch=lines[0].match(/^HTTP\/\d\.\d\s+(\d{3})/);
   const status=statusMatch?Number(statusMatch[1]):502;
   const headers={};
   for(let k=1;k<lines.length;k++){
    const idx=lines[k].indexOf(':');
    if(idx>0)headers[lines[k].slice(0,idx).trim().toLowerCase()]=lines[k].slice(idx+1).trim();
   }
   let respBody=raw.subarray(sep+4);
   if(/chunked/i.test(headers['transfer-encoding']||''))respBody=rinnetDecodeChunked(respBody);
   return {ok:status>=200&&status<300,status,headers,bodyBytes:respBody};
  })();
  const timeoutPromise=new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('raw http socket timeout')),timeoutMs);});
  return await Promise.race([readPromise,timeoutPromise]);
 }finally{
  if(timer)clearTimeout(timer);
  try{sock.close();}catch{}
 }
}

async function shiroResolveDirectServerURI(host,keychip){
 const cacheKey=host+'|'+keychip;
 if(shiroPowerOnMemo.key===cacheKey&&shiroPowerOnMemo.sdhdBaseURI&&Date.now()<shiroPowerOnMemo.expiresAt){
  return {sdhdBaseURI:shiroPowerOnMemo.sdhdBaseURI,resolvedVer:shiroPowerOnMemo.resolvedVer,tcpHost:shiroPowerOnMemo.tcpHost};
 }
 const rawBody=new TextEncoder().encode(`game_id=SDHD&ver=2.55&serial=${keychip}&encode=UTF-8&format_ver=3&hops=1&ip=127.0.0.1&firm_ver=0&boot_ver=0&token=0`);
 const comp=await rinZlibCompress304(rawBody);
 let bin='';for(let i=0;i<comp.length;i++)bin+=String.fromCharCode(comp[i]);
 const b64Body=btoa(bin);
 const baseUrl=host.includes('://')?host:('http://'+host);
 const powerOnUrl=baseUrl.replace(/\/+$/,'')+'/sys/servlet/PowerOn';
 const poHeaders={'Content-Type':'application/x-www-form-urlencoded','Pragma':'DFI','User-Agent':'ALL.Net'};

 let respBytes=null,respPragma='';
 if(typeof globalThis.__dcTcpConnect==='function'&&powerOnUrl.startsWith('http://')){
  const r=await privateCardRawHttpPost(powerOnUrl,poHeaders,b64Body,8000);
  if(!r.ok)throw new Error('ShiroNet PowerOn HTTP '+r.status);
  respBytes=r.bodyBytes;
  respPragma=String(r.headers['pragma']||'');
 }else{
  const res=await fetch(powerOnUrl,{method:'POST',headers:poHeaders,body:b64Body,signal:AbortSignal.timeout(8000)});
  if(!res.ok)throw new Error('ShiroNet PowerOn HTTP '+res.status);
  respBytes=new Uint8Array(await res.arrayBuffer());
  respPragma=String(res.headers.get('pragma')||'');
 }
 let txt=new TextDecoder().decode(respBytes).trim();
 if(respBytes.length>=2&&respBytes[0]===0x78){
  txt=new TextDecoder().decode(await rinZlibDecompress304(respBytes)).trim();
 }else if(txt&&(respPragma.toUpperCase()==='DFI'||!txt.includes('='))){
  try{
   const rawBin=atob(txt.replace(/\s+/g,''));
   const decodedBytes=new Uint8Array(rawBin.length);
   for(let i=0;i<rawBin.length;i++)decodedBytes[i]=rawBin.charCodeAt(i);
   txt=new TextDecoder().decode(await rinZlibDecompress304(decodedBytes)).trim();
  }catch{}
 }
 const params=new URLSearchParams(txt);
 const uriStr=String(params.get('uri')||'').trim();
 if(!uriStr)throw new Error('ShiroNet PowerOn returned empty uri');
 const parsed=new URL(uriStr);
 if((parsed.protocol!=='http:'&&parsed.protocol!=='https:')||!parsed.hostname)throw new Error('invalid ShiroNet PowerOn uri');
 const normalizedUri=uriStr.replace(/\/+$/,'')+'/';
 const verMatch=normalizedUri.match(/\/(\d{3})\/$/);
 const resolvedVer=verMatch?verMatch[1]:'255';
 const sdhdBaseURI=verMatch?normalizedUri.slice(0,-verMatch[0].length+1):normalizedUri;
 const tcpHost=String(params.get('host')||'').trim()||parsed.hostname;
 shiroPowerOnMemo={key:cacheKey,sdhdBaseURI,resolvedVer,tcpHost,expiresAt:Date.now()+600000};
 return {sdhdBaseURI,resolvedVer,tcpHost};
}

async function shiroAimePacketOnce(tcpHost,keychip,accessCode,cmdHex){
 const cleanKC=keychip.replace(/-/g,'').slice(0,11).padEnd(11,'0');
 let kcHex='';
 for(let i=0;i<cleanKC.length;i++)kcHex+=cleanKC.charCodeAt(i).toString(16).padStart(2,'0');
 // Standard SEGA/ARTEMiS 32-byte AimeDB header + 10-byte BCD access code + 6-byte pad = 48 bytes
 const reqHex='3ea18730'+cmdHex+'3000000053444844000001000000'+kcHex+'00'+accessCode+'000000000000';
 const padded=new Uint8Array(48);
 for(let i=0;i<reqHex.length&&i<96;i+=2)padded[i>>1]=parseInt(reqHex.slice(i,i+2),16);
 const enc=await rinAesEcbEncrypt304(padded);
 const sock=globalThis.__dcTcpConnect({hostname:tcpHost,port:22345});
 let timer=null;
 try{
  const ioPromise=(async()=>{
   const writer=sock.writable.getWriter();
   await writer.write(enc);
   writer.releaseLock();
   const reader=sock.readable.getReader();
   const chunks=[];let total=0;
   while(total<48){
    const {value,done}=await reader.read();
    if(done)break;
    if(value&&value.length){chunks.push(value);total+=value.length;if(total>=48)break;}
   }
   if(total<32)throw new Error('short ShiroNet AimeDB response '+total);
   const respBytes=new Uint8Array(Math.floor(total/16)*16);
   let off=0;
   for(const c of chunks){
    const take=Math.min(c.length,respBytes.length-off);
    if(take>0){respBytes.set(c.subarray(0,take),off);off+=take;}
   }
   const dec=await rinAesEcbDecrypt304(respBytes);
   const dv=new DataView(dec.buffer,dec.byteOffset,dec.byteLength);
   const respCmd=dv.getUint16(4,true);
   const status=dv.getUint16(8,true);
   const uid32=dec.length>=36?dv.getUint32(32,true):0xffffffff;
   return {respCmd,status,uid32};
  })();
  const toPromise=new Promise((_,rej)=>{timer=setTimeout(()=>rej(new Error('ShiroNet AimeDB socket timeout')),8000);});
  return await Promise.race([ioPromise,toPromise]);
 }finally{
  if(timer)clearTimeout(timer);
  try{sock.close();}catch{}
 }
}

async function shiroDirectLookupUid(tcpHost,keychip,accessCode){
 let res=await shiroAimePacketOnce(tcpHost,keychip,accessCode,'0f00');
 if(res.respCmd===0||res.status!==1){
  res=await shiroAimePacketOnce(tcpHost,keychip,accessCode,'0400');
 }
 if(!res||res.status!==1||res.uid32===0||res.uid32===0xffffffff){
  throw new AppError('ShiroNet 未找到该 20 位卡号，请确认卡号正确且已在 ShiroNet 游玩过',404,'SHIRONET_NOT_FOUND');
 }
 return String(res.uid32);
}

async function shiroDirectPostServlet(sdhdBaseURI,ver,endpoint,uidStr,payload,timeout=12000){
 const url=sdhdBaseURI+ver+'/ChuniServlet/'+endpoint;
 const jsonBytes=new TextEncoder().encode(JSON.stringify(payload));
 const compBody=await rinZlibCompress304(jsonBytes);
 const headers={
  'Content-Type':'application/json',
  'Content-Encoding':'deflate',
  'Accept-Encoding':'gzip, deflate',
  'User-Agent':`${endpoint}#${uidStr}`
 };
 let raw=null;
 if(typeof globalThis.__dcTcpConnect==='function'&&url.startsWith('http://')){
  const r=await privateCardRawHttpPost(url,headers,compBody,timeout);
  if(!r.ok)throw new Error(`ShiroNet ${endpoint} HTTP ${r.status}`);
  raw=r.bodyBytes;
 }else{
  const res=await fetch(url,{method:'POST',headers,body:compBody,signal:AbortSignal.timeout(timeout)});
  if(!res.ok)throw new Error(`ShiroNet ${endpoint} HTTP ${res.status}`);
  raw=new Uint8Array(await res.arrayBuffer());
 }
 if(raw.length>=2&&raw[0]===0x1f&&raw[1]===0x8b){
  raw=await rinGzipDecompress304(raw);
 }else if(raw.length>=2&&raw[0]===0x78&&(raw[1]===0x01||raw[1]===0x5e||raw[1]===0x9c||raw[1]===0xda)){
  raw=await rinZlibDecompress304(raw);
 }
 return JSON.parse(new TextDecoder().decode(raw));
}

// RecentRating is a rolling rating selection, not a complete play log. Activity
// kind 4 gives the last visit per song (low 16 bits of param1 = difficulty,
// sortNumber = epoch seconds), but does not by itself establish that play's score.
function supplementShiroRecents(payload,activity,previous){
 const chart=r=>r.id+':'+r.level_index;
 const seen=new Set(payload.recents.map(r=>chart(r)+':'+r.score));
 const sameCard=previous?.player?.friend_code===payload.player.friend_code;
 const prior=new Map((sameCard&&Array.isArray(previous.scores)?previous.scores:[]).map(r=>[chart(r),r]));
 const readAt=Date.parse(previous?.meta?.readAt);
 const lastVisit=new Map();
 const now=Date.now();
 for(const a of activity){
  if(!a||Number(a.kind??4)!==4)continue;
  const id=Number(a.activityId??a.id),packed=Number(a.param1),ms=Number(a.sortNumber)*1000;
  if(!Number.isSafeInteger(id)||id<=0||!/^\d+$/.test(String(a.param1))||!Number.isSafeInteger(packed)||packed<0||
     !Number.isSafeInteger(ms)||ms<Date.UTC(2015,0,1)||ms>now+300000)continue;
  const key=id+':'+(packed&65535);
  lastVisit.set(key,Math.max(lastVisit.get(key)||0,ms));
 }
 const extras=[];
 for(const r of payload.scores){
  const k=chart(r),old=prior.get(k),ms=lastVisit.get(k);
  if(!r.play_count||seen.has(k+':'+r.score))continue;
  // Replaying a chart is not evidence that the old personal best was repeated.
  // A higher best and exactly one new attempt identify that attempt unambiguously.
  const improved=old?.play_count>0&&r.play_count===old.play_count+1&&r.score>old.score;
  if(!improved&&!(r.play_count===1&&ms))continue;
  // If the activity service is unavailable, a confirmed improvement is still
  // valid. Use the usual approximate sync time, never an earlier visit.
  const estimated=improved&&(!ms||!Number.isFinite(readAt)||ms<=readAt);
  const {play_count,...play}=r;
  extras.push({...play,play_time:new Date(estimated?now:ms).toISOString(),is_new_record:true,shiroActivity:true,
   ...(estimated?{time_precision:'estimated'}:{}),
   // Lamps on a best-score row may come from another attempt.
   ...(play_count>1?{full_combo:r.score===1010000?'alljusticecritical':null,full_chain:null,clear:r.score>=800000?'clear':'failed'}:{})});
 }
 // Leave the native sequence and its challenge indexes intact. Dated supplements
 // are sorted by the playlog reader, not stitched into the undated rating window.
 extras.sort((a,b)=>b.play_time.localeCompare(a.play_time));
 payload.recents.push(...extras.slice(0,Math.max(0,50-payload.recents.length)));
 if(payload.recents.length)payload.meta.recentsStatus='ready';
}

async function shiroDirectRead(accessCode,env,opts={}){
 const keychip=String(env?.SHIRONET_KEYCHIP||'').trim();
 const host=String(env?.SHIRONET_HOST||'aime.shiroaura.top').trim()||'aime.shiroaura.top';
 const {sdhdBaseURI,resolvedVer,tcpHost}=await shiroResolveDirectServerURI(host,keychip);
 const knownUid=/^\d+$/.test(String(opts?.knownUserId||''))?String(opts.knownUserId):'';
 let uidStr=knownUid||await shiroDirectLookupUid(tcpHost,keychip,accessCode);
 const versionOrder=[...new Set([resolvedVer||'255','255','250','245','240'])];
 const primaryVer=versionOrder[0];
 const deferTrophies=Boolean(knownUid&&opts?.sourceId&&opts?.ctx&&typeof opts.ctx.waitUntil==='function'&&typeof opts.ctx.passThroughOnException==='function');

 const queryBundle=async(ver,uid,skipTrophies)=>Promise.all([
  shiroDirectPostServlet(sdhdBaseURI,ver,'GetUserDataApi',uid,{userId:uid}).catch(()=>null),
  shiroDirectPostServlet(sdhdBaseURI,ver,'GetUserMusicApi',uid,{userId:uid,nextIndex:'0',maxCount:'2147483647'}).catch(()=>null),
  shiroDirectPostServlet(sdhdBaseURI,ver,'GetUserCharacterApi',uid,{userId:uid,nextIndex:'0',maxCount:'2147483647'}).catch(()=>null),
  skipTrophies?Promise.resolve(null):shiroDirectPostServlet(sdhdBaseURI,ver,'GetUserItemApi',uid,{userId:uid,nextIndex:'30000000000',maxCount:'2147483647'}).catch(()=>null),
  shiroDirectPostServlet(sdhdBaseURI,ver,'GetUserRecentRatingApi',uid,{userId:uid}).catch(()=>null)
 ]);

 let activeVer=primaryVer;
 let [udRes,musicRes,charRes,trophyRes,recentRes]=await queryBundle(activeVer,uidStr,deferTrophies);
 // Per ShiroNet server admin recommendation, prefer highest SDHD version first; only fall back if empty.
 if(!udRes?.userData||typeof udRes.userData!=='object'){
  for(const fallbackVer of versionOrder.slice(1)){
   const cand=await shiroDirectPostServlet(sdhdBaseURI,fallbackVer,'GetUserDataApi',uidStr,{userId:uidStr}).catch(()=>null);
   if(cand?.userData&&typeof cand.userData==='object'){
    udRes=cand;
    activeVer=fallbackVer;
    break;
   }
  }
 }
 if(knownUid&&(!udRes?.userData||typeof udRes.userData!=='object')){
  uidStr=await shiroDirectLookupUid(tcpHost,keychip,accessCode);
  activeVer=primaryVer;
  [udRes,musicRes,charRes,trophyRes,recentRes]=await queryBundle(activeVer,uidStr,false);
  if(!udRes?.userData||typeof udRes.userData!=='object'){
   for(const fallbackVer of versionOrder.slice(1)){
    const cand=await shiroDirectPostServlet(sdhdBaseURI,fallbackVer,'GetUserDataApi',uidStr,{userId:uidStr}).catch(()=>null);
    if(cand?.userData&&typeof cand.userData==='object'){udRes=cand;activeVer=fallbackVer;break;}
   }
  }
 }
 const userData=udRes?.userData&&typeof udRes.userData==='object'?{...udRes.userData}:null;
 if(!userData)throw new Error('ShiroNet 未返回玩家资料');
 delete userData.accessCode;

 if(activeVer!==primaryVer){
  const refills=[];
  if(!Array.isArray(musicRes?.userMusicList)||!musicRes.userMusicList.length)refills.push(shiroDirectPostServlet(sdhdBaseURI,activeVer,'GetUserMusicApi',uidStr,{userId:uidStr,nextIndex:'0',maxCount:'2147483647'}).then(r=>{if(r?.userMusicList)musicRes=r;}).catch(()=>{}));
  if(!Array.isArray(charRes?.userCharacterList)||!charRes.userCharacterList.length)refills.push(shiroDirectPostServlet(sdhdBaseURI,activeVer,'GetUserCharacterApi',uidStr,{userId:uidStr,nextIndex:'0',maxCount:'2147483647'}).then(r=>{if(r?.userCharacterList)charRes=r;}).catch(()=>{}));
  if(!deferTrophies&&(!Array.isArray(trophyRes?.userItemList)||!trophyRes.userItemList.length))refills.push(shiroDirectPostServlet(sdhdBaseURI,activeVer,'GetUserItemApi',uidStr,{userId:uidStr,nextIndex:'30000000000',maxCount:'2147483647'}).then(r=>{if(r?.userItemList)trophyRes=r;}).catch(()=>{}));
  if(!Array.isArray(recentRes?.userRecentRatingList)||!recentRes.userRecentRatingList.length)refills.push(shiroDirectPostServlet(sdhdBaseURI,activeVer,'GetUserRecentRatingApi',uidStr,{userId:uidStr}).then(r=>{if(r?.userRecentRatingList)recentRes=r;}).catch(()=>{}));
  if(refills.length)await Promise.all(refills);
 }

 const [allMusicList,activityRes]=await Promise.all([
  fetchRemainingPrivateMusicPages355(musicRes,nextIdx=>shiroDirectPostServlet(sdhdBaseURI,activeVer,'GetUserMusicApi',uidStr,{userId:uidStr,nextIndex:nextIdx,maxCount:'2147483647'})),
  shiroDirectPostServlet(sdhdBaseURI,activeVer,'GetUserActivityApi',uidStr,{userId:uidStr,kind:4},3000).catch(()=>null)
 ]);
 const scores=[];
 for(const m of allMusicList){
  for(const d of (Array.isArray(m?.userMusicDetailList)?m.userMusicDetailList:[])){
   const sc=Number(d?.scoreMax);
   if(sc===0&&!(Number(d?.playCount)>0)&&!(Number(d?.isSuccess)>0))continue;
   scores.push(d);
  }
 }
 const characters=Array.isArray(charRes?.userCharacterList)?charRes.userCharacterList.map(c=>({
  id:Number(c?.characterId)||0,
  level:Number(c?.level)||1,
  playCount:Number(c?.playCount)||0,
  assignIllust:Number(c?.assignIllust)||0
 })):[];
 const trophyIds=[];
 if(deferTrophies){
  const bgVer=activeVer;
  opts.ctx.waitUntil((async()=>{
   try{
    const bgRes=await shiroDirectPostServlet(sdhdBaseURI,bgVer,'GetUserItemApi',uidStr,{userId:uidStr,nextIndex:'30000000000',maxCount:'2147483647'});
    const bgIds=[];
    for(const it of (Array.isArray(bgRes?.userItemList)?bgRes.userItemList:[])){
     if(it&&rinBool305(it.isValid))bgIds.push(Number(it.itemId)||0);
    }
    if(bgIds.length){
     const bgTrophies=resolveTrophyListFromIds305(bgIds,[]);
     await persistRinnetExtras(opts.sourceId,null,{_rinnetTrophies:bgTrophies},env);
    }
   }catch{}
  })());
 }else{
  for(const it of (Array.isArray(trophyRes?.userItemList)?trophyRes.userItemList:[])){
   if(it&&rinBool305(it.isValid))trophyIds.push(Number(it.itemId)||0);
  }
 }
 const ratingRows=recentRes?.userRecentRatingList??recentRes?.recentRating;
 const recents=Array.isArray(ratingRows)?ratingRows.map(row=>{
  // Keep strict integer/range checks in the shared parser after ungrouping.
  if(typeof row?.score!=='string')return row;
  const score=row.score.trim();
  return {...row,score:/^\d{1,3}(,\d{3})+$/.test(score)?score.replaceAll(',',''):score};
 }):[];
 const activity=Array.isArray(activityRes?.userActivityList)&&Number(activityRes.kind??4)===4&&
  String(activityRes.userId??uidStr)===uidStr?activityRes.userActivityList:[];
 return {ok:true,userId:uidStr,userData,scores,characters,trophyIds,recents,activity};
}

async function syncShiroNet(input,env,opts={}){
 const raw=String(input?.token||'').replace(/[-\s]+/g,'');
 if(!/^\d{20}$/.test(raw))throw new AppError('请输入有效的 20 位 ShiroNet Aime 卡号（纯数字，可含短横线）',400,'SHIRONET_CARD_INVALID');
 const keychip=String(env?.SHIRONET_KEYCHIP||'').trim();
 if(!keychip)throw new AppError('ShiroNet 卡号直连尚未配置，请联系管理员',503,'SHIRONET_CONFIG');
 if(typeof globalThis.__dcTcpConnect!=='function')throw new AppError('当前运行环境不支持 ShiroNet TCP 直连，请联系管理员',503,'SHIRONET_CONFIG');
 try{
  const jpVer=typeof defaultConstantVersion==='function'?defaultConstantVersion('jp'):25500;
  const [directData,jpCat]=await Promise.all([
   shiroDirectRead(raw,env,opts),
   typeof archivedCatalog==='function'?Promise.resolve(archivedCatalog(jpVer)).catch(()=>null):Promise.resolve(null)
  ]);
  const payload=normalizeRinnetPayload(directData,env,'shironet',jpCat);
  supplementShiroRecents(payload,directData.activity,opts.previous);
  return payload;
 }catch(err){
  if(err instanceof AppError)throw err;
  console.warn('shironet.direct_error',String(err?.message||err));
  throw new AppError('连接 ShiroNet 服务超时或失败，请稍后重试',502,'SHIRONET_NETWORK');
 }
}

// --- MuNET (11-char Keychip DFI PowerOn + fixed aime.mumur.net:22345 + paginated 150-song ChuniServlet) ---
let munetPowerOnMemo={key:'',servletBaseURI:'',expiresAt:0};

async function munetResolveDirectServerURI(host,keychip,forceRefresh=false){
 const kc11=keychip.replace(/-/g,'').slice(0,11);
 if(kc11.length<11)throw new Error('invalid MuNET keychip length');
 const cacheKey=host+'|'+kc11;
 if(!forceRefresh&&munetPowerOnMemo.key===cacheKey&&munetPowerOnMemo.servletBaseURI&&Date.now()<munetPowerOnMemo.expiresAt){
  return munetPowerOnMemo.servletBaseURI;
 }
 const rawBody=new TextEncoder().encode(`game_id=SDHD&ver=2.55&serial=${kc11}&encode=UTF-8&format_ver=3&hops=1&ip=127.0.0.1&firm_ver=0&boot_ver=0&token=0`);
 const comp=await rinZlibCompress304(rawBody);
 let bin='';for(let i=0;i<comp.length;i++)bin+=String.fromCharCode(comp[i]);
 const b64Body=btoa(bin);
 const baseUrl=host.includes('://')?host:('http://'+host);
 const powerOnUrl=baseUrl.replace(/\/+$/,'')+'/sys/servlet/PowerOn';
 const poHeaders={'Content-Type':'application/x-www-form-urlencoded','Pragma':'DFI','User-Agent':'ALL.Net'};

 let respBytes=null,respPragma='';
 if(typeof globalThis.__dcTcpConnect==='function'&&powerOnUrl.startsWith('http://')){
  const r=await privateCardRawHttpPost(powerOnUrl,poHeaders,b64Body,8000);
  if(!r.ok)throw new Error('MuNET PowerOn HTTP '+r.status);
  respBytes=r.bodyBytes;
  respPragma=String(r.headers['pragma']||'');
 }else{
  const res=await fetch(powerOnUrl,{method:'POST',headers:poHeaders,body:b64Body,signal:AbortSignal.timeout(8000)});
  if(!res.ok)throw new Error('MuNET PowerOn HTTP '+res.status);
  respBytes=new Uint8Array(await res.arrayBuffer());
  respPragma=String(res.headers.get('pragma')||'');
 }
 let txt=new TextDecoder().decode(respBytes).trim();
 if(respBytes.length>=2&&respBytes[0]===0x78){
  txt=new TextDecoder().decode(await rinZlibDecompress304(respBytes)).trim();
 }else if(txt&&(respPragma.toUpperCase()==='DFI'||!txt.includes('='))){
  try{
   const rawBin=atob(txt.replace(/\s+/g,''));
   const decodedBytes=new Uint8Array(rawBin.length);
   for(let i=0;i<rawBin.length;i++)decodedBytes[i]=rawBin.charCodeAt(i);
   txt=new TextDecoder().decode(await rinZlibDecompress304(decodedBytes)).trim();
  }catch{}
 }
 const params=new URLSearchParams(txt);
 const statStr=String(params.get('stat')||'1').trim();
 const uriStr=String(params.get('uri')||'').trim();
 if(statStr==='0'||!uriStr)throw new Error('MuNET PowerOn rejected or empty uri (stat='+statStr+')');
 const parsed=new URL(uriStr);
 if((parsed.protocol!=='http:'&&parsed.protocol!=='https:')||!parsed.hostname)throw new Error('invalid MuNET PowerOn uri');
 const servletBaseURI=uriStr.replace(/\/+$/,'')+'/';
 munetPowerOnMemo={key:cacheKey,servletBaseURI,expiresAt:Date.now()+300000};
 return servletBaseURI;
}

async function munetDirectLookupUid(aimeHost,keychip,accessCode){
 let res=await shiroAimePacketOnce(aimeHost,keychip,accessCode,'0f00');
 if(res.respCmd===0||res.status!==1){
  res=await shiroAimePacketOnce(aimeHost,keychip,accessCode,'0400');
 }
 if(!res||res.status!==1||res.uid32===0||res.uid32===0xffffffff){
  throw new AppError('MuNET 未找到该 20 位卡号，请确认卡号正确且已在 MuNET 游玩过',404,'MUNET_NOT_FOUND');
 }
 return String(res.uid32);
}

async function munetDirectPostServlet(servletBaseURI,endpoint,uidStr,payload){
 const url=servletBaseURI+'ChuniServlet/'+endpoint;
 const jsonBytes=new TextEncoder().encode(JSON.stringify(payload));
 const compBody=await rinZlibCompress304(jsonBytes);
 const headers={
  'Content-Type':'application/json',
  'Content-Encoding':'deflate',
  'Accept-Encoding':'gzip, deflate',
  'User-Agent':`${endpoint}#${uidStr}`
 };
 let raw=null;
 if(typeof globalThis.__dcTcpConnect==='function'&&url.startsWith('http://')){
  const r=await privateCardRawHttpPost(url,headers,compBody,12000);
  if(!r.ok)throw new Error(`MuNET ${endpoint} HTTP ${r.status}`);
  raw=r.bodyBytes;
 }else{
  const res=await fetch(url,{method:'POST',headers,body:compBody,signal:AbortSignal.timeout(12000)});
  if(!res.ok)throw new Error(`MuNET ${endpoint} HTTP ${res.status}`);
  raw=new Uint8Array(await res.arrayBuffer());
 }
 if(raw.length>=2&&raw[0]===0x1f&&raw[1]===0x8b){
  raw=await rinGzipDecompress304(raw);
 }else if(raw.length>=2&&raw[0]===0x78&&(raw[1]===0x01||raw[1]===0x5e||raw[1]===0x9c||raw[1]===0xda)){
  raw=await rinZlibDecompress304(raw);
 }
 return JSON.parse(new TextDecoder().decode(raw));
}

async function munetFetchRemainingMusicPages(servletBaseURI,uidStr,firstPage){
 return fetchRemainingPrivateMusicPages355(firstPage,nextIdx=>munetDirectPostServlet(servletBaseURI,'GetUserMusicApi',uidStr,{userId:uidStr,nextIndex:nextIdx,maxCount:'2147483647'}));
}

async function munetDirectRead(accessCode,env,opts={}){
 const keychip=String(env?.MUNET_KEYCHIP||'').trim();
 const host=String(env?.MUNET_HOST||'play.mumur.net').trim()||'play.mumur.net';
 const defaultAimeHost=/^(?:https?:\/\/)?(127\.0\.0\.1|localhost)(?::|\/|$)/i.test(host)?host.replace(/^https?:\/\//i,'').split(/[:/]/)[0]:'aime.mumur.net';
 const aimeHost=String(env?.MUNET_AIME_HOST||defaultAimeHost).trim()||defaultAimeHost;
 const knownUid=/^\d+$/.test(String(opts?.knownUserId||''))?String(opts.knownUserId):'';
 let [servletBaseURI,uidStr]=await Promise.all([
  munetResolveDirectServerURI(host,keychip,false),
  knownUid?Promise.resolve(knownUid):munetDirectLookupUid(aimeHost,keychip,accessCode)
 ]);
 const deferTrophies=Boolean(knownUid&&opts?.sourceId&&opts?.ctx&&typeof opts.ctx.waitUntil==='function'&&typeof opts.ctx.passThroughOnException==='function');
 const queryFirstBatch=(uri,uid,skipTrophies)=>Promise.all([
  munetDirectPostServlet(uri,'GetUserDataApi',uid,{userId:uid}).catch(()=>null),
  munetDirectPostServlet(uri,'GetUserMusicApi',uid,{userId:uid,nextIndex:'0',maxCount:'2147483647'}).catch(()=>null),
  munetDirectPostServlet(uri,'GetUserCharacterApi',uid,{userId:uid,nextIndex:'0',maxCount:'2147483647'}).catch(()=>null),
  skipTrophies?Promise.resolve(null):munetDirectPostServlet(uri,'GetUserItemApi',uid,{userId:uid,nextIndex:'30000000000',maxCount:'2147483647'}).catch(()=>null),
  munetDirectPostServlet(uri,'GetUserRecentRatingApi',uid,{userId:uid}).catch(()=>null)
 ]);
 let [udRes,musicPage1,charRes,trophyRes,recentRes]=await queryFirstBatch(servletBaseURI,uidStr,deferTrophies);
 if(!udRes?.userData||typeof udRes.userData!=='object'){
  [servletBaseURI,uidStr]=await Promise.all([
   munetResolveDirectServerURI(host,keychip,true),
   knownUid?munetDirectLookupUid(aimeHost,keychip,accessCode):Promise.resolve(uidStr)
  ]);
  [udRes,musicPage1,charRes,trophyRes,recentRes]=await queryFirstBatch(servletBaseURI,uidStr,false);
 }
 const userData=udRes?.userData&&typeof udRes.userData==='object'?{...udRes.userData}:null;
 if(!userData)throw new Error('MuNET 未返回玩家资料');
 delete userData.accessCode;

 const allMusicList=await munetFetchRemainingMusicPages(servletBaseURI,uidStr,musicPage1);
 const scores=[];
 for(const m of allMusicList){
  for(const d of (Array.isArray(m?.userMusicDetailList)?m.userMusicDetailList:[])){
   const sc=Number(d?.scoreMax);
   if(sc===0&&!(Number(d?.playCount)>0)&&!(Number(d?.isSuccess)>0))continue;
   scores.push(d);
  }
 }
 const characters=Array.isArray(charRes?.userCharacterList)?charRes.userCharacterList.map(c=>({
  id:Number(c?.characterId)||0,
  level:Number(c?.level)||1,
  playCount:Number(c?.playCount)||0,
  assignIllust:Number(c?.assignIllust)||0
 })):[];
 const trophyIds=[];
 if(deferTrophies){
  const bgUri=servletBaseURI;
  opts.ctx.waitUntil((async()=>{
   try{
    const bgRes=await munetDirectPostServlet(bgUri,'GetUserItemApi',uidStr,{userId:uidStr,nextIndex:'30000000000',maxCount:'2147483647'});
    const bgIds=[];
    for(const it of (Array.isArray(bgRes?.userItemList)?bgRes.userItemList:[])){
     if(it&&rinBool305(it.isValid))bgIds.push(Number(it.itemId)||0);
    }
    if(bgIds.length){
     const bgTrophies=resolveTrophyListFromIds305(bgIds,[]);
     await persistRinnetExtras(opts.sourceId,null,{_rinnetTrophies:bgTrophies},env);
    }
   }catch{}
  })());
 }else{
  for(const it of (Array.isArray(trophyRes?.userItemList)?trophyRes.userItemList:[])){
   if(it&&rinBool305(it.isValid))trophyIds.push(Number(it.itemId)||0);
  }
 }
 const recents=Array.isArray(recentRes?.userRecentRatingList)?recentRes.userRecentRatingList:[];
 return {ok:true,userId:uidStr,userData,scores,characters,trophyIds,recents};
}

async function syncMuNet(input,env,opts={}){
 const raw=String(input?.token||'').replace(/[-\s]+/g,'');
 if(!/^\d{20}$/.test(raw))throw new AppError('请输入有效的 20 位 MuNET Aime 卡号（纯数字，可含短横线）',400,'MUNET_CARD_INVALID');
 const keychip=String(env?.MUNET_KEYCHIP||'').trim();
 if(!keychip)throw new AppError('MuNET 卡号直连尚未配置，请联系管理员',503,'MUNET_CONFIG');
 if(typeof globalThis.__dcTcpConnect!=='function')throw new AppError('当前运行环境不支持 MuNET TCP 直连，请联系管理员',503,'MUNET_CONFIG');
 try{
  const jpVer=typeof defaultConstantVersion==='function'?defaultConstantVersion('jp'):25500;
  const [directData,jpCat]=await Promise.all([
   munetDirectRead(raw,env,opts),
   typeof archivedCatalog==='function'?Promise.resolve(archivedCatalog(jpVer)).catch(()=>null):Promise.resolve(null)
  ]);
  return normalizeRinnetPayload(directData,env,'munet',jpCat);
 }catch(err){
  if(err instanceof AppError)throw err;
  console.warn('munet.direct_error',String(err?.message||err));
  throw new AppError('连接 MuNET 服务超时或失败，请稍后重试',502,'MUNET_NETWORK');
 }
}
