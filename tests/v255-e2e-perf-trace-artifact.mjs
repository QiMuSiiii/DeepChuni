// Tests v255 end-to-end single-image latency optimizations & unified traceId instrumentation:
//  1. Gzip request body decompression + HMAC wire-byte verification on POST /v1/render
//  2. X-Render-Response-Mode: artifact-ref + RAM-only MemoryArtifactStore + GET /v1/artifacts/:id
//     (loopback X-Artifact-Token auth, proxy-header rejection 403, Worker HMAC auth)
//  3. LocalAssetServer RAM LRU + Cache-Control immutable + chartle shared cache key
//  4. ChromiumRenderPool granular monotonic timings + duplicate __dcRenderSyncAssets skip
//  5. Worker qq220PartnerEvent local-artifact fast-path + traceId/perf propagation + async R2 backfill
//  6. Worker qq132Player metaOnly skipping s.payload D1 reads + qq255CompactScores field preservation
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { createRenderService } from '../services/render-node/server.mjs';
import { signRenderRequest } from '../services/render-node/auth.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const workerMod = await import('../worker/index.js');
const worker = workerMod.default;

function makeMockDb(fixtures = {}) {
  const queries = [];
  const receipts = new Set();
  return {
    queries,
    prepare(sql) {
      const s = String(sql);
      return {
        bind(...args) {
          return {
            async first() {
              queries.push({ sql: s, args });
              if (s.includes('FROM qq_bot_contexts149')) {
                const k = String(args[0] || '');
                if (k.startsWith('profile_card236:')) return fixtures.profileCard || null;
                return null;
              }
              if (s.includes('FROM qq_bot_links132')) {
                return fixtures.link || null;
              }
              if (s.includes('FROM users WHERE id=')) {
                return fixtures.user || null;
              }
              if (s.includes('FROM sources s LEFT JOIN users u')) {
                return fixtures.sourceRow || null;
              }
              if (s.includes('SELECT payload FROM sources WHERE id=')) {
                return fixtures.sourceRow ? { payload: fixtures.sourceRow.payload } : null;
              }
              return null;
            },
            async all() {
              queries.push({ sql: s, args });
              if (s.includes('FROM sources s WHERE s.user_id=')) {
                const wantPayload = s.includes('s.payload,s.preferences');
                return {
                  results: (fixtures.sources || []).map(r => ({
                    ...r,
                    payload: wantPayload ? r.payload : (r.summary_meta ? null : r.payload)
                  }))
                };
              }
              return { results: [] };
            },
            async run() {
              queries.push({ sql: s, args });
              if (s.includes('INSERT OR IGNORE INTO qq_bot_receipts132')) {
                const id = String(args[0] || '');
                if (receipts.has(id)) return { meta: { changes: 0 } };
                receipts.add(id);
                return { meta: { changes: 1 } };
              }
              return { meta: { changes: 1 } };
            }
          };
        }
      };
    }
  };
}

function makeMockR2() {
  const store = new Map();
  return {
    store,
    async head(k) {
      const v = store.get(k);
      if (!v) return null;
      return { size: v.bytes.byteLength, httpMetadata: v.httpMetadata, customMetadata: v.customMetadata };
    },
    async get(k) {
      const v = store.get(k);
      if (!v) return null;
      return {
        body: v.bytes,
        size: v.bytes.byteLength,
        httpMetadata: v.httpMetadata,
        customMetadata: v.customMetadata,
        async arrayBuffer() { return v.bytes.buffer.slice(v.bytes.byteOffset, v.bytes.byteOffset + v.bytes.byteLength); }
      };
    },
    async put(k, body, opts = {}) {
      const bytes = body instanceof Uint8Array ? body : new Uint8Array(typeof body === 'string' ? Buffer.from(body) : body);
      store.set(k, { bytes, httpMetadata: opts.httpMetadata || {}, customMetadata: opts.customMetadata || {} });
    }
  };
}

