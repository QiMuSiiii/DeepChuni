import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';
import worker from '../worker/index.js';
import { localDB } from '../scripts/local-db.mjs';

const DB = localDB(':memory:');
const pubDir = path.resolve('deploy/cloudflare/public');
const ASSETS = {
  async fetch(req) {
    const u = new URL(req.url);
    const fp = path.join(pubDir, decodeURIComponent(u.pathname));
    if (fs.existsSync(fp) && fs.statSync(fp).isFile()) {
      const ext = path.extname(fp).toLowerCase();
      const ct = ext === '.webp' ? 'image/webp' : ext === '.png' ? 'image/png' : ext === '.css' ? 'text/css' : ext === '.js' ? 'application/javascript' : ext === '.json' ? 'application/json' : 'application/octet-stream';
      return new Response(fs.readFileSync(fp), { status: 200, headers: { 'content-type': ct } });
    }
    return new Response('Not Found', { status: 404 });
  }
};
const env = {
  DB,
  ASSETS,
  DATA_KEY: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
  PASSWORD_PEPPER: 'test-pepper-v203',
  PUBLIC_ORIGIN: 'https://deepchuni.xyz',
  QQ_BOT_APP_ID: '1905976861',
  QQ_BOT_SECRET: 'test-secret-v203',
  BROWSER: {}
};

const server = http.createServer(async (req, res) => {
  try {
    const url = 'http://127.0.0.1:' + server.address().port + req.url;
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = chunks.length ? Buffer.concat(chunks) : undefined;
    const wReq = new Request(url, { method: req.method, headers: req.headers, ...(body && !['GET', 'HEAD'].includes(req.method) ? { body } : {}) });
    const wRes = await worker.fetch(wReq, { ...env, PUBLIC_ORIGIN: 'http://127.0.0.1:' + server.address().port });
    res.writeHead(wRes.status, Object.fromEntries(wRes.headers.entries()));
    res.end(Buffer.from(await wRes.arrayBuffer()));
  } catch (err) {
    res.writeHead(500);
    res.end(String(err));
  }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const baseUrl = 'http://127.0.0.1:' + server.address().port;
const outDir = 'C:/Users/Cheems/AppData/Local/Temp/opencode/v203-verify';
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const errors = [];
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', e => errors.push(String(e)));

  await page.goto(baseUrl + '/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#profilePage .player-home .profile-rating .rating-label', { timeout: 15000 });

  // Switch to sample-extreme92 (无底板虹极 17.10) AND also verify default sample-rainbow (17.37)
  const checkRatingCenter = async (p, tag) => {
    const m = await p.evaluate(() => {
      const lbl = document.querySelector('#profilePage .profile-rating > .rating-label');
      const val = document.querySelector('#profilePage .profile-rating > .rating-tone');
      const lr = lbl.getBoundingClientRect();
      const vr = val.getBoundingClientRect();
      const sceneBefore = getComputedStyle(document.querySelector('.xvx-scene'), '::before').backgroundImage;
      const sceneAfter = getComputedStyle(document.querySelector('.xvx-scene'), '::after').backgroundImage;
      const goldBtn = getComputedStyle(document.querySelector('#globalSync'));
      return {
        labelText: lbl.textContent.trim(),
        hasStarEl: Boolean(document.querySelector('.rating-star127')),
        labelCenterX: lr.left + lr.width / 2,
        valCenterX: vr.left + vr.width / 2,
        deltaPx: Math.abs((lr.left + lr.width / 2) - (vr.left + vr.width / 2)),
        sceneBefore,
        sceneAfter,
        goldColor: goldBtn.color,
        overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth
      };
    });
    assert.equal(m.labelText, '【虹极】', `${tag}: label strictly 【虹极】 without star`);
    assert.equal(m.hasStarEl, false, `${tag}: zero .rating-star127 elements`);
    assert.ok(m.deltaPx <= 1.5, `${tag}: 【虹极】 centered cleanly over Rating (delta=${m.deltaPx.toFixed(2)}px)`);
    assert.ok(!m.sceneBefore.includes('art-xvx-globe'), `${tag}: ugly green globe removed`);
    assert.ok(!m.sceneAfter.includes('art-xvx-corner'), `${tag}: ugly neon corner slash removed`);
    assert.equal(m.goldColor, 'rgb(12, 36, 72)', `${tag}: XVX bright glacier-prism CTA has crisp dark-sapphire ink`);
    assert.equal(m.overflow, false, `${tag}: 0 horizontal overflow`);
  };

  await checkRatingCenter(page, 'Desktop 1440px rainbow-extreme');
  await page.screenshot({ path: path.join(outDir, 'v203-xvx-desktop-home-rainbow.png') });

  // Also capture 无底板虹极 (possession-none) so we inspect the redesigned pearl-crystal card itself!
  await page.selectOption('#guestDemoPreset', 'sample-extreme92');
  await page.waitForTimeout(250);
  await checkRatingCenter(page, 'Desktop 1440px possession-none extreme');
  await page.screenshot({ path: path.join(outDir, 'v203-xvx-desktop-home-none.png') });

  await page.click('nav.tabs .tab[data-tab="op"]');
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(outDir, 'v203-xvx-desktop-op.png') });

  await page.click('nav.tabs .tab[data-tab="records"]');
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(outDir, 'v203-xvx-desktop-records.png') });

  // Mobile 390px
  const mob = await browser.newPage({ viewport: { width: 390, height: 844 } });
  mob.on('pageerror', e => errors.push(String(e)));
  await mob.goto(baseUrl + '/', { waitUntil: 'domcontentloaded' });
  await mob.waitForSelector('#profilePage .player-home .profile-rating .rating-label', { timeout: 15000 });
  await checkRatingCenter(mob, 'Mobile 390px rainbow-extreme');
  await mob.screenshot({ path: path.join(outDir, 'v203-xvx-mobile-home-rainbow.png') });

  await mob.selectOption('#guestDemoPreset', 'sample-extreme92');
  await mob.waitForTimeout(250);
  await checkRatingCenter(mob, 'Mobile 390px possession-none extreme');
  await mob.screenshot({ path: path.join(outDir, 'v203-xvx-mobile-home-none.png') });

  assert.equal(errors.length, 0, 'Zero page errors: ' + errors.join('; '));
  console.log('PASS v203-xvx-theme-and-rating-center: 【虹极】 star removed & optically centered (<=1.5px), XVX Prism Celestial theme verified on Desktop 1440px & Mobile 390px!');
} finally {
  await browser.close();
  server.close();
}
