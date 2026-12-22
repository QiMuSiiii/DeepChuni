import assert from 'node:assert/strict';import fs from 'node:fs';
import {frontend} from './frontend-vm.mjs';
import {frontendSupport67} from './frontend-support67.mjs';
const fields={};for(const id of ['rankFilter','comboFilter','searchInput','minScore','maxScore','minOp','maxOp','minConstant','maxConstant'])fields['#'+id]={value:id==='rankFilter'?'0':''};fields['[name="playStatus"]:checked']={value:'all'};const groups={diff:[],level:[],version:[],genre:[]};
const {run}=frontend(['features.js','refactor-domain.js','refactor.js'],{fields,groups});
run(`rows=[
 {id:1,level_index:3,level:'11',maxOp:70,op:65,score:1000000,full_combo:'fullcombo'},
 {id:1,level_index:4,level:'14',maxOp:85,op:82,score:1009000,full_combo:'alljustice'},
 {id:2,level_index:3,level:'11',maxOp:72,op:71,score:1009500,full_combo:'alljustice'},
 {id:2,level_index:4,level:'14',maxOp:90,op:70,score:1000000,full_combo:'fullcombo'},
 {id:3,level_index:2,level:'10',maxOp:65,op:0,score:null,full_combo:null},
 {id:3,level_index:3,level:'13',maxOp:80,op:0,score:null,full_combo:null},
 {id:4,level_index:3,level:'11',maxOp:70,op:70,score:1010000,full_combo:'alljusticecritical'},
 {id:4,level_index:4,level:'13',maxOp:80,op:70,score:1000000,full_combo:'fullcombo'},
 {id:5,level_index:3,level:'11',maxOp:80,op:79,score:1009000,opLocked:true,full_combo:'alljustice'}
].map(r=>({...r,title:'Fixture '+r.id,played:r.score!=null,rank:r.score==null?null:undefined,version:24000}));`);
groups.level=['11'];groups.diff=['3'];run('var level101=calculateProgress(filteredProgressRows(),true)');assert.equal(run('level101.n'),1);assert.equal(run('level101.ac'),1);assert.equal(run('level101.cc'),1);assert.equal(run('level101.ajc'),0);assert.equal(run('level101.op'),71);assert.equal(run('level101.max'),72);assert.equal(run('level101.counts.sssp'),1);
assert.equal(run('filteredProgressRows()[0].id'),2,'higher actual OP MAS remains valid even when ULT exists');
groups.level=[];groups.diff=[];run('var full101=calculateProgress(filteredProgressRows(),true)');assert.equal(run('full101.n'),4);assert.equal(run('full101.op'),223);assert.equal(run('full101.max'),335);assert.equal(run('full101.ajc'),0,'tie chooses one representative rather than counting both lamps');assert.equal(run('full101.ac'),2);assert.equal(run('full101.unplayed'),1);
run("var per101=groupedCohorts(filteredProgressCharts(),'level').map(([id,g])=>[id,calculateProgress(playerOPContributionRows101(g,rows),true)]);");assert.equal(run("per101.find(([id])=>id==='11')[1].n"),1);assert.equal(run("per101.find(([id])=>id==='10')[1].n"),0);assert.equal(run("per101.find(([id])=>id==='14')[1].n"),1);
run("opAggregation='total';var total101=calculateProgress(filteredProgressRows(),false)");assert.equal(run('total101.n'),9);assert.equal(run('total101.max'),612);assert.equal(run('total101.op'),428);

