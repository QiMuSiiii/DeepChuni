import assert from 'node:assert/strict';import fs from 'node:fs/promises';import vm from 'node:vm';
const ctx=vm.createContext({console});vm.runInContext(await fs.readFile('src/insights-domain.js','utf8'),ctx);const run=s=>vm.runInContext(s,ctx);
const op=[{id:1,score:1008000,full_combo:null},{id:2,score:1008000,full_combo:'fullcombo'},{id:3,score:1008000,full_combo:'alljustice'},{id:4,score:980000,full_combo:null}];ctx.op=op;
const weights=Array.from(run('op.map(opRecommendationWeight99)'));assert.ok(weights[0]>weights[1]&&weights[1]>weights[2]&&weights[3]>weights[0]);
for(const [target,key]of [[1009000,'sssp'],[1008999,'sss'],[1008000,'sss'],[1007500,'sss'],[1007499,'ssp'],[1006500,'ssp'],[1005000,'ssp'],[1004999,'ss'],[975000,'s']]){
 ctx.item={targetScore:target,stats:{players:10000,sssp:1,sss:10,ssp:30,ss:70,s:90}};assert.equal(run('ratingTargetReference99(item).key'),key);assert.equal(run('ratingTargetReference99(item).rate'),ctx.item.stats[key]);
}
const examples=[];
for(const [target,key,irrelevant]of [[1008000,'sss','ssp'],[1006500,'ssp','sss'],[1009000,'sssp','sss']]){
 const good={id:1,singleGain:.05,targetScore:target,stats:{players:10000,[key]:80,[irrelevant]:1}},bad={id:2,singleGain:.05,targetScore:target,stats:{players:10000,[key]:10,[irrelevant]:99}};
 ctx.rows=[good,bad];let seed=12345678;ctx.rng=()=>{seed=(1664525*seed+1013904223)>>>0;return(seed+.5)/4294967296;};
 const hits=run('(()=>{let good=0;for(let i=0;i<12000;i++)if(weightedAdviceOrder(rows,ratingRecommendationWeight,rng)[0].id===1)good++;return good;})()');
 assert.ok(hits>8500&&hits<11800,'better matching target-grade data has a clear probability advantage, not a fixed first place');examples.push({target,key,goodFirst:hits,draws:12000});
}
ctx.rows=op;let seed=991;ctx.rng=()=>{seed=(1664525*seed+1013904223)>>>0;return(seed+.5)/4294967296;};
const opHits=Array.from(run('(()=>{const n=[0,0,0,0];for(let i=0;i<12000;i++)n[weightedAdviceOrder(rows,opRecommendationWeight99,rng)[0].id-1]++;return n;})()'));
assert.ok(opHits[3]>opHits[0]&&opHits[0]>opHits[1]&&opHits[1]>opHits[2]&&opHits.every(n=>n>0));
ctx.rows=[{id:1,singleGain:.05,targetScore:1008000},{id:2,singleGain:.05,targetScore:1008000,stats:{players:0,sss:100}},{id:3,singleGain:0,targetScore:null}];
assert.equal(run('ratingRecommendationWeight(rows[0])'),run('ratingRecommendationWeight(rows[1])'));assert.equal(run('randomizeRatingAdvice(rows,()=>.5).at(-1).id'),3);
assert.equal(run('new Set(weightedAdviceOrder(op,opRecommendationWeight99,()=>.5).map(r=>r.id)).size'),4);
await fs.mkdir('.work/validation/v99',{recursive:true});await fs.writeFile('.work/validation/v99/advice-weights.json',JSON.stringify({status:'PASS',opWeights:weights,opFirstCounts:opHits,ratingExamples:examples,missingStatsNeutral:true,positiveGainPartitionRetained:true},null,2)+'\n');
console.log('PASS advice99: lamp/score probability priority, exact target-grade boundaries, sparse/missing data, weighted randomness and unique candidates.');
