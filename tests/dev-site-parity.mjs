import assert from 'node:assert/strict';
import { createDevWorker } from '../.github/dev/runtime.mjs';
import { mergeLeaderboardPayloads, PROD_POST_ID_OFFSET, resetDevMirrorCachesForTest } from '../.github/dev/mirror.mjs';
import { buildDevSeedSql } from '../.github/dev/seed.mjs';
import { localDB } from '../scripts/local-db.mjs';
import worker from '../worker/index.js';

const PROD_ORIGIN = 'https://prod.test';
const DEV_ORIGIN = 'https://dev.deepchuni.xyz';
const PROD_KEY = '1'.repeat(64);
const DEV_KEY = '2'.repeat(64);

async function initEnv(dataKey, extra = {}) {
  const db = await localDB(':memory:');
  return { DB: db, DATA_KEY: dataKey, ...extra };
}

function extractCookie(res, name) {
  const raw = res.headers.getSetCookie ? res.headers.getSetCookie() : [res.headers.get('set-cookie') || ''];
  for (const item of raw) {
    const m = String(item || '').match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
    if (m) return m[1];
  }
  return '';
}

function makeLargeScores(count, baseScore = 1008500) {
  const scores = [];
  for (let i = 0; i < count; i++) {
    const songId = 1 + Math.floor(i / 4);
    const diff = i % 4;
    const score = i % 17 === 0 ? 1010000 : Math.max(950000, baseScore - (i % 6000));
    const fc = score === 1010000 ? 'alljusticecritical' : score >= 1009000 ? 'alljustice' : score >= 1000000 ? 'fullcombo' : null;
    scores.push({
      id: songId,
      level_index: diff,
      score,
      full_combo: fc,
      full_chain: i % 31 === 0 ? 'fullchain2' : null,
      // Deliberate redundant/private bloat fields that MUST be stripped by structured sanitization
      song_name: 'RedundantTitle_' + songId,
      extra_private_field: 'MUST_BE_STRIPPED_' + i
    });
  }
  return scores;
}

