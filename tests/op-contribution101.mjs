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
fs.mkdirSync('.work/validation/v101',{recursive:true});fs.writeFileSync('.work/validation/v101/op-contribution.json',JSON.stringify({status:'PASS',fixtureOnly:true,checks:['Lv11 MAS excluded when actual contributing ULT is outside level','MAS inversion remains counted','AJ/FC/rank/AJC use contributing chart only','unplayed and ties choose one representative','independent theoretical maximum','locked exclusion and total-mode preservation']},null,2));console.log('PASS OP contribution101: effective targets, inversions, lamps/ranks, empty scopes, independent maxima and unchanged total mode.');