// Lower-difficulty-higher-OP inversions and the "counted toward player OP" rule, run on the real functions in
// src/refactor.js alone and with src/performance85.js (the O(1) lookups the site loads on top). Moved from
// v85_performance (3000-chart parity) and v146-custom-rating-op-inversion-browser (inversion pairs).
const opRuleContext=fast=>frontend([...['features.js','refactor-domain.js','refactor.js'],...(fast?['performance85.js']:[])],{fields}).run;
const opRuleResults=[];
for(const fast of [false,true]){
 const r=opRuleContext(fast),label=fast?'with performance85':'refactor.js only';
 assert.equal(r('String(detectScoreInversion).includes("getSongChartIndex85")'),fast,label+': performance85 override is '+(fast?'active':'absent'));
 const sweep=JSON.parse(r(`(()=>{
  const sample=[];
  for(let sid=1;sid<=1000;sid++){
   sample.push({id:sid,level_index:2,op:80+(sid%11),constVal:13.5,maxOp:100,opLocked:false,title:'S'+sid});
   sample.push({id:sid,level_index:3,op:sid%5===0?79:84,constVal:14.5,maxOp:110,opLocked:false,title:'S'+sid});
   sample.push({id:sid,level_index:4,op:sid%7===0?78:85,constVal:15,maxOp:120,opLocked:sid%13===0,title:'S'+sid});
  }
  // Reference: a song counts once, through its highest-OP unlocked chart (ties: higher maxOp, then higher difficulty).
  const brute=x=>{if(!isPlayerOPChart(x)||x.opLocked)return false;const same=sample.filter(y=>y.id===x.id&&isPlayerOPChart(y)&&!y.opLocked).sort((a,b)=>b.op-a.op||b.maxOp-a.maxOp||b.level_index-a.level_index);return same[0]?.level_index===x.level_index;};
  let mismatches=0,counted=0,inversions=0;const types={};
  for(const x of sample){const c=isChartCountedInPlayerOP(x,sample);if(c!==brute(x))mismatches++;if(c)counted++;const inv=detectScoreInversion(x,sample);if(inv){inversions++;types[x.id+':'+x.level_index]=inv.type;}}
  return JSON.stringify({mismatches,counted,inversions,t5e:types['5:2'],t5m:types['5:3'],t7u:types['7:4']});
 })()`));
 assert.equal(sweep.mismatches,0,label+': counted-in-player-OP matches the reference on all 3000 charts');
 assert.ok(sweep.inversions>100,label+': inversions found in the sweep');
 assert.equal(sweep.t5e,'exp_over_mas',label);assert.equal(sweep.t5m,'exp_over_mas',label);assert.equal(sweep.t7u,'mas_over_ult',label);
 const pairs=JSON.parse(r(`(()=>{
  const synth=[
   {id:1001,level_index:0,op:20,maxOp:25,played:true,score:1000000,constant:3,unmatched:false},
   {id:1001,level_index:1,op:0,maxOp:40,played:false,score:null,constant:6,unmatched:false},
   {id:1001,level_index:2,op:0,maxOp:60,played:false,score:null,constant:10,unmatched:false},
   {id:1001,level_index:3,op:86.5,maxOp:87.5,played:true,score:1009500,constant:14.5,unmatched:false},
   {id:1002,level_index:2,op:60,maxOp:65,played:true,score:1009000,constant:11,unmatched:false},
   {id:1002,level_index:3,op:85.63,maxOp:87,played:true,score:1009587,constant:14.4,unmatched:false},
   {id:1002,level_index:4,op:85.255,maxOp:90,played:true,score:1009006,constant:15,unmatched:false},
   {id:1003,level_index:2,op:65.5,maxOp:67.5,played:true,score:1009200,constant:11.5,unmatched:false},
   {id:1003,level_index:3,op:0,maxOp:88,played:false,score:null,constant:14.6,unmatched:false},
   {id:1004,level_index:1,op:42.5,maxOp:45,played:true,score:1009000,constant:7,unmatched:false},
   {id:1004,level_index:3,op:30,maxOp:85,played:true,score:975000,constant:14,unmatched:false}
  ];
  const idx=lowerDiffHigherOPIndex146(synth),pick=id=>idx.get(id)&&{low:idx.get(id).lowChart.level_index,high:idx.get(id).highChart.level_index,short:idx.get(id).short};
  return JSON.stringify({size:idx.size,has1001:idx.has(1001),a:pick(1002),b:pick(1003),c:pick(1004),ult:lowerDiffHigherOPInfo146({id:1002,level_index:5},synth)});
 })()`));
 assert.equal(pairs.size,3,label);assert.equal(pairs.has1001,false,label+': a higher-difficulty chart with more OP is not an inversion');
 assert.deepEqual([pairs.a.low,pairs.a.high],[3,4],label);assert.match(pairs.a.short,/紫超黑/);
 assert.deepEqual([pairs.b.low,pairs.b.high],[2,3],label);assert.match(pairs.b.short,/红超紫/);
 assert.deepEqual([pairs.c.low,pairs.c.high],[1,3],label);assert.match(pairs.c.short,/黄超紫/);
 assert.equal(pairs.ult,null,label+': WORLD\'S END has no inversion');
 opRuleResults.push({label,...sweep});
}
assert.deepEqual(opRuleResults[0].counted,opRuleResults[1].counted,'performance85 keeps the same counted set');assert.equal(opRuleResults[0].inversions,opRuleResults[1].inversions,'performance85 keeps the same inversions');

