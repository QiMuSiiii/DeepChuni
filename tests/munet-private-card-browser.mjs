import assert from 'node:assert/strict';
import http from 'node:http';
import net from 'node:net';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';
import playerApp from '../worker/index.js';
import { adminConsole } from '../deploy/cloudflare/admin-console.mjs';

const AIME_KEY = Buffer.from('Copyright(C)SEGA');
function aesEncryptEcb(plain) {
  const c = crypto.createCipheriv('aes-128-ecb', AIME_KEY, null);
  c.setAutoPadding(false);
  return Buffer.concat([c.update(plain), c.final()]);
}
function aesDecryptEcb(cipher) {
  const d = crypto.createDecipheriv('aes-128-ecb', AIME_KEY, null);
  d.setAutoPadding(false);
  return Buffer.concat([d.update(cipher), d.final()]);
}

// Synthetic test keychip (16 chars with dash -> must strip dash & truncate to 11 chars 'A4260000001')
const TEST_MUNET_KEYCHIP = 'A426-00000019999';
const EXPECTED_KC11 = 'A4260000001';
const CARD_MUNET = '11450000000000000001';
const CARD_MISSING = '11450000000000000099';

const hits = { powerOn: 0, aime: 0, aimeHosts: [], musicNextIndexes: [] };
let munetSyncCount = 0;

// Build 320 synthetic song entries across 3 pages (150 + 150 + 20) to verify MuNET 150-song pagination!
const ALL_MOCK_MUSIC = [];
for (let i = 0; i < 320; i++) {
  const musicId = i === 0 ? 2059 : i === 1 ? 3096 : i === 2 ? 2652 : 100 + i;
  const scoreMax = i === 0 ? 1009850 : i === 1 ? 1008600 : i === 2 ? 1009400 : 1001000 + (i % 5000);
  ALL_MOCK_MUSIC.push({
    userMusicDetailList: [
      {
        musicId,
        level: 3,
        scoreMax,
        playCount: 3,
        isFullCombo: true,
        isAllJustice: i < 2,
        isSuccess: 2,
        fullChain: 0
      }
    ]
  });
}

// 1. Mock MuNET All.Net PowerOn server + separate Game Servlet server (simulating port 85 session token URI)
let mockPowerOnPort = 0;
let mockGamePort = 0;

const mockPowerOnHttp = http.createServer(async (req, res) => {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const rawBody = Buffer.concat(chunks);
  if (req.url === '/sys/servlet/PowerOn') {
    hits.powerOn++;
    assert.equal(String(req.headers['pragma'] || '').toUpperCase(), 'DFI', 'MuNET PowerOn must send Pragma: DFI');
    const qs = zlib.inflateSync(Buffer.from(rawBody.toString('utf8').trim(), 'base64')).toString('utf8');
    const params = new URLSearchParams(qs);
    // Strict real MuNET check: >11 char serial returns stat=0!
    if (params.get('serial') !== EXPECTED_KC11 || params.get('game_id') !== 'SDHD') {
      const failB64 = zlib.deflateSync(Buffer.from('stat=0\n', 'utf8')).toString('base64');
      res.writeHead(200, { 'Content-Type': 'text/plain', 'Pragma': 'DFI' });
      res.end(failB64);
      return;
    }
    // Real MuNET returns empty host= and game server URI with 32-char token + /2.55/
    const respPlain = `stat=1&uri=http://game.munet.local:${mockGamePort}/0123456789abcdef0123456789abcdef/2.55/&host=&place_id=0123&setting=1&res_ver=3&token=0\n`;
    const respB64 = zlib.deflateSync(Buffer.from(respPlain, 'utf8')).toString('base64');
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Pragma': 'DFI' });
    res.end(respB64);
    return;
  }
  res.writeHead(404);
  res.end();
});

