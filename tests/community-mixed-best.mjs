import assert from 'node:assert/strict';
import { createHash, createPrivateKey, sign } from 'node:crypto';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import worker, {
  refreshCommunityBucketsScheduled227,
  backfillSamplesRatingB30,
  updateSample
} from '../worker/index.js';
import { localDB } from '../scripts/local-db.mjs';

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

const db = localDB();
const r2 = makeMemoryR2();
const secret = 'synthetic-qq-secret-b30-test';
const env = {
  DB: db,
  SOCIAL_IMAGES: r2,
  DATA_KEY: 'b3'.repeat(32),
  SESSION_SECRET: 's3'.repeat(32),
  LXNS_CATALOG_VERSION: '24000',
  QQ_BOT_APP_ID: '22334455',
  QQ_BOT_SECRET: secret,
  QQ_BOT_TEST_RENDER: '1',
  PUBLIC_ORIGIN: 'https://b30.test'
};

async function apiGet(path, customEnv = env) {
  const res = await worker.fetch(new Request(env.PUBLIC_ORIGIN + path), customEnv, { waitUntil() {} });
  return { status: res.status, headers: res.headers, data: await res.json() };
}

// Fetch live CN XVX (24500) and JP MATE (25000) catalogs from the Worker
const cnCat = (await apiGet('/api/catalog/query?region=cn&constantVersion=24500')).data;
const jpCat = (await apiGet('/api/catalog/query?region=jp&constantVersion=25000')).data;
const cnSongIds = new Set(cnCat.songs.map(s => s.id));

// Pick 30 high-constant CN charts (15.1–15.4) and 20 lower-constant CN charts (14.0–14.3)
// so Mixed B30 (~17.3+) and Mixed B50 (~16.8–16.9) diverge sharply!
const allCnCharts = cnCat.songs
  .filter(s => !s.disabled && !s.deleted)
  .flatMap(s => (s.difficulties || [])
    .filter(d => d.difficulty === 3 && !d.deleted && Number.isFinite(d.level_value))
    .map(d => ({ id: s.id, d: d.difficulty, c: d.level_value })));
const highCn30 = allCnCharts.filter(x => x.c >= 15.2 && x.c <= 15.4).slice(0, 30);
const lowCn20 = allCnCharts.filter(x => x.c >= 14.0 && x.c <= 14.2).slice(0, 20);
assert.equal(highCn30.length, 30, 'Need 30 high-constant CN charts');
assert.equal(lowCn20.length, 20, 'Need 20 low-constant CN charts');

// Pick 15 high-constant JP-exclusive MATE charts (not in CN catalog) to prove JP/ShiroNet players
// still get the EXACT same CN XVX Mixed B30 as a CN player with identical CN scores!
const jpExclHigh = jpCat.songs
  .filter(s => !cnSongIds.has(s.id) && !s.disabled && !s.deleted)
  .flatMap(s => (s.difficulties || [])
    .filter(d => (d.difficulty === 3 || d.difficulty === 4) && !d.deleted && Number.isFinite(d.level_value) && d.level_value >= 15.0)
    .map(d => ({ id: s.id, d: d.difficulty, c: d.level_value })))
  .slice(0, 15);
assert.ok(jpExclHigh.length >= 10, 'Need >= 10 high-constant JP-exclusive MATE charts');

// Pick a known 15.0 CN chart (for QQ bot same-tier rate test)
const cn150Chart = cnCat.songs
  .filter(s => !s.disabled && !s.deleted)
  .flatMap(s => (s.difficulties || [])
    .filter(d => d.difficulty === 3 && !d.deleted && Math.abs(d.level_value - 15.0) < 1e-6)
    .map(d => ({ id: s.id, d: d.difficulty, title: s.title })))[0];
assert.ok(cn150Chart, 'Need a 15.0 CN MASTER chart');

const baseScores50 = [
  ...highCn30.map(x => ({ id: x.id, level_index: x.d, score: 1009000, full_combo: 'alljustice' })), // ~17.35–17.55
  ...lowCn20.map(x => ({ id: x.id, level_index: x.d, score: 1007500, full_combo: 'fullcombo' })),   // ~16.00–16.20
  { id: cn150Chart.id, level_index: cn150Chart.d, score: 1008000, full_combo: 'alljustice' }
];
const jpExtraScores = jpExclHigh.map(x => ({ id: x.id, level_index: x.d, score: 1009500, full_combo: 'alljustice' }));

