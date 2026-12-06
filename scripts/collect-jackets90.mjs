import fs from 'node:fs/promises';import worker from '../worker/index.js';
const ids=new Set(),catalogs=[];
for(const region of ['cn','jp'])for(const version of [22000,22500,23000,24000,24500,25000]){
 const response=await worker.fetch(new Request('https://asset-build.test/api/catalog/query?region='+region+'&constantVersion='+version),{LXNS_CATALOG_VERSION:'24000'});
 if(!response.ok)throw Error('Catalog unavailable: '+region+'/'+version);
 const catalog=await response.json();catalogs.push({region,version,songs:catalog.songs.length});
 for(const song of catalog.songs){ids.add(song.id);for(const chart of song.difficulties||[])if(chart.origin_id)ids.add(chart.origin_id);}
}
const wanted=[...ids].map(Number).filter(n=>Number.isInteger(n)&&n>0).sort((a,b)=>a-b);
await fs.mkdir('.work/jackets90',{recursive:true});await fs.writeFile('.work/jackets90/wanted.json',JSON.stringify({catalogs,ids:wanted},null,2)+'\n');console.log('Collected '+wanted.length+' public jacket IDs from 12 catalog selections.');
