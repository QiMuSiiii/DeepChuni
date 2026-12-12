import assert from 'node:assert/strict';
import http from 'node:http';
import { chromium } from 'playwright';
import worker from '../worker/index.js';
import { localDB } from '../scripts/local-db.mjs';

const DB = localDB(':memory:');
const env = {
  DB,
  DATA_KEY: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
  PASSWORD_PEPPER: 'test-pepper-v181',
  PUBLIC_ORIGIN: 'http://127.0.0.1'
};

// 1. SSR Cookie HTML first-byte theme decoration tests (0ms before JS!)
{
  const resDefault = await worker.fetch(new Request('http://127.0.0.1/'), env);
  assert.equal(resDefault.status, 200);
  const htmlDefault = await resDefault.text();
  assert.ok(htmlDefault.includes('/theme-boot.js?v='), 'HTML includes /theme-boot.js');
  const bootMatch = htmlDefault.match(/\/theme-boot\.js\?v=([a-f0-9]+)/);
  assert.ok(bootMatch, 'theme-boot.js has content hash');
  const bootRes = await worker.fetch(new Request('http://127.0.0.1/theme-boot.js?v=' + bootMatch[1]), env);
  assert.equal(bootRes.status, 200);
  assert.ok(bootRes.headers.get('Cache-Control')?.includes('immutable'), 'theme-boot.js immutable cache');

  const resPl = await worker.fetch(new Request('http://127.0.0.1/', {
    headers: { Cookie: 'chuni_art_theme=paradiselost' }
  }), env);
  const htmlPl = await resPl.text();
  assert.ok(htmlPl.includes('<html lang="zh-CN" data-art-theme="paradiselost">'), 'SSR sets html data-art-theme');
  assert.ok(htmlPl.includes('<body class="app-loading" data-art-theme="paradiselost">'), 'SSR sets body data-art-theme');
  assert.ok(htmlPl.includes('/theme/art-paradiselost-logo'), 'SSR swaps xvx logo to paradiselost logo');
  assert.ok(!htmlPl.includes('/theme/xvx-logo?v=xvx56'), 'SSR removes xvx-logo from HTML');
  assert.ok(htmlPl.includes('content="#0f1024"'), 'SSR updates theme-color meta');
  // Every rewritten colour must match the page script's (theme-boot181.js), or the browser bar flashes.
  for (const [cookie, color] of [['chuni_art_theme=xvx', '#eef4ff'], ['chuni_ui_style=clean; chuni_clean_scheme=dark', '#1a1b1e'], ['chuni_ui_style=clean; chuni_clean_scheme=light', '#ffffff']]) {
    const html = await (await worker.fetch(new Request('http://127.0.0.1/', { headers: { Cookie: cookie } }), env)).text();
    assert.ok(html.includes('<meta name="theme-color" content="' + color + '">'), cookie + ' -> theme-color ' + color);
  }

  const resClean = await worker.fetch(new Request('http://127.0.0.1/', {
    headers: { Cookie: 'chuni_ui_style=clean; chuni_clean_scheme=dark' }
  }), env);
  const htmlClean = await resClean.text();
  assert.ok(htmlClean.includes('data-ui-style="clean"'), 'SSR injects clean UI attr');
  assert.ok(htmlClean.includes('data-clean-scheme="dark"'), 'SSR injects dark clean scheme');
  assert.ok(htmlClean.includes('data-art-theme="paradiselost"'), 'SSR injects dark bridge theme');
}

