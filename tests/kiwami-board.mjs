// 虹极底 (kiwami): auto-earned from OP% + all MAS/ULT scores, and promoted above upstream rainbow.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

// 1. Pure domain rules (shared by client and server).
const domainSrc = fs.readFileSync('src/domain.js', 'utf8');
const domainCtx = vm.createContext({ console });
vm.runInContext(domainSrc, domainCtx);
const d = domainCtx;
const rowsOf = (score, extra = {}) => [
  { id: 1, level_index: 3, constant: 15.0, played: true, score, opLocked: false, deleted: false, ...extra },
  { id: 2, level_index: 4, constant: 15.0, played: true, score, opLocked: false, deleted: false, ...extra }
];

for (const rulesFor of ['cn', 'intl', 'jp', 24527, 25000]) {
  assert.equal(d.computeEarnedPossessionBoard108(rowsOf(1007500), 99.75, 16.5, rulesFor), 'kiwami', 'OP 99.75% + all MAS/ULT >= SSS earns kiwami: ' + rulesFor);
  assert.equal(d.computeEarnedPossessionBoard108(rowsOf(1010000), 99.75, 16.00, rulesFor), 'kiwami', 'Rating exactly 16.00 satisfies kiwami: ' + rulesFor);
  assert.equal(d.computeEarnedPossessionBoard108(rowsOf(1007500), 99.749, 16.5, rulesFor), 'rainbow', '99.749% truncates to 99.74%, 0.01% short of kiwami: ' + rulesFor);
}
assert.equal(d.computeEarnedPossessionBoard108(rowsOf(1007500), 100, 15.99, 'cn'), 'none', 'Rating < 16.00 blocks kiwami and all lower tiers');
assert.equal(d.computeEarnedPossessionBoard108([{ level_index: 3, constant: 15, played: false, score: null, opLocked: false }, ...rowsOf(1007500)], 100, 16.5, 'jp'), 'none', 'Unplayed MAS/ULT blocks kiwami');
assert.equal(d.computeEarnedPossessionBoard108([...rowsOf(1007500), { level_index: 4, constant: 15, played: false, score: null, opLocked: true }], 100, 16.5, 'cn'), 'kiwami', 'Locked MAS/ULT stays out of the kiwami requirement');
const oneShort = rowsOf(1007500).map((r, i) => i === 0 ? { ...r, score: 1007499 } : r);
assert.equal(d.computeEarnedPossessionBoard108(oneShort, 100, 16.5, 'jp'), 'rainbow', 'MATE: one chart at 1007499 keeps rainbow (SS) but cannot earn kiwami');
assert.equal(d.computeEarnedPossessionBoard108(oneShort, 100, 16.5, 'intl'), 'rainbow', 'INTL MATE: one chart at 1007499 keeps rainbow but cannot earn kiwami');
assert.equal(d.computeEarnedPossessionBoard108(oneShort, 100, 16.5, 'cn'), 'platina', 'CN pre-MATE: rainbow still requires SSS on every MAS/ULT');

for (const rulesFor of ['cn', 'intl', 'jp']) {
  const progress = d.evaluatePossessionBoardProgress(rowsOf(1007500), 99.75, 16.5, rulesFor, { op: 99750, max: 100000 });
  assert.equal(progress.earned, 'kiwami', 'plate-progress evaluation reports kiwami: ' + rulesFor);
  assert.equal(progress.tiers.length, 4, 'plate-progress keeps the four official display tiers');
}
assert.equal(d.resolveDisplayedBoard('rainbow', 'kiwami', {}), 'kiwami', 'upstream rainbow must not cap a score-proven kiwami');
assert.equal(d.resolveDisplayedBoard('none', 'kiwami', {}), 'kiwami');
assert.equal(d.resolveDisplayedBoard('platina', 'kiwami', { partial: true }), 'kiwami');
assert.equal(d.resolveDisplayedBoard('rainbow', 'kiwami', { verified: 'kiwami' }), 'kiwami');
assert.equal(d.resolveDisplayedBoard('rainbow', 'gold', {}), 'gold', 'lower tiers are still capped by verified scores');
assert.equal(d.resolveDisplayedBoard('rainbow', 'none', { partial: true }), 'rainbow', 'partial data cannot revoke upstream');