// Helper to seed a user + source directly and run updateSample
async function seedPlayer(idx, provider, scores, extraMeta = {}) {
  const now = Date.now() + idx;
  const uid = `u-b30-${idx}`;
  const sid = `src-b30-${idx}`;
  const fc = provider === 'shironet' ? `9900000000000000000${idx}`.slice(-20) : `77000000000000${idx}`;
  const payload = JSON.stringify({
    player: { name: `PlayerB30_${idx}`, friend_code: fc, rating: 16.5 },
    scores,
    meta: { version: 24000, ...extraMeta },
    ...(extraMeta.jsonCatalog ? { jsonCatalog: extraMeta.jsonCatalog } : {})
  });
  await db.prepare("INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at,active_source_id) VALUES(?,?,?,'','',?,?)")
    .bind(uid, uid, uid, now, sid).run();
  await db.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,source_tag,sample_eligible,sample_opted_out,synced_at) VALUES(?,?,?,?,?,'',?,'cn_arcade',1,0,?)")
    .bind(sid, uid, provider, provider, fc, payload, now).run();
  const srcRow = await db.prepare('SELECT * FROM sources WHERE id=?').bind(sid).first();
  const res = await updateSample(srcRow, { id: uid }, env, { explicit: false });
  assert.equal(res.ok, true, `updateSample failed for ${uid}: ${JSON.stringify(res)}`);
  const smp = await db.prepare('SELECT sample_key, rating, rating_b30, rating_band FROM samples WHERE source_id=?').bind(sid).first();
  return { uid, sid, res, smp };
}

// 1. Unified CN XVX Mixed B30 across CN LXNS, JP JSON, and ShiroNet
const pCn1 = await seedPlayer(1, 'lxns', baseScores50);
const pJpJson = await seedPlayer(2, 'json', [...baseScores50, ...jpExtraScores], { jsonCatalog: 'jp' });
const pShiro = await seedPlayer(3, 'shironet', [...baseScores50, ...jpExtraScores]);

assert.ok(pCn1.smp.rating_b30 > pCn1.smp.rating + 0.35, `Expected CN Mixed B30 (${pCn1.smp.rating_b30}) >> Mixed B50 (${pCn1.smp.rating})`);
assert.equal(pJpJson.smp.rating_b30, pCn1.smp.rating_b30, 'JP JSON player with identical CN top 30 must get exact same CN Mixed B30 as CN LXNS player');
assert.equal(pShiro.smp.rating_b30, pCn1.smp.rating_b30, 'ShiroNet player with identical CN top 30 must get exact same CN Mixed B30 as CN LXNS player');
assert.ok(pShiro.smp.rating > pCn1.smp.rating + 0.15, `ShiroNet samples.rating (MATE B50=${pShiro.smp.rating}) must remain untouched on MATE B50 (> CN B50=${pCn1.smp.rating}) for fitted constants & Plan A`);

// Seed 3 low-tier decoy players whose rating_b30 sits right at pCn1's old B50 (~16.85) to confirm B30 vs B50 separation!
const b50Target = pCn1.smp.rating;
const decoyLowScores = [
  ...lowCn20.slice(0, 15).map(x => ({ id: x.id, level_index: x.d, score: 1009000, full_combo: 'alljustice' })),
  { id: cn150Chart.id, level_index: cn150Chart.d, score: 975000, full_combo: null }
];
for (let k = 4; k <= 6; k++) {
  const pDecoy = await seedPlayer(k, 'lxns', decoyLowScores);
  // Pin decoy's rating_b30 right around pCn1's Mixed B50 so any accidental B50 lookup would hit decoys instead!
  await db.prepare('UPDATE samples SET rating=?, rating_b30=?, rating_band=? WHERE sample_key=?')
    .bind(b50Target, b50Target, Math.floor(b50Target * 2) / 2, pDecoy.smp.sample_key).run();
}

