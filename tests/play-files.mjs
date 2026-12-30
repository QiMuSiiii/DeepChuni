import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const sources=await Promise.all(['domain','csv-import','json-import','play-files'].map(name=>
 readFile(new URL('../src/'+name+'.js',import.meta.url),'utf8')
));
const now=Date.UTC(2026,11,30);
const {playExportShape,playExportCard,playHistoryFromExport,playHistoryFromCSV,readScoreCSV,readScoreJSON,normalizeScoreJSON}=
 new Function('Date',sources.join('\n')+'\nreturn {playExportShape,playExportCard,playHistoryFromExport,playHistoryFromCSV,readScoreCSV,readScoreJSON,normalizeScoreJSON}')(
  class extends Date{static now(){return now;}}
 );

function checkHistory(history,rows){
 const {plays,marks,stats}=history;
 assert.equal(stats.rows,rows);
 assert.equal(rows,stats.plays+stats.marks+stats.merged+stats.dropped.time+stats.dropped.chart+stats.dropped.score);
 for(const [columns,n] of [[plays,stats.plays],[marks,stats.marks]]){
  for(const values of Object.values(columns))assert.equal(values.length,n);
  for(let i=0;i<n;i++){
   assert.ok(Number.isSafeInteger(columns.t[i]));
   if(i)assert.ok(columns.t[i]>=columns.t[i-1]);
  }
 }
 return history;
}

function fromJSON(input,format){
 const before=structuredClone(input);
 const shape=playExportShape(input);
 assert.equal(shape.format,format);
 assert.equal(shape.server,format==='chusan'?null:format);
 const history=checkHistory(playHistoryFromExport(shape),shape.data.userPlaylogList.length);
 assert.equal(history.format,format);
 assert.equal(history.server,shape.server);
 assert.equal(history.zone,'fixed');
 assert.deepEqual(history.names,{});
 assert.deepEqual(history.marks,{t:[],id:[],lv:[],sc:[],fc:[],ch:[]});
 assert.deepEqual(input,before);
 assert.doesNotMatch(JSON.stringify({shape,history}),/accessCode|aimeCard|00112233445566778899|765430123|fake-card/);
 return {shape,history};
}

