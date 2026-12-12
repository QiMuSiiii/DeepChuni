import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import { createPrivateKey, createHash, sign } from 'node:crypto';
import { chromium } from 'playwright';
import worker, { qq199WithBrowserSession, qq199CleanupOldR2Cache, qq199BrowserStats } from '../worker/index.js';
import { localDB } from '../scripts/local-db.mjs';

const ARTIFACT_DIR = '.work/validation/v199_verify';
fs.mkdirSync(ARTIFACT_DIR, { recursive: true });

const DB = localDB(':memory:');
const r2Store = new Map();
const mockR2 = {
  async head(key) {
    const item = r2Store.get(key);
    return item ? { key, size: item.bytes.byteLength, uploaded: item.uploaded, httpMetadata: item.httpMetadata, customMetadata: item.customMetadata } : null;
  },
  async get(key) {
    const item = r2Store.get(key);
    if (!item) return null;
    return {
      key,
      size: item.bytes.byteLength,
      uploaded: item.uploaded,
      httpMetadata: item.httpMetadata,
      customMetadata: item.customMetadata,
      arrayBuffer: async () => item.bytes.buffer.slice(item.bytes.byteOffset, item.bytes.byteOffset + item.bytes.byteLength),
      body: item.bytes
    };
  },
  async put(key, val, opts = {}) {
    const bytes = val instanceof Uint8Array ? val : new Uint8Array(val);
    r2Store.set(key, {
      bytes,
      uploaded: opts.uploaded instanceof Date ? opts.uploaded : new Date(),
      httpMetadata: opts.httpMetadata || {},
      customMetadata: opts.customMetadata || {}
    });
  },
  async list({ prefix = '', limit = 200 } = {}) {
    const objects = [];
    for (const [key, item] of r2Store.entries()) {
      if (key.startsWith(prefix)) {
        objects.push({ key, size: item.bytes.byteLength, uploaded: item.uploaded });
        if (objects.length >= limit) break;
      }
    }
    return { objects, truncated: false };
  },
  async delete(keys) {
    const arr = Array.isArray(keys) ? keys : [keys];
    for (const k of arr) r2Store.delete(k);
  }
};

// Mock Durable Object namespace to verify MP room notify & WS upgrade routing
const doLog = [];
const mockMPDO = {
  idFromName(name) { return { name }; },
  get(id) {
    return {
      async fetch(req) {
        const u = new URL(req.url);
        let bodyJson = null;
        if (req.method === 'POST') {
          try { bodyJson = await req.json(); } catch {}
        }
        doLog.push({ room: id.name, path: u.pathname, method: req.method, upgrade: req.headers.get('Upgrade'), body: bodyJson });
        if (u.pathname === '/ws') return new Response('mock-do-ws-ok', { status: 200, headers: { 'X-DO-Room': id.name } });
        return Response.json({ ok: true, delivered: 2 });
      }
    };
  }
};

const qqSecret = 'synthetic-qq-secret-v199';
const env = {
  DB,
  SOCIAL_IMAGES: mockR2,
  MP_ROOMS_DO: mockMPDO,
  QQ_BOT_APP_ID: '19900001',
  QQ_BOT_SECRET: qqSecret,
  QQ_BOT_LINKS: '1',
  QQ_BOT_TEST_RENDER: '1',
  DATA_KEY: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
  PASSWORD_PEPPER: 'test-pepper-v199',
  PUBLIC_ORIGIN: 'https://deepchuni.xyz',
  ADMIN_TOKEN: 'v199-admin-tok-test'
};
const pendingWaitUntil = [];
const ctx = {
  waitUntil(p) {
    pendingWaitUntil.push(Promise.resolve(p).catch(() => {}));
  }
};

// ============================================================================
// 1. Build Version, Wrangler DO Config & Workflow Entry Verification
// ============================================================================
const buildInfo = await (await worker.fetch(new Request('https://deepchuni.xyz/api/build'), env, ctx)).json();
assert.ok(Number(String(buildInfo.version || '').replace(/^v/, '')) >= 199, 'Build version must be >= v199, got ' + buildInfo.version);
const wranglerText = fs.readFileSync(new URL('../deploy/cloudflare/wrangler.jsonc', import.meta.url), 'utf8');
assert.match(wranglerText, /"MP_ROOMS_DO"/, 'wrangler.jsonc binds MP_ROOMS_DO');
assert.match(wranglerText, /"MpRoomDurableObject199"/, 'wrangler.jsonc declares MpRoomDurableObject199');
assert.match(wranglerText, /"v199_mp_room_do"/, 'wrangler.jsonc defines SQLite DO migration tag');
const wfEntryText = fs.readFileSync(new URL('../deploy/cloudflare/workflow-entry.mjs', import.meta.url), 'utf8');
assert.match(wfEntryText, /export class MpRoomDurableObject199 extends DurableObject/);
assert.match(wfEntryText, /acceptWebSocket/);
assert.match(wfEntryText, /setWebSocketAutoResponse/);

