import {copyJacketAssets90} from './jacket-assets90.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
const root=path.resolve(import.meta.dirname,'..'),out=path.join(root,'deploy/cloudflare');
await fs.mkdir(path.join(out,'public/_bundled'),{recursive:true});
let source=await fs.readFile(path.join(root,'worker/index.js'),'utf8');
const extract=name=>{const re=new RegExp('(^|\\n)const '+name+'=(.*);(?=\\r?\\n)');const m=source.match(re);if(!m)throw Error('Missing '+name);return {re,value:JSON.parse(m[2])};};
for(const [name,file] of [['HTML','index.html'],['APP','app.js'],['CSS','app.css']]){const {re,value}=extract(name);await fs.writeFile(path.join(out,'public',file),value);source=source.replace(re,(_,prefix)=>prefix+'const '+name+'="";');}
let assets=0;const writtenBundled=new Set();
for(const name of ['THEME_ASSETS','ASSETS']){const {re,value}=extract(name);for(const [id,a] of Object.entries(value)){if(!a.b64)continue;const data=Buffer.from(a.b64,'base64'),key=createHash('sha256').update(data).digest('hex');await fs.writeFile(path.join(out,'public/_bundled',key),data);writtenBundled.add(key);delete a.b64;a.assetKey=key;assets++;}source=source.replace(re,(_,prefix)=>prefix+'const '+name+'='+JSON.stringify(value)+';');}
let prunedBundled=0;for(const existing of await fs.readdir(path.join(out,'public/_bundled'))){if(!writtenBundled.has(existing)){await fs.rm(path.join(out,'public/_bundled',existing),{force:true});prunedBundled++;}}
source=source.replaceAll('Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0))',"await (await env.ASSETS.fetch(new Request(new URL('/_bundled/'+a.assetKey,request.url)))).arrayBuffer()");
source=source.replaceAll('Uint8Array.from(atob(def.b64),c=>c.charCodeAt(0))',"await (await env.ASSETS.fetch(new Request(new URL('/_bundled/'+def.assetKey,request.url)))).arrayBuffer()");
source=source.replace('new Response(APP,',"new Response(await (await env.ASSETS.fetch(new Request(new URL('/app.js',request.url)))).text(),");
source=source.replace('new Response(CSS,',"new Response(await (await env.ASSETS.fetch(new Request(new URL('/app.css',request.url)))).text(),");
source=source.replace('new Response(HTML,',"new Response(await (await env.ASSETS.fetch(new Request(new URL('/index.html',request.url)))).text(),");
if(source.includes('atob(a.b64)')||source.includes('atob(def.b64)'))throw Error('Unconverted asset decoder');
await fs.writeFile(path.join(out,'app.mjs'),source);
const jacketManifest90=JSON.parse(await fs.readFile(path.join(root,'src/jacket-thumbs90.json'),'utf8'));
const jacketAssets90Count=await copyJacketAssets90(jacketManifest90,new URL('../src/assets/jackets90/',import.meta.url),new URL('../deploy/cloudflare/public/_jackets/',import.meta.url));
const report={jacketAssets:jacketAssets90Count,sourceRuntimeSha256:createHash('sha256').update(await fs.readFile(path.join(root,'worker/index.js'))).digest('hex'),workerBytes:Buffer.byteLength(source),gzipBytes:gzipSync(source).byteLength,assets,privateFilesInPublic:0};
await fs.writeFile(path.join(out,'build-report.json'),JSON.stringify(report,null,2)+'\n');console.log(report);
