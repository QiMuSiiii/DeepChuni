// The two decisions of .github/workflows/ci.yml, kept here so they can be tested.
//   plan [--base <ref>] [--all]   which jobs a change needs; prints key=value lines for $GITHUB_OUTPUT
//   install-browser <name>        Chromium and the fonts pages need, on an Ubuntu runner
//   result                        one verdict from the finished jobs; the only check that needs to be required
import {execFileSync} from 'node:child_process';
import {appendFileSync,existsSync,readFileSync,readdirSync} from 'node:fs';
import {homedir} from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {changedFiles,planBrowserTests,suiteNames,testKind} from './test-suite.mjs';

const BROWSER_SHARDS=4,STYLE_SHARDS=3,MIN_PER_SHARD=12;
const range=n=>JSON.stringify(Array.from({length:n},(_,i)=>i+1));
export function planOutputs(plan,files){
 const of=kind=>plan.tests.filter(n=>testKind(n)===kind),browser=of('browser'),full=plan.scope==='full';
 const shards=Math.min(BROWSER_SHARDS,Math.ceil(browser.length/MIN_PER_SHARD));
 return {
  // An empty list means "all of this kind"; the shard list decides whether the job runs at all.
  browser:full?'':browser.join(' '),browser_shards:range(shards),browser_shard_count:shards,
  render:full?'':of('render').join(' '),run_render:of('render').length>0,
  run_workerd:plan.workerd,
  style_shards:range(files.some(f=>/^src\/.*\.css$/.test(f))?STYLE_SHARDS:0),
 };
}

const failedIn=results=>new Set(results.filter(r=>!r.passed).map(r=>r.file));
// The error a failed test ended with, without the numbers that vary between runs, and where in the tests.
export function reasonOf({timedOut,output=''}){
 if(timedOut)return 'timeout';
 const error=[...output.matchAll(/^\s*(?:\w+ )?\w*Error\b.*$/gm)].at(-1);if(!error)return '';
 return error[0].trim().replace(/\d+/g,'#').slice(0,200)+' '+(output.slice(error.index).match(/\btests\/[\w-]+\.mjs:\d+/)?.[0]||'');
}
// `needs`: the finished jobs, with the plan's outputs. `results`: this run's browser results, one array
// per shard. `expected`: the browser tests the plan asked for. `baseline`: main's latest result for each
// test, or null. A browser failure that main already has is reported but does not block; anything
// missing or unknown does.
export function verdict({needs,results,expected,baseline}){
 const problems=[],plan=needs.plan?.outputs||{},optional={render:plan.run_render,workerd:plan.run_workerd};
 for(const [job,{result}] of Object.entries(needs)){
  if(job==='browser')continue; // judged by its results below
  if(result!=='success'&&!(result==='skipped'&&optional[job]==='false'))problems.push(`${job}: ${result}`);
 }
 if(String(results.length)!==String(plan.browser_shard_count||''))problems.push(`browser: results from ${results.length} shards, planned: ${plan.browser_shard_count||'unknown'}`);
 const all=results.flat(),main=new Map((baseline||[]).map(r=>[r.file,r])),before=failedIn(baseline||[]),failed=[...failedIn(all)].sort();
 const missing=expected.filter(f=>!all.some(r=>r.file===f));
 if(missing.length)problems.push(`browser: ${missing.length} planned test(s) without a result: ${missing.slice(0,10).join(', ')}`);
 const fresh=failed.filter(f=>!before.has(f)),known=failed.filter(f=>before.has(f));
 if(fresh.length)problems.push(`browser: ${fresh.length} new failure(s): ${fresh.join(', ')}`);
 return {ok:!problems.length,problems,fresh,known,flaky:all.filter(r=>r.flaky).map(r=>r.file),
  changed:known.filter(f=>reasonOf(all.find(r=>r.file===f&&!r.passed))!==reasonOf(main.get(f))),
  fixed:[...before].filter(f=>all.some(r=>r.file===f&&r.passed)).sort(),
  slowest:[...all].sort((a,b)=>b.ms-a.ms).slice(0,10),total:all.length};
}

// The first result of each test in a list of runs, newest run first.
export function latest(runs){
 const by=new Map();for(const r of runs.flat())if(!by.has(r.file))by.set(r.file,r);
 return runs.length?[...by.values()]:null;
}
// The runs whose results count as main's. `--branch main` also lists pull requests from a fork's own main
// branch: only pushes and manual runs are main's. Only commits this change contains count, so a fix it does
// not have yet, or a breakage it did not cause, is not held against it.
export const mainRuns=(runs,{self,contained})=>runs.filter(r=>['push','workflow_dispatch'].includes(r.event)&&String(r.databaseId)!==String(self)&&contained(r.headSha));
// main's latest result for each test that failed here. One run of main is not enough: it may have run only
// a few tests.
const MAX_MAIN_RUNS=8; // with browser results; a change to documents has none
function mainResults(failed){
 const gh=(...args)=>execFileSync('gh',args,{encoding:'utf8',stdio:['ignore','pipe','inherit']}),runs=[];
 const contained=sha=>{try{execFileSync('git',['merge-base','--is-ancestor',sha,'HEAD'],{stdio:'ignore'});return true;}catch{return false;}};
 const listed=JSON.parse(gh('run','list','--workflow','ci.yml','--branch','main','--status','completed','--limit','50','--json','databaseId,headSha,event'));
 for(const {databaseId:id,headSha} of mainRuns(listed,{self:process.env.GITHUB_RUN_ID,contained})){
  const dir=`ci-results/main-${id}`;
  try{gh('run','download',String(id),'--pattern','npm-test-results-*','--dir',dir);}catch{console.log(`main run ${id}: no browser results`);continue;}
  const results=readResults(dir);if(!results)continue;
  runs.push(results.flat());console.log(`Compared with main run ${id} (${headSha.slice(0,9)}): ${results.flat().length} results`);
  const known=new Set(runs.flat().map(r=>r.file));if(runs.length===MAX_MAIN_RUNS||failed.every(f=>known.has(f)))break;
 }
 return latest(runs);
}

