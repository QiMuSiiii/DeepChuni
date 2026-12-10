import assert from 'node:assert/strict';
import fs from 'node:fs';
// Conditional unlock rules can be switched off in src/domain.js (v266); unlock-only checks follow the switch.
const UNLOCK_ON = /const CONDITIONAL_UNLOCK_ENABLED=true/.test(fs.readFileSync('src/domain.js', 'utf8'));
import vm from 'node:vm';
import worker from '../worker/index.js';
import { localDB } from '../scripts/local-db.mjs';

const DB = localDB(':memory:');
const env = {
  DB,
  DATA_KEY: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
  PASSWORD_PEPPER: 'test-pepper-board259'
};

// Load pure helpers for unit assertions
const src = fs.readFileSync('worker/index.js', 'utf8')
  .replace(/\bexport\s+default\b/, 'const __d =')
  .replace(/\bexport\s+async\s+function\b/g, 'async function')
  .replace(/\bexport\s+function\b/g, 'function')
  .replace(/\bexport\s+const\b/g, 'const');
const sb = vm.createContext({
  console, URL, URLSearchParams, Request, Response, Headers, TextEncoder, TextDecoder,
  Blob, FormData, AbortController, AbortSignal, crypto, fetch, setTimeout, clearTimeout,
  atob, btoa, structuredClone, CompressionStream, DecompressionStream
});
vm.runInContext(src + '\nglobalThis.__b259={computeEarnedPossessionBoard108,chartOPLocked,buildPlayedOPContext180,releaseLocked,RELEASE_SCHEDULE,fn:resolveLeaderboardBoard108,ensureCnStandardCatalog107,computeCnStandardMetrics107,sourceSummaryMetaWithRating108,recomputeAfterRelease265,releaseEpoch};', sb);
const t = sb.__b259;

// 1. computeEarnedPossessionBoard108: rating condition on every MAS/ULT chart (not only OP%)
{
  const mk = (score, extra = {}) => ({ level_index: 3, constant: 15.0, played: true, score, ...extra });
  const base = Array.from({ length: 10 }, () => mk(1010000));
  // All charts 1010k + OP 100% => rainbow
  assert.equal(t.computeEarnedPossessionBoard108(base, 100, 17.5, 24527), 'rainbow');
  // Same OP%, but one purple chart only 995k (below SSS 1007.5k) => cannot be rainbow
  const lowOne = base.map((r, i) => i === 0 ? mk(995000) : r);
  assert.notEqual(t.computeEarnedPossessionBoard108(lowOne, 99.9, 17.5, 24527), 'rainbow', 'one low purple chart downgrades rainbow');
  // Unplayed newly unlocked chart breaks the "all charts" condition -> none
  const unplayed = [...base, { level_index: 4, constant: 15.0, played: false, score: null, opLocked: false }];
  assert.equal(t.computeEarnedPossessionBoard108(unplayed, 99.9, 17.5, 24527), 'none', 'unplayed MAS/ULT chart revokes board');
  // Locked chart is excluded from the requirement
  const lockedExtra = [...base, { level_index: 4, constant: 15.0, played: false, score: null, opLocked: true }];
  assert.equal(t.computeEarnedPossessionBoard108(lockedExtra, 100, 17.5, 24527), 'rainbow', 'locked chart is ignored');
}

// 2. Leaderboard board cap uses the verified earned board
{
  assert.equal(t.fn('rainbow', 'rainbow', 100, 17.5, 'none'), 'none', 'stale rainbow capped to verified none');
  assert.equal(t.fn('gold', 'gold', 100, 17.5, 'silver'), 'silver', 'gold capped to verified silver');
  assert.equal(t.fn('rainbow', 'rainbow', 100, 17.5, 'rainbow'), 'rainbow', 'verified rainbow kept');
  assert.equal(t.fn('gold', 'gold', 97.4, 17.5, 'rainbow'), 'silver', 'OP% cap still applies without earned data');
  assert.equal(t.fn('none', 'rainbow', 100, 17.5, 'rainbow'), 'none', 'manual lower preference respected');
}