// OP of one chart: score boundaries, FC/AJ/AJC bonuses, truncation; totals: locked charts, one chart per song.
{
 const {run}=frontend();
 for(const [score,expected] of [[974999,64.95],[975000,65],[999999,69.995],[1000000,70],[1004999,72.495],[1005000,72.5],[1007499,74.995],[1007500,75],[1007501,75],[1009000,77.25],[1009999,78.745],[1010000,80]]){
  assert.equal(run(`power(13,${score},null)`),expected,'score boundary '+score);
 }
 assert.equal(run('power(13,1007501,"fullcombo")'),75.5);
 assert.equal(run('power(13,1007501,"alljustice")'),76);
 assert.equal(run('power(13,1010000,"alljusticecritical")'),80);
 assert.equal(run('power(13,1010001,null)'),null);
 assert.equal(run('power(13,null,null)'),null);
 assert.equal(run('opFixed(99.99999)'), '99.99');
 assert.equal(run('opFixed(0.3)'), '0.30');
 assert.equal(run('opFixed(-1.597,4)'), '-1.5970');
 assert.equal(run('opFixed(sumOP(Array(10000).fill(power(13,1007501,null))))'),'750000.00');
 run('fixture=[{id:1,level_index:3,score:1009000,played:true,op:77.25,maxOp:80},{id:1,level_index:4,played:false,score:null,op:0,maxOp:90,opLocked:true},{id:2,level_index:3,played:false,op:0,maxOp:75}];stats=calculateOP(fixture,true);audit=opAuditEntries(fixture)');
 assert.equal(run('stats.op'),77.25);
 assert.equal(run('stats.max'),155,'locked higher chart must not inflate the denominator');
 assert.equal(run('stats.lockedCharts'),1);
 assert.equal(run('audit[1].selectedMax'),false);
 assert.match(run('audit[1].reason'),/未解禁/);
 assert.equal(run('sumOP(audit.filter(r=>r.selectedMax).map(r=>r.maxOp))'),155);
 assert.equal(run('chartOPLocked({id:1,level_index:4},null,{})'),false,'unplayed is not locked');
 assert.equal(run('chartOPLocked({id:1,level_index:4},null,{opExcludedCharts:["1:4"]})'),true);
 assert.equal(run('chartOPLocked({id:1,level_index:4},{score:1009000},{opExcludedCharts:["1:4"]})'),true,'ticket play is not permanent unlock');
 assert.equal(run('chartOPLocked({id:1,level_index:4},null,{opExcludedCharts:["2:4"]})'),false,'exclusions remain source specific');
 assert.equal(run('chartOPLocked({id:1,level_index:4},{unlocked:false},{})'),true);
 run('netFixture=[{id:10,level_index:3,op:80,maxOp:90},{id:10,level_index:2,op:85,maxOp:85},{id:10,level_index:5,op:100,maxOp:100}];netStats=calculateOP(netFixture,"net");netAudit=opAuditEntries(netFixture,true)');
 assert.equal(run('netStats.op'),85,'player OP includes EXPERT when it has more OP');
 assert.equal(run('netStats.max'),90,'NET theoretical winner stays independent');
 assert.equal(run('netStats.personal'),true);
 assert.equal(run('calculateOP(netFixture,true).op'),85,'all player OP aliases agree');
 assert.equal(run('netAudit[1].selectedOP'),true);
 assert.equal(run('netAudit[0].selectedMax'),true);
 assert.equal(run('netAudit[2].selectedOP'),false,'WORLD’S END never contributes to NET OP');
 assert.equal(run('sumOP(netAudit.filter(r=>r.selectedOP).map(r=>r.op))'),run('netStats.op'));
}

// Each chart is cut to the .005 grid before totals are added.
{
 const {context:c,run}=frontend(['features.js','refactor-domain.js','refactor.js']);
 // Two .0045 residuals must both be discarded before the song totals are added.
 run('rows=[1,2].map(id=>({id,level_index:3,op:power(13,1007503,null),maxOp:80,played:true}));stats=calculateOP(rows,"net")');
 assert.equal(run('stats.op'),150);
 assert.equal(run('stats.max'),160);
 assert.equal(run('power(13,1007503,null)'),75);
 assert.equal(run('power(13,1007504,null)'),75.005);
 assert.equal(run('scoreToReach(13,75.001,"op")'),1007504,'inverse search must honor chart quantization');
 // Every score around each rating knot lies on the .005 OP grid and is monotone.
 for(const boundary of [975000,1000000,1005000,1007500,1009000,1010000]){
  c.boundary=boundary;
  const powers=run('Array.from({length:15},(_,i)=>Math.min(1010000,boundary+i-7)).map(s=>power(13.7,s,"alljustice"))');
  for(let i=0;i<powers.length;i++){
   assert(Math.abs(powers[i]*200-Math.round(powers[i]*200))<1e-8);
   if(i)assert(powers[i]>=powers[i-1]);
  }
 }
 assert.equal(run('opFixed(sumOP([80.005,80.01]))'),'160.01','a half-cent aggregate is truncated, not rounded');
}

