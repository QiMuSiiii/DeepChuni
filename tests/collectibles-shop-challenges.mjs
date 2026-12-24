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
// 1. Feature Switch & Kill-Switch Check (prod enabled by default; ACTIVITY_ECONOMY='0' -> 404; /api/teams -> 404)
// ---------------------------------------------------------------------------
{
  const { env: prodEnv } = makeMemoryEnv('prod', { ENVIRONMENT: 'production' });
  // Kill switch hides all economy/challenge/admin routes
  const offEnv = { ...prodEnv, ACTIVITY_ECONOMY: '0' };
  for (const p of ['/api/collectibles/me', '/api/collectibles/daily-checkin', '/api/shop', '/api/challenges',
    '/api/admin/console/collectibles', '/api/admin/console/shop', '/api/admin/console/currency', '/api/admin/console/challenges']) {
    const r = await req(offEnv, 'GET', p);
    assert.equal(r.status, 404, `ACTIVITY_ECONOMY=0 must hide ${p}`);
  }
  const offSess = await req(offEnv, 'GET', '/api/session');
  assert.equal(offSess.json.activityEconomy, false, 'ACTIVITY_ECONOMY=0 must advertise activityEconomy: false');
  assert.equal(offSess.json.devEconomy, undefined, 'ACTIVITY_ECONOMY=0 must omit devEconomy');

  // Production default: Activity & Shop enabled, Teams blocked (404), non-admin blocked on admin routes
  const prodSess = await req(prodEnv, 'GET', '/api/session');
  assert.equal(prodSess.status, 200);
  assert.equal(prodSess.json.activityEconomy, true, 'Production must enable activityEconomy');
  assert.ok(prodSess.json.devEconomy, 'Production /api/session must include devEconomy');
  assert.equal(prodSess.json.devSite, undefined, 'Production must NOT set devSite');
  for (const p of ['/api/collectibles/me', '/api/shop', '/api/challenges']) {
    const r = await req(prodEnv, 'GET', p);
    assert.equal(r.status, 200, `Production must serve ${p}`);
  }
  for (const p of ['/api/teams', '/api/teams/leaderboard', '/api/teams/me']) {
    const r = await req(prodEnv, 'GET', p);
    assert.equal(r.status, 404, `Production must block ${p}`);
  }
  for (const p of ['/api/admin/console/collectibles', '/api/admin/console/shop', '/api/admin/console/currency', '/api/admin/console/challenges']) {
    const r = await req(prodEnv, 'GET', p);
    assert.equal(r.status, 401, `Unauthenticated admin ${p} must return 401`);
  }
  prodEnv.DB.close();
  console.log('✓ 1. Feature switch verified (prod enabled, kill-switch 404, /api/teams 404, admin auth enforced)');
}

// ---------------------------------------------------------------------------
// 2. Full Backend Integration (Production mode: no DEV_SITE!): Vault + Exclusivity Lock + Atomic Shop Concurrency
//    + Cumulative Multi-Tier N-Choose-K + Duplicate Refund + Anti-Import + Manual Review + Daily Check-in
// ---------------------------------------------------------------------------
const { DB, env } = makeMemoryEnv('prod-main', { ENVIRONMENT: 'production' });

