import assert from 'node:assert/strict';
import http from 'node:http';
import path from 'node:path';
import os from 'node:os';
import { mkdtempSync, rmSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import cfApp from '../deploy/cloudflare/app.mjs';
import { adminConsole } from '../deploy/cloudflare/admin-console.mjs';
import { localDB } from '../scripts/local-db.mjs';
import { jacketAssets90 } from '../scripts/jacket-assets90.mjs';
import { localImageBucket100 } from '../scripts/social-bucket100.mjs';
import { lxnsFixture79 } from './lxns79-fixture.mjs';

const tmpDir = mkdtempSync(path.join(os.tmpdir(), 'dc-vault-test-'));

// Minimal valid 2x2 PNG (base64)
const TINY_PNG_B64 = 'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFElEQVR4nGP8z8DwnwEImBigAAIAJAICAnR2qS4AAAAASUVORK5CYII=';
const TINY_PNG_DATAURL = 'data:image/png;base64,' + TINY_PNG_B64;

// Minimal valid 1x1 GIF89a (base64)
const TINY_GIF_B64 = 'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const TINY_GIF_DATAURL = 'data:image/gif;base64,' + TINY_GIF_B64;

const publicDir = fileURLToPath(new URL('../deploy/cloudflare/public', import.meta.url));
const baseJacketAssets = jacketAssets90(new URL('../src/assets/jackets90/', import.meta.url));
const TEST_ASSETS = {
  async fetch(req) {
    const u = new URL(req.url);
    if (u.pathname.startsWith('/_bundled/') || u.pathname === '/index.html' || u.pathname === '/app.js' || u.pathname === '/app.css') {
      try {
        return new Response(await readFile(path.join(publicDir, u.pathname.replace(/^\//, ''))), { status: 200 });
      } catch {}
    }
    return baseJacketAssets.fetch(req);
  }
};

function makeMemoryEnv(name, extra = {}) {
  const dbPath = path.join(tmpDir, name + '.sqlite');
  const r2Dir = path.join(tmpDir, name + '-r2');
  const DB = localDB(dbPath);
  const SOCIAL_IMAGES = localImageBucket100(r2Dir);
  return {
    DB,
    env: {
      DB,
      SOCIAL_IMAGES,
      ASSETS: TEST_ASSETS,
      DATA_KEY: '67'.repeat(32),
      ADMIN_TOKEN: 'dev-admin-test-token-24chars-min-9999',
      ...extra
    }
  };
}

async function routeFetch(request, env) {
  const u = new URL(request.url);
  if (u.pathname === '/admin' || u.pathname.startsWith('/admin/') || u.pathname.startsWith('/api/admin/')) {
    const res = await adminConsole(request, env, { waitUntil() {}, passThroughOnException() {} });
    if (res) return res;
  }
  return cfApp.fetch(request, env, { waitUntil() {}, passThroughOnException() {} });
}

async function req(env, method, reqPath, { body, cookie, headers = {} } = {}) {
  const h = new Headers(headers);
  if (cookie) h.set('Cookie', cookie);
  h.set('Origin', 'https://dev.deepchuni.xyz');
  let payload;
  if (body !== undefined) {
    if (typeof body === 'string' || body instanceof Uint8Array) payload = body;
    else {
      h.set('Content-Type', 'application/json');
      payload = JSON.stringify(body);
    }
  }
  const request = new Request('https://dev.deepchuni.xyz' + reqPath, { method, headers: h, body: payload });
  const response = await routeFetch(request, env);
  const text = await response.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  const setCookie = response.headers.get('set-cookie') || '';
  return { status: response.status, headers: response.headers, text, json, cookie: setCookie.split(';')[0] || '' };
}

async function registerUser(env, username, password = 'TestPass1234!') {
  const r = await req(env, 'POST', '/api/auth/register', { body: { username, password, displayName: username } });
  assert.ok([200, 201].includes(r.status), 'register ' + username + ' failed: ' + r.text);
  assert.ok(r.cookie, 'register must set session cookie');
  const me = await req(env, 'GET', '/api/session', { cookie: r.cookie });
  return { user: me.json.user, cookie: r.cookie };
}

async function adminLogin(env) {
  const r = await req(env, 'POST', '/api/admin/console/login', { body: { token: env.ADMIN_TOKEN } });
  assert.equal(r.status, 200, 'admin login failed: ' + r.text);
  return r.cookie;
}

// ---------------------------------------------------------------------------
// 1. Production Isolation Check (DEV_SITE omitted -> 404 everywhere)
// ---------------------------------------------------------------------------
{
  const { env: prodEnv } = makeMemoryEnv('prod');
  for (const config of [prodEnv, { ...prodEnv, DEV_SITE: '1', ENVIRONMENT: 'production' }]) {
    for (const p of ['/api/collectibles/me', '/api/shop', '/api/challenges', '/api/admin/console/collectibles',
      '/api/admin/console/shop', '/api/admin/console/currency', '/api/admin/console/challenges']) {
      const r = await req(config, 'GET', p);
      assert.equal(r.status, 404, `${config.ENVIRONMENT || 'DEV_SITE omitted'} must hide ${p}`);
    }
  }
  prodEnv.DB.close();
  console.log('✓ 1. Production isolation verified (all new economy/challenge endpoints blocked on prod)');
}

// ---------------------------------------------------------------------------
// 2. Full Backend Integration: Vault + Exclusivity Lock + Atomic Shop Concurrency
//    + Cumulative Multi-Tier N-Choose-K + Duplicate Refund + Anti-Import + Manual Review
// ---------------------------------------------------------------------------
const { DB, env } = makeMemoryEnv('dev', { DEV_SITE: '1' });

const adminCookie = await adminLogin(env);
const alice = await registerUser(env, 'alice_dev');
const bob = await registerUser(env, 'bob_dev');
let xmasApiItem = null;

// 2a. Asset upload validation: reject fake PNG, accept real PNG & GIF
{
  const bad = await req(env, 'POST', '/api/admin/console/collectibles/asset', {
    cookie: adminCookie,
    body: { dataUrl: 'data:image/png;base64,' + Buffer.from('not-a-real-png-file').toString('base64') }
  });
  assert.ok(bad.status >= 400 && bad.status < 500, 'Invalid magic bytes must be rejected');
  const headerOnly = Buffer.from(TINY_PNG_B64, 'base64').subarray(0, 33);
  const truncated = await req(env, 'POST', '/api/admin/console/collectibles/asset', {
    cookie: adminCookie,
    body: { dataUrl: 'data:image/png;base64,' + headerOnly.toString('base64') }
  });
  assert.equal(truncated.status, 400, 'PNG signature and IHDR alone must not pass validation');

  const pngUp = await req(env, 'POST', '/api/admin/console/collectibles/asset', {
    cookie: adminCookie,
    body: { dataUrl: TINY_PNG_DATAURL }
  });
  assert.ok([200, 201].includes(pngUp.status), 'Valid PNG upload failed: ' + pngUp.text);
  assert.ok(pngUp.json.assetId && pngUp.json.assetUrl.startsWith('/api/collectibles/asset/'));
  assert.equal(pngUp.json.width, 2);
  assert.equal(pngUp.json.height, 2);

  const gifUp = await req(env, 'POST', '/api/admin/console/collectibles/asset', {
    cookie: adminCookie,
    body: { dataUrl: TINY_GIF_DATAURL }
  });
  assert.ok([200, 201].includes(gifUp.status), 'Valid GIF upload failed: ' + gifUp.text);
  assert.equal(gifUp.json.mime, 'image/gif');

  const fetched = await req(env, 'GET', pngUp.json.assetUrl);
  assert.equal(fetched.status, 200);
  assert.equal(fetched.headers.get('content-type'), 'image/png');
  assert.equal(fetched.headers.get('content-security-policy'), "default-src 'none'; sandbox");
  console.log('✓ 2a. R2 asset upload magic-byte & dimension validation passed (PNG + GIF)');

  // 2b. Create collectibles across types:
  //   - itemT1: challenge_exclusive site_trophy (image + foil-sweep + duplicate_refund 80)
  //   - itemT2: challenge_exclusive avatar_frame (gif + star-glint + duplicate_refund 150)
  //   - itemShop: shop profile_badge (png + gilded-bevel)
  const mkItem = async payload => {
    const r = await req(env, 'POST', '/api/admin/console/collectibles', { cookie: adminCookie, body: payload });
    assert.ok([200, 201].includes(r.status), 'create collectible failed: ' + r.text);
    return r.json.item;
  };
  const itemT1 = await mkItem({
    type: 'site_trophy',
    name: '初段连打征服者',
    description: '达成 3,000,000 总分奖励',
    assetId: pngUp.json.assetId,
    plateTone: 'gold',
    fxPreset: 'foil-sweep',
    rarity: 'rare',
    sourceTag: 'challenge_exclusive',
    duplicateRefund: 80
  });
  const itemT2 = await mkItem({
    type: 'avatar_frame',
    name: '虹翼连打头像框',
    description: '达成 3,015,000 高分奖励',
    assetId: gifUp.json.assetId,
    fxPreset: 'star-glint',
    rarity: 'legendary',
    sourceTag: 'challenge_exclusive',
    duplicateRefund: 150
  });
  const itemShop = await mkItem({
    type: 'profile_badge',
    name: '企鹅小店限定章',
    description: '商店限时兑换徽章',
    assetId: pngUp.json.assetId,
    fxPreset: 'gilded-bevel',
    rarity: 'epic',
    sourceTag: 'shop',
    duplicateRefund: 50
  });
  const itemPlate = await mkItem({
    type: 'site_trophy',
    name: '星河霓虹文字称号',
    description: '纯文字虹箔底板称号',
    plateTone: 'rainbow',
    fxPreset: 'holo-prism',
    rarity: 'epic',
    sourceTag: 'general',
    duplicateRefund: 60
  });
  xmasApiItem = await mkItem({
    type: 'site_trophy',
    name: '管理员自定义六档圣夜称号',
    description: '新建收藏品直接选择圣夜课题六档底板',
    plateTone: 'xmas-crimson-holly-6',
    fxPreset: 'holo-prism',
    rarity: 'legendary',
    sourceTag: 'general',
    duplicateRefund: 0
  });
  assert.equal(xmasApiItem.plateTone, 'xmas-crimson-holly-6', 'New collectible preserves xmas plateTone');
  assert.equal(xmasApiItem.name, '管理员自定义六档圣夜称号', 'New collectible preserves arbitrary custom text');
  for (const badTone of [
    'xmas-crimson-holly-0',
    'xmas-crimson-holly-7',
    'xmas-crimson-holly-06',
    'xmas-crimson-holly-6x',
    'xmas-crimson-holly',
    'xmas-unknown-style-6',
    'xmas-crimson-holly-6-extra',
    'XMAS-CRIMSON-HOLLY-6'
  ]) {
    const bad = await req(env, 'POST', '/api/admin/console/collectibles', {
      cookie: adminCookie,
      body: {
        type: 'site_trophy',
        name: '非法圣夜底板测试',
        plateTone: badTone,
        fxPreset: 'none',
        rarity: 'common',
        sourceTag: 'general'
      }
    });
    assert.equal(bad.status, 400, `Invalid xmas-like plateTone ${badTone} must be rejected: ${bad.text}`);
  }

  // 2c. Exclusivity Lock check on Shop Listing
  const blockedList = await req(env, 'POST', '/api/admin/console/shop', {
    cookie: adminCookie,
    body: { itemId: itemT1.id, price: 200, stock: 5, active: true }
  });
  assert.equal(blockedList.status, 409, 'challenge_exclusive listing without override must return 409: ' + blockedList.text);
  assert.equal(blockedList.json?.code, 'EXCLUSIVE_CONFIRM_REQUIRED');

  // Shop listing with stock=1 for concurrency race test
  const listRes = await req(env, 'POST', '/api/admin/console/shop', {
    cookie: adminCookie,
    body: { itemId: itemShop.id, price: 100, stock: 1, active: true }
  });
  assert.ok([200, 201].includes(listRes.status), 'create shop listing failed: ' + listRes.text);
  const listing = listRes.json.listing;
  const retag = await req(env, 'PUT', `/api/admin/console/collectibles/${itemShop.id}`, {
    cookie: adminCookie, body: { sourceTag: 'challenge_exclusive' }
  });
  assert.equal(retag.status, 409);
  assert.equal(retag.json.code, 'EXCLUSIVE_CONFIRM_REQUIRED');
  console.log('✓ 2b–2c. Collectible Vault CRUD & challenge_exclusive shop guard verified');

  // 2d. Currency Rename + Grant + Ledger Immutability + Last-Stock Concurrency
  const cfgRes = await req(env, 'PUT', '/api/admin/console/currency/config', {
    cookie: adminCookie,
    body: { currencyName: '企鹅币' }
  });
  assert.equal(cfgRes.status, 200);
  for (const u of [alice, bob]) {
    const g = await req(env, 'POST', '/api/admin/console/currency/grant', {
      cookie: adminCookie,
      body: { userId: u.user.id, delta: 200, reason: '测试初始发币' }
    });
    assert.equal(g.status, 200, 'grant failed: ' + g.text);
  }
  // Verify ledger immutability trigger
  let immutableRejected = false;
  try {
    await DB.prepare('UPDATE dev_currency_ledger SET delta = 999999').run();
  } catch { immutableRejected = true; }
  assert.equal(immutableRejected, true, 'Ledger UPDATE must abort via trigger');

  // Pause the edit after reading stock=1 so it writes only after the sale commits.
  // A plain Promise.all can otherwise let the edit finish first and hide a lost update.
  const snapshot = Promise.withResolvers();
  const resume = Promise.withResolvers();
  const editDB = {
    ...DB,
    prepare(sql) {
      const stmt = DB.prepare(sql);
      if (!/^SELECT \* FROM dev_shop_listings WHERE id=/i.test(sql)) return stmt;
      return { bind(...args) {
        const bound = stmt.bind(...args);
        return { ...bound, async first() {
          const row = await bound.first();
          snapshot.resolve(row);
          await resume.promise;
          return row;
        } };
      } };
    }
  };
  const edit = req({ ...env, DB: editDB }, 'PUT', `/api/admin/console/shop/${listing.id}`, {
    cookie: adminCookie, body: { price: 125 }
  });
  const beforeSale = await Promise.race([snapshot.promise, edit.then(r => assert.fail('Edit skipped listing read: ' + r.text))]);
  assert.equal(beforeSale.stock, 1);
  const [buyA, buyB] = await Promise.all([
    req(env, 'POST', '/api/shop/buy', { cookie: alice.cookie, body: { listingId: listing.id, requestKey: 'req-a-1' } }),
    req(env, 'POST', '/api/shop/buy', { cookie: bob.cookie, body: { listingId: listing.id, requestKey: 'req-b-1' } })
  ]).finally(resume.resolve);
  const edited = await edit;
  assert.equal(edited.status, 200, edited.text);
  assert.equal(edited.json.listing.price, 125);
  assert.equal(edited.json.listing.stock, 0, 'Omitted stock must preserve the concurrent decrement');
  assert.equal((await DB.prepare('SELECT stock FROM dev_shop_listings WHERE id=?').bind(listing.id).first()).stock, 0);
  const wins = [buyA, buyB].filter(r => r.status === 200);
  const fails = [buyA, buyB].filter(r => r.status !== 200);
  assert.equal(wins.length, 1, 'Exactly one buyer must win stock=1 race');
  assert.equal(fails.length, 1, 'Second buyer must fail atomically');
  const winner = buyA.status === 200 ? alice : bob;
  const loser = buyA.status === 200 ? bob : alice;
  const winMe = await req(env, 'GET', '/api/collectibles/me', { cookie: winner.cookie });
  const loseMe = await req(env, 'GET', '/api/collectibles/me', { cookie: loser.cookie });
  assert.equal(winMe.json.balance, 100, 'Winner balance must be 200 - 100 = 100');
  assert.equal(loseMe.json.balance, 200, 'Loser balance must remain untouched at 200');
  console.log('✓ 2d. Atomic shop last-stock concurrency & immutable currency ledger verified');

  // 2e. Publish N-choose-K (4 choose 3) Multi-Tier Challenge with Per-Song Threshold + Composable Rewards
  const chCreate = await req(env, 'POST', '/api/admin/console/challenges', {
    cookie: adminCookie,
    body: {
      title: '测试站进阶 4 选 3 课题',
      description: '从 4 首曲目中任选 3 首连续完成，测试多档累计发放与重叠窗口',
      pickCount: 3,
      strictOrder: false,
      songs: [
        { id: 7, difficulty: 3, minScore: 1000000 },
        { id: 33, difficulty: 3 },
        { id: 61, difficulty: 3 },
        { id: 62, difficulty: 3 }
      ],
      tiers: [
        { id: 't_base', name: '达标档 300万', minTotalScore: 3000000, collectibleIds: [itemT1.id], currencyAmount: 50, reward: '初段征服者 + 50 企鹅币' },
        { id: 't_high', name: '高分档 301.5万', minTotalScore: 3015000, collectibleIds: [itemT2.id, itemPlate.id], currencyAmount: 120, reward: '虹翼框 + 星河称号 + 120 企鹅币' },
        { id: 't_aj', name: '并行全曲 AJ 档', minLamp: 'alljustice', collectibleIds: [itemShop.id], currencyAmount: 60, reward: '并行 AJ 奖励' }
      ],
      status: 'active'
    }
  });
  assert.ok([200, 201].includes(chCreate.status), 'create challenge failed: ' + chCreate.text);
  const ch = chCreate.json.challenge;

  // Test overlapping window (A-B-A-C for K=3 -> [B,A,C] passes!) + scoring 3,018,000 unlocks BOTH t_base AND t_high!
  // Also test that an invalid record barrier breaks consecutiveness!
  const now = Date.now();
  const brokenRecents = [
    { id: 7, level_index: 3, score: 1006000, full_combo: 'fullcombo', play_time: now - 4000 },
    { id: 'bad_corrupt', level_index: null, score: NaN }, // barrier!
    { id: 33, level_index: 3, score: 1006000, full_combo: 'fullcombo', play_time: now - 2000 },
    { id: 61, level_index: 3, score: 1006000, full_combo: 'fullcombo', play_time: now - 1000 }
  ];
  const overlappingHighRecents = [
    { id: 7, level_index: 3, score: 1005000, full_combo: 'fullcombo', play_time: now - 4000 },
    { id: 33, level_index: 3, score: 1006000, full_combo: 'fullcombo', play_time: now - 3000 },
    { id: 7, level_index: 3, score: 1006000, full_combo: 'fullcombo', play_time: now - 2000 },
    { id: 61, level_index: 3, score: 1006000, full_combo: 'fullcombo', play_time: now - 1000 }
  ];

  // First verify Bob submits manual proof for t_high -> admin sees dominatedTierIds includes t_base, NOT t_aj!
  const proofUp = await req(env, 'POST', '/api/challenges/proof-image', {
    cookie: bob.cookie,
    body: { data: TINY_PNG_B64, mime: 'image/png', thumbnail: TINY_PNG_B64, thumbMime: 'image/png', sourceSize: 120 }
  });
  assert.ok([200, 201].includes(proofUp.status), 'proof upload failed: ' + proofUp.text);
  const subRes = await req(env, 'POST', `/api/challenges/${ch.id}/submissions`, {
    cookie: bob.cookie,
    body: { targetTierId: 't_high', note: '3,018,000 连打过关', imageIds: [proofUp.json.id] }
  });
  assert.ok([200, 201].includes(subRes.status), 'submission failed: ' + subRes.text);
  const subId = subRes.json.submission.id;

  const adminList = await req(env, 'GET', '/api/admin/console/challenges', { cookie: adminCookie });
  const subRow = adminList.json.submissions.find(s => s.id === subId);
  assert.ok(subRow, 'Admin must see pending submission');
  assert.deepEqual(subRow.dominatedTierIds, ['t_base'], 'Strict partial order must pre-select t_base and NOT parallel t_aj!');

  // Admin approves default (omitting tierIds -> grants BOTH t_high AND t_base cumulatively!)
  const reviewRes = await req(env, 'POST', `/api/admin/console/challenges/submissions/${subId}/review`, {
    cookie: adminCookie,
    body: { action: 'approve', reviewNote: '核验属实，两档一并解锁' }
  });
  assert.equal(reviewRes.status, 200, 'manual review failed: ' + reviewRes.text);
  assert.deepEqual(reviewRes.json.grantedTierIds.sort(), ['t_base', 't_high']);

  const bobAfter = await req(env, 'GET', '/api/collectibles/me', { cookie: bob.cookie });
  const bobItemIds = new Set(bobAfter.json.items.map(i => i.id));
  assert.ok(bobItemIds.has(itemT1.id), 'Bob must receive Tier 1 collectible');
  assert.ok(bobItemIds.has(itemT2.id), 'Bob must receive Tier 2 frame');
  assert.ok(bobItemIds.has(itemPlate.id), 'Bob must receive Tier 2 text plate');

  // Verify Challenge is now locked (clearCount > 0) and rejects mutating tiers, while clone succeeds!
  const lockedEdit = await req(env, 'PUT', `/api/admin/console/challenges/${ch.id}`, {
    cookie: adminCookie,
    body: {
      title: ch.title,
      pickCount: 2,
      songs: ch.songs,
      tiers: [{ id: 't_changed', name: '篡改档', minTotalScore: 1000000, currencyAmount: 1, reward: 'x' }]
    }
  });
  assert.equal(lockedEdit.status, 409, 'Mutating locked challenge rules/tiers must be rejected with 409');
  const cloneRes = await req(env, 'POST', `/api/admin/console/challenges/${ch.id}/clone`, { cookie: adminCookie });
  assert.ok([200, 201].includes(cloneRes.status), 'Clone locked challenge must succeed: ' + cloneRes.text);
  assert.notEqual(cloneRes.json.challenge.id, ch.id);

  // Verify Bob equips site_trophy + avatar_frame -> reflected on Clear Wall & /api/session!
  const eq1 = await req(env, 'POST', '/api/collectibles/equip', { cookie: bob.cookie, body: { slot: 'site_trophy', itemId: itemT1.id, fxEnabled: true } });
  assert.equal(eq1.status, 200);
  const eq2 = await req(env, 'POST', '/api/collectibles/equip', { cookie: bob.cookie, body: { slot: 'avatar_frame', itemId: itemT2.id, fxEnabled: true } });
  assert.equal(eq2.status, 200);

  const wall = await req(env, 'GET', `/api/challenges/${ch.id}/clear-wall`, { cookie: bob.cookie });
  assert.equal(wall.status, 200);
  assert.equal(wall.json.entries.length, 1);
  assert.equal(wall.json.entries[0].equipped?.site_trophy?.id, itemT1.id);
  assert.equal(wall.json.entries[0].equipped?.avatar_frame?.id, itemT2.id);
  assert.ok(!('userId' in wall.json.entries[0]));
  assert.ok(!wall.text.includes(bob.user.id));

  const bobSess = await req(env, 'GET', '/api/session', { cookie: bob.cookie });
  assert.equal(bobSess.json.devEconomy?.equipped?.site_trophy?.id, itemT1.id);
  assert.equal(bobSess.json.devEconomy?.currencyName, '企鹅币');

  // Alice has no clears or sync credits yet. Identical qualifying plays must
  // stay untrusted on both file-import paths, including a manual recheck.
  const alicePost = async (url, body = {}) => {
    const r = await req(env, 'POST', url, { cookie: alice.cookie, body });
    assert.equal(r.status, 200, url + ': ' + r.text.slice(0, 300));
    return r.json;
  };
  const aliceChallenge = async id => {
    const r = await req(env, 'GET', '/api/challenges', { cookie: alice.cookie });
    assert.equal(r.status, 200);
    return r.json.challenges.find(c => c.id === id);
  };
  const credits = async reason => {
    const rows = await DB.prepare('SELECT delta FROM dev_currency_ledger WHERE user_id=? AND reason=? ORDER BY created_at')
      .bind(alice.user.id, reason).all();
    return rows.results.map(row => row.delta);
  };
  const qualifying = overlappingHighRecents.slice(1);
  for (const format of ['csv', 'json']) {
    const imported = await alicePost('/api/import/file', {
      format, region: 'cn', name: '测试 ' + format, scores: qualifying, recents: qualifying
    });
    assert.deepEqual(imported.recents.map(r => r.id), [33, 7, 61]);
    assert.deepEqual(imported.completedChallenges, []);
    assert.equal((await aliceChallenge(ch.id)).myCompletion, null);
    assert.deepEqual(await credits('daily_sync'), []);
  }
  const importCheck = await alicePost('/api/challenges/check');
  assert.equal(importCheck.scannedSources, 0);
  assert.deepEqual(importCheck.completedChallenges, []);
  assert.deepEqual(await credits('daily_sync'), []);

  const strict = await req(env, 'POST', '/api/admin/console/challenges', {
    cookie: adminCookie, body: {
      title: '按顺序完成 A B C', songs: ch.songs.slice(0, 3), pickCount: 3, strictOrder: true,
      tiers: [{ id: 'ordered', name: '顺序达标', minTotalScore: 3000000, reward: '顺序通关' }], status: 'active'
    }
  });
  assert.equal(strict.status, 201, strict.text);
  const strictId = strict.json.challenge.id;
  // Only replace the external provider. Exercise the real LXNS adapter,
  // persisted evidence, source refresh and tier grant transaction.
  const lxns = await lxnsFixture79();
  const providerFetch = globalThis.fetch;
  const realNow = Date.now;
  let newestFirst = brokenRecents.toReversed();
  globalThis.fetch = async (input, init) => {
    const url = new URL(input.url ?? input);
    if (url.origin === 'https://maimai.lxns.net' && url.pathname.endsWith('/player/recents')) {
      return newestFirst === null ? new Response(null, { status: 403 })
        : Response.json({ success: true, code: 200, data: newestFirst });
    }
    return providerFetch(input, init);
  };
  try {
    const broken = await alicePost('/api/sources', { mode: 'personal', token: 'fixture-personal-challenges' });
    assert.equal(broken.meta.recentsStatus, 'ready');
    assert.deepEqual(broken.recents.map(r => r.id), [61, 33, 7]);
    assert.deepEqual(broken.completedChallenges, [], 'Invalid play between A and B must break the window');
    assert.equal((await aliceChallenge(ch.id)).myCompletion, null);
    assert.deepEqual(await credits('daily_sync'), [20]);

    const syncUrl = `/api/sources/${broken.sourceId}/sync`;
    newestFirst = overlappingHighRecents.toReversed();
    const synced = await alicePost(syncUrl);
    assert.deepEqual(synced.completedChallenges.map(t => t.tierId).sort(), ['t_base', 't_high']);
    const cleared = await aliceChallenge(ch.id);
    assert.deepEqual(cleared.myGrants.map(t => t.tierId).sort(), ['t_base', 't_high']);
    assert.equal(cleared.myCompletion.verifiedBy, 'auto_recent');
    assert.equal(cleared.myCompletion.tierId, 't_high');
    assert.equal(cleared.myCompletion.bestScore, 3018000);
    assert.deepEqual(cleared.myCompletion.matchedRuns.map(r => r.id), [33, 7, 61]);
    assert.equal((await aliceChallenge(strictId)).myCompletion, null, 'B,A,C must fail strict order');
    assert.deepEqual((await credits('challenge')).sort((a, b) => a - b), [50, 120]);
    assert.deepEqual(await credits('daily_sync'), [20]);

    // Move to 00:30 Beijing tomorrow (still yesterday in UTC). Today's
    // idempotency key must be unused so it cannot mask a replay award.
    const nextDay = new Date(now + 8 * 3600000 + 86400000).toISOString().slice(0, 10);
    const nextTime = Date.parse(nextDay + 'T00:30:00+08:00');
    Date.now = () => nextTime;
    const cached = await alicePost('/api/challenges/check');
    assert.equal(cached.scannedSources, 1);
    assert.equal(cached.totalRecents, 4);
    assert.deepEqual(cached.completedChallenges, []);
    assert.deepEqual(await credits('daily_sync'), [20]);
    newestFirst = null;
    const stale = await alicePost(syncUrl);
    assert.equal(stale.meta.recentsStatus, 'stale');
    assert.deepEqual(stale.recents, synced.recents);
    assert.deepEqual(stale.completedChallenges, []);
    assert.deepEqual(await credits('daily_sync'), [20]);
    assert.deepEqual((await credits('challenge')).sort((a, b) => a - b), [50, 120]);

    const claimUrl = '/api/collectibles/daily-claim';
    const claim = { kind: 'daily_chartle', dateKey: nextDay };
    const wrong = await req(env, 'POST', claimUrl, {
      cookie: alice.cookie, body: { ...claim, dateKey: new Date(nextTime).toISOString().slice(0, 10) }
    });
    assert.equal(wrong.status, 400);
    assert.equal(wrong.json.code, 'INVALID_DAILY_CLAIM');
    assert.deepEqual(await credits('daily_chartle'), []);
    assert.equal((await alicePost(claimUrl, claim)).awarded, 15);
    assert.equal((await alicePost(claimUrl, claim)).awarded, 0);
    assert.deepEqual(await credits('daily_chartle'), [15]);

    newestFirst = [brokenRecents[3], brokenRecents[2], brokenRecents[0]];
    const ordered = await alicePost(syncUrl);
    assert.deepEqual(ordered.recents.map(r => r.id), [61, 33, 7]);
    assert.deepEqual(ordered.completedChallenges.map(t => t.tierId), ['ordered']);
    assert.deepEqual((await aliceChallenge(strictId)).myCompletion.matchedRuns.map(r => r.id), [7, 33, 61]);
    assert.deepEqual(await credits('daily_sync'), [20, 20], 'Fresh sync must still earn the new day credit');
  } finally {
    Date.now = realNow;
    lxns.restore();
  }
  console.log('✓ Trusted LXNS chronology, barriers, overlapping grants, file provenance, stale replay and Beijing daily claim');

  const setPrivacy = async (player, mode) => {
    const r = await req(env, 'PATCH', '/api/leaderboard/preferences', { cookie: player.cookie, body: { mode } });
    assert.equal(r.status, 200, r.text);
  };
  const wallUrl = `/api/challenges/${ch.id}/clear-wall`;
  const publicWall = await req(env, 'GET', wallUrl);
  assert.equal(publicWall.json.entries.length, 2);
  await setPrivacy(bob, 'anonymous');
  await setPrivacy(alice, 'off');
  const masked = await req(env, 'GET', wallUrl);
  assert.equal(masked.status, 200);
  assert.equal(masked.json.entries.length, 1);
  const [anon] = masked.json.entries;
  assert.match(anon.displayName, /【匿名】$/);
  assert.equal(anon.equipped, null);
  assert.equal(anon.bestScore, null, 'Only the manually cleared, anonymous player should remain');
  assert.ok(!('userId' in anon));
  for (const hidden of [alice.user.id, bob.user.id, 'alice_dev', 'bob_dev', itemT1.id, itemT2.id]) {
    assert.ok(!masked.text.includes(hidden), 'Clear Wall leaked ' + hidden);
  }
  await setPrivacy(alice, 'public');
  await setPrivacy(bob, 'public');

  // Verify duplicate-collectible refund when Bob is also granted parallel t_aj (if Bob won itemShop in race)
  // Force-approve t_aj for winner (who already owns itemShop from shop!) to test duplicate_refund!
  const proof2 = await req(env, 'POST', '/api/challenges/proof-image', { cookie: winner.cookie, body: { data: TINY_PNG_B64, mime: 'image/png', thumbnail: TINY_PNG_B64, thumbMime: 'image/png', sourceSize: 120 } });
  const sub2 = await req(env, 'POST', `/api/challenges/${ch.id}/submissions`, { cookie: winner.cookie, body: { targetTierId: 't_aj', note: 'AJ 测试重复藏品返币', imageIds: [proof2.json.id] } });
  const beforeRefundBal = (await req(env, 'GET', '/api/collectibles/me', { cookie: winner.cookie })).json.balance;
  const rev2 = await req(env, 'POST', `/api/admin/console/challenges/submissions/${sub2.json.submission.id}/review`, { cookie: adminCookie, body: { action: 'approve', tierIds: ['t_aj'], reviewNote: 'AJ OK' } });
  assert.equal(rev2.status, 200);
  const afterRefundBal = (await req(env, 'GET', '/api/collectibles/me', { cookie: winner.cookie })).json.balance;
  assert.equal(afterRefundBal - beforeRefundBal, 60 + 50, 'Winner already owning itemShop must receive 60 tier coins + 50 duplicate_refund = +110');
  console.log('✓ 2e. Cumulative multi-tier grants, partial-order manual review, freeze/clone, Clear Wall hydration & duplicate_refund verified!');
}

// ---------------------------------------------------------------------------
// 3. Playwright Browser E2E + Multi-Viewport (320px / 390px / 1440px) Layout Check
// ---------------------------------------------------------------------------
const existingXmasId = 'xmas-prism-snow-4';
const existingXmasOldName = '星穹降雪时刻';
const existingXmasCustomName = '管理员自定义圣夜四档称号';
await DB.prepare(
  `INSERT INTO dev_collectible_items(id,type,name,description,plate_tone,fx_preset,rarity,source_tag,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)`,
).bind(
  existingXmasId,
  'site_trophy',
  existingXmasOldName,
  '圣夜课题旧底板用于改名保留样式测试',
  'gold',
  'foil-sweep',
  'epic',
  'challenge_exclusive',
  'active',
  Date.now(),
  Date.now(),
).run();
const server = http.createServer(async (nodeReq, nodeRes) => {
  try {
    const chunks = [];
    for await (const ch of nodeReq) chunks.push(ch);
    const bodyBuf = chunks.length ? Buffer.concat(chunks) : undefined;
    const h = new Headers();
    for (const [k, v] of Object.entries(nodeReq.headers)) {
      if (v !== undefined) h.set(k, Array.isArray(v) ? v.join(', ') : v);
    }
    const u = 'http://127.0.0.1:' + server.address().port + nodeReq.url;
    const init = { method: nodeReq.method, headers: h };
    if (!['GET', 'HEAD'].includes(nodeReq.method) && bodyBuf) { init.body = bodyBuf; init.duplex = 'half'; }
    const wReq = new Request(u, init);
    const wRes = await routeFetch(wReq, env);
    nodeRes.statusCode = wRes.status;
    wRes.headers.forEach((v, k) => {
      if (k.toLowerCase() === 'content-length') return;
      if (k.toLowerCase() === 'set-cookie') nodeRes.setHeader(k, v.replace(/;\s*Secure/gi, ''));
      else nodeRes.setHeader(k, v);
    });
    const ab = await wRes.arrayBuffer();
    if ((nodeReq.url === '/' || nodeReq.url === '/index.html') && wRes.headers.get('content-type')?.includes('text/html')) {
      const injected = Buffer.from(ab).toString('utf8').replace('<html lang="zh-CN">', '<html lang="zh-CN" data-deepchuni-dev="1">');
      nodeRes.end(injected);
    } else {
      nodeRes.end(Buffer.from(ab));
    }
  } catch (err) {
    nodeRes.statusCode = 500;
    nodeRes.end(String(err?.stack || err));
  }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const baseUrl = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ channel: process.env.CHROMIUM_CHANNEL || (process.platform === 'win32' ? 'chrome' : undefined), headless: true });

try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const [cName, cVal] = bob.cookie.split('=');
  await ctx.addCookies([{ name: cName, value: cVal, url: baseUrl }]);
  const page = await ctx.newPage();
  const pageErrors = [];
  page.on('pageerror', e => pageErrors.push(e.message));

  await page.goto(baseUrl + '/', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => !document.body.classList.contains('app-loading') && typeof current !== 'undefined', { timeout: 20000 });

  // Verify 9th tab 「活动与商店」 is visible on dev site and clicking it lazy-loads activity-hub
  const tabBtn = page.locator('#activityTabBtn');
  await tabBtn.waitFor({ state: 'visible' });
  await tabBtn.click();
  await page.locator('#activityPage:not([hidden])').waitFor();
  await page.waitForSelector('#activityPage .ah-topbar, #activityPage [data-ah-tab]', { timeout: 15000 });

  // Switch through all 3 sub-tabs: challenges -> shop -> vault
  for (const sub of ['challenges', 'shop', 'vault']) {
    await page.locator(`#activityPage [data-ah-tab="${sub}"]`).click();
    await page.waitForTimeout(250);
    const ov = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth));
    assert.equal(ov, 0, `Desktop 1440px ${sub} subtab must have 0 horizontal overflow`);
  }

  // Test mobile 390x844 and 320x568 zero overflow
  for (const [w, h] of [[390, 844], [320, 568]]) {
    await page.setViewportSize({ width: w, height: h });
    for (const sub of ['challenges', 'shop', 'vault']) {
      await page.locator(`#activityPage [data-ah-tab="${sub}"]`).click();
      await page.waitForTimeout(200);
      const ov = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth));
      assert.equal(ov, 0, `Mobile ${w}x${h} ${sub} subtab must have 0 horizontal overflow`);
    }
  }

  // Verify Admin Console loads both 收藏品与商店 (with 3-scale preview sandbox) and 挑战课题
  const aCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const [acName, acVal] = adminCookie.split('=');
  await aCtx.addCookies([{ name: acName, value: acVal, url: baseUrl }]);
  const aPage = await aCtx.newPage();
  aPage.on('pageerror', e => pageErrors.push('admin: ' + e.message));
  await aPage.goto(baseUrl + '/admin', { waitUntil: 'networkidle' });
  await aPage.locator('#navCollectiblesBtn:not([hidden])').waitFor({ timeout: 15000 });
  await aPage.locator('#navCollectiblesBtn').click();
  await aPage.waitForSelector('.vault-grid article[data-item="' + existingXmasId + '"]', { timeout: 15000 });

  // Admin editor: existing xmas-* item with legacy plateTone derives its xmas tone,
  // keeps xmas-studio Canvas style while renaming and renders the custom text in live preview.
  await aPage.locator('.vault-grid article[data-item="' + existingXmasId + '"] [data-edit]').click();
  await aPage.waitForFunction(id => document.querySelector('.vault-edit select[name="plateTone"]')?.value === id, `xmas-prism-snow-4`);
  const toneSelect = await aPage.evaluate(() => {
    const sel = document.querySelector('.vault-edit select[name="plateTone"]');
    const groups = [...sel.querySelectorAll('optgroup')];
    return {
      regular: [...sel.querySelectorAll(':scope > option')].map(o => o.value),
      groupLabels: groups.map(g => g.label),
      xmas: [...sel.querySelectorAll('optgroup option')].map(o => ({ value: o.value, text: o.textContent })),
    };
  });
  assert.deepEqual(toneSelect.regular, ['normal', 'copper', 'silver', 'gold', 'platina', 'rainbow', 'ultima'], 'Regular plate tones stay first');
  assert.deepEqual(toneSelect.groupLabels, ['圣夜课题 · 5 风格 × 6 档'], 'Xmas optgroup label matches');
  assert.equal(toneSelect.xmas.length, 30, 'All 30 Xmas style x tier options exist');
  assert.deepEqual(toneSelect.xmas[0], { value: 'xmas-prism-snow-1', text: '圣诞·星穹雪晶 T1 (S)' }, 'First Xmas option label');
  assert.deepEqual(toneSelect.xmas[6], { value: 'xmas-rosegold-bell-1', text: '圣诞·瑰金圣钟 T1 (S)' }, 'Rosegold Xmas style name matches XMAS_STYLES');
  assert.deepEqual(toneSelect.xmas[12], { value: 'xmas-mithril-pine-1', text: '圣诞·秘银冬松 T1 (S)' }, 'Mithril Xmas style name matches XMAS_STYLES');
  assert.deepEqual(toneSelect.xmas[18], { value: 'xmas-crimson-holly-1', text: '圣诞·绯曜碎晶 T1 (S)' }, 'Crimson Xmas style name matches XMAS_STYLES');
  assert.deepEqual(toneSelect.xmas[29], { value: 'xmas-aurora-sleigh-6', text: '圣诞·极光圣翼 T6 (全 AJ)' }, 'Last Xmas option label');

  await aPage.locator('.vault-edit input[name="name"]').fill(existingXmasCustomName);
  await aPage.waitForFunction(expected => {
    const canvases = [...document.querySelectorAll('.vault-scenes canvas.dc-st-xmas-canvas')];
    return canvases.length === 3 && canvases.every(c =>
      c.dataset.xmasText === expected &&
      c.dataset.xmasStyle === 'prism-snow' &&
      c.dataset.xmasTier === '4' &&
      c.dataset.xmasPainted === '1');
  }, existingXmasCustomName, { timeout: 10000 });
  const adminPreview = await aPage.evaluate(() => [...document.querySelectorAll('.vault-scenes .dc-site-trophy')].map(host => ({
    theme: host.dataset.trophyTheme || '',
    renderer: host.dataset.trophyRenderer || '',
    style: host.dataset.xmasStyle || '',
    tier: Number(host.dataset.xmasTier || 0),
    hasXmas: host.classList.contains('is-xmas'),
    hasPrism: host.classList.contains('is-prism'),
    text: host.querySelector('canvas.dc-st-xmas-canvas')?.dataset.xmasText || '',
    painted: host.querySelector('canvas.dc-st-xmas-canvas')?.dataset.xmasPainted === '1',
  })));
  assert.equal(adminPreview.length, 3, 'Admin live preview renders all 3 scales');
  for (const preview of adminPreview) {
    assert.equal(preview.theme, 'xmas', 'Admin preview keeps xmas theme after rename');
    assert.equal(preview.renderer, 'xmas-studio', 'Admin preview keeps xmas-studio renderer after rename');
    assert.equal(preview.style, 'prism-snow', 'Admin preview keeps prism-snow style after rename');
    assert.equal(preview.tier, 4, 'Admin preview keeps tier 4 after rename');
    assert.equal(preview.text, existingXmasCustomName, 'Admin preview renders custom rename text');
    assert.equal(preview.hasXmas, true, 'Admin preview keeps is-xmas class after rename');
    assert.equal(preview.hasPrism, false, 'Admin preview does not fall back to Prism after rename');
    assert.equal(preview.painted, true, 'Admin preview xmas canvas is painted');
  }

  await aPage.locator('.vault-edit button[type="submit"]').click();
  await aPage.waitForFunction(({ id, name }) => {
    const article = document.querySelector(`.vault-grid article[data-item="${id}"]`);
    return article && article.textContent.includes(name);
  }, { id: existingXmasId, name: existingXmasCustomName }, { timeout: 10000 });
  const savedXmasRow = await DB.prepare('SELECT name,plate_tone FROM dev_collectible_items WHERE id=?').bind(existingXmasId).first();
  assert.equal(savedXmasRow.name, existingXmasCustomName, 'Admin save persists custom xmas name');
  assert.equal(savedXmasRow.plate_tone, 'xmas-prism-snow-4', 'Admin save persists derived xmas plate tone');

  // New API-created collectible with xmas-crimson-holly-6 renders crimson-holly Tier 6 Canvas with custom text
  await aPage.evaluate(item => {
    const box = document.createElement('div');
    box.id = 'xmasNewCollectibleCheck';
    box.innerHTML = window.renderSiteTrophyHtml(item);
    document.body.appendChild(box);
  }, xmasApiItem);
  await aPage.waitForSelector('#xmasNewCollectibleCheck .dc-site-trophy[data-trophy-theme="xmas"][data-trophy-renderer="xmas-studio"][data-xmas-style="crimson-holly"][data-xmas-tier="6"] canvas.dc-st-xmas-canvas[data-xmas-painted="1"]', { timeout: 10000 });
  const newXmasRender = await aPage.evaluate(() => {
    const host = document.querySelector('#xmasNewCollectibleCheck .dc-site-trophy');
    const canvas = host?.querySelector('canvas.dc-st-xmas-canvas');
    return {
      theme: host?.dataset?.trophyTheme || '',
      renderer: host?.dataset?.trophyRenderer || '',
      style: host?.dataset?.xmasStyle || '',
      tier: Number(host?.dataset?.xmasTier || 0),
      text: canvas?.dataset?.xmasText || '',
      painted: canvas?.dataset?.xmasPainted === '1',
      hasXmas: Boolean(host?.classList?.contains('is-xmas')),
      hasPrism: Boolean(host?.classList?.contains('is-prism')),
    };
  });
  assert.equal(newXmasRender.theme, 'xmas', 'New collectible renders xmas theme');
  assert.equal(newXmasRender.renderer, 'xmas-studio', 'New collectible renders xmas-studio');
  assert.equal(newXmasRender.style, 'crimson-holly', 'New collectible renders crimson-holly style');
  assert.equal(newXmasRender.tier, 6, 'New collectible renders Tier 6');
  assert.equal(newXmasRender.text, '管理员自定义六档圣夜称号', 'New collectible renders arbitrary custom text');
  assert.equal(newXmasRender.painted, true, 'New collectible canvas is painted');
  assert.equal(newXmasRender.hasXmas, true, 'New collectible carries is-xmas class');
  assert.equal(newXmasRender.hasPrism, false, 'New collectible does not fall back to Prism');
  await aPage.evaluate(() => document.getElementById('xmasNewCollectibleCheck')?.remove());

  await aPage.locator('#navChallengesBtn').click();
  await aPage.waitForTimeout(350);
  await aCtx.close();

  assert.deepEqual(pageErrors, [], 'Zero page errors expected: ' + pageErrors.join('; '));
  console.log('✓ 3. Playwright browser E2E (320/390/1440 × 3 sub-tabs + Admin Console) passed with zero errors!');
  await ctx.close();
} finally {
  await browser.close();
  server.close();
  DB.close();
  try { rmSync(tmpDir, { recursive: true, force: true }); } catch {}
}
console.log('ALL COLLECTIBLES + SHOP + MULTI-TIER CHALLENGES TESTS PASSED!');
