// ============================================================================
// DeepChuni v228 · Open API v1 (/api/v1/*), Personal API Key Auth & /api-docs
// Zero D1 migrations: stores revocable personal API key metadata in
// qq_bot_contexts149 under prefix `openapi228:key:<userId>`.
// Strict CSP: /api-docs serves zero inline scripts (uses /api-docs.js).
// ============================================================================

const OPEN_API_KEY_PREFIX228='dc_api_';
const OPEN_API_CTX_PREFIX228='openapi228:key:';
const OPEN_API_READ_SCOPES228=['profile:read','scores:read','collections:read','todos:read','growth:read'];
const OPEN_API_ALL_SCOPES228=[...OPEN_API_READ_SCOPES228,'todos:write'];
const OPEN_API_RATE_BUCKETS228=new Map();
const OPEN_API_LAST_USED_TOUCH228=new Map();

function openApiCorsHeaders228(){
 return {
  'access-control-allow-origin':'*',
  'access-control-allow-methods':'GET, POST, DELETE, OPTIONS',
  'access-control-allow-headers':'Authorization, X-API-Key, Content-Type',
  'access-control-max-age':'600'
 };
}

function openApiJson228(data,status=200,extraHeaders={}){
 return new Response(JSON.stringify(data),{
  status,
  headers:{
   'content-type':'application/json; charset=utf-8',
   'x-content-type-options':'nosniff',
   ...openApiCorsHeaders228(),
   ...extraHeaders
  }
 });
}

function openApiError228(message,status=400,code='BAD_REQUEST',extraHeaders={}){
 return openApiJson228({ok:false,error:{code,message,status}},status,{'cache-control':'no-store',...extraHeaders});
}

function openApiCheckRate228(bucketKey,limitPerMin){
 const now=Date.now(),win=60_000;
 if(OPEN_API_RATE_BUCKETS228.size>1500){
  for(const [k,v] of OPEN_API_RATE_BUCKETS228){if(now-v.start>=win)OPEN_API_RATE_BUCKETS228.delete(k);}
 }
 let rec=OPEN_API_RATE_BUCKETS228.get(bucketKey);
 if(!rec||now-rec.start>=win)rec={start:now,count:0};
 rec.count++;
 OPEN_API_RATE_BUCKETS228.set(bucketKey,rec);
 const remaining=Math.max(0,limitPerMin-rec.count);
 const resetSec=Math.max(1,Math.ceil((rec.start+win-now)/1000));
 return {
  allowed:rec.count<=limitPerMin,
  headers:{
   'x-ratelimit-limit':String(limitPerMin),
   'x-ratelimit-remaining':String(remaining),
   'x-ratelimit-reset':String(resetSec),
   ...(rec.count>limitPerMin?{'retry-after':String(resetSec)}:{})
  }
 };
}

function openApiB64urlEncode228(bytes){
 const arr=bytes instanceof Uint8Array?bytes:new TextEncoder().encode(String(bytes));
 let s='';
 for(let i=0;i<arr.length;i++)s+=String.fromCharCode(arr[i]);
 return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}

function openApiB64urlDecode228(str){
 const pad=str.length%4===0?'':'='.repeat(4-(str.length%4));
 const bin=atob(str.replace(/-/g,'+').replace(/_/g,'/')+pad);
 const out=new Uint8Array(bin.length);
 for(let i=0;i<bin.length;i++)out[i]=bin.charCodeAt(i);
 return out;
}

async function openApiSign228(payloadB64,env){
 const secret=tokenSigningSecret(env);
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode('dc-open-api-v1:'+secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const sig=await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(payloadB64));
 return openApiB64urlEncode228(new Uint8Array(sig));
}

async function getOpenApiKeyMeta228(userId,env){
 if(!env?.DB||!userId)return null;
 try{
  const row=await env.DB.prepare('SELECT spec FROM qq_bot_contexts149 WHERE qq_id=?').bind(OPEN_API_CTX_PREFIX228+userId).first();
  if(!row?.spec)return null;
  const parsed=JSON.parse(row.spec);
  return parsed&&typeof parsed==='object'?parsed:null;
 }catch{return null;}
}

async function issueOpenApiKey228(user,env,{allowTodoWrite=false,label=''}={}){
 if(!env?.DB)throw new AppError('数据库未配置，无法签发个人 API 密钥',503,'DB_MISSING');
 const prev=await getOpenApiKeyMeta228(user.id,env);
 const rev=(Number(prev?.rev)||0)+1;
 const now=Date.now();
 const scopes=allowTodoWrite?[...OPEN_API_ALL_SCOPES228]:[...OPEN_API_READ_SCOPES228];
 const cleanLabel=String(label||'').trim().slice(0,32);
 const payloadObj={u:String(user.id),r:rev,s:scopes,t:now};
 const payloadB64=openApiB64urlEncode228(JSON.stringify(payloadObj));
 const sig=await openApiSign228(payloadB64,env);
 const apiKey=OPEN_API_KEY_PREFIX228+payloadB64+'.'+sig;
 const mask=apiKey.slice(0,13)+'…'+apiKey.slice(-6);
 const meta={rev,scopes,label:cleanLabel,createdAt:now,lastUsedAt:null,revoked:false,mask};
 const farFuture=now+365*86400000*10;
 await env.DB.prepare('INSERT INTO qq_bot_contexts149(qq_id,spec,page,total_pages,expires_at) VALUES(?,?,1,1,?) ON CONFLICT(qq_id) DO UPDATE SET spec=excluded.spec,expires_at=excluded.expires_at')
  .bind(OPEN_API_CTX_PREFIX228+user.id,JSON.stringify(meta),farFuture).run();
 return {apiKey,meta};
}

async function revokeOpenApiKey228(user,env){
 if(!env?.DB)throw new AppError('数据库未配置',503,'DB_MISSING');
 const prev=await getOpenApiKeyMeta228(user.id,env);
 const rev=(Number(prev?.rev)||0)+1;
 const now=Date.now();
 const meta={rev,scopes:[],label:'',createdAt:prev?.createdAt||now,revokedAt:now,revoked:true,mask:null};
 const farFuture=now+365*86400000*10;
 await env.DB.prepare('INSERT INTO qq_bot_contexts149(qq_id,spec,page,total_pages,expires_at) VALUES(?,?,1,1,?) ON CONFLICT(qq_id) DO UPDATE SET spec=excluded.spec,expires_at=excluded.expires_at')
  .bind(OPEN_API_CTX_PREFIX228+user.id,JSON.stringify(meta),farFuture).run();
 return {ok:true,revoked:true};
}

function extractOpenApiToken228(request){
 const auth=String(request.headers.get('authorization')||'').trim();
 if(/^Bearer\s+/i.test(auth))return auth.replace(/^Bearer\s+/i,'').trim();
 const xk=String(request.headers.get('x-api-key')||'').trim();
 if(xk)return xk;
 return '';
}

async function authenticateOpenApi228(request,env,ctx=null,requiredScope=null){
 const raw=extractOpenApiToken228(request);
 if(!raw)return {ok:false,status:401,code:'UNAUTHORIZED',message:'需要个人 API Key，请通过 Authorization: Bearer dc_api_... 或 X-API-Key 请求头传入'};
 if(!raw.startsWith(OPEN_API_KEY_PREFIX228))return {ok:false,status:401,code:'INVALID_KEY_FORMAT',message:'API Key 格式无效，应以 dc_api_ 开头'};
 const rest=raw.slice(OPEN_API_KEY_PREFIX228.length);
 const dot=rest.indexOf('.');
 if(dot<=0||dot===rest.length-1)return {ok:false,status:401,code:'INVALID_KEY_FORMAT',message:'API Key 签名段缺失'};
 const payloadB64=rest.slice(0,dot),sig=rest.slice(dot+1);
 const expected=await openApiSign228(payloadB64,env);
 if(!equal(sig,expected))return {ok:false,status:401,code:'INVALID_SIGNATURE',message:'API Key 校验失败'};
 let payload=null;
 try{payload=JSON.parse(new TextDecoder().decode(openApiB64urlDecode228(payloadB64)));}catch{}
 if(!payload?.u||!Number.isInteger(payload.r))return {ok:false,status:401,code:'INVALID_PAYLOAD',message:'API Key 载荷无效'};
 if(!env?.DB)return {ok:false,status:503,code:'DB_UNAVAILABLE',message:'数据库暂不可用'};
 const meta=await getOpenApiKeyMeta228(payload.u,env);
 if(!meta||meta.revoked||Number(meta.rev)!==Number(payload.r)){
  return {ok:false,status:401,code:'KEY_REVOKED',message:'该 API Key 已被吊销或已轮换失效，请在账号中心重新生成'};
 }
 const user=await env.DB.prepare("SELECT id,username,display_name,qq,EXISTS(SELECT 1 FROM identities WHERE user_id=users.id AND provider='qq') qq_verified,active_source_id,preferences_json,created_at FROM users WHERE id=?").bind(payload.u).first();
 if(!user)return {ok:false,status:401,code:'USER_NOT_FOUND',message:'对应账号不存在'};
 const scopes=Array.isArray(meta.scopes)?meta.scopes:OPEN_API_READ_SCOPES228;
 if(requiredScope&&!scopes.includes(requiredScope)){
  return {ok:false,status:403,code:'INSUFFICIENT_SCOPE',message:`当前 API Key 缺少所需权限：${requiredScope}（请在账号中心勾选对应权限后重新生成密钥）`};
 }
 // Throttled non-blocking lastUsedAt touch (at most once per 5 minutes per user)
 const now=Date.now(),lastTouch=OPEN_API_LAST_USED_TOUCH228.get(user.id)||0;
 if(now-lastTouch>300_000){
  OPEN_API_LAST_USED_TOUCH228.set(user.id,now);
  const updated={...meta,lastUsedAt:now};
  const q=env.DB.prepare('UPDATE qq_bot_contexts149 SET spec=? WHERE qq_id=?').bind(JSON.stringify(updated),OPEN_API_CTX_PREFIX228+user.id).run().catch(()=>{});
  if(ctx?.waitUntil)ctx.waitUntil(q);
 }
 return {ok:true,user,meta,scopes,tokenHash:sig.slice(0,16)};
}

// Cloudflare prepare-cloudflare.mjs compatible asset reader (also checks R2 hot-loaded catalog assets)
async function readBundledJsonAsset228(assetName,request,env){
 const r2Asset=typeof getR2RuntimeAsset223==='function'?getR2RuntimeAsset223(assetName):null;
 if(r2Asset?.bytes){
  try{return JSON.parse(new TextDecoder().decode(r2Asset.bytes));}catch{}
 }
 const a=typeof ASSETS!=='undefined'?ASSETS[assetName]:null;
 if(!a)return null;
 try{
  const rawBytes=Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(rawBytes));
 }catch{return null;}
}

// The named source, or else the profile that the home page shows, with the region and constants the website has for it.
async function resolveUserSourceRow228(user,sourceIdParam,env){
 const sid=String(sourceIdParam||'').trim();
 if(sid){
  const row=await env.DB.prepare("SELECT * FROM sources WHERE id=? AND user_id=? AND provider!='manual'").bind(sid,user.id).first();
  if(!row)throw new AppError('找不到指定的数据源',404,'SOURCE_NOT_FOUND');
  return {...row,site:(await qq157ListUserSources(env.DB,user.id)).find(s=>s.id===sid)?.site,parts:[sid]};
 }
 const home=await homeProfile(env,user.id);if(!home)return null;
 // The scores have the entered ones in them already.
 const {_scoreOverrides:_merged,...pref}=home.pref;
 return {...home,preferences:JSON.stringify(pref),parts:home.choice.sourceIds.length?home.choice.sourceIds:[home.id]};
}
const payloadOf228=src=>src.data||JSON.parse(src.payload||'{}');
function scopeOf228(src,u){
 const region=normalizeSavedLibraryRegion(u.searchParams.get('region'))||src.site?.base||'cn';
 return {region,version:Number(u.searchParams.get('version'))||qqSiteVersion(src.site,parseLibraryRegion164(region).base)};
}

// Fitted constants are stored as hundredths under `m` ([site,ext,hyb] or a legacy scalar).
function openApiFitted228(key){
 const data=typeof fittedConstantsData188==='function'?fittedConstantsData188():null;
 const raw=data?.m?.[key];
 return raw==null?null:fittedConstantFromHundredths188(raw,data?.src?.[key]??null);
}
function buildOpenApiChartLookup228(cat){
 const byKey=new Map(),songById=new Map();
 for(const s of (cat?.songs||[])){
  songById.set(Number(s.id),s);
  for(const d of (s.difficulties||[])){
   const k=Number(s.id)+':'+Number(d.difficulty);
   const fit=openApiFitted228(k);
   byKey.set(k,{
    id:Number(s.id),
    title:s.title,
    artist:s.artist||'',
    genre:s.genre||'',
    difficulty:Number(d.difficulty),
    level:d.level||'',
    officialConstant:Number.isFinite(d.level_value)?d.level_value:null,
    fittedConstant:fit?.hyb??fit?.site??fit?.ext??null,
    noteDesigner:d.note_designer||'',
    notes:d.notes||null,
    version:d.version||s.version||null,
    songVersion:s.version||null,
    deleted:Boolean(s.deleted||d.deleted),
    opLocked:Boolean(d.is_locked===true||d.unlocked===false)
   });
  }
 }
 return {byKey,songById};
}

function openApiGradeLabel228(score){return gradeOf(score)?.label??null;}

