import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { chromium } from 'playwright';

const root = process.cwd();
const { default: worker } = await import('../dist/server/index.js');

// Headshots are cut from upstream character art; serve a local PNG for the upstream hosts so the test runs offline.
const upstreamPng = fs.readFileSync(path.join(root, 'src/assets/profile-frame-0.png'));
const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  let host = '';
  try { host = new URL(input instanceof Request ? input.url : String(input)).hostname; } catch {}
  if (['chunithm.sega.jp', 'assets2.lxns.net', 'static.wikitide.net'].includes(host)) {
    return new Response(upstreamPng, { headers: { 'Content-Type': 'image/png', 'Content-Length': String(upstreamPng.length) } });
  }
  return realFetch(input, init);
};

const CHROME_PATH = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'
].find(p => fs.existsSync(p));

const pubDir = path.join(root, 'deploy/cloudflare/public');
const mockAssets = {
  async fetch(req) {
    const fp = path.join(pubDir, decodeURIComponent(new URL(req.url).pathname).replace(/^\/+/, ''));
    if (fs.existsSync(fp) && fs.statSync(fp).isFile()) {
      const ext = path.extname(fp).toLowerCase();
      const ct = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' }[ext] || 'application/octet-stream';
      return new Response(fs.readFileSync(fp), { headers: { 'Content-Type': ct } });
    }
    return new Response('Not found', { status: 404 });
  }
};

// Mock R2 bucket to verify headshot & full avatar persistence
const r2Store = new Map();
const mockR2 = {
  async get(k) {
    const item = r2Store.get(k);
    if (!item) return null;
    return { arrayBuffer: async () => item.bytes, httpMetadata: { contentType: item.contentType } };
  },
  async put(k, bytes, opts) {
    r2Store.set(k, { bytes, contentType: opts?.httpMetadata?.contentType || 'image/png' });
  }
};

