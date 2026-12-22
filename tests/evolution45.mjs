import {pageScripts} from './frontend-vm.mjs';
import {frontendSupport67} from './frontend-support67.mjs';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import worker from '../worker/index.js';
const call=async(region,version)=>{const r=await worker.fetch(new Request('https://test.local/api/catalog/query?region='+region+'&constantVersion='+version),{LXNS_CATALOG_VERSION:'24000'});assert.equal(r.status,200);const c=await r.json();c.meta.queryKey=region+':'+version;return c;};
const [cn,jp,cnMate]=await Promise.all([call('cn',24527),call('jp',25000),call('cn',25000)]);
const context=vm.createContext({console,TextDecoder,TextEncoder,setTimeout,clearTimeout,localStorage:{getItem:()=>null},document:{querySelector:()=>({}),querySelectorAll:()=>[],addEventListener:()=>{}},cn,jp,cnMate});
let app=await readFile('src/app.js','utf8');
const files=['domain.js','features.js','refactor-domain.js','insights-domain.js','community.js','csv-import.js','json-import.js','import-review.js','refactor.js','theme-controller.js','share-export.js','evolution.js'];
const texts=await Promise.all(files.map(f=>readFile('src/'+f,'utf8')));
vm.runInContext(frontendSupport67+'\n'+texts[0]+'\n'+pageScripts(['app.js'])+'\n'+texts.slice(1).map(s=>s.replace('\ninit();','')).join('\n'),context);
const run=s=>vm.runInContext(s,context);
run("siteUser=null;baseCatalog=cn;catalog=cn;makeCharts();preferences=()=>({});setRows=()=>{};current=demoAccount('perfect');queryCatalog=jp;libraryRegion='jp';constantVersion=25000;syncDemoForScope();");
assert.equal(run('current.demoScope'),'sample-rainbow:jp:25000');
assert.equal(run(`(()=>{const keys=new Set(chartsForCatalog(jp).map(r=>r.id+':'+r.level_index));const del=new Set((jp.deletedSongs||[]).map(s=>Number(s.id)));const extra=current.scores.filter(r=>!keys.has(r.id+':'+r.level_index));return extra.length>0&&extra.every(r=>del.has(Number(r.id))||Number(r.level_index)===5);})()`),true,'extra demo scores are deleted songs or WORLD\'S END charts (v142)');
assert.ok(run('current.scores.some(r=>!cn.songs.some(s=>s.id===r.id)&&r.score===1010000)'));
assert.equal(run("current.preferences.board"),'rainbow');
assert.equal(run("resolvedArtTheme('auto',constantVersion)"),'mate');
assert.equal(run("resolvedArtTheme('xvx',constantVersion)"),'xvx');
run("libraryRegion='cn';constantVersion=24527;queryCatalog=cn;syncDemoForScope();");
const rating=run('profileScopedMetrics().rating.value');
run("constantVersion=25000;queryCatalog=cnMate;syncDemoForScope();");
assert.notEqual(run('profileScopedMetrics().rating.value'),rating,'v69 CN demo profile Rating follows selected constants');
assert.equal(run('profileScopedMetrics().rating.value'),run('nationalProfileRating(rowsForCharts(chartsForCatalog(cnMate),effectiveScores(),preferences()),25000).value')); 
assert.equal(run("resolvedArtTheme('auto',constantVersion)"),'mate');
assert.equal(run("resolvedArtTheme('mate',24500)"),'mate');
assert.equal(run("resolvedArtTheme('paradiselost',24500)"),'paradiselost');
assert.equal(run("artThemeDisplayName('paradiselost')"),'PARADISE LOST');
assert.equal(run("ART_THEME_VALUES117.join(',')"),'auto,xvx,mate,luminous,sun,new,paradiselost,crystal,amazon,star,air,origin');
for(const [ver,th] of [[24527,'xvx'],[23026,'xvx'],[25000,'mate'],[24500,'xvx'],[24000,'xvx'],[23000,'xvx'],[22500,'luminous'],[22000,'luminous'],[21500,'sun'],[21000,'sun'],[20500,'new'],[20000,'new'],[15500,'paradiselost'],[14500,'crystal'],[13500,'amazon'],[12500,'star'],[11500,'air'],[11000,'air'],[10000,'origin']]){
 assert.equal(run(`resolvedArtTheme('auto',${ver})`),th,`auto theme for ${ver}`);
}
run("siteUser={id:'member'};current={key:'member-profile',scores:[],player:{}};syncDemoForScope();");
assert.equal(run('current.key'),'member-profile','member never receives guest demo data');
console.log('Passed evolution45: region-scoped JP-exclusive demo scores, migrated rainbow board, fixed CN profile Rating, auto/manual art theme, and member isolation.');

