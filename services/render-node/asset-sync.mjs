// Incremental, rate-limited R2 & origin asset synchronizer with dual-snapshot (current + previous)
// consistency and bounded disk LRU cache for dynamic remote assets.
import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { signRenderRequest } from './auth.mjs';

const RENDER_DATASETS = [
  'catalog-24000',
  'deleted-songs-jp',
  'region-availability164',
  'history-snapshots',
  'profile-trophies',
  'sdvxin-charts151',
  'chartle-crops151',
  'jacket-index'
];

const FITTED_LATEST_KEY = 'statistics/fitted-constants/latest.json.gz';
const CATALOG_MANIFEST_KEY = 'catalog-data/manifest.json';

function hmacBytes(keyBytes, text) {
  return crypto.createHmac('sha256', keyBytes).update(text).digest();
}

function sha256Hex(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function safeRevSegment(rev) {
  const s = String(rev || '').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 48);
  return s || 'bundled';
}

function decodeAutoJson(buf) {
  const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  const plain = u8.byteLength >= 2 && u8[0] === 0x1f && u8[1] === 0x8b ? gunzipSync(u8) : Buffer.from(u8);
  return { plain, json: JSON.parse(plain.toString('utf8')) };
}

// Simple token-bucket rate limiter so background sync / image backfill never saturates a 12 Mbps link.
class BandwidthLimiter {
  constructor(kbps = 512) {
    this.bytesPerSec = Math.max(64, Number(kbps) || 512) * 1024;
    this.nextAvailableAt = Date.now();
  }

  async consume(bytes) {
    const n = Math.max(0, Number(bytes) || 0);
    if (!n) return;
    const now = Date.now();
    const start = Math.max(now, this.nextAvailableAt);
    const durationMs = Math.ceil((n / this.bytesPerSec) * 1000);
    this.nextAvailableAt = start + durationMs;
    const waitMs = start - now;
    if (waitMs > 5) {
      await new Promise(resolve => setTimeout(resolve, waitMs));
    }
  }
}

export class AssetSyncer {
  constructor(opts = {}) {
    this.dataDir = path.resolve(opts.dataDir || process.env.RENDER_DATA_DIR || './.work/render-data');
    this.snapshotsDir = path.join(this.dataDir, 'snapshots');
    this.cacheDir = path.join(this.dataDir, 'lru-cache');
    this.stateFile = path.join(this.dataDir, 'snapshots-state.json');
    this.seedSrcDir = opts.seedSrcDir ? path.resolve(opts.seedSrcDir) : null;
    this.maxCacheBytes = Math.max(32 * 1024 * 1024, Number(opts.maxCacheBytes || process.env.RENDER_CACHE_MAX_BYTES || 1536 * 1024 * 1024));
    this.cacheTtlMs = Math.max(3600_000, Number(opts.cacheTtlMs || 7 * 86400_000));
    this.rateLimiter = new BandwidthLimiter(opts.rateLimitKbps ?? process.env.ASSET_SYNC_RATE_LIMIT_KBPS ?? 512);
    this.pollIntervalMs = Math.max(30_000, Number(opts.pollIntervalMs || process.env.ASSET_SYNC_POLL_MS || 300_000));
    this.r2 = opts.r2 || (process.env.R2_ACCOUNT_ID && process.env.R2_BUCKET && process.env.R2_ACCESS_KEY_ID && process.env.R2_SECRET_ACCESS_KEY
      ? {
          accountId: process.env.R2_ACCOUNT_ID.trim(),
          bucket: process.env.R2_BUCKET.trim(),
          accessKeyId: process.env.R2_ACCESS_KEY_ID.trim(),
          secretAccessKey: process.env.R2_SECRET_ACCESS_KEY.trim(),
          endpoint: process.env.R2_ENDPOINT || ''
        }
      : null);
    this.r2Fetcher = opts.r2Fetcher || null; // Injectable for offline unit tests
    // Scheme A (Zero R2 credentials on HK): pull allowlisted catalog/fitted via HMAC-signed Worker endpoints
    this.workerSync = (opts.originSyncBaseUrl && opts.sharedSecret)
      ? { baseUrl: String(opts.originSyncBaseUrl).replace(/\/$/, ''), secret: String(opts.sharedSecret).trim() }
      : null;
    this.state = {
      current: null,
      previous: null,
      fittedRev: '',
      lastSyncAt: 0,
      lastError: ''
    };
    this.snapshotCache = new Map(); // rev -> { manifest, fitted, datasets: Map }
    this.snapshotFileMem = new Map(); // `${rev}:${relName}` -> Buffer (bounded in-RAM hot cache)
    this.inflightSync = null;
    this.pollTimer = null;
    this._writesSinceEvict = 0;
    this._lastEvictAt = 0;
    this._evictInflight = null;
  }

