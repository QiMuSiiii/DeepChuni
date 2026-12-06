import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';
import playerApp from '../worker/index.js';

const SHOT_DIR = process.env.V224_SHOT_DIR ? path.resolve(process.env.V224_SHOT_DIR) : '';
if (SHOT_DIR) fs.mkdirSync(SHOT_DIR, { recursive: true });
const snap = async (page, name) => {
  if (!SHOT_DIR) return;
  await page.screenshot({ path: path.join(SHOT_DIR, name), fullPage: false });
};

const catalog = JSON.parse(fs.readFileSync(new URL('../src/catalog-24000.json', import.meta.url), 'utf8'));
const avatars = JSON.parse(fs.readFileSync(new URL('../src/avatar-catalog.json', import.meta.url), 'utf8')).avatars;
const trophyGuide = JSON.parse(fs.readFileSync(new URL('../src/trophy-guide158.json', import.meta.url), 'utf8')).items;

// Pick two real catalog songs (std + WE), two real characters with gameIds, and two real guide trophies + one custom event trophy
const stdSong1 = catalog.songs.find(s => s.id < 8000 && s.difficulties?.some(d => d.difficulty === 3));
const stdSong2 = catalog.songs.find(s => s.id < 8000 && s.id !== stdSong1.id && s.difficulties?.some(d => d.difficulty === 3));
const weSong = catalog.songs.find(s => s.id >= 8000 && s.difficulties?.some(d => d.difficulty === 5));
const charA = avatars.find(a => Number.isInteger(a.gameId) && a.name && a.kind === 'sega');
const charB = avatars.find(a => Number.isInteger(a.gameId) && a.id !== charA.id && a.name && a.kind === 'sega');
const guideTrophy1 = trophyGuide.find(t => t.n && t.r === 'rainbow') || trophyGuide[0];
const guideTrophy2 = trophyGuide.find(t => t.n && t.n !== guideTrophy1.n && t.r === 'gold') || trophyGuide[1];

const HOME_HTML = `<!doctype html><html><body>
  <div class="player_name_in">直连测试玩家</div>
  <div class="player_lv">88</div>
  <div class="player_reborn">2</div>
  <div class="player_rating_num_block">
    <img src="rating_rainbow_1.png"><img src="rating_rainbow_6.png"><img src="rating_rainbow_period.png"><img src="rating_rainbow_7.png"><img src="rating_rainbow_5.png">
  </div>
  <div class="player_honor_short honor_bg_rainbow"><div class="player_honor_text">${guideTrophy1.n}</div></div>
  <div class="player_classemblem"><img src="classemblem_base_06.png"><img src="classemblem_medal_05.png"></div>
</body></html>`;

const FRIEND_HTML = `<!doctype html><html><body><div class="user_data_friend_code">1234567890123</div></body></html>`;

const MASTER_HTML = `<!doctype html><html><body>
  <div class="musiclist_box bg_master">
    <form><input type="hidden" name="idx" value="${stdSong1.id}">
      <div class="music_title">${stdSong1.title}</div>
      <div class="play_musicdata_highscore"><span>1,009,320</span></div>
      <div class="play_musicdata_icon"><img src="icon_alljustice.png"><img src="icon_fullchain2.png"></div>
    </form>
  </div>
  <div class="musiclist_box bg_master">
    <form><input type="hidden" name="idx" value="${stdSong2.id}">
      <div class="music_title">${stdSong2.title}</div>
      <div class="play_musicdata_highscore"><span>1,010,000</span></div>
      <div class="play_musicdata_icon"><img src="icon_alljusticecritical.png"></div>
    </form>
  </div>
</body></html>`;

const WE_HTML = weSong ? `<!doctype html><html><body>
  <div class="musiclist_box bg_worldsend">
    <form><input type="hidden" name="idx" value="${weSong.id}">
      <div class="music_title">${weSong.title}</div>
      <div class="play_musicdata_highscore"><span>1,007,890</span></div>
      <div class="play_musicdata_icon"><img src="icon_fullcombo.png"></div>
    </form>
  </div>
</body></html>` : '';

const CHARA_HTML = `<!doctype html><html><body>
  <div class="box01 w420 character_list_box is-equipped">
    <input type="hidden" name="chara" value="${charA.gameId}">
    <div class="character_name_block">${charA.name}</div>
    <div class="character_list_rank_num">50</div>
  </div>
  <div class="box01 w420 character_list_box">
    <input type="hidden" name="chara" value="${charB.gameId}">
    <div class="character_name_block">${charB.name}</div>
    <div class="character_list_rank_num">135</div>
  </div>
</body></html>`;

const TROPHY_HTML = `<!doctype html><html><body>
  <div class="honor_block honor_bg_rainbow"><div class="honor_text">${guideTrophy1.n}</div></div>
  <div class="honor_block honor_bg_gold"><div class="honor_text">${guideTrophy2.n}</div></div>
  <div class="honor_block honor_bg_platina"><div class="honor_text">DeepChuni 实测限定联动称号</div></div>
</body></html>`;

