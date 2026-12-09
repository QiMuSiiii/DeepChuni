#!/usr/bin/env node
// GitHub Actions <-> DeepChuni Worker <-> HK Renderer Deployment Coordinator
// Handles:
//   check-needed    - Compares new renderRevision vs live HK /readyz (skips Docker build on non-render commits)
//   publish-desired - Signs release-manifest.json and PUTs to Worker /api/internal/render-releases/desired
//   wait-ready      - Polls HK /readyz up to adaptive 12 Mbps timeout; rolls back desired on failure
//   promote-stable  - Promotes desired manifest to /api/internal/render-releases/stable after Worker smoke passes
//   rollback-desired - Restores stable manifest into desired slot so HK converges back automatically
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import { appendFileSync, existsSync } from 'node:fs';
import { buildReleaseManifest, DEFAULT_ALLOWED_IMAGE_REPO } from './release-manifest.mjs';

const ORIGIN = String(process.env.DEEPCHUNI_ORIGIN || 'https://deepchuni.xyz').replace(/\/$/, '');
const RENDER_URL = String(process.env.RENDER_SERVICE_URL || process.env.RENDER_HEALTH_URL || '').replace(/\/$/, '');
const SHARED_SECRET = String(process.env.RENDER_SHARED_SECRET || '').trim();
const CI_PUBLISH_TOKEN = String(process.env.RENDER_CI_PUBLISH_TOKEN || '').trim();
const MANIFEST_PRIVATE_KEY = String(process.env.RENDER_MANIFEST_PRIVATE_KEY || '').trim();
const CF_ID = String(process.env.CF_ACCESS_CLIENT_ID || process.env.RENDER_CF_ACCESS_CLIENT_ID || '').trim();
const CF_SEC = String(process.env.CF_ACCESS_CLIENT_SECRET || process.env.RENDER_CF_ACCESS_CLIENT_SECRET || '').trim();

function setOutput(k, v) {
  const out = process.env.GITHUB_OUTPUT;
  if (out) appendFileSync(out, `${k}=${String(v)}\n`);
  console.log(`[coord] ${k}=${v}`);
}

function cfHeaders() {
  return CF_ID && CF_SEC ? { 'CF-Access-Client-Id': CF_ID, 'CF-Access-Client-Secret': CF_SEC } : {};
}

function signHeaders(secret, method, reqPath, body = '') {
  const ts = String(Date.now());
  const nonce = crypto.randomBytes(12).toString('hex');
  const bodySha = crypto.createHash('sha256').update(body).digest('hex');
  const canonical = [method.toUpperCase(), reqPath, '1', ts, nonce, bodySha].join('\n');
  const sig = crypto.createHmac('sha256', secret).update(canonical).digest('hex');
  return {
    'X-Render-Protocol': '1',
    'X-Render-Timestamp': ts,
    'X-Render-Nonce': nonce,
    'X-Render-Signature': sig
  };
}

async function fetchReadyz() {
  if (!RENDER_URL) return null;
  const readyPath = '/readyz';
  const target = RENDER_URL.endsWith('/readyz') ? RENDER_URL : `${RENDER_URL}${readyPath}`;
  const headers = {
    ...cfHeaders(),
    ...(SHARED_SECRET ? signHeaders(SHARED_SECRET, 'GET', readyPath, '') : {})
  };
  const res = await fetch(target, { headers, signal: AbortSignal.timeout(8000), cache: 'no-store' });
  const data = await res.json().catch(() => null);
  return { status: res.status, data };
}

async function fetchReleaseSlot(slot) {
  const secret = CI_PUBLISH_TOKEN || SHARED_SECRET;
  if (!secret) return null;
  const p = `/api/internal/render-releases/${slot}`;
  const res = await fetch(`${ORIGIN}${p}`, {
    headers: signHeaders(secret, 'GET', p, ''),
    signal: AbortSignal.timeout(10_000),
    cache: 'no-store'
  });
  if (!res.ok) return null;
  return res.json().catch(() => null);
}

