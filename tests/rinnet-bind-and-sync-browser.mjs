import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';
import playerApp from '../worker/index.js';

const BRIDGE_SECRET = 'test-rinnet-bridge-secret-0123456789abcdef';
const TEST_CARD = '10000000000000000001';
let bridgeCallCount = 0;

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
  if (sig !== expected) {
    res.writeHead(401, { 'Content-Type': 'application/json' }).end(JSON.stringify({ ok: false, error: '签名校验失败' }));
    return;
  }
  if (body.accessCode !== TEST_CARD) {
    res.writeHead(404, { 'Content-Type': 'application/json' }).end(JSON.stringify({ ok: false, error: 'RinNET 未找到该卡号' }));
    return;
  }
  bridgeCallCount++;
  const boostedScore = bridgeCallCount >= 2 ? 1009800 : 1008500;
  const payload = {
    ok: true,
    userId: '6385455',
    userData: {
      userName: bridgeCallCount >= 2 ? 'RIN TESTER V2' : 'RIN TESTER',
      level: 30,
      reincarnationNum: 4,
      playCount: 3166 + bridgeCallCount,
      playerRating: bridgeCallCount >= 2 ? 1745 : 1741,
      highestRating: 1754,
      overPowerPoint: 10540119,
      overPowerRate: 6832,
      characterId: 9740,
      charaIllustId: 9741,
      trophyId: 1,
      classEmblemBase: 4,
      classEmblemMedal: 3,
      avatarWear: 3103401,
      avatarHead: 3203401,
      avatarFace: 3303401,
      avatarSkin: 1400001,
      avatarItem: 2500039,
      avatarFront: 1600001,
      avatarBack: 6703701,
      lastRomVersion: '2.50.00',
      lastDataVersion: '2.50.14',
      lastPlayDate: '2026-12-12 15:00:00',
    },
    scores: [
      {
        musicId: 2059,
        level: 3,
        scoreMax: boostedScore,
        playCount: 5,
        isFullCombo: true,
        isAllJustice: bridgeCallCount >= 2,
        isSuccess: 1,
        fullChain: 2,
        theoryCount: 0,
        scoreRank: bridgeCallCount >= 2 ? 13 : 12,
        isLock: false,
      },
      {
        musicId: 2059,
        level: 2,
        scoreMax: 1010000,
        playCount: 2,
        isFullCombo: true,
        isAllJustice: true,
        isSuccess: 4,
        fullChain: 1,
        theoryCount: 1,
        scoreRank: 13,
        isLock: false,
      },
    ],
    characters: [
      { id: 9740, level: 55, playCount: 120, assignIllust: 9741, exMaxLv: 50 },
      { id: 10, level: 25, playCount: 40, assignIllust: 10, exMaxLv: 25 },
      { id: 20, level: 12, playCount: 15, assignIllust: 20, exMaxLv: 15 },
    ],
    trophyIds: [1, 2, 3],
    recents: [
      { musicId: 2059, level: 3, score: boostedScore },
      { musicId: 2059, level: 3, score: 1007600 },
    ],
  };
  res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(payload));
});

await new Promise((resolve) => bridgeServer.listen(0, '127.0.0.1', resolve));
const bridgePort = bridgeServer.address().port;
const bridgeUrl = `http://127.0.0.1:${bridgePort}/internal/rinnet/read`;

const server = await previewServer({
  app: playerApp,
  overrides: {
    RINNET_BRIDGE_URL: bridgeUrl,
    RINNET_BRIDGE_SECRET: BRIDGE_SECRET,
  },
});

const browser = await chromium.launch({ channel: 'chrome', headless: true }).catch(() => chromium.launch({ channel: 'msedge', headless: true })).catch(() => chromium.launch({ headless: true }));

