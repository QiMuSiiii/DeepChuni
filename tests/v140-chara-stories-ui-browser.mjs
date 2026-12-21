import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import app from '../worker/index.js';
import { previewServer } from './preview-server.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');

const server = await previewServer({ app });
server.env.PUBLIC_ORIGIN = server.url;
const browser = await chromium.launch({ channel: 'chrome', headless: true });

try {
  // Seed song leaderboard entries across boards with SSS (1,008,467) and SSS+ (1,009,500)
  const nowSeed = Date.now();
  await server.DB.prepare('CREATE TABLE IF NOT EXISTS leaderboard_charts107(source_id TEXT NOT NULL,song_id INTEGER NOT NULL,difficulty INTEGER NOT NULL,score INTEGER NOT NULL,lamp TEXT NOT NULL DEFAULT \'\',PRIMARY KEY(source_id,song_id,difficulty))').run();
  for (const [idx, board, sc] of [
    [1, 'gold', 1008467],
    [2, 'rainbow', 1008197],
    [3, 'none', 1008060],
    [4, 'platina', 1009500]
  ]) {
    const uid = crypto.randomUUID(), sid = crypto.randomUUID();
    const meta = {
      player: { name: 'V140_P' + idx, rating: 16.8, rating_possession: board === 'none' ? 'normal' : board, level: 50, characterId: 480, characterLevel: 60 },
      cnRating: 16.8, cnOp: 115000, cnOpMax: 117390, cnOpPct: 97.96, scoreCount: 800, partial: false
    };
    const payload = { player: { name: 'V140_P' + idx, rating: 16.8 }, scores: [{ id: 2652, level_index: 3, score: sc, full_combo: 'alljustice' }], partial: false };
    await server.DB.prepare('INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at,active_source_id) VALUES(?,?,?,?,?,?,?)').bind(uid, 'v140_u' + idx, 'V140_P' + idx, '00', '00', nowSeed, sid).run();
    await server.DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,summary_meta,source_tag,sample_eligible,synced_at,preferences) VALUES(?,?,'lxns','oauth',?,?,?,?,'cn_arcade',1,?,?)").bind(sid, uid, String(300000 + idx), '00:00', JSON.stringify(payload), JSON.stringify(meta), nowSeed, JSON.stringify({ board, avatar: 'character-480' })).run();
    await server.DB.prepare('INSERT OR REPLACE INTO leaderboard_charts107(source_id,song_id,difficulty,score,lamp) VALUES(?,?,?,?,?)').bind(sid, 2652, 3, sc, 'alljustice').run();
  }

  // 1. Verify Story Index API: Nanami Aoi (ca27 & p10) has 11-episode story, and 大肥鹅 is strictly isolated in siteOriginals (not in 657 official characters or 11 worldviews)
  const storyIdxRes = await fetch(`${server.url}/asset/chunithm-story-index`);
  assert.equal(storyIdxRes.status, 200);
  const storyIdx = await storyIdxRes.json();
  assert.equal(storyIdx.worldviews.length, 11, 'Official CHUNITHM worldviews must remain strictly 11');
  assert.equal(storyIdx.characters.length, 666, 'Official SEGA CHUNITHM characters must remain strictly 666');
  assert.ok(storyIdx.stories.length > 300, `Expected significantly expanded translated story count (>300), got ${storyIdx.stories.length}`);

  const aoiVariant = storyIdx.characters.find(c => c.key === 'chunithm/p10');
  assert.ok(aoiVariant && aoiVariant.storyId, 'Expected 七海 あおい／夢の合わさる場所で (chunithm/p10) to resolve to a translated storyId');
  assert.equal(aoiVariant.epCount, 11);

  assert.ok(Array.isArray(storyIdx.siteOriginals) && storyIdx.siteOriginals.length >= 1, 'Expected siteOriginals array for 大肥鹅');
  const whalpenOrig = storyIdx.siteOriginals.find(o => o.id === 'deepchuni/whalpen');
  assert.ok(whalpenOrig, 'Expected deepchuni/whalpen in siteOriginals');
  assert.equal(whalpenOrig.author, 'DeepChuni');
  assert.equal(storyIdx.characters.some(c => c.id === 'deepchuni/whalpen' || c.nameCn === '大肥鹅'), false, '大肥鹅 must NOT be mixed into official CHUNITHM characters');

  const origShardRes = await fetch(`${server.url}/asset/chunithm-stories-deepchuni-original`);
  assert.equal(origShardRes.status, 200);
  const origShard = await origShardRes.json();
  assert.equal(origShard.stories?.['deepchuni/whalpen']?.author, 'DeepChuni');
  assert.equal(origShard.stories?.['deepchuni/whalpen']?.episodes?.length, 6);

  // 2. Mobile 390x844 UI & Interaction Regression Checks
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const pageErrors = [];
  page.on('pageerror', e => pageErrors.push(e.message));

  await page.goto(server.url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => typeof current !== 'undefined' && Boolean(current && catalog && !queryBusy));

  // A. Check OP% zero text-stroke (fixes hollow 97.95% bug) on the expanded records OP console
  await page.evaluate(() => localStorage.setItem('chuni-op-console-open', '1'));
  await page.locator('[data-tab="records"]').click();
  await page.locator('#achievementConsole .op-result strong.op-pct-tone128').waitFor({ state: 'visible' });
  const opStroke = await page.locator('#achievementConsole .op-result strong.op-pct-tone128').evaluate(el => {
    el.className = 'op-pct-tone128 op-tone-platina';
    el.dataset.opTier = 'platina';
    const cs = getComputedStyle(el);
    return { strokeWidth: cs.webkitTextStrokeWidth, textShadow: cs.textShadow, bgImage: cs.backgroundImage };
  });
  assert.equal(opStroke.strokeWidth, '0px', `Expected 0px text-stroke on OP%, got ${opStroke.strokeWidth}`);
  assert.equal(opStroke.textShadow, 'none');

  // B. Check Compact 2-Column Toolbox on mobile 390px
  await page.locator('[data-tab="profile"]').click();
  await page.locator('#openToolboxBtn').click();
  await page.locator('#toolboxDialog[open] .toolbox-grid').waitFor({ state: 'visible' });
  const toolboxMetrics = await page.evaluate(() => {
    const dlg = document.querySelector('#toolboxDialog');
    const grid = dlg.querySelector('.toolbox-grid');
    const firstItem = grid.querySelector('.toolbox-item');
    const cols = getComputedStyle(grid).gridTemplateColumns.trim().split(/\s+/).length;
    return {
      cols,
      itemMarginTop: getComputedStyle(firstItem).marginTop,
      dlgHeight: dlg.getBoundingClientRect().height,
      overflowX: dlg.scrollWidth - dlg.clientWidth
    };
  });
  assert.equal(toolboxMetrics.cols, 2, `Expected 2 columns per row in #toolboxDialog on mobile, got ${toolboxMetrics.cols}`);
  assert.equal(toolboxMetrics.itemMarginTop, '0px', 'Expected 0px margin-top on .toolbox-item');
  assert.ok(toolboxMetrics.dlgHeight < 700, `Expected compact toolbox dialog height < 700px (includes v174 experimental switch), got ${toolboxMetrics.dlgHeight}`);
  assert.ok(toolboxMetrics.overflowX <= 1);
  await page.evaluate(() => document.querySelector('#toolboxDialog').close());

  // C. Check Song Leaderboard SSS non-copper aurora gradient + zero stroke + micro-capsule
  await page.evaluate(() => window.openSongLeaderboard107?.(2652, 3));
  await page.locator('#leaderboardPage .lb-main-val107.tone-sss').first().waitFor({ state: 'visible' });
  const lbSssStyle = await page.locator('#leaderboardPage .lb-main-val107.tone-sss').first().evaluate(el => {
    const cs = getComputedStyle(el);
    const pill = el.parentElement.querySelector('small.lb-grade-pill139.tone-sss');
    return {
      strokeWidth: cs.webkitTextStrokeWidth,
      textShadow: cs.textShadow,
      bgImage: cs.backgroundImage,
      hasPill: Boolean(pill),
      pillRadius: pill ? getComputedStyle(pill).borderRadius : ''
    };
  });
  assert.equal(lbSssStyle.strokeWidth, '0px');
  assert.equal(lbSssStyle.textShadow, 'none');
  assert.equal(lbSssStyle.hasPill, true);

  // D. Check 【我的角色】 character-11300 (七海 あおい／夢の合わさる場所で): 1:1 stage no foot crop + story resolved!
  await page.evaluate(() => window.selectMyCharacterByAvatarId139('character-11300'));
  await page.locator('#versionCharacterHost137 .net-chara-img137').waitFor({ state: 'visible' });
  await page.waitForFunction(() => {
    const img = document.querySelector('#versionCharacterHost137 .net-chara-img137');
    return img && img.complete && img.naturalHeight > 0;
  });
  await page.waitForTimeout(120);
  const aoiStage = await page.evaluate(() => {
    const stage = document.querySelector('#versionCharacterHost137 .net-chara-stage137').getBoundingClientRect();
    const imgEl = document.querySelector('#versionCharacterHost137 .net-chara-img137');
    const imgRect = imgEl.getBoundingClientRect();
    const loreText = document.querySelector('#myCharaLoreBox139')?.innerText || '';
    return {
      stageH: stage.height,
      imgH: imgRect.height,
      bottomInsideStage: imgRect.bottom <= stage.bottom + 0.5,
      transform: imgEl.style.transform,
      loreText
    };
  });
  assert.equal(aoiStage.bottomInsideStage, true, `Expected .net-chara-img137 (${aoiStage.imgH}) to fit strictly inside 1:1 stage (${aoiStage.stageH})`);
  assert.match(aoiStage.loreText, /11 话/);

  // Open story archive from character-11300 -> verify 11 episodes of 七海 葵 + scroll non-overlap + rail height!
  await page.locator('#myCharaLoreBox139 [data-open-lore-target]').click();
  await page.locator('#storyArchiveDialog139[open] .story-ep-article139').waitFor({ state: 'visible' });
  const storyScrollCheck = await page.evaluate(() => {
    const dlg = document.querySelector('#storyArchiveDialog139');
    const head = dlg.querySelector('.story-dialoghead139');
    const rail = dlg.querySelector('.story-wv-rail139');
    const shell = dlg.querySelector('#storyShellBody139');
    const railHeightBeforeScroll = rail.getBoundingClientRect().height;
    shell.scrollTop = 650;
    const headRect = head.getBoundingClientRect();
    const epHead = dlg.querySelector('.story-ep-header139');
    const epPos = getComputedStyle(epHead).position;
    const topHit = document.elementFromPoint(headRect.left + 80, headRect.top + headRect.height / 2);
    return {
      railHeight: railHeightBeforeScroll,
      epPos,
      headOwnsTopHit: head.contains(topHit),
      bodyText: shell.innerText.slice(0, 400)
    };
  });
  assert.ok(storyScrollCheck.railHeight >= 28, `Expected .story-wv-rail139 height >= 28px, got ${storyScrollCheck.railHeight}`);
  assert.equal(storyScrollCheck.epPos, 'static', 'Episode header must be position: static, never hijacked by mobile sticky header');
  assert.equal(storyScrollCheck.headOwnsTopHit, true, 'Dialog header must remain unobstructed when scrolling story body');
  await page.evaluate(() => document.querySelector('#storyArchiveDialog139').close());

  // E. Check 大肥鹅 (avatar-blue-whale-reference) -> strictly DeepChuni site-original, Author: DeepChuni, NOT SEGA!
  await page.evaluate(() => window.selectMyCharacterByAvatarId139('avatar-blue-whale-reference'));
  await page.waitForFunction(() => {
    const t = document.querySelector('#myCharaLoreBox139')?.innerText || '';
    return t.includes('大肥鹅') && t.includes('DeepChuni');
  });
  const whalpenLoreText = await page.locator('#myCharaLoreBox139').innerText();
  assert.match(whalpenLoreText, /DeepChuni 站点原创虚构角色/);
  assert.match(whalpenLoreText, /非 CHUNITHM 官方角色/);
  assert.doesNotMatch(whalpenLoreText, /画师：\s*SEGA/);
  assert.doesNotMatch(whalpenLoreText, /10周年/);

  await page.locator('#myCharaLoreBox139 [data-open-lore-target]').click();
  await page.locator('#storyArchiveDialog139[open] .story-ep-article139').waitFor({ state: 'visible' });
  await page.waitForFunction(() => document.querySelector('#storyArchiveDialog139 [data-story-wv].is-active')?.dataset?.storyWv === 'other', null, { timeout: 10000 }).catch(() => {});
  const whalpenState = await page.evaluate(() => {
    const dlg = document.querySelector('#storyArchiveDialog139');
    const modeSwitch = dlg.querySelector('.story-mode-switch139');
    const activeWv = dlg.querySelector('[data-story-wv].is-active');
    const rosterItem = dlg.querySelector('[data-story-site-orig="deepchuni/whalpen"]');
    return {
      modeBtnCount: modeSwitch ? modeSwitch.querySelectorAll('button').length : 0,
      modeSwitchText: modeSwitch?.innerText || '',
      siteOrigModeBtnCount: dlg.querySelectorAll('[data-story-mode="site-original"]').length,
      activeWvId: activeWv?.dataset?.storyWv || '',
      activeWvText: activeWv?.innerText || '',
      rosterText: rosterItem?.innerText || '',
      epTabCount: dlg.querySelectorAll('.story-ep-tab139').length,
      readerText: dlg.innerText || ''
    };
  });
  assert.equal(whalpenState.siteOrigModeBtnCount, 0, 'Must NOT render standalone [data-story-mode="site-original"] button');
  assert.equal(whalpenState.modeBtnCount, 2, `Expected strictly 2 mode buttons in .story-mode-switch139, got ${whalpenState.modeBtnCount}`);
  assert.doesNotMatch(whalpenState.modeSwitchText, /站点原创/, 'Mode switch must not include standalone 站点原创 · 大肥鹅 button');
  assert.equal(whalpenState.activeWvId, 'other', `Expected 大肥鹅 to open under 特别收录与联动角色 (other), got ${whalpenState.activeWvId}`);
  assert.match(whalpenState.activeWvText, /特别收录/);
  assert.match(whalpenState.activeWvText, /6\s*篇/);
  assert.match(whalpenState.rosterText, /大肥鹅/);
  assert.match(whalpenState.rosterText, /DeepChuni\s*原创/);
  assert.match(whalpenState.rosterText, /6\s*章/);
  assert.equal(whalpenState.epTabCount, 6);
  assert.match(whalpenState.readerText, /作者：DeepChuni/);
  assert.match(whalpenState.readerText, /从数据深海浮上来的圆滚滚/);

  // Verify switching to another worldview hides 大肥鹅, then switching back to 特别收录与联动角色 lets user open 大肥鹅
  await page.locator('#storyArchiveDialog139 [data-story-wv="metaverse"]').click();
  await page.locator('#storyArchiveDialog139 [data-story-wv="metaverse"].is-active').waitFor({ state: 'visible' });
  assert.equal(await page.locator('#storyArchiveDialog139 [data-story-site-orig]').count(), 0);
  await page.locator('#storyArchiveDialog139 [data-story-wv="other"]').click();
  await page.locator('#storyArchiveDialog139 [data-story-wv="other"].is-active').waitFor({ state: 'visible' });
  await page.locator('#storyArchiveDialog139 [data-story-site-orig="deepchuni/whalpen"]').click();
  await page.waitForFunction(() => /作者：DeepChuni/.test(document.querySelector('#storyArchiveDialog139 .story-ep-article139')?.innerText || ''));
  assert.equal(await page.locator('#storyArchiveDialog139 .story-ep-tab139').count(), 6);

  // Verify searching Whalpen / DeepChuni finds and opens 大肥鹅
  await page.locator('#storyArchiveDialog139 [data-story-wv="metaverse"]').click();
  await page.locator('#storyArchiveDialog139 [data-story-wv="metaverse"].is-active').waitFor({ state: 'visible' });
  await page.locator('#storySearchInput139').fill('Whalpen');
  await page.waitForFunction(() => Boolean(document.querySelector('#storyArchiveDialog139 [data-story-site-orig="deepchuni/whalpen"]') && /作者：DeepChuni/.test(document.querySelector('#storyArchiveDialog139 .story-ep-article139')?.innerText || '')));
  assert.equal(await page.locator('#storyArchiveDialog139 .story-ep-tab139').count(), 6);

  assert.equal(pageErrors.length, 0, `Unexpected pageerrors: ${pageErrors.join('; ')}`);
  await ctx.close();
  console.log('PASS tests/v140-chara-stories-ui-browser.mjs');
} finally {
  await browser.close();
  await server.close();
}
