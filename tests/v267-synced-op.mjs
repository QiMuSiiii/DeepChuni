// v267: synced (NET / LXNS, as-is) board and OP next to the site-computed values.
// The OP leaderboard ranks by the computed total OP but shows the synced board / OP / OP%.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { localDB } from '../scripts/local-db.mjs';

const src = fs.readFileSync('worker/index.js', 'utf8')
  .replace(/\bexport\s+default\b/, 'const __d =')
  .replace(/\bexport\s+async\s+function\b/g, 'async function')
  .replace(/\bexport\s+function\b/g, 'function')
  .replace(/\bexport\s+const\b/g, 'const');
const sb = vm.createContext({
  console, URL, URLSearchParams, Request, Response, Headers, TextEncoder, TextDecoder,
  Blob, FormData, AbortController, AbortSignal, crypto, fetch, setTimeout, clearTimeout,
  atob, btoa, structuredClone, CompressionStream, DecompressionStream
});
vm.runInContext(src + '\nglobalThis.__t={parseDirectSyncPayload224,netHomeSample268,syncedPlayerStats,normalizeSyncedOpPct,parseChunithmHomeHtml224,leaderboardDisplay267,leaderboardOpFields267,sourceSummaryMetaJSON,recomputeSourceSummaries265};', sb);
const t = sb.__t;

// 1. LXNS raw player fields; over_power_progress is a percentage (checked on a real account).
{
  const s = t.syncedPlayerStats('lxns', { rating_possession: 'gold', over_power: 115000.5, over_power_progress: 97.53, upload_time: '2026-12-10 08:00:00' });
  assert.equal(s.board, 'gold');
  assert.equal(s.op, 115000.5);
  assert.equal(s.opPct, 97.53);
  assert.equal(t.normalizeSyncedOpPct(0.4), 0.4, 'a tiny OP% is not mistaken for a fraction');
  assert.equal(t.syncedPlayerStats('lxns', { rating_possession: 'platina', over_power: 1, over_power_progress: 99.12 }).opPct, 99.12, 'percentage progress kept');
  assert.equal(t.syncedPlayerStats('lxns', { rating_possession: 'normal' }).board, 'none', 'LXNS normal = no board');
  assert.equal(t.normalizeSyncedOpPct(150), null, 'out-of-range progress dropped');
  assert.equal(t.syncedPlayerStats('fish', { rating_possession: 'gold', over_power: 1 }), null, 'diving-fish has no synced state');
  assert.equal(t.syncedPlayerStats('direct', { rating_possession: 'rainbow' }), null, 'direct needs parsed NET values, not the site-raised board');
  const d = t.syncedPlayerStats('direct', { rating_possession: 'rainbow', net: { board: 'silver', op: 16000.12, opPct: 95.3, lastPlay: '2026/12/10 15:30' } });
  assert.equal(d.board, null, 'v270: stored NET board ignored until CN parsing is verified');
  assert.equal(d.op, 16000.12);
  assert.equal(d.opPct, 95.3);
}

// 2. NET home page: OP text "16000.12 (95.30%)" and last play date.
{
  const html = '<div class="player_data_right"><div class="player_rating_num_block"></div></div>'
    + '<div class="player_overpower_text">16,000.12 (95.30%)</div>'
    + '<div class="player_lastplaydate_text">2026/12/10 15:30</div>';
  const out = t.parseChunithmHomeHtml224(html);
  assert.equal(out.over_power, 16000.12);
  assert.equal(out.over_power_pct, 95.3);
  assert.equal(out.last_play_date, '2026/12/10 15:30');
}

// 2b. CN NET home page: values only in labelled text, no JP class names.
{
  const html = '<div class="player_data"><div class="box_a"><span>显示评分</span><span>17.31</span></div>'
    + '<div class="box_b"><span>显示超越之力</span><span>117266.96 (98.84%)</span></div>'
    + '<div class="box_c"><span>最终游玩时间</span><span>2026/12/10 18:24</span></div></div>';
  const out = t.parseChunithmHomeHtml224(html);
  assert.equal(out.over_power, 117266.96);
  assert.equal(out.over_power_pct, 98.84);
  assert.equal(out.last_play_date, '2026/12/10 18:24');
  assert.equal(out.rating_possession, undefined, 'no CN board class recognised yet');
  const sample = t.netHomeSample268('<script>var token="x"</script><div class="head">menu</div>' + html);
  assert.ok(sample.includes('显示超越之力') && !sample.includes('token'), 'diagnostic sample keeps the player block, drops scripts');
  assert.ok(sample.length <= 12000);
}

// 2c. v269: the cloud proxy forwards the home page as html.home next to its own parsed player.
{
  const home = '<div class="player_name_in">ABC</div><div><span>显示超越之力</span><span>117266.96 (98.84%)</span></div>'
    + '<div><span>最终游玩时间</span><span>2026/12/10 18:24</span></div>';
  const parsed = t.parseDirectSyncPayload224({
    mode: 'direct-cloud226', region: 'cn',
    player: { name: 'ABC', rating: 17.31, friend_code: '100360513525664' },
    scores: [], characters: [], trophies: [], collections: {}, html: { home }
  });
  assert.equal(parsed.player.name, 'ABC', 'proxy-parsed player wins');
  assert.equal(parsed.player.net.op, 117266.96);
  assert.equal(parsed.player.net.opPct, 98.84);
  assert.equal(parsed.player.net.board, null, 'NET board not trusted until verified');
  assert.equal(parsed.player.net.lastPlay, '2026/12/10 18:24');
  assert.ok(parsed.netHomeSample.includes('显示超越之力'), 'board not recognised: sample kept');
}

