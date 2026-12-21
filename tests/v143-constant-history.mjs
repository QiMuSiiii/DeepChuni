import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import worker from '../worker/index.js';

async function get(path) {
  const res = await worker.fetch(new Request('https://test.local' + path), {});
  const body = await res.json();
  return { status: res.status, headers: res.headers, body };
}

// 1. Parameter validation & WORLD'S END (difficulty=5) defense
{
  const bad1 = await get('/api/chart/constant-history?songId=abc&difficulty=3');
  assert.equal(bad1.status, 400);
  assert.equal(bad1.body.code, 'INVALID_CHART_PARAM');

  const we = await get('/api/chart/constant-history?songId=8000&difficulty=5');
  assert.equal(we.status, 400);
  assert.equal(we.body.code, 'INVALID_CHART_PARAM');

  const neg = await get('/api/chart/constant-history?songId=97&difficulty=-1');
  assert.equal(neg.status, 400);
}

// 2. Non-existent chart returns clean empty summary (HTTP 200, 0 records)
{
  const miss = await get('/api/chart/constant-history?songId=999999&difficulty=3');
  assert.equal(miss.status, 200);
  assert.equal(miss.body.summary.totalRecords, 0);
  assert.equal(miss.body.summary.hasNewEra, false);
  assert.equal(miss.body.summary.hasOldEra, false);
  assert.equal(miss.body.summary.latestJp, null);
  assert.equal(miss.body.summary.latestCn, null);
  assert.equal(miss.body.oldEra.length, 12);
  assert.equal(miss.body.newEra.length, 11);
}

// 3. Veteran chart spanning BOTH old era (ORI..PL, 12 versions) & new era (NEW..MATE, 10 versions)
//    Song 982 (World Vanquisher MASTER): 14.1 in PL (15500) -> 15.4 in NEW (20000) -> 15.5 in later versions
{
  const wv = await get('/api/chart/constant-history?songId=982&difficulty=3');
  assert.equal(wv.status, 200);
  assert.match(wv.headers.get('Cache-Control') || '', /public/);
  const d = wv.body;
  assert.equal(d.series.length, 23);
  assert.equal(d.oldEra.length, 12);
  assert.equal(d.newEra.length, 11);
  assert.equal(d.summary.hasOldEra, true);
  assert.equal(d.summary.hasNewEra, true);
  assert.ok(d.summary.totalRecords >= 13, 'Expected >=13 version records for World Vanquisher MAS: ' + d.summary.totalRecords);
  const pl = d.series.find((x) => x.version === 15500);
  const nw = d.series.find((x) => x.version === 20000);
  assert.equal(pl.constant, 14.1);
  assert.equal(nw.constant, 15.4);
  assert.equal(nw.delta, 1.3, 'Unified 14-version timeline must compute continuous delta from PL 14.1 -> NEW 15.4 (+1.3)');
  assert.ok(d.summary.latestJp && Number.isFinite(d.summary.latestJp.constant));
  assert.ok(d.summary.latestCn && Number.isFinite(d.summary.latestCn.constant));
  // Verify every delta equals exact rounded 1-decimal difference from previous valid point across unified 14-version series
  {
    let prev = null;
    for (const pt of d.series) {
      if (pt.constant === null) {
        assert.equal(pt.delta, null);
      } else {
        const expected = prev === null ? 0 : Number((pt.constant - prev).toFixed(1));
        assert.equal(pt.delta, Object.is(expected, -0) ? 0 : expected);
        prev = pt.constant;
      }
    }
  }
}

// 4. Recent chart (only exists in new era, 0 old-era records, with leading null gaps before release)
//    Song 2833 (Acid God MASTER): released in X-VERSE / X-VERSE-X era -> hasNewEra=true, hasOldEra=false
{
  const recent = await get('/api/chart/constant-history?songId=2833&difficulty=3');
  assert.equal(recent.status, 200);
  assert.equal(recent.body.summary.hasOldEra, false);
  assert.equal(recent.body.summary.hasNewEra, true);
  assert.ok(recent.body.newEra.some((p) => p.constant === null), 'Should preserve null gaps before release');
  assert.ok(recent.body.newEra.some((p) => p.constant === 15.2), 'Should contain X-VERSE 15.2 record');
}

