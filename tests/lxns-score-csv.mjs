import assert from 'node:assert/strict';
import {frontend,pageScripts} from './frontend-vm.mjs';

const LXNS_HEADER='id,song_name,level,level_index,score,rating,over_power,clear,full_combo,full_chain,rank,upload_time,play_time';

function parseCsvLine(line){
 const cells=[];
 let cell='',quoted=false;
 for(let i=0;i<line.length;i++){
  const c=line[i];
  if(quoted){
   if(c==='"'){
    if(line[i+1]==='"'){cell+='"';i++;}
    else quoted=false;
   }else cell+=c;
  }else if(c==='"')quoted=true;
  else if(c===','){cells.push(cell);cell='';}
  else cell+=c;
 }
 cells.push(cell);
 return cells;
}

const {context,run}=frontend(['csv-import.js','json-import.js','source-export.js'],{
 before:pageScripts(['score-domain.js'])+'globalThis.window=globalThis;'
});

assert.equal(run('LXNS_SCORE_CSV_HEADER'),LXNS_HEADER);

// 1. Header, quoting, enums, empty optional fields, UTC times, no BOM
{
 context.csvRows=[
  {id:3,song_name:'Good bye, Merry-Go-Round.',level:'13+',level_index:3,score:1009123,rating:15.0562,over_power:88.25,clear:'absolute',full_combo:'alljustice',full_chain:'fullchain2',rank:'sssp',upload_time:'2025-03-10T15:55:20Z',play_time:'2025-03-07T06:17:00Z'},
  {id:8,song_name:'Ai C, "Remix" =Test',level:'14+',level_index:4,score:1006500,rating:16.1,over_power:90,clear:'hard',full_combo:'fullcombo',full_chain:null,rank:'ssp',upload_time:'2026-11-13T03:00:00Z',play_time:null},
  {id:9,song_name:'No Lamp',level:'12',level_index:2,score:799999,rating:11.2,over_power:40.5,clear:null,full_combo:null,full_chain:null,rank:'bb',upload_time:'',play_time:''},
  {id:8196,song_name:'Gate of Fate',level:'改☆3',level_index:5,score:1008888,rating:null,over_power:null,clear:'clear',full_combo:'alljustice',full_chain:'fullchainrainbow',rank:'sss',upload_time:'2026-12-10 08:00:00',play_time:'2026-12-10 08:01'}
 ];
 const csv=run('serializeLxnsScoreCSV(csvRows)');
 assert.equal(csv.charCodeAt(0)===0xFEFF,false,'LXNS CSV must not start with a BOM');
 assert.equal(csv.includes('\r'),false,'LXNS CSV uses LF line endings');
 const lines=csv.replace(/\n$/,'').split('\n');
 assert.equal(lines[0],LXNS_HEADER);
 assert.equal(lines.length,5);

 const quoted=parseCsvLine(lines[1]);
 assert.deepEqual(quoted,['3','Good bye, Merry-Go-Round.','13+','3','1009123','15.0562','88.25','absolute','alljustice','fullchain2','sssp','2025-03-10 15:55:20','2025-03-07 06:17:00']);
 assert.ok(lines[1].includes('"Good bye, Merry-Go-Round."'),'comma titles are RFC4180-quoted');

 const escaped=parseCsvLine(lines[2]);
 assert.equal(escaped[1],'Ai C, "Remix" =Test');
 assert.ok(lines[2].includes('"Ai C, ""Remix"" =Test"'),'quotes inside titles are doubled');
 assert.equal(escaped[8],'fullcombo');
 assert.equal(escaped[9],'');
 assert.equal(escaped[12],'');

 const failed=parseCsvLine(lines[3]);
 assert.equal(failed[7],'failed','missing clear below 800000 infers failed');
 assert.equal(failed[8],'');
 assert.equal(failed[9],'');
 assert.equal(failed[11],'');
 assert.equal(failed[12],'');

 const we=parseCsvLine(lines[4]);
 assert.deepEqual(we.slice(0,4),['8196','Gate of Fate','改☆3','5']);
 assert.equal(we[5],'');
 assert.equal(we[6],'');
 assert.equal(we[9],'fullchainrainbow');
 assert.equal(we[11],'2026-12-10 08:00:00');
 assert.equal(we[12],'2026-12-10 08:01:00');
}