const card='00112233445566778899';
const rin={
 gameId:'SDHD',userData:{accessCode:card,userName:'Test A',playCount:7,lastPlayDate:'2025-12-17T00:16:15'},
 userMusicDetailList:[{musicId:'45',level:3,scoreMax:1001000,playCount:'6'},{musicId:2,level:'5',playCount:1},
  {musicId:1,level:3,playCount:'0'},{musicId:1,level:2,playCount:1.5},{musicId:3,level:6,playCount:9},null],
 userPlaylogList:[
  {musicId:45,level:'3',score:'1001000',userPlayDate:'2024-11-03T15:39:31',playDate:'2024-11-03T00:00:00',isFullCombo:true,fullChainKind:'2'},
  {musicId:'45',level:3,score:1001000,userPlayDate:'2024-11-03T15:39:01',isAllJustice:'true',fullChainKind:1,isClear:1,track:'20',isNewRecord:'1'},
  {musicId:2,level:5,score:999999,userPlayDate:'2024-11-03T15:38:01',isAllJustice:1,isClear:'0',track:21,isNewRecord:0},
  {musicId:45,level:3,score:1001000,userPlayDate:'2024-11-03T15:40:00',isFullCombo:'false',fullChainKind:3},
  {musicId:45,level:3,score:1001000,playDate:'2024-11-03T15:41:00',track:1},
  {musicId:45,level:3,score:1001000,playDate:'2024-11-03T00:00:00',sortNumber:1730616496},
  {musicId:45,level:3,score:1001000,sortNumber:1730616496}
 ],userCharacterList:[{characterId:3}],userItemList:[{itemId:5}]
};
assert.equal(playExportCard(rin),card);
for(const accessCode of [null,12345,card.slice(1),card+'0',' '+card,'x'+card.slice(1)]){
 assert.equal(playExportCard({userData:{accessCode}}),null);
}
const {history:rh,shape:rs}=fromJSON(rin,'rinnet');
assert.notEqual(rs.data.userData,rin.userData);
assert.equal(playExportCard(rs.data),null);
assert.equal(rh.lastPlay,Date.UTC(2025,11,16,15,16,15));
assert.deepEqual(rh.counts,{'45:3':6,'2:5':1});
assert.deepEqual(rh.plays,{
 t:[Date.UTC(2024,10,3,6,38,1),Date.UTC(2024,10,3,6,39,31),Date.UTC(2024,10,3,6,40),Date.UTC(2024,10,3,6,41)],
 id:[2,45,45,45],lv:[5,3,3,3],sc:[999999,1001000,1001000,1001000],
 fc:[1,2,0,0],ch:[0,2,3,0],cl:[1,2,0,0],tr:[0,20,0,1],nr:[0,1,0,0]
});
assert.deepEqual(rh.stats,{rows:7,plays:4,marks:0,merged:1,dropped:{time:2,chart:0,score:0}});
// The version of the game a play was made on: when each was first seen. 2.27 runs on the constants of LUMINOUS PLUS (2.25).
const onRom=(minute,romVersion)=>({musicId:45,level:3,score:1000000+minute,userPlayDate:`2025-01-02 10:${minute}:00`,romVersion});
assert.equal(rh.versions,undefined,'Nothing is said without them');
assert.deepEqual(fromJSON({userData:{},userPlaylogList:[onRom(31,'2.40.00'),onRom(10,'2.27.00'),onRom(35,'2.27.00'),onRom(20,'2.27.00'),onRom(40,'9.99.00'),onRom(41,'x'),onRom(42,240)]},'chusan').history.versions,
 [[Date.UTC(2025,0,2,1,10),22500],[Date.UTC(2025,0,2,1,31),24000]]);

const muUser={userName:'Test B',aimeCardId:765430123,aimeCard:{label:'fake-card'},lastPlayDate:'2025-12-20T04:36:33.0000000Z'};
const muRow={id:991,userId:92,user:muUser,musicId:65,level:2,score:1010000};
const mu={
 userData:muUser,userMusicDetailList:[{musicId:65,level:2,playCount:9,scoreMax:1010000,user:muUser}],
 userPlaylogList:[
  {...muRow,userPlayDate:'2025-12-20T00:25:25+09:00',isFirstPlay:true,isNewRecord:false,isClear:false,track:3},
  {...muRow,userPlayDate:'2025-12-20T00:25:27+09:00',isNewRecord:true,isClear:true,track:4},
  {...muRow,playDate:'2025-12-20T01:02:03.1234567Z'},
  {...muRow,userPlayDate:'2025-12-20T01:03:04Z',sortNumber:1},
  {...muRow,userPlayDate:'2025-12-20T01:04:05.0000000Z',sortNumber:String(Date.UTC(2025,11,19,16,4,6)/1000)},
  {...muRow,userPlayDate:'2025-12-19T17:15:00Z',sortNumber:Date.UTC(2025,11,19,17,15,3)/1000}
 ]
};
assert.equal(playExportCard(mu),null);
const {history:mh}=fromJSON(mu,'munet');
assert.deepEqual(mh.counts,{'65:2':9});
assert.equal(mh.lastPlay,Date.UTC(2025,11,19,19,36,33));
assert.deepEqual(mh.plays,{
 t:[Date.UTC(2025,11,19,15,25,25),Date.UTC(2025,11,19,16,2,3,123),Date.UTC(2025,11,19,16,3,4),
  Date.UTC(2025,11,19,16,4,5),Date.UTC(2025,11,19,17,15)],
 id:[65,65,65,65,65],lv:[2,2,2,2,2],sc:Array(5).fill(1010000),fc:[3,3,3,3,3],
 ch:[0,0,0,0,0],cl:[1,0,0,0,0],tr:[3,0,0,0,0],nr:[0,0,0,0,0]
});

