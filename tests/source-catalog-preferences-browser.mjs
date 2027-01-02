// End-to-end verification: each bound data source owns its own catalog region & constant version.
// First bind defaults: direct (CN) / lxns / fish -> CN + 24527; a private server -> JP + the version it runs; all other sources -> JP + 25500.
// Switching catalog or constant version saves to the source and restores across source switches and fresh logins.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';
import worker from '../worker/index.js';

const server = await previewServer({ app: worker });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const errors = [];

try {
  // 1. Register user and seed 3 bound sources (lxns, rinnet, json) with empty preferences (first-bind state)
  const regRes = await fetch(server.url + '/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: server.url },
    body: JSON.stringify({ username: 'catpref_user', password: 'StrongPassword123!', displayName: '曲库记忆测试' }),
  });
  assert.equal(regRes.status, 201, 'register must succeed');
  const cookie = (regRes.headers.get('set-cookie') || '').split(';')[0];
  const { id: userId } = await server.DB.prepare("SELECT id FROM users WHERE username='catpref_user'").first();
  const now = Date.now();

  const lxnsId = 'src-lxns-catpref';
  const rinnetId = 'src-rinnet-catpref';
  const jsonId = 'src-json-catpref';
  const sampleScore = [{ id: 1091, level_index: 3, score: 1008500, full_combo: 'fullcombo', full_chain: null }];

  await server.DB.prepare('INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at,preferences) VALUES(?,?,?,?,?,?,?,?,?)')
    .bind(lxnsId, userId, 'lxns', 'personal', '100000000000001', 'fixture', JSON.stringify({ player: { name: 'LXNSPlayer', rating: 16.5, friend_code: '100000000000001' }, scores: sampleScore, meta: { provider: '落雪', readAt: new Date(now).toISOString() } }), now, '{}').run();
  await server.DB.prepare('INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at,preferences) VALUES(?,?,?,?,?,?,?,?,?)')
    .bind(rinnetId, userId, 'rinnet', 'rinnet', 'rin-1001', 'fixture', JSON.stringify({ player: { name: 'RinNetPlayer', rating: 16.8 }, scores: sampleScore, jsonCatalog: 'jp', meta: { provider: 'RinNET', jsonCatalog: 'jp', romVersion: '2.40.00', readAt: new Date(now - 1000).toISOString() } }), now - 1000, '{}').run();
  await server.DB.prepare('INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at,preferences) VALUES(?,?,?,?,?,?,?,?,?)')
    .bind(jsonId, userId, 'json', 'json', jsonId, 'fixture', JSON.stringify({ player: { name: 'JsonPlayer', rating: 16.2 }, scores: sampleScore, meta: { provider: 'JSON 导入', readAt: new Date(now - 2000).toISOString() } }), now - 2000, '{}').run();

  // 2. Verify server validation & fast-path PATCH on /api/sources/:id/preferences
  const badReg = await fetch(`${server.url}/api/sources/${lxnsId}/preferences`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: cookie, Origin: server.url },
    body: JSON.stringify({ libraryRegion: 'mars' }),
  });
  assert.equal(badReg.status, 400, 'Invalid libraryRegion must be rejected');
  const badVer = await fetch(`${server.url}/api/sources/${lxnsId}/preferences`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: cookie, Origin: server.url },
    body: JSON.stringify({ constantVersion: 99999 }),
  });
  assert.equal(badVer.status, 400, 'Invalid constantVersion must be rejected');

  // 3. Open browser logged in as catpref_user (Device 1)
  const ctx1 = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const tokVal = cookie.split('=')[1];
  await ctx1.addCookies([{ name: 'chuni_session', value: tokVal, url: server.url }]);
  const page1 = await ctx1.newPage();
  page1.on('pageerror', (e) => errors.push('page1: ' + e.message));

  await page1.goto(server.url);
  await page1.waitForFunction(() => typeof current !== 'undefined' && current?.sourceId === 'src-lxns-catpref' && queryCatalog && !queryBusy, null, { timeout: 15000 });

  // Verify default catalog helper contract for all providers in browser context
  const defaults = await page1.evaluate(() => ({
    lxns: defaultCatalogForSourceProvider('lxns'),
    fish: defaultCatalogForSourceProvider('fish'),
    directCn: defaultCatalogForSourceProvider('direct', { meta: { region: 'cn' } }),
    directJp: defaultCatalogForSourceProvider('direct', { meta: { region: 'jp' } }),
    directIntl: defaultCatalogForSourceProvider('direct', { meta: { region: 'intl' } }),
    rinnet: defaultCatalogForSourceProvider('rinnet'),
    shironet: defaultCatalogForSourceProvider('shironet'),
    munet: defaultCatalogForSourceProvider('munet'),
    json: defaultCatalogForSourceProvider('json'),
    csv: defaultCatalogForSourceProvider('csv'),
    csvCn: defaultCatalogForSourceProvider('csv', null, false, 'cn'),
    looseCn: defaultCatalogForSourceProvider('json', { jsonCatalog: 'cn' }),
    looseJp: defaultCatalogForSourceProvider('csv', { jsonCatalog: 'jp_all' }),
    rinnetCnSongs: defaultCatalogForSourceProvider('json', { jsonCatalog: 'cn' }, false, 'rinnet'),
    jsonIntl: defaultCatalogForSourceProvider('json', null, false, 'intl'),
    jsonRinnet: defaultCatalogForSourceProvider('json', null, false, 'rinnet'),
  }));
  assert.deepEqual(defaults.lxns, { libraryRegion: 'cn', constantVersion: 24527 });
  assert.deepEqual(defaults.fish, { libraryRegion: 'cn', constantVersion: 24527 });
  assert.deepEqual(defaults.directCn, { libraryRegion: 'cn', constantVersion: 24527 });
  assert.deepEqual(defaults.directJp, { libraryRegion: 'jp', constantVersion: 25500 });
  assert.deepEqual(defaults.directIntl, { libraryRegion: 'intl', constantVersion: 25000 });
  assert.deepEqual(defaults.rinnet, { libraryRegion: 'jp', constantVersion: 25500 });
  assert.deepEqual(defaults.shironet, { libraryRegion: 'jp', constantVersion: 25500 });
  assert.deepEqual(defaults.munet, { libraryRegion: 'jp', constantVersion: 25500 });
  assert.deepEqual(defaults.json, { libraryRegion: 'jp', constantVersion: 25500 });
  assert.deepEqual(defaults.csv, { libraryRegion: 'jp', constantVersion: 25500 });
  // A file that belongs to no server counts by the region it was read with.
  assert.deepEqual(defaults.looseCn, defaults.lxns);
  assert.deepEqual(defaults.looseJp, { libraryRegion: 'jp_all', constantVersion: 25500 });
  assert.deepEqual(defaults.rinnetCnSongs, defaults.rinnet);
  // A file whose server is known counts by the version of that server.
  assert.deepEqual(defaults.csvCn, defaults.lxns);
  assert.deepEqual(defaults.jsonIntl, defaults.directIntl);
  assert.deepEqual(defaults.jsonRinnet, defaults.rinnet);

  // First-bind LXNS opens as CN + 24527
  const stateLxnsInit = await page1.evaluate(() => ({ sourceId: current.sourceId, libraryRegion, constantVersion }));
  assert.deepEqual(stateLxnsInit, { sourceId: lxnsId, libraryRegion: 'cn', constantVersion: 24527 });

  // Switch to RinNET (first time) -> automatically defaults to JP + 24000
  await page1.evaluate((id) => loadCloud(id, true), rinnetId);
  await page1.waitForFunction((id) => current?.sourceId === id && libraryRegion === 'jp' && Number(constantVersion) === 24000 && queryCatalog?.meta?.queryKey === 'jp:24000' && !queryBusy, rinnetId, { timeout: 15000 });

  // Switch to JSON import (first time) -> automatically defaults to JP + 25500
  await page1.evaluate((id) => loadCloud(id, true), jsonId);
  await page1.waitForFunction((id) => current?.sourceId === id && libraryRegion === 'jp' && Number(constantVersion) === 25500 && !queryBusy, jsonId, { timeout: 15000 });

  // Switch back to LXNS -> returns to LXNS default CN + 24527
  await page1.evaluate((id) => loadCloud(id, true), lxnsId);
  await page1.waitForFunction((id) => current?.sourceId === id && libraryRegion === 'cn' && Number(constantVersion) === 24527 && !queryBusy, lxnsId, { timeout: 15000 });

  // User manually switches LXNS to JP + 25000 via Records controls -> saves to LXNS source preferences
  await page1.locator('[data-tab="records"]').click();
  await page1.waitForSelector('#libraryRegion');
  const patchLxns1 = page1.waitForResponse((r) => r.url().includes(`/api/sources/${lxnsId}/preferences`) && r.request().method() === 'PATCH');
  await page1.locator('#libraryRegion').selectOption('jp');
  assert.equal((await patchLxns1).status(), 200);
  await page1.waitForFunction(() => libraryRegion === 'jp' && Number(constantVersion) === 25500 && !queryBusy, null, { timeout: 15000 });

  const patchLxns2 = page1.waitForResponse((r) => r.url().includes(`/api/sources/${lxnsId}/preferences`) && r.request().method() === 'PATCH');
  await page1.locator('#constantVersion').selectOption('25000');
  assert.equal((await patchLxns2).status(), 200);
  await page1.waitForFunction(() => libraryRegion === 'jp' && Number(constantVersion) === 25000 && !queryBusy, null, { timeout: 15000 });

  // Switch to RinNET -> still RinNET's JP + 24000; user switches RinNET to INTL (25000) -> saves to RinNET
  await page1.evaluate((id) => loadCloud(id, true), rinnetId);
  await page1.waitForFunction((id) => current?.sourceId === id && libraryRegion === 'jp' && Number(constantVersion) === 24000 && !queryBusy, rinnetId, { timeout: 15000 });
  const patchRin = page1.waitForResponse((r) => r.url().includes(`/api/sources/${rinnetId}/preferences`) && r.request().method() === 'PATCH');
  await page1.locator('#libraryRegion').selectOption('intl');
  assert.equal((await patchRin).status(), 200);
  await page1.waitForFunction(() => libraryRegion === 'intl' && Number(constantVersion) === 25000 && !queryBusy, null, { timeout: 15000 });

  // Switch back to LXNS -> restores LXNS's saved JP + 25000!
  await page1.evaluate((id) => loadCloud(id, true), lxnsId);
  await page1.waitForFunction((id) => current?.sourceId === id && libraryRegion === 'jp' && Number(constantVersion) === 25000 && !queryBusy, lxnsId, { timeout: 15000 });

  // Profile edit on LXNS without catalog fields MUST NOT wipe saved libraryRegion / constantVersion
  const renameRes = await fetch(`${server.url}/api/sources/${lxnsId}/preferences`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: cookie, Origin: server.url },
    body: JSON.stringify({ displayName: 'RenamedLXNS' }),
  });
  assert.equal(renameRes.status, 200);
  const renameData = await renameRes.json();
  assert.equal(renameData.preferences.libraryRegion, 'jp');
  assert.equal(renameData.preferences.constantVersion, 25000);
  assert.equal(renameData.preferences.displayName, 'RenamedLXNS');

  // Ensure rememberSource PUT finished before closing Device 1
  await page1.evaluate(() => rememberTask);
  await ctx1.close();

  // 4. Fresh browser context (Device 2, ZERO localStorage!) logs in -> restores last source & exact saved catalog/version!
  const ctx2 = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page2 = await ctx2.newPage();
  page2.on('pageerror', (e) => errors.push('page2: ' + e.message));

  await page2.goto(server.url);
  await page2.waitForFunction(() => typeof current !== 'undefined' && current && queryCatalog && !queryBusy, null, { timeout: 15000 });
  await page2.evaluate(async () => {
    const res = await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ username: 'catpref_user', password: 'StrongPassword123!' }) });
    await completeAccountSignIn(res);
  });
  await page2.waitForFunction((id) => current?.sourceId === id && libraryRegion === 'jp' && Number(constantVersion) === 25000 && queryCatalog?.meta?.queryKey === 'jp:25000' && !queryBusy, lxnsId, { timeout: 15000 });

  // Switch to RinNET on Device 2 -> restores RinNET's saved INTL + 25000 from server DB!
  await page2.evaluate((id) => loadCloud(id, true), rinnetId);
  await page2.waitForFunction((id) => current?.sourceId === id && libraryRegion === 'intl' && Number(constantVersion) === 25000 && queryCatalog?.meta?.queryKey === 'intl:25000' && !queryBusy, rinnetId, { timeout: 15000 });

  // Reload Device 2 -> stays on RinNET with INTL + 25000!
  await page2.evaluate(() => rememberTask);
  await page2.reload({ waitUntil: 'networkidle' });
  await page2.waitForFunction((id) => current?.sourceId === id && libraryRegion === 'intl' && Number(constantVersion) === 25000 && queryCatalog?.meta?.queryKey === 'intl:25000' && !queryBusy, rinnetId, { timeout: 15000 });

  await ctx2.close();
  assert.deepEqual(errors, []);
  console.log('PASS source-catalog-preferences-browser: per-source defaults (CN for lxns/fish/direct, JP for others), per-source persistence across switches, profile-edit preservation, and fresh-device re-login restoration verified.');
} finally {
  await browser.close();
  await server.close();
}
