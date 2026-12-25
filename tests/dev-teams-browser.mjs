import assert from 'node:assert/strict';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { mkdtempSync, rmSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import cfApp from '../deploy/cloudflare/app.mjs';
import { localDB } from '../scripts/local-db.mjs';
import { jacketAssets90 } from '../scripts/jacket-assets90.mjs';

const SHOT_DIR = process.env.TEAM_SHOT_DIR || '';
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
    ...(devSite ? { DEV_SITE: '1' } : { ENVIRONMENT: 'production' })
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
    DB,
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
  if (SHOT_DIR) await mkdir(SHOT_DIR, { recursive: true });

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
    assert.equal(await page.locator('#teamTabBtn').count(), 0, 'Top-level Team tab must be hidden on prod');
    assert.equal(await page.locator('#homeTeamPlate').count(), 0, 'Home Team Plate must be hidden on prod');
    assert.equal(await page.locator('#sidebarTeamBadge').count(), 0, 'Sidebar Team badge must be hidden on prod');
    await page.locator('nav.tabs button[data-tab="leaderboard"]').click();
    await page.locator('#leaderboardPage .lb-tabs107').waitFor();
    assert.equal(await page.locator('[data-lb-type="team"]').count(), 0, 'Team leaderboard tab must be hidden on prod');
    await page.locator('#activityTabBtn').click();
    await page.locator('#activityPage .ah-subtab').first().waitFor();
    assert.equal(await page.locator('[data-ah-tab="teams"]').count(), 0, 'Activity Hub teams subtab must be hidden on prod');
    assert.equal(reqs.some(p => p.includes('/teams')), false, 'Team chunk/CSS must not load on prod');
    await ctx.close();
    console.log('✓ 1. Production browser isolation verified');
  }

  // 3. Dev-site E2E: Create Team -> Home Passport Plate -> Course -> Bulletin -> Check-in -> Leaderboard -> Stacked Dialogs -> Responsive
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push('dev-player: ' + e.message));
    await page.addInitScript(() => { window.__xssFired = false; });

    await page.goto(devSrv.url, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => typeof current !== 'undefined' && !queryBusy);

    // Register & attach a real synced source so Home Player Passport Card & Team Course Scoreboard render richly
    const regUser = await page.evaluate(async () => {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'e2e_captain', password: 'TestPass1234!', displayName: 'E2E队长' })
      });
      if (!res.ok) throw new Error('register failed');
      return (await res.json()).user;
    });
    const now = Date.now();
    const srcPayload = {
      player: { name: 'E2E队长', level: 88, reborn_count: 2, rating: 17.12, rating_possession: 'rainbow', trophy: { name: 'ALL JUSTICE', color: 'rainbow' }, character: { id: 480, name: '明坂 芹菜', level: 100 } },
      scores: [
        { id: 7, level_index: 3, score: 1009450, full_combo: 'alljustice' },
        { id: 33, level_index: 3, score: 1008900, full_combo: 'fullcombo' },
        { id: 61, level_index: 3, score: 1010000, full_combo: 'alljusticecritical' }
      ],
      meta: { version: 24500 }
    };
    const srcSummary = { player: srcPayload.player, cnOp: 112000, cnOpMax: 120000, cnOpPct: 93.33, cnRating: 17.12, partial: false, scoreCount: 3 };
    await devSrv.DB.prepare(
      `INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,summary_meta,synced_at,sample_eligible,source_tag)
       VALUES('src-e2e-cap',?,'lxns','oauth','110022003300','',?,?,?,?,1,'cn_arcade')`
    ).bind(regUser.id, JSON.stringify(srcPayload), JSON.stringify({ avatar: 'character-10', board: 'rainbow' }), JSON.stringify(srcSummary), now).run();
    await devSrv.DB.prepare('UPDATE users SET active_source_id=? WHERE id=?').bind('src-e2e-cap', regUser.id).run();

    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForFunction(() => typeof siteUser !== 'undefined' && siteUser?.username === 'e2e_captain');

    // Verify top-level Team nav tab exists right after Leaderboard on dev
    await page.locator('#teamTabBtn').waitFor();

    // Also verify Activity Hub -> 小队 sub-tab still works seamlessly
    await page.locator('#activityTabBtn').click();
    await page.locator('[data-ah-tab="teams"]').waitFor();
    await page.locator('[data-ah-tab="teams"]').click();
    await page.locator('[data-tm-create]').first().waitFor();

    // Create team via form dialog with notice + XSS attempt in bio
    await page.locator('[data-tm-create]').first().click();
    await page.locator('#teamFormDialog[open]').waitFor();
    await page.locator('#tmFormName').fill('星光测试队');
    await page.locator('#tmFormTag').fill('STAR');
    await page.locator('#tmFormBio').fill('欢迎加入 <img src=x onerror="window.__xssFired=true">');
    await page.locator('#tmFormNotice').fill('每周五晚一起推队内三曲课题，记得每日打卡！');
    await page.locator('#tmFormSubmit').click();

    // Wait for My Team panel to appear with invite code, notice & check-in button
    await page.locator('.tm-code').waitFor();
    const inviteCode = (await page.locator('.tm-code').textContent()).trim();
    assert.match(inviteCode, /^[A-Z0-9]{8}$/);
    assert.equal(await page.evaluate(() => window.__xssFired), false, 'XSS payload must never execute');
    assert.ok((await page.locator('.tm-notice-box').textContent()).includes('每周五晚一起推队内三曲课题'));

    // Perform daily check-in
    await page.locator('[data-tm-checkin]').click();
    await page.waitForFunction(() => document.querySelector('[data-tm-checkin]')?.textContent?.includes('今日已打卡'));

    // Switch to Profile Home -> verify CHUNITHM-NET Official Home Passport Team Plate & Sidebar Team Badge!
    await page.locator('nav.tabs button[data-tab="profile"]').click();
    await page.locator('#homeTeamPlate').waitFor();
    await page.locator('#sidebarTeamBadge').waitFor();
    const homePlateText = await page.locator('#homeTeamPlate').textContent();
    assert.ok(homePlateText.includes('STAR') && homePlateText.includes('星光测试队') && homePlateText.includes('已打卡'));
    const plateOverlap = await page.evaluate(() => {
      const plate = document.getElementById('homeTeamPlate')?.getBoundingClientRect();
      const spans = [...document.querySelectorAll('#profilePage .player-home > .profile-top > span')].map(s => s.getBoundingClientRect());
      if (!plate) return true;
      return spans.some(r => !(plate.right <= r.left + 1 || plate.left >= r.right - 1 || plate.bottom <= r.top + 1 || plate.top >= r.bottom - 1));
    });
    assert.equal(plateOverlap, false, '#homeTeamPlate must never overlap .profile-top corner badges on desktop');
    if (SHOT_DIR) {
      await page.locator('#profilePage .player-home').screenshot({ path: path.join(SHOT_DIR, 'team-home-plate-1440.png') });
    }

    // Click #homeTeamPlate -> navigates straight to standalone top-level #teamPage!
    await page.locator('#homeTeamPlate').click();
    await page.locator('#teamPage:not([hidden]) .tm-hero').waitFor();

    // Set Team Original Course (3 songs) via #teamCourseDialog
    await page.locator('#teamPage [data-tm-mysec="course"]').click();
    await page.locator('#teamPage [data-tm-course-edit]').click();
    await page.locator('#teamCourseDialog[open]').waitFor();
    await page.locator('#tmCourseTitle').fill('圣诞热身三连打');
    await page.locator('#tmCourseNote').fill('目标全曲 SSS+');
    await page.locator('#tmCourseResults .tm-sr-item').first().waitFor();
    // Pick 3 songs (ids 7, 33, 61 via search)
    for (const sid of ['7', '33', '61']) {
      await page.locator('#tmCourseSearch').fill(sid);
      await page.locator(`#tmCourseResults [data-tm-add-id="${sid}"][data-tm-add-diff="3"]`).first().click();
    }
    await page.locator('#tmCourseSubmit').click();
    await page.waitForFunction(() => !document.querySelector('#teamCourseDialog')?.open);
    await page.locator('#teamPage .tm-course-song').first().waitFor();
    assert.equal(await page.locator('#teamPage .tm-course-song').count(), 3, 'Team Original Course must render 3 songs');
    assert.ok((await page.locator('#teamPage .tm-course-board').textContent()).includes('3,028,350'), 'Team Course scoreboard must sum the 3 synced scores');
    if (SHOT_DIR) {
      await page.locator('#teamPage').screenshot({ path: path.join(SHOT_DIR, 'team-page-course-1440.png') });
    }

    // Team Bulletin Board post + pin + Activity Logs
    await page.locator('#teamPage [data-tm-mysec="board"]').click();
    await page.locator('#tmPostInput').fill('大家今晚来推圣诞热身三连打！');
    await page.locator('#tmPostSubmit').click();
    await page.locator('#teamPage .tm-post').first().waitFor();
    await page.locator('#teamPage [data-tm-post-pin]').first().click();
    await page.locator('#teamPage .tm-post.is-pinned').waitFor();
    assert.ok(await page.locator('#teamPage .tm-log-row').count() >= 3, 'Activity logs timeline must render recent events');
    if (SHOT_DIR) {
      await page.locator('#teamPage').screenshot({ path: path.join(SHOT_DIR, 'team-page-board-1440.png') });
    }

    // Back to roster tab for desktop & mobile screenshots
    await page.locator('#teamPage [data-tm-mysec="roster"]').click();
    await page.locator('#teamPage .tm-member-row').first().waitFor();
    if (SHOT_DIR) {
      await page.locator('#teamPage').screenshot({ path: path.join(SHOT_DIR, 'team-page-roster-1440.png') });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(100);
      await page.locator('#teamPage').screenshot({ path: path.join(SHOT_DIR, 'team-page-roster-390.png') });
      await page.locator('nav.tabs button[data-tab="profile"]').click();
      await page.locator('#homeTeamPlate').waitFor();
      await page.locator('#profilePage .player-home').screenshot({ path: path.join(SHOT_DIR, 'team-home-plate-390.png') });
      await page.setViewportSize({ width: 1440, height: 900 });
    }

    // Switch to Leaderboard -> Team 排行 tab
    await page.locator('nav.tabs button[data-tab="leaderboard"]').click();
    await page.locator('[data-lb-type="team"]').waitFor();
    await page.locator('[data-lb-type="team"]').click();
    await page.locator('#lbTeamHost .tm-lb-row').first().waitFor();

    const lbText = await page.locator('#lbTeamHost').textContent();
    assert.ok(lbText.includes('星光测试队'), 'Created team must appear on Team Leaderboard');
    assert.ok(lbText.includes('STAR'), 'Team tag must appear on Team Leaderboard');
    assert.ok(lbText.includes('队内课题'), 'Course badge must appear on Team Leaderboard');
    assert.ok(lbText.includes('测试站预览规则'), 'Preview rule disclaimer must be visible');
    if (SHOT_DIR) {
      await page.locator('#leaderboardPage .lb-container107').screenshot({ path: path.join(SHOT_DIR, 'team-leaderboard-1440.png') });
    }

    // Click row -> opens Team Detail dialog -> open Edit Team dialog stacked ON TOP
    await page.locator('#lbTeamHost .tm-lb-row').first().click();
    await page.locator('#teamDetailDialog[open]').waitFor();
    assert.ok((await page.locator('#teamDetailDialog').textContent()).includes('<img src=x'));
    assert.equal(await page.evaluate(() => window.__xssFired), false);

    await page.locator('#tmDlgEditBtn').click();
    await page.locator('#teamFormDialog[open]').waitFor();
    assert.equal(await page.locator('#teamDetailDialog[open]').count(), 1, 'Parent detail dialog must stay open beneath child edit dialog');
    await page.locator('#tmFormCancel').click();
    await page.waitForFunction(() => !document.querySelector('#teamFormDialog')?.open);
    assert.equal(await page.locator('#teamDetailDialog[open]').count(), 1, 'Closing child dialog must return to parent detail dialog');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('#teamDetailDialog')?.open);

    // Check responsive viewports (320x568, 390x844, 1440x900) on BOTH Team Leaderboard & standalone Team page + dark theme
    for (const vp of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 1440, height: 900 }]) {
      await page.setViewportSize(vp);
      await page.waitForTimeout(100);
      const overflowLb = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(overflowLb <= 1, `Horizontal overflow ${overflowLb}px at ${vp.width}x${vp.height} on Team Leaderboard`);
    }
    await page.locator('#teamTabBtn').click();
    await page.locator('#teamPage:not([hidden]) .tm-hero').waitFor();
    for (const vp of [{ width: 320, height: 568 }, { width: 390, height: 844 }]) {
      await page.setViewportSize(vp);
      await page.waitForTimeout(100);
      const overflowTm = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(overflowTm <= 1, `Horizontal overflow ${overflowTm}px at ${vp.width}x${vp.height} on Team Page`);
    }
    if (SHOT_DIR) {
      await page.evaluate(() => {
        if (typeof setArtTheme === 'function') setArtTheme('paradiselost');
        else document.body.dataset.artTheme = 'paradiselost';
      });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(100);
      await page.locator('#teamPage').screenshot({ path: path.join(SHOT_DIR, 'team-page-dark-390.png') });
    }
    await ctx.close();

    // Guest view check on Dev: sees Team Leaderboard & Detail without inviteCode or internal notice
    const guestCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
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
    assert.equal(await guestPage.locator('#teamDetailDialog .tm-notice-box').count(), 0, 'Guest must never see internal notice');
    await guestCtx.close();

    console.log('✓ 2. Dev-site browser E2E verified (Home Plate, Standalone Team Page, Course, Bulletin, Logs, Leaderboard, Stacked Dialogs, Mobile/Desktop/Dark)');
  }

  assert.deepEqual(errors, [], 'Unexpected page errors: ' + errors.join('; '));
  console.log('PASS: dev-teams-browser');
} finally {
  await browser.close();
  await prodSrv.close();
  await devSrv.close();
  rmSync(tmpDir, { recursive: true, force: true });
}
