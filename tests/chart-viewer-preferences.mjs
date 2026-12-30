import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import worker from '../worker/index.js';
import { localDB } from '../scripts/local-db.mjs';

const origin='https://viewer.test';
const env={DB:localDB(),DATA_KEY:randomBytes(32).toString('hex'),SOCIAL_IMAGES:{},
 CHART_KIT_VERSION:'fixture',MUNIPLAY_CHART_MASTER_KEY:randomBytes(32).toString('hex')};
let cookie='';
async function call(path,method='GET',body,status=200){
 const jobs=[];
 const res=await worker.fetch(new Request(origin+path,{method,headers:{Origin:origin,Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify(body)}),env,{waitUntil:p=>jobs.push(p)});
 await Promise.all(jobs);
 assert.equal(res.status,status,path);
 if(res.headers.has('set-cookie'))cookie=res.headers.get('set-cookie').split(';')[0];
 return res.json();
}
delete env.CHART_KIT_VERSION;
assert.equal((await call('/api/session')).chartKit,undefined);
env.SOCIAL_IMAGES.head=async key=>key.endsWith('/VERSION.json')?{size:1}:null;
assert.equal((await call('/api/session')).chartKit,'d5fabac-20261231-dev-0eb2eb46');
env.CHART_KIT_VERSION='fixture';
env.CHART_VIEWER='off';
assert.equal((await call('/api/session')).chartKit,undefined);
env.CHART_VIEWER='admin';
assert.equal((await call('/api/session')).chartKit,undefined);
env.CHART_VIEWER='all';
assert.equal((await call('/api/session')).chartKit,'fixture');
await call('/api/auth/register','POST',{username:'viewer_player',password:'viewer-test-password'},201);
const path='/api/account/preferences',settings={speed:7,measuresPerColumn:null,fieldWallLevel:3,layers:{tempo:true}};
await call(path,'PUT',{chartViewer:settings});
await call(path,'PUT',{chartViewerOwner:'different-account',chartViewer:{}},409);
for(const chartViewer of [null,[],true,'bad',{text:'谱'.repeat(700)}]){
 await call(path,'PUT',{chartViewer},400);
}
await call(path,'PUT',{lowMotion:true});
assert.deepEqual((await call(path)).preferences.chartViewer,settings);
assert.deepEqual((await call('/api/session')).user.preferences.chartViewer,settings);