async function putReleaseSlot(slot, manifestObj) {
  if (!CI_PUBLISH_TOKEN) throw new Error('Missing RENDER_CI_PUBLISH_TOKEN');
  const p = `/api/internal/render-releases/${slot}`;
  const body = JSON.stringify(manifestObj, null, 2) + '\n';
  const res = await fetch(`${ORIGIN}${p}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...signHeaders(CI_PUBLISH_TOKEN, 'PUT', p, body) },
    body,
    signal: AbortSignal.timeout(15_000)
  });
  if (!res.ok) {
    throw new Error(`PUT ${p} failed: HTTP ${res.status} ${(await res.text().catch(() => '')).slice(0, 200)}`);
  }
  return res.json();
}

const cmd = process.argv[2];

if (cmd === 'check-needed') {
  const force = process.env.FORCE_RENDERER_BUILD === 'true';
  const buildInfo = JSON.parse(await fs.readFile('build-info.json', 'utf8'));
  const targetRev = String(buildInfo.renderRevision || '');
  const targetProto = Number(buildInfo.renderProtocolVersion || 1);
  setOutput('target_render_rev', targetRev);
  setOutput('target_protocol', targetProto);
  setOutput('target_version', buildInfo.version || 'dev');

  if (!RENDER_URL || !CI_PUBLISH_TOKEN || !MANIFEST_PRIVATE_KEY) {
    console.log('[coord] RENDER_SERVICE_URL, RENDER_CI_PUBLISH_TOKEN, or RENDER_MANIFEST_PRIVATE_KEY not configured yet; skipping HK renderer rollout.');
    setOutput('need_renderer', 'false');
    setOutput('renderer_configured', 'false');
    setOutput('bootstrap_worker_first', 'false');
    process.exit(0);
  }
  setOutput('renderer_configured', 'true');

  // Guard against first-deploy circular dependency: live Worker must already expose /api/internal/render-releases/*
  let liveBuild = null;
  try {
    const bRes = await fetch(`${ORIGIN}/api/build?_cb=${Date.now()}`, { signal: AbortSignal.timeout(8000), cache: 'no-store' });
    if (bRes.ok) liveBuild = await bRes.json();
  } catch {}
  if (!liveBuild || !Number.isInteger(liveBuild.renderProtocolVersion)) {
    console.log('[coord] Live Worker does not yet expose /api/internal/render-releases/* (bootstrap deploy). Deploying Worker first without premature traffic cutover; trigger workflow_dispatch (force_renderer_build=true) right after to roll out the first HK container.');
    setOutput('need_renderer', 'false');
    setOutput('bootstrap_worker_first', 'true');
    process.exit(0);
  }
  setOutput('bootstrap_worker_first', 'false');

  const stable = await fetchReleaseSlot('stable').catch(() => null);
  if (stable) {
    await fs.mkdir('.work', { recursive: true });
    await fs.writeFile('.work/previous-stable-manifest.json', JSON.stringify(stable, null, 2) + '\n');
  }
  const liveRes = await fetchReadyz().catch(() => null);
  const liveRev = String(liveRes?.data?.renderRevision || stable?.renderRevision || '');
  const liveProto = Number(liveRes?.data?.protocolVersion || stable?.protocolVersion || 0);
  setOutput('live_render_rev', liveRev);

  const needed = force || !liveRev || liveRev !== targetRev || liveProto !== targetProto || !stable;
  setOutput('need_renderer', needed ? 'true' : 'false');
  console.log(`[coord] renderRevision compare: target=${targetRev} live=${liveRev || 'none'} stable=${stable?.renderRevision || 'none'} force=${force} => need_renderer=${needed}`);
} else if (cmd === 'publish-desired') {
  const digest = String(process.env.IMAGE_DIGEST || '').trim();
  const gitSha = String(process.env.GITHUB_SHA || '').trim();
  const repo = String(process.env.IMAGE_REPO || DEFAULT_ALLOWED_IMAGE_REPO).trim();
  const baseChanged = process.env.FORCE_RENDERER_BUILD === 'true';
  const buildInfo = JSON.parse(await fs.readFile('build-info.json', 'utf8'));
  let previousManifest = null;
  if (existsSync('.work/previous-stable-manifest.json')) {
    previousManifest = JSON.parse(await fs.readFile('.work/previous-stable-manifest.json', 'utf8'));
  }
  const manifest = buildReleaseManifest({
    buildInfo,
    gitSha,
    imageDigest: digest,
    imageRepo: repo,
    assetRevision: '',
    previousManifest,
    baseImageChanged: baseChanged,
    privateKeyHex: MANIFEST_PRIVATE_KEY
  });
  await fs.mkdir('.work', { recursive: true });
  await fs.writeFile('.work/desired-manifest.json', JSON.stringify(manifest, null, 2) + '\n');
  const putRes = await putReleaseSlot('desired', manifest);
  setOutput('ready_timeout_sec', manifest.recommendedReadyTimeoutSec);
  setOutput('layer_class', manifest.layerClass);
  console.log('[coord] Published desired manifest:', JSON.stringify(putRes));
} else if (cmd === 'wait-ready') {
  const manifest = JSON.parse(await fs.readFile('.work/desired-manifest.json', 'utf8'));
  const timeoutSec = Math.max(120, Number(process.env.READY_TIMEOUT_SEC || manifest.recommendedReadyTimeoutSec || 300));
  const deadline = Date.now() + timeoutSec * 1000;
  console.log(`[coord] Waiting up to ${timeoutSec}s for HK renderer renderRevision=${manifest.renderRevision} digest=${manifest.imageDigest}`);
  let lastInfo = 'no response';
  while (Date.now() < deadline) {
    try {
      const res = await fetchReadyz();
      const d = res?.data;
      lastInfo = `HTTP ${res?.status} ready=${d?.ready} rev=${d?.renderRevision} digest=${d?.imageDigest}`;
      if (
        res?.status === 200 &&
        d?.ready === true &&
        d?.browserAlive === true &&
        d?.renderRevision === manifest.renderRevision &&
        d?.imageDigest === manifest.imageDigest &&
        Number(d?.protocolVersion) === Number(manifest.protocolVersion)
      ) {
        console.log('[coord] HK renderer READY & converged:', JSON.stringify({
          renderRevision: d.renderRevision,
          imageDigest: d.imageDigest,
          assetRevision: d.assetRevision,
          rssMb: d.rssMb
        }));
        process.exit(0);
      }
    } catch (err) {
      lastInfo = String(err?.message || err);
    }
    await new Promise(r => setTimeout(r, 5000));
  }
  console.error(`[coord] HK renderer readiness gate TIMED OUT after ${timeoutSec}s (last: ${lastInfo}). Restoring desired=stable...`);
  if (existsSync('.work/previous-stable-manifest.json')) {
    const prev = JSON.parse(await fs.readFile('.work/previous-stable-manifest.json', 'utf8'));
    await putReleaseSlot('desired', prev).catch(e => console.error('[coord] Restore desired=stable failed:', e.message));
  }
  process.exit(1);
} else if (cmd === 'promote-stable') {
  if (!existsSync('.work/desired-manifest.json')) {
    console.log('[coord] No desired-manifest.json to promote; skipping.');
    process.exit(0);
  }
  const manifest = JSON.parse(await fs.readFile('.work/desired-manifest.json', 'utf8'));
  const res = await putReleaseSlot('stable', manifest);
  console.log('[coord] Promoted stable manifest:', JSON.stringify(res));
} else if (cmd === 'rollback-desired') {
  const stable = existsSync('.work/previous-stable-manifest.json')
    ? JSON.parse(await fs.readFile('.work/previous-stable-manifest.json', 'utf8'))
    : await fetchReleaseSlot('stable');
  if (!stable) {
    console.log('[coord] No previous stable manifest available to restore.');
    process.exit(0);
  }
  const res = await putReleaseSlot('desired', stable);
  console.log('[coord] Restored desired manifest to previous stable:', JSON.stringify(res));
} else {
  console.error('Unknown command:', cmd);
  process.exit(2);
}
