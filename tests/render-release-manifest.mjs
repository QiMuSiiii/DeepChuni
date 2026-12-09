// Unit tests for Ed25519 asymmetric signed release manifest, 12 Mbps adaptive timeout calculation,
// immutable digest enforcement, and rollout convergence state machine.
import assert from 'node:assert/strict';
import fsp from 'node:fs/promises';
import {
  generateManifestKeyPair,
  buildReleaseManifest,
  verifyReleaseManifest,
  estimateRolloutTimeoutSec,
  decideRolloutAction,
  DEFAULT_ALLOWED_IMAGE_REPO
} from '../scripts/release-manifest.mjs';

const buildInfo = JSON.parse(await fsp.readFile('build-info.json', 'utf8'));
assert.ok(buildInfo.renderRevision && buildInfo.renderRevision.length === 16, 'build-info.json must include renderRevision');

const kp1 = generateManifestKeyPair();
const kp2 = generateManifestKeyPair();
const digest1 = 'sha256:' + 'a'.repeat(64);
const digest2 = 'sha256:' + 'b'.repeat(64);
const gitSha = 'dd5dcda1234567890abcdef1234567890abcdef1';

// 1. Full initial manifest (Ed25519 asymmetric sign/verify + full-base 12 Mbps timeout budget)
const m1 = buildReleaseManifest({
  buildInfo,
  gitSha,
  imageDigest: digest1,
  assetRevision: 'assetrev0001',
  privateKeyHex: kp1.privateKeyHex
});
assert.equal(m1.sigAlg, 'ed25519');
assert.equal(m1.layerClass, 'full-base');
assert.ok(m1.recommendedReadyTimeoutSec >= 600, `Full base rollout must budget >=600s on 12 Mbps, got ${m1.recommendedReadyTimeoutSec}`);
assert.equal(verifyReleaseManifest(m1, { publicKeys: [kp1.publicKeyHex] }).ok, true);
assert.equal(verifyReleaseManifest(m1, { publicKeys: [kp2.publicKeyHex, kp1.publicKeyHex] }).ok, true, 'Dual public-key rotation must verify');
assert.equal(verifyReleaseManifest(m1, { publicKeys: [kp2.publicKeyHex] }).code, 'SIGNATURE_MISMATCH');

// 2. Template-only delta manifest (same static & service revs -> ~1 MB delta, fast timeout)
const m2 = buildReleaseManifest({
  buildInfo: { ...buildInfo, renderBundleRevision: '1111222233334444', renderRevision: '9999888877776666' },
  gitSha,
  imageDigest: digest2,
  assetRevision: 'assetrev0001',
  previousManifest: m1,
  privateKeyHex: kp2.privateKeyHex
});
assert.equal(m2.layerClass, 'template-only');
assert.equal(m2.estimatedDeltaBytes, 1024 * 1024);
assert.equal(m2.recommendedReadyTimeoutSec, 180);
assert.equal(verifyReleaseManifest(m2, { publicKeys: [kp2.publicKeyHex] }).ok, true);

// 3. Reject mutable tags (:latest) & tampered digests / repos
assert.equal(verifyReleaseManifest({ ...m2, imageRef: `${DEFAULT_ALLOWED_IMAGE_REPO}:latest` }, { publicKeys: [kp2.publicKeyHex] }).code, 'UNTRUSTED_IMAGE_REF');
assert.equal(verifyReleaseManifest({ ...m2, imageDigest: 'latest' }, { publicKeys: [kp2.publicKeyHex] }).code, 'INVALID_DIGEST');
assert.equal(verifyReleaseManifest({ ...m2, imageRef: `evil.io/repo@${digest2}` }, { publicKeys: [kp2.publicKeyHex] }).code, 'UNTRUSTED_IMAGE_REF');
assert.equal(verifyReleaseManifest({ ...m2, renderRevision: 'deadbeefdeadbeef' }, { publicKeys: [kp2.publicKeyHex] }).code, 'SIGNATURE_MISMATCH');

// 4. Static-assets delta estimation
const tStatic = estimateRolloutTimeoutSec({
  previousManifest: m1,
  renderStaticRevision: 'different0000000',
  renderServiceRevision: m1.renderServiceRevision
});
assert.equal(tStatic.layerClass, 'static-assets');
assert.ok(tStatic.estimatedDeltaBytes > 10 * 1024 * 1024);

// 5. Convergence state machine
assert.equal(decideRolloutAction({ desired: m1, current: m1 }).action, 'noop');
const roll = decideRolloutAction({ desired: m2, current: m1 });
assert.equal(roll.action, 'rollout');
assert.equal(roll.targetDigest, digest2);
assert.equal(roll.rollbackDigest, digest1);
assert.equal(decideRolloutAction({ desired: m2, current: m1, failedDigests: new Set([digest2]) }).action, 'hold');

console.log('PASS render-release-manifest:', JSON.stringify({
  sigAlg: m1.sigAlg,
  fullBaseTimeoutSec: m1.recommendedReadyTimeoutSec,
  templateDeltaTimeoutSec: m2.recommendedReadyTimeoutSec,
  supportedKinds: m1.supportedKinds.length
}));
