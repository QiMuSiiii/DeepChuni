// HMAC-SHA256 request authentication, dual-secret rotation, replay protection,
// and protocolVersion compatibility checking (distinct from renderRevision).
import crypto from 'node:crypto';
import { RENDER_PROTOCOL_VERSION, RENDER_SUPPORTED_PROTOCOLS } from './registry.mjs';

export const MAX_CLOCK_SKEW_MS = 60_000;
export const NONCE_TTL_MS = 120_000;
const MAX_NONCE_ENTRIES = 4096;

export function canonicalSigningPayload({ method, path, timestamp, nonce, bodySha256, protocol }) {
  return [
    String(method || 'POST').toUpperCase(),
    String(path || '/v1/render'),
    String(protocol ?? RENDER_PROTOCOL_VERSION),
    String(timestamp || ''),
    String(nonce || ''),
    String(bodySha256 || '')
  ].join('\n');
}

export function sha256Hex(buf) {
  return crypto.createHash('sha256').update(buf || '').digest('hex');
}

export function signRenderRequest({
  secret,
  method = 'POST',
  path = '/v1/render',
  body = '',
  protocol = RENDER_PROTOCOL_VERSION,
  timestamp = String(Date.now()),
  nonce = crypto.randomBytes(12).toString('hex')
}) {
  if (!secret) throw new Error('Missing render shared secret');
  const bodySha256 = sha256Hex(body);
  const canonical = canonicalSigningPayload({ method, path, timestamp, nonce, bodySha256, protocol });
  const signature = crypto.createHmac('sha256', String(secret)).update(canonical).digest('hex');
  return {
    'x-render-protocol': String(protocol),
    'x-render-timestamp': String(timestamp),
    'x-render-nonce': String(nonce),
    'x-render-signature': signature
  };
}

function timingSafeHexEqual(a, b) {
  const sa = String(a || '').trim().toLowerCase();
  const sb = String(b || '').trim().toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(sa) || !/^[a-f0-9]{64}$/.test(sb)) return false;
  return crypto.timingSafeEqual(Buffer.from(sa, 'hex'), Buffer.from(sb, 'hex'));
}

export class RequestAuthenticator {
  constructor({ secrets = [], allowUnsigned = false, maxSkewMs = MAX_CLOCK_SKEW_MS, nonceTtlMs = NONCE_TTL_MS } = {}) {
    this.secrets = secrets.map(s => String(s || '').trim()).filter(Boolean);
    this.allowUnsigned = Boolean(allowUnsigned);
    this.maxSkewMs = maxSkewMs;
    this.nonceTtlMs = nonceTtlMs;
    this.seenNonces = new Map();
  }

  pruneNonces(nowMs) {
    if (this.seenNonces.size < 256) return;
    for (const [k, exp] of this.seenNonces) {
      if (exp <= nowMs) this.seenNonces.delete(k);
    }
    while (this.seenNonces.size > MAX_NONCE_ENTRIES) {
      const oldest = this.seenNonces.keys().next().value;
      if (oldest == null) break;
      this.seenNonces.delete(oldest);
    }
  }

  verify({ method, path, headers, rawBody, requireProtocol = false, nowMs = Date.now() }) {
    const h = headers || {};
    const rawProto = h['x-render-protocol'];
    const protocol = rawProto != null && rawProto !== '' ? Number(rawProto) : RENDER_PROTOCOL_VERSION;
    if (requireProtocol) {
      if (!Number.isInteger(protocol) || !RENDER_SUPPORTED_PROTOCOLS.includes(protocol)) {
        return {
          ok: false,
          status: 409,
          code: 'PROTOCOL_MISMATCH',
          error: `Unsupported render protocol: ${rawProto} (supported: ${RENDER_SUPPORTED_PROTOCOLS.join(',')})`
        };
      }
    }

    if (this.allowUnsigned && !this.secrets.length) {
      return { ok: true, protocol, unsigned: true };
    }
    if (!this.secrets.length) {
      return { ok: false, status: 503, code: 'AUTH_NOT_CONFIGURED', error: 'Render service shared secret is not configured' };
    }

    const timestamp = String(h['x-render-timestamp'] || '').trim();
    const nonce = String(h['x-render-nonce'] || '').trim();
    const signature = String(h['x-render-signature'] || '').trim();
    const tsNum = Number(timestamp);
    if (!Number.isFinite(tsNum) || Math.abs(nowMs - tsNum) > this.maxSkewMs) {
      return { ok: false, status: 401, code: 'TIMESTAMP_EXPIRED', error: 'Request timestamp outside allowed skew window' };
    }
    if (!/^[a-zA-Z0-9_-]{8,96}$/.test(nonce)) {
      return { ok: false, status: 401, code: 'INVALID_NONCE', error: 'Missing or invalid request nonce' };
    }
    this.pruneNonces(nowMs);
    const existingExp = this.seenNonces.get(nonce);
    if (existingExp && existingExp > nowMs) {
      return { ok: false, status: 401, code: 'REPLAY_DETECTED', error: 'Duplicate request nonce' };
    }

    const bodySha256 = sha256Hex(rawBody || '');
    const canonical = canonicalSigningPayload({ method, path, timestamp, nonce, bodySha256, protocol });
    let matched = false;
    for (const secret of this.secrets) {
      const expected = crypto.createHmac('sha256', secret).update(canonical).digest('hex');
      if (timingSafeHexEqual(signature, expected)) {
        matched = true;
        break;
      }
    }
    if (!matched) {
      return { ok: false, status: 401, code: 'INVALID_SIGNATURE', error: 'HMAC signature verification failed' };
    }
    this.seenNonces.set(nonce, nowMs + this.nonceTtlMs);
    return { ok: true, protocol };
  }
}
