import {pageScripts} from './frontend-vm.mjs';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import worker from '../worker/index.js';

const fields=new Map(['#communityPage','#externalExport108','#localSampleExport','#chunirecPanel','#localCommunityPanel','#chunirecSearch','#guestDemoTools','#guestDemoPreset','#accountList','#demoBtn','#addAccountBtn'].map(k=>[k,{innerHTML:'',hidden:false}]));
const buttons=['chunirec','local'].map(mode=>({dataset:{communityMode:mode},classList:{toggle(){}},setAttribute(){}}));
const ctx=vm.createContext({console,localStorage:{getItem:()=>null},document:{querySelector:s=>fields.get(s)||null,querySelectorAll:s=>s==='[data-community-mode]'?buttons:[],addEventListener(){}},setTimeout,clearTimeout});
const app=await readFile('src/app.js','utf8');
const files=['domain.js','features.js','refactor-domain.js','insights-domain.js','community.js','csv-import.js','json-import.js','import-review.js','refactor.js','theme-controller.js','share-export.js','evolution.js'];
const texts=await Promise.all(files.map(f=>readFile('src/'+f,'utf8')));
vm.runInContext(texts[0]+'\n'+pageScripts(['app.js'])+'\n'+texts.slice(1).map(s=>s.replace('\ninit();','')).join('\n'),ctx);
const run=s=>vm.runInContext(s,ctx);
ctx.native=JSON.parse(await readFile('src/catalog-24000.json','utf8'));
run('catalog=native;baseCatalog=native;siteUser=null;current=demoAccount();');
assert.equal(run('current.demoId'),'sample-rainbow');
assert.equal(run('personalDemoPresets().length'),9);
const names=['虹光企鹅','虹极星辉','白金旅人','黄金巡回','蓝海清单','虹极进阶','初入彩虹','稳步前行','全理论值'];
assert.deepEqual(Array.from(run('personalDemoPresets().map(p=>p.name)')),names);
run('renderDemoControls();accountsList();');
assert.equal((fields.get('#guestDemoTools').innerHTML.match(/<option/g)||[]).length,9);
assert.equal((fields.get('#accountList').innerHTML.match(/data-demo-choice=/g)||[]).length,9);
const labels=['虹底','虹极底','白金底','金底','银底','无底板虹极','无底板刚上虹玩家','15.8玩家','全理论值'];
assert.deepEqual(Array.from(run('personalDemoPresets().map(demoPresetLabel)')),labels);
for(const label of labels){assert.ok(fields.get('#guestDemoTools').innerHTML.includes(label));assert.ok(fields.get('#accountList').innerHTML.includes(label));}
for(const id of run('personalDemoPresets().map(p=>p.id)')){ctx.id=id;assert.equal(run('demoAccount(id).demoId'),id);}
for(const [old,next] of [['perfect','sample-rainbow'],['regular','sample-15892'],['beginner','sample-15892'],['gold','sample-gold']]){
 ctx.old=old;assert.equal(run('demoAccount(old).demoId'),next,'restore legacy personal selection');
}
run('localStorage.getItem=k=>k==="chuni-profile:demo-gold"?JSON.stringify({board:"none",demoBoardManual:true}):null;');
assert.equal(run('demoAccount("gold").preferences.demoBoardManual'),true,'legacy manual board choice migrates');
assert.equal(run('demoAccount("gold").preferences.board'),'none');
run('localStorage.getItem=()=>null;');
run('communityMode="demo";chunirecData={};renderCommunityPage();');
assert.equal(run('communityMode'),'chunirec');
assert.equal(fields.get('#chunirecPanel').hidden,false);assert.equal(fields.get('#localCommunityPanel').hidden,true);
assert.equal(run('typeof buildDemoCommunity'),'undefined');assert.equal(run('typeof aggregateDemoCommunity'),'undefined');
const catalog=await worker.fetch(new Request('https://test.local/api/community/chunirec'),{});
assert.equal(catalog.status,200);const stats=await catalog.json();assert.equal(stats.charts.length,6595);
run('let activated48=null;activate=a=>{activated48=a;};toast=()=>{};demoChoice("sample-gold");');
assert.equal(run('activated48.demoId'),'sample-gold');
run('activated48=null;siteUser={id:"member"};renderDemoControls();demoChoice("sample-rookie");');
assert.equal(run('activated48'),null);assert.equal(fields.get('#guestDemoTools').hidden,true);
console.log('Passed community48: eight ordered personal previews in both selectors, default and legacy restore, public statistics retained, deleted simulation cannot load, and member isolation.');
