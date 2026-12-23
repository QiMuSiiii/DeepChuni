import {pageScripts} from './frontend-vm.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import zlib from 'node:zlib';

const app=fs.readFileSync('src/app.js','utf8'),ctx=vm.createContext({console,localStorage:{getItem:()=>null},document:{querySelector:()=>null,querySelectorAll:()=>[]},setTimeout,clearTimeout});
vm.runInContext(fs.readFileSync('src/domain.js','utf8')+'\n'+pageScripts(['app.js'])+'\n'+fs.readFileSync('src/refactor-domain.js','utf8')+'\n'+fs.readFileSync('src/insights-domain.js','utf8')+'\n'+fs.readFileSync('src/constant-change-domain.js','utf8'),ctx);
const run=s=>vm.runInContext(s,ctx);
const cn=JSON.parse(fs.readFileSync('src/catalog-24000.json'));
const archives=JSON.parse(fs.readFileSync('src/history-snapshots.json'));
const jp=JSON.parse(zlib.gunzipSync(Buffer.from(archives[25000].gzip,'base64')));
ctx.cn=cn;ctx.jp=jp;
run('const cnCharts45=chartsForCatalog(cn),jpCharts45=chartsForCatalog(jp)');
for(const id of ['perfect','high','entry','platina','gold','silver','regular','beginner']){
 const demo=run('buildDemo(DEMO_PRESETS.find(p=>p.id==="'+id+'"),cnCharts45,24000)');
 assert.equal(new Set(demo.scores.map(r=>r.id+':'+r.level_index)).size,demo.scores.length);
 assert.ok(demo.scores.every(r=>r.score>=0&&r.score<=1010000&&Number.isInteger(r.score)));
 assert.ok(demo.scores.every(r=>r.full_combo!=='alljustice'||r.score>=1000000));
 assert.ok(demo.scores.every(r=>(r.score===1010000)===(r.full_combo==='alljusticecritical')));
 const other=run('buildDemo(DEMO_PRESETS.find(p=>p.id==="'+id+'"),cnCharts45.slice().reverse(),24000)');
 assert.deepEqual(new Map(demo.scores.map(r=>[r.id+':'+r.level_index,r.score])),new Map(other.scores.map(r=>[r.id+':'+r.level_index,r.score])),'chart scores must not depend on list ordering');
 const jpDemo=run('buildDemo(DEMO_PRESETS.find(p=>p.id==="'+id+'"),jpCharts45,25000,{region:"jp"})');
 const cnIds=new Set(cn.songs.map(s=>s.id)),exclusive=jpDemo.scores.filter(r=>!cnIds.has(r.id));
 assert.ok(exclusive.length>0,'JP-exclusive charts must receive demo scores: '+id);
 assert.ok(exclusive.every(r=>r.score>0));
 assert.equal(jpDemo.meta.region,'日服');
}
const row=(id,d,c,score,lamp=null,version=23000)=>({id,level_index:d,title:'Song '+id,constant:c,score,full_combo:lamp,played:score!==null,chartVersion:version,version,op:score===null?0:run('power('+c+','+score+','+JSON.stringify(lamp)+')'),maxOp:5*(c+3),rating:score===null?null:run('rating('+c+','+score+')')});
ctx.opRows=[row(1,2,13,1010000,'alljusticecritical'),row(1,3,14,1000000,'alljustice'),row(2,3,14,1009700,'fullcombo'),{...row(3,3,14,1009000),opLocked:true},{...row(4,3,14,1009000),op:null,score:null,played:true},row(4,4,15,1000000),row(5,3,15.3,1007315,null),row(6,3,14.5,1009000,'fullcombo'),row(7,3,14.2,1008200,'fullcombo')];
const suggestions=run('recommendOP(opRows,{limit:100,mode:"nearest"})');
assert.ok(suggestions.every(r=>r.id!==3&&r.id!==4),'locked or incompletely known songs cannot receive precise gains');
const master=suggestions.find(r=>r.id===1);
assert.equal(master.level_index,3);
assert.equal(master.currentWinnerOP,80);
assert.equal(master.targetScore,1007500,'skip a threshold that still loses to the EXP winner');
assert.equal(master.gain,1);
const aj=suggestions.find(r=>r.id===2);
assert.equal(aj.targetScore,1009700);
assert.equal(aj.targetLamp,'alljustice');
assert.equal(aj.gain,.5,'existing FC to AJ at >= 1,009,700 adds only half an OP');
// Never recommend AJ for non-AJ charts below target score 1,009,700 (e.g. 1,007,315 or 1,008,200)
const lowUnaj=suggestions.find(r=>r.id===5);
assert.ok(lowUnaj&&lowUnaj.targetLamp!=='alljustice','1,007,315 non-AJ chart must not be recommended AJ');
const midFc=suggestions.find(r=>r.id===7);
assert.ok(midFc&&midFc.targetScore===1009000&&midFc.targetLamp==='fullcombo','1,008,200 FC chart must push to 1,009,000 without recommending AJ');
// When next target score >= 1,009,700 on a non-AJ chart, auto-attach AJ
const autoAj=suggestions.find(r=>r.id===6);
assert.ok(autoAj&&autoAj.targetScore===1009700&&autoAj.targetLamp==='alljustice','target score >= 1,009,700 on non-AJ chart must automatically include AJ');
for(const mode of ['balanced','nearest','gain']){
 const allMode=run(`recommendOP(opRows,{limit:100,mode:${JSON.stringify(mode)}})`);
 assert.ok(allMode.every(r=>{
  const wasAj=r.full_combo==='alljustice'||r.full_combo==='alljusticecritical';
  if(!wasAj&&r.targetLamp==='alljustice')return r.targetScore>=1009700;
  if(!wasAj&&r.targetScore>=1009700&&r.targetScore<1010000)return r.targetLamp==='alljustice';
  return true;
 }),`AJ recommendation threshold invariant violated in mode=${mode}`);
}
assert.ok(suggestions.every(r=>r.targetLamp!=='alljustice'||r.targetScore>=1000000));
for(const suggestion of suggestions){
 ctx.modified=ctx.opRows.map(r=>r.id===suggestion.id&&r.level_index===suggestion.level_index?{...r,score:suggestion.targetScore,op:suggestion.targetOP,full_combo:suggestion.targetLamp}:r);
 assert.ok(Math.abs(run('calculateOP(modified,true).op-calculateOP(opRows,true).op')-suggestion.gain)<1e-9);
}
ctx.ratingRows=Array.from({length:70},(_,i)=>row(i+10,3,12+i/100,1000000,null,i<40?23000:i<60?24000:25000));
const ratingSuggestions=run('recommendRating(ratingRows,{region:"cn",limit:100})');
assert.ok(ratingSuggestions.length>0);
for(const suggestion of ratingSuggestions){
 assert.ok(suggestion.id<70,'MATE-only charts do not enter CN recommendations');
 ctx.ratingModified=ctx.ratingRows.map(r=>r.id===suggestion.id&&r.level_index===suggestion.level_index?{...r,score:suggestion.targetScore,rating:suggestion.targetRating}:r);
 assert.ok(Math.abs(run('nationalProfileRating(ratingModified).value-nationalProfileRating(ratingRows).value')-suggestion.gain)<1e-9,'estimated Rating gain must equal a real B30/N20 reselection');
}
const tolerance=run('chartTolerance({notes:{total:1000,tap:500,hold:100,slide:100,air:200,flick:100},score:1009000})');
assert.equal(tolerance.targets[0].maxJustice,250);
assert.equal(tolerance.targets[1].maxJustice,100);
assert.equal(tolerance.targets[2].maxJustice,10);
assert.equal(tolerance.targets[1].maxAttack,1);
assert.equal(tolerance.targets[1].maxMiss,0);
assert.equal(tolerance.targets[1].scoreAtJusticeLimit,1009000);
assert.ok(tolerance.targets[1].scoreAfterOneMoreJustice<1009000);
assert.equal(tolerance.breakdownComplete,true);
assert.equal(run('chartTolerance({notes:{total:1000}}).breakdownComplete'),false);
assert.equal(run('chartTolerance({notes:null}).available'),false);
for(const n of [1,7,999,1237,3594]){
 ctx.noteCount=n;
 for(const t of run('chartTolerance(noteCount).targets')){
  assert.ok(t.scoreAtJusticeLimit>=t.target);
  if(t.scoreAfterOneMoreJustice!==null)assert.ok(t.scoreAfterOneMoreJustice<t.target);
 }
}
// Score reachability: compare with every (justice, attack, miss) mix on small charts.
for(const n of [1,2,3,7,50,333]){
 const reachable=new Set();
 for(let miss=0;miss<=n;miss++)for(let attack=0;attack+miss<=n;attack++)for(let justice=0;justice+attack+miss<=n;justice++)
  reachable.add(Math.floor((1010000*n-10000*(justice+51*attack+101*miss))/n));
 for(let score=1000000;score<=1010000;score+=n>50?7:1)assert.equal(run(`chartScoreReachable(${n},${score})`),reachable.has(score),`notes ${n} score ${score}`);
}
assert.equal(run('chartScoreReachable(1000,1010001)'),false);
assert.equal(run('chartScoreReachable(1000,1009000.5)'),false);
assert.equal(run('chartScoreReachable(0,1010000)'),false);
assert.deepEqual({...run('nearestReachableScores(2277,1009999)')},{below:1009995,above:1010000});
assert.deepEqual({...run('nearestReachableScores(1000,1009995)')},{below:1009990,above:1010000});
// Mixed mistakes: the room left must match a brute-force search for the largest extra count of one kind.
{
 const n=120,score=(j,a,m)=>Math.floor((1010000*n-10000*(j+51*a+101*m))/n);
 for(const [j,a,m] of [[0,0,0],[7,0,0],[3,1,0],[0,0,1],[20,1,1]])for(const target of [1007500,1009000,1005000]){
  const row=run(`chartMistakeBudget(${n},{justice:${j},attack:${a},miss:${m}},[${target}])`).rows[0];
  if(score(j,a,m)<target){assert.equal(row.reached,false);assert.equal(row.short,target-score(j,a,m));continue;}
  const most=pick=>{let k=0;while(j+a+m+k+1<=n&&score(...pick(k+1))>=target)k++;return k;};
  assert.deepEqual({j:row.justice,a:row.attack,m:row.miss},{j:most(k=>[j+k,a,m]),a:most(k=>[j,a+k,m]),m:most(k=>[j,a,m+k])},`${j}/${a}/${m} → ${target}`);
 }
 assert.equal(run('chartMistakeBudget(2277,{}).score'),1010000);
 assert.deepEqual({...run('chartMistakeBudget(2277,{}).rows[0]')},{target:1007500,reached:true,justice:569,attack:11,miss:5});
 assert.equal(run('chartMistakeBudget(10,{justice:8,attack:3}).valid'),false,'more mistakes than notes');
 assert.equal(run('chartMistakeBudget(10,{justice:-1}).valid'),false);
}
ctx.stats={meta:{retrievedAt:'2026-10-28'},charts:[{title:'Ｓｏｎｇ 1',difficulty:3,players:100,counts:{sssp:50,aj:20,fc:30}}]};
assert.equal(run('sampleChartRates(findChunirecChart(buildChunirecIndex(stats),{title:"Song 1",level_index:3})).sssp'),50);
assert.equal(run('sampleChartRates(findChunirecChart(buildChunirecIndex(stats),{title:"Song 1",level_index:3})).date'),'2026-10-28');
run('stats.charts.push({...stats.charts[0]})');
assert.equal(run('findChunirecChart(buildChunirecIndex(stats),{title:"Song 1",level_index:3})'),null,'ambiguous normalized titles must not be guessed');
const catalog=(version,songs)=>({meta:{version},songs,genres:[],versions:[]});
const song=(id,constant,d=3,version=23000)=>({id,title:'Song '+id,version,difficulties:[{difficulty:d,version,level:'14',level_value:constant}]});
ctx.beforeCatalog=catalog(24000,[song(1,13,2),song(2,14),song(3,14)]);
ctx.beforeCatalog.songs[0].difficulties.push({difficulty:3,version:23000,level:'14',level_value:14});
ctx.afterCatalog=catalog(25000,[song(1,13,2),song(2,null),song(4,14,3,25000)]);
ctx.afterCatalog.songs[0].difficulties.push({difficulty:3,version:23000,level:'15',level_value:15});
ctx.comparisonScores=[{id:1,level_index:2,score:1010000,full_combo:'alljusticecritical'},{id:1,level_index:3,score:1000000,full_combo:'alljustice'}];
const impact=(before,after,{from='ratingScope("cn",24527)',to='ratingScope("jp",25500)',deleted='',scores='comparisonScores'}={})=>run(`compareVersionImpact(${before},${after},new Set([${deleted}]),${scores},{},{before:${from},after:${to}})`);
const comparison=impact('beforeCatalog','afterCatalog',{to:'ratingScope("jp",25000)'});
const brief=r=>[r.key,r.from,r.to,r.delta,r.fromStatus,r.toStatus];
assert.deepEqual([...comparison.changes].map(brief).sort(),[
 ['1:3',14,15,1,'present','present'],
 ['2:3',14,null,0,'present','withdrawn'],
 ['3:3',14,null,0,'present','withdrawn'],
 ['4:3',null,14,0,'absent','present']
],'charts with a constant in only one version are listed with the reason');
assert.equal([...comparison.changes].find(r=>r.key==='1:3').opDelta,1,'the song gain is credited to the chart that caused it');
// Two B30 scopes: every song, or only songs outside the NEW 20 versions. A chart can move in or out because another one changed.
{
 const b30=(change,skip)=>catalog(24500,Array.from({length:32},(_,i)=>song(100+i,change(i),3,i===0?24500:23000)).filter(s=>s.id!==skip));
 ctx.b30Before=b30(i=>14-i/10);
 ctx.b30After=b30(i=>i===31?13.5:14-i/10);
 ctx.b30Scores=Array.from({length:32},(_,i)=>({id:100+i,level_index:3,score:1000000,full_combo:''}));
 const compare=(after,options)=>impact('b30Before',after,{scores:'b30Scores',...options});
 const moves=b=>[...b.rows].filter(x=>x.delta||x.rankFrom===null||x.rankTo===null).map(x=>[x.id,x.delta,x.rankFrom,x.rankTo]);
 const r=compare('b30After');
 assert.deepEqual(moves(r.allB30),[[131,2.6,null,7],[129,0,30,null]]);
 assert.deepEqual(moves(r.versionB30),[[131,2.6,null,6],[130,0,30,null]],'the new song leaves room for one more old song');
 assert.equal(compare('b30After',{from:'ratingScope("jp",22000)'}).versionB30,null,'versions before VERSE have no NEW 20');
 const none=compare('b30After',{scores:'[]'});
 assert.equal(none.allB30.from,null);
 assert.equal(none.allB30.rows.length,0);

 // A removed song leaves the B30 and the next chart moves up; a chart that only lacks its constant keeps its place.
 ctx.b30Removed=b30(i=>i===2?null:14-i/10);
 const removed=compare('b30Removed',{deleted:102});
 assert.deepEqual(moves(removed.allB30),[[130,0,null,30],[102,0,3,null]]);
 assert.equal([...removed.changes].find(x=>x.id===102).toStatus,'deleted');
 ctx.b30Missing=b30(i=>i===2?null:14-i/10);ctx.b30Missing.songs[2].difficulties[0].constantEvidenceType='missing';
 const missing=compare('b30Missing',{deleted:102});
 assert.deepEqual([...missing.changes].map(x=>[x.id,x.toStatus]),[[102,'missing']]);
 assert.deepEqual(moves(missing.allB30),[]);
 assert.equal(missing.allB30.to,missing.allB30.from);
 // The Japanese library lists current songs only: `removedSongs` holds what each version still had.
 for(const name of ['jpWith','jpWithout']){ctx[name]=b30(i=>14-i/10,102);ctx[name].meta.baseRegion='jp';ctx[name].removedSongs=name==='jpWith'?[song(102,13.8)]:[];}
 const jp={from:'ratingScope("jp",25000)',scores:'b30Scores',deleted:102};
 const gone=impact('jpWith','jpWithout',jp);
 assert.deepEqual([...gone.changes].map(x=>[x.id,x.from,x.toStatus]),[[102,13.8,'deleted']]);
 assert.deepEqual(moves(gone.allB30),[[130,0,null,30],[102,0,3,null]]);
 const back=impact('jpWithout','jpWith',{...jp,from:'ratingScope("jp",25500)',to:'ratingScope("jp",25000)'});
 assert.deepEqual([...back.changes].map(x=>[x.id,x.fromStatus,x.to]),[[102,'deleted',13.8]]);
 assert.deepEqual(moves(back.allB30),[[102,0,null,3],[130,0,30,null]],'looking back, a removed song returns to the B30');
 assert.equal(back.allB30.to,gone.allB30.from);
 assert.deepEqual([back.versionB30.to,back.versionB30.rows.length>0],[gone.versionB30.from,true]);
 // A song newer than the first version stays out: after the change it counts as a new song.
 ctx.b30Old=b30(i=>14-i/10);ctx.b30New=b30(i=>14-i/10);ctx.b30New.songs.push(song(200,15,3,25500));
 ctx.newScores=[...ctx.b30Scores,{id:200,level_index:3,score:1000000,full_combo:''}];
 const fresh=impact('b30Old','b30New',{from:'ratingScope("jp",25000)',scores:'newScores'});
 assert.deepEqual([...fresh.changes].map(x=>[x.id,x.played]),[[200,true]]);
 assert.deepEqual(moves(fresh.allB30),[]);
 // The catalog of an older version can hold constants for later songs. They are still not part of that version.
 assert.deepEqual([...impact('b30New','b30New',{from:'ratingScope("jp",24500)',scores:'newScores'}).changes].map(x=>[x.id,x.fromStatus,x.to]),[[200,'absent',15]]);
 // Each side uses the Rating formula of its own version.
 ctx.oldSong=catalog(24500,[song(9,14,3,10000)]);ctx.topScore=[{id:9,level_index:3,score:1009000,full_combo:''}];
 for(const [from,to,expected,same] of [[15500,24500,[16,16.15],false],[24500,15500,[16.15,16],false],[24000,24500,[16.15,16.15],true]]){
  const r=impact('oldSong','oldSong',{from:`ratingScope("jp",${from})`,to:`ratingScope("jp",${to})`,scores:'topScore'});
  assert.deepEqual([r.allB30.from,r.allB30.to,r.sameRating],[...expected,same],from+' to '+to);
 }
}
// An ULTIMA added to an old song keeps the version of the song. It is new where the song already was, and gone where the song is.
{
 const ultima=(constant,rest=13)=>{const s=song(7,rest);s.difficulties.push({difficulty:4,version:23000,level:'14',level_value:constant});return catalog(24500,[s]);};
 ctx.withUltima=ultima(14);ctx.withoutUltima=ultima(null);ctx.noSong=ultima(null,null);
 const state=(before,after,side)=>[...impact(before,after,{deleted:7,scores:'[]'}).changes].find(r=>r.level_index===4)[side];
 assert.equal(state('withoutUltima','withUltima','fromStatus'),'absent');
 assert.equal(state('withUltima','noSong','toStatus'),'deleted');
 // It is a chart of an old song, so it counts in the B30 of the later version.
 ctx.ultimaScore=[{id:7,level_index:4,score:1000000,full_combo:''}];
 assert.deepEqual([...impact('withoutUltima','withUltima',{scores:'ultimaScore'}).allB30.rows].map(r=>[r.key,r.rankFrom,r.rankTo]),[['7:4',null,1]]);
}
// Every version has its first day in arcades. Which version came first follows from it, not from the version number.
{
 const versions=[...run('CONSTANT_VERSIONS.map(v=>[v.version,v.launched,!!v.baseVersion])')].map(v=>[...v]);
 for(const [version,launched] of versions)assert.match(launched||'',/^20\d\d-\d\d-\d\d$/,'launch date of '+version);
 const japanese=versions.filter(v=>!v[2]).sort((a,b)=>a[0]-b[0]).map(v=>v[1]);
 assert.deepEqual(japanese,[...japanese].sort());
 const relation=(from,to,base)=>run(`versionRelation(${from},${to},"${base}")`);
 assert.equal(relation(24527,25000,'cn').order,-1,'中二节奏2027 opened after the Japanese MATE');
 assert.equal(relation(24527,25500,'cn').order,1);
 assert.equal(relation(25500,25500,'jp').order,0);
 ctx.sameDay=run('CONSTANT_VERSIONS.find(v=>v.version===25000)');const launched=ctx.sameDay.launched;
 for(const other of ['2026-12-10',undefined]){ctx.sameDay.launched=other;assert.deepEqual([relation(25000,25500,'jp').order,relation(25000,25500,'jp').from],[0,'左侧'],'same day or unknown date');}
 ctx.sameDay.launched=launched;

 // [from, to, library, label for a chart only in `from`, label for a chart only in `to`], per status of the missing side.
 const label=(from,to,base,row)=>run(`inclusionLabel(${JSON.stringify(row)},versionRelation(${from},${to},"${base}"))`);
 const labels=(from,to,base,status)=>[label(from,to,base,{from:14,to:null,fromStatus:'present',toStatus:status}),label(from,to,base,{from:null,to:14,fromStatus:status,toStatus:'present'})];
 for(const [from,to,base,status,...expected] of [
  [25000,25500,'jp','deleted','已删除','重新收录'],[25500,25000,'jp','deleted','旧版未收录','旧版仍收录'],
  [25000,25500,'jp','absent','新版未收录','新增'],[25500,25000,'jp','absent','旧版尚未收录','新版未收录'],
  [15500,20000,'jp','withdrawn','已删除','重新收录'],[20000,15500,'jp','withdrawn','旧版未收录','旧版仍收录'],
  [25000,25500,'jp','missing','新版缺定数','旧版缺定数'],[25500,25000,'jp','missing','旧版缺定数','新版缺定数'],
  [23026,24527,'cn','absent','新版未收录','新增'],[24527,23026,'cn','absent','旧版尚未收录','新版未收录'],
  [24527,25500,'cn','deleted','日服已删','国服未收录'],[25500,24527,'cn','deleted','国服未收录','国服仍收录'],
  [24527,23000,'cn','absent','旧版尚未收录','国服未收录'],[23000,24527,'cn','absent','国服未收录','新增'],
  [23026,25000,'cn','absent','日服未收录','国服未收录'],[24527,15500,'cn','withdrawn','日服未收录','国服未收录'],
  [24527,25000,'jp','deleted','右侧未收录','左侧未收录'],[24527,25000,'intl','absent','右侧未收录','左侧未收录']
 ])assert.deepEqual(labels(from,to,base,status),expected,[from,to,base,status].join(' '));
}
// Real catalogs: both averages start from the lists on the records page, and the rows add up to the player OP change.
for(const id of ['perfect','high','beginner']){
 const real=run(`(()=>{const scores=buildDemo(DEMO_PRESETS.find(p=>p.id==="${id}"),cnCharts45,24000).scores,scope=ratingScope("cn",24527);
  const known=c=>Number.isFinite(c.constant),target=new Map(chartsForCatalog(jp).filter(known).map(c=>[chartKey(c),c]));
  const start=cnCharts45.filter(known),moved=start.flatMap(c=>{const t=target.get(chartKey(c));return t?[{...c,constant:t.constant,level:t.level,maxOp:t.maxOp}]:[];});
  const [from,to]=[start,moved].map(charts=>rowsForCharts(charts,scores,{},24527)),mean=l=>l.reduce((n,r)=>n+ratingUnits(r.rating),0)/(l.length*100);
  return {r:compareVersionImpact(cn,jp,new Set(),scores,{},{before:scope,after:ratingScope("jp",25000)}),all:[from,to].map(l=>mean(customBest(l,30,scope.version))),version:[from,to].map(l=>mean(bestSelection(l,null,scope.version,scope.newVersions).bests)),op:calculateOP(to,true).op-calculateOP(from,true).op};})()`);
 assert.deepEqual([real.r.allB30.from,real.r.allB30.to],[...real.all],id);
 assert.deepEqual([real.r.versionB30.from,real.r.versionB30.to],[...real.version],id);
 for(const b of [real.r.allB30,real.r.versionB30])for(const rank of ['rankFrom','rankTo'])assert.deepEqual([...b.rows].map(x=>x[rank]).filter(Boolean).sort((x,y)=>x-y),Array.from({length:30},(_,i)=>i+1),id+': the rows hold both complete lists');
 assert.ok(real.r.changes.length>0);
 assert.ok(Math.abs([...real.r.changes].reduce((n,c)=>n+(c.opDelta??0),0)-real.op)<1e-6,id+': rows add up to the OP change');
 assert.equal([...real.r.changes].filter(c=>c.opDelta!==null&&!c.played).length,0,'an unplayed chart cannot change player OP');
}
console.log('Passed: all eight deterministic/legal CN and JP demos; actual same-song OP gains; exact B30/N20 gains; note tolerance integer boundaries; safe chunirec mapping; constant-only version comparison.');