// ---------------------------------------------------------------------------
// 1. End-to-End PKCE Handoff (workerd redirect:'error' guard, 3,000 scores,
//    3 sources, 1,500 trophies, 300 chars, privacy propagation, personal source
//    preservation, idempotent no-op re-login, and structured sanitization)
// ---------------------------------------------------------------------------
{
  const prodEnv = await initEnv(PROD_KEY, {
    PUBLIC_ORIGIN: PROD_ORIGIN,
    DEV_HANDOFF_TEST_ORIGIN: DEV_ORIGIN
  });
  const devEnv = await initEnv(DEV_KEY, {
    PUBLIC_ORIGIN: DEV_ORIGIN,
    DEV_REVISION: 'f'.repeat(40),
    PROD_MIRROR_ORIGIN: PROD_ORIGIN
  });
  const devApp = createDevWorker(worker);

  // Register a real production user with password, QQ, anonymous leaderboard privacy, todos, showcase, syncWriteLxns=true
  const regRes = await worker.fetch(new Request(PROD_ORIGIN + '/api/auth/register', {
    method: 'POST',
    headers: { Origin: PROD_ORIGIN, 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.0.0.1' },
    body: JSON.stringify({ username: 'alice_prod', password: 'ProdSecretPassword123', displayName: 'AliceProd' })
  }), prodEnv, { waitUntil() {} });
  assert.equal(regRes.status, 201);
  const prodCookie = extractCookie(regRes, 'chuni_session');
  const { user: prodUser } = await regRes.json();

  await prodEnv.DB.prepare('UPDATE users SET qq=?, preferences_json=? WHERE id=?')
    .bind('123456789', JSON.stringify({
      artTheme: 'sun',
      syncWriteLxns: true,
      leaderboard: { mode: 'anonymous', avatarId: 'mascot-0', hideLevel: true }
    }), prodUser.id).run();

  // Build 3 realistic production sources (3,000 scores + 300 chars + 1,500 trophies + private fields that must be stripped)
  const bigScores = makeLargeScores(3000, 1009100);
  const bigChars = Array.from({ length: 300 }, (_, i) => ({ id: 1000 + i, level: 1 + (i % 50), name: 'Chara_' + i, secretNote: 'STRIP_ME' }));
  const lxnsPayload = {
    player: {
      name: 'AliceInGame',
      rating: 16.92,
      rating_possession: 'rainbow',
      friend_code: '8888888888888',
      qq: '123456789',
      access_code: 'SECRET_CARD_999',
      level: 88,
      reborn_count: 2,
      character: { id: 1000, name: 'Chara_0', level: 50 }
    },
    scores: bigScores,
    recents: bigScores.slice(0, 50),
    characters: bigChars,
    bests: { bests: bigScores.slice(0, 30), new_bests: bigScores.slice(30, 50) },
    partial: false,
    meta: {
      provider: '落雪 LXNS',
      fishUser: 'secret_fish_name',
      rinnetUserId: 'rin-99999',
      version: 24527,
      readAt: '2026-12-17T00:00:00.000Z',
      cnRating: 16.92,
      cnOp: 112500.5,
      cnOpPct: 97.8
    }
  };
  const lxnsSummary = {
    player: { name: 'AliceInGame', rating: 16.92, rating_possession: 'rainbow', friend_code: '8888888888888', level: 88, reborn_count: 2, characterId: 1000, characterLevel: 50 },
    cnRating: 16.92, cnOp: 112500.5, cnOpPct: 97.8, scoreCount: bigScores.length, partial: false
  };
  const directPayload = {
    player: { name: 'AliceDirect', rating: 16.90, rating_possession: 'rainbow', friend_code: '8888888888888', level: 88, reborn_count: 2 },
    scores: makeLargeScores(800, 1008800),
    recents: [],
    partial: false,
    meta: { provider: 'DeepChuni 直连', version: 24527, readAt: '2026-12-16T00:00:00.000Z' }
  };
  const fishPayload = {
    player: { name: 'AliceFish', rating: 16.50, rating_possession: 'platina', friend_code: 'alice_fish_raw', level: 70 },
    scores: makeLargeScores(400, 1008000),
    recents: [],
    partial: false,
    meta: { provider: '水鱼查分器', fishUser: 'alice_fish_raw', version: 24527, readAt: '2026-12-15T00:00:00.000Z' }
  };
  const syncedTs = 1797283200000;
  await prodEnv.DB.batch([
    prodEnv.DB.prepare(
      "INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,summary_meta,preferences,source_tag,sample_eligible,synced_at,bound_at) VALUES(?,?,?,?,?,?,?,?,?,?,1,?,?)"
    ).bind('prod-src-1', prodUser.id, 'lxns', 'oauth', '8888888888888', 'SECRET_PROD_OAUTH_TOKEN_MUST_NEVER_LEAK', JSON.stringify(lxnsPayload), JSON.stringify(lxnsSummary), JSON.stringify({ board: 'rainbow', displayName: 'AliceInGame' }), 'cn_arcade', syncedTs, syncedTs),
    prodEnv.DB.prepare(
      "INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,summary_meta,preferences,source_tag,sample_eligible,synced_at,bound_at) VALUES(?,?,?,?,?,?,?,?,?,?,1,?,?)"
    ).bind('prod-src-2', prodUser.id, 'direct', 'direct', '8888888888888', 'SECRET_DIRECT_CRED', JSON.stringify(directPayload), JSON.stringify({ player: { name: 'AliceDirect', rating: 16.9 }, scoreCount: 800 }), JSON.stringify({ board: 'rainbow' }), 'cn_arcade', syncedTs - 1000, syncedTs - 1000),
    prodEnv.DB.prepare(
      "INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,summary_meta,preferences,source_tag,sample_eligible,synced_at,bound_at) VALUES(?,?,?,?,?,?,?,?,?,?,1,?,?)"
    ).bind('prod-src-3', prodUser.id, 'fish', 'fish', 'alice_fish_raw', 'SECRET_FISH_IMPORT_TOKEN', JSON.stringify(fishPayload), JSON.stringify({ player: { name: 'AliceFish', rating: 16.5 }, scoreCount: 400 }), JSON.stringify({ board: 'platina' }), 'cn_arcade', syncedTs - 2000, syncedTs - 2000),
    prodEnv.DB.prepare('UPDATE users SET active_source_id=? WHERE id=?').bind('prod-src-1', prodUser.id),
    prodEnv.DB.prepare('INSERT INTO user_todos(id,user_id,song_id,difficulty,target_type,target_value,status,note,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)')
      .bind('todo-1', prodUser.id, 106, 3, 'score', 1009000, 'pending', '冲SSS+', syncedTs, syncedTs),
    prodEnv.DB.prepare('INSERT INTO user_showcase199(user_id,handle,showcase_enabled,rival_enabled,bio,pinned_json,updated_at) VALUES(?,?,1,1,?,?,?)')
      .bind(prodUser.id, 'alice-showcase', '正式站签名', JSON.stringify([{ id: 103, level_index: 3, note: '代表作' }]), syncedTs)
  ]);

  // Seed 1,500 trophies on prod-src-1 via json_each
  const prodTrophies = Array.from({ length: 1500 }, (_, i) => [10000 + i, JSON.stringify({ id: 10000 + i, name: 'Trophy_' + i, color: 'gold' })]);
  await prodEnv.DB.prepare(
    "INSERT INTO source_trophies109(source_id,trophy_id,trophy) SELECT ?,json_extract(value,'$[0]'),json_extract(value,'$[1]') FROM json_each(?)"
  ).bind('prod-src-1', JSON.stringify(prodTrophies)).run();

  // Route dev's upstream fetch into in-memory prod worker AND strictly enforce workerd's redirect:'error' ban!
  const originalFetch = globalThis.fetch;
  let capturedUpstreamAuthHeaders = [];
  globalThis.fetch = async (input, init = {}) => {
    const redirectMode = init?.redirect ?? (input instanceof Request ? input.redirect : undefined);
    if (redirectMode === 'error') {
      throw new TypeError("workerd compat error: Invalid redirect value 'error'");
    }
    const req = input instanceof Request ? input : new Request(input, init);
    if (new URL(req.url).origin===PROD_ORIGIN) {
      assert.equal(req.redirect,'manual');
      capturedUpstreamAuthHeaders.push({
        url: req.url,
        cookie: req.headers.get('Cookie'),
        auth: req.headers.get('Authorization')
      });
      return worker.fetch(req, prodEnv, { waitUntil() {} });
    }
    return originalFetch(input, init);
  };

  try {
    // Dev cannot act as prod authorization server
    const devAuthBlocked = await worker.fetch(new Request(DEV_ORIGIN + '/dev-authorize?state=aaaaaaaaaaaaaaaa&code_challenge=' + 'b'.repeat(43) + '&code_challenge_method=S256'), { ...devEnv, DEV_SITE: '1' }, { waitUntil() {} });
    assert.equal(devAuthBlocked.status, 403);

    // Start handoff from dev (CSRF origin guard check first)
    const badStart = await devApp.fetch(new Request(DEV_ORIGIN + '/api/dev-handoff/start', {
      method: 'POST',
      headers: { Origin: 'https://evil.example', 'CF-Connecting-IP': '10.1.0.1' }
    }), devEnv, { waitUntil() {} });
    assert.equal(badStart.status, 403);

    const startRes = await devApp.fetch(new Request(DEV_ORIGIN + '/api/dev-handoff/start', {
      method: 'POST',
      headers: { Origin: DEV_ORIGIN, 'CF-Connecting-IP': '10.1.0.1' }
    }), devEnv, { waitUntil() {} });
    assert.equal(startRes.status, 303);
    const nonce = extractCookie(startRes, '__Host-dc_dev_handoff_nonce');
    assert.match(nonce, /^[a-f0-9]{64}$/);
    const authUrl = new URL(startRes.headers.get('Location'));
    const state = authUrl.searchParams.get('state');
    const challenge = authUrl.searchParams.get('code_challenge');

    // Consent page Referrer-Policy: same-origin + Origin: null rejected
    const unauthPage = await worker.fetch(new Request(authUrl.href), prodEnv, { waitUntil() {} });
    assert.equal(unauthPage.status, 200);
    assert.equal(unauthPage.headers.get('referrer-policy'), 'same-origin');

    const nullOriginRes = await worker.fetch(new Request(PROD_ORIGIN + '/dev-authorize', {
      method: 'POST',
      headers: { Origin: 'null', 'Content-Type': 'application/x-www-form-urlencoded', 'CF-Connecting-IP': '10.0.0.10' },
      body: new URLSearchParams({ intent: 'login', username: 'alice_prod', password: 'ProdSecretPassword123', state, code_challenge: challenge, code_challenge_method: 'S256' }).toString()
    }), prodEnv, { waitUntil() {} });
    assert.equal(nullOriginRes.status, 403);
    assert.equal((await nullOriginRes.json()).code, 'ORIGIN');

    const wrongPwdRes = await worker.fetch(new Request(PROD_ORIGIN + '/dev-authorize', {
      method: 'POST',
      headers: { Origin: PROD_ORIGIN, 'Content-Type': 'application/x-www-form-urlencoded', 'CF-Connecting-IP': '10.0.0.11' },
      body: new URLSearchParams({ intent: 'login', username: 'alice_prod', password: 'WrongPassword123', state, code_challenge: challenge, code_challenge_method: 'S256' }).toString()
    }), prodEnv, { waitUntil() {} });
    assert.equal(wrongPwdRes.status, 401);
    assert.equal(wrongPwdRes.headers.get('referrer-policy'), 'same-origin');

    const consentRes = await worker.fetch(new Request(authUrl.href, {
      headers: { Cookie: 'chuni_session=' + prodCookie }
    }), prodEnv, { waitUntil() {} });
    assert.equal(consentRes.status, 200);
    assert.equal(consentRes.headers.get('referrer-policy'), 'same-origin');
    const csrfCookie = extractCookie(consentRes, '__Host-dc_dev_auth_csrf');

    // Wrong CSRF rejected
    const badCsrfRes = await worker.fetch(new Request(PROD_ORIGIN + '/dev-authorize', {
      method: 'POST',
      headers: { Origin: PROD_ORIGIN, 'Content-Type': 'application/x-www-form-urlencoded', Cookie: `chuni_session=${prodCookie}; __Host-dc_dev_auth_csrf=${csrfCookie}`, 'CF-Connecting-IP': '10.0.0.2' },
      body: new URLSearchParams({ intent: 'approve', csrf: '0'.repeat(32), state, code_challenge: challenge, code_challenge_method: 'S256', include_scores: '1' }).toString()
    }), prodEnv, { waitUntil() {} });
    assert.equal(badCsrfRes.status, 403);
    assert.equal(badCsrfRes.headers.get('referrer-policy'), 'same-origin');

    // Valid approval -> single-use code -> bad PKCE burns code
    const approve1 = await worker.fetch(new Request(PROD_ORIGIN + '/dev-authorize', {
      method: 'POST',
      headers: { Origin: PROD_ORIGIN, 'Content-Type': 'application/x-www-form-urlencoded', Cookie: `chuni_session=${prodCookie}; __Host-dc_dev_auth_csrf=${csrfCookie}`, 'CF-Connecting-IP': '10.0.0.3' },
      body: new URLSearchParams({ intent: 'approve', csrf: csrfCookie, state, code_challenge: challenge, code_challenge_method: 'S256', include_scores: '1' }).toString()
    }), prodEnv, { waitUntil() {} });
    assert.equal(approve1.status, 303);
    const burnedCode = new URL(approve1.headers.get('Location')).searchParams.get('code');

    assert.equal((await worker.fetch(new Request(PROD_ORIGIN + '/api/dev-handoff/exchange', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.0.0.4' },
      body: JSON.stringify({ code: burnedCode, code_verifier: 'x'.repeat(50) })
    }), prodEnv, { waitUntil() {} })).status, 401);
    assert.equal((await worker.fetch(new Request(PROD_ORIGIN + '/api/dev-handoff/exchange', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.0.0.5' },
      body: JSON.stringify({ code: burnedCode, code_verifier: 'x'.repeat(50) })
    }), prodEnv, { waitUntil() {} })).status, 401);

    // Re-approve to complete full 3,000-score 3-source 1,500-trophy handoff!
    const approve2 = await worker.fetch(new Request(PROD_ORIGIN + '/dev-authorize', {
      method: 'POST',
      headers: { Origin: PROD_ORIGIN, 'Content-Type': 'application/x-www-form-urlencoded', Cookie: `chuni_session=${prodCookie}; __Host-dc_dev_auth_csrf=${csrfCookie}`, 'CF-Connecting-IP': '10.0.0.6' },
      body: new URLSearchParams({ intent: 'approve', csrf: csrfCookie, state, code_challenge: challenge, code_challenge_method: 'S256', include_scores: '1' }).toString()
    }), prodEnv, { waitUntil() {} });
    assert.equal(approve2.status, 303);
    const cbUrl2 = approve2.headers.get('Location');

    // Missing nonce cookie rejected
    const missingNonceCb = await devApp.fetch(new Request(cbUrl2), devEnv, { waitUntil() {} });
    assert.equal(missingNonceCb.status, 303);
    assert.match(missingNonceCb.headers.get('Location'), /authError=/);

    // Complete handoff callback
    const validCb = await devApp.fetch(new Request(cbUrl2, {
      headers: { Cookie: '__Host-dc_dev_handoff_nonce=' + nonce }
    }), devEnv, { waitUntil() {} });
    assert.equal(validCb.status, 303);
    assert.match(validCb.headers.get('Location'), /linked=prod-snapshot/);
    const devCookie = extractCookie(validCb, 'chuni_session');
    assert.match(devCookie, /^[a-f0-9]{64}$/);
    assert.notEqual(devCookie, prodCookie);

    // Verify all 3 sources, 3,000 indexed charts, 1,500 trophies, todos, showcase, AND structured sanitization!
    const devSess = await (await devApp.fetch(new Request(DEV_ORIGIN + '/api/session', {
      headers: { Cookie: 'chuni_session=' + devCookie }
    }), devEnv, { waitUntil() {} })).json();
    assert.equal(devSess.user.display_name, 'AliceProd');
    assert.equal(devSess.user.qq, null);
    assert.equal(devSess.user.admin_access, false);
    assert.equal(devSess.passwordLoginEnabled, false);
    assert.equal(devSess.sources.length, 3);
    assert.ok(devSess.sources.every(s => s.mode === 'prod-snapshot'));
    assert.ok(devSess.sources.every(s => s.friend_code.startsWith('snap-')), 'Snapshot friend_code must be opaque snap-* key');

    const devSources = (await devEnv.DB.prepare('SELECT id, provider, mode, friend_code, credentials, payload, summary_meta, sample_eligible, sample_opted_out FROM sources WHERE user_id=?').bind(devSess.user.id).all()).results;
    for (const s of devSources) {
      assert.equal(s.mode, 'prod-snapshot');
      assert.equal(s.sample_eligible, 0);
      assert.equal(s.sample_opted_out, 1);
      assert.ok(s.friend_code.startsWith('snap-'));
      // Verify ZERO raw sensitive identifiers or bloated fields survived sanitization
      for (const forbidden of ['SECRET_PROD_OAUTH_TOKEN', 'SECRET_DIRECT_CRED', 'SECRET_FISH_IMPORT_TOKEN', '8888888888888', 'alice_fish_raw', 'secret_fish_name', 'rin-99999', 'SECRET_CARD_999', '123456789', 'MUST_BE_STRIPPED', 'STRIP_ME', 'RedundantTitle_']) {
        assert.ok(!String(s.credentials).includes(forbidden), 'credentials leaked: ' + forbidden);
        assert.ok(!String(s.payload).includes(forbidden), 'payload leaked: ' + forbidden);
        assert.ok(!String(s.summary_meta || '').includes(forbidden), 'summary_meta leaked: ' + forbidden);
      }
      assert.ok(Buffer.byteLength(s.payload) < 1_700_000, 'Per-source payload fits well within D1 row budget');
    }

    const primaryDevSrc = devSources.find(s => s.provider === 'lxns');
    const chartCount = await devEnv.DB.prepare('SELECT COUNT(*) AS n FROM leaderboard_charts107 WHERE source_id=?').bind(primaryDevSrc.id).first();
    assert.equal(chartCount.n, 3000, 'All 3,000 scores must be indexed via json_each');
    const trophyCount = await devEnv.DB.prepare('SELECT COUNT(*) AS n FROM source_trophies109 WHERE source_id=?').bind(primaryDevSrc.id).first();
    assert.equal(trophyCount.n, 1500, 'All 1,500 trophies must be imported via json_each');
    assert.equal((await devEnv.DB.prepare('SELECT COUNT(*) AS n FROM user_todos WHERE user_id=?').bind(devSess.user.id).first()).n, 1);

    // Verify inherited prod privacy (anonymous) immediately applied on dev local leaderboard!
    const lbLocal = await (await devApp.fetch(new Request(DEV_ORIGIN + '/api/leaderboard?type=op&localOnly=1', {
      headers: { Cookie: 'chuni_session=' + devCookie }
    }), devEnv, { waitUntil() {} })).json();
    const myLbRow = lbLocal.rows.find(r => r.isMe);
    assert.ok(myLbRow, 'Mirrored user must appear on dev local OP leaderboard');
    assert.match(myLbRow.name, /【匿名】/, 'Inherited anonymous leaderboard privacy must take effect immediately');
    assert.equal(myLbRow.level, undefined, 'Inherited hideLevel must hide player level');

    // Now bind a REAL personal LXNS source on dev for the SAME user (with real personal token & friend_code)
    // and verify a subsequent prod handoff refresh NEVER overwrites it AND keeps it active!
    const personalSrcId = 'dev-personal-real-src';
    await devEnv.DB.prepare(
      "INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,summary_meta,preferences,source_tag,sample_eligible,synced_at,bound_at) VALUES(?,?,?,?,?,?,?,?,?,?,1,?,?)"
    ).bind(
      personalSrcId, devSess.user.id, 'lxns', 'personal', '8888888888888',
      'DEV_PERSONAL_REAL_TOKEN_SEALED',
      JSON.stringify({ player: { name: 'MyDevPersonal', rating: 17.01 }, scores: [], meta: {} }),
      JSON.stringify({ player: { name: 'MyDevPersonal', rating: 17.01 }, scoreCount: 0 }),
      '{}', 'cn_arcade', Date.now(), Date.now()
    ).run();
    await devEnv.DB.prepare('UPDATE users SET active_source_id=? WHERE id=?').bind(personalSrcId, devSess.user.id).run();

    // Plant a sentinel leaderboard_snapshots108 row to verify unchanged re-login does NOT clear cache!
    await devEnv.DB.prepare("INSERT OR REPLACE INTO leaderboard_snapshots108(cache_key,day_key,payload,updated_at) VALUES('sentinel:unchanged','2026-12-17','{}',?)")
      .bind(Date.now()).run();

    // Perform a second handoff refresh with UNCHANGED prod data
    const start2 = await devApp.fetch(new Request(DEV_ORIGIN + '/api/dev-handoff/start', {
      method: 'POST',
      headers: { Origin: DEV_ORIGIN, Cookie: 'chuni_session=' + devCookie, 'CF-Connecting-IP': '10.1.0.2' }
    }), devEnv, { waitUntil() {} });
    const nonce2 = extractCookie(start2, '__Host-dc_dev_handoff_nonce');
    const authUrl2 = new URL(start2.headers.get('Location'));
    const consent2 = await worker.fetch(new Request(authUrl2.href, { headers: { Cookie: 'chuni_session=' + prodCookie } }), prodEnv, { waitUntil() {} });
    const csrf2 = extractCookie(consent2, '__Host-dc_dev_auth_csrf');
    const approve3 = await worker.fetch(new Request(PROD_ORIGIN + '/dev-authorize', {
      method: 'POST',
      headers: { Origin: PROD_ORIGIN, 'Content-Type': 'application/x-www-form-urlencoded', Cookie: `chuni_session=${prodCookie}; __Host-dc_dev_auth_csrf=${csrf2}`, 'CF-Connecting-IP': '10.0.0.7' },
      body: new URLSearchParams({ intent: 'approve', csrf: csrf2, state: authUrl2.searchParams.get('state'), code_challenge: authUrl2.searchParams.get('code_challenge'), code_challenge_method: 'S256', include_scores: '1' }).toString()
    }), prodEnv, { waitUntil() {} });
    const validCb2 = await devApp.fetch(new Request(approve3.headers.get('Location'), {
      headers: { Cookie: 'chuni_session=' + devCookie + '; __Host-dc_dev_handoff_nonce=' + nonce2 }
    }), devEnv, { waitUntil() {} });
    assert.equal(validCb2.status, 303);
    assert.match(validCb2.headers.get('Location'), /linked=prod-snapshot/);

    // Assert personal real dev source is 100% intact AND still active!
    const personalCheck = await devEnv.DB.prepare('SELECT id, mode, credentials FROM sources WHERE id=?').bind(personalSrcId).first();
    assert.equal(personalCheck.mode, 'personal');
    assert.equal(personalCheck.credentials, 'DEV_PERSONAL_REAL_TOKEN_SEALED');
    const userActCheck = await devEnv.DB.prepare('SELECT active_source_id FROM users WHERE id=?').bind(devSess.user.id).first();
    assert.equal(userActCheck.active_source_id, personalSrcId, 'Refresh must not displace user active personal real source');

    // Assert unchanged refresh did NOT needlessly wipe leaderboard_snapshots108!
    const sentinel = await devEnv.DB.prepare("SELECT cache_key FROM leaderboard_snapshots108 WHERE cache_key='sentinel:unchanged'").first();
    assert.ok(sentinel, 'Unchanged refresh must not wipe leaderboard_snapshots108');

    // A failure after writing the first source must roll back users, indexes and sessions together.
    const originalSnapshot=JSON.parse(primaryDevSrc.payload);
    assert.equal(originalSnapshot.characters.length,300);
    assert.equal(devSess.sources.every(s=>!s.syncable && !s.sampleEligible),true);
    const draft=await devEnv.DB.prepare('SELECT showcase_enabled,rival_enabled FROM user_showcase199 WHERE user_id=?').bind(devSess.user.id).first();
    assert.equal(draft.showcase_enabled+draft.rival_enabled,0);
    assert.equal((await (await worker.fetch(new Request(PROD_ORIGIN+'/api/session',{headers:{Cookie:'chuni_session='+devCookie}}),prodEnv)).json()).user,null);
    const sync=await devApp.fetch(new Request(DEV_ORIGIN+'/api/sources/'+primaryDevSrc.id+'/sync',{method:'POST',headers:{Origin:DEV_ORIGIN,Cookie:'chuni_session='+devCookie},body:'{}'}),devEnv);
    assert.equal(sync.status,400);
    assert.equal((await sync.json()).code,'SNAPSHOT_ONLY');
    const pref=await devApp.fetch(new Request(DEV_ORIGIN+'/api/account/preferences',{method:'PUT',headers:{Origin:DEV_ORIGIN,Cookie:'chuni_session='+devCookie},body:JSON.stringify({syncWriteLxns:true})}),devEnv);
    assert.equal((await pref.json()).preferences.syncWriteLxns,false);
    const status=await (await devApp.fetch(new Request(DEV_ORIGIN+'/api/direct-sync/status',{headers:{Cookie:'chuni_session='+devCookie}}),devEnv)).json();
    assert.equal(status.lxnsWriteBackDisabled,true);
    assert.equal(status.syncWriteLxns,false);
    async function refresh(include=true){
      const start=await devApp.fetch(new Request(DEV_ORIGIN+'/api/dev-handoff/start',{method:'POST',headers:{Origin:DEV_ORIGIN}}),devEnv);
      const url=new URL(start.headers.get('location'));
      const consent=await worker.fetch(new Request(url,{headers:{Cookie:'chuni_session='+prodCookie}}),prodEnv);
      const csrf=extractCookie(consent,'__Host-dc_dev_auth_csrf');
      const approval=await worker.fetch(new Request(PROD_ORIGIN+'/dev-authorize',{method:'POST',headers:{Origin:PROD_ORIGIN,Cookie:`chuni_session=${prodCookie}; __Host-dc_dev_auth_csrf=${csrf}`},body:new URLSearchParams({...Object.fromEntries(url.searchParams),intent:'approve',csrf,include_scores:include?'1':'0'})}),prodEnv);
      assert.equal(approval.status,303);
      const cb=()=>devApp.fetch(new Request(approval.headers.get('Location'),{headers:{Cookie:'__Host-dc_dev_handoff_nonce='+extractCookie(start,'__Host-dc_dev_handoff_nonce')}}),devEnv);
      const r=await cb();
      assert.match((await cb()).headers.get('Location'),/STATE_EXPIRED/);
      return r.headers.get('Location');
    }
    const count=async()=> (await devEnv.DB.prepare('SELECT count(*) n FROM sessions').first()).n;
    const before=await count();
    await prodEnv.DB.prepare("UPDATE sources SET payload=json_set(payload,'$.scores[0].score',985432) WHERE id IN ('prod-src-1','prod-src-2')").run();
    await prodEnv.DB.prepare("DELETE FROM source_trophies109 WHERE source_id='prod-src-1'").run();
    await devEnv.DB.prepare("CREATE TRIGGER reject_second BEFORE UPDATE ON sources WHEN NEW.provider='direct' BEGIN SELECT RAISE(ABORT,'fixture'); END").run();
    assert.match(await refresh(),/IMPORT_FAILED/);
    assert.equal(await count(),before);
    const saved=async()=> (await devEnv.DB.prepare('SELECT payload FROM sources WHERE id=?').bind(primaryDevSrc.id).first()).payload;
    assert.equal(await saved(),primaryDevSrc.payload);
    await devEnv.DB.prepare('DROP TRIGGER reject_second').run();
    assert.match(await refresh(false),/linked=prod-snapshot/);
    assert.equal(await saved(),primaryDevSrc.payload);
    assert.match(await refresh(),/linked=prod-snapshot/);
    assert.equal(JSON.parse(await saved()).scores[0].score,985432);
    assert.equal((await devEnv.DB.prepare('SELECT count(*) n FROM source_trophies109 WHERE source_id=?').bind(primaryDevSrc.id).first()).n,0);
    assert.equal((await devEnv.DB.prepare('SELECT count(*) n FROM sources WHERE user_id=?').bind(devSess.user.id).first()).n,4);
    // Verify zero Cookies or Authorization headers ever forwarded to prod
    for (const call of capturedUpstreamAuthHeaders) {
      assert.equal(call.cookie, null);
      assert.equal(call.auth, null);
    }
  } finally {
    globalThis.fetch = originalFetch;
  }
}

