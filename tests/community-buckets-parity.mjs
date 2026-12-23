import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import workerApp, { refreshCommunityBucketsScheduled227 } from '../worker/index.js';

// ---------------------------------------------------------------------------
// Part 1: R2 Pre-Aggregated Community Buckets — 100% Exact Parity vs Live SQL
// ---------------------------------------------------------------------------
function makeD1Adapter(sqlite) {
  return {
    prepare(sql) {
      return {
        bind(...args) {
          return {
            async first() {
              const row = sqlite.prepare(sql).get(...args);
              return row ?? null;
            },
            async all() {
              const results = sqlite.prepare(sql).all(...args);
              return { results };
            },
            async run() {
              const info = sqlite.prepare(sql).run(...args);
              return { success: true, meta: { changes: info.changes } };
            }
          };
        }
      };
    }
  };
}

function makeMemoryR2() {
  const store = new Map();
  return {
    store,
    async put(key, value, opts = {}) {
      const buf = value instanceof ArrayBuffer
        ? new Uint8Array(value.slice(0))
        : (typeof value === 'string' ? new TextEncoder().encode(value) : new Uint8Array(value));
      store.set(key, { bytes: buf, httpMetadata: opts.httpMetadata || {} });
    },
    async get(key) {
      const hit = store.get(key);
      if (!hit) return null;
      return {
        httpMetadata: hit.httpMetadata,
        body: new Blob([hit.bytes]).stream(),
        async arrayBuffer() { return hit.bytes.buffer.slice(hit.bytes.byteOffset, hit.bytes.byteOffset + hit.bytes.byteLength); },
        async json() { return JSON.parse(new TextDecoder().decode(hit.bytes)); }
      };
    }
  };
}

