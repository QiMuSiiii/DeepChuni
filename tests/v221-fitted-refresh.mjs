import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import {
  computeFittedV188,
  sourceMaskForResult,
  resultToFittedEntry,
  chunisupportSnapshotToBands,
} from '../src/fitted-model221.js';
import {
  buildFittedTable221,
  assertFittedTable221,
  refreshDailyFittedConstants221,
  publicFittedConstants221,
  publicFittedConstantsApi221,
  loadCatalogs221,
  loadChunirec221,
  FITTED_DAILY_SQL221,
  FITTED_LATEST_KEY221,
  FITTED_PREV_KEY221,
} from '../src/fitted-refresh221.js';
import { createGaussianDebias } from '../src/fitted-debias221.js';
import { qq199CleanupOldR2Cache } from '../src/qqbot149.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const audit = path.join(root, 'audit/fitted-constants-v221');
const cache = path.join(audit, '02-data/raw-stats-cache');
const read = file => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const hasAuditFixtures = fs.existsSync(path.join(cache, 'catalogs.json'));
const frozen = read(root + '/src/fitted-deleted-frozen221.json');
const staticCurrent = read(root + '/src/fitted-constants188.json');
const chunisupportSnapshot = read(root + '/src/chunisupport-snapshot.json');
const chunisupportExtra = read(root + '/src/chunisupport-extra221.json');
const chunirecSnapshot = read(root + '/src/chunirec-snapshot.json');

// CN availability changes the region mask, not eligibility for a real site fit.
{
  const makeSong = (id, difficulty, level_value, flags = {}) => ({
    id, title: `Fixture ${id}`, difficulties: [{ difficulty, level_value, ...flags }],
  });
  const chartId = 30000;
  const cn = makeSong(chartId, 4, 15.3);
  const jp = makeSong(chartId, 4, 15.4, { version: 25500 });
  const intl = makeSong(chartId + 1, 3, 14.8);
  const sample = { sid: chartId, d: 4, b: 169, n: 32, sssp: 6, sss: 15, ssp: 22, ss: 27, s_cnt: 31, aj: 2 };
  const anchors = Array.from({length:16}, (_,i)=>makeSong(chartId+i+2, 3, 14+i/10));
  const rows = [sample, ...anchors.map(song=>({...sample,sid:song.id,d:3}))];
  const before = computeFittedV188({
    cnCat: { songs: [makeSong(chartId, 4, 15.3, { defaultLocked: true }), ...anchors] },
    jpCat: { songs: [jp, ...anchors] }, intlCat: { songs: [intl] }, siteRows: rows,
  });
  assert.equal(before[0].regions, 2);
  assert.equal(before[0].version, 25500);
  assert.equal(before[0].site.n, 32);
  assert.equal(before[0].site.src, '站内');
  assert.equal(sourceMaskForResult(before[0]), 5);
  assert.deepEqual(before[0].hyb, { ...before[0].site, src: '仅站内' });
  const intlOnly = before.find(row=>row.id===intl.id);
  assert.equal(intlOnly.regions, 4);
  assert.equal(intlOnly.site.fit, 14.8);
  assert.equal(intlOnly.site.n, 0);
  assert.equal(intlOnly.site.src, '官方基准');
  assert.equal(sourceMaskForResult(intlOnly), 4);
  const after = computeFittedV188({ cnCat: { songs: [cn, ...anchors] }, jpCat: { songs: [jp, ...anchors] }, siteRows: rows });
  assert.equal(after[0].regions, 3);
  assert.deepEqual(after[0].site, before[0].site);
  assert.equal(sourceMaskForResult(after[0]) & 1, 1, 'newly released CN chart uses real site samples');
  const cnOnly = computeFittedV188({ cnCat: { songs: [cn] }, jpCat: { songs: [] } });
  assert.equal(cnOnly[0].official, 15.3);
  assert.equal(cnOnly[0].regions, 1);
  assert.equal(sourceMaskForResult(cnOnly[0]), 4, 'official fallback never claims site samples');
}

const dailySqlFile = fs.readFileSync(root + '/scripts/d1-v188-aggregate221.sql', 'utf8').replace(/--.*$/gm, '').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')').replace(/\s+/g, ' ').trim();
assert.equal(FITTED_DAILY_SQL221.replace(/\(\s+/g, '(').replace(/\s+\)/g, ')').replace(/\s+/g, ' ').trim(), dailySqlFile, 'embedded daily SQL matches file');

