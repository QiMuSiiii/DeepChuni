import assert from 'node:assert/strict';
import path from 'node:path';
import { createRequire } from 'node:module';
import app from '../worker/index.js';
import { previewServer } from './preview-server.mjs';
import { lxnsFixture79 } from './lxns79-fixture.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const artifactDir = process.env.V137_SCREENSHOT_DIR || '';

function parseRgb(str) {
  const m = String(str || '').match(/rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)/i);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}
function luminance([r, g, b]) {
  const f = c => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

const lxns = await lxnsFixture79();
const server = await previewServer({
  app,
  overrides: {
    LXNS_CLIENT_ID: lxns.clientId,
    LXNS_CLIENT_SECRET: lxns.secret
  }
});
server.env.PUBLIC_ORIGIN = server.url;
const browser = await chromium.launch({ channel: 'chrome', headless: true });

try {
  // Seed multiple users across all 5 boards (rainbow, platina, gold, silver, none) & multiple character tiers
  const ctxSetup = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'Asia/Shanghai' });
  const headers = { Origin: server.url };
  const seedPlayers = [
    { user: 'pl_rainbow_u', name: 'RAINBOW ACE', board: 'rainbow', op: 117100, pct: 99.75, rt: 17.48, charId: 480, charName: '明坂 芹菜', charLv: 165, score: 1010000, trophy: 'Legend of X-VERSE', trophyColor: 'rainbow' },
    { user: 'pl_platina_u', name: 'PLATINA STAR', board: 'platina', op: 116400, pct: 99.15, rt: 17.32, charId: 490, charName: '御形 アリシアナ', charLv: 82, score: 1009650, trophy: 'Tribute of LUMINOUS', trophyColor: 'platina' },
    { user: 'pl_gold_u', name: 'GOLDEN WING', board: 'gold', op: 115200, pct: 98.12, rt: 17.15, charId: 500, charName: '天王洲 なずな', charLv: 36, score: 1008240, trophy: 'RANK SSS', trophyColor: 'gold' },
    { user: 'pl_silver_u', name: 'SILVER WAVE', board: 'silver', op: 112500, pct: 95.82, rt: 16.85, charId: 520, charName: '小仏 凪', charLv: 18, score: 1006500, trophy: 'RANK SS', trophyColor: 'silver' },
    { user: 'pl_none_u', name: 'OBSIDIAN RIDER', board: 'none', op: 108000, pct: 92.00, rt: 16.40, charId: 510, charName: '箱部 なる', charLv: 7, score: 1004200, trophy: 'NEW COMER', trophyColor: 'normal' }
  ];

  const now = Date.now();
  for (const sp of seedPlayers) {
    const uid = crypto.randomUUID(), sid = crypto.randomUUID();
    const meta = {
      player: {
        name: sp.name,
        rating: sp.rt,
        rating_possession: sp.board === 'none' ? 'normal' : sp.board,
        level: 45,
        reborn_count: 3,
        trophy: { id: 1, name: sp.trophy, color: sp.trophyColor },
        characterId: sp.charId,
        characterLevel: sp.charLv,
        characterName: sp.charName
      },
      cnRating: sp.rt,
      cnOp: sp.op,
      cnOpMax: 117390,
      cnOpPct: sp.pct,
      scoreCount: 1200,
      partial: false
    };
    const payload = {
      player: {
        name: sp.name,
        rating: sp.rt,
        rating_possession: sp.board === 'none' ? 'normal' : sp.board,
        character: { id: sp.charId, name: sp.charName, level: sp.charLv }
      },
      scores: [{ id: 2652, level_index: 3, score: sp.score, full_combo: sp.score === 1010000 ? 'alljusticecritical' : 'alljustice' }],
      partial: false
    };
    await server.DB.prepare('INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at,active_source_id) VALUES(?,?,?,?,?,?,?)')
      .bind(uid, sp.user, sp.name, '00', '00', now, sid).run();
    await server.DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,summary_meta,source_tag,sample_eligible,synced_at,preferences) VALUES(?,?,'lxns','oauth',?,?,?,?, 'cn_arcade',1,?,?)")
      .bind(sid, uid, String(100000000 + sp.charLv), '00:00', JSON.stringify(payload), JSON.stringify(meta), now, JSON.stringify({ board: sp.board, avatar: 'character-' + sp.charId })).run();
    await server.DB.prepare('CREATE TABLE IF NOT EXISTS leaderboard_charts107(source_id TEXT NOT NULL,song_id INTEGER NOT NULL,difficulty INTEGER NOT NULL,score INTEGER NOT NULL,lamp TEXT NOT NULL DEFAULT \'\',PRIMARY KEY(source_id,song_id,difficulty))').run();
    await server.DB.prepare('INSERT OR REPLACE INTO leaderboard_charts107(source_id,song_id,difficulty,score,lamp) VALUES(?,?,?,?,?)')
      .bind(sid, 2652, 3, sp.score, sp.score === 1010000 ? 'alljusticecritical' : 'alljustice').run();
  }
  await ctxSetup.close();

  // 1. Mobile (390x844) & Desktop (1440x900) Visual & Functional Verification
  for (const vp of [
    { name: 'mobile', width: 390, height: 844, isMobile: true },
    { name: 'desktop', width: 1440, height: 900, isMobile: false }
  ]) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      isMobile: vp.isMobile,
      hasTouch: vp.isMobile,
      timezoneId: 'Asia/Shanghai'
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));

    await page.goto(server.url, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => typeof current !== 'undefined' && Boolean(current && catalog && !queryBusy));

    // A. Verify Community Tab: "同分段数据对比" rename & zero "同分强弱雷达"
    await page.locator('[data-tab="community"]').click();
    const radarTab = page.locator('#communityPage [data-community-mode="radar"]');
    await radarTab.waitFor({ state: 'visible' });
    assert.equal((await radarTab.innerText()).trim(), '同分段数据对比');
    const communityText = await page.locator('#communityPage').innerText();
    assert.doesNotMatch(communityText, /同分强弱雷达/);
    await radarTab.click();
    await page.locator('#gapRadarPanel105 .radar-toolbar105').waitFor({ state: 'visible' });

    // B. Verify Collection Progress -> "我的角色" across all 3 themes (XVX, MATE, PARADISE LOST)
    await page.locator('[data-tab="versions"]').click();
    const myCharTab = page.locator('#versionPage [data-ver-subtab="characters"]');
    await myCharTab.waitFor({ state: 'visible' });
    assert.equal((await myCharTab.innerText()).trim(), '我的角色');
    await myCharTab.click();
    await page.locator('#versionCharacterHost137 .net-chara-grid137').waitFor({ state: 'visible' });

    // Verify all 7 CHUNITHM-NET tiers are rendered in Demo showcase
    for (const tier of ['holographic', 'rainbow', 'platina', 'gold', 'silver', 'copper', 'normal']) {
      assert.ok(await page.locator(`.net-chara-card137.tier-${tier}`).count() >= 1, `Missing character tier-${tier}`);
    }

    for (const theme of ['xvx', 'mate', 'paradiselost']) {
      await page.evaluate(t => {
        localStorage.setItem('chuni-art-theme', t);
        if (typeof applyVisualTheme === 'function') applyVisualTheme();
        else document.body.dataset.artTheme = t;
      }, theme);
      await page.waitForTimeout(120);

      // Check zero horizontal overflow on "我的角色"
      const overflowChars = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(overflowChars <= 1, `Horizontal overflow on My Characters (${vp.name}, ${theme}): ${overflowChars}`);

      // Verify character nameplate text is dark & legible inside every tier card even in PARADISE LOST
      const plateColors = await page.locator('.net-chara-card137 .net-chara-name137').evaluateAll(els =>
        els.slice(0, 7).map(el => getComputedStyle(el).color)
      );
      for (const col of plateColors) {
        const rgb = parseRgb(col);
        assert.ok(rgb && luminance(rgb) < 0.12, `Expected dark legible nameplate text in ${theme}, got ${col}`);
      }

      if (artifactDir) {
        await page.screenshot({ path: path.join(artifactDir, `v137_my_characters_${theme}_${vp.name}.png`), fullPage: false });
      }
    }

    // Test "算升级" jump to Character Rank Calculator
    const calcBtn = page.locator('.net-chara-card137 [data-chara-calc="490"]');
    await calcBtn.click();
    await page.locator('#characterRankCalc112').waitFor({ state: 'visible' });
    const prefilledRank = await page.locator('#characterRankCalc112 [name="rank"]').inputValue();
    assert.equal(prefilledRank, '86');

    // C. Verify All 4 Leaderboards & PARADISE LOST Colored-Board Contrast Fix
    for (const theme of ['xvx', 'mate', 'paradiselost']) {
      await page.evaluate(t => {
        localStorage.setItem('chuni-art-theme', t);
        if (typeof applyVisualTheme === 'function') applyVisualTheme();
        else document.body.dataset.artTheme = t;
      }, theme);
      await page.locator('[data-tab="leaderboard"]').click();
      await page.locator('.lb-row107').first().waitFor({ state: 'visible' });

      for (const lbType of ['op', 'rating', 'song', 'character']) {
        await page.locator(`[data-lb-type="${lbType}"]`).click();
        await page.waitForFunction(tp => {
          const rows = document.querySelectorAll('.lb-row107');
          return rows.length >= 5 && (tp !== 'character' || document.querySelector('.lb-character-row130'));
        }, lbType);
        await page.waitForTimeout(80);

        const overflowLb = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        assert.ok(overflowLb <= 1, `Horizontal overflow on Leaderboard ${lbType} (${vp.name}, ${theme}): ${overflowLb}`);

        if (lbType === 'character') {
          // Verify colored boards (silver, gold, platina, rainbow) NEVER have white unreadable text in PARADISE LOST!
          for (const bName of ['rainbow', 'platina', 'gold', 'silver']) {
            const rowLoc = page.locator(`.lb-character-row130.board-${bName}`).first();
            const styles = await rowLoc.evaluate(row => {
              const pName = row.querySelector('.lb-player-name-row107 b');
              const cName = row.querySelector('.lb-character-name131');
              const rSmall = row.querySelector('.lb-character-rank130 small');
              return {
                playerColor: getComputedStyle(pName).color,
                charColor: getComputedStyle(cName).color,
                charBg: getComputedStyle(cName).backgroundImage || getComputedStyle(cName).backgroundColor,
                rankSmallColor: getComputedStyle(rSmall).color
              };
            });
            for (const [k, col] of [['playerColor', styles.playerColor], ['charColor', styles.charColor], ['rankSmallColor', styles.rankSmallColor]]) {
              const rgb = parseRgb(col);
              assert.ok(rgb && luminance(rgb) < 0.16, `Unreadable light ${k} (${col}) on board-${bName} in theme ${theme}`);
            }
          }
          // Also verify board-none in PARADISE LOST has bright readable text
          if (theme === 'paradiselost') {
            const noneStyles = await page.locator('.lb-character-row130.board-none').first().evaluate(row => ({
              playerColor: getComputedStyle(row.querySelector('.lb-player-name-row107 b')).color,
              charColor: getComputedStyle(row.querySelector('.lb-character-name131')).color
            }));
            assert.ok(luminance(parseRgb(noneStyles.playerColor)) > 0.7, `Expected bright text on PL board-none, got ${noneStyles.playerColor}`);
            assert.ok(luminance(parseRgb(noneStyles.charColor)) > 0.7, `Expected bright char text on PL board-none, got ${noneStyles.charColor}`);
          }
        }

        if (artifactDir && (theme === 'paradiselost' || lbType === 'character')) {
          await page.screenshot({ path: path.join(artifactDir, `v137_lb_${lbType}_${theme}_${vp.name}.png`), fullPage: false });
        }
      }
    }

    assert.deepEqual(errors, []);
    await context.close();
  }

  // 2. Authenticated LXNS Character Sync + Native JSON Import (`userCharacterList`) Verification
  const authCtx = await browser.newContext({ viewport: { width: 1280, height: 860 }, timezoneId: 'Asia/Shanghai' });
  const headersAuth = { Origin: server.url };
  const reg = await authCtx.request.post(server.url + '/api/auth/register', {
    headers: headersAuth,
    data: { username: 'chara137_tester', password: 'isolated-password137' }
  });
  assert.equal(reg.status(), 201);

  // Bind LXNS personal source & test /api/sources/:id/characters
  const bound = await authCtx.request.post(server.url + '/api/sources', {
    headers: headersAuth,
    data: { mode: 'personal', token: 'fixture-personal137' }
  });
  assert.equal(bound.status(), 200);
  const lxnsSourceId = (await bound.json()).sourceId;

  const charGet = await authCtx.request.get(`${server.url}/api/sources/${lxnsSourceId}/characters`);
  assert.equal(charGet.status(), 200);
  const charJson = await charGet.json();
  assert.equal(charJson.status, 'equipped_only');
  assert.equal(charJson.lxnsEquippedOnly, true);
  assert.equal(charJson.characters.length, 1);
  assert.equal(charJson.characters[0].equipped, true);
  assert.ok(charJson.characters.some(c => c.id === 9999999 && c.level === 47 && c.tier === 'platina'));

  // Test Native JSON Import with `userCharacterList`
  const authPage = await authCtx.newPage();
  await authPage.goto(server.url, { waitUntil: 'networkidle' });
  await authPage.waitForFunction(() => typeof current !== 'undefined' && Boolean(current && !queryBusy));
  const nativeExport = JSON.stringify({
    userData: { userName: 'JSON角色玩家', characterId: 500, level: 30, reincarnationNum: 1 },
    userCharacterList: [
      { characterId: 500, level: 68 },
      { characterId: 480, level: 120 },
      { characterId: 520, level: 16 },
      { characterId: 0, level: 2 }
    ],
    userMusicDetailList: [
      { musicId: lxns.song.id, level: 3, scoreMax: 1008500, isFullCombo: true, isAllJustice: true }
    ]
  });
  await authPage.evaluate(async raw => {
    const file = new File([raw], 'chara-export.json', { type: 'application/json' });
    await importScoreJSON(file, raw);
  }, nativeExport);
  await authPage.locator('#confirmFileImport').click();
  await authPage.waitForFunction(() => current?.meta?.importFormat === 'json' && Array.isArray(current?.characters) && current.characters.length === 4);

  await authPage.locator('[data-tab="versions"]').click();
  await authPage.locator('#versionPage [data-ver-subtab="characters"]').click();
  await authPage.locator('#versionCharacterHost137 .net-chara-card137').first().waitFor({ state: 'visible' });
  assert.equal(await authPage.locator('#versionCharacterHost137 .net-chara-card137').count(), 4);
  const equippedText = await authPage.locator('#versionCharacterHost137 .net-chara-card137.is-equipped').innerText();
  assert.match(equippedText, /天王洲 なずな/);
  assert.match(equippedText, /\b68\b/);

  await authCtx.close();
  console.log('PASS v137: PL colored-board contrast, unified 4 leaderboards, 同分段数据对比 rename, and CHUNITHM-NET My Characters verified.');
} finally {
  lxns.restore();
  await browser.close();
  await server.close();
}
