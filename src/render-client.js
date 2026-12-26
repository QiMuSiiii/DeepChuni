// DeepChuni Phase 3 · Worker <-> HK Chromium Render Client & Scheme A Zero-R2-Secret Asset/Release Proxy.
// Concatenated into worker/index.js (Web Crypto only, zero Node dependencies).

const RENDER_CLIENT_ALLOWED_DATASETS = new Set([
 'catalog-24000',
 'deleted-songs-jp',
 'region-availability164',
 'history-snapshots',
 'profile-trophies',
 'sdvxin-charts151',
 'chartle-crops151',
 'jacket-index'
]);
const RENDER_CLIENT_ENC = new TextEncoder();
const RENDER_CLIENT_NONCES = new Map();
const RENDER_CLIENT_DIGEST_RE = /^sha256:[a-f0-9]{64}$/;

function isRemoteRenderConfigured(env) {
 return Boolean(String(env?.RENDER_SERVICE_URL || '').trim());
}

function renderClientHex(u8) {
 let out = '';
 for (let i = 0; i < u8.length; i++) out += u8[i].toString(16).padStart(2, '0');
 return out;
}

async function renderClientSha256Hex(data) {
 const buf = typeof data === 'string' ? RENDER_CLIENT_ENC.encode(data) : (data instanceof Uint8Array ? data : new Uint8Array(data || 0));
 const digest = await crypto.subtle.digest('SHA-256', buf);
 return renderClientHex(new Uint8Array(digest));
}

async function renderClientHmacHex(secret, text) {
 const key = await crypto.subtle.importKey('raw', RENDER_CLIENT_ENC.encode(String(secret)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
 const sig = await crypto.subtle.sign('HMAC', key, RENDER_CLIENT_ENC.encode(String(text)));
 return renderClientHex(new Uint8Array(sig));
}

function renderClientHexEqual(a, b) {
 const sa = String(a || '').trim().toLowerCase();
 const sb = String(b || '').trim().toLowerCase();
 if (!/^[a-f0-9]{64}$/.test(sa) || !/^[a-f0-9]{64}$/.test(sb)) return false;
 let diff = 0;
 for (let i = 0; i < 64; i++) diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
 return diff === 0;
}

function renderClientCanonical({ method, path, protocol, timestamp, nonce, bodySha256 }) {
 return [
  String(method || 'POST').toUpperCase(),
  String(path || '/v1/render'),
  String(protocol ?? (typeof RENDER_PROTOCOL_VERSION === 'number' ? RENDER_PROTOCOL_VERSION : 1)),
  String(timestamp || ''),
  String(nonce || ''),
  String(bodySha256 || '')
 ].join('\n');
}

function renderClientRandomNonce() {
 const arr = new Uint8Array(12);
 crypto.getRandomValues(arr);
 return renderClientHex(arr);
}

function renderClientCfAccessHeaders(env) {
 const id = String(env?.RENDER_CF_ACCESS_CLIENT_ID || '').trim();
 const sec = String(env?.RENDER_CF_ACCESS_CLIENT_SECRET || '').trim();
 return id && sec ? { 'CF-Access-Client-Id': id, 'CF-Access-Client-Secret': sec } : {};
}

async function renderClientSignHeaders(env, { method = 'POST', path = '/v1/render', body = '', protocol = 1, secret = '' }) {
 const key = String(secret || env?.RENDER_SHARED_SECRET || '').trim();
 if (!key) throw new AppError('渲染服务密钥未配置', 503, 'RENDER_AUTH_MISSING');
 const timestamp = String(Date.now());
 const nonce = renderClientRandomNonce();
 const bodySha256 = await renderClientSha256Hex(body);
 const canonical = renderClientCanonical({ method, path, protocol, timestamp, nonce, bodySha256 });
 const signature = await renderClientHmacHex(key, canonical);
 return {
  ...renderClientCfAccessHeaders(env),
  'X-Render-Protocol': String(protocol),
  'X-Render-Timestamp': timestamp,
  'X-Render-Nonce': nonce,
  'X-Render-Signature': signature
 };
}

async function renderClientVerifyIncoming(request, rawBody, secrets, { requireProtocol = false } = {}) {
 const validSecrets = (secrets || []).map(s => String(s || '').trim()).filter(Boolean);
 if (!validSecrets.length) return { ok: false, status: 503, code: 'AUTH_NOT_CONFIGURED', error: '内部鉴权密钥未配置' };
 const u = new URL(request.url);
 const rawProto = request.headers.get('X-Render-Protocol');
 const protocol = rawProto != null && rawProto !== '' ? Number(rawProto) : 1;
 if (requireProtocol && (!Number.isInteger(protocol) || protocol !== 1)) {
  return { ok: false, status: 409, code: 'PROTOCOL_MISMATCH', error: '协议版本不兼容' };
 }
 const timestamp = String(request.headers.get('X-Render-Timestamp') || '').trim();
 const nonce = String(request.headers.get('X-Render-Nonce') || '').trim();
 const signature = String(request.headers.get('X-Render-Signature') || '').trim();
 const now = Date.now();
 const tsNum = Number(timestamp);
 if (!Number.isFinite(tsNum) || Math.abs(now - tsNum) > 60_000) {
  return { ok: false, status: 401, code: 'TIMESTAMP_EXPIRED', error: '请求时间戳无效或已过期' };
 }
 if (!/^[a-zA-Z0-9_-]{8,96}$/.test(nonce)) {
  return { ok: false, status: 401, code: 'INVALID_NONCE', error: 'Nonce 无效' };
 }
 if (RENDER_CLIENT_NONCES.size > 1024) {
  for (const [k, exp] of RENDER_CLIENT_NONCES) if (exp <= now) RENDER_CLIENT_NONCES.delete(k);
 }
 if ((RENDER_CLIENT_NONCES.get(nonce) || 0) > now) {
  return { ok: false, status: 401, code: 'REPLAY_DETECTED', error: '重复请求' };
 }
 const bodySha256 = await renderClientSha256Hex(rawBody || '');
 const canonical = renderClientCanonical({ method: request.method, path: u.pathname, protocol, timestamp, nonce, bodySha256 });
 let matched = false;
 for (const sec of validSecrets) {
  const expected = await renderClientHmacHex(sec, canonical);
  if (renderClientHexEqual(signature, expected)) { matched = true; break; }
 }
 if (!matched) return { ok: false, status: 401, code: 'INVALID_SIGNATURE', error: '签名校验失败' };
 RENDER_CLIENT_NONCES.set(nonce, now + 120_000);
 return { ok: true, protocol };
}

function renderClientCanonicalManifest(manifest) {
 const { signature: _sig, ...rest } = manifest || {};
 const sort = (v) => Array.isArray(v) ? v.map(sort) : (v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, sort(v[k])])) : v);
 return JSON.stringify(sort(rest));
}

