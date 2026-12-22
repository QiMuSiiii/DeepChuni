import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import worker from '../worker/index.js';
import {localDB} from '../scripts/local-db.mjs';

const catalog=JSON.parse(await fs.readFile('src/avatar-catalog.json','utf8'));
// v244 imported the full MATE catalogue; check against the catalogue's own meta instead of pinned counts.
assert.equal(catalog.avatars.length,catalog.meta.total);assert.ok(catalog.avatars.length>=3304);
assert.equal(new Set(catalog.avatars.map(a=>a.id)).size,catalog.avatars.length);
assert.equal(new Set(catalog.avatars.filter(a=>a.gameId!=null).map(a=>a.gameId)).size,catalog.avatars.filter(a=>a.gameId!=null).length,'one avatar per game character id');
for(const a of catalog.avatars){assert.ok(a.name&&a.id);if(a.image)assert.ok(['chunithm.sega.jp','assets2.lxns.net'].includes(new URL(a.image).hostname));}
assert.ok(!catalog.avatars.some(a=>a.id==='uni-chibi'),'retired AI character is absent');
assert.ok(catalog.avatars.some(a=>a.id==='avatar-verse-x-god'));
assert.equal((await worker.fetch(new Request('https://avatar49.test/theme/uni-chibi'),{})).status,404);
const god=await worker.fetch(new Request('https://avatar49.test/theme/avatar-verse-x-god'),{});
assert.equal(god.status,200);assert.equal(god.headers.get('Content-Type'),'image/png');
assert.deepEqual(Buffer.from(await god.arrayBuffer()),await fs.readFile('src/assets/verse-x-jacket.png'),'bundled original Verse X jacket');
await assert.rejects(fs.access('src/assets/uni-chibi-fanart.webp'));
const filter=vm.runInNewContext(await fs.readFile('src/avatar-domain.js','utf8')+';({filterAvatarLibrary,avatarLibraryPage})');
const all=catalog.avatars;
assert.equal(filter.filterAvatarLibrary(all,{kind:'sega'}).length,catalog.meta.officialArtCount);
assert.ok(filter.filterAvatarLibrary(all,{series:'chunithm-mate'}).length>=111);
assert.ok(filter.filterAvatarLibrary(all,{search:'混沌'}).some(a=>a.gameId===2410),'old Chinese aliases remain searchable');
assert.ok(filter.filterAvatarLibrary(all,{search:'７７５０'}).some(a=>a.gameId===7750),'full-width IDs normalize');
assert.ok(filter.filterAvatarLibrary(all,{search:'魔太郎',kind:'sega'}).every(a=>a.artist.includes('魔太郎')));
assert.equal(filter.filterAvatarLibrary(all,{series:'chunithm-mate',kind:'retained'}).length,0);
assert.equal(filter.filterAvatarLibrary(all,{search:'not-a-character-xyz'}).length,0);
const newest=filter.filterAvatarLibrary(all,{kind:'sega',sort:'recent'});assert.ok(Date.parse(newest[0].release)>=Date.parse(newest.at(-1).release));
const favorites=new Set([all[0].id,all[5].id]);assert.equal(filter.filterAvatarLibrary(all,{favoritesOnly:true},favorites).length,2);
assert.equal(filter.avatarLibraryPage(all,1).items.length,24);assert.equal(filter.avatarLibraryPage(all,9999).page,Math.ceil(all.length/24));assert.equal(filter.avatarLibraryPage([],5).pages,1);
assert.equal(filter.filterAvatarLibrary([{id:'a',name:'A',release:'2026/2/9'},{id:'b',name:'B',release:'2026/10/1'}],{})[0].id,'b','numeric source dates work independently of browser Date parsing');

