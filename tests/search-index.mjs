// The search index shares work between the difficulties of a song and builds up while data is still loading.
// Neither may change which charts a query finds.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { frontend } from './frontend-vm.mjs';

const src = name => fs.readFileSync(new URL('../src/' + name, import.meta.url), 'utf8');
const { context, run } = frontend(['search104.js'], {
  before: 'const aliasIndex=new Map([[1,["怒槌","锤子"]],[2,["空气"]]]);let pinyinData={},aliasVersion173=0;const searchIndex=new Map();'
});
context.fixture = [
  { id: 1, title: '怒槌', artist: '大象乐队', level_index: 2, note_designer: 'Jack' },
  { id: 1, title: '怒槌', artist: '大象乐队', level_index: 3, note_designer: '大黑' },
  { id: 2, title: 'Air', artist: 'sasakure.UK', level_index: 3, note_designer: 'Jack' },
  { id: 3, title: 'Jack the Ripper', artist: '削除', level_index: 3, note_designer: '柠檬' }
];
const find = q => { context.query = q; return run('rankMusicSearch104(fixture,query,{withMeta:true}).map(({item,hit})=>item.id+":"+item.level_index+":"+hit.via).join(" ")'); };

// Song matches hold for every difficulty, designer matches only for their own.
assert.equal(find('锤子'), '1:2:alias 1:3:alias');
assert.equal(find('Jack'), '3:3:title 1:2:designer 2:3:designer');
assert.equal(find('大黑'), '1:3:designer');
assert.equal(find('怒槌 Jack'), '1:2:multi');
assert.equal(find('曲师:sasakure.UK'), '2:3:artist');

// Searching in letters before the pinyin library has arrived finds nothing yet, and everything afterwards.
run(src('creator-search103.js'));
for (const q of ['chuizi', 'cz', 'daxiang', 'dahei', 'ningmeng']) assert.equal(find(q), '', q + ' needs the library');
run(src('vendor/pinyin-pro-3.27.0.js'));
assert.equal(find('chuizi'), '1:2:pinyin 1:3:pinyin');
assert.equal(find('cz'), '1:2:pinyin 1:3:pinyin');
assert.equal(find('daxiang'), '1:2:pinyin 1:3:pinyin');
assert.equal(find('dahei'), '1:3:designer');
assert.equal(find('ningmeng'), '3:3:designer');

// New aliases, pinyin and creator names apply to a query that was just used.
assert.equal(find('kongqi'), '2:3:pinyin');
run('aliasIndex.set(2,["氧气"])');
assert.equal(find('kongqi'), '');
assert.equal(find('yangqi'), '2:3:pinyin');
assert.equal(find('shanchu'), '3:3:artist');
run('pinyinData={3:["jackripper"]}');
assert.equal(find('jackripper'), '3:3:pinyin');
assert.equal(find('新别名'), '');
run('applyCreatorAliasOverrides222({items:{"artist:0":{aliases:["新别名"]}}});aliasVersion173++');
assert.equal(find('新别名'), '2:3:artist');

// Waiting for the index: resolves when every chart is prepared, and at once when nothing is left to do.
context.window = context;
context.many = Array.from({ length: 300 }, (_, i) => ({ id: 100 + i, title: '曲目' + i, artist: '曲师' + i % 7, level_index: 3, note_designer: '谱师' + i % 5 }));
context.performance = performance;
run('rows=many;document.hidden=false;scheduleSearchWarm104(true)');
assert.equal(run('musicWarm104'), null, 'nothing is prepared before a search box is used');
run('searchUsed104=true;scheduleSearchWarm104(true)');
assert.equal(run('musicWarmDone104()'), false);
await run('musicWarmed104()');
assert.equal(run('musicWarmDone104()'), true);
await run('musicWarmed104()');
console.log('PASS search-index: shared song matches, late pinyin library, changed names, waiting for the index.');
