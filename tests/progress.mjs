import {pageScripts} from './frontend-vm.mjs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
const source=await readFile(new URL('../src/app.js',import.meta.url),'utf8');
const c=vm.createContext({localStorage:{getItem:()=>null},console,setTimeout,clearTimeout,document:{querySelector:()=>null,querySelectorAll:()=>[]}});
const domain=await readFile(new URL('../src/domain.js',import.meta.url),'utf8');
vm.runInContext(domain+'\n'+pageScripts(['app.js']),c);
const run=code=>vm.runInContext(code,c);
const fixtures=[
 {score:1010000,full_combo:'alljusticecritical'},
 {score:1009000,full_combo:'alljustice'},
 {score:1007500,full_combo:'fullcombo'},
 {score:1005000,full_combo:null},
 {score:1000000,full_combo:null},
 {score:999999,full_combo:null},
 {score:null,full_combo:null,played:false},
 {score:null,full_combo:null,rank:'sp'},
].map((r,i)=>({...r,id:i,played:r.played!==false,level:i%2?'15':'14',level_index:i%2?3:2,version:i%2?13000:10000,genre:'原创',maxOp:85,op:r.played===false?0:r.score===null?null:80}));
c.fixture=fixtures;
let s=run('calculateProgress(fixture)');
assert.equal(s.n,8);assert.equal(s.ajc,1);assert.equal(s.ac,2);assert.equal(s.cc,3);assert.equal(s.rankFill,7);assert.equal(s.missing,true);
assert.equal(s.counts.sssp,2);assert.equal(s.counts.sss,1);assert.equal(s.counts.ssp,1);assert.equal(s.counts.ss,1);
assert.equal(s.rankFinish,'');assert.equal(s.comboFinish,'');
const html=run('progressPlates(calculateProgress(fixture))');
assert.match(html,/data-gauge="combo"/);assert.match(html,/data-filled="37.5000"/);assert.match(html,/data-filled="87.5000"/);
assert.match(html,/class="champagne prismatic"/);assert.match(html,/class="rainbow prismatic"/);
assert.ok(html.indexOf('AJC')<html.indexOf('仅 AJ'));assert.ok(html.indexOf('仅 AJ')<html.indexOf('仅 FC'));
const rankHtml=html.split('data-gauge="rank"')[1];assert.equal((rankHtml.match(/<i class=/g)||[]).length,5,'S+ and S share bronze styling; each nonempty qualifying rank gets its own segment');
assert.equal(run('calculateProgress([]).rankFinish'),'');assert.equal(run('calculateProgress([]).comboFinish'),'');
assert.equal(run('calculateProgress(fixture.slice(0,1)).comboFinish'),'rainbow');
assert.equal(run('calculateProgress(fixture.slice(0,2)).comboFinish'),'champagne');
assert.equal(run('calculateProgress(fixture.slice(0,3)).comboFinish'),'gold');
assert.equal(run('calculateProgress(fixture.slice(0,1)).rankFinish'),'rainbow');
assert.equal(run('calculateProgress(fixture.slice(0,3)).rankFinish'),'champagne');
assert.equal(run('calculateProgress(fixture.slice(0,4)).rankFinish'),'gold');
assert.equal(run('calculateProgress(fixture.slice(0,5)).rankFinish'),'silver');
assert.equal(run('calculateProgress(fixture.slice(0,6)).rankFinish'),'bronze');
assert.equal(html.replace(/<[^>]*>/g,'' ).includes('%'),false,'Auxiliary rails must never display percentages');
const onlyS=JSON.parse(JSON.stringify(fixtures[5]));onlyS.score=975000;c.onlyS=onlyS;assert.match(run('rankSegments(calculateProgress([onlyS]))'),/bronze bronze-soft/);
c.filter={level:['14','15'],diff:['2','3'],version:[],genre:[],status:'all'};
assert.equal(run('fixture.filter(r=>matchesCategory(r,filter)).length'),8);
c.filter.status='played';assert.equal(run('fixture.filter(r=>matchesCategory(r,filter)).length'),7);
c.filter.status='unplayed';assert.equal(run('fixture.filter(r=>matchesCategory(r,filter)).length'),1);
c.filter.status='all';c.filter.version=['13000'];assert.equal(run('fixture.filter(r=>matchesCategory(r,filter)).length'),4);
c.filter.diff=['2'];assert.equal(run('fixture.filter(r=>matchesCategory(r,filter)).length'),0,'Difficulty and version must intersect');
c.filter.version=[];c.filter.level=['14'];assert.equal(run('fixture.filter(r=>matchesCategory(r,filter)).length'),4);
assert.equal(run('power(14,1010000,"alljusticecritical")'),85);assert.equal(run('power(14,1009000,"alljustice")'),83.25);
console.log('Passed: multi-select union, cross-filter intersection, all/played/unplayed, category versions, non-overlapping combo segments, S cutoff, zero/partial gauges, each full-gauge tier, OP boundary.');

