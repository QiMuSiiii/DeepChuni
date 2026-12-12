import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import net from 'node:net';
import zlib from 'node:zlib';
import { ReadableStream, WritableStream } from 'node:stream/web';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';
import playerApp from '../worker/index.js';

const BRIDGE_SECRET = 'test-v304-bridge-secret-0123456789abcdef';
const DIRECT_KEYCHIP = 'A63E-01E99999999';
const VALID_CARD = '10000000000000000304';
const NOTFOUND_CARD = '10000000000000000404';
const FALLBACK_CARD = '10000000000000000502';
const AIME_KEY = Buffer.from('Copyright(C)SEGA', 'utf8');

function nodeAesEcbDecrypt(buf) {
  const d = crypto.createDecipheriv('aes-128-ecb', AIME_KEY, null);
  d.setAutoPadding(false);
  return Buffer.concat([d.update(buf), d.final()]);
}
function nodeAesEcbEncrypt(buf) {
  const c = crypto.createCipheriv('aes-128-ecb', AIME_KEY, null);
  c.setAutoPadding(false);
  return Buffer.concat([c.update(buf), c.final()]);
}

// 1. Mock RinNET Direct Server (PowerOn + zlib ChuniServlet) & Gzip Bridge Fallback Server
let directHits = { powerOn: 0, aime: 0, servlet: 0, bridgeGzip: 0 };

const mockRinServer = http.createServer(async (req, res) => {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const rawBody = Buffer.concat(chunks);

  if (req.method === 'POST' && req.url === '/sys/servlet/PowerOn') {
    directHits.powerOn++;
    const inflated = zlib.inflateSync(Buffer.from(rawBody.toString('utf8').trim(), 'base64')).toString('utf8');
    assert.ok(inflated.includes('serial=' + DIRECT_KEYCHIP), 'PowerOn must send zlib+base64 keychip');
    const port = mockRinServer.address().port;
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end(`result=1&uri=http://127.0.0.1:${port}/ChusanServlet/2.20/${DIRECT_KEYCHIP}/&host=127.0.0.1`);
    return;
  }

  if (req.method === 'POST' && req.url.includes('/ChuniServlet/')) {
    directHits.servlet++;
    const ep = req.url.split('/ChuniServlet/')[1];
    const body = JSON.parse(rawBody.toString('utf8') || '{}');
    let payload = {};
    if (ep === 'GetUserDataApi') {
      payload = {
        userId: body.userId,
        userData: {
          userName: 'DirectEdge304',
          level: 88,
          reincarnationNum: 2,
          playerRating: 1685,
          overPowerPoint: 8250000,
          overPowerRate: 9812,
          trophyId: 10567,
          characterId: 480,
          avatarWear: 6104301,
          avatarHead: 6204301,
          avatarFace: 3303401,
          avatarSkin: 1400001,
          avatarItem: 6505001,
          avatarFront: 1600001,
          avatarBack: 6703701,
          accessCode: VALID_CARD
        }
      };
    } else if (ep === 'GetUserMusicApi') {
      payload = {
        userId: body.userId,
        userMusicList: [
          {
            userMusicDetailList: [
              { musicId: 80, level: 3, scoreMax: 1009500, isFullCombo: true, isAllJustice: true, isSuccess: 5 },
              { musicId: 51, level: 3, scoreMax: 1008800, isFullCombo: true, isAllJustice: false, isSuccess: 3 }
            ]
          }
        ]
      };
    } else if (ep === 'GetUserCharacterApi') {
      payload = { userCharacterList: [{ characterId: 480, level: 50, playCount: 20 }] };
    } else if (ep === 'GetUserItemApi') {
      payload = { userItemList: [{ itemId: 10567, isValid: true }] };
    } else if (ep === 'GetUserRecentRatingApi') {
      payload = { userRecentRatingList: [{ musicId: 80, difficultId: 3, score: 1009500 }] };
    }
    const compressed = zlib.deflateSync(Buffer.from(JSON.stringify(payload), 'utf8'));
    res.writeHead(200, { 'Content-Type': 'application/octet-stream' });
    res.end(compressed);
    return;
  }

  if (req.method === 'POST' && req.url === '/internal/rinnet/read') {
    directHits.bridgeGzip++;
    const ts = req.headers['x-deepchuni-timestamp'] || '';
    const sig = req.headers['x-deepchuni-signature'] || '';
    const body = JSON.parse(rawBody.toString('utf8') || '{}');
    const expected = crypto.createHmac('sha256', BRIDGE_SECRET).update(`${ts}.${body.accessCode}`).digest('hex');
    if (sig !== expected) {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'bad sig' }));
      return;
    }
    const respBuf = Buffer.from(JSON.stringify({
      ok: true,
      userId: '304502',
      userData: { userName: 'GzipFallback304', level: 42, playerRating: 1620, trophyId: 1, characterId: 0 },
      scores: [{ musicId: 80, level: 3, scoreMax: 1008500, isFullCombo: true, isSuccess: 2 }],
      characters: [{ id: 0, level: 15 }],
      trophyIds: [1],
      recents: [{ musicId: 80, level: 3, score: 1008500 }]
    }), 'utf8');
    const gz = zlib.gzipSync(respBuf);
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Encoding': 'gzip',
      'Content-Length': String(gz.length)
    });
    res.end(gz);
    return;
  }

  res.writeHead(404);
  res.end('not found');
});

