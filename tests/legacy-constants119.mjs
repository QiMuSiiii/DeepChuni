import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import worker from '../worker/index.js';

const audit=JSON.parse(await readFile('docs/validation/v119/legacy-archive-audit.json','utf8'));
const national=JSON.parse(await readFile('src/catalog-24000.json','utf8'));
const nationalKeys=new Set(national.songs.flatMap(song=>song.difficulties.map(chart=>`${song.id}:${chart.difficulty}`)));
const keysFor=catalog=>new Set(catalog.songs.flatMap(song=>song.difficulties.map(chart=>`${song.id}:${chart.difficulty}`)));
const newest=[[2101,2168],[2168,2128],[2128,2254],[2366,2386],[2386,2490]];
const editions=[15500,20000,20500,21000,21500];
const fetched=new Map();
const originalFetch=globalThis.fetch;
let outbound=0;
globalThis.fetch=()=>{outbound++;throw Error('historical reads must be available offline');};

async function get(path){
 const response=await worker.fetch(new Request('https://test.local'+path),{});
 assert.equal(response.status,200,path);
 return response.json();
}
function verifyScope(catalog,edition,cutoff){
 assert.equal(catalog.meta.version,edition);
 assert.equal(catalog.meta.cutoffDate,cutoff);
 assert.ok(catalog.songs.every(song=>song.version<=edition&&(!song.release_date||song.release_date<=cutoff)));
 const charts=catalog.songs.flatMap(song=>song.difficulties);
 assert.ok(charts.every(chart=>chart.version<=edition&&chart.difficulty>=0&&chart.difficulty<(edition===15500?4:5)));
 assert.equal(catalog.meta.unknownConstants,charts.filter(chart=>chart.level_value===null).length);
 assert.equal(keysFor(catalog).size,charts.length);
 for(const chart of charts){
  if(chart.level_value===null){
   assert.ok(chart.difficulty<=2&&/^10\+?$/.test(chart.level));
   assert.equal(chart.constantEvidenceType,undefined);
   continue;
  }
  const tenth=Math.round(chart.level_value*10);
  assert.ok(Number.isFinite(chart.level_value)&&chart.constantEvidenceType);
  assert.equal(chart.level,String(Math.floor(tenth/10))+(tenth%10>=(edition===15500?7:5)?'+':''));
 }
}
try{
 assert.deepEqual(audit.map(entry=>entry.version),editions);
 for(const [index,entry] of audit.entries()){
  const {version,cutoffDate}=entry;
  const [jp,withDeleted,cn,archive]=await Promise.all([
   get('/api/catalog/query?region=jp&constantVersion='+version),
   get('/api/catalog/query?region=jp_all&constantVersion='+version),
   get('/api/catalog/query?region=cn&constantVersion='+version),
   get('/api/catalog?version='+version)
  ]);
  assert.deepEqual(entry.unmatched,[]);
  assert.deepEqual(entry.duplicateMappedIds,[]);
  for(const source of [jp,withDeleted,cn,archive])verifyScope(source,version,cutoffDate);
  assert.equal(jp.songs.length,entry.songs);
  assert.equal(keysFor(jp).size,entry.charts);
  assert.equal(jp.meta.unknownConstants,entry.unknownConstants);
  assert.equal(Math.max(...jp.songs.map(song=>song.version)),version);
  assert.equal(jp.meta.availabilityVersion,version);
  assert.deepEqual(withDeleted.songs,jp.songs);
  assert.deepEqual(archive.songs,jp.songs);
  assert.deepEqual(withDeleted.deletedSongs,[]);
  assert.ok(cn.songs.length>0&&cn.songs.length<jp.songs.length);
  const jpKeys=keysFor(jp);
  assert.ok([...keysFor(cn)].every(key=>jpKeys.has(key)&&nationalKeys.has(key)));
  const byId=new Map(jp.songs.map(s=>[s.id,s]));
  const [included,excluded]=newest[index];
  assert.equal(byId.get(included)?.version,version);
  assert.equal(byId.has(excluded),false);
  assert.equal(byId.has(2792),false,'future ERIN re-chart has a separate ID');
  fetched.set(version,byId);
  console.log(`${entry.name} ${cutoffDate}: ${entry.songs} songs, ${entry.knownConstants}/${entry.charts} constants`);
 }
 const lost=fetched.get(15500);
 assert.deepEqual([2101,2102,2103].map(id=>lost.get(id).release_date),Array(3).fill('2021-10-21'));
 assert.equal(lost.get(779).title,"WORLD'S END");
 assert.equal(lost.get(782).title,'Worlds End');
 assert.equal(lost.get(97).difficulties[3].level_value,10.8);
 assert.equal(lost.get(982).difficulties[3].level_value,14.1);
 assert.equal(fetched.get(20000).get(982).difficulties[3].level_value,15.4);
 assert.equal(fetched.get(20000).get(2100).difficulties[2].level_value,10.0);
 assert.equal(fetched.get(20500).get(887).difficulties.some(chart=>chart.difficulty===4),false);
 const ultima=fetched.get(21000).get(887).difficulties.find(chart=>chart.difficulty===4);
 assert.equal(ultima.version,21000);
 assert.equal(ultima.level_value,14.9);
 assert.equal(outbound,0);
}finally{globalThis.fetch=originalFetch;}