function renderClientHexToBytes(hex) {
 const clean = String(hex || '').trim().toLowerCase();
 if (!/^[a-f0-9]+$/.test(clean) || clean.length % 2 !== 0) return null;
 const out = new Uint8Array(clean.length / 2);
 for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
 return out;
}

async function renderClientVerifyManifestSignature(manifest, publicKeys, allowedRepo) {
 if (!manifest || typeof manifest !== 'object' || manifest.schema !== 1) return { ok: false, error: '无效的发布清单格式' };
 if (!RENDER_CLIENT_DIGEST_RE.test(String(manifest.imageDigest || ''))) return { ok: false, error: '镜像摘要必须为不可变 sha256' };
 if (manifest.imageRef !== `${allowedRepo}@${manifest.imageDigest}`) return { ok: false, error: '不受信任的镜像引用' };
 const sig = String(manifest.signature || '').trim().toLowerCase();
 if (!/^[a-f0-9]{128}$/.test(sig)) return { ok: false, error: '缺少或格式错误的 Ed25519 清单签名' };
 const sigBytes = renderClientHexToBytes(sig);
 const canonBytes = RENDER_CLIENT_ENC.encode(renderClientCanonicalManifest(manifest));
 for (const pubHex of (publicKeys || [])) {
  const pubBytes = renderClientHexToBytes(pubHex);
  if (!pubBytes || pubBytes.byteLength !== 32) continue;
  try {
   const key = await crypto.subtle.importKey('raw', pubBytes, 'Ed25519', false, ['verify']);
   const ok = await crypto.subtle.verify('Ed25519', key, sigBytes, canonBytes);
   if (ok) return { ok: true };
  } catch {}
 }
 return { ok: false, error: 'Ed25519 清单签名验证失败' };
}

async function renderClientGzipBody(text) {
 const raw = RENDER_CLIENT_ENC.encode(String(text || ''));
 if (raw.byteLength <= 4096 || typeof CompressionStream !== 'function') {
  return { bytes: raw, gzipped: false };
 }
 try {
  const cs = new CompressionStream('gzip');
  const writer = cs.writable.getWriter();
  const writePromise = writer.write(raw).then(() => writer.close());
  const compressed = new Uint8Array(await new Response(cs.readable).arrayBuffer());
  await writePromise;
  if (compressed.byteLength > 0 && compressed.byteLength < raw.byteLength) {
   return { bytes: compressed, gzipped: true };
  }
 } catch {}
 return { bytes: raw, gzipped: false };
}