// Every test-results-*.json below a directory, one array per file; null when there is none.
export function readResults(dir){
 const files=existsSync(dir)?readdirSync(dir,{recursive:true}).map(String).filter(f=>/test-results[\w-]*\.json$/.test(f)):[];
 return files.length?files.map(f=>JSON.parse(readFileSync(path.join(dir,f),'utf8')).results):null;
}
function report(v,hasBaseline){
 const list=(title,items)=>items.length?`\n**${title}**\n${items.map(x=>`- ${x}`).join('\n')}\n`:'';
 return `### ${v.ok?'通过':'未通过'}：浏览器测试 ${v.total-v.fresh.length-v.known.length}/${v.total}\n`+
  list('阻塞合并的问题',v.problems)+list('main 上已有的失败（不阻塞）',v.known)+list('其中失败原因与 main 不同，请确认不是本次引入',v.changed)+list('重试后才通过（可能不稳定）',v.flaky)+list('main 上失败、这里已修复',v.fixed)+
  (hasBaseline||!v.total?'':'\n没有找到 main 的测试结果，所有浏览器失败都按新失败处理。\n')+
  list('最慢的测试',v.slowest.map(r=>`${r.file} ${(r.ms/1000).toFixed(1)}s`));
}

// The packages are kept in a directory that the workflow caches: the Ubuntu mirror sometimes needs
// minutes for the 61 MB CJK font, which would hold up the whole run.
function installBrowser(name){
 const archives=path.join(homedir(),'.cache/apt-archives'),run=(...args)=>execFileSync(args[0],args.slice(1),{stdio:'inherit'});
 run('mkdir','-p',archives+'/partial');
 run('sudo','sh','-c',`echo 'Dir::Cache::archives "${archives}"; APT::Keep-Downloaded-Packages "true"; Acquire::Retries "3"; Acquire::http::Timeout "30";' > /etc/apt/apt.conf.d/99dx-ci`);
 run('sudo','apt-get','update');
 run('sudo','apt-get','install','-y','--no-install-recommends','fonts-noto-cjk','fonts-noto-color-emoji','fonts-symbola');
 run('npx','playwright','install','--with-deps',name);
 run('sudo','chown','-R',String(process.getuid()),archives);
}

async function main([command,...rest]){
 if(command==='plan'){
  let files,plan;
  const base=rest.includes('--base')?rest[rest.indexOf('--base')+1]:undefined;
  if(rest.includes('--all'))files=['src/all.css'],plan=planBrowserTests(files);
  else{
   // An unknown base (a first or forced push) runs everything.
   try{({files}=changedFiles(base||undefined));}catch(e){console.error(`No diff base (${String(e.message).split('\n')[0]}); running everything.`);files=['src/all.css'];}
   plan=planBrowserTests(files);
  }
  console.error(`${plan.scope}: ${plan.tests.length} browser and render tests, because of ${plan.because.slice(0,20).join(', ')||'no changes'}`);
  for(const [k,v] of Object.entries(planOutputs(plan,files)))console.log(`${k}=${v}`);
  return 0;
 }
 if(command==='install-browser'&&rest[0]){installBrowser(rest[0]);return 0;}
 if(command==='result'){
  const results=readResults('ci-results/current')||[],needs=JSON.parse(process.env.NEEDS),planned=(needs.plan?.outputs?.browser||'').split(' ').filter(Boolean);
  const expected=needs.plan?.outputs?.browser_shard_count==='0'?[]:(planned.length?planned:suiteNames().filter(n=>testKind(n)==='browser')).map(n=>`tests/${n}.mjs`);
  let baseline=null;
  if(results.length)try{baseline=mainResults([...failedIn(results.flat())]);}catch(e){console.log(`::warning::main's results are not available: ${String(e.message).split('\n')[0]}`);}
  const v=verdict({needs,results,expected,baseline});
  const text=report(v,Boolean(baseline));
  console.log(text);
  if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,text);
  for(const p of v.problems)console.log(`::error::${p}`);
  for(const f of v.changed)console.log(`::warning::${f} fails on main too, but for another reason`);
  for(const f of v.flaky)console.log(`::warning::${f} passed only on retry`);
  return v.ok?0:1;
 }
 console.error('Usage: node scripts/dx-ci.mjs plan [--base <ref>] [--all] | install-browser <name> | result');
 return 2;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)process.exitCode=await main(process.argv.slice(2));
