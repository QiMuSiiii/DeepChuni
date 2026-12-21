#!/usr/bin/env node
/**
 * Manual / CI production fitted-constants refresher.
 * Runs the exact Worker SSOT `refreshDailyFittedConstants221` against live D1 + R2
 * (without hitting Worker 128 MB / 10 s CPU limits) and uploads
 * `statistics/fitted-constants/latest.json.gz` (+ `prev.json.gz` backup).
 *
 * Required env:
 *   CLOUDFLARE_ACCOUNT_ID
 *   CLOUDFLARE_API_TOKEN
 * Required file:
 *   deploy/cloudflare/wrangler.prod.jsonc (or --config <path>)
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { refreshDailyFittedConstants221 } from '../worker/index.js';

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const cfgIdx = args.indexOf('--config');
const configPath = path.resolve(cfgIdx >= 0 && args[cfgIdx + 1] ? args[cfgIdx + 1] : 'deploy/cloudflare/wrangler.prod.jsonc');

const accountId = String(process.env.CLOUDFLARE_ACCOUNT_ID || '').trim();
const apiToken = String(process.env.CLOUDFLARE_API_TOKEN || '').trim();
if (!accountId || !apiToken) {
  throw new Error('Missing CLOUDFLARE_ACCOUNT_ID or CLOUDFLARE_API_TOKEN');
}
if (!fs.existsSync(configPath)) {
  throw new Error(`Missing wrangler config: ${configPath}`);
}

const cfg = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const dbId = cfg?.d1_databases?.[0]?.database_id;
const bucketName = cfg?.r2_buckets?.[0]?.bucket_name;
if (!dbId || !bucketName) {
  throw new Error('wrangler config missing d1_databases[0].database_id or r2_buckets[0].bucket_name');
}

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dc-fitted-'));
const wranglerBin = process.platform === 'win32' ? 'npx.cmd' : 'npx';

async function d1Query(sql, params = []) {
  const started = Date.now();
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}/d1/database/${dbId}/query`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ sql, params }),
  });
  const body = await res.json().catch(() => null);
  const ms = Date.now() - started;
  if (!res.ok || !body?.success) {
    const msg = JSON.stringify(body?.errors || body || res.statusText).slice(0, 400);
    throw new Error(`D1 query failed (${res.status}) after ${ms}ms: ${msg}`);
  }
  const first = Array.isArray(body.result) ? body.result[0] : body.result;
  const results = Array.isArray(first?.results) ? first.results : [];
  console.log(`[D1] ${results.length} rows in ${ms}ms (${sql.trim().slice(0, 64).replace(/\s+/g, ' ')}...)`);
  return { results };
}

const DB = {
  prepare(sql) {
    let bound = [];
    return {
      bind(...params) {
        bound = params;
        return this;
      },
      async all() {
        return await d1Query(sql, bound);
      },
      async first() {
        const r = await d1Query(sql, bound);
        return r.results[0] ?? null;
      },
    };
  },
};

function r2Tmp(name) {
  return path.join(tmpDir, name.replace(/[^a-zA-Z0-9._-]+/g, '_'));
}

const SOCIAL_IMAGES = {
  async get(key) {
    const file = r2Tmp('get-' + key);
    if (fs.existsSync(file)) fs.unlinkSync(file);
    const started = Date.now();
    try {
      execFileSync(
        wranglerBin,
        ['--yes', 'wrangler', 'r2', 'object', 'get', `${bucketName}/${key}`, '--file', file, '--remote', '--config', configPath],
        { stdio: ['ignore', 'pipe', 'pipe'] }
      );
    } catch (err) {
      const stderr = String(err?.stderr || err?.message || '');
      if (/404|not found|specified key does not exist/i.test(stderr)) {
        console.log(`[R2 GET] ${key} -> miss (${Date.now() - started}ms)`);
        return null;
      }
      throw new Error(`R2 get ${key} failed: ${stderr.slice(0, 300)}`);
    }
    const buf = fs.readFileSync(file);
    console.log(`[R2 GET] ${key} -> ${buf.byteLength} bytes (${Date.now() - started}ms)`);
    return {
      size: buf.byteLength,
      async arrayBuffer() {
        return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
      },
      async text() {
        return buf.toString('utf8');
      },
    };
  },
  async put(key, value, options = {}) {
    const file = r2Tmp('put-' + key);
    const buf = value instanceof ArrayBuffer
      ? Buffer.from(new Uint8Array(value))
      : ArrayBuffer.isView(value)
        ? Buffer.from(value.buffer, value.byteOffset, value.byteLength)
        : Buffer.from(String(value));
    fs.writeFileSync(file, buf);
    const ct = options?.httpMetadata?.contentType || 'application/octet-stream';
    const started = Date.now();
    execFileSync(
      wranglerBin,
      ['--yes', 'wrangler', 'r2', 'object', 'put', `${bucketName}/${key}`, '--file', file, '--content-type', ct, '--remote', '--config', configPath],
      { stdio: ['ignore', 'pipe', 'pipe'] }
    );
    console.log(`[R2 PUT] ${key} -> ${buf.byteLength} bytes (${ct}) in ${Date.now() - started}ms`);
    return { key, size: buf.byteLength };
  },
};

try {
  const started = Date.now();
  const { table, summary } = await refreshDailyFittedConstants221({ DB, SOCIAL_IMAGES }, { dryRun });
  const sample3078 = Object.fromEntries(
    ['3078:0', '3078:1', '3078:2', '3078:3', '3078:4']
      .filter((k) => table.m?.[k])
      .map((k) => [k, { m: table.m[k], src: table.src?.[k], reg: table.regions?.[k] }])
  );
  console.log(JSON.stringify({
    dryRun,
    elapsedMs: Date.now() - started,
    date: table.date,
    count: table.count,
    lowSiteCount: table.lowSiteCount,
    summary,
    sample3078,
  }, null, 2));
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
