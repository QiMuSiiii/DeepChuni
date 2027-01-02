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
 const secret=tokenSigningSecret(env);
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
 const userRow=await env.DB.prepare('SELECT id,username,display_name,preferences_json FROM users WHERE id=?').bind(uid).first();
 if(!userRow)return null;
 let userPrefs={};
 try{userPrefs=JSON.parse(userRow.preferences_json||'{}')||{};}catch{}
 const exp=Date.now()+15*60*1000;
 const payloadB64=b64urlEncode224(JSON.stringify({u:uid,e:exp,s:'cloud'}));
 const sig=await directSyncSign224('cloud:'+payloadB64,env);
 return {
  ok:true,
  pushToken:DIRECT_CLOUD_TOKEN_PREFIX226+payloadB64+'.'+sig,
  expiresAt:exp,
  syncPenguinOutfit:userPrefs.syncPenguinOutfit!==false,
  syncWriteLxns:Boolean(userPrefs.syncWriteLxns),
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
 for(const bgM of c.matchAll(/(?:honor_bg|trophy_bg|honor_block|exchange_trophy)_([a-z0-9_]+)/g)){
  const b=bgM[1];
  if(b==='rainbow'||b==='kop'||b==='staff'||b==='maimai'||b==='phoenix_r')return 'rainbow';
  if(b==='platina'||b==='platinum'||b==='master'||b==='ongeki'||b==='pjsk'||b==='geki'||b==='phoenix_p')return 'platina';
  if(b==='gold'||b==='expert'||b==='phoenix_g')return 'gold';
  if(b==='silver')return 'silver';
  if(b==='copper'||b==='bronze')return 'copper';
  if(b==='ultima')return 'ultima';
  if(b==='sp'||b==='img')return 'image';
  if(b==='normal')return 'normal';
 }
 if(/honor_image_|honor_block_sp/.test(c))return 'image';
 if(/rainbow|phoenix_r/.test(c))return 'rainbow';
 if(/platina|platinum|phoenix_p/.test(c))return 'platina';
 if(/gold|phoenix_g/.test(c))return 'gold';
 if(/silver/.test(c))return 'silver';
 if(/copper|bronze/.test(c))return 'copper';
 if(/ultima/.test(c))return 'ultima';
 if(/ongeki|pjsk|geki/.test(c))return 'platina';
 if(/maimai|kop|staff/.test(c))return 'rainbow';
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
 // Equipped trophies (up to 3 slots: main + sub1 + sub2, CHUNITHM-NET order; preserve slot positions even when an image trophy has empty text)
 const parsedHonors=[null,null,null];
 let honorSlotIdx=0;
 const honorBlockRe=/<div[^>]+class="([^"]*(?:player_honor_short|honor_block)[^"]*)"([^>]*)>([\s\S]*?)<\/div>(?:\s*<\/div>)?/gi;
 for(const m of src.matchAll(honorBlockRe)){
  if(honorSlotIdx>=3)break;
  const cls=m[1]||'',attrs=m[2]||'',inner=m[3]||'';
  if(/\bhonor_get_block\b|\bhonor_block_none\b/i.test(cls))continue;
  const txtM=inner.match(/class="[^"]*player_honor_text[^"]*"[^>]*>([\s\S]*?)<\/(?:div|span)>/i);
  const hName=stripTags224(txtM?txtM[1]:inner).slice(0,160);
  const frameStr=cls+' '+attrs+' '+inner.slice(0,320);
  const hColor=parseChunithmColorFromClass224(frameStr);
  const imgIdM=frameStr.match(/honor_image_(\d+)/i);
  const hId=imgIdM?Number(imgIdM[1]):null;
  const hasImgBg=/url\([^)]*\/(?:img|images)\/(?!honor_bg_|trophy_bg_|profile_|rating_|classemblem_|icon_|btn_)/i.test(frameStr);
  if(hName||(Number.isInteger(hId)&&hId>0)){
   parsedHonors[honorSlotIdx]={...(Number.isInteger(hId)&&hId>0?{id:hId}:{}),...(hName?{name:hName}:{}),color:hColor};
   honorSlotIdx++;
  }else if(hasImgBg||/\bplayer_honor_short\b/i.test(cls)){
   // Reserve slot index so a hashed image trophy in Slot 0 never shifts Sub1/Sub2 into Slot 0/1!
   honorSlotIdx++;
  }
 }
 if(honorSlotIdx===0){
  for(const m of src.matchAll(/class="[^"]*player_honor_text[^"]*"[^>]*>([\s\S]*?)<\/(?:div|span)>/gi)){
   if(honorSlotIdx>=3)break;
   const hName=stripTags224(m[1]).slice(0,160);
   if(hName)parsedHonors[honorSlotIdx]={name:hName,color:'normal'};
   honorSlotIdx++;
  }
 }
 if(parsedHonors[0])out.trophy=parsedHonors[0];
 if(parsedHonors[1])out.trophySub1=parsedHonors[1];
 if(parsedHonors[2])out.trophySub2=parsedHonors[2];
 // Class emblem (base & medal 1..6)
 const ceBase=src.match(/classemblem_base_0?([1-6])/i);
 const ceMedal=src.match(/classemblem_medal_0?([1-6])/i);
 if(ceBase||ceMedal){
  out.class_emblem={base:ceBase?Number(ceBase[1]):0,medal:ceMedal?Number(ceMedal[1]):0};
 }
 // Rating possession board: CHUNITHM-NET draws it as the background of the profile box,
 // images/profile_<tier>.png (normal = no board). Confirmed on CN NET (profile_platina on a platina
 // account, 2026-12-10); same file names on JP / international NET. Title backgrounds (honor_bg_*)
 // and rating digits (rating_*) are not the board. An unknown file name leaves the board unknown.
 const boardM=src.match(/\/images\/profile_(normal|silver|gold|platina|platinum|rainbow)\.png/i);
 if(boardM){
  const b=boardM[1].toLowerCase();
  out.rating_possession=b==='normal'?'none':b==='platinum'?'platina':b;
 }
 // OVER POWER as NET shows it, e.g. "16000.12 (95.30%)"; last in-game play date.
 const opTextM=src.match(/class="[^"]*player_overpower_text[^"]*"[^>]*>([\s\S]*?)<\/(?:div|span|p)>/i);
 if(opTextM){
  const m=stripTags224(opTextM[1]).match(/([\d,]+(?:\.\d+)?)\s*[（(]\s*([\d.]+)\s*%\s*[）)]/);
  if(m){
   const op=Number(m[1].replace(/,/g,'')),pct=Number(m[2]);
   if(Number.isFinite(op)&&op>0)out.over_power=op;
   if(Number.isFinite(pct)&&pct>=0&&pct<=100)out.over_power_pct=pct;
  }
 }
 const lastPlayM=src.match(/class="[^"]*player_lastplaydate_text[^"]*"[^>]*>([\s\S]*?)<\/(?:div|span|p)>/i);
 if(lastPlayM){const t=stripTags224(lastPlayM[1]).slice(0,40);if(t)out.last_play_date=t;}
 // CN NET labels the same values in text ("显示超越之力 117266.96 (98.84%)", "最终游玩时间 2026/12/10 18:24"),
 // so fall back to the visible text when the JP class names are absent.
 if(!Number.isFinite(out.over_power)||!out.last_play_date){
  const text=stripTags224(src.replace(/<(script|style)[\s\S]*?<\/\1>/gi,' '));
  if(!Number.isFinite(out.over_power)){
   const m=text.match(/(?:超越之力|OVER\s*POWER)\s*[:：]?\s*([\d,]+(?:\.\d+)?)\s*[（(]\s*([\d.]+)\s*%\s*[）)]/i);
   if(m){
    const op=Number(m[1].replace(/,/g,'')),pct=Number(m[2]);
    if(Number.isFinite(op)&&op>0)out.over_power=op;
    if(Number.isFinite(pct)&&pct>=0&&pct<=100)out.over_power_pct=pct;
   }
  }
  if(!out.last_play_date){
   const m=text.match(/(?:最终游玩时间|最終プレー日時|最終プレイ日時|LAST\s*PLAY(?:\s*DATE)?)\s*[:：]?\s*(\d{4}[\/.-]\d{1,2}[\/.-]\d{1,2}(?:\s+\d{1,2}:\d{2})?)/i);
   if(m)out.last_play_date=m[1];
  }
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
    if(u.includes('fullchainrainbow')||u.includes('fullchain_rainbow'))fullChain='fullchainrainbow';
    else if(u.includes('fullchain2')||u.includes('fullchain_gold'))fullChain='fullchain2';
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

function parseDirectPlayTime224(raw,region='cn'){
 const s=String(raw||'').trim();
 if(!s)return null;
 // ISO timestamp already containing timezone offset or Z
 if(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})$/i.test(s)){
  const ms=Date.parse(s);
  return Number.isFinite(ms)?new Date(ms).toISOString():null;
 }
 // CHUNITHM-NET playlog format: YYYY/MM/DD HH:mm(:ss)?
 const m=s.match(/(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?/);
 if(m){
  const tzOffset=region==='cn'?'+08:00':'+09:00';
  const iso=`${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}T${m[4].padStart(2,'0')}:${m[5].padStart(2,'0')}:${(m[6]||'00').padStart(2,'0')}${tzOffset}`;
  const ms=Date.parse(iso);
  return Number.isFinite(ms)?new Date(ms).toISOString():null;
 }
 const ms=Date.parse(s);
 return Number.isFinite(ms)?new Date(ms).toISOString():null;
}

function parseChunithmPlaylogHtml224(html,region='cn'){
 const src=String(html||'');
 if(!src)return [];
 const DIFF_MAP={basic:0,advanced:1,expert:2,master:3,ultima:4,ultimate:4,worldsend:5,worlds_end:5};
 const blocks=src.split(/(?=<div[^>]+class="[^"]*\bframe02\b[^"]*")/i).slice(1);
 const out=[];
 for(const blk of blocks.slice(0,80)){
  const chunk=blk.slice(0,4200);
  const titleM=chunk.match(/class="[^"]*play_musicdata_title[^"]*"[^>]*>([\s\S]*?)<\/(?:div|span)>/i);
  const title=titleM?stripTags224(titleM[1]):'';
  const scoreM=chunk.match(/class="[^"]*play_musicdata_score_text[^"]*"[^>]*>([\s\S]*?)<\/(?:div|span)>/i);
  const digits=scoreM?stripTags224(scoreM[1]).replace(/[^0-9]/g,''):'';
  const score=Number(digits);
  if(!title||!digits||score>1010000){out.push({_barrier:true});continue;}
  const diffImgM=chunk.match(/musiclevel_(basic|advanced|expert|master|ultima|ultimate|worldsend|worlds_end)\.(?:png|webp)/i)
   ||chunk.match(/\bbg_(basic|advanced|expert|master|ultima|ultimate|worldsend|worlds_end)\b/i);
  const levelIndex=diffImgM?DIFF_MAP[diffImgM[1].toLowerCase()]:null;
  if(levelIndex===null||levelIndex<0||levelIndex>5){out.push({_barrier:true});continue;}
  const dateM=chunk.match(/class="[^"]*play_datalist_date[^"]*"[^>]*>([\s\S]*?)<\/(?:div|span)>/i);
  const playTime=dateM?parseDirectPlayTime224(stripTags224(dateM[1]),region):null;
  const trackM=chunk.match(/class="[^"]*play_track_text[^"]*"[^>]*>([\s\S]*?)<\/(?:div|span)>/i);
  const trackNum=trackM?Number(stripTags224(trackM[1]).replace(/[^0-9]/g,'')):null;
  const idxM=chunk.match(/name=["']idx["'][^>]*value=["'](\d+)["']/i)||chunk.match(/value=["'](\d+)["'][^>]*name=["']idx["']/i);
  const songId=idxM?Number(idxM[1]):null;
  const iconMatches=[...chunk.matchAll(/class="[^"]*play_musicdata_icon[^"]*"[^>]*>([\s\S]*?)<\/div>/gi)];
  const iconUrls=iconMatches.flatMap(m=>[...m[1].matchAll(/src="([^"]+)"/gi)].map(x=>x[1].toLowerCase()));
  let fullCombo=null,fullChain=null,clear=null;
  for(const u of iconUrls){
   if(u.includes('alljusticecritical')||u.includes('icon_ajc'))fullCombo='alljusticecritical';
   else if(u.includes('alljustice')&&fullCombo!=='alljusticecritical')fullCombo='alljustice';
   else if(u.includes('fullcombo')&&!fullCombo)fullCombo='fullcombo';
   if(u.includes('fullchainrainbow')||u.includes('fullchain_rainbow'))fullChain='fullchainrainbow';
   else if(u.includes('fullchain2')||u.includes('fullchain_gold'))fullChain='fullchain2';
   else if(u.includes('fullchain')&&!fullChain)fullChain='fullchain';
   if(u.includes('catastrophy'))clear='catastrophy';
   else if(u.includes('absolute'))clear='absolute';
   else if(u.includes('brave'))clear='brave';
   else if(u.includes('hard'))clear='hard';
   else if(u.includes('clear')&&!clear)clear='clear';
   else if(u.includes('failed')&&!clear)clear='failed';
  }
  if(score===1010000)fullCombo='alljusticecritical';
  if(!clear)clear=score>=800000?'clear':'failed';
  out.push({
   ...(Number.isInteger(songId)?{id:songId}:{}),
   title,
   level_index:levelIndex,
   score,
   clear,
   full_combo:fullCombo,
   full_chain:fullChain,
   ...(playTime?{play_time:playTime}:{}),
   ...(Number.isInteger(trackNum)&&trackNum>0&&trackNum<=20?{track:trackNum}:{})
  });
 }
 return out.slice(0,50);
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
 const splitter=/(?=<div[^>]+class="[^"]*(?:honor_block(?!(?:_none)\b)(?:_[a-z0-9_]+)?|trophy_block|collection_trophy_block|trophy_list_box|honor_list_box)\b[^"]*")/i;
 const parts=src.split(splitter).slice(1);
 const out=[];
 const seen=new Set();
 for(const raw of parts){
  const chunk=raw.slice(0,2200);
  const openTagM=chunk.match(/^<div[^>]+class="([^"]+)"([^>]*)>/i);
  if(openTagM&&/\bhonor_get_block\b|\bhonor_block_none\b/i.test(openTagM[1]))continue;
  const textM=chunk.match(/class="[^"]*(?:honor_text|trophy_text|trophy_name|honor_name)[^"]*"[^>]*>([\s\S]*?)<\/(?:div|span)>/i);
  const name=textM?stripTags224(textM[1]).slice(0,160):'';
  const clsStr=(openTagM?.[1]||'')+' '+(openTagM?.[2]||'')+' '+((chunk.match(/class="[^"]*(?:honor_bg|trophy_bg|honor_block_[a-z0-9_]+|honor_short|trophy_frame)[^"]*"/gi)||[]).join(' '));
  const color=parseChunithmColorFromClass224(clsStr);
  const idxM=chunk.match(/name=["'](?:trophy|honor|idx)["'][^>]*value=["'](\d+)["']/i)
   ||chunk.match(/value=["'](\d+)["'][^>]*name=["'](?:trophy|honor|idx)["']/i);
  const rawId=idxM?Number(idxM[1]):null;
  if(!name&&!Number.isInteger(rawId))continue;
  const key=(Number.isInteger(rawId)?'id:'+rawId:normMatchKey224(name))+'|'+color;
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

const PENGUIN_DEFAULTS245={wear:1100001,head:1200001,face:1300001,skin:1400001,item:1500001,front:1600001,back:1700001};
const PENGUIN_SLOTS245=['wear','head','face','skin','item','front','back'];
const PENGUIN_CN6_ORDER247=['face','head','wear','item','back','front'];
let penguinWardrobeLookupCache245=null;

function indexPenguinWardrobeData247(data){
 const byId=new Map();
 const bySlotExact=new Map();
 const bySlotCompact=new Map();
 const bySlotFp=new Map();
 const items=Array.isArray(data?.items)?data.items:[];
 for(const it of items){
  const id=Number(it?.id);
  const slot=String(it?.slot||'').toLowerCase();
  const name=String(it?.name||'').trim();
  if(!Number.isInteger(id)||!PENGUIN_SLOTS245.includes(slot))continue;
  byId.set(id,{id,slot,name});
  const k1=slot+'|'+normMatchKey224(name);
  if(name&&!bySlotExact.has(k1))bySlotExact.set(k1,id);
  const k2=slot+'|'+normCompactKey224(name);
  if(name&&!bySlotCompact.has(k2))bySlotCompact.set(k2,id);
  // Index 8x8 visual fingerprint for cross-language (CN/JP/INTL) 100% accurate layer matching; skip CPU01..03 dummy entries (>=9000000)
  if(typeof it.fp==='string'&&it.fp.length>=160&&id<9000000){
   try{
    const bin=atob(it.fp);
    if(bin.length===128){
     const arr=new Uint8Array(128);
     for(let i=0;i<128;i++)arr[i]=bin.charCodeAt(i);
     if(!bySlotFp.has(slot))bySlotFp.set(slot,[]);
     bySlotFp.get(slot).push({id,def:it.def?1:0,fp:arr});
    }
   }catch{}
  }
 }
 if(byId.size)penguinWardrobeLookupCache245={byId,bySlotExact,bySlotCompact,bySlotFp};
 return penguinWardrobeLookupCache245||{byId,bySlotExact,bySlotCompact,bySlotFp};
}

async function ensurePenguinWardrobeLookup245(env,request){
 if(penguinWardrobeLookupCache245&&penguinWardrobeLookupCache245.byId.size>0)return penguinWardrobeLookupCache245;
 let data=null;
 // 1. R2 hot-loaded runtime asset cache (correct export name: getR2RuntimeAsset223)
 try{
  if(typeof getR2RuntimeAsset223==='function'){
   const rt=getR2RuntimeAsset223('penguin-wardrobe244');
   if(rt?.bytes)data=JSON.parse(new TextDecoder().decode(rt.bytes));
  }
 }catch{}
 // 2. Cloudflare split static bundle via env.ASSETS.fetch('/_bundled/<assetKey>')
 if(!data&&typeof ASSETS!=='undefined'&&ASSETS['penguin-wardrobe244']?.assetKey&&env?.ASSETS?.fetch){
  try{
   const baseUrl=request?.url||'https://deepchuni.xyz/';
   const res=await env.ASSETS.fetch(new Request(new URL('/_bundled/'+ASSETS['penguin-wardrobe244'].assetKey,baseUrl)));
   if(res&&res.ok)data=await res.json();
  }catch{}
 }
 // 3. Direct R2 bucket fallback (catalog-data/penguin-wardrobe244.json.gz)
 if(!data&&env?.SOCIAL_IMAGES&&typeof env.SOCIAL_IMAGES.get==='function'){
  try{
   const obj=await env.SOCIAL_IMAGES.get('catalog-data/penguin-wardrobe244.json.gz');
   if(obj){
    const rawBuf=typeof obj.arrayBuffer==='function'?await obj.arrayBuffer():await new Response(obj.body).arrayBuffer();
    const u8=new Uint8Array(rawBuf);
    if(u8.byteLength>=2&&u8[0]===0x1f&&u8[1]===0x8b){
     const stream=new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'));
     data=await new Response(stream).json();
    }else if(u8.byteLength){
     data=JSON.parse(new TextDecoder().decode(u8));
    }
   }
  }catch{}
 }
 // 4. Unsplit worker/standalone inline b64 fallback
 if(!data&&typeof ASSETS!=='undefined'&&ASSETS['penguin-wardrobe244']?.b64){
  try{
   const bin=atob(ASSETS['penguin-wardrobe244'].b64);
   const bytes=new Uint8Array(bin.length);
   for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
   data=JSON.parse(new TextDecoder().decode(bytes));
  }catch{}
 }
 return indexPenguinWardrobeData247(data);
}

function buildPenguinWardrobeLookup245(){
 if(penguinWardrobeLookupCache245&&penguinWardrobeLookupCache245.byId.size>0)return penguinWardrobeLookupCache245;
 let data=null;
 try{
  if(typeof getR2RuntimeAsset223==='function'){
   const rt=getR2RuntimeAsset223('penguin-wardrobe244');
   if(rt?.bytes)data=JSON.parse(new TextDecoder().decode(rt.bytes));
  }
 }catch{}
 if(!data&&typeof ASSETS!=='undefined'&&ASSETS['penguin-wardrobe244']?.b64){
  try{
   const bin=atob(ASSETS['penguin-wardrobe244'].b64);
   const bytes=new Uint8Array(bin.length);
   for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
   data=JSON.parse(new TextDecoder().decode(bytes));
  }catch{}
 }
 return indexPenguinWardrobeData247(data);
}

function matchPenguinFingerprint245(lookup,slot,fpB64){
 if(typeof fpB64!=='string'||fpB64.length<160)return null;
 const cands=lookup.bySlotFp?.get(slot);
 if(!cands||!cands.length)return null;
 let probe;
 try{
  const bin=atob(fpB64);
  if(bin.length!==128)return null;
  probe=new Uint8Array(128);
  for(let i=0;i<128;i++)probe[i]=bin.charCodeAt(i);
 }catch{return null;}
 let bestId=null,bestDist=Infinity,bestDef=0;
 for(let c=0;c<cands.length;c++){
  const cand=cands[c],ref=cand.fp;
  let d=0;
  for(let i=0;i<128;i++){
   d+=Math.abs((probe[i]>>4)-(ref[i]>>4))+Math.abs((probe[i]&15)-(ref[i]&15));
   if(d>bestDist)break;
  }
  if(d<bestDist||(d===bestDist&&cand.def>bestDef)){
   bestDist=d;bestId=cand.id;bestDef=cand.def;
  }
 }
 // Exact same PNG yields dist 0~10; allow safe margin <= 180 for minor re-encoding differences
 return bestId!==null&&bestDist<=180?bestId:null;
}

function detectPenguinSlotFromHint245(hint){
 const h=String(hint||'').toLowerCase();
 if(!h)return '';
 if(/avatar_title_wear|\/wear\b|\bwear\b|ウェア|服装|服饰|衣服/.test(h))return 'wear';
 if(/avatar_title_head|\/head\b|\bhead\b|ヘッド|头饰|头部/.test(h))return 'head';
 if(/avatar_title_face|facecover|\/face\b|\bface\b|フェイス|面孔|脸部|面部/.test(h))return 'face';
 if(/avatar_title_skin|\/skin\b|\bskin\b|スキン|鞋套|肤色|身体/.test(h))return 'skin';
 if(/avatar_title_item|\/item\b|\bitem\b|アイテム|手持|道具/.test(h))return 'item';
 if(/avatar_title_front|\/front\b|\bfront\b|フロント|前面饰物|前面|前景/.test(h))return 'front';
 if(/avatar_title_back|\/back\b|\bback\b|バック|背部饰物|背部|背景/.test(h))return 'back';
 return '';
}

function parseChunithmAvatarHtml245(html){
 const src=String(html||'');
 if(!src)return {parts:{},layers:{}};
 const parts={};
 const layers={};
 // 1. Parse .avatar_parts_block entries from /mobile/collection/avatarCustomise/ or /avatarCustom/
 const blocks=src.split(/(?=<div[^>]+class="[^"]*avatar_parts_block[^"]*")/i).slice(1);
 for(let i=0;i<blocks.length;i++){
  const chunk=blocks[i].slice(0,2200);
  const titleM=chunk.match(/class="[^"]*avatar_parts_title[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
  const formM=chunk.match(/<form[^>]+action="([^"]+)"/i);
  const titleHint=(titleM?titleM[1]:'')+' '+(formM?formM[1]:'');
  let slot=detectPenguinSlotFromHint245(titleHint);
  if(!slot&&blocks.length===6)slot=PENGUIN_CN6_ORDER247[i]||'';
  if(!slot&&blocks.length===7)slot=PENGUIN_SLOTS245[i]||'';
  if(!slot)continue;
  const nameM=chunk.match(/class="[^"]*avatar_parts_name[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
  const name=nameM?stripTags224(nameM[1]).slice(0,120):'';
  const idM=chunk.match(/name=["'](?:avatar|parts|idx)["'][^>]*value=["'](\d+)["']/i)
   ||chunk.match(/value=["'](\d+)["'][^>]*name=["'](?:avatar|parts|idx)["']/i);
  const id=idM?Number(idM[1]):null;
  const imgM=chunk.match(/class="[^"]*avatar_img_side[^"]*"[^>]*>[\s\S]{0,400}?<img[^>]+src="([^"]+)"/i);
  if(name||id||imgM){
   parts[slot]={
    ...(Number.isInteger(id)?{id}:{}),
    ...(name?{name}:{}),
    ...(imgM?{iconUrl:imgM[1]}:{})
   };
  }
 }
 // 2. Parse .avatar_group / .avatar_customise_group layered image URLs (present on home / collection / avatarCustom / customise)
 const layerClasses=[
  ['back','avatar_back'],
  ['skin','avatar_skin'],
  ['wear','avatar_wear'],
  ['face','avatar_faceCover'],
  ['head','avatar_head'],
  ['itemR','avatar_item_r'],
  ['itemL','avatar_item_l'],
  ['front','avatar_front']
 ];
 for(const [key,cls] of layerClasses){
  const re=new RegExp(`class="[^"]*\\b${cls}\\b[^"]*"[^>]*>[\\s\\S]{0,240}?<img[^>]+src="([^"]+)"`,'i');
  const m=src.match(re);
  if(m&&m[1])layers[key]=m[1];
 }
 return {parts,layers};
}

function resolveDirectPenguin245(raw){
 const lookup=buildPenguinWardrobeLookup245();
 const outfit={...PENGUIN_DEFAULTS245};
 const rawNames={};
 const layers={};
 const matchedSlots=new Set();
 let matchedCount=0,partSignals=0;

 const normDefaultRe=/^(?:ノーマル|normal|default|普通|默认|なし|無|无|-|none)$/i;
 const matchPart=(slot,entry)=>{
  if(!PENGUIN_SLOTS245.includes(slot)||!entry)return;
  const rawId=typeof entry==='number'?entry:(typeof entry==='object'?Number(entry.id):NaN);
  const rawName=typeof entry==='string'?entry.trim():(typeof entry==='object'?String(entry.name||'').trim():'');
  if(rawName)rawNames[slot]=rawName.slice(0,80);
  if(Number.isInteger(rawId)&&lookup.byId.has(rawId)&&lookup.byId.get(rawId).slot===slot){
   outfit[slot]=rawId;
   matchedSlots.add(slot);
   matchedCount++;partSignals++;
   return;
  }
  if(!rawName)return;
  partSignals++;
  if(normDefaultRe.test(rawName)){
   outfit[slot]=PENGUIN_DEFAULTS245[slot];
   matchedSlots.add(slot);
   matchedCount++;
   return;
  }
  const nameNorm=rawName.replace(/^T恤(?=[「『(（\s])/i,'Tシャツ');
  const exact=lookup.bySlotExact.get(slot+'|'+normMatchKey224(nameNorm))||lookup.bySlotExact.get(slot+'|'+normMatchKey224(rawName));
  if(exact){outfit[slot]=exact;matchedSlots.add(slot);matchedCount++;return;}
  const compact=lookup.bySlotCompact.get(slot+'|'+normCompactKey224(nameNorm))||lookup.bySlotCompact.get(slot+'|'+normCompactKey224(rawName));
  if(compact){outfit[slot]=compact;matchedSlots.add(slot);matchedCount++;return;}
 };

 if(raw&&typeof raw==='object'){
  if(raw.outfit&&typeof raw.outfit==='object'){
   for(const s of PENGUIN_SLOTS245)if(raw.outfit[s]!=null)matchPart(s,raw.outfit[s]);
  }
  if(raw.parts&&typeof raw.parts==='object'){
   if(Array.isArray(raw.parts)){
    for(const item of raw.parts){
     const sl=detectPenguinSlotFromHint245(item?.slot||item?.category||item?.title||'');
     if(sl)matchPart(sl,item);
    }
   }else{
    for(const s of PENGUIN_SLOTS245)if(raw.parts[s]!=null)matchPart(s,raw.parts[s]);
   }
  }
  for(const s of PENGUIN_SLOTS245){
   if(raw[s]!=null&&!raw.parts?.[s]&&!raw.outfit?.[s])matchPart(s,raw[s]);
  }
  // Visual 8x8 Box-Average fingerprint matching (works across CN translated names and even from /mobile/home/ alone!)
  if(raw.fingerprints&&typeof raw.fingerprints==='object'){
   for(const s of PENGUIN_SLOTS245){
    if(matchedSlots.has(s))continue;
    const fpVal=raw.fingerprints[s];
    if(typeof fpVal!=='string'||!fpVal)continue;
    const hitId=matchPenguinFingerprint245(lookup,s,fpVal);
    if(hitId!=null){
     outfit[s]=hitId;
     matchedSlots.add(s);
     matchedCount++;
     partSignals++;
    }
   }
  }
  if(raw.layers&&typeof raw.layers==='object'){
   for(const [k,v] of Object.entries(raw.layers)){
    if(typeof v==='string'&&/^https?:\/\//i.test(v))layers[k]=v.slice(0,320);
   }
  }
 }
 const customCount=PENGUIN_SLOTS245.filter(s=>outfit[s]!==PENGUIN_DEFAULTS245[s]).length;
 const detected=partSignals>0||matchedCount>0;
 return {detected,outfit,matchedCount,customCount,rawNames,layers};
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

function buildDirectSongLookup224(jpCat=null){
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
 const jpRef=jpCat||(typeof caches!=='undefined'&&caches instanceof Map?(caches.get(typeof defaultConstantVersion==='function'?defaultConstantVersion('jp'):25500)?.value||null):null);
 for(const s of CATALOG?.songs||[])addSong(s);
 for(const s of jpRef?.songs||[])addSong(s);
 for(const s of jpRef?.worldsEndSongs||[])addSong(s);
 for(const s of DELETED_SONGS_JP?.songs||[])addSong(s);
 return {byId,byTitleStd,byTitleWe,byCompactStd,byCompactWe};
}

function normalizeDirectScores224(rawScores,jpCat=null){
 const lookup=buildDirectSongLookup224(jpCat);
 const best=new Map();
 const unmatched=[];
 const lampRank={fullcombo:1,alljustice:2,alljusticecritical:3};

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
  const fullChain=isFullChain(fchRaw)?fchRaw:null;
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
    full_chain:betterChain(prev.full_chain,rec.full_chain)
   });
  }
 }
 return {scores:[...best.values()],unmatched};
}

function normalizeDirectRecents224(rawRecents,region='cn',jpCat=null,sequence=[]){
 const lookup=buildDirectSongLookup224(jpCat);
 const out=[];
 for(const item of (Array.isArray(rawRecents)?rawRecents:[]).slice(0,80)){
  sequence.push(null);
  if(!item||typeof item!=='object'||item._barrier)continue;
  const fields=[item.level_index??item.difficulty??item.diff,item.score];
  if(fields.some(v=>typeof v!=='number'&&!(typeof v==='string'&&/^\d+$/.test(v))))continue;
  const [di,score]=fields.map(Number);
  if(!Number.isInteger(di)||di<0||di>5||!Number.isInteger(score)||score<0||score>1010000)continue;
  const isWe=di===5;
  let song=null;
  const rawId=Number(item.id??item.song_id??item.songId);
  const title=String(item.title||item.song_name||'').trim();
  if(Number.isInteger(rawId)&&lookup.byId.has(rawId)){
   const cand=lookup.byId.get(rawId);
   const titleFits=!title||normCompactKey224(cand.title)===normCompactKey224(title);
   if(titleFits&&(!isWe||cand.id>=8000||(cand.difficulties||[]).some(d=>Number(d.difficulty)===5)))song=cand;
  }
  if(!song&&title){
   const k1=normMatchKey224(title),k2=normCompactKey224(title);
   song=isWe
    ?(lookup.byTitleWe.get(k1)||lookup.byCompactWe.get(k2)||lookup.byTitleStd.get(k1)||lookup.byCompactStd.get(k2)||null)
    :(lookup.byTitleStd.get(k1)||lookup.byCompactStd.get(k2)||null);
  }
  if(!song)continue;
  const diffMeta=(song.difficulties||[]).find(d=>Number(d.difficulty)===di)||null;
  const fcRaw=String(item.full_combo??item.fc??'').toLowerCase().trim();
  const fullCombo=score===1010000?'alljusticecritical':(['fullcombo','alljustice','alljusticecritical'].includes(fcRaw)?fcRaw:null);
  const fchRaw=String(item.full_chain??item.fullChain??'').toLowerCase().trim();
  const fullChain=isFullChain(fchRaw)?fchRaw:null;
  const rank=[['sssp',1009000],['sss',1007500],['ssp',1005000],['ss',1000000],['sp',990000],['s',975000],['aaa',950000],['aa',925000],['a',900000],['bbb',800000],['bb',700000],['b',600000],['c',500000],['d',0]].find(x=>score>=x[1])?.[0]||'d';
  const playTime=parseDirectPlayTime224(item.play_time||item.playTime||item.timestamp||'',region);
  const trackNum=Number(item.track);
  sequence[sequence.length-1]=out.length;
  out.push({
   id:song.id,
   song_name:song.title,
   level:diffMeta?.level||item.level||(isWe?'WE':''),
   level_index:di,
   score,
   rank,
   full_combo:fullCombo,
   full_chain:fullChain,
   clear:['clear','hard','brave','absolute','catastrophy','failed'].includes(item.clear)?item.clear:score>=800000?'clear':'failed',
   ...(playTime?{play_time:playTime}:{}),
   ...(Number.isInteger(trackNum)&&trackNum>0&&trackNum<=20?{track:trackNum}:{}),
   ...(isWe&&diffMeta?.kanji?{kanji:diffMeta.kanji}:{}),
   ...(isWe&&diffMeta?.star!=null?{star:diffMeta.star}:{}),
   ...(isWe&&diffMeta?.origin_id!=null?{origin_id:diffMeta.origin_id}:{})
  });
  if(out.length>=50)break;
 }
 return out;
}

function parseDirectSyncPayload224(input,jpCat=null){
 if(!input||typeof input!=='object')throw new AppError('请提交有效的 JSON 或 CHUNITHM-NET HTML 同步数据',400,'INVALID_PAYLOAD');
 const region=['cn','jp','intl'].includes(String(input.region||'').toLowerCase())?String(input.region).toLowerCase():'cn';
 const mode=String(input.mode||'direct-proxy').slice(0,32);
 const htmlObj=input.html&&typeof input.html==='object'?input.html:{};
 const htmlFiles=Array.isArray(input.htmlFiles)?input.htmlFiles:[];

 // Auto-classify uploaded HTML files when coming from multi-file HTML drag-and-drop import
 const homeHtmlParts=[];
 const playerDataHtmlParts=[];
 const friendHtmlParts=[];
 const charHtmlParts=[];
 const trophyHtmlParts=[];
 const scoreHtmlParts=[];
 const playlogHtmlParts=[];
 const avatarHtmlParts=[];
 if(htmlObj.home)homeHtmlParts.push(String(htmlObj.home));
 if(htmlObj.playerData||htmlObj.player_data){
  const pd=String(htmlObj.playerData||htmlObj.player_data);
  homeHtmlParts.push(pd);
  playerDataHtmlParts.push(pd);
 }
 if(htmlObj.friendCode||htmlObj.friend_code)friendHtmlParts.push(String(htmlObj.friendCode||htmlObj.friend_code));
 if(htmlObj.characters||htmlObj.characterList)charHtmlParts.push(String(htmlObj.characters||htmlObj.characterList));
 if(htmlObj.trophies||htmlObj.trophy||htmlObj.honor)trophyHtmlParts.push(String(htmlObj.trophies||htmlObj.trophy||htmlObj.honor));
 if(htmlObj.playlog||htmlObj.playLog||htmlObj.recents)playlogHtmlParts.push(String(htmlObj.playlog||htmlObj.playLog||htmlObj.recents));
 if(htmlObj.avatarCustom||htmlObj.avatar||htmlObj.customise||htmlObj.penguin)avatarHtmlParts.push(String(htmlObj.avatarCustom||htmlObj.avatar||htmlObj.customise||htmlObj.penguin));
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
  if(/user_data_play_count|player_lastplaydate_text/i.test(text)||fname.includes('playerdata'))playerDataHtmlParts.push(text);
  if(/user_data_friend_code|フレンドコード|好友码/i.test(text))friendHtmlParts.push(text);
  if(/character_list_box|character_name_block|character_list_rank_num|characterlist/i.test(text)||fname.includes('chara'))charHtmlParts.push(text);
  if(/honor_block|trophy_block|collection_trophy|trophy_text|honor_text/i.test(text)||fname.includes('trophy')||fname.includes('honor'))trophyHtmlParts.push(text);
  if(/avatar_parts_block|avatar_customise_group|avatar_group|avatar_wear|avatar_head/i.test(text)||fname.includes('avatar')||fname.includes('penguin'))avatarHtmlParts.push(text);
  if(/play_musicdata_title|play_datalist_date/i.test(text)||fname.includes('playlog')||fname.includes('recent'))playlogHtmlParts.push(text);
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
 const {scores,unmatched}=normalizeDirectScores224(rawScores,jpCat);

 const rawRecents=[...(Array.isArray(input.recents)?input.recents:Array.isArray(input.playlog)?input.playlog:[])];
 for(const ph of playlogHtmlParts){
  rawRecents.push(...parseChunithmPlaylogHtml224(ph,region));
 }
 const recentsChallengeSeq=[];
 const recents=normalizeDirectRecents224(rawRecents,region,jpCat,recentsChallengeSeq);
 const lxnsHtml={
  playerData:playerDataHtmlParts[0]||'',
  playlog:playlogHtmlParts[0]||''
 };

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
 const rawPlayer=input.player&&typeof input.player==='object'?input.player:{};
 for(const extraT of [parsedHome.trophy,parsedHome.trophySub1,parsedHome.trophySub2,rawPlayer.trophy,rawPlayer.trophySub1,rawPlayer.trophySub2]){
  if(extraT)rawTrophies.push(extraT);
 }
 const trophyCat=ownedTrophyCatalog109();
 const trophies=normalizeOwnedTrophies109(rawTrophies,trophyCat);

 const playerName=String(rawPlayer.name||parsedHome.name||'CHUNITHM 玩家').replace(/[\p{Cc}]/gu,'').trim().slice(0,48)||'CHUNITHM 玩家';
 const rating=Number.isFinite(Number(rawPlayer.rating))?Number(rawPlayer.rating):(Number.isFinite(parsedHome.rating)?parsedHome.rating:0);
 const resolveEqTrophy=rawVal=>{
  if(!rawVal)return null;
  const normT=normalizeOwnedTrophies109([rawVal],trophyCat)[0]||null;
  return normT&&typeof reconcileTrophyWithCatalog299==='function'?reconcileTrophyWithCatalog299(normT,scores):normT;
 };
 const equippedTrophy=resolveEqTrophy(rawPlayer.trophy||parsedHome.trophy||null);
 const equippedTrophySub1=resolveEqTrophy(rawPlayer.trophySub1||parsedHome.trophySub1||null);
 const equippedTrophySub2=resolveEqTrophy(rawPlayer.trophySub2||parsedHome.trophySub2||null);

 const rebornRaw=rawPlayer.reborn_count??rawPlayer.reincarnation??parsedHome.reborn_count??parsedHome.reincarnation;
 const rebornNum=rebornRaw==null?NaN:Number(rebornRaw);
 const player={
  name:playerName,
  rating,
  friend_code:friendCode||'',
  ...(Number.isInteger(Number(rawPlayer.level??parsedHome.level))?{level:Number(rawPlayer.level??parsedHome.level)}:{}),
  ...(Number.isInteger(rebornNum)&&rebornNum>=0&&rebornNum<=99?{reborn_count:rebornNum,reincarnation:rebornNum}:{}),
  ...(parsedHome.rating_possession||rawPlayer.rating_possession?{rating_possession:parsedHome.rating_possession||rawPlayer.rating_possession}:{}),
  // NET values kept as-is: rating_possession is later raised to the site-verified board, net is not.
  ...(parsedHome.rating_possession||Number.isFinite(parsedHome.over_power)?{net:{board:parsedHome.rating_possession||null,...(parsedHome.rating_possession?{boardSource:'profile'}:{}),op:Number.isFinite(parsedHome.over_power)?parsedHome.over_power:null,opPct:Number.isFinite(parsedHome.over_power_pct)?parsedHome.over_power_pct:null,lastPlay:parsedHome.last_play_date||null}}:{}),
  ...(rawPlayer.class_emblem||parsedHome.class_emblem?{class_emblem:rawPlayer.class_emblem||parsedHome.class_emblem}:{}),
  ...(equippedTrophy?{trophy:equippedTrophy}:{}),
  ...(equippedTrophySub1?{trophySub1:equippedTrophySub1}:{}),
  ...(equippedTrophySub2?{trophySub2:equippedTrophySub2}:{}),
  ...(equippedChar?{character:equippedChar}:{})
 };

 const rawPenguinMerged={parts:{},layers:{},fingerprints:{}};
 for(const h of [...homeHtmlParts,...avatarHtmlParts]){
  const p=parseChunithmAvatarHtml245(h);
  Object.assign(rawPenguinMerged.parts,p.parts);
  Object.assign(rawPenguinMerged.layers,p.layers);
 }
 if(input.penguin&&typeof input.penguin==='object'){
  if(input.penguin.parts&&typeof input.penguin.parts==='object')Object.assign(rawPenguinMerged.parts,input.penguin.parts);
  if(input.penguin.layers&&typeof input.penguin.layers==='object')Object.assign(rawPenguinMerged.layers,input.penguin.layers);
  if(input.penguin.fingerprints&&typeof input.penguin.fingerprints==='object')Object.assign(rawPenguinMerged.fingerprints,input.penguin.fingerprints);
  if(input.penguin.outfit&&typeof input.penguin.outfit==='object')rawPenguinMerged.outfit=input.penguin.outfit;
  for(const s of PENGUIN_SLOTS245)if(input.penguin[s]!=null&&!rawPenguinMerged.parts[s])rawPenguinMerged.parts[s]=input.penguin[s];
 }
 const penguin=resolveDirectPenguin245(rawPenguinMerged);
 const syncPenguinOutfit=typeof input.syncPenguinOutfit==='boolean'?input.syncPenguinOutfit:null;
 const syncWriteLxns=typeof input.syncWriteLxns==='boolean'?input.syncWriteLxns:null;

 if(rawScores.length>25000||rawChars.length>4000||rawTrophies.length>8000)throw new AppError('记录数超过直连导入上限',413,'DIRECT_LIMIT');
 const collections=mergeDirectCollections225({},input.collections);
 const pages=Array.isArray(input.pages)?input.pages:[];
 const required=['basic','advanced','expert','master','ultima','worldsEnd','characters','trophies'];
 const labels=['BASIC','ADVANCED','EXPERT','MASTER','ULTIMA','WE','角色列表','称号'];
 const requiredRows=new Set(['characters','trophies']);
 const optional=['plates','icons','voices','playlog'];
 const incomplete=[];
 for(const [i,key] of required.entries()){
  const parts=pages.filter(p=>p?.kind===key);
  if(!parts.length||parts.some(p=>p.status!==200||p.errors||p.missingRanks||(requiredRows.has(key)&&(!p.rows||!p.read))))incomplete.push(labels[i]);
 }
 for(const key of optional){
  const parts=pages.filter(p=>p?.kind===key);
  if(parts.some(p=>p.status!==200||p.errors))incomplete.push({plates:'名牌版',icons:'地图头像',voices:'系统语音',playlog:'游玩记录'}[key]);
 }
 if(!player.friend_code||!player.rating||(!player.character&&!characters.length))incomplete.push('个人资料');
 const unknownRanks=characters.filter(c=>c.level==null).length;
 if(unknownRanks)incomplete.push(unknownRanks+' 个角色等级');
 if(unmatched.length)incomplete.push(unmatched.length+' 条成绩未匹配曲库');
 if(scores.length+unmatched.length<rawScores.length)incomplete.push('重复或无效成绩');
 if(trophies.length<inventoryCount)incomplete.push('称号归并或未匹配');
 return {region,mode,player,scores,recents,recentsChallengeSeq,lxnsHtml,characters,trophies,inventoryCount,collections,penguin,syncPenguinOutfit,syncWriteLxns,incomplete,unmatched};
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

// Only an internal server fetch may supply this option. Neither a session
// cookie nor a push token attests to the contents of uploaded HTML/JSON.
async function saveDirectSource224(user,parsed,env,{serverVerified=false}={}){
 if(!env?.DB)throw new AppError('数据库未配置',503,'DB_MISSING');
 const now=Date.now();
 const provider='direct';
 const identity=parsed.player.friend_code||('direct-'+String(user.id).slice(0,12));
 const existingSrc=await env.DB.prepare('SELECT id,preferences,payload FROM sources WHERE user_id=? AND provider=? AND friend_code=?').bind(user.id,provider,identity).first();
 const existingPref=sourcePreferenceData(existingSrc||{});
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
 const hasFreshTrophies=Boolean(parsed.player.trophy||parsed.player.trophySub1||parsed.player.trophySub2);
 const mergedPlayer={
  ...prevPlayer,
  ...parsed.player,
  rating:parsed.player.rating||prevPlayer.rating||0,
  name:parsed.player.name&&parsed.player.name!=='CHUNITHM 玩家'?parsed.player.name:(prevPlayer.name||parsed.player.name),
  friend_code:parsed.player.friend_code||prevPlayer.friend_code||identity,
  ...(parsed.player.character?{character:parsed.player.character}:(prevPlayer.character?{character:prevPlayer.character}:{})),
  ...(hasFreshTrophies
   ?{...(parsed.player.trophy?{trophy:parsed.player.trophy}:{}),...(parsed.player.trophySub1?{trophySub1:parsed.player.trophySub1}:{}),...(parsed.player.trophySub2?{trophySub2:parsed.player.trophySub2}:{})}
   :{...(prevPlayer.trophy?{trophy:prevPlayer.trophy}:{}),...(prevPlayer.trophySub1?{trophySub1:prevPlayer.trophySub1}:{}),...(prevPlayer.trophySub2?{trophySub2:prevPlayer.trophySub2}:{})})
 };
 if(hasFreshTrophies){
  if(!parsed.player.trophySub1)delete mergedPlayer.trophySub1;
  if(!parsed.player.trophySub2)delete mergedPlayer.trophySub2;
 }

 if(mergedPlayer.character)mergedPlayer.character=characterMap.get(mergedPlayer.character.id)||mergedPlayer.character;
 const automatic=['direct-proxy','direct-net225','direct-cloud226','direct-bookmarklet'].includes(parsed.mode);
 if(automatic&&!parsed.scores.length){
  throw new AppError('本次未识别到可入库成绩（未匹配 '+parsed.unmatched.length+' 条）。已停止同步，请检查各难度读取结果。',400,'EMPTY_DIRECT_SYNC');
 }
 if(!parsed.scores.length&&!parsed.recents?.length&&!parsed.characters.length&&!(parsed.inventoryCount&&parsed.trophies.length)&&!Object.values(parsed.collections).some(arr=>arr.length)&&!parsed.penguin?.detected){
  throw new AppError('未能从上传内容中解析出有效成绩、游玩记录、角色、称号或企鹅装扮，请确认包含 CHUNITHM-NET 网页内容',400,'EMPTY_DIRECT_SYNC');
 }

 const prevRecents=Array.isArray(prevPayload?.recents)?prevPayload.recents:[];
 const finalRecents=(Array.isArray(parsed.recents)&&parsed.recents.length)?parsed.recents:prevRecents;
 const recentsReadNow=Boolean(Array.isArray(parsed.recents)&&parsed.recents.length);
 const shouldSyncPenguin=parsed.syncPenguinOutfit!==null?parsed.syncPenguinOutfit:(user.preferences?.syncPenguinOutfit!==false);
 const penguinSynced=Boolean(shouldSyncPenguin&&parsed.penguin?.detected);
 const penguinSummaryPart=penguinSynced?` · 企鹅装扮已同步（${parsed.penguin.customCount} 件自定义）`:(parsed.penguin?.detected&&!shouldSyncPenguin?' · 企鹅装扮已跳过（未勾选同步）':'');
 const recentsSummaryPart=recentsReadNow?` · ${parsed.recents.length} 条最近游玩`:'';
 const collectionInfo=Object.entries({plates:'名牌版',icons:'地图头像',voices:'系统语音'}).map(([k,n])=>n+' '+parsed.collections[k].length).join(' · ');
 const syncSummary='本次读取 '+parsed.scores.length+' 条成绩'+recentsSummaryPart+' · '+parsed.characters.length+' 名角色 · '+parsed.trophies.length+' 个称号 · '+collectionInfo+penguinSummaryPart+
  (parsed.incomplete.length?'。待核对 '+parsed.incomplete.join('、'):'。各类页面均已识别。');
 const sourceTag=parsed.region==='cn'?'cn_arcade':'other';
 const finalPenguin=parsed.penguin?.detected
  ?{outfit:parsed.penguin.outfit,matchedCount:parsed.penguin.matchedCount,customCount:parsed.penguin.customCount,rawNames:parsed.penguin.rawNames,layers:parsed.penguin.layers,readAt:now}
  :(prevPayload?.penguin||null);
 const payload={
  player:mergedPlayer,
  scores:finalScores,
  recents:finalRecents,
  recentsChallengeSeq:recentsReadNow?parsed.recentsChallengeSeq:prevPayload?.recentsChallengeSeq,
  characters:finalCharacters,
  collections,
  ...(parsed.region==='jp'||parsed.region==='intl'?{jsonCatalog:parsed.region}:{}),
  ...(finalPenguin?{penguin:finalPenguin}:{}),
  meta:{
   syncSummary,
   directIncomplete:parsed.incomplete,
   provider:'DeepChuni 直连',
   mode:parsed.mode,
   region:parsed.region,
   ...(parsed.region==='jp'||parsed.region==='intl'?{jsonCatalog:parsed.region}:{}),
   readAt:new Date(now).toISOString(),
   directRecentsVerified:recentsReadNow?serverVerified===true:prevPayload?.meta?.directRecentsVerified===true,
   recentsStatus:recentsReadNow?'ready':(finalRecents.length?'stale':'empty'),
   recentsReadAt:recentsReadNow?new Date(now).toISOString():(prevPayload?.meta?.recentsReadAt||null),
   recentsCount:finalRecents.length,
   charactersStatus:finalCharacters.length>1?'ready':(finalCharacters.length===1?'equipped_only':'empty'),
   charactersReadAt:parsed.characters.length?new Date(now).toISOString():prevPayload?.meta?.charactersReadAt||null,
   ownedCharacterCount:finalCharacters.length,
   ownedTrophyCount:parsed.trophies.length||(Number(prevPayload?.meta?.ownedTrophyCount)||0),
   penguinSynced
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
 if(!existingSrc)await keepServerView(user.id,env);
 const summaryMeta=await sourceSummaryMetaWithRating108(provider,parsed.mode,identity,payload,existingPref,env);
 const elig=sourceSampleEligible(provider,parsed.mode,payload,sourceTag);
 const cred={provider,mode:parsed.mode,region:parsed.region,updatedAt:now};

 await env.DB.prepare(
  'INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,summary_meta,source_tag,sample_eligible,synced_at,bound_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(user_id,provider,friend_code) DO UPDATE SET mode=excluded.mode,credentials=excluded.credentials,payload=excluded.payload,summary_meta=excluded.summary_meta,source_tag=excluded.source_tag,sample_eligible=excluded.sample_eligible,synced_at=excluded.synced_at'
 ).bind(id,user.id,provider,parsed.mode,identity,await seal(cred,env),JSON.stringify(payload),summaryMeta,sourceTag,elig,now,now).run();

 const row=await env.DB.prepare('SELECT id,preferences FROM sources WHERE user_id=? AND provider=? AND friend_code=?').bind(user.id,provider,identity).first();
 await resumeKeptPlays(env,{userId:user.id,sourceId:id,provider,account:identity});
 if(recentsReadNow&&typeof archiveSourcePlaylogs==='function'){
  await archiveSourcePlaylogs(env,{sourceId:row.id,userId:user.id,provider:'direct',region:parsed.region,recents:parsed.recents,prevRecents,lastPlayDate:mergedPlayer?.net?.lastPlay||null,syncTime:now}).catch(()=>{});
 }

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
 if(typeof syncSourceToUserCollections==='function'){
  let smBoard=null;try{smBoard=JSON.parse(summaryMeta||'{}')?.earnedBoard||null;}catch{}
  await syncSourceToUserCollections(env,user.id,{provider,mode:parsed.mode},payload,{trophies:parsed.trophies,earnedBoard:smBoard,now}).catch(()=>{});
 }

 await applySyncedAvatarPreference(row.id,user,payload,env);
 // v245: Sync CHUNITHM-NET penguin outfit into user's preferences_json when enabled (default ON)
 let syncedPenguinOutfitObj=null;
 if(penguinSynced){
  try{
   const uRow=await env.DB.prepare('SELECT preferences_json FROM users WHERE id=?').bind(user.id).first();
   let uPrefs={};
   try{uPrefs=JSON.parse(uRow?.preferences_json||'{}')||{};}catch{}
   syncedPenguinOutfitObj={
    ...parsed.penguin.outfit,
    source:'direct',
    syncedAt:now,
    ...(parsed.penguin.rawNames&&Object.keys(parsed.penguin.rawNames).length?{rawNames:parsed.penguin.rawNames}:{})
   };
   uPrefs.penguinOutfit=syncedPenguinOutfitObj;
   const nextJson=JSON.stringify(uPrefs);
   await env.DB.prepare('UPDATE users SET preferences_json=? WHERE id=?').bind(nextJson,user.id).run();
   if(user.preferences&&typeof user.preferences==='object')user.preferences.penguinOutfit=syncedPenguinOutfitObj;
  }catch{}
 }
 const prunedPrefs231=typeof pruneStaleScoreOverrides231==='function'?pruneStaleScoreOverrides231(row.preferences,finalScores):null;
 if(prunedPrefs231){
  await env.DB.prepare('UPDATE sources SET preferences=? WHERE id=? AND user_id=?').bind(prunedPrefs231,row.id,user.id).run().catch(()=>{});
 }
 const unlockRes=await applyAutoUnlockLocksAfterSync180(row.id,user,prevScores,finalScores,env);
 await source79Success(row.id,payload,env);
 if(finalScores.length){
  await syncSourceLeaderboardCharts107(row.id,finalScores,now,env).catch(()=>{});
  await setActiveSourceAndSyncSample(user,row.id,env).catch(()=>{});
 }
 const completedTodos=await reconcileTodosAfterSync(user,finalScores,env);
 const completedChallenges=typeof reconcileChallengesAfterSync==='function'?await reconcileChallengesAfterSync(user,finalRecents,row.id,env,{source:{provider,mode:parsed.mode},payload}):[];
 if(typeof annual231RecordSync==='function'){
  await annual231RecordSync(env,user.id,{provider:'direct',summaryMeta,prevScores,nextScores:finalScores,todosDone:completedTodos.length}).catch(()=>{});
 }

 // Record token lastUsedAt
 const tokMeta=await getDirectSyncTokenMeta224(user.id,env);
 if(tokMeta){
  tokMeta.lastUsedAt=now;
  await env.DB.prepare('UPDATE qq_bot_contexts149 SET spec=? WHERE qq_id=?').bind(JSON.stringify(tokMeta),DIRECT_SYNC_CTX_PREFIX224+user.id).run().catch(()=>{});
 }

 // Optional write-back to LXNS when enabled in Direct Sync settings (hard-disabled on dev site)
 const lxnsWriteBackBlocked=String(env?.DEV_SITE||'')==='1'||String(env?.DISABLE_LXNS_WRITEBACK||'')==='1';
 const shouldWriteLxns=!lxnsWriteBackBlocked&&(parsed.syncWriteLxns!==null?parsed.syncWriteLxns:Boolean(user.preferences?.syncWriteLxns));
 let lxnsWriteBack=lxnsWriteBackBlocked&&(parsed.syncWriteLxns===true||Boolean(user.preferences?.syncWriteLxns))
  ?{attempted:false,ok:false,status:'DEV_DISABLED',message:'测试站已禁止写回落雪，成绩仅保存在测试库'}
  :null;
 if(shouldWriteLxns&&typeof lxnsWriteBackDirectSync==='function'){
  try{
   lxnsWriteBack=await lxnsWriteBackDirectSync(user,parsed,finalScores,env);
  }catch(err){
   lxnsWriteBack={attempted:true,ok:false,status:'LXNS_WRITE_ERROR',message:'写回落雪异常：'+(err?.message||'请稍后重试')};
  }
 }
 const finalSyncSummary=lxnsWriteBack?.message?(syncSummary+' · '+lxnsWriteBack.message):syncSummary;

 const owned=await ownedSource(row.id,user,env);
 return {
  ok:true,
  sourceId:row.id,
  provider,
  playerName:mergedPlayer.name,
  rating:mergedPlayer.rating,
  totalCharts:finalScores.length,
  recentsCount:finalRecents.length,
  created,
  updated,
  charactersCount:finalCharacters.length,
  trophiesCount:syncedTrophyCount,
  penguinSynced,
  penguinCustomCount:parsed.penguin?.customCount||0,
  ...(syncedPenguinOutfitObj?{penguinOutfit:syncedPenguinOutfitObj}:{}),
  ...(lxnsWriteBack?{lxnsWriteBack}:{}),
  syncSummary:finalSyncSummary,
  incomplete:parsed.incomplete,
  unmatchedCount:parsed.unmatched.length,
  unmatchedTitles:parsed.unmatched.slice(0,10),
  completedTodos,
  completedChallenges,
  autoUnlockedSongs:unlockRes.autoUnlockedSongs,
  autoUnlockedCharts:unlockRes.autoUnlockedCharts,
  ...sourceScoreView(owned)
 };
}

function renderDirectSyncDocsHtml231(origin){
 const base=(origin||'https://deepchuni.xyz').replace(/\/$/,'');
 const rev=typeof BUILD_INFO!=='undefined'?(BUILD_INFO.appRevision||'v231'):'v231';
 return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>DeepChuni 直连使用手册 · 数据同步指南</title>
<style>
:root{
 --bg:#f5f8fc;--surface:#ffffff;--surface-2:#f1f5f9;--ink:#0f172a;--ink-2:#334155;--muted:#64748b;
 --line:#e2e8f0;--line-strong:#cbd5e1;--accent:#0284c7;--accent-text:#0369a1;--accent-soft:#e0f2fe;--green:#059669;--green-soft:#d1fae5;
 --amber:#b45309;--amber-soft:#fef3c7;--red:#dc2626;--red-soft:#fee2e2;--code-bg:#0f172a;--code-ink:#e2e8f0;
 --radius:14px;--shadow:0 1px 2px rgba(15,23,42,.04),0 6px 20px rgba(15,23,42,.04);
}
@media(prefers-color-scheme:dark){
 :root{
  --bg:#0b1120;--surface:#111827;--surface-2:#1e293b;--ink:#f8fafc;--ink-2:#cbd5e1;--muted:#94a3b8;
  --line:#1f2937;--line-strong:#334155;--accent:#38bdf8;--accent-text:#38bdf8;--accent-soft:rgba(56,189,248,.16);--green:#34d399;--green-soft:rgba(52,211,153,.16);
  --amber:#fbbf24;--amber-soft:rgba(251,191,36,.16);--red:#f87171;--red-soft:rgba(248,113,113,.16);--code-bg:#020617;--code-ink:#e2e8f0;
  --shadow:0 1px 2px rgba(0,0,0,.28);
 }
}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:var(--bg);color:var(--ink);font-family:system-ui,-apple-system,"Segoe UI","PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif;font-size:.9375rem;line-height:1.65;text-align:start;-webkit-font-smoothing:antialiased}
a{color:var(--accent-text);text-decoration:none}
a:hover{text-decoration:underline}
.topbar{position:sticky;top:0;z-index:20;background:var(--surface);border-bottom:1px solid var(--line)}
.topbar-in{max-width:1180px;margin:0 auto;padding:10px 20px;display:flex;align-items:center;justify-content:space-between;gap:12px}
.brand{display:flex;align-items:center;gap:8px;font-weight:800;font-size:1rem;min-width:0;white-space:nowrap}
.pill{display:inline-flex;align-items:center;padding:2px 9px;border-radius:999px;font-size:.75rem;font-weight:700;line-height:1.35;white-space:nowrap;flex:0 0 auto}
.pill.ok{background:var(--green-soft);color:var(--green)}
.pill.ver{background:var(--accent-soft);color:var(--accent-text)}
.top-links{display:flex;gap:8px;align-items:center;flex:0 0 auto}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-block-size:34px;padding:6px 13px;border-radius:10px;border:1px solid var(--line-strong);background:var(--surface);color:var(--ink);font-family:inherit;font-size:.8125rem;font-weight:650;line-height:1.25;white-space:nowrap;cursor:pointer;transition:border-color .15s,color .15s,opacity .15s}
.btn:hover{border-color:var(--accent);color:var(--accent-text);text-decoration:none}
.btn.primary{background:var(--accent);border-color:var(--accent);color:#fff}
.btn.primary:hover{opacity:.92;color:#fff}
.btn.sm{min-block-size:30px;padding:4px 10px;font-size:.75rem;border-radius:8px}
.layout{max-width:1180px;margin:0 auto;padding:22px 20px 64px;display:grid;grid-template-columns:224px minmax(0,1fr);gap:24px;align-items:start}
.toc{position:sticky;top:68px;background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);padding:14px 12px;box-shadow:var(--shadow)}
.toc h3{margin:0 0 8px;padding:0 8px;font-size:.75rem;letter-spacing:.06em;color:var(--muted);font-weight:700}
.toc-list{display:grid;gap:2px}
.toc a{display:block;padding:6px 9px;border-radius:8px;font-size:.8125rem;line-height:1.35;color:var(--ink-2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.toc a:hover{background:var(--surface-2);text-decoration:none;color:var(--accent-text)}
.main{display:grid;gap:18px;min-width:0}
.card{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);padding:20px 22px;min-width:0;box-shadow:var(--shadow);scroll-margin-top:70px}
.card h1{margin:0 0 8px;font-size:clamp(1.375rem,1.1rem + 1vw,1.625rem);line-height:1.25;text-wrap:balance}
.card h2{margin:0 0 12px;font-size:1.125rem;line-height:1.35;display:flex;align-items:center;gap:8px;flex-wrap:wrap;text-wrap:balance}
.card h3{margin:14px 0 8px;font-size:.9375rem;line-height:1.4;color:var(--ink)}
.card p{margin:0 0 10px;text-wrap:pretty;overflow-wrap:break-word}
.card p:last-child{margin-bottom:0}
.card ol,.card ul{margin:0 0 10px;padding-inline-start:1.3rem;display:grid;gap:6px}
.card li{overflow-wrap:break-word;text-wrap:pretty}
.muted{color:var(--muted);font-size:.84375rem}
.steps3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:12px}
.step-box{background:var(--surface-2);border:1px solid var(--line);border-radius:12px;padding:13px 14px;display:grid;gap:6px;align-content:start}
.step-num{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:999px;background:var(--accent);color:#fff;font-size:.75rem;font-weight:800}
.step-box b{font-size:.9rem;line-height:1.35}
.step-box small{color:var(--muted);font-size:.8125rem;line-height:1.5}
.callout{border-radius:11px;padding:11px 14px;margin:10px 0;font-size:.84375rem;line-height:1.55;border:1px solid var(--line)}
.callout.info{background:var(--accent-soft);border-color:color-mix(in srgb,var(--accent) 32%,transparent)}
.callout.warn{background:var(--amber-soft);border-color:color-mix(in srgb,var(--amber) 34%,transparent)}
.callout.danger{background:var(--red-soft);border-color:color-mix(in srgb,var(--red) 32%,transparent)}
.callout strong{display:block;margin-bottom:2px}
.copy-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 11px;border-radius:10px;background:var(--surface-2);border:1px solid var(--line);margin:8px 0}
.copy-row code{background:none;padding:0;font-size:.8125rem;overflow-wrap:anywhere;white-space:normal}
code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:.8125rem;background:var(--surface-2);color:var(--ink);padding:2px 6px;border-radius:6px;white-space:nowrap}
.tabs{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 14px;border-bottom:1px solid var(--line);padding-bottom:10px}
.tab-btn{min-block-size:34px;padding:6px 12px;border-radius:9px;border:1px solid var(--line-strong);background:var(--surface);color:var(--ink-2);font:650 .8125rem/1.25 inherit;cursor:pointer;white-space:nowrap}
.tab-btn:hover{border-color:var(--accent);color:var(--accent-text)}
.tab-btn.is-active{background:var(--accent);border-color:var(--accent);color:#fff}
.tab-panel[hidden]{display:none}
.table-wrap{container-type:inline-size;overflow-x:auto;border:1px solid var(--line);border-radius:11px;background:var(--surface)}
table{width:100%;border-collapse:separate;border-spacing:0;font-size:.84375rem;line-height:1.55}
th,td{padding:10px 12px;border-bottom:1px solid var(--line);text-align:start;vertical-align:top;overflow-wrap:break-word}
tbody tr:last-child td{border-bottom:0}
th{background:var(--surface-2);font-size:.75rem;color:var(--muted);font-weight:700;white-space:nowrap}
.cmp-table td:first-child{white-space:nowrap;width:1%;font-weight:700;color:var(--ink)}
.cmp-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:10px 0}
.cmp-box{border-radius:10px;padding:11px 13px;border:1px solid var(--line);background:var(--surface-2);font-size:.8125rem}
.cmp-box.ok{border-color:color-mix(in srgb,var(--green) 38%,transparent);background:color-mix(in srgb,var(--green-soft) 55%,var(--surface))}
.cmp-box.bad{border-color:color-mix(in srgb,var(--red) 32%,transparent);background:color-mix(in srgb,var(--red-soft) 50%,var(--surface))}
.cmp-box b{display:block;margin-bottom:4px}
details.faq{border:1px solid var(--line);border-radius:11px;padding:10px 14px;background:var(--surface-2);margin:8px 0}
details.faq summary{cursor:pointer;font-weight:700;font-size:.875rem;line-height:1.45;list-style-position:outside}
details.faq p{margin:8px 0 2px;font-size:.84375rem;color:var(--ink-2)}
.sr-status{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}

@container (inline-size < 540px){
 .cmp-table,.cmp-table thead,.cmp-table tbody,.cmp-table tr,.cmp-table td{display:block;width:100%}
 .cmp-table thead{display:none}
 .cmp-table tbody tr{display:grid;gap:4px;padding:11px 12px;border-bottom:1px solid var(--line)}
 .cmp-table tbody tr:last-child{border-bottom:0}
 .cmp-table td{padding:0;border:0;font-size:.8125rem}
 .cmp-table td:first-child{white-space:normal;width:100%}
 .cmp-table td[data-label]::before{content:attr(data-label) "：";color:var(--muted);font-weight:700}
}
@media(max-width:900px){
 .layout{grid-template-columns:minmax(0,1fr);padding:14px 12px 48px;gap:14px}
 .toc{position:static;padding:10px 12px;min-width:0;max-width:100%}
 .toc h3{display:none}
 .toc-list{display:flex;flex-wrap:nowrap;overflow-x:auto;max-width:100%;gap:6px;scrollbar-width:none}
 .toc-list::-webkit-scrollbar{display:none}
 .toc a{flex:0 0 auto;background:var(--surface-2);border:1px solid var(--line);padding:5px 10px;border-radius:999px;font-size:.78125rem}
 .steps3,.cmp-grid{grid-template-columns:1fr}
}
@media(max-width:640px){
 .topbar-in{padding:9px 12px;gap:8px}
 .brand{font-size:.9375rem}
 .brand-sub{display:none}
 .card{padding:15px 14px;border-radius:12px}
 .btn{padding:5px 10px;font-size:.75rem;min-block-size:32px}
}
</style>
</head>
<body>
<header class="topbar">
 <div class="topbar-in">
  <div class="brand">
   <span>DeepChuni 直连<span class="brand-sub">使用手册</span></span>
   <span class="pill ok">免证书</span>
  </div>
  <div class="top-links">
   <a class="btn" href="/api-docs">API 文档</a>
   <a class="btn primary" href="/">返回主站</a>
  </div>
 </div>
</header>

<div class="layout">
 <nav class="toc" aria-label="手册目录">
  <h3>目录导航</h3>
  <div class="toc-list">
   <a href="#quick">1. 三步上手</a>
   <a href="#compare">2. 方式对比</a>
   <a href="#setup">3. 分平台配置代理</a>
   <a href="#wechat">4. 微信打开与避坑</a>
   <a href="#faq">5. 常见问题 FAQ</a>
  </div>
 </nav>

 <main class="main">
  <section class="card" id="quick">
   <h1>DeepChuni 直连数据同步手册</h1>
   <p class="muted">无需注册第三方查分器，无需在手机安装任何根证书。一次微信授权即可自动抓取全 6 难度成绩（含 WORLD'S END 与 0 分）、全部角色真实等级 RANK 与全量已拥有称号，并参与全站排行榜与群体统计。</p>
   <div class="steps3">
    <div class="step-box"><span class="step-num">1</span><b>配置同步代理（10 秒）</b><small>将手机/电脑代理指向 <code>proxy.deepchuni.xyz:8080</code>，或一键导入 Clash / 小火箭分流配置。</small></div>
    <div class="step-box"><span class="step-num">2</span><b>微信点开直连链接</b><small>在 DeepChuni「管理数据源」的直连绑定里生成 10 分钟一次性链接，发给「文件传输助手」并在微信内点开。</small></div>
    <div class="step-box"><span class="step-num">3</span><b>关闭代理回站看分</b><small>微信页面提示同步完成后关闭代理（切回原网络），刷新主站即可看到全部最新成绩与收藏品。</small></div>
   </div>
   <div class="copy-row">
    <span><strong>云端直连代理地址：</strong><code>proxy.deepchuni.xyz:8080</code></span>
    <button type="button" class="btn sm primary" data-ds-copy="proxy.deepchuni.xyz:8080">复制地址</button>
   </div>
  </section>

  <section class="card" id="compare">
   <h2>2. 同步方式对比 <span class="pill ver">可与落雪/水鱼共存</span></h2>
   <div class="table-wrap" tabindex="0" role="region" aria-label="同步方式对比">
    <table class="cmp-table">
     <thead><tr><th>维度</th><th>手机免证书微信直连（推荐）</th><th>PC 微信本机同步器</th><th>落雪 / 水鱼 OAuth</th></tr></thead>
     <tbody>
      <tr><td data-label="维度">适用设备</td><td data-label="手机直连">iOS / Android 手机与平板</td><td data-label="PC 同步器">Windows / macOS 电脑微信</td><td data-label="落雪/水鱼">任意设备（需先向第三方传分）</td></tr>
      <tr><td data-label="维度">安装证书</td><td data-label="手机直连"><strong>免装证书</strong>（仅劫持明文 HTTP 入口）</td><td data-label="PC 同步器">首次自动安装本机 CA</td><td data-label="落雪/水鱼">无需（由第三方代理抓取）</td></tr>
      <tr><td data-label="维度">同步数据</td><td data-label="手机直连">全 6 难度成绩 + 全角色真实等级 + 全量称号 + 好友码</td><td data-label="PC 同步器">全 6 难度成绩 + 全角色真实等级 + 全量称号 + 名牌</td><td data-label="落雪/水鱼">常规成绩 + 基础资料（不含全角色等级/全称号）</td></tr>
      <tr><td data-label="维度">榜单与共存</td><td data-label="手机直连">完整参与 OP/Rating/角色榜；与落雪/水鱼独立共存、互不覆盖</td><td data-label="PC 同步器">完整参与全站榜与样本</td><td data-label="落雪/水鱼">同好友码自动去重、可自由切换数据源</td></tr>
     </tbody>
    </table>
   </div>
  </section>

  <section class="card" id="setup">
   <h2>3. 分平台配置代理</h2>
   <p class="muted">选择你当前使用的设备或工具（已自动为你匹配默认标签页）：</p>
   <div class="tabs" role="tablist" aria-label="代理配置平台">
    <button type="button" class="tab-btn" role="tab" data-ds-tab="clash" aria-selected="false">Clash / 小火箭（推荐）</button>
    <button type="button" class="tab-btn" role="tab" data-ds-tab="ios" aria-selected="false">iOS Wi-Fi</button>
    <button type="button" class="tab-btn" role="tab" data-ds-tab="android" aria-selected="false">Android Wi-Fi / 流量 APN</button>
    <button type="button" class="tab-btn" role="tab" data-ds-tab="pc" aria-selected="false">PC 微信同步器</button>
    <button type="button" class="tab-btn" role="tab" data-ds-tab="intl" aria-selected="false">日服 / 国际服</button>
   </div>

   <div class="tab-panel" role="tabpanel" data-ds-panel="clash">
    <h3>Clash / Mihomo / Shadowrocket 一键分流（最省心，不影响正常上网）</h3>
    <p>使用分流规则仅代理华立授权域名，微信聊天与其他 App 保持直连，无需频繁开关系统 Wi-Fi 代理。</p>
    <div class="copy-row">
     <span><strong>Clash 订阅配置：</strong><code>${base}/api/direct-sync/clash.yaml</code></span>
     <button type="button" class="btn sm" data-ds-copy="${base}/api/direct-sync/clash.yaml">复制 Clash 链接</button>
    </div>
    <div class="copy-row">
     <span><strong>Shadowrocket（小火箭）配置：</strong><code>${base}/api/direct-sync/shadowrocket.conf</code></span>
     <button type="button" class="btn sm" data-ds-copy="${base}/api/direct-sync/shadowrocket.conf">复制小火箭链接</button>
    </div>
    <div class="callout info">
     <strong>节点测速显示「超时」完全正常！</strong>
     直连代理仅放行华立微信授权请求，不响应常规代理测速或外网流量。导入配置并开启系统代理/规则模式后，直接在微信点开同步链接即可。
    </div>
   </div>

   <div class="tab-panel" role="tabpanel" data-ds-panel="ios" hidden>
    <h3>iOS / iPadOS · Wi-Fi 手动 HTTP 代理</h3>
    <ol>
     <li>打开系统 <strong>设置 → 无线局域网（Wi-Fi）</strong>，点击当前已连接 Wi-Fi 右侧的 <strong>ⓘ</strong> 图标。</li>
     <li>滑到底部点击 <strong>配置代理 → 手动</strong>。</li>
     <li>服务器填 <code>proxy.deepchuni.xyz</code>，端口填 <code>8080</code>，认证保持关闭，点击右上角 <strong>存储</strong>。</li>
     <li>切回微信点开直连链接，等待页面显示「同步成功」。</li>
     <li><strong>同步完成后务必回到这里把代理改回「关闭」</strong>，恢复正常上网。</li>
    </ol>
    <div class="copy-row">
     <span>服务器：<code>proxy.deepchuni.xyz</code> · 端口：<code>8080</code></span>
     <button type="button" class="btn sm" data-ds-copy="proxy.deepchuni.xyz">复制服务器</button>
    </div>
   </div>

   <div class="tab-panel" role="tabpanel" data-ds-panel="android" hidden>
    <h3>方式 A：Wi-Fi 代理（在家 / 有 Wi-Fi）</h3>
    <ol>
     <li>打开 <strong>设置 → WLAN</strong>，长按或点击当前 Wi-Fi 右侧详情 → <strong>代理 → 手动</strong>。</li>
     <li>主机名填 <code>proxy.deepchuni.xyz</code>，端口填 <code>8080</code>，保存即可。</li>
     <li>同步完成后切回 <strong>代理 → 无</strong>。</li>
    </ol>
    <h3>方式 B：机厅 4G / 5G 流量（新建 APN 代理）</h3>
    <ol>
     <li>打开 <strong>设置 → 移动网络 → 接入点名称（APN） → 新建 APN</strong>。</li>
     <li>名称填 <code>DeepChuni</code>，APN 栏按运营商填写：中国移动 <code>cmnet</code> / 中国电信 <code>ctnet</code> / 中国联通 <code>3gnet</code> / 中国广电 <code>cbnet</code>。</li>
     <li>代理填 <code>proxy.deepchuni.xyz</code>，端口填 <code>8080</code>，保存并选中此 APN，去微信点开同步链接。</li>
    </ol>
    <div class="callout danger">
     <strong>同步完务必切回原默认 APN！</strong>
     本代理只处理中二节奏同步，不转发普通网页与 App 流量；忘记切回会导致其他软件断网。
    </div>
   </div>

   <div class="tab-panel" role="tabpanel" data-ds-panel="pc" hidden>
    <h3>Windows / macOS · PC 微信本机同步器</h3>
    <ol>
     <li>登录 DeepChuni 主站 → 打开 <strong>「管理数据源」</strong> → 点 <strong>「＋ 绑定数据源 / 导入成绩」</strong> → 展开直连卡片下方的 <strong>「国服，用电脑微信」</strong>。</li>
     <li>生成同步密钥，并下载开源客户端 <code>deepchuni-sync</code>（仅监听华立域名，同步完成后自动还原系统代理）。</li>
     <li>运行客户端并在 PC 微信打开中二节奏公众号查分入口，等待页面顶部进度条走满即自动推送回 DeepChuni。</li>
     <li>如不想运行代理，也可直接在浏览器保存 CHUNITHM-NET 网页 HTML，在「管理数据源」的直连绑定里多文件上传导入。</li>
    </ol>
   </div>

   <div class="tab-panel" role="tabpanel" data-ds-panel="intl" hidden>
    <h3>日服（CHUNITHM-NET JP）与国际服（International）</h3>
    <ol>
     <li>登录 DeepChuni 主站 → 打开 <strong>「管理数据源」</strong> → 点 <strong>「＋ 绑定数据源 / 导入成绩」</strong> → 展开直连卡片下方的 <strong>「日服、国际服」</strong>，点击复制脚本。</li>
     <li>在手机或电脑浏览器登录官方 CHUNITHM-NET 页面，通过书签栏或控制台运行脚本，即可把全难度成绩与收藏品直推回 DeepChuni。</li>
     <li>导入后可在主站顶部「设置」把曲库切换为 <strong>日服</strong> 或 <strong>国际服</strong>，Rating 与 OP 会按对应曲库自动重算。</li>
    </ol>
   </div>
  </section>

  <section class="card" id="wechat">
   <h2>4. 微信打开链接与关键避坑</h2>
   <div class="callout warn">
    <strong>正确打开方式：发送给「文件传输助手」后点击卡片打开</strong>
    请务必把生成的 <code>http://tgk-wcaime.wahlap.com/dc?k=...</code> 链接发到微信「文件传输助手」（或自己小号聊天窗口）再点开。<strong>不要粘贴到微信顶部搜索框</strong>，否则微信不会走代理且会导致链接失效。
   </div>
   <div class="cmp-grid">
    <div class="cmp-box ok">
     <b>✅ 代理已生效的正常表现</b>
     点开链接后自动跳转到华立微信授权确认，随后页面显示「正在抓取主页、6 难度成绩、角色与称号…」，约 5–15 秒后提示「同步成功」，关闭代理回主站刷新即可。
    </div>
    <div class="cmp-box bad">
     <b>⚠️ 代理未生效的典型提示</b>
     若微信直接显示「404 Not Found」「请在微信客户端打开」或长时间白屏，说明请求没有经过 <code>proxy.deepchuni.xyz:8080</code>：请检查是否开启了其他 VPN 抢占路由，或重新核对代理主机与端口。
    </div>
   </div>
  </section>

  <section class="card" id="faq">
   <h2>5. 常见问题 FAQ</h2>
   <details class="faq">
    <summary>为什么手机直连不用装 CA 证书？安全吗？</summary>
    <p>云端直连只拦截明文 HTTP 入口（<code>http://tgk-wcaime.wahlap.com/dc?k=...</code>）并捕获本次一次性授权回调，完全不解密任何 HTTPS 流量，不会接触你的微信聊天、支付或其他网站账号；代理服务器严格限制仅放行华立与微信授权白名单域名。</p>
   </details>
   <details class="faq">
    <summary>同步完之后微信或网页打不开了怎么办？</summary>
    <p>说明还停留在直连代理上。请把手机 Wi-Fi 代理改回「关闭 / 无」（使用流量 APN 的 Android 用户切回默认 <code>cmnet/ctnet/3gnet</code>；Clash/小火箭用户切换回日常配置或关闭代理），网络立即恢复。</p>
   </details>
   <details class="faq">
    <summary>为什么提示链接过期或已被使用？</summary>
    <p>为了账号安全，每次生成的微信直连链接均为 <strong>10 分钟有效且一次性使用</strong>。点击「重新生成」获取一条新链接再发给文件传输助手即可。</p>
   </details>
   <details class="faq">
    <summary>在机厅没有 Wi-Fi 怎么同步？</summary>
    <p>Android 手机可以直接用「新建 APN 代理」或 Clash 分流在 4G/5G 流量下同步；iOS 手机推荐使用 Shadowrocket（小火箭）导入分流规则，或连接朋友热点并给该热点设置手动 Wi-Fi 代理。</p>
   </details>
   <details class="faq">
    <summary>使用直连会覆盖我原来的落雪 / 水鱼成绩吗？</summary>
    <p>不会。直连会在你的 DeepChuni 账号下保存为独立数据源（标记为「直连」），与落雪/水鱼完全共存，你可以随时在主页的数据源栏或「管理数据源」中切换；同一好友码在全站榜与群体统计中会自动去重，只保留最新一份样本。</p>
   </details>
  </section>
 </main>
</div>
<div id="dsCopyStatus231" class="sr-status" role="status" aria-live="polite"></div>
<script src="/docs/direct-sync.js?v=${rev}" defer></script>
</body>
</html>`;
}

async function handleDirectSyncRoutes224(request,path,method,env,ctx){
 if(path==='/docs/direct-sync'||path==='/docs/direct-sync/'||path==='/direct-sync-docs'){
  if(!['GET','HEAD'].includes(method))return new Response('Method Not Allowed',{status:405});
  const origin=new URL(request.url).origin;
  const html=renderDirectSyncDocsHtml231(origin);
  return new Response(method==='HEAD'?null:html,{
   status:200,
   headers:{
    'Content-Type':'text/html; charset=utf-8',
    'Cache-Control':'public, max-age=120',
    'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'",
    'X-Content-Type-Options':'nosniff'
   }
  });
 }
 if(path==='/docs/direct-sync.js'&&['GET','HEAD'].includes(method)){
  const a=typeof ASSETS!=='undefined'?ASSETS['direct-sync-docs-js']:null;
  if(!a)return new Response('// missing direct-sync-docs.js',{status:404,headers:{'Content-Type':'text/javascript; charset=utf-8'}});
  const bytes=Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0));
  return new Response(method==='HEAD'?null:bytes,{
   status:200,
   headers:{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'public, max-age=3600','X-Content-Type-Options':'nosniff'}
  });
 }
 if(!path.startsWith('/api/direct-sync/'))return null;
 if(method==='OPTIONS'){
  return new Response(null,{status:204,headers:directSyncCorsHeaders224(request)});
 }
 if(path==='/api/direct-sync/status'&&method==='GET'){
  const user=await session(request,env);
  const meta=await getDirectSyncTokenMeta224(user.id,env);
  const src=await env.DB.prepare("SELECT id,friend_code,synced_at,summary_meta,json_extract(payload,'$.meta.syncSummary') AS direct_summary FROM sources WHERE user_id=? AND provider='direct' AND mode!='prod-snapshot' ORDER BY synced_at DESC LIMIT 1").bind(user.id).first();
  const sm=(()=>{try{return JSON.parse(src?.summary_meta||'{}');}catch{return {};}})();
  const trophyCntRow=src?await env.DB.prepare('SELECT COUNT(*) AS n FROM source_trophies109 WHERE source_id=?').bind(src.id).first().catch(()=>null):null;
  let vaultTrophyCnt=Number(trophyCntRow?.n)||0;
  if(typeof ensureUserCollectionsSchema==='function'){
   try{
    await ensureUserCollectionsSchema(env);
    const utRow=await env.DB.prepare('SELECT COUNT(*) AS n FROM user_trophies WHERE user_id=?').bind(user.id).first();
    if(Number(utRow?.n)>vaultTrophyCnt)vaultTrophyCnt=Number(utRow.n);
   }catch{}
  }
  const lxnsWriteBackBlocked=String(env?.DEV_SITE||'')==='1'||String(env?.DISABLE_LXNS_WRITEBACK||'')==='1';
  const lxnsWriteBack=lxnsWriteBackBlocked
   ?{ready:false,reason:'DEV_DISABLED',message:'测试站已禁止写回落雪，直连成绩仅保存在测试库'}
   :(typeof lxnsWriteBackStatusForUser==='function'?await lxnsWriteBackStatusForUser(user.id,env).catch(()=>null):null);
  return directSyncJson224({
   hasToken:Boolean(meta?.rev),
   tokenMask:meta?.mask||null,
   tokenRev:meta?.rev||0,
   createdAt:meta?.createdAt||null,
   lastUsedAt:meta?.lastUsedAt||null,
   syncPenguinOutfit:user.preferences?.syncPenguinOutfit!==false,
   syncWriteLxns:lxnsWriteBackBlocked?false:Boolean(user.preferences?.syncWriteLxns),
   lxnsWriteBackDisabled:lxnsWriteBackBlocked,
   lxnsWriteBack,
   penguinOutfit:user.preferences?.penguinOutfit||null,
   source:src?{
    id:src.id,
    friendCode:src.friend_code,
    syncedAt:src.synced_at,
    playerName:sm.player?.name||'',
    scoreCount:sm.scoreCount||0,
    syncSummary:src.direct_summary||'',
    trophyCount:vaultTrophyCnt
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
   tokenRev:verified.meta.rev,
   syncPenguinOutfit:verified.user.preferences?.syncPenguinOutfit!==false,
   syncWriteLxns:env.DEV_SITE!=='1'&&env.DISABLE_LXNS_WRITEBACK!=='1'&&Boolean(verified.user.preferences?.syncWriteLxns)
  },200,request);
 }
 if(path==='/api/direct-sync/push'&&method==='POST'){
  await ensureLiveCatalogData223(env);
  await ensurePenguinWardrobeLookup245(env,request);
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
  const jpCat=typeof archivedCatalog==='function'?await Promise.resolve(archivedCatalog(typeof defaultConstantVersion==='function'?defaultConstantVersion('jp'):25500)).catch(()=>null):null;
  const parsed=parseDirectSyncPayload224(input,jpCat);
  const result=await saveDirectSource224(user,parsed,env);
  return directSyncJson224(result,200,request);
 }
 return null;
}
