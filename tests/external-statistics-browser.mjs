import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { createRequire } from 'node:module';
import { previewServer } from './preview-server.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');

const hist = JSON.parse(readFileSync('src/history-snapshots.json', 'utf8'));
const jp25000 = JSON.parse(gunzipSync(Buffer.from(hist['25000'].gzip, 'base64')).toString('utf8'));
const mateSongIds = new Set(
  jp25000.songs
    .filter(s => Number(s.version) === 25000 || (s.difficulties || []).some(d => Number(d.version) === 25000))
    .map(s => Number(s.id))
);
assert.equal(mateSongIds.size, 82, 'JP 25000 catalog must contain 82 MATE songs');

const server = await previewServer();
const browser = await chromium.launch({ channel: 'chrome', headless: true });

try {
  // 1. API verification: /api/community/chunisupport?band=all & band=16.5 cover all 82 MATE songs with real metadata
  const allRes = await fetch(server.url + '/api/community/chunisupport?band=all');
  assert.equal(allRes.status, 200);
  const allBody = await allRes.json();
  assert.equal(allBody.charts.length, 793, 'Merged ChuniSupport snapshot must expose 793 charts');

  const coveredMateIds = new Set(allBody.charts.filter(c => mateSongIds.has(Number(c.id))).map(c => Number(c.id)));
  assert.equal(coveredMateIds.size, mateSongIds.size, 'All 82 MATE songs must be covered in ChuniSupport band=all');

  const pleiadesUlt = allBody.charts.find(c => c.id === 3078 && c.difficulty === 4);
  assert.ok(pleiadesUlt, '3078:4 星界のプレアデス ULT must exist');
  assert.equal(pleiadesUlt.title, '星界のプレアデス');
  assert.equal(pleiadesUlt.constant, 15.6);
  assert.ok(pleiadesUlt.players > 0 && Number.isFinite(pleiadesUlt.avg));

  const kyoumeiMas = allBody.charts.find(c => c.id === 3069 && c.difficulty === 3);
  assert.ok(kyoumeiMas && kyoumeiMas.title === '狂命' && kyoumeiMas.players > 0, '3069:3 狂命 MAS must exist with title');

  const band165Res = await fetch(server.url + '/api/community/chunisupport?band=16.5');
  assert.equal(band165Res.status, 200);
  const band165Body = await band165Res.json();
  assert.equal(band165Body.charts.length, 793, 'band=16.5 must keep full 793-chart pool');

  // 2. Browser verification: default CN catalog can search MATE songs by title & pinyin/alias and open detail dialog
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  const errors = [];
  const csUrls = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', req => {
    if (req.url().includes('/api/community/chunisupport')) csUrls.push(req.url());
  });

  await page.goto(server.url);
  await page.waitForFunction(() => current?.demoScope && !queryBusy);
  await page.locator('[data-tab=community]').click();
  await page.waitForSelector('#externalTableWrap tr[data-external-chart]');
  assert.ok(csUrls.some(u => /[?&]v=[^&]+-\d{4}-\d{2}-\d{2}/.test(u)), `Expected cache-busted v= query on ChuniSupport request, got ${JSON.stringify(csUrls)}`);

  // Default mode is merged + CN catalog
  await page.locator('#externalSearch108').fill('星界のプレアデス');
  await page.waitForSelector('#externalTableWrap tr[data-external-chart="3078:4"]');
  const pleiadesText = await page.locator('#externalTableWrap tr[data-external-chart="3078:4"]').innerText();
  assert.ok(pleiadesText.includes('星界のプレアデス') && pleiadesText.includes('15.6'), 'MATE song 3078:4 must show title and constant under CN catalog');

  // Click opens detail dialog even under default CN catalog
  await page.locator('#externalTableWrap tr[data-external-chart="3078:4"] [data-view-chart]').click();
  await page.locator('#detailDialog[open]').waitFor();
  assert.equal(await page.locator('#detailTitle').textContent(), '星界のプレアデス');
  await page.evaluate(() => document.querySelector('#detailDialog').close());

  // Search another MATE song in ChuniSupport mode & by pinyin
  await page.locator('#externalSource108').selectOption('support');
  await page.locator('#externalSearch108').fill('Bling-Bang-Bang-Born');
  await page.waitForSelector('#externalTableWrap tr[data-external-chart="3006:3"]');

  await page.locator('#externalSearch108').fill('kuangming');
  await page.waitForSelector('#externalTableWrap tr[data-external-chart="3069:3"]');

  // Switch to JP catalog and verify MATE search still works seamlessly
  await page.evaluate(async () => {
    libraryRegion = 'jp';
    constantVersion = 25000;
    queryCatalog = await fetchQueryCatalog('jp', 25000);
    render();
  });
  await page.locator('#externalSearch108').fill('零號車輛');
  await page.waitForSelector('#externalTableWrap tr[data-external-chart="3014:3"]');
  await page.locator('#externalTableWrap tr[data-external-chart="3014:3"] [data-view-chart]').click();
  await page.locator('#detailDialog[open]').waitFor();
  assert.equal(await page.locator('#detailTitle').textContent(), '零號車輛');
  await page.evaluate(() => document.querySelector('#detailDialog').close());

  assert.deepEqual(errors, [], 'Zero page errors expected');
  console.log('PASS v250: external statistics cover all 82/82 MATE songs (793 ChuniSupport charts) across CN & JP catalogs, pinyin search & detail modal.');
} finally {
  await browser.close();
  await server.close();
}
