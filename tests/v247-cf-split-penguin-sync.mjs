import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { previewServer } from './preview-server.mjs';
import cfApp from '../deploy/cloudflare/app.mjs';

const PUBLIC_DIR = path.resolve('deploy/cloudflare/public');
const WARDROBE = JSON.parse(fs.readFileSync('src/penguin-wardrobe244.json', 'utf8'));

// Real Cloudflare env.ASSETS simulator reading split /_bundled/<sha256> files!
const mockAssets = {
  async fetch(req) {
    const u = new URL(typeof req === 'string' ? req : req.url);
    const rel = u.pathname.replace(/^\/+/, '');
    const full = path.join(PUBLIC_DIR, rel);
    if (!fs.existsSync(full) || !fs.statSync(full).isFile()) {
      return new Response('Not Found', { status: 404 });
    }
    const buf = fs.readFileSync(full);
    const ct = rel.endsWith('.js') ? 'text/javascript; charset=utf-8'
      : rel.endsWith('.css') ? 'text/css; charset=utf-8'
      : rel.endsWith('.html') ? 'text/html; charset=utf-8'
      : 'application/json; charset=utf-8';
    return new Response(buf, { status: 200, headers: { 'content-type': ct } });
  }
};

const server = await previewServer({
  app: cfApp,
  overrides: { ASSETS: mockAssets }
});

try {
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

  const uname = 'cfpg_' + Math.floor(Math.random() * 1e6);
  const reg = await apiReq('/api/auth/register', 'POST', { username: uname, password: 'TestPassword123!', displayName: 'CF拆包企鹅测试' });
  assert.equal(reg.status, 201, 'register failed: ' + JSON.stringify(reg.data));

  const findByName = (slot, name) => WARDROBE.items.find(x => x.slot === slot && x.name === name);
  const expFace = findByName('face', 'スキーゴーグル');
  const expHead = findByName('head', 'ヘッドホン');
  const expWear = findByName('wear', 'タキシード');
  const expItem = findByName('item', '金のスタチュウと銀のスタチュウ');
  const expBack = findByName('back', 'スノーボード');
  assert.ok(expFace && expHead && expWear && expItem && expBack, 'All 5 screenshot items must exist in wardrobe');

  // Case 1: Exact CN 6-slot HTML from user's CHUNITHM-NET screenshot (面孔/头饰/服饰/道具/背部饰物/前面饰物)
  const cn6Html = `
    <div class="avatar_parts_block"><div class="avatar_data_side"><div class="avatar_parts_title">面孔</div><div class="avatar_parts_name">スキーゴーグル</div></div></div>
    <div class="avatar_parts_block"><div class="avatar_data_side"><div class="avatar_parts_title">头饰</div><div class="avatar_parts_name">ヘッドホン</div></div></div>
    <div class="avatar_parts_block"><div class="avatar_data_side"><div class="avatar_parts_title">服饰</div><div class="avatar_parts_name">タキシード</div></div></div>
    <div class="avatar_parts_block"><div class="avatar_data_side"><div class="avatar_parts_title">道具</div><div class="avatar_parts_name">金のスタチュウと銀のスタチュウ</div></div></div>
    <div class="avatar_parts_block"><div class="avatar_data_side"><div class="avatar_parts_title">背部饰物</div><div class="avatar_parts_name">スノーボード</div></div></div>
    <div class="avatar_parts_block"><div class="avatar_data_side"><div class="avatar_parts_title">前面饰物</div><div class="avatar_parts_name">ノーマル</div></div></div>
  `;
  const r1 = await apiReq('/api/direct-sync/push', 'POST', {
    mode: 'direct-html',
    region: 'cn',
    player: { name: 'AOI☆R7KU', rating: 17.13, friend_code: '9000999888777' },
    scores: [{ id: 1, title: '今ぞ♡崇め奉れ☆オマエらよ！！～姫の秘メタル渇望～', level_index: 3, score: 1008500 }],
    html: { avatarCustom: cn6Html }
  });
  assert.equal(r1.status, 200, 'case 1 push failed: ' + JSON.stringify(r1.data));
  assert.equal(r1.data.penguinSynced, true, 'CF split runtime must sync CN 6-slot penguin HTML');
  assert.equal(r1.data.penguinOutfit?.face, expFace.id);
  assert.equal(r1.data.penguinOutfit?.head, expHead.id);
  assert.equal(r1.data.penguinOutfit?.wear, expWear.id);
  assert.equal(r1.data.penguinOutfit?.item, expItem.id);
  assert.equal(r1.data.penguinOutfit?.back, expBack.id);
  assert.equal(r1.data.penguinOutfit?.front, 1600001);

  // Case 2: Pure 8x8 visual fingerprints only (simulating penguinParts=0, penguinFps=7 from cloud proxy!)
  const r2 = await apiReq('/api/direct-sync/push', 'POST', {
    mode: 'direct-cloud226',
    region: 'cn',
    player: { name: 'AOI☆R7KU', rating: 17.13, friend_code: '9000999888777' },
    scores: [{ id: 1, title: '今ぞ♡崇め奉れ☆オマエらよ！！～姫の秘メタル渇望～', level_index: 3, score: 1008500 }],
    penguin: {
      fingerprints: {
        face: expFace.fp,
        head: expHead.fp,
        wear: expWear.fp,
        item: expItem.fp,
        back: expBack.fp,
        front: WARDROBE.items.find(x => x.id === 1600001).fp,
        skin: WARDROBE.items.find(x => x.id === 1400001).fp
      }
    }
  });
  assert.equal(r2.status, 200, 'case 2 push failed: ' + JSON.stringify(r2.data));
  assert.equal(r2.data.penguinSynced, true, 'CF split runtime must sync pure 8x8 visual fingerprints');
  assert.equal(r2.data.penguinOutfit?.face, expFace.id);
  assert.equal(r2.data.penguinOutfit?.head, expHead.id);
  assert.equal(r2.data.penguinOutfit?.wear, expWear.id);
  assert.equal(r2.data.penguinOutfit?.item, expItem.id);
  assert.equal(r2.data.penguinOutfit?.back, expBack.id);

  console.log('ALL v247 CLOUDFLARE-SPLIT PENGUIN SYNC CHECKS PASSED!', {
    face: expFace.id,
    head: expHead.id,
    wear: expWear.id,
    item: expItem.id,
    back: expBack.id
  });
} finally {
  await server.close();
}
