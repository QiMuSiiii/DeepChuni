#!/usr/bin/env node
// DeepChuni Renderer Release Manifest Generator, Asymmetric Ed25519 Verifier & Convergence State Machine.
// Least-privilege separation:
//   - Private key (RENDER_MANIFEST_PRIVATE_KEY, 64-hex 32B Ed25519 seed): GitHub Actions ONLY.
//   - Public key  (RENDER_MANIFEST_PUBLIC_KEY,  64-hex 32B Ed25519 pub):  Worker & HK updater (verify-only, zero write privilege).
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const RELEASE_MANIFEST_SCHEMA = 1;
export const DEFAULT_ALLOWED_IMAGE_REPO = 'ghcr.io/qimusiiii/deepchuni-renderer';
const DIGEST_RE = /^sha256:[a-f0-9]{64}$/;
const HEX64_RE = /^[a-f0-9]{64}$/;
const HEX128_RE = /^[a-f0-9]{128}$/;

// ASN.1 DER prefixes for raw 32-byte Ed25519 keys (RFC 8410)
const ED25519_PKCS8_PREFIX = Buffer.from('302e020100300506032b657004220420', 'hex');
const ED25519_SPKI_PREFIX = Buffer.from('302a300506032b6570032100', 'hex');

export function generateManifestKeyPair() {
  const { privateKey, publicKey } = crypto.generateKeyPairSync('ed25519');
  const pkcs8 = privateKey.export({ format: 'der', type: 'pkcs8' });
  const spki = publicKey.export({ format: 'der', type: 'spki' });
  return {
    privateKeyHex: pkcs8.subarray(pkcs8.length - 32).toString('hex'),
    publicKeyHex: spki.subarray(spki.length - 32).toString('hex')
  };
}

function importEd25519PrivateKey(rawHex) {
  const s = String(rawHex || '').trim().toLowerCase();
  if (!HEX64_RE.test(s)) throw new Error('RENDER_MANIFEST_PRIVATE_KEY must be a 64-hex (32-byte) Ed25519 private seed');
  return crypto.createPrivateKey({
    key: Buffer.concat([ED25519_PKCS8_PREFIX, Buffer.from(s, 'hex')]),
    format: 'der',
    type: 'pkcs8'
  });
}

function importEd25519PublicKey(rawHex) {
  const s = String(rawHex || '').trim().toLowerCase();
  if (!HEX64_RE.test(s)) return null;
  return crypto.createPublicKey({
    key: Buffer.concat([ED25519_SPKI_PREFIX, Buffer.from(s, 'hex')]),
    format: 'der',
    type: 'spki'
  });
}

export function canonicalManifestPayload(manifest) {
  const { signature: _sig, ...rest } = manifest || {};
  const sortKeys = (val) => {
    if (Array.isArray(val)) return val.map(sortKeys);
    if (val && typeof val === 'object') {
      const out = {};
      for (const k of Object.keys(val).sort()) out[k] = sortKeys(val[k]);
      return out;
    }
    return val;
  };
  return JSON.stringify(sortKeys(rest));
}

export function signReleaseManifest(manifest, privateKeyHex) {
  const keyObj = importEd25519PrivateKey(privateKeyHex);
  const canonical = Buffer.from(canonicalManifestPayload(manifest), 'utf8');
  const signature = crypto.sign(null, canonical, keyObj).toString('hex');
  return { ...manifest, signature };
}

