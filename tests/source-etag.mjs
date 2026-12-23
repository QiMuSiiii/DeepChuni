// A cached source is only answered with 304 while nothing in it changed. Reading characters rewrites the payload
// without a score sync, so it must change the tag too.
import assert from 'node:assert/strict';
import worker from '../worker/index.js';
import {localDB} from '../scripts/local-db.mjs';

const DB=localDB(),env={DB,DATA_KEY:'72'.repeat(32)},base='https://etag.test';
let cookie='';
async function call(path,{method='GET',headers={},body}={}){
 const jobs=[],res=await worker.fetch(new Request(base+path,{method,headers:{Origin:base,Cookie:cookie,'Content-Type':'application/json',...headers},...(body?{body:JSON.stringify(body)}:{})}),env,{waitUntil:p=>jobs.push(p)});
 const text=await res.text();await Promise.all(jobs);
 if(res.headers.has('set-cookie'))cookie=res.headers.get('set-cookie').split(';')[0];
 return {status:res.status,etag:res.headers.get('ETag'),data:text?JSON.parse(text):null};
}
try{
 const {data:{user}}=await call('/api/auth/register',{method:'POST',body:{username:'etag_player',password:'etag-test-password'}});
 const id=crypto.randomUUID(),character={id:500,name:'角色',level:12};
 const payload={player:{name:'P',rating:15,character},scores:[],characters:[character,{id:1,name:'旧角色',level:1}],meta:{version:24500}};
 await DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,synced_at) VALUES(?,?,'lxns','oauth','12345678','',?,'{}',?)").bind(id,user.id,JSON.stringify(payload),Date.now()).run();
 const path='/api/sources/'+id,again=etag=>call(path,{headers:{'If-None-Match':etag}});
 const first=await call(path);
 assert.equal(first.status,200);assert.equal(first.data.characters.length,2);
 assert.equal((await again(first.etag)).status,304,'nothing changed');
 assert.equal((await call(path+'/characters')).status,200);
 const changed=await again(first.etag);
 assert.equal(changed.status,200,'the stored characters changed');
 assert.equal(changed.data.characters.length,1);
 assert.equal((await again(changed.etag)).status,304);
}finally{DB.close?.();}
console.log('PASS source-etag');
