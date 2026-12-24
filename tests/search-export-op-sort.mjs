import assert from 'node:assert/strict';
import fs from 'node:fs';
import {frontend,pageScripts} from './frontend-vm.mjs';
import worker from '../worker/index.js';
import {localDB} from '../scripts/local-db.mjs';

// 1. Unified music search relevance ranking (scoreMusicSearch104 / rankMusicSearch104 / sortRowsWithSearch104)
{
 const {context,run}=frontend(['search104.js'],{
  before:'const aliasIndex=new Map([[2703,["aic","爱c"]],[9999,["air","空气"]]]),pinyinData={8888:["air","airen"]};const searchIndex=new Map();'
 });
 context.catalogSongs=[
  {id:101,title:'STAIRWAY TO GENERATION',artist:'Someone',note_designer:'A',constant:14.8,rating:16.9},
  {id:102,title:'BlazinG AIR',artist:'Someone',note_designer:'B',constant:14.2,rating:16.4},
  {id:317,title:'Air',artist:'SHIKI',note_designer:'C',constant:13.8,rating:15.5},
  {id:8888,title:'爱人',artist:'TestArtist',note_designer:'D',constant:15.0,rating:17.2},
  {id:9999,title:'Unrelated Song',artist:'air master',note_designer:'air charter',constant:15.2,rating:17.4},
  {id:2135,title:'IMPACT',artist:'USA-S',note_designer:'E',constant:14.5,rating:16.2},
  {id:2136,title:'IMPACTFUL WORLD',artist:'USA-S',note_designer:'F',constant:15.1,rating:17.1},
  {id:2703,title:'Ai C',artist:'Feryquitous',note_designer:'G',constant:14.7,rating:16.7},
  {id:2704,title:'Aiai Club',artist:'Other',note_designer:'H',constant:14.9,rating:16.8},
  {id:2705,title:'Rainy Cloud',artist:'Ai Composer',note_designer:'Cat',constant:14.9,rating:16.9},
 ];
 // IMPACT -> #2135 first
 assert.equal(run("rankMusicSearch104(catalogSongs,'IMPACT')[0].id"),2135,'IMPACT exact title ranks #1');
 // Ai C & aic -> #2703 first
 assert.equal(run("rankMusicSearch104(catalogSongs,'Ai C')[0].id"),2703,'Ai C exact title ranks #1');
 assert.equal(run("rankMusicSearch104(catalogSongs,'aic')[0].id"),2703,'aic exact title ranks #1');
 // air -> #317 Air (tier 9) > #102 BlazinG AIR (tier 7 word boundary) > #101 STAIRWAY (tier 6 substring) > #9999 alias (tier 5) > #8888 pinyin (tier 4)
 const airIds=JSON.parse(run("JSON.stringify(rankMusicSearch104(catalogSongs,'air').map(s=>s.id))"));
 assert.deepEqual(airIds,[317,102,101,9999,8888],'air relevance ladder: exact > word-boundary > substring > alias > pinyin');
 // Scoped artist:/designer: prefix strictly filters by role
 assert.deepEqual(JSON.parse(run("JSON.stringify(rankMusicSearch104(catalogSongs,'曲师:SHIKI').map(s=>s.id))")),[317],'scoped artist filter');
 assert.deepEqual(JSON.parse(run("JSON.stringify(rankMusicSearch104(catalogSongs,'谱师:air charter').map(s=>s.id))")),[9999],'scoped designer filter');
 // Numeric ID exact match is tier 10
 assert.equal(run("scoreMusicSearch104({id:2703,title:'Ai C'},'2703').tier"),10);
 // Records sort cooperation: tier desc first, within same tier respects user sort (rating desc)
 context.airRows=[
  {id:317,level_index:2,title:'Air',artist:'SHIKI',constant:11.0,rating:13.0,score:1007500},
  {id:317,level_index:3,title:'Air',artist:'SHIKI',constant:13.8,rating:15.8,score:1008500},
  {id:101,level_index:3,title:'STAIRWAY TO GENERATION',artist:'X',constant:14.8,rating:16.9,score:1009500},
  {id:102,level_index:3,title:'BlazinG AIR',artist:'Y',constant:14.2,rating:16.4,score:1009000},
 ];
 const sortedIds=JSON.parse(run("JSON.stringify(sortRowsWithSearch104(airRows.slice(),'air',(a,b)=>compareScoreRows(a,b,'rating','desc')).map(r=>r.id+':'+r.level_index))"));
 assert.deepEqual(sortedIds,['317:3','317:2','102:3','101:3'],'within same tier, user sort order is preserved');
}

