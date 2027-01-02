// Only immutable kit directories are published. The manifest itself stays private.
const chartReleaseVersion='d5fabac-20261231-dev-0eb2eb46';
const chartPreviewRelease=/*@chart-preview*/{};
const chartReleaseModules={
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
 if(env.DEV_SITE==='1')return chartReleaseVersion;
 const version=env.CHART_KIT_VERSION??chartReleaseVersion;
 return typeof version==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(version)&&env.SOCIAL_IMAGES&&
  /^[a-f0-9]{64}$/i.test(env.MUNIPLAY_CHART_MASTER_KEY||'')?version:null;
}
async function chartPublication(bucket,version){
 const cached=chartPublished.get(bucket);
 if(cached?.version===version)return cached.index;
 const index=bucket.get('chart-kit/'+version+'/charts/manifest.json')
  .then(object=>object.json())
  .then(entries=>{
   const published=new Set(),latest=new Map();
   for(const {id,revision} of entries){
    published.add(id+'/'+revision);
    if(Number(revision)>Number(latest.get(id)||0))latest.set(id,String(revision));
   }
   return {published,latest};
  });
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
 if(mirror&&/^\/chart-kit\/music\/\d{4}\.(?:mp3|audio\.json)$/.test(path)){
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
    const signed=request.headers.has('X-Render-Signature')&&
     (await renderClientVerifyIncoming(request,new URL(request.url).search,[env.RENDER_SHARED_SECRET,env.RENDER_SHARED_SECRET_NEXT])).ok;
    const retry=signed?0:chartThrottle(chartClient(request));
    if(retry)return new Response(null,{status:429,headers:{'Retry-After':String(retry)}});
    if(!/^\d{4}_0[0-5]$/.test(id)||!/^[1-9]\d*$/.test(revision))return false;
    return (await chartPublication(bucket,version)).published.has(id+'/'+revision);
   }
  });
 }
 const music=/^\/chart-kit\/music\/(\d{4})\.(mp3|audio\.json)$/.exec(path);
 if(music){
  if(!['GET','HEAD'].includes(request.method))return fail(405);
  return chartMusicResponse(request,bucket,'chart-kit/music/'+music[1]+'.mp3',music[2]==='mp3'?'audio/mpeg':'application/json',fail);
 }
 if(request.method!=='GET')return fail(405);
 const prefix='/chart-kit/'+version+'/';
 if(!path.startsWith(prefix))return fail(404);
 const preview=chartPreviewRelease;
 // A new base URL keeps the atlas metadata and SDK together even in a warm browser.
 // Song data, sealed charts, sounds and optional stages still use their original R2 keys.
 const viewerPrefix=prefix+preview.viewer.folder+'/';
 const viewer=path.startsWith(viewerPrefix)&&(version===preview.kit||version===preview.viewer.commit+'-local');
 const file=path.slice(viewer?viewerPrefix.length:prefix.length);
 const bundled=viewer&&Object.hasOwn(preview.pinned,file);
 if(viewer&&!bundled&&(file.startsWith('sdk/')||file.startsWith('assets/atlases/')))return fail(404);
 const digest=bundled?preview.pinned[file]:version===preview.kit&&Object.hasOwn(preview.modules,file)?preview.modules[file]:
  version===chartReleaseVersion&&Object.hasOwn(chartReleaseModules,file)?chartReleaseModules[file]:null;
 if(!mirror&&!digest&&(/^sdk\/(?:(?:viewer|chart|overview|player)|chunks\/[\w-]+)\.js$/.test(file)||
    (version===preview.kit.split('-')[0]+'-local'&&Object.hasOwn(preview.modules,file)))){
  return env.ASSETS?env.ASSETS.fetch(request):fail(404);
 }
 const extra='assets/'+preview.assets+'/';
 const visual=file.startsWith(extra)&&/^(?:manifest\.json|hud\/[\w-]+\.(?:png|json)|stages\/0000(?:0\d|1[0-2])\/(?:scene\/)?[\w-]+\.(?:png|json|mesh\.json))$/.test(file.slice(extra.length));
 if(file.startsWith('assets/arcade-')&&!visual)return fail(404);
 if(!digest&&!visual&&!/^(?:catalog\.json|songs\/\d{4}\.json|charts\/[a-f0-9]{64}\.mck|assets\/(?:[\w-]+\/)*[\w-]+\.(?:audio\.json|webp\.json|json|webp|webp\.bin|bin))$/.test(file))return fail(404);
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
 const object=bundled?await env.ASSETS?.fetch(new Request(new URL('/chart-kit/'+preview.viewer.folder+'/'+file,url))):
  await bucket.get(prefix.slice(1)+file);
 if(!object||(bundled&&!object.ok))return fail(404);
 let body=object.body;
 if(digest){
  body=await object.arrayBuffer();
  const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',body)),v=>v.toString(16).padStart(2,'0')).join('');
  if(actual!==digest)return fail(502);
 }
 const type=digest&&file.endsWith('.js')?'text/javascript; charset=utf-8':file.endsWith('.png')?'image/png':file.endsWith('.webp')?'image/webp':
  file.endsWith('.json')&&!file.endsWith('.mesh.json')?'application/json':'application/octet-stream';
 const result=new Response(body,{headers:{...security,'Content-Type':type,'Cache-Control':'public, max-age=31536000, immutable'}});
 if(cache&&ctx?.waitUntil)ctx.waitUntil(cache.put(url.href,result.clone()).catch(()=>{}));
 return result;
}
async function chartMusicResponse(request,bucket,key,contentType,fail){
 const meta=await bucket.head(key);
 if(!meta?.size)return fail(404);
 const {size,httpEtag}=meta;
 const headers={...security,'Content-Type':contentType,'Accept-Ranges':'bytes','Cache-Control':'private, max-age=3600, no-transform'};
 if(httpEtag)headers.ETag=httpEtag;
 const condition=request.headers.get('If-Range');
 const match=request.method==='GET'&&(!condition||condition===httpEtag)&&/^bytes=(\d*)-(\d*)$/.exec(request.headers.get('Range')||'');
 let range;
 if(match&&(match[1]||match[2])){
  const offset=match[1]?Number(match[1]):Math.max(0,size-Number(match[2]));
  const end=match[1]&&match[2]?Math.min(size-1,Number(match[2])):size-1;
  if(offset>end)return new Response(null,{status:416,headers:{...headers,'Content-Range':'bytes */'+size,'Cache-Control':'no-store'}});
  range={offset,length:end-offset+1};
  headers['Content-Range']='bytes '+offset+'-'+end+'/'+size;
 }
 headers['Content-Length']=String(range?.length??size);
 if(request.method==='HEAD')return new Response(null,{headers});
 const object=await bucket.get(key,{range,...(httpEtag?{onlyIf:{etagMatches:meta.etag}}:{})});
 if(!object?.body)return fail(object?412:404);
 return new Response(object.body,{status:range?206:200,headers});
}

