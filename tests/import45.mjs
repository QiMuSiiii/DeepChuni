import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import {localDB} from '../scripts/local-db.mjs';

// Test the editable server, without depending on a generated Worker from another build.
const read=async name=>JSON.parse(await fs.readFile(new URL('../src/'+name,import.meta.url),'utf8'));
const constants={AVATAR_CATALOG:await read('avatar-catalog.json'),CATALOG:await read('catalog-24000.json'),HISTORY_SNAPSHOTS:await read('history-snapshots.json'),PROFILE_TROPHIES:await read('profile-trophies.json'),CHUNIREC_SNAPSHOT:await read('chunirec-snapshot.json'),FISH_CHART_INDEX:await read('fish-chart-index.json'),JACKET_INDEX:await read('jacket-index.json'),THEME_ASSETS:{},ASSETS:{},PINYIN:{},HTML:'',APP:'',DELETED_SONGS_JP:await read('deleted-songs-jp.json')};
const appMath=await fs.readFile(new URL('../src/app.js',import.meta.url),'utf8');
const sharedMath=appMath.slice(appMath.indexOf('function sumOP('),appMath.indexOf('const RATING_TIERS='));
const source=Object.entries(constants).map(([key,value])=>'const '+key+'='+JSON.stringify(value)+';').join('\n')+'\n'+await fs.readFile(new URL('../src/avatar-server.js',import.meta.url),'utf8')+'\n'+await fs.readFile(new URL('../src/score-domain.js',import.meta.url),'utf8')+'\n'+await fs.readFile(new URL('../src/score-server.js',import.meta.url),'utf8')+'\n'+await fs.readFile(new URL('../src/server-view-server.js',import.meta.url),'utf8')+'\n'+await fs.readFile(new URL('../src/fish-records77.js',import.meta.url),'utf8')+'\n'+await fs.readFile(new URL('../src/fish-oauth77.js',import.meta.url),'utf8')+'\n'+sharedMath+'\n'+await fs.readFile(new URL('../src/domain.js',import.meta.url),'utf8')+'\n'+await fs.readFile(new URL('../src/lxns79-server.js',import.meta.url),'utf8')+'\n'+await fs.readFile(new URL('../src/growth79-server.js',import.meta.url),'utf8')+'\n'+await fs.readFile(new URL('../src/server.js',import.meta.url),'utf8');
const worker=(await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).default;
const DB=localDB(),env={DB,DATA_KEY:'ab'.repeat(32),LXNS_CATALOG_VERSION:'24000'};
async function decryptCredentials(value){const [iv,data]=value.split(':'),key=await crypto.subtle.importKey('raw',Buffer.from(env.DATA_KEY,'hex'),'AES-GCM',false,['decrypt']);return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:Buffer.from(iv,'hex')},key,Buffer.from(data,'hex'))));}
async function encryptCredentials(value){const iv=crypto.getRandomValues(new Uint8Array(12)),key=await crypto.subtle.importKey('raw',Buffer.from(env.DATA_KEY,'hex'),'AES-GCM',false,['encrypt']),data=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(value)));return Buffer.from(iv).toString('hex')+':'+Buffer.from(data).toString('hex');}
async function call(path,method='GET',data=null,cookie=''){
 const response=await worker.fetch(new Request('https://import45.test'+path,{method,headers:{Origin:'https://import45.test',...(cookie?{Cookie:cookie}:{})},...(data?{body:JSON.stringify(data)}:{})}),env);
 return {status:response.status,data:await response.json(),cookie:response.headers.get('Set-Cookie')?.split(';')[0]};
}
try{
 const score={id:1091,level_index:3,score:1009939,full_combo:'alljustice',full_chain:'fullchain',is_locked:true,isLock:false,native_full_chain:2};
 assert.equal((await call('/api/import/file','POST',{format:'json',scores:[score]})).status,401);
 const a=await call('/api/auth/register','POST',{username:'import45_owner',password:'this is a long password'}),b=await call('/api/auth/register','POST',{username:'import45_other',password:'this is another password'});
 const create=await call('/api/import/file','POST',{format:'json',region:'cn',name:'测试玩家',player:{level:24,reborn_count:6,rating_possession:'rainbow'},scores:[score,{id:9999999,level_index:3,score:1000000}]},a.cookie);
 assert.equal(create.status,200,JSON.stringify(create.data));assert.equal(create.data.scores.length,1);assert.equal(create.data.meta.skipped,1);assert.equal(create.data.meta.provider,'JSON 导入');assert.equal(create.data.jsonCatalog,'cn');assert.equal(create.data.player.level,24);assert.equal(create.data.player.reborn_count,6);assert.equal(create.data.player.rating_possession,'normal','unverified file cannot grant a board');assert.equal(create.data.scores[0].is_locked,true);assert.equal(create.data.scores[0].native_full_chain,2);
 const id=create.data.sourceId,revision=create.data.meta.importRevision,initial=(await DB.prepare('SELECT payload FROM sources WHERE id=?').bind(create.data.sourceId).first()).payload;
 assert.equal((await call('/api/sources/'+id,'GET',null,b.cookie)).status,404);
 assert.equal((await call('/api/import/file','POST',{format:'json',sourceId:id,expectedRevision:revision,scores:[score]},b.cookie)).status,404);
 assert.equal((await call('/api/sources/'+id+'/sync','POST',{},a.cookie)).status,400);
 const updateBody={format:'json',region:'cn',sourceId:id,expectedRevision:revision,name:'更新玩家',scores:[{...score,score:1009000,full_combo:'fullcombo',full_chain:'fullchain2'}]};
 const updated=await call('/api/import/file','POST',updateBody,a.cookie);assert.equal(updated.status,200,JSON.stringify(updated.data));assert.equal(updated.data.scores[0].score,1009939,'reimport must not lower a best');assert.equal(updated.data.scores[0].full_combo,'alljustice');assert.equal(updated.data.scores[0].full_chain,'fullchain','platinum chain beats gold');
 const undoCredentials=await decryptCredentials((await DB.prepare('SELECT credentials FROM sources WHERE id=?').bind(id).first()).credentials);assert.equal(typeof undoCredentials.undo.previousPayloadGzip,'string');assert(!Object.hasOwn(undoCredentials.undo,'previousPayload'),'new snapshots must not duplicate plaintext JSON');const unpacked=await new Response(new Blob([Buffer.from(undoCredentials.undo.previousPayloadGzip,'base64')]).stream().pipeThrough(new DecompressionStream('gzip'))).text();assert.equal(unpacked,initial);
 assert.equal((await call('/api/import/file','POST',updateBody,a.cookie)).status,409,'stale import revision rejected');
 assert.equal((await call('/api/import/file/'+id+'/undo','POST',{revision},a.cookie)).status,409,'older undo cannot overwrite later import');
 const undo=await call('/api/import/file/'+id+'/undo','POST',{revision:updated.data.meta.importRevision},a.cookie);assert.equal(undo.status,200,JSON.stringify(undo.data));assert.equal(undo.data.player.name,'测试玩家');assert.equal(undo.data.scores[0].score,1009939);
 assert.equal((await call('/api/import/file/'+id+'/undo','POST',{revision:updated.data.meta.importRevision},a.cookie)).status,409,'undo can only apply once');
 const raw=await DB.prepare('SELECT credentials,payload FROM sources WHERE id=?').bind(id).first();assert(!raw.credentials.includes('测试玩家'),'undo snapshot encrypted');
 assert.equal((await call('/api/import/file','POST',{format:'json',scores:[score,score]},a.cookie)).status,400);assert.equal((await call('/api/sources/'+id,'GET',null,a.cookie)).data.scores.length,1,'invalid import leaves previous data');
 const fresh=await call('/api/import/file','POST',{format:'csv',region:'cn',name:'可撤销',scores:[score]},a.cookie);assert.equal(fresh.status,200);const removed=await call('/api/import/file/'+fresh.data.sourceId+'/undo','POST',{revision:fresh.data.meta.importRevision},a.cookie);assert.equal(removed.status,200);assert.equal(removed.data.deleted,true);assert.equal((await call('/api/sources/'+fresh.data.sourceId,'GET',null,a.cookie)).status,404);
 const edited=await call('/api/import/file','POST',{format:'json',region:'cn',scores:[score]},a.cookie);await DB.prepare('UPDATE sources SET preferences=? WHERE id=?').bind('{"displayName":"已编辑"}',edited.data.sourceId).run();assert.equal((await call('/api/import/file/'+edited.data.sourceId+'/undo','POST',{revision:edited.data.meta.importRevision},a.cookie)).status,409,'undo new source does not delete subsequent profile changes');
 const csv=await call('/api/import/csv','POST',{scores:[score]},a.cookie);assert.equal(csv.status,200,'legacy CSV endpoint stays supported');
 assert.equal((await call('/api/import/file','POST',{format:'json',scores:[score],name:'过大',extra:'中'.repeat(740000)},a.cookie)).status,413,'UTF-8 byte cap');
 // An old encrypted undo record remains readable after deployment.
 const legacy=await call('/api/import/file','POST',{format:'csv',scores:[score],name:'兼容旧撤销'},a.cookie),legacyId=legacy.data.sourceId,legacyPayload=(await DB.prepare('SELECT payload FROM sources WHERE id=?').bind(legacyId).first()).payload;
 const legacyUpdate=await call('/api/import/file','POST',{format:'csv',sourceId:legacyId,expectedRevision:legacy.data.meta.importRevision,scores:[{...score,score:1010000}]},a.cookie);assert.equal(legacyUpdate.status,200);
 const legacyCredentials=await decryptCredentials((await DB.prepare('SELECT credentials FROM sources WHERE id=?').bind(legacyId).first()).credentials);delete legacyCredentials.undo.previousPayloadGzip;legacyCredentials.undo.previousPayload=legacyPayload;
 await DB.prepare('UPDATE sources SET credentials=? WHERE id=?').bind(await encryptCredentials(legacyCredentials),legacyId).run();
 const legacyUndo=await call('/api/import/file/'+legacyId+'/undo','POST',{revision:legacyUpdate.data.meta.importRevision},a.cookie);assert.equal(legacyUndo.status,200);assert.equal(legacyUndo.data.scores[0].score,1009939);
 // Cloudflare's 2 MB row limit applies to the snapshot plus encrypted undo together.
 const many=Array.from({length:18000},(_,i)=>({id:100000+i,level_index:3,score:1000000,full_combo:null,full_chain:null,song_name:'abcdefgh'}));
 const large=await call('/api/import/file','POST',{format:'csv',scores:many,name:'大档案'},a.cookie);assert.equal(large.status,200,JSON.stringify(large.data));const largeId=large.data.sourceId,beforeLarge=await DB.prepare('SELECT payload,credentials FROM sources WHERE id=?').bind(largeId).first();
 const refused=await call('/api/import/file','POST',{format:'csv',sourceId:largeId,expectedRevision:large.data.meta.importRevision,scores:[many[0]]},a.cookie);assert.equal(refused.status,413,JSON.stringify(refused.data));assert.equal(refused.data.code,'IMPORT_CAPACITY');const afterLarge=await DB.prepare('SELECT payload,credentials FROM sources WHERE id=?').bind(largeId).first();assert.equal(afterLarge.payload,beforeLarge.payload);assert.equal(afterLarge.credentials,beforeLarge.credentials,'capacity failure happens before mutation');
 const oversizedPreferences=await call('/api/sources/'+largeId+'/preferences','PATCH',{board:'none',avatar:'avatar-blue-whale-reference',trophyId:null,avatarData:'data:image/png;base64,'+'A'.repeat(60000)},a.cookie);assert.equal(oversizedPreferences.status,413);assert.equal((await DB.prepare('SELECT preferences FROM sources WHERE id=?').bind(largeId).first()).preferences,'{}','profile edit cannot overflow a nearly full file row');
 assert.equal((await call('/api/import/file','POST',{format:'csv',sourceId:id,expectedRevision:undo.data.meta.importRevision,scores:[{...score,is_locked:false,unlocked:true}]},b.cookie)).status,404,'lock flags cannot change another owner');
 console.log('Passed import45: cloud JSON, ownership, normalized metadata/locks, monotonic best merge, import-only providers, optimistic updates, gzip encrypted undo, legacy undo compatibility, stale-safe rollback, UTF-8 and total D1 row budgets.');
}finally{DB.close();}

