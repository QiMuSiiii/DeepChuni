import {frontendSupport67} from './frontend-support67.mjs';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import worker from '../worker/index.js';

const request=async (region,version)=>{
 const r=await worker.fetch(new Request('https://test.local/api/catalog/query?region='+region+'&constantVersion='+version),{LXNS_CATALOG_VERSION:'24000'},{});
 assert.equal(r.status,200);
 const c=await r.json();
 c.meta.queryKey=region+':'+version;
 return c;
};
const [cn2027,cnXVX,cnMate,cnLegacy,jpMate,jpXVX,jpLegacy]=await Promise.all([request('cn',24527),request('cn',24500),request('cn',25000),request('cn',22500),request('jp',25000),request('jp',24500),request('jp',22500)]);
const baseCN=cn2027;
for(const cn of [baseCN,cnXVX,cnMate,cnLegacy]){
 const difficulties=cn.songs.find(s=>s.id===76).difficulties;
 assert.ok(difficulties.some(d=>d.difficulty===3),'CN MASTER stays available');
 assert.ok(!difficulties.some(d=>d.difficulty===4),'CN ULTIMA is excluded regardless of constant version');
 assert.ok(cn.meta.unavailableCharts.some(r=>r.id===76&&r.level_index===4&&r.reason==='国服未上线'));
}
assert.ok(jpMate.songs.find(s=>s.id===76).difficulties.some(d=>d.difficulty===4),'JP MATE keeps luna blu ULTIMA');
const [domain,app,features,rules,trophies,ui]=await Promise.all(['domain.js','app.js','features.js','refactor-domain.js','trophies109.js','refactor.js'].map(n=>readFile('src/'+n,'utf8')));
const fields=new Map(),ctx=vm.createContext({
 console,baseCN,cn2027,cnXVX,cnMate,cnLegacy,jpMate,jpXVX,jpLegacy,setTimeout,clearTimeout,
 localStorage:{getItem:()=>null},
 document:{querySelector:s=>{if(!fields.has(s))fields.set(s,{dataset:{},style:{},setAttribute(){}});return fields.get(s);},querySelectorAll:()=>[],addEventListener:()=>{}}
});
const run=s=>vm.runInContext(frontendSupport67+'\n'+s,ctx);
run([domain,app.slice(0,app.indexOf("$('#bindBtn').onclick=")),features,rules,trophies,ui.replace('\ninit();','')].join('\n'));
run(`
 catalog=cn2027;baseCatalog=baseCN;makeCharts();
 const jpScores=chartsForCatalog(jpMate).map(r=>({id:r.id,level_index:r.level_index,score:1009900,full_combo:'alljustice'}));
 current={key:'fixture',player:{name:'Fixture',rating:12.34},scores:jpScores,time:Date.now(),preferences:{}};
 tab='profile';queryCatalog=cn2027;setRows();
`);
const xvx=run('profileScopedMetrics()');
assert.ok(xvx.op.op>0&&xvx.op.max>xvx.op.op);
assert.equal(xvx.rating.oldCount,30);
assert.equal(xvx.rating.newCount,20,'XV charts fill the national new pool even if the catalog has no XVX songs');
assert.notEqual(xvx.rating.value,12.34);
run('renderHome()');
assert.match(fields.get('#profilePage').innerHTML,new RegExp(run('opFixed(profileScopedMetrics().op.max)').replace('.','\\.')));
assert.equal(fields.get('#playerRating').textContent,run('fixed(profileScopedMetrics().rating.value)'));

assert.equal(xvx.op.max,117483,'the national maximum excludes the unreleased ULTIMA by default');
run('current.preferences={opExcludedCharts:["76:4"]}');
const lunaLockedMax=run('profileScopedMetrics().op.max');
assert.equal(lunaLockedMax,117483,'an existing manual exclusion must not subtract twice');
const netSamples=[[115051.06,'97.92'],[115788.55,'98.55'],[116969.64,'99.56'],[116925.41,'99.52'],[116722.12,'99.35'],[116712.63,'99.34'],[114645.11,'97.58'],[115882.65,'98.63'],[117327.94,'99.86'],[115245.75,'98.09']];
for(const [op,pct] of netSamples)assert.equal(run('opFixed('+op+'/'+lunaLockedMax+'*100)'),pct);
run('current.preferences={opExcludedSongs:[2711]}');
const songLockedMax=run('profileScopedMetrics().op.max');
assert.equal(songLockedMax,117391.5,'a confirmed whole-song exclusion removes its entire maximum');
assert.equal(run('opFixed(89308.38/'+songLockedMax+'*100)'),'76.07');
assert.notEqual(run('opFixed(89308.38/'+lunaLockedMax+'*100)'),'76.07','the outlier cannot use the same denominator');
run('current.preferences={};');
assert.equal(run('profileScopedMetrics().op.max'),117483,'fresh profiles need no manual exclusion');
run('$("#opLocksDialog").showModal=()=>{};$("#opLockSearch").focus=()=>{};$("#opLockSearch").value="luna blu";opLocksEditor()');
assert.match(fields.get('#opLockList').innerHTML,/data-op-lock-song="76"/);
assert.doesNotMatch(fields.get('#opLockList').innerHTML,/data-op-lock="76:4"/);
assert.match(fields.get('#opLockList').innerHTML,/checked disabled>[\s\S]*?<span>ULT · 国服未上线/);
assert.match(fields.get('#opLockPreview').innerHTML,/117483\.00/);

