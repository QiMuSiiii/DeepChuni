import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';
import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import workerApp from '../worker/index.js';
import { previewServer } from './preview-server.mjs';

const ARTIFACT_DIR = process.env.V231_SCREENSHOT_DIR || '';

function makeD1(sqlite) {
  const mkStmt = (sql, args = []) => ({
    bind(...b) { return mkStmt(sql, b); },
    async first() { return sqlite.prepare(sql).get(...args) ?? null; },
    async all() { return { results: sqlite.prepare(sql).all(...args) }; },
    async run() { const r = sqlite.prepare(sql).run(...args); return { success: true, meta: { changes: r.changes, last_row_id: r.lastInsertRowid } }; }
  });
  return {
    prepare(sql) { return mkStmt(sql); },
    async batch(stmts) { const out = []; for (const s of stmts) out.push(await s.run()); return out; }
  };
}

function makeTestSqlite() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(`
    CREATE TABLE users (id TEXT PRIMARY KEY, username TEXT UNIQUE, display_name TEXT, password_hash TEXT, password_salt TEXT, password_login_enabled INTEGER DEFAULT 1, qq TEXT, qq_verified INTEGER DEFAULT 0, active_source_id TEXT, preferences_json TEXT, created_at INTEGER);
    CREATE TABLE sessions (token_hash TEXT PRIMARY KEY, user_id TEXT, expires_at INTEGER, created_at INTEGER);
    CREATE TABLE identities (user_id TEXT, provider TEXT, provider_user_id TEXT, PRIMARY KEY(user_id, provider));
    CREATE TABLE sources (id TEXT PRIMARY KEY, user_id TEXT, provider TEXT, mode TEXT, friend_code TEXT, credentials TEXT, summary_meta TEXT, source_tag TEXT, sample_eligible INTEGER DEFAULT 1, sample_opted_out INTEGER DEFAULT 0, payload TEXT, preferences TEXT, synced_at INTEGER, bound_at INTEGER, refreshing_until INTEGER);
    CREATE TABLE source_health (source_id TEXT PRIMARY KEY, status TEXT, attempted_at INTEGER, succeeded_at INTEGER, error_code TEXT, error_message TEXT);
    CREATE TABLE source_trophies109 (source_id TEXT, trophy_id INTEGER, trophy TEXT, PRIMARY KEY(source_id, trophy_id));
    CREATE TABLE source_snapshots (id INTEGER PRIMARY KEY AUTOINCREMENT, source_id TEXT, recorded_at INTEGER, summary TEXT, changes TEXT);
    CREATE TABLE user_todos (id TEXT PRIMARY KEY, user_id TEXT, song_id INTEGER, difficulty INTEGER, target_type TEXT, target_value INTEGER, note TEXT, status TEXT, baseline_score INTEGER, baseline_combo TEXT, resolved_score INTEGER, resolved_at INTEGER, created_at INTEGER, updated_at INTEGER, UNIQUE(user_id, song_id, difficulty));
    CREATE TABLE qq_bot_links132 (qq_id TEXT PRIMARY KEY, user_id TEXT, linked_at INTEGER);
    CREATE TABLE qq_bot_receipts132 (id TEXT PRIMARY KEY, expires_at INTEGER);
    CREATE TABLE qq_bot_contexts149 (qq_id TEXT PRIMARY KEY, spec TEXT, page INTEGER, total_pages INTEGER, expires_at INTEGER);
    CREATE TABLE qq_bot_events132 (event_id TEXT PRIMARY KEY, created_at INTEGER);
    CREATE TABLE qq_group_members199 (group_id TEXT, member_key TEXT, user_id TEXT, display_name TEXT, opted_out INTEGER DEFAULT 0, guess_week TEXT, guess_wins INTEGER DEFAULT 0, guess_points INTEGER DEFAULT 0, last_seen INTEGER, PRIMARY KEY(group_id, member_key));
    CREATE TABLE read_cache99 (cache_key TEXT PRIMARY KEY, generation TEXT, payload TEXT, expires_at INTEGER, created_at INTEGER);
  `);
  return sqlite;
}

