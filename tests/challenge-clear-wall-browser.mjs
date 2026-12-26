// Activity Hub Clear Wall browser regression test:
// - Every row uniformly renders the player's highest achieved tier's site_trophy (never their personal equipped trophy)
// - Every row paints the player's official CHUNITHM board matching the Leaderboard (including hideBoard / anonymous / no-source)
// - Zero text/trophy overlap, zero distortion, zero horizontal overflow across 320px/390px/768px/1440px and Classic/Dark/Clean themes
import assert from 'node:assert/strict';
import path from 'node:path';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { previewServer } from './preview-server.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const SHOT_DIR = process.env.CLEAR_WALL_SHOT_DIR || '';
const settle = page => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));

async function registerPlayer(ctx, baseUrl, username, displayName) {
  const res = await ctx.request.post(baseUrl + '/api/auth/register', {
    headers: { Origin: baseUrl },
    data: { username, password: 'cw-test-password-123', displayName }
  });
  assert.equal(res.status(), 201, `register ${username}: ${await res.text()}`);
  return (await res.json()).user;
}

async function seedSource(db, user, { id, name, op, rating, board = 'rainbow', avatar = 'character-10' }) {
  const now = Date.now();
  const player = {
    name,
    friend_code: '112233445566',
    level: 72,
    reborn_count: 4,
    rating,
    rating_possession: board,
    trophy: { name: '官方称号', color: 'gold' },
    character: { id: 480, name: '明坂 芹菜', level: 100, image: '/theme/character-480' }
  };
  const scores = [{ id: 2652, level_index: 3, score: 1009500, full_combo: 'alljustice' }];
  const record = { player, scores, meta: { version: 24500 }, scoreCount: 1 };
  const summary = { player, cnOp: op, cnOpMax: 200000, cnOpPct: (op / 200000) * 100, cnRating: rating, partial: false, scoreCount: 1 };
  await db.prepare(
    `INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,summary_meta,synced_at,sample_eligible,source_tag)
     VALUES(?,?,'lxns','oauth',?,'',?,?,?,?,1,'cn_arcade')`
  ).bind(id, user.id, user.username, JSON.stringify(record), JSON.stringify({ board: 'silver', avatar }), JSON.stringify(summary), now).run();
  await db.prepare('UPDATE users SET active_source_id=? WHERE id=?').bind(id, user.id).run();
}

const browser = await chromium.launch({ channel: 'chrome', headless: true })
  .catch(() => chromium.launch({ channel: 'msedge', headless: true }))
  .catch(() => chromium.launch({ headless: true }));

const server = await previewServer();
const errors = [];

