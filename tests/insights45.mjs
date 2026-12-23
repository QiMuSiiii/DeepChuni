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
ctx.noArchive=[];
const comparison=run('compareVersionImpact(beforeCatalog,afterCatalog,noArchive,comparisonScores,{},{before:ratingScope("cn",24527),after:ratingScope("jp",25000)})');
const brief=r=>[r.key,r.from,r.to,r.delta,r.fromStatus,r.toStatus];
assert.deepEqual([...comparison.changes].map(brief).sort(),[
 ['1:3',14,15,1,'present','present'],
 ['2:3',14,null,0,'present','unknown'],
 ['3:3',14,null,0,'present','absent'],
 ['4:3',null,14,0,'absent','present']
],'charts with a constant in only one version are listed with the reason');
assert.equal([...comparison.changes].find(r=>r.key==='1:3').opDelta,1,'the song gain is credited to the chart that caused it');
// Two B30 scopes: every song, or only songs outside the NEW 20 versions. A chart can move in or out because another one changed.
{
 const b30=(change,skip)=>catalog(24500,Array.from({length:32},(_,i)=>song(100+i,change(i),3,i===0?24500:23000)).filter(s=>s.id!==skip));
 ctx.b30Before=b30(i=>14-i/10);
 ctx.b30After=b30(i=>i===31?13.5:14-i/10);
 ctx.b30Scores=Array.from({length:32},(_,i)=>({id:100+i,level_index:3,score:1000000,full_combo:''}));
 const compare=(after,archive='noArchive',scope='ratingScope("cn",24527)',scores='b30Scores')=>run(`compareVersionImpact(b30Before,${after},${archive},${scores},{},{before:${scope},after:ratingScope("jp",25500)})`);
 const moves=b=>[...b.rows].filter(x=>x.delta||x.rankFrom===null||x.rankTo===null).map(x=>[x.id,x.delta,x.rankFrom,x.rankTo]);
 const r=compare('b30After');
 assert.deepEqual(moves(r.allB30),[[131,2.6,null,7],[129,0,30,null]]);
 assert.deepEqual(moves(r.versionB30),[[131,2.6,null,6],[130,0,30,null]],'the new song leaves room for one more old song');
 assert.equal(compare('b30After','noArchive','ratingScope("jp",22000)').versionB30,null,'versions before VERSE have no NEW 20');
 const none=compare('b30After','noArchive','ratingScope("cn",24527)','[]');
 assert.equal(none.allB30.from,null);
 assert.equal(none.allB30.rows.length,0);

 // A removed song leaves the B30 and the next chart moves up; a chart that only lacks data keeps its place.
 ctx.b30Removed=b30(i=>i===2?null:14-i/10);
 ctx.archive=[{...song(102,13.8),deleted:true,lastVersion:25000}];
 const removed=compare('b30Removed','archive');
 assert.deepEqual(moves(removed.allB30),[[130,0,null,30],[102,0,3,null]]);
 assert.equal([...removed.changes].find(x=>x.id===102).toStatus,'deleted');
 const unknown=compare('b30Removed');
 assert.deepEqual(moves(unknown.allB30),[]);
 assert.equal(unknown.allB30.to,unknown.allB30.from);
 // The Japanese library leaves removed songs out, so they come from the archive for the versions that still had them.
 ctx.b30Before.meta.baseRegion='jp';
 ctx.b30Japan=b30(i=>14-i/10,102);ctx.b30Japan.meta.baseRegion='jp';
 for(const [last,listed] of [[25000,true],[24000,false]]){
  ctx.archive=[{...song(102,13.8),deleted:true,lastVersion:last}];
  const jp=run('compareVersionImpact(b30Japan,b30Japan,archive,b30Scores,{},{before:ratingScope("jp",24500),after:ratingScope("jp",25500)})');
  assert.deepEqual([...jp.changes].map(x=>[x.id,x.toStatus]),listed?[[102,'deleted']]:[],'last version '+last);
  assert.deepEqual(moves(jp.allB30),listed?[[130,0,null,30],[102,0,3,null]]:[]);
 }
}
// Real catalogs: both averages start from the lists on the records page, and the rows add up to the player OP change.
for(const id of ['perfect','high','beginner']){
 const real=run(`(()=>{const scores=buildDemo(DEMO_PRESETS.find(p=>p.id==="${id}"),cnCharts45,24000).scores,scope=ratingScope("cn",24527);
  const known=c=>Number.isFinite(c.constant),target=new Map(chartsForCatalog(jp).filter(known).map(c=>[chartKey(c),c]));
  const start=cnCharts45.filter(known),moved=start.flatMap(c=>{const t=target.get(chartKey(c));return t?[{...c,constant:t.constant,level:t.level,maxOp:t.maxOp}]:[];});
  const [from,to]=[start,moved].map(charts=>rowsForCharts(charts,scores,{},24527)),mean=l=>l.reduce((n,r)=>n+ratingUnits(r.rating),0)/(l.length*100);
  return {r:compareVersionImpact(cn,jp,[],scores,{},{before:scope,after:ratingScope("jp",25000)}),all:[from,to].map(l=>mean(customBest(l,30,scope.version))),version:[from,to].map(l=>mean(bestSelection(l,null,scope.version,scope.newVersions).bests)),op:calculateOP(to,true).op-calculateOP(from,true).op};})()`);
 assert.deepEqual([real.r.allB30.from,real.r.allB30.to],[...real.all],id);
 assert.deepEqual([real.r.versionB30.from,real.r.versionB30.to],[...real.version],id);
 for(const b of [real.r.allB30,real.r.versionB30])for(const rank of ['rankFrom','rankTo'])assert.deepEqual([...b.rows].map(x=>x[rank]).filter(Boolean).sort((x,y)=>x-y),Array.from({length:30},(_,i)=>i+1),id+': the rows hold both complete lists');
 assert.ok(real.r.changes.length>0);
 assert.ok(Math.abs([...real.r.changes].reduce((n,c)=>n+(c.opDelta??0),0)-real.op)<1e-6,id+': rows add up to the OP change');
 assert.equal([...real.r.changes].filter(c=>c.opDelta!==null&&!c.played).length,0,'an unplayed chart cannot change player OP');
}
console.log('Passed: all eight deterministic/legal CN and JP demos; actual same-song OP gains; exact B30/N20 gains; note tolerance integer boundaries; safe chunirec mapping; constant-only version comparison.');