// 2. Verify backfillSamplesRatingB30 restores NULL rating_b30 without touching rating or sample_charts
const origB30 = pShiro.smp.rating_b30;
const origB50 = pShiro.smp.rating;
await db.prepare('UPDATE samples SET rating_b30 = NULL WHERE sample_key=?').bind(pShiro.smp.sample_key).run();
const bfRes = await backfillSamplesRatingB30(env, { batchSize: 10, maxBatches: 5 });
assert.equal(bfRes.updated, 1, 'Backfill must update exactly the 1 NULL rating_b30 row');
const afterBf = await db.prepare('SELECT rating, rating_b30 FROM samples WHERE sample_key=?').bind(pShiro.smp.sample_key).first();
assert.equal(afterBf.rating_b30, origB30, 'Backfilled rating_b30 must match exact CN Mixed B30');
assert.equal(afterBf.rating, origB50, 'Backfill must not modify samples.rating (Mixed B50)');

// Old samples have B50 flags only. Rebuild the independent CN B30 from their source scores.
await db.prepare('UPDATE samples SET best30_keys=NULL WHERE sample_key=?').bind(pShiro.smp.sample_key).run();
// A non-bucket range might be the first read. Its aggregate must bypass all
// caches until the independent keys are available, even with no new submission.
const backfillTasks = [];
const exactQuery='/api/community?version=24000&ratingMin=16.99&ratingMax=17.79&format=compact';
const partial=await worker.fetch(new Request(env.PUBLIC_ORIGIN+exactQuery),env,{waitUntil(p){backfillTasks.push(p);}});
assert.equal(partial.headers.get('X-Community-Source'),'b30-pending');
assert.equal(partial.headers.get('Cache-Control'),'no-store');
assert.ok((await partial.json()).charts.some(tuple=>tuple[17]===null));
await Promise.all(backfillTasks);
const ready=await apiGet(exactQuery);
assert.ok(ready.data.charts.length>0&&ready.data.charts.every(tuple=>tuple[17]!=null));
assert.equal(ready.data.charts.reduce((n,r)=>n+r[17],0),90);
await db.prepare('UPDATE samples SET best30_keys=NULL WHERE sample_key=?').bind(pShiro.smp.sample_key).run();
// 3. Verify legacy R2 snapshot without scale:'cn_b30' is ignored, then rebuild R2 buckets & check exact parity vs D1 SQL
const staleLegacySnap = { v: 227, version: 24000, builtAt: Date.now(), updatedAt: Date.now(), totalSamples: 999, nullRatings: 0, meta: { '340': [999, Date.now()] }, buckets: {} };
await r2.put('statistics/community/buckets-v227-24000.json.gz', JSON.stringify(staleLegacySnap));
const staleCheck = await apiGet(`/api/community?version=24000&ratingMin=17.0&ratingMax=17.7&format=compact`);
assert.notEqual(staleCheck.headers.get('X-Community-Source'), 'r2-buckets', 'Legacy R2 snapshot without scale:cn_b30 must be rejected');
assert.equal(staleCheck.data.sampleCount, 3, 'Fallback SQL must return only the 3 CN-B30 >= 17.0 players');

const built = await refreshCommunityBucketsScheduled227(env, 24000);
assert.equal(built.ok, true);
assert.equal(built.totalSamples, 6);

const b30Lo = (Math.floor(origB30 * 10) / 10).toFixed(1);
const b30Hi = (Math.ceil(origB30 * 10) / 10).toFixed(1);
const b50Lo = (Math.floor(b50Target * 10) / 10).toFixed(1);
const b50Hi = (Math.ceil(b50Target * 10) / 10).toFixed(1);
const parityCases = [
  { qs: `version=24000&ratingMin=${b30Lo}&ratingMax=${b30Hi}&format=compact`, expectR2: true, expectCount: 3 },
  { qs: `version=24000&ratingMin=${b50Lo}&ratingMax=${b50Hi}&format=compact`, expectR2: true, expectCount: 3 },
  { qs: `version=24000&band=${Math.floor(origB30 * 2) / 2}&format=compact`, expectR2: true, expectCount: 3 },
  { qs: `version=24000&ratingMin=${(origB30 - 0.05).toFixed(2)}&ratingMax=${(origB30 + 0.05).toFixed(2)}&format=compact`, expectR2: false, expectCount: 3 },
  { qs: `version=24000&format=compact`, expectR2: true, expectCount: 6 }
];
for (const tc of parityCases) {
  const resR2 = await apiGet('/api/community?' + tc.qs, env);
  const resSql = await apiGet('/api/community?' + tc.qs, { ...env, SOCIAL_IMAGES: undefined });
  assert.equal(resR2.status, 200);
  assert.equal(resSql.status, 200);
  if (tc.expectR2) {
    assert.ok((resR2.headers.get('X-Community-Source') || '').startsWith('r2-buckets'), `Expected R2 fast path for ${tc.qs}`);
  } else {
    assert.ok((resR2.headers.get('X-Community-Source') || '').startsWith('d1-'), `Expected D1 fallback for ${tc.qs}`);
  }
  assert.equal(resR2.data.sampleCount, tc.expectCount, `Sample count mismatch for ${tc.qs}`);
  assert.equal(resSql.data.sampleCount, tc.expectCount, `SQL sample count mismatch for ${tc.qs}`);
  const sortC = arr => [...arr].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  assert.deepEqual(sortC(resR2.data.charts), sortC(resSql.data.charts), `R2 vs SQL chart mismatch for ${tc.qs}`);
}