// 2. Round-trip through DeepChuni importer, including WE kanji/star and special titles
{
 context.sampleCatalog={
  songs:[
   {id:2135,title:'IMPACT',artist:'USA-S',difficulties:[{difficulty:3,level:'14+',level_value:14.5}]},
   {id:2703,title:'Ai C, "Remix" =Test',artist:'Feryquitous',difficulties:[{difficulty:3,level:'14+',level_value:14.7},{difficulty:4,level:'15',level_value:15.1}]}
  ],
  worldsEndSongs:[
   {id:8196,title:'Gate of Fate',difficulties:[{difficulty:5,level:'改☆3',kanji:'改',star:3}]}
  ]
 };
 context.samplePayload={
  provider:'lxns',
  player:{name:'RoundTrip_Player',rating:17.17,upload_time:'2026-11-12T15:00:00Z'},
  scores:[
   {id:2135,level_index:3,score:1010000,full_combo:'alljusticecritical',full_chain:'fullchain',rating:16.5123,over_power:91.2345,clear:'catastrophy',upload_time:'2026-11-13T03:00:00Z',play_time:'2026-11-12T15:00:00Z'},
   {id:2703,level_index:3,score:1009123,full_combo:'alljustice',full_chain:'fullchain2'},
   {id:2703,level_index:4,score:1006500,full_combo:'fullcombo',full_chain:null},
   {id:8196,level_index:5,score:1008888,full_combo:'alljustice',full_chain:null,song_name:'Gate of Fate',level:'改☆3',kanji:'改',star:3}
  ]
 };
 context.csvText=run('serializeSourceExportCSV(buildSourceExportDataset(samplePayload,[sampleCatalog],{provider:"lxns"}))');
 assert.equal(run('csvText.split(/\\n/)[0]'),LXNS_HEADER);
 assert.equal(run('isChunilibCSV(readFileScoreCSV(csvText))'),false);
 const csvOut=JSON.parse(run('JSON.stringify(parseIdScoreCSV(readFileScoreCSV(csvText)))'));
 assert.deepEqual(
  csvOut.scores.map(s=>[s.id,s.level_index,s.score,s.full_combo,s.full_chain,s.song_name||null,s.kanji||null,s.star??null]),
  [
   [2135,3,1010000,'alljusticecritical','fullchain','IMPACT',null,null],
   [2703,3,1009123,'alljustice','fullchain2','Ai C, "Remix" =Test',null,null],
   [2703,4,1006500,'fullcombo',null,'Ai C, "Remix" =Test',null,null],
   [8196,5,1008888,'alljustice',null,'Gate of Fate','改',3]
  ]
 );
 const first=parseCsvLine(run('csvText').replace(/\n$/,'').split('\n')[1]);
 assert.equal(first[5],'16.5123','stored LXNS rating is exported without 2-decimal rounding');
 assert.equal(first[6],'91.2345');
 assert.equal(first[7],'catastrophy');
 assert.equal(first[11],'2026-11-13 03:00:00');
 assert.equal(first[12],'2026-11-12 15:00:00');
}

