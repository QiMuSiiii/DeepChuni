import {frontendSupport67} from './frontend-support67.mjs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
const files=await Promise.all(['domain.js','app.js','features.js','refactor-domain.js','trophies109.js','refactor.js'].map(f=>readFile('src/'+f,'utf8')));
// Minimal element for code paths that build nodes (v197 onboarding, v198 popovers); the test reads innerHTML only.
function fakeElement(){const el={innerHTML:'',textContent:'',dataset:{},style:{},hidden:false,classList:{add(){},remove(){},toggle(){},contains:()=>false},setAttribute(){},getAttribute:()=>null,removeAttribute(){},appendChild:x=>x,append(){},prepend(){},remove(){},insertAdjacentHTML(){},insertAdjacentElement(){},querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){},closest:()=>null};return el;}
const fields=Object.fromEntries(['profilePage','editProfile','editAvatar','homeSync','playerRating','playerRatingTier','achievementConsole','overview'].map(id=>['#'+id,Object.assign(fakeElement(),{innerHTML:'',dataset:{}})]));
const c=vm.createContext({console,setTimeout,clearTimeout,localStorage:{getItem:k=>k==='chuni-op-mode'?'"net"':null},document:{querySelector:s=>fields[s]||null,querySelectorAll:()=>[],addEventListener:()=>{},createElement:fakeElement}});
vm.runInContext(frontendSupport67+'\n'+files[0]+'\n'+files[1].slice(0,files[1].indexOf("$('#bindBtn').onclick="))+'\n'+files.slice(2).join('\n').replace('\ninit();',''),c);
const run=s=>vm.runInContext(s,c);
assert.equal(run('opAggregation'),'player','legacy mode normalizes to the unified player mode');
run(`rows=[
 {id:1,title:'Alpha',level_index:3,score:1007503,constant:13,op:power(13,1007503,null),maxOp:80,played:true},
 {id:1,title:'Alpha',level_index:4,score:1007504,constant:13,op:power(13,1007504,null),maxOp:80,played:true},
 {id:1,title:'Alpha',level_index:2,score:1010000,constant:16,op:999,maxOp:1000,played:true},
 {id:2,title:'Beta',level_index:3,score:1009000,constant:14,op:power(14,1009000,'alljustice'),maxOp:85,played:true},
 {id:2,title:'Beta',level_index:4,score:1000000,constant:15,op:power(15,1000000,null),maxOp:90,played:true},
 {id:3,title:'Only EXP',level_index:2,op:999,maxOp:1000,played:true},
 {id:4,title:'Locked',level_index:4,op:999,maxOp:1000,opLocked:true},
 {id:5,title:'Retired',level_index:3,op:999,maxOp:1000,unmatched:true}
];charts=rows;stats=calculateOP(rows,true);audit=opAuditEntries(rows)`);
assert.equal(run('stats.opSongs'),3);
assert.equal(run('stats.op'),2081.25);
assert.equal(run('stats.max'),2090);
assert.equal(run('audit.filter(r=>r.selectedOP&&r.level_index<3).length'),2);
assert.equal(run('audit[0].selectedOP'),false);assert.equal(run('audit[1].selectedOP'),false);
assert.equal(run('audit[3].selectedOP'),true);assert.equal(run('audit[4].selectedMax'),true);
assert.equal(run('sumOP(audit.filter(r=>r.selectedOP).map(r=>r.op))'),run('stats.op'));
assert.equal(run('sumOP(audit.filter(r=>r.selectedMax).map(r=>r.maxOp))'),run('stats.max'));
run(`siteUser={id:'fixture'};current={key:'fixture',sourceId:'fixture',time:0,player:{name:'Fixture',rating:16,rating_possession:'normal',over_power:1234.56,over_power_progress:99.99},scores:[],meta:{provider:'Fixture',readAt:'2026-01-01T00:00:00Z'}};opAggregation='total';profileScopedMetrics=()=>({op:calculateOP(allPlayerOPRows(),true),rating:{value:16,oldCount:30,newCount:20}});renderHome()`);
let primary=fields['#profilePage'].innerHTML.match(/class="compact-op">([\s\S]*?)<\/div>/)[1];
assert.match(primary,/2081\.25 \/ 2090\.00/);assert.match(primary.replace(/<[^>]+>/g,''),/玩家 OP\??：/); // v198 puts a help button between label and colon
assert.doesNotMatch(primary,/1234\.56/,'profile computes from scores, not source counter');
assert.doesNotMatch(fields['#profilePage'].innerHTML,/op-reconcile|OP 对账/,'profile audit removed');
run(`
 const reportedOP=calculateOP([{id:1,level_index:3,op:115051.06,maxOp:117487}],true);
 profileScopedMetrics=()=>({op:reportedOP,rating:{value:16,oldCount:30,newCount:20}});
 renderHome();
 renderOverview({...reportedOP,n:1,played:1});
`);
assert.match(fields['#profilePage'].innerHTML,/115051\.06 \/ 117487\.00/);
assert.match(fields['#profilePage'].innerHTML,/<strong>97\.92<small>%<\/small><\/strong>/);
assert.match(fields['#overview'].innerHTML,/<strong\b[^>]*>97\.92<span>%<\/span><\/strong>/);
const page=await readFile('src/page.html','utf8');
assert.doesNotMatch(page,/name="opAggregation" value="net"/);
console.log('Passed: all-difficulty winners, independent theoretical maximum, homepage independent of filters, and matching OP percentage on the homepage and score overview.');