const chartWeMap=/*@chart-we-map*/{};
async function publishedSongChart(env,songId,difficulty,weId){
 const version=await visibleChartKit(env,false);
 if(!version)return null;
 const direct=String(songId).padStart(4,'0')+'_0'+difficulty;
 const {latest}=await chartPublication(env.SOCIAL_IMAGES,version);
 const id=latest.has(direct)?direct:weId?chartWeMap[weId]:null;
 if(!id)return null;
 const revision=latest.get(id);
 return revision?{version,id,revision}:null;
}

// VERSION.json is the last object uploaded. Keep the legacy viewer until the release is complete.
const chartReady=new WeakMap();
function chartViewerEnabled(env,admin=false){
 return (env.CHART_VIEWER??'all')==='all'||(env.CHART_VIEWER==='admin'&&admin);
}
async function visibleChartKit(env,admin){
 const version=chartKitVersion(env);
 if(!version||!chartViewerEnabled(env,admin))return null;
 if(env.DEV_SITE==='1'||version!==chartReleaseVersion)return version;
 const bucket=env.SOCIAL_IMAGES;
 if(chartReady.get(bucket)===version)return version;
 try{
  if(await bucket.head('chart-kit/'+version+'/VERSION.json')){
   chartReady.set(bucket,version);
   return version;
  }
 }catch{}
 return null;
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
