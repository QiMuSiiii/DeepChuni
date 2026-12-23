import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import worker from '../worker/index.js';
import { localDB } from '../scripts/local-db.mjs';
import { stubUpstreamArt } from './upstream-art.mjs';

stubUpstreamArt();

const DB = localDB(':memory:');
const r2Store = new Map();
const mockR2 = {
  async get(key) {
    const item = r2Store.get(key);
    if (!item) return null;
    return {
      httpMetadata: item.httpMetadata,
      arrayBuffer: async () => item.bytes.buffer.slice(item.bytes.byteOffset, item.bytes.byteOffset + item.bytes.byteLength)
    };
  },
  async put(key, val, opts = {}) {
    const bytes = val instanceof Uint8Array ? val : new Uint8Array(val);
    r2Store.set(key, { bytes, httpMetadata: opts.httpMetadata || {} });
  }
};

const env = {
  DB,
  SOCIAL_IMAGES: mockR2,
  DATA_KEY: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
  PASSWORD_PEPPER: 'test-pepper-v198',
  PUBLIC_ORIGIN: 'https://deepchuni.xyz',
  ADMIN_TOKEN: 'v198-admin-tok-test'
};
const pendingWaitUntil = [];
const ctx = {
  waitUntil(p) {
    pendingWaitUntil.push(Promise.resolve(p).catch(() => {}));
  }
};

// ============================================================================
// 1. Build Metadata, Split Theme CSS, Lazy ESM Chunks & 103 Early Hints
// ============================================================================
const buildInfo = await (await worker.fetch(new Request('https://deepchuni.xyz/api/build'), env, ctx)).json();
assert.ok(Object.keys(buildInfo.themeCssRevs || {}).length >= 14, 'Expected 14 split stylesheets');
assert.ok(Object.keys(buildInfo.chunkJsRevs || {}).length >= 8, 'Expected 8 lazy ESM JS chunks');

