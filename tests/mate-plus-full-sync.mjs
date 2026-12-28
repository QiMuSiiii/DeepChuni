import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';
import app from '../worker/index.js';

const STAND_IN_WEBP = 'src/assets/characters/character-11460.webp';

const mockR2 = {
  async get(key) {
    if (!key.startsWith('public-assets/')) return null;
    const buf = fs.readFileSync(STAND_IN_WEBP);
    return {
      httpMetadata: { contentType: 'image/webp' },
      async arrayBuffer() { return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength); }
    };
  },
  async head() { return null; },
  async put() {}
};

const server = await previewServer({
  app,
  overrides: { SOCIAL_IMAGES: mockR2 }
});

try {
  // 1. Verify Avatar Catalog: MATE PLUS series, R2 flags, backfilled gameIds & art-mate-plus-logo
  const avRes = await fetch(server.url + '/api/avatars?v=244');
  assert.equal(avRes.status, 200);
  const avData = await avRes.json();
  const matePlusAvs = avData.avatars.filter(a => a.series === 'chunithm-mate-plus' && a.seriesName === 'MATE PLUS');
  assert.ok(matePlusAvs.length >= 20, `expected >=20 MATE PLUS series avatars, got ${matePlusAvs.length}`);
  for (const mustId of ['sega-chunithm-mate-m_21', 'sega-chunithm-mate-m_26', 'mateplus-kaguya-1', 'mateplus-kaguya-3', 'mateplus-karameru-1', 'mateplus-karameru-3', 'character-26801']) {
    const hit = avData.avatars.find(a => a.id === mustId);
    assert.ok(hit, `Missing avatar ${mustId}`);
    assert.equal(hit.r2V244, 1, `${mustId} must have r2V244=1`);
    const imgRes = await fetch(`${server.url}/theme/${encodeURIComponent(mustId)}?mid=1`);
    assert.equal(imgRes.status, 200, `R2 mid route failed for ${mustId}`);
  }
  assert.equal(avData.avatars.find(a => a.id === 'sega-chunithm-mate-m_20')?.gameId, 26800);
  assert.equal(avData.avatars.find(a => a.id === 'mate244-pmaru-1')?.gameId, 26310);
  assert.equal(avData.avatars.find(a => a.id === 'mate244-layla')?.gameId, 26920);

  const logoRes = await fetch(server.url + '/theme/art-mate-plus-logo');
  assert.equal(logoRes.status, 200);
  assert.equal(logoRes.headers.get('content-type'), 'image/webp');

  // 2. Verify Stories (full 8-episode アカネ様 translation + MATE PLUS profiles), Song Intel, Maps & Trophies
  const stIdx = await (await fetch(server.url + '/asset/chunithm-story-index')).json();
  const akaneIdx = stIdx.characters.find(c => c.key === 'chunithm-mate/m_20');
  assert.ok(akaneIdx && akaneIdx.epCount === 8, `Expected 8 translated episodes for アカネ様, got ${akaneIdx?.epCount}`);
  for (let n = 21; n <= 26; n++) {
    const mHit = stIdx.characters.find(c => c.key === `chunithm-mate/m_${n}`);
    assert.ok(mHit && mHit.epCount >= 1 && mHit.nameCn, `Missing story profile for m_${n}`);
  }

  const intelIdx = await (await fetch(server.url + '/asset/song-intel-index158')).json();
  for (const sid of [3096, 3109, 3114, 3115, 3116, 3131, 3188, 3195]) {
    const item = intelIdx.items.find(x => x.id === sid);
    assert.ok(item, `Missing song intel index item for #${sid}`);
    assert.equal(item.d, '2026-12-10');
  }
  const outrageIntel = intelIdx.items.find(x => x.id === 2869);
  assert.equal(outrageIntel?.d, '2025-10-02', 'OUTRAGE song-intel index date must be JP 2025-10-02');
  const outrageChunk = await (await fetch(server.url + `/asset/song-intel-chunk158-${2869 % 20}`)).json();
  assert.equal(outrageChunk['2869']?.meta?.added, '2025-10-02');

  const tg = await (await fetch(server.url + '/asset/trophy-guide158')).json();
  for (const tn of ['八千年分お願いがあるんだ　いいかな？', 'ありふれてる好きな物にずっとまみれて', 'Over the Rainbow †Mate PLUS†']) {
    assert.ok(tg.items.some(x => x.n === tn), `Missing MATE PLUS trophy: ${tn}`);
  }
  assert.ok((tg.characterRule?.eligible?.['150'] || []).includes('神城 千華'), 'Missing MATE PLUS eligible character: 神城 千華');

  // 3. Strict JP release dates in Open API & JP Catalog while CN availability remains intact
  const open2869 = await (await fetch(server.url + '/api/v1/songs/2869')).json();
  assert.equal(open2869.song?.releaseDate, '2025-10-02', 'Open API /api/v1/songs/2869 must return JP debut 2025-10-02');
  const open3 = await (await fetch(server.url + '/api/v1/songs/3')).json();
  assert.equal(open3.song?.releaseDate, '2015-07-16', 'Open API /api/v1/songs/3 must return JP debut 2015-07-16');

  // 4. Verify RinNET / ShiroNet normalizeRinnetPayload resolves MATE PLUS (25500) songs
  {
    const jpCat255 = await (await fetch(server.url + '/api/catalog/query?region=jp&constantVersion=25500')).json();
    const vmSrc = [
      fs.readFileSync('src/domain.js', 'utf8'),
      'const CATALOG = ' + fs.readFileSync('src/catalog-24000.json', 'utf8') + ';',
      'const DELETED_SONGS_JP = ' + fs.readFileSync('src/deleted-songs-jp.json', 'utf8') + ';',
      'const AVATAR_CATALOG = ' + fs.readFileSync('src/avatar-catalog.json', 'utf8') + ';',
      'const OWNED_TROPHY_CATALOG109 = ' + fs.readFileSync('src/trophy-catalog109.json', 'utf8') + ';',
      'const PROFILE_TROPHIES = ' + fs.readFileSync('src/profile-trophies.json', 'utf8') + ';',
      'class AppError extends Error { constructor(m,s=400,c="ERR"){super(m);this.status=s;this.code=c;} }',
      fs.readFileSync('src/score-server.js', 'utf8'),
      fs.readFileSync('src/rinnet-server.js', 'utf8')
    ].join('\n');
    const sb = vm.createContext({ console, Math, Date, Map, Set, URL, TextEncoder, TextDecoder });
    vm.runInContext(vmSrc + '\nglobalThis.__rin = { normalizeRinnetPayload, matchAvatarByCharacterId };', sb);
    const rinNorm = sb.__rin.normalizeRinnetPayload({
      userId: '12345678901234567890',
      userData: { userName: 'RIN_MP', playerRating: 1680, level: 50, characterId: 999991 },
      scores: [
        { musicId: 3115, level: 4, scoreMax: 1009500, isFullCombo: true, isAllJustice: true },
        { musicId: 3195, level: 3, scoreMax: 1008700, isFullCombo: true, isAllJustice: false }
      ],
      characters: [{ characterId: 26800, level: 30 }],
      recents: []
    }, {}, 'rinnet', jpCat255);
    assert.equal(rinNorm.meta.version, 25500);
    assert.equal(rinNorm.scores.length, 2);
    assert.equal(rinNorm.scores.find(s => s.id === 3115)?.song_name, 'Ex-Otogibanashi (Anime ver.)');
    assert.equal(rinNorm.scores.find(s => s.id === 3195)?.song_name, 'RiZiNG ENERZY -Overclock-');
    const matchedByName = sb.__rin.matchAvatarByCharacterId({ player: { character: { id: 999991, name: '神城 千華' } } });
    assert.equal(matchedByName?.id, 'sega-chunithm-mate-m_21');
  }

  // 5. Playwright End-to-End: Register user -> test Direct Sync, Manual Score, MuNET JSON & CSV MATE PLUS imports + Zero-Wrap & Dark Boards
  const browser = await chromium.launch({
    channel: process.env.CHROMIUM_CHANNEL || (process.platform === 'win32' ? 'chrome' : undefined),
    headless: true
  });
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'zh-CN' });
    const page = await ctx.newPage();
    const pageErrors = [];
    page.on('pageerror', e => pageErrors.push(e.message));
    await page.goto(server.url, { waitUntil: 'networkidle' });

    const apiChecks = await page.evaluate(async () => {
      const reg = await api('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ username: 'mp346tester', password: 'Password123!', display_name: 'MP346' })
      });
      siteUser = reg.user;

      // 5a. Direct Sync (region: jp) with MATE PLUS songs + equipped MATE PLUS character by name
      const ds = await api('/api/direct-sync/push', {
        method: 'POST',
        body: JSON.stringify({
          mode: 'bookmarklet-jp',
          region: 'jp',
          player: { name: 'MP直连', rating: 16.85, rating_possession: 'rainbow', character: { name: 'かぐや', level: 18 } },
          scores: [
            { title: 'Ex-Otogibanashi (Anime ver.)', level_index: 4, score: 1009550, full_combo: 'alljustice' },
            { title: 'RiZiNG ENERZY -Overclock-', level_index: 3, score: 1008900, full_combo: 'fullcombo' },
            { title: 'QUATTUORUX', level_index: 3, score: 1008200 },
            { title: 'クローバー♧クラブ -C♧C-', level_index: 3, score: 1008000 },
            { title: '金の聖夜霜雪に朽ちて', level_index: 3, score: 1008000 },
            { title: 'ムリムリ進化論', level_index: 3, score: 1008000 },
            { title: 'デンパラダイム', level_index: 4, score: 1008000 }
          ],
          characters: [{ name: 'かぐや', level: 18 }]
        })
      });

      const dsSrc = ds?.sourceId ? await api('/api/sources/' + ds.sourceId) : null;

      // 5b. Manual score entry on MATE PLUS #3115 ULTIMA
      const ms = await api('/api/manual-scores', {
        method: 'POST',
        body: JSON.stringify({ id: 3115, level_index: 4, score: 1009800, full_combo: 'alljustice' })
      });

      // 5c. MuNET-style JSON file import containing MATE PLUS 25500 charts + WE #8336
      const munetJson = JSON.stringify({
        userData: { userName: 'MuNET_MP', playerRating: 1705, charaIllustId: 27010, characterName: '神城 千華' },
        userMusicDetailList: [
          { musicId: 3115, level: 3, scoreMax: 1009600, isFullCombo: true, isAllJustice: true },
          { musicId: 3115, level: 4, scoreMax: 1009400, isFullCombo: true, isAllJustice: false },
          { musicId: 3195, level: 3, scoreMax: 1008500, isFullCombo: false, isAllJustice: false },
          { musicId: 3096, level: 3, scoreMax: 1009100, isFullCombo: true, isAllJustice: false },
          { musicId: 8336, level: 5, scoreMax: 1007800, isFullCombo: true, isAllJustice: false }
        ]
      });
      await importScoreJSON(new File([munetJson], 'munet-mp.json', { type: 'application/json' }), munetJson);
      const reviewText = document.querySelector('#importReviewDialog')?.textContent || '';
      document.querySelector('#confirmFileImport')?.click();
      await new Promise(r => setTimeout(r, 450));

      // 5d. ID-CSV import containing MATE PLUS #3109 & #3115
      const csvText = 'id,level_index,score,full_combo\n3109,3,1009300,alljustice\n3115,4,1009700,alljustice\n';
      await importScoreCSV(new File([csvText], 'mp.csv', { type: 'text/csv' }), csvText);
      const csvReviewText = document.querySelector('#importReviewDialog')?.textContent || '';
      document.querySelector('#cancelFileImport')?.click();

      return {
        dsMatchedCount: ds?.totalCharts || 0,
        dsAvatar: dsSrc?.preferences?.avatar || '',
        dsJsonCat: dsSrc?.jsonCatalog || dsSrc?.meta?.jsonCatalog || '',
        dsMateRating: dsSrc?.meta?.mateRating ?? null,
        dsCnOp: dsSrc?.meta?.cnOp ?? null,
        msCount: ms?.scores?.length || 0,
        reviewText,
        csvReviewText,
        activeRegion: libraryRegion,
        activeConstVer: constantVersion,
        savedScoresLen: current?.scores?.length || 0,
        savedAvatar: current?.preferences?.avatar || ''
      };
    });

    assert.equal(apiChecks.dsMatchedCount, 7, 'Direct Sync must match the new songs and the added ULTIMA');
    assert.equal(apiChecks.dsAvatar, 'mateplus-kaguya-1', 'Direct Sync must auto-equip MATE PLUS character by name');
    assert.equal(apiChecks.dsJsonCat, 'jp');
    assert.ok(Number.isFinite(apiChecks.dsMateRating) && apiChecks.dsMateRating > 0, 'JP Direct Sync must compute MATE PLUS mateRating');
    assert.equal(apiChecks.dsCnOp, null, 'JP Direct Sync must not store bogus CN 24500 cnOp=0');
    assert.equal(apiChecks.msCount, 1, 'Manual score submission must accept MATE PLUS 25500 chart');
    assert.ok(apiChecks.reviewText.includes('日服曲库 · MATE PLUS'), `Expected MATE PLUS in JSON review dialog, got: ${apiChecks.reviewText}`);
    assert.ok(apiChecks.reviewText.includes('0跳过记录'), `Expected 0 skipped MATE PLUS records: ${apiChecks.reviewText}`);
    assert.ok(apiChecks.csvReviewText.includes('日服曲库 · MATE PLUS'), `Expected MATE PLUS in CSV review dialog, got: ${apiChecks.csvReviewText}`);
    assert.equal(apiChecks.activeRegion, 'jp');
    assert.equal(apiChecks.activeConstVer, 25500);
    assert.equal(apiChecks.savedScoresLen, 5);
    assert.equal(apiChecks.savedAvatar, 'sega-chunithm-mate-m_21', 'JSON import must auto-equip MATE PLUS character via userData.characterName');

    // 6. Verify UI zero-wrap (#recordsOptions88 > summary, .b50-stat-summary @ 320px) & Dark Theme bright prestige cards
    await page.setViewportSize({ width: 320, height: 568 });
    await page.locator('[data-tab="records"]').click();
    await page.locator('[data-record-view="b50"]').click();
    await page.waitForFunction(() => !!queryCatalog && !queryBusy && !document.querySelector('#viewNote')?.hidden);
    const b50Metrics320 = await page.evaluate(() => {
      const b50Bar = document.querySelector('#viewNote .b50-stat-summary');
      const docOvf = document.documentElement.scrollWidth - document.documentElement.clientWidth;
      const barOvf = b50Bar ? (b50Bar.scrollWidth - b50Bar.clientWidth) : 0;
      const barH = b50Bar ? b50Bar.getBoundingClientRect().height : 0;
      return { docOvf, barOvf, barH };
    });
    assert.ok(b50Metrics320.docOvf <= 1, `Expected 0px doc overflow at 320x568 B50 view, got ${b50Metrics320.docOvf}px`);
    assert.ok(b50Metrics320.barOvf <= 1, `Expected 0px .b50-stat-summary overflow at 320x568, got ${b50Metrics320.barOvf}px`);
    assert.ok(b50Metrics320.barH > 0 && b50Metrics320.barH <= 40, `Expected single-line .b50-stat-summary at 320x568, got h=${b50Metrics320.barH}px`);

    await page.setViewportSize({ width: 360, height: 800 });
    const uiMetrics = await page.evaluate(async () => {
      libraryRegion = 'jp_all';
      goto('records');
      render();
      const sum = document.querySelector('#recordsOptions88 > summary');
      const sumRect = sum?.getBoundingClientRect();
      const sumWhiteSpace = sum ? getComputedStyle(sum).whiteSpace : '';

      goto('profile');
      if (typeof window.ensureCss198 === 'function') await window.ensureCss198('clean', 'cleanUiCss198');
      document.documentElement.dataset.uiStyle = 'clean';
      document.body.dataset.uiStyle = 'clean';
      document.documentElement.dataset.cleanScheme = 'dark';
      document.body.dataset.cleanScheme = 'dark';
      const card = document.querySelector('.player-home.compact-profile');
      if (card) {
        card.classList.remove('possession-none', 'possession-silver', 'possession-platina', 'possession-rainbow');
        card.classList.add('possession-gold');
      }
      const probePurple = document.createElement('span');
      probePurple.className = 'rating-tone rating-purple';
      card?.appendChild(probePurple);
      const cleanDarkGoldBg = card ? getComputedStyle(card).backgroundImage : '';
      const cleanDarkGoldInk = card ? getComputedStyle(card.querySelector('.profile-top') || card).color : '';
      const cleanDarkPurpleTone = getComputedStyle(probePurple).color;

      delete document.documentElement.dataset.uiStyle;
      delete document.body.dataset.uiStyle;
      delete document.documentElement.dataset.cleanScheme;
      delete document.body.dataset.cleanScheme;
      document.body.dataset.artTheme = 'paradiselost';
      const plGoldBg = card ? getComputedStyle(card).backgroundImage : '';
      const plGoldInk = card ? getComputedStyle(card.querySelector('.compact-name h2') || card).color : '';
      const plPurpleTone = getComputedStyle(probePurple).color;
      // The imports above still redraw the page now and then, which applies the stored theme and replaces the
      // card. So choose the theme the way the site does, and look the card up again once its styles are in.
      localStorage.setItem('chuni-art-theme', 'star');
      applyVisualTheme();
      await window.ensureThemeCss198('star');
      const starCard = document.querySelector('.player-home.compact-profile');
      starCard?.classList.remove('possession-none', 'possession-silver', 'possession-platina', 'possession-rainbow');
      starCard?.classList.add('possession-gold');
      starCard?.appendChild(probePurple);
      const starPurpleTone = getComputedStyle(probePurple).color;
      probePurple.remove();
      localStorage.removeItem('chuni-art-theme');

      return {
        sumText: sum?.textContent || '',
        sumH: sumRect?.height || 0,
        sumWhiteSpace,
        cleanDarkGoldBg,
        cleanDarkGoldInk,
        cleanDarkPurpleTone,
        plGoldBg,
        plGoldInk,
        plPurpleTone,
        starPurpleTone
      };
    });

    assert.equal(uiMetrics.sumWhiteSpace, 'nowrap', '#recordsOptions88 > summary must enforce nowrap');
    assert.ok(uiMetrics.sumH > 0 && uiMetrics.sumH <= 42, `Expected single-line summary height <=42px, got ${uiMetrics.sumH}px (${uiMetrics.sumText})`);
    assert.ok(uiMetrics.cleanDarkGoldBg.includes('214, 157, 0') || uiMetrics.cleanDarkGoldBg.includes('255, 243, 107'), `Clean Dark gold board must match bright light gold card: ${uiMetrics.cleanDarkGoldBg}`);
    assert.ok(['rgb(33, 37, 41)', 'rgb(73, 80, 87)', 'rgb(56, 30, 0)', 'rgb(61, 34, 0)'].includes(uiMetrics.cleanDarkGoldInk), `Clean Dark gold board text must be crisp dark ink: ${uiMetrics.cleanDarkGoldInk}`);
    assert.equal(uiMetrics.cleanDarkPurpleTone, 'rgb(107, 33, 168)', 'Clean Dark colored board purple rating tone must be dark plum');
    assert.ok(uiMetrics.plGoldBg.includes('214, 157, 0') || uiMetrics.plGoldBg.includes('255, 243, 107'), `Classic Dark gold board must match bright light gold card: ${uiMetrics.plGoldBg}`);
    assert.equal(uiMetrics.plGoldInk, 'rgb(56, 30, 0)', 'Classic Dark gold board name text must be crisp dark bronze ink');
    assert.equal(uiMetrics.plPurpleTone, 'rgb(88, 28, 135)', 'Paradise Lost colored board purple rating tone must be dark plum');
    assert.equal(uiMetrics.starPurpleTone, 'rgb(88, 28, 135)', 'Star colored board purple rating tone must be dark plum');

    // v347: Single-row 曲库 + 定数版本 + 含删除曲 (zero extra line wrap) & equal-width 多源 · 单源 vs 管理数据源 across viewports & skins
    for (const [vw, vh] of [[320, 568], [360, 800], [375, 812], [390, 844], [812, 375], [768, 1024], [1024, 768], [1440, 900]]) {
      await page.setViewportSize({ width: vw, height: vh });
      for (const skin of ['classic', 'clean']) {
        const layout347 = await page.evaluate(async ({ isMobile, skinMode }) => {
          document.body.dataset.artTheme = 'xvx';
          if (skinMode === 'clean') {
            if (typeof window.ensureCss198 === 'function') await window.ensureCss198('clean', 'cleanUiCss198');
            document.documentElement.dataset.uiStyle = 'clean';
            document.body.dataset.uiStyle = 'clean';
          } else {
            delete document.documentElement.dataset.uiStyle;
            delete document.body.dataset.uiStyle;
          }
          siteUser = { id: 'u-test-347', username: 'tester347', displayName: 'Tester347' };
          cloudSources = [
            { id: 's1', provider: 'lxns', label: '落雪', isPrimary: true, recordCount: 120 },
            { id: 's2', provider: 'json', label: 'MuNET', isPrimary: false, recordCount: 80 }
          ];
          libraryRegion = 'cn';
          goto('profile');
          render();
          const fold = document.getElementById('recordsOptions88');
          if (isMobile && fold && !fold.open) fold.open = true;
          const lib = document.getElementById('libraryRegion')?.getBoundingClientRect();
          const ver = document.getElementById('constantVersion')?.getBoundingClientRect();
          const del = document.getElementById('includeDeletedWrap164')?.getBoundingClientRect();
          const mgr = document.getElementById('homeQuickManageBtn226')?.getBoundingClientRect();
          const homeBar = document.getElementById('homeSourceBar226');
          const combinedChip = homeBar?.querySelector('.hsb-chip226[data-home-switch226="combined"]');
          const manualChip = homeBar?.querySelector('.hsb-chip226[data-home-switch226="manual"]');
          const rCombined = combinedChip?.getBoundingClientRect();
          const rManual = manualChip?.getBoundingClientRect();
          const legacyIds = ['mergeControlWrap105', 'mergeStrategy105', 'accountMergeStrategy351', 'pureCnToggle105', 'allScoresModeBtn164', 'scoreScopeWrap164'];
          const legacyPresent = legacyIds.filter(id => document.getElementById(id));
          document.getElementById('homeQuickManageBtn226')?.click();
          const manageDialog = document.getElementById('siteAccountDialog');
          const acctLegacyMergeOpts = document.querySelectorAll('#siteAccountBody [data-merge-opt351]').length;
          const planEntry = [...document.querySelectorAll('#siteAccountBody button')].find(b => b.textContent.trim() === '综合设置');
          if (planEntry) planEntry.click();
          const planDialog = document.getElementById('sourcePlanDialog');
          const modeBtns = [...(planDialog?.querySelectorAll('[data-plan-mode]') || [])];
          const planModeTexts = modeBtns.map(b => b.textContent.trim());
          const planModeActiveBefore = modeBtns.map(b => b.classList.contains('is-active'));
          const planModeBefore = modeBtns.map(b => b.getAttribute('aria-pressed'));
          const fillBtn = modeBtns.find(b => b.dataset.planMode === 'primary_fill');
          if (fillBtn) fillBtn.click();
          const planModeActiveAfter = modeBtns.map(b => b.classList.contains('is-active'));
          const planModeAfter = modeBtns.map(b => b.getAttribute('aria-pressed'));
          const planBody = planDialog?.querySelector('.insight-body');
          const planDialogOvf = Math.max(
            planDialog ? planDialog.scrollWidth - planDialog.clientWidth : 999,
            planBody ? planBody.scrollWidth - planBody.clientWidth : 999
          );
          const openDocOvf = document.documentElement.scrollWidth - window.innerWidth;
          const planOpen = Boolean(planDialog?.open);
          planDialog?.close();
          manageDialog?.close();
          const ov = document.documentElement.scrollWidth - window.innerWidth;
          siteUser = null;
          cloudSources = [];
          render();
          return {
            ov,
            libTop: Math.round(lib?.top || 0), libBottom: Math.round(lib?.bottom || 0),
            verTop: Math.round(ver?.top || 0), verBottom: Math.round(ver?.bottom || 0), verRight: Math.round(ver?.right || 0),
            delTop: Math.round(del?.top || 0), delBottom: Math.round(del?.bottom || 0), delLeft: Math.round(del?.left || 0),
            mgrW: Math.round(mgr?.width || 0),
            homeCombinedText: combinedChip?.querySelector('.hsb-chip-txt226')?.textContent?.trim() || '',
            homeManualText: manualChip?.querySelector('.hsb-chip-txt226')?.textContent?.trim() || '',
            homeChipsSameRow: Boolean(rCombined && rManual && Math.abs((rCombined.top + rCombined.height / 2) - (rManual.top + rManual.height / 2)) <= 2),
            homeChipsSameList: Boolean(combinedChip && manualChip && combinedChip.parentElement === manualChip.parentElement),
            legacyPresent,
            acctLegacyMergeOpts,
            planEntryFound: Boolean(planEntry),
            planOpen,
            planModeTexts,
            planModeActiveBefore,
            planModeBefore,
            planModeActiveAfter,
            planModeAfter,
            planDialogOvf,
            openDocOvf
          };
        }, { isMobile: vw <= 760, skinMode: skin });
        assert.ok(layout347.ov <= 1, `Zero overflow at ${vw}x${vh} (${skin}), got ${layout347.ov}px`);
        assert.ok(
          Math.abs(layout347.libBottom - layout347.verBottom) <= 3 &&
          Math.abs(layout347.delBottom - layout347.verBottom) <= 4 &&
          layout347.delLeft >= layout347.verRight - 2,
          `曲库 / 定数版本 / 含删除曲 must stay on one single row at ${vw}x${vh} (${skin}): ${JSON.stringify(layout347)}`
        );
        assert.ok(layout347.mgrW >= 78, `管理数据源 (${layout347.mgrW}px) must stay readable at ${vw}x${vh} (${skin})`);
        assert.equal(layout347.homeCombinedText, '综合', `Homepage source bar must show 综合 chip at ${vw}x${vh} (${skin})`);
        assert.equal(layout347.homeManualText, '手动成绩', `Homepage source bar must show 手动成绩 chip at ${vw}x${vh} (${skin})`);
        assert.equal(layout347.homeChipsSameRow, true, `综合 and 手动成绩 chips must sit on one row at ${vw}x${vh} (${skin}): ${JSON.stringify(layout347)}`);
        assert.equal(layout347.homeChipsSameList, true, `综合 and 手动成绩 chips must be listed together at ${vw}x${vh} (${skin})`);
        assert.deepEqual(layout347.legacyPresent, [], `Legacy account-merge / 仅落雪/水鱼 switches must not exist at ${vw}x${vh} (${skin}): ${JSON.stringify(layout347.legacyPresent)}`);
        assert.equal(layout347.acctLegacyMergeOpts, 0, `管理数据源 must not contain legacy merge options at ${vw}x${vh} (${skin})`);
        assert.equal(layout347.planEntryFound, true, `管理数据源 must expose 综合设置 entry at ${vw}x${vh} (${skin})`);
        assert.equal(layout347.planOpen, true, `综合设置 must open #sourcePlanDialog at ${vw}x${vh} (${skin})`);
        assert.deepEqual(layout347.planModeTexts, ['最优', '补全'], `综合设置 must expose 最优/补全 toggle at ${vw}x${vh} (${skin}): ${JSON.stringify(layout347.planModeTexts)}`);
        assert.deepEqual(layout347.planModeActiveBefore, [true, false], `最优 must be active by default at ${vw}x${vh} (${skin}): ${JSON.stringify(layout347)}`);
        assert.deepEqual(layout347.planModeBefore, ['true', 'false'], `最优 aria-pressed must be true by default at ${vw}x${vh} (${skin})`);
        assert.deepEqual(layout347.planModeActiveAfter, [false, true], `Clicking 补全 must switch active mode at ${vw}x${vh} (${skin}): ${JSON.stringify(layout347)}`);
        assert.deepEqual(layout347.planModeAfter, ['false', 'true'], `Clicking 补全 must update aria-pressed at ${vw}x${vh} (${skin})`);
        assert.ok(layout347.planDialogOvf <= 1, `综合设置 dialog must not overflow at ${vw}x${vh} (${skin}): ${JSON.stringify(layout347)}`);
        assert.ok(layout347.openDocOvf <= 1, `Zero overflow while 综合设置 dialog is open at ${vw}x${vh} (${skin}), got ${layout347.openDocOvf}px`);
      }
    }

    assert.deepEqual(pageErrors, [], `Unexpected page errors: ${pageErrors.join('; ')}`);
    console.log('PASS mate-plus-full-sync');
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
