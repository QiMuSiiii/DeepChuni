import {pageScripts} from './frontend-vm.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read=f=>fs.readFileSync('src/'+f,'utf8'),app=read('app.js');
const make=cached=>{
 const fields={},groups={diff:[],level:[],version:[],genre:[],fc222:[],fch222:[]}; // v222 added combo / chain lamp filter groups
 for(const id of ['rankFilter','comboFilter','searchInput','minScore','maxScore','minOp','maxOp','minConstant','maxConstant'])fields['#'+id]={value:id==='rankFilter'?'0':''};
 fields['[name="playStatus"]:checked']={value:'all'};
 const ctx=vm.createContext({console,localStorage:{getItem:()=>null},setTimeout,clearTimeout,document:{querySelector:s=>fields[s]||null,querySelectorAll:s=>{const m=s.match(/^\[data-group="(\w+)"\]:checked$/);return m?groups[m[1]].map(value=>({value})):[];},addEventListener(){}}});
 vm.runInContext(read('vendor/pinyin-pro-3.27.0.js')+'\n'+read('domain.js')+'\n'+(cached?read('performance-domain104.js')+'\n'+read('creator-search103.js')+'\n'+read('search104.js'):'')+'\n'+pageScripts(['app.js'])+'\n'+read('features.js')+'\n'+read('refactor-domain.js')+'\n'+read('refactor.js').replace('\ninit();',''),ctx);
 return {ctx,fields,groups,run:s=>vm.runInContext(s,ctx)};
};
const live=make(true),pure=make(false);
const fixture=Array.from({length:60},(_,id)=>Array.from({length:5},(_,difficulty)=>({id:id+1,title:'Fixture '+id,artist:'Test',level_index:difficulty,level:String(10+difficulty),constant:10+difficulty,maxOp:55+difficulty*5,op:((id*7+difficulty*11)%76),score:id%9===0?null:990000+(id*199+difficulty*700)%20001,full_combo:['fullcombo','alljustice','alljusticecritical',null][(id+difficulty)%4],opLocked:id===59,version:24000}))).flat();
for(const c of [live,pure]){c.ctx.fixture=fixture;c.run('rows=fixture.map(r=>({...r,played:r.score!==null,op:r.score===null?0:Math.min(r.op,r.maxOp)}));');}
const serialize=(c,s)=>JSON.parse(c.run('JSON.stringify('+s+')'));
let equivalenceChecks=0;
for(const mode of ['player','total'])for(const level of [[],['11'],['13'],['14']]){
 for(const c of [live,pure]){c.groups.level=level;c.run(`opAggregation=${JSON.stringify(mode)}`);}
 for(const expression of ['calculateProgress(filteredProgressRows(),opAggregation===\'player\')','opScopeBreakdown(calculateProgress(filteredProgressRows(),opAggregation===\'player\'),rows,filteredProgressCharts())']){
  assert.deepEqual(serialize(live,expression),serialize(pure,expression),mode+' '+level+' '+expression);equivalenceChecks++;
 }
}
live.run('var progressCalls104=0,originalProgress104=playerOPProgressRows;playerOPProgressRows=function(...args){progressCalls104++;return originalProgress104(...args);};opDerivedCache104.delete(rows);var one104=getRowsDerived104(rows),two104=getRowsDerived104(rows);');
assert.equal(live.run('one104===two104'),true);assert.equal(live.run('progressCalls104'),1);
live.run('var originalCalculate104=calculateOP,opCalls104=0;calculateOP=function(...args){opCalls104++;return originalCalculate104(...args);};one104.fullOP;two104.fullOP;');
assert.equal(live.run('opCalls104'),1,'lazy full OP is calculated once');
live.run('rows=rows.map(r=>({...r,op:0}));var fresh104=getRowsDerived104(rows);');assert.equal(live.run('fresh104.fullOP.op'),0);assert.notEqual(live.run('fresh104===one104'),true);
live.run('var mutable104=rows.map(r=>({...r}));getRowsDerived104(mutable104);mutable104[0].op=1;var mutableResult104=getRowsDerived104(mutable104);');assert.equal(live.run('mutableResult104.progressRows.some(r=>r.id===1&&r.op===1)'),true,'arbitrary mutable caller arrays are not retained');

live.run(`var pinyinCalls104=0,pinyinOriginal104=pinyinPro.pinyin;pinyinPro.pinyin=function(...args){pinyinCalls104++;return pinyinOriginal104(...args);};
 var searchFixture104={id:987001,level_index:3,title:'水牛',artist:'sasakure.UK',note_designer:'じゃこレモン',aliases:['算神']};aliasIndex.set(987001,['老头']);pinyinData[987001]=['shuiniu'];searchIndex.clear();`);
for(const query of ['水牛','老头','算神','shuiniu','suanshen','sskr','谱师:柠檬','曲师:sskr'])assert.equal(live.run(`searchMatch(searchFixture104,${JSON.stringify(query)})`),true,query);
assert.equal(live.run("searchMatch(searchFixture104,'谱师:sskr')"),false);assert.equal(live.run("searchMatch(searchFixture104,'曲师:柠檬')"),false);
live.run('var warmCalls104=pinyinCalls104;');for(let i=0;i<20;i++)live.run("searchMatch(searchFixture104,'suanshen');searchMatch(searchFixture104,'谱师:柠檬');");assert.equal(live.run('pinyinCalls104===warmCalls104'),true,'warm search must not romanize repeatedly');
live.run("romanMusicText104('English credit');romanMusicText104('カタカナ');");assert.equal(live.run('pinyinCalls104===warmCalls104'),true,'non-Han text skips pinyin');
live.run("searchFixture104.note_designer='ぴちネコ';aliasIndex.set(987001,['铁锭']);");assert.equal(live.run("searchMatch(searchFixture104,'谱师:桃子猫')"),true);assert.equal(live.run("searchMatch(searchFixture104,'谱师:柠檬')"),false);assert.equal(live.run("searchMatch(searchFixture104,'铁锭')"),true);assert.equal(live.run("searchMatch(searchFixture104,'老头')"),false);
assert.equal(live.run("prepareMusicQuery104('谱师:桃子猫')===prepareMusicQuery104('谱师:桃子猫')"),true);
fs.mkdirSync('.work/validation/v104',{recursive:true});fs.writeFileSync('.work/validation/v104/cache-search.json',JSON.stringify({status:'PASS',fixtureOnly:true,equivalenceChecks,checks:['cached and pure OP/progress/fullGap equivalence in eight scopes','one representative index and lazy full OP per snapshot','new snapshot invalidation','caller-owned mutable arrays remain live','prepared query identity','warm pinyin reuse','non-Han pinyin bypass','alias/credit replacement invalidation','difficulty and creator role isolation']},null,2)+'\n');
console.log('PASS performance104: scoped OP equivalence, snapshot invalidation, bounded search indexes and warm pinyin reuse.');
