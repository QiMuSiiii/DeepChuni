import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import worker from '../deploy/cloudflare/entry.mjs';
import { localDB } from '../scripts/local-db.mjs';

const DB = localDB();
const env = {
  DB,
  DATA_KEY: 'a6'.repeat(32),
  LXNS_CATALOG_VERSION: '24000',
  ADMIN_TOKEN: 'admin-token-v106'
};
const base = 'https://v106.test';
const adminCookie = 'chuni_admin=' + createHash('sha256').update(env.ADMIN_TOKEN).digest('hex');

async function call(path, method = 'GET', data = null, cookie = '', ip = '1') {
  const headers = {
    Origin: base,
    'CF-Connecting-IP': '198.51.100.' + ip
  };
  if (cookie) headers.Cookie = cookie;
  if (data !== null) headers['Content-Type'] = 'application/json';
  const res = await worker.fetch(new Request(base + path, {
    method,
    headers,
    ...(data !== null ? { body: JSON.stringify(data) } : {})
  }), env, { waitUntil: () => {} });
  const text = await res.text();
  return {
    status: res.status,
    data: text ? JSON.parse(text) : {},
    cookie: res.headers.get('Set-Cookie')?.split(';')[0]
  };
}

// Fetch catalogs directly from worker to craft accurate fixture charts
const cnCat = (await call('/api/catalog/query?region=cn&constantVersion=24500')).data;
const jpCat = (await call('/api/catalog/query?region=jp&constantVersion=25000')).data;
const cnSongIds = new Set(cnCat.songs.map(s => s.id));
const oldCnCharts = cnCat.songs
  .filter(s => s.version < 24000)
  .flatMap(s => s.difficulties.filter(d => d.difficulty === 3 && Number.isFinite(d.level_value) && d.level_value >= 14.8).map(d => ({ id: s.id, d: d.difficulty, c: d.level_value })))
  .slice(0, 32);
assert.ok(oldCnCharts.length >= 30, 'Need at least 30 CN old high-constant charts');
const jpExclusive = jpCat.songs.find(s => !cnSongIds.has(s.id) && s.difficulties.some(d => d.difficulty === 3));
assert.ok(jpExclusive, 'Need a JP-exclusive chart');
const jpChart = { id: jpExclusive.id, level_index: 3 };
const deletedJpSong = (jpCat.deletedSongs || []).find(s => Array.isArray(s.difficulties) && s.difficulties.some(d => d.difficulty === 3));

// Mock fetch for LXNS / Fish upstream
const realFetch = globalThis.fetch;
const playerProfiles = new Map();
globalThis.fetch = async (url, init = {}) => {
  const u = new URL(url);
  const tok = init.headers?.['X-User-Token'] || '';
  const profile = playerProfiles.get(tok);
  if (!profile) return new Response('{}', { status: 404 });
  if (u.pathname.endsWith('/scores')) return Response.json({ success: true, data: profile.scores });
  if (u.pathname.endsWith('/bests')) return Response.json({ success: true, data: profile.bests ?? null });
  if (u.pathname.endsWith('/recents')) return Response.json({ success: true, data: [] });
  return Response.json({ success: true, data: profile.player });
};