async function testCommunityBucketsExactness() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(`
    CREATE TABLE sources (id TEXT PRIMARY KEY, payload TEXT);
    CREATE TABLE samples (
      sample_key TEXT PRIMARY KEY,
      source_id TEXT,
      version INTEGER,
      rating REAL,
      rating_band INTEGER,
      submitted_at INTEGER
    );
    CREATE TABLE sample_charts (
      sample_key TEXT,
      song_id INTEGER,
      difficulty INTEGER,
      score INTEGER,
      rank TEXT,
      lamp TEXT,
      in_best INTEGER
    );
    CREATE TABLE read_cache99 (
      cache_key TEXT PRIMARY KEY,
      generation TEXT,
      payload TEXT,
      expires_at INTEGER,
      created_at INTEGER
    );
  `);

  // Edge-case player ratings covering exact boundaries 16.49, 16.50, 16.51, 16.59, 16.60, 17.00, 17.50, 17.70, 17.71
  const players = [
    ['p1', 16.49, 16, 1700000100000],
    ['p2', 16.50, 16, 1700000200000],
    ['p3', 16.50, 16, 1700000300000],
    ['p4', 16.50, 16, 1700000400000],
    ['p5', 16.51, 16, 1700000500000],
    ['p6', 16.59, 16, 1700000600000],
    ['p7', 16.60, 16, 1700000700000],
    ['p8', 17.00, 17, 1700000800000],
    ['p9', 17.50, 17, 1700000900000],
    ['p10', 17.70, 17, 1700001000000],
    ['p11', 17.71, 17, 1700001100000]
  ];
  const insS = sqlite.prepare('INSERT INTO samples(sample_key,source_id,version,rating,rating_band,submitted_at) VALUES (?,?,24000,?,?,?)');
  const insC = sqlite.prepare('INSERT INTO sample_charts(sample_key,song_id,difficulty,score,rank,lamp,in_best) VALUES (?,?,?,?,?,?,?)');
  // rating_band is floor(rating*2)/2 since v265 (0.5 wide); derive it instead of the old 1.0-wide value.
  for (const [k, r, , ts] of players) {
    insS.run(k, k, r, Math.floor(r * 2) / 2, ts);
    // Song 101 diff 3: played by everyone with varied scores/lamps
    const sc = k === 'p10' ? 1010000 : k === 'p2' ? 1009100 : k === 'p5' ? 1007800 : 1004000;
    const rank = sc >= 1009000 ? 'sssp' : sc >= 1007500 ? 'sss' : 'ssp';
    const lamp = sc === 1010000 ? 'alljusticecritical' : sc >= 1009000 ? 'alljustice' : 'fullcombo';
    insC.run(k, 101, 3, sc, rank, lamp, sc >= 1007500 ? 1 : 0);
    // Song 202 diff 4: played only by p2 (16.50), p6 (16.59), p10 (17.70) => 1 player per bucket, 3 across [16.5, 17.7]!
    if (['p2', 'p6', 'p10'].includes(k)) {
      insC.run(k, 202, 4, 1008500, 'sss', 'alljustice', 1);
    }
    // Song 303 diff 3: score < 950000 must be excluded
    insC.run(k, 303, 3, 940000, 'aaa', 'clear', 0);
  }

  const db = makeD1Adapter(sqlite);
  const r2 = makeMemoryR2();
  const buildInfo = await refreshCommunityBucketsScheduled227({ DB: db, SOCIAL_IMAGES: r2 }, 24000);
  assert.equal(buildInfo.ok, true);
  assert.equal(buildInfo.totalSamples, 11);
  assert.ok(r2.store.has('statistics/community/buckets-v227-24000.json.gz'));
  assert.ok(r2.store.has('statistics/community/buckets-v227-latest.json.gz'));

  const sortCharts = (arr, compact) => [...arr].sort((a, b) => {
    const ka = compact ? `${a[0]}:${a[1]}` : `${a.id}:${a.difficulty}`;
    const kb = compact ? `${b[0]}:${b[1]}` : `${b.id}:${b.difficulty}`;
    return ka.localeCompare(kb);
  });

  const cases = [
    { qs: 'version=24000&ratingMin=16.5&ratingMax=17.7&format=compact', compact: true, expectR2: true, expectSamples: 9, expectSongs: 2 },
    { qs: 'version=24000&ratingMin=16.5&ratingMax=17.7', compact: false, expectR2: true, expectSamples: 9, expectSongs: 2 },
    { qs: 'version=24000&ratingMin=16.5&ratingMax=16.5&format=compact', compact: true, expectR2: true, expectSamples: 3, expectSongs: 1 },
    { qs: 'version=24000&band=16.5&format=compact', compact: true, expectR2: true, expectSamples: 6, expectSongs: 1 },
    { qs: 'version=24000&format=compact', compact: true, expectR2: true, expectSamples: 11, expectSongs: 2 },
    { qs: 'version=24527&ratingMin=16.5&ratingMax=17.7&format=compact', compact: true, expectR2: true, expectSamples: 9, expectSongs: 2 },
    { qs: 'version=24000&ratingMin=16.51&ratingMax=17.70&format=compact', compact: true, expectR2: false, expectSamples: 6, expectSongs: 1 }
  ];

  for (const tc of cases) {
    const url = 'https://deepchuni.xyz/api/community?' + tc.qs;
    const resR2 = await workerApp.fetch(new Request(url), { DB: db, SOCIAL_IMAGES: r2 }, { waitUntil() {} });
    const resSql = await workerApp.fetch(new Request(url), { DB: db }, { waitUntil() {} });
    assert.equal(resR2.status, 200);
    assert.equal(resSql.status, 200);
    const src = resR2.headers.get('X-Community-Source') || '';
    if (tc.expectR2) {
      assert.ok(src.startsWith('r2-buckets'), `Expected r2-buckets for ${tc.qs}, got ${src}`);
    } else {
      assert.ok(src.startsWith('d1-'), `Expected d1 fallback for ${tc.qs}, got ${src}`);
    }
    const jR2 = await resR2.json();
    const jSql = await resSql.json();
    assert.equal(jR2.sampleCount, tc.expectSamples, `sampleCount mismatch on ${tc.qs}`);
    assert.equal(jR2.sampleCount, jSql.sampleCount, `R2 vs SQL sampleCount mismatch on ${tc.qs}`);
    assert.equal(jR2.updatedAt, jSql.updatedAt, `R2 vs SQL updatedAt mismatch on ${tc.qs}`);
    assert.equal(jR2.version, jSql.version, `R2 vs SQL version mismatch on ${tc.qs}`);
    const cR2 = sortCharts(jR2.charts, tc.compact);
    const cSql = sortCharts(jSql.charts, tc.compact);
    assert.equal(cR2.length, tc.expectSongs, `chart count mismatch on ${tc.qs}`);
    assert.deepEqual(cR2, cSql, `R2 vs SQL chart tuple mismatch on ${tc.qs}`);
  }
  console.log('PASS Part 1: R2 pre-aggregated community buckets match SQLite 100% across all 7 boundary/band/fallback cases!');
}

await testCommunityBucketsExactness();
const storyIndex = await (await workerApp.fetch(new Request('https://deepchuni.xyz/asset/chunithm-story-index'), {})).json();
assert.equal(storyIndex.stories.find(s => s.id === 'metaverse/Cross-the-Verse/larva')?.epCount, 8, 'Larva has 8 chapters');
