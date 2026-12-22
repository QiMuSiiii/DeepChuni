import {pageScripts} from './frontend-vm.mjs';
import assert from 'node:assert/strict';import fs from 'node:fs/promises';import vm from 'node:vm';import worker from '../worker/index.js';
const read=f=>fs.readFile('src/'+f,'utf8'),app=await read('app.js'),context=vm.createContext({console,setTimeout,clearTimeout,localStorage:{getItem:()=>null},document:{querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}}});
const source=[await read('vendor/pinyin-pro-3.27.0.js'),await read('domain.js'),pageScripts(['app.js']),(await read('features.js')).replace(/\ninit\(\);\s*$/,''),await read('refactor-domain.js'),await read('insights-domain.js'),'const CHUNIREC_SONG_IDS91='+await read('chunirec-search91.json')+';',await read('community.js')].join('\n');vm.runInContext(source,context);const run=s=>vm.runInContext(s,context);
const items=[{id:3,title:'C',constant:null,singleGain:null,gain:null,score:null,targetScore:null},{id:2,title:'B',constant:15,singleGain:.2,gain:.004,score:1000000,targetScore:1009000,opGap:10},{id:1,title:'A',constant:14,singleGain:.01,gain:.0002,score:1008000,targetScore:1009000,opGap:3}];context.items=items;
for(const kind of ['rating','op'])for(const mode of ['gain','constant','score','scoreGap','opGap'])for(const dir of [-1,1]){
 context.kind=kind;context.mode=mode;context.dir=dir;const sorted=Array.from(run('sortAdvice91(items,kind,mode,dir)'));
 assert.equal(sorted.at(-1).id,3,'unknown values stay last in either direction');assert.equal(sorted.length,3);
}assert.deepEqual(items.map(x=>x.id),[3,2,1]);assert.deepEqual(Array.from(run("sortAdvice91(items,'rating','gain',-1).map(r=>r.id)")),[2,1,3]);assert.deepEqual(Array.from(run("sortAdvice91(items,'rating','scoreGap',1).map(r=>r.id)")),[1,2,3]);assert.deepEqual(Array.from(run("sortAdvice91(items,'op','title',1).map(r=>r.id)")),[1,2,3]);
for(const notes of [1,7,960,1000,1237,3594,10000000])for(const target of [0,975000,1001234,1007500,1009000,1010000]){
 context.notes=notes;context.target=target;const plan=run('targetTolerance91(notes,target)');assert.ok(plan.available);assert.equal(plan.targets.filter(x=>x.custom).length,1);assert.equal(plan.targets[0].target,target);assert.equal(new Set(plan.targets.map(x=>x.target)).size,plan.targets.length);
 for(const t of plan.targets)for(const [field,loss] of [['maxJustice',10000],['maxAttack',510000],['maxMiss',1010000]]){
  const n=t[field],score=n=>Math.floor((1010000*notes-loss*n)/notes);assert.ok(n>=0&&n<=notes);assert.ok(score(n)>=t.target);if(n<notes)assert.ok(score(n+1)<t.target,JSON.stringify({notes,target,field,n}));
 }
}
assert.equal(run('targetTolerance91(1000,1009000).targets[0].maxJustice'),100);assert.equal(run('targetTolerance91(1000,1009000).targets[0].maxAttack'),1);assert.equal(run('targetTolerance91(1000,1009000).targets[0].maxMiss'),0);
for(const [n,t] of [[0,1009000],[1.5,1009000],[NaN,1009000],[10000001,1009000],[1000,-1],[1000,1010001],[1000,1009000.5],[1000,NaN]]){context.n=n;context.t=t;assert.equal(run('targetTolerance91(n,t).available'),false);}
context.catalogNative=JSON.parse(await read('catalog-24000.json'));context.snapshot=await(await worker.fetch(new Request('https://test.local/api/community/chunirec'),{})).json();context.aliases=await(await worker.fetch(new Request('https://test.local/api/aliases'),{})).json();context.py=await(await worker.fetch(new Request('https://test.local/api/pinyin'),{})).json();
run('catalog=catalogNative;pinyinData=py;for(const a of aliases.aliases||[])aliasIndex.set(Number(a.id||a.song_id),a.aliases||a.alias||[]);');
const song=context.snapshot.charts.find(r=>r.title==='怒槌');assert.ok(song);context.song=song;
assert.equal(run("chunirecFilter([song],{difficulty:'all',search:'nuchui'}).length"),1);assert.equal(run("chunirecFilter([song],{difficulty:'all',search:'NC'}).length"),1);
run("var music91=CHUNIREC_SONG_IDS91[normalizedAliasText(song.title)][0];aliasIndex.set(music91,['专用别名九一']);resetChunirecSearch91();");
assert.equal(run("chunirecFilter([song],{difficulty:'all',search:'专用别名九一'}).length"),1);assert.equal(run("chunirecFilter([song],{difficulty:'all',search:'zhuanyongbiemingjiuyi'}).length"),1);assert.equal(run("chunirecFilter([song],{difficulty:'all',search:'zybmjy'}).length"),1);
assert.equal(run("chunirecFilter([song],{difficulty:'all',search:'does-not-exist91'}).length"),0);assert.equal(run("chunirecFilter([song],{difficulty:'all',level:'99',search:'nuchui'}).length"),0);
// Public IDs are chunirec hashes, not the numeric IDs of the music library.
run("aliasIndex.set(song.id,['不可串用哈希编号']);resetChunirecSearch91();");assert.equal(run("chunirecSearchMatch91(song,'不可串用哈希编号')"),false);
console.log('PASS tools91: deterministic sorts/null handling, note-loss boundaries for all target grades, invalid inputs, public alias/full-pinyin/initial search and numeric/hash ID separation.');