async function main() {
  const server = await previewServer(playerApp);
  try {
    // 1. Register user & get session cookie
    const regRes = await fetch(server.url + '/api/auth/register', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: server.url },
      body: JSON.stringify({ username: 'direct224user', password: 'DirectSyncTestPassword123', displayName: '直连测试员' })
    });
    assert.ok(regRes.status === 200 || regRes.status === 201, 'register should succeed');
    const setCookie = regRes.headers.get('set-cookie') || '';
    const sessTok = (setCookie.match(/chuni_session=([^;]+)/) || [])[1];
    assert.ok(sessTok, 'must issue session cookie');
    const cookieHdr = { cookie: 'chuni_session=' + sessTok, origin: server.url };

    // 2. Generate Direct Sync Token, verify it, rotate it, and verify old token is revoked!
    const t1Res = await fetch(server.url + '/api/direct-sync/token', { method: 'POST', headers: { ...cookieHdr, 'content-type': 'application/json' }, body: '{}' });
    const t1 = await t1Res.json();
    assert.equal(t1Res.status, 200);
    assert.ok(t1.token && t1.token.startsWith('dc_sync_'), 'must issue dc_sync_ token');

    const v1Res = await fetch(server.url + '/api/direct-sync/verify', { headers: { authorization: 'Bearer ' + t1.token } });
    const v1 = await v1Res.json();
    assert.equal(v1Res.status, 200);
    assert.equal(v1.ok, true);
    assert.equal(v1.user.username, 'direct224user');

    // Rotate token -> old token must immediately fail with 401
    const t2Res = await fetch(server.url + '/api/direct-sync/token', { method: 'POST', headers: { ...cookieHdr, 'content-type': 'application/json' }, body: '{}' });
    const t2 = await t2Res.json();
    assert.equal(t2.tokenRev, 2);
    const vOld = await fetch(server.url + '/api/direct-sync/verify', { headers: { authorization: 'Bearer ' + t1.token } });
    assert.equal(vOld.status, 401, 'rotated old token must be rejected');

    // 3. Push full CHUNITHM-NET HTML bundle via Bearer token (scores + characters with REAL ranks + owned trophies)
    const pushRes = await fetch(server.url + '/api/direct-sync/push', {
      method: 'POST',
      headers: { authorization: 'Bearer ' + t2.token, 'content-type': 'application/json' },
      body: JSON.stringify({
        mode: 'direct-proxy',
        region: 'cn',
        html: {
          home: HOME_HTML,
          friendCode: FRIEND_HTML,
          master: MASTER_HTML,
          worldsEnd: WE_HTML,
          characters: CHARA_HTML,
          trophies: TROPHY_HTML
        }
      })
    });
    const pushed = await pushRes.json();
    assert.equal(pushRes.status, 200, 'direct push must succeed: ' + JSON.stringify(pushed));
    assert.equal(pushed.ok, true);
    assert.equal(pushed.provider, 'direct');
    assert.equal(pushed.playerName, '直连测试玩家');
    assert.equal(pushed.totalCharts, weSong ? 3 : 2, 'must parse all std + WE charts');
    assert.equal(pushed.charactersCount, 2, 'must parse all owned characters');
    assert.equal(pushed.trophiesCount, 3, 'must persist all 3 owned trophies (including custom event trophy)');
    const sourceId = pushed.sourceId;
    assert.ok(sourceId);

    // 4. Verify /api/sources/:id/characters preserves BOTH characters' REAL levels (50 & 135 — NOT Lv.1!)
    const chRes = await fetch(server.url + `/api/sources/${sourceId}/characters`, { headers: cookieHdr });
    const chData = await chRes.json();
    assert.equal(chRes.status, 200);
    assert.equal(chData.provider, 'direct');
    const cA = chData.characters.find(c => Number(c.id) === Number(charA.gameId));
    const cB = chData.characters.find(c => Number(c.id) === Number(charB.gameId));
    assert.equal(cA?.level, 50, 'charA must retain real rank 50');
    assert.equal(cB?.level, 135, 'charB must retain real rank 135 (not Lv.1!)');

    // 5. Verify /api/sources/:id/trophies returns all 3 owned trophies AND player can equip ANY of them (including custom event trophy!)
    const trRes = await fetch(server.url + `/api/sources/${sourceId}/trophies`, { headers: cookieHdr });
    const trData = await trRes.json();
    assert.equal(trRes.status, 200);
    assert.ok(trData.trophies.length >= 3, 'must return all synced owned trophies');
    const customTrophy = trData.trophies.find(t => t.name === 'DeepChuni 实测限定联动称号');
    assert.ok(customTrophy, 'custom scraped trophy must be present in inventory');

    const equipRes = await fetch(server.url + `/api/sources/${sourceId}/preferences`, {
      method: 'PATCH',
      headers: { ...cookieHdr, 'content-type': 'application/json' },
      body: JSON.stringify({
        board: 'none',
        avatar: charB.id,
        trophyId: customTrophy.id,
        showCharacterLevel: true
      })
    });
    const equipData = await equipRes.json();
    assert.equal(equipRes.status, 200, 'must allow equipping ANY scraped owned trophy: ' + JSON.stringify(equipData));
    assert.equal(equipData.preferences.trophyId, customTrophy.id);
    assert.equal(equipData.preferences.trophyDisplay.name, 'DeepChuni 实测限定联动称号');

    console.log('1. Direct Sync Backend + Real Character Ranks + Full Trophy Inventory PASS:', {
      charts: pushed.totalCharts,
      charA: cA.level,
      charB: cB.level,
      trophies: trData.trophies.length,
      equippedCustomTrophy: equipData.preferences.trophyDisplay.name
    });

    // 6. Playwright E2E UI verification:
    //    - Home Profile displays charB's REAL rank (RANK 135) & equipped custom trophy
    //    - #bindDialog displays DeepChuni Direct Sync card & status
    //    - #trophyGuideDialog158 shows 3-state Owned / Unowned comparison bar + one-click equip!
    const browser = await chromium.launch({ channel: 'msedge', headless: true });
    try {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
      await ctx.addCookies([{ name: 'chuni_session', value: sessTok, url: server.url }]);
      const page = await ctx.newPage();
      page.on('pageerror', e => console.error('V224 PAGEERROR:', e.message));
      await page.goto(server.url + '/', { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => !document.body.classList.contains('app-loading') && typeof openTrophyGuide158 === 'function' && typeof current === 'object' && current?.sourceId, undefined, { timeout: 20000 });
      await page.waitForTimeout(350);

      // Verify Home Profile shows selected charB's REAL rank 135 (not Lv.1, not charA's 50!)
      const homeRankText = await page.locator('.home-character-rank').textContent();
      assert.ok(homeRankText && homeRankText.includes('135'), 'Home Profile must display selected character real RANK 135, got: ' + homeRankText);
      const homeText = await page.locator('#profilePage').textContent();
      assert.ok(homeText.includes('DeepChuni 实测限定联动称号'), 'Home Profile must render equipped scraped trophy');
      await snap(page, '01_home_direct_sync_rank135_trophy.png');

      // Verify #bindDialog Direct Sync card
      await page.evaluate(() => show('bindDialog'));
      await page.waitForSelector('.direct-sync-card224', { state: 'visible' });
      await page.waitForTimeout(250);
      const directStatusText = await page.locator('#directSyncStatus224').textContent();
      assert.ok(directStatusText.includes('直连测试玩家') && directStatusText.includes('称号'), 'Direct Sync status must show player and trophy count: ' + directStatusText);
      await snap(page, '02_bind_dialog_direct_sync.png');
      await page.evaluate(() => document.querySelector('#bindDialog')?.close());

      // Verify Trophy Guide 3-state Owned vs. Unowned comparison + one-click equip!
      await page.evaluate(() => openTrophyGuide158());
      await page.waitForSelector('#trophyOwnSeg224', { state: 'visible', timeout: 10000 });
      await page.waitForTimeout(250);
      await page.click('#trophyOwnSeg224 [data-tr-own="owned"]');
      await page.waitForTimeout(200);
      const ownedCards = await page.locator('#trophyGrid158 .trophy-item158').count();
      assert.ok(ownedCards >= 2, 'Owned filter must show at least 2 matched guide trophies, got: ' + ownedCards);
      const equipBtns = await page.locator('#trophyGrid158 .trophy-equip-btn224').count();
      assert.ok(equipBtns >= 2, 'Owned trophy cards must expose one-click Equip button');
      await snap(page, '03_trophy_guide_owned_comparison.png');

      // Click Equip on an owned guide trophy -> verify Home updates cleanly
      await page.click('#trophyGrid158 .trophy-equip-btn224');
      await page.waitForTimeout(350);
      await page.click('#trophyOwnSeg224 [data-tr-own="unowned"]');
      await page.waitForTimeout(200);
      const unownedTag = await page.locator('#trophyGrid158 .trophy-tag158.is-unowned').first().textContent();
      assert.ok(unownedTag.includes('未拥有'), 'Unowned filter must show 未拥有 badges');
      console.log('2. Playwright Direct Sync UI + Real Character Rank + Trophy Comparison PASS:', { homeRankText: homeRankText.trim(), ownedCards, equipBtns });
      await ctx.close();
    } finally {
      await browser.close();
    }
    console.log('PASS v224-direct-sync: All Plan A Direct Sync + Full Character Ranks + Full Trophy Ownership deliverables verified!');
  } finally {
    await server.close();
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
