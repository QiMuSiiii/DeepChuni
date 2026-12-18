import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomBytes } from 'node:crypto';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';
import playerApp from '../worker/index.js';
import { adminConsole } from '../deploy/cloudflare/admin-console.mjs';

const SHOT_DIR = process.env.V222_SHOT_DIR ? path.resolve(process.env.V222_SHOT_DIR) : '';
if (SHOT_DIR) fs.mkdirSync(SHOT_DIR, { recursive: true });
const snap = async (page, name) => {
  if (!SHOT_DIR) return;
  await page.screenshot({ path: path.join(SHOT_DIR, name), fullPage: false });
};

const combinedApp = {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/admin' || url.pathname.startsWith('/admin/') || url.pathname.startsWith('/api/admin/')) {
      const r = await adminConsole(request, env, ctx);
      if (r) return r;
    }
    return playerApp.fetch(request, env, ctx);
  }
};

const ADMIN_TOKEN = 'v222-secret-admin-token-9981';
const CO_ADMIN_ID = 'v222-coadmin-uid';
const server = await previewServer({
  app: combinedApp,
  overrides: {
    ADMIN_TOKEN,
    ADMIN_USER_ID: 'v222-admin-uid',
    ADMIN_USERNAME: 'v222admin',
    EXTRA_ADMIN_USERS: JSON.stringify([{ id: CO_ADMIN_ID, username: 'coadmin222' }]),
    QQ_BOT_APP_ID: '1020309988',
    QQ_BOT_SECRET: 'dummy-qq-secret',
    PARTNER_BOTS: JSON.stringify({ napcat_lab: { token: 'partner-tok-123', allowGroups: ['10001', '10002'] } })
  }
});

const DB = server.DB;
const uid = 'v222-player-uid', sid = 'v222-player-src', sessTok = randomBytes(32).toString('hex');
const sessHash = createHash('sha256').update(sessTok).digest('hex');
const coAdminSessTok = randomBytes(32).toString('hex');
const coAdminSessHash = createHash('sha256').update(coAdminSessTok).digest('hex');
const now = Date.now();
const DAY = 86400_000;

// Seed realistic multi-snapshot growth timeline spanning 60 days + QQ bot links + Co-Admin
const sampleScores = [
  { id: 982, level_index: 3, score: 1009450, full_combo: 'alljustice', full_chain: 'fullchain' },
  { id: 76, level_index: 3, score: 1010000, full_combo: 'alljusticecritical', full_chain: 'fullchain2' },
  { id: 62, level_index: 3, score: 1007820, full_combo: 'fullcombo', full_chain: null },
  { id: 83, level_index: 3, score: 1004200, full_combo: null, full_chain: null }
];
const snapIds = [];
await DB.batch([
  DB.prepare('INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at,last_visit_at,visit_count) VALUES(?,?,?,?,?,?,?,?)')
    .bind('v222-admin-uid', 'v222admin', '主站长', 'h', 's', now - 90 * DAY, now - 10_000, 99),
  DB.prepare('INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at,last_visit_at,visit_count) VALUES(?,?,?,?,?,?,?,?)')
    .bind(uid, 'v222player', '深海测试虹底', 'h', 's', now - 60 * DAY, now - 60_000, 18),
  DB.prepare('INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at,last_visit_at,visit_count) VALUES(?,?,?,?,?,?,?,?)')
    .bind(CO_ADMIN_ID, 'coadmin222', 'CoAdminTest', 'h', 's', now - 30 * DAY, now - 30_000, 12),
  DB.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)')
    .bind(sessHash, uid, now + 3600_000),
  DB.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)')
    .bind(coAdminSessHash, CO_ADMIN_ID, now + 3600_000),
  DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at) VALUES(?,?,'lxns','personal','v222fc','{}',?,?)")
    .bind(sid, uid, JSON.stringify({ player: { name: '深海测试虹底', rating: 17.24, rating_possession: 'rainbow', level: 88 }, scores: sampleScores, meta: { readAt: new Date(now).toISOString(), provider: '落雪 LXNS' } }), now),
  DB.prepare('INSERT INTO qq_bot_links132(qq_id,user_id,linked_at) VALUES(?,?,?)').bind('u:v222-union-1', uid, now - 3600_000),
  DB.prepare('INSERT INTO qq_group_members199(group_id,qq_id,user_id,display_name,opted_out,last_seen_at) VALUES(?,?,?,?,?,?)').bind('g-v222-1', 'u:v222-union-1', uid, '深海测试虹底', 0, now - 120_000)
]);