// B. Embedded chunirec fallback must map fields (works without private audit/ fixtures).
const embeddedRec = await loadChunirec221(null, { staticChunirec: chunirecSnapshot });
assert.equal(embeddedRec.rows.length, 3383, 'embedded chunirec rows');

let first = null, table = staticCurrent, stats = null, maxDrift = 0, median = 0, p95 = 0, max = 0;
let catalogs = null, csBands = null, csExtra = null, recLive = null, compactRows = null, meta = null, v206 = null, base = null;
if (hasAuditFixtures) {
  catalogs = read(cache + '/catalogs.json');
  csBands = read(cache + '/chunisupport-all-bands.json');
  csExtra = read(cache + '/cs-extra.json');
  recLive = read(cache + '/chunirec-live.json');
  compactRows = read(audit + '/02-data/d1-v221-compact.json');
  meta = read(audit + '/03-validation/frozen-meta221.json');
  v206 = read(audit + '/02-data/fitted-constants188-v206.json');
  base = { cnCat: catalogs.cnCat, jpCat: catalogs.jpCat, cnWeSongs: catalogs.cnWeSongs || [], csBands, csExtra, recLive };

  // 1. Strict idempotency on the compact daily input.
  first = computeFittedV188({ ...base, siteRows: compactRows });
  const second = computeFittedV188({ ...base, siteRows: compactRows });
  const byKey = new Map(second.map(row => [row.key, row]));
  for (const a of first) {
    const b = byKey.get(a.key);
    for (const edition of ['site', 'ext', 'hyb']) {
      maxDrift = Math.max(maxDrift, Math.abs(Number(a[edition].fit) - Number(b[edition].fit)));
    }
  }
  assert.equal(maxDrift, 0, 'two consecutive runs must have zero drift');
  assert.equal(first.length, 2277, 'active chart count');
  assert.equal(first.filter(row => !row.inCn && row.site.n > 0).length, 397, 'non-CN site fits in compact audit');

  table = buildFittedTable221({
    activeResults: first,
    frozen,
    date: '2026-12-06',
    helpers: { sourceMaskForResult, resultToFittedEntry },
  });

  const idemOpts = {
    dryRun: true,
    d1Rows: compactRows,
    staticFitted: staticCurrent,
    frozen,
    cnCat: catalogs.cnCat,
    jpCat: catalogs.jpCat,
    cnWeSongs: catalogs.cnWeSongs || [],
    staticChunisupport: chunisupportSnapshot,
    chunisupportExtra,
    staticChunirec: chunirecSnapshot,
    computeFittedV188,
    helpers: { sourceMaskForResult, resultToFittedEntry },
  };
  const fullA = await refreshDailyFittedConstants221({ SOCIAL_IMAGES: null }, idemOpts);
  const fullB = await refreshDailyFittedConstants221({ SOCIAL_IMAGES: null }, idemOpts);
  assert.equal(JSON.stringify(fullA.table), JSON.stringify(fullB.table), 'full daily merge idempotent');
  assert.equal(fullA.summary.total, 2651);

  let extDiffCount = 0;
  let extDiffMax = 0;
  for (const key of Object.keys(table.m)) {
    const d = Math.abs(Number(fullA.table.m[key][1]) - Number(table.m[key][1]));
    if (d > 0.01) extDiffCount++;
    extDiffMax = Math.max(extDiffMax, d);
  }
  assert.equal(extDiffCount, 0, 'embedded chunirec ext differences');
  assert.ok(extDiffMax < 0.01, 'embedded chunirec ext max delta');

  // C. Production no-opts catalog branch uses CATALOG/worldsEndSongs correctly.
  const realCatalog = read(root + '/src/catalog-24000.json');
  globalThis.CATALOG = realCatalog;
  globalThis.queryCatalogFor = async region => region === 'cn' ? catalogs.cnCat : catalogs.jpCat;
  const loadedCatalogs = await loadCatalogs221(null, {});
  assert.ok(loadedCatalogs.cnWeSongs.length >= 52, 'new releases can add CN WE charts');
  assert.ok(loadedCatalogs.cnWeSongs.some(song => Number(song.id) === 8098), 'CN-only WE retained');
  const noOptsActive = computeFittedV188({
    ...base,
    cnCat: loadedCatalogs.cnCat,
    jpCat: loadedCatalogs.jpCat,
    cnWeSongs: loadedCatalogs.cnWeSongs,
    siteRows: compactRows,
  });
  assert.equal(noOptsActive.length, 2277, 'no-opts catalog active charts');
  delete globalThis.CATALOG;
  delete globalThis.queryCatalogFor;
}