const mockGameHttp = http.createServer(async (req, res) => {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const rawBody = Buffer.concat(chunks);
  const m = req.url?.match(/^\/[0-9a-f]{32}\/2\.55\/ChuniServlet\/([A-Za-z0-9_]+)$/);
  if (!m) {
    res.writeHead(404);
    res.end();
    return;
  }
  const [, endpoint] = m;
  assert.equal(String(req.headers['content-encoding'] || '').toLowerCase(), 'deflate');
  const body = JSON.parse(zlib.inflateSync(rawBody).toString('utf8'));
  const uid = String(body.userId || '');
  assert.equal(req.headers['user-agent'], `${endpoint}#${uid}`);

  const sendZlib = (obj) => {
    const z = zlib.deflateSync(Buffer.from(JSON.stringify(obj), 'utf8'));
    res.writeHead(200, { 'Content-Type': 'application/json', 'Content-Encoding': 'deflate' });
    res.end(z);
  };

  if (endpoint === 'GetUserDataApi') {
    munetSyncCount++;
    sendZlib({
      userId: uid,
      userData: {
        userName: munetSyncCount >= 2 ? 'MuNetPlayerV2' : 'MuNetPlayer',
        level: 43,
        reincarnationNum: 4,
        playCount: 3262 + munetSyncCount,
        playerRating: 1719,
        overPowerPoint: 10345580,
        overPowerRate: 7239,
        trophyId: 5640,
        characterId: 20000,
        avatarWear: 3103401,
        lastRomVersion: '2.55.00',
        lastDataVersion: '2.55.01',
        lastPlayDate: '2026-12-20 18:57:15'
      }
    });
    return;
  }
  if (endpoint === 'GetUserMusicApi') {
    const start = Number(body.nextIndex || 0);
    hits.musicNextIndexes.push(String(body.nextIndex ?? '0'));
    // Enforce MuNET strict 150-song pagination cap!
    const slice = ALL_MOCK_MUSIC.slice(start, start + 150);
    const next = start + 150 < ALL_MOCK_MUSIC.length ? String(start + 150) : '-1';
    sendZlib({ userId: uid, length: slice.length, nextIndex: next, userMusicList: slice });
    return;
  }
  if (endpoint === 'GetUserCharacterApi') {
    sendZlib({ userId: uid, nextIndex: '-1', userCharacterList: [{ characterId: 20000, level: 50, playCount: 88, assignIllust: 20000 }] });
    return;
  }
  if (endpoint === 'GetUserItemApi') {
    sendZlib({ userId: uid, nextIndex: '-1', itemKind: 3, userItemList: [{ itemKind: 3, itemId: 5640, stock: 1, isValid: true }] });
    return;
  }
  if (endpoint === 'GetUserRecentRatingApi') {
    sendZlib({ userId: uid, length: 1, userRecentRatingList: [{ musicId: 3096, difficultId: 3, romVersionCode: '2055000', score: '1008600' }] });
    return;
  }
  sendZlib({});
});

// 2. Mock MuNET AimeDB TCP server (verifies 11-char keychip packet & dedicated aime.mumur.net host routing)
let mockAimePort = 0;
const mockAimeTcp = net.createServer((socket) => {
  socket.on('data', (data) => {
    hits.aime++;
    const dec = aesDecryptEcb(data.subarray(0, 48));
    assert.equal(dec.readUInt16LE(0), 0xa13e);
    const kcAscii = dec.subarray(20, 31).toString('ascii');
    assert.equal(kcAscii, EXPECTED_KC11, 'MuNET AimeDB packet must carry 11-char keychip');
    const bcdHex = dec.subarray(32, 42).toString('hex');
    const resp = Buffer.alloc(48, 0);
    resp.writeUInt16LE(0xa13e, 0);
    resp.writeUInt16LE(0x3087, 2);
    resp.writeUInt16LE(0x0010, 4);
    resp.writeUInt16LE(48, 6);
    if (bcdHex === CARD_MUNET) {
      resp.writeUInt16LE(1, 8);
      resp.writeUInt32LE(1407408790, 32);
    } else {
      resp.writeUInt16LE(1, 8);
      resp.writeUInt32LE(0xffffffff, 32);
    }
    socket.write(aesEncryptEcb(resp));
  });
});

await new Promise((r) => mockPowerOnHttp.listen(0, '127.0.0.1', r));
await new Promise((r) => mockGameHttp.listen(0, '127.0.0.1', r));
await new Promise((r) => mockAimeTcp.listen(0, '127.0.0.1', r));
mockPowerOnPort = mockPowerOnHttp.address().port;
mockGamePort = mockGameHttp.address().port;
mockAimePort = mockAimeTcp.address().port;

const prevTcpHook = globalThis.__dcTcpConnect;
globalThis.__dcTcpConnect = ({ hostname, port }) => {
  let targetHost = '127.0.0.1';
  let targetPort = Number(port);
  if (Number(port) === 22345) {
    hits.aimeHosts.push(hostname);
    targetPort = mockAimePort;
  } else if (hostname === 'play.munet.local') {
    targetPort = mockPowerOnPort;
  } else if (hostname === 'game.munet.local') {
    targetPort = mockGamePort;
  } else {
    targetHost = hostname;
  }
  const sock = net.createConnection({ host: targetHost, port: targetPort });
  let closed = false;
  const readable = new ReadableStream({
    start(controller) {
      sock.on('data', (chunk) => controller.enqueue(new Uint8Array(chunk)));
      sock.on('end', () => { try { controller.close(); } catch {} });
      sock.on('error', (err) => { try { controller.error(err); } catch {} });
    },
    cancel() { sock.destroy(); }
  });
  const writable = new WritableStream({
    write(chunk) {
      return new Promise((resolve, reject) => {
        sock.write(Buffer.from(chunk), (err) => (err ? reject(err) : resolve()));
      });
    },
    close() { sock.end(); }
  });
  return {
    readable,
    writable,
    close() { if (!closed) { closed = true; sock.destroy(); } }
  };
};

