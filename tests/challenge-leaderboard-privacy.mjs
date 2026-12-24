// 当期课题榜沿用各榜单单独上榜方式：公开 / 匿名 / 不参与，未设置时跟随默认方式。
import assert from 'node:assert/strict';
import { localDB } from '../scripts/local-db.mjs';
import worker from '../worker/index.js';

const DB = localDB();
const base = 'https://challenge-privacy.test';
const env = { DB, DATA_KEY: '42'.repeat(32) };
const DEFAULT_AVATAR = '/theme/avatar-blue-whale-reference?head=1';
let seq = 0;

async function call(url, method = 'GET', data, cookie = '') {
  const req = new Request(base + url, {
    method,
    headers: { Origin: base, Cookie: cookie, 'CF-Connecting-IP': '127.0.3.' + (++seq), ...(data !== undefined ? { 'Content-Type': 'application/json' } : {}) },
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
    player: { name: displayName, level: 70, rating: 16.8, rating_possession: 'gold', trophy: { name: 'PRIVACY_TROPHY', color: 'gold' }, character: { id: 480, name: '明坂 芹菜', level: 80 } },
    scores: [{ id: 2652, level_index: 3, score: 1009000, full_combo: 'alljustice' }],
    meta: { version: 24500 }
  };
  const summary = { player: {...payload.player, reborn_count: 3}, cnOp: 110000, cnOpMax: 117483, cnOpPct: 93.6, cnRating: 16.8, partial: false, scoreCount: 1 };
  await DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,summary_meta,synced_at,sample_eligible,source_tag) VALUES(?,?,'lxns','oauth',?,'',?,?,?,?,1,'cn_arcade')")
    .bind(id, reg.data.user.id, String(300000000000 + seq), JSON.stringify(payload), JSON.stringify({ avatar, board: 'gold' }), JSON.stringify(summary), now).run();
  await DB.prepare('UPDATE users SET active_source_id=? WHERE id=?').bind(id, reg.data.user.id).run();
  return { cookie: reg.cookie, user: reg.data.user };
}

async function save(cookie, patch) {
  const r = await call('/api/leaderboard/preferences', 'PATCH', patch, cookie);
  assert.equal(r.status, 200, JSON.stringify(r.data));
  return r.data.leaderboard;
}

