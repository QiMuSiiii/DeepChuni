import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const workerSrc = fs.readFileSync('worker/index.js', 'utf8');
// Conditional unlock rules can be switched off in src/domain.js (v266); unlock-only expectations follow the switch.
const UNLOCK_ON = /const CONDITIONAL_UNLOCK_ENABLED=true/.test(fs.readFileSync('src/domain.js', 'utf8'));
const withoutExport = workerSrc
  .replace(/export default\s*\{[\s\S]*?\};\s*$/, '')
  .replace(/^export\s+(?=(?:async\s+)?function\b|const\b|let\b)/gm, '');

const sandbox = {
  console,
  URL,
  URLSearchParams,
  Response,
  Request,
  Headers,
  Blob,
  TextEncoder,
  TextDecoder,
  DecompressionStream,
  CompressionStream,
  ReadableStream,
  crypto: globalThis.crypto,
  atob: globalThis.atob,
  btoa: globalThis.btoa,
  fetch: globalThis.fetch,
  AbortSignal,
  setTimeout,
  clearTimeout,
  Date,
  Math,
  JSON,
  Intl,
  Map,
  Set,
  WeakMap,
  Promise,
  Error,
  TypeError,
  RegExp,
  Number,
  String,
  Boolean,
  Array,
  Object,
  Uint8Array,
  parseInt,
  parseFloat,
  isNaN,
  isFinite,
  encodeURIComponent,
  decodeURIComponent
};
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(
  withoutExport +
  '\nglobalThis.__t180 = {' +
  'CATALOG, archivedCatalog, withNationalAvailability, withNationalAvailabilityAsync180, ' +
  'regionDeletedSongs164, catalogWithConstants, queryCatalogFor, ' +
  'AUTO_UNLOCK_MIN_SCORE180, RELEASE_SCHEDULE, activeReleases, ' +
  'releaseEpoch, releaseRemovedSongIds, releaseAddedCharts, ' +
  'buildPlayedOPContext180, reconcileOPLocksOnScores180, chartOPLocked, selectPlayerOPCharts, ' +
  'validateOPExclusions, QQ180_GAME_TTL_MS, qq169SaveGame, qq169LoadGame, qq169HandleGameCommand, qq180FormatPrevGameAnswer' +
  '};',
  sandbox
);

const t = sandbox.__t180;
const T_BEFORE = Date.parse('2026-12-08T23:59:59+08:00');
const T_AT = Date.parse('2026-12-09T00:00:00+08:00');

const DIRECT_IDS = [2870, 2852, 2853, 2862, 2895];
const LOCKED_IDS = [2866, 2867, 2868, 2869, 2871, 2872, 2873, 2874, 2875, 2894];
const ALL_NEW_IDS = [...DIRECT_IDS, ...LOCKED_IDS];
const NEW_ULT_IDS = [145, 59, 53, 76, 73, 288, 230, 399, 438, 1101];
const REMOVED_ID = 2823;

const jp245 = await t.archivedCatalog(24500);
const jp250 = await t.archivedCatalog(25000);
assert.ok(jp245?.songs?.length > 1600, '24500 archive loaded');

// 1. Before effectiveAt (2026-12-09 00:00+08:00) — epoch empty
assert.equal(t.releaseEpoch('cn',T_BEFORE), '', 'epoch empty before 2026-12-09 00:00');
const cnBefore = t.withNationalAvailability(t.CATALOG, jp245, T_BEFORE);
const lunaBefore = cnBefore.songs.find(s => s.id === 76);
assert.ok(!lunaBefore.difficulties.some(d => d.difficulty === 4), 'luna blu ULT hidden before effectiveAt');
assert.ok(cnBefore.meta.unavailableCharts.some(x => x.id === 76 && x.level_index === 4), 'luna blu ULT in unavailableCharts before effectiveAt');