// 2d. v270: the board pattern misread a CN account; NET board is not trusted and the match is recorded.
{
  const home = '<div class="player_data_right"><img src="/images/rating/rating_platina_1.png"></div>'
    + '<div><span>显示超越之力</span><span>117779.40 (99.27%)</span></div>';
  const parsed = t.parseDirectSyncPayload224({ mode: 'direct-cloud226', region: 'cn', player: { name: 'A' }, scores: [], characters: [], trophies: [], collections: {}, html: { home } });
  assert.equal(parsed.player.net.board, null);
  assert.equal(parsed.player.rating_possession, undefined, 'unverified parsed board not used');
  assert.ok(parsed.netBoardMatch.includes('rating_platina'), 'board match recorded');
  assert.ok(parsed.netHomeSample.includes('player_data_right'), 'sample kept even when a board matched');
}

// 3. Leaderboard display: synced board / OP / OP%; a lower equipped board is respected;
//    computed values when there is no synced state. Ranking stays on the computed cnOp.
{
  const computed = { board: 'none', cnOp: 110000, cnOpPct: 93.1 };
  const meta = { synced: { board: 'gold', op: 115000.5, opPct: 97.53 } };
  const shown = t.leaderboardDisplay267('lxns', meta, {}, computed);
  assert.equal(shown.board, 'gold');
  assert.equal(shown.shownOp, 115000.5);
  assert.equal(shown.shownOpPct, 97.53);
  assert.equal(shown.opSource, 'synced');
  assert.equal(t.leaderboardDisplay267('lxns', meta, { board: 'silver' }, computed).board, 'silver', 'lower equipped board respected');
  assert.equal(t.leaderboardDisplay267('lxns', meta, { board: 'rainbow' }, computed).board, 'gold', 'preference never raises the board');
  const legacy = t.leaderboardDisplay267('lxns', { player: { rating_possession: 'platina' } }, {}, computed);
  assert.equal(legacy.board, 'platina', 'pre-v267 LXNS summary still shows the upstream board');
  assert.equal(legacy.opSource, 'computed');
  const fish = t.leaderboardDisplay267('fish', { player: { rating_possession: 'gold' } }, {}, computed);
  assert.equal(fish.board, 'none');
  assert.equal(fish.shownOp, 110000);
  const f = t.leaderboardOpFields267({ cnOp: 110000.129, cnOpPct: 93.123, shownOp: 115000.567, shownOpPct: 97.539, opSource: 'synced' });
  assert.deepEqual({ ...f }, { op: 115000.56, opPct: 97.53, opSource: 'synced', computedOp: 110000.12 });
  const old = t.leaderboardOpFields267({ cnOp: 1.234, cnOpPct: 5.678 });
  assert.equal(old.op, 1.23, 'cached pre-v267 roster falls back to computed');
}

// 4. summary_meta carries the synced state; the batch recompute backfills it from stored payloads.
{
  const meta = JSON.parse(t.sourceSummaryMetaJSON('lxns', 'oauth', '123456789', { player: { name: 'A', rating_possession: 'gold', over_power: 100, over_power_progress: 50 }, meta: {} }));
  assert.equal(meta.synced.board, 'gold');
  assert.equal(meta.synced.opPct, 50);
  const DB = localDB(':memory:');
  const env = { DB, DATA_KEY: '0'.repeat(64), PASSWORD_PEPPER: 'test-pepper-267' };
  await DB.prepare("INSERT INTO users (id,username,display_name,password_hash,password_salt,created_at) VALUES ('u1','u1','u1','x','x',0)").run();
  const payload = { player: { name: 'B', rating_possession: 'platina', over_power: 200, over_power_progress: 99 }, scores: [], meta: {} };
  await DB.prepare("INSERT INTO sources (id,user_id,provider,mode,friend_code,credentials,payload,preferences,summary_meta,synced_at) VALUES ('s1','u1','lxns','oauth','987654321','{}',?,'{}','{\"cnOp\":1}',0)").bind(JSON.stringify(payload)).run();
  {
  const res = await t.recomputeSourceSummaries265(env, { offset: 0, limit: 5 });
    assert.equal(res.rows[0].syncedBoard, 'platina');
    const after = JSON.parse((await DB.prepare("SELECT summary_meta FROM sources WHERE id='s1'").first()).summary_meta);
    assert.equal(after.synced.op, 200);
    assert.equal(after.synced.opPct, 99);
  }
}

{
  const d = t.syncedPlayerStats('direct', { net: { board: null, op: 117266.96, opPct: 98.84 } });
  assert.equal(d.board, null, 'an undetected NET board stays unknown');
  assert.equal(t.leaderboardDisplay267('direct', { synced: d }, {}, { board: 'gold', cnOp: 1, cnOpPct: 1 }).board, 'gold', 'unknown synced board falls back to computed');
}

console.log('v267 synced board / OP PASSED');