// 2b. Regression: the CN chart map must carry maxOp, otherwise cnOpPct is null and every
// verified board collapses to "none" (the v259/v260 mass board revocation).
{
  const { chartMap, maxOp } = await t.ensureCnStandardCatalog107(env);
  assert.ok(maxOp > 0, 'CN theoretical max OP must be positive, got ' + maxOp);
  const scores = [];
  for (const c of chartMap.values()) {
    if (c.opLocked) continue;
    scores.push({ id: c.id, level_index: c.level_index, score: 1010000, full_combo: 'alljusticecritical' });
  }
  const metrics = await t.computeCnStandardMetrics107(scores, {}, env);
  assert.ok(metrics.cnOpMax > 0, 'computeCnStandardMetrics107 cnOpMax > 0');
  assert.ok(metrics.cnOpPct >= 99.5, 'full-score cnOpPct >= 99.5, got ' + metrics.cnOpPct);
  assert.equal(metrics.earnedBoard, 'rainbow', 'complete 1010k dataset earns rainbow');
  // Deleted songs must be removed from BOTH the numerator and the denominator.
  const withDeleted = scores.concat([{ id: 2823, level_index: 3, score: 1010000, full_combo: 'alljusticecritical' }]);
  const deletedMetrics = await t.computeCnStandardMetrics107(withDeleted, {}, env);
  assert.equal(deletedMetrics.cnOp, metrics.cnOp, 'deleted song does not add to OP numerator');
  assert.equal(deletedMetrics.cnOpMax, metrics.cnOpMax, 'deleted song does not add to OP denominator');
}

// 2d. v265: default-locked content played above 950,000 counts in BOTH numerator and maximum
// (same as the homepage); untouched locked content stays out; cnOpMaxBase is the catalog maximum.
if (UNLOCK_ON)
{
  const { chartMap, maxOp } = await t.ensureCnStandardCatalog107(env);
  const locked = [...chartMap.values()].find(c => c.defaultLocked && c.level_index === 3 && Number.isFinite(c.constant));
  assert.ok(locked, 'CN catalog has a default-locked MASTER chart');
  const base = await t.computeCnStandardMetrics107([], {}, env);
  assert.equal(base.cnOpMax, maxOp, 'no scores: maximum equals catalog maximum');
  assert.equal(base.cnOpMaxBase, maxOp);
  const played = await t.computeCnStandardMetrics107([{ id: locked.id, level_index: 3, score: 1007500, full_combo: 'fullcombo' }], {}, env);
  assert.ok(played.cnOp > 0, 'auto-unlocked chart adds OP');
  assert.ok(played.cnOpMax > maxOp, 'auto-unlocked song adds its maximum');
  assert.equal(played.cnOpMaxBase, maxOp);
  const low = await t.computeCnStandardMetrics107([{ id: locked.id, level_index: 3, score: 900000 }], {}, env);
  assert.equal(low.cnOp, 0, 'locked chart at or below 950,000 stays out');
  assert.equal(low.cnOpMax, maxOp);
}

// 2e. v265: hourly release recompute walks every verified source once per release epoch.
{
  const store = new Map();
  const r2 = { async get(k) { return store.has(k) ? { text: async () => store.get(k) } : null; }, async put(k, v) { store.set(k, String(v)); } };
  const now = Date.parse('2026-12-10T07:00:00+08:00');
  const seed = await t.recomputeAfterRelease265({ ...env, SOCIAL_IMAGES: r2 }, now - 86400000);
  assert.equal(seed.seeded, true, 'first run only records the epoch');
  const first = await t.recomputeAfterRelease265({ ...env, SOCIAL_IMAGES: r2 }, now, { batch: 5 });
  assert.equal(first.ok, true);
  assert.equal(first.done, true, 'epoch change recomputes every source');
  assert.equal(first.epoch, t.releaseEpoch('cn', now));
  assert.notEqual(seed.epoch, first.epoch, 'the 12.10 07:00 go-live changes the epoch');
  const again = await t.recomputeAfterRelease265({ ...env, SOCIAL_IMAGES: r2 }, now + 3600000);
  assert.equal(again.skipped, true, 'same epoch is not recomputed twice');
}

// 2c. A partial/incomplete source may not destroy the upstream board or persist earnedBoard.
{
  const payload = { player: { name: 'Partial', rating: 17.0, rating_possession: 'rainbow' }, scores: [], partial: true, meta: {} };
  const metaStr = await t.sourceSummaryMetaWithRating108('direct', 'direct-cloud226', 'partial1', payload, {}, env);
  const meta = JSON.parse(metaStr);
  assert.equal(payload.player.rating_possession, 'rainbow', 'partial sync keeps upstream board');
  assert.equal(meta.earnedBoard ?? null, null, 'partial sync does not persist earnedBoard=none');
  const lxnsPayload = { player: { name: 'LXNS', rating: 17.0, rating_possession: 'rainbow' }, scores: [{ id: 2870, level_index: 3, score: 1010000 }], meta: {} };
  await t.sourceSummaryMetaWithRating108('lxns', 'oauth', 'lxns1', lxnsPayload, {}, env);
  assert.equal(lxnsPayload.player.rating_possession, 'rainbow', 'lxns upstream possession is never overwritten by local verification');
}