const adopted = (await apiGet('/api/community?version=24000&ratingMin=17.0&ratingMax=17.8', env)).data;
const findChart = x => adopted.charts.find(c => c.id === x.id && c.difficulty === x.d);
assert.equal(findChart(highCn30[0]).b30_count, 3, 'JP and CN profiles use the same CN B30 keys after backfill');
assert.equal(findChart(cn150Chart).b30_count, 0, 'the 31st chart must not enter B30');
assert.ok(findChart(cn150Chart).best_count > 0, 'original B50 API still available');
assert.equal(adopted.charts.reduce((n,r)=>n+r.b30_count,0), 90);
// 4. Verify QQ Bot 同分段 Plan A (local uses CN Mixed B30 ±0.05; external CS keeps Mixed B50 + 0.10!)
const nowQq = Date.now();
const sha256 = s => createHash('sha256').update(s).digest('hex');
await db.prepare('INSERT INTO qq_bot_links132(qq_id,user_id,linked_at) VALUES(?,?,?)')
  .bind(sha256('group:group-b30:member-b30-cn'), pCn1.uid, nowQq).run();
await db.prepare('INSERT INTO qq_bot_links132(qq_id,user_id,linked_at) VALUES(?,?,?)')
  .bind(sha256('group:group-b30:member-b30-shiro'), pShiro.uid, nowQq).run();

const seedBuf = Buffer.from(secret.repeat(32)).subarray(0, 32);
const privateKey = createPrivateKey({
  key: Buffer.concat([Buffer.from('302e020100300506032b657004220420', 'hex'), seedBuf]),
  format: 'der',
  type: 'pkcs8'
});
const replies = [];
const tasks = [];
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, options = {}) => {
  if (String(url).includes('/app/getAppAccessToken')) return Response.json({ access_token: 'tok-b30', expires_in: 7200 });
  if (String(url).includes('/v2/groups/')) {
    replies.push(JSON.parse(options.body));
    return Response.json({ id: 'mock-b30' });
  }
  return realFetch(url, options);
};

let seq = 0;
async function qqCmd(content, member) {
  const payload = {
    op: 0,
    t: 'GROUP_AT_MESSAGE_CREATE',
    d: { id: 'b30-' + (++seq), group_openid: 'group-b30', author: { member_openid: member }, content }
  };
  const body = JSON.stringify(payload);
  const ts = String(Math.floor(Date.now() / 1000));
  const sig = sign(null, Buffer.from(ts + body), privateKey).toString('hex');
  const res = await worker.fetch(new Request(env.PUBLIC_ORIGIN + '/api/qq-bot/webhook', {
    method: 'POST',
    body,
    headers: { 'X-Bot-Appid': env.QQ_BOT_APP_ID, 'X-Signature-Ed25519': sig, 'X-Signature-Timestamp': ts }
  }), env, { waitUntil: p => tasks.push(p) });
  assert.equal(res.status, 200);
  await Promise.all(tasks.splice(0));
  return replies.at(-1)?.content || '';
}

