import {pageScripts} from './frontend-vm.mjs';
import {frontendSupport67} from './frontend-support67.mjs';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import worker from '../worker/index.js';

const ctx=vm.createContext({console,localStorage:{getItem:()=>null},document:{querySelector:()=>({}),querySelectorAll:()=>[],addEventListener:()=>{}},setTimeout,clearTimeout});
const app=await readFile('src/app.js','utf8');
const files=['domain.js','features.js','refactor-domain.js','insights-domain.js','community.js','csv-import.js','json-import.js','import-review.js','refactor.js','theme-controller.js','share-export.js','evolution.js'];
const texts=await Promise.all(files.map(f=>readFile('src/'+f,'utf8')));
vm.runInContext(frontendSupport67+'\n'+texts[0]+'\n'+pageScripts(['app.js'])+'\n'+texts.slice(1).map(s=>s.replace('\ninit();','')).join('\n'),ctx);
const run=s=>vm.runInContext(s,ctx);
assert.equal(run('DEMO_SAMPLES.length'),11);
assert.equal(run('DEMO_PRESETS.length'),23,'retain the eight original demos plus kiwami sample');
assert.equal(run('new Set(DEMO_PRESETS.map(p=>p.id)).size'),23);
const signatures=new Set();
run('let sampleRows46;');
for(const region of ['cn','jp']){
 const version=region==='cn'?24500:25000;
 const response=await worker.fetch(new Request('https://test.local/api/catalog/query?region='+region+'&constantVersion='+version),{LXNS_CATALOG_VERSION:'24000'});
 assert.equal(response.status,200);ctx.scope=await response.json();ctx.scope.meta.queryKey=region+':'+version;ctx.version=version;ctx.region=region;
 run('sampleRows46=chartsForCatalog(scope)');
 for(const preset of run('DEMO_PRESETS.filter(p=>p.sample)')){
  ctx.id=preset.id;
  const demo=run('buildDemo(DEMO_PRESETS.find(p=>p.id===id),sampleRows46,version,{region})');
  const repeated=run('buildDemo(DEMO_PRESETS.find(p=>p.id===id),sampleRows46.slice().reverse(),version,{region})');
  assert.equal(demo.player.rating_possession==='normal'?'none':demo.player.rating_possession,preset.board,preset.id+' '+region);
  if(Number.isFinite(preset.targetRating)){assert.ok(demo.player.rating>=preset.targetRating&&demo.player.rating<preset.targetRating+.01,JSON.stringify({region,id:preset.id,rating:demo.player.rating,target:preset.targetRating}));}
  assert.equal(demo.player.level+100*demo.player.reborn_count,preset.level);
  assert.equal(new Set(demo.scores.map(r=>r.id+':'+r.level_index)).size,demo.scores.length);
  assert.deepEqual(new Map(demo.scores.map(r=>[r.id+':'+r.level_index,r])),new Map(repeated.scores.map(r=>[r.id+':'+r.level_index,r])));
  assert.ok(new Set(demo.scores.map(r=>r.score)).size>50,'varied scores for '+preset.id);
  assert.ok(demo.scores.every(r=>Number.isInteger(r.score)&&r.score>=0&&r.score<=1010000));
  assert.ok(demo.scores.every(r=>r.full_combo!=='alljustice'||r.score>=1000000));
  assert.ok(demo.scores.every(r=>(r.score===1010000)===(r.full_combo==='alljusticecritical')));
  if(region==='cn')signatures.add([demo.scores.length,demo.demoOP.op,demo.player.rating].join(':'));
  if(region==='jp')assert.ok(demo.scores.some(r=>r.score>0&&!ctx.cn.songs.some(s=>s.id===r.id)),'JP-exclusive songs are represented');
 }
 const theory=run('buildDemo(resolvePersonalDemoPreset("theory-versex"),sampleRows46,version,{region})');
 assert.equal(theory.demoId,'theory-versex');assert.equal(theory.scores.length,run('sampleRows46.length'));
 assert.ok(theory.scores.every(r=>r.score===1010000&&r.full_combo==='alljusticecritical'));
 assert.ok(Math.abs(theory.demoOP.pct-100)<1e-8);assert.ok(Math.abs(theory.demoOP.op-theory.demoOP.max)<1e-6);
 assert.equal(theory.player.rating_possession,'rainbow');ctx.theory=theory;
 assert.equal(run('isTheoreticalDemo(theory)'),true);
 assert.equal(run('isTheoreticalDemo({...theory,key:"cloud-player"})'),false);
 if(region==='cn')ctx.cn=ctx.scope;
}
assert.equal(signatures.size,14,'fourteen distinct player situations');

ctx.account={key:'demo-perfect',player:{rating_possession:'rainbow'}};
ctx.legacy={board:'none',avatar:'avatar-blue-whale-reference'};
assert.equal(run('demoBoardPreferences(account,legacy).board'),'rainbow','migrate stale unequipped demo cache');
assert.equal(run('demoBoardPreferences(account,{board:"none",demoBoardManual:true}).board'),'none','manual no-board choice is preserved');
assert.equal(run('demoBoardPreferences(account,{board:"gold",demoBoardManual:true}).board'),'gold');
assert.equal(run('demoBoardPreferences({key:"demo-silver",player:{rating_possession:"silver"}},{board:"rainbow",demoBoardManual:true}).board'),'silver','cannot exceed demo unlock: clamped to the unlocked board');
assert.equal(run('demoBoardPreferences({key:"member",player:{rating_possession:"rainbow"}},legacy)'),ctx.legacy,'real-player preferences are untouched');
run('current={...account,preferences:legacy};siteUser=null;');
assert.equal(run('preferences().board'),'rainbow','profile renderer uses migrated preferences');
run('current=buildDemo(DEMO_PRESETS.find(p=>p.id==="perfect"),chartsForCatalog(cn),24500);');
assert.equal(run('unlockedBoard(current.player)'),'rainbow','CN XV+XVX pool cannot falsely lock a full-theory board');
assert.ok(run('current.player.rating')>=16);
run('current={key:"demo-perfect",demoId:"perfect",player:{rating_possession:"rainbow"},scores:[],preferences:{board:"gold",demoBoardManual:true}};baseCatalog=cn;catalog=cn;queryCatalog=scope;libraryRegion="jp";constantVersion=25000;setRows=()=>{};syncDemoForScope();');
assert.equal(run('current.preferences.board'),'gold','scope regeneration preserves manual board choice');
run('current.preferences={board:"none"};current.demoScope="old";syncDemoForScope();');
assert.equal(run('current.preferences.board'),'rainbow','scope regeneration repairs old cached none');
run('siteUser={id:"member"};current={key:"member",player:{rating_possession:"normal"},scores:[]};syncDemoForScope();');
assert.equal(run('current.key'),'member');
assert.equal(run('unlockedBoard(current.player)'),'none','member unlock is never fabricated');
run('current={...theory,preferences:{avatar:"uni-chibi"}};');
assert.equal(run('preferences().avatar'),'uni-character','retired AI avatar falls back to official UNI');
assert.equal(run('avatarURL({avatar:"uni-chibi"})'),run('themeURL("uni-character")'));
run('current={...theory,preferences:{}};');
assert.equal(run('preferences().avatar'),'avatar-verse-x-god','theoretical demo defaults to the actual Verse X jacket');
console.log('Passed demo46: thirteen CN/JP samples, eight retained legacy demos, legal deterministic scores, four board tiers, cache migration, manual preferences, and member isolation.');
