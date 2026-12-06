// ============================================================================
// DeepChuni v224 · Direct Sync Engine (Plan A: Self-Hosted CHUNITHM-NET Scraper)
// Zero D1 migrations: stores revocable sync token revision in qq_bot_contexts149,
// persists owned trophies into source_trophies109, and saves full per-character
// real ranks into payload.characters for provider='direct'.
// ============================================================================

const DIRECT_SYNC_TOKEN_PREFIX224='dc_sync_';
const DIRECT_CLOUD_TOKEN_PREFIX226='dc_cloud_';
const DIRECT_SYNC_CTX_PREFIX224='direct224:tok:';
const DIRECT_CLOUD_TICKET_PREFIX226='direct226:tkt:';
const DIRECT_CLOUD_PROXY_HOST226='proxy.deepchuni.xyz';
const DIRECT_CLOUD_PROXY_PORT226=8080;
const DIRECT_SYNC_MAX_BODY224=18*1024*1024;
const DIRECT_SYNC_ALLOWED_CORS224=new Set([
 'https://chunithm.wahlap.com',
 'https://new.chunithm-net.com',
 'https://chunithm-net-eng.com'
]);

function directSyncCorsHeaders224(request){
 const origin=String(request.headers.get('origin')||'').trim();
 if(!DIRECT_SYNC_ALLOWED_CORS224.has(origin))return {};
 return {
  'access-control-allow-origin':origin,
  'access-control-allow-methods':'GET, POST, OPTIONS',
  'access-control-allow-headers':'Authorization, Content-Type, X-DeepChuni-Sync-Token',
  'access-control-max-age':'600',
  'vary':'Origin'
 };
}

function directSyncJson224(data,status=200,request=null){
 const extra=request?directSyncCorsHeaders224(request):{};
 return new Response(JSON.stringify(data),{
  status,
  headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store',...extra}
 });
}

function b64urlEncode224(bytes){
 const arr=bytes instanceof Uint8Array?bytes:new TextEncoder().encode(String(bytes));
 let s='';
 for(let i=0;i<arr.length;i++)s+=String.fromCharCode(arr[i]);
 return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}

function b64urlDecode224(str){
 const pad=str.length%4===0?'': '='.repeat(4-(str.length%4));
 const bin=atob(str.replace(/-/g,'+').replace(/_/g,'/')+pad);
 const out=new Uint8Array(bin.length);
 for(let i=0;i<bin.length;i++)out[i]=bin.charCodeAt(i);
 return out;
}

async function directSyncSign224(payloadB64,env){
 const secret=String(env.SESSION_SECRET||env.TOKEN_SECRET||'deepchuni-local-dev-secret-224');
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode('dc-direct-sync-v1:'+secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const sig=await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(payloadB64));
 return b64urlEncode224(new Uint8Array(sig));
}

async function getDirectSyncTokenMeta224(userId,env){
 if(!env?.DB||!userId)return null;
 try{
  const row=await env.DB.prepare('SELECT spec FROM qq_bot_contexts149 WHERE qq_id=?').bind(DIRECT_SYNC_CTX_PREFIX224+userId).first();
  if(!row?.spec)return null;
  const parsed=JSON.parse(row.spec);
  return parsed&&typeof parsed==='object'?parsed:null;
 }catch{return null;}
}

async function issueDirectSyncToken224(user,env){
 if(!env?.DB)throw new AppError('数据库未配置，无法签发直连同步密钥',503,'DB_MISSING');
 const prev=await getDirectSyncTokenMeta224(user.id,env);
 const rev=(Number(prev?.rev)||0)+1;
 const now=Date.now();
 const payloadObj={u:String(user.id),r:rev,t:now};
 const payloadB64=b64urlEncode224(JSON.stringify(payloadObj));
 const sig=await directSyncSign224(payloadB64,env);
 const token=DIRECT_SYNC_TOKEN_PREFIX224+payloadB64+'.'+sig;
 const mask=token.slice(0,14)+'…'+token.slice(-6);
 const meta={rev,createdAt:now,lastUsedAt:prev?.lastUsedAt||null,mask};
 const farFuture=now+365*86400000*10;
 await env.DB.prepare('INSERT INTO qq_bot_contexts149(qq_id,spec,page,total_pages,expires_at) VALUES(?,?,1,1,?) ON CONFLICT(qq_id) DO UPDATE SET spec=excluded.spec,expires_at=excluded.expires_at')
  .bind(DIRECT_SYNC_CTX_PREFIX224+user.id,JSON.stringify(meta),farFuture).run();
 return {token,meta};
}

async function issueDirectCloudTicket226(user,env){
 if(!env?.DB)throw new AppError('数据库未配置，无法生成手机直连链接',503,'DB_MISSING');
 const bytes=new Uint8Array(10);
 crypto.getRandomValues(bytes);
 const ticket=[...bytes].map(b=>b.toString(16).padStart(2,'0')).join('');
 const now=Date.now(),expiresAt=now+10*60*1000;
 const rec={u:String(user.id),createdAt:now,expiresAt};
 await env.DB.prepare('INSERT INTO qq_bot_contexts149(qq_id,spec,page,total_pages,expires_at) VALUES(?,?,1,1,?) ON CONFLICT(qq_id) DO UPDATE SET spec=excluded.spec,expires_at=excluded.expires_at')
  .bind(DIRECT_CLOUD_TICKET_PREFIX226+ticket,JSON.stringify(rec),expiresAt).run();
 const proxyHost=String(env.DIRECT_CLOUD_PROXY_HOST||DIRECT_CLOUD_PROXY_HOST226).trim();
 const proxyPort=Number(env.DIRECT_CLOUD_PROXY_PORT||DIRECT_CLOUD_PROXY_PORT226)||8080;
 return {
  ok:true,
  ticket,
  expiresAt,
  proxyHost,
  proxyPort,
  wechatUrl:'http://tgk-wcaime.wahlap.com/dc?k='+ticket
 };
}

async function redeemDirectCloudTicket226(rawTicket,env){
 if(!env?.DB)return null;
 const ticket=String(rawTicket||'').trim().toLowerCase();
 if(!/^[a-f0-9]{16,32}$/.test(ticket))return null;
 const key=DIRECT_CLOUD_TICKET_PREFIX226+ticket;
 const row=await env.DB.prepare('SELECT spec,expires_at FROM qq_bot_contexts149 WHERE qq_id=?').bind(key).first();
 if(!row)return null;
 await env.DB.prepare('DELETE FROM qq_bot_contexts149 WHERE qq_id=?').bind(key).run().catch(()=>{});
 if(Number(row.expires_at||0)<=Date.now())return null;
 let parsed=null;
 try{parsed=JSON.parse(row.spec||'{}');}catch{return null;}
 const uid=String(parsed?.u||'');
 if(!uid)return null;
 const userRow=await env.DB.prepare('SELECT id,username,display_name FROM users WHERE id=?').bind(uid).first();
 if(!userRow)return null;
 const exp=Date.now()+15*60*1000;
 const payloadB64=b64urlEncode224(JSON.stringify({u:uid,e:exp,s:'cloud'}));
 const sig=await directSyncSign224('cloud:'+payloadB64,env);
 return {
  ok:true,
  pushToken:DIRECT_CLOUD_TOKEN_PREFIX226+payloadB64+'.'+sig,
  expiresAt:exp,
  user:{id:userRow.id,username:userRow.username,displayName:userRow.display_name||userRow.username}
 };
}