// The exported per-chart audit adds up to the totals; an older official B50 never replaces a newer score.
{
 const {context:c,run}=frontend(['features.js','refactor-domain.js','refactor.js'],{before:frontendSupport67});
 c.fixture=[{id:1,level_index:3,op:81.1235,maxOp:85,played:true},{id:1,level_index:4,op:80,maxOp:90,played:true},{id:2,level_index:3,op:73.6782,maxOp:75,played:true},{id:2,level_index:2,op:74,maxOp:74,played:true},{id:3,level_index:3,op:50,maxOp:null,played:true},{id:4,level_index:3,op:0,maxOp:65,played:false}];
 run('rows=fixture;audit=opAuditEntries(rows);stats=calculateOP(rows,true)');
 assert.equal(run('audit.filter(r=>r.selectedOP).length'),3);
 assert.equal(run('audit.filter(r=>r.selectedMax).length'),3);
 assert.equal(run('sumOP(audit.filter(r=>r.selectedOP).map(r=>r.op))'),run('stats.op'));
 assert.equal(run('sumOP(audit.filter(r=>r.selectedMax).map(r=>r.maxOp))'),run('stats.max'));
 assert.equal(run('audit[0].selectedOP'),true);assert.equal(run('audit[0].selectedMax'),false);assert.equal(run('audit[1].selectedMax'),true);
 assert.equal(run('audit[3].selectedOP'),true);assert.equal(run('audit[4].selectedOP'),false);
 assert.equal(run('opFixed(97.8599904670304)'), '97.85');
 assert.equal(run('fixed(16.15999)'), '16.15','Rating display still truncates');
 // An older official B50 response must not replace the canonical all-scores record.
 run('catalog={meta:{version:24000},versions:[{version:24000}]};charts=[{id:10,title:"Fixture",constant:14,maxOp:85,level_index:3,chartVersion:23000}];current={key:"fixture",player:{},scores:[{id:10,level_index:3,score:1009500,full_combo:"alljustice"}],bests:{bests:[{id:10,level_index:3,score:1008500,full_combo:"fullcombo"}],new_bests:[]}};setRows()');
 assert.equal(run('rows[0].score'),1009500);assert.equal(run('rows[0].full_combo'),'alljustice');assert.equal(run('rows[0].op'),84);
}

// Difficulty, level and version filters keep a song only through the chart that counts for it.
{
 const groups={diff:[],level:[],version:[],genre:[]},{run}=frontend(['features.js','refactor-domain.js','refactor.js'],{groups,fields:{...fields,'#progress':{innerHTML:''},'#scopeNote':{textContent:''}}});
 run("rows=[{id:1,title:'Scoped fixture',level_index:2,level:'14',constant:14.4,score:1009877,full_combo:'alljustice',maxOp:87,version:23000,played:true},{id:1,title:'Scoped fixture',level_index:3,level:'15+',constant:15.6,score:1005500,full_combo:'fullcombo',maxOp:93,version:24000,played:true}].map(r=>({...r,op:power(r.constant,r.score,r.full_combo)}));var allScope71=calculateProgress(filteredProgressRows(),true);");
 assert.equal(run('allScope71.opSongs'),1);assert.equal(run('allScope71.op'),86.565);assert.equal(run('allScope71.max'),93);
 groups.diff=['2'];run('var red71=calculateProgress(filteredProgressRows(),true);');assert.equal(run('red71.opSongs'),1);assert.equal(run('red71.op'),86.565);assert.equal(run('red71.max'),87);
 groups.diff=['3'];run('var purple71=calculateProgress(filteredProgressRows(),true);');assert.equal(run('purple71.opSongs'),0);assert.equal(run('purple71.n'),0);assert.equal(run('purple71.cc'),0);assert.equal(run('purple71.max'),0);
 groups.diff=[];groups.level=['15+'];assert.equal(run('filteredProgressRows().length'),0);groups.level=[];groups.version=['24000'];assert.equal(run('filteredProgressRows().length'),0);groups.version=[];
 run('var independentGroups71=groupedCohorts(filteredProgressCharts(),\'diff\').map(([id,charts])=>[id,calculateProgress(playerOPProgressRows(charts),true)]);');assert.equal(run('independentGroups71.length'),2);assert.ok(run('independentGroups71.every(([id,s])=>s.opSongs===1&&s.n===1)'),'one song can contribute independently to both difficulty folders');
 run("opAggregation='total';var total71=calculateProgress(filteredProgressRows(),false);");assert.equal(run('total71.n'),2);assert.equal(run('total71.max'),180);assert.ok(Math.abs(run('total71.op')-173.065)<1e-9);
}