// 3. Release lock helper boundaries
{
  const rel = t.RELEASE_SCHEDULE.find(r => r.id === 'cn-2026-12-10');
  assert.ok(rel && rel.unlockAt === Date.parse('2026-12-10T07:00:00+08:00'), 'unlockAt is 2026-12-10 07:00 +08:00');
  assert.equal(t.releaseLocked(rel, Date.parse('2026-12-09T12:00:00+08:00')), true, 'locked on 12-09');
  assert.equal(t.releaseLocked(rel, Date.parse('2026-12-10T06:59:59+08:00')), true, 'locked at 06:59:59');
  assert.equal(t.releaseLocked(rel, Date.parse('2026-12-10T07:00:00+08:00')), false, 'unlocked at 07:00');
}

// 4. HTTP: verify-board recomputes from raw payload and persists earnedBoard to summary_meta
{
  const now = Date.now();
  await DB.prepare('INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at,active_source_id,preferences_json) VALUES(?,?,?,?,?,?,?,?)')
    .bind('u-board259', 'board259', 'Board Tester', 'h', 's', now, 's-board259', '{}').run();
  // One purple chart at 990k: upstream claims gold but real data only proves S+ tier at best.
  const payload = {
    player: { name: 'Board Tester', rating: 17.0, rating_possession: 'rainbow' },
    scores: [103, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((id, i) => ({ id: 100 + i, level_index: 3, score: i === 0 ? 990000 : 1010000, full_combo: 'alljusticecritical' })),
    meta: { provider: '落雪', readAt: new Date(now).toISOString() }
  };
  await DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,summary_meta,synced_at) VALUES(?,?, 'lxns','oauth',?,'{}',?,?,?)")
    .bind('s-board259', 'u-board259', '2590001', JSON.stringify(payload), JSON.stringify({ player: { name: 'Board Tester', rating: 17.0, rating_possession: 'rainbow' } }), now).run();
  // Simulate an already-owned title so re-equipping it does not re-run the ownership check.
  await DB.prepare('UPDATE sources SET preferences=? WHERE id=?')
    .bind(JSON.stringify({ board: 'rainbow', trophyId: 7694, trophyDisplay: { id: 7694, name: 'Tribute of AMAZON' } }), 's-board259').run();
  const tok = 'c'.repeat(64);
  const hashBuf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(tok));
  const tokHash = Array.from(new Uint8Array(hashBuf), b => b.toString(16).padStart(2, '0')).join('');
  await DB.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)').bind(tokHash, 'u-board259', now + 3600000).run();
  const res = await worker.fetch(new Request('https://deepchuni.xyz/api/sources/s-board259/verify-board', {
    method: 'POST',
    headers: { Cookie: 'chuni_session=' + tok, Origin: 'https://deepchuni.xyz' }
  }), env);
  assert.equal(res.status, 200, 'verify-board returns 200');
  const data = await res.json();
  assert.equal(data.ok, true);
  assert.notEqual(data.board, 'rainbow', 'stale rainbow must not survive verification');
  assert.ok(['none', 'silver', 'gold', 'platina'].includes(data.board), 'verified board is within data-proven tiers: ' + data.board);
  const row = await DB.prepare('SELECT summary_meta FROM sources WHERE id=?').bind('s-board259').first();
  const meta = JSON.parse(row.summary_meta);
  assert.equal(meta.earnedBoard, data.board, 'earnedBoard persisted to summary_meta');

  // 4b. Saving a title with a stale higher board must NOT be rejected ("该底板尚未解锁" regression)
  const saveTrophy = await worker.fetch(new Request('https://deepchuni.xyz/api/sources/s-board259/preferences', {
    method: 'PATCH',
    headers: { Cookie: 'chuni_session=' + tok, Origin: 'https://deepchuni.xyz', 'Content-Type': 'application/json' },
    body: JSON.stringify({ board: 'rainbow', trophyId: 7694 })
  }), env);
  const saveTrophyBody = await saveTrophy.json().catch(() => ({}));
  assert.equal(saveTrophy.status, 200, 'trophy save with stale rainbow board succeeds, got ' + saveTrophy.status + ' ' + JSON.stringify(saveTrophyBody).slice(0, 160));
  assert.equal(saveTrophyBody.preferences?.trophyId, 7694, 'trophy persisted');
  assert.notEqual(saveTrophyBody.preferences?.board, 'rainbow', 'stale board clamped instead of blocking the save');

  // 4c. Partial payload without board (trophy-only) must also succeed
  const saveOnlyTrophy = await worker.fetch(new Request('https://deepchuni.xyz/api/sources/s-board259/preferences', {
    method: 'PATCH',
    headers: { Cookie: 'chuni_session=' + tok, Origin: 'https://deepchuni.xyz', 'Content-Type': 'application/json' },
    body: JSON.stringify({ trophyId: 7694 })
  }), env);
  assert.equal(saveOnlyTrophy.status, 200, 'trophy-only PATCH without board succeeds');

  // 4c2. The board returned by verify-board must be exactly what the save accepts (no silent revert)
  const saveVerified = await worker.fetch(new Request('https://deepchuni.xyz/api/sources/s-board259/preferences', {
    method: 'PATCH',
    headers: { Cookie: 'chuni_session=' + tok, Origin: 'https://deepchuni.xyz', 'Content-Type': 'application/json' },
    body: JSON.stringify({ board: data.board, trophyId: 7694 })
  }), env);
  const saveVerifiedBody = await saveVerified.json().catch(() => ({}));
  assert.equal(saveVerified.status, 200, 'PATCH with verify-board result succeeds');
  assert.equal(saveVerifiedBody.preferences?.board, data.board, 'selected verified board is not reverted to none');

  // 4d. Manual unlock of a Ver.CN1.40 song must be accepted (catalog validation includes scheduled releases)
  const saveUnlock = await worker.fetch(new Request('https://deepchuni.xyz/api/sources/s-board259/preferences', {
    method: 'PATCH',
    headers: { Cookie: 'chuni_session=' + tok, Origin: 'https://deepchuni.xyz', 'Content-Type': 'application/json' },
    body: JSON.stringify({ opUnlockedSongs: [2870], board: 'none' })
  }), env);
  const saveUnlockBody = await saveUnlock.json().catch(() => ({}));
  assert.equal(saveUnlock.status, 200, 'manual unlock of 12.10 song 2870 succeeds, got ' + saveUnlock.status + ' ' + JSON.stringify(saveUnlockBody).slice(0, 160));
  assert.deepEqual(saveUnlockBody.preferences?.opUnlockedSongs, [2870], 'opUnlockedSongs persisted');
  // And a genuinely unknown song id is still rejected
  const badUnlock = await worker.fetch(new Request('https://deepchuni.xyz/api/sources/s-board259/preferences', {
    method: 'PATCH',
    headers: { Cookie: 'chuni_session=' + tok, Origin: 'https://deepchuni.xyz', 'Content-Type': 'application/json' },
    body: JSON.stringify({ opUnlockedSongs: [99999999], board: 'none' })
  }), env);
  assert.equal(badUnlock.status, 400, 'unknown song id still rejected');
}

