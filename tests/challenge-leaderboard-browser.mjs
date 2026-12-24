import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { previewServer } from './preview-server.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');

const settle = page => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));

async function checkChallengeProfiles(page, persona) {
  for (const [width, height] of [[320,568],[375,812],[812,375],[768,1024],[1024,768],[1440,900]]) {
    await page.setViewportSize({width, height});
    await settle(page);
    const rows = page.locator('#leaderboardPage .lb-challenge-row');
    const label = persona + ' ' + width + 'x' + height;
    assert.equal(await rows.locator('[data-lb-source], .lb-prov-pill107').count(), 0, label);
    assert.equal(await rows.locator('.lb-ch-tier-pill + .lb-lv-tag107[aria-label="玩家等级 568"]').count(), 3, label);
    assert.equal(await rows.locator('.lb-trophy-tag107').count(), 1, label);
    assert.match(await rows.nth(3).locator('.lb-trophy-tag107').innerText(), /官方称号/, label);
    assert.equal(await rows.nth(2).locator('.lb-lv-tag107, .lb-player-sub-row107').count(), 0, label);
    const fits = await rows.evaluateAll(els => els.every(row => {
      const info = row.querySelector('.lb-player-info107').getBoundingClientRect();
      return [...row.querySelectorAll('.lb-ch-tier-pill, .lb-lv-tag107, .lb-trophy-tag107')].every(el => {
        const box = el.getBoundingClientRect();
        return box.width > 0 && box.left >= info.left - 1 && box.right <= info.right + 1;
      });
    }));
    assert.ok(fits, label + ' player details must stay inside the player column');
  }
}

async function registerPlayer(ctx, baseUrl, username, displayName) {
  const res = await ctx.request.post(baseUrl + '/api/auth/register', {
    headers: { Origin: baseUrl },
    data: { username, password: 'ch-lb-test-password-123', displayName }
  });
  assert.equal(res.status(), 201, `register ${username}: ${await res.text()}`);
  const body = await res.json();
  return body.user;
}

async function seedSource(db, user, { id, name, op, rating, score, board = 'rainbow', trophyName = '官方虹称号 · LEGEND', trophyColor = 'rainbow', charName = '明坂 芹菜', charLevel = 120, avatar = 'character-480' }) {
  const now = Date.now();
  const player = {
    name,
    friend_code: '112233445566',
    level: 68,
    reborn_count: 5,
    rating,
    rating_possession: board,
    trophy: { name: trophyName, color: trophyColor },
    character: { id: 480, name: charName, level: charLevel, image: '/theme/character-480' }
  };
  const scores = [{ id: 2652, level_index: 3, score, full_combo: 'alljustice' }];
  const record = { player, scores, meta: { version: 24500 }, scoreCount: 1 };
  const summary = { player, cnOp: op, cnOpMax: 120000, cnRating: rating, partial: false, scoreCount: 1 };
  await db.prepare(
    `INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,summary_meta,synced_at)
     VALUES(?,?,'lxns','oauth',?,'',?,?,?,?)`
  ).bind(id, user.id, user.username, JSON.stringify(record), JSON.stringify({ board, avatar }), JSON.stringify(summary), now).run();
  await db.prepare('UPDATE users SET active_source_id=? WHERE id=?').bind(id, user.id).run();
  await db.prepare(
    `INSERT INTO leaderboard_charts107(source_id,song_id,difficulty,score,lamp) VALUES(?,2652,3,?,'alljustice')`
  ).bind(id, score).run();
  await db.prepare('INSERT INTO leaderboard_indexed107(source_id,synced_at) VALUES(?,?)').bind(id, now).run();
}

async function verifyCanvasPainted(page, selector) {
  return page.evaluate(sel => {
    const els = [...document.querySelectorAll(sel)];
    return els.map(c => {
      const rect = c.getBoundingClientRect();
      const ctx = c.getContext('2d');
      let nonTransparent = 0;
      if (ctx && c.width > 0 && c.height > 0) {
        const stepX = Math.max(1, Math.floor(c.width / 40));
        const stepY = Math.max(1, Math.floor(c.height / 12));
        const img = ctx.getImageData(0, 0, c.width, c.height).data;
        for (let y = 0; y < c.height; y += stepY) {
          for (let x = 0; x < c.width; x += stepX) {
            if (img[(y * c.width + x) * 4 + 3] > 20) nonTransparent++;
          }
        }
      }
      return {
        painted: c.dataset.xmasPainted || c.dataset.prismPainted || '0',
        width: c.width,
        height: c.height,
        cssW: Math.round(rect.width),
        cssH: Math.round(rect.height),
        rawW: rect.width,
        rawH: rect.height,
        nonTransparent
      };
    });
  }, selector);
}

async function measureTrophyGeometry(page) {
  return page.evaluate(() => {
    const rows = [...document.querySelectorAll('#leaderboardPage .lb-row107')];
    return rows.map(row => {
      const rr = row.getBoundingClientRect();
      const official = row.querySelector('.lb-trophy-tag107');
      const xmas = row.querySelector('canvas.dc-st-xmas-canvas');
      const prism = row.querySelector('canvas.dc-st-prism-canvas');
      const subRow = row.querySelector('.lb-player-sub-row107');
      const box = el => {
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return {
          x: r.left,
          w: r.width,
          h: r.height,
          bufW: el.width || 0,
          bufH: el.height || 0
        };
      };
      return {
        name: row.querySelector('.lb-player-name-row107 b')?.textContent?.trim() || '',
        hasBadge: Boolean(row.querySelector('.dc-profile-badge')),
        rowH: rr.height,
        subRow: box(subRow),
        official: box(official),
        xmas: box(xmas),
        prism: box(prism)
      };
    });
  });
}

function assertUnifiedTrophyBox(box, refW, refH, subRow, label, isCanvas = false) {
  assert.ok(box, `${label}: missing element`);
  assert.ok(Math.abs(box.w - refW) <= 2, `${label} width ${box.w.toFixed(2)} vs official ${refW.toFixed(2)}`);
  assert.ok(Math.abs(box.h - refH) <= 2, `${label} height ${box.h.toFixed(2)} vs official ${refH.toFixed(2)}`);
  if (subRow) {
    assert.ok(box.x >= subRow.x - 1 && box.x + box.w <= subRow.x + subRow.w + 1, `${label} must fit inside subRow without clipping`);
    assert.ok(box.h <= subRow.h + 1, `${label} height must not clip subRow`);
  }
  if (isCanvas) {
    const cssRatio = box.w / box.h;
    const bufRatio = box.bufW / box.bufH;
    assert.ok(Math.abs(cssRatio - bufRatio) <= 0.12, `${label} canvas buffer ratio ${bufRatio.toFixed(3)} must match rendered CSS ratio ${cssRatio.toFixed(3)} (zero stretching)`);
    assert.ok(box.bufW >= box.w * 2 && box.bufH >= box.h * 2, `${label} canvas must render crisp >=2x DPR (${box.bufW}x${box.bufH} for ${box.w.toFixed(1)}x${box.h.toFixed(1)})`);
  }
}

