// `npm test`: runs the test suite (scripts/test-suite.mjs). For daily work use `npm run dx:test`.
import {parseArgs} from 'node:util';
import {planBrowserTests,changedFiles,printResult,printSummary,runTests,suiteNames,testKind,writeReport} from './test-suite.mjs';

const USAGE=`npm test -- [name ...] [options]
  name                 only tests whose file name contains one of these
  --kind node|browser  only this kind
  --changed            only the browser tests that the changed files need (with --base <ref>)
  --shard <k>/<n>      every n-th test, starting with the k-th
  --jobs <n>           tests at a time (default: by CPU and free memory)
  --timeout <seconds>  per test (default: node 60, browser 120)
  --retries <n>        rerun failures; a test that then passes is reported as flaky
  --list               print the selection and stop`;
let args;
try{
 args=parseArgs({allowPositionals:true,options:{kind:{type:'string'},'node-only':{type:'boolean'},changed:{type:'boolean'},base:{type:'string'},shard:{type:'string',default:'1/1'},jobs:{type:'string'},timeout:{type:'string'},retries:{type:'string'},list:{type:'boolean'},help:{type:'boolean',short:'h'}}});
}catch(e){console.error(e.message+'\n\n'+USAGE);process.exit(2);}
const {values:o,positionals:patterns}=args;
if(o.help){console.log(USAGE);process.exit(0);}
const fail=message=>{console.error(message+'\n\n'+USAGE);process.exit(2);};
const number=key=>{if(o[key]===undefined)return undefined;const n=Number(o[key]);if(!Number.isInteger(n)||n<0||(n===0&&key!=='retries'))fail(`--${key}: not a valid number: ${o[key]}`);return n;};
const kind=o['node-only']?'node':o.kind,[k,n]=/^\d+\/\d+$/.test(o.shard)?o.shard.split('/').map(Number):[0,0];
if(kind&&!['node','browser'].includes(kind))fail('--kind: node or browser');
if(!(k>=1&&k<=n))fail('--shard: <k>/<n> with 1 <= k <= n');
const jobs=number('jobs'),timeout=number('timeout'),retries=number('retries');

let names=o.changed?planBrowserTests(changedFiles(o.base).files).tests:suiteNames();
if(kind)names=names.filter(name=>testKind(name)===kind);
if(patterns.length)names=names.filter(name=>patterns.some(p=>name.includes(p.replace(/^tests\/|\.mjs$/g,''))));
if(!names.length&&!o.changed)fail('No test matches.');
names=names.filter((_,i)=>i%n===k-1);
if(o.list){for(const name of names)console.log(`${testKind(name).padEnd(8)}tests/${name}.mjs`);console.log(names.length+' test groups');process.exit(0);}

const start=performance.now();
const results=await runTests(names,{jobs,timeoutMs:timeout&&timeout*1000,retries,onResult:printResult});
printSummary(results,performance.now()-start);
writeReport(results,(o['node-only']?'-node':'')+(n>1?`-${k}of${n}`:''),{nodeOnly:o['node-only'],shard:n>1?o.shard:undefined});
if(results.some(r=>!r.passed))process.exitCode=1;
