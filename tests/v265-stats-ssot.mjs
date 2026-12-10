// v265: game rules live in one place (src/domain.js) and every consumer agrees with them.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = f => fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
const appSrc = read('app.js');
const mathSlice = appSrc.slice(appSrc.indexOf('function sumOP('), appSrc.indexOf('const RATING_TIERS='));
const community = read('community-server109.js');
const bucketFn = community.slice(community.indexOf('function resolveCommunityBucketRange227('), community.indexOf('async function readCommunityBucketsGzip227('));
const ctx = vm.createContext({ console });
// Same injection as scripts/compose.mjs.
const domainSrc = read('domain.js').replace('/*@releases.json*/{releases:[]}', JSON.stringify(JSON.parse(read('releases.json'))));
assert.notEqual(domainSrc, read('domain.js'), 'domain.js must carry the releases.json marker');
vm.runInContext(domainSrc + '\n' + mathSlice + '\n' + bucketFn, ctx);
const run = code => vm.runInContext(code, ctx);

// Single-chart rating (wikiwiki レーティング): S 975k = c, S+ 990k = c+0.6, SS c+1, SS+ c+1.5, SSS c+2, SSS+ c+2.15.
for (const [score, delta] of [[975000, 0], [990000, 0.6], [1000000, 1], [1005000, 1.5], [1007500, 2], [1009000, 2.15], [1010000, 2.15]]) {
  assert.ok(Math.abs(run(`rating(14.5,${score},24500)`) - (14.5 + delta)) < 1e-9, `rating at ${score}`);
}
assert.ok(Math.abs(run('rating(14.5,925000,24500)') - (14.5 - 5 + 25000 / 15000)) < 1e-9, 'A..S is linear from c-5 at 900k');
assert.equal(run('rating(14.5,400000,24500)'), 0);

// OP: wiki example 15.4 @ 1,009,540 AJ = 87 + 1.0 + 3.06 = 91.06; theoretical max (c+3)*5.
assert.ok(Math.abs(run("power(15.4,1009540,'alljustice')") - 91.06) < 1e-9);
assert.equal(run('chartMaxOp(15.4)'), 92);
assert.ok(Math.abs(run("power(15.4,1010000,'alljusticecritical')") - 92) < 1e-9, 'AJC 1,010,000 reaches the theoretical maximum');

// Official OP% bands: white <70, silver 70, gold 80, platinum 90, rainbow 95.
assert.deepEqual([69.99, 70, 79.99, 80, 90, 94.99, 95, 100].map(p => run(`opPctTier(${p})`)),
  ['white', 'silver', 'silver', 'gold', 'platina', 'platina', 'rainbow', 'rainbow']);

// Grades share one table.
assert.deepEqual([1009000, 1007500, 990000, 975000, 950000, 900000, 899999, 600000, 500000, 0].map(s => run(`gradeLabel(${s})`)),
  ['SSS+', 'SSS', 'S+', 'S', 'AAA', 'A', 'BBB', 'B', 'C', 'D']);

// FULL CHAIN: LXNS fullchain2 = gold, fullchain = platinum; rainbow (JP MATE PLUS) is highest.
assert.equal(run("betterChain('fullchain2','fullchain')"), 'fullchain');
assert.equal(run("betterChain('fullchain','fullchainrainbow')"), 'fullchainrainbow');
assert.equal(run("betterChain(null,'fullchain2')"), 'fullchain2');
assert.equal(run("isFullChain('fullcombo')"), false);

// Versions: one table; International and Japan run MATE, CN runs 中二节奏2027.
assert.equal(run("defaultConstantVersion('cn')"), 24527);
assert.equal(run("defaultConstantVersion('intl')"), 25000);
assert.equal(run("defaultConstantVersion('jp')"), 25000);
assert.equal(run('gameVersionLabel(25000)'), 'MATE');
assert.equal(run("findGameVersionByAlias('xvx')"), 24500);
assert.deepEqual(JSON.parse(run("JSON.stringify(ratingScope('cn',24527).newVersions)")), [24000, 24500]);

// Possession boards: CN keeps the pre-MATE thresholds, MATE regions use the relaxed ones.
const board = (score, pct, region) => run(`computeEarnedPossessionBoard108([{level_index:3,constant:15,played:true,score:${score},opLocked:false}],${pct},16.5,'${region}')`);
assert.equal(board(990000, 97.6, 'cn'), 'gold');
assert.equal(board(989999, 97.6, 'cn'), 'silver');
assert.equal(board(975000, 97.6, 'intl'), 'gold');
assert.equal(board(1000000, 99.6, 'jp'), 'rainbow');
assert.equal(board(1000000, 99.6, 'cn'), 'platina');
assert.equal(run("resolveDisplayedBoard('rainbow','gold',{})"), 'gold', 'claimed boards are capped by verified play');

// Community band: samples.rating_band is 0.5 wide, buckets are 0.05 wide.
assert.deepEqual(JSON.parse(run('JSON.stringify(resolveCommunityBucketRange227(null,null,16.5))')), { all: false, minB: 330, maxB: 339 });
assert.equal(run('resolveCommunityBucketRange227(null,null,16.3)'), null);

// Release timing: CN 07:00 UTC+8, International 07:00 UTC+9 (06:00 UTC+8), Japan on import.
const at = iso => Date.parse(iso);
const vis = (date, region, iso) => run(`releaseVisible('${date}','${region}',${at(iso)})`);
assert.equal(vis('2027-01-01', 'cn', '2027-01-01T06:59:59+08:00'), false);
assert.equal(vis('2027-01-01', 'cn', '2027-01-01T07:00:00+08:00'), true);
assert.equal(vis('2027-01-01', 'intl', '2027-01-01T05:59:59+08:00'), false);
assert.equal(vis('2027-01-01', 'intl', '2027-01-01T06:00:00+08:00'), true);
assert.equal(vis('2027-01-01', 'jp', '2026-12-31T00:00:00+09:00'), true);
assert.equal(vis('2027-01-01', 'cn_all', '2027-01-01T06:00:00+08:00'), false);
// Scheduled CN release: in the catalog from visibleFrom, hard-locked until 07:00 on its date.
assert.equal(run(`releaseEpoch('cn',${at('2026-12-08T23:59:59+08:00')})`), '');
assert.equal(run(`releaseEpoch('cn',${at('2026-12-09T00:00:00+08:00')})`), 'cn-2026-12-10@locked');
assert.equal(run(`releaseEpoch('cn',${at('2026-12-10T07:00:00+08:00')})`), 'cn-2026-12-10');
assert.equal(vis('2026-12-10', 'cn', '2026-12-09T12:00:00+08:00'), true, 'scheduled content is visible (locked) before go-live');
assert.equal(run(`releaseRemovedSongIds('cn',${at('2026-12-10T08:00:00+08:00')}).has(2823)`), true);
assert.equal(run(`releaseEpoch('jp',${at('2026-12-10T08:00:00+08:00')})`), '', 'CN releases do not leak into other regions');

console.log('PASS v265-stats-ssot: rating/OP formulas, OP% bands, grades, FULL CHAIN order, region versions, boards, community bands and release timing share domain.js.');
