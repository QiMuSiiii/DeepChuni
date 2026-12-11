import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir,mkdtemp,readFile} from 'node:fs/promises';
import {createServer} from 'node:net';
import {resolve} from 'node:path';

await mkdir('.work',{recursive:true});
const fixture=await mkdtemp(resolve('.work','standalone48-'));
const probe=createServer();await new Promise(r=>probe.listen(0,'127.0.0.1',r));
const port=probe.address().port;await new Promise(r=>probe.close(r));
const origin='http://127.0.0.1:'+port;
let child;
async function start(){
 child=spawn(process.execPath,[resolve('deploy/standalone/server.mjs')],{cwd:fixture,env:{...process.env,PORT:String(port),PUBLIC_ORIGIN:origin,DATA_KEY:'',TRUST_PROXY:'',ADMIN_TOKEN:'standalone-fixture-token87'},stdio:['ignore','pipe','pipe']});
 await new Promise((accept,reject)=>{
  const timer=setTimeout(()=>reject(Error('Standalone did not start')),30000); // 55 MB bundle: allow for parallel-suite load
  child.once('error',e=>{clearTimeout(timer);reject(e)});
  child.once('exit',code=>{clearTimeout(timer);reject(Error('Standalone exited: '+code))});
  child.stdout.on('data',data=>{if(String(data).includes('listening on')){clearTimeout(timer);accept()}});
 });
}
async function stop(){if(!child||child.exitCode!==null)return;const closed=new Promise(r=>child.once('exit',r));child.kill();await closed;}
async function post(path,value){return fetch(origin+path,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(value)});}
try{
 await start();
 assert.deepEqual(await(await fetch(origin+'/healthz')).json(),{status:'ok'});
 assert.match(await(await fetch(origin+'/')).text(),/(?:DeepChuni|CHUNI RECORD)/);
 const script=await(await fetch(origin+'/app.js')).text();assert.doesNotThrow(()=>new Function(script));
 assert.match(script,/sample-rookie/);assert.doesNotMatch(script,/function aggregateDemoCommunity/);
 const jp=await(await fetch(origin+'/api/catalog/query?region=jp&constantVersion=25000')).json();
 assert.equal(jp.meta.libraryRegion,'jp');assert.ok(jp.songs.length>1600);
 let response=await post('/api/auth/register',{username:'standalone48',password:'standalone-smoke-48',displayName:'独立启动验证'});
 assert.equal(response.status,201);const cookie=response.headers.get('Set-Cookie').split(';')[0];
 const session=await(await fetch(origin+'/api/session',{headers:{Cookie:cookie}})).json();
 assert.equal(session.user.username,'standalone48');
 const admin=await post('/api/admin/console/login',{token:'standalone-fixture-token87'});assert.equal(admin.status,200);const adminCookie=admin.headers.get('Set-Cookie').split(';')[0];const userList=await(await fetch(origin+'/api/admin/users?sort=last_bound',{headers:{Cookie:adminCookie}})).json();assert.equal(userList.sort,'last_bound');assert.equal(userList.users[0].username,'standalone48');assert.match(await(await fetch(origin+'/admin')).text(),/DEEPCHUNI 管理后台/);
 const key=await readFile(resolve(fixture,'data/encryption.key'),'utf8');assert.equal(key.length,64);
 await stop();await start();
 assert.equal(await readFile(resolve(fixture,'data/encryption.key'),'utf8'),key,'restart retains the encryption key');
 response=await post('/api/auth/login',{username:'standalone48',password:'standalone-smoke-48'});
 assert.equal(response.status,200,'account persists across an independent process restart');
 console.log('Passed standalone48: clean Node/SQLite cold start, health/catalog/app, real registration/session, process restart, retained database/key and login. Test data stays outside release folders.');
}finally{await stop();}
