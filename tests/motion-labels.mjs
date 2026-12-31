import assert from 'node:assert/strict';
import {randomUUID,randomBytes,createHash} from 'node:crypto';
import app from '../deploy/cloudflare/app.mjs';
import {adminConsole} from '../deploy/cloudflare/admin-console.mjs';
import {localDB} from '../scripts/local-db.mjs';

const DB=localDB(),origin='https://test.invalid';
const identity={chartKey:'504-3',geometrySha256:'a'.repeat(64)};
const geometry={...identity,title:'Calamity Fortune',measureStartsMs:[0,2000,4000,6000],notes:[
 [0,1,240.002,'tap',240.002],[2,1,240.002,'air',240.002],[4,2,2050,'slide',3100],[7,3,4321,'airhold',5150]
]};
let pulls=0;
const env={DB,ADMIN_TOKEN:randomBytes(32).toString('hex'),ASSETS:{
 async fetch(request){
  assert.equal(request.headers.has('Cookie'),false);
  pulls++;
  return new URL(request.url).pathname==='/motion/data/504-3.json'?Response.json(geometry):new Response('',{status:404});
 }
}};
const ctx={waitUntil(){}};
const draft='/api/motion-labels/draft',summary='/api/motion-labels/coverage',history='/api/admin/console/motion-labels';
const query='?'+new URLSearchParams(identity);
const catalog='/api/motion-labels/catalog',chartRef=identity.chartKey+'.'+identity.geometrySha256;
const batchQuery=(...ids)=>catalog+'?charts='+ids.join(',');
async function account(name){
 const id=randomUUID(),token=randomBytes(32).toString('hex');
 await DB.prepare("INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at) VALUES (?,?,?,'','',?)")
  .bind(id,name,'Player '+name,Date.now()).run();
 await DB.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)')
  .bind(createHash('sha256').update(token).digest('hex'),id,Date.now()+60000).run();
 return {id,cookie:'chuni_session='+token};
}
async function call(path,actor,body,headers={},method=body?'PUT':'GET'){
 const req=new Request(origin+path,{method,headers:{Origin:origin,'Content-Type':'application/json',
  ...(actor?{Cookie:actor.cookie}:{}),...headers},body:body&&JSON.stringify(body)});
 const res=path.startsWith('/api/admin/')?await adminConsole(req,env,ctx):await app.fetch(req,env,ctx);
 assert.match(res.headers.get('Cache-Control')||'',/no-store/);
 return {status:res.status,value:await res.json(),cookie:res.headers.get('Set-Cookie')?.split(';')[0]};
}
async function expect(p,status=200,code){
 const result=await p;
 assert.equal(result.status,status,JSON.stringify(result.value).slice(0,220));
 if(code)assert.equal(result.value.code,code);
 return result.value;
}

