import assert from 'node:assert/strict';
import {localDB} from '../scripts/local-db.mjs';
import worker from '../worker/index.js';

// 排行榜隐私：每个榜单单独的上榜方式（boards）与公开上榜时逐项隐藏个人信息。
const DB = localDB();
const base = 'https://lb-privacy.test';
const env = {DB, DATA_KEY: '31'.repeat(32), ADMIN_TOKEN: 'lb-privacy-admin-secret'};
let seq = 0;

async function call(url, method = 'GET', data, cookie = '') {
 const req = new Request(base + url, {
  method,
  headers: {Origin: base, Cookie: cookie, 'CF-Connecting-IP': '127.0.1.' + (++seq), ...(data !== undefined ? {'Content-Type': 'application/json'} : {})},
  ...(data !== undefined ? {body: JSON.stringify(data)} : {})
 });
 const r = await worker.fetch(req, env, {waitUntil: p => p.catch(() => {})});
 const text = await r.text();
 return {status: r.status, cookie: r.headers.get('Set-Cookie')?.split(';')[0] || '', data: (r.headers.get('Content-Type') || '').includes('json') ? JSON.parse(text) : text};
}

async function player(username, name, score) {
 const reg = await call('/api/auth/register', 'POST', {username, password: username + '-password'});
 assert.equal(reg.status, 201);
 const id = username + '-src', now = Date.now();
 const payload = {player: {name, level: 77, reborn_count: 2, rating: 16.5, rating_possession: 'gold', trophy: {name: 'LB_TROPHY', color: 'gold'}}, scores: [{id: 2652, level_index: 3, score, full_combo: 'alljustice'}], meta: {version: 24500}};
 const summary = {player: payload.player, cnOp: 110000, cnOpMax: 117483, cnOpPct: 93.6, cnRating: 16.5, partial: false, scoreCount: 1};
 await DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,summary_meta,synced_at,sample_eligible,source_tag) VALUES(?,?,'lxns','oauth',?,'',?,'{}',?,?,1,'cn_arcade')")
  .bind(id, reg.data.user.id, String(100000000000 + seq), JSON.stringify(payload), JSON.stringify(summary), now).run();
 await DB.prepare('UPDATE users SET active_source_id=? WHERE id=?').bind(id, reg.data.user.id).run();
 await DB.prepare("INSERT INTO leaderboard_charts107(source_id,song_id,difficulty,score,lamp) VALUES(?,2652,3,?,'alljustice')").bind(id, score).run();
 await DB.prepare('INSERT INTO leaderboard_indexed107(source_id,synced_at) VALUES(?,?)').bind(id, now).run();
 return reg.cookie;
}

const songPath = '/api/leaderboard?type=song&songId=2652&difficulty=3';
const rowOf = async (name, cookie = '') => (await call(songPath, 'GET', undefined, cookie)).data.rows.find(row => row.name === name || row.isMe);
const settings = async (cookie, patch) => {
 const r = await call('/api/account/leaderboard', 'PATCH', patch, cookie);
 assert.equal(r.status, 200, JSON.stringify(r.data));
 return r.data.leaderboard;
};

try {
 const alice = await player('lbpriv_alice', 'ALICE', 1009000);
 await player('lbpriv_bob', 'BOB', 1008000);

 const baseline = await rowOf('ALICE');
 assert.ok(baseline, 'public player appears on the song board');
 assert.equal(baseline.trophy, 'LB_TROPHY');
 assert.equal(baseline.level, 77);

 // Defaults: old preferences (no boards, no new hide flags) keep their meaning.
 const fresh = await settings(alice, {mode: 'public', avatarId: 'character-10'});
 assert.deepEqual(fresh.boards, {});
 assert.equal(fresh.bestAcrossSources, false);
 for (const f of ['hideName', 'hideAvatar', 'hideTrophy', 'hideLevel', 'hideBoard']) assert.equal(fresh[f], false, f + ' defaults to shown');

 // Per-field hiding while public.
 await settings(alice, {hideName: true});
 let row = await rowOf('', alice);
 assert.match(row.name, /【匿名】$/, 'hidden name shows the anonymous alias');
 assert.equal(row.avatar, baseline.avatar, 'hiding the name alone keeps the avatar');

 await settings(alice, {hideName: false, hideAvatar: true, hideTrophy: true, hideLevel: true, hideBoard: true});
 row = await rowOf('ALICE');
 assert.equal(row.avatar, '/theme/character-10?head=1', 'hidden avatar shows the anonymous character head');
 assert.equal(row.name, 'ALICE', 'hiding the avatar alone keeps the name');
 assert.ok(!('trophy' in row) && !('trophyColor' in row), 'hidden trophy is not published');
 assert.ok(!('level' in row) && !('rebornCount' in row), 'hidden level is not published');
 assert.equal(row.board, 'none', 'hidden board is published as none');

 // Per-board modes override the default mode.
 await settings(alice, {hideAvatar: false, hideTrophy: false, hideLevel: false, hideBoard: false, boards: {song: 'off'}});
 let board = await call(songPath, 'GET', undefined, alice);
 assert.deepEqual(board.data.rows.map(r => r.name), ['BOB'], 'song: off removes the player from the song board');
 assert.equal(board.data.myStatus.status, 'opted_out');

 const both = await settings(alice, {mode: 'off', boards: {song: 'anonymous'}});
 assert.equal(both.mode, 'off');
 assert.deepEqual(both.boards, {song: 'anonymous'});
 row = await rowOf('', alice);
 assert.match(row.name, /【匿名】$/, 'song: anonymous ranks anonymously even when the default is off');
 assert.ok(!('trophy' in row) && !('level' in row), 'anonymous hides trophy and level');

 const reset = await settings(alice, {boards: {song: null}});
 assert.deepEqual(reset.boards, {}, 'null resets the board to follow the default');
 board = await call(songPath, 'GET', undefined, alice);
 assert.deepEqual(board.data.rows.map(r => r.name), ['BOB'], 'song follows the default (off) again');

 // Other boards follow the default without errors.
 for (const type of ['op', 'rating', 'character']) assert.equal((await call('/api/leaderboard?type=' + type, 'GET', undefined, alice)).status, 200);

 const challengePref = await settings(alice, {boards: {challenge: 'anonymous'}});
 assert.equal(challengePref.boards.challenge, 'anonymous', 'challenge board mode persists independently');
 const challengeReset = await settings(alice, {boards: {challenge: null}});
 assert.equal(challengeReset.boards.challenge, undefined, 'null restores challenge to the default mode');

 // Validation.
 for (const bad of [{boards: {foo: 'public'}}, {boards: {song: 'hidden'}}, {boards: {challenge: 'hidden'}}, {boards: []}, {boards: null}, {hideAvatar: 'yes'}]) {
  assert.equal((await call('/api/account/leaderboard', 'PATCH', bad, alice)).status, 400, JSON.stringify(bad));
 }
 console.log('PASS leaderboard privacy: per-board modes, per-field visibility, defaults and validation');
} finally {
 DB.close?.();
}