const response=await worker.fetch(new Request('https://avatar49.test/api/avatars'),{});assert.equal(response.status,200);assert.match(response.headers.get('Cache-Control'),/public/);assert.equal((await response.json()).avatars.length,catalog.avatars.length);
const original=globalThis.fetch;
try{
 const webp=new Uint8Array([82,73,70,70,8,0,0,0,87,69,66,80]),png=new Uint8Array([137,80,78,71,13,10,26,10]);
 let hits=0;globalThis.fetch=async url=>{hits++;assert.ok(['chunithm.sega.jp','assets2.lxns.net'].includes(new URL(url).hostname));return new Response(webp,{headers:{'Content-Type':'binary/octet-stream'}})};
 const sample=all.find(a=>a.series==='chunithm-mate').id;
 const images=await Promise.all([1,2].map(()=>worker.fetch(new Request('https://avatar49.test/theme/'+sample),{})));
 assert.ok(images.every(r=>r.status===200&&r.headers.get('Content-Type')==='image/webp'));assert.equal(hits,1,'concurrent art requests are deduplicated and the official binary MIME is corrected');
 await worker.fetch(new Request('https://avatar49.test/theme/'+sample),{});assert.equal(hits,1,'successful image cache');
 const download=await worker.fetch(new Request('https://avatar49.test/theme/'+sample+'?download=1'),{});assert.match(download.headers.get('Content-Disposition'),/\.webp"$/,'download extension follows verified image bytes');
 const unknown=await worker.fetch(new Request('https://avatar49.test/theme/sega-unknown-999999'),{});assert.equal(unknown.status,200,'v65+ supplies the default mascot for an unknown avatar');assert.equal(hits,1,'unknown image IDs do not trigger remote reads');
 globalThis.fetch=async()=>new Response('unavailable',{status:503});
 const failed=all.find(a=>a.kind==='game'&&a.id!=='character-24670').id;
 assert.equal((await worker.fetch(new Request('https://avatar49.test/theme/'+failed),{})).status,502);
 globalThis.fetch=async()=>new Response(png,{headers:{'Content-Type':'image/png'}});
 assert.equal((await worker.fetch(new Request('https://avatar49.test/theme/'+failed),{})).status,200,'failed images are retryable');
 const helper=vm.runInNewContext('const AVATAR_CATALOG={avatars:[]};'+await fs.readFile('src/avatar-server.js','utf8')+';({rememberAvatarImage,bytes:()=>avatarImageBytes,size:()=>avatarImageCache.size})');
 for(let i=0;i<100;i++)helper.rememberAvatarImage(String(i),{bytes:new ArrayBuffer(400000)});
 assert.ok(helper.bytes()<=8000000&&helper.size()<=32,'image memory is bounded for a large catalogue');
 globalThis.fetch=async()=>new Response('<html>not art</html>',{headers:{'Content-Type':'image/webp'}});
 const invalid=all.find(a=>a.kind==='game'&&a.id!==failed).id;
 assert.equal((await worker.fetch(new Request('https://avatar49.test/theme/'+invalid),{})).status,502,'mislabelled HTML cannot be served as image data');
}finally{globalThis.fetch=original;}

// Old theme ids resolve to the current image, and an unknown id gets the default mascot instead of a broken image.
{
 const fakeCtx = { waitUntil: () => {} };
 const env = { DB: null };
 // 1. Test /theme/irodori-sd-02 (the broken ID from user's screenshot)
 const req1 = new Request('http://localhost/theme/irodori-sd-02?v=56');
 const res1 = await worker.fetch(req1, env, fakeCtx);
 assert.equal(res1.status, 200, '/theme/irodori-sd-02 should return 200 OK via alias redirection');
 assert.equal(res1.headers.get('Content-Type'), 'image/webp', 'Should be image/webp');
 const b1 = await res1.arrayBuffer();
 assert(b1.byteLength > 1000, 'Image should have valid content');
 // 2. Test /theme/irodori-sd-04 (canonical ID)
 const req2 = new Request('http://localhost/theme/irodori-sd-04?v=56');
 const res2 = await worker.fetch(req2, env, fakeCtx);
 assert.equal(res2.status, 200, '/theme/irodori-sd-04 should return 200 OK');
 const b2 = await res2.arrayBuffer();
 assert.equal(b1.byteLength, b2.byteLength, 'Alias should resolve to the exact canonical asset');
 // 3. Test /theme/irodori-sd-01 alias
 const req3 = new Request('http://localhost/theme/irodori-sd-01?v=56');
 const res3 = await worker.fetch(req3, env, fakeCtx);
 assert.equal(res3.status, 200, '/theme/irodori-sd-01 should return 200 OK');
 // 4. Test completely unknown theme ID fallback
 const req4 = new Request('http://localhost/theme/unknown-character-xyz?v=56');
 const res4 = await worker.fetch(req4, env, fakeCtx);
 assert.equal(res4.status, 200, 'Unknown theme ID should fallback to default mascot and return 200 OK');
 assert(res4.headers.get('Content-Type').startsWith('image/'), 'Should return an image MIME type');
}

const DB=localDB(),env={DB,DATA_KEY:'ae'.repeat(32)};
async function call(path,method='GET',body,cookie=''){
 const r=await worker.fetch(new Request('https://avatar49.test'+path,{method,headers:{Origin:'https://avatar49.test',Cookie:cookie},...body?{body:JSON.stringify(body)}:{}}),env);
 return {status:r.status,data:await r.json(),cookie:r.headers.get('Set-Cookie')?.split(';')[0]};
}
try{
 const a=await call('/api/auth/register','POST',{username:'avatar49_owner',password:'avatar-test-strong-49'}),b=await call('/api/auth/register','POST',{username:'avatar49_other',password:'other-avatar-strong-49'});
 assert.equal(a.status,201);const imported=await call('/api/import/file','POST',{format:'json',region:'cn',name:'Avatar test',scores:[{id:1091,level_index:3,score:1009000}]},a.cookie);assert.equal(imported.status,200);
 const path='/api/sources/'+imported.data.sourceId+'/preferences',id=all.find(a=>a.series==='chunithm-mate').id,pref={board:'none',avatar:id,trophyId:null};
 assert.equal((await call(path,'PATCH',pref)).status,401);assert.equal((await call(path,'PATCH',pref,b.cookie)).status,404);
 assert.equal((await call(path,'PATCH',pref,a.cookie)).status,200,'new official-only character persists to the account');
 assert.equal((await call('/api/sources/'+imported.data.sourceId,'GET',null,a.cookie)).data.preferences.avatar,id);
 assert.equal((await call(path,'PATCH',{...pref,avatar:'https://evil.test/image.png'},a.cookie)).status,400);
 assert.equal((await call(path,'PATCH',{...pref,avatar:'sega-unknown-999999'},a.cookie)).status,400);
 assert.equal((await call(path,'PATCH',{...pref,avatar:'avatar-blue-whale-reference'},a.cookie)).status,200,'legacy user avatar remains usable');
}finally{DB.close();}
console.log('Passed avatar49: catalogue matches its meta, aliases and filters, paging/favorites, image whitelist/cache/retry/memory bounds, new account persistence, ownership and legacy compatibility.');