export function verifyReleaseManifest(manifest, {
  publicKeys = [],
  allowedImageRepo = DEFAULT_ALLOWED_IMAGE_REPO
} = {}) {
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) {
    return { ok: false, code: 'INVALID_MANIFEST', error: 'Manifest must be an object' };
  }
  if (manifest.schema !== RELEASE_MANIFEST_SCHEMA) {
    return { ok: false, code: 'UNSUPPORTED_SCHEMA', error: `Unsupported manifest schema: ${manifest.schema}` };
  }
  if (!DIGEST_RE.test(String(manifest.imageDigest || ''))) {
    return { ok: false, code: 'INVALID_DIGEST', error: 'imageDigest must be an immutable sha256:<64-hex>' };
  }
  const expectedPrefix = `${allowedImageRepo}@`;
  if (String(manifest.imageRef || '') !== `${expectedPrefix}${manifest.imageDigest}`) {
    return { ok: false, code: 'UNTRUSTED_IMAGE_REF', error: `imageRef must match ${expectedPrefix}<imageDigest> (tags like :latest are forbidden)` };
  }
  if (!/^[a-f0-9]{16}$/.test(String(manifest.renderRevision || ''))) {
    return { ok: false, code: 'INVALID_RENDER_REV', error: 'Invalid renderRevision' };
  }
  if (!Number.isInteger(manifest.protocolVersion) || manifest.protocolVersion < 1) {
    return { ok: false, code: 'INVALID_PROTOCOL', error: 'Invalid protocolVersion' };
  }
  if (!Array.isArray(manifest.supportedKinds) || !manifest.supportedKinds.length) {
    return { ok: false, code: 'INVALID_KINDS', error: 'supportedKinds must be a non-empty array' };
  }
  const sig = String(manifest.signature || '').trim().toLowerCase();
  if (!HEX128_RE.test(sig)) {
    return { ok: false, code: 'MISSING_SIGNATURE', error: 'Missing or malformed Ed25519 manifest signature (expected 128-hex)' };
  }
  const keyObjs = (publicKeys || []).map(importEd25519PublicKey).filter(Boolean);
  if (!keyObjs.length) {
    return { ok: false, code: 'NO_PUBLIC_KEY', error: 'No valid Ed25519 manifest public key provided' };
  }
  const canonical = Buffer.from(canonicalManifestPayload(manifest), 'utf8');
  const sigBuf = Buffer.from(sig, 'hex');
  const matched = keyObjs.some(pub => {
    try { return crypto.verify(null, canonical, pub, sigBuf); } catch { return false; }
  });
  if (!matched) {
    return { ok: false, code: 'SIGNATURE_MISMATCH', error: 'Manifest Ed25519 signature verification failed' };
  }
  return { ok: true };
}

// Compute adaptive readiness timeout for 12 Mbps HK host based on changed layer class.
// Conservative effective download rate budget: 6 Mbps (~750 KB/s) to leave half of 12 Mbps for NapCat/NoneBot.
export function estimateRolloutTimeoutSec({
  previousManifest = null,
  renderStaticRevision = '',
  renderServiceRevision = '',
  baseImageChanged = false,
  effectivePullBytesPerSec = 750 * 1024
} = {}) {
  let estimatedDeltaBytes = 1 * 1024 * 1024;
  let layerClass = 'template-only';
  if (!previousManifest || baseImageChanged) {
    estimatedDeltaBytes = 410 * 1024 * 1024; // Measured slim chromium-headless-shell full compressed image: ~398 MiB
    layerClass = 'full-base';
  } else if (previousManifest.renderStaticRevision && renderStaticRevision && previousManifest.renderStaticRevision !== renderStaticRevision) {
    estimatedDeltaBytes = 18 * 1024 * 1024;
    layerClass = 'static-assets';
  } else if (previousManifest.renderServiceRevision && renderServiceRevision && previousManifest.renderServiceRevision !== renderServiceRevision) {
    estimatedDeltaBytes = 3 * 1024 * 1024;
    layerClass = 'service-code';
  }
  const pullSec = Math.ceil(estimatedDeltaBytes / Math.max(128 * 1024, effectivePullBytesPerSec));
  const recommendedReadyTimeoutSec = Math.max(180, Math.min(1800, pullSec + 90));
  return { layerClass, estimatedDeltaBytes, recommendedReadyTimeoutSec };
}

