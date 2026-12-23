// Public GETs only. Never forward the incoming headers, query string, cookies or body.
export const PROD_POST_ID_OFFSET = 1_000_000_000;
const misses = [], byIp = new Map(), negatives = new Map();
export function resetDevMirrorCachesForTest() {
  misses.length=0;
  byIp.clear();
  negatives.clear();
}

// Best-effort per-isolate limits on cold requests, not an account-wide quota.
function allowMiss(request,now) {
  while (misses.length && misses[0]<=now-60000) misses.shift();
  if (misses.length>=120) return false;
  const ip=request.headers.get('CF-Connecting-IP') || 'local';
  if (byIp.size>=256) byIp.clear();
  let bucket=byIp.get(ip);
  if (!bucket || bucket.until<=now) {
    bucket={until:now+60000,n:0};
    byIp.set(ip,bucket);
  }
  if (++bucket.n>60) return false;
  misses.push(now);
  return true;
}

const security={
  'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'same-origin',
  'Permissions-Policy':'camera=(),microphone=(),geolocation=()',
  'Content-Security-Policy':"default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; script-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'"
};
const privateHeaders={...security,'Cache-Control':'private, no-store'};
const response=(data,tag)=>Response.json(data,{headers:{...privateHeaders,'X-DeepChuni-Mirror':tag}});

// A public Top 100 lacks identity keys, unrounded tie-breakers and the tail. Keep
// the two authoritative scopes separate, including for same-name/anonymous players.
export function mergeLeaderboardPayloads(local,prod,type,sort) {
  if (prod?.type!==type || !Array.isArray(prod.rows) || prod.rows.length>100 ||
      prod.myStatus?.status!=='guest' || prod.rows.some(r=>!r || r.isMe) || !Number.isSafeInteger(prod.totalEligible) ||
      prod.totalEligible<prod.rows.length || (type==='op' && prod.sort!==sort) ||
      (type==='song' && (prod.song?.id!==local.song?.id || prod.difficulty!==local.difficulty))) return local;
  return {...prod,myStatus:local.myStatus,mirrorSource:'prod-public',localTotal:local.totalEligible};
}

function communityQuery(params) {
  const q=new URLSearchParams();
  for (const key of ['version','ratingMin','ratingMax','band']) {
    if (!params.has(key)) continue;
    const raw=params.get(key), n=Number(raw);
    if (key==='version' ? !/^\d{1,5}$/.test(raw) || n===0 : !/^\d{1,2}(?:\.\d{1,2})?$/.test(raw) || n>30) return null;
    q.set(key,String(n));
  }
  if (q.has('ratingMin')!==q.has('ratingMax') || Number(q.get('ratingMin'))>Number(q.get('ratingMax'))) return null;
  if (params.get('format')==='compact') q.set('format','compact');
  return q.size?'?'+q:'';
}

function post(item) {
  if (!Number.isSafeInteger(item?.id) || item.id<=0 || item.isPublic===false || item.mine || item.realUser) throw Error('invalid public post');
  return {...item,id:item.id+PROD_POST_ID_OFFSET,liked:false,mine:false,unread:false,canDelete:false,readOnlyMirror:true};
}

