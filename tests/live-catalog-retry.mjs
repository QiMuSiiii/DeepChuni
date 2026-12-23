// Live music data from R2: a data set that failed to load is loaded at the next check, and a partial sync keeps
// describing the objects it did not touch.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import vm from 'node:vm';

const objects=new Map(),broken=new Set();
const put=(key,value)=>objects.set('catalog-data/'+key,JSON.stringify(value));
const bucket={async get(key){
 if(broken.has(key))throw Error('R2 unavailable');
 return objects.has(key)?new Response(objects.get(key)):null;
}};
const load=()=>{
 let now=1_000_000;
 const ctx=vm.createContext({console,Response,Blob,DecompressionStream,TextDecoder,TextEncoder,Uint8Array,Date:{now:()=>now},BUILD_INFO:{catalogDataHashes:{courses:'c0',maps:'m0'}},COURSES_DATA:{from:'bundle'},MAPS_DATA:{from:'bundle'}});
 vm.runInContext(fs.readFileSync('src/r2-catalog223.js','utf8').replace(/^export /gm,''),ctx);
 return {check:()=>{now+=301_000;return ctx.ensureLiveCatalogData223({SOCIAL_IMAGES:bucket});},get:name=>vm.runInContext(name,ctx),key:()=>ctx.r2CatalogCacheRev223(),rev:()=>ctx.r2CatalogRev223()};
};
const files={courses:{key:'courses.json',sha256:'c1'},maps:{key:'maps.json',sha256:'m1'}};
put('manifest.json',{revision:'r1',files});put('courses.json',{from:'r2'});put('maps.json',{from:'r2'});

for(const failing of [['maps'],['courses','maps']]){
 for(const id of failing)broken.add(`catalog-data/${id}.json`);
 const live=load();
 await live.check();
 assert.equal(live.get('MAPS_DATA').from,'bundle');
 const partial=live.key();
 broken.clear();
 await live.check();
 assert.equal(live.get('MAPS_DATA').from,'r2',`${failing}: loaded at the next check, under the same revision`);
 assert.equal(live.get('COURSES_DATA').from,'r2');
 assert.equal(live.key(),'r1');
 assert.notEqual(partial,live.key(),'answers built from partial data do not share the complete revision\'s cache key');
 assert.equal((await live.check()).unchanged,true,'nothing left to load');
}

// `--only courses`: the live manifest describes older maps than the local file.
fs.mkdirSync('.work',{recursive:true});
const tmp=fs.mkdtempSync(path.resolve('.work','r2-sync-'));
try{
 const log=path.join(tmp,'puts.json'),stub=path.join(tmp,'stub.mjs');
 fs.writeFileSync(stub,`import fs from 'node:fs';
const puts={};
globalThis.fetch=async(url,init)=>{
 const key=new URL(url).pathname.split('/').slice(2).join('/');
 if(init.method==='GET')return Response.json({revision:'live',files:{maps:{key:'catalog-data/maps.json.gz',sha256:'live-maps'}}});
 puts[key]=key.endsWith('manifest.json')?JSON.parse(init.body.toString()):true;
 fs.writeFileSync(${JSON.stringify(log)},JSON.stringify(puts));
 return new Response('');
};`);
 const run=spawnSync(process.execPath,['--import',pathToFileURL(stub).href,'scripts/sync-r2-catalog223.mjs','--only','courses'],{encoding:'utf8',env:{...process.env,R2_ACCOUNT_ID:'test',R2_BUCKET:'test',R2_ACCESS_KEY_ID:'test',R2_SECRET_ACCESS_KEY:'test'}});
 assert.equal(run.status,0,run.stderr);
 const puts=JSON.parse(fs.readFileSync(log,'utf8'));
 assert.deepEqual(Object.keys(puts).sort(),['catalog-data/courses.json.gz','catalog-data/manifest.json']);
 const manifest=puts['catalog-data/manifest.json'];
 assert.equal(manifest.files.maps.sha256,'live-maps');
 assert.deepEqual(Object.keys(manifest.files).sort(),['courses','maps']);
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
console.log('PASS live-catalog-retry');