const adminCookie = await adminLogin(env);
const alice = await registerUser(env, 'alice_dev');
const bob = await registerUser(env, 'bob_dev');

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
    assert.deepEqual(await credits('daily_sync'), [], 'Syncing earns no coins');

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
    assert.deepEqual(await credits('daily_sync'), [], 'Syncing earns no coins');

    // Move to 00:30 Beijing tomorrow (still yesterday in UTC). Today's
    // idempotency key must be unused so it cannot mask a replay award.
    const nextDay = new Date(now + 8 * 3600000 + 86400000).toISOString().slice(0, 10);
    const nextTime = Date.parse(nextDay + 'T00:30:00+08:00');
    Date.now = () => nextTime;
    const cached = await alicePost('/api/challenges/check');
    assert.equal(cached.scannedSources, 1);
    assert.equal(cached.totalRecents, 4);
    assert.deepEqual(cached.completedChallenges, []);
    assert.deepEqual(await credits('daily_sync'), [], 'Syncing earns no coins');
    newestFirst = null;
    const stale = await alicePost(syncUrl);
    assert.equal(stale.meta.recentsStatus, 'stale');
    assert.deepEqual(stale.recents, synced.recents);
    assert.deepEqual(stale.completedChallenges, []);
    assert.deepEqual(await credits('daily_sync'), [], 'Syncing earns no coins');
    assert.deepEqual((await credits('challenge')).sort((a, b) => a - b), [50, 120]);

    const claimUrl = '/api/collectibles/daily-claim';
    const claim = { kind: 'daily_chartle', dateKey: nextDay };
    const closed = await req(env, 'POST', claimUrl, { cookie: alice.cookie, body: claim });
    assert.equal(closed.status, 404, 'The guess reward cannot be claimed on production');
    assert.deepEqual(await credits('daily_chartle'), []);
    const devEnv = { ...env, ENVIRONMENT: 'development', DEV_SITE: '1' };
    const devClaim = (body) => req(devEnv, 'POST', claimUrl, { cookie: alice.cookie, body });
    const wrong = await devClaim({ ...claim, dateKey: new Date(nextTime).toISOString().slice(0, 10) });
    assert.equal(wrong.status, 400);
    assert.equal(wrong.json.code, 'INVALID_DAILY_CLAIM');
    assert.equal((await devClaim(claim)).json.awarded, 15);
    assert.equal((await devClaim(claim)).json.awarded, 0);
    assert.deepEqual(await credits('daily_chartle'), [15]);

    newestFirst = [brokenRecents[3], brokenRecents[2], brokenRecents[0]];
    const ordered = await alicePost(syncUrl);
    assert.deepEqual(ordered.recents.map(r => r.id), [61, 33, 7]);
    assert.deepEqual(ordered.completedChallenges.map(t => t.tierId), ['ordered']);
    assert.deepEqual((await aliceChallenge(strictId)).myCompletion.matchedRuns.map(r => r.id), [7, 33, 61]);
    assert.deepEqual(await credits('daily_sync'), [], 'Syncing earns no coins');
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