const context=vm.createContext({TextDecoder,TextEncoder,console,document:{querySelector:()=>({close(){}})},siteUser:{id:'owner'},fetchQueryCatalog:async()=>({songs:[{id:1091,difficulties:[{difficulty:3}]}]}),eligible:()=>true,key:r=>r.id+':'+r.level_index,reviewed:[],reviewFileImport:p=>context.reviewed.push(p)});
const csv=await fs.readFile(new URL('../src/domain.js',import.meta.url),'utf8')+'\n'+await fs.readFile(new URL('../src/csv-import.js',import.meta.url),'utf8'),json=await fs.readFile(new URL('../src/json-import.js',import.meta.url),'utf8')+'\n'+await fs.readFile(new URL('../src/play-files.js',import.meta.url),'utf8');
vm.runInContext(csv+'\n'+json,context);
context.file={name:'raw.json',size:200,text:async()=>JSON.stringify({userData:{userName:'真正名字'},userMusicDetailList:[{musicId:1091,level:3,scoreMax:1009939,isAllJustice:true,fullChain:2}]})};
await vm.runInContext('importScoreJSON(file)',context);
assert.equal(context.reviewed[0].player.name,'真正名字');assert.equal(context.reviewed[0].scores[0].native_full_chain,2);assert.equal(context.reviewed[0].region,'cn');assert.equal(context.reviewed[0].format,'json');
// Song 0 is a real, removed song: its record must survive the import like any other.
const zero=vm.runInContext(`normalizeScoreJSON(readScoreJSON(${JSON.stringify(JSON.stringify({userMusicDetailList:[{musicId:0,level:3,scoreMax:1009940},{musicId:1091,level:3,scoreMax:1009939}]}))}),jsonCatalogIndex({songs:[{id:1091,title:'A',difficulties:[{difficulty:3}]}],deletedSongs:[{id:0,title:'天体観測',deleted:true,difficulties:[{difficulty:3}]}]})).scores.map(r=>r.id+':'+r.level_index+':'+r.score).join()`,context);
assert.equal(zero,'0:3:1009940,1091:3:1009939');
console.log('Passed import45 client: JSON production review hook preserves names and unverified native chain metadata.');