try {
  const cnB30Str = origB30.toFixed(2);
  const cnB50Str = pCn1.smp.rating.toFixed(2);
  const expectedCnCsBand = (Math.floor((pCn1.smp.rating + 0.10) * 10 + 1e-7) / 10).toFixed(1);
  const expectedShiroCsBand = (Math.floor((pShiro.smp.rating + 0.10) * 10 + 1e-7) / 10).toFixed(1);

  const adoptionReply = await qqCmd('B30采用率 15.0 同分段', 'member-b30-cn');
  assert.match(adoptionReply,/B30采用率.*仅站内/);
  assert.ok(adoptionReply.includes('0.0%（0/3人）'), adoptionReply);
  const allAdoption = await qqCmd('b30采用率15.2 mas+ult', 'member-b30-cn');
  assert.ok(allAdoption.includes('50.0%（3/6人）'), allAdoption);
  assert.match(await qqCmd('b30采用率 15.2 仅站外', 'member-b30-cn'),/只统计本站/);
  // 4a. CN LXNS player: local 同分段 uses CN Mixed B30 ±0.05 and matches the 3 high-B30 peers (100% SSS on cn150Chart, 3/3人!)
  const localReply = await qqCmd('sss 15.0 同分段', 'member-b30-cn');
  assert.ok(localReply.includes(`混合B30 ${cnB30Str}`), `Expected local header to use 混合B30 ${cnB30Str}, got:\n${localReply}`);
  assert.ok(localReply.includes('仅站内'), `Expected default 同分段 to be 仅站内, got:\n${localReply}`);
  assert.ok(localReply.includes(`${cn150Chart.title} [MAS] 100.0%（3/3人）`), `Expected 3/3 SSS peers at CN Mixed B30 (not decoy B50 peers), got:\n${localReply}`);

  // 4b. ShiroNet player: local 同分段 STILL uses unified CN Mixed B30 (exact same band as CN LXNS!)
  const shiroLocalReply = await qqCmd('sss 15.0 同分段', 'member-b30-shiro');
  assert.ok(shiroLocalReply.includes(`混合B30 ${cnB30Str}`), `ShiroNet local 同分段 must use unified CN Mixed B30 ${cnB30Str}, got:\n${shiroLocalReply}`);
  assert.ok(shiroLocalReply.includes(`${cn150Chart.title} [MAS] 100.0%（3/3人）`), `ShiroNet must match same 3/3 CN Mixed B30 cohort, got:\n${shiroLocalReply}`);

  // 4c. Plan A: external 日服 ChuniSupport keeps calibrated Mixed B50 + 0.10!
  const extCnReply = await qqCmd('sss 15.0 同分段 日服', 'member-b30-cn');
  assert.ok(extCnReply.includes(`拟合B50 ${cnB50Str}→日服CS${expectedCnCsBand}`), `Plan A external CS must use Mixed B50 + 0.10 (${cnB50Str} -> ${expectedCnCsBand}), got:\n${extCnReply}`);

  // 4d. Plan A merged: local uses CN Mixed B30 + external uses Mixed B50 + 0.10
  const mergedShiroReply = await qqCmd('sss 15.0 同分段 合并', 'member-b30-shiro');
  assert.ok(mergedShiroReply.includes(`混合B30 ${cnB30Str}`), `Merged header must display CN Mixed B30 ${cnB30Str}, got:\n${mergedShiroReply}`);
  assert.ok(mergedShiroReply.includes(`站内+日服CS${expectedShiroCsBand}`), `Merged external CS must keep Plan A Mixed B50 + 0.10 (${expectedShiroCsBand}), got:\n${mergedShiroReply}`);
} finally {
  globalThis.fetch = realFetch;
  db.close();
}

