import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';
import playerApp from '../worker/index.js';

const BRIDGE_SECRET = 'test-trophy-eq-secret-0123456789abcdef';
const TEST_CARD = '10000000000000000383';

const VIEWPORTS = [
  { label: '1440x900', width: 1440, height: 900 },
  { label: '390x844', width: 390, height: 844 },
  { label: '360x780', width: 360, height: 780 },
  { label: '320x700', width: 320, height: 700 },
];

const COMBOS = [
  {
    name: 'combo1_img_gold_rainbow',
    ids: [10512, 9400, 5010],
    imageSlots: { 0: '/game-art/trophy/10512' },
    cssSlots: [1, 2],
  },
  {
    name: 'combo2_gold_img_platina',
    ids: [9400, 10512, 9704],
    imageSlots: { 1: '/game-art/trophy/10512' },
    cssSlots: [0, 2],
  },
  {
    name: 'combo3_css_x3',
    ids: [5010, 9400, 10128],
    imageSlots: {},
    cssSlots: [0, 1, 2],
  },
  {
    name: 'combo4_img_x3',
    ids: [10512, 10511, 10510],
    imageSlots: {
      0: '/game-art/trophy/10512',
      1: '/game-art/trophy/10511',
      2: '/game-art/trophy/10510',
    },
    cssSlots: [],
  },
];

const bridgeServer = http.createServer(async (req, res) => {
  if (req.method !== 'POST' || req.url !== '/internal/rinnet/read') {
    res.writeHead(404).end('not found');
    return;
  }
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  const ts = String(req.headers['x-deepchuni-timestamp'] || '');
  const sig = String(req.headers['x-deepchuni-signature'] || '');
  const expected = crypto.createHmac('sha256', BRIDGE_SECRET).update(`${ts}.${body.accessCode}`).digest('hex');
  if (sig !== expected || body.accessCode !== TEST_CARD) {
    res.writeHead(401, { 'Content-Type': 'application/json' }).end(JSON.stringify({ ok: false, error: 'auth failed' }));
    return;
  }
  res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({
    ok: true,
    userId: '383001',
    userData: {
      userName: 'EQUAL SLOTS TEST',
      level: 66,
      reincarnationNum: 6,
      playCount: 999,
      playerRating: 1715,
      highestRating: 1720,
      overPowerPoint: 11625681,
      overPowerRate: 9799,
      characterId: 9740,
      charaIllustId: 9741,
      trophyId: 10512,
      trophyIdSub1: 9400,
      trophyIdSub2: 5010,
      lastRomVersion: '2.50.00',
      lastDataVersion: '2.50.14',
      lastPlayDate: '2026-12-20 21:00:00',
    },
    scores: [
      { musicId: 2059, level: 3, scoreMax: 1009500, isFullCombo: true, isAllJustice: true, isSuccess: 1, fullChain: 2, theoryCount: 0, scoreRank: 13 },
    ],
    characters: [
      { id: 9740, level: 50, playCount: 80, assignIllust: 9741, exMaxLv: 50 },
    ],
    trophyIds: [10512, 10511, 10510, 9400, 5010, 9704, 10128],
    recents: [
      { musicId: 2059, level: 3, score: 1009500 },
    ],
  }));
});

await new Promise((resolve) => bridgeServer.listen(0, '127.0.0.1', resolve));
const bridgeUrl = `http://127.0.0.1:${bridgeServer.address().port}/internal/rinnet/read`;

const server = await previewServer({
  app: playerApp,
  overrides: {
    RINNET_BRIDGE_URL: bridgeUrl,
    RINNET_BRIDGE_SECRET: BRIDGE_SECRET,
  },
});

const browser = await chromium.launch({ channel: 'chrome', headless: true })
  .catch(() => chromium.launch({ channel: 'msedge', headless: true }))
  .catch(() => chromium.launch({ headless: true }));