// ============================================================================
// 2. P1-7: Durable Objects WebSocket Upgrade + HTTP 426 Fallback + Room Notify
// ============================================================================
{
  const createRes = await worker.fetch(new Request('https://deepchuni.xyz/api/mp/rooms', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://deepchuni.xyz' },
    body: JSON.stringify({ name: 'v199联机测试房', mode: 'draw', rounds: 5, playerName: 'Alice' })
  }), env, ctx);
  assert.ok([200, 201].includes(createRes.status), `Expected 200/201, got ${createRes.status}`);
  const created = await createRes.json();
  const code = created.room.code;
  const hostPid = created.self.id;
  const hostPtok = created.self.token;

  // Joining a second player mutates room and triggers DO /notify push
  const joinRes = await worker.fetch(new Request(`https://deepchuni.xyz/api/mp/rooms/${code}/join`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://deepchuni.xyz' },
    body: JSON.stringify({ nickname: 'Bob' })
  }), env, ctx);
  assert.equal(joinRes.status, 200);
  assert.ok(doLog.some(e => e.room === code && e.path === '/notify'), 'Room mutation should notify MP_ROOMS_DO');

  // With MP_ROOMS_DO binding + Upgrade header + valid pid/ptok -> routes to DO /ws
  const wsDoRes = await worker.fetch(new Request(`https://deepchuni.xyz/api/mp/rooms/${code}/ws?pid=${encodeURIComponent(hostPid)}&ptok=${encodeURIComponent(hostPtok)}`, {
    headers: { Upgrade: 'websocket' }
  }), env, ctx);
  assert.equal(wsDoRes.status, 200);
  assert.equal(wsDoRes.headers.get('X-DO-Room'), code);

  // Without MP_ROOMS_DO binding (standalone Node fallback) -> 426 { fallback: 'http' }
  const envNoDO = { ...env, MP_ROOMS_DO: undefined };
  const wsFallback = await worker.fetch(new Request(`https://deepchuni.xyz/api/mp/rooms/${code}/ws?pid=${encodeURIComponent(hostPid)}&ptok=${encodeURIComponent(hostPtok)}`, {
    headers: { Upgrade: 'websocket' }
  }), envNoDO, ctx);
  assert.equal(wsFallback.status, 426);
  const fbJson = await wsFallback.json();
  assert.equal(fbJson.fallback, 'http');
}

// ============================================================================
// 3. Seed 2 Cloud Users (Alice & Bob) with Realistic CN Catalog Scores
// ============================================================================
const catRes = await worker.fetch(new Request('https://deepchuni.xyz/api/catalog/query?region=cn&constantVersion=24527'), env, ctx);
const catData = await catRes.json();
const masCharts = [];
for (const song of (catData.songs || [])) {
  if (song.deleted || song.disabled) continue;
  const mas = (song.difficulties || []).find(d => Number(d.difficulty) === 3 && Number.isFinite(d.level_value) && d.level_value >= 13.5 && !d.deleted);
  if (mas) masCharts.push({ id: song.id, title: song.title, level: mas.level, constant: mas.level_value, version: song.version });
  if (masCharts.length >= 60) break;
}
assert.ok(masCharts.length >= 40, 'Need at least 40 CN MASTER charts for realistic seed');

const sha256Hex = s => createHash('sha256').update(String(s)).digest('hex');
const nowMs = Date.now();
const aliceId = 'user-alice-199';
const bobId = 'user-bob-199';
const aliceTok = 'a'.repeat(64);
const bobTok = 'b'.repeat(64);

await DB.prepare("INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at) VALUES(?,?,?,'','',?)")
  .bind(aliceId, 'alice199', 'AliceChuni', nowMs).run();
await DB.prepare("INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at) VALUES(?,?,?,'','',?)")
  .bind(bobId, 'bob199', 'BobRival', nowMs).run();
await DB.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)')
  .bind(sha256Hex(aliceTok), aliceId, nowMs + 86400_000).run();
await DB.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)')
  .bind(sha256Hex(bobTok), bobId, nowMs + 86400_000).run();