try {
  const alice = await player('chpriv_alice', '爱丽丝', 'character-10');
  const bob = await player('chpriv_bob', '鲍勃', 'character-20');
  const carol = await player('chpriv_carol', '卡萝', 'character-30');

  await call('/api/challenges');
  const now = Date.now();
  await DB.prepare(`INSERT INTO dev_challenges(id,title,description,songs_json,tiers_json,status,starts_at,ends_at,sort_order,created_at,updated_at)
    VALUES('ch-priv-1','隐私课题','privacy fixture','[]','[]','active',?,?,1,?,?)`).bind(now - 86400000, now + 86400000, now, now).run();
  for (const [id, user, score] of [['cc-p1', alice, 3030000], ['cc-p2', bob, 3020000], ['cc-p3', carol, 3010000]]) {
    await DB.prepare(`INSERT INTO dev_challenge_completions(id,challenge_id,user_id,tier_id,tier_name,reward,verified_by,total_score,best_score,first_clear_at,best_updated_at,cleared_tier_count,achieved_at,updated_at)
      VALUES(?,'ch-priv-1',?,'t1','达成','+1','sync',?,?,?,?,1,?,?)`).bind(id, user.user.id, score, score, now, now, now, now).run();
  }

  const baseline = await call('/api/challenges/ch-priv-1/clear-wall');
  assert.equal(baseline.status, 200, baseline.text);
  assert.deepEqual(baseline.data.entries.map(row => row.displayName), ['爱丽丝', '鲍勃', '卡萝']);
  assert.equal(baseline.data.entries[0].avatarUrl, '/theme/character-10?head=1', 'public challenge rows keep the resolved player avatar');
  const first = baseline.data.entries[0];
  assert.deepEqual([first.level, first.rebornCount, first.trophy, first.trophyColor], [70, 3, 'PRIVACY_TROPHY', 'gold']);
  assert.ok(baseline.data.entries.every(row => !('sourceOrigin' in row) && !('provider' in row)));

  await DB.prepare("UPDATE sources SET preferences=json_patch(preferences,?) WHERE user_id=?")
    .bind(JSON.stringify({trophyId: 99999991, trophyDisplay: {id: 99999991, name: '选中的称号', color: 'gold'}}), alice.user.id).run();
  await save(alice.cookie, {hideLevel: true});
  const noLevel = (await call('/api/challenges/ch-priv-1/clear-wall')).data.entries[0];
  assert.equal(noLevel.trophy, '选中的称号');
  assert.ok(!('level' in noLevel) && !('rebornCount' in noLevel));
  await save(alice.cookie, {hideLevel: false, hideTrophy: true});
  const noTrophy = (await call('/api/challenges/ch-priv-1/clear-wall')).data.entries[0];
  assert.deepEqual([noTrophy.level, noTrophy.rebornCount], [70, 3]);
  assert.ok(!('trophy' in noTrophy) && !('trophyColor' in noTrophy));
  await save(alice.cookie, {hideTrophy: false});

  const stored = await save(alice.cookie, { boards: { challenge: 'anonymous' } });
  assert.equal(stored.boards.challenge, 'anonymous');
  assert.equal(stored.mode, 'public', 'challenge override does not change the default mode');
  const reloaded = await save(alice.cookie, { boards: { challenge: 'anonymous' } });
  assert.equal(reloaded.boards.challenge, 'anonymous', 'challenge preference survives a later save of the same value');

  const anonWall = await call('/api/challenges/ch-priv-1/clear-wall');
  const anonAlice = anonWall.data.entries.find(row => row.isMe || /【匿名】$/.test(row.displayName) && row.rank === 1) || anonWall.data.entries[0];
  assert.equal(anonWall.data.entries.length, 3);
  assert.match(anonAlice.displayName, /【匿名】$/);
  assert.doesNotMatch(anonAlice.displayName, /爱丽丝/);
  assert.equal(anonAlice.avatarUrl, DEFAULT_AVATAR, 'anonymous challenge rows use the anonymous avatar');
  for (const key of ['level','rebornCount','trophy','trophyColor']) assert.ok(!(key in anonAlice), key);
  assert.equal(anonAlice.highestTierName, '达成');
  assert.doesNotMatch(anonAlice.avatarUrl, /character-10/, 'anonymous challenge rows must not leak the real avatar');
  assert.equal(anonWall.data.entries.find(row => row.displayName === '鲍勃').avatarUrl, '/theme/character-20?head=1');
  assert.ok(!anonWall.text.includes(alice.user.id), 'anonymous challenge rows must not leak user id');
  assert.ok(!anonWall.text.includes('character-10'), 'anonymous challenge payload must not leak the real avatar id');

  await save(alice.cookie, { boards: { challenge: 'off' } });
  const offWall = await call('/api/challenges/ch-priv-1/clear-wall');
  assert.deepEqual(offWall.data.entries.map(row => row.displayName), ['鲍勃', '卡萝'], 'challenge off excludes the player from the public wall');
  assert.ok(!offWall.text.includes('爱丽丝'));
  assert.ok(!offWall.text.includes('character-10'));

  await save(alice.cookie, { mode: 'anonymous', boards: { challenge: null } });
  const followDefault = await call('/api/challenges/ch-priv-1/clear-wall');
  const followed = followDefault.data.entries.find(row => row.rank === 1);
  assert.match(followed.displayName, /【匿名】$/, 'unset challenge mode follows the default anonymous mode');
  assert.equal(followed.avatarUrl, DEFAULT_AVATAR);

  await save(alice.cookie, { mode: 'public', boards: { challenge: 'public' } });
  const publicAgain = await call('/api/challenges/ch-priv-1/clear-wall');
  assert.equal(publicAgain.data.entries[0].displayName, '爱丽丝');
  assert.equal(publicAgain.data.entries[0].avatarUrl, '/theme/character-10?head=1', 'public challenge rows restore the resolved avatar');

  const bobOp = await call('/api/leaderboard?type=op', 'GET', undefined, bob.cookie);
  assert.equal(bobOp.status, 200, bobOp.text);
  assert.ok((bobOp.data.rows || []).some(row => row.name === '鲍勃'), 'challenge board settings do not rewrite the OP board');

  console.log('PASS challenge-leaderboard-privacy: public/anonymous/off persist and clear-wall honors each mode');
} finally {
  DB.close?.();
}
