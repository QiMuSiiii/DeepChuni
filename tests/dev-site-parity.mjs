import assert from 'node:assert/strict';
import { createDevWorker } from '../.github/dev/runtime.mjs';
import { mergeLeaderboardPayloads, PROD_POST_ID_OFFSET } from '../.github/dev/mirror.mjs';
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

// ---------------------------------------------------------------------------
// 1. End-to-End Production-to-Dev PKCE Handoff & Strict Privacy/Secret Isolation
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

  // Register a real production user with password, QQ, todos, showcase, syncWriteLxns=true, and a sealed LXNS source
  const regRes = await worker.fetch(new Request(PROD_ORIGIN + '/api/auth/register', {
    method: 'POST',
    headers: { Origin: PROD_ORIGIN, 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.0.0.1' },
    body: JSON.stringify({ username: 'alice_prod', password: 'ProdSecretPassword123', displayName: 'AliceProd' })
  }), prodEnv, { waitUntil() {} });
  assert.equal(regRes.status, 201);
  const prodCookie = extractCookie(regRes, 'chuni_session');
  assert.ok(prodCookie);
  const { user: prodUser } = await regRes.json();

  // Add private QQ number and syncWriteLxns=true on prod
  await prodEnv.DB.prepare('UPDATE users SET qq=?, preferences_json=? WHERE id=?')
    .bind('123456789', JSON.stringify({ artTheme: 'sun', syncWriteLxns: true, leaderboard: { mode: 'public', hideLevel: false } }), prodUser.id).run();

  // Insert a prod LXNS source containing a sensitive secret token in credentials
  const prodPayload = {
    player: { name: 'AliceInGame', rating: 16.42, rating_possession: 'rainbow', friend_code: '8888888888888', level: 77, reborn_count: 1 },
    scores: [
      { id: 103, song_name: 'エンドマークに希望と涙を添えて', level_index: 3, level: '15', score: 1009500, full_combo: 'alljustice', full_chain: null },
      { id: 106, song_name: '宛城、炎上！！', level_index: 3, level: '15', score: 1008200, full_combo: 'fullcombo', full_chain: null }
    ],
    recents: [],
    partial: false,
    meta: { provider: '落雪 LXNS', version: 24527, readAt: '2026-12-15T00:00:00.000Z' }
  };
  const prodSummary = { player: prodPayload.player, cnRating: 16.42, cnOp: 1350.5, cnOpPct: 97.1, scoreCount: 2, partial: false };
  await prodEnv.DB.prepare(
    "INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,summary_meta,preferences,source_tag,sample_eligible,synced_at,bound_at) VALUES(?,?,?,?,?,?,?,?,?,?,1,?,?)"
  ).bind(
    'prod-src-1', prodUser.id, 'lxns', 'oauth', '8888888888888',
    'SECRET_PROD_OAUTH_TOKEN_MUST_NEVER_LEAK',
    JSON.stringify(prodPayload), JSON.stringify(prodSummary),
    JSON.stringify({ board: 'rainbow', displayName: 'AliceInGame' }),
    'cn_arcade', Date.now(), Date.now()
  ).run();
  await prodEnv.DB.prepare('UPDATE users SET active_source_id=? WHERE id=?').bind('prod-src-1', prodUser.id).run();
  await prodEnv.DB.prepare(
    'INSERT INTO user_todos(id,user_id,song_id,difficulty,target_type,target_value,status,note,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)'
  ).bind('todo-1', prodUser.id, 106, 3, 'score', 1009000, 'pending', '冲SSS+', Date.now(), Date.now()).run();
  await prodEnv.DB.prepare(
    'INSERT INTO user_showcase199(user_id,handle,showcase_enabled,rival_enabled,bio,pinned_json,updated_at) VALUES(?,?,1,1,?,?,?)'
  ).bind(prodUser.id, 'alice-showcase', '正式站签名', JSON.stringify([{ id: 103, level_index: 3, note: '代表作' }]), Date.now()).run();

  // Route dev's upstream fetch(https://prod.test/...) directly into our in-memory prod worker!
  const originalFetch = globalThis.fetch;
  let capturedUpstreamAuthHeaders = [];
  globalThis.fetch = async (input, init = {}) => {
    const req = input instanceof Request ? input : new Request(input, init);
    if (req.url.startsWith(PROD_ORIGIN)) {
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
    // Step 1: Dev cannot act as prod authorization server
    const devAuthBlocked = await worker.fetch(new Request(DEV_ORIGIN + '/dev-authorize?state=aaaaaaaaaaaaaaaa&code_challenge=' + 'b'.repeat(43) + '&code_challenge_method=S256'), { ...devEnv, DEV_SITE: '1' }, { waitUntil() {} });
    assert.equal(devAuthBlocked.status, 403);

    // Step 2: Start handoff from dev (CSRF origin guard check first)
    const badStart = await devApp.fetch(new Request(DEV_ORIGIN + '/api/dev-handoff/start', {
      method: 'POST',
      headers: { Origin: 'https://evil.example' }
    }), devEnv, { waitUntil() {} });
    assert.equal(badStart.status, 403);

    const startRes = await devApp.fetch(new Request(DEV_ORIGIN + '/api/dev-handoff/start', {
      method: 'POST',
      headers: { Origin: DEV_ORIGIN }
    }), devEnv, { waitUntil() {} });
    assert.equal(startRes.status, 303);
    const nonce = extractCookie(startRes, 'dc_dev_handoff_nonce');
    assert.match(nonce, /^[a-f0-9]{32}$/);
    const authUrl = new URL(startRes.headers.get('Location'));
    assert.equal(authUrl.origin, PROD_ORIGIN);
    assert.equal(authUrl.pathname, '/dev-authorize');
    const state = authUrl.searchParams.get('state');
    const challenge = authUrl.searchParams.get('code_challenge');

    // Step 3: Consent page on prod (unauthenticated renders login prompt; authenticated renders consent + CSRF cookie)
    // Referrer-Policy MUST be same-origin (matching server.js security headers) so real browsers send
    // a non-null Origin header on native HTML form POSTs instead of failing originGuard() with 403 ORIGIN.
    const unauthPage = await worker.fetch(new Request(authUrl.href), prodEnv, { waitUntil() {} });
    assert.equal(unauthPage.status, 200);
    assert.equal(unauthPage.headers.get('referrer-policy'), 'same-origin');
    assert.match(await unauthPage.text(), /登录正式站并继续授权/);

    // Strict originGuard() must still reject Origin: null on POST /dev-authorize
    const nullOriginRes = await worker.fetch(new Request(PROD_ORIGIN + '/dev-authorize', {
      method: 'POST',
      headers: {
        Origin: 'null',
        'Content-Type': 'application/x-www-form-urlencoded',
        'CF-Connecting-IP': '10.0.0.10'
      },
      body: new URLSearchParams({ intent: 'login', username: 'alice_prod', password: 'ProdSecretPassword123', state, code_challenge: challenge, code_challenge_method: 'S256' }).toString()
    }), prodEnv, { waitUntil() {} });
    assert.equal(nullOriginRes.status, 403);
    assert.equal((await nullOriginRes.json()).code, 'ORIGIN');

    // Wrong password error page must also keep Referrer-Policy: same-origin for subsequent retry POST
    const wrongPwdRes = await worker.fetch(new Request(PROD_ORIGIN + '/dev-authorize', {
      method: 'POST',
      headers: {
        Origin: PROD_ORIGIN,
        'Content-Type': 'application/x-www-form-urlencoded',
        'CF-Connecting-IP': '10.0.0.11'
      },
      body: new URLSearchParams({ intent: 'login', username: 'alice_prod', password: 'WrongPassword123', state, code_challenge: challenge, code_challenge_method: 'S256' }).toString()
    }), prodEnv, { waitUntil() {} });
    assert.equal(wrongPwdRes.status, 401);
    assert.equal(wrongPwdRes.headers.get('referrer-policy'), 'same-origin');

    const consentRes = await worker.fetch(new Request(authUrl.href, {
      headers: { Cookie: 'chuni_session=' + prodCookie }
    }), prodEnv, { waitUntil() {} });
    assert.equal(consentRes.status, 200);
    assert.equal(consentRes.headers.get('referrer-policy'), 'same-origin');
    const consentHtml = await consentRes.text();
    assert.match(consentHtml, /AliceProd/);
    assert.match(consentHtml, /同意并授权登录测试站/);
    const csrfCookie = extractCookie(consentRes, 'dc_dev_auth_csrf');
    assert.match(csrfCookie, /^[a-f0-9]{32}$/);
    assert.ok(consentHtml.includes(`name="csrf" value="${csrfCookie}"`));

    // Step 4: Wrong CSRF rejected on POST /dev-authorize (and error page still keeps same-origin)
    const badCsrfRes = await worker.fetch(new Request(PROD_ORIGIN + '/dev-authorize', {
      method: 'POST',
      headers: {
        Origin: PROD_ORIGIN,
        'Content-Type': 'application/x-www-form-urlencoded',
        Cookie: `chuni_session=${prodCookie}; dc_dev_auth_csrf=${csrfCookie}`,
        'CF-Connecting-IP': '10.0.0.2'
      },
      body: new URLSearchParams({ intent: 'approve', csrf: '0'.repeat(32), state, code_challenge: challenge, code_challenge_method: 'S256', include_scores: '1' }).toString()
    }), prodEnv, { waitUntil() {} });
    assert.equal(badCsrfRes.status, 403);
    assert.equal(badCsrfRes.headers.get('referrer-policy'), 'same-origin');

    // Step 5: Valid approval issues 1-time code and redirects ONLY to hardcoded dev callback
    const approveRes = await worker.fetch(new Request(PROD_ORIGIN + '/dev-authorize', {
      method: 'POST',
      headers: {
        Origin: PROD_ORIGIN,
        'Content-Type': 'application/x-www-form-urlencoded',
        Cookie: `chuni_session=${prodCookie}; dc_dev_auth_csrf=${csrfCookie}`,
        'CF-Connecting-IP': '10.0.0.3'
      },
      body: new URLSearchParams({ intent: 'approve', csrf: csrfCookie, state, code_challenge: challenge, code_challenge_method: 'S256', include_scores: '1' }).toString()
    }), prodEnv, { waitUntil() {} });
    assert.equal(approveRes.status, 303);
    const cbUrl = new URL(approveRes.headers.get('Location'));
    assert.equal(cbUrl.origin, DEV_ORIGIN);
    assert.equal(cbUrl.pathname, '/api/dev-handoff/callback');
    const code = cbUrl.searchParams.get('code');
    assert.match(code, /^[a-f0-9]{64}$/);

    // Step 6: Verify wrong PKCE verifier fails AND burns the single-use code (using a separate approval)
    const badExchange = await worker.fetch(new Request(PROD_ORIGIN + '/api/dev-handoff/exchange', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.0.0.4' },
      body: JSON.stringify({ code, code_verifier: 'x'.repeat(50) })
    }), prodEnv, { waitUntil() {} });
    assert.equal(badExchange.status, 401);
    // Code is burned now — even a second attempt gets 401
    const replayExchange = await worker.fetch(new Request(PROD_ORIGIN + '/api/dev-handoff/exchange', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.0.0.5' },
      body: JSON.stringify({ code, code_verifier: 'x'.repeat(50) })
    }), prodEnv, { waitUntil() {} });
    assert.equal(replayExchange.status, 401);

    // Re-approve once to complete full callback with valid PKCE verifier
    const approve2 = await worker.fetch(new Request(PROD_ORIGIN + '/dev-authorize', {
      method: 'POST',
      headers: {
        Origin: PROD_ORIGIN,
        'Content-Type': 'application/x-www-form-urlencoded',
        Cookie: `chuni_session=${prodCookie}; dc_dev_auth_csrf=${csrfCookie}`,
        'CF-Connecting-IP': '10.0.0.6'
      },
      body: new URLSearchParams({ intent: 'approve', csrf: csrfCookie, state, code_challenge: challenge, code_challenge_method: 'S256', include_scores: '1' }).toString()
    }), prodEnv, { waitUntil() {} });
    assert.equal(approve2.status, 303);
    const cbUrl2 = approve2.headers.get('Location');

    // Step 7: Login CSRF protection on dev callback (missing nonce cookie rejected)
    const missingNonceCb = await devApp.fetch(new Request(cbUrl2), devEnv, { waitUntil() {} });
    assert.equal(missingNonceCb.status, 303);
    assert.match(missingNonceCb.headers.get('Location'), /authError=/);

    // Step 8: Valid callback with nonce cookie completes login + snapshot import!
    const validCb = await devApp.fetch(new Request(cbUrl2, {
      headers: { Cookie: 'dc_dev_handoff_nonce=' + nonce }
    }), devEnv, { waitUntil() {} });
    assert.equal(validCb.status, 303);
    assert.match(validCb.headers.get('Location'), /linked=prod-snapshot/);
    const devCookie = extractCookie(validCb, 'chuni_session');
    assert.match(devCookie, /^[a-f0-9]{64}$/);
    assert.notEqual(devCookie, prodCookie);

    // Step 9: Deep security & data-parity audit on devEnv.DB!
    const devSessionRes = await devApp.fetch(new Request(DEV_ORIGIN + '/api/session', {
      headers: { Cookie: 'chuni_session=' + devCookie }
    }), devEnv, { waitUntil() {} });
    const devSession = await devSessionRes.json();
    assert.equal(devSession.user.display_name, 'AliceProd');
    assert.equal(devSession.user.qq, null, 'Production QQ must never be copied to dev');
    assert.equal(devSession.user.admin_access, false, 'Production admin access must never carry over');
    assert.equal(devSession.passwordLoginEnabled, false, 'Mirrored dev account must not share prod password');
    assert.equal(devSession.sources.length, 1);
    assert.equal(devSession.sources[0].mode, 'prod-snapshot');

    const devUserRow = await devEnv.DB.prepare('SELECT password_hash, password_login_enabled, qq, preferences_json FROM users WHERE id=?').bind(devSession.user.id).first();
    const prodUserRow = await prodEnv.DB.prepare('SELECT password_hash FROM users WHERE id=?').bind(prodUser.id).first();
    assert.notEqual(devUserRow.password_hash, prodUserRow.password_hash);
    assert.equal(devUserRow.password_login_enabled, 0);
    assert.equal(devUserRow.qq, null);
    assert.equal(JSON.parse(devUserRow.preferences_json).syncWriteLxns, false);

    // Verify prod credentials NEVER entered dev DB
    const devSrcRow = await devEnv.DB.prepare('SELECT id, mode, credentials, payload FROM sources WHERE user_id=?').bind(devSession.user.id).first();
    assert.equal(devSrcRow.mode, 'prod-snapshot');
    assert.ok(!String(devSrcRow.credentials).includes('SECRET_PROD_OAUTH_TOKEN'));
    assert.ok(!String(devSrcRow.payload).includes('SECRET_PROD_OAUTH_TOKEN'));
    assert.equal(JSON.parse(devSrcRow.payload).scores.length, 2);

    // Verify prod-snapshot source returns friendly guidance if user clicks sync
    const syncSnapRes = await devApp.fetch(new Request(DEV_ORIGIN + '/api/sources/' + devSrcRow.id + '/sync', {
      method: 'POST',
      headers: { Origin: DEV_ORIGIN, Cookie: 'chuni_session=' + devCookie, 'Content-Type': 'application/json' },
      body: '{}'
    }), devEnv, { waitUntil() {} });
    assert.equal(syncSnapRes.status, 400);
    assert.equal((await syncSnapRes.json()).code, 'SNAPSHOT_ONLY');

    // Verify dev session cookie is rejected by prod (independent sessions)
    const crossProdSess = await worker.fetch(new Request(PROD_ORIGIN + '/api/session', {
      headers: { Cookie: 'chuni_session=' + devCookie }
    }), prodEnv, { waitUntil() {} });
    assert.equal((await crossProdSess.json()).user, null);

    // Verify dev direct-sync status & preference kill-switch for syncWriteLxns
    const prefRes = await devApp.fetch(new Request(DEV_ORIGIN + '/api/account/preferences', {
      method: 'PUT',
      headers: { Origin: DEV_ORIGIN, Cookie: 'chuni_session=' + devCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ syncWriteLxns: true })
    }), devEnv, { waitUntil() {} });
    assert.equal(prefRes.status, 200);
    assert.equal((await prefRes.json()).preferences.syncWriteLxns, false);

    const dsStatusRes = await devApp.fetch(new Request(DEV_ORIGIN + '/api/direct-sync/status', {
      headers: { Cookie: 'chuni_session=' + devCookie }
    }), devEnv, { waitUntil() {} });
    const dsStatus = await dsStatusRes.json();
    assert.equal(dsStatus.lxnsWriteBackDisabled, true);
    assert.equal(dsStatus.syncWriteLxns, false);

    // Verify todos & showcase copied cleanly
    const devTodoCount = await devEnv.DB.prepare('SELECT COUNT(*) AS n FROM user_todos WHERE user_id=?').bind(devSession.user.id).first();
    assert.equal(devTodoCount.n, 1);
    const devShowcaseRes = await devApp.fetch(new Request(DEV_ORIGIN + '/u/alice-showcase'), devEnv, { waitUntil() {} });
    assert.equal(devShowcaseRes.status, 200);
    assert.match(await devShowcaseRes.text(), /AliceInGame/);

    // Verify zero Cookies or Authorization headers were ever forwarded to prod during mirror/exchange
    for (const call of capturedUpstreamAuthHeaders) {
      assert.equal(call.cookie, null, 'Must never forward Cookie to prod: ' + call.url);
      assert.equal(call.auth, null, 'Must never forward Authorization to prod: ' + call.url);
    }
  } finally {
    globalThis.fetch = originalFetch;
  }
}

