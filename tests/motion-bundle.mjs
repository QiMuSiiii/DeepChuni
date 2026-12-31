// Exercise the production /motion/ routes against the emitted Cloudflare assets.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readdir} from 'node:fs/promises';
import {jacketAssets90} from '../scripts/jacket-assets90.mjs';
import app from '../deploy/cloudflare/app.mjs';

const origin='https://test.invalid';
const assets=jacketAssets90(new URL('../src/assets/jackets90/',import.meta.url));
const env={ASSETS:{fetch(req){
 assert.equal(req.headers.get('Cookie'),null);
 assert.equal(new URL(req.url).search,'');
 return assets.fetch(req);
}}};
const get=(path,method='GET')=>app.fetch(new Request(origin+path,{method,headers:{Cookie:'session=test'}}),env,{waitUntil(){}});
const index=await get('/motion/index.html?chart=918-3');
assert.equal(index.status,200);
assert.equal(index.headers.get('Cache-Control'),'no-cache');
assert.match(index.headers.get('Content-Security-Policy'),/worker-src 'self' blob:/);
const html=await index.text();
assert.equal(await (await get('/motion/')).text(),html);
const entry=html.match(/<script type="module" src="(\/motion\/bundle\/([a-f0-9]{64})\/)app\.mjs"><\/script>/);
assert(entry,'the HTML must load the fingerprinted module entry');
assert(!html.includes('src="/motion/labeler/app.mjs"'));
const [,base,revision]=entry;
const preloads=[...html.matchAll(/<link rel="modulepreload" href="([^"]+)">/g)].map(m=>m[1]);
assert(preloads.length>0,'the motion worker and app should share code');
const files=await readdir(new URL('../deploy/cloudflare/public'+base,import.meta.url));
const shared=files.filter(f=>f.startsWith('shared-'));
assert.deepEqual(preloads,shared.sort().map(name=>base+name));
assert.deepEqual(files.sort(),['app.mjs','motion-worker.mjs',...shared]);
const digest=createHash('sha256');
const modules=new Map();
for(const name of files){
 const res=await get(base+name);
 assert.equal(res.status,200,name);
 assert.match(res.headers.get('Content-Type'),/^text\/javascript/);
 assert.equal(res.headers.get('Cache-Control'),'public, max-age=31536000, immutable');
 const bytes=Buffer.from(await res.arrayBuffer());
 digest.update(name+'\0'+bytes.length+'\0').update(bytes);
 modules.set(name,bytes.toString());
}
assert.equal(digest.digest('hex'),revision,'all compiled app and worker bytes must be covered');
assert.match(modules.get('app.mjs'),/new URL\(["']\.\/motion-worker\.mjs["'],\s*import\.meta\.url\)/);
for(const name of ['app.mjs','motion-worker.mjs']){
 assert(shared.some(chunk=>modules.get(name).includes('./'+chunk)),name+' imports shared code');
}
const head=await get(base+'motion-worker.mjs','HEAD');
assert.equal(head.status,200);
assert.equal(await head.text(),'');
assert.equal((await get('/motion/bundle/missing/app.mjs')).status,404);
for(const path of ['catalog.json','labeler/app.mjs','labeler/motion-worker.mjs','labeler/workbench.css']){
 const res=await get('/motion/'+path);
 assert.equal(res.status,200,path);
 assert.equal(res.headers.get('Cache-Control'),'no-cache',path);
}
assert.equal((await get('/motion/data/3-2.json')).headers.get('Cache-Control'),'public, max-age=1800');
console.log('Motion app and module worker share a content-addressed bundle, with uncached HTML and source compatibility.');
