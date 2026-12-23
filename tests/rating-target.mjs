// The lowest score that reaches a target Rating, as used by the to-do list.
import assert from 'node:assert/strict';
import {frontend} from './frontend-vm.mjs';

const {run}=frontend();
const target=(constant,rating,version)=>({...run(`minScoreForTargetRating231(${constant},${rating},${version})`)});
for(const [constant,score] of [[15,1007500],[14.9,1008500]]){
 const found=target(constant,17,24527);
 assert.deepEqual([found.ok,found.minScore],[true,score]);
 assert.ok(run(`ratingUnits(rating(${constant},${score},24527))>=1700&&ratingUnits(rating(${constant},${score-1},24527))<1700`),constant+' is the lowest score');
}
assert.deepEqual([target(14.8,17,24527).ok,target(14.8,17,24527).reason],[false,'unreachable']);
// Editions up to PARADISE LOST stop counting at SSS.
assert.deepEqual([target(15,17,15500).ok,target(15,17,15500).minScore],[true,1007500]);
assert.equal(target(15,17.05,15500).ok,false);
console.log('PASS rating-target: lowest score for a Rating, unreachable targets and the older ceiling.');
