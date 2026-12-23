import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { previewServer } from './preview-server.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');

const XMAS_CATALOG = [
  {
    style: 'prism-snow',
    shape: 'chamfer',
    names: ['初雪降落时', '橱窗里的雪花球', '冰晶折射的圣夜', '星穹降雪时刻', '琉璃雪殿的回响', '圣夜星穹·万晶同辉'],
  },
  {
    style: 'rosegold-bell',
    shape: 'arch',
    names: ['晚风里的铃铛', '金色丝带系礼盒', '烛火映照圣堂', '瑰金星盘报佳音', '子夜十二声圣钟', '伯利恒星·圣颂终章'],
  },
  {
    style: 'mithril-pine',
    shape: 'slant',
    names: ['踏雪入冬林', '松枝上的银霜', '寒夜极渊松影', '秘银雪脊行者', '冻星划破极夜', '冬至秘银·霜刃绝巅'],
  },
  {
    style: 'crimson-holly',
    shape: 'shard',
    names: ['炉火边的新乐谱', '绯红冬青绕门环', '炽夜红绒华尔兹', '绯曜碎晶狂想曲', '红莲圣夜终幕前', '绯曜圣夜·烬火称王'],
  },
  {
    style: 'aurora-sleigh',
    shape: 'aurora',
    names: ['极夜初现微光', '驯鹿踏过星轨', '极光漫过雪原', '圣夜流光之翼', '全息极夜协奏曲', '极光圣翼·圣夜传说'],
  },
];

const TIER_RULES = [
  '三谱各达 975,000 分',
  '三谱各达 1,000,000 分',
  '三谱各达 1,007,500 分',
  '三谱各达 1,009,000 分',
  '三谱均达 SSS+，其中至少两谱 AJ',
  '三谱均达 SSS+，且全部 AJ',
];

const ALL_30_ITEMS = XMAS_CATALOG.flatMap(group =>
  group.names.map((name, idx) => {
    const tier = idx + 1;
    return {
      id: `xmas-${group.style}-${tier}`,
      style: group.style,
      shape: group.shape,
      tier,
      type: 'site_trophy',
      name,
      description: `【圣夜课题】${TIER_RULES[idx]}`,
      assetUrl: `/api/collectibles/asset/xmas-${group.style}-${tier}`,
      plateTone: tier >= 6 ? 'rainbow' : tier >= 4 ? 'gold' : 'platina',
      fxPreset: tier >= 6 ? 'holo-prism' : tier >= 4 ? 'foil-sweep' : 'gilded-bevel',
      rarity: tier === 6 ? 'legendary' : tier === 5 ? 'epic' : tier >= 3 ? 'rare' : 'common',
      sourceTag: 'challenge_exclusive',
      fxEnabled: true,
    };
  }),
);

const server = await previewServer({
  overrides: { DEV_SITE: '1', ENVIRONMENT: 'test', ENABLE_DEV_CHALLENGES: '1' },
});
const browser = await chromium.launch({ channel: 'chrome', headless: true })
  .catch(() => chromium.launch({ channel: 'msedge', headless: true }))
  .catch(() => chromium.launch({ headless: true }));

const headers = { Origin: server.url };
const settle = page => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));

