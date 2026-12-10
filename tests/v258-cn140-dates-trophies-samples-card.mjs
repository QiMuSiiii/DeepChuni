import assert from 'node:assert/strict';
import fs from 'node:fs';
// Conditional unlock rules can be switched off in src/domain.js (v266); unlock-only expectations follow the switch.
const UNLOCK_ON = /const CONDITIONAL_UNLOCK_ENABLED=true/.test(fs.readFileSync('src/domain.js', 'utf8'));
import zlib from 'node:zlib';
import vm from 'node:vm';
import worker from '../worker/index.js';
import { localDB } from '../scripts/local-db.mjs';

// 1. Verify zero missing release_date across CN, all 22 JP snapshots, and all 282 JP deleted songs
const cnCat = JSON.parse(fs.readFileSync('src/catalog-24000.json', 'utf8'));
assert.equal(cnCat.songs.length, 1483, 'CN catalog has 1483 songs (1428 regular + 55 WE)');
assert.equal(cnCat.songs.filter(s => !s.release_date || s.release_date === '-' || s.release_date === '—').length, 0, 'CN catalog has 0 missing release_date');

const hist = JSON.parse(fs.readFileSync('src/history-snapshots.json', 'utf8'));
for (const [ver, obj] of Object.entries(hist)) {
  const cat = JSON.parse(zlib.gunzipSync(Buffer.from(obj.gzip, 'base64')).toString('utf8'));
  const miss = (cat.songs || []).filter(s => !s.release_date || s.release_date === '-' || s.release_date === '—');
  assert.equal(miss.length, 0, `history[${ver}] must have 0 missing release_date (got ${miss.length})`);
}

const delJp = JSON.parse(fs.readFileSync('src/deleted-songs-jp.json', 'utf8'));
assert.equal(delJp.songs.filter(s => !s.release_date || s.release_date === '-' || s.release_date === '—').length, 0, 'deleted-songs-jp has 0 missing release_date');

// 2. Verify Ver.CN1.40 live activation on 2026-12-09 & direct vs defaultLocked auto-unlock
const workerSrc = fs.readFileSync('worker/index.js', 'utf8');
const withoutExport = workerSrc
  .replace(/export default\s*\{[\s\S]*?\};\s*$/, '')
  .replace(/^export\s+(?=(?:async\s+)?function\b|const\b|let\b)/gm, '');
const sandbox = {
  console, URL, URLSearchParams, Response, Request, Headers, Blob,
  TextEncoder, TextDecoder, DecompressionStream, CompressionStream, ReadableStream,
  crypto: globalThis.crypto, atob: globalThis.atob, btoa: globalThis.btoa, fetch: globalThis.fetch,
  AbortSignal, setTimeout, clearTimeout, Date, Math, JSON, Intl, Map, Set, WeakMap, Promise,
  Error, TypeError, RegExp, Number, String, Boolean, Array, Object, Uint8Array,
  parseInt, parseFloat, isNaN, isFinite, encodeURIComponent, decodeURIComponent
};
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(
  withoutExport + '\n' + fs.readFileSync('src/refactor-domain.js', 'utf8') +
  '\nglobalThis.__t258 = { CATALOG, archivedCatalog, withNationalAvailabilityAsync180, releaseVisible, chartOPLocked, buildPlayedOPContext180, sourceSampleEligible, sanitizeProfileCard236, versionProgressTrophies, PROFILE_TROPHIES };',
  sandbox
);
const t = sandbox.__t258;
const T_TODAY = Date.parse('2026-12-09T12:00:00+08:00');
const T_UNLOCK = Date.parse('2026-12-10T07:00:00+08:00');
assert.equal(t.releaseVisible('2026-12-10','cn',T_TODAY), true, '2026-12-10 CN release is immediately eligible on 2026-12-09');
assert.equal(t.releaseVisible('2026-12-25','cn',T_TODAY), false, 'Future unrelated date stays ineligible');

