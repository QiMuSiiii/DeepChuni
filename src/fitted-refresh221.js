// v221 · daily fitted-constant refresh + runtime reader.
// Concatenated into the Worker bundle; also importable in Node tests.
// All external dependencies can be injected via opts for tests.

export const FITTED_LATEST_KEY221 = 'statistics/fitted-constants/latest.json.gz';
export const FITTED_PREV_KEY221 = 'statistics/fitted-constants/prev.json.gz';
export const CHUNIREC_R2_KEY221 = 'statistics/chunirec/snapshot.json.gz';
export const CHUNISUPPORT_LIVE_KEY221 = 'statistics/chunisupport/latest.json.gz';
export const FITTED_CACHE_TTL221 = 10 * 60 * 1000;
export const FITTED_MIN_TOTAL221 = 2500;
export const FITTED_ACTIVE_RETENTION221 = 0.95;

// Must stay byte-equivalent (after comment/whitespace normalization) to
// scripts/d1-v188-aggregate221.sql. The test suite checks this.
function fittedAggregateSql221(mode) {
  const lower = mode === 'lower';
  const diffs = lower ? '0, 1, 2' : mode === 'upper' ? '2, 3, 4' : '0, 1, 2, 3, 4';
  return `
WITH regular AS (
  SELECT c.song_id AS sid, c.difficulty AS d,
    CASE
      WHEN s.rating IS NULL OR s.rating < 15.0 THEN 145
      WHEN s.rating < 15.5 THEN 152
      WHEN s.rating < 16.0 THEN 157
      WHEN s.rating >= 17.5 THEN 175
      WHEN c.difficulty IN (${lower ? '0, 1, 2' : '0, 1'}) THEN 5 * CAST(FLOOR(s.rating * 2) AS INT)
      ELSE CAST(FLOOR(s.rating * 10) AS INT)
    END AS b,
    c.score AS score, c.lamp AS lamp
  FROM sample_charts c
  JOIN samples s ON s.sample_key = c.sample_key
  WHERE c.difficulty IN (${diffs}) AND c.score >= 950000
)${lower ? ', allrows AS (SELECT * FROM regular)' : `, we AS (
  SELECT CAST(json_extract(j.value, '$.id') AS INT) AS sid, 5 AS d,
    CASE
      WHEN s.rating IS NULL OR s.rating < 15.0 THEN 145
      WHEN s.rating < 15.5 THEN 152
      WHEN s.rating < 16.0 THEN 157
      WHEN s.rating >= 17.5 THEN 175
      ELSE CAST(FLOOR(s.rating * 10) AS INT)
    END AS b,
    CAST(json_extract(j.value, '$.score') AS INT) AS score,
    json_extract(j.value, '$.full_combo') AS lamp
  FROM samples s
  JOIN sources src ON src.id = s.source_id,
       json_each(src.payload, '$.scores') j
  WHERE json_extract(j.value, '$.level_index') = 5
    AND CAST(json_extract(j.value, '$.score') AS INT) >= 950000
), allrows AS (SELECT * FROM regular UNION ALL SELECT * FROM we)`}
SELECT sid, d, b, COUNT(*) AS n,
  SUM(CASE WHEN score >= 1009000 THEN 1 ELSE 0 END) AS sssp,
  SUM(CASE WHEN score >= 1007500 THEN 1 ELSE 0 END) AS sss,
  SUM(CASE WHEN score >= 1005000 THEN 1 ELSE 0 END) AS ssp,
  SUM(CASE WHEN score >= 1000000 THEN 1 ELSE 0 END) AS ss,
  SUM(CASE WHEN score >= 975000 THEN 1 ELSE 0 END) AS s_cnt,
  SUM(CASE WHEN (lamp IN ('alljustice','alljusticecritical') OR score = 1010000) THEN 1 ELSE 0 END) AS aj
FROM allrows GROUP BY sid, d, b;
`;

}
export const FITTED_DAILY_SQL221 = fittedAggregateSql221('all');
export const FITTED_LOWER_SQL221 = fittedAggregateSql221('lower');

const fittedRuntimeCache221 = new WeakMap();