// ---------------------------------------------------------------------------
// 2. Rate-Limit Isolation (25 distinct testers never block each other;
//    abusive single IP on /start IS throttled without spamming D1)
// ---------------------------------------------------------------------------
{
  const prodEnv = await initEnv(PROD_KEY, { PUBLIC_ORIGIN: PROD_ORIGIN, DEV_HANDOFF_TEST_ORIGIN: DEV_ORIGIN });
  const devEnv = await initEnv(DEV_KEY, { PUBLIC_ORIGIN: DEV_ORIGIN, DEV_REVISION: 'a'.repeat(40), PROD_MIRROR_ORIGIN: PROD_ORIGIN });
  const devApp = createDevWorker(worker);

  // 25 different testers submitting POST /dev-authorize from different IPs must NEVER hit a shared global 429!
  for (let i = 1; i <= 25; i++) {
    const r = await worker.fetch(new Request(PROD_ORIGIN + '/dev-authorize', {
      method: 'POST',
      headers: {
        Origin: PROD_ORIGIN,
        'Content-Type': 'application/x-www-form-urlencoded',
        'CF-Connecting-IP': `198.51.100.${i}`
      },
      body: new URLSearchParams({
        intent: 'approve',
        csrf: 'a'.repeat(32),
        state: 's'.repeat(24),
        code_challenge: 'c'.repeat(43),
        code_challenge_method: 'S256'
      }).toString()
    }), prodEnv, { waitUntil() {} });
    assert.notEqual(r.status, 429, `Distinct tester IP #${i} must not be globally rate-limited`);
  }

  // Single abusive IP calling POST /api/dev-handoff/start > 20 times gets throttled cleanly
  let gotThrottled = false;
  for (let i = 1; i <= 23; i++) {
    const r = await devApp.fetch(new Request(DEV_ORIGIN + '/api/dev-handoff/start', {
      method: 'POST',
      headers: { Origin: DEV_ORIGIN, 'CF-Connecting-IP': '203.0.113.99' }
    }), devEnv, { waitUntil() {} });
    assert.equal(r.status, 303);
    if (r.headers.get('Location')?.includes('START_RATE_LIMIT')) {
      gotThrottled = true;
      break;
    }
  }
  assert.equal(gotThrottled, true, 'Abusive single IP on /api/dev-handoff/start must be throttled');
  const stateRows = await devEnv.DB.prepare('SELECT COUNT(*) AS n FROM external_auth_states').first();
  assert.equal(stateRows.n, 20, 'Throttled /start requests must not write extra external_auth_states rows');
}

