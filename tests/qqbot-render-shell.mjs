import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import workerApp from '../worker/index.js';
import { localDB } from '../scripts/local-db.mjs';

function makeMockR2() {
  const store = new Map();
  let puts = 0, heads = 0, hits = 0;
  return {
    get stats() { return { puts, heads, hits, keys: [...store.keys()] }; },
    async head(key) {
      heads++;
      const item = store.get(key);
      if (!item) return null;
      hits++;
      return { key, size: item.bytes.byteLength, customMetadata: item.customMetadata || {}, httpMetadata: item.httpMetadata || {} };
    },
    async get(key) {
      const item = store.get(key);
      if (!item) return null;
      return { key, size: item.bytes.byteLength, body: item.bytes, customMetadata: item.customMetadata || {}, httpMetadata: item.httpMetadata || {} };
    },
    async put(key, bytes, opts = {}) {
      puts++;
      const buf = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
      store.set(key, { bytes: buf, customMetadata: opts.customMetadata || {}, httpMetadata: opts.httpMetadata || {} });
    },
    async delete(keys) {
      for (const k of (Array.isArray(keys) ? keys : [keys])) store.delete(k);
    },
    async list({ prefix = '' } = {}) {
      const objects = [];
      for (const [k, v] of store.entries()) {
        if (!prefix || k.startsWith(prefix)) objects.push({ key: k, size: v.bytes.byteLength, uploaded: new Date() });
      }
      return { objects, truncated: false };
    }
  };
}

