import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir,readdir,access} from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import worker from '../worker/index.js';
const names=['worker/index.js','dist/server/index.js','deploy/standalone/app.mjs'],files=await Promise.all(names.map(name=>readFile(name))),hashes=files.map(b=>createHash('sha256').update(b).digest('hex'));
assert.equal(new Set(hashes).size,1,'source, hosted and standalone runtime must be identical');
const info=JSON.parse(await readFile('build-info.json','utf8')),release=JSON.parse(await readFile('VERSION.json','utf8'));
const response=await worker.fetch(new Request('https://release.test/api/build'));assert.equal(response.status,200);assert.deepEqual(await response.json(),info);assert.equal(info.version,release.version);
const html=await (await worker.fetch(new Request('https://release.test/'))).text(),app=await (await worker.fetch(new Request('https://release.test/app.js'))).text();assert.ok(html.includes('/app.js?v='+info.appRevision));assert.equal(createHash('sha256').update(app).digest('hex').slice(0,16),info.appRevision);

// Exercise the Cloudflare package after its HTML has been split out into static assets.
const {default:cloudflareWorker}=await import('../deploy/cloudflare/app.mjs');
const cloudflareDocument=await readFile('deploy/cloudflare/public/index.html','utf8');
const staticEnv={ASSETS:{fetch(request){
 return new URL(request.url).pathname==='/index.html'?new Response(cloudflareDocument):new Response(null,{status:404});
}}};
const cloudflareHome=await cloudflareWorker.fetch(new Request('https://release.test/'),staticEnv);
const cloudflareRender=await cloudflareWorker.fetch(new Request('https://release.test/qq-bot/render'),staticEnv);
assert.equal(cloudflareHome.status,200);
assert.equal(cloudflareRender.status,200);
assert.ok((await cloudflareHome.text()).includes('/app.js?v='+info.appRevision));
const cloudflareRenderBody=await cloudflareRender.text();
assert.ok(cloudflareRenderBody.includes('/app.js?v='+info.appRevision),'Packaged QQ render page must load the app');
assert.ok(cloudflareRenderBody.includes('/chunks/qqbot-render.js?v='+info.chunkJsRevs['qqbot-render']),'Packaged QQ render page must load the render module');
assert.ok(!cloudflareRenderBody.includes('href="/app.css'),'Packaged QQ render page must omit site CSS');

// Gate 1: Unique sequential LF-only SQL migrations + strictly monotonic Drizzle _journal.json
for(const [dir,startNum] of [['deploy/cloudflare/migrations',1],['drizzle',0],['deploy/standalone/drizzle',0]]){
 const sqlFiles=(await readdir(dir)).filter(f=>f.endsWith('.sql')).sort();
 const seenNums=new Set();
 for(let i=0;i<sqlFiles.length;i++){
  const m=sqlFiles[i].match(/^(\d{4})_/);
  assert.ok(m,`Migration missing 4-digit prefix: ${dir}/${sqlFiles[i]}`);
  const num=Number(m[1]);
  assert.ok(!seenNums.has(num),`Duplicate migration prefix ${m[1]} in ${dir}`);
  seenNums.add(num);
  assert.equal(num,startNum+i,`Non-sequential migration ${sqlFiles[i]} in ${dir} (expected ${String(startNum+i).padStart(4,'0')})`);
  const content=await readFile(path.join(dir,sqlFiles[i]),'utf8');
  assert.ok(!content.includes('\r'),`CRLF line ending forbidden in migration: ${dir}/${sqlFiles[i]}`);
 }
}
const journal=JSON.parse(await readFile('drizzle/meta/_journal.json','utf8'));
let prevWhen=-1;
for(let i=0;i<journal.entries.length;i++){
 const e=journal.entries[i];
 assert.equal(e.idx,i,`Drizzle journal idx mismatch at ${i}`);
 assert.ok(e.when>prevWhen,`Drizzle journal timestamp not strictly monotonic at ${e.tag}`);
 prevWhen=e.when;
 await access(path.join('drizzle',e.tag+'.sql'));
}

// Gate 2: Jacket asset parity across src & deploy/cloudflare & deploy/standalone
const jacketManifest=JSON.parse(await readFile('src/jacket-thumbs90.json','utf8'));
const jacketFiles=[...new Set(Object.values(jacketManifest.files||{}).map(v=>typeof v==='string'?v:(v?.asset?v.asset+'.webp':v?.file)).filter(Boolean))];
assert.ok(jacketFiles.length>1500,`Expected >1500 jacket assets in manifest, got ${jacketFiles.length}`);
const deployJacketDirs=['src/assets/jackets90','deploy/cloudflare/public/_jackets'];
try{await access('deploy/standalone/public/_jackets');deployJacketDirs.push('deploy/standalone/public/_jackets');}catch{}
for(const dir of deployJacketDirs){
 const existing=new Set(await readdir(dir));
 const missing=jacketFiles.filter(f=>!existing.has(f));
 assert.equal(missing.length,0,`Missing ${missing.length} jacket files in ${dir}: ${missing.slice(0,5).join(', ')}`);
}

// Gate 3: .env.example key contract coverage
const requiredEnvKeys=['DATA_KEY','PASSWORD_PEPPER','ADMIN_TOKEN','ADMIN_USER_ID','ADMIN_USERNAME','LXNS_CATALOG_VERSION','LXNS_CLIENT_ID','LXNS_CLIENT_SECRET','LXNS_DEVELOPER_TOKEN','FISH_CLIENT_ID','FISH_CLIENT_SECRET','QQ_CLIENT_ID','QQ_CLIENT_SECRET','CHUNISUPPORT_TOKEN','SOCIAL_IMAGE_STORAGE_LIMIT_BYTES'];
for(const envFile of ['.env.example','deploy/standalone/.env.example']){
 const text=await readFile(envFile,'utf8');
 for(const key of requiredEnvKeys)assert.ok(new RegExp('^'+key+'=','m').test(text),`${envFile} missing key ${key}`);
}

const result={status:'PASS',build:info,bytes:files[0].byteLength,runtimes:Object.fromEntries(names.map((name,i)=>[name,hashes[i]])),apiBuildMatches:true,scriptRevisionMatches:true,cloudflareRenderShellVerified:true,migrationsVerified:true,jacketParityCount:jacketFiles.length,envContractVerified:true};
await mkdir('docs/validation/'+release.version,{recursive:true});await writeFile('docs/validation/'+release.version+'/build-verification.json',JSON.stringify(result,null,2)+'\n');console.log('PASS release: three identical runtime files, /api/build metadata, LF unique migrations, jacket parity ('+jacketFiles.length+'), and .env.example contract. SHA256 '+hashes[0]);
