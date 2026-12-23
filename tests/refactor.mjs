import {pageScripts} from './frontend-vm.mjs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
const app=await readFile('src/app.js','utf8'),domain=await readFile('src/domain.js','utf8'),refactor=await readFile('src/refactor-domain.js','utf8');
const c=vm.createContext({localStorage:{getItem:()=>null},console,setTimeout,clearTimeout,document:{querySelector:()=>null,querySelectorAll:()=>[]}});
vm.runInContext(domain+'\n'+pageScripts(['app.js'])+'\n'+refactor,c);const run=s=>vm.runInContext(s,c);
for(const [board,n]of [['none',1],['silver',2],['gold',3],['platina',4],['rainbow',5],['kiwami',6]]){assert.equal(run(`allowedBoards('${board}').length`),n);assert.equal(run(`validBoardChoice('rainbow','${board}')`),board==='kiwami'?'rainbow':board,'a lower unlocked board is always selectable');assert.equal(run(`validBoardChoice('kiwami','${board}')`),board,'kiwami must be unlocked before it can be selected')}
assert.equal(run("unlockedBoard({rating_possession:'rainbow'},'kiwami')"),'kiwami','a score-proven kiwami unlocks kiwami above upstream rainbow');
assert.equal(run("unlockedBoard({rating_possession:'kiwami'},'none')"),'kiwami','demo/upstream kiwami is preserved instead of being downgraded to rainbow');
assert.equal(run("validBoardChoice('gold','rainbow')"),'gold');assert.equal(run("validBoardChoice('platina','gold')"),'gold');
const catalog=JSON.parse(await readFile('src/catalog-24000.json','utf8'));c.catalogFixture=catalog;run('catalog=catalogFixture;makeCharts()');
for(const id of ['perfect','high','entry','platina','gold','silver','beginner']){const d=run(`buildDemo(DEMO_PRESETS.find(p=>p.id==='${id}'),charts,24000)`);assert.equal(new Set(d.scores.map(r=>`${r.id}:${r.level_index}`)).size,d.scores.length);assert.ok(d.player.rating>=0);assert.equal(d.recents.length,50);if(id==='perfect'){assert.ok(Math.abs(d.demoOP.pct-100)<1e-7);assert.ok(d.scores.every(r=>r.score===1010000&&r.full_combo==='alljusticecritical'));}if(id==='entry'){assert.ok(d.demoOP.pct>=99.5&&d.demoOP.pct<99.53,`entry OP ${d.demoOP.pct}`)}if(id==='gold'){assert.ok(d.demoOP.pct>=97.5&&d.demoOP.pct<99,`gold OP ${d.demoOP.pct}`);assert.equal(d.player.rating_possession,'gold')}if(id==='platina'){assert.ok(d.demoOP.pct>=99&&d.demoOP.pct<99.5,`platina OP ${d.demoOP.pct}`);assert.equal(d.player.rating_possession,'platina')}if(['gold','platina','entry','high','perfect','silver'].includes(id)){const min={gold:990000,platina:1000000,entry:1007500,high:1007500,perfect:1007500,silver:975000}[id];assert.ok(d.player.rating>=16);assert.ok(d.scores.filter(r=>r.level_index===3||r.level_index===4).every(r=>r.score>=min));}console.log(id,d.scores.length,d.demoOP.pct.toFixed(4),d.player.rating.toFixed(4));}
c.guardFixture=[{level_index:3,played:true,score:1007500,constant:14},{level_index:4,played:true,score:1007500,constant:14}];
assert.equal(run("demoBoardFor(guardFixture,{pct:97.49},16.5)"),'silver');
assert.equal(run("demoBoardFor(guardFixture,{pct:97.5},16.5)"),'gold');
assert.equal(run("demoBoardFor(guardFixture,{pct:99},16.5)"),'platina');
assert.equal(run("demoBoardFor(guardFixture,{pct:99.5},16.5)"),'rainbow');
assert.equal(run("demoBoardFor(guardFixture,{pct:100},15.99)"),'none');
assert.equal(run("demoBoardFor([{level_index:3,played:false,score:null,constant:14}],{pct:100},17)"),'none');
c.fake=[{id:1,level_index:3,constant:14,score:1010000,rating:16.15,played:true},{id:1,level_index:3,constant:14,score:1010000,rating:16.15,played:true},{id:1,level_index:4,constant:15,score:1010000,rating:17.15,played:true}];assert.equal(run('customBest(fake,50).length'),2);assert.equal(run('customBest(fake,1)[0].level_index'),4);
for(const [lamp,mark]of [['fullcombo','fullcombo'],['alljustice','alljustice'],['alljusticecritical','alljusticecritical']]){c.fixture=[{id:1,level_index:3,played:true,score:1010000,full_combo:lamp,op:85,maxOp:85}];assert.equal(run('completionMarks(calculateProgress(fixture)).combo'),mark)}
for(const [score,rank]of [[1009000,'sssp'],[1007500,'sss'],[1005000,'ssp'],[1000000,'ss'],[990000,'sp'],[975000,'s']]){c.fixture=[{id:1,level_index:3,played:true,score,op:80,maxOp:85}];assert.equal(run('completionMarks(calculateProgress(fixture)).rank'),rank)}assert.equal(run('completionMarks(calculateProgress([])).rank'),null);
console.log('Passed R03/R04/R12/R17: board permissions, seven consistent demos, mixed-list uniqueness, each completion icon boundary and empty scope.');
// Recent records must also recalculate supplied current-version Rating under historical constants.
const features=await readFile('src/features.js','utf8'),refactorUI=await readFile('src/refactor.js','utf8');
const fields={};for(const id of ['rankFilter','comboFilter','searchInput','minScore','maxScore','minOp','maxOp'])fields['#'+id]={value:id==='rankFilter'?'0':''};
const ui=vm.createContext({console,localStorage:{getItem:()=>null},setTimeout,clearTimeout,document:{querySelector:s=>fields[s]||null,querySelectorAll:()=>[],addEventListener:()=>{}}});
vm.runInContext(domain+'\n'+pageScripts(['app.js'])+'\n'+features+'\n'+refactor+'\n'+refactorUI.replace('\ninit();',''),ui);
ui.levelFixture=['14','15','13+','15+','14+','13'].map(level=>({level}));
assert.equal(vm.runInContext("groupedCohorts(levelFixture,'level').map(([level])=>level).join(',')",ui),'15+,15,14+,14,13+,13');
console.log('Passed: category levels descend with + before the matching integer level.');
vm.runInContext('charts=[{id:1,level_index:3,title:"Fixture",constant:14,maxOp:85}];current={recents:[{id:1,level_index:3,score:1009000,rating:999,over_power:999,full_combo:"alljustice"}]}',ui);
assert.equal(vm.runInContext('recentRows()[0].rating',ui),16.15);assert.equal(vm.runInContext('recentRows()[0].op',ui),83.25);
console.log('Passed R11/R12: supplied current-version metrics are recalculated for historical recent records.');
