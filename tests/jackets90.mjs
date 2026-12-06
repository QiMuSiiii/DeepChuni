import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {createHash} from 'node:crypto';import worker from '../worker/index.js';import {jacketAssets90} from '../scripts/jacket-assets90.mjs';
const manifest=JSON.parse(await fs.readFile('src/jacket-thumbs90.json','utf8')),originalFetch=globalThis.fetch,originalCaches=globalThis.caches;let external=0,assetCalls=0;
const assets=jacketAssets90(new URL('../src/assets/jackets90/',import.meta.url)),env={ASSETS:{fetch(request){assetCalls++;return assets.fetch(request);}}};
try{
 for(const [id,file]of Object.entries(manifest.files)){assert.match(id,/^\d+$/);assert.match(file.asset,/^[a-f0-9]{64}$/);assert.ok(file.width>0&&file.width<=256&&file.height>0&&file.height<=256);const bytes=await fs.readFile('src/assets/jackets90/'+file.asset+'.webp');assert.equal(bytes.length,file.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),file.asset);assert.equal(bytes.toString('ascii',8,12),'WEBP');}
 assert.ok(Object.keys(manifest.files).length>=1738);
 globalThis.fetch=async()=>{external++;throw Error('External origin deliberately unavailable')};
 globalThis.caches={default:{match:async()=>new Response('old cached png',{headers:{'Content-Type':'image/png'}})}};
 for(const id of [683,686,693,2833]){const r=await worker.fetch(new Request('https://jacket90.test/jacket/'+id+'?v=90'),env);assert.equal(r.status,200);assert.equal(r.headers.get('X-Jacket-Source'),'bundled');assert.equal(r.headers.get('Content-Type'),'image/webp');assert.match(r.headers.get('Cache-Control'),/max-age=2592000.*immutable/);assert.equal(createHash('sha256').update(Buffer.from(await r.arrayBuffer())).digest('hex'),manifest.files[id].asset);const calls=assetCalls,etag=r.headers.get('ETag');const cached=await worker.fetch(new Request('https://jacket90.test/jacket/'+id,{headers:{'If-None-Match':etag}}),env);assert.equal(cached.status,304);assert.equal((await cached.arrayBuffer()).byteLength,0);assert.equal(assetCalls,calls,'conditional hit needs no asset read');}
 assert.equal(external,0,'bundled jackets do not contact external origins or use old dynamic-cache PNGs');
 assert.equal((await assets.fetch(new Request('https://jacket90.test/_jackets/../data/encryption.key'))).status,404);
 assert.equal((await assets.fetch(new Request('https://jacket90.test/_jackets/'+('0'.repeat(64))+'.webp'))).status,404);
 console.log('PASS jackets90: 1738 exact hashes/WebP/size limits, reported songs served without origins, cache isolation, immutable/304 and safe filesystem paths');
}finally{globalThis.fetch=originalFetch;if(originalCaches===undefined)delete globalThis.caches;else globalThis.caches=originalCaches;}
