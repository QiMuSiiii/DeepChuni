import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';

const server = await previewServer();
const browser = await chromium.launch({
  channel: process.env.CHROMIUM_CHANNEL || (process.platform === 'win32' ? 'chrome' : undefined),
  headless: true
});

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const pageErrors = [];
  page.on('pageerror', err => pageErrors.push(err.message));

  await page.goto(server.url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => typeof current !== 'undefined' && Array.isArray(rows) && rows.length > 100 && typeof matchesCategory === 'function');

  // Switch to JP catalog (MATE PLUS 25500) where song #798 デンパラダイム (AMAZON PLUS 13500)
  // has an ULTIMA chart added in MATE PLUS (25500).
  const check = await page.evaluate(async () => {
    const jpCat = await api('/api/catalog?region=jp&version=25500');
    const song798 = (jpCat.songs || []).find(s => Number(s.id) === 798);
    const ult798 = (song798?.difficulties || []).find(d => Number(d.difficulty) === 4);
    const jpRows = rowsForCharts(chartsForCatalog(jpCat), [
      { id: 798, level_index: 4, score: 1008500, full_combo: 'fullcombo' },
      { id: 798, level_index: 3, score: 1009500, full_combo: 'alljustice' }
    ], {}, 25500, jpCat);
    const rUlt = jpRows.find(r => r.id === 798 && r.level_index === 4);
    const rMas = jpRows.find(r => r.id === 798 && r.level_index === 3);

    const baseFilter = { diff: [], level: [], genre: [], status: 'all' };
    const inMatePlus = matchesCategory(rUlt, { ...baseFilter, version: ['25500'] });
    const inAmazonPlus = matchesCategory(rUlt, { ...baseFilter, version: ['13500'] });
    const masInAmazonPlus = matchesCategory(rMas, { ...baseFilter, version: ['13500'] });

    // Rating NEW pool must STILL recognize the chart's own chartVersion (25500) via ratingPoolVersion127.
    const poolVerUlt = typeof ratingPoolVersion127 === 'function' ? ratingPoolVersion127(rUlt) : null;

    // Historical cutoff check must STILL use chartVersion (chart added in 25500 did not exist in 24500).
    const existedIn24500 = typeof chartVersionOf === 'function'
      ? chartVersionOf(rUlt) <= 24500
      : Number(rUlt.chartVersion ?? rUlt.version) <= 24500;

    // Custom B50 version filter must also use songVersion, not chartVersion.
    const origRows = rows;
    const origCatalog = catalog;
    const origQueryCatalog = queryCatalog;
    const origLib = libraryRegion;
    const origConstVer = constantVersion;
    let customMatePlusHas798 = null;
    let customAmazonPlusHas798 = null;
    let detailText = '';
    let categoryMatePlusHas798 = null;
    try {
      catalog = jpCat;
      queryCatalog = jpCat;
      libraryRegion = 'jp';
      constantVersion = 25500;
      rows = jpRows;

      if (typeof computeCustomB50107 === 'function') {
        const resMate = computeCustomB50107({ version: '25500', diffs: [4], limit: 50 }, jpRows);
        const resAmz = computeCustomB50107({ version: '13500', diffs: [4], limit: 50 }, jpRows);
        customMatePlusHas798 = (resMate || []).some(r => r.id === 798 && r.level_index === 4);
        customAmazonPlusHas798 = (resAmz || []).some(r => r.id === 798 && r.level_index === 4);
      }

      // renderCategories by version: bucket 25500 must NOT contain song 798 ULTIMA; bucket 13500 MUST contain it.
      const catSel = document.getElementById('categoryBy');
      if (catSel) {
        catSel.value = 'version';
        renderCategories([rUlt]);
        const folders = [...document.querySelectorAll('#categoryCards [data-folder]')].map(el => el.dataset.folder);
        categoryMatePlusHas798 = folders.includes('25500');
      }

      // detailBase version text must show AMAZON PLUS (songVersion), not MATE PLUS.
      detailBase(rUlt);
      detailText = document.getElementById('detailBody')?.textContent || '';
      document.getElementById('detailDialog')?.close();
    } finally {
      rows = origRows;
      catalog = origCatalog;
      queryCatalog = origQueryCatalog;
      libraryRegion = origLib;
      constantVersion = origConstVer;
    }

    return {
      has798: Boolean(song798 && ult798),
      songVersion: rUlt?.songVersion,
      chartVersion: rUlt?.chartVersion,
      inMatePlus,
      inAmazonPlus,
      masInAmazonPlus,
      poolVerUlt,
      existedIn24500,
      customMatePlusHas798,
      customAmazonPlusHas798,
      categoryMatePlusHas798,
      detailText
    };
  });

  assert.equal(check.has798, true, 'JP catalog must contain song #798 ULTIMA fixture');
  assert.equal(check.songVersion, 13500, 'デンパラダイム debut version must be AMAZON PLUS (13500)');
  assert.equal(check.chartVersion, 25500, 'デンパラダイム ULTIMA chartVersion must be MATE PLUS (25500)');
  assert.equal(check.inMatePlus, false, 'filtering 收录版本=MATE PLUS must exclude AMAZON PLUS song with MATE PLUS ULTIMA');
  assert.equal(check.inAmazonPlus, true, 'filtering 收录版本=AMAZON PLUS must include its ULTIMA chart');
  assert.equal(check.masInAmazonPlus, true, 'filtering 收录版本=AMAZON PLUS must include its MASTER chart');
  assert.equal(check.poolVerUlt, 13500, 'ratingPoolVersion127 routes old-song ULTIMA to songVersion (B30 old pool)');
  assert.equal(check.existedIn24500, false, 'historical chart existence cutoff must preserve chartVersion');
  if (check.customMatePlusHas798 !== null) {
    assert.equal(check.customMatePlusHas798, false, 'custom B50 version=25500 must exclude song 798 ULTIMA');
    assert.equal(check.customAmazonPlusHas798, true, 'custom B50 version=13500 must include song 798 ULTIMA');
  }
  assert.equal(check.categoryMatePlusHas798, false, 'category-by-version must group song 798 ULTIMA under AMAZON PLUS, not MATE PLUS');
  assert.match(check.detailText, /AMAZON PLUS/i, 'detail dialog must show song debut version AMAZON PLUS: ' + check.detailText);
  assert.doesNotMatch(check.detailText, /MATE PLUS/i, 'detail dialog must not mislabel song version as MATE PLUS: ' + check.detailText);
  assert.deepEqual(pageErrors, [], 'no page errors');

  console.log('PASS song-version-filter:', {
    songVersion: check.songVersion,
    chartVersion: check.chartVersion,
    inMatePlus: check.inMatePlus,
    inAmazonPlus: check.inAmazonPlus,
    poolVerUlt: check.poolVerUlt
  });
} finally {
  await browser.close();
  await server.close();
}