await new Promise(resolve => mockRinServer.listen(0, '127.0.0.1', resolve));
const mockPort = mockRinServer.address().port;

// Hook globalThis.__dcTcpConnect to simulate both AimeDB (:22345) and raw HTTP bridge socket (:mockPort)
const prevTcpHook = globalThis.__dcTcpConnect;
globalThis.__dcTcpConnect = ({ hostname, port }) => {
  let reqChunks = [];
  let resolveResp;
  const respPromise = new Promise(r => { resolveResp = r; });

  if (Number(port) === 22345) {
    directHits.aime++;
    const writable = new WritableStream({
      write(chunk) {
        reqChunks.push(Buffer.from(chunk));
        const all = Buffer.concat(reqChunks);
        if (all.length >= 48) {
          const dec = nodeAesEcbDecrypt(all.subarray(0, 48));
          const hex = dec.toString('hex');
          if (hex.includes(FALLBACK_CARD)) {
            throw new Error('simulated AimeDB connection reset to test bridge fallback');
          }
          const respPlain = Buffer.alloc(48, 0);
          const uid = hex.includes(NOTFOUND_CARD) ? 0 : 7788304;
          respPlain.writeUInt32LE(uid, 32);
          resolveResp(nodeAesEcbEncrypt(respPlain));
        }
      }
    });
    const readable = new ReadableStream({
      async start(controller) {
        const out = await respPromise;
        controller.enqueue(new Uint8Array(out));
        controller.close();
      }
    });
    return { readable, writable, close() {} };
  }

  // Raw TCP HTTP proxy to mockRinServer (tests rinnetPostOverSocket + Content-Encoding: gzip!)
  const sock = net.createConnection({ host: hostname, port: Number(port) });
  const writable = new WritableStream({
    write(chunk) {
      return new Promise((ok, err) => sock.write(Buffer.from(chunk), e => e ? err(e) : ok()));
    }
  });
  const readable = new ReadableStream({
    start(controller) {
      sock.on('data', d => controller.enqueue(new Uint8Array(d)));
      sock.on('end', () => { try { controller.close(); } catch {} });
      sock.on('error', e => { try { controller.error(e); } catch {} });
    }
  });
  return { readable, writable, close() { try { sock.destroy(); } catch {} } };
};

const server = await previewServer({
  app: playerApp,
  overrides: {
    RINNET_HOST: `http://127.0.0.1:${mockPort}`,
    RINNET_KEYCHIP: DIRECT_KEYCHIP,
    RINNET_BRIDGE_URL: `http://127.0.0.1:${mockPort}/internal/rinnet/read`,
    RINNET_BRIDGE_SECRET: BRIDGE_SECRET
  }
});