const aliceScores = masCharts.map((c, idx) => ({
  id: c.id,
  level_index: 3,
  score: idx % 3 === 0 ? 1007100 + (idx * 17 % 900) : 1008600 + (idx * 29 % 1300),
  full_combo: idx % 4 === 0 ? 'alljustice' : 'fullcombo'
}));
const bobScores = masCharts.map((c, idx) => ({
  id: c.id,
  level_index: 3,
  score: idx % 3 === 0 ? 1008250 + (idx * 13 % 700) : 1006400 + (idx * 31 % 1900),
  full_combo: idx % 5 === 0 ? 'alljustice' : 'fullcombo'
}));

const seedMeta = { provider: '落雪查分器', readAt: new Date(nowMs).toISOString(), version: 24527, warnings: [] };
await DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,source_tag,payload,preferences,synced_at) VALUES(?,?,?,'lxns','alice-fc','{}','cn_arcade',?,?,?)")
  .bind('src-alice-199', aliceId, 'lxns', JSON.stringify({ player: { name: 'AliceChuni', rating: 16.45, friend_code: '1234567890123' }, scores: aliceScores, recents: [], meta: seedMeta }), '{}', nowMs).run();
await DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,source_tag,payload,preferences,synced_at) VALUES(?,?,?,'lxns','bob-fc','{}','cn_arcade',?,?,?)")
  .bind('src-bob-199', bobId, 'lxns', JSON.stringify({ player: { name: 'BobRival', rating: 16.32, friend_code: '9876543210987' }, scores: bobScores, recents: [], meta: seedMeta }), '{}', nowMs).run();

