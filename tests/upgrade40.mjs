import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import worker from '../worker/index.js';
import {localDB} from '../scripts/local-db.mjs';

const csv=await readFile('src/domain.js','utf8')+'\n'+await readFile('src/csv-import.js','utf8');
const js=await readFile('src/json-import.js','utf8')+'\n'+await readFile('src/play-files.js','utf8');
const DB=localDB(),env={DB,DATA_KEY:'ab'.repeat(32),LXNS_CATALOG_VERSION:'24000'};
const call=(path,init={})=>worker.fetch(new Request('https://fixture.test'+path,init),env);
try{
 const catalog=await (await call('/api/catalog/query?region=cn&constantVersion=24500')).json();
 const signed=await call('/api/auth/register',{method:'POST',headers:{Origin:'https://fixture.test'},body:JSON.stringify({username:'file_owner',password:'local fixture password'})});
 assert.equal(signed.status,201);
 const cookie=signed.headers.get('Set-Cookie').split(';')[0];
 const requests=[],events=[];
 const api=async(path,init={})=>{
  requests.push(path);
  const r=await call(path,{...init,headers:{Origin:'https://fixture.test',Cookie:cookie}});
  const data=await r.json();
  assert.equal(r.status,200,JSON.stringify(data));
  return data;
 };
 const c=vm.createContext({TextDecoder,catalog,baseCatalog:catalog,api,events,siteUser:{id:'owner'},accounts:[],
  key:r=>r.id+':'+r.level_index,eligible:()=>true,charts:catalog.songs.flatMap(s=>s.difficulties.map(d=>({id:s.id,level_index:d.difficulty}))),
  refreshSession:async()=>{},activate:a=>events.push(a),goto:()=>{},show:()=>events.push('login'),$:()=>({close(){}}),toast:msg=>events.push(msg),
  fetchQueryCatalog:async()=>catalog
 });
 const run=s=>vm.runInContext(s,c);
 run(csv+'\n'+js);
 c.fish=[ [10,'这曲・名',[[3,'14',14.1]]],[11,'这曲♡名',[[4,'14',14.2]]] ];
 const header='排名,乐曲名,难度,定数,分数,Rating\n';
 c.csvText=header+'1,这曲?名,14,14.2,1009000,16.35';
 assert.equal(run('parseFishScoreCSV(readFileScoreCSV(csvText),fish,[],true).scores[0].id'),11);
 c.fish.push([12,'这曲★名',[[4,'14',14.2]]]);
 assert.throws(()=>run('parseFishScoreCSV(readFileScoreCSV(csvText),fish,[],true)'),/没有可可靠匹配/);
 c.csvText=header+'1,"STAR"T,12+,12.7,1009000,14.85\n2,"Quoted, name",13,13.1,"1,009,000",15.25';
 c.fish.push([13,'"STAR"T',[[3,'12+',12.7]]],[14,'Quoted, name',[[2,'13',13.1]]]);
 assert.equal(run('parseFishScoreCSV(readFileScoreCSV(csvText),fish).scores.length'),2);
 const fromBytes=async(name,bytes)=>{
  c.file={name,size:bytes.length,arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)};
  await run('importScoreFile(file)');
 };
 const scoreSong=catalog.songs.find(s=>s.difficulties.some(d=>d.difficulty===3));
 await fromBytes('unknown-extension',Buffer.from('id,level_index,score\n'+scoreSong.id+',3,1009000'));
 assert.equal(events.find(x=>x?.scores)?.scores[0].id,scoreSong.id);
 await fromBytes('looks-like-csv.csv',Buffer.from(JSON.stringify({userMusicDetailList:[{musicId:scoreSong.id,level:3,scoreMax:1009000}]})));
 assert.equal(events.find(a=>a?.jsonCatalog)?.scores[0].id,scoreSong.id);
 assert.deepEqual(requests,['/api/import/csv'],'JSON is selected by content and stays local');
 run('siteUser=null');await fromBytes('file.csv',Buffer.from('anything'));assert.equal(events.at(-1),'login');run('siteUser={id:"owner"}');

 if(process.env.CHUNI_FISH_UTF8&&process.env.CHUNI_FISH_GBK){
  const [utf8,gbk]=await Promise.all([readFile(process.env.CHUNI_FISH_UTF8),readFile(process.env.CHUNI_FISH_GBK)]);
  await fromBytes('waterfish-a.csv',utf8);
  await fromBytes('waterfish-b.csv',gbk);
  const sources=events.filter(x=>x?.sourceId&&x.scores.length===1309);
  assert.equal(sources.length,2);
  assert.deepEqual(sources[0].scores,sources[1].scores,'Both real exports produce identical chart records');
  const saved=await api('/api/sources/'+sources[0].sourceId);
  assert.deepEqual(saved.scores,sources[0].scores);
  const chartKeys=new Set(c.charts.map(c.key));
  console.log('Verified both real exports: 1309 identical stored records, '+saved.scores.filter(r=>!chartKeys.has(c.key(r))).length+' outside the current CN chart catalog.');
 }
 const html=await (await call('/')).text();
 const dialog=html.match(/<dialog id="bindDialog"[\s\S]*?<\/dialog>/)?.[0];
 // One CSV/JSON import input; v224 added a separate CHUNITHM-NET HTML input (#directHtmlFiles224).
 assert.equal([...dialog.matchAll(/type="file"/g)].filter(m=>!dialog.slice(m.index,m.index+80).includes('directHtmlFiles224')).length,1);
 assert.match(dialog,/文件导入/);assert.match(dialog,/导入 CSV \/ JSON/);assert.match(dialog,/data-bind-mode="fish"/);assert.match(dialog,/data-bind-mode="private"/);assert.match(dialog,/data-private-server="rinnet"/);assert.match(dialog,/data-private-server="shironet"/);
 console.log('Passed: unified picker, format sniffing, owner-only import, literal quotes/commas, ambiguity protection, and existing JSON/CSV paths.');
}finally{DB.close();}
