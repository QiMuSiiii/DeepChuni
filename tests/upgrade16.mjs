import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import worker from '../worker/index.js';
const response=await worker.fetch(new Request('https://fixture.test/api/community/chunirec'),{});
assert.equal(response.status,200);const data=await response.json();assert.equal(data.meta.version,25000);
assert.equal(data.charts.length,6595);assert.deepEqual([0,1,2,3,4,5].map(d=>data.charts.filter(r=>r.difficulty===d).length),[1606,1606,1606,1606,103,68]);
for(const r of data.charts){assert.match(r.id,/^[a-f0-9]{16}$/);for(const count of Object.values(r.counts))assert.ok(count>=0&&count<=r.players);assert.ok(r.counts.max<=r.counts.sssp&&r.counts.sssp<=r.counts.sss&&r.counts.sss<=r.counts.ssp&&r.counts.ssp<=r.counts.ss&&r.counts.ss<=r.counts.s);assert.ok(r.counts.aj<=r.counts.fc);}
const b=data.charts.find(r=>r.title==='B.B.K.K.B.K.K.'&&r.difficulty===3);assert.equal(b.players,19525);assert.deepEqual(b.counts,{max:913,sssp:6425,sss:8928,ssp:11223,ss:14407,s:18532,aj:5593,fc:8586});
const source=await(await worker.fetch(new Request('https://fixture.test/app.js'),{})).text();assert.doesNotThrow(()=>new Function(source),'The composed browser application must parse before publication');
const files={};for(const n of ['app','domain','features','refactor-domain','community','refactor'])files[n]=await readFile('src/'+n+'.js','utf8');
const fields=new Map([['#trophyProgress',{innerHTML:''}],['#guestDemoTools',{hidden:false,innerHTML:''}],['#guestDemoPreset',{}]]);
const context=vm.createContext({console,setTimeout,clearTimeout,localStorage:{getItem:()=>null},document:{querySelector:s=>fields.get(s)||null,querySelectorAll:()=>[],addEventListener:()=>{}}});
vm.runInContext(files.domain+'\n'+files.app.slice(0,files.app.indexOf("$('#bindBtn').onclick="))+'\n'+files.features+'\n'+files['refactor-domain']+'\n'+files.community+'\n'+files.refactor.replace('\ninit();',''),context);const run=s=>vm.runInContext(s,context);
context.publicRows=data.charts;context.zero={players:0,counts:{s:0}};assert.equal(run('chunirecRate(zero,"s")'),null);
context.actual=b;assert.equal(run('chunirecRate(actual,"max")'),913/19525*100);
assert.ok(run('chunirecFilter(publicRows,{difficulty:"3",search:"B.B.K.K.B.K.K."}).every(r=>r.difficulty===3&&r.title.includes("B.B.K.K.B.K.K."))'));
assert.equal(run('chunirecFilter(publicRows,{difficulty:"all"}).length'),6595);
const csv=run('chunirecCSV(chunirecFilter(publicRows,{difficulty:"3",search:"B.B.K.K.B.K.K."}))');assert.equal(csv.split('\r\n').length,1+run('chunirecFilter(publicRows,{difficulty:"3",search:"B.B.K.K.B.K.K."}).length'));assert.match(csv,/MAX人数/);assert.match(csv,/913/);
context.injected=[{...b,title:'=1+1'}];assert.match(run('chunirecCSV(injected)'),/'=1\+1/);
run('renderTitleSongs=()=>{};trophyVersionName="Fixture";trophyData=[{id:1,name:"Legend of Fixture",art:"trophy-1",required:[{songs:[{id:1}],difficulties:[0,3],rank:"sss"}]}];rows=[{id:1,level_index:3,score:1007500},{id:1,level_index:0,score:975000}];renderTrophies()');
assert.match(fields.get('#trophyProgress').innerHTML,/title-confirmed/);assert.match(fields.get('#trophyProgress').innerHTML,/trophy-sticker/);assert.match(fields.get('#trophyProgress').innerHTML,/尚未点亮/);
run('rows[1].score=1007500;renderTrophies()');assert.match(fields.get('#trophyProgress').innerHTML,/title-achieved/);assert.match(fields.get('#trophyProgress').innerHTML,/已点亮/);
run('siteUser=null;current={key:"demo-regular",demoId:"regular"};renderDemoControls()');assert.equal(fields.get('#guestDemoTools').hidden,false);assert.equal((fields.get('#guestDemoTools').innerHTML.match(/<option/g)||[]).length,8);
run('siteUser={id:"member"};renderDemoControls()');assert.equal(fields.get('#guestDemoTools').hidden,true);assert.equal(run('hasRecentView({key:"cloud-a",meta:{recentsStatus:"unavailable"},recents:[]})'),false);assert.equal(run('hasRecentView({key:"cloud-a",meta:{recentsStatus:"empty"},recents:[]})'),true);
assert.equal(run('hasRecentView({key:"demo-regular"})'),true);assert.equal(run('AVATARS.some(a=>a.id==="avatar-blue-whale")'),false);assert.equal(run('AVATARS.some(a=>a.id==="avatar-starlight")'),false);
const manifest=JSON.parse(await readFile('src/theme-assets.json','utf8')),trophies=JSON.parse(await readFile('src/profile-trophies.json','utf8')).trophies;assert.equal(trophies.length,57);for(const t of trophies){assert.ok(manifest[t.art]);const r=await worker.fetch(new Request('https://fixture.test/theme/'+t.art),{});assert.equal(r.status,200);}
for(const id of ['avatar-blue-whale-reference'])assert.equal((await worker.fetch(new Request('https://fixture.test/theme/'+id),{})).status,200);
console.log('Passed: 6,595 real chart statistics across all six difficulties, cumulative counts/rates, zero samples, search/CSV, 57 bundled title images and full-condition illumination, ten guest demos/member isolation, usable recent records only, and new Avatar assets.');