// 2f. Daily Check-in (random 2-6 企鹅币, the received amount is what every later read reports): auth required, atomic idempotency under concurrency, cross-day UTC+8 reset, admin stats
{
  // Unauthenticated check-in must be rejected
  const guestPost = await req(env, 'POST', '/api/collectibles/daily-checkin', { body: {} });
  assert.equal(guestPost.status, 401, 'Unauthenticated daily check-in must return 401');
  const guestMe = await req(env, 'GET', '/api/collectibles/me');
  assert.equal(guestMe.status, 200);
  assert.equal(guestMe.json.guest, true);
  assert.equal(guestMe.json.dailyCheckin?.checkedIn, false);
  const inRange = (n) => Number.isInteger(n) && n >= 2 && n <= 6;
  assert.equal(guestMe.json.dailyCheckin?.reward, null);
  assert.deepEqual([guestMe.json.dailyCheckin?.rewardMin, guestMe.json.dailyCheckin?.rewardMax], [2, 6]);

  const carol = await registerUser(env, 'carol_checkin');
  // Non-admin user must be denied admin endpoints
  const nonAdmin = await req(env, 'GET', '/api/admin/console/currency', { cookie: carol.cookie });
  assert.equal(nonAdmin.status, 403, 'Non-admin user must get 403 on admin currency endpoint');

  const realNow = Date.now;
  try {
    // 2026-06-15 23:55:00+08:00 (Beijing time)
    const day1Ms = Date.parse('2026-06-15T23:55:00+08:00');
    Date.now = () => day1Ms;

    const beforeMe = await req(env, 'GET', '/api/collectibles/me', { cookie: carol.cookie });
    assert.equal(beforeMe.json.balance, 0);
    assert.equal(beforeMe.json.dailyCheckin.dayKey, '2026-06-15');
    assert.equal(beforeMe.json.dailyCheckin.checkedIn, false);

    // Concurrent check-ins on the same Beijing day: only ONE should award
    const burst = await Promise.all([
      req(env, 'POST', '/api/collectibles/daily-checkin', { cookie: carol.cookie, body: {} }),
      req(env, 'POST', '/api/collectibles/daily-checkin', { cookie: carol.cookie, body: {} }),
      req(env, 'POST', '/api/collectibles/daily-checkin', { cookie: carol.cookie, body: {} })
    ]);
    assert.ok(burst.every(r => r.status === 200), 'All concurrent check-ins must respond 200');
    assert.equal(burst.filter(r => r.json.claimed === true).length, 1, 'Exactly one concurrent check-in may claim');
    const won = burst.find((r) => r.json.claimed).json, day1 = won.awarded;
    assert.ok(inRange(day1), 'Reward out of range: ' + day1);
    assert.ok(won.luck, 'A claim carries its luck line');
    assert.equal(burst.reduce((sum, r) => sum + (r.json.awarded || 0), 0), day1, 'Only one amount may be awarded on the same day');
    assert.ok(burst.every((r) => r.json.reward === day1), 'Every reply reports the amount actually received');

    // Follow-up check-in on same day is idempotent
    const dup = await req(env, 'POST', '/api/collectibles/daily-checkin', { cookie: carol.cookie, body: {} });
    assert.equal(dup.status, 200);
    assert.equal(dup.json.claimed, false);
    assert.equal(dup.json.alreadyCheckedIn, true);
    assert.equal(dup.json.checkedIn, true);
    assert.equal(dup.json.awarded, 0);
    assert.equal(dup.json.reward, day1);
    assert.equal(dup.json.balance, day1);

    const afterMe = await req(env, 'GET', '/api/collectibles/me', { cookie: carol.cookie });
    assert.equal(afterMe.json.balance, day1);
    assert.equal(afterMe.json.dailyCheckin.reward, day1);
    assert.equal(afterMe.json.dailyCheckin.checkedIn, true);
    assert.ok(afterMe.json.ledger.some(l => l.reason === 'daily_checkin' && l.delta === day1 && l.refId === '2026-06-15'));

    // Other ledger rows of the day (here 50 coins from the retired sync reward) do not affect the check-in.
    const day2Ms = Date.parse('2026-06-16T00:05:00+08:00');
    Date.now = () => day2Ms;
    await DB.prepare(`INSERT INTO dev_currency_ledger(user_id,delta,reason,ref_id,idem_key,created_at) VALUES(?,50,'daily_sync','cap-test','daily:cap-test:2026-06-16',?)`)
      .bind(carol.user.id, day2Ms).run();

    const day2Status = await req(env, 'GET', '/api/collectibles/me', { cookie: carol.cookie });
    assert.equal(day2Status.json.dailyCheckin.dayKey, '2026-06-16');
    assert.equal(day2Status.json.dailyCheckin.checkedIn, false, 'Cross-day UTC+8 must reset check-in status');

    const day2Claim = await req(env, 'POST', '/api/collectibles/daily-checkin', { cookie: carol.cookie, body: {} });
    assert.equal(day2Claim.status, 200);
    assert.equal(day2Claim.json.claimed, true);
    const day2 = day2Claim.json.awarded;
    assert.ok(inRange(day2), 'Reward out of range: ' + day2);
    assert.equal(day2Claim.json.balance, day1 + 50 + day2); // day 1, daily_sync, day 2

    // Admin currency endpoint exposes check-in stats & daily_checkin ledger entries
    const adminCur = await req(env, 'GET', '/api/admin/console/currency', { cookie: adminCookie });
    assert.equal(adminCur.status, 200);
    assert.equal(adminCur.json.checkinStats.todayDayKey, '2026-06-16');
    assert.equal(adminCur.json.checkinStats.todayCount, 1);
    assert.equal(adminCur.json.checkinStats.todayAwarded, day2);
    assert.equal(adminCur.json.checkinStats.totalCount, 2);
    assert.equal(adminCur.json.checkinStats.totalAwarded, day1 + day2);
    assert.ok(adminCur.json.recentLedger.some(l => l.reason === 'daily_checkin' && l.userId === carol.user.id));
    assert.ok(adminCur.json.recentCheckins.some(c => c.dayKey === '2026-06-16' && c.userId === carol.user.id));

    // Streak: every 7th consecutive day adds 6 once; a missed day starts again from 1.
    let balance = day2Claim.json.balance;
    const signIn = async (day, streak, bonus) => {
      Date.now = () => Date.parse(day + 'T12:00:00+08:00');
      const before = (await req(env, 'GET', '/api/collectibles/me', { cookie: carol.cookie })).json.dailyCheckin;
      assert.equal(before.streak, streak - 1, day + ': streak shown before checking in');
      const both = await Promise.all([1, 2].map(() => req(env, 'POST', '/api/collectibles/daily-checkin', { cookie: carol.cookie, body: {} })));
      const r = both.find((x) => x.json.claimed).json;
      balance += r.awarded + bonus;
      assert.deepEqual([r.streak, r.bonus], [streak, bonus], day);
      const after = (await req(env, 'GET', '/api/collectibles/me', { cookie: carol.cookie })).json;
      assert.deepEqual([after.balance, after.dailyCheckin.streak, after.dailyCheckin.bonus], [balance, streak, bonus], day);
    };
    assert.equal(day2Claim.json.streak, 2);
    for (let i = 3; i <= 14; i++) await signIn('2026-06-' + (14 + i), i, i % 7 ? 0 : 6);
    await signIn('2026-06-29', 15, 0);
    Date.now = () => Date.parse('2026-07-01T12:00:00+08:00');
    const missed = await req(env, 'POST', '/api/collectibles/daily-checkin', { cookie: carol.cookie, body: {} });
    assert.deepEqual([missed.json.streak, missed.json.bonus], [1, 0], 'A missed day restarts the streak');
    balance += missed.json.awarded;
    await signIn('2026-07-02', 2, 0);
  } finally {
    Date.now = realNow;
  }
  console.log('✓ 2f. Daily check-in (random 2-6, atomic/idempotent, UTC+8 cross-day, admin stats) verified!');
}

