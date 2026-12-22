// `npm run dx:test`: the one check to run while developing. Looks at what changed since main, builds if
// the build is out of date, runs the release and debt gates and every Node test, and names the browser
// tests worth a look (CI runs those). `npm run dx:test -- <name>` runs only the matching tests.
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync,mkdirSync,readFileSync,readdirSync,statSync,statfsSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {parseArgs} from 'node:util';
import {ROOT,changedFiles,planBrowserTests,printResult,printSummary,relatedBrowserTests,runTests,suiteNames,testKind} from './test-suite.mjs';

const USAGE=`npm run dx:test -- [name ...] [options]
  (no arguments)   build if needed, gates, all Node tests; skips what a docs-only change cannot affect
  name             build if needed, then only tests whose file name contains one of these
  --browser        also run the related browser tests, one at a time (needs Chrome)
  --all            do not skip anything for docs-only changes
  --jobs <n>       Node tests at a time (default: by CPU and free memory)`;
// --unit and --recent <n> still come from package.json scripts; both now mean the default check.
const {values:o,positionals}=parseArgs({allowPositionals:true,options:{browser:{type:'boolean'},all:{type:'boolean'},jobs:{type:'string'},unit:{type:'boolean'},recent:{type:'string'},help:{type:'boolean',short:'h'}}});
if(o.help){console.log(USAGE);process.exit(0);}
const started=performance.now(),elapsed=from=>((performance.now()-from)/1000).toFixed(1)+'s';

// Everything the three builds read. The stamp covers paths, sizes and times, so deletions count too.
const BUILD_INPUTS=['src','scripts','services','drizzle','deploy','VERSION.json','CHANGELOG.md','docs/art-sources.md'];
const BUILD_OUTPUT=/^deploy\/(cloudflare\/(app\.mjs|admin|migrations|public|build-report)|standalone\/)/;
const STAMP=path.join(ROOT,'.work/dx-test-build.txt'),BUILT=['worker/index.js','deploy/cloudflare/app.mjs','deploy/standalone/app.mjs'];
function buildStamp(){
 const hash=createHash('sha256');
 for(const input of BUILD_INPUTS){
  const entries=statSync(path.join(ROOT,input)).isDirectory()?readdirSync(path.join(ROOT,input),{recursive:true}).map(f=>path.posix.join(input,f.replaceAll('\\','/'))).sort():[input];
  for(const f of entries){if(BUILD_OUTPUT.test(f)||/^scripts\/(dx-|test|debt-)/.test(f))continue;const s=statSync(path.join(ROOT,f));if(s.isFile())hash.update(`${f}:${s.size}:${s.mtimeMs}\n`);}
 }
 return hash.digest('hex');
}
function step(label,...commands){
 const from=performance.now();
 return Promise.all(commands.map(args=>new Promise(resolve=>{
  const child=spawn(process.execPath,args,{cwd:ROOT,stdio:['ignore','pipe','pipe']});let output='';
  for(const s of [child.stdout,child.stderr])s.on('data',d=>{output+=d;});
  child.on('close',code=>resolve({args,code,output}));
 }))).then(runs=>{
  const failed=runs.filter(r=>r.code!==0);
  console.log(`${failed.length?'FAIL':'PASS'} ${label} ${elapsed(from)}`);
  for(const r of failed)console.log(`${r.output.slice(-3500)}\n  reproduce: node ${r.args.join(' ')}`);
  return !failed.length;
 });
}

// FUSE (sshfs), 9p, NFS and SMB: every test reads the 58 MB worker, so these are about ten times slower.
if([0x65735546,0x01021997,0x6969,0xff534d42,0xfe534d42].includes(statfsSync(ROOT).type>>>0))
 console.log('NOTE This checkout is on a network or shared mount. Builds and tests are about 10x faster in a worktree on the local disk: git worktree add ~/worktrees/<topic> -b <branch> origin/main');

let ok=true,names=suiteNames();
const {base,files}=changedFiles(),plan=planBrowserTests(files);
if(positionals.length){
 names=names.filter(n=>positionals.some(p=>n.includes(p.replace(/^tests\/|\.mjs$/g,''))));
 if(!names.length){console.error('No test matches.\n\n'+USAGE);process.exit(2);}
}else{
 console.log(`${files.length} changed file(s) since ${base.slice(0,9)}: CI runs ${plan.scope==='full'?'all':plan.scope==='none'?'no':plan.tests.length} browser tests`);
 names=names.filter(n=>testKind(n)==='node');
}
const skip=!positionals.length&&!o.all&&files.length>0&&files.every(f=>/\.md$|^LICENSE$/.test(f));
if(skip)console.log('Only documents changed: build and tests skipped (--all runs them; CI always runs the Node tests).');
else{
 const stamp=buildStamp();
 if(BUILT.every(f=>existsSync(path.join(ROOT,f)))&&existsSync(STAMP)&&readFileSync(STAMP,'utf8')===stamp)console.log('PASS build (up to date)');
 else{
  ok=await step('build',['scripts/build-cloudflare.mjs'])&&await step('package',['scripts/package-selfhost.mjs']);
  if(!ok)process.exit(1);
  mkdirSync(path.dirname(STAMP),{recursive:true});writeFileSync(STAMP,buildStamp());
 }
}
if(!positionals.length)ok=await step('gates',['scripts/debt-check.mjs',...(skip?['--fast']:['--worker','worker/index.js'])],...(skip?[]:[['scripts/verify-release.mjs'],['scripts/dx-doctor.mjs','--dry-compose']]));

const related=plan.scope==='full'?relatedBrowserTests(base,files).map(r=>r.name):plan.tests;
if(!skip){
 if(o.browser&&!positionals.length)names.push(...related);
 // Tests that name a changed file go first, so a failure caused by the change shows up early.
 const text=n=>readFileSync(path.join(ROOT,'tests',n+'.mjs'),'utf8'),near=new Set(names.filter(n=>files.some(f=>f===`tests/${n}.mjs`||text(n).includes(path.basename(f)))));
 names.sort((a,b)=>near.has(b)-near.has(a));
 const from=performance.now(),results=await runTests(names,{jobs:o.jobs?Number(o.jobs):undefined,onResult:r=>{if(!r.passed||positionals.length)printResult(r);}});
 printSummary(results,performance.now()-from);
 ok=ok&&results.every(r=>r.passed);
}
if(!positionals.length&&!o.browser&&related.length)console.log(`Browser tests ${plan.scope==='full'?'most related to this change (CI runs all of them)':'CI will run'}:\n  npm test -- ${related.join(' ')}`);
console.log(`${ok?'OK':'FAILED'} in ${elapsed(started)}`);
if(!ok)process.exitCode=1;