// ---------------------------------------------------------------------------
// 3. Explicit Non-Swallowed Callback Diagnostics (redirect / timeout / HTTP / runtime)
// ---------------------------------------------------------------------------
{
  const devEnv = await initEnv(DEV_KEY, { PUBLIC_ORIGIN: DEV_ORIGIN, DEV_REVISION: 'a'.repeat(40), PROD_MIRROR_ORIGIN: PROD_ORIGIN });
  const devApp = createDevWorker(worker);
  const originalFetch = globalThis.fetch;

  async function runCallbackScenario(mockFetch) {
    const s = await devApp.fetch(new Request(DEV_ORIGIN + '/api/dev-handoff/start', {
      method: 'POST',
      headers: { Origin: DEV_ORIGIN, 'CF-Connecting-IP': '192.0.2.' + Math.floor(Math.random() * 200 + 1) }
    }), devEnv, { waitUntil() {} });
    const nonce = extractCookie(s, '__Host-dc_dev_handoff_nonce');
    const st = new URL(s.headers.get('Location')).searchParams.get('state');
    globalThis.fetch = mockFetch;
    try {
      const cb = await devApp.fetch(new Request(`${DEV_ORIGIN}/api/dev-handoff/callback?code=${'a'.repeat(64)}&state=${encodeURIComponent(st)}`, {
        headers: { Cookie: '__Host-dc_dev_handoff_nonce=' + nonce }
      }), devEnv, { waitUntil() {} });
      return decodeURIComponent(cb.headers.get('Location') || '');
    } finally {
      globalThis.fetch = originalFetch;
    }
  }

  assert.match(await runCallbackScenario(async () => new Response(null, { status: 302, headers: { Location: 'https://evil.example' } })), /EXCHANGE_REDIRECT/);
  assert.match(await runCallbackScenario(async () => { const e = new Error('timed out'); e.name = 'TimeoutError'; throw e; }), /EXCHANGE_TIMEOUT/);
  assert.match(await runCallbackScenario(async () => { throw new TypeError('socket hangup'); }), /EXCHANGE_RUNTIME/);
  assert.match(await runCallbackScenario(async () => Response.json({ error: '服务器繁忙' }, { status: 503 })), /EXCHANGE_HTTP_503/);
  assert.match(await runCallbackScenario(async () => Response.json({ ok: false })), /EXCHANGE_BAD_PAYLOAD/);
}

