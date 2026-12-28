import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';

const server = await previewServer();
const DB = server.DB;

// Fixed UTC+8 timestamps:
// 2026-12-26 20:00 CST = 2026-12-26T12:00:00Z
// 2026-12-27 10:15 CST = 2026-12-27T02:15:00Z
// 2026-12-27 15:30 CST = 2026-12-27T07:30:00Z
// 2026-12-27 21:45 CST = 2026-12-27T13:45:00Z
// 2026-12-28 00:10 CST = 2026-12-27T16:10:00Z (crosses UTC+8 midnight, still 12-27 in UTC!)
const ts = iso => Date.parse(iso);
const T_D1 = ts('2026-12-26T12:00:00Z');
const T_D2_1 = ts('2026-12-27T02:15:00Z');
const T_D2_2 = ts('2026-12-27T07:30:00Z');
const T_D2_3 = ts('2026-12-27T13:45:00Z');
const T_D3_1 = ts('2026-12-27T16:10:00Z'); // 2026-12-28 00:10 UTC+8!

const uid = 'daily-growth-user';
const sidLxns = 'daily-growth-lxns';
const sidFish = 'daily-growth-fish';
const tok = randomBytes(32).toString('hex');
const tokHash = createHash('sha256').update(tok).digest('hex');

const uid2 = 'daily-growth-baseline-user';
const sid2 = 'daily-growth-baseline-src';
const tok2 = randomBytes(32).toString('hex');
const tok2Hash = createHash('sha256').update(tok2).digest('hex');

