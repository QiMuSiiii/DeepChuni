import assert from 'node:assert/strict';
import {randomUUID,randomBytes,createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import app from '../deploy/cloudflare/app.mjs';
import {adminConsole} from '../deploy/cloudflare/admin-console.mjs';
import {localDB} from '../scripts/local-db.mjs';
import {prefill} from '../src/motion/labeler/core/prefill.mjs';
import {publishedReference,playbackDocument,restoreDraft,partition} from '../src/motion/labeler/ui/site.mjs';

const DB=localDB(),origin='https://test.invalid';
const identity={chartKey:'504-3',geometrySha256:'a'.repeat(64)};
const geometry={...identity,title:'Calamity Fortune',measureStartsMs:[0,2000,4000,6000],notes:[
 [0,1,240.002,'tap',240.002],[2,1,240.002,'air',240.002],[4,2,2050,'slide',3100],
 [5,2,3300,'hold',3900],[7,3,4321,'airhold',5150],[8,3,5200,'airslide',5600],
 [9,3,5630,'airaction',5630],[10,3,5800,'crush',5800]
]};
let pulls=0,catalogPulls=0;
const track={...identity,total:17,labelTotal:geometry.notes.length};
const env={DB,ADMIN_TOKEN:randomBytes(32).toString('hex'),ASSETS:{
 async fetch(request){
  assert.equal(request.headers.has('Cookie'),false);
  if(new URL(request.url).pathname==='/motion/catalog.json'){
   catalogPulls++;
   return Response.json({tracks:[track]});
  }
  pulls++;
  return new URL(request.url).pathname==='/motion/data/504-3.json'?Response.json(geometry):new Response('',{status:404});
 }
}};
const ctx={waitUntil(){}};
const draft='/api/motion-labels/draft',summary='/api/motion-labels/coverage',history='/api/admin/console/motion-labels';
const query='?'+new URLSearchParams(identity);
const catalog='/api/motion-labels/catalog',chartRef=identity.chartKey+'.'+identity.geometrySha256;
const progressPath='/api/motion-labels/progress';
const sharedPath='/api/motion-labels/shared';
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
 assert.deepEqual(await expect(call(sharedPath+query.replace('504-3','999999-4'))),{ok:true,measures:[]});
 await expect(call(sharedPath),400);
 await expect(call(sharedPath+query+'&ownerId='+a.id,a),400);
 await expect(call(sharedPath+query+'&chartKey=504-3'),400);
 await expect(call(sharedPath+query+'&revision=1'),400);
 await expect(call(sharedPath+query+'&id='+randomUUID()),400);
 await expect(call(sharedPath+query,b,{}),405);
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
 const hold={noteId:5,verified:true,...start,holdBodyPosture:'palm',slideRelays:[
   {...start,startMs:3300,endMs:3600,handoffMode:null},
   {...start,hand:'R',fingers:['R2','R3'],startMs:3600,endMs:3900,handoffMode:'overlap_relay'}
 ]};
 const headOnly={...hold,ignoreHoldBody:true};
 const third={measure:3,notes:[{...sleeve,noteId:7,subPrimitive:'air_hold',airAction:{motion:'hold',peakCm:14,tailMotion:'lower'}}]};
 const airStart={hand:'L',primitive:'CLOTH_AIR',subPrimitive:'air_hold',fingers:['L2'],row:'auto'};
 const sky=[{...third.notes[0],slideRelays:[
   {...airStart,startMs:4321,endMs:4600,handoffMode:null},
   {...airStart,hand:'R',fingers:['R2'],startMs:4600,endMs:5150,handoffMode:'overlap_relay'}
  ]},...[8,9,10].map(noteId=>({...sleeve,noteId}))];
 const borrowed=sky.map(n=>({...n,ignoreAirMotion:true}));
 const segmented=(n,ignoreMotion)=>({...n,slideRelays:n.slideRelays.map((s,i)=>i?{...s,ignoreMotion}:s)});
 const payload=(user,rev,measures)=>({...identity,ownerId:user.id,baseRevision:rev,requestId:randomUUID(),measures});
 const batch=payload(a,0,[first,second]);
 const save=(data=batch,actor=a,headers)=>call(draft,actor,data,headers);
 const own=actor=>expect(call(draft+query,actor));
 const progress=()=>expect(call(summary+query));
 const reviewed=(actor=null)=>expect(call(progressPath,actor));
 const report=n=>({ok:true,items:n?[{...identity,reviewed:n,total:geometry.notes.length}]:[]});
 assert.deepEqual(await reviewed(),report(0));
 await expect(call(progressPath+'?ownerId='+a.id,a),400);
 await expect(call(progressPath+'?total=1'),400);
 await expect(call(progressPath,a,{}),405);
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
   {...tap,slidePosition:0},{...tap,ignoreHoldBody:true},{...sleeve,ignoreHoldBody:true},
   {...tap,airAction:{motion:'hold',peakCm:20,tailMotion:'lower'}}]){
  await expect(save({...batch,measures:[{measure:1,notes:[note]}]}),400);
 }
 for(const patch of [{slidePosition:-.01},{slidePosition:1.01},{slidePosition:'0.5'},{slidePosition:0,contactX:0}]){
  await expect(save({...batch,measures:[{...second,notes:[{...slide,...patch}]}]}),400);
 }
 for(const note of [{...slide,ignoreHoldBody:true},{...headOnly,kind:'slide'},
   ...[false,null,0,1,'true'].map(ignoreHoldBody=>({...hold,ignoreHoldBody}))]){
  await expect(save({...batch,measures:[{measure:2,notes:[note]}]}),400);
 }
 await expect(save({...batch,measures:[{measure:3,notes:[{...third.notes[0],ignoreHoldBody:true}]}]}),400);
 for(const [measure,n] of [[1,tap],[1,{...tap,kind:'air'}],[2,slide],[2,hold]]){
  await expect(save({...batch,measures:[{measure,notes:[{...n,ignoreAirMotion:true}]}]}),400);
 }
 for(const ignoreAirMotion of [false,null,0,1,'true']){
  await expect(save({...batch,measures:[{measure:1,notes:[{...sleeve,ignoreAirMotion}]}]}),400);
 }
 const invalidSegment=structuredClone(borrowed[0]);
 invalidSegment.slideRelays[1].ignoreAirMotion=true;
 await expect(save({...batch,measures:[{measure:3,notes:[invalidSegment]}]}),400);
 for(const note of [{...slide,ignoreMotion:true},...[null,0,1,'true',{},[]].map(v=>segmented(slide,v))]){
  await expect(save({...batch,measures:[{measure:2,notes:[note]}]}),400);
 }
 await expect(save({...batch,measures:[{measure:1,notes:[{...tap,slideRelays:segmented(slide,true).slideRelays}]}]}),400);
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
 assert.deepEqual(await reviewed(a),report(2),'verified tap and slide count once each, irrespective of anchors and relays');
 assert.deepEqual(await reviewed(),report(2));
 assert.equal(catalogPulls,1,'public progress reuses one manifest for all charts');
 assert.equal(pulls,oldPulls,'progress does not fetch chart packets');
 assert.equal((await expect(save())).replayed,true);
 await expect(save({...batch,measures:[first]}),409,'REQUEST_CONFLICT');
 await expect(save(payload(a,0,[third])),409,'REVISION_CONFLICT');
 assert.equal((await expect(save(payload(a,1,[second])))).noChange,true);
 await expect(save(payload(a,1,[{...third,wristAnchors:{L:[{...anchor,ms:4444}]}}])),400);
 assert.equal((await expect(save(payload(b,0,[first]),b))).revision,1);
 assert.deepEqual(await reviewed(b),report(2),'a second user cannot inflate the same verified note');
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
 // Only the annotation changes. Restoring the body drops the flag from
 // both the draft and the next history record, with existing relays intact.
 for(const note of [headOnly,hold]){
  const measures=[{measure:2,notes:[slide,note]}];
  assert.equal((await expect(save(payload(b,revision,measures),b))).revision,++revision);
  const stored=(await own(b)).measures[0].notes[1];
  assert.equal(stored.kind,'hold');
  assert.equal(stored.ignoreHoldBody,note.ignoreHoldBody);
  assert.equal(stored.holdBodyPosture,'palm');
  assert.deepEqual(stored.slideRelays,hold.slideRelays);
  const row=(await expect(call(history+'?user='+b.id+'&measure=2',b))).items.find(r=>r.revision===revision);
  const changes=(await expect(call(history+'/'+row.id,b))).item.changes;
  assert.equal(changes.length,1);
  assert.deepEqual(changes[0].after,stored);
  if(note===hold)assert.equal(changes[0].before.ignoreHoldBody,true);
  assert.equal((await expect(save(payload(b,revision,measures),b))).noChange,true);
 }
 // A full measure replacement can remove just the flag without losing
 // the AIR-HOLD tail motion, relay ownership or the other AIR gestures.
 for(const notes of [borrowed,sky]){
  const measures=[{measure:3,notes}];
  assert.equal((await expect(save(payload(b,revision,measures),b))).revision,++revision);
  const stored=(await own(b)).measures.find(m=>m.measure===3).notes;
  assert.deepEqual(stored.map(n=>n.kind),['airhold','airslide','airaction','crush']);
  assert(stored.every(n=>n.ignoreAirMotion===notes[0].ignoreAirMotion));
  assert.equal(stored[0].airAction.tailMotion,'lower');
  assert.deepEqual(stored[0].slideRelays,sky[0].slideRelays);
  const row=(await expect(call(history+'?user='+b.id+'&measure=3',b))).items.find(r=>r.revision===revision);
  const changes=(await expect(call(history+'/'+row.id,b))).item.changes;
  assert.deepEqual(changes.map(c=>c.after),stored);
  if(notes===sky)assert(changes.every(c=>c.before.ignoreAirMotion===true&&!Object.hasOwn(c.after,'ignoreAirMotion')));
  assert.equal((await expect(save(payload(b,revision,measures),b))).noChange,true);
 }
 // A segment override is independent of the whole-note overrides and
 // row ownership. An explicit false and a legacy missing flag both play.
 const skySlide={...sky[1],slideRelays:[
  {...airStart,startMs:5200,endMs:5400,handoffMode:null},
  {...airStart,startMs:5400,endMs:5600,handoffMode:'jump_relay'}
 ]};
 for(const value of [true,false,undefined]){
  const measures=[{measure:2,notes:[slide,hold].map(n=>segmented(n,value))},
    {measure:3,notes:[sky[0],skySlide].map(n=>segmented(n,value))}];
  assert.equal((await expect(save(payload(b,revision,measures),b))).revision,++revision);
  const currentNotes=(await own(b)).measures.flatMap(m=>m.notes);
  assert.deepEqual(currentNotes.map(n=>n.kind),['slide','hold','airhold','airslide']);
  const row=(await expect(call(history+'?user='+b.id,b))).items.find(r=>r.revision===revision);
  const changes=(await expect(call(history+'/'+row.id,b))).item.changes;
  assert.deepEqual(changes.filter(c=>c.after).map(c=>c.after),currentNotes);
  for(const n of currentNotes){
   assert(!Object.hasOwn(n.slideRelays[0],'ignoreMotion'));
   assert.equal(n.slideRelays[1].ignoreMotion,value);
   if(value===false)assert.equal(changes.find(c=>c.noteId===n.noteId).before.slideRelays[1].ignoreMotion,true);
  }
  assert.equal((await expect(save(payload(b,revision,measures),b))).noChange,true);
 }
 await expect(save(payload(b,revision,[clear(2),clear(3)]),b));
 const original=await DB.prepare('SELECT * FROM motion_label_edits WHERE user_id=? LIMIT 1').bind(a.id).first();
 await DB.prepare(`WITH RECURSIVE seq(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM seq WHERE n<180)
  INSERT INTO motion_label_edits
  SELECT 'test-'||n,?,?,'test',?,n+100,'snapshot-'||n,'hash',?,'[]',0,0,'{}' FROM seq`)
  .bind(a.id,original.chart_key,original.geometry_sha256,Date.now()).run();
 await expect(save(payload(a,280,[first])),429,'RATE_LIMIT');
 assert.deepEqual(await progress(),{ok:true,measures:[]});
 await DB.prepare('DELETE FROM users WHERE id=?').bind(a.id).run();
 assert.equal((await DB.prepare('SELECT count(*) AS n FROM motion_label_edits WHERE user_id=?').bind(a.id).first()).n,0);
 assert.deepEqual(await reviewed(),report(0),'cleared notes do not survive in progress via history');

 const d=await account('dave'),e=await account('erin');
 const unreviewed={...first,notes:[{...tap,verified:false,source:'human_edited'},
  {...sleeve,source:'model_prefill'}]};
 const solver={...second,notes:[{...slide,verified:false,source:'solver_prefill'}]};
 const unsure={...third,notes:[{...third.notes[0],source:'human_edited',ambiguous:true}]};
 await expect(save(payload(d,0,[unreviewed,solver,unsure]),d));
 assert.deepEqual(await reviewed(),report(0),'prefills, revoked reviews, ambiguity, comments and anchors do not count');
 const checkedAir={...third,notes:borrowed.map(n=>({...n,verified:true,source:'model_prefill'}))};
 const paired={...first,notes:[tap,{...sleeve,verified:true,source:'solver_prefill'}]};
 await expect(save(payload(e,0,[paired,checkedAir]),e));
 assert.deepEqual(await reviewed(),report(6),'verified borrowed AIR events still count once each');
 await expect(save(payload(d,1,[first,{...second,notes:[slide,headOnly]}]),d));
 assert.deepEqual(await reviewed(),report(8),'the union counts every verified note ID, including a head-only HOLD, once');
 await expect(save(payload(d,2,[solver]),d));
 assert.deepEqual(await reviewed(),report(6),'revoking the slide and removing the HOLD removes completion');
 await expect(save(payload(e,1,[clear(1),clear(3)]),e));
 assert.deepEqual(await reviewed(),report(1),'clearing a duplicate keeps the other contributor');

 // Simulate historical records without a verified property. Explicit false
 // wins even for human provenance. An obsolete version must never be merged.
 const legacy=await account('legacy');
 for(const [key,digest,measure,notes] of [
  [identity.chartKey,identity.geometrySha256,1,[
   {...sleeve,verified:undefined,source:'human_confirmed'},
   {...tap,verified:undefined,source:'human_edited',ambiguous:true}]],
  [identity.chartKey,identity.geometrySha256,2,[{...slide,verified:'true'}]],
  [identity.chartKey,oldHash,2,[slide]],
  [otherKey,identity.geometrySha256,1,[tap]]
 ]){
  const raw=JSON.stringify({measure,notes});
  await insert.bind(legacy.id,key,digest,measure,raw,Buffer.byteLength(raw),'[]').run();
 }
 await expect(save(payload(d,3,[clear(1)]),d));
 assert.deepEqual(await reviewed(),report(1),'only one legitimate legacy note on the matching geometry');
 const assets=env.ASSETS;
 env.ASSETS={fetch:async()=>Response.json({tracks:[{...identity,total:17}]})};
 await expect(call(progressPath),503,'CATALOG_UNAVAILABLE');
 env.ASSETS={fetch:async()=>Response.json({tracks:[{...track,geometrySha256:'c'.repeat(64)}]})};
 assert.deepEqual(await reviewed(),report(0),'refreshing geometry cannot carry over earlier progress');
 env.ASSETS=assets;

 // Inject a test-only publication into the real handler, without a runtime
 // configuration hook or any dependency on real approved chart/edit IDs.
 const source=readFileSync(new URL('../src/motion-labels-server.js',import.meta.url),'utf8');
 const published={};
 const handler=runInNewContext(source.slice(0,source.indexOf('export function motionLabelsAdminAPI'))
   .replace(/const publishedMotionEdits\s*=\s*\{[^;]*\};/,'const publishedMotionEdits=published;')+'\nmotionLabelsAPI',
   {Request,URL,published,requireDB:env=>env.DB,json:value=>Response.json(value),
    AppError:class extends Error{constructor(message,status,code){super(message);this.status=status;this.code=code;}}});
 async function shared(ids,actor=null,suffix=query){
  published[identity.chartKey]=ids;
  const url=new URL(sharedPath+suffix,origin);
  const res=await handler(new Request(url,{headers:actor?{Cookie:actor.cookie}:{}}),env,url);
  return res.json();
 }
 const author=await account('published-editor');
 const privateId='private-id-'+author.id;
 const initial={...first,wristAnchors:{L:[{...anchor,id:privateId,groupId:privateId,comment:'private wrist'}]}};
 const revised={...initial,notes:[{...newTap,source:'human_edited',gestureGroupId:privateId},{...sleeve,ignoreAirMotion:true}],
  wristAnchors:{L:[{...initial.wristAnchors.L[0],x:7}]}};
 const ribbon={...second,notes:[{...segmented(slide,true),gestureGroupId:privateId,verified:false,source:'model_prefill'},headOnly]};
 await expect(save(payload(author,0,[initial,ribbon,{measure:3,notes:borrowed}]),author));
 await expect(save(payload(author,1,[revised,clear(3)]),author));
 await expect(save(payload(author,2,[clear(1),clear(2)]),author));
 const edits=async user=>(await DB.prepare('SELECT id FROM motion_label_edits WHERE user_id=? ORDER BY revision')
  .bind(user.id).all()).results.map(r=>r.id);
 const sequence=await edits(author),approved=sequence.slice(0,2);
 assert.deepEqual((await own(author)).measures,[]);
 const released=(await shared(approved.slice(0,1))).measures[2].notes;
 assert(released.every(n=>n.ignoreAirMotion===true));
 assert.equal(released[0].airAction.tailMotion,'lower');
 assert.deepEqual(released[0].slideRelays,sky[0].slideRelays);
 const sharedResult=await shared(approved);
 assert.deepEqual(await shared(approved,e),sharedResult);
 assert.deepEqual(Object.keys(sharedResult),['ok','measures']);
 assert.deepEqual(sharedResult.measures.map(m=>m.measure),[1,2]);
 const [one,two]=sharedResult.measures;
 assert.equal(one.notes[0].hand,'R');
 assert.equal(one.notes[0].verified,true);
 assert.equal(one.notes[1].airAction.dir,'upleft');
 assert.equal(one.notes[1].ignoreAirMotion,true);
 assert.equal(two.notes[0].slideRelays[1].hand,'R');
 assert.equal(two.notes[0].slideRelays[1].ignoreMotion,true);
 // Load the published stroke on matching geometry. It is not the viewer's
 // draft, and must survive playback without losing the second segment flag.
 const {doc,parsed}=await prefill({chartText:'bpm 0 125\nbeat 0 4/4\nslide 410 0-3 -> 620 8-11'});
 const section={measure:2,notes:[{...two.notes[0],noteId:doc.notes[0].noteId}]};
 const reference=publishedReference(doc,[section],[],parsed);
 const playback=playbackDocument(reference.doc,reference.originals);
 assert.deepEqual(playback.notes[0].slideRelays,section.notes[0].slideRelays);
 assert.equal(partition(reference.doc,geometry.measureStartsMs).size,0);
 const acceptedPrefills=restoreDraft(doc,[section],parsed);
 assert.deepEqual(partition(doc,geometry.measureStartsMs,{acceptedPrefills}).get(2).notes[0].slideRelays,section.notes[0].slideRelays);
 assert.equal(two.notes[0].source,'model_prefill');
 assert.equal(two.notes[0].verified,false);
 assert.equal(two.notes[1].ignoreHoldBody,true);
 assert.equal(two.notes[1].holdBodyPosture,'palm');
 assert.deepEqual(two.notes[1].slideRelays,hold.slideRelays);
 const grip=one.notes[0].gestureGroupId;
 assert(grip&&grip===two.notes[0].gestureGroupId&&grip===one.wristAnchors.L[0].groupId);
 assert.equal(one.wristAnchors.L[0].x,7);
 assert(one.wristAnchors.L[0].id);
 const text=JSON.stringify(sharedResult);
 for(const secret of ['comment','private','published-editor',author.id,author.cookie,'ownerId','userId','revision',...sequence])
  assert(!text.includes(secret),'unexpected private field or identifier');
 const foreign=await edits(e);
 for(const invalid of [[],[approved[1]],approved.slice().reverse(),[approved[0],randomUUID()],
  [approved[0],approved[0]],[approved[0],foreign[1]],[approved[0],sequence[2]],sequence]){
  await assert.rejects(shared(invalid),{status:503,code:'PUBLICATION_UNAVAILABLE'});
 }
 await assert.rejects(shared(approved,null,query.replace(identity.geometrySha256,oldHash)),{status:409,code:'CHART_CHANGED'});
 const change=await DB.prepare('SELECT changes_json FROM motion_label_edits WHERE id=?').bind(approved[0]).first();
 const tampered=JSON.parse(change.changes_json);
 tampered.changes.find(v=>v.noteId===4).after.slideRelays[1].internal='private value';
 await DB.prepare('UPDATE motion_label_edits SET changes_json=? WHERE id=?').bind(JSON.stringify(tampered),approved[0]).run();
 await assert.rejects(shared(approved),{status:503,code:'PUBLICATION_UNAVAILABLE'});
 console.log('Motion drafts, progress, frozen publications, admin history, validation, idempotency and concurrency passed.');
}finally{
 DB.close();
}