try {
  if (SHOT_DIR) await mkdir(SHOT_DIR, { recursive: true });
  const db = server.DB;
  const now = Date.now();
  const day = 86400000;

  const c1 = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const c2 = await browser.newContext();
  const c3 = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const c4 = await browser.newContext();
  const c5 = await browser.newContext();
  const c6 = await browser.newContext();

  const p1 = await registerPlayer(c1, server.url, 'cw_hoi', 'HOIqwq');
  const p2 = await registerPlayer(c2, server.url, 'cw_koroyo', 'Koroyo');
  const p3 = await registerPlayer(c3, server.url, 'cw_aoi', 'AOI☆R7KU');
  const p4 = await registerPlayer(c4, server.url, 'cw_luon', 'LuoN');
  const p5 = await registerPlayer(c5, server.url, 'cw_mihane', '八月朔日 みはねの聖夜記録');
  const p6 = await registerPlayer(c6, server.url, 'cw_plain', '无底板新玩家');

  await seedSource(db, p1, { id: 'cw-src-1', name: 'ＨＯＩｑｗｑ', op: 200000, rating: 17.35, board: 'kiwami', avatar: 'character-10' });
  await seedSource(db, p2, { id: 'cw-src-2', name: 'Ｋｏｒｏｙｏ', op: 199000, rating: 17.12, board: 'rainbow', avatar: 'character-20' });
  await seedSource(db, p3, { id: 'cw-src-3', name: 'AOI☆R7KU', op: 198200, rating: 16.88, board: 'gold', avatar: 'character-30' });
  await seedSource(db, p4, { id: 'cw-src-4', name: 'LuoN', op: 197400, rating: 16.45, board: 'silver', avatar: 'character-40' });
  await seedSource(db, p5, { id: 'cw-src-5', name: '八月朔日 みはねの聖夜記録', op: 198800, rating: 16.95, board: 'platina', avatar: 'character-50' });
  // p6 intentionally has no source -> board-none

  // Ensure schemas & preset xmas collectibles exist
  await c1.request.get(server.url + '/api/collectibles/me');
  await c1.request.get(server.url + '/api/challenges');

  // Equip a DIFFERENT personal trophy on p3 (AOI☆R7KU) to verify Clear Wall ignores personal trophy and displays Tier 5 reward trophy instead
  await db.batch([
    db.prepare(`INSERT OR IGNORE INTO dev_collectible_items(id,type,name,description,plate_tone,fx_preset,rarity,source_tag,status,created_at,updated_at)
      VALUES('cw-personal-only','site_trophy','不应该显示的个人称号','个人装备','rainbow','holo-prism','legendary','shop','active',?,?)`).bind(now, now),
    db.prepare(`INSERT OR IGNORE INTO dev_user_collectibles(user_id,item_id,grant_key,reason,acquired_at) VALUES(?,'cw-personal-only','cw-gk-p3','test',?)`).bind(p3.id, now),
    db.prepare(`INSERT OR REPLACE INTO dev_user_equipment(user_id,slot,item_id,fx_enabled) VALUES(?,'site_trophy','cw-personal-only',1)`).bind(p3.id)
  ]);

  const songsJson = JSON.stringify([
    { id: 2652, difficulty: 3, title: 'Sample Christmas Song', level: '15', constant: 15.2 }
  ]);
  const xmasTiers = JSON.stringify([
    { id: 't4', name: '4 档', minTotalScore: 3020000, minPerSongScore: null, minLamp: '', reward: '4 档称号', currencyAmount: 20, collectibleIds: ['xmas-aurora-sleigh-4'] },
    { id: 't5', name: '5 档', minTotalScore: 3024000, minPerSongScore: null, minLamp: '', reward: '5 档称号', currencyAmount: 40, collectibleIds: ['xmas-crimson-holly-5'] },
    { id: 't6', name: '6 档', minTotalScore: 3028000, minPerSongScore: null, minLamp: '', reward: '6 档称号', currencyAmount: 80, collectibleIds: ['xmas-rosegold-bell-6'] }
  ]);
  const plainTiers = JSON.stringify([
    { id: 'p1', name: '白银达成', minTotalScore: 3000000, minPerSongScore: null, minLamp: '', reward: '+20 企鹅币', currencyAmount: 20, collectibleIds: [] }
  ]);

  await db.batch([
    db.prepare(`INSERT INTO dev_challenges(id,title,description,songs_json,tiers_json,status,starts_at,ends_at,sort_order,created_at,updated_at)
      VALUES('ch-xmas-wall','圣夜特别课题 · 三曲连打','验证通关墙统一显示最高达成档位称号与玩家底板',?,?,'active',?,?,1,?,?)`).bind(songsJson, xmasTiers, now - day, now + 7 * day, now, now),
    db.prepare(`INSERT INTO dev_challenges(id,title,description,songs_json,tiers_json,status,starts_at,ends_at,sort_order,created_at,updated_at)
      VALUES('ch-plain-wall','无称号课题 · 仅档位回退','验证无站内称号奖励时优雅回退为档位胶囊',?,?,'active',?,?,2,?,?)`).bind(songsJson, plainTiers, now - day, now + 7 * day, now, now)
  ]);

  const completions = [
    ['cwc-1', p1.id, 't6', '6 档', 3029737, 6, now - 3600000 * 6],
    ['cwc-2', p2.id, 't6', '6 档', 3028929, 6, now - 3600000 * 5],
    ['cwc-3', p3.id, 't5', '5 档', 3027877, 5, now - 3600000 * 4],
    ['cwc-4', p4.id, 't5', '5 档', 3024645, 5, now - 3600000 * 3],
    ['cwc-5', p5.id, 't4', '4 档', 3024609, 4, now - 3600000 * 2],
    ['cwc-6', p6.id, 't4', '4 档', 3021000, 4, now - 3600000 * 1]
  ];
  for (const [id, userId, tierId, tierName, score, count, ts] of completions) {
    await db.prepare(`INSERT INTO dev_challenge_completions(id,challenge_id,user_id,tier_id,tier_name,reward,verified_by,total_score,best_score,first_clear_at,best_updated_at,cleared_tier_count,achieved_at,updated_at)
      VALUES(?,'ch-xmas-wall',?,?,?,'奖','sync',?,?,?,?,?,?,?)`).bind(id, userId, tierId, tierName, score, score, ts, ts, count, ts, ts).run();
  }
  await db.prepare(`INSERT INTO dev_challenge_completions(id,challenge_id,user_id,tier_id,tier_name,reward,verified_by,total_score,best_score,first_clear_at,best_updated_at,cleared_tier_count,achieved_at,updated_at)
    VALUES('cwc-plain-1','ch-plain-wall',?,'p1','白银达成','+20 企鹅币','sync',3015000,3015000,?,?,1,?,?)`).bind(p1.id, now, now, now, now).run();

  // Visit as p3 (AOI☆R7KU) so we also verify .is-me highlight and personal-trophy override
  const page = await c3.newPage();
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(server.url, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => typeof current !== 'undefined' && !queryBusy);

  await page.locator('#activityTabBtn').click();
  await page.locator('#activityPage:not([hidden]) .ah-wall-row').first().waitFor({ timeout: 15000 });
  // Expand all 6 rows so board-none (p6) is also visible and checked
  await page.locator('#activityPage [data-ah-wall-toggle]').click();
  await page.waitForFunction(() => document.querySelectorAll('#activityPage .ah-wall-row').length === 6);
  await page.waitForFunction(() => document.querySelectorAll('#activityPage .ah-wall-row canvas.dc-st-xmas-canvas[data-xmas-painted="1"]').length === 6, { timeout: 10000 });
  await settle(page);

  const wallApi = await c3.request.get(server.url + '/api/challenges/ch-xmas-wall/clear-wall');
  assert.equal(wallApi.status(), 200);
  const apiEntries = (await wallApi.json()).entries || [];
  assert.equal(apiEntries.length, 6);

  // Verify every row's board class matches API board & every row's trophy matches highest achieved tier trophy (NOT personal trophy!)
  const domRows = await page.locator('#activityPage .ah-wall-row').evaluateAll(els =>
    els.map(el => {
      const cv = el.querySelector('canvas.dc-st-xmas-canvas');
      return {
        rank: el.querySelector('.ah-wall-rank')?.textContent?.trim(),
        name: el.querySelector('.ah-wall-name > b')?.textContent?.trim(),
        isMe: el.classList.contains('is-me'),
        board: [...el.classList].find(c => c.startsWith('board-')) || '',
        tierChip: el.querySelector('.ah-wall-tier-chip')?.textContent?.trim() || '',
        score: el.querySelector('.ah-wall-score-val')?.textContent?.trim() || '',
        trophyText: cv?.dataset?.xmasText || '',
        trophyStyle: cv?.dataset?.xmasStyle || '',
        trophyTier: cv?.dataset?.xmasTier || '',
        painted: cv?.dataset?.xmasPainted === '1'
      };
    })
  );

  assert.deepEqual(domRows.map(r => r.rank), ['#1', '#2', '#3', '#4', '#5', '#6']);
  assert.deepEqual(domRows.map(r => r.name), ['ＨＯＩｑｗｑ', 'Ｋｏｒｏｙｏ', 'AOI☆R7KU', 'LuoN', '八月朔日 みはねの聖夜記録', '无底板新玩家'], 'Clear Wall displays synced in-game player names matching other leaderboards, falling back to account display_name only when unbound');
  assert.equal(domRows[2].isMe, true, 'Row #3 (AOI☆R7KU) must carry .is-me');
  assert.ok(domRows.every(r => r.painted), 'Every Clear Wall row must paint its highest-tier trophy canvas');
  assert.ok(domRows.every(r => r.trophyText !== '不应该显示的个人称号'), 'Clear Wall must NEVER render personal equipped trophy instead of tier trophy');
  assert.equal(domRows[0].trophyStyle, 'rosegold-bell');
  assert.equal(domRows[0].trophyTier, '6');
  assert.equal(domRows[1].trophyStyle, 'rosegold-bell');
  assert.equal(domRows[1].trophyTier, '6');
  assert.equal(domRows[2].trophyStyle, 'crimson-holly');
  assert.equal(domRows[2].trophyTier, '5');
  assert.equal(domRows[3].trophyStyle, 'crimson-holly');
  assert.equal(domRows[3].trophyTier, '5');
  assert.equal(domRows[4].trophyStyle, 'aurora-sleigh');
  assert.equal(domRows[4].trophyTier, '4');
  assert.equal(domRows[5].trophyStyle, 'aurora-sleigh');
  assert.equal(domRows[5].trophyTier, '4');

  for (let i = 0; i < apiEntries.length; i++) {
    assert.equal(domRows[i].board, 'board-' + apiEntries[i].board, `Row #${i + 1} board class must match API`);
  }
  assert.equal(domRows[5].board, 'board-none', 'Unbound player row uses board-none');
  assert.ok(domRows.slice(0, 5).some(r => r.board !== 'board-none'), 'Bound players display their official boards');

  // Check layout geometry, zero overlap, zero distortion, and zero horizontal overflow across viewports & themes
  const inspectLayout = async (label, vw, vh) => {
    await page.setViewportSize({ width: vw, height: vh });
    await settle(page);
    const metrics = await page.evaluate(() => {
      const overflowX = Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth);
      const rows = [...document.querySelectorAll('#activityPage .ah-wall-row')].map((row, idx) => {
        const rr = row.getBoundingClientRect();
        const name = row.querySelector('.ah-wall-name')?.getBoundingClientRect();
        const score = row.querySelector('.ah-wall-score-val')?.getBoundingClientRect();
        const trophy = row.querySelector('.ah-wall-trophy .dc-site-trophy')?.getBoundingClientRect();
        const time = row.querySelector('.ah-wall-time')?.getBoundingClientRect();
        const cv = row.querySelector('canvas.dc-st-xmas-canvas');
        const cssRatio = trophy && trophy.height > 0 ? trophy.width / trophy.height : 0;
        const bufRatio = cv && cv.height > 0 ? cv.width / cv.height : 0;
        return {
          idx: idx + 1,
          nameScoreOverlap: Boolean(name && score && name.right > score.left + 1),
          trophyTimeOverlap: Boolean(trophy && time && trophy.right > time.left + 1),
          trophyOutsideRow: Boolean(trophy && (trophy.left < rr.left - 1 || trophy.right > rr.right + 1 || trophy.bottom > rr.bottom + 1)),
          timeOutsideRow: Boolean(time && (time.right > rr.right + 1 || time.bottom > rr.bottom + 1)),
          trophyW: trophy ? trophy.width : 0,
          trophyH: trophy ? trophy.height : 0,
          ratioDiff: Math.abs(cssRatio - bufRatio)
        };
      });
      return { overflowX, rows };
    });
    assert.equal(metrics.overflowX, 0, `[${label}] zero horizontal overflow`);
    for (const r of metrics.rows) {
      assert.equal(r.nameScoreOverlap, false, `[${label}] row #${r.idx} name must not overlap score`);
      assert.equal(r.trophyTimeOverlap, false, `[${label}] row #${r.idx} trophy must not overlap time`);
      assert.equal(r.trophyOutsideRow, false, `[${label}] row #${r.idx} trophy must stay inside row`);
      assert.equal(r.timeOutsideRow, false, `[${label}] row #${r.idx} time must stay inside row`);
      assert.ok(r.trophyW >= 80 && r.trophyH >= 12, `[${label}] row #${r.idx} trophy visible (${r.trophyW.toFixed(1)}x${r.trophyH.toFixed(1)})`);
      assert.ok(r.ratioDiff <= 0.18, `[${label}] row #${r.idx} trophy aspect ratio preserved (diff=${r.ratioDiff.toFixed(3)})`);
    }
  };

  for (const [lbl, w, h] of [['xvx-1440', 1440, 900], ['xvx-768', 768, 1024], ['xvx-390', 390, 844], ['xvx-320', 320, 568]]) {
    await inspectLayout(lbl, w, h);
    if (SHOT_DIR && (lbl === 'xvx-1440' || lbl === 'xvx-390' || lbl === 'xvx-320')) {
      const wallEl = page.locator('#activityPage .ah-wall');
      await wallEl.scrollIntoViewIfNeeded();
      await settle(page);
      await wallEl.screenshot({ path: path.join(SHOT_DIR, `clear-wall-${lbl}.png`) });
    }
  }

  // Dark classic theme (paradiselost)
  await page.evaluate(() => {
    if (typeof setArtTheme === 'function') setArtTheme('paradiselost');
    else document.body.dataset.artTheme = 'paradiselost';
  });
  await inspectLayout('paradiselost-390', 390, 844);
  if (SHOT_DIR) {
    const wallEl = page.locator('#activityPage .ah-wall');
    await wallEl.scrollIntoViewIfNeeded();
    await settle(page);
    await wallEl.screenshot({ path: path.join(SHOT_DIR, 'clear-wall-paradiselost-390.png') });
  }

  // Clean UI (Light & Dark)
  await page.evaluate(async () => {
    window.DeepChuniCleanUI174?.setStyle('clean');
    if (typeof ensureCss198 === 'function') await ensureCss198('clean', 'cleanUiCss198');
  });
  for (const scheme of ['light', 'dark']) {
    await page.evaluate(s => window.DeepChuniCleanUI174?.setScheme(s), scheme);
    await inspectLayout(`clean-${scheme}-390`, 390, 844);
    if (SHOT_DIR) {
      const wallEl = page.locator('#activityPage .ah-wall');
      await wallEl.scrollIntoViewIfNeeded();
      await settle(page);
      await wallEl.screenshot({ path: path.join(SHOT_DIR, `clear-wall-clean-${scheme}-390.png`) });
    }
  }

  // Switch to the challenge with NO site_trophy tier rewards -> verifies clean tier-pill fallback
  await page.evaluate(() => window.DeepChuniCleanUI174?.setStyle('classic'));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('#activityPage .ah-course-tab[data-ah-course="ch-plain-wall"]').click();
  await page.locator('#activityPage .ah-wall-row .ah-wall-tier-pill').first().waitFor({ timeout: 10000 });
  const fallbackPillText = await page.locator('#activityPage .ah-wall-row .ah-wall-tier-pill').first().innerText();
  assert.equal(fallbackPillText.trim(), '白银达成', 'Challenge without site_trophy tier reward must fall back to tier pill');
  assert.equal(await page.locator('#activityPage .ah-wall-row .ah-wall-trophy').count(), 0);

  assert.deepEqual(errors, [], 'Zero page errors expected: ' + errors.join('; '));
  console.log('PASS challenge-clear-wall-browser: Clear Wall uniformly renders highest achieved tier trophies & player boards with zero overlap across all viewports & themes');

  await c1.close();
  await c2.close();
  await c3.close();
  await c4.close();
  await c5.close();
  await c6.close();
} finally {
  await browser.close();
  await server.close();
}