const shiro={version:'1',format:'shironet.chunithm',schemaVersion:1,tables:{
 chuni_profile_data:[{userName:'Test C',playCount:26,lastPlayDate:'2026-12-12 03:20:00',playerRating:1605}],
 chuni_score_best:[{musicId:'73',level:'4',scoreMax:'1003000',playCount:'2',isAllJustice:1,isFullCombo:1,fullChain:'2',isSuccess:1}],
 chuni_score_playlog:[{musicId:'73',level:'4',track:'2',score:'1003000',userPlayDate:'2026-12-12 03:25:53',
  isClear:1,isNewRecord:1,isFullCombo:1,isAllJustice:0,fullChainKind:'2'}],
 chuni_item_character:[{characterId:6}],chuni_item_item:[{itemId:98,itemKind:3}]
}};
const {history:sh,shape:ss}=fromJSON(shiro,'shironet');
assert.deepEqual(sh.counts,{'73:4':2});
assert.equal(sh.lastPlay,Date.UTC(2026,11,11,18,25,53));
assert.deepEqual(sh.plays,{t:[sh.lastPlay],id:[73],lv:[4],sc:[1003000],fc:[1],ch:[1],cl:[2],tr:[2],nr:[1]});
assert.deepEqual(ss.data.userCharacterList,shiro.tables.chuni_item_character);
assert.deepEqual(ss.data.userItemList,shiro.tables.chuni_item_item);
const imported=normalizeScoreJSON(readScoreJSON(JSON.stringify(ss.data)),new Set(['73:4']));
assert.equal(imported.player.name,'Test C');
assert.deepEqual(imported.scores,[{id:73,level_index:4,score:1003000,full_combo:'alljustice',full_chain:'fullchain2',native_full_chain:2}]);
assert.deepEqual(imported.trophyIds,[98]);

for(const input of [null,[],{},{scores:[]},{userData:{userName:'Test'}}])assert.equal(playExportShape(input),null);
const empty=fromJSON({userMusicDetailList:[]},'chusan').history;
assert.equal(empty.lastPlay,null);
assert.equal(empty.stats.rows,0);
const profileOnly=fromJSON({userData:{accessCode:card,lastPlayDate:'2025-01-01T00:00:00'}},'rinnet').history;
assert.equal(profileOnly.lastPlay,Date.UTC(2024,11,31,15));
assert.equal(profileOnly.stats.rows,0);
const logs=Array.from({length:5001},(_,i)=>({musicId:7,level:3,score:0,
 userPlayDate:new Date(Date.UTC(2025,0,1)+i*60000).toISOString().slice(0,19)}));
assert.equal(fromJSON({userPlaylogList:logs},'chusan').history.stats.plays,5001);
const bad={musicId:1,level:0,score:0,playDate:'2024-02-29 03:01:01'};
const {history:bh}=fromJSON({userPlaylogList:[
 null,{...bad,level:''},{...bad,musicId:-1},{...bad,musicId:9007199254740992},{...bad,level:1.1},
 {...bad,score:true},{...bad,score:1010001},{...bad,score:null},{...bad,score:'1.5'},
 ...['2025-02-29 01:02:03','2024-02-30 01:02:03','2025-01-01 25:00:00','2025-01-01T24:00:00Z',
  '2015-01-01 08:59:59','2025-01-01T12:00:00+09:60','bad',new Date(now+86400001).toISOString().replace('Z','+00:00')]
  .map(userPlayDate=>({...bad,userPlayDate})),
 {...bad,userPlayDate:'2015-01-01 09:00:00'},bad,{...bad,userPlayDate:'2026-12-31T00:00:00+00:00'}
]},'chusan');
assert.deepEqual(bh.stats.dropped,{time:8,chart:5,score:4});
assert.deepEqual(bh.plays.t,[Date.UTC(2015,0,1),Date.UTC(2024,1,28,18,1,1),now+86400000]);

