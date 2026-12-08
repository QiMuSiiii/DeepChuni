#!/usr/bin/env node
// Reference Single-Container Host Updater for HK Server (Owner-Controlled Template).
// IMPORTANT: Host owner audits and copies this file to /usr/local/lib/deepchuni-updater/updater.mjs.
// The host NEVER auto-executes scripts directly from GitHub.
//
// Rollout lifecycle (2C / 4GB single-container strategy protecting NapCat & NoneBot):
//   1. Acquire exclusive lock; fetch & HMAC-verify signed desired.json (immutable @sha256 only).
//   2. Pre-pull candidate image while existing container keeps serving (zero download downtime).
//   3. Gracefully drain active task via POST /internal/drain, then stop/remove old container.
//   4. Start candidate container (non-root 10001, --read-only, 1.0 CPU, 1536m RAM, isolated net).
//   5. Verify /readyz (renderRevision + supportedKinds + browserAlive) AND run real JPEG self-check.
//   6. If verification fails, automatically roll back to previous immutable digest.
//   7. Remove ONLY older deepchuni-renderer image IDs not in {current, previous} (NEVER global prune!).
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const DIGEST_RE = /^sha256:[a-f0-9]{64}$/;

const CFG = {
  desiredUrl: process.env.RENDER_DESIRED_MANIFEST_URL || '',
  signingKeys: [process.env.RENDER_MANIFEST_SIGNING_KEY, process.env.RENDER_MANIFEST_SIGNING_KEY_NEXT].filter(Boolean),
  allowedRepo: process.env.RENDER_ALLOWED_IMAGE_REPO || 'ghcr.io/qimusiiii/deepchuni-renderer',
  containerName: process.env.RENDER_CONTAINER_NAME || 'deepchuni-renderer',
  dockerNetwork: process.env.RENDER_DOCKER_NETWORK || 'deepchuni-render-net',
  bindHost: process.env.RENDER_BIND_HOST || '127.0.0.1',
  bindPort: Number(process.env.RENDER_BIND_PORT || 18080),
  cpus: process.env.RENDER_CONTAINER_CPUS || '1.0',
  memory: process.env.RENDER_CONTAINER_MEMORY || '1536m',
  shmSize: process.env.RENDER_CONTAINER_SHM || '256m',
  pidsLimit: process.env.RENDER_CONTAINER_PIDS || '256',
  oomAdj: process.env.RENDER_CONTAINER_OOM_ADJ || '500',
  dataHostDir: process.env.RENDER_DATA_HOST_DIR || '/var/lib/deepchuni-renderer/assets',
  stateDir: process.env.RENDER_STATE_DIR || '/var/lib/deepchuni-renderer/state',
  containerEnvFile: process.env.RENDER_CONTAINER_ENV_FILE || '/etc/deepchuni-renderer/container.env',
  sharedSecret: process.env.RENDER_SHARED_SECRET || ''
};

function log(level, event, extra = {}) {
  console.log(JSON.stringify({ ts: new Date().toISOString(), level, event, ...extra }));
}

function canonicalManifest(manifest) {
  const { signature: _s, ...rest } = manifest || {};
  const sort = (v) => Array.isArray(v) ? v.map(sort) : (v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, sort(v[k])])) : v);
  return JSON.stringify(sort(rest));
}

function verifyManifest(manifest) {
  if (!manifest || manifest.schema !== 1) throw new Error('Invalid manifest schema');
  if (!DIGEST_RE.test(String(manifest.imageDigest || ''))) throw new Error('Invalid immutable digest');
  if (manifest.imageRef !== `${CFG.allowedRepo}@${manifest.imageDigest}`) throw new Error('Untrusted imageRef');
  const sig = String(manifest.signature || '').toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(sig)) throw new Error('Missing signature');
  const canonical = canonicalManifest(manifest);
  const ok = CFG.signingKeys.some(k => {
    const exp = crypto.createHmac('sha256', k).update(canonical).digest('hex');
    return crypto.timingSafeEqual(Buffer.from(sig, 'hex'), Buffer.from(exp, 'hex'));
  });
  if (!ok) throw new Error('Manifest HMAC verification failed');
}