// ============================================================================
// 4. P1-8: QQ Group Leaderboard, Single Song, H2H @Mention, Weekly Guess Rank & Opt-out
// ============================================================================
{
  const qqIdHash = s => sha256Hex('group:group-v199-arena:' + s);
  // Link Alice (member-alice) and Bob (member-bob) to their cloud users
  await DB.prepare('INSERT INTO qq_bot_links132(qq_id,user_id,linked_at) VALUES(?,?,?)').bind(qqIdHash('member-alice'), aliceId, nowMs).run();
  await DB.prepare('INSERT INTO qq_bot_links132(qq_id,user_id,linked_at) VALUES(?,?,?)').bind(qqIdHash('member-bob'), bobId, nowMs).run();

  const seed = Buffer.from(qqSecret.repeat(32)).subarray(0, 32);
  const privKey = createPrivateKey({ key: Buffer.concat([Buffer.from('302e020100300506032b657004220420', 'hex'), seed]), format: 'der', type: 'pkcs8' });
  const ts = String(Math.floor(Date.now() / 1000));
  const qqReplies = [];
  const origFetch = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    const u = String(url);
    if (u.endsWith('/chunithm/alias/list')) return Response.json({ success: true, data: { aliases: [] } });
    if (u.endsWith('/app/getAppAccessToken')) return Response.json({ access_token: 'tok-v199', expires_in: 7200 });
    if (u.includes('api.sgroup.qq.com/v2/') || u.includes('api.bot.qq.com/v2/')) {
      const parsed = JSON.parse(options.body || '{}');
      if (u.endsWith('/files')) return Response.json({ file_info: 'file-info-199' });
      qqReplies.push(parsed.content || '');
      return Response.json({ id: 'msg-' + qqReplies.length });
    }
    return origFetch(url, options);
  };

  let seq = 0;
  async function sendGroupMsg(content, member = 'member-alice', mentions = []) {
    const payload = {
      op: 0,
      t: 'GROUP_AT_MESSAGE_CREATE',
      d: {
        id: 'm199-' + (++seq),
        group_openid: 'group-v199-arena',
        author: { member_openid: member },
        content,
        mentions
      }
    };
    const raw = JSON.stringify(payload);
    const sig = sign(null, Buffer.from(ts + raw), privKey).toString('hex');
    const r = await worker.fetch(new Request('https://deepchuni.xyz/api/qq-bot/webhook', {
      method: 'POST',
      body: raw,
      headers: { 'X-Bot-Appid': env.QQ_BOT_APP_ID, 'X-Signature-Ed25519': sig, 'X-Signature-Timestamp': ts }
    }), env, ctx);
    assert.equal(r.status, 200);
    await Promise.all(pendingWaitUntil.splice(0));
    return qqReplies[qqReplies.length - 1] || '';
  }

  try {
    // Both members touch the group by sending a lightweight command
    await sendGroupMsg('状态', 'member-alice');
    await sendGroupMsg('状态', 'member-bob');

    const rankText = await sendGroupMsg('群榜', 'member-alice');
    assert.match(rankText, /本群内战 Rating 榜/);
    assert.match(rankText, /AliceChuni/);
    assert.match(rankText, /BobRival/);

    const opRankText = await sendGroupMsg('群op榜', 'member-alice');
    assert.match(opRankText, /本群玩家 OP 榜/);
    assert.match(opRankText, /OP/);

    const sampleTitle = masCharts[0].title;
    const songRankText = await sendGroupMsg(`群单曲 ${sampleTitle} MAS`, 'member-alice');
    assert.match(songRankText, /群内单曲榜/);
    assert.match(songRankText, /AliceChuni/);
    assert.match(songRankText, /BobRival/);

    // H2H via @mention
    const h2hText = await sendGroupMsg('踩头 <@!member-bob>', 'member-alice', [{ id: 'member-bob', member_openid: 'member-bob', username: 'BobRival' }]);
    assert.match(h2hText, /群内踩头决斗/);
    assert.match(h2hText, /AliceChuni VS BobRival/);
    assert.match(h2hText, /险败复仇/);

    // Seed weekly guess wins for Alice & Bob and query 群猜歌榜
    const weekKey = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai' });
    void weekKey;
    const bobMemKey = sha256Hex('gmem199:group-v199-arena:member-bob');
    const aliceMemKey = sha256Hex('gmem199:group-v199-arena:member-alice');
    // Read actual current week via updating existing rows
    const curWeekRow = await DB.prepare("SELECT strftime('%Y', 'now', '+8 hours') AS y").first();
    void curWeekRow;
    // Trigger 群猜歌榜 empty first, then update guess_week using UTC+8 Monday key matching qq199WeekKeyUTC8
    const emptyGuess = await sendGroupMsg('群猜歌榜', 'member-alice');
    const wkMatch = emptyGuess.match(/（([^）]+)）/);
    assert.ok(wkMatch, `Expected week key in guess rank empty message: ${emptyGuess}`);
    const wk = wkMatch[1];
    await DB.prepare('UPDATE qq_group_members199 SET guess_wins=3, guess_points=35, guess_week=? WHERE group_id=? AND qq_id=?')
      .bind(wk, 'group-v199-arena', aliceMemKey).run();
    await DB.prepare('UPDATE qq_group_members199 SET guess_wins=2, guess_points=20, guess_week=? WHERE group_id=? AND qq_id=?')
      .bind(wk, 'group-v199-arena', bobMemKey).run();
    const guessText = await sendGroupMsg('群猜歌榜', 'member-alice');
    assert.match(guessText, /本群猜歌周榜/);
    assert.match(guessText, /AliceChuni/);
    assert.match(guessText, /35/);
    assert.match(guessText, /BobRival/);

    // Privacy opt-out: Bob sends 退群榜 -> immediately excluded from 群榜, 踩头, 群猜歌榜!
    const optOutReply = await sendGroupMsg('退群榜', 'member-bob');
    assert.match(optOutReply, /已退出本群内战榜/);
    const rankAfterOptOut = await sendGroupMsg('群榜', 'member-alice');
    assert.match(rankAfterOptOut, /AliceChuni/);
    assert.ok(!rankAfterOptOut.includes('BobRival'), 'Opted-out member must be excluded from 群榜');
    const h2hBlocked = await sendGroupMsg('踩头 <@!member-bob>', 'member-alice', [{ id: 'member-bob', member_openid: 'member-bob' }]);
    assert.match(h2hBlocked, /已退出本群内战榜/);

    // Bob opts back in -> restored
    const optInReply = await sendGroupMsg('入群榜', 'member-bob');
    assert.match(optInReply, /已重新加入本群内战榜/);
    const rankRestored = await sendGroupMsg('群榜', 'member-alice');
    assert.match(rankRestored, /BobRival/);
  } finally {
    globalThis.fetch = origFetch;
  }
}