const browser = await chromium.launch({ channel: 'chrome', headless: true })
  .catch(() => chromium.launch({ channel: 'msedge', headless: true }))
  .catch(() => chromium.launch({ headless: true }));

const errors = [];

// ---------------------------------------------------------------------------
// Case 1: 0 open challenges -> NO 【当期课题】 tab, default OP
// ---------------------------------------------------------------------------
{
  const server = await previewServer();
  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push('case1: ' + e.message));

    await page.goto(server.url);
    await page.waitForFunction(() => typeof current !== 'undefined' && !queryBusy);
    const chResp = page.waitForResponse(r => r.url().includes('/api/challenges') && r.request().method() === 'GET');
    await page.locator('[data-tab="leaderboard"]').click();
    await chResp;
    await page.locator('#leaderboardPage .lb-list-head107').waitFor();
    await settle(page);

    const tabs = await page.locator('#leaderboardPage .lb-tabs107 > button').evaluateAll(els =>
      els.map(el => ({ type: el.dataset.lbType, text: el.textContent.trim(), selected: el.getAttribute('aria-selected') }))
    );
    assert.deepEqual(tabs.map(t => t.type), ['op', 'rating', 'song', 'character'], '0 open challenges must NOT render challenge tab');
    assert.equal(tabs[0].selected, 'true', 'OP must remain default selected tab');
    assert.equal(await page.locator('#leaderboardPage .lb-challenge-submenu').count(), 0);
    await ctx.close();
  } finally {
    await server.close();
  }
}

// ---------------------------------------------------------------------------
// Case 1b: ACTIVITY_ECONOMY=0 -> NO 【当期课题】 tab even if DB has active rows
// ---------------------------------------------------------------------------
{
  const server = await previewServer({ overrides: { ACTIVITY_ECONOMY: '0' } });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push('case1b: ' + e.message));

    await page.goto(server.url);
    await page.waitForFunction(() => typeof session79 !== 'undefined' && session79 !== null && !queryBusy);
    await page.locator('[data-tab="leaderboard"]').click();
    await page.locator('#leaderboardPage .lb-list-head107').waitFor();
    await settle(page);
    const tabTypes = await page.locator('#leaderboardPage .lb-tabs107 > button').evaluateAll(els => els.map(el => el.dataset.lbType));
    assert.deepEqual(tabTypes, ['op', 'rating', 'song', 'character'], 'ACTIVITY_ECONOMY=0 must hide challenge tab');
    await ctx.close();
  } finally {
    await server.close();
  }
}

