// Preferences that belong to the account: the penguin outfit, and staying anonymous in a game room.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';

const server = await previewServer(), browser = await chromium.launch({ channel: 'chrome', headless: true }), errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(server.url);
  await page.waitForFunction(() => typeof current !== 'undefined' && current && queryCatalog && !queryBusy);
  // An outfit saved while signed in is stored with the account and survives a reload.
  const u2 = 'penguin_saver';
  const loginRes = await page.evaluate(async (un) => {
    const r = await api('/api/auth/register', { method: 'POST', body: JSON.stringify({ username: un, password: 'TestPassword123!', displayName: '保存测试' }) });
    await refreshSession();
    return Boolean(r?.user?.id);
  }, u2);
  assert.equal(loginRes, true, 'Browser registration must succeed');
  await page.evaluate(() => window.openPenguinDressup244());
  await page.waitForSelector('[data-pg-pick="2100001"]', { timeout: 10000 });
  await page.click('[data-pg-pick="2100001"]');
  const putReqPromise = page.waitForResponse(r => r.url().includes('/api/account/preferences') && r.request().method() === 'PUT');
  await page.click('#pg244SaveBtn');
  const putResp = await putReqPromise;
  assert.equal(putResp.status(), 200, 'Saving penguin outfit must send real PUT /api/account/preferences');
  const putJson = await putResp.json();
  assert.equal(putJson.preferences?.penguinOutfit?.wear, 2100001, 'Cloud preferences must persist wear=2100001');
  await page.click('#pg244Close');

  await page.reload({ waitUntil: 'networkidle' });
  const afterReloadWear = await page.evaluate(() => window.loadSavedPenguinMeta245?.().outfit?.wear || 0);
  assert.equal(afterReloadWear, 2100001, 'Saved penguin outfit must persist after full page reload');

  const togglePutP = page.waitForResponse(r => r.url().includes('/api/account/preferences') && r.request().method() === 'PUT');
  await page.evaluate(() => {
    const chk = document.getElementById('directSyncPenguinToggle245');
    chk.checked = false;
    chk.dispatchEvent(new Event('change'));
  });
  const togglePutResp = await togglePutP;
  assert.equal(togglePutResp.status(), 200);
  const togglePutJson = await togglePutResp.json();
  assert.equal(togglePutJson.preferences?.syncPenguinOutfit, false, 'Toggling syncPenguinOutfit must persist false to cloud');

  // A player who is anonymous on the leaderboard joins rooms under the character's name, not their own.
  const tok = 'a'.repeat(64);
  const hashBuf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(tok));
  const tokHash = Array.from(new Uint8Array(hashBuf), b => b.toString(16).padStart(2, '0')).join('');
  const now = Date.now();
  await server.DB.prepare('INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at,preferences_json) VALUES(?,?,?,?,?,?,?)')
    .bind('u-anon_player', 'anon_player', 'RealNameShouldNotLeak', 'h', 's', now, JSON.stringify({ leaderboard: { mode: 'anonymous', avatarId: 'character-11300' } })).run();
  await server.DB.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)')
    .bind(tokHash, 'u-anon_player', now + 3600000).run();
  const anonCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await anonCtx.addCookies([{ name: 'chuni_session', value: tok, url: server.url }]);
  const anonPage = await anonCtx.newPage();
  anonPage.on('pageerror', e => errors.push(String(e)));
  await anonPage.goto(server.url + '/', { waitUntil: 'networkidle' });
  await anonPage.click('nav.tabs .tab[data-tab="games"]');
  await anonPage.waitForSelector('.gms-btn189[data-games-submode="mp"]');
  await anonPage.click('.gms-btn189[data-games-submode="mp"]');
  await anonPage.waitForFunction(() => document.querySelector('#mp189NickInput')?.value === '七海 あおい／夢の合わさる場所で', null, { timeout: 10000 });
  const anonNick = await anonPage.locator('#mp189NickInput').inputValue();
  const anonAva = await anonPage.locator('#mp189MyAvaPreview').getAttribute('src');
  assert.equal(anonNick, '七海 あおい／夢の合わさる場所で', 'Exact full character name without 【匿名】');
  assert.ok(anonAva.includes('character-11300'), 'Avatar matches character-11300: ' + anonAva);
  assert.ok(!(await anonPage.locator('#gamesPage').innerText()).includes('RealNameShouldNotLeak'));
  await anonCtx.close();

  assert.deepEqual(errors, []);
  console.log('PASS account-preferences-browser: the penguin outfit and its sync switch are kept, an anonymous player keeps their name out of game rooms.');
} finally {
  await browser.close();
  await server.close();
}