const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', e => pageErrors.push(e.message));

  await page.goto(server.url, { waitUntil: 'networkidle' });

  // Register & test RinNET direct overseas edge sync + 404 fast-fail + gzip bridge fallback
  const rinCheck = await page.evaluate(async ({ validCard, notFoundCard, fallbackCard }) => {
    const u = 'v304_user_' + Date.now().toString(36);
    const reg = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: u, password: 'TestPassword304!', displayName: 'V304Tester' })
    });
    if (!reg.ok) throw new Error('register failed');

    // A) Direct Overseas Edge path (<200ms)
    const t0 = performance.now();
    const r1 = await fetch('/api/sources', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'rinnet', token: validCard })
    });
    const directMs = Math.round(performance.now() - t0);
    const d1 = await r1.json();

    // B) Definitive 404 card-not-found must fast-fail 404 without falling back to bridge
    const r404 = await fetch('/api/sources', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'rinnet', token: notFoundCard })
    });
    const d404 = await r404.json();

    // C) Network error on direct path must transparently fall back to gzip-compressed bridge
    const rFb = await fetch('/api/sources', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'rinnet', token: fallbackCard })
    });
    const dFb = await rFb.json();

    return {
      r1Status: r1.status,
      directMs,
      d1Name: d1?.player?.name,
      sourceId: d1?.sourceId,
      r404Status: r404.status,
      d404Error: d404?.error,
      rFbStatus: rFb.status,
      dFbName: dFb?.player?.name
    };
  }, { validCard: VALID_CARD, notFoundCard: NOTFOUND_CARD, fallbackCard: FALLBACK_CARD });

  assert.equal(rinCheck.r1Status, 200, 'Direct RinNET sync must return 200');
  assert.equal(rinCheck.d1Name, 'DirectEdge304');
  assert.equal(directHits.servlet, 5, 'Direct RinNET sync must call only the 5 used ChuniServlet endpoints (not 9)');
  assert.equal(rinCheck.r404Status, 404, 'Unregistered RinNET card must fast-fail with 404');
  assert.ok(String(rinCheck.d404Error).includes('未找到'), '404 message must state card not found');
  assert.equal(rinCheck.rFbStatus, 200, 'Bridge gzip fallback must succeed with 200');
  assert.equal(rinCheck.dFbName, 'GzipFallback304');
  assert.equal(directHits.bridgeGzip, 1, 'Bridge must only be hit once (on simulated AimeDB network drop, NOT on 404)');

  // Reload so client boots with active bound source
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('#profilePage .player-home', { timeout: 15000 });

  // 2. Test equipping dressed-up penguin as real player avatar!
  await page.evaluate(async () => {
    await window.openPenguinDressup244();
  });
  await page.waitForSelector('#penguinDressDialog244[open] #pg244EquipBtn', { timeout: 15000 });
  await page.click('#pg244EquipBtn');
  await page.waitForFunction(() => !document.querySelector('#penguinDressDialog244')?.open, null, { timeout: 10000 });

  const afterEquip = await page.evaluate(async () => {
    const homeAv = document.querySelector('#profilePage .compact-player .avatar-head138')?.getAttribute('src') || '';
    const sideAv = document.querySelector('#avatar')?.getAttribute('src') || '';
    const partnerAv = document.querySelector('#partnerArt')?.getAttribute('src') || '';
    const srcRes = await fetch('/api/sources/' + encodeURIComponent(current.sourceId));
    const srcJson = await srcRes.json();
    return {
      prefAvatar: srcJson.preferences?.avatar,
      hasAvatarData: /^data:image\/(webp|jpeg);base64,/.test(srcJson.preferences?.avatarData || ''),
      avatarDataLen: (srcJson.preferences?.avatarData || '').length,
      autoSyncAvatar: srcJson.preferences?.autoSyncAvatar,
      homeIsData: homeAv.startsWith('data:image/'),
      sideIsData: sideAv.startsWith('data:image/'),
      partnerIsData: partnerAv.startsWith('data:image/')
    };
  });
  assert.equal(afterEquip.prefAvatar, 'custom-penguin-244', 'Server must persist avatar=custom-penguin-244');
  assert.equal(afterEquip.hasAvatarData, true, 'Server must persist square WebP/JPEG penguin avatarData');
  assert.ok(afterEquip.avatarDataLen > 500 && afterEquip.avatarDataLen < 50000, `Penguin avatarData size must be compact (got ${afterEquip.avatarDataLen})`);
  assert.equal(afterEquip.autoSyncAvatar, false, 'Equipping penguin avatar must disable autoSyncAvatar so score sync does not overwrite it');
  assert.equal(afterEquip.homeIsData, true, 'Home profile card avatar must immediately show penguin portrait');
  assert.equal(afterEquip.sideIsData, true, 'Sidebar passport avatar must immediately show penguin portrait');
  assert.equal(afterEquip.partnerIsData, true, 'Sidebar partner standee must immediately show full penguin');

  // Verify persistence across full page reload!
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('#profilePage .player-home', { timeout: 15000 });
  const persistedAv = await page.evaluate(() => ({
    prefAvatar: preferences()?.avatar,
    homeIsData: (document.querySelector('#profilePage .compact-player .avatar-head138')?.getAttribute('src') || '').startsWith('data:image/')
  }));
  assert.equal(persistedAv.prefAvatar, 'custom-penguin-244', 'Penguin avatar must persist after reload');
  assert.equal(persistedAv.homeIsData, true, 'Home penguin avatar image must persist after reload');

  // Test Profile Editor: switch to regular catalog character (must clear avatarData on server!), then use new 1-click #usePenguinAvatarBtn304!
  await page.click('#editProfile');
  await page.waitForSelector('#profileEditor[open] #usePenguinAvatarBtn304', { timeout: 10000 });
  await page.click('#profileAvatarLibrary');
  const firstCatalogSelector = '#mascotGallery[open] [data-choose-avatar]:not([data-choose-avatar="custom-penguin-244"])';
  await page.waitForSelector(firstCatalogSelector, { timeout: 10000 });
  const chosenCatId = await page.locator(firstCatalogSelector).first().getAttribute('data-choose-avatar');
  await page.locator(firstCatalogSelector).first().click();
  await page.click('#saveProfile');
  await page.waitForFunction(() => !document.querySelector('#profileEditor')?.open, null, { timeout: 10000 });

  const afterCatalogSwitch = await page.evaluate(async () => {
    const srcJson = await (await fetch('/api/sources/' + encodeURIComponent(current.sourceId))).json();
    return { avatar: srcJson.preferences?.avatar, hasAvatarData: Boolean(srcJson.preferences?.avatarData) };
  });
  assert.equal(afterCatalogSwitch.avatar, chosenCatId, 'Must switch to chosen catalog avatar');
  assert.equal(afterCatalogSwitch.hasAvatarData, false, 'Switching to catalog character must clear stale avatarData on server');

  // Re-open Profile Editor and test 1-click "企鹅头像" (#usePenguinAvatarBtn304) + multi-viewport zero overflow!
  await page.click('#editProfile');
  await page.waitForSelector('#profileEditor[open] #usePenguinAvatarBtn304', { timeout: 10000 });
  for (const [vw, vh] of [[320, 568], [375, 812], [812, 375], [768, 1024], [1024, 768], [1440, 900]]) {
    await page.setViewportSize({ width: vw, height: vh });
    const ov = await page.evaluate(() => {
      const dlg = document.getElementById('profileEditor');
      return dlg.scrollWidth - dlg.clientWidth;
    });
    assert.ok(ov <= 1, `#profileEditor overflowed horizontally at ${vw}x${vh} by ${ov}px`);
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.click('#usePenguinAvatarBtn304');
  await page.waitForFunction(() => (document.getElementById('avatarPreview')?.getAttribute('src') || '').startsWith('data:image/'), null, { timeout: 10000 });
  await page.click('#saveProfile');
  await page.waitForFunction(() => !document.querySelector('#profileEditor')?.open, null, { timeout: 10000 });
  const afterEditorPenguin = await page.evaluate(() => preferences()?.avatar);
  assert.equal(afterEditorPenguin, 'custom-penguin-244', '1-click #usePenguinAvatarBtn304 + Save Profile must equip penguin avatar');

  // 3. Test Tier List Quick Song Import: CN/JP region switch + independent Difficulty & Level filters!
  await page.evaluate(() => { window.DeepChuniArcade151.openArcadeHub('tierlist'); });
  await page.waitForSelector('#arcadeHubDialog151[open] #tlImportRegion304', { timeout: 15000 });

  // A) CN + ULTIMA (4) + 14+
  await page.selectOption('#tlImportRegion304', 'cn');
  await page.selectOption('#tlImportDiff304', '4');
  await page.waitForFunction(() => {
    const sel = document.getElementById('tlImportLvSel151');
    return sel && !sel.disabled && [...sel.options].some(o => o.value === '14+');
  }, null, { timeout: 10000 });
  await page.selectOption('#tlImportLvSel151', '14+');
  await page.click('#tlImportBatchBtn304');

  const cnUlt14p = await page.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem('chuni-tierlist-draft151') || '{}');
    const dock = raw.dock || [];
    return {
      count: dock.length,
      allUlt: dock.every(x => x.diff === 4),
      all14p: dock.every(x => x.level === '14+')
    };
  });
  assert.ok(cnUlt14p.count >= 5, `Expected CN ULTIMA 14+ charts to be imported (got ${cnUlt14p.count})`);
  assert.equal(cnUlt14p.allUlt, true, 'All imported charts must strictly match ULTIMA (diff=4)');
  assert.equal(cnUlt14p.all14p, true, 'All imported charts must strictly match level 14+');

  // Clear dock & test B) CN + EXPERT (2) + 13+
  await page.click('#tlClearDock151');
  await page.selectOption('#tlImportDiff304', '2');
  await page.selectOption('#tlImportLvSel151', '13+');
  await page.click('#tlImportBatchBtn304');
  const cnExp13p = await page.evaluate(() => {
    const dock = JSON.parse(localStorage.getItem('chuni-tierlist-draft151') || '{}').dock || [];
    return { count: dock.length, allExp: dock.every(x => x.diff === 2), all13p: dock.every(x => x.level === '13+') };
  });
  assert.ok(cnExp13p.count >= 10, `Expected CN EXPERT 13+ charts (got ${cnExp13p.count})`);
  assert.equal(cnExp13p.allExp, true, 'All imported charts must strictly match EXPERT (diff=2)');
  assert.equal(cnExp13p.all13p, true, 'All imported charts must strictly match level 13+');

  // C) Compare CN vs JP MASTER 15+ counts & import JP MASTER 15+!
  await page.click('#tlClearDock151');
  await page.selectOption('#tlImportRegion304', 'cn');
  await page.selectOption('#tlImportDiff304', '3');
  await page.selectOption('#tlImportLvSel151', '15+');
  const cnMas15pCount = await page.evaluate(() => {
    const txt = document.getElementById('tlImportBatchBtn304')?.textContent || '';
    const m = txt.match(/\((\d+)\)/);
    return m ? Number(m[1]) : 0;
  });

  await page.selectOption('#tlImportRegion304', 'jp');
  await page.waitForFunction(() => {
    const btn = document.getElementById('tlImportBatchBtn304');
    return btn && !btn.disabled && /\(\d+\)/.test(btn.textContent || '');
  }, null, { timeout: 15000 });
  await page.selectOption('#tlImportDiff304', '3');
  await page.selectOption('#tlImportLvSel151', '15+');
  const jpMas15pCount = await page.evaluate(() => {
    const txt = document.getElementById('tlImportBatchBtn304')?.textContent || '';
    const m = txt.match(/\((\d+)\)/);
    return m ? Number(m[1]) : 0;
  });
  assert.ok(jpMas15pCount > cnMas15pCount, `JP MASTER 15+ (${jpMas15pCount}) must exceed CN MASTER 15+ (${cnMas15pCount})`);

  await page.click('#tlImportBatchBtn304');
  const jpImported = await page.evaluate(() => (JSON.parse(localStorage.getItem('chuni-tierlist-draft151') || '{}').dock || []).length);
  assert.equal(jpImported, jpMas15pCount, 'Quick import must import all JP MASTER 15+ charts');

  // Multi-aspect viewport check on Tier List dialog
  for (const [vw, vh] of [[320, 568], [375, 812], [812, 375], [768, 1024], [1024, 768], [1440, 900]]) {
    await page.setViewportSize({ width: vw, height: vh });
    const ov = await page.evaluate(() => {
      const dlg = document.getElementById('arcadeHubDialog151');
      return dlg.scrollWidth - dlg.clientWidth;
    });
    assert.ok(ov <= 1, `#arcadeHubDialog151 Tier List overflowed horizontally at ${vw}x${vh} by ${ov}px`);
  }

  assert.deepEqual(pageErrors, [], `Unexpected page errors: ${pageErrors.join('; ')}`);
  await context.close();
  console.log(`PASS v304-penguin-avatar-tierlist-rinnet: RinNET direct=${rinCheck.directMs}ms (5 endpoints) + 404 fast-fail + gzip fallback, penguin avatar 4-way equip + reload + clear, Tier List CN(${cnMas15pCount}) vs JP(${jpMas15pCount}) + diff/level filters & 6 viewports verified!`);
} finally {
  globalThis.__dcTcpConnect = prevTcpHook;
  await browser.close();
  await server.close();
  mockRinServer.close();
}
