// scripts/dx-style-explain.mjs: which style differences a diff explains, and which it must not.
import assert from 'node:assert/strict';
import {changedMarkup,changedSelectors,cssRules,explainState,targets} from '../scripts/dx-style-explain.mjs';
import {confirmDifferences,parseArgs,shardJobs} from '../scripts/dx-style-golden.mjs';
import {plan} from '../scripts/dx-style-golden-pages.mjs';

assert.deepEqual([...cssRules('@layer a{.x{color:red;&:hover{color:blue}}}/* .c{} */.y{background:url("a;b}c")}')],[['@layer a | .x','color:red;'],['@layer a | .x | &:hover','color:blue'],['.y','background:url("a;b}c")']]);
assert.deepEqual(changedSelectors('.a{color:red}.b,.c{top:0}','.a{color:red}.b,.c{top:1px}.d{left:0}'),['.b','.c','.d']);
assert.deepEqual(changedSelectors('@media (min-width:1px){.a{color:red}}','@media (min-width:2px){.a{color:red}}'),['.a'],'a changed condition');
assert.deepEqual(changedSelectors(['.a{color:red;top:0}','.b{left:0}'],['','.b{left:0}.a{top:0;color:red}']),[],'a rule that moved to another file explains nothing');
assert.deepEqual(changedSelectors('.p{h2{top:0}}','.p{h2{top:1px}}'),['.p h2'],'nested rules');
assert.deepEqual(targets('body:not(#_) .card > .title.is-on:hover::before'),[{own:['.title','.is-on']}]);
assert.deepEqual(targets('#dialog :is(.a, .b .c)'),[{own:['.a']},{own:['.c']}]);
assert.deepEqual(targets('button.a:where(.b,:hover)'),[{own:['.a','.b','button']},{own:['.a','button']}]);
assert.deepEqual(targets('.dialoghead > div'),[{own:['div'],within:['.dialoghead']}]);
for(const s of [':root','html body','*','button','html[data-theme="x"]'])assert.deepEqual(targets(s),[],s+' explains nothing');

const el=(cls,tag='div')=>({cls,tag}),snapshot={'#page':el('page'),'#page>div:nth-of-type(1)':el('card'),'#page>div:nth-of-type(1)>b:nth-of-type(1)':el('','b'),'#page>div:nth-of-type(2)':el('other')};
const changed=(key,...props)=>({key,kind:'changed',changes:props.map(prop=>({prop,before:'0',after:'1'}))});
const CARD='#page>div:nth-of-type(1)',TEXT=CARD+'>b:nth-of-type(1)',OTHER='#page>div:nth-of-type(2)';
const left=(diffs,styles=[],markup=[])=>explainState(snapshot,snapshot,diffs,{styles:styles.flatMap(targets),markup:new Set(markup)}).map(d=>d.key);
assert.deepEqual(left([changed(CARD,'color'),changed(TEXT,'color'),changed(CARD+'::before','color')],['.card']),[],'the target, what inherits from it, and its pseudo-elements');
assert.deepEqual(left([changed(CARD,'color')],['.card.is-on']),[CARD],'every class of the selector is needed');
assert.deepEqual(left([changed(CARD,'color'),changed(OTHER,'color')],['.card']),[OTHER],'a side effect next to an expected change is still reported');
assert.deepEqual(left([changed(OTHER,'color')],['.card div']),[OTHER],'a bare tag counts only inside its named ancestor');
assert.deepEqual(left([changed(CARD,'color'),changed(OTHER,'box','height')],['.card']),[],'moved by an explained change');
assert.deepEqual(left([changed(OTHER,'box','height')],['.card']),[OTHER],'moved without any explained change');
const margins=(top,bottom,...more)=>({key:OTHER,kind:'changed',changes:[{prop:'margin-top',before:'10px',after:top},{prop:'margin-bottom',before:'10.02px',after:bottom},...more]}),box={prop:'box',before:'0,10,5,5',after:'0,12,5,1'};
assert.deepEqual(left([changed(CARD,'color'),margins('12px','12.01px',box)],['.card']),[],'a centred dialog that became shorter');
assert.deepEqual(left([changed(CARD,'color'),margins('12px','10px',box)],['.card']),[OTHER],'a margin that changed on one side');
assert.deepEqual(left([changed(CARD,'color'),margins('12px','12px')],['.card']),[OTHER],'margins without a move');
assert.deepEqual(left([changed(CARD,'color'),changed(OTHER,'color')],[':root','body']),[CARD,OTHER],'global rules need a person');
assert.deepEqual(left([{key:CARD,kind:'added'},changed(TEXT,'color')],[],['.card']),[],'new markup and its content');
assert.deepEqual(left([changed(CARD,'color')],[],['.card']),[CARD],'a name in a script does not explain a style change');
assert.deepEqual(left([{key:OTHER,kind:'removed'}],[],['.card']),[OTHER]);

