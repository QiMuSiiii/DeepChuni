// DeepChuni Standalone Persistent Chromium Render Service
// Endpoints:
//   GET  /healthz              - Liveness check
//   GET  /readyz               - Readiness + version/protocol/asset/queue/RSS metadata
//   POST /v1/render            - Authenticated Canvas 2D JPEG render (protocolVersion negotiated)
//   POST /internal/drain       - Authenticated graceful drain before single-container switchover
//   POST /internal/sync-assets - Authenticated on-demand R2 snapshot sync trigger
import http from 'node:http';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  RENDER_PROTOCOL_VERSION,
  RENDER_SUPPORTED_PROTOCOLS,
  listRenderKinds,
  validateRenderSpec,
  renderTimeoutBudgetMs
} from './registry.mjs';
import { RequestAuthenticator } from './auth.mjs';
import { AssetSyncer } from './asset-sync.mjs';
import { LocalAssetServer } from './local-assets.mjs';
import { ChromiumRenderPool, RenderError } from './browser-pool.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MAX_REQUEST_BODY_BYTES = 2 * 1024 * 1024; // 2 MiB hard cap

function defaultLogger(level, event, fields = {}) {
  if (process.env.RENDER_QUIET_LOGS === '1' && level === 'info') return;
  const line = JSON.stringify({ ts: new Date().toISOString(), level, event, ...fields });
  if (level === 'error' || level === 'warn') console.error(line);
  else console.log(line);
}

async function readBodyLimited(req, maxBytes = MAX_REQUEST_BODY_BYTES) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.byteLength;
    if (total > maxBytes) {
      throw new RenderError(`请求体超过上限 (${maxBytes} bytes)`, 413, 'PAYLOAD_TOO_LARGE');
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

function sendJson(res, status, data, extraHeaders = {}) {
  const body = Buffer.from(JSON.stringify(data));
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': String(body.byteLength),
    ...extraHeaders
  });
  res.end(body);
}

