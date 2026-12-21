import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';

const input = JSON.parse(await fs.readFile(new URL('../src/region-availability164.json', import.meta.url), 'utf8'));
const bundledHist = JSON.parse(await fs.readFile(new URL('../src/history-snapshots.json', import.meta.url), 'utf8'));
const dataKey = 'catalog-data/region-old.json';
const histKey = 'catalog-data/history-old.json';
const delKey = 'catalog-data/deleted-old.json';
const stale = { intlVersion: { version: 24500 }, intlActiveIds: [18], intlDeletedIds: [], cnDeletedIds: [2823] };
const staleHist = { 25000: { ...bundledHist['25000'], retrievedAt: '2026-11-01T00:00:00.000Z' } };
const staleDel = { version: 25000, count: 1, songs: [{ id: 0, title: '天体観測', deleted: true, release_date: '2015-07-16', difficulties: [] }] };
const manifest = {
  revision: 'stale-intl-test',
  files: {
    'region-availability164': { key: dataKey, sha256: 'stale' },
    'history-snapshots': { key: histKey, sha256: 'stale-hist' },
    'deleted-songs-jp': { key: delKey, sha256: 'stale-del' },
  },
};
const bucket = {
  async get(key) {
    if (key === dataKey) return new Response(JSON.stringify(stale));
    if (key === histKey) return new Response(JSON.stringify(staleHist));
    if (key === delKey) return new Response(JSON.stringify(staleDel));
    if (key === 'catalog-data/manifest.json') return new Response(JSON.stringify(manifest));
    return null;
  },
};
const server = await previewServer({ overrides: { SOCIAL_IMAGES: bucket } });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const query = async region => {
    const response = await fetch(server.url + '/api/catalog/query?region=' + region + '&constantVersion=25000');
    assert.equal(response.status, 200);
    return response.json();
  };
  const [intl, jp, cn] = await Promise.all(['intl', 'jp', 'cn'].map(query));
  assert.equal(intl.meta.availabilityVersion, 25000);
  assert.equal(intl.meta.intlAvailabilityVerifiedAt, input.intlVersion.verifiedAt);
  assert.deepEqual(new Set(intl.songs.map(s => s.id)), new Set(input.intlActiveIds));
  assert.deepEqual(new Set(intl.songs.filter(s => s.difficulties.some(d => d.difficulty === 4)).map(s => s.id)), new Set(input.intlUltimaIds));
  assert.deepEqual(new Set(intl.worldsEndSongs.map(s => s.id)), new Set(input.intlWorldsEndIds));
  assert.deepEqual(new Set(intl.deletedSongs.map(s => s.id)), new Set(input.intlDeletedIds));
  assert.equal(intl.songs.find(s => s.id === 3014).title, '零號車輛');
  assert.equal(intl.songs.find(s => s.id === 3010).difficulties.find(d => d.difficulty === 4).level, '14');
  assert.ok(!intl.songs.find(s => s.id === 24).difficulties.some(d => d.difficulty === 4));
  assert.deepEqual(cn.deletedSongs.map(s => s.id), stale.cnDeletedIds);
  assert.ok(!intl.versions.some(v => v.version === 25500));
  assert.ok(!cn.versions.some(v => v.version === 25500));
  assert.equal(jp.versions.find(v => v.version === 25500)?.title, 'CHUNITHM MATE PLUS');
  assert.ok(jp.songs.some(s => s.version === 25500));
  const jp255Res = await fetch(server.url + '/api/catalog/query?region=jp&constantVersion=25500');
  assert.equal(jp255Res.status, 200);
  const jp255 = await jp255Res.json();
  assert.equal(jp255.meta.constantVersion, 25500);
  assert.ok(jp255.songs.some(s => s.id === 3096 && s.title === 'QUATTUORUX'));
  assert.equal(jp255.songs.find(s => s.id === 47)?.difficulties.find(d => d.difficulty === 3)?.level_value, 13.5);
  assert.equal(jp255.songs.find(s => s.id === 47)?.difficulties.find(d => d.difficulty === 4)?.level_value, 14.3);

  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(server.url);
  await page.waitForFunction(() => current?.demoScope && !queryBusy);
  await page.locator('[data-tab=records]').click();
  await page.locator('#libraryRegion').selectOption('jp');
  await page.waitForFunction(() => queryCatalog?.meta?.libraryRegion === 'jp' && !queryBusy);
  assert.equal(await page.locator('#constantVersion option[value="25500"]').count(), 1);
  assert.equal(await page.locator('#constantVersion').inputValue(), '25500');
  const chip = page.locator('#versionFilters label').filter({ hasText: /^MATE PLUS$/ });
  const toggle = page.locator('#mobileFilterBtn');
  for (const [width, height] of [[320,568],[375,812],[812,375],[768,1024],[1024,768],[1440,900]]) {
    await page.setViewportSize({ width, height });
    if (await toggle.isVisible() && await toggle.getAttribute('aria-expanded') !== 'true') await toggle.click();
    const desktopFilters = page.locator('#filterCollapseBtn');
    if (await desktopFilters.isVisible() && await desktopFilters.getAttribute('aria-expanded') === 'false') {
      await desktopFilters.click();
    }
    const fold = await chip.evaluate(node => node.closest('details:not([open])')?.id || '');
    if (fold) await page.locator('#' + fold + ' > summary').click();
    const label = chip.locator('span');
    assert.equal(await label.textContent(), 'MATE PLUS');
    await label.waitFor({ state: 'visible', timeout: 4000 });
    assert.ok(await label.evaluate(node =>
      node.scrollWidth <= node.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1),
    `MATE PLUS fits at ${width}×${height}`);
    if (await toggle.getAttribute('aria-expanded') === 'true') {
      await page.keyboard.press('Escape');
    }
  }
  await chip.click();
  await page.waitForFunction(() => {
    const filter = filterState();
    return filter.version.includes('25500') && rows.some(row => matchesCategory(row, filter));
  });
  console.log('PASS v280 official International catalog, stale R2 and live JP MATE PLUS 25500 catalog across six viewports.');
} finally {
  await browser.close();
  await server.close();
}