// 3. A real LXNS-shaped CSV still imports, and old DeepChuni Chinese CSV still imports
{
 const lxnsSample=`${LXNS_HEADER}
3,Good bye Merry-Go-Round,13+,3,1009123,15.0562,88.25,clear,alljustice,fullchain2,sssp,2025-03-10 15:55:20,2025-03-07 06:17:00
8,"Title, with comma",14,3,1005000,14.2,80.1,hard,fullcombo,,ssp,2025-03-10 15:55:20,
`;
 const imported=JSON.parse(run(`JSON.stringify(parseScoreCSV(${JSON.stringify(lxnsSample)}))`));
 assert.equal(imported.scores.length,2);
 assert.equal(imported.scores[0].full_combo,'alljustice');
 assert.equal(imported.scores[0].full_chain,'fullchain2');
 assert.equal(imported.scores[1].song_name,'Title, with comma');
 assert.equal(imported.scores[1].full_chain,null);

 const legacy=JSON.parse(run(`JSON.stringify(parseScoreCSV(${JSON.stringify('\ufeff曲目ID,曲名,难度,等级,定数,分数,评级,FC/AJ,FULL CHAIN\r\n3,"曲,名",MASTER,14,14.0,"1,009,500",SSS+,alljustice,fullchain\r\n')}))`));
 assert.equal(legacy.scores[0].score,1009500);
 assert.equal(legacy.scores[0].full_chain,'fullchain');
}

// 4. Records-page export uses the same LXNS columns and skips unplayed rows
{
 run(`list=[
  {id:2135,title:'IMPACT',level:'14+',level_index:3,score:1010000,played:true,full_combo:'alljusticecritical',full_chain:'fullchain',rating:16.5,op:91.2,clear:'absolute'},
  {id:2703,title:'Ai C, "Remix" =Test',level:'14+',level_index:3,score:null,played:false,rating:null,op:0}
 ];
 current={player:{name:'ListPlayer',upload_time:'2026-12-01T00:00:00Z'},scores:[{id:2135,level_index:3,score:1010000,rating:16.5123,over_power:91.2345,clear:'absolute',upload_time:'2026-11-13T03:00:00Z',play_time:'2026-11-12T15:00:00Z'}]};`);
 const exported=JSON.parse(run('JSON.stringify(recordsLxnsScoreCSVRows())'));
 assert.equal(exported.length,1);
 assert.equal(exported[0].song_name,'IMPACT');
 assert.equal(exported[0].rating,16.5123);
 assert.equal(exported[0].over_power,91.2345);
 assert.equal(exported[0].clear,'absolute');
 const csv=run('serializeLxnsScoreCSV(recordsLxnsScoreCSVRows())');
 assert.equal(csv.split('\n')[0],LXNS_HEADER);
 const parsed=JSON.parse(run(`JSON.stringify(parseScoreCSV(${JSON.stringify(csv)}))`));
 assert.equal(parsed.scores.length,1);
 assert.equal(parsed.scores[0].full_combo,'alljusticecritical');

 run(`current.scores=[{id:2135,level_index:3,score:1010000,rating:null,over_power:null}];`);
 const fallback=JSON.parse(run('JSON.stringify(recordsLxnsScoreCSVRows())'));
 assert.equal(fallback[0].rating,16.5,'null stored rating falls back to the computed list rating');
 assert.equal(fallback[0].over_power,91.2);
}

console.log('PASS lxns-score-csv: header, quoting, enums, empty fields, round-trip, legacy import, records export.');

// Scores typed in by hand keep that mark through a file, so they stay off the leaderboards.
{
 context.typedRows=[{id:3,level_index:3,score:1009123,manual:true},{id:8,level_index:4,score:1006500}];
 const csv=run('serializeLxnsScoreCSV(typedRows)');
 assert.equal(csv.split('\n')[0],LXNS_HEADER+',manual');
 context.typedCsv=csv;
 assert.deepEqual(JSON.parse(run('JSON.stringify(parseIdScoreCSV(readScoreCSV(typedCsv)).scores.map(r=>[r.id,r.entered===true]))')),[[3,true],[8,false]]);
 const file=run('JSON.stringify(buildSourceExportDataset({player:{},scores:[{id:3,level_index:3,score:1000000}],scoreOverrides:{"3:3":{score:1009000}}},[],{}).scores.map(r=>[r.score,r.manual===true]))');
 assert.deepEqual(JSON.parse(file),[[1009000,true]]);
}