  hasRemoteR2() {
    return Boolean(this.r2Fetcher || this.workerSync || this.r2);
  }

  async init() {
    await fsp.mkdir(this.snapshotsDir, { recursive: true });
    await fsp.mkdir(this.cacheDir, { recursive: true });
    await this.loadPersistedState();

    // If no snapshot is active yet, seed from R2 if configured, else from local bundled src/ files.
    if (!this.state.current) {
      if (this.hasRemoteR2()) {
        await this.syncNow({ timeoutMs: 25_000 }).catch(err => {
          this.state.lastError = String(err?.message || err);
        });
      }
      if (!this.state.current && this.seedSrcDir) {
        await this.seedFromLocalSrc(this.seedSrcDir);
      }
    }
    return this.getStatus();
  }

  startPolling() {
    if (this.pollTimer || !this.hasRemoteR2()) return;
    this.pollTimer = setInterval(() => {
      this.syncNow({ timeoutMs: 25_000 }).catch(() => {});
    }, this.pollIntervalMs);
    this.pollTimer.unref?.();
  }

  stopPolling() {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  async loadPersistedState() {
    try {
      const raw = JSON.parse(await fsp.readFile(this.stateFile, 'utf8'));
      for (const slot of ['current', 'previous']) {
        const entry = raw?.[slot];
        if (!entry?.rev) continue;
        const dir = path.join(this.snapshotsDir, safeRevSegment(entry.rev));
        if (fs.existsSync(path.join(dir, 'manifest.json'))) {
          this.state[slot] = entry;
        }
      }
      if (!this.state.current && this.state.previous) {
        this.state.current = this.state.previous;
        this.state.previous = null;
      }
      if (raw?.fittedRev) this.state.fittedRev = String(raw.fittedRev);
    } catch {}
  }

  async persistState() {
    const tmp = `${this.stateFile}.tmp.${process.pid}.${Date.now()}`;
    await fsp.writeFile(tmp, JSON.stringify({
      current: this.state.current,
      previous: this.state.previous,
      fittedRev: this.state.fittedRev,
      updatedAt: new Date().toISOString()
    }, null, 2) + '\n');
    await fsp.rename(tmp, this.stateFile);
  }

  async seedFromLocalSrc(srcDir) {
    const files = {};
    const payloads = new Map();
    for (const id of RENDER_DATASETS) {
      const p = path.join(srcDir, `${id}.json`);
      if (!fs.existsSync(p)) continue;
      const raw = await fsp.readFile(p);
      JSON.parse(raw.toString('utf8'));
      const sha = sha256Hex(raw).slice(0, 16);
      files[id] = { key: `catalog-data/${id}.json.gz`, sha256: sha, rawBytes: raw.byteLength };
      payloads.set(id, raw);
    }
    const rev = sha256Hex(Object.entries(files).map(([k, v]) => `${k}:${v.sha256}`).join('|')).slice(0, 16);
    let fittedBuf = null;
    let fittedRev = 'static';
    const fittedPath = path.join(srcDir, 'fitted-constants188.json');
    if (fs.existsSync(fittedPath)) {
      fittedBuf = await fsp.readFile(fittedPath);
      JSON.parse(fittedBuf.toString('utf8'));
      fittedRev = sha256Hex(fittedBuf).slice(0, 16);
    }
    await this.commitSnapshot({
      rev,
      manifest: { schema: 1, revision: rev, source: 'local-seed', files },
      payloads,
      fittedBuf,
      fittedRev
    });
  }

  async fetchR2Object(key, signal = null) {
    if (this.r2Fetcher) {
      const res = await this.r2Fetcher(key, { signal });
      if (!res) return null;
      const buf = Buffer.isBuffer(res) ? res : Buffer.from(res.body || res);
      await this.rateLimiter.consume(buf.byteLength);
      return { bytes: buf, etag: res.etag || sha256Hex(buf).slice(0, 16) };
    }
    if (this.workerSync) {
      let apiPath = '';
      if (key === CATALOG_MANIFEST_KEY) apiPath = '/api/internal/render-assets/manifest';
      else if (key === FITTED_LATEST_KEY) apiPath = '/api/internal/render-assets/fitted';
      else if (key.startsWith('catalog-data/')) {
        const dsId = key.slice('catalog-data/'.length).replace(/\.json(?:\.gz)?$/, '');
        apiPath = `/api/internal/render-assets/dataset/${encodeURIComponent(dsId)}`;
      } else {
        throw new Error(`Disallowed key under Scheme A worker sync: ${key}`);
      }
      const headers = {
        'User-Agent': 'DeepChuni-Renderer-Sync/1',
        ...signRenderRequest({ secret: this.workerSync.secret, method: 'GET', path: apiPath, body: '' })
      };
      const res = await fetch(`${this.workerSync.baseUrl}${apiPath}`, { method: 'GET', headers, signal });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`Worker asset GET ${apiPath} failed: HTTP ${res.status}`);
      const chunks = [];
      if (res.body && typeof res.body.getReader === 'function') {
        const reader = res.body.getReader();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const buf = Buffer.from(value);
          chunks.push(buf);
          await this.rateLimiter.consume(buf.byteLength);
        }
      } else {
        const buf = Buffer.from(await res.arrayBuffer());
        chunks.push(buf);
        await this.rateLimiter.consume(buf.byteLength);
      }
      const bytes = Buffer.concat(chunks);
      const etag = String(res.headers.get('etag') || '').replace(/"/g, '') || sha256Hex(bytes).slice(0, 16);
      return { bytes, etag };
    }
    if (!this.r2) return null;
    const { accountId, bucket, accessKeyId, secretAccessKey, endpoint } = this.r2;
    const host = endpoint ? new URL(endpoint).host : `${accountId}.r2.cloudflarestorage.com`;
    const baseUrl = endpoint ? endpoint.replace(/\/$/, '') : `https://${host}`;
    const now = new Date();
    const amzDate = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
    const dateStamp = amzDate.slice(0, 8);
    const payloadHash = sha256Hex('');
    const canonicalUri = '/' + [bucket, ...String(key).split('/')].map(p =>
      encodeURIComponent(p).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase())
    ).join('/');
    const headers = { host, 'x-amz-content-sha256': payloadHash, 'x-amz-date': amzDate };
    const sorted = Object.keys(headers).sort();
    const canonicalHeaders = sorted.map(n => `${n}:${headers[n]}\n`).join('');
    const signedHeaders = sorted.join(';');
    const canonicalRequest = ['GET', canonicalUri, '', canonicalHeaders, signedHeaders, payloadHash].join('\n');
    const scope = `${dateStamp}/auto/s3/aws4_request`;
    const stringToSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha256Hex(canonicalRequest)].join('\n');
    const signingKey = hmacBytes(hmacBytes(hmacBytes(hmacBytes(Buffer.from('AWS4' + secretAccessKey), dateStamp), 'auto'), 's3'), 'aws4_request');
    const signature = crypto.createHmac('sha256', signingKey).update(stringToSign).digest('hex');

    const res = await fetch(`${baseUrl}${canonicalUri}`, {
      method: 'GET',
      signal,
      headers: {
        'x-amz-content-sha256': payloadHash,
        'x-amz-date': amzDate,
        Authorization: `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`
      }
    });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`R2 GET ${key} failed: HTTP ${res.status}`);
    const chunks = [];
    if (res.body && typeof res.body.getReader === 'function') {
      const reader = res.body.getReader();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const buf = Buffer.from(value);
        chunks.push(buf);
        await this.rateLimiter.consume(buf.byteLength);
      }
    } else {
      const buf = Buffer.from(await res.arrayBuffer());
      chunks.push(buf);
      await this.rateLimiter.consume(buf.byteLength);
    }
    const bytes = Buffer.concat(chunks);
    const etag = String(res.headers.get('etag') || '').replace(/"/g, '') || sha256Hex(bytes).slice(0, 16);
    return { bytes, etag };
  }

  async syncNow({ timeoutMs = 15_000, force = false } = {}) {
    if (!this.hasRemoteR2()) return { ok: true, skipped: true, rev: this.state.current?.rev || '' };
    if (this.inflightSync) return this.inflightSync;

    this.inflightSync = (async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(new Error('Asset sync timeout')), timeoutMs);
      try {
        const manifestObj = await this.fetchR2Object(CATALOG_MANIFEST_KEY, controller.signal);
        if (!manifestObj) throw new Error('R2 catalog manifest missing');
        const { json: manifest } = decodeAutoJson(manifestObj.bytes);
        const targetRev = String(manifest?.revision || '').trim();
        if (!targetRev || !manifest?.files || typeof manifest.files !== 'object') {
          throw new Error('Invalid R2 catalog manifest structure');
        }

        // Also check latest fitted constants
        let fittedBuf = null;
        let fittedRev = this.state.fittedRev || '';
        const fittedObj = await this.fetchR2Object(FITTED_LATEST_KEY, controller.signal).catch(() => null);
        if (fittedObj) {
          const decoded = decodeAutoJson(fittedObj.bytes);
          if (decoded.json && typeof decoded.json.m === 'object') {
            fittedBuf = decoded.plain;
            fittedRev = [decoded.json.updatedAt || decoded.json.date || '', sha256Hex(decoded.plain).slice(0, 12)].filter(Boolean).join(':');
          }
        }

        const currentMatches = this.state.current?.rev === targetRev;
        const fittedChanged = Boolean(fittedBuf && fittedRev && fittedRev !== this.state.fittedRev);
        if (!force && currentMatches && !fittedChanged) {
          this.state.lastSyncAt = Date.now();
          this.state.lastError = '';
          return { ok: true, unchanged: true, rev: targetRev, fittedRev };
        }

        // Incrementally reuse unchanged files from current or previous snapshot!
        const payloads = new Map();
        const prevHashes = this.state.current?.files || {};
        const prevDir = this.state.current ? path.join(this.snapshotsDir, safeRevSegment(this.state.current.rev)) : null;

        const toDownload = [];
        for (const id of RENDER_DATASETS) {
          const meta = manifest.files[id];
          if (!meta?.key) continue;
          const expectedSha = String(meta.sha256 || '');
          const reusePath = prevDir && prevHashes[id]?.sha256 === expectedSha ? path.join(prevDir, `${id}.json`) : null;
          if (!force && reusePath && fs.existsSync(reusePath)) {
            const existing = await fsp.readFile(reusePath);
            if (!expectedSha || sha256Hex(existing).slice(0, 16) === expectedSha) {
              payloads.set(id, existing);
              continue;
            }
          }
          toDownload.push([id, meta]);
        }

        // Concurrency capped at 2 to keep bandwidth & memory gentle on 12 Mbps / 2C4G
        for (let i = 0; i < toDownload.length; i += 2) {
          const batch = toDownload.slice(i, i + 2);
          await Promise.all(batch.map(async ([id, meta]) => {
            const key = String(meta.key).startsWith('catalog-data/') ? String(meta.key) : `catalog-data/${meta.key}`;
            const obj = await this.fetchR2Object(key, controller.signal);
            if (!obj) throw new Error(`Missing dataset object in R2: ${key}`);
            const { plain } = decodeAutoJson(obj.bytes);
            if (meta.sha256) {
              const actual = sha256Hex(plain).slice(0, 16);
              if (actual !== meta.sha256) {
                throw new Error(`SHA-256 mismatch for ${id}: expected ${meta.sha256}, got ${actual}`);
              }
            }
            payloads.set(id, plain);
          }));
        }

        await this.commitSnapshot({ rev: targetRev, manifest, payloads, fittedBuf, fittedRev });
        this.state.lastSyncAt = Date.now();
        this.state.lastError = '';
        return {
          ok: true,
          updated: true,
          rev: targetRev,
          fittedRev: this.state.fittedRev,
          downloadedDatasets: toDownload.map(([id]) => id),
          reusedDatasets: [...payloads.keys()].filter(id => !toDownload.some(([d]) => d === id))
        };
      } catch (err) {
        this.state.lastError = String(err?.message || err);
        throw err;
      } finally {
        clearTimeout(timer);
        this.inflightSync = null;
      }
    })();

    return this.inflightSync;
  }

  async commitSnapshot({ rev, manifest, payloads, fittedBuf, fittedRev }) {
    const seg = safeRevSegment(rev);
    const stagingDir = path.join(this.snapshotsDir, `.staging-${seg}-${process.pid}-${Date.now()}`);
    const finalDir = path.join(this.snapshotsDir, seg);
    await fsp.mkdir(stagingDir, { recursive: true });
    try {
      for (const [id, buf] of payloads) {
        await fsp.writeFile(path.join(stagingDir, `${id}.json`), buf);
      }
      if (fittedBuf) {
        await fsp.writeFile(path.join(stagingDir, 'fitted-constants.json'), fittedBuf);
      } else if (this.state.current) {
        const prevFit = path.join(this.snapshotsDir, safeRevSegment(this.state.current.rev), 'fitted-constants.json');
        if (fs.existsSync(prevFit)) {
          await fsp.copyFile(prevFit, path.join(stagingDir, 'fitted-constants.json'));
        }
      }
      await fsp.writeFile(path.join(stagingDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');

      // Atomic publish into finalDir (if updating fitted in place for same rev, replace cleanly)
      if (fs.existsSync(finalDir)) {
        const backupDir = path.join(this.snapshotsDir, `.old-${seg}-${Date.now()}`);
        await fsp.rename(finalDir, backupDir);
        await fsp.rename(stagingDir, finalDir);
        await fsp.rm(backupDir, { recursive: true, force: true }).catch(() => {});
      } else {
        await fsp.rename(stagingDir, finalDir);
      }
    } catch (err) {
      await fsp.rm(stagingDir, { recursive: true, force: true }).catch(() => {});
      throw err;
    }

    const nextEntry = {
      rev,
      fittedRev: fittedRev || this.state.fittedRev || 'static',
      files: manifest.files || {},
      committedAt: Date.now()
    };

    if (this.state.current && this.state.current.rev !== rev) {
      this.state.previous = this.state.current;
    }
    this.state.current = nextEntry;
    if (fittedRev) this.state.fittedRev = fittedRev;
    this.snapshotCache.delete(rev);
    for (const k of [...this.snapshotFileMem.keys()]) {
      if (k.startsWith(`${rev}:`)) this.snapshotFileMem.delete(k);
    }
    await this.persistState();
    await this.pruneOldSnapshots();
  }

  async pruneOldSnapshots() {
    const keep = new Set([this.state.current?.rev, this.state.previous?.rev].filter(Boolean).map(safeRevSegment));
    const entries = await fsp.readdir(this.snapshotsDir, { withFileTypes: true }).catch(() => []);
    for (const ent of entries) {
      if (!ent.isDirectory()) continue;
      if (ent.name.startsWith('.staging-')) continue;
      if (!keep.has(ent.name)) {
        await fsp.rm(path.join(this.snapshotsDir, ent.name), { recursive: true, force: true }).catch(() => {});
      }
    }
    for (const k of [...this.snapshotCache.keys()]) {
      if (!keep.has(safeRevSegment(k))) this.snapshotCache.delete(k);
    }
    for (const k of [...this.snapshotFileMem.keys()]) {
      const revPart = k.split(':')[0];
      if (!keep.has(safeRevSegment(revPart))) this.snapshotFileMem.delete(k);
    }
  }

  // Resolves an immutable snapshot (current or previous) matching expectedAssetRev.
  // Tolerates brief Worker isolate version skew without silent stale fallback.
  async resolveSnapshot(expectedAssetRev = '', { timeoutMs = 4000 } = {}) {
    const want = String(expectedAssetRev || '').trim();
    if (!want) {
      return this.state.current
        ? { ok: true, rev: this.state.current.rev, slot: 'current', fittedRev: this.state.current.fittedRev || this.state.fittedRev }
        : { ok: false, code: 'SNAPSHOT_NOT_READY', error: 'No asset snapshot available' };
    }
    if (this.state.current?.rev === want) {
      return { ok: true, rev: this.state.current.rev, slot: 'current', fittedRev: this.state.current.fittedRev || this.state.fittedRev };
    }
    if (this.state.previous?.rev === want) {
      return { ok: true, rev: this.state.previous.rev, slot: 'previous', fittedRev: this.state.previous.fittedRev || this.state.fittedRev };
    }
    if (this.hasRemoteR2()) {
      await this.syncNow({ timeoutMs }).catch(() => {});
      if (this.state.current?.rev === want) {
        return { ok: true, rev: this.state.current.rev, slot: 'current', fittedRev: this.state.current.fittedRev || this.state.fittedRev };
      }
      if (this.state.previous?.rev === want) {
        return { ok: true, rev: this.state.previous.rev, slot: 'previous', fittedRev: this.state.previous.fittedRev || this.state.fittedRev };
      }
    }
    return {
      ok: false,
      code: 'ASSET_REV_MISMATCH',
      error: `Requested asset revision ${want} not available (current=${this.state.current?.rev || 'none'}, previous=${this.state.previous?.rev || 'none'})`
    };
  }

  async readSnapshotFile(rev, relName) {
    const targetRev = rev || this.state.current?.rev;
    if (!targetRev) return null;
    const memKey = `${targetRev}:${relName}`;
    if (this.snapshotFileMem.has(memKey)) return this.snapshotFileMem.get(memKey);
    const filePath = path.join(this.snapshotsDir, safeRevSegment(targetRev), relName);
    try {
      const buf = await fsp.readFile(filePath);
      if (buf.byteLength <= 6 * 1024 * 1024) {
        if (this.snapshotFileMem.size >= 16) {
          const oldest = this.snapshotFileMem.keys().next().value;
          if (oldest !== undefined) this.snapshotFileMem.delete(oldest);
        }
        this.snapshotFileMem.set(memKey, buf);
      }
      return buf;
    } catch {
      return null;
    }
  }

  async writeSnapshotQueryCache(rev, key, buf) {
    const targetRev = rev || this.state.current?.rev;
    if (!targetRev) return;
    const dir = path.join(this.snapshotsDir, safeRevSegment(targetRev), 'queries');
    await fsp.mkdir(dir, { recursive: true });
    const filePath = path.join(dir, `${safeRevSegment(key)}.json`);
    const tmp = `${filePath}.tmp.${process.pid}.${Date.now()}`;
    await fsp.writeFile(tmp, buf);
    await fsp.rename(tmp, filePath);
  }

  async readSnapshotQueryCache(rev, key) {
    const targetRev = rev || this.state.current?.rev;
    if (!targetRev) return null;
    const filePath = path.join(this.snapshotsDir, safeRevSegment(targetRev), 'queries', `${safeRevSegment(key)}.json`);
    try {
      return await fsp.readFile(filePath);
    } catch {
      return null;
    }
  }

  // Bounded disk LRU cache for dynamic remote assets (avatars, jackets, trophy art, sdvx layers)
  cacheFilePaths(cacheKey) {
    const h = sha256Hex(cacheKey);
    return {
      dataPath: path.join(this.cacheDir, `${h}.bin`),
      metaPath: path.join(this.cacheDir, `${h}.json`)
    };
  }

  async getCachedAsset(cacheKey) {
    const { dataPath, metaPath } = this.cacheFilePaths(cacheKey);
    try {
      const [metaRaw, bytes] = await Promise.all([fsp.readFile(metaPath, 'utf8'), fsp.readFile(dataPath)]);
      const meta = JSON.parse(metaRaw);
      const nowMs = Date.now();
      if (meta.expiresAt && meta.expiresAt < nowMs) {
        await Promise.all([fsp.rm(dataPath, { force: true }), fsp.rm(metaPath, { force: true })]).catch(() => {});
        return null;
      }
      // Avoid metadata write amplification on every hot hit; only refresh mtime occasionally.
      if (!meta.touchedAt || nowMs - meta.touchedAt > 12 * 3600_000) {
        const now = new Date(nowMs);
        fsp.utimes(dataPath, now, now).catch(() => {});
      }
      return { bytes, contentType: meta.contentType || 'application/octet-stream' };
    } catch {
      return null;
    }
  }

  async putCachedAsset(cacheKey, bytes, contentType, ttlMs = this.cacheTtlMs) {
    if (!bytes?.byteLength || bytes.byteLength > 8 * 1024 * 1024) return;
    const { dataPath, metaPath } = this.cacheFilePaths(cacheKey);
    const nowMs = Date.now();
    const suffix = `${process.pid}.${nowMs}.${Math.random().toString(36).slice(2, 7)}`;
    const tmpData = `${dataPath}.tmp.${suffix}`;
    const tmpMeta = `${metaPath}.tmp.${suffix}`;
    await fsp.writeFile(tmpData, bytes);
    await fsp.writeFile(tmpMeta, JSON.stringify({
      contentType: contentType || 'application/octet-stream',
      bytes: bytes.byteLength,
      touchedAt: nowMs,
      expiresAt: nowMs + ttlMs
    }));
    await fsp.rename(tmpData, dataPath);
    await fsp.rename(tmpMeta, metaPath);
    this._writesSinceEvict += 1;
    this.scheduleEvictIfNeeded();
  }

  scheduleEvictIfNeeded() {
    if (this._evictInflight) return;
    const now = Date.now();
    if (this._writesSinceEvict < 64 && now - this._lastEvictAt < 30_000) return;
    this._writesSinceEvict = 0;
    this._lastEvictAt = now;
    this._evictInflight = this.evictCacheIfNeeded().catch(() => {}).finally(() => {
      this._evictInflight = null;
    });
  }

  async evictCacheIfNeeded() {
    const entries = await fsp.readdir(this.cacheDir, { withFileTypes: true }).catch(() => []);
    const bins = [];
    let totalBytes = 0;
    for (const ent of entries) {
      if (!ent.isFile() || !ent.name.endsWith('.bin')) continue;
      const full = path.join(this.cacheDir, ent.name);
      const st = await fsp.stat(full).catch(() => null);
      if (!st) continue;
      totalBytes += st.size;
      bins.push({ name: ent.name, full, size: st.size, mtimeMs: st.mtimeMs });
    }
    if (totalBytes <= this.maxCacheBytes) return;
    bins.sort((a, b) => a.mtimeMs - b.mtimeMs);
    const targetBytes = Math.floor(this.maxCacheBytes * 0.85);
    for (const item of bins) {
      if (totalBytes <= targetBytes) break;
      const metaFull = item.full.replace(/\.bin$/, '.json');
      await Promise.all([fsp.rm(item.full, { force: true }), fsp.rm(metaFull, { force: true })]).catch(() => {});
      totalBytes -= item.size;
    }
  }

  getStatus() {
    return {
      currentRev: this.state.current?.rev || '',
      previousRev: this.state.previous?.rev || '',
      fittedRev: this.state.fittedRev || '',
      hasRemoteR2: this.hasRemoteR2(),
      lastSyncAt: this.state.lastSyncAt || null,
      lastError: this.state.lastError || ''
    };
  }
}
