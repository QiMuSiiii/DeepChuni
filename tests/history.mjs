import assert from 'node:assert/strict';
import worker from '../worker/index.js';
const original=globalThis.fetch;globalThis.fetch=async()=>new Response('{}',{status:503});
const catalogs=new Map();
for(const version of [22000,22500,23000,24000,24500,25000]){const response=await worker.fetch(new Request('https://test.local/api/catalog?version='+version+'&archive=1'),{});assert.equal(response.status,200);const catalog=await response.json();catalogs.set(version,catalog);assert.equal(catalog.meta.version,version);assert.equal(catalog.meta.source,'snapshot');assert.ok(catalog.meta.sourceURL);assert.ok(catalog.songs.length>500);console.log('Verified independent version archive',version,catalog.songs.length);}
for(const [version,catalog]of catalogs)for(const song of catalog.songs)for(const d of song.difficulties){if(d.level_value==null)continue;const low=parseFloat(d.level)+(d.level.includes('+')?.5:0),high=Math.floor(low)+(d.level.includes('+')?.9:.4);assert.ok(d.level_value>=low-1e-6&&d.level_value<=high+1e-6,`${version} ${song.id} ${d.difficulty}: constant must match displayed level`);}
const master=(version,id)=>catalogs.get(version).songs.find(s=>s.id===id)?.difficulties.find(d=>d.difficulty===3)?.level_value;
assert.equal(master(22500,2663),12.6,'The version author table corrects the raw Flower constant');assert.equal(master(24500,774),11.3,'Reject the raw 0.3 typo and use the corresponding author table');
assert.equal(master(22500,180),15.1);assert.equal(master(23000,180),15.4,'LUMINOUS PLUS must not silently borrow VERSE constants');
const ultima=(version,id)=>catalogs.get(version).songs.find(s=>s.id===id)?.difficulties.find(d=>d.difficulty===4)?.level_value;
assert.equal(ultima(24500,2822),14.5);assert.equal(ultima(25000,2822),14.4,'MATE has its own revised constants');
assert.equal(catalogs.get(22500).meta.unknownConstants,0,'The LUMINOUS PLUS archive completes every missing precise constant');
assert.equal(catalogs.get(24500).meta.unknownConstants,0,'The X-VERSE-X author table completes every missing precise constant');
assert.equal(catalogs.get(25000).meta.reference,true);
const mateUnknown=catalogs.get(25000).songs.flatMap(song=>song.difficulties.filter(d=>d.level_value===null).map(d=>[song.id,d.difficulty,d.level]));
assert.deepEqual(mateUnknown,[[3078,0,'1'],[3078,1,'4'],[3078,2,'9']],'Only the lower Pleiades charts still lack verified constants');
assert.equal(catalogs.get(25000).meta.unknownConstants,mateUnknown.length);
assert.equal(master(25000,3078),13);
assert.equal(ultima(25000,3078),15.6);
let external=0;globalThis.fetch=async()=>{external++;throw Error('offline')};assert.equal((await worker.fetch(new Request('https://test.local/api/catalog?version=25000&archive=1'))).status,200);assert.equal(external,0,'Embedded archives do not depend on upstream availability');
const unknown=await worker.fetch(new Request('https://test.local/api/catalog?version=19500'),{});assert.equal(unknown.status,502,'Missing historical version must never use another snapshot');globalThis.fetch=original;
console.log('Passed: six independent LUMINOUS–MATE archives, real constant revisions, visible reference provenance, offline loading and explicit unknown constants.');