function decodeGzipBase64_221(value) {
  if (!value) return null;
  if (value instanceof Uint8Array) return value;
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  const raw = typeof value === 'string' ? value : value.gzip;
  if (!raw) return null;
  const binary = atob(raw);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function gunzipJson221(value) {
  const bytes = decodeGzipBase64_221(value);
  if (!bytes) throw new Error('gzip payload missing');
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return await new Response(stream).json();
}

async function gzipJson221(value) {
  const input = new Response(JSON.stringify(value));
  const stream = input.body.pipeThrough(new CompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

function staticValue221(name, fallback) {
  if (name === 'FITTED_CONSTANTS188' && typeof FITTED_CONSTANTS188 !== 'undefined') return FITTED_CONSTANTS188;
  if (name === 'FITTED_DELETED_FROZEN221' && typeof FITTED_DELETED_FROZEN221 !== 'undefined') return FITTED_DELETED_FROZEN221;
  if (name === 'CHUNISUPPORT_SNAPSHOT' && typeof CHUNISUPPORT_SNAPSHOT !== 'undefined') return CHUNISUPPORT_SNAPSHOT;
  if (name === 'CHUNISUPPORT_EXTRA221' && typeof CHUNISUPPORT_EXTRA221 !== 'undefined') return CHUNISUPPORT_EXTRA221;
  if (name === 'CHUNIREC_SNAPSHOT' && typeof CHUNIREC_SNAPSHOT !== 'undefined') return CHUNIREC_SNAPSHOT;
  if (name === 'CATALOG' && typeof CATALOG !== 'undefined') return CATALOG;
  return fallback;
}

function entryTriple221(value) {
  if (Array.isArray(value) && value.length >= 3) return [Number(value[0]), Number(value[1]), Number(value[2])];
  const n = Number(value);
  return [n, n, n];
}

export function fittedTableStats221(table) {
  const keys = Object.keys(table?.m || {});
  const dist = {};
  for (const key of keys) {
    const src = Number(table.src?.[key]);
    dist[src] = (dist[src] || 0) + 1;
  }
  return { count: keys.length, srcDistribution: dist };
}

export function normalizeFrozen221(frozen) {
  if (!frozen?.m || !frozen?.src) throw new Error('frozen table invalid');
  return frozen;
}

export function assertFittedTable221(table, { frozen, baselineActiveCount, addedLowCount = 0 } = {}) {
  const keys = Object.keys(table?.m || {});
  if (keys.length < FITTED_MIN_TOTAL221) throw new Error('fitted total below 2500: ' + keys.length);
  const frozenKeys = new Set(Object.keys(frozen?.m || {}));
  const frozenCount = frozenKeys.size;
  const activeCount = keys.length - frozenCount;
  const baseline = Number(baselineActiveCount) || 0;
  // New lower charts must not hide an incomplete original aggregate.
  const comparableCount = activeCount - addedLowCount;
  if (baseline > 0 && comparableCount < Math.ceil(baseline * FITTED_ACTIVE_RETENTION221)) {
    throw new Error(`fitted active retention below 95%: ${comparableCount}/${baseline}`);
  }
  if (table.count !== keys.length) throw new Error('fitted count mismatch');
  for (const key of keys) {
    const entry = table.m[key];
    if (!Array.isArray(entry) || entry.length !== 3) throw new Error('non-triple fitted entry: ' + key);
    for (const value of entry) {
      if (!Number.isInteger(value) || value < 100 || value > 1650) throw new Error('invalid fitted value: ' + key);
    }
    const src = table.src?.[key];
    if (!Number.isInteger(src) || src < 1 || src > 7) throw new Error('invalid fitted src: ' + key);
  }
  for (const key of frozenKeys) {
    if (!Object.hasOwn(table.m, key)) throw new Error('frozen key missing: ' + key);
    if (JSON.stringify(table.m[key]) !== JSON.stringify(frozen.m[key])) throw new Error('frozen m changed: ' + key);
    if (Number(table.src[key]) !== Number(frozen.src[key])) throw new Error('frozen src changed: ' + key);
  }
  return { total: keys.length, active: activeCount, frozen: frozenCount, ...fittedTableStats221(table) };
}

export function buildFittedTable221({ activeResults, frozen, date, helpers } = {}) {
  const toEntry = helpers?.resultToFittedEntry || (typeof resultToFittedEntry === 'function' ? resultToFittedEntry : null);
  const toSrc = helpers?.sourceMaskForResult || (typeof sourceMaskForResult === 'function' ? sourceMaskForResult : null);
  if (!toEntry || !toSrc) throw new Error('fitted helpers missing');
  const out = { v: 'v221', date: date || new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10), count: 0, m: {}, src: {}, regions: {}, wo: frozen?.wo || {}, wt: frozen?.wt || {}, wm: frozen?.wm || {} };
  const activeKeys = new Set();
  for (const result of activeResults || []) {
    if (!result?.key) continue;
    if (activeKeys.has(result.key)) throw new Error('duplicate active key: ' + result.key);
    activeKeys.add(result.key);
    out.m[result.key] = toEntry(result);
    out.src[result.key] = toSrc(result);
    if (result.regions) out.regions[result.key] = result.regions;
  }
  for (const [key, entry] of Object.entries(frozen?.m || {})) {
    if (activeKeys.has(key)) throw new Error('active/frozen overlap: ' + key);
    out.m[key] = entryTriple221(entry);
    out.src[key] = Number(frozen.src[key]);
  }
  out.count = Object.keys(out.m).length;
  return out;
}

export async function loadChunisupportBands221(env, opts = {}) {
  const bucket = opts.bucket || env?.SOCIAL_IMAGES;
  const staticSnapshot = opts.staticChunisupport || staticValue221('CHUNISUPPORT_SNAPSHOT', null);
  const extraRaw = opts.chunisupportExtra || staticValue221('CHUNISUPPORT_EXTRA221', null);
  const toBands = opts.chunisupportSnapshotToBands || (typeof chunisupportSnapshotToBands === 'function' ? chunisupportSnapshotToBands : null);
  if (!toBands) throw new Error('chunisupport band converter missing');
  let snapshot = null;
  let source = 'none';
  let warning = null;
  if (staticSnapshot) {
    snapshot = staticSnapshot.charts ? staticSnapshot : await gunzipJson221(staticSnapshot);
    source = 'static';
  }
  if (bucket && opts.liveChunisupport !== false) {
    try {
      const object = await bucket.get(CHUNISUPPORT_LIVE_KEY221);
      if (object) {
        const live = await gunzipJson221(await object.arrayBuffer());
        if (live?.charts && typeof live.charts === 'object') {
          const charts = { ...(snapshot?.charts || {}), ...live.charts };
          snapshot = { ...(snapshot || {}), ...live, charts, chartCount: Object.keys(charts).length };
          source = snapshot?.charts ? 'r2+static' : 'r2';
        } else {
          warning = 'invalid live chunisupport snapshot';
        }
      } else {
        warning = 'missing live chunisupport snapshot';
      }
    } catch (error) {
      warning = String(error?.message || error).slice(0, 160);
    }
  }
  if (!snapshot?.charts || Object.keys(snapshot.charts).length === 0) throw new Error('chunisupport baseline unavailable' + (warning ? ': ' + warning : ''));
  const extra = extraRaw
    ? (extraRaw.gzip ? await gunzipJson221(extraRaw) : extraRaw)
    : (opts.csExtra || {});
  return {
    bands: toBands(snapshot),
    csExtra: extra,
    snapshot,
    source,
    warning,
    chartCount: Object.keys(snapshot.charts).length,
  };
}

export async function loadChunirec221(env, opts = {}) {
  const bucket = opts.bucket || env?.SOCIAL_IMAGES;
  const staticRaw = opts.staticChunirec || staticValue221('CHUNIREC_SNAPSHOT', null);
  let rows = null;
  let source = 'none';
  let warning = null;
  if (bucket && opts.liveChunirec !== false) {
    try {
      const object = await bucket.get(CHUNIREC_R2_KEY221);
      if (object) {
        const payload = await gunzipJson221(await object.arrayBuffer());
        const candidate = Array.isArray(payload) ? payload : (payload?.charts && typeof payload.charts === 'object' ? Object.values(payload.charts) : null);
        if (Array.isArray(candidate) && candidate.length) { rows = candidate; source = 'r2'; }
        else warning = 'invalid chunirec snapshot';
      } else warning = 'missing chunirec snapshot';
    } catch (error) {
      warning = String(error?.message || error).slice(0, 160);
    }
  }
  if (!rows && staticRaw) {
    const payload = Array.isArray(staticRaw) ? staticRaw : await gunzipJson221(staticRaw);
    const candidate = Array.isArray(payload) ? payload : (payload?.charts && typeof payload.charts === 'object' ? Object.values(payload.charts) : null);
    if (Array.isArray(candidate) && candidate.length) { rows = candidate; source = 'static'; }
  }
  if (!Array.isArray(rows)) throw new Error('chunirec baseline unavailable' + (warning ? ': ' + warning : ''));
  return {
    rows: rows.map(row => ({
      title: row.title,
      difficulty: Number(row.difficulty),
      constant: Number(row.constant),
      players: Number(row.players) || 0,
      counts: row.counts || {},
    })).filter(row => row.difficulty >= 2 && row.difficulty <= 5),
    source,
    warning,
  };
}

async function loadDailyRows221(env, opts = {}) {
  if (Array.isArray(opts.d1Rows)) {
    if (opts.d1Rows.length < 1000) throw new Error('D1 daily aggregate returned too few rows');
    return opts.d1Rows;
  }
  if (!env?.DB?.prepare) throw new Error('D1 binding missing');
  const result = await env.DB.prepare(opts.sql || FITTED_DAILY_SQL221).all();
  const rows = Array.isArray(result?.results) ? result.results : (Array.isArray(result) ? result : null);
  if (!rows || rows.length < 1000) throw new Error('D1 daily aggregate returned too few rows');
  return rows;
}

export function extractCnWeSongs221(...sources) {
  const out = [];
  const seen = new Set();
  for (const source of sources) {
    const list = Array.isArray(source)
      ? source
      : [...(source?.songs || []), ...(source?.worldsEndSongs || [])];
    for (const song of list) {
      const id = Number(song?.id);
      if (!Number.isSafeInteger(id) || seen.has(id)) continue;
      if (!(song.difficulties || []).some(d => Number(d.difficulty) === 5)) continue;
      seen.add(id);
      out.push(song);
    }
  }
  return out;
}

export async function loadCatalogs221(env, opts = {}) {
  let cnCat = opts.cnCat;
  let jpCat = opts.jpCat;
  let intlCat = opts.intlCat;
  if (!cnCat || !jpCat || (!intlCat && typeof queryCatalogFor === 'function')) {
    if (typeof queryCatalogFor !== 'function') throw new Error('catalog loader missing');
    if (typeof ensureLiveCatalogData223 === 'function') await ensureLiveCatalogData223(env);
    const now = opts.now ?? Date.now();
    const verFor = (reg, fb) => typeof defaultConstantVersion === 'function' ? defaultConstantVersion(reg) : fb;
    [cnCat, jpCat, intlCat] = await Promise.all([
      cnCat || queryCatalogFor('cn', verFor('cn', 24527), env, now),
      jpCat || queryCatalogFor('jp', verFor('jp', 25500), env, now),
      intlCat || queryCatalogFor('intl', verFor('intl', 25000), env, now),
    ]);
  }
  const catalog = opts.catalog || staticValue221('CATALOG', null);
  const cnWeSongs = opts.cnWeSongs || extractCnWeSongs221(catalog, cnCat);
  // The regional queries expose delistings separately, even without the _all
  // suffix. Pass them with the archive so the model can skip frozen keys.
  const deletedSongs = [
    ...(opts.deletedSongs || []), ...(jpCat.deletedSongs || []), ...(cnCat.deletedSongs || []), ...(intlCat?.deletedSongs || []),
    ...(catalog?.deletedSongs || []), ...(catalog?.songs || []).filter(song => song.deleted),
  ];
  const frozen = opts.frozen || staticValue221('FITTED_DELETED_FROZEN221', null);
  return { cnCat, jpCat, intlCat, cnWeSongs, deletedSongs, frozen };
}

function applyExtFallback221(results, baseline) {
  if (!baseline?.m) return 0;
  let replaced = 0;
  for (const result of results) {
    const raw = baseline.m[result.key];
    if (!raw) continue;
    const ext = entryTriple221(raw)[1] / 100;
    const mask = Number(baseline.src?.[result.key]);
    const extActual = Number.isInteger(mask) ? Boolean(mask & 2) : true;
    result.ext = { ...(result.ext || {}), fit: ext, n: extActual ? 1 : 0, src: extActual ? '上一版站外' : '上一版官方兜底' };
    const siteN = Number(result.site?.n) || 0;
    const site = Number(result.site?.fit);
    let fit = ext;
    if (siteN > 0 && Number.isFinite(site)) {
      fit = extActual ? Number(((0.92 * site + 0.45 * ext) / (0.92 + 0.45)).toFixed(2)) : site;
    }
    result.hyb = { ...(result.hyb || {}), fit };
    replaced++;
  }
  return replaced;
}

async function readLatestFitted221(bucket) {
  if (!bucket?.get) return null;
  const object = await bucket.get(FITTED_LATEST_KEY221);
  if (!object) return null;
  const table = await gunzipJson221(await object.arrayBuffer());
  if (!table?.m || typeof table.m !== 'object') throw new Error('invalid latest fitted table');
  return table;
}

export async function refreshDailyFittedConstants221(env, opts = {}) {
  const bucket = opts.bucket || env?.SOCIAL_IMAGES;
  const staticFitted = opts.staticFitted || staticValue221('FITTED_CONSTANTS188', null);
  const catalogs = await loadCatalogs221(env, opts);
  const frozen = normalizeFrozen221(catalogs.frozen);
  const staticKeys = new Set(Object.keys(staticFitted?.m || {}));
  const frozenKeys = new Set(Object.keys(frozen.m));
  const baselineActiveCount = opts.baselineActiveCount || [...staticKeys].filter(key => !frozenKeys.has(key)).length;
  // Keep the original high-chart model's memory budget. Discard the lower
  // band rows before loading the external baselines and full-resolution rows.
  const split = !opts.d1Rows && !opts.sql;
  const compute = opts.computeFittedV188 || (typeof computeFittedV188 === 'function' ? computeFittedV188 : null);
  if (!compute) throw new Error('fitted engine missing');
  const lowerFits = split && opts.includeLow !== false ? await lowerFits221(env, catalogs, compute) : [];
  let cs;
  let forcePreviousExt = Boolean(opts.forcePreviousExt);
  try {
    cs = await loadChunisupportBands221(env, opts);
  } catch (error) {
    cs = { bands: {}, csExtra: {}, source: 'previous-ext', warning: String(error?.message || error).slice(0, 160), chartCount: 0 };
    forcePreviousExt = true;
  }
  const rec = await loadChunirec221(env, opts);
  const rows = await loadDailyRows221(env, split ? { sql: fittedAggregateSql221('upper') } : opts);
  const results = compute({
    ...catalogs,
    siteRows: rows,
    includeLow: split ? false : opts.includeLow ?? (Array.isArray(opts.d1Rows) ? undefined : true),
    csBands: cs.bands,
    csExtra: cs.csExtra,
    recLive: rec.rows,
  });
  results.push(...lowerFits);
  let extFallback = 0;
  if (forcePreviousExt) {
    let previous = opts.previousTable;
    if (!previous) {
      try { previous = await readLatestFitted221(bucket); } catch {}
    }
    if (!previous) previous = staticFitted;
    extFallback = applyExtFallback221(results, previous);
  }
  // Re-added charts use their live fit. Keep the historical snapshot intact on disk.
  const revived = new Set(results.filter(row => row.regions && frozenKeys.has(row.key)).map(row => row.key));
  const remainingFrozen = { ...frozen, m: Object.fromEntries(Object.entries(frozen.m).filter(([key]) => !revived.has(key))) };
  const table = buildFittedTable221({ activeResults: results, frozen: remainingFrozen, date: opts.date, helpers: opts.helpers });
  const lower = results.filter(row => row.lowSite);
  const addedLowCount = lower.filter(row => !staticKeys.has(row.key)).length;
  const stats = assertFittedTable221(table, { frozen: remainingFrozen, baselineActiveCount, addedLowCount });
  table.lowSiteCount = lower.length;
  const summary = {
    ok: true,
    ...stats,
    d1Rows: rows.length,
    lowSiteCount: lower.length,
    csSource: cs.source,
    csChartCount: cs.chartCount,
    csExtraCount: Object.keys(cs.csExtra || {}).length,
    chunirecSource: rec.source,
    warnings: [cs.warning, rec.warning].filter(Boolean),
    extFallback,
    latestKey: FITTED_LATEST_KEY221,
    prevKey: FITTED_PREV_KEY221,
  };
  if (opts.dryRun) return { table, summary };
  if (!bucket?.put) throw new Error('R2 binding missing');
  const previousObject = await bucket.get(FITTED_LATEST_KEY221);
  if (previousObject) {
    const previousBytes = await previousObject.arrayBuffer();
    await bucket.put(FITTED_PREV_KEY221, previousBytes, { httpMetadata: { contentType: 'application/gzip' } });
  }
  const bytes = await gzipJson221(table);
  await bucket.put(FITTED_LATEST_KEY221, bytes, { httpMetadata: { contentType: 'application/gzip' } });
  fittedRuntimeCache221.set(bucket, { expires: Date.now() + FITTED_CACHE_TTL221, data: table });
  return { table, summary: { ...summary, bytes: bytes.byteLength } };
}

export async function publicFittedConstants221(env, opts = {}) {
  const bucket = opts.bucket || env?.SOCIAL_IMAGES;
  const now = Date.now();
  if (bucket) {
    const cached = fittedRuntimeCache221.get(bucket);
    if (cached && cached.expires > now) return cached.data;
  }
  let table = null;
  if (bucket) {
    try { table = await readLatestFitted221(bucket); } catch {}
  }
  if (!table) table = opts.staticFitted || staticValue221('FITTED_CONSTANTS188', null);
  if (!table?.m) throw new Error('fitted table unavailable');
  if (bucket) fittedRuntimeCache221.set(bucket, { expires: now + (table.lowSiteCount == null && env.DB ? 30000 : FITTED_CACHE_TTL221), data: table });
  return table;
}

async function lowerFits221(env, catalogs, compute) {
  const siteRows = await loadDailyRows221(env, { sql: FITTED_LOWER_SQL221 });
  return compute({ ...catalogs, siteRows, lowerOnly: true });
}

// Upgrading an existing snapshot only needs the compact low-chart bands.
// A short lease allows recovery from an interrupted request. The last write
// is conditional too, so a scheduled full refresh always takes precedence.
const fittedUpgrades221 = new WeakMap();
const fittedLeaseMs221 = 5 * 60 * 1000;
const fittedLeaseKey221 = 'statistics/fitted-constants/upgrade-lower-v2';
function fittedCondition221(object) {
  return object ? { etagMatches: object.etag } : new Headers({ 'If-None-Match': '*' });
}
async function upgradeFittedCoverage221(env) {
  const bucket = env.SOCIAL_IMAGES;
  const lease = await bucket.head(fittedLeaseKey221);
  if (lease && Date.now() - Number(lease.uploaded) < fittedLeaseMs221) return;
  const acquired = await bucket.put(fittedLeaseKey221, crypto.randomUUID(), { onlyIf: fittedCondition221(lease) });
  if (!acquired) return;
  const current = await bucket.get(FITTED_LATEST_KEY221);
  const bytes = current ? await current.arrayBuffer() : null;
  const base = bytes ? await gunzipJson221(bytes) : staticValue221('FITTED_CONSTANTS188', null);
  if (!base?.m || base.lowSiteCount != null) return;
  assertFittedTable221(base);
  const fits = await lowerFits221(env, await loadCatalogs221(env), computeFittedV188);
  if (!fits.length) throw new Error('no measured lower charts');
  const table = buildFittedTable221({ activeResults: fits });
  const next = { ...base, lowSiteCount: fits.length, m: { ...base.m, ...table.m },
    src: { ...base.src, ...table.src }, regions: { ...base.regions, ...table.regions } };
  next.count = Object.keys(next.m).length;
  assertFittedTable221(next);
  const httpMetadata = { contentType: 'application/gzip' };
  if (bytes) await bucket.put(FITTED_PREV_KEY221, bytes, { httpMetadata });
  const written = await bucket.put(FITTED_LATEST_KEY221, await gzipJson221(next),
    { httpMetadata, onlyIf: fittedCondition221(current) });
  if (written) fittedRuntimeCache221.set(bucket, { expires: Date.now() + FITTED_CACHE_TTL221, data: next });
}

export async function publicFittedConstantsApi221(request, env, ctx) {
  const table = await publicFittedConstants221(env);
  const bucket = env?.SOCIAL_IMAGES;
  // Only the full R2 binding handles conditional writes. The self-hosted
  // image-only bucket has get/put/head too, but no list or ETag support.
  const upgrading = table.lowSiteCount == null && bucket?.put && bucket.head && bucket.list && env.DB?.prepare;
  if (upgrading && ctx?.waitUntil && (fittedUpgrades221.get(bucket) || 0) <= Date.now()) {
    fittedUpgrades221.set(bucket, Date.now() + fittedLeaseMs221);
    ctx.waitUntil(upgradeFittedCoverage221(env).catch(error => console.error('Fitted coverage upgrade failed', error.message)));
  }
  const body = JSON.stringify(table);
  return new Response(body, {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': upgrading ? 'no-store' : 'public, max-age=600, stale-while-revalidate=3600',
      'X-Fitted-Version': String(table.v || 'v221'),
    },
  });
}
