import {spawnSync} from 'node:child_process';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {suiteNames} from './test-suite.mjs';
// `npm test -- --shard 2/6` runs every 6th test starting with the 2nd, so shards can run in parallel.
const i=process.argv.indexOf('--shard'),shard=i>=0?process.argv[i+1]:'';
const [k,n]=shard?shard.split('/').map(Number):[1,1];
if(!(Number.isInteger(k)&&Number.isInteger(n)&&k>=1&&k<=n)){console.error('Usage: npm test -- --shard <k>/<n>  (1 <= k <= n)');process.exit(2);}
const files=suiteNames().filter((_,j)=>j%n===k-1);
const results=[];for(const name of files){const file='tests/'+name+'.mjs',start=Date.now(),run=spawnSync(process.execPath,[file],{encoding:'utf8',timeout:60000}),ms=Date.now()-start;results.push({file,passed:run.status===0,ms,output:run.stdout+run.stderr});console.log((run.status===0?'PASS ':'FAIL ')+file+' '+(ms/1000).toFixed(1)+'s');if(run.status!==0)console.log((run.stdout+run.stderr).slice(-3500));}
const dir='.work/validation/'+JSON.parse(readFileSync('VERSION.json','utf8')).version;
mkdirSync(dir,{recursive:true});writeFileSync(dir+'/test-results'+(n>1?'-'+k+'of'+n:'')+'.json',JSON.stringify({build:JSON.parse(readFileSync('build-info.json','utf8')),shard:n>1?shard:undefined,passed:results.filter(x=>x.passed).length,total:results.length,results},null,2)+'\n');
console.log(results.filter(x=>x.passed).length+'/'+results.length+' test groups passed.');if(results.some(x=>!x.passed))process.exitCode=1;