const ADMIN_TOKEN = 'test-admin-token-munet-0123456789abcdef';
const server = await previewServer({
  app: playerApp,
  overrides: {
    ADMIN_TOKEN,
    MUNET_HOST: `http://play.munet.local:${mockPowerOnPort}`,
    MUNET_AIME_HOST: 'aime.mumur.net',
    MUNET_KEYCHIP: TEST_MUNET_KEYCHIP
  }
});

const browser = await chromium.launch({ channel: 'chrome', headless: true })
  .catch(() => chromium.launch({ channel: 'msedge', headless: true }))
  .catch(() => chromium.launch({ headless: true }));

try {
  // 1. Register test user
  const regRes = await fetch(`${server.url}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', origin: server.url },
    body: JSON.stringify({ username: 'munetuser', password: 'TestPassword123!', displayName: 'MuNetUser' })
  });
  assert.ok(regRes.status === 200 || regRes.status === 201);
  const sessTok = (regRes.headers.get('set-cookie') || '').match(/chuni_session=([^;]+)/)?.[1];
  assert.ok(sessTok);
  const cookie = `chuni_session=${sessTok}`;

  // 2. Unregistered MuNET card fast-fails 404 via dedicated aime.mumur.net AimeDB host
  const missRes = await fetch(`${server.url}/api/sources`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie, origin: server.url },
    body: JSON.stringify({ mode: 'munet', token: CARD_MISSING })
  });
  assert.equal(missRes.status, 404, 'Unregistered MuNET card must fast-fail 404');
  assert.deepEqual(hits.aimeHosts, ['aime.mumur.net'], 'MuNET AimeDB must connect strictly to aime.mumur.net, not game URI host');

  // 3. Browser UI verification: Image 1 (#privateServerRow single-row zero-wrap across 320px-1440px) + MuNET bind flow
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const u = new URL(server.url);
  await context.addCookies([{ name: 'chuni_session', value: sessTok, domain: u.hostname, path: '/' }]);
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));

  await page.goto(server.url, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('body:not(.app-loading)', { timeout: 15000 });
  await page.click('#emptyBind');
  await page.waitForSelector('#bindDialog[open]');
  await page.locator('#bindDialog [data-bind-method="key"]').evaluate((d) => { d.open = true; });
  await page.click('#bindModeBtns [data-bind-mode="private"]');
  await page.click('#privateServerRow [data-private-server="munet"]');

  const muUi = await page.evaluate(() => ({
    mode: document.querySelector('#authMode')?.value,
    label: document.querySelector('#tokenInputLabel')?.textContent?.trim(),
    placeholder: document.querySelector('#tokenInput')?.getAttribute('placeholder') || '',
    tip: document.querySelector('#bindAuthTip').textContent,
    tipHidden: document.querySelector('#bindAuthTip').hidden,
    pillCount: document.querySelectorAll('#privateServerRow .private-server-pill').length,
    pillActive: document.querySelector('#privateServerRow [data-private-server="munet"]')?.classList.contains('is-active')
  }));
  assert.equal(muUi.mode, 'munet');
  assert.equal(muUi.pillCount, 3, 'Must render 3 private server pills: RinNET / ShiroNet / MuNET');
  assert.equal(muUi.pillActive, true);
  assert.ok(muUi.label.includes('MuNET'));
  assert.ok(muUi.placeholder.includes('MuNET'));
  assert.equal(muUi.tip, '');
  assert.equal(muUi.tipHidden, true);

  // Image 1 strict mobile & multi-viewport zero-wrap check (320px, 360px, 375px, 390px, 768px, 1440px x themes & Clean UI)
  for (const skin of ['xvx', 'mate', 'paradiselost', 'clean-light', 'clean-dark']) {
    await page.evaluate(async (s) => {
      if (s.startsWith('clean-')) {
        if (typeof window.ensureCss198 === 'function') await window.ensureCss198('clean', 'cleanUiCss198');
        document.documentElement.dataset.uiStyle = 'clean';
        document.body.dataset.uiStyle = 'clean';
        const sch = s === 'clean-dark' ? 'dark' : 'light';
        document.documentElement.dataset.cleanScheme = sch;
        document.body.dataset.cleanScheme = sch;
      } else {
        delete document.documentElement.dataset.uiStyle;
        delete document.body.dataset.uiStyle;
        delete document.documentElement.dataset.cleanScheme;
        delete document.body.dataset.cleanScheme;
        document.body.setAttribute('data-art-theme', s);
      }
    }, skin);
    for (const [vw, vh] of [[320, 568], [360, 800], [375, 812], [390, 844], [768, 1024], [1440, 900]]) {
      await page.setViewportSize({ width: vw, height: vh });
      const rowCheck = await page.evaluate(() => {
        const dlg = document.querySelector('#bindDialog');
        const row = document.querySelector('#privateServerRow');
        const lbl = document.querySelector('#privateServerRow .private-server-label');
        const pills = [...document.querySelectorAll('#privateServerRow .private-server-pill')];
        const rr = row.getBoundingClientRect();
        const lr = lbl.getBoundingClientRect();
        const prs = pills.map((p) => p.getBoundingClientRect());
        return {
          dlgOvf: dlg.scrollWidth - dlg.clientWidth,
          rowOvf: row.scrollWidth - row.clientWidth,
          rowH: Math.round(rr.height),
          lblH: Math.round(lr.height),
          lblWs: getComputedStyle(lbl).whiteSpace,
          lblMidY: Math.round(lr.top + lr.height / 2),
          pillMidYs: prs.map((r) => Math.round(r.top + r.height / 2)),
          pillTruncated: pills.some((p) => p.scrollWidth > p.clientWidth + 1)
        };
      });
      assert.ok(rowCheck.dlgOvf <= 1 && rowCheck.rowOvf <= 1, `Zero overflow on #privateServerRow at ${vw}x${vh} (${skin}): ${JSON.stringify(rowCheck)}`);
      assert.equal(rowCheck.lblWs, 'nowrap', `目标私服 must enforce white-space:nowrap (${skin})`);
      assert.ok(rowCheck.lblH <= 22 && rowCheck.rowH <= 42, `目标私服 row must NEVER wrap onto 2 lines at ${vw}x${vh} (${skin}): ${JSON.stringify(rowCheck)}`);
      assert.ok(rowCheck.pillMidYs.every((y) => Math.abs(y - rowCheck.lblMidY) <= 3), `目标私服 and all 3 pills must sit on one horizontal row at ${vw}x${vh} (${skin}): ${JSON.stringify(rowCheck)}`);
      assert.equal(rowCheck.pillTruncated, false, `RinNET/ShiroNet/MuNET pills must not truncate at ${vw}x${vh} (${skin})`);
    }
  }

  await page.evaluate(() => {
    delete document.documentElement.dataset.uiStyle;
    delete document.body.dataset.uiStyle;
    delete document.documentElement.dataset.cleanScheme;
    delete document.body.dataset.cleanScheme;
    document.body.setAttribute('data-art-theme', 'xvx');
  });
  await page.setViewportSize({ width: 1440, height: 900 });

  // 4. Submit MuNET card number (with dashes) and verify 3-page pagination (320 charts), sample enrollment, and zero keychip leak
  hits.musicNextIndexes.length = 0;
  await page.fill('#tokenInput', '1145-0000-0000-0000-0001');
  await page.click('#connectBtn');
  await page.waitForFunction(() => !document.querySelector('#bindDialog')?.open, { timeout: 15000 });
  await page.waitForFunction(() => document.querySelector('#playerName')?.textContent?.includes('MuNetPlayer'), { timeout: 15000 });

  assert.deepEqual(hits.musicNextIndexes, ['0', '150', '300'], 'MuNET must paginate GetUserMusicApi across all 150-song pages until -1');

  const sess = await (await fetch(`${server.url}/api/session`, { headers: { Cookie: cookie } })).json();
  const muSrc = (sess.sources || []).find((s) => s.provider === 'munet');
  assert.ok(muSrc, 'MuNET source must be saved in session');
  assert.equal(muSrc.friend_code, 'mu-1407408790');
  assert.equal(muSrc.sampleEligible, true);
  assert.equal(muSrc.sourceTag, 'other');

  const srcFullText = await (await fetch(`${server.url}/api/sources/${muSrc.id}`, { headers: { Cookie: cookie } })).text();
  assert.equal(srcFullText.includes(TEST_MUNET_KEYCHIP), false, 'Keychip must never appear in API response');
  assert.equal(srcFullText.includes(EXPECTED_KC11), false, 'Truncated keychip must never appear in API response');
  const srcFull = JSON.parse(srcFullText);
  assert.equal(srcFull.scores.length, 320, 'All 320 paginated charts (including MATE PLUS #3096) must be saved');
  assert.equal(srcFull.scores.find((s) => s.id === 3096)?.score, 1008600);

  // Verify community sample enrolled
  const sampleRow = await server.DB.prepare('SELECT sample_key, source_id FROM samples WHERE source_id=?').bind(muSrc.id).first();
  assert.ok(sampleRow, 'MuNET source must automatically enroll into community samples');

  // 5. Verify Single-Song Leaderboard INCLUSION + sourceOrigin='munet' + UI badge '.lb-prov-pill107.prov-munet'
  const [songLb, opLb] = await Promise.all([
    fetch(`${server.url}/api/leaderboard?type=song&songId=2059&difficulty=3`, { headers: { Cookie: cookie } }).then((r) => r.json()),
    fetch(`${server.url}/api/leaderboard?type=op`, { headers: { Cookie: cookie } }).then((r) => r.json())
  ]);
  const mySongRow = (songLb.rows || []).find((r) => r.name === 'MuNetPlayer');
  assert.ok(mySongRow && mySongRow.score === 1009850, 'MuNET player must enter Single-Song Leaderboard');
  assert.equal(mySongRow.sourceOrigin, 'munet', 'Single-Song Leaderboard row must carry sourceOrigin="munet"');
  assert.equal((opLb.rows || []).some((r) => r.name === 'MuNetPlayer'), false, 'MuNET must not enter CN overall OP board');

  await page.click('[data-tab="leaderboard"]');
  await page.waitForSelector('#leaderboardPage:not([hidden])');
  await page.locator('.lb-tabs107 [data-lb-type="song"]').click();
  await page.waitForSelector('.lb-prov-pill107.prov-munet', { timeout: 10000 });
  const lbBadgeText = await page.locator('.lb-prov-pill107.prov-munet').first().textContent();
  assert.equal(lbBadgeText?.trim(), 'MuNET', 'Leaderboard UI must display MuNET source badge');

  // 6. Source plan UI verification:
  // - Homepage (#homeSourceBar226) lists 综合 beside 手动成绩 chips; legacy account-merge and 仅落雪/水鱼 switches are gone
  // - 管理数据源 opens #siteAccountDialog where 综合设置 opens #sourcePlanDialog with 最优/补全 mode toggle
  // - Source bar and dialog stay overflow-free at all tested viewports
  for (const [vw, vh] of [[320, 568], [375, 812], [1440, 900]]) {
    await page.setViewportSize({ width: vw, height: vh });
    const bar2Check = await page.evaluate(() => {
      goto('profile');
      cloudSources = [
        { id: 's-cn', provider: 'lxns', label: '落雪', isPrimary: true, recordCount: 200, player: { name: 'AOI☆R7KU' } },
        { id: 's-mu', provider: 'munet', label: 'MuNET', isPrimary: false, recordCount: 320, player: { name: 'AOI☆R7KU' } }
      ];
      libraryRegion = 'cn';
      render();
      const homeBar = document.getElementById('homeSourceBar226');
      const list = homeBar?.querySelector('.hsb-list226');
      const listRect = list?.getBoundingClientRect();
      const combinedChip = homeBar?.querySelector('.hsb-chip226[data-home-switch226="combined"]');
      const manualChip = homeBar?.querySelector('.hsb-chip226[data-home-switch226="manual"]');
      const rCombined = combinedChip?.getBoundingClientRect();
      const rManual = manualChip?.getBoundingClientRect();
      const mgrRect = document.getElementById('homeQuickManageBtn226')?.getBoundingClientRect();
      const legacyIds = ['mergeControlWrap105', 'mergeStrategy105', 'accountMergeStrategy351', 'pureCnToggle105', 'allScoresModeBtn164', 'scoreScopeWrap164'];
      const legacyPresent = legacyIds.filter((id) => document.getElementById(id));
      const homeLegacyMergeOpts = homeBar?.querySelectorAll('[data-merge-opt351]').length || 0;
      // Open 管理数据源 (#siteAccountDialog) and open 综合设置 from it
      document.getElementById('homeQuickManageBtn226')?.click();
      const manageDialog = document.getElementById('siteAccountDialog');
      const acctLegacyMergeOpts = document.querySelectorAll('#siteAccountBody [data-merge-opt351]').length;
      const planEntry = [...document.querySelectorAll('#siteAccountBody button')].find((b) => b.textContent.trim() === '综合设置');
      if (planEntry) planEntry.click();
      const planDialog = document.getElementById('sourcePlanDialog');
      const modeBtns = [...(planDialog?.querySelectorAll('[data-plan-mode]') || [])];
      const modeTexts = modeBtns.map((b) => b.textContent.trim());
      const activeBefore = modeBtns.map((b) => b.classList.contains('is-active'));
      const pressedBefore = modeBtns.map((b) => b.getAttribute('aria-pressed'));
      const hintBefore = planDialog?.querySelector('[data-plan-hint]')?.textContent || '';
      const fillBtn = modeBtns.find((b) => b.dataset.planMode === 'primary_fill');
      if (fillBtn) fillBtn.click();
      const activeAfter = modeBtns.map((b) => b.classList.contains('is-active'));
      const pressedAfter = modeBtns.map((b) => b.getAttribute('aria-pressed'));
      const hintAfter = planDialog?.querySelector('[data-plan-hint]')?.textContent || '';
      const planBody = planDialog?.querySelector('.insight-body');
      const planDialogOvf = Math.max(
        planDialog ? planDialog.scrollWidth - planDialog.clientWidth : 999,
        planBody ? planBody.scrollWidth - planBody.clientWidth : 999
      );
      const result = {
        combinedText: combinedChip?.querySelector('.hsb-chip-txt226')?.textContent?.trim() || '',
        manualText: manualChip?.querySelector('.hsb-chip-txt226')?.textContent?.trim() || '',
        chipsSameRow: Boolean(rCombined && rManual && Math.abs((rCombined.top + rCombined.height / 2) - (rManual.top + rManual.height / 2)) <= 2),
        chipsSameList: Boolean(combinedChip && manualChip && combinedChip.parentElement === manualChip.parentElement),
        barH: Math.round((homeBar?.getBoundingClientRect().height || 0) * 10) / 10,
        barSingleRow: Boolean(rCombined && mgrRect && Math.abs((rCombined.top + rCombined.height / 2) - (mgrRect.top + mgrRect.height / 2)) <= 3),
        listClearOfManage: Boolean(listRect && mgrRect && listRect.right <= mgrRect.left + 2),
        legacyPresent,
        homeLegacyMergeOpts,
        acctLegacyMergeOpts,
        manageOpen: Boolean(manageDialog?.open),
        planEntryFound: Boolean(planEntry),
        planOpen: Boolean(planDialog?.open),
        modeTexts,
        activeBefore,
        pressedBefore,
        activeAfter,
        pressedAfter,
        hintBefore,
        hintAfter,
        planDialogOvf,
        docOvf: document.documentElement.scrollWidth - window.innerWidth
      };
      planDialog?.close();
      manageDialog?.close();
      return result;
    });
    assert.equal(bar2Check.combinedText, '综合', `Homepage source bar must show 综合 chip at ${vw}x${vh}`);
    assert.equal(bar2Check.manualText, '手动成绩', `Homepage source bar must show 手动成绩 chip at ${vw}x${vh}`);
    assert.equal(bar2Check.chipsSameRow, true, `综合 and 手动成绩 chips must sit on one row at ${vw}x${vh}: ${JSON.stringify(bar2Check)}`);
    assert.equal(bar2Check.chipsSameList, true, `综合 and 手动成绩 chips must be listed together at ${vw}x${vh}`);
    assert.ok(bar2Check.barH <= 46 && bar2Check.barSingleRow, `Home source bar must stay one compact row at ${vw}x${vh}: ${JSON.stringify(bar2Check)}`);
    assert.equal(bar2Check.listClearOfManage, true, `Source chips must not collide with 管理数据源 at ${vw}x${vh}: ${JSON.stringify(bar2Check)}`);
    assert.deepEqual(bar2Check.legacyPresent, [], `Legacy account-merge / 仅落雪/水鱼 switches must not exist at ${vw}x${vh}: ${JSON.stringify(bar2Check.legacyPresent)}`);
    assert.equal(bar2Check.homeLegacyMergeOpts, 0, `Homepage must not contain legacy merge options at ${vw}x${vh}`);
    assert.equal(bar2Check.acctLegacyMergeOpts, 0, `管理数据源 must not contain legacy merge options at ${vw}x${vh}`);
    assert.equal(bar2Check.manageOpen, true, `管理数据源 dialog must open at ${vw}x${vh}`);
    assert.equal(bar2Check.planEntryFound, true, `管理数据源 must expose 综合设置 entry at ${vw}x${vh}`);
    assert.equal(bar2Check.planOpen, true, `综合设置 must open #sourcePlanDialog at ${vw}x${vh}`);
    assert.deepEqual(bar2Check.modeTexts, ['最优', '补全'], `综合设置 must expose 最优/补全 toggle: ${JSON.stringify(bar2Check.modeTexts)}`);
    assert.deepEqual(bar2Check.activeBefore, [true, false], `最优 must be active by default at ${vw}x${vh}: ${JSON.stringify(bar2Check)}`);
    assert.deepEqual(bar2Check.pressedBefore, ['true', 'false'], `最优 aria-pressed must be true by default at ${vw}x${vh}`);
    assert.deepEqual(bar2Check.activeAfter, [false, true], `Clicking 补全 must switch active mode at ${vw}x${vh}: ${JSON.stringify(bar2Check)}`);
    assert.deepEqual(bar2Check.pressedAfter, ['false', 'true'], `Clicking 补全 must update aria-pressed at ${vw}x${vh}`);
    assert.equal(bar2Check.hintBefore, '每张谱面分别取最高分和最高达成灯。', `最优 mode hint must describe best-per-chart at ${vw}x${vh}`);
    assert.equal(bar2Check.hintAfter, '从上往下，采用第一份已有成绩及其标记。', `补全 mode hint must describe first-available-fill at ${vw}x${vh}`);
    assert.ok(bar2Check.planDialogOvf <= 1, `综合设置 dialog must not overflow at ${vw}x${vh}: ${JSON.stringify(bar2Check)}`);
    assert.ok(bar2Check.docOvf <= 1, `Zero horizontal overflow at ${vw}x${vh}: ${bar2Check.docOvf}px`);
  }

  // 6b. Desktop LUMINOUS regression: CN Direct Sync (直连) must keep full OP/Rating (never zero out), legacy switches stay absent, & nav.tabs must clear sticky header
  for (const [vw, vh] of [[1280, 634], [1440, 900]]) {
    await page.setViewportSize({ width: vw, height: vh });
    const desktopCheck = await page.evaluate(async () => {
      localStorage.setItem('chuni-art-theme', 'luminous');
      if (typeof applyVisualTheme === 'function') applyVisualTheme();
      const prevCurrent = current;
      const prevSources = cloudSources;
      try {
        const cnSampleScores = (baseCatalog?.songs || catalog?.songs || [])
          .filter((s) => !s.deleted && Array.isArray(s.difficulties) && s.difficulties.some((d) => d.difficulty === 3 && Number.isFinite(d.level_value)))
          .slice(0, 12)
          .map((s) => ({ id: s.id, level_index: 3, score: 1009500, full_combo: 'alljustice' }));
        cloudSources = [
          { id: 's-lxns', provider: 'lxns', sourceTag: 'cn_arcade', player: { name: 'AOI☆R7KU', friend_code: '1234567890123' } },
          { id: 's-direct', provider: 'direct', sourceTag: 'cn_arcade', player: { name: 'AOI☆R7KU', friend_code: '1234567890123' } },
          { id: 's-mu', provider: 'munet', sourceTag: 'other', player: { name: 'AOI☆R7KU' } }
        ];
        libraryRegion = 'cn';
        constantVersion = defaultConstantVersion('cn');
        if (typeof ensureQueryCatalog === 'function') await ensureQueryCatalog();
        activate({
          ...prevCurrent,
          empty: false,
          demo: false,
          previewOnly: false,
          key: 'cloud-s-direct',
          sourceId: 's-direct',
          provider: 'direct',
          sourceTag: 'cn_arcade',
          meta: { ...(prevCurrent?.meta || {}), provider: 'DeepChuni 直连', readAt: new Date().toISOString() },
          player: { ...(prevCurrent?.player || {}), name: 'AOI☆R7KU', friend_code: '1234567890123', over_power: 116353.14 },
          preferences: { ...(prevCurrent?.preferences || {}), hideFriendCode: true },
          scores: cnSampleScores
        });
        goto('profile');
        const metricsPureDirect = profileScopedMetrics();
        const opText = document.querySelector('#profilePage .home-op strong')?.textContent?.trim() || '';
        const pageText = document.getElementById('profilePage')?.textContent || '';
        const sidebarCode = document.getElementById('playerCode')?.textContent?.trim() || '';
        const hdrRect = document.querySelector('body > header')?.getBoundingClientRect();
        const headRect = document.querySelector('.workspace-heading')?.getBoundingClientRect();
        const tabsRect = document.querySelector('nav.tabs')?.getBoundingClientRect();
        render();
        const homeBar = document.getElementById('homeSourceBar226');
        const legacyIds = ['mergeControlWrap105', 'mergeStrategy105', 'accountMergeStrategy351', 'pureCnToggle105', 'allScoresModeBtn164', 'scoreScopeWrap164'];
        return {
          opVal: metricsPureDirect?.op?.op || 0,
          ratingVal: metricsPureDirect?.rating?.value || 0,
          opText,
          hasUndecided: pageText.includes('【未定】'),
          sidebarCode,
          scrollY: window.scrollY,
          hdrBottom: Math.round(hdrRect?.bottom || 0),
          headingTop: Math.round(headRect?.top || 0),
          tabsTop: Math.round(tabsRect?.top || 0),
          homeCombinedText: homeBar?.querySelector('.hsb-chip226[data-home-switch226="combined"] .hsb-chip-txt226')?.textContent?.trim() || '',
          homeManualText: homeBar?.querySelector('.hsb-chip226[data-home-switch226="manual"] .hsb-chip-txt226')?.textContent?.trim() || '',
          legacyPresent: legacyIds.filter((id) => document.getElementById(id))
        };
      } finally {
        cloudSources = prevSources;
        activate(prevCurrent);
      }
    });
    assert.ok(desktopCheck.opVal > 0 && desktopCheck.opText !== '0.00', `CN Direct profile must compute non-zero OP at ${vw}x${vh}: ${JSON.stringify(desktopCheck)}`);
    assert.ok(desktopCheck.ratingVal > 0 && !desktopCheck.hasUndecided, `CN Direct profile must compute non-zero Rating without 【未定】 at ${vw}x${vh}: ${JSON.stringify(desktopCheck)}`);
    assert.equal(desktopCheck.sidebarCode, '好友码 ••••••', 'Sidebar #playerCode must respect hideFriendCode privacy mask');
    assert.equal(desktopCheck.scrollY, 0, `goto('profile') must not scroll nav.tabs under sticky header at ${vw}x${vh}`);
    assert.ok(desktopCheck.tabsTop >= desktopCheck.hdrBottom && desktopCheck.headingTop >= desktopCheck.hdrBottom, `nav.tabs (${desktopCheck.tabsTop}px) & .workspace-heading (${desktopCheck.headingTop}px) must clear sticky header (${desktopCheck.hdrBottom}px) at ${vw}x${vh}`);
    assert.equal(desktopCheck.homeCombinedText, '综合', `Homepage source bar must show 综合 chip at ${vw}x${vh}`);
    assert.equal(desktopCheck.homeManualText, '手动成绩', `Homepage source bar must show 手动成绩 chip at ${vw}x${vh}`);
    assert.deepEqual(desktopCheck.legacyPresent, [], `Legacy account-merge / 仅落雪/水鱼 switches must not exist at ${vw}x${vh}: ${JSON.stringify(desktopCheck.legacyPresent)}`);
  }

  // 7. Admin Console API & UI verification: munet_users, provider=munet filter, MuNET tab, and prov-munet badge
  const adminEnv = { DB: server.DB, ADMIN_TOKEN };
  const adminLoginRes = await adminConsole(new Request('http://local.test/api/admin/console/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'http://local.test' },
    body: JSON.stringify({ token: ADMIN_TOKEN })
  }), adminEnv);
  assert.equal(adminLoginRes.status, 200);
  const adminCookie = (adminLoginRes.headers.get('set-cookie') || '').split(';')[0];
  const adminHeaders = { Cookie: adminCookie };

  const ovData = await (await adminConsole(new Request('http://local.test/api/admin/console/overview?fresh=1', { headers: adminHeaders }), adminEnv)).json();
  assert.equal(ovData.providerCounts.munet, 1, 'Admin providerCounts must track munet users');
  assert.equal(ovData.providerCounts.private_card, 1, 'Admin providerCounts.private_card must include munet');
  assert.equal(ovData.stats.munet_users, 1, 'Admin overview stats must expose munet_users');

  const muUsersData = await (await adminConsole(new Request('http://local.test/api/admin/users?provider=munet&fresh=1', { headers: adminHeaders }), adminEnv)).json();
  assert.equal(muUsersData.total, 1, 'Admin filter provider=munet must return MuNET user');
  assert.equal(muUsersData.users[0].activeProvider, 'munet');

  const adminJsRes = await adminConsole(new Request('http://local.test/admin/assets/app.js'), adminEnv);
  const adminJsText = await adminJsRes.text();
  assert.ok(adminJsText.includes('私服卡号 · MuNET') && adminJsText.includes("['munet','MuNET'"), 'Admin frontend bundle must include MuNET badge and MuNET filter tab');

  assert.deepEqual(pageErrors, [], `Unexpected page errors: ${pageErrors.join('; ')}`);
  await context.close();
  console.log('PASS munet-private-card-browser: MuNET 11-char DFI PowerOn + aime.mumur.net AimeDB + 320-chart pagination, sample enrollment, Single-Song LB MuNET badge, Admin MuNET source, and Image 1 & 2 responsive UI verified!');
} finally {
  globalThis.__dcTcpConnect = prevTcpHook;
  await browser.close();
  await server.close();
  mockPowerOnHttp.close();
  mockGameHttp.close();
  mockAimeTcp.close();
}
