import assert from 'node:assert/strict';
import worker from '../worker/index.js';
const originalFetch=globalThis.fetch,originalCaches=globalThis.caches;
const images=new Map(),background=[],calls=[];
globalThis.caches={default:{match:async key=>images.get(key.url)?.clone(),put:async(key,response)=>{images.set(key.url,response)}}};
const request=(id,query='')=>worker.fetch(new Request('https://fixture.test/jacket/'+id+query),{}, {waitUntil:p=>background.push(p)});
const image=()=>new Response(new Uint8Array([137,80,78,71]),{headers:{'Content-Type':'image/png'}});
try{
 let release,started;const gate=new Promise(resolve=>{release=resolve}),began=new Promise(resolve=>{started=resolve});
 globalThis.fetch=async url=>{calls.push(url);started();await gate;return image()};
 const a=request(2575),b=request(2575);await began;release();
 const replies=await Promise.all([a,b]);await Promise.all(background);
 assert.equal(calls.length,1,'Simultaneous difficulty cards share the same jacket request');
 for(const r of replies){assert.equal(r.status,200);assert.equal((await r.arrayBuffer()).byteLength,4);assert.match(r.headers.get('Cache-Control'),/max-age=2592000/)}
 const cached=await request(2575,'?v=2');assert.equal(cached.status,200);assert.equal(calls.length,1,'Edge cache is reused across client query versions');
 globalThis.fetch=async url=>{calls.push(url);return url.includes('assets2.')?image():new Response('missing',{status:404})};
 const fallback=await request(2576);assert.equal(fallback.status,200);await Promise.all(background);assert.ok(calls.at(-1).includes('assets2.lxns.net'));
 let slowAborted=false;
 globalThis.fetch=async(url,{signal})=>{if(url.includes('assets2.'))return image();return new Promise((resolve,reject)=>signal.addEventListener('abort',()=>{slowAborted=true;reject(new Error('cancelled slow origin'))},{once:true}))};
 const hedged=await request(2577);assert.equal(hedged.status,200);assert.ok(slowAborted,'The successful backup cancels the slow primary request');await Promise.all(background);
 const mateJackets={3025:'21c088191cda00ec.jpg',3034:'cf8515a0679b2c17.jpg',3040:'01d050269e5adaeb.jpg',3015:'321c134404abbb7d.jpg',3043:'9c09ad3ceda20c0a.jpg',3030:'2b4caed03dccc894.jpg',3020:'1592419d182adb91.jpg',3079:'448eb46993a02f15.jpg',3046:'396226dcdcbdf45d.jpg'};
 for(const [id,file] of Object.entries(mateJackets)){
  const url='https://new.chunithm-net.com/chuni-mobile/html/mobile/img/'+file;
  globalThis.fetch=async u=>{calls.push(u);return u===url?image():new Response('missing',{status:404})};
  const before=calls.length;
  assert.equal((await request(id)).status,200);
  assert.deepEqual(calls.slice(before),[url],'JP-only jackets must try the official filename first');
 }
 globalThis.fetch=async u=>u.startsWith('https://new.chunithm-net.com/')?image():new Response('missing',{status:404});
 assert.equal((await request(1091)).status,200,'An official image covers a missing numeric LXNS jacket');
 const placeholder=await worker.fetch(new Request('https://fixture.test/theme/jacket-placeholder'),{});
 assert.equal(placeholder.status,200);assert.match(placeholder.headers.get('Content-Type'),/image\/svg\+xml/);
 globalThis.fetch=async()=>new Response('missing',{status:404});
 const missing=await request(999999);assert.equal(missing.status,404);assert.equal(missing.headers.get('Cache-Control'),'no-store');assert.ok(![...images.keys()].some(k=>k.includes('/999999')));
 globalThis.fetch=async()=>{throw new Error('network unavailable')};
 const failed=await request(999998);assert.equal(failed.status,502);assert.equal(failed.headers.get('Cache-Control'),'no-store');
 console.log('Passed: nine reported MATE jackets, official fallback, placeholder, in-flight deduplication, shared cache and uncached failures.');
}finally{globalThis.fetch=originalFetch;if(originalCaches===undefined)delete globalThis.caches;else globalThis.caches=originalCaches;}