// ---------------------------------------------------------------------------
// Part 1: Server/QQ Bot/Annual/Direct-Sync-Docs Tests
// ---------------------------------------------------------------------------
async function testServerFeatures() {
  const sqlite = makeTestSqlite();
  const now = Date.now();
  const userId = 'u-v231-test-1';
  const sessTok = 'b'.repeat(64);
  const sessHash = createHash('sha256').update(sessTok).digest('hex');
  const srcId = 'src-v231-0001';
  const partnerUserId = 'u231';
  const unionKey = 'u:' + createHash('sha256').update('union:testbot:napcat:' + partnerUserId).digest('hex');

  const initPayload = {
    player: { name: 'V231Tester', rating: 16.50, friend_code: '100999888777' },
    scores: [
      { id: 1086, level_index: 3, score: 1005000, full_combo: null, full_chain: null }, // 祈 MAS
      { id: 2461, level_index: 3, score: 990000, full_combo: null, full_chain: null }
    ],
    recents: [],
    meta: { source: 'lxns' }
  };

  sqlite.prepare('INSERT INTO users(id,username,display_name,active_source_id,preferences_json,created_at) VALUES(?,?,?,?,?,?)')
    .run(userId, 'v231user', 'V231Tester', srcId, '{}', now);
  sqlite.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
    .run(sessHash, userId, now + 86400_000, now);
  sqlite.prepare('INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,summary_meta,sample_eligible,synced_at,bound_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(srcId, userId, 'lxns', 'oauth', '100999888777', '{}', JSON.stringify(initPayload), '{}', '{}', 1, now, now);
  sqlite.prepare('INSERT INTO qq_bot_links132(qq_id,user_id,linked_at) VALUES(?,?,?)')
    .run(unionKey, userId, now);
  // Seed a pending Todo for 祈 MAS (id=1086, diff=3, target=1007500) to verify auto-reconcile on QQ 传分!
  sqlite.prepare("INSERT INTO user_todos(id,user_id,song_id,difficulty,target_type,target_value,note,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,'pending',?,?)")
    .run('todo-inori-1', userId, 1086, 3, 'score', 1007500, '冲SSS', now, now);

  const env = {
    DB: makeD1(sqlite),
    SOCIAL_IMAGES: { async put() {}, async get() { return null; } },
    QQ_BOT_TEST_RENDER: '1',
    PUBLIC_ORIGIN: 'https://deepchuni.xyz',
    SESSION_SECRET: 'test-v231-session-secret',
    DATA_KEY: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
    PARTNER_BOTS: JSON.stringify([{ botId: 'testbot', token: 'testsecret', allowPrivate: true, allowGroups: ['g1'] }])
  };
  const ctx = { waitUntil(p) { Promise.resolve(p).catch(() => {}); } };

  // 1A. Direct Sync Docs page (/docs/direct-sync + /docs/direct-sync.js)
  const dsDocsRes = await workerApp.fetch(new Request('https://deepchuni.xyz/docs/direct-sync'), env, ctx);
  assert.equal(dsDocsRes.status, 200);
  const dsHtml = await dsDocsRes.text();
  assert.ok(dsHtml.includes('DeepChuni 直连数据同步手册'));
  assert.ok(dsHtml.includes('proxy.deepchuni.xyz:8080'));
  assert.equal(/<script(?![^>]*\bsrc=)/i.test(dsHtml), false, '/docs/direct-sync must have zero inline script');
  assert.equal(/\bonclick=/i.test(dsHtml), false, '/docs/direct-sync must have zero inline onclick');
  assert.equal(dsHtml.includes('原生直连'), false, '/docs/direct-sync must not say 原生直连');

  const dsJsRes = await workerApp.fetch(new Request('https://deepchuni.xyz/docs/direct-sync.js'), env, ctx);
  assert.equal(dsJsRes.status, 200);

  // 1B. Check zero "原生直连" in main HTML/APP
  const homeHtml = await (await workerApp.fetch(new Request('https://deepchuni.xyz/'), env, ctx)).text();
  assert.equal(homeHtml.includes('原生直连'), false, 'Home HTML must not contain 原生直连');
  assert.ok(homeHtml.includes('/docs/direct-sync'), 'Home HTML bind dialog must link /docs/direct-sync');
  const appJs = await (await workerApp.fetch(new Request('https://deepchuni.xyz/app.js'), env, ctx)).text();
  assert.equal(appJs.includes('原生直连'), false, 'app.js must not contain 原生直连');

  // 1C. Partner Gateway QQ Bot Tests (cg trait lookup + 传分 / update / 撤销传分)
  let seq = 1;
  async function sendBot(content, group = true) {
    const r = await workerApp.fetch(new Request('https://deepchuni.xyz/api/partner/v1/event', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer testsecret'
      },
      body: JSON.stringify({
        botId: 'testbot',
        messageId: 'ev-v231-' + (seq++),
        messageType: group ? 'group' : 'private',
        groupId: group ? 'g1' : undefined,
        userId: partnerUserId,
        message: content,
        atMe: !group
      })
    }), env, ctx);
    assert.equal(r.status, 200, `Partner bot call failed for "${content}": HTTP ${r.status}`);
    return r.json();
  }

  // Trait search: 物量 + 种类 ("cg 2000 原创") — bare group chat!
  const t1 = await sendBot('cg 2000 原创', true);
  const t1Text = t1.reply?.map(x => x.text || '').join('\n') || '';
  assert.ok(t1Text.includes('特征反查') && t1Text.includes('2000') && t1Text.includes('原创'), `Unexpected cg 2000 原创 reply: ${t1Text}`);

  // Trait search: 物量 + 难度等级 ("cg 472 绿3") — bare group chat!
  const t2 = await sendBot('cg 472 绿3', true);
  const t2Text = t2.reply?.map(x => x.text || '').join('\n') || '';
  assert.ok(t2Text.includes('特征反查') || t2.reply?.some(x => x.type === 'image'), `Unexpected cg 472 绿3 reply: ${t2Text}`);

  // Trait search: 种类 + 等级 ("cg 原创 绿3") — bare group chat!
  const t3 = await sendBot('cg 原创 绿3', true);
  const t3Text = t3.reply?.map(x => x.text || '').join('\n') || '';
  assert.ok(t3Text.includes('特征反查') && t3Text.includes('原创') && t3Text.includes('翻页'), `Unexpected cg 原创 绿3 reply: ${t3Text}`);

  // Trait search: 物量 + 种类 + 等级 ("cg 2000 原创 紫14")
  const t4 = await sendBot('cg 2000 原创 紫14', true);
  const t4Text = t4.reply?.map(x => x.text || '').join('\n') || '';
  assert.ok(t4Text.includes('特征反查') && t4Text.includes('紫14'), `Unexpected cg 2000 原创 紫14 reply: ${t4Text}`);

  // Stage 1 non-regression: "cg 1086" must NOT trigger trait search (songId exact match)
  const tSongId = await sendBot('cg 1086', false);
  const tSongIdText = tSongId.reply?.map(x => x.text || '').join('\n') || '';
  assert.equal(tSongIdText.includes('特征反查'), false, 'cg 1086 must not trigger trait search');

  // QQ Score Upload: "传分 祈 mas 1010000 ajc 白金fch" (bare group!)
  const up1 = await sendBot('传分 祈 mas 1010000 ajc 白金fch', true);
  const up1Text = up1.reply?.map(x => x.text || '').join('\n') || '';
  assert.ok(up1Text.includes('已记录') && up1Text.includes('1,010,000') && up1Text.includes('AJC') && up1Text.includes('白金FCH'), `Unexpected 传分 reply: ${up1Text}`);
  assert.ok(up1Text.includes('已自动完成 1 条待打清单目标'), `Expected todo auto-reconcile in 传分 reply: ${up1Text}`);

  // Verify _scoreOverrides written & Todo marked done & summary_meta untouched
  const srcAfter1 = sqlite.prepare('SELECT preferences, summary_meta FROM sources WHERE id=?').get(srcId);
  const prefs1 = JSON.parse(srcAfter1.preferences);
  assert.equal(prefs1._scoreOverrides['1086:3'].score, 1010000);
  assert.equal(prefs1._scoreOverrides['1086:3'].full_combo, 'alljusticecritical');
  assert.equal(prefs1._scoreOverrides['1086:3'].full_chain, 'fullchain');
  assert.equal(srcAfter1.summary_meta, '{}', 'Manual QQ upload must not mutate leaderboard summary_meta');
  const todoRow = sqlite.prepare('SELECT status, resolved_score FROM user_todos WHERE id=?').get('todo-inori-1');
  assert.equal(todoRow.status, 'done');
  assert.equal(todoRow.resolved_score, 1010000);

  // Anti-downgrade guard: lower score without 覆盖 must be rejected
  const down1 = await sendBot('传分 祈 mas 1005000 fc', true);
  const down1Text = down1.reply?.map(x => x.text || '').join('\n') || '';
  assert.ok(down1Text.includes('低于当前记录') && down1Text.includes('覆盖'), `Expected downgrade block: ${down1Text}`);

  // update alias: "update 混沌 mas 1000000 fc"
  const up2 = await sendBot('update 混沌 mas 1000000 fc', true);
  const up2Text = up2.reply?.map(x => x.text || '').join('\n') || '';
  assert.ok(up2Text.includes('已记录') && up2Text.includes('1,000,000') && up2Text.includes('FC'), `Unexpected update reply: ${up2Text}`);

  // Undo: "撤销传分 祈 mas"
  const undo1 = await sendBot('撤销传分 祈 mas', true);
  const undo1Text = undo1.reply?.map(x => x.text || '').join('\n') || '';
  assert.ok(undo1Text.includes('已撤销') && undo1Text.includes('1,005,000'), `Unexpected undo reply: ${undo1Text}`);
  const prefsAfterUndo = JSON.parse(sqlite.prepare('SELECT preferences FROM sources WHERE id=?').get(srcId).preferences);
  assert.equal(prefsAfterUndo._scoreOverrides['1086:3'], undefined);

  // 1D. Annual Player Activity Ledger (/api/annual/beacon + /api/annual/summary)
  const cookieHdr = { Cookie: `chuni_session=${sessTok}` };
  const bRes = await workerApp.fetch(new Request('https://deepchuni.xyz/api/annual/beacon', {
    method: 'POST',
    headers: { ...cookieHdr, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      pv: 1,
      clk: 18,
      tabs: { records: 4, profile: 2 },
      feats: { exportB50Btn: 2 },
      songs: { '1086': 5, '2461': 2 },
      theme: 'xvx',
      moments: [{ t: Math.floor(now / 1000), k: 'song', l: '祈' }]
    })
  }), env, ctx);
  assert.equal(bRes.status, 204);

  const sumRes = await workerApp.fetch(new Request('https://deepchuni.xyz/api/annual/summary', { headers: cookieHdr }), env, ctx);
  assert.equal(sumRes.status, 200);
  const sumJson = await sumRes.json();
  assert.equal(sumJson.ok, true);
  assert.equal(sumJson.hasData, true);
  assert.ok(sumJson.summary.totalVisits >= 1);
  assert.ok(sumJson.summary.totalClicks >= 18);
  assert.ok(sumJson.summary.activeDays >= 1);
  assert.equal(sumJson.summary.favoriteTheme?.theme, 'xvx');
  assert.ok(sumJson.summary.topSongs.some(s => s.songId === 1086 && s.count >= 5));
  assert.ok(sumJson.summary.todosCompleted >= 1);

  console.log('PASS Part 1: Direct Sync Docs, zero 原生直连, QQ cg traits (4 combos + non-regression), QQ 传分/update/undo + todo reconcile, and Annual Ledger all passed!');
}