// Filters, folders and lamps use the chart that counts; the theoretical maximum stays independent.
{
 const groups={diff:[],level:[],version:[],genre:[]},{context:c,run}=frontend(['features.js','refactor-domain.js','refactor.js'],{groups,fields});
 // v101: scoped composition retains only actual player OP contributors.
 c.fixture=[{id:1,title:'Halcyon',genre:'其他游戏',level_index:3,level:'14+',version:10000,maxOp:87,op:83,played:true,score:1008000,full_combo:'alljustice'}, {id:1,title:'Halcyon',genre:'其他游戏',level_index:4,level:'15',version:22000,maxOp:90,op:85,played:true,score:1009000,full_combo:'fullcombo'}, {id:2,title:'Other',genre:'原创',level_index:3,level:'14+',maxOp:87,op:86,played:true,score:1009500,full_combo:'alljustice'}];
 run('rows=fixture;opAggregation="player";cohort=filteredProgressRows();levelGroups=groupedCohorts(cohort,"level")');
 assert.equal(run('cohort.length'),2);assert.equal(run('cohort.filter(r=>r.id===1)[0].level_index'),4);assert.equal(run('calculateProgress(cohort,true).n'),2);
 assert.equal(run('levelGroups.find(([v])=>v==="14+")[1].some(r=>r.id===1)'),false);assert.equal(run('groupedCohorts(cohort,"diff").find(([v])=>v==="3")[1].length'),1);
 groups.level=['14+'];assert.equal(run('filteredProgressRows().some(r=>r.id===1)'),false);groups.level=[];groups.diff=['3'];assert.equal(run('filteredProgressRows().some(r=>r.id===1)'),false);groups.diff=[];
 // Lamps and folder navigation likewise select representatives inside that scope.
 fields['#comboFilter'].value='aj';assert.equal(run('filteredProgressRows().some(r=>r.id===1)'),false);fields['#comboFilter'].value='';
 run('goalKeys=new Set(["1:3"])');assert.equal(run('filteredProgressRows().length'),0);run('goalKeys=null');
 // Total mode retains every chart and filters them normally.
 run('opAggregation="total"');assert.equal(run('filteredProgressRows().length'),3);groups.level=['14+'];assert.equal(run('filteredProgressRows().length'),2);groups.level=[];
 // Winner category and independent denominator must not change total player OP.
 c.independent=[{id:7,level_index:3,level:'14+',maxOp:87,op:86,played:true,score:1009900},{id:7,level_index:4,level:'15',maxOp:90,op:82,played:true,score:1005000}];
 run('projected=playerOPProgressRows(independent)');assert.equal(run('projected[0].level_index'),3);assert.equal(run('projected[0].maxOp'),90);assert.equal(run('calculateOP(projected,true).op'),run('calculateOP(independent,true).op'));assert.equal(run('calculateOP(projected,true).max'),run('calculateOP(independent,true).max'));
 // Unplayed/unknown songs still have one representative; locks and WE stay excluded.
 c.edge=[{id:8,level_index:3,maxOp:80,op:0,played:false},{id:8,level_index:4,maxOp:90,op:0,played:false},{id:9,level_index:3,maxOp:85,op:null,played:true},{id:9,level_index:4,maxOp:90,op:0,played:false},{id:10,level_index:3,maxOp:90,op:89,opLocked:true},{id:10,level_index:5,maxOp:100,op:100},{id:11,level_index:3,maxOp:null,op:null,played:true}];
 run('projected=playerOPProgressRows(edge)');assert.equal(run('projected.length'),3);assert.equal(run('projected.find(r=>r.id===8).level_index'),4);assert.equal(run('calculateOP(projected,true).missing'),true);assert.equal(run('calculateOP(projected,true).unknownConstants'),1);assert.equal(run('calculateOP(projected,true).max'),180);
 // Equal OP deterministically prefers the higher theoretical limit/difficulty.
 assert.equal(run('playerOPProgressRows([{id:12,level_index:3,maxOp:85,op:80},{id:12,level_index:4,maxOp:90,op:80}])[0].level_index'),4);
}