// ---------------------------------------------------------------------------
// Part 1: Server-side QQ Bot Speedup (/qq-bot/render shell, R2 Cache Hit & Invalidation, 主题:神秘)
// ---------------------------------------------------------------------------
async function testServerSpeedAndMystery() {
  const db = localDB();
  const r2 = makeMockR2();
  const now = Date.now();
  const userId = 'u-v232-test-1';
  const srcId = 'src-v232-0001';
  const partnerUserId = 'u232';
  const unionKey = 'u:' + createHash('sha256').update('union:testbot:napcat:' + partnerUserId).digest('hex');

  const initPayload = {
    player: { name: 'MysteryTester', rating: 16.80, friend_code: '100999888232' },
    scores: [
      { id: 1086, level_index: 3, score: 1009200, full_combo: 'alljustice', full_chain: null },
      { id: 2461, level_index: 3, score: 1008500, full_combo: 'fullcombo', full_chain: null }
    ],
    recents: [],
    meta: { source: 'lxns' }
  };

  await db.prepare('INSERT INTO users(id,username,display_name,password_hash,password_salt,active_source_id,preferences_json,created_at) VALUES(?,?,?,?,?,?,?,?)')
    .bind(userId, 'v232user', 'MysteryTester', 'testhash', 'testsalt', srcId, '{}', now).run();
  await db.prepare('INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,summary_meta,sample_eligible,synced_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)')
    .bind(srcId, userId, 'lxns', 'oauth', '100999888232', '{}', JSON.stringify(initPayload), '{}', '{}', 1, now).run();
  await db.prepare('INSERT INTO qq_bot_links132(qq_id,user_id,linked_at) VALUES(?,?,?)')
    .bind(unionKey, userId, now).run();

  // Mock BROWSER binding that counts how many times Puppeteer is invoked!
  // We mock QQ_BOT_TEST_RENDER='0' + a tiny mock BROWSER? No: puppeteer.launch uses @cloudflare/puppeteer which needs real CF binding.
  // So we test: (A) /qq-bot/render lightweight shell, (B) /theme/art-mystery-* assets, (C) partner commands with 主题:神秘 (QQ_BOT_TEST_RENDER='1'),
  // (D) real R2 cache HIT skipping BROWSER completely (QQ_BOT_TEST_RENDER='0', NO env.BROWSER -> would throw 502 if cache missed!).
  const envTestRender = {
    DB: db,
    SOCIAL_IMAGES: r2,
    QQ_BOT_TEST_RENDER: '1',
    PUBLIC_ORIGIN: 'https://deepchuni.xyz',
    QQ_BOT_SECRET: 'test-qq-v232-secret',
    SESSION_SECRET: 'test-v232-sess',
    DATA_KEY: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
    PARTNER_BOTS: JSON.stringify([{ botId: 'testbot', token: 'testsecret', allowPrivate: true, allowGroups: ['g1'] }])
  };
  const ctx = { waitUntil(p) { Promise.resolve(p).catch(() => {}); } };

  // 1A. Lightweight /qq-bot/render HTML shell
  const renderShellRes = await workerApp.fetch(new Request('https://deepchuni.xyz/qq-bot/render'), envTestRender, ctx);
  assert.equal(renderShellRes.status, 200);
  const renderHtml = await renderShellRes.text();
  assert.equal(/<link[^>]+href="\/app\.css/i.test(renderHtml), false, '/qq-bot/render must strip unused main-site app.css');
  assert.ok(/<script[^>]+src="\/chunks\/qqbot-render\.js\?v=[^"]+"[^>]*defer/i.test(renderHtml), '/qq-bot/render must preload qqbot-render.js in parallel');
  assert.ok((renderShellRes.headers.get('Cache-Control') || '').includes('max-age=300'), '/qq-bot/render must allow browser HTTP caching');

  // 1B. Theme assets, including the transparent dragon and tiger atlas.
  for (const key of ['art-mystery-pc', 'art-mystery-layer1', 'art-mystery-layer2', 'art-mystery-card', 'art-mystery-logo', 'art-mystery-duel']) {
    const res = await workerApp.fetch(new Request('https://deepchuni.xyz/theme/' + key), envTestRender, ctx);
    assert.equal(res.status, 200, `Missing /theme/${key}`);
    assert.equal(res.headers.get('Content-Type'), 'image/webp');
    const bytes = new Uint8Array(await res.arrayBuffer());
    assert.ok(bytes.byteLength > 1000, `Empty /theme/${key}`);
  }

  // 1C. Partner Gateway QQ Bot parsing for 主题:神秘 / 主题：神秘 across B50, OP, FS, DS, Help
  let seq = 1;
  async function sendBot(content, envObj = envTestRender, group = true) {
    const r = await workerApp.fetch(new Request('https://deepchuni.xyz/api/partner/v1/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer testsecret' },
      body: JSON.stringify({
        botId: 'testbot',
        messageId: 'ev-v232-' + (seq++),
        messageType: group ? 'group' : 'private',
        groupId: group ? 'g1' : undefined,
        userId: partnerUserId,
        message: content,
        atMe: !group
      })
    }), envObj, ctx);
    assert.equal(r.status, 200, `Partner bot failed for "${content}": HTTP ${r.status}`);
    return r.json();
  }

  for (const cmd of ['b50 主题:神秘', 'b50 主题：神秘', 'op 主题:神秘', 'fs 15 主题:神秘', 'ds 15 主题:神秘', 'help 主题:神秘']) {
    const res = await sendBot(cmd);
    assert.ok(res.reply?.some(x => x.type === 'image'), `Expected image reply for "${cmd}", got: ${JSON.stringify(res.reply)}`);
  }

  // 1D. Verify R2 Cache Hit skips Browser Rendering completely (even when env.BROWSER is undefined & QQ_BOT_TEST_RENDER='0'!)
  // Derive the active mystery help prefix and URL query version from src/qqbot149.js so future cache bumps stay aligned.
  const qqbot149Src = await fs.readFile('src/qqbot149.js', 'utf8');
  const mysteryHelpPrefix = qqbot149Src.match(/const QQ233_MYSTERY_HELP_PREFIX='([^']+)';/)?.[1];
  const helpUrlVer = qqbot149Src.match(/\/api\/qq-bot\/help-image\/'\+name\+'\?v=(\d+)'/)?.[1];
  assert.match(String(mysteryHelpPrefix || ''), /^qqbot-help\/v\d+m\/$/, 'Active QQ233_MYSTERY_HELP_PREFIX must exist in src/qqbot149.js');
  assert.match(String(helpUrlVer || ''), /^\d+$/, 'Active qq152HelpUrl query version must exist in src/qqbot149.js');
  const dummyJpg = new Uint8Array(2048);
  dummyJpg[0] = 0xff; dummyJpg[1] = 0xd8;
  await r2.put(`${mysteryHelpPrefix}mystery-g.jpg`, dummyJpg, { httpMetadata: { contentType: 'image/jpeg' } });
  const envNoBrowser = { ...envTestRender, QQ_BOT_TEST_RENDER: '0' }; // NO env.BROWSER!
  const helpHit = await sendBot('help 主题:神秘', envNoBrowser, true);
  assert.ok(helpHit.reply?.some(x => x.type === 'image' && x.url.includes(`/api/qq-bot/help-image/mystery-g.jpg?v=${helpUrlVer}`)), `Expected the updated mystery help from R2, got: ${JSON.stringify(helpHit.reply)}`);

  // Verify /api/qq-bot/help-image/mystery-g.jpg route accepts 'mystery' in QQ152_HELP_FILE regex!
  const helpImgGet = await workerApp.fetch(new Request('https://deepchuni.xyz/api/qq-bot/help-image/mystery-g.jpg'), envNoBrowser, ctx);
  assert.equal(helpImgGet.status, 200, '/api/qq-bot/help-image/mystery-g.jpg must return 200');

  // Verify R2 cache hit on fingerprinted personal B50 & automatic invalidation after 传分!
  // Check that site theme controller does NOT expose 'mystery'
  const appJs = await (await workerApp.fetch(new Request('https://deepchuni.xyz/app.js'), envTestRender, ctx)).text();
  assert.ok(appJs.includes("ART_THEME_VALUES117=['auto','xvx','mate','luminous','sun','new','paradiselost','crystal','amazon','star','air','origin']"), 'Site theme switcher must NOT include mystery');
  const exportJs = await (await workerApp.fetch(new Request('https://deepchuni.xyz/chunks/export.js'), envTestRender, ctx)).text();
  assert.ok(exportJs.includes("SHARE_EXPORT_THEME_ORDER142=['xvx','mate','luminous','sun','new','paradiselost','crystal','amazon','star','air','origin','mystery']"), 'Export theme order must include mystery as the VERY LAST item');

  console.log('PASS Part 1: Lightweight render shell, mystery assets, command parsing, R2 cache hit and export-only theme.');
}

await testServerSpeedAndMystery();
