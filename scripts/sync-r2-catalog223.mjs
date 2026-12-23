#!/usr/bin/env node
// DeepChuni v223 · Sync music catalog, constants, intel, aliases, trophies & chart indexes to Cloudflare R2.
// Uses direct S3 SigV4 upload (same credentials as upload-chunirec-r2.mjs, loaded from local gitignored .env).
// Usage:
//   node scripts/sync-r2-catalog223.mjs                      (upload all 16 music data files + manifest.json)
//   node scripts/sync-r2-catalog223.mjs --only catalog-24000,history-snapshots
//   node scripts/sync-r2-catalog223.mjs --dry-run
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { gzipSync } from 'node:zlib';

const ROOT = path.resolve(import.meta.dirname, '..');
const STAGE_DIR = path.join(ROOT, '.work', 'r2-catalog-stage');
const WRANGLER_CFG = path.join(ROOT, 'deploy', 'cloudflare', 'wrangler.prod.jsonc');

// Auto-load local gitignored .env without overriding already-set env vars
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

const DATASETS = [
  { id: 'catalog-24000', src: 'src/catalog-24000.json', label: '主曲库快照 (CN/JP/WE)' },
  { id: 'deleted-songs-jp', src: 'src/deleted-songs-jp.json', label: '日服/国服删除曲库' },
  { id: 'region-availability164', src: 'src/region-availability164.json', label: '国服/国际服/日服曲库划分' },
  { id: 'history-snapshots', src: 'src/history-snapshots.json', label: '全 22 代历史定数快照' },
  { id: 'aliases', src: 'src/aliases.json', label: '乐曲别名表' },
  { id: 'pinyin', src: 'src/pinyin.json', label: '乐曲拼音检索索引' },
  { id: 'song-intel158', src: 'src/song-intel158.json', label: '乐曲百科与详细情报' },
  { id: 'sdvxin-charts151', src: 'src/sdvxin-charts151.json', label: 'sdvx.in 谱面索引' },
  { id: 'chartle-slices151', src: 'src/chartle-slices151.json', label: '看谱猜歌切片索引' },
  { id: 'chartle-crops151', src: 'src/chartle-crops151.json', label: '看谱猜歌裁剪坐标' },
  { id: 'trophy-guide158', src: 'src/trophy-guide158.json', label: '称号图鉴与关联曲目' },
  { id: 'trophy-catalog109', src: 'src/trophy-catalog109.json', label: '称号基础目录' },
  { id: 'profile-trophies', src: 'src/profile-trophies.json', label: '版本牌子条件表' },
  { id: 'courses', src: 'src/courses.json', label: '段位课程表' },
  { id: 'maps', src: 'src/maps.json', label: '地图解锁数据' },
  { id: 'jacket-index', src: 'src/jacket-index.json', label: '曲绘远程索引表' },
  { id: 'penguin-wardrobe244', src: 'src/penguin-wardrobe244.json', label: '企鹅换装部位目录 (823件)' }
];

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const onlyIdx = args.indexOf('--only');
const onlySet = onlyIdx >= 0 && args[onlyIdx + 1]
  ? new Set(args[onlyIdx + 1].split(',').map(s => s.trim()).filter(Boolean))
  : null;

const prodCfg = fs.existsSync(WRANGLER_CFG) ? JSON.parse(await fsp.readFile(WRANGLER_CFG, 'utf8')) : {};
const accountId = String(process.env.R2_ACCOUNT_ID || prodCfg.account_id || '').trim();
const bucket = String(process.env.R2_BUCKET || prodCfg.r2_buckets?.find(b => b.binding === 'SOCIAL_IMAGES')?.bucket_name || '').trim();

await fsp.mkdir(STAGE_DIR, { recursive: true });
const manifestFiles = {};
const toUpload = [];
let totalRaw = 0, totalGz = 0;

for (const ds of DATASETS) {
  const fullPath = path.join(ROOT, ds.src);
  const raw = await fsp.readFile(fullPath);
  JSON.parse(raw.toString('utf8'));
  const sha256 = crypto.createHash('sha256').update(raw).digest('hex').slice(0, 16);
  const gz = gzipSync(raw, { level: 9 });
  const key = `catalog-data/${ds.id}.json.gz`;
  await fsp.writeFile(path.join(STAGE_DIR, `${ds.id}.json.gz`), gz);
  manifestFiles[ds.id] = { key, sha256, rawBytes: raw.byteLength, gzBytes: gz.byteLength, label: ds.label };
  totalRaw += raw.byteLength;
  totalGz += gz.byteLength;
  if (!onlySet || onlySet.has(ds.id)) {
    toUpload.push({ id: ds.id, key, payload: gz, contentType: 'application/gzip' });
  }
}

console.log(`Prepared ${DATASETS.length} datasets, raw=${(totalRaw / 1048576).toFixed(2)} MB, gzip=${(totalGz / 1048576).toFixed(2)} MB`);