function buildOpenApiSpec228(origin){
 const base=(origin||'https://deepchuni.xyz').replace(/\/$/,'');
 return {
  openapi:'3.1.0',
  info:{
   title:'DeepChuni Open API',
   version:'1.0.0',
   description:'DeepChuni（CHUNITHM 中二节奏查分台）官方公开与个人认证 Open API。涵盖全区曲库、每日 IRT 拟合定数、22 代定数变迁、别名、乐曲情报、称号图鉴、角色与世界观剧情、站内/站外群体统计、排行榜，以及基于个人 API Key（Bearer / X-API-Key）的个人成绩、B50、OP、收藏品、成长快照与待打清单。'
  },
  servers:[{url:base,description:'DeepChuni Production'}],
  components:{
   securitySchemes:{
    BearerAuth:{type:'http',scheme:'bearer',bearerFormat:'dc_api_...',description:'在账号中心「开放 API 与个人密钥」生成个人 API Key，按 Authorization: Bearer dc_api_... 传入'},
    ApiKeyHeader:{type:'apiKey',in:'header',name:'X-API-Key',description:'备选请求头认证方式：X-API-Key: dc_api_...'}
   }
  },
  paths:{
   '/api/v1':{get:{tags:['Meta'],summary:'API 概览与接口目录'}},
   '/api/v1/openapi.json':{get:{tags:['Meta'],summary:'OpenAPI 3.1 JSON 规范文件'}},
   '/api/v1/songs':{get:{tags:['Public Data'],summary:'全区乐曲与谱面列表（支持按区服/版本/分类/等级/关键词筛选分页）',parameters:[{name:'region',in:'query',schema:{type:'string',enum:['cn','jp','cn_all','jp_all'],default:'cn'}},{name:'version',in:'query',schema:{type:'integer',default:24527}},{name:'genre',in:'query',schema:{type:'string'}},{name:'level',in:'query',schema:{type:'string'}},{name:'q',in:'query',schema:{type:'string'}},{name:'includeCharts',in:'query',schema:{type:'integer',enum:[0,1],default:1}},{name:'limit',in:'query',schema:{type:'integer',default:100,maximum:5000}},{name:'offset',in:'query',schema:{type:'integer',default:0}}]}},
   '/api/v1/songs/{id}':{get:{tags:['Public Data'],summary:'单曲完整档案（谱面定数 + 拟合定数 + 别名 + 曲绘地址 + 可选中日双语乐曲情报）',parameters:[{name:'id',in:'path',required:true,schema:{type:'integer'}},{name:'region',in:'query',schema:{type:'string',default:'cn_all'}},{name:'version',in:'query',schema:{type:'integer',default:24527}},{name:'includeIntel',in:'query',schema:{type:'integer',enum:[0,1],default:1}}]}},
   '/api/v1/aliases':{get:{tags:['Public Data'],summary:'乐曲别名与曲师/谱师马甲映射表',parameters:[{name:'songId',in:'query',schema:{type:'integer'}},{name:'q',in:'query',schema:{type:'string'}}]}},
   '/api/v1/fitted-constants':{get:{tags:['Public Data'],summary:'每日重算 IRT 拟合定数表（含站内/站外/混合三元组、WE 与删除曲）',parameters:[{name:'songId',in:'query',schema:{type:'integer'}},{name:'difficulty',in:'query',schema:{type:'integer',minimum:0,maximum:5}}]}},
   '/api/v1/constant-history':{get:{tags:['Public Data'],summary:'全 22 代（ORIGIN → MATE）谱面定数历史变迁',parameters:[{name:'songId',in:'query',schema:{type:'integer'}},{name:'difficulty',in:'query',schema:{type:'integer',minimum:0,maximum:4}}]}},
   '/api/v1/deleted-songs':{get:{tags:['Public Data'],summary:'历史删除曲目档案'}},
   '/api/v1/courses':{get:{tags:['Public Data'],summary:'官方段位（Course）曲目与规则数据'}},
   '/api/v1/maps':{get:{tags:['Public Data'],summary:'官方地图（Map）进度数据'}},
   '/api/v1/trophies':{get:{tags:['Public Data'],summary:'全量官方称号图鉴（支持稀有度/分类/国服/关键词分页检索）',parameters:[{name:'q',in:'query',schema:{type:'string'}},{name:'rarity',in:'query',schema:{type:'string'}},{name:'category',in:'query',schema:{type:'string'}},{name:'cnOnly',in:'query',schema:{type:'integer',enum:[0,1]}},{name:'hideDisc',in:'query',schema:{type:'integer',enum:[0,1]}},{name:'limit',in:'query',schema:{type:'integer',default:100,maximum:1000}},{name:'offset',in:'query',schema:{type:'integer',default:0}}]}},
   '/api/v1/characters':{get:{tags:['Public Data'],summary:'全量官方角色 / Avatar 目录',parameters:[{name:'q',in:'query',schema:{type:'string'}},{name:'limit',in:'query',schema:{type:'integer',default:100,maximum:2000}},{name:'offset',in:'query',schema:{type:'integer',default:0}}]}},
   '/api/v1/stories':{get:{tags:['Public Data'],summary:'世界观与角色故事典藏目录索引',parameters:[{name:'worldview',in:'query',schema:{type:'string'}},{name:'q',in:'query',schema:{type:'string'}}]}},
   '/api/v1/stories/{storyId}':{get:{tags:['Public Data'],summary:'单篇角色完整分章剧情正文（如 metaverse/Cross-the-Verse/larva）',parameters:[{name:'storyId',in:'path',required:true,schema:{type:'string'}}]}},
   '/api/v1/community':{get:{tags:['Statistics'],summary:'站内玩家群体谱面统计（R2 预聚合分桶，统一按国服定数混合 B30 区间与段位筛选）',parameters:[{name:'version',in:'query',schema:{type:'integer',default:24000}},{name:'ratingMin',in:'query',schema:{type:'number'}},{name:'ratingMax',in:'query',schema:{type:'number'}},{name:'band',in:'query',schema:{type:'integer'}},{name:'format',in:'query',schema:{type:'string',enum:['compact','full'],default:'compact'}}]}},
   '/api/v1/external-stats/chunisupport':{get:{tags:['Statistics'],summary:'站外 ChuniSupport 分段统计数据',parameters:[{name:'band',in:'query',schema:{type:'string',default:'ALL'}}]}},
   '/api/v1/external-stats/chunirec':{get:{tags:['Statistics'],summary:'站外 Chunirec 统计快照'}},
   '/api/v1/leaderboard':{get:{tags:['Statistics'],summary:'站内公开排行榜（OP / Rating / 角色等级 / 单曲）',parameters:[{name:'type',in:'query',schema:{type:'string',enum:['op','rating','character','song'],default:'op'}},{name:'limit',in:'query',schema:{type:'integer',default:50,maximum:200}}]}},
   '/api/v1/player/{handle}':{get:{tags:['Public Data'],summary:'玩家主动公开的成绩展柜数据（仅限已开启公开展柜的用户）',parameters:[{name:'handle',in:'path',required:true,schema:{type:'string'}}]}},
   '/api/v1/me':{get:{tags:['Personal (Auth)'],security:[{BearerAuth:[]},{ApiKeyHeader:[]}],summary:'当前认证账号信息、默认数据源与 Key 权限范围（profile:read）'}},
   '/api/v1/me/sources':{get:{tags:['Personal (Auth)'],security:[{BearerAuth:[]},{ApiKeyHeader:[]}],summary:'当前账号已绑定的全部数据源列表（脱敏，不含上游凭据）（profile:read）'}},
   '/api/v1/me/scores':{get:{tags:['Personal (Auth)'],security:[{BearerAuth:[]},{ApiKeyHeader:[]}],summary:'个人谱面成绩列表（含计算 Rating、OP、评级与筛选分页）（scores:read）',parameters:[{name:'sourceId',in:'query',schema:{type:'string'}},{name:'region',in:'query',schema:{type:'string',default:'cn'}},{name:'version',in:'query',schema:{type:'integer',default:24527}},{name:'difficulty',in:'query',schema:{type:'integer',minimum:0,maximum:5}},{name:'songId',in:'query',schema:{type:'integer'}},{name:'minScore',in:'query',schema:{type:'integer'}},{name:'lamp',in:'query',schema:{type:'string'}},{name:'limit',in:'query',schema:{type:'integer',default:200,maximum:5000}},{name:'offset',in:'query',schema:{type:'integer',default:0}}]}},
   '/api/v1/me/b50':{get:{tags:['Personal (Auth)'],security:[{BearerAuth:[]},{ApiKeyHeader:[]}],summary:'个人 B30 + N20（或旧框 B30）精算结果，支持官方定数与拟合定数模式（scores:read）',parameters:[{name:'sourceId',in:'query',schema:{type:'string'}},{name:'region',in:'query',schema:{type:'string',default:'cn'}},{name:'version',in:'query',schema:{type:'integer',default:24527}},{name:'fitted',in:'query',schema:{type:'integer',enum:[0,1],default:0}}]}},
   '/api/v1/me/op':{get:{tags:['Personal (Auth)'],security:[{BearerAuth:[]},{ApiKeyHeader:[]}],summary:'个人全曲 OP 总览、百分比、理论上限、所有权底板与分等级达成统计（scores:read）',parameters:[{name:'sourceId',in:'query',schema:{type:'string'}},{name:'region',in:'query',schema:{type:'string',default:'cn'}},{name:'version',in:'query',schema:{type:'integer',default:24527}}]}},
   '/api/v1/me/recents':{get:{tags:['Personal (Auth)'],security:[{BearerAuth:[]},{ApiKeyHeader:[]}],summary:'最近游玩记录（scores:read）',parameters:[{name:'sourceId',in:'query',schema:{type:'string'}}]}},
   '/api/v1/me/trophies':{get:{tags:['Personal (Auth)'],security:[{BearerAuth:[]},{ApiKeyHeader:[]}],summary:'已拥有称号列表与当前佩戴称号（collections:read）',parameters:[{name:'sourceId',in:'query',schema:{type:'string'}}]}},
   '/api/v1/me/characters':{get:{tags:['Personal (Auth)'],security:[{BearerAuth:[]},{ApiKeyHeader:[]}],summary:'已拥有角色与各角色真实等级（RANK）（collections:read）',parameters:[{name:'sourceId',in:'query',schema:{type:'string'}}]}},
   '/api/v1/me/growth':{get:{tags:['Personal (Auth)'],security:[{BearerAuth:[]},{ApiKeyHeader:[]}],summary:'成长历史快照与最近一次出勤变化明细（growth:read）',parameters:[{name:'sourceId',in:'query',schema:{type:'string'}},{name:'kind',in:'query',schema:{type:'string',enum:['snapshots','latest'],default:'snapshots'}},{name:'limit',in:'query',schema:{type:'integer',default:20,maximum:60}}]}},
   '/api/v1/me/todos':{
    get:{tags:['Personal (Auth)'],security:[{BearerAuth:[]},{ApiKeyHeader:[]}],summary:'获取个人待打清单（todos:read）'},
    post:{tags:['Personal (Auth)'],security:[{BearerAuth:[]},{ApiKeyHeader:[]}],summary:'添加或更新待打谱面（需 todos:write 权限）'}
   },
   '/api/v1/me/todos/{id}':{
    delete:{tags:['Personal (Auth)'],security:[{BearerAuth:[]},{ApiKeyHeader:[]}],summary:'删除待打清单条目（需 todos:write 权限）',parameters:[{name:'id',in:'path',required:true,schema:{type:'string'}}]}
   }
  }
 };
}

