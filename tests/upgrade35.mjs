import {pageScripts} from './frontend-vm.mjs';
import {frontendSupport67} from './frontend-support67.mjs';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import worker from '../worker/index.js';

const files=['domain.js','app.js','features.js','refactor-domain.js','csv-import.js','json-import.js','catalog-columns.js','refactor.js','play-files.js'];
const [domain,app,features,rules,csv,json,columns,ui,playFiles]=await Promise.all(files.map(f=>readFile('src/'+f,'utf8')));
const events=[];
const ctx=vm.createContext({
 console,setTimeout,clearTimeout,events,
 localStorage:{getItem:()=>null},
 document:{querySelector:()=>({close:()=>events.push('closed')}),querySelectorAll:()=>[],addEventListener:()=>{}}
});
const run=s=>vm.runInContext(frontendSupport67+'\n'+s,ctx);
run([domain,pageScripts(['app.js']),features,rules,csv,json,playFiles,columns,pageScripts(['source-plan.js']),ui.replace('\ninit();','')].join('\n'));
const record={musicId:1091,level:3,playCount:7,scoreMax:1009939,missCount:0,maxComboCount:1643,isFullCombo:true,isAllJustice:true,isSuccess:2,fullChain:0,maxChain:0,isLock:false,theoryCount:0,ext1:0,scoreRank:13};
const parse=(data,raw=false)=>{
 ctx.input=raw?data:JSON.stringify(data);
 return JSON.parse(run('JSON.stringify(normalizeScoreJSON(readScoreJSON(input)))'));
};
const parsed=parse('\uFEFF'+JSON.stringify(record)+',\n',true);
assert.deepEqual(parsed.scores,[{id:1091,level_index:3,score:1009939,full_combo:'alljustice',full_chain:null,isLock:false,native_full_chain:0}]);
const snapshot=JSON.parse(await readFile('src/catalog-24000.json','utf8'));
const song=snapshot.songs.find(s=>s.id===record.musicId);
assert.equal(song.title,'クロートーと星の観測者');
assert.equal(song.difficulties.find(d=>d.difficulty===3).notes.total,record.maxComboCount);
const higher={...record,scoreMax:1009990,isAllJustice:false,isFullCombo:false};
const ultima={...record,level:4,isAllJustice:false};
const worldEnd={...record,level:5,scoreMax:1010000,isAllJustice:false,isFullCombo:false};
for(const order of [[record,higher],[higher,record]]){
 const p=parse({data:{userMusicList:[{musicId:1091,userMusicDetailList:[...order,ultima,worldEnd]}]}});
 assert.equal(p.merged,1);
 assert.deepEqual(p.scores.map(({level_index,score,full_combo})=>[level_index,score,full_combo]),[[3,1009990,'alljustice'],[4,1009939,'fullcombo'],[5,1010000,'alljusticecritical']]);
}
const legacy={id:1091,level_index:3,level:'14',score:1009939,full_combo:'alljustice',full_chain:'fullchain',is_locked:true};
assert.equal(parse({player:{name:'LXNS'},data:{scores:[legacy]}}).scores[0].is_locked,true);
assert.equal(parse([legacy]).scores[0].full_chain,'fullchain');
assert.equal(parse({scores:[legacy]}).scores[0].full_combo,'alljustice');
assert.equal(parse({userData:{userName:'游戏玩家'},userMusicDetailList:[record]}).player.name,'游戏玩家');
assert.equal(parse({data:{userData:{userName:'嵌套玩家'},userMusicDetailList:[record]}}).player.name,'嵌套玩家');
assert.equal(parse({player:{name:'LXNS'},scores:[legacy]}).player.name,'LXNS');
assert.throws(()=>parse([record,{...record,scoreMax:1010001}]),/第 2 条/);
assert.equal(parse({...record,musicId:0}).skipped,0);assert.equal(parse({...record,musicId:0}).scores.length,1);
assert.throws(()=>parse({...record,level:6}),/无效/);
assert.throws(()=>parse([]),/没有可导入/);
assert.throws(()=>parse('{"musicId":',true),/JSON 格式有误/);

