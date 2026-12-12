import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';
import app from '../worker/index.js';

const STAND_IN_WEBP = 'src/assets/characters/character-11460.webp';
const SHOT_DIR = '.work/test-artifacts/v244-shots';
fs.mkdirSync(SHOT_DIR, { recursive: true });

// Mock R2 bucket backed by our local staged WebP files so previewServer serves real WebP images
const mockR2 = {
  async get(key) {
    if (!key.startsWith('public-assets/')) return null;
    // Every staged asset is a WebP; one tracked WebP stands in for all of them (the real ones are not in the repo).
    const buf = fs.readFileSync(STAND_IN_WEBP);
    return {
      httpMetadata: { contentType: 'image/webp' },
      async arrayBuffer() { return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength); }
    };
  },
  async put() {}
};

const server = await previewServer({
  app,
  overrides: { SOCIAL_IMAGES: mockR2 }
});

try {
  // 1. API Contract checks
  const avRes = await fetch(server.url + '/api/avatars?v=244');
  assert.equal(avRes.status, 200);
  const avData = await avRes.json();
  assert.ok(avData.avatars.length >= 3300, `expected >=3300 avatars, got ${avData.avatars.length}`);
  const missingObtain = avData.avatars.filter(a => !a.obtain || !String(a.obtain).trim());
  assert.equal(missingObtain.length, 0, 'Every avatar must have an obtain condition/method');
  for (const mustName of ['マガミ', 'ハギノ', 'アカネ様', 'エイリィ・紅牙・ストレジア', 'P丸様。', 'リリー・ベイカー', 'レイラ', '白明星ルキ', 'ルシファー']) {
    assert.ok(avData.avatars.some(a => a.name === mustName), `Missing post-10/8 character: ${mustName}`);
  }

  // Verify mid/full/head R2 routing
  const midRes = await fetch(server.url + '/theme/character-10?v=244&mid=1');
  assert.equal(midRes.status, 200);
  assert.equal(midRes.headers.get('content-type'), 'image/webp');
  assert.equal(midRes.headers.get('x-avatar-framing'), 'mid');

  const headRes = await fetch(server.url + '/theme/character-10?v=244&head=1');
  assert.equal(headRes.status, 200);
  assert.equal(headRes.headers.get('x-avatar-framing'), 'headshot');

  // Verify penguin wardrobe catalog & assets
  const pgRes = await fetch(server.url + '/asset/penguin-wardrobe244');
  assert.equal(pgRes.status, 200);
  const pgData = await pgRes.json();
  assert.equal(pgData.count, 823);
  assert.equal(pgData.slots.length, 7);

  const pgTexRes = await fetch(server.url + '/penguin-asset/tex/2100001?v=244');
  assert.equal(pgTexRes.status, 200);
  assert.equal(pgTexRes.headers.get('content-type'), 'image/webp');

  const pgBaseRes = await fetch(server.url + '/penguin-asset/base/hair?v=244');
  assert.equal(pgBaseRes.status, 200);

  // Verify trophy guide includes post-10/8 quests
  const tgRes = await fetch(server.url + '/asset/trophy-guide158');
  assert.equal(tgRes.status, 200);
  const tgData = await tgRes.json();
  for (const tName of ['P丸様。', '僕3歳と言っていたんですけど、全然成人してます', 'Be my Valentine!', 'マガミ']) {
    assert.ok(tgData.items.some(x => x.n === tName), `Missing post-10/8 trophy: ${tName}`);
  }

  // 2. Playwright E2E UI + Performance + Zero-Error Audit (1440px & 390px)
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const errors = [];
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()); });

  await page.goto(server.url + '/', { waitUntil: 'networkidle' });
  await page.waitForSelector('#mascotGalleryBtn', { timeout: 10000 });

  // Open Avatar Library & test lag-free pagination + obtain text
  await page.click('#mascotGalleryBtn');
  await page.waitForSelector('#mascotGalleryGrid .avatar-library-card', { timeout: 10000 });
  const libCheck = await page.evaluate(() => {
    const cards = [...document.querySelectorAll('#mascotGalleryGrid .avatar-library-card')];
    const imgs = [...document.querySelectorAll('#mascotGalleryGrid .avatar-library-art')];
    const midCount = imgs.filter(im => im.src.includes('mid=1')).length;
    const obtainCount = document.querySelectorAll('#mascotGalleryGrid .av245-obtain-btn').length;
    const hasPenguinCard = Boolean(document.querySelector('.av244-penguin-card'));
    return { cards: cards.length, midCount, obtainCount, hasPenguinCard };
  });
  assert.ok(libCheck.cards >= 24, `Expected >=24 cards, got ${libCheck.cards}`);
  assert.ok(libCheck.midCount >= 18, `Expected mid=1 thumbnails for lag-free grid, got ${libCheck.midCount}`);
  assert.ok(libCheck.obtainCount >= 24, `Expected obtain labels on every card, got ${libCheck.obtainCount}`);
  assert.ok(libCheck.hasPenguinCard, 'Expected pinned custom penguin card on page 1');

  // Measure rapid page flipping 1 -> 2 -> 3 -> 4 -> 5
  const flipTimes = [];
  for (let p = 2; p <= 5; p++) {
    const t0 = Date.now();
    await page.click('#avatarLibraryNext');
    await page.waitForFunction(exp => document.querySelector('#avatarLibraryJump')?.value === String(exp), p);
    flipTimes.push(Date.now() - t0);
  }
  const avgFlip = flipTimes.reduce((a, b) => a + b, 0) / flipTimes.length;
  console.log('Avatar library page flip times (ms):', flipTimes, 'avg:', avgFlip.toFixed(1));
  // Loose on purpose: shared CI runners vary a lot; this catches a page flip that rebuilds everything, not a few ms.
  assert.ok(avgFlip < 1000, `Page flip should stay well under 1s, got ${avgFlip}ms`);

  // Go back to page 1 and capture screenshot
  await page.fill('#avatarLibraryJump', '1');
  await page.press('#avatarLibraryJump', 'Enter');
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(SHOT_DIR, 'avatar-library-desktop.png') });
  await page.click('#closeAvatarLibrary');

  // Open Penguin Dress-Up Studio via Toolbox / window hook
  await page.evaluate(() => window.openPenguinDressup244());
  await page.waitForSelector('#pg244Grid .pg244-item', { timeout: 10000 });
  const tabsCount = await page.locator('#pg244Tabs .pg244-tab').count();
  assert.equal(tabsCount, 7, 'Must have all 7 official CHUNITHM-NET slots');

  // Equip CHUNITHM T-shirt (wear 2100001), Dreadlocks (head 2200001), Sunglasses (face 2300002), Bat (item 2500001), Katana (back 2700001)
  await page.click('[data-pg-pick="2100001"]');
  await page.click('#pg244Tabs [data-pg-slot="head"]');
  await page.click('[data-pg-pick="2200001"]');
  await page.click('#pg244Tabs [data-pg-slot="face"]');
  await page.click('[data-pg-pick="2300002"]');
  await page.click('#pg244Tabs [data-pg-slot="item"]');
  await page.click('[data-pg-pick="2500001"]');
  await page.click('#pg244Tabs [data-pg-slot="back"]');
  await page.click('[data-pg-pick="2700001"]');
  await page.waitForTimeout(450);

  await page.screenshot({ path: path.join(SHOT_DIR, 'penguin-dressup-desktop.png') });

  // Click Save & Equip to My Characters
  await page.click('#pg244SaveBtn');
  await page.waitForTimeout(400);
  const savedOutfit = await page.evaluate(() => JSON.parse(localStorage.getItem('chuni-penguin-outfit244') || '{}'));
  assert.equal(savedOutfit.wear, 2100001);
  assert.equal(savedOutfit.head, 2200001);
  assert.equal(savedOutfit.face, 2300002);
  assert.equal(savedOutfit.item, 2500001);
  assert.equal(savedOutfit.back, 2700001);

  // The key carries a release suffix (render245, render301 ...); match any of them.
  const renderCached = await page.evaluate(() => Object.keys(localStorage).some(k => k.startsWith('chuni-penguin-render') && (localStorage.getItem(k) || '').startsWith('data:image/')));
  assert.ok(renderCached, 'Rendered penguin dataURL must be cached');

  await page.click('#pg244EquipBtn');
  await page.waitForTimeout(400);
  const partnerName = await page.textContent('#partnerName');
  assert.equal(partnerName?.trim(), '我的换装企鹅');

  // Check My Characters tab shows dual switch ("我的角色" / "我的企鹅") & penguin stage
  await page.click('[data-tab="versions"]');
  await page.waitForTimeout(300);
  await page.evaluate(() => {
    const btn = [...document.querySelectorAll('button')].find(b => b.textContent?.includes('我的角色'));
    if (btn) btn.click();
  });
  await page.waitForSelector('#myCharaTabPenguin245', { timeout: 10000 });
  await page.click('#myCharaTabPenguin245');
  await page.waitForSelector('#myPenguinDressBtn245', { timeout: 10000 });
  await page.screenshot({ path: path.join(SHOT_DIR, 'my-chara-penguin-desktop.png') });

  // Mobile 390px overflow check on Penguin Dress-Up
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.openPenguinDressup244());
  await page.waitForSelector('#pg244Grid .pg244-item', { timeout: 10000 });
  await page.waitForTimeout(300);
  const mobOverflow = await page.evaluate(() => {
    const dlg = document.getElementById('penguinDressDialog244');
    return dlg ? dlg.scrollWidth - dlg.clientWidth : 0;
  });
  assert.ok(mobOverflow <= 2, `Mobile penguin dress-up dialog overflowed by ${mobOverflow}px`);
  await page.screenshot({ path: path.join(SHOT_DIR, 'penguin-dressup-mobile.png') });

  await browser.close();
  assert.equal(errors.length, 0, 'Unexpected browser errors:\n' + errors.join('\n'));
  console.log('ALL v244 CHECKS PASSED!', { avatars: avData.avatars.length, penguinItems: pgData.count, trophiesGuide: tgData.items.length, avgFlipMs: +avgFlip.toFixed(1), mobOverflow });
} finally {
  await server.close();
}
