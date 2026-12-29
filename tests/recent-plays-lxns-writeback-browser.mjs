import {showSources} from './server-view-page.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';
import { lxnsFixture79 } from './lxns79-fixture.mjs';
import playerApp from '../worker/index.js';

const SHOT_DIR = process.env.RECENTS_SHOT_DIR || '';
if (SHOT_DIR) fs.mkdirSync(SHOT_DIR, { recursive: true });
const snap = async (target, name) => {
  if (!SHOT_DIR) return;
  await target.screenshot({ path: SHOT_DIR + '/' + name });
};

const catalog = JSON.parse(fs.readFileSync(new URL('../src/catalog-24000.json', import.meta.url), 'utf8'));
const stdSong1 = catalog.songs.find(s => s.id < 8000 && s.difficulties?.some(d => d.difficulty === 3));
const stdSong2 = catalog.songs.find(s => s.id < 8000 && s.id !== stdSong1.id && s.difficulties?.some(d => d.difficulty === 3));
assert.ok(stdSong1 && stdSong2, 'need 2 standard songs with MASTER');

const HOME_HTML = `<!doctype html><html><body>
  <div class="player_name_in">连奏直连测试</div>
  <div class="player_lv">42</div>
  <div class="player_rating_num_block">
    <img src="rating_rainbow_1.png"><img src="rating_rainbow_6.png"><img src="rating_rainbow_period.png"><img src="rating_rainbow_5.png"><img src="rating_rainbow_0.png">
  </div>
</body></html>`;

const PLAYER_DATA_HTML = `<!doctype html><html><body>
  <div class="player_name_in">连奏直连测试</div>
  <div class="user_data_play_count"><div class="user_data_text">128</div></div>
  <div class="player_lastplaydate_text">2026/12/12 20:20</div>
</body></html>`;

const FRIEND_HTML = `<!doctype html><html><body><div class="user_data_friend_code">123456789012345</div></body></html>`;

const MASTER_HTML = `<!doctype html><html><body>
  <div class="musiclist_box bg_master">
    <form><input type="hidden" name="idx" value="${stdSong1.id}">
      <div class="music_title">${stdSong1.title}</div>
      <div class="play_musicdata_highscore"><span>1,009,400</span></div>
      <div class="play_musicdata_icon"><img src="icon_alljustice.png"><img src="icon_fullchain2.png"></div>
    </form>
  </div>
  <div class="musiclist_box bg_master">
    <form><input type="hidden" name="idx" value="${stdSong2.id}">
      <div class="music_title">${stdSong2.title}</div>
      <div class="play_musicdata_highscore"><span>1,008,100</span></div>
      <div class="play_musicdata_icon"><img src="icon_fullcombo.png"></div>
    </form>
  </div>
</body></html>`;

// Playlog intentionally contains 2 plays of stdSong1 MASTER with DIFFERENT scores + 1 play of stdSong2 MASTER
const PLAYLOG_HTML = `<!doctype html><html><body>
  <div class="frame02 w400">
    <div class="play_datalist_date">2026/12/12 20:20</div>
    <div class="play_track_block">
      <div class="play_track_text">TRACK 3</div>
      <div class="play_track_result"><img src="images/musiclevel_master.png"></div>
    </div>
    <div class="play_musicdata_block">
      <div class="play_musicdata_title">${stdSong1.title}</div>
      <div class="play_musicdata_score_text">1,009,400</div>
      <div class="play_musicdata_icon"><img src="icon_clear.png"><img src="icon_alljustice.png"><img src="icon_fullchain2.png"></div>
    </div>
  </div>
  <div class="frame02 w400">
    <div class="play_datalist_date">2026/12/12 20:15</div>
    <div class="play_track_block">
      <div class="play_track_text">TRACK 2</div>
      <div class="play_track_result"><img src="images/musiclevel_master.png"></div>
    </div>
    <div class="play_musicdata_block">
      <div class="play_musicdata_title">${stdSong1.title}</div>
      <div class="play_musicdata_score_text">1,007,600</div>
      <div class="play_musicdata_icon"><img src="icon_clear.png"><img src="icon_fullcombo.png"></div>
    </div>
  </div>
  <div class="frame02 w400">
    <div class="play_datalist_date">2026/12/12 20:10</div>
    <div class="play_track_block">
      <div class="play_track_text">TRACK 1</div>
      <div class="play_track_result"><img src="images/musiclevel_master.png"></div>
    </div>
    <div class="play_musicdata_block">
      <div class="play_musicdata_title">${stdSong2.title}</div>
      <div class="play_musicdata_score_text">1,008,100</div>
      <div class="play_musicdata_icon"><img src="icon_clear.png"><img src="icon_fullcombo.png"></div>
    </div>
  </div>
</body></html>`;

