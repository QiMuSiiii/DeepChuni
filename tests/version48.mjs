import {pageScripts} from './frontend-vm.mjs';
import {frontendSupport67} from './frontend-support67.mjs';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import worker from '../worker/index.js';

const fields=new Map(['#versionPage','#trophyVersion','#versionRegion','#trophyProgress','#trophySongProgress','#trophyDifficulty','#trophySortDirection','#trophyOpenOnly','#titlePrev','#titleNext'].map(k=>[k,{innerHTML:'',value:''}]));
const context=vm.createContext({console,window:{addEventListener(){}},localStorage:{getItem:()=>null},document:{querySelector:s=>fields.get(s)||null,querySelectorAll:()=>[],addEventListener(){}},setTimeout,clearTimeout});
const app=await readFile('src/app.js','utf8');
const files=['domain.js','features.js','refactor-domain.js','insights-domain.js','community.js','csv-import.js','json-import.js','import-review.js','refactor.js','theme-controller.js','share-export.js','evolution.js'];
const source=await Promise.all(files.map(f=>readFile('src/'+f,'utf8')));
vm.runInContext(frontendSupport67+'\n'+source[0]+'\n'+pageScripts(['app.js'])+'\n'+source.slice(1).map(s=>s.replace('\ninit();','')).join('\n'),context);
const run=s=>vm.runInContext(s,context);
context.native=JSON.parse(await readFile('src/catalog-24000.json','utf8'));
context.trophies=JSON.parse(await readFile('src/profile-trophies.json','utf8')).trophies;
const response=await worker.fetch(new Request('https://test.local/api/catalog/query?region=jp&constantVersion=25500'),{});
assert.equal(response.status,200);
context.jp=await response.json();context.jp.meta.queryKey='jp:25500';
// Compare each tier against individual active charts, independently of the
// trophy lists and the song's first appearance (which can be WE-only).
function checkPools(region,catalog,last){
 const trophies=run('activeVersionTrophies()');
 const expected=new Map();
 for(const song of catalog.songs)for(const d of song.difficulties){
  if(song.deleted||song.disabled||d.disabled||d.deleted||d.difficulty>3)continue;
  const v=d.version||song.version;
  if(v>last)continue;
  if(!expected.has(v))expected.set(v,[]);
  expected.get(v).push(song.id+':'+d.difficulty);
 }
 for(const tier of ['Spirit','Tribute','Legend']){
  const versionNames=run('CONSTANT_VERSIONS.filter(v=>!v.baseVersion).map(v=>[v.version,v.label])');
  for(const [v,label] of versionNames){
   if(v>last)continue;
   const t=trophies.find(t=>t.name.toUpperCase()===(tier+' of '+label).toUpperCase());
   assert.ok(t,region+' '+tier+' '+label);
   const keys=t.required.flatMap(r=>r.songs.flatMap(s=>r.difficulties.map(d=>s.id+':'+d)));
   assert.deepEqual(Array.from(keys).sort(),expected.get(v).sort(),region+' '+t.name);
  }
 }
}
run('baseCatalog=native;catalog=native;trophyData=trophies;queryCatalogCache.set("jp:25500",jp);');
for(const [region,count] of [['cn',57],['jp',66]]){
 context.region=region;run('libraryRegion=region;');
 const all=run('activeVersionTrophies()');assert.equal(all.length,count);
 const names=new Set(all.map(t=>t.name.split(' of ')[1]));
 assert.equal(names.has('X-VERSE'),region==='jp');assert.equal(names.has('X-VERSE-X'),region==='jp');
 assert.equal(names.has('VERSE'),true);assert.equal(names.has('Mate'),region==='jp');
 assert.equal(names.has('Mate PLUS'),false);
}
run('libraryRegion="jp";');
checkPools('jp',context.jp,25000);
// Simulate an old R2 list without #242, a removal, a split chart release,
// and later ULTIMA / WE additions. No stale/extra charts may be required.
context.partial={meta:{version:25500},songs:[
 {id:242,title:'remix',version:10500,difficulties:[0,1,2,3,4,5].map(difficulty=>({difficulty,version:25000}))},
 {id:8000,version:25000,difficulties:[{difficulty:5}]},
 {id:2,version:25000,deleted:true,difficulties:[{difficulty:3}]},
 {id:3,version:25000,disabled:true,difficulties:[{difficulty:3}]},
 {id:4,version:24500,difficulties:[{difficulty:3},{difficulty:1,version:25000},{difficulty:2,version:25000,deleted:true}]}
]};
const stale=run('versionProgressTrophies(trophies.map(t=>({...t,required:t.required.map(r=>({...r,songs:r.songs.filter(s=>s.id!==242)}))})),partial,"jp").find(t=>t.id===10905)');
context.stale=stale;
assert.deepEqual(Array.from(run('titleRequirements(stale,[]).map(chartKey)')).sort(),['242:0','242:1','242:2','242:3','4:1']);
for(const version of [24000,24500,25000]){
 context.version=version;
 const group=version===25000?run('activeVersionTrophies().filter(t=>t.name.endsWith(" of Mate"))'):run('activeVersionTrophies().filter(t=>t.id.startsWith?.("jp-progress-"+version))');
 const expected=context.jp.songs.filter(s=>!s.disabled&&s.difficulties.some(d=>d.difficulty===3&&d.version===version));
 assert.equal(group.length,3);assert.ok(expected.length>40);
 for(const trophy of group){
  context.trophy=trophy;
  if(version===25000){
   const id={Spirit:10905,Tribute:10906,Legend:10907}[trophy.name.split(" ")[0]];
   assert.equal(trophy.id,id);assert.equal(trophy.art,"trophy-"+id);assert.equal(trophy.region,"jp");
   assert.match(run("versionTrophyArt(trophy)"),/<img class="trophy-sticker"/);
  }else{
  assert.equal(trophy.progressOnly,true);assert.match(trophy.art,/^trophy-xversex?-(spirit|tribute|legend)$/);
  assert.match(run('versionTrophyArt(trophy)'),/<img class="trophy-sticker version-title-crop"/);
  }
  const art=await worker.fetch(new Request('https://test.local/theme/'+trophy.art),{});
  assert.equal(art.status,200);assert.equal(art.headers.get('Content-Type'),'image/webp');assert.ok((await art.arrayBuffer()).byteLength>1000);
  assert.deepEqual(new Set(trophy.required[0].songs.map(s=>s.id)),new Set(expected.map(s=>s.id)));
  assert.deepEqual(Array.from(trophy.required[0].difficulties),[0,1,2,3]);
  context.trophy=trophy;
  const all=run('titleRequirements(trophy,[])');assert.equal(all.length,expected.length*4);
  context.complete=all.map(r=>({...r,played:true,score:trophy.name.startsWith('Spirit')?975000:1007500,full_combo:trophy.name.startsWith('Legend')?'alljustice':null}));
  assert.equal(run('titleAchievement(trophy,complete).achieved'),true);
  if(version===25000){
   assert.equal(all.length,328);
   assert.equal(run('titleAchievement(trophy,complete).purpleTotal'),82);
   const missing=run('titleAchievement(trophy,complete.filter(r=>r.id!==242||r.level_index!==3))');
   assert.equal(missing.complete,327);
   assert.equal(missing.achieved,false);
   assert.equal(missing.confirmed,false);
  }
  context.incomplete=context.complete.filter(r=>r.level_index===3);
  const purple=run('titleAchievement(trophy,incomplete)');assert.equal(purple.confirmed,true);assert.equal(purple.achieved,false);
  context.below=context.complete.map(r=>({...r,score:974999,full_combo:null}));
  assert.equal(run('titleAchievement(trophy,below).achieved'),false);
 }
}
// The latest Japanese song pool must survive a separate historical constant selection.
run('constantVersion=22000;current=buildDemo(resolvePersonalDemoPreset("sample-rainbow"),chartsForCatalog(native),24500);');
const latestRows=run('versionProgressRows()');
assert.equal(latestRows.length,run('chartsForCatalog(jp).length'));
assert.ok(latestRows.some(r=>r.version===24000&&r.played));assert.ok(latestRows.some(r=>r.version===24500&&r.played));
run('trophyVersionName="X-VERSE-X";renderVersionPage();');
assert.match(fields.get('#versionPage').innerHTML,/X-VERSE-X/);
assert.match(fields.get('#trophyProgress').innerHTML,/jp-progress-24500-legend/);
assert.doesNotMatch(fields.get('#trophyProgress').innerHTML,/\/game-art\/trophy\/NaN/);
assert.match(fields.get('#trophySongProgress').innerHTML,/BASIC–MASTER/);
assert.match(fields.get('#trophySongProgress').innerHTML,/全难度/);
assert.match(fields.get('#trophySongProgress').innerHTML,/data-title-goal-toggle="jp-progress-24500-legend"/);
run('trophyVersionName="X-VERSE";renderVersionPage();');
assert.match(fields.get('#trophySongProgress').innerHTML,/data-title-goal-toggle="jp-progress-24000-legend"/);
run('current.preferences={titleGoalId:"jp-progress-24000-legend"}');
assert.equal(run('homeTitleGoalId()'),'jp-progress-24000-legend');
assert.match(run('homeTitleGoalHtml([])'),/data-home-title-open="jp-progress-24000-legend"/);
assert.match(run('homeTitleGoalHtml([])'),/trophy-xverse-legend/);
run('trophyVersionName="Mate";renderVersionPage();');
assert.match(fields.get('#trophyProgress').innerHTML,/trophy-10907/);
assert.match(fields.get('#trophySongProgress').innerHTML,/全难度/);
assert.doesNotMatch(fields.get('#trophySongProgress').innerHTML,/ULTIMA · 黑谱/);
run('trophyOpenOnly=false;trophySortDirection="desc";renderTitleSongs()');
assert.match(fields.get('#trophySongProgress').innerHTML,/data-title-song="242:3"/);
assert.match(fields.get('#trophySongProgress').innerHTML,/Garakuta Doll Play \(sasakure\.UK clutter remix\)/);
assert.match(fields.get('#trophySongProgress').innerHTML,/\/328/);
run('current.preferences={titleGoalId:10905}');
assert.match(run('homeTitleGoalHtml([])'),/aria-valuemax="328"/);
run('current.preferences={titleGoalId:"jp-progress-24500-legend"}');
assert.match(run('homeTitleGoalHtml([])'),/data-home-title-open="jp-progress-24500-legend"/);
assert.match(run('homeTitleGoalHtml([])'),/trophy-xversex-legend/);
run('trophyVersionName="VERSE";const _origGoto=goto;goto=()=>{};openTitleProgress("jp-progress-24000-legend");goto=_origGoto;');
assert.equal(run('trophyVersionName'),'X-VERSE');
assert.equal(run('trophyDetailId'),'jp-progress-24000-legend');
run('trophyVersionName="X-VERSE-X";');
// The international region counts its own songs; some Japanese ones never reached it.
const intl=await worker.fetch(new Request('https://test.local/api/catalog/query?region=intl&constantVersion=25000'),{});
context.intl=await intl.json();context.intl.meta.queryKey='intl:25000';
run('libraryRegion="intl";queryCatalogCache.set("intl:25000",intl);renderVersionPage();');
checkPools('intl',context.intl,24500);
assert.match(fields.get('#versionPage').innerHTML,/<option value="intl" selected>国际服/);
assert.equal(run('activeVersionTrophies().length'),63);
assert.match(fields.get('#trophySongProgress').innerHTML,/按国际服 MATE 曲库统计/);
assert.deepEqual(new Set(run('activeVersionTrophies().find(t=>t.id==="jp-progress-24500-legend").required[0].songs.map(s=>s.id)')),
 new Set(context.intl.songs.filter(s=>s.version===24500&&!s.disabled).map(s=>s.id)));
