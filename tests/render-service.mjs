// Phase 1 integration & resilience tests for services/render-node:
// - Registry SSOT & cache revision binding (renderRevision + data deps)
// - HMAC auth, dual-secret rotation, replay/skew protection
// - protocolVersion vs renderRevision separation (old Worker renderRevision still succeeds on same protocol)
// - AssetSyncer dual-snapshot (current + previous) consistency, incremental reuse & atomic SHA-256 rejection
// - HTTP timeout budget, client abort cancellation, /readyz metrics & graceful /internal/drain
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { previewServer } from './preview-server.mjs';
import {
  RENDER_PROTOCOL_VERSION,
  RENDER_SUPPORTED_PROTOCOLS,
  RENDER_VALID_THEMES,
  listRenderKinds,
  validateRenderSpec,
  renderTimeoutBudgetMs,
  buildRenderCacheRevToken
} from '../services/render-node/registry.mjs';
import { RequestAuthenticator, signRenderRequest } from '../services/render-node/auth.mjs';
import { AssetSyncer } from '../services/render-node/asset-sync.mjs';
import { createRenderService } from '../services/render-node/server.mjs';

const tmpRoot = await fsp.mkdtemp(path.join(os.tmpdir(), 'dc-render-svc-test-'));

try {
  // 1. Registry SSOT & cache rev token binding
  const kinds = listRenderKinds();
  assert.equal(kinds.length, 15, 'Must register all 15 existing image kinds');
  assert.equal(RENDER_VALID_THEMES.length, 12, 'Must include all 11 official themes + mystery');
  assert.equal(validateRenderSpec({ kind: 'b50', theme: 'mystery', sheetCount: 200 }).ok, true);
  assert.equal(validateRenderSpec({ kind: 'b50', sheetCount: 201 }).ok, false);
  assert.equal(validateRenderSpec({ kind: 'unknown' }).ok, false);
  assert.equal(validateRenderSpec({ kind: 'help', theme: 'bad-theme' }).ok, false);
  assert.ok(renderTimeoutBudgetMs({ kind: 'combo', sheetCount: 200 }) >= 30000);
  assert.equal(renderTimeoutBudgetMs({ kind: 'help' }, 999999), 24000, 'Must clamp requested timeout to kind max');

  const buildA = { renderRevision: 'aaaa1111aaaa1111', catalogDataHashes: { 'catalog-24000': 'c1', 'history-snapshots': 'h1' } };
  const buildB = { renderRevision: 'bbbb2222bbbb2222', catalogDataHashes: { 'catalog-24000': 'c1', 'history-snapshots': 'h1' } };
  const revToken1 = buildRenderCacheRevToken({ kind: 'b50' }, buildA, { catalogManifestRev: 'm1', fittedRev: 'f1' });
  const revToken2 = buildRenderCacheRevToken({ kind: 'b50' }, buildB, { catalogManifestRev: 'm1', fittedRev: 'f1' });
  const revToken3 = buildRenderCacheRevToken({ kind: 'b50' }, buildA, { catalogManifestRev: 'm2', fittedRev: 'f1' });
  const revToken4 = buildRenderCacheRevToken({ kind: 'b50' }, buildA, { catalogManifestRev: 'm1', fittedRev: 'f2' });
  const revToken5 = buildRenderCacheRevToken({ kind: 'constants' }, buildA, { catalogManifestRev: 'm1', fittedRev: 'f1', scheduleEpoch: 'cn-2026-12-10@locked' });
  const revToken6 = buildRenderCacheRevToken({ kind: 'constants' }, buildA, { catalogManifestRev: 'm1', fittedRev: 'f1', scheduleEpoch: 'cn-2026-12-10' });
  assert.notEqual(revToken1, revToken2, 'Cache key must change when renderRevision changes');
  assert.notEqual(revToken1, revToken3, 'Cache key must change when catalog manifest changes');
  assert.notEqual(revToken1, revToken4, 'Cache key must change when fitted constants change');
  assert.notEqual(revToken5, revToken6, 'Cache key must change when scheduled release epoch transitions');

  // 2. Auth, dual-secret rotation, replay guard, protocol vs renderRevision separation
  const secret1 = 'test-render-secret-primary-0001';
  const secret2 = 'test-render-secret-next-0002';
  const auth = new RequestAuthenticator({ secrets: [secret1, secret2] });
  const bodyStr = JSON.stringify({ spec: { kind: 'help' } });
  const sig1 = signRenderRequest({ secret: secret1, method: 'POST', path: '/v1/render', body: bodyStr });
  assert.equal(auth.verify({ method: 'POST', path: '/v1/render', headers: sig1, rawBody: bodyStr, requireProtocol: true }).ok, true);
  // Replay must fail
  assert.equal(auth.verify({ method: 'POST', path: '/v1/render', headers: sig1, rawBody: bodyStr, requireProtocol: true }).code, 'REPLAY_DETECTED');
  // Secondary secret (rotation) must pass
  const sig2 = signRenderRequest({ secret: secret2, method: 'POST', path: '/v1/render', body: bodyStr });
  assert.equal(auth.verify({ method: 'POST', path: '/v1/render', headers: sig2, rawBody: bodyStr, requireProtocol: true }).ok, true);
  // Unsupported protocol must return 409 PROTOCOL_MISMATCH
  const sigBadProto = signRenderRequest({ secret: secret1, method: 'POST', path: '/v1/render', body: bodyStr, protocol: 99 });
  const badProtoRes = auth.verify({ method: 'POST', path: '/v1/render', headers: sigBadProto, rawBody: bodyStr, requireProtocol: true });
  assert.equal(badProtoRes.ok, false);
  assert.equal(badProtoRes.status, 409);
  assert.equal(badProtoRes.code, 'PROTOCOL_MISMATCH');
  // Expired timestamp must fail
  const sigOld = signRenderRequest({ secret: secret1, method: 'POST', path: '/v1/render', body: bodyStr, timestamp: String(Date.now() - 120_000) });
  assert.equal(auth.verify({ method: 'POST', path: '/v1/render', headers: sigOld, rawBody: bodyStr, requireProtocol: true }).code, 'TIMESTAMP_EXPIRED');

  // 3. AssetSyncer dual-snapshot (current + previous), incremental reuse & atomic SHA-256 verification
  const r2Store = new Map();
  const putDataset = (id, obj) => {
    const raw = Buffer.from(JSON.stringify(obj));
    const sha = crypto.createHash('sha256').update(raw).digest('hex').slice(0, 16);
    const gz = gzipSync(raw);
    r2Store.set(`catalog-data/${id}.json.gz`, gz);
    return { key: `catalog-data/${id}.json.gz`, sha256: sha, rawBytes: raw.byteLength };
  };
  const filesA = {
    'catalog-24000': putDataset('catalog-24000', { songs: [{ id: 1, title: 'SongA' }] }),
    'profile-trophies': putDataset('profile-trophies', { trophies: [] })
  };
  r2Store.set('catalog-data/manifest.json', Buffer.from(JSON.stringify({ schema: 1, revision: 'revA0001', files: filesA })));
  r2Store.set('statistics/fitted-constants/latest.json.gz', gzipSync(Buffer.from(JSON.stringify({ v: 221, updatedAt: 'fit-v1', m: { '1:3': [1400, 1400, 1400] }, src: { '1:3': 3 } }))));

  const fetchedKeys = [];
  const syncer = new AssetSyncer({
    dataDir: path.join(tmpRoot, 'syncer'),
    rateLimitKbps: 10240,
    r2Fetcher: async (key) => {
      fetchedKeys.push(key);
      return r2Store.get(key) || null;
    }
  });
  await syncer.init();
  assert.equal(syncer.getStatus().currentRev, 'revA0001');
  assert.equal(syncer.getStatus().previousRev, '');

  // Update ONLY catalog-24000 to revB; profile-trophies stays identical and MUST be reused locally
  fetchedKeys.length = 0;
  const filesB = {
    'catalog-24000': putDataset('catalog-24000', { songs: [{ id: 1, title: 'SongB' }] }),
    'profile-trophies': filesA['profile-trophies']
  };
  r2Store.set('catalog-data/manifest.json', Buffer.from(JSON.stringify({ schema: 1, revision: 'revB0002', files: filesB })));
  const syncB = await syncer.syncNow({ timeoutMs: 10_000 });
  assert.equal(syncB.updated, true);
  assert.deepEqual(syncB.downloadedDatasets, ['catalog-24000']);
  assert.deepEqual(syncB.reusedDatasets, ['profile-trophies']);
  assert.equal(syncer.getStatus().currentRev, 'revB0002');
  assert.equal(syncer.getStatus().previousRev, 'revA0001');

  // Both current (revB) and previous (revA) resolve cleanly for Worker isolate skew tolerance
  const resPrev = await syncer.resolveSnapshot('revA0001');
  assert.equal(resPrev.ok, true);
  assert.equal(resPrev.slot, 'previous');
  const resCur = await syncer.resolveSnapshot('revB0002');
  assert.equal(resCur.ok, true);
  assert.equal(resCur.slot, 'current');
  const resMiss = await syncer.resolveSnapshot('revNonExistent');
  assert.equal(resMiss.ok, false);
  assert.equal(resMiss.code, 'ASSET_REV_MISMATCH');

  // Corrupted SHA-256 in revC must fail atomically without clobbering current/previous
  r2Store.set('catalog-data/manifest.json', Buffer.from(JSON.stringify({
    schema: 1,
    revision: 'revCorrupt0003',
    files: { ...filesB, 'catalog-24000': { ...filesB['catalog-24000'], sha256: 'deadbeef00000000' } }
  })));
  await assert.rejects(() => syncer.syncNow({ timeoutMs: 10_000 }), /SHA-256 mismatch/);
  assert.equal(syncer.getStatus().currentRev, 'revB0002');
  assert.equal(syncer.getStatus().previousRev, 'revA0001');

  // 4. End-to-end live render-node HTTP API: auth, old renderRevision compatibility, abort cancellation, drain
  const preview = await previewServer();
  const svc = await createRenderService({
    port: 0,
    host: '127.0.0.1',
    secrets: [secret1, secret2],
    dataDir: path.join(tmpRoot, 'svc-data'),
    originBaseUrl: preview.url,
    chromiumChannel: process.env.CHROMIUM_CHANNEL || (process.platform === 'win32' ? 'chrome' : ''),
    logger: () => {}
  });
  try {
    const hz = await fetch(`${svc.url}/healthz`);
    assert.equal(hz.status, 200);
    const rz = await (await fetch(`${svc.url}/readyz`)).json();
    assert.equal(rz.ready, true);
    assert.equal(rz.browserAlive, true);
    assert.equal(rz.protocolVersion, RENDER_PROTOCOL_VERSION);
    assert.deepEqual(rz.supportedProtocols, [...RENDER_SUPPORTED_PROTOCOLS]);
    assert.equal(rz.supportedKinds.length, 15);
    assert.ok(rz.renderRevision && rz.renderRevision.length === 16);

    // Unsigned request must be rejected with 401
    const unauth = await fetch(`${svc.url}/v1/render`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ spec: { kind: 'help', group: true, theme: 'xvx' } })
    });
    assert.equal(unauth.status, 401);

    // Signed request with OLD caller renderRevision MUST SUCCEED (renderRevision != protocolVersion)
    const helpBody = JSON.stringify({ spec: { kind: 'help', group: true, theme: 'xvx', region: 'cn', version: 24527 } });
    const helpHeaders = {
      'Content-Type': 'application/json',
      'X-DeepChuni-Render-Rev': 'legacy0000000000',
      'X-DeepChuni-Asset-Rev': rz.assetRevision,
      ...signRenderRequest({ secret: secret2, method: 'POST', path: '/v1/render', body: helpBody })
    };
    const helpRes = await fetch(`${svc.url}/v1/render`, { method: 'POST', headers: helpHeaders, body: helpBody });
    assert.equal(helpRes.status, 200);
    assert.equal(helpRes.headers.get('content-type'), 'image/jpeg');
    assert.equal(helpRes.headers.get('x-deepchuni-render-rev'), rz.renderRevision);
    const helpBytes = Buffer.from(await helpRes.arrayBuffer());
    assert.ok(helpBytes[0] === 0xff && helpBytes[1] === 0xd8 && helpBytes.at(-2) === 0xff && helpBytes.at(-1) === 0xd9, 'Valid JPEG');
    const meta = JSON.parse(Buffer.from(helpRes.headers.get('x-render-meta'), 'base64').toString('utf8'));
    assert.ok(meta.width > 800 && meta.height > 800);

    // Mismatched asset revision returns 409 ASSET_REV_MISMATCH
    const badAssetHeaders = {
      'Content-Type': 'application/json',
      'X-DeepChuni-Asset-Rev': 'nonexistent_rev_999',
      ...signRenderRequest({ secret: secret1, method: 'POST', path: '/v1/render', body: helpBody })
    };
    const badAssetRes = await fetch(`${svc.url}/v1/render`, { method: 'POST', headers: badAssetHeaders, body: helpBody });
    assert.equal(badAssetRes.status, 409);

    // Client cancellation while queued must immediately drop the job without wasting Chromium work
    const reqAHeaders = {
      'Content-Type': 'application/json',
      ...signRenderRequest({ secret: secret1, method: 'POST', path: '/v1/render', body: helpBody })
    };
    const reqBHeaders = {
      'Content-Type': 'application/json',
      ...signRenderRequest({ secret: secret1, method: 'POST', path: '/v1/render', body: helpBody })
    };
    const abortCtrl = new AbortController();
    const pA = fetch(`${svc.url}/v1/render`, { method: 'POST', headers: reqAHeaders, body: helpBody });
    const pB = fetch(`${svc.url}/v1/render`, { method: 'POST', headers: reqBHeaders, body: helpBody, signal: abortCtrl.signal });
    setTimeout(() => abortCtrl.abort(), 30);
    const [resA, resBResult] = await Promise.allSettled([pA, pB]);
    assert.equal(resA.status, 'fulfilled');
    assert.equal(resA.value.status, 200);
    assert.equal(resBResult.status, 'rejected');
    await new Promise(r => setTimeout(r, 80));
    const rzAfterAbort = await (await fetch(`${svc.url}/readyz`)).json();
    assert.equal(rzAfterAbort.ready, true, 'Service must stay healthy after client abort');
    assert.ok(rzAfterAbort.metrics.aborted >= 1, `Expected metrics.aborted >= 1, got ${rzAfterAbort.metrics.aborted}`);

    // Graceful drain stops new jobs cleanly with 503 RENDER_DRAINING
    const drainHeaders = signRenderRequest({ secret: secret1, method: 'POST', path: '/internal/drain', body: '' });
    const drainRes = await fetch(`${svc.url}/internal/drain`, { method: 'POST', headers: drainHeaders });
    assert.equal(drainRes.status, 200);
    const afterDrainHeaders = {
      'Content-Type': 'application/json',
      ...signRenderRequest({ secret: secret1, method: 'POST', path: '/v1/render', body: helpBody })
    };
    const afterDrain = await fetch(`${svc.url}/v1/render`, { method: 'POST', headers: afterDrainHeaders, body: helpBody });
    assert.equal(afterDrain.status, 503);

    console.log('PASS render-service:', JSON.stringify({
      renderRevision: rz.renderRevision,
      assetRevision: rz.assetRevision,
      helpBytes: helpBytes.byteLength,
      helpMs: meta.renderMs,
      rssMb: rz.rssMb
    }));
  } finally {
    await svc.close();
    await preview.close();
  }
} finally {
  await fsp.rm(tmpRoot, { recursive: true, force: true }).catch(() => {});
}