// ---------------------------------------------------------------------------
// 3. Playwright Browser E2E + Multi-Viewport (320px / 390px / 1440px) Layout Check
// ---------------------------------------------------------------------------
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
    nodeRes.end(Buffer.from(ab));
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

  // Verify prod mode has NO dev badge / NO isDevSite leak, yet shows 「活动与商店」
  assert.equal(await page.evaluate(() => Boolean(typeof isDevSite === 'function' && isDevSite())), false, 'Prod mode must keep isDevSite() === false');
  assert.equal(await page.locator('#devSiteBadge').count(), 0, 'Prod mode must not show DEV badge');

  // Verify 9th tab 「活动与商店」 is visible on prod site and clicking it lazy-loads activity-hub
  const tabBtn = page.locator('#activityTabBtn');
  await tabBtn.waitFor({ state: 'visible' });
  await tabBtn.click();
  await page.locator('#activityPage:not([hidden])').waitFor();
  await page.waitForSelector('#activityPage .ah-topbar, #activityPage [data-ah-tab]', { timeout: 15000 });

  const subtabMeta = await page.locator('#activityPage [data-ah-tab]').evaluateAll(els => els.map(e => [e.dataset.ahTab, e.textContent.trim()]));
  assert.deepEqual(subtabMeta, [
    ['challenges', '挑战课题'],
    ['shop', '商店'],
    ['vault', '我的站内收藏品'],
    ['daily', '每日任务']
  ], 'Prod Activity Hub must expose exactly the 4 authorized sub-tabs with no teams');

  // Switch through all 4 sub-tabs: challenges -> shop -> vault -> daily
  for (const sub of ['challenges', 'shop', 'vault', 'daily']) {
    await page.locator(`#activityPage [data-ah-tab="${sub}"]`).click();
    await page.waitForTimeout(250);
    const ov = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth));
    assert.equal(ov, 0, `Desktop 1440px ${sub} subtab must have 0 horizontal overflow`);
  }

  // Test mobile 390x844 and 320x568 zero overflow
  for (const [w, h] of [[390, 844], [320, 568]]) {
    await page.setViewportSize({ width: w, height: h });
    for (const sub of ['challenges', 'shop', 'vault', 'daily']) {
      await page.locator(`#activityPage [data-ah-tab="${sub}"]`).click();
      await page.waitForTimeout(200);
      const ov = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth));
      assert.equal(ov, 0, `Mobile ${w}x${h} ${sub} subtab must have 0 horizontal overflow`);
    }
  }

  // Verify Admin Console loads both 收藏品与商店 (with 3-scale preview sandbox, batch import + check-in stats) and 挑战课题 in prod mode
  for (const tone of ['shop-cg-01', 'shop-cg-30', 'shop-gm-01', 'shop-gm-30']) {
    const okTone = await req(env, 'POST', '/api/admin/console/collectibles', {
      cookie: adminCookie,
      body: { type: 'site_trophy', name: '校验_' + tone, plateTone: tone, rarity: 'rare', sourceTag: 'shop', fxPreset: 'foil-sweep' }
    });
    assert.equal(okTone.status, 201, `${tone} must be accepted by isValidPlateTone: ${okTone.text}`);
  }
  for (const badTone of ['shop-cg-00', 'shop-cg-31', 'shop-gm-00', 'shop-gm-31']) {
    const badRes = await req(env, 'POST', '/api/admin/console/collectibles', {
      cookie: adminCookie,
      body: { type: 'site_trophy', name: '非法_' + badTone, plateTone: badTone, rarity: 'common', sourceTag: 'shop', fxPreset: 'none' }
    });
    assert.equal(badRes.status, 400, `${badTone} must be rejected by isValidPlateTone`);
  }

  const listingsBeforeBatch = (await req(env, 'GET', '/api/admin/console/shop', { cookie: adminCookie })).json.listings.length;
  const aCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const [acName, acVal] = adminCookie.split('=');
  await aCtx.addCookies([{ name: acName, value: acVal, url: baseUrl }]);
  const aPage = await aCtx.newPage();
  aPage.on('pageerror', e => pageErrors.push('admin: ' + e.message));
  await aPage.goto(baseUrl + '/admin', { waitUntil: 'networkidle' });
  await aPage.locator('#navCollectiblesBtn:not([hidden])').waitFor({ timeout: 15000 });
  assert.doesNotMatch(await aPage.locator('.environment').innerText(), /测试站/, 'Prod admin must not show dev-site banner');
  await aPage.locator('#navCollectiblesBtn').click();
  await aPage.locator('[data-batch-import]').waitFor({ timeout: 10000 });

  // E2E batch import: 3 new items (1 shop-cg title + 1 shop-gm title + 1 PNG avatar) + 1 duplicate (shop-cg-01) -> skips duplicate, imports 3 into vault only (0 new shop listings)
  const batchPackJson = JSON.stringify({
    format: 'DeepChuni.CollectiblePack.1',
    packName: '批量导入测试包',
    items: [
      { type: 'site_trophy', name: '校验_shop-cg-01', plateTone: 'shop-cg-01', rarity: 'rare', sourceTag: 'shop', fxPreset: 'foil-sweep', description: '应自动跳过' },
      { type: 'site_trophy', name: '至尊無上·神話再臨', plateTone: 'shop-cg-27', rarity: 'legendary', sourceTag: 'shop', fxPreset: 'holo-prism', description: '金龙白虎' },
      { type: 'site_trophy', name: '苍穹晶界 · 跨世代巡礼', plateTone: 'shop-gm-24', rarity: 'legendary', sourceTag: 'shop', fxPreset: 'holo-prism', description: '五色棱镜' },
      { type: 'avatar', name: '批量导入测试头像', rarity: 'common', sourceTag: 'shop', fxPreset: 'none', description: '测试贴图上传', dataUrl: TINY_PNG_DATAURL }
    ]
  });
  await aPage.locator('[data-batch-file]').setInputFiles({
    name: 'test-pack.json',
    mimeType: 'application/json',
    buffer: Buffer.from(batchPackJson, 'utf8')
  });
  await aPage.locator('.vault-batch-note').waitFor({ timeout: 10000 });
  const batchNote = await aPage.locator('.vault-batch-note').innerText();
  assert.match(batchNote, /待入库\s*3\s*件/, 'batch modal must show 3 pending items: ' + batchNote);
  assert.match(batchNote, /跳过\s*1\s*件/, 'batch modal must skip 1 existing duplicate: ' + batchNote);
  await aPage.locator('[data-batch-start]').click();
  await aPage.waitForFunction(() => (document.querySelector('.vault-batch-status')?.textContent || '').includes('入库完成：成功 3 件'), { timeout: 15000 });
  await aPage.locator('.vault-dialog .dialog-heading button').click();

  const afterVault = (await req(env, 'GET', '/api/admin/console/collectibles', { cookie: adminCookie })).json.items;
  assert.ok(afterVault.some(i => i.plateTone === 'shop-cg-27' && i.name === '至尊無上·神話再臨'), 'shop-cg-27 imported into vault');
  assert.ok(afterVault.some(i => i.plateTone === 'shop-gm-24' && i.name === '苍穹晶界 · 跨世代巡礼'), 'shop-gm-24 imported into vault');
  assert.ok(afterVault.some(i => i.type === 'avatar' && i.name === '批量导入测试头像' && i.assetId), 'avatar image uploaded & imported into vault');
  const listingsAfterBatch = (await req(env, 'GET', '/api/admin/console/shop', { cookie: adminCookie })).json.listings.length;
  assert.equal(listingsAfterBatch, listingsBeforeBatch, 'Batch import must NEVER auto-publish to shop listings');

  await aPage.locator('[data-vault-tab="currency"]').click();
  await aPage.locator('#adminCheckinSummaryPanel').waitFor({ timeout: 10000 });
  await aPage.locator('#navChallengesBtn').click();
  await aPage.waitForTimeout(350);
  await aCtx.close();

  assert.deepEqual(pageErrors, [], 'Zero page errors expected: ' + pageErrors.join('; '));
  console.log('✓ 3. Playwright browser E2E (320/390/1440 × 4 sub-tabs + Prod Admin Console) passed with zero errors!');
  await ctx.close();
} finally {
  await browser.close();
  server.close();
  DB.close();
  try { rmSync(tmpDir, { recursive: true, force: true }); } catch {}
}
console.log('ALL COLLECTIBLES + SHOP + MULTI-TIER CHALLENGES TESTS PASSED!');
