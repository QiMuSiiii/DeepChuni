import assert from 'node:assert/strict';
import {frontend} from './frontend-vm.mjs';

const {context,run}=frontend(['search104.js','features.js','handcam-source.js']);
const master={id:8,title:'Air',level_index:3,level:'14+',constant:14.9,origConstant:14.7};
context.chartsFixture=[{...master,level_index:2},master,{id:44,title:'WE',level_index:5,origin_id:8}];
context.personalBest={...master,score:1009500,full_combo:'alljustice',full_chain:'fullchain',clear:'hard'};
run('charts=chartsFixture;rows=[charts[0],personalBest,charts[2]];aliasIndex.set(8,["空气"])');
assert.equal(run("handcamRows('空气').map(chartKey).join(',')"),'8:3,8:2');
assert.equal(run("handcamRows('8',1)[0].level_index"),3);
assert.equal(run("handcamRows('missing').length"),0);
assert.equal(run('handcamJacketUrl(handcamSource({row:rows[2]}))'),'/jacket/8?v=90');
assert.equal(run('handcamSource({row:rows[2]}).kind'),'manual');

// A merged best is a score, never proof of the same play's marks.
const best=run('handcamSource()');
assert.equal(best.kind,'best');
assert.equal(best.score,1009500);
assert.equal(best.constant,14.7);
assert.equal(best.full_combo,null);
assert.equal(best.full_chain,null);
assert.equal(best.clear,null);

// Two plays of one chart in the same list must not leak into each other.
context.attempts=[
 {id:8,level_index:3,score:1007312,full_combo:'fullcombo',full_chain:'fullchain2',clear:'failed',
  judges:{justice_critical:1920,justice:12,attack:10,miss:0,fast:'3',late:0}},
 {id:8,level_index:3,score:990000,play_time:'2026-12-30T10:34:00Z'}
];
const [first,second]=run('recentRows(attempts).map(r=>handcamSource({row:r,record:r}))');
assert.equal(first.kind,'recent');
assert.equal(first.score,1007312);
assert.equal(first.full_combo,'fullcombo');
assert.equal(first.full_chain,'fullchain2');
assert.equal(first.clear,'failed');
assert.deepEqual({...first.judges},{jc:1920,j:12,atk:10,miss:0,fast:3,late:0});
assert.equal(second.play_time,context.attempts[1].play_time);
assert.equal(second.full_combo,null);
assert.equal(second.full_chain,null);
assert.equal(second.clear,null);
assert.ok(Object.values(second.judges).every(v=>v===null));

const single=record=>{
 context.record=record;
 return run('handcamSource({row:personalBest,record})');
};
assert.equal(single({score:1010000}).full_combo,'alljusticecritical');
assert.equal(single({score:1009999,full_combo:'alljusticecritical'}).full_combo,null);
assert.equal(single({score:1000000,full_combo:'alljustice'}).full_combo,'alljustice');
assert.equal(single({score:999999,full_combo:'alljustice'}).full_combo,null);
assert.equal(single({score:499999,full_combo:'fullcombo'}).full_combo,null);
assert.equal(single({score:500000,full_combo:'fullcombo'}).full_combo,'fullcombo');
assert.equal(single({score:0}).score,0);
assert.equal(single({clear:false}).clear,null);
assert.equal(single({clear:true}).clear,null);
assert.equal(single({score:1002222,full_chain:'fullchainrainbow'}).full_chain,'fullchainrainbow');
for(const score of [null,undefined,'',-1,1010001,NaN])assert.equal(single({score}).score,null);
assert.equal(context.personalBest.full_combo,'alljustice');
console.log('Handcam chart search, isolated play data and mark validation passed');
