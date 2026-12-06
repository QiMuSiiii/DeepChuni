import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
const [domain,app,features,rules,ui]=await Promise.all(['domain.js','app.js','features.js','refactor-domain.js','refactor.js'].map(f=>readFile('src/'+f,'utf8')));
const fields={};for(const id of ['rankFilter','comboFilter','searchInput','minScore','maxScore','minOp','maxOp'])fields['#'+id]={value:id==='rankFilter'?'0':''};fields['[name="playStatus"]:checked']={value:'all'};
const groups={diff:[],level:[],version:[],genre:[]};
const c=vm.createContext({console,setTimeout,clearTimeout,localStorage:{getItem:()=>null},document:{querySelector:s=>fields[s]||null,querySelectorAll:s=>{const m=s.match(/^\[data-group="(\w+)"\]:checked$/);return m?(groups[m[1]]||[]).map(value=>({value})):[]},addEventListener:()=>{}}});
vm.runInContext(domain+'\n'+app.slice(0,app.indexOf("$('#bindBtn').onclick="))+'\n'+features+'\n'+rules+'\n'+ui.replace('\ninit();',''),c);const run=s=>vm.runInContext(s,c);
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
console.log('Passed: unfiltered unique player OP, v101 actual contributor scopes, independent maximum, total mode, unknown scores, unplayed/locked/WE and ties.');
