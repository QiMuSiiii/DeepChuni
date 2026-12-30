import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import worker from '../worker/index.js';

const reads=[];
const env={CHART_KIT_VERSION:'test',MUNIPLAY_CHART_MASTER_KEY:randomBytes(32).toString('hex'),
 SOCIAL_IMAGES:{async get(key){
  reads.push(key);
  if(key.endsWith('/manifest.json'))return {json:async()=>[{id:'0063_03',revision:'2'}]};
  return {body:'fixture'};
 }}};
const fetchPath=(path,options={},bindings=env)=>worker.fetch(new Request('https://test.invalid'+path,options),bindings,{waitUntil:p=>p.catch(()=>{})});
const base='/chart-kit/test/';
const key='/api/chart-key?id=0063_03&revision=2';
for(const path of [key,base+'catalog.json'])assert.equal((await fetchPath(path,{},{})).status,404);
for(const path of ['charts/manifest.json','server/key-endpoint.js','assets/%2e%2e%2fserver/key.js','assets/a.js','songs/1.json','charts/a.mck','../other/catalog.json']){
 assert.equal((await fetchPath(base+path)).status,404,path);
}
assert.deepEqual(reads,[]);
for(const [file,type] of [['assets/a.webp','image/webp'],['songs/0063.json','application/json'],['catalog.json','application/json'],['charts/'+'a'.repeat(64)+'.mck','application/octet-stream']]){
 const res=await fetchPath(base+file);
 assert.equal(res.status,200);
 assert.equal(reads.at(-1),base.slice(1)+file);
 assert.equal(res.headers.get('content-type'),type);
 assert.equal(res.headers.get('cache-control'),'public, max-age=31536000, immutable');
}
for(const [url,status] of [[key,200],[key+'0',403],[key+'&id=x',400]]){
 const res=await fetchPath(url);
 assert.equal(res.status,status);
 assert.equal(res.headers.get('cache-control'),'no-store');
 if(status===200)assert.match((await res.json()).key,/^[\w-]{43}$/);
}
assert.equal(reads.filter(k=>k.endsWith('manifest.json')).length,1);
// Allow one minute boundary during the burst, but always require a rejection.
let limited;
for(let i=0;i<=240;i++){
 limited=await fetchPath(key+'0',{headers:{'CF-Connecting-IP':'2001:db8::'+i}});
 if(limited.status===429){assert.ok(i>=120);break;}
 assert.equal(limited.status,403);
}
assert.equal(limited.status,429);
assert.ok(Number(limited.headers.get('retry-after'))>0);
assert.equal(limited.headers.get('cache-control'),'no-store');

const dev={...env,DEV_SITE:'1',CHART_KIT_VERSION:undefined};
const sdkPath='/chart-kit/d5fabac-20261231-dev-0eb2eb46/sdk/viewer.js';
const originalFetch=globalThis.fetch;
const calls=[];
try{
 globalThis.fetch=async(url,init)=>{
  calls.push({url,init});
  return new Response('not the pinned SDK',{headers:{'Cache-Control':'public, max-age=60'}});
 };
 const untrusted=await fetchPath(sdkPath,{},dev);
 assert.equal(untrusted.status,502);
 assert.equal(untrusted.headers.get('cache-control'),'no-store');
 assert.equal((await fetchPath(sdkPath,{},env)).status,404);
 const mirrored=await fetchPath(key+'&extra=unused',{headers:{Cookie:'test',Authorization:'unused'}},{DEV_SITE:'1'});
 assert.equal(mirrored.headers.get('cache-control'),'no-store');
 assert.equal(calls.at(-1).url,'https://deepchuni.xyz'+key);
 assert.deepEqual(calls.at(-1).init.headers,{});
 assert.equal(calls.at(-1).init.redirect,'manual');
 assert.equal((await fetchPath(key+'&revision=1',{},dev)).status,400);
 assert.equal((await fetchPath(sdkPath.replace('viewer.js','unexpected.js'),{},dev)).status,404);
 assert.equal(calls.length,2);
}finally{globalThis.fetch=originalFetch;}
