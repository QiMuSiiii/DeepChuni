import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';

const server = await previewServer();
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const headers = { Origin: server.url };

try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const reg = await ctx.request.post(server.url + '/api/auth/register', {
    headers,
    data: { username: 'scorecard_compact_tester', password: 'scorecard-compact-pass-123' }
  });
  assert.equal(reg.status(), 201);
  const { user } = await reg.json();
  const now = Date.now();
  const player = {
    name: 'DECK_TEST',
    friend_code: '1008899001122',
    rating: 17.42,
    rating_possession: 'rainbow',
    character: { id: 101, name: 'Test Chara', level: 50 },
    net: { board: 'rainbow', boardSource: 'profile', op: 118000, opPct: 99.39, lastPlay: '2026/12/12 11:00' }
  };
  const catRes = await ctx.request.get(server.url + '/api/catalog/query?region=cn&constantVersion=24527');
  assert.equal(catRes.status(), 200);
  const catJson = await catRes.json();
  const pickedSongs = catJson.songs.filter(s => Array.isArray(s.difficulties) && s.difficulties.some(d => d.difficulty === 3) && s.difficulties.some(d => d.difficulty === 2) && !s.difficulties.some(d => d.difficulty === 4)).slice(0, 6);
  assert.equal(pickedSongs.length, 6);
  const validScore = (song, diff, target) => {
    const notes = Number(song.difficulties.find(d => d.difficulty === diff)?.notes) || 1000;
    if (target >= 1010000) return 1010000;
    // 1 Justice costs floor-safe ~10000 / notes points; pick an integer score safely below the 1-J ceiling
    const oneJLoss = Math.ceil(10000 / notes) + 2;
    return Math.min(target, 1010000 - oneJLoss);
  };
  const scores = [
    { id: pickedSongs[0].id, level_index: 3, score: 1010000,                             full_combo: 'alljusticecritical', full_chain: 'fullchain' },  // AJC + 铂 FCH
    { id: pickedSongs[1].id, level_index: 3, score: validScore(pickedSongs[1], 3, 1009500), full_combo: 'alljustice',      full_chain: 'fullchain' },  // SSS+ + AJ + 铂 FCH
    { id: pickedSongs[2].id, level_index: 3, score: validScore(pickedSongs[2], 3, 1009200), full_combo: 'alljustice',      full_chain: 'fullchain2' }, // SSS+ + AJ + 金 FCH
    { id: pickedSongs[3].id, level_index: 3, score: validScore(pickedSongs[3], 3, 1008200), full_combo: 'fullcombo',       full_chain: 'fullchain2' }, // SSS  + FC + 金 FCH
    { id: pickedSongs[4].id, level_index: 3, score: validScore(pickedSongs[4], 3, 1006200), full_combo: null,              full_chain: 'fullchain2' }, // SS+  + 金 FCH (single mark)
    { id: pickedSongs[5].id, level_index: 3, score: validScore(pickedSongs[5], 3, 1009100), full_combo: 'alljustice',      full_chain: null },         // MAS (single mark)
    { id: pickedSongs[5].id, level_index: 2, score: validScore(pickedSongs[5], 2, 1008000), full_combo: 'fullcombo',       full_chain: null }          // EXP (op-not-counted)
  ];
  await server.DB.prepare(
    "INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,summary_meta,synced_at) VALUES(?,?,'direct','direct-cloud226',?,'{}',?,?,?,?)"
  ).bind(
    'src-scorecard-deck',
    user.id,
    player.friend_code,
    JSON.stringify({ player, scores, partial: false, meta: { provider: 'DeepChuni 直连' } }),
    JSON.stringify({ board: 'rainbow' }),
    JSON.stringify({ player, cnOp: 650, cnOpMax: 118726, cnOpMaxBase: 118726, cnOpPct: 0.55, cnRating: 17.42, synced: { board: 'rainbow', op: 118000, opPct: 99.39 } }),
    now
  ).run();
  await server.DB.prepare('UPDATE users SET active_source_id=? WHERE id=?').bind('src-scorecard-deck', user.id).run();

  const page = await ctx.newPage();
  const pageErrors = [];
  page.on('pageerror', err => pageErrors.push(err.message));

  await page.goto(server.url);
  await page.waitForFunction(() => typeof current !== 'undefined' && current?.sourceId === 'src-scorecard-deck' && !queryBusy);

  await page.locator('[data-tab="records"]').click();
  await page.waitForSelector('#cards .scorecard');
  await page.evaluate(() => {
    const rf = document.getElementById('rankFilter');
    if (rf) { rf.value = '975000'; rf.dispatchEvent(new Event('change', { bubbles: true })); }
  });
  await page.waitForFunction(() => document.querySelectorAll('#cards .scorecard').length === 7);

  // 1. Mobile 390x844 density, left spine, jacket size, native 132:24 textures, shimmer classes & single-row FCH alignment
  const mobileDeck = await page.evaluate(() => {
    const cards = [...document.querySelectorAll('#cards .scorecard')];
    const normalCards = cards.filter(c => !c.querySelector('.op-not-counted-tag') && !c.querySelector('.op-inversion-badge'));
    const fchCards = normalCards.filter(c => c.querySelectorAll('.marks img.markimg').length === 2);
    const singleMarkCard = normalCards.find(c => c.querySelectorAll('.marks img.markimg').length === 1);
    const first = fchCards[0];
    const spine = first.querySelector('.cardtop').getBoundingClientRect();
    const jacket = first.querySelector('.jacket').getBoundingClientRect();
    const rankImg = first.querySelector('.scoreline img.rankimg');
    const rankRect = rankImg.getBoundingClientRect();
    const rankFilter = getComputedStyle(rankImg).filter;
    const markRects = [...first.querySelectorAll('.marks img.markimg')].map(m => m.getBoundingClientRect());
    const rtRect = first.querySelector('.cardbottom > span').getBoundingClientRect();
    const ajcScore = document.querySelector('#cards .scorevalue.score-ajc');
    const ssspScore = document.querySelector('#cards .scorevalue.score-sssp');
    const sssScore = document.querySelector('#cards .scorevalue.score-sss');
    const ajcMark = document.querySelector('#cards img.markimg.mark-ajc');
    const notCountedCard = cards.find(c => c.querySelector('.op-not-counted-tag'));
    const tagRect = notCountedCard?.querySelector('.op-not-counted-tag')?.getBoundingClientRect();
    const diffRect = notCountedCard?.querySelector('.diffline')?.getBoundingClientRect();

    return {
      cardCount: cards.length,
      fchCardCount: fchCards.length,
      firstHeight: Math.round(first.getBoundingClientRect().height),
      heightDeltaVsNoFch: singleMarkCard ? Math.abs(Math.round(first.getBoundingClientRect().height) - Math.round(singleMarkCard.getBoundingClientRect().height)) : 0,
      spineWidth: Math.round(spine.width),
      spineFullHeight: Math.abs(spine.height - first.getBoundingClientRect().height) <= 2,
      jacketW: Math.round(jacket.width),
      jacketH: Math.round(jacket.height),
      rankH: rankRect.height,
      rankAspect: rankRect.width / rankRect.height,
      rankHasDropShadow: rankFilter.includes('drop-shadow'),
      markCount: markRects.length,
      markHeights: markRects.map(r => r.height),
      markAspects: markRects.map(r => r.width / r.height),
      fchSingleRow: markRects.every(r => Math.abs(r.top - rtRect.top) <= 10),
      hasShimmerGradients: [ajcScore, ssspScore, sssScore].every(el => el && getComputedStyle(el).backgroundImage.includes('gradient')),
      hasAjcPulse: Boolean(ajcMark && getComputedStyle(ajcMark).animationName !== 'none'),
      notCountedSeparated: Boolean(tagRect && diffRect && tagRect.bottom <= diffRect.top + 3)
    };
  });

  assert.equal(mobileDeck.cardCount, 7);
  assert.ok(mobileDeck.fchCardCount >= 4, 'at least 4 cards have Lamp + FCH');
  assert.ok(mobileDeck.firstHeight >= 95 && mobileDeck.firstHeight <= 132, `compact card height expected 95..132px, got ${mobileDeck.firstHeight}px`);
  assert.ok(mobileDeck.heightDeltaVsNoFch <= 4, `FCH card height must match non-FCH card height (delta=${mobileDeck.heightDeltaVsNoFch}px)`);
  assert.equal(mobileDeck.spineWidth, 4);
  assert.equal(mobileDeck.spineFullHeight, true);
  assert.ok(mobileDeck.jacketW >= 64 && mobileDeck.jacketW === mobileDeck.jacketH, `jacket expected >=64px square, got ${mobileDeck.jacketW}x${mobileDeck.jacketH}`);
  assert.ok(mobileDeck.rankH >= 13 && Math.abs(mobileDeck.rankAspect - 5.5) <= 0.6, `rankimg aspect expected ~5.5, got ${mobileDeck.rankAspect}`);
  assert.equal(mobileDeck.rankHasDropShadow, false);
  assert.equal(mobileDeck.markCount, 2);
  for (const h of mobileDeck.markHeights) assert.ok(h >= 12, `markimg height expected >=12px, got ${h}`);
  for (const a of mobileDeck.markAspects) assert.ok(Math.abs(a - 5.5) <= 0.6, `markimg aspect expected ~5.5, got ${a}`);
  assert.equal(mobileDeck.fchSingleRow, true, 'Lamp + FULL CHAIN + Rating must sit on one single row');
  assert.equal(mobileDeck.hasShimmerGradients, true, 'AJC / SSS+ / SSS colorful score gradients preserved');
  assert.equal(mobileDeck.hasAjcPulse, true, 'AJC mark pulse animation preserved');
  assert.equal(mobileDeck.notCountedSeparated, true, 'long op-not-counted badge splits cleanly above diffline');

  // The card of a chart that does not count toward OP is dimmed, but its badge must stay opaque, unfiltered and inside the card.
  const checkNotCountedBadge = async (label) => {
    const st = await page.evaluate(() => {
      const card = [...document.querySelectorAll('#cards .scorecard')].find(c => c.querySelector('.op-not-counted-tag'));
      const tag = card?.querySelector('.op-not-counted-tag');
      if (!tag) return null;
      const chain = [];
      for (let e = tag; e && e !== card.parentElement; e = e.parentElement) { const cs = getComputedStyle(e); chain.push(Number(cs.opacity) === 1 && cs.filter === 'none'); }
      const t = tag.getBoundingClientRect(), c = card.getBoundingClientRect();
      return { opaque: chain.every(Boolean), fits: t.right <= c.right + 1 && t.left >= c.left - 1, dimmed: Number(getComputedStyle(card.querySelector('.scoreline')).opacity) < 1 };
    });
    assert.ok(st, `${label}: op-not-counted card present`);
    assert.equal(st.opaque, true, `${label}: op-not-counted badge and its ancestors are not faded or filtered`);
    assert.equal(st.fits, true, `${label}: op-not-counted badge stays inside its card`);
    assert.equal(st.dimmed, true, `${label}: op-not-counted card content is dimmed`);
  };
  await checkNotCountedBadge('390x844');

  // 2. Contrast audit on scorecard text across dark & light themes
  const auditCardContrast = async () => page.evaluate(() => {
    const parseRgba = (s) => {
      const m = String(s || '').match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,/\s]+([\d.]+))?\s*\)/i);
      return m ? [Number(m[1]), Number(m[2]), Number(m[3]), m[4] === undefined ? 1 : Number(m[4])] : null;
    };
    const blend = (fg, bg) => {
      const a = fg[3];
      return a >= 0.999 ? [fg[0], fg[1], fg[2], 1] : [fg[0] * a + bg[0] * (1 - a), fg[1] * a + bg[1] * (1 - a), fg[2] * a + bg[2] * (1 - a), 1];
    };
    const effectiveBg = (el) => {
      const chain = [];
      for (let cur = el; cur && cur.nodeType === 1; cur = cur.parentElement) {
        const cs = getComputedStyle(cur);
        const bg = parseRgba(cs.backgroundColor);
        if (bg && bg[3] > 0.01) chain.push(bg);
        else if (cs.backgroundImage && cs.backgroundImage !== 'none') {
          const gm = cs.backgroundImage.match(/rgba?\([^)]+\)/);
          const gbg = gm ? parseRgba(gm[0]) : null;
          if (gbg && gbg[3] > 0.01) chain.push(gbg);
        }
      }
      const isDark = ['paradiselost', 'star', 'origin'].includes(document.body.dataset.artTheme || '') || document.documentElement.dataset.cleanScheme === 'dark';
      let base = isDark ? [14, 20, 32, 1] : [244, 247, 252, 1];
      for (let i = chain.length - 1; i >= 0; i--) base = blend(chain[i], base);
      return base;
    };
    const lum = ([r, g, b]) => {
      const f = (v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
    return ['#cards .scorecard .songtitle', '#cards .scorecard .record-place', '#cards .scorecard .level', '#cards .scorecard .op-not-counted-tag'].map(sel => {
      const el = document.querySelector(sel);
      const bg = effectiveBg(el);
      const fg = blend(parseRgba(getComputedStyle(el).color) || [0, 0, 0, 1], bg);
      return { sel, contrast: Number(ratio(fg, bg).toFixed(2)) };
    });
  });

  for (const theme of ['paradiselost', 'star', 'origin', 'xvx', 'mate']) {
    await page.evaluate(async (t) => { localStorage.setItem('chuni-art-theme', t); await applyVisualTheme(); }, theme);
    await page.waitForFunction((t) => document.body.dataset.artTheme === t, theme);
    if (theme === 'star' || theme === 'origin') await page.waitForTimeout(200);
    for (const item of await auditCardContrast()) {
      assert.ok(item.contrast >= 4.5, `${theme}: low contrast on ${item.sel}: ${item.contrast}:1`);
    }
    await checkNotCountedBadge(theme);
  }

  await page.evaluate(() => {
    window.DeepChuniCleanUI174.setStyle('clean');
    window.DeepChuniCleanUI174.setScheme('dark');
  });
  await page.waitForFunction(() => Boolean(document.getElementById('cleanUiCss198')?.sheet) && document.documentElement.dataset.cleanScheme === 'dark');
  await page.waitForTimeout(200);
  for (const item of await auditCardContrast()) {
    assert.ok(item.contrast >= 4.5, `clean-dark: low contrast on ${item.sel}: ${item.contrast}:1`);
  }

  await page.evaluate(async () => {
    window.DeepChuniCleanUI174.setStyle('classic');
    localStorage.setItem('chuni-art-theme', 'paradiselost');
    await applyVisualTheme();
  });
  await page.waitForFunction(() => !document.documentElement.dataset.uiStyle && document.body.dataset.artTheme === 'paradiselost');

  // 3. All 6 required device aspect ratios & responsive column counts + single-row FCH at every width
  const expectedCols = new Map([
    ['320x568', 1],
    ['375x812', 1],
    ['812x375', 2],
    ['768x1024', 2],
    ['1024x768', 2],
    ['1440x900', 3]
  ]);
  for (const [width, height] of [[320, 568], [375, 812], [812, 375], [768, 1024], [1024, 768], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    const vpKey = `${width}x${height}`;
    const vpState = await page.evaluate(() => {
      const gridCols = getComputedStyle(document.getElementById('cards')).gridTemplateColumns.trim().split(/\s+/).length;
      const firstFch = [...document.querySelectorAll('#cards .scorecard')].find(c => c.querySelectorAll('.marks img.markimg').length === 2);
      const marks = [...firstFch.querySelectorAll('.marks img.markimg')].map(m => m.getBoundingClientRect());
      const rt = firstFch.querySelector('.cardbottom > span').getBoundingClientRect();
      return {
        noOverflow: document.documentElement.scrollWidth <= innerWidth + 1,
        gridCols,
        fchSingleRow: marks.every(r => Math.abs(r.top - rt.top) <= 10)
      };
    });
    assert.equal(vpState.noOverflow, true, `no horizontal overflow at ${vpKey}`);
    assert.equal(vpState.gridCols, expectedCols.get(vpKey), `expected ${expectedCols.get(vpKey)} column(s) at ${vpKey}, got ${vpState.gridCols}`);
    assert.equal(vpState.fchSingleRow, true, `FCH + Lamp + Rating stays on 1 row at ${vpKey}`);
    await checkNotCountedBadge(vpKey);
  }

  assert.deepEqual(pageErrors, []);
  console.log('PASS scorecard-compact-browser: compact arcade horizontal deck, FCH single-row alignment, shimmer & official textures, dark contrast, and 6 viewports.');
} finally {
  await browser.close();
  await server.close();
}
