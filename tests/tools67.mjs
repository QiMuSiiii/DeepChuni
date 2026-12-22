import {pageScripts} from './frontend-vm.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import worker from '../worker/index.js';
const app=fs.readFileSync('src/app.js','utf8'),ctx=vm.createContext({console,localStorage:{getItem:()=>null},document:{querySelector:()=>null,querySelectorAll:()=>[]},setTimeout,clearTimeout});
const code=['domain.js','score-domain.js'].map(f=>fs.readFileSync('src/'+f,'utf8')).join('\n')+'\n'+pageScripts(['app.js'])+'\n'+['refactor-domain.js','insights-domain.js','tools67.js','interface67.js'].map(f=>fs.readFileSync('src/'+f,'utf8')).join('\n');vm.runInContext(code,ctx);const run=s=>vm.runInContext(s,ctx);
const read=async(region,version)=>(await worker.fetch(new Request('https://tools67.test/api/catalog/query?region='+region+'&constantVersion='+version),{LXNS_CATALOG_VERSION:'24000'})).json();ctx.cn=await read('cn',24500);ctx.jp=await read('jp',25000);
for(const [name,region,version] of [['cn','cn',24500],['jp','jp',25000]]){
 run(`var source67=${name},chart67=chartsForCatalog(source67),demo67=buildDemo(DEMO_PRESETS.find(x=>x.id==='sample-silver'),chart67,${version},{region:'${region}'}),all67=rowsForCharts(chart67,demo67.scores,{}),advice67=ratingSongAdvice(all67,{region:'${region}',version:${version}});`);
 const expected=run(`new Set(insightRegularRows(all67).filter(r=>(r.chartVersion??r.version)<=${version}).map(r=>r.id)).size`);assert.equal(run('advice67.length'),expected);assert.equal(run('new Set(advice67.map(r=>r.id)).size'),expected);assert.ok(expected>1000);assert.ok(run('advice67.some(r=>r.gain===0)'),'zero-gain songs remain available');assert.ok(run('advice67.some(r=>r.gain>0)'));assert.ok(run('advice67.every(r=>r.targetScore==null||Number.isInteger(r.targetScore)&&r.targetScore<=1010000)'));
 const prior=run(`recommendRating(all67,{region:'${region}',version:${version},limit:Infinity,excludeInTable:false}).map(r=>r.id+':'+r.level_index+':'+r.targetScore+':'+r.gain)`);assert.deepEqual(run(`advice67.slice(0,${prior.length}).map(r=>r.id+':'+r.level_index+':'+r.targetScore+':'+r.gain)`),prior,'existing positive recommendations retain their exact gains and order');
 console.log(name.toUpperCase()+' full-song Rating list: '+expected+' unique songs');
}
assert.match(run('nextOPGapMarkup(90,100)'),/90\.01%/);assert.match(run('nextOPGapMarkup(100,100)'),/已达理论上限/);assert.equal(run('nextOPGapMarkup(0,0)'),'');
run("var original67=[{id:1,level_index:3,score:1010000,full_combo:'alljusticecritical',full_chain:'fullchain'},{id:2,level_index:3,score:1000000}];var corrected67=applyScoreOverrides(original67,{'1:3':{score:900000,full_combo:null,full_chain:null},'2:3':{deleted:true},'3:4':{score:1010000},'bad':{score:1}});");
assert.equal(run('corrected67.length'),2);assert.equal(run('corrected67[0].score'),900000);assert.equal(run('corrected67[0].full_combo'),null);assert.equal(run('corrected67[0].full_chain'),null);assert.equal(run('corrected67[1].full_combo'),'alljusticecritical');assert.equal(run('original67[0].score'),1010000,'raw input not mutated');assert.equal(run('original67.length'),2);
// Unknown constants are listed and explicitly lack a fabricated gain.
run("var unknown67=ratingSongAdvice([{id:999,title:'Unknown',level_index:3,version:24500,chartVersion:24500,constant:null,played:false}],{region:'cn',version:24500});");assert.equal(run('unknown67.length'),1);assert.equal(run('unknown67[0].gain'),null);
console.log('PASS tools67: all-song coverage beyond old caps, positive result parity, zero/unknown gains, immutable score overlays, explicit removals and next-OP chip boundaries.');
