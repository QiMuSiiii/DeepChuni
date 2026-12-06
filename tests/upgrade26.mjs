import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
const files=await Promise.all(['domain.js','app.js','features.js','refactor-domain.js','refactor.js'].map(f=>readFile('src/'+f,'utf8')));
const c=vm.createContext({console,setTimeout,clearTimeout,localStorage:{getItem:()=>null},document:{querySelector:()=>null,querySelectorAll:()=>[],addEventListener:()=>{}}});
vm.runInContext(files[0]+'\n'+files[1].slice(0,files[1].indexOf("$('#bindBtn').onclick="))+'\n'+files.slice(2).join('\n').replace('\ninit();',''),c);
const run=s=>vm.runInContext(s,c);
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
console.log('Passed: per-chart .005 quantization before aggregation, inverse target search, score-knot monotonicity, half-cent truncation.');
