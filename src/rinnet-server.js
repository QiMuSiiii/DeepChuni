// RinNET read-only score & collection sync via authenticated bridge.
// Keychip and bridge secret stay strictly in server environment secrets.

async function rinnetBridgeSignature(secret, ts, accessCode){
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(String(secret)),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const sig=await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(String(ts)+'.'+String(accessCode)));
 return [...new Uint8Array(sig)].map(b=>b.toString(16).padStart(2,'0')).join('');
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

function buildRinnetSongMap(){
 const byId=new Map();
 for(const s of CATALOG?.songs||[])if(Number.isInteger(Number(s?.id)))byId.set(Number(s.id),s);
 for(const s of DELETED_SONGS_JP?.songs||[])if(Number.isInteger(Number(s?.id))&&!byId.has(Number(s.id)))byId.set(Number(s.id),s);
 return byId;
}

function normalizeRinnetPayload(raw,env){
 const ud=raw?.userData&&typeof raw.userData==='object'?raw.userData:{};
 const userId=String(raw?.userId||'').replace(/\D+/g,'');
 if(!userId)throw new AppError('RinNET 未返回有效的玩家标识',502,'RINNET_INCOMPLETE');
 const songById=buildRinnetSongMap();
 const avatarLookup=typeof buildAvatarLookup224==='function'?buildAvatarLookup224():{byGameId:new Map()};
 const trophyCat=typeof ownedTrophyCatalog109==='function'?ownedTrophyCatalog109():[];
 const trophyById=new Map();
 for(const t of trophyCat)if(Number.isInteger(Number(t?.id)))trophyById.set(Number(t.id),t);

 const rawScores=Array.isArray(raw.scores)?raw.scores:[];
 const scoreMap=new Map();
 const lampRank={fullcombo:1,alljustice:2,alljusticecritical:3};
 for(const item of rawScores.slice(0,25000)){
  const id=Number(item?.musicId??item?.id);
  const lv=Number(item?.level??item?.level_index);
  const sc=Number(item?.scoreMax??item?.score);
  if(!Number.isInteger(id)||!Number.isInteger(lv)||lv<0||lv>5||!Number.isFinite(sc)||sc<0||sc>1010000)continue;
  const score=Math.round(sc);
  const song=songById.get(id)||null;
  const diffMeta=(song?.difficulties||[]).find(d=>Number(d.difficulty)===lv)||null;
  const isAJC=score===1010000||Number(item.theoryCount)>0;
  const fullCombo=isAJC?'alljusticecritical':item.isAllJustice?'alljustice':item.isFullCombo?'fullcombo':null;
  const fullChain=rinnetFullChain(item.fullChain);
  const clear=rinnetClearFromSuccess(item.isSuccess,score);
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
   ...(Number.isInteger(Number(item.playCount))&&Number(item.playCount)>0?{play_count:Number(item.playCount)}:{}),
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
 const recents=[];
 for(const item of rawRecents.slice(0,50)){
  const id=Number(item?.musicId??item?.id);
  const lv=Number(item?.level??item?.difficultId??item?.level_index);
  const sc=Number(item?.score);
  if(!Number.isInteger(id)||!Number.isInteger(lv)||lv<0||lv>5||!Number.isFinite(sc)||sc<0||sc>1010000)continue;
  const score=Math.round(sc);
  const song=songById.get(id)||null;
  const diffMeta=(song?.difficulties||[]).find(d=>Number(d.difficulty)===lv)||null;
  recents.push({
   id,
   song_name:song?.title||('曲目 #'+id),
   level:diffMeta?.level||(lv===5?'WE':''),
   level_index:lv,
   score,
   rank:rinnetRankOf(score),
   full_combo:score===1010000?'alljusticecritical':null,
   full_chain:null,
   clear:score>=800000?'clear':'failed'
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
  const entry={id:cid,name:av?.name||('角色 #'+cid),level};
  const prev=charById.get(cid);
  if(!prev||entry.level>prev.level)charById.set(cid,entry);
 }
 const characters=[...charById.values()].sort((a,b)=>b.level-a.level||a.id-b.id);

 const eqCharaIllust=Number(ud.charaIllustId)||0;
 const eqCharaBase=Number(ud.characterId)||0;
 const eqCharaId=eqCharaIllust>0?eqCharaIllust:eqCharaBase;
 let equippedChar=charById.get(eqCharaId)||charById.get(eqCharaBase)||null;
 if(!equippedChar&&eqCharaId>=0){
  const av=avatarLookup.byGameId.get(eqCharaId)||avatarLookup.byGameId.get(eqCharaBase)||null;
  equippedChar={id:eqCharaId,name:av?.name||('角色 #'+eqCharaId),level:1};
 }

 const resolveRinTrophy=rawId=>{
  if(rawId===null||rawId===undefined||rawId==='')return null;
  const tid=Number(rawId);
  if(!Number.isInteger(tid)||tid<0)return null;
  const meta=trophyById.get(tid);
  if(!meta)return tid>0?{id:tid,name:'称号 #'+tid,color:'normal'}:null;
  const color=meta.color||'normal';
  return {id:meta.id,name:meta.name,color,...(meta.group?{group:meta.group}:{}),...(meta.art?{art:meta.art}:{})};
 };
 const equippedTrophy=resolveRinTrophy(ud.trophyId);
 const equippedTrophySub1=resolveRinTrophy(ud.trophyIdSub1);
 const equippedTrophySub2=resolveRinTrophy(ud.trophyIdSub2);

 const rawTrophyIds=Array.isArray(raw.trophyIds)?raw.trophyIds:[];
 const ownedTrophies=[];
 const seenTrophies=new Set();
 for(const tidRaw of rawTrophyIds.slice(0,12000)){
  const tid=Number(tidRaw);
  if(!Number.isInteger(tid)||tid<0||seenTrophies.has(tid))continue;
  const meta=trophyById.get(tid);
  if(!meta)continue;
  seenTrophies.add(tid);
  ownedTrophies.push({id:meta.id,name:meta.name,color:meta.color||'normal',...(meta.group?{group:meta.group}:{}),...(meta.art?{art:meta.art}:{})});
 }
 for(const eqT of [equippedTrophy,equippedTrophySub1,equippedTrophySub2]){
  if(eqT&&!seenTrophies.has(eqT.id)){seenTrophies.add(eqT.id);ownedTrophies.push(eqT);}
 }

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
  name:String(ud.userName||'RinNET 玩家').replace(/[\p{Cc}]/gu,'').trim().slice(0,48)||'RinNET 玩家',
  friend_code:'rin-'+userId,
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
  recents,
  characters,
  ...(Object.keys(penguinOutfit).length?{penguin:{outfit:penguinOutfit,readAt:Date.now()}}:{}),
  _rinnetTrophies:ownedTrophies,
  jsonCatalog:'jp',
  meta:{
   provider:'RinNET 私服',
   authMethod:'rinnet',
   region:'日服 (RinNET)',
   jsonCatalog:'jp',
   version:25000,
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
   warnings:['RinNET 私服数据不参与国服机台排行榜，成绩将按日服 MATE 定数纳入站内统计。']
  }
 };
}

async function persistRinnetExtras(sourceId,user,payload,env){
 if(!env?.DB||!sourceId||!payload)return;
 const trophies=Array.isArray(payload._rinnetTrophies)?payload._rinnetTrophies:[];
 if(trophies.length){
  const batchSize=1000,stmts=[];
  for(let i=0;i<trophies.length;i+=batchSize){
   const slice=trophies.slice(i,i+batchSize);
   stmts.push(env.DB.prepare(`INSERT INTO source_trophies109(source_id,trophy_id,trophy)
    SELECT ?,json_extract(value,'$.id'),value FROM json_each(?) WHERE 1
    ON CONFLICT(source_id,trophy_id) DO UPDATE SET trophy=excluded.trophy`)
    .bind(sourceId,JSON.stringify(slice)));
  }
  if(stmts.length)await env.DB.batch(stmts).catch(()=>{});
 }
 if(payload.penguin?.outfit&&Object.keys(payload.penguin.outfit).length&&user?.id&&user.preferences?.syncPenguinOutfit!==false){
  try{
   const uRow=await env.DB.prepare('SELECT preferences_json FROM users WHERE id=?').bind(user.id).first();
   let uPrefs={};try{uPrefs=JSON.parse(uRow?.preferences_json||'{}')||{};}catch{}
   uPrefs.penguinOutfit={...payload.penguin.outfit,source:'rinnet',syncedAt:Date.now()};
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

async function rinnetPostOverSocket(bridgeUrl,ts,sig,bodyText){
 const u=new URL(bridgeUrl);
 const hostname=u.hostname;
 const port=Number(u.port||(u.protocol==='https:'?443:80));
 const path=(u.pathname||'/')+(u.search||'');
 const bodyBytes=new TextEncoder().encode(bodyText);
 const reqHead=[
  `POST ${path} HTTP/1.1`,
  'Host: localhost',
  'Content-Type: application/json',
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
   const data=JSON.parse(new TextDecoder().decode(payloadBytes));
   return {ok:status>=200&&status<300,status,data};
  })();
  const timeoutPromise=new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('bridge socket timeout')),28000);});
  return await Promise.race([readPromise,timeoutPromise]);
 }finally{
  if(timer)clearTimeout(timer);
  try{sock.close();}catch{}
 }
}

