// Loopback-only internal HTTP server for Chromium inside the render container.
// Serves lean render shell, bundled theme/font/icon static assets, snapshot-consistent data,
// and disk-LRU-cached dynamic assets from allowlisted origin only.
import crypto from 'node:crypto';
import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';

import { signRenderRequest } from './auth.mjs';

const chartModule = /^\/chart-kit\/[\w-]{1,64}\/(?:sdk\/(?:chart|overview|chunks\/[\w-]+)\.js|charts\/[a-f0-9]{64}\.mck|songs\/\d{4}\.json|assets\/(?:[\w-]+\/)*[\w-]+\.(?:json|webp|webp\.bin|bin))$/;
const ALLOWED_PROXY_PATTERNS = [
  chartModule,
  /^\/api\/chart-key$/,
  /^\/theme\/[^/?#]+$/,
  /^\/jacket\/\d{1,7}$/,
  /^\/_jackets\/[a-f0-9]{64}\.webp$/,
  /^\/game-art\/(?:character|trophy|plate|icon)\/\d{1,7}$/,
  /^\/penguin-asset\/(?:icon|tex|base)\/[a-zA-Z0-9_.-]{1,64}$/,
  /^\/api\/chart-sheet\/[a-z0-9_-]{1,24}\/[a-z0-9_-]{1,32}\/[a-z0-9_-]{1,16}\.webp$/i,
  /^\/api\/chart-layer\/[a-z0-9_-]{1,24}\/(?:bg|obj)\/[a-z0-9_.-]{1,64}\.webp$/i,
  /^\/api\/games\/chartle\/layer$/,
  /^\/api\/jackets\/manifest$/,
  /^\/api\/catalog(?:\/query)?$/,
  /^\/api\/fitted-constants$/,
  /^\/api\/profile-trophies$/,
  /^\/api\/leaderboard\/avatar\/[a-z0-9_-]{4,80}$/i,
  /^\/api\/collectibles\/asset\/[a-f0-9-]{36}$/,
  /^\/asset\/(?:profile-trophies|chartle-crops151|sdvxin-charts151)$/
];

function isAllowedProxyPath(pathname) {
  return ALLOWED_PROXY_PATTERNS.some(re => re.test(pathname));
}

function isImmutableProxyPath(pathname) {
  if(chartModule.test(pathname))return true;
  return (
    /^\/_jackets\/[a-f0-9]{64}\.webp$/.test(pathname) ||
    /^\/api\/chart-sheet\//.test(pathname) ||
    /^\/api\/chart-layer\//.test(pathname) ||
    /^\/jacket\/\d{1,7}$/.test(pathname) ||
    /^\/penguin-asset\/(?:icon|tex|base)\//.test(pathname) ||
    /^\/theme\//.test(pathname)
  );
}

// Strictly content-addressed or immutable sdvx sheet/layer paths eligible for 30-day disk LRU retention.
function isLongTtlImmutablePath(pathname) {
  return (
    /^\/_jackets\/[a-f0-9]{64}\.webp$/.test(pathname) ||
    /^\/penguin-asset\/(?:icon|tex|base)\//.test(pathname) ||
    /^\/api\/chart-sheet\//.test(pathname) ||
    /^\/api\/chart-layer\//.test(pathname)
  );
}

// Decode the deterministic opaque chartle token inside the trusted loopback render container
// so repeated chartle rounds share the exact same immutable chart-sheet disk/RAM cache.
function decodeChartleSheetCacheKey(searchParams) {
  const tok = searchParams.get('t') || '';
  const layer = searchParams.get('l') || 'sheet';
  if (!tok || tok.length > 128 || layer !== 'sheet') return null;
  try {
    const pad = tok.replace(/-/g, '+').replace(/_/g, '/');
    const bin = Buffer.from(pad + '='.repeat((4 - (pad.length % 4)) % 4), 'base64').toString('latin1');
    const mask = 'DC151CHARTLE';
    let dec = '';
    for (let i = 0; i < bin.length; i++) {
      dec += String.fromCharCode(bin.charCodeAt(i) ^ mask.charCodeAt(i % mask.length));
    }
    const spec = JSON.parse(dec);
    const folder = String(spec?.f || '');
    const sid = String(spec?.i || '');
    const diff = String(spec?.d || '');
    if (!/^(?:\d{2}|end)$/.test(folder) || !/^[a-z0-9]{1,8}$/.test(sid) || !/^(?:exp|mst|ult|end)$/.test(diff)) {
      return null;
    }
    return {
      cacheKey: `origin:/api/chart-sheet/${folder}/${sid}/${diff}.webp`,
      directPath: `/api/chart-sheet/${folder}/${sid}/${diff}.webp`
    };
  } catch {
    return null;
  }
}

export class LocalAssetServer {
  constructor({
    renderAppDir,
    renderStaticDir,
    assetSyncer,
    originBaseUrl = '',
    chartSecret = '',
    jacketsDir = '',
    jacketManifestPath = '',
    proxyTimeoutMs = 10_000,
    maxMemProxyBytes = 64 * 1024 * 1024
  }) {
    this.chartSecret = chartSecret;
    this.renderAppDir = path.resolve(renderAppDir);
    this.renderStaticDir = path.resolve(renderStaticDir);
    this.assetSyncer = assetSyncer;
    this.originBaseUrl = String(originBaseUrl || '').replace(/\/$/, '');
    this.jacketsDir = jacketsDir ? path.resolve(jacketsDir) : '';
    this.jacketManifestPath = jacketManifestPath ? path.resolve(jacketManifestPath) : '';
    this.proxyTimeoutMs = proxyTimeoutMs;
    this.maxMemProxyBytes = Math.max(8 * 1024 * 1024, Number(maxMemProxyBytes) || 64 * 1024 * 1024);

    this.shellHtml = '';
    this.fontsCss = '';
    this.bundleJs = '';
    this.buildInfo = null;
    this.staticManifest = { theme: {}, asset: {} };
    this.localJacketManifest = null;
    this.memStatic = new Map();
    this.memProxy = new Map(); // cacheKey -> { body: Buffer, contentType, expiresAt }
    this.memProxyBytes = 0;
    this.memQueryCache = new Map(); // `${snapRev}:${qKey}` -> Buffer
    this.inflightProxy = new Map(); // key -> Promise
    this.activeMetrics = null;
    this.server = null;
    this.port = 0;
  }

  beginRenderMetrics() {
    this.activeMetrics = {
      requests: 0,
      staticHits: 0,
      memHits: 0,
      diskHits: 0,
      originFetches: 0,
      originMs: 0,
      originBytes: 0
    };
    return this.activeMetrics;
  }

  endRenderMetrics() {
    const out = this.activeMetrics ? { ...this.activeMetrics, originMs: Math.round(this.activeMetrics.originMs) } : null;
    this.activeMetrics = null;
    return out;
  }

  getMemProxy(cacheKey) {
    if (!cacheKey) return null;
    const hit = this.memProxy.get(cacheKey);
    if (!hit) return null;
    if (hit.expiresAt && hit.expiresAt < Date.now()) {
      this.memProxy.delete(cacheKey);
      this.memProxyBytes = Math.max(0, this.memProxyBytes - hit.body.byteLength);
      return null;
    }
    // Refresh LRU order
    this.memProxy.delete(cacheKey);
    this.memProxy.set(cacheKey, hit);
    return hit;
  }

  putMemProxy(cacheKey, body, contentType, ttlMs = 6 * 3600_000) {
    if (!cacheKey || !body?.byteLength || body.byteLength > 4 * 1024 * 1024) return;
    const existing = this.memProxy.get(cacheKey);
    if (existing) {
      this.memProxyBytes = Math.max(0, this.memProxyBytes - existing.body.byteLength);
      this.memProxy.delete(cacheKey);
    }
    while (this.memProxy.size >= 2048 || this.memProxyBytes + body.byteLength > this.maxMemProxyBytes) {
      const oldestKey = this.memProxy.keys().next().value;
      if (oldestKey === undefined) break;
      const oldest = this.memProxy.get(oldestKey);
      this.memProxy.delete(oldestKey);
      if (oldest) this.memProxyBytes = Math.max(0, this.memProxyBytes - oldest.body.byteLength);
    }
    this.memProxy.set(cacheKey, {
      body,
      contentType: contentType || 'application/octet-stream',
      expiresAt: Date.now() + ttlMs
    });
    this.memProxyBytes += body.byteLength;
  }

  async warmCommonAssets() {
    if (!this.originBaseUrl) return;
    const snapRev = this.assetSyncer?.state?.current?.rev || 'default';
    const tasks = [];
    if (!this.localJacketManifest) {
      tasks.push(this.proxyFromOrigin('/api/jackets/manifest?v=103', { cacheKey: 'origin:/api/jackets/manifest', ttlMs: 24 * 3600_000 }).catch(() => null));
    }
    for (const [region, cv] of [['cn', '24527'], ['jp', '25500'], ['jp', '25000']]) {
      tasks.push((async () => {
        const qKey = `${region}_${cv}`;
        const memKey = `${snapRev}:${qKey}`;
        if (this.memQueryCache.has(memKey)) return;
        const disk = this.assetSyncer ? await this.assetSyncer.readSnapshotQueryCache(snapRev, qKey) : null;
        if (disk) {
          this.setMemQuery(memKey, disk);
          return;
        }
        const proxied = await this.proxyFromOrigin(`/api/catalog/query?region=${encodeURIComponent(region)}&constantVersion=${encodeURIComponent(cv)}`).catch(() => null);
        if (proxied && proxied.status === 200 && proxied.body.byteLength > 0) {
          this.setMemQuery(memKey, proxied.body);
          if (this.assetSyncer) await this.assetSyncer.writeSnapshotQueryCache(snapRev, qKey, proxied.body).catch(() => {});
        }
      })());
    }
    await Promise.allSettled(tasks);
  }

  setMemQuery(memKey, buf) {
    if (this.memQueryCache.size >= 6) {
      const oldest = this.memQueryCache.keys().next().value;
      if (oldest !== undefined) this.memQueryCache.delete(oldest);
    }
    this.memQueryCache.set(memKey, buf);
  }

  async start() {
    this.shellHtml = await fsp.readFile(path.join(this.renderAppDir, 'render-shell.html'), 'utf8');
    this.fontsCss = await fsp.readFile(path.join(this.renderAppDir, 'render-fonts.css'), 'utf8');
    this.bundleJs = await fsp.readFile(path.join(this.renderAppDir, 'render-bundle.js'), 'utf8');
    this.staticManifest = JSON.parse(await fsp.readFile(path.join(this.renderAppDir, 'static-manifest.json'), 'utf8'));
    this.buildInfo = JSON.parse(await fsp.readFile(path.join(this.renderAppDir, 'render-build-info.json'), 'utf8'));
    if (this.jacketManifestPath && fs.existsSync(this.jacketManifestPath)) {
      try {
        const raw = JSON.parse(await fsp.readFile(this.jacketManifestPath, 'utf8'));
        const files = {};
        for (const [id, entry] of Object.entries(raw?.files || {})) {
          const fname = typeof entry === 'string' ? entry : (entry?.asset ? `${entry.asset}.webp` : entry?.file);
          if (fname && /^[a-f0-9]{64}\.webp$/.test(fname)) {
            files[id] = '/_jackets/' + fname;
          }
        }
        this.localJacketManifest = { version: 103, files };
      } catch {}
    }

    this.server = http.createServer((req, res) => {
      this.handleRequest(req, res).catch(err => {
        if (!res.headersSent) {
          res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: String(err?.message || 'local asset error') }));
        }
      });
    });

    await new Promise((resolve, reject) => {
      this.server.once('error', reject);
      this.server.listen(0, '127.0.0.1', () => {
        this.port = this.server.address().port;
        resolve();
      });
    });
    return `http://127.0.0.1:${this.port}`;
  }

  get baseUrl() {
    return this.port ? `http://127.0.0.1:${this.port}` : '';
  }

  async stop() {
    if (!this.server) return;
    await new Promise(resolve => this.server.close(() => resolve()));
    this.server = null;
    this.port = 0;
  }

  async readStaticBlob(sha) {
    if (this.memStatic.has(sha)) return this.memStatic.get(sha);
    const buf = await fsp.readFile(path.join(this.renderStaticDir, sha));
    if (this.memStatic.size < 256) this.memStatic.set(sha, buf);
    return buf;
  }

  async proxyFromOrigin(reqUrl, { cacheKey = null, ttlMs = 7 * 86400_000 } = {}) {
    if (cacheKey) {
      const memHit = this.getMemProxy(cacheKey);
      if (memHit) {
        if (this.activeMetrics) this.activeMetrics.memHits += 1;
        return { status: 200, contentType: memHit.contentType, body: memHit.body, fromCache: 'mem' };
      }
      if (this.assetSyncer) {
        const hit = await this.assetSyncer.getCachedAsset(cacheKey);
        if (hit) {
          this.putMemProxy(cacheKey, hit.bytes, hit.contentType, Math.min(ttlMs, 6 * 3600_000));
          if (this.activeMetrics) this.activeMetrics.diskHits += 1;
          return { status: 200, contentType: hit.contentType, body: hit.bytes, fromCache: 'disk' };
        }
      }
    }
    if (!this.originBaseUrl) return null;
    const inflightKey = cacheKey || `url:${reqUrl}`;
    if (this.inflightProxy.has(inflightKey)) {
      return this.inflightProxy.get(inflightKey);
    }
    const task = (async () => {
      const t0 = performance.now();
      const target = this.originBaseUrl + reqUrl;
      const res = await fetch(target, {
        method: 'GET',
        signal: AbortSignal.timeout(this.proxyTimeoutMs),
        ...(reqUrl.startsWith('/api/chart-key?')?{redirect:'error'}:{}),
        headers: { 'User-Agent': 'DeepChuni-Renderer/1',
          ...(this.chartSecret && reqUrl.startsWith('/api/chart-key?')
            ? signRenderRequest({secret:this.chartSecret,method:'GET',path:'/api/chart-key',body:new URL(target).search}) : {})
        }
      });
      if (!res.ok) {
        if (this.activeMetrics) {
          this.activeMetrics.originFetches += 1;
          this.activeMetrics.originMs += performance.now() - t0;
        }
        return { status: res.status, contentType: res.headers.get('content-type') || 'text/plain', body: Buffer.alloc(0) };
      }
      const body = Buffer.from(await res.arrayBuffer());
      const contentType = res.headers.get('content-type') || 'application/octet-stream';
      if (this.activeMetrics) {
        this.activeMetrics.originFetches += 1;
        this.activeMetrics.originMs += performance.now() - t0;
        this.activeMetrics.originBytes += body.byteLength;
      }
      if (cacheKey && body.byteLength > 0) {
        this.putMemProxy(cacheKey, body, contentType, Math.min(ttlMs, 6 * 3600_000));
        if (this.assetSyncer) {
          // Persist to disk asynchronously without blocking Chromium response
          this.assetSyncer.putCachedAsset(cacheKey, body, contentType, ttlMs).catch(() => {});
        }
      }
      return { status: 200, contentType, body, fromCache: false };
    })().finally(() => {
      this.inflightProxy.delete(inflightKey);
    });
    this.inflightProxy.set(inflightKey, task);
    return task;
  }

  async handleRequest(req, res) {
    const u = new URL(req.url || '/', 'http://127.0.0.1');
    const p = u.pathname;
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405);
      res.end();
      return;
    }
    if (this.activeMetrics && p !== '/render') this.activeMetrics.requests += 1;

    if (p === '/render') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(req.method === 'HEAD' ? undefined : this.shellHtml);
      return;
    }
    if (p === '/render-fonts.css') {
      res.writeHead(200, { 'Content-Type': 'text/css; charset=utf-8', 'Cache-Control': 'public, max-age=31536000, immutable' });
      res.end(req.method === 'HEAD' ? undefined : this.fontsCss);
      return;
    }
    if (p === '/render-bundle.js') {
      res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'public, max-age=31536000, immutable' });
      res.end(req.method === 'HEAD' ? undefined : this.bundleJs);
      return;
    }

    // 1. Static bundled theme assets & fonts (/theme/:id)
    if (p.startsWith('/theme/')) {
      let id = decodeURIComponent(p.slice(7));
      const aliases = { 'irodori-sd-02': 'irodori-sd-04', 'irodori-sd-01': 'irodori-sd-03' };
      if (aliases[id]) id = aliases[id];
      const wantHead = u.searchParams.get('head') === '1';
      const headItem = wantHead && this.staticManifest.theme?.[id + '-head'];
      const item = headItem || this.staticManifest.theme?.[id];
      // For bundled theme art / fonts / mascots without dynamic remote headshot override, serve locally!
      if (item && (!wantHead || headItem)) {
        const buf = await this.readStaticBlob(item.file);
        res.writeHead(200, { 'Content-Type': item.type, 'Content-Length': String(buf.byteLength), 'Cache-Control': 'public, max-age=31536000, immutable' });
        res.end(req.method === 'HEAD' ? undefined : buf);
        return;
      }
      // For head=1, try origin (which serves R2/LXNS headshots) with disk LRU cache, then fallback to bundled static asset
      if (wantHead && this.originBaseUrl) {
        const proxied = await this.proxyFromOrigin(`${p}${u.search}`, { cacheKey: `theme-head:${id}` }).catch(() => null);
        if (proxied && proxied.status === 200 && proxied.body.byteLength > 0) {
          res.writeHead(200, { 'Content-Type': proxied.contentType, 'Content-Length': String(proxied.body.byteLength), 'Cache-Control': 'public, max-age=86400' });
          res.end(req.method === 'HEAD' ? undefined : proxied.body);
          return;
        }
      }
      if (item) {
        const buf = await this.readStaticBlob(item.file);
        res.writeHead(200, { 'Content-Type': item.type, 'Content-Length': String(buf.byteLength), 'Cache-Control': 'public, max-age=86400' });
        res.end(req.method === 'HEAD' ? undefined : buf);
        return;
      }
      if (this.originBaseUrl) {
        const proxied = await this.proxyFromOrigin(`${p}${u.search}`, { cacheKey: `theme:${id}:${wantHead ? 'h' : 'f'}` }).catch(() => null);
        if (proxied && proxied.status === 200 && proxied.body.byteLength > 0) {
          res.writeHead(200, { 'Content-Type': proxied.contentType, 'Content-Length': String(proxied.body.byteLength), 'Cache-Control': 'public, max-age=86400' });
          res.end(req.method === 'HEAD' ? undefined : proxied.body);
          return;
        }
      }
      const fallback = this.staticManifest.theme?.['mascot-4600'] || this.staticManifest.theme?.['mascot-0'];
      if (fallback) {
        const buf = await this.readStaticBlob(fallback.file);
        res.writeHead(200, { 'Content-Type': fallback.type, 'Content-Length': String(buf.byteLength) });
        res.end(req.method === 'HEAD' ? undefined : buf);
        return;
      }
      res.writeHead(404);
      res.end();
      return;
    }

    // 2. Bundled icons & snapshot JSON assets (/asset/:name)
    if (p.startsWith('/asset/')) {
      const name = p.slice(7);
      const item = this.staticManifest.asset?.[name];
      if (item) {
        const buf = await this.readStaticBlob(item.file);
        res.writeHead(200, { 'Content-Type': item.type, 'Content-Length': String(buf.byteLength), 'Cache-Control': 'public, max-age=31536000, immutable' });
        res.end(req.method === 'HEAD' ? undefined : buf);
        return;
      }
      const snapRev = u.searchParams.get('snapshot') || this.assetSyncer?.state?.current?.rev || '';
      if ((name === 'profile-trophies' || name === 'chartle-crops151' || name === 'sdvxin-charts151') && this.assetSyncer) {
        const buf = await this.assetSyncer.readSnapshotFile(snapRev, `${name}.json`);
        if (buf) {
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': String(buf.byteLength) });
          res.end(req.method === 'HEAD' ? undefined : buf);
          return;
        }
      }
    }

    // 3. Snapshot-isolated data APIs
    if (p === '/api/fitted-constants') {
      const snapRev = u.searchParams.get('snapshot') || this.assetSyncer?.state?.current?.rev || '';
      const localFit = this.assetSyncer ? await this.assetSyncer.readSnapshotFile(snapRev, 'fitted-constants.json') : null;
      if (localFit) {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': String(localFit.byteLength) });
        res.end(req.method === 'HEAD' ? undefined : localFit);
        return;
      }
    }

    if (p === '/api/profile-trophies') {
      const snapRev = u.searchParams.get('snapshot') || this.assetSyncer?.state?.current?.rev || '';
      const buf = this.assetSyncer ? await this.assetSyncer.readSnapshotFile(snapRev, 'profile-trophies.json') : null;
      if (buf) {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': String(buf.byteLength) });
        res.end(req.method === 'HEAD' ? undefined : buf);
        return;
      }
    }

    if (p === '/api/catalog/query') {
      const region = u.searchParams.get('region') || 'cn';
      const cv = u.searchParams.get('constantVersion') || '24527';
      const snapRev = u.searchParams.get('snapshot') || this.assetSyncer?.state?.current?.rev || 'default';
      const epRaw = String(u.searchParams.get('ep') || '').trim();
      const epHash = epRaw ? crypto.createHash('sha256').update(epRaw).digest('hex').slice(0, 12) : '';
      const qKey = epHash ? `${region}_${cv}_${epHash}` : `${region}_${cv}`;
      const memKey = `${snapRev}:${qKey}`;
      const memHit = this.memQueryCache.get(memKey);
      if (memHit) {
        if (this.activeMetrics) this.activeMetrics.memHits += 1;
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': String(memHit.byteLength) });
        res.end(req.method === 'HEAD' ? undefined : memHit);
        return;
      }
      const baseKey = `${region}_${cv}`;
      const cached = this.assetSyncer
        ? (await this.assetSyncer.readSnapshotQueryCache(snapRev, qKey)
          || (!this.originBaseUrl && epHash ? await this.assetSyncer.readSnapshotQueryCache(snapRev, baseKey) : null))
        : null;
      if (cached) {
        this.setMemQuery(memKey, cached);
        if (this.activeMetrics) this.activeMetrics.diskHits += 1;
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': String(cached.byteLength) });
        res.end(req.method === 'HEAD' ? undefined : cached);
        return;
      }
      if (this.originBaseUrl) {
        const originPath = `/api/catalog/query?region=${encodeURIComponent(region)}&constantVersion=${encodeURIComponent(cv)}`;
        const proxied = await this.proxyFromOrigin(originPath);
        if (proxied && proxied.status === 200 && proxied.body.byteLength > 0) {
          this.setMemQuery(memKey, proxied.body);
          if (this.assetSyncer) {
            this.assetSyncer.writeSnapshotQueryCache(snapRev, qKey, proxied.body).catch(() => {});
          }
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': String(proxied.body.byteLength) });
          res.end(req.method === 'HEAD' ? undefined : proxied.body);
          return;
        }
      }
      res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: 'Catalog query unavailable' }));
      return;
    }

    if (p === '/api/catalog') {
      const snapRev = u.searchParams.get('snapshot') || this.assetSyncer?.state?.current?.rev || '';
      const buf = this.assetSyncer ? await this.assetSyncer.readSnapshotFile(snapRev, 'catalog-24000.json') : null;
      if (buf) {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': String(buf.byteLength) });
        res.end(req.method === 'HEAD' ? undefined : buf);
        return;
      }
    }

    // 4. Jacket manifest & bundled/cached jackets
    if (p === '/api/jackets/manifest' && this.localJacketManifest) {
      const body = Buffer.from(JSON.stringify(this.localJacketManifest));
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': String(body.byteLength) });
      res.end(req.method === 'HEAD' ? undefined : body);
      return;
    }

    if (/^\/_jackets\/[a-f0-9]{64}\.webp$/.test(p) && this.jacketsDir) {
      const fname = p.slice('/_jackets/'.length);
      const localPath = path.join(this.jacketsDir, fname);
      if (fs.existsSync(localPath)) {
        const buf = await fsp.readFile(localPath);
        res.writeHead(200, { 'Content-Type': 'image/webp', 'Content-Length': String(buf.byteLength), 'Cache-Control': 'public, max-age=31536000, immutable' });
        res.end(req.method === 'HEAD' ? undefined : buf);
        return;
      }
    }

    // 5. Strict allowlisted origin proxy with RAM + disk LRU cache
    if (isAllowedProxyPath(p) && this.originBaseUrl) {
      let cacheKey = `origin:${p}`;
      let fetchPath = `${p}${u.search}`;
      let ttlMs = isLongTtlImmutablePath(p) ? 30 * 86400_000 : 7 * 86400_000;
      if (p === '/api/chart-key') {
        cacheKey = null;
        if(!/^\?id=\d{4}_0[0-5]&revision=[1-9]\d*$/.test(u.search)){
          res.writeHead(400,{'Cache-Control':'no-store'});res.end();return;
        }
      } else if (p === '/api/games/chartle/layer') {
        const decoded = decodeChartleSheetCacheKey(u.searchParams);
        if (decoded) {
          cacheKey = decoded.cacheKey;
          ttlMs = 30 * 86400_000;
        } else {
          cacheKey = null;
        }
      } else if (p === '/api/jackets/manifest') {
        ttlMs = 24 * 3600_000;
      } else if (p.startsWith('/api/leaderboard/avatar/')) {
        // A player's own picture: it can be replaced or hidden at any time, so it is never kept in memory or on disk.
        cacheKey = null;
      }
      const proxied = await this.proxyFromOrigin(fetchPath, { cacheKey, ttlMs }).catch(() => null);
      if (proxied && proxied.status === 200 && proxied.body.byteLength > 0) {
        const cacheCtl = isImmutableProxyPath(p)
          ? 'public, max-age=31536000, immutable'
          : (p === '/api/jackets/manifest' ? 'public, max-age=3600' : 'no-store');
        res.writeHead(200, {
          'Content-Type': proxied.contentType,
          'Content-Length': String(proxied.body.byteLength),
          'Cache-Control': cacheCtl
        });
        res.end(req.method === 'HEAD' ? undefined : proxied.body);
        return;
      }
      res.writeHead(proxied?.status || 502);
      res.end();
      return;
    }

    res.writeHead(404);
    res.end();
  }
}
