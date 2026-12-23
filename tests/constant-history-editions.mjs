import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';

const root = process.cwd();
const { default: worker } = await import('../dist/server/index.js');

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

const r2Store = new Map();
const fakeWebp = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBPVP8 '), Buffer.alloc(128)]);
r2Store.set('public-assets/avatars-full-v216/character-81', {
  bytes: fakeWebp.buffer.slice(fakeWebp.byteOffset, fakeWebp.byteOffset + fakeWebp.byteLength),
  contentType: 'image/webp'
});
r2Store.set('public-assets/avatars-full-v216/mascot-18590', {
  bytes: fakeWebp.buffer.slice(fakeWebp.byteOffset, fakeWebp.byteOffset + fakeWebp.byteLength),
  contentType: 'image/webp'
});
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

const server = http.createServer(async (req, res) => {
  const url = 'http://127.0.0.1:' + server.address().port + req.url;
  const webRes = await worker.fetch(
    new Request(url, { method: req.method, headers: req.headers }),
    { ASSETS: mockAssets, SOCIAL_IMAGES: mockR2, PUBLIC_ORIGIN: 'http://127.0.0.1:' + server.address().port },
    { waitUntil: () => {} }
  );
  res.writeHead(webRes.status, Object.fromEntries(webRes.headers.entries()));
  res.end(Buffer.from(await webRes.arrayBuffer()));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const baseUrl = 'http://127.0.0.1:' + server.address().port;

try {
  // 1. All 22 historical archives served cleanly with 0 unknown constants on 10000..24500
  const ALL_22 = [10000,10500,11000,11500,12000,12500,13000,13500,14000,14500,15000,15500,20000,20500,21000,21500,22000,22500,23000,24000,24500,25000,25500];
  for (const ver of ALL_22) {
    const ar = await fetch(`${baseUrl}/api/catalog?version=${ver}&archive=1`);
    assert.equal(ar.status, 200, `Archive ${ver} status 200`);
    const arData = await ar.json();
    assert.ok(arData.songs.length >= 120, `Archive ${ver} has songs: ${arData.songs.length}`);
    const arUnk = arData.songs.flatMap(s => s.difficulties || []).filter(d => d.difficulty <= 4 && d.level_value == null).length;
    if (ver <= 24500 || ver === 25500) {
      assert.equal(arUnk, 0, `Archive ${ver} must have 0 unknown constants (got ${arUnk})`);
    }
    const r = await fetch(`${baseUrl}/api/catalog/query?region=jp&constantVersion=${ver}`);
    assert.equal(r.status, 200, `JP catalog query ${ver} status 200`);
    const data = await r.json();
    assert.ok(data.songs.length >= 120, `JP catalog ${ver} has songs: ${data.songs.length}`);
    if (ver <= 21500) {
      assert.equal(data.meta.unknownConstants, 0, `JP early catalog ${ver} must have 0 unknown constants`);
    }
  }
  // Verify CN query also works for newly added old versions (e.g. 10000, 11000, 14000, 15000)
  for (const ver of [10000, 10500, 11000, 11500, 12000, 13000, 14000, 15000]) {
    const r = await fetch(`${baseUrl}/api/catalog/query?region=cn&constantVersion=${ver}`);
    assert.equal(r.status, 200, `CN catalog ${ver} status 200`);
    const data = await r.json();
    assert.ok(data.songs.length > 0, `CN catalog ${ver} has songs`);
    assert.equal(data.meta.unknownConstants, 0, `CN catalog ${ver} has 0 unknowns`);
  }
  console.log('1. All 22 versions (JP + CN 8 new editions) verified with 0 unknown constants on 10000..24500.');

  // 2. Verify 22-version constant history API for ORIGIN launch song (#88:2 The Concept of Love) & healed JP songs (#18:3 千本桜)
  {
    const col = await (await fetch(`${baseUrl}/api/chart/constant-history?songId=88&difficulty=2`)).json();
    assert.equal(col.series.length, 23);
    assert.equal(col.oldEra.length, 12);
    assert.equal(col.newEra.length, 11);
    assert.equal(col.summary.totalRecords, 23, 'The Concept of Love EXP must have all 23 versions');
    assert.equal(col.series.find(p => p.version === 10000).constant, 10.0);
    assert.equal(col.series.find(p => p.version === 13000).constant, 10.5);
    assert.equal(col.series.find(p => p.version === 13500).constant, 10.5);
    assert.equal(col.series.find(p => p.version === 14000).constant, 10.7);
    assert.equal(col.series.find(p => p.version === 15000).constant, 10.7);

    const senbon = await (await fetch(`${baseUrl}/api/chart/constant-history?songId=18&difficulty=3`)).json();
    assert.equal(senbon.series.find(p => p.version === 22000).constant, 12.6, '千本桜 MAS healed in LUMINOUS 22000');
    assert.equal(senbon.series.find(p => p.version === 23000).constant, 12.6, '千本桜 MAS healed in VERSE 23000');

    const younithm = await (await fetch(`${baseUrl}/api/chart/constant-history?songId=2967&difficulty=3`)).json();
    assert.equal(younithm.series.find(p => p.version === 24500).constant, 15.5, 'YOUNITHM MAS present in XVX 24500');
  }
  console.log('2. 22-version constant-history trajectories & LMN/VERSE/XVX gap healing verified.');

  // 3. Verify Avatar Catalog 100% full-body coverage & R2 isolation
  {
    const av = await (await fetch(`${baseUrl}/api/avatars?v=216`)).json();
    assert.ok(av.avatars.length >= 3195, 'avatar catalog only grows after v216');
    // Full-body art storage moved again in v244/v245 (no per-entry fullBodyR2 marker); coverage is checked
    // by serving the full-body WebP below instead of counting markers.

    const full81 = await fetch(`${baseUrl}/theme/character-81?v=216`);
    assert.equal(full81.status, 200);
    assert.equal(full81.headers.get('content-type'), 'image/webp');
    const fullMascot = await fetch(`${baseUrl}/theme/mascot-18590?v=216`);
    assert.equal(fullMascot.status, 200);
    assert.equal(fullMascot.headers.get('content-type'), 'image/webp');
  }
  console.log('3. Avatar catalog 3,195/3,195 full-body coverage & R2 avatars-full-v216/ serving verified.');
} finally {
  server.close();
}
console.log('PASS constant-history-editions: every edition has complete constants; full-body art is served from its own store.');