export async function handleDevMirror(request,env,ctx,url,workerFetch) {
  const {pathname:path,searchParams:q}=url, method=request.method;
  const origin=env.PROD_MIRROR_ORIGIN || 'https://deepchuni.xyz';
  const local=()=>workerFetch(request,env,ctx);
  // Cache only immutable/aggregate responses. Mutable privacy-controlled responses
  // are rechecked on each read. Never store a request's I/O or promises globally.
  async function read(route,ttl=0,kind='json') {
    const target=origin+route, now=Date.now();
    if (negatives.get(target)>now) return null;
    const cache=ttl && globalThis.caches?.default;
    const key=cache && new Request(url.origin+'/__dev-public-v3/'+encodeURIComponent(target));
    let hit;
    if (cache) try { hit=await cache.match(key); } catch {}
    if (!hit && !allowMiss(request,now)) return null;
    try {
      const res=hit || await fetch(target,{method:'GET',redirect:'manual',signal:AbortSignal.timeout(10000),
        headers:{Accept:kind==='json'?'application/json':kind==='html'?'text/html':'image/*'}});
      if (res.status===404) {
        if (negatives.size>=128) negatives.delete(negatives.keys().next().value);
        negatives.set(target,now+30000);
      }
      if (res.status!==200 || res.headers.has('Set-Cookie')) return null;
      const type=(res.headers.get('Content-Type')||'').split(';')[0].trim().toLowerCase();
      if (kind==='image' ? !/^image\/(?:webp|png|jpeg|gif|avif)$/.test(type) : type!==(kind==='json'?'application/json':'text/html')) return null;
      const bytes=await res.arrayBuffer();
      if (!bytes.byteLength || bytes.byteLength>8000000) return null;
      const data=kind==='json'?JSON.parse(new TextDecoder().decode(bytes)):bytes;
      if (cache && !hit && !/private|no-store/i.test(res.headers.get('Cache-Control')||'')) {
        const save=cache.put(key,new Response(bytes.slice(0),{headers:{'Content-Type':type,'Cache-Control':'public, max-age='+ttl}})).catch(()=>{});
        if (ctx?.waitUntil) ctx.waitUntil(save); else await save;
      }
      return {data,type,hit:!!hit};
    } catch { return null; }
  }

  const virtual=path.match(/^\/api\/(feedbacks|announcements)\/([1-9]\d{0,12})(\/.*)?$/);
  if (virtual && Number(virtual[2])>PROD_POST_ID_OFFSET) {
    const suffix=virtual[3]||'';
    if (virtual[1]==='announcements' && suffix==='/read' && method==='POST') return response({success:true,mirrored:true},'prod-readonly');
    if (method!=='GET' || virtual[1]!=='feedbacks' || !['','/comments'].includes(suffix)) return Response.json({error:'正式站镜像只读，请在测试站本地帖子互动'},{status:403});
    const query=new URLSearchParams();
    for (const k of ['target','page']) if (/^[1-9]\d{0,11}$/.test(q.get(k))) query.set(k,q.get(k));
    const result=await read(`/api/feedbacks/${Number(virtual[2])-PROD_POST_ID_OFFSET}${suffix}?${query}`);
    try {
      const data=result.data;
      if (!suffix) data.feedback=post(data.feedback);
      else if (!Array.isArray(data.comments)) throw Error();
      return response({...data,canInteract:false,readOnlyMirror:true},'prod-readonly');
    } catch { return Response.json({error:'正式站公开帖子暂不可用'},{status:404,headers:privateHeaders}); }
  }
  if (!['GET','HEAD'].includes(method) || q.get('localOnly')==='1') return null;
  if (path==='/api/leaderboard' && method==='GET') {
    const base=await local();
    if (!base.ok) return base;
    try {
      const data=await base.clone().json();
      const query=new URLSearchParams({type:data.type});
      if (data.type==='op') query.set('sort',data.sort);
      if (data.type==='song') { query.set('songId',data.song.id); query.set('difficulty',data.difficulty); }
      const result=await read('/api/leaderboard?'+query);
      const board=mergeLeaderboardPayloads(data,result?.data,data.type,data.sort);
      return board===data?base:response(board,'prod-public');
    } catch { return base; }
  }
  if (method==='GET' && ['/api/feedbacks','/api/announcements'].includes(path) && q.get('mine')!=='1') {
    const page=Number(q.get('page')||1);
    if (!Number.isSafeInteger(page) || page<1 || page>1000) return null;
    const summary=path==='/api/announcements' && q.get('format')==='summary';
    const [base,result]=await Promise.all([local(),read(path+'?page='+page+(summary?'&format=summary':''))]);
    if (!base.ok || !result) return base;
    try {
      const a=await base.clone().json(),b=result.data;
      // Each site clamps page to its own last page. Do not repeat it on later pages.
      if (!Array.isArray(b.feedbacks) || !Number.isSafeInteger(b.total) || !Number.isSafeInteger(b.pages)) return base;
      const pages=Math.max(a.pages,b.pages),current=Math.min(page,pages);
      const feedbacks=[...(a.page===current?a.feedbacks:[]),...(b.page===current?b.feedbacks.map(post):[])];
      return response({...a,feedbacks,total:a.total+b.total,page:current,pages},'hybrid-social');
    } catch { return base; }
  }
  if (method==='GET' && !q.has('asOf')) {
    let route,ttl=900,tag,valid;
    if (path==='/api/community') {
      const query=communityQuery(q);
      if (query===null) return null;
      route=path+query; tag='community'; valid=d=>Number.isSafeInteger(d?.sampleCount) && Array.isArray(d.charts);
    } else if (path==='/api/community/chunisupport' && /^(all|1[5-7]\.\d)$/.test(q.get('band'))) {
      route=path+'?band='+q.get('band'); tag='chunisupport'; ttl=1800; valid=d=>Array.isArray(d?.charts);
    } else if (path==='/api/fitted-constants') {
      route=path; tag='fitted'; ttl=1800; valid=d=>d?.m && typeof d.m==='object';
    } else if (path==='/api/catalog/query' && /^(cn|intl|jp)(_all)?$/.test(q.get('region')||'cn') && /^\d{5}$/.test(q.get('constantVersion')||'24527')) {
      const query=new URLSearchParams({region:q.get('region')||'cn',constantVersion:q.get('constantVersion')||'24527'});
      // The page asks for the packed form (`cols=1`): pass it on, so this site reads the same answer as the live one.
      for (const k of ['withWe','includeDeleted','cols']) if (['1','true'].includes(q.get(k))) query.set(k,'1');
      route=path+'?'+query; tag='catalog'; ttl=300; valid=d=>(d?.songs?.list?d.songs.list.n:d?.songs?.length)>0;
    }
    if (route) {
      const result=await read(route,ttl);
      if (!result || !valid(result.data)) return null;
      const body=JSON.stringify(result.data),digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(body));
      const etag='"m-'+[...new Uint8Array(digest,0,12)].map(b=>b.toString(16).padStart(2,'0')).join('')+'"';
      const same=(request.headers.get('If-None-Match')||'').split(',').some(t=>t.trim().replace(/^W\//,'')===etag);
      return new Response(same?null:body,{status:same?304:200,headers:{'Content-Type':'application/json','Cache-Control':'public, max-age=120','ETag':etag,'X-DeepChuni-Mirror':'prod-'+tag,
        ...(tag==='community'?{'X-Community-Source':result.hit?'dev-mirror-edge':'dev-mirror-prod'}:{}),
        ...(tag==='fitted'?{'X-Fitted-Version':String(result.data.v||'v221')}:{})}});
    }
  }
  const showcase=/^\/u\/[a-zA-Z0-9_-]{3,24}\/?$/.test(path);
  const sheet=/^\/api\/chart-sheet\/(?:\d{2}|end)\/[a-z0-9]{1,8}\/(exp|mst|ult|end)\.webp$/.test(path);
  const art=/^\/(jacket|game-art\/(character|trophy|plate|icon))\/\d{1,7}$/.test(path);
  const avatar=/^\/api\/leaderboard\/avatar\/[a-z0-9_-]{4,80}$/i.test(path);
  const social=/^\/api\/(social\/images|announcements\/avatar)\/[a-f0-9-]{36}$/.test(path);
  const theme=/^\/theme\/[a-z0-9_-]{1,64}$/i.test(path) && q.get('download')!=='1';
  const penguin=/^\/penguin-asset\/(tex|base|icon)\/[A-Za-z0-9_-]{1,48}$/.test(path);
  if (!(showcase||sheet||art||avatar||social||theme||penguin)) return null;
  const base=await local();
  if (theme || penguin) {
    // Missing private-R2 assets fall back with HTTP 200: penguin parts mark the 1x1
    // placeholder; an r2V244 avatar (the only immutable /theme/ image) is webp in R2
    // and a png/jpeg from the LXNS/SEGA source fallback.
    const fallback=penguin ? base.headers.get('X-Penguin-Placeholder')==='1' :
      base.status===200 && /immutable/.test(base.headers.get('Cache-Control')||'') &&
      (base.headers.get('Content-Type')||'').split(';')[0].trim().toLowerCase()!=='image/webp';
    if (!fallback) return base;
    const v=q.get('v'), query=penguin ? (/^[\w.-]{1,16}$/.test(v||'')?'?v='+v:'') :
      q.get('head')==='1'?'?head=1':q.get('mid')==='1'?'?mid=1':'';
    const result=await read(path+query,86400,'image');
    if (!result) return base;
    return new Response(method==='HEAD'?null:result.data,{headers:{...privateHeaders,'Content-Type':result.type,
      'Content-Security-Policy':"default-src 'none'; sandbox",'Cross-Origin-Resource-Policy':'same-origin',
      'Cache-Control':'public, max-age=86400','X-DeepChuni-Mirror':penguin?'prod-penguin':'prod-avatar-art'}});
  }
  if (base.status!==404 && !(art && base.status===502)) return base;
  if (showcase) {
    // A disabled local draft must not appear to be published via a namesake fallback.
    if (env.DB && await env.DB.prepare('SELECT 1 FROM user_showcase199 WHERE handle=?').bind(path.split('/')[2].toLowerCase()).first()) return base;
    const result=await read(path,0,'html');
    if (!result) return base;
    const html=new TextDecoder().decode(result.data).replace('<title>','<title>【测试站镜像】').replace('<head>','<head><meta name="robots" content="noindex, nofollow">');
    return new Response(method==='HEAD'?null:html,{headers:{...privateHeaders,'Content-Type':'text/html; charset=utf-8','X-DeepChuni-Mirror':'prod-showcase'}});
  }
  const size=social && ['thumb','preview'].includes(q.get('size'))?'?size='+q.get('size'):'';
  const result=await read(path+size,sheet||art?86400:0,'image');
  if (!result) return base;
  return new Response(method==='HEAD'?null:result.data,{headers:{...privateHeaders,'Content-Type':result.type,
    'Content-Security-Policy':"default-src 'none'; sandbox",'Cross-Origin-Resource-Policy':'same-origin',
    'Cache-Control':sheet||art?'public, max-age=86400':'private, no-store',
    'X-DeepChuni-Mirror':sheet?'prod-chart-sheet':art?'prod-art':avatar?'prod-avatar':'prod-social-asset'}});
}
