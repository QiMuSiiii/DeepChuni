import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {localDB} from '../scripts/local-db.mjs';
import worker from '../worker/index.js';
const app=fs.readFileSync('src/app.js','utf8'),context=vm.createContext({crypto,console,localStorage:{getItem:()=>null},document:{querySelector:()=>null,querySelectorAll:()=>[]},setTimeout,clearTimeout});
const code=['domain.js','score-domain.js'].map(f=>fs.readFileSync('src/'+f,'utf8')).join('\n')+'\n'+app.slice(0,app.indexOf("$('#bindBtn').onclick="))+'\n'+['refactor-domain.js','insights-domain.js','tools67.js','random68.js'].map(f=>fs.readFileSync('src/'+f,'utf8')).join('\n');vm.runInContext(code,context);const run=s=>vm.runInContext(s,context);
run("var sample68={id:999,title:'Everything Will Be One',constant:15.4,level_index:3,version:24500,chartVersion:24500,played:true,score:1005736,full_combo:null};sample68.rating=rating(sample68.constant,sample68.score);var advice68=recommendRating([sample68],{region:'cn',version:24500})[0];");
// v70 supersedes the earlier sub-cent recommendation requirement.
assert.equal(run('advice68.targetScore'),1005750);assert.equal(run('advice68.singleGain'),.01);assert.ok(run('advice68.gain')>0);assert.equal(run('adviceGainText(advice68.singleGain,2)'),'0.01');
run('var groups68=Array.from({length:2000},(_,i)=>[{id:i,level_index:2},{id:i,level_index:3}]);');for(let i=0;i<30;i++){run('var picked68=sampleRandomSongs(groups68,50);');assert.equal(run('picked68.length'),50);assert.equal(run('new Set(picked68.map(r=>r.id)).size'),50);}assert.equal(run('sampleRandomSongs([],3).length'),0);assert.equal(run('sampleRandomSongs(groups68.slice(0,2),50).length'),2);
const DB=localDB(),env={DB,DATA_KEY:'68'.repeat(32),LXNS_CATALOG_VERSION:'24000'};
try{
 const res=await worker.fetch(new Request('https://range68.test/api/auth/register',{method:'POST',headers:{Origin:'https://range68.test'},body:JSON.stringify({username:'range68_fixture',password:'local fixture password 68'})}),env);assert.equal(res.status,201);const user=await res.json();
 const account=await DB.prepare('SELECT id FROM users WHERE username=?').bind('range68_fixture').first();
 for(const [i,value]of [16.49,16.5,17.49,17.5,17.51].entries()){
  await DB.prepare('INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at) VALUES(?,?,?,?,?,?,?,?)').bind('range-'+i,account.id,'lxns','personal','range-'+i,'fixture',JSON.stringify({player:{rating:value},scores:[]}),Date.now()).run();
  await DB.prepare('INSERT INTO samples(sample_key,user_id,source_id,version,rating_band,submitted_at) VALUES(?,?,?,?,?,?)').bind('range-'+i,account.id,'range-'+i,24000,Math.floor(value*2)/2,Date.now()).run();await DB.prepare('INSERT INTO sample_charts VALUES(?,?,?,?,?,?,?)').bind('range-'+i,3,3,1007500,'sss','',0).run();
 }
 const get=async q=>worker.fetch(new Request('https://range68.test/api/community?version=24000&'+q),env);
 const range=await (await get('ratingMin=16.5&ratingMax=17.5')).json();assert.equal(range.sampleCount,3);assert.equal(range.charts[0].played,3);assert.equal((await (await get('ratingMin=17.5&ratingMax=17.5')).json()).sampleCount,1);assert.equal((await (await get('band=17.5')).json()).sampleCount,2,'legacy half-point band remains compatible');
 for(const q of ['ratingMin=18&ratingMax=17','ratingMin=x&ratingMax=17.5','ratingMin=16.5','ratingMin=&ratingMax=17.5','ratingMin=0&ratingMax=99'])assert.equal((await get(q)).status,400);
 console.log('PASS update68: reported case now advances to at least +0.01 (v70 policy), unique O(k) random sampling, inclusive precise Rating range and legacy compatibility; no migration.');
}finally{DB.close();}