// 2/3. Frozen immutability + format contract.
const frozenKeys = Object.keys(frozen.m);
for (const key of frozenKeys) {
  assert.equal(JSON.stringify(table.m[key]), JSON.stringify(frozen.m[key]), 'frozen m immutable: ' + key);
  assert.equal(table.src[key], frozen.src[key], 'frozen src immutable: ' + key);
}
assert.equal(table.count, 2651, 'merged count');
assert.equal(Object.keys(table.m).length, 2651, 'merged key count');
stats = assertFittedTable221(table, { frozen, baselineActiveCount: 2277 });
assert.equal(stats.active, 2277);
assert.equal(stats.frozen, 374);
const refreshedDistribution = { 2: 116, 3: 2233, 4: 234, 5: 68 };
assert.deepEqual(stats.srcDistribution, hasAuditFixtures ? refreshedDistribution : { 2: 511, 3: 1838, 4: 236, 5: 66 });
for (const [key, entry] of Object.entries(table.m)) {
  assert.ok(Array.isArray(entry) && entry.length === 3, 'triple: ' + key);
  for (const value of entry) assert.ok(Number.isInteger(value) && value >= 100 && value <= 1650, 'range: ' + key);
  assert.ok(Number.isInteger(table.src[key]) && table.src[key] >= 1 && table.src[key] <= 7, 'src: ' + key);
}