const now = Date.now();
await DB.batch([
  DB.prepare('INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at) VALUES(?,?,?,?,?,?)').bind(uid, uid, 'DailyGrowthPlayer', 'h', 's', now),
  DB.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)').bind(tokHash, uid, now + 3600000),
  DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at) VALUES(?,?,'lxns','personal','dg-fc-1','{}',?,?)").bind(
    sidLxns, uid, JSON.stringify({ player: { name: 'DailyGrowthPlayer', rating: 17.12 }, scores: [{ id: 982, level_index: 3, score: 1009200, full_combo: 'alljustice' }, { id: 76, level_index: 3, score: 1008500, full_combo: 'fullcombo' }], meta: { provider: '落雪' } }), now
  ),
  DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at) VALUES(?,?,'fish','token','dg-fc-2','{}',?,?)").bind(
    sidFish, uid, JSON.stringify({ player: { name: 'DailyGrowthFish', rating: 16.50 }, scores: [], meta: { provider: '水鱼' } }), now - 5000
  ),

  // User 1 Day 1 (2026-12-26 CST): baseline
  DB.prepare('INSERT INTO source_snapshots(source_id,recorded_at,fingerprint,summary,changes,records) VALUES(?,?,?,?,?,?)').bind(
    sidLxns, T_D1, 'dg-fp-0', JSON.stringify({ provider: 'lxns', region: 'cn', rating: 17.00, op: 110000.00, max: 120000, played: 1000, baseline: true }), '[]', '[]'
  ),
  // User 1 Day 2 (2026-12-27 CST): 3 syncs on the same UTC+8 day!
  DB.prepare('INSERT INTO source_snapshots(source_id,recorded_at,fingerprint,summary,changes,records) VALUES(?,?,?,?,?,?)').bind(
    sidLxns, T_D2_1, 'dg-fp-1', JSON.stringify({ provider: 'lxns', region: 'cn', rating: 17.04, op: 110040.50, max: 120000, played: 1001, baseline: false }),
    JSON.stringify([
      { id: 982, level_index: 3, before: 1005000, after: 1007500, beforeMark: null, afterMark: 'fullcombo', kind: 'changed' },
      { id: 76, level_index: 3, before: null, after: 1006000, beforeMark: null, afterMark: null, kind: 'added' },
      { id: 62, level_index: 3, before: 1005000, after: 1006000, beforeMark: null, afterMark: null, kind: 'changed' }
    ]), '[]'
  ),
  DB.prepare('INSERT INTO source_snapshots(source_id,recorded_at,fingerprint,summary,changes,records) VALUES(?,?,?,?,?,?)').bind(
    sidLxns, T_D2_2, 'dg-fp-2', JSON.stringify({ provider: 'lxns', region: 'cn', rating: 17.07, op: 110085.25, max: 120000, played: 1001, baseline: false }),
    JSON.stringify([
      { id: 76, level_index: 3, before: 1006000, after: 1008500, beforeMark: null, afterMark: 'fullcombo', kind: 'changed' },
      // Net no-op when folded with S1: 1005000 -> 1006000 -> 1005000!
      { id: 62, level_index: 3, before: 1006000, after: 1005000, beforeMark: null, afterMark: null, kind: 'changed' }
    ]), '[]'
  ),
  DB.prepare('INSERT INTO source_snapshots(source_id,recorded_at,fingerprint,summary,changes,records) VALUES(?,?,?,?,?,?)').bind(
    sidLxns, T_D2_3, 'dg-fp-3', JSON.stringify({ provider: 'lxns', region: 'cn', rating: 17.12, op: 110150.75, max: 120000, played: 1001, baseline: false }),
    JSON.stringify([
      { id: 982, level_index: 3, before: 1007500, after: 1009200, beforeMark: 'fullcombo', afterMark: 'alljustice', kind: 'changed' }
    ]), '[]'
  ),
  // Different provider (fish) on the SAME UTC+8 day 2026-12-27 must stay separate from lxns
  DB.prepare('INSERT INTO source_snapshots(source_id,recorded_at,fingerprint,summary,changes,records) VALUES(?,?,?,?,?,?)').bind(
    sidFish, T_D2_2 + 1000, 'dg-fish-1', JSON.stringify({ provider: 'fish', region: 'cn', rating: 16.50, op: 100000, max: 120000, played: 800, baseline: true }), '[]', '[]'
  ),
  // User 1 Day 3 (2026-12-28 00:10 CST, still 12-27 UTC): must land in 2026-12-28!
  DB.prepare('INSERT INTO source_snapshots(source_id,recorded_at,fingerprint,summary,changes,records) VALUES(?,?,?,?,?,?)').bind(
    sidLxns, T_D3_1, 'dg-fp-4', JSON.stringify({ provider: 'lxns', region: 'cn', rating: 17.14, op: 110180.00, max: 120000, played: 1002, baseline: false }),
    JSON.stringify([
      { id: 101, level_index: 3, before: 1008000, after: 1009500, beforeMark: 'fullcombo', afterMark: 'alljustice', kind: 'changed' }
    ]), '[]'
  ),

  // User 2: bound for the first time (baseline=true) AND synced again on the SAME UTC+8 day!
  DB.prepare('INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at) VALUES(?,?,?,?,?,?)').bind(uid2, uid2, 'SameDayBaseline', 'h', 's', now),
  DB.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)').bind(tok2Hash, uid2, now + 3600000),
  DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at) VALUES(?,?,'lxns','personal','dg-fc-3','{}','{}',?)").bind(sid2, uid2, now),
  DB.prepare('INSERT INTO source_snapshots(source_id,recorded_at,fingerprint,summary,changes,records) VALUES(?,?,?,?,?,?)').bind(
    sid2, T_D2_1, 'dg2-fp-1', JSON.stringify({ provider: 'lxns', region: 'cn', rating: 16.50, op: 95000, max: 120000, played: 700, baseline: true }), '[]', '[]'
  ),
  DB.prepare('INSERT INTO source_snapshots(source_id,recorded_at,fingerprint,summary,changes,records) VALUES(?,?,?,?,?,?)').bind(
    sid2, T_D2_3, 'dg2-fp-2', JSON.stringify({ provider: 'lxns', region: 'cn', rating: 16.58, op: 95220, max: 120000, played: 702, baseline: false }),
    JSON.stringify([
      { id: 982, level_index: 3, before: 1006000, after: 1008800, beforeMark: null, afterMark: 'fullcombo', kind: 'changed' }
    ]), '[]'
  )
]);

const hdr1 = { Cookie: 'chuni_session=' + tok };
const hdr2 = { Cookie: 'chuni_session=' + tok2 };

const browser = await chromium.launch({
  channel: process.env.CHROMIUM_CHANNEL || (process.platform === 'win32' ? 'chrome' : undefined),
  headless: true
});

