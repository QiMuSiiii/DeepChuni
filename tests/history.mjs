import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import worker from '../worker/index.js';
import {frontend} from './frontend-vm.mjs';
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
const unknown=await worker.fetch(new Request('https://test.local/api/catalog?version=19500'),{});assert.equal(unknown.status,502,'Missing historical version must never use another snapshot');

// The rest runs offline: only the bundled catalogues may be used.
const query=async(region,version)=>{const r=await worker.fetch(new Request(`https://test.local/api/catalog/query?region=${region}&constantVersion=${version}`),{LXNS_CATALOG_VERSION:'24000'});assert.equal(r.status,200);return r.json();};
const chartKeys=c=>c.songs.flatMap(s=>s.difficulties.map(d=>s.id+':'+d.difficulty)).sort();

// 2026-12-24 JP additions. The new ULTIMA must not promote the entire 2019 song to MATE PLUS.
{
 const jp=await query('jp',25500);
 const tracks=new Map([[3117,[3,6,10.2,14.4]],[3118,[3,7,10.3,13.3]],[3189,[3,7,9.5,13.6]]]);
 const legacy=catalogs.get(25000);
 const intel=JSON.parse(fs.readFileSync('src/song-intel158.json'));
 const jackets=JSON.parse(fs.readFileSync('src/jacket-thumbs90.json')).files;
 for(const [id,constants] of tracks){
  const song=jp.songs.find(s=>s.id===id);
  assert.equal(song.version,25500);
  assert.equal(song.jp_release_date,'2026-12-24');
  assert.deepEqual(song.difficulties.map(d=>d.level_value),constants);
  assert.ok(song.difficulties.every(d=>d.version===25500));
  assert.ok(intel.index.items.some(i=>i.id===id&&i.ti===song.title)&&intel.chunks[id%20][id].zh.length);
  assert.ok(fs.existsSync('src/assets/jackets90/'+jackets[id].asset+'.webp'));
 }
 const song=jp.songs.find(s=>s.id===798),ult=song.difficulties.find(d=>d.difficulty===4);
 assert.equal(song.version,13500);
 assert.equal(song.jp_release_date,'2019-10-03');
 assert.deepEqual(song.difficulties.slice(0,4).map(d=>d.level_value),[4,7,10.7,14]);
 assert.deepEqual([ult.version,ult.release_date,ult.level_value,ult.notes.total],[25500,'2026-12-24',15,2670]);
 for(const catalog of [legacy,await query('cn',25500),await query('intl',25500)]){
  assert.ok(!catalog.songs.some(s=>tracks.has(s.id)));
  assert.ok(!catalog.songs.find(s=>s.id===798)?.difficulties.some(d=>d.difficulty===4));
 }
}

// Archived constant tables: completions never change a known constant, and each has its evidence.
{
 const archives=JSON.parse(fs.readFileSync('src/history-snapshots.json','utf8')),baseline=JSON.parse(fs.readFileSync('docs/constant-archives/v71-baseline-hashes.json','utf8'));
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
  const c=await query(region,24000),charts=flatten(c);
  const unknownCharts=[...charts].filter(([,d])=>!(Number.isFinite(d.level_value)&&d.level_value>0));
  assert.equal(unknownCharts.length,c.meta.unknownConstants);
  if(region==='cn')assert.equal(unknownCharts.length,0);
  else{
   assert.deepEqual(unknownCharts.filter(([,d])=>d.difficulty!==4).map(([key])=>key),[]);
   assert.equal(unknownCharts.filter(([,d])=>d.difficulty===4).length,9);
  }
  assert.equal(c.meta.historicalReferenceConstants,1);
  for(const [chart,constant] of [['173:2',10.7],['2203:2',10.5],['2746:2',10.4],['2252:2',10.6],['2654:2',10.2],['2681:2',10.1],['2833:3',15.2]]){
   assert.equal(charts.get(chart).level_value,constant);
  }
  assert.equal(charts.get('2681:2').constantEvidenceType,'historical-op-crosscheck');
  assert.equal([...charts.values()].filter(d=>d.constantEvidenceType==='historical-op-crosscheck').length,1);
 }
 const {run}=frontend();const values=[];for(let c=100;c<=104;c++)if(run('opFixed(power('+c/10+',991840,null))')==='53.86')values.push(c/10);assert.deepEqual(values,[10.1]);
}

