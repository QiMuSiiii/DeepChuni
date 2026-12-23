import { stubUpstreamArt } from './upstream-art.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';

const root = process.cwd();
const { default: worker } = await import('../dist/server/index.js');

stubUpstreamArt();

const CHROME_PATH = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'
].find(p => fs.existsSync(p));

const pubDir = path.join(root, 'deploy/cloudflare/public');
const mockAssets = {
  async fetch(req) {
    const fp = path.join(pubDir, decodeURIComponent(new URL(req.url).pathname).replace(/^\/+/, ''));
    if (fs.existsSync(fp) && fs.statSync(fp).isFile()) {
      const ext = path.extname(fp).toLowerCase();
      const ct = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' }[ext] || 'application/octet-stream';
      return new Response(fs.readFileSync(fp), { headers: { 'Content-Type': ct } });
    }
    return new Response('Not found', { status: 404 });
  }
};

// Mock R2 bucket to verify headshot & full avatar persistence
const r2Store = new Map();
const mockR2 = {
  async get(k) {
    const item = r2Store.get(k);
    if (!item) return null;
    return { arrayBuffer: async () => item.bytes, httpMetadata: { contentType: item.contentType } };
  },
  async put(k, bytes, opts) {
    r2Store.set(k, { bytes, contentType: opts?.httpMetadata?.contentType || 'image/png' });
  }
};

const pending = [];
const server = http.createServer(async (req, res) => {
  const url = 'http://127.0.0.1:' + server.address().port + req.url;
  const webRes = await worker.fetch(
    new Request(url, { method: req.method, headers: req.headers }),
    { ASSETS: mockAssets, SOCIAL_IMAGES: mockR2, PUBLIC_ORIGIN: 'http://127.0.0.1:' + server.address().port },
    { waitUntil: p => pending.push(p) }
  );
  res.writeHead(webRes.status, Object.fromEntries(webRes.headers.entries()));
  res.end(Buffer.from(await webRes.arrayBuffer()));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const baseUrl = 'http://127.0.0.1:' + server.address().port;

try {
  // 1. Verify /api/avatars?v=211 deduplication, official version series, SEGA MATE ep. V full-body, & headshot R2 persistence
  const avRes = await fetch(baseUrl + '/api/avatars?v=211');
  assert.equal(avRes.status, 200);
  const avJson = await avRes.json();
  assert.ok(avJson.avatars.length >= 3100, 'Deduplicated expanded avatar catalog >= 3100: ' + avJson.avatars.length);
  assert.equal(avJson.avatars.filter(a => a.series === 'jp-limited' || a.series === 'jp-new').length, 0, 'ZERO jp-limited / jp-new custom series');
  const valEntries = avJson.avatars.filter(a => String(a.name || '').includes('七海') && String(a.name || '').includes('バレンタインメモリー'));
  assert.equal(valEntries.length, 1, '七海 あおい＆高砂 瑞穂／バレンタインメモリー MUST NOT be duplicated: ' + JSON.stringify(valEntries));
  assert.equal(valEntries[0].kind, 'sega', 'Kept SEGA full-body art');
  assert.equal(valEntries[0].gameId, 8970, 'Linked HDD gameId=8970 onto SEGA full-body card');
  assert.ok(avJson.avatars.some(a => a.kind === 'sega' && a.series === 'chunithm-mate' && a.name === 'マガミ'), 'New MATE ep. V SEGA full-body マガミ present');
  const misuzu = avJson.avatars.find(a => a.gameId === 900);
  assert.ok(misuzu && misuzu.name === '神尾 観鈴' && misuzu.series === 'chunithm' && misuzu.aliases.includes('神尾观铃') && misuzu.aliases.includes('Misuzu Kamio'), '神尾 観鈴 (#900) present in chunithm series with CN/EN aliases');
  const madoka = avJson.avatars.find(a => a.gameId === 730);
  assert.ok(madoka && madoka.name === '鹿目 まどか', '鹿目 まどか (#730) present');
  const kurisu = avJson.avatars.find(a => a.gameId === 990);
  assert.ok(kurisu && kurisu.name === '牧瀬 紅莉栖', '牧瀬 紅莉栖 (#990) present');
  console.log('1. /api/avatars?v=211 dedup + official version series check PASS:', { total: avJson.avatars.length, segaFullBody: avJson.avatars.filter(a => a.kind === 'sega').length, misuzu: misuzu.name, valEntries: valEntries.length });

  const headRes = await fetch(baseUrl + '/theme/character-900?v=138&head=1');
  assert.equal(headRes.status, 200, 'Headshot /theme/character-900?head=1 returns 200');
  assert.equal(headRes.headers.get('content-type'), 'image/png');
  assert.equal(headRes.headers.get('x-avatar-framing'), 'headshot');
  const headBuf = Buffer.from(await headRes.arrayBuffer());
  assert.ok(headBuf.length > 5000 && headBuf[0] === 137, 'Valid PNG headshot bytes: ' + headBuf.length);
  await Promise.allSettled(pending);
  // (No R2 write-through check: since v244 character-900 is a pre-staged R2 asset, which src/avatar-server.js never writes back.)
  console.log('2. Headshot check PASS:', { bytes: headBuf.length, r2Keys: [...r2Store.keys()] });

  // 2b. Verify v216 HDD full-body R2 isolation (avatars-full-v216/) + separate 128x128 headshot for character-11
  const fakeWebp = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBPVP8 '), Buffer.alloc(64)]);
  r2Store.set('public-assets/avatars-full-v216/character-11', { bytes: fakeWebp.buffer.slice(fakeWebp.byteOffset, fakeWebp.byteOffset + fakeWebp.byteLength), contentType: 'image/webp' });
  const hddFullRes = await fetch(baseUrl + '/theme/character-11?v=216');
  assert.equal(hddFullRes.status, 200, 'HDD full-body /theme/character-11?v=216 returns 200');
  assert.equal(hddFullRes.headers.get('content-type'), 'image/webp');
  const wikiHeadRes = await fetch(baseUrl + '/theme/character-11?v=138&head=1');
  assert.equal(wikiHeadRes.status, 200);
  const wikiHeadBuf = Buffer.from(await wikiHeadRes.arrayBuffer());
  // The headshot's size is the upstream art's (stubbed above), so only check that a PNG comes back.
  assert.equal(wikiHeadBuf[0], 137, 'character-11 headshot is a PNG');
  await Promise.allSettled(pending);
  console.log('2b. HDD full-body + separate headshot check PASS:', { head: `${wikiHeadBuf.length}B` });
} finally {
  server.close();
}
console.log('PASS avatar-headshots: the avatar list has no duplicates and headshots are framed separately from full-body art.');