async function verifyDirectSyncToken224(rawToken,env){
 const token=String(rawToken||'').trim();
 if(token.startsWith(DIRECT_CLOUD_TOKEN_PREFIX226)){
  const rest=token.slice(DIRECT_CLOUD_TOKEN_PREFIX226.length);
  const dot=rest.indexOf('.');
  if(dot<=0||dot>=rest.length-1)return null;
  const payloadB64=rest.slice(0,dot),sig=rest.slice(dot+1);
  const expected=await directSyncSign224('cloud:'+payloadB64,env);
  if(sig.length!==expected.length)return null;
  let diff=0;
  for(let i=0;i<sig.length;i++)diff|=sig.charCodeAt(i)^expected.charCodeAt(i);
  if(diff!==0)return null;
  let parsed;
  try{parsed=JSON.parse(new TextDecoder().decode(b64urlDecode224(payloadB64)));}catch{return null;}
  const uid=String(parsed?.u||''),exp=Number(parsed?.e||0);
  if(!uid||parsed?.s!=='cloud'||!Number.isFinite(exp)||exp<=Date.now())return null;
  const row=await env.DB.prepare('SELECT id,username,display_name,qq,preferences_json,active_source_id,created_at FROM users WHERE id=?').bind(uid).first();
  if(!row)return null;
  let preferences={};
  try{preferences=JSON.parse(row.preferences_json||'{}')||{};}catch{}
  const user={id:row.id,username:row.username,display_name:row.display_name,qq:row.qq,preferences,active_source_id:row.active_source_id,created_at:row.created_at};
  return {user,meta:{rev:0,cloud:true}};
 }
 if(!token.startsWith(DIRECT_SYNC_TOKEN_PREFIX224))return null;
 const rest=token.slice(DIRECT_SYNC_TOKEN_PREFIX224.length);
 const dot=rest.indexOf('.');
 if(dot<=0||dot>=rest.length-1)return null;
 const payloadB64=rest.slice(0,dot),sig=rest.slice(dot+1);
 const expected=await directSyncSign224(payloadB64,env);
 if(sig.length!==expected.length)return null;
 let diff=0;
 for(let i=0;i<sig.length;i++)diff|=sig.charCodeAt(i)^expected.charCodeAt(i);
 if(diff!==0)return null;
 let parsed;
 try{parsed=JSON.parse(new TextDecoder().decode(b64urlDecode224(payloadB64)));}catch{return null;}
 const uid=String(parsed?.u||''),rev=Number(parsed?.r||0);
 if(!uid||!Number.isInteger(rev)||rev<1)return null;
 const meta=await getDirectSyncTokenMeta224(uid,env);
 if(!meta||Number(meta.rev)!==rev)return null;
 const row=await env.DB.prepare('SELECT id,username,display_name,qq,preferences_json,active_source_id,created_at FROM users WHERE id=?').bind(uid).first();
 if(!row)return null;
 let preferences={};
 try{preferences=JSON.parse(row.preferences_json||'{}')||{};}catch{}
 const user={id:row.id,username:row.username,display_name:row.display_name,qq:row.qq,preferences,active_source_id:row.active_source_id,created_at:row.created_at};
 return {user,meta};
}

function extractDirectSyncTokenFromReq224(request){
 const h=String(request.headers.get('x-deepchuni-sync-token')||'').trim();
 if(h)return h;
 const auth=String(request.headers.get('authorization')||'').trim();
 if(/^bearer\s+/i.test(auth))return auth.replace(/^bearer\s+/i,'').trim();
 return '';
}

// ============================================================================
// Lightweight CHUNITHM-NET HTML Decoding & Parsers (zero external DOM deps!)
// ============================================================================
function decodeHtmlEntities224(s){
 return String(s||'').replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp|#039);/gi,(m,code)=>{
  const c=String(code).toLowerCase();
  if(c==='amp')return '&';
  if(c==='lt')return '<';
  if(c==='gt')return '>';
  if(c==='quot')return '"';
  if(c==='apos'||c==='#039')return "'";
  if(c==='nbsp')return ' ';
  if(c.startsWith('#x')){const n=parseInt(c.slice(2),16);return Number.isFinite(n)?String.fromCodePoint(n):m;}
  if(c.startsWith('#')){const n=parseInt(c.slice(1),10);return Number.isFinite(n)?String.fromCodePoint(n):m;}
  return m;
 });
}

function stripTags224(html){
 return decodeHtmlEntities224(String(html||'').replace(/<[^>]+>/g,' ')).replace(/\s+/g,' ').trim();
}

function normMatchKey224(s){
 return String(s||'').normalize('NFKC').toLowerCase().replace(/[\s\u3000]+/g,' ').trim();
}

