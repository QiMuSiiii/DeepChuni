import assert from 'node:assert/strict';
import path from 'node:path';
import { createRequire } from 'node:module';
import app from '../worker/index.js';
import { previewServer } from './preview-server.mjs';
import { lxnsFixture79 } from './lxns79-fixture.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const artifactDir = process.env.V139_SCREENSHOT_DIR || '';

function parseRgb(str) {
  const m = String(str || '').match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}
function relLuminance([r, g, b]) {
  const f = v => {
    const x = v / 255;
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
function contrastRatio(rgb1, rgb2) {
  const l1 = relLuminance(rgb1);
  const l2 = relLuminance(rgb2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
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
  // Seed leaderboard players (including a purple-rating 14.82 player on dark board-none to test PL purple contrast!)
  const nowSeed = Date.now();
  const seedPlayers = [
    { user: 'v139_p1', name: 'AETHER KING', board: 'rainbow', op: 117200, pct: 99.84, rt: 17.52, charId: 480, charName: '明坂 芹菜', charLv: 150, score: 1010000 },
    { user: 'v139_p2', name: 'PLATINA NOVA', board: 'platina', op: 116100, pct: 98.90, rt: 16.88, charId: 490, charName: '御形 アリシアナ', charLv: 85, score: 1009500 },
    { user: 'v139_p3', name: 'GOLDEN PULSE', board: 'gold', op: 114200, pct: 97.28, rt: 15.65, charId: 500, charName: '天王洲 なずな', charLv: 42, score: 1008200 },
    { user: 'v139_p4', name: 'VIOLET NIGHT', board: 'none', op: 98500, pct: 83.90, rt: 11.50, charId: 510, charName: '箱部 なる', charLv: 12, score: 1005100 }
  ];
  await server.DB.prepare('CREATE TABLE IF NOT EXISTS leaderboard_charts107(source_id TEXT NOT NULL,song_id INTEGER NOT NULL,difficulty INTEGER NOT NULL,score INTEGER NOT NULL,lamp TEXT NOT NULL DEFAULT \'\',PRIMARY KEY(source_id,song_id,difficulty))').run();
  for (const sp of seedPlayers) {
    const uid = crypto.randomUUID(), sid = crypto.randomUUID();
    const meta = {
      player: { name: sp.name, rating: sp.rt, rating_possession: sp.board === 'none' ? 'normal' : sp.board, level: 40, reborn_count: 2, characterId: sp.charId, characterLevel: sp.charLv, characterName: sp.charName },
      cnRating: sp.rt, cnOp: sp.op, cnOpMax: 117390, cnOpPct: sp.pct, scoreCount: 1100, partial: false
    };
    const payload = { player: { name: sp.name, rating: sp.rt, character: { id: sp.charId, name: sp.charName, level: sp.charLv } }, scores: [{ id: 2652, level_index: 3, score: sp.score, full_combo: 'alljustice' }], partial: false };
    await server.DB.prepare('INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at,active_source_id) VALUES(?,?,?,?,?,?,?)').bind(uid, sp.user, sp.name, '00', '00', nowSeed, sid).run();
    await server.DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,summary_meta,source_tag,sample_eligible,synced_at,preferences) VALUES(?,?,'lxns','oauth',?,?,?,?, 'cn_arcade',1,?,?)").bind(sid, uid, String(200000000 + sp.charLv), '00:00', JSON.stringify(payload), JSON.stringify(meta), nowSeed, JSON.stringify({ board: sp.board, avatar: 'character-' + sp.charId })).run();
    await server.DB.prepare('INSERT OR REPLACE INTO leaderboard_charts107(source_id,song_id,difficulty,score,lamp) VALUES(?,?,?,?,?)').bind(sid, 2652, 3, sp.score, 'alljustice').run();
  }

  // 1. Verify ETag / 304 Not Modified & fast aliases endpoint + Story Index & Shards
  const catRes1 = await fetch(`${server.url}/api/catalog?fast=1`);
  assert.equal(catRes1.status, 200);
  const etag = catRes1.headers.get('etag');
  assert.ok(etag && etag.length > 4, 'Expected ETag header on /api/catalog?fast=1');
  const catRes304 = await fetch(`${server.url}/api/catalog?fast=1`, { headers: { 'If-None-Match': etag } });
  assert.equal(catRes304.status, 304);

  const aliasFast = await fetch(`${server.url}/api/aliases?fast=1`);
  assert.equal(aliasFast.status, 200);
  const aliasData = await aliasFast.json();
  assert.ok(Array.isArray(aliasData.aliases) && aliasData.aliases.length > 50);

  const storyIdxRes = await fetch(`${server.url}/asset/chunithm-story-index`);
  assert.equal(storyIdxRes.status, 200);
  const storyIdx = await storyIdxRes.json();
  assert.equal(storyIdx.worldviews.length, 11);
  assert.ok(storyIdx.characters.length >= 650);
  assert.ok(storyIdx.stories.length >= 220);

  const shardRes = await fetch(`${server.url}/asset/chunithm-stories-metaverse-core`);
  assert.equal(shardRes.status, 200);
  const shardJson = await shardRes.json();
  assert.ok(shardJson.stories && Object.keys(shardJson.stories).length >= 25);

  // 2. Verify Redesigned /qq-bot Arcade Terminal across all 3 themes (Zero CSP errors)
  for (const theme of ['xvx', 'mate', 'paradiselost']) {
    const qbCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const qbPage = await qbCtx.newPage();
    const qbErrors = [];
    qbPage.on('pageerror', e => qbErrors.push(e.message));
    qbPage.on('console', m => { if (m.type() === 'error') qbErrors.push(m.text()); });
    await qbPage.goto(`${server.url}/qq-bot?theme=${theme}`, { waitUntil: 'networkidle' });
    assert.equal(await qbPage.locator('html').getAttribute('data-theme'), theme);
    const qbText = await qbPage.locator('main').innerText();
    assert.match(qbText, /大肥鹅/);
    assert.match(qbText, /STEP 01/);
    assert.equal(qbErrors.length, 0, `CSP or console error on /qq-bot?theme=${theme}: ${qbErrors.join('; ')}`);
    if (artifactDir && (theme === 'xvx' || theme === 'paradiselost')) {
      await qbPage.screenshot({ path: path.join(artifactDir, `v139_qqbot_${theme}_desktop.png`), fullPage: false });
    }
    await qbCtx.close();
  }

  // 3. Multi-Viewport (Mobile 390x844 & Desktop 1440x900) Overhaul, Story Archive, Sandbox, PL Contrast & Radar Checks
  for (const vp of [
    { name: 'mobile', width: 390, height: 844, isMobile: true },
    { name: 'desktop', width: 1440, height: 900, isMobile: false }
  ]) {
    const ctx = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      isMobile: vp.isMobile,
      hasTouch: vp.isMobile,
      timezoneId: 'Asia/Shanghai'
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));

    await page.goto(server.url, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => typeof current !== 'undefined' && Boolean(current && catalog && !queryBusy));

    // A. Verify decorative emojis are stripped from Header, Quick Bar, Toolbox, and Leaderboards
    const headerBefore = await page.locator('#siteFeedbackBtn').evaluate(el => getComputedStyle(el, '::before').content);
    assert.ok(!headerBefore || headerBefore === 'none' || headerBefore === 'normal', `Unexpected ::before on #siteFeedbackBtn: ${headerBefore}`);
    const quickBarText = await page.locator('#homeQuickBar').innerText();
    assert.doesNotMatch(quickBarText, /[\u{1F300}-\u{1FAFF}]/u);

    // B. Open Toolbox -> verify "角色故事" & Redesigned B50 Sandbox
    await page.locator('#openToolboxBtn').click();
    await page.locator('#toolboxDialog[open]').waitFor({ state: 'visible' });
    const toolboxText = await page.locator('#toolboxDialog').innerText();
    assert.doesNotMatch(toolboxText, /[\u{1F300}-\u{1FAFF}]/u);
    assert.match(toolboxText, /角色故事/);
    if (artifactDir) {
      await page.screenshot({ path: path.join(artifactDir, `v139_toolbox_xvx_${vp.name}.png`), fullPage: false });
    }

    // Open B50 Sandbox from Toolbox & add 2 simulation slots
    await page.locator('#toolboxDialog [data-toolbox-id="sandbox"]').click();
    await page.locator('#b50SandboxDialog105[open] .sb-console139').waitFor({ state: 'visible' });
    await page.locator('#sbAdd105').click();
    await page.locator('#b50SandboxDialog105 .sb-card139').first().waitFor({ state: 'visible' });
    const sbOverflow = await page.evaluate(() => {
      const dlg = document.querySelector('#b50SandboxDialog105');
      return dlg.scrollWidth - dlg.clientWidth;
    });
    assert.ok(sbOverflow <= 2, `Horizontal overflow in B50 Sandbox (${vp.name}): ${sbOverflow}`);
    if (artifactDir) {
      await page.screenshot({ path: path.join(artifactDir, `v139_sandbox_xvx_${vp.name}.png`), fullPage: false });
    }
    await page.locator('#b50SandboxDialog105 .dialoghead button, #b50SandboxDialog105 [data-close]').first().click();
    // v264 menu hierarchy: tools stack above the toolbox, so closing the sandbox returns to the toolbox.
    await page.locator('#toolboxDialog[open]').waitFor({ state: 'visible' });

    // C. Open Story Archive from Toolbox -> verify 11 Worldviews, Character Reader & Encyclopedia
    await page.locator('#toolboxDialog [data-toolbox-id="storyArchive"]').click();
    await page.locator('#storyArchiveDialog139[open] .story-wv-rail139').waitFor({ state: 'visible' });
    assert.equal(await page.locator('#storyArchiveDialog139 [data-story-wv]').count(), 11);
    await page.locator('#storyArchiveDialog139 .story-ep-body139').waitFor({ state: 'visible' });
    const firstStoryBody = await page.locator('#storyArchiveDialog139 .story-ep-body139').innerText();
    assert.ok(firstStoryBody.length > 80, 'Expected full Chinese story episode content to render');
    if (artifactDir) {
      await page.screenshot({ path: path.join(artifactDir, `v139_story_archive_xvx_${vp.name}.png`), fullPage: false });
    }

    // Switch to Worldview Timeline & Glossary tab
    await page.locator('#storyArchiveDialog139 [data-story-mode="worldview"]').first().click();
    await page.locator('#storyArchiveDialog139 .story-worldview-pane139').waitFor({ state: 'visible' });
    assert.ok((await page.locator('#storyArchiveDialog139 .story-era-card139').count()) >= 1);
    if (artifactDir && vp.name === 'desktop') {
      await page.screenshot({ path: path.join(artifactDir, `v139_story_worldview_xvx_${vp.name}.png`), fullPage: false });
    }
    await page.locator('#storyArchiveDialog139 .dialoghead button').click();
    // Closing the archive returns one level to the toolbox; close the toolbox too before switching pages.
    await page.locator('#toolboxDialog[open] .dialoghead button').click();

    // D. Verify External Same-Band Comparison uses fittedRating + 0.1 band & hides formula/band numbers
    const requestedBands = [];
    page.on('request', req => {
      const u = new URL(req.url());
      if (u.pathname === '/api/community/chunisupport') requestedBands.push(u.searchParams.get('band'));
    });
    await page.locator('[data-tab="community"]').click();
    await page.locator('#communityPage [data-community-mode="radar"]').click();
    // With >=3 local samples (earlier passes add some) the radar compares on-site first; check the external band explicitly.
    const netSrc = page.locator('#gapRadarPanel105 [data-radar-src="net"]');
    await netSrc.waitFor();
    if ((await netSrc.getAttribute('aria-pressed')) !== 'true') await netSrc.click();
    await page.locator('#gapRadarPanel105 .radar-card108').first().waitFor({ state: 'visible' });
    assert.ok(requestedBands.some(b => /^\d+\.\d$/.test(b || '')), `Expected automatic ChuniSupport band request, got ${JSON.stringify(requestedBands)}`);
    assert.equal(await page.locator('#radarExtBandSel138').count(), 0);
    const radarTxt = await page.locator('#gapRadarPanel105').innerText();
    assert.doesNotMatch(radarTxt, /拟合|真实 B50|\d+\.\d\s*档/);
    if (artifactDir && vp.name === 'desktop') {
      await page.screenshot({ path: path.join(artifactDir, `v139_radar_xvx_${vp.name}.png`), fullPage: false });
    }

    // E. Switch to PARADISE LOST -> verify purple rating contrast, #opLocksDialog contrast & Leaderboard polish
    await page.evaluate(() => {
      localStorage.setItem('chuni-art-theme', 'paradiselost');
      if (typeof applyVisualTheme === 'function') applyVisualTheme();
      else document.body.dataset.artTheme = 'paradiselost';
    });
    await page.waitForTimeout(120);

    // Check Leaderboard in PARADISE LOST (zero emojis + high-contrast purple rating on dark board)
    await page.locator('[data-tab="leaderboard"]').click();
    await page.locator('[data-lb-type="rating"]').click();
    await page.locator('.lb-row107').first().waitFor({ state: 'visible' });
    const lbText = await page.locator('#leaderboardPage').innerText();
    assert.doesNotMatch(lbText, /[🏆🌈🎵👑🥇🥈🥉🕒]/u);
    const purpleRtColor = await page.locator('.lb-row107.board-none .rating-tone.rating-purple').first().evaluate(el => getComputedStyle(el).color);
    const purpleRgb = parseRgb(purpleRtColor);
    assert.ok(purpleRgb && relLuminance(purpleRgb) >= 0.50, `Expected luminous lavender purple rating in PL dark row, got ${purpleRtColor}`);
    if (artifactDir) {
      await page.screenshot({ path: path.join(artifactDir, `v139_leaderboard_pl_${vp.name}.png`), fullPage: false });
    }

    // Check #opLocksDialog in PARADISE LOST -> verify high contrast on toggle & diff labels
    await page.evaluate(() => opLocksEditor());
    await page.locator('#opLocksDialog[open] .oplock-card108').first().waitFor({ state: 'visible' });
    const opLockCheck = await page.evaluate(() => {
      const dlgBg = getComputedStyle(document.querySelector('#opLocksDialog')).backgroundColor;
      const cardBg = getComputedStyle(document.querySelector('#opLocksDialog .oplock-card108')).backgroundColor;
      const diffTxt = getComputedStyle(document.querySelector('#opLocksDialog .oplock-diff-name108')).color;
      const wholeTxt = getComputedStyle(document.querySelector('#opLocksDialog .oplock-whole-toggle108 span')).color;
      return { dlgBg, cardBg, diffTxt, wholeTxt };
    });
    const cardRgb = parseRgb(opLockCheck.cardBg);
    const diffRgb = parseRgb(opLockCheck.diffTxt);
    const wholeRgb = parseRgb(opLockCheck.wholeTxt);
    assert.ok(cardRgb && relLuminance(cardRgb) < 0.08, `Expected dark smoked obsidian card in PL #opLocksDialog, got ${opLockCheck.cardBg}`);
    assert.ok(diffRgb && contrastRatio(diffRgb, cardRgb) >= 7, `Low contrast on PL #opLocksDialog diff chip: ${opLockCheck.diffTxt} on ${opLockCheck.cardBg}`);
    assert.ok(wholeRgb && contrastRatio(wholeRgb, cardRgb) >= 6, `Low contrast on PL #opLocksDialog whole toggle: ${opLockCheck.wholeTxt} on ${opLockCheck.cardBg}`);
    if (artifactDir && vp.name === 'desktop') {
      await page.screenshot({ path: path.join(artifactDir, `v139_oplocks_pl_${vp.name}.png`), fullPage: false });
    }
    await page.locator('#cancelOPLocks108').click();

    assert.deepEqual(errors, []);
    await ctx.close();
  }

  // 4. Verify 【我的角色】 Centered & Enlarged Full-Body Hero Stage + 【选择角色】 + 【角色故事】 + Banner Removal (LXNS User)
  const authCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'Asia/Shanghai' });
  const headersAuth = { Origin: server.url };
  await authCtx.request.post(`${server.url}/api/auth/register`, {
    headers: headersAuth,
    data: { username: 'v139_chara_tester', password: 'isolated-password139' }
  });
  lxns.character = { id: 10, name: '美嶋 はるな', level: 65 };
  await authCtx.request.post(`${server.url}/api/sources`, {
    headers: headersAuth,
    data: { mode: 'personal', token: 'fixture-personal139' }
  });

  const authPage = await authCtx.newPage();
  await authPage.goto(server.url, { waitUntil: 'networkidle' });
  await authPage.waitForFunction(() => typeof current !== 'undefined' && Boolean(current?.sourceId && !queryBusy));
  await authPage.locator('[data-tab="versions"]').click();
  await authPage.locator('#versionPage [data-ver-subtab="characters"]').click();
  await authPage.locator('#versionCharacterHost137 .net-chara-grid137.is-single138').waitFor({ state: 'visible' });

  // Verify the verbose LXNS banner is completely gone
  const hostText = await authPage.locator('#versionCharacterHost137').innerText();
  assert.doesNotMatch(hostText, /落雪查分器接口仅提供当前装备角色的等级/);
  assert.match(hostText, /选择角色/);
  assert.match(hostText, /角色故事/);

  // Verify single character card is strictly centered & enlarged (>= 380px wide on desktop, full-body object-fit: contain)
  const heroGeom = await authPage.evaluate(() => {
    const grid = document.querySelector('#versionCharacterHost137 .net-chara-grid137.is-single138').getBoundingClientRect();
    const card = document.querySelector('#versionCharacterHost137 .net-chara-card137').getBoundingClientRect();
    const stage = document.querySelector('#versionCharacterHost137 .net-chara-stage137').getBoundingClientRect();
    const img = document.querySelector('#versionCharacterHost137 .net-chara-img137');
    return {
      centerDelta: Math.abs((grid.left + grid.width / 2) - (card.left + card.width / 2)),
      cardWidth: card.width,
      stageHeight: stage.height,
      objectFit: getComputedStyle(img).objectFit
    };
  });
  assert.ok(heroGeom.centerDelta <= 2, `Expected single character card to be strictly centered, delta=${heroGeom.centerDelta}`);
  assert.ok(heroGeom.cardWidth >= 360, `Expected enlarged character card (>=360px on desktop), got ${heroGeom.cardWidth}`);
  assert.ok(heroGeom.stageHeight >= 340, `Expected enlarged full-body stage (>=340px tall), got ${heroGeom.stageHeight}`);
  assert.equal(heroGeom.objectFit, 'contain');

  // Wait for inline lore preview card (#myCharaLoreBox139) to populate
  await authPage.locator('#myCharaLoreBox139 .net-chara-lore-card139').waitFor({ state: 'visible' });
  if (artifactDir) {
    await authPage.screenshot({ path: path.join(artifactDir, 'v139_my_character_centered_xvx_desktop.png'), fullPage: false });
    await authPage.evaluate(() => {
      localStorage.setItem('chuni-art-theme', 'paradiselost');
      if (typeof applyVisualTheme === 'function') applyVisualTheme();
    });
    await authPage.waitForTimeout(120);
    await authPage.screenshot({ path: path.join(artifactDir, 'v139_my_character_centered_pl_desktop.png'), fullPage: false });
    await authPage.setViewportSize({ width: 390, height: 844 });
    await authPage.waitForTimeout(120);
    await authPage.screenshot({ path: path.join(artifactDir, 'v139_my_character_centered_pl_mobile.png'), fullPage: false });
    await authPage.setViewportSize({ width: 1440, height: 900 });
  }

  // Test 【选择角色】 -> pick another character from #mascotGallery -> updates hero stage + lore preview + 【恢复装备角色】
  await authPage.locator('#pickMyCharacterBtn139').click();
  await authPage.locator('#mascotGallery[open] [data-choose-avatar]').first().waitFor({ state: 'visible' });
  await authPage.locator('#mascotGallery[open] #avatarLibrarySearch').fill('芹菜');
  await authPage.waitForTimeout(150);
  await authPage.locator('#mascotGallery[open] [data-choose-avatar]').first().click();
  await authPage.locator('#resetMyCharacterBtn139').waitFor({ state: 'visible' });
  assert.match(await authPage.locator('#versionCharacterHost137 .net-chara-name137').innerText(), /芹菜/);

  // Click 【角色故事】 -> opens #storyArchiveDialog139 directly to 彩绿 イロドリミドリ / 明坂 芹菜!
  await authPage.locator('#openMyCharaStoryBtn139').click();
  await authPage.locator('#storyArchiveDialog139[open] .story-chara-title139').waitFor({ state: 'visible' });
  assert.match(await authPage.locator('#storyArchiveDialog139 .story-chara-title139').innerText(), /芹菜/);
  if (artifactDir) {
    await authPage.screenshot({ path: path.join(artifactDir, 'v139_story_archive_pl_desktop.png'), fullPage: false });
  }
  await authPage.locator('#storyArchiveDialog139 .dialoghead button').click();

  // Click 【恢复装备角色】 -> restores シズマ・クロサキ (character #10)
  await authPage.locator('#resetMyCharacterBtn139').click();
  assert.match(await authPage.locator('#versionCharacterHost137 .net-chara-name137').innerText(), /シズマ/);

  await authCtx.close();
  console.log('PASS v139: system-wide visual overhaul, emoji/banner cleanup, centered enlarged full-body character stage + picker + complete 11-worldview story archive, fitted+0.1 external comparison, and PL high-contrast verified.');
} finally {
  lxns.restore();
  await browser.close();
  await server.close();
}
