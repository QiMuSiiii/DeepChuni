// Challenge clear-wall rows must publish each public player's own avatar, matching the other leaderboards.
import assert from 'node:assert/strict';
import { localDB } from '../scripts/local-db.mjs';
import worker from '../worker/index.js';

const DB = localDB();
const base = 'https://challenge-avatar.test';
const env = { DB, DATA_KEY: '41'.repeat(32) };
const DEFAULT_AVATAR = '/theme/avatar-blue-whale-reference?head=1';
let seq = 0;

async function call(url, method = 'GET', data, cookie = '') {
  const req = new Request(base + url, {
    method,
    headers: { Origin: base, Cookie: cookie, 'CF-Connecting-IP': '127.0.2.' + (++seq), ...(data !== undefined ? { 'Content-Type': 'application/json' } : {}) },
    ...(data !== undefined ? { body: JSON.stringify(data) } : {})
  });
  const r = await worker.fetch(req, env, { waitUntil: p => p.catch(() => {}) });
  const text = await r.text();
  return { status: r.status, cookie: r.headers.get('Set-Cookie')?.split(';')[0] || '', data: (r.headers.get('Content-Type') || '').includes('json') ? JSON.parse(text) : text, text };
}

async function player(username, displayName, avatar) {
  const reg = await call('/api/auth/register', 'POST', { username, password: username + '-password', displayName });
  assert.equal(reg.status, 201, 'register ' + username + ': ' + JSON.stringify(reg.data));
  const id = username + '-src', now = Date.now();
  const payload = {
    player: { name: displayName, level: 70, rating: 16.8, rating_possession: 'gold', trophy: { name: 'AVATAR_TROPHY', color: 'gold' }, character: { id: 480, name: '明坂 芹菜', level: 80 } },
    scores: [{ id: 2652, level_index: 3, score: 1009000, full_combo: 'alljustice' }],
    meta: { version: 24500 }
  };
  const summary = { player: payload.player, cnOp: 110000, cnOpMax: 117483, cnOpPct: 93.6, cnRating: 16.8, partial: false, scoreCount: 1 };
  const preferences = avatar ? { avatar, board: 'gold' } : { board: 'gold' };
  await DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,summary_meta,synced_at,sample_eligible,source_tag) VALUES(?,?,'lxns','oauth',?,'',?,?,?,?,1,'cn_arcade')")
    .bind(id, reg.data.user.id, String(200000000000 + seq), JSON.stringify(payload), JSON.stringify(preferences), JSON.stringify(summary), now).run();
  await DB.prepare('UPDATE users SET active_source_id=? WHERE id=?').bind(id, reg.data.user.id).run();
  return { cookie: reg.cookie, user: reg.data.user, sourceId: id };
}

