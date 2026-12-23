// The service worker keeps long-lived static files until the next release, and nothing the server wants fresh sooner.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import worker from '../worker/index.js';

const origin='https://deepchuni.test';
const source=await (await worker.fetch(new Request(origin+'/sw.js'),{},{waitUntil(){}})).text();
const store=new Map(),handlers={};
let served=0,reply;
const cache={match:async req=>store.get(req.url)?.clone(),put:async(req,res)=>{store.set(req.url,res);}};
vm.runInContext(source,vm.createContext({
 self:{location:{origin},addEventListener:(type,fn)=>{handlers[type]=fn;},skipWaiting(){},clients:{claim(){}}},
 caches:{open:async()=>cache,keys:async()=>[],delete:async()=>true},URL,Number,
 fetch:async()=>{served++;const [body,cc]=reply;const res=new Response(body,{headers:{'Cache-Control':cc}});Object.defineProperty(res,'type',{value:'basic'});const clone=res.clone.bind(res);res.clone=clone;return res;}
}));
async function get(path,cc,{body='x',cache:mode='default',headers={}}={}){
 reply=[body,cc];let answer;
 const req={url:origin+path,method:'GET',cache:mode,headers:new Headers(headers)};
 handlers.fetch({request:req,respondWith:p=>{answer=p;}});
 return answer?(await answer).text():null;
}
const twice=async(path,cc)=>{served=0;await get(path,cc);await get(path,cc);return served;};

assert.equal(await twice('/theme/penguin-1','public,max-age=604800'),1,'art is answered from the cache');
assert.equal(await twice('/app.js?v=1','public, max-age=31536000, immutable'),1);
assert.equal(await twice('/penguin-asset/tex/1','no-store'),2,'a placeholder is asked for again, so the real image shows once it exists');
assert.equal(await twice('/asset/chartle-slices151?v=old','no-store, no-cache, must-revalidate'),2,'a file under an outdated revision is not kept');
assert.equal(await twice('/asset/song-intel-index158?v=1','public, max-age=300, stale-while-revalidate=3600'),2,'live R2 data follows its own lifetime');
assert.equal(await get('/theme/penguin-1','public,max-age=604800',{body:'new',cache:'reload'}),'new','a reload asks the server');
assert.equal(await get('/theme/penguin-1','public,max-age=604800',{body:'unused'}),'new','and refreshes the cached copy');
assert.equal(await get('/theme/penguin-1','',{headers:{'If-None-Match':'"a"'}}),null,'conditional requests pass through');
assert.equal(await get('/api/catalog',''),null);
console.log('PASS service-worker');
