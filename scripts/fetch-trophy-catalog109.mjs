import {writeFile} from 'node:fs/promises';

const source='https://maimai.lxns.net/api/v0/chunithm/trophy/list?version=24000';
const response=await fetch(source,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(15000)});
if(!response.ok)throw Error('落雪称号目录 HTTP '+response.status);
const data=await response.json();
const records=data.data?.trophies??data.trophies;
if(!Array.isArray(records))throw Error('落雪未返回称号目录');
const titles=records.filter(t=>Number.isSafeInteger(t.id)&&typeof t.name==='string').map(t=>{
 const difficulties=new Set((t.required||[]).filter(r=>['alljustice','alljusticecritical'].includes(r.full_combo)).flatMap(r=>r.difficulties||[]));
 const group=difficulties.size===1?({2:'aj-exp',3:'aj-mas',4:'aj-ult'}[[...difficulties][0]]):undefined;
 return {id:t.id,name:t.name,color:t.color||'normal',...(group?{group}:{})};
});
await writeFile(new URL('../src/trophy-catalog109.json',import.meta.url),JSON.stringify(titles)+'\n');
console.log(titles.length+' entries from the public trophy catalog');