{
  const cssRes = await worker.fetch(new Request(`https://deepchuni.xyz/app.css?v=${buildInfo.cssRevision}`), env, ctx);
  const cssBuf = Buffer.from(await cssRes.arrayBuffer());
  const cssGz = gzipSync(cssBuf).length;
  console.log('SIZE css gzip KB', (cssGz / 1024).toFixed(1));
  // Ceilings against sudden growth (an inlined image, a duplicated bundle), about 10% above the v303 size; raise them on purpose when the site grows.
  assert.ok(cssGz < 285 * 1024, `Core app.css gzip should stay below 285KB, got ${(cssGz / 1024).toFixed(1)}KB`);

  const jsRes = await worker.fetch(new Request(`https://deepchuni.xyz/app.js?v=${buildInfo.appRevision}`), env, ctx);
  const jsBuf = Buffer.from(await jsRes.arrayBuffer());
  console.log('SIZE js KB', (jsBuf.length / 1024).toFixed(1));
  assert.ok(jsBuf.length < 2200 * 1024, `Core app.js raw should stay below 2200KB, got ${(jsBuf.length / 1024).toFixed(1)}KB`);

  const homeDefault = await worker.fetch(new Request('https://deepchuni.xyz/'), env, ctx);
  const linkDefault = homeDefault.headers.get('Link') || '';
  assert.match(linkDefault, /<\/app\.css\?v=[^>]+>; rel=preload; as=style/);
  assert.match(linkDefault, /<\/app\.js\?v=[^>]+>; rel=preload; as=script/);
  const htmlDefault = await homeDefault.text();
  assert.ok(!htmlDefault.includes('id="artThemeCss198"'), 'Default X-VERSE-X does not inject extra theme CSS');

  const homeStar = await worker.fetch(
    new Request('https://deepchuni.xyz/', {
      headers: { Cookie: 'chuni_art_theme=star' }
    }),
    env,
    ctx
  );
  const linkStar = homeStar.headers.get('Link') || '';
  assert.match(linkStar, /<\/theme-css\/star\.css\?v=[^>]+>; rel=preload; as=style/);
  const htmlStar = await homeStar.text();
  assert.match(htmlStar, /id="artThemeCss198" href="\/theme-css\/star\.css\?v=/);

  const homeClean = await worker.fetch(
    new Request('https://deepchuni.xyz/', {
      headers: { Cookie: 'chuni_ui_style=clean; chuni_clean_scheme=dark' }
    }),
    env,
    ctx
  );
  const linkClean = homeClean.headers.get('Link') || '';
  assert.match(linkClean, /<\/theme-css\/clean\.css\?v=[^>]+>; rel=preload; as=style/);
  const htmlClean = await homeClean.text();
  assert.match(htmlClean, /id="cleanUiCss198" href="\/theme-css\/clean\.css\?v=/);

  const starCss = await worker.fetch(new Request(`https://deepchuni.xyz/theme-css/star.css?v=${buildInfo.themeCssRevs.star}`), env, ctx);
  assert.equal(starCss.status, 200);
  assert.match(starCss.headers.get('Cache-Control') || '', /immutable/);
  assert.ok((await starCss.text()).length > 10000);

  const insightsChunk = await worker.fetch(new Request(`https://deepchuni.xyz/chunks/insights198.js?v=${buildInfo.chunkJsRevs.insights198}`), env, ctx);
  assert.equal(insightsChunk.status, 200);
  assert.match(insightsChunk.headers.get('Content-Type') || '', /javascript/);

  const badCss = await worker.fetch(new Request('https://deepchuni.xyz/theme-css/doesnotexist.css'), env, ctx);
  assert.equal(badCss.status, 404);
  const badChunk = await worker.fetch(new Request('https://deepchuni.xyz/chunks/doesnotexist.js'), env, ctx);
  assert.equal(badChunk.status, 404);

  const swText = await (await worker.fetch(new Request('https://deepchuni.xyz/sw.js'), env, ctx)).text();
  assert.match(swText, /\/theme-css\//);
  assert.match(swText, /\/chunks\//);
}

// ============================================================================
// 2. sdvx.in R2 Lazy Write-Through + Circuit Breaker Unit Test
// ============================================================================
{
  const origFetch = globalThis.fetch;
  let fetchCount = 0;
  let mode = 'ok';
  // > 64 bytes fake WebP header so R2 write-through threshold (>64 bytes) passes
  const fakeWebp = new Uint8Array(128);
  fakeWebp.set([0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50]);
  globalThis.fetch = async (url, init) => {
    const s = String(url);
    if (s.includes('sdvx.in/chunithm/')) {
      fetchCount++;
      if (mode === 'ok') return new Response(fakeWebp, { status: 200, headers: { 'Content-Type': 'image/webp' } });
      return new Response('upstream error', { status: 502 });
    }
    return origFetch(url, init);
  };
  try {
    // 1st hit: origin fetch + R2 write-through
    const r1 = await worker.fetch(new Request('https://deepchuni.xyz/api/chart-layer/01/bg/01001bg.webp'), env, ctx);
    assert.equal(r1.status, 200);
    assert.equal(r1.headers.get('X-Chart-Source'), 'upstream');
    assert.equal(fetchCount, 1);
    await Promise.all(pendingWaitUntil.splice(0));
    assert.ok(r2Store.has('sdvxin-layers/01/bg/01001bg.webp'), 'Layer persisted in R2');

    // 2nd hit: served directly from R2 with ZERO upstream fetch!
    const r2 = await worker.fetch(new Request('https://deepchuni.xyz/api/chart-layer/01/bg/01001bg.webp'), env, ctx);
    assert.equal(r2.status, 200);
    assert.equal(r2.headers.get('X-Chart-Source'), 'r2');
    assert.equal(fetchCount, 1);

    // 4 consecutive upstream failures on uncached files -> trips circuit breaker
    mode = 'fail';
    for (let i = 1; i <= 4; i++) {
      const rf = await worker.fetch(new Request(`https://deepchuni.xyz/api/chart-layer/02/bg/0200${i}bg.webp`), env, ctx);
      assert.equal(rf.status, 502);
    }
    assert.equal(fetchCount, 5);
    // 5th call fast-fails immediately with 503 without touching upstream fetch!
    const rOpen = await worker.fetch(new Request('https://deepchuni.xyz/api/chart-layer/02/bg/02009bg.webp'), env, ctx);
    assert.equal(rOpen.status, 503);
    assert.equal(fetchCount, 5, 'Circuit breaker prevented upstream fetch');
  } finally {
    globalThis.fetch = origFetch;
    if (globalThis.__sdvxBreaker198) {
      globalThis.__sdvxBreaker198.fails = 0;
      globalThis.__sdvxBreaker198.openUntil = 0;
    }
  }
}
console.log('PASS asset-delivery-breaker: size ceilings, split theme CSS and chunks, chart image write-through and circuit breaker.');