async function syncRinnet(input,env){
 const raw=String(input?.token||'').replace(/[-\s]+/g,'');
 if(!/^\d{20}$/.test(raw))throw new AppError('请输入有效的 20 位 RinNET Aime 卡号（纯数字，可含短横线）',400,'RINNET_CARD_INVALID');
 const bridgeUrl=String(env?.RINNET_BRIDGE_URL||'').trim();
 const bridgeSecret=String(env?.RINNET_BRIDGE_SECRET||'').trim();
 if(!bridgeUrl||!bridgeSecret)throw new AppError('RinNET 查分中转服务尚未配置，请联系管理员',503,'RINNET_CONFIG');
 const ts=String(Date.now());
 const sig=await rinnetBridgeSignature(bridgeSecret,ts,raw);
 const bodyText=JSON.stringify({accessCode:raw});
 let ok=false,status=502,data=null;
 try{
  if(typeof globalThis.__dcTcpConnect==='function'&&bridgeUrl.startsWith('http://')){
   const res=await rinnetPostOverSocket(bridgeUrl,ts,sig,bodyText);
   ok=res.ok;status=res.status;data=res.data;
  }else{
   const response=await fetch(bridgeUrl,{
    method:'POST',
    headers:{
     'Content-Type':'application/json',
     'X-DeepChuni-Timestamp':ts,
     'X-DeepChuni-Signature':sig
    },
    body:bodyText,
    signal:AbortSignal.timeout(30000)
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
 return normalizeRinnetPayload(data,env);
}
