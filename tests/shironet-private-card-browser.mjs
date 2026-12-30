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

const SHIRO_KEYCHIP = 'A69E-01A00000001';
const RIN_KEYCHIP = 'A69E-01A88888888';
const CARD_ACTIVE = '50000000000000000001';
const CARD_LEGACY = '50000000000000000002';
const CARD_MISSING = '50000000000000000099';
const CARD_RIN = '10000000000000000042';

const hits = { powerOn: 0, aime: 0, shiroServlets: [], rinServlets: [] };
let shiroSyncCount = 0;
let improvedAt = 0;
let activityOffline = false;
const singlePlay = Math.floor(Date.now()/1000)-120;

// 1. Mock ShiroNet ARTEMiS HTTP server (PowerOn DFI + deflate ChuniServlet 255 & 240)
const mockShiroHttp = http.createServer(async (req, res) => {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const rawBody = Buffer.concat(chunks);

  if (req.url === '/sys/servlet/PowerOn') {
    hits.powerOn++;
    assert.equal(String(req.headers['pragma'] || '').toUpperCase(), 'DFI', 'ShiroNet PowerOn must send Pragma: DFI');
    const qs = zlib.inflateSync(Buffer.from(rawBody.toString('utf8').trim(), 'base64')).toString('utf8');
    assert.ok(qs.includes('game_id=SDHD') && qs.includes(`serial=${SHIRO_KEYCHIP}`), 'PowerOn payload must carry SDHD + ShiroNet keychip');
    const respPlain = `stat=1&uri=http://127.0.0.1:${mockShiroPort}/SDHD/255/&host=127.0.0.1&place_id=0006&setting=1&country=JPN&res_ver=3&token=0\n`;
    const respB64 = zlib.deflateSync(Buffer.from(respPlain, 'utf8')).toString('base64');
    res.writeHead(200, {
      'Content-Type': 'text/plain; charset=utf-8',
      'Pragma': 'DFI',
      'Content-Encoding': 'deflate',
    });
    res.end(respB64);
    return;
  }

  const m = req.url?.match(/^\/SDHD\/(\d{3})\/ChuniServlet\/([A-Za-z0-9_]+)$/);
  if (m) {
    const [, ver, endpoint] = m;
    assert.equal(String(req.headers['content-encoding'] || '').toLowerCase(), 'deflate', 'ShiroNet ChuniServlet must compress request with deflate');
    const jsonBuf = zlib.inflateSync(rawBody);
    const body = JSON.parse(jsonBuf.toString('utf8'));
    const uid = String(body.userId || '');
    assert.equal(req.headers['user-agent'], `${endpoint}#${uid}`, 'ShiroNet ChuniServlet must send User-Agent: <Endpoint>#<uid>');
    hits.shiroServlets.push(`${ver}:${endpoint}`);

    const sendZlib = (obj) => {
      const z = zlib.deflateSync(Buffer.from(JSON.stringify(obj), 'utf8'));
      res.writeHead(200, { 'Content-Type': 'application/json', 'Content-Encoding': 'deflate' });
      res.end(z);
    };

    if (endpoint === 'GetUserDataApi') {
      if (uid === '10818' && ver === '255') {
        sendZlib({});
        return;
      }
      if (uid === '10818' && ver === '250') {
        sendZlib({});
        return;
      }
      if (uid === '10818' && ver === '245') {
        sendZlib({});
        return;
      }
      if (uid === '10818' && ver === '240') {
        sendZlib({
          userId: uid,
          userData: {
            userName: 'ShiroLegacy240',
            level: 33,
            playCount: 40,
            playerRating: 1588,
            overPowerPoint: 800000,
            overPowerRate: 5100,
            trophyId: 5640,
            characterId: 20000,
            lastRomVersion: '2.40.00',
            lastPlayDate: '2026-08-01 12:00:00',
          },
        });
        return;
      }
      shiroSyncCount++;
      sendZlib({
        userId: uid,
        userData: {
          userName: shiroSyncCount >= 2 ? 'ShiroMateV2' : 'ShiroMatePlayer',
          level: 45,
          playCount: 120 + shiroSyncCount,
          playerRating: 1680,
          highestRating: 1690,
          overPowerPoint: 1122330,
          overPowerRate: 9123,
          trophyId: 5640,
          trophyIdSub1: 3477,
          trophyIdSub2: 59,
          characterId: 20000,
          avatarHead: 6206201,
          avatarWear: 6106201,
          avatarFace: 2300024,
          avatarSkin: 1400001,
          avatarItem: 4502603,
          avatarFront: 1600001,
          avatarBack: 4704901,
          lastRomVersion: '2.55.00',
          lastDataVersion: '2.55.01',
          lastPlayDate: '2026-12-13 10:00:00',
        },
      });
      return;
    }

    if (endpoint === 'GetUserMusicApi') {
      const idx = Number(body.nextIndex || 0);
      if (idx === 0) {
        sendZlib({
          userId: uid,
          length: 2,
          nextIndex: 2,
          userMusicList: [
            {
              userMusicDetailList: [
                { musicId: 2059, level: 3, playCount: 5, scoreMax: 1009500, isFullCombo: 'true', isAllJustice: 'true', isSuccess: 1, fullChain: 2 },
                { musicId: 2059, level: 2, playCount: 0, scoreMax: 0, isFullCombo: 'false', isAllJustice: 'false', isSuccess: 0, fullChain: 0 },
              ],
            },
            {
              userMusicDetailList: [
                { musicId: 317, level: 3, playCount: 1, scoreMax: 1008200, isFullCombo: false, isAllJustice: false, isSuccess: 1, fullChain: 0 },
              ],
            },
          ],
        });
      } else {
        sendZlib({
          userId: uid,
          length: 1,
          nextIndex: -1,
          userMusicList: [
            {
              userMusicDetailList: [
                { musicId: 2999, level: 3, playCount: improvedAt?5:4, scoreMax: improvedAt?1008945:1002361, isFullCombo: false, isAllJustice: false, isSuccess: 1, fullChain: 0 },
                { musicId: 2999, level: 4, playCount: activityOffline?3:2, scoreMax: activityOffline?1000102:991850, isFullCombo: false, isAllJustice: false, isSuccess: 1, fullChain: 0 },
              ],
            },
          ],
        });
      }
      return;
    }

    if (endpoint === 'GetUserCharacterApi') {
      sendZlib({
        userId: uid,
        nextIndex: -1,
        userCharacterList: [
          { characterId: 20000, level: 60, playCount: 50, assignIllust: 20000 },
          { characterId: 10, level: 25, playCount: 10, assignIllust: 10 },
        ],
      });
      return;
    }

    if (endpoint === 'GetUserItemApi') {
      sendZlib({
        userId: uid,
        nextIndex: -1,
        userItemList: [
          { itemId: 5640, isValid: true },
          { itemId: 3477, isValid: 'true' },
        ],
      });
      return;
    }

    if (endpoint === 'GetUserActivityApi') {
      assert.equal(Number(body.kind), 4);
      if (activityOffline) {res.writeHead(503).end();return;}
      sendZlib({userId:uid,kind:4,userActivityList:[
        {id:317,sortNumber:singlePlay,param1:262147},
        {id:2999,sortNumber:improvedAt||singlePlay,param1:327683},
        {id:2059,sortNumber:singlePlay,param1:327683},
      ]});
      return;
    }
    if (endpoint === 'GetUserRecentRatingApi') {
      sendZlib({
        userId: uid,
        userRecentRatingList: [
          { musicId:'2999', difficultId:'4', score:'68679' },
          { musicId:'317', difficultId:'2', score:'1,005,467' },
          { musicId: 2059, level: 3, score: 1009500, isAllJustice: true, isFullCombo: true, isClear: true },
        ],
      });
      return;
    }
  }

  res.writeHead(404).end('not found');
});

