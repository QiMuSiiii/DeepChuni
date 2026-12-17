// Real Chromium end-to-end regression test for Production-to-Dev PKCE Handoff.
// Runs two isolated HTTP servers on separate hostnames (prod on 127.0.0.1, dev on localhost)
// so browser cookies and origins are strictly separated, verifying real native HTML form POSTs
// (Origin header, Referrer-Policy: same-origin, CSRF), PKCE S256 exchange, snapshot import,
// session persistence, cancel flow, and secret/privacy isolation.

import assert from 'node:assert/strict';
import http from 'node:http';
import { createRequire } from 'node:module';
import { createDevWorker } from '../.github/dev/runtime.mjs';
import { buildDevSeedSql } from '../.github/dev/seed.mjs';
import { localDB } from '../scripts/local-db.mjs';
import { jacketAssets90 } from '../scripts/jacket-assets90.mjs';
import worker from '../worker/index.js';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');

async function launchBrowser() {
  try {
    return await chromium.launch({ headless: true });
  } catch (primaryErr) {
    for (const channel of ['chrome', 'msedge']) {
      try {
        return await chromium.launch({ channel, headless: true });
      } catch {}
    }
    throw primaryErr;
  }
}

async function startWorkerServer({ host, handler, env, transformRootHtml = null }) {
  const server = http.createServer(async (req, res) => {
    try {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const origin = `http://${host}:${server.address().port}`;
      const headers = new Headers();
      for (const [k, v] of Object.entries(req.headers)) {
        if (v != null && k.toLowerCase() !== 'host') {
          headers.set(k, Array.isArray(v) ? v.join(', ') : v);
        }
      }
      const init = { method: req.method, headers };
      if (!['GET', 'HEAD'].includes(req.method) && chunks.length) {
        init.body = Buffer.concat(chunks);
        init.duplex = 'half';
      }
      const request = new Request(origin + req.url, init);
      let response = await handler.fetch(request, env, { waitUntil: p => p.catch(() => {}) });
      if (transformRootHtml && req.method === 'GET' && (req.url === '/' || req.url.startsWith('/?')) && response.ok) {
        const html = transformRootHtml(await response.text());
        const h = new Headers(response.headers);
        h.delete('content-length');
        response = new Response(html, { status: response.status, headers: h });
      }
      const outHeaders = {};
      response.headers.forEach((v, k) => {
        const lk = k.toLowerCase();
        if (lk !== 'set-cookie' && lk !== 'content-encoding') outHeaders[k] = v;
      });
      const setCookies = typeof response.headers.getSetCookie === 'function'
        ? response.headers.getSetCookie()
        : (response.headers.get('set-cookie') ? [response.headers.get('set-cookie')] : []);
      if (setCookies.length) {
        // Strip Secure only on local HTTP test origins; preserve all other attributes (HttpOnly, SameSite, Path, Max-Age).
        outHeaders['set-cookie'] = setCookies.map(c => c.replace(/;\s*Secure\b/gi, ''));
      }
      res.writeHead(response.status, outHeaders);
      res.end(Buffer.from(await response.arrayBuffer()));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(String(err?.stack || err));
    }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return {
    origin: `http://${host}:${server.address().port}`,
    close: async () => {
      server.closeAllConnections();
      await new Promise(resolve => server.close(resolve));
    }
  };
}

const assets = jacketAssets90(new URL('../src/assets/jackets90/', import.meta.url));
const prodDB = localDB(':memory:');
const devDB = localDB(':memory:');

for (const stmt of buildDevSeedSql().split('\n').map(s => s.trim()).filter(s => s && !s.startsWith('--'))) {
  await devDB.prepare(stmt).run();
}

const prodEnv = {
  DB: prodDB,
  ASSETS: assets,
  DATA_KEY: '1'.repeat(64),
  LXNS_CATALOG_VERSION: '24000'
};
const devEnv = {
  DB: devDB,
  ASSETS: assets,
  DATA_KEY: '2'.repeat(64),
  DEV_REVISION: 'e'.repeat(40),
  LXNS_CATALOG_VERSION: '24000'
};

const devApp = createDevWorker(worker);

const prodServer = await startWorkerServer({ host: '127.0.0.1', handler: worker, env: prodEnv });
const devServer = await startWorkerServer({
  host: 'localhost',
  handler: devApp,
  env: devEnv,
  transformRootHtml: html => html
    .replace('<html lang="zh-CN">', '<html lang="zh-CN" data-deepchuni-dev="1">')
    .replace('<head>', '<head><meta name="robots" content="noindex, nofollow">')
    .replace('<title>', '<title>【测试站】')
});

prodEnv.PUBLIC_ORIGIN = prodServer.origin;
prodEnv.DEV_HANDOFF_TEST_ORIGIN = devServer.origin;
devEnv.PUBLIC_ORIGIN = devServer.origin;
devEnv.PROD_MIRROR_ORIGIN = prodServer.origin;

// Seed a realistic production account with private QQ, syncWriteLxns=true, sealed credentials, scores, todos, and showcase
const regRes = await worker.fetch(new Request(prodServer.origin + '/api/auth/register', {
  method: 'POST',
  headers: { Origin: prodServer.origin, 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.20.0.1' },
  body: JSON.stringify({ username: 'e2e_prod_user', password: 'ProdBrowserPassword123', displayName: 'AliceProdE2E' })
}), prodEnv, { waitUntil() {} });
assert.equal(regRes.status, 201);
const { user: prodUser } = await regRes.json();

await prodDB.prepare('UPDATE users SET qq=?, preferences_json=? WHERE id=?')
  .bind('987654321', JSON.stringify({ artTheme: 'xvx', syncWriteLxns: true, leaderboard: { mode: 'public', hideLevel: false } }), prodUser.id).run();

const largeScores = [];
for (let i = 0; i < 2000; i++) {
  const sid = 1 + Math.floor(i / 4);
  const diff = i % 4;
  const sc = i % 19 === 0 ? 1010000 : Math.max(960000, 1009400 - (i % 4000));
  largeScores.push({
    id: sid,
    level_index: diff,
    score: sc,
    full_combo: sc === 1010000 ? 'alljusticecritical' : sc >= 1009000 ? 'alljustice' : 'fullcombo',
    full_chain: null
  });
}
const largeChars = Array.from({ length: 120 }, (_, i) => ({ id: 1000 + i, level: 1 + (i % 50), name: 'Chara_' + i }));
const prodPayload = {
  player: { name: 'AliceInGameE2E', rating: 16.82, rating_possession: 'rainbow', friend_code: '7777777777777', level: 82, reborn_count: 1, character: { id: 1000, name: 'Chara_0', level: 50 } },
  scores: largeScores,
  recents: largeScores.slice(0, 30),
  characters: largeChars,
  partial: false,
  meta: { provider: '落雪 LXNS', version: 24527, readAt: '2026-12-17T00:00:00.000Z' }
};
const prodSummary = { player: prodPayload.player, cnRating: 16.82, cnOp: 98500.25, cnOpPct: 97.4, scoreCount: largeScores.length, partial: false };
const directPayload = {
  player: { name: 'AliceDirectE2E', rating: 16.80, rating_possession: 'rainbow', friend_code: '7777777777777', level: 82 },
  scores: largeScores.slice(0, 600),
  recents: [],
  partial: false,
  meta: { provider: 'DeepChuni 直连', version: 24527, readAt: '2026-12-16T00:00:00.000Z' }
};
const nowTs = Date.now();
await prodDB.batch([
  prodDB.prepare(
    "INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,summary_meta,preferences,source_tag,sample_eligible,synced_at,bound_at) VALUES(?,?,?,?,?,?,?,?,?,?,1,?,?)"
  ).bind('prod-e2e-src-1', prodUser.id, 'lxns', 'oauth', '7777777777777', 'SECRET_PROD_BROWSER_TOKEN_DO_NOT_LEAK', JSON.stringify(prodPayload), JSON.stringify(prodSummary), JSON.stringify({ board: 'rainbow', displayName: 'AliceInGameE2E' }), 'cn_arcade', nowTs, nowTs),
  prodDB.prepare(
    "INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,summary_meta,preferences,source_tag,sample_eligible,synced_at,bound_at) VALUES(?,?,?,?,?,?,?,?,?,?,1,?,?)"
  ).bind('prod-e2e-src-2', prodUser.id, 'direct', 'direct', '7777777777777', 'SECRET_DIRECT_BROWSER_CRED', JSON.stringify(directPayload), JSON.stringify({ player: { name: 'AliceDirectE2E', rating: 16.8 }, scoreCount: 600 }), JSON.stringify({ board: 'rainbow' }), 'cn_arcade', nowTs - 1000, nowTs - 1000),
  prodDB.prepare('UPDATE users SET active_source_id=? WHERE id=?').bind('prod-e2e-src-1', prodUser.id),
  prodDB.prepare(
    'INSERT INTO user_todos(id,user_id,song_id,difficulty,target_type,target_value,status,note,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)'
  ).bind('e2e-todo-1', prodUser.id, 106, 3, 'score', 1009000, 'pending', '浏览器端到端待打', nowTs, nowTs),
  prodDB.prepare(
    'INSERT INTO user_showcase199(user_id,handle,showcase_enabled,rival_enabled,bio,pinned_json,updated_at) VALUES(?,?,1,1,?,?,?)'
  ).bind(prodUser.id, 'alice-e2e', '端到端展柜签名', JSON.stringify([{ id: 103, level_index: 3, note: '代表作' }]), nowTs)
]);
const e2eTrophies = Array.from({ length: 500 }, (_, i) => [20000 + i, JSON.stringify({ id: 20000 + i, name: 'E2ETrophy_' + i, color: 'rainbow' })]);
await prodDB.prepare(
  "INSERT INTO source_trophies109(source_id,trophy_id,trophy) SELECT ?,json_extract(value,'$[0]'),json_extract(value,'$[1]') FROM json_each(?)"
).bind('prod-e2e-src-1', JSON.stringify(e2eTrophies)).run();

const browser = await launchBrowser();
const pageErrors = [];
const authorizePosts = [];
const authorizeResponses = [];

try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  const page = await context.newPage();
  page.on('pageerror', e => pageErrors.push(e.message));
  page.on('request', req => {
    const u = new URL(req.url());
    if (req.method() === 'POST' && u.pathname === '/dev-authorize') {
      authorizePosts.push({ url: u.origin + u.pathname, origin: req.headers().origin ?? null, secFetchSite: req.headers()['sec-fetch-site'] ?? null });
    }
  });
  page.on('response', res => {
    const u = new URL(res.url());
    if (u.pathname === '/dev-authorize') {
      authorizeResponses.push({ method: res.request().method(), status: res.status(), referrerPolicy: res.headers()['referrer-policy'] ?? null });
    }
  });

  // -------------------------------------------------------------------------
  // Flow 1: Cancel authorization from /dev-authorize back to dev site
  // -------------------------------------------------------------------------
  await page.goto(devServer.origin);
  await page.waitForFunction(() => typeof current !== 'undefined' && !!current && !document.body.classList.contains('app-loading'));
  await page.locator('#siteAccountBtn').click();
  await page.locator('#devHandoffLoginBtn').waitFor();
  await Promise.all([
    page.waitForURL(u => u.origin === prodServer.origin && u.pathname === '/dev-authorize'),
    page.locator('#devHandoffLoginBtn').click()
  ]);
  await page.getByText('取消返回测试站').click();
  await page.waitForURL(u => u.origin === devServer.origin);
  await page.waitForFunction(() => typeof siteUser !== 'undefined' && siteUser === null && location.search === '');
  assert.equal(await page.evaluate(() => siteUser), null, 'Cancelled handoff must keep user as guest');

  // -------------------------------------------------------------------------
  // Flow 2: Full login (wrong password retry -> valid login) + consent + PKCE
  // -------------------------------------------------------------------------
  await page.locator('#siteAccountBtn').click();
  await page.locator('#devHandoffLoginBtn').waitFor();
  await Promise.all([
    page.waitForURL(u => u.origin === prodServer.origin && u.pathname === '/dev-authorize'),
    page.locator('#devHandoffLoginBtn').click()
  ]);

  // 2a. Wrong password first: must return 401 (NOT 403 ORIGIN) and keep Referrer-Policy: same-origin
  await page.locator('input[name="username"]').fill('e2e_prod_user');
  await page.locator('input[name="password"]').fill('WrongPassword999');
  await Promise.all([
    page.waitForResponse(r => new URL(r.url()).pathname === '/dev-authorize' && r.request().method() === 'POST'),
    page.locator('button[type="submit"]').click()
  ]);
  await page.locator('.err').waitFor();
  assert.match(await page.locator('.err').innerText(), /用户名或密码不正确/);

  // 2b. Correct prod password on the 401 retry page: must submit with non-null Origin and reach consent page
  await page.locator('input[name="username"]').fill('e2e_prod_user');
  await page.locator('input[name="password"]').fill('ProdBrowserPassword123');
  await Promise.all([
    page.waitForSelector('button:has-text("同意并授权登录测试站")'),
    page.locator('button[type="submit"]').click()
  ]);
  const consentBody = await page.locator('main').innerText();
  assert.match(consentBody, /AliceProdE2E/);
  assert.match(consentBody, /AliceInGameE2E/);
  assert.ok(await page.locator('input[name="include_scores"]').isChecked());

  // 2c. Approve consent: real browser POST /dev-authorize -> 303 callback -> PKCE S256 exchange -> dev logged in!
  await Promise.all([
    page.waitForURL(u => u.origin === devServer.origin),
    page.locator('button:has-text("同意并授权登录测试站")').click()
  ]);
  await page.waitForFunction(() =>
    typeof siteUser !== 'undefined' && !!siteUser &&
    typeof current !== 'undefined' && !!current?.sourceId &&
    !isDemo(current) && location.search === ''
  );

  const stateAfterHandoff = await page.evaluate(() => ({
    user: siteUser,
    passwordLoginEnabled: session79?.passwordLoginEnabled,
    devSite: session79?.devSite,
    sourceCount: cloudSources.length,
    sourceMode: cloudSources[0]?.mode,
    playerName: current?.player?.name,
    scoreCount: current?.scores?.length,
    isDemo: isDemo(current),
    devBadgeVisible: Boolean(document.querySelector('#devSiteBadge')?.getBoundingClientRect().width > 0)
  }));
  assert.equal(stateAfterHandoff.user.display_name, 'AliceProdE2E');
  assert.equal(stateAfterHandoff.user.qq, null, 'QQ must never transfer to dev');
  assert.equal(stateAfterHandoff.user.admin_access, false, 'Admin privileges must never transfer');
  assert.equal(stateAfterHandoff.passwordLoginEnabled, false);
  assert.equal(stateAfterHandoff.devSite, true);
  assert.equal(stateAfterHandoff.sourceCount, 2);
  assert.equal(stateAfterHandoff.sourceMode, 'prod-snapshot');
  assert.equal(stateAfterHandoff.playerName, 'AliceInGameE2E');
  assert.equal(stateAfterHandoff.scoreCount, 2000);
  assert.equal(stateAfterHandoff.isDemo, false);
  assert.equal(stateAfterHandoff.devBadgeVisible, true);

  // Verify session persists across full page reload on dev
  const devSourceId = await page.evaluate(() => current.sourceId);
  await page.reload();
  await page.waitForFunction(id => typeof siteUser !== 'undefined' && !!siteUser && current?.sourceId === id && !isDemo(current), devSourceId);

  // Verify browser cookies are isolated between prod (127.0.0.1) and dev (localhost)
  const cookies = await context.cookies();
  const prodSessCookie = cookies.find(c => c.name === 'chuni_session' && c.domain === '127.0.0.1');
  const devSessCookie = cookies.find(c => c.name === 'chuni_session' && c.domain === 'localhost');
  assert.ok(prodSessCookie?.value && devSessCookie?.value, 'Both prod and dev must hold separate session cookies');
  assert.notEqual(prodSessCookie.value, devSessCookie.value, 'Dev session cookie must be independent of prod session cookie');

  // Verify zero secret / friend_code leakage in dev DB and full scores/trophies/todos/showcase transfer
  const devUserRow = await devDB.prepare('SELECT id, password_hash, password_login_enabled, qq, preferences_json FROM users WHERE id=?').bind(stateAfterHandoff.user.id).first();
  const prodUserRow = await prodDB.prepare('SELECT password_hash FROM users WHERE id=?').bind(prodUser.id).first();
  assert.notEqual(devUserRow.password_hash, prodUserRow.password_hash);
  assert.equal(devUserRow.password_login_enabled, 0);
  assert.equal(devUserRow.qq, null);
  assert.equal(JSON.parse(devUserRow.preferences_json).syncWriteLxns, false);

  const devSrcRow = await devDB.prepare('SELECT mode, friend_code, credentials, payload FROM sources WHERE id=?').bind(devSourceId).first();
  assert.equal(devSrcRow.mode, 'prod-snapshot');
  assert.ok(devSrcRow.friend_code.startsWith('snap-'));
  assert.ok(!String(devSrcRow.credentials).includes('SECRET_PROD_BROWSER_TOKEN'));
  assert.ok(!String(devSrcRow.payload).includes('SECRET_PROD_BROWSER_TOKEN'));
  assert.ok(!String(devSrcRow.payload).includes('7777777777777'), 'Raw friend_code must be sanitized');
  assert.equal((await devDB.prepare('SELECT COUNT(*) AS n FROM leaderboard_charts107 WHERE source_id=?').bind(devSourceId).first()).n, 2000);
  assert.equal((await devDB.prepare('SELECT COUNT(*) AS n FROM source_trophies109 WHERE source_id=?').bind(devSourceId).first()).n, 500);
  assert.equal((await devDB.prepare('SELECT COUNT(*) AS n FROM user_todos WHERE user_id=?').bind(stateAfterHandoff.user.id).first()).n, 1);
  assert.equal((await devDB.prepare('SELECT handle FROM user_showcase199 WHERE user_id=?').bind(stateAfterHandoff.user.id).first())?.handle, 'alice-e2e');

  // -------------------------------------------------------------------------
  // Flow 3: Already-logged-in prod user cancels once on consent page, then refreshes snapshot directly
  // -------------------------------------------------------------------------
  await page.locator('#siteAccountBtn').click();
  await page.locator('#devHandoffRefreshBtn').waitFor();
  await Promise.all([
    page.waitForURL(u => u.origin === prodServer.origin && u.pathname === '/dev-authorize'),
    page.locator('#devHandoffRefreshBtn').click()
  ]);
  await page.locator('button:has-text("同意并授权登录测试站")').waitFor();
  await Promise.all([
    page.waitForURL(u => u.origin === devServer.origin),
    page.getByText('取消并返回测试站').click()
  ]);
  await page.waitForFunction(() => typeof siteUser !== 'undefined' && siteUser?.display_name === 'AliceProdE2E' && location.search === '');

  await page.locator('#siteAccountBtn').click();
  await page.locator('#devHandoffRefreshBtn').waitFor();
  await Promise.all([
    page.waitForURL(u => u.origin === prodServer.origin && u.pathname === '/dev-authorize'),
    page.locator('#devHandoffRefreshBtn').click()
  ]);
  await page.locator('button:has-text("同意并授权登录测试站")').waitFor();
  await Promise.all([
    page.waitForURL(u => u.origin === devServer.origin),
    page.locator('button:has-text("同意并授权登录测试站")').click()
  ]);
  await page.waitForFunction(() => typeof siteUser !== 'undefined' && siteUser?.display_name === 'AliceProdE2E' && current?.scores?.length === 2000 && location.search === '');

  assert.equal((await devDB.prepare('SELECT count(*) n FROM external_auth_states').first()).n,0,'cancellation consumes state');
  await page.locator('[data-tab="leaderboard"]').click();
  await page.waitForFunction(()=>document.querySelector('#leaderboardPage')?.innerText.includes('正式站公示'));
  await page.locator('#devBoardScope').click();
  await page.waitForFunction(()=>document.querySelector('#leaderboardPage')?.innerText.includes('测试站本地榜'));
  for(const [width,height] of [[320,568],[375,812],[812,375],[768,1024],[1024,768],[1440,900]]){
    await page.setViewportSize({width,height});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0,`${width}x${height}`);
    assert.ok(await page.locator('#devBoardScope').isVisible());
  }
  // Verify every single native browser form POST to /dev-authorize sent the exact non-null prod origin
  assert.ok(authorizePosts.length >= 4, 'Expected wrong-pwd login, valid login, first approve, and refresh approve POSTs');
  for (const post of authorizePosts) {
    assert.equal(post.origin, prodServer.origin, 'Browser must send non-null same-origin Origin header: ' + JSON.stringify(post));
  }
  // Verify zero 403 responses on /dev-authorize and every HTML 200/401 page sent Referrer-Policy: same-origin
  for (const res of authorizeResponses) {
    assert.notEqual(res.status, 403, 'Real browser flow must never fail with 403 ORIGIN: ' + JSON.stringify(res));
    if (res.status === 200 || res.status === 401) {
      assert.equal(res.referrerPolicy, 'same-origin', 'Authorize HTML must send Referrer-Policy: same-origin: ' + JSON.stringify(res));
    }
  }
  assert.deepEqual(pageErrors, [], 'Expected zero browser pageerrors');

  await context.close();
  console.log('PASS dev-handoff-browser: real Chromium cancel, wrong-pwd retry, login, consent, PKCE S256 exchange, snapshot import, session isolation & refresh (' + authorizePosts.length + ' verified form POSTs)');
} finally {
  await browser.close();
  await devServer.close();
  await prodServer.close();
  devDB.close();
  prodDB.close();
}