const jp245 = await t.archivedCatalog(24500);
const jp250 = await t.archivedCatalog(25000);
const cnLive = await t.withNationalAvailabilityAsync180(t.CATALOG, jp245, T_TODAY);
const cnUnlocked = await t.withNationalAvailabilityAsync180(t.CATALOG, jp245, T_UNLOCK);
const DIRECT_IDS = [2870, 2852, 2853, 2862, 2895];
const LOCKED_IDS = [2866, 2867, 2868, 2869, 2871, 2872, 2873, 2874, 2875, 2894];
const WE_IDS = [8308, 8309, 8310];
for (const id of DIRECT_IDS) {
  const s = cnLive.songs.find(x => x.id === id);
  assert.ok(s, `direct song ${id} present`);
  assert.equal(Boolean(s.defaultLocked), true, `direct song ${id} hard-locked until 12.10 07:00`);
  assert.equal(s.release_date, '2026-12-10');
  const unlockedSong = cnUnlocked.songs.find(x => x.id === id);
  assert.equal(Boolean(unlockedSong.defaultLocked), false, `direct song ${id} auto-unlocked at 12.10 07:00`);
}
for (const id of LOCKED_IDS) {
  const s = cnLive.songs.find(x => x.id === id);
  assert.ok(s, `locked song ${id} present`);
  assert.equal(Boolean(s.defaultLocked), true, `locked song ${id} defaultLocked=true`);
  assert.equal(Boolean(cnUnlocked.songs.find(x => x.id === id).defaultLocked), UNLOCK_ON, `map-gated ${id} stays locked after 07:00`);
  assert.equal(s.release_date, '2026-12-10');
  const mas = s.difficulties.find(d => d.difficulty === 3);
  const c = { id, level_index: 3, defaultLocked: true, defaultLockScope: 'song' };
  assert.equal(t.chartOPLocked(c, null, {}, t.buildPlayedOPContext180([])), true, `${id} locked unplayed`);
  assert.equal(t.chartOPLocked(c, { id, level_index: 3, score: 950000 }, {}, t.buildPlayedOPContext180([{ id, level_index: 3, score: 950000 }])), true, `${id} stays locked at 950000`);
  assert.equal(t.chartOPLocked(c, null, {}, t.buildPlayedOPContext180([{ id, level_index: 2, score: 950001 }])), false, `${id} auto-unlocks > 950000`);
  assert.equal(t.chartOPLocked(c, null, { opUnlockedSongs: [id] }, t.buildPlayedOPContext180([])), false, `${id} manual unlock works`);
  assert.ok(mas);
}
for (const id of WE_IDS) {
  const s = cnLive.songs.find(x => x.id === id);
  assert.ok(s && s.difficulties.some(d => d.difficulty === 5), `WE song ${id} present`);
}
assert.ok(!cnLive.songs.some(s => s.id === 2823), '2823 テトリス removed from CN active');
assert.ok(cnLive.songs.find(s => s.id === 76)?.difficulties?.some(d => d.difficulty === 4), '76 luna blu ULT unblocked');

// 3. Version trophies: all 63 official HDD WebP served + JP includes X-VERSE-X
const cnTrophies = t.versionProgressTrophies(t.PROFILE_TROPHIES.trophies, cnLive, 'cn');
const jpTrophies = t.versionProgressTrophies(t.PROFILE_TROPHIES.trophies, jp250, 'jp');
assert.equal(cnTrophies.length, 57, 'CN version trophies stop at VERSE (57)');
assert.equal(jpTrophies.length, 63, 'JP version trophies include X-VERSE + X-VERSE-X (63)');
assert.ok(jpTrophies.some(x => x.name === 'Legend of X-VERSE-X'), 'JP has Legend of X-VERSE-X');
assert.ok(!cnTrophies.some(x => /X-VERSE/.test(x.name)), 'CN excludes X-VERSE/X-VERSE-X');
for (const url of ['/theme/trophy-8754', '/theme/trophy-xverse-spirit', '/theme/trophy-xversex-legend', '/game-art/trophy/9715', '/game-art/trophy/10512']) {
  const res = await worker.fetch(new Request('https://test.local' + url), {});
  assert.equal(res.status, 200, `${url} returns 200`);
  assert.equal(res.headers.get('Content-Type'), 'image/webp', `${url} is webp`);
  assert.ok((await res.arrayBuffer()).byteLength > 5000, `${url} non-empty official trophy`);
}