// ---------------------------------------------------------------------------
// 2. Hybrid Leaderboard Merge (Real Public + Local Dev Overlay + Privacy + Dedup)
// ---------------------------------------------------------------------------
{
  const prodLb = {
    type: 'op',
    refreshedAt: 1797280000000,
    totalEligible: 120,
    rows: [
      { rank: 1, tied: false, isMe: false, name: 'TopProdPlayer', board: 'rainbow', op: 1900.5, opPct: 99.1, rating: 17.25 },
      { rank: 2, tied: false, isMe: false, name: 'AliceInGame', board: 'gold', op: 1350.0, opPct: 96.0, rating: 16.40 },
      { rank: 3, tied: false, isMe: false, name: '大肥鹅【匿名】', board: 'platina', op: 1200.0, opPct: 94.0, rating: 16.10 }
    ]
  };
  const localLb = {
    type: 'op',
    refreshedAt: 1797283200000,
    totalEligible: 2,
    rows: [
      { rank: 1, tied: false, isMe: true, name: 'AliceInGame', board: 'rainbow', op: 1500.0, opPct: 97.5, rating: 16.55 },
      { rank: 2, tied: false, isMe: false, name: 'DevRivalAce', board: 'rainbow', op: 1420.5, opPct: 98.42, rating: 16.85 }
    ],
    myStatus: { status: 'ranked', rank: 1, tied: false, inTop100: true, totalEligible: 2, entry: { name: 'AliceInGame', op: 1500.0 } }
  };

  const merged = mergeLeaderboardPayloads(localLb, prodLb, 'op', 'op');
  assert.equal(merged.mirrorSource, 'prod+dev');
  // AliceInGame deduplicated (local rainbow 1500 wins over prod gold 1350!)
  assert.equal(merged.rows.length, 4);
  assert.deepEqual(merged.rows.map(r => r.name), ['TopProdPlayer', 'AliceInGame', 'DevRivalAce', '大肥鹅【匿名】']);
  assert.equal(merged.rows[1].board, 'rainbow');
  assert.equal(merged.rows[1].rank, 2);
  assert.equal(merged.rows[1].isMe, true);
  assert.equal(merged.myStatus.rank, 2);
  assert.equal(merged.myStatus.inTop100, true);
  assert.equal(merged.totalEligible, 121);
}

