// Only immutable kit directories are published. The manifest itself stays private.
const chartPublished=new WeakMap();
const chartThrottle=chartKeys.createRateLimiter();
function chartKitVersion(env){
 const version=env.CHART_KIT_VERSION;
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
 const bucket=env.SOCIAL_IMAGES;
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
 if(/^\/chart-kit\/music\/\d{4}\.mp3$/.test(path)){
  if(!['GET','HEAD'].includes(request.method))return fail(405);
  return chartMusicResponse(request,bucket,path.slice(1),fail);
 }
 if(request.method!=='GET')return fail(405);
 const prefix='/chart-kit/'+version+'/';
 if(!path.startsWith(prefix))return fail(404);
 const file=path.slice(prefix.length);
 // Executable modules come only from the site's static assets, never the image bucket.
 if(/^sdk\/(?:(?:viewer|chart|overview|player)|chunks\/[\w-]+)\.js$/.test(file)){
  return env.ASSETS?env.ASSETS.fetch(request):fail(404);
 }
 if(!/^(?:catalog\.json|songs\/\d{4}\.json|charts\/[a-f0-9]{64}\.mck|assets\/(?:[\w-]+\/)*[\w-]+\.(?:audio\.json|json|webp|webp\.bin|bin))$/.test(file))return fail(404);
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

async function chartMusicResponse(request,bucket,key,fail){
 const meta=await bucket.head(key);
 if(!meta?.size)return fail(404);
 const {size,httpEtag}=meta;
 const headers={...security,'Content-Type':'audio/mpeg','Accept-Ranges':'bytes','Cache-Control':'private, max-age=3600'};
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
 const version=chartKitVersion(env);
 if(!version||env.CHART_VIEWER!=='all')return null;
 const direct=String(songId).padStart(4,'0')+'_0'+difficulty;
 const {latest}=await chartPublication(env.SOCIAL_IMAGES,version);
 const id=latest.has(direct)?direct:weId?chartWeMap[weId]:null;
 if(!id)return null;
 const revision=latest.get(id);
 return revision?{version,id,revision}:null;
}
