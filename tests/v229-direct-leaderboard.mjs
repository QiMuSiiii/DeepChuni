import assert from 'node:assert/strict';
import { previewServer } from './preview-server.mjs';

async function register(srv, username, displayName) {
  const reg = await fetch(srv.url + '/api/auth/register', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: srv.url },
    body: JSON.stringify({ username, password: 'DirectLb229!Pass', displayName })
  });
  assert.ok(reg.status === 200 || reg.status === 201, 'register failed: ' + reg.status);
  const cookie = (reg.headers.get('set-cookie') || '').match(/chuni_session=([^;]+)/)?.[1];
  assert.ok(cookie, 'missing session cookie');
  const me = await (await fetch(srv.url + '/api/session', { headers: { cookie: 'chuni_session=' + cookie } })).json();
  return me.user.id;
}

function insertDirectSource(db, { id, userId, name, friendCode, characterLevel, summary, payloadMeta, syncedAt }) {
  const payload = {
    player: { name, friend_code: friendCode, character: { id: 11300, name: '七海 あおい', level: characterLevel } },
    scores: [{ id: 3, level_index: 3, score: 1008500, full_combo: 'alljustice' }],
    meta: { provider: 'DeepChuni Direct', readAt: new Date(syncedAt).toISOString(), ...payloadMeta }
  };
  db.prepare('INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,summary_meta,preferences,source_tag,sample_eligible,synced_at,bound_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .bind(id, userId, 'direct', 'direct-cloud226', friendCode, '', JSON.stringify(payload), JSON.stringify(summary), '{}', 'cn_arcade', 1, syncedAt, syncedAt).run();
  db.prepare('UPDATE users SET active_source_id=? WHERE id=?').bind(id, userId).run();
}

const srv = await previewServer();
try {
  const now = Date.now();
  const uid = await register(srv, 'directlb229', 'Direct Tester');
  const legacyUid = await register(srv, 'legacydirect229', 'Legacy Tester');

  insertDirectSource(srv.DB, {
    id: 'direct-lb229-source',
    userId: uid,
    name: 'Direct Tester',
    friendCode: '123456789012345',
    characterLevel: 55,
    syncedAt: now,
    summary: {
      player: { name: 'Direct Tester', rating: 16.50, friend_code: '123456789012345', rating_possession: 'gold', characterId: 11300, characterLevel: 55, characterName: '七海 あおい' },
      cnRating: 16.50, cnOp: 50000, cnOpMax: 60000, cnOpPct: 83.33, scoreCount: 1, partial: false
    },
    payloadMeta: { cnRating: 16.50, cnOp: 50000, cnOpMax: 60000, cnOpPct: 83.33 }
  });

  // Older direct archives may predate summary_meta metrics; roster must fall back to payload.meta + payload.player.character.
  insertDirectSource(srv.DB, {
    id: 'direct-lb229-legacy',
    userId: legacyUid,
    name: 'Legacy Direct',
    friendCode: '123456789012346',
    characterLevel: 77,
    syncedAt: now - 1000,
    summary: { player: { name: 'Legacy Direct' } },
    payloadMeta: { cnRating: 16.2, cnOp: 45000, cnOpMax: 60000, cnOpPct: 75 }
  });

  for (const type of ['op', 'rating', 'character']) {
    const res = await fetch(srv.url + '/api/leaderboard?type=' + type);
    assert.equal(res.status, 200, type + ' leaderboard status ' + res.status);
    const data = await res.json();
    assert.equal(data.totalEligible, 2, type + ' direct users must be eligible: ' + JSON.stringify({ totalEligible: data.totalEligible, rows: data.rows?.length }));
    assert.equal(data.rows.length, 2, type + ' direct users must appear in rows');
    const direct = data.rows.find(row => row.name === 'Direct Tester');
    const legacy = data.rows.find(row => row.name === 'Legacy Direct');
    assert.ok(direct, type + ' full direct source missing');
    assert.ok(legacy, type + ' legacy direct source missing');
    if (type === 'character') {
      assert.equal(direct.characterName, '七海 あおい');
      assert.equal(direct.characterLevel, 55);
      assert.equal(legacy.characterName, '七海 あおい');
      assert.equal(legacy.characterLevel, 77);
    }
  }

  // Direct sources must also feed the community sample statistics.
  const sampleKey = 'direct-lb229-sample';
  srv.DB.prepare('INSERT INTO samples(sample_key,user_id,source_id,version,rating_band,rating,submitted_at) VALUES(?,?,?,?,?,?,?)')
    .bind(sampleKey, uid, 'direct-lb229-source', 24000, 33, 16.50, now).run();
  srv.DB.prepare('INSERT INTO sample_charts(sample_key,song_id,difficulty,score,rank,lamp,in_best) VALUES(?,?,?,?,?,?,?)')
    .bind(sampleKey, 3, 3, 1008500, 'sss', 'alljustice', 1).run();
  const communityRes = await fetch(srv.url + '/api/community?version=24000&format=compact&fresh=1');
  assert.equal(communityRes.status, 200, 'community stats status ' + communityRes.status);
  const community = await communityRes.json();
  assert.ok(Number(community.sampleCount) >= 1, 'direct sample must count in community stats: ' + JSON.stringify(community).slice(0, 400));

  console.log('PASS v229 direct provider leaderboard + community sample eligibility', {
    op: 2, rating: 2, character: 2, communitySampleCount: community.sampleCount
  });
} finally {
  await srv.close();
}