// ---------------------------------------------------------------------------
// 4. Separate production and local rankings: homonyms, truncated tails, no invented ranks.
// ---------------------------------------------------------------------------
{
  const prodRows = [
    { rank: 1, tied: false, isMe: false, name: 'TopProdPlayer', sourceOrigin: 'lxns', board: 'rainbow', level: 99, op: 1900.5, opPct: 99.1, rating: 17.25 },
    { rank: 2, tied: false, isMe: false, name: 'AliceInGame', sourceOrigin: 'lxns', board: 'gold', level: 88, op: 1350.0, opPct: 96.0, rating: 16.40 },
    { rank: 3, tied: false, isMe: false, name: 'CommonName', sourceOrigin: 'fish', board: 'silver', level: 12, op: 1250.0, opPct: 95.0, rating: 16.20 },
    { rank: 4, tied: false, isMe: false, name: '大肥鹅【匿名】', sourceOrigin: 'lxns', board: 'platina', op: 1200.0, opPct: 94.0, rating: 16.10 }
  ];
  const localLb = {
    type: 'op',
    refreshedAt: 1797283200000,
    totalEligible: 3,
    rows: [
      { rank: 1, tied: false, isMe: true, name: 'AliceInGame', sourceOrigin: 'lxns', board: 'rainbow', level: 88, op: 1500.0, opPct: 97.5, rating: 16.55 },
      { rank: 2, tied: false, isMe: false, name: 'CommonName', sourceOrigin: 'direct', board: 'rainbow', level: 95, op: 1450.0, opPct: 97.2, rating: 16.80 },
      { rank: 3, tied: false, isMe: false, name: 'DevRivalAce', sourceOrigin: 'lxns', board: 'rainbow', level: 88, op: 1420.5, opPct: 98.42, rating: 16.85 }
    ],
    myStatus: { status: 'ranked', rank: 1, tied: false, inTop100: true, totalEligible: 3, entry: { name: 'AliceInGame', op: 1500.0 } }
  };

  const prod = { type:'op', sort:'op', myStatus:{status:'guest'}, refreshedAt:1797280000000, totalEligible:120, rows:prodRows };
  prod.rows.push({...prodRows[2],rank:5,op:1190});
  const merged = mergeLeaderboardPayloads(localLb,prod,'op','op');
  assert.equal(merged.mirrorSource,'prod-public');
  assert.deepEqual(merged.rows,prod.rows);
  assert.equal(merged.rows.filter(r=>r.name==='CommonName').length,2);
  assert.equal(merged.rows[1].board,'gold');
  assert.equal(merged.rows[1].rank,2);
  assert.equal(merged.totalEligible,120);
  assert.deepEqual(merged.myStatus,localLb.myStatus);
  assert.equal(mergeLeaderboardPayloads(localLb,{...prod,sort:'pct'},'op','op'),localLb);

  // Out-of-top-100 accuracy when prod has 950 players and returns top 100
  const fullTop100 = Array.from({ length: 100 }, (_, i) => ({
    rank: i + 1, tied: false, isMe: false, name: `ProdTop_${i + 1}`, sourceOrigin: 'lxns', board: 'rainbow', level: 90, op: 118000 - i * 10, opPct: 99 - i * 0.01, rating: 17.3 - i * 0.002
  }));
  const lowLocal = {
    type: 'op',
    totalEligible: 1,
    rows: [{ rank: 1, tied: false, isMe: true, name: 'LowDevTester', sourceOrigin: 'lxns', board: 'silver', level: 20, op: 5000, opPct: 40, rating: 14.5 }],
    myStatus: { status: 'ranked', rank: 1, tied: false, inTop100: true, totalEligible: 1, entry: { name: 'LowDevTester', op: 5000 } }
  };
  const mergedLow = mergeLeaderboardPayloads(lowLocal, {...prod,totalEligible:950,rows:fullTop100}, 'op', 'op');
  assert.equal(mergedLow.rows.length,100);
  assert.deepEqual(mergedLow.myStatus,lowLocal.myStatus);
  const tail={...lowLocal,totalEligible:180,myStatus:{...lowLocal.myStatus,inTop100:false,rank:150,totalEligible:180}};
  assert.equal(mergeLeaderboardPayloads(tail,prod,'op','op').myStatus.rank,150);
}

