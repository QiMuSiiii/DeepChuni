#!/usr/bin/env node
/**
 * Build the trimmed chunirec snapshot and upload it to R2:
 *   statistics/chunirec/snapshot.json.gz
 *
 * Credentials (never printed):
 *   R2_ACCESS_KEY_ID       required for upload
 *   R2_SECRET_ACCESS_KEY   optional; if absent, uses
 *                          .work/cloudflare-private/r2-api-token.txt as
 *                          the source token and SHA-256 hashes it (same as
 *                          the existing Python R2 uploaders).
 *
 * Usage:
 *   node scripts/upload-chunirec-r2.mjs --dry-run
 *   node scripts/upload-chunirec-r2.mjs
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Auto-load local gitignored .env without overriding already-set process.env variables
const dotEnvPath = path.join(ROOT, '.env');
if (fs.existsSync(dotEnvPath)) {
  for (const rawLine of fs.readFileSync(dotEnvPath, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const k = line.slice(0, eq).trim();
    const v = line.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (k && !(k in process.env)) process.env[k] = v;
  }
}
const arg = (name, fallback = null) => {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : fallback;
};
const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const dryRun = process.argv.includes('--dry-run');
const useWrangler = process.argv.includes('--wrangler');
const accountId = String(process.env.R2_ACCOUNT_ID || '').trim();
const bucket = String(process.env.R2_BUCKET || 'deepchuni-social-images').trim();
const key = arg('--key', 'statistics/chunirec/snapshot.json.gz');
const sourcePath = path.resolve(ROOT, arg('--source', 'audit/fitted-constants-v221/02-data/raw-stats-cache/chunirec-live.json'));
const tokenPath = path.join(ROOT, '.work/cloudflare-private/r2-api-token.txt');

function loadRows() {
  if (fs.existsSync(sourcePath)) {
    const rows = readJson(sourcePath);
    if (!Array.isArray(rows)) throw new Error('chunirec source is not an array');
    return rows;
  }
  const embedded = readJson(path.join(ROOT, 'src/chunirec-snapshot.json'));
  if (!embedded?.gzip) throw new Error('chunirec source missing and embedded snapshot has no gzip');
  const payload = JSON.parse(zlib.gunzipSync(Buffer.from(embedded.gzip, 'base64')).toString('utf8'));
  if (Array.isArray(payload)) return payload;
  if (payload?.charts && typeof payload.charts === 'object') return Object.values(payload.charts);
  throw new Error('embedded chunirec snapshot shape invalid');
}

const rows = loadRows()
  .map(row => ({
    title: String(row.title || ''),
    difficulty: Number(row.difficulty),
    constant: Number(row.constant),
    players: Number(row.players) || 0,
    counts: row.counts && typeof row.counts === 'object' ? row.counts : {},
  }))
  .filter(row => row.title && Number.isInteger(row.difficulty) && row.difficulty >= 2 && row.difficulty <= 5 && Number.isFinite(row.constant));
if (rows.length < 1000) throw new Error('trimmed chunirec rows suspiciously low: ' + rows.length);
const payload = zlib.gzipSync(Buffer.from(JSON.stringify(rows)), { level: 9 });
const sha256 = crypto.createHash('sha256').update(payload).digest('hex');
const summary = { rows: rows.length, bytes: payload.byteLength, sha256, key, bucket, dryRun, mode: useWrangler ? 'wrangler' : 's3' };
console.log(JSON.stringify(summary, null, 2));
if (dryRun) {
  if (useWrangler) console.log(`npx wrangler r2 object put ${bucket}/${key} --file=<tmp>/snapshot.json.gz --remote --content-type=application/gzip`);
  process.exit(0);
}

if (useWrangler) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'chunirec221-'));
  const tmpFile = path.join(tmpDir, 'snapshot.json.gz');
  fs.writeFileSync(tmpFile, payload);
  const args = ['wrangler', 'r2', 'object', 'put', `${bucket}/${key}`, `--file=${tmpFile}`, '--remote', '--content-type=application/gzip'];
  const result = spawnSync(process.platform === 'win32' ? 'npx.cmd' : 'npx', args, {
    cwd: ROOT,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  fs.rmSync(tmpDir, { recursive: true, force: true });
  if (result.error) throw new Error('wrangler spawn failed: ' + result.error.message);
  if (result.status !== 0) throw new Error('wrangler r2 object put failed with status ' + result.status);
  console.log(JSON.stringify({ ok: true, ...summary, uploaded: true }, null, 2));
  process.exit(0);
}

const accessKey = String(process.env.R2_ACCESS_KEY_ID || '').trim();
if (!accountId || !accessKey) {
  throw new Error('R2_ACCOUNT_ID and R2_ACCESS_KEY_ID are required for upload (set via env or local .env; use --dry-run to only build the gzip)');
}
const secretValue = String(process.env.R2_SECRET_ACCESS_KEY || '').trim();
const secretKey = secretValue || crypto.createHash('sha256').update(fs.readFileSync(tokenPath, 'utf8').trim()).digest('hex');
const host = `${accountId}.r2.cloudflarestorage.com`;
const region = 'auto';
const service = 's3';
const now = new Date();
const amzDate = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
const dateStamp = amzDate.slice(0, 8);
const payloadHash = crypto.createHash('sha256').update(payload).digest('hex');
const canonicalUri = '/' + [bucket, ...key.split('/')].map(part => encodeURIComponent(part).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase())).join('/');
const contentType = 'application/gzip';
const headers = {
  host,
  'content-type': contentType,
  'x-amz-content-sha256': payloadHash,
  'x-amz-date': amzDate,
};
const sorted = Object.keys(headers).sort();
const canonicalHeaders = sorted.map(name => `${name}:${headers[name]}\n`).join('');
const signedHeaders = sorted.join(';');
const canonicalRequest = ['PUT', canonicalUri, '', canonicalHeaders, signedHeaders, payloadHash].join('\n');
const scope = `${dateStamp}/${region}/${service}/aws4_request`;
const stringToSign = ['AWS4-HMAC-SHA256', amzDate, scope, crypto.createHash('sha256').update(canonicalRequest).digest('hex')].join('\n');
const hmac = (keyBytes, text) => crypto.createHmac('sha256', keyBytes).update(text).digest();
const signingKey = hmac(hmac(hmac(hmac(Buffer.from('AWS4' + secretKey), dateStamp), region), service), 'aws4_request');
const signature = crypto.createHmac('sha256', signingKey).update(stringToSign).digest('hex');
const authorization = `AWS4-HMAC-SHA256 Credential=${accessKey}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;
const response = await fetch(`https://${host}${canonicalUri}`, {
  method: 'PUT',
  headers: {
    'content-type': contentType,
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate,
    Authorization: authorization,
  },
  body: payload,
});
if (!response.ok) throw new Error(`R2 upload failed: HTTP ${response.status} ${await response.text().catch(() => '')}`.slice(0, 300));
console.log(JSON.stringify({ ok: true, ...summary, uploaded: true }, null, 2));