async function fetchRemoteRenderArtifact(env, artifactId, opts = {}) {
 const baseUrl = String(env?.RENDER_SERVICE_URL || '').trim().replace(/\/$/, '');
 if (!baseUrl || !/^[a-f0-9]{32}$/.test(String(artifactId || ''))) return null;
 const path = `/v1/artifacts/${artifactId}`;
 const authHeaders = await renderClientSignHeaders(env, { method: 'GET', path, body: '', protocol: 1 });
 const headers = {
  ...authHeaders,
  ...(opts.traceId ? { 'X-DeepChuni-Trace-Id': String(opts.traceId) } : {})
 };
 const res = await fetch(`${baseUrl}${path}`, {
  method: 'GET',
  headers,
  signal: AbortSignal.timeout(Math.max(5000, Number(opts.timeoutMs) || 18_000))
 });
 if (!res.ok) return null;
 const bytes = new Uint8Array(await res.arrayBuffer());
 if (!bytes.byteLength) return null;
 return {
  bytes,
  contentType: res.headers.get('Content-Type') || 'image/jpeg',
  sha256: res.headers.get('X-Artifact-Sha256') || ''
 };
}

async function renderViaRemoteService(env, preloadedData, opts = {}) {
 const baseUrl = String(env?.RENDER_SERVICE_URL || '').trim().replace(/\/$/, '');
 if (!baseUrl) throw new AppError('图片渲染服务未配置', 503, 'RENDER_NOT_CONFIGURED');
 const spec = preloadedData?.spec;
 const protocol = typeof RENDER_PROTOCOL_VERSION === 'number' ? RENDER_PROTOCOL_VERSION : 1;
 const budgetMs = typeof renderTimeoutBudgetMs === 'function' ? renderTimeoutBudgetMs(spec) : 25_000;
 const maxBytes = Number(opts.maxBytes) || 4_500_000;
 const expectedAssetRev = String(opts.expectedAssetRev || (typeof r2CatalogRev223 === 'function' ? r2CatalogRev223() : '') || '').trim();
 const traceId = String(opts.traceId || '').trim();
 const responseMode = opts.responseMode === 'artifact-ref' ? 'artifact-ref' : 'binary';
 const bodyObj = {
  spec,
  account: preloadedData?.account || null,
  userTheme: preloadedData?.userTheme || '',
  ...(preloadedData?.songInfo ? { songInfo: preloadedData.songInfo } : {}),
  ...(preloadedData?.creatorOverrides ? { creatorOverrides: preloadedData.creatorOverrides } : {}),
  ...(preloadedData?.challengeBoards ? { challengeBoards: preloadedData.challengeBoards } : {}),
  maxBytes,
  timeoutMs: budgetMs,
  ...(expectedAssetRev ? { expectedAssetRev } : {})
 };
 const bodyStr = JSON.stringify(bodyObj);
 const encodedBody = await renderClientGzipBody(bodyStr);
 const overallDeadline = Date.now() + budgetMs + 4000;
 let lastErr = null;

 for (let attempt = 0; attempt < 2; attempt++) {
  const remaining = overallDeadline - Date.now();
  if (remaining < 3000) break;
  const authHeaders = await renderClientSignHeaders(env, { method: 'POST', path: '/v1/render', body: encodedBody.bytes, protocol });
  const headers = {
   'Content-Type': 'application/json',
   ...(encodedBody.gzipped ? { 'Content-Encoding': 'gzip' } : {}),
   'X-Render-Timeout-Ms': String(Math.min(budgetMs, Math.max(5000, remaining - 1500))),
   ...(traceId ? { 'X-DeepChuni-Trace-Id': traceId, 'X-Request-Id': traceId } : {}),
   ...(responseMode === 'artifact-ref' ? { 'X-Render-Response-Mode': 'artifact-ref' } : {}),
   ...(typeof BUILD_INFO === 'object' && BUILD_INFO?.renderRevision ? { 'X-DeepChuni-Render-Rev': String(BUILD_INFO.renderRevision) } : {}),
   ...(expectedAssetRev ? { 'X-DeepChuni-Asset-Rev': expectedAssetRev } : {}),
   ...authHeaders
  };
  let res;
  try {
   res = await fetch(`${baseUrl}/v1/render`, {
    method: 'POST',
    headers,
    body: encodedBody.bytes,
    signal: AbortSignal.timeout(Math.max(4000, remaining))
   });
  } catch (err) {
   lastErr = err;
   const isAbort = err?.name === 'TimeoutError' || /timeout|aborted/i.test(String(err?.message || ''));
   if (isAbort) throw new AppError('生成长图超时，请重试', 504, 'RENDER_TIMEOUT');
   if (attempt === 0) continue;
   throw new AppError('出图服务维护中，请稍后重试', 503, 'RENDER_UNREACHABLE');
  }

  if (res.status === 200) {
   const ctype = String(res.headers.get('Content-Type') || '').toLowerCase();
   if (responseMode === 'artifact-ref' && ctype.includes('application/json')) {
    let data = null;
    try { data = await res.json(); } catch {}
    if (!data?.ok || !data?.artifact?.id || !data?.artifact?.token || !data?.artifact?.sha256) {
     throw new AppError('远端渲染器返回异常引用', 502, 'RENDER_BAD_ARTIFACT');
    }
    const meta = data.meta && typeof data.meta === 'object' ? data.meta : {};
    return {
     ...meta,
     artifact: data.artifact,
     bytes: null,
     contentType: data.artifact.contentType || 'image/jpeg',
     renderRevision: res.headers.get('X-DeepChuni-Render-Rev') || meta.renderRevision || '',
     assetRevision: res.headers.get('X-DeepChuni-Asset-Rev') || meta.assetRevision || '',
     deliveryMode: 'artifact-ref',
     remote: true
    };
   }
   const bytes = new Uint8Array(await res.arrayBuffer());
   if (!bytes.byteLength || bytes.byteLength > maxBytes) {
    throw new AppError('完整长图编码失败', 502, 'RENDER_BAD_SIZE');
   }
   let meta = {};
   try {
    const rawMeta = res.headers.get('X-Render-Meta') || '';
    if (rawMeta) {
     const bin = atob(rawMeta);
     meta = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0))));
    }
   } catch {}
   return {
    ...meta,
    bytes,
    contentType: res.headers.get('Content-Type') || 'image/jpeg',
    renderRevision: res.headers.get('X-DeepChuni-Render-Rev') || meta.renderRevision || '',
    assetRevision: res.headers.get('X-DeepChuni-Asset-Rev') || meta.assetRevision || '',
    deliveryMode: 'binary',
    remote: true
   };
  }

  let errJson = null;
  try { errJson = await res.json(); } catch {}
  const errCode = String(errJson?.code || '');
  const cleanRemoteErr = raw => {
   const first = String(raw || '').split(/\r?\n/)[0].replace(/^page\.evaluate:\s*/i, '').replace(/^(?:Error|TypeError|RangeError):\s*/i, '').trim();
   if (!first) return '';
   if (first.length <= 60 && /[\u4e00-\u9fff]/.test(first) && !/\b(?:ReferenceError|TypeError|SyntaxError|Cannot read|is not defined|is not a function)\b/i.test(first)) return first;
   return first.length <= 28 ? first : '';
  };
  const errMsg = cleanRemoteErr(errJson?.error || '');

  if (res.status === 429) throw new AppError('当前出图排队人数较多，请稍后重试', 429, 'RENDER_QUEUE_FULL');
  if (res.status === 504) throw new AppError('生成长图超时，请重试', 504, 'RENDER_TIMEOUT');
  if (res.status === 409 && errCode === 'ASSET_REV_MISMATCH') {
   // Retry once without forcing a stale isolate rev if sync is still propagating
   if (attempt === 0 && expectedAssetRev) {
    const fallbackBody = JSON.stringify({ ...bodyObj, expectedAssetRev: undefined });
    const fbEnc = await renderClientGzipBody(fallbackBody);
    const fbAuth = await renderClientSignHeaders(env, { method: 'POST', path: '/v1/render', body: fbEnc.bytes, protocol });
    const fbRes = await fetch(`${baseUrl}/v1/render`, {
     method: 'POST',
     headers: {
      'Content-Type': 'application/json',
      ...(fbEnc.gzipped ? { 'Content-Encoding': 'gzip' } : {}),
      'X-Render-Timeout-Ms': String(budgetMs),
      ...(traceId ? { 'X-DeepChuni-Trace-Id': traceId, 'X-Request-Id': traceId } : {}),
      ...(responseMode === 'artifact-ref' ? { 'X-Render-Response-Mode': 'artifact-ref' } : {}),
      ...fbAuth
     },
     body: fbEnc.bytes,
     signal: AbortSignal.timeout(Math.max(4000, overallDeadline - Date.now()))
    }).catch(() => null);
    if (fbRes?.status === 200) {
     const fbType = String(fbRes.headers.get('Content-Type') || '').toLowerCase();
     if (responseMode === 'artifact-ref' && fbType.includes('application/json')) {
      const fbData = await fbRes.json().catch(() => null);
      if (fbData?.ok && fbData?.artifact?.id) {
       return { ...(fbData.meta || {}), artifact: fbData.artifact, bytes: null, contentType: fbData.artifact.contentType || 'image/jpeg', deliveryMode: 'artifact-ref', remote: true };
      }
     }
     const bytes = new Uint8Array(await fbRes.arrayBuffer());
     let meta = {};
     try { meta = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(fbRes.headers.get('X-Render-Meta') || ''), c => c.charCodeAt(0)))); } catch {}
     return { ...meta, bytes, contentType: fbRes.headers.get('Content-Type') || 'image/jpeg', deliveryMode: 'binary', remote: true };
    }
    if (fbRes && fbRes.status !== 409) {
     let fbErr = null;
     try { fbErr = await fbRes.json(); } catch {}
     const fbCode = String(fbErr?.code || '');
     const fbMsg = cleanRemoteErr(fbErr?.error || '');
     if (fbRes.status === 429) throw new AppError('当前出图排队人数较多，请稍后重试', 429, 'RENDER_QUEUE_FULL');
     if (fbRes.status === 504) throw new AppError('生成长图超时，请重试', 504, 'RENDER_TIMEOUT');
     if (fbRes.status >= 500) {
      throw new AppError(fbMsg || '出图服务维护中，请稍后重试', fbRes.status, fbCode || 'RENDER_REMOTE_ERROR');
     }
     throw new AppError(fbMsg || '图片渲染失败', fbRes.status, fbCode || 'RENDER_CLIENT_ERROR');
    }
   }
   throw new AppError('曲库资源同步中，请稍后重试', 503, 'RENDER_ASSET_SYNCING');
  }
  if ((res.status === 502 || res.status === 503) && attempt === 0) {
   lastErr = new Error(`HTTP ${res.status}: ${errCode}`);
   await new Promise(r => setTimeout(r, 350));
   continue;
  }
  if (res.status >= 500) {
   throw new AppError(errMsg || '出图服务维护中，请稍后重试', res.status, errCode || 'RENDER_REMOTE_ERROR');
  }
  throw new AppError(errMsg || '图片渲染失败', res.status, errCode || 'RENDER_CLIENT_ERROR');
 }
 throw new AppError(lastErr ? '出图服务维护中，请稍后重试' : '生成长图超时，请重试', 503, 'RENDER_UNAVAILABLE');
}

