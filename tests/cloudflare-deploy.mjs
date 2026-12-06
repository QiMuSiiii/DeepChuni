import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import original from '../worker/index.js';
import worker from '../deploy/cloudflare/entry.mjs';
import {localDB} from '../deploy/standalone/db.mjs';
import {cloudBackupFiles} from '../deploy/cloudflare/backup.mjs';
const root=new URL('../',import.meta.url),scratch=new URL('.work/cloudflare-private/',root),dbPath=new URL('test.sqlite',scratch);
await fs.copyFile('C:/Users/Cheems/WorkBuddy/_chuni-backup/2026-11-12_v71-full/data/chuni.sqlite',dbPath);
const db=localDB(fileURLToPath(dbPath));
const secrets=JSON.parse(await fs.readFile(new URL('secrets.json',scratch),'utf8'));
const env={DB:db,...secrets,ASSETS:{async fetch(request){const file=new URL('deploy/cloudflare/public'+new URL(request.url).pathname,root);return new Response(await fs.readFile(file));}}};
const source=await fs.readFile(new URL('worker/index.js',root),'utf8');const maps={};
for(const name of ['ASSETS','THEME_ASSETS'])maps[name]=JSON.parse(source.match(new RegExp('(?:^|\\n)const '+name+'=(.*);(?=\\r?\\n)'))[1]);
let checked=0;
for(const [name,map] of Object.entries(maps))for(const id of Object.keys(map)){const url='https://deepchuni.xyz/'+(name==='ASSETS'?'asset/':'theme/')+id;const a=await original.fetch(new Request(url),env),b=await worker.fetch(new Request(url),env);assert.equal(b.status,a.status);assert.equal(b.headers.get('Content-Type'),a.headers.get('Content-Type'));assert.deepEqual(Buffer.from(await b.arrayBuffer()),Buffer.from(await a.arrayBuffer()),id);checked++;}
for(const path of ['/','/app.js','/api/build','/theme/irodori-sd-02','/theme/missing-test']){const request=new Request('https://deepchuni.xyz'+path),a=await original.fetch(request,env),b=await worker.fetch(request,env);assert.equal(a.status,b.status);assert.deepEqual(Buffer.from(await a.arrayBuffer()),Buffer.from(await b.arrayBuffer()));}
assert.equal((await worker.fetch(new Request('https://deepchuni.xyz/admin'),env)).status,401);
const files=await cloudBackupFiles(env);await fs.writeFile(new URL('admin-export.sql',scratch),files.find(f=>f.name==='chuni.sql').data);assert.equal(files.find(f=>f.name==='encryption.key').data.toString(),secrets.DATA_KEY);
db.close();console.log('PASS Cloudflare: '+checked+' images and static/alias routes byte-identical; administrator rejects unauthorized access; complete SQL backup and matching key generated.');
