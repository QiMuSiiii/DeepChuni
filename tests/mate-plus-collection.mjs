import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import app from '../worker/index.js';

const keys=[];
const bucket={async get(key){
  if(!key.startsWith('public-assets/'))return null;
  keys.push(key);
  return {httpMetadata:{contentType:'image/webp'},arrayBuffer:async()=>new Uint8Array([1]).buffer};
}};
async function get(path){
  const res=await app.fetch(new Request('https://test.local'+path),{SOCIAL_IMAGES:bucket});
  assert.equal(res.status,200,path);
  return res;
}
async function image(path,key){
  const res=await get(path);
  assert.equal(res.headers.get('content-type'),'image/webp',path);
  if(key)assert.equal(keys.at(-1),'public-assets/'+key,path);
}

const source=name=>JSON.parse(readFileSync('src/'+name+'.json','utf8'));
const catalog=source('trophy-catalog109');
const guide=source('trophy-guide158');
const progress=source('profile-trophies').trophies;
const jp=await (await get('/api/catalog/query?region=jp&constantVersion=25500')).json();
const mateMasters=jp.songs.filter(s=>s.difficulties.some(d=>d.difficulty===3&&d.version===25000));
const servedProgress=(await (await get('/api/profile-trophies')).json()).trophies;
for(const id of [10905,10906,10907]){
  const t=progress.find(t=>t.id===id);
  assert.equal(t.region,'jp');
  assert.equal(t.availableFrom,25500);
  const songs=t.required[0].songs;
  assert.equal(songs.length,82);
  assert.deepEqual(new Set(songs.map(s=>s.id)),new Set(mateMasters.map(s=>s.id)));
  assert.equal(songs.find(s=>s.id===242)?.title,'Garakuta Doll Play (sasakure.UK clutter remix)');
  assert.deepEqual(servedProgress.find(s=>s.id===id).required,t.required);
  assert.deepEqual(t.required[0].difficulties,[0,1,2,3]);
  assert.equal(t.required[0].rank||t.required[0].full_combo,['s','sss','alljustice'][id-10905]);
  const buffer=Buffer.from(await (await get('/theme/'+t.art)).arrayBuffer());
  assert.deepEqual(buffer,readFileSync('src/assets/trophies/'+t.art+'.webp'));
  // Lossless WebP stores 14-bit width-1 and height-1 after the VP8L signature.
  assert.equal(buffer.toString('ascii',12,16),'VP8L');
  const dims=buffer.readUInt32LE(21);
  assert.deepEqual([(dims&16383)+1,((dims>>>14)&16383)+1],[608,74]);
}
for(let id=10905;id<=10929;id++){
  const entry=catalog.find(t=>t.id===id);
  assert.equal(entry.color,'image');
  assert.equal(guide.items.find(t=>t.id===id)?.n,entry.name);
  if(id>=10908){
    assert.match(entry.name,/ Forever$/);
    await image('/game-art/trophy/'+id,'game-art/trophy/'+id);
  }
}
const avatars=(await (await get('/api/avatars')).json()).avatars.filter(a=>a.r2AssetId);
const ids=new Set(avatars.map(a=>a.gameId));
assert.equal(ids.size,35);
assert.equal(new Set(avatars.map(a=>a.charaId)).size,32);
assert.equal(avatars.filter(a=>a.unlockRank===15).length,3);
for(const a of avatars){
  assert.equal(a.r2AssetId,'character-'+a.gameId);
  assert.ok(ids.has(a.charaId));
}
await image('/theme/mateplus-kaguya-1?head=1','avatars-head-v244/character-26930');
await image('/theme/character-26930?mid=1','avatars-mid-v244/character-26930');
await image('/theme/character-26931','avatars-full-v244/character-26931');
await image('/game-art/character/27960','avatars-head-v244/character-27960');
const maps=await (await get('/api/maps')).json();
assert.equal(maps.namePlates.length,9);
assert.equal(maps.interfaceArt.length,15);
assert.equal(maps.maps.flatMap(m=>m.areas).filter(a=>maps.namePlates.some(p=>p.id===a.namePlateId)).length,8);
for(const [kind,items] of [['plate',maps.namePlates],['mate-plus',maps.interfaceArt]]){
  for(const {id} of items)await image('/game-art/'+kind+'/'+id,'game-art/'+kind+'/'+id);
}
const missing=await app.fetch(new Request('https://test.local/game-art/mate-plus/CHU_UI_UNKNOWN'),{SOCIAL_IMAGES:bucket});
assert.equal(missing.status,404);
assert.ok(!keys.some(k=>k.includes('UNKNOWN')));
const wardrobe=source('penguin-wardrobe244');
for(const id of [2100058,2100059,2100060,2100095,4106201,4206201,4306201,4506201,4606201,...Array.from({length:11},(_,i)=>2500041+i)]){
  const part=wardrobe.items.find(t=>t.id===id);
  assert.equal(part?.fp?.length,172);
  for(const kind of ['tex','icon'])await image('/penguin-asset/'+kind+'/'+id,'penguin-v244/'+kind+'/'+id);
}
console.log('PASS Mate PLUS collection IDs, progress requirements, artwork, aliases and R2 paths.');