run('constantVersion=25000');
assert.equal(run('profileScopedMetrics().op'),null,'previous OP scope must not be used during a load');
assert.equal(run('profileScopedMetrics().rating'),null,'Rating waits for the selected constant table; no stale native calculation');
run('queryCatalog=cnMate');
const mateCN=run('profileScopedMetrics()');
assert.notEqual(mateCN.op.op,xvx.op.op,'updated constants recalculate earned OP');
assert.notEqual(mateCN.op.max,xvx.op.max,'updated constants recalculate maximum OP');
assert.equal(mateCN.rating.value,run("nationalProfileRating(rowsForCharts(chartsForCatalog(cnMate),effectiveScores(),preferences()),25000).value"));
run('constantVersion=22500;queryCatalog=cnLegacy');
assert.equal(run('profileScopedMetrics().rating.legacy'),true,'v69 selected legacy constants use legacy B30 reference');
assert.match(run('renderHome();$("#profilePage").innerHTML'),/缺少旧版 R10，仅供参考/);
run(`
 const mateCharts=new Map(chartsForCatalog(cnMate).map(r=>[key(r),r]));
 const revised=charts.find(r=>r.chartVersion<24500&&Number.isFinite(r.constant)&&Number.isFinite(mateCharts.get(key(r))?.constant)&&r.constant!==mateCharts.get(key(r)).constant&&chartsForCatalog(baseCN).some(c=>key(c)===key(r)&&Number.isFinite(c.constant)));
 current.scores=[{id:revised.id,level_index:revised.level_index,score:1009000}];
`);
const revisedMate=run('constantVersion=25000;queryCatalog=cnMate;profileScopedMetrics().rating.value');
const revisedXVX=run('constantVersion=24527;queryCatalog=cn2027;profileScopedMetrics().rating.value');
assert.notEqual(revisedMate,revisedXVX,'v69 contributing charts use the selected constants for national Rating');
assert.equal(revisedXVX,run('rating(chartsForCatalog(baseCN).find(c=>key(c)===key(revised)).constant,1009000)/50'));
run('current.scores=jpScores;constantVersion=25000');
run('libraryRegion="jp";queryCatalog=jpMate');
const mateJP=run('profileScopedMetrics()');
assert.ok(mateJP.op.max>mateCN.op.max,'JP adds songs to the theoretical maximum');
assert.ok(mateJP.op.op>mateCN.op.op,'JP-only scores contribute to the player OP');
assert.equal(mateJP.rating.newCount,20);
assert.notEqual(mateJP.rating.value,mateCN.rating.value);
run('constantVersion=24500');
assert.equal(run('profileScopedMetrics()'),null,'JP must wait for its selected catalog');
assert.notEqual(run('queryCatalog=jpXVX;profileScopedMetrics().rating.value'),mateJP.rating.value,'JP Rating follows the selected release');
run('constantVersion=25000;queryCatalog=jpMate');
assert.equal(run('catalog===cn2027'),true,'homepage metrics do not replace the catalog in unrelated views');
run('current.preferences.opExcludedCharts=chartsForCatalog(jpMate).filter(r=>r.id===jpScores[0].id).map(key)');
assert.ok(run('profileScopedMetrics().op.max')<mateJP.op.max,'explicit lock exclusions remain effective');

const legacy=run('constantVersion=22500;queryCatalog=jpLegacy;profileScopedMetrics()');
assert.equal(legacy.rating.legacy,true);
assert.equal(legacy.rating.oldCount,30);
assert.equal(legacy.rating.newCount,0);
assert.match(run('renderHome();$("#profilePage").innerHTML'),/缺少旧版 R10，仅供参考/);

ctx.played=[
 {id:1,chartVersion:23000,rating:15},
 {id:2,chartVersion:24000,rating:16},
 {id:3,chartVersion:24500,rating:17},
 {id:4,chartVersion:25000,rating:18}
].map(r=>({...r,constant:r.rating-2.15,played:true,score:1009000}));
assert.equal(run('bestSelection(played,null,24500).bests[0].id'),2);
assert.equal(run('bestSelection(played,null,24500).new_bests[0].id'),3);
assert.equal(run('profileRating(played,24500).newCount'),1,'only the selected Japanese release is N20');
assert.equal(run('nationalProfileRating(played).oldCount'),1);
assert.equal(run('nationalProfileRating(played).newCount'),2,'national N20 pools XV and XVX, excluding MATE');
assert.equal(run('nationalProfileRating(played).value'),(15+16+17)/50);
console.log('Passed: fixed CN Rating and XV/XVX pool, scoped OP and JP Rating, future-chart exclusion, legacy B30 reference and stale-catalog guard.');
