import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {frontend,pageScripts} from './frontend-vm.mjs';
const vendor=readFileSync('src/vendor/pinyin-pro-3.27.0.js','utf8');
const {context,run}=frontend([],{before:vendor});
context.fixture=Array.from({length:70},(_,i)=>({id:i+1,level_index:i%5,version:i<40?23000:24000,chartVersion:i<40?23000:24000,constant:14,score:1009000-i*100,played:true,rating:16.15-i*.001}));
let s=run('bestSelection(fixture,null,24000)');assert.equal(s.bests.length,30);assert.equal(s.new_bests.length,20);assert.equal(s.selections.length,10);
context.official={bests:[context.fixture[0]],new_bests:[context.fixture[50]],selections:[]};s=run('bestSelection(fixture,official,24000)');assert.equal(s.official,true);assert.equal(s.bests.length,1);
for(const score of [800000,900000,925000,975000,990000,1000000,1005000,1007500,1009000]){context.target=run(`rating(14,${score})`);assert.equal(run('scoreToReach(14,target)'),score);}
assert.equal(run('scoreToReach(14,99)'),null);assert.equal(run('scoreToReach(14,85,"op","alljustice")'),1010000);
context.trophy={required:[{difficulties:[0,1,2,3],rank:'s',songs:[{id:1,title:'Song'}]}]};context.scoreRows=[{id:1,level_index:3,score:1010000,played:true,full_combo:'alljusticecritical'}];let p=run('trophyProgress(trophy,scoreRows)');assert.equal(p.total,4);assert.equal(p.complete,1);assert.equal(p.missing.length,3,'BASIC/ADVANCED/EXPERT cannot be replaced by MASTER');
context.scoreRows=Array.from({length:4},(_,i)=>({id:1,level_index:i,score:975000,played:true,full_combo:null}));assert.equal(run('trophyProgress(trophy,scoreRows).achieved'),true);
context.trophy.required[0]={difficulties:[3],full_combo:'alljustice',songs:[{id:1,title:'Song'}]};context.scoreRows[3].full_combo='fullcombo';assert.equal(run('trophyProgress(trophy,scoreRows).achieved'),false);context.scoreRows[3].full_combo='alljusticecritical';assert.equal(run('trophyProgress(trophy,scoreRows).achieved'),true);
context.before={songs:[{id:1,title:'Song',difficulties:[{difficulty:3,level_value:14.5,level:'14+'}]}]};context.after={songs:[{id:1,title:'Song',difficulties:[{difficulty:3,level_value:14.7,level:'14+'}]}]};context.scoreRows[3].score=1009000;const diff=run('constantComparison(before,after,scoreRows)');assert.equal(diff.length,1);assert(Math.abs(diff[0].ratingAfter-diff[0].ratingBefore-.2)<1e-9);
assert.equal(run('normalizedAliasText("Ａ Ｊ・中二")'),'aj中二');assert.equal(run('pinyinPro.pinyin("中二",{toneType:"none"})'),'zhong er');