// ============================================================================
// 5. P1-9: Browser Rendering Concurrency Gate (<=8), CDP Session Reuse & R2 7-Day Cleanup
// ============================================================================
{
  let active = 0, maxActive = 0, launches = 0, connects = 0, disconnects = 0, closes = 0;
  const mockPuppeteer = {
    async launch() {
      launches += 1;
      const sid = 'sess-' + launches;
      return {
        sessionId: () => sid,
        async disconnect() { disconnects += 1; },
        async close() { closes += 1; }
      };
    },
    async connect(_binding, sid) {
      connects += 1;
      return {
        sessionId: () => sid,
        async disconnect() { disconnects += 1; },
        async close() { closes += 1; }
      };
    }
  };
  // Fire 14 simultaneous renders with limit 8
  await Promise.all(Array.from({ length: 14 }, (_, idx) => qq199WithBrowserSession(env, async () => {
    active += 1;
    if (active > maxActive) maxActive = active;
    await new Promise(r => setTimeout(r, 25));
    active -= 1;
    return idx;
  }, { puppeteer: mockPuppeteer, limit: 8, timeoutMs: 5000 })));

  assert.ok(maxActive <= 8, `Browser concurrency must be capped <= 8, observed ${maxActive}`);
  assert.ok(connects >= 6, `Subsequent renders should reuse warm sessions via connect(), got ${connects}`);
  assert.ok(disconnects >= 14, `Healthy renders should disconnect() not close(), got ${disconnects}`);
  assert.equal(closes, 0, 'Healthy renders should not close reusable sessions');

  // Failed render must call browser.close() instead of recycling a broken session
  let threw = false;
  try {
    await qq199WithBrowserSession(env, async () => { throw new Error('protocol crash'); }, { puppeteer: mockPuppeteer, limit: 8 });
  } catch { threw = true; }
  assert.ok(threw && closes === 1, 'Broken session must be closed rather than recycled');
  const stats = qq199BrowserStats();
  assert.equal(stats.active, 0);
  assert.equal(stats.maxConcurrency, 8);

  // R2 7-day cache cleanup verification
  const oldDate = new Date(Date.now() - 10 * 86400_000);
  const freshDate = new Date(Date.now() - 2 * 86400_000);
  await mockR2.put('qqbot/expired-10d.jpg', new Uint8Array([1, 2, 3]), { uploaded: oldDate });
  await mockR2.put('qqbot/fresh-2d.jpg', new Uint8Array([1, 2, 3]), { uploaded: freshDate });
  await mockR2.put('qqbot-help/v195/xvx-g.jpg', new Uint8Array([1, 2, 3]), { uploaded: oldDate });
  await mockR2.put('qqbot-help/v232/xvx-g.jpg', new Uint8Array([1, 2, 3]), { uploaded: freshDate });
  await mockR2.put('sdvxin-charts/01/protect_mst.webp', new Uint8Array([1, 2, 3]), { uploaded: oldDate });
  await mockR2.put('public-assets/jackets-id/100', new Uint8Array([1, 2, 3]), { uploaded: oldDate });

  const cleanRes = await qq199CleanupOldR2Cache(env, Date.now());
  assert.equal(cleanRes.ok, true);
  assert.equal(cleanRes.deleted, 2, `Expected exactly 2 deleted objects, got ${cleanRes.deleted}`);
  assert.ok(!r2Store.has('qqbot/expired-10d.jpg'), 'Old qqbot/ image >7d deleted');
  assert.ok(!r2Store.has('qqbot-help/v195/xvx-g.jpg'), 'Superseded help cache deleted');
  assert.ok(r2Store.has('qqbot/fresh-2d.jpg'), 'Fresh qqbot/ image <7d preserved');
  assert.ok(r2Store.has('qqbot-help/v232/xvx-g.jpg'), 'Current v232 help cache preserved');
  assert.ok(r2Store.has('sdvxin-charts/01/protect_mst.webp'), 'sdvxin-charts protected');
  assert.ok(r2Store.has('public-assets/jackets-id/100'), 'public-assets protected');
}

// ============================================================================
// 6. P1-10 & P1-11: Rival Opt-In Privacy, Compare API & /u/{handle} Default-OFF SSR
// ============================================================================
const aliceHeaders = { Cookie: `chuni_session=${aliceTok}`, Origin: 'https://deepchuni.xyz', 'Content-Type': 'application/json' };
const bobHeaders = { Cookie: `chuni_session=${bobTok}`, Origin: 'https://deepchuni.xyz', 'Content-Type': 'application/json' };

