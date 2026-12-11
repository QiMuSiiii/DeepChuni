import {spawnSync} from 'node:child_process';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {suiteNames} from './test-suite.mjs';
const files=suiteNames();
const results=[];for(const name of files){const file='tests/'+name+'.mjs',run=spawnSync(process.execPath,[file],{encoding:'utf8',timeout:60000});results.push({file,passed:run.status===0,output:run.stdout+run.stderr});console.log((run.status===0?'PASS ':'FAIL ')+file);if(run.status!==0)console.log((run.stdout+run.stderr).slice(-3500));}
mkdirSync('.work/validation/'+JSON.parse(readFileSync('VERSION.json','utf8')).version,{recursive:true});writeFileSync('.work/validation/'+JSON.parse(readFileSync('VERSION.json','utf8')).version+'/test-results.json',JSON.stringify({build:JSON.parse(readFileSync('build-info.json','utf8')),passed:results.filter(x=>x.passed).length,total:results.length,results},null,2)+'\n');
console.log(results.filter(x=>x.passed).length+'/'+results.length+' test groups passed.');if(results.some(x=>!x.passed))process.exitCode=1;