const csvHeader='id,song_name,level,level_index,score,rating,over_power,clear,full_combo,full_chain,rank,upload_time,play_time';
const title='Q'.repeat(170);
const csv=readScoreCSV([csvHeader,
 '23,"A,B",13,3,1002000,,,hard,fullcombo,fullchain2,ss,2025-05-28 02:31:04,2025-05-28 02:30:00',
 '23,,13,3,1002000,,,clear,alljustice,fullchain,ss,2025-05-28 02:31:04,2025-05-28 02:30:33',
 '23,,13,3,1002000,,,brave,alljustice,fullchain,ss,2025-05-28 02:32:04,2025-05-28 02:31:00',
 '23,,13,3,1002000,,,clear,alljustice,fullchain,ss,2025-05-28 02:33:04,2025-05-28 02:32:00',
 '8002,'+title+',WE,5,1010000,,,catastrophy,,fullchainrainbow,,2025-05-28 02:31:04,2025-05-28 02:30:00',
 '11,,2,0,987654,,,failed,alljustice,,,2025-05-28 02:29:04,2025-05-28 02:29:00',
 '23,,13,3,1002000,,,clear,alljustice,fullchain,ss,2025-05-28 02:33:04,',
 '23,,13,3,1002000,,,hard,alljustice,fullchain,ss,2025-05-28 02:33:04,',
 '23,,13,3,1002000,,,clear,fullcombo,fullchain,ss,2025-05-28 02:33:04,',
 '23,,13,3,1002000,,,clear,alljustice,fullchain2,ss,2025-05-28 02:33:04,',
 '23,,13,3,1002000,,,clear,alljustice,fullchain,ss,2025-05-28 02:33:03,'
].join('\n'));
const csvBefore=structuredClone(csv);
const lx=checkHistory(playHistoryFromCSV(csv),11);
assert.deepEqual(csv,csvBefore);
const start=Date.UTC(2025,4,28,2,30),mark=start+184000;
assert.deepEqual(lx,{
 format:'lxns',server:'cn',zone:'utc',lastPlay:start+120000,counts:{},names:{23:'A,B',8002:title.slice(0,160)},
 plays:{t:[start-60000,start,start,start+60000,start+120000],id:[11,23,8002,23,23],lv:[0,3,5,3,3],
  sc:[987654,1002000,1010000,1002000,1002000],fc:[1,2,3,2,2],ch:[0,2,3,2,2],cl:[1,3,6,4,2],tr:[0,0,0,0,0],nr:[0,0,0,0,0]},
 marks:{t:[mark-1000,mark,mark,mark],id:[23,23,23,23],lv:[3,3,3,3],sc:Array(4).fill(1002000),fc:[2,2,1,2],ch:[2,2,2,1]},
 stats:{rows:11,plays:5,marks:4,merged:2,dropped:{time:0,chart:0,score:0}}
});
for(const header of ['id,level_index,score','level_index,score,play_time','id,score,upload_time','id,level_index,play_time']){
 assert.equal(playHistoryFromCSV(readScoreCSV(header+'\n1,2,3')),null);
}
const short='id,level_index,score,play_time';
const tied=checkHistory(playHistoryFromCSV(readScoreCSV([short+',clear,full_combo',
 '7,3,1000000,2025-05-28 02:30:58,,',
 '7,4,1000000,2025-05-28 02:30:58,failed,',
 '7,3,1000001,2025-05-28 02:30:12,clear,',
 '8,3,1000000,2025-05-28 02:30:12,hard,',
 '7,3,"1,000,000",2025-05-28 02:30:01,brave,alljustice'
].join('\n'))),5);
assert.deepEqual(tied.plays,{
 t:[start+12000,start+12000,start+58000,start+58000],id:[7,8,7,7],lv:[3,3,3,4],sc:[1000001,1000000,1000000,1000000],
 fc:[0,0,2,0],ch:[0,0,0,0],cl:[2,3,4,1],tr:[0,0,0,0],nr:[0,0,0,0]
});
const fixed=checkHistory(playHistoryFromCSV(readScoreCSV(short+',clear\n1,3,0,2025-05-28T11:30:00+09:00,absolute\n2,0,1,2025-05-28 02:30:00.1234567Z,')),2);
assert.equal(fixed.zone,'fixed');
assert.deepEqual(fixed.plays.t,[start,start+123]);
assert.deepEqual(fixed.plays.cl,[5,0]);
const onlyMark=checkHistory(playHistoryFromCSV(readScoreCSV('id,level_index,score,upload_time\n3,4,5,2025-05-27T21:30:00-0500')),1);
assert.equal(onlyMark.zone,'fixed');
assert.equal(onlyMark.lastPlay,null);
assert.deepEqual(onlyMark.marks.t,[start]);
const mixed=playHistoryFromCSV(readScoreCSV(short+',upload_time\n1,0,0,2025-05-28T02:30:00Z,2025-05-28 02:31:04'));
assert.equal(mixed.zone,'utc');
const rejected=checkHistory(playHistoryFromCSV(readScoreCSV([short+',upload_time',
 '1,2,,','1,2,未游玩,','1,2,-1,','1,2,1010001,','2,6,5,',',1,4,','3,,5,',
 '2,1,0,,','1,3,5,2025-02-30 00:00:00,2025-05-28 02:31:04'
].join('\n'))),9);
assert.deepEqual(rejected.stats.dropped,{time:2,chart:3,score:4});
assert.equal(rejected.lastPlay,null);