try {
  // 1. User A: incomplete B50 (30 old CN charts ~14.8..15.5 @ 1008500 -> ~17.0+, N20=0, upstream rating=10.32!)
  const tokA = 'tok106-a';
  playerProfiles.set(tokA, {
    player: { name: 'IncompleteB50', friend_code: 880000000000001, rating: 10.32, rating_possession: 'gold' },
    bests: { bests: oldCnCharts.slice(0, 30).map(x => ({ id: x.id, level_index: x.d, score: 1008500 })), new_bests: [], selections: [] },
    scores: [
      ...oldCnCharts.slice(0, 30).map(x => ({ id: x.id, level_index: x.d, score: 1008500, full_combo: 'alljustice' })),
      // Scores < 950000 and boundary 950000
      { id: 3, level_index: 3, score: 949999, full_combo: null },
      { id: 6, level_index: 3, score: 950000, full_combo: null }
    ]
  });

  const regA = await call('/api/auth/register', 'POST', { username: 'user106_a', password: 'strong-password-106' }, '', '1');
  assert.equal(regA.status, 201);
  const bindA = await call('/api/sources', 'POST', { mode: 'personal', token: tokA }, regA.cookie, '1');
  assert.equal(bindA.status, 200);
  const srcA = bindA.data.sourceId;

  // Auto-enrolled immediately with NO POST /sample!
  const rowA = await DB.prepare('SELECT sample_key, source_id, rating, rating_band FROM samples WHERE user_id=?')
    .bind((await call('/api/session', 'GET', null, regA.cookie)).data.user.id)
    .first();
  assert.ok(rowA, 'Eligible player is automatically enrolled in samples on bind');
  assert.equal(rowA.source_id, srcA);
  assert.ok(rowA.rating >= 16.75 && rowA.rating <= 17.8, `Fitted rating must reflect populated 32 slots (~16.8–17.0 with official 900k–975k linear rating), got ${rowA.rating}`);

  // Verify < 950000 exclusion & exact >= 950000 boundary
  const lowChart = await DB.prepare('SELECT score FROM sample_charts WHERE sample_key=? AND song_id=3 AND difficulty=3').bind(rowA.sample_key).first();
  const okChart = await DB.prepare('SELECT score, rank FROM sample_charts WHERE sample_key=? AND song_id=6 AND difficulty=3').bind(rowA.sample_key).first();
  assert.equal(lowChart, null, 'Scores < 950000 must not enter sample_charts');
  assert.equal(okChart?.score, 950000, 'Boundary score 950000 must be included');
  assert.equal(okChart?.rank, 'aaa');

  // Must match fitted range (16.5..17.5), NOT skewed upstream 10.32!
  const inFittedBand = await call('/api/community?version=24000&ratingMin=16.5&ratingMax=17.5');
  const inOldBand = await call('/api/community?version=24000&ratingMin=10&ratingMax=11');
  assert.equal(inFittedBand.data.sampleCount, 1);
  assert.equal(inOldBand.data.sampleCount, 0);

  // 2. Syncing automatically updates sample_charts and preserves _scoreOverrides exclusion
  const overrideRes = await call(`/api/sources/${srcA}/scores/3/3`, 'PATCH', { expectedRevision: 0, score: 1009500, full_combo: 'alljustice' }, regA.cookie, '1');
  assert.equal(overrideRes.status, 200);
  playerProfiles.get(tokA).scores.find(r => r.id === 3).score = 980000;
  const syncA = await call(`/api/sources/${srcA}/sync`, 'POST', {}, regA.cookie, '1');
  assert.equal(syncA.status, 200);
  const updatedChart = await DB.prepare('SELECT score, rank FROM sample_charts WHERE sample_key=? AND song_id=3 AND difficulty=3').bind(rowA.sample_key).first();
  assert.equal(updatedChart?.score, 980000, 'Sync must auto-update sample_charts with raw score, never _scoreOverrides');
  assert.equal(updatedChart?.rank, 's');

  // 3. Same user imports a JSON file (region='jp' with CN + JP-only chart + optional deleted JP song)
  // JP JSON uses MATE 25000 constants (excluding deleted songs) for All-Song Mixed B50 fitted rating!
  const jsonImp = await call('/api/import/file', 'POST', {
    format: 'json',
    region: 'jp',
    name: 'JsonPlayer106',
    scores: [
      ...oldCnCharts.slice(0, 12).map(x => ({ id: x.id, level_index: x.d, score: 1008500, full_combo: 'alljustice' })),
      { id: 3, level_index: 3, score: 940000, full_combo: null },
      { id: 6, level_index: 3, score: 995000, full_combo: 'fullcombo' },
      { id: jpChart.id, level_index: jpChart.level_index, score: 1009000, full_combo: 'alljustice' },
      ...(deletedJpSong ? [{ id: deletedJpSong.id, level_index: 3, score: 1009000, full_combo: 'alljustice' }] : [])
    ]
  }, regA.cookie, '1');
  assert.equal(jsonImp.status, 200);
  const srcJson = jsonImp.data.sourceId;
  const userAId = (await call('/api/session', 'GET', null, regA.cookie)).data.user.id;
  const userASamples = (await DB.prepare('SELECT sample_key, source_id, rating FROM samples WHERE user_id=?').bind(userAId).all()).results;
  const jsonSample = userASamples.find(s => s.source_id === srcJson);
  assert.ok(jsonSample, 'Importing JSON must enroll its fitted MATE sample');
  assert.equal(userASamples.length, 2, 'JSON source coexists with LXNS source so all JSON sources contribute to community samples');
  assert.ok(jsonSample.rating >= 16.0 && jsonSample.rating <= 17.8, `JP JSON fitted mixed rating should use MATE constants (~16.6+), got ${jsonSample.rating}`);
  assert.equal((await DB.prepare('SELECT score FROM sample_charts WHERE sample_key=? AND song_id=? AND difficulty=?').bind(jsonSample.sample_key, jpChart.id, jpChart.level_index).first())?.score, 1009000, 'Valid JP MATE chart >= 950000 must be included in JP JSON sample_charts');
  if (deletedJpSong && !cnSongIds.has(deletedJpSong.id)) {
    assert.equal((await DB.prepare('SELECT score FROM sample_charts WHERE sample_key=? AND song_id=?').bind(jsonSample.sample_key, deletedJpSong.id).first())?.score, 1009000, 'Deleted JP song >= 950000 is retained in JP JSON sample_charts for deleted-song fitted constants (v344)');
  }
  assert.equal(await DB.prepare('SELECT 1 FROM sample_charts WHERE sample_key=? AND song_id=3').bind(jsonSample.sample_key).first(), null, 'JSON score < 950000 must be excluded');
  assert.equal((await DB.prepare('SELECT score FROM sample_charts WHERE sample_key=? AND song_id=6').bind(jsonSample.sample_key).first())?.score, 995000);

  // Switch active source back to LXNS -> LXNS stays enrolled AND JSON sample is preserved!
  const swA = await call('/api/account/active-source', 'POST', { sourceId: srcA }, regA.cookie, '1');
  assert.equal(swA.status, 200);
  const afterSwitch = (await DB.prepare('SELECT source_id FROM samples WHERE user_id=?').bind(userAId).all()).results;
  assert.equal(afterSwitch.length, 2);
  assert.ok(afterSwitch.some(s => s.source_id === srcA));
  assert.ok(afterSwitch.some(s => s.source_id === srcJson));

  // Withdraw JSON source separately so the rest of the cohort test focuses on srcA
  const wdJson = await call(`/api/sources/${srcJson}/sample`, 'DELETE', null, regA.cookie, '1');
  assert.equal(wdJson.status, 200);
  assert.equal((await DB.prepare('SELECT COUNT(*) n FROM samples WHERE user_id=?').bind(userAId).first()).n, 1);

  // 4. Withdrawal sets sample_opted_out=1 and persists across sync until explicit restore
  const wd = await call(`/api/sources/${srcA}/sample`, 'DELETE', null, regA.cookie, '1');
  assert.equal(wd.status, 200);
  assert.equal((await DB.prepare('SELECT COUNT(*) n FROM samples WHERE user_id=?').bind(userAId).first()).n, 0);
  await call(`/api/sources/${srcA}/sync`, 'POST', {}, regA.cookie, '1');
  assert.equal((await DB.prepare('SELECT COUNT(*) n FROM samples WHERE user_id=?').bind(userAId).first()).n, 0, 'Withdrawn source must stay opted out across subsequent syncs');
  const restore = await call(`/api/sources/${srcA}/sample`, 'POST', {}, regA.cookie, '1');
  assert.equal(restore.status, 200);
  assert.equal((await DB.prepare('SELECT COUNT(*) n FROM samples WHERE user_id=?').bind(userAId).first()).n, 1, 'Explicit restore re-enrolls sample');

  // 5. Add 2 more users in 16.5..17.5 cohort to verify aggregation >= 3 & CSV exclusion on active switch
  for (const [idx, tok] of [['2', 'tok106-b'], ['3', 'tok106-c']]) {
    playerProfiles.set(tok, {
      player: { name: 'Player' + idx, friend_code: 880000000000000 + Number(idx), rating: 17.0 },
      bests: null, // missing bests also works!
      scores: [
        ...oldCnCharts.slice(0, 30).map(x => ({ id: x.id, level_index: x.d, score: 1008500 })),
        { id: 6, level_index: 3, score: 975000 + Number(idx) * 1000, full_combo: 'fullcombo' }
      ]
    });
    const r = await call('/api/auth/register', 'POST', { username: 'user106_' + idx, password: 'strong-password-106' }, '', idx);
    assert.equal(r.status, 201);
    const b = await call('/api/sources', 'POST', { mode: 'personal', token: tok }, r.cookie, idx);
    assert.equal(b.status, 200);
  }
  const agg = await call('/api/community?version=24000&ratingMin=16.5&ratingMax=17.5');
  assert.equal(agg.data.sampleCount, 3);
  const c6 = agg.data.charts.find(c => c.id === 6 && c.difficulty === 3);
  assert.ok(c6, 'Chart 6 with >= 3 samples >= 950000 must appear');
  assert.equal(c6.played, 3);
  assert.ok(!agg.data.scope.includes('自愿'), 'Scope copy must say 本站 instead of 自愿');

  // 6. Admin backfill endpoint cleans low charts & respects opt-out & active source
  await DB.prepare('INSERT INTO sample_charts(sample_key,song_id,difficulty,score,rank,lamp,in_best) VALUES(?,?,?,?,?,?,?)').bind(rowA.sample_key, 999999, 3, 900000, 'a', '', 0).run();
  const backfill = await call('/api/admin/console/backfill-samples', 'POST', { offset: 0, limit: 15, resetInvalid: true }, adminCookie, '99');
  assert.equal(backfill.status, 200);
  assert.equal(backfill.data.done, true);
  assert.equal((await DB.prepare('SELECT COUNT(*) n FROM sample_charts WHERE score < 950000').first()).n, 0, 'Backfill resetInvalid deletes < 950000 charts');

  // Admin withdraw-sample also sets sample_opted_out=1 so subsequent sync does not re-add
  const admWd = await call('/api/admin/console/withdraw-sample', 'POST', { sampleKey: rowA.sample_key, confirmName: 'user106_a' }, adminCookie, '99');
  assert.equal(admWd.status, 200);
  assert.equal((await DB.prepare('SELECT sample_opted_out FROM sources WHERE id=?').bind(srcA).first()).sample_opted_out, 1);
  await call(`/api/sources/${srcA}/sync`, 'POST', {}, regA.cookie, '1');
  assert.equal((await DB.prepare('SELECT COUNT(*) n FROM samples WHERE user_id=?').bind(userAId).first()).n, 0, 'Admin withdrawal persists opt-out across user syncs');

  // 7. Admin Console uses current CN Official B50 (B30 + N20) instead of stale upstream VERSE 17.4 rating
  const staleAdminUsers = await call('/api/admin/users?q=user106_2', 'GET', null, adminCookie, '99');
  assert.equal(staleAdminUsers.status, 200);
  const staleUser = staleAdminUsers.data.users.find(u => u.username === 'user106_2');
  assert.ok(staleUser, 'Stale-upload user106_2 must appear in admin users');
  assert.ok(staleUser.rating >= 9.5 && staleUser.rating <= 11.2, `Admin user rating with 0 X-VERSE N20 songs must be ~10.x (not upstream 17.0!), got ${staleUser.rating}`);
  assert.ok(!staleAdminUsers.data.ratingBands.some(b => b.band === '17.0'), 'Stale upstream 17.0 band must not be created for 0-N20 LXNS user');

  console.log('PASS v106_samples: auto-enroll, unified mixed B50 fitted rating (CN XVX / JP MATE), admin CN B50 rating fix, >=950000 filter, active-source-only isolation, auto-sync, persistent opt-out & admin backfill.');
} finally {
  globalThis.fetch = realFetch;
  DB.close();
}
