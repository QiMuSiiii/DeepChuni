import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';
import worker from '../worker/index.js';
import { adminConsole } from '../deploy/cloudflare/admin-console.mjs';

const out = process.env.V179_CAPTURE_DIR || '';
if (out) fs.mkdirSync(out, { recursive: true });

const wrapped = {
  async fetch(request, env, ctx) {
    const p = new URL(request.url).pathname;
    return p === '/admin' || p.startsWith('/admin/') || p.startsWith('/api/admin/')
      ? adminConsole(request, env, ctx)
      : worker.fetch(request, env, ctx);
  }
};
const srv = await previewServer({ app: wrapped, overrides: { ADMIN_TOKEN: 'qa-token-179' } });
await srv.DB.prepare('CREATE TABLE IF NOT EXISTS admin_audit(id INTEGER PRIMARY KEY AUTOINCREMENT,action TEXT,subject TEXT,created_at INTEGER)').run();
const browser = await chromium.launch({ channel: 'chrome', headless: true });

try {
  // 1. Admin Console: register bound admin account & login to /admin, publish 3 announcements, pin the oldest via UI button!
  const aCtx = await browser.newContext({ viewport: { width: 1280, height: 840 } });
  const reg = await aCtx.request.post(srv.url + '/api/auth/register', { headers: { Origin: srv.url }, data: { username: 'admin179', password: 'admin179-password' } });
  assert.equal(reg.status(), 201);
  srv.env.ADMIN_USER_ID = (await reg.json()).user.id;
  srv.env.ADMIN_USERNAME = 'admin179';
  const aPage = await aCtx.newPage();
  const pageErrors = [];
  aPage.on('pageerror', e => pageErrors.push('admin: ' + e.message));

  await aPage.goto(srv.url + '/admin?token=qa-token-179');
  await aPage.waitForSelector('[data-view="announcements"]');
  await aPage.locator('[data-view="announcements"]').click();
  await aPage.waitForSelector('[data-create-announcement]');

  for (const [ti, bd] of [
    ['【重要】站内使用指南与常见问题', '这是旧公告，将被置顶在第一位'],
    ['v178 简洁版更新说明', '常规更新公告 1'],
    ['v179 通知提速与置顶上线', '最新常规更新公告 2']
  ]) {
    await aPage.locator('[data-create-announcement]').click();
    await aPage.locator('#announcementTitle100').fill(ti);
    await aPage.locator('#announcementBody100').fill(bd);
    await aPage.locator('#announcementEditor100 button[type="submit"]').click();
    await aPage.locator('#announcementEditor100').waitFor({ state: 'hidden' });
    await aPage.waitForTimeout(80);
  }

  const oldCard = aPage.locator('.social-admin-posts100 .social-post100').filter({ hasText: '站内使用指南' });
  await oldCard.locator('[data-social-pin]').click();
  await aPage.waitForFunction(() => document.querySelector('.social-admin-posts100 .social-post100')?.textContent?.includes('站内使用指南'));
  await aPage.waitForTimeout(150);
  const adminFirstText = await aPage.locator('.social-admin-posts100 .social-post100').first().innerText();
  assert.ok(adminFirstText.includes('置顶') && adminFirstText.includes('取消置顶') && adminFirstText.includes('站内使用指南'), 'Admin must show pinned announcement at #1: ' + adminFirstText);
  if (out) await aPage.screenshot({ path: out + '/01-admin-pinned-announcement.png' });
  await aCtx.close();

  // 2. Player Classic 390px: verify idle prefetch + 0ms SWR open under 500ms lag + pinned slot at #1
  const pCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const pPage = await pCtx.newPage();
  pPage.on('pageerror', e => pageErrors.push('player: ' + e.message));

  await pPage.goto(srv.url);
  await pPage.waitForFunction(() => typeof current !== 'undefined' && current && queryCatalog && !queryBusy);
  await pPage.waitForTimeout(600);
  await pPage.locator('#notificationBell100').click();
  await pPage.locator('#notificationsDialog100 .notice-pinned-slot179 .notice-pin-badge179').waitFor({ timeout: 4000 });

  const classicInbox = await pPage.evaluate(() => ({
    pinnedTitle: document.querySelector('#notificationsDialog100 .notice-pinned-slot179 .notice-title111')?.textContent?.trim() || '',
    allTitles: [...document.querySelectorAll('#notificationsDialog100 .notice-row111 .notice-title111')].map(el => el.textContent.trim())
  }));
  assert.ok(classicInbox.pinnedTitle.includes('置顶') && classicInbox.pinnedTitle.includes('站内使用指南'), JSON.stringify(classicInbox));
  assert.equal(classicInbox.allTitles.length, 3);
  if (out) await pPage.locator('#notificationsDialog100').screenshot({ path: out + '/02-classic-390-pinned-inbox.png' });

  // Cold reload with 500ms artificial delay on /api/announcements -> SWR localStorage cache must paint pinned slot in < 80ms!
  await pPage.route('**/api/announcements?format=summary*', async route => {
    await new Promise(r => setTimeout(r, 500));
    try { await route.continue(); } catch {}
  });
  await pPage.reload();
  await pPage.waitForFunction(() => typeof openNotifications100 === 'function');
  const swrMs = await pPage.evaluate(() => {
    const t0 = performance.now();
    openNotifications100();
    const hasPinned = Boolean(document.querySelector('#notificationsDialog100 .notice-pinned-slot179 .notice-pin-badge179'));
    return { ms: performance.now() - t0, hasPinned };
  });
  assert.equal(swrMs.hasPinned, true, 'SWR cache must paint pinned announcement immediately on cold reload');
  assert.ok(swrMs.ms < 80, 'SWR open under 500ms network lag must be < 80ms, got ' + swrMs.ms);
  await pPage.unroute('**/api/announcements?format=summary*');

  // 3. Clean UI Dark 390px: verify the bell (#notificationBell100; the clean skin's own #cleanTopNotif174 no longer exists) opens pinned slot cleanly
  await pPage.goto(srv.url + '/?ui=clean');
  await pPage.waitForFunction(() => typeof current !== 'undefined' && current && document.documentElement.dataset.uiStyle === 'clean');
  await pPage.evaluate(() => window.DeepChuniCleanUI174.setScheme('dark'));
  await pPage.waitForTimeout(250);
  await pPage.locator('#notificationBell100').click();
  await pPage.locator('#notificationsDialog100 .notice-pinned-slot179 .notice-pin-badge179').waitFor({ timeout: 4000 });
  await pPage.waitForTimeout(150);
  if (out) await pPage.locator('#notificationsDialog100').screenshot({ path: out + '/03-clean-dark-390-pinned-inbox.png' });
  await pCtx.close();

  assert.deepEqual(pageErrors, [], 'Zero page errors allowed: ' + pageErrors.join('; '));
  console.log('PASS v179-notice-speed-and-pin-browser:', JSON.stringify({ swrOpenMs: +swrMs.ms.toFixed(2), classicInbox }));
} finally {
  await browser.close();
  await srv.close();
}
