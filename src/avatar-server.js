const avatarById=new Map(AVATAR_CATALOG.avatars.map(a=>[a.id,a]));
const avatarImageCache=new Map(),avatarImagePending=new Map();let avatarImageBytes=0;
function avatarImageType(buffer){
 const b=new Uint8Array(buffer);
 if(b.length>=8&&[137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v))return 'image/png';
 if(b.length>=12&&[82,73,70,70].every((v,i)=>b[i]===v)&&[87,69,66,80].every((v,i)=>b[i+8]===v))return 'image/webp';
 if(b.length>=3&&b[0]===255&&b[1]===216&&b[2]===255)return 'image/jpeg';
 return null;
}
function avatarDownloadResponse(response,id,download){
 if(!download||!response.ok||(!avatarById.has(id)&&!(typeof THEME_ASSETS==='object'&&THEME_ASSETS?.[id])))return response;
 const extension={'image/png':'png','image/webp':'webp','image/jpeg':'jpg'}[response.headers.get('Content-Type')];
 if(!extension)return response;const headers=new Headers(response.headers);
 headers.set('Content-Disposition','attachment; filename="'+id+'.'+extension+'"');return new Response(response.body,{status:response.status,headers});
}
function rememberAvatarImage(id,entry){
 if(entry.bytes.byteLength>2500000)return;
 const prior=avatarImageCache.get(id);if(prior){avatarImageBytes-=prior.bytes.byteLength;avatarImageCache.delete(id);}
 while(avatarImageCache.size>=32||avatarImageBytes+entry.bytes.byteLength>8000000){const key=avatarImageCache.keys().next().value;if(key==null)break;avatarImageBytes-=avatarImageCache.get(key).bytes.byteLength;avatarImageCache.delete(key);}
 avatarImageCache.set(id,entry);avatarImageBytes+=entry.bytes.byteLength;
}
function avatarHeadUrls138(id,item){
 const urls=[];
 const rawGameId=Number.isInteger(item?.gameId)?item.gameId:(/^(?:character|mascot)-(\d+)$/.test(id)?Number(id.split('-')[1]):null);
 if(Number.isInteger(rawGameId)&&rawGameId>=0){
  urls.push('https://assets2.lxns.net/chunithm/character/'+rawGameId+'.png');
 }
 if(item?.image&&item.image.includes('chunithm.sega.jp/storage/chara/')&&item.image.includes('/illustration/')){
  urls.push(item.image.replace('/illustration/','/thumbnail/'));
 }
 return [...new Set(urls)];
}
async function avatarImageResponse(request,id,ctx,security,env={},opts={}){
 if(id==='custom-penguin-244')id='mascot-0';
 const head=Boolean(opts?.head);
 const mid=Boolean(!head&&opts?.mid);
 const item=avatarById.get(id);
 const isR2V244=Boolean(item?.r2V244===1);
 // Keep saved avatar IDs stable when a previously unnumbered character gets HDD artwork.
 const assetId=item?.r2AssetId||id;
 const isHddFull216=Boolean(!isR2V244&&item?.fullBodyR2==='v216');
 const isWikiFull212=Boolean(!isR2V244&&!isHddFull216&&item?.image&&item.image.includes('static.wikitide.net'));
 const isLxnsOnly212=Boolean(!isR2V244&&!isHddFull216&&item?.kind==='game'&&item?.image&&item.image.includes('assets2.lxns.net/chunithm/character/'));
 const urls=head
  ?avatarHeadUrls138(id,item)
  :(item?.image?[item.image,...(item.kind==='sega'||isWikiFull212)&&item.gameId!=null?['https://assets2.lxns.net/chunithm/character/'+item.gameId+'.png']:[]]:[]);
 if(!isR2V244&&!urls.length)return null;
 const memKey=isR2V244
  ?(id+(head?'#h244':mid?'#m244':'#f244'))
  :(head?(id+'#head'):(isHddFull216?(id+'#full216'):isWikiFull212?(id+'#wiki212'):id));
 const r2Key=isR2V244
  ?(head?('public-assets/avatars-head-v244/'+assetId):mid?('public-assets/avatars-mid-v244/'+assetId):('public-assets/avatars-full-v244/'+assetId))
  :(head?('public-assets/avatars-head-v2/'+id):(isHddFull216?('public-assets/avatars-full-v216/'+id):isWikiFull212?('public-assets/avatars-wiki-v212/'+id):('public-assets/avatars/'+id)));
 const altR2Key210=isR2V244
  ?(assetId!==id?'public-assets/avatars-'+(head?'head':mid?'mid':'full')+'-v244/'+id:head?('public-assets/avatars-head-v2/'+id):('public-assets/avatars-full-v216/'+id))
  :(isLxnsOnly212?(head?('public-assets/avatars/'+id):('public-assets/avatars-head-v2/'+id)):null);
 const framingHeader=head?{'X-Avatar-Framing':'headshot'}:(mid?{'X-Avatar-Framing':'mid'}:{});
 const cacheCtl=isR2V244?'public,max-age=604800,immutable':'public,max-age=86400';
 const make=entry=>new Response(entry.bytes,{headers:{...security,...framingHeader,'Content-Type':entry.type,'Cache-Control':cacheCtl}});
 const cached=avatarImageCache.get(memKey);if(cached&&Date.now()-cached.time<86400000)return make(cached);
 const cache=globalThis.caches?.default;
 const verTag=isR2V244?(head?'244-head':mid?'244-mid':'244-full'):(head?'138-head-v2':isHddFull216?'216-full-v1':isWikiFull212?'212-wiki-v2':'49');
 const cacheKey=new Request(new URL('/theme/'+encodeURIComponent(assetId)+'?avatar='+verTag,request.url));
 if(cache){try{const hit=await cache.match(cacheKey);if(hit)return hit;}catch{}}
 if(env?.SOCIAL_IMAGES){
  try{
   let obj=await env.SOCIAL_IMAGES.get(r2Key);
   if(!obj&&altR2Key210)obj=await env.SOCIAL_IMAGES.get(altR2Key210);
   if(obj){
    const bytes=await obj.arrayBuffer(),type=obj.httpMetadata?.contentType||avatarImageType(bytes);
    if(type){const entry={bytes,type,time:Date.now()};rememberAvatarImage(memKey,entry);const res=make(entry);if(cache&&ctx?.waitUntil)ctx.waitUntil(cache.put(cacheKey,res.clone()).catch(()=>{}));return res;}
   }
  }catch{}
 }
 if(!urls.length)return head?null:new Response('角色图片暂时不可用',{status:404,headers:{'Cache-Control':'no-store'}});
 if(!avatarImagePending.has(memKey)){
  if(avatarImagePending.size>=32)return head?null:new Response('图片繁忙，请重试',{status:503,headers:{'Cache-Control':'no-store','Retry-After':'3'}});
  const task=(async()=>{
   for(const url of urls){
    try{const source=new URL(url);if(!['chunithm.sega.jp','assets2.lxns.net','static.wikitide.net'].includes(source.hostname)||source.protocol!=='https:')continue;
     const response=await fetch(url,{headers:{'User-Agent':'DeepChuni/244 (+https://deepchuni.xyz)'},signal:AbortSignal.timeout(12000)});
     if(!response.ok||Number(response.headers.get('Content-Length')||0)>3000000)continue;
     const bytes=await response.arrayBuffer();if(!bytes.byteLength||bytes.byteLength>3000000)continue;
     const type=avatarImageType(bytes);if(!type)continue;
     const entry={bytes,type,time:Date.now()};rememberAvatarImage(memKey,entry);
     if(env?.SOCIAL_IMAGES&&ctx?.waitUntil&&(!isHddFull216||head)&&!isR2V244){
      ctx.waitUntil(env.SOCIAL_IMAGES.put(r2Key,bytes.slice(0),{httpMetadata:{contentType:type}}).catch(()=>{}));
      if(altR2Key210)ctx.waitUntil(env.SOCIAL_IMAGES.put(altR2Key210,bytes.slice(0),{httpMetadata:{contentType:type}}).catch(()=>{}));
     }
     return entry;
    }catch{}
   }return null;
  })().finally(()=>avatarImagePending.delete(memKey));avatarImagePending.set(memKey,task);
 }
 const entry=await avatarImagePending.get(memKey);if(!entry)return head?null:new Response('角色图片暂时不可用',{status:502,headers:{'Cache-Control':'no-store'}});
 const response=make(entry);if(cache&&ctx?.waitUntil)ctx.waitUntil(cache.put(cacheKey,response.clone()).catch(()=>{}));return response;
}
async function penguinAssetResponse244(request,kind,assetId,ctx,security,env={}){
 if(!['icon','tex','base'].includes(kind)||!/^[A-Za-z0-9_-]{1,48}$/.test(assetId))return new Response('Not found',{status:404});
 const r2Key='public-assets/penguin-v244/'+kind+'/'+assetId;
 const cache=globalThis.caches?.default;
 const reqVer=(new URL(request.url).searchParams.get('v')||(kind==='base'?'303':'244')).slice(0,16);
 const cacheKey=new Request(new URL('/penguin-asset/'+kind+'/'+assetId+'?v='+encodeURIComponent(reqVer),request.url));
 if(cache){try{const hit=await cache.match(cacheKey);if(hit)return hit;}catch{}}
 if(env?.SOCIAL_IMAGES){
  try{
   const obj=await env.SOCIAL_IMAGES.get(r2Key);
   if(obj){
    const bytes=await obj.arrayBuffer();
    const type=obj.httpMetadata?.contentType||avatarImageType(bytes)||'image/webp';
    const res=new Response(bytes,{headers:{...security,'Content-Type':type,'Cache-Control':'public,max-age=31536000,immutable'}});
    if(cache&&ctx?.waitUntil)ctx.waitUntil(cache.put(cacheKey,res.clone()).catch(()=>{}));
    return res;
   }
  }catch{}
 }
 // When R2 bucket is unpopulated/offline (e.g. local preview/standalone), serve 1x1 transparent PNG
 // with Cache-Control: no-store so penguin stages never spam 404 console errors.
 const blankPng=Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNgYGBgAAAABQABeqhXUAAAAABJRU5ErkJggg=='),c=>c.charCodeAt(0));
 return new Response(blankPng,{status:200,headers:{...security,'Content-Type':'image/png','Cache-Control':'no-store','X-Penguin-Placeholder':'1'}});
}
