import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';

const shotDir = process.env.PLATE_SHOTS ? path.resolve(process.env.PLATE_SHOTS) : '';
if (shotDir) mkdirSync(shotDir, { recursive: true });

const server = await previewServer();
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const headers = { Origin: server.url };
const errors = [];

try {
  // 1. Guest demo checks across all 5 colored boards + themes + motion controls
  const guestCtx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  const page = await guestCtx.newPage();
  page.on('pageerror', e => errors.push('guest: ' + e.message));

  const ready = id => page.waitForFunction(
    id => typeof current !== 'undefined' && current?.demoScope && (!id || current.demoId === id) && queryCatalog && !queryBusy,
    id
  );
  const pick = async id => {
    await page.locator('#guestDemoPreset').selectOption(id);
    await ready(id);
  };

  await page.goto(server.url);
  await ready('sample-rainbow');

  // Verify all 5 official plates render distinct backgrounds and active motion in Arcade mode
  const plateDemos = [
    ['sample-silver', 'silver', '银底'],
    ['sample-gold', 'gold', '金底'],
    ['sample-platina', 'platina', '白金底'],
    ['sample-rainbow', 'rainbow', '虹底'],
    ['sample-kiwami', 'kiwami', '虹极底']
  ];
  const arcadeBgs = {};
  for (const [demoId, boardId, badge] of plateDemos) {
    await pick(demoId);
    const info = await page.evaluate(expectedBoard => {
      const card = document.querySelector('.player-home.compact-profile');
      const cs = getComputedStyle(card);
      const before = getComputedStyle(card, '::before');
      const after = getComputedStyle(card, '::after');
      const rim = card.querySelector('.board-orbital-rim144');
      const rimBefore = rim ? getComputedStyle(rim, '::before') : null;
      const topBadge = card.querySelector('.profile-top > span:last-child')?.textContent?.trim();
      const title = card.querySelector('.compact-name h2')?.textContent?.trim();
      return {
        hasClass: card.classList.contains('possession-' + expectedBoard),
        bgImage: cs.backgroundImage,
        borderColor: cs.borderTopColor,
        beforeAnim: before.animationName,
        afterAnim: after.animationName,
        rimAnim: rimBefore?.animationName || 'none',
        topBadge,
        title,
        rating: current.player.rating,
        opPct: current.demoOP?.pct
      };
    }, boardId);
    assert.equal(info.hasClass, true, `${demoId} should have .possession-${boardId}`);
    assert.equal(info.topBadge, badge, `${demoId} badge`);
    assert.ok(info.bgImage && info.bgImage !== 'none', `${demoId} background gradient`);
    assert.notEqual(info.beforeAnim, 'none', `${demoId} primary diagonal sheen active`);
    assert.notEqual(info.afterAnim, 'none', `${demoId} secondary prism/sparkle active`);
    assert.notEqual(info.rimAnim, 'none', `${demoId} orbital rim active`);
    arcadeBgs[boardId] = info.bgImage;
    if (boardId === 'kiwami') {
      assert.equal(info.title, '演示数据 · 虹极底');
      assert.ok(info.rating >= 17.3, `kiwami demo rating ${info.rating}`);
      assert.ok(info.opPct >= 99.6, `kiwami demo OP% ${info.opPct}`);
      assert.ok(info.bgImage.includes('radial-gradient'), 'kiwami includes starlight/bokeh radial texture');
    }
    if (shotDir) {
      await page.locator('.player-home.compact-profile').screenshot({ path: path.join(shotDir, `arcade-${boardId}.png`) });
    }
  }
  assert.equal(new Set(Object.values(arcadeBgs)).size, 5, 'all 5 colored boards have distinct backgrounds');
  assert.notEqual(arcadeBgs.kiwami, arcadeBgs.rainbow, 'kiwami is visually distinct from pastel rainbow');

  // Verify motion stop for body.lowmotion and [data-low-motion="1"] on kiwami (and silver)
  const checkMotionStopped = async label => {
    const state = await page.evaluate(() => {
      const card = document.querySelector('.player-home.compact-profile');
      const before = getComputedStyle(card, '::before');
      const after = getComputedStyle(card, '::after');
      const rim = card.querySelector('.board-orbital-rim144');
      const rimCs = rim ? getComputedStyle(rim) : null;
      const rimBefore = rim ? getComputedStyle(rim, '::before') : null;
      return {
        beforeAnim: before.animationName,
        afterAnim: after.animationName,
        afterDisplay: after.display,
        rimDisplay: rimCs?.display || 'none',
        rimBeforeAnim: rimBefore?.animationName || 'none',
        bgImage: getComputedStyle(card).backgroundImage
      };
    });
    assert.equal(state.beforeAnim, 'none', `${label}: ::before animation must stop`);
    assert.equal(state.afterAnim, 'none', `${label}: ::after animation must stop`);
    assert.equal(state.rimDisplay, 'none', `${label}: orbital rim hidden`);
    assert.equal(state.rimBeforeAnim, 'none', `${label}: orbital rim ::before animation must stop`);
    assert.ok(state.bgImage.includes('linear-gradient'), `${label}: static official plate fill preserved`);
  };

  // A. body.lowmotion via #motionBtn
  await page.locator('#motionBtn').click();
  await page.waitForFunction(() => document.body.classList.contains('lowmotion'));
  await checkMotionStopped('body.lowmotion kiwami');
  if (shotDir) {
    await page.locator('.player-home.compact-profile').screenshot({ path: path.join(shotDir, 'lowmotion-kiwami.png') });
  }
  await page.locator('#motionBtn').click();
  await page.waitForFunction(() => !document.body.classList.contains('lowmotion'));

  // B. [data-low-motion="1"] on documentElement and body
  await page.evaluate(() => document.documentElement.setAttribute('data-low-motion', '1'));
  await checkMotionStopped('html[data-low-motion="1"] kiwami');
  await page.evaluate(() => {
    document.documentElement.removeAttribute('data-low-motion');
    document.body.setAttribute('data-low-motion', '1');
  });
  await checkMotionStopped('body[data-low-motion="1"] kiwami');
  await page.evaluate(() => document.body.removeAttribute('data-low-motion'));

  // C. prefers-reduced-motion: reduce
  const reducedCtx = await browser.newContext({ viewport: { width: 1280, height: 860 }, reducedMotion: 'reduce' });
  const reducedPage = await reducedCtx.newPage();
  reducedPage.on('pageerror', e => errors.push('reduced: ' + e.message));
  await reducedPage.goto(server.url);
  await reducedPage.waitForFunction(() => typeof current !== 'undefined' && current?.demoScope && !queryBusy);
  await reducedPage.locator('#guestDemoPreset').selectOption('sample-kiwami');
  await reducedPage.waitForFunction(() => current?.demoId === 'sample-kiwami' && !queryBusy);
  const reducedState = await reducedPage.evaluate(() => {
    const card = document.querySelector('.player-home.compact-profile');
    const rim = card.querySelector('.board-orbital-rim144');
    return {
      beforeAnim: getComputedStyle(card, '::before').animationName,
      afterAnim: getComputedStyle(card, '::after').animationName,
      rimDisplay: rim ? getComputedStyle(rim).display : 'none',
      rimBeforeAnim: rim ? getComputedStyle(rim, '::before').animationName : 'none'
    };
  });
  assert.equal(reducedState.beforeAnim, 'none', 'prefers-reduced-motion ::before');
  assert.equal(reducedState.afterAnim, 'none', 'prefers-reduced-motion ::after');
  assert.equal(reducedState.rimDisplay, 'none', 'prefers-reduced-motion rim hidden');
  assert.equal(reducedState.rimBeforeAnim, 'none', 'prefers-reduced-motion rim ::before');
  await reducedCtx.close();

  // Verify Clean Light & Clean Dark consistency for all 5 plates + dark theme (paradiselost)
  for (const [modeLabel, applyMode] of [
    ['clean-light', async () => {
      if (typeof ensureCss198 === 'function') await ensureCss198('clean', 'cleanUiCss198');
      window.DeepChuniCleanUI174?.setStyle('clean');
      window.DeepChuniCleanUI174?.setScheme('light');
    }],
    ['clean-dark', async () => {
      if (typeof ensureCss198 === 'function') await ensureCss198('clean', 'cleanUiCss198');
      window.DeepChuniCleanUI174?.setStyle('clean');
      window.DeepChuniCleanUI174?.setScheme('dark');
    }],
    ['paradiselost', async () => {
      window.DeepChuniCleanUI174?.setStyle('classic');
      document.body.setAttribute('data-art-theme', 'paradiselost');
    }]
  ]) {
    await page.evaluate(applyMode);
    for (const [demoId, boardId] of plateDemos) {
      await pick(demoId);
      const check = await page.evaluate(() => {
        const card = document.querySelector('.player-home.compact-profile');
        const h2 = card.querySelector('.compact-name h2');
        return {
          bg: getComputedStyle(card).backgroundImage,
          h2Color: getComputedStyle(h2).color
        };
      });
      assert.ok(check.bg.includes('linear-gradient'), `${modeLabel} ${boardId} keeps official gradient`);
      assert.notEqual(check.h2Color, 'rgb(255, 255, 255)', `${modeLabel} ${boardId} keeps dark ink on bright plate`);
      if (shotDir && (modeLabel === 'clean-light' || modeLabel === 'clean-dark')) {
        await page.locator('.player-home.compact-profile').screenshot({ path: path.join(shotDir, `${modeLabel}-${boardId}.png`) });
      }
    }
  }
  // Restore xvx arcade theme
  await page.evaluate(() => document.body.setAttribute('data-art-theme', 'xvx'));

  // Verify Profile Editor on an unlocked=none account (sample-15892): kiwami is selectable, silver..rainbow stay disabled
  await pick('sample-15892');
  await page.locator('#editProfile').click();
  await page.locator('#profileEditor[open]').waitFor();
  const chipState = await page.evaluate(() => {
    const chips = [...document.querySelectorAll('[data-board-chip238]')];
    return chips.map(b => ({ id: b.dataset.boardChip238, text: b.textContent.trim(), disabled: b.disabled }));
  });
  assert.deepEqual(
    chipState.map(c => [c.id, c.disabled]),
    [['none', false], ['silver', true], ['gold', true], ['platina', true], ['rainbow', true], ['kiwami', false]],
    'kiwami is manually selectable even when unlocked=none, while silver..rainbow stay gated'
  );
  await page.locator('[data-board-chip238="kiwami"]').click();
  assert.match(await page.locator('#boardPreview').getAttribute('class'), /possession-kiwami/);
  assert.equal(await page.locator('#boardPreview b').innerText(), '虹极');
  if (shotDir) {
    await page.locator('#profileEditor .pe238-card').nth(1).screenshot({ path: path.join(shotDir, 'editor-board-picker.png') });
  }
  await page.locator('#saveProfile').click();
  await page.waitForFunction(() => !document.querySelector('#profileEditor')?.open);
  await page.waitForSelector('.player-home.possession-kiwami');

  // Verify Plate Progress renders the 4 official progression tiers without errors
  await page.locator('[data-tab="versions"]').click();
  await page.locator('[data-ver-subtab="plates"]').click();
  await page.locator('#versionPlateHost .plate-tier-card').first().waitFor();
  assert.equal(await page.locator('#versionPlateHost .plate-tier-card').count(), 4);
  assert.match(await page.locator('#versionPlateHost .plate-board-banner').getAttribute('class'), /possession-(silver|gold|platina|rainbow)/);
  await guestCtx.close();

  // 2. Authenticated server persistence check: PATCH /api/sources/:id/preferences whitelists kiwami cleanly
  const authCtx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  const reg = await authCtx.request.post(server.url + '/api/auth/register', {
    headers,
    data: { username: 'kiwami_plate_tester', password: 'kiwami-plate-password-123' }
  });
  assert.equal(reg.status(), 201);
  const authUser = (await reg.json()).user;
  const sourceId = 'src-kiwami-test';
  const now = Date.now();
  const player = { name: 'KIWAMI TEST', friend_code: '1008877665544', rating: 16.5, rating_possession: 'silver' };
  const payload = { player, scores: [{ id: 2652, level_index: 3, score: 1008000, full_combo: 'alljustice' }], partial: true, meta: { provider: '水鱼', readAt: new Date(now).toISOString() } };
  const summary = { player, cnOp: 100, cnOpMax: 118000, cnOpPct: 0.08, cnRating: 16.5, earnedBoard: 'silver' };
  await server.DB.prepare(
    "INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,summary_meta,synced_at) VALUES(?,?,'fish','fish-public',?,'{}',?,?,?,?)"
  ).bind(sourceId, authUser.id, player.friend_code, JSON.stringify(payload), JSON.stringify({ board: 'silver', avatar: 'avatar-blue-whale-reference' }), JSON.stringify(summary), now).run();
  await server.DB.prepare('UPDATE users SET active_source_id=? WHERE id=?').bind(sourceId, authUser.id).run();

  // Save kiwami on a silver-unlocked account -> succeeds & sets boardManual: true
  const patchKiwami = await authCtx.request.patch(server.url + '/api/sources/' + sourceId + '/preferences', {
    headers,
    data: { board: 'kiwami' }
  });
  assert.equal(patchKiwami.status(), 200);
  const kiwamiRes = await patchKiwami.json();
  assert.equal(kiwamiRes.preferences.board, 'kiwami');
  assert.equal(kiwamiRes.preferences.boardManual, true);

  // Subsequent partial PATCH without board preserves kiwami
  const patchName = await authCtx.request.patch(server.url + '/api/sources/' + sourceId + '/preferences', {
    headers,
    data: { displayName: 'Kiwami Keeper' }
  });
  assert.equal(patchName.status(), 200);
  assert.equal((await patchName.json()).preferences.board, 'kiwami', 'partial save keeps kiwami');

  // Attempting unearned rainbow is still clamped down to silver
  const patchRainbow = await authCtx.request.patch(server.url + '/api/sources/' + sourceId + '/preferences', {
    headers,
    data: { board: 'rainbow' }
  });
  assert.equal(patchRainbow.status(), 200);
  assert.equal((await patchRainbow.json()).preferences.board, 'silver', 'unearned rainbow still clamped');

  // Invalid board rejected with 400
  const patchBad = await authCtx.request.patch(server.url + '/api/sources/' + sourceId + '/preferences', {
    headers,
    data: { board: 'not-a-board' }
  });
  assert.equal(patchBad.status(), 400);

  // Save kiwami via UI on authenticated account and verify persistence across reload
  const authPage = await authCtx.newPage();
  authPage.on('pageerror', e => errors.push('auth: ' + e.message));
  await authPage.goto(server.url);
  await authPage.waitForFunction(() => typeof current !== 'undefined' && current?.sourceId === 'src-kiwami-test' && !queryBusy);
  await authPage.locator('#editProfile').click();
  await authPage.locator('#profileEditor[open]').waitFor();
  await authPage.locator('[data-board-chip238="kiwami"]').click();
  await authPage.locator('#saveProfile').click();
  await authPage.waitForFunction(() => !document.querySelector('#profileEditor')?.open);
  await authPage.waitForSelector('.player-home.possession-kiwami');
  await authPage.reload();
  await authPage.waitForFunction(() => typeof current !== 'undefined' && current?.sourceId === 'src-kiwami-test' && !queryBusy);
  await authPage.waitForSelector('.player-home.possession-kiwami');
  assert.equal(await authPage.evaluate(() => preferences().board), 'kiwami', 'kiwami persists across reload');

  // Verify Canvas board-art spec supports kiwami
  await authPage.evaluate(async () => {
    if (typeof ensureChunk198 === 'function') await ensureChunk198('export');
  });
  const canvasSpec = await authPage.evaluate(() => (typeof shareBoardSpec108 === 'function' ? shareBoardSpec108('kiwami') : null));
  assert.equal(canvasSpec?.id, 'kiwami');
  assert.equal(canvasSpec?.label, '虹极底');
  assert.equal(canvasSpec?.en, 'KIWAMI');

  await authCtx.close();
  assert.deepEqual(errors, [], 'Zero pageerrors');
} finally {
  await browser.close();
  await server.close();
}
console.log('PASS official-plate-colors-browser: all 5 official plates, kiwami selection/persistence/demo, motion & low-motion parity, Arcade & Clean Light/Dark verified.');
