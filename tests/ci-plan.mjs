// scripts/dx-ci.mjs: what CI runs for a change, and when its verdict blocks a merge.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {planOutputs,verdict} from '../scripts/dx-ci.mjs';
import {KINDS,planBrowserTests} from '../scripts/test-suite.mjs';

const plan=(...files)=>planOutputs(planBrowserTests(files),files);
const all={browser:'',browser_shards:'[1,2,3,4]',browser_shard_count:4,render:'',run_render:true,run_workerd:true};
assert.deepEqual(plan('src/server.js'),{...all,style_shards:'[]'});
assert.deepEqual(plan('src/ui-system.css'),{...all,style_shards:'[1,2,3]'});
assert.deepEqual(plan('docs/GAME_RULES.md','CHANGELOG.md'),{browser:'',browser_shards:'[]',browser_shard_count:0,render:'',run_render:false,run_workerd:false,style_shards:'[]'});
assert.deepEqual(plan('tests/render-visual.mjs','tests/v162-mate-charts-browser.mjs'),{browser:'v162-mate-charts-browser',browser_shards:'[1]',browser_shard_count:1,render:'render-visual',run_render:true,run_workerd:false,style_shards:'[]'});

const ok={result:'success'},needs={plan:ok,verify:ok,browser:ok,render:ok,workerd:ok,'debt-ratchet':ok};
const t=(file,passed,extra={})=>({file,passed,ms:1000,...extra}),shard=[t('a',true),t('b',true)];
const judge=o=>verdict({needs,shards:1,results:[shard],baseline:shard,...o});
assert.equal(judge({}).ok,true);
// A failure main has too is reported and does not block; a new one does, also next to known ones.
const known=judge({results:[[t('a',false),t('b',true)]],baseline:[t('a',false),t('b',true)]});
assert.deepEqual([known.ok,known.known],[true,['a']]);
const fresh=judge({results:[[t('a',false),t('b',false)]],baseline:[t('a',false),t('b',true)]});
assert.deepEqual([fresh.ok,fresh.fresh,fresh.known],[false,['b'],['a']]);
assert.equal(judge({results:[[t('new-test',false)]]}).ok,false,'a new test that fails is a new failure');
assert.deepEqual(judge({baseline:[t('a',false),t('b',true)]}).fixed,['a']);
assert.deepEqual([judge({results:[[t('a',true,{flaky:true})]]}).ok,judge({results:[[t('a',true,{flaky:true})]]}).flaky],[true,['a']]);
// Fail closed: no baseline, a shard without results, any other job that did not succeed.
assert.equal(judge({results:[[t('a',false)]],baseline:null}).ok,false);
assert.equal(judge({shards:2}).ok,false);
assert.equal(judge({results:[]}).ok,false);
for(const job of ['plan','verify','render','workerd','debt-ratchet'])for(const result of ['failure','cancelled','timed_out'])assert.equal(judge({needs:{...needs,[job]:{result}}}).ok,false,job+' '+result);
for(const job of ['plan','verify','debt-ratchet'])assert.equal(judge({needs:{...needs,[job]:{result:'skipped'}}}).ok,false,job+' may not be skipped');
const skipped={result:'skipped'};
assert.equal(judge({needs:{...needs,browser:skipped,render:skipped,workerd:skipped},shards:0,results:[]}).ok,true,'a docs-only change');

// The workflow runs every kind of test, and the verdict sees every blocking job.
const yml=readFileSync(new URL('../.github/workflows/ci.yml',import.meta.url),'utf8'),jobs=[...yml.matchAll(/^  ([\w-]+):\n    name:/gm)].map(m=>m[1]);
for(const kind of KINDS)assert.ok(yml.includes(`--kind ${kind}`),`ci.yml runs the ${kind} tests`);
assert.deepEqual(yml.match(/needs: \[(plan, verify[^\]]+)\]/)[1].split(', ').sort(),jobs.filter(j=>!['result','style-golden'].includes(j)).sort());
console.log('PASS ci-plan: job selection, new versus known failures, and fail-closed verdicts.');
