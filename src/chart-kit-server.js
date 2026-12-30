// Only immutable kit directories are published. The manifest itself stays private.
// Only these pinned SDK modules can be served by the dev mirror.
const chartDevVersion='d5fabac-20261231-dev-0eb2eb46';
const chartDevModules={
 "sdk/chart.js": "5909f4d1bb459a673f1536f774812fccc62c97c34bc2a3d82f95c77d2a16f67f",
 "sdk/chunks/arbiter-Dab_KZYv.js": "9b3b09ab76c1f11dd1051480dfe45061d1609c075d91866ffd6d59c1564d6416",
 "sdk/chunks/chart-diff-l4sWlA5l.js": "2ee178a70364029aab3ecffadf30c6a46e3eeb0b9909337afacafb7574c07fda",
 "sdk/chunks/engine-hLlUEXjW.js": "18498aa6c42dbf68ddd4f7a72249c1bea0ce92694896a8faf8ceacd507e858d8",
 "sdk/chunks/note-model-batcher-DGxHMeP2.js": "d67ba0c720d30dc57e1b53e0db3a83c3078007141c875aa8535346fbcdcbc93d",
 "sdk/chunks/slide-engine-BO57YFbB.js": "7f657665558904aafa2b582c840d54531ca86088a457ada8b49f8b416276560b",
 "sdk/chunks/view-CGk76XEq.js": "e14dc4d5874ffbe1fc7b08305b0169322d265b4fcc2716ed45cdfbcd653a6190",
 "sdk/overview.js": "03d4003a883a427e343e605c87931ef31454ea0263d5f6e05236330023e4b1e9",
 "sdk/player.js": "bd56a376fe3d4b4e0726fb7166bd69ea2dfb08117c99fcd5d2fd6ae5720706a9",
 "sdk/viewer.js": "6f75dfea8ce74996ad05185c380ab1aa1a3443b0b35bd929bc9130f6bba020dd"
};
const chartPublished=new WeakMap();
const chartThrottle=chartKeys.createRateLimiter();
function chartKitVersion(env){
 if(env.DEV_SITE==='1')return chartDevVersion;
 const version=env.CHART_KIT_VERSION;
 return typeof version==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(version)&&env.SOCIAL_IMAGES&&
  /^[a-f0-9]{64}$/i.test(env.MUNIPLAY_CHART_MASTER_KEY||'')?version:null;
}
async function chartPublication(bucket,version){
 const cached=chartPublished.get(bucket);
 if(cached?.version===version)return cached.index;
 const index=bucket.get('chart-kit/'+version+'/charts/manifest.json')
  .then(object=>object.json())
  .then(entries=>new Set(entries.map(({id,revision})=>id+'/'+revision)));
 chartPublished.set(bucket,{version,index});
 try{return await index;}
 catch(error){
  if(chartPublished.get(bucket)?.index===index)chartPublished.delete(bucket);
  throw error;
 }
}
function chartClient(request){
 const ip=request.headers.get('CF-Connecting-IP')||'local';
 if(!ip.includes(':'))return ip;
 // Count the IPv6 /64, including compressed addresses.
 const [a,b='']=ip.split('::'),left=a?a.split(':'):[],right=b?b.split(':'):[];
 return left.concat(Array(Math.max(0,8-left.length-right.length)).fill('0'),right)
  .slice(0,4).map(x=>parseInt(x,16).toString(16)).join(':');
}
async function chartKitRequest(request,env,ctx,path){
 const fail=status=>new Response(null,{status,headers:{'Cache-Control':'no-store'}});
 const version=chartKitVersion(env);
 if(!version)return fail(404);
 const mirror=env.DEV_SITE==='1';
 const bucket=env.SOCIAL_IMAGES;
 if(mirror&&/^\/chart-kit\/music\/\d{4}\.mp3$/.test(path)){
  if(!['GET','HEAD'].includes(request.method))return fail(405);
  const range=request.headers.get('Range');
  return mirrorChart(path,request.method,range&&/^bytes=\d{0,12}-\d{0,12}$/.test(range)?{Range:range}:{});
 }
 if(mirror&&path==='/api/chart-key'){
  if(request.method!=='GET')return fail(405);
  const q=new URL(request.url).searchParams,id=q.get('id'),revision=q.get('revision');
  if(q.getAll('id').length!==1||q.getAll('revision').length!==1||!/^\d{4}_0[0-5]$/.test(id)||!/^\d{1,6}$/.test(revision))return fail(400);
  const retry=chartThrottle(chartClient(request));
  if(retry)return new Response(null,{status:429,headers:{'Retry-After':String(retry),'Cache-Control':'no-store'}});
  return mirrorChart(path+'?id='+id+'&revision='+revision,'GET',{});
 }
 if(path==='/api/chart-key'){
  return chartKeys.handleKeyRequest(request,{
   masterKey:Uint8Array.from(env.MUNIPLAY_CHART_MASTER_KEY.match(/../g),x=>parseInt(x,16)),
   async authorize({id,revision}){
    const retry=chartThrottle(chartClient(request));
    if(retry)return new Response(null,{status:429,headers:{'Retry-After':String(retry)}});
    if(!/^\d{4}_0[0-5]$/.test(id)||!/^[1-9]\d*$/.test(revision))return false;
    return (await chartPublication(bucket,version)).has(id+'/'+revision);
   }
  });
 }
 if(request.method!=='GET')return fail(405);
 const prefix='/chart-kit/'+version+'/';
 if(!path.startsWith(prefix))return fail(404);
 const file=path.slice(prefix.length);
 const digest=env.DEV_SITE==='1'&&version===chartDevVersion&&Object.hasOwn(chartDevModules,file)?chartDevModules[file]:null;
 if(!mirror&&!digest&&/^sdk\/(?:(?:viewer|chart|overview|player)|chunks\/[\w-]+)\.js$/.test(file)){
  return env.ASSETS?env.ASSETS.fetch(request):fail(404);
 }
 if(!digest&&!/^(?:catalog\.json|songs\/\d{4}\.json|charts\/[a-f0-9]{64}\.mck|assets\/(?:[\w-]+\/)*[\w-]+\.(?:audio\.json|json|webp|webp\.bin|bin))$/.test(file))return fail(404);
 if(mirror){
  const res=await mirrorChart(path,'GET',{});
  if(!digest||!res.ok)return res;
  const bytes=await res.arrayBuffer();
  if(await chartDigest(bytes)!==digest)return fail(502);
  return new Response(bytes,{headers:res.headers});
 }
 const url=new URL(request.url);
 url.search='';
 const cache=globalThis.caches?.default;
 const hit=await cache?.match(url.href).catch(()=>null);
 if(hit)return hit;
 const object=await bucket.get(path.slice(1));
 if(!object)return fail(404);
 const type=file.endsWith('.webp')?'image/webp':file.endsWith('.json')&&!file.endsWith('.audio.json')?'application/json':'application/octet-stream';
 const result=new Response(object.body,{headers:{...security,'Content-Type':type,'Cache-Control':'public, max-age=31536000, immutable'}});
 if(cache&&ctx?.waitUntil)ctx.waitUntil(cache.put(url.href,result.clone()).catch(()=>{}));
 return result;
}

async function chartDigest(bytes){
 const digest=await crypto.subtle.digest('SHA-256',bytes);
 return Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('');
}

// Only public paths constructed above are fetched. No incoming cookies, tokens or origin headers.
async function mirrorChart(route,method,headers){
 const fail=()=>new Response(null,{status:502,headers:{'Cache-Control':'no-store'}});
 try{
  const res=await fetch('https://deepchuni.xyz'+route,{method,headers,redirect:'manual',signal:AbortSignal.timeout(15000)});
  if(res.headers.has('Set-Cookie')||res.status>=300&&res.status<400)return fail();
  const out=new Headers({...security,'X-DeepChuni-Mirror':'prod-chart-kit'});
  for(const name of ['Content-Type','Content-Length','Content-Range','Accept-Ranges','ETag','Retry-After']){
   if(res.headers.has(name))out.set(name,res.headers.get(name));
  }
  if(res.headers.has('Content-Encoding'))out.delete('Content-Length');
  out.set('Cache-Control',!res.ok||route.startsWith('/api/')?'no-store':res.headers.get('Cache-Control')||'no-store');
  return new Response(method==='HEAD'?null:res.body,{status:res.status,headers:out});
 }catch{return fail();}
}
