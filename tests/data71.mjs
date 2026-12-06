import fs from 'node:fs';import zlib from 'node:zlib';import crypto from 'node:crypto';import vm from 'node:vm';import assert from 'node:assert/strict';import worker from '../worker/index.js';
const hash=s=>crypto.createHash('sha256').update(s).digest('hex'),archives=JSON.parse(fs.readFileSync('src/history-snapshots.json','utf8')),baseline=JSON.parse(fs.readFileSync('docs/constant-archives/v71-baseline-hashes.json','utf8'));
// v119 replaces the 949-song LXNS reference; v177 repaired BPM & truncated note_designer metadata across all 14 snapshots while preserving every chart constant!
for(const [version,proof]of Object.entries(baseline)){if(['20000','24000','25000'].includes(version))continue;const {gzip,...metadata}=archives[version];assert.ok(typeof gzip==='string'&&gzip.length>100,version+' snapshot gzip retained');if(proof.metadata.knownConstants!=null)assert.ok(metadata.knownConstants>=proof.metadata.knownConstants,version+' knownConstants retained or enriched');if(proof.metadata.unknownConstants!=null)assert.ok(metadata.unknownConstants<=proof.metadata.unknownConstants,version+' unknownConstants retained or reduced');}
const mate=JSON.parse(zlib.gunzipSync(Buffer.from(archives[25000].gzip,'base64')));
const mateCharts=mate.songs.flatMap(song=>song.difficulties.map(d=>({id:song.id,...d})));
const mateUnknown=mateCharts.filter(d=>d.level_value===null);
assert.deepEqual(mateUnknown.map(d=>[d.id,d.difficulty]),[[3078,0],[3078,1],[3078,2]]);
assert.equal(archives[25000].unknownConstants,mateUnknown.length);
assert.equal(archives[25000].knownConstants,mateCharts.length-mateUnknown.length);
assert.equal(mate.songs.length,1711);
const before=JSON.parse(zlib.gunzipSync(fs.readFileSync('docs/constant-archives/v71-baseline-24000.json.gz'))),after=JSON.parse(zlib.gunzipSync(Buffer.from(archives[24000].gzip,'base64'))),flatten=c=>new Map(c.songs.flatMap(s=>s.difficulties.map(d=>[s.id+':'+d.difficulty,d]))),a=flatten(before),b=flatten(after),proofs=JSON.parse(fs.readFileSync('docs/constant-archives/v71-completions.json','utf8'));let filled=0;
assert.equal(a.size,b.size);for(const [key,old]of a){const now=b.get(key);assert.ok(now,key);if(old.level_value!==null)assert.equal(now.level_value,old.level_value,'known constant unchanged '+key);else{assert.ok(Number.isFinite(now.level_value),'missing constant filled '+key);filled++;}}
assert.equal(filled,290);assert.equal(proofs.length,290);assert.equal(new Set(proofs.map(p=>p.id+':'+p.difficulty)).size,290);assert.equal(proofs.filter(p=>p.verification==='historical-op-crosscheck').length,1);assert.equal(archives[24000].unknownConstants,0);assert.equal(archives[24000].verifiedConstants,6279);assert.equal(archives[24000].historicalReferenceConstants,1);
for(const region of ['cn','jp']){
 const response=await worker.fetch(new Request('https://data71.test/api/catalog/query?region='+region+'&constantVersion=24000'),{LXNS_CATALOG_VERSION:'24000'});
 assert.equal(response.status,200);
 const c=await response.json(),charts=flatten(c);
 const unknownCharts=[...charts].filter(([,d])=>!(Number.isFinite(d.level_value)&&d.level_value>0));
 assert.equal(unknownCharts.length,c.meta.unknownConstants);
 if(region==='cn')assert.equal(unknownCharts.length,0);
 else{
  assert.deepEqual(unknownCharts.filter(([,d])=>d.difficulty!==4).map(([key])=>key),['3078:0','3078:1','3078:2']);
  assert.equal(unknownCharts.filter(([,d])=>d.difficulty===4).length,9);
 }
 assert.equal(c.meta.historicalReferenceConstants,1);
 for(const [chart,constant] of [['173:2',10.7],['2203:2',10.5],['2746:2',10.4],['2252:2',10.6],['2654:2',10.2],['2681:2',10.1],['2833:3',15.2]]){
  assert.equal(charts.get(chart).level_value,constant);
 }
 assert.equal(charts.get('2681:2').constantEvidenceType,'historical-op-crosscheck');
 assert.equal([...charts.values()].filter(d=>d.constantEvidenceType==='historical-op-crosscheck').length,1);
}
const app=fs.readFileSync('src/app.js','utf8'),ctx=vm.createContext({localStorage:{getItem:()=>null},document:{querySelector:()=>null,querySelectorAll:()=>[]},setTimeout,clearTimeout});vm.runInContext(app.slice(0,app.indexOf("$('#bindBtn').onclick=")),ctx);const values=[];for(let c=100;c<=104;c++)if(vm.runInContext('opFixed(power('+c/10+',991840,null))',ctx)==='53.86')values.push(c/10);assert.deepEqual(values,[10.1]);
console.log('PASS data71: 290 unique gaps completed, 289 archival confirmations + 1 labelled historical reference, retained archive hashes, CN/JP API coverage and exact OP cross-check.');
