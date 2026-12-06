import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
const files=await Promise.all(['domain.js','app.js','features.js','refactor-domain.js','refactor.js'].map(f=>readFile('src/'+f,'utf8')));
const fields=Object.fromEntries(['ratingConstant','ratingScore','ratingResult','calcConstant','calcScore','calcCombo','calcResult'].map(id=>['#'+id,{value:'',textContent:'',innerHTML:''}]));
const c=vm.createContext({console,setTimeout,clearTimeout,localStorage:{getItem:()=>null},document:{querySelector:s=>fields[s]||null,querySelectorAll:()=>[],addEventListener:()=>{}}});
vm.runInContext(files[0]+'\n'+files[1].slice(0,files[1].indexOf("$('#bindBtn').onclick="))+'\n'+files.slice(2).join('\n').replace('\ninit();',''),c);
const run=s=>vm.runInContext(s,c);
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
console.log('Passed: EXP Daphnis winner, independent MAS maximum, locked/WE exclusions, all five difficulties, prior aggregate display, standalone Rating caps and invalid inputs.');