run('libraryRegion="jp_all";renderVersionPage();');
assert.match(fields.get('#versionPage').innerHTML,/<option value="jp" selected>日服/);
run('libraryRegion="cn";renderVersionPage();');
assert.deepEqual(Array.from(run('activeVersionTrophies()')),context.trophies.filter(t=>!t.region),'switching back to CN must preserve its original rules');
assert.match(run('homeTitleGoalHtml([])'),/未设置称号目标/,'switching back to CN hides JP-only X-VERSE-X title goal');
assert.equal(run('trophyVersionName'),'VERSE','switching back cannot retain an inaccessible JP version');
assert.doesNotMatch(fields.get('#versionPage').innerHTML,/<option[^>]*>X-VERSE/);
assert.equal(run('CONSTANT_VERSIONS.length'),25,'all 23 historical + 2 CN constants remain available in both regions');
run('current={key:"cloud-actual",player:{},scores:[]};siteUser={id:"actual"};libraryRegion="jp";');
assert.ok(run('versionProgressRows().every(r=>!r.played)'),'empty real records never gain demo results');
console.log('Passed version48: regional version menus, both real JP snapshot song pools, S/SSS/AJ boundaries, four difficulties, purple confirmation, six verified artwork crops without invented official IDs, historical-constant independence and real-player isolation.');
