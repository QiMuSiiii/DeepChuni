import {readFile,mkdir,copyFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
export function jacketAssets90(directory){
 return {async fetch(request){
  const name=new URL(typeof request==='string'?request:request.url).pathname;
  if(/^\/motion\/(?:[\w-]+\/)*[\w-]+\.(?:txt|css|mjs|json)$/.test(name)||
     /^\/chart-kit\/viewer-[a-f0-9]{16}\/(?:sdk|assets\/atlases)\/(?:[\w-]+\/)*[\w-]+\.(?:js|json|webp|webp\.json)$/.test(name)){
   const base=directory.href.includes('/src/assets/')?'../../../deploy/cloudflare/public/':'../';
   try{return new Response(await readFile(new URL(base+name.slice(1),directory)))}
   catch{return new Response('Not found',{status:404})}
  }
  const match=new URL(typeof request==='string'?request:request.url).pathname.match(/^\/_jackets\/([a-f0-9]{64})\.webp$/);
  if(!match)return new Response('Not found',{status:404});
  try{const data=await readFile(new URL(match[1]+'.webp',directory));return new Response(typeof request!=='string'&&request.method==='HEAD'?null:data,{headers:{'Content-Type':'image/webp','Content-Length':String(data.length)}});}catch{return new Response('Not found',{status:404});}
 }};
}
export async function copyJacketAssets90(manifest,source,target){
 await mkdir(target,{recursive:true});const unique=[...new Map(Object.values(manifest.files).map(f=>[f.asset,f])).values()];let cursor=0;
 await Promise.all(Array.from({length:16},async()=>{while(cursor<unique.length){const file=unique[cursor++];if(!/^[a-f0-9]{64}$/.test(file.asset))throw Error('Invalid jacket hash');const from=new URL(file.asset+'.webp',source),data=await readFile(from);if(data.length!==file.bytes||createHash('sha256').update(data).digest('hex')!==file.asset||data.toString('ascii',8,12)!=='WEBP')throw Error('Jacket asset integrity failed');await copyFile(from,new URL(file.asset+'.webp',target));}}));
 return unique.length;
}