async function probeRemoteRenderer(env) {
 const baseUrl = String(env?.RENDER_SERVICE_URL || '').trim().replace(/\/$/, '');
 if (!baseUrl) return { ok: false, configured: false, reason: 'RENDER_SERVICE_URL not configured' };
 const t0 = Date.now();
 try {
  const headers = env?.RENDER_SHARED_SECRET
   ? await renderClientSignHeaders(env, { method: 'GET', path: '/readyz', body: '', protocol: 1 })
   : renderClientCfAccessHeaders(env);
  const res = await fetch(`${baseUrl}/readyz`, {
   method: 'GET',
   headers,
   signal: AbortSignal.timeout(5000)
  });
  const data = await res.json().catch(() => null);
  return {
   ok: Boolean(res.ok && data?.ready),
   configured: true,
   status: res.status,
   ms: Date.now() - t0,
   ...(data && typeof data === 'object' ? data : {})
  };
 } catch (err) {
  return { ok: false, configured: true, ms: Date.now() - t0, reason: String(err?.message || err).slice(0, 120) };
 }
}

async function bundledDatasetObject(id, request, env) {
 switch (id) {
  case 'catalog-24000': return typeof CATALOG !== 'undefined' ? CATALOG : null;
  case 'deleted-songs-jp': return typeof DELETED_SONGS_JP !== 'undefined' ? DELETED_SONGS_JP : null;
  case 'region-availability164': return typeof REGION_AVAILABILITY164 !== 'undefined' ? REGION_AVAILABILITY164 : null;
  case 'history-snapshots': return typeof HISTORY_SNAPSHOTS !== 'undefined' ? HISTORY_SNAPSHOTS : null;
  case 'profile-trophies': return typeof PROFILE_TROPHIES !== 'undefined' ? PROFILE_TROPHIES : null;
  case 'jacket-index': return typeof JACKET_INDEX !== 'undefined' ? JACKET_INDEX : null;
  case 'sdvxin-charts151':
  case 'chartle-crops151': {
   const r2 = typeof getR2RuntimeAsset223 === 'function' ? getR2RuntimeAsset223(id) : null;
   if (r2?.bytes) return r2.bytes;
   const assetEntry = typeof ASSETS === 'object' ? ASSETS?.[id] : null;
   if (assetEntry?.assetKey && env?.ASSETS) {
    const res = await env.ASSETS.fetch(new Request(new URL('/_bundled/' + assetEntry.assetKey, request.url)));
    if (res?.ok) return new Uint8Array(await res.arrayBuffer());
   }
   const rawB64 = assetEntry?.b64;
   return rawB64 ? Uint8Array.from(atob(rawB64), c => c.charCodeAt(0)) : null;
  }
  default: return null;
 }
}