// ---------------------------------------------------------------------------
// Case 2 & 3: >=2 open challenges + filtering + switching + privacy + fallback
//             + site trophies (Prism & Xmas Canvas) on challenge & regular boards
// ---------------------------------------------------------------------------
{
  const server = await previewServer();
  try {
    const db = server.DB;
    const now = Date.now();
    const day = 86400000;

    // Seed 5 players
    const c1 = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
    const c2 = await browser.newContext();
    const c3 = await browser.newContext();
    const c4 = await browser.newContext();
    const c5 = await browser.newContext();

    const p1 = await registerPlayer(c1, server.url, 'ch_lb_xmas', '雪夜凛');
    const p2 = await registerPlayer(c2, server.url, 'ch_lb_prism', '星穹月');
    const p3 = await registerPlayer(c3, server.url, 'ch_lb_official', '街机老手');
    const p4 = await registerPlayer(c4, server.url, 'ch_lb_anon', '隐身玩家');
    const p5 = await registerPlayer(c5, server.url, 'ch_lb_off', '不参榜玩家');

    await seedSource(db, p1, { id: 'src-p1', name: '雪夜凛', op: 118800, rating: 17.32, score: 1009950, board: 'kiwami', charLevel: 200, avatar: 'character-10' });
    await seedSource(db, p2, { id: 'src-p2', name: '星穹月', op: 117500, rating: 17.15, score: 1009500, board: 'rainbow', charLevel: 155, avatar: 'character-20' });
    await seedSource(db, p3, { id: 'src-p3', name: '街机老手', op: 116200, rating: 16.95, score: 1008900, board: 'gold', trophyName: '全正义【ULT】· 官方称号', trophyColor: 'gold', charLevel: 110, avatar: 'character-30' });
    await seedSource(db, p4, { id: 'src-p4', name: '隐身玩家', op: 115000, rating: 16.8, score: 1008100, board: 'silver', charLevel: 80, avatar: 'character-40' });
    await seedSource(db, p5, { id: 'src-p5', name: '不参榜玩家', op: 119500, rating: 17.4, score: 1010000, board: 'kiwami', charLevel: 250, avatar: 'character-50' });

    // Privacy settings: p4 anonymous, p5 off
    await c4.request.patch(server.url + '/api/leaderboard/preferences', {
      headers: { Origin: server.url },
      data: { mode: 'anonymous' }
    });
    await c5.request.patch(server.url + '/api/leaderboard/preferences', {
      headers: { Origin: server.url },
      data: { mode: 'off' }
    });

    // Ensure collectibles + challenges tables exist
    await c1.request.get(server.url + '/api/collectibles/me');
    await c1.request.get(server.url + '/api/challenges');

    // Seed site trophies (Xmas Canvas + Prism) & profile badge
    await db.batch([
      db.prepare(
        `INSERT OR IGNORE INTO dev_collectible_items(id,type,name,description,plate_tone,fx_preset,rarity,source_tag,status,created_at,updated_at)
         VALUES('xmas-rosegold-bell-6','site_trophy','伯利恒星·圣颂终章','圣诞课题 6 档','rainbow','holo-prism','legendary','challenge_exclusive','active',?,?)`
      ).bind(now, now),
      db.prepare(
        `INSERT OR IGNORE INTO dev_collectible_items(id,type,name,description,plate_tone,fx_preset,rarity,source_tag,status,created_at,updated_at)
         VALUES('prism-first50','site_trophy','最初的合奏','创站纪念','rainbow','holo-prism','legendary','achievement','active',?,?)`
      ).bind(now, now),
      db.prepare(
        `INSERT OR IGNORE INTO dev_collectible_items(id,type,name,description,plate_tone,fx_preset,rarity,source_tag,status,created_at,updated_at)
         VALUES('badge-star-01','profile_badge','圣夜星辉','徽章','gold','foil-sweep','epic','challenge_exclusive','active',?,?)`
      ).bind(now, now),
      db.prepare(`INSERT OR IGNORE INTO dev_user_collectibles(user_id,item_id,grant_key,reason,acquired_at) VALUES(?,'xmas-rosegold-bell-6','uc-1','test',?)`).bind(p1.id, now),
      db.prepare(`INSERT OR IGNORE INTO dev_user_collectibles(user_id,item_id,grant_key,reason,acquired_at) VALUES(?,'badge-star-01','uc-2','test',?)`).bind(p1.id, now),
      db.prepare(`INSERT OR IGNORE INTO dev_user_collectibles(user_id,item_id,grant_key,reason,acquired_at) VALUES(?,'prism-first50','uc-3','test',?)`).bind(p2.id, now),
      db.prepare(`INSERT OR IGNORE INTO dev_user_collectibles(user_id,item_id,grant_key,reason,acquired_at) VALUES(?,'xmas-rosegold-bell-6','uc-4','test',?)`).bind(p4.id, now),
      db.prepare(`INSERT OR REPLACE INTO dev_user_equipment(user_id,slot,item_id,fx_enabled) VALUES(?,'site_trophy','xmas-rosegold-bell-6',1)`).bind(p1.id),
      db.prepare(`INSERT OR REPLACE INTO dev_user_equipment(user_id,slot,item_id,fx_enabled) VALUES(?,'profile_badge','badge-star-01',1)`).bind(p1.id),
      db.prepare(`INSERT OR REPLACE INTO dev_user_equipment(user_id,slot,item_id,fx_enabled) VALUES(?,'site_trophy','prism-first50',1)`).bind(p2.id),
      db.prepare(`INSERT OR REPLACE INTO dev_user_equipment(user_id,slot,item_id,fx_enabled) VALUES(?,'site_trophy','xmas-rosegold-bell-6',1)`).bind(p4.id)
    ]);

    const songsJson = JSON.stringify([{ id: 2652, difficulty: 3, title: 'Sample Song', level: '15', constant: 15.2 }]);
    const tiersJson = JSON.stringify([
      { id: 't1', name: '白银达成', minTotalScore: 3000000, minPerSongScore: null, minLamp: '', reward: '+30 企鹅币', currencyAmount: 30, collectibleIds: [] },
      { id: 't2', name: '全 AJ 终章', minTotalScore: 3027000, minPerSongScore: null, minLamp: 'alljustice', reward: '+100 企鹅币', currencyAmount: 100, collectibleIds: [] }
    ]);

    // Seed 3 OPEN challenges + 1 PAUSED + 1 NOT STARTED + 1 EXPIRED + 1 ARCHIVED
    await db.batch([
      db.prepare(`INSERT INTO dev_challenges(id,title,description,songs_json,tiers_json,status,starts_at,ends_at,sort_order,created_at,updated_at)
        VALUES('ch-open-1','冬至圣夜·三曲连打','开放课题 1',?,?,'active',?,?,1,?,?)`).bind(songsJson, tiersJson, now - day, now + 7 * day, now, now),
      db.prepare(`INSERT INTO dev_challenges(id,title,description,songs_json,tiers_json,status,starts_at,ends_at,sort_order,created_at,updated_at)
        VALUES('ch-open-2','极光速推·高难冲刺','开放课题 2',?,?,'active',?,?,2,?,?)`).bind(songsJson, tiersJson, now - day, now + 5 * day, now, now),
      db.prepare(`INSERT INTO dev_challenges(id,title,description,songs_json,tiers_json,status,starts_at,ends_at,sort_order,created_at,updated_at)
        VALUES('ch-open-empty','新手暖手课题','暂无通关',?,?,'active',NULL,NULL,3,?,?)`).bind(songsJson, tiersJson, now, now),
      db.prepare(`INSERT INTO dev_challenges(id,title,description,songs_json,tiers_json,status,starts_at,ends_at,sort_order,created_at,updated_at)
        VALUES('ch-paused','已暂停课题','不应显示',?,?,'paused',?,?,0,?,?)`).bind(songsJson, tiersJson, now - day, now + day, now, now),
      db.prepare(`INSERT INTO dev_challenges(id,title,description,songs_json,tiers_json,status,starts_at,ends_at,sort_order,created_at,updated_at)
        VALUES('ch-future','未开始课题','不应显示',?,?,'active',?,?,0,?,?)`).bind(songsJson, tiersJson, now + 2 * day, now + 9 * day, now, now),
      db.prepare(`INSERT INTO dev_challenges(id,title,description,songs_json,tiers_json,status,starts_at,ends_at,sort_order,created_at,updated_at)
        VALUES('ch-expired','已截止课题','不应显示',?,?,'active',?,?,0,?,?)`).bind(songsJson, tiersJson, now - 10 * day, now - day, now, now),
      db.prepare(`INSERT INTO dev_challenges(id,title,description,songs_json,tiers_json,status,starts_at,ends_at,sort_order,created_at,updated_at)
        VALUES('ch-archived','已归档课题','不应显示',?,?,'archived',NULL,NULL,0,?,?)`).bind(songsJson, tiersJson, now, now)
    ]);

    // Seed completions on ch-open-1 (p1 score, p2 score, p3 manual no score, p4 anon, p5 off) & ch-open-2 (p2 only)
    await db.batch([
      db.prepare(`INSERT INTO dev_challenge_completions(id,challenge_id,user_id,tier_id,tier_name,reward,verified_by,total_score,best_score,first_clear_at,best_updated_at,cleared_tier_count,achieved_at,updated_at)
        VALUES('cc-1','ch-open-1',?,'t2','全 AJ 终章','+100','sync',3029400,3029400,?,?,2,?,?)`).bind(p1.id, now - 3600000, now - 3600000, now - 3600000, now - 3600000),
      db.prepare(`INSERT INTO dev_challenge_completions(id,challenge_id,user_id,tier_id,tier_name,reward,verified_by,total_score,best_score,first_clear_at,best_updated_at,cleared_tier_count,achieved_at,updated_at)
        VALUES('cc-2','ch-open-1',?,'t1','白银达成','+30','sync',3018200,3018200,?,?,1,?,?)`).bind(p2.id, now - 1800000, now - 1800000, now - 1800000, now - 1800000),
      db.prepare(`INSERT INTO dev_challenge_completions(id,challenge_id,user_id,tier_id,tier_name,reward,verified_by,total_score,best_score,first_clear_at,best_updated_at,cleared_tier_count,achieved_at,updated_at)
        VALUES('cc-3','ch-open-1',?,'t1','白银达成','+30','manual',NULL,NULL,?,NULL,1,?,?)`).bind(p3.id, now - 900000, now - 900000, now - 900000),
      db.prepare(`INSERT INTO dev_challenge_completions(id,challenge_id,user_id,tier_id,tier_name,reward,verified_by,total_score,best_score,first_clear_at,best_updated_at,cleared_tier_count,achieved_at,updated_at)
        VALUES('cc-4','ch-open-1',?,'t1','白银达成','+30','sync',3011000,3011000,?,?,1,?,?)`).bind(p4.id, now - 600000, now - 600000, now - 600000, now - 600000),
      db.prepare(`INSERT INTO dev_challenge_completions(id,challenge_id,user_id,tier_id,tier_name,reward,verified_by,total_score,best_score,first_clear_at,best_updated_at,cleared_tier_count,achieved_at,updated_at)
        VALUES('cc-5','ch-open-1',?,'t2','全 AJ 终章','+100','sync',3030000,3030000,?,?,2,?,?)`).bind(p5.id, now - 7200000, now - 7200000, now - 7200000, now - 7200000),
      db.prepare(`INSERT INTO dev_challenge_completions(id,challenge_id,user_id,tier_id,tier_name,reward,verified_by,total_score,best_score,first_clear_at,best_updated_at,cleared_tier_count,achieved_at,updated_at)
        VALUES('cc-6','ch-open-2',?,'t2','全 AJ 终章','+100','sync',3028800,3028800,?,?,2,?,?)`).bind(p2.id, now - 500000, now - 500000, now - 500000, now - 500000)
    ]);

    // Cold visit as guest (activity-hub chunk NOT preloaded) -> directly enter leaderboard
    const guestCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
    const page = await guestCtx.newPage();
    page.on('pageerror', e => errors.push('case2: ' + e.message));

    await page.goto(server.url);
    await page.waitForFunction(() => typeof current !== 'undefined' && !queryBusy);
    await page.locator('[data-tab="leaderboard"]').click();
    await page.locator('#leaderboardPage .lb-tabs107 [data-lb-type="challenge"]').waitFor();

    // Verify 【当期课题】 is the leftmost tab
    const tabs = await page.locator('#leaderboardPage .lb-tabs107 > button').evaluateAll(els =>
      els.map(el => ({ type: el.dataset.lbType, text: el.textContent.trim(), selected: el.getAttribute('aria-selected') }))
    );
    assert.deepEqual(tabs.map(t => t.type), ['challenge', 'op', 'rating', 'song', 'character'], '【当期课题】 must be leftmost tab');
    assert.equal(tabs[0].text, '当期课题');
    assert.equal(tabs[1].selected, 'true', 'OP remains default selected tab initially');

    // Verify regular OP leaderboard loads renderer chunk and paints Xmas + Prism canvases AND preserves official trophy
    await page.waitForFunction(() =>
      document.querySelectorAll('#leaderboardPage canvas.dc-st-xmas-canvas[data-xmas-painted="1"]').length >= 1 &&
      document.querySelectorAll('#leaderboardPage canvas.dc-st-prism-canvas[data-prism-painted="1"]').length >= 1
    );
    await settle(page);
    const opXmas = await verifyCanvasPainted(page, '#leaderboardPage canvas.dc-st-xmas-canvas');
    const opPrism = await verifyCanvasPainted(page, '#leaderboardPage canvas.dc-st-prism-canvas');
    assert.ok(opXmas.length >= 1 && opXmas[0].nonTransparent > 10 && opXmas[0].cssW >= 120 && opXmas[0].cssH >= 16, 'OP board Xmas canvas painted: ' + JSON.stringify(opXmas));
    assert.ok(opPrism.length >= 1 && opPrism[0].nonTransparent > 10 && opPrism[0].cssW >= 140 && opPrism[0].cssH >= 16, 'OP board Prism canvas painted: ' + JSON.stringify(opPrism));
    assert.ok(await page.locator('#leaderboardPage .lb-trophy-tag107', { hasText: '官方称号' }).count() >= 1, 'Official trophy preserved for player without site trophy');

    // Desktop (1440px) regular OP board: Xmas Canvas, Prism Canvas, and colored official trophy share identical W & H (<=2px), crisp DPR, zero stretching, no row inflation
    const desktopOpGeo = await measureTrophyGeometry(page);
    const desktopOffRow = desktopOpGeo.find(r => r.official);
    const desktopXmasRow = desktopOpGeo.find(r => r.xmas);
    const desktopPrismRow = desktopOpGeo.find(r => r.prism);
    assert.ok(desktopOffRow && desktopXmasRow && desktopPrismRow, 'Desktop OP geometry missing rows: ' + JSON.stringify(desktopOpGeo));
    const desktopOffW = desktopOffRow.official.w;
    const desktopOffH = desktopOffRow.official.h;
    const desktopOffRowH = desktopOffRow.rowH;
    assertUnifiedTrophyBox(desktopXmasRow.xmas, desktopOffW, desktopOffH, desktopXmasRow.subRow, 'Desktop OP Xmas', true);
    assertUnifiedTrophyBox(desktopPrismRow.prism, desktopOffW, desktopOffH, desktopPrismRow.subRow, 'Desktop OP Prism', true);
    assert.ok(Math.abs(desktopXmasRow.xmas.w - desktopPrismRow.prism.w) <= 2, 'Desktop OP Xmas vs Prism width');
    assert.ok(desktopXmasRow.rowH <= desktopOffRowH + 2, `Desktop OP Xmas rowH ${desktopXmasRow.rowH} vs official rowH ${desktopOffRowH}`);
    assert.ok(desktopPrismRow.rowH <= desktopOffRowH + 2, `Desktop OP Prism rowH ${desktopPrismRow.rowH} vs official rowH ${desktopOffRowH}`);

    // Verify character leaderboard also shows equipped site trophies at exact unified W & H
    await page.locator('#leaderboardPage [data-lb-type="character"]').click();
    await page.waitForFunction(() =>
      document.querySelectorAll('#leaderboardPage .lb-character-row130 canvas.dc-st-xmas-canvas[data-xmas-painted="1"]').length >= 1
    );
    await settle(page);
    const desktopCharGeo = await measureTrophyGeometry(page);
    const desktopCharNormal = desktopCharGeo.find(r => !r.xmas && !r.prism);
    const desktopCharXmas = desktopCharGeo.find(r => r.xmas);
    const desktopCharPrism = desktopCharGeo.find(r => r.prism);
    assert.ok(desktopCharNormal && desktopCharXmas && desktopCharPrism, 'Desktop Character geometry missing rows');
    assertUnifiedTrophyBox(desktopCharXmas.xmas, desktopOffW, desktopOffH, desktopCharXmas.subRow, 'Desktop Character Xmas', true);
    assertUnifiedTrophyBox(desktopCharPrism.prism, desktopOffW, desktopOffH, desktopCharPrism.subRow, 'Desktop Character Prism', true);
    assert.ok(desktopCharXmas.rowH <= desktopCharNormal.rowH + 2, `Desktop Character Xmas rowH ${desktopCharXmas.rowH} vs normal ${desktopCharNormal.rowH}`);
    assert.ok(desktopCharPrism.rowH <= desktopCharNormal.rowH + 2, `Desktop Character Prism rowH ${desktopCharPrism.rowH} vs normal ${desktopCharNormal.rowH}`);

    const opAvatars = await guestCtx.request.get(server.url + '/api/leaderboard?type=op');
    assert.equal(opAvatars.status(), 200);
    const opAvatarByName = Object.fromEntries(((await opAvatars.json()).rows || []).map(row => [row.name, row.avatar]));
    const wallAvatars = await guestCtx.request.get(server.url + '/api/challenges/ch-open-1/clear-wall');
    assert.equal(wallAvatars.status(), 200);
    const wallByName = Object.fromEntries(((await wallAvatars.json()).entries || []).map(row => [row.displayName, row.avatarUrl]));
    assert.equal(wallByName['雪夜凛'], '/theme/character-10?head=1', 'challenge wall API must publish p1 avatar');
    assert.equal(wallByName['星穹月'], '/theme/character-20?head=1', 'challenge wall API must publish p2 avatar');
    assert.equal(wallByName['街机老手'], '/theme/character-30?head=1', 'challenge wall API must publish p3 avatar');
    assert.equal(wallByName['雪夜凛'], opAvatarByName['雪夜凛'], 'challenge wall avatar must match the OP leaderboard');
    assert.equal(wallByName['星穹月'], opAvatarByName['星穹月'], 'challenge wall avatar must match the OP leaderboard');
    assert.equal(wallByName['街机老手'], opAvatarByName['街机老手'], 'challenge wall avatar must match the OP leaderboard');
    assert.doesNotMatch(wallByName['雪夜凛'] || '', /avatar-blue-whale-reference/, 'public challenge rows must not fall back to 大肥鹅');

    // Click 【当期课题】 tab
    await page.locator('#leaderboardPage [data-lb-type="challenge"]').click();
    await page.locator('#leaderboardPage .lb-challenge-submenu').waitFor();
    await page.locator('#leaderboardPage .lb-challenge-row').first().waitFor();

    // Verify submenu lists ONLY open challenges in sort_order (excludes paused/future/expired/archived)
    const chips = await page.locator('#leaderboardPage .lb-challenge-submenu [data-lb-challenge-id]').evaluateAll(els =>
      els.map(el => ({ id: el.dataset.lbChallengeId, text: el.querySelector('.lb-ch-chip-title')?.textContent?.trim(), selected: el.getAttribute('aria-selected') }))
    );
    assert.deepEqual(chips.map(c => c.id), ['ch-open-1', 'ch-open-2', 'ch-open-empty'], 'Submenu must show exact open challenges in sort_order');
    assert.equal(chips[0].selected, 'true', 'First open challenge selected by default');

    // Verify ch-open-1 rows: privacy (p5 off excluded, p4 anon masked without trophy), scores, manual label, site trophies painted
    await page.waitForFunction(() =>
      document.querySelectorAll('#leaderboardPage .lb-challenge-row canvas.dc-st-xmas-canvas[data-xmas-painted="1"]').length === 1 &&
      document.querySelectorAll('#leaderboardPage .lb-challenge-row canvas.dc-st-prism-canvas[data-prism-painted="1"]').length === 1
    );
    await settle(page);
    const chRows = await page.locator('#leaderboardPage .lb-challenge-row').evaluateAll(els =>
      els.map(el => ({
        rank: el.querySelector('.lb-rank-num107')?.textContent?.trim(),
        name: el.querySelector('.lb-player-name-row107 b')?.textContent?.trim(),
        tier: el.querySelector('.lb-ch-tier-pill')?.textContent?.trim(),
        metric: el.querySelector('.lb-main-val107')?.textContent?.trim(),
        time: el.querySelector('.lb-ch-clear-time')?.textContent?.trim(),
        hasXmas: Boolean(el.querySelector('canvas.dc-st-xmas-canvas[data-xmas-painted="1"]')),
        hasPrism: Boolean(el.querySelector('canvas.dc-st-prism-canvas[data-prism-painted="1"]')),
        hasBadge: Boolean(el.querySelector('.dc-profile-badge')),
        avatar: el.querySelector('img.lb-avatar107')?.getAttribute('src') || '',
        board: [...el.classList].find(cls => cls.startsWith('board-')) || ''
      }))
    );
    assert.equal(chRows.length, 4, 'ch-open-1 should have 4 visible rows (p5 off excluded)');
    assert.deepEqual(chRows.map(r => r.rank), ['#1', '#2', '#3', '#4']);
    assert.equal(chRows[0].name, '雪夜凛');
    assert.equal(chRows[0].tier, '全 AJ 终章');
    assert.equal(chRows[0].metric, '3,029,400');
    assert.equal(chRows[0].hasXmas, true);
    assert.equal(chRows[0].hasBadge, true);
    assert.doesNotMatch(chRows[0].avatar, /avatar-blue-whale-reference/, 'p1 challenge row must not fall back to 大肥鹅');
    assert.equal(chRows[1].name, '星穹月');
    assert.equal(chRows[1].hasPrism, true);
    assert.doesNotMatch(chRows[1].avatar, /avatar-blue-whale-reference/, 'p2 challenge row must not fall back to 大肥鹅');
    assert.match(chRows[2].name, /【匿名】$/, 'p4 anonymous masked');
    assert.equal(chRows[2].hasXmas, false, 'anonymous player must NOT leak site trophy');
    assert.doesNotMatch(chRows[2].avatar, /character-40/, 'anonymous challenge row must not leak the real avatar');
    assert.equal(chRows[3].name, '街机老手');
    assert.equal(chRows[3].metric, '人工认证', 'manual completion without score shows 人工认证');
    assert.doesNotMatch(chRows[3].avatar, /avatar-blue-whale-reference/, 'p3 challenge row must not fall back to 大肥鹅');
    assert.ok(chRows.every(r => /^\d{4}\/\d{2}\/\d{2} \d{2}:\d{2}$/.test(r.time)), 'firstClearAt formatted cleanly');
    const wallBoards = await guestCtx.request.get(server.url + '/api/challenges/ch-open-1/clear-wall');
    assert.equal(wallBoards.ok(), true, await wallBoards.text());
    const wallBoardByName = Object.fromEntries(((await wallBoards.json()).entries || []).map(row => [row.displayName, row.board]));
    assert.ok(chRows.every(r => r.board === 'board-' + (wallBoardByName[r.name] || 'none')), 'challenge rows must paint the published player board: ' + JSON.stringify({ chRows, wallBoardByName }));
    assert.ok(chRows.some(r => r.board !== 'board-none'), 'challenge leaderboard must show at least one equipped player board');
    assert.equal(chRows[2].board, 'board-' + (wallBoardByName[chRows[2].name] || 'none'), 'anonymous challenge rows still show the player board');

    const chXmas = await verifyCanvasPainted(page, '#leaderboardPage .lb-challenge-row canvas.dc-st-xmas-canvas');
    const chPrism = await verifyCanvasPainted(page, '#leaderboardPage .lb-challenge-row canvas.dc-st-prism-canvas');
    assert.ok(chXmas[0].nonTransparent > 10 && chPrism[0].nonTransparent > 10, 'Challenge board canvases must have drawn pixels');

    // Desktop (1440px) Challenge board: site trophy W & H match official W & H and row height stays compact
    const desktopChGeo = await measureTrophyGeometry(page);
    const desktopChXmas = desktopChGeo.find(r => r.xmas);
    const desktopChPrism = desktopChGeo.find(r => r.prism);
    assert.ok(desktopChXmas && desktopChPrism, 'Desktop Challenge geometry missing site trophy rows');
    assertUnifiedTrophyBox(desktopChXmas.xmas, desktopOffW, desktopOffH, desktopChXmas.subRow, 'Desktop Challenge Xmas', true);
    assertUnifiedTrophyBox(desktopChPrism.prism, desktopOffW, desktopOffH, desktopChPrism.subRow, 'Desktop Challenge Prism', true);
    assert.ok(desktopChXmas.rowH <= desktopOffRowH + 2, `Desktop Challenge Xmas rowH ${desktopChXmas.rowH} vs official rowH ${desktopOffRowH}`);
    assert.ok(desktopChPrism.rowH <= desktopOffRowH + 2, `Desktop Challenge Prism rowH ${desktopChPrism.rowH} vs official rowH ${desktopOffRowH}`);
    await checkChallengeProfiles(page, 'guest');

    // Switch to ch-open-2
    await page.locator('#leaderboardPage [data-lb-challenge-id="ch-open-2"]').click();
    await page.waitForFunction(() => document.querySelectorAll('#leaderboardPage .lb-challenge-row').length === 1);
    assert.equal(await page.locator('#leaderboardPage .lb-challenge-row .lb-player-name-row107 b').first().textContent(), '星穹月');

    // Switch to ch-open-empty -> empty state
    await page.locator('#leaderboardPage [data-lb-challenge-id="ch-open-empty"]').click();
    await page.locator('#leaderboardPage .lb-empty107', { hasText: '暂无通关记录' }).waitFor();

    // Switch back to ch-open-1 and check Clean theme + mobile 390px + low-motion
    await page.locator('#leaderboardPage [data-lb-challenge-id="ch-open-1"]').click();
    await page.locator('#leaderboardPage .lb-challenge-row').first().waitFor();

    for (const mode of [
      { name: 'arcade-desktop', ui: 'arcade', w: 1440, h: 900 },
      { name: 'clean-desktop', ui: 'clean', w: 1440, h: 900 },
      { name: 'arcade-mobile', ui: 'arcade', w: 390, h: 844 }
    ]) {
      await page.setViewportSize({ width: mode.w, height: mode.h });
      await page.evaluate(async ui => {
        if (ui === 'clean') {
          if (typeof ensureCss198 === 'function') await ensureCss198('clean', 'cleanUiCss198');
          window.DeepChuniCleanUI174?.setStyle('clean');
          window.DeepChuniCleanUI174?.setScheme('light');
        } else {
          window.DeepChuniCleanUI174?.setStyle('classic');
        }
      }, mode.ui);
      await settle(page);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.ok(overflow <= 1, `${mode.name} horizontal overflow: ${overflow}`);
    }

    // Mobile (390px) full W & H parity across Regular Rating, Character, and Challenge boards
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('#leaderboardPage [data-lb-type="rating"]').click();
    await page.waitForFunction(() =>
      document.querySelectorAll('#leaderboardPage canvas.dc-st-xmas-canvas[data-xmas-painted="1"]').length >= 1 &&
      document.querySelectorAll('#leaderboardPage canvas.dc-st-prism-canvas[data-prism-painted="1"]').length >= 1 &&
      document.querySelectorAll('#leaderboardPage .lb-trophy-tag107').length >= 1
    );
    await settle(page);
    const mobileRatingGeo = await measureTrophyGeometry(page);
    const mobileOffRow = mobileRatingGeo.find(r => r.official);
    const mobileXmasRow = mobileRatingGeo.find(r => r.xmas);
    const mobilePrismRow = mobileRatingGeo.find(r => r.prism);
    assert.ok(mobileOffRow && mobileXmasRow && mobilePrismRow, 'Mobile Rating geometry missing rows: ' + JSON.stringify(mobileRatingGeo));
    const mobileOffW = mobileOffRow.official.w;
    const mobileOffH = mobileOffRow.official.h;
    const mobileOffRowH = mobileOffRow.rowH;
    assertUnifiedTrophyBox(mobileXmasRow.xmas, mobileOffW, mobileOffH, mobileXmasRow.subRow, 'Mobile Rating Xmas', true);
    assertUnifiedTrophyBox(mobilePrismRow.prism, mobileOffW, mobileOffH, mobilePrismRow.subRow, 'Mobile Rating Prism', true);
    assert.ok(Math.abs(mobileXmasRow.xmas.w - mobilePrismRow.prism.w) <= 2, 'Mobile Rating Xmas vs Prism width');
    assert.ok(mobileXmasRow.rowH <= mobileOffRowH + 2, `Mobile Rating Xmas rowH ${mobileXmasRow.rowH} vs official rowH ${mobileOffRowH}`);
    assert.ok(mobilePrismRow.rowH <= mobileOffRowH + 2, `Mobile Rating Prism rowH ${mobilePrismRow.rowH} vs official rowH ${mobileOffRowH}`);

    const mobRatingXmas = await verifyCanvasPainted(page, '#leaderboardPage canvas.dc-st-xmas-canvas');
    const mobRatingPrism = await verifyCanvasPainted(page, '#leaderboardPage canvas.dc-st-prism-canvas');
    assert.ok(mobRatingXmas[0].nonTransparent > 10 && mobRatingPrism[0].nonTransparent > 10, 'Mobile Rating canvases painted');

    await page.locator('#leaderboardPage [data-lb-type="character"]').click();
    await page.waitForFunction(() =>
      document.querySelectorAll('#leaderboardPage .lb-character-row130 canvas.dc-st-xmas-canvas[data-xmas-painted="1"]').length >= 1
    );
    await settle(page);
    const mobileCharGeo = await measureTrophyGeometry(page);
    const mobileCharNormal = mobileCharGeo.find(r => !r.xmas && !r.prism);
    const mobileCharXmas = mobileCharGeo.find(r => r.xmas);
    const mobileCharPrism = mobileCharGeo.find(r => r.prism);
    assert.ok(mobileCharNormal && mobileCharXmas && mobileCharPrism, 'Mobile Character geometry missing rows');
    assertUnifiedTrophyBox(mobileCharXmas.xmas, mobileOffW, mobileOffH, mobileCharXmas.subRow, 'Mobile Character Xmas', true);
    assertUnifiedTrophyBox(mobileCharPrism.prism, mobileOffW, mobileOffH, mobileCharPrism.subRow, 'Mobile Character Prism', true);
    assert.ok(mobileCharXmas.rowH <= mobileCharNormal.rowH + 2, `Mobile Character Xmas rowH ${mobileCharXmas.rowH} vs normal ${mobileCharNormal.rowH}`);
    assert.ok(mobileCharPrism.rowH <= mobileCharNormal.rowH + 2, `Mobile Character Prism rowH ${mobileCharPrism.rowH} vs normal ${mobileCharNormal.rowH}`);

    await page.locator('#leaderboardPage [data-lb-type="challenge"]').click();
    await page.waitForFunction(() =>
      document.querySelectorAll('#leaderboardPage .lb-challenge-row canvas.dc-st-xmas-canvas[data-xmas-painted="1"]').length === 1 &&
      document.querySelectorAll('#leaderboardPage .lb-challenge-row canvas.dc-st-prism-canvas[data-prism-painted="1"]').length === 1
    );
    await settle(page);
    const mobileChGeo = await measureTrophyGeometry(page);
    const mobileChXmas = mobileChGeo.find(r => r.xmas);
    const mobileChPrism = mobileChGeo.find(r => r.prism);
    assert.ok(mobileChXmas && mobileChPrism, 'Mobile Challenge geometry missing site trophy rows');
    assertUnifiedTrophyBox(mobileChXmas.xmas, mobileOffW, mobileOffH, mobileChXmas.subRow, 'Mobile Challenge Xmas', true);
    assertUnifiedTrophyBox(mobileChPrism.prism, mobileOffW, mobileOffH, mobileChPrism.subRow, 'Mobile Challenge Prism', true);
    assert.ok(mobileChPrism.rowH <= mobileOffRowH + 2, `Mobile Challenge Prism rowH ${mobileChPrism.rowH} vs official rowH ${mobileOffRowH}`);
    assert.ok(mobileChXmas.subRow.h <= mobileOffH + 2, `Mobile Challenge Xmas subRow height ${mobileChXmas.subRow.h} vs official ${mobileOffH}`);

    // Low-motion stops Xmas FX overlays while keeping Canvas visible & painted
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => document.body.classList.add('lowmotion'));
    await settle(page);
    const lowFx = await page.evaluate(() => {
      const fx = document.querySelector('#leaderboardPage .dc-site-trophy.is-xmas .dc-xmas-fx');
      const canvas = document.querySelector('#leaderboardPage canvas.dc-st-xmas-canvas');
      return { fxDisplay: fx ? getComputedStyle(fx).display : 'none', painted: canvas?.dataset.xmasPainted };
    });
    assert.equal(lowFx.fxDisplay, 'none', 'lowmotion must hide Xmas animated FX overlay');
    assert.equal(lowFx.painted, '1', 'lowmotion keeps painted static Xmas canvas');
    await page.evaluate(() => document.body.classList.remove('lowmotion'));

    // Fallback test (logged-in p1): stay on 【当期课题】, pause all open challenges in DB, save leaderboard settings -> triggers live refresh -> falls back to OP & hides 【当期课题】 tab
    const p1Page = await c1.newPage();
    p1Page.on('pageerror', e => errors.push('case2-p1: ' + e.message));
    await p1Page.goto(server.url);
    await p1Page.waitForFunction(() => typeof current !== 'undefined' && !queryBusy);
    await p1Page.locator('[data-tab="leaderboard"]').click();
    await p1Page.locator('#leaderboardPage [data-lb-type="challenge"]').waitFor();
    await p1Page.locator('#leaderboardPage [data-lb-type="challenge"]').click();
    await p1Page.locator('#leaderboardPage .lb-challenge-row.is-me107').waitFor();
    await checkChallengeProfiles(p1Page, 'player');

    await db.prepare("UPDATE dev_challenges SET status='paused' WHERE status='active'").run();
    await p1Page.locator('#openLeaderboardSettings').click();
    await p1Page.locator('#leaderboardSettings button[type="submit"]').click();
    await p1Page.waitForFunction(() => !document.getElementById('leaderboardSettings')?.open);
    await p1Page.waitForFunction(() =>
      !document.querySelector('#leaderboardPage [data-lb-type="challenge"]') &&
      document.querySelector('#leaderboardPage [data-lb-type="op"]')?.getAttribute('aria-selected') === 'true'
    );
    const fallbackTabs = await p1Page.locator('#leaderboardPage .lb-tabs107 > button').evaluateAll(els => els.map(el => el.dataset.lbType));
    assert.deepEqual(fallbackTabs, ['op', 'rating', 'song', 'character'], 'Fallback to OP must hide challenge tab');
    await p1Page.close();

    await guestCtx.close();
    await c1.close();
    await c2.close();
    await c3.close();
    await c4.close();
    await c5.close();
  } finally {
    await server.close();
  }
}

