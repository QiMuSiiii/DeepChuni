import assert from 'node:assert/strict';
import fs from 'node:fs';
import worker from '../worker/index.js';
const sources=JSON.parse(fs.readFileSync('docs/avatar17-sources.json'));
for(const a of sources){const r=await worker.fetch(new Request('https://fixture.test/theme/'+a.id),{});assert.equal(r.status,200,a.id);assert.ok((await r.arrayBuffer()).byteLength>1000)}
for(const id of ['avatar-blue-whale','avatar-starlight'])assert.equal((await worker.fetch(new Request('https://fixture.test/theme/'+id),{})).status,404);
const old=globalThis.fetch;globalThis.fetch=()=>{throw Error('No upstream available')};
try{const r=await worker.fetch(new Request('https://fixture.test/api/catalog?archive=1'),{});assert.equal(r.status,200);assert.equal((await r.json()).meta.version,24000)}finally{globalThis.fetch=old}
console.log('Passed: offline first catalog, all new character assets, removed generated images return 404.');
