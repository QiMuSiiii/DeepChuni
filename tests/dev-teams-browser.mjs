import assert from 'node:assert/strict';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { mkdtempSync, rmSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import cfApp from '../deploy/cloudflare/app.mjs';
import { localDB } from '../scripts/local-db.mjs';
import { jacketAssets90 } from '../scripts/jacket-assets90.mjs';

const tmpDir = mkdtempSync(path.join(os.tmpdir(), 'dc-teams-browser-'));
const publicDir = fileURLToPath(new URL('../deploy/cloudflare/public', import.meta.url));
const baseJacketAssets = jacketAssets90(new URL('../src/assets/jackets90/', import.meta.url));

// 1. Static CSS hygiene check
{
  const teamsCss = await readFile('src/teams.css', 'utf8');
  assert.match(teamsCss, /@layer components \{/);
  assert.doesNotMatch(teamsCss, /!important|:not\(#/, 'teams.css must not contain priority hacks');
}

async function startServer({ devSite }) {
  const dbPath = path.join(tmpDir, (devSite ? 'dev' : 'prod') + '.sqlite');
  const DB = localDB(dbPath);
  const ASSETS = {
    async fetch(req) {
      const u = new URL(req.url);
      if (u.pathname.startsWith('/_bundled/') || u.pathname === '/index.html' || u.pathname === '/app.js' || u.pathname === '/app.css') {
        try {
          return new Response(await readFile(path.join(publicDir, u.pathname.replace(/^\//, ''))), { status: 200 });
        } catch {}
      }
      return baseJacketAssets.fetch(req);
    }
  };
  const env = {
    ASSETS,
    DB,
    DATA_KEY: '67'.repeat(32),
    ADMIN_TOKEN: 'test-admin-team-token-2026-min24',
    ...(devSite ? { DEV_SITE: '1' } : {})
  };
  const server = http.createServer(async (req, res) => {
    try {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const urlStr = 'http://127.0.0.1:' + server.address().port + req.url;
      const u = new URL(urlStr);
      const init = { method: req.method, headers: req.headers };
      if (!['GET', 'HEAD'].includes(req.method)) {
        init.body = Buffer.concat(chunks);
        init.duplex = 'half';
      }
      const request = new Request(urlStr, init);
      const ctx = { waitUntil: p => p.catch(() => {}) };
      let response = await cfApp.fetch(request, env, ctx);
      if (devSite && (u.pathname === '/' || u.pathname === '/index.html') && response.ok) {
        const html = (await response.text()).replace('<html lang="zh-CN">', '<html lang="zh-CN" data-deepchuni-dev="1">');
        const h = new Headers(response.headers);
        h.delete('content-length');
        response = new Response(html, { status: response.status, headers: h });
      }
      if (devSite && u.pathname === '/api/session' && response.ok) {
        const data = await response.json();
        data.devSite = true;
        const h = new Headers(response.headers);
        h.delete('content-length');
        response = new Response(JSON.stringify(data), { status: response.status, headers: h });
      }
      const hdrs = new Headers(response.headers);
      const setCookies = typeof hdrs.getSetCookie === 'function'
        ? hdrs.getSetCookie()
        : (hdrs.has('set-cookie') ? [hdrs.get('set-cookie')] : []);
      hdrs.delete('set-cookie');
      const outHeaders = Object.fromEntries(hdrs);
      if (setCookies.length) outHeaders['set-cookie'] = setCookies.map(c => c.replace(/;\s*Secure/gi, ''));
      res.writeHead(response.status, outHeaders);
      res.end(Buffer.from(await response.arrayBuffer()));
    } catch (e) {
      res.writeHead(500);
      res.end('Server error: ' + e.message);
    }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return {
    url: 'http://127.0.0.1:' + server.address().port,
    close: async () => {
      server.closeAllConnections();
      await new Promise(resolve => server.close(resolve));
      DB.close();
    }
  };
}

const prodSrv = await startServer({ devSite: false });
const devSrv = await startServer({ devSite: true });
const browser = await chromium.launch({
  channel: process.env.CHROMIUM_CHANNEL || (process.platform === 'win32' ? 'chrome' : undefined),
  headless: true
});
const errors = [];

try {
  // 2. Production isolation in real browser
  {
    const prodApi = await fetch(prodSrv.url + '/api/teams/leaderboard');
    assert.equal(prodApi.status, 404);
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push('prod: ' + e.message));
    const reqs = [];
    page.on('request', r => reqs.push(new URL(r.url()).pathname));
    await page.goto(prodSrv.url, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => typeof current !== 'undefined' && current?.demoScope && !queryBusy);
    await page.locator('nav.tabs button[data-tab="leaderboard"]').click();
    await page.locator('#leaderboardPage .lb-tabs107').waitFor();
    assert.equal(await page.locator('[data-lb-type="team"]').count(), 0, 'Team leaderboard tab must be hidden on prod');
    assert.equal(await page.locator('#activityTabBtn').count(), 0, 'Activity hub tab must be hidden on prod');
    assert.equal(reqs.some(p => p.includes('/teams')), false, 'Team chunk/CSS must not load on prod');
    await ctx.close();
    console.log('✓ 1. Production browser isolation verified');
  }

  // 3. Dev-site E2E: Create Team -> Check-in -> Leaderboard -> Stacked Dialogs -> XSS & Responsive Check
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push('dev-player: ' + e.message));
    await page.addInitScript(() => { window.__xssFired = false; });

    await page.goto(devSrv.url, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => typeof current !== 'undefined' && !queryBusy);

    // Register via API in browser context so cookie is set cleanly
    await page.evaluate(async () => {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'e2e_captain', password: 'TestPass1234!', displayName: 'E2E队长' })
      });
      if (!res.ok) throw new Error('register failed');
    });
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForFunction(() => typeof siteUser !== 'undefined' && siteUser?.username === 'e2e_captain');

    // Open Activity Hub -> 小队 sub-tab
    await page.locator('#activityTabBtn').click();
    await page.locator('[data-ah-tab="teams"]').waitFor();
    await page.locator('[data-ah-tab="teams"]').click();
    await page.locator('[data-tm-create]').first().waitFor();

    // Create team via form dialog with XSS attempt in bio
    await page.locator('[data-tm-create]').first().click();
    await page.locator('#teamFormDialog[open]').waitFor();
    await page.locator('#tmFormName').fill('星光测试队');
    await page.locator('#tmFormTag').fill('STAR');
    await page.locator('#tmFormBio').fill('欢迎加入 <img src=x onerror="window.__xssFired=true">');
    await page.locator('#tmFormSubmit').click();

    // Wait for My Team panel to appear with invite code & check-in button
    await page.locator('.tm-code').waitFor();
    const inviteCode = (await page.locator('.tm-code').textContent()).trim();
    assert.match(inviteCode, /^[A-Z0-9]{8}$/);
    assert.equal(await page.evaluate(() => window.__xssFired), false, 'XSS payload must never execute');

    // Perform daily check-in
    await page.locator('[data-tm-checkin]').click();
    await page.waitForFunction(() => document.querySelector('[data-tm-checkin]')?.textContent?.includes('今日已打卡'));

    // Switch to Leaderboard -> Team 排行 tab
    await page.locator('nav.tabs button[data-tab="leaderboard"]').click();
    await page.locator('[data-lb-type="team"]').waitFor();
    await page.locator('[data-lb-type="team"]').click();
    await page.locator('#lbTeamHost .tm-lb-row').first().waitFor();

    const lbText = await page.locator('#lbTeamHost').textContent();
    assert.ok(lbText.includes('星光测试队'), 'Created team must appear on Team Leaderboard');
    assert.ok(lbText.includes('STAR'), 'Team tag must appear on Team Leaderboard');
    assert.ok(lbText.includes('测试站预览规则'), 'Preview rule disclaimer must be visible');

    // Click row -> opens Team Detail dialog -> open Edit Team dialog stacked ON TOP
    await page.locator('#lbTeamHost .tm-lb-row').first().click();
    await page.locator('#teamDetailDialog[open]').waitFor();
    assert.ok((await page.locator('#teamDetailDialog').textContent()).includes('<img src=x'));
    assert.equal(await page.evaluate(() => window.__xssFired), false);

    await page.locator('#tmDlgEditBtn').click();
    await page.locator('#teamFormDialog[open]').waitFor();
    // Both dialogs open simultaneously (DialogStack hierarchy rule)
    assert.equal(await page.locator('#teamDetailDialog[open]').count(), 1, 'Parent detail dialog must stay open beneath child edit dialog');
    await page.locator('#tmFormCancel').click();
    await page.waitForFunction(() => !document.querySelector('#teamFormDialog')?.open);
    assert.equal(await page.locator('#teamDetailDialog[open]').count(), 1, 'Closing child dialog must return to parent detail dialog');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('#teamDetailDialog')?.open);

    // Check responsive viewports (320x568, 375x812, 1440x900) + dark theme zero overflow
    for (const vp of [{ width: 320, height: 568 }, { width: 375, height: 812 }, { width: 1440, height: 900 }]) {
      await page.setViewportSize(vp);
      await page.waitForTimeout(100);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(overflow <= 1, `Horizontal overflow ${overflow}px at ${vp.width}x${vp.height} on Team Leaderboard`);
    }
    await ctx.close();

    // Guest view check on Dev: sees Team Leaderboard & Detail without inviteCode
    const guestCtx = await browser.newContext({ viewport: { width: 375, height: 812 } });
    const guestPage = await guestCtx.newPage();
    guestPage.on('pageerror', e => errors.push('dev-guest: ' + e.message));
    await guestPage.goto(devSrv.url, { waitUntil: 'networkidle' });
    await guestPage.waitForFunction(() => typeof current !== 'undefined' && !queryBusy);
    await guestPage.locator('nav.tabs button[data-tab="leaderboard"]').click();
    await guestPage.locator('[data-lb-type="team"]').waitFor();
    await guestPage.locator('[data-lb-type="team"]').click();
    await guestPage.locator('#lbTeamHost .tm-lb-row').first().waitFor();
    await guestPage.locator('#lbTeamHost .tm-lb-row').first().click();
    await guestPage.locator('#teamDetailDialog[open]').waitFor();
    assert.equal(await guestPage.locator('#teamDetailDialog .tm-code').count(), 0, 'Guest must never see inviteCode');
    await guestCtx.close();

    console.log('✓ 2. Dev-site browser E2E verified (Hub, Leaderboard, Stacked Dialogs, XSS safety, Mobile/Desktop viewports)');
  }

  assert.deepEqual(errors, [], 'Unexpected page errors: ' + errors.join('; '));
  console.log('PASS: dev-teams-browser');
} finally {
  await browser.close();
  await prodSrv.close();
  await devSrv.close();
  rmSync(tmpDir, { recursive: true, force: true });
}
