import {readFile,writeFile} from 'node:fs/promises';

const source='https://chunithm.sega.jp/storage/json/music.json';
const raw=process.argv[2]?await readFile(process.argv[2],'utf8'):await (async()=>{
 const r=await fetch(source,{signal:AbortSignal.timeout(20000)});
 if(!r.ok)throw Error('SEGA music list unavailable: '+r.status);
 return r.text();
})();
const songs=JSON.parse(raw);
if(!Array.isArray(songs)||songs.length<1000)throw Error('Incomplete SEGA music list');
const catalog=JSON.parse(await readFile(new URL('../src/catalog-24000.json',import.meta.url),'utf8'));
const cnIds=new Set(catalog.songs.filter(s=>!s.disabled).map(s=>String(s.id)));
const files={},segaFirst=[];
for(const {id,image} of songs){
 if(!/^\d{1,7}$/.test(id)||!/^[a-f0-9]{16}\.jpg$/.test(image))continue;
 if(files[id]&&files[id]!==image)throw Error('Conflicting jacket files for '+id);
 files[id]=image;
 if(!cnIds.has(id))segaFirst.push(id);
}
if(Object.keys(files).length<1000)throw Error('Incomplete jacket index');
await writeFile(new URL('../src/jacket-index.json',import.meta.url),JSON.stringify({source,files,segaFirst})+'\n');