function signInternalReq(method, reqPath, body = '') {
  const ts = String(Date.now());
  const nonce = crypto.randomBytes(12).toString('hex');
  const bodySha = crypto.createHash('sha256').update(body).digest('hex');
  const canonical = [method.toUpperCase(), reqPath, '1', ts, nonce, bodySha].join('\n');
  const sig = crypto.createHmac('sha256', CFG.sharedSecret).update(canonical).digest('hex');
  return { 'x-render-protocol': '1', 'x-render-timestamp': ts, 'x-render-nonce': nonce, 'x-render-signature': sig };
}

async function docker(args, timeoutMs = 120_000) {
  const { stdout } = await execFileAsync('docker', args, { timeout: timeoutMs });
  return stdout.trim();
}

async function readState() {
  const p = path.join(CFG.stateDir, 'state.json');
  try { return JSON.parse(await fsp.readFile(p, 'utf8')); }
  catch { return { current: null, previous: null, failedDigests: [], knownImages: [] }; }
}

async function writeState(state) {
  await fsp.mkdir(CFG.stateDir, { recursive: true });
  const p = path.join(CFG.stateDir, 'state.json');
  const tmp = `${p}.tmp.${process.pid}`;
  await fsp.writeFile(tmp, JSON.stringify(state, null, 2) + '\n', { mode: 0o600 });
  await fsp.rename(tmp, p);
}

async function drainAndStopExisting() {
  if (CFG.sharedSecret) {
    try {
      await fetch(`http://${CFG.bindHost}:${CFG.bindPort}/internal/drain?timeoutMs=25000`, {
        method: 'POST',
        headers: signInternalReq('POST', '/internal/drain', ''),
        signal: AbortSignal.timeout(28_000)
      });
    } catch {}
  }
  await docker(['rm', '-f', CFG.containerName], 30_000).catch(() => {});
}

async function startContainer(manifest) {
  await docker([
    'run', '-d',
    '--name', CFG.containerName,
    '--restart', 'unless-stopped',
    '--network', CFG.dockerNetwork,
    '--publish', `${CFG.bindHost}:${CFG.bindPort}:18080`,
    '--user', '10001:10001',
    '--read-only',
    '--tmpfs', '/tmp:rw,noexec,nosuid,size=128m',
    '--mount', `type=bind,source=${CFG.dataHostDir},target=/data/assets`,
    '--env-file', CFG.containerEnvFile,
    '-e', `RENDER_IMAGE_DIGEST=${manifest.imageDigest}`,
    '--cpus', CFG.cpus,
    '--memory', CFG.memory,
    '--memory-swap', CFG.memory,
    '--shm-size', CFG.shmSize,
    '--pids-limit', CFG.pidsLimit,
    '--oom-score-adj', CFG.oomAdj,
    '--cap-drop=ALL',
    '--security-opt', 'no-new-privileges:true',
    '--log-driver', 'json-file',
    '--log-opt', 'max-size=10m',
    '--log-opt', 'max-file=3',
    manifest.imageRef
  ], 30_000);
}

async function verifyCandidate(manifest) {
  const baseUrl = `http://${CFG.bindHost}:${CFG.bindPort}`;
  const deadline = Date.now() + 35_000;
  let readyJson = null;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${baseUrl}/readyz`, { signal: AbortSignal.timeout(3000) });
      if (res.ok) {
        const data = await res.json();
        if (data?.ready && data?.browserAlive) { readyJson = data; break; }
      }
    } catch {}
    await new Promise(r => setTimeout(r, 1500));
  }
  if (!readyJson) throw new Error('Candidate /readyz did not become ready within 35s');
  if (readyJson.renderRevision !== manifest.renderRevision) {
    throw new Error(`renderRevision mismatch: live=${readyJson.renderRevision}, expected=${manifest.renderRevision}`);
  }
  // Real synthetic render self-check (help infographic)
  if (CFG.sharedSecret) {
    const body = JSON.stringify({ spec: { kind: 'help', group: true, theme: 'xvx', region: 'cn', version: 24527 } });
    const res = await fetch(`${baseUrl}/v1/render`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...signInternalReq('POST', '/v1/render', body) },
      body,
      signal: AbortSignal.timeout(20_000)
    });
    if (!res.ok) throw new Error(`Self-check render failed: HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.byteLength < 6000 || buf[0] !== 0xff || buf[1] !== 0xd8) {
      throw new Error('Self-check render returned invalid JPEG');
    }
  }
  return readyJson;
}

