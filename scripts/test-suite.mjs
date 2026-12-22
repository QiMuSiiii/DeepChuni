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

// Repository paths a source file names, resolved from the file and from the root: whole paths, the fixed
// beginning of computed ones ('fixtures/'+name, `fixtures/${name}`, join(root,'tests',name)), and whether
// it opens something whose name cannot be read from the source at all.
export function references(text,file){
 const exact=new Set(),prefixes=new Set(),dir=path.posix.dirname(file);
 // A leading slash comes from root+'/tests/x' (or is a URL).
 const add=(to,p)=>{for(const full of p.startsWith('/')?[path.posix.normalize(p.slice(1))]:[path.posix.join(dir,p),path.posix.normalize(p)])if(!full.startsWith('..')&&!full.startsWith('/')&&(to===prefixes||!/^\.?\/?$/.test(full)))to.add(full==='./'||full==='.'?'':full);};
 for(const [,p] of text.matchAll(/['"`]([\w@./-]*\/[\w@./-]*)['"`](?!\s*\+)/g))add(exact,p);
 for(const [,p] of text.matchAll(/['"`](?!\/)([\w@./-]*\/[\w@.-]*)(?:['"`]\s*\+|\$\{)/g))add(prefixes,p);
 for(const [,args] of text.matchAll(/\b(?:join|resolve)\(([^()]*)\)/g)){
  const parts=args.split(',').map(a=>a.trim().match(/^['"`]([\w@./-]+)['"`]$/)?.[1]),first=parts.findIndex(Boolean);
  if(first<0)continue;
  const known=parts.slice(first),end=known.findIndex(x=>!x);
  if(end<0)add(exact,known.join('/'));else add(prefixes,known.slice(0,end).join('/')+'/');
 }
 return {exact:[...exact],prefixes:[...prefixes],opaque:/\bimport\(\s*(?!['"][^'"]*['"]\s*[,)])|\b(?:readdir|glob)(?:Sync)?\(|\breadFile(?:Sync)?\(\s*(?:[A-Za-z_$][\w$.]*\s*[,)[]|(?:path\.)?(?:join|resolve)\([^'"`()]*\)|`\$\{)/.test(text)};
}
const named=new Map();
function referencesOf(file){
 if(!named.has(file)){let text='';try{text=read(file);}catch{}named.set(file,references(text,file));}
 return named.get(file);
}
// The files a test runs through the paths it names: itself, helpers, scripts.
const closures=new Map();
function closure(from){
 if(!closures.has(from)){
  const seen=new Set([from]);
  for(const file of seen)for(const p of referencesOf(file).exact)if(/^(tests|scripts|\.github\/dev)\/.+\.m?js$/.test(p))seen.add(p);
  closures.set(from,seen);
 }
 return closures.get(from);
}
// Does the test name `target`, directly or through those files? A named directory (two levels or deeper)
// covers its content. `named`: only if the source says which file, not when it may open any file of a
// top-level directory.
const reaches=(from,target,named=false)=>[...closure(from)].some(file=>file===target||referencesOf(file).exact.some(p=>p===target||(p.includes('/')&&p!=='tests/'&&p!=='scripts/'&&target.startsWith(p.endsWith('/')?p:p+'/')))||referencesOf(file).prefixes.some(p=>target.startsWith(p)&&!(named&&/^[^/]*\/?$/.test(p))));
// Off-site files that no test can depend on unless it names them.
const INERT=/\.md$|^LICENSE$|^docs\/.*\.(png|jpe?g|webp|gif|svg)$|^\.github\/(ISSUE_TEMPLATE|workflows)\//;
// The tests of this tooling name files as examples, without using them.
const EXAMPLES=['test-suite','ci-plan'];
const WORKERD='scripts/dx-dev-workerd-test.mjs';
// Which browser and render tests a set of changed files needs, and whether the workerd check does.
// Everything, when a file can reach the site, decides what runs, or is not understood: a helper, fixture or
// tool that no test names may be used in a way the source does not show. Otherwise the tests that name a
// changed file, and those that open files under names only known at run time (what the site's own scripts
// open that way belongs to the site). Node tests are not selected:
// they are cheap enough to run every time.
export function planBrowserTests(files){
 const ignored=offSitePatterns().map(globRegExp),names=suiteNames(),browser=names.filter(n=>testKind(n)!=='node');
 const own=new Set([...names,...Object.keys(suiteConfig().exclude||{})].map(n=>`tests/${n}.mjs`)),all=[...names.filter(n=>!EXAMPLES.includes(n)).map(n=>`tests/${n}.mjs`),WORKERD];
 const understood=f=>INERT.test(f)||own.has(f)||all.some(t=>reaches(t,f,true));
 const offSite=f=>ignored.some(re=>re.test(f)),why=files.filter(f=>RUNNER.includes(f)||!offSite(f)||!understood(f));
 if(why.length)return {scope:'full',tests:browser,workerd:true,because:why};
 const code=files.some(f=>!INERT.test(f)&&!own.has(f)),uses=from=>files.some(f=>reaches(from,f))||(code&&[...closure(from)].some(f=>offSite(f)&&referencesOf(f).opaque));
 const tests=browser.filter(n=>uses(`tests/${n}.mjs`));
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
// Runs tests with `jobs` at a time. With retries, failures run again one at a time after all the others, so
// that a busy machine does not fail them twice; a test that then passes is reported as flaky.
export async function runTests(names,{jobs,timeoutMs,retries=0,onResult=()=>{},onRetry=()=>{},dir='tests'}={}){
 const results=[];
 for(const kind of KINDS){
  const queue=names.filter(n=>testKind(n,dir)===kind),limit=timeoutMs||(kind==='node'?60000:180000),failed=[];
  const report=(file,first,run)=>{
   const result={file,kind,...run,...(run!==first?{firstOutput:first.output,firstTimedOut:first.timedOut}:{}),...(run.passed&&!first.passed?{flaky:true}:{})};
   results.push(result);onResult(result);
  };
  await Promise.all(Array.from({length:Math.min(queue.length,jobs||defaultJobs(kind))},async()=>{
   for(let name;(name=queue.shift());){
    const file=`${dir}/${name}.mjs`,first=await runOnce(file,limit);
    if(first.passed||!retries)report(file,first,first);else{failed.push({file,first});onRetry({file,...first});}
   }
  }));
  for(const {file,first} of failed){
   let run=first;for(let n=0;!run.passed&&n<retries;n++)run=await runOnce(file,limit);
   report(file,first,run);
  }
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
// Printed at once: the run may be cut off before the retry.
export function printRetry(r){
 console.log(`RETRY LATER ${r.file} ${r.timedOut?'timed out':'failed'} after ${seconds(r.ms)}\n${r.output.slice(-3500)}`);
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