// ---------------------------------------------------------------------------
// 3. Mirrored Social Post Read-Only Protection (Virtual ID Namespace)
// ---------------------------------------------------------------------------
{
  const devApp = createDevWorker({ fetch: () => new Response('local') });
  const env = { PUBLIC_ORIGIN: DEV_ORIGIN, DEV_REVISION: 'a'.repeat(40) };
  const virtualId = PROD_POST_ID_OFFSET + 42;

  const likeBlocked = await devApp.fetch(new Request(`${DEV_ORIGIN}/api/feedbacks/${virtualId}/like`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ liked: true })
  }), env, {});
  assert.equal(likeBlocked.status, 403);

  const commentBlocked = await devApp.fetch(new Request(`${DEV_ORIGIN}/api/feedbacks/${virtualId}/comments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content: 'hello' })
  }), env, {});
  assert.equal(commentBlocked.status, 403);

  const annReadOk = await devApp.fetch(new Request(`${DEV_ORIGIN}/api/announcements/${virtualId}/read`, {
    method: 'POST'
  }), env, {});
  assert.equal(annReadOk.status, 200);
}

// ---------------------------------------------------------------------------
// 4. Supplementary Synthetic Seed Idempotency & Showcase/Privacy Coverage
// ---------------------------------------------------------------------------
{
  const devEnv = await initEnv(DEV_KEY, { PUBLIC_ORIGIN: DEV_ORIGIN, DEV_SITE: '1' });
  const seedSql = buildDevSeedSql();
  // Run seed TWICE to prove idempotency
  const stmts = seedSql.split('\n').map(s => s.trim()).filter(s => s && !s.startsWith('--'));
  for (let pass = 0; pass < 2; pass++) {
    for (const stmt of stmts) {
      await devEnv.DB.prepare(stmt).run();
    }
  }
  const userCount = await devEnv.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE id LIKE 'dev-seed-%'").first();
  assert.equal(userCount.n, 3);
  const fbCount = await devEnv.DB.prepare("SELECT COUNT(*) AS n FROM feedbacks WHERE submission_key LIKE 'dev-seed-%'").first();
  assert.equal(fbCount.n, 3);

  const scRes = await worker.fetch(new Request(DEV_ORIGIN + '/u/dev-rival-ace'), devEnv, { waitUntil() {} });
  assert.equal(scRes.status, 200);
  assert.match(await scRes.text(), /DevRivalAce/);

  const edgeScRes = await worker.fetch(new Request(DEV_ORIGIN + '/u/dev-edge-ui'), devEnv, { waitUntil() {} });
  assert.equal(edgeScRes.status, 200);
  assert.match(await edgeScRes.text(), /测试边界超长玩家昵称_EdgeCase_01/);
}

console.log('PASS dev site parity, PKCE handoff, hybrid mirror & synthetic seed');