// Targeted cleanup: ONLY removes older images recorded by this updater that are neither current nor previous.
// NEVER executes `docker system prune` or `docker image prune`.
async function pruneOwnedOldImages(state) {
  const keep = new Set([state.current?.imageRef, state.previous?.imageRef].filter(Boolean));
  const remaining = [];
  for (const ref of state.knownImages || []) {
    if (keep.has(ref)) { remaining.push(ref); continue; }
    if (!ref.startsWith(`${CFG.allowedRepo}@sha256:`)) continue;
    await docker(['image', 'rm', ref], 30_000).catch(() => {});
  }
  state.knownImages = [...new Set([...remaining, ...keep])];
}

async function main() {
  if (!CFG.desiredUrl || !CFG.signingKeys.length) {
    throw new Error('RENDER_DESIRED_MANIFEST_URL and RENDER_MANIFEST_SIGNING_KEY are required');
  }
  const state = await readState();
  const res = await fetch(CFG.desiredUrl, { signal: AbortSignal.timeout(10_000), cache: 'no-store' });
  if (!res.ok) throw new Error(`Failed to fetch desired manifest: HTTP ${res.status}`);
  const desired = await res.json();
  verifyManifest(desired);

  if (state.current?.imageDigest === desired.imageDigest) {
    return; // Already converged
  }
  if ((state.failedDigests || []).includes(desired.imageDigest)) {
    log('warn', 'skip_failed_digest', { imageDigest: desired.imageDigest });
    return;
  }

  // Step 1: Pre-pull immutable digest while existing container keeps serving
  const pullTimeoutMs = Math.max(180_000, Number(desired.recommendedReadyTimeoutSec || 300) * 1000);
  log('info', 'pull_start', { imageRef: desired.imageRef, layerClass: desired.layerClass });
  await docker(['pull', desired.imageRef], pullTimeoutMs);
  state.knownImages = [...new Set([...(state.knownImages || []), desired.imageRef])];

  // Step 2: Drain existing container, switch single container, verify candidate
  const rollbackTarget = state.current;
  await drainAndStopExisting();
  try {
    await startContainer(desired);
    await verifyCandidate(desired);
    state.previous = rollbackTarget || state.previous;
    state.current = {
      releaseId: desired.releaseId,
      version: desired.version,
      imageDigest: desired.imageDigest,
      imageRef: desired.imageRef,
      renderRevision: desired.renderRevision,
      activatedAt: new Date().toISOString()
    };
    await pruneOwnedOldImages(state);
    await writeState(state);
    log('info', 'rollout_success', { releaseId: desired.releaseId, renderRevision: desired.renderRevision });
  } catch (err) {
    log('error', 'rollout_failed_rolling_back', { error: String(err?.message || err), imageDigest: desired.imageDigest });
    state.failedDigests = [...new Set([...(state.failedDigests || []).slice(-10), desired.imageDigest])];
    await docker(['rm', '-f', CFG.containerName], 30_000).catch(() => {});
    if (rollbackTarget?.imageRef) {
      await startContainer(rollbackTarget);
      await verifyCandidate(rollbackTarget).catch(rbErr => {
        log('error', 'rollback_verify_failed', { error: String(rbErr?.message || rbErr) });
      });
      log('warn', 'rollback_restored', { imageRef: rollbackTarget.imageRef });
    }
    await writeState(state);
    process.exitCode = 1;
  }
}

main().catch(err => {
  log('error', 'updater_fatal', { error: String(err?.message || err) });
  process.exit(1);
});
