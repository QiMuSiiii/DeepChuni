import fs from 'node:fs/promises';
import worker from '../worker/index.js';
const titles=new Map();
for(const region of ['cn','jp'])for(const version of [22000,22500,23000,24000,24500,25000]){
 const response=await worker.fetch(new Request('https://search-build.test/api/catalog/query?region='+region+'&constantVersion='+version),{LXNS_CATALOG_VERSION:'24000'});
 if(!response.ok)throw Error('Catalog unavailable: '+region+'/'+version);
 const catalog=await response.json();
 for(const song of catalog.songs){
  const title=String(song.title).normalize('NFKC').toLowerCase().replace(/[\s·・_\-]/g,'');
  if(!titles.has(title))titles.set(title,new Set());titles.get(title).add(Number(song.id));
 }
}
const result=Object.fromEntries([...titles].sort(([a],[b])=>a.localeCompare(b)).map(([title,ids])=>[title,[...ids].sort((a,b)=>a-b)]));
await fs.writeFile(new URL('../src/chunirec-search91.json',import.meta.url),JSON.stringify(result)+'\n');
console.log('Prepared public search title-to-song mapping: '+titles.size+' titles.');