if (dryRun) {
  console.log('[DRY RUN] Would upload', toUpload.length + 1, 'objects to R2 bucket', bucket);
  process.exit(0);
}

const accessKey = String(process.env.R2_ACCESS_KEY_ID || '').trim();
const tokenPath = path.join(ROOT, '.work', 'cloudflare-private', 'r2-api-token.txt');
const secretValue = String(process.env.R2_SECRET_ACCESS_KEY || '').trim();
const secretKey = secretValue || (fs.existsSync(tokenPath) ? crypto.createHash('sha256').update(fs.readFileSync(tokenPath, 'utf8').trim()).digest('hex') : '');
if (!accountId || !bucket || !accessKey || !secretKey) {
  throw new Error('Missing R2 credentials (R2_ACCOUNT_ID, R2_BUCKET, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY)');
}

const host = `${accountId}.r2.cloudflarestorage.com`;
const hmac = (keyBytes, text) => crypto.createHmac('sha256', keyBytes).update(text).digest();

async function requestR2(method, key, payload = '', contentType = '') {
  const now = new Date();
  const amzDate = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const dateStamp = amzDate.slice(0, 8);
  const payloadHash = crypto.createHash('sha256').update(payload).digest('hex');
  const canonicalUri = '/' + [bucket, ...key.split('/')].map(p => encodeURIComponent(p).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase())).join('/');
  const headers = { host, ...(contentType ? { 'content-type': contentType } : {}), 'x-amz-content-sha256': payloadHash, 'x-amz-date': amzDate };
  const sorted = Object.keys(headers).sort();
  const canonicalHeaders = sorted.map(n => `${n}:${headers[n]}\n`).join('');
  const signedHeaders = sorted.join(';');
  const canonicalRequest = [method, canonicalUri, '', canonicalHeaders, signedHeaders, payloadHash].join('\n');
  const scope = `${dateStamp}/auto/s3/aws4_request`;
  const stringToSign = ['AWS4-HMAC-SHA256', amzDate, scope, crypto.createHash('sha256').update(canonicalRequest).digest('hex')].join('\n');
  const signingKey = hmac(hmac(hmac(hmac(Buffer.from('AWS4' + secretKey), dateStamp), 'auto'), 's3'), 'aws4_request');
  const signature = crypto.createHmac('sha256', signingKey).update(stringToSign).digest('hex');
  const res = await fetch(`https://${host}${canonicalUri}`, {
    method,
    headers: { ...(contentType ? { 'content-type': contentType } : {}), 'x-amz-content-sha256': payloadHash, 'x-amz-date': amzDate, Authorization: `AWS4-HMAC-SHA256 Credential=${accessKey}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}` },
    ...(method === 'PUT' ? { body: payload } : {})
  });
  if (!res.ok) throw new Error(`R2 ${method} ${key} failed: HTTP ${res.status} ${(await res.text().catch(() => '')).slice(0, 200)}`);
  return res;
}
const putR2 = (key, payload, contentType) => requestR2('PUT', key, payload, contentType);

// --only leaves the other objects as they are, so the manifest must keep describing what is live, not the local files.
if (onlySet) {
  const live = await (await requestR2('GET', 'catalog-data/manifest.json')).json();
  if (!live?.files) throw new Error('The live manifest has no file list; run a full sync instead of --only');
  for (const { id } of DATASETS) {
    if (onlySet.has(id)) continue;
    if (live.files[id]) manifestFiles[id] = live.files[id];
    else delete manifestFiles[id];
  }
}
const revision = crypto.createHash('sha256')
  .update(Object.entries(manifestFiles).map(([k, v]) => `${k}:${v.sha256}`).join('|'))
  .digest('hex')
  .slice(0, 16);
const manifestBuf = Buffer.from(JSON.stringify({
  schema: 1,
  revision,
  updatedAt: new Date().toISOString(),
  note: 'DeepChuni R2-first music catalog bundle. Update any .json.gz + manifest.json to hot-reload live site & QQ bot without D1 edits.',
  files: manifestFiles
}, null, 2) + '\n', 'utf8');
await fsp.writeFile(path.join(STAGE_DIR, 'manifest.json'), manifestBuf);

// Upload datasets concurrently in batches of 4, then manifest.json last (atomic publish!)
for (let i = 0; i < toUpload.length; i += 4) {
  const batch = toUpload.slice(i, i + 4);
  await Promise.all(batch.map(async item => {
    await putR2(item.key, item.payload, item.contentType);
    console.log(`  ✓ ${item.key} (${(item.payload.byteLength / 1024).toFixed(1)} KB)`);
  }));
}
await putR2('catalog-data/manifest.json', manifestBuf, 'application/json; charset=utf-8');
console.log(`  ✓ catalog-data/manifest.json (${manifestBuf.byteLength} B)`);
console.log(`DONE! Synced ${toUpload.length} dataset(s) + manifest.json (rev=${revision}) to R2.`);
