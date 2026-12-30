import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';

// The records below are from the last days of 2026: this process (the server too) and the pages live on 2026-12-28.
const RealDate = Date, shift = RealDate.parse('2026-12-28T12:00:00Z') - RealDate.now();
globalThis.Date = class extends RealDate { constructor(...args) { if (args.length) super(...args); else super(RealDate.now() + shift); } static now() { return RealDate.now() + shift; } };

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

  // 4. Any run of syncs, whichever end is given first
  const get = async (query, headers = hdr1) => { const r = await fetch(`${server.url}/api/sources/${sidLxns}/growth?${query}`, { headers }); return { status: r.status, body: await r.json() }; };
  const ids = rawList.points.filter(p => p.provider === 'lxns').map(p => p.id); // newest first: 12-28, three of 12-27, 12-26
  const run = (await get(`kind=report&from=${ids[2]}&to=${ids[0]}`)).body;
  assert.deepEqual([run.syncCount, run.snapshotIds, run.previous.rating, run.snapshot.rating], [3, ids.slice(0, 3), 17.04, 17.14], 'compared with the sync before the first one');
  assert.equal(run.firstTime, T_D2_2);
  const step = id => { const c = run.changes.find(x => x.id === id); return c && [c.before, c.after, c.beforeMark, c.afterMark]; };
  assert.deepEqual(step(982), [1007500, 1009200, 'fullcombo', 'alljustice'], 'only what happened inside the run');
  assert.deepEqual(step(101), [1008000, 1009500, 'fullcombo', 'alljustice']);
  assert.deepEqual((await get(`kind=report&from=${ids[0]}&to=${ids[2]}`)).body, run, 'the order of the ends does not matter');
  const fromStart = (await get(`kind=report&from=${ids[4]}&to=${ids[0]}`)).body;
  assert.deepEqual([fromStart.previous.rating, fromStart.snapshot.baseline, fromStart.syncCount], [17.00, false, 5], 'a run that begins with the first record counts from it');
  const single = (await get(`kind=report&from=${ids[1]}&to=${ids[1]}`)).body;
  assert.deepEqual(single.changes, singleRep.changes, 'a run of one is that sync');
  const fishId = rawList.points.find(p => p.provider === 'fish').id;
  assert.equal((await get(`kind=report&from=${fishId}&to=${ids[0]}`)).status, 400, 'two sources are not one run');
  assert.equal((await get(`kind=report&from=${ids[0]}&to=999999`)).status, 404);
  assert.equal((await get(`kind=report&from=${ids[0]}`)).status, 400);
  assert.equal((await fetch(`${server.url}/api/sources/${sid2}/growth?kind=report&from=${ids[1]}&to=${ids[0]}`, { headers: hdr2 })).status, 404, 'records of another account, asked through an own source');
  // A large sync is listed in full, opened alone or as a run
  const many = Array.from({ length: 450 }, (_, i) => ({ id: 5000 + i, level_index: 3, before: 1000000, after: 1001000, beforeMark: null, afterMark: null, kind: 'changed' }));
  await DB.prepare('INSERT INTO source_snapshots(source_id,recorded_at,fingerprint,summary,changes,records) VALUES(?,?,?,?,?,?)').bind(sid2, T_D3_1, 'dg2-fp-3', JSON.stringify({ provider: 'lxns', region: 'cn', rating: 16.6, op: 95400, max: 120000, played: 702, baseline: false }), JSON.stringify(many), '[]').run();
  const big = async query => { const r = await (await fetch(`${server.url}/api/sources/${sid2}/growth?${query}`, { headers: hdr2 })).json(); return [r.snapshot.id, r.changes.length, r.total]; };
  const [bigId] = await big('kind=latest');
  for (const query of ['kind=latest', `kind=report&snapshot=${bigId}`, `kind=report&from=${bigId}&to=${bigId}`]) assert.deepEqual(await big(query), [bigId, 450, 450], query);

  // Two accounts of one kind are two lines: neither is measured from the other, nor joined with it
  await DB.batch([
    DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at) VALUES('daily-growth-second',?,'lxns','personal','dg-fc-4','{}','{}',?)").bind(uid2, now),
    ...[[T_D2_2, 14, 'a'], [T_D3_1 + 1000, 14.5, 'b']].map(([at, rating, key]) => DB.prepare('INSERT INTO source_snapshots(source_id,recorded_at,fingerprint,summary,changes,records) VALUES(?,?,?,?,?,?)').bind('daily-growth-second', at, 'dg4-' + key, JSON.stringify({ provider: 'lxns', region: 'cn', rating, op: 5000, max: 120000, played: 100, baseline: key === 'a' }), '[]', '[]')),
  ]);
  const own = async query => { const r = await fetch(`${server.url}/api/sources/${sid2}/growth?${query}`, { headers: hdr2 }); return { status: r.status, body: await r.json() }; };
  const lines = (await own('kind=snapshots&limit=200')).body.points, second = lines.filter(p => p.line === 'daily-growth-second');
  assert.deepEqual([lines.filter(p => p.line === sid2).length, second.map(p => p.rating)], [3, [14.5, 14]]);
  assert.equal((await own(`kind=report&snapshot=${second[0].id}`)).body.previous.rating, 14, 'compared with the same account');
  assert.equal((await own(`kind=report&from=${second[0].id}&to=${bigId}`)).status, 400);

  // Removing one of them leaves its records on their own; the other account does not take them over
  await DB.prepare('UPDATE sources SET bound_at=? WHERE id=?').bind(T_D1, sid2).run();
  await DB.prepare("UPDATE source_snapshots SET changes=? WHERE fingerprint='dg4-b'").bind(JSON.stringify(many)).run();
  const removed = await fetch(`${server.url}/api/sources/daily-growth-second`, { method: 'DELETE', headers: { ...hdr2, Origin: server.url } });
  assert.ok(removed.ok, await removed.text());
  const lineCounts = async () => { const n = {}; for (const p of (await own('kind=snapshots&limit=200')).body.points) n[p.line] = (n[p.line] || 0) + 1; return n; };
  assert.deepEqual(await lineCounts(), { [sid2]: 3, 'gone:lxns': 2 });
  const kept = (await own('kind=snapshots&limit=200')).body.points.find(p => p.line === 'gone:lxns');
  assert.equal((await own(`kind=report&snapshot=${kept.id}`)).body.changes.length, 450, 'with every change');
  // Bound again, the same account continues where it was
  await DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at,bound_at) VALUES('daily-growth-again',?,'lxns','personal','dg-fc-4','{}','{}',?,?)").bind(uid2, Date.now(), Date.now()).run();
  assert.deepEqual(await lineCounts(), { [sid2]: 3, 'daily-growth-again': 2 });

  // 5. Digest of the list, and activity per day
  const digest = (await get('kind=snapshots&limit=200&digest=1')).body.points;
  assert.deepEqual(digest.find(p => p.id === ids[3]).lamps, [1, 0, 0], '982 reached FULL COMBO in the first sync of 12-27');
  assert.equal(digest.find(p => p.id === ids[3]).added, 1);
  assert.deepEqual(digest.find(p => p.id === ids[0]).top, [[101, 3]]);
  const activity = (await get('kind=activity')).body;
  assert.deepEqual(activity.updates[sidLxns], { '2026-12-27': 6, '2026-12-28': 1 }, 'every update by its UTC+8 day');
  const play = (id, at, key, provider = 'lxns', source = sidLxns) => DB.prepare("INSERT INTO source_playlogs(source_id,user_id,provider,song_id,level_index,song_name,score,played_at_ms,dedup_key,created_at) VALUES(?,?,?,?,3,'Song',1005000,?,?,?)").bind(source, uid, provider, id, at, key, now);
  await DB.batch([play(982, T_D2_3, 'a'), play(76, T_D3_1, 'b'), play(62, T_D3_1 + 6e4, 'c'), play(982, T_D2_3, 'd', 'fish', sidFish)]);
  assert.deepEqual((await get('kind=activity')).body.plays, { [sidLxns]: { '2026-12-27': 1, '2026-12-28': 2 }, [sidFish]: { '2026-12-27': 1 } });
  const both = `sources=${sidLxns},${sidFish}`;
  assert.deepEqual((await get('kind=activity&' + both)).body.plays.all, { '2026-12-27': 1, '2026-12-28': 2 }, 'the play that both sources report counts once');
  assert.equal((await get('kind=activity&day=2026-12-27&' + both)).body.plays.length, 1, 'and is listed once');
  assert.deepEqual((await own(`kind=activity&day=2026-12-28&sources=${sidLxns}`)).body.plays, [], 'plays of another account');
  assert.deepEqual((await get('kind=activity&day=2026-12-28&sources=' + sidLxns)).body.plays.map(p => p.id), [62, 76], 'newest first, this source only');
  assert.equal((await get('kind=activity&day=2026-13-40&sources=' + sidLxns)).status, 400);

  // 6. The dialog on desktop and phone
  for (const vp of [{ name: 'desktop', width: 1440, height: 900 }, { name: 'mobile', width: 390, height: 844 }]) {
    const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: vp.width < 768, hasTouch: vp.width < 768 });
    await context.addCookies([{ name: 'chuni_session', value: tok, url: server.url }]);
    const page = await context.newPage();
    await page.clock.install({ time: Date.now() });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(server.url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(sid => typeof openGrowth79 === 'function' && typeof siteUser !== 'undefined' && Boolean(siteUser) && typeof current !== 'undefined' && current?.sourceId === sid && !current.empty && !queryBusy && Array.isArray(rows) && rows.length > 100, sidLxns, { timeout: 15000 });
    await page.evaluate(sid => openGrowth79(sid), sidLxns);
    const growth = page.locator('#growth79Dialog'), report = page.locator('#attendanceDialog198');
    await growth.locator('.gr-row').first().waitFor({ timeout: 10000 });
    const fits = async (dialog, what) => assert.ok(await dialog.evaluate(d => d.scrollWidth - d.clientWidth) <= 1, `${vp.name} ${what} must not overflow`);
    const picked = () => growth.locator('.gr-pick[aria-checked="true"]').count(), picks = growth.locator('.gr-pick');

    assert.equal(await picks.count(), 5, vp.name + ' one row for each sync of the source');
    assert.equal(await growth.locator('.gr-day').count(), 3, vp.name + ' under their days');
    assert.equal(await picked(), 1, vp.name + ' the newest is chosen');
    await fits(growth, 'records');

    // Choosing: a run grows to the row that is clicked and shrinks at its ends.
    await picks.nth(2).click();
    assert.equal(await picked(), 3, vp.name + ' everything in between is chosen');
    await picks.nth(0).click();
    assert.equal(await picked(), 2, vp.name + ' an end can be dropped');
    await growth.locator('[data-day-pick="2026-12-27"]').click();
    assert.equal(await picked(), 3, vp.name + ' a whole day');
    assert.match(await growth.locator('.gr-bar').innerText(), /已选 3 次[\s\S]*Rating \+0\.12|Rating \+0\.12[\s\S]*已选 3 次/);

    await growth.locator('#growthLatestReport222').click();
    await report.locator('.insight198-preview-img').waitFor({ timeout: 15000 });
    assert.match(await report.locator('h2').innerText(), /12月27日.*3 次同步/, vp.name);
    assert.match(await report.locator('.gr-strip').innerText(), /17\.12\s*\+0\.12/, vp.name);
    assert.equal(await report.locator('.insight198-preview-img').evaluate(i => i.naturalWidth), 1080, vp.name);
    assert.equal(await report.locator('#attBackGrowth222, #attToggleSim198').count(), 0, vp.name);
    if (vp.name === 'mobile') await report.locator('[data-att-view="list"]').click();
    assert.equal(await report.locator('.att198-item').count(), 2, vp.name + ' 2 charts changed in the end');
    await fits(report, 'detail');
    await report.locator('#attFilter').selectOption('first');
    assert.deepEqual(await report.locator('.att198-item').evaluateAll(l => l.map(e => e.dataset.attOpen)), ['76:3'], vp.name);
    await page.keyboard.press('Escape');
    assert.equal(await picked(), 3, vp.name + ' the choice is kept behind the report');

    // Filter and order
    await growth.locator('[data-set="filter"]').selectOption('lamp');
    assert.equal(await picks.count(), 4, vp.name + ' syncs with a new lamp');
    await growth.locator('[data-set="filter"]').selectOption('all');
    if (vp.name === 'desktop') await growth.locator('[data-sort="op"]').click(); else await growth.locator('[data-set="order"]').selectOption('op');
    assert.deepEqual(await growth.locator('.gr-row').evaluateAll(l => l.map(e => Number(e.dataset.id))), [ids[1], ids[2], ids[3], ids[0], ids[4]], vp.name + ' by OP gain, the first record last');

    // Trends: the arrow keys read out the records
    await growth.locator('[data-value="trend"]').click();
    await growth.locator('.gr-plot svg').waitFor();
    await growth.locator('.gr-plot').focus();
    await page.keyboard.press('End');
    assert.match(await growth.locator('.gr-tip').innerText(), /12月28日[\s\S]*17\.14 \(\+0\.02\)[\s\S]*落雪/, vp.name);
    await page.keyboard.press('Home');
    await page.keyboard.press('Enter');
    assert.match(await growth.locator('.gr-pinned').innerText(), /12月26日[\s\S]*第一次记录/, vp.name);
    await growth.locator('[data-value="op"]').click();
    await growth.locator('[data-value="op"][aria-pressed="true"]').waitFor();
    await fits(growth, 'trends');

    // Activity that arrives after the visitor went back to the records stays out of them
    let answer; const held = new Promise(resolve => { answer = resolve; });
    await page.route('**/growth?kind=activity&sources=*', async route => { await held; await route.continue(); });
    await growth.locator('[data-value="heat"]').click();
    await growth.locator('[data-value="records"]').click();
    const arrived = page.waitForResponse(r => r.url().includes('kind=activity&sources='));
    answer(); await (await arrived).finished();
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert.deepEqual([await growth.locator('.gr-row').count(), await growth.locator('.gr-cal').count()], [5, 0], vp.name + ' the records stay');

    // Activity: a day opens its syncs and plays
    await growth.locator('[data-value="heat"]').click();
    await growth.locator('.gr-cal [data-day="2026-12-28"]').click();
    await growth.locator('.gr-play').nth(1).waitFor();
    assert.match(await growth.locator('.gr-dayview .gr-day').innerText(), /游玩 2 首 · 更新 1 张/, vp.name);
    await fits(growth, 'activity');

    assert.deepEqual(errors, [], vp.name + ' no page errors');
    console.log(`2. Browser (${vp.name} ${vp.width}x${vp.height}) PASS`);
    await context.close();
  }
} finally {
  await browser.close();
  await server.close();
}
console.log('PASS daily-growth-report: UTC+8 days, runs of syncs, net changes, activity, and the growth dialog on desktop and phone.');