try {
  // 1. Server API contract: daily snapshots grouping
  const dailyListRes = await fetch(`${server.url}/api/sources/${sidLxns}/growth?kind=snapshots&group=day&limit=60`, { headers: hdr1 });
  assert.equal(dailyListRes.status, 200);
  const dailyList = await dailyListRes.json();
  assert.equal(dailyList.grouped, 'day');

  const lxnsDays = dailyList.points.filter(p => p.provider === 'lxns');
  const fishDays = dailyList.points.filter(p => p.provider === 'fish');
  assert.deepEqual(lxnsDays.map(p => p.day), ['2026-12-28', '2026-12-27', '2026-12-26'], 'UTC+8 midnight separates 2026-12-28 00:10 CST from 2026-12-27');
  assert.equal(fishDays.length, 1, 'fish provider stays in its own daily bucket');
  assert.equal(fishDays[0].day, '2026-12-27');

  const d27 = lxnsDays.find(p => p.day === '2026-12-27');
  assert.equal(d27.syncCount, 3, '2026-12-27 must merge 3 lxns syncs');
  assert.equal(d27.changeCount, 2, 'folded net changes must deduplicate song 982 and drop no-op song 62');
  assert.equal(d27.rating, 17.12, 'day end rating uses latest sync of the day');
  assert.equal(d27.prevRating, 17.00, 'day previous rating uses last sync before the day');
  assert.equal(d27.prevOp, 110000.00);
  assert.equal(d27.firstTime, T_D2_1);
  assert.equal(d27.time, T_D2_3);

  // 2. Server API contract: daily folded changes + daily report
  const d27ChangesRes = await fetch(`${server.url}/api/sources/${sidLxns}/growth?kind=changes&group=day&day=2026-12-27&provider=lxns&region=cn`, { headers: hdr1 });
  assert.equal(d27ChangesRes.status, 200);
  const d27Changes = await d27ChangesRes.json();
  assert.equal(d27Changes.syncCount, 3);
  assert.equal(d27Changes.total, 2);
  const ch982 = d27Changes.changes.find(c => c.id === 982);
  const ch76 = d27Changes.changes.find(c => c.id === 76);
  const ch62 = d27Changes.changes.find(c => c.id === 62);
  assert.ok(ch982 && ch76 && !ch62, '982 and 76 kept, net no-op 62 dropped');
  assert.deepEqual([ch982.before, ch982.after, ch982.beforeMark, ch982.afterMark, ch982.kind], [1005000, 1009200, null, 'alljustice', 'changed']);
  assert.deepEqual([ch76.before, ch76.after, ch76.beforeMark, ch76.afterMark, ch76.kind], [null, 1008500, null, 'fullcombo', 'added']);

  const d27RepRes = await fetch(`${server.url}/api/sources/${sidLxns}/growth?kind=report&group=day&day=2026-12-27&provider=lxns&region=cn`, { headers: hdr1 });
  assert.equal(d27RepRes.status, 200);
  const d27Rep = await d27RepRes.json();
  assert.equal(d27Rep.grouped, 'day');
  assert.equal(d27Rep.syncCount, 3);
  assert.equal(d27Rep.previous.rating, 17.00);
  assert.equal(d27Rep.snapshot.rating, 17.12);
  assert.equal(d27Rep.total, 2);

  // Single-sync report on the last sync of 2026-12-27 reports sameDayCount=3 so UI can offer switching back to daily!
  const singleRepRes = await fetch(`${server.url}/api/sources/${sidLxns}/growth?kind=report&snapshot=${d27.id}`, { headers: hdr1 });
  assert.equal(singleRepRes.status, 200);
  const singleRep = await singleRepRes.json();
  assert.equal(singleRep.total, 1, 'single-sync report only has S3 change');
  assert.equal(singleRep.sameDayCount, 3, 'single-sync report exposes sameDayCount=3');

  // Legacy snapshots (no group=day) still returns all 6 individual snapshots untouched.
  const rawListRes = await fetch(`${server.url}/api/sources/${sidLxns}/growth?kind=snapshots&limit=60`, { headers: hdr1 });
  const rawList = await rawListRes.json();
  assert.equal(rawList.points.length, 6, 'legacy per-sync snapshots untouched');

  // 3. Same-day first-bind baseline edge case (User 2)
  const u2RepRes = await fetch(`${server.url}/api/sources/${sid2}/growth?kind=latest&group=day`, { headers: hdr2 });
  assert.equal(u2RepRes.status, 200);
  const u2Rep = await u2RepRes.json();
  assert.equal(u2Rep.syncCount, 2);
  assert.equal(u2Rep.snapshot.baseline, false, 'day with baseline + later progress must not be flagged baseline');
  assert.equal(u2Rep.previous.rating, 16.50, 'previous uses same-day baseline snapshot');
  assert.equal(u2Rep.snapshot.rating, 16.58);
  assert.equal(u2Rep.total, 1);

  console.log('1. Server API daily aggregation PASS:', { days: lxnsDays.map(p => `${p.day}(x${p.syncCount})`), foldedCharts: d27Rep.total });

  // 4. Playwright Browser E2E on Desktop (1440x900) & Mobile (390x844)
  for (const vp of [{ name: 'desktop', width: 1440, height: 900 }, { name: 'mobile', width: 390, height: 844 }]) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      isMobile: vp.width < 768,
      hasTouch: vp.width < 768
    });
    await context.addCookies([{ name: 'chuni_session', value: tok, url: server.url }]);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));

    await page.goto(server.url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(sid => typeof openGrowth79 === 'function' && typeof siteUser !== 'undefined' && Boolean(siteUser) && typeof current !== 'undefined' && current?.sourceId === sid && !current.empty && !queryBusy && Array.isArray(rows) && rows.length > 100, sidLxns, { timeout: 15000 });

    await page.evaluate(sid => openGrowth79(sid), sidLxns);
    await page.locator('#growth79Dialog[open] .growth-snap-row222').first().waitFor({ timeout: 10000 });

    const growthUi = await page.evaluate(() => {
      const dlg = document.querySelector('#growth79Dialog');
      const rowsEls = [...dlg.querySelectorAll('.growth-snap-row222')];
      const dayPressed = dlg.querySelector('[data-growth-group="day"]')?.getAttribute('aria-pressed');
      return {
        dayPressed,
        rowCount: rowsEls.length,
        texts: rowsEls.map(r => r.textContent.replace(/\s+/g, ' ').trim()),
        overflow: dlg.scrollWidth - dlg.clientWidth
      };
    });
    assert.equal(growthUi.dayPressed, 'true', vp.name + ' defaults to 按日汇总');
    assert.equal(growthUi.rowCount, 3, vp.name + ' displays 3 daily rows for lxns');
    assert.ok(growthUi.texts[1].includes('合并 3 次同步') && growthUi.texts[1].includes('2 张谱面有更新'), vp.name + ' 2026-12-27 row shows merged sync badge & deduplicated count: ' + growthUi.texts[1]);
    assert.ok(growthUi.overflow <= 2, `${vp.name} growth dialog must not overflow horizontally (${growthUi.overflow}px)`);

    // Open merged daily detail dialog for 2026-12-27
    await page.locator('#growth79Dialog .growth-snap-row222').nth(1).locator('[data-snapshot79]').click();
    await page.locator('#snapshot79Dialog[open] .course-track105').first().waitFor({ timeout: 10000 });
    const snapText = await page.locator('#snapshot79Dialog').innerText();
    assert.ok(snapText.includes('本日成绩变化汇总') && snapText.includes('合并 3 次同步') && snapText.includes('1,005,000') && snapText.includes('1,009,200'), vp.name + ' daily detail shows folded 1,005,000 -> 1,009,200');

    // Open daily merged attendance report from detail dialog
    await page.locator('#snapGenReport222').click();
    await page.locator('#attendanceDialog198[open] #attPreviewHost198 img.insight198-preview-img').waitFor({ timeout: 15000 });
    const attDaily = await page.evaluate(() => {
      const dlg = document.querySelector('#attendanceDialog198');
      const img = dlg.querySelector('#attPreviewHost198 img');
      return {
        notice: dlg.querySelector('.att198-notice-bar')?.textContent || '',
        toggleText: dlg.querySelector('#attToggleGroup222')?.textContent?.trim() || '',
        itemsCount: dlg.querySelectorAll('.att198-item').length,
        imgW: img?.naturalWidth || 0,
        imgH: img?.naturalHeight || 0
      };
    });
    assert.match(attDaily.notice, /按日汇总战报.*2026-12-27.*合并 3 次同步/, vp.name + ' attendance notice shows daily merge');
    assert.equal(attDaily.toggleText, '仅看单次同步', vp.name + ' attendance offers single-sync toggle');
    assert.equal(attDaily.itemsCount, 2, vp.name + ' attendance lists 2 merged charts');
    assert.equal(attDaily.imgW, 1080, vp.name + ' 1080px daily poster generated');

    // Toggle to single-sync report -> should show 1 chart and offer switching back to daily!
    await page.locator('#attToggleGroup222').click();
    await page.waitForFunction(() => document.querySelector('#attToggleGroup222')?.textContent?.trim() === '查看本日汇总', null, { timeout: 10000 });
    const attSingleCount = await page.locator('#attendanceDialog198 .att198-item').count();
    assert.equal(attSingleCount, 1, vp.name + ' toggled single-sync report shows 1 chart');

    // Toggle back to daily merged report
    await page.locator('#attToggleGroup222').click();
    await page.waitForFunction(() => document.querySelector('#attToggleGroup222')?.textContent?.trim() === '仅看单次同步', null, { timeout: 10000 });
    assert.equal(await page.locator('#attendanceDialog198 .att198-item').count(), 2, vp.name + ' toggled back to daily shows 2 charts');

    // Return to growth dialog and switch to 逐次同步
    await page.locator('#attBackGrowth222').click();
    await page.locator('#growth79Dialog[open] [data-growth-group="sync"]').click();
    await page.waitForFunction(() => document.querySelectorAll('#growth79Dialog .growth-snap-row222').length === 5, null, { timeout: 10000 });

    assert.deepEqual(errors, [], vp.name + ' no page errors');
    console.log(`2. Browser (${vp.name} ${vp.width}x${vp.height}) PASS:`, { dailyRows: growthUi.rowCount, imgW: attDaily.imgW, imgH: attDaily.imgH });
    await context.close();
  }
} finally {
  await browser.close();
  await server.close();
}
console.log('PASS daily-growth-report: UTC+8 daily aggregation, net diff folding, baseline edge case, and attendance poster toggle.');
