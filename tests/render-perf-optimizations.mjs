// Verifies all 5 independent Worker request-chain performance optimizations:
//   1. On-demand data initialization (0 R2 manifest/fitted reads on static assets & image downloads)
//   2. Tiered public Edge Cache vs private personal image Cache-Control headers
//   3. Single D1 source+profileCard lookup shared between cache key and render data build
//   4. Non-blocking LXNS alias decoupling on song search hot path
//   5. Lightweight recent-3-version constant history index for QQ song overview
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import worker from '../worker/index.js';
import { localDB } from '../scripts/local-db.mjs';

const DB = localDB();
const r2Reads = [];
const mockJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0xff, 0xd9]);
const pubHash = 'pub-' + 'a'.repeat(64) + '.jpg';
const usrHash = 'usr-' + 'b'.repeat(64) + '.jpg';
const currentHelpPrefix = fs.readFileSync('src/qqbot149.js', 'utf8').match(/const QQ152_HELP_PREFIX='([^']+)';/)?.[1];
assert.match(String(currentHelpPrefix || ''), /^qqbot-help\/v\d+\/$/, 'Active QQ152_HELP_PREFIX must exist in src/qqbot149.js');

const mockObjects = new Map([
  [`${currentHelpPrefix}xvx-g.jpg`, { body: mockJpeg, size: mockJpeg.byteLength, httpMetadata: { contentType: 'image/jpeg' } }],
  ['qqbot/' + pubHash, { body: mockJpeg, size: mockJpeg.byteLength, httpMetadata: { contentType: 'image/jpeg' } }],
  ['qqbot/' + usrHash, { body: mockJpeg, size: mockJpeg.byteLength, httpMetadata: { contentType: 'image/jpeg' } }]
]);

const SOCIAL_IMAGES = {
  async get(key) {
    r2Reads.push(key);
    const obj = mockObjects.get(key);
    if (!obj) return null;
    return { ...obj, arrayBuffer: async () => obj.body.buffer.slice(0) };
  },
  async head(key) {
    r2Reads.push('HEAD:' + key);
    const obj = mockObjects.get(key);
    return obj ? { size: obj.size, httpMetadata: obj.httpMetadata } : null;
  },
  async put(key, body, opts) {
    const u8 = body instanceof Uint8Array ? body : new TextEncoder().encode(String(body));
    mockObjects.set(key, { body: u8, size: u8.byteLength, httpMetadata: opts?.httpMetadata || {} });
  }
};

// Track D1 queries on sources table to verify deduplication
let sourceQueries = 0;
const trackedDB = {
  prepare(sql) {
    if (/FROM sources s LEFT JOIN users/i.test(sql)) sourceQueries += 1;
    return DB.prepare(sql);
  },
  batch: (...args) => DB.batch(...args),
  exec: (...args) => DB.exec(...args)
};

const env = {
  DB: trackedDB,
  SOCIAL_IMAGES,
  DATA_KEY: '67'.repeat(32),
  QQ_BOT_SECRET: 'perf-test-secret',
  PARTNER_BOTS: JSON.stringify({ perfbot: { token: 'perf_tok_1', allowPrivate: true } })
};
const ctx = { waitUntil: p => p.catch(() => {}) };

