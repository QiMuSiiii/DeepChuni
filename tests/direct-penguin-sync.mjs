import assert from 'node:assert/strict';
import fs from 'node:fs';
import { previewServer } from './preview-server.mjs';
import app from '../worker/index.js';

const STAND_IN_WEBP = 'src/assets/characters/character-11460.webp';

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
  // 1. Verify wardrobe renamed 肤色 -> 鞋套
  const pgRes = await fetch(server.url + '/asset/penguin-wardrobe244');
  assert.equal(pgRes.status, 200);
  const pgData = await pgRes.json();
  const skinSlot = pgData.slots.find(s => s.key === 'skin');
  assert.equal(skinSlot?.label, '鞋套', 'skin slot must be renamed to 鞋套');

  // 2. Direct sync API + penguin outfit sync option (default ON & toggle OFF)
  const jar = new Map();
  const cookieHeader = () => [...jar.entries()].map(([k, v]) => `${k}=${v}`).join('; ');
  const apiReq = async (p, method = 'GET', bodyObj = null) => {
    const res = await fetch(server.url + p, {
      method,
      headers: {
        origin: server.url,
        ...(bodyObj ? { 'content-type': 'application/json' } : {}),
        ...(jar.size ? { cookie: cookieHeader() } : {})
      },
      body: bodyObj ? JSON.stringify(bodyObj) : undefined
    });
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) {
      for (const part of setCookie.split(/,(?=\s*[^;=]+=[^;]+)/)) {
        const m = part.trim().match(/^([^=]+)=([^;]*)/);
        if (m) jar.set(m[1], m[2]);
      }
    }
    return { status: res.status, data: await res.json() };
  };

  const uname = 'pgsync_' + Math.floor(Math.random() * 1e6);
  const reg = await apiReq('/api/auth/register', 'POST', { username: uname, password: 'TestPassword123!', displayName: '企鹅测试员' });
  assert.equal(reg.status, 201, 'register failed: ' + JSON.stringify(reg.data));

  const st1 = await apiReq('/api/direct-sync/status');
  assert.equal(st1.status, 200);
  assert.equal(st1.data.syncPenguinOutfit, true, 'syncPenguinOutfit must default to true');

  const sampleAvatarHtml = `
    <html><body>
      <div class="avatar_customise_group">
        <div class="avatar_wear"><img src="https://chunithm.wahlap.com/mobile/img/wear_test.png"></div>
        <div class="avatar_head"><img src="https://chunithm.wahlap.com/mobile/img/head_test.png"></div>
      </div>
      <div class="avatar_parts_block"><div class="avatar_img_side"><img src="https://chunithm.wahlap.com/mobile/img/i1.png"></div><div class="avatar_data_side"><div class="avatar_parts_title"><img src="/img/avatar_title_wear.png"></div><div class="avatar_parts_name">Tシャツ「CHUNITHM」</div></div></div>
      <div class="avatar_parts_block"><div class="avatar_img_side"><img src="https://chunithm.wahlap.com/mobile/img/i2.png"></div><div class="avatar_data_side"><div class="avatar_parts_title"><img src="/img/avatar_title_head.png"></div><div class="avatar_parts_name">ドレッド</div></div></div>
      <div class="avatar_parts_block"><div class="avatar_img_side"><img src="https://chunithm.wahlap.com/mobile/img/i3.png"></div><div class="avatar_data_side"><div class="avatar_parts_title"><img src="/img/avatar_title_face.png"></div><div class="avatar_parts_name">サングラス</div></div></div>
      <div class="avatar_parts_block"><div class="avatar_img_side"><img src="https://chunithm.wahlap.com/mobile/img/i4.png"></div><div class="avatar_data_side"><div class="avatar_parts_title"><img src="/img/avatar_title_skin.png"></div><div class="avatar_parts_name">ノーマル</div></div></div>
      <div class="avatar_parts_block"><div class="avatar_img_side"><img src="https://chunithm.wahlap.com/mobile/img/i5.png"></div><div class="avatar_data_side"><div class="avatar_parts_title"><img src="/img/avatar_title_item.png"></div><div class="avatar_parts_name">バット(木製)</div></div></div>
      <div class="avatar_parts_block"><div class="avatar_img_side"><img src="https://chunithm.wahlap.com/mobile/img/i6.png"></div><div class="avatar_data_side"><div class="avatar_parts_title"><img src="/img/avatar_title_front.png"></div><div class="avatar_parts_name">ノーマル</div></div></div>
      <div class="avatar_parts_block"><div class="avatar_img_side"><img src="https://chunithm.wahlap.com/mobile/img/i7.png"></div><div class="avatar_data_side"><div class="avatar_parts_title"><img src="/img/avatar_title_back.png"></div><div class="avatar_parts_name">刀</div></div></div>
    </body></html>`;

  const push1 = await apiReq('/api/direct-sync/push', 'POST', {
    mode: 'direct-html',
    region: 'cn',
    player: { name: '企鹅测试员', rating: 16.50, friend_code: '9000123456789' },
    scores: [{ id: 1, title: '今ぞ♡崇め奉れ☆オマエらよ！！～姫の秘メタル渇望～', level_index: 3, score: 1008500, full_combo: 'alljustice' }],
    html: { avatarCustom: sampleAvatarHtml }
  });
  assert.equal(push1.status, 200, 'direct push failed: ' + JSON.stringify(push1.data));
  assert.equal(push1.data.penguinSynced, true, 'penguin outfit must sync when option is ON (default)');
  assert.equal(push1.data.penguinOutfit?.wear, 2100001);
  assert.equal(push1.data.penguinOutfit?.head, 2200001);
  assert.equal(push1.data.penguinOutfit?.face, 2300002);
  assert.equal(push1.data.penguinOutfit?.skin, 1400001);
  assert.equal(push1.data.penguinOutfit?.item, 2500001);
  assert.equal(push1.data.penguinOutfit?.back, 2700001);
  assert.equal(push1.data.penguinOutfit?.source, 'direct');

  // Toggle OFF syncPenguinOutfit -> push different outfit -> must NOT overwrite saved outfit
  const prefOff = await apiReq('/api/account/preferences', 'PUT', { syncPenguinOutfit: false });
  assert.equal(prefOff.status, 200);
  assert.equal(prefOff.data.preferences.syncPenguinOutfit, false);

  const push2 = await apiReq('/api/direct-sync/push', 'POST', {
    mode: 'direct-html',
    region: 'cn',
    player: { name: '企鹅测试员', rating: 16.50, friend_code: '9000123456789' },
    scores: [{ id: 1, title: '今ぞ♡崇め奉れ☆オマエらよ！！～姫の秘メタル渇望～', level_index: 3, score: 1008500, full_combo: 'alljustice' }],
    penguin: { parts: { wear: { name: 'ノーマル' }, head: { name: 'ノーマル' } } }
  });
  assert.equal(push2.status, 200);
  assert.equal(push2.data.penguinSynced, false, 'penguin outfit must NOT sync when option is OFF');
  const prefCheck = await apiReq('/api/account/preferences');
  assert.equal(prefCheck.data.preferences.penguinOutfit?.wear, 2100001, 'previous outfit must remain intact when syncPenguinOutfit is OFF');

  // Re-enable for fingerprint-only cross-language test (e.g. CN translated names)
  await apiReq('/api/account/preferences', 'PUT', { syncPenguinOutfit: true });
  const fpWear = pgData.items.find(x => x.id === 2100002)?.fp;
  const fpHead = pgData.items.find(x => x.id === 2200003)?.fp;
  const fpBack = pgData.items.find(x => x.id === 2700006)?.fp;
  assert.ok(fpWear && fpHead && fpBack, 'Wardrobe items must contain 8x8 fingerprints');
  const push3 = await apiReq('/api/direct-sync/push', 'POST', {
    mode: 'direct-cloud226',
    region: 'cn',
    player: { name: '企鹅测试员', rating: 16.50, friend_code: '9000123456789' },
    scores: [{ id: 1, title: '今ぞ♡崇め奉れ☆オマエらよ！！～姫の秘メタル渇望～', level_index: 3, score: 1008500, full_combo: 'alljustice' }],
    penguin: {
      parts: { wear: { name: '未知中文译名T恤' }, head: { name: '未知中文译名头饰' } },
      fingerprints: { wear: fpWear, head: fpHead, back: fpBack }
    }
  });
  assert.equal(push3.status, 200);
  assert.equal(push3.data.penguinSynced, true);
  assert.equal(push3.data.penguinOutfit?.wear, 2100002, 'Fingerprint must match wear even with CN translated name');
  assert.equal(push3.data.penguinOutfit?.head, 2200003, 'Fingerprint must match head even with CN translated name');
  assert.equal(push3.data.penguinOutfit?.back, 2700006, 'Fingerprint must match back from /mobile/home/ layer alone');
} finally {
  await server.close();
}
console.log('PASS direct-penguin-sync: outfits follow a push unless switched off, and match by fingerprint when names are translated.');