await new Promise((r) => mockShiroHttp.listen(0, '127.0.0.1', r));
const mockShiroPort = mockShiroHttp.address().port;

// 2. Mock RinNET HTTP bridge for coexistence & admin private_card aggregation check
const mockRinBridge = http.createServer(async (req, res) => {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  hits.rinServlets.push(req.url);
  res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({
    ok: true,
    userId: '777001',
    userData: { userName: 'RinCompanion', level: 20, playerRating: 1620, overPowerPoint: 990000, overPowerRate: 8800 },
    scores: [{ musicId: 2059, level: 3, scoreMax: 1009100, playCount: 3, isFullCombo: true, isAllJustice: true, isSuccess: 1 }],
    characters: [{ id: 10, level: 30, playCount: 10 }],
    trophyIds: [5640],
    recents: [],
  }));
});
await new Promise((r) => mockRinBridge.listen(0, '127.0.0.1', r));
const mockRinBridgePort = mockRinBridge.address().port;

// 3. Mock AimeDB TCP server on ephemeral port (verifies standard SEGA/ARTEMiS header)
const mockAimeTcp = net.createServer((sock) => {
  sock.once('data', (data) => {
    hits.aime++;
    const dec = aesDecryptEcb(data.subarray(0, 48));
    const magic = dec.readUInt16LE(0);
    const cmd = dec.readUInt16LE(4);
    const gameId = dec.subarray(10, 14).toString('ascii');
    const kc = dec.subarray(20, 31).toString('ascii');
    const accessCode = dec.subarray(32, 42).toString('hex');

    assert.equal(magic, 0xa13e, 'AimeDB magic must be 0xa13e');
    assert.ok(cmd === 0x000f || cmd === 0x0004, `Expected AimeDB lookup cmd 0x0f/0x04, got 0x${cmd.toString(16)}`);
    assert.equal(gameId, 'SDHD', 'AimeDB game_id must be SDHD');
    assert.equal(kc, SHIRO_KEYCHIP.replace(/-/g, '').slice(0, 11), 'AimeDB 11-byte keychip must match offset 20');

    const resp = Buffer.alloc(48);
    resp.writeUInt16LE(0xa13e, 0);
    resp.writeUInt16LE(0x3087, 2);
    resp.writeUInt16LE(cmd === 0x000f ? 0x0010 : 0x0006, 4);
    resp.writeUInt16LE(48, 6);
    resp.writeUInt16LE(1, 8);
    Buffer.from('SDHD', 'ascii').copy(resp, 10);
    const uid = accessCode === CARD_ACTIVE ? 10817 : accessCode === CARD_LEGACY ? 10818 : 0xffffffff;
    resp.writeUInt32LE(uid >>> 0, 32);
    sock.end(aesEncryptEcb(resp));
  });
});
await new Promise((r) => mockAimeTcp.listen(0, '127.0.0.1', r));
const mockAimePort = mockAimeTcp.address().port;