// 4. WE dirty keys are gone; 8177 / 8180 keep proper title keys.
assert.equal(Object.keys(table.wt).filter(key => key.startsWith(':')).length, 0, 'no empty wt keys');
const normTitle = value => String(value || '')
  .replace(/^\[[^\]]{1,4}\]\s*/, '')
  .replace(/^(.+)【[^】]{1,20}】$/, '$1')
  .replace(/`\[[^\]]+\]`/g, '')
  .replace(/[\s\u3000]+/g, '')
  .replace(/[’']/g, "'")
  .toLowerCase();
const normTitleKey = value => normTitle(String(value || '').replace(/^[\[【][^\]】]{1,4}[\]】]\s*/, '')).replace(/[^\p{L}\p{N}~!]+/gu, '');
for (const [id, value] of [['8177', 1519], ['8180', 1314]]) {
  const wm = table.wm[id];
  const key = normTitleKey(wm[0]);
  assert.equal(table.wt[key], value, 'WE title key ' + id);
  assert.equal(table.wt[key + ':' + wm[1]], value, 'WE kanji key ' + id);
}

if (hasAuditFixtures) {
  // 5. Gaussian debias is continuous at the old tier boundaries.
  assert.equal(meta.debias.bandwidth, 0.45);
  const debias = createGaussianDebias(meta.debias.points, meta.debias.bandwidth);
  assert.ok(Math.abs(debias(12.79) - debias(12.80)) < 0.01, '12.79/12.80 continuity');
  assert.ok(Math.abs(debias(13.89) - debias(13.90)) < 0.01, '13.89/13.90 continuity');
  let maxStep = 0;
  for (let x = 9; x < 16.5; x += 0.01) maxStep = Math.max(maxStep, Math.abs(debias(x) - debias(x + 0.01)));
  assert.ok(maxStep < 0.01, '0.01-step continuity: ' + maxStep);

  // 6. Eleven key charts; n<10 keeps prior; src=5 hybrid strictly brackets.
  const keys = ['964:3', '640:3', '296:3', '647:3', '2173:3', '988:3', '2259:3', '2016:3', '215:3', '42:3', '779:3'];
  for (const key of keys) assert.ok(table.m[key], 'key chart present: ' + key);
  for (const key of ['964:3', '640:3', '296:3', '647:3']) {
    const prior = v206.m[key];
    const expected = Array.isArray(prior) ? prior.map(Number) : [Number(prior), Number(prior), Number(prior)];
    assert.deepEqual(table.m[key], expected, 'n<10 prior: ' + key);
    assert.equal(table.src[key], 4, 'n<10 src: ' + key);
  }
  assert.deepEqual(table.m['779:3'], [1245, 1245, 1245]);
  assert.equal(table.src['779:3'], 2);
  for (const key of frozenKeys) {
    if (table.src[key] !== 5) continue;
    const entry = table.m[key];
    const lo = Math.min(entry[0], entry[1]);
    const hi = Math.max(entry[0], entry[1]);
    assert.ok(entry[2] >= lo && entry[2] <= hi, 'hyb brackets site/ext: ' + key);
    if (entry[0] !== entry[1]) assert.notEqual(entry[2], entry[0], 'hyb not naked site: ' + key);
  }

  // 7. The original external column is unchanged. Site and hybrid goldens
  // use the v343 model with the union of all live charts eligible as CN.
  const oldRows = [];
  for (const file of ['d1-exp-ult.json', 'd1-mas-1.json', 'd1-mas-2.json', 'd1-we.json']) {
    oldRows.push(...(read(cache + '/' + file)[0]?.results || []));
  }
  const oldResult = computeFittedV188({ ...base, siteRows: oldRows });
  const original = read(audit + '/03-validation/fitted-3editions-recomputed.json');
  const originalByKey = new Map(original.map(row => [row.key, row]));
  const diffs = [];
  for (const row of oldResult) {
    const expected = originalByKey.get(row.key);
    assert.ok(expected, 'original key present: ' + row.key);
    diffs.push(Math.abs(Number(row.ext.fit) - Number(expected.ext.fit)));
  }
  const fingerprint = edition => createHash('sha256').update(JSON.stringify(oldResult.map(row => [row.key, row[edition].fit]))).digest('hex');
  assert.equal(fingerprint('site'), '163997157cda78e1545ebadcf68d0de39d6aacfc7178bfaf3980d92fae7e6907');
  assert.equal(fingerprint('hyb'), '83fb3247908919ffd23fb5da2b4964447219bdce67aa196bd395983912f7034a');
  diffs.sort((a, b) => a - b);
  median = diffs[Math.floor(diffs.length / 2)];
  p95 = diffs[Math.floor(diffs.length * 0.95)];
  max = diffs[diffs.length - 1];
  assert.equal(diffs.length, 2277, 'original external value count');
  assert.equal(median, 0, 'original median');
  assert.equal(p95, 0, 'original p95');
  assert.equal(max, 0, 'original max');
}

// 8a. Fail-closed: NaN and too-few input never write R2.
const bad = JSON.parse(JSON.stringify(table));
bad.m['3:3'] = [NaN, 1500, 1500];
assert.throws(() => assertFittedTable221(bad, { frozen, baselineActiveCount: 2277 }), /invalid fitted value/);
const puts = [];
const mockBucket = {
  get: async () => null,
  put: async key => { puts.push(key); },
};
await assert.rejects(() => refreshDailyFittedConstants221({ SOCIAL_IMAGES: mockBucket }, {
  d1Rows: [],
  staticFitted: staticCurrent,
  frozen,
  cnCat: { songs: [] },
  jpCat: { songs: [], worldsEndSongs: [] },
  cnWeSongs: [],
  staticChunisupport: { charts: {} },
  chunisupportSnapshotToBands: () => ({}),
  chunisupportExtra: {},
  staticChunirec: chunirecSnapshot,
  computeFittedV188,
  helpers: { sourceMaskForResult, resultToFittedEntry },
}), /D1 daily aggregate returned too few rows/);
assert.equal(puts.length, 0, 'fail-closed must not write R2');

// 8b. Domain parser compatibility: src 2/3/4/5 + old scalar.
const domainSource = fs.readFileSync(root + '/src/domain.js', 'utf8') + '\n;globalThis.__fitted221={fittedConstantFromHundredths188,fittedSourceLabel188,applyFittedConstants188,ensureLiveFittedConstants188};';
const sandbox = {
  console, Intl, Map, Set, WeakMap, Math, JSON, Date, Number, String, Boolean, Array, Object, RegExp,
  Uint8Array, parseInt, parseFloat, isNaN, isFinite, encodeURIComponent, decodeURIComponent,
  FITTED_CONSTANTS188: staticCurrent,
};
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(domainSource, sandbox);
const parse = (raw, src) => sandbox.__fitted221.fittedConstantFromHundredths188(raw, src);
const label = entry => sandbox.__fitted221.fittedSourceLabel188(entry, true);
assert.deepEqual(
  { hasSite: parse([1500, 1400, 1450], 2).hasSite, hasExt: parse([1500, 1400, 1450], 2).hasExt, extOnly: parse([1500, 1400, 1450], 2).extOnly, label: label(parse([1500, 1400, 1450], 2)) },
  { hasSite: false, hasExt: true, extOnly: true, label: '仅站外' },
);
assert.deepEqual(
  { hasSite: parse([1500, 1400, 1450], 3).hasSite, hasExt: parse([1500, 1400, 1450], 3).hasExt, extOnly: parse([1500, 1400, 1450], 3).extOnly, label: label(parse([1500, 1400, 1450], 3)) },
  { hasSite: true, hasExt: true, extOnly: false, label: '站内+站外' },
);
assert.deepEqual(
  { hasSite: parse([1500, 1400, 1450], 4).hasSite, hasExt: parse([1500, 1400, 1450], 4).hasExt, fallback: parse([1500, 1400, 1450], 4).isOfficialFallback, extOnly: parse([1500, 1400, 1450], 4).extOnly, label: label(parse([1500, 1400, 1450], 4)) },
  { hasSite: false, hasExt: false, fallback: true, extOnly: false, label: '官方兜底' },
);
assert.deepEqual(
  { hasSite: parse([1500, 1400, 1450], 5).hasSite, hasExt: parse([1500, 1400, 1450], 5).hasExt, fallback: parse([1500, 1400, 1450], 5).isOfficialFallback, extOnly: parse([1500, 1400, 1450], 5).extOnly, label: label(parse([1500, 1400, 1450], 5)) },
  { hasSite: true, hasExt: false, fallback: true, extOnly: false, label: '站内实测' },
);
assert.equal(parse(1500).extOnly, true, 'old scalar remains extOnly');
assert.equal(parse([1500, 1400, 1450]).extOnly, false, 'old array remains non-extOnly');

// 8b2. Live table wiring: Worker entry calls ensure, frontend prefetches API.
const liveTable = JSON.parse(JSON.stringify(table));
liveTable.m['3:3'] = [1234, 1200, 1230];
liveTable.src['3:3'] = 3;
sandbox.publicFittedConstants221 = async () => liveTable;
assert.equal(await sandbox.__fitted221.ensureLiveFittedConstants188({}), true);
assert.deepEqual([parse(liveTable.m['3:3'], 3).site, parse(liveTable.m['3:3'], 3).ext, parse(liveTable.m['3:3'], 3).hyb], [12.34, 12, 12.3]);
assert.ok(/await\s+(?:Promise\.all\(\[\s*)?ensureLiveFittedConstants188\(env\)/.test(fs.readFileSync(root + '/src/server.js', 'utf8')), 'worker entry loads live fitted table');
assert.ok(fs.readFileSync(root + '/src/domain.js', 'utf8').includes("fetch('/api/fitted-constants'"), 'frontend prefetches live fitted table');

// 8c. Cleanup never deletes statistics/*.
const deleted = [];
await qq199CleanupOldR2Cache({
  SOCIAL_IMAGES: {
    list: async ({ prefix }) => ({
      objects: [
        { key: 'statistics/fitted-constants/latest.json.gz', uploaded: new Date(1000) },
        ...(prefix === 'qqbot/' ? [{ key: 'qqbot/old.jpg', uploaded: new Date(1000) }] : []),
      ],
      truncated: false,
    }),
    delete: async keys => { deleted.push(...(Array.isArray(keys) ? keys : [keys])); },
  },
}, Date.now(), { retentionMs: 1, maxDeletes: 10 });
assert.ok(deleted.includes('qqbot/old.jpg'), 'cleanup still removes qqbot');
assert.equal(deleted.some(key => key.startsWith('statistics/')), false, 'cleanup never removes statistics');

if (hasAuditFixtures) {
  // 8d. Success path backs up latest before writing latest.
  const oldBytes = new Uint8Array(zlib.gzipSync(Buffer.from(JSON.stringify(staticCurrent))));
  const writes = [];
  const successBucket = {
    get: async key => key === FITTED_LATEST_KEY221 ? { arrayBuffer: async () => oldBytes } : null,
    put: async (key, value) => { writes.push({ key, bytes: value.byteLength || value.length || 0 }); },
  };
  const success = await refreshDailyFittedConstants221({ SOCIAL_IMAGES: successBucket }, {
    d1Rows: compactRows,
    staticFitted: staticCurrent,
    frozen,
    cnCat: catalogs.cnCat,
    jpCat: catalogs.jpCat,
    cnWeSongs: catalogs.cnWeSongs || [],
    staticChunisupport: chunisupportSnapshot,
    chunisupportExtra,
    staticChunirec: chunirecSnapshot,
    computeFittedV188,
    helpers: { sourceMaskForResult, resultToFittedEntry },
  });
  assert.equal(success.summary.total, 2651);
  assert.deepEqual(writes.map(write => write.key), [FITTED_PREV_KEY221, FITTED_LATEST_KEY221], 'prev before latest');
  assert.ok(writes[1].bytes > 1000, 'latest gzip written');

  // 8e. Static/previous ext fallback still refreshes site/hyb without writing.
  const fallback = await refreshDailyFittedConstants221({ SOCIAL_IMAGES: null }, {
    dryRun: true,
    forcePreviousExt: true,
    previousTable: staticCurrent,
    d1Rows: compactRows,
    staticFitted: staticCurrent,
    frozen,
    cnCat: catalogs.cnCat,
    jpCat: catalogs.jpCat,
    cnWeSongs: catalogs.cnWeSongs || [],
    staticChunisupport: chunisupportSnapshot,
    chunisupportExtra,
    staticChunirec: chunirecSnapshot,
    computeFittedV188,
    helpers: { sourceMaskForResult, resultToFittedEntry },
  });
  assert.equal(fallback.summary.extFallback, 2277, 'previous ext kept for every active chart');
  assert.equal(fallback.summary.total, 2651);
  assert.deepEqual(fallback.summary.srcDistribution, refreshedDistribution, 'fallback keeps src mask distribution');
  for (const row of first) {
    const ext = staticCurrent.m[row.key][1] / 100;
    const extActual = Boolean(staticCurrent.src[row.key] & 2);
    const site = row.site.fit;
    const hyb = !row.site.n ? ext : extActual ? Number(((0.92 * site + 0.45 * ext) / 1.37).toFixed(2)) : site;
    assert.deepEqual(fallback.table.m[row.key], [site, ext, hyb].map(x => Math.round(x * 100)), 'fallback: ' + row.key);
    assert.equal(fallback.table.src[row.key], (row.site.n ? 1 : 0) | (extActual ? 2 : 4), 'fallback src: ' + row.key);
  }
}

const cacheReads = [];
const cacheBucket = {
  get: async () => {
    cacheReads.push(1);
    return { arrayBuffer: async () => new Uint8Array(zlib.gzipSync(Buffer.from(JSON.stringify(table)))) };
  },
};
const liveA = await publicFittedConstants221({ SOCIAL_IMAGES: cacheBucket });
const liveB = await publicFittedConstants221({ SOCIAL_IMAGES: cacheBucket });
assert.equal(liveA.count, 2651);
assert.equal(liveB.count, 2651);
assert.equal(cacheReads.length, 1, '10-minute runtime cache');
globalThis.FITTED_CONSTANTS188 = table;
const apiResponse = await publicFittedConstantsApi221(new Request('https://test.local/api/fitted-constants'), {});
assert.equal(apiResponse.status, 200);
assert.match(apiResponse.headers.get('Cache-Control') || '', /max-age=600/);
assert.equal((await apiResponse.json()).count, 2651);

console.log(hasAuditFixtures ? 'v221 fitted refresh: 8 assertion groups PASS' : 'v221 fitted refresh: standalone CI contract PASS (private audit/ fixtures absent)');
console.log(JSON.stringify({ mode: hasAuditFixtures ? 'full' : 'standalone', active: stats.active, total: table.count, maxDrift, originalExt: { median, p95, max }, srcDistribution: stats.srcDistribution }, null, 2));