// A filtered total is only compared with the full total when both cover the same songs.
{
 const {run}=frontend(['refactor-domain.js','insights-domain.js','tools67.js','interface67.js']);
 // Exact screenshot numbers: identical displayed percent does not imply identical scope.
 assert.equal(run('opFixed(115053.77/117483*100)'),'97.93');assert.equal(run('opFixed(114967.21/117390*100)'),'97.93');
 // The screenshot totals display two decimals; 0.005-OP precision is retained for gaps.
 assert.equal(run('calcNext001Gap(115053.775,117483).gap'),'9.075');assert.equal(run('calcNext001Gap(114967.21,117390).gap'),'4.556');
 run("var scope70=[{id:1,level_index:2,op:86.56,maxOp:90,played:true},{id:1,level_index:3,op:85,maxOp:93,played:true},{id:2,level_index:3,op:80,maxOp:85,played:true}];var reps70=playerOPProgressRows(scope70),filtered70=reps70.filter(r=>r.level_index>=3),stats70=calculateProgress(filtered70,true),compare70=compareOPScope(stats70,scope70);");
 assert.equal(run('compare70.same'),false);assert.equal(run('stats70.opSongs'),1);assert.equal(run('compare70.full.opSongs'),2);assert.equal(run('compareOPScope(calculateProgress(reps70,true),scope70).same'),true);assert.equal(run('compareOPScope(calculateProgress(scope70,false),scope70).same'),false);
}

