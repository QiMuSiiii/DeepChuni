import {copyJacketAssets90} from './jacket-assets90.mjs';
import {chartViewerRelease} from '../src/chart-kit-assets.mjs';
import {prepareMotionAssets} from './motion-assets.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {promisify} from 'node:util';
import {brotliCompress,constants as zlib,gzipSync} from 'node:zlib';
const root=path.resolve(import.meta.dirname,'..'),out=path.join(root,'deploy/cloudflare');
await fs.mkdir(path.join(out,'public/_bundled'),{recursive:true});
await prepareMotionAssets(path.join(out,'public'));
await chartViewerRelease(path.join(out,'public'));
let source=await fs.readFile(path.join(root,'worker/index.js'),'utf8');
const extract=name=>{const re=new RegExp('(^|\\n)const '+name+'=(.*);(?=\\r?\\n)');const m=source.match(re);if(!m)throw Error('Missing '+name);return {re,value:JSON.parse(m[2])};};
for(const [name,file] of [['HTML','index.html'],['APP','app.js'],['CSS','app.css']]){const {re,value}=extract(name);await fs.writeFile(path.join(out,'public',file),value);source=source.replace(re,(_,prefix)=>prefix+'const '+name+'="";');}
// Cloudflare serves these files without the Worker (run_worker_first in wrangler.jsonc), so they have to exist here and
// carry their own cache rule. The names in the two folders are content hashes.
await fs.copyFile(path.join(root,'src/assets/favicon.ico'),path.join(out,'public/favicon.ico'));
await fs.writeFile(path.join(out,'public/_headers'),[['/_jackets/*','31536000, immutable'],['/_bundled/*','31536000, immutable'],['/favicon.ico','604800']]
 .map(([files,age])=>`${files}\n  Cache-Control: public, max-age=${age}\n  X-Content-Type-Options: nosniff\n`).join(''));
// Served to browsers that accept brotli (server.js).
await Promise.all(['app.js','app.css'].map(async file=>{
 const text=await fs.readFile(path.join(out,'public',file));
 await fs.writeFile(path.join(out,'public',file+'.br'),await promisify(brotliCompress)(text,{params:{[zlib.BROTLI_PARAM_MODE]:zlib.BROTLI_MODE_TEXT,[zlib.BROTLI_PARAM_SIZE_HINT]:text.length}}));
}));
let assets=0;const writtenBundled=new Set();
for(const name of ['THEME_ASSETS','ASSETS']){const {re,value}=extract(name);for(const [id,a] of Object.entries(value)){if(!a.b64)continue;const data=Buffer.from(a.b64,'base64'),key=createHash('sha256').update(data).digest('hex');await fs.writeFile(path.join(out,'public/_bundled',key),data);writtenBundled.add(key);delete a.b64;a.assetKey=key;assets++;}source=source.replace(re,(_,prefix)=>prefix+'const '+name+'='+JSON.stringify(value)+';');}
let prunedBundled=0;for(const existing of await fs.readdir(path.join(out,'public/_bundled'))){if(!writtenBundled.has(existing)){await fs.rm(path.join(out,'public/_bundled',existing),{force:true});prunedBundled++;}}
source=source.replaceAll('Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0))',"await (await env.ASSETS.fetch(new Request(new URL('/_bundled/'+a.assetKey,request.url)))).arrayBuffer()");
source=source.replaceAll('Uint8Array.from(atob(def.b64),c=>c.charCodeAt(0))',"await (await env.ASSETS.fetch(new Request(new URL('/_bundled/'+def.assetKey,request.url)))).arrayBuffer()");
source=source.replace('new Response(APP,',"new Response(await (await env.ASSETS.fetch(new Request(new URL('/app.js',request.url)))).text(),");
source=source.replace('new Response(CSS,',"new Response(await (await env.ASSETS.fetch(new Request(new URL('/app.css',request.url)))).text(),");
// Only the two names above are converted. Under any other name this decoder would fail on Cloudflare, where the bundle
// has no b64.
if(/from\(atob\(\w+\.b64\)/.test(source))throw Error('Unconverted asset decoder');
await fs.writeFile(path.join(out,'app.mjs'),source);
const jacketManifest90=JSON.parse(await fs.readFile(path.join(root,'src/jacket-thumbs90.json'),'utf8'));
const jacketAssets90Count=await copyJacketAssets90(jacketManifest90,new URL('../src/assets/jackets90/',import.meta.url),new URL('../deploy/cloudflare/public/_jackets/',import.meta.url));
const report={jacketAssets:jacketAssets90Count,sourceRuntimeSha256:createHash('sha256').update(await fs.readFile(path.join(root,'worker/index.js'))).digest('hex'),workerBytes:Buffer.byteLength(source),gzipBytes:gzipSync(source).byteLength,assets,privateFilesInPublic:0};
await fs.writeFile(path.join(out,'build-report.json'),JSON.stringify(report,null,2)+'\n');console.log(report);