export function buildReleaseManifest({
  buildInfo,
  gitSha,
  imageDigest,
  imageRepo = DEFAULT_ALLOWED_IMAGE_REPO,
  assetRevision = '',
  previousManifest = null,
  baseImageChanged = false,
  privateKeyHex,
  now = new Date()
}) {
  if (!buildInfo?.renderRevision) throw new Error('buildInfo.renderRevision is required');
  if (!DIGEST_RE.test(String(imageDigest || ''))) throw new Error('imageDigest must be sha256:<64-hex>');
  const cleanSha = String(gitSha || '').trim();
  if (!/^[a-f0-9]{7,40}$/i.test(cleanSha)) throw new Error('gitSha must be a 7-40 hex git commit SHA');
  const timing = estimateRolloutTimeoutSec({
    previousManifest,
    renderStaticRevision: buildInfo.renderStaticRevision || '',
    renderServiceRevision: buildInfo.renderServiceRevision || '',
    baseImageChanged
  });
  const unsigned = {
    schema: RELEASE_MANIFEST_SCHEMA,
    sigAlg: 'ed25519',
    releaseId: `${buildInfo.version || 'dev'}-${cleanSha.slice(0, 8)}-${now.getTime()}`,
    version: String(buildInfo.version || 'dev'),
    gitSha: cleanSha,
    imageRepo,
    imageDigest,
    imageRef: `${imageRepo}@${imageDigest}`,
    renderRevision: String(buildInfo.renderRevision),
    renderBundleRevision: String(buildInfo.renderBundleRevision || ''),
    renderStaticRevision: String(buildInfo.renderStaticRevision || ''),
    renderServiceRevision: String(buildInfo.renderServiceRevision || ''),
    protocolVersion: Number(buildInfo.renderProtocolVersion || 1),
    supportedProtocols: Array.isArray(buildInfo.renderSupportedProtocols) ? buildInfo.renderSupportedProtocols : [1],
    assetRevision: String(assetRevision || ''),
    supportedKinds: Array.isArray(buildInfo.renderSupportedKinds) ? buildInfo.renderSupportedKinds : [],
    layerClass: timing.layerClass,
    estimatedDeltaBytes: timing.estimatedDeltaBytes,
    recommendedReadyTimeoutSec: timing.recommendedReadyTimeoutSec,
    publishedAt: now.toISOString()
  };
  return signReleaseManifest(unsigned, privateKeyHex);
}

export function decideRolloutAction({ desired, current = null, failedDigests = new Set() }) {
  if (!desired?.imageDigest) return { action: 'noop', reason: 'no_desired_manifest' };
  if (current?.imageDigest === desired.imageDigest) {
    return { action: 'noop', reason: 'already_converged' };
  }
  if (failedDigests instanceof Set && failedDigests.has(desired.imageDigest)) {
    return { action: 'hold', reason: 'digest_marked_failed_awaiting_new_release' };
  }
  return {
    action: 'rollout',
    targetDigest: desired.imageDigest,
    targetRef: desired.imageRef,
    rollbackDigest: current?.imageDigest || null,
    rollbackRef: current?.imageRef || null
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const cmd = process.argv[2];
  if (cmd === 'keygen') {
    const pair = generateManifestKeyPair();
    console.log(JSON.stringify(pair, null, 2));
  } else if (cmd === 'generate') {
    const getArg = (name) => {
      const idx = process.argv.indexOf('--' + name);
      return idx >= 0 ? process.argv[idx + 1] : '';
    };
    const buildInfoPath = getArg('build-info') || 'build-info.json';
    const outPath = getArg('out') || '.work/release-manifest.json';
    const buildInfo = JSON.parse(await fs.readFile(buildInfoPath, 'utf8'));
    let previousManifest = null;
    const prevPath = getArg('previous');
    if (prevPath) {
      try { previousManifest = JSON.parse(await fs.readFile(prevPath, 'utf8')); } catch {}
    }
    const manifest = buildReleaseManifest({
      buildInfo,
      gitSha: getArg('git-sha') || process.env.GITHUB_SHA || '',
      imageDigest: getArg('digest') || '',
      imageRepo: getArg('repo') || DEFAULT_ALLOWED_IMAGE_REPO,
      assetRevision: getArg('asset-rev') || '',
      previousManifest,
      baseImageChanged: process.argv.includes('--base-changed'),
      privateKeyHex: process.env.RENDER_MANIFEST_PRIVATE_KEY || ''
    });
    await fs.mkdir(path.dirname(outPath), { recursive: true });
    await fs.writeFile(outPath, JSON.stringify(manifest, null, 2) + '\n');
    console.log(`Generated Ed25519-signed release manifest -> ${outPath} (layerClass=${manifest.layerClass}, timeout=${manifest.recommendedReadyTimeoutSec}s)`);
  } else if (cmd === 'verify') {
    const file = process.argv[3];
    const manifest = JSON.parse(await fs.readFile(file, 'utf8'));
    const res = verifyReleaseManifest(manifest, {
      publicKeys: [process.env.RENDER_MANIFEST_PUBLIC_KEY, process.env.RENDER_MANIFEST_PUBLIC_KEY_NEXT].filter(Boolean)
    });
    if (!res.ok) {
      console.error('Manifest verification FAILED:', res);
      process.exit(1);
    }
    console.log('Manifest verification PASS:', manifest.releaseId, manifest.imageRef);
  } else {
    console.error('Usage: node scripts/release-manifest.mjs <keygen|generate|verify> ...');
    process.exit(2);
  }
}