// ---------------------------------------------------------------------------
// Part 2: Browser Tests — Load More Scroll Stability, Todo UI + Rating Inverse, /docs/direct-sync
// ---------------------------------------------------------------------------
async function testBrowserUI() {
  const srv = await previewServer();
  const browser = await chromium.launch({ headless: true });
  try {
    if (ARTIFACT_DIR) await fs.mkdir(ARTIFACT_DIR, { recursive: true });

    for (const vp of [
      { name: 'desktop1440', width: 1440, height: 900 },
      { name: 'mobile390', width: 390, height: 844 }
    ]) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      const pageErrors = [];
      page.on('pageerror', e => pageErrors.push(e.message));

      // A. /docs/direct-sync responsive + tabs + zero overflow
      await page.goto(srv.url + '/docs/direct-sync', { waitUntil: 'networkidle' });
      await page.waitForSelector('[data-ds-tab="ios"]', { timeout: 10000 });
      await page.click('[data-ds-tab="android"]');
      const dsCheck = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        androidVisible: !document.querySelector('[data-ds-panel="android"]').hidden,
        iosHidden: document.querySelector('[data-ds-panel="ios"]').hidden
      }));
      assert.equal(dsCheck.overflow, 0, `/docs/direct-sync overflow on ${vp.name}: ${dsCheck.overflow}`);
      assert.equal(dsCheck.androidVisible, true);
      assert.equal(dsCheck.iosHidden, true);
      if (ARTIFACT_DIR) {
        await page.screenshot({ path: path.join(ARTIFACT_DIR, `01_direct_sync_docs_${vp.name}.png`) });
      }

      // B. Main App: minScoreForTargetRating231 math + Todo UI alignment + Rating target + Load More stability
      await page.goto(srv.url, { waitUntil: 'networkidle' });
      await page.waitForSelector('#profilePage .player-home', { timeout: 12000 });

      // Exact Rating inverse math tests in browser context
      const mathRes = await page.evaluate(() => {
        const r1 = minScoreForTargetRating231(15.0, 17.00, 24527);
        const r2 = minScoreForTargetRating231(14.9, 17.00, 24527);
        const r3 = minScoreForTargetRating231(14.8, 17.00, 24527);
        const r4 = minScoreForTargetRating231(15.0, 17.00, 15500);
        const r5 = minScoreForTargetRating231(15.0, 17.05, 15500);
        const verify1 = ratingUnits(rating(15.0, r1.minScore, 24527)) >= 1700 && ratingUnits(rating(15.0, r1.minScore - 1, 24527)) < 1700;
        const verify2 = ratingUnits(rating(14.9, r2.minScore, 24527)) >= 1700 && ratingUnits(rating(14.9, r2.minScore - 1, 24527)) < 1700;
        return { r1, r2, r3, r4, r5, verify1, verify2 };
      });
      assert.equal(mathRes.r1.ok, true);
      assert.equal(mathRes.r1.minScore, 1007500);
      assert.equal(mathRes.r2.ok, true);
      assert.equal(mathRes.r2.minScore, 1008500);
      assert.equal(mathRes.r3.ok, false);
      assert.equal(mathRes.r3.reason, 'unreachable');
      assert.equal(mathRes.r4.ok, true);
      assert.equal(mathRes.r4.minScore, 1007500);
      assert.equal(mathRes.r5.ok, false);
      assert.equal(mathRes.verify1, true);
      assert.equal(mathRes.verify2, true);

      // Open Todo Queue, test difficulty spacing, add by Rating target (rt:17.00), then edit custom score & verify unified heights!
      await page.evaluate(() => window.DeepChuni105.openTodoQueue());
      // Since v264 the add panel opens only after a song is picked from search; pick the highest-constant one so rt:17.00 is reachable.
      const topSong = await page.evaluate(() => { const r = rows.filter(x => Number.isFinite(Number(x.constant))).sort((a, b) => b.constant - a.constant)[0]; return { id: r.id, title: r.title }; });
      await page.fill('#todoSearchInput105', topSong.title);
      await page.click(`#todoSearchResults164 [data-todo-pick-song="${topSong.id}"]`);
      await page.waitForSelector('#todoDiffPick164', { timeout: 10000 });
      await page.selectOption('#todoTargetSelect105', 'rt:17.00');
      await page.waitForSelector('#todoAddRtPreview231', { timeout: 5000 });
      const addPreview = await page.textContent('#todoAddRtPreview231');
      assert.ok(addPreview.includes('定数'), `Missing Rating preview: ${addPreview}`);

      // Measure the add panel's spacing now: since v264 it collapses after adding.
      const pickGap = await page.evaluate(() => {
        const songBar = document.querySelector('#todoSelectedSong164')?.getBoundingClientRect();
        const diffBar = document.querySelector('#todoDiffPick164')?.getBoundingClientRect();
        const targetRow = document.querySelector('.todo-add-target-row164')?.getBoundingClientRect();
        return {
          gapAbove: diffBar && songBar ? Math.round(diffBar.top - songBar.bottom) : 0,
          gapBelow: targetRow && diffBar ? Math.round(targetRow.top - diffBar.bottom) : 0
        };
      });
      // Click add (the picked song has the highest constant, so rt:17.00 is reachable)
      await page.click('#todoQuickAddBtn105');
      await page.waitForSelector('[data-todo-target-sel]', { timeout: 8000 });

      // Trigger custom score inline editor on first todo card
      await page.selectOption('[data-todo-target-sel]', 'custom');
      await page.waitForSelector('.todo-custom-num164', { timeout: 5000 });
      await page.waitForTimeout(150);

      const todoGeom = await page.evaluate(() => {
        const songBar = document.querySelector('#todoSelectedSong164')?.getBoundingClientRect();
        const diffBar = document.querySelector('#todoDiffPick164')?.getBoundingClientRect();
        const targetRow = document.querySelector('.todo-add-target-row164')?.getBoundingClientRect();
        const sel = document.querySelector('.todo-inline-target164')?.getBoundingClientRect();
        const inp = document.querySelector('.todo-custom-num164')?.getBoundingClientRect();
        const save = document.querySelector('[data-todo-custom-save]')?.getBoundingClientRect();
        const cancel = document.querySelector('[data-todo-custom-cancel]')?.getBoundingClientRect();
        const heights = [sel?.height, inp?.height, save?.height, cancel?.height].filter(Boolean);
        return {
          gapAbove: diffBar && songBar ? Math.round(diffBar.top - songBar.bottom) : 0,
          gapBelow: targetRow && diffBar ? Math.round(targetRow.top - diffBar.bottom) : 0,
          heights: heights.map(h => Math.round(h)),
          heightSpread: heights.length ? Math.round(Math.max(...heights) - Math.min(...heights)) : 99
        };
      });
      assert.ok(pickGap.gapAbove >= 7, `Todo diff bar too tight above on ${vp.name}: ${pickGap.gapAbove}px`);
      assert.ok(pickGap.gapBelow >= 7, `Todo diff bar too tight below on ${vp.name}: ${pickGap.gapBelow}px`);
      assert.ok(todoGeom.heightSpread <= 1, `Todo inline edit controls mismatched heights on ${vp.name}: ${JSON.stringify(todoGeom.heights)}`);

      if (ARTIFACT_DIR) {
        await page.locator('#todoQueueDialog105').screenshot({ path: path.join(ARTIFACT_DIR, `02_todo_ui_${vp.name}.png`) });
      }
      await page.evaluate(() => document.getElementById('todoQueueDialog105')?.close());

      // C. Verify Encyclopedia Trophy Guide & Song Intel CSS (no content-visibility:auto, overflow-anchor:auto) + Load More & scroll stability
      await page.evaluate(async () => {
        if (typeof ensureChunkLoaded198 === 'function') await ensureChunkLoaded198('encyclopedia');
        if (typeof openTrophyGuide158 === 'function') await openTrophyGuide158();
      });
      await page.waitForSelector('#trophyGuideDialog158[open] #trophyLoadMore158', { timeout: 12000 });
      await page.waitForTimeout(200);

      const encycCheck = await page.evaluate(async () => {
        const sc = document.getElementById('trophyScroll158');
        const item25 = document.querySelectorAll('#trophyGrid158 .trophy-item158')[25];
        const cv = item25 ? getComputedStyle(item25).contentVisibility : '';
        const oa = getComputedStyle(sc).overflowAnchor;
        sc.scrollTop = sc.scrollHeight;
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        const beforeTop = sc.scrollTop;
        document.getElementById('trophyLoadMore158').click();
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        const afterTop = sc.scrollTop;
        // Now simulate user scrolling up & down smoothly after Load More — ensure scrollTop stays where user moves it!
        sc.scrollTop = Math.max(0, afterTop - 320);
        const userTarget = sc.scrollTop;
        await new Promise(r => setTimeout(r, 80));
        const afterUserScroll = sc.scrollTop;
        return { cv, oa, deltaClick: Math.abs(afterTop - beforeTop), userDrift: Math.abs(afterUserScroll - userTarget), count: document.querySelectorAll('#trophyGrid158 .trophy-item158').length };
      });
      assert.notEqual(encycCheck.cv, 'auto', `Trophy items must NOT use content-visibility: auto on ${vp.name}`);
      assert.equal(encycCheck.oa, 'auto', `Trophy scroll container must use overflow-anchor: auto on ${vp.name}`);
      assert.ok(encycCheck.deltaClick <= 2, `Trophy Load More jumped on ${vp.name}: ${encycCheck.deltaClick}px`);
      assert.ok(encycCheck.userDrift <= 2, `Trophy scroll drifted after user scroll on ${vp.name}: ${encycCheck.userDrift}px`);
      assert.equal(encycCheck.count, 180);

      await page.evaluate(() => document.getElementById('trophyGuideDialog158')?.close());

      // C2. Song Intel Explorer Load More & scroll stability
      await page.evaluate(() => window.openSongIntelExplorer158());
      await page.waitForSelector('#songIntelDialog158[open] #intelLoadMore158', { timeout: 12000 });
      await page.waitForTimeout(200);
      const intelCheck = await page.evaluate(async () => {
        const sc = document.getElementById('intelListPane158');
        const beforeCount = document.querySelectorAll('#intelListPane158 .intel-list-item158').length;
        const item20 = document.querySelectorAll('#intelListPane158 .intel-list-item158')[20];
        const cv = item20 ? getComputedStyle(item20).contentVisibility : '';
        const oa = getComputedStyle(sc).overflowAnchor;
        sc.scrollTop = sc.scrollHeight;
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        const beforeTop = sc.scrollTop;
        document.getElementById('intelLoadMore158').click();
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        const afterTop = sc.scrollTop;
        sc.scrollTop = Math.max(0, afterTop - 260);
        const userTarget = sc.scrollTop;
        await new Promise(r => setTimeout(r, 80));
        const afterUserScroll = sc.scrollTop;
        return { cv, oa, deltaClick: Math.abs(afterTop - beforeTop), userDrift: Math.abs(afterUserScroll - userTarget), beforeCount, count: document.querySelectorAll('#intelListPane158 .intel-list-item158').length };
      });
      assert.notEqual(intelCheck.cv, 'auto', `Intel items must NOT use content-visibility: auto on ${vp.name}`);
      assert.equal(intelCheck.oa, 'auto', `Intel scroll container must use overflow-anchor: auto on ${vp.name}`);
      assert.ok(intelCheck.deltaClick <= 2, `Intel Load More jumped on ${vp.name}: ${intelCheck.deltaClick}px`);
      assert.ok(intelCheck.userDrift <= 2, `Intel scroll drifted after user scroll on ${vp.name}: ${intelCheck.userDrift}px`);
      assert.ok(intelCheck.count > intelCheck.beforeCount, `Intel Load More did not append items: ${intelCheck.beforeCount} -> ${intelCheck.count}`);
      await page.evaluate(() => document.getElementById('songIntelDialog158')?.close());

      // D. Bind dialog Direct Sync card check ("DeepChuni 直连" + "使用手册 ↗")
      await page.evaluate(() => document.getElementById('bindDialog')?.showModal());
      await page.waitForSelector('.direct-manual-link231', { timeout: 8000 });
      if (ARTIFACT_DIR) {
        await page.locator('.direct-sync-card224').screenshot({ path: path.join(ARTIFACT_DIR, `03_bind_direct_${vp.name}.png`) });
      }
      await page.evaluate(() => document.getElementById('bindDialog')?.close());

      // E. QQ Bot Help Infographic Canvas render check (desktop1440)
      if (vp.name === 'desktop1440' && ARTIFACT_DIR) {
        await page.route('**/api/qq-bot/render-data?t=v231-help', async route => {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ spec: { kind: 'help', theme: 'xvx', group: true }, userTheme: 'xvx' })
          });
        });
        const helpB64 = await page.evaluate(async () => {
          if (typeof ensureChunkLoaded198 === 'function') await ensureChunkLoaded198('qqbot-render');
          const res = await window.qq150BrowserRender({ token: 'v231-help' });
          return res?.data || res?.base64 || res?.b64 || res?.dataUrl || '';
        });
        assert.ok(helpB64 && helpB64.length > 5000, 'QQ Bot help infographic canvas render failed');
        const rawB64 = helpB64.replace(/^data:image\/[a-z]+;base64,/, '');
        await fs.writeFile(path.join(ARTIFACT_DIR, '04_qqbot_help_canvas.jpg'), Buffer.from(rawB64, 'base64'));
      }
      assert.equal(pageErrors.length, 0, `Page errors on ${vp.name}: ${pageErrors}`);
      await ctx.close();
    }
    console.log('PASS Part 2: Browser QA (/docs/direct-sync, Todo spacing + unified heights + Rating inverse, Load More stability, Direct Sync card) all passed!');
  } finally {
    await browser.close();
    await srv.close();
  }
}

await testServerFeatures();
await testBrowserUI();
console.log('ALL v231 VERIFICATION CHECKS PASSED!');