// Bridge globalThis.__dcTcpConnect to real Node net sockets (redirecting port 22345 to mockAimePort)
const prevTcpHook = globalThis.__dcTcpConnect;
globalThis.__dcTcpConnect = ({ hostname, port }) => {
  const realPort = Number(port) === 22345 ? mockAimePort : Number(port);
  const realHost = Number(port) === 22345 ? '127.0.0.1' : hostname;
  const sock = net.createConnection({ host: realHost, port: realPort });
  let closed = false;
  const readable = new ReadableStream({
    start(controller) {
      sock.on('data', (chunk) => controller.enqueue(new Uint8Array(chunk)));
      sock.on('end', () => { try { controller.close(); } catch {} });
      sock.on('error', (err) => { try { controller.error(err); } catch {} });
    },
    cancel() { sock.destroy(); },
  });
  const writable = new WritableStream({
    write(chunk) {
      return new Promise((resolve, reject) => {
        sock.write(Buffer.from(chunk), (err) => (err ? reject(err) : resolve()));
      });
    },
    close() { sock.end(); },
  });
  return {
    readable,
    writable,
    close() { if (!closed) { closed = true; sock.destroy(); } },
  };
};

const ADMIN_TOKEN = 'test-admin-token-shironet-0123456789';
const server = await previewServer({
  app: playerApp,
  overrides: {
    ADMIN_TOKEN,
    SHIRONET_HOST: `http://127.0.0.1:${mockShiroPort}`,
    SHIRONET_KEYCHIP: SHIRO_KEYCHIP,
    RINNET_BRIDGE_URL: `http://127.0.0.1:${mockRinBridgePort}/internal/rinnet/read`,
    RINNET_BRIDGE_SECRET: 'test-rin-bridge-secret',
  },
});

