// scripts/dx-ci.mjs: what CI runs for a change, and when its verdict blocks a merge.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {latest,mainRuns,planOutputs,reasonOf,verdict,withReasons} from '../scripts/dx-ci.mjs';
import {KINDS,planBrowserTests} from '../scripts/test-suite.mjs';

const plan=(...files)=>planOutputs(planBrowserTests(files),files);
const all={browser:'',browser_shards:'[1,2,3,4]',browser_shard_count:4,render:'',run_render:true,run_workerd:true};
assert.deepEqual(plan('src/server.js'),{...all,style_shards:'[]'});
assert.deepEqual(plan('src/ui-system.css'),{...all,style_shards:'[1,2,3]'});
assert.deepEqual(plan('docs/GAME_RULES.md','CHANGELOG.md'),{browser:'',browser_shards:'[]',browser_shard_count:0,render:'',run_render:false,run_workerd:false,style_shards:'[]'});
assert.deepEqual(plan('tests/render-visual.mjs','tests/v162-mate-charts-browser.mjs'),{browser:'v162-mate-charts-browser',browser_shards:'[1]',browser_shard_count:1,render:'render-visual',run_render:true,run_workerd:false,style_shards:'[]'});

const ok={result:'success'},outputs={browser_shard_count:'1',run_render:'true',run_workerd:'true'},needs={plan:{...ok,outputs},verify:ok,browser:ok,render:ok,workerd:ok,'debt-ratchet':ok};
const t=(file,passed,extra={})=>({file,passed,ms:1000,...(passed?{}:{reasons:['why']}),...extra}),shard=[t('a',true),t('b',true)];
const planned=o=>({...needs,plan:{...ok,outputs:{...outputs,...o}}}),judge=o=>verdict({needs,results:[shard],expected:[],baseline:shard,...o});
assert.equal(judge({}).ok,true);
// A failure main has too is reported and does not block; a new one does, also next to known ones.
const known=judge({results:[[t('a',false),t('b',true)]],baseline:[t('a',false),t('b',true)]});
assert.deepEqual([known.ok,known.known.map(k=>k.file)],[true,['a']]);
const fresh=judge({results:[[t('a',false),t('b',false)]],baseline:[t('a',false),t('b',true)]});
assert.deepEqual([fresh.ok,fresh.fresh,fresh.known.map(k=>k.file)],[false,['b'],['a']]);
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
// A failure main has too passes only when it is provably the same one: every attempt printed the same.
const sources={main:['// a','one(x);','check(a,1);','  check(a,1);','step();','other();'],here:['check(a,1);','check(a,1);','step();','other();']},linesOf=ref=>file=>{if(file!=='tests/a.mjs')throw new Error('no such file');return sources[ref];};
const out=(message,line,{log='',caller,file='a',after=''}={})=>`(node:${line+4000}) ExperimentalWarning: SQLite is new\n(Use \`node --trace-warnings ...\` to show where)\n${log}\n\nAssertionError [ERR_ASSERTION]: ${message}\n    at file:///w/tests/${file}.mjs:${line}:7\n${caller?`    at async tests/a.mjs:${caller}:3\n`:''}${after}{\n  code: 1\n}\n\nNode.js v22`;
const failing=(ref,output,extra={})=>withReasons([{file:'a',passed:false,ms:1,output,...extra}],linesOf(ref));
const against=(main,here,extra,mainExtra)=>{const v=judge({results:[failing('here',here,extra)],baseline:failing('main',main,mainExtra)});return [v.ok,v.known.length,v.changed.length];};
const SAME=[true,1,0],BLOCKED=[false,0,1];
assert.deepEqual(against(out('4 !== 0',3),out('4 !== 0',1)),SAME,'the same assertion, moved by other edits');
assert.deepEqual(against(out('at http://127.0.0.1:4000/x',3),out('at http://127.0.0.1:5000/x',1)),SAME,'ports differ in every run');
assert.deepEqual(against(out('4 !== 0',3),out('5 !== 0',1)),BLOCKED,'one more failing layout');
assert.deepEqual(against(out('4 !== 0',3,{log:'[["320x568","clipped"]]'}),out('4 !== 0',1,{log:'[["320x568","overflow"]]'})),BLOCKED,'the same layout fails for another reason, printed before the error');
assert.deepEqual(against(out('4 !== 0',3),out('4 !== 0',2)),BLOCKED,'the second of two identical assertions');
assert.deepEqual(against(out('failed',3,{caller:5}),out('failed',1,{caller:3})),SAME);
assert.deepEqual(against(out('failed',3,{caller:5}),out('failed',1,{caller:4})),BLOCKED,'the same helper called from another step');
assert.deepEqual(against(out('fetch failed',3,{after:'[cause]: ECONNREFUSED '}),out('fetch failed',1,{after:'[cause]: ENOTFOUND '})),BLOCKED,'another cause');
assert.deepEqual(against(out('two\n\n+ [ 1 ]',3),out('two\n\n+ [ 1, 2 ]',1)),BLOCKED,'details below the first line');
assert.deepEqual(against(out('page.waitForFunction: Timeout 20000ms exceeded.',3),out('page.waitForFunction: Timeout 20000ms exceeded.',1)),BLOCKED,'waiting too long can have any cause');
assert.deepEqual(against('x','x',{timedOut:true},{timedOut:true}),BLOCKED,'so can a hanging test');
assert.deepEqual(against(out('4 !== 0',3),'killed'),BLOCKED,'no error in the output');
assert.deepEqual(against('Error: x','Error: x'),BLOCKED,'no position in a test');
assert.deepEqual(against(undefined,undefined),BLOCKED,'no output on either side');
assert.deepEqual(against(out('4 !== 0',3,{file:'gone'}),out('4 !== 0',3,{file:'gone'})),BLOCKED,'a position that cannot be read');
assert.deepEqual(against(out('4 !== 0',3),out('4 !== 0',9)),BLOCKED,'a line the file does not have');
assert.deepEqual(against(out('4 !== 0',3),out('4 !== 0',1),{firstOutput:out('other',2)}),BLOCKED,'an earlier attempt failed for another reason');
assert.deepEqual(against(out('4 !== 0',3),out('4 !== 0',1),{firstOutput:out('4 !== 0',1)}),SAME);
assert.equal(judge({results:[[t('a',false,{reasons:undefined})]],baseline:[t('a',false,{reasons:undefined})]}).ok,false,'results without reasons');
assert.match(reasonOf({output:out('4 !== 0',3)},linesOf('main')),/^AssertionError \[ERR_ASSERTION\]: 4 !== 0\n {4}at file:\/\/\/w\/tests\/a\.mjs:7 <check\(a,1\);> #1\n/);

// The workflow runs every kind of test, and the verdict sees every blocking job.
const yml=readFileSync(new URL('../.github/workflows/ci.yml',import.meta.url),'utf8'),jobs=[...yml.matchAll(/^  ([\w-]+):\n    name:/gm)].map(m=>m[1]);
// Only a manual run with strict_style lets a visual difference fail the run.
assert.match(yml.slice(yml.indexOf('  style-golden:\n')),/^ {4}continue-on-error: \$\{\{ !inputs\.strict_style \}\}$/m);
assert.match(yml,/ARGS: \$\{\{ !inputs\.strict_style && '--explain' \|\| '' \}\}/);
assert.match(yml,/id: plan\n\s+shell: bash/,'a plan that crashes must not look like an empty plan');
for(const kind of KINDS)assert.ok(yml.includes(`--kind ${kind}`),`ci.yml runs the ${kind} tests`);
assert.deepEqual(yml.match(/needs: \[(plan, verify[^\]]+)\]/)[1].split(', ').sort(),jobs.filter(j=>!['result','style-golden'].includes(j)).sort());
console.log('PASS ci-plan: job selection, new versus known failures, and fail-closed verdicts.');