// Constant versions and NEW+ Rating (moved from v151-arcade-charts-commands-browser; AGENTS.md / docs/GAME_RULES.md).
{
 const {run:r}=frontend(['features.js','refactor-domain.js','refactor.js'],{before:vendor}),json=s=>JSON.parse(r('JSON.stringify('+s+')'));
 assert.equal(r('constantVersion'),24527,'default constants are 中二节奏2027');
 // Both version selectors (records and every export dialog) are built by constantVersionOptionsHtml216.
 const options=[...r('constantVersionOptionsHtml216(24527)').matchAll(/<option value="(\d+)"( selected)?>([^<]*)<\/option>/g)];
 assert.equal(options.length,25,'2 current CN + 11 NEW–MATE PLUS + 12 ORIGIN–PL');
 assert.deepEqual(options.slice(0,7).map(m=>Number(m[1])),[24527,23026,25500,25000,24500,24000,23000],'order: 2027, 2026, MATE PLUS, MATE, XVX, XV, VERSE');
 assert.deepEqual(options.slice(0,2).map(m=>m[3]),['中二节奏2027','中二节奏2026']);
 assert.deepEqual(options.filter(m=>m[2]).map(m=>Number(m[1])),[24527],'the selected version is marked');
 // CN 2027 mixes XV + XVX into NEW 20, 2026 mixes LMNP + VERSE; XVX, XV, MATE and MATE PLUS use a single-version pool.
 for(const [version,newVersions,scopeVersion] of [[24527,[24000,24500],24500],[23026,[22500,23000],23000],[24500,[24500],null],[24000,[24000],null],[25000,[25000],null],[25500,[25500],null]]){
  const scope=json(`ratingScope('cn',${version})`);
  assert.deepEqual(scope.newVersions,newVersions,version+' NEW pool');
  if(scopeVersion)assert.equal(scope.version,scopeVersion,version+' library version');
 }
 // NEW+ Rating is linear from 900,000 to 975,000 (c-5 + (s-900000)/15000); PARADISE LOST keeps the old c-3.00 at 925,000.
 assert.ok(Math.abs(r('rating(14,925000,24527)')-(14-5+25000/15000))<1e-9,'NEW+ 925k');
 assert.ok(Math.abs(r('rating(14,950000,24527)')-(14-5+50000/15000))<1e-9,'NEW+ 950k');
 assert.ok(Math.abs(r('rating(15,960000,24527)')-14)<1e-9,'NEW+ 960k on 15.0');
 assert.equal(r('rating(14,925000,15500)'),11,'PARADISE LOST 925k stays c-3.00');
}

// Complete B50 across difficulties, unmatched official records, trophies, same-score comparison, alias search.
{
 const {context,run}=frontend(['features.js'],{fields:{'#minConstant':{value:''},'#maxConstant':{value:''}}});
 const records=[];for(let i=0;i<55;i++)records.push({id:i,level_index:i===0?2:3,score:1009000,rating:18-i*.01,played:true,constant:15,version:i<32?23000:24000});context.fixture=records;
 assert.equal(run('bestSelection(fixture,null,24000).bests.length'),30);assert.equal(run('bestSelection(fixture,null,24000).new_bests.length'),20);
 assert.equal(run('bestSelection(fixture,null,24000).bests[0].level_index'),2,'Expert must remain in complete B50');
 assert.equal(run('fixture.filter(r=>r.level_index===3).filter(r=>new Set([...bestSelection(fixture,null,24000).bests,...bestSelection(fixture,null,24000).new_bests].map(key)).has(key(r))).length'),49,'49/50 issue reproduced by structural filtering');
 assert.equal(run('[...bestSelection(fixture,null,24000).bests,...bestSelection(fixture,null,24000).new_bests].length'),50);
 assert.equal(run('scoreToReach(14,16.15)'),1009000);assert.equal(run('scoreToReach(14,16.16)'),null);assert.equal(run('scoreToReach(14,85,"op","alljustice")'),1010000);assert.equal(run('scoreToReach(14,86,"op")'),null);
 context.trophy={required:[{difficulties:[0,1,2,3],rank:'s',songs:[{id:1,title:'Fixture'}]}]};context.trophyRows=[0,1,2,3].map(d=>({id:1,level_index:d,score:975000,played:true}));assert.equal(run('trophyProgress(trophy,trophyRows).achieved'),true);assert.equal(run('trophyProgress(trophy,trophyRows.slice(1)).achieved'),false,'No green means title is incomplete');context.trophy.required[0].full_combo='alljustice';assert.equal(run('trophyProgress(trophy,trophyRows).achieved'),false);for(const r of context.trophyRows)r.full_combo='alljustice';assert.equal(run('trophyProgress(trophy,trophyRows).achieved'),true);
 context.catalogA={songs:[{id:1,title:'T',difficulties:[{difficulty:3,level_value:14.5,level:'14+'}]}]};context.catalogB={songs:[{id:1,title:'T',difficulties:[{difficulty:3,level_value:14.7,level:'14+'}]}]};context.comparisonScores=[{id:1,level_index:3,score:1009000}];const compared=run('constantComparison(catalogA,catalogB,comparisonScores)');assert.equal(compared.length,1);assert.ok(Math.abs(compared[0].ratingAfter-compared[0].ratingBefore-.2)<1e-8);assert.equal(compared[0].score,1009000);
 run("pinyinData={1:['nu chui','nc']};aliasIndex.set(1,['怒槌']);searchIndex.clear()");assert.equal(run("searchMatch({id:1,title:'怒槌',artist:''},'nuchui')"),true);assert.equal(run("searchMatch({id:1,title:'怒槌',artist:''},'nc')"),true);
 run('catalog={versions:[{version:10000},{version:24000}],songs:[]};charts=fixture.map(r=>({...r,maxOp:(r.constant+3)*5,jacket:r.id}));current={scores:fixture,bests:{bests:fixture.slice(0,30),new_bests:fixture.slice(32,52),selections:[]}};current.bests.bests[0]={id:9999,level_index:2,score:1009000,rating:17,song_name:"Unmatched"};setRows()');assert.equal(run('rows.filter(r=>bestKeys.has(key(r))).length'),50);assert.equal(run('rows.find(r=>r.id===9999).unmatched'),true);
}

