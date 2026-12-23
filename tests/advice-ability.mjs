// 推 Rating / 补 OP and 下一步目标 suggest what the player can reach: an easy chart for a beginner, never a 15 out of nowhere.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {pageScripts} from './frontend-vm.mjs';
const ctx=vm.createContext({console,localStorage:{getItem:()=>null},document:{querySelector:()=>null,querySelectorAll:()=>[]},setTimeout,clearTimeout});
vm.runInContext(fs.readFileSync('src/domain.js','utf8')+'\n'+pageScripts(['app.js'])+'\n'+['refactor-domain.js','insights-domain.js'].map(f=>fs.readFileSync('src/'+f,'utf8')).join('\n'),ctx);
const run=s=>vm.runInContext(s,ctx);
const chart=(id,constant,score=null)=>{
 const played=score!==null;
 return {id,level_index:3,title:'Song '+id,constant,level:String(Math.floor(constant)),version:20000,chartVersion:20000,score,played,full_combo:null,
  rating:played?run(`rating(${constant},${score})`):null,op:played?run(`power(${constant},${score},null)`):0,maxOp:run(`power(${constant},1010000,'alljusticecritical')`),opLocked:false};
};
// 60 unplayed charts from 1.0 to 15.7, plus what the player has done.
const pool=Array.from({length:60},(_,i)=>chart(1000+i,Math.round((1+i*0.25)*10)/10));
const cases={
 'no scores':[[],7],
 beginner:[Array.from({length:12},(_,i)=>chart(1+i,8,975000)),8],
 middle:[Array.from({length:12},(_,i)=>chart(1+i,13,1000000)),14],
};
for(const [name,[scores,level]] of Object.entries(cases)){
 ctx.playerRows=[...scores,...pool];
 const ability=run('playerAbility(playerRows)');
 assert.ok(Math.abs(ability-level)<0.01,`${name}: ability ${ability}`);
 let seed=20261223;ctx.rng=()=>{seed=(1664525*seed+1013904223)>>>0;return (seed+.5)/4294967296;};
 for(const [kind,list,weight] of [['rating',"recommendRating(playerRows,{limit:Infinity})",'ratingRecommendationWeight'],['op',"recommendOP(playerRows,{limit:Infinity,minConst:opAdviceMinConst(playerRows),maxConst:16})",'opRecommendationWeight99']]){
  ctx.advice=run(list);assert.ok(ctx.advice.length>3,`${name} ${kind}: has advice`);
  let hard=0;for(let i=0;i<400;i++){const [first]=run(`weightedAdviceOrder(advice,${weight},rng)`);if(first.constant>ability+1.8)hard++;}
  assert.ok(hard<20,`${name} ${kind}: ${hard} of 400 first picks are far above the player`);
 }
 // An unplayed chart aims at a grade that fits the player: S for one at their limit, SSS+ for an easy one.
 const targetOf=c=>run(`recommendOP(playerRows,{limit:Infinity,minConst:1,maxConst:16}).find(r=>!r.played&&Math.abs(r.constant-${c})<0.13)`)?.targetScore;
 if(name==='middle'){assert.equal(targetOf(14),975000);assert.equal(targetOf(11),1009000);}
 // The weight only steers the random order. Sorting by gain or constant still offers every chart.
 assert.ok(run("recommendRating(playerRows,{limit:Infinity})").some(r=>r.constant>15),`${name}: hard charts stay in the full list`);
}
// One chart stands for each song: the reachable one when recommending, the one with the best gain for its cost when the player sorts.
const easy={...chart(5000,9),level_index:2},hard=chart(5000,15.5);
ctx.playerRows=[...cases.beginner[0],easy,hard];
for(const [byLevel,want] of [[true,9],[false,15.5]])assert.equal(run(`recommendOP(playerRows,{limit:Infinity,byLevel:${byLevel}}).find(r=>r.id===5000)`).constant,want);
ctx.playerRows=cases.middle[0];
assert.equal(run('opAdviceMinConst(playerRows)'),10,'the usual lower bound for a player who has reached it');
console.log('PASS advice-ability: recommendations follow the player\'s level');
