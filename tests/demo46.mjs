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
const signatures=new Set(),cnBuilt=new Map();
run('let sampleRows46;');
for(const region of ['cn','jp']){
 const version=region==='cn'?24500:25000;
 const response=await worker.fetch(new Request('https://test.local/api/catalog/query?region='+region+'&constantVersion='+version),{LXNS_CATALOG_VERSION:'24000'});
 assert.equal(response.status,200);ctx.scope=await response.json();ctx.scope.meta.queryKey=region+':'+version;ctx.version=version;ctx.region=region;
 run('sampleRows46=chartsForCatalog(scope)');
 for(const preset of run('DEMO_PRESETS.filter(p=>p.sample)')){
  ctx.id=preset.id;
  const demo=run('buildDemo(DEMO_PRESETS.find(p=>p.id===id),sampleRows46,version,{region,source:scope})');
  const repeated=run('buildDemo(DEMO_PRESETS.find(p=>p.id===id),sampleRows46.slice().reverse(),version,{region,source:scope})');
  if(region==='cn')cnBuilt.set(preset.id,demo);
  assert.equal(demo.player.rating_possession==='normal'?'none':demo.player.rating_possession,preset.board,preset.id+' '+region);
  if(Number.isFinite(preset.targetRating)){assert.ok(demo.player.rating>=preset.targetRating&&demo.player.rating<preset.targetRating+.01,JSON.stringify({region,id:preset.id,rating:demo.player.rating,target:preset.targetRating}));}
  assert.equal(demo.player.level+100*demo.player.reborn_count,preset.level);
  assert.equal(new Set(demo.scores.map(r=>r.id+':'+r.level_index)).size,demo.scores.length);
  assert.deepEqual(new Map(demo.scores.map(r=>[r.id+':'+r.level_index,r])),new Map(repeated.scores.map(r=>[r.id+':'+r.level_index,r])));
  assert.ok(new Set(demo.scores.map(r=>r.score)).size>50,'varied scores for '+preset.id);
  assert.ok(demo.scores.every(r=>Number.isInteger(r.score)&&r.score>=0&&r.score<=1010000));
  assert.ok(demo.scores.every(r=>r.full_combo!=='alljustice'||r.score>=1009500),`${preset.id} ${region} must never have AJ below 1009500`);
  assert.ok((demo.recents||[]).every(r=>r.full_combo!=='alljustice'||r.score>=1009500),`${preset.id} ${region} recents must never have AJ below 1009500`);
  assert.ok(demo.scores.every(r=>(r.score===1010000)===(r.full_combo==='alljusticecritical')));
  if(region==='cn')signatures.add([demo.scores.length,demo.demoOP.op,demo.player.rating].join(':'));
  if(region==='jp')assert.ok(demo.scores.some(r=>r.score>0&&!ctx.cn.songs.some(s=>s.id===r.id)),'JP-exclusive songs are represented');
 }
 for(const preset of run('DEMO_PRESETS.filter(p=>!p.sample)')){
  ctx.id=preset.id;
  const legacyDemo=run('buildDemo(DEMO_PRESETS.find(p=>p.id===id),sampleRows46,version,{region,source:scope})');
  assert.ok(legacyDemo.scores.every(r=>r.full_combo!=='alljustice'||r.score>=1009500),`${preset.id} ${region} must never have AJ below 1009500`);
  assert.ok((legacyDemo.recents||[]).every(r=>r.full_combo!=='alljustice'||r.score>=1009500),`${preset.id} ${region} recents must never have AJ below 1009500`);
  assert.ok(legacyDemo.scores.every(r=>(r.score===1010000)===(r.full_combo==='alljusticecritical')),`${preset.id} ${region} AJC consistency`);
 }
 const theory=run('buildDemo(resolvePersonalDemoPreset("theory-versex"),sampleRows46,version,{region})');
 assert.equal(theory.demoId,'theory-versex');assert.equal(theory.scores.length,run('sampleRows46.length'));
 assert.ok(theory.scores.every(r=>r.score===1010000&&r.full_combo==='alljusticecritical'));
 assert.ok(Math.abs(theory.demoOP.pct-100)<1e-8);assert.ok(Math.abs(theory.demoOP.op-theory.demoOP.max)<1e-6);
 assert.equal(theory.player.rating_possession,'kiwami');ctx.theory=theory;
 assert.equal(run('isTheoreticalDemo(theory)'),true);
 assert.equal(run('isTheoreticalDemo({...theory,key:"cloud-player"})'),false);
 if(region==='cn')ctx.cn=ctx.scope;
}
assert.equal(signatures.size,14,'fourteen distinct player situations');

