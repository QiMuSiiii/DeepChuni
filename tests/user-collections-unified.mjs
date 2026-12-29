import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';

const server = await previewServer({
  overrides: {
    ENVIRONMENT: 'production'
  }
});
const DB = server.DB;

async function reqJson(path, { method = 'GET', cookie = '', headers = {}, body } = {}) {
  const h = { Origin: server.url, ...headers };
  if (cookie) h.Cookie = cookie;
  if (body !== undefined) h['Content-Type'] = 'application/json';
  const res = await fetch(server.url + path, {
    method,
    headers: h,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {})
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return { status: res.status, json, text, cookie: (res.headers.get('set-cookie') || '').split(';')[0] };
}

const browser = await chromium.launch({
  channel: process.env.CHROMIUM_CHANNEL || (process.platform === 'win32' ? 'chrome' : undefined),
  headless: true
});

try {
  // 1. Register user + issue Direct Sync token
  const reg = await reqJson('/api/auth/register', {
    method: 'POST',
    body: { username: 'vault_unified_user', password: 'StrongVaultPassword123', displayName: '全账号藏品测试' }
  });
  assert.ok([200, 201].includes(reg.status), reg.text);
  const cookie = reg.cookie;
  const sessTok = cookie.replace(/^chuni_session=/, '');
  const me = await reqJson('/api/session', { cookie });
  const userId = me.json.user.id;

  const tokRes = await reqJson('/api/direct-sync/token', { method: 'POST', cookie, body: { rotate: true } });
  assert.equal(tokRes.status, 200, tokRes.text);
  const directToken = tokRes.json.token;

  // 2. Push Direct Sync with authentic NET home HTML (rainbow board + class emblem), owned trophies, 3 full-roster characters with real levels, direct collections
  const directPush = await reqJson('/api/direct-sync/push', {
    method: 'POST',
    headers: { Authorization: `Bearer ${directToken}` },
    body: {
      region: 'cn',
      html: {
        home: `<!doctype html><html><body>
          <div class="box_playerprofile" style="background-image:url(https://chunithm.wahlap.com/mobile/images/profile_rainbow.png)">
            <div class="player_name_in">直连藏品号</div>
            <div class="player_lv">99</div>
            <div class="player_classemblem_base"><img src="https://chunithm.wahlap.com/mobile/images/classemblem_base_05.png"></div>
            <div class="player_classemblem_top"><img src="https://chunithm.wahlap.com/mobile/images/classemblem_medal_05.png"></div>
          </div>
        </body></html>`,
        friendCode: '<div class="user_data_friend_code">666555444333222</div>'
      },
      player: {
        name: '直连藏品号',
        friend_code: '666555444333222',
        rating: 16.95,
        rating_possession: 'rainbow',
        class_emblem: { base: 5, medal: 5 },
        character: { id: 480, name: '明坂 芹菜', level: 120 }
      },
      scores: [{ id: 2059, level_index: 3, score: 1008500, full_combo: 'alljustice' }],
      trophies: [
        { id: 8773, name: 'Tribute of AMAZON', color: 'image' },
        { id: 9704, name: 'CHUNITHM SUN ログイン200日達成！', color: 'gold' },
        { id: 9581, name: '完全調和（パーフェクト・ハーモニー）', color: 'platina' }
      ],
      characters: [
        { id: 480, name: '明坂 芹菜', level: 120, fav: 1 },
        { id: 500, name: '天王洲 なずな', level: 88 },
        { id: 600, name: '小仏 凪', level: 55 }
      ],
      collections: {
        plates: [{ id: 101, name: '测试名牌 A' }],
        icons: [{ id: 201, name: '测试地图图标 A' }],
        voices: [{ id: 301, name: '测试系统语音 A' }]
      }
    }
  });
  assert.equal(directPush.status, 200, directPush.text);
  const directId = directPush.json.sourceId;

  // 3. Seed a 2nd source (LXNS with ONLY 1 trophy, 1 character, silver board, no class emblem)
  const lxnsId = 'vault-lxns-' + randomBytes(4).toString('hex');
  const now = Date.now();
  await DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,summary_meta,source_tag,sample_eligible,synced_at,bound_at) VALUES(?,?,'lxns','personal','111222333444555','{}',?,'{}','cn_arcade',1,?,?)")
    .bind(lxnsId, userId, JSON.stringify({
      player: {
        name: '落雪测试号',
        friend_code: '111222333444555',
        rating: 16.5,
        rating_possession: 'silver',
        character: { id: 500, name: '天王洲 なずな', level: 92 },
        trophy: { id: 1, name: 'NEWCOMER', color: 'normal' }
      },
      scores: [{ id: 2059, level_index: 3, score: 1007500, full_combo: 'fullcombo' }],
      partial: true,
      meta: { provider: '落雪 LXNS', authMethod: 'personal', readAt: new Date(now).toISOString() }
    }), now, now).run();

  // 4. Verify cross-source unification WHILE querying the LXNS source (no source switching needed!)
  const lxnsTrophies = await reqJson(`/api/sources/${lxnsId}/trophies`, { cookie });
  assert.equal(lxnsTrophies.status, 200, lxnsTrophies.text);
  const lxnsTrophyIds = lxnsTrophies.json.trophies.map(t => Number(t.id));
  assert.ok(lxnsTrophyIds.includes(8773) && lxnsTrophyIds.includes(9704) && lxnsTrophyIds.includes(9581), 'LXNS trophy endpoint exposes Direct Sync trophies: ' + JSON.stringify(lxnsTrophyIds));

  const lxnsChars = await reqJson(`/api/sources/${lxnsId}/characters`, { cookie });
  assert.equal(lxnsChars.status, 200, lxnsChars.text);
  assert.equal(lxnsChars.json.status, 'ready');
  assert.equal(lxnsChars.json.lxnsEquippedOnly, false);
  const charById = new Map(lxnsChars.json.characters.map(c => [Number(c.id), c]));
  assert.equal(charById.get(480)?.level, 120, 'Direct Sync char 480 preserved');
  assert.equal(charById.get(500)?.level, 92, 'Char 500 takes MAX(88, 92)=92 from active LXNS');
  assert.equal(charById.get(600)?.level, 55, 'Direct Sync char 600 preserved');
  console.log('1. Cross-source trophies & characters unification on LXNS PASS');

  // 5. Equip Direct Sync trophy + rainbow board + avatar + classEmblem WHILE on LXNS -> succeeds AND propagates to Direct Sync source!
  const equipOnLxns = await reqJson(`/api/sources/${lxnsId}/preferences`, {
    method: 'PATCH',
    cookie,
    body: {
      board: 'rainbow',
      avatar: 'character-480',
      trophyId: 8773,
      trophySub1Id: 9704,
      classEmblem: { base: 5, medal: 5 },
      autoSyncAvatar: false,
      autoSyncTrophy: false
    }
  });
  assert.equal(equipOnLxns.status, 200, equipOnLxns.text);
  assert.equal(equipOnLxns.json.preferences.board, 'rainbow', 'rainbow board unlocked cross-source on LXNS');
  assert.equal(equipOnLxns.json.preferences.trophyId, 8773);
  assert.equal(equipOnLxns.json.preferences.trophySub1Id, 9704);
  assert.equal(equipOnLxns.json.preferences.avatar, 'character-480');

  const directAfterProp = await reqJson(`/api/sources/${directId}`, { cookie });
  assert.equal(directAfterProp.status, 200);
  assert.equal(directAfterProp.json.preferences.trophyId, 8773, 'cosmetic equip propagated to Direct Sync source');
  assert.equal(directAfterProp.json.preferences.trophySub1Id, 9704);
  assert.equal(directAfterProp.json.preferences.avatar, 'character-480');
  assert.equal(directAfterProp.json.preferences.board, 'rainbow');
  console.log('2. Cross-source cosmetic equip & propagation PASS');

  // 6. DELETE the Direct Sync source -> verify ALL collectibles survive permanently!
  const delDirect = await reqJson(`/api/sources/${directId}`, { method: 'DELETE', cookie });
  assert.equal(delDirect.status, 200, delDirect.text);
  const cascadedCount = await DB.prepare('SELECT COUNT(*) AS n FROM source_trophies109 WHERE source_id=?').bind(directId).first();
  assert.equal(cascadedCount.n, 0, 'legacy source_trophies109 cascaded as expected');

  const acctTrophies = await reqJson('/api/account/trophies', { cookie });
  assert.equal(acctTrophies.status, 200, acctTrophies.text);
  const afterDelIds = acctTrophies.json.trophies.map(t => Number(t.id));
  assert.ok(afterDelIds.includes(8773) && afterDelIds.includes(9704) && afterDelIds.includes(9581), 'ALL Direct Sync trophies survive after deleting Direct Sync source');

  const acctChars = await reqJson('/api/account/characters', { cookie });
  assert.equal(acctChars.status, 200, acctChars.text);
  assert.ok(acctChars.json.characters.some(c => c.id === 480 && c.level === 120), 'Direct Sync characters survive source deletion');
  assert.ok(acctChars.json.characters.some(c => c.id === 600 && c.level === 55), 'Direct Sync char 600 survives source deletion');

  const acctCols = await reqJson('/api/account/collections', { cookie });
  assert.equal(acctCols.status, 200, acctCols.text);
  assert.equal(acctCols.json.maxEarnedBoard, 'rainbow', 'maxEarnedBoard survives source deletion');
  assert.deepEqual(acctCols.json.maxClassEmblem, { base: 5, medal: 5 }, 'maxClassEmblem survives source deletion');
  assert.equal(acctCols.json.collections.plates.length, 1, 'direct plates survive source deletion');
  assert.equal(acctCols.json.collections.icons.length, 1, 'direct icons survive source deletion');
  assert.equal(acctCols.json.collections.voices.length, 1, 'direct voices survive source deletion');

  // Equip a DIFFERENT trophy (9581) from the DELETED Direct Sync source on the surviving LXNS source!
  const equipDeletedTrophy = await reqJson(`/api/sources/${lxnsId}/preferences`, {
    method: 'PATCH',
    cookie,
    body: { trophyId: 9581, board: 'rainbow', autoSyncTrophy: false }
  });
  assert.equal(equipDeletedTrophy.status, 200, equipDeletedTrophy.text);
  assert.equal(equipDeletedTrophy.json.preferences.trophyId, 9581, 'can still equip trophy from deleted source!');
  console.log('3. Collectibles survive source deletion (trophies/characters/collections/board/emblem) PASS');

  // 7. Browser E2E on Desktop (1440x900) & Mobile (390x844) while ONLY LXNS remains!
  for (const vp of [{ name: 'desktop', width: 1440, height: 900 }, { name: 'mobile', width: 390, height: 844 }]) {
    const ctx = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      isMobile: vp.width < 768,
      hasTouch: vp.width < 768
    });
    await ctx.addCookies([{ name: 'chuni_session', value: sessTok, url: server.url }]);
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push(e.message));

    await page.goto(server.url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof siteUser !== 'undefined' && Boolean(siteUser) && current?.sourceId && !queryBusy, null, { timeout: 20000 });

    if (vp.name === 'desktop') {
      // Open Profile Editor on LXNS -> rainbow board enabled & deleted Direct Sync trophy available in picker!
      await page.locator('#editProfile').click();
      await page.waitForSelector('#profileEditor[open]', { timeout: 10000 });
      const rainbowDisabled = await page.locator('#profileEditor [data-board-chip238="rainbow"]').isDisabled();
      assert.equal(rainbowDisabled, false, 'rainbow board stays unlocked in Profile Editor after deleting Direct Sync source');

      await page.click('#toggleTrophyPicker238');
      await page.waitForFunction(() => (document.querySelector('#trophyListStatus109')?.textContent || '').includes('全账号打通'), null, { timeout: 10000 });
      await page.fill('#trophyFind109', 'Tribute of AMAZON');
      await page.waitForSelector('#trophyPickerDrawer238 [data-tp-pick="8773"]', { timeout: 8000 });
      await page.click('#trophyPickerDrawer238 [data-tp-pick="8773"]');
      await page.click('#saveProfile');
      await page.waitForFunction(() => !document.querySelector('#profileEditor')?.open, null, { timeout: 10000 });
      const homeHtml = await page.locator('.player-home').innerHTML();
      const savedTid = await page.evaluate(() => preferences().trophyId);
      assert.equal(savedTid, 8773, 'Profile Editor saved trophyId=8773 from deleted Direct Sync');
      assert.ok(homeHtml.includes('Tribute of AMAZON'), 'Equipped trophy from deleted Direct Sync renders on Home while on LXNS');
    }

    // Open 收藏品进度 -> 我的角色 -> verify all 3 characters from deleted Direct Sync still render!
    await page.locator('[data-tab="versions"]').click();
    await page.locator('#versionPage [data-ver-subtab="characters"]').click();
    await page.waitForFunction(() => document.querySelectorAll('#versionCharacterHost137 .net-chara-card137').length >= 3, null, { timeout: 15000 });
    const charaCount = await page.locator('#versionCharacterHost137 .net-chara-card137').count();
    assert.ok(charaCount >= 3, `${vp.name} My Characters renders all 3 unified characters even on LXNS after Direct delete, got ${charaCount}`);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(overflow <= 2, `${vp.name} overflow=${overflow}px`);
    assert.deepEqual(errs, [], `${vp.name} zero page errors`);
    console.log(`4. Browser (${vp.name} ${vp.width}x${vp.height}) PASS`);
    await ctx.close();
  }

  // 8. Delete the LAST remaining source (0 sources left!) -> vault & /api/account/cosmetics still work!
  const delLxns = await reqJson(`/api/sources/${lxnsId}`, { method: 'DELETE', cookie });
  assert.equal(delLxns.status, 200, delLxns.text);
  const zeroSrcTrophies = await reqJson('/api/account/trophies', { cookie });
  assert.ok(zeroSrcTrophies.json.trophies.some(t => Number(t.id) === 8773), 'trophies survive even with 0 sources');
  const zeroSrcChars = await reqJson('/api/account/characters', { cookie });
  assert.ok(zeroSrcChars.json.characters.length >= 3, 'characters survive even with 0 sources');
  const zeroCos = await reqJson('/api/account/cosmetics', {
    method: 'PATCH',
    cookie,
    body: { trophyId: 9704, avatar: 'character-500', board: 'rainbow', autoSyncAvatar: false, autoSyncTrophy: false }
  });
  assert.equal(zeroCos.status, 200, zeroCos.text);
  assert.equal(zeroCos.json.equipped.trophyId, 9704);
  assert.equal(zeroCos.json.equipped.avatar, 'character-500');
  assert.equal(zeroCos.json.equipped.board, 'rainbow');
  console.log('5. Zero-source vault survival & /api/account/cosmetics PASS');
} finally {
  await browser.close();
  await server.close();
}
console.log('PASS user-collections-unified: account-wide trophies, characters, collections, boards, emblems, cross-source equip & source-deletion survival verified!');
