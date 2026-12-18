import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';
import playerApp from '../worker/index.js';

const BRIDGE_SECRET = 'test-v297-bridge-secret-0123456789abcdef';
const TEST_CARD = '10000000000000000097';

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
    userId: '297001',
    userData: {
      userName: 'TRIPLE TITLE TEST',
      level: 66,
      reincarnationNum: 6,
      playCount: 999,
      playerRating: 1715,
      highestRating: 1720,
      overPowerPoint: 11625681,
      overPowerRate: 9799,
      characterId: 9740,
      charaIllustId: 9741,
      trophyId: 1,
      trophyIdSub1: 9704,
      trophyIdSub2: 9581,
      avatarWear: 3103401,
      avatarHead: 3203401,
      avatarFace: 3303401,
      avatarSkin: 1400001,
      avatarItem: 2500039,
      avatarFront: 1600001,
      avatarBack: 6703701,
      lastRomVersion: '2.50.00',
      lastDataVersion: '2.50.14',
      lastPlayDate: '2026-12-12 21:06:00',
    },
    scores: [
      { musicId: 2059, level: 3, scoreMax: 1009500, isFullCombo: true, isAllJustice: true, isSuccess: 1, fullChain: 2, theoryCount: 0, scoreRank: 13 },
    ],
    characters: [
      { id: 9740, level: 50, playCount: 80, assignIllust: 9741, exMaxLv: 50 },
    ],
    trophyIds: [1, 2, 3, 4, 5, 9581, 9704],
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