async function main() {
  const fixture = await lxnsFixture79();
  const baseFetch = globalThis.fetch;
  const lxnsWrites = { scores: [], html: [], devRecentsHits: 0 };
  let devRecentsStatus = 200;

  globalThis.fetch = async (input, init = {}) => {
    const u = new URL(typeof input === 'string' ? input : input.url);
    if (u.origin === 'https://maimai.lxns.net') {
      // Simulate real LXNS behavior: /user/chunithm/player/recents returns 404, developer endpoint returns recents with duplicates
      if (u.pathname === '/api/v0/user/chunithm/player/recents') {
        return Response.json({ success: false, code: 404, message: 'Not Found' }, { status: 404 });
      }
      if (u.pathname === '/api/v0/chunithm/player/123456789012345/recents') {
        lxnsWrites.devRecentsHits++;
        if (devRecentsStatus !== 200) {
          return Response.json({ success: false, code: devRecentsStatus, message: 'forbidden' }, { status: devRecentsStatus });
        }
        return Response.json({
          success: true,
          code: 200,
          data: [
            { id: stdSong1.id, song_name: stdSong1.title, level_index: 3, score: 1009500, full_combo: 'alljustice', play_time: '2026-12-12T12:20:00Z' },
            { id: stdSong1.id, song_name: stdSong1.title, level_index: 3, score: 1008200, full_combo: 'fullcombo', play_time: '2026-12-12T12:15:00Z' }
          ]
        });
      }
      if (u.pathname === '/api/v0/oauth/token') {
        const res = await baseFetch(input, init);
        const body = await res.json();
        const requestedScope = fixture.auth?.get('scope') || 'openid profile read_player';
        body.scope = requestedScope;
        return Response.json(body, { status: res.status });
      }
      if (u.pathname === '/api/v0/user/chunithm/player/scores' && (init.method || 'GET').toUpperCase() === 'POST') {
        const auth = new Headers(init.headers).get('Authorization') || new Headers(init.headers).get('X-User-Token');
        assert.ok(auth, 'LXNS score write-back must carry credentials');
        const parsed = JSON.parse(String(init.body || '{}'));
        lxnsWrites.scores.push(parsed.scores || []);
        return Response.json({ success: true, code: 200, data: [] });
      }
      if (u.pathname === '/api/v0/user/chunithm/player/html' && (init.method || 'GET').toUpperCase() === 'POST') {
        lxnsWrites.html.push(String(init.body || ''));
        return Response.json({ success: true, code: 200, data: [] });
      }
    }
    return baseFetch(input, init);
  };

  const server = await previewServer({
    app: playerApp,
    overrides: {
      LXNS_CLIENT_ID: fixture.clientId,
      LXNS_CLIENT_SECRET: fixture.secret,
      LXNS_DEVELOPER_TOKEN: fixture.developer
    }
  });

  try {
    // 1. Register user
    const reg = await fetch(server.url + '/api/auth/register', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: server.url },
      body: JSON.stringify({ username: 'recents_wb_user', password: 'StrongPassword12345', displayName: '最近游玩测试员' })
    });
    assert.ok(reg.status === 200 || reg.status === 201, 'register must succeed');
    const sessTok = (reg.headers.get('set-cookie') || '').match(/chuni_session=([^;]+)/)?.[1];
    assert.ok(sessTok);
    const cookie = 'chuni_session=' + sessTok;
    const hdr = { cookie, origin: server.url };

    // 2. Link LXNS via read-only OAuth and verify developer fallback fetches duplicate recents!
    const startRO = await fetch(server.url + '/api/oauth/lxns/start', {
      method: 'POST',
      headers: { ...hdr, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ intent: 'link' })
    });
    assert.equal(startRO.status, 200);
    const flowRO = (startRO.headers.get('set-cookie') || '').split(';')[0];
    const roData = await startRO.json();
    const roAuthUrl = new URL(roData.authorizationUrl);
    assert.equal(roAuthUrl.searchParams.get('scope'), 'openid profile read_player');
    fixture.auth = roAuthUrl.searchParams;

    const cbRO = await fetch(server.url + '/oauth/lxns/callback?' + new URLSearchParams({
      state: roAuthUrl.searchParams.get('state'),
      code: 'code-ro-1'
    }), { headers: { cookie: cookie + '; ' + flowRO }, redirect: 'manual' });
    assert.equal(cbRO.status, 303);
    const lxnsSourceId = new URL(cbRO.headers.get('location')).searchParams.get('source');
    assert.ok(lxnsSourceId, 'must link lxns source');
    assert.ok(lxnsWrites.devRecentsHits >= 1, 'must fall back to developer /recents when user /recents is 404');

    const lxnsSrcRes = await fetch(server.url + '/api/sources/' + lxnsSourceId, { headers: hdr });
    assert.equal(lxnsSrcRes.status, 200);
    const lxnsPayload = await lxnsSrcRes.json();
    assert.equal(lxnsPayload.recents.length, 2, 'LXNS recents must preserve duplicate song+chart plays');
    assert.equal(lxnsPayload.recents[0].score, 1009500);
    assert.equal(lxnsPayload.recents[1].score, 1008200);

    // 3. Direct Sync status with read-only OAuth should report needsWriteAuth = true
    const st1 = await (await fetch(server.url + '/api/direct-sync/status', { headers: hdr })).json();
    assert.equal(st1.lxnsWriteBack.bound, true);
    assert.equal(st1.lxnsWriteBack.ready, false);
    assert.equal(st1.lxnsWriteBack.needsWriteAuth, true);

    // Pushing direct sync with syncWriteLxns=true before write authorization skips gracefully
    const pushBeforeWrite = await (await fetch(server.url + '/api/direct-sync/push', {
      method: 'POST',
      headers: { ...hdr, 'content-type': 'application/json' },
      body: JSON.stringify({
        mode: 'direct-html',
        region: 'cn',
        syncWriteLxns: true,
        html: { home: HOME_HTML, playerData: PLAYER_DATA_HTML, friendCode: FRIEND_HTML, master: MASTER_HTML, playlog: PLAYLOG_HTML }
      })
    })).json();
    assert.equal(pushBeforeWrite.ok, true, 'direct sync must still succeed even without write scope');
    assert.equal(pushBeforeWrite.recentsCount, 3, 'direct sync must parse all 3 playlog rows including duplicates');
    assert.equal(pushBeforeWrite.lxnsWriteBack.status, 'needs_write_scope');
    assert.equal(lxnsWrites.scores.length, 0);

    // 4. Upgrade OAuth with write: true
    const startW = await fetch(server.url + '/api/oauth/lxns/start', {
      method: 'POST',
      headers: { ...hdr, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ intent: 'link', write: true })
    });
    assert.equal(startW.status, 200);
    const flowW = (startW.headers.get('set-cookie') || '').split(';')[0];
    const wData = await startW.json();
    const wAuthUrl = new URL(wData.authorizationUrl);
    assert.equal(wAuthUrl.searchParams.get('scope'), 'openid profile read_player write_player');
    fixture.auth = wAuthUrl.searchParams;

    const cbW = await fetch(server.url + '/oauth/lxns/callback?' + new URLSearchParams({
      state: wAuthUrl.searchParams.get('state'),
      code: 'code-write-1'
    }), { headers: { cookie: cookie + '; ' + flowW }, redirect: 'manual' });
    assert.equal(cbW.status, 303);
    assert.equal(new URL(cbW.headers.get('location')).searchParams.get('lxnsWriteReady'), '1');

    const st2 = await (await fetch(server.url + '/api/direct-sync/status', { headers: hdr })).json();
    assert.equal(st2.syncWriteLxns, true, 'write OAuth callback auto-enables syncWriteLxns');
    assert.equal(st2.lxnsWriteBack.ready, true);

    // 5. Anti-cross-account & non-CN guardrails
    const mismatchPush = await (await fetch(server.url + '/api/direct-sync/push', {
      method: 'POST',
      headers: { ...hdr, 'content-type': 'application/json' },
      body: JSON.stringify({
        mode: 'direct-html',
        region: 'cn',
        html: {
          home: HOME_HTML,
          friendCode: '<div class="user_data_friend_code">999999999999999</div>',
          master: MASTER_HTML
        }
      })
    })).json();
    assert.equal(mismatchPush.lxnsWriteBack.status, 'friend_code_mismatch');
    assert.equal(lxnsWrites.scores.length, 0, 'mismatch friend code must NOT write to LXNS');

    const jpPush = await (await fetch(server.url + '/api/direct-sync/push', {
      method: 'POST',
      headers: { ...hdr, 'content-type': 'application/json' },
      body: JSON.stringify({
        mode: 'direct-html',
        region: 'jp',
        html: { home: HOME_HTML, friendCode: FRIEND_HTML, master: MASTER_HTML }
      })
    })).json();
    assert.equal(jpPush.lxnsWriteBack.status, 'skipped_region');
    assert.equal(lxnsWrites.scores.length, 0, 'non-CN push must NOT write to LXNS');

    // 6. Real CN direct sync with matching friend code writes back scores + playerData + playlog!
    const okPush = await (await fetch(server.url + '/api/direct-sync/push', {
      method: 'POST',
      headers: { ...hdr, 'content-type': 'application/json' },
      body: JSON.stringify({
        mode: 'direct-html',
        region: 'cn',
        html: { home: HOME_HTML, playerData: PLAYER_DATA_HTML, friendCode: FRIEND_HTML, master: MASTER_HTML, playlog: PLAYLOG_HTML }
      })
    })).json();
    assert.equal(okPush.ok, true);
    assert.equal(okPush.recentsCount, 3);
    assert.equal(okPush.lxnsWriteBack.ok, true, JSON.stringify(okPush.lxnsWriteBack));
    assert.equal(okPush.lxnsWriteBack.uploadedScores, 2);
    assert.equal(okPush.lxnsWriteBack.uploadedPlayerData, true);
    assert.equal(okPush.lxnsWriteBack.uploadedPlaylog, true);
    assert.equal(lxnsWrites.scores.length, 1);
    assert.equal(lxnsWrites.html.length, 2);

    // Verify stored direct source recents preserve duplicates in exact order
    const directSrc = await (await fetch(server.url + '/api/sources/' + okPush.sourceId, { headers: hdr })).json();
    assert.equal(directSrc.recents.length, 3);
    assert.equal(directSrc.recents[0].id, stdSong1.id);
    assert.equal(directSrc.recents[0].score, 1009400);
    assert.equal(directSrc.recents[1].id, stdSong1.id);
    assert.equal(directSrc.recents[1].score, 1007600);
    assert.equal(directSrc.recents[2].id, stdSong2.id);
    assert.equal(directSrc.recents[2].score, 1008100);

    // 7. Browser UI verification: button order, duplicate chart rendering & per-play detail dialog, Direct Sync LXNS toggle, 6 viewports
    const browser = await chromium.launch({ channel: 'chrome', headless: true }).catch(() => chromium.launch({ headless: true }));
    try {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      await ctx.addCookies([{ name: 'chuni_session', value: sessTok, url: server.url }]);
      const page = await ctx.newPage();
      const pageErrors = [];
      page.on('pageerror', e => pageErrors.push(e.message));
      await page.goto(server.url + '/', { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => !document.body.classList.contains('app-loading'), { timeout: 20000 });
      await page.waitForSelector('nav.tabs [data-tab="records"]');
      await page.click('nav.tabs [data-tab="records"]');
      await page.waitForSelector('#recordsTools .record-segments button');

      // Check segment button order: 删除曲目 immediately followed by 最近游玩 (when deleted songs exist)
      const segButtons = await page.$$eval('#recordsTools .record-segments button', els =>
        els.map(e => ({ view: e.dataset.recordView, text: e.textContent.trim() }))
      );
      const delIdx = segButtons.findIndex(b => b.view === 'deleted');
      const recIdx = segButtons.findIndex(b => b.view === 'recents');
      assert.ok(recIdx >= 0, '最近游玩 button must always exist');
      if (delIdx >= 0) {
        assert.equal(recIdx, delIdx + 1, '最近游玩 must sit immediately to the right of 删除曲目: ' + JSON.stringify(segButtons));
      }

      // The plays of the direct source alone; put together with 落雪 there are more.
      await showSources(page, [okPush.sourceId]);
      // Click 最近游玩 and verify 3 cards render with BOTH duplicate plays intact!
      await page.click('#recordsTools [data-record-view="recents"]');
      await page.waitForSelector('#cards .scorecard');
      const cardData = await page.$$eval('#cards .scorecard', els =>
        els.map(e => ({
          key: e.dataset.key,
          rowIndex: e.dataset.rowIndex,
          score: e.querySelector('.scorevalue')?.textContent?.trim(),
          timeBadge: e.querySelector('.recent-time-badge')?.textContent?.trim() || ''
        }))
      );
      assert.equal(cardData.length, 3, 'All 3 recent plays must render: ' + JSON.stringify(cardData));
      assert.equal(cardData[0].key, `${stdSong1.id}:3`);
      assert.equal(cardData[1].key, `${stdSong1.id}:3`);
      assert.equal(cardData[0].score, '1,009,400');
      assert.equal(cardData[1].score, '1,007,600');
      assert.equal(cardData[2].score, '1,008,100');
      const expD = new Date('2026-12-12T12:20:00.000Z');
      const pad2 = n => String(n).padStart(2, '0');
      const expTime = `${expD.getFullYear()}-${pad2(expD.getMonth() + 1)}-${pad2(expD.getDate())} ${pad2(expD.getHours())}:${pad2(expD.getMinutes())}`;
      assert.ok(cardData[0].timeBadge.includes(expTime) && !/\bT\d+\b/.test(cardData[0].timeBadge), 'recent badge shows play date/time without track: ' + cardData[0].timeBadge);
      await snap(page, 'recents-1440.png');

      // Click duplicate card #1 -> detail dialog shows 1,009,400; click duplicate card #2 -> shows 1,007,600!
      await page.locator('#cards .scorecard').nth(0).click();
      await page.waitForSelector('#detailDialog[open]');
      const d1 = await page.locator('#detailBody').textContent();
      assert.ok(d1.includes('1,009,400'), 'card #1 detail must show first play score 1,009,400');
      await page.click('#detailDialog .close');

      await page.locator('#cards .scorecard').nth(1).click();
      await page.waitForSelector('#detailDialog[open]');
      const d2 = await page.locator('#detailBody').textContent();
      assert.ok(d2.includes('1,007,600'), 'card #2 detail must show second play score 1,007,600 (not overwritten by card #1!)');
      await page.click('#detailDialog .close');

      // Verify 6 required viewports have no horizontal overflow on 最近游玩
      for (const [w, h] of [[320, 568], [375, 812], [812, 375], [768, 1024], [1024, 768], [1440, 900]]) {
        await page.setViewportSize({ width: w, height: h });
        await page.waitForTimeout(80);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        assert.ok(overflow <= 2, `No horizontal overflow at ${w}x${h}, got ${overflow}px`);
      }

      // Open bindDialog through 管理数据源 and verify Direct Sync LXNS write-back toggle & ready hint
      await page.setViewportSize({ width: 1280, height: 860 });
      await page.click('#siteAccountBtn');
      await page.waitForSelector('#siteAccountDialog[open]');
      await page.click('#accountBind');
      await page.waitForSelector('#bindDialog[open]');
      assert.equal(await page.locator('#siteAccountDialog').evaluate((d) => d.open), true, '管理数据源 stays open beneath bindDialog');
      await page.waitForFunction(() => document.querySelector('#directSyncLxnsHint')?.textContent?.includes('已就绪'));
      await page.locator('#bindDialog [data-bind-method="direct"]').evaluate((d) => { d.open = true; });
      await snap(page.locator('#bindDialog'), 'bind-lxns-toggle.png');
      const checked = await page.isChecked('#directSyncLxnsToggle');
      assert.equal(checked, true, 'LXNS write-back toggle should be checked after write OAuth');

      // Toggle off and verify persistence
      await page.uncheck('#directSyncLxnsToggle');
      await page.waitForTimeout(250);
      const stAfterOff = await (await fetch(server.url + '/api/direct-sync/status', { headers: hdr })).json();
      assert.equal(stAfterOff.syncWriteLxns, false, 'unchecking toggle must persist syncWriteLxns=false');
      assert.deepEqual(pageErrors, [], 'zero uncaught page errors: ' + pageErrors.join('; '));
    } finally {
      await browser.close();
    }

    console.log('PASS recent-plays-lxns-writeback: LXNS dev-fallback recents, direct playlog duplicate preservation, OAuth write_player upgrade & guardrails, UI order/detail/6-viewport fit verified!');
  } finally {
    globalThis.fetch = baseFetch;
    fixture.restore();
    await server.close();
  }
}

main().catch(err => { console.error(err); process.exit(1); });
