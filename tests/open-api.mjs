import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import workerApp from '../worker/index.js';

function makeD1(sqlite) {
  const mkStmt = (sql, args = []) => ({
    bind(...b) { return mkStmt(sql, b); },
    async first() { return sqlite.prepare(sql).get(...args) ?? null; },
    async all() { return { results: sqlite.prepare(sql).all(...args) }; },
    async run() { const r = sqlite.prepare(sql).run(...args); return { success: true, meta: { changes: r.changes, last_row_id: r.lastInsertRowid } }; }
  });
  return {
    prepare(sql) { return mkStmt(sql); },
    async batch(stmts) { const out = []; for (const s of stmts) out.push(await s.run()); return out; }
  };
}

// ---------------------------------------------------------------------------
// Part 1: Open API v1 Public + Personal Auth Lifecycle + Scope Enforcement
// ---------------------------------------------------------------------------
async function testOpenApiServer() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(`
    CREATE TABLE users (id TEXT PRIMARY KEY, username TEXT UNIQUE, display_name TEXT, password_hash TEXT, password_salt TEXT, password_login_enabled INTEGER DEFAULT 1, qq TEXT, active_source_id TEXT, preferences_json TEXT, created_at INTEGER);
    CREATE TABLE sessions (token_hash TEXT PRIMARY KEY, user_id TEXT, expires_at INTEGER, created_at INTEGER);
    CREATE TABLE identities (user_id TEXT, provider TEXT, provider_user_id TEXT, PRIMARY KEY(user_id, provider));
    CREATE TABLE sources (id TEXT PRIMARY KEY, user_id TEXT, provider TEXT, mode TEXT, friend_code TEXT, encrypted_token TEXT, summary_meta TEXT, source_tag TEXT, sample_eligible INTEGER DEFAULT 1, sample_opted_out INTEGER DEFAULT 0, payload TEXT, preferences TEXT, synced_at INTEGER);
    CREATE TABLE source_health (source_id TEXT PRIMARY KEY, status TEXT, attempted_at INTEGER, succeeded_at INTEGER, error_code TEXT, error_message TEXT);
    CREATE TABLE source_trophies109 (source_id TEXT, trophy_id INTEGER, trophy TEXT, PRIMARY KEY(source_id, trophy_id));
    CREATE TABLE source_snapshots (id INTEGER PRIMARY KEY AUTOINCREMENT, source_id TEXT, recorded_at INTEGER, summary TEXT, changes TEXT);
    CREATE TABLE user_todos (id TEXT PRIMARY KEY, user_id TEXT, song_id INTEGER, difficulty INTEGER, target_type TEXT, target_value INTEGER, note TEXT, status TEXT, baseline_score INTEGER, baseline_combo TEXT, resolved_score INTEGER, resolved_at INTEGER, created_at INTEGER, updated_at INTEGER, UNIQUE(user_id, song_id, difficulty));
    CREATE TABLE qq_bot_contexts149 (qq_id TEXT PRIMARY KEY, spec TEXT, page INTEGER, total_pages INTEGER, expires_at INTEGER);
    CREATE TABLE user_showcase199 (user_id TEXT PRIMARY KEY, handle TEXT UNIQUE, showcase_enabled INTEGER DEFAULT 0, rival_enabled INTEGER DEFAULT 0, bio TEXT, pinned_json TEXT, updated_at INTEGER);
    CREATE TABLE samples (sample_key TEXT PRIMARY KEY, source_id TEXT, version INTEGER, rating REAL, rating_band INTEGER, submitted_at INTEGER);
    CREATE TABLE sample_charts (sample_key TEXT, song_id INTEGER, difficulty INTEGER, score INTEGER, rank TEXT, lamp TEXT, in_best INTEGER);
    CREATE TABLE read_cache99 (cache_key TEXT PRIMARY KEY, generation TEXT, payload TEXT, expires_at INTEGER, created_at INTEGER);
  `);

  const now = Date.now();
  const userId = 'u-228-test-0001';
  const sessionToken = 'a'.repeat(64);
  const sessionHash = createHash('sha256').update(sessionToken).digest('hex');
  const srcId = '11111111-2222-4333-8444-555555555555';
  const payload = {
    player: {
      name: 'API_Tester',
      rating: 16.85,
      level: 88,
      reborn_count: 2,
      friend_code: '123456789012345',
      trophy: { id: 9001, name: 'Test Trophy', color: 'platina' },
      character: { id: 11300, name: '七海 あおい', level: 55 }
    },
    scores: [
      { id: 1045, level_index: 3, score: 1009500, full_combo: 'alljustice', clear: true },
      { id: 2001, level_index: 3, score: 1008200, full_combo: 'fullcombo', clear: true },
      { id: 1045, level_index: 2, score: 1010000, full_combo: 'alljusticecritical', clear: true },
      { id: 3, level_index: 3, score: 1008000, full_combo: 'fullcombo', full_chain: 'fullchain', clear: 'failed' }
    ],
    recents: [{ id: 1045, level_index: 3, score: 1009500, play_time: '2026-12-07 00:10:00' }],
    characters: [{ id: 11300, name: '七海 あおい', level: 55 }, { id: 10010, name: 'チュウニペンギン', level: 25 }]
  };

  sqlite.prepare('INSERT INTO users(id,username,display_name,active_source_id,created_at) VALUES(?,?,?,?,?)').run(userId, 'apitester', 'API Tester', srcId, now);
  sqlite.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(sessionHash, userId, now + 86400_000, now);
  sqlite.prepare('INSERT INTO sources(id,user_id,provider,mode,friend_code,encrypted_token,source_tag,payload,preferences,synced_at) VALUES(?,?,?,?,?,?,?,?,?,?)')
    .run(srcId, userId, 'direct', 'direct-cloud226', '123456789012345', 'SUPER_SECRET_NEVER_EXPOSE', 'cn_arcade', JSON.stringify(payload), '{}', now);
  sqlite.prepare('INSERT INTO source_trophies109(source_id,trophy_id,trophy) VALUES(?,?,?)').run(srcId, 9001, JSON.stringify({ id: 9001, name: 'Test Trophy', color: 'platina' }));
  sqlite.prepare('INSERT INTO source_snapshots(source_id,recorded_at,summary,changes) VALUES(?,?,?,?)').run(srcId, now, JSON.stringify({ rating: 16.85, op: 50000 }), JSON.stringify([{ id: 1045, diff: 3, delta: 1200 }]));
  sqlite.prepare('INSERT INTO user_showcase199(user_id,handle,showcase_enabled,rival_enabled,bio,pinned_json,updated_at) VALUES(?,?,1,1,?,?,?)')
    .run(userId, 'apitester', 'Hello Open API!', '[]', now);

  const env = { DB: makeD1(sqlite), SESSION_SECRET: 'test-secret-228-at-least-32-characters', PUBLIC_ORIGIN: 'https://deepchuni.xyz' };
  const ctx = { waitUntil() {} };
  const cookieHeaders = { Cookie: 'chuni_session=' + sessionToken };

  // 1. CORS Preflight
  const optRes = await workerApp.fetch(new Request('https://deepchuni.xyz/api/v1/songs', { method: 'OPTIONS' }), env, ctx);
  assert.equal(optRes.status, 204);
  assert.equal(optRes.headers.get('access-control-allow-origin'), '*');

  // 2. Public Discovery, OpenAPI spec, Docs HTML (strict CSP: zero inline script/onclick)
  const docsRes = await workerApp.fetch(new Request('https://deepchuni.xyz/api-docs'), env, ctx);
  assert.equal(docsRes.status, 200);
  const docsHtml = await docsRes.text();
  assert.ok(docsHtml.includes('DeepChuni Open API v1'));
  assert.ok(!/<script(?![^>]*\bsrc=)[^>]*>/i.test(docsHtml), '/api-docs must NOT have inline <script>!');
  assert.ok(!/\bonclick=/i.test(docsHtml), '/api-docs must NOT have onclick= attributes!');

  const docsJsRes = await workerApp.fetch(new Request('https://deepchuni.xyz/api-docs.js'), env, ctx);
  assert.equal(docsJsRes.status, 200);

  for (const ep of [
    '/api/v1',
    '/api/v1/openapi.json',
    '/api/v1/songs?region=cn&limit=5',
    '/api/v1/songs/1045?includeIntel=1',
    '/api/v1/aliases?songId=1045',
    '/api/v1/fitted-constants?limit=5',
    '/api/v1/constant-history',
    '/api/v1/constant-history?songId=1045&difficulty=3',
    '/api/v1/deleted-songs',
    '/api/v1/courses',
    '/api/v1/maps',
    '/api/v1/trophies?q=ALL%20JUSTICE&limit=5',
    '/api/v1/characters?limit=5',
    '/api/v1/stories',
    '/api/v1/stories/metaverse/Cross-the-Verse/larva',
    '/api/v1/external-stats/chunisupport?band=ALL',
    '/api/v1/external-stats/chunirec',
    '/api/v1/player/apitester'
  ]) {
    const r = await workerApp.fetch(new Request('https://deepchuni.xyz' + ep), env, ctx);
    assert.equal(r.status, 200, `Public endpoint failed: ${ep} => ${r.status}`);
    assert.equal(r.headers.get('access-control-allow-origin'), '*');
    const j = await r.json();
    if (ep === '/api/v1/stories/metaverse/Cross-the-Verse/larva') {
      assert.equal(j.story.episodes.length, 8, 'Open API Larva story must have 8 episodes');
    }
    if (ep === '/api/v1/openapi.json') {
      assert.equal(j.openapi, '3.1.0');
      assert.ok(j.paths['/api/v1/me/b50']);
    }
  }

  // 2b. Fitted constants must expose the published v221 table (m + src), not an empty legacy charts map.
  const fittedRes = await workerApp.fetch(new Request('https://deepchuni.xyz/api/v1/fitted-constants?limit=5'), env, ctx);
  assert.equal(fittedRes.status, 200);
  const fittedJson = await fittedRes.json();
  assert.ok(fittedJson.meta?.totalCharts > 0, `Fitted constants table is empty: ${JSON.stringify(fittedJson.meta)}`);
  assert.ok(fittedJson.total > 0, 'Fitted constants rows are empty');
  assert.ok(fittedJson.charts.every(row => typeof row.site === 'number' && typeof row.ext === 'number' && typeof row.hyb === 'number'), 'Fitted constants must expose decimal site/ext/hyb');
  const fittedOne = await (await workerApp.fetch(new Request('https://deepchuni.xyz/api/v1/fitted-constants?songId=3&difficulty=3'), env, ctx)).json();
  assert.equal(fittedOne.total, 1, 'Fitted constants songId/difficulty filter must return exactly one row');
  assert.ok(fittedOne.charts[0].site > 5 && fittedOne.charts[0].site < 20, 'Fitted constant decimal scale is invalid');

  // 3. Unauthenticated & tampered personal calls must be rejected (401)
  const unauthRes = await workerApp.fetch(new Request('https://deepchuni.xyz/api/v1/me'), env, ctx);
  assert.equal(unauthRes.status, 401);
  const badKeyRes = await workerApp.fetch(new Request('https://deepchuni.xyz/api/v1/me', { headers: { Authorization: 'Bearer dc_api_invalid.sig' } }), env, ctx);
  assert.equal(badKeyRes.status, 401);

  // 4. Issue Read-Only Personal API Key via session cookie
  const st0 = await (await workerApp.fetch(new Request('https://deepchuni.xyz/api/open-api/key', { headers: cookieHeaders }), env, ctx)).json();
  assert.equal(st0.hasKey, false);

  const issueRes1 = await workerApp.fetch(new Request('https://deepchuni.xyz/api/open-api/key', {
    method: 'POST',
    headers: { ...cookieHeaders, 'Content-Type': 'application/json' },
    body: JSON.stringify({ allowTodoWrite: false })
  }), env, ctx);
  assert.equal(issueRes1.status, 201);
  const issued1 = await issueRes1.json();
  assert.ok(issued1.apiKey.startsWith('dc_api_'));

  // 5. Call ALL personal read endpoints with Bearer AND X-API-Key
  const bearerHdr = { Authorization: 'Bearer ' + issued1.apiKey };
  const xKeyHdr = { 'X-API-Key': issued1.apiKey };

  const meData = await (await workerApp.fetch(new Request('https://deepchuni.xyz/api/v1/me', { headers: bearerHdr }), env, ctx)).json();
  assert.equal(meData.ok, true);
  assert.equal(meData.user.username, 'apitester');

  const srcRes = await workerApp.fetch(new Request('https://deepchuni.xyz/api/v1/me/sources', { headers: xKeyHdr }), env, ctx);
  const srcText = await srcRes.text();
  assert.ok(!srcText.includes('SUPER_SECRET_NEVER_EXPOSE'), 'Must NEVER leak encrypted_token!');
  const srcData = JSON.parse(srcText);
  assert.equal(srcData.sources.length, 1);

  for (const ep of [
    '/api/v1/me/scores',
    '/api/v1/me/b50',
    '/api/v1/me/b50?fitted=1',
    '/api/v1/me/op',
    '/api/v1/me/recents',
    '/api/v1/me/trophies',
    '/api/v1/me/characters',
    '/api/v1/me/growth',
    '/api/v1/me/growth?kind=latest',
    '/api/v1/me/todos'
  ]) {
    const r = await workerApp.fetch(new Request('https://deepchuni.xyz' + ep, { headers: bearerHdr }), env, ctx);
    assert.equal(r.status, 200, `Personal endpoint failed: ${ep} => ${r.status}`);
    const j = await r.json();
    assert.equal(j.ok, true);
    if (ep === '/api/v1/me/characters') assert.equal(j.characters.length, 2);
    if (ep === '/api/v1/me/trophies') assert.ok(j.trophies.length >= 1);
    if (ep === '/api/v1/me/b50') {
      const all = [...j.bests, ...j.newBests];
      assert.ok(all.some(x => x.songId === 3 && x.difficulty === 3), `/me/b50 must list rated charts: ${JSON.stringify(j).slice(0, 300)}`);
      assert.ok(Number.isFinite(j.rating) && j.rating > 0);
    }
    if (ep === '/api/v1/me/scores') {
      const row = j.scores.find(x => x.songId === 3 && x.difficulty === 3);
      assert.ok(row && typeof row.fittedConstant === 'number' && row.fittedConstant > 5 && row.fittedConstant < 20, `/me/scores must expose decimal fittedConstant: ${JSON.stringify(row)}`);
      assert.equal(row.clear, 'failed');
      assert.equal(row.cleared, false, 'LXNS clear "failed" is not a clear');
      assert.equal(row.fullChain, 'fullchain');
      assert.equal(j.scores.find(x => x.songId === 1045 && x.difficulty === 3)?.cleared, true);
    }
  }

  // 6. Read-only key must be blocked from writing todos (403 INSUFFICIENT_SCOPE)
  const deniedWrite = await workerApp.fetch(new Request('https://deepchuni.xyz/api/v1/me/todos', {
    method: 'POST',
    headers: { ...bearerHdr, 'Content-Type': 'application/json' },
    body: JSON.stringify({ songId: 1045, difficulty: 3, targetType: 'score', targetValue: 1009000 })
  }), env, ctx);
  assert.equal(deniedWrite.status, 403);

  // 7. Rotate key with todos:write => old key immediately 401, new key can POST & DELETE todo
  const issued2 = await (await workerApp.fetch(new Request('https://deepchuni.xyz/api/open-api/key', {
    method: 'POST',
    headers: { ...cookieHeaders, 'Content-Type': 'application/json' },
    body: JSON.stringify({ allowTodoWrite: true })
  }), env, ctx)).json();
  assert.notEqual(issued2.apiKey, issued1.apiKey);

  const oldKeyBlocked = await workerApp.fetch(new Request('https://deepchuni.xyz/api/v1/me', { headers: bearerHdr }), env, ctx);
  assert.equal(oldKeyBlocked.status, 401);

  const newHdr = { Authorization: 'Bearer ' + issued2.apiKey, 'Content-Type': 'application/json' };
  const addTodoRes = await workerApp.fetch(new Request('https://deepchuni.xyz/api/v1/me/todos', {
    method: 'POST',
    headers: newHdr,
    body: JSON.stringify({ songId: 1045, difficulty: 3, targetType: 'score', targetValue: 1009000, note: 'API test' })
  }), env, ctx);
  assert.equal(addTodoRes.status, 201);
  const added = await addTodoRes.json();
  assert.ok(added.id);

  const delTodoRes = await workerApp.fetch(new Request('https://deepchuni.xyz/api/v1/me/todos/' + added.id, {
    method: 'DELETE',
    headers: { Authorization: 'Bearer ' + issued2.apiKey }
  }), env, ctx);
  assert.equal(delTodoRes.status, 200);

  // 8. Revoke key => immediately 401
  const revRes = await workerApp.fetch(new Request('https://deepchuni.xyz/api/open-api/key', { method: 'DELETE', headers: cookieHeaders }), env, ctx);
  assert.equal(revRes.status, 200);
  const revokedBlocked = await workerApp.fetch(new Request('https://deepchuni.xyz/api/v1/me', { headers: { Authorization: 'Bearer ' + issued2.apiKey } }), env, ctx);
  assert.equal(revokedBlocked.status, 401);

  console.log('PASS Part 1: Open API v1 public (18 endpoints), personal auth (12 endpoints), scope guard, rotation & revocation all passed!');
}

await testOpenApiServer();
