import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import fs from 'node:fs';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';

const catalog = JSON.parse(fs.readFileSync(new URL('../src/catalog-24000.json', import.meta.url), 'utf8'));
const masterCharts = catalog.songs
  .filter(s => !s.disabled && !s.deleted && s.id < 8000 && (s.difficulties || []).some(d => d.difficulty === 3 && Number.isFinite(d.level_value)))
  .map(s => ({ id: s.id, title: s.title, version: s.version, d: s.difficulties.find(x => x.difficulty === 3) }));

const oldPoolSong = masterCharts.find(s => Number(s.version) < 24000);
const newPoolSong = masterCharts.find(s => Number(s.version) >= 24000);
const chSongs = masterCharts.slice(0, 3);
const fillerSong = masterCharts[4];
assert.ok(oldPoolSong && newPoolSong && chSongs.length === 3 && fillerSong, 'need catalog fixtures');

const server = await previewServer({
  overrides: {
    ADMIN_TOKEN: 'playlog-test-admin-token-min24chars-9999',
    ENVIRONMENT: 'production'
  }
});
const DB = server.DB;

async function reqJson(path, { method = 'GET', cookie = '', body } = {}) {
  const headers = { Origin: server.url };
  if (cookie) headers.Cookie = cookie;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(server.url + path, {
    method,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {})
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return { status: res.status, json, text, cookie: (res.headers.get('set-cookie') || '').split(';')[0] };
}

const browser = await chromium.launch({
  channel: process.env.CHROMIUM_CHANNEL || (process.platform === 'win32' ? 'chrome' : undefined),
  headless: true
});

try {
  // 1. Register user + admin login
  const reg = await reqJson('/api/auth/register', {
    method: 'POST',
    body: { username: 'playlog_e2e_user', password: 'StrongPlaylogPassword123', displayName: '流水测试玩家' }
  });
  assert.ok([200, 201].includes(reg.status), reg.text);
  const userCookie = reg.cookie;
  const sessTok = userCookie.replace(/^chuni_session=/, '');
  const me = await reqJson('/api/session', { cookie: userCookie });
  const userId = me.json.user.id;
  // Warm challenges schema via public GET /api/challenges
  const warmCh = await reqJson('/api/challenges', { cookie: userCookie });
  assert.equal(warmCh.status, 200, warmCh.text);

  // 2. JSON import with 75 dated plays (> 50 cap!) -> payload.recents stays <= 50, source_playlogs stores all 75!
  const baseMs = Date.parse('2026-12-28T10:00:00+08:00');
  const importRecents = Array.from({ length: 75 }, (_, i) => {
    const s = masterCharts[i % 10];
    const tMs = baseMs - i * 180000;
    const dStr = new Date(tMs).toISOString();
    return {
      id: s.id,
      level_index: 3,
      score: 1005000 + (i * 53) % 4500,
      full_combo: i % 3 === 0 ? 'fullcombo' : null,
      clear: 'clear',
      song_name: s.title,
      user_play_date: dStr,
      play_time: dStr,
      track: (i % 3) + 1
    };
  });
  const imp = await reqJson('/api/import/file', {
    method: 'POST',
    cookie: userCookie,
    body: {
      format: 'json',
      region: 'jp',
      name: 'JSON全量游玩',
      player: { name: 'JSON全量游玩', rating: 16.8 },
      scores: [{ id: oldPoolSong.id, level_index: 3, score: 1008200, full_combo: 'fullcombo' }],
      recents: importRecents
    }
  });
  assert.equal(imp.status, 200, imp.text);
  const jsonSourceId = imp.json.sourceId;
  assert.equal(imp.json.recents.length, 50, 'payload.recents stays capped at 50 for D1 row budget');
  assert.ok(imp.json.recents[0].play_time, 'JSON import populates play_time alongside user_play_date');

  const p1 = await reqJson(`/api/sources/${encodeURIComponent(jsonSourceId)}/recents?page=1&limit=50`, { cookie: userCookie });
  assert.equal(p1.status, 200, p1.text);
  assert.equal(p1.json.total, 75, 'all 75 imported plays archived');
  assert.equal(p1.json.items.length, 50);
  assert.equal(p1.json.hasMore, true);

  const p2 = await reqJson(`/api/sources/${encodeURIComponent(jsonSourceId)}/recents?page=2&limit=50`, { cookie: userCookie });
  assert.equal(p2.status, 200);
  assert.equal(p2.json.items.length, 25);
  assert.equal(p2.json.hasMore, false);
  console.log('1. Unlimited JSON playlog archive & pagination PASS (75 plays -> 50 + 25)');

  // 3. Seed trusted LXNS source + RinNET private-server source to test:
  //    (a) RinNET undated sequence-overlap estimation stitching
  //    (b) Merged /api/recents/merged across LXNS + RinNET
  //    (c) Fix #116 (single-source LXNS recents must NOT show RinNET provenance badge!)
  //    (d) Challenge startsAt strict post-start boundary (>50 plays after startsAt!)
  const now = Date.now();
  const lxnsId = 'pl-lxns-' + randomBytes(4).toString('hex');
  const rinId = 'pl-rin-' + randomBytes(4).toString('hex');
  const T_CH_START = Date.parse('2026-12-28T12:00:00+08:00');

  const lxnsScores = [
    { id: oldPoolSong.id, level_index: 3, score: 1007000, full_combo: 'fullcombo' },
    { id: newPoolSong.id, level_index: 3, score: 1007500, full_combo: 'fullcombo' },
    { id: chSongs[0].id, level_index: 3, score: 1008500, full_combo: 'fullcombo' }
  ];
  // RinNET has HIGHER score + AJ on chSongs[0] & oldPoolSong so merged provenanceMap105 maps them to RinNET!
  const rinScores = [
    { id: oldPoolSong.id, level_index: 3, score: 1009500, full_combo: 'alljustice' },
    { id: chSongs[0].id, level_index: 3, score: 1009600, full_combo: 'alljustice' }
  ];

  // LXNS payload recents: 3 plays (1 minute apart, after T_CH_START - 2 hours -> BEFORE T_CH_START first!)
  const preStartPlays = chSongs.map((s, idx) => ({
    id: s.id,
    song_name: s.title,
    level_index: 3,
    score: 1008000,
    full_combo: 'alljustice',
    play_time: new Date(T_CH_START - (3 - idx) * 600000).toISOString(),
    track: idx + 1
  })).reverse(); // newest-first

  const rinWindow1 = Array.from({ length: 30 }, (_, i) => {
    const s = masterCharts[(i + 5) % 15];
    return { id: s.id, song_name: s.title, level_index: 3, score: 1004000 + i * 100 };
  });

  await DB.batch([
    DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,summary_meta,source_tag,sample_eligible,synced_at,bound_at) VALUES(?,?,'lxns','personal','777888999000111','{}',?,'{}','cn_arcade',1,?,?)")
      .bind(lxnsId, userId, JSON.stringify({
        player: { name: 'LXNSPlayer', rating: 16.9, friend_code: '777888999000111' },
        scores: lxnsScores,
        recents: preStartPlays,
        meta: { provider: '落雪 LXNS', authMethod: 'personal', recentsStatus: 'ready', readAt: new Date(now).toISOString() }
      }), now, now),
    DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,summary_meta,source_tag,sample_eligible,synced_at,bound_at) VALUES(?,?,'rinnet','rinnet','rin-10001','{}',?,'{}','other',0,?,?)")
      .bind(rinId, userId, JSON.stringify({
        player: { name: 'RinPlayer', rating: 17.1, net: { lastPlay: '2026-12-28 11:30:00' } },
        scores: rinScores,
        recents: rinWindow1,
        meta: { provider: 'RinNET 私服', recentsStatus: 'ready', readAt: new Date(now - 1000).toISOString() }
      }), now - 1000, now - 1000)
  ]);

  // Trigger lazy backfill on RinNET via /api/sources/:id/recents -> 30 estimated rows!
  const rinP1 = await reqJson(`/api/sources/${encodeURIComponent(rinId)}/recents?page=1&limit=50`, { cookie: userCookie });
  assert.equal(rinP1.status, 200, rinP1.text);
  assert.equal(rinP1.json.total, 30, 'RinNET lazy backfill archives 30 estimated rows');
  assert.equal(rinP1.json.items[0].time_precision, 'estimated');
  assert.equal(rinP1.json.items[0].id, rinWindow1[0].id);

  // Also test multi-sync sequence-overlap estimation stitching end-to-end via undated JSON archive updates:
  // 1st upload: 30 undated plays -> total 30
  // 2nd upload: identical 30 plays -> shiftK = 0 -> still 30
  // 3rd upload: 4 new plays prepended (30-item sliding window) -> shiftK = 4 -> total 34, newest at index 0!
  const stitchW1 = Array.from({ length: 30 }, (_, i) => {
    const s = masterCharts[(i + 2) % 15];
    return { id: s.id, song_name: s.title, level_index: 3, score: 1003000 + i * 111 };
  });
  const st1 = await reqJson('/api/import/file', {
    method: 'POST',
    cookie: userCookie,
    body: {
      format: 'json',
      region: 'jp',
      name: '私服窗口拼接测试',
      player: { name: '私服窗口拼接测试', rating: 16.5, net: { lastPlay: '2026-12-28 14:00:00' } },
      scores: [{ id: oldPoolSong.id, level_index: 3, score: 1007500 }],
      recents: stitchW1
    }
  });
  assert.equal(st1.status, 200, st1.text);
  const stitchSid = st1.json.sourceId;
  const st1List = await reqJson(`/api/sources/${encodeURIComponent(stitchSid)}/recents?page=1&limit=50`, { cookie: userCookie });
  assert.equal(st1List.json.total, 30, '1st undated window inserts 30 estimated plays');
  assert.equal(st1List.json.items[0].time_precision, 'estimated');

  const st2 = await reqJson('/api/import/file', {
    method: 'POST',
    cookie: userCookie,
    body: {
      sourceId: stitchSid,
      expectedRevision: st1.json.meta.importRevision,
      format: 'json',
      region: 'jp',
      name: '私服窗口拼接测试',
      player: { name: '私服窗口拼接测试', rating: 16.5, net: { lastPlay: '2026-12-28 14:00:00' } },
      scores: [{ id: oldPoolSong.id, level_index: 3, score: 1007500 }],
      recents: stitchW1
    }
  });
  assert.equal(st2.status, 200, st2.text);
  const st2List = await reqJson(`/api/sources/${encodeURIComponent(stitchSid)}/recents?page=1&limit=50`, { cookie: userCookie });
  assert.equal(st2List.json.total, 30, '2nd identical undated window inserts 0 duplicates (shiftK=0)');

  const new4 = Array.from({ length: 4 }, (_, i) => {
    const s = masterCharts[16 + i];
    return { id: s.id, song_name: s.title, level_index: 3, score: 1009100 + i * 10 };
  });
  const stitchW3 = [...new4, ...stitchW1.slice(0, 26)];
  const st3 = await reqJson('/api/import/file', {
    method: 'POST',
    cookie: userCookie,
    body: {
      sourceId: stitchSid,
      expectedRevision: st2.json.meta.importRevision,
      format: 'json',
      region: 'jp',
      name: '私服窗口拼接测试',
      player: { name: '私服窗口拼接测试', rating: 16.5, net: { lastPlay: '2026-12-28 15:20:00' } },
      scores: [{ id: oldPoolSong.id, level_index: 3, score: 1007500 }],
      recents: stitchW3
    }
  });
  assert.equal(st3.status, 200, st3.text);
  const st3List = await reqJson(`/api/sources/${encodeURIComponent(stitchSid)}/recents?page=1&limit=50`, { cookie: userCookie });
  assert.equal(st3List.json.total, 34, '3rd shifted window stitches +4 plays -> 34 total');
  assert.equal(st3List.json.items[0].id, new4[0].id, 'newest stitched play is at index 0');
  assert.equal(st3List.json.items[3].id, new4[3].id, '4th newest stitched play is at index 3');
  assert.equal(st3List.json.items[4].id, stitchW1[0].id, 'previous window head follows immediately at index 4');
  console.log('1b. Undated sequence-overlap estimation stitching PASS (30 -> 30 -> 34)');

  // Create timed challenge starting at T_CH_START (strictly AFTER preStartPlays!)
  const chId = 'ch-playlog-start-' + randomBytes(4).toString('hex');
  await DB.prepare(`INSERT INTO dev_challenges(id,title,description,songs_json,tiers_json,pick_count,strict_order,status,starts_at,ends_at,sort_order,created_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
    .bind(
      chId,
      '课题开始时间过滤回归测试',
      '验证仅读取 startsAt 之后的最近游玩，且支持 >50 局历史',
      JSON.stringify(chSongs.map(s => ({ id: s.id, difficulty: 3 }))),
      JSON.stringify([{ id: 't1', name: '达标档', minTotalScore: 3000000, reward: '测试通过', collectibleIds: [], currencyAmount: 0 }]),
      3, 1, 'active', T_CH_START, null, 0, 'test-admin', now, now
    ).run();

  // Check challenges with ONLY pre-start plays -> must NOT clear!
  const checkBefore = await reqJson('/api/challenges/check', { method: 'POST', cookie: userCookie, body: {} });
  assert.equal(checkBefore.status, 200, checkBefore.text);
  assert.equal(checkBefore.json.completedChallenges.length, 0, 'plays strictly before startsAt must NOT clear challenge');

  // Now insert a qualifying 3-song run AFTER T_CH_START, followed by 55 filler plays (pushing the run past the 50-item payload cap!)
  const runStartMs = T_CH_START + 300000;
  const postStartRun = chSongs.map((s, idx) => ({
    song_id: s.id,
    song_name: s.title,
    score: 1008500,
    ms: runStartMs + idx * 180000
  }));
  const fillersAfter = Array.from({ length: 55 }, (_, i) => ({
    song_id: fillerSong.id,
    song_name: fillerSong.title,
    score: 1002000 + i,
    ms: runStartMs + (3 + i) * 180000
  }));
  const insertPlayStmt = `INSERT OR IGNORE INTO source_playlogs(source_id,user_id,provider,song_id,level_index,song_name,level,score,rank,full_combo,full_chain,clear,play_time,played_at_ms,track,is_new_record,time_precision,seq_order,dedup_key,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`;
  await DB.batch([...postStartRun, ...fillersAfter].map((p, idx) =>
    DB.prepare(insertPlayStmt).bind(
      lxnsId, userId, 'lxns', p.song_id, 3, p.song_name, '14', p.score, 'sss', 'alljustice', null, 'clear',
      new Date(p.ms).toISOString(), p.ms, null, 0, 'minute', 0, `d:${p.ms}:${p.song_id}:3:${p.score}:`, now + idx
    )
  ));
  // Update LXNS payload.recents to ONLY the newest 50 filler plays (none of the qualifying 3 songs are in payload.recents anymore!)
  const newest50Fillers = fillersAfter.slice(-50).reverse().map(p => ({
    id: p.song_id,
    song_name: p.song_name,
    level_index: 3,
    score: p.score,
    full_combo: 'alljustice',
    play_time: new Date(p.ms).toISOString()
  }));
  await DB.prepare('UPDATE sources SET payload=? WHERE id=?').bind(JSON.stringify({
    player: { name: 'LXNSPlayer', rating: 16.9, friend_code: '777888999000111' },
    scores: lxnsScores,
    recents: newest50Fillers,
    meta: { provider: '落雪 LXNS', authMethod: 'personal', recentsStatus: 'ready', readAt: new Date(now).toISOString() }
  }), lxnsId).run();

  const checkAfter = await reqJson('/api/challenges/check', { method: 'POST', cookie: userCookie, body: {} });
  assert.equal(checkAfter.status, 200, checkAfter.text);
  assert.ok(checkAfter.json.completedChallenges.some(c => c.challengeId === chId || c.tierId === 't1'), 'post-startsAt run buried >50 plays deep in source_playlogs must still clear challenge: ' + JSON.stringify(checkAfter.json));
  console.log('2. Challenge startsAt strict post-start boundary (>50 plays deep) PASS');

  // 4. Merged recents API across LXNS + RinNET
  const mergedApi = await reqJson(`/api/recents/merged?sourceIds=${encodeURIComponent(lxnsId + ',' + rinId)}&page=1&limit=50`, { cookie: userCookie });
  assert.equal(mergedApi.status, 200, mergedApi.text);
  assert.equal(mergedApi.json.mode, 'merged');
  assert.ok(mergedApi.json.total >= 88, 'merged total includes LXNS (58+) + RinNET (30), got ' + mergedApi.json.total);
  assert.equal(mergedApi.json.hasMore, true);
  const mergedApiP2 = await reqJson(`/api/recents/merged?sourceIds=${encodeURIComponent(lxnsId + ',' + rinId)}&page=2&limit=50`, { cookie: userCookie });
  const allMergedItems = [...mergedApi.json.items, ...mergedApiP2.json.items];
  assert.ok(allMergedItems.some(it => it.source_provider === 'lxns' && it.source_name === '落雪'), 'merged includes LXNS rows with source_name');
  assert.ok(allMergedItems.some(it => it.source_provider === 'rinnet' && it.source_name === 'RinNET' && it.time_precision === 'estimated'), 'merged includes RinNET estimated rows with source_name');
  console.log('3. Merged /api/recents/merged API PASS:', { total: mergedApi.json.total });

  // 5. Playwright Browser E2E on Desktop (1440x900) & Mobile (390x844)
  for (const vp of [{ name: 'desktop', width: 1440, height: 900 }, { name: 'mobile', width: 390, height: 844 }]) {
    const ctx = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      isMobile: vp.width < 768,
      hasTouch: vp.width < 768
    });
    await ctx.addCookies([{ name: 'chuni_session', value: sessTok, url: server.url }]);
    const page = await ctx.newPage();
    const pageErrors = [];
    page.on('pageerror', e => pageErrors.push(e.message));

    await page.goto(server.url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof siteUser !== 'undefined' && Boolean(siteUser) && Array.isArray(cloudSources) && cloudSources.length >= 3 && typeof choosePersonalSource === 'function' && Array.isArray(rows) && rows.length > 100, null, { timeout: 20000 });

    // (a) Combined mode first so provenanceMap105 gets populated with RinNET badges, then check Merged Recents (#122④)!
    await page.evaluate(async ([a, b]) => {
      await choosePersonalSource('combined', { mode: 'best', enabled: [a, b], order: [a, b] });
      tab = 'records';
      recordsView = 'recents';
      page = 1;
      render();
    }, [lxnsId, rinId]);
    await page.waitForSelector('#recentsLoadMore', { timeout: 15000 });

    const mergedUi = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('#cards .scorecard')];
      return {
        title: document.querySelector('#listTitle')?.textContent?.trim() || '',
        loadMore: document.querySelector('#recentsLoadMore')?.textContent?.trim() || '',
        sourceBadges: cards.map(c => c.querySelector('.recent-source-badge')?.textContent?.trim() || ''),
        provenanceBadges: document.querySelectorAll('#cards .provenance-badge105').length,
        timeBadges: cards.slice(0, 5).map(c => c.querySelector('.recent-time-badge')?.textContent?.trim() || ''),
        overflow: document.documentElement.scrollWidth - window.innerWidth
      };
    });
    assert.ok(mergedUi.title.includes('已显示 50 / 共'), vp.name + ' merged title shows >50 total: ' + mergedUi.title);
    assert.ok(mergedUi.sourceBadges.some(s => s === '落雪'), vp.name + ' merged recents displays actual source badge');
    assert.equal(mergedUi.provenanceBadges, 0, vp.name + ' recents must never show best-score provenance-badge105');
    assert.ok(mergedUi.timeBadges.every(t => /\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}/.test(t) && !/\bT\d+\b/.test(t)), vp.name + ' time badges show date+time without Track: ' + JSON.stringify(mergedUi.timeBadges));
    assert.ok(mergedUi.overflow <= 2, `${vp.name} merged recents overflow=${mergedUi.overflow}px`);

    // Click Load More -> pulls page 2 (including RinNET estimated rows!)
    await page.locator('#recentsLoadMore').click();
    await page.waitForFunction(() => Array.isArray(list) && list.length > 50, null, { timeout: 15000 });
    const afterLoadMore = await page.evaluate(() => ({
      count: list.length,
      hasRinEstimated: list.some(r => r.source_provider === 'rinnet' && r.time_precision === 'estimated')
    }));
    assert.ok(afterLoadMore.count > 50, vp.name + ' clicking 加载更多 loads >50 recents, got ' + afterLoadMore.count);
    assert.ok(afterLoadMore.hasRinEstimated, vp.name + ' page 2 contains RinNET estimated rows');

    // (b) Switch to single source (JSON with 75 plays) -> verify no provenance-badge105 (#116), no Track, >50 load more!
    await page.evaluate(async sid => {
      await choosePersonalSource(sid);
      tab = 'records';
      recordsView = 'recents';
      page = 1;
      render();
    }, jsonSourceId);
    await page.waitForSelector('#recentsLoadMore', { timeout: 15000 });
    const singleUi = await page.evaluate(() => ({
      title: document.querySelector('#listTitle')?.textContent?.trim() || '',
      provCount: document.querySelectorAll('#cards .provenance-badge105').length,
      srcBadgeCount: document.querySelectorAll('#cards .recent-source-badge').length,
      firstTime: document.querySelector('#cards .recent-time-badge')?.textContent?.trim() || ''
    }));
    assert.ok(singleUi.title.includes('共 75 条'), vp.name + ' single-source JSON shows all 75 archived plays: ' + singleUi.title);
    assert.equal(singleUi.provCount, 0, vp.name + ' single-source recents has ZERO RinNET+他源灯 provenance badges (#116)');
    assert.equal(singleUi.srcBadgeCount, 0, vp.name + ' single-source recents hides redundant source badge');
    assert.ok(/\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}/.test(singleUi.firstTime) && !/\bT\d+\b/.test(singleUi.firstTime), vp.name + ' single-source time badge has date+time and NO Track: ' + singleUi.firstTime);

    // (c) Todo list B30 / N20 filter (#119)
    if (vp.name === 'desktop') {
      const picked = await page.evaluate(async () => {
        const sc = ratingScope(libraryRegion, constantVersion);
        const verOf = r => (typeof ratingPoolVersion127 === 'function' ? ratingPoolVersion127(r) : (r.chartVersion ?? r.version));
        const newR = rows.find(r => r.level_index === 3 && sc.newVersions.includes(verOf(r)));
        const oldR = rows.find(r => r.level_index === 3 && !sc.newVersions.includes(verOf(r)));
        if (!oldR || !newR) return null;
        if (!window.DeepChuni105.isInTodo(oldR.id, 3)) await window.DeepChuni105.addTodo(oldR, { targetType: 'score', targetValue: 1007500 }, '');
        if (!window.DeepChuni105.isInTodo(newR.id, 3)) await window.DeepChuni105.addTodo(newR, { targetType: 'score', targetValue: 1007500 }, '');
        await window.DeepChuni105.openTodoQueue();
        return { oldTitle: oldR.title, newTitle: newR.title };
      });
      assert.ok(picked && picked.oldTitle && picked.newTitle, 'found both B30 and N20 rows for active region');
      await page.waitForSelector('#todoQueueDialog105[open] #todoFiltersToggle', { timeout: 10000 });
      await page.click('#todoQueueDialog105 #todoFiltersToggle');
      await page.waitForSelector('#todoQueueDialog105 [data-todo-pool="b30"]:not([disabled])', { timeout: 8000 });
      await page.waitForSelector('#todoQueueDialog105 [data-todo-pool="n20"]:not([disabled])', { timeout: 8000 });

      await page.click('#todoQueueDialog105 [data-todo-pool="b30"]');
      const b30Titles = await page.$$eval('#todoQueueDialog105 .todo-row .course-row-open', els => els.map(e => e.textContent.trim()));
      assert.ok(b30Titles.includes(picked.oldTitle) && !b30Titles.includes(picked.newTitle), 'Todo B30 filter shows only B30 old-pool song: ' + JSON.stringify(b30Titles));

      await page.click('#todoQueueDialog105 [data-todo-pool="n20"]');
      const n20Titles = await page.$$eval('#todoQueueDialog105 .todo-row .course-row-open', els => els.map(e => e.textContent.trim()));
      assert.ok(n20Titles.includes(picked.newTitle) && !n20Titles.includes(picked.oldTitle), 'Todo N20 filter shows only N20 new-pool song: ' + JSON.stringify(n20Titles));

      await page.click('#todoQueueDialog105 [data-todo-pool="n20"]');
      const allTitles = await page.$$eval('#todoQueueDialog105 .todo-row .course-row-open', els => els.map(e => e.textContent.trim()));
      assert.ok(allTitles.includes(picked.oldTitle) && allTitles.includes(picked.newTitle), 'Toggling active N20 chip off restores both songs');
      console.log('4. Todo B30/N20 filter (#119) PASS');
    }

    assert.deepEqual(pageErrors, [], vp.name + ' zero page errors');
    console.log(`5. Browser (${vp.name} ${vp.width}x${vp.height}) PASS`);
    await ctx.close();
  }
} finally {
  await browser.close();
  await server.close();
}
console.log('PASS playlog-archive-and-todo-b50: unlimited playlogs, RinNET overlap stitching, merged recents, #116/#119/#122, and challenge startsAt boundary!');