// 2. At/after 2026-12-09 00:00+08:00 — Ver.CN1.40 content visible but hard-locked until 12.10 07:00
assert.equal(t.releaseEpoch('cn',T_AT), 'cn-2026-12-10@locked', 'epoch active and marked locked from 2026-12-09');
const cnAfter = await t.withNationalAvailabilityAsync180(t.CATALOG, jp245, T_AT);
assert.equal(cnAfter.songs.length, t.CATALOG.songs.length, 'CN catalog already embeds Ver.CN1.40 songs without duplication');
assert.ok(!cnAfter.songs.some(s => s.id === REMOVED_ID), 'テトリス removed from active CN');
const cnDelAfter = t.regionDeletedSongs164('cn', jp250, jp245, T_AT);
assert.ok(cnDelAfter.some(s => s.id === REMOVED_ID && s.deleted === true && s.deletedRegion === 'cn'), 'テトリス moved to CN deleted songs');

const allowedCnGenres = new Set(['其他游戏', 'niconico', '东方Project', '原创', '音击舞萌', '彩绿', '流行 & 动漫']);
for (const id of ALL_NEW_IDS) {
  const s = cnAfter.songs.find(x => x.id === id);
  assert.ok(s, `new song ${id} present at 12.10`);
  assert.ok(allowedCnGenres.has(s.genre), `song ${id} mapped to valid CN genre (${s.genre})`);
  assert.equal(s.release_date, '2026-12-10');
  assert.equal(Boolean(s.defaultLocked), true, `song ${id} hard-locked before 12.10 07:00`);
  for (const d of s.difficulties) {
    assert.equal(Boolean(d.defaultLocked), true, `song ${id} diff ${d.difficulty} hard-locked before 12.10 07:00`);
  }
}

for (const id of NEW_ULT_IDS) {
  const s = cnAfter.songs.find(x => x.id === id);
  assert.ok(s, `ULT song ${id} present at 12.10`);
  const ult = s.difficulties.find(d => d.difficulty === 4);
  assert.ok(ult, `ULT chart ${id}:4 present at 12.10`);
  assert.ok(Number.isFinite(ult.level_value), `ULT chart ${id}:4 has finite constant`);
  assert.equal(Boolean(ult.defaultLocked), true, `ULT chart ${id}:4 hard-locked before 12.10 07:00`);
}
assert.ok(!cnAfter.meta.unavailableCharts.some(x => x.id === 76 && x.level_index === 4), 'luna blu ULT unblocked from unavailableCharts at 12.10');

// 2b. At 2026-12-10 07:00+08:00 — normally-unlocked new songs & ULT charts release automatically
const T_UNLOCK = Date.parse('2026-12-10T07:00:00+08:00');
assert.equal(t.releaseEpoch('cn',T_UNLOCK), 'cn-2026-12-10', 'epoch drops @locked at 07:00');
assert.equal(t.releaseEpoch('cn',T_UNLOCK + 3600000), 'cn-2026-12-10', 'epoch stable after launch');
const cnUnlocked = t.withNationalAvailability(t.CATALOG, jp245, T_UNLOCK);
for (const id of DIRECT_IDS) {
  const s = cnUnlocked.songs.find(x => x.id === id);
  assert.equal(Boolean(s.defaultLocked), false, `direct song ${id} auto-unlocked at 07:00`);
  for (const d of s.difficulties) assert.equal(Boolean(d.defaultLocked), false, `direct song ${id} diff ${d.difficulty} unlocked`);
}
for (const id of LOCKED_IDS) {
  assert.equal(Boolean(cnUnlocked.songs.find(x => x.id === id).defaultLocked), UNLOCK_ON, `map-gated song ${id} stays locked until in-game unlock`);
}
for (const id of NEW_ULT_IDS) {
  const ult = cnUnlocked.songs.find(x => x.id === id).difficulties.find(d => d.difficulty === 4);
  // After 07:00 the release lock is gone; with unlock rules on every CN ULTIMA carries the in-game unlock lock instead.
  assert.equal(Boolean(ult.defaultLocked), UNLOCK_ON, `ULT chart ${id}:4 release lock lifted at 07:00`);
  assert.notEqual(ult.defaultLockReason || '', '国服 2026-12-10 07:00 更新上线', `ULT chart ${id}:4 no longer release-locked`);
}