// Personal OP must not double-count MASTER and ULTIMA of one song.
c.personalRows=[
 {id:1,level_index:3,op:83,maxOp:85},
 {id:1,level_index:4,op:80,maxOp:90},
 {id:2,level_index:3,op:0,maxOp:80},
 {id:3,level_index:3,op:70,maxOp:80},
 {id:3,level_index:4,op:90,maxOp:95},
 {id:1,level_index:2,op:100,maxOp:100}
];
let personal=run('calculateOP(personalRows,true)');
assert.equal(personal.op,190,'Actual OP takes each song maximum, not a chart sum');
assert.equal(personal.max,275,'Theoretical OP maximum is independent of which chart currently wins');
assert.equal(personal.opSongs,3);
assert.equal(personal.pct,190/275*100);
assert.equal(run('calculateOP(personalRows,false).op'),423,'Filtered chart OP retains every selected chart');
assert.equal(run('calculateOP([],true).pct'),0);
c.personalRows.push({id:2,level_index:4,op:null,maxOp:85});
assert.equal(run('calculateOP(personalRows,true).missing'),true);
assert.equal(run('calculateOP(personalRows,true).op'),190);
assert.equal(run('calculateOP(personalRows,true).max'),280);
assert.equal(run('isPersonalScope(defaultCategory())'),true);
assert.equal(run('isPersonalScope({...defaultCategory(),diff:[]})'),true);
assert.equal(run('isPersonalScope({...defaultCategory(),level:["14"]})'),false);
assert.equal(run('isPersonalScope({...defaultCategory(),status:"played"})'),false);
assert.equal(run('versionLabel({version:10000})'),'ORIGIN');
for(const [value,tier] of [[0,'green'],[3.99,'green'],[4,'orange'],[6.99,'orange'],[7,'red'],[9.99,'red'],[10,'purple'],[11.99,'purple'],[12,'bronze'],[13.24,'bronze'],[13.25,'silver'],[14.49,'silver'],[14.5,'gold'],[15.24,'gold'],[15.25,'platinum'],[15.99,'platinum'],[16,'rainbow'],[16.99,'rainbow'],[17,'extreme'],[17.85,'extreme']])assert.equal(run(`ratingTier(${value}).id`),tier,`Rating ${value}`);
for(const [score,tone]of [[1009000,'sssp'],[1008999,'sss'],[1007500,'sss'],[1007499,'ssp'],[1005000,'ssp'],[1004999,'ss'],[1000000,'ss'],[999999,'normal'],[975000,'normal'],[0,'normal']])assert.equal(run(`scoreTone({score:${score}})`),'score-'+tone);
const completed=run('progressPlates(calculateProgress(fixture.slice(0,3)))');
assert.match(completed,/achievement-banner banner-gold/);assert.match(completed,/ALL FC/);
assert.ok(!completed.includes('rail-title'),'There are no visible COMBO or RANK labels to the left');
assert.ok(completed.indexOf('rail-legend')<completed.indexOf('rail-track'),'Marks and counts precede the track');
console.log('Passed: per-song personal OP, independent maxima, unknown and unplayed OP, default all-difficulty scope, Rating colour boundaries, score colour boundaries and full achievement banners.');