async function waitImagesInStack(page, stackSelector) {
  await page.waitForFunction((sel) => {
    const imgs = [...document.querySelectorAll(`${sel} .trophy-slot297 img`)];
    return imgs.every((img) => img.complete && img.naturalWidth > 0);
  }, stackSelector, { timeout: 10000 });
}

async function measureStack(page, stackSelector) {
  await waitImagesInStack(page, stackSelector);
  return page.evaluate((sel) => {
    const stack = document.querySelector(sel);
    if (!stack) return null;
    const slots = [...stack.querySelectorAll('.trophy-slot297')];
    return {
      stackOverflow: stack.scrollWidth - stack.clientWidth,
      slots: slots.map((slot, idx) => {
        const el = slot.firstElementChild;
        const rect = el ? el.getBoundingClientRect() : { width: 0, height: 0 };
        const img = slot.querySelector('img');
        return {
          idx,
          slotClass: slot.className,
          elTag: el ? el.tagName : '',
          elClass: el ? el.className : '',
          w: Number(rect.width.toFixed(2)),
          h: Number(rect.height.toFixed(2)),
          imgSrc: img ? img.getAttribute('src') : null,
          imgNaturalW: img ? img.naturalWidth : 0,
          imgNaturalH: img ? img.naturalHeight : 0,
          imgComplete: img ? img.complete : false,
        };
      }),
    };
  }, stackSelector);
}

function assertEqualThreeSlots(measurement, combo, contextLabel) {
  assert.ok(measurement, `Missing stack for ${contextLabel}`);
  assert.equal(measurement.slots.length, 3, `Expected 3 slots for ${contextLabel}`);
  assert.ok(measurement.stackOverflow <= 1, `Horizontal overflow in ${contextLabel}: ${measurement.stackOverflow}px`);

  const [s0, s1, s2] = measurement.slots;
  for (const s of [s0, s1, s2]) {
    assert.ok(s.w > 100 && s.h > 20, `Invalid trophy box in ${contextLabel}: ${JSON.stringify(s)}`);
  }

  for (const [idxStr, expectedSrc] of Object.entries(combo.imageSlots)) {
    const s = measurement.slots[Number(idxStr)];
    assert.ok(s.imgSrc && s.imgSrc.includes(expectedSrc), `${contextLabel} slot ${idxStr} must render img src containing ${expectedSrc}, got ${JSON.stringify(s)}`);
    assert.equal(s.imgComplete, true, `${contextLabel} slot ${idxStr} image must finish loading`);
    assert.ok(s.imgNaturalW > 0, `${contextLabel} slot ${idxStr} image naturalWidth must be > 0, got ${s.imgNaturalW}`);
    assert.ok(!s.elClass.includes('net-title-plate'), `${contextLabel} slot ${idxStr} must NOT degrade to CSS .net-title-plate`);
  }
  for (const idx of combo.cssSlots) {
    const s = measurement.slots[idx];
    assert.ok(s.elClass.includes('net-title-plate'), `${contextLabel} slot ${idx} must render .net-title-plate, got ${s.elClass}`);
  }

  const pairs = [[s0, s1], [s1, s2], [s0, s2]];
  for (const [a, b] of pairs) {
    const dw = Math.abs(a.w - b.w);
    const dh = Math.abs(a.h - b.h);
    assert.ok(dw <= 1, `${contextLabel} width mismatch (${a.w} vs ${b.w}, diff=${dw.toFixed(2)}px): ${JSON.stringify(measurement.slots)}`);
    assert.ok(dh <= 1, `${contextLabel} height mismatch (${a.h} vs ${b.h}, diff=${dh.toFixed(2)}px): ${JSON.stringify(measurement.slots)}`);
  }

  const fmt = (s) => `${s.w.toFixed(2)}x${s.h.toFixed(2)}`;
  console.log(`  [${contextLabel}] slot0=${fmt(s0)} | slot1=${fmt(s1)} | slot2=${fmt(s2)}`);
}