// 3. Idempotency when LXNS upstream already added OUTRAGE (2869) & Change Our MIRAI! ULT (145:4)
const outrageRef = jp245.songs.find(s => s.id === 2869);
const miraiUltRef = jp245.songs.find(s => s.id === 145).difficulties.find(d => d.difficulty === 4);
const simulatedLxns = {
  ...t.CATALOG,
  songs: [
    ...t.CATALOG.songs.filter(s => s.id !== 2869).map(s => s.id === 145 ? { ...s, difficulties: [...s.difficulties.filter(d => d.difficulty !== 4), miraiUltRef] } : s),
    { ...outrageRef, genre: '原创' }
  ]
};
const mergedLxns = t.withNationalAvailability(simulatedLxns, jp245, T_AT);
assert.equal(mergedLxns.songs.filter(s => s.id === 2869).length, 1, 'no duplicate OUTRAGE when LXNS updates');
assert.equal(mergedLxns.songs.find(s => s.id === 2869).defaultLocked, true, 'OUTRAGE still tagged defaultLocked when from LXNS');
assert.equal(mergedLxns.songs.find(s => s.id === 145).difficulties.filter(d => d.difficulty === 4).length, 1, 'no duplicate 145:4 ULT');

// 4. catalogWithConstants preserves defaultLocked + excludes テトリス in cn, includes in cn_all
const cnFullAt = t.catalogWithConstants(cnAfter, jp245, 'cn', 24527, null, cnDelAfter, T_AT);
const cnAllAt = t.catalogWithConstants(cnAfter, jp245, 'cn_all', 24527, null, cnDelAfter, T_AT);
assert.ok(!cnFullAt.songs.some(s => s.id === REMOVED_ID), 'cn omits テトリス');
assert.ok(cnAllAt.songs.some(s => s.id === REMOVED_ID && s.deleted === true), 'cn_all includes deleted テトリス');
const outrageConst = cnFullAt.songs.find(s => s.id === 2869)?.difficulties.find(d => d.difficulty === 3);
assert.equal(outrageConst?.level_value, 15.4, 'OUTRAGE MAS 15.4 in 24527');
assert.equal(outrageConst?.defaultLocked, true, 'OUTRAGE MAS retains defaultLocked through catalogWithConstants');

// 5. Default-locked & > 950,000 auto-unlock rules
assert.equal(t.AUTO_UNLOCK_MIN_SCORE180, 950000);
const outrageCharts = cnFullAt.songs.find(s => s.id === 2869).difficulties.map(d => ({
  id: 2869, level_index: d.difficulty, constant: d.level_value,
  maxOp: (d.level_value + 3) * 5, defaultLocked: d.defaultLocked, defaultLockScope: d.defaultLockScope
}));
const directChart = { id: 2870, level_index: 3, constant: 13.7, maxOp: 83.5, defaultLocked: false };

// 5a. Unplayed -> locked for 2869, unlocked for 2870
assert.equal(t.chartOPLocked(outrageCharts[3], null, {}, t.buildPlayedOPContext180([])), true, 'unplayed defaultLocked song is locked');
assert.equal(t.chartOPLocked(directChart, null, {}, t.buildPlayedOPContext180([])), false, 'unplayed direct song is unlocked');

// 5b. Score <= 950,000 -> STILL locked!
const score950000 = [{ id: 2869, level_index: 3, score: 950000 }];
assert.equal(t.chartOPLocked(outrageCharts[3], score950000[0], {}, t.buildPlayedOPContext180(score950000)), true, 'score == 950000 stays locked');
const score949999 = [{ id: 2869, level_index: 2, score: 949999 }];
assert.equal(t.chartOPLocked(outrageCharts[3], null, {}, t.buildPlayedOPContext180(score949999)), true, 'score 949999 stays locked');

