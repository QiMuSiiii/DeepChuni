import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import worker from '../worker/index.js';
import {localDB} from '../scripts/local-db.mjs';

const DB=localDB(),origin='https://preview.test',env={DB,DATA_KEY:'67'.repeat(32)};
const request=(path,{method='GET',cookie='',data}={})=>worker.fetch(new Request(origin+path,{
 method,headers:{Origin:origin,Cookie:cookie,...data?{'Content-Type':'application/json'}:{}},
 ...data?{body:JSON.stringify(data)}:{}
}),env);

try{
 const reg=await request('/api/auth/register',{method:'POST',data:{username:'stats109_fixture',password:'local-test-only-109'}});
 assert.equal(reg.status,201,await reg.clone().text());
 const cookie=reg.headers.get('set-cookie').split(';')[0],user=(await reg.json()).user;
 const payload=JSON.stringify({player:{name:'OWNED TITLE FIXTURE',rating:16.52,trophy:{name:'Current',color:'silver'}},scores:[],meta:{version:24000}});
 const addSource=async(id,owner,provider,tag)=>DB.prepare('INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,source_tag,synced_at) VALUES(?,?,?,?,?,?,?,?,?)')
  .bind(id,owner,provider,provider,id,'',payload,tag,Date.now()).run();
 await addSource('stats109-lxns',user.id,'lxns','hand');
 await addSource('stats109-fish',user.id,'fish','other');
 await addSource('stats109-json',user.id,'json','cn_arcade');
 const session=await (await request('/api/session',{cookie})).json();
 assert.ok(session.sources.filter(s=>['lxns','fish'].includes(s.provider)).every(s=>s.sourceTag==='cn_arcade'));
 for(const id of ['stats109-lxns','stats109-fish']){
  assert.equal((await request('/api/sources/'+id+'/tag',{cookie,method:'PATCH',data:{sourceTag:'other'}})).status,400);
 }
 assert.equal((await request('/api/sources/stats109-json/tag',{cookie,method:'PATCH',data:{sourceTag:'other'}})).status,200);

 for(const [i,rating] of [16.52,16.55,null].entries()){
  const id='cohort109-'+i;
  await DB.prepare("INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at) VALUES(?,?,?,'fixture','fixture',?)").bind(id,id,id,0).run();
  await addSource(id,id,'json','cn_arcade');
  await DB.prepare('INSERT INTO samples(sample_key,user_id,source_id,version,rating_band,rating,submitted_at) VALUES(?,?,?,24000,16.5,?,?)').bind(id,id,id,rating,i+1).run();
  await DB.prepare("INSERT INTO sample_charts(sample_key,song_id,difficulty,score,rank,lamp,in_best) VALUES(?,3,3,?,'sssp','alljustice',1)").bind(id,1010000-i*100).run();
 }
 const path='/api/community?version=24000&ratingMin=16.5&ratingMax=16.6';
 const [legacy,compact]=await Promise.all([request(path),request(path+'&format=compact')]).then(results=>Promise.all(results.map(r=>r.json())));
 assert.equal(legacy.sampleCount,3);
 assert.equal(legacy.charts[0].average,1009900);
 assert.equal(legacy.charts[0].max_score,1);
 assert.equal(compact.charts[0][compact.columns.indexOf('score_total')],3029700);
 assert.ok(JSON.stringify(compact.charts).length<JSON.stringify(legacy.charts).length);
 await request('/api/community?version=24000&ratingMin=16.51&ratingMax=16.58&format=compact');
 assert.equal((await DB.prepare("SELECT COUNT(*) n FROM read_cache99 WHERE cache_key LIKE 'community227:%'").first()).n,1);
 await DB.prepare("DELETE FROM samples WHERE sample_key='cohort109-0'").run();
 assert.deepEqual((await(await request(path)).json()).charts,[]);

 const inventory='/api/sources/stats109-lxns/trophies';
 assert.equal((await request(inventory)).status,401);
 const imported=await request(inventory,{cookie,method:'PUT',data:{trophies:[
  {name:'全正义【ULT】· 验证称号',color:'ultima'},{name:'其他活动称号',color:'gold'}
 ]}});
 assert.equal(imported.status,200,await imported.clone().text());
 const {trophies}=await imported.json();
 const title=trophies.find(t=>t.group==='aj-ult');
 assert.ok(title&&title.id<0);
 const preference=await request('/api/sources/stats109-lxns/preferences',{cookie,method:'PATCH',data:{trophyId:title.id,board:'none',avatar:'avatar-blue-whale-reference'}});
 assert.equal(preference.status,200,await preference.clone().text());
 assert.equal((await preference.json()).preferences.trophyDisplay.name,title.name);
 assert.equal((await request('/api/sources/stats109-lxns/preferences',{cookie,method:'PATCH',data:{trophyId:-1,board:'none',avatar:'avatar-blue-whale-reference'}})).status,403);

 const support=JSON.parse(readFileSync('src/chunisupport-map.json','utf8')).byChart;
 assert.ok(Object.keys(support).length>=6900);
 assert.ok(Object.values(support).every(([value])=>Number.isFinite(value)&&value>0));
 assert.ok(Object.values(support).filter(([,substituted])=>substituted).every(([value])=>Number.isFinite(value)&&value>0));
 console.log('PASS v109 stats and titles: exact cohorts, compact cache reuse, withdrawal, fixed source tags, authenticated inventory and equip, tentative constants.');
}finally{DB.close();}
