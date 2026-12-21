import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
const app=await readFile(new URL('../src/app.js',import.meta.url),'utf8');
const domain=await readFile(new URL('../src/domain.js',import.meta.url),'utf8');
const vendor=await readFile(new URL('../src/vendor/pinyin-pro-3.27.0.js',import.meta.url),'utf8');
const context=vm.createContext({localStorage:{getItem:()=>null},console,setTimeout,clearTimeout,document:{querySelector:()=>null,querySelectorAll:()=>[]}});
vm.runInContext(vendor+'\n'+domain+'\n'+app.slice(0,app.indexOf("$('#bindBtn').onclick=")),context);
const run=s=>vm.runInContext(s,context);
context.fixture=Array.from({length:70},(_,i)=>({id:i+1,level_index:i%5,version:i<40?23000:24000,chartVersion:i<40?23000:24000,constant:14,score:1009000-i*100,played:true,rating:16.15-i*.001}));
let s=run('bestSelection(fixture,null,24000)');assert.equal(s.bests.length,30);assert.equal(s.new_bests.length,20);assert.equal(s.selections.length,10);
context.official={bests:[context.fixture[0]],new_bests:[context.fixture[50]],selections:[]};s=run('bestSelection(fixture,official,24000)');assert.equal(s.official,true);assert.equal(s.bests.length,1);
for(const score of [800000,900000,925000,975000,990000,1000000,1005000,1007500,1009000]){context.target=run(`rating(14,${score})`);assert.equal(run('scoreToReach(14,target)'),score);}
assert.equal(run('scoreToReach(14,99)'),null);assert.equal(run('scoreToReach(14,85,"op","alljustice")'),1010000);
context.trophy={required:[{difficulties:[0,1,2,3],rank:'s',songs:[{id:1,title:'Song'}]}]};context.scoreRows=[{id:1,level_index:3,score:1010000,played:true,full_combo:'alljusticecritical'}];let p=run('trophyProgress(trophy,scoreRows)');assert.equal(p.total,4);assert.equal(p.complete,1);assert.equal(p.missing.length,3,'BASIC/ADVANCED/EXPERT cannot be replaced by MASTER');
context.scoreRows=Array.from({length:4},(_,i)=>({id:1,level_index:i,score:975000,played:true,full_combo:null}));assert.equal(run('trophyProgress(trophy,scoreRows).achieved'),true);
context.trophy.required[0]={difficulties:[3],full_combo:'alljustice',songs:[{id:1,title:'Song'}]};context.scoreRows[3].full_combo='fullcombo';assert.equal(run('trophyProgress(trophy,scoreRows).achieved'),false);context.scoreRows[3].full_combo='alljusticecritical';assert.equal(run('trophyProgress(trophy,scoreRows).achieved'),true);
context.before={songs:[{id:1,title:'Song',difficulties:[{difficulty:3,level_value:14.5,level:'14+'}]}]};context.after={songs:[{id:1,title:'Song',difficulties:[{difficulty:3,level_value:14.7,level:'14+'}]}]};context.scoreRows[3].score=1009000;const diff=run('constantComparison(before,after,scoreRows)');assert.equal(diff.length,1);assert(Math.abs(diff[0].ratingAfter-diff[0].ratingBefore-.2)<1e-9);
assert.equal(run('normalizedAliasText("Ａ Ｊ・中二")'),'aj中二');assert.equal(run('pinyinPro.pinyin("中二",{toneType:"none"})'),'zhong er');

// Constant versions and NEW+ Rating (moved from v151-arcade-charts-commands-browser; AGENTS.md / docs/GAME_RULES.md).
{
 const read=f=>readFile(new URL('../src/'+f,import.meta.url),'utf8');
 const ctx=vm.createContext({localStorage:{getItem:()=>null},console,setTimeout,clearTimeout,document:{querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}}});
 vm.runInContext(vendor+'\n'+domain+'\n'+app.slice(0,app.indexOf("$('#bindBtn').onclick="))+'\n'+(await Promise.all(['features.js','refactor-domain.js','refactor.js'].map(read))).join('\n').replace('\ninit();',''),ctx);
 const r=s=>vm.runInContext(s,ctx),json=s=>JSON.parse(r('JSON.stringify('+s+')'));
 assert.equal(r('constantVersion'),24527,'default constants are 中二节奏2027');
 // Both version selectors (records and every export dialog) are built by constantVersionOptionsHtml216.
 const options=[...r('constantVersionOptionsHtml216(24527)').matchAll(/<option value="(\d+)"( selected)?>([^<]*)<\/option>/g)];
 assert.equal(options.length,25,'2 current CN + 11 NEW–MATE PLUS + 12 ORIGIN–PL');
 assert.deepEqual(options.slice(0,7).map(m=>Number(m[1])),[24527,23026,25500,25000,24500,24000,23000],'order: 2027, 2026, MATE PLUS, MATE, XVX, XV, VERSE');
 assert.deepEqual(options.slice(0,2).map(m=>m[3]),['中二节奏2027','中二节奏2026']);
 assert.deepEqual(options.filter(m=>m[2]).map(m=>Number(m[1])),[24527],'the selected version is marked');
 // CN 2027 mixes XV + XVX into NEW 20, 2026 mixes LMNP + VERSE; XVX, XV, MATE and MATE PLUS use a single-version pool.
 for(const [version,newVersions,scopeVersion] of [[24527,[24000,24500],24500],[23026,[22500,23000],23000],[24500,[24500],null],[24000,[24000],null],[25000,[25000],null],[25500,[25500],null]]){
  const scope=json(`ratingScope('cn',${version})`);
  assert.deepEqual(scope.newVersions,newVersions,version+' NEW pool');
  if(scopeVersion)assert.equal(scope.version,scopeVersion,version+' library version');
 }
 // NEW+ Rating is linear from 900,000 to 975,000 (c-5 + (s-900000)/15000); PARADISE LOST keeps the old c-3.00 at 925,000.
 assert.ok(Math.abs(r('rating(14,925000,24527)')-(14-5+25000/15000))<1e-9,'NEW+ 925k');
 assert.ok(Math.abs(r('rating(14,950000,24527)')-(14-5+50000/15000))<1e-9,'NEW+ 950k');
 assert.ok(Math.abs(r('rating(15,960000,24527)')-14)<1e-9,'NEW+ 960k on 15.0');
 assert.equal(r('rating(14,925000,15500)'),11,'PARADISE LOST 925k stays c-3.00');
}
console.log('Passed: B30/N20/candidate grouping, official priority, inverse score boundaries, trophy full-difficulty requirements, AJ/AJC inclusion, version constant comparison, normalized alias and local pinyin conversion.');