try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const reg = await ctx.request.post(server.url + '/api/auth/register', {
    headers,
    data: { username: 'xmas_canvas_tester', password: 'xmas-canvas-pass-123' },
  });
  assert.equal(reg.status(), 201, await reg.text());
  const { user } = await reg.json();
  const now = Date.now();

  const gamePay = {
    player: {
      name: 'NoelPlayer',
      rating: 17.12,
      trophy: { id: 10512, name: 'Legend of X-VERSE-X', color: 'image' },
      trophySub1: { id: 5010, name: 'CHUNITHM NEW ログイン300日達成！', color: 'rainbow' },
      trophySub2: { id: 9581, name: '完全調和（パーフェクト・ハーモニー）', color: 'platina' },
      ownedTrophies: [
        { id: 10512, name: 'Legend of X-VERSE-X', color: 'image' },
        { id: 5010, name: 'CHUNITHM NEW ログイン300日達成！', color: 'rainbow' },
        { id: 9581, name: '完全調和（パーフェクト・ハーモニー）', color: 'platina' },
      ],
    },
    scores: [{ id: 2652, level_index: 3, score: 1009800, full_combo: 'alljustice' }],
    meta: { version: 24500 },
  };
  await server.DB.prepare(
    `INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,summary_meta,synced_at) VALUES('src-xmas-1',?,'lxns','oauth','77889900','',?,'{}',?,?)`,
  ).bind(
    user.id,
    JSON.stringify(gamePay),
    JSON.stringify({ player: gamePay.player, cnOp: 113000, cnOpMax: 120000, cnRating: 17.12 }),
    now,
  ).run();
  await server.DB.prepare(`UPDATE users SET active_source_id='src-xmas-1' WHERE id=?`).bind(user.id).run();

  await ctx.request.get(server.url + '/api/collectibles/me');
  // Seed representative Xmas + Prism trophies into dev D1 for real profile card & picker test
  await server.DB.batch([
    server.DB.prepare(
      `INSERT INTO dev_collectible_items(id,type,name,description,plate_tone,fx_preset,rarity,source_tag,status,created_at,updated_at) VALUES('xmas-rosegold-bell-6','site_trophy','伯利恒星·圣颂终章','三谱均达 SSS+，且全部 AJ','rainbow','holo-prism','legendary','challenge_exclusive','active',?,?)`,
    ).bind(now, now),
    server.DB.prepare(
      `INSERT INTO dev_collectible_items(id,type,name,description,plate_tone,fx_preset,rarity,source_tag,status,created_at,updated_at) VALUES('xmas-aurora-sleigh-5','site_trophy','全息极夜协奏曲','三谱均达 SSS+，其中至少两谱 AJ','platina','star-glint','epic','challenge_exclusive','active',?,?)`,
    ).bind(now, now),
    server.DB.prepare(
      `INSERT INTO dev_collectible_items(id,type,name,description,plate_tone,fx_preset,rarity,source_tag,status,created_at,updated_at) VALUES('prism-first100-1','site_trophy','黑胶首发','【创站纪念】前 100 位注册用户','platina','holo-prism','epic','event','active',?,?)`,
    ).bind(now, now),
    server.DB.prepare(
      `INSERT INTO dev_collectible_items(id,type,name,description,plate_tone,fx_preset,rarity,source_tag,status,created_at,updated_at) VALUES('prism-peak-6','site_trophy','群峰之巅','三峰纵走 全 AJ','rainbow','foil-sweep','legendary','challenge_exclusive','active',?,?)`,
    ).bind(now, now),
    server.DB.prepare(`INSERT INTO dev_user_collectibles(user_id,item_id,grant_key,reason,acquired_at) VALUES(?,'xmas-rosegold-bell-6','xk1','test',?)`).bind(user.id, now),
    server.DB.prepare(`INSERT INTO dev_user_collectibles(user_id,item_id,grant_key,reason,acquired_at) VALUES(?,'xmas-aurora-sleigh-5','xk2','test',?)`).bind(user.id, now),
    server.DB.prepare(`INSERT INTO dev_user_collectibles(user_id,item_id,grant_key,reason,acquired_at) VALUES(?,'prism-first100-1','pk1','test',?)`).bind(user.id, now),
    server.DB.prepare(`INSERT INTO dev_user_collectibles(user_id,item_id,grant_key,reason,acquired_at) VALUES(?,'prism-peak-6','pk2','test',?)`).bind(user.id, now),
  ]);

  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));

  await page.goto(server.url, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => typeof current !== 'undefined' && current && current.sourceId === 'src-xmas-1' && !queryBusy, { timeout: 15000 });
  await page.evaluate(async () => {
    document.documentElement.dataset.deepchuniDev = '1';
    if (session79) session79.devSite = true;
    window.ensureCollectiblesFxCss198?.();
    if (typeof window.ensureActivityHubChunk198 === 'function') {
      await window.ensureActivityHubChunk198();
    }
    if (document.body.classList.contains('lowmotion')) {
      document.getElementById('motionBtn')?.click();
    }
  });
  await page.waitForFunction(() => typeof window.renderSiteTrophyHtml === 'function', { timeout: 10000 });
  // Ensure collectibles-fx.css stylesheet finished loading
  await page.waitForFunction(() => {
    const sheets = [...document.styleSheets];
    return sheets.some(s => {
      try {
        return [...(s.cssRules || [])].some(r => r.cssText && r.cssText.includes('dc-xmas-fx-sheen'));
      } catch {
        return false;
      }
    });
  }, { timeout: 10000 });

  // -------------------------------------------------------------------------
  // 1. Mount all 30 Xmas trophies + compact leaderboard sample + fxEnabled:false + normalized IDs + Prism controls
  // -------------------------------------------------------------------------
  await page.evaluate(items => {
    const stage = document.createElement('section');
    stage.id = 'xmasTestStage';
    stage.style.cssText = 'position:relative;z-index:5;padding:16px;display:grid;gap:12px;background:#ffffff;';

    // A) All 30 Xmas trophies at full 600px CSS width to test exact 1:1 DPR scaling
    const grid30 = document.createElement('div');
    grid30.id = 'xmasGrid30';
    grid30.style.cssText = 'display:grid;grid-template-columns:repeat(2,600px);gap:10px;';
    grid30.innerHTML = items
      .map(it => `<div class="xmas-cell" data-item-id="${it.id}">${window.renderSiteTrophyHtml(it, { compact: false })}</div>`)
      .join('');
    // Override inline width inside #xmasGrid30 so each trophy lays out at 600px CSS width
    grid30.querySelectorAll('.dc-site-trophy.is-xmas').forEach(el => { el.style.width = '600px'; });

    // B) Compact leaderboard trophies (compact:true, dense:true) for all 6 tiers
    const compactRow = document.createElement('div');
    compactRow.id = 'xmasCompactRow';
    compactRow.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;align-items:center;';
    compactRow.innerHTML = items
      .filter(it => it.style === 'prism-snow')
      .map(it => `<div class="xmas-compact-cell" data-tier="${it.tier}">${window.renderSiteTrophyHtml(it, { compact: true, dense: true })}</div>`)
      .join('');

    // C) Per-item fxEnabled: false + normalized ID variants + arbitrary UUID using xmas plateTone
    const specialRow = document.createElement('div');
    specialRow.id = 'xmasSpecialRow';
    specialRow.innerHTML =
      `<div id="xmasFxOffHost">${window.renderSiteTrophyHtml({ ...items[29], fxEnabled: false })}</div>` +
      `<div id="xmasNormIdHost">${window.renderSiteTrophyHtml({ id: 'collectible:XMAS_ROSEGOLD_BELL_6', name: '' })}</div>` +
      `<div id="xmasPlateToneHost">${window.renderSiteTrophyHtml({ id: 'random-uuid-xmas-plate-tone', type: 'site_trophy', name: '管理员自定义六档圣夜称号', plateTone: 'xmas-crimson-holly-6', rarity: 'legendary', sourceTag: 'challenge_exclusive', fxPreset: 'holo-prism', fxEnabled: true })}</div>`;

    // D) Existing Prism regression controls
    const prismRow = document.createElement('div');
    prismRow.id = 'prismControlRow';
    prismRow.innerHTML =
      `<div id="prismFirst100Host">${window.renderSiteTrophyHtml({ id: 'prism-first100-1', name: '黑胶首发', description: '【创站纪念】前 100 位注册用户', plateTone: 'platina', fxPreset: 'holo-prism', rarity: 'epic', sourceTag: 'event' })}</div>` +
      `<div id="prismPeak6Host">${window.renderSiteTrophyHtml({ id: 'prism-peak-6', name: '群峰之巅', description: '三峰纵走 全 AJ', plateTone: 'rainbow', fxPreset: 'foil-sweep', rarity: 'legendary', sourceTag: 'challenge_exclusive' })}</div>`;

    stage.append(grid30, compactRow, specialRow, prismRow);
    document.body.appendChild(stage);
  }, ALL_30_ITEMS);

  await page.waitForFunction(
    () =>
      document.querySelectorAll('#xmasGrid30 canvas.dc-st-xmas-canvas[data-xmas-painted="1"]').length === 30 &&
      document.querySelectorAll('#xmasPlateToneHost canvas.dc-st-xmas-canvas[data-xmas-painted="1"]').length === 1 &&
      document.querySelectorAll('#prismControlRow canvas.dc-st-prism-canvas[data-prism-painted="1"]').length === 2,
    { timeout: 10000 },
  );
  await settle(page);

  // Verify all 30 Xmas trophies rendered by xmas-studio (zero Prism mirror/suite fallback) + HiDPI backing + painted pixels + 600:88 ratio
  const report30 = await page.evaluate(() => {
    const dpr = window.devicePixelRatio || 1;
    const expectedDpr = Math.min(Math.max(dpr, 2), 3);
    const cells = [...document.querySelectorAll('#xmasGrid30 .xmas-cell')];
    return {
      dpr,
      expectedDpr,
      rows: cells.map(cell => {
        const host = cell.querySelector('.dc-site-trophy');
        const canvas = cell.querySelector('canvas.dc-st-xmas-canvas');
        const r = canvas ? canvas.getBoundingClientRect() : { width: 0, height: 0 };
        let nonZero = 0;
        if (canvas && canvas.width > 0 && canvas.height > 0) {
          const data = canvas.getContext('2d').getImageData(
            Math.floor(canvas.width * 0.2),
            Math.floor(canvas.height * 0.2),
            Math.min(180, Math.floor(canvas.width * 0.6)),
            Math.min(60, Math.floor(canvas.height * 0.6)),
          ).data;
          for (let i = 3; i < data.length; i += 4) if (data[i] > 0) nonZero++;
        }
        const anims = host ? host.getAnimations({ subtree: true }).filter(a => a.playState === 'running') : [];
        return {
          itemId: cell.dataset.itemId,
          theme: host?.dataset?.trophyTheme || '',
          renderer: host?.dataset?.trophyRenderer || '',
          prismId: host?.dataset?.prismId || '',
          isPrismClass: Boolean(host?.classList?.contains('is-prism')),
          isXmasClass: Boolean(host?.classList?.contains('is-xmas')),
          style: host?.dataset?.xmasStyle || '',
          tier: Number(host?.dataset?.xmasTier || 0),
          painted: canvas?.dataset?.xmasPainted === '1',
          canvasDpr: Number(canvas?.dataset?.xmasDpr || 0),
          cw: canvas?.width || 0,
          ch: canvas?.height || 0,
          cssW: Number(r.width.toFixed(2)),
          cssH: Number(r.height.toFixed(2)),
          nonZero,
          runningAnims: anims.map(a => a.animationName || 'unnamed'),
        };
      }),
    };
  });

  assert.equal(report30.rows.length, 30, 'all 30 Xmas items mounted');
  const expectedTierKeyframes = {
    1: ['dcXmasSheenT1'],
    2: ['dcXmasSheenT2', 'dcXmasBevelForward', 'dcXmasBevelReverse'],
    3: ['dcXmasGildedSweepT3', 'dcXmasBevelForward', 'dcXmasBevelReverse'],
    4: ['dcXmasFoilSweepT4', 'dcXmasBevelForward', 'dcXmasBevelReverse', 'dcXmasSparkleA', 'dcXmasSparkleB'],
    5: ['dcXmasHoloPrismT5', 'dcXmasFoilSweepT5', 'dcXmasBevelForward', 'dcXmasBevelReverse', 'dcXmasSparkleA', 'dcXmasSparkleB', 'dcXmasSparkleC'],
    6: ['dcXmasAuroraSweepT6', 'dcXmasFinaleSweepT6', 'dcXmasBevelForward', 'dcXmasBevelReverse', 'dcXmasSparkleA', 'dcXmasSparkleB', 'dcXmasSparkleC'],
  };

  for (const row of report30.rows) {
    assert.equal(row.theme, 'xmas', `${row.itemId}: theme must be xmas`);
    assert.equal(row.renderer, 'xmas-studio', `${row.itemId}: renderer must be xmas-studio`);
    assert.equal(row.prismId, '', `${row.itemId}: must NOT fall back to Prism mirror/suite`);
    assert.equal(row.isPrismClass, false, `${row.itemId}: must NOT carry is-prism class`);
    assert.equal(row.isXmasClass, true, `${row.itemId}: must carry is-xmas class`);
    assert.equal(row.painted, true, `${row.itemId}: canvas must be painted`);
    assert.ok(row.canvasDpr >= 2, `${row.itemId}: DPR must be >= 2 (got ${row.canvasDpr})`);
    assert.equal(row.canvasDpr, report30.expectedDpr, `${row.itemId}: DPR matches expected ${report30.expectedDpr}`);
    assert.ok(
      Math.abs(row.cw - Math.round(row.cssW * report30.expectedDpr)) <= 2,
      `${row.itemId}: backing width (${row.cw}) should match cssWidth (${row.cssW}) * DPR (${report30.expectedDpr})`,
    );
    assert.ok(
      Math.abs(row.ch - Math.round(row.cssH * report30.expectedDpr)) <= 2,
      `${row.itemId}: backing height (${row.ch}) should match cssHeight (${row.cssH}) * DPR (${report30.expectedDpr})`,
    );
    const ratio = row.cssW / Math.max(1, row.cssH);
    assert.ok(Math.abs(ratio - 600 / 88) < 0.08, `${row.itemId}: aspect ratio must be 600/88 (~6.82), got ${ratio.toFixed(3)}`);
    assert.ok(row.nonZero > 400, `${row.itemId}: canvas must contain drawn pixels (got ${row.nonZero})`);

    // Progressive 6-tier animations running when motion is ON
    const needed = expectedTierKeyframes[row.tier];
    for (const kf of needed) {
      assert.ok(
        row.runningAnims.includes(kf),
        `${row.itemId} (tier ${row.tier}): missing running animation ${kf}; got ${JSON.stringify(row.runningAnims)}`,
      );
    }
  }

  // Verify progressive animation count increases cleanly across tiers 1..6 on prism-snow
  const snowByTier = report30.rows.filter(r => r.style === 'prism-snow').sort((a, b) => a.tier - b.tier);
  assert.ok(
    snowByTier[0].runningAnims.length < snowByTier[1].runningAnims.length &&
      snowByTier[2].runningAnims.length < snowByTier[3].runningAnims.length &&
      snowByTier[3].runningAnims.length < snowByTier[4].runningAnims.length &&
      snowByTier[4].runningAnims.length < snowByTier[5].runningAnims.length,
    `expected progressive animation richness across tiers 1..6: ${JSON.stringify(snowByTier.map(r => [r.tier, r.runningAnims.length]))}`,
  );

  // Verify compact/dense (leaderboard) mode keeps 600:88 proportions and running FX for all 6 tiers
  const compactCheck = await page.evaluate(() =>
    [...document.querySelectorAll('#xmasCompactRow .xmas-compact-cell')].map(cell => {
      const host = cell.querySelector('.dc-site-trophy.is-xmas.is-compact');
      const cv = host?.querySelector('canvas.dc-st-xmas-canvas');
      const r = host ? host.getBoundingClientRect() : { width: 0, height: 0 };
      const running = host ? host.getAnimations({ subtree: true }).filter(a => a.playState === 'running').length : 0;
      return {
        tier: Number(cell.dataset.tier),
        w: Number(r.width.toFixed(2)),
        h: Number(r.height.toFixed(2)),
        cw: cv?.width || 0,
        ch: cv?.height || 0,
        running,
      };
    }),
  );
  assert.equal(compactCheck.length, 6, 'all 6 compact tiers mounted');
  for (const c of compactCheck) {
    assert.ok(c.w >= 140 && c.w <= 228, `compact tier ${c.tier} width in range: ${c.w}`);
    assert.ok(Math.abs(c.w / Math.max(1, c.h) - 600 / 88) < 0.12, `compact tier ${c.tier} keeps 600/88 ratio`);
    assert.ok(c.cw >= Math.round(c.w * 2), `compact tier ${c.tier} canvas backing width (${c.cw}) >= 2x CSS width`);
    assert.ok(c.running > 0, `compact tier ${c.tier} animations must run when motion ON`);
  }

  // Verify per-item fxEnabled: false stops animations even when global motion is ON, and normalized ID works
  const specialCheck = await page.evaluate(() => {
    const fxOffHost = document.querySelector('#xmasFxOffHost .dc-site-trophy.is-xmas');
    const fxOffCanvas = fxOffHost?.querySelector('canvas.dc-st-xmas-canvas');
    const fxOffAnims = fxOffHost ? fxOffHost.getAnimations({ subtree: true }).filter(a => a.playState === 'running').length : -1;
    const fxOffOverlay = fxOffHost?.querySelector('.dc-xmas-fx');
    const normHost = document.querySelector('#xmasNormIdHost .dc-site-trophy.is-xmas');
    const normCanvas = normHost?.querySelector('canvas.dc-st-xmas-canvas');
    const plateHost = document.querySelector('#xmasPlateToneHost .dc-site-trophy.is-xmas');
    const plateCanvas = plateHost?.querySelector('canvas.dc-st-xmas-canvas');
    return {
      fxOffHasClass: Boolean(fxOffHost?.classList?.contains('dc-st-fx-off')),
      fxOffAnims,
      fxOffOverlayDisplay: fxOffOverlay ? getComputedStyle(fxOffOverlay).display : '',
      fxOffCanvasVisible: Boolean(fxOffCanvas && fxOffCanvas.getBoundingClientRect().width > 100 && fxOffCanvas.dataset.xmasPainted === '1'),
      normStyle: normHost?.dataset?.xmasStyle || '',
      normTier: Number(normHost?.dataset?.xmasTier || 0),
      normText: normCanvas?.dataset?.xmasText || '',
      normPainted: normCanvas?.dataset?.xmasPainted === '1',
      plateStyle: plateHost?.dataset?.xmasStyle || '',
      plateTier: Number(plateHost?.dataset?.xmasTier || 0),
      plateRenderer: plateHost?.dataset?.trophyRenderer || '',
      plateTheme: plateHost?.dataset?.trophyTheme || '',
      plateText: plateCanvas?.dataset?.xmasText || '',
      platePainted: plateCanvas?.dataset?.xmasPainted === '1',
      plateHasPrismClass: Boolean(plateHost?.classList?.contains('is-prism')),
    };
  });
  assert.equal(specialCheck.fxOffHasClass, true, 'fxEnabled:false marks .dc-st-fx-off');
  assert.equal(specialCheck.fxOffAnims, 0, 'fxEnabled:false has 0 running animations');
  assert.equal(specialCheck.fxOffOverlayDisplay, 'none', 'fxEnabled:false hides FX overlay');
  assert.equal(specialCheck.fxOffCanvasVisible, true, 'fxEnabled:false keeps static high-DPR Canvas visible');
  assert.equal(specialCheck.normStyle, 'rosegold-bell', 'normalized ID collectible:XMAS_ROSEGOLD_BELL_6 resolves style');
  assert.equal(specialCheck.normTier, 6, 'normalized ID resolves tier 6');
  assert.equal(specialCheck.normText, '伯利恒星·圣颂终章', 'empty name falls back to default studio title');
  assert.equal(specialCheck.normPainted, true, 'normalized ID canvas painted');
  assert.equal(specialCheck.plateTheme, 'xmas', 'xmas plateTone on arbitrary UUID resolves xmas theme');
  assert.equal(specialCheck.plateRenderer, 'xmas-studio', 'xmas plateTone uses xmas-studio renderer');
  assert.equal(specialCheck.plateStyle, 'crimson-holly', 'xmas plateTone resolves crimson-holly style');
  assert.equal(specialCheck.plateTier, 6, 'xmas plateTone resolves tier 6');
  assert.equal(specialCheck.plateText, '管理员自定义六档圣夜称号', 'xmas plateTone renders arbitrary custom text');
  assert.equal(specialCheck.platePainted, true, 'xmas plateTone canvas painted');
  assert.equal(specialCheck.plateHasPrismClass, false, 'xmas plateTone does not fall back to Prism');

  // Verify existing Prism regression controls (prism-first100-1 & prism-peak-6)
  const prismCheck = await page.evaluate(() => {
    const check = sel => {
      const host = document.querySelector(sel + ' .dc-site-trophy.is-code.is-prism');
      const cv = host?.querySelector('canvas.dc-st-prism-canvas');
      const r = cv ? cv.getBoundingClientRect() : { width: 0, height: 0 };
      let nonZero = 0;
      if (cv && cv.width > 0 && cv.height > 0) {
        const d = cv.getContext('2d').getImageData(0, 0, Math.min(120, cv.width), Math.min(40, cv.height)).data;
        for (let i = 3; i < d.length; i += 4) if (d[i] > 0) nonZero++;
      }
      return {
        theme: host?.dataset?.trophyTheme || '',
        prismId: host?.dataset?.prismId || '',
        tier: Number(host?.dataset?.prismTier || 0),
        painted: cv?.dataset?.prismPainted === '1',
        cw: cv?.width || 0,
        ch: cv?.height || 0,
        ratio: r.width / Math.max(1, r.height),
        nonZero,
        hasXmasClass: Boolean(host?.classList?.contains('is-xmas')),
      };
    };
    return {
      first100: check('#prismFirst100Host'),
      peak6: check('#prismPeak6Host'),
    };
  });
  for (const [label, expectedId, expectedTier] of [['first100', 'first100', 1], ['peak6', 'peak', 6]]) {
    const p = prismCheck[label];
    assert.equal(p.theme, 'prism', `Prism ${label} keeps prism theme`);
    assert.equal(p.prismId, expectedId, `Prism ${label} keeps prismId`);
    assert.equal(p.tier, expectedTier, `Prism ${label} keeps tier`);
    assert.equal(p.hasXmasClass, false, `Prism ${label} has no is-xmas class`);
    assert.equal(p.painted, true, `Prism ${label} canvas painted`);
    assert.ok(p.cw >= 1216 && p.ch >= 144, `Prism ${label} backing size >= 2x (${p.cw}x${p.ch})`);
    assert.ok(Math.abs(p.ratio - 608 / 72) < 0.15, `Prism ${label} keeps 608/72 ratio (got ${p.ratio.toFixed(2)})`);
    assert.ok(p.nonZero > 200, `Prism ${label} has drawn pixels`);
  }

  // -------------------------------------------------------------------------
  // 2. Motion OFF modes: body.lowmotion, [data-low-motion="1"], .lowmotion, prefers-reduced-motion: reduce
  // -------------------------------------------------------------------------
  async function assertAllXmasStopped(modeLabel) {
    await settle(page);
    const st = await page.evaluate(() => {
      const hosts = [...document.querySelectorAll('#xmasGrid30 .dc-site-trophy.is-xmas, #xmasCompactRow .dc-site-trophy.is-xmas')];
      let running = 0;
      let visibleFx = 0;
      let visibleCanvases = 0;
      let willChangeLeaks = 0;
      for (const h of hosts) {
        running += h.getAnimations({ subtree: true }).filter(a => a.playState === 'running').length;
        const fx = h.querySelector('.dc-xmas-fx');
        if (fx && getComputedStyle(fx).display !== 'none') visibleFx++;
        const sp = h.querySelector('.dc-xmas-sparkles');
        if (sp && getComputedStyle(sp).display !== 'none') visibleFx++;
        const cv = h.querySelector('canvas.dc-st-xmas-canvas');
        if (cv && cv.dataset.xmasPainted === '1' && getComputedStyle(cv).display !== 'none' && cv.getBoundingClientRect().width > 100) {
          visibleCanvases++;
        }
        for (const el of [h, ...h.querySelectorAll('*')]) {
          for (const pseudo of [null, '::before', '::after']) {
            const css = getComputedStyle(el, pseudo);
            if (css.display !== 'none' && css.willChange !== 'auto') willChangeLeaks++;
          }
        }
      }
      return { total: hosts.length, running, visibleFx, visibleCanvases, willChangeLeaks };
    });
    assert.equal(st.total, 36, `${modeLabel}: 36 Xmas trophies checked`);
    assert.equal(st.running, 0, `${modeLabel}: running animations must be 0 (got ${st.running})`);
    assert.equal(st.visibleFx, 0, `${modeLabel}: all FX overlays must be hidden (got ${st.visibleFx})`);
    assert.equal(st.visibleCanvases, 36, `${modeLabel}: all 36 static high-DPR canvases must stay visible`);
    assert.equal(st.willChangeLeaks, 0, `${modeLabel}: zero will-change leaks`);
  }

  // 2a. body.lowmotion via site toggle button (#motionBtn)
  await page.locator('#motionBtn').click();
  await assertAllXmasStopped('body.lowmotion');
  await page.locator('#motionBtn').click();
  await settle(page);

  // Verify animations resume after turning motion back ON
  const resumedRunning = await page.evaluate(() =>
    document.querySelector('#xmasGrid30 .dc-site-trophy.is-xmas.xmas-tier-6')
      .getAnimations({ subtree: true })
      .filter(a => a.playState === 'running').length,
  );
  assert.ok(resumedRunning >= 8, `motion restored: tier-6 should have >=8 running animations, got ${resumedRunning}`);

  // 2b. [data-low-motion="1"]
  await page.evaluate(() => { document.documentElement.dataset.lowMotion = '1'; });
  await assertAllXmasStopped('[data-low-motion="1"]');
  await page.evaluate(() => { delete document.documentElement.dataset.lowMotion; });

  // 2c. .lowmotion on container (e.g. admin preview toggle)
  await page.evaluate(() => { document.getElementById('xmasTestStage').classList.add('lowmotion'); });
  await assertAllXmasStopped('.lowmotion container');
  await page.evaluate(() => { document.getElementById('xmasTestStage').classList.remove('lowmotion'); });

  // 2d. prefers-reduced-motion: reduce
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await assertAllXmasStopped('prefers-reduced-motion: reduce');
  await page.emulateMedia({ reducedMotion: 'no-preference' });

  // -------------------------------------------------------------------------
  // 3. Dynamic DPR change triggers repaint (2x -> 3x)
  // -------------------------------------------------------------------------
  const dprRepaint = await page.evaluate(async () => {
    const cv = document.querySelector('#xmasGrid30 canvas.dc-st-xmas-canvas');
    const before = { w: cv.width, h: cv.height, dpr: cv.dataset.xmasDpr };
    Object.defineProperty(window, 'devicePixelRatio', { configurable: true, get: () => 3 });
    window.dispatchEvent(new Event('resize'));
    await new Promise(r => setTimeout(r, 220));
    const after = { w: cv.width, h: cv.height, dpr: cv.dataset.xmasDpr };
    Object.defineProperty(window, 'devicePixelRatio', { configurable: true, get: () => 2 });
    window.dispatchEvent(new Event('resize'));
    await new Promise(r => setTimeout(r, 220));
    return { before, after };
  });
  assert.equal(dprRepaint.before.w, 1200, 'initial DPR 2 backing width is 1200');
  assert.equal(dprRepaint.before.h, 176, 'initial DPR 2 backing height is 176');
  assert.equal(dprRepaint.after.w, 1800, 'DPR 3 repaint updates backing width to 1800');
  assert.equal(dprRepaint.after.h, 264, 'DPR 3 repaint updates backing height to 264');
  assert.equal(dprRepaint.after.dpr, '3', 'DPR 3 updates data-xmas-dpr');

  // Remove test stage before real profile editor / 3-slot stack E2E test
  await page.evaluate(() => document.getElementById('xmasTestStage')?.remove());

  // -------------------------------------------------------------------------
  // 4. Real 3-slot Profile Card + Trophy Picker + Live Preview E2E with Xmas + Prism + Official
  // -------------------------------------------------------------------------
  await page.locator('#editProfile').click();
  await page.waitForSelector('#profileEditor[open]');
  await page.locator('#toggleTrophyPicker238').click();
  await page.waitForSelector('#trophyList226 [data-tp-site-pick="xmas-rosegold-bell-6"]');

  // Equip Xmas in slot 1 (sub1) and Prism in slot 2 (sub2), keep Official in slot 0
  await page.locator('#trophySlotTabs297 [data-trophy-slot-tab="1"]').click();
  await page.locator('#trophyList226 [data-tp-site-pick="xmas-rosegold-bell-6"]').click();
  await page.locator('#trophySlotTabs297 [data-trophy-slot-tab="2"]').click();
  await page.locator('#trophyList226 [data-tp-site-pick="prism-peak-6"]').click();

  await page.waitForSelector('#trophyPreview108 .dc-site-trophy.is-xmas canvas[data-xmas-painted="1"]');
  await page.locator('#saveProfile').click();
  await page.waitForFunction(() => !document.getElementById('profileEditor')?.open, { timeout: 8000 });
  await page.waitForSelector('#profilePage .trophy-stack297 .dc-site-trophy.is-xmas canvas[data-xmas-painted="1"]');
  await settle(page);

  const stackMetrics = await page.evaluate(() => {
    const slots = [...document.querySelectorAll('#profilePage .trophy-stack297 .trophy-slot297')];
    return slots.map((slot, idx) => {
      const el =
        slot.querySelector(':scope > .ver-trophy-fx108.ver-fx-plate') ||
        slot.querySelector(':scope > .dc-site-trophy') ||
        slot.querySelector(':scope > .net-title-plate') ||
        slot.querySelector(':scope > .trophy-img') ||
        slot.firstElementChild;
      const r = el.getBoundingClientRect();
      return {
        idx,
        cls: el.className,
        theme: el.dataset?.trophyTheme || 'official',
        w: Number(r.width.toFixed(2)),
        h: Number(r.height.toFixed(2)),
        ratio: Number((r.width / Math.max(1, r.height)).toFixed(2)),
      };
    });
  });
  assert.equal(stackMetrics.length, 3, 'profile card renders all 3 mixed slots');
  assert.equal(stackMetrics[1].theme, 'xmas', 'slot 1 is rendered by xmas-studio');
  assert.equal(stackMetrics[2].theme, 'prism', 'slot 2 is rendered by prism');
  const widths = stackMetrics.map(s => s.w);
  assert.ok(Math.max(...widths) - Math.min(...widths) <= 1, `all 3 slots have equal width <=1px: ${JSON.stringify(stackMetrics)}`);
  assert.ok(Math.abs(stackMetrics[1].ratio - 600 / 88) < 0.15, `Xmas slot keeps 600:88 ratio: ${JSON.stringify(stackMetrics[1])}`);
  assert.ok(Math.abs(stackMetrics[2].ratio - 608 / 72) < 0.15, `Prism slot keeps 608:72 ratio: ${JSON.stringify(stackMetrics[2])}`);

  // -------------------------------------------------------------------------
  // 5. Real DPR 1 context clamps to >= 2x (backing 1200x176) & DPR 3 context renders 3x (1800x264)
  // -------------------------------------------------------------------------
  for (const [deviceScaleFactor, expectedDpr, expectedW, expectedH] of [[1, 2, 1200, 176], [3, 3, 1800, 264]]) {
    const dprCtx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor });
    const dprPage = await dprCtx.newPage();
    dprPage.on('pageerror', e => errors.push(e.message));
    await dprPage.goto(server.url, { waitUntil: 'networkidle' });
    await dprPage.waitForFunction(() => typeof window.ensureActivityHubChunk198 === 'function', { timeout: 15000 });
    await dprPage.evaluate(async () => {
      document.documentElement.dataset.deepchuniDev = '1';
      window.ensureCollectiblesFxCss198?.();
      await window.ensureActivityHubChunk198();
      const box = document.createElement('div');
      box.id = 'dprCheckBox';
      box.innerHTML = window.renderSiteTrophyHtml({ id: 'xmas-prism-snow-6', name: '圣夜星穹·万晶同辉' });
      document.body.appendChild(box);
    });
    await dprPage.waitForFunction(() => document.querySelector('#dprCheckBox canvas.dc-st-xmas-canvas[data-xmas-painted="1"]'), { timeout: 10000 });
    const info = await dprPage.evaluate(() => {
      const cv = document.querySelector('#dprCheckBox canvas.dc-st-xmas-canvas');
      return { w: cv.width, h: cv.height, dpr: Number(cv.dataset.xmasDpr) };
    });
    assert.equal(info.dpr, expectedDpr, `deviceScaleFactor=${deviceScaleFactor} -> effective DPR ${expectedDpr}`);
    assert.equal(info.w, expectedW, `deviceScaleFactor=${deviceScaleFactor} -> backing width ${expectedW}`);
    assert.equal(info.h, expectedH, `deviceScaleFactor=${deviceScaleFactor} -> backing height ${expectedH}`);
    await dprCtx.close();
  }

  assert.deepEqual(errors, [], 'zero page errors: ' + errors.join('; '));
  console.log('PASS xmas-trophies-browser: all 30 xmas-* studio canvases, HiDPI 2x/3x + DPR repaint, 6-tier progressive GPU FX (full & compact), complete motion-off/fxEnabled:false shutdown, 3-slot equal-width profile card & Prism regression verified.');
} finally {
  await browser.close();
  await server.close();
}
