// scripts/dx-style-explain.mjs: which style differences a diff explains, and which it must not.
import assert from 'node:assert/strict';
import {changedSelectors,cssRules,explainState,targets} from '../scripts/dx-style-explain.mjs';
import {parseArgs,shardJobs} from '../scripts/dx-style-golden.mjs';
import {plan} from '../scripts/dx-style-golden-pages.mjs';

assert.deepEqual([...cssRules('@layer a{.x{color:red;&:hover{color:blue}}}/* .c{} */.y{background:url("a;b}c")}')],[['@layer a | .x','color:red;'],['@layer a | .x | &:hover','color:blue'],['.y','background:url("a;b}c")']]);
assert.deepEqual(changedSelectors('.a{color:red}.b,.c{top:0}','.a{color:red}.b,.c{top:1px}.d{left:0}'),['.b','.c','.d']);
assert.deepEqual(changedSelectors('@media (min-width:1px){.a{color:red}}','@media (min-width:2px){.a{color:red}}'),['.a'],'a changed condition');
assert.deepEqual(changedSelectors('.p{h2{top:0}}','.p{h2{top:1px}}'),['.p h2'],'nested rules');
assert.deepEqual(targets('body:not(#_) .card > .title.is-on:hover::before'),[{own:['.title','.is-on']}]);
assert.deepEqual(targets('#dialog :is(.a, .b .c)'),[{own:['.a','.c']}]);
assert.deepEqual(targets('.dialoghead > div'),[{own:['div'],within:['.dialoghead']}]);
for(const s of [':root','html body','*','button','html[data-theme="x"]'])assert.deepEqual(targets(s),[],s+' explains nothing');

const el=(cls,tag='div')=>({cls,tag}),snapshot={'#page':el('page'),'#page>div:nth-of-type(1)':el('card'),'#page>div:nth-of-type(1)>b:nth-of-type(1)':el('','b'),'#page>div:nth-of-type(2)':el('other')};
const changed=(key,...props)=>({key,kind:'changed',changes:props.map(prop=>({prop,before:'0',after:'1'}))});
const CARD='#page>div:nth-of-type(1)',TEXT=CARD+'>b:nth-of-type(1)',OTHER='#page>div:nth-of-type(2)';
const left=(diffs,styles=[],markup=[])=>explainState(snapshot,snapshot,diffs,{styles:styles.flatMap(targets),markup:new Set(markup)}).map(d=>d.key);
assert.deepEqual(left([changed(CARD,'color'),changed(TEXT,'color'),changed(CARD+'::before','color')],['.card']),[],'the target, what inherits from it, and its pseudo-elements');
assert.deepEqual(left([changed(CARD,'color'),changed(OTHER,'color')],['.card']),[OTHER],'a side effect next to an expected change is still reported');
assert.deepEqual(left([changed(OTHER,'color')],['.card div']),[OTHER],'a bare tag counts only inside its named ancestor');
assert.deepEqual(left([changed(CARD,'color'),changed(OTHER,'box','height')],['.card']),[],'moved by an explained change');
assert.deepEqual(left([changed(OTHER,'box','height')],['.card']),[OTHER],'moved without any explained change');
assert.deepEqual(left([changed(CARD,'color'),changed(OTHER,'color')],[':root','body']),[CARD,OTHER],'global rules need a person');
assert.deepEqual(left([{key:CARD,kind:'added'},changed(TEXT,'color')],[],['.card']),[],'new markup and its content');
assert.deepEqual(left([changed(CARD,'color')],[],['.card']),[CARD],'a name in a script does not explain a style change');
assert.deepEqual(left([{key:OTHER,kind:'removed'}],[],['.card']),[OTHER]);

// Shards cover the plan exactly once and are about equal.
const jobs=plan({full:true}),size=list=>list.reduce((n,j)=>n+j.states.length,0),parts=[1,2,3].map(k=>shardJobs(jobs,k,3));
assert.deepEqual(new Set(parts.flat()),new Set(jobs));
assert.equal(size(parts.flat()),size(jobs));
assert.ok(Math.max(...parts.map(size))-Math.min(...parts.map(size))<=12);
assert.deepEqual(shardJobs(jobs,1,1),jobs);
assert.deepEqual(parseArgs(['--shard','2/3','--explain']).shard,[2,3]);
assert.throws(()=>parseArgs(['--shard','4/3']),/--shard/);
console.log('PASS style-explain: expected changes, side effects, global rules, and sharding.');
