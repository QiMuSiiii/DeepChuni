import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';
import playerApp, { adminQQBotReport222, recordPartnerStatus242 } from '../worker/index.js';
import { adminConsole } from '../deploy/cloudflare/admin-console.mjs';

const SHOT_DIR = process.env.V242_SHOT_DIR ? path.resolve(process.env.V242_SHOT_DIR) : '';
if (SHOT_DIR) fs.mkdirSync(SHOT_DIR, { recursive: true });
const snap = async (page, name, fullPage = false) => {
  if (!SHOT_DIR) return;
  await page.screenshot({ path: path.join(SHOT_DIR, name), fullPage });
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

const SLOT_MS = 1800_000;
const ADMIN_TOKEN = 'v242-admin-secret-token';
const TOK_MAIN = 'v242-tok-main';
const TOK_BACKUP = 'v242-tok-backup';
const TOK_LEGACY = 'v242-tok-legacy';

const server = await previewServer({
  app: combinedApp,
  overrides: {
    ADMIN_TOKEN,
    ADMIN_USER_ID: 'v242-admin-uid',
    ADMIN_USERNAME: 'v242admin',
    QQ_BOT_APP_ID: '1020309988',
    QQ_BOT_SECRET: 'dummy-secret',
    QQ_BOT_TEST_RENDER: '1',
    PARTNER_BOTS: JSON.stringify({
      napcat_main: { token: TOK_MAIN, label: '主力群 NapCat', allowGroups: ['10001', '10002'] },
      napcat_backup: { token: TOK_BACKUP, label: '备用节点', allowGroups: ['10001'] },
      legacy_bot: { token: TOK_LEGACY, label: '旧版合作方插件' }
    })
  }
});

const postStatus = async (body, token = TOK_MAIN, rawBody = null) => {
  const res = await fetch(server.url + '/api/partner/v1/status', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {})
    },
    body: rawBody != null ? rawBody : JSON.stringify(body)
  });
  const data = await res.json().catch(() => null);
  return { status: res.status, data };
};

const postEvent = async (body, token = TOK_MAIN) => {
  const res = await fetch(server.url + '/api/partner/v1/event', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + token
    },
    body: JSON.stringify(body)
  });
  const data = await res.json().catch(() => null);
  return { status: res.status, data };
};