// CN XVX constants: NEW 20 takes XV and XVX songs; LUMINOUS PLUS and older have no NEW 20.
{
 const {context,run}=frontend(['features.js','refactor-domain.js','refactor.js']);
 const mockRows = [
   // XVX song (24500)
   { id: 2838, title: '神鳴', level_index: 3, version: 24500, chartVersion: 24500, score: 1009000, constant: 15.4, played: true, rating: 17.55 },
   // XV song (24000)
   { id: 2800, title: 'XV Song', level_index: 3, version: 24000, chartVersion: 24000, score: 1007500, constant: 15.0, played: true, rating: 17.00 },
   // Old song (10000)
   { id: 180, title: '怒槌', level_index: 3, version: 10000, chartVersion: 10000, score: 1006933, constant: 15.4, played: true, rating: 17.2866 },
   // Another old song
   { id: 500, title: 'Old Song 2', level_index: 3, version: 20000, chartVersion: 20000, score: 1008000, constant: 14.8, played: true, rating: 16.85 }
 ];

 context.mockRows = mockRows;
 run(`
 libraryRegion = 'cn';
 constantVersion = 24500;
 rows = mockRows;
 const isLegacy = Number(constantVersion) <= 22500;
 const cnNew = (libraryRegion === 'cn' && !isLegacy) ? [24000, 24500] : (isLegacy ? [] : null);
 b50Selection = bestSelection(rows, null, constantVersion, cnNew);
 `);

 const n20 = run('b50Selection.new_bests');
 const b30 = run('b50Selection.bests');

 assert.equal(n20.length, 2, 'Should pick the 2 XV/XVX songs into NEW 20');
 assert.equal(n20[0].title, '神鳴', 'NEW 20 #1 is 神鳴');
 assert.equal(n20[1].title, 'XV Song', 'NEW 20 #2 is XV Song');
 assert.equal(b30.length, 2, 'OLD 30 picks remaining older songs');
 assert.equal(b30[0].title, '怒槌', 'OLD 30 #1 is 怒槌');

 // When constantVersion <= 22500 (LMN / LMNP)
 run(`
 constantVersion = 22500;
 const isLegacy2 = Number(constantVersion) <= 22500;
 const cnNew2 = (libraryRegion === 'cn' && !isLegacy2) ? [24000, 24500] : (isLegacy2 ? [] : null);
 b50Selection2 = bestSelection(rows, null, constantVersion, cnNew2);
 `);

 const n20Legacy = run('b50Selection2.new_bests');
 const b30Legacy = run('b50Selection2.bests');

 assert.equal(n20Legacy.length, 0, 'Under LMN/LMNP (22500), NEW 20 must be empty');
 assert.equal(b30Legacy.length, 2, 'All eligible songs fall into bests (B30)');
 assert.ok(b30Legacy.every(r => r.version <= 22500), 'Only versions <= 22500 are eligible in legacy');
}

