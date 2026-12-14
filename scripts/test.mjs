import {spawnSync} from 'node:child_process';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {suiteNames} from './test-suite.mjs';
// `npm test -- --shard 2/6` runs every 6th test starting with the 2nd, so shards can run in parallel.
// `--node-only` runs all non-browser pure-Node tests (fast, zero Playwright dependency, blocking in CI).
const nodeOnly=process.argv.includes('--node-only');
const i=process.argv.indexOf('--shard'),shard=i>=0?String(process.argv[i+1]):'';
const [k,n]=shard?(/^\d+\/\d+$/.test(shard)?shard.split('/').map(Number):[0,0]):[1,1];
if(!(k>=1&&k<=n)){console.error('Usage: npm test -- [--node-only] [--shard <k>/<n>]  (1 <= k <= n)');process.exit(2);}
const isBrowserSuite=name=>{
 if(name.endsWith('-browser'))return true;
 const src=readFileSync('tests/'+name+'.mjs','utf8');
 return /playwright|dx-style-golden|chromium\.launch/.test(src);
};
const selected=nodeOnly?suiteNames().filter(name=>!isBrowserSuite(name)):suiteNames();
const files=selected.filter((_,j)=>j%n===k-1);
const results=[];for(const name of files){const file='tests/'+name+'.mjs',start=Date.now(),run=spawnSync(process.execPath,[file],{encoding:'utf8',timeout:60000}),ms=Date.now()-start;results.push({file,passed:run.status===0,ms,output:run.stdout+run.stderr});console.log((run.status===0?'PASS ':'FAIL ')+file+' '+(ms/1000).toFixed(1)+'s');if(run.status!==0)console.log((run.stdout+run.stderr).slice(-3500));}
const dir='.work/validation/'+JSON.parse(readFileSync('VERSION.json','utf8')).version;
mkdirSync(dir,{recursive:true});writeFileSync(dir+'/test-results'+(nodeOnly?'-node':'')+(n>1?'-'+k+'of'+n:'')+'.json',JSON.stringify({build:JSON.parse(readFileSync('build-info.json','utf8')),nodeOnly:nodeOnly||undefined,shard:n>1?shard:undefined,passed:results.filter(x=>x.passed).length,total:results.length,results},null,2)+'\n');
console.log(results.filter(x=>x.passed).length+'/'+results.length+' test groups passed.');if(results.some(x=>!x.passed))process.exitCode=1;