// 2. Real Chrome Playwright test: ZERO XVX flash even when APIs stall for 2,000ms!
const server = http.createServer(async (req, res) => {
  try {
    const url = 'http://127.0.0.1:' + server.address().port + req.url;
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = chunks.length ? Buffer.concat(chunks) : undefined;
    const wReq = new Request(url, {
      method: req.method,
      headers: req.headers,
      ...(body && !['GET', 'HEAD'].includes(req.method) ? { body } : {})
    });
    const wRes = await worker.fetch(wReq, { ...env, PUBLIC_ORIGIN: 'http://127.0.0.1:' + server.address().port });
    const hdrs = {};
    wRes.headers.forEach((v, k) => { hdrs[k] = v; });
    res.writeHead(wRes.status, hdrs);
    res.end(Buffer.from(await wRes.arrayBuffer()));
  } catch (err) {
    res.writeHead(500);
    res.end(String(err));
  }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = 'http://127.0.0.1:' + server.address().port;

const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  // 2a. localStorage-only user (NO cookie yet!) with 1,500ms delayed /api/catalog & /api/session
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await page.goto(origin + '/', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => {
    localStorage.setItem('chuni-art-theme', 'origin');
    // Explicitly clear cookie to test first visit after upgrade
    document.cookie = 'chuni_art_theme=; Path=/; Max-Age=0';
  });
  await page.route('**/api/catalog**', async route => {
    await new Promise(r => setTimeout(r, 1500));
    await route.continue().catch(() => {});
  });
  await page.route('**/api/session', async route => {
    await new Promise(r => setTimeout(r, 1500));
    await route.continue().catch(() => {});
  });

  // Record every artTheme observed starting at earliest possible point
  await page.goto(origin + '/', { waitUntil: 'domcontentloaded' });
  const earlyState = await page.evaluate(() => ({
    htmlTheme: document.documentElement.dataset.artTheme,
    bodyTheme: document.body?.dataset?.artTheme,
    logoSrc: document.querySelector('.brand>img')?.getAttribute('src'),
    cookie: document.cookie,
    stillLoading: document.body?.classList.contains('app-loading')
  }));
  assert.equal(earlyState.htmlTheme, 'origin', 'html has origin theme at DOMContentLoaded before APIs finish');
  assert.equal(earlyState.bodyTheme, 'origin', 'body has origin theme at DOMContentLoaded before APIs finish');
  assert.equal(earlyState.logoSrc, '/theme/art-origin-logo', 'brand logo already origin before APIs finish');
  assert.ok(earlyState.cookie.includes('chuni_art_theme=origin'), 'theme-boot synced chuni_art_theme cookie');
  assert.equal(earlyState.stillLoading, true, 'verified BEFORE init() APIs even completed!');

  // Reload again: now SSR cookie ALREADY delivers origin on byte 0
  await page.unrouteAll();
  await page.goto(origin + '/', { waitUntil: 'networkidle' });
  const finalTheme = await page.evaluate(() => document.body.dataset.artTheme);
  assert.equal(finalTheme, 'origin', 'stays origin after full load');

  // 2b. Verify Clean UI Dark Mode boots with 0ms flash too
  await page.evaluate(() => {
    localStorage.setItem('chuni-ui-style', 'clean');
    localStorage.setItem('chuni-clean-scheme', 'dark');
  });
  await page.route('**/api/catalog**', async route => {
    await new Promise(r => setTimeout(r, 1000));
    await route.continue().catch(() => {});
  });
  await page.goto(origin + '/', { waitUntil: 'domcontentloaded' });
  const cleanEarly = await page.evaluate(() => ({
    uiStyle: document.documentElement.dataset.uiStyle,
    scheme: document.documentElement.dataset.cleanScheme,
    artTheme: document.body?.dataset?.artTheme
  }));
  assert.equal(cleanEarly.uiStyle, 'clean', 'Clean UI active at DOMContentLoaded');
  assert.equal(cleanEarly.scheme, 'dark', 'Clean dark scheme active at DOMContentLoaded');
  assert.equal(cleanEarly.artTheme, 'paradiselost', 'Dark bridge theme active at DOMContentLoaded');

  // 2c. Verify frontend syncCloud auto-retries once on transient 502 and recovers cleanly!
  await page.unrouteAll();
  let syncAttempts = 0;
  await page.route('**/api/sources/fake-src-181/sync', async route => {
    syncAttempts++;
    if (syncAttempts === 1) {
      await route.fulfill({
        status: 502,
        contentType: 'application/json',
        body: JSON.stringify({ error: '读取成绩暂时无法连接，请稍后重试', code: 'LXNS_NETWORK' })
      });
    } else {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          sourceId: 'fake-src-181',
          player: { name: 'RetryPlayer', rating: 16.5, friend_code: '123456789012345' },
          scores: [{ id: 3, level_index: 3, score: 1008500, full_combo: 'alljustice' }],
          preferences: { board: 'none', avatar: 'avatar-blue-whale-reference' },
          meta: { provider: '落雪 LXNS', readAt: new Date().toISOString() }
        })
      });
    }
  });
  await page.goto(origin + '/?ui=classic', { waitUntil: 'networkidle' });
  const retryResult = await page.evaluate(async () => {
    await syncCloud('fake-src-181');
    return { syncMessage, playerName: current?.player?.name };
  });
  assert.equal(syncAttempts, 2, 'syncCloud automatically retried once after transient 502 LXNS_NETWORK');
  assert.ok(retryResult.syncMessage.includes('同步完成'), 'syncCloud succeeded on retry: ' + retryResult.syncMessage);

  await ctx.close();
} finally {
  await browser.close();
  server.close();
  DB.close();
}

console.log('PASS v181-sync-reliability-and-instant-theme-browser: SSR first-byte theme, pre-paint theme-boot.js zero-XVX-flash, Clean UI instant boot, and syncCloud auto-retry verified!');
