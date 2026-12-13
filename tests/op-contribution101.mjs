import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const fields={};for(const id of ['rankFilter','comboFilter','searchInput','minScore','maxScore','minOp','maxOp','minConstant','maxConstant'])fields['#'+id]={value:id==='rankFilter'?'0':''};fields['[name="playStatus"]:checked']={value:'all'};const groups={diff:[],level:[],version:[],genre:[]};
const ctx=vm.createContext({console,localStorage:{getItem:()=>null},setTimeout,clearTimeout,document:{querySelector:s=>fields[s]||null,querySelectorAll:s=>{const m=s.match(/^\[data-group="(\w+)"\]:checked$/);return m?(groups[m[1]]||[]).map(value=>({value})):[]},addEventListener:()=>{}}}),app=fs.readFileSync('src/app.js','utf8');
vm.runInContext(fs.readFileSync('src/domain.js','utf8')+'\n'+app.slice(0,app.indexOf("$('#bindBtn').onclick="))+'\n'+['features.js','refactor-domain.js','refactor.js'].map(x=>fs.readFileSync('src/'+x,'utf8')).join('\n').replace('\ninit();',''),ctx);const run=s=>vm.runInContext(s,ctx);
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
const opRuleContext=fast=>{
 const c=vm.createContext({console,localStorage:{getItem:()=>null},setTimeout,clearTimeout,document:{querySelector:s=>fields[s]||null,querySelectorAll:()=>[],addEventListener:()=>{}}});
 vm.runInContext(fs.readFileSync('src/domain.js','utf8')+'\n'+app.slice(0,app.indexOf("$('#bindBtn').onclick="))+'\n'+['features.js','refactor-domain.js','refactor.js'].map(x=>fs.readFileSync('src/'+x,'utf8')).join('\n').replace('\ninit();','')+(fast?'\n'+fs.readFileSync('src/performance85.js','utf8'):''),c);
 return s=>vm.runInContext(s,c);
};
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
fs.mkdirSync('.work/validation/v101',{recursive:true});fs.writeFileSync('.work/validation/v101/op-contribution.json',JSON.stringify({status:'PASS',fixtureOnly:true,checks:['Lv11 MAS excluded when actual contributing ULT is outside level','MAS inversion remains counted','AJ/FC/rank/AJC use contributing chart only','unplayed and ties choose one representative','independent theoretical maximum','locked exclusion and total-mode preservation']},null,2));console.log('PASS OP contribution101: effective targets, inversions, lamps/ranks, empty scopes, independent maxima and unchanged total mode.');
