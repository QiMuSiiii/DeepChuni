import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';
import playerApp from '../worker/index.js';

const collector = fs.readFileSync(new URL('../tools/deepchuni-sync/collector.js', import.meta.url), 'utf8');
const pageHtml = `<!doctype html><html><body><script>${collector}</script></body></html>`;

const server = http.createServer((req, res) => {
  if (req.url === '/mobile/home/' || req.url === '/mobile/home') {
    res.setHeader('content-type', 'text/html; charset=utf-8');
    res.end(pageHtml);
    return;
  }
  res.statusCode = 404;
  res.end('not found');
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;

const home = `<div class="player_name_in">V225 Player</div>
<div class="player_lv">88</div><div class="player_reborn">2</div>
<div class="player_rating_num_block"><img src="rating_gold_1.png"><img src="rating_gold_7.png"><img src="rating_gold_period.png"><img src="rating_gold_5.png"><img src="rating_gold_0.png"></div>
<div class="player_honor_short honor_bg_rainbow"><div class="player_honor_text">V225 Home Trophy</div></div>`;
const friend = `<div class="user_data_friend_code">1234567890123</div>`;
const genre = `<form action="/mobile/record/musicGenre/sendMaster" method="post"><input type="hidden" name="token" value="csrf-v225"></form>`;
const master = `<div class="musiclist_box bg_master"><form><input type="hidden" name="idx" value="3"><div class="music_title">B.B.K.K.B.K.K.</div><div class="play_musicdata_highscore">分数：</div><div class="play_musicdata_score_text"><img src="score_1.png"><img src="score_0.png"><img src="score_0.png"><img src="score_9.png"><img src="score_3.png"><img src="score_2.png"><img src="score_0.png"></div><div class="play_musicdata_icon"><img src="icon_alljustice.png"></div></form></div>
<div class="musiclist_box bg_master"><form><input type="hidden" name="idx" value="232"><div class="music_title">Elemental Creation</div><div class="play_musicdata_highscore"><span>1,010,000</span></div><div class="play_musicdata_icon"><img src="icon_alljusticecritical.png"></div></form></div>
<div class="musiclist_box bg_master"><form><input type="hidden" name="idx" value="76"><div class="music_title">luna blu</div><div class="play_musicdata_highscore">分数：0</div></form></div>`;
const we = `<div class="musiclist_box bg_worldsend"><form><input type="hidden" name="idx" value="8026"><div class="music_title">FREEDOM DiVE</div><div class="play_musicdata_highscore"><span>1,007,890</span></div></form></div>`;
const chars = `<div class="box01 w420 character_list_box is-equipped"><input type="hidden" name="chara" value="1001"><div class="character_name_block">Alpha</div><div class="character_list_rank_num">50</div></div>
<div class="box01 w420 character_list_box"><input type="hidden" name="chara" value="1002"><div class="character_name_block">Beta</div><div class="character_list_rank_num">135</div></div>`;
const trophies = `<div class="honor_get_block"><div class="honor_block_rainbow"><div class="honor_get_text">Trophy One</div></div></div>
<div class="honor_get_block"><div class="honor_block_gold"><div class="honor_get_text">Trophy Two</div></div></div>`;
const empty = '<html><body></body></html>';

const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage();
  await page.goto(base + '/mobile/home/', { waitUntil: 'domcontentloaded' });
  const result = await page.evaluate(async ({ home, friend, genre, master, we, chars, trophies, empty }) => {
    const calls = [];
    const fixtures = {
      '/mobile/home/': home,
      '/mobile/home/playerData/': home,
      '/mobile/friend/userFriendCode/': friend,
      '/mobile/record/musicGenre/': genre,
      '/mobile/record/musicGenre/master': master,
      '/mobile/record/worldsEndList/': we,
      '/mobile/collection/': '<a href="/mobile/collection/characterList/">characters</a><a href="/mobile/collection/trophy/">trophies</a>',
      '/mobile/collection/characterList/': chars,
      '/mobile/collection/trophy/': trophies,
      '/mobile/collection/nameplate/': empty,
      '/mobile/collection/mapIcon/': empty
    };
    window.fetch = async (input, init = {}) => {
      const rawInput = typeof input === 'string' ? input : (input.url || input.href);
      const url = new URL(rawInput, location.origin);
      const method = String(init.method || 'GET').toUpperCase();
      calls.push(method + ' ' + url.pathname);
      await new Promise(resolve => setTimeout(resolve, 0));
      const html = fixtures[url.pathname];
      return {
        status: html == null ? 404 : 200,
        ok: html != null,
        url: location.origin + url.pathname,
        headers: new Headers({ 'content-type': 'text/html; charset=utf-8' }),
        text: async () => html || ''
      };
    };
    const data = await netReader225().collect(() => {}, 1000, true);
    return { data, calls };
  }, { home, friend, genre, master, we, chars, trophies, empty });

  assert.equal(result.data.scores.length, 4, JSON.stringify(result.data.scores));
  assert.equal(result.data.characters.length, 2, JSON.stringify(result.data.characters));
  assert.ok(result.data.trophies.length >= 2, JSON.stringify(result.data.trophies));
  assert.ok(result.calls.includes('GET /mobile/collection/trophy/'), 'must read the owned trophy list, not setMain');
  assert.ok(!result.calls.includes('GET /mobile/collection/trophy/setMain/'), 'must not use the equip page as the owned list');
  const post = result.calls.indexOf('POST /mobile/record/musicGenre/sendMaster');
  const get = result.calls.indexOf('GET /mobile/record/musicGenre/master');
  assert.ok(post >= 0 && get > post, 'must POST sendMaster before GET master: ' + JSON.stringify(result.calls));
  const masterPage = result.data.pages.find(p => p.kind === 'master');
  assert.equal(masterPage?.read, 3, JSON.stringify(masterPage));
  console.log('v225 direct collector PASS:', {
    scores: result.data.scores.length,
    characters: result.data.characters.length,
    trophies: result.data.trophies.length,
    masterRead: masterPage.read
  });

  const appServer = await previewServer(playerApp);
  try {
    const reg = await fetch(appServer.url + '/api/auth/register', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: appServer.url },
      body: JSON.stringify({ username: 'v225collector', password: 'DirectCollectorTest225!', displayName: 'V225 Collector' })
    });
    assert.ok(reg.status === 200 || reg.status === 201, 'register must succeed: ' + reg.status);
    const cookie = (reg.headers.get('set-cookie') || '').match(/chuni_session=([^;]+)/)?.[1];
    assert.ok(cookie);
    const tokenRes = await fetch(appServer.url + '/api/direct-sync/token', {
      method: 'POST',
      headers: { cookie: 'chuni_session=' + cookie, origin: appServer.url, 'content-type': 'application/json' },
      body: '{}'
    });
    const tokenData = await tokenRes.json();
    assert.ok(tokenData.token?.startsWith('dc_sync_'));
    const pushRes = await fetch(appServer.url + '/api/direct-sync/push', {
      method: 'POST',
      headers: { authorization: 'Bearer ' + tokenData.token, 'content-type': 'application/json' },
      body: JSON.stringify({ mode: 'direct-net225', region: 'cn', ...result.data })
    });
    const pushed = await pushRes.json();
    assert.equal(pushRes.status, 200, JSON.stringify(pushed));
    assert.equal(pushed.ok, true, JSON.stringify(pushed));
    assert.equal(pushed.totalCharts, 4, JSON.stringify(pushed));
    assert.equal(pushed.charactersCount, 2, JSON.stringify(pushed));
    assert.ok(pushed.trophiesCount >= 2, JSON.stringify(pushed));
    const charRes = await fetch(appServer.url + `/api/sources/${pushed.sourceId}/characters`, { headers: { cookie: 'chuni_session=' + cookie } });
    const charData = await charRes.json();
    assert.equal(charData.characters?.find(c => Number(c.level) === 50)?.level, 50);
    assert.equal(charData.characters?.find(c => Number(c.level) === 135)?.level, 135);
    console.log('v225 direct collector -> server push PASS:', {
      charts: pushed.totalCharts,
      characters: pushed.charactersCount,
      trophies: pushed.trophiesCount,
      incomplete: pushed.incomplete
    });
  } finally {
    await appServer.close();
  }
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
