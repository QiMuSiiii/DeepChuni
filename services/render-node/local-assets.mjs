// Loopback-only internal HTTP server for Chromium inside the render container.
// Serves lean render shell, bundled theme/font/icon static assets, snapshot-consistent data,
// and disk-LRU-cached dynamic assets from allowlisted origin only.
import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';

const ALLOWED_PROXY_PATTERNS = [
  /^\/theme\/[^/?#]+$/,
  /^\/jacket\/\d{1,7}$/,
  /^\/_jackets\/[a-f0-9]{64}\.webp$/,
  /^\/game-art\/(?:character|trophy|plate|icon)\/\d{1,7}$/,
  /^\/api\/chart-sheet\/[a-z0-9_-]{1,24}\/[a-z0-9_-]{1,32}\/[a-z0-9_-]{1,16}\.webp$/i,
  /^\/api\/chart-layer\/[a-z0-9_-]{1,24}\/(?:bg|obj)\/[a-z0-9_.-]{1,64}\.webp$/i,
  /^\/api\/games\/chartle\/layer$/,
  /^\/api\/jackets\/manifest$/,
  /^\/api\/catalog(?:\/query)?$/,
  /^\/api\/fitted-constants$/,
  /^\/api\/profile-trophies$/,
  /^\/asset\/(?:profile-trophies|chartle-crops151|sdvxin-charts151)$/
];

function isAllowedProxyPath(pathname) {
  return ALLOWED_PROXY_PATTERNS.some(re => re.test(pathname));
}

export class LocalAssetServer {
  constructor({
    renderAppDir,
    renderStaticDir,
    assetSyncer,
    originBaseUrl = '',
    jacketsDir = '',
    jacketManifestPath = '',
    proxyTimeoutMs = 10_000
  }) {
    this.renderAppDir = path.resolve(renderAppDir);
    this.renderStaticDir = path.resolve(renderStaticDir);
    this.assetSyncer = assetSyncer;
    this.originBaseUrl = String(originBaseUrl || '').replace(/\/$/, '');
    this.jacketsDir = jacketsDir ? path.resolve(jacketsDir) : '';
    this.jacketManifestPath = jacketManifestPath ? path.resolve(jacketManifestPath) : '';
    this.proxyTimeoutMs = proxyTimeoutMs;

    this.shellHtml = '';
    this.fontsCss = '';
    this.bundleJs = '';
    this.buildInfo = null;
    this.staticManifest = { theme: {}, asset: {} };
    this.localJacketManifest = null;
    this.memStatic = new Map();
    this.server = null;
    this.port = 0;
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
    if (cacheKey && this.assetSyncer) {
      const hit = await this.assetSyncer.getCachedAsset(cacheKey);
      if (hit) return { status: 200, contentType: hit.contentType, body: hit.bytes, fromCache: true };
    }
    if (!this.originBaseUrl) return null;
    const target = this.originBaseUrl + reqUrl;
    const res = await fetch(target, {
      method: 'GET',
      signal: AbortSignal.timeout(this.proxyTimeoutMs),
      headers: { 'User-Agent': 'DeepChuni-Renderer/1' }
    });
    if (!res.ok) return { status: res.status, contentType: res.headers.get('content-type') || 'text/plain', body: Buffer.alloc(0) };
    const body = Buffer.from(await res.arrayBuffer());
    const contentType = res.headers.get('content-type') || 'application/octet-stream';
    if (cacheKey && this.assetSyncer && body.byteLength > 0) {
      await this.assetSyncer.putCachedAsset(cacheKey, body, contentType, ttlMs).catch(() => {});
    }
    return { status: 200, contentType, body, fromCache: false };
  }

  async handleRequest(req, res) {
    const u = new URL(req.url || '/', 'http://127.0.0.1');
    const p = u.pathname;
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405);
      res.end();
      return;
    }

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
      const item = this.staticManifest.theme?.[id];
      // For bundled theme art / fonts / mascots without dynamic remote headshot override, serve locally!
      if (item && !wantHead) {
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
      const qKey = `${region}_${cv}`;
      const cached = this.assetSyncer ? await this.assetSyncer.readSnapshotQueryCache(snapRev, qKey) : null;
      if (cached) {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': String(cached.byteLength) });
        res.end(req.method === 'HEAD' ? undefined : cached);
        return;
      }
      if (this.originBaseUrl) {
        const originPath = `/api/catalog/query?region=${encodeURIComponent(region)}&constantVersion=${encodeURIComponent(cv)}`;
        const proxied = await this.proxyFromOrigin(originPath);
        if (proxied && proxied.status === 200 && proxied.body.byteLength > 0) {
          if (this.assetSyncer) {
            await this.assetSyncer.writeSnapshotQueryCache(snapRev, qKey, proxied.body).catch(() => {});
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

    // 5. Strict allowlisted origin proxy with disk LRU cache (ephemeral chartle token never cached)
    if (isAllowedProxyPath(p) && this.originBaseUrl) {
      const isEphemeral = p === '/api/games/chartle/layer';
      const cacheKey = isEphemeral ? null : `origin:${p}${p === '/api/jackets/manifest' ? '' : ''}`;
      const proxied = await this.proxyFromOrigin(`${p}${u.search}`, { cacheKey }).catch(() => null);
      if (proxied && proxied.status === 200 && proxied.body.byteLength > 0) {
        res.writeHead(200, { 'Content-Type': proxied.contentType, 'Content-Length': String(proxied.body.byteLength) });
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
