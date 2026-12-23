import assert from 'node:assert/strict';
import worker from '../worker/index.js';
import { localDB } from '../scripts/local-db.mjs';

const DB = localDB(':memory:');
const env = {
  DB,
  DATA_KEY: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
  PASSWORD_PEPPER: 'test-pepper-v197',
  PUBLIC_ORIGIN: 'https://deepchuni.xyz',
  ADMIN_TOKEN: 'v197-admin-tok-test'
};
const ctx = { waitUntil(p) { Promise.resolve(p).catch(() => {}); } };

// 1. PWA Manifest & Static-Only Service Worker
{
  const mRes = await worker.fetch(new Request('https://deepchuni.xyz/manifest.webmanifest'), env, ctx);
  assert.equal(mRes.status, 200);
  assert.match(mRes.headers.get('Content-Type') || '', /manifest\+json/);
  const manifest = await mRes.json();
  assert.equal(manifest.short_name, 'DeepChuni');
  assert.equal(manifest.display, 'standalone');
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 2);

  const swRes = await worker.fetch(new Request('https://deepchuni.xyz/sw.js'), env, ctx);
  assert.equal(swRes.status, 200);
  assert.match(swText, /headers\.has\('If-None-Match'\)\)return;/, 'the service worker must not answer conditional requests from its cache');
  assert.match(swRes.headers.get('Content-Type') || '', /javascript/);
  const swText = await swRes.text();
  assert.match(swText, /if\(!isStatic\)return;/, 'SW strictly caches allowlisted static assets only (never HTML navigations)');
  assert.match(swText, /\/api\//, 'SW must exclude /api/ endpoints');
  assert.match(swText, /\/_jackets\//, 'SW caches static jackets');
}

// 2. Dynamic OG Meta Tags for / and ?room=CODE (Public vs Private leak protection)
{
  const exp = Date.now() + 3600_000;
  await DB.prepare(
    'INSERT INTO qq_bot_contexts149(qq_id,spec,page,total_pages,expires_at) VALUES(?,?,1,1,?)'
  ).bind('mproom189:PUB197', JSON.stringify({
    name: '华南中二房',
    isPublic: true,
    mode: 'chartle_race',
    rounds: 8,
    maxPlayers: 12,
    players: [{ id: 'p1', name: 'A' }, { id: 'p2', name: 'B' }]
  }), exp).run();
  await DB.prepare(
    'INSERT INTO qq_bot_contexts149(qq_id,spec,page,total_pages,expires_at) VALUES(?,?,1,1,?)'
  ).bind('mproom189:PRV197', JSON.stringify({
    name: 'SECRET_PRIVATE_ROOM_NAME',
    isPublic: false,
    mode: 'chartle_race',
    rounds: 5,
    maxPlayers: 8,
    players: [{ id: 'p1', name: 'SecretPlayer' }]
  }), exp).run();

  const homeHtml = await (await worker.fetch(new Request('https://deepchuni.xyz/'), env, ctx)).text();
  assert.match(homeHtml, /rel="manifest" href="\/manifest\.webmanifest"/, 'HTML links manifest');
  assert.match(homeHtml, /og:title/, 'HTML includes default OG tags');
  assert.match(homeHtml, /非官方/, 'Footer includes SEGA copyright notice');

  const pubHtml = await (await worker.fetch(new Request('https://deepchuni.xyz/?room=PUB197'), env, ctx)).text();
  assert.match(pubHtml, /华南中二房/, 'Public room injects room name into OG meta');
  assert.match(pubHtml, /PUB197/, 'Public room includes code in OG meta');
  assert.match(pubHtml, /2\/12 人/, 'Public room shows player count');

  const prvHtml = await (await worker.fetch(new Request('https://deepchuni.xyz/?room=PRV197'), env, ctx)).text();
  assert.ok(!prvHtml.includes('SECRET_PRIVATE_ROOM_NAME'), 'Private room MUST NEVER leak name into OG');
  assert.ok(!prvHtml.includes('SecretPlayer'), 'Private room MUST NEVER leak players into OG');
  assert.match(prvHtml, /邀请你加入 DeepChuni 联机猜歌房间/, 'Private room outputs safe generic invite OG');
}

// 3. (removed: the workers.dev 12.10 preview flag data-cn-preview197 no longer exists in src/)

// 4. Public Read-Only B50 Preview API (Zero D1 writes to users/sources/samples)
const origFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  const s = String(url);
  if (s.includes('diving-fish.com/api/chunithmprober/query/player')) {
    const reqBody = JSON.parse(String(init?.body || '{}'));
    if (reqBody.username === 'private_fish_user') {
      return new Response(JSON.stringify({ message: '已设置隐私' }), { status: 403, headers: { 'Content-Type': 'application/json' } });
    }
    if (reqBody.username === 'missing_fish_user') {
      return new Response(JSON.stringify({ message: 'user not found' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    }
    if (reqBody.username === 'demo_fish_197') {
      return new Response(JSON.stringify({
        username: 'demo_fish_197',
        nickname: 'PreviewPenguin197',
        rating: 16.42,
        records: {
          b30: [
            { mid: 76, title: 'luna blu', level_index: 3, score: 1009120, fc: 'alljustice' },
            { mid: 2339, title: 'Daphnis', level_index: 3, score: 1007850, fc: 'fullcombo' }
          ],
          r10: []
        }
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
  }
  return origFetch(url, init);
};

try {
  const postHdr = { 'Content-Type': 'application/json', 'Origin': 'https://deepchuni.xyz' };
  const privRes = await worker.fetch(new Request('https://deepchuni.xyz/api/public/preview-b50', {
    method: 'POST',
    headers: postHdr,
    body: JSON.stringify({ provider: 'fish', query: 'private_fish_user' })
  }), env, ctx);
  assert.equal(privRes.status, 403);
  assert.match((await privRes.json()).error, /隐私保护/);

  const missRes = await worker.fetch(new Request('https://deepchuni.xyz/api/public/preview-b50', {
    method: 'POST',
    headers: postHdr,
    body: JSON.stringify({ provider: 'fish', query: 'missing_fish_user' })
  }), env, ctx);
  assert.equal(missRes.status, 404);

  const okRes1 = await worker.fetch(new Request('https://deepchuni.xyz/api/public/preview-b50', {
    method: 'POST',
    headers: postHdr,
    body: JSON.stringify({ provider: 'fish', query: 'demo_fish_197' })
  }), env, ctx);
  assert.equal(okRes1.status, 200);
  const previewData = await okRes1.json();
  assert.equal(previewData.previewOnly, true);
  assert.equal(previewData.partial, true);
  assert.equal(previewData.cached, false);
  assert.equal(previewData.player.name, 'PreviewPenguin197');
  assert.ok(previewData.scores.length >= 2, 'Normalized preview scores returned');

  // Second request hits 60s in-memory cache
  const okRes2 = await worker.fetch(new Request('https://deepchuni.xyz/api/public/preview-b50', {
    method: 'POST',
    headers: postHdr,
    body: JSON.stringify({ provider: 'fish', query: 'demo_fish_197' })
  }), env, ctx);
  assert.equal((await okRes2.json()).cached, true, 'Second preview call hits memory cache');

  // Verify ZERO rows written into users, sources, or samples
  const uCnt = (await DB.prepare('SELECT COUNT(*) AS n FROM users').first()).n;
  const sCnt = (await DB.prepare('SELECT COUNT(*) AS n FROM sources').first()).n;
  const smpCnt = (await DB.prepare('SELECT COUNT(*) AS n FROM samples').first()).n;
  assert.equal(uCnt, 0, 'Preview must NOT create users');
  assert.equal(sCnt, 0, 'Preview must NOT create sources');
  assert.equal(smpCnt, 0, 'Preview must NOT create samples');
} finally {
  globalThis.fetch = origFetch;
  DB.close();
}
console.log('PASS pwa-og-preview: manifest, static-only service worker, link previews hide private rooms, the B50 preview writes nothing.');