// 2. Server helper functions from the built Worker.
const workerSrc = fs.readFileSync('worker/index.js', 'utf8')
  .replace(/\bexport\s+default\b/, 'const __d =')
  .replace(/\bexport\s+async\s+function\b/g, 'async function')
  .replace(/\bexport\s+function\b/g, 'function')
  .replace(/\bexport\s+const\b/g, 'const');
const sb = vm.createContext({
  console, URL, URLSearchParams, Request, Response, Headers, TextEncoder, TextDecoder,
  Blob, FormData, AbortController, AbortSignal, crypto, fetch, setTimeout, clearTimeout,
  atob, btoa, structuredClone, CompressionStream, DecompressionStream
});
vm.runInContext(workerSrc + '\nglobalThis.__k={resolveLeaderboardBoard108,leaderboardDisplay267,computeEarnedPossessionBoard108};', sb);
const t = sb.__k;

assert.equal(t.computeEarnedPossessionBoard108(rowsOf(1007500), 99.75, 16.5, 'cn'), 'kiwami');
assert.equal(t.computeEarnedPossessionBoard108(rowsOf(1007500), 99.749, 16.5, 'jp'), 'rainbow');

// 3. resolveLeaderboardBoard108: score-proven kiwami is promoted above upstream rainbow/none.
assert.equal(t.resolveLeaderboardBoard108('rainbow', 99.75, 16.5, 'kiwami'), 'kiwami', 'rainbow upstream + kiwami earned => kiwami');
assert.equal(t.resolveLeaderboardBoard108('none', 99.75, 16.00, 'kiwami'), 'kiwami', 'empty upstream + kiwami earned => kiwami');
assert.equal(t.resolveLeaderboardBoard108('rainbow', 99.749, 16.5, 'kiwami'), 'rainbow', 'OP 0.01% below kiwami falls back to rainbow');
assert.equal(t.resolveLeaderboardBoard108('rainbow', 99.75, 15.99, 'kiwami'), 'none', 'Rating below 16.00 revokes kiwami');
assert.equal(t.resolveLeaderboardBoard108('kiwami', 99.75, 16.5, null), 'kiwami', 'stored kiwami stays when thresholds pass');
assert.equal(t.resolveLeaderboardBoard108('kiwami', 99.74, 16.5, null), 'rainbow', 'stale kiwami is clamped to rainbow below 99.75%');
assert.equal(t.resolveLeaderboardBoard108('rainbow', 100, 17, 'gold'), 'gold', 'lower verified tiers still cap stale upstream');
assert.equal(t.resolveLeaderboardBoard108('rainbow', 100, 17, 'none'), 'none', 'verified none still revokes stale upstream');

// 4. leaderboardDisplay267: synced rainbow must not overwrite computed kiwami.
const syncedRainbow = { synced: { board: 'rainbow', op: 115000, opPct: 99.8 } };
const computedKiwami = { board: 'kiwami', cnOp: 116000, cnOpPct: 99.82 };
assert.equal(t.leaderboardDisplay267('lxns', syncedRainbow, computedKiwami).board, 'kiwami', 'LXNS synced rainbow + computed kiwami => kiwami');
assert.equal(t.leaderboardDisplay267('lxns', syncedRainbow, { ...computedKiwami, cnRating: 17 }).board, 'kiwami');
assert.equal(t.leaderboardDisplay267('direct', { synced: { board: 'none', op: 1, opPct: null } }, computedKiwami).board, 'kiwami', 'explicit synced none cannot override computed kiwami');
assert.equal(t.leaderboardDisplay267('lxns', syncedRainbow, { ...computedKiwami, board: 'rainbow' }).board, 'rainbow', 'ordinary synced precedence is unchanged');
assert.equal(t.leaderboardDisplay267('lxns', { synced: { board: 'platina', op: 1, opPct: 99 } }, { ...computedKiwami, board: 'gold' }).board, 'platina', 'lower synced boards keep precedence as before');
assert.equal(t.leaderboardDisplay267('lxns', { synced: { board: 'kiwami', op: 1, opPct: 99.8 } }, { ...computedKiwami, board: 'rainbow' }).board, 'kiwami', 'synced kiwami is retained');

console.log('PASS kiwami-board: auto-earned kiwami (pre-mate & mate), score/OP/Rating boundaries, unlock display and leaderboard promotion above upstream rainbow.');