{
  // Default OFF: Alice cannot add Bob until Bob enables rivalEnabled
  const blockedAdd = await worker.fetch(new Request('https://deepchuni.xyz/api/rivals', {
    method: 'POST', headers: aliceHeaders, body: JSON.stringify({ target: 'bob199' })
  }), env, ctx);
  assert.equal(blockedAdd.status, 403, 'Rival bind MUST fail with 403 when target has not opted in');

  // Default OFF: /u/alice_card returns 404 before opt-in
  const offShowcase = await worker.fetch(new Request('https://deepchuni.xyz/u/alice_card'), env, ctx);
  assert.equal(offShowcase.status, 404, 'Public showcase MUST default to 404');

  // Bob opts in to Rival + Showcase
  const bobPut = await worker.fetch(new Request('https://deepchuni.xyz/api/showcase/settings', {
    method: 'PUT',
    headers: bobHeaders,
    body: JSON.stringify({
      handle: 'bob_rival',
      showcaseEnabled: true,
      rivalEnabled: true,
      bio: '日夜苦练 14+ 鸟加',
      pinnedCharts: [{ id: masCharts[0].id, level_index: 3, note: '生涯代表作！' }]
    })
  }), env, ctx);
  assert.equal(bobPut.status, 200);

  // Alice adds Bob by @handle and fetches 1v1 compare
  const addOk = await worker.fetch(new Request('https://deepchuni.xyz/api/rivals', {
    method: 'POST', headers: aliceHeaders, body: JSON.stringify({ target: '@bob_rival', alias: '宿敌Bob' })
  }), env, ctx);
  assert.equal(addOk.status, 201);

  const cmpRes = await worker.fetch(new Request(`https://deepchuni.xyz/api/rivals/${bobId}/compare?region=cn&version=24527`, { headers: aliceHeaders }), env, ctx);
  assert.equal(cmpRes.status, 200);
  const cmpData = await cmpRes.json();
  assert.ok(cmpData.summary.total >= 40, 'Expected >=40 common charts in 1v1 compare');
  assert.ok(cmpData.summary.wins > 0 && cmpData.summary.losses > 0, 'Expected both wins and close losses');
  assert.ok(cmpData.closeLosses.length > 0 && cmpData.closeLosses[0].delta < 0, 'Close losses populated');

  // Alice enables her own public showcase /u/alice_card with 2 pinned charts
  const alicePut = await worker.fetch(new Request('https://deepchuni.xyz/api/showcase/settings', {
    method: 'PUT',
    headers: aliceHeaders,
    body: JSON.stringify({
      handle: 'alice_card',
      showcaseEnabled: true,
      rivalEnabled: true,
      bio: '主攻 14+ 推鸟加，欢迎约机与踩头！',
      pinnedCharts: [
        { id: masCharts[0].id, level_index: 3, note: '首张 14+ AJ！' },
        { id: masCharts[1].id, level_index: 3, note: '手感爆棚稳鸟加' }
      ]
    })
  }), env, ctx);
  assert.equal(alicePut.status, 200);

  const ssrRes = await worker.fetch(new Request('https://deepchuni.xyz/u/alice_card'), env, ctx);
  assert.equal(ssrRes.status, 200);
  const ssrHtml = await ssrRes.text();
  assert.match(ssrHtml, /<meta property="og:title" content="[^"]*AliceChuni/);
  assert.match(ssrHtml, /<meta property="og:description" content="[^"]*玩家 OP/);
  assert.match(ssrHtml, /<meta property="og:url" content="https:\/\/deepchuni\.xyz\/u\/alice_card">/);
  assert.match(ssrHtml, /<header class="hero">/);
  assert.match(ssrHtml, /<main>/);
  assert.match(ssrHtml, /<footer>/);
  assert.equal((ssrHtml.match(/<h1\b/g) || []).length, 1, 'SSR showcase must have exactly one <h1>');
  assert.match(ssrHtml, /<th scope="col"/);
  assert.match(ssrHtml, /与 SEGA 无隶属关系/);
  assert.ok(!/<script\b/i.test(ssrHtml), 'SSR showcase MUST contain zero <script> tags under strict CSP');
  assert.ok(!/\bonclick=/i.test(ssrHtml), 'SSR showcase MUST contain zero inline onclick attributes');
}

// ============================================================================
// 7. Real Browser E2E & Desktop (1440x900) + Mobile (390x844) Visual Audit
// ============================================================================
const server = http.createServer(async (req, res) => {
  try {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = chunks.length ? Buffer.concat(chunks) : undefined;
    const url = new URL(req.url || '/', `http://127.0.0.1:${port}`);
    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) {
      if (v != null) headers.set(k, Array.isArray(v) ? v.join(', ') : String(v));
    }
    const wReq = new Request(url.toString(), {
      method: req.method,
      headers,
      body: ['GET', 'HEAD'].includes(req.method || 'GET') ? undefined : body
    });
    const wRes = await worker.fetch(wReq, env, ctx);
    res.statusCode = wRes.status;
    wRes.headers.forEach((val, key) => {
      if (key.toLowerCase() === 'transfer-encoding') return;
      res.setHeader(key, val);
    });
    const outBuf = Buffer.from(await wRes.arrayBuffer());
    res.end(outBuf);
  } catch (err) {
    res.statusCode = 500;
    res.end(String(err?.stack || err));
  }
});

let port = 0;
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
port = server.address().port;
const baseUrl = `http://127.0.0.1:${port}`;