// Realistic real-player distribution invariants on CN active demo presets
{
 const cnCharts=run('chartsForCatalog(cn)');
 const byKey=new Map(cnCharts.map(c=>[c.id+':'+c.level_index,c]));
 const build=id=>cnBuilt.get(id)||run(`buildDemo(DEMO_PRESETS.find(p=>p.id===${JSON.stringify(id)}),chartsForCatalog(cn),24500,{region:'cn',source:cn})`);
 const d158=build('sample-15892'),d160=build('sample-entry92'),d171=build('sample-extreme92');
 const dSilver=build('sample-silver'),dGold=build('sample-gold'),dPlatina=build('sample-platina'),dRainbow=build('sample-rainbow'),dKiwami=build('sample-kiwami');
 const basTotal=cnCharts.filter(c=>c.level_index===0).length;
 // Non-board profiles play realistic low-diff fractions (<15% BASIC) and realistic BASIC scores (>= 1,007,500 avg, not flat <1,001k)
 for(const d of [d158,d160,d171]){
  const bas=d.scores.filter(r=>r.level_index===0);
  assert.ok(bas.length>10&&bas.length<basTotal*0.18,`${d.demoId} BASIC play count must be realistic (${bas.length}/${basTotal})`);
  const basAvg=bas.reduce((s,r)=>s+r.score,0)/bas.length;
  assert.ok(basAvg>=1007500,`${d.demoId} BASIC avg score must be realistic (${Math.round(basAvg)})`);
 }
 // 17.10 no-board player must not have thousands of fake MAS AJCs
 const masAjc171=d171.scores.filter(r=>r.level_index>=3&&r.level_index<=4&&r.full_combo==='alljusticecritical').length;
 assert.ok(masAjc171<120,`17.10 demo MAS/ULT AJC count must be realistic (got ${masAjc171})`);
 // Board profiles strictly decrease on 15.5+ bosses vs 14.0-14.5 MAS, and never produce impossible non-AJ scores
 for(const d of [dSilver,dGold,dPlatina,dRainbow,dKiwami]){
  const mid=d.scores.filter(r=>{const c=byKey.get(r.id+':'+r.level_index);return c&&c.level_index===3&&c.constant>=14.0&&c.constant<=14.5;});
  const boss=d.scores.filter(r=>{const c=byKey.get(r.id+':'+r.level_index);return c&&c.level_index>=3&&c.level_index<=4&&c.constant>=15.5;});
  const midAvg=mid.reduce((s,r)=>s+r.score,0)/mid.length;
  const bossAvg=boss.reduce((s,r)=>s+r.score,0)/boss.length;
  assert.ok(midAvg>bossAvg+300,`${d.demoId} must score higher on 14.0-14.5 (${Math.round(midAvg)}) than 15.5+ bosses (${Math.round(bossAvg)})`);
 }
 // Realistic recents: 50 entries, predominantly regular charts (not 50 WORLD'S END charts)
 for(const d of [d158,d160,d171,dSilver,dGold,dPlatina,dRainbow,dKiwami]){
  assert.equal(d.recents.length,50,`${d.demoId} must have 50 recents`);
  const weRecents=d.recents.filter(r=>r.level_index===5).length;
  assert.ok(weRecents<=5,`${d.demoId} recents must not be dominated by WE (got ${weRecents}/50)`);
  assert.ok(d.scores.every(r=>r.full_combo!=='alljustice'||r.score>=1009500),`${d.demoId} scores (incl. WE) must never have AJ below 1009500`);
  assert.ok(d.recents.every(r=>r.full_combo!=='alljustice'||r.score>=1009500),`${d.demoId} recents must never have AJ below 1009500`);
 }
 run('charts=chartsForCatalog(cn);');
 assert.ok(run('demoAccountBase().scores.every(r=>r.full_combo!=="alljustice"||r.score>=1009500)'),'demoAccountBase must never have AJ below 1009500');
}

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
assert.equal(run('unlockedBoard(current.player)'),'kiwami','CN XV+XVX pool cannot falsely lock a full-theory board');
assert.ok(run('current.player.rating')>=16);
run('current={key:"demo-perfect",demoId:"perfect",player:{rating_possession:"rainbow"},scores:[],preferences:{board:"gold",demoBoardManual:true}};baseCatalog=cn;catalog=cn;queryCatalog=scope;libraryRegion="jp";constantVersion=25000;setRows=()=>{};syncDemoForScope();');
assert.equal(run('current.preferences.board'),'gold','scope regeneration preserves manual board choice');
run('current.preferences={board:"none"};current.demoScope="old";syncDemoForScope();');
assert.equal(run('current.preferences.board'),'kiwami','scope regeneration repairs old cached none');
run('siteUser={id:"member"};current={key:"member",player:{rating_possession:"normal"},scores:[]};syncDemoForScope();');
assert.equal(run('current.key'),'member');
assert.equal(run('unlockedBoard(current.player)'),'none','member unlock is never fabricated');
run('current={...theory,preferences:{avatar:"uni-chibi"}};');
assert.equal(run('preferences().avatar'),'uni-character','retired AI avatar falls back to official UNI');
assert.equal(run('avatarURL({avatar:"uni-chibi"})'),run('themeURL("uni-character")'));
run('current={...theory,preferences:{}};');
assert.equal(run('preferences().avatar'),'avatar-verse-x-god','theoretical demo defaults to the actual Verse X jacket');
console.log('Passed demo46: thirteen CN/JP samples, eight retained legacy demos, legal deterministic scores, four board tiers, cache migration, manual preferences, and member isolation.');