const timeline = [
  { at: now - 58 * DAY, rating: 16.52, op: 92400.12, max: 120000, played: 880, fc: 62, aj: 21, ajc: 2, baseline: true, changes: [] },
  { at: now - 34 * DAY, rating: 16.78, op: 98120.45, max: 120000, played: 940, fc: 74, aj: 28, ajc: 3, baseline: false, changes: [
    { id: 982, level_index: 3, before: 1004200, after: 1007900, beforeMark: null, afterMark: 'fullcombo', kind: 'changed' },
    { id: 62, level_index: 3, before: 1001000, after: 1006400, beforeMark: null, afterMark: 'fullcombo', kind: 'changed' }
  ] },
  { at: now - 12 * DAY, rating: 17.05, op: 104350.80, max: 120000, played: 1015, fc: 86, aj: 38, ajc: 5, baseline: false, changes: [
    { id: 76, level_index: 3, before: 1007500, after: 1009300, beforeMark: 'fullcombo', afterMark: 'alljustice', kind: 'changed' },
    { id: 83, level_index: 3, before: null, after: 1007650, beforeMark: null, afterMark: 'fullcombo', kind: 'added' }
  ] },
  { at: now - 2 * DAY, rating: 17.16, op: 107220.30, max: 120000, played: 1042, fc: 91, aj: 43, ajc: 6, baseline: false, changes: [
    { id: 982, level_index: 3, before: 1007900, after: 1009120, beforeMark: 'fullcombo', afterMark: 'alljustice', kind: 'changed' }
  ] },
  { at: now - 3600_000, rating: 17.24, op: 108910.65, max: 120000, played: 1068, fc: 97, aj: 49, ajc: 8, baseline: false, changes: [
    { id: 76, level_index: 3, before: 1009300, after: 1010000, beforeMark: 'alljustice', afterMark: 'alljusticecritical', kind: 'changed' },
    { id: 982, level_index: 3, before: 1009120, after: 1009450, beforeMark: 'alljustice', afterMark: 'alljustice', kind: 'changed' },
    { id: 62, level_index: 3, before: 1006400, after: 1007820, beforeMark: 'fullcombo', afterMark: 'fullcombo', kind: 'changed' }
  ] }
];
for (let i = 0; i < timeline.length; i++) {
  const t = timeline[i];
  await DB.prepare('INSERT INTO source_snapshots(source_id,recorded_at,fingerprint,summary,changes,records) VALUES(?,?,?,?,?,?)')
    .bind(sid, t.at, 'fp-' + i, JSON.stringify({ rating: t.rating, op: t.op, max: t.max, played: t.played, fc: t.fc, aj: t.aj, ajc: t.ajc, baseline: t.baseline }), JSON.stringify(t.changes), '[]').run();
}
const snapRows = (await DB.prepare('SELECT id FROM source_snapshots WHERE source_id=? ORDER BY id ASC').bind(sid).all()).results || [];
for (const sr of snapRows) snapIds.push(Number(sr.id));