try {
  // 1. Register user via API
  const regRes = await fetch(`${server.url}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', origin: server.url },
    body: JSON.stringify({ username: 'rinnetuser', password: 'TestPassword123!', displayName: 'RinUser' }),
  });
  assert.ok(regRes.status === 200 || regRes.status === 201, `register must succeed, got ${regRes.status}`);
  const sessTok = (regRes.headers.get('set-cookie') || '').match(/chuni_session=([^;]+)/)?.[1];
  assert.ok(sessTok, 'session cookie must be issued');
  const cookie = `chuni_session=${sessTok}`;

  // 2. Playwright UI verification: mode buttons, no dropdown, no oauth/developer, RinNET bind + one-click resync
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const u = new URL(server.url);
  await context.addCookies([{ name: 'chuni_session', value: sessTok, domain: u.hostname, path: '/' }]);
  const page = await context.newPage();
  await page.goto(server.url, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('body:not(.app-loading)', { timeout: 15000 });

  // Open bind dialog via visible #emptyBind or #globalSync button (just like a logged-in user)
  await page.click('#emptyBind');
  await page.waitForSelector('#bindDialog[open]');
  await page.locator('#bindDialog [data-bind-method="key"]').evaluate((d) => { d.open = true; });

  // Verify dropdown & removed modes are gone, and direct buttons exist in exact order
  const uiCheck = await page.evaluate(() => {
    const select = document.querySelector('select#authMode');
    const hiddenInput = document.querySelector('input[type="hidden"]#authMode');
    const btns = [...document.querySelectorAll('#bindModeBtns [data-bind-mode]')].map((b) => ({
      mode: b.dataset.bindMode,
      title: b.querySelector('b')?.textContent?.trim(),
      active: b.classList.contains('is-active'),
    }));
    const friendFields = document.querySelector('#friendFields');
    return { hasSelect: !!select, hasHidden: !!hiddenInput, btns, hasFriendFields: !!friendFields };
  });
  assert.equal(uiCheck.hasSelect, false, 'select#authMode dropdown must be replaced by buttons');
  assert.equal(uiCheck.hasHidden, true, 'hidden #authMode input must exist');
  assert.equal(uiCheck.hasFriendFields, false, '#friendFields must be removed');
  assert.deepEqual(
    uiCheck.btns.map((b) => b.mode),
    ['personal', 'private', 'fish'],
    'Buttons must be in order: 落雪个人API (1st), 私服卡号直连 (2nd), 水鱼Token (3rd)'
  );
  assert.deepEqual(
    uiCheck.btns.map((b) => b.title),
    ['落雪个人 API', '私服卡号直连', '水鱼 Token'],
    'Button titles must match requested order'
  );
  assert.equal(uiCheck.btns[0].active, true, 'personal must be selected by default');
  const tip = page.locator('#bindAuthTip');
  const personalTip = '绑定落雪：登录落雪查分器（maimai.lxns.net）→ 进入「个人资料 / 开发者设置」复制个人 API 密钥并粘贴至下方，即可同步全部中二成绩与角色信息。';
  const fishTip = '绑定水鱼：登录水鱼查分器（diving-fish.com）→ 在「编辑个人资料」页生成 Import-Token 并粘贴至下方，即可拉取 Best 成绩；也推荐直接使用上方的「一键绑定水鱼成绩」。';
  assert.equal(await tip.textContent(), personalTip);
  assert.equal(await tip.isVisible(), true);
  const privHiddenInit = await page.evaluate(() => Boolean(document.querySelector('#privateServerRow')?.hidden));
  assert.equal(privHiddenInit, true, '#privateServerRow must stay hidden until 私服卡号直连 is selected');

  // Verify 6 required viewports have zero horizontal overflow inside #bindDialog
  const viewports = [
    [320, 568],
    [375, 812],
    [812, 375],
    [768, 1024],
    [1024, 768],
    [1440, 900],
  ];
  for (const [w, h] of viewports) {
    await page.setViewportSize({ width: w, height: h });
    const metrics = await page.evaluate(() => {
      const dlg = document.querySelector('#bindDialog');
      const box = document.querySelector('#bindModeBtns');
      const btns = [...document.querySelectorAll('#bindModeBtns .bind-mode-btn')];
      return {
        dlgOverflow: dlg.scrollWidth - dlg.clientWidth,
        boxOverflow: box.scrollWidth - box.clientWidth,
        allVisible: btns.every((b) => b.getBoundingClientRect().width > 40 && b.getBoundingClientRect().height >= 36),
      };
    });
    assert.ok(metrics.dlgOverflow <= 2, `Viewport ${w}x${h} bindDialog horizontal overflow: ${metrics.dlgOverflow}`);
    assert.ok(metrics.boxOverflow <= 2, `Viewport ${w}x${h} bindModeBtns horizontal overflow: ${metrics.boxOverflow}`);
    assert.equal(metrics.allVisible, true, `Viewport ${w}x${h} all 3 buttons must be clearly visible`);
  }
  await page.setViewportSize({ width: 1440, height: 900 });

  // Click 私服卡号直连 button (2nd button) directly — RinNET is default private server
  await page.click('#bindModeBtns [data-bind-mode="private"]');
  const rinModeState = await page.evaluate(() => ({
    mode: document.querySelector('#authMode').value,
    privRowHidden: Boolean(document.querySelector('#privateServerRow')?.hidden),
    pills: [...document.querySelectorAll('#privateServerRow [data-private-server]')].map((p) => ({
      srv: p.dataset.privateServer,
      active: p.classList.contains('is-active'),
    })),
    inputType: document.querySelector('#tokenInput').type,
    inputMode: document.querySelector('#tokenInput').inputMode,
    btnText: document.querySelector('#connectBtn').textContent.trim(),
    labelText: document.querySelector('#tokenInputLabel').textContent.trim(),
  }));
  assert.equal(rinModeState.mode, 'rinnet');
  assert.equal(await tip.textContent(), '');
  assert.equal(await tip.evaluate((el) => el.hidden), true);
  assert.equal(await tip.isVisible(), false);
  assert.equal(rinModeState.privRowHidden, false, '#privateServerRow must be visible when 私服卡号直连 is selected');
  assert.deepEqual(rinModeState.pills, [
    { srv: 'rinnet', active: true },
    { srv: 'shironet', active: false },
    { srv: 'munet', active: false },
  ]);
  assert.equal(rinModeState.inputType, 'text', 'RinNET card input must be visible text, not password dots');
  assert.equal(rinModeState.inputMode, 'numeric');
  assert.equal(rinModeState.btnText, '绑定并同步');
  assert.ok(rinModeState.labelText.includes('RinNET'));

  // Switching away from a private card must restore the selected provider's instructions.
  for (const [mode, expected] of [['fish', fishTip], ['personal', personalTip]]) {
    await page.click(`#bindModeBtns [data-bind-mode="${mode}"]`);
    assert.equal(await tip.textContent(), expected);
    assert.equal(await tip.isVisible(), true);
    await page.click('#bindModeBtns [data-bind-mode="private"]');
    assert.equal(await tip.textContent(), '');
    assert.equal(await tip.evaluate((el) => el.hidden), true);
  }

  // Enter 20-digit card (with dashes to test normalization) and submit!
  await page.fill('#tokenInput', '1000-0000-0000-0000-0001');
  await page.click('#connectBtn');
  await page.waitForFunction(() => !document.querySelector('#bindDialog')?.open, { timeout: 15000 });
  await page.waitForFunction(() => document.querySelector('#playerName')?.textContent?.includes('RIN TESTER'), { timeout: 15000 });
  assert.equal(bridgeCallCount, 1, 'initial bind must call RinNET bridge once');

  // Verify saved source & community sample inclusion & characters & trophies & CN leaderboard isolation
  const sessRes = await fetch(`${server.url}/api/session`, { headers: { Cookie: cookie } });
  const sess = await sessRes.json();
  const rinSrc = (sess.sources || []).find((s) => s.provider === 'rinnet');
  assert.ok(rinSrc, 'RinNET source must be saved in user account');
  assert.equal(rinSrc.syncable, true, 'RinNET source must be syncable');
  assert.equal(rinSrc.sampleEligible, true, 'RinNET source must be enrolled in community statistics');
  assert.equal(rinSrc.sourceTag, 'other', 'RinNET source must be tagged other');

  // Verify RinNET sample is written into samples & sample_charts under live community version
  const rinSampleRow = await server.DB.prepare('SELECT sample_key, source_id, version, rating FROM samples WHERE source_id=?').bind(rinSrc.id).first();
  assert.ok(rinSampleRow, 'RinNET source must automatically enroll into samples table');
  const rinChartCnt = (await server.DB.prepare('SELECT COUNT(*) AS n FROM sample_charts WHERE sample_key=?').bind(rinSampleRow.sample_key).first())?.n || 0;
  assert.ok(rinChartCnt >= 2, `RinNET sample_charts must include >= 2 charts, got ${rinChartCnt}`);

  // Also import a JSON source under the same user and verify BOTH RinNET and JSON samples coexist!
  const jsonImpRes = await fetch(`${server.url}/api/import/file`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie, origin: server.url },
    body: JSON.stringify({
      format: 'json',
      region: 'jp',
      name: 'JSON Companion',
      player: { name: 'JSON Companion', rating: 17.0 },
      scores: [{ id: 2059, level_index: 3, score: 1009100, full_combo: 'alljustice' }],
    }),
  });
  assert.equal(jsonImpRes.status, 200, 'JSON import must succeed');
  const jsonSrcId = (await jsonImpRes.json()).sourceId;
  const bothSamples = (await server.DB.prepare('SELECT source_id FROM samples WHERE source_id IN (?,?)').bind(rinSrc.id, jsonSrcId).all()).results;
  assert.equal(bothSamples.length, 2, 'Both RinNET and JSON sources must simultaneously stay enrolled in community statistics');

  // Switch active source back to RinNET and verify profile-card desktop/mobile button parity & zero overlap
  await page.evaluate(async (sid) => { await loadCloud(sid); }, rinSrc.id);
  await page.waitForFunction(() => document.querySelector('#playerName')?.textContent?.includes('RIN TESTER'), { timeout: 15000 });
  for (const [w, h] of [[1440, 900], [1280, 800], [1024, 768], [768, 1024], [375, 812], [320, 568]]) {
    await page.setViewportSize({ width: w, height: h });
    const g = await page.evaluate(() => {
      const next = document.querySelector('.player-home .profile-op-next')?.getBoundingClientRect();
      const acts = document.querySelector('.player-home .profile-actions')?.getBoundingClientRect();
      const edit = document.querySelector('#editProfile')?.getBoundingClientRect();
      const sync = document.querySelector('#homeSync')?.getBoundingClientRect();
      return {
        next: next ? { x: next.x, y: next.y, w: next.width, h: next.height, r: next.right, b: next.bottom } : null,
        acts: acts ? { x: acts.x, y: acts.y, w: acts.width, h: acts.height, r: acts.right, b: acts.bottom } : null,
        edit: edit ? { x: edit.x, y: edit.y, w: edit.width, h: edit.height, r: edit.right, b: edit.bottom } : null,
        sync: sync ? { x: sync.x, y: sync.y, w: sync.width, h: sync.height, r: sync.right, b: sync.bottom } : null,
      };
    });
    assert.ok(g.edit && g.sync && g.next && g.acts, `profile card bottom elements must exist at ${w}x${h}`);
    assert.ok(Math.abs(g.edit.w - g.sync.w) <= 1.5, `Buttons must have identical width at ${w}x${h}: edit=${g.edit.w} sync=${g.sync.w}`);
    assert.ok(Math.abs(g.edit.h - g.sync.h) <= 1.5, `Buttons must have identical height at ${w}x${h}: edit=${g.edit.h} sync=${g.sync.h}`);
    const separatedX = g.next.r <= g.acts.x + 1;
    const separatedY = g.next.b <= g.acts.y + 1;
    assert.ok(separatedX || separatedY, `profile-op-next must NEVER overlap profile-actions at ${w}x${h}: next=${JSON.stringify(g.next)} acts=${JSON.stringify(g.acts)}`);
  }
  await page.setViewportSize({ width: 1440, height: 900 });

  // Verify characters endpoint preserves all 3 characters with real levels (not stripped)
  const charsRes = await fetch(`${server.url}/api/sources/${rinSrc.id}/characters`, { headers: { Cookie: cookie } });
  const charsData = await charsRes.json();
  assert.equal(charsData.status, 'ready');
  assert.equal(charsData.characters.length, 3, 'all 3 RinNET characters must be returned with real levels');
  assert.equal(charsData.characters[0].level, 55);

  // Verify trophies persisted in source_trophies109
  const trophiesRes = await fetch(`${server.url}/api/sources/${rinSrc.id}/trophies`, { headers: { Cookie: cookie } });
  const trophiesData = await trophiesRes.json();
  assert.ok(Array.isArray(trophiesData.trophies) && trophiesData.trophies.length >= 1, 'RinNET trophies must be persisted');

  // Verify RinNET is strictly excluded from CN leaderboard
  const lbRes = await fetch(`${server.url}/api/leaderboard?type=rating`);
  const lbData = await lbRes.json();
  const lbIds = (lbData.items || lbData.entries || []).map((x) => x.sourceId);
  assert.ok(!lbIds.includes(rinSrc.id), 'RinNET source must never appear in CN leaderboard');

  // 3. Test ONE-CLICK SYNC (#globalSync) without re-entering card number!
  await page.click('#globalSync');
  await page.waitForFunction(() => document.querySelector('#playerName')?.textContent?.includes('RIN TESTER V2'), { timeout: 15000 });
  assert.equal(bridgeCallCount, 2, 'one-click #globalSync must call RinNET bridge directly using saved card number');
  const bindDialogReopened = await page.evaluate(() => Boolean(document.querySelector('#bindDialog')?.open));
  assert.equal(bindDialogReopened, false, 'one-click sync must NOT reopen bindDialog or ask for card again');

  // 4. Test setting RinNET as quick-sync priority source works
  const qsRes = await fetch(`${server.url}/api/account/quick-sync`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie, origin: server.url },
    body: JSON.stringify({ sourceId: rinSrc.id }),
  });
  assert.equal(qsRes.status, 200, 'RinNET source must be selectable as quick-sync priority');

  await context.close();
  console.log('PASS rinnet-bind-and-sync-browser: direct mode buttons, 6 viewports, RinNET bind, saved card one-click sync, full characters/trophies & CN isolation verified');
} finally {
  await browser.close();
  await server.close();
  bridgeServer.close();
}
