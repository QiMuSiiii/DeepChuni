import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';

const read = file => JSON.parse(readFileSync(new URL('../src/' + file, import.meta.url)));
const intel = read('song-intel158.json');
const ids = new Set(read('catalog-24000.json').songs.map(song => Number(song.id)));
for (const snapshot of Object.values(read('history-snapshots.json'))) {
  const data = snapshot.gzip ? JSON.parse(gunzipSync(Buffer.from(snapshot.gzip, 'base64'))) : snapshot;
  for (const song of (data.songs ?? data.data?.songs ?? data).concat(data.worldsEndSongs || [])) ids.add(Number(song.id));
}
for (const song of read('deleted-songs-jp.json').songs) ids.add(Number(song.id));
const stored = new Set();
const hosts = {w:['wikiwiki.jp'], b:['baobao-owo.github.io'], r:['silentblue.remywiki.com'],
  sega:['chunithm.sega.jp','info-chunithm.sega.jp'], v:['www.youtube.com']};
for (const [bucket, items] of Object.entries(intel.chunks)) {
  for (const [id, row] of Object.entries(items)) {
    assert.equal(Number(id) % 20, Number(bucket));
    assert.ok(!stored.has(Number(id)) && row.zh.some(line => line.trim()), id);
    stored.add(Number(id));
    assert.match(row.meta.added, /^\d{4}-\d\d-\d\d$/, id);
    for (const code of row.s) assert.ok(hosts[code]?.includes(new URL(row.u[code]).hostname), `${id} ${code}`);
  }
}
assert.deepEqual(stored, ids);
assert.equal(new Set(intel.index.items.map(it => it.id)).size, intel.index.count);
assert.ok(intel.index.items.every(it => stored.has(it.id)));
const info = title => {
  const it = intel.index.items.find(it => it.ti === title);
  return intel.chunks[it.b][it.id];
};
assert.match(info('Flower').zh.join(' '), /ASTERISM/);
assert.match(info('FLOWER').zh.join(' '), /DJ YOSHITAKA/);
assert.notEqual(info('Flower').u.w, info('FLOWER').u.w);
assert.equal(info('Daphnis').meta.added, '2023-02-22');
assert.equal(info('ZegalltA').meta.added, '2023-12-14');
assert.match(decodeURIComponent(info(']-[|/34<#!').u.w), /ヒバチ$/);

const guide = read('trophy-guide158.json');
const eligible = guide.characterRule.eligible;
for (const [rank, names] of Object.entries(eligible)) {
  assert.ok(names.length >= 602 && names.includes('明坂 芹菜'));
  assert.equal(new Set(names).size, names.length);
  assert.ok(!names.includes('NAOKI'));
  assert.ok(guide.items.every(it => it.cj !== 'キャラクター『' + it.n + '』/キャラクターランク ' + rank + '/プレイ'));
}
assert.ok(guide.items.every(it => it.r !== 'ultima' && it.r !== 'black' && it.r !== 'copper'));
assert.ok(guide.items.every(it => !/※\d*$/.test(it.n)), 'No trophy guide title should retain trailing Wiki ※ marker');
const guideIds = guide.items.filter(it => it.id != null).map(it => it.id);
assert.equal(new Set(guideIds).size, guideIds.length, 'Official trophy IDs in guide must be unique');
for (const title of ['人生のパートナー','真・神推し']) assert.ok(guide.items.some(it => it.n === title));
assert.ok(guide.items.some(it => it.id === 1580 && it.n === ':-)'), 'Symbol-only trophy :-) (#1580) must be preserved');
const cainTrials = guide.items.filter(it => /創始者 カイン.*試練/.test(it.n));
assert.equal(cainTrials.length, 1, 'Trial trophy must be merged into one canonical entry');
assert.equal(cainTrials[0].id, 9267);
assert.equal(cainTrials[0].n, '『創始者 カイン』の試練を超えし者');
assert.match(cainTrials[0].cz, /MASTER.*SSS\+/);
assert.ok(eligible['150'].includes('エイリィ・紅牙・ストレジア') && eligible['150'].includes('神城 千華'));
assert.ok(!eligible['150'].includes('かぐや') && !guide.items.some(it => it.n === 'かぐや' && it.c === 'chara'));
assert.ok(guide.items.some(it => it.r === 'special' && it.n.startsWith('フェニックスドレス')));
assert.ok(guide.items.some(it => it.r === 'special' && /^KOP\d+th International ver\./.test(it.n)));
assert.equal(guide.items.filter(it => it.r === 'image' && it.id > 0 && it.n.includes('KING of Performai')).length, 12);
assert.ok(guide.items.some(it => it.r === 'rainbow' && it.n.includes('KING of Performai') && it.n.includes('(maimai)')));
assert.ok(guide.items.some(it => it.r === 'platina' && it.n.includes('KING of Performai') && it.n.includes('(オンゲキ)')));
assert.equal(guide.count, guide.items.length);
console.log('Verified', ids.size, 'song IDs,', intel.index.count, 'index rows,', guide.count, 'guide entries and both eligibility lists.');
