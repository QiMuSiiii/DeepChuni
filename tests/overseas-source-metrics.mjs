// A 日服 / 国际服 Direct source is rated with its own region's catalog and board rules: when it is synced, when stored
// rows are recomputed, and when its board is verified. Its scores never count for a CN source of the same account.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import vm from 'node:vm';
import { localDB } from '../scripts/local-db.mjs';

const DB = localDB(':memory:'), env = { DB, DATA_KEY: '01'.repeat(32), PASSWORD_PEPPER: 'test' };
const source = fs.readFileSync('worker/index.js', 'utf8').replace(/\bexport\s+default\b/, 'const __d =').replace(/\bexport\s+(?=async|function|const)/g, '');
const ctx = vm.createContext({ console, URL, URLSearchParams, Request, Response, Headers, TextEncoder, TextDecoder, Blob, FormData, AbortController, AbortSignal, crypto, fetch, setTimeout, clearTimeout, atob, btoa, structuredClone, CompressionStream, DecompressionStream });
vm.runInContext(source + '\nglobalThis.t={queryCatalogFor,defaultConstantVersion,sourceSummaryMetaWithRating108,recomputeSourceSummaries265,computeUserEarnedBoard259,computeCnStandardMetrics107,source79Summary,source79Snapshot,source79Growth};', ctx);
const { t } = ctx;

// Every chart of one region at one score: enough for the region's own 虹極 board, whatever other regions still have.
const all = async (region, score) => (await t.queryCatalogFor(region, t.defaultConstantVersion(region), env)).songs
  .filter((s) => !s.disabled && !s.deleted).flatMap((s) => s.difficulties.filter((d) => d.difficulty <= 4 && !d.deleted).map((d) => ({ id: s.id, level_index: d.difficulty, score, full_combo: 'alljusticecritical' })));
const payload = (region, scores, board = 'normal') => ({ player: { name: region, rating: 17, friend_code: '1', rating_possession: board }, scores, partial: false, jsonCatalog: region, meta: { jsonCatalog: region } });

for (const region of ['jp', 'intl']) {
  const scores = await all(region, 1010000);
  const meta = JSON.parse(await t.sourceSummaryMetaWithRating108('direct', 'bookmarklet', '1', payload(region, scores), {}, env));
  assert.equal(meta.earnedBoard, 'kiwami', region);
  assert.deepEqual([meta.cnRating, meta.cnOp], [null, null], region + ' has no CN figures');
  assert.equal(meta.player.rating, meta.mateRating);
  assert.equal(meta.player.rating_possession, 'kiwami');

  // A board that NET shows is raised, never lowered.
  const kept = JSON.parse(await t.sourceSummaryMetaWithRating108('direct', 'bookmarklet', '1', payload(region, scores.slice(0, 60), 'gold'), {}, env));
  assert.equal(kept.player.rating_possession, 'gold');

  // Rows written before this rule are corrected when stored rows are recomputed, and stay as they are afterwards.
  await DB.prepare("INSERT INTO users(id,username,display_name,password_hash,password_salt,preferences_json,created_at) VALUES(?,?,?,'','','{}',1)").bind('u-' + region, 'u-' + region, region).run();
  const old = { ...meta, mateRating: null, cnRating: 12, cnOp: 1, cnOpMax: 2, cnOpPct: 50, earnedBoard: 'none', player: { ...meta.player, rating: 12 } };
  await DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,summary_meta,preferences,source_tag,sample_eligible,synced_at,bound_at) VALUES(?,?,'direct','bookmarklet',?,'',?,?,'{}','cn_arcade',1,1,1)").bind('s-' + region, 'u-' + region, region, JSON.stringify(payload(region, scores)), JSON.stringify(old)).run();
  const changed = async () => (await t.recomputeSourceSummaries265(env, { limit: 50 })).rows.find((r) => r.id === 's-' + region).changed;
  assert.equal(await changed(), true);
  const row = JSON.parse((await DB.prepare('SELECT summary_meta FROM sources WHERE id=?').bind('s-' + region).first()).summary_meta);
  assert.deepEqual([row.cnRating, row.player.rating, row.earnedBoard], [null, meta.mateRating, 'kiwami']);
  assert.equal(await changed(), false);

  // The growth history uses the region. A snapshot kept under another region's constants is no progress to compare with.
  const growth = await t.source79Summary(payload(region, scores), {}, env, 'direct');
  assert.deepEqual([growth.region, growth.rating], [region, meta.mateRating]);
  await DB.prepare('INSERT INTO source_snapshots(source_id,recorded_at,fingerprint,summary,changes,records) VALUES(?,1,?,?,?,?)').bind('s-' + region, 'old', JSON.stringify({ region: 'cn', op: 1 }), '[]', '[]').run();
  await t.source79Snapshot('s-' + region, payload(region, scores), env);
  const annual = JSON.parse((await DB.prepare("SELECT spec FROM qq_bot_contexts149 WHERE qq_id LIKE '%:u-' || ?").bind(region).first()).spec);
  // Annual snapshots truncate Rating to hundredths. A changed NEW 20 can expose rounding here.
  const hundredths = Math.floor(growth.rating * 100 + 1e-7);
  assert.deepEqual([annual.mile.syncLog.length, annual.mile.syncLog[0][5], annual.mile.rtCur[0]], [1, 0, hundredths]);
  assert.equal(annual.mile.syncLog[0][3], hundredths);
  const token = createHash('sha256').update(region).digest('hex');
  await DB.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)').bind(createHash('sha256').update(token).digest('hex'), 'u-' + region, Date.now() + 1e6).run();
  const report = await t.source79Growth(new Request('https://x.test/', { headers: { cookie: 'chuni_session=' + token } }), env, new URL('https://x.test/?kind=latest'), 's-' + region);
  assert.deepEqual([report.snapshot.region, report.previous], [region, null], 'the report compares with another region');

  // Verification uses the region too, and a CN source of the same account does not borrow these scores.
  const user = { id: 'u-' + region }, own = { id: 's-' + region, provider: 'direct', preferences: '{}' };
  assert.equal((await t.computeUserEarnedBoard259(env, user, own, payload(region, scores))).earned, 'kiwami');
  const few = (await all('cn', 1000000)).slice(0, 40), cn = await t.computeUserEarnedBoard259(env, user, { id: 'cn', provider: 'lxns', preferences: '{}' }, { player: {}, scores: few, partial: false });
  assert.equal(cn.cnRating, (await t.computeCnStandardMetrics107(few, {}, env)).cnRating, region + ' scores leaked into the CN board check');
}
console.log('PASS overseas-source-metrics: 日服 and 国际服 Direct sources use their own catalog and board rules');
process.exit(0);