// 2. op_value sort in compareScoreRows (unplayed & WE stay last in both directions; ties break by constant desc)
{
 const {context,run}=frontend([]);
 context.opFixture=[
  {id:1,level_index:3,level:'14',constant:14.0,played:true,score:1007500,op:82.5,maxOp:85.0},
  {id:2,level_index:3,level:'15',constant:15.0,played:true,score:1000000,op:82.5,maxOp:90.0},
  {id:3,level_index:3,level:'14+',constant:14.6,played:true,score:1009500,op:86.75,maxOp:88.0},
  {id:4,level_index:3,level:'15+',constant:15.5,played:false,score:null,op:0,maxOp:92.5},
  {id:5,level_index:5,level:'狂☆4',constant:null,played:true,score:1009000,op:null,maxOp:null},
 ];
 assert.equal(run("opFixture.slice().sort((a,b)=>compareScoreRows(a,b,'op_value','desc')).map(r=>r.id).join(',')"),'3,2,1,4,5','op_value desc: highest OP first, tie by constant desc, unplayed & WE last');
 assert.equal(run("opFixture.slice().sort((a,b)=>compareScoreRows(a,b,'op_value','asc')).map(r=>r.id).join(',')"),'2,1,3,4,5','op_value asc: lowest OP first, tie by constant desc, unplayed & WE still last');
}

// 3. Lossless export -> re-import round-trip (JSON & CSV, incl. AJC, FULL CHAIN, WE kanji/star, special chars)
{
 const {context,run}=frontend(['csv-import.js','json-import.js','source-export.js'],{
  before:pageScripts(['score-domain.js'])+'globalThis.window=globalThis;'
 });
 context.sampleCatalog={
  songs:[
   {id:2135,title:'IMPACT',artist:'USA-S',difficulties:[{difficulty:3,level:'14+',level_value:14.5}]},
   {id:2703,title:'Ai C, "Remix" =Test',artist:'Feryquitous',difficulties:[{difficulty:3,level:'14+',level_value:14.7},{difficulty:4,level:'15',level_value:15.1}]},
  ],
  worldsEndSongs:[
   {id:8196,title:'Gate of Fate',difficulties:[{difficulty:5,level:'改☆3',kanji:'改',star:3}]}
  ]
 };
 context.samplePayload={
  provider:'lxns',
  player:{name:'RoundTrip_Player',rating:17.17,level:69,reborn_count:6,friend_code:'1234567890123'},
  scores:[
   {id:2135,level_index:3,score:1010000,full_combo:'alljusticecritical',full_chain:'fullchain'},
   {id:2703,level_index:3,score:1009123,full_combo:'alljustice',full_chain:'fullchain2'},
   {id:2703,level_index:4,score:1006500,full_combo:'fullcombo',full_chain:null},
   {id:8196,level_index:5,score:1008888,full_combo:'alljustice',full_chain:null,song_name:'Gate of Fate',level:'改☆3',kanji:'改',star:3}
  ]
 };
 const dataset=run("buildSourceExportDataset(samplePayload,[sampleCatalog],{provider:'lxns',label:'落雪查分器'})");
 assert.equal(dataset.schemaVersion,1);
 assert.equal(dataset.scores.length,4);
 assert.equal(dataset.scores[3].kanji,'改');
 assert.equal(dataset.scores[3].star,3);
 assert.equal(dataset.scores[3].constant,null);

 // JSON round-trip
 context.jsonText=run('serializeSourceExportJSON(buildSourceExportDataset(samplePayload,[sampleCatalog],{provider:"lxns"}))');
 const jsonOut=JSON.parse(run('JSON.stringify(normalizeScoreJSON(readScoreJSON(jsonText)))'));
 assert.equal(jsonOut.player.name,'RoundTrip_Player');
 assert.equal(jsonOut.scores.length,4);
 assert.deepEqual(
  jsonOut.scores.map(s=>[s.id,s.level_index,s.score,s.full_combo,s.full_chain,s.kanji||null,s.star??null]),
  [
   [2135,3,1010000,'alljusticecritical','fullchain',null,null],
   [2703,3,1009123,'alljustice','fullchain2',null,null],
   [2703,4,1006500,'fullcombo',null,null,null],
   [8196,5,1008888,'alljustice',null,'改',3]
  ],
  'JSON export -> readScoreJSON/normalizeScoreJSON is 100% lossless'
 );

 // CSV round-trip (must NOT be misclassified as CHUNILIB CSV)
 context.csvText=run('serializeSourceExportCSV(buildSourceExportDataset(samplePayload,[sampleCatalog],{provider:"lxns"}))');
 assert.equal(run('csvText.split(/\\n/)[0]'),'id,song_name,level,level_index,score,rating,over_power,clear,full_combo,full_chain,rank,upload_time,play_time');
 assert.equal(run('isChunilibCSV(readFileScoreCSV(csvText))'),false,'DeepChuni exported CSV must route to parseIdScoreCSV, not CHUNILIB');
 const csvOut=JSON.parse(run('JSON.stringify(parseIdScoreCSV(readFileScoreCSV(csvText)))'));
 assert.equal(csvOut.scores.length,4);
 assert.deepEqual(
  csvOut.scores.map(s=>[s.id,s.level_index,s.score,s.full_combo,s.full_chain,s.kanji||null,s.star??null]),
  [
   [2135,3,1010000,'alljusticecritical','fullchain',null,null],
   [2703,3,1009123,'alljustice','fullchain2',null,null],
   [2703,4,1006500,'fullcombo',null,null,null],
   [8196,5,1008888,'alljustice',null,'改',3]
  ],
  'CSV export -> parseIdScoreCSV is 100% lossless'
 );
}