// Scheme A Zero-R2-Secret Worker endpoints for HK Chromium AssetSyncer & CI/Updater Release Manifests.
async function handleRenderInternalRoutes(request, env, path, method) {
 if (!path.startsWith('/api/internal/render-')) return null;

 const sharedSecrets = [env?.RENDER_SHARED_SECRET, env?.RENDER_SHARED_SECRET_NEXT].filter(Boolean);
 const ciPublishTokens = [env?.RENDER_CI_PUBLISH_TOKEN, env?.RENDER_CI_PUBLISH_TOKEN_NEXT].filter(Boolean);
 const manifestPubKeys = [env?.RENDER_MANIFEST_PUBLIC_KEY, env?.RENDER_MANIFEST_PUBLIC_KEY_NEXT].filter(Boolean);

 // 1. Strictly allowlisted read-only catalog/fitted endpoints for HK Chromium (ZERO R2 credentials on HK!)
 if (path === '/api/internal/render-assets/manifest' && method === 'GET') {
  const auth = await renderClientVerifyIncoming(request, '', sharedSecrets);
  if (!auth.ok) return json({ ok: false, code: auth.code, error: auth.error }, auth.status, { 'Cache-Control': 'no-store' });
  if (env?.SOCIAL_IMAGES) {
   const obj = await env.SOCIAL_IMAGES.get('catalog-data/manifest.json').catch(() => null);
   if (obj) {
    const raw = await obj.arrayBuffer();
    return new Response(raw, { status: 200, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Asset-Source': 'r2' } });
   }
  }
  const hashes = (typeof BUILD_INFO === 'object' && BUILD_INFO?.catalogDataHashes) ? BUILD_INFO.catalogDataHashes : {};
  const files = {};
  for (const id of RENDER_CLIENT_ALLOWED_DATASETS) {
   if (hashes[id]) files[id] = { key: `catalog-data/${id}.json.gz`, sha256: hashes[id] };
  }
  const rev = await renderClientSha256Hex(Object.entries(files).map(([k, v]) => `${k}:${v.sha256}`).join('|'));
  return json({ schema: 1, revision: rev.slice(0, 16), source: 'worker-bundled', files }, 200, { 'Cache-Control': 'no-store' });
 }

 if (path.startsWith('/api/internal/render-assets/dataset/') && method === 'GET') {
  const auth = await renderClientVerifyIncoming(request, '', sharedSecrets);
  if (!auth.ok) return json({ ok: false, code: auth.code, error: auth.error }, auth.status, { 'Cache-Control': 'no-store' });
  const id = decodeURIComponent(path.slice('/api/internal/render-assets/dataset/'.length)).replace(/\.json(?:\.gz)?$/, '');
  if (!RENDER_CLIENT_ALLOWED_DATASETS.has(id)) {
   return json({ ok: false, code: 'DATASET_FORBIDDEN', error: '该数据集不在渲染白名单内' }, 403, { 'Cache-Control': 'no-store' });
  }
  if (env?.SOCIAL_IMAGES) {
   const obj = await env.SOCIAL_IMAGES.get(`catalog-data/${id}.json.gz`).catch(() => null);
   if (obj) {
    return new Response(obj.body, { status: 200, headers: { 'Content-Type': 'application/gzip', 'Cache-Control': 'no-store', 'X-Asset-Source': 'r2' } });
   }
  }
  const bundled = await bundledDatasetObject(id, request, env);
  if (!bundled) return json({ ok: false, code: 'DATASET_NOT_FOUND', error: '数据集不可用' }, 404, { 'Cache-Control': 'no-store' });
  if (bundled instanceof Uint8Array) {
   return new Response(bundled, { status: 200, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Asset-Source': 'bundled' } });
  }
  return json(bundled, 200, { 'Cache-Control': 'no-store', 'X-Asset-Source': 'bundled' });
 }

 if (path === '/api/internal/render-assets/fitted' && method === 'GET') {
  const auth = await renderClientVerifyIncoming(request, '', sharedSecrets);
  if (!auth.ok) return json({ ok: false, code: auth.code, error: auth.error }, auth.status, { 'Cache-Control': 'no-store' });
  if (env?.SOCIAL_IMAGES) {
   const obj = await env.SOCIAL_IMAGES.get('statistics/fitted-constants/latest.json.gz').catch(() => null);
   if (obj) {
    return new Response(obj.body, { status: 200, headers: { 'Content-Type': 'application/gzip', 'Cache-Control': 'no-store', 'X-Asset-Source': 'r2' } });
   }
  }
  const live = typeof publicFittedConstants221 === 'function' ? await publicFittedConstants221(env).catch(() => null) : null;
  const fallback = live || (typeof FITTED_CONSTANTS188 !== 'undefined' ? FITTED_CONSTANTS188 : { v: 221, m: {}, src: {} });
  return json(fallback, 200, { 'Cache-Control': 'no-store', 'X-Asset-Source': 'bundled' });
 }

 // 2. Signed Release Manifest Storage (desired / stable) — Strict Least Privilege:
 //    - GET: allowed for HK updater (RENDER_SHARED_SECRET) or CI (RENDER_CI_PUBLISH_TOKEN)
 //    - PUT: strictly restricted to CI (RENDER_CI_PUBLISH_TOKEN) + Ed25519 verification via RENDER_MANIFEST_PUBLIC_KEY.
 //           HK server NEVER holds RENDER_CI_PUBLISH_TOKEN or RENDER_MANIFEST_PRIVATE_KEY!
 const relMatch = path.match(/^\/api\/internal\/render-releases\/(desired|stable)$/);
 if (relMatch && method === 'GET') {
  const auth = await renderClientVerifyIncoming(request, '', [...sharedSecrets, ...ciPublishTokens]);
  if (!auth.ok) return json({ ok: false, code: auth.code, error: auth.error }, auth.status, { 'Cache-Control': 'no-store' });
  if (!env?.SOCIAL_IMAGES) return json({ ok: false, code: 'STORAGE_UNAVAILABLE', error: 'R2 不可用' }, 503, { 'Cache-Control': 'no-store' });
  const obj = await env.SOCIAL_IMAGES.get(`releases/renderer/${relMatch[1]}.json`).catch(() => null);
  if (!obj) return json({ ok: false, code: 'MANIFEST_NOT_FOUND', error: '发布清单尚未初始化' }, 404, { 'Cache-Control': 'no-store' });
  return new Response(obj.body, { status: 200, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
 }

 if (relMatch && method === 'PUT') {
  const rawBuf = new Uint8Array(await request.arrayBuffer());
  if (rawBuf.byteLength > 32_768) return json({ ok: false, code: 'PAYLOAD_TOO_LARGE', error: '发布清单过大' }, 413, { 'Cache-Control': 'no-store' });
  const auth = await renderClientVerifyIncoming(request, rawBuf, ciPublishTokens);
  if (!auth.ok) return json({ ok: false, code: auth.code, error: auth.error }, auth.status, { 'Cache-Control': 'no-store' });
  if (!env?.SOCIAL_IMAGES) return json({ ok: false, code: 'STORAGE_UNAVAILABLE', error: 'R2 不可用' }, 503, { 'Cache-Control': 'no-store' });
  let manifest;
  try { manifest = JSON.parse(new TextDecoder().decode(rawBuf)); } catch {
   return json({ ok: false, code: 'INVALID_JSON', error: '清单 JSON 无效' }, 400, { 'Cache-Control': 'no-store' });
  }
  const allowedRepo = String(env?.RENDER_ALLOWED_IMAGE_REPO || 'ghcr.io/qimusiiii/deepchuni-renderer').trim();
  const verified = await renderClientVerifyManifestSignature(manifest, manifestPubKeys, allowedRepo);
  if (!verified.ok) return json({ ok: false, code: 'INVALID_MANIFEST', error: verified.error }, 400, { 'Cache-Control': 'no-store' });
  const normalized = JSON.stringify(manifest, null, 2) + '\n';
  await env.SOCIAL_IMAGES.put(`releases/renderer/${relMatch[1]}.json`, normalized, { httpMetadata: { contentType: 'application/json; charset=utf-8' } });
  return json({ ok: true, slot: relMatch[1], releaseId: manifest.releaseId, imageDigest: manifest.imageDigest, renderRevision: manifest.renderRevision }, 200, { 'Cache-Control': 'no-store' });
 }

 // 3. One-Time End-to-End Encrypted Bootstrap Drop (AES-256-GCM opaque blob; Worker/R2 NEVER see plaintext tokens)
 if (path === '/api/internal/render-bootstrap') {
  if (!env?.SOCIAL_IMAGES) return json({ ok: false, code: 'STORAGE_UNAVAILABLE', error: 'R2 不可用' }, 503, { 'Cache-Control': 'no-store' });
  const key = 'releases/renderer/bootstrap.enc';
  if (method === 'PUT') {
   const rawBuf = new Uint8Array(await request.arrayBuffer());
   if (rawBuf.byteLength > 4096) return json({ ok: false, code: 'PAYLOAD_TOO_LARGE', error: '初始化载荷过大' }, 413, { 'Cache-Control': 'no-store' });
   const auth = await renderClientVerifyIncoming(request, rawBuf, ciPublishTokens);
   if (!auth.ok) return json({ ok: false, code: auth.code, error: auth.error }, auth.status, { 'Cache-Control': 'no-store' });
   let blob;
   try { blob = JSON.parse(new TextDecoder().decode(rawBuf)); } catch {
    return json({ ok: false, code: 'INVALID_JSON', error: 'JSON 无效' }, 400, { 'Cache-Control': 'no-store' });
   }
   const now = Date.now();
   const exp = Number(blob?.expiresAt || 0);
   if (
    blob?.version !== 1 ||
    !Number.isFinite(exp) || exp <= now || exp > now + 72 * 3600_000 + 60_000 ||
    !/^[a-f0-9]{24}$/i.test(String(blob?.iv || '')) ||
    !/^[a-f0-9]{32}$/i.test(String(blob?.tag || '')) ||
    !/^[a-f0-9]{32,4096}$/i.test(String(blob?.ciphertext || ''))
   ) {
    return json({ ok: false, code: 'INVALID_BOOTSTRAP_BLOB', error: '初始化加密载荷无效或已过期' }, 400, { 'Cache-Control': 'no-store' });
   }
   const safeBlob = JSON.stringify({
    version: 1,
    expiresAt: exp,
    iv: String(blob.iv).toLowerCase(),
    tag: String(blob.tag).toLowerCase(),
    ciphertext: String(blob.ciphertext).toLowerCase()
   });
   await env.SOCIAL_IMAGES.put(key, safeBlob, { httpMetadata: { contentType: 'application/json; charset=utf-8' } });
   return json({ ok: true, expiresAt: exp }, 200, { 'Cache-Control': 'no-store' });
  }
  if (method === 'GET') {
   const auth = await renderClientVerifyIncoming(request, '', [...sharedSecrets, ...ciPublishTokens]);
   if (!auth.ok) return json({ ok: false, code: auth.code, error: auth.error }, auth.status, { 'Cache-Control': 'no-store' });
   const obj = await env.SOCIAL_IMAGES.get(key).catch(() => null);
   if (!obj) return json({ ok: false, code: 'BOOTSTRAP_NOT_FOUND' }, 404, { 'Cache-Control': 'no-store' });
   const text = new TextDecoder().decode(await obj.arrayBuffer());
   let blob = null;
   try { blob = JSON.parse(text); } catch {}
   if (!blob || Number(blob.expiresAt || 0) <= Date.now()) {
    if (typeof env.SOCIAL_IMAGES.delete === 'function') await env.SOCIAL_IMAGES.delete(key).catch(() => {});
    return json({ ok: false, code: 'BOOTSTRAP_EXPIRED' }, 404, { 'Cache-Control': 'no-store' });
   }
   return new Response(text, { status: 200, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
  }
  if (method === 'DELETE') {
   const auth = await renderClientVerifyIncoming(request, '', [...sharedSecrets, ...ciPublishTokens]);
   if (!auth.ok) return json({ ok: false, code: auth.code, error: auth.error }, auth.status, { 'Cache-Control': 'no-store' });
   if (typeof env.SOCIAL_IMAGES.delete === 'function') await env.SOCIAL_IMAGES.delete(key).catch(() => {});
   return json({ ok: true, deleted: true }, 200, { 'Cache-Control': 'no-store' });
  }
 }

 return json({ ok: false, code: 'NOT_FOUND', error: '未知内部渲染接口' }, 404, { 'Cache-Control': 'no-store' });
}
