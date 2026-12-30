import assert from 'node:assert/strict';
import {frontend,pageScripts} from './frontend-vm.mjs';

const sampleCatalog={
 songs:[
  {id:2135,title:'IMPACT',artist:'USA-S',difficulties:[{difficulty:3,level:'14+',level_value:14.5}]},
  {id:2703,title:'Ai C, "Remix" =Test',artist:'Feryquitous',difficulties:[{difficulty:3,level:'14+',level_value:14.7},{difficulty:4,level:'15',level_value:15.1}]},
  {id:2652,title:'Tojita Sekai',artist:'Test',difficulties:[{difficulty:3,level:'14',level_value:14.0}]},
  {id:317,title:'Air',artist:'SHIKI',difficulties:[{difficulty:3,level:'13+',level_value:13.8}]}
 ],
 worldsEndSongs:[
  {id:8196,title:'Gate of Fate',difficulties:[{difficulty:5,level:'改☆3',kanji:'改',star:3}]}
 ]
};

// 1. Multi-source best merge semantics, parity with mergeMultiSourceScores, overrides, metadata & JSON/CSV round-trip
{
 const {context,run}=frontend(['merge-domain.js','csv-import.js','json-import.js','source-export.js'],{
  before:pageScripts(['score-domain.js'])+'globalThis.window=globalThis;function sourceProviderLabel(s){const m={lxns:"落雪",fish:"水鱼",json:"JSON 导入",csv:"CSV 导入"};return m[s?.provider]||s?.provider||"数据源";}'
 });
 context.sampleCatalog=sampleCatalog;
 context.sourceItems=[
  {
   id:'src-lxns',
   provider:'lxns',
   label:'落雪',
   sourceTag:'cn_arcade',
   friendCode:'1000100010001',
   payload:{
    sourceId:'src-lxns',
    provider:'lxns',
    player:{name:'Merged Player',rating:17.25,level:70,reborn_count:5,friend_code:'1000100010001'},
    scores:[
     // Higher score on secondary, but primary has fullcombo + fullchain2
     {id:2135,level_index:3,score:1008500,full_combo:'fullcombo',full_chain:'fullchain2'},
     // Exact score tie: primary row preferred, secondary contributes fullchain2 & AJ
     {id:2703,level_index:3,score:1009200,full_combo:'fullcombo',full_chain:null,song_name:'Primary Tie Name'},
     // Overridden upwards via preferences._scoreOverrides
     {id:2703,level_index:4,score:1004000,full_combo:null,full_chain:null},
     // Deleted via override in primary, but still present in secondary -> secondary survives
     {id:317,level_index:3,score:1009999,full_combo:'alljustice',full_chain:'fullchain'},
     // WE chart: primary has kanji/star, secondary has higher score without kanji/star
     {id:8196,level_index:5,score:1007500,full_combo:'fullcombo',full_chain:null,song_name:'Gate of Fate',level:'改☆3',kanji:'改',star:3}
    ],
    preferences:{
     _scoreOverrides:{
      '2703:4':{score:1009600,full_combo:'alljustice',full_chain:'fullchain2'},
      '317:3':{deleted:true}
     }
    }
   }
  },
  {
   id:'src-fish',
   provider:'fish',
   label:'水鱼',
   sourceTag:'cn_arcade',
   friendCode:'2000200020002',
   payload:{
    sourceId:'src-fish',
    provider:'fish',
    player:{name:'FishAlias',rating:16.9},
    scores:[
     // Higher score, no FC, better FULL CHAIN (platinum > gold)
     {id:2135,level_index:3,score:1009300,full_combo:null,full_chain:'fullchain'},
     // Tie score with primary, better FC (AJ > FC) + fullchain2
     {id:2703,level_index:3,score:1009200,full_combo:'alljustice',full_chain:'fullchain2',song_name:'Secondary Tie Name'},
     // Lower than primary's overridden 1009600
     {id:2703,level_index:4,score:1008100,full_combo:'fullcombo',full_chain:null},
     // Survives primary's override deletion
     {id:317,level_index:3,score:1006500,full_combo:'fullcombo',full_chain:null},
     // WE chart with higher score & AJ, no kanji/star
     {id:8196,level_index:5,score:1008888,full_combo:'alljustice',full_chain:null},
     // Unlisted WE chart only in secondary with kanji/star
     {id:8999,level_index:5,score:1007000,full_combo:'fullcombo',full_chain:null,song_name:'Custom WE',level:'狂☆4',kanji:'狂',star:4}
    ],
    // Top-level scoreOverrides (shape returned by GET /api/sources/:id)
    scoreOverrides:{
     '317:3':{score:1007777,full_combo:'fullcombo',full_chain:null}
    }
   }
  },
  {
   id:'src-json',
   provider:'json',
   label:'JSON 导入',
   sourceTag:'hand',
   payload:{
    sourceId:'src-json',
    provider:'json',
    jsonCatalog:'jp',
    player:{name:'JpBackup'},
    scores:[
     // 1010000 forces AJC even if full_combo omitted, plus rainbow full chain
     {id:2652,level_index:3,score:1010000,full_combo:null,full_chain:'fullchainrainbow'},
     // Higher WE score for #8999 without kanji/star -> must inherit kanji/star from src-fish
     {id:8999,level_index:5,score:1009100,full_combo:'alljustice',full_chain:null}
    ]
   }
  }
 ];

 const dataset=JSON.parse(run("JSON.stringify(buildMergedSourceExportDataset(sourceItems,[sampleCatalog],{exportedAt:'2026-12-23T08:00:00.000Z'}))"));

 // Metadata & filename checks
 assert.equal(dataset.schemaVersion,1);
 assert.equal(dataset.generator,'DeepChuni');
 assert.equal(dataset.source.provider,'merged-best');
 assert.equal(dataset.source.strategy,'best');
 assert.equal(dataset.source.sourceCount,3);
 assert.equal(dataset.source.region,'mixed');
 assert.ok(dataset.source.label.includes('3 个数据源'),dataset.source.label);
 assert.equal(dataset.source.sources.length,3);
 assert.deepEqual(dataset.source.sources.map(s=>s.id),['src-lxns','src-fish','src-json']);
 assert.equal(dataset.player.name,'Merged Player');

 const jsonName=run("formatSourceExportFilename('merged-best','Merged Player','json',new Date('2026-12-23T08:00:00Z'))");
 const csvName=run("formatSourceExportFilename('merged-best','Merged Player','csv',new Date('2026-12-23T08:00:00Z'))");
 assert.equal(jsonName,'deepchuni-merged-best-Merged_Player-2026-12-23.json');
 assert.equal(csvName,'deepchuni-merged-best-Merged_Player-2026-12-23.csv');

 // Exact merged results
 const byKey=new Map(dataset.scores.map(r=>[r.id+':'+r.level_index,r]));
 assert.equal(dataset.scores.length,7);
 assert.deepEqual(
  [byKey.get('2135:3').score,byKey.get('2135:3').full_combo,byKey.get('2135:3').full_chain],
  [1009300,'fullcombo','fullchain'],
  '2135:3 takes score+platinum chain from secondary and keeps FC from primary'
 );
 assert.deepEqual(
  [byKey.get('2703:3').score,byKey.get('2703:3').full_combo,byKey.get('2703:3').full_chain],
  [1009200,'alljustice','fullchain2'],
  '2703:3 merges AJ and gold chain on tie'
 );
 assert.deepEqual(
  [byKey.get('2703:4').score,byKey.get('2703:4').full_combo,byKey.get('2703:4').full_chain],
  [1009600,'alljustice','fullchain2'],
  '2703:4 respects primary preferences._scoreOverrides before merge'
 );
 assert.deepEqual(
  [byKey.get('317:3').score,byKey.get('317:3').full_combo],
  [1007777,'fullcombo'],
  '317:3 honors primary deletion override and secondary top-level scoreOverrides'
 );
 assert.deepEqual(
  [byKey.get('2652:3').score,byKey.get('2652:3').full_combo,byKey.get('2652:3').full_chain],
  [1010000,'alljusticecritical','fullchainrainbow'],
  '2652:3 forces AJC at 1010000 and preserves rainbow full chain'
 );
 assert.deepEqual(
  [byKey.get('8196:5').score,byKey.get('8196:5').full_combo,byKey.get('8196:5').kanji,byKey.get('8196:5').star,byKey.get('8196:5').constant],
  [1008888,'alljustice','改',3,null],
  '8196:5 WE chart merges higher score/AJ and preserves kanji/star'
 );
 assert.deepEqual(
  [byKey.get('8999:5').score,byKey.get('8999:5').full_combo,byKey.get('8999:5').song_name,byKey.get('8999:5').kanji,byKey.get('8999:5').star],
  [1009100,'alljustice','Custom WE','狂',4],
  '8999:5 unlisted WE chart preserves song_name/kanji/star from non-winning source'
 );

 // Parity comparison against direct mergeMultiSourceScores(..., 'best')
 const directMerged=JSON.parse(run(`(()=>{
  const entries=sourceItems.map(it=>({
   sourceId:it.id,
   sourceName:it.label,
   sourceTag:it.sourceTag,
   scores:applyScoreOverrides(it.payload.scores,extractSourceOverrides(it.payload)||{})
  }));
  return JSON.stringify(
   mergeMultiSourceScores(entries[0],entries.slice(1),'best')
    .sort((a,b)=>(a.id-b.id)||(a.level_index-b.level_index))
    .map(r=>[r.id,r.level_index,r.score,r.full_combo||null,r.full_chain||null])
  );
 })()`));
 const exportedTuples=dataset.scores.map(r=>[r.id,r.level_index,r.score,r.full_combo||null,r.full_chain||null]);
 assert.deepEqual(exportedTuples,directMerged,'exported merged scores match mergeMultiSourceScores(primary, secondaries, "best") 1:1');

 // Tie-breaking parity check (primary row fields win on equal score when song not in catalog)
 const tieDataset=JSON.parse(run(`JSON.stringify(buildMergedSourceExportDataset([
  {id:'p',provider:'lxns',payload:{player:{name:'TieUser'},scores:[{id:7777,level_index:3,score:1008000,song_name:'PrimaryTitle',level:'14'}]}},
  {id:'s',provider:'fish',payload:{player:{name:'TieUser'},scores:[{id:7777,level_index:3,score:1008000,song_name:'SecondaryTitle',level:'14+',full_combo:'fullcombo'}]}}
 ],[]))`));
 assert.equal(tieDataset.scores[0].song_name,'PrimaryTitle','tie keeps primary source row metadata');
 assert.equal(tieDataset.scores[0].full_combo,'fullcombo','tie still merges better combo lamp from secondary');

 // JSON lossless round-trip
 context.mergedDataset=dataset;
 context.jsonText=run('serializeSourceExportJSON(mergedDataset)');
 const jsonRoundTrip=JSON.parse(run('JSON.stringify(normalizeScoreJSON(readScoreJSON(jsonText)))'));
 assert.equal(jsonRoundTrip.player.name,'Merged Player');
 assert.deepEqual(
  jsonRoundTrip.scores.map(s=>[s.id,s.level_index,s.score,s.full_combo,s.full_chain,s.kanji||null,s.star??null]),
  dataset.scores.map(s=>[s.id,s.level_index,s.score,s.full_combo,s.full_chain,s.kanji||null,s.star??null]),
  'merged JSON export -> readScoreJSON/normalizeScoreJSON is 100% lossless'
 );

 // CSV lossless round-trip
 context.csvText=run('serializeSourceExportCSV(mergedDataset)');
 assert.equal(run('csvText.split(/\\n/)[0]'),'id,song_name,level,level_index,score,rating,over_power,clear,full_combo,full_chain,rank,upload_time,play_time,manual','corrected scores are marked');
 assert.equal(run('isChunilibCSV(readFileScoreCSV(csvText))'),false,'merged CSV export must NOT be misclassified as CHUNILIB CSV');
 const csvRoundTrip=JSON.parse(run('JSON.stringify(parseIdScoreCSV(readFileScoreCSV(csvText)))'));
 assert.deepEqual(
  csvRoundTrip.scores.map(s=>[s.id,s.level_index,s.score,s.full_combo,s.full_chain,s.kanji||null,s.star??null]),
  dataset.scores.map(s=>[s.id,s.level_index,s.score,s.full_combo,s.full_chain,s.kanji||null,s.star??null]),
  'merged CSV export -> parseIdScoreCSV is 100% lossless (incl. fullchainrainbow & WE kanji/star)'
 );
}