// 5c. Score > 950,000 on ANY regular diff (e.g. EXP 950,001) -> ALL diffs auto-unlocked!
const score950001 = [{ id: 2869, level_index: 2, score: 950001 }];
const ctx950001 = t.buildPlayedOPContext180(score950001);
for (const c of outrageCharts) {
  assert.equal(t.chartOPLocked(c, c.level_index === 2 ? score950001[0] : null, {}, ctx950001), false, `diff ${c.level_index} auto-unlocked when EXP=950001`);
}

// 5d. Manual unlock without score via opUnlockedSongs
assert.equal(t.chartOPLocked(outrageCharts[3], null, { opUnlockedSongs: [2869] }, t.buildPlayedOPContext180([])), false, 'manual opUnlockedSongs unlocks without score');

// 5e. Manual re-lock even with > 950,000 score (e.g. multiplayer play) via opExcludedSongs
assert.equal(t.chartOPLocked(outrageCharts[3], { id: 2869, level_index: 3, score: 1005000 }, { opExcludedSongs: [2869] }, t.buildPlayedOPContext180([{ id: 2869, level_index: 3, score: 1005000 }])), true, 'explicit opExcludedSongs overrides auto-unlock');

// 6. Sync reconciliation (`reconcileOPLocksOnScores180`)
const prevBase = [{ id: 3, level_index: 3, score: 1008000 }];
const recLow = t.reconcileOPLocksOnScores180(prevBase, [...prevBase, { id: 2866, level_index: 3, score: 950000 }], { opExcludedSongs: [2866], opExcludedCharts: [] }, T_AT);
assert.equal(recLow.changed, false, '950000 does not modify locks');
assert.deepEqual([...recLow.autoUnlockedSongs], [], '950000 does not report auto-unlock');

const recHigh = t.reconcileOPLocksOnScores180(prevBase, [...prevBase, { id: 2866, level_index: 2, score: 950001 }], { opExcludedSongs: [2866], opExcludedCharts: ['2866:3'] }, T_AT);
assert.equal(recHigh.changed, true, '950001 removes stale manual lock');
assert.deepEqual([...recHigh.autoUnlockedSongs], [2866], '950001 reports 2866 auto-unlocked');
assert.ok(!recHigh.preferences.opExcludedSongs.includes(2866), '2866 removed from opExcludedSongs');
assert.ok(!recHigh.preferences.opExcludedCharts.includes('2866:3'), '2866:3 removed from opExcludedCharts');

// Default-locked song NOT in opExcludedSongs still reports autoUnlockedSongs on incremental sync
const recDefault = t.reconcileOPLocksOnScores180(prevBase, [...prevBase, { id: 2869, level_index: 3, score: 1002000 }], { opExcludedSongs: [], opExcludedCharts: [] }, T_AT);
assert.equal(recDefault.changed, false, 'no DB pref write needed when not in opExcludedSongs');
assert.deepEqual([...recDefault.autoUnlockedSongs], [2869], 'reports default-locked 2869 as newly auto-unlocked');

// Re-sync when player ALREADY had >950000 score and manually locked 2869 (拼车)
const prevWith2869 = [...prevBase, { id: 2869, level_index: 3, score: 995000 }];
const recKeepManual = t.reconcileOPLocksOnScores180(prevWith2869, prevWith2869, { opExcludedSongs: [2869], opExcludedCharts: [] }, T_AT);
assert.equal(recKeepManual.changed, false, 'manual lock after play preserved on subsequent sync');
assert.deepEqual([...recKeepManual.preferences.opExcludedSongs], [2869]);

// 7. validateOPExclusions supports opUnlockedSongs & opUnlockedCharts
const validPref = await t.validateOPExclusions({ opExcludedSongs: [3], opExcludedCharts: ['3:3'], opUnlockedSongs: [2869], opUnlockedCharts: ['2869:3'] }, {});
assert.deepEqual([...validPref.opUnlockedSongs], [2869]);
assert.deepEqual([...validPref.opUnlockedCharts], ['2869:3']);

