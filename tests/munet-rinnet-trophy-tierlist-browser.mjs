import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import zlib from 'node:zlib';
import { ReadableStream, WritableStream } from 'node:stream/web';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';
import playerApp from '../worker/index.js';

const DIRECT_KEYCHIP = 'A63E-01E88888888';
const RIN_CARD = '20000000000000000306';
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

const hitStats = { powerOn: 0, aime: 0, music: 0 };

// Mock ARTEMiS / RinNET server returning realistic STRING booleans ("false" / "true") & 0-score unlock placeholders!
const mockRinServer = http.createServer(async (req, res) => {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const rawBuf = Buffer.concat(chunks);
  const url = req.url || '/';

  if (url === '/sys/servlet/PowerOn') {
    hitStats.powerOn++;
    const addr = mockRinServer.address();
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end(`stat=1&uri=${encodeURIComponent(`http://127.0.0.1:${addr.port}/sdhd`)}&host=127.0.0.1\n`);
    return;
  }

  if (url.startsWith('/sdhd/ChuniServlet/')) {
    const ep = url.split('/').pop();
    let reply = {};
    if (ep === 'GetUserDataApi') {
      reply = {
        userData: {
          userName: 'RinStringBoolFix',
          playerRating: '1741',
          overPowerPoint: '10540673',
          overPowerRate: '6833',
          level: '32',
          reincarnationNum: '1',
          playCount: '1218',
          lastPlayDate: '2026-12-13 00:08:22',
          characterId: '11300',
          charaIllustId: '11300',
          trophyId: '8774', // Legend of AMAZON
          trophyIdSub1: '1',
          trophyIdSub2: '1',
          classEmblemBase: '4',
          classEmblemMedal: '5',
          accessCode: RIN_CARD
        }
      };
    } else if (ep === 'GetUserMusicApi') {
      hitStats.music++;
      reply = {
        userMusicList: [
          {
            userMusicDetailList: [
              // 1) Normal SSS score with STRING "false" booleans — MUST NOT become ALL JUSTICE or FULL COMBO!
              { musicId: '317', level: '3', scoreMax: '1007772', playCount: '5', isFullCombo: 'false', isAllJustice: 'false', isSuccess: '1', fullChain: '0', theoryCount: '0' },
              // 2) SS+ score with corrupt/string "false" — MUST be null full_combo!
              { musicId: '63', level: '3', scoreMax: '1006512', playCount: '3', isFullCombo: 'false', isAllJustice: 'false', isSuccess: '1', fullChain: '0', theoryCount: '0' },
              // 3) Genuine FULL COMBO with string "true"
              { musicId: '45', level: '3', scoreMax: '1005200', playCount: '2', isFullCombo: 'true', isAllJustice: 'false', isSuccess: '2', fullChain: '1', theoryCount: '0' },
              // 4) Genuine ALL JUSTICE with string "true" and score >= 1,000,000
              { musicId: '47', level: '3', scoreMax: '1009500', playCount: '4', isFullCombo: 'true', isAllJustice: 'true', isSuccess: '3', fullChain: '2', theoryCount: '0' },
              // 5) Genuine AJC (1,010,000)
              { musicId: '48', level: '3', scoreMax: '1010000', playCount: '6', isFullCombo: 'true', isAllJustice: 'true', isSuccess: '4', fullChain: '0', theoryCount: '1' },
              // 6) Corrupt sub-1,000,000 record claiming isAllJustice: "true" — physical guard MUST reject AJ!
              { musicId: '51', level: '3', scoreMax: '998000', playCount: '1', isFullCombo: 'true', isAllJustice: 'true', isSuccess: '1', fullChain: '0', theoryCount: '0' },
              // 7) Unplayed 0-score unlock placeholders — MUST be stripped so payload is not bloated!
              { musicId: '53', level: '0', scoreMax: '0', playCount: '0', isFullCombo: 'false', isAllJustice: 'false', isSuccess: '0', fullChain: '0', theoryCount: '0' },
              { musicId: '53', level: '1', scoreMax: '0', playCount: '0', isFullCombo: 'false', isAllJustice: 'false', isSuccess: '0', fullChain: '0', theoryCount: '0' },
              { musicId: '53', level: '2', scoreMax: '0', playCount: '0', isFullCombo: 'false', isAllJustice: 'false', isSuccess: '0', fullChain: '0', theoryCount: '0' }
            ]
          }
        ]
      };
    } else if (ep === 'GetUserCharacterApi') {
      reply = { userCharacterList: [{ characterId: '11300', level: '32', playCount: '80', assignIllust: '11300' }] };
    } else if (ep === 'GetUserItemApi') {
      reply = { userItemList: [{ itemKind: '3', itemId: '8774', stock: '1', isValid: 'true' }, { itemKind: '3', itemId: '8773', stock: '1', isValid: 'false' }] };
    } else if (ep === 'GetUserRecentRatingApi') {
      reply = { userRecentRatingList: [{ musicId: '317', difficultId: '3', score: '1007772', isAllJustice: 'false', isFullCombo: 'false' }] };
    }
    const deflated = zlib.deflateSync(Buffer.from(JSON.stringify(reply)));
    res.writeHead(200, { 'Content-Type': 'application/octet-stream' });
    res.end(deflated);
    return;
  }
  res.writeHead(404);
  res.end('not found');
});

await new Promise(resolve => mockRinServer.listen(0, '127.0.0.1', resolve));
const mockPort = mockRinServer.address().port;

const prevTcpHook = globalThis.__dcTcpConnect;
globalThis.__dcTcpConnect = ({ port }) => {
  if (Number(port) !== 22345) throw new Error('unexpected port ' + port);
  hitStats.aime++;
  const reqChunks = [];
  let resolveResp;
  const respPromise = new Promise(r => { resolveResp = r; });
  const writable = new WritableStream({
    write(chunk) {
      reqChunks.push(Buffer.from(chunk));
      const all = Buffer.concat(reqChunks);
      if (all.length >= 48) {
        nodeAesEcbDecrypt(all.subarray(0, 48));
        const respPlain = Buffer.alloc(48, 0);
        respPlain.writeUInt32LE(8899306, 32);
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
};

const ADMIN_TOK = 'test-admin-token-307';
const server = await previewServer({
  app: playerApp,
  overrides: {
    RINNET_HOST: `http://127.0.0.1:${mockPort}`,
    RINNET_KEYCHIP: DIRECT_KEYCHIP,
    ADMIN_TOKEN: ADMIN_TOK
  }
});

const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', e => pageErrors.push(e.message));

  await page.goto(server.url, { waitUntil: 'networkidle' });

  // ==========================================================================
  // 1. RinNET String-Boolean Lamp Fix + 0-Score Strip + Fast Re-Sync (Skip AimeDB)
  // ==========================================================================
  const rinResult = await page.evaluate(async ({ card }) => {
    const u = 'u306_' + Date.now().toString(36);
    const reg = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: u, password: 'TestPassword306!', displayName: 'Tester306' })
    });
    if (!reg.ok) throw new Error('register failed');

    const bindRes = await fetch('/api/sources', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'rinnet', token: card })
    });
    const bindData = await bindRes.json();

    // Re-sync existing RinNET source — must reuse knownUserId without re-hitting AimeDB :22345!
    const syncRes = await fetch('/api/sources/' + encodeURIComponent(bindData.sourceId) + '/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}'
    });
    const syncData = await syncRes.json();
    const trophiesRes = await (await fetch('/api/sources/' + encodeURIComponent(bindData.sourceId) + '/trophies')).json();
    return { bindStatus: bindRes.status, syncStatus: syncRes.status, sourceId: bindData.sourceId, scores: syncData.scores, recents: syncData.recents, player: syncData.player, trophies: trophiesRes.trophies };
  }, { card: RIN_CARD });

  assert.equal(rinResult.bindStatus, 200);
  assert.equal(rinResult.syncStatus, 200);
  assert.equal(hitStats.aime, 1, 'Re-syncing an existing RinNET source must skip AimeDB :22345 TCP round-trip');
  assert.equal(hitStats.music, 2, 'Both initial bind and re-sync must fetch latest music scores');
  assert.equal(rinResult.scores.length, 6, 'All 3 unplayed scoreMax=0 unlock rows must be stripped');

  const byId = Object.fromEntries(rinResult.scores.map(s => [s.id, s]));
  assert.equal(byId[317].full_combo, null, 'isAllJustice:"false" on SSS (1,007,772) MUST NOT become alljustice');
  assert.equal(byId[63].full_combo, null, 'isAllJustice:"false" on SS+ (1,006,512) MUST NOT become alljustice');
  assert.equal(byId[45].full_combo, 'fullcombo', 'isFullCombo:"true" must parse to fullcombo');
  assert.equal(byId[45].full_chain, 'fullchain2', 'fullChain:"1" must parse to gold fullchain2');
  assert.equal(byId[47].full_combo, 'alljustice', 'isAllJustice:"true" with >=1,000,000 must parse to alljustice');
  assert.equal(byId[47].full_chain, 'fullchain', 'fullChain:"2" must parse to platinum fullchain');
  assert.equal(byId[48].full_combo, 'alljusticecritical', '1,010,000 must parse to alljusticecritical');
  assert.equal(byId[51].full_combo, 'fullcombo', 'Sub-1,000,000 score cannot physically be alljustice; falls back to fullcombo');
  assert.equal(rinResult.recents[0]?.full_combo, null, 'Recent playlog with isAllJustice:"false" must have null full_combo');
  assert.equal(rinResult.player?.trophy?.art, 'trophy-8774', 'Legend of AMAZON (8774) must carry bundled trophy-8774 art');
  assert.equal(rinResult.trophies.some(t => t.id === 8773), false, 'isValid:"false" trophy must not be imported');
  assert.equal(rinResult.trophies.some(t => t.id === 8774), true, 'isValid:"true" trophy must be imported');

  // ==========================================================================
  // 1b. RinNET Single-Song Leaderboard Inclusion + CN Overall Board Isolation + Batch Resync
  // ==========================================================================
  // Corrupt the stored RinNET score & wipe leaderboard_charts107 to verify batch resync heals & re-indexes it!
  await server.DB.prepare("UPDATE sources SET payload = json_set(payload, '$.scores[0].full_combo', 'alljustice') WHERE id = ?").bind(rinResult.sourceId).run();
  await server.DB.prepare('DELETE FROM leaderboard_charts107 WHERE source_id = ?').bind(rinResult.sourceId).run();

  const maintRes = await fetch(`${server.url}/api/admin/console/resync-rinnet`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-admin-token': ADMIN_TOK, Origin: new URL(server.url).origin },
    body: '{}'
  });
  assert.equal(maintRes.status, 200);
  const maintJson = await maintRes.json();
  assert.equal(maintJson.ok, true);
  assert.equal(maintJson.succeeded, 1, 'Batch RinNET resync must re-sync bound RinNET source');

  const healedRow = await server.DB.prepare('SELECT payload FROM sources WHERE id = ?').bind(rinResult.sourceId).first();
  const healed317 = JSON.parse(healedRow.payload).scores.find(s => s.id === 317);
  assert.equal(healed317?.full_combo, null, 'Batch RinNET resync must heal false-positive ALL JUSTICE back to null');

  const lbCheck = await page.evaluate(async () => {
    const songLb = await (await fetch('/api/leaderboard?type=song&songId=317&difficulty=3')).json();
    const opLb = await (await fetch('/api/leaderboard?type=op')).json();
    const pctLb = await (await fetch('/api/leaderboard?type=op&sort=pct')).json();
    const rtLb = await (await fetch('/api/leaderboard?type=rating')).json();
    const chLb = await (await fetch('/api/leaderboard?type=character')).json();
    return { songLb, opLb, pctLb, rtLb, chLb };
  });
  assert.ok(lbCheck.songLb.rows.some(r => r.name === 'RinStringBoolFix' && r.score === 1007772), 'RinNET player must enter Single-Song Leaderboard');
  assert.equal(lbCheck.songLb.myStatus?.status, 'ranked', 'RinNET player must see ranked myStatus on Single-Song Leaderboard');
  assert.equal(lbCheck.opLb.rows.some(r => r.name === 'RinStringBoolFix'), false, 'RinNET-only player must not enter CN Total OP board');
  assert.equal(lbCheck.pctLb.rows.some(r => r.name === 'RinStringBoolFix'), false, 'RinNET-only player must not enter CN OP% board');
  assert.equal(lbCheck.rtLb.rows.some(r => r.name === 'RinStringBoolFix'), false, 'RinNET-only player must not enter CN Rating board');
  assert.equal(lbCheck.chLb.rows.some(r => r.name === 'RinStringBoolFix'), false, 'RinNET-only player must not enter CN Character board');

  // Multi-source coexistence: add a verified CN LXNS source to the SAME user while active_source_id stays on RinNET!
  const rinUserRow = await server.DB.prepare('SELECT user_id FROM sources WHERE id = ?').bind(rinResult.sourceId).first();
  const lxnsCoSrcId = 'lxns-coexist-307';
  const nowCo = Date.now();
  await server.DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,summary_meta,synced_at,sample_eligible,source_tag) VALUES(?,?,'lxns','personal','998877665544','',?,?,?,?,'1','cn_arcade')")
    .bind(
      lxnsCoSrcId,
      rinUserRow.user_id,
      JSON.stringify({ player: { name: 'CnMainPlayer', rating: 16.85 }, scores: [{ id: 63, level_index: 3, score: 1008100, full_combo: null }] }),
      '{}',
      JSON.stringify({ player: { name: 'CnMainPlayer', rating: 16.85, rating_possession: 'gold' }, partial: false, cnOp: 98500, cnOpMax: 140000, cnOpPct: 70.35, cnRating: 16.85, earnedBoard: 'gold' }),
      nowCo
    ).run();
  await server.DB.prepare("INSERT INTO leaderboard_charts107(source_id,song_id,difficulty,score,lamp) VALUES(?,63,3,1008100,'')").bind(lxnsCoSrcId).run();
  await server.DB.prepare('INSERT INTO leaderboard_indexed107(source_id,synced_at) VALUES(?,?)').bind(lxnsCoSrcId, nowCo).run();
  // Flush snapshot cache so roster rebuilds with both sources (active_source_id is still rinResult.sourceId!)
  await fetch(`${server.url}/api/admin/console/resync-rinnet`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-admin-token': ADMIN_TOK, Origin: new URL(server.url).origin },
    body: '{}'
  });
  const coexistLb = await page.evaluate(async () => {
    const opLb = await (await fetch('/api/leaderboard?type=op')).json();
    const rtLb = await (await fetch('/api/leaderboard?type=rating')).json();
    const song317 = await (await fetch('/api/leaderboard?type=song&songId=317&difficulty=3')).json();
    return { opRows: opLb.rows, rtRows: rtLb.rows, songRows: song317.rows };
  });
  assert.ok(coexistLb.opRows.some(r => r.name === 'CnMainPlayer'), 'Multi-source user with active RinNET tab must STILL stay ranked on CN OP board via their CN source');
  assert.ok(coexistLb.rtRows.some(r => r.name === 'CnMainPlayer'), 'Multi-source user with active RinNET tab must STILL stay ranked on CN Rating board via their CN source');
  assert.ok(coexistLb.songRows.some(r => r.name === 'RinStringBoolFix' && r.score === 1007772), 'Multi-source user with active RinNET tab must rank on Single-Song Leaderboard with their RinNET score');
  // Clean up test CN source before proceeding to section 2
  await server.DB.prepare('DELETE FROM leaderboard_charts107 WHERE source_id = ?').bind(lxnsCoSrcId).run();
  await server.DB.prepare('DELETE FROM sources WHERE id = ?').bind(lxnsCoSrcId).run();

  // ==========================================================================
  // 2. ALL 66 Version Trophies Borderless Contour-Only VFX Verification
  // ==========================================================================
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('#profilePage .player-home .trophy-stack297', { timeout: 15000 });

  // The effect follows the plate's outline: every visible layer behind the image is clipped by the image
  // itself (--ver-mask), so no rectangular box can show. The image keeps an outline rim.
  await page.evaluate(() => {
    window.titleEffectProblems = fx => {
      const problems = [], masked = cs => (cs.maskImage || cs.webkitMaskImage || '').includes('url(');
      const aura = fx?.querySelector('.ver-fx-aura108'), img = fx?.querySelector('.ver-fx-body108 img');
      if (!fx || !img) return ['no effect plate'];
      const auraCs = aura && getComputedStyle(aura), rim = getComputedStyle(fx, '::before');
      if (auraCs && Number(auraCs.opacity) !== 0 && !masked(auraCs)) problems.push(`unclipped aura opacity=${auraCs.opacity}`);
      const hasRim = rim.content !== 'none' && rim.display !== 'none' && Number(rim.opacity) !== 0;
      if (hasRim && !masked(rim)) problems.push('unclipped rim');
      if (!hasRim && !getComputedStyle(img).filter.includes('drop-shadow')) problems.push('no outline rim');
      return problems;
    };
  });
  const all66Audit = await page.evaluate(async () => {
    const baseTrophies = Array.isArray(trophyData) ? trophyData.filter(t => /^(?:Spirit|Tribute|Legend)\s+of\s+/i.test(t?.name || '')) : [];
    const jpExtra = [
      { id: 9715, name: 'Spirit of X-VERSE', color: 'image', art: 'trophy-9715' },
      { id: 9716, name: 'Tribute of X-VERSE', color: 'image', art: 'trophy-9716' },
      { id: 9717, name: 'Legend of X-VERSE', color: 'image', art: 'trophy-9717' },
      { id: 10510, name: 'Spirit of X-VERSE-X', color: 'image', art: 'trophy-10510' },
      { id: 10511, name: 'Tribute of X-VERSE-X', color: 'image', art: 'trophy-10511' },
      { id: 10512, name: 'Legend of X-VERSE-X', color: 'image', art: 'trophy-10512' }
    ].filter(x => !baseTrophies.some(b => Number(b.id) === x.id));
    const trophies = [...baseTrophies, ...jpExtra];
    const bad = [];
    const stage = document.createElement('div');
    stage.className = 'equipped-trophy top-trophy trophy-stack297 is-count-3';
    document.querySelector('#profilePage .player-home').appendChild(stage);

    for (const t of trophies) {
      stage.innerHTML = `<div class="trophy-slot297 is-primary">${renderTrophyPlate(t, false)}</div>`;
      const slot = stage.querySelector('.trophy-slot297');
      const fx = stage.querySelector('.ver-trophy-fx108');
      const slotCs = getComputedStyle(slot);
      const fxCs = getComputedStyle(fx);
      if (slotCs.overflow !== 'visible') bad.push({ id: t.id, name: t.name, err: 'slot overflow=' + slotCs.overflow });
      if (fxCs.backgroundColor !== 'rgba(0, 0, 0, 0)' || fxCs.borderTopWidth !== '0px' || fxCs.boxShadow !== 'none') {
        bad.push({ id: t.id, name: t.name, err: 'fx box styling present' });
      }
      for (const err of titleEffectProblems(fx)) bad.push({ id: t.id, name: t.name, err });
    }
    stage.remove();
    return { count: trophies.length, bad };
  });
  assert.equal(all66Audit.count, 66, `Expected all 66 official version trophies (got ${all66Audit.count})`);
  assert.deepEqual(all66Audit.bad, [], `All 66 version trophies must have zero rectangular box and pure contour glow`);

  // Check mobile (375x812 & 320x568) AND lowmotion — zero rectangular aura box & zero horizontal overflow!
  for (const [vw, vh] of [[320, 568], [375, 812], [812, 375], [768, 1024], [1024, 768], [1440, 900]]) {
    await page.setViewportSize({ width: vw, height: vh });
    const mobCheck = await page.evaluate(async () => {
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const stack = document.querySelector('#profilePage .player-home .trophy-stack297');
      return {
        stackOv: stack ? (stack.scrollWidth - stack.clientWidth) : 0,
        docOv: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        effect: titleEffectProblems(stack?.querySelector('.ver-trophy-fx108'))
      };
    });
    assert.ok(mobCheck.stackOv <= 1, `Trophy stack overflow at ${vw}x${vh}: ${mobCheck.stackOv}px`);
    assert.ok(mobCheck.docOv <= 1, `Document overflow at ${vw}x${vh}: ${mobCheck.docOv}px`);
    assert.deepEqual(mobCheck.effect, [], `Version trophy effect follows the plate outline at ${vw}x${vh}`);
  }
  await page.setViewportSize({ width: 1440, height: 900 });

  // ==========================================================================
  // 3. MuNET SDHD Full JSON Export Import + Legacy JSON Format Compatibility
  // ==========================================================================
  const munetFixture = {
    gameId: 'SDHD',
    userData: {
      userName: 'ＭｕＮＥＴ☆ＴＥＳＴ',
      level: 66,
      reincarnationNum: 6,
      playerRating: 1715,
      highestRating: 1715,
      overPowerPoint: 11625681,
      overPowerRate: 9799,
      playCount: 4880,
      lastPlayDate: '2026-12-12T12:53:35Z',
      characterId: 11300,
      charaIllustId: 11300,
      trophyId: 8773, // Tribute of AMAZON
      trophyIdSub1: 0,
      trophyIdSub2: 0,
      classEmblemBase: 4,
      classEmblemMedal: 5,
      avatarWear: 1100001,
      avatarHead: 3200201
    },
    userCharacterList: [
      { characterId: 11300, assignIllust: 11300, level: 55, playCount: 120 }
    ],
    userItemList: [
      { itemKind: 3, itemId: 8773, stock: 1, isValid: true },
      { itemKind: 3, itemId: 8772, stock: 1, isValid: true },
      { itemKind: 1, itemId: 99999, stock: 1, isValid: true } // non-trophy itemKind=1 must be ignored
    ],
    userMusicDetailList: [
      // JP-only chart (18 = 千本桜) + MATE chart (2846) -> triggers automatic JP MATE catalog resolution!
      { musicId: 18, level: 3, playCount: 2, scoreMax: 1009100, fullChain: 0, scoreRank: 13, theoryCount: 0, isFullCombo: true, isAllJustice: false, isSuccess: 1, isLock: false },
      { musicId: 2846, level: 3, playCount: 1, scoreMax: 1008580, fullChain: 0, scoreRank: 5, theoryCount: 0, isFullCombo: false, isAllJustice: false, isSuccess: 1, isLock: false },
      // Regular CN/JP chart with AJ & FullChain
      { musicId: 317, level: 3, playCount: 4, scoreMax: 1009650, fullChain: 2, scoreRank: 13, theoryCount: 0, isFullCombo: true, isAllJustice: true, isSuccess: 3, isLock: false },
      // Official >=8000 WORLD'S END chart
      { musicId: 8300, level: 5, playCount: 1, scoreMax: 1008954, fullChain: 0, scoreRank: 5, theoryCount: 0, isFullCombo: true, isAllJustice: false, isSuccess: 1, isLock: false },
      // Unplayed 0-score stub -> skipped
      { musicId: 63, level: 2, playCount: 0, scoreMax: 0, fullChain: 0, scoreRank: 0, theoryCount: 0, isFullCombo: false, isAllJustice: false, isSuccess: 0, isLock: false }
    ],
    userPlaylogList: [
      { playDate: '2026-09-20T10:22:00Z', userPlayDate: '2026-09-20T10:22:00Z', musicId: 317, level: 3, track: 1, score: 1009650, fullChainKind: 2, isFullCombo: true, isAllJustice: true, isNewRecord: true, isClear: true },
      { playDate: '2026-09-29T13:37:00Z', userPlayDate: '2026-09-29T13:37:00Z', musicId: 2846, level: 3, track: 2, score: 1008580, fullChainKind: 0, isFullCombo: false, isAllJustice: false, isNewRecord: false, isClear: true }
    ]
  };

  await page.evaluate(async (jsonStr) => {
    const f = new File([jsonStr], 'chunithm_munet_export.json', { type: 'application/json' });
    await importScoreJSON(f, jsonStr);
  }, JSON.stringify(munetFixture));

  // A file with plays has a preview of its own. Kept apart, it is a profile like any other file.
  await page.locator('#playImportDialog [data-target]').selectOption('new');
  await page.locator('#playImportDialog [data-confirm]:not([disabled])').click();
  await page.waitForFunction(() => !document.querySelector('#playImportDialog')?.open, null, { timeout: 15000 });
  const showFile = page.locator('#fileImportReceipt [data-view]');
  if (await showFile.count()) await showFile.click();
  await page.waitForFunction(() => current?.meta?.provider === 'JSON 导入', null, { timeout: 15000 });

  const munetState = await page.evaluate(async () => {
    const srcRes = await (await fetch('/api/sources/' + encodeURIComponent(current.sourceId))).json();
    const trRes = await (await fetch('/api/sources/' + encodeURIComponent(current.sourceId) + '/trophies')).json();
    const sess = await (await fetch('/api/session')).json();
    return {
      provider: srcRes.meta?.provider,
      region: srcRes.jsonCatalog,
      scoreCount: srcRes.scores?.length,
      weScore: srcRes.scores?.find(s => s.id === 8300 && s.level_index === 5),
      jpScore: srcRes.scores?.find(s => s.id === 2846 && s.level_index === 3),
      ajScore: srcRes.scores?.find(s => s.id === 317 && s.level_index === 3),
      recents: srcRes.recents,
      player: srcRes.player,
      characters: srcRes.characters,
      ownedTrophyIds: (trRes.trophies || []).map(t => t.id),
      penguinOutfit: sess.user?.preferences?.penguinOutfit
    };
  });

  assert.equal(munetState.provider, 'JSON 导入');
  assert.ok(munetState.region === 'jp' || munetState.region === 'jp_all', `MuNET export with JP MATE songs must resolve to JP catalog (got ${munetState.region})`);
  assert.equal(munetState.scoreCount, 4, 'MuNET export must import JP-only + MATE + regular + WE>=8000 while skipping 0-score stub');
  assert.equal(munetState.jpScore?.score, 1008580);
  assert.equal(munetState.jpScore?.full_combo, null);
  assert.equal(munetState.ajScore?.full_combo, 'alljustice');
  assert.equal(munetState.ajScore?.full_chain, 'fullchain2');
  assert.equal(munetState.weScore?.score, 1008954);
  assert.equal(munetState.weScore?.full_combo, 'fullcombo');
  assert.equal(munetState.recents?.length, 2, 'MuNET userPlaylogList must import as recent plays');
  assert.equal(munetState.recents[0]?.id, 2846, 'MuNET userPlaylogList must be sorted newest-first (2026-09-29 before 2026-09-20)');
  assert.equal(munetState.player?.name, 'ＭｕＮＥＴ☆ＴＥＳＴ');
  assert.equal(munetState.player?.level, 66);
  assert.equal(munetState.player?.reborn_count, 6);
  assert.equal(munetState.player?.total_play_count, 4880);
  assert.equal(munetState.player?.over_power, 116256.81);
  assert.equal(munetState.player?.over_power_progress, 97.99);
  assert.equal(munetState.player?.net?.lastPlay, '2026-12-12T12:53:35Z');
  assert.equal(munetState.player?.trophy?.id, 8773, 'MuNET userData.trophyId=8773 must resolve to Tribute of AMAZON');
  assert.equal(munetState.player?.trophy?.art, 'trophy-8773');
  assert.deepEqual(munetState.player?.class_emblem, { base: 4, medal: 5 });
  assert.equal(munetState.player?.character?.id, 11300);
  assert.equal(munetState.player?.character?.level, 55);
  assert.ok(munetState.ownedTrophyIds.includes(8773) && munetState.ownedTrophyIds.includes(8772), 'MuNET userItemList trophies must be saved');
  assert.equal(munetState.ownedTrophyIds.includes(99999), false, 'Non-trophy itemKind=1 must not enter source_trophies109');
  assert.equal(munetState.penguinOutfit?.head, 3200201, 'MuNET userData avatar parts must sync penguin outfit');

  // Verify legacy JSON format ({ player, scores }) STILL imports 100% cleanly!
  const legacyJson = JSON.stringify({
    player: { name: 'LegacyFormatOK', level: 15 },
    scores: [
      { id: 317, level_index: 3, score: 1009123, full_combo: 'alljustice', full_chain: 'fullchain' }
    ]
  });
  await page.evaluate(async (jsonStr) => {
    const f = new File([jsonStr], 'legacy_scores.json', { type: 'application/json' });
    await importScoreJSON(f, jsonStr);
  }, legacyJson);
  await page.waitForSelector('#importReviewDialog[open] #confirmFileImport:not([disabled])', { timeout: 15000 });
  await page.selectOption('#importTarget', ''); // Create new file source
  await page.waitForSelector('#importReviewDialog[open] #confirmFileImport:not([disabled])', { timeout: 10000 });
  await page.click('#confirmFileImport');
  await page.waitForFunction(() => !document.querySelector('#importReviewDialog')?.open, null, { timeout: 15000 });
  const legacyCheck = await page.evaluate(() => ({
    name: current?.player?.name,
    len: current?.scores?.length,
    sc: current?.scores?.[0]?.score,
    fc: current?.scores?.[0]?.full_combo
  }));
  assert.deepEqual(legacyCheck, { name: 'LegacyFormatOK', len: 1, sc: 1009123, fc: 'alljustice' });

  // ==========================================================================
  // 4. Tier List: JP Level 16, Micro-Drag Delete (×) Fix & Multi-Viewport Bar
  // ==========================================================================
  await page.evaluate(() => { window.DeepChuniArcade151.openArcadeHub('tierlist'); });
  await page.waitForSelector('#arcadeHubDialog151[open] #tlImportRegion304', { timeout: 15000 });

  await page.selectOption('#tlImportRegion304', 'jp');
  await page.selectOption('#tlImportDiff304', '3');
  await page.waitForFunction(() => {
    const sel = document.getElementById('tlImportLvSel151');
    return sel && !sel.disabled && [...sel.options].some(o => o.value === '16');
  }, null, { timeout: 15000 });

  const jpLvInfo = await page.evaluate(() => {
    const opts = [...document.getElementById('tlImportLvSel151').options].map(o => o.value);
    return { opts, idx16: opts.indexOf('16'), idx15p: opts.indexOf('15+') };
  });
  assert.ok(jpLvInfo.idx16 >= 0, 'JP Tier List level selector must include Level 16');
  assert.ok(jpLvInfo.idx16 < jpLvInfo.idx15p, 'Level 16 must sort above Level 15+');

  await page.selectOption('#tlImportLvSel151', '16');
  await page.click('#tlImportBatchBtn304');

  const imported16 = await page.evaluate(() => {
    const dock = JSON.parse(localStorage.getItem('chuni-tierlist-draft151') || '{}').dock || [];
    return { count: dock.length, all16: dock.every(x => x.level === '16') };
  });
  assert.ok(imported16.count >= 1, `Expected JP MASTER 16 charts to be imported (got ${imported16.count})`);
  assert.equal(imported16.all16, true, 'All imported JP Level 16 charts must have level="16"');

  // Move 2 charts into Tier row t1 so we can test BOTH micro-drag click AND exact click on `.tl151-del` (×)!
  await page.locator('.tl151-dock-panel .tl151-tile').first().click();
  await page.click('.tl151-dropzone[data-tl-drop="t1"]');
  if (imported16.count < 2) {
    await page.selectOption('#tlImportLvSel151', '15+');
    await page.click('#tlImportBatchBtn304');
  }
  await page.locator('.tl151-dock-panel .tl151-tile').first().click();
  await page.click('.tl151-dropzone[data-tl-drop="t1"]');

  const beforeDelCount = await page.evaluate(() => JSON.parse(localStorage.getItem('chuni-tierlist-draft151')).tiers[0].items.length);
  assert.equal(beforeDelCount, 2, 'Tier row t1 must have 2 charts before delete tests');

  // A) Simulate real user click with 6px mouse movement on `.tl151-del` (previously hijacked by HTML5 draggable!)
  const firstTileBox = await page.locator('.tl151-row .tl151-tile').first().boundingBox();
  await page.mouse.move(firstTileBox.x + 12, firstTileBox.y + 12);
  const delBox1 = await page.locator('.tl151-row .tl151-del').first().boundingBox();
  await page.mouse.move(delBox1.x + delBox1.width / 2, delBox1.y + delBox1.height / 2);
  await page.mouse.down();
  await page.mouse.move(delBox1.x + delBox1.width / 2 + 6, delBox1.y + delBox1.height / 2 + 4);
  await page.mouse.up();

  const afterMicroDragDel = await page.evaluate(() => JSON.parse(localStorage.getItem('chuni-tierlist-draft151')).tiers[0].items.length);
  assert.equal(afterMicroDragDel, 1, 'Clicking × with slight mouse movement MUST remove the chart instead of starting a drag');

  // B) Select remaining tile (yellow outline) and click its × button
  await page.locator('.tl151-row .tl151-tile').first().click();
  const delBox2 = await page.locator('.tl151-row .tl151-del').first().boundingBox();
  await page.mouse.click(delBox2.x + delBox2.width / 2, delBox2.y + delBox2.height / 2);
  const afterSelectedDel = await page.evaluate(() => JSON.parse(localStorage.getItem('chuni-tierlist-draft151')).tiers[0].items.length);
  assert.equal(afterSelectedDel, 0, 'Clicking × on a selected tile MUST remove the chart completely');

  // C) Verify control height alignment & zero overflow across all 6 viewports!
  const heightParity = await page.evaluate(() => {
    const r = document.getElementById('tlImportRegion304').getBoundingClientRect();
    const d = document.getElementById('tlImportDiff304').getBoundingClientRect();
    const l = document.getElementById('tlImportLvSel151').getBoundingClientRect();
    const b = document.getElementById('tlImportBatchBtn304').getBoundingClientRect();
    return { rh: Math.round(r.height), dh: Math.round(d.height), lh: Math.round(l.height), bh: Math.round(b.height) };
  });
  assert.equal(heightParity.rh, heightParity.bh, `Select height (${heightParity.rh}) must match CTA button height (${heightParity.bh})`);
  assert.equal(heightParity.dh, heightParity.bh);
  assert.equal(heightParity.lh, heightParity.bh);

  for (const [vw, vh] of [[320, 568], [375, 812], [812, 375], [768, 1024], [1024, 768], [1440, 900]]) {
    await page.setViewportSize({ width: vw, height: vh });
    const ov = await page.evaluate(() => {
      const dlg = document.getElementById('arcadeHubDialog151');
      const bar = document.querySelector('.tl304-import-bar');
      return {
        dlgOv: dlg.scrollWidth - dlg.clientWidth,
        barOv: bar.scrollWidth - bar.clientWidth
      };
    });
    assert.ok(ov.dlgOv <= 1 && ov.barOv <= 1, `Tier List dialog/bar overflow at ${vw}x${vh}: ${JSON.stringify(ov)}`);
  }

  assert.deepEqual(pageErrors, [], `Unexpected page errors: ${pageErrors.join('; ')}`);
  await context.close();
  console.log('PASS munet-rinnet-trophy-tierlist-browser: RinNET lamp/speed fix, all 66 borderless version trophies, MuNET + legacy JSON import, and Tier List × delete + JP Lv16 verified!');
} finally {
  await browser.close();
  await server.close();
  await new Promise(resolve => mockRinServer.close(resolve));
  globalThis.__dcTcpConnect = prevTcpHook;
}