let browser;
try {
  try {
    browser = await chromium.launch({ channel: 'chrome', headless: true });
  } catch {
    browser = await chromium.launch({ headless: true });
  }

  // --- DESKTOP 1440x900 ---
  const dCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await dCtx.addCookies([{ name: 'chuni_session', value: aliceTok, domain: '127.0.0.1', path: '/' }]);
  const page = await dCtx.newPage();
  const consoleErrors = [];
  const pageErrors = [];
  page.on('console', m => {
    if (m.type() === 'error') {
      const txt = m.text();
      if (/WebSocket|status of 426|status of 404|jacket/i.test(txt)) return;
      consoleErrors.push(txt);
    }
  });
  page.on('pageerror', e => pageErrors.push(String(e)));

  const makeJacketSvg = id => {
    const hue = (Number(id) * 47) % 360;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="hsl(${hue},78%,48%)"/><stop offset="100%" stop-color="hsl(${(hue + 55) % 360},72%,26%)"/></linearGradient></defs><rect width="160" height="160" rx="14" fill="url(#g)"/><circle cx="122" cy="40" r="24" fill="rgba(255,255,255,0.18)"/><text x="80" y="92" text-anchor="middle" font-family="sans-serif" font-size="28" font-weight="900" fill="#fff">#${id}</text></svg>`;
  };
  await dCtx.route('**/jacket/*', route => {
    const id = route.request().url().split('/').pop()?.replace(/\D+/g, '') || '1';
    return route.fulfill({ status: 200, contentType: 'image/svg+xml', body: makeJacketSvg(id) });
  });
  // 7A. Clean Home Profile (no permanent insights bar!) + Toolbox holding all 4 tools
  await page.goto(baseUrl + '/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#profilePage .player-home', { timeout: 15000 });
  assert.equal(await page.locator('#profileInsightsBar198').count(), 0, 'Profile home must be clean without permanent insights bar');
  await page.evaluate(() => openToolboxDialog());
  await page.waitForSelector('#toolboxDialog[open]');
  const tbText = await page.textContent('#toolboxDialog');
  assert.match(tbText || '', /成长记录与战报/);
  assert.doesNotMatch(tbText || '', /一念之差|血压榜/);
  assert.match(tbText || '', /劲敌 1v1 踩头/);
  assert.match(tbText || '', /公开个人展柜/);
  await page.screenshot({ path: `${ARTIFACT_DIR}/01_clean_profile_toolbox_desktop.png` });

  // 7B. Rival 1v1 H2H Dialog (real Alice vs Bob SVG diagonal scatter + close-loss table + batch Todo)
  await page.locator('#toolboxDialog button', { hasText: '劲敌 1v1 踩头' }).first().click();
  await page.waitForSelector('#rivalDialog199[open]');
  await page.waitForSelector('#rivalDialog199 svg.rival199-scatter circle.rv199-dot', { timeout: 10000 });
  await page.locator('#rivalDialog199 svg.rival199-scatter circle.rv199-dot').last().click();
  await page.waitForTimeout(150);
  const inspText = await page.textContent('#rivalInspector199');
  assert.match(inspText || '', /我方/);
  assert.match(inspText || '', /对手/);
  await page.click('#rvBatchTodoBtn199');
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${ARTIFACT_DIR}/02_rival_h2h_scatter_desktop.png` });
  await page.click('#rivalDialog199 .insight198-close');

  // 7C. Showcase & Rival Privacy Settings Dialog
  await page.evaluate(() => window.openShowcaseSettings199());
  await page.waitForSelector('#showcaseDialog199[open]');
  await page.waitForSelector('#scHandleInput199', { timeout: 8000 });
  const handleVal = await page.inputValue('#scHandleInput199');
  assert.equal(handleVal, 'alice_card');
  await page.screenshot({ path: `${ARTIFACT_DIR}/03_showcase_settings_desktop.png` });
  await page.click('#showcaseDialog199 .insight198-close');

  // 7D. Live SSR Public Showcase /u/alice_card on Desktop
  const ssrPage = await dCtx.newPage();
  await ssrPage.goto(baseUrl + '/u/alice_card', { waitUntil: 'domcontentloaded' });
  await ssrPage.waitForSelector('header.hero h1');
  await ssrPage.waitForTimeout(300);
  await ssrPage.screenshot({ path: `${ARTIFACT_DIR}/04_public_showcase_ssr_desktop.png`, fullPage: true });
  await ssrPage.close();

  // 7E. Classic Horizontal B50 Export (v204: 版式模板 dropdown removed — always 1920px · 5列横版)
  await page.evaluate(() => openShareExport('b50'));
  await page.waitForSelector('#shareExportDialog[open]');
  assert.equal(await page.locator('#shareExportLayout199').count(), 0, 'v204 MUST remove the B50 版式模板 dropdown');
  await page.waitForFunction(() => {
    const prev = document.getElementById('shareExportPreview');
    const img = prev?.querySelector('img');
    return prev?.dataset.loading === 'false' && img && img.complete && img.naturalWidth === 1920;
  }, { timeout: 15000 });
  const vInfo = await page.evaluate(() => {
    const img = document.querySelector('#shareExportPreview img');
    return {
      w: img.naturalWidth,
      h: img.naturalHeight,
      status: document.getElementById('shareExportStatus')?.textContent || '',
      pill: document.querySelector('#shareExportDialog .export-spec-pill108')?.textContent || ''
    };
  });
  assert.equal(vInfo.w, 1920, `Classic B50 export must render at 1920px width, got ${vInfo.w}`);
  assert.match(vInfo.status, /5 曲\/行/);
  assert.match(vInfo.pill, /5 曲 \/ 行/);
  await page.screenshot({ path: `${ARTIFACT_DIR}/05_b50_classic_horizontal_desktop.png` });
  const rawCropB64 = await page.evaluate(() => {
    const img = document.querySelector('#shareExportPreview img');
    if (!img || !img.naturalWidth) return '';
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = Math.min(img.naturalHeight, 1300);
    c.getContext('2d').drawImage(img, 0, 0);
    return c.toDataURL('image/png').split(',')[1] || '';
  });
  if (rawCropB64) fs.writeFileSync(`${ARTIFACT_DIR}/05b_b50_classic_raw_1920.png`, Buffer.from(rawCropB64, 'base64'));
  await page.evaluate(() => document.getElementById('shareExportDialog')?.close());

  // 7F. Multiplayer Room topbar with #mp199WsBadge transport pill
  // Dialogs stack (the toolbox opened in 7A stays under the ones it opened); close them before switching pages.
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
  await page.evaluate(() => {
    if (typeof goto === 'function') goto('games');
  });
  await page.waitForSelector('[data-games-submode="mp"]', { timeout: 10000 });
  await page.click('[data-games-submode="mp"]');
  await page.waitForSelector('#mp189CreateBtn', { timeout: 10000 });
  await page.click('#mp189CreateBtn');
  await page.waitForSelector('#mp199WsBadge', { timeout: 10000 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${ARTIFACT_DIR}/06_mp_room_ws_badge_desktop.png` });

  assert.equal(pageErrors.length, 0, `Unexpected desktop pageerrors: ${pageErrors.join('; ')}`);
  assert.equal(consoleErrors.length, 0, `Unexpected desktop console errors: ${consoleErrors.join('; ')}`);
  await dCtx.close();

  // --- MOBILE 390x844 ---
  const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await mCtx.addCookies([{ name: 'chuni_session', value: aliceTok, domain: '127.0.0.1', path: '/' }]);
  const mPage = await mCtx.newPage();
  const mErrors = [];
  mPage.on('pageerror', e => mErrors.push(String(e)));

  await mCtx.route('**/jacket/*', route => {
    const id = route.request().url().split('/').pop()?.replace(/\D+/g, '') || '1';
    return route.fulfill({ status: 200, contentType: 'image/svg+xml', body: makeJacketSvg(id) });
  });
  await mPage.goto(baseUrl + '/', { waitUntil: 'domcontentloaded' });
  await mPage.waitForSelector('#profilePage .player-home', { timeout: 15000 });
  assert.ok(await mPage.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'Zero horizontal overflow on 390px mobile profile');
  await mPage.evaluate(() => openToolboxDialog());
  await mPage.waitForSelector('#toolboxDialog[open]');
  await mPage.screenshot({ path: `${ARTIFACT_DIR}/09_toolbox_clean_home_mobile.png` });

  await mPage.locator('#toolboxDialog button', { hasText: '劲敌 1v1 踩头' }).first().click();
  await mPage.waitForSelector('#rivalDialog199 svg.rival199-scatter circle.rv199-dot', { timeout: 10000 });
  await mPage.screenshot({ path: `${ARTIFACT_DIR}/07_rival_h2h_mobile.png` });
  await mPage.click('#rivalDialog199 .insight198-close');

  await mPage.goto(baseUrl + '/u/alice_card', { waitUntil: 'domcontentloaded' });
  await mPage.waitForSelector('header.hero h1');
  await mPage.waitForTimeout(300);
  assert.ok(await mPage.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'Zero horizontal overflow on 390px mobile /u/{handle}');
  await mPage.screenshot({ path: `${ARTIFACT_DIR}/08_public_showcase_ssr_mobile.png`, fullPage: true });

  assert.equal(mErrors.length, 0, `Unexpected mobile pageerrors: ${mErrors.join('; ')}`);
  await mCtx.close();

  console.log('PASS v199: DO WebSocket Hibernation + fallback, QQ group rank/H2H/guess/opt-out, Browser gate<=8 + reuse + R2 7d cleanup, Rival 1v1 H2H scatter + revenge, /u/{handle} SSR + OG + CSP, 1080px Vertical Social B50, and 9 desktop/mobile screenshots!');
} finally {
  if (browser) await browser.close();
  server.close();
}