function renderOpenApiDocsHtml228(origin){
 const base=(origin||'https://deepchuni.xyz').replace(/\/$/,'');
 const rev=typeof BUILD_INFO!=='undefined'?(BUILD_INFO.appRevision||'v230'):'v230';
 return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>DeepChuni 开放 API 文档（Open API v1）</title>
<style>
:root{
 --bg:#f5f8fc;--surface:#ffffff;--surface-2:#f1f5f9;--surface-3:#e8eff7;--ink:#0f172a;--ink-2:#334155;--muted:#64748b;
 --line:#e2e8f0;--line-strong:#cbd5e1;--accent:#0284c7;--accent-text:#0369a1;--accent-soft:#e0f2fe;--green:#059669;--green-soft:#d1fae5;
 --amber:#b45309;--amber-soft:#fef3c7;--red:#dc2626;--red-soft:#fee2e2;--code-bg:#0f172a;--code-ink:#e2e8f0;
 --radius:14px;--shadow:0 1px 2px rgba(15,23,42,.04),0 6px 20px rgba(15,23,42,.04);
}
@media(prefers-color-scheme:dark){
 :root{
  --bg:#0b1120;--surface:#111827;--surface-2:#1e293b;--surface-3:#243247;--ink:#f8fafc;--ink-2:#cbd5e1;--muted:#94a3b8;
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
.topbar-in{max-width:1280px;margin:0 auto;padding:10px 20px;display:flex;align-items:center;justify-content:space-between;gap:12px}
.brand{display:flex;align-items:center;gap:8px;font-weight:800;font-size:1rem;min-width:0;white-space:nowrap}
.brand-title{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pill{display:inline-flex;align-items:center;padding:2px 9px;border-radius:999px;font-size:.75rem;font-weight:700;line-height:1.35;white-space:nowrap;flex:0 0 auto}
.pill.pub{background:var(--green-soft);color:var(--green)}
.pill.auth{background:var(--amber-soft);color:var(--amber)}
.pill.ver{background:var(--accent-soft);color:var(--accent-text)}
.top-links{display:flex;gap:8px;align-items:center;flex:0 0 auto}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-block-size:34px;padding:6px 13px;border-radius:10px;border:1px solid var(--line-strong);background:var(--surface);color:var(--ink);font-family:inherit;font-size:.8125rem;font-weight:650;line-height:1.25;white-space:nowrap;cursor:pointer;transition:border-color .15s,color .15s,opacity .15s}
.btn:hover{border-color:var(--accent);color:var(--accent-text);text-decoration:none}
.btn.primary{background:var(--accent);border-color:var(--accent);color:#fff}
.btn.primary:hover{opacity:.92;color:#fff}
.layout{max-width:1280px;margin:0 auto;padding:22px 20px 64px;display:grid;grid-template-columns:248px minmax(0,1fr);gap:24px;align-items:start}
.toc{position:sticky;top:68px;background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);padding:14px 12px;box-shadow:var(--shadow)}
.toc h3{margin:0 0 8px;padding:0 8px;font-size:.75rem;letter-spacing:.06em;color:var(--muted);font-weight:700}
.toc-list{display:grid;gap:2px}
.toc a{display:block;padding:6px 9px;border-radius:8px;font-size:.8125rem;line-height:1.35;color:var(--ink-2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.toc a:hover{background:var(--surface-2);text-decoration:none;color:var(--accent-text)}
.main{display:grid;gap:18px;min-width:0}
.card{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);padding:20px 22px;min-width:0;box-shadow:var(--shadow);scroll-margin-top:70px}
.card h1{margin:0 0 8px;font-size:clamp(1.375rem,1.1rem + 1vw,1.625rem);line-height:1.25;text-wrap:balance}
.card h2{margin:0 0 12px;font-size:1.125rem;line-height:1.35;display:flex;align-items:center;gap:8px;flex-wrap:wrap;text-wrap:balance}
.card h3{margin:16px 0 8px;font-size:.9375rem;line-height:1.4;color:var(--ink)}
.card p{margin:0 0 10px;text-wrap:pretty;overflow-wrap:break-word}
.card p:last-child{margin-bottom:0}
.card ol{margin:0 0 12px;padding-inline-start:1.35rem;display:grid;gap:6px}
.card li{overflow-wrap:break-word;text-wrap:pretty}
.muted{color:var(--muted);font-size:.84375rem}
.grid-2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:14px}
.stat-box{background:var(--surface-2);border:1px solid var(--line);border-radius:11px;padding:12px 14px;display:grid;gap:6px;align-content:start;min-width:0}
.stat-box b{display:block;font-size:.875rem;line-height:1.3;color:var(--ink)}
.stat-box .base-url{justify-self:start;max-width:100%;overflow-wrap:anywhere;font-size:.8125rem;padding:3px 8px;background:var(--surface);border:1px solid var(--line)}
.stat-box small{display:block;color:var(--muted);font-size:.8125rem;line-height:1.5;overflow-wrap:break-word}
.rate-list{display:grid;gap:4px;font-variant-numeric:tabular-nums}
.rate-row{display:flex;align-items:baseline;justify-content:space-between;gap:8px;font-size:.8125rem;color:var(--ink-2)}
.rate-row span:first-child{color:var(--muted);white-space:nowrap}
.table-wrap{container-type:inline-size;overflow-x:auto;border:1px solid var(--line);border-radius:11px;background:var(--surface)}
.table-wrap:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
table{width:100%;border-collapse:separate;border-spacing:0;font-size:.84375rem;line-height:1.55}
th,td{padding:11px 12px;border-bottom:1px solid var(--line);text-align:start;vertical-align:top;overflow-wrap:break-word}
tbody tr:last-child td{border-bottom:0}
tbody tr:hover td{background:color-mix(in srgb,var(--accent) 3.5%,transparent)}
th{background:var(--surface-2);font-size:.75rem;color:var(--muted);font-weight:700;white-space:nowrap;text-wrap:balance}
code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:.78125rem;background:var(--surface-2);color:var(--ink);padding:2px 6px;border-radius:6px;white-space:nowrap}
code.code-wrap{white-space:normal;overflow-wrap:break-word;word-break:normal}
pre{margin:10px 0;background:var(--code-bg);color:var(--code-ink);padding:14px 16px;border-radius:10px;overflow-x:auto;font:12.5px/1.6 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
pre code{background:none;padding:0;color:inherit;white-space:pre;font-size:inherit}
.method{display:inline-flex;align-items:center;justify-content:center;min-inline-size:50px;padding:2px 8px;border-radius:6px;font:800 .6875rem/1.4 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.03em;white-space:nowrap}
.method.GET{background:var(--green-soft);color:var(--green)}
.method.POST{background:var(--accent-soft);color:var(--accent-text)}
.method.DELETE{background:var(--red-soft);color:var(--red)}
.ep-table th:nth-child(1),.ep-table td:nth-child(1){width:74px;white-space:nowrap}
.ep-table th:nth-child(2),.ep-table td:nth-child(2){white-space:nowrap}
.ep-path{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-weight:700;font-size:.8125rem;color:var(--ink);white-space:nowrap}
.ep-table.ep-public td:nth-child(3){min-width:210px;max-width:300px}
.ep-table.ep-personal td:nth-child(3){white-space:nowrap;width:138px}
.scope-table td:nth-child(1),.scope-table td:nth-child(2){white-space:nowrap}
.media-table td:nth-child(1){white-space:nowrap;font-weight:600}
.media-table td:nth-child(2){white-space:nowrap}
.param-sep{color:var(--muted)}
.try-grid{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;margin-top:10px}
.try-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px}
label.fld{display:grid;gap:5px;font-size:.8125rem;font-weight:650;color:var(--ink-2);min-width:0}
input,select{width:100%;min-width:0;min-block-size:38px;padding:8px 11px;border-radius:9px;border:1px solid var(--line-strong);background:var(--bg);color:var(--ink);font:inherit;font-size:.84375rem;line-height:1.4}
.try-out{margin-top:12px;max-height:360px;overflow:auto}
.try-meta{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:10px;font-size:.8125rem;color:var(--muted);font-variant-numeric:tabular-nums}

/* Container-query responsive stacked cards for narrow viewports (0 horizontal overflow) */
@container (inline-size < 680px){
 .ep-table,.ep-table thead,.ep-table tbody,.ep-table tr,.ep-table td{display:block;width:100%}
 .ep-table thead{display:none}
 .ep-table tbody tr{display:grid;grid-template-columns:auto minmax(0,1fr);gap:6px 8px;padding:12px;border-bottom:1px solid var(--line);align-items:baseline}
 .ep-table tbody tr:last-child{border-bottom:0}
 .ep-table td{padding:0;border:0;width:auto!important;min-width:0!important;max-width:none!important}
 .ep-table td:nth-child(1){grid-column:1;grid-row:1;align-self:center}
 .ep-table td:nth-child(2){grid-column:2;grid-row:1;white-space:normal;overflow-wrap:anywhere;line-height:1.4;align-self:center}
 .ep-table td:nth-child(3){grid-column:1 / -1;grid-row:2;white-space:normal;font-size:.8125rem;color:var(--ink-2);line-height:1.65}
 .ep-table td:nth-child(4){grid-column:1 / -1;grid-row:3;font-size:.8125rem;color:var(--ink-2);line-height:1.6}
 .ep-table td[data-label]::before{content:attr(data-label);display:inline-block;margin-inline-end:6px;padding:1px 6px;border-radius:5px;background:var(--surface-2);color:var(--muted);font-size:.71875rem;font-weight:700;vertical-align:1px}
}
@container (inline-size < 540px){
 .stack-table,.stack-table thead,.stack-table tbody,.stack-table tr,.stack-table td{display:block;width:100%}
 .stack-table thead{display:none}
 .stack-table tbody tr{display:grid;gap:5px;padding:11px 12px;border-bottom:1px solid var(--line)}
 .stack-table tbody tr:last-child{border-bottom:0}
 .stack-table td{padding:0;border:0;white-space:normal!important;font-size:.8125rem}
 .stack-table td[data-label]::before{content:attr(data-label) "：";color:var(--muted);font-weight:700;font-size:.75rem}
 .stack-table td code{white-space:normal;overflow-wrap:anywhere}
}

@media(max-width:960px){
 .layout{grid-template-columns:minmax(0,1fr);padding:14px 12px 48px;gap:14px}
 .toc{position:static;padding:10px 12px;min-width:0;max-width:100%}
 .toc h3{display:none}
 .toc-list{display:flex;flex-wrap:nowrap;overflow-x:auto;max-width:100%;gap:6px;scrollbar-width:none;-webkit-overflow-scrolling:touch;padding-bottom:2px}
 .toc-list::-webkit-scrollbar{display:none}
 .toc a{flex:0 0 auto;background:var(--surface-2);border:1px solid var(--line);padding:5px 10px;border-radius:999px;font-size:.78125rem}
}
@media(max-width:640px){
 .topbar-in{padding:9px 12px;gap:8px}
 .brand{font-size:.9375rem;gap:6px}
 .brand-sub{display:none}
 .pill.ver{padding:2px 7px;font-size:.6875rem}
 .btn{padding:5px 10px;font-size:.75rem;min-block-size:32px}
 .card{padding:15px 14px;border-radius:12px}
 .grid-2,.try-row,.try-grid{grid-template-columns:1fr}
 .rate-row{flex-wrap:wrap}
}
</style>
</head>
<body>
<header class="topbar">
 <div class="topbar-in">
  <div class="brand">
   <span class="brand-title">DeepChuni <span class="brand-sub">开放 </span>API<span class="brand-sub"> 文档</span></span>
   <span class="pill ver">v1</span>
  </div>
  <div class="top-links">
   <a class="btn" href="/api/v1/openapi.json" target="_blank" rel="noopener">OpenAPI<span class="brand-sub"> JSON</span></a>
   <a class="btn primary" href="/">返回主站</a>
  </div>
 </div>
</header>

<div class="layout">
 <nav class="toc" aria-label="文档目录">
  <h3>目录导航</h3>
  <div class="toc-list">
   <a href="#overview">1. 概览与基础地址</a>
   <a href="#auth">2. 认证方式（Auth）</a>
   <a href="#public-catalog">3. 公开 · 曲库与定数</a>
   <a href="#public-lore">4. 公开 · 情报/称号/角色/剧情</a>
   <a href="#public-stats">5. 公开 · 统计/榜单/展柜</a>
   <a href="#public-media">6. 静态图像资源地址</a>
   <a href="#personal-api">7. 个人接口（/me/*）</a>
   <a href="#examples">8. 调用示例（cURL/JS/Py）</a>
   <a href="#playground">9. 在线接口调试</a>
  </div>
 </nav>

 <main class="main">
  <section class="card" id="overview">
   <h1>DeepChuni Open API v1</h1>
   <p class="muted">面向个人脚本、桌面小组件、QQ 机器人及社区开发者的统一 REST JSON 接口。支持全站公开曲库、拟合定数、情报、称号、剧情与统计，以及基于个人 API Key 的成绩、B50、OP、收藏品与待打清单访问。</p>
   <div class="grid-2">
    <div class="stat-box">
     <b>Base URL</b>
     <code class="base-url">${base}</code>
     <small>全接口支持 HTTPS、UTF-8 JSON 与 CORS（<code>*</code>）</small>
    </div>
    <div class="stat-box">
     <b>限流策略（Rate Limit）</b>
     <div class="rate-list">
      <div class="rate-row"><span>公开接口（按 IP）</span><code>60 次/分钟</code></div>
      <div class="rate-row"><span>个人接口（按 API Key）</span><code>120 次/分钟</code></div>
     </div>
    </div>
   </div>
  </section>

  <section class="card" id="auth">
   <h2>2. 认证方式（Personal Auth） <span class="pill auth">个人接口必填</span></h2>
   <p>所有 <code>/api/v1/me/*</code> 个人数据接口都需要携带个人 API Key（格式以 <code>dc_api_</code> 开头）。</p>
   <h3>如何获取个人 API Key</h3>
   <ol>
    <li>登录 <a href="/">DeepChuni 主站</a>，点击右上角用户名打开 <strong>「账号中心」</strong>。</li>
    <li>在 <strong>「开放 API 与个人密钥」</strong> 卡片中点击 <strong>「生成个人密钥」</strong>（默认仅授只读权限；如需增删待打清单，可勾选 <code>todos:write</code>）。</li>
    <li>完整密钥仅在生成时展示一次，请立即复制保存；如泄露可随时在账号中心 <strong>重新生成</strong> 或 <strong>撤销</strong>，旧密钥即时失效。</li>
   </ol>
   <h3>支持以下两种请求头（任选其一）</h3>
   <pre><code>Authorization: Bearer dc_api_你的个人密钥
# 或
X-API-Key: dc_api_你的个人密钥</code></pre>
   <h3 id="scopes-title">权限范围（Scopes）</h3>
   <div class="table-wrap" tabindex="0" role="region" aria-labelledby="scopes-title">
    <table class="stack-table">
     <thead><tr><th>Scope</th><th>默认包含</th><th>说明</th></tr></thead>
     <tbody>
      <tr><td data-label="Scope"><code>profile:read</code></td><td data-label="默认包含">是</td><td data-label="说明">读取账号基础资料与已绑定数据源列表（脱敏，绝不返回落雪/水鱼 OAuth 凭据）</td></tr>
      <tr><td data-label="Scope"><code>scores:read</code></td><td data-label="默认包含">是</td><td data-label="说明">读取成绩列表、B50 精算、全曲 OP 汇总与最近游玩记录</td></tr>
      <tr><td data-label="Scope"><code>collections:read</code></td><td data-label="默认包含">是</td><td data-label="说明">读取已拥有称号列表与已拥有角色真实等级（RANK）</td></tr>
      <tr><td data-label="Scope"><code>growth:read</code></td><td data-label="默认包含">是</td><td data-label="说明">读取成长历史快照与最近一次出勤变化明细</td></tr>
      <tr><td data-label="Scope"><code>todos:read</code></td><td data-label="默认包含">是</td><td data-label="说明">读取个人待打清单</td></tr>
      <tr><td data-label="Scope"><code>todos:write</code></td><td data-label="默认包含">可选</td><td data-label="说明">允许通过 <code>POST</code> / <code>DELETE</code> <code>/api/v1/me/todos</code> 新增、更新或删除待打谱面</td></tr>
     </tbody>
    </table>
   </div>
   <h3>统一错误格式</h3>
   <pre><code>{
  "ok": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "需要个人 API Key，请通过 Authorization: Bearer dc_api_... 或 X-API-Key 请求头传入",
    "status": 401
  }
}</code></pre>
  </section>

  <section class="card" id="public-catalog">
   <h2 id="public-catalog-title">3. 公开资源 · 曲库、定数与别名 <span class="pill pub">免认证</span></h2>
   <div class="table-wrap" tabindex="0" role="region" aria-labelledby="public-catalog-title">
    <table class="ep-table ep-public">
     <thead><tr><th>方法</th><th>路径</th><th>主要参数</th><th>返回资源说明</th></tr></thead>
     <tbody>
      <tr><td><span class="method GET">GET</span></td><td class="ep-path">/api/v1/songs</td><td data-label="参数"><code>region</code> (<code>cn</code>/<code>jp</code>/<code>cn_all</code>/<code>jp_all</code>)、<code>version</code> (默认 <code>24527</code>)、<code>genre</code>、<code>level</code>、<code>q</code>、<code>includeCharts=1|0</code>、<code>limit</code>、<code>offset</code></td><td data-label="说明">全区乐曲目录与各难度定数/物量/谱师，支持分页与检索</td></tr>
      <tr><td><span class="method GET">GET</span></td><td class="ep-path">/api/v1/songs/{id}</td><td data-label="参数"><code>region</code> (默认 <code>cn_all</code>)、<code>version</code>、<code>includeIntel=1|0</code></td><td data-label="说明">单曲完整档案：全部难度谱面、官方定数、<strong>拟合定数</strong>、别名、删曲状态、曲绘 URL 及中日双语乐曲情报</td></tr>
      <tr><td><span class="method GET">GET</span></td><td class="ep-path">/api/v1/aliases</td><td data-label="参数"><code>songId</code>、<code>q</code></td><td data-label="说明">全量乐曲别名与曲师/谱师马甲群组</td></tr>
      <tr><td><span class="method GET">GET</span></td><td class="ep-path">/api/v1/fitted-constants</td><td data-label="参数"><code>songId</code>、<code>difficulty</code> (<code>0–5</code>)、<code>limit</code>、<code>offset</code></td><td data-label="说明">每日重算的分层 IRT 拟合定数（含 <code>site</code> 站内 / <code>ext</code> 站外 / <code>hyb</code> 混合 / <code>src</code> 位掩码，覆盖 2,651+ 谱含 WE 与删除曲）</td></tr>
      <tr><td><span class="method GET">GET</span></td><td class="ep-path">/api/v1/constant-history</td><td data-label="参数"><code>songId</code>、<code>difficulty</code> (<code>0–4</code>)</td><td data-label="说明">全 22 代（<code>ORIGIN</code> → <code>MATE</code>）官方定数变迁时间轴；不传 <code>songId</code> 时返回 22 代版本元信息</td></tr>
      <tr><td><span class="method GET">GET</span></td><td class="ep-path">/api/v1/deleted-songs</td><td data-label="参数">无</td><td data-label="说明">历史已删除曲目完整档案（含国服 / 日服）</td></tr>
      <tr><td><span class="method GET">GET</span></td><td class="ep-path">/api/v1/courses</td><td data-label="参数">无</td><td data-label="说明">各版本官方段位（Course）曲目与血槽规则</td></tr>
      <tr><td><span class="method GET">GET</span></td><td class="ep-path">/api/v1/maps</td><td data-label="参数">无</td><td data-label="说明">官方地图（Map）格数与奖励进度数据</td></tr>
     </tbody>
    </table>
   </div>
  </section>

  <section class="card" id="public-lore">
   <h2 id="public-lore-title">4. 公开资源 · 情报、称号、角色与剧情 <span class="pill pub">免认证</span></h2>
   <div class="table-wrap" tabindex="0" role="region" aria-labelledby="public-lore-title">
    <table class="ep-table ep-public">
     <thead><tr><th>方法</th><th>路径</th><th>主要参数</th><th>返回资源说明</th></tr></thead>
     <tbody>
      <tr><td><span class="method GET">GET</span></td><td class="ep-path">/api/v1/trophies</td><td data-label="参数"><code>q</code>、<code>rarity</code> (<code>normal</code>/<code>silver</code>/<code>gold</code>/<code>platina</code>/<code>rainbow</code>/<code>ultima</code>/<code>special</code>)、<code>category</code>、<code>cnOnly=1</code>、<code>hideDisc=1</code>、<code>limit</code>、<code>offset</code></td><td data-label="说明">全量官方称号图鉴（名称、稀有度、中/日获取条件、关联曲目 ID、绝版/国服状态）</td></tr>
      <tr><td><span class="method GET">GET</span></td><td class="ep-path">/api/v1/characters</td><td data-label="参数"><code>q</code>、<code>limit</code>、<code>offset</code></td><td data-label="说明">全量官方角色 / Avatar 目录（ID、日/中文名、版本、立绘路径）</td></tr>
      <tr><td><span class="method GET">GET</span></td><td class="ep-path">/api/v1/stories</td><td data-label="参数"><code>worldview</code>、<code>q</code></td><td data-label="说明">11 大世界观与 405 篇角色故事典藏目录索引（含章数 <code>epCount</code> 与角色关联）</td></tr>
      <tr><td><span class="method GET">GET</span></td><td class="ep-path">/api/v1/stories/{storyId}</td><td data-label="参数">路径如 <code class="code-wrap">metaverse/Cross-the-Verse/larva</code></td><td data-label="说明">单篇角色完整设定卡与全部章节正文（如拉尔瓦 8 章完整剧情）</td></tr>
     </tbody>
    </table>
   </div>
  </section>

  <section class="card" id="public-stats">
   <h2 id="public-stats-title">5. 公开资源 · 群体统计、排行榜与展柜 <span class="pill pub">免认证</span></h2>
   <div class="table-wrap" tabindex="0" role="region" aria-labelledby="public-stats-title">
    <table class="ep-table ep-public">
     <thead><tr><th>方法</th><th>路径</th><th>主要参数</th><th>返回资源说明</th></tr></thead>
     <tbody>
      <tr><td><span class="method GET">GET</span></td><td class="ep-path">/api/v1/community</td><td data-label="参数"><code>version=24000</code>、<code>ratingMin</code>、<code>ratingMax</code>、<code>band</code>、<code>format=compact|full</code></td><td data-label="说明">站内玩家群体谱面统计（R2 预聚合分桶加速，统一按国服 X-VERSE-X 曲库定数 B30 分段，含游玩人数、均分、B30 采用数（b30_count，回填期间可能为空，采用率分母为 sampleCount）、B50 采用数（best_count）、MAX/SSS+/SSS/SS+/SS/FC/AJ/AJC 分布）</td></tr>
      <tr><td><span class="method GET">GET</span></td><td class="ep-path">/api/v1/external-stats/chunisupport</td><td data-label="参数"><code>band</code> (<code>ALL</code> 或 <code>15.0</code>–<code>17.7</code>)</td><td data-label="说明">站外 ChuniSupport 按 Rating 分段的谱面统计数据</td></tr>
      <tr><td><span class="method GET">GET</span></td><td class="ep-path">/api/v1/external-stats/chunirec</td><td data-label="参数">无</td><td data-label="说明">站外 Chunirec 统计快照</td></tr>
      <tr><td><span class="method GET">GET</span></td><td class="ep-path">/api/v1/leaderboard</td><td data-label="参数"><code>type</code> (<code>op</code>/<code>rating</code>/<code>character</code>/<code>song</code>)、<code>limit</code> (最大 <code>200</code>)</td><td data-label="说明">站内公开排行榜（仅包含未退出的有效样本玩家）</td></tr>
      <tr><td><span class="method GET">GET</span></td><td class="ep-path">/api/v1/player/{handle}</td><td data-label="参数">路径参数：玩家自设公开 handle</td><td data-label="说明">玩家主动开启的公开成绩展柜（B50 高光、OP、置顶代表作）；未公开用户返回 404</td></tr>
     </tbody>
    </table>
   </div>
  </section>

  <section class="card" id="public-media">
   <h2 id="public-media-title">6. 公开静态图像资源地址 <span class="pill pub">免认证</span></h2>
   <div class="table-wrap" tabindex="0" role="region" aria-labelledby="public-media-title">
    <table class="stack-table media-table">
     <thead><tr><th>资源类型</th><th>URL 模板</th><th>说明</th></tr></thead>
     <tbody>
      <tr><td data-label="资源类型">乐曲曲绘（WebP/PNG）</td><td data-label="URL 模板"><code>${base}/jacket/{songId}</code></td><td data-label="说明">例如 <code>/jacket/1045</code>，内置 WebP 缩略图与 R2 缓存</td></tr>
      <tr><td data-label="资源类型">角色立绘 / 头像</td><td data-label="URL 模板"><code>${base}/theme/{avatarId}</code><br><code>${base}/theme/{avatarId}?head=1</code></td><td data-label="说明"><code>avatarId</code> 可从 <code>/api/v1/characters</code> 获取；加 <code>?head=1</code> 返回头像裁剪版</td></tr>
      <tr><td data-label="资源类型">官方版本图章称号</td><td data-label="URL 模板"><code>${base}/game-art/trophy/{trophyId}</code></td><td data-label="说明">官方图片称号（如 Legend / Tribute / Spirit 系列）</td></tr>
     </tbody>
    </table>
   </div>
  </section>

  <section class="card" id="personal-api">
   <h2 id="personal-api-title">7. 个人认证接口（/api/v1/me/*） <span class="pill auth">需要 API Key</span></h2>
   <p class="muted">不传 <code>sourceId</code> 时，成绩、B50、OP 和成长记录与你的主站首页一致（数据源、合并方式和手动成绩都相同）；不传 <code>region</code>、<code>version</code> 时使用该档案在主站的区服和定数版本；如需指定特定数据源（落雪 / 水鱼 / 直连），先调 <code>/api/v1/me/sources</code> 获取 <code>id</code> 后通过 <code>?sourceId=...</code> 传入。</p>
   <div class="table-wrap" tabindex="0" role="region" aria-labelledby="personal-api-title">
    <table class="ep-table ep-personal">
     <thead><tr><th>方法</th><th>路径</th><th>所需权限</th><th>主要参数与返回内容</th></tr></thead>
     <tbody>
      <tr><td><span class="method GET">GET</span></td><td class="ep-path">/api/v1/me</td><td data-label="权限"><code>profile:read</code></td><td data-label="说明">账号 ID、用户名、显示名、当前激活数据源摘要、当前 Key 权限列表与创建时间</td></tr>
      <tr><td><span class="method GET">GET</span></td><td class="ep-path">/api/v1/me/sources</td><td data-label="权限"><code>profile:read</code></td><td data-label="说明">全部已绑定数据源（provider、昵称、好友码、分数条数、上次同步时间、样本纳入状态；绝不含上游 Token）</td></tr>
      <tr><td><span class="method GET">GET</span></td><td class="ep-path">/api/v1/me/scores</td><td data-label="权限"><code>scores:read</code></td><td data-label="说明">个人成绩明细（含曲名、定数、单曲 Rating、单曲 OP、评级、FC/AJ/AJC、Full Chain）。支持 <code>sourceId</code>、<code>region</code>、<code>version</code>、<code>difficulty</code>、<code>songId</code>、<code>minScore</code>、<code>lamp</code>、<code>limit</code>、<code>offset</code></td></tr>
      <tr><td><span class="method GET">GET</span></td><td class="ep-path">/api/v1/me/b50</td><td data-label="权限"><code>scores:read</code></td><td data-label="说明">精算 <strong>B30 + N20</strong>（或旧框 B30）、个人总 Rating、B30 均分、N20 均分、Rating 段位。支持 <code>sourceId</code>、<code>region</code>、<code>version</code>、<code>fitted=1</code>（拟合定数模式）</td></tr>
      <tr><td><span class="method GET">GET</span></td><td class="ep-path">/api/v1/me/op</td><td data-label="权限"><code>scores:read</code></td><td data-label="说明">全曲玩家 OP、理论上限 OP、OP 达成百分比、已获得所有权底板、评级/点灯统计与按等级汇总</td></tr>
      <tr><td><span class="method GET">GET</span></td><td class="ep-path">/api/v1/me/recents</td><td data-label="权限"><code>scores:read</code></td><td data-label="说明">最近游玩记录（支持 <code>sourceId</code>）</td></tr>
      <tr><td><span class="method GET">GET</span></td><td class="ep-path">/api/v1/me/trophies</td><td data-label="权限"><code>collections:read</code></td><td data-label="说明">当前佩戴称号 + 已持久化保存的全部已拥有称号列表（支持 <code>sourceId</code>）</td></tr>
      <tr><td><span class="method GET">GET</span></td><td class="ep-path">/api/v1/me/characters</td><td data-label="权限"><code>collections:read</code></td><td data-label="说明">当前装备角色 + 全部已拥有角色及各角色真实等级 RANK（支持 <code>sourceId</code>，直连同步最全）</td></tr>
      <tr><td><span class="method GET">GET</span></td><td class="ep-path">/api/v1/me/growth</td><td data-label="权限"><code>growth:read</code></td><td data-label="说明">成长历史快照列表（<code>kind=snapshots&amp;limit=20</code>）或最近一次出勤变化明细（<code>kind=latest</code>）</td></tr>
      <tr><td><span class="method GET">GET</span></td><td class="ep-path">/api/v1/me/todos</td><td data-label="权限"><code>todos:read</code></td><td data-label="说明">获取个人待打谱面清单</td></tr>
      <tr><td><span class="method POST">POST</span></td><td class="ep-path">/api/v1/me/todos</td><td data-label="权限"><code>todos:write</code></td><td data-label="说明">新增或更新待打谱面，JSON Body：<code class="code-wrap">{"songId": 1045, "difficulty": 3, "targetType": "score", "targetValue": 1007500, "note": "冲SSS"}</code></td></tr>
      <tr><td><span class="method DELETE">DELETE</span></td><td class="ep-path">/api/v1/me/todos/{id}</td><td data-label="权限"><code>todos:write</code></td><td data-label="说明">删除指定 ID 的待打清单项</td></tr>
     </tbody>
    </table>
   </div>
  </section>

  <section class="card" id="examples">
   <h2>8. 快速调用示例</h2>
   <h3>cURL（获取个人 B50 与公开单曲详情）</h3>
   <pre><code># 公开接口：查单曲 + 拟合定数 + 乐曲情报
curl "${base}/api/v1/songs/1045?includeIntel=1"

# 个人认证接口：查个人 B50（支持 Bearer 或 X-API-Key）
curl -H "Authorization: Bearer dc_api_你的个人密钥" \\
  "${base}/api/v1/me/b50?region=cn&amp;version=24527"</code></pre>
   <h3>JavaScript (fetch)</h3>
   <pre><code>const res = await fetch("${base}/api/v1/me/op", {
  headers: { Authorization: "Bearer dc_api_你的个人密钥" }
});
const data = await res.json();
console.log("玩家 OP:", data.op, "/", data.maxOp, data.opPercent + "%");</code></pre>
   <h3>Python (requests)</h3>
   <pre><code>import requests

r = requests.get(
    "${base}/api/v1/me/b50",
    headers={"X-API-Key": "dc_api_你的个人密钥"},
    params={"region": "cn", "version": 24527},
    timeout=10,
)
print(r.json())</code></pre>
  </section>

  <section class="card" id="playground">
   <h2>9. 在线接口调试（Try It）</h2>
   <p class="muted">直接在此测试任意公开或个人接口。个人 API Key 仅在当前页面内存中发送请求，不会上传到第三方或写入本地存储。</p>
   <div class="try-row">
    <label class="fld">快捷预设接口
     <select id="tryPreset228">
      <option value="/api/v1">GET /api/v1（接口概览）</option>
      <option value="/api/v1/songs?region=cn&limit=5">GET /api/v1/songs（国服曲库前 5 首）</option>
      <option value="/api/v1/songs/1045?includeIntel=1">GET /api/v1/songs/1045（单曲 + 拟合定数 + 情报）</option>
      <option value="/api/v1/trophies?q=ALL%20JUSTICE&limit=5">GET /api/v1/trophies（称号搜索）</option>
      <option value="/api/v1/stories/metaverse/Cross-the-Verse/larva">GET /api/v1/stories/.../larva（拉尔瓦 8 章剧情）</option>
      <option value="/api/v1/community?version=24000&ratingMin=16.5&ratingMax=17.8&format=compact">GET /api/v1/community（站内统计 16.5-17.8）</option>
      <option value="/api/v1/leaderboard?type=op&limit=10">GET /api/v1/leaderboard（OP 排行榜前 10）</option>
      <option value="/api/v1/me">GET /api/v1/me（需 API Key · 个人账号）</option>
      <option value="/api/v1/me/b50">GET /api/v1/me/b50（需 API Key · 个人 B50）</option>
      <option value="/api/v1/me/op">GET /api/v1/me/op（需 API Key · 个人全曲 OP）</option>
      <option value="/api/v1/me/trophies">GET /api/v1/me/trophies（需 API Key · 已拥有称号）</option>
      <option value="/api/v1/me/characters">GET /api/v1/me/characters（需 API Key · 全角色等级）</option>
     </select>
    </label>
    <label class="fld">个人 API Key（公开接口可留空）
     <input id="tryKey228" type="password" autocomplete="off" placeholder="dc_api_...">
    </label>
   </div>
   <div class="try-grid">
    <input id="tryPath228" type="text" value="/api/v1" aria-label="请求路径">
    <button type="button" class="btn primary" id="trySendBtn228">发送 GET 请求</button>
   </div>
   <div class="try-meta" id="tryMeta228">准备就绪 · 点击「发送 GET 请求」查看实时返回</div>
   <pre class="try-out"><code id="tryOut228">{}</code></pre>
  </section>
 </main>
</div>
<script src="/api-docs.js?v=${rev}" defer></script>
</body>
</html>`;
}

async function handleOpenApiRoutes228(request,env,u,ctx,path,method){
 // 1. Documentation page & strict-CSP external JS
 if(path==='/api-docs'||path==='/api-docs/'){
  if(!['GET','HEAD'].includes(method))return new Response('Method Not Allowed',{status:405});
  const html=renderOpenApiDocsHtml228(env.PUBLIC_ORIGIN||u.origin);
  return new Response(method==='HEAD'?null:html,{
   status:200,
   headers:{
    ...security,
    'content-type':'text/html; charset=utf-8',
    'cache-control':'public, max-age=120'
   }
  });
 }
 if(path==='/api-docs.js'&&['GET','HEAD'].includes(method)){
  const a=typeof ASSETS!=='undefined'?ASSETS['open-api-docs-js']:null;
  if(a){
   const rawBytes=Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0));
   return new Response(method==='HEAD'?null:rawBytes,{
    status:200,
    headers:{
     ...security,
     'content-type':'text/javascript; charset=utf-8',
     'cache-control':'public, max-age=86400'
    }
   });
  }
 }

 // 2. Personal API Key management endpoints (Website session cookie auth)
 if(path==='/api/open-api/key'){
  const user=await session(request,env);
  if(method==='GET'){
   const meta=await getOpenApiKeyMeta228(user.id,env);
   const active=Boolean(meta&&!meta.revoked&&meta.mask);
   return json({
    hasKey:active,
    mask:active?meta.mask:null,
    scopes:active?(meta.scopes||OPEN_API_READ_SCOPES228):[],
    allowTodoWrite:active&&Array.isArray(meta.scopes)&&meta.scopes.includes('todos:write'),
    label:active?(meta.label||''):'',
    createdAt:active?(meta.createdAt||null):null,
    lastUsedAt:active?(meta.lastUsedAt||null):null,
    docsUrl:'/api-docs'
   },200,{'Cache-Control':'no-store'});
  }
  if(method==='POST'){
   const b=await body(request,4096).catch(()=>({}));
   const issued=await issueOpenApiKey228(user,env,{allowTodoWrite:Boolean(b?.allowTodoWrite),label:b?.label||''});
   return json({ok:true,apiKey:issued.apiKey,meta:issued.meta,docsUrl:'/api-docs'},201,{'Cache-Control':'no-store'});
  }
  if(method==='DELETE'){
   await revokeOpenApiKey228(user,env);
   return json({ok:true,revoked:true},200,{'Cache-Control':'no-store'});
  }
  return json({error:'方法不支持'},405);
 }

 // 3. Open API v1 (/api/v1 & /api/v1/*)
 if(path!=='/api/v1'&&!path.startsWith('/api/v1/'))return null;
 if(method==='OPTIONS')return new Response(null,{status:204,headers:openApiCorsHeaders228()});

 const isPersonal=path==='/api/v1/me'||path.startsWith('/api/v1/me/');
 const origin=(env.PUBLIC_ORIGIN||u.origin).replace(/\/$/,'');

 // Ensure live fitted constants & R2 catalog data are loaded
 if(typeof ensureLiveCatalogData223==='function')await ensureLiveCatalogData223(env,ctx).catch(()=>{});
 if(typeof ensureLiveFittedConstants188==='function')await ensureLiveFittedConstants188(env).catch(()=>{});

 // 3a. Personal Authenticated Routes (/api/v1/me/*)
 if(isPersonal){
  let requiredScope='profile:read';
  if(path.startsWith('/api/v1/me/scores')||path.startsWith('/api/v1/me/b50')||path.startsWith('/api/v1/me/op')||path.startsWith('/api/v1/me/recents'))requiredScope='scores:read';
  else if(path.startsWith('/api/v1/me/trophies')||path.startsWith('/api/v1/me/characters'))requiredScope='collections:read';
  else if(path.startsWith('/api/v1/me/growth')||path.startsWith('/api/v1/me/annual'))requiredScope='growth:read';
  else if(path.startsWith('/api/v1/me/todos'))requiredScope=(method==='GET'?'todos:read':'todos:write');

  const auth=await authenticateOpenApi228(request,env,ctx,requiredScope);
  if(!auth.ok)return openApiError228(auth.message,auth.status,auth.code);

  const rl=openApiCheckRate228('k:'+auth.user.id,120);
  if(!rl.allowed)return openApiError228('请求过于频繁，请稍后重试（个人 API 限流 120 次/分钟）',429,'RATE_LIMITED',rl.headers);

  const user=auth.user;
  const noStore={...rl.headers,'cache-control':'no-store'};

  try{
   if(path==='/api/v1/me'&&method==='GET'){
    const sources=await listSources(user,env,ctx);
    const homeSourceId=personalSourceChoice((await qq157ReadUserMeta(env.DB,user.id)).prefs,sources,user.active_source_id).sourceId;
    const active=sources.find(s=>s.id===homeSourceId)||sources[0]||null;
    return openApiJson228({
     ok:true,
     user:{
      id:user.id,
      username:user.username,
      displayName:user.display_name||user.username,
      qqVerified:Boolean(user.qq_verified),
      activeSourceId:active?.id||null,
      createdAt:user.created_at||null
     },
     activeSource:active?{
      id:active.id,provider:active.provider,mode:active.mode,playerName:active.player?.name||'',
      rating:active.player?.rating??null,friendCode:active.friend_code||null,scoreCount:active.scoreCount,syncedAt:active.syncedAt
     }:null,
     auth:{scopes:auth.scopes,keyMask:auth.meta.mask,createdAt:auth.meta.createdAt||null}
    },200,noStore);
   }

   if(path==='/api/v1/me/sources'&&method==='GET'){
    const sources=await listSources(user,env,ctx);
    const homeSourceId=personalSourceChoice((await qq157ReadUserMeta(env.DB,user.id)).prefs,sources,user.active_source_id).sourceId;
    return openApiJson228({
     ok:true,
     activeSourceId:homeSourceId||sources[0]?.id||null,
     total:sources.length,
     sources:sources.map(s=>({
      id:s.id,
      provider:s.provider,
      mode:s.mode,
      player:s.player?{
       name:s.player.name||'',
       rating:s.player.rating??null,
       level:s.player.level??null,
       rebornCount:s.player.reborn_count??null,
       friendCode:s.friend_code||s.player.friend_code||null,
       trophy:s.player.trophy||null,
       characterId:s.characterId??null,
       characterMatch:s.characterMatch||null
      }:null,
      scoreCount:s.scoreCount,
      partial:s.partial,
      sourceTag:s.sourceTag,
      sampleEligible:s.sampleEligible,
      sampleOptedOut:s.sampleOptedOut,
      syncedAt:s.syncedAt
     }))
    },200,noStore);
   }

   if(path==='/api/v1/me/scores'&&method==='GET'){
    const src=await resolveUserSourceRow228(user,u.searchParams.get('sourceId'),env);
    if(!src)return openApiJson228({ok:true,sourceId:null,total:0,scores:[]},200,noStore);
    const payload=payloadOf228(src);
    const pref=sourcePreferenceData(src);
    const {region,version}=scopeOf228(src,u);
    const cat=await queryCatalogFor(region,version,env);
    const {byKey}=buildOpenApiChartLookup228(cat);
    const effective=applyScoreOverrides(payload.scores||[],pref?._scoreOverrides||{});
    const diffFilter=u.searchParams.has('difficulty')?Number(u.searchParams.get('difficulty')):null;
    const songFilter=u.searchParams.has('songId')?Number(u.searchParams.get('songId')):null;
    const minScore=u.searchParams.has('minScore')?Number(u.searchParams.get('minScore')):null;
    const lampFilter=String(u.searchParams.get('lamp')||'').trim().toLowerCase();
    const limit=Math.min(5000,Math.max(1,Number(u.searchParams.get('limit')||200)||200));
    const offset=Math.max(0,Number(u.searchParams.get('offset')||0)||0);
    const list=[];
    for(const r of effective){
     if(!r||!Number.isInteger(r.id)||!Number.isInteger(r.level_index))continue;
     if(diffFilter!==null&&r.level_index!==diffFilter)continue;
     if(songFilter!==null&&r.id!==songFilter)continue;
     const sc=Number(r.score);
     if(minScore!==null&&(!Number.isFinite(sc)||sc<minScore))continue;
     const fc=sc===1010000?'alljusticecritical':(r.full_combo||'');
     if(lampFilter&&fc.toLowerCase()!==lampFilter)continue;
     const chart=byKey.get(r.id+':'+r.level_index);
     const cVal=chart?.officialConstant??null;
     const sr=cVal!=null&&Number.isFinite(sc)&&r.level_index<5?rating(cVal,sc,version):null;
     const opVal=cVal!=null&&Number.isFinite(sc)&&r.level_index<5?power(cVal,sc,fc):null;
     list.push({
      songId:r.id,
      title:chart?.title||r.title||'',
      difficulty:r.level_index,
      level:chart?.level||r.level||'',
      constant:cVal,
      fittedConstant:chart?.fittedConstant??null,
      score:Number.isFinite(sc)?sc:null,
      grade:openApiGradeLabel228(sc),
      fullCombo:fc||null,
      fullChain:r.full_chain||null,
      clear:typeof r.clear==='string'&&r.clear?r.clear:null,
      cleared:typeof r.clear==='string'?(r.clear!==''&&r.clear!=='failed'):(r.clear===true?true:null),
      rating:sr!=null?ratingFloor(sr):null,
      ratingExact:sr!=null?Number(sr.toFixed(4)):null,
      op:opVal!=null?Number(opVal.toFixed(4)):null,
      playTime:r.play_time||null
     });
    }
    list.sort((a,b)=>(b.ratingExact??-1)-(a.ratingExact??-1)||(b.score??-1)-(a.score??-1)||a.songId-b.songId);
    return openApiJson228({
     ok:true,
     sourceId:src.id,
     provider:src.provider,
     playerName:payload.player?.name||'',
     region,
     version,
     total:list.length,
     limit,
     offset,
     scores:list.slice(offset,offset+limit)
    },200,noStore);
   }

   if(path==='/api/v1/me/b50'&&method==='GET'){
    const src=await resolveUserSourceRow228(user,u.searchParams.get('sourceId'),env);
    if(!src)return openApiJson228({ok:true,sourceId:null,rating:null,bests:[],newBests:[]},200,noStore);
    const payload=payloadOf228(src);
    const pref=sourcePreferenceData(src);
    const {region,version}=scopeOf228(src,u);
    const useFitted=u.searchParams.get('fitted')==='1';
    const cat=await queryCatalogFor(region,version,env);
    const {byKey}=buildOpenApiChartLookup228(cat);
    const scope=ratingScope(region,version);
    const effective=applyScoreOverrides(payload.scores||[],pref?._scoreOverrides||{});
    const dedup=new Map();
    for(const r of effective){
     if(!r||!Number.isInteger(r.level_index)||r.level_index<0||r.level_index>=(useFitted?6:5)||!Number.isInteger(r.score)||r.score<0||r.score>1010000)continue;
     const k=r.id+':'+r.level_index,prev=dedup.get(k);
     if(!prev||r.score>prev.score||(r.score===prev.score&&lampRank108(r.full_combo)>lampRank108(prev.full_combo)))dedup.set(k,r);
    }
    const ratedRows=[];
    for(const r of dedup.values()){
     const chart=byKey.get(r.id+':'+r.level_index);
     if(!chart||chart.deleted&&!useFitted)continue;
     const cVal=useFitted?(chart.fittedConstant??chart.officialConstant):chart.officialConstant;
     if(!Number.isFinite(cVal))continue;
     const sr=rating(cVal,r.score,scope.version);
     if(!Number.isFinite(sr))continue;
     const fc=r.score===1010000?'alljusticecritical':(r.full_combo||null);
     ratedRows.push({
      id:r.id,
      title:chart.title,
      level_index:r.level_index,
      level:chart.level,
      constant:cVal,
      officialConstant:chart.officialConstant,
      fittedConstant:chart.fittedConstant,
      songVersion:chart.songVersion,
      chartVersion:chart.version,
      version:chart.version,
      score:r.score,
      grade:openApiGradeLabel228(r.score),
      fullCombo:fc,
      fullChain:r.full_chain||null,
      played:true,
      rating:sr,
      ratingFloor:ratingFloor(sr)
     });
    }
    const result=profileRating(ratedRows,scope.version,scope.newVersions);
    const picked=bestSelection(ratedRows,null,scope.version,scope.newVersions);
    const mapEntry=r=>({
     songId:r.id,title:r.title,difficulty:r.level_index,level:r.level,constant:r.constant,
     officialConstant:r.officialConstant,fittedConstant:r.fittedConstant,
     score:r.score,grade:r.grade,fullCombo:r.fullCombo,fullChain:r.fullChain,
     rating:r.ratingFloor,ratingExact:Number(r.rating.toFixed(4))
    });
    const bests=picked.bests.map(mapEntry);
    const newBests=picked.new_bests.map(mapEntry);
    const avgOf=arr=>arr.length?Number((arr.reduce((s,x)=>s+x.rating,0)/arr.length).toFixed(4)):null;
    return openApiJson228({
     ok:true,
     sourceId:src.id,
     provider:src.provider,
     playerName:payload.player?.name||'',
     region,
     version,
     fitted:useFitted,
     rating:result.value,
     bestsAverage:avgOf(bests),
     newBestsAverage:avgOf(newBests),
     bestsCount:bests.length,
     newBestsCount:newBests.length,
     bests,
     newBests
    },200,noStore);
   }

   if(path==='/api/v1/me/op'&&method==='GET'){
    const src=await resolveUserSourceRow228(user,u.searchParams.get('sourceId'),env);
    if(!src)return openApiJson228({ok:true,sourceId:null,op:0,maxOp:0,opPercent:0},200,noStore);
    const payload=payloadOf228(src);
    const pref=sourcePreferenceData(src);
    const {region,version}=scopeOf228(src,u);
    if(region==='cn'&&version===defaultConstantVersion('cn')){
     const m=await computeCnStandardMetrics107(payload.scores||[],pref,env);
     return openApiJson228({
      ok:true,
      sourceId:src.id,
      provider:src.provider,
      playerName:payload.player?.name||'',
      region,
      version,
      rating:m.cnRating,
      op:Number((m.cnOp||0).toFixed(4)),
      maxOp:Number((m.cnOpMax||0).toFixed(4)),
      opPercent:m.cnOpPct!=null?Number(m.cnOpPct.toFixed(4)):0,
      earnedBoard:m.earnedBoard||null
     },200,noStore);
    }
    const cat=await queryCatalogFor(region,version,env);
    const effective=applyScoreOverrides(payload.scores||[],pref?._scoreOverrides||{});
    const scoreMap=new Map();
    for(const r of effective){
     if(!r||!Number.isInteger(r.level_index)||r.level_index<0||r.level_index>4||!Number.isInteger(r.score))continue;
     const k=r.id+':'+r.level_index,prev=scoreMap.get(k);
     if(!prev||r.score>prev.score)scoreMap.set(k,r);
    }
    const allRows=[],playedCtx=buildPlayedOPContext180([...scoreMap.values()]);
    for(const s of (cat.songs||[])){
     if(s.disabled||s.deleted)continue;
     for(const d of (s.difficulties||[])){
      if(d.difficulty<0||d.difficulty>4||d.deleted||!Number.isFinite(d.level_value))continue;
      const rec=scoreMap.get(s.id+':'+d.difficulty);
      const fc=rec?(rec.score===1010000?'alljusticecritical':rec.full_combo):null;
      const opVal=rec?power(d.level_value,rec.score,fc):0;
      const maxOp=chartMaxOp(d.level_value);
      const chart={id:s.id,level_index:d.difficulty,unlocked:d.unlocked,is_locked:d.is_locked,defaultLocked:Boolean(s.defaultLocked||d.defaultLocked),defaultLockScope:d.defaultLockScope||s.defaultLockScope||null};
      allRows.push({...chart,constant:d.level_value,maxOp,op:opVal,played:Boolean(rec),score:rec?.score??null,opLocked:chartOPLocked(chart,rec,pref||{},playedCtx)});
     }
    }
    const sel=selectPlayerOPCharts(allRows);
    const op=sumOP([...sel.earned.values()].map(x=>x.op));
    const maxOp=sumOP([...sel.maximum.values()].map(x=>x.maxOp));
    const opPercent=maxOp>0?(op/maxOp)*100:0;
    return openApiJson228({
     ok:true,sourceId:src.id,provider:src.provider,playerName:payload.player?.name||'',region,version,
     op:Number(op.toFixed(4)),maxOp:Number(maxOp.toFixed(4)),opPercent:Number(opPercent.toFixed(4)),
     totalCharts:allRows.length,playedCharts:allRows.filter(x=>x.played).length
    },200,noStore);
   }

   if(path==='/api/v1/me/recents'&&method==='GET'){
    const src=await resolveUserSourceRow228(user,u.searchParams.get('sourceId'),env);
    if(!src)return openApiJson228({ok:true,sourceId:null,recents:[]},200,noStore);
    const payload=payloadOf228(src);
    return openApiJson228({ok:true,sourceId:src.id,provider:src.provider,recents:Array.isArray(payload.recents)?payload.recents:[]},200,noStore);
   }

   if(path==='/api/v1/me/trophies'&&method==='GET'){
    const src=await resolveUserSourceRow228(user,u.searchParams.get('sourceId'),env);
    const payload=src?payloadOf228(src):{};
    const owned=src
     ?await sourceOwnedTrophies109(src,payload,env)
     :(typeof loadUserOwnedTrophies==='function'?await loadUserOwnedTrophies(env,user.id):[]);
    return openApiJson228({
     ok:true,
     sourceId:src?.id||null,
     provider:src?.provider||'account',
     equipped:payload.player?.trophy||null,
     total:owned.length,
     trophies:owned
    },200,noStore);
   }

   if(path==='/api/v1/me/characters'&&method==='GET'){
    const src=await resolveUserSourceRow228(user,u.searchParams.get('sourceId'),env);
    const payload=src?payloadOf228(src):{};
    const isFull=!src||(typeof isFullRosterCharacterSource==='function'&&isFullRosterCharacterSource(src));
    let chars=Array.isArray(payload.characters)?payload.characters:[];
    if(typeof loadUserOwnedCharacters==='function'){
     const loaded=await loadUserOwnedCharacters(env,user.id,{activePlayer:payload.player||null,extraEntries:isFull?chars:null});
     if(loaded.vaultCount>0||!src)chars=loaded.entries;
    }
    return openApiJson228({
     ok:true,
     sourceId:src?.id||null,
     provider:src?.provider||'account',
     equipped:payload.player?.character||null,
     total:chars.length,
     characters:chars
    },200,noStore);
   }

   if(path==='/api/v1/me/growth'&&method==='GET'){
    const src=await resolveUserSourceRow228(user,u.searchParams.get('sourceId'),env);
    const kind=u.searchParams.get('kind')||'snapshots';
    const group=u.searchParams.get('group')===''||u.searchParams.get('group')==null?(kind==='daily'?'day':''):String(u.searchParams.get('group'));
    if(typeof readUserUnifiedSnapshots238==='function'){
     const allItems=(await readUserUnifiedSnapshots238(user.id,env,kind==='latest'||group==='day')).filter(it=>src?.parts.includes(it.line));
     if(group==='day'&&typeof buildDailyGrowthGroups==='function'){
      const groups=buildDailyGrowthGroups(allItems);
      if(kind==='latest'){
       const hit=groups[0]||null;
       if(!hit)return openApiJson228({ok:true,sourceId:src?.id||null,snapshot:null,previous:null,changes:[],total:0,grouped:'day',syncCount:0},200,noStore);
       return openApiJson228({ok:true,sourceId:src?.id||null,snapshot:{id:hit.id,time:hit.time,firstTime:hit.firstTime,day:hit.day,syncCount:hit.syncCount,grouped:'day',...hit.summary,baseline:hit.baseline,provider:hit.provider},previous:hit.previous,changes:hit.changes.slice(0,200),total:hit.changes.length,day:hit.day,firstTime:hit.firstTime,syncCount:hit.syncCount,grouped:'day'},200,noStore);
      }
      const limit=Math.min(60,Math.max(1,Number(u.searchParams.get('limit')||20)||20));
      const slice=groups.slice(0,limit);
      return openApiJson228({
       ok:true,
       sourceId:src?.id||null,
       grouped:'day',
       total:slice.length,
       points:slice.map(g=>({id:g.id,time:g.time,firstTime:g.firstTime,day:g.day,syncCount:g.syncCount,grouped:'day',...g.summary,baseline:g.baseline,provider:g.provider,changeCount:g.changeCount}))
      },200,noStore);
     }
     if(kind==='latest'){
      const hit=allItems[0]||null;
      if(!hit)return openApiJson228({ok:true,sourceId:src?.id||null,snapshot:null,previous:null,changes:[],total:0},200,noStore);
      const prev=earlierSnapshot(allItems,0);
      const changes=Array.isArray(hit.changes)?hit.changes:[];
      return openApiJson228({ok:true,sourceId:src?.id||null,snapshot:{id:hit.id,time:hit.time,...hit.summary,provider:hit.provider},previous:prev?prev.summary:null,changes:changes.slice(0,200),total:changes.length},200,noStore);
     }
     const limit=Math.min(60,Math.max(1,Number(u.searchParams.get('limit')||20)||20));
     const slice=allItems.slice(0,limit);
     return openApiJson228({
      ok:true,
      sourceId:src?.id||null,
      total:slice.length,
      points:slice.map(it=>({id:it.id,time:it.time,...it.summary,provider:it.provider,changeCount:it.changeCount}))
     },200,noStore);
    }
    if(!src)return openApiJson228({ok:true,sourceId:null,points:[]},200,noStore);
    if(kind==='latest'){
     const row=await env.DB.prepare('SELECT id,recorded_at,summary,changes FROM source_snapshots WHERE source_id=? ORDER BY id DESC LIMIT 1').bind(src.id).first();
     if(!row)return openApiJson228({ok:true,sourceId:src.id,snapshot:null,previous:null,changes:[],total:0},200,noStore);
     const prev=await env.DB.prepare('SELECT summary FROM source_snapshots WHERE source_id=? AND id<? ORDER BY id DESC LIMIT 1').bind(src.id,row.id).first();
     const summary=JSON.parse(row.summary||'{}'),changes=JSON.parse(row.changes||'[]');
     return openApiJson228({ok:true,sourceId:src.id,snapshot:{id:row.id,time:row.recorded_at,...summary},previous:prev?JSON.parse(prev.summary||'{}'):null,changes:changes.slice(0,200),total:changes.length},200,noStore);
    }
    const limit=Math.min(60,Math.max(1,Number(u.searchParams.get('limit')||20)||20));
    const rows=(await env.DB.prepare('SELECT id,recorded_at,summary,json_array_length(changes) change_count FROM source_snapshots WHERE source_id=? ORDER BY id DESC LIMIT ?').bind(src.id,limit).all()).results||[];
    return openApiJson228({
     ok:true,
     sourceId:src.id,
     total:rows.length,
     points:rows.map(r=>({id:r.id,time:r.recorded_at,...JSON.parse(r.summary||'{}'),changeCount:r.change_count}))
    },200,noStore);
   }

   if(path==='/api/v1/me/annual'&&method==='GET'){
    if(typeof annual231Read!=='function')return openApiError228('年度足迹模块暂不可用',503,'UNAVAILABLE',noStore);
    const bj=annual231BjParts(),year=annual231Year(u.searchParams.get('year'));
    const raw=await annual231Read(env,user.id,year);
    const doc=annual231NormalizeDoc(raw,year,bj.sec);
    return openApiJson228({ok:true,year,hasData:Boolean(raw),summary:annual231BuildSummaryView(doc)},200,noStore);
   }

   if(path==='/api/v1/me/todos'&&method==='GET'){
    const rows=(await env.DB.prepare("SELECT id,song_id,difficulty,target_type,target_value,note,status,baseline_score,baseline_combo,resolved_score,resolved_at,created_at,updated_at FROM user_todos WHERE user_id=? ORDER BY CASE status WHEN 'pending' THEN 0 ELSE 1 END, updated_at DESC LIMIT 200").bind(user.id).all()).results||[];
    return openApiJson228({
     ok:true,
     total:rows.length,
     todos:rows.map(r=>({id:r.id,songId:r.song_id,difficulty:r.difficulty,targetType:r.target_type,targetValue:r.target_value,note:r.note,status:r.status,baselineScore:r.baseline_score,baselineCombo:r.baseline_combo,resolvedScore:r.resolved_score,resolvedAt:r.resolved_at,createdAt:r.created_at,updatedAt:r.updated_at}))
    },200,noStore);
   }

   if(path==='/api/v1/me/todos'&&method==='POST'){
    const b=await body(request,8192);
    const songId=Number(b.songId),diff=Number(b.difficulty),targetType=String(b.targetType||'score'),targetValue=Number(b.targetValue??1007500),note=String(b.note||'').trim().slice(0,120);
    if(!Number.isSafeInteger(songId)||songId<1||!Number.isInteger(diff)||diff<0||diff>4)return openApiError228('谱面参数无效（songId 需为正整数，difficulty 为 0–4）',400,'INVALID_PARAMS',noStore);
    if(!['score','fc','aj','ajc'].includes(targetType)||!Number.isInteger(targetValue)||targetValue<0||targetValue>1010000)return openApiError228('目标参数无效',400,'INVALID_PARAMS',noStore);
    const meta=await env.DB.prepare('SELECT COUNT(*) AS n, MAX(CASE WHEN song_id=? AND difficulty=? THEN id END) AS existing_id FROM user_todos WHERE user_id=?').bind(songId,diff,user.id).first();
    if(!meta?.existing_id&&Number(meta?.n||0)>=100)return openApiError228('待打清单最多保存 100 张谱面',400,'TODO_LIMIT',noStore);
    const now=Date.now(),id=meta?.existing_id||crypto.randomUUID();
    await env.DB.prepare("INSERT INTO user_todos(id,user_id,song_id,difficulty,target_type,target_value,note,status,baseline_score,baseline_combo,resolved_score,resolved_at,created_at,updated_at) VALUES(?,?,?,?,?,?,?,'pending',NULL,NULL,NULL,NULL,?,?) ON CONFLICT(user_id,song_id,difficulty) DO UPDATE SET target_type=excluded.target_type,target_value=excluded.target_value,note=excluded.note,status='pending',resolved_score=NULL,resolved_at=NULL,updated_at=excluded.updated_at").bind(id,user.id,songId,diff,targetType,targetValue,note,now,now).run();
    return openApiJson228({ok:true,id,todo:{id,songId,difficulty:diff,targetType,targetValue,note,status:'pending',createdAt:now,updatedAt:now}},201,noStore);
   }

   const todoDel=path.match(/^\/api\/v1\/me\/todos\/([a-z0-9-]{8,64})$/i);
   if(todoDel&&method==='DELETE'){
    await env.DB.prepare('DELETE FROM user_todos WHERE id=? AND user_id=?').bind(todoDel[1],user.id).run();
    return openApiJson228({ok:true,deleted:todoDel[1]},200,noStore);
   }

   return openApiError228('未找到该个人 API 路径',404,'NOT_FOUND',noStore);
  }catch(e){
   return openApiError228(e instanceof AppError?e.message:'个人接口请求失败',e?.status||500,e?.code||'SERVER_ERROR',noStore);
  }
 }

 // 3b. Public Open API Routes (/api/v1/*)
 if(method!=='GET'&&method!=='HEAD')return openApiError228('公开接口仅支持 GET / HEAD',405,'METHOD_NOT_ALLOWED');
 const clientIp=request.headers.get('cf-connecting-ip')||request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()||'anon';
 const rl=openApiCheckRate228('p:'+clientIp,60);
 if(!rl.allowed)return openApiError228('请求过于频繁，请稍后重试（公开 API 限流 60 次/分钟）',429,'RATE_LIMITED',rl.headers);
 const pubHdr=(cc='public, max-age=120, stale-while-revalidate=600')=>({...rl.headers,'cache-control':cc});

 try{
  if(path==='/api/v1'){
   return openApiJson228({
    ok:true,
    name:'DeepChuni Open API',
    version:'v1',
    siteVersion:typeof BUILD_INFO!=='undefined'?BUILD_INFO.version:'v228',
    docsUrl:origin+'/api-docs',
    openapiUrl:origin+'/api/v1/openapi.json',
    auth:{
     headers:['Authorization: Bearer dc_api_...','X-API-Key: dc_api_...'],
     manageUrl:origin+'/#profile',
     scopes:OPEN_API_ALL_SCOPES228
    },
    rateLimits:{publicPerMinute:60,personalPerMinute:120},
    publicEndpoints:[
     '/api/v1/songs','/api/v1/songs/{id}','/api/v1/aliases','/api/v1/fitted-constants',
     '/api/v1/constant-history','/api/v1/deleted-songs','/api/v1/courses','/api/v1/maps',
     '/api/v1/trophies','/api/v1/characters','/api/v1/stories','/api/v1/stories/{storyId}',
     '/api/v1/community','/api/v1/external-stats/chunisupport','/api/v1/external-stats/chunirec',
     '/api/v1/leaderboard','/api/v1/player/{handle}'
    ],
    personalEndpoints:[
     '/api/v1/me','/api/v1/me/sources','/api/v1/me/scores','/api/v1/me/b50','/api/v1/me/op',
     '/api/v1/me/recents','/api/v1/me/trophies','/api/v1/me/characters','/api/v1/me/growth',
     '/api/v1/me/todos','/api/v1/me/todos/{id}'
    ]
   },200,pubHdr('public, max-age=300'));
  }

  if(path==='/api/v1/openapi.json'){
   return openApiJson228(buildOpenApiSpec228(origin),200,pubHdr('public, max-age=600'));
  }

  if(path==='/api/v1/songs'){
   const region=String(u.searchParams.get('region')||'cn');
   const version=(Number(u.searchParams.get('version'))||defaultConstantVersion(region));
   const genre=String(u.searchParams.get('genre')||'').trim();
   const level=String(u.searchParams.get('level')||'').trim();
   const q=String(u.searchParams.get('q')||'').trim().toLowerCase();
   const includeCharts=u.searchParams.get('includeCharts')!=='0';
   const limit=Math.min(5000,Math.max(1,Number(u.searchParams.get('limit')||100)||100));
   const offset=Math.max(0,Number(u.searchParams.get('offset')||0)||0);
   const cat=await queryCatalogFor(region,version,env);
   let list=cat.songs||[];
   if(genre)list=list.filter(s=>String(s.genre||'').toLowerCase()===genre.toLowerCase());
   if(level)list=list.filter(s=>(s.difficulties||[]).some(d=>String(d.level||'')===level));
   if(q)list=list.filter(s=>String(s.title||'').toLowerCase().includes(q)||String(s.artist||'').toLowerCase().includes(q)||String(s.id)===q);
   const items=list.slice(offset,offset+limit).map(s=>({
    id:s.id,
    title:s.title,
    artist:s.artist||'',
    genre:s.genre||'',
    bpm:s.bpm??null,
    version:s.version??null,
    releaseDate:s.jp_release_date||s.release_date||null,
    deleted:Boolean(s.deleted),
    jacketUrl:`${origin}/jacket/${s.id}`,
    ...(includeCharts?{difficulties:(s.difficulties||[]).map(d=>({
     difficulty:d.difficulty,level:d.level,constant:d.level_value??null,notes:d.notes||null,noteDesigner:d.note_designer||'',version:d.version||s.version||null,deleted:Boolean(d.deleted)
    }))}:{})
   }));
   return openApiJson228({ok:true,region,version,total:list.length,limit,offset,songs:items},200,pubHdr('public, max-age=300, stale-while-revalidate=1800'));
  }

  const songDetailMatch=path.match(/^\/api\/v1\/songs\/(\d{1,7})$/);
  if(songDetailMatch){
   const songId=Number(songDetailMatch[1]);
   const region=String(u.searchParams.get('region')||'cn_all');
   const version=(Number(u.searchParams.get('version'))||defaultConstantVersion(region));
   const includeIntel=u.searchParams.get('includeIntel')!=='0';
   const cat=await queryCatalogFor(region,version,env);
   let song=(cat.songs||[]).find(s=>Number(s.id)===songId)||(cat.deletedSongs||[]).find(s=>Number(s.id)===songId)||null;
   if(!song&&region!=='jp_all'){
    const jpCat=await queryCatalogFor('jp_all',defaultConstantVersion('jp'),env);
    song=(jpCat.songs||[]).find(s=>Number(s.id)===songId)||(jpCat.deletedSongs||[]).find(s=>Number(s.id)===songId)||null;
   }
   if(!song)return openApiError228('找不到该曲目 ID',404,'SONG_NOT_FOUND',rl.headers);
   const aliasMap=await songAliases132(env).catch(()=>new Map());
   const aliases=aliasMap.get(String(songId))||[];
   let intel=null;
   if(includeIntel){
    const idx=await readBundledJsonAsset228('song-intel-index158',request,env);
    const hit=idx?.items?.find(x=>Number(x.id)===songId);
    if(hit?.ch){
     const chunk=await readBundledJsonAsset228('song-intel-chunk158-'+hit.ch,request,env);
     intel=chunk?.[String(songId)]||chunk?.[songId]||null;
    }
   }
   return openApiJson228({
    ok:true,
    song:{
     id:song.id,
     title:song.title,
     artist:song.artist||'',
     genre:song.genre||'',
     bpm:song.bpm??null,
     version:song.version??null,
     releaseDate:song.jp_release_date||song.release_date||null,
     deleted:Boolean(song.deleted),
     jacketUrl:`${origin}/jacket/${song.id}`,
     aliases,
     difficulties:(song.difficulties||[]).map(d=>{
      const fk=song.id+':'+d.difficulty;
      const f=openApiFitted228(fk);
      return {
       difficulty:d.difficulty,
       level:d.level,
       constant:d.level_value??null,
       fitted:f?{site:f.site,ext:f.ext,hyb:f.hyb,src:f.src}:null,
       notes:d.notes||null,
       noteDesigner:d.note_designer||'',
       version:d.version||song.version||null,
       deleted:Boolean(d.deleted)
      };
     }),
     ...(includeIntel?{intel}:{})
    }
   },200,pubHdr('public, max-age=300, stale-while-revalidate=1800'));
  }

  if(path==='/api/v1/aliases'){
   const songId=u.searchParams.has('songId')?Number(u.searchParams.get('songId')):null;
   const q=String(u.searchParams.get('q')||'').trim().toLowerCase();
   const index=await songAliases132(env);
   const ov222=typeof loadAliasOverrides222==='function'?await loadAliasOverrides222(env):{creators:{items:{}}};
   let list=[...index].map(([id,aliases])=>({songId:Number(id),aliases}));
   if(songId!==null)list=list.filter(x=>x.songId===songId);
   if(q)list=list.filter(x=>String(x.songId)===q||x.aliases.some(a=>String(a).toLowerCase().includes(q)));
   return openApiJson228({ok:true,total:list.length,aliases:list,creatorAliases:ov222.creators?.items||{}},200,pubHdr('public, max-age=180, stale-while-revalidate=1200'));
  }

  if(path==='/api/v1/fitted-constants'){
   const liveData=typeof fittedConstantsData188==='function'?fittedConstantsData188():null;
   const srcData=liveData||(typeof FITTED_CONSTANTS188==='object'&&FITTED_CONSTANTS188?FITTED_CONSTANTS188:{});
   const chartsObj=srcData.m||srcData.charts||{};
   const srcMasks=srcData.src||{};
   const songId=u.searchParams.has('songId')?Number(u.searchParams.get('songId')):null;
   const diff=u.searchParams.has('difficulty')?Number(u.searchParams.get('difficulty')):null;
   const limit=Math.min(5000,Math.max(1,Number(u.searchParams.get('limit')||500)||500));
   const offset=Math.max(0,Number(u.searchParams.get('offset')||0)||0);
   const rows=[];
   const toDecimal=value=>value==null||!Number.isFinite(Number(value))?null:Number((Number(value)/100).toFixed(2));
   for(const [k,v] of Object.entries(chartsObj)){
    const [sidStr,dStr]=k.split(':');
    const sid=Number(sidStr),di=Number(dStr);
    if(songId!==null&&sid!==songId)continue;
    if(diff!==null&&di!==diff)continue;
    if(Array.isArray(v)){
     rows.push({songId:sid,difficulty:di,site:toDecimal(v[0]),ext:toDecimal(v[1]),hyb:toDecimal(v[2]),src:srcMasks[k]??null});
    }else if(Number.isFinite(Number(v))){
     const decimal=toDecimal(v);
     rows.push({songId:sid,difficulty:di,site:decimal,ext:decimal,hyb:decimal,src:srcMasks[k]??null});
    }
   }
   return openApiJson228({
    ok:true,
    meta:{generatedAt:srcData.date||srcData.generatedAt||srcData.updatedAt||null,totalCharts:Object.keys(chartsObj).length,version:srcData.v||null},
    total:rows.length,limit,offset,charts:rows.slice(offset,offset+limit)
   },200,pubHdr('public, max-age=600, stale-while-revalidate=3600'));
  }

  if(path==='/api/v1/constant-history'){
   if(u.searchParams.has('songId')){
    const fwdUrl=new URL(u.href);
    fwdUrl.pathname='/api/chart/constant-history';
    const res=await handleConstantHistory143(request,fwdUrl,Date.now());
    const data=await res.json();
    return openApiJson228({ok:res.ok,...data},res.status,pubHdr('public, max-age=600'));
   }
   return openApiJson228({
    ok:true,
    editions:typeof CONSTANT_HISTORY_ALL_VERSIONS143!=='undefined'?CONSTANT_HISTORY_ALL_VERSIONS143:[],
    hint:'传入 ?songId=<曲目ID>&difficulty=<0-4> 获取该谱面横跨全 22 代的定数变迁'
   },200,pubHdr('public, max-age=3600'));
  }

  if(path==='/api/v1/deleted-songs'){
   const d=typeof DELETED_SONGS_JP!=='undefined'?DELETED_SONGS_JP:{songs:[]};
   return openApiJson228({ok:true,total:(d.songs||[]).length,...d},200,pubHdr('public, max-age=600'));
  }

  if(path==='/api/v1/courses'){
   const d=typeof COURSES_DATA!=='undefined'?COURSES_DATA:{versions:{}};
   return openApiJson228({ok:true,...d},200,pubHdr('public, max-age=600'));
  }

  if(path==='/api/v1/maps'){
   const d=typeof MAPS_DATA!=='undefined'?MAPS_DATA:{maps:[]};
   return openApiJson228({ok:true,...d},200,pubHdr('public, max-age=600'));
  }

  if(path==='/api/v1/trophies'){
   const data=await readBundledJsonAsset228('trophy-guide158',request,env);
   let items=Array.isArray(data?.items)?data.items:[];
   const q=String(u.searchParams.get('q')||'').trim().toLowerCase();
   const rarity=String(u.searchParams.get('rarity')||'').trim().toLowerCase();
   const category=String(u.searchParams.get('category')||'').trim().toLowerCase();
   const cnOnly=u.searchParams.get('cnOnly')==='1';
   const hideDisc=u.searchParams.get('hideDisc')==='1';
   const limit=Math.min(1000,Math.max(1,Number(u.searchParams.get('limit')||100)||100));
   const offset=Math.max(0,Number(u.searchParams.get('offset')||0)||0);
   if(rarity)items=items.filter(it=>(it.r==='platinum'?'platina':it.r==='copper'?'normal':it.r)===rarity);
   if(category)items=items.filter(it=>String(it.c||'').toLowerCase()===category);
   if(cnOnly)items=items.filter(it=>it.cn!==false);
   if(hideDisc)items=items.filter(it=>it.st!=='disc');
   if(q)items=items.filter(it=>`${it.n||''} ${it.cz||''} ${it.cj||''} ${(it.sn||[]).join(' ')}`.toLowerCase().includes(q));
   return openApiJson228({
    ok:true,total:items.length,limit,offset,
    trophies:items.slice(offset,offset+limit).map(it=>({
     id:it.id??null,name:it.n,rarity:it.r,category:it.c,conditionZh:it.cz||'',conditionJa:it.cj||'',
     note:it.nt||'',cnAvailable:it.cn!==false,discontinued:it.st==='disc',songIds:it.sids||[]
    }))
   },200,pubHdr('public, max-age=600, stale-while-revalidate=3600'));
  }

  if(path==='/api/v1/characters'){
   const cat=typeof AVATAR_CATALOG!=='undefined'?AVATAR_CATALOG:{};
   const rawList=Array.isArray(cat.avatars)?cat.avatars:(Array.isArray(cat.items)?cat.items:[]);
   const q=String(u.searchParams.get('q')||'').trim().toLowerCase();
   const limit=Math.min(2000,Math.max(1,Number(u.searchParams.get('limit')||100)||100));
   const offset=Math.max(0,Number(u.searchParams.get('offset')||0)||0);
   const list=q?rawList.filter(c=>`${c.id||''} ${c.name||''} ${c.nameCn||''} ${c.nameJp||''} ${c.gameId||''}`.toLowerCase().includes(q)):rawList;
   return openApiJson228({
    ok:true,total:list.length,limit,offset,
    characters:list.slice(offset,offset+limit).map(c=>({
     id:c.id,gameId:c.gameId??null,name:c.name||c.nameJp||'',nameCn:c.nameCn||null,version:c.version||null,
     imageUrl:`${origin}/theme/${encodeURIComponent(c.id)}`,
     headUrl:`${origin}/theme/${encodeURIComponent(c.id)}?head=1`
    }))
   },200,pubHdr('public, max-age=600, stale-while-revalidate=3600'));
  }

  if(path==='/api/v1/stories'){
   const idx=await readBundledJsonAsset228('chunithm-story-index',request,env);
   if(!idx)return openApiError228('故事索引暂不可用',503,'UNAVAILABLE',rl.headers);
   const wv=String(u.searchParams.get('worldview')||'').trim().toLowerCase();
   const q=String(u.searchParams.get('q')||'').trim().toLowerCase();
   let stories=Array.isArray(idx.stories)?idx.stories:[];
   if(wv)stories=stories.filter(s=>String(s.worldviewId||'').toLowerCase()===wv);
   if(q)stories=stories.filter(s=>`${s.id||''} ${s.titleCn||''} ${s.nameJp||''} ${s.song||''} ${s.chapter||''}`.toLowerCase().includes(q));
   return openApiJson228({ok:true,worldviews:idx.worldviews||[],total:stories.length,stories},200,pubHdr('public, max-age=600'));
  }

  if(path.startsWith('/api/v1/stories/')){
   const storyId=decodeURIComponent(path.slice('/api/v1/stories/'.length)).replace(/^\/+|\/+$/g,'');
   const idx=await readBundledJsonAsset228('chunithm-story-index',request,env);
   const meta=idx?.stories?.find(s=>s.id===storyId);
   if(!meta)return openApiError228('找不到该角色故事 ID',404,'STORY_NOT_FOUND',rl.headers);
   const shard=await readBundledJsonAsset228('chunithm-stories-'+meta.shard,request,env);
   const story=shard?.stories?.[storyId];
   if(!story)return openApiError228('故事分片内容缺失',404,'STORY_NOT_FOUND',rl.headers);
   return openApiJson228({ok:true,story},200,pubHdr('public, max-age=1800'));
  }

  if(path==='/api/v1/community'){
   const version=Number(u.searchParams.get('version')||versionOf(env));
   const low=u.searchParams.get('ratingMin'),high=u.searchParams.get('ratingMax'),rawBand=u.searchParams.get('band');
   const min=low===null?null:Number(low),max=high===null?null:Number(high),band=rawBand&&Number.isFinite(Number(rawBand))?Number(rawBand):null;
   const compact=(u.searchParams.get('format')||'compact')==='compact';
   if(!Number.isInteger(version)||version<1||version>99999)return openApiError228('版本参数无效',400,'INVALID_VERSION',rl.headers);
   if((low!==null||high!==null)&&(!low?.trim()||!high?.trim()||!Number.isFinite(min)||!Number.isFinite(max)||min<0||max>30||min>max))return openApiError228('Rating 范围无效',400,'INVALID_RANGE',rl.headers);
   const built=await communityStats109(env,version,min,max,band,compact,ctx,true,false);
   return new Response(built.rawJsonText,{
    status:200,
    headers:{
     'content-type':'application/json; charset=utf-8',
     'x-content-type-options':'nosniff',
     'x-community-source':built.sourceTag||'r2-buckets',
     ...openApiCorsHeaders228(),
     ...pubHdr('public, max-age=120, s-maxage=300, stale-while-revalidate=1800')
    }
   });
  }

  if(path==='/api/v1/external-stats/chunisupport'){
   const band=u.searchParams.get('band')||'ALL';
   const data=await chunisupportBand107(band,env);
   return openApiJson228({ok:true,band,...data},200,pubHdr('public, max-age=1800'));
  }

  if(path==='/api/v1/external-stats/chunirec'){
   const data=await publicChunirec();
   return openApiJson228({ok:true,...data},200,pubHdr('public, max-age=3600'));
  }

  if(path==='/api/v1/leaderboard'){
   const type=String(u.searchParams.get('type')||'op');
   const limit=Math.min(200,Math.max(1,Number(u.searchParams.get('limit')||50)||50));
   const lbUrl=new URL(u.href);
   lbUrl.pathname='/api/leaderboard';
   lbUrl.searchParams.set('type',type);
   const res=await handleLeaderboardAPI107(new Request(lbUrl.href,{headers:{'accept':'application/json'}}),env,lbUrl,ctx);
   const data=await res.json();
   if(Array.isArray(data?.rows))data.rows=data.rows.slice(0,limit);
   return openApiJson228({ok:res.ok,...data},res.status,pubHdr('public, max-age=120'));
  }

  const playerHandleMatch=path.match(/^\/api\/v1\/player\/([a-zA-Z0-9_-]{3,32})$/);
  if(playerHandleMatch){
   if(!env?.DB)return openApiError228('数据库暂不可用',503,'DB_UNAVAILABLE',rl.headers);
   const handle=playerHandleMatch[1].toLowerCase();
   const sc=await env.DB.prepare('SELECT user_id,handle,showcase_enabled,rival_enabled,bio,pinned_json,updated_at FROM user_showcase199 WHERE lower(handle)=? AND showcase_enabled=1').bind(handle).first().catch(()=>null);
   if(!sc)return openApiError228('未找到该公开玩家展柜（玩家未设置或未开启公开展示）',404,'PLAYER_NOT_PUBLIC',rl.headers);
   const uRow=await env.DB.prepare('SELECT id,username,display_name,active_source_id FROM users WHERE id=?').bind(sc.user_id).first();
   const src=uRow?await resolveUserSourceRow228(uRow,'',env):null;
   if(!src)return openApiError228('该玩家暂无已同步的公开数据源',404,'NO_SOURCE',rl.headers);
   const payload=payloadOf228(src);
   const pref=sourcePreferenceData(src);
   const region=src.site.base,version=qqSiteVersion(src.site,region),standard=region==='cn'&&version===defaultConstantVersion('cn');
   const own=standard?null:qq199ComputePlayerMetrics(qq132PlayerRows(qq132Charts((await queryCatalogFor(region,version,env)).songs||[]),src,ratingScope(region,version).version),ratingScope(region,version));
   const metrics=own?{cnRating:own.rating,cnOp:own.op,cnOpMax:own.maxOp,cnOpPct:own.opPct}:await computeCnStandardMetrics107(payload.scores||[],pref,env);
   return openApiJson228({
    ok:true,
    player:{
     region,version,
     handle:sc.handle,
     name:payload.player?.name||uRow.display_name||sc.handle,
     bio:sc.bio||'',
     rivalEnabled:Boolean(sc.rival_enabled),
     rating:metrics.cnRating,
     op:Number((metrics.cnOp||0).toFixed(4)),
     maxOp:Number((metrics.cnOpMax||0).toFixed(4)),
     opPercent:metrics.cnOpPct!=null?Number(metrics.cnOpPct.toFixed(4)):0,
     earnedBoard:metrics.earnedBoard||null,
     pinnedCharts:typeof parsePinned199==='function'?parsePinned199(sc.pinned_json):[],
     updatedAt:src.synced_at||sc.updated_at||null
    }
   },200,pubHdr('public, max-age=120'));
  }

  return openApiError228('未找到该 Open API 路径，请查阅 /api-docs',404,'NOT_FOUND',rl.headers);
 }catch(e){
  return openApiError228(e instanceof AppError?e.message:'接口处理失败',e?.status||500,e?.code||'SERVER_ERROR',rl.headers);
 }
}