try {
  const regRes = await fetch(`${server.url}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', origin: server.url },
    body: JSON.stringify({ username: 'v297user', password: 'StrongPassword297!', displayName: 'V297Player' }),
  });
  assert.ok(regRes.status === 200 || regRes.status === 201);
  const sessTok = (regRes.headers.get('set-cookie') || '').match(/chuni_session=([^;]+)/)?.[1];
  const cookie = `chuni_session=${sessTok}`;

  // Bind RinNET account with 3 trophies + penguin outfit
  const bindRes = await fetch(`${server.url}/api/sources`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie, origin: server.url },
    body: JSON.stringify({ mode: 'rinnet', token: TEST_CARD }),
  });
  assert.equal(bindRes.status, 200);
  const bound = await bindRes.json();
  const sourceId = bound.sourceId;
  assert.ok(bound.player?.trophy && bound.player?.trophySub1 && bound.player?.trophySub2, 'RinNET must parse all 3 upstream trophies');

  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const u = new URL(server.url);
  await context.addCookies([{ name: 'chuni_session', value: sessTok, domain: u.hostname, path: '/' }]);
  const page = await context.newPage();
  await page.goto(server.url, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('body:not(.app-loading)', { timeout: 15000 });
  await page.waitForSelector('.player-home .trophy-stack297.is-count-3', { timeout: 15000 });

  // 1. Verify three trophies, the desktop side-by-side layout, and the next goals below them.
  const state3 = await page.evaluate(() => {
    const card = document.querySelector('.player-home');
    const stack = document.querySelector('.player-home .trophy-stack297');
    const slotBoxes = [...(stack?.querySelectorAll('.trophy-slot297') || [])].map(s => {
      const plate = s.firstElementChild || s;
      const r = plate.getBoundingClientRect();
      return { w: r.width, h: r.height };
    });
    const penguin = document.querySelector('#homeVirtualAvatar297');
    const goals = document.querySelector('#homeNextGoals');
    return {
      cardH: card?.getBoundingClientRect().height || 0,
      stackH: stack?.getBoundingClientRect().height || 0,
      slots: slotBoxes.length,
      slotBoxes,
      hasPenguin: !!penguin,
      penguinTop: penguin?.getBoundingClientRect().top || 0,
      penguinLeft: penguin?.getBoundingClientRect().left || 0,
      penguinBottom: penguin?.getBoundingClientRect().bottom || 0,
      cardTop: card?.getBoundingClientRect().top || 0,
      cardRight: card?.getBoundingClientRect().right || 0,
      cardBottom: card?.getBoundingClientRect().bottom || 0,
      goalsTop: goals?.getBoundingClientRect().top || 0,
      hasStage: !!document.querySelector('#homeVirtualAvatar297 .home-penguin-stage297'),
    };
  });
  assert.equal(state3.slots, 3, 'Must render 3 trophy slots');
  assert.ok(Math.abs(state3.slotBoxes[0].w - state3.slotBoxes[1].w) <= 1.5 && Math.abs(state3.slotBoxes[1].w - state3.slotBoxes[2].w) <= 1.5, `All 3 trophy plates must have identical width: ${JSON.stringify(state3.slotBoxes)}`);
  assert.ok(Math.abs(state3.slotBoxes[0].h - state3.slotBoxes[1].h) <= 1.5 && Math.abs(state3.slotBoxes[1].h - state3.slotBoxes[2].h) <= 1.5, `All 3 trophy plates must have identical height: ${JSON.stringify(state3.slotBoxes)}`);
  assert.equal(state3.hasPenguin, true, 'Home virtual avatar card must render by default');
  assert.equal(state3.hasStage, true, 'Penguin 14-layer stage must render inside virtual avatar card');
  assert.ok(state3.penguinLeft >= state3.cardRight - 2 && Math.abs(state3.penguinTop - state3.cardTop) <= 2,
    'Desktop virtual avatar card must align beside the profile');
  assert.ok(state3.goalsTop >= Math.max(state3.penguinBottom, state3.cardBottom) - 2,
    'Next goals must appear below both desktop cards');

  // 2. Verify 6 viewports & 3 themes zero horizontal overflow with 3 trophies + penguin
  for (const theme of ['xvx', 'mate', 'paradiselost']) {
    await page.evaluate((t) => { localStorage.setItem('chuni-art-theme', t); applyVisualTheme(); }, theme);
    for (const [w, h] of [[320, 568], [375, 812], [812, 375], [768, 1024], [1024, 768], [1440, 900]]) {
      await page.setViewportSize({ width: w, height: h });
      const ovInfo = await page.evaluate(() => {
        const els = ['#profilePage', '.player-home', '.player-home .trophy-stack297', '#homeVirtualAvatar297'];
        const bad = els.map(sel => {
          const el = document.querySelector(sel);
          if (!el) return null;
          const r = el.getBoundingClientRect();
          const sw = sel === '.player-home' ? 0 : (el.scrollWidth - el.clientWidth);
          return (r.right > window.innerWidth + 1 || sw > 2) ? { sel, right: Math.round(r.right), iw: window.innerWidth, sw } : null;
        }).filter(Boolean);
        return {
          bad,
          profileBottom: document.querySelector('.player-home').getBoundingClientRect().bottom,
          penguinTop: document.querySelector('#homeVirtualAvatar297').getBoundingClientRect().top,
          docOv: document.documentElement.scrollWidth - window.innerWidth,
          pauseBtns: document.querySelectorAll('.trophy-marquee-pause127').length,
        };
      });
      assert.equal(ovInfo.bad.length, 0, `Profile/trophy/penguin overflow at ${theme} ${w}x${h}: ${JSON.stringify(ovInfo.bad)}`);
      if (w < 1100) assert.ok(ovInfo.penguinTop >= ovInfo.profileBottom - 2, 'Narrow profile stacks the virtual avatar below');
      assert.equal(ovInfo.pauseBtns, 0, `Must NOT render marquee play/pause button at ${theme} ${w}x${h}`);
    }
  }
  await page.evaluate(() => { localStorage.setItem('chuni-art-theme', 'xvx'); applyVisualTheme(); });

  // 2b. Verify #profileEditor with extra-long trophy has ZERO horizontal scroll & ZERO pause button on mobile 375x812 & 320x568
  for (const [w, h] of [[375, 812], [320, 568]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.click('#editProfile');
    await page.waitForSelector('#profileEditor[open]', { timeout: 10000 });
    await page.waitForTimeout(160);
    const edCheck = await page.evaluate(() => {
      const dlg = document.querySelector('#profileEditor');
      const wrap = document.querySelector('#profileEditor .pe238-wrap');
      const prev = document.querySelector('#profileEditor .pe238-trophy-prev');
      const slots = [...document.querySelectorAll('#profileEditor .pe238-trophy-prev .trophy-slot297 .net-title-plate')].map(el => {
        const r = el.getBoundingClientRect();
        return { w: r.width, h: r.height };
      });
      return {
        dlgOv: dlg ? dlg.scrollWidth - dlg.clientWidth : 0,
        wrapOv: wrap ? wrap.scrollWidth - wrap.clientWidth : 0,
        prevOv: prev ? prev.scrollWidth - prev.clientWidth : 0,
        pauseBtns: document.querySelectorAll('.trophy-marquee-pause127').length,
        slots,
      };
    });
    assert.ok(edCheck.dlgOv <= 1, `#profileEditor must not scroll horizontally at ${w}x${h}: ${JSON.stringify(edCheck)}`);
    assert.ok(edCheck.wrapOv <= 1, `.pe238-wrap must not scroll horizontally at ${w}x${h}: ${JSON.stringify(edCheck)}`);
    assert.ok(edCheck.prevOv <= 1, `.pe238-trophy-prev must not overflow at ${w}x${h}: ${JSON.stringify(edCheck)}`);
    assert.equal(edCheck.pauseBtns, 0, `#profileEditor must not render play/pause buttons at ${w}x${h}`);
    if (edCheck.slots.length === 3) {
      assert.ok(Math.abs(edCheck.slots[0].w - edCheck.slots[1].w) <= 1.5 && Math.abs(edCheck.slots[1].w - edCheck.slots[2].w) <= 1.5, `All 3 preview plates must have equal width at ${w}x${h}: ${JSON.stringify(edCheck.slots)}`);
    }
    await page.click('#profileEditor .close');
    await page.waitForFunction(() => !document.querySelector('#profileEditor')?.open, { timeout: 10000 });
  }
  await page.setViewportSize({ width: 1440, height: 900 });

  // 3. Test clicking the home penguin card jumps to 收藏品进度 -> 我的角色 -> 我的企鹅
  await page.click('#homePenguinJumpBtn297');
  await page.waitForSelector('#myCharaTabPenguin245.is-active', { timeout: 10000 });
  await page.waitForSelector('#myPenguinDressBtn245', { timeout: 10000 });

  // 4. Test 「最近游玩」has ZERO annotation in #viewNote
  await page.click('nav.tabs [data-tab="records"]');
  await page.waitForSelector('[data-record-view="recents"]', { timeout: 10000 });
  await page.click('[data-record-view="recents"]');
  await page.waitForTimeout(200);
  const recentNoteState = await page.evaluate(() => {
    const vn = document.querySelector('#viewNote');
    return { hidden: !!vn?.hidden, text: (vn?.textContent || '').trim() };
  });
  assert.equal(recentNoteState.hidden, true, 'Recent plays #viewNote must be hidden');
  assert.equal(recentNoteState.text, '', 'Recent plays #viewNote must have no annotation text');

  // Return to Home
  await page.click('nav.tabs [data-tab="profile"]');
  await page.waitForSelector('.player-home', { timeout: 10000 });

  // 5. Clear Slot 3 -> verify 2 trophies & card height shrinks cleanly!
  await page.click('#editProfile');
  await page.waitForSelector('#profileEditor[open]');
  await page.click('#trophySlotTabs297 [data-trophy-slot-tab="2"]');
  await page.waitForSelector('#trophyClearSlot297');
  await page.click('#trophyClearSlot297');
  await page.click('#saveProfile');
  await page.waitForFunction(() => !document.querySelector('#profileEditor')?.open, { timeout: 10000 });
  await page.waitForSelector('.player-home .trophy-stack297.is-count-2', { timeout: 10000 });
  const h2 = await page.evaluate(() => document.querySelector('.player-home').getBoundingClientRect().height);
  assert.ok(h2 < state3.cardH - 20, `2-trophy card (${h2}) must shrink cleanly below 3-trophy card (${state3.cardH})`);

  // 6. Clear Slot 2 -> verify 1 trophy & card height shrinks further!
  await page.click('#editProfile');
  await page.waitForSelector('#profileEditor[open]');
  await page.click('#trophySlotTabs297 [data-trophy-slot-tab="1"]');
  await page.waitForSelector('#trophyClearSlot297');
  await page.click('#trophyClearSlot297');
  await page.click('#saveProfile');
  await page.waitForFunction(() => !document.querySelector('#profileEditor')?.open, { timeout: 10000 });
  await page.waitForSelector('.player-home .trophy-stack297.is-count-1', { timeout: 10000 });
  const h1 = await page.evaluate(() => document.querySelector('.player-home').getBoundingClientRect().height);
  assert.ok(h1 < h2 - 20, `1-trophy card (${h1}) must shrink cleanly below 2-trophy card (${h2})`);

  // 7. Clear Slot 1 -> verify 0 trophies (no .top-trophy, no empty gap!) AND toggle OFF showHomePenguin!
  await page.click('#editProfile');
  await page.waitForSelector('#profileEditor[open]');
  await page.click('#trophySlotTabs297 [data-trophy-slot-tab="0"]');
  await page.waitForSelector('#trophyClearSlot297');
  await page.click('#trophyClearSlot297');
  await page.uncheck('#profileShowHomePenguin297');
  await page.click('#saveProfile');
  await page.waitForFunction(() => !document.querySelector('#profileEditor')?.open, { timeout: 10000 });
  await page.waitForSelector('.player-home.has-no-trophy297', { timeout: 10000 });
  const state0 = await page.evaluate(() => ({
    cardH: document.querySelector('.player-home').getBoundingClientRect().height,
    hasTopTrophy: !!document.querySelector('.player-home :is(.top-trophy, .trophy-stack297)'),
    hasPenguin: !!document.querySelector('#homeVirtualAvatar297'),
    hasGoals: !!document.querySelector('#homeNextGoals'),
  }));
  assert.equal(state0.hasTopTrophy, false, '0-trophy card must omit .top-trophy completely');
  assert.ok(state0.cardH <= h1 - 20, `0-trophy card (${state0.cardH}) must shrink cleanly below 1-trophy card (${h1})`);
  assert.equal(state0.hasPenguin, false, 'Disabling showHomePenguin must hide #homeVirtualAvatar297');
  assert.equal(state0.hasGoals, true, 'Next goals must remain visible immediately below profile card');

  // 8. Reload page and verify persistence of 0 trophies + showHomePenguin=false!
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('body:not(.app-loading)', { timeout: 15000 });
  await page.waitForSelector('.player-home.has-no-trophy297', { timeout: 15000 });
  assert.equal(await page.locator('#homeVirtualAvatar297').count(), 0, 'showHomePenguin=false must persist across reload');

  // 9. Re-enable showHomePenguin & restore 3 trophies -> verify persistence
  const restorePrefRes = await fetch(`${server.url}/api/sources/${sourceId}/preferences`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: cookie, origin: server.url },
    body: JSON.stringify({ trophyId: 1, trophySub1Id: 2, trophySub2Id: 3, showHomePenguin: true }),
  });
  assert.equal(restorePrefRes.status, 200);
  const restoredPref = (await restorePrefRes.json()).preferences;
  assert.equal(restoredPref.trophyId, 1);
  assert.equal(restoredPref.trophySub1Id, 2);
  assert.equal(restoredPref.trophySub2Id, 3);
  assert.equal(restoredPref.showHomePenguin, true);

  // 10. Test Direct Sync HTML automatically extracts & auto-equips all 3 trophies (incl. image trophy + honor_bg_master AJ platina)
  //     EVEN WHEN user previously saved manual overrides (trophyId: 1, trophySub1Id: 0, trophySub2Id: 0), without tapping「沿用源站」!
  const tokRes = await fetch(`${server.url}/api/direct-sync/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie, origin: server.url },
    body: JSON.stringify({ rotate: true }),
  });
  assert.equal(tokRes.status, 200);
  const directToken = (await tokRes.json()).token;
  const directHomeHtml = `<!doctype html><html><body>
    <div class="player_name_in">直连三称号测试</div>
    <div class="player_lv">66</div>
    <div class="player_honor_short" style="background-image:url(https://chunithm.wahlap.com/mobile/images/honor_bg_rainbow.png)"><div class="player_honor_text"><span>直连主称号</span></div></div>
    <div class="player_honor_short" style="background-image:url(https://chunithm.wahlap.com/mobile/images/honor_bg_platina.png)"><div class="player_honor_text"><span>直连副称号一</span></div></div>
    <div class="player_honor_short" style="background-image:url(https://chunithm.wahlap.com/mobile/images/honor_bg_master.png)"><div class="player_honor_text"><span>Just You</span></div></div>
  </body></html>`;
  const directPushRes = await fetch(`${server.url}/api/direct-sync/push`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${directToken}` },
    body: JSON.stringify({
      region: 'cn',
      html: {
        home: directHomeHtml,
        friendCode: '<div class="user_data_friend_code">998877665544332</div>',
      },
      scores: [{ id: 2059, level_index: 3, score: 1009000, full_combo: 'alljustice' }],
      trophies: [{ id: 8773, color: 'image' }],
    }),
  });
  assert.equal(directPushRes.status, 200, 'direct sync push with 3 trophies must succeed');
  const directPushData = await directPushRes.json();

  // Pre-seed stale manual overrides (simulating old trophySub1Id:0, trophySub2Id:0) then re-push updated 3 trophies
  const pinRes = await fetch(`${server.url}/api/sources/${directPushData.sourceId}/preferences`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: cookie, origin: server.url },
    body: JSON.stringify({ trophyId: 8773, trophySub1Id: 0, trophySub2Id: 0 }),
  });
  assert.equal(pinRes.status, 200);

  const directPushRes2 = await fetch(`${server.url}/api/direct-sync/push`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${directToken}` },
    body: JSON.stringify({
      region: 'cn',
      player: {
        name: '直连三称号测试',
        friend_code: '998877665544332',
        trophy: { id: 8773, color: 'image' },
        trophySub1: { name: '七海 あおい／夢の合わさる場所で', color: 'platina' },
        trophySub2: { name: 'Just You', color: 'platina' }
      },
      html: {
        home: directHomeHtml,
        friendCode: '<div class="user_data_friend_code">998877665544332</div>',
      },
      scores: [{ id: 2059, level_index: 3, score: 1009000, full_combo: 'alljustice' }],
      trophies: [{ id: 8773, color: 'image' }],
    }),
  });
  assert.equal(directPushRes2.status, 200);

  const directSrcRes = await fetch(`${server.url}/api/sources/${directPushData.sourceId}`, { headers: { Cookie: cookie } });
  const directSrc = await directSrcRes.json();
  assert.equal(directSrc.player?.trophy?.id, 8773);
  assert.equal(directSrc.player?.trophy?.name, 'Tribute of AMAZON');
  assert.equal(directSrc.player?.trophySub1?.name, '七海 あおい／夢の合わさる場所で');
  assert.equal(directSrc.player?.trophySub1?.color, 'platina');
  assert.equal(directSrc.player?.trophySub2?.name, 'Just You');
  assert.equal(directSrc.player?.trophySub2?.color, 'platina', 'MASTER AJ honor_bg_master must stay platina');
  assert.equal(directSrc.preferences?.trophyId ?? null, null, 'autoSyncTrophy must reset stale trophyId override');
  assert.equal(directSrc.preferences?.trophySub1Id ?? null, null, 'autoSyncTrophy must reset stale trophySub1Id:0 override');
  assert.equal(directSrc.preferences?.trophySub2Id ?? null, null, 'autoSyncTrophy must reset stale trophySub2Id:0 override');

  // Verify mobile upward-scroll GPU guard: .player-home must NOT use contain:paint (prevents top-tile white eviction)
  // AND mobile version trophy special effects (.ver-fx-sweep108, .ver-fx-sparks108, .ver-fx-aura108) remain active even in a 3-trophy stack!
  await page.setViewportSize({ width: 375, height: 812 });
  const fxAndPenguinCheck = await page.evaluate(() => {
    const card = document.querySelector('.player-home.compact-profile');
    const dummy = document.createElement('div');
    dummy.className = 'equipped-trophy top-trophy trophy-stack297 is-count-3';
    dummy.innerHTML = `<div class="trophy-slot297 is-primary">${renderTrophyPlate({ id: 8773, name: 'Tribute of AMAZON', color: 'image', art: 'trophy-8773' }, false)}</div>`;
    card.appendChild(dummy);
    const sweep = dummy.querySelector('.ver-fx-sweep108');
    const sparks = dummy.querySelector('.ver-fx-sparks108');
    const aura = dummy.querySelector('.ver-fx-aura108');
    const sweepDisp = sweep ? getComputedStyle(sweep).display : 'none';
    const sparksDisp = sparks ? getComputedStyle(sparks).display : 'none';
    const auraFilter = aura ? getComputedStyle(aura).filter : 'none';
    dummy.remove();
    const wigHtml = window.buildPenguinStageHtml244({ head: 3203401, wear: 3103401 });
    const silverHeadHtml = window.buildPenguinStageHtml244({ head: 3200101, wear: 1100001 });
    const goldHeadHtml = window.buildPenguinStageHtml244({ head: 3200201, wear: 1100001 });
    const tiaraHtml = window.buildPenguinStageHtml244({ head: 3200401, wear: 1100001 });
    const defHtml = window.buildPenguinStageHtml244({ head: 1200001, wear: 1100001, front: 4605201 });
    return {
      contain: card ? getComputedStyle(card).contain : '',
      sweepDisp,
      sparksDisp,
      auraFilter,
      wigHasDefaultHair: wigHtml.includes('pg244-hair'),
      silverHasDefaultHair: silverHeadHtml.includes('pg244-hair'),
      goldHasDefaultHair: goldHeadHtml.includes('pg244-hair'),
      tiaraHasDefaultHair: tiaraHtml.includes('pg244-hair'),
      defHasDefaultHair: defHtml.includes('pg244-hair'),
      baseUsesV303: defHtml.includes('/penguin-asset/base/face?v=303') && defHtml.includes('/penguin-asset/base/hair?v=303') && defHtml.includes('/penguin-asset/base/hand_r?v=303') && defHtml.includes('/penguin-asset/base/hand_l?v=303')
    };
  });
  assert.ok(!fxAndPenguinCheck.contain.includes('paint'), `.player-home must not use contain:paint (got "${fxAndPenguinCheck.contain}")`);
  assert.notEqual(fxAndPenguinCheck.sweepDisp, 'none', 'Mobile 3-trophy stack must keep .ver-fx-sweep108 visible');
  assert.notEqual(fxAndPenguinCheck.sparksDisp, 'none', 'Mobile 3-trophy stack must keep .ver-fx-sparks108 visible');
  assert.ok(fxAndPenguinCheck.auraFilter.includes('blur'), 'Mobile Tribute trophy must keep glowing aura blur');
  assert.equal(fxAndPenguinCheck.wigHasDefaultHair, false, 'Custom wig head (3203401) must hide default penguin Mohawk crest');
  assert.equal(fxAndPenguinCheck.silverHasDefaultHair, false, 'Silver normal head (3200101) has baked silver crest and must hide orange base/hair');
  assert.equal(fxAndPenguinCheck.goldHasDefaultHair, false, 'Gold normal head (3200201) has baked gold crest and must hide orange base/hair');
  assert.equal(fxAndPenguinCheck.tiaraHasDefaultHair, false, 'Tiara head (3200401) must hide default penguin crest per official SEGA rig');
  assert.equal(fxAndPenguinCheck.defHasDefaultHair, true, 'Default head (1200001) must show default penguin crest');
  assert.equal(fxAndPenguinCheck.baseUsesV303, true, 'Penguin stage must use sub-pixel calibrated v=303 base textures (face/hair/hand_r/hand_l)');

  await context.close();
  console.log(`PASS triple-trophy-home-penguin-browser: adaptive heights (3:${Math.round(state3.cardH)}px > 2:${Math.round(h2)}px > 1:${Math.round(h1)}px > 0:${Math.round(state0.cardH)}px), home penguin toggle & jump, 6 viewports x 3 themes & clean recents verified!`);
} finally {
  await browser.close();
  await server.close();
  bridgeServer.close();
}