// 2. runMergedCloudExport: active source reused without HTTP call, non-switching, fail-closed on any source failure
{
 const {context,run}=frontend(['merge-domain.js','source-export.js'],{
  before:pageScripts(['score-domain.js'])+`
   globalThis.window=globalThis;
   globalThis.setTimeout=()=>{};
   globalThis.siteUser={id:'u1',display_name:'SiteUser'};
   globalThis.toasts=[];
   globalThis.toast=m=>toasts.push(String(m));
   globalThis.downloads=[];
   globalThis.URL={
    createObjectURL:blob=>{globalThis._lastBlob=blob;return 'blob:mock';},
    revokeObjectURL:()=>{}
   };
   globalThis.Blob=class MockBlob{constructor(parts,opts){this.text=parts.join('');this.type=opts?.type||'';}};
   globalThis.document={
    body:{appendChild:()=>{},append:()=>{}},
    createElement:tag=>({tag,href:'',download:'',click(){globalThis.downloads.push({filename:this.download,text:globalThis._lastBlob?.text||'',type:globalThis._lastBlob?.type||''});},remove(){}})
   };
   globalThis.sourceProviderLabel=s=>s.provider==='lxns'?'落雪':s.provider==='fish'?'水鱼':'数据源';
   globalThis.cloudSources=[
    {id:'s-active',provider:'lxns',displayName:'ActivePlayer'},
    {id:'s-other',provider:'fish',displayName:'OtherPlayer'},
    {id:'s-third',provider:'json',displayName:'ThirdBackup'}
   ];
   globalThis.apiCalls=[];
   globalThis.failSourceId=null;
   globalThis.invalidSourceId=null;
   globalThis.constantVersion=24527;globalThis.libraryRegion='cn';
   globalThis.api=async url=>{
    globalThis.apiCalls.push(url);
    if(globalThis.failSourceId&&url.includes(globalThis.failSourceId))throw Error('上游超时 502');
    if(globalThis.invalidSourceId&&url.includes(globalThis.invalidSourceId))return {sourceId:globalThis.invalidSourceId,player:{name:'Broken'}};
    if(url.includes('s-other'))return {sourceId:'s-other',provider:'fish',player:{name:'OtherPlayer'},scores:[{id:2135,level_index:3,score:1009500,full_combo:null,full_chain:'fullchain'}]};
    if(url.includes('s-third'))return {sourceId:'s-third',provider:'json',player:{name:'ThirdBackup'},scores:[{id:2652,level_index:3,score:1010000,full_combo:null}]};
    throw Error('unexpected url: '+url);
   };
  `
 });
 // Assign lexical `current` declared by app.js
 run(`current={sourceId:'s-active',provider:'lxns',player:{name:'ActivePlayer'},scores:[{id:2135,level_index:3,score:1007500,full_combo:'fullcombo'}]};`);

 // Create mock menu/toggle/buttons
 const makeMenu=()=>run(`(()=>{
  const toggle={textContent:'导出总体成绩 ▾'};
  const b1={disabled:false},b2={disabled:false};
  const menu={open:true,dataset:{},querySelector:s=>s==='.source-export-toggle'?toggle:null,querySelectorAll:()=>[b1,b2]};
  b1.closest=()=>menu;b2.closest=()=>menu;
  return {menu,toggle,b1,b2};
 })()`);

 // 2a. Happy path: active source NOT requested via api(), non-active sources fetched, active source unchanged
 context.ui1=makeMenu();
 const okRes=await run(`window.__dcExportMergedCloudScores('json',ui1.b1)`);
 assert.ok(okRes,'merged export succeeded: '+JSON.stringify(context.toasts));
 assert.equal(run('current.sourceId'),'s-active','active source must remain unchanged');
 assert.deepEqual(
  Array.from(context.apiCalls).sort(),
  ['/api/sources/s-other','/api/sources/s-third'],
  'active source reused from current without HTTP call; only non-active sources fetched'
 );
 assert.equal(context.downloads.length,1);
 assert.ok(/^deepchuni-merged-best-ActivePlayer-\d{4}-\d{2}-\d{2}\.json$/.test(context.downloads[0].filename),context.downloads[0].filename);
 const parsedDl=JSON.parse(context.downloads[0].text);
 assert.equal(parsedDl.source.sourceCount,3);
 assert.equal(parsedDl.scores.length,2);
 assert.equal(parsedDl.scores[0].score,1009500);
 assert.equal(parsedDl.scores[0].full_combo,'fullcombo');
 assert.equal(parsedDl.scores[0].full_chain,'fullchain');
 assert.equal(parsedDl.scores[1].full_combo,'alljusticecritical');
 assert.equal(context.ui1.menu.open,false,'menu closes on success');
 assert.equal(context.ui1.b1.disabled,false,'buttons re-enabled after export');
 assert.equal(context.ui1.toggle.textContent,'导出总体成绩 ▾','toggle label restored');

 // 2b. Failure path: one source throws -> abort with explicit error, ZERO downloads, UI restored
 context.apiCalls=[];
 context.downloads=[];
 context.toasts=[];
 context.failSourceId='s-third';
 context.ui2=makeMenu();
 const failRes=await run(`window.__dcExportMergedCloudScores('json',ui2.b1)`);
 assert.equal(failRes,null,'returns null on failure');
 assert.equal(context.downloads.length,0,'must NOT trigger any download when a source fails');
 assert.equal(run('current.sourceId'),'s-active','active source unchanged after failure');
 assert.ok(context.toasts.some(t=>t.includes('导出失败')&&t.includes('ThirdBackup')&&t.includes('已中止导出')),'toasts explicit failure naming failed source: '+JSON.stringify(context.toasts));
 assert.equal(context.ui2.b1.disabled,false,'buttons re-enabled after failure');
 assert.equal(context.ui2.toggle.textContent,'导出总体成绩 ▾','toggle label restored after failure');

 // 2c. Invalid payload path: source returns object without scores array -> abort with zero downloads
 context.failSourceId=null;
 context.invalidSourceId='s-other';
 context.downloads=[];
 context.toasts=[];
 context.ui3=makeMenu();
 const badRes=await run(`window.__dcExportMergedCloudScores('csv',ui3.b2)`);
 assert.equal(badRes,null);
 assert.equal(context.downloads.length,0,'must NOT export incomplete data on invalid payload');
 assert.ok(context.toasts.some(t=>t.includes('导出失败')&&t.includes('OtherPlayer')&&t.includes('已中止导出')),'toasts invalid payload error: '+JSON.stringify(context.toasts));
 assert.equal(context.ui3.b2.disabled,false);
 assert.equal(context.ui3.toggle.textContent,'导出总体成绩 ▾');
}

console.log('PASS merged-source-export: merge semantics, mergeMultiSourceScores parity, overrides, JSON/CSV round-trip, non-switching & fail-closed.');
