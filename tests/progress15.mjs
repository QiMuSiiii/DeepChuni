import {pageScripts} from './frontend-vm.mjs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
const [domain,app,features,rules,ui]=await Promise.all(['domain.js','app.js','features.js','refactor-domain.js','refactor.js'].map(f=>readFile('src/'+f,'utf8')));
const fields={};for(const id of ['rankFilter','comboFilter','searchInput','minScore','maxScore','minOp','maxOp','minConstant','maxConstant'])fields['#'+id]={value:id==='rankFilter'?'0':''};fields['#progress']={innerHTML:''};fields['#scopeNote']={textContent:''};fields['[name="playStatus"]:checked']={value:'all'};
const groups={diff:['3','4'],level:[],version:[],genre:[]};
const c=vm.createContext({console,localStorage:{getItem:()=>null},setTimeout,clearTimeout,document:{querySelector:s=>fields[s]||null,querySelectorAll:s=>{const m=s.match(/^\[data-group="(\w+)"\]:checked$/);return m?(groups[m[1]]||[]).map(value=>({value})):[]},addEventListener:()=>{}}});
vm.runInContext(domain+'\n'+pageScripts(['app.js'])+'\n'+features+'\n'+rules+'\n'+ui.replace('\ninit();',''),c);const run=s=>vm.runInContext(s,c);
c.fixture=[{id:1,title:'Alpha',artist:'A',level_index:3,level:'14',constant:14,maxOp:85,op:85,played:true,score:1010000,full_combo:'alljusticecritical'},{id:2,title:'Omega',artist:'A',level_index:3,level:'15',constant:15,maxOp:90,op:83,played:true,score:1006000,full_combo:'fullcombo'},{id:2,title:'Omega',artist:'A',level_index:4,level:'15+',constant:15.5,maxOp:92.5,op:82,played:true,score:1000000}];
run('rows=fixture;renderOverview=s=>{capture=s};renderFilteredProgress()');assert.equal(run('capture.n'),2);assert.equal(run('capture.personal'),true);assert.equal(run('capture.opSongs'),2);
groups.level=['15+'];run('renderFilteredProgress()');assert.equal(run('capture.n'),0);assert.equal(run('capture.op'),0);assert.equal(run('capture.max'),0);assert.equal(run('capture.personal'),true);
groups.level=[];fields['#rankFilter'].value='1009000';run('renderFilteredProgress()');assert.equal(run('capture.n'),1);assert.equal(run('capture.ajc'),1);assert.equal(run('capture.personal'),true);
fields['#rankFilter'].value='0';fields['#searchInput'].value='omega';run('renderFilteredProgress()');assert.equal(run('capture.n'),1);assert.equal(run('capture.cc'),1);assert.equal(run('capture.personal'),true);
fields['#searchInput'].value='';fields['#minScore'].value='1010000';run('renderFilteredProgress()');assert.equal(run('capture.n'),1);assert.match(fields['#progress'].innerHTML,/ALL AJC/);
assert.equal(run('rating(null,1010000)'),null);assert.equal(run('power(null,1010000,"alljusticecritical")'),null);assert.equal(run('scoreToReach(null,17)'),null);
c.unknown=[{id:9,level_index:3,constant:null,maxOp:null,op:null,played:true,score:1009000}];assert.equal(run('Number.isFinite(calculateOP(unknown).pct)'),true);assert.equal(run('calculateOP(unknown).unknownConstants'),1);
assert.equal(run('CONSTANT_VERSIONS.map(v=>v.version).join(",")'),'10000,10500,11000,11500,12000,12500,13000,13500,14000,14500,15000,15500,20000,20500,21000,21500,22000,22500,23000,24000,24500,25000,25500,23026,24527');
console.log('Passed: progress follows level, rank, score and search filters; explicit player OP persists through filters; unknown constants do not fabricate Rating/OP; version menu is limited to LUMINOUS–MATE.');
// Explicit total mode keeps both difficulties; filters never silently change the mode.
fields['#minScore'].value='';run("opAggregation='total';rows=fixture;renderFilteredProgress()");assert.equal(run('capture.personal'),false);assert.equal(run('capture.op'),250);assert.equal(run('capture.max'),267.5);assert.equal(fields['#scopeNote'].innerHTML,'');
run("opAggregation='player';renderFilteredProgress()");assert.equal(run('capture.op'),168);assert.equal(run('capture.max'),177.5);assert.equal(fields['#scopeNote'].innerHTML,'');
// Select the largest absolute OP, not the largest percentage; denominator is independent.
c.winnerFixture=[{id:5,level_index:3,op:85,maxOp:85},{id:5,level_index:4,op:90,maxOp:100},{id:5,level_index:2,op:120,maxOp:120}];assert.equal(run('calculateOP(winnerFixture,true).op'),120);assert.equal(run('calculateOP(winnerFixture,true).max'),120);assert.equal(run('calculateOP(winnerFixture,false).op'),295);
c.noDenominator=[{id:8,level_index:3,op:50,maxOp:null,constant:null}];assert.equal(run('calculateOP(noDenominator,true).op'),0);assert.equal(run('calculateOP(noDenominator,true).max'),0);assert.equal(run('calculateOP(noDenominator,true).unknownConstants'),1);
assert.equal(run('power(14,1009000,"alljustice")'),83.25);assert.equal(run('power(14,1010000,"alljusticecritical")'),85);assert.equal(run('power(14,975000,"fullcombo")'),70.5);assert.equal(run('power(14,974999,"fullcombo")'),69.95);
console.log('Passed: explicit OP modes, filter persistence, absolute winner and independent denominator, unknown constants and single-chart boundaries.');