// Breakdown of a scoped total against the full one, and the theoretical-score lightning markup.
{
 const {run}=frontend(['theory71.js']);
 // Explicit test fixture: the song stays present when EXP is replaced by MAS.
 run("var all71=[{id:1,title:'Local fixture',level_index:2,op:86.565,maxOp:87,played:true},{id:1,title:'Local fixture',level_index:3,op:86.5,maxOp:93,played:true},{id:2,title:'Other fixture aggregate',level_index:3,op:114967.21,maxOp:117390,played:true}];var scoped71=playerOPProgressRows(all71.filter(r=>r.level_index===3)),stats71=calculateProgress(scoped71,true),full71=calculateOP(all71,true),break71=opScopeBreakdown(stats71,all71,scoped71);");
 assert.equal(run('stats71.opSongs'),2);assert.equal(run('full71.opSongs'),2);assert.equal(run('stats71.max'),run('full71.max'));assert.equal(run('break71.replaced.length'),1);assert.equal(run('break71.omitted.length'),0);assert.ok(Math.abs(run('break71.opDelta')-.065)<1e-7);assert.ok(Math.abs(run('break71.fullGap')-9.0752)<1e-7);assert.ok(Math.abs(run('break71.filteredGap')-9.1402)<1e-7);assert.ok(Math.abs(run('break71.filteredGap-break71.opDelta+break71.maxDelta*break71.targetPct/100-break71.fullGap'))<1e-7);
 assert.equal(run('opScopeBreakdown(calculateProgress(playerOPProgressRows(all71),true),all71,all71)'),null);assert.equal(run('opScopeBreakdown(calculateProgress(all71,false),all71,all71)'),null);
 const markup=run('theoryStormMarkup()');assert.match(markup,/aria-hidden="true"/);assert.equal((markup.match(/class="theory-bolt /g)||[]).length,3);assert.equal((markup.match(/class="theory-particle"/g)||[]).length,6);assert.ok(!/<button|<a |<canvas|<script/.test(markup));
}

// EXPERT can be the chart that counts; Rating and OP calculators reject invalid input.
{
 const fields=Object.fromEntries(['ratingConstant','ratingScore','ratingResult','calcConstant','calcScore','calcCombo','calcResult'].map(id=>['#'+id,{value:'',textContent:'',innerHTML:''}]));
 const {context:c,run}=frontend(['features.js','refactor-domain.js','refactor.js'],{fields});
 // Daphnis regression: EXP wins earned OP while MAS still wins theoretical OP.
 run(`fixture=[{id:1,level_index:2,op:86.565,maxOp:87,played:true},{id:1,level_index:3,op:85.04,maxOp:93,played:true},{id:1,level_index:4,op:100,maxOp:100,opLocked:true},{id:1,level_index:5,op:200,maxOp:200}];stats=calculateOP(fixture,true);audit=opAuditEntries(fixture)`);
 assert.equal(run('stats.op'),86.565);assert.equal(run('stats.max'),93);
 assert.equal(run('audit[0].selectedOP'),true);assert.equal(run('audit[1].selectedMax'),true);
 assert.equal(run('audit[2].selectedOP'),false);assert.equal(run('audit[3].selectedOP'),false);
 // Display boundary from the previously established aggregate; not a new account fetch.
 assert.equal(run('opFixed(sumOP([114884.61,stats.op]))'),'114971.17');
 assert.equal(run('opFixed(sumOP([114884.61,stats.op])/sumOP([117390,stats.max])*100)'),'97.86');
 for(const difficulty of [0,1,2,3,4]){c.difficulty=difficulty;assert.equal(run('calculateOP([{id:1,level_index:difficulty,op:10,maxOp:20}],true).op'),10);}
 fields['#ratingConstant'].value='15';fields['#ratingScore'].value='1007500';run('ratingCalculator()');assert.match(fields['#ratingResult'].innerHTML,/17\.0000/);
 fields['#ratingScore'].value='1009000';run('ratingCalculator()');assert.match(fields['#ratingResult'].innerHTML,/17\.1500/);
 fields['#ratingScore'].value='1010000';run('ratingCalculator()');assert.match(fields['#ratingResult'].innerHTML,/17\.1500/);
 for(const invalid of ['', '-1','1010001','1009000.5','not-a-score']){fields['#ratingScore'].value=invalid;run('ratingCalculator()');assert.match(fields['#ratingResult'].textContent,/有效/);}
 fields['#calcConstant'].value='15';fields['#calcScore'].value='';run('calculator()');assert.match(fields['#calcResult'].textContent,/有效/);
 assert.equal(run('recordsView'),'all');assert.equal(run('isPersonalScope(defaultCategory())'),true);
}

// Home page and score overview show the same OP, computed from the scores.
{
 // Minimal element for code paths that build nodes (v197 onboarding, v198 popovers); the test reads innerHTML only.
 function fakeElement(){const el={innerHTML:'',textContent:'',dataset:{},style:{},hidden:false,classList:{add(){},remove(){},toggle(){},contains:()=>false},setAttribute(){},getAttribute:()=>null,removeAttribute(){},appendChild:x=>x,append(){},prepend(){},remove(){},insertAdjacentHTML(){},insertAdjacentElement(){},querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){},closest:()=>null};return el;}
 const fields=Object.fromEntries(['profilePage','editProfile','editAvatar','homeSync','playerRating','playerRatingTier','achievementConsole','overview'].map(id=>['#'+id,Object.assign(fakeElement(),{innerHTML:'',dataset:{}})]));
 const {run}=frontend(['features.js','refactor-domain.js','trophies109.js','refactor.js'],{before:frontendSupport67,fields,globals:{localStorage:{getItem:k=>k==='chuni-op-mode'?'"net"':null},document:{querySelector:s=>fields[s]||null,querySelectorAll:()=>[],addEventListener:()=>{},createElement:fakeElement}}});
 assert.equal(run('opAggregation'),'player','legacy mode normalizes to the unified player mode');
 run(`rows=[
  {id:1,title:'Alpha',level_index:3,score:1007503,constant:13,op:power(13,1007503,null),maxOp:80,played:true},
  {id:1,title:'Alpha',level_index:4,score:1007504,constant:13,op:power(13,1007504,null),maxOp:80,played:true},
  {id:1,title:'Alpha',level_index:2,score:1010000,constant:16,op:999,maxOp:1000,played:true},
  {id:2,title:'Beta',level_index:3,score:1009000,constant:14,op:power(14,1009000,'alljustice'),maxOp:85,played:true},
  {id:2,title:'Beta',level_index:4,score:1000000,constant:15,op:power(15,1000000,null),maxOp:90,played:true},
  {id:3,title:'Only EXP',level_index:2,op:999,maxOp:1000,played:true},
  {id:4,title:'Locked',level_index:4,op:999,maxOp:1000,opLocked:true},
  {id:5,title:'Retired',level_index:3,op:999,maxOp:1000,unmatched:true}
 ];charts=rows;stats=calculateOP(rows,true);audit=opAuditEntries(rows)`);
 assert.equal(run('stats.opSongs'),3);
 assert.equal(run('stats.op'),2081.25);
 assert.equal(run('stats.max'),2090);
 assert.equal(run('audit.filter(r=>r.selectedOP&&r.level_index<3).length'),2);
 assert.equal(run('audit[0].selectedOP'),false);assert.equal(run('audit[1].selectedOP'),false);
 assert.equal(run('audit[3].selectedOP'),true);assert.equal(run('audit[4].selectedMax'),true);
 assert.equal(run('sumOP(audit.filter(r=>r.selectedOP).map(r=>r.op))'),run('stats.op'));
 assert.equal(run('sumOP(audit.filter(r=>r.selectedMax).map(r=>r.maxOp))'),run('stats.max'));
 run(`siteUser={id:'fixture'};current={key:'fixture',sourceId:'fixture',time:0,player:{name:'Fixture',rating:16,rating_possession:'normal',over_power:1234.56,over_power_progress:99.99},scores:[],meta:{provider:'Fixture',readAt:'2026-01-01T00:00:00Z'}};opAggregation='total';profileScopedMetrics=()=>({op:calculateOP(allPlayerOPRows(),true),rating:{value:16,oldCount:30,newCount:20}});renderHome()`);
 let primary=fields['#profilePage'].innerHTML.match(/class="compact-op">([\s\S]*?)<\/div>/)[1];
 assert.match(primary,/2081\.25 \/ 2090\.00/);assert.match(primary.replace(/<[^>]+>/g,''),/玩家 OP\??：/); // v198 puts a help button between label and colon
 assert.doesNotMatch(primary,/1234\.56/,'profile computes from scores, not source counter');
 assert.doesNotMatch(fields['#profilePage'].innerHTML,/op-reconcile|OP 对账/,'profile audit removed');
 run(`
  const reportedOP=calculateOP([{id:1,level_index:3,op:115051.06,maxOp:117487}],true);
  profileScopedMetrics=()=>({op:reportedOP,rating:{value:16,oldCount:30,newCount:20}});
  renderHome();
  renderOverview({...reportedOP,n:1,played:1});
 `);
 assert.match(fields['#profilePage'].innerHTML,/115051\.06 \/ 117487\.00/);
 assert.match(fields['#profilePage'].innerHTML,/<strong>97\.92<small>%<\/small><\/strong>/);
 assert.match(fields['#overview'].innerHTML,/<strong\b[^>]*>97\.92<span>%<\/span><\/strong>/);
 const page=fs.readFileSync('src/page.html','utf8');
 assert.doesNotMatch(page,/name="opAggregation" value="net"/);
}

// Player OP is the default, also after a reset.
{
 const domElements = {};
 function getEl(sel) {
   if (!domElements[sel]) {
     domElements[sel] = {
       innerHTML: '',
       textContent: '',
       value: '',
       checked: false,
       disabled: false,
       hidden: false,
       style: {},
       dataset: {},
       classList: {
         contains: (cls) => false,
         add: () => {},
         remove: () => {},
         toggle: () => {}
       },
       setAttribute: () => {},
       getAttribute: () => null,
       focus: () => {},
       onclick: null,
       onchange: null,
       querySelectorAll: () => [],
       querySelector: () => null
     };
   }
   return domElements[sel];
 }
 const {run}=frontend(['features.js','refactor-domain.js','refactor.js'],{before:frontendSupport67,globals:{setTimeout(){},clearTimeout(){},localStorage:{getItem:()=>null,setItem(){}},sessionStorage:{getItem:()=>null,setItem(){}},document:{querySelector:getEl,querySelectorAll:()=>[],addEventListener(){},body:getEl('body')}}});
 run(`
 setupOPMode();
 `);
 // The later v65 request explicitly changed the default to player OP.
 assert.equal(run('opAggregation'), 'player', 'v65+ defaults to player OP; total remains selectable');

 run(`
 reset(false);
 `);
 assert.equal(run('opAggregation'), 'player', 'After reset, v65+ keeps the requested player OP default');
}

// Distance to the next displayed hundredth of a percent.
{
 const {run}=frontend(),calcNext001Gap=run('calcNext001Gap');
 const gapTest = calcNext001Gap(115053.77, 117483.00);
 assert.ok(gapTest, 'gapTest should exist');
 assert.equal(gapTest.achieved, false);
 assert.equal(gapTest.nextPct, '97.94');
 assert.equal(gapTest.gap, '9.080');

 const completeGap = calcNext001Gap(117483.00, 117483.00);
 assert.equal(completeGap.achieved, true);
}

// Rank bar: SSS+ and SSS have their own rainbow styles.
{
 const {run}=frontend();
 const bar=run("rankSegments({n:4,counts:{sssp:2,sss:1,ssp:1,ss:0,sp:0,s:0}})");
 assert.match(bar,/vibrant-rainbow prismatic sssp/);assert.match(bar,/soft-rainbow sss/);
}

console.log('PASS op-rules: which chart counts, inversions, filters and folders, totals and maxima, audit, and display.');