// 5. A partial-only account must keep its upstream board (incomplete data cannot revoke it)
{
  const now = Date.now();
  await DB.prepare('INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at,active_source_id,preferences_json) VALUES(?,?,?,?,?,?,?,?)')
    .bind('u-partial259', 'partial259', 'Partial Tester', 'h', 's', now, 's-partial259', '{}').run();
  const payload = {
    player: { name: 'Partial Tester', rating: 17.0, rating_possession: 'rainbow' },
    scores: [{ id: 2870, level_index: 3, score: 1010000 }],
    partial: true,
    meta: { provider: '直连' }
  };
  await DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,summary_meta,synced_at) VALUES(?,?, 'direct','direct-cloud226',?,'{}',?,?,?)")
    .bind('s-partial259', 'u-partial259', 'partial1', JSON.stringify(payload), JSON.stringify({ player: { rating_possession: 'rainbow' } }), now).run();
  const tok = 'd'.repeat(64);
  const hashBuf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(tok));
  const tokHash = Array.from(new Uint8Array(hashBuf), b => b.toString(16).padStart(2, '0')).join('');
  await DB.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)').bind(tokHash, 'u-partial259', now + 3600000).run();
  const res = await worker.fetch(new Request('https://deepchuni.xyz/api/sources/s-partial259/verify-board', {
    method: 'POST',
    headers: { Cookie: 'chuni_session=' + tok, Origin: 'https://deepchuni.xyz' }
  }), env);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.board, 'rainbow', 'partial-only account keeps its upstream board');
  assert.equal(data.earned, null, 'partial-only verification reports unknown, not none');
  const row = await DB.prepare('SELECT summary_meta FROM sources WHERE id=?').bind('s-partial259').first();
  assert.equal(JSON.parse(row.summary_meta).earnedBoard ?? null, null, 'partial verification does not persist earnedBoard=none');
}

console.log('v259 CN 12.10 hard-lock / 07:00 auto-unlock + per-chart possession board verification PASSED');