// --- Part 1: Real HK Render Service (gzip body, artifact-ref, loopback token & proxy rejection, HMAC backfill, timings) ---
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dc-v255-'));
const secret = 'v255-test-secret-0123456789abcdef';
const svc = await createRenderService({
  port: 0,
  host: '127.0.0.1',
  dataDir: tmpDir,
  secrets: [secret],
  originBaseUrl: '',
  warmBrowser: true,
  warmCommonAssets: false,
  logger: () => {}
});

try {
  // 1a. Gzip-compressed POST /v1/render in artifact-ref mode
  const padScores = Array.from({ length: 120 }, (_, i) => ({
    id: 100 + i,
    level_index: 3,
    score: 1007500 + (i % 1000),
    full_combo: 'alljustice'
  }));
  const payloadObj = {
    spec: { kind: 'help', group: true, theme: 'xvx', region: 'cn', version: 24527 },
    account: { key: 'qq-public', player: { name: 'Tester' }, scores: padScores, preferences: {} }
  };
  const plainJson = Buffer.from(JSON.stringify(payloadObj), 'utf8');
  const gzBody = gzipSync(plainJson);
  assert.ok(gzBody.byteLength < plainJson.byteLength, 'gzip body should shrink payload');

  const traceId = 'dc_aabbccddeeff0011';
  const signHdrs = signRenderRequest({ secret, method: 'POST', path: '/v1/render', body: gzBody });
  const r1 = await fetch(svc.url + '/v1/render', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Encoding': 'gzip',
      'X-Render-Response-Mode': 'artifact-ref',
      'X-DeepChuni-Trace-Id': traceId,
      ...signHdrs
    },
    body: gzBody
  });
  assert.equal(r1.status, 200, 'gzip artifact-ref render should succeed');
  assert.equal(r1.headers.get('x-deepchuni-trace-id'), traceId);
  const j1 = await r1.json();
  assert.equal(j1.ok, true);
  assert.equal(j1.traceId, traceId);
  assert.match(j1.artifact.id, /^[a-f0-9]{32}$/);
  assert.match(j1.artifact.token, /^[a-f0-9]{64}$/);
  assert.match(j1.artifact.sha256, /^[a-f0-9]{64}$/);
  assert.ok(j1.artifact.bytes > 10_000, 'help JPEG should be >10KB');
  assert.equal(j1.meta.deliveryMode, 'artifact-ref');
  assert.equal(j1.meta.timings.bodyGzipped, true);
  assert.ok(typeof j1.meta.timings.chromiumRenderMs === 'number');
  assert.ok(typeof j1.meta.timings.chrome?.encodeMs === 'number');
  assert.equal(j1.meta.timings.chrome?.encodeAttempts, 1);

  // 1b. Reject X-Artifact-Token when proxy/tunnel headers are present (CF-Ray / X-Forwarded-For / CF-Connecting-IP / CF-Visitor / X-Real-IP / Via)
  for (const [hdrName, hdrVal] of [
    ['CF-Ray', 'abc-HKG'],
    ['CF-Connecting-IP', '1.2.3.4'],
    ['CF-Visitor', '{"scheme":"https"}'],
    ['X-Forwarded-For', '1.2.3.4'],
    ['X-Real-IP', '1.2.3.4'],
    ['Via', '1.1 cloudflare']
  ]) {
    const blocked = await fetch(`${svc.url}/v1/artifacts/${j1.artifact.id}`, {
      headers: { 'X-Artifact-Token': j1.artifact.token, [hdrName]: hdrVal }
    });
    assert.equal(blocked.status, 403, `artifact token with ${hdrName} must be rejected 403`);
  }

  // 1c. Reject wrong token with 401
  const wrongTok = await fetch(`${svc.url}/v1/artifacts/${j1.artifact.id}`, {
    headers: { 'X-Artifact-Token': '0'.repeat(64) }
  });
  assert.equal(wrongTok.status, 401);

  // 1d. GET /v1/artifacts/:id with loopback X-Artifact-Token succeeds ONCE and matches SHA-256
  const artRes = await fetch(`${svc.url}/v1/artifacts/${j1.artifact.id}`, {
    headers: { 'X-Artifact-Token': j1.artifact.token, 'X-DeepChuni-Trace-Id': traceId }
  });
  assert.equal(artRes.status, 200);
  const artBytes = Buffer.from(await artRes.arrayBuffer());
  assert.equal(artBytes.byteLength, j1.artifact.bytes);
  assert.equal(artBytes[0], 0xff);
  assert.equal(artBytes[1], 0xd8);
  assert.equal(crypto.createHash('sha256').update(artBytes).digest('hex'), j1.artifact.sha256);

  // 1d2. Single-use loopback token replay must be rejected 401!
  const replayTok = await fetch(`${svc.url}/v1/artifacts/${j1.artifact.id}`, {
    headers: { 'X-Artifact-Token': j1.artifact.token }
  });
  assert.equal(replayTok.status, 401, 'replayed single-use X-Artifact-Token must be rejected 401');

  // 1e. Worker HMAC auth on GET /v1/artifacts/:id succeeds even with proxy headers (backfill through CF Tunnel)
  const artPath = `/v1/artifacts/${j1.artifact.id}`;
  const hmacHdrs = signRenderRequest({ secret, method: 'GET', path: artPath, body: '' });
  const backfillRes = await fetch(`${svc.url}${artPath}`, {
    headers: { ...hmacHdrs, 'CF-Ray': 'tunnel-backfill-123' }
  });
  assert.equal(backfillRes.status, 200);
  const backfillBytes = Buffer.from(await backfillRes.arrayBuffer());
  assert.equal(backfillBytes.byteLength, j1.artifact.bytes);

  // 1e2. After BOTH loopback + backfill consumed, RAM artifact is immediately wiped (404)!
  const hmacHdrs2 = signRenderRequest({ secret, method: 'GET', path: artPath, body: '' });
  const wipedRes = await fetch(`${svc.url}${artPath}`, { headers: hmacHdrs2 });
  assert.equal(wipedRes.status, 404, 'artifact must be wiped from RAM once both loopback and R2 backfill complete');

  // 1f. Second render skips redundant __dcRenderSyncAssets (assetSyncMs === 0)
  const plain2 = Buffer.from(JSON.stringify({ spec: { kind: 'help', group: true, theme: 'xvx', region: 'cn', version: 24527 } }));
  const r2 = await fetch(svc.url + '/v1/render', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Render-Response-Mode': 'artifact-ref',
      ...signRenderRequest({ secret, method: 'POST', path: '/v1/render', body: plain2 })
    },
    body: plain2
  });
  assert.equal(r2.status, 200);
  const j2 = await r2.json();
  assert.equal(j2.meta.timings.assetSyncMs, 0, 'second render with same rev should skip __dcRenderSyncAssets');

  // --- Part 2: End-to-End Worker Partner Event -> HK artifact-ref -> async R2 backfill & cache hit ---
  const mockR2 = makeMockR2();
  const db = makeMockDb({
    link: { user_id: 'u-1', qq_id: 'napcat:10001', union_openid: 'napcat:10001' },
    user: { id: 'u-1', active_source_id: 'src-1', preferences_json: JSON.stringify({ artTheme: 'xvx' }) },
    sources: [{
      id: 'src-1',
      user_id: 'u-1',
      provider: 'lxns',
      mode: 'api',
      friend_code: '123456',
      source_tag: 'cn_arcade',
      summary_meta: JSON.stringify({ scoreCount: 1, player: { name: 'Tester' } }),
      payload: JSON.stringify({ player: { name: 'Tester' }, scores: [{ id: 618, level_index: 3, score: 1009000, full_combo: 'alljustice', unused_blob: 'x'.repeat(200) }] }),
      preferences: '{}',
      synced_at: 1765000000000
    }],
    sourceRow: {
      id: 'src-1',
      user_id: 'u-1',
      provider: 'lxns',
      source_tag: 'cn_arcade',
      synced_at: 1765000000000,
      preferences: '{}',
      preferences_json: JSON.stringify({ artTheme: 'xvx' }),
      payload: JSON.stringify({ player: { name: 'Tester' }, scores: [{ id: 618, level_index: 3, score: 1009000, full_combo: 'alljustice', unused_blob: 'x'.repeat(200) }] })
    }
  });
  const env = {
    DB: db,
    SOCIAL_IMAGES: mockR2,
    APP_ORIGIN: 'https://deepchuni.xyz',
    PARTNER_BOTS: JSON.stringify({ napcat: { token: 'test-bot-tok', allowPrivate: true } }),
    RENDER_SERVICE_URL: svc.url,
    RENDER_SHARED_SECRET: secret
  };

  // 2a. Cache MISS with X-DeepChuni-Local-Artifact: 1 returns localArtifact + perf + schedules R2 backfill
  const bgTasks = [];
  const ctx = { waitUntil(p) { bgTasks.push(Promise.resolve(p)); } };
  const reqMiss = new Request('https://deepchuni.xyz/api/partner/v1/event', {
    method: 'POST',
    headers: {
      'Authorization': 'Bearer test-bot-tok',
      'Content-Type': 'application/json',
      'X-DeepChuni-Trace-Id': 'dc_partner_miss1',
      'X-DeepChuni-Perf': '1',
      'X-DeepChuni-Local-Artifact': '1'
    },
    body: JSON.stringify({
      botId: 'napcat',
      messageType: 'private',
      userId: '10001',
      messageId: 'm-help-1',
      message: 'help'
    })
  });
  const respMiss = await worker.fetch(reqMiss, env, ctx);
  assert.equal(respMiss.status, 200);
  const bodyMiss = await respMiss.json();
  assert.equal(bodyMiss.traceId, 'dc_partner_miss1');
  assert.equal(bodyMiss.perf.kind, 'help');
  assert.equal(bodyMiss.perf.cacheStatus, 'miss');
  assert.equal(bodyMiss.perf.deliveryMode, 'artifact-ref');
  assert.ok(bodyMiss.perf.hk && typeof bodyMiss.perf.hk.totalMs === 'number');
  const imgItem = bodyMiss.reply.find(x => x.type === 'image');
  assert.ok(imgItem?.url, 'image URL present');
  assert.ok(imgItem?.localArtifact?.id && imgItem?.localArtifact?.token && imgItem?.localArtifact?.sha256, 'localArtifact present');
  // R2 should NOT have been written synchronously yet!
  assert.equal(mockR2.store.size, 0, 'R2 put must be deferred off critical path in artifact-ref mode');
  // Wait for background backfill to populate R2
  await Promise.all(bgTasks);
  assert.ok(mockR2.store.size >= 1, 'background ctx.waitUntil backfill must populate R2');

  // 2b. Second request hits R2 cache directly (no HK render, no localArtifact!)
  const reqHit = new Request('https://deepchuni.xyz/api/partner/v1/event', {
    method: 'POST',
    headers: {
      'Authorization': 'Bearer test-bot-tok',
      'Content-Type': 'application/json',
      'X-DeepChuni-Trace-Id': 'dc_partner_hit1',
      'X-DeepChuni-Perf': '1',
      'X-DeepChuni-Local-Artifact': '1'
    },
    body: JSON.stringify({
      botId: 'napcat',
      messageType: 'private',
      userId: '10001',
      messageId: 'm-help-2',
      message: 'help'
    })
  });
  const respHit = await worker.fetch(reqHit, env, { waitUntil() {} });
  assert.equal(respHit.status, 200);
  const bodyHit = await respHit.json();
  assert.equal(bodyHit.perf.cacheStatus, 'hit');
  assert.equal(bodyHit.perf.renderRpcMs, 0);
  const imgHit = bodyHit.reply.find(x => x.type === 'image');
  assert.equal(imgHit.localArtifact, undefined, 'cache hit should not invent localArtifact');

  // Seed cn_24527 catalog query cache so offline b50 renders cleanly without external origin
  const qCatRes = await worker.fetch(new Request('https://deepchuni.xyz/api/catalog/query?region=cn&constantVersion=24527'), env, { waitUntil() {} });
  assert.equal(qCatRes.status, 200);
  const qCatBuf = Buffer.from(await qCatRes.arrayBuffer());
  await svc.assetSyncer.writeSnapshotQueryCache(svc.assetSyncer.state.current?.rev, 'cn_24527', qCatBuf);

  // 2c. Personal command (b50) cache HIT must NOT fetch s.payload from D1!
  // Pre-seed R2 with any b50 key by running once, or checking SQL queries on a cache hit
  const b50MissTasks = [];
  const reqB50Miss = new Request('https://deepchuni.xyz/api/partner/v1/event', {
    method: 'POST',
    headers: {
      'Authorization': 'Bearer test-bot-tok',
      'Content-Type': 'application/json',
      'X-DeepChuni-Trace-Id': 'dc_b50_miss',
      'X-DeepChuni-Perf': '1',
      'X-DeepChuni-Local-Artifact': '1'
    },
    body: JSON.stringify({
      botId: 'napcat',
      messageType: 'private',
      userId: '10001',
      messageId: 'm-b50-1',
      message: 'b50'
    })
  });
  const resB50Miss = await worker.fetch(reqB50Miss, env, { waitUntil(p) { b50MissTasks.push(Promise.resolve(p)); } });
  assert.equal(resB50Miss.status, 200);
  const jB50Miss = await resB50Miss.json();
  assert.equal(jB50Miss.perf.kind, 'b50');
  await Promise.all(b50MissTasks);

  // Now run b50 again (cache HIT) and assert ZERO queries selected s.payload!
  const qStart = db.queries.length;
  const reqB50Hit = new Request('https://deepchuni.xyz/api/partner/v1/event', {
    method: 'POST',
    headers: {
      'Authorization': 'Bearer test-bot-tok',
      'Content-Type': 'application/json',
      'X-DeepChuni-Trace-Id': 'dc_b50_hit',
      'X-DeepChuni-Perf': '1',
      'X-DeepChuni-Local-Artifact': '1'
    },
    body: JSON.stringify({
      botId: 'napcat',
      messageType: 'private',
      userId: '10001',
      messageId: 'm-b50-2',
      message: 'b50'
    })
  });
  const resB50Hit = await worker.fetch(reqB50Hit, env, { waitUntil() {} });
  assert.equal(resB50Hit.status, 200);
  const jB50Hit = await resB50Hit.json();
  assert.equal(jB50Hit.perf.cacheStatus, 'hit');
  const hitQueries = db.queries.slice(qStart).map(q => q.sql);
  const fullPayloadSelects = hitQueries.filter(s => s.includes('s.payload,s.preferences') || s.includes('SELECT payload FROM sources'));
  assert.equal(fullPayloadSelects.length, 0, 'b50 cache HIT must NEVER select full s.payload from D1: ' + JSON.stringify(hitQueries));

  // 2d. Direct CN arcade source AND merged direct+lxns CN arcade source must ALSO execute ZERO s.payload D1 reads on cache HIT!
  const mergedDb = makeMockDb({
    link: { user_id: 'u-dir', qq_id: 'napcat:10002', union_openid: 'napcat:10002' },
    user: {
      id: 'u-dir',
      active_source_id: 'src-dir',
      preferences_json: JSON.stringify({
        artTheme: 'xvx',
        qqBotSource: { mode: 'best', sourceId: 'src-dir', sourceIds: ['src-dir', 'src-lx'] }
      })
    },
    sources: [
      {
        id: 'src-dir',
        user_id: 'u-dir',
        provider: 'direct',
        mode: 'direct',
        friend_code: '888001',
        source_tag: 'cn_arcade',
        summary_meta: JSON.stringify({ scoreCount: 1, player: { name: 'DirectUser' } }),
        payload: JSON.stringify({ player: { name: 'DirectUser' }, scores: [{ id: 618, level_index: 3, score: 1009500, full_combo: 'alljustice' }] }),
        preferences: '{}',
        synced_at: 1765000001000
      },
      {
        id: 'src-lx',
        user_id: 'u-dir',
        provider: 'lxns',
        mode: 'oauth',
        friend_code: '888001',
        source_tag: 'cn_arcade',
        summary_meta: JSON.stringify({ scoreCount: 1, player: { name: 'DirectUser' } }),
        payload: JSON.stringify({ player: { name: 'DirectUser' }, scores: [{ id: 618, level_index: 3, score: 1008000, full_combo: 'fullcombo' }] }),
        preferences: '{}',
        synced_at: 1765000000500
      }
    ],
    sourceRow: {
      id: 'src-dir',
      user_id: 'u-dir',
      provider: 'direct',
      source_tag: 'cn_arcade',
      synced_at: 1765000001000,
      preferences: '{}',
      preferences_json: JSON.stringify({ artTheme: 'xvx' }),
      payload: JSON.stringify({ player: { name: 'DirectUser' }, scores: [{ id: 618, level_index: 3, score: 1009500, full_combo: 'alljustice' }] })
    }
  });
  const mergedEnv = { ...env, DB: mergedDb };
  const mergedMissTasks = [];
  const resMergedMiss = await worker.fetch(new Request('https://deepchuni.xyz/api/partner/v1/event', {
    method: 'POST',
    headers: {
      'Authorization': 'Bearer test-bot-tok',
      'Content-Type': 'application/json',
      'X-DeepChuni-Trace-Id': 'dc_merged_miss',
      'X-DeepChuni-Perf': '1',
      'X-DeepChuni-Local-Artifact': '1'
    },
    body: JSON.stringify({ botId: 'napcat', messageType: 'private', userId: '10002', messageId: 'm-merged-1', message: 'b50' })
  }), mergedEnv, { waitUntil(p) { mergedMissTasks.push(Promise.resolve(p)); } });
  assert.equal(resMergedMiss.status, 200);
  await Promise.all(mergedMissTasks);

  const mqStart = mergedDb.queries.length;
  const resMergedHit = await worker.fetch(new Request('https://deepchuni.xyz/api/partner/v1/event', {
    method: 'POST',
    headers: {
      'Authorization': 'Bearer test-bot-tok',
      'Content-Type': 'application/json',
      'X-DeepChuni-Trace-Id': 'dc_merged_hit',
      'X-DeepChuni-Perf': '1',
      'X-DeepChuni-Local-Artifact': '1'
    },
    body: JSON.stringify({ botId: 'napcat', messageType: 'private', userId: '10002', messageId: 'm-merged-2', message: 'b50' })
  }), mergedEnv, { waitUntil() {} });
  assert.equal(resMergedHit.status, 200);
  const jMergedHit = await resMergedHit.json();
  assert.equal(jMergedHit.perf.cacheStatus, 'hit');
  const mergedHitQueries = mergedDb.queries.slice(mqStart).map(q => q.sql);
  const mergedFullSelects = mergedHitQueries.filter(s => s.includes('s.payload,s.preferences') || s.includes('SELECT payload FROM sources'));
  assert.equal(mergedFullSelects.length, 0, 'direct+lxns merged b50 cache HIT must NEVER select full s.payload from D1: ' + JSON.stringify(mergedHitQueries));

  // 2e. Untagged JSON source detectedJp189 cache invalidation on mergeStrategy / mergeSourceIds / _scoreRevision / synced_at!
  const fittedData = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'src/fitted-constants188.json'), 'utf8'));
  const cnCat = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'src/catalog-24000.json'), 'utf8'));
  const delJp = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'src/deleted-songs-jp.json'), 'utf8'));
  const regAvail = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'src/region-availability164.json'), 'utf8'));
  const cnIds = new Set((cnCat.songs || []).map(s => Number(s.id)));
  const delIds = new Set((delJp.songs || []).map(s => Number(s.id)));
  const cnDelIds = new Set((regAvail.cnDeletedIds || []).map(Number));
  const jpOnlyCharts = [];
  for (const [k, srcMask] of Object.entries(fittedData.src || {})) {
    // srcMask bit 1 = hasSite, bit 2 = hasExt -> extOnly is !(mask & 1) && (mask & 2)
    const m = Number(srcMask);
    if ((m & 1) !== 0 || (m & 2) === 0) continue;
    const [sidStr, diffStr] = k.split(':');
    const sid = Number(sidStr), diff = Number(diffStr);
    if (sid > 0 && sid < 8000 && diff >= 0 && diff < 5 && !cnIds.has(sid) && !delIds.has(sid) && !cnDelIds.has(sid)) {
      jpOnlyCharts.push({ id: sid, level_index: diff, score: 1007500, full_combo: 'fullcombo' });
      if (jpOnlyCharts.length >= 4) break;
    }
  }
  assert.ok(jpOnlyCharts.length >= 3, 'Need >=3 genuine JP-only extOnly charts for detectedJp189 invalidation test');

  // Seed jp_25500 and jp_25000 query caches for JP b50 renders
  for (const jpVer of ['25500', '25000']) {
    const qJpRes = await worker.fetch(new Request(`https://deepchuni.xyz/api/catalog/query?region=jp&constantVersion=${jpVer}`), env, { waitUntil() {} });
    assert.equal(qJpRes.status, 200);
    await svc.assetSyncer.writeSnapshotQueryCache(svc.assetSyncer.state.current?.rev, `jp_${jpVer}`, Buffer.from(await qJpRes.arrayBuffer()));
  }

  const cnOnlyScores = [{ id: 618, level_index: 3, score: 1008500, full_combo: 'alljustice' }];
  const dynFixture = {
    link: { user_id: 'u-json', qq_id: 'napcat:10003', union_openid: 'napcat:10003' },
    user: { id: 'u-json', active_source_id: 'src-j1', preferences_json: JSON.stringify({ artTheme: 'xvx' }) },
    sources: [
      {
        id: 'src-j1', user_id: 'u-json', provider: 'json', mode: 'json', friend_code: 'j1', source_tag: 'other',
        summary_meta: JSON.stringify({ scoreCount: 1, player: { name: 'JsonUser' } }),
        payload: JSON.stringify({ player: { name: 'JsonUser' }, scores: cnOnlyScores }),
        preferences: JSON.stringify({ _scoreRevision: 1 }),
        synced_at: 1765000001000
      },
      {
        id: 'src-j2', user_id: 'u-json', provider: 'json', mode: 'json', friend_code: 'j2', source_tag: 'other',
        summary_meta: JSON.stringify({ scoreCount: 4, player: { name: 'JsonUser' } }),
        payload: JSON.stringify({ player: { name: 'JsonUser' }, scores: jpOnlyCharts }),
        preferences: JSON.stringify({ _scoreRevision: 1 }),
        synced_at: 1765000001000
      }
    ],
    get sourceRow() {
      const p = this.sources[0];
      return { ...p, preferences_json: this.user.preferences_json };
    }
  };
  const dynDb = makeMockDb(dynFixture);
  const dynEnv = { ...env, DB: dynDb };

  const callJsonB50 = async (msgId) => {
    const tasks = [];
    const r = await worker.fetch(new Request('https://deepchuni.xyz/api/partner/v1/event', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer test-bot-tok', 'Content-Type': 'application/json', 'X-DeepChuni-Perf': '1', 'X-DeepChuni-Local-Artifact': '1' },
      body: JSON.stringify({ botId: 'napcat', messageType: 'private', userId: '10003', messageId: msgId, message: 'b50' })
    }), dynEnv, { waitUntil(p) { tasks.push(Promise.resolve(p)); } });
    assert.equal(r.status, 200);
    const body = await r.json();
    await Promise.all(tasks);
    return body;
  };

  // Step 1: Single CN-only json source -> detected as CN (caption contains '国服')
  const jStep1 = await callJsonB50('m-dyn-1');
  const txt1 = jStep1.reply.find(x => x.type === 'text')?.text || '';
  assert.ok(txt1.includes('国服'), 'Initial CN-only JSON source must resolve to 国服, got: ' + txt1);

  // Step 2: Unchanged repeat -> cache HIT with ZERO s.payload reads!
  const dq0 = dynDb.queries.length;
  const jStep2 = await callJsonB50('m-dyn-2');
  assert.equal(jStep2.perf.cacheStatus, 'hit');
  const step2Full = dynDb.queries.slice(dq0).map(q => q.sql).filter(s => s.includes('s.payload,s.preferences') || s.includes('SELECT payload FROM sources'));
  assert.equal(step2Full.length, 0, 'Unchanged untagged JSON cache HIT must reuse detectedJp189 cache without reading s.payload');

  // Step 3: Enable merge with src-j2 (which holds 4 JP-only charts) -> MUST invalidate detectedJp189 and switch to 日服!
  dynFixture.user.preferences_json = JSON.stringify({
    artTheme: 'xvx',
    qqBotSource: { mode: 'best', sourceId: 'src-j1', sourceIds: ['src-j1', 'src-j2'] }
  });
  const jStep3 = await callJsonB50('m-dyn-3');
  const txt3 = jStep3.reply.find(x => x.type === 'text')?.text || '';
  assert.ok(txt3.includes('日服'), 'Enabling merge with JP JSON source must invalidate detectedJp189 and resolve to 日服, got: ' + txt3);

  // Step 4: Revert to single src-j1, then bump _scoreRevision & inject legacy edits. Only raw scores affect single-source detection.
  dynFixture.user.preferences_json = JSON.stringify({ artTheme: 'xvx' });
  const ovObj = {};
  for (const c of jpOnlyCharts) ovObj[`${c.id}:${c.level_index}`] = { score: c.score, full_combo: c.full_combo };
  dynFixture.sources[0].preferences = JSON.stringify({ _scoreRevision: 2, _scoreOverrides: ovObj });
  const jStep4 = await callJsonB50('m-dyn-4');
  const txt4 = jStep4.reply.find(x => x.type === 'text')?.text || '';
  assert.ok(txt4.includes('国服'), 'Single-source region must ignore personal edits: ' + txt4);
  dynFixture.sources[0].payload=JSON.stringify({player:{name:'JsonUser'},scores:jpOnlyCharts});
  dynFixture.sources[0].preferences=JSON.stringify({_scoreRevision:3});
  const jStep5=await callJsonB50('m-dyn-5');
  const txt5=jStep5.reply.find(x=>x.type==='text')?.text||'';
  assert.ok(txt5.includes('日服'), 'Raw score revision must invalidate detectedJp189 and resolve to 日服: '+txt5);

  // 2f. Verify AssetSyncer default cacheTtlMs stays 7d (non-immutable assets do NOT inherit 30d) while maxCacheBytes is 1.5 GiB!
  assert.equal(svc.assetSyncer.maxCacheBytes, 1536 * 1024 * 1024, 'Default disk LRU cap should be 1536 MiB');
  assert.equal(svc.assetSyncer.cacheTtlMs, 7 * 86400_000, 'Default AssetSyncer cacheTtlMs must stay 7d so non-immutable assets are not extended');

  console.log('PASS v255-e2e-perf-trace-artifact (gzip + artifact-ref + loopback security + async R2 backfill + metaOnly D1 incl. direct/merged + detectedJp invalidation + 1.5GiB/7d-vs-30d TTL)');
} finally {
  await svc.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
