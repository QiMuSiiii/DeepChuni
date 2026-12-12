import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';
import playerApp from '../worker/index.js';
import { adminConsole } from '../deploy/cloudflare/admin-console.mjs';

const outDir = '.work/validation/v226_verify';
fs.mkdirSync(outDir, { recursive: true });

// 1. Test Plan B cloud-ticket -> single-use cloud-redeem -> direct-cloud226 push + reborn_count + Admin direct badge + duplicate-source 950k reason
const srv = await previewServer({
  app: {
    async fetch(req, env, ctx) {
      const adminRes = await adminConsole(req, env, ctx);
      if (adminRes) return adminRes;
      return playerApp.fetch(req, env, ctx);
    }
  },
  overrides: { ADMIN_TOKEN: 'test-admin-token-v226' }
});

try {
  // Register User A & push via Plan B cloud-ticket flow
  const regA = await fetch(srv.url + '/api/auth/register', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: srv.url },
    body: JSON.stringify({ username: 'v226usera', password: 'DirectCloudTest226!', displayName: 'V226 Direct Player' })
  });
  assert.ok(regA.status === 200 || regA.status === 201, 'register A status ' + regA.status);
  const cookieA = (regA.headers.get('set-cookie') || '').match(/chuni_session=([^;]+)/)?.[1];
  assert.ok(cookieA);

  const tktRes = await fetch(srv.url + '/api/direct-sync/cloud-ticket', {
    method: 'POST',
    headers: { cookie: 'chuni_session=' + cookieA, origin: srv.url, 'content-type': 'application/json' },
    body: '{}'
  });
  const tkt = await tktRes.json();
  assert.equal(tktRes.status, 200);
  assert.ok(tkt.ticket && tkt.wechatUrl.includes('http://tgk-wcaime.wahlap.com/dc?k=' + tkt.ticket));
  assert.equal(tkt.proxyHost, 'proxy.deepchuni.xyz');
  assert.equal(tkt.proxyPort, 8080);

  const redeem1 = await fetch(srv.url + '/api/direct-sync/cloud-redeem', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ticket: tkt.ticket })
  });
  const rd1 = await redeem1.json();
  assert.equal(redeem1.status, 200, JSON.stringify(rd1));
  assert.ok(rd1.pushToken?.startsWith('dc_cloud_'));

  // Ticket must be single-use
  const redeem2 = await fetch(srv.url + '/api/direct-sync/cloud-redeem', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ticket: tkt.ticket })
  });
  assert.equal(redeem2.status, 401, 'ticket must be consumed after first redeem');

  // Push direct-cloud226 payload with reborn_count, 15.68 rating, ULT & Platina & Gold & Rainbow trophies
  const sampleTrophies = [
    { name: 'おいでよ！高須らいむランド', color: 'ultima' },
    { name: 'CHUNITHM PLATINA TEST', color: 'platina' },
    { name: 'CHUNITHM GOLD TEST', color: 'gold' },
    { name: 'CHUNITHM RAINBOW TEST', color: 'rainbow' },
    { name: 'CHUNITHM SILVER TEST', color: 'silver' },
    { name: 'CHUNITHM NORMAL TEST', color: 'normal' },
    { name: 'B.B.K.K.B.K.K. ALL JUSTICE', color: 'gold' },
    { name: 'CLASS V TEST', color: 'platina' }
  ];
  const pushA = await fetch(srv.url + '/api/direct-sync/push', {
    method: 'POST',
    headers: { authorization: 'Bearer ' + rd1.pushToken, 'content-type': 'application/json' },
    body: JSON.stringify({
      mode: 'direct-cloud226',
      region: 'cn',
      player: {
        name: 'AOI☆V226',
        rating: 15.68,
        level: 60,
        reborn_count: 3,
        friend_code: '9988776655443',
        rating_possession: 'gold',
        trophy: { name: 'おいでよ！高須らいむランド', color: 'ultima' }
      },
      scores: [
        { id: 3, title: 'B.B.K.K.B.K.K.', score: 1008500, level_index: 3, full_combo: 'alljustice' },
        { id: 232, title: 'Elemental Creation', score: 1007500, level_index: 3, full_combo: 'fullcombo' }
      ],
      characters: [
        { id: 1001, name: 'Alpha', level: 88, equipped: true },
        { id: 1002, name: 'Beta', level: 135 }
      ],
      trophies: sampleTrophies,
      pages: [
        { kind: 'home', status: 200, rows: 1, read: 1, errors: 0 },
        { kind: 'basic', status: 200, rows: 0, read: 0, errors: 0 },
        { kind: 'advanced', status: 200, rows: 0, read: 0, errors: 0 },
        { kind: 'expert', status: 200, rows: 0, read: 0, errors: 0 },
        { kind: 'master', status: 200, rows: 2, read: 2, errors: 0 },
        { kind: 'ultima', status: 200, rows: 0, read: 0, errors: 0 },
        { kind: 'worldsEnd', status: 200, rows: 0, read: 0, errors: 0 },
        { kind: 'characters', status: 200, rows: 2, read: 2, errors: 0 },
        { kind: 'trophies', status: 200, rows: sampleTrophies.length, read: sampleTrophies.length, errors: 0 }
      ]
    })
  });
  const pushedA = await pushA.json();
  assert.equal(pushA.status, 200, JSON.stringify(pushedA));
  const srcA = await (await fetch(srv.url + '/api/sources/' + pushedA.sourceId, {
    headers: { cookie: 'chuni_session=' + cookieA }
  })).json();
  assert.equal(srcA.player?.reborn_count, 3, 'reborn_count must persist: ' + JSON.stringify(srcA.player));
  assert.equal(srcA.player?.trophy?.color, 'ultima', 'ultima trophy color must persist');

  // Register User B with the EXACT SAME friend_code to trigger duplicate-source sample dedup
  const regB = await fetch(srv.url + '/api/auth/register', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: srv.url },
    body: JSON.stringify({ username: 'v226userb', password: 'DirectCloudTest226!', displayName: 'V226 Dup Player' })
  });
  const cookieB = (regB.headers.get('set-cookie') || '').match(/chuni_session=([^;]+)/)?.[1];
  const tktB = await (await fetch(srv.url + '/api/direct-sync/cloud-ticket', {
    method: 'POST',
    headers: { cookie: 'chuni_session=' + cookieB, origin: srv.url, 'content-type': 'application/json' },
    body: '{}'
  })).json();
  const rdB = await (await fetch(srv.url + '/api/direct-sync/cloud-redeem', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ticket: tktB.ticket })
  })).json();
  // Push User B with same friend_code 9988776655443 — now one of A/B owns the sample and the other is deduplicated!
  const pushB = await fetch(srv.url + '/api/direct-sync/push', {
    method: 'POST',
    headers: { authorization: 'Bearer ' + rdB.pushToken, 'content-type': 'application/json' },
    body: JSON.stringify({
      mode: 'direct-cloud226',
      region: 'cn',
      player: { name: 'AOI☆V226', rating: 15.68, level: 60, reborn_count: 3, friend_code: '9988776655443' },
      scores: [{ id: 3, title: 'B.B.K.K.B.K.K.', score: 1008500, level_index: 3, full_combo: 'alljustice' }],
      characters: [{ id: 1001, name: 'Alpha', level: 88, equipped: true }],
      trophies: [{ name: 'CHUNITHM GOLD TEST', color: 'gold' }]
    })
  });
  assert.equal(pushB.status, 200);

  // Check Admin API: direct providerCount + direct_users + non-sample duplicate reason (NOT "无 ≥950,000")!
  const adminHeaders = { authorization: 'Bearer test-admin-token-v226' };
  const ov = await (await fetch(srv.url + '/api/admin/console/overview', { headers: adminHeaders })).json();
  assert.equal(ov.stats.direct_users, 2, 'overview direct_users must be 2: ' + JSON.stringify(ov.stats));

  const usrDirect = await (await fetch(srv.url + '/api/admin/users?provider=direct', { headers: adminHeaders })).json();
  assert.equal(usrDirect.total, 2, 'provider=direct filter must return both users');
  assert.equal(usrDirect.users[0].activeProvider, 'direct');

  const samplesRes = await (await fetch(srv.url + '/api/admin/samples', { headers: adminHeaders })).json();
  const dupRow = (samplesRes.unjoinable || []).find(r => r.username === 'v226usera' || r.username === 'v226userb');
  assert.ok(dupRow, 'deduplicated user must appear in unjoinable list: ' + JSON.stringify(samplesRes.unjoinable));
  assert.ok(/数据源已计入|数据源冲突/.test(dupRow.reason), 'reason must explain duplicate/conflict, got: ' + dupRow.reason);
  assert.ok(!dupRow.reason.includes('950,000'), 'must NOT falsely say 无 >=950,000: ' + dupRow.reason);
  console.log('PASS Backend API (cloud-ticket/redeem/push, admin direct badge, dup reason):', dupRow.reason);

  // 2. Playwright Visual & Interactive Verification (Desktop 1440x900 + Mobile 390x844)
  const browser = await chromium.launch({ headless: true });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addCookies([{ name: 'chuni_session', value: cookieA, url: srv.url }]);
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push(String(e)));

    await page.goto(srv.url, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.compact-profile .net-title-plate.title-color-ultima', { timeout: 12000 });

    // Check ULT trophy font (must NOT have font-synthesis: none!)
    const ultStyle = await page.evaluate(() => {
      const el = document.querySelector('.compact-profile .net-title-plate.title-color-ultima .net-title-track108') || document.querySelector('.compact-profile .net-title-plate.title-color-ultima');
      const cs = getComputedStyle(el);
      return { fontWeight: cs.fontWeight, fontSynthesisWeight: cs.fontSynthesisWeight || cs.fontSynthesis, color: cs.color };
    });
    assert.ok(Number(ultStyle.fontWeight) >= 700, 'ULT trophy must be bold: ' + JSON.stringify(ultStyle));
    assert.notEqual(ultStyle.fontSynthesisWeight, 'none', 'ULT trophy must allow weight synthesis on Android/Windows: ' + JSON.stringify(ultStyle));

    // Check Rating 15.25-15.99 (.rating-platinum) color — inject a 15.68 preview check on #playerRating
    const platRatingStyle = await page.evaluate(() => {
      const el = document.querySelector('.compact-profile .profile-rating .rating-tone');
      const lbl = document.querySelector('.compact-profile .profile-rating .rating-label');
      if (!el) return null;
      el.className = 'rating-tone rating-platinum';
      el.textContent = '15.68';
      if (lbl) { lbl.className = 'rating-label rating-label-platinum'; lbl.textContent = '【白金】'; }
      const cs = getComputedStyle(el);
      return { bg: cs.backgroundImage, clip: cs.webkitBackgroundClip || cs.backgroundClip, fill: cs.webkitTextFillColor };
    });
    assert.ok(platRatingStyle && platRatingStyle.bg.includes('linear-gradient'), '15.68 rating-platinum must have visible gradient: ' + JSON.stringify(platRatingStyle));
    assert.ok(!platRatingStyle.bg.includes('rgb(15, 23, 42)'), '15.68 rating-platinum must NOT be dark charcoal #0f172a: ' + JSON.stringify(platRatingStyle));
    assert.equal(platRatingStyle.fill, 'rgba(0, 0, 0, 0)', 'rating-platinum must have transparent text-fill so gradient shows');

    await page.screenshot({ path: path.join(outDir, '01_home_ult_font_and_1568_rating_1440.png') });

    // Open Profile Editor -> test categorized + searchable trophy picker & Platina vs Gold distinction!
    await page.click('#editProfile');
    // Since v238 the picker sits in a collapsed drawer.
    await page.click('#toggleTrophyPicker238');
    await page.waitForSelector('#trophyColorBar226', { timeout: 8000 });
    await page.waitForSelector('#trophyList226 .tp226-row', { timeout: 8000 });

    const colorChips = await page.locator('#trophyColorBar226 .tp226-chip').count();
    const catChips = await page.locator('#trophyCatBar226 .tp226-chip').count();
    assert.ok(colorChips >= 4, 'expected color filter chips, got ' + colorChips);
    assert.ok(catChips >= 2, 'expected category filter chips, got ' + catChips);

    // Filter by Platina and pick a Platina trophy to inspect preview plate vs Gold plate
    await page.click('#trophyColorBar226 [data-tp-color="platina"]');
    const platCount = await page.locator('#trophyList226 .tp226-row').count();
    assert.ok(platCount >= 1, 'platina filter must match platina trophies');
    await page.locator('#trophyList226 .tp226-row').first().click();
    const platPlateBg = await page.evaluate(() => getComputedStyle(document.querySelector('#trophyPreview108 .net-title-plate')).backgroundImage);
    await page.screenshot({ path: path.join(outDir, '02_profile_editor_picker_platina_1440.png') });

    // Switch to Gold trophy and verify background clearly differs from Platina (official CHUNITHM ivory-champagne Platina vs deep amber Gold)
    await page.click('#trophyColorBar226 [data-tp-color="gold"]');
    await page.locator('#trophyList226 .tp226-row').first().click();
    const goldPlateBg = await page.evaluate(() => getComputedStyle(document.querySelector('#trophyPreview108 .net-title-plate')).backgroundImage);
    await page.screenshot({ path: path.join(outDir, '02b_profile_editor_picker_gold_1440.png') });
    assert.notEqual(platPlateBg, goldPlateBg, 'Platina and Gold trophy plates must be visually distinct');
    assert.ok(platPlateBg.includes('255, 255, 226') || platPlateBg.includes('255, 234, 160'), 'Platina must match official CHUNITHM luminous ivory-champagne palette: ' + platPlateBg);
    assert.ok(goldPlateBg.includes('220, 148, 20') || goldPlateBg.includes('201, 123, 8'), 'Gold must match official CHUNITHM deep amber-gold palette: ' + goldPlateBg);

    // Test search input + IME-safe Enter
    await page.click('#trophyColorBar226 [data-tp-color="all"]');
    await page.fill('#trophyFind109', 'B.B.K.K');
    await page.waitForTimeout(180);
    assert.equal(await page.locator('#trophyList226 .tp226-row').count(), 1, 'search should narrow to 1 matching trophy');
    await page.click('#profileEditor .close');

    // Open Bind Dialog -> verify Plan B mobile card & Plan A fold at 390x844
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => { const d = document.getElementById('bindDialog'); if (d && !d.open) d.showModal(); });
    await page.waitForSelector('#directGenCloudBtn226', { timeout: 5000 });
    await page.click('#directGenCloudBtn226');
    await page.waitForFunction(() => (document.querySelector('#directCloudUrlInput226')?.value || '').includes('tgk-wcaime.wahlap.com/dc?k='));
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    assert.equal(overflow, false, 'mobile 390x844 must have zero horizontal overflow');
    await page.screenshot({ path: path.join(outDir, '03_bind_dialog_planB_mobile_390.png') });

    // Check Admin Console UI -> direct badge rendered as 直连 (not 未绑定)
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(srv.url + '/admin?token=test-admin-token-v226', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-view="users"]', { timeout: 12000 });
    await page.click('[data-view="users"]');
    await page.waitForSelector('.admin-prov-badge107.prov-direct', { timeout: 8000 });
    const directBadgeText = await page.locator('.admin-prov-badge107.prov-direct').first().textContent();
    assert.equal(directBadgeText.trim(), '直连');
    await page.screenshot({ path: path.join(outDir, '04_admin_direct_badge_1440.png') });

    assert.equal(errs.length, 0, 'zero pageerrors expected: ' + errs.join('; '));
    console.log('PASS v226 Playwright Visual & Functional Verification (4 screenshots saved)');
  } finally {
    await browser.close();
  }
} finally {
  await srv.close();
}