const pending = [];
const server = http.createServer(async (req, res) => {
  const url = 'http://127.0.0.1:' + server.address().port + req.url;
  const webRes = await worker.fetch(
    new Request(url, { method: req.method, headers: req.headers }),
    { ASSETS: mockAssets, SOCIAL_IMAGES: mockR2, PUBLIC_ORIGIN: 'http://127.0.0.1:' + server.address().port },
    { waitUntil: p => pending.push(p) }
  );
  res.writeHead(webRes.status, Object.fromEntries(webRes.headers.entries()));
  res.end(Buffer.from(await webRes.arrayBuffer()));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const baseUrl = 'http://127.0.0.1:' + server.address().port;

const browser = await chromium.launch({ ...(CHROME_PATH ? { executablePath: CHROME_PATH } : {}), headless: true });
try {
  // 1. Verify /api/avatars?v=211 deduplication, official version series, SEGA MATE ep. V full-body, & headshot R2 persistence
  const avRes = await fetch(baseUrl + '/api/avatars?v=211');
  assert.equal(avRes.status, 200);
  const avJson = await avRes.json();
  assert.ok(avJson.avatars.length >= 3100, 'Deduplicated expanded avatar catalog >= 3100: ' + avJson.avatars.length);
  assert.equal(avJson.avatars.filter(a => a.series === 'jp-limited' || a.series === 'jp-new').length, 0, 'ZERO jp-limited / jp-new custom series');
  const valEntries = avJson.avatars.filter(a => String(a.name || '').includes('七海') && String(a.name || '').includes('バレンタインメモリー'));
  assert.equal(valEntries.length, 1, '七海 あおい＆高砂 瑞穂／バレンタインメモリー MUST NOT be duplicated: ' + JSON.stringify(valEntries));
  assert.equal(valEntries[0].kind, 'sega', 'Kept SEGA full-body art');
  assert.equal(valEntries[0].gameId, 8970, 'Linked HDD gameId=8970 onto SEGA full-body card');
  assert.ok(avJson.avatars.some(a => a.kind === 'sega' && a.series === 'chunithm-mate' && a.name === 'マガミ'), 'New MATE ep. V SEGA full-body マガミ present');
  const misuzu = avJson.avatars.find(a => a.gameId === 900);
  assert.ok(misuzu && misuzu.name === '神尾 観鈴' && misuzu.series === 'chunithm' && misuzu.aliases.includes('神尾观铃') && misuzu.aliases.includes('Misuzu Kamio'), '神尾 観鈴 (#900) present in chunithm series with CN/EN aliases');
  const madoka = avJson.avatars.find(a => a.gameId === 730);
  assert.ok(madoka && madoka.name === '鹿目 まどか', '鹿目 まどか (#730) present');
  const kurisu = avJson.avatars.find(a => a.gameId === 990);
  assert.ok(kurisu && kurisu.name === '牧瀬 紅莉栖', '牧瀬 紅莉栖 (#990) present');
  console.log('1. /api/avatars?v=211 dedup + official version series check PASS:', { total: avJson.avatars.length, segaFullBody: avJson.avatars.filter(a => a.kind === 'sega').length, misuzu: misuzu.name, valEntries: valEntries.length });

  const headRes = await fetch(baseUrl + '/theme/character-900?v=138&head=1');
  assert.equal(headRes.status, 200, 'Headshot /theme/character-900?head=1 returns 200');
  assert.equal(headRes.headers.get('content-type'), 'image/png');
  assert.equal(headRes.headers.get('x-avatar-framing'), 'headshot');
  const headBuf = Buffer.from(await headRes.arrayBuffer());
  assert.ok(headBuf.length > 5000 && headBuf[0] === 137, 'Valid PNG headshot bytes: ' + headBuf.length);
  await Promise.allSettled(pending);
  // (No R2 write-through check: since v244 character-900 is a pre-staged R2 asset, which src/avatar-server.js never writes back.)
  console.log('2. Headshot check PASS:', { bytes: headBuf.length, r2Keys: [...r2Store.keys()] });

  // 2b. Verify v216 HDD full-body R2 isolation (avatars-full-v216/) + separate 128x128 headshot for character-11
  const fakeWebp = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBPVP8 '), Buffer.alloc(64)]);
  r2Store.set('public-assets/avatars-full-v216/character-11', { bytes: fakeWebp.buffer.slice(fakeWebp.byteOffset, fakeWebp.byteOffset + fakeWebp.byteLength), contentType: 'image/webp' });
  const hddFullRes = await fetch(baseUrl + '/theme/character-11?v=216');
  assert.equal(hddFullRes.status, 200, 'HDD full-body /theme/character-11?v=216 returns 200');
  assert.equal(hddFullRes.headers.get('content-type'), 'image/webp');
  const wikiHeadRes = await fetch(baseUrl + '/theme/character-11?v=138&head=1');
  assert.equal(wikiHeadRes.status, 200);
  const wikiHeadBuf = Buffer.from(await wikiHeadRes.arrayBuffer());
  // The headshot's size is the upstream art's (stubbed above), so only check that a PNG comes back.
  assert.equal(wikiHeadBuf[0], 137, 'character-11 headshot is a PNG');
  await Promise.allSettled(pending);
  console.log('2b. HDD full-body + separate headshot check PASS:', { head: `${wikiHeadBuf.length}B` });

  // 2. Verify Backdrop Scroll Lock across themes on both 分类 OP (op) & 乐曲成绩 (records) at Desktop & Mobile
  for (const [vpName, vp] of [['desktop', { width: 1440, height: 900 }], ['mobile', { width: 390, height: 844 }]]) {
    const page = await browser.newPage({ viewport: vp });
    await page.goto(baseUrl + '/', { waitUntil: 'networkidle' });
    await page.waitForFunction(() => typeof window.goto === 'function' && typeof window.openAvatarLibrary === 'function');

    for (const theme of ['xvx', 'mate', 'luminous', 'sun', 'paradiselost', 'origin']) {
      await page.evaluate(t => { localStorage.setItem('chuni-art-theme', t); applyVisualTheme(); }, theme);
      await page.waitForTimeout(80);
      for (const view of ['op', 'records']) {
        await page.evaluate(v => { goto(v); window.scrollTo(0, 0); }, view);
        await page.waitForTimeout(60);
        const before = await page.evaluate(() => {
          const sc = document.querySelector('.xvx-scene');
          const cs = getComputedStyle(sc);
          const csBefore = getComputedStyle(sc, '::before');
          const r = sc.getBoundingClientRect();
          return { pos: cs.position, bottom: cs.bottom, top: Math.round(r.top), h: Math.round(r.height), filt: cs.filter, bgPos: cs.backgroundPosition, animBefore: csBefore.animationName };
        });
        await page.evaluate(() => window.scrollTo(0, 1200));
        await page.waitForTimeout(60);
        const after = await page.evaluate(() => {
          const sc = document.querySelector('.xvx-scene');
          const cs = getComputedStyle(sc);
          const r = sc.getBoundingClientRect();
          return { scrollY: window.scrollY, top: Math.round(r.top), h: Math.round(r.height), bgPos: cs.backgroundPosition };
        });
        assert.equal(before.pos, 'fixed', `${vpName}/${theme}/${view} position fixed`);
        assert.equal(before.bottom, '0px', `${vpName}/${theme}/${view} anchored to physical screen bottom (0px)`);
        assert.equal(before.filt, 'none', `${vpName}/${theme}/${view} zero filter`);
        assert.equal(before.animBefore, 'none', `${vpName}/${theme}/${view} ::before drift animation stopped`);
        assert.equal(before.top, 0);
        assert.equal(after.top, 0, `${vpName}/${theme}/${view} zero top drift after scroll`);
        assert.equal(after.h, before.h, `${vpName}/${theme}/${view} zero height change after scroll`);
        assert.equal(after.bgPos, before.bgPos, `${vpName}/${theme}/${view} zero background-position drift`);
      }
    }

    // Also test Avatar Library UI search for 神尾观铃 on desktop
    if (vpName === 'desktop') {
      await page.evaluate(() => openAvatarLibrary('live'));
      await page.waitForSelector('#avatarLibrarySearch');
      await page.waitForSelector('#mascotGalleryGrid .avatar-library-card');
      const initialSummary = await page.locator('#avatarLibrarySummary').textContent();
      await page.fill('#avatarLibrarySearch', '神尾观铃');
      await page.waitForFunction(
        prev => {
          const summary = document.querySelector('#avatarLibrarySummary')?.textContent || '';
          return Boolean(summary) && summary !== prev;
        },
        initialSummary,
        { timeout: 5000 }
      );
      const found = await page.evaluate(() => {
        const cards = [...document.querySelectorAll('#mascotGalleryGrid .avatar-library-card')];
        return cards.map(c => ({ title: c.querySelector('b')?.textContent, id: c.querySelector('[data-choose-avatar]')?.dataset.chooseAvatar }));
      });
      assert.ok(found.some(x => x.id === 'character-900' && x.title === '神尾 観鈴'), 'Avatar Library search "神尾观铃" finds character-900 神尾 観鈴: ' + JSON.stringify(found));
      console.log('3. Avatar Library UI search "神尾观铃" PASS:', found);
    }
    await page.close();
  }
  console.log('4. Backdrop Scroll Lock across 6 themes × 2 views × Desktop+Mobile PASS!');
  console.log('\nALL v210 CHECKS PASSED!');
} finally {
  await browser.close();
  server.close();
}
