// scripts/dx-ci.mjs: what CI runs for a change, and when its verdict blocks a merge.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {latest,mainRuns,planOutputs,reasonOf,verdict} from '../scripts/dx-ci.mjs';
import {KINDS,planBrowserTests} from '../scripts/test-suite.mjs';

const plan=(...files)=>planOutputs(planBrowserTests(files),files);
const all={browser:'',browser_shards:'[1,2,3,4]',browser_shard_count:4,render:'',run_render:true,run_workerd:true};
assert.deepEqual(plan('src/server.js'),{...all,style_shards:'[]'});
assert.deepEqual(plan('src/ui-system.css'),{...all,style_shards:'[1,2,3]'});
assert.deepEqual(plan('docs/GAME_RULES.md','CHANGELOG.md'),{browser:'',browser_shards:'[]',browser_shard_count:0,render:'',run_render:false,run_workerd:false,style_shards:'[]'});
assert.deepEqual(plan('tests/render-visual.mjs','tests/v162-mate-charts-browser.mjs'),{browser:'v162-mate-charts-browser',browser_shards:'[1]',browser_shard_count:1,render:'render-visual',run_render:true,run_workerd:false,style_shards:'[]'});

const ok={result:'success'},outputs={browser_shard_count:'1',run_render:'true',run_workerd:'true'},needs={plan:{...ok,outputs},verify:ok,browser:ok,render:ok,workerd:ok,'debt-ratchet':ok};
const t=(file,passed,extra={})=>({file,passed,ms:1000,...extra}),shard=[t('a',true),t('b',true)];
const planned=o=>({...needs,plan:{...ok,outputs:{...outputs,...o}}}),judge=o=>verdict({needs,results:[shard],expected:[],baseline:shard,...o});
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
assert.equal(judge({needs:planned({browser_shard_count:'2'})}).ok,false);
assert.equal(judge({results:[]}).ok,false);
for(const job of ['plan','verify','render','workerd','debt-ratchet'])for(const result of ['failure','cancelled','timed_out'])assert.equal(judge({needs:{...needs,[job]:{...needs[job],result}}}).ok,false,job+' '+result);
for(const job of ['verify','render','workerd','debt-ratchet'])assert.equal(judge({needs:{...needs,[job]:{result:'skipped'}}}).ok,false,job+' may not be skipped');
const skipped={result:'skipped'};
const nothing={browser:skipped,render:skipped,workerd:skipped};
assert.equal(judge({needs:{...planned({browser_shard_count:'0',run_render:'false',run_workerd:'false'}),...nothing},results:[]}).ok,true,'a docs-only change');
for(const broken of [{},{browser_shard_count:'',run_render:'',run_workerd:''}])assert.equal(judge({needs:{...needs,plan:{...ok,outputs:broken},...nothing},results:[]}).ok,false,'a plan that printed nothing');
assert.deepEqual(judge({expected:['a','c']}).problems,['browser: 1 planned test(s) without a result: c']);
// main's runs may cover only some tests: the newest result of each test counts.
assert.deepEqual(latest([[t('a',false)],[t('a',true),t('b',false)]]).map(r=>[r.file,r.passed]),[['a',false],['b',false]]);
assert.equal(latest([]),null);
// Which runs are main's: not a pull request from a fork's main branch, not this run, nothing newer than the change.
const run=(databaseId,event,headSha='old')=>({databaseId,event,headSha});
assert.deepEqual(mainRuns([run(1,'pull_request'),run(2,'push'),run(3,'push','newer'),run(4,'workflow_dispatch'),run(5,'push')],{self:'5',contained:sha=>sha!=='newer'}).map(r=>r.databaseId),[2,4]);
// A known failure that now fails differently is pointed out.
const error=(text,extra)=>t('a',false,{output:`log\n${text}\n    at x`,...extra});
assert.deepEqual(judge({results:[[error('AssertionError [ERR_ASSERTION]: 135 px')]],baseline:[error('AssertionError [ERR_ASSERTION]: 137 px')]}).changed,[]);
assert.deepEqual(judge({results:[[error('AssertionError [ERR_ASSERTION]: overlap')]],baseline:[error('AssertionError [ERR_ASSERTION]: 137 px')]}).changed,['a']);
assert.deepEqual([reasonOf({timedOut:true,output:'x'}),reasonOf({output:'page.goto: TimeoutError: 5 s\nTypeError: x is 3'})],['timeout','TypeError: x is # ']);
const at=line=>error('AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:',{output:`AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:\n    at file:///w/tests/a.mjs:${line}:9\n    at x (tests/b.mjs:1:1)`});
assert.deepEqual([judge({results:[[at(5)]],baseline:[at(5)]}).changed,judge({results:[[at(5)]],baseline:[at(9)]}).changed],[[],['a']],'another assertion with the same message');

// The workflow runs every kind of test, and the verdict sees every blocking job.
const yml=readFileSync(new URL('../.github/workflows/ci.yml',import.meta.url),'utf8'),jobs=[...yml.matchAll(/^  ([\w-]+):\n    name:/gm)].map(m=>m[1]);
assert.match(yml,/id: plan\n\s+shell: bash/,'a plan that crashes must not look like an empty plan');
for(const kind of KINDS)assert.ok(yml.includes(`--kind ${kind}`),`ci.yml runs the ${kind} tests`);
assert.deepEqual(yml.match(/needs: \[(plan, verify[^\]]+)\]/)[1].split(', ').sort(),jobs.filter(j=>!['result','style-golden'].includes(j)).sort());
console.log('PASS ci-plan: job selection, new versus known failures, and fail-closed verdicts.');