// 4. Song leaderboard allows CSV / JSON alongside main source (even when bestAcrossSources=false), overall still blocks them
{
 const DB=localDB(),env={DB,DATA_KEY:'83'.repeat(32)};
 const base='https://lb-file-import.test';
 let cookie='';
 const call=async(url,method='GET',data,status=200)=>{
  const jobs=[];
  const r=await worker.fetch(new Request(base+url,{method,headers:{Origin:base,Cookie:cookie,'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)}),env,{waitUntil:p=>jobs.push(p)});
  const out=await r.json();
  await Promise.all(jobs);
  assert.equal(r.status,status,JSON.stringify(out));
  if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];
  return out;
 };
 try{
  const {user}=await call('/api/auth/register','POST',{username:'lb_file_user',password:'lb-file-pass-123'},201);
  const now=Date.now();
  const lxnsPay={player:{name:'LxnsMain',rating:16.5},scores:[{id:2652,level_index:3,score:1005000,full_combo:''}],meta:{version:24500}};
  await DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,summary_meta,synced_at) VALUES('s-lxns',?,'lxns','oauth','99887766','',?,'{}',?,?)")
   .bind(user.id,JSON.stringify(lxnsPay),JSON.stringify({player:lxnsPay.player,cnOp:100000,cnOpMax:120000,cnRating:16.5}),now-5000).run();
  await DB.prepare("INSERT INTO leaderboard_charts107(source_id,song_id,difficulty,score,lamp) VALUES('s-lxns',2652,3,1005000,'')").run();
  await DB.prepare("INSERT INTO leaderboard_indexed107(source_id,synced_at) VALUES('s-lxns',?)").bind(now-5000).run();
  // Import a CSV via /api/import/csv (not active source after resetting active_source_id to s-lxns)
  const imported=await call('/api/import/csv','POST',{name:'CsvHigh',scores:[{id:2652,level_index:3,score:1009500,full_combo:'alljustice'}]});
  assert.ok(imported.sourceId,'CSV import returned sourceId');
  // Keep s-lxns as active source, and keep bestAcrossSources=false
  await DB.prepare("UPDATE users SET active_source_id='s-lxns' WHERE id=?").bind(user.id).run();
  // Clear cached snapshots
  await DB.prepare("DELETE FROM leaderboard_snapshots108 WHERE cache_key LIKE 'lb:%'").run();
  // Song board must pick the higher CSV score even with bestAcrossSources=false!
  const songBoard=await call('/api/leaderboard?type=song&songId=2652&difficulty=3');
  assert.equal(songBoard.rows.length,1);
  assert.equal(songBoard.rows[0].sourceOrigin,'csv');
  assert.equal(songBoard.rows[0].score,1009500);
  // Overall OP board must stay on lxns (never csv)
  const opBoard=await call('/api/leaderboard?type=op');
  assert.equal(opBoard.rows.length,1);
  assert.equal(opBoard.rows[0].sourceOrigin,'lxns');
 }finally{DB.close();}
}

// 5. Character song audit integrity check (incl. G.O.D／魔縁 -> Gate of Doom & zero dirty bios)
{
 const stories=JSON.parse(fs.readFileSync('src/chunithm-stories139.json','utf8'));
 const byKey=new Map(stories.index.characters.map(c=>[c.key,c]));
 const byStory=new Map(stories.index.stories.map(s=>[s.id,s]));
 assert.equal(byKey.get('chunithm/cs24')?.song,'Gate of Doom','G.O.D／魔縁 must link to Gate of Doom');
 assert.equal(byKey.get('chunithm/c24')?.song,'Gate of Fate','Original G.O.D keeps Gate of Fate');
 assert.equal(byKey.get('chunithm/c17')?.song,'After the rain');
 assert.equal(byKey.get('chunithm/ca8')?.song,'ドライヴ・オン・ザ・レインボー');
 assert.equal(byKey.get('chunithm/cs36')?.song,'macrocosmos');
 assert.equal(byKey.get('chunithm/p31')?.song,'Dark Diver');
 assert.equal(byKey.get('chunithm/p41')?.song,'Blessed Rain');
 assert.equal(byKey.get('chunithm-luminous/l_1_5')?.song,'ZegalltA');
 assert.equal(byKey.get('chunithm-luminous/l_ex_2')?.song,'Overhea[r]t');
 assert.equal(byKey.get('chunithm-luminous/l_ascension_1')?.song,'Forsaken Tale');
 assert.equal(byKey.get('chunithm-x-verse/v_1_17')?.song,'Warp Speed');
 assert.equal(byKey.get('chunithm-x-verse/v_1_41')?.song,'月葬');
 assert.equal(byKey.get('chunithm-mate/m_11')?.song,'Prismatic Theory');
 assert.equal(byKey.get('irodori-midori/i1')?.song,'ハート・ビート');
 assert.equal(byKey.get('irodori-midori/i85')?.song,'どこにもいかない');
 assert.equal(byKey.get('cardmaker/card20')?.song,'');
 assert.equal(byKey.get('cardmaker/card20')?.storyId,'metaverse/Revive-the-Metaverse/meme');
 assert.equal(byStory.get('metaverse/Liberate-the-Metaverse/wiseman')?.song,'macrocosmos');
 assert.equal(stories.shards['metaverse-core'].stories['metaverse/Liberate-the-Metaverse/wiseman'].song,'macrocosmos');
 // No story or character song may contain placeholder/bio text or version names
 for(const c of stories.index.characters){
  assert.ok(!/^CHUNITHM\b|有参与剧情|—（/.test(c.song||''),`dirty char song on ${c.key}: ${c.song}`);
 }
 for(const s of stories.index.stories){
  assert.ok(!/^CHUNITHM\b|有参与剧情|—（/.test(s.song||''),`dirty story song on ${s.id}: ${s.song}`);
 }
}

console.log('PASS search-export-op-sort-and-stories: ranking, op_value sort, JSON/CSV round-trip, song LB csv/json, character songs.');