const size=150000;
const lines=[csvHeader];
for(let i=size-1;i>=0;i--){
 const time=new Date(start+i*60000).toISOString().slice(0,19).replace('T',' ');
 lines.push((i%2000)+',Test,13,3,1002000,,,clear,,,,'+time+','+time);
}
const large=readScoreCSV(lines.join('\n'));
const before=performance.now();
const history=playHistoryFromCSV(large);
const elapsed=performance.now()-before;
console.log('playHistoryFromCSV: '+size+' rows in '+elapsed.toFixed(1)+' ms');
checkHistory(history,size);
assert.equal(history.plays.t.length,size);
assert.equal(history.plays.t[0],start);
assert.equal(history.lastPlay,start+(size-1)*60000);
assert.ok(elapsed<5000);
// A large export is read in a worker, which only has the functions it is handed.
const bigExport=JSON.stringify({gameId:'SDHD',userId:'1',userData:{userName:'x',lastPlayDate:'2025-01-28 12:00:00'},userMusicDetailList:[{musicId:45,level:3,scoreMax:1000000,playCount:9}],
 userPlaylogList:Array.from({length:5000},(_,i)=>({...onRom(10+i%50,i%50<25?'2.27.00':'2.40.00'),musicId:45+i}))});
assert.ok(bigExport.length>500000);
class LocalWorker{
 constructor(code){this.scope={postMessage:data=>queueMicrotask(()=>this.onmessage({data}))};new Function('self',code)(this.scope);}
 postMessage(data){this.scope.onmessage({data});}
 terminate(){}
}
const [there,here]=await Promise.all(new Function('Worker','URL','Blob','text',[...sources,await readFile(new URL('../src/score-domain.js',import.meta.url),'utf8')].join('\n')+'\nreturn [parseScoreJSONAsync(text),readExportJSON(text)]')(
 LocalWorker,{createObjectURL:code=>code,revokeObjectURL(){}},class{constructor(parts){return Object(parts.join(''));}},bigExport));
assert.deepEqual(there,here);
assert.deepEqual(there.history.versions.map(v=>v[1]),[22500,24000]);
console.log('play-files OK');
