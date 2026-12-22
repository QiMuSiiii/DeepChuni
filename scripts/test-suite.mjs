// The test suite: discovery, classification, change-based selection and execution. The one
// implementation behind `npm test` (full runs, CI), `npm run dx:test` (the daily check) and CI's plan.
// Every tests/*.mjs is a test except the helpers and reasoned exclusions in tests/suite.json.
import {execFileSync,spawn} from 'node:child_process';
import {mkdirSync,readdirSync,readFileSync,writeFileSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

export const ROOT=path.resolve(import.meta.dirname,'..');
const texts=new Map();
const read=file=>{if(!texts.has(file))texts.set(file,readFileSync(path.join(ROOT,file),'utf8'));return texts.get(file);};
const git=(...args)=>execFileSync('git',args,{cwd:ROOT,encoding:'utf8',maxBuffer:256*2**20,stdio:['ignore','pipe','pipe']});

// ---------- discovery and classification ----------

export function suiteConfig(){return JSON.parse(read('tests/suite.json'));}
export function suiteNames(){
 const {helpers=[],exclude={}}=suiteConfig();
 return readdirSync(path.join(ROOT,'tests')).filter(n=>n.endsWith('.mjs')).map(n=>n.slice(0,-4))
  .filter(n=>!helpers.includes(n)&&!Object.hasOwn(exclude,n)).sort();
}
export const KINDS=['node','browser','render'];
// 'browser' and 'render' (listed in suite.json) start Chromium, 'node' does not. Judged by content: many
// browser tests have no "-browser" in the name.
export function testKind(name,dir='tests'){
 return suiteConfig().render.includes(name)?'render':name.endsWith('-browser')||/\bplaywright\b|chromium\.launch|\blaunchBrowser\b/.test(read(`${dir}/${name}.mjs`))?'browser':'node';
}

// ---------- selection by change ----------

// Files changed since the merge base with main, including uncommitted and untracked ones.
export function changedFiles(base){
 const from=base||git('merge-base','origin/main','HEAD').trim();
 const list=[git('diff','--name-only','--no-renames',from),git('ls-files','--others','--exclude-standard')];
 return {base:from,files:[...new Set(list.join('\n').split('\n').filter(Boolean))].sort()};
}

const globRegExp=glob=>new RegExp('^'+glob.replace(/[.+^${}()|[\]\\]/g,'\\$&').replace(/\*\*\/|\*\*|\*/g,m=>m==='*'?'[^/]*':m==='**'?'.*':'(?:.*/)?')+'$');
// The production workflow's paths-ignore is the one list of files that cannot change the site.
export function offSitePatterns(){
 const block=read('.github/workflows/deploy-prod.yml').match(/paths-ignore:\n((?:\s+- '[^']+'\n)+)/);
 if(!block)throw new Error('deploy-prod.yml: paths-ignore not found');
 return [...block[1].matchAll(/- '([^']+)'/g)].map(m=>m[1]);
}
// These decide which tests run and how, so a change to them runs everything.
const RUNNER=['.github/workflows/ci.yml','.github/workflows/deploy-prod.yml','scripts/dx-ci.mjs','scripts/test.mjs','scripts/test-suite.mjs','tests/suite.json','tests/no-network.mjs'];

// Repository paths named by string literals in a file, resolved from the file and from the root.
const named=new Map();
function literals(file){
 if(!named.has(file)){
  let text='';try{text=read(file);}catch{}
  const out=new Set();
  for(const [,s] of text.matchAll(/['"`]([\w@./-]*\/[\w@./-]*)['"`]/g))for(const p of [path.posix.join(path.posix.dirname(file),s),path.posix.normalize(s)])if(!p.startsWith('..')&&!p.startsWith('/'))out.add(p);
  named.set(file,[...out]);
 }
 return named.get(file);
}
// Does the test reach `target` through the files it names (imports, readFile, new URL, spawn)?
// Follows test helpers and scripts; a named directory (two levels or deeper) covers its content.
function reaches(from,target){
 const seen=new Set(),queue=[from];
 while(queue.length){
  const file=queue.pop();
  if(file===target)return true;
  if(seen.has(file))continue;
  seen.add(file);
  for(const p of literals(file)){
   if(p===target||(p.includes('/')&&p!=='tests/'&&p!=='scripts/'&&target.startsWith(p.endsWith('/')?p:p+'/')))return true;
   if(/^(tests|scripts|\.github\/dev)\/.+\.m?js$/.test(p))queue.push(p);
  }
 }
 return false;
}
const WORKERD='scripts/dx-dev-workerd-test.mjs';
// Which browser and render tests a set of changed files needs, and whether the workerd check does.
// Anything that can reach the site, or is unknown, needs all of them; an off-site file needs what uses
// it. Node tests are not selected: they are cheap enough to run every time.
export function planBrowserTests(files){
 const ignored=offSitePatterns().map(globRegExp),browser=suiteNames().filter(n=>testKind(n)!=='node');
 const site=files.filter(f=>RUNNER.includes(f)||!ignored.some(re=>re.test(f)));
 if(site.length)return {scope:'full',tests:browser,workerd:true,because:site};
 const uses=from=>files.some(f=>reaches(from,f)),tests=browser.filter(n=>uses(`tests/${n}.mjs`));
 return {scope:tests.length?'targeted':'none',tests,workerd:uses(WORKERD),because:files};
}

// Browser tests that mention what the change touches, best match first. A hint for a quick local look
// before CI runs them all; names shared by many tests say little, so rare ones weigh more.
export function relatedBrowserTests(base,files,limit=6){
 const tests=suiteNames().filter(n=>testKind(n)!=='node').map(name=>({name,text:read(`tests/${name}.mjs`)}));
 const lines=files.some(f=>f.startsWith('src/'))?git('diff','-U0',base,'--','src').split('\n').filter(l=>/^[+-](?![+-])/.test(l)&&l.length<4000):[];
 const words=new Set(lines.join('\n').match(/[A-Za-z_][\w-]{6,}/g)||[]),scores=new Map();
 for(const word of words){
  const hits=tests.filter(t=>t.text.includes(word));
  if(hits.length&&hits.length<=8)for(const t of hits){const s=scores.get(t.name)||{name:t.name,score:0,words:[]};s.score+=1/hits.length;s.words.push(word);scores.set(t.name,s);}
 }
 return [...scores.values()].sort((a,b)=>b.score-a.score).slice(0,limit);
}

// ---------- execution ----------

// Peak memory per test process tree, rounded up: a Node test loads the 58 MB worker, a browser test adds
// Chromium. RESERVE stays free for everything else on the machine.
const MEMORY={node:700*2**20,browser:1500*2**20,render:1500*2**20},RESERVE=2**30;
function availableMemory(){
 try{return Number(readFileSync('/proc/meminfo','utf8').match(/MemAvailable:\s+(\d+)/)[1])*1024;}catch{return os.freemem();}
}
export function defaultJobs(kind){
 const cpus=os.availableParallelism(),byCpu=kind==='node'?cpus:Math.floor(cpus/2);
 return Math.max(1,Math.min(6,byCpu,Math.floor((availableMemory()-RESERVE)/MEMORY[kind])));
}

function runOnce(file,timeoutMs){
 return new Promise(resolve=>{
  const start=performance.now(),posix=process.platform!=='win32';
  const options=[process.env.NODE_OPTIONS,'--disable-warning=ExperimentalWarning','--import='+pathToFileURL(path.join(ROOT,'tests/no-network.mjs'))].filter(Boolean).join(' ');
  // Its own process group, so a timeout also ends the browser and servers the test started.
  const child=spawn(process.execPath,[file],{cwd:ROOT,env:{...process.env,NODE_OPTIONS:options},stdio:['ignore','pipe','pipe'],detached:posix});
  let output='',timedOut=false;
  const timer=setTimeout(()=>{timedOut=true;try{posix?process.kill(-child.pid,'SIGKILL'):child.kill();}catch{}},timeoutMs);
  for(const stream of [child.stdout,child.stderr])stream.on('data',d=>{output=(output+d).slice(-200000);});
  child.on('error',e=>{output+=e.stack;});
  child.on('close',code=>{clearTimeout(timer);resolve({passed:code===0&&!timedOut,timedOut,ms:Math.round(performance.now()-start),output});});
 });
}
// Runs tests with `jobs` at a time. With retries, a test that fails and then passes is reported as flaky.
export async function runTests(names,{jobs,timeoutMs,retries=0,onResult=()=>{},dir='tests'}={}){
 const results=[];
 for(const kind of KINDS){
  const queue=names.filter(n=>testKind(n,dir)===kind),limit=timeoutMs||(kind==='node'?60000:180000);
  await Promise.all(Array.from({length:Math.min(queue.length,jobs||defaultJobs(kind))},async()=>{
   for(let name;(name=queue.shift());){
    const file=`${dir}/${name}.mjs`,first=await runOnce(file,limit);let run=first;
    for(let n=0;!run.passed&&n<retries;n++)run=await runOnce(file,limit);
    const result={file,kind,...run,...(run.passed&&!first.passed?{flaky:true,firstOutput:first.output.slice(-4000)}:{})};
    results.push(result);onResult(result);
   }
  }));
 }
 return results.sort((a,b)=>a.file.localeCompare(b.file));
}

const seconds=ms=>(ms/1000).toFixed(1)+'s';
// Names given on the command line: an exact test name, or part of one.
export function matchNames(names,patterns){
 const wanted=patterns.map(p=>p.replace(/^tests\/|\.mjs$/g,''));
 return names.filter(n=>wanted.some(p=>names.includes(p)?n===p:n.includes(p)));
}
export function printResult(r){
 console.log(`${r.passed?r.flaky?'FLAKY':'PASS':r.timedOut?'TIMEOUT':'FAIL'} ${r.file} ${seconds(r.ms)}`);
 if(!r.passed)console.log(r.output.slice(-3500));
}
export function printSummary(results,ms){
 const failed=results.filter(r=>!r.passed),flaky=results.filter(r=>r.flaky);
 console.log(`\n${results.length-failed.length}/${results.length} test groups passed in ${seconds(ms)}.`);
 if(flaky.length)console.log('Passed only on retry: '+flaky.map(r=>r.file).join(', '));
 if(failed.length)console.log('Failed; reproduce with:\n'+failed.map(r=>`  npm test -- ${path.basename(r.file,'.mjs')}`).join('\n'));
}
export function writeReport(results,suffix,extra={}){
 const dir=path.join(ROOT,'.work/validation',JSON.parse(read('VERSION.json')).version),file=path.join(dir,`test-results${suffix}.json`);
 mkdirSync(dir,{recursive:true});
 writeFileSync(file,JSON.stringify({build:JSON.parse(read('build-info.json')),...extra,passed:results.filter(r=>r.passed).length,total:results.length,results},null,2)+'\n');
 return path.relative(ROOT,file);
}
