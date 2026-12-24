import assert from 'node:assert/strict';
import { appendCharts } from '../scripts/jp-catalog-additions.mjs';

const date = '2026-12-24';
const levels = { lev_bas: '3', lev_adv: '7', lev_exp: '9+', lev_mas: '13+', lev_ult: '' };
const old = { id: 1, title: 'Old', version: 13500, release_date: '2019-10-03',
  difficulties: ['3','7','9+','13+'].map((level,difficulty) => ({ level, difficulty, version: 13500 })) };
const official = [
  { id: '1', title: 'Old', image: 'a.jpg', ...levels, lev_ult: '15' },
  { id: '2', title: 'New', image: 'b.jpg', artist: 'A', catname: 'niconico', ...levels }
];
const known = value => ({ const: value, is_const_unknown: false });
const support = { songs: [
  { official_idx: '1', title: 'Old', jacket: 'a', charts: { ULTIMA: known(15) } },
  { official_idx: '2', title: 'New', jacket: 'b', release: date, bpm: 181,
    charts: { BASIC: known(3), ADVANCED: { const: 7, is_const_unknown: true },
      EXPERT: known(9.5), MASTER: { ...known(13.6), notes: 2003, notes_designer: 'ND' } } }
] };
const fresh = () => ({ songs: [structuredClone(old)], worldsEndSongs: [] });
const run = (cat, rows = official, info = support) => appendCharts(cat, rows, info, 25500, date);
const catalog = fresh();
assert.equal(run(catalog).length, 5);
const [first, second] = catalog.songs;
assert.deepEqual({ ...first, difficulties: first.difficulties.slice(0,4) }, old);
assert.equal(first.difficulties[4].release_date, date);
assert.equal(first.difficulties[4].version, 25500);
assert.deepEqual(second.difficulties.map(d => d.level_value), [3,null,9.5,13.6]);
assert.equal(second.difficulties[3].notes.total, 2003);
assert.equal(second.difficulties[3].note_designer, 'ND');
const saved = structuredClone(catalog);
assert.deepEqual(run(catalog), []);
assert.deepEqual(catalog, saved);

assert.throws(() => run(fresh(), official.slice(1)), /Removed/);
assert.throws(() => run(fresh(), [...official, official[1]]), /Duplicate/);
assert.throws(() => run(fresh(), [official[0], { ...official[1], we_kanji: '止' }]), /WORLD'S END/);
assert.throws(() => run(fresh(), [{ ...official[0], lev_mas: '14' }]), /Changed or removed/);
assert.throws(() => run(fresh(), [official[0], { ...official[1], image: 'other.jpg' }]), /Mismatched/);
assert.throws(() => run(fresh(), [official[0], { ...official[1], lev_mas: '14' }]), /Level mismatch/);
assert.throws(() => appendCharts(fresh(), official, support, 25500, '2026-12-23'), /Check new song/);
assert.throws(() => appendCharts(fresh(), official, support, 25000, date), /MATE PLUS/);
console.log('PASS JP additions, idempotence and source mismatch checks');
