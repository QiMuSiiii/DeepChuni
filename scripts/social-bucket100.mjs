import {mkdir,writeFile,readFile,unlink,stat} from 'node:fs/promises';
import {resolve,dirname,sep} from 'node:path';
// The self-hosted build supplies the same private object interface on its local data volume.
export function localImageBucket100(directory,chartsDirectory=''){
 const root=resolve(directory),chartsRoot=chartsDirectory?resolve(chartsDirectory):'';
 const file=key=>{if(key.includes('..')||!/^(?:social100\/[a-f0-9-]{36}\/(?:full|thumb)|challenge-proof\/[a-f0-9-]{36}\/(?:full|thumb)|collectible-asset\/[a-f0-9-]{36}\/(?:full|thumb)|public-assets\/ann-avatar\/[a-f0-9-]{36}|qqbot(?:-(?:constants|help|version))?\/(?:[a-zA-Z0-9._-]{1,64}\/)?[a-zA-Z0-9._-]{1,128}\.(?:png|jpg|jpeg|webp)|catalog-data\/(?:manifest\.json|[a-z0-9_-]+\.json(?:\.gz)?|jackets\/\d{1,7}\.(?:webp|png|jpg))|statistics\/fitted-constants\/(?:latest|prev)\.json\.gz|releases\/renderer\/(?:(?:desired|stable)\.json|bootstrap\.enc))$/.test(key))throw Error('Invalid image key');const target=resolve(root,...key.split('/'));if(!target.startsWith(root+sep))throw Error('Image path outside storage');return target;};
 const guessMime=b=>{if(b.length>=4&&b[0]===137&&b[1]===80&&b[2]===78&&b[3]===71)return 'image/png';if(b.length>=12&&b[0]===82&&b[1]===73&&b[2]===70&&b[3]===70&&b[8]===87&&b[9]===69&&b[10]===66&&b[11]===80)return 'image/webp';if(b.length>=6&&b[0]===71&&b[1]===73&&b[2]===70&&b[3]===56&&(b[4]===55||b[4]===57)&&b[5]===97)return 'image/gif';if(b.length>=3&&b[0]===255&&b[1]===216)return 'image/jpeg';if(b.length>=2&&b[0]===0x1f&&b[1]===0x8b)return 'application/gzip';return 'application/json; charset=utf-8';};
 const chartFile=key=>{
  if(!chartsRoot)return null;
  const m=key.match(/^sdvxin-charts\/(\d{2}|end)\/([a-z0-9]{1,8}_(?:exp|mst|ult|end)\.webp)$/);
  if(!m)return null;
  const target=resolve(chartsRoot,m[1],m[2]);
  if(!target.startsWith(chartsRoot+sep))return null;
  return target;
 };
 return {
  async put(key,value){const path=file(key);await mkdir(dirname(path),{recursive:true});const bytes=value instanceof Blob?new Uint8Array(await value.arrayBuffer()):(typeof value==='string'?new TextEncoder().encode(value):value);await writeFile(path,bytes);return {key,size:bytes.byteLength};},
  async head(key){
   const cp=chartFile(key);
   if(cp){try{const st=await stat(cp);return {size:st.size,httpMetadata:{contentType:'image/webp'}};}catch(e){if(e.code==='ENOENT')return null;throw e;}}
   if(!/^(?:social100\/|challenge-proof\/|collectible-asset\/|public-assets\/ann-avatar\/|qqbot(?:-(?:constants|help|version))?\/|catalog-data\/|statistics\/fitted-constants\/|releases\/renderer\/)/.test(key))return null;
   try{const st=await stat(file(key));return {size:st.size};}catch(e){if(e.code==='ENOENT')return null;throw e;}
  },
  async get(key){
   const cp=chartFile(key);
   if(cp){try{const bytes=await readFile(cp);return {body:new Uint8Array(bytes),size:bytes.length,httpMetadata:{contentType:'image/webp'},async arrayBuffer(){return bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);}};}catch(e){if(e.code==='ENOENT')return null;throw e;}}
   if(!/^(?:social100\/|challenge-proof\/|collectible-asset\/|public-assets\/ann-avatar\/|qqbot(?:-(?:constants|help|version))?\/|catalog-data\/|statistics\/fitted-constants\/|releases\/renderer\/)/.test(key))return null;
   try{const bytes=await readFile(file(key));const arr=new Uint8Array(bytes);return {body:arr,size:bytes.length,httpMetadata:{contentType:guessMime(arr)},async arrayBuffer(){return arr.buffer.slice(arr.byteOffset,arr.byteOffset+arr.byteLength);}};}catch(e){if(e.code==='ENOENT')return null;throw e;}
  },
  async delete(keys){for(const key of Array.isArray(keys)?keys:[keys])try{await unlink(file(key));}catch(e){if(e.code!=='ENOENT')throw e;}}
 };
}