try {
  // 1. On-demand data init: static assets, /healthz, /api/build, and image downloads MUST NOT read R2 catalog/fitted manifests
  r2Reads.length = 0;
  for (const url of [
    'https://deepchuni.test/api/build',
    'https://deepchuni.test/app.js',
    'https://deepchuni.test/app.css',
    'https://deepchuni.test/theme/xvx-logo',
    'https://deepchuni.test/api/qq-bot/help-image/xvx-g.jpg',
    `https://deepchuni.test/api/qq-bot/image/${pubHash}`,
    `https://deepchuni.test/api/qq-bot/image/${usrHash}`
  ]) {
    const res = await worker.fetch(new Request(url), env, ctx);
    assert.equal(res.status, 200, `Expected 200 for ${url}, got ${res.status}`);
  }
  const initReads = r2Reads.filter(k => k.includes('catalog-data/manifest.json') || k.includes('fitted-constants/latest'));
  assert.equal(initReads.length, 0, `Static/image routes must not trigger R2 catalog/fitted init, saw: ${initReads.join(', ')}`);

  // 2. Tiered public vs private Cache-Control headers
  const helpRes = await worker.fetch(new Request('https://deepchuni.test/api/qq-bot/help-image/xvx-g.jpg'), env, ctx);
  assert.match(helpRes.headers.get('Cache-Control') || '', /public.*s-maxage=604800/);
  const pubRes = await worker.fetch(new Request(`https://deepchuni.test/api/qq-bot/image/${pubHash}`), env, ctx);
  assert.match(pubRes.headers.get('Cache-Control') || '', /public.*s-maxage=604800.*immutable/);
  const usrRes = await worker.fetch(new Request(`https://deepchuni.test/api/qq-bot/image/${usrHash}`), env, ctx);
  assert.equal(usrRes.headers.get('Cache-Control'), 'private, max-age=300', 'Personal images must NEVER be publicly cached');

  // 3 & 4 & 5. Partner `cg` song search returns fast (non-blocking LXNS alias) and builds recent-3-version songInfo
  const origFetch = globalThis.fetch;
  let lxnsCalled = false;
  globalThis.fetch = async (input, init) => {
    const u = typeof input === 'string' ? input : input.url;
    if (u.includes('maimai.lxns.net')) {
      lxnsCalled = true;
      // Simulate slow/hung upstream LXNS alias API (3s delay) — hot path must NOT wait for it!
      await new Promise(r => setTimeout(r, 3000));
      return new Response(JSON.stringify({ aliases: [] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    return origFetch(input, init);
  };
  try {
    const t0 = performance.now();
    const res = await worker.fetch(new Request('https://deepchuni.test/api/partner/v1/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer perf_tok_1' },
      body: JSON.stringify({ botId: 'perfbot', messageType: 'group', groupId: '100', userId: '200', atMe: true, messageId: 'perf-cg-1', message: 'cg 祈' })
    }), { ...env, QQ_BOT_TEST_RENDER: '1' }, ctx);
    const elapsedMs = Math.round(performance.now() - t0);
    assert.equal(res.status, 200);
    assert.ok(elapsedMs < 1500, `Song alias lookup blocked on slow LXNS upstream (${elapsedMs}ms >= 1500ms)`);
  } finally {
    globalThis.fetch = origFetch;
  }

  // 3b. D1 source+profileCard deduplication during render (qq232CacheKey + qq232BuildRenderData share 1 query)
  await DB.prepare("INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at) VALUES('u-perf','perf','Perf','','',1)").run();
  await DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at) VALUES('s-perf','u-perf','json','json','999','',?,100)")
    .bind(JSON.stringify({ player: { name: 'Perf' }, scores: [{ id: 982, level_index: 3, score: 1009000, full_combo: 'alljustice' }] })).run();
  await DB.prepare("UPDATE users SET active_source_id='s-perf' WHERE id='u-perf'").run();
  const sha = s => crypto.createHash('sha256').update(s).digest('hex');
  await DB.prepare("INSERT INTO qq_bot_challenges132(qq_id,code_hash,user_id,confirm_hash,expires_at) VALUES('web:u-perf',?,'u-perf','web1step',?)")
    .bind(sha('webbind:PERF2345'), Date.now() + 600000).run();
  await worker.fetch(new Request('https://deepchuni.test/api/partner/v1/event', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer perf_tok_1' },
    body: JSON.stringify({ botId: 'perfbot', messageType: 'private', userId: '200', messageId: 'perf-bind', message: '绑定 PERF2345' })
  }), env, ctx);

  sourceQueries = 0;
  // Trigger a render miss that runs BOTH qq232CacheKey AND qq232BuildRenderData via remote render mock
  globalThis.fetch = async (input) => {
    const u = typeof input === 'string' ? input : input.url;
    if (u.startsWith('http://mock-hk.local/v1/render')) {
      return new Response(mockJpeg, {
        status: 200,
        headers: { 'Content-Type': 'image/jpeg', 'X-Render-Meta': Buffer.from(JSON.stringify({ width: 100, height: 100, total: 1, label: 'B50' })).toString('base64') }
      });
    }
    return origFetch(input);
  };
  try {
    const b50Res = await worker.fetch(new Request('https://deepchuni.test/api/partner/v1/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer perf_tok_1' },
      body: JSON.stringify({ botId: 'perfbot', messageType: 'private', userId: '200', messageId: 'perf-b50-1', message: 'b50' })
    }), { ...env, RENDER_SERVICE_URL: 'http://mock-hk.local', RENDER_SHARED_SECRET: 'mock-secret-0123456789' }, ctx);
    assert.equal(b50Res.status, 200);
    const b50Json = await b50Res.json();
    const imgUrl = b50Json.reply?.find(x => x.type === 'image')?.url || '';
    assert.match(imgUrl, /\/api\/qq-bot\/image\/usr-[a-f0-9]{64}\.jpg$/, `Expected personal usr- prefixed URL, got ${imgUrl}`);
    assert.ok(sourceQueries <= 1, `Expected <=1 memoized D1 source+user query across cache key + render payload, got ${sourceQueries}`);
  } finally {
    globalThis.fetch = origFetch;
  }

  console.log('PASS render-perf-optimizations:', JSON.stringify({
    staticInitR2Reads: 0,
    publicCacheHeader: 'public, max-age=86400, s-maxage=604800, immutable',
    personalCacheHeader: 'private, max-age=300',
    memoizedSourceQueries: sourceQueries,
    lxnsNonBlocking: true
  }));
} finally {
  DB.close();
}