// 5. Verify frontend Gap Radar (effectiveRadarRating106 / loadGapRadarLocal106 / Plan A external B50+0.10)
const workerSrc = readFileSync(new URL('../worker/index.js', import.meta.url), 'utf8');
const appMatch = workerSrc.match(/\nconst APP=(.*);\nconst CSS=/);
assert.ok(appMatch, 'Must find composed frontend APP in worker/index.js');
const appCode = JSON.parse(appMatch[1]);
const fnStart = appCode.indexOf('function effectiveRadarRating106(');
const fnEnd = appCode.indexOf('function radarLevelOptions106(', fnStart);
assert.ok(fnStart > 0 && fnEnd > fnStart, 'Must locate radar rating helpers in composed APP');
const radarQueries = [];
const sandbox = {
  catalog: { meta: { version: 24000 } },
  baseCatalog: { meta: { version: 24500 }, __tag: 'cn' },
  current: { key: 'shiro-test', sourceId: 's1', jsonCatalog: 'jp', player: { rating: 16.5 } },
  libraryRegion: 'jp',
  localSample105: null,
  queryCatalogCache: new Map([
    ['cn:24500', { meta: { version: 24500 }, __tag: 'cn' }],
    ['jp:25000', { meta: { version: 25000 }, __tag: 'jp' }]
  ]),
  floorUnits105: v => Math.floor(Math.max(0, Number(v) || 0) * 100 + 1e-7),
  analysisRows: cat => {
    if (cat?.__tag === 'cn') {
      return [
        ...Array.from({ length: 30 }, (_, i) => ({ id: i + 1, level_index: 3, played: true, score: 1009000, rating: 17.40 })),
        ...Array.from({ length: 20 }, (_, i) => ({ id: i + 31, level_index: 3, played: true, score: 1007500, rating: 16.40 }))
      ];
    }
    return [
      ...Array.from({ length: 50 }, (_, i) => ({ id: i + 100, level_index: 3, played: true, score: 1009000, rating: 17.00 }))
    ];
  },
  api: async url => {
    radarQueries.push(url);
    return { sampleCount: 5, minimum: 3, charts: [], columns: [] };
  }
};
vm.runInNewContext(appCode.slice(fnStart, fnEnd), sandbox);
assert.equal(sandbox.effectiveRadarRating106(sandbox.queryCatalogCache.get('cn:24500'), 30), 17.40);
assert.equal(sandbox.effectiveRadarRating106(sandbox.queryCatalogCache.get('jp:25000'), 50), 17.00);
await sandbox.loadGapRadarLocal106();
assert.equal(radarQueries.length, 1);
const qs = new URL('https://x.test' + radarQueries[0]).searchParams;
assert.equal(qs.get('ratingMin'), '17.35', 'JP source local radar must query CN Mixed B30 - 0.05 (17.35), not JP B50 (16.95)');
assert.equal(qs.get('ratingMax'), '17.45', 'JP source local radar must query CN Mixed B30 + 0.05 (17.45), not JP B50 (17.05)');
assert.ok(appCode.includes('const fittedVal=effectiveRadarRating106(scopedCat,50);'), 'Plan A: external ChuniSupport alignment must keep Mixed B50');
assert.ok(!/localBandTip=hasLocal\?[^;]*(?:～|±\s*0\.05|拟合|校准)/.test(appCode), 'localBandTip must satisfy v106/v138 tooltip invariants');

// The sample's Rating range is inclusive and exact; the older half-point `band` still works; bad ranges are refused.
{
 const DB=localDB(),env={DB,DATA_KEY:'68'.repeat(32),LXNS_CATALOG_VERSION:'24000'};
 try{
  const res=await worker.fetch(new Request('https://range.test/api/auth/register',{method:'POST',headers:{Origin:'https://range.test'},body:JSON.stringify({username:'range68_fixture',password:'local fixture password 68'})}),env);assert.equal(res.status,201);const user=await res.json();
  const account=await DB.prepare('SELECT id FROM users WHERE username=?').bind('range68_fixture').first();
  for(const [i,value]of [16.49,16.5,17.49,17.5,17.51].entries()){
   await DB.prepare('INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at) VALUES(?,?,?,?,?,?,?,?)').bind('range-'+i,account.id,'lxns','personal','range-'+i,'fixture',JSON.stringify({player:{rating:value},scores:[]}),Date.now()).run();
   await DB.prepare('INSERT INTO samples(sample_key,user_id,source_id,version,rating_band,submitted_at) VALUES(?,?,?,?,?,?)').bind('range-'+i,account.id,'range-'+i,24000,Math.floor(value*2)/2,Date.now()).run();await DB.prepare('INSERT INTO sample_charts VALUES(?,?,?,?,?,?,?)').bind('range-'+i,3,3,1007500,'sss','',0).run();
  }
  const get=async q=>worker.fetch(new Request('https://range.test/api/community?version=24000&'+q),env);
  const range=await (await get('ratingMin=16.5&ratingMax=17.5')).json();assert.equal(range.sampleCount,3);assert.equal(range.charts[0].played,3);assert.equal((await (await get('ratingMin=17.5&ratingMax=17.5')).json()).sampleCount,1);assert.equal((await (await get('band=17.5')).json()).sampleCount,2,'legacy half-point band remains compatible');
  for(const q of ['ratingMin=18&ratingMax=17','ratingMin=x&ratingMax=17.5','ratingMin=16.5','ratingMin=&ratingMax=17.5','ratingMin=0&ratingMax=99'])assert.equal((await get(q)).status,400);
 }finally{DB.close();}
}

console.log('community-mixed-b30 tests passed!');