try {
  // 1. Auth, validation, size limit, and out-of-order guards on POST /api/partner/v1/status
  assert.equal((await postStatus({ botId: 'napcat_main', status: 'online' }, '')).status, 401);
  assert.equal((await postStatus({ botId: 'napcat_main', status: 'online' }, 'wrong-tok')).status, 401);
  assert.equal((await postStatus({ botId: 'unknown_bot', status: 'online' }, TOK_MAIN)).status, 401);
  assert.equal((await postStatus({ botId: 'napcat_main', status: 'stale' }, TOK_MAIN)).status, 400, 'stale must be server-derived, not accepted from client');
  assert.equal((await postStatus({ botId: 'bad bot!', status: 'online' }, TOK_MAIN)).status, 400);
  assert.equal((await postStatus(null, TOK_MAIN, '{"botId":"napcat_main","status":"online","pad":"' + 'x'.repeat(4200) + '"}')).status, 413);

  const tNow = Date.now();
  const ok1 = await postStatus({ botId: 'napcat_main', status: 'online', reason: 'ok', observedAt: tNow - 2000, intervalSec: 120 });
  assert.equal(ok1.status, 200);
  assert.equal(ok1.data.ok, true);
  assert.equal(ok1.data.accepted, true);
  assert.equal(ok1.data.status, 'online');

  // Out-of-order older report must be ignored without overwriting newer state
  const ooo = await postStatus({ botId: 'napcat_main', status: 'offline', reason: 'qq_offline', observedAt: tNow - 5000, intervalSec: 120 });
  assert.equal(ooo.status, 200);
  assert.equal(ooo.data.accepted, false);
  assert.equal(ooo.data.ignored, 'out_of_order');

  // Too-old delayed packet (>10m old) must be ignored
  const tooOld = await postStatus({ botId: 'napcat_main', status: 'offline', reason: 'qq_offline', observedAt: tNow - 15 * 60_000, intervalSec: 120 });
  assert.equal(tooOld.status, 200);
  assert.equal(tooOld.data.accepted, false);
  assert.equal(tooOld.data.ignored, 'too_old');

  // Future observedAt skew (+1h) must be clamped to serverNow and MUST NOT lock out subsequent normal heartbeats
  const skewBase = tNow + 20_000;
  const futureSkew = await recordPartnerStatus242(server.env, {
    botId: 'napcat_main',
    status: 'online',
    reason: 'ok',
    observedAt: skewBase + 3600_000,
    intervalSec: 120,
    now: skewBase
  });
  assert.equal(futureSkew.accepted, true);
  const afterSkew = await recordPartnerStatus242(server.env, {
    botId: 'napcat_main',
    status: 'online',
    reason: 'ok',
    observedAt: skewBase + 2000,
    intervalSec: 120,
    now: skewBase + 2000
  });
  assert.equal(afterSkew.accepted, true, 'subsequent normal heartbeat after future observedAt must NOT be rejected');

  // Expired pc30 & pstat rows must be physically pruned while preserving tel222:pc30:meta
  const expiredTs = tNow - 72 * 3600_000;
  await server.DB.batch([
    server.DB.prepare('INSERT OR REPLACE INTO qq_bot_contexts149(qq_id,spec,page,total_pages,expires_at) VALUES(?,?,1,1,9999999999999)')
      .bind('tel222:pc30:meta', JSON.stringify({ startedAt: tNow - 60_000 })),
    server.DB.prepare('INSERT OR REPLACE INTO qq_bot_contexts149(qq_id,spec,page,total_pages,expires_at) VALUES(?,?,5,0,?)')
      .bind('tel222:pc30:napcat_main:100', 'napcat_main', expiredTs),
    server.DB.prepare('INSERT OR REPLACE INTO qq_bot_contexts149(qq_id,spec,page,total_pages,expires_at) VALUES(?,?,1,1,?)')
      .bind('tel222:pstat:expired_ghost_bot', JSON.stringify({ v: 1, botId: 'expired_ghost_bot' }), expiredTs)
  ]);
  await adminQQBotReport222(new Request(server.url + '/api/admin/console/qqbot'), server.env, false, tNow + 3600_000);
  const remainExpPc30 = await server.DB.prepare("SELECT COUNT(*) AS n FROM qq_bot_contexts149 WHERE qq_id='tel222:pc30:napcat_main:100'").first();
  const remainExpPstat = await server.DB.prepare("SELECT COUNT(*) AS n FROM qq_bot_contexts149 WHERE qq_id='tel222:pstat:expired_ghost_bot'").first();
  const remainMeta = await server.DB.prepare("SELECT COUNT(*) AS n FROM qq_bot_contexts149 WHERE qq_id='tel222:pc30:meta'").first();
  assert.equal(Number(remainExpPc30?.n), 0, 'expired pc30 row must be physically deleted');
  assert.equal(Number(remainExpPstat?.n), 0, 'expired pstat row must be physically deleted');
  assert.equal(Number(remainMeta?.n), 1, 'tel222:pc30:meta must NEVER be deleted by expiry cleanup');
  await server.DB.prepare("DELETE FROM qq_bot_contexts149 WHERE qq_id='tel222:pc30:meta'").run();
  await server.DB.prepare("DELETE FROM qq_bot_contexts149 WHERE qq_id='tel222:pstat:napcat_main'").run();
  await postStatus({ botId: 'napcat_main', status: 'online', reason: 'ok', observedAt: tNow - 2000, intervalSec: 120 });

  // Non-qq-offline reasons remain unknown (never offline)
  const unk1 = await postStatus({ botId: 'napcat_backup', status: 'unknown', reason: 'onebot_disconnected', observedAt: tNow - 1500, intervalSec: 120 }, TOK_BACKUP);
  assert.equal(unk1.status, 200);
  assert.equal(unk1.data.status, 'unknown');
  assert.equal(unk1.data.reason, 'onebot_disconnected');

  // 2. Real DeepChuni business command counting (group + private), ignoring chatter, dedupe, and status heartbeats
  const cmdRes = await Promise.all([
    postEvent({ botId: 'napcat_main', messageType: 'group', groupId: '10001', userId: '20001', messageId: 'm-g1', message: '状态', atMe: true }),
    postEvent({ botId: 'napcat_main', messageType: 'private', userId: '20002', messageId: 'm-p1', message: '状态' }),
    postEvent({ botId: 'napcat_main', messageType: 'group', groupId: '10001', userId: '20001', messageId: 'm-chat', message: '普通闲聊不匹配', atMe: false }),
    postEvent({ botId: 'napcat_backup', messageType: 'private', userId: '20003', messageId: 'm-b1', message: '状态' }, TOK_BACKUP),
    postEvent({ botId: 'legacy_bot', messageType: 'private', userId: '20004', messageId: 'm-l1', message: '状态' }, TOK_LEGACY)
  ]);
  for (const r of cmdRes) assert.equal(r.status, 200);
  // Duplicate messageId must be deduped and NOT double-counted
  const dup = await postEvent({ botId: 'napcat_main', messageType: 'group', groupId: '10001', userId: '20001', messageId: 'm-g1', message: '状态', atMe: true });
  assert.equal(dup.status, 200);
  assert.deepEqual(dup.data.reply, []);

  // Verify report immediately reflects per-bot counts and pre-enable no-data distinction
  const repLive = await adminQQBotReport222(new Request(server.url + '/api/admin/console/qqbot'), server.env, false);
  assert.ok(repLive.partnerMonitor, 'partnerMonitor must be returned');
  assert.equal(repLive.partnerMonitor.slotsCount, 48);
  const mainLive = repLive.partnerMonitor.bots.find(b => b.botId === 'napcat_main');
  const backupLive = repLive.partnerMonitor.bots.find(b => b.botId === 'napcat_backup');
  const legacyLive = repLive.partnerMonitor.bots.find(b => b.botId === 'legacy_bot');
  assert.equal(mainLive.current.status, 'online', 'out-of-order offline must not overwrite online');
  assert.equal(mainLive.slots[47].calls, 2, 'must count 1 group + 1 private, excluding chatter, dedupe, and status heartbeats');
  assert.equal(mainLive.slots[47].callHasData, true);
  assert.equal(mainLive.slots[0].callHasData, false, 'slots before tracking enabled must be marked no-data');
  assert.equal(mainLive.slots[0].calls, null);
  assert.equal(backupLive.current.status, 'unknown');
  assert.equal(backupLive.current.reason, 'onebot_disconnected');
  assert.equal(backupLive.slots[47].calls, 1);
  assert.equal(legacyLive.current.status, 'unknown');
  assert.equal(legacyLive.current.reason, 'no_data');
  assert.equal(legacyLive.slots[47].calls, 1, 'legacy partner bot still works and gets server-side command counts');

  // Verify rate limit on /status (separate from /event; 12/min limit per botId)
  let hit429 = false;
  for (let i = 0; i < 15; i++) {
    const r = await postStatus({ botId: 'napcat_backup', status: 'unknown', reason: 'probe_failed', observedAt: tNow + i }, TOK_BACKUP);
    if (r.status === 429) { hit429 = true; break; }
  }
  assert.equal(hit429, true, 'status endpoint must enforce dedicated per-bot rate limit');

  // 3. Deterministic historical aggregation verification (cross-slot silence, head/tail gaps, onboarding, current slot, partial anomaly)
  // Clean pstat & pc30 rows so we can run exact time-anchored checks
  await server.DB.prepare("DELETE FROM qq_bot_contexts149 WHERE qq_id LIKE 'tel222:pstat:%' OR qq_id LIKE 'tel222:pc30:%'").run();

  // Anchor "now" at a clean 30-min boundary + 60 seconds (e.g. 14:01:00)
  const baseCurSlot = Math.floor(Date.now() / SLOT_MS);
  const anchorNow = baseCurSlot * SLOT_MS + 60_000;
  const slotStart = offsetFromCurrent => (baseCurSlot + offsetFromCurrent) * SLOT_MS;

  // Scenario A (napcat_main):
  // - Onboards mid-slot at offset -12 (+22m): earlier slots (-47..-13) must stay unknown!
  // - Offset -10: 14 online + 1 offline => degraded (brief anomaly, NOT full offline!)
  // - Offset -8 (+20m) -> silence across -7 -> recovers at -6 (+12m):
  //     stale interval = [slot(-8)+25m, slot(-6)+12m)
  //     -8 tail gap => degraded (hasStale=true, on>0)
  //     -7 whole slot silent => stale (samples=0, hasStale=true)
  //     -6 head gap => degraded (hasStale=true, on>0)
  // - Offset -4 (+28m) -> silence -> recovers at -3 (+12m):
  //     stale interval = [slot(-3)+3m, slot(-3)+12m)
  //     -4 must stay online (NOT falsely blamed!)
  //     -3 => degraded (hasStale=true)
  // - Offset -2 & -1: steady online, last heartbeat at slot(-1)+29m30s (90s before anchorNow <= 5m)
  // - Offset 0 (current unfinished slot at +60s, no tick yet): pendingTick=true, status='online' (NOT stale/unknown!)
  const pushMain = (ts, status = 'online', reason = status === 'online' ? 'ok' : (status === 'offline' ? 'qq_offline' : 'other')) =>
    recordPartnerStatus242(server.env, { botId: 'napcat_main', status, reason, observedAt: ts, intervalSec: 120, now: ts });

  // Onboarding at -12 + 22m
  await pushMain(slotStart(-12) + 22 * 60_000, 'online');
  await pushMain(slotStart(-12) + 24 * 60_000, 'online');
  await pushMain(slotStart(-12) + 26 * 60_000, 'online');
  await pushMain(slotStart(-12) + 28 * 60_000, 'online');
  // Steady -11
  for (let m = 0; m < 30; m += 2) await pushMain(slotStart(-11) + m * 60_000, 'online');
  // Brief anomaly in -10 (14 online + 1 offline)
  for (let m = 0; m < 30; m += 2) {
    await pushMain(slotStart(-10) + m * 60_000, m === 14 ? 'offline' : 'online');
  }
  // Steady -9
  for (let m = 0; m < 30; m += 2) await pushMain(slotStart(-9) + m * 60_000, 'online');
  // -8 online until +20m, then silence through -7, recovers at -6 + 12m
  for (let m = 0; m <= 20; m += 2) await pushMain(slotStart(-8) + m * 60_000, 'online');
  for (let m = 12; m < 30; m += 2) await pushMain(slotStart(-6) + m * 60_000, 'online');
  // Steady -5
  for (let m = 0; m < 30; m += 2) await pushMain(slotStart(-5) + m * 60_000, 'online');
  // -4 online up to +28m, then 14m gap into -3 + 12m (staleStart = -3 + 3m, so -4 must remain online!)
  for (let m = 0; m <= 28; m += 2) await pushMain(slotStart(-4) + m * 60_000, 'online');
  for (let m = 12; m < 30; m += 2) await pushMain(slotStart(-3) + m * 60_000, 'online');
  // -2 & -1 steady online up to 90s before anchorNow
  for (let m = 0; m < 30; m += 2) await pushMain(slotStart(-2) + m * 60_000, 'online');
  for (let m = 0; m <= 28; m += 2) await pushMain(slotStart(-1) + m * 60_000, 'online');
  await pushMain(slotStart(-1) + 29.5 * 60_000, 'online');

  // Concurrent CAS stress check on same botId (4 concurrent reports at increasing/same timestamps)
  const casTs = slotStart(-1) + 29.5 * 60_000;
  const casResults = await Promise.all([
    recordPartnerStatus242(server.env, { botId: 'napcat_main', status: 'online', reason: 'ok', observedAt: casTs, intervalSec: 120, now: casTs }),
    recordPartnerStatus242(server.env, { botId: 'napcat_main', status: 'online', reason: 'ok', observedAt: casTs + 100, intervalSec: 120, now: casTs + 100 }),
    recordPartnerStatus242(server.env, { botId: 'napcat_main', status: 'online', reason: 'ok', observedAt: casTs + 200, intervalSec: 120, now: casTs + 200 })
  ]);
  assert.ok(casResults.some(r => r.accepted), 'concurrent CAS writes must succeed cleanly without throwing');

  // Scenario B (napcat_backup):
  // - Pure offline slot (-5)
  // - Pure unknown/onebot_disconnected slot (-4) -> must stay unknown, NOT offline
  // - Online at -3 + 20m, then goes completely silent (now stale > 5m at anchorNow!)
  const pushBackup = (ts, status, reason) =>
    recordPartnerStatus242(server.env, { botId: 'napcat_backup', status, reason, observedAt: ts, intervalSec: 120, now: ts });
  for (let m = 0; m < 30; m += 4) await pushBackup(slotStart(-5) + m * 60_000, 'offline', 'qq_offline');
  for (let m = 0; m < 30; m += 4) await pushBackup(slotStart(-4) + m * 60_000, 'unknown', 'onebot_disconnected');
  for (let m = 0; m <= 20; m += 2) await pushBackup(slotStart(-3) + m * 60_000, 'online', 'ok');

  // Seed pc30 tracking meta starting at offset -20 + 10m (so -47..-21 are no-data, -20..0 have real data including genuine 0s)
  await server.DB.prepare('INSERT OR REPLACE INTO qq_bot_contexts149(qq_id,spec,page,total_pages,expires_at) VALUES(?,?,1,1,9999999999999)')
    .bind('tel222:pc30:meta', JSON.stringify({ startedAt: slotStart(-20) + 10 * 60_000 })).run();
  const sampleCounts = {
    '-20': 4, '-18': 11, '-15': 26, '-12': 19, '-11': 34, '-10': 29, '-9': 15, '-8': 8, '-6': 21, '-5': 42, '-4': 37, '-3': 18, '-2': 24, '-1': 31, '0': 5
  };
  for (const [off, cnt] of Object.entries(sampleCounts)) {
    const sl = baseCurSlot + Number(off);
    await server.DB.prepare('INSERT OR REPLACE INTO qq_bot_contexts149(qq_id,spec,page,total_pages,expires_at) VALUES(?,?,?,?,?)')
      .bind('tel222:pc30:napcat_main:' + sl, 'napcat_main', cnt, Number(off) === -10 ? 2 : 0, anchorNow + 48 * 3600_000).run();
  }
  await server.DB.prepare('INSERT OR REPLACE INTO qq_bot_contexts149(qq_id,spec,page,total_pages,expires_at) VALUES(?,?,?,?,?)')
    .bind('tel222:pc30:napcat_backup:' + (baseCurSlot - 3), 'napcat_backup', 9, 0, anchorNow + 48 * 3600_000).run();

  const rep = await adminQQBotReport222(new Request(server.url + '/api/admin/console/qqbot'), server.env, false, anchorNow);
  const mBot = rep.partnerMonitor.bots.find(b => b.botId === 'napcat_main');
  const bBot = rep.partnerMonitor.bots.find(b => b.botId === 'napcat_backup');
  const lBot = rep.partnerMonitor.bots.find(b => b.botId === 'legacy_bot');
  const slotOf = (bot, offset) => bot.slots[47 + offset];

  // Assertions on napcat_main
  assert.equal(mBot.current.status, 'online');
  assert.equal(slotOf(mBot, -13).status, 'unknown', 'slot before onboarding must be unknown');
  assert.equal(slotOf(mBot, -12).status, 'online', 'mid-slot onboarding must not fabricate head silence');
  assert.equal(slotOf(mBot, -12).onboardedInSlot, true);
  assert.equal(slotOf(mBot, -10).status, 'degraded', '14 online + 1 offline must be degraded, never full offline');
  assert.equal(slotOf(mBot, -10).samples.on, 14);
  assert.equal(slotOf(mBot, -10).samples.off, 1);
  assert.equal(slotOf(mBot, -8).status, 'degraded', 'tail gap >= 5m must mark degraded');
  assert.equal(slotOf(mBot, -8).hasStale, true);
  assert.equal(slotOf(mBot, -7).status, 'stale', 'whole silent slot across gap must be stale');
  assert.equal(slotOf(mBot, -6).status, 'degraded', 'head gap >= 5m must mark degraded');
  assert.equal(slotOf(mBot, -4).status, 'online', '2m before slot boundary must NOT taint -4');
  assert.equal(slotOf(mBot, -4).hasStale, false);
  assert.equal(slotOf(mBot, -3).status, 'degraded', 'staleStart at -3+3m must mark -3 degraded');
  assert.equal(slotOf(mBot, 0).isCurrent, true);
  assert.equal(slotOf(mBot, 0).status, 'online', 'current slot within heartbeat window carries over online');
  assert.equal(slotOf(mBot, 0).pendingTick, true);
  // Pre-tracking vs real zero calls
  assert.equal(slotOf(mBot, -21).callHasData, false);
  assert.equal(slotOf(mBot, -21).calls, null);
  assert.equal(slotOf(mBot, -20).callHasData, true);
  assert.equal(slotOf(mBot, -20).callPartial, true);
  assert.equal(slotOf(mBot, -19).callHasData, true);
  assert.equal(slotOf(mBot, -19).calls, 0, 'genuine zero calls after tracking enabled');

  // Assertions on napcat_backup
  assert.equal(bBot.current.status, 'stale', 'backup bot silent >5m must be stale');
  assert.equal(bBot.current.reason, 'heartbeat_timeout');
  assert.equal(slotOf(bBot, -5).status, 'offline', 'pure qq_offline slot must be offline');
  assert.equal(slotOf(bBot, -4).status, 'unknown', 'pure onebot_disconnected slot must remain unknown, NOT offline');
  assert.equal(slotOf(bBot, -4).reasons.onebot_disconnected, 8);
  assert.equal(slotOf(bBot, -3).status, 'degraded', 'online then ongoing stale tail must be degraded');
  assert.equal(slotOf(bBot, -2).status, 'stale', 'ongoing silence whole slot must be stale');
  assert.equal(slotOf(bBot, -1).status, 'stale');
  assert.equal(slotOf(bBot, 0).status, 'stale', 'current slot under ongoing timeout must be stale');

  // Assertions on legacy_bot
  assert.equal(lBot.current.status, 'unknown');
  assert.equal(lBot.current.reason, 'no_data');
  assert.equal(slotOf(lBot, 0).status, 'unknown');

  // 4. Real Playwright browser test on Desktop (1440x900) and Mobile (390x844)
  // Fill current slot up to real Date.now() so live browser preview shows napcat_main as Online
  const liveNow = Date.now();
  for (let ts = slotStart(0) + 60_000; ts <= liveNow - 20_000; ts += 120_000) {
    await pushMain(ts, 'online', 'ok');
  }
  await pushMain(liveNow - 15_000, 'online', 'ok');
  const launchBrowser = async () => {
    for (const opts of [{ headless: true }, { channel: 'chrome', headless: true }, { channel: 'msedge', headless: true }]) {
      try { return await chromium.launch(opts); } catch {}
    }
    return await chromium.launch({ headless: true });
  };
  const browser = await launchBrowser();
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    const pageErrors = [];
    const consoleErrors = [];
    page.on('pageerror', err => pageErrors.push(String(err)));
    page.on('console', msg => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });

    await page.goto(server.url + '/admin', { waitUntil: 'networkidle' });
    // Sign in with backup admin token
    await page.click('summary');
    await page.fill('#adminToken', ADMIN_TOKEN);
    await page.click('#loginSubmit');
    await page.waitForSelector('nav button[data-view="qqbot"]');
    consoleErrors.length = 0;
    await page.click('nav button[data-view="qqbot"]');
    await page.waitForSelector('#napcatMonitorPanel242');
    await page.click('button[data-napcat-bot="napcat_main"]');

    // Verify 48 slots rendered, zero overflow, desktop hover linkage
    const desktopMetrics = await page.evaluate(() => {
      const hits = document.querySelectorAll('.napcat-hit242');
      const panel = document.getElementById('napcatMonitorPanel242');
      const rect = panel.getBoundingClientRect();
      return {
        hitCount: hits.length,
        overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        panelHeight: Math.round(rect.height),
        initialDetail: document.getElementById('napcatDetail242')?.textContent?.trim() || ''
      };
    });
    assert.equal(desktopMetrics.hitCount, 48, 'must render exactly 48 half-hour interactive slots');
    assert.ok(desktopMetrics.overflowX <= 1, 'desktop must have zero horizontal overflow, got ' + desktopMetrics.overflowX);
    assert.ok(desktopMetrics.panelHeight < 460, 'monitor card should stay compact on desktop, got ' + desktopMetrics.panelHeight);

    // Hover the brief-anomaly slot (index 37 = offset -10) and verify detail bar + highlight move
    const beforeHlX = await page.getAttribute('#napcatColHl242', 'x');
    await page.locator('.napcat-hit242[data-napcat-slot="37"]').hover();
    const hoverState = await page.evaluate(() => ({
      hlX: document.getElementById('napcatColHl242')?.getAttribute('x'),
      detail: document.getElementById('napcatDetail242')?.textContent?.trim() || ''
    }));
    assert.notEqual(hoverState.hlX, beforeHlX, 'column highlight must move on hover');
    assert.match(hoverState.detail, /部分异常/, 'brief anomaly slot must display 部分异常');
    assert.match(hoverState.detail, /29\s*次/, 'detail bar must display exact call count for hovered slot');
    assert.match(hoverState.detail, /在线\s*14/, 'detail bar must show factual sample breakdown');

    // Screenshot desktop (hovered on brief anomaly slot for clear preview!)
    await page.locator('#napcatMonitorPanel242').scrollIntoViewIfNeeded();
    await snap(page, 'desktop-1440-napcat-main.png', false);

    // Switch to napcat_backup tab and verify offline/unknown/stale states
    await page.click('button[data-napcat-bot="napcat_backup"]');
    await page.locator('.napcat-hit242[data-napcat-slot="43"]').hover();
    const backupHover = await page.locator('#napcatDetail242').textContent();
    assert.match(backupHover, /未知/, 'onebot_disconnected slot must display 未知');
    assert.match(backupHover, /OneBot 断连/, 'onebot_disconnected reason must be preserved');
    await snap(page, 'desktop-1440-napcat-backup.png', false);

    // Check API keys table also shows live status badge
    const keysHtml = await page.evaluate(() => document.querySelector('#content')?.innerHTML || '');
    assert.match(keysHtml, /napcat-key-badges242/, 'API keys table must include live status badges');
    await page.locator('.napcat-key-badges242').first().scrollIntoViewIfNeeded();
    await snap(page, 'desktop-1440-keys-table.png', false);

    // Switch back to napcat_main and test Mobile (390x844) tap linkage
    await page.setViewportSize({ width: 390, height: 844 });
    await page.click('button[data-napcat-bot="napcat_main"]');
    await page.waitForTimeout(120);
    const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(mobileOverflow <= 1, 'mobile 390px must have zero page horizontal overflow, got ' + mobileOverflow);
    // Tap slot 40 (offset -7, stale slot)
    await page.locator('.napcat-hit242[data-napcat-slot="40"]').click();
    const mobileTapDetail = await page.locator('#napcatDetail242').textContent();
    assert.match(mobileTapDetail, /失联/, 'tapping stale slot on mobile must show 失联');
    assert.match(mobileTapDetail, /已锁定/, 'tapping slot on mobile must pin it');
    await page.locator('#napcatMonitorPanel242').scrollIntoViewIfNeeded();
    await snap(page, 'mobile-390-napcat-main.png', false);

    assert.deepEqual(pageErrors, [], 'zero page errors expected: ' + pageErrors.join('; '));
    assert.deepEqual(consoleErrors, [], 'zero console errors expected: ' + consoleErrors.join('; '));
  } finally {
    await browser.close();
  }

  console.log('v243 partner monitor tests: PASS (API + skew/cleanup + edge-case aggregation + desktop 1440px + mobile 390px)');
} finally {
  await server.close();
}