try {
  const regRes = await fetch(`${server.url}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', origin: server.url },
    body: JSON.stringify({ username: 'eqslots383', password: 'StrongPassword383!', displayName: 'EqSlotsPlayer' }),
  });
  assert.ok(regRes.status === 200 || regRes.status === 201);
  const sessTok = (regRes.headers.get('set-cookie') || '').match(/chuni_session=([^;]+)/)?.[1];
  const cookie = `chuni_session=${sessTok}`;

  const bindRes = await fetch(`${server.url}/api/sources`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie, origin: server.url },
    body: JSON.stringify({ mode: 'rinnet', token: TEST_CARD }),
  });
  assert.equal(bindRes.status, 200);
  const bound = await bindRes.json();
  const sourceId = bound.sourceId;

  assert.equal(bound.player?.trophy?.id, 10512, 'Primary trophy must be Legend of X-VERSE-X (10512)');
  assert.equal(bound.player?.trophy?.color, 'image', 'Legend of X-VERSE-X must have color=image');

  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const u = new URL(server.url);
  await context.addCookies([{ name: 'chuni_session', value: sessTok, domain: u.hostname, path: '/' }]);
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));

  await page.goto(server.url, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('body:not(.app-loading)', { timeout: 15000 });
  await page.waitForSelector('#profilePage .player-home .trophy-stack297.is-count-3', { timeout: 15000 });

  for (const combo of COMBOS) {
    const patchRes = await fetch(`${server.url}/api/sources/${sourceId}/preferences`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: cookie, origin: server.url },
      body: JSON.stringify({
        trophyId: combo.ids[0],
        trophySub1Id: combo.ids[1],
        trophySub2Id: combo.ids[2],
      }),
    });
    assert.equal(patchRes.status, 200, `Failed to set combo ${combo.name}`);

    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('body:not(.app-loading)', { timeout: 15000 });
    await page.waitForSelector('#profilePage .player-home .trophy-stack297.is-count-3', { timeout: 15000 });

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

      const profileMeasure = await measureStack(page, '#profilePage .player-home .trophy-stack297');
      assertEqualThreeSlots(profileMeasure, combo, `profile | ${vp.label} | ${combo.name}`);

      await page.click('#editProfile');
      await page.waitForSelector('#profileEditor[open] #trophyPreview108 .trophy-stack297.is-count-3', { timeout: 10000 });
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

      const previewMeasure = await measureStack(page, '#profileEditor #trophyPreview108 .trophy-stack297');
      assertEqualThreeSlots(previewMeasure, combo, `preview | ${vp.label} | ${combo.name}`);

      await page.click('#profileEditor .close');
      await page.waitForFunction(() => !document.querySelector('#profileEditor')?.open, { timeout: 10000 });
    }
  }

  // Also verify direct .trophy-img (non-FX image trophy) mixed with .ver-trophy-fx108.ver-fx-plate & .net-title-plate
  for (const vp of VIEWPORTS) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    const directMeasure = await page.evaluate(async () => {
      const card = document.querySelector('#profilePage .player-home.compact-profile');
      const host = document.createElement('div');
      host.className = 'equipped-trophy top-trophy trophy-stack297 is-count-3';
      host.setAttribute('data-trophy-count', '3');
      host.innerHTML = [
        `<div class="trophy-slot297 is-primary">${renderTrophyPlate({ id: 10512, name: 'Legend of X-VERSE-X', color: 'image' }, false)}</div>`,
        `<div class="trophy-slot297 is-sub">${renderTrophyPlate({ id: 10512, name: 'Direct Image Plate', color: 'image' }, false)}</div>`,
        `<div class="trophy-slot297 is-sub">${renderTrophyPlate({ id: 5010, name: 'CHUNITHM NEW ログイン300日達成！', color: 'rainbow' }, false)}</div>`,
      ].join('');
      card.appendChild(host);
      await Promise.all([...host.querySelectorAll('img')].map((img) => (
        img.complete && img.naturalWidth > 0
          ? Promise.resolve()
          : new Promise((res) => { img.addEventListener('load', res, { once: true }); img.addEventListener('error', res, { once: true }); })
      )));
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const slots = [...host.querySelectorAll('.trophy-slot297')].map((slot, idx) => {
        const el = slot.firstElementChild;
        const r = el.getBoundingClientRect();
        const img = slot.querySelector('img');
        return {
          idx,
          slotClass: slot.className,
          elTag: el.tagName,
          elClass: el.className,
          w: Number(r.width.toFixed(2)),
          h: Number(r.height.toFixed(2)),
          imgSrc: img ? img.getAttribute('src') : null,
          imgNaturalW: img ? img.naturalWidth : 0,
          imgNaturalH: img ? img.naturalHeight : 0,
          imgComplete: img ? img.complete : false,
        };
      });
      const ov = host.scrollWidth - host.clientWidth;
      host.remove();
      return { stackOverflow: ov, slots };
    });
    assertEqualThreeSlots(
      directMeasure,
      { name: 'direct_img_mixed', imageSlots: { 0: '/game-art/trophy/10512', 1: '/game-art/trophy/10512' }, cssSlots: [2] },
      `direct-img | ${vp.label}`
    );
    assert.equal(directMeasure.slots[1].elTag, 'IMG', `Direct image slot must render bare <img class="trophy-img"> at ${vp.label}`);
  }

  // Also verify Clean UI style (html[data-ui-style="clean"]) on combo1 across desktop & mobile
  const restoreCombo1 = await fetch(`${server.url}/api/sources/${sourceId}/preferences`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: cookie, origin: server.url },
    body: JSON.stringify({ trophyId: 10512, trophySub1Id: 9400, trophySub2Id: 5010 }),
  });
  assert.equal(restoreCombo1.status, 200);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('body:not(.app-loading)', { timeout: 15000 });
  await page.waitForSelector('#profilePage .player-home .trophy-stack297.is-count-3', { timeout: 15000 });

  await page.evaluate(async () => {
    localStorage.setItem('chuni-ui-style', 'clean');
    if (typeof applyUiStyle174 === 'function') await applyUiStyle174('clean');
    else {
      document.documentElement.dataset.uiStyle = 'clean';
      document.body.dataset.uiStyle = 'clean';
    }
  });
  for (const vp of [VIEWPORTS[0], VIEWPORTS[1], VIEWPORTS[3]]) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const cleanMeasure = await measureStack(page, '#profilePage .player-home .trophy-stack297');
    assertEqualThreeSlots(cleanMeasure, COMBOS[0], `clean-ui | ${vp.label} | ${COMBOS[0].name}`);
  }

  // Optional screenshot output when requested via SAVE_TROPHY_EQ_SHOT
  const shotPath = process.env.SAVE_TROPHY_EQ_SHOT;
  if (shotPath) {
    const mobileCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 3,
    });
    await mobileCtx.addCookies([{ name: 'chuni_session', value: sessTok, domain: u.hostname, path: '/' }]);
    const mobilePage = await mobileCtx.newPage();
    await mobilePage.goto(server.url, { waitUntil: 'domcontentloaded' });
    await mobilePage.waitForSelector('body:not(.app-loading)', { timeout: 15000 });
    await mobilePage.waitForSelector('#profilePage .player-home .trophy-stack297.is-count-3', { timeout: 15000 });
    await waitImagesInStack(mobilePage, '#profilePage .player-home .trophy-stack297');
    await mobilePage.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    await fs.mkdir(path.dirname(shotPath), { recursive: true });
    await mobilePage.locator('#profilePage .player-home').screenshot({ path: shotPath });
    await mobileCtx.close();
    console.log(`Saved verification screenshot to ${shotPath}`);
  }

  assert.deepEqual(pageErrors, [], `Unexpected page errors: ${pageErrors.join('; ')}`);
  await context.close();
  console.log('PASS trophy-equal-slots-browser: all 4 viewports x 4 combos (profile + preview), direct .trophy-img & clean UI verified!');
} finally {
  await browser.close();
  await server.close();
  bridgeServer.close();
}