// Score advice: every target gains at least one displayed hundredth; better gains are drawn more often.
{
 const {run}=frontend(['refactor-domain.js','insights-domain.js','tools67.js','interface67.js']);
 run("var row70={id:1,title:'Everything Will Be One',constant:15.4,level_index:3,version:24500,chartVersion:24500,played:true,score:1005736};row70.rating=rating(row70.constant,row70.score);var saved70=JSON.stringify(row70),item70=recommendRating([row70],{region:'cn',version:24500})[0];");
 assert.equal(run('item70.targetScore'),1005750);assert.equal(run('item70.singleGain'),.01);assert.ok(run('item70.gain')>0);assert.equal(run('adviceGainText(item70.singleGain,2)'),'0.01');assert.equal(run('adviceGainText(item70.singleGain)'),'0.01');assert.equal(run('adviceGainText(item70.floor)'),'17.04');assert.equal(run('adviceGainText(item70.targetRating)'),'17.05');assert.equal(run('JSON.stringify(row70)'),run('saved70'));
 run("var nearCap70={...row70,score:1008999};nearCap70.rating=rating(nearCap70.constant,nearCap70.score);var cap70=recommendRating([nearCap70],{region:'cn',version:24500}),allCap70=ratingSongAdvice([nearCap70],{region:'cn',version:24500});");
 assert.equal(run('cap70.length'),1);assert.equal(run('allCap70[0].singleGain'),.01,'17.54 to 17.55 advances one displayed hundredth');
 run("nearCap70.score=1009000;nearCap70.rating=rating(nearCap70.constant,nearCap70.score);var reachedCap70=ratingSongAdvice([nearCap70],{region:'cn',version:24500});");assert.equal(run('reachedCap70[0].singleGain'),0);assert.equal(run('reachedCap70[0].targetScore'),null);
 assert.equal(run('ratingAdviceGain(.019,.011)'),0,'changes within the same displayed hundredth are not gains');assert.equal(run('ratingAdviceGain(.02,.019)'),.01);assert.equal(run('ratingAdviceGain(.019,0)'),.01);
 // Reproducible probability check, independent of UI and public player data.
 run('var seed70=123456789;function rng70(){seed70=(Math.imul(1664525,seed70)+1013904223)>>>0;return seed70/4294967296;}var pair70=[{id:1,singleGain:.01},{id:2,singleGain:.10}],wins70=0;for(var i70=0;i70<10000;i70++)if(randomizeRatingAdvice(pair70,rng70)[0].id===2)wins70++;');
 const wins=run('wins70');assert.ok(wins>8300&&wins<9200,'high gain receives substantially higher probability: '+wins);assert.ok(run('ratingRecommendationWeight(pair70[1])>ratingRecommendationWeight(pair70[0])'));
 run('var mixed70=[...pair70,{id:3,singleGain:0},{id:4,singleGain:null}],ordered70=randomizeRatingAdvice(mixed70,rng70);');assert.equal(run('new Set(ordered70.map(x=>x.id)).size'),4);assert.ok(run('ordered70.slice(0,2).every(x=>x.singleGain>=.01)'));assert.ok(run('ordered70.slice(2).every(x=>!(x.singleGain>=.01))'));
 assert.equal(run('weightedAdviceOrder([],()=>1,rng70).length'),0);assert.equal(run('weightedAdviceOrder(pair70,()=>1,()=>0).length'),2);assert.equal(run('weightedAdviceOrder(pair70,()=>1,()=>1).length'),2);
}

// Random songs: no repeats, and never more than there are.
{
 const {run}=frontend(['refactor-domain.js','insights-domain.js','tools67.js','random68.js'],{before:pageScripts(['score-domain.js'])});
 run('var groups68=Array.from({length:2000},(_,i)=>[{id:i,level_index:2},{id:i,level_index:3}]);');for(let i=0;i<30;i++){run('var picked68=sampleRandomSongs(groups68,50);');assert.equal(run('picked68.length'),50);assert.equal(run('new Set(picked68.map(r=>r.id)).size'),50);}assert.equal(run('sampleRandomSongs([],3).length'),0);assert.equal(run('sampleRandomSongs(groups68.slice(0,2),50).length'),2);
}