assert.deepEqual(left([changed(CARD,'color')],changedSelectors(['.card{color:red}','.card{color:blue}'],['','.card{color:blue}.card{color:red}'])),[CARD],'a moved rule that now wins is reported');
assert.deepEqual([...changedMarkup('<b class="card old" id="x">card.title</b>','<b class="card new" id="x">title.other</b>;el.classList.add("on")')].sort(),['.new','.old','.on'],'names in markup, not every word');

// Shards cover the plan exactly once and are about equal.
const jobs=plan({full:true}),size=list=>list.reduce((n,j)=>n+j.states.length,0),parts=[1,2,3].map(k=>shardJobs(jobs,k,3));
assert.deepEqual(new Set(parts.flat()),new Set(jobs));
assert.equal(size(parts.flat()),size(jobs));
assert.ok(Math.max(...parts.map(size))-Math.min(...parts.map(size))<=12);
assert.deepEqual(shardJobs(jobs,1,1),jobs);
assert.deepEqual(parseArgs(['--shard','2/3','--explain']).shard,[2,3]);
assert.throws(()=>parseArgs(['--shard','4/3']),/--shard/);
// A second capture tells noise from a difference: gone means noise, anything else stays.
const states='abcdefgh'.split('').map(id=>({id})),job={theme:{id:'t'},viewport:{id:'v'},states},noise=changed(OTHER,'margin-left');
const state=(id,...diffs)=>({id:'t/v/'+id,total:diffs.length,diffs,unexplained:[...diffs],pixels:null});
const confirm=async(names,first,second,unreached=[])=>{const asked=[],r=await confirmDifferences({identical:false,unreached:[],diffs:first},[job],names,async jobs=>{asked.push(...jobs.map(j=>j.states.map(s=>s.id).join('')));return {diffs:second,unreached};});return {...r,asked};};
let r=await confirm({},[state('a',changed(CARD,'color'),noise),state('b',noise)],[state('a',changed(CARD,'color'))]);
assert.deepEqual([r.unexplained,r.unconfirmed.map(c=>c.id),r.asked],[1,['t/v/a','t/v/b'],['abcdefg']],'the whole page load is repeated');
r=await confirm(null,[state('b',noise)],[]);assert.deepEqual([r.identical,r.styleDiffs],[true,0]);
r=await confirm(null,[state('a',changed(CARD,'color'),noise)],[state('a',changed(CARD,'color'))]);assert.deepEqual([r.identical,r.styleDiffs,r.diffs[0].total],[false,1,2],'strict mode keeps the whole state');
for(const names of [{},null]){
 r=await confirm(names,[state('a',changed(CARD,'color','margin-left'))],[state('a',changed(CARD,'color'))]);assert.equal(r.diffs[0].total,1,'mixed with noise the first time');assert.equal(r.unconfirmed.length,0);
 r=await confirm(names,[state('a',noise)],[],[{id:'t/v/a',before:false,after:false}]);assert.equal(r.unconfirmed.length,0,'not compared again');
}
const many={identical:false,unreached:[],diffs:Array.from({length:11},(_,i)=>state('s'+i,noise))};
assert.equal(await confirmDifferences(many,[job],null,()=>assert.fail('not noise')),many);
console.log('PASS style-explain: expected changes, side effects, global rules, confirmation, and sharding.');
