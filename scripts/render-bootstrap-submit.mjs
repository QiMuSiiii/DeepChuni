#!/usr/bin/env node
// One-Time End-to-End Encrypted HK Server Bootstrap Submitter (for Repo/Cloudflare Owner).
// Encrypts { ghcrUser, ghcrReadToken, cfTunnelToken } locally with AES-256-GCM using RENDER_BOOTSTRAP_KEY
// so Cloudflare Worker & R2 NEVER see plaintext tokens, uploads via HTTPS, and waits for HK auto-activation & burn.
import crypto from 'node:crypto';
import readline from 'node:readline';

const ORIGIN = String(process.env.DEEPCHUNI_ORIGIN || 'https://deepchuni.xyz').replace(/\/$/, '');
const BOOTSTRAP_PATH = '/api/internal/render-bootstrap';

if (process.argv.length > 2) {
  console.error('Refusing CLI arguments so tokens never enter shell history. Run simply: node scripts/render-bootstrap-submit.mjs');
  process.exit(2);
}

function promptHidden(question, hidden = true) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) {
      const origWrite = rl._writeToOutput;
      rl._writeToOutput = function (str) {
        if (str.startsWith(question)) origWrite.call(this, str);
        else if (str === '\r\n' || str === '\n' || str === '\r') origWrite.call(this, '\n');
      };
    }
    rl.question(question, (ans) => {
      rl.close();
      if (hidden) process.stdout.write('\n');
      resolve(String(ans || '').trim());
    });
  });
}

function signReq(secret, method, reqPath, body = '') {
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

export function encryptBootstrapPayload(plaintextObj, bootstrapKeyHex, ttlMs = 72 * 3600_000) {
  const cleanKey = String(bootstrapKeyHex || '').trim().toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(cleanKey)) {
    throw new Error('RENDER_BOOTSTRAP_KEY must be a 64-hex (256-bit) key');
  }
  const expiresAt = Date.now() + Math.max(60_000, Math.min(72 * 3600_000, Number(ttlMs) || 72 * 3600_000));
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', Buffer.from(cleanKey, 'hex'), iv);
  const plain = Buffer.from(JSON.stringify({ ...plaintextObj, issuedAt: Date.now(), expiresAt }), 'utf8');
  const ciphertext = Buffer.concat([cipher.update(plain), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    version: 1,
    expiresAt,
    iv: iv.toString('hex'),
    tag: tag.toString('hex'),
    ciphertext: ciphertext.toString('hex')
  };
}

async function main() {
  console.log('DeepChuni HK Renderer · One-Time Encrypted Bootstrap Submit');
  console.log('Target:', ORIGIN + BOOTSTRAP_PATH);
  console.log('(All sensitive inputs are hidden and never stored in shell history.)\n');

  const ciToken = await promptHidden('1) Paste RENDER_CI_PUBLISH_TOKEN (from private handover file): ', true);
  const bootstrapKey = await promptHidden('2) Paste RENDER_BOOTSTRAP_KEY (from private handover file): ', true);
  const ghcrUser = (await promptHidden('3) GitHub username for GHCR read-only PAT [QiMuSiiii]: ', false)) || 'QiMuSiiii';
  const ghcrReadToken = await promptHidden('4) Paste GHCR_READ_TOKEN (read:packages PAT): ', true);
  const cfTunnelToken = await promptHidden('5) Paste CF_TUNNEL_TOKEN (Cloudflare Tunnel Token): ', true);

  if (!ciToken || !bootstrapKey || !ghcrReadToken || !cfTunnelToken) {
    throw new Error('All 4 tokens/keys are required.');
  }

  const blob = encryptBootstrapPayload({ ghcrUser, ghcrReadToken, cfTunnelToken }, bootstrapKey);
  const body = JSON.stringify(blob);
  const putRes = await fetch(`${ORIGIN}${BOOTSTRAP_PATH}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...signReq(ciToken, 'PUT', BOOTSTRAP_PATH, body) },
    body,
    signal: AbortSignal.timeout(15_000)
  });
  if (!putRes.ok) {
    throw new Error(`Upload failed: HTTP ${putRes.status} ${(await putRes.text().catch(() => '')).slice(0, 200)}`);
  }
  console.log('\n[OK] End-to-end encrypted bootstrap drop uploaded. Waiting up to 90s for HK server auto-activation & burn...');

  const deadline = Date.now() + 90_000;
  while (Date.now() < deadline) {
    await new Promise(r => setTimeout(r, 4000));
    const check = await fetch(`${ORIGIN}${BOOTSTRAP_PATH}`, {
      method: 'GET',
      headers: signReq(ciToken, 'GET', BOOTSTRAP_PATH, ''),
      signal: AbortSignal.timeout(10_000)
    }).catch(() => null);
    if (check?.status === 404) {
      console.log('[OK] HK server consumed, verified, and burned the one-time bootstrap drop! Tunnel & updater are now active.');
      return;
    }
    process.stdout.write('.');
  }
  console.log('\n[INFO] Drop is still queued (HK polls every 20s). Check Cloudflare Zero Trust Tunnel status -> HEALTHY, or re-run this script if a token had a typo.');
}

if (import.meta.url === `file://${process.argv[1]}` || (process.argv[1] && process.argv[1].endsWith('render-bootstrap-submit.mjs'))) {
  main().catch(err => {
    console.error('\n[ERROR]', err.message);
    process.exit(1);
  });
}