// Sort orders: missing values stay last in both directions, 15+ above 15, and MASTER before lower difficulties.
{
 const {context:c,run}=frontend(['refactor-domain.js']);
 c.fixture=[{id:1,level_index:3,level:'14',constant:14,rating:16,score:1007500,op:80,maxOp:85,title:'B'}, {id:2,level_index:3,level:'14+',constant:14.5,rating:17,score:1009000,op:84,maxOp:87.5,title:'C'}, {id:3,level_index:4,level:'15',constant:15,rating:null,score:null,op:null,maxOp:90,title:'A'}];
 for(const [field,asc,desc]of [['rating','1,2,3','2,1,3'],['score','1,2,3','2,1,3'],['op','1,2,3','2,1,3'],['constant','1,2,3','3,2,1'],['level','1,2,3','3,2,1'],['title','3,1,2','2,1,3']]){
  assert.equal(run(`fixture.slice().sort((a,b)=>compareScoreRows(a,b,'${field}','asc')).map(r=>r.id).join(',')`),asc,field+' ascending');
  assert.equal(run(`fixture.slice().sort((a,b)=>compareScoreRows(a,b,'${field}','desc')).map(r=>r.id).join(',')`),desc,field+' descending');
 }
 c.levels=['14','15+','14+','15'];
 assert.equal(run("levels.slice().sort((a,b)=>compareCategoryValues(a,b,'level','desc')).join(',')"),'15+,15,14+,14');
 assert.equal(run("levels.slice().sort((a,b)=>compareCategoryValues(a,b,'level','asc')).join(',')"),'14,14+,15,15+');
 c.constants=['未知定数','14.5','13.5'];
 assert.equal(run("constants.slice().sort((a,b)=>compareCategoryValues(a,b,'constant','asc')).join(',')"),'13.5,14.5,未知定数');
 c.titleRows=[{id:1,constant:13,level_index:3},{id:2,constant:15,level_index:3},{id:3,constant:1,level_index:0},{id:4,constant:null,level_index:3}];
 assert.equal(run("sortTitleEntries(titleRows,'asc',true).map(r=>r.id).join(',')"),'1,2,4,3');
 assert.equal(run("sortTitleEntries(titleRows,'desc',true).map(r=>r.id).join(',')"),'2,1,4,3');
}

// Constant range input for advice: a level covers its whole range.
{
 const {run}=frontend([],{before:readFileSync('src/evolution.js','utf8').match(/^function parseAdviceConstBound.*$/m)[0]}),parseAdviceConstBound=run('parseAdviceConstBound');
 assert.equal(parseAdviceConstBound('14+', false), 14.5, '14+ min should be 14.5');
 assert.equal(parseAdviceConstBound('14+', true), 14.9, '14+ max should be 14.9');
 assert.equal(parseAdviceConstBound('14＋', false), 14.5, '14＋ fullwidth min should be 14.5');
 assert.equal(parseAdviceConstBound('14＋', true), 14.9, '14＋ fullwidth max should be 14.9');
 assert.equal(parseAdviceConstBound('14', false), 14.0, '14 min should be 14.0');
 assert.equal(parseAdviceConstBound('14', true), 14.4, '14 max should be 14.4');
 assert.equal(parseAdviceConstBound('14.7', false), 14.7, '14.7 min should be 14.7');
 assert.equal(parseAdviceConstBound('14.7', true), 14.7, '14.7 max should be 14.7');
 assert.equal(parseAdviceConstBound('13+', false), 13.5, '13+ min should be 13.5');
 assert.equal(parseAdviceConstBound('13+', true), 13.9, '13+ max should be 13.9');
 assert.equal(parseAdviceConstBound('', false), 10.0, 'empty min should be 10.0');
 assert.equal(parseAdviceConstBound('', true), 16.0, 'empty max should be 16.0');
 assert.equal(parseAdviceConstBound('16', true),16.0,'actual default 16 is a precise upper bound');
}

console.log('Passed: B30/N20/candidate grouping, official priority, inverse score boundaries, trophy full-difficulty requirements, AJ/AJC inclusion, version constant comparison, normalized alias and local pinyin conversion, score advice, random songs and sort orders.');