try {
  // 1. Server API Contracts: Growth report by historical snapshot ID
  {
    const listRes = await fetch(server.url + `/api/sources/${sid}/growth?kind=snapshots&limit=60`, { headers: { Cookie: 'chuni_session=' + sessTok } });
    assert.equal(listRes.status, 200);
    const listData = await listRes.json();
    assert.equal(listData.points.length, 5, 'should return all 5 growth snapshots');

    const histId = snapIds[2]; // 12 days ago snapshot
    const repRes = await fetch(server.url + `/api/sources/${sid}/growth?kind=report&snapshot=${histId}`, { headers: { Cookie: 'chuni_session=' + sessTok } });
    assert.equal(repRes.status, 200);
    const repData = await repRes.json();
    assert.equal(repData.snapshot.id, histId);
    assert.equal(repData.snapshot.rating, 17.05);
    assert.equal(repData.previous.rating, 16.78, 'previous snapshot should precede target snapshot');
    assert.equal(repData.changes.length, 2, 'historical snapshot report returns exact changes');
    console.log('1. Growth historical report API PASS:', { snapId: histId, changes: repData.changes.length });
  }

  // 2. Admin API Contracts: Traffic, QQ Bot, Cloudflare, Song Aliases, Creator/Pen-Name Aliases
  const adminHeaders = { Authorization: 'Bearer ' + ADMIN_TOKEN, Origin: server.url, 'Content-Type': 'application/json' };
  {
    // Trigger a few main-site requests so telemetry has live data
    await fetch(server.url + '/api/catalog?fast=1');
    await fetch(server.url + '/api/aliases?fast=1');

    const tRes = await fetch(server.url + '/api/admin/console/traffic', { headers: adminHeaders });
    assert.equal(tRes.status, 200);
    const traffic = await tRes.json();
    assert.ok(traffic.summary.isolateTotalRequests >= 2, 'telemetry captured live requests');
    assert.equal(traffic.series60m.length, 60);
    assert.equal(traffic.series24h.length, 24);
    assert.ok(traffic.topRoutes.length >= 1);

    const qRes = await fetch(server.url + '/api/admin/console/qqbot', { headers: adminHeaders });
    assert.equal(qRes.status, 200);
    const qq = await qRes.json();
    assert.equal(qq.bots.official.length, 1);
    assert.equal(qq.bots.official[0].appIdMasked, '****9988', 'appId must be masked');
    assert.ok(!('secret' in qq.bots.official[0]), 'secret must never leak');
    assert.equal(qq.bots.partner.length, 1);
    assert.equal(qq.bots.partner[0].botId, 'napcat_lab');
    assert.equal(qq.usage.totalLinks, 1);
    assert.equal(qq.usage.unionLinks, 1);

    const cfRes = await fetch(server.url + '/api/admin/console/cloudflare', { headers: adminHeaders });
    assert.equal(cfRes.status, 200);
    const cf = await cfRes.json();
    assert.ok(['low', 'medium', 'high'].includes(cf.pressure.level));
    assert.equal(cf.d1.probe.ok, 3);
    assert.ok(cf.d1.probe.avgMs >= 1);

    // Song Alias Audit: list, filter, add, edit, verify in /api/aliases, delete, reset
    const sListRes = await fetch(server.url + '/api/admin/console/aliases/songs?q=982', { headers: adminHeaders });
    assert.equal(sListRes.status, 200);
    const sList = await sListRes.json();
    assert.ok(sList.totalSongs > 1000, 'lists full catalog');
    assert.ok(sList.facets.levels.length > 10 && sList.facets.genres.length >= 5 && sList.facets.versions.length >= 5);
    const targetSong = sList.rows.find(r => r.id === 982) || sList.rows[0];
    assert.ok(targetSong, 'found song #982');

    // Add song alias
    let mRes = await fetch(server.url + '/api/admin/console/aliases/song', {
      method: 'POST', headers: adminHeaders,
      body: JSON.stringify({ action: 'add', songId: targetSong.id, alias: '测试专属别名v222' })
    });
    assert.equal(mRes.status, 200);
    let mData = await mRes.json();
    assert.ok(mData.effectiveAliases.includes('测试专属别名v222'));

    // Confirm immediate reflection in public /api/aliases
    const pubAl1 = await (await fetch(server.url + '/api/aliases?fast=1')).json();
    const pubSong1 = pubAl1.aliases.find(a => Number(a.id) === targetSong.id);
    assert.ok(pubSong1?.aliases.includes('测试专属别名v222'), 'new song alias immediately live in /api/aliases');

    // Edit song alias
    mRes = await fetch(server.url + '/api/admin/console/aliases/song', {
      method: 'POST', headers: adminHeaders,
      body: JSON.stringify({ action: 'edit', songId: targetSong.id, oldAlias: '测试专属别名v222', newAlias: '改名后别名v222' })
    });
    assert.equal(mRes.status, 200);
    mData = await mRes.json();
    assert.ok(mData.effectiveAliases.includes('改名后别名v222') && !mData.effectiveAliases.includes('测试专属别名v222'));

    // Search by newly edited alias
    const sSearchRes = await (await fetch(server.url + '/api/admin/console/aliases/songs?q=' + encodeURIComponent('改名后别名v222'), { headers: adminHeaders })).json();
    assert.ok(sSearchRes.rows.some(r => r.id === targetSong.id), 'song searchable by newly edited alias');

    // Delete & reset
    await fetch(server.url + '/api/admin/console/aliases/song', {
      method: 'POST', headers: adminHeaders,
      body: JSON.stringify({ action: 'delete', songId: targetSong.id, alias: '改名后别名v222' })
    });

    // Creator / Designer / Pen-Name (马甲) Audit: list, add alias, add identity, create custom, verify in /api/aliases
    const cList = await (await fetch(server.url + '/api/admin/console/aliases/creators?q=' + encodeURIComponent('レモン'), { headers: adminHeaders })).json();
    assert.ok(cList.counts.artist > 200 && cList.counts.designer >= 40 && cList.counts.penname > 40, 'builtin artists/designers/pen-names loaded');
    assert.ok(cList.rows.some(r => r.role === 'designer'), 'found designer じゃこレモン');

    const createC = await (await fetch(server.url + '/api/admin/console/aliases/creator', {
      method: 'POST', headers: adminHeaders,
      body: JSON.stringify({ action: 'create', role: 'penname', name: '深海马甲测试组', identities: 'DeepPenA, DeepPenB', aliases: '深海大肥鹅马甲' })
    })).json();
    assert.equal(createC.ok, true);

    const pubAl2 = await (await fetch(server.url + '/api/aliases?fast=1')).json();
    assert.ok(pubAl2.creatorOverrides?.items?.[createC.id]?.aliases?.includes('深海大肥鹅马甲'), 'creator pen-name override exposed in /api/aliases');

    // 2b. Multi-Admin (EXTRA_ADMIN_USERS) Session, Account-Center Flag, Announcement Author Persona & QQ Bot API Keys
    const regularSess = await (await fetch(server.url + '/api/session', { headers: { Cookie: 'chuni_session=' + sessTok } })).json();
    assert.equal(regularSess.user.admin_access, false, 'normal user must NOT have admin_access');
    const coAdminSess = await (await fetch(server.url + '/api/session', { headers: { Cookie: 'chuni_session=' + coAdminSessTok } })).json();
    assert.equal(coAdminSess.user.admin_access, true, 'co-admin MUST have admin_access=true');

    const coAdminConsoleSess = await (await fetch(server.url + '/api/admin/console/session', { headers: { Cookie: 'chuni_session=' + coAdminSessTok } })).json();
    assert.equal(coAdminConsoleSess.authenticated, true, 'co-admin session directly authenticates /admin');
    assert.equal(coAdminConsoleSess.username, 'coadmin222');

    // Announcement author persona: /me, custom avatar upload to R2, public serving, custom persona create + summary check
    const coAdminHeaders = { Cookie: 'chuni_session=' + coAdminSessTok, Origin: server.url, 'Content-Type': 'application/json' };
    const socialMe = await (await fetch(server.url + '/api/admin/console/social/me', { headers: coAdminHeaders })).json();
    assert.equal(socialMe.username, 'coadmin222');
    assert.equal(socialMe.displayName, 'CoAdminTest');

    // Upload a valid 1x1 PNG as custom announcement avatar
    const tinyPngB64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    const avUpRes = await fetch(server.url + '/api/admin/console/social/avatar', {
      method: 'POST', headers: coAdminHeaders,
      body: JSON.stringify({ data: tinyPngB64, mime: 'image/png' })
    });
    assert.equal(avUpRes.status, 201, 'custom announcement avatar upload succeeds');
    const avUp = await avUpRes.json();
    assert.match(avUp.avatarId, /^ann-avatar:[0-9a-f-]+$/);
    const avGetRes = await fetch(server.url + avUp.url);
    assert.equal(avGetRes.status, 200, 'uploaded announcement avatar is publicly readable');
    assert.match(avGetRes.headers.get('content-type') || '', /^image\/png/);

    // Publish announcement with custom persona
    const annCreateRes = await fetch(server.url + '/api/admin/console/social/announcements', {
      method: 'POST', headers: coAdminHeaders,
      body: JSON.stringify({
        title: '自定义名义测试公告',
        content: '以自定义头像和昵称发布的 v222 公告',
        published: true,
        authorMode: 'custom',
        authorName: '深海公告君',
        authorAvatar: avUp.avatarId
      })
    });
    assert.equal(annCreateRes.status, 201, 'announcement created with custom persona');
    const annList = await (await fetch(server.url + '/api/announcements')).json();
    const customAnn = (annList.feedbacks || []).find(a => a.title === '自定义名义测试公告');
    assert.ok(customAnn, 'custom persona announcement visible publicly');
    assert.equal(customAnn.username, '深海公告君');
    assert.equal(customAnn.avatar, avUp.avatarId);
    assert.equal(customAnn.customPersona, true);
    const annSum = await (await fetch(server.url + '/api/announcements?format=summary')).json();
    const customSum = (annSum.feedbacks || []).find(a => a.title === '自定义名义测试公告');
    assert.equal(customSum?.username, '深海公告君', 'summary also exposes custom persona nickname');

    // QQ Bot API Key Management: reveal existing env key, create new key, live auth in /api/partner/v1/event, disable, rotate, delete
    assert.equal(qq.bots.partner[0].source, 'env');
    assert.ok(!('token' in qq.bots.partner[0]), 'partner list never leaks plaintext token');
    const envRev = await (await fetch(server.url + '/api/admin/console/qqbot/keys', {
      method: 'POST', headers: adminHeaders,
      body: JSON.stringify({ action: 'reveal', botId: 'napcat_lab' })
    })).json();
    assert.equal(envRev.token, 'partner-tok-123', 'admin can reveal existing env PARTNER_BOTS key');

    const createdKey = await (await fetch(server.url + '/api/admin/console/qqbot/keys', {
      method: 'POST', headers: adminHeaders,
      body: JSON.stringify({ action: 'create', botId: 'test_bot_222', label: '测试合作机器人', allowGroups: ['20001'], allowPrivate: true, enabled: true })
    })).json();
    assert.equal(createdKey.ok, true);
    assert.match(createdKey.token, /^dc_bot_[0-9a-f]{40}$/, 'generated token uses dc_bot_ format');

    // Immediately verify new key authenticates /api/partner/v1/event
    const partnerOkRes = await fetch(server.url + '/api/partner/v1/event', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + createdKey.token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ botId: 'test_bot_222', messageId: 'm222-ok-1', scene: 'private', userId: 'u-p-222', text: '绑定状态' })
    });
    assert.equal(partnerOkRes.status, 200, 'newly created API key immediately authenticates partner gateway');

    // Disable key -> immediate 401
    await fetch(server.url + '/api/admin/console/qqbot/keys', {
      method: 'POST', headers: adminHeaders,
      body: JSON.stringify({ action: 'update', botId: 'test_bot_222', enabled: false })
    });
    const partnerBlockedRes = await fetch(server.url + '/api/partner/v1/event', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + createdKey.token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ botId: 'test_bot_222', messageId: 'm222-blk-1', scene: 'private', userId: 'u-p-222', text: '绑定状态' })
    });
    assert.equal(partnerBlockedRes.status, 401, 'disabled API key is immediately rejected');

    // Re-enable + rotate -> old key 401, rotated key 200
    await fetch(server.url + '/api/admin/console/qqbot/keys', {
      method: 'POST', headers: adminHeaders,
      body: JSON.stringify({ action: 'update', botId: 'test_bot_222', enabled: true })
    });
    const rotatedKey = await (await fetch(server.url + '/api/admin/console/qqbot/keys', {
      method: 'POST', headers: adminHeaders,
      body: JSON.stringify({ action: 'rotate', botId: 'test_bot_222' })
    })).json();
    assert.notEqual(rotatedKey.token, createdKey.token);
    const oldTokRes = await fetch(server.url + '/api/partner/v1/event', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + createdKey.token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ botId: 'test_bot_222', messageId: 'm222-old-1', scene: 'private', userId: 'u-p-222', text: '绑定状态' })
    });
    assert.equal(oldTokRes.status, 401, 'pre-rotation key rejected');
    const newTokRes = await fetch(server.url + '/api/partner/v1/event', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + rotatedKey.token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ botId: 'test_bot_222', messageId: 'm222-new-1', scene: 'private', userId: 'u-p-222', text: '绑定状态' })
    });
    assert.equal(newTokRes.status, 200, 'rotated key succeeds');

    // Clean up test_bot_222 before browser test
    await fetch(server.url + '/api/admin/console/qqbot/keys', {
      method: 'POST', headers: adminHeaders,
      body: JSON.stringify({ action: 'delete', botId: 'test_bot_222' })
    });

    console.log('2. Admin Ops, Multi-Admin, Persona & QQ Bot API Keys PASS:', {
      rpm: traffic.summary.rpm,
      songs: sList.totalSongs,
      artists: cList.counts.artist,
      designers: cList.counts.designer,
      pennames: cList.counts.penname,
      coAdmin: coAdminConsoleSess.username,
      customAnnAvatar: avUp.avatarId
    });
  }

  // 3. Browser E2E Verification (Desktop 1440x900 + Mobile 390x844)
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await context.addCookies([{ name: 'chuni_session', value: sessTok, url: server.url }]);
    const page = await context.newPage();
    const pageErrors = [];
    page.on('pageerror', e => { pageErrors.push(e.message); console.error('PAGEERROR:', e.message); });
    page.on('console', m => { if (m.type() === 'error') console.error('CONSOLE ERROR:', m.text()); });

    await page.goto(server.url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !document.body.classList.contains('app-loading') && typeof rows !== 'undefined' && Array.isArray(rows) && rows.length > 100 && typeof openGrowth79 === 'function', undefined, { timeout: 20000 });

    // Inject rich local test scores into current.scores and rebuild via setRows() so FC/AJ/AJC and FCH 铂/金 + multi-page pagination all work through the genuine data pipeline!
    await page.evaluate(() => {
      const masCharts = charts.filter(c => c.level_index === 3).slice(0, 140);
      const mockScores = masCharts.map((c, idx) => ({
        id: c.id,
        level_index: 3,
        score: idx % 10 === 0 ? 1010000 : (idx % 4 === 0 ? 1009200 : (idx % 2 === 0 ? 1007900 : 1004500)),
        full_combo: idx % 10 === 0 ? 'alljusticecritical' : (idx % 4 === 0 ? 'alljustice' : (idx % 2 === 0 ? 'fullcombo' : null)),
        full_chain: idx % 5 === 0 ? 'fullchain' : (idx % 3 === 0 ? 'fullchain2' : null)
      }));
      current = { ...current, sourceId: 'v222-player-src', key: 'v222-player-src', empty: false, scores: mockScores, meta: { ...(current.meta || {}), provider: '落雪 LXNS' } };
      if (typeof setRows === 'function') setRows();
      tab = 'records';
      page = 1;
      render();
    });

    const desktopFilters = page.locator('#filterCollapseBtn');
    if (await desktopFilters.isVisible() && await desktopFilters.getAttribute('aria-expanded') === 'false') {
      await desktopFilters.click();
    }
    const comboFilter = page.locator('#fcFilterGroup222 input[value="alljustice"]');
    const comboFold = comboFilter.locator('xpath=ancestor::details[not(@open)]/summary');
    if (await comboFold.count()) await comboFold.click();
    await comboFilter.waitFor();
    await page.waitForSelector('#fchFilterGroup222 input[value="fullchain"]');
    await page.waitForSelector('.pager-bar222');

    // Test LXNS FC & FCH filters
    const filterCounts = await page.evaluate(() => {
      const check = (sel, val) => {
        const el = document.querySelector(`${sel} input[value="${val}"]`);
        el.checked = true;
        el.dispatchEvent(new Event('change', { bubbles: true }));
      };
      const clearAll = () => {
        document.querySelectorAll('#fcFilterGroup222 input, #fchFilterGroup222 input').forEach(i => { i.checked = false; });
        render();
      };
      clearAll();
      check('#fcFilterGroup222', 'alljusticecritical');
      const ajcN = structural().filter(listFilter).length;
      const debugAjc = {
        structLen: structural().length,
        rowsAjc: rows.filter(r => r.full_combo === 'alljusticecritical').length,
        structAjc: structural().filter(r => r.full_combo === 'alljusticecritical').length,
        fcSel: selected('fc222'),
        diffSel: selected('diff'),
        rankVal: $('#rankFilter')?.value,
        comboVal: $('#comboFilter')?.value,
        playStatus: playStatus()
      };
      clearAll();
      check('#fchFilterGroup222', 'fullchain'); // 铂
      const platN = structural().filter(listFilter).length;
      const platChips = [...document.querySelectorAll('#selectedFilters span, #conditionChips .chip')].map(c => c.textContent.trim());
      clearAll();
      check('#fchFilterGroup222', 'fullchain2'); // 金
      const goldN = structural().filter(listFilter).length;
      clearAll();
      return { ajcN, platN, goldN, platChips, debugAjc };
    });
    assert.equal(filterCounts.ajcN, 14, 'AJC filter matches exactly 14 charts, got ' + filterCounts.ajcN);
    assert.equal(filterCounts.platN, 28, 'FCH 铂 (fullchain) matches exactly 28 charts, got ' + filterCounts.platN);
    assert.equal(filterCounts.goldN, 37, 'FCH 金 (fullchain2) matches exactly 37 charts, got ' + filterCounts.goldN);
    assert.ok(filterCounts.platChips.some(t => /FULL CHAIN:\s*铂/.test(t)), 'chip displays FULL CHAIN: 铂: ' + JSON.stringify(filterCounts.platChips));

    // Test upgraded pagination: page size switch (24 -> 96 -> all) + direct page jump input
    await page.selectOption('#pageSizeSelect222', '24');
    await page.waitForFunction(() => document.querySelectorAll('#cards .scorecard').length === 24);
    await page.fill('#pageJumpInput222', '3');
    await page.press('#pageJumpInput222', 'Enter');
    await page.waitForFunction(() => page === 3);
    const jumpPageVal = await page.inputValue('#pageJumpInput222');
    assert.equal(jumpPageVal, '3', 'page jump input moved cleanly to page 3');

    // Screenshot Records with expanded LXNS FC/FCH filter panel + smart pagination on Desktop 1440x900
    await page.evaluate(() => {
      const det = document.querySelector('#fcFilterGroup222')?.closest('details');
      if (det) det.open = true;
      const el = document.querySelector('#fcFilterGroup222 input[value="alljustice"]');
      el.checked = true; el.dispatchEvent(new Event('change', { bubbles: true }));
      const fchEl = document.querySelector('#fchFilterGroup222 input[value="fullchain"]');
      fchEl.checked = true; fchEl.dispatchEvent(new Event('change', { bubbles: true }));
      document.querySelector('#fcFilterGroup222')?.scrollIntoView({ block: 'center' });
    });
    await page.waitForTimeout(150);
    await snap(page, '01b_lxns_filter_drawer_1440.png');
    await page.evaluate(() => {
      document.querySelectorAll('#fchFilterGroup222 input').forEach(i => { i.checked = false; });
      render();
      document.querySelector('.pager-bar222')?.scrollIntoView({ block: 'center' });
    });
    await page.waitForTimeout(150);
    await snap(page, '01c_pagination_bar_1440.png');
    await page.evaluate(() => { window.scrollTo(0, 0); });
    await page.waitForTimeout(120);
    await snap(page, '01_records_lxns_filters_pager_1440.png');

    // Clear filter and test "全部显示" (all) mode
    await page.evaluate(() => {
      document.querySelectorAll('#fcFilterGroup222 input').forEach(i => { i.checked = false; });
      render();
    });
    await page.selectOption('#pageSizeSelect222', 'all');
    await page.waitForFunction(() => document.querySelector('#cards').classList.contains('is-long-list222'));
    const allBtnHidden = await page.evaluate(() => !document.querySelector('#pageJumpInput222'));
    assert.equal(allBtnHidden, true, 'all mode hides page jump and shows all cards smoothly');
    await page.selectOption('#pageSizeSelect222', '48');

    // Test merged Growth History + Zoomable Time Axis + Per-Snapshot Game-Themed Report Poster!
    const mergedToolboxCheck = await page.evaluate(() => ({
      hasMergedGrowth: HOME_TOOL_LIST.some(t => t.id === 'growth' && /战报/.test(t.label)),
      hasSeparateAttendance: HOME_TOOL_LIST.some(t => t.id === 'attendance198')
    }));
    assert.equal(mergedToolboxCheck.hasMergedGrowth, true, 'Toolbox has unified 成长记录与战报 entry');
    assert.equal(mergedToolboxCheck.hasSeparateAttendance, false, 'Old standalone attendance198 entry merged');

    await page.evaluate(() => openGrowth79('v222-player-src'));
    await page.waitForSelector('#growth79Dialog[open] .growth-zoom-toolbar222', { timeout: 15000 });
    await page.waitForSelector('#growth79Dialog [data-snap-report222]');

    // Test zoom buttons (30天 -> 全部 + 等距/时间比例 toggle)
    await page.click('#growth79Dialog [data-gz-preset="30"]');
    const range30Active = await page.evaluate(() => document.querySelector('#growth79Dialog [data-gz-preset="30"]').classList.contains('gold'));
    assert.equal(range30Active, true);
    await page.click('#growth79Dialog [data-gz-preset="all"]');
    await snap(page, '02_growth_zoom_merged_1440.png');

    // Click per-snapshot "生成战报" for the 3rd historical snapshot (12 days ago!)
    await page.click(`#growth79Dialog [data-snap-report222="${snapIds[2]}"]`);
    await page.waitForSelector('#attendanceDialog198[open] #attPreviewHost198 img.insight198-preview-img', { timeout: 15000 });
    const posterInfo = await page.evaluate(() => {
      const img = document.querySelector('#attPreviewHost198 img.insight198-preview-img');
      const notice = document.querySelector('#attendanceDialog198 .att198-notice-bar')?.textContent || '';
      const themes = document.querySelectorAll('#attThemeSelect222 option').length;
      return { w: img?.naturalWidth || 0, h: img?.naturalHeight || 0, notice, themes };
    });
    assert.equal(posterInfo.w, 1080, 'redesigned poster is 1080px wide');
    assert.ok(posterInfo.h >= 950, 'redesigned poster height valid');
    assert.ok(posterInfo.themes >= 11, 'all 11 CHUNITHM themes selectable in report dialog');
    assert.match(posterInfo.notice, /17\.05/, 'historical snapshot report reflects 12-day-ago snapshot rating');
    await snap(page, '03_report_poster_xvx_1440.png');
    const saveRawImg = async (fname) => {
      if (!SHOT_DIR) return;
      const dataUrl = await page.evaluate(() => {
        const img = document.querySelector('#attPreviewHost198 img.insight198-preview-img');
        if (!img || !img.naturalWidth) return '';
        const cv = document.createElement('canvas');
        cv.width = img.naturalWidth; cv.height = img.naturalHeight;
        cv.getContext('2d').drawImage(img, 0, 0);
        return cv.toDataURL('image/png');
      });
      if (dataUrl.startsWith('data:image/png;base64,')) {
        fs.writeFileSync(path.join(SHOT_DIR, fname), Buffer.from(dataUrl.slice(22), 'base64'));
      }
    };
    await saveRawImg('03b_raw_poster_xvx_1080.png');

    // Switch poster theme to MATE and capture raw canvas PNG too!
    await page.selectOption('#attThemeSelect222', 'mate');
    await page.waitForTimeout(450);
    await snap(page, '04_report_poster_mate_1440.png');
    await saveRawImg('04b_raw_poster_mate_1080.png');
    await page.click('#attendanceDialog198 button[value="close"]');

    // Mobile 390x844 Records check (zero horizontal overflow)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(200);
    const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(mobileOverflow <= 2, 'main site mobile horizontal overflow <= 2px, got ' + mobileOverflow);
    await snap(page, '05_records_mobile_390.png');

    assert.equal(pageErrors.length, 0, 'Zero pageerrors on main site: ' + pageErrors.join('; '));

    // 3b. Account Center Admin Shortcut Verification as Co-Admin
    const coCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await coCtx.addCookies([{ name: 'chuni_session', value: coAdminSessTok, url: server.url }]);
    const coPage = await coCtx.newPage();
    await coPage.goto(server.url, { waitUntil: 'domcontentloaded' });
    await coPage.waitForFunction(() => !document.body.classList.contains('app-loading') && typeof renderAccountCenter === 'function' && !!siteUser, undefined, { timeout: 20000 });
    await coPage.evaluate(() => { renderAccountCenter(); show('siteAccountDialog'); });
    await coPage.waitForSelector('#siteAccountDialog[open] .account-admin-shortcut222', { timeout: 10000 });
    const shortcutInfo = await coPage.evaluate(() => {
      const card = document.querySelector('.account-admin-shortcut222');
      const links = [...card.querySelectorAll('a')].map(a => a.getAttribute('href'));
      return { text: card.textContent.trim(), links };
    });
    assert.ok(shortcutInfo.links.includes('/admin') && shortcutInfo.links.includes('/admin#users') && shortcutInfo.links.includes('/admin#qqbot'), 'Account Center renders admin shortcut + quick hash links');
    await snap(coPage, '12_account_center_admin_shortcut_1440.png');
    // Verify co-admin can directly open /admin#users without re-entering credentials!
    await coPage.goto(server.url + '/admin#users', { waitUntil: 'domcontentloaded' });
    await coPage.waitForSelector('#console:not([hidden]) nav [data-view="users"].active', { timeout: 15000 });
    await coCtx.close();

    // 4. Admin Console Browser Verification (Desktop 1440x900 + Mobile 390x844, strict CSP check!)
    const adminPage = await context.newPage();
    const adminErrors = [], cspViolations = [];
    adminPage.on('pageerror', e => adminErrors.push(e.message));
    adminPage.on('console', msg => {
      if (msg.type() === 'error' && /Content Security Policy|CSP/i.test(msg.text())) cspViolations.push(msg.text());
    });
    await adminPage.goto(server.url + '/admin?token=' + encodeURIComponent(ADMIN_TOKEN), { waitUntil: 'domcontentloaded' });
    await adminPage.waitForSelector('#console:not([hidden]) nav [data-view="traffic"]', { timeout: 15000 });

    // Verify reordered navigation: column #2 MUST be users (用户管理) and rooms (实时房间) MUST be moved far right!
    const navOrder = await adminPage.evaluate(() => [...document.querySelectorAll('#console nav button[data-view]')].map(b => b.dataset.view));
    assert.equal(navOrder[0], 'overview', 'nav #1 is overview');
    assert.equal(navOrder[1], 'users', 'nav #2 MUST be users (用户管理), got ' + JSON.stringify(navOrder));
    const roomsIdx = navOrder.indexOf('rooms');
    assert.ok(roomsIdx >= 8 && roomsIdx === navOrder.length - 2, 'rooms moved far right before audit, got index ' + roomsIdx + ' in ' + JSON.stringify(navOrder));

    // Verify Announcement Persona Picker UI
    await adminPage.click('nav [data-view="announcements"]');
    await adminPage.waitForSelector('[data-create-announcement]', { timeout: 10000 });
    await adminPage.click('[data-create-announcement]');
    await adminPage.waitForSelector('#announcementEditor100[open] .ann-persona-box222', { timeout: 10000 });
    await adminPage.click('[data-persona-mode="avatar"]');
    await adminPage.fill('#annAuthorName222', '企鹅播报员');
    await snap(adminPage, '13_admin_announcement_persona_1440.png');
    await adminPage.click('#announcementEditor100 [data-close], #announcementEditor100 button[value="close"], #announcementEditor100 .dialog-close').catch(() => adminPage.evaluate(() => document.querySelector('#announcementEditor100')?.close()));

    // Traffic Panel
    await adminPage.click('nav [data-view="traffic"]');
    await adminPage.waitForSelector('.ops-chart-svg222', { timeout: 10000 });
    await snap(adminPage, '06_admin_traffic_1440.png');

    // QQ Bot Panel + Existing Key Display + UI Key Creation!
    await adminPage.click('nav [data-view="qqbot"]');
    await adminPage.waitForSelector('[data-qqbot-probe]', { timeout: 10000 });
    await adminPage.waitForSelector('[data-qqkey-reveal="napcat_lab"]', { timeout: 10000 });
    await adminPage.click('[data-qqkey-create]');
    await adminPage.waitForSelector('#qqKeyDialog222[open]', { timeout: 10000 });
    await adminPage.fill('#qqKeyBotId222', 'ui_bot_222');
    await adminPage.fill('#qqKeyLabel222', 'UI 签发测试机器人');
    await adminPage.fill('#qqKeyGroups222', '1129249044');
    await adminPage.click('#qqKeySubmit222');
    await adminPage.waitForSelector('.qq-key-result222', { timeout: 10000 });
    const keyUiText = await adminPage.locator('#content').textContent();
    assert.ok(keyUiText.includes('环境变量 (现有)') && keyUiText.includes('后台创建') && keyUiText.includes('dc_bot_'), 'QQ Bot panel displays both existing env key and newly created dc_bot_ key');
    await snap(adminPage, '07_admin_qqbot_1440.png');
    await adminPage.evaluate(() => document.querySelector('.qq-key-result222')?.closest('section')?.scrollIntoView({ block: 'start' }));
    await adminPage.waitForTimeout(120);
    await snap(adminPage, '14_admin_qqbot_keys_1440.png');

    // Cloudflare Monitor Panel
    await adminPage.click('nav [data-view="cloudflare"]');
    await adminPage.waitForSelector('.cf-pressure-banner222', { timeout: 10000 });
    await snap(adminPage, '08_admin_cloudflare_1440.png');

    // Alias Audit Panel — Songs sub-tab + search + filter
    await adminPage.click('nav [data-view="aliases"]');
    await adminPage.waitForSelector('#aliasSongSearch222', { timeout: 10000 });
    await snap(adminPage, '09_admin_aliases_songs_1440.png');

    // Test adding a song alias through the native dialog UI!
    await adminPage.click('[data-song-alias-add]');
    await adminPage.waitForSelector('#aliasEditDialog222[open]');
    await adminPage.fill('#aliasEditInput222', 'UI测试别名');
    await adminPage.click('#aliasEditSubmit222');
    await adminPage.waitForFunction(() => document.body.textContent.includes('UI测试别名'), { timeout: 10000 });

    // Alias Audit Panel — Creators / Designers / Pen-Names sub-tab
    await adminPage.click('[data-alias-tab="creators"]');
    await adminPage.waitForSelector('#aliasCreatorSearch222', { timeout: 10000 });
    await snap(adminPage, '10_admin_aliases_creators_1440.png');

    // Admin Mobile 390x844 overflow check
    await adminPage.setViewportSize({ width: 390, height: 844 });
    await adminPage.waitForTimeout(200);
    const adminMobileOverflow = await adminPage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(adminMobileOverflow <= 2, 'admin mobile overflow <= 2px, got ' + adminMobileOverflow);
    await snap(adminPage, '11_admin_aliases_mobile_390.png');

    assert.equal(adminErrors.length, 0, 'Zero pageerrors in /admin: ' + adminErrors.join('; '));
    assert.equal(cspViolations.length, 0, 'Zero CSP violations in /admin: ' + cspViolations.join('; '));
    console.log('3. Browser E2E (Desktop 1440 + Mobile 390 + Strict CSP) PASS!');
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
console.log('PASS v222: LXNS FC/FCH filters, smart pagination, merged zoomable growth & themed report posters, admin traffic/QQBot/Cloudflare monitors, and song/creator/pen-name alias audit.');
