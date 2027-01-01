import assert from 'node:assert/strict';
import {randomUUID,randomBytes,createHash} from 'node:crypto';
import app from '../deploy/cloudflare/app.mjs';
import {adminConsole} from '../deploy/cloudflare/admin-console.mjs';
import {localDB} from '../scripts/local-db.mjs';
import {createPoseSynth} from '../src/motion/labeler/core/pose-synth.mjs';
import {readSensors} from '../src/motion/labeler/core/arcade-sensors.mjs';
import {propose} from '../src/motion/labeler/core/hybrid.mjs';
import {prefill} from '../src/motion/labeler/core/prefill.mjs';
import {publishedReference,playbackDocument,restoreDraft,partition} from '../src/motion/labeler/ui/site.mjs';

const DB=localDB(),origin='https://test.invalid';
const identity={chartKey:'504-3',geometrySha256:'a'.repeat(64)};
const geometry={...identity,title:'Calamity Fortune',measureStartsMs:[0,2000,4000,6000],notes:[
 [0,1,240.002,'tap',240.002],[2,1,240.002,'air',240.002],[4,2,2050,'slide',3100],
 [5,2,3300,'hold',3900],[7,3,4321,'airhold',5150],[8,3,5200,'airslide',5600],
 [9,3,5630,'airaction',5630],[10,3,5800,'crush',5800]
]};
// Acknowledging a solver stroke must not replace it with a new motion.
{
 const baseline={noteId:1,hand:'L',fingers:['L2'],source:'solver_prefill',verified:true};
 const authored={...baseline,noteId:2,source:'human_edited'};
 const model={...baseline,noteId:3,source:'model_prefill'};
 const doc={notes:[baseline,authored,model],prefill:{modelVersion:'v4_r1_hybrid'}};
 const before=structuredClone(doc);
 const personal=playbackDocument(doc);
 const shared=playbackDocument({...doc,notes:[{...baseline,source:'model_prefill',verified:false},authored,model]},
    new Map([[1,{source:'solver_prefill',verified:true}]]));
 assert.deepEqual(personal.notes,[{...baseline,verified:false},authored,model]);
 assert.deepEqual(shared.notes,personal.notes);
 assert.deepEqual(doc,before);
}
// Decode only fresh proposals. A held digit cannot cover a second remote
// key by itself, but saved motion takes precedence over the proposal.
{
 const m=await prefill({chartText:'bpm 0 150\nbeat 0 4/4\nhold 96..576 0-2\ntap 288 6-7'});
 const {doc}=propose(m.doc,m.parsed,m.doc.notes.map(()=>['L','press','4',false]));
 assert.deepEqual(doc.notes[0].slideRelays.map(a=>a.hand),['L','R']);
 doc.notes.forEach(n=>{n.verified=true;n.source='human_edited'});
 const parts=[...partition(doc,[0,1600,3200]).values()];
 const viewer=publishedReference(m.doc,parts,[],m.parsed);
 const watch=d=>readSensors(createPoseSynth(m.pc,m.activeNotes,m.timeline,d).evalPoseAt(doc.notes[1].ms));
 const author=watch(doc);
 assert.ok(author.L.padMask&&author.R.padMask);
 assert.deepEqual(watch(playbackDocument(viewer.doc,viewer.originals)),author);
}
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
 for(const saveId of [null,1,'not-a-uuid'])await expect(save({...batch,saveId}),400);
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
 assert.equal(list.total,2);
 assert.equal(list.items[0].revision,2);
 assert.equal(list.items[0].username,'alice');
 assert.equal(list.items[0].noteCount,2);
 assert.equal(list.items[0].anchorCount,1);
 assert.equal(list.items[0].chartTitle,geometry.title);
 assert(!JSON.stringify(list).includes('private annotation'));
 assert(list.nextCursor);
 const older=await expect(call(history+'?user='+a.id+'&cursor='+encodeURIComponent(list.nextCursor),admin));
 assert.equal(older.total,2,'a cursor does not change the total');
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
 await expect(call(history+'?limit=51',admin),400);
 await expect(call(history+'?limit=0',admin),400);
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

 // Shared playback comes from the real API. Remove the intentionally
 // malformed historical fixtures used only to exercise progress above.
 await DB.prepare('DELETE FROM users WHERE id=?').bind(legacy.id).run();
 await expect(save(payload(d,4,[clear(2),clear(3)]),d));
 const shared=(actor=null,suffix=query)=>expect(call(sharedPath+suffix,actor));
 const emptyShared={ok:true,measures:[]};
 assert.deepEqual(await shared(),emptyShared,'cleared drafts never reappear from history');

 // Save an actual draft for the same song on an older version. It must
 // remain private to that version even if its note IDs are identical.
 const oldAuthor=await account('older-chart');
 geometry.geometrySha256=oldHash;
 try{
  await expect(save({...payload(oldAuthor,0,[first]),geometrySha256:oldHash},oldAuthor));
 }finally{geometry.geometrySha256=identity.geometrySha256}
 assert.deepEqual(await shared(),emptyShared);
 assert.deepEqual(await shared(null,query.replace(identity.geometrySha256,oldHash)),emptyShared);

 const author=await account('published-editor'),peer=await account('second-editor');
 const privateId='private-id-'+author.id;
 const initial={...first,wristAnchors:{L:[{...anchor,id:privateId,groupId:privateId,comment:'private wrist'}]}};
 const revised={...initial,notes:[{...newTap,source:'human_edited',gestureGroupId:privateId},{...sleeve,ignoreAirMotion:true}],
  wristAnchors:{L:[{...initial.wristAnchors.L[0],x:7}]}};
 const ribbon={...second,notes:[{...segmented(slide,true),gestureGroupId:privateId,verified:false,source:'model_prefill'},headOnly]};
 await expect(save(payload(author,0,[initial,ribbon,{measure:3,notes:borrowed}]),author));
 const released=(await shared()).measures[2].notes;
 assert(released.every(n=>n.ignoreAirMotion===true));
 assert.equal(released[0].airAction.tailMotion,'lower');
 assert.deepEqual(released[0].slideRelays,sky[0].slideRelays);
 await expect(save(payload(author,1,[revised,clear(3)]),author));
 const sharedResult=await shared();
 assert.deepEqual(await shared(peer),sharedResult);
 assert.deepEqual(await shared(author),sharedResult);
 assert.deepEqual((await own(peer)).measures,[],'viewing shared annotations never creates a personal draft');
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
 // Different accounts may use the same local group/anchor names. Only a
 // genuine change to this note or wrist position can replace the winner.
 const competing={measure:1,notes:[{...tap,gestureGroupId:privateId}],
  wristAnchors:{L:[{...initial.wristAnchors.L[0],x:9}],R:[{...anchor,id:'private-right',x:12}]}};
 const secondSave={...payload(peer,0,[competing]),saveId:randomUUID()};
 await expect(save(secondSave,peer));
 const merged=await shared();
 const [mixed,unchanged]=merged.measures;
 assert.deepEqual(mixed.notes.map(n=>[n.noteId,n.hand]),[[0,'L'],[2,'L']]);
 assert.equal(mixed.notes[1].ignoreAirMotion,true,'a peer editing one note preserves the other user’s AIR');
 assert.notEqual(mixed.notes[0].gestureGroupId,unchanged.notes[0].gestureGroupId);
 assert.equal(mixed.notes[0].gestureGroupId,mixed.wristAnchors.L[0].groupId);
 assert.deepEqual(mixed.wristAnchors.L.map(p=>p.x),[9]);
 assert.deepEqual(mixed.wristAnchors.R.map(p=>p.x),[12]);
 assert.deepEqual(await shared(author),merged);
 assert.equal((await own(author)).measures[0].notes[0].hand,'R');
 assert.equal((await own(peer)).measures[0].notes[0].comment,tap.comment);
 const text=JSON.stringify([sharedResult,merged]);
 const edits=(await DB.prepare('SELECT id,request_id FROM motion_label_edits WHERE user_id IN (?,?)')
  .bind(author.id,peer.id).all()).results;
 for(const secret of ['comment','private','published-editor','second-editor',author.id,peer.id,author.cookie,peer.cookie,
   'ownerId','userId','revision','changes_json','username','displayName','saveId',secondSave.saveId,...edits.flatMap(r=>[r.id,r.request_id])])
  assert(!text.includes(secret),'unexpected private field or identifier');

 const commented={...revised,notes:[{...revised.notes[0],comment:'private update'},revised.notes[1]],
   wristAnchors:{L:[{...revised.wristAnchors.L[0],comment:'private wrist update'}]}};
 await expect(save(payload(author,2,[commented]),author));
 assert.deepEqual(await shared(),merged,'comments do not promote an older stroke or anchor');
 const neighbor={...commented,notes:[commented.notes[0],{...sleeve,airAction:{...sleeve.airAction,targetX:3}}]};
 await expect(save(payload(author,3,[neighbor]),author));
 const updated=(await shared()).measures[0];
 assert.equal(updated.notes[0].hand,'L','an unrelated change cannot reclaim another note in this measure');
 assert.equal(updated.notes[1].airAction.targetX,3);
 assert.deepEqual(updated.wristAnchors.L.map(p=>p.x),[9]);
 const retaken={...neighbor,notes:[{...neighbor.notes[0],fingers:['R4']},neighbor.notes[1]],
  wristAnchors:{L:[{...neighbor.wristAnchors.L[0],x:6}]}};
 await expect(save(payload(author,4,[retaken]),author));
 assert.equal((await expect(save(secondSave,peer))).replayed,true);
 const latest=(await shared(peer)).measures[0];
 assert.deepEqual(latest.notes[0].fingers,['R4'],'replaying a request cannot displace a real edit');
 assert.deepEqual(latest.wristAnchors.L.map(p=>p.x),[6]);
 await expect(save(payload(author,5,[clear(1),clear(2)]),author));
 assert.deepEqual((await own(author)).measures,[]);
 const authored=(await expect(call(history+'?user='+author.id,admin))).items;
 assert.deepEqual(authored.map(r=>[r.revision,r.batchStart]),
  [[6,false],[5,false],[4,false],[3,true],[2,false],[1,true]],
  'a different player interrupts consecutive edits even if the user filter hides them');
 const fallback=await shared();
 assert.deepEqual(fallback.measures.map(m=>m.measure),[1]);
 assert.deepEqual(fallback.measures[0].notes.map(n=>n.hand),['L']);
 assert.deepEqual(fallback.measures[0].wristAnchors.L.map(p=>p.x),[9]);
 await expect(save(payload(peer,1,[clear(1)]),peer));
 assert.deepEqual(await shared(),emptyShared,'no contributor remains after both withdraw');

 // The default admin page shows 50 actual saves. The remaining records
 // stay reachable with the same filtered total and no duplicate IDs.
 const pager=await account('history-pages'),saveId=randomUUID();
 for(let i=0;i<53;i++){
  const pageData=payload(pager,i,[{measure:2,notes:[{...slide,slidePosition:i/100}]}]);
  if(i===2||i===3)pageData.saveId=saveId;
  assert.equal((await expect(save(pageData,pager))).revision,i+1);
  if(i===3)await expect(save({...pageData,saveId:randomUUID()},pager),409,'REQUEST_CONFLICT');
 }
 const filter=history+'?user='+pager.id+'&chartKey=504-3&measure=2';
 const pageOne=await expect(call(filter,admin));
 assert.equal(pageOne.total,53);
 assert.equal(pageOne.items.length,50);
 assert(pageOne.nextCursor);
 const pageTwo=await expect(call(filter+'&limit=50&cursor='+encodeURIComponent(pageOne.nextCursor),admin));
 assert.equal(pageTwo.total,53);
 assert.equal(pageTwo.items.length,3);
 assert.equal(pageTwo.nextCursor,null);
 const items=[...pageOne.items,...pageTwo.items];
 assert.equal(new Set(items.map(i=>i.id)).size,53);
 assert.deepEqual(items.map(i=>i.revision).sort((a,b)=>a-b),Array.from({length:53},(_,i)=>i+1));
 for(const row of items){
  assert.equal(row.batchStart,row.revision===1,'only the earliest save begins this uninterrupted batch');
  assert.equal(row.saveId,[3,4].includes(row.revision)?saveId:row.id);
 }
 // A split save spans the page boundary and has a single click ID in
 // both the listing and the stored change records.
 for(const row of [pageOne.items.at(-1),pageTwo.items[0]]){
  assert.equal(row.saveId,saveId);
  assert.equal((await expect(call(history+'/'+row.id,admin))).item.saveId,saveId);
 }
 assert.equal((await expect(call(history+'?user='+pager.id+'&measure=3',admin))).total,0);

 // An explicit repeat click is logged without rewriting current sections.
 // The same request retried across a network error still has only one row.
 const savedMotion=await shared(),receipt={...payload(pager,53,[]),saveId:randomUUID()};
 assert.equal((await expect(save(receipt,pager))).noChange,true);
 assert.equal((await expect(save(receipt,pager))).replayed,true);
 assert.deepEqual(await shared(),savedMotion);
 const log=await expect(call(history+'?user='+pager.id,admin));
 assert.equal(log.total,54);
 assert.deepEqual(log.items[0].measures,[]);
 assert.equal(log.items[0].saveId,receipt.saveId);
 assert.equal(log.items[0].batchStart,false);
 assert.equal((await expect(call(filter,admin))).total,53);

 // Stored stale data must not bypass the nested allowlist on a public read.
 const saved=(await own(pager)).measures[0];
 saved.notes[0].slideRelays[1].internal='private value';
 const tampered=JSON.stringify(saved);
 await DB.prepare('UPDATE motion_label_sections SET payload_json=?,payload_bytes=? WHERE user_id=?')
  .bind(tampered,Buffer.byteLength(tampered),pager.id).run();
 assert.deepEqual(await shared(),emptyShared,'invalid relay must not be published');

 // Switch away and back. The other chart is hidden by the filter but
 // must still end the batch. Pin the two gap boundaries in the test DB.
 const switcher=await account('chart-changes');
 await expect(save(payload(switcher,0,[first]),switcher));
 env.ASSETS={fetch:async req=>new URL(req.url).pathname==='/motion/data/'+otherKey+'.json'?
  Response.json({...geometry,chartKey:otherKey}):assets.fetch(req)};
 try{
  await expect(save({...payload(switcher,0,[first]),chartKey:otherKey},switcher));
 }finally{env.ASSETS=assets}
 for(let i=1;i<=3;i++){
  await expect(save(payload(switcher,i,[{measure:1,notes:[i%2?newTap:tap]}]),switcher));
 }
 const startTime=Date.now()-600010;
 for(const [key,rev,delta] of [[identity.chartKey,1,0],[otherKey,1,1],[identity.chartKey,2,2],
   [identity.chartKey,3,300002],[identity.chartKey,4,600003]]){
  await DB.prepare('UPDATE motion_label_edits SET created_at=? WHERE user_id=? AND chart_key=? AND revision=?')
   .bind(startTime+delta,switcher.id,key,rev).run();
 }
 const chartFilter=history+'?user='+switcher.id+'&chartKey='+identity.chartKey;
 const switched=await expect(call(chartFilter,admin));
 assert.equal(switched.total,4);
 assert.deepEqual(switched.items.map(r=>[r.revision,r.batchStart]),[[4,true],[3,false],[2,true],[1,true]],
  'a gap of exactly five minutes is continuous but five minutes plus one millisecond starts a new batch');
 const unfiltered=(await expect(call(history+'?user='+switcher.id,admin))).items;
 assert.equal(unfiltered.find(r=>r.chartKey===otherKey).batchStart,true);
 console.log('Motion drafts, progress, anonymous shared edits, admin pagination, validation, idempotency and concurrency passed.');
}finally{
 DB.close();
}
