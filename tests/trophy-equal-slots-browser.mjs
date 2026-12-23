import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import { previewServer } from './preview-server.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');

function makePng(w, h) {
  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crcTable[n] = c >>> 0;
  }
  const crc32 = buf => {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const t = Buffer.from(type);
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
    return Buffer.concat([len, t, data, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const row = Buffer.alloc(1 + w * 4);
  row[0] = 0;
  for (let x = 0; x < w; x++) {
    row[1 + x * 4] = 84;
    row[2 + x * 4] = 114;
    row[3 + x * 4] = 246;
    row[4 + x * 4] = 255;
  }
  const raw = Buffer.concat(Array.from({ length: h }, () => row));
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const server = await previewServer({
  overrides: { DEV_SITE: '1', ENVIRONMENT: 'test', ENABLE_DEV_CHALLENGES: '1' },
});
const browser = await chromium.launch({ channel: 'chrome', headless: true })
  .catch(() => chromium.launch({ channel: 'msedge', headless: true }))
  .catch(() => chromium.launch({ headless: true }));

const headers = { Origin: server.url };
const VIEWPORTS = [
  [1440, 900],
  [390, 844],
  [360, 780],
  [320, 700],
];

const COMBINATIONS = [
  {
    id: 'combo1_img_prism_prism',
    label: '① 官方图片(Legend of X-VERSE-X) + 黑胶首发 + 星耀课题王者',
    gameSlots: [
      { id: 10512, name: 'Legend of X-VERSE-X', color: 'image' },
      { id: 5010, name: 'CHUNITHM NEW ログイン300日達成！', color: 'rainbow' },
      { id: 9581, name: '完全調和（パーフェクト・ハーモニー）', color: 'platina' },
    ],
    siteSlots: [null, 'prism-first100-1', 'st_course'],
    expectLegendImgSlot0: true,
    expectPrismCount: 2,
  },
  {
    id: 'combo2_img_css_prism',
    label: '② 官方图片(Legend of X-VERSE-X) + 官方CSS铭牌(rainbow) + 站内称号(黑胶首发)',
    gameSlots: [
      { id: 10512, name: 'Legend of X-VERSE-X', color: 'image' },
      { id: 5010, name: 'CHUNITHM NEW ログイン300日達成！', color: 'rainbow' },
      { id: 9581, name: '完全調和（パーフェクト・ハーモニー）', color: 'platina' },
    ],
    siteSlots: [null, null, 'prism-first100-1'],
    expectLegendImgSlot0: true,
    expectPrismCount: 1,
  },
  {
    id: 'combo3_three_css',
    label: '③ 三个官方CSS铭牌(rainbow + gold + ultima)',
    gameSlots: [
      { id: 5010, name: 'CHUNITHM NEW ログイン300日達成！', color: 'rainbow' },
      { id: 9400, name: '全曲EXPERT ALL JUSTICE', color: 'gold' },
      { id: 10128, name: 'ALL JUSTICE (ULTIMA)', color: 'ultima' },
    ],
    siteSlots: [null, null, null],
    expectLegendImgSlot0: false,
    expectPrismCount: 0,
  },
  {
    id: 'combo4_three_img',
    label: '④ 三个官方图片称号(Legend + Tribute + Spirit of X-VERSE-X)',
    gameSlots: [
      { id: 10512, name: 'Legend of X-VERSE-X', color: 'image' },
      { id: 10511, name: 'Tribute of X-VERSE-X', color: 'image' },
      { id: 10510, name: 'Spirit of X-VERSE-X', color: 'image' },
    ],
    siteSlots: [null, null, null],
    expectLegendImgSlot0: true,
    expectPrismCount: 0,
  },
];

async function measureStack(page, rootSelector) {
  return page.evaluate(sel => {
    const root = document.querySelector(sel);
    const slots = [...(root?.querySelectorAll('.trophy-slot297') || [])];
    return slots.map((slot, idx) => {
      const displayEl =
        slot.querySelector(':scope > .ver-trophy-fx108.ver-fx-plate') ||
        slot.querySelector(':scope > .dc-site-trophy') ||
        slot.querySelector(':scope > .net-title-plate') ||
        slot.querySelector(':scope > .trophy-img') ||
        slot.firstElementChild;
      const r = displayEl ? displayEl.getBoundingClientRect() : { width: 0, height: 0 };
      const img = slot.querySelector('img');
      const canvas = slot.querySelector('canvas.dc-st-prism-canvas');
      const innerRect = img
        ? img.getBoundingClientRect()
        : canvas
          ? canvas.getBoundingClientRect()
          : r;
      return {
        idx,
        slotClass: slot.className,
        elClass: displayEl?.className || '',
        elTag: displayEl?.tagName || '',
        w: Number(r.width.toFixed(2)),
        h: Number(r.height.toFixed(2)),
        innerW: Number(innerRect.width.toFixed(2)),
        innerH: Number(innerRect.height.toFixed(2)),
        imgSrc: img?.getAttribute('src') || '',
        imgComplete: Boolean(img?.complete),
        imgNaturalWidth: Number(img?.naturalWidth || 0),
        imgNaturalHeight: Number(img?.naturalHeight || 0),
        prismPainted: canvas?.dataset?.prismPainted === '1',
      };
    });
  }, rootSelector);
}

function assertEqualSlots(items, contextLabel, combo) {
  assert.equal(items.length, 3, `${contextLabel}: expected 3 slots, got ${items.length}`);
  const widths = items.map(x => x.w);
  const heights = items.map(x => x.h);
  const maxW = Math.max(...widths);
  const minW = Math.min(...widths);
  const maxH = Math.max(...heights);
  const minH = Math.min(...heights);

  for (const item of items) {
    assert.ok(item.w > 180, `${contextLabel} slot ${item.idx}: width too small (${item.w}px)`);
    assert.ok(item.h > 20, `${contextLabel} slot ${item.idx}: height too small (${item.h}px)`);
    const ratio = item.w / item.h;
    assert.ok(
      Math.abs(ratio - 608 / 72) < 0.25,
      `${contextLabel} slot ${item.idx} (${item.elClass}): expected ~608:72 (8.44), got ${ratio.toFixed(2)} (${item.w}x${item.h})`,
    );
    assert.ok(
      Math.abs(item.w - item.innerW) <= 1 && Math.abs(item.h - item.innerH) <= 1,
      `${contextLabel} slot ${item.idx}: inner visual (${item.innerW}x${item.innerH}) must match outer (${item.w}x${item.h})`,
    );
  }

  assert.ok(
    maxW - minW <= 1,
    `${contextLabel}: widths differ by ${(maxW - minW).toFixed(2)}px (>1px): ${JSON.stringify(items.map(x => `${x.w}x${x.h}(${x.elClass})`))}`,
  );
  assert.ok(
    maxH - minH <= 1,
    `${contextLabel}: heights differ by ${(maxH - minH).toFixed(2)}px (>1px): ${JSON.stringify(items.map(x => `${x.w}x${x.h}(${x.elClass})`))}`,
  );

  if (combo.expectLegendImgSlot0) {
    const s0 = items[0];
    assert.ok(!s0.elClass.includes('net-title-plate'), `${contextLabel}: Legend of X-VERSE-X must NOT render as .net-title-plate`);
    assert.equal(s0.imgSrc, '/game-art/trophy/10512', `${contextLabel}: slot 0 img src must be /game-art/trophy/10512, got ${s0.imgSrc}`);
    assert.equal(s0.imgComplete, true, `${contextLabel}: Legend of X-VERSE-X image must finish loading`);
    assert.ok(s0.imgNaturalWidth > 0, `${contextLabel}: Legend of X-VERSE-X naturalWidth must be > 0 (got ${s0.imgNaturalWidth})`);
  }

  const prismPaintedCount = items.filter(x => x.prismPainted).length;
  assert.equal(prismPaintedCount, combo.expectPrismCount, `${contextLabel}: expected ${combo.expectPrismCount} painted Prism canvases, got ${prismPaintedCount}`);
}

async function waitForReadyTrophies(page, rootSelector, combo) {
  try {
    await page.waitForFunction(
      ({ sel, expectPrism, expectLegend }) => {
        const root = document.querySelector(sel);
        if (!root) return false;
        const slots = [...root.querySelectorAll('.trophy-slot297')];
        if (slots.length !== 3) return false;
        const imgs = [...root.querySelectorAll('img')];
        if (imgs.some(im => !im.complete || im.naturalWidth === 0)) return false;
        if (expectLegend) {
          const im0 = slots[0].querySelector('img');
          if (!im0 || !String(im0.getAttribute('src') || '').includes('/game-art/trophy/10512') || im0.naturalWidth <= 0) return false;
        }
        const painted = root.querySelectorAll('canvas.dc-st-prism-canvas[data-prism-painted="1"]').length;
        if (painted !== expectPrism) return false;
        return true;
      },
      { sel: rootSelector, expectPrism: combo.expectPrismCount, expectLegend: combo.expectLegendImgSlot0 },
      { timeout: 15000 },
    );
  } catch (err) {
    const diag = await page.evaluate(sel => {
      const root = document.querySelector(sel);
      return {
        exists: Boolean(root),
        html: root?.innerHTML?.slice(0, 600) || document.querySelector('#profilePage .player-home')?.innerHTML?.slice(0, 600) || '',
        imgs: [...(root?.querySelectorAll('img') || [])].map(i => ({ src: i.getAttribute('src'), complete: i.complete, nw: i.naturalWidth })),
        canvases: [...(root?.querySelectorAll('canvas') || [])].map(c => ({ painted: c.dataset.prismPainted, w: c.width, h: c.height })),
      };
    }, rootSelector);
    throw new Error(`waitForReadyTrophies failed (${combo.id} ${rootSelector}): ${JSON.stringify(diag)}`, { cause: err });
  }
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
}

try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const reg = await ctx.request.post(server.url + '/api/auth/register', {
    headers,
    data: { username: 'eq_slots_user', password: 'eq-slots-pass-123' },
  });
  assert.equal(reg.status(), 201, await reg.text());
  const { user } = await reg.json();
  const now = Date.now();

  const ownedTrophies = [
    { id: 10512, name: 'Legend of X-VERSE-X', color: 'image' },
    { id: 10511, name: 'Tribute of X-VERSE-X', color: 'image' },
    { id: 10510, name: 'Spirit of X-VERSE-X', color: 'image' },
    { id: 5010, name: 'CHUNITHM NEW ログイン300日達成！', color: 'rainbow' },
    { id: 9400, name: '全曲EXPERT ALL JUSTICE', color: 'gold' },
    { id: 9581, name: '完全調和（パーフェクト・ハーモニー）', color: 'platina' },
    { id: 10128, name: 'ALL JUSTICE (ULTIMA)', color: 'ultima' },
  ];

  const basePay = {
    player: {
      name: 'EqualSlotsTester',
      rating: 17.05,
      trophy: ownedTrophies[0],
      trophySub1: ownedTrophies[3],
      trophySub2: ownedTrophies[5],
      ownedTrophies,
    },
    scores: [{ id: 2652, level_index: 3, score: 1009500, full_combo: 'alljustice' }],
    meta: { version: 24500 },
  };

  await server.DB.prepare(
    `INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,summary_meta,synced_at) VALUES('src-eq-1',?,'lxns','oauth','66778899','',?,'{}',?,?)`,
  ).bind(
    user.id,
    JSON.stringify(basePay),
    JSON.stringify({ player: basePay.player, cnOp: 112000, cnOpMax: 120000, cnRating: 17.05 }),
    now,
  ).run();
  await server.DB.prepare(`UPDATE users SET active_source_id='src-eq-1' WHERE id=?`).bind(user.id).run();

  await ctx.request.get(server.url + '/api/collectibles/me');
  const assetId = '22222222-2222-4222-8222-222222222222';
  const pngBuf = makePng(608, 72);
  await server.DB.batch([
    server.DB.prepare(`INSERT INTO dev_collectible_assets(id,mime,width,height,bytes,created_at) VALUES(?,'image/png',608,72,?,?)`).bind(assetId, pngBuf.length, now),
    server.DB.prepare(`INSERT INTO dev_collectible_items(id,type,name,description,asset_id,plate_tone,fx_preset,rarity,source_tag,status,created_at,updated_at) VALUES('prism-first100-1','site_trophy','黑胶首发','【创站纪念】前 100 位注册用户 · 唱片边缘的一圈金线，从数字 100 绕到唱片中心。',?,'platina','holo-prism','epic','event','active',?,?)`).bind(assetId, now, now),
    server.DB.prepare(`INSERT INTO dev_collectible_items(id,type,name,description,asset_id,plate_tone,fx_preset,rarity,source_tag,status,created_at,updated_at) VALUES('st_course','site_trophy','星耀课题王者','【课题专属】一期完赛奖励',?,'rainbow','foil-sweep','legendary','challenge_exclusive','active',?,?)`).bind(assetId, now, now),
    server.DB.prepare(`INSERT INTO dev_user_collectibles(user_id,item_id,grant_key,reason,acquired_at) VALUES(?,'prism-first100-1','eq-k1','test',?)`).bind(user.id, now),
    server.DB.prepare(`INSERT INTO dev_user_collectibles(user_id,item_id,grant_key,reason,acquired_at) VALUES(?,'st_course','eq-k2','test',?)`).bind(user.id, now),
  ]);

  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/api/collectibles/asset/' + assetId + '*', route =>
    route.fulfill({ status: 200, contentType: 'image/png', body: pngBuf }),
  );

  let syncTick = now;
  async function applyCombination(combo) {
    syncTick += 1000;
    const pay = {
      ...basePay,
      player: {
        ...basePay.player,
        trophy: combo.gameSlots[0],
        trophySub1: combo.gameSlots[1],
        trophySub2: combo.gameSlots[2],
      },
    };
    await server.DB.prepare(`UPDATE sources SET payload=?, preferences='{}', synced_at=? WHERE id='src-eq-1'`)
      .bind(JSON.stringify(pay), syncTick)
      .run();
    const eqRes = await ctx.request.post(server.url + '/api/collectibles/equip-trophies', {
      headers,
      data: { slots: combo.siteSlots },
    });
    assert.equal(eqRes.status(), 200, await eqRes.text());
  }

  for (const combo of COMBINATIONS) {
    await applyCombination(combo);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(server.url, { waitUntil: 'networkidle' });
    await page.waitForFunction(
      () => typeof current !== 'undefined' && current && current.sourceId === 'src-eq-1' && !queryBusy,
      { timeout: 15000 },
    );
    await page.evaluate(async () => {
      document.documentElement.dataset.deepchuniDev = '1';
      if (session79) session79.devSite = true;
      window.ensureCollectiblesFxCss198?.();
      if (typeof window.ensureActivityHubChunk198 === 'function') {
        await window.ensureActivityHubChunk198();
      }
      if (!session79?.devEconomy?.equipped) {
        const res = await fetch('/api/collectibles/me');
        if (res.ok) {
          const data = await res.json();
          if (session79) session79.devEconomy = { ...(session79.devEconomy || {}), equipped: data.equipped || {} };
        }
      }
      if (typeof renderHome === 'function') renderHome();
    });
    await waitForReadyTrophies(page, '#profilePage .player-home .trophy-stack297', combo);

    console.log(`\n=== ${combo.label} ===`);
    for (const [vw, vh] of VIEWPORTS) {
      await page.setViewportSize({ width: vw, height: vh });
      await waitForReadyTrophies(page, '#profilePage .player-home .trophy-stack297', combo);
      const cardSlots = await measureStack(page, '#profilePage .player-home .trophy-stack297');
      assertEqualSlots(cardSlots, `${combo.id} [profileCard ${vw}x${vh}]`, combo);
      console.log(
        `  [${vw}x${vh}] 资料卡: ` +
          cardSlots.map(s => `slot${s.idx}=${s.w}x${s.h}`).join(' | '),
      );

      await page.locator('#editProfile').click();
      await page.waitForSelector('#profileEditor[open]', { timeout: 10000 });
      await waitForReadyTrophies(page, '#trophyPreview108 .trophy-stack297', combo);
      const prevSlots = await measureStack(page, '#trophyPreview108 .trophy-stack297');
      assertEqualSlots(prevSlots, `${combo.id} [trophyPreview108 ${vw}x${vh}]`, combo);
      console.log(
        `  [${vw}x${vh}] 预览区: ` +
          prevSlots.map(s => `slot${s.idx}=${s.w}x${s.h}`).join(' | '),
      );

      await page.locator('#profileEditor .close').click();
      await page.waitForFunction(() => !document.getElementById('profileEditor')?.open, { timeout: 10000 });
    }
  }

  // Verify Clean UI mode (html[data-ui-style="clean"]) on Combination ① at desktop & mobile
  await applyCombination(COMBINATIONS[0]);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(server.url, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => typeof current !== 'undefined' && current && current.sourceId === 'src-eq-1' && !queryBusy, { timeout: 15000 });
  await page.evaluate(async () => {
    document.documentElement.dataset.deepchuniDev = '1';
    if (session79) session79.devSite = true;
    window.ensureCollectiblesFxCss198?.();
    if (typeof window.ensureActivityHubChunk198 === 'function') {
      await window.ensureActivityHubChunk198();
    }
    if (!session79?.devEconomy?.equipped) {
      const res = await fetch('/api/collectibles/me');
      if (res.ok) {
        const data = await res.json();
        if (session79) session79.devEconomy = { ...(session79.devEconomy || {}), equipped: data.equipped || {} };
      }
    }
    localStorage.setItem('chuni-ui-style', 'clean');
    if (typeof applyUiStyle === 'function') await applyUiStyle('clean');
    else {
      document.documentElement.dataset.uiStyle = 'clean';
      document.body.dataset.uiStyle = 'clean';
    }
    if (typeof renderHome === 'function') renderHome();
  });
  await page.waitForTimeout(250);
  console.log('\n=== Clean UI 模式校验 (组合①) ===');
  for (const [vw, vh] of [[1440, 900], [390, 844]]) {
    await page.setViewportSize({ width: vw, height: vh });
    await waitForReadyTrophies(page, '#profilePage .player-home .trophy-stack297', COMBINATIONS[0]);
    const cleanCard = await measureStack(page, '#profilePage .player-home .trophy-stack297');
    assertEqualSlots(cleanCard, `cleanUI [profileCard ${vw}x${vh}]`, COMBINATIONS[0]);
    console.log(`  [clean ${vw}x${vh}] 资料卡: ` + cleanCard.map(s => `slot${s.idx}=${s.w}x${s.h}`).join(' | '));
  }
  await page.evaluate(async () => {
    localStorage.removeItem('chuni-ui-style');
    if (typeof applyUiStyle === 'function') await applyUiStyle('classic');
    else {
      delete document.documentElement.dataset.uiStyle;
      delete document.body.dataset.uiStyle;
    }
  });

  // Verify bare .trophy-img + legacy .dc-site-trophy.is-image + legacy .dc-site-trophy.is-plate:not(.is-code)
  console.log('\n=== 扩展类型校验 (裸 .trophy-img + 站内 .is-image + 站内 .is-plate) ===');
  for (const [vw, vh] of [[1440, 900], [390, 844], [320, 700]]) {
    await page.setViewportSize({ width: vw, height: vh });
    const extraSlots = await page.evaluate(async () => {
      const home = document.querySelector('#profilePage .player-home');
      const host = document.createElement('div');
      host.id = 'eqExtraTestStack';
      host.className = 'equipped-trophy top-trophy trophy-stack297 is-count-3';
      host.innerHTML =
        `<div class="trophy-slot297 is-primary" data-trophy-slot="0"><img class="trophy-img" src="/game-art/trophy/10512" alt="BareImg"></div>` +
        `<div class="trophy-slot297 is-sub" data-trophy-slot="1"><span class="dc-site-trophy is-image"><img src="/game-art/trophy/10511" alt="SiteImg"></span></div>` +
        `<div class="trophy-slot297 is-sub" data-trophy-slot="2"><span class="dc-site-trophy is-plate tone-rainbow"><span>站内铭牌兼容</span></span></div>`;
      home.appendChild(host);
      const imgs = [...host.querySelectorAll('img')];
      await Promise.all(
        imgs.map(im => (im.complete ? Promise.resolve() : new Promise(r => { im.onload = r; im.onerror = r; }))),
      );
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const out = [...host.querySelectorAll('.trophy-slot297')].map((slot, idx) => {
        const el = slot.firstElementChild;
        const r = el.getBoundingClientRect();
        return { idx, elClass: el.className, w: Number(r.width.toFixed(2)), h: Number(r.height.toFixed(2)) };
      });
      host.remove();
      return out;
    });
    const ws = extraSlots.map(x => x.w);
    const hs = extraSlots.map(x => x.h);
    assert.ok(Math.max(...ws) - Math.min(...ws) <= 1, `extra [${vw}x${vh}] widths mismatch: ${JSON.stringify(extraSlots)}`);
    assert.ok(Math.max(...hs) - Math.min(...hs) <= 1, `extra [${vw}x${vh}] heights mismatch: ${JSON.stringify(extraSlots)}`);
    console.log(`  [${vw}x${vh}] 扩展类型: ` + extraSlots.map(s => `slot${s.idx}=${s.w}x${s.h}`).join(' | '));
  }

  // Optional visual verification screenshot (390x844 DPR 3) on Combination ①
  const shotPath = process.env.EQ_SCREENSHOT_PATH;
  if (shotPath) {
    await fs.mkdir(path.dirname(shotPath), { recursive: true });
    const cookies = await ctx.cookies();
    const shotCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 3,
    });
    await shotCtx.addCookies(cookies);
    const shotPage = await shotCtx.newPage();
    await shotPage.route('**/api/collectibles/asset/' + assetId + '*', route =>
      route.fulfill({ status: 200, contentType: 'image/png', body: pngBuf }),
    );
    await shotPage.goto(server.url, { waitUntil: 'networkidle' });
    await shotPage.waitForFunction(() => typeof current !== 'undefined' && current && current.sourceId === 'src-eq-1' && !queryBusy, { timeout: 15000 });
    await shotPage.evaluate(async () => {
      document.documentElement.dataset.deepchuniDev = '1';
      if (session79) session79.devSite = true;
      window.ensureCollectiblesFxCss198?.();
      if (typeof window.ensureActivityHubChunk198 === 'function') {
        await window.ensureActivityHubChunk198();
      }
      if (!session79?.devEconomy?.equipped) {
        const res = await fetch('/api/collectibles/me');
        if (res.ok) {
          const data = await res.json();
          if (session79) session79.devEconomy = { ...(session79.devEconomy || {}), equipped: data.equipped || {} };
        }
      }
      if (typeof renderHome === 'function') renderHome();
    });
    await waitForReadyTrophies(shotPage, '#profilePage .player-home .trophy-stack297', COMBINATIONS[0]);
    const shotSlots = await measureStack(shotPage, '#profilePage .player-home .trophy-stack297');
    assertEqualSlots(shotSlots, 'screenshot [390x844@3x]', COMBINATIONS[0]);
    await shotPage.locator('#profilePage .player-home').screenshot({ path: shotPath });
    console.log(`\nSaved screenshot: ${shotPath} (${shotSlots.map(s => `slot${s.idx}=${s.w}x${s.h}`).join(' | ')})`);
    await shotCtx.close();
  }

  assert.deepEqual(errors, [], 'no page errors: ' + errors.join('; '));
  console.log('\nPASS trophy-equal-slots-browser: all 4 combinations x 4 viewports (profile card + #trophyPreview108) + Clean UI + extra types verified with <=1px width/height parity and real /game-art/trophy/10512 image.');
} finally {
  await browser.close();
  await server.close();
}