// ---------------------------------------------------------------------------
// 5. Mirrored Showcase Security Headers, Chart-Sheet Fallback, Virtual-ID
//    Social Protection & Mirror Throttling
// ---------------------------------------------------------------------------
{
  resetDevMirrorCachesForTest();
  const originalFetch = globalThis.fetch;
  const devApp = createDevWorker({
    fetch(req) {
      const p = new URL(req.url).pathname;
      if (p === '/u/prod-player' || p === '/api/chart-sheet/12/abc/mst.webp') {
        return new Response('Not found', { status: 404 });
      }
      return new Response('local');
    }
  });
  const env = { PUBLIC_ORIGIN: DEV_ORIGIN, DEV_REVISION: 'a'.repeat(40), PROD_MIRROR_ORIGIN: PROD_ORIGIN };

  globalThis.fetch = async (url) => {
    const s = String(url);
    if (s.endsWith('/u/prod-player')) {
      return new Response('<!doctype html><html><head><title>ProdPlayer</title></head><body>Hi</body></html>', {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8' }
      });
    }
    if (s.endsWith('/api/chart-sheet/12/abc/mst.webp')) {
      return new Response(new Uint8Array([82, 73, 70, 70]), {
        status: 200,
        headers: { 'Content-Type': 'image/webp' }
      });
    }
    return new Response('Not found', { status: 404 });
  };

  try {
    const scRes = await devApp.fetch(new Request(DEV_ORIGIN + '/u/prod-player'), env, {});
    assert.equal(scRes.status, 200);
    assert.equal(scRes.headers.get('x-frame-options'), 'DENY');
    assert.equal(scRes.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(scRes.headers.get('referrer-policy'), 'same-origin');
    assert.equal(scRes.headers.get('x-robots-tag'), 'noindex, nofollow');
    assert.match(scRes.headers.get('content-security-policy') || '', /script-src 'none'/);
    assert.match(await scRes.text(), /<title>【测试站镜像】ProdPlayer<\/title>/);

    const sheetRes = await devApp.fetch(new Request(DEV_ORIGIN + '/api/chart-sheet/12/abc/mst.webp'), env, {});
    assert.equal(sheetRes.status, 200);
    assert.equal(sheetRes.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(sheetRes.headers.get('x-deepchuni-mirror'), 'prod-chart-sheet');
  } finally {
    globalThis.fetch = originalFetch;
  }

  // R2-backed assets that fall back with HTTP 200 are mirrored; genuine local assets are not.
  {
    resetDevMirrorCachesForTest();
    const png={'Content-Type':'image/png','Cache-Control':'public,max-age=604800,immutable'};
    const assetApp=createDevWorker({fetch(req){
      const u=new URL(req.url);
      if(u.pathname==='/penguin-asset/base/face')return new Response('x',{headers:{'Content-Type':'image/png','X-Penguin-Placeholder':'1'}});
      if(u.pathname==='/penguin-asset/tex/body')return new Response('x',{headers:{'Content-Type':'image/webp'}});
      if(u.pathname==='/theme/character-900')return new Response('x',{headers:png});
      if(u.pathname==='/theme/character-901')return new Response('x',{headers:{...png,'Content-Type':'image/webp'}});
      if(u.pathname==='/theme/xvx-logo')return new Response('x',{headers:{'Content-Type':'image/png','Cache-Control':'public,max-age=604800'}});
      return new Response('Not found',{status:404});
    }});
    const seen=[];
    globalThis.fetch=async (url,opts)=>{
      seen.push(String(url));
      assert.equal(new Headers(opts.headers).has('Cookie'),false);
      return new Response(new Uint8Array([82,73,70,70]),{headers:{'Content-Type':'image/webp'}});
    };
    try {
      const get=p=>assetApp.fetch(new Request(DEV_ORIGIN+p,{headers:{Cookie:'local=only'}}),env,{});
      const face=await get('/penguin-asset/base/face?v=303&x=1');
      assert.equal(face.headers.get('x-deepchuni-mirror'),'prod-penguin');
      assert.equal(face.headers.get('content-type'),'image/webp');
      assert.equal(face.headers.get('x-penguin-placeholder'),null);
      const full=await get('/theme/character-900?v=258');
      assert.equal(full.headers.get('x-deepchuni-mirror'),'prod-avatar-art');
      assert.equal((await get('/theme/character-900?head=1')).headers.get('x-deepchuni-mirror'),'prod-avatar-art');
      assert.equal((await get('/theme/character-900?mid=1')).headers.get('x-deepchuni-mirror'),'prod-avatar-art');
      assert.deepEqual(seen,[PROD_ORIGIN+'/penguin-asset/base/face?v=303',PROD_ORIGIN+'/theme/character-900',
        PROD_ORIGIN+'/theme/character-900?head=1',PROD_ORIGIN+'/theme/character-900?mid=1']);
      for(const p of ['/penguin-asset/tex/body','/theme/character-901','/theme/xvx-logo','/theme/character-900?download=1']){
        const res=await get(p);
        assert.equal(res.headers.get('x-deepchuni-mirror'),null,p);
      }
      assert.equal(seen.length,4);
    } finally {globalThis.fetch=originalFetch;resetDevMirrorCachesForTest();}
  }

  const urls=[];
  globalThis.fetch=async (url,opts)=>{
    urls.push(String(url));
    assert.equal(new Headers(opts.headers).has('Cookie'),false);
    return Response.json({sampleCount:3,charts:[]});
  };
  try {
    const stats=await devApp.fetch(new Request(DEV_ORIGIN+'/api/community?ratingMin=16.55&ratingMax=16.65&fresh=1',{headers:{Cookie:'local=only'}}),env);
    assert.equal(stats.headers.get('x-deepchuni-mirror'),'prod-community');
    assert.equal(urls[0],PROD_ORIGIN+'/api/community?ratingMin=16.55&ratingMax=16.65');
    for(let i=1;i<=65;i++)await devApp.fetch(new Request(DEV_ORIGIN+'/api/community?version='+i),env);
    assert.ok(urls.length<=60);
  } finally {globalThis.fetch=originalFetch;resetDevMirrorCachesForTest();}
  // Virtual-ID social write protection
  const virtualId = PROD_POST_ID_OFFSET + 42;
  assert.equal((await devApp.fetch(new Request(`${DEV_ORIGIN}/api/feedbacks/${virtualId}/like`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: '{"liked":true}' }), env, {})).status, 403);
  assert.equal((await devApp.fetch(new Request(`${DEV_ORIGIN}/api/feedbacks/${virtualId}/comments`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"content":"hi"}' }), env, {})).status, 403);
  assert.equal((await devApp.fetch(new Request(`${DEV_ORIGIN}/api/announcements/${virtualId}/read`, { method: 'POST' }), env, {})).status, 200);
}

// ---------------------------------------------------------------------------
// 6. Supplementary Synthetic Seed Idempotency & Showcase/Privacy Coverage
// ---------------------------------------------------------------------------
{
  const devEnv = await initEnv(DEV_KEY, { PUBLIC_ORIGIN: DEV_ORIGIN, DEV_SITE: '1' });
  const seedSql = buildDevSeedSql();
  const stmts = seedSql.split('\n').map(s => s.trim()).filter(s => s && !s.startsWith('--'));
  for (let pass = 0; pass < 2; pass++) {
    for (const stmt of stmts) await devEnv.DB.prepare(stmt).run();
  }
  assert.equal((await devEnv.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE id LIKE 'dev-seed-%'").first()).n, 3);
  assert.equal((await devEnv.DB.prepare("SELECT COUNT(*) AS n FROM feedbacks WHERE submission_key LIKE 'dev-seed-%'").first()).n, 3);

  const scRes = await worker.fetch(new Request(DEV_ORIGIN + '/u/dev-rival-ace'), devEnv, { waitUntil() {} });
  assert.equal(scRes.status, 200);
  assert.match(await scRes.text(), /DevRivalAce/);
}

console.log('PASS dev site parity: workerd compat, 3000-score 3-source handoff, sanitization, personal-source preservation, rate limits, hybrid mirror & synthetic seed');
