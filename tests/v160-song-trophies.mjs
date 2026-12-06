import assert from 'node:assert/strict';
import fs from 'node:fs';
import {relatedSongTrophies, routineSongAj, versionMasteryTrophy} from '../scripts/rules/relatedSongTrophies160.mjs';

const song = {id:1, title:'A / B'};
for (const difficulty of ['EXPERT','MASTER','ULTIMA']) {
  assert.ok(routineSongAj({n:'A / B',cj:'A / B/' + difficulty + '/ALL JUSTICE達成'}, song));
  assert.ok(routineSongAj({n:'A / B',cj:difficulty + '/ALL JUSTICE 達成'}, song));
}
assert.ok(!routineSongAj({n:song.title,cj:'A / B/JET/EXPERT/ALL JUSTICE達成'}, song));
assert.ok(!routineSongAj({n:song.title,cj:'MASTER/ALL JUSTICE CRITICAL達成'}, song));
assert.ok(!routineSongAj({n:'パカラー',cj:'A / B/JET/EXPERT/ALL JUSTICE達成'}, song));
for (const name of ['Spirit of ORIGIN', 'Tribute of AIR', 'Legend of NEW PLUS']) {
  assert.ok(versionMasteryTrophy({n:name}));
}
assert.ok(!versionMasteryTrophy({n:'パカラー'}));
const items = [
  {id:5,n:'パカラー',r:'gold',cj:'A / B/JET/EXPERT/ALL JUSTICE達成',cz:'两曲 AJ',sids:[1,2]},
  {id:6,n:'Spirit of ORIGIN',r:'image',cj:'CHUNITHMの全ての譜面でRANK Sを達成した証です。',cz:'版本全谱 S',sids:[1]},
  {id:7,n:'Tribute of ORIGIN',r:'image',cj:'CHUNITHMの全ての譜面でRANK SSSを達成した証です。',cz:'版本全谱 SSS',sids:[1]},
  {id:8,n:'Legend of ORIGIN',r:'image',cj:'CHUNITHMの全ての譜面でALL JUSTICEを達成した証です。',cz:'版本全谱 AJ',sids:[1]}
];
const get = relatedSongTrophies(items, new Map([[1,song],[2,{id:2,title:'JET'}]]));
const list = get(song, {titles:[['称号','条件'],['A / B','MASTER/ALL JUSTICE達成'],['パカラー *1','A / B / JET / EXPERT / ALL JUSTICE達成']]});
assert.equal(list.length, 1);
assert.equal(list[0].id, 5);
assert.equal(get({id:8001,title:song.title}, {}).length, 1);

const intel = JSON.parse(fs.readFileSync(new URL('../src/song-intel158.json', import.meta.url)));
const guide = JSON.parse(fs.readFileSync(new URL('../src/trophy-guide158.json', import.meta.url)));
assert.ok(guide.items.some(it => versionMasteryTrophy(it)), 'Trophy guide should retain version Spirit/Tribute/Legend titles');
const record = title => {
  const it = intel.index.items.find(it => it.ti === title);
  return intel.chunks[it.b][it.id];
};
assert.match(record('千本桜').trophies.find(it => it.n === '桜な曲').cz, /ULTIMA.*SSS/);
assert.ok(record('Blue Noise').trophies.some(it => it.n === 'パカラー'));
assert.ok(record('JET').trophies.some(it => it.n === 'パカラー'));
assert.ok(record('FLOWER').trophies.some(it => it.n === '朱雀'));
assert.ok(!record('Flower').trophies.some(it => it.n === '朱雀'));
const trial = record('Daphnis').trophies.filter(it => /の試練を[越超]えし者/.test(it.n));
assert.equal(trial.length, 1);
assert.match(trial[0].cz, /MASTER.*SSS\+/);
assert.match(trial[0].nt, /2024\/11\/14/);
assert.match(record('FLOWER').trophies.find(it => it.n === '咲かせましょう').cz, /2 人及以上/);
assert.ok(!/fdshijing|baobao-owo|曲目导览/i.test(JSON.stringify(intel)));
for (const bucket of Object.values(intel.chunks)) {
  for (const rec of Object.values(bucket)) {
    const entries = rec.trophies || [];
    assert.ok(entries.every(entry => !versionMasteryTrophy(entry)), 'Spirit/Tribute/Legend must not appear in song related trophies');
  }
}
for (const it of intel.index.items) {
  const entries = intel.chunks[it.b][it.id].trophies;
  assert.ok(entries.every(entry => !routineSongAj(entry, {title:it.ti})));
  assert.equal(new Set(entries.map(entry => entry.n + '|' + entry.r)).size, entries.length);
}
console.log('Verified per-song and multi-song trophies, AJ & Spirit/Tribute/Legend exclusion, spelling deduplication, WE inheritance and removed source links.');
