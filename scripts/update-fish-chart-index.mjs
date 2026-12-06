import {readFile,writeFile} from 'node:fs/promises';

const source='https://www.diving-fish.com/api/chunithmprober/music_data';
const raw=process.argv[2]?await readFile(process.argv[2],'utf8'):await (async()=>{
 const response=await fetch(source,{signal:AbortSignal.timeout(20000)});
 if(!response.ok)throw Error('Diving-Fish catalog unavailable: '+response.status);
 return response.text();
})();
const data=JSON.parse(raw);
if(!Array.isArray(data)||data.length<1000)throw Error('Incomplete Diving-Fish catalog');
const songs=[];
for(const {id,title,ds,level} of data){
 if(!Number.isSafeInteger(id)||id<1||typeof title!=='string'||!Array.isArray(ds)||!Array.isArray(level))continue;
 const charts=ds.flatMap((constant,i)=>i<5&&Number.isFinite(constant)&&constant>0&&/^\d{1,2}\+?$/.test(level[i])?[[i,level[i],constant]]:[]);
 if(charts.length)songs.push([id,title,charts]);
}
if(songs.length<1000)throw Error('Incomplete Diving-Fish chart index');
await writeFile(new URL('../src/fish-chart-index.json',import.meta.url),JSON.stringify({source,songs})+'\n');