try{
 const preview='/api/motion-labels/preview';
 assert.deepEqual(await expect(call(preview)),{ok:true,version:null});
 await expect(call(preview,null,{}),405);
 const kit={CHART_KIT_VERSION:'test-release',MUNIPLAY_CHART_MASTER_KEY:'00'.repeat(32),SOCIAL_IMAGES:{}};
 for(const [mode,version] of [['off',null],['admin',null],['all','test-release']]){
  const response=await app.fetch(new Request(origin+preview),{...env,...kit,CHART_VIEWER:mode},ctx);
  assert.deepEqual(await response.json(),{ok:true,version});
 }
 const a=await account('alice'),b=await account('bob');
 const admin=await call('/api/admin/console/login',null,{token:env.ADMIN_TOKEN},{},'POST');
 assert.equal(admin.status,200);
 const tap={noteId:0,ms:240.0024,kind:'tap',endMs:240.0024,verified:true,hand:'L',primitive:'PALM_JOIN',subPrimitive:'join',fingers:['L2','L3'],comment:'private annotation'};
 const sleeve={noteId:2,hand:'L',verified:false,primitive:'CLOTH_AIR',subPrimitive:'air_wave',fingers:['L2'],
    airAction:{motion:'raise',dir:'upleft',peakCm:18,targetX:null}};
 const anchor={id:'test1',ms:530.4,x:5,zCm:1.25,deckV:.3,interp:'pchip',verified:true};
 const first={measure:1,notes:[tap,sleeve],wristAnchors:{L:[anchor]}};
 const start={hand:'L',primitive:'PALM_JOIN',subPrimitive:'join',fingers:['L2','L3'],row:'auto'};
 const slide={noteId:4,verified:true,...start,holdBodyPosture:'palm',slideRelays:[
   {...start,startMs:2050.0004,endMs:2500,handoffMode:null},
   {...start,hand:'R',fingers:['R2','R3'],startMs:2500,endMs:3100.0003,handoffMode:'overlap_relay'}
 ]};
 const second={measure:2,notes:[slide]};
 const third={measure:3,notes:[{...sleeve,noteId:7,subPrimitive:'air_hold',airAction:{motion:'hold',peakCm:14,tailMotion:'lower'}}]};
 const payload=(user,rev,measures)=>({...identity,ownerId:user.id,baseRevision:rev,requestId:randomUUID(),measures});
 const batch=payload(a,0,[first,second]);
 const save=(data=batch,actor=a,headers)=>call(draft,actor,data,headers);
 const own=actor=>expect(call(draft+query,actor));
 const progress=()=>expect(call(summary+query));
 assert.deepEqual(await progress(),{ok:true,measures:[]});
 assert.deepEqual(await expect(call(batchQuery(chartRef))),{ok:true,signedIn:false,items:[]});
 await expect(call(catalog),400);
 await expect(call(batchQuery(chartRef)+'&ownerId='+b.id,a),400);
 await expect(call(batchQuery(chartRef)+'&charts='+chartRef),400);
 await expect(call(batchQuery(chartRef,chartRef)),400);
 await expect(call(batchQuery('504-3.garbage')),400);
 await expect(call(batchQuery('../504-3.'+identity.geometrySha256)),400);
 await expect(call(batchQuery(chartRef),a,{}),405);
 const many=Array.from({length:81},(_,i)=>(i+1)+'-3.'+identity.geometrySha256);
 await expect(call(batchQuery(...many)),400);
 assert.deepEqual((await expect(call(batchQuery(...many.slice(0,80)),a))).items,[]);
 await expect(call(draft+query),401,'LOGIN');
 await expect(save(batch,null),401,'LOGIN');
 await expect(save(batch,b),409,'OWNER_CHANGED');
 await expect(save(batch,a,{Origin:'https://another.invalid'}),403,'ORIGIN');
 await expect(save(batch,a,{'Sec-Fetch-Site':'cross-site'}),403,'ORIGIN');
 await expect(save(batch,a,{'Content-Type':'text/plain'}),415);
 await expect(save({...batch,comment:'广'.repeat(90000)}),413);
 await expect(save({...batch,userId:b.id}),400);
 await expect(save({...batch,geometrySha256:'b'.repeat(64)}),409,'CHART_CHANGED');
 await expect(save({...batch,chartKey:'../../5'}),400);
 await expect(save({...batch,chartKey:'505-3'}),404);
 await expect(save({...batch,measures:Array(33).fill(first)}),400);
 await expect(save({...batch,measures:[first,first]}),400);
 await expect(save({...batch,measures:[{...first,measure:2}]}),400);
 await expect(save({...batch,measures:[{...first,wristAnchors:{L:[{...anchor,ms:2000}]}}]}),400);
 for(const note of [{...tap,noteId:1},{...tap,ms:100},{...tap,fingers:['R1']},{...tap,primitive:'__proto__'},
   {...tap,comment:'x'.repeat(301)},{...tap,ambiguous:true},{...tap,solverBaseline:{}},{...tap,source:'unauthorized'},
   {...tap,slidePosition:0},
   {...tap,airAction:{motion:'hold',peakCm:20,tailMotion:'lower'}}]){
  await expect(save({...batch,measures:[{measure:1,notes:[note]}]}),400);
 }
 for(const patch of [{slidePosition:-.01},{slidePosition:1.01},{slidePosition:'0.5'},{slidePosition:0,contactX:0}]){
  await expect(save({...batch,measures:[{...second,notes:[{...slide,...patch}]}]}),400);
 }
 const broken=structuredClone(second);
 broken.notes[0].slideRelays[1].startMs=2502;
 await expect(save({...batch,measures:[broken]}),400);
 await expect(save({...batch,measures:[{...first,notes:[tap,tap]}]}),400);
 assert.equal((await own(a)).revision,0);
 const created=await expect(save());
 assert.equal(created.revision,1);
 assert.deepEqual(created.measures,[1,2]);
 const oldPulls=pulls;
 assert.deepEqual(await own(b),{ok:true,ownerId:b.id,revision:0,measures:[]});
 const current=await own(a);
 assert.equal(current.measures[0].notes[0].comment,tap.comment);
 assert.equal(current.measures[1].notes[0].slideRelays[1].hand,'R');
 assert.deepEqual(await progress(),{ok:true,measures:[1,2]});
 assert.equal(pulls,oldPulls,'draft reads and anonymous coverage do not load geometric assets');
 assert.equal((await expect(save())).replayed,true);
 await expect(save({...batch,measures:[first]}),409,'REQUEST_CONFLICT');
 await expect(save(payload(a,0,[third])),409,'REVISION_CONFLICT');
 assert.equal((await expect(save(payload(a,1,[second])))).noChange,true);
 await expect(save(payload(a,1,[{...third,wristAnchors:{L:[{...anchor,ms:4444}]}}])),400);
 assert.equal((await expect(save(payload(b,0,[first]),b))).revision,1);
 // A third player on the same measure cannot inflate the anonymous count.
 // An unrelated chart and an old geometry must not inflate it either.
 const c=await account('carol'),oldHash='b'.repeat(64),otherKey='700-2';
 const insert=DB.prepare('INSERT INTO motion_label_sections VALUES(?,?,?,?,?,?,?)');
 for(const [chart,digest,m] of [[identity.chartKey,identity.geometrySha256,1],[identity.chartKey,oldHash,3],[otherKey,oldHash,3]]){
  await insert.bind(c.id,chart,digest,m,'{}',2,'[]').run();
 }
 const batchPulls=pulls;
 const otherChart={chartKey:otherKey,geometrySha256:oldHash,mine:0,others:1};
 const badges=batchQuery(chartRef,otherKey+'.'+oldHash,'701-2.'+oldHash);
 for(const [actor,mine,others] of [[a,2,1],[b,1,2],[null,0,2],[{cookie:'chuni_session='+'0'.repeat(64)},0,2]]){
  const response=await expect(call(badges,actor));
  response.items.sort((x,y)=>x.chartKey.localeCompare(y.chartKey));
  assert.deepEqual(response,{ok:true,signedIn:mine>0,items:[{...identity,mine,others},otherChart]});
 }
 assert.deepEqual((await expect(call(batchQuery(identity.chartKey+'.'+oldHash),a))).items,
  [{...identity,geometrySha256:oldHash,mine:0,others:1}]);
 assert.equal(pulls,batchPulls,'the batch uses stored sections without per-chart asset reads');
 await DB.prepare('DELETE FROM users WHERE id=?').bind(c.id).run();
 const newTap={...tap,hand:'R',primitive:'INDEP_PRESS',subPrimitive:'press',fingers:['R2']};
 const update=payload(a,1,[{measure:1,notes:[newTap]}]);
 const pair=await Promise.all([save(update),save(update)]);
 assert.deepEqual(pair.map(r=>r.status),[200,200]);
 assert.equal(pair.filter(r=>r.value.replayed).length,1);
 assert.equal((await own(a)).revision,2);
 assert.equal((await own(b)).measures[0].notes[0].hand,'L');
 assert.deepEqual((await own(a)).measures[1],current.measures[1]);
 await expect(call(history),401);
 await expect(call(history,b),403);
 const list=await expect(call(history+'?user=alice&chartKey=504-3&measure=1&limit=1',admin));
 assert.equal(list.items[0].revision,2);
 assert.equal(list.items[0].username,'alice');
 assert.equal(list.items[0].noteCount,2);
 assert.equal(list.items[0].anchorCount,1);
 assert.equal(list.items[0].chartTitle,geometry.title);
 assert(!JSON.stringify(list).includes('private annotation'));
 assert(list.nextCursor);
 const older=await expect(call(history+'?user='+a.id+'&cursor='+encodeURIComponent(list.nextCursor),admin));
 assert.deepEqual(older.items.map(i=>i.revision),[1]);
 const id=list.items[0].id;
 await expect(call(history+'/'+id,b),403);
 const {item}=await expect(call(history+'/'+id,admin));
 assert.equal(item.changes[0].before.hand,'L');
 assert.equal(item.changes[0].after.hand,'R');
 assert.equal(item.changes[1].after,null);
 assert.equal(item.anchorChanges[0].after,null);
 assert.equal(item.anchorChanges[0].before.x,5);
 assert.equal((await expect(call(history+'?from='+(item.createdAt+1),admin))).items.length,0);
 assert.equal((await expect(call(history+'?user=alice&measure=2',admin))).items.length,1);
 await expect(call(history+'?cursor=oops',admin),400);
 await expect(call(history+'?from=5&to=2',admin),400);
 await expect(call(history+'?limit=100000',admin),400);
 const clear=(measure)=>({measure,notes:[]});
 const race=await Promise.all([save(payload(a,2,[third])),save(payload(a,2,[clear(2)]))]);
 assert.deepEqual(race.map(x=>x.status).sort(),[200,409]);
 const winner=await own(a);
 assert.equal(winner.revision,3);
 assert.deepEqual(winner.measures.map(m=>m.measure),race[0].status===200?[1,2,3]:[1]);
 assert.equal((await expect(save())).replayed,true);
 assert.deepEqual(await own(a),winner,'a retry can never reapply an older revision');
 await expect(save(payload(a,3,[clear(1),clear(2),clear(3)])));
 assert.deepEqual(await progress(),{ok:true,measures:[1]},'second player still covers measure one');
 assert.deepEqual(await own(a),{ok:true,ownerId:a.id,revision:4,measures:[]});
 await expect(save(payload(b,1,[clear(1)]),b));
 assert.deepEqual(await progress(),{ok:true,measures:[]});
 assert.deepEqual(await expect(call(batchQuery(chartRef),a)),{ok:true,signedIn:true,items:[]});
 const rows=await expect(call(history+'?chartKey=504-3',admin));
 assert.equal(rows.items.length,6,'empty retries, rejects and no-op do not append history');
 // A historical edit must never survive the loss of its corresponding state update.
 await DB.prepare("CREATE TRIGGER reject_test_section BEFORE INSERT ON motion_label_sections WHEN NEW.measure=2 BEGIN SELECT RAISE(ABORT,'test rollback'); END").run();
 await expect(save(payload(a,4,[first,second])),502);
 await DB.prepare('DROP TRIGGER reject_test_section').run();
 assert.deepEqual(await own(a),{ok:true,ownerId:a.id,revision:4,measures:[]});
 assert.equal((await expect(call(history,admin))).items.length,6);
 // Bound administrator login must check both stable id and username.
 env.ADMIN_USERNAME='bob';env.ADMIN_USER_ID=a.id;
 await expect(call(history,b),403);
 env.ADMIN_USER_ID=b.id;
 assert.equal((await expect(call(history,b))).items.length,6);
 await expect(call(history,b,{}, {},'POST'),405);
 // The optional fraction survives partial saves, including both edges. A
 // reset compares equal to an old draft without the field.
 let revision=2;
 for(const slidePosition of [0,.375,1,null]){
  const data=payload(b,revision,[{...second,notes:[{...slide,slidePosition}]}]);
  const result=await expect(save(data,b));
  assert.equal(result.revision,++revision);
  assert.equal((await own(b)).measures[0].notes[0].slidePosition??null,slidePosition);
  const row=(await expect(call(history+'?user='+b.id+'&measure=2',b))).items.find(r=>r.revision===revision);
  const [change]=(await expect(call(history+'/'+row.id,b))).item.changes;
  assert.equal(change.after.slidePosition??null,slidePosition);
  if(slidePosition===null)assert.equal(change.before.slidePosition,1);
 }
 assert.equal((await expect(save(payload(b,revision,[second]),b))).noChange,true);
 await expect(save(payload(b,revision,[clear(2)]),b));
 const original=await DB.prepare('SELECT * FROM motion_label_edits WHERE user_id=? LIMIT 1').bind(a.id).first();
 await DB.prepare(`WITH RECURSIVE seq(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM seq WHERE n<180)
  INSERT INTO motion_label_edits
  SELECT 'test-'||n,?,?,'test',?,n+100,'snapshot-'||n,'hash',?,'[]',0,0,'{}' FROM seq`)
  .bind(a.id,original.chart_key,original.geometry_sha256,Date.now()).run();
 await expect(save(payload(a,280,[first])),429,'RATE_LIMIT');
 assert.deepEqual(await progress(),{ok:true,measures:[]});
 await DB.prepare('DELETE FROM users WHERE id=?').bind(a.id).run();
 assert.equal((await DB.prepare('SELECT count(*) AS n FROM motion_label_edits WHERE user_id=?').bind(a.id).first()).n,0);
 console.log('Motion draft, public coverage, authenticated admin history, validation, idempotency and concurrency passed.');
}finally{
 DB.close();
}