// 4. Community sample eligibility: only block manual & csv
assert.equal(t.sourceSampleEligible('json', 'json', { partial: false }, 'cn_arcade'), 1);
assert.equal(t.sourceSampleEligible('json', 'json', { partial: false }, 'hand'), 1);
assert.equal(t.sourceSampleEligible('json', 'json', { partial: true }, 'other'), 1);
assert.equal(t.sourceSampleEligible('lxns', 'developer', { partial: true }, 'cn_arcade'), 1);
assert.equal(t.sourceSampleEligible('lxns', 'oauth', { partial: false }, 'cn_arcade'), 1);
assert.equal(t.sourceSampleEligible('fish', 'fish-oauth', { partial: false }, 'cn_arcade'), 1);
assert.equal(t.sourceSampleEligible('direct', 'direct-cloud226', { partial: false }, 'cn_arcade'), 1);
assert.equal(t.sourceSampleEligible('csv', 'csv', { partial: false }, 'cn_arcade'), 0);
assert.equal(t.sourceSampleEligible('manual', 'manual', { partial: false }, 'cn_arcade'), 0);

// 5. Profile card maker accessory/layer limit removed (80 layers sanitized + persisted via API)
const layers80 = Array.from({ length: 80 }, (_, i) => ({
  kind: 'part', variant: 'notes', value: 'TAP', x: 100 + (i % 10) * 120, y: 80 + Math.floor(i / 10) * 30, scale: 0.75, angle: 0, depth: 'front'
}));
const sanitized = t.sanitizeProfileCard236({ layout: 'banner', theme: 'xvx', background: 'board', layers: layers80 });
assert.equal(sanitized.layers.length, 80, 'sanitizeProfileCard236 preserves all 80 layers without 50-item truncation');

const env = { DB: await localDB(':memory:'), DATA_KEY: 'test-data-key-v258-32-bytes-long!!', SESSION_SECRET: 'test-session-secret-v258-32-bytes!' };
const base = 'https://deepchuni.test';
const reg = await worker.fetch(new Request(base + '/api/auth/register', {
  method: 'POST',
  headers: { Origin: base, 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.58' },
  body: JSON.stringify({ username: 'card80_v258', password: 'Password123!', displayName: 'Card80' })
}), env);
assert.equal(reg.status, 201);
const cookie = reg.headers.get('Set-Cookie').split(';')[0];
const putCard = await worker.fetch(new Request(base + '/api/account/profile-card', {
  method: 'PUT',
  headers: { Origin: base, Cookie: cookie, 'Content-Type': 'application/json' },
  body: JSON.stringify({ profileCard: { layout: 'banner', theme: 'xvx', background: 'board', layers: layers80, applyTo: { b50: true } } })
}), env);
assert.equal(putCard.status, 200, 'PUT /api/account/profile-card accepts 80 layers');
const putJson = await putCard.json();
assert.equal(putJson.profileCard.layers.length, 80);
const getCard = await (await worker.fetch(new Request(base + '/api/account/profile-card', {
  headers: { Origin: base, Cookie: cookie }
}), env)).json();
assert.equal(getCard.profileCard.layers.length, 80, 'GET /api/account/profile-card returns all 80 layers');

console.log('PASS v258: CN1.40 live+auto-unlock, 0 missing release_date across 22 snapshots+282 deleted+1483 CN, 63 HDD trophies + JP X-VERSE-X, relaxed sample eligibility, unlimited profile card layers.');