// 8. QQ Bot game session TTL (2h), overwrite answer reveal, expired reveal, and ULT chartle support
assert.equal(t.QQ180_GAME_TTL_MS, 7200000, 'QQ bot game TTL extended to 2 hours');
const fakeRows = new Map();
const fakeEnv = {
  DB: {
    prepare(sql) {
      return {
        bind(...args) {
          return {
            async first() { return fakeRows.get(args[0]) || null; },
            async run() {
              if (sql.startsWith('INSERT')) {
                fakeRows.set(args[0], { qq_id: args[0], spec: args[1], page: args[2], total_pages: args[3], expires_at: args[4] });
              } else if (sql.startsWith('DELETE')) {
                fakeRows.delete(args[0]);
              }
              return { meta: { changes: 1 } };
            }
          };
        }
      };
    }
  }
};
const ev = { group: true, recipient: 'GROUP_180', sender: 'USER_1' };
// Seed an active game, then start a new wordle -> reply must reveal previous game answer
await t.qq169SaveGame(fakeEnv, ev, {
  mode: 'chartle', region: 'cn', version: 24527,
  target: { id: 2577, title: 'Overturn', masConst: 14.3 }
});
const newGameReply = await t.qq169HandleGameCommand(fakeEnv, ev, { name: 'game_wordle', input: '' });
assert.equal(typeof newGameReply, 'string');
assert.ok(newGameReply.includes('Overturn'), 'starting new game reveals overwritten previous game answer');

// Expire the active game (10 min past expiry, within 24h) -> sending 放弃 still reveals its answer!
const roomKey = 'game:g:GROUP_180';
const savedRow = fakeRows.get(roomKey);
const savedTargetTitle = JSON.parse(savedRow.spec).target.title;
savedRow.expires_at = Date.now() - 600000;
const expiredReply = await t.qq169HandleGameCommand(fakeEnv, ev, { name: 'game_giveup', input: '' });
assert.equal(typeof expiredReply, 'string');
assert.ok(expiredReply.includes(savedTargetTitle), 'expired game still reveals answer on giveup/guess');

// 9. QQ Bot 看谱猜歌 ULT support (看谱猜歌 ult / 看谱猜歌 ult15 / 看谱猜歌 15 含 ULT)
const ultChartleReply = await t.qq169HandleGameCommand(fakeEnv, ev, { name: 'game_chartle', input: 'ult' });
assert.equal(ultChartleReply?.__qq149Image, true, '看谱猜歌 ult returns image result');
assert.equal(ultChartleReply?.spec?.chartDiff, 'ult', '看谱猜歌 ult selects ULT chart');
assert.ok(String(ultChartleReply?.spec?.sdvxKey || '').endsWith('_ult'), 'sdvxKey ends with _ult');
const ultState = JSON.parse(fakeRows.get(roomKey).spec);
assert.equal(ultState.chartDiff, 'ult');
const ultHint = await t.qq169HandleGameCommand(fakeEnv, ev, { name: 'game_hint', input: '' });
assert.equal(ultHint?.spec?.chartDiff, 'ult', 'hint preserves chartDiff=ult');
const ultHint2 = await t.qq169HandleGameCommand(fakeEnv, ev, { name: 'game_hint', input: '' });
assert.ok((ultHint2?.spec?.clues || []).some(c => c.startsWith('ULT LV ')), 'stage 3 clue shows ULT LV');

const ult15Reply = await t.qq169HandleGameCommand(fakeEnv, ev, { name: 'game_chartle', input: 'ult15' });
assert.equal(ult15Reply?.spec?.chartDiff, 'ult', '看谱猜歌 ult15 parses glued ult15');
assert.ok(String(ult15Reply?.spec?.note || '').includes(ultState.target.title), 'overwriting ULT chartle reveals previous ULT answer');

const mix15Reply = await t.qq169HandleGameCommand(fakeEnv, ev, { name: 'game_chartle', input: '15' });
assert.ok(String(mix15Reply?.spec?.poolLabel || '').includes('ULT'), '看谱猜歌 15 pool includes ULT charts');

console.log('v180 scheduled CN + >950000 auto-unlock + QQ game session & ULT chartle tests PASSED');
