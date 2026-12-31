import {createHash,timingSafeEqual} from 'node:crypto';
import {adminHandler} from './admin.mjs';
import {motionLabelsAdminAPI} from './app.mjs';
import {ADMIN_HTML,ADMIN_CSS,ADMIN_JS} from './admin-assets.mjs';
import {applyScoreOverrides} from './admin-score-domain.mjs';
import {ADMIN_SONG_NAMES} from './admin-song-names.mjs';
import playerApp,{isActivityEconomyEnabled,recomputeSourceSummaries265,adminAliasCreatorMutate222,adminAliasCreatorsList222,adminAliasSongMutate222,adminAliasSongsList222,adminScoreSongSearch222,adminBuildVersion115,adminCloudflareMonitor222,adminLeaderboardPrivacy115,adminLeaderboardSnapshot115,adminProfileCard87,adminQQBotKeyMutate222,adminQQBotReport222,adminReloadR2Catalog223,adminTrafficReport222,challengesAdminAPI,collectiblesAdminAPI,computeCnOfficialB50Rating107,computeCnStandardMetrics107,computeMateB50Rating107,getR2CatalogStatus223,refreshDailyFittedConstants221,sampleChartCounts99,socialAdminAPI100,socialCleanup100,updateSample} from './app.mjs';
const digest=s=>createHash('sha256').update(s).digest('hex');
const same=(a,b)=>{const x=Buffer.from(String(a||'')),y=Buffer.from(String(b||''));return x.length===y.length&&timingSafeEqual(x,y);};
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY'};
const assetCacheHeaders=versioned=>({
 'Cache-Control':versioned?'public, max-age=31536000, immutable':'public, max-age=60, stale-while-revalidate=300',
 'X-Content-Type-Options':'nosniff',
 'Referrer-Policy':'no-referrer',
 'X-Frame-Options':'DENY'
});
const json=(data,status=200)=>Response.json(data,{status,headers});
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
const integer=(value,min,max,fallback)=>Number.isInteger(Number(value))&&Number(value)>=min?Math.min(max,Number(value)):fallback;
function isTransientD1Error(err){
 const msg=String(err?.message||err||'');
 return /D1_ERROR|SQLITE_BUSY|SQLITE_LOCKED|Network connection lost|overloaded|reset|temporarily unavailable|timed out|timeout|deadlock|cannot start a transaction/i.test(msg);
}
async function withD1Retry(fn,retries=1){
 let lastErr;
 for(let i=0;i<=retries;i++){
  try{return await fn();}
  catch(err){
   lastErr=err;
   if(i>=retries||!isTransientD1Error(err))throw err;
   await new Promise(r=>setTimeout(r,100*(i+1)));
  }
 }
 throw lastErr;
}
function runDeferred(ctx,promise){
 if(typeof ctx?.waitUntil==='function'){ctx.waitUntil(Promise.resolve(promise).catch(()=>{}));return Promise.resolve();}
 return Promise.resolve(promise).catch(()=>{});
}
function buildAdminSessionPayload(env,{devSite,activityEconomy,byAccount,player}){
 const admins=listBoundAdmins(env);
 return {
  authenticated:true,
  devSite,
  activityEconomy,
  mode:byAccount?'account':'token',
  userId:byAccount?player.id:null,
  username:byAccount?player.username:null,
  displayName:byAccount?(player.display_name||player.username):null,
  accountLoginEnabled:admins.length>0,
  configuredUsername:admins.map(a=>a.username).join(' / ')||null
 };
}
async function input(request){const text=await request.text();if(Buffer.byteLength(text)>8192)fail('请求过大',413);try{return JSON.parse(text||'{}');}catch{fail('请求格式无效');}}
function authenticated(request,env){if(!env.ADMIN_TOKEN)return false;const cookie=(request.headers.get('Cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('chuni_admin='))?.slice(12);return same(cookie,digest(env.ADMIN_TOKEN))||same((request.headers.get('Authorization')||'').replace(/^Bearer\s+/i,''),env.ADMIN_TOKEN);}
export function listBoundAdmins(env){
 const list=[];
 if(env?.ADMIN_USER_ID&&env?.ADMIN_USERNAME)list.push({id:String(env.ADMIN_USER_ID).trim(),username:String(env.ADMIN_USERNAME).trim().toLowerCase()});
 if(env?.EXTRA_ADMIN_USERS){
  try{
   const parsed=typeof env.EXTRA_ADMIN_USERS==='string'?JSON.parse(env.EXTRA_ADMIN_USERS):env.EXTRA_ADMIN_USERS;
   for(const item of (Array.isArray(parsed)?parsed:[])){
    const id=String(item?.id||'').trim(),username=String(item?.username||'').trim().toLowerCase();
    if(id&&username&&!list.some(x=>x.id===id))list.push({id,username});
   }
  }catch{}
 }
 return list;
}
export function isBoundAdmin(user,env){
 if(!user?.id||!user?.username)return false;
 const uid=String(user.id).trim(),uname=String(user.username).trim().toLowerCase();
 return listBoundAdmins(env).some(a=>a.id===uid&&a.username===uname);
}
async function accountIdentity(request,env){const token=request.headers.get('Cookie')?.match(/(?:^|;\s*)chuni_session=([a-f0-9]{64})/)?.[1];if(!token||!env.DB)return null;return await env.DB.prepare('SELECT u.id,u.username,u.display_name FROM users u JOIN sessions s ON s.user_id=u.id WHERE s.token_hash=? AND s.expires_at>?').bind(digest(token),Date.now()).first();}
const cookie=(env,remove=false)=>'chuni_admin='+(remove||!env.ADMIN_TOKEN?'':digest(env.ADMIN_TOKEN))+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+(remove||!env.ADMIN_TOKEN?0:43200);
const audit=(env,action,subject)=>env.DB.prepare('INSERT INTO admin_audit(action,subject,created_at) VALUES(?,?,?)').bind(action,String(subject||'').slice(0,100),Date.now()).run();
async function checkAdminTokenRate(request,env,tokenValue){
 const key=digest('admin73:'+(request.headers.get('CF-Connecting-IP')||'local')),now=Date.now();
 const attempt=await env.DB.prepare('SELECT count,expires_at FROM auth_attempts WHERE attempt_key=?').bind(key).first();
 if(attempt?.expires_at>now&&attempt.count>=6)fail('尝试过于频繁，请15分钟后再试',429);
 if(!env.ADMIN_TOKEN||!same(tokenValue,env.ADMIN_TOKEN)){
  await env.DB.prepare('INSERT INTO auth_attempts(attempt_key,count,expires_at) VALUES(?,1,?) ON CONFLICT(attempt_key) DO UPDATE SET count=CASE WHEN expires_at>? THEN count+1 ELSE 1 END,expires_at=?').bind(key,now+900000,now,now+900000).run();
  return false;
 }
 await env.DB.prepare('DELETE FROM auth_attempts WHERE attempt_key=?').bind(key).run();
 return true;
}
async function legacy(request,env){const internalToken=env.ADMIN_TOKEN||'__bound_admin_session__';const req={url:request.url,method:request.method,headers:{...Object.fromEntries(request.headers),authorization:'Bearer '+internalToken},async *[Symbol.asyncIterator](){yield Buffer.from(await request.arrayBuffer());}};let status=200,h={},body;await adminHandler(req,{writeHead(s,hs){status=s;h=hs;},end(b){body=b;}},{env,token:internalToken,clientIP:request.headers.get('CF-Connecting-IP')||'unknown',sharecodeQuery:''});return new Response(body,{status,headers:{...h,...headers}});}
async function source(env,id){const row=await env.DB.prepare('SELECT id,user_id,provider,payload,preferences,LENGTH(CAST(credentials AS BLOB)) AS credential_bytes FROM sources WHERE id=?').bind(String(id||'').slice(0,64)).first();if(!row)fail('数据源不存在',404);return row;}
function scoreInput(b){if(!Number.isInteger(b.score)||b.score<0||b.score>1010000)fail('分数须为0–1,010,000的整数');if(![null,'fullcombo','alljustice','alljusticecritical'].includes(b.full_combo??null)||![null,'fullchain','fullchain2'].includes(b.full_chain??null))fail('达成标记无效');if(b.full_combo==='alljustice'&&b.score<1000000)fail('AJ不能低于1,000,000分');if(b.full_combo==='alljusticecritical'&&b.score!==1010000)fail('AJC必须为1,010,000分');return {score:b.score,full_combo:b.score===1010000?'alljusticecritical':b.full_combo||null,full_chain:b.full_chain||null,updatedAt:Date.now()};}
function sampleIdentityKeys226(provider,friendCode,summaryMeta){
 const keys=[];
 const fc=String(friendCode||'').trim();
 if(provider==='fish'&&fc)keys.push('fish:'+fc.normalize('NFKC').toLowerCase());
 if((provider==='rinnet'||provider==='shironet'||provider==='munet')&&fc)keys.push(provider+':'+fc);
 if(/^\d{5,20}$/.test(fc))keys.push('fc:'+fc);
 let metaFc='';
 try{metaFc=String(JSON.parse(summaryMeta||'{}')?.player?.friend_code||'').trim();}catch{}
 if(/^\d{5,20}$/.test(metaFc)&&!keys.includes('fc:'+metaFc))keys.push('fc:'+metaFc);
 return keys;
}
function nonSampleReason108(r,sampleOwnersByKey=null){
 let meta={};
 try{meta=JSON.parse(r.summary_meta||'{}')||{};}catch{}
 const partial=Boolean(meta?.partial);
 const tag=r.source_tag||'cn_arcade';
 if(!r.source_id||r.provider==='manual')return {kind:'unjoinable',reason:r.provider==='manual'?'仅手工成绩，不可入池':'未绑定成绩数据源'};
 if(Number(r.sample_opted_out)===1)return {kind:'withdrawn',reason:'用户或管理员主动撤回'};
 if(r.provider==='csv')return {kind:'unjoinable',reason:'CSV 导入暂不纳入样本'};
 if(r.mode==='developer')return {kind:'unjoinable',reason:'开发者查分数据不完整'};
 if(tag!=='cn_arcade'&&!['json','rinnet','shironet','munet'].includes(r.provider))return {kind:'unjoinable',reason:`归属标签 (${tag}) 非国服街机`};
 if(Number(r.sample_eligible)===0||(partial&&r.provider!=='json'))return {kind:'unjoinable',reason:'部分残缺或禁止入池数据'};
 if(sampleOwnersByKey&&sampleOwnersByKey.size){
  const keys=sampleIdentityKeys226(r.provider,r.friend_code,r.summary_meta);
  for(const k of keys){
   const owner=sampleOwnersByKey.get(k);
   if(owner&&owner.userId!==r.user_id){
    const who=owner.username?('@'+owner.username):(owner.displayName||'其他账号');
    const candSynced=Number(r.synced_at)||0,ownerSynced=Number(owner.syncedAt)||0;
    if(candSynced<=ownerSynced){
     return {kind:'unjoinable',reason:`数据源已计入（同账号/好友码已由 ${who} 入池）`};
    }
    return {kind:'unjoinable',reason:`数据源冲突（与 ${who} 重复，仅保留单份有效样本）`};
   }
  }
 }
 const scoreCount=Number(meta?.scoreCount)||0;
 const ratingVal=Number(meta?.cnRating??meta?.mateRating??meta?.player?.rating??0);
 if(scoreCount>0&&Number.isFinite(ratingVal)&&ratingVal>0){
  return {kind:'unjoinable',reason:'数据源冲突或待刷新入池（已有有效成绩，请重新同步）'};
 }
 return {kind:'unjoinable',reason:'无 ≥950,000 分有效定数谱面'};
}
function computeNonSampleFromMemory108(users,rawSources,sampleRowsOrUserIds){
 const sampleUserIds=new Set();
 const sampleRows=Array.isArray(sampleRowsOrUserIds)?sampleRowsOrUserIds:[];
 if(sampleRowsOrUserIds instanceof Set){
  for(const uid of sampleRowsOrUserIds)sampleUserIds.add(uid);
 }else{
  for(const sr of sampleRows)if(sr?.user_id)sampleUserIds.add(sr.user_id);
 }
 const userById=new Map(users.map(u=>[u.id,u]));
 const exactById=new Map(rawSources.map(s=>[s.id,s]));
 const sampleOwnersByKey=new Map();
 for(const sr of sampleRows){
  const ownerSrc=sr?.source_id?exactById.get(sr.source_id):null;
  if(!ownerSrc)continue;
  const ownerUser=userById.get(sr.user_id);
  const info={userId:sr.user_id,username:ownerUser?.username||'',displayName:ownerUser?.display_name||'',provider:ownerSrc.provider||'',syncedAt:Number(ownerSrc.synced_at)||0};
  for(const k of sampleIdentityKeys226(ownerSrc.provider,ownerSrc.friend_code,ownerSrc.summary_meta)){
   if(!sampleOwnersByKey.has(k))sampleOwnersByKey.set(k,info);
  }
 }
 const bestByUser=new Map();
 for(const s of rawSources){
  const cur=bestByUser.get(s.user_id);
  const sIsManual=s.provider==='manual'?1:0;
  if(!cur){bestByUser.set(s.user_id,s);continue;}
  const cIsManual=cur.provider==='manual'?1:0;
  if(sIsManual!==cIsManual){if(sIsManual<cIsManual)bestByUser.set(s.user_id,s);continue;}
  const sPrio=Number(s.priority)||0,cPrio=Number(cur.priority)||0;
  if(sPrio!==cPrio){if(sPrio>cPrio)bestByUser.set(s.user_id,s);continue;}
  if((Number(s.synced_at)||0)>(Number(cur.synced_at)||0))bestByUser.set(s.user_id,s);
 }
 const candidates=[];
 for(const u of users){
  if(sampleUserIds.has(u.id))continue;
  const src=(u.active_source_id&&exactById.get(u.active_source_id))||bestByUser.get(u.id)||null;
  candidates.push({u,src,sortAt:Number(src?.synced_at??u.created_at)||0});
 }
 candidates.sort((a,b)=>(b.sortAt-a.sortAt)||String(a.u.id).localeCompare(String(b.u.id)));
 const unjoinable=[],withdrawn=[];
 for(const {u,src} of candidates){
  const item={user_id:u.id,username:u.username,display_name:u.display_name,created_at:u.created_at,source_id:src?.id||null,provider:src?.provider||null,mode:src?.mode||null,friend_code:src?.friend_code||null,source_tag:src?.source_tag||null,sample_eligible:src?.sample_eligible??null,sample_opted_out:src?.sample_opted_out??0,summary_meta:src?.summary_meta||null,synced_at:src?.synced_at||null};
  const info=nonSampleReason108(item,sampleOwnersByKey);
  const row={userId:u.id,username:u.username,displayName:u.display_name,sourceId:src?.id||null,provider:src?.provider||'none',syncedAt:src?.synced_at||u.created_at,reason:info.reason};
  if(info.kind==='withdrawn')withdrawn.push(row);else unjoinable.push(row);
 }
 return {unjoinable,withdrawn};
}
async function summarizeNonSampleUsers(env){
 const [usersRes,sourcesRes,samplesRes]=await Promise.all([
  env.DB.prepare('SELECT id,username,display_name,created_at,active_source_id FROM users').all().catch(()=>({results:[]})),
  env.DB.prepare("SELECT id,user_id,provider,mode,friend_code,source_tag,sample_eligible,COALESCE(sample_opted_out,0) AS sample_opted_out,summary_meta,CASE WHEN json_extract(preferences,'$.quickSyncPriority') THEN 1 ELSE 0 END AS priority,synced_at FROM sources").all().catch(()=>({results:[]})),
  env.DB.prepare('SELECT user_id,source_id FROM samples').all().catch(()=>({results:[]}))
 ]);
 return computeNonSampleFromMemory108(usersRes.results||[],sourcesRes.results||[],samplesRes.results||[]);
}
const adminSchemaReady107=new WeakSet();
const adminMetaClean142=new WeakMap();
const adminDatasetCache166=new WeakMap();
const adminOverviewCache=new WeakMap();
const adminLastSampleChartsTotal=new WeakMap();
const adminHealthAuditCache166=new WeakMap();
const ADMIN_DATASET_TTL166=45000;
const ADMIN_OVERVIEW_TTL=45000;
const ADMIN_HEALTH_TTL166=60000;
function invalidateAdminCaches166(env){
 if(!env?.DB)return;
 adminDatasetCache166.delete(env.DB);
 adminOverviewCache.delete(env.DB);
 adminHealthAuditCache166.delete(env.DB);
}
async function ensureLegacyAdminColumns(env){
 if(!env?.DB||adminSchemaReady107.has(env.DB))return;
 try{
  const cols=await env.DB.prepare('PRAGMA table_info(users)').all();
  const names=(cols.results||[]).map(c=>c.name);
  if(!names.includes('login_count'))await env.DB.prepare('ALTER TABLE users ADD COLUMN login_count INTEGER NOT NULL DEFAULT 0').run().catch(()=>{});
  if(!names.includes('last_login_at'))await env.DB.prepare('ALTER TABLE users ADD COLUMN last_login_at INTEGER').run().catch(()=>{});
  if(!names.includes('visit_count'))await env.DB.prepare('ALTER TABLE users ADD COLUMN visit_count INTEGER NOT NULL DEFAULT 0').run().catch(()=>{});
  if(!names.includes('preferences_json'))await env.DB.prepare("ALTER TABLE users ADD COLUMN preferences_json TEXT NOT NULL DEFAULT '{}'").run().catch(()=>{});
 }catch{
  await env.DB.prepare('ALTER TABLE users ADD COLUMN visit_count INTEGER NOT NULL DEFAULT 0').run().catch(()=>{});
  await env.DB.prepare("ALTER TABLE users ADD COLUMN preferences_json TEXT NOT NULL DEFAULT '{}'").run().catch(()=>{});
 }
 adminSchemaReady107.add(env.DB);
}
async function ensureAdminData107(env,ctx=null){
 if(!env?.DB)return;
 const prevClean=adminMetaClean142.get(env.DB);
 if(prevClean&&Date.now()-prevClean.at<600000)return;
 // Always stamp cooldown upfront so broken/partial payloads never stall admin requests.
 adminMetaClean142.set(env.DB,{at:Date.now()});
 const runPass=async(maxRows=5,budgetMs=1200)=>{
  const startedAt=Date.now();
  const pendingIds=((await env.DB.prepare("SELECT id FROM sources WHERE provider!='manual' AND (summary_meta IS NULL OR summary_meta='') ORDER BY synced_at DESC LIMIT ?").bind(maxRows).all().catch(()=>({results:[]}))).results||[]).map(r=>r.id);
  if(!pendingIds.length)return;
  const fresh=(await env.DB.prepare(`SELECT id,provider,mode,friend_code,payload,preferences,summary_meta FROM sources WHERE id IN (${pendingIds.map(()=>'?').join(',')})`).bind(...pendingIds).all().catch(()=>({results:[]}))).results||[];
  for(const row of fresh){
   if(Date.now()-startedAt>budgetMs)break;
   try{
    const prevMeta=(()=>{try{return row.summary_meta?JSON.parse(row.summary_meta):null;}catch{return null;}})();
    const p=JSON.parse(row.payload||'{}'),pref=JSON.parse(row.preferences||'{}');
    let mateRating=null,cnRating=null;
    if(row.provider==='json'){
     mateRating=await computeMateB50Rating107(p.scores||[],pref,env);
    }else if(row.provider==='lxns'||row.provider==='fish'||row.provider==='direct'){
     cnRating=await computeCnOfficialB50Rating107(p.scores||[],pref,env);
    }
    const effectiveRating=row.provider==='json'
     ?(mateRating??p.player?.rating??prevMeta?.player?.rating??null)
     :(row.provider==='lxns'||row.provider==='fish'||row.provider==='direct')
      ?(cnRating??p.player?.rating??prevMeta?.player?.rating??null)
      :(p.player?.rating??prevMeta?.player?.rating??null);
    const nextMeta={
     ...(prevMeta||{}),
     player:{name:p.player?.name||prevMeta?.player?.name||null,rating:effectiveRating,rating_possession:p.player?.rating_possession||prevMeta?.player?.rating_possession||'none',friend_code:p.player?.friend_code||row.friend_code||null,level:p.player?.level??null,reborn_count:p.player?.reborn_count??null,trophy:p.player?.trophy||null,characterId:p.player?.character?.id??p.player?.character_id??null},
     mateRating:row.provider==='json'?(mateRating??effectiveRating??null):(prevMeta?.mateRating??null),
     cnRating:(row.provider==='lxns'||row.provider==='fish'||row.provider==='direct')?(cnRating??null):(prevMeta?.cnRating??null),
     ...(row.provider==='json'?{mateRatingChecked:true}:{}),
     ...(row.provider==='lxns'||row.provider==='fish'||row.provider==='direct'?{cnRatingChecked:true}:{}),
     scoreCount:Array.isArray(p.scores)?p.scores.length:(prevMeta?.scoreCount||0),
     partial:!!p.partial,
     readAt:p.meta?.readAt||prevMeta?.readAt||null,
     jsonCatalog:p.jsonCatalog||p.meta?.jsonCatalog||prevMeta?.jsonCatalog||null
    };
    await env.DB.prepare('UPDATE sources SET summary_meta=? WHERE id=?').bind(JSON.stringify(nextMeta),row.id).run();
   }catch{}
  }
 };
 if(typeof ctx?.waitUntil==='function'){ctx.waitUntil(runPass(10,3000).catch(()=>{}));}
 else{await runPass(5,1200);}
}
function ratingBandInfo107(rating){
 const r=Number(rating);
 if(!Number.isFinite(r)||r<=0)return {band:'unrated',label:'未定级',min:-1};
 const floor10=Math.floor((r+1e-9)*10)/10;
 const key=floor10.toFixed(1);
 return {band:key,label:`${key}0 ~ ${key}9`,min:floor10};
}
function normalizeAdminBoard115(val){
 const s=String(val||'').trim().toLowerCase();
 if(['rainbow','platina','gold','silver'].includes(s))return s;
 if(s==='platinum')return 'platina';
 return 'none';
}
async function buildAdminUsersDataset107(env,ctx=null,forceFresh=false){
 const db=env?.DB;
 if(db&&!forceFresh){
  const hit=adminDatasetCache166.get(db);
  if(hit){
   if(hit.promise)return hit.promise;
   if(hit.expires>Date.now())return hit.data;
  }
 }
 const buildTask=(async()=>{
  await ensureAdminData107(env,ctx);
  const queryUsers=()=>env.DB.prepare("SELECT id,username,display_name,created_at,qq,COALESCE(login_count,0) AS login_count,COALESCE(visit_count,0) AS visit_count,last_login_at,last_visit_at,active_source_id,json_extract(preferences_json,'$.leaderboard') AS lb_json FROM users").all();
  const [usersRes,sourcesRes,samplesRes,anonWishRes,anonCommentRes]=await Promise.all([
   withD1Retry(async()=>{
    try{return await queryUsers();}
    catch(err){if(/no such column/i.test(String(err?.message||''))){await ensureLegacyAdminColumns(env);return await queryUsers();}throw err;}
   }),
   withD1Retry(()=>env.DB.prepare("SELECT id,user_id,provider,mode,friend_code,summary_meta,source_tag,sample_eligible,COALESCE(sample_opted_out,0) AS sample_opted_out,CASE WHEN json_extract(preferences,'$.quickSyncPriority') THEN 1 ELSE 0 END AS priority,json_extract(preferences,'$.displayName') AS pref_display_name,json_extract(preferences,'$.board') AS pref_board,synced_at,bound_at FROM sources").all()),
   withD1Retry(()=>env.DB.prepare('SELECT user_id,source_id,rating FROM samples').all()).catch(()=>({results:[]})),
   env.DB.prepare("SELECT user_id,COUNT(*) AS n FROM feedbacks WHERE is_anonymous=1 AND COALESCE(kind,'wish')='wish' AND user_id IS NOT NULL GROUP BY user_id").all().catch(()=>({results:[]})),
   env.DB.prepare('SELECT user_id,COUNT(*) AS n FROM feedback_comments WHERE is_anonymous=1 AND user_id IS NOT NULL GROUP BY user_id').all().catch(()=>({results:[]}))
  ]);
 const rawSources=sourcesRes.results||[];
 const sampleBySource=new Map(),sampleByUser=new Map(),sampleUserIds=new Set();
 for(const s of samplesRes.results||[]){
  if(s.user_id)sampleUserIds.add(s.user_id);
  if(s.source_id&&Number.isFinite(Number(s.rating)))sampleBySource.set(s.source_id,Number(s.rating));
  if(s.user_id&&Number.isFinite(Number(s.rating)))sampleByUser.set(s.user_id,Number(s.rating));
 }
 const anonWishByUser=new Map((anonWishRes.results||[]).map(r=>[r.user_id,Number(r.n)||0]));
 const anonCommentByUser=new Map((anonCommentRes.results||[]).map(r=>[r.user_id,Number(r.n)||0]));
 const nonSample=computeNonSampleFromMemory108(usersRes.results||[],rawSources,samplesRes.results||[]);
 const withdrawnUserIds=new Set((nonSample.withdrawn||[]).map(x=>x.userId));
 const sourcesByUser=new Map();
 for(const s of rawSources){
  if(s.provider==='manual')continue;
  let meta={};
  try{meta=JSON.parse(s.summary_meta||'{}');}catch{}
  const isPrivCard=s.provider==='rinnet'||s.provider==='shironet'||s.provider==='munet';
  let rating=(s.provider==='json'||isPrivCard)?(meta.mateRating??meta.player?.rating??null):(meta.cnRating??meta.player?.rating??sampleBySource.get(s.id)??null);
  if(rating!=null)rating=Number(rating);
  if(!Number.isFinite(rating)||rating<=0)rating=null;
  const fitted=sampleBySource.get(s.id)??meta.fittedRating??null;
  const board=normalizeAdminBoard115(s.pref_board||meta.player?.rating_possession);
  const enriched={
   id:s.id,
   user_id:s.user_id,
   provider:s.provider,
   mode:s.mode,
   friend_code:s.friend_code,
   synced_at:Number(s.synced_at)||0,
   bound_at:s.bound_at!=null?Number(s.bound_at):null,
   priority:Number(s.priority)||0,
   playerName:s.pref_display_name||meta.player?.name||null,
   scoreCount:Number(meta.scoreCount)||0,
   board,
   level:meta.player?.level??null,
   rating,
   fittedRating:(fitted!=null&&Number.isFinite(Number(fitted))&&Number(fitted)>0)?Number(fitted):null,
   ratingScopeLabel:(s.provider==='json'||isPrivCard)?'MATE B50':'国服 B50'
  };
  if(!sourcesByUser.has(s.user_id))sourcesByUser.set(s.user_id,[]);
  sourcesByUser.get(s.user_id).push(enriched);
 }
 const now=Date.now();
 const providerCounts={all:0,lxns:0,fish:0,direct:0,private_card:0,rinnet:0,shironet:0,munet:0,json:0,csv:0,unbound:0};
 const privacyCounts={all:0,public:0,anonymous:0,off:0,hideLevel:0};
 const boardCounts={all:0,rainbow:0,platina:0,gold:0,silver:0,none:0};
 const sampleStatusCounts={all:0,enrolled:0,withdrawn:0,unjoinable:0};
 let totalVisits=0,visitedToday=0,visited7d=0;
 const allUsers=[];
 for(const u of usersRes.results||[]){
  const list=sourcesByUser.get(u.id)||[];
  list.sort((a,b)=>(a.id===u.active_source_id?-1:b.id===u.active_source_id?1:0)||(b.priority-a.priority)||(b.synced_at-a.synced_at));
  const providers=[...new Set(list.map(x=>x.provider))];
  const lbParsed=(()=>{if(!u.lb_json)return {};try{return {leaderboard:typeof u.lb_json==='string'?JSON.parse(u.lb_json):u.lb_json};}catch{return {};}})();
  const privacy=adminLeaderboardPrivacy115(lbParsed);
  const board=list[0]?.board||'none';
  const sampleStatus=sampleUserIds.has(u.id)?'enrolled':withdrawnUserIds.has(u.id)?'withdrawn':'unjoinable';
  providerCounts.all++;
  if(!list.length)providerCounts.unbound++;
  if(providers.some(p=>p==='rinnet'||p==='shironet'||p==='munet'))providerCounts.private_card++;
  for(const p of providers)if(Object.hasOwn(providerCounts,p))providerCounts[p]++;
  privacyCounts.all++;
  if(privacy.mode==='anonymous')privacyCounts.anonymous++;
  else if(privacy.mode==='off')privacyCounts.off++;
  else privacyCounts.public++;
  if(privacy.hideLevel)privacyCounts.hideLevel++;
  boardCounts.all++;
  if(Object.hasOwn(boardCounts,board))boardCounts[board]++;
  sampleStatusCounts.all++;
  sampleStatusCounts[sampleStatus]++;
  const vc=Math.max(Number(u.visit_count)||0,Number(u.login_count)||0,u.last_visit_at?1:0);
  totalVisits+=vc;
  if(u.last_visit_at&&u.last_visit_at>=now-86400000)visitedToday++;
  if(u.last_visit_at&&u.last_visit_at>=now-7*86400000)visited7d++;
  const syncTimes=list.filter(s=>s.synced_at>0).map(s=>s.synced_at);
  const boundTimes=list.filter(s=>s.bound_at!=null).map(s=>s.bound_at);
  const {lb_json:_omitLb,preferences_json:_omitPref,...safeUser}=u;
  allUsers.push({
   ...safeUser,
   visit_count:vc,
   source_count:list.length,
   bound_source_count:list.length,
   last_sync:syncTimes.length?Math.max(...syncTimes):null,
   last_bound:boundTimes.length?Math.max(...boundTimes):null,
   providers,
   sourcesList:list,
   board,
   sampleStatus,
   leaderboardPrivacy:privacy,
   anonWishCount:anonWishByUser.get(u.id)||0,
   anonCommentCount:anonCommentByUser.get(u.id)||0,
   fallbackSampleRating:sampleByUser.get(u.id)??null
  });
  }
  return {allUsers,providerCounts,privacyCounts,boardCounts,sampleStatusCounts,visitSummary:{totalVisits,visitedToday,visited7d},nonSample,totalSourcesCount:rawSources.length,samplesCount:sampleUserIds.size};
 })();
 if(db){
  adminDatasetCache166.set(db,{promise:buildTask,expires:0,data:null});
  try{
   const data=await buildTask;
   adminDatasetCache166.set(db,{promise:null,expires:Date.now()+ADMIN_DATASET_TTL166,data});
   return data;
  }catch(err){
   adminDatasetCache166.delete(db);
   throw err;
  }
 }
 return buildTask;
}
async function buildAdminOverviewData(env,ctx=null,{forceFresh=false,devSite=false,activityEconomy=false}={}){
 const db=env?.DB;
 if(db&&!forceFresh){
  const hit=adminOverviewCache.get(db);
  if(hit){
   if(hit.promise)return hit.promise;
   if(hit.expires>Date.now())return hit.data;
  }
 }
 const task=(async()=>{
  const now=Date.now(),dayAgo=now-86400000,weekAgo=now-7*86400000;
  const warnings=[];
  if(typeof ctx?.waitUntil==='function')ensureAdminData107(env,ctx).catch(()=>{});
  const queryUserAgg=()=>env.DB.prepare(
   "SELECT COUNT(*) AS users,"
   +"COALESCE(SUM(MAX(COALESCE(visit_count,0),COALESCE(login_count,0),CASE WHEN last_visit_at IS NOT NULL THEN 1 ELSE 0 END)),0) AS total_visits,"
   +"COALESCE(SUM(CASE WHEN last_visit_at>=? THEN 1 ELSE 0 END),0) AS visited_today,"
   +"COALESCE(SUM(CASE WHEN last_visit_at>=? THEN 1 ELSE 0 END),0) AS visited_7d,"
   +"COALESCE(SUM(CASE WHEN json_extract(preferences_json,'$.leaderboard.mode')='anonymous' THEN 1 ELSE 0 END),0) AS anonymous_users,"
   +"COALESCE(SUM(CASE WHEN json_extract(preferences_json,'$.leaderboard.mode')='off' THEN 1 ELSE 0 END),0) AS opted_out_users,"
   +"COALESCE(SUM(CASE WHEN json_extract(preferences_json,'$.leaderboard.hideLevel')=1 THEN 1 ELSE 0 END),0) AS hide_level_users "
   +"FROM users"
  ).bind(dayAgo,weekAgo).first();

  const [userAgg,sourceAgg,boardRows,sampleAgg,countsRow,chartTotal,mpRoomsData,pendingChallengeRow]=await Promise.all([
   withD1Retry(async()=>{
    try{return await queryUserAgg();}
    catch(err){
     if(/no such column/i.test(String(err?.message||''))){await ensureLegacyAdminColumns(env);return await queryUserAgg();}
     throw err;
    }
   }).catch(err=>{warnings.push('用户统计降级');console.error('[admin-overview:users]',err?.message||err);return null;}),
   withD1Retry(()=>env.DB.prepare(
    "SELECT COUNT(*) AS total_sources,"
    +"COUNT(DISTINCT CASE WHEN provider='lxns' THEN user_id END) AS lxns_users,"
    +"COUNT(DISTINCT CASE WHEN provider='fish' THEN user_id END) AS fish_users,"
    +"COUNT(DISTINCT CASE WHEN provider='direct' THEN user_id END) AS direct_users,"
    +"COUNT(DISTINCT CASE WHEN provider IN ('rinnet','shironet','munet') THEN user_id END) AS private_card_users,"
    +"COUNT(DISTINCT CASE WHEN provider='rinnet' THEN user_id END) AS rinnet_users,"
    +"COUNT(DISTINCT CASE WHEN provider='shironet' THEN user_id END) AS shironet_users,"
    +"COUNT(DISTINCT CASE WHEN provider='munet' THEN user_id END) AS munet_users,"
    +"COUNT(DISTINCT CASE WHEN provider='json' THEN user_id END) AS json_users,"
    +"COUNT(DISTINCT CASE WHEN provider='csv' THEN user_id END) AS csv_users,"
    +"COUNT(DISTINCT CASE WHEN provider!='manual' THEN user_id END) AS bound_users "
    +"FROM sources"
   ).first()).catch(err=>{warnings.push('数据源统计降级');console.error('[admin-overview:sources]',err?.message||err);return null;}),
   withD1Retry(()=>env.DB.prepare(
    "SELECT board,COUNT(*) AS n FROM ("
    +"SELECT LOWER(COALESCE(NULLIF(json_extract(s.preferences,'$.board'),''),json_extract(s.summary_meta,'$.player.rating_possession'),'none')) AS board "
    +"FROM users u JOIN sources s ON s.id=u.active_source_id AND s.provider!='manual' "
    +"UNION ALL "
    +"SELECT LOWER(COALESCE(NULLIF(json_extract(s.preferences,'$.board'),''),json_extract(s.summary_meta,'$.player.rating_possession'),'none')) AS board "
    +"FROM users u JOIN sources s ON s.id=(SELECT s2.id FROM sources s2 WHERE s2.user_id=u.id AND s2.provider!='manual' ORDER BY s2.synced_at DESC LIMIT 1) "
    +"WHERE u.active_source_id IS NULL"
    +") GROUP BY board"
   ).all()).catch(err=>{warnings.push('底板统计降级');console.error('[admin-overview:boards]',err?.message||err);return {results:[]};}),
   withD1Retry(()=>env.DB.prepare(
    "SELECT "
    +"COALESCE(SUM(CASE WHEN s.user_id IS NOT NULL THEN 1 ELSE 0 END),0) AS enrolled,"
    +"COALESCE(SUM(CASE WHEN s.user_id IS NULL AND EXISTS(SELECT 1 FROM sources src WHERE src.user_id=u.id AND COALESCE(src.sample_opted_out,0)=1 AND src.provider!='manual') THEN 1 ELSE 0 END),0) AS withdrawn "
    +"FROM users u LEFT JOIN (SELECT DISTINCT user_id FROM samples) s ON s.user_id=u.id"
   ).first()).catch(err=>{warnings.push('样本池统计降级');console.error('[admin-overview:samples]',err?.message||err);return null;}),
   withD1Retry(()=>env.DB.prepare(
    "SELECT (SELECT COUNT(*) FROM feedbacks WHERE COALESCE(kind,'wish')='wish') AS wishes,"
    +"(SELECT COUNT(*) FROM feedback_comments c JOIN feedbacks f ON f.id=c.feedback_id WHERE COALESCE(f.kind,'wish')='wish') AS wish_comments,"
    +"(SELECT COUNT(*) FROM feedbacks WHERE kind='announcement') AS announcements"
   ).first()).catch(err=>{warnings.push('许愿与公告统计降级');console.error('[admin-overview:feedbacks]',err?.message||err);return null;}),
   withD1Retry(()=>sampleChartCounts99(env)).then(res=>{
    const total=Number(res?.total)||0;
    if(db)adminLastSampleChartsTotal.set(db,total);
    return total;
   }).catch(async err=>{
    console.error('[admin-overview:sample-charts]',err?.message||err);
    const cached=db?adminLastSampleChartsTotal.get(db):undefined;
    if(cached!=null){warnings.push('样本谱面总数使用缓存值');return cached;}
    try{
     const direct=await env.DB.prepare('SELECT COUNT(*) AS n FROM sample_charts').first();
     const total=Number(direct?.n)||0;
     if(db)adminLastSampleChartsTotal.set(db,total);
     return total;
    }catch{
     warnings.push('样本谱面总数暂不可用');
     return 0;
    }
   }),
   summarizeAdminMpRooms194(env).catch(()=>({summary:{totalRooms:0,publicRooms:0,privateRooms:0,playingRooms:0,lobbyRooms:0,finishedRooms:0,totalPlayers:0,onlinePlayers:0,publicPlayers:0,privatePlayers:0,updatedAt:now},rooms:[]})),
   activityEconomy
    ?env.DB.prepare("SELECT COUNT(*) AS n FROM dev_challenge_submissions WHERE status='pending'").first().catch(()=>({n:0}))
    :Promise.resolve({n:0})
  ]);

  const totalUsers=Number(userAgg?.users)||0;
  const boundUsers=Number(sourceAgg?.bound_users)||0;
  const providerCounts={
   all:totalUsers,
   lxns:Number(sourceAgg?.lxns_users)||0,
   fish:Number(sourceAgg?.fish_users)||0,
   direct:Number(sourceAgg?.direct_users)||0,
   private_card:Number(sourceAgg?.private_card_users)||0,
   rinnet:Number(sourceAgg?.rinnet_users)||0,
   shironet:Number(sourceAgg?.shironet_users)||0,
   munet:Number(sourceAgg?.munet_users)||0,
   json:Number(sourceAgg?.json_users)||0,
   csv:Number(sourceAgg?.csv_users)||0,
   unbound:Math.max(0,totalUsers-boundUsers)
  };
  const anonCnt=Number(userAgg?.anonymous_users)||0,offCnt=Number(userAgg?.opted_out_users)||0,hideLvCnt=Number(userAgg?.hide_level_users)||0;
  const privacyCounts={all:totalUsers,public:Math.max(0,totalUsers-anonCnt-offCnt),anonymous:anonCnt,off:offCnt,hideLevel:hideLvCnt};
  const boardCounts={all:totalUsers,rainbow:0,platina:0,gold:0,silver:0,none:0};
  let countedBoards=0;
  for(const row of (boardRows?.results||[])){
   const k=normalizeAdminBoard115(row.board);
   const n=Number(row.n)||0;
   boardCounts[k]=(boardCounts[k]||0)+n;
   countedBoards+=n;
  }
  if(totalUsers>countedBoards)boardCounts.none+=(totalUsers-countedBoards);
  const enrolledSamples=Number(sampleAgg?.enrolled)||0;
  const withdrawnSamples=Number(sampleAgg?.withdrawn)||0;
  const unjoinableSamples=Math.max(0,totalUsers-enrolledSamples-withdrawnSamples);
  const sampleStatusCounts={all:totalUsers,enrolled:enrolledSamples,withdrawn:withdrawnSamples,unjoinable:unjoinableSamples};
  const visitSummary={
   totalVisits:Number(userAgg?.total_visits)||0,
   visitedToday:Number(userAgg?.visited_today)||0,
   visited7d:Number(userAgg?.visited_7d)||0
  };
  const mpSum=mpRoomsData.summary;
  const stats={
   users:totalUsers,
   total_visits:visitSummary.totalVisits,
   visited_today:visitSummary.visitedToday,
   visited_7d:visitSummary.visited7d,
   sources:Number(sourceAgg?.total_sources)||0,
   lxns_users:providerCounts.lxns,
   fish_users:providerCounts.fish,
   direct_users:providerCounts.direct,
   private_card_users:providerCounts.private_card,
   rinnet_users:providerCounts.rinnet,
   shironet_users:providerCounts.shironet,
   munet_users:providerCounts.munet,
   json_users:providerCounts.json,
   samples:enrolledSamples,
   unjoinable_samples:unjoinableSamples,
   withdrawn_samples:withdrawnSamples,
   sample_charts:Number(chartTotal)||0,
   feedbacks:Number(countsRow?.wishes)||0,
   feedback_comments:Number(countsRow?.wish_comments)||0,
   announcements:Number(countsRow?.announcements)||0,
   anonymous_users:anonCnt,
   opted_out_users:offCnt,
   hide_level_users:hideLvCnt,
   rainbow_users:boardCounts.rainbow,
   platina_users:boardCounts.platina,
   gold_users:boardCounts.gold,
   silver_users:boardCounts.silver,
   mp_rooms_total:mpSum.totalRooms,
   mp_rooms_public:mpSum.publicRooms,
   mp_rooms_private:mpSum.privateRooms,
   mp_rooms_playing:mpSum.playingRooms,
   mp_rooms_lobby:mpSum.lobbyRooms,
   mp_rooms_finished:mpSum.finishedRooms,
   mp_players_total:mpSum.totalPlayers,
   mp_players_online:mpSum.onlinePlayers,
   pending_challenge_reviews:Number(pendingChallengeRow?.n)||0
  };
  return {
   stats,
   mpRooms:{summary:mpSum,preview:mpRoomsData.rooms.slice(0,6)},
   providerCounts,
   privacyCounts,
   boardCounts,
   sampleStatusCounts,
   visitSummary,
   warnings,
   cachedAt:now,
   version:env.BUILD_VERSION||adminBuildVersion115(),
   site:String(env.PUBLIC_ORIGIN||'https://deepchuni.xyz').replace(/\/$/,''),
   database:devSite?'deepchuni-dev-db':'deepchuni-v71',
   backup:'/api/admin/export'
  };
 })();
 if(db){
  adminOverviewCache.set(db,{promise:task,expires:0,data:null});
  try{
   const data=await task;
   const ttl=data.warnings?.length?5000:ADMIN_OVERVIEW_TTL;
   adminOverviewCache.set(db,{promise:null,expires:Date.now()+ttl,data});
   return data;
  }catch(err){
   adminOverviewCache.delete(db);
   throw err;
  }
 }
 return task;
}
const MP_ADMIN_ONLINE_MS194=60000;
const MP_ADMIN_MODE_LABELS194={draw:'你画我猜',chartle_race:'看谱面猜歌',lens_race:'曲绘抢答赛',letters_race:'开字母竞速',clue_rush:'线索连环抢答'};
const MP_ADMIN_POOL_LABELS194={hot14:'热门高难 (≥14.0)',cn:'国服全曲库',jp:'日服 MATE 全曲',orig:'原创曲 ORIGINAL',touhou:'东方 Project',nico:'niconico / V家'};
async function summarizeAdminMpRooms194(env){
 const now=Date.now();
 const emptySummary={totalRooms:0,publicRooms:0,privateRooms:0,playingRooms:0,lobbyRooms:0,finishedRooms:0,totalPlayers:0,onlinePlayers:0,publicPlayers:0,privatePlayers:0,updatedAt:now};
 if(!env?.DB)return {summary:emptySummary,rooms:[]};
 let rows=[];
 try{
  const res=await env.DB.prepare("SELECT qq_id,spec,expires_at FROM qq_bot_contexts149 WHERE qq_id >= 'mproom189:' AND qq_id < 'mproom189;' AND expires_at > ? ORDER BY expires_at DESC LIMIT 120").bind(now).all();
  rows=res?.results||[];
 }catch{rows=[];}
 const rooms=[];
 let publicRooms=0,privateRooms=0,playingRooms=0,lobbyRooms=0,finishedRooms=0,totalPlayers=0,onlinePlayers=0,publicPlayers=0,privatePlayers=0;
 for(const row of rows){
  let room;
  try{room=JSON.parse(row.spec||'');}catch{continue;}
  if(!room||!Array.isArray(room.players)||!room.players.length)continue;
  const isPublic=Boolean(room.isPublic);
  const status=String(room.status||'lobby');
  const mode=String(room.mode||'draw');
  const pool=String(room.pool||'hot14');
  const rounds=Math.max(1,Number(room.rounds)||1);
  const round=room.round&&typeof room.round==='object'?room.round:null;
  const roundNo=status==='lobby'?0:Math.min(rounds,Math.max(1,Number(round?.no||(Number(room.roundIdx||0)+1))));
  const players=room.players.map(p=>{
   const last=Number(p?.lastSeenAt||p?.connectedAt||room.updatedAt||0);
   const online=last>0&&(now-last)<MP_ADMIN_ONLINE_MS194;
   return {name:String(p?.name||'玩家'),score:Number(p?.score)||0,online,isHost:p?.id===room.hostId};
  });
  const playerCount=players.length;
  const onlineCount=players.filter(p=>p.online).length;
  const host=players.find(p=>p.isHost)||players[0];
  const drawer=round?.drawerId?(room.players.find(p=>p.id===round.drawerId)||null):null;
  const solvedCount=Array.isArray(round?.solved)?round.solved.length:0;
  const stage=Number(round?.stage)||0;
  let statusLabel='大厅准备中';
  let progressText=`等待房主开局（0/${rounds} 轮）`;
  let progressPct=0;
  let remainingSec=null;
  const endsTs=Number(round?.sprintEndsAt||round?.playEndsAt||round?.stageEndsAt||round?.pickEndsAt||round?.endsAt||round?.revealEndsAt||0);
  if(endsTs>0&&['picking','playing','reveal'].includes(status)){
   remainingSec=Math.max(0,Math.ceil((endsTs-now)/1000));
  }
  if(status==='lobby'){
   lobbyRooms++;
  }else if(status==='finished'){
   finishedRooms++;
   statusLabel='已完赛';
   progressText=`已完成 ${rounds}/${rounds} 轮 · 领奖台结算`;
   progressPct=100;
  }else{
   playingRooms++;
   progressPct=Math.max(5,Math.min(99,Math.round(((roundNo-0.5)/rounds)*100)));
   if(status==='picking'){
    statusLabel='画手选曲';
    progressText=`第 ${roundNo}/${rounds} 轮 · ${String(drawer?.name||'画手')} 挑题中`;
   }else if(status==='reveal'){
    statusLabel='答案揭晓';
    progressText=`第 ${roundNo}/${rounds} 轮 · 揭晓答案（${solvedCount} 人命中）`;
    progressPct=Math.max(10,Math.min(99,Math.round((roundNo/rounds)*100)));
   }else if(mode==='draw'){
    const guessers=Math.max(0,playerCount-1);
    statusLabel='作画抢答';
    progressText=`第 ${roundNo}/${rounds} 轮 · ${String(drawer?.name||'画手')} 作画中（${solvedCount}/${guessers} 已猜中）`;
   }else if(mode==='letters_race'){
    const songs=Array.isArray(round?.songs)?round.songs:[];
    const solvedSongs=songs.filter(s=>s?.solved).length;
    const openedCnt=new Set(songs.flatMap(s=>Array.isArray(s?.openChars)?s.openChars:[])).size;
    statusLabel='开字母中';
    progressText=`第 ${roundNo}/${rounds} 轮 · 已解出 ${solvedSongs}/${songs.length||3} 首（已开 ${openedCnt} 字）`;
   }else{
    statusLabel=round?.sprintEndsAt?'冲刺倒计时':'抢答进行中';
    progressText=`第 ${roundNo}/${rounds} 轮 · 第 ${stage||1}/5 阶段${round?.sprintEndsAt?' · 冲刺中':''}（${solvedCount}/${playerCount} 已猜中）`;
   }
  }
  if(isPublic){publicRooms++;publicPlayers+=playerCount;}
  else{privateRooms++;privatePlayers+=playerCount;}
  totalPlayers+=playerCount;
  onlinePlayers+=onlineCount;
  const clueSec=room.clueSec!=null&&Number.isFinite(Number(room.clueSec))?Number(room.clueSec):(mode==='clue_rush'?10:12);
  const sprintSec=room.sprintSec!=null&&Number.isFinite(Number(room.sprintSec))?Number(room.sprintSec):12;
  const revealSec=room.revealSec!=null&&Number.isFinite(Number(room.revealSec))?Number(room.revealSec):8;
  rooms.push({
   code:String(room.code||String(row.qq_id||'').replace(/^mproom189:/,'')),
   name:String(room.name||`${host?.name||'房主'}的房间`),
   isPublic,
   mode,
   modeLabel:MP_ADMIN_MODE_LABELS194[mode]||mode,
   pool,
   poolLabel:MP_ADMIN_POOL_LABELS194[pool]||pool,
   status,
   statusLabel,
   progressText,
   progressPct,
   roundNo,
   rounds,
   stage,
   solvedCount,
   clueSec,
   sprintSec,
   revealSec,
   turnSec:Number(room.turnSec)||90,
   playerCount,
   onlineCount,
   maxPlayers:12,
   hostName:String(host?.name||'房主'),
   players,
   remainingSec,
   createdAt:Number(room.createdAt)||0,
   updatedAt:Number(room.updatedAt)||0,
   expiresAt:Number(row.expires_at)||0
  });
 }
 const statusRank=s=>['picking','playing','reveal'].includes(s)?0:(s==='lobby'?1:2);
 rooms.sort((a,b)=>(statusRank(a.status)-statusRank(b.status))||(b.updatedAt-a.updatedAt)||String(a.code).localeCompare(String(b.code)));
 return {
  summary:{totalRooms:rooms.length,publicRooms,privateRooms,playingRooms,lobbyRooms,finishedRooms,totalPlayers,onlinePlayers,publicPlayers,privatePlayers,updatedAt:now},
  rooms
 };
}
export async function adminConsole(request,env,ctx=null){
 const url=new URL(request.url),path=url.pathname,method=request.method;if(path!=='/admin'&&!path.startsWith('/admin/')&&!path.startsWith('/api/admin/'))return null;
 try{
  const devSite=String(env.DEV_SITE||'')==='1';
  const activityEconomy=isActivityEconomyEnabled(env);
  if(!activityEconomy&&/^\/api\/admin\/console\/(?:challenges|collectibles|shop|currency)(?:\/|$)/.test(path))
   return json({error:'接口不存在',status:404,code:'NOT_FOUND'},404);
  if(!['GET','HEAD','OPTIONS'].includes(method)&&(request.headers.get('Origin')!==url.origin||request.headers.get('Sec-Fetch-Site')==='cross-site'))fail('请从本站后台提交操作',403);
  if(path==='/admin/assets/style.css')return new Response(ADMIN_CSS,{headers:{...assetCacheHeaders(url.searchParams.has('v')),'Content-Type':'text/css; charset=utf-8'}});
  if(path==='/admin/assets/app.js')return new Response(ADMIN_JS,{headers:{...assetCacheHeaders(url.searchParams.has('v')),'Content-Type':'text/javascript; charset=utf-8'}});
  if(path==='/admin'&&method==='GET'){
   if(url.searchParams.has('token')){const ok=await checkAdminTokenRate(request,env,url.searchParams.get('token'));if(ok)await runDeferred(ctx,audit(env,'admin.login','query'));return new Response(null,{status:303,headers:{...headers,Location:'/admin',...(ok?{'Set-Cookie':cookie(env)}:{})}});}
   return new Response(ADMIN_HTML,{headers:{...headers,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data: blob:; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"}});
  }
  if(path==='/api/admin/console/login'&&method==='POST'){
   if(!env.ADMIN_TOKEN)fail('管理密钥尚未配置',503);const b=await input(request);
   if(!(await checkAdminTokenRate(request,env,b.token)))fail('管理令牌不正确',401);
   await runDeferred(ctx,audit(env,'admin.login','console'));
   return Response.json({ok:true,session:buildAdminSessionPayload(env,{devSite,activityEconomy,byAccount:false,player:null})},{headers:{...headers,'Set-Cookie':cookie(env)}});
  }
  if(path==='/api/admin/console/account-login'&&method==='POST'){
   const b=await input(request),admins=listBoundAdmins(env);if(!admins.length)fail('管理账号尚未配置',503);
   const targetName=String(b.username||'').trim().toLowerCase(),matchedAdmin=admins.find(a=>a.username===targetName);
   if(!matchedAdmin)fail('该账号没有管理员权限',403);
   const login=await playerApp.fetch(new Request(new URL('/api/auth/login',request.url),{method:'POST',headers:{Origin:url.origin,'Content-Type':'application/json','CF-Connecting-IP':request.headers.get('CF-Connecting-IP')||'admin-preview'},body:JSON.stringify({username:b.username,password:b.password})}),env);
   if(!login.ok)return login;const result=await login.json();if(!isBoundAdmin(result.user,env))fail('管理账号绑定已失效，请联系站点运营者',403);
   await runDeferred(ctx,audit(env,'admin.account_login',result.user.id));
   return Response.json({ok:true,session:buildAdminSessionPayload(env,{devSite,activityEconomy,byAccount:true,player:result.user})},{headers:{...headers,'Set-Cookie':login.headers.get('Set-Cookie')}});
  }
  const player=await accountIdentity(request,env),byAccount=isBoundAdmin(player,env),byToken=authenticated(request,env);
  if(!byAccount&&!byToken)fail(player?'该账号没有管理员权限':'请先登录管理后台',player?403:401);
  if(path==='/api/admin/console/session'){
   return json(buildAdminSessionPayload(env,{devSite,activityEconomy,byAccount,player}));
  }
  if(path==='/api/admin/console/logout'&&method==='POST'){
   if(byAccount){const token=request.headers.get('Cookie')?.match(/(?:^|;\s*)chuni_session=([a-f0-9]{64})/)?.[1];await env.DB.prepare('DELETE FROM sessions WHERE token_hash=?').bind(digest(token)).run();}
   return Response.json({ok:true},{headers:{...headers,'Set-Cookie':cookie(env,true)}});
  }
  if(path.startsWith('/api/admin/console/social')){const response=await socialAdminAPI100(request,env,ctx);if(response?.ok&&!['GET','HEAD'].includes(method))await audit(env,'social.'+method.toLowerCase(),path.split('/').slice(-2).join('/'));return response;}
  if(path==='/api/admin/console/challenges'||path.startsWith('/api/admin/console/challenges/')){const response=await challengesAdminAPI(request,env,ctx,byAccount?player:{username:'admin'});if(response?.ok&&!['GET','HEAD'].includes(method))await audit(env,'challenge.'+method.toLowerCase(),path.split('/').slice(-2).join('/'));return response;}
  if(/^\/api\/admin\/console\/(?:collectibles|shop|currency)(?:\/|$)/.test(path)){const response=await collectiblesAdminAPI(request,env,ctx,byAccount?player:{username:'admin'});if(response?.ok&&!['GET','HEAD'].includes(method))await audit(env,'collectible.'+method.toLowerCase(),path.split('/').slice(-2).join('/'));return response;}
  if(path==='/api/admin/console/motion-labels'||path.startsWith('/api/admin/console/motion-labels/'))return await motionLabelsAdminAPI(request,env);
  if(path==='/api/admin/console/overview'){
   const forceFresh=url.searchParams.get('fresh')==='1';
   return json(await buildAdminOverviewData(env,ctx,{forceFresh,devSite,activityEconomy}));
  }
  if(path==='/api/admin/console/mp-rooms'&&method==='GET'){
   const mpRoomsData=await summarizeAdminMpRooms194(env);
   return json({...mpRoomsData,serverNow:Date.now()});
  }
  if(path==='/api/admin/users'&&method==='GET'){
   const q=String(url.searchParams.get('q')||'').trim().toLowerCase().slice(0,48);
   const providerFilter=String(url.searchParams.get('provider')||'all').trim();
   const bandFilter=String(url.searchParams.get('ratingBand')||'all').trim();
   const privacyFilter=String(url.searchParams.get('privacy')||'all').trim();
   const boardFilter=String(url.searchParams.get('board')||'all').trim();
   const sampleFilter=String(url.searchParams.get('sampleStatus')||'all').trim();
   const activityFilter=String(url.searchParams.get('activity')||'all').trim();
   const hasQQFilter=String(url.searchParams.get('hasQQ')||'all').trim();
   const minRatingRaw=url.searchParams.get('minRating'),maxRatingRaw=url.searchParams.get('maxRating'),minScoresRaw=url.searchParams.get('minScores');
   const minRating=minRatingRaw!==null&&minRatingRaw!==''&&Number.isFinite(Number(minRatingRaw))?Number(minRatingRaw):null;
   const maxRating=maxRatingRaw!==null&&maxRatingRaw!==''&&Number.isFinite(Number(maxRatingRaw))?Number(maxRatingRaw):null;
   const minScores=minScoresRaw!==null&&minScoresRaw!==''&&Number.isFinite(Number(minScoresRaw))?Math.max(0,Math.floor(Number(minScoresRaw))):null;
   const size=integer(url.searchParams.get('size'),5,1000,20);
   const page=integer(url.searchParams.get('page'),1,100000,1);
   const allowedSorts=['last_visit','visit_count','rating','fitted_rating','score_count','registered','last_sync','last_bound','last_login'];
   const sort=allowedSorts.includes(url.searchParams.get('sort'))?url.searchParams.get('sort'):'last_visit';
   const direction=url.searchParams.get('direction')==='asc'?'asc':'desc';
   const dirMul=direction==='asc'?1:-1;
   const now=Date.now();
   const dataset=await buildAdminUsersDataset107(env,ctx,url.searchParams.get('fresh')==='1');
   const projected=[];
   for(const u of dataset.allUsers){
    if(providerFilter==='unbound'&&u.sourcesList.length>0)continue;
    if(providerFilter==='private_card'&&!u.providers.some(p=>p==='rinnet'||p==='shironet'||p==='munet'))continue;
    if(['lxns','fish','direct','rinnet','shironet','munet','json','csv'].includes(providerFilter)&&!u.providers.includes(providerFilter))continue;
    const chosenSource=providerFilter==='private_card'
     ?u.sourcesList.find(s=>s.provider==='rinnet'||s.provider==='shironet'||s.provider==='munet')
     :['lxns','fish','direct','rinnet','shironet','munet','json','csv'].includes(providerFilter)
     ?u.sourcesList.find(s=>s.provider===providerFilter)
     :(u.sourcesList[0]||null);
    const rating=chosenSource?(chosenSource.rating??(chosenSource.provider!=='json'?u.fallbackSampleRating:null)):null;
    const fitted=chosenSource?(chosenSource.fittedRating??u.fallbackSampleRating):u.fallbackSampleRating;
    const bandObj=ratingBandInfo107(rating);
    const board=chosenSource?.board||u.board||'none';
    projected.push({
     id:u.id,
     username:u.username,
     display_name:u.display_name,
     created_at:u.created_at,
     qq:u.qq,
     login_count:u.login_count,
     visit_count:u.visit_count,
     last_login_at:u.last_login_at,
     last_visit_at:u.last_visit_at,
     source_count:u.source_count,
     bound_source_count:u.bound_source_count,
     last_sync:chosenSource?.synced_at||u.last_sync,
     last_bound:chosenSource?.bound_at||u.last_bound,
     providers:u.providers,
     activeProvider:chosenSource?.provider||null,
     activeSourceId:chosenSource?.id||null,
     playerName:chosenSource?.playerName||null,
     friendCode:chosenSource?.friend_code||null,
     scoreCount:chosenSource?.scoreCount||0,
     board,
     sampleStatus:u.sampleStatus,
     leaderboardPrivacy:u.leaderboardPrivacy,
     anonWishCount:u.anonWishCount||0,
     anonCommentCount:u.anonCommentCount||0,
     rating:rating!=null?Math.floor((rating+1e-9)*100)/100:null,
     fittedRating:fitted!=null&&Number.isFinite(Number(fitted))?Math.floor((Number(fitted)+1e-9)*100)/100:null,
     ratingScopeLabel:chosenSource?.ratingScopeLabel||null,
     ratingBand:bandObj.band,
     ratingBandLabel:bandObj.label,
     ratingBandMin:bandObj.min
    });
   }
   const bandMap=new Map();
   for(const row of projected){
    const key=row.ratingBand;
    if(!bandMap.has(key))bandMap.set(key,{band:key,label:row.ratingBandLabel,min:row.ratingBandMin,count:0,lxns:0,fish:0,direct:0,private_card:0,rinnet:0,shironet:0,munet:0,json:0});
    const entry=bandMap.get(key);
    entry.count++;
    if(row.activeProvider==='lxns')entry.lxns++;
    else if(row.activeProvider==='fish')entry.fish++;
    else if(row.activeProvider==='direct')entry.direct++;
    else if(row.activeProvider==='rinnet'){entry.rinnet++;entry.private_card++;}
    else if(row.activeProvider==='shironet'){entry.shironet++;entry.private_card++;}
    else if(row.activeProvider==='munet'){entry.munet++;entry.private_card++;}
    else if(row.activeProvider==='json')entry.json++;
   }
   const ratingBands=[...bandMap.values()].sort((a,b)=>{
    if(a.band==='unrated')return 1;
    if(b.band==='unrated')return -1;
    return b.min-a.min;
   });
   const filtered=projected.filter(row=>{
    if(bandFilter&&bandFilter!=='all'&&row.ratingBand!==bandFilter)return false;
    if(privacyFilter==='public'&&row.leaderboardPrivacy?.mode!=='public')return false;
    if(privacyFilter==='anonymous'&&row.leaderboardPrivacy?.mode!=='anonymous')return false;
    if(privacyFilter==='off'&&row.leaderboardPrivacy?.mode!=='off')return false;
    if(privacyFilter==='hide_level'&&!row.leaderboardPrivacy?.hideLevel)return false;
    if(boardFilter&&boardFilter!=='all'&&row.board!==boardFilter)return false;
    if(sampleFilter&&sampleFilter!=='all'&&row.sampleStatus!==sampleFilter)return false;
    if(hasQQFilter==='yes'&&!row.qq)return false;
    if(hasQQFilter==='no'&&row.qq)return false;
    if(activityFilter==='today'&&(!row.last_visit_at||row.last_visit_at<now-86400000))return false;
    if(activityFilter==='7d'&&(!row.last_visit_at||row.last_visit_at<now-7*86400000))return false;
    if(activityFilter==='30d'&&(!row.last_visit_at||row.last_visit_at<now-30*86400000))return false;
    if(activityFilter==='synced_7d'&&(!row.last_sync||row.last_sync<now-7*86400000))return false;
    if(activityFilter==='inactive_30d'&&(row.last_visit_at&&row.last_visit_at>=now-30*86400000))return false;
    if(activityFilter==='never_synced'&&row.last_sync)return false;
    if(minRating!=null&&(row.rating==null||row.rating<minRating))return false;
    if(maxRating!=null&&(row.rating==null||row.rating>maxRating))return false;
    if(minScores!=null&&(Number(row.scoreCount)||0)<minScores)return false;
    if(!q)return true;
    const lp=row.leaderboardPrivacy||{};
    return String(row.username||'').toLowerCase().includes(q)
     ||String(row.display_name||'').toLowerCase().includes(q)
     ||String(row.id||'').toLowerCase().includes(q)
     ||String(row.qq||'').toLowerCase().includes(q)
     ||String(row.playerName||'').toLowerCase().includes(q)
     ||String(row.friendCode||'').toLowerCase().includes(q)
     ||(lp.mode==='anonymous'&&(String(lp.anonDisplayName||'').toLowerCase().includes(q)||String(lp.anonAvatarName||'').toLowerCase().includes(q)||'匿名'.includes(q)))
     ||(lp.mode==='off'&&'不参与排名'.includes(q));
   });
   const sortKeyMap={
    registered:'created_at',
    last_login:'last_login_at',
    last_visit:'last_visit_at',
    visit_count:'visit_count',
    rating:'rating',
    fitted_rating:'fittedRating',
    score_count:'scoreCount',
    last_sync:'last_sync',
    last_bound:'last_bound'
   };
   const prop=sortKeyMap[sort]||'last_visit_at';
   filtered.sort((a,b)=>{
    const va=a[prop],vb=b[prop];
    const na=va==null||va==='',nb=vb==null||vb==='';
    if(na!==nb)return na?1:-1;
    if(!na&&va!==vb)return (Number(va)-Number(vb))*dirMul;
    return (Number(b.created_at||0)-Number(a.created_at||0))||String(a.id).localeCompare(String(b.id));
   });
   const total=filtered.length,offset=(page-1)*size;
   return json({
    users:filtered.slice(offset,offset+size),
    total,
    page,
    size,
    sort,
    direction,
    provider:providerFilter,
    ratingBand:bandFilter,
    privacy:privacyFilter,
    board:boardFilter,
    sampleStatus:sampleFilter,
    activity:activityFilter,
    providerCounts:dataset.providerCounts,
    privacyCounts:dataset.privacyCounts,
    boardCounts:dataset.boardCounts,
    sampleStatusCounts:dataset.sampleStatusCounts,
    ratingBands,
    visitSummary:dataset.visitSummary
   });
  }
  if(path==='/api/admin/user'&&method==='GET'){
   await ensureAdminData107(env);
   const id=String(url.searchParams.get('id')||'').slice(0,64);
   const [u,src,ids,sess,smp,anonW,anonC]=await Promise.all([
    env.DB.prepare('SELECT id,username,display_name,created_at,qq,COALESCE(login_count,0) AS login_count,COALESCE(visit_count,0) AS visit_count,last_login_at,last_visit_at,preferences_json FROM users WHERE id=?').bind(id).first(),
    env.DB.prepare("SELECT id,provider,mode,friend_code,summary_meta,source_tag,sample_eligible,COALESCE(sample_opted_out,0) AS sample_opted_out,json_extract(preferences,'$.board') AS pref_board,synced_at,bound_at FROM sources WHERE user_id=? ORDER BY synced_at DESC").bind(id).all(),
    env.DB.prepare('SELECT provider,subject,created_at FROM identities WHERE user_id=?').bind(id).all(),
    env.DB.prepare('SELECT COUNT(*) AS n FROM sessions WHERE user_id=? AND expires_at>?').bind(id,Date.now()).first(),
    env.DB.prepare('SELECT source_id,rating FROM samples WHERE user_id=?').bind(id).all().catch(()=>({results:[]})),
    env.DB.prepare("SELECT COUNT(*) AS n FROM feedbacks WHERE user_id=? AND is_anonymous=1 AND COALESCE(kind,'wish')='wish'").bind(id).first().catch(()=>({n:0})),
    env.DB.prepare('SELECT COUNT(*) AS n FROM feedback_comments WHERE user_id=? AND is_anonymous=1').bind(id).first().catch(()=>({n:0}))
   ]);
   if(!u)return json({error:'账号不存在'},404);
   const sampleBySource=new Map((smp.results||[]).filter(r=>r.source_id&&Number.isFinite(Number(r.rating))).map(r=>[r.source_id,Number(r.rating)]));
   const methods=(ids.results||[]).map(r=>(r.provider==='qq'?'QQ':r.provider==='lxns'?'落雪':r.provider));
   const sources=(src.results||[]).map(s=>{
    let meta={};try{meta=JSON.parse(s.summary_meta||'{}');}catch{}
    const rating=s.provider==='json'?(meta.mateRating??meta.player?.rating??null):(meta.cnRating??meta.player?.rating??null);
    const fittedRating=sampleBySource.get(s.id)??meta.fittedRating??null;
    const board=normalizeAdminBoard115(s.pref_board||meta.player?.rating_possession);
    return {id:s.id,provider:s.provider,mode:s.mode,friend_code:s.friend_code,synced_at:s.synced_at,bound_at:s.bound_at,playerName:meta.player?.name||null,scoreCount:meta.scoreCount||0,board,rating:(rating!=null&&Number.isFinite(Number(rating))&&Number(rating)>0)?Number(rating):null,fittedRating:(fittedRating!=null&&Number.isFinite(Number(fittedRating))&&Number(fittedRating)>0)?Number(fittedRating):null,ratingScopeLabel:s.provider==='json'?'MATE B50':'国服 B50'};
   });
   const times=sources.filter(s=>s.provider!=='manual'&&s.bound_at!=null).map(s=>Number(s.bound_at));
   const syncTimes=sources.filter(s=>s.provider!=='manual'&&Number(s.synced_at)>0).map(s=>Number(s.synced_at));
   const vc=Math.max(Number(u.visit_count)||0,Number(u.login_count)||0,u.last_visit_at?1:0);
   const leaderboardPrivacy=adminLeaderboardPrivacy115(u.preferences_json);
   const {lb_json:_omitLb,preferences_json:_omitPref,...safeUser}=u;
   const sampleStatus=(smp.results||[]).length?'enrolled':(src.results||[]).some(s=>Number(s.sample_opted_out)===1)?'withdrawn':'unjoinable';
   return json({user:{...safeUser,visit_count:vc,methods,sessions:sess?.n||0,last_sync:syncTimes.length?Math.max(...syncTimes):null,last_bound:times.length?Math.max(...times):null,leaderboardPrivacy,sampleStatus,anonWishCount:Number(anonW?.n)||0,anonCommentCount:Number(anonC?.n)||0},sources,identities:ids.results||[]});
  }
  if(path==='/api/admin/console/leaderboard'&&method==='GET'){
   const type=url.searchParams.get('type')==='rating'?'rating':'op';
   return json(await adminLeaderboardSnapshot115(type,env));
  }
  if(path==='/api/admin/console/anonymous'&&method==='GET'){
   const [dataset,wishesRes,commentsRes]=await Promise.all([
    buildAdminUsersDataset107(env,ctx,url.searchParams.get('fresh')==='1'),
    env.DB.prepare("SELECT f.id,f.user_id,f.username,f.anon_avatar_id,f.anon_avatar_name,f.content,f.is_public,f.created_at,u.username AS real_username,u.display_name AS real_display_name FROM feedbacks f LEFT JOIN users u ON u.id=f.user_id WHERE f.is_anonymous=1 AND COALESCE(f.kind,'wish')='wish' ORDER BY f.id DESC LIMIT 120").all().catch(()=>({results:[]})),
    env.DB.prepare("SELECT c.id,c.feedback_id,c.user_id,c.username,c.anon_avatar_id,c.content,c.created_at,u.username AS real_username,u.display_name AS real_display_name,f.content AS wish_content FROM feedback_comments c LEFT JOIN users u ON u.id=c.user_id LEFT JOIN feedbacks f ON f.id=c.feedback_id WHERE c.is_anonymous=1 ORDER BY c.id DESC LIMIT 120").all().catch(()=>({results:[]}))
   ]);
   const modeRank={anonymous:0,off:1,public:2};
   const privacyUsers=dataset.allUsers
    .filter(u=>u.leaderboardPrivacy?.mode!=='public'||u.leaderboardPrivacy?.hideLevel||u.anonWishCount>0||u.anonCommentCount>0)
    .map(u=>{
     const s=u.sourcesList[0]||null;
     const rating=s?(s.rating??(s.provider!=='json'?u.fallbackSampleRating:null)):null;
     return {
      id:u.id,
      username:u.username,
      display_name:u.display_name,
      playerName:s?.playerName||null,
      providers:u.providers,
      board:s?.board||u.board||'none',
      rating:rating!=null?Math.floor((rating+1e-9)*100)/100:null,
      ratingScopeLabel:s?.ratingScopeLabel||null,
      last_visit_at:u.last_visit_at,
      last_sync:u.last_sync,
      leaderboardPrivacy:u.leaderboardPrivacy,
      anonWishCount:u.anonWishCount||0,
      anonCommentCount:u.anonCommentCount||0
     };
    })
    .sort((a,b)=>(modeRank[a.leaderboardPrivacy.mode]-modeRank[b.leaderboardPrivacy.mode])||((b.rating||0)-(a.rating||0))||((b.last_visit_at||0)-(a.last_visit_at||0)));
   return json({
    summary:{
     anonymous:dataset.privacyCounts.anonymous,
     off:dataset.privacyCounts.off,
     hideLevel:dataset.privacyCounts.hideLevel,
     anonWishes:(wishesRes.results||[]).length,
     anonComments:(commentsRes.results||[]).length
    },
    privacyUsers,
    anonWishes:wishesRes.results||[],
    anonComments:commentsRes.results||[]
   });
  }
  if(path==='/api/admin/console/health-audit'&&method==='GET'){
   const forceFresh=url.searchParams.get('fresh')==='1';
   const cachedHealth=!forceFresh&&env?.DB?adminHealthAuditCache166.get(env.DB):null;
   if(cachedHealth&&cachedHealth.expires>Date.now())return json(cachedHealth.data);
   const now=Date.now();
   const [cleanupRes,ineligibleRes,belowFloorRes,missingMetaRes,stuckRes]=await Promise.all([
    env.DB.prepare('SELECT COUNT(*) AS n, COALESCE(SUM(bytes),0) AS b FROM social_image_cleanup100').first().catch(()=>({n:0,b:0})),
    env.DB.prepare("SELECT COUNT(*) AS n FROM samples s JOIN sources src ON src.id=s.source_id LEFT JOIN users u ON u.id=s.user_id WHERE src.provider IN ('csv','manual') OR src.mode IN ('developer','csv','manual') OR COALESCE(src.sample_opted_out,0)=1 OR COALESCE(src.sample_eligible,1)=0 OR COALESCE(src.source_tag,'cn_arcade')!='cn_arcade' OR (u.active_source_id IS NOT NULL AND s.source_id!=u.active_source_id)").first().catch(()=>({n:0})),
    env.DB.prepare('SELECT COUNT(*) AS n FROM sample_charts WHERE score < 950000').first().catch(()=>({n:0})),
    env.DB.prepare("SELECT COUNT(*) AS n FROM sources WHERE summary_meta IS NULL AND provider!='manual'").first().catch(()=>({n:0})),
    env.DB.prepare("SELECT COUNT(*) AS n FROM sources WHERE refreshing_until IS NOT NULL AND refreshing_until<?").bind(now).first().catch(()=>({n:0}))
   ]);
   const cleanup=cleanupRes||{n:0,b:0},ineligible=ineligibleRes||{n:0},belowFloorCharts=belowFloorRes||{n:0},missingMeta=missingMetaRes||{n:0},stuck=stuckRes||{n:0};
   const out={pendingR2Cleanup:cleanup.n||0,pendingR2Bytes:cleanup.b||0,ineligibleSamples:ineligible.n||0,belowFloorCharts:belowFloorCharts.n||0,missingSummaryMeta:missingMeta.n||0,stuckRefreshes:stuck.n||0};
   if(env?.DB)adminHealthAuditCache166.set(env.DB,{expires:Date.now()+ADMIN_HEALTH_TTL166,data:out});
   return json(out);
  }
  if(path==='/api/admin/console/health-repair'&&method==='POST'){
   invalidateAdminCaches166(env);
   const cleanedR2=await socialCleanup100(env,true).catch(()=>0);
   const rem=(await env.DB.prepare("DELETE FROM samples WHERE sample_key IN (SELECT s.sample_key FROM samples s JOIN sources src ON src.id=s.source_id LEFT JOIN users u ON u.id=s.user_id WHERE src.provider IN ('csv','manual') OR src.mode IN ('developer','csv','manual') OR COALESCE(src.sample_opted_out,0)=1 OR COALESCE(src.sample_eligible,1)=0 OR COALESCE(src.source_tag,'cn_arcade')!='cn_arcade' OR (u.active_source_id IS NOT NULL AND s.source_id!=u.active_source_id))").run().catch(()=>({meta:{changes:0}})));
   const removedCharts=(await env.DB.prepare('DELETE FROM sample_charts WHERE score < 950000').run().catch(()=>({meta:{changes:0}})));
   await env.DB.prepare('UPDATE sources SET refreshing_until=NULL WHERE refreshing_until IS NOT NULL AND refreshing_until<?').bind(Date.now()).run().catch(()=>{});
   const missing=(await env.DB.prepare("SELECT id,provider,mode,friend_code,payload,source_tag,sample_eligible FROM sources WHERE summary_meta IS NULL AND provider!='manual' LIMIT 50").all().catch(()=>({results:[]}))).results||[];
   let backfilledMeta=0;
   for(const row of missing){
    try{
     const p=JSON.parse(row.payload||'{}');
     const meta={player:{name:p.player?.name||null,rating:p.player?.rating??null,rating_possession:p.player?.rating_possession||'none',friend_code:p.player?.friend_code||row.friend_code||null,level:p.player?.level??null,reborn_count:p.player?.reborn_count??null,trophy:p.player?.trophy||null,characterId:p.player?.character?.id??p.player?.character_id??null},scoreCount:(p.scores||[]).length,partial:!!p.partial,readAt:p.meta?.readAt||null,jsonCatalog:p.jsonCatalog||p.meta?.jsonCatalog||null};
     const elig=(['csv','manual'].includes(row.provider)||row.mode==='developer'||(row.provider!=='json'&&p.partial)||(row.source_tag&&row.source_tag!=='cn_arcade'))?0:1;
     await env.DB.prepare('UPDATE sources SET summary_meta=?,sample_eligible=? WHERE id=?').bind(JSON.stringify(meta),elig,row.id).run();
     backfilledMeta++;
    }catch{}
   }
   await audit(env,'system.health_repair',`r2:${cleanedR2},samples:${rem.meta?.changes||0},charts950k:${removedCharts.meta?.changes||0},meta:${backfilledMeta}`);
   return json({ok:true,cleanedR2,removedSamples:rem.meta?.changes||0,removedCharts:removedCharts.meta?.changes||0,backfilledMeta});
  }
  if(path==='/api/admin/console/backfill-samples'&&method==='POST'){
   invalidateAdminCaches166(env);
   const b=await input(request),offset=integer(b.offset,0,1000000,0),limit=integer(b.limit,1,25,10),resetInvalid=b.resetInvalid!==false;
   if(offset===0&&resetInvalid){
    await env.DB.prepare("UPDATE sources SET sample_eligible=1 WHERE provider IN ('rinnet','shironet','munet','json') AND COALESCE(sample_eligible,0)=0").run().catch(()=>{});
    await env.DB.prepare("DELETE FROM samples WHERE sample_key IN (SELECT s.sample_key FROM samples s LEFT JOIN sources src ON src.id=s.source_id LEFT JOIN users u ON u.id=s.user_id WHERE src.id IS NULL OR src.provider IN ('csv','manual') OR src.mode IN ('csv','manual') OR COALESCE(src.sample_opted_out,0)=1 OR COALESCE(src.sample_eligible,1)=0 OR (src.provider NOT IN ('rinnet','shironet','munet','json') AND u.active_source_id IS NOT NULL AND s.source_id!=u.active_source_id))").run().catch(()=>{});
    await env.DB.prepare('DELETE FROM sample_charts WHERE score < 950000').run().catch(()=>{});
   }
   const totalRow=(await env.DB.prepare("SELECT COUNT(DISTINCT user_id) AS n FROM sources WHERE provider!='manual'").first())||{n:0};
   const userIds=(await env.DB.prepare("SELECT user_id,MAX(synced_at) AS latest FROM sources WHERE provider!='manual' GROUP BY user_id ORDER BY latest DESC LIMIT ? OFFSET ?").bind(limit,offset).all()).results||[];
   let enrolled=0,skipped=0,failed=0;
   for(const entry of userIds){
    try{
     const u=await env.DB.prepare('SELECT id,active_source_id FROM users WHERE id=?').bind(entry.user_id).first();
     if(!u)continue;
     let src=u.active_source_id?await env.DB.prepare("SELECT * FROM sources WHERE id=? AND user_id=? AND provider!='manual'").bind(u.active_source_id,u.id).first():null;
     if(!src)src=await env.DB.prepare("SELECT * FROM sources WHERE user_id=? AND provider!='manual' ORDER BY COALESCE(json_extract(preferences,'$.quickSyncPriority'),0) DESC, synced_at DESC LIMIT 1").bind(u.id).first();
     const extraSources=(await env.DB.prepare("SELECT * FROM sources WHERE user_id=? AND provider IN ('rinnet','shironet','munet','json') AND COALESCE(sample_opted_out,0)=0").bind(u.id).all()).results||[];
     const targets=[];
     const seenIds=new Set();
     if(src){targets.push({src,makeActive:!u.active_source_id});seenIds.add(src.id);}
     for(const ex of extraSources){if(!seenIds.has(ex.id)){targets.push({src:ex,makeActive:false});seenIds.add(ex.id);}}
     if(!targets.length){skipped++;continue;}
     for(const item of targets){
      const res=await updateSample(item.src,{id:u.id},env,{explicit:false,makeActive:item.makeActive});
      if(res?.ok)enrolled++;else skipped++;
     }
    }catch{failed++;}
   }
   const nextOffset=offset+userIds.length,done=userIds.length<limit||nextOffset>=totalRow.n;
   await audit(env,'system.backfill_samples',`offset:${offset},processed:${userIds.length},enrolled:${enrolled},skipped:${skipped},failed:${failed}`);
   return json({ok:true,totalUsers:totalRow.n,processed:userIds.length,offset,limit,nextOffset,done,enrolled,skipped,failed});
  }
  if(path==='/api/admin/samples'){
   if(method!=='GET')return json({error:'不支持此操作'},405);
   const forceFresh=url.searchParams.get('fresh')==='1';
   const [totalRow,chartCountsObj,result,dataset]=await Promise.all([
    env.DB.prepare('SELECT COUNT(*) AS n FROM samples').first(),
    sampleChartCounts99(env),
    env.DB.prepare('SELECT s.sample_key,s.user_id,s.version,s.rating_band,s.rating,s.submitted_at,u.username,u.display_name FROM samples s JOIN users u ON u.id=s.user_id ORDER BY s.submitted_at DESC,s.sample_key ASC LIMIT 200').all(),
    buildAdminUsersDataset107(env,ctx,forceFresh)
   ]);
   const total=totalRow.n,chartCounts=chartCountsObj.counts;
   const nonSample=dataset.samplesCount===total?dataset.nonSample:await summarizeNonSampleUsers(env);
   for(const row of result.results||[])row.chart_count=chartCounts[row.sample_key]||0;
   return json({
    total,
    summary:{enrolled:total,unjoinable:nonSample.unjoinable.length,withdrawn:nonSample.withdrawn.length},
    samples:(result.results||[]).map(s=>({sampleKey:s.sample_key,userId:s.user_id,username:s.username,displayName:s.display_name,version:s.version,ratingBand:s.rating_band,rating:s.rating??null,chartCount:s.chart_count,submittedAt:s.submitted_at})),
    unjoinable:nonSample.unjoinable.slice(0,200),
    withdrawn:nonSample.withdrawn.slice(0,200)
   });
  }
  if(path==='/api/admin/console/audit'){
   const page=integer(url.searchParams.get('page'),1,100000,1),size=30;
   const actionCat=String(url.searchParams.get('action')||'all').trim().toLowerCase();
   const q=String(url.searchParams.get('q')||'').trim().slice(0,64);
   const conds=[],args=[];
   if(actionCat&&actionCat!=='all'&&/^[a-z0-9_.-]{1,24}$/.test(actionCat)){conds.push('LOWER(action) LIKE ?');args.push(actionCat+'%');}
   if(q){conds.push('(LOWER(action) LIKE ? OR LOWER(subject) LIKE ?)');const like='%'+q.toLowerCase()+'%';args.push(like,like);}
   const where=conds.length?' WHERE '+conds.join(' AND '):'';
   const [countRow,rowsRes]=await Promise.all([
    env.DB.prepare('SELECT COUNT(*) AS n FROM admin_audit'+where).bind(...args).first(),
    env.DB.prepare('SELECT id,action,subject,created_at FROM admin_audit'+where+' ORDER BY id DESC LIMIT ? OFFSET ?').bind(...args,size,(page-1)*size).all()
   ]);
   return json({total:countRow?.n||0,page,size,action:actionCat,q,rows:rowsRes.results||[]});
  }
  if(path==='/api/admin/console/profile-card'&&method==='GET'){
   const row=await source(env,url.searchParams.get('sourceId'));return json(await adminProfileCard87(row,env));
  }
  if(path==='/api/admin/console/profile'&&method==='PATCH'){
   const b=await input(request),id=String(b.userId||''),name=String(b.displayName||'').trim(),qq=String(b.qq||'').trim();if(!name||name.length>32||/[\p{Cc}]/u.test(name)||qq&&!/^[1-9][0-9]{4,11}$/.test(qq))fail('请填写32字以内的显示名与有效QQ号码');const r=await env.DB.prepare('UPDATE users SET display_name=?,qq=? WHERE id=?').bind(name,qq||null,id).run();if(!r.meta.changes)fail('账号不存在',404);invalidateAdminCaches166(env);await audit(env,'user.profile',id);return json({ok:true});
  }
  if(path==='/api/admin/console/revoke-sessions'&&method==='POST'){const b=await input(request),u=await env.DB.prepare('SELECT id,username FROM users WHERE id=?').bind(String(b.userId||'')).first();if(!u)fail('账号不存在',404);if(b.confirmName!==u.username)fail('请填写完整用户名确认');await env.DB.prepare('DELETE FROM sessions WHERE user_id=?').bind(u.id).run();await audit(env,'user.revoke_sessions',u.id);return json({ok:true});}
  if(path==='/api/admin/reset-password'&&method==='POST'){
   const b=await input(request),u=await env.DB.prepare('SELECT id,username FROM users WHERE id=?').bind(String(b.userId||'')).first();if(!u)fail('账号不存在',404);if(b.confirmName!==u.username)fail('请填写完整用户名确认');
   const hex=bytes=>Buffer.from(bytes).toString('hex'),enc=new TextEncoder(),password=hex(crypto.getRandomValues(new Uint8Array(16))),salt=crypto.getRandomValues(new Uint8Array(32)),key=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits']),derived=hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations:100000},key,256)),pepper=String(env.PASSWORD_PEPPER||'').trim();
   let hash=derived;if(pepper){const mk=await crypto.subtle.importKey('raw',enc.encode(pepper),{name:'HMAC',hash:'SHA-256'},false,['sign']);hash='p2$'+hex(await crypto.subtle.sign('HMAC',mk,enc.encode(derived)));}
   await env.DB.batch([env.DB.prepare('UPDATE users SET password_hash=?,password_salt=?,password_login_enabled=1 WHERE id=?').bind(hash,hex(salt),u.id),env.DB.prepare('DELETE FROM sessions WHERE user_id=?').bind(u.id)]);await audit(env,'user.reset_password',u.id);return json({ok:true,username:u.username,password});
  }
  if(path==='/api/admin/console/scores'&&method==='GET'){
   const row=await source(env,url.searchParams.get('sourceId')),p=JSON.parse(row.payload||'{}'),pref=JSON.parse(row.preferences||'{}'),raw=p.scores||Object.entries(p.records||{}).map(([k,v])=>({...v,id:Number(k.split(':')[0]),level_index:Number(k.split(':')[1])})),overrides=pref._scoreOverrides||{},rawMap=new Map(raw.map(r=>[r.id+':'+r.level_index,r]));
   const effective=applyScoreOverrides(raw,overrides),liveKeys=new Set(effective.map(r=>r.id+':'+r.level_index));for(const [key,value]of Object.entries(overrides))if(value.deleted&&!liveKeys.has(key)){const [id,level_index]=key.split(':').map(Number);effective.push({...rawMap.get(key),id,level_index,deleted:true,corrected:true});}
   const q=String(url.searchParams.get('q')||'').trim().toLowerCase(),diff=url.searchParams.get('difficulty'),statusFilter=String(url.searchParams.get('status')||'all').trim(),sortBy=String(url.searchParams.get('sort')||'id').trim(),page=integer(url.searchParams.get('page'),1,100000,1),size=50;
   const matches=q?await adminScoreSongSearch222(env,q,effective):null;
   const rows=effective.filter(r=>{
    const isCorr=!!overrides[r.id+':'+r.level_index];
    if(q&&!matches.has(r.id+':'+r.level_index)&&!String(r.id).includes(q)&&!String(r.song_name||r.title||ADMIN_SONG_NAMES[r.id]||'').toLowerCase().includes(q))return false;
    if(diff&&String(r.level_index)!==diff)return false;
    if(statusFilter==='corrected'&&!isCorr)return false;
    if(statusFilter==='deleted'&&!r.deleted)return false;
    if(statusFilter==='sssp'&&(r.deleted||Number(r.score)<1009000))return false;
    if(statusFilter==='aj'&&(r.deleted||!['alljustice','alljusticecritical'].includes(r.full_combo)))return false;
    if(statusFilter==='fc'&&(r.deleted||!r.full_combo))return false;
    return true;
   }).sort((a,b)=>{
    if(sortBy==='score_desc')return (Number(b.score)||0)-(Number(a.score)||0)||a.id-b.id||a.level_index-b.level_index;
    if(sortBy==='score_asc')return (Number(a.score)||0)-(Number(b.score)||0)||a.id-b.id||a.level_index-b.level_index;
    return a.id-b.id||a.level_index-b.level_index;
   });
   return json({sourceId:row.id,revision:pref._scoreRevision||0,total:rows.length,page,size,rows:rows.slice((page-1)*size,page*size).map(r=>({id:r.id,difficulty:r.level_index,title:r.song_name||r.title||ADMIN_SONG_NAMES[r.id]||'曲目 #'+r.id,score:r.score,full_combo:r.full_combo||null,full_chain:r.full_chain||null,deleted:!!r.deleted,corrected:!!overrides[r.id+':'+r.level_index]}))});
  }
  if(path==='/api/admin/console/score'&&['PATCH','DELETE','POST'].includes(method)){
   const b=await input(request),row=await source(env,b.sourceId),song=Number(b.songId),diff=Number(b.difficulty);if(!Number.isInteger(song)||song<0||!Number.isInteger(diff)||diff<0||diff>4)fail('谱面编号无效');const p=JSON.parse(row.payload||'{}'),pref=JSON.parse(row.preferences||'{}'),revision=pref._scoreRevision||0,key=song+':'+diff;if(b.expectedRevision!==revision)fail('成绩已更新，请重新读取后操作',409);
   const known=(p.scores||[]).some(r=>r.id===song&&r.level_index===diff)||Object.hasOwn(p.records||{},key)||Object.hasOwn(pref._scoreOverrides||{},key);if(!known)fail('该档案没有对应谱面',404);
   const overrides={...pref._scoreOverrides};if(method==='POST')delete overrides[key];else overrides[key]=method==='DELETE'?{deleted:true,updatedAt:Date.now()}:scoreInput(b);const text=JSON.stringify({...pref,_scoreOverrides:overrides,_scoreRevision:revision+1});if(Buffer.byteLength(text)+Buffer.byteLength(row.payload)+(row.credential_bytes||0)>1800000)fail('档案修订记录过大',413);
   const update=await env.DB.prepare('UPDATE sources SET preferences=? WHERE id=? AND preferences=?').bind(text,row.id,row.preferences||'{}').run();if(!update.meta.changes)fail('档案已被其他操作修改，请刷新',409);await audit(env,'score.'+(method==='POST'?'restore':method==='DELETE'?'delete':'edit'),row.id+':'+key);return json({ok:true,revision:revision+1});
  }
  if(path==='/api/admin/console/withdraw-sample'&&method==='POST'){const b=await input(request),r=await env.DB.prepare('SELECT s.sample_key,s.source_id,u.username FROM samples s JOIN users u ON u.id=s.user_id WHERE s.sample_key=?').bind(String(b.sampleKey||'')).first();if(!r)fail('样本不存在',404);if(b.confirmName!==r.username)fail('请填写完整用户名确认');await env.DB.batch([env.DB.prepare('DELETE FROM samples WHERE sample_key=?').bind(r.sample_key),env.DB.prepare('UPDATE sources SET sample_opted_out=1 WHERE id=?').bind(r.source_id)]);invalidateAdminCaches166(env);await audit(env,'sample.withdraw',r.sample_key);return json({ok:true});}
  if(path==='/api/admin/console/wish-comments'&&method==='GET'){
   const page=integer(url.searchParams.get('page'),1,100000,1),size=30,id=url.searchParams.get('feedbackId'),where=" WHERE COALESCE(f.kind,'wish')='wish'"+(id?' AND c.feedback_id=?':''),args=id?[Number(id)]:[];
   const [countRow,rowsRes]=await Promise.all([
    env.DB.prepare('SELECT COUNT(*) AS n FROM feedback_comments c JOIN feedbacks f ON f.id=c.feedback_id'+where).bind(...args).first(),
    env.DB.prepare('SELECT c.id,c.feedback_id,c.user_id AS real_user_id,c.username,c.content,c.created_at,f.content AS wish_content,u.username AS real_username,u.display_name AS real_display_name FROM feedback_comments c JOIN feedbacks f ON f.id=c.feedback_id LEFT JOIN users u ON u.id=c.user_id'+where+' ORDER BY c.id DESC LIMIT ? OFFSET ?').bind(...args,size,(page-1)*size).all()
   ]);
   return json({rows:rowsRes.results||[],total:countRow?.n||0,page,size});
  }
  if(path==='/api/admin/console/comment/delete'&&method==='POST'){
   const b=await input(request);if(!Number.isSafeInteger(b.id)||b.id<1)fail('评论编号不正确');
   const deleted=await env.DB.prepare('DELETE FROM feedback_comments WHERE id=?').bind(b.id).run();if(!deleted.meta.changes)fail('评论不存在',404);invalidateAdminCaches166(env);await audit(env,'wish.comment.delete',b.id);return json({ok:true});
  }
  if(path==='/api/admin/feedback/delete'&&method==='POST'){
   const b=await input(request);if(!Number.isSafeInteger(b.id)||b.id<1)fail('心愿编号不正确');
   await env.DB.batch([env.DB.prepare('DELETE FROM feedback_comments WHERE feedback_id=?').bind(b.id),env.DB.prepare('DELETE FROM feedback_likes WHERE feedback_id=?').bind(b.id),env.DB.prepare('DELETE FROM feedbacks WHERE id=?').bind(b.id)]);invalidateAdminCaches166(env);await audit(env,'wish.delete',b.id);return json({ok:true});
  }
  if(path==='/api/admin/console/traffic'&&method==='GET'){
   return json(await adminTrafficReport222(request,env));
  }
  if((path==='/api/admin/console/qqbot'&&method==='GET')||(path==='/api/admin/console/qqbot/probe'&&method==='POST')){
   const doProbe=method==='POST'||url.searchParams.get('probe')==='1';
   return json(await adminQQBotReport222(request,env,doProbe));
  }
  if(path==='/api/admin/console/qqbot/keys'&&method==='POST'){
   const b=await input(request);
   const result=await adminQQBotKeyMutate222(env,b);
   await audit(env,'qqbot.key_'+String(b.action||'edit').slice(0,24),String(b.botId||''));
   return json(result);
  }
  if((path==='/api/admin/console/cloudflare'&&method==='GET')||(path==='/api/admin/console/cloudflare/probe'&&method==='POST')){
   const doProbe=method==='POST'||url.searchParams.get('probe')==='1';
   return json(await adminCloudflareMonitor222(request,env,doProbe));
  }
  if(path==='/api/admin/console/catalog/r2'&&method==='GET'){
   return json(await getR2CatalogStatus223(env));
  }
  if(path==='/api/admin/console/catalog/reload'&&method==='POST'){
   const res=await adminReloadR2Catalog223(env);
   await audit(env,'catalog.r2_reload',String(res?.revision||'builtin'));
   return json(res);
  }
  if(path==='/api/admin/console/statistics/fitted/refresh'&&method==='POST'){
   const result=await refreshDailyFittedConstants221(env);
   await audit(env,'statistics.fitted_refresh',result.table.date+' charts='+result.table.count);
   return json(result.summary);
  }
  if(path==='/api/admin/console/op/repair'&&method==='POST'){
   // One-off / maintenance recompute after catalog or deleted-song changes. Processes a
   // bounded batch so the call stays inside the Worker CPU budget; repeat with nextOffset.
   const b=await input(request);
   const limit=integer(b.limit,1,30,10),offset=integer(b.offset,0,1000000,0);
   const res=await recomputeSourceSummaries265(env,{offset,limit});
   const out=res.rows;
   await audit(env,'op.repair262','offset='+offset+' n='+out.length);
   return json({ok:true,offset,nextOffset:offset+out.length,limit,rows:out});
  }
  if(path==='/api/admin/console/aliases/songs'&&method==='GET'){
   return json(await adminAliasSongsList222(env,url));
  }
  if(path==='/api/admin/console/aliases/song'&&method==='POST'){
   const b=await input(request);
   const result=await adminAliasSongMutate222(env,b);
   await audit(env,'alias.song_'+String(b.action||'edit').slice(0,24),String(b.songId||''));
   return json(result);
  }
  if(path==='/api/admin/console/aliases/creators'&&method==='GET'){
   return json(await adminAliasCreatorsList222(env,url));
  }
  if(path==='/api/admin/console/aliases/creator'&&method==='POST'){
   const b=await input(request);
   const result=await adminAliasCreatorMutate222(env,b);
   await audit(env,'alias.creator_'+String(b.action||'edit').slice(0,24),String(result.id||b.id||''));
   return json(result);
  }
  if(path.startsWith('/api/admin/console/'))fail('接口不存在',404);
  const mutating=!['GET','HEAD'].includes(method),copy=mutating?request.clone():null;let subject='';if(copy){const b=await input(copy);subject=b.userId||b.sourceId||b.id||'';if(path==='/api/admin/delete-user'&&listBoundAdmins(env).some(a=>a.id===b.userId))fail('不能删除当前绑定的管理员账号',403);}
  const response=await legacy(request,env);if(mutating&&response.ok){invalidateAdminCaches166(env);await audit(env,'legacy.'+path.split('/').pop(),subject);}return response;
 }catch(e){
  const status=e.status||500;
  if(!e.status)console.error('[admin-console]',method,path,e?.message||e);
  const message=e.status?e.message:(isTransientD1Error(e)?'数据库临时繁忙，请稍候点击重试':'管理操作失败，请稍后重试');
  return json({error:message,status,code:e.status&&e.code||'ADMIN_ERROR'},status);
 }
}