try {
  const alice = await player('chav_alice', '爱丽丝', 'character-10');
  const bob = await player('chav_bob', '鲍勃', 'character-20');
  const carol = await player('chav_carol', '卡萝', null);
  const dana = await player('chav_dana', '达娜', 'character-40');
  const frank = await player('chav_frank', '弗兰克', 'character-50');
  const customAvatar = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGP4DwQACfsD/QRLQssAAAAASUVORK5CYII=';
  await DB.prepare('UPDATE sources SET preferences=? WHERE id=?').bind(JSON.stringify({ avatar: 'character-50', avatarData: customAvatar, board: 'gold' }), frank.sourceId).run();
  const erin = await call('/api/auth/register', 'POST', { username: 'chav_erin', password: 'chav_erin-password', displayName: '艾琳' });
  assert.equal(erin.status, 201);

  await call('/api/challenges');
  const now = Date.now();
  await DB.prepare(`INSERT INTO dev_challenges(id,title,description,songs_json,tiers_json,status,starts_at,ends_at,sort_order,created_at,updated_at)
    VALUES('ch-avatar-1','头像课题','avatar fixture','[]','[]','active',?,?,1,?,?)`).bind(now - 86400000, now + 86400000, now, now).run();
  const completions = [
    ['cc-av-1', alice.user.id, 3030000],
    ['cc-av-2', bob.user.id, 3020000],
    ['cc-av-3', carol.user.id, 3010000],
    ['cc-av-4', dana.user.id, 3005000],
    ['cc-av-5', frank.user.id, 3002000],
    ['cc-av-6', erin.data.user.id, 3000000]
  ];
  for (const [id, userId, score] of completions) {
    await DB.prepare(`INSERT INTO dev_challenge_completions(id,challenge_id,user_id,tier_id,tier_name,reward,verified_by,total_score,best_score,first_clear_at,best_updated_at,cleared_tier_count,achieved_at,updated_at)
      VALUES(?,'ch-avatar-1',?,'t1','达成','+1','sync',?,?,?,?,1,?,?)`).bind(id, userId, score, score, now, now, now, now).run();
  }

  await call('/api/leaderboard/preferences', 'PATCH', { mode: 'anonymous' }, dana.cookie);

  const wall = await call('/api/challenges/ch-avatar-1/clear-wall');
  assert.equal(wall.status, 200, wall.text);
  const byName = Object.fromEntries((wall.data.entries || []).map(row => [row.displayName, row]));
  assert.equal(wall.data.entries.length, 6);

  assert.equal(byName['爱丽丝'].avatarUrl, '/theme/character-10?head=1', 'public player with a chosen avatar must not fall back to 大肥鹅');
  assert.equal(byName['鲍勃'].avatarUrl, '/theme/character-20?head=1', 'each public player keeps their own avatar');
  assert.notEqual(byName['爱丽丝'].avatarUrl, byName['鲍勃'].avatarUrl);
  assert.equal(byName['卡萝'].avatarUrl, '/theme/character-480?head=1', 'missing preference avatar falls back to the equipped character, same as other leaderboards');
  assert.notEqual(byName['卡萝'].avatarUrl, DEFAULT_AVATAR);
  assert.match(byName['达娜【匿名】']?.displayName || Object.values(byName).find(r => /【匿名】$/.test(r.displayName))?.displayName || '', /【匿名】$/);
  const anon = wall.data.entries.find(row => /【匿名】$/.test(row.displayName));
  assert.ok(anon, 'anonymous player remains on the wall');
  assert.equal(anon.avatarUrl, DEFAULT_AVATAR, 'anonymous rows keep the anonymous/default avatar');
  assert.doesNotMatch(anon.avatarUrl, /character-40/, 'anonymous rows must not leak the real avatar');
  assert.equal(byName['弗兰克'].avatarUrl, '/api/leaderboard/avatar/' + frank.sourceId, 'custom uploaded avatars use the same leaderboard avatar URL');
  assert.equal(byName['艾琳'].avatarUrl, DEFAULT_AVATAR, 'players with no source keep the default fallback');

  const op = await call('/api/leaderboard?type=op');
  assert.equal(op.status, 200, op.text);
  const opAlice = (op.data.rows || []).find(row => row.name === '爱丽丝');
  const opBob = (op.data.rows || []).find(row => row.name === '鲍勃');
  const opFrank = (op.data.rows || []).find(row => row.name === '弗兰克');
  assert.equal(opAlice?.avatar, byName['爱丽丝'].avatarUrl, 'challenge wall avatar matches the OP leaderboard');
  assert.equal(opBob?.avatar, byName['鲍勃'].avatarUrl, 'challenge wall avatar matches the OP leaderboard');
  assert.equal(opFrank?.avatar, byName['弗兰克'].avatarUrl, 'custom challenge wall avatar matches the OP leaderboard');

  const hidden = await call('/api/leaderboard/preferences', 'PATCH', { hideAvatar: true, avatarId: 'character-30' }, alice.cookie);
  assert.equal(hidden.status, 200, hidden.text);
  const hiddenWall = await call('/api/challenges/ch-avatar-1/clear-wall');
  const hiddenAlice = hiddenWall.data.entries.find(row => row.displayName === '爱丽丝');
  assert.equal(hiddenAlice.avatarUrl, '/theme/character-30?head=1', 'hideAvatar still uses the anonymous character head');

  console.log('PASS challenge-leaderboard-avatar: public rows keep each player avatar, anonymous/no-source fallback preserved');
} finally {
  DB.close?.();
}