// CN song list stays the same under every constant table; the B50, its export and the advice use one NEW pool policy.
{
 const {context,run}=frontend(['refactor-domain.js','insights-domain.js','tools67.js','share-export.js']);
 const [xv,xvx,verse,jp]=await Promise.all([query('cn',24000),query('cn',24500),query('cn',23000),query('jp',24000)]);
 const keys=chartKeys;assert.deepEqual(keys(xv),keys(xvx));assert.deepEqual(keys(verse),keys(xvx),'CN availability never changes with its constant table');
 const fast=await (await worker.fetch(new Request('https://test.local/api/catalog?fast=1'),{LXNS_CATALOG_VERSION:'24000'},{waitUntil:p=>p.catch(()=>{})})).json();assert.deepEqual(keys({...fast,songs:fast.songs.map(s=>({...s,difficulties:s.difficulties.filter(d=>d.difficulty<5)}))}),keys(xvx),'fast startup must use the CN library, not the repaired JP XV archive');
 const c=(catalog,id,diff=3)=>catalog.songs.find(s=>s.id===id)?.difficulties.find(d=>d.difficulty===diff)?.level_value;
 assert.equal(c(xv,2833),15.2,'parallel horizon uses verified XV final constant');assert.equal(c(xvx,2833),15.1,'XVX has its own revised constant');assert.ok(jp.songs.length>xv.songs.length,'JP constant archive must not replace the CN song list');
 const map=new Map(xvx.songs.flatMap(s=>s.difficulties.map(d=>[s.id+':'+d.difficulty,d.level_value]))),changes=xv.songs.flatMap(s=>s.difficulties.filter(d=>Number.isFinite(d.level_value)&&Number.isFinite(map.get(s.id+':'+d.difficulty))&&d.level_value!==map.get(s.id+':'+d.difficulty)).map(d=>({id:s.id,d:d.difficulty,xv:d.level_value,xvx:map.get(s.id+':'+d.difficulty)})));
 assert.ok(changes.length>20,'both tables have genuinely different constants');
 context.fixture=[{id:1,chartVersion:22500,version:22500},{id:2,chartVersion:23000,version:23000},{id:3,chartVersion:24000,version:24000},{id:4,chartVersion:24500,version:24500},{id:5,chartVersion:22000,version:22000}].map(r=>({...r,title:'Fixture '+r.id,level_index:3,constant:14,score:1007500,rating:16,played:true}));
 for(const version of [24527,23026,24500,24000,23000,22500]){context.version69=version;run("var scope69=ratingScope('cn',version69),sel69=bestSelection(fixture,null,scope69.version,scope69.newVersions),export69=shareExportSelection(fixture,{region:'cn',version:version69});");const fresh=JSON.parse(run('JSON.stringify(sel69.new_bests.map(x=>x.id).sort())'));const expectedFresh=version===24527?[3,4]:version===23026?[1,2]:version===24500?[4]:version===24000?[3]:version===23000?[2]:[];assert.deepEqual(fresh,expectedFresh);assert.deepEqual(JSON.parse(run('JSON.stringify(export69.groups.find(x=>x.label===\'NEW BEST 20\')?.rows.map(x=>x.id).sort()||[])')),fresh,'B50 export uses identical policy');if(version<23000)assert.ok(run('sel69.bests.every(x=>x.chartVersion<=version69)'));}
 context.xv=xv;context.xvx=xvx;context.verse=verse;
 for(const [name,version] of [['xv',24000],['xvx',24500],['verse',23000]]){run(`var rows69=rowsForCharts(chartsForCatalog(${name}),[{id:2833,level_index:3,score:1007500}],{}),scope69=ratingScope('cn',${version}),selection69=bestSelection(rows69,null,scope69.version,scope69.newVersions),rating69=profileRating(rows69,scope69.version,scope69.newVersions),advice69=ratingSongAdvice(rows69,{region:'cn',version:${version}});`);assert.ok(Math.abs(run('rating69.value')-run('[...selection69.bests,...selection69.new_bests].reduce((s,r)=>s+r.rating,0)/50'))<1e-10);assert.ok(run('advice69.every(r=>r.group===((scope69.newVersions.includes(ratingPoolVersion127(r)))?\'N20\':\'B30\'))'));}
}

