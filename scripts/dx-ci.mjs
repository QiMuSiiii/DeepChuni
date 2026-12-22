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
// `needs`: the finished jobs. `results`: this run's browser results, one array per shard. `baseline`:
// the results of the latest main run that has any, or null. A browser failure that main already has is
// reported but does not block; anything missing or unknown does.
export function verdict({needs,shards,results,baseline}){
 const problems=[];
 for(const [job,{result}] of Object.entries(needs)){
  if(job==='browser')continue; // judged by its results below
  if(result!=='success'&&!(result==='skipped'&&['render','workerd'].includes(job)))problems.push(`${job}: ${result}`);
 }
 if(results.length!==shards)problems.push(`browser: ${results.length} of ${shards} shards reported results`);
 const all=results.flat(),before=baseline?failedIn(baseline):new Set(),failed=[...failedIn(all)].sort();
 const fresh=failed.filter(f=>!before.has(f)),known=failed.filter(f=>before.has(f));
 if(fresh.length)problems.push(`browser: ${fresh.length} new failure(s): ${fresh.join(', ')}`);
 return {ok:!problems.length,problems,fresh,known,flaky:all.filter(r=>r.flaky).map(r=>r.file),
  fixed:baseline?[...before].filter(f=>all.some(r=>r.file===f&&r.passed)).sort():[],
  slowest:[...all].sort((a,b)=>b.ms-a.ms).slice(0,10),total:all.length};
}

// Every test-results-*.json below a directory, one array per file; null when there is none.
export function readResults(dir){
 const files=existsSync(dir)?readdirSync(dir,{recursive:true}).map(String).filter(f=>/test-results[\w-]*\.json$/.test(f)):[];
 return files.length?files.map(f=>JSON.parse(readFileSync(path.join(dir,f),'utf8')).results):null;
}
function report(v,hasBaseline){
 const list=(title,items)=>items.length?`\n**${title}**\n${items.map(x=>`- ${x}`).join('\n')}\n`:'';
 return `### ${v.ok?'通过':'未通过'}：浏览器测试 ${v.total-v.fresh.length-v.known.length}/${v.total}\n`+
  list('阻塞合并的问题',v.problems)+list('main 上已有的失败（不阻塞）',v.known)+list('重试后才通过（可能不稳定）',v.flaky)+list('main 上失败、这里已修复',v.fixed)+
  (hasBaseline?'':'\n没有找到 main 的测试结果，所有失败都按新失败处理。\n')+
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
  const baseline=readResults('ci-results/baseline'),v=verdict({needs:JSON.parse(process.env.NEEDS),shards:Number(process.env.BROWSER_SHARDS),results:readResults('ci-results/current')||[],baseline:baseline&&baseline.flat()});
  const text=report(v,Boolean(baseline));
  console.log(text);
  if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,text);
  for(const p of v.problems)console.log(`::error::${p}`);
  for(const f of v.flaky)console.log(`::warning::${f} passed only on retry`);
  return v.ok?0:1;
 }
 console.error('Usage: node scripts/dx-ci.mjs plan [--base <ref>] [--all] | install-browser <name> | result');
 return 2;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)process.exitCode=await main(process.argv.slice(2));