function normCompactKey224(s){
 return String(s||'').normalize('NFKC').toLowerCase().replace(/[\s\u3000・･\-‐‑‒–—―~!！?？:：'’"“”()（）\[\]【】「」『』.,。、/／]+/g,'');
}

function parseChunithmColorFromClass224(cls){
 const c=String(cls||'').toLowerCase();
 if(/rainbow|虹/.test(c))return 'rainbow';
 if(/platina|platinum|白金/.test(c))return 'platina';
 if(/gold|金/.test(c))return 'gold';
 if(/silver|银|銀/.test(c))return 'silver';
 if(/ultima|kop|staff|geki|ongeki|maimai|image/.test(c))return /ultima/.test(c)?'ultima':'gold';
 return 'normal';
}

function parseChunithmHomeHtml224(html){
 const src=String(html||'');
 if(!src)return {};
 const out={};
 // Player name
 const nameM=src.match(/class="[^"]*player_name_in[^"]*"[^>]*>([\s\S]*?)<\/div>/i)
  ||src.match(/class="[^"]*player_name[^"]*"[^>]*>([\s\S]*?)<\/(?:div|span)>/i);
 if(nameM)out.name=stripTags224(nameM[1]).slice(0,48);
 // Rating (supports both img-digit blocks and plain numeric text)
 const rateBlockM=src.match(/class="[^"]*player_rating_num_block[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
 if(rateBlockM){
  const digits=[...rateBlockM[1].matchAll(/rating_[a-z0-9]+_([0-9]|comma|period|dot)\.(?:png|webp)/gi)]
   .map(m=>/comma|period|dot/i.test(m[1])?'.':m[1]).join('');
  const rv=Number(digits||stripTags224(rateBlockM[1]).replace(/[^0-9.]/g,''));
  if(Number.isFinite(rv)&&rv>0&&rv<30)out.rating=Number(rv.toFixed(2));
 }
 if(!Number.isFinite(out.rating)){
  const rTextM=src.match(/RATING[\s\S]{0,160}?([12]?\d\.\d{2})/i);
  if(rTextM){const rv=Number(rTextM[1]);if(Number.isFinite(rv)&&rv>0&&rv<30)out.rating=rv;}
 }
 // Player level & reincarnation (reborn_count)
 const lvM=src.match(/class="[^"]*player_lv(?:_num)?[^"]*"[^>]*>([\s\S]*?)<\/(?:div|span)>/i);
 if(lvM){
  const lv=Number(stripTags224(lvM[1]).replace(/[^0-9]/g,''));
  if(Number.isInteger(lv)&&lv>=1&&lv<=999)out.level=lv;
 }
 const rebM=src.match(/class="[^"]*player_reborn(?:_num)?[^"]*"[^>]*>([\s\S]*?)<\/(?:div|span)>/i);
 if(rebM){
  const rb=Number(stripTags224(rebM[1]).replace(/[^0-9]/g,''));
  if(Number.isInteger(rb)&&rb>=0&&rb<=99){out.reborn_count=rb;out.reincarnation=rb;}
 }
 // Equipped trophy (honor) — inspect class, style background-image, and inner img
 const honorWrap=src.match(/<div[^>]+class="([^"]*player_honor_short[^"]*)"([^>]*)>([\s\S]*?)<\/div>\s*<\/div>/i)
  ||src.match(/<div[^>]+class="([^"]*honor_block[^"]*)"([^>]*)>([\s\S]*?)<\/div>/i);
 const honorTextM=src.match(/class="[^"]*player_honor_text[^"]*"[^>]*>([\s\S]*?)<\/(?:div|span)>/i);
 if(honorTextM){
  const hName=stripTags224(honorTextM[1]).slice(0,160);
  const hColor=parseChunithmColorFromClass224((honorWrap?.[1]||'')+' '+(honorWrap?.[2]||'')+' '+(honorWrap?.[3]?.slice(0,260)||''));
  if(hName)out.trophy={name:hName,color:hColor};
 }
 // Class emblem (base & medal 1..6)
 const ceBase=src.match(/classemblem_base_0?([1-6])/i);
 const ceMedal=src.match(/classemblem_medal_0?([1-6])/i);
 if(ceBase||ceMedal){
  out.class_emblem={base:ceBase?Number(ceBase[1]):0,medal:ceMedal?Number(ceMedal[1]):0};
 }
 // Rating possession / nameplate board color
 const boardM=src.match(/player_data_right[\s\S]{0,400}?(rainbow|platina|platinum|gold|silver)/i)
  ||src.match(/rating_(rainbow|platina|platinum|gold|silver)/i);
 if(boardM){
  const b=boardM[1].toLowerCase()==='platinum'?'platina':boardM[1].toLowerCase();
  out.rating_possession=b;
 }
 // Equipped character from home page (optional fallback if characterList isn't uploaded)
 const charImgM=src.match(/class="[^"]*player_chara[^"]*"[^>]*>[\s\S]{0,600}?<img[^>]+src="([^"]+)"[^>]*>/i);
 if(charImgM){
  const altM=charImgM[0].match(/alt="([^"]+)"/i);
  const idM=charImgM[1].match(/(\d{3,6})/);
  out.equippedCharacterHint={
   name:altM?decodeHtmlEntities224(altM[1]).trim():'',
   imgId:idM?Number(idM[1]):null
  };
 }
 // Friend code if present on home/friend page
 const fc=parseChunithmFriendCodeHtml224(src);
 if(fc)out.friend_code=fc;
 return out;
}

function parseChunithmFriendCodeHtml224(html){
 const src=String(html||'');
 const m=src.match(/class="[^"]*(?:user_data_friend_code|friend_code)[^"]*"[^>]*>([\s\S]*?)<\/(?:div|span)>/i)
  ||src.match(/好友码[\s\S]{0,120}?(\d{10,18})/i)
  ||src.match(/フレンドコード[\s\S]{0,120}?(\d{10,18})/i);
 if(!m)return '';
 const digits=stripTags224(m[1]).replace(/\D+/g,'');
 return digits.length>=5&&digits.length<=20?digits:'';
}

function parseChunithmMusicListHtml224(html,fallbackDiff=null){
 const src=String(html||'');
 if(!src)return [];
 const DIFF_MAP={basic:0,advanced:1,expert:2,master:3,ultima:4,worldsend:5,worlds_end:5};
 // Split cleanly on every musiclist_box container (handles standard & WORLD'S END lists)
 const blocks=src.split(/(?=<div[^>]+class="[^"]*musiclist_box[^"]*")/i).slice(1);
 const out=[];
 for(const blk of blocks){
  const endCut=blk.indexOf('</form>');
  const chunk=endCut>0?blk.slice(0,endCut+7):blk.slice(0,2600);
  const scoreM=chunk.match(/class="[^"]*play_musicdata_highscore[^"]*"[^>]*>[\s\S]*?<span[^>]*>([\d,]+)<\/span>/i)
   ||chunk.match(/class="[^"]*play_musicdata_highscore[^"]*"[^>]*>([\d,\s]+)<\/div>/i);
  if(!scoreM)continue;
  const score=Number(String(scoreM[1]).replace(/[^0-9]/g,''));
  if(!Number.isFinite(score)||score<0||score>1010000)continue;
  const titleM=chunk.match(/class="[^"]*music_title[^"]*"[^>]*>([\s\S]*?)<\/(?:div|span)>/i);
  const title=titleM?stripTags224(titleM[1]):'';
  const idxM=chunk.match(/name=["']idx["'][^>]*value=["'](\d+)["']/i)||chunk.match(/value=["'](\d+)["'][^>]*name=["']idx["']/i);
  const songId=idxM?Number(idxM[1]):null;
  if(!title&&songId==null)continue;
  const clsM=chunk.match(/class="([^"]*musiclist_box[^"]*)"/i);
  const bgM=(clsM?.[1]||'').match(/\bbg_(basic|advanced|expert|master|ultima|worldsend|worlds_end)\b/i);
  const levelIndex=bgM?DIFF_MAP[bgM[1].toLowerCase()]:(Number.isInteger(fallbackDiff)?fallbackDiff:null);
  if(levelIndex===null||levelIndex<0||levelIndex>5)continue;
  // Parse FC / AJ / AJC & Full Chain icons
  let fullCombo=null,fullChain=null;
  const iconWrap=chunk.match(/class="[^"]*play_musicdata_icon[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
  if(iconWrap){
   const imgs=[...iconWrap[1].matchAll(/src="([^"]+)"/gi)].map(m=>m[1].toLowerCase());
   for(const u of imgs){
    if(u.includes('alljusticecritical')||u.includes('icon_ajc'))fullCombo='alljusticecritical';
    else if(u.includes('alljustice')&&fullCombo!=='alljusticecritical')fullCombo='alljustice';
    else if(u.includes('fullcombo')&&!fullCombo)fullCombo='fullcombo';
    if(u.includes('fullchain2')||u.includes('fullchain_gold'))fullChain='fullchain2';
    else if(u.includes('fullchain')&&!fullChain)fullChain='fullchain';
   }
  }
  if(score===1010000)fullCombo='alljusticecritical';
  out.push({
   ...(Number.isInteger(songId)?{id:songId}:{}),
   title,
   level_index:levelIndex,
   score,
   full_combo:fullCombo,
   full_chain:fullChain
  });
 }
 return out;
}

function buildAvatarLookup224(){
 const byGameId=new Map();
 const byExactName=new Map();
 const byCompactName=new Map();
 const list=Array.isArray(AVATAR_CATALOG?.avatars)?AVATAR_CATALOG.avatars:[];
 for(const a of list){
  if(Number.isInteger(a.gameId)&&!byGameId.has(a.gameId))byGameId.set(a.gameId,a);
  const n1=normMatchKey224(a.name);
  if(n1&&!byExactName.has(n1))byExactName.set(n1,a);
  const n2=normCompactKey224(a.name);
  if(n2&&!byCompactName.has(n2))byCompactName.set(n2,a);
  if(a.label){
   const l1=normMatchKey224(a.label);
   if(l1&&!byExactName.has(l1))byExactName.set(l1,a);
  }
 }
 return {byGameId,byExactName,byCompactName};
}

function parseChunithmCharacterListHtml224(html){
 const src=String(html||'');
 if(!src)return [];
 // Match each character card block on /mobile/collection/characterList/
 const splitter=/(?=<div[^>]+class="[^"]*(?:box01\s+w420|character_list_box|character_box|list_chara_box)[^"]*")/i;
 const parts=src.split(splitter).slice(1);
 const results=[];
 const seen=new Set();
 for(const raw of parts){
  const chunk=raw.slice(0,2800);
  const nameM=chunk.match(/class="[^"]*(?:character_name_block|list_chara_name|character_name|chara_name)[^"]*"[^>]*>([\s\S]*?)<\/(?:div|span|a)>/i);
  const name=nameM?stripTags224(nameM[1]).slice(0,100):'';
  if(!name)continue;
  // Extract exact character level / rank (supports both digit-span & "RANK 25" / "Lv.25" layouts)
  let level=null;
  const lvBlockM=chunk.match(/class="[^"]*(?:character_list_rank_num|character_rank_num|character_rank|chara_rank|list_chara_rank|character_lv)[^"]*"[^>]*>([\s\S]*?)<\/(?:div|span)>/i);
  if(lvBlockM){
   const n=Number(stripTags224(lvBlockM[1]).replace(/[^0-9]/g,''));
   if(Number.isInteger(n)&&n>=1&&n<=200)level=n;
  }
  if(level===null){
   const txtLvM=chunk.match(/(?:RANK|Lv\.?|等级)\s*[:：]?\s*(\d{1,3})/i);
   if(txtLvM){
    const n=Number(txtLvM[1]);
    if(Number.isInteger(n)&&n>=1&&n<=200)level=n;
   }
  }
  if(level===null){
   const digits=[...chunk.matchAll(/num_s_lv_(\d)\.(?:png|webp)/gi)].map(m=>m[1]).join('');
   if(digits&&Number(digits)>0&&Number(digits)<=200)level=Number(digits);
  }
  const idxM=chunk.match(/name=["'](?:chara|character|idx)["'][^>]*value=["'](\d+)["']/i)
   ||chunk.match(/value=["'](\d+)["'][^>]*name=["'](?:chara|character|idx)["']/i)
   ||chunk.match(/data-chara-id=["'](\d+)["']/i);
  const rawId=idxM?Number(idxM[1]):null;
  const fav=/chara_fav_on|icon_fav_on|is-fav|fav_on/i.test(chunk);
  const equipped=/is-equipped|character_current|icon_set_on|装备中|セット中/i.test(chunk);
  const dedupKey=rawId!=null?('id:'+rawId):('n:'+normMatchKey224(name));
  if(seen.has(dedupKey))continue;
  seen.add(dedupKey);
  results.push({
   ...(Number.isInteger(rawId)?{id:rawId}:{}),
   name,
   level,
   ...(fav?{fav:1}:{}),
   ...(equipped?{equipped:true}:{})
  });
 }
 return results;
}

function parseChunithmTrophyListHtml224(html){
 const src=String(html||'');
 if(!src)return [];
 const splitter=/(?=<div[^>]+class="[^"]*(?:honor_block|trophy_block|collection_trophy_block|trophy_list_box|honor_list_box)[^"]*")/i;
 const parts=src.split(splitter).slice(1);
 const out=[];
 const seen=new Set();
 for(const raw of parts){
  const chunk=raw.slice(0,1800);
  const openTagM=chunk.match(/^<div[^>]+class="([^"]+)"/i);
  const textM=chunk.match(/class="[^"]*(?:honor_text|trophy_text|trophy_name|honor_name)[^"]*"[^>]*>([\s\S]*?)<\/(?:div|span)>/i);
  const name=textM?stripTags224(textM[1]).slice(0,160):'';
  if(!name)continue;
  const clsStr=(openTagM?.[1]||'')+' '+((chunk.match(/class="[^"]*(?:honor_bg|trophy_bg|honor_short|trophy_frame)[^"]*"/gi)||[]).join(' '));
  const color=parseChunithmColorFromClass224(clsStr);
  const idxM=chunk.match(/name=["'](?:trophy|honor|idx)["'][^>]*value=["'](\d+)["']/i)
   ||chunk.match(/value=["'](\d+)["'][^>]*name=["'](?:trophy|honor|idx)["']/i);
  const rawId=idxM?Number(idxM[1]):null;
  const key=normMatchKey224(name)+'|'+color;
  if(seen.has(key))continue;
  seen.add(key);
  out.push({
   ...(Number.isInteger(rawId)?{id:rawId}:{}),
   name,
   color
  });
 }
 return out;
}

function resolveDirectCharacters224(rawChars,equippedHint=null){
 const lookup=buildAvatarLookup224();
 const byId=new Map();
 const list=Array.isArray(rawChars)?rawChars:[];
 let equippedChar=null;
 for(const item of list.slice(0,4000)){
  if(!item||typeof item!=='object')continue;
  const name=String(item.name||'').replace(/[\p{Cc}]/gu,'').trim().slice(0,100);
  const rawId=Number(item.id??item.characterId??item.character_id);
  const rawLv=Number(item.level??item.rank);
  const level=Number.isInteger(rawLv)&&rawLv>=1&&rawLv<=200?rawLv:null;
  let av=Number.isInteger(rawId)?lookup.byGameId.get(rawId):null;
  if(!av&&name)av=lookup.byExactName.get(normMatchKey224(name))||lookup.byCompactName.get(normCompactKey224(name))||null;
  let cid=av&&Number.isInteger(av.gameId)?av.gameId:(Number.isInteger(rawId)&&rawId>0?rawId:null);
  if(cid===null){
   if(!name)continue;
   let h=2166136261;
   for(const ch of name)h=Math.imul(h^ch.codePointAt(0),16777619);
   cid=1000000+(h>>>0)%9000000;
  }
  const entry={
   id:cid,
   name:av?.name||name||('角色 #'+cid),
   level,
   ...(level==null?{rankUnknown:true}:{}),
   ...(item.fav?{fav:1}:{})
  };
  const prev=byId.get(cid);
  if(!prev||entry.level>prev.level)byId.set(cid,entry);
  if(item.equipped)equippedChar=entry;
 }
 if(!equippedChar&&equippedHint){
  if(Number.isInteger(equippedHint.imgId)&&byId.has(equippedHint.imgId)){
   equippedChar=byId.get(equippedHint.imgId);
  }else if(equippedHint.name){
   const target=normCompactKey224(equippedHint.name);
   for(const c of byId.values()){
    if(normCompactKey224(c.name)===target){equippedChar=c;break;}
   }
  }
 }
 const chars=[...byId.values()].sort((a,b)=>b.level-a.level||a.id-b.id);
 if(equippedChar)equippedChar=byId.get(equippedChar.id);
 return {characters:chars,equipped:equippedChar};
}

function buildDirectSongLookup224(){
 const byId=new Map();
 const byTitleStd=new Map();
 const byTitleWe=new Map();
 const byCompactStd=new Map();
 const byCompactWe=new Map();
 const addSong=s=>{
  if(!s||!Number.isFinite(Number(s.id)))return;
  const sid=Number(s.id);
  if(!byId.has(sid))byId.set(sid,s);
  const isWe=sid>=8000||(Array.isArray(s.difficulties)&&s.difficulties.length>0&&s.difficulties.every(d=>Number(d.difficulty)===5));
  const t1=normMatchKey224(s.title);
  const t2=normCompactKey224(s.title);
  if(isWe){
   if(t1&&!byTitleWe.has(t1))byTitleWe.set(t1,s);
   if(t2&&!byCompactWe.has(t2))byCompactWe.set(t2,s);
  }else{
   if(t1&&!byTitleStd.has(t1))byTitleStd.set(t1,s);
   if(t2&&!byCompactStd.has(t2))byCompactStd.set(t2,s);
  }
 };
 for(const s of CATALOG?.songs||[])addSong(s);
 for(const s of DELETED_SONGS_JP?.songs||[])addSong(s);
 return {byId,byTitleStd,byTitleWe,byCompactStd,byCompactWe};
}

function normalizeDirectScores224(rawScores){
 const lookup=buildDirectSongLookup224();
 const best=new Map();
 const unmatched=[];
 const lampRank={fullcombo:1,alljustice:2,alljusticecritical:3};
 const chainRank={fullchain:1,fullchain2:2};
 for(const item of (Array.isArray(rawScores)?rawScores:[]).slice(0,25000)){
  if(!item||typeof item!=='object')continue;
  const di=Number(item.level_index??item.difficulty??item.diff);
  if(!Number.isInteger(di)||di<0||di>5)continue;
  const sc=Number(item.score);
  if(!Number.isFinite(sc)||sc<0||sc>1010000)continue;
  const score=Math.round(sc);
  const isWe=di===5;
  let song=null;
  const rawId=Number(item.id??item.song_id??item.songId);
  if(Number.isInteger(rawId)&&lookup.byId.has(rawId)){
   const cand=lookup.byId.get(rawId);
   const titleFits=!item.title||normCompactKey224(cand.title)===normCompactKey224(item.title);
   if(titleFits&&(!isWe||cand.id>=8000||(cand.difficulties||[]).some(d=>Number(d.difficulty)===5)))song=cand;
  }
  const title=String(item.title||'').trim();
  if(!song&&title){
   const k1=normMatchKey224(title),k2=normCompactKey224(title);
   song=isWe
    ?(lookup.byTitleWe.get(k1)||lookup.byCompactWe.get(k2)||lookup.byTitleStd.get(k1)||lookup.byCompactStd.get(k2)||null)
    :(lookup.byTitleStd.get(k1)||lookup.byCompactStd.get(k2)||null);
  }
  if(!song){
   unmatched.push(title||('ID '+rawId));
   continue;
  }
  const diffMeta=(song.difficulties||[]).find(d=>Number(d.difficulty)===di)||null;
  const fcRaw=String(item.full_combo??item.fc??'').toLowerCase().trim();
  let fullCombo=score===1010000?'alljusticecritical':(['fullcombo','alljustice','alljusticecritical'].includes(fcRaw)?fcRaw:null);
  const fchRaw=String(item.full_chain??item.fullChain??'').toLowerCase().trim();
  const fullChain=['fullchain','fullchain2'].includes(fchRaw)?fchRaw:null;
  const rank=[['sssp',1009000],['sss',1007500],['ssp',1005000],['ss',1000000],['sp',990000],['s',975000],['aaa',950000],['aa',925000],['a',900000],['bbb',800000],['bb',700000],['b',600000],['c',500000],['d',0]].find(x=>score>=x[1])?.[0]||'d';
  const k=song.id+':'+di;
  const prev=best.get(k);
  const rec={
   id:song.id,
   song_name:song.title,
   level:diffMeta?.level||item.level||'',
   level_index:di,
   score,
   rank,
   full_combo:fullCombo,
   full_chain:fullChain,
   clear:['clear','hard','brave','absolute','catastrophy','failed'].includes(item.clear)?item.clear:score>=800000?'clear':'failed'
  };
  if(!prev){
   best.set(k,rec);
  }else{
   best.set(k,{
    ...prev,
    score:Math.max(prev.score,rec.score),
    rank:rec.score>=prev.score?rec.rank:prev.rank,
    full_combo:(lampRank[rec.full_combo]||0)>(lampRank[prev.full_combo]||0)?rec.full_combo:prev.full_combo,
    full_chain:(chainRank[rec.full_chain]||0)>(chainRank[prev.full_chain]||0)?rec.full_chain:prev.full_chain
   });
  }
 }
 return {scores:[...best.values()],unmatched};
}

function parseDirectSyncPayload224(input){
 if(!input||typeof input!=='object')throw new AppError('请提交有效的 JSON 或 CHUNITHM-NET HTML 同步数据',400,'INVALID_PAYLOAD');
 const region=['cn','jp','intl'].includes(String(input.region||'').toLowerCase())?String(input.region).toLowerCase():'cn';
 const mode=String(input.mode||'direct-proxy').slice(0,32);
 const htmlObj=input.html&&typeof input.html==='object'?input.html:{};
 const htmlFiles=Array.isArray(input.htmlFiles)?input.htmlFiles:[];

 // Auto-classify uploaded HTML files when coming from multi-file HTML drag-and-drop import
 const homeHtmlParts=[];
 const friendHtmlParts=[];
 const charHtmlParts=[];
 const trophyHtmlParts=[];
 const scoreHtmlParts=[];
 if(htmlObj.home)homeHtmlParts.push(String(htmlObj.home));
 if(htmlObj.friendCode||htmlObj.friend_code)friendHtmlParts.push(String(htmlObj.friendCode||htmlObj.friend_code));
 if(htmlObj.characters||htmlObj.characterList)charHtmlParts.push(String(htmlObj.characters||htmlObj.characterList));
 if(htmlObj.trophies||htmlObj.trophy||htmlObj.honor)trophyHtmlParts.push(String(htmlObj.trophies||htmlObj.trophy||htmlObj.honor));
 const diffKeys=[['basic',0],['advanced',1],['expert',2],['master',3],['ultima',4],['worldsEnd',5],['worlds_end',5]];
 for(const [dk,di] of diffKeys){
  if(htmlObj[dk])scoreHtmlParts.push({html:String(htmlObj[dk]),diff:di});
 }
 if(htmlFiles.length>24)throw new AppError('每次最多上传 24 份，请分批导入',413,'DIRECT_LIMIT');
 for(const hf of htmlFiles){
  const text=String(typeof hf==='string'?hf:hf?.content||'');
  const fname=String(hf?.name||'').toLowerCase();
  if(!text)continue;
  if(/player_name_in|player_rating_num_block/i.test(text))homeHtmlParts.push(text);
  if(/user_data_friend_code|フレンドコード|好友码/i.test(text))friendHtmlParts.push(text);
  if(/character_list_box|character_name_block|character_list_rank_num|characterlist/i.test(text)||fname.includes('chara'))charHtmlParts.push(text);
  if(/honor_block|trophy_block|collection_trophy|trophy_text|honor_text/i.test(text)||fname.includes('trophy')||fname.includes('honor'))trophyHtmlParts.push(text);
  if(/musiclist_box/i.test(text))scoreHtmlParts.push({html:text,diff:null});
 }

 const parsedHome=homeHtmlParts.reduce((acc,h)=>({...acc,...parseChunithmHomeHtml224(h)}),{});
 let friendCode=String(input.player?.friend_code||input.player?.friendCode||parsedHome.friend_code||'').replace(/\D+/g,'');
 if(!friendCode){
  for(const fh of friendHtmlParts){
   const fc=parseChunithmFriendCodeHtml224(fh);
   if(fc){friendCode=fc;break;}
  }
 }

 const rawScores=[...(Array.isArray(input.scores)?input.scores:[])];
 for(const sp of scoreHtmlParts){
  rawScores.push(...parseChunithmMusicListHtml224(sp.html,sp.diff));
 }
 const {scores,unmatched}=normalizeDirectScores224(rawScores);

 const rawChars=[...(Array.isArray(input.characters)?input.characters:[])];
 for(const ch of charHtmlParts)rawChars.push(...parseChunithmCharacterListHtml224(ch));
 if(input.player?.character)rawChars.push({...input.player.character,equipped:true});
 const eqHint=input.player?.equippedCharacterHint||parsedHome.equippedCharacterHint||null;
 const {characters,equipped:equippedChar}=resolveDirectCharacters224(rawChars,eqHint);

 const rawTrophies=[
  ...(Array.isArray(input.trophies)?input.trophies:[]),
  ...(Array.isArray(input.ownedTrophies)?input.ownedTrophies:[])
 ];
 for(const th of trophyHtmlParts)rawTrophies.push(...parseChunithmTrophyListHtml224(th));
 const inventoryCount=rawTrophies.length;
 if(parsedHome.trophy)rawTrophies.push(parsedHome.trophy);
 if(input.player?.trophy)rawTrophies.push(input.player.trophy);
 const trophies=normalizeOwnedTrophies109(rawTrophies,ownedTrophyCatalog109());

 const rawPlayer=input.player&&typeof input.player==='object'?input.player:{};
 const playerName=String(rawPlayer.name||parsedHome.name||'CHUNITHM 玩家').replace(/[\p{Cc}]/gu,'').trim().slice(0,48)||'CHUNITHM 玩家';
 const rating=Number.isFinite(Number(rawPlayer.rating))?Number(rawPlayer.rating):(Number.isFinite(parsedHome.rating)?parsedHome.rating:0);
 const equippedTrophyRaw=rawPlayer.trophy||parsedHome.trophy||null;
 const equippedTrophy=equippedTrophyRaw?(normalizeOwnedTrophies109([equippedTrophyRaw],ownedTrophyCatalog109())[0]||null):null;

 const rebornRaw=rawPlayer.reborn_count??rawPlayer.reincarnation??parsedHome.reborn_count??parsedHome.reincarnation;
 const rebornNum=rebornRaw==null?NaN:Number(rebornRaw);
 const player={
  name:playerName,
  rating,
  friend_code:friendCode||'',
  ...(Number.isInteger(Number(rawPlayer.level??parsedHome.level))?{level:Number(rawPlayer.level??parsedHome.level)}:{}),
  ...(Number.isInteger(rebornNum)&&rebornNum>=0&&rebornNum<=99?{reborn_count:rebornNum,reincarnation:rebornNum}:{}),
  ...(rawPlayer.rating_possession||parsedHome.rating_possession?{rating_possession:rawPlayer.rating_possession||parsedHome.rating_possession}:{}),
  ...(rawPlayer.class_emblem||parsedHome.class_emblem?{class_emblem:rawPlayer.class_emblem||parsedHome.class_emblem}:{}),
  ...(equippedTrophy?{trophy:equippedTrophy}:{}),
  ...(equippedChar?{character:equippedChar}:{})
 };

 if(rawScores.length>25000||rawChars.length>4000||rawTrophies.length>8000)throw new AppError('记录数超过直连导入上限',413,'DIRECT_LIMIT');
 const collections=mergeDirectCollections225({},input.collections);
 const pages=Array.isArray(input.pages)?input.pages:[];
 const required=['basic','advanced','expert','master','ultima','worldsEnd','characters','trophies'];
 const labels=['BASIC','ADVANCED','EXPERT','MASTER','ULTIMA','WE','角色列表','称号'];
 const requiredRows=new Set(['characters','trophies']);
 const optional=['plates','icons','voices'];
 const incomplete=[];
 for(const [i,key] of required.entries()){
  const parts=pages.filter(p=>p?.kind===key);
  if(!parts.length||parts.some(p=>p.status!==200||p.errors||p.missingRanks||(requiredRows.has(key)&&(!p.rows||!p.read))))incomplete.push(labels[i]);
 }
 for(const key of optional){
  const parts=pages.filter(p=>p?.kind===key);
  if(parts.some(p=>p.status!==200||p.errors))incomplete.push({plates:'名牌版',icons:'地图头像',voices:'系统语音'}[key]);
 }
 if(!player.friend_code||!player.rating||(!player.character&&!characters.length))incomplete.push('个人资料');
 const unknownRanks=characters.filter(c=>c.level==null).length;
 if(unknownRanks)incomplete.push(unknownRanks+' 个角色等级');
 if(unmatched.length)incomplete.push(unmatched.length+' 条成绩未匹配曲库');
 if(scores.length+unmatched.length<rawScores.length)incomplete.push('重复或无效成绩');
 if(trophies.length<inventoryCount)incomplete.push('称号归并或未匹配');
 return {region,mode,player,scores,characters,trophies,inventoryCount,collections,incomplete,unmatched};
}

function mergeDirectCollections225(before,after){
 const collections={};
 for(const kind of ['plates','icons','voices']){
  const entries=new Map();
  for(const source of [before,after]){
   if(!Array.isArray(source?.[kind]))continue;
   for(const row of source[kind]){
    const id=Number.isSafeInteger(row?.id)&&row.id>=0?row.id:null;
    const name=typeof row?.name==='string'?row.name.trim().slice(0,160):'';
    if(id!=null||name)entries.set(id??name,{id,name});
   }
  }
  collections[kind]=[...entries.values()];
 }
 return collections;
}

async function saveDirectSource224(user,parsed,env){
 if(!env?.DB)throw new AppError('数据库未配置',503,'DB_MISSING');
 const now=Date.now();
 const provider='direct';
 const identity=parsed.player.friend_code||('direct-'+String(user.id).slice(0,12));
 const existingSrc=await env.DB.prepare('SELECT id,preferences,payload FROM sources WHERE user_id=? AND provider=? AND friend_code=?').bind(user.id,provider,identity).first();
 const existingPref=(()=>{try{return JSON.parse(existingSrc?.preferences||'{}');}catch{return {};}})();
 const prevPayload=(()=>{try{return JSON.parse(existingSrc?.payload||'{}');}catch{return {};}})();
 const prevScores=Array.isArray(prevPayload?.scores)?prevPayload.scores:[];

 // Merge intelligently when user pushes a partial update (e.g. only collections or only 1 difficulty)
 const scoreMap=new Map(prevScores.map(s=>[s.id+':'+s.level_index,s]));
 let created=0,updated=0;
 for(const s of parsed.scores){
  const k=s.id+':'+s.level_index;
  const prev=scoreMap.get(k);
  if(!prev){
   created++;
   scoreMap.set(k,s);
  }else if(s.score!==prev.score||s.full_combo!==prev.full_combo||s.full_chain!==prev.full_chain){
   updated++;
   scoreMap.set(k,{...prev,...s});
  }
 }
 const finalScores=[...scoreMap.values()];
 const characterMap=new Map((prevPayload.characters||[]).map(c=>[c.id,c]));
 for(const c of parsed.characters){
  const previous=characterMap.get(c.id);
  if(!previous||c.level>=previous.level)characterMap.set(c.id,c);
 }
 const finalCharacters=[...characterMap.values()];
 const collections=mergeDirectCollections225(prevPayload.collections,parsed.collections);
 const prevPlayer=prevPayload?.player&&typeof prevPayload.player==='object'?prevPayload.player:{};
 const mergedPlayer={
  ...prevPlayer,
  ...parsed.player,
  rating:parsed.player.rating||prevPlayer.rating||0,
  name:parsed.player.name&&parsed.player.name!=='CHUNITHM 玩家'?parsed.player.name:(prevPlayer.name||parsed.player.name),
  friend_code:parsed.player.friend_code||prevPlayer.friend_code||identity,
  ...(parsed.player.character?{character:parsed.player.character}:(prevPlayer.character?{character:prevPlayer.character}:{})),
  ...(parsed.player.trophy?{trophy:parsed.player.trophy}:(prevPlayer.trophy?{trophy:prevPlayer.trophy}:{}))
 };

 if(mergedPlayer.character)mergedPlayer.character=characterMap.get(mergedPlayer.character.id)||mergedPlayer.character;
 const automatic=['direct-proxy','direct-net225','direct-cloud226','direct-bookmarklet'].includes(parsed.mode);
 if(automatic&&!parsed.scores.length){
  throw new AppError('本次未识别到可入库成绩（未匹配 '+parsed.unmatched.length+' 条）。已停止同步，请检查各难度读取结果。',400,'EMPTY_DIRECT_SYNC');
 }
 if(!parsed.scores.length&&!parsed.characters.length&&!(parsed.inventoryCount&&parsed.trophies.length)&&!Object.values(parsed.collections).some(arr=>arr.length)){
  throw new AppError('未能从上传内容中解析出有效成绩、角色或称号，请确认包含 CHUNITHM-NET 网页内容',400,'EMPTY_DIRECT_SYNC');
 }

 const collectionInfo=Object.entries({plates:'名牌版',icons:'地图头像',voices:'系统语音'}).map(([k,n])=>n+' '+parsed.collections[k].length).join(' · ');
 const syncSummary='本次读取 '+parsed.scores.length+' 条成绩 · '+parsed.characters.length+' 名角色 · '+parsed.trophies.length+' 个称号 · '+collectionInfo+
  (parsed.incomplete.length?'。待核对 '+parsed.incomplete.join('、'):'。各类页面均已识别。');
 const sourceTag=parsed.region==='cn'?'cn_arcade':'other';
 const payload={
  player:mergedPlayer,
  scores:finalScores,
  characters:finalCharacters,
  collections,
  meta:{
   syncSummary,
   directIncomplete:parsed.incomplete,
   provider:'DeepChuni 直连',
   mode:parsed.mode,
   region:parsed.region,
   readAt:new Date(now).toISOString(),
   charactersStatus:finalCharacters.length>1?'ready':(finalCharacters.length===1?'equipped_only':'empty'),
   charactersReadAt:parsed.characters.length?new Date(now).toISOString():prevPayload?.meta?.charactersReadAt||null,
   ownedCharacterCount:finalCharacters.length,
   ownedTrophyCount:parsed.trophies.length||(Number(prevPayload?.meta?.ownedTrophyCount)||0)
  }
 };

 const preMatched=matchAvatarByCharacterId(payload);
 payload.meta.characterAvatar={
  characterId:extractPlayerCharacterId(payload),
  matched:Boolean(preMatched),
  avatarId:preMatched?.id||null,
  avatarName:preMatched?.name||null
 };

 const id=existingSrc?.id||crypto.randomUUID();
 const summaryMeta=await sourceSummaryMetaWithRating108(provider,parsed.mode,identity,payload,existingPref,env);
 const elig=sourceSampleEligible(provider,parsed.mode,payload,sourceTag);
 const cred={provider,mode:parsed.mode,region:parsed.region,updatedAt:now};

 await env.DB.prepare(
  'INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,summary_meta,source_tag,sample_eligible,synced_at,bound_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(user_id,provider,friend_code) DO UPDATE SET mode=excluded.mode,credentials=excluded.credentials,payload=excluded.payload,summary_meta=excluded.summary_meta,source_tag=excluded.source_tag,sample_eligible=excluded.sample_eligible,synced_at=excluded.synced_at'
 ).bind(id,user.id,provider,parsed.mode,identity,await seal(cred,env),JSON.stringify(payload),summaryMeta,sourceTag,elig,now,now).run();

 const row=await env.DB.prepare('SELECT id,preferences FROM sources WHERE user_id=? AND provider=? AND friend_code=?').bind(user.id,provider,identity).first();

 // Persist ALL scraped owned trophies into source_trophies109 so Profile Editor & Trophy Guide immediately unlock them!
 let syncedTrophyCount=0;
 if(parsed.trophies.length){
  const batchSize=400;
  for(let i=0;i<parsed.trophies.length;i+=batchSize){
   const slice=parsed.trophies.slice(i,i+batchSize);
   await env.DB.prepare(`INSERT INTO source_trophies109(source_id,trophy_id,trophy)
    SELECT ?,json_extract(value,'$.id'),value FROM json_each(?) WHERE 1
    ON CONFLICT(source_id,trophy_id) DO UPDATE SET trophy=excluded.trophy`)
    .bind(row.id,JSON.stringify(slice)).run();
  }
  syncedTrophyCount=parsed.trophies.length;
 }

 await applySyncedAvatarPreference(row.id,user,payload,env);
 const unlockRes=await applyAutoUnlockLocksAfterSync180(row.id,user,prevScores,finalScores,env);
 await source79Success(row.id,payload,env);
 if(finalScores.length){
  await syncSourceLeaderboardCharts107(row.id,finalScores,now,env).catch(()=>{});
  await setActiveSourceAndSyncSample(user,row.id,env).catch(()=>{});
 }
 const completedTodos=await reconcileTodosAfterSync(user,finalScores,env);

 // Record token lastUsedAt
 const tokMeta=await getDirectSyncTokenMeta224(user.id,env);
 if(tokMeta){
  tokMeta.lastUsedAt=now;
  await env.DB.prepare('UPDATE qq_bot_contexts149 SET spec=? WHERE qq_id=?').bind(JSON.stringify(tokMeta),DIRECT_SYNC_CTX_PREFIX224+user.id).run().catch(()=>{});
 }

 const owned=await ownedSource(row.id,user,env);
 return {
  ok:true,
  sourceId:row.id,
  provider,
  playerName:mergedPlayer.name,
  rating:mergedPlayer.rating,
  totalCharts:finalScores.length,
  created,
  updated,
  charactersCount:finalCharacters.length,
  trophiesCount:syncedTrophyCount,
  syncSummary,
  incomplete:parsed.incomplete,
  unmatchedCount:parsed.unmatched.length,
  unmatchedTitles:parsed.unmatched.slice(0,10),
  completedTodos,
  autoUnlockedSongs:unlockRes.autoUnlockedSongs,
  autoUnlockedCharts:unlockRes.autoUnlockedCharts,
  ...sourceScoreView(owned)
 };
}

async function handleDirectSyncRoutes224(request,path,method,env,ctx){
 if(!path.startsWith('/api/direct-sync/'))return null;
 if(method==='OPTIONS'){
  return new Response(null,{status:204,headers:directSyncCorsHeaders224(request)});
 }
 if(path==='/api/direct-sync/status'&&method==='GET'){
  const user=await session(request,env);
  const meta=await getDirectSyncTokenMeta224(user.id,env);
  const src=await env.DB.prepare("SELECT id,friend_code,synced_at,summary_meta,json_extract(payload,'$.meta.syncSummary') AS direct_summary FROM sources WHERE user_id=? AND provider='direct' ORDER BY synced_at DESC LIMIT 1").bind(user.id).first();
  const sm=(()=>{try{return JSON.parse(src?.summary_meta||'{}');}catch{return {};}})();
  const trophyCntRow=src?await env.DB.prepare('SELECT COUNT(*) AS n FROM source_trophies109 WHERE source_id=?').bind(src.id).first().catch(()=>null):null;
  return directSyncJson224({
   hasToken:Boolean(meta?.rev),
   tokenMask:meta?.mask||null,
   tokenRev:meta?.rev||0,
   createdAt:meta?.createdAt||null,
   lastUsedAt:meta?.lastUsedAt||null,
   source:src?{
    id:src.id,
    friendCode:src.friend_code,
    syncedAt:src.synced_at,
    playerName:sm.player?.name||'',
    scoreCount:sm.scoreCount||0,
    syncSummary:src.direct_summary||'',
    trophyCount:Number(trophyCntRow?.n)||0
   }:null
  },200,request);
 }
 if(path==='/api/direct-sync/token'&&method==='POST'){
  const user=await session(request,env);
  const {token,meta}=await issueDirectSyncToken224(user,env);
  return directSyncJson224({
   ok:true,
   token,
   tokenMask:meta.mask,
   tokenRev:meta.rev,
   createdAt:meta.createdAt
  },200,request);
 }
 if(path==='/api/direct-sync/clash.yaml'&&method==='GET'){
  const yaml=[
   'mixed-port: 7890',
   'allow-lan: false',
   'mode: rule',
   'log-level: info',
   'ipv6: false',
   'proxies:',
   '  - name: "DeepChuni代理"',
   '    type: http',
   '    server: '+DIRECT_CLOUD_PROXY_HOST226,
   '    port: '+DIRECT_CLOUD_PROXY_PORT226,
   'proxy-groups:',
   '  - name: "DeepChuni直连"',
   '    type: select',
   '    proxies:',
   '      - DeepChuni代理',
   'rules:',
   '  - DOMAIN,tgk-wcaime.wahlap.com,DeepChuni直连',
   '  - MATCH,DIRECT',
   ''
  ].join('\n');
  return new Response(yaml,{
   status:200,
   headers:{
    'Content-Type':'text/yaml; charset=utf-8',
    'Content-Disposition':'attachment; filename="DeepChuni.yaml"',
    'Cache-Control':'public, max-age=300',
    'profile-title':'DeepChuni'
   }
  });
 }
 if(path==='/api/direct-sync/shadowrocket.conf'&&method==='GET'){
  const conf=[
   '[General]',
   'bypass-system = true',
   'skip-proxy = 192.168.0.0/16, 10.0.0.0/8, 172.16.0.0/12, localhost, *.local',
   '',
   '[Proxy]',
   'DeepChuni = http, '+DIRECT_CLOUD_PROXY_HOST226+', '+DIRECT_CLOUD_PROXY_PORT226,
   '',
   '[Rule]',
   'DOMAIN,tgk-wcaime.wahlap.com,DeepChuni',
   'FINAL,DIRECT',
   ''
  ].join('\n');
  return new Response(conf,{
   status:200,
   headers:{
    'Content-Type':'text/plain; charset=utf-8',
    'Content-Disposition':'attachment; filename="DeepChuni.conf"',
    'Cache-Control':'public, max-age=300'
   }
  });
 }
 if(path==='/api/direct-sync/cloud-ticket'&&method==='POST'){
  const user=await session(request,env);
  return directSyncJson224(await issueDirectCloudTicket226(user,env),200,request);
 }
 if(path==='/api/direct-sync/cloud-redeem'&&method==='POST'){
  const input=await body(request,4096);
  const redeemed=await redeemDirectCloudTicket226(input?.ticket,env);
  if(!redeemed)return directSyncJson224({ok:false,error:'同步链接已过期或已使用，请回到 DeepChuni 重新生成'},401,request);
  return directSyncJson224(redeemed,200,request);
 }
 if(path==='/api/direct-sync/verify'&&method==='GET'){
  const rawToken=extractDirectSyncTokenFromReq224(request);
  const verified=await verifyDirectSyncToken224(rawToken,env);
  if(!verified)return directSyncJson224({ok:false,error:'直连同步密钥无效或已轮换失效，请在 DeepChuni 网页重新生成'},401,request);
  return directSyncJson224({
   ok:true,
   user:{id:verified.user.id,username:verified.user.username,displayName:verified.user.display_name},
   tokenRev:verified.meta.rev
  },200,request);
 }
 if(path==='/api/direct-sync/push'&&method==='POST'){
  await ensureLiveCatalogData223(env);
  let user=null;
  const rawToken=extractDirectSyncTokenFromReq224(request);
  if(rawToken){
   const verified=await verifyDirectSyncToken224(rawToken,env);
   if(!verified)return directSyncJson224({ok:false,error:'直连同步密钥无效或已轮换失效，请重新生成后重试'},401,request);
   user=verified.user;
  }else{
   user=await session(request,env);
  }
  const input=await body(request,DIRECT_SYNC_MAX_BODY224);
  const parsed=parseDirectSyncPayload224(input);
  const result=await saveDirectSource224(user,parsed,env);
  return directSyncJson224(result,200,request);
 }
 return null;
}