// JP-only songs never appear in the CN catalogue, whichever constants are chosen.
{
 const [cn,cnMate,jp]=await Promise.all([query('cn',24500),query('cn',25000),query('jp',25000)]);
 assert.equal(cn.meta.version,24500);assert.equal(cn.meta.libraryRegion,'cn');assert.equal(jp.meta.version,25000);assert.equal(jp.meta.libraryRegion,'jp');
 assert.deepEqual(chartKeys(cn),chartKeys(cnMate),'MATE constants cannot expand CN availability');
 const cnIds=new Set(cn.songs.map(s=>s.id)),exclusives=jp.songs.filter(s=>!cnIds.has(s.id));assert(exclusives.length>20);assert(!cnMate.songs.some(s=>exclusives.some(x=>x.id===s.id)));
 const cnConstants=new Map(cn.songs.flatMap(s=>s.difficulties.map(d=>[s.id+':'+d.difficulty,d.level_value])));assert(cnMate.songs.some(s=>s.difficulties.some(d=>Number.isFinite(d.level_value)&&Number.isFinite(cnConstants.get(s.id+':'+d.difficulty))&&d.level_value!==cnConstants.get(s.id+':'+d.difficulty))),'CN MATE must actually use different constants');
 assert.equal((await worker.fetch(new Request('https://test.local/api/catalog/query?region=bad'),{LXNS_CATALOG_VERSION:'24000'})).status,400);
}
// The Japanese list holds current songs, later ones too. Up to its version, and with `removedSongs`, it is the snapshot.
{
 const archives=JSON.parse(fs.readFileSync('src/history-snapshots.json','utf8'));
 for(const version of [22000,22500,23000,24000,24500,25000,25500]){
  const catalog=await query('jp',version),known=songs=>songs.flatMap(s=>s.difficulties.filter(d=>d.difficulty<5&&Number.isFinite(d.level_value)&&(d.version??s.version)<=version).map(d=>[s.id,d.difficulty,d.level_value].join(':')));
  const snapshot=JSON.parse(zlib.gunzipSync(Buffer.from(archives[version].gzip,'base64')))
   // HECATONCHEIR opened on the first day of LUMINOUS PLUS; the 22000 snapshot has it too early.
   .songs.filter(s=>s.id<8000&&!(version===22000&&s.id===2598));
  assert.deepEqual([...known(catalog.songs),...known(catalog.removedSongs)].sort(),known(snapshot).sort(),'JP '+version);
  const missing=catalog.songs.flatMap(s=>s.difficulties.filter(d=>d.constantEvidenceType==='missing').map(d=>s.id+':'+d.difficulty));
  assert.deepEqual(missing,version===25000?['3078:0','3078:1','3078:2']:[],'a chart without a constant differs from a chart the version did not have');
 }
 assert.equal('removedSongs' in await query('cn',25000),false);
}
globalThis.fetch=original;
console.log('Passed: six independent LUMINOUS–MATE archives, real constant revisions, visible reference provenance, offline loading and explicit unknown constants.');
