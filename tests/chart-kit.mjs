import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { chartViewerRelease } from '../src/chart-kit-assets.mjs';
import { jacketAssets90 } from '../scripts/jacket-assets90.mjs';
import { signRenderRequest } from '../services/render-node/auth.mjs';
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
for(const [file,type] of [['assets/a.webp','image/webp'],['assets/atlases/ribbons.webp.json','application/json'],['assets/audio/se/se_count.audio.json','application/json'],['songs/0063.json','application/json'],['catalog.json','application/json'],['charts/'+'a'.repeat(64)+'.mck','application/octet-stream']]){
 const res=await fetchPath(base+file);
 assert.equal(res.status,200,file);
 assert.equal(reads.at(-1),base.slice(1)+file);
 assert.equal(res.headers.get('content-type'),type,file);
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

const music='/chart-kit/music/0063.mp3';
const musicJson='/chart-kit/music/0063.audio.json';
const audioEnv={...env,SOCIAL_IMAGES:{
 head:async(k)=>{
  assert.equal(k,music.slice(1));
  return {size:10};
 },
 get:async(key,{range})=>{
  assert.equal(key,music.slice(1));
  return {body:range?'0123456789'.slice(range.offset,range.offset+range.length):'0123456789'};
 }
}};
for(const [url,expectedType] of [[music,'audio/mpeg'],[musicJson,'application/json']]){
 for(const [Range,status,body,header] of [['bytes=2-4',206,'234','bytes 2-4/10'],['bytes=-3',206,'789','bytes 7-9/10'],['bytes=8-',206,'89','bytes 8-9/10'],['bytes=10-',416,'','bytes */10'],['',200,'0123456789',null]]){
  const res=await fetchPath(url,{headers:{Range}},audioEnv);
  assert.equal(res.status,status,url);
  assert.equal(res.headers.get('content-type'),expectedType,url);
  assert.equal(res.headers.get('accept-ranges'),'bytes',url);
  if(status!==416)assert.equal(res.headers.get('content-length'),String(body.length),url);
  assert.equal(res.headers.get('content-range'),header,url);
  assert.equal(await res.text(),body,url);
 }
 const headRes=await fetchPath(url,{method:'HEAD'},audioEnv);
 assert.equal(headRes.headers.get('content-length'),'10',url);
 assert.equal(headRes.headers.get('content-type'),expectedType,url);
}

// A trusted renderer signs the exact query. Even it cannot access an unpublished revision.
const secret=randomBytes(32).toString('hex');
const renderer={...env,RENDER_SHARED_SECRET:secret};
function signed(path){
 return {headers:{'CF-Connecting-IP':'2001:db8::1',...signRenderRequest({
  secret,method:'GET',path:'/api/chart-key',body:new URL(path,'https://test.invalid').search
 })}};
}
const authorized=await fetchPath(key,signed(key),renderer);
assert.equal(authorized.status,200);
assert.equal(authorized.headers.get('cache-control'),'no-store');
assert.equal((await fetchPath(key+'0',signed(key+'0'),renderer)).status,403);

const pinned='/chart-kit/d5fabac-20261231-dev-0eb2eb46/sdk/viewer.js';
const untrusted=await fetchPath(pinned,{},{
 ...env,CHART_KIT_VERSION:undefined,SOCIAL_IMAGES:{get:async()=>new Response('not the pinned SDK')}
});
assert.equal(untrusted.status,502);
assert.equal(untrusted.headers.get('cache-control'),'no-store');

const preview=JSON.parse(await readFile(new URL('../src/chart-preview.json',import.meta.url),'utf8'));
const visual=base+'assets/'+preview.assets+'/';
for(const [file,type] of [['hud/layout.json','application/json'],['hud/playing_00.png','image/png'],
 ['stages/000000/scene.mesh.json','application/octet-stream'],['stages/000012/scene/small_0.png','image/png']]){
 const res=await fetchPath(visual+file);
 assert.equal(res.status,200,file);
 assert.equal(res.headers.get('content-type'),type,file);
}
const before=reads.length;
for(const file of ['stages/000013/scene.json','stages/000013/scene.mesh.json','stages/000100/backdrop.png','catalog/chara.png','hud/other.js']){
 assert.equal((await fetchPath(visual+file)).status,404,file);
}
assert.equal(reads.length,before);
for(const file of Object.keys(preview.modules)){
 const res=await fetchPath('/chart-kit/'+preview.kit+'/'+file,{},{
  ...env,CHART_KIT_VERSION:undefined,SOCIAL_IMAGES:{get:async()=>new Response('unexpected preview module')}
 });
 assert.equal(res.status,502,file);
}

// The SDK and atlases must come from the same immutable release, not the old R2 atlas.
const release=await chartViewerRelease();
const root='/chart-kit/'+preview.kit+'/'+release.folder+'/';
const viewerEnv={...env,CHART_KIT_VERSION:undefined,ASSETS:jacketAssets90(new URL('../src/assets/jackets90/',import.meta.url))};
const start=reads.length;
for(const file of Object.keys(release.pinned)){
 const res=await fetchPath(root+file,{},viewerEnv);
 assert.equal(res.status,200,file);
 const type=file.endsWith('.js')?'text/javascript; charset=utf-8':file.endsWith('.webp')?'image/webp':'application/json';
 assert.equal(res.headers.get('content-type'),type,file);
 assert.match(res.headers.get('cache-control'),/immutable/,file);
 if(file.endsWith('/ribbons.json'))assert.equal((await res.json()).bundle,'atlases/ribbons.webp.json');
}
for(const file of ['sdk/viewer.js','assets/atlases/ribbons.webp.json']){
 const bad=await fetchPath(root+file,{},{...viewerEnv,ASSETS:{fetch:async()=>new Response('tampered asset')}});
 assert.equal(bad.status,502,file);
 assert.equal(bad.headers.get('cache-control'),'no-store');
}
for(const file of ['VERSION.json','server/key-endpoint.js','charts/manifest.json','sdk/unknown.js','assets/atlases/ribbons.webp.bin']){
 assert.equal((await fetchPath(root+file,{},viewerEnv)).status,404,file);
}
assert.equal(reads.length,start);
for(const file of ['catalog.json','songs/0063.json','charts/'+'a'.repeat(64)+'.mck','assets/audio/se/se_count.audio.json','assets/'+preview.assets+'/hud/layout.json']){
 assert.equal((await fetchPath(root+file,{},viewerEnv)).status,200,file);
 assert.equal(reads.at(-1),'chart-kit/'+preview.kit+'/'+file);
}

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