// ---------------------------------------------------------------------------
// Case 3: five tabs paint immediately, settings sit on the right, challenge privacy persists
// ---------------------------------------------------------------------------
{
  const server = await previewServer();
  try {
    const db = server.DB;
    await fetch(server.url + '/api/challenges');
    const now = Date.now();
    await db.prepare(`INSERT INTO dev_challenges(id,title,description,songs_json,tiers_json,status,starts_at,ends_at,sort_order,created_at,updated_at)
      VALUES('ch-fast-1','即时课题','fast tab fixture','[]','[]','active',?,?,1,?,?)`).bind(now - 86400000, now + 86400000, now, now).run();

    const owner = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const guest = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const user = await registerPlayer(owner, server.url, 'ch_lb_fast', '即时玩家');
    await db.prepare(`INSERT INTO dev_challenge_completions(id,challenge_id,user_id,tier_id,tier_name,reward,verified_by,total_score,best_score,first_clear_at,best_updated_at,cleared_tier_count,achieved_at,updated_at)
      VALUES('cc-fast-1','ch-fast-1',?,'t1','达成','+1','sync',3010000,3010000,?,?,1,?,?)`).bind(user.id, now, now, now, now).run();

    const page = await owner.newPage();
    page.on('pageerror', e => errors.push('case3: ' + e.message));
    await page.goto(server.url);
    await page.waitForFunction(() => typeof current !== 'undefined' && !queryBusy);
    let releaseChallenges;
    const holdChallenges = new Promise(resolve => { releaseChallenges = resolve; });
    await page.route(url => new URL(url).pathname === '/api/challenges', async route => {
      await holdChallenges;
      await route.continue();
    });
    await page.locator('[data-tab="leaderboard"]').click();
    await page.locator('#leaderboardPage .lb-tabs107').waitFor();
    const earlyTabs = await page.locator('#leaderboardPage .lb-tabs107 > button').evaluateAll(els => els.map(el => el.dataset.lbType));
    assert.deepEqual(earlyTabs, ['challenge', 'op', 'rating', 'song', 'character'], 'five tabs must render before /api/challenges returns');
    assert.equal(await page.locator('#leaderboardPage .lb-tabs107').evaluate(el => el.scrollWidth <= el.clientWidth + 1), true, 'desktop five-tab bar must not overflow');

    const settingsBox = await page.locator('#openLeaderboardSettings').boundingBox();
    const headingBox = await page.locator('#leaderboardPage .leaderboard-heading').boundingBox();
    const headerBox = await page.locator('#leaderboardPage .lb-header107').boundingBox();
    assert.ok(settingsBox && headingBox && headerBox, 'logged-in desktop header must include 上榜设置');
    assert.ok(settingsBox.x > headingBox.x + headingBox.width, '上榜设置 must sit to the right of the title');
    assert.ok(Math.abs((settingsBox.x + settingsBox.width) - (headerBox.x + headerBox.width)) <= 2, 'desktop 上榜设置 must be right-aligned');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'desktop leaderboard must not overflow');

    releaseChallenges();
    await page.locator('#leaderboardPage .lb-list-head107').waitFor();
    await page.locator('#openLeaderboardSettings').click();
    const dialog = page.locator('#leaderboardSettings[open]');
    await dialog.waitFor();
    const challengeSelect = dialog.locator('select[name=board-challenge]');
    assert.equal(await challengeSelect.count(), 1, '上榜设置 must include 当期课题');
    assert.deepEqual(await challengeSelect.locator('option').evaluateAll(opts => opts.map(o => o.value)), ['', 'public', 'anonymous', 'off']);
    await dialog.locator('label:has(input[value=public])').click();
    await challengeSelect.selectOption('anonymous');
    const saved = page.waitForResponse(r => r.url().endsWith('/api/leaderboard/preferences') && r.request().method() === 'PATCH');
    await dialog.locator('button[type=submit]').click();
    const savedBody = await (await saved).json();
    assert.equal(savedBody.leaderboard.boards.challenge, 'anonymous');
    await dialog.waitFor({ state: 'hidden' });
    await page.locator('#openLeaderboardSettings').click();
    await dialog.waitFor();
    assert.equal(await dialog.locator('select[name=board-challenge]').inputValue(), 'anonymous', '当期课题 anonymous choice must persist');
    await dialog.locator('.leaderboard-settings-close').click();

    const anonWall = await owner.request.get(server.url + '/api/challenges/ch-fast-1/clear-wall');
    assert.equal(anonWall.status(), 200);
    const anonJson = await anonWall.json();
    assert.equal(anonJson.entries.length, 1);
    assert.match(anonJson.entries[0].displayName, /【匿名】$/);
    assert.doesNotMatch(JSON.stringify(anonJson), /character-480|即时玩家/);

    await page.setViewportSize({ width: 390, height: 844 });
    await settle(page);
    const mobileSettings = await page.locator('#openLeaderboardSettings').boundingBox();
    const mobileHeading = await page.locator('#leaderboardPage .leaderboard-heading').boundingBox();
    const mobileHeader = await page.locator('#leaderboardPage .lb-header107').boundingBox();
    assert.ok(mobileSettings.x > mobileHeading.x + mobileHeading.width, 'mobile 上榜设置 must sit to the right of the title');
    assert.ok(Math.abs((mobileSettings.x + mobileSettings.width) - (mobileHeader.x + mobileHeader.width)) <= 2, 'mobile 上榜设置 must be right-aligned');
    assert.equal(await page.locator('#leaderboardPage .lb-tabs107 > button').count(), 5);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'mobile leaderboard must not overflow');
    assert.equal(await page.locator('#leaderboardPage .lb-tabs107').evaluate(el => el.scrollWidth <= el.clientWidth + 1), true, 'mobile five-tab bar must not overflow');

    const guestPage = await guest.newPage();
    guestPage.on('pageerror', e => errors.push('case3-guest: ' + e.message));
    await guestPage.goto(server.url);
    await guestPage.waitForFunction(() => typeof current !== 'undefined' && !queryBusy);
    await guestPage.locator('[data-tab="leaderboard"]').click();
    await guestPage.locator('#leaderboardPage .lb-tabs107 [data-lb-type="challenge"]').waitFor();
    assert.equal(await guestPage.locator('#openLeaderboardSettings').count(), 0, 'guests must not see 上榜设置');
    assert.equal(await guestPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'guest mobile leaderboard must not overflow');

    await page.close();
    await guestPage.close();
    await owner.close();
    await guest.close();
  } finally {
    await server.close();
  }
}

await browser.close();
assert.deepEqual(errors, [], 'Zero page errors expected: ' + errors.join('; '));
console.log('PASS challenge-leaderboard-browser: 0-challenge hide, ACTIVITY_ECONOMY=0 hide, immediate five tabs, right-aligned settings, challenge privacy, leftmost tab, open-only submenu, switching, privacy, fallback to OP, Prism & Xmas Canvas site trophies across challenge/regular boards, Clean/Arcade/mobile & lowmotion verified.');