const browser = await chromium.launch({ channel: 'chrome', headless: true }).catch(() => chromium.launch({ channel: 'msedge', headless: true })).catch(() => chromium.launch({ headless: true }));

try {
  // Register primary user
  const regRes = await fetch(`${server.url}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', origin: server.url },
    body: JSON.stringify({ username: 'shirouser', password: 'TestPassword123!', displayName: 'ShiroUser' }),
  });
  assert.ok(regRes.status === 200 || regRes.status === 201);
  const sessTok = (regRes.headers.get('set-cookie') || '').match(/chuni_session=([^;]+)/)?.[1];
  assert.ok(sessTok, 'session cookie must be issued');
  const cookie = `chuni_session=${sessTok}`;

  // Register legacy-only user (to test 255 -> 240 fallback & 404 fast-fail)
  const reg2 = await fetch(`${server.url}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', origin: server.url },
    body: JSON.stringify({ username: 'shirolegacy', password: 'TestPassword123!', displayName: 'ShiroLegacy' }),
  });
  assert.ok(reg2.status === 200 || reg2.status === 201);
  const sessTok2 = (reg2.headers.get('set-cookie') || '').match(/chuni_session=([^;]+)/)?.[1];
  const cookie2 = `chuni_session=${sessTok2}`;

  // 404 fast-fail for unregistered ShiroNet card
  const missRes = await fetch(`${server.url}/api/sources`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie2, origin: server.url },
    body: JSON.stringify({ mode: 'shironet', token: CARD_MISSING }),
  });
  assert.equal(missRes.status, 404, 'Unregistered ShiroNet card must fast-fail with 404');

  // Legacy 240 fallback when 255/250/245 return empty userData
  const legRes = await fetch(`${server.url}/api/sources`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie2, origin: server.url },
    body: JSON.stringify({ mode: 'shironet', token: CARD_LEGACY }),
  });
  assert.equal(legRes.status, 200, 'ShiroNet fallback from 255 to 240 must succeed');
  const legJson = await legRes.json();
  assert.equal(legJson.player.name, 'ShiroLegacy240', 'Fallback must load 240 profile when 255 is empty');
  assert.equal(legJson.player.friend_code, 'shiro-10818');

  // Playwright UI flow: open bindDialog -> click 私服卡号直连 -> click ShiroNet -> bind CARD_ACTIVE
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const u = new URL(server.url);
  await context.addCookies([{ name: 'chuni_session', value: sessTok, domain: u.hostname, path: '/' }]);
  const page = await context.newPage();
  await page.goto(server.url, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('body:not(.app-loading)', { timeout: 15000 });
  await page.click('#emptyBind');
  await page.waitForSelector('#bindDialog[open]');

  // Click 私服卡号直连 then switch to ShiroNet pill
  await page.locator('#bindDialog [data-bind-method="key"]').evaluate((d) => { d.open = true; });
  await page.click('#bindModeBtns [data-bind-mode="private"]');
  await page.click('#privateServerRow [data-private-server="shironet"]');

  const shiroState = await page.evaluate(() => ({
    mode: document.querySelector('#authMode').value,
    label: document.querySelector('#tokenInputLabel').textContent.trim(),
    btn: document.querySelector('#connectBtn').textContent.trim(),
    tip: document.querySelector('#bindAuthTip').textContent,
    tipHidden: document.querySelector('#bindAuthTip').hidden,
    topActive: document.querySelector('#bindModeBtns [data-bind-mode="private"]').classList.contains('is-active'),
    pillActive: document.querySelector('#privateServerRow [data-private-server="shironet"]').classList.contains('is-active'),
  }));
  assert.equal(shiroState.mode, 'shironet');
  assert.equal(shiroState.topActive, true);
  assert.equal(shiroState.pillActive, true);
  assert.equal(shiroState.btn, '绑定并同步');
  assert.ok(shiroState.label.includes('ShiroNet'));
  assert.equal(shiroState.tip, '');
  assert.equal(shiroState.tipHidden, true);

  // 6 viewports overflow check with #privateServerRow expanded across themes
  for (const theme of ['xvx', 'mate', 'paradiselost']) {
    await page.evaluate((t) => document.body.setAttribute('data-art-theme', t), theme);
    for (const [w, h] of [[320, 568], [375, 812], [812, 375], [768, 1024], [1024, 768], [1440, 900]]) {
      await page.setViewportSize({ width: w, height: h });
      const m = await page.evaluate(() => {
        const dlg = document.querySelector('#bindDialog');
        const row = document.querySelector('#privateServerRow');
        const pills = [...document.querySelectorAll('#privateServerRow .private-server-pill')];
        return {
          dlgOverflow: dlg.scrollWidth - dlg.clientWidth,
          rowOverflow: row.scrollWidth - row.clientWidth,
          tipHeight: document.querySelector('#bindAuthTip').offsetHeight,
          allVisible: pills.every((p) => p.getBoundingClientRect().width >= 60 && p.getBoundingClientRect().height >= 26),
        };
      });
      assert.ok(m.dlgOverflow <= 2, `${theme} ${w}x${h} bindDialog overflow: ${m.dlgOverflow}`);
      assert.ok(m.rowOverflow <= 2, `${theme} ${w}x${h} privateServerRow overflow: ${m.rowOverflow}`);
      assert.equal(m.tipHeight, 0, `${theme} ${w}x${h} hidden tip must take no space`);
      assert.equal(m.allVisible, true, `${theme} ${w}x${h} private server pills must be clearly visible`);
    }
  }
  await page.evaluate(() => document.body.setAttribute('data-art-theme', 'xvx'));
  await page.setViewportSize({ width: 1440, height: 900 });

  // Bind ShiroNet card with dashes
  await page.fill('#tokenInput', '5000-0000-0000-0000-0001');
  await page.click('#connectBtn');
  await page.waitForFunction(() => !document.querySelector('#bindDialog')?.open, { timeout: 15000 });
  await page.waitForFunction(() => document.querySelector('#playerName')?.textContent?.includes('ShiroMatePlayer'), { timeout: 15000 });

  // Verify session source metadata, 0-score stripped, bool lamps parsed, community sample enrolled
  const sess = await (await fetch(`${server.url}/api/session`, { headers: { Cookie: cookie } })).json();
  const shiroSrc = (sess.sources || []).find((s) => s.provider === 'shironet');
  assert.ok(shiroSrc, 'ShiroNet source must be saved in session');
  assert.equal(shiroSrc.friend_code, 'shiro-10817');
  assert.equal(shiroSrc.syncable, true);
  assert.equal(shiroSrc.sampleEligible, true);
  assert.equal(shiroSrc.sourceTag, 'other');

  const srcFull = await (await fetch(`${server.url}/api/sources/${shiroSrc.id}`, { headers: { Cookie: cookie } })).json();
  assert.equal(srcFull.scores.length, 4, '0-score unplayed placeholder stripped and page-2 Melodiniq scores included via pagination');
  assert.equal(srcFull.scores.find((s) => s.id === 2059)?.full_combo, 'alljustice');
  assert.equal(srcFull.scores.find((s) => s.id === 317)?.full_combo, null);
  assert.equal(srcFull.scores.find((s) => s.id === 2999 && s.level_index === 3)?.score, 1002361, 'Page-2 Melodiniq MASTER must be fetched');
  assert.equal(srcFull.scores.find((s) => s.id === 2999 && s.level_index === 4)?.score, 991850, 'Page-2 Melodiniq ULTIMA must be fetched');
  const listRecent = async () => (await (await fetch(`${server.url}/api/sources/${shiroSrc.id}/recents`,{headers:{Cookie:cookie}})).json()).items;
  const firstWindow = await listRecent();
  assert.deepEqual(firstWindow.map(r=>r.score).sort((a,b)=>a-b),[68679,1005467,1008200,1009500]);
  assert.equal(firstWindow.find(r=>r.score===1008200).played_at_ms,singlePlay*1000);
  assert.ok(!firstWindow.some(r=>r.score===1002361||r.score===991850),'do not substitute a historical best for a repeat');

  // Verify searching common misspelling "melodininq" matches #2999 Melodiniq and JP homepage board uses queryCatalog (not CN baseCatalog)
  await page.waitForFunction(() => Boolean(queryCatalog?.meta?.queryKey && queryCatalog.meta.queryKey === libraryRegion + ':' + constantVersion), null, { timeout: 15000 }).catch(async (err) => {
    const diag = await page.evaluate(() => ({ libraryRegion, constantVersion, queryKey: queryCatalog?.meta?.queryKey, queryMeta: queryCatalog?.meta, queryBusy, queryError, activeQueryKey, curCat: current?.jsonCatalog, curMetaCat: current?.meta?.jsonCatalog, tab }));
    throw new Error(`${err.message} | diag=${JSON.stringify(diag)}`);
  });
  const jpCheck = await page.evaluate(() => {
    const jpSongs = queryCatalog?.songs || [];
    const melo = jpSongs.find((s) => s.id === 2999);
    const matchesTypo = melo ? searchMatch({ ...melo, level_index: 3 }, 'melodininq') : false;
    // Simulate a JP gold-board ShiroNet player who played every JP MAS/ULT >= 1,009,000 (not CN-only songs)
    const jpScores = [];
    for (const s of jpSongs) {
      if (s.disabled || s.deleted) continue;
      for (const d of s.difficulties || []) {
        if (d.difficulty === 3 || d.difficulty === 4) jpScores.push({ id: s.id, level_index: d.difficulty, score: 1009500, full_combo: 'alljustice' });
      }
    }
    const fakeAcc = { ...current, key: 'cloud-jp-gold-check', scores: jpScores, player: { ...current.player, rating: 17.2, rating_possession: 'gold' }, boardVerified259: null };
    const prevCurrent = current;
    current = fakeAcc;
    boardVerifyCache108 = { key: '', value: 'none' };
    const unlockedOnProfileTab = effectiveUnlockedBoard108(fakeAcc);
    // Also verify manual OP exclusion cannot bypass missing JP charts on homepage board
    const partialJpAcc = { ...fakeAcc, key: 'cloud-jp-exclude-check', scores: jpScores.slice(1), preferences: { opExcludedSongs: [jpScores[0].id] }, player: { ...current.player, rating: 17.2, rating_possession: 'gold' } };
    current = partialJpAcc;
    boardVerifyCache108 = { key: '', value: 'none' };
    const unlockedWithExclude = effectiveUnlockedBoard108(partialJpAcc);
    current = prevCurrent;
    boardVerifyCache108 = { key: '', value: 'none' };
    return { tab, libraryRegion, hasMelo: Boolean(melo), aliases2999: aliasIndex.get(2999), matchesTypo, unlockedOnProfileTab, unlockedWithExclude };
  });
  assert.equal(jpCheck.matchesTypo, true, `Searching melodininq must match #2999 Melodiniq: ${JSON.stringify(jpCheck)}`);
  assert.equal(jpCheck.tab, 'profile');
  assert.ok(['gold', 'platina', 'rainbow'].includes(jpCheck.unlockedOnProfileTab), `JP homepage board must evaluate against JP queryCatalog, got ${jpCheck.unlockedOnProfileTab}`);
  assert.equal(jpCheck.unlockedWithExclude, 'none', `Manual opExcludedSongs must not bypass missing JP chart, got ${jpCheck.unlockedWithExclude}`);

  // Verify POST /api/sources/:id/verify-board evaluates JP metrics cleanly for ShiroNet
  const verifyRes = await fetch(`${server.url}/api/sources/${shiroSrc.id}/verify-board`, { method: 'POST', headers: { Cookie: cookie, origin: server.url } });
  assert.equal(verifyRes.status, 200);
  const verifyBody = await verifyRes.json();
  assert.equal(verifyBody.ok, true);
  assert.equal(verifyBody.board, 'none', '4-score ShiroNet fixture must verify as none on JP catalog');

  const sampleRow = await server.DB.prepare('SELECT sample_key, source_id FROM samples WHERE source_id=?').bind(shiroSrc.id).first();
  assert.ok(sampleRow, 'ShiroNet source must automatically enroll into community samples');

  // Verify Single-Song Leaderboard INCLUSION & CN Overall Leaderboard ISOLATION
  const [songLb, opLb, rtLb, chLb] = await Promise.all([
    fetch(`${server.url}/api/leaderboard?type=song&songId=2059&difficulty=3`, { headers: { Cookie: cookie } }).then((r) => r.json()),
    fetch(`${server.url}/api/leaderboard?type=op`, { headers: { Cookie: cookie } }).then((r) => r.json()),
    fetch(`${server.url}/api/leaderboard?type=rating`, { headers: { Cookie: cookie } }).then((r) => r.json()),
    fetch(`${server.url}/api/leaderboard?type=character`, { headers: { Cookie: cookie } }).then((r) => r.json()),
  ]);
  assert.ok((songLb.rows || []).some((r) => r.name === 'ShiroMatePlayer' && r.score === 1009500), 'ShiroNet player must enter Single-Song Leaderboard');
  assert.equal(songLb.myStatus?.status, 'ranked', 'ShiroNet player must see ranked status on Single-Song Leaderboard');
  assert.equal((opLb.rows || []).some((r) => r.name === 'ShiroMatePlayer'), false, 'ShiroNet must not enter CN Total OP board');
  assert.equal((rtLb.rows || []).some((r) => r.name === 'ShiroMatePlayer'), false, 'ShiroNet must not enter CN Rating board');
  assert.equal((chLb.rows || []).some((r) => r.name === 'ShiroMatePlayer'), false, 'ShiroNet must not enter CN Character board');

  // One-click resync skips AimeDB TCP round-trip (uses knownUserId from shiro-10817)
  const aimeBeforeResync = hits.aime;
  // The activity feed is second-granular. The second play follows the first sync.
  improvedAt = Math.floor(Date.now()/1000)+1;
  await page.click('#globalSync');
  await page.waitForFunction(() => document.querySelector('#playerName')?.textContent?.includes('ShiroMateV2'), { timeout: 15000 });
  assert.equal(hits.aime, aimeBeforeResync, 'One-click ShiroNet resync must reuse knownUserId without re-hitting AimeDB');
  const secondWindow = await listRecent();
  assert.deepEqual(secondWindow.map(r=>r.score).sort((a,b)=>a-b),[68679,1005467,1008200,1008945,1009500]);
  assert.equal(secondWindow.find(r=>r.score===1008945).played_at_ms,improvedAt*1000);
  activityOffline = true;
  const syncAgain = () => fetch(`${server.url}/api/sources/${shiroSrc.id}/sync`, {method:'POST',headers:{Cookie:cookie,origin:server.url}});
  assert.equal((await syncAgain()).status,200);
  const offline = await listRecent();
  assert.equal(offline.length,6);
  assert.equal(offline.find(r=>r.score===1000102)?.time_precision,'estimated');
  assert.equal((await syncAgain()).status,200);
  assert.equal((await listRecent()).length,6,'unchanged resync must not duplicate any play');

  // Also bind a RinNET source on a 3rd user so Admin console private_card aggregation is verified across both RinNET + ShiroNet
  const reg3 = await fetch(`${server.url}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', origin: server.url },
    body: JSON.stringify({ username: 'rinadminchk', password: 'TestPassword123!', displayName: 'RinAdminChk' }),
  });
  const sessTok3 = (reg3.headers.get('set-cookie') || '').match(/chuni_session=([^;]+)/)?.[1];
  const cookie3 = `chuni_session=${sessTok3}`;
  const rinBindRes = await fetch(`${server.url}/api/sources`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie3, origin: server.url },
    body: JSON.stringify({ mode: 'rinnet', token: CARD_RIN }),
  });
  assert.equal(rinBindRes.status, 200);

  // Admin Console verification: private_card category groups BOTH RinNET and ShiroNet!
  const adminEnv = { DB: server.DB, ADMIN_TOKEN };
  const adminLoginRes = await adminConsole(new Request('http://local.test/api/admin/console/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'http://local.test' },
    body: JSON.stringify({ token: ADMIN_TOKEN }),
  }), adminEnv);
  assert.equal(adminLoginRes.status, 200, 'Admin console login must succeed');
  const adminCookie = (adminLoginRes.headers.get('set-cookie') || '').split(';')[0];
  const adminHeaders = { Cookie: adminCookie };
  const ovRes = await adminConsole(new Request('http://local.test/api/admin/console/overview?fresh=1', { headers: adminHeaders }), adminEnv);
  assert.equal(ovRes.status, 200);
  const ovData = await ovRes.json();
  assert.equal(ovData.providerCounts.shironet, 2, 'Admin providerCounts must track shironet users');
  assert.equal(ovData.providerCounts.rinnet, 1, 'Admin providerCounts must track rinnet users');
  assert.equal(ovData.providerCounts.private_card, 3, 'Admin providerCounts.private_card must aggregate RinNET + ShiroNet users');
  assert.equal(ovData.stats.private_card_users, 3, 'Admin overview stats must expose private_card_users');

  const privUsersRes = await adminConsole(new Request('http://local.test/api/admin/users?provider=private_card&fresh=1', { headers: adminHeaders }), adminEnv);
  assert.equal(privUsersRes.status, 200);
  const privUsersData = await privUsersRes.json();
  assert.equal(privUsersData.total, 3, 'Admin filter provider=private_card must return all RinNET + ShiroNet users');
  const provSet = new Set(privUsersData.users.map((u) => u.activeProvider));
  assert.ok(provSet.has('rinnet') && provSet.has('shironet'), 'Filtered private_card users must contain both rinnet and shironet');

  await context.close();
  console.log(`PASS shironet-private-card-browser: ShiroNet DFI/AimeDB/deflate(255+240 fallback), 私服卡号直连 selector (6 viewports x 3 themes), single-song LB + CN isolation, resync & admin private_card (${privUsersData.total} users) verified!`);
} finally {
  globalThis.__dcTcpConnect = prevTcpHook;
  await browser.close();
  await server.close();
  mockShiroHttp.close();
  mockRinBridge.close();
  mockAimeTcp.close();
}