ctx.file={name:'fixture.json',size:300,text:async()=>JSON.stringify(record)};
ctx.song=song;
const loadCatalog=async path=>{
 const r=await worker.fetch(new Request('https://test.local'+path),{LXNS_CATALOG_VERSION:'24000'},{});
 assert.equal(r.status,200);
 return r.json();
};
const [cn,jp]=await Promise.all([loadCatalog('/api/catalog/query?region=cn&constantVersion=24500'),loadCatalog('/api/catalog/query?region=jp&constantVersion=25500')]);
ctx.loadCatalog=loadCatalog;
const fields=new Map();
ctx.document.querySelector=s=>{if(!fields.has(s))fields.set(s,{dataset:{},close:()=>events.push('closed')});return fields.get(s);};
run('catalog={meta:{version:24000},versions:[{version:24000}],genres:[],songs:[song]};makeCharts();goto=t=>events.push(t);toast=t=>events.push(t);show=t=>events.push(t);api=loadCatalog;render=()=>{};syncPartnerFromProfile=()=>{};applyAccessUI=()=>{};preferences=()=>({});avatarURL=()=>"";localPreferences=()=>{};save=()=>{};siteUser=null;');
await run('importScoreJSON(file)');
assert.equal(run('accounts.length'),0,'guest import must not save scores');
assert.deepEqual(events,['bindDialog']);
run('siteUser={id:"owner"}');
await run('importScoreJSON(file)');
assert.equal(run('current.player.name'),'fixture');
assert.equal(run('current.ownerId'),'owner');
assert.equal(run('accounts.length'),1);
run('current.preferences={displayName:"手动更名"}');
assert.equal(run('profilePlayerName()'),'手动更名');
run('current.preferences.displayName=""');
assert.equal(run('profilePlayerName()'),'fixture');
run('setRowsBase()');
assert.equal(run('rows.find(r=>r.id===1091&&r.level_index===3).score'),1009939);
assert.equal(run('rows.find(r=>r.id===1091&&r.level_index===3).full_combo'),'alljustice');
assert.equal(run('rows.find(r=>r.id===1091&&r.level_index===3).op'),run('power(14,1009939,"alljustice")'));
assert.deepEqual(events.slice(-3),['closed','records','已导入 1 张谱面']);
assert.equal(run('libraryRegion+":"+constantVersion'),'cn:24527');
run('const savedKey=current.key;current=null;');
await run('selectSessionPlayer(savedKey)');
assert.equal(run('current.key'),run('savedKey'),'saved local source reopens after refresh');
run('siteUser={id:"someone-else",display_name:"Fixture"};');
await run('selectSessionPlayer(savedKey)');
assert.equal(run('current.empty'),true,'another account cannot reopen imported data');
run('siteUser={id:"owner"}');
const cnIds=new Set(cn.songs.map(s=>s.id)),jpOnly=jp.songs.find(s=>!cnIds.has(s.id));
const knownJP={...record,musicId:jpOnly.id,level:jpOnly.difficulties[0].difficulty};
const unknown={...record,musicId:99999999,scoreMax:-1};
const zeroId={...record,musicId:0};
const nonexistentChart={...record,level:5};
const exportFile=records=>({name:'fixture.json',size:13086366,text:async()=>JSON.stringify({userData:{},userMusicDetailList:records,userPlaylogList:[null]})});
ctx.file=exportFile([record,unknown,zeroId,nonexistentChart]);
await run('importScoreJSON(file)');
assert.equal(run('current.scores.length'),2);
assert.equal(run('libraryRegion+":"+constantVersion'),'jp_all:25500','supported id 0 deleted song now resolves to the JP catalog with deleted songs');
assert.match(events.at(-1),/已跳过 2 条/);
ctx.file=exportFile([record,knownJP,unknown,zeroId]);
await run('importScoreJSON(file)');
assert.equal(run('current.scores.length'),3);
assert.equal(run('libraryRegion+":"+constantVersion'),'jp_all:25500');
ctx.jpID=knownJP.musicId;
await run('tab="records";switchCatalogForView()');
assert.equal(run('queryCatalog.meta.queryKey'),'jp_all:25500');
assert.equal(run('rows.find(r=>r.id===jpID&&r.played).score'),1009939,'scores view uses the selected JP catalog');
run('const jpSavedKey=current.key;current=null;');
await run('selectSessionPlayer(jpSavedKey)');
assert.equal(run('libraryRegion+":"+constantVersion'),'jp_all:25500','selection follows the local source after reopening');
ctx.file=exportFile([unknown,nonexistentChart]);
const numAccounts=run('accounts.length');
await run('importScoreJSON(file)');
assert.equal(run('accounts.length'),numAccounts);
assert.match(events.at(-1),/没有可导入的成绩/);
// A difficulty JP has and CN lacks on a song both regions share (luna blu ULTIMA, the old fixture, is now in CN too).
const cnCharts=new Set(cn.songs.flatMap(s=>s.difficulties.map(d=>s.id+':'+d.difficulty)));
const jpOnlyChart=jp.songs.filter(s=>cnIds.has(s.id)).flatMap(s=>s.difficulties.filter(d=>d.difficulty<5).map(d=>({id:s.id,d:d.difficulty}))).find(c=>!cnCharts.has(c.id+':'+c.d));
assert.ok(jpOnlyChart,'fixture: a JP-only difficulty on a shared song exists');
ctx.file=exportFile([{...record,musicId:jpOnlyChart.id,level:jpOnlyChart.d}]);
await run('importScoreJSON(file)');
assert.match(run('current.jsonCatalog'),/^jp(?:_all)?$/,'a JP-only difficulty also selects JP/MATE');
assert.equal(run('current.scores[0].id+":"+current.scores[0].level_index'),jpOnlyChart.id+':'+jpOnlyChart.d);
ctx.file={name:'large.json',size:50_000_001,text:async()=>assert.fail('must reject before reading')};
await assert.rejects(run('importScoreJSON(file)'),/50 MB/);

if(process.env.CHUNI_JSON_IMPORT_FIXTURE){
 const text=await readFile(process.env.CHUNI_JSON_IMPORT_FIXTURE,'utf8');
 ctx.file={name:'external-fixture.json',size:Buffer.byteLength(text),text:async()=>text};
 await run('importScoreJSON(file)');
 assert.equal(run('libraryRegion+":"+constantVersion'),'jp:25000');
 assert.equal(run('current.scores.length'),1411);
 assert.equal(run('current.player.name'),JSON.parse(text).userData.userName.trim());
 assert.match(events.at(-1),/已跳过 193 条/);
 console.log('Passed: full 13.09 MB external export, 1,411 JP/MATE scores and 193 skipped records.');
}
console.log('Passed: JSON normalization, 50 MB limit, matching and JP/MATE selection, unknown IDs, duplicate merge, local account isolation and catalog restoration.');