export async function createRenderService(opts = {}) {
  const startedAt = Date.now();
  const logger = opts.logger || defaultLogger;
  const host = opts.host || process.env.RENDER_HOST || '0.0.0.0';
  const port = opts.port ?? Number(process.env.RENDER_PORT || 18080);

  const repoRoot = path.resolve(HERE, '../..');
  const renderAppDir = opts.renderAppDir || process.env.RENDER_APP_DIR || path.join(repoRoot, 'dist/render/app');
  const renderStaticDir = opts.renderStaticDir || process.env.RENDER_STATIC_DIR || path.join(repoRoot, 'dist/render/static-assets');
  const seedSrcDir = opts.seedSrcDir !== undefined ? opts.seedSrcDir : (process.env.RENDER_SEED_SRC_DIR || path.join(repoRoot, 'src'));
  const jacketsDir = opts.jacketsDir !== undefined ? opts.jacketsDir : (process.env.RENDER_JACKETS_DIR || path.join(repoRoot, 'src/assets/jackets90'));
  const jacketManifestPath = opts.jacketManifestPath !== undefined ? opts.jacketManifestPath : (process.env.RENDER_JACKET_MANIFEST_PATH || path.join(repoRoot, 'src/jacket-thumbs90.json'));

  const secrets = opts.secrets || [
    process.env.RENDER_SHARED_SECRET || '',
    process.env.RENDER_SHARED_SECRET_NEXT || ''
  ].filter(Boolean);

  const auth = new RequestAuthenticator({
    secrets,
    allowUnsigned: Boolean(opts.allowUnsigned ?? (process.env.RENDER_ALLOW_UNSIGNED === '1'))
  });

  const originBaseUrl = opts.originBaseUrl ?? process.env.RENDER_ORIGIN_BASE_URL ?? '';
  const assetSyncer = opts.assetSyncer || new AssetSyncer({
    dataDir: opts.dataDir || process.env.RENDER_DATA_DIR || path.join(repoRoot, '.work/render-data'),
    seedSrcDir,
    rateLimitKbps: opts.rateLimitKbps ?? process.env.ASSET_SYNC_RATE_LIMIT_KBPS ?? 512,
    r2Fetcher: opts.r2Fetcher || null,
    originSyncBaseUrl: opts.originSyncBaseUrl ?? (process.env.RENDER_ASSET_SYNC_MODE === 'worker' || (!process.env.R2_ACCESS_KEY_ID && originBaseUrl && secrets[0]) ? originBaseUrl : ''),
    sharedSecret: opts.syncSecret ?? secrets[0] ?? ''
  });
  await assetSyncer.init();

  const localAssets = new LocalAssetServer({
    renderAppDir,
    renderStaticDir,
    assetSyncer,
    originBaseUrl,
    jacketsDir,
    jacketManifestPath
  });
  const localBaseUrl = await localAssets.start();

  const pool = new ChromiumRenderPool({
    renderUrl: `${localBaseUrl}/render`,
    maxQueue: opts.maxQueue ?? Number(process.env.RENDER_QUEUE_MAX || 12),
    maxRendersBeforeRecycle: opts.maxRendersBeforeRecycle ?? Number(process.env.RENDER_MAX_BEFORE_RECYCLE || 150),
    maxRssMb: opts.maxRssMb ?? Number(process.env.RENDER_MAX_RSS_MB || 900),
    chromiumChannel: opts.chromiumChannel ?? process.env.CHROMIUM_CHANNEL ?? '',
    executablePath: opts.executablePath ?? process.env.CHROMIUM_EXECUTABLE_PATH ?? '',
    enableSandbox: opts.enableSandbox ?? (process.env.CHROMIUM_SANDBOX !== '0'),
    logger
  });

  if (opts.warmBrowser !== false) {
    await pool.ensurePageReady();
  }
  assetSyncer.startPolling();

  const buildInfo = localAssets.buildInfo || {};
  const imageDigest = String(opts.imageDigest || process.env.RENDER_IMAGE_DIGEST || 'local-dev');

  const server = http.createServer(async (req, res) => {
    const reqId = String(req.headers['x-request-id'] || '').slice(0, 64) || crypto.randomBytes(6).toString('hex');
    const u = new URL(req.url || '/', 'http://127.0.0.1');
    const p = u.pathname;
    const method = String(req.method || 'GET').toUpperCase();
    const reqStartedAt = Date.now();
    let reqLogMeta = null;

    try {
      if (p === '/healthz' && method === 'GET') {
        sendJson(res, 200, { ok: true, draining: pool.draining });
        return;
      }

      if (p === '/readyz' && method === 'GET') {
        // Optional auth if configured via RENDER_REQUIRE_AUTH_READYZ=1
        if (process.env.RENDER_REQUIRE_AUTH_READYZ === '1') {
          const v = auth.verify({ method, path: p, headers: req.headers, rawBody: '', requireProtocol: false });
          if (!v.ok) {
            sendJson(res, v.status, { ok: false, code: v.code, error: v.error });
            return;
          }
        }
        const poolStatus = await pool.getStatus();
        const assetStatus = assetSyncer.getStatus();
        const ready = Boolean(!poolStatus.draining && poolStatus.browserAlive && assetStatus.currentRev);
        sendJson(res, ready ? 200 : 503, {
          ok: ready,
          ready,
          version: buildInfo.version || 'dev',
          renderRevision: buildInfo.renderRevision || '',
          renderBundleRevision: buildInfo.renderBundleRevision || '',
          renderStaticRevision: buildInfo.renderStaticRevision || '',
          protocolVersion: RENDER_PROTOCOL_VERSION,
          supportedProtocols: [...RENDER_SUPPORTED_PROTOCOLS],
          imageDigest,
          assetRevision: assetStatus.currentRev,
          previousAssetRevision: assetStatus.previousRev,
          fittedRevision: assetStatus.fittedRev,
          supportedKinds: listRenderKinds(),
          browserAlive: poolStatus.browserAlive,
          pageHealthy: poolStatus.pageHealthy,
          pageCrashed: poolStatus.pageCrashed,
          shmMode: poolStatus.shmMode,
          devShmActive: poolStatus.devShmActive,
          draining: poolStatus.draining,
          queueDepth: poolStatus.queueDepth,
          activeRenders: poolStatus.activeRenders,
          rssMb: poolStatus.rssMb,
          cgroupMemMb: poolStatus.cgroupMemMb,
          tmpUsedMb: poolStatus.tmpUsedMb,
          tmpTotalMb: poolStatus.tmpTotalMb,
          shmUsedMb: poolStatus.shmUsedMb,
          shmTotalMb: poolStatus.shmTotalMb,
          uptimeSec: Math.floor((Date.now() - startedAt) / 1000),
          metrics: {
            launches: poolStatus.launches,
            recycles: poolStatus.recycles,
            crashes: poolStatus.crashes,
            pageCrashes: poolStatus.pageCrashes,
            browserCrashes: poolStatus.browserCrashes,
            recoveries: poolStatus.recoveries,
            recoveredRenders: poolStatus.recoveredRenders,
            completed: poolStatus.completed,
            failed: poolStatus.failed,
            aborted: poolStatus.aborted,
            timeouts: poolStatus.timeouts,
            queueRejected: poolStatus.queueRejected,
            rendersSinceRestart: poolStatus.rendersSinceRestart,
            lastCrashAt: poolStatus.lastCrashAt,
            lastCrashKind: poolStatus.lastCrashKind,
            lastCrashReason: poolStatus.lastCrashReason
          }
        });
        return;
      }

      if (p === '/internal/sync-assets' && method === 'POST') {
        const raw = await readBodyLimited(req, 4096);
        const v = auth.verify({ method, path: p, headers: req.headers, rawBody: raw, requireProtocol: false });
        if (!v.ok) {
          sendJson(res, v.status, { ok: false, code: v.code, error: v.error });
          return;
        }
        const syncRes = await assetSyncer.syncNow({ timeoutMs: 25_000, force: u.searchParams.get('force') === '1' });
        sendJson(res, 200, { ok: true, ...syncRes, status: assetSyncer.getStatus() });
        return;
      }

      if (p === '/internal/drain' && method === 'POST') {
        const raw = await readBodyLimited(req, 4096);
        const v = auth.verify({ method, path: p, headers: req.headers, rawBody: raw, requireProtocol: false });
        if (!v.ok) {
          sendJson(res, v.status, { ok: false, code: v.code, error: v.error });
          return;
        }
        const timeoutMs = Math.max(1000, Math.min(60_000, Number(u.searchParams.get('timeoutMs')) || 25_000));
        logger('info', 'drain_started', { reqId, timeoutMs });
        await pool.drain(timeoutMs);
        sendJson(res, 200, { ok: true, drained: true });
        return;
      }

      if (p === '/v1/render' && method === 'POST') {
        const t0 = Date.now();
        const raw = await readBodyLimited(req, MAX_REQUEST_BODY_BYTES);
        const v = auth.verify({ method, path: p, headers: req.headers, rawBody: raw, requireProtocol: true });
        if (!v.ok) {
          sendJson(res, v.status, { ok: false, code: v.code, error: v.error });
          return;
        }

        let payload;
        try {
          payload = JSON.parse(raw.toString('utf8'));
        } catch {
          sendJson(res, 400, { ok: false, code: 'INVALID_JSON', error: '请求体 JSON 无效' });
          return;
        }

        const spec = payload?.spec;
        const specCheck = validateRenderSpec(spec);
        if (!specCheck.ok) {
          sendJson(res, 400, { ok: false, code: specCheck.code, error: specCheck.error });
          return;
        }
        reqLogMeta = {
          kind: spec.kind,
          theme: spec.theme || payload?.userTheme || 'auto',
          region: spec.region || '',
          sheetCount: spec.sheetCount ?? spec.customLimit ?? null
        };

        const requestedTimeout = req.headers['x-render-timeout-ms'] ?? payload?.timeoutMs;
        const budgetMs = renderTimeoutBudgetMs(spec, requestedTimeout);
        const deadlineMs = t0 + budgetMs;

        // Wire HTTP client disconnect to AbortController so cancelled requests stop wasting CPU/RAM
        const abortController = new AbortController();
        const onClose = () => {
          if (!res.writableEnded) abortController.abort(new Error('client closed'));
        };
        req.on('close', onClose);
        res.on('close', onClose);

        try {
          const expectedAssetRev = String(req.headers['x-deepchuni-asset-rev'] || payload?.expectedAssetRev || '').trim();
          const snap = await assetSyncer.resolveSnapshot(expectedAssetRev, {
            timeoutMs: Math.min(4000, Math.max(500, deadlineMs - Date.now() - 2000))
          });
          if (!snap.ok) {
            sendJson(res, 409, { ok: false, code: snap.code, error: snap.error });
            return;
          }

          const maxBytes = Math.max(100_000, Math.min(4_500_000, Number(payload?.maxBytes) || 4_500_000));
          const preloadedData = {
            spec,
            account: payload?.account || null,
            userTheme: payload?.userTheme || '',
            ...(payload?.songInfo ? { songInfo: payload.songInfo } : {})
          };

          const { bytes, meta } = await pool.enqueue({
            preloadedData,
            maxBytes,
            snapshotRev: snap.rev,
            fittedRev: snap.fittedRev || assetSyncer.state.fittedRev || '',
            deadlineMs,
            signal: abortController.signal,
            requestId: reqId,
            meta: reqLogMeta
          });

          if (res.writableEnded || abortController.signal.aborted) return;

          const metaHeader = Buffer.from(JSON.stringify({
            ...meta,
            renderRevision: buildInfo.renderRevision || '',
            protocolVersion: RENDER_PROTOCOL_VERSION,
            assetRevision: snap.rev,
            snapshotSlot: snap.slot,
            totalMs: Date.now() - t0
          })).toString('base64');

          res.writeHead(200, {
            'Content-Type': meta.contentType || 'image/jpeg',
            'Content-Length': String(bytes.byteLength),
            'Cache-Control': 'no-store',
            'X-Request-Id': reqId,
            'X-Render-Protocol': String(RENDER_PROTOCOL_VERSION),
            'X-DeepChuni-Render-Rev': buildInfo.renderRevision || '',
            'X-DeepChuni-Asset-Rev': snap.rev,
            'X-Render-Meta': metaHeader
          });
          res.end(bytes);

          logger('info', 'render_ok', {
            reqId,
            kind: spec.kind,
            theme: spec.theme || payload?.userTheme || 'auto',
            bytes: bytes.byteLength,
            width: meta.width,
            height: meta.height,
            recovered: Boolean(meta.recovered),
            queueMs: meta.queueMs,
            renderMs: meta.renderMs,
            totalMs: Date.now() - t0,
            snapshotSlot: snap.slot,
            callerRenderRev: String(req.headers['x-deepchuni-render-rev'] || '').slice(0, 16)
          });
        } finally {
          req.off('close', onClose);
          res.off('close', onClose);
        }
        return;
      }

      sendJson(res, 404, { ok: false, code: 'NOT_FOUND', error: 'Endpoint not found' });
    } catch (err) {
      const status = err instanceof RenderError ? err.status : 500;
      const code = err instanceof RenderError ? err.code : 'INTERNAL_ERROR';
      logger(status >= 500 ? 'error' : 'warn', 'render_error', {
        reqId,
        path: p,
        ...(reqLogMeta ? { kind: reqLogMeta.kind, theme: reqLogMeta.theme } : {}),
        status,
        code,
        elapsedMs: Date.now() - reqStartedAt,
        message: String(err?.message || err).slice(0, 200)
      });
      if (!res.headersSent && !res.writableEnded) {
        sendJson(res, status, { ok: false, code, error: String(err?.message || 'Internal error') });
      }
    }
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => resolve());
  });
  const actualPort = server.address().port;
  const serviceUrl = `http://${host === '0.0.0.0' ? '127.0.0.1' : host}:${actualPort}`;
  logger('info', 'render_service_listening', {
    url: serviceUrl,
    renderRevision: buildInfo.renderRevision || '',
    protocolVersion: RENDER_PROTOCOL_VERSION,
    assetRevision: assetSyncer.state.current?.rev || ''
  });

  return {
    server,
    pool,
    assetSyncer,
    localAssets,
    url: serviceUrl,
    port: actualPort,
    async close({ drainTimeoutMs = 10_000 } = {}) {
      assetSyncer.stopPolling();
      await pool.drain(drainTimeoutMs);
      await new Promise(resolve => server.close(() => resolve()));
      await localAssets.stop();
    }
  };
}

// CLI entrypoint when launched directly (`node services/render-node/server.mjs`)
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const svc = await createRenderService();
  let shuttingDown = false;
  const shutdown = async (sig) => {
    if (shuttingDown) return;
    shuttingDown = true;
    defaultLogger('info', 'shutdown_signal', { signal: sig });
    await svc.close({ drainTimeoutMs: 25_000 });
    process.exit(0);
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}
