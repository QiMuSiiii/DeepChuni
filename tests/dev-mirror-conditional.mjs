// The test site mirrors public data with the same packed form and conditional answers as the live site.
import assert from 'node:assert/strict';
import {handleDevMirror} from '../.github/dev/mirror.mjs';

const realFetch=globalThis.fetch,asked=[];
let catalog={meta:{version:25500},songs:{list:{n:1,c:{id:[3]}},charts:{n:0,c:{}},notes:{n:0,c:{}}}};
globalThis.fetch=async url=>{asked.push(String(url));return Response.json(catalog);};
try{
 const path='/api/catalog/query?region=jp&constantVersion=25500&rev=abc&cols=1';
 const get=headers=>{const request=new Request('https://dev.test'+path,{headers});return handleDevMirror(request,{},{waitUntil(){}},new URL(request.url),async()=>assert.fail('must be mirrored'));};
 const first=await get();
 assert.equal(first.status,200);assert.deepEqual(await first.json(),catalog);
 assert.equal(asked[0],'https://deepchuni.xyz/api/catalog/query?region=jp&constantVersion=25500&cols=1');
 const etag=first.headers.get('ETag'),same=await get({'If-None-Match':etag});
 assert.equal(same.status,304);assert.equal(await same.text(),'');
 catalog={...catalog,meta:{version:25500,note:'changed'}};
 const changed=await get({'If-None-Match':etag});
 assert.equal(changed.status,200);assert.notEqual(changed.headers.get('ETag'),etag);
}finally{globalThis.fetch=realFetch;}
console.log('PASS dev-mirror-conditional');