// 5. A JP-only difficulty must NOT claim CN availability (latestCn === null).
//    (luna blu ULTIMA 76:4, the old fixture, has since been released in CN.)
{
  const [cnCat, jpCat] = await Promise.all([get('/api/catalog/query?region=cn&constantVersion=24500'), get('/api/catalog/query?region=jp&constantVersion=25000')]);
  const cnCharts = new Set(cnCat.body.songs.flatMap((s) => s.difficulties.map((d) => s.id + ':' + d.difficulty)));
  const cnIds = new Set(cnCat.body.songs.map((s) => s.id));
  const jpOnly = jpCat.body.songs.filter((s) => cnIds.has(s.id)).flatMap((s) => s.difficulties.filter((d) => d.difficulty < 5).map((d) => [s.id, d.difficulty])).find(([id, d]) => !cnCharts.has(id + ':' + d));
  assert.ok(jpOnly, 'fixture: a JP-only difficulty on a shared song exists');
  const jpOnlyHistory = await get(`/api/chart/constant-history?songId=${jpOnly[0]}&difficulty=${jpOnly[1]}`);
  assert.equal(jpOnlyHistory.status, 200);
  assert.equal(jpOnlyHistory.body.summary.latestCn, null);
}

// 6. Frontend SVG & markup rendering tests (dual era, gaps/discontinuities, empty state, Y-axis ticks)
{
  const cliCode = await fs.readFile('src/constant-history143.js', 'utf8');
  const ctx = vm.createContext({
    Map, Set, Array, Object, Number, String, Boolean, Math, Promise,
    window: {},
    document: { createElement: () => ({}) }
  });
  ctx.globalThis = ctx;
  vm.runInContext(cliCode, ctx);

  const wv = (await get('/api/chart/constant-history?songId=982&difficulty=3')).body;
  const htmlUnified = ctx.window.renderConstantHistoryMarkup143(wv);
  assert.ok(htmlUnified.includes('谱面定数变迁'));
  assert.ok(htmlUnified.includes('ch216-milestones') && !htmlUnified.includes('ch216-tabs'), 'v223 unified bar must remove old 3-mode tabs');
  assert.ok(!htmlUnified.includes('代有定数') && !htmlUnified.includes('ch143-era-foot') && htmlUnified.includes('ch223-era-divider') && htmlUnified.includes('ch223-line-shift'));
  assert.ok(htmlUnified.includes('class="ch143-source-link"') && htmlUnified.includes('CHUNITHM 历代定数档案'), 'archive link is a labelled row');
  assert.ok(!/class="ch216-ms-track">\s*<span class="ch216-span-arrow/.test(htmlUnified), 'milestone arrows ride with the chip before them');
  assert.equal((htmlUnified.match(/<svg\b/g) || []).length, 1, 'v223 must render ALL 23 editions in ONE single unified SVG');
  assert.equal((htmlUnified.match(/class="ch143-ver-medal\b/g) || []).length, 23, 'Unified SVG must contain all 23 version medals');
  assert.ok(htmlUnified.includes('ch143-line'));
  assert.ok(htmlUnified.includes('<span class="ch143-badge-k">日服</span>') && htmlUnified.includes('<span class="ch143-badge-k">国服</span>'));
  assert.ok(!htmlUnified.includes('NaN') && !htmlUnified.includes('undefined'));

  // Synthetic disjoint segments test (null gap in the middle -> produces 2 separate curve paths!)
  const gappedPoints = [
    { version: 20000, code: 'NEW', label: 'NEW', year: 2021, accent: '#00a8ce', constant: 14.0, level: '14', delta: 0 },
    { version: 20500, code: 'NEW+', label: 'NEW PLUS', year: 2022, accent: '#06b6d4', constant: 14.2, level: '14', delta: 0.2 },
    { version: 21000, code: 'SUN', label: 'SUN', year: 2022, accent: '#f97316', constant: null, level: null, delta: null },
    { version: 21500, code: 'SUN+', label: 'SUN PLUS', year: 2023, accent: '#ea580c', constant: 14.1, level: '14', delta: -0.1 },
    { version: 22000, code: 'LMN', label: 'LUMINOUS', year: 2023, accent: '#ec4899', constant: 14.1, level: '14', delta: 0 }
  ];
  const gappedSvg = ctx.window.buildConstantHistorySvg143('new', gappedPoints);
  assert.equal((gappedSvg.match(/class="ch143-line"/g) || []).length, 2, 'Null gap must split SVG curve into 2 disjoint segments');
  assert.ok(gappedSvg.includes('+0.2') && gappedSvg.includes('-0.1'));
  assert.ok(!gappedSvg.includes('NaN'));

  // Empty state rendering
  const emptyHtml = ctx.window.renderConstantHistoryMarkup143({ summary: { totalRecords: 0 } });
  assert.ok(emptyHtml.includes('暂无'));

  // Y-axis sanity for flat & wide series
  const flatY = ctx.window.computeConstantHistoryYAxis143([14.5, 14.5]);
  assert.ok(flatY.yMax > flatY.yMin && flatY.ticks.length >= 3);
  const wideY = ctx.window.computeConstantHistoryYAxis143([12.8, 15.6]);
  assert.ok(wideY.yMin <= 12.8 && wideY.yMax >= 15.6);
}

console.log('PASS v143-constant-history: 14-version O(1) index, dual-era split, delta accuracy, WE/missing guards, disjoint SVG curves & markup rendering.');
