import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';

const server = await previewServer();
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const headers = { Origin: server.url };

// Leaderboard rounds follow the clock; the server runs in this process, so shifting Date.now moves it to the next round.
const realDateNow = Date.now;
let clockShift = 0;
Date.now = () => realDateNow() + clockShift;
const advanceHour = () => { clockShift += 3600000; };
try {
  const now = Date.now();

  // 1. Register Direct full-sync player (NET profile_gold.png, partial: false, legacy pre-reset exclusions)
  const directCtx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  const regDirect = await directCtx.request.post(server.url + '/api/auth/register', {
    headers,
    data: { username: 'direct_gold_tester', password: 'direct-gold-password-123' }
  });
  assert.equal(regDirect.status(), 201);
  const directUser = (await regDirect.json()).user;
  const directSourceId = 'src-direct-gold';
  const directPlayer = {
    name: 'DIRECT GOLD',
    friend_code: '1009988776655',
    rating: 17.25,
    rating_possession: 'gold',
    net: { board: 'gold', boardSource: 'profile', op: 116800.5, opPct: 98.42, lastPlay: '2026/12/12 10:00' }
  };
  const sampleScores = [
    { id: 2652, level_index: 3, score: 1009500, full_combo: 'alljustice' },
    { id: 2866, level_index: 3, score: 1008200, full_combo: 'fullcombo' }
  ];
  const directPayload = { player: directPlayer, scores: sampleScores, partial: false, meta: { provider: 'DeepChuni 直连', readAt: new Date(now).toISOString() } };
  const directSummary = {
    player: directPlayer,
    cnOp: 180,
    cnOpMax: 118000,
    cnOpMaxBase: 118000,
    cnOpPct: 0.15,
    cnRating: 17.25,
    earnedBoard: 'none',
    synced: { board: 'gold', op: 116800.5, opPct: 98.42, at: '2026/12/12 10:00' }
  };
  // Pre-reset legacy preferences WITHOUT _opLocksEpoch: must be auto-reset to all-unlocked!
  const legacyPrefs = { board: 'none', avatar: 'avatar-blue-whale-reference', opExcludedSongs: [2866], opExcludedCharts: ['2652:3'] };
  await server.DB.prepare(
    "INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,summary_meta,synced_at) VALUES(?,?,'direct','direct-cloud226',?,'{}',?,?,?,?)"
  ).bind(directSourceId, directUser.id, directPlayer.friend_code, JSON.stringify(directPayload), JSON.stringify(legacyPrefs), JSON.stringify(directSummary), now).run();
  await server.DB.prepare('UPDATE users SET active_source_id=? WHERE id=?').bind(directSourceId, directUser.id).run();

  // 2. Register LXNS full-sync player (synced gold + over_power, partial: false)
  const lxnsCtx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  const regLxns = await lxnsCtx.request.post(server.url + '/api/auth/register', {
    headers,
    data: { username: 'lxns_gold_tester', password: 'lxns-gold-password-123' }
  });
  assert.equal(regLxns.status(), 201);
  const lxnsUser = (await regLxns.json()).user;
  const lxnsSourceId = 'src-lxns-gold';
  const lxnsPlayer = {
    name: 'LXNS GOLD',
    friend_code: '1001122334455',
    rating: 17.1,
    rating_possession: 'gold',
    over_power: 115200.25,
    over_power_progress: 97.88,
    upload_time: '2026-12-12 09:30:00'
  };
  await server.DB.prepare(
    "INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,summary_meta,synced_at) VALUES(?,?,'lxns','oauth',?,'{}',?,?,?,?)"
  ).bind(
    lxnsSourceId,
    lxnsUser.id,
    lxnsPlayer.friend_code,
    JSON.stringify({ player: lxnsPlayer, scores: sampleScores, partial: false, meta: { provider: '落雪' } }),
    JSON.stringify({ avatar: 'avatar-blue-whale-reference', opExcludedSongs: [2866] }),
    JSON.stringify({ player: lxnsPlayer, cnOp: 180, cnOpMax: 118000, cnOpMaxBase: 118000, cnOpPct: 0.15, cnRating: 17.1, earnedBoard: 'none', synced: { board: 'gold', op: 115200.25, opPct: 97.88 } }),
    now
  ).run();
  await server.DB.prepare('UPDATE users SET active_source_id=? WHERE id=?').bind(lxnsSourceId, lxnsUser.id).run();

  // 3. Register Diving-Fish (non-synced) player to verify leaderboard recalculation on manual lock
  const fishCtx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  const regFish = await fishCtx.request.post(server.url + '/api/auth/register', {
    headers,
    data: { username: 'fish_recalc_tester', password: 'fish-recalc-password-123' }
  });
  assert.equal(regFish.status(), 201);
  const fishUser = (await regFish.json()).user;
  const fishSourceId = 'src-fish-recalc';
  const fishPlayer = { name: 'FISH PLAYER', rating: 16.8 };
  await server.DB.prepare(
    "INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,summary_meta,synced_at) VALUES(?,?,'fish','fish',?,'{}',?,?,?,?)"
  ).bind(
    fishSourceId,
    fishUser.id,
    'fish_recalc_user',
    JSON.stringify({ player: fishPlayer, scores: sampleScores, partial: false, meta: { provider: '水鱼', fishUser: 'fish_recalc_user' } }),
    JSON.stringify({ avatar: 'avatar-blue-whale-reference', opExcludedSongs: [2866] }),
    JSON.stringify({ player: fishPlayer, cnOp: 170.5, cnOpMax: 118000, cnOpMaxBase: 118000, cnOpPct: 0.1444, cnRating: 16.8, earnedBoard: 'none' }),
    now
  ).run();
  await server.DB.prepare('UPDATE users SET active_source_id=? WHERE id=?').bind(fishSourceId, fishUser.id).run();

  // Verify A: Server auto-resets legacy pre-epoch locked songs/charts to all-unlocked []
  const directApi = await (await directCtx.request.get(server.url + '/api/sources/' + directSourceId)).json();
  assert.deepEqual(directApi.preferences.opExcludedSongs, [], 'Legacy server opExcludedSongs reset to all-unlocked');
  assert.deepEqual(directApi.preferences.opExcludedCharts, [], 'Legacy server opExcludedCharts reset to all-unlocked');
  assert.equal(Object.hasOwn(directApi.preferences, '_opLocksEpoch'), false, 'Internal epoch hidden from public preferences');

  // Verify B:LXNS full-sync manual board switch Gold -> Silver works via PATCH & verify-board keeps gold ceiling
  const lxnsVerify = await (await lxnsCtx.request.post(server.url + '/api/sources/' + lxnsSourceId + '/verify-board', { headers })).json();
  assert.equal(lxnsVerify.board, 'gold', 'LXNS synced gold board is not revoked by unplayed conditional charts');
  const lxnsPatchSilver = await lxnsCtx.request.patch(server.url + '/api/sources/' + lxnsSourceId + '/preferences', {
    headers,
    data: { board: 'silver' }
  });
  assert.equal(lxnsPatchSilver.status(), 200);
  const lxnsSilverBody = await lxnsPatchSilver.json();
  assert.equal(lxnsSilverBody.preferences.board, 'silver', 'LXNS Gold -> Silver saved');
  assert.equal(lxnsSilverBody.preferences.boardManual, true, 'LXNS boardManual set');

  // Browser checks on Direct player
  const page = await directCtx.newPage();
  await page.addInitScript(() => {
    // Seed stale pre-reset localStorage profile lock exclusions to ensure client boot clears them
    localStorage.setItem('chuni-profile:demo-sample-rainbow', JSON.stringify({ opExcludedSongs: [2866], opExcludedCharts: ['2652:3'] }));
  });
  await page.goto(server.url);
  await page.waitForFunction(() => typeof current !== 'undefined' && current?.sourceId === 'src-direct-gold' && !queryBusy);

  // Verify client localStorage stale lock exclusions were wiped once
  const demoLocalCleared = await page.evaluate(() => {
    const p = JSON.parse(localStorage.getItem('chuni-profile:demo-sample-rainbow') || '{}');
    return !p.opExcludedSongs && !p.opExcludedCharts && localStorage.getItem('chuni-oplocks-epoch') === '287';
  });
  assert.equal(demoLocalCleared, true, 'Client localStorage stale opExcludedSongs cleared on reset epoch');

  // Verify Direct account initially displays NET Gold board (ignoring stale board:'none' without boardManual)
  await page.waitForSelector('.player-home.possession-gold');

  // Verify Manual Board Switch on Direct account: Gold -> Silver -> persists across reload -> back to Gold
  await page.locator('#editProfile').click();
  await page.locator('#profileEditor[open]').waitFor();
  await page.locator('[data-board-chip238="silver"]').click();
  assert.match(await page.locator('#boardPreview').getAttribute('class'), /possession-silver/);
  await page.locator('#saveProfile').click();
  await page.waitForFunction(() => !document.querySelector('#profileEditor')?.open);
  await page.waitForSelector('.player-home.possession-silver');

  await page.reload();
  await page.waitForFunction(() => typeof current !== 'undefined' && current?.sourceId === 'src-direct-gold' && !queryBusy);
  assert.equal(await page.evaluate(() => preferences().board), 'silver', 'Direct account Silver board persists after reload');
  await page.waitForSelector('.player-home.possession-silver');

  // Switch back to Gold
  await page.locator('#editProfile').click();
  await page.locator('[data-board-chip238="gold"]').click();
  await page.locator('#saveProfile').click();
  await page.waitForFunction(() => !document.querySelector('#profileEditor')?.open);
  await page.waitForSelector('.player-home.possession-gold');

  // Verify C: Checking a locked song recalculates BOTH Homepage Player OP and Theoretical OP,
  // while keeping Direct/LXNS synced leaderboard untouched, AND recalculating Diving-Fish leaderboard!
  const beforeHomeOp = await page.evaluate(() => {
    const m = profileScopedMetrics();
    return { op: m.op.op, max: m.op.max, text: document.querySelector('.player-op-value b')?.textContent?.trim() };
  });
  assert.ok(beforeHomeOp.op > 0 && beforeHomeOp.max > 100000);

  // Exclude song 2866 (played at 1,008,200) via opLocksEditor UI
  await page.locator('#editProfile').click();
  await page.locator('#editOPLocks').click();
  await page.locator('#opLocksDialog[open]').waitFor();
  await page.locator('#opLockSearch').fill('2866');
  await page.locator('#opLockList [data-op-lock-song="2866"]').waitFor();
  await page.locator('#opLockList [data-op-lock-song="2866"]').check();
  await page.locator('#saveOPLocks').click();
  await page.waitForFunction(() => !document.querySelector('#opLocksDialog')?.open);
  assert.equal(await page.locator('#profileEditor[open]').count(), 1, 'Saving OP locks returns to profile editor');
  await page.keyboard.press('Escape');
  await page.locator('#profileEditor').waitFor({ state: 'hidden' });

  const afterHomeOp = await page.evaluate(() => {
    const m = profileScopedMetrics();
    return {
      op: m.op.op,
      max: m.op.max,
      homeText: document.querySelector('.player-op-value b')?.textContent?.trim(),
      syncedText: document.querySelector('.net-op272 b')?.textContent?.trim()
    };
  });
  assert.ok(afterHomeOp.op < beforeHomeOp.op, `Expected Player OP to decrease after locking played song 2866 (${beforeHomeOp.op} -> ${afterHomeOp.op})`);
  assert.ok(afterHomeOp.max < beforeHomeOp.max, `Expected Theoretical OP to decrease after locking song 2866 (${beforeHomeOp.max} -> ${afterHomeOp.max})`);
  assert.ok(afterHomeOp.homeText.includes(afterHomeOp.max.toFixed(2)), `Homepage must display recalculated OP/max, got ${afterHomeOp.homeText}`);
  assert.equal(afterHomeOp.syncedText, '116800.50 (98.42%)', 'Synced NET OP display remains as-is');

  // Direct player's leaderboard synced OP and OP% remain completely unchanged
  const lbBeforeFish = await (await directCtx.request.get(server.url + '/api/leaderboard?type=op')).json();
  const directLbRow = lbBeforeFish.rows.find(r => r.name === 'DIRECT GOLD');
  assert.equal(directLbRow.op, 116800.5, 'Direct synced leaderboard OP unaffected by manual lock');
  const fishBeforeRow = lbBeforeFish.rows.find(r => r.name === 'FISH PLAYER');
  assert.ok(fishBeforeRow, 'Fish player on OP leaderboard');

  // Now Fish (non-synced) player locks played song 2866 -> leaderboard OP & OP% recalculate at the next hourly round.
  // First trigger a baseline lock-free save so fish summary_meta reflects exact catalog numbers
  await fishCtx.request.patch(server.url + '/api/sources/' + fishSourceId + '/preferences', {
    headers,
    data: { opExcludedSongs: [] }
  });
  advanceHour();
  const fishBaseLb = await (await fishCtx.request.get(server.url + '/api/leaderboard?type=op')).json();
  const fishBasePctLb = await (await fishCtx.request.get(server.url + '/api/leaderboard?type=op&sort=pct')).json();
  const fishBaseOp = fishBaseLb.rows.find(r => r.name === 'FISH PLAYER').op;
  const fishBaseMeta = JSON.parse((await server.DB.prepare('SELECT summary_meta FROM sources WHERE id=?').bind(fishSourceId).first()).summary_meta);

  const fishLockRes = await fishCtx.request.patch(server.url + '/api/sources/' + fishSourceId + '/preferences', {
    headers,
    data: { opExcludedSongs: [2866] }
  });
  assert.equal(fishLockRes.status(), 200);
  const fishAfterMeta = JSON.parse((await server.DB.prepare('SELECT summary_meta FROM sources WHERE id=?').bind(fishSourceId).first()).summary_meta);
  assert.ok(fishAfterMeta.cnOp < fishBaseMeta.cnOp, 'Fish cnOp recalculated on manual lock');
  assert.ok(fishAfterMeta.cnOpMax < fishBaseMeta.cnOpMax, 'Fish cnOpMax (theoretical OP) recalculated on manual lock');

  // Within the hour the published snapshot must stay as it was: leaderboards only change on the hour.
  const fishSameHourLb = await (await fishCtx.request.get(server.url + '/api/leaderboard?type=op')).json();
  assert.equal(fishSameHourLb.refreshedAt, fishBaseLb.refreshedAt, 'Snapshot not rebuilt mid-hour by a profile save');
  assert.equal(fishSameHourLb.rows.find(r => r.name === 'FISH PLAYER').op, fishBaseOp, 'Leaderboard OP waits for the next hourly round');
  assert.equal(fishSameHourLb.refreshedAt % 3600000, 0, 'Snapshot time is the top of the hour');

  advanceHour();
  const fishAfterLb = await (await fishCtx.request.get(server.url + '/api/leaderboard?type=op')).json();
  const fishAfterPctLb = await (await fishCtx.request.get(server.url + '/api/leaderboard?type=op&sort=pct')).json();
  const fishAfterOp = fishAfterLb.rows.find(r => r.name === 'FISH PLAYER').op;
  assert.ok(fishAfterOp < fishBaseOp, `Fish leaderboard OP must recalculate (${fishBaseOp} -> ${fishAfterOp})`);
  assert.notEqual(
    fishAfterPctLb.rows.find(r => r.name === 'FISH PLAYER').opPct,
    fishBasePctLb.rows.find(r => r.name === 'FISH PLAYER').opPct || -1
  );

  // Verify D: Redesigned Sidebar, 1-click OP Leaderboard segmented toggle, scroll anti-flicker & 6 viewports
  const sidebarCheck = await page.evaluate(() => ({
    noOldPicker: !document.getElementById('partnerPicker'),
    hasQuickStats: Boolean(document.getElementById('sidebarQuickStats') && document.getElementById('sqStatPlayed')?.textContent !== '—'),
    hasB50Btn: Boolean(document.getElementById('sidebarB50Btn')),
    hasMetaChip: Boolean(document.getElementById('partnerMetaChip')),
    accountsSingleLine: (() => {
      const btn = document.getElementById('accountsBtn');
      return btn ? btn.scrollWidth <= btn.clientWidth + 1 && btn.getBoundingClientRect().height <= 36 : false;
    })()
  }));
  assert.deepEqual(sidebarCheck, {
    noOldPicker: true,
    hasQuickStats: true,
    hasB50Btn: true,
    hasMetaChip: true,
    accountsSingleLine: true
  });

  // Switch to Leaderboard and test 1-click segmented button switching (.lb-op-seg) + zero content-visibility:auto on rows
  await page.locator('[data-tab="leaderboard"]').click();
  await page.locator('.lb-op-switch .lb-op-seg[data-lb-op-sort="pct"]').waitFor({ state: 'visible' });
  await page.locator('.lb-op-switch .lb-op-seg[data-lb-op-sort="pct"]').click();
  await page.waitForFunction(() => document.querySelector('#lbOpSort276')?.value === 'pct' && document.querySelector('.lb-op-seg[data-lb-op-sort="pct"]')?.classList.contains('is-active'));
  await page.locator('.lb-row107').first().waitFor({ state: 'attached' });
  const lbCv = await page.evaluate(() => getComputedStyle(document.querySelector('.lb-row107')).contentVisibility);
  assert.notEqual(lbCv, 'auto', 'Leaderboard rows must not use content-visibility:auto (prevents scroll flash)');

  await page.locator('.lb-op-switch .lb-op-seg[data-lb-op-sort="op"]').click();
  await page.waitForFunction(() => document.querySelector('#lbOpSort276')?.value === 'op' && document.querySelector('.lb-op-seg[data-lb-op-sort="op"]')?.classList.contains('is-active'));

  // Six-viewport multi-ratio check across Homepage & Leaderboard
  const viewports = [
    [320, 568],
    [375, 812],
    [812, 375],
    [768, 1024],
    [1024, 768],
    [1440, 900]
  ];
  for (const [width, height] of viewports) {
    await page.setViewportSize({ width, height });
    const lbFit = await page.evaluate(() => ({
      noOverflow: document.documentElement.scrollWidth <= innerWidth + 1,
      segVisible: Boolean(document.querySelector('.lb-op-switch') && document.querySelector('.lb-op-switch').getBoundingClientRect().right <= innerWidth)
    }));
    assert.deepEqual(lbFit, { noOverflow: true, segVisible: true }, `Leaderboard layout at ${width}x${height}`);
  }

  await page.locator('[data-tab="profile"]').click();
  await page.locator('.player-home').waitFor({ state: 'visible' });
  for (const [width, height] of viewports) {
    await page.setViewportSize({ width, height });
    const homeFit = await page.evaluate((w) => {
      const noOverflow = document.documentElement.scrollWidth <= innerWidth + 1;
      const constSel = document.getElementById('constantVersion');
      const constNotClipped = !constSel || w <= 760 || constSel.getBoundingClientRect().width >= 130;
      const goalsSingleLineStrong = [...document.querySelectorAll('#homeNextGoals .home-goal > .home-goal-gain')].every(
        el => getComputedStyle(el).whiteSpace === 'nowrap' && el.getBoundingClientRect().right <= el.parentElement.getBoundingClientRect().right + 1
      );
      return { noOverflow, constNotClipped, goalsSingleLineStrong };
    }, width);
    assert.deepEqual(homeFit, { noOverflow: true, constNotClipped: true, goalsSingleLineStrong: true }, `Home layout at ${width}x${height}`);
  }

  console.log('PASS unlock-board-ui-browser: global lock reset, OP/MaxOP & non-synced leaderboard recalc, Gold->Silver board switching, sidebar/leaderboard UI, and 6 viewports.');
} finally {
  Date.now = realDateNow;
  await browser.close();
  await server.close();
}
