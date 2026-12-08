#!/usr/bin/env node
// DeepChuni Renderer Release Manifest Generator, Verifier & Convergence State Machine
// Used by GitHub Actions (Phase 3) and HK host updater reference to guarantee
// immutable digest pinning, signed releases, 12 Mbps adaptive timeouts, and deterministic rollback.
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const RELEASE_MANIFEST_SCHEMA = 1;
export const DEFAULT_ALLOWED_IMAGE_REPO = 'ghcr.io/qimusiiii/deepchuni-renderer';
const DIGEST_RE = /^sha256:[a-f0-9]{64}$/;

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

export function signReleaseManifest(manifest, signingKey) {
  if (!signingKey || String(signingKey).trim().length < 16) {
    throw new Error('Release manifest signing key must be at least 16 characters');
  }
  const canonical = canonicalManifestPayload(manifest);
  const signature = crypto.createHmac('sha256', String(signingKey).trim()).update(canonical).digest('hex');
  return { ...manifest, signature };
}

export function verifyReleaseManifest(manifest, {
  signingKeys = [],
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
  if (!/^[a-f0-9]{64}$/.test(sig)) {
    return { ok: false, code: 'MISSING_SIGNATURE', error: 'Missing or malformed manifest signature' };
  }
  const keys = signingKeys.map(k => String(k || '').trim()).filter(Boolean);
  if (!keys.length) {
    return { ok: false, code: 'NO_SIGNING_KEY', error: 'No manifest verification key provided' };
  }
  const canonical = canonicalManifestPayload(manifest);
  let matched = false;
  for (const key of keys) {
    const expected = crypto.createHmac('sha256', key).update(canonical).digest('hex');
    if (crypto.timingSafeEqual(Buffer.from(sig, 'hex'), Buffer.from(expected, 'hex'))) {
      matched = true;
      break;
    }
  }
  if (!matched) {
    return { ok: false, code: 'SIGNATURE_MISMATCH', error: 'Manifest HMAC signature verification failed' };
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
  let estimatedDeltaBytes = 1 * 1024 * 1024; // Layer 5 (render-bundle + shell): ~200-500 KB compressed -> 1 MB safe floor
  let layerClass = 'template-only';
  if (!previousManifest || baseImageChanged) {
    estimatedDeltaBytes = 480 * 1024 * 1024; // Full Playwright/Chromium + OS fonts image
    layerClass = 'full-base';
  } else if (previousManifest.renderStaticRevision && renderStaticRevision && previousManifest.renderStaticRevision !== renderStaticRevision) {
    estimatedDeltaBytes = 18 * 1024 * 1024; // Layer 3 (static theme art/fonts) + Layer 5
    layerClass = 'static-assets';
  } else if (previousManifest.renderServiceRevision && renderServiceRevision && previousManifest.renderServiceRevision !== renderServiceRevision) {
    estimatedDeltaBytes = 3 * 1024 * 1024; // Layer 4 + Layer 5
    layerClass = 'service-code';
  }
  const pullSec = Math.ceil(estimatedDeltaBytes / Math.max(128 * 1024, effectivePullBytesPerSec));
  // Add container drain + boot + self-check + poll interval headroom (90s)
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
  signingKey,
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
  return signReleaseManifest(unsigned, signingKey);
}

// Deterministic convergence decision for HK single-container updater & CI transaction handling.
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

// CLI entrypoint
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const cmd = process.argv[2];
  if (cmd === 'generate') {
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
      signingKey: process.env.RENDER_MANIFEST_SIGNING_KEY || ''
    });
    await fs.mkdir(path.dirname(outPath), { recursive: true });
    await fs.writeFile(outPath, JSON.stringify(manifest, null, 2) + '\n');
    console.log(`Generated signed release manifest -> ${outPath} (layerClass=${manifest.layerClass}, timeout=${manifest.recommendedReadyTimeoutSec}s)`);
  } else if (cmd === 'verify') {
    const file = process.argv[3];
    const manifest = JSON.parse(await fs.readFile(file, 'utf8'));
    const res = verifyReleaseManifest(manifest, {
      signingKeys: [process.env.RENDER_MANIFEST_SIGNING_KEY, process.env.RENDER_MANIFEST_SIGNING_KEY_NEXT].filter(Boolean)
    });
    if (!res.ok) {
      console.error('Manifest verification FAILED:', res);
      process.exit(1);
    }
    console.log('Manifest verification PASS:', manifest.releaseId, manifest.imageRef);
  } else {
    console.error('Usage: node scripts/release-manifest.mjs <generate|verify> ...');
    process.exit(2);
  }
}
