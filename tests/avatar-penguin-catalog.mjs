import assert from 'node:assert/strict';
import fs from 'node:fs';
import { previewServer } from './preview-server.mjs';
import app from '../worker/index.js';

const STAND_IN_WEBP = 'src/assets/characters/character-11460.webp';

// Mock R2 bucket backed by our local staged WebP files so previewServer serves real WebP images
const mockR2 = {
  async get(key) {
    if (!key.startsWith('public-assets/')) return null;
    // Every staged asset is a WebP; one tracked WebP stands in for all of them (the real ones are not in the repo).
    const buf = fs.readFileSync(STAND_IN_WEBP);
    return {
      httpMetadata: { contentType: 'image/webp' },
      async arrayBuffer() { return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength); }
    };
  },
  async put() {}
};

const server = await previewServer({
  app,
  overrides: { SOCIAL_IMAGES: mockR2 }
});

try {
  // 1. API Contract checks
  const avRes = await fetch(server.url + '/api/avatars?v=244');
  assert.equal(avRes.status, 200);
  const avData = await avRes.json();
  assert.ok(avData.avatars.length >= 3300, `expected >=3300 avatars, got ${avData.avatars.length}`);
  const missingObtain = avData.avatars.filter(a => !a.obtain || !String(a.obtain).trim());
  assert.equal(missingObtain.length, 0, 'Every avatar must have an obtain condition/method');
  for (const mustName of ['マガミ', 'ハギノ', 'アカネ様', 'エイリィ・紅牙・ストレジア', 'P丸様。', 'リリー・ベイカー', 'レイラ', '白明星ルキ', 'ルシファー']) {
    assert.ok(avData.avatars.some(a => a.name === mustName), `Missing post-10/8 character: ${mustName}`);
  }

  // Verify mid/full/head R2 routing
  const midRes = await fetch(server.url + '/theme/character-10?v=244&mid=1');
  assert.equal(midRes.status, 200);
  assert.equal(midRes.headers.get('content-type'), 'image/webp');
  assert.equal(midRes.headers.get('x-avatar-framing'), 'mid');

  const headRes = await fetch(server.url + '/theme/character-10?v=244&head=1');
  assert.equal(headRes.status, 200);
  assert.equal(headRes.headers.get('x-avatar-framing'), 'headshot');

  // Verify penguin wardrobe catalog & assets
  const pgRes = await fetch(server.url + '/asset/penguin-wardrobe244');
  assert.equal(pgRes.status, 200);
  const pgData = await pgRes.json();
  assert.equal(pgData.count, 843);
  assert.equal(pgData.items.length,pgData.count);
  assert.equal(new Set(pgData.items.map(p=>p.id)).size,843);
  assert.equal(pgData.slots.length, 7);

  const pgTexRes = await fetch(server.url + '/penguin-asset/tex/2100001?v=244');
  assert.equal(pgTexRes.status, 200);
  assert.equal(pgTexRes.headers.get('content-type'), 'image/webp');

  const pgBaseRes = await fetch(server.url + '/penguin-asset/base/hair?v=244');
  assert.equal(pgBaseRes.status, 200);

  // Verify trophy guide includes post-10/8 quests and eligible original character names
  const tgRes = await fetch(server.url + '/asset/trophy-guide158');
  assert.equal(tgRes.status, 200);
  const tgData = await tgRes.json();
  for (const tName of ['P丸様。', '僕3歳と言っていたんですけど、全然成人してます', 'Be my Valentine!']) {
    assert.ok(tgData.items.some(x => x.n === tName), `Missing post-10/8 trophy: ${tName}`);
  }
  assert.ok((tgData.characterRule?.eligible?.['150'] || []).includes('マガミ'), 'Missing post-10/8 eligible character: マガミ');
} finally {
  await server.close();
}
console.log('PASS avatar-penguin-catalog: avatar list and obtain text, image routes, penguin wardrobe and recent titles.');
